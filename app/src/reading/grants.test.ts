// The device reader writes from the browser, as the signed-in student. Postgres refuses a whole
// update if it touches one column the student isn't granted, and the test then hangs on "Reading…".
// These tests hold the reader's writes to the grants in the migration.
import { describe, expect, it } from "vitest";
import migration from "../../../supabase/migrations/20261215042427_core_schema.sql?raw";
import { questionsUpdate, TEST_COLUMNS, testUpdate } from "./columns";
import { parseTest } from "./parse";

function granted(privilege: "update" | "insert", table: string): string[] {
  const m = migration.match(new RegExp(`grant[^;]*\\b${privilege}\\s*\\(([^)]*)\\)\\s+on\\s+public\\.${table}\\s+to\\s+authenticated`, "i"));
  if (!m) return [];
  return m[1].split(",").map((c: string) => c.trim());
}
const fullGrant = (privilege: string, table: string) =>
  new RegExp(`grant\\s+[^;(]*\\b${privilege}\\b[^;(]*\\s+on\\s+public\\.${table}\\s+to\\s+authenticated`, "i").test(migration);

const parsed = parseTest([{ page_no: 1, text: "Unit 4 Test: Stoichiometry\nMr. Okafor  11/18/2026\n1. One?\nA. a\nB. b\n2. Two?", confidence: 100, ocr: false }]);

describe("the device reader writes only columns a student may write", () => {
  const testsUpdate = granted("update", "tests");

  it("finds the tests update grant", () => {
    expect(testsUpdate).toContain("status");
  });

  it("TEST_COLUMNS are all granted", () => {
    for (const c of TEST_COLUMNS) expect(testsUpdate, `tests.${c}`).toContain(c);
  });

  it("testUpdate stays inside the grant for a draft and for a saved test", () => {
    const draft = testUpdate(parsed, { saved: false, title: "", taken_on: null, teacher: "", question_count: null }, "ready");
    const saved = testUpdate(parsed, { saved: true, title: "", taken_on: null, teacher: "", question_count: null }, "reading");
    expect(Object.keys(saved)).toEqual(expect.arrayContaining(["title", "taken_on", "teacher"]));
    for (const k of [...Object.keys(draft), ...Object.keys(saved)]) expect(testsUpdate, `tests.${k}`).toContain(k);
  });

  it("questionsUpdate stays inside the grant", () => {
    for (const k of Object.keys(questionsUpdate({ style: "" }, 2, 5, ["Gas laws"]))) expect(testsUpdate, `tests.${k}`).toContain(k);
  });

  it("never writes the columns only the Edge Functions may write", () => {
    expect(testsUpdate).not.toContain("detected");
    expect(testsUpdate).not.toContain("read_error");
    expect(fullGrant("update", "test_pages")).toBe(false);
  });

  it("can replace a test's questions", () => {
    expect(fullGrant("insert", "test_questions")).toBe(true);
    expect(fullGrant("delete", "test_questions")).toBe(true);
  });
});
