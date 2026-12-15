// Reads a test on the student's device and saves what it found, the same way the read-test
// Edge Function does. Claude is asked only when the free reader isn't sure and a key is set.
import { supabase } from "../lib/supabase";
import { readImages, readPdf, type ReadProgress } from "./extract";
import { parseTest, type Parsed } from "./parse";

export type EditableQuestion = { stem: string; mc: boolean; options: string[] };
export type ReadOutcome =
  /** Read and saved here. */
  | { kind: "saved"; parsed: Parsed }
  /** Not sure of the questions, so Claude is reading it now; the row updates when it's done. */
  | { kind: "claude"; parsed: Parsed }
  /** Not sure, and Claude isn't available: the text is saved and the student should check the questions. */
  | { kind: "check"; parsed: Parsed }
  /** The draft was closed while reading. */
  | { kind: "gone" };

const BUCKET = "test-pages";

/** Ask the read-test function to read this test. False when it can't: no key, not deployed, or offline. */
async function askClaude(testId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.functions.invoke("read-test", { body: { test_id: testId } });
    return !error && (data as { status?: string } | null)?.status !== "no_key";
  } catch {
    return false;
  }
}

/** Write a reading to the test, its pages and its questions. A value the student already saved is kept. */
async function save(testId: string, uid: string, source: string, r: Parsed, status: "ready" | "reading") {
  const { data: test } = await supabase.from("tests").select("saved, title, taken_on, teacher, question_count").eq("id", testId).single();
  if (!test) return false;
  const detected = { title: r.title, taken_on: r.taken_on, kind: r.kind, course: r.course, teacher: r.teacher, question_count: r.questions.length || null };
  const update: Record<string, unknown> = {
    detected,
    topics: r.topics,
    format: r.format,
    body_text: r.pages.map((p) => p.text).join("\n\n").slice(0, 200_000),
    status,
    read_error: null,
  };
  if (!test.question_count && r.questions.length) update.question_count = r.questions.length;
  if (test.saved) {
    if (!test.title && r.title) update.title = r.title;
    if (!test.taken_on && r.taken_on) update.taken_on = r.taken_on;
    if (!test.teacher && r.teacher) update.teacher = r.teacher;
  }

  // A PDF is stored as one file (page 1), so its whole text goes there.
  const pageRows = source === "pdf" ? [{ page_no: 1, text: update.body_text as string, unreadable: r.pages.every((p) => p.unreadable) }] : r.pages;
  for (const p of pageRows) await supabase.from("test_pages").update({ ocr_text: p.text, unreadable: p.unreadable }).eq("test_id", testId).eq("page_no", p.page_no);

  await supabase.from("test_questions").delete().eq("test_id", testId);
  if (r.questions.length) {
    const { error } = await supabase.from("test_questions").insert(r.questions.map((q) => ({ ...q, test_id: testId, owner_id: uid, topic: null })));
    if (error) return false;
  }
  // Update the test last: its status is what the details sheet waits on.
  const { error } = await supabase.from("tests").update(update as never).eq("id", testId);
  return !error;
}

/**
 * Read a test's files and save the result. `files` is the PDF, or the page photos in order
 * (full size, for OCR). `alive` turns false when the student closes the draft.
 */
export async function readTest(opts: {
  testId: string;
  uid: string;
  source: "scan" | "pdf";
  files: Blob[];
  onProgress?: (p: ReadProgress) => void;
  alive?: () => boolean;
}): Promise<ReadOutcome> {
  const alive = opts.alive ?? (() => true);
  const pages = opts.source === "pdf" ? await readPdf(opts.files[0], opts.onProgress) : await readImages(opts.files, opts.onProgress);
  const parsed = parseTest(pages);
  if (!alive()) return { kind: "gone" };
  if (parsed.confident) {
    if (!(await save(opts.testId, opts.uid, opts.source, parsed, "ready"))) throw new Error("save");
    return { kind: "saved", parsed };
  }
  // Keep what we found while Claude takes a look, so nothing is lost if it fails.
  if (!(await save(opts.testId, opts.uid, opts.source, parsed, "reading"))) throw new Error("save");
  if (!alive()) return { kind: "gone" };
  if (await askClaude(opts.testId)) return { kind: "claude", parsed };
  await supabase.from("tests").update({ status: "ready" }).eq("id", opts.testId);
  return { kind: "check", parsed };
}

/** Read a test again from the files in storage (the "Try again" link on a test's page). */
export async function readStoredTest(testId: string, uid: string, onProgress?: (p: ReadProgress) => void): Promise<ReadOutcome> {
  const { data: test } = await supabase.from("tests").select("source").eq("id", testId).single();
  if (!test) return { kind: "gone" };
  if (test.source === "typed") {
    await tagTypedTest(testId);
    return { kind: "gone" };
  }
  const { data: pages } = await supabase.from("test_pages").select("storage_path, page_no").eq("test_id", testId).order("page_no");
  const files: Blob[] = [];
  for (const p of pages ?? []) {
    const { data, error } = await supabase.storage.from(BUCKET).download(p.storage_path);
    if (error || !data) throw new Error("download");
    files.push(data);
  }
  return readTest({ testId, uid, source: test.source === "pdf" ? "pdf" : "scan", files, onProgress });
}

/** Typed tests already have their questions. Claude adds topics when a key is set; otherwise it's ready as is. */
export async function tagTypedTest(testId: string) {
  if (!(await askClaude(testId))) await supabase.from("tests").update({ status: "ready" }).eq("id", testId);
}

/** Questions to put in the editor when the reader wasn't sure: what it found, or the text in chunks. */
export function editableQuestions(r: Parsed): EditableQuestion[] {
  const pad = (o: string[]) => [...o, "", "", "", ""].slice(0, Math.max(4, o.length));
  if (r.questions.length) return r.questions.map((q) => ({ stem: q.stem, mc: q.type === "mc", options: pad(q.options) }));
  const text = r.pages.map((p) => p.text).join("\n\n");
  let chunks = text.split(/\n\s*\n/).map((c) => c.replace(/\s+/g, " ").trim()).filter((c) => c.length > 3);
  if (chunks.length < 2) chunks = text.split("\n").map((c) => c.trim()).filter((c) => c.length > 3);
  const out = chunks.slice(0, 60).map((c) => ({ stem: c.slice(0, 800), mc: false, options: pad([]) }));
  return out.length ? out : [{ stem: "", mc: false, options: pad([]) }];
}

/** Replace a test's questions with the ones the student checked in the editor. */
export async function replaceQuestions(testId: string, uid: string, qs: EditableQuestion[]) {
  const rows = qs
    .filter((q) => q.stem.trim())
    .map((q, i) => {
      const options = q.mc ? q.options.map((o) => o.trim()).filter(Boolean).slice(0, 5) : [];
      return { test_id: testId, owner_id: uid, number: i + 1, type: options.length >= 2 ? "mc" : "short", stem: q.stem.trim(), options, points: 1 };
    });
  const del = await supabase.from("test_questions").delete().eq("test_id", testId);
  if (del.error) throw del.error;
  if (rows.length) {
    const ins = await supabase.from("test_questions").insert(rows);
    if (ins.error) throw ins.error;
  }
  const { data: test } = await supabase.from("tests").select("detected, format").eq("id", testId).single();
  const mc = rows.filter((r) => r.type === "mc").length;
  const detected = { ...((test?.detected as object | null) ?? {}), question_count: rows.length || null };
  const format = { ...((test?.format as object | null) ?? {}), mc, short: rows.length - mc };
  const up = await supabase.from("tests").update({ question_count: rows.length || null, detected, format }).eq("id", testId);
  if (up.error) throw up.error;
}
