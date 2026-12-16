// Reads a test on the student's device and saves what it found, the same way the read-test
// Edge Function does. Claude is asked only when the free reader isn't sure and a key is set.
import { supabase } from "../lib/supabase";
import { questionsUpdate, testUpdate } from "./columns";
import { readImages, readPdf, type ReadProgress } from "./extract";
import { parseTest, type Parsed } from "./parse";
import { findTopics } from "./topics";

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

const CLAUDE_WAIT_MS = 3 * 60_000;
const CLAUDE_POLL_MS = 2_000;

/**
 * After asking read-test for help, wait for it to finish. If it marks the test failed (an older
 * function with no key does exactly that) or never answers, put the test back to "ready": the
 * device's reading is already saved, so the student still has the text and questions.
 * Returns true if Claude's reading landed.
 */
async function waitForClaude(testId: string, alive: () => boolean): Promise<boolean> {
  const until = Date.now() + CLAUDE_WAIT_MS;
  while (Date.now() < until && alive()) {
    await new Promise((r) => setTimeout(r, CLAUDE_POLL_MS));
    const { data } = await supabase.from("tests").select("status").eq("id", testId).single();
    if (data?.status === "ready") return true;
    if (data?.status === "failed") break;
  }
  if (!alive()) return false;
  const up = await supabase.from("tests").update({ status: "ready" }).eq("id", testId);
  if (up.error) throw new Error(`mark ready: ${up.error.message}`);
  return false;
}

/** Mark a test failed. Only `status`: a student can't write `read_error`. */
export async function markFailed(testId: string) {
  await supabase.from("tests").update({ status: "failed" }).eq("id", testId);
}

/**
 * Write a reading to the test and its questions. Throws if any write is refused, so the caller
 * can mark the test failed instead of leaving it on "Reading…". Page text goes in
 * `tests.body_text`: students can't update `test_pages`.
 */
async function save(testId: string, uid: string, r: Parsed, status: "ready" | "reading") {
  const { data: test, error: readErr } = await supabase.from("tests").select("saved, title, taken_on, teacher, question_count").eq("id", testId).single();
  if (readErr || !test) throw new Error(`read test: ${readErr?.message ?? "missing"}`);
  const del = await supabase.from("test_questions").delete().eq("test_id", testId);
  if (del.error) throw new Error(`clear questions: ${del.error.message}`);
  if (r.questions.length) {
    const ins = await supabase.from("test_questions").insert(r.questions.map((q) => ({ ...q, test_id: testId, owner_id: uid })));
    if (ins.error) throw new Error(`save questions: ${ins.error.message}`);
  }
  // Update the test last: its status is what the details sheet waits on.
  const up = await supabase.from("tests").update(testUpdate(r, test, status)).eq("id", testId);
  if (up.error) throw new Error(`save test: ${up.error.message}`);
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
  /** Called with the device's reading when it isn't sure and Claude is being asked. */
  onAsk?: (parsed: Parsed) => void;
  alive?: () => boolean;
}): Promise<ReadOutcome> {
  const alive = opts.alive ?? (() => true);
  const pages = opts.source === "pdf" ? await readPdf(opts.files[0], opts.onProgress) : await readImages(opts.files, opts.onProgress);
  const parsed = parseTest(pages);
  if (!alive()) return { kind: "gone" };
  if (parsed.confident) {
    await save(opts.testId, opts.uid, parsed, "ready");
    return { kind: "saved", parsed };
  }
  // Keep what we found while Claude takes a look, so nothing is lost if it fails.
  await save(opts.testId, opts.uid, parsed, "reading");
  if (!alive()) return { kind: "gone" };
  opts.onAsk?.(parsed);
  if (await askClaude(opts.testId)) {
    if (await waitForClaude(opts.testId, alive)) return { kind: "claude", parsed };
    if (!alive()) return { kind: "gone" };
    return { kind: "check", parsed };
  }
  const up = await supabase.from("tests").update({ status: "ready" }).eq("id", opts.testId);
  if (up.error) throw new Error(`mark ready: ${up.error.message}`);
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
    if (error || !data) throw new Error(`couldn't download page ${p.page_no} (${error?.message ?? "no file"})`);
    files.push(data);
  }
  return readTest({ testId, uid, source: test.source === "pdf" ? "pdf" : "scan", files, onProgress });
}

/** Typed tests already have their questions. Claude adds topics when a key is set; otherwise the device does. */
export async function tagTypedTest(testId: string) {
  if ((await askClaude(testId)) && (await waitForClaude(testId, () => true))) return;
  await tagLocally(testId, true);
}

/**
 * Find topics for a test's saved questions on the device. `ready` also marks the test ready. Tests
 * read before topics were found on the device get them this way when they're opened.
 */
export async function tagLocally(testId: string, ready = false) {
  const { data: test } = await supabase.from("tests").select("title").eq("id", testId).single();
  const { data: qs } = await supabase.from("test_questions").select("id, stem, options").eq("test_id", testId).order("number");
  const rows = (qs ?? []).map((q) => ({ id: q.id, stem: q.stem, options: Array.isArray(q.options) ? (q.options as string[]) : [] }));
  const found = findTopics(rows, test?.title);
  for (let i = 0; i < rows.length; i++) {
    if (found.perQuestion[i]) await supabase.from("test_questions").update({ topic: found.perQuestion[i] }).eq("id", rows[i].id);
  }
  await supabase.from("tests").update(ready ? { status: "ready", topics: found.topics } : { topics: found.topics }).eq("id", testId);
  return found.topics;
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
  const { data: test } = await supabase.from("tests").select("format, title").eq("id", testId).single();
  const kept = qs
    .filter((q) => q.stem.trim())
    .map((q) => ({ stem: q.stem.trim(), options: q.mc ? q.options.map((o) => o.trim()).filter(Boolean).slice(0, 5) : [] }));
  const found = findTopics(kept, test?.title);
  const rows = kept.map((q, i) => ({
    test_id: testId,
    owner_id: uid,
    number: i + 1,
    type: q.options.length >= 2 ? "mc" : "short",
    stem: q.stem,
    options: q.options,
    points: 1,
    topic: found.perQuestion[i],
  }));
  const del = await supabase.from("test_questions").delete().eq("test_id", testId);
  if (del.error) throw del.error;
  if (rows.length) {
    const ins = await supabase.from("test_questions").insert(rows);
    if (ins.error) throw ins.error;
  }
  const mc = rows.filter((r) => r.type === "mc").length;
  const up = await supabase.from("tests").update(questionsUpdate(test?.format, mc, rows.length, found.topics)).eq("id", testId);
  if (up.error) throw up.error;
}
