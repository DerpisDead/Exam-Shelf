// What the device reader writes to a test row. Pure, so a unit test can hold it to the database's
// column grants (supabase/migrations: "grant update (...) on public.tests to authenticated").
// A signed-in student may not write `detected` or `read_error`, and may not update `test_pages`;
// only the Edge Functions can. Writing one of those makes Postgres refuse the whole update.
import type { Database } from "../data/database.types";
import type { Parsed } from "./parse";

/** Every tests column this module can write. grants.test.ts checks each is granted. */
export const TEST_COLUMNS = ["status", "body_text", "topics", "format", "question_count", "title", "taken_on", "teacher"] as const;
type TestColumn = (typeof TEST_COLUMNS)[number];
export type TestUpdate = Pick<Database["public"]["Tables"]["tests"]["Update"], TestColumn>;

export type Detected = {
  title: string | null;
  taken_on: string | null;
  kind: "test" | "quiz" | null;
  course: string | null;
  teacher: string | null;
  question_count: number | null;
};

/** What the reader found on the pages, for the details sheet to pre-fill. Kept in memory, not stored. */
export function detectedFrom(r: Parsed): Detected {
  return { title: r.title, taken_on: r.taken_on, kind: r.kind, course: r.course, teacher: r.teacher, question_count: r.questions.length || null };
}

type Current = { saved: boolean; title: string; taken_on: string | null; teacher: string; question_count: number | null };

/** The update for a test once its pages are read. A value the student already saved is kept. */
export function testUpdate(r: Parsed, test: Current, status: "ready" | "reading"): TestUpdate {
  const update: TestUpdate = {
    status,
    body_text: r.pages.map((p) => p.text).join("\n\n").slice(0, 200_000),
    topics: r.topics,
    format: r.format,
  };
  if (!test.question_count && r.questions.length) update.question_count = r.questions.length;
  if (test.saved) {
    if (!test.title && r.title) update.title = r.title;
    if (!test.taken_on && r.taken_on) update.taken_on = r.taken_on;
    if (!test.teacher && r.teacher) update.teacher = r.teacher;
  }
  return update;
}

/** The update after the student checks the questions by hand: they're the reading now, so it's ready. */
export function questionsUpdate(format: unknown, mc: number, total: number, topics: string[]): TestUpdate {
  return { status: "ready", question_count: total || null, format: { ...((format as object | null) ?? {}), mc, short: total - mc }, topics };
}
