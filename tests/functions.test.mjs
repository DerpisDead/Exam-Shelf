// End-to-end test of the three Edge Functions against local Supabase and the Claude stub.
// Run: npm run test:functions (needs `supabase start`, `supabase functions serve` with
// ANTHROPIC_BASE_URL pointing at tests/stub/anthropic-stub.mjs, and STUB_LOG set to the stub's log).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";
import { test } from "node:test";

const require = createRequire(new URL("../app/package.json", import.meta.url));
const { createClient } = require("@supabase/supabase-js");

const env = Object.fromEntries(
  execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    }),
);
const URL_ = env.API_URL;
const admin = createClient(URL_, env.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function student(tag) {
  const email = `fn-${tag}-${Date.now()}@example.test`;
  const password = `pw-${crypto.randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  assert.ifError(error);
  const db = createClient(URL_, env.ANON_KEY, { auth: { persistSession: false } });
  const s = await db.auth.signInWithPassword({ email, password });
  assert.ifError(s.error);
  return { db, id: data.user.id };
}

async function until(fn, what, ms = 60000) {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await sleep(500);
  }
}

async function call(db, name, body) {
  const { data, error } = await db.functions.invoke(name, { body });
  if (error) {
    const msg = await error.context?.json?.().catch(() => null);
    return { error: msg?.error ?? error.message, status: error.context?.status };
  }
  return { data };
}

// A 1×1 white JPEG stands in for a photographed page.
const JPEG = Buffer.from(
  "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==",
  "base64",
);

test("read, write, take, grade and appeal", { timeout: 240000 }, async () => {
  const { db, id } = await student("a");
  const cls = await db.from("classes").insert({ name: "AP Chemistry", teacher: "Mr. Okafor", code: "CH", color: "cobalt" }).select().single();
  assert.ifError(cls.error);

  // 1. A scanned test: upload a page, then read-test fills in what it read.
  const testId = crypto.randomUUID();
  assert.ifError((await db.from("tests").insert({ id: testId, owner_id: id, class_id: cls.data.id, source: "scan", status: "uploading", page_count: 1 })).error);
  const path = `${id}/${testId}/1.jpg`;
  assert.ifError((await db.storage.from("test-pages").upload(path, JPEG, { contentType: "image/jpeg" })).error);
  assert.ifError((await db.from("test_pages").insert({ test_id: testId, owner_id: id, page_no: 1, storage_path: path, content_type: "image/jpeg" })).error);
  await db.from("tests").update({ status: "reading" }).eq("id", testId);
  const read = await call(db, "read-test", { test_id: testId });
  assert.equal(read.error, undefined, read.error);
  const t = await until(async () => {
    const { data } = await db.from("tests").select("*").eq("id", testId).single();
    return data.status === "ready" || data.status === "failed" ? data : null;
  }, "test to be read");
  assert.equal(t.status, "ready", t.read_error);
  assert.equal(t.detected.title, "Unit 5 quiz: Gases");
  assert.equal(t.detected.taken_on, "2026-11-20");
  assert.deepEqual(t.topics, ["Boyle's law", "Charles's law", "Ideal gas law"]);
  const tq = await db.from("test_questions").select("*").eq("test_id", testId);
  assert.equal(tq.data.length, 3);
  const page = await db.from("test_pages").select("ocr_text").eq("test_id", testId).single();
  assert.match(page.data.ocr_text, /Synthetic page 1/);
  await db.from("tests").update({ title: "Unit 5 quiz: Gases", saved: true, question_count: 3 }).eq("id", testId);

  // 2. Too long for a 3-question quiz: the cap is 12.
  const tooLong = await call(db, "write-practice", { source_test_ids: [testId], length: 13, mix: "same", focus_topics: [] });
  assert.match(tooLong.error, /up to 12/);

  // 3. Write a 10-question set: two batches (8 + 2), then the key check.
  const w = await call(db, "write-practice", { source_test_ids: [testId], length: 10, mix: "same", focus_topics: ["Boyle's law"], time_limit_minutes: 20 });
  assert.equal(w.error, undefined, w.error);
  const set = await until(async () => {
    const { data } = await db.from("practice_sets").select("*").eq("id", w.data.set_id).single();
    return data.status === "ready" || data.status === "failed" ? data : null;
  }, "set to be written", 120000);
  assert.equal(set.status, "ready", set.error);
  assert.equal(set.title, "Unit 5: Gases, set 1");
  assert.equal(set.progress.written, 10);
  assert.equal(set.progress.format_note, "7 multiple choice, 3 short answer");
  const qs = (await db.from("practice_questions").select("*").eq("set_id", set.id).order("number")).data;
  assert.deepEqual(qs.map((q) => q.number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.ok(qs[0].source_question_id, "questions point back to the source question");

  // The key stays hidden until the student submits.
  assert.equal((await db.from("practice_keys").select("*").eq("set_id", set.id)).data.length, 0);

  // 4. Take it: answer 9 of 10 (one blank), then submit.
  const attemptId = crypto.randomUUID();
  assert.ifError((await db.from("attempts").insert({ id: attemptId, set_id: set.id, owner_id: id, time_left_seconds: 1200 })).error);
  for (const q of qs.slice(0, 9)) {
    const response = q.type === "mc" ? (q.number % 2 ? "B" : "A") : "0.5 mol";
    assert.ifError((await db.from("answers").insert({ attempt_id: attemptId, question_id: q.id, owner_id: id, response })).error);
  }
  const g = await call(db, "grade-attempt", { attempt_id: attemptId });
  assert.equal(g.error, undefined, g.error);
  const graded = await until(async () => {
    const { data } = await db.from("attempts").select("*").eq("id", attemptId).single();
    return data.status === "graded" ? data : null;
  }, "grading");
  // MC: 7 questions, odd numbers answered B (right) → 1,3,5,7 = 4 points. Short: 2 answered at
  // half of 2 points (stub) = 2, one blank. Max = 7 + 3×2 = 13.
  assert.equal(Number(graded.max_points), 13);
  assert.equal(Number(graded.points), 6);
  assert.equal(Number(graded.percent), 46.2);
  const ans = (await db.from("answers").select("*").eq("attempt_id", attemptId)).data;
  assert.equal(ans.find((a) => a.question_id === qs[9].id).verdict, "blank");
  assert.equal(ans.find((a) => a.question_id === qs[7].id).verdict, "partial");
  assert.equal((await db.from("practice_keys").select("*").eq("set_id", set.id)).data.length, 10);

  // Submitting twice is refused.
  assert.match((await call(db, "grade-attempt", { attempt_id: attemptId })).error, /already submitted/);

  // 5. Appeal a part-credit short answer: the stub upholds it and the score moves.
  const ap = await call(db, "grade-attempt", { attempt_id: attemptId, appeal: { question_id: qs[7].id, reason: "0.5 mol is the same as the key's value." } });
  assert.equal(ap.error, undefined, ap.error);
  assert.equal(ap.data.appeal, "upheld");
  const after = (await db.from("attempts").select("points").eq("id", attemptId).single()).data;
  assert.equal(Number(after.points), 7);
  assert.match((await call(db, "grade-attempt", { attempt_id: attemptId, appeal: { question_id: qs[7].id, reason: "again please" } })).error, /full credit|already asked/);

  // 6. Every Claude call used the right model, adaptive thinking, streaming and the refusal fallback.
  const log = readFileSync(process.env.STUB_LOG, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  assert.ok(log.length >= 5);
  for (const r of log) {
    assert.equal(r.model, "claude-opus-5-5");
    assert.deepEqual(r.thinking, { type: "adaptive" });
    assert.equal(r.fallbacks, "default");
    assert.match(r.beta, /server-side-fallback-2026-07-01/);
    assert.equal(r.stream, true);
  }
  assert.deepEqual([...new Set(log.filter((r) => r.schema.includes("pages")).map((r) => r.effort))], ["medium"]);
  assert.deepEqual([...new Set(log.filter((r) => r.schema.includes("questions") && !r.schema.includes("pages")).map((r) => r.effort))], ["high"]);
});

test("another student can't use these functions on your work", { timeout: 60000 }, async () => {
  const a = await student("owner");
  const b = await student("other");
  const testId = crypto.randomUUID();
  await a.db.from("tests").insert({ id: testId, owner_id: a.id, source: "typed", status: "reading", body_text: "1. What is 2 + 2?" });
  assert.match((await call(b.db, "read-test", { test_id: testId })).error, /isn't on your shelf/);
  assert.match((await call(b.db, "write-practice", { source_test_ids: [testId], length: 5 })).error, /isn't on your shelf/);
  assert.match((await call(b.db, "grade-attempt", { attempt_id: crypto.randomUUID() })).error, /isn't yours/);
});

test("a refusal fails the test with a sentence the student can act on", { timeout: 60000 }, async () => {
  const { db, id } = await student("refuse");
  const testId = crypto.randomUUID();
  await db.from("tests").insert({ id: testId, owner_id: id, source: "typed", status: "reading", body_text: "1. STUB_REFUSE" });
  await call(db, "read-test", { test_id: testId });
  const t = await until(async () => {
    const { data } = await db.from("tests").select("status, read_error").eq("id", testId).single();
    return data.status !== "reading" ? data : null;
  }, "refused read");
  assert.equal(t.status, "failed");
  assert.match(t.read_error, /couldn't read your pages/);
});

test("the daily limit stops an eleventh set", { timeout: 60000 }, async () => {
  const { db, id } = await student("limit");
  const testId = crypto.randomUUID();
  await db.from("tests").insert({ id: testId, owner_id: id, source: "typed", status: "ready", saved: true, question_count: 5, title: "Quiz 1", body_text: "1. x" });
  const rows = Array.from({ length: 10 }, (_, i) => ({ owner_id: id, title: `Quiz 1, set ${i + 1}`, source_test_ids: [testId], length: 5, status: "ready" }));
  assert.ifError((await admin.from("practice_sets").insert(rows)).error);
  const r = await call(db, "write-practice", { source_test_ids: [testId], length: 5 });
  assert.equal(r.status, 429);
  assert.match(r.error, /daily limit/);
});
