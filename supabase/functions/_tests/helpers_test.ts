// Unit tests for the functions' pure helpers. Run: deno test supabase/functions/_tests
import { assertEquals } from "jsr:@std/assert@1";
import { formatNote, lengthCap, planMix } from "../write-practice/plan.ts";
import { clampPoints, verdictFor } from "../grade-attempt/score.ts";

Deno.test("lengthCap: a 3-question quiz allows 12, long tests cap at 60", () => {
  assertEquals(lengthCap(3), 12);
  assertEquals(lengthCap(0), 12);
  assertEquals(lengthCap(10), 40);
  assertEquals(lengthCap(40), 60);
});

Deno.test("planMix follows the sources unless the student picked one type", () => {
  assertEquals(planMix("same", 10, 2, 1), { mc: 7, short: 3 });
  assertEquals(planMix("same", 10, 0, 0), { mc: 10, short: 0 });
  assertEquals(planMix("same", 5, 0, 4), { mc: 0, short: 5 });
  assertEquals(planMix("mc", 8, 1, 7), { mc: 8, short: 0 });
  assertEquals(planMix("short", 8, 7, 1), { mc: 0, short: 8 });
});

Deno.test("formatNote names only the types in the set", () => {
  assertEquals(formatNote(7, 3), "7 multiple choice, 3 short answer");
  assertEquals(formatNote(0, 4), "4 short answer");
  assertEquals(formatNote(5, 0), "5 multiple choice");
});

Deno.test("clampPoints keeps Claude's score inside the question and on half points", () => {
  assertEquals(clampPoints(3, 2), 2);
  assertEquals(clampPoints(-1, 2), 0);
  assertEquals(clampPoints(1.3, 2), 1.5);
  assertEquals(clampPoints(1.2, 2), 1);
  assertEquals(clampPoints(Number.NaN, 2), 0);
});

Deno.test("verdictFor", () => {
  assertEquals(verdictFor(2, 2), "correct");
  assertEquals(verdictFor(0.5, 2), "partial");
  assertEquals(verdictFor(0, 2), "wrong");
});
