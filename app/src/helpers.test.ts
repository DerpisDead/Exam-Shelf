import { describe, expect, it } from "vitest";
import { clock, joinAnd, longDate, metaDate, pct, plural, shortDate } from "./lib/format";
import { colorVar, defaultCode, nextColor } from "./lib/classes";
import { defaultMinutes, lengthCap, lengthChoices } from "./screens/MakePractice";
import { symbolsFor } from "./screens/Take";
import { checkPdf, guessClass } from "./screens/AddTest";
import { fmtPts } from "./screens/Practice";
import { madeFrom } from "./ui/practice";
import type { ClassRow, SetRow, TestRow } from "./data/queries";

describe("format", () => {
  it("reads plain dates as calendar days", () => {
    expect(metaDate("2026-10-04")).toBe("OCT 04");
    expect(longDate("2026-10-14")).toBe("Oct 14, 2026");
    expect(shortDate("2026-09-22")).toBe("Sep 22");
    expect(metaDate(null)).toBe("");
  });
  it("formats the timer, plurals, lists and percents", () => {
    expect(clock(1868)).toBe("31:08");
    expect(clock(3725)).toBe("1:02:05");
    expect(clock(-4)).toBe("00:00");
    expect(plural(1, "question")).toBe("1 question");
    expect(plural(3, "question")).toBe("3 questions");
    expect(joinAnd([5, 16, 22])).toBe("5, 16 and 22");
    expect(joinAnd(["Q 4"])).toBe("Q 4");
    expect(pct(46.2)).toBe("46%");
    expect(pct(null)).toBe("—");
    expect(fmtPts(7)).toBe("7");
    expect(fmtPts(6.5)).toBe("6.5");
  });
});

describe("classes", () => {
  it("defaults the code from the name, dropping AP", () => {
    expect(defaultCode("AP Chemistry")).toBe("CH");
    expect(defaultCode("US History")).toBe("UH");
    expect(defaultCode("Pre-Calculus")).toBe("PC");
    expect(defaultCode("")).toBe("");
  });
  it("hands out colours in order, then repeats", () => {
    expect(nextColor([])).toBe("cobalt");
    expect(nextColor(["cobalt", "tomato"])).toBe("sun");
    expect(nextColor(["cobalt", "tomato", "sun", "moss", "plum", "sky"])).toBe("cobalt");
    expect(colorVar("nope")).toBe("var(--subject-cobalt)");
  });
});

describe("make practice", () => {
  it("caps length the same way the function does", () => {
    expect(lengthCap(3)).toBe(12);
    expect(lengthCap(24)).toBe(60);
    expect(lengthChoices(24)).toEqual([12, 24, 36]);
    expect(lengthChoices(1)).toEqual([1, 2]);
    expect(defaultMinutes(10)).toBe(20);
    expect(defaultMinutes(1)).toBe(5);
  });
  it("offers science and maths symbols by class name", () => {
    expect(symbolsFor("AP Chemistry")).toContain("→");
    expect(symbolsFor("Calculus BC")).toContain("√");
    expect(symbolsFor("English 10")).toEqual([]);
  });
  it("says which tests a set was made from", () => {
    const tests = [
      { id: "a", taken_on: "2026-10-14", created_at: "2026-10-15T00:00:00Z" },
      { id: "b", taken_on: "2026-09-22", created_at: "2026-09-23T00:00:00Z" },
    ] as TestRow[];
    expect(madeFrom({ source_test_ids: ["a", "b"] } as SetRow, tests)).toBe("Made from your Oct 14 and Sep 22 tests.");
    expect(madeFrom({ source_test_ids: ["a"] } as SetRow, tests)).toBe("Made from your Oct 14 test.");
    expect(madeFrom({ source_test_ids: ["gone"] } as SetRow, tests)).toBe("Made from tests on your shelf.");
  });
});

describe("add a test", () => {
  const classes = [
    { id: "1", name: "AP Chemistry", teacher: "Mr. Okafor" },
    { id: "2", name: "US History", teacher: "Ms. Reyes" },
  ] as ClassRow[];
  it("matches the read class by course or teacher", () => {
    expect(guessClass(classes, { course: "Chemistry" })?.id).toBe("1");
    expect(guessClass(classes, { teacher: "Ms. Reyes" })?.id).toBe("2");
    expect(guessClass(classes, { course: "Spanish 2", teacher: null })).toBeUndefined();
  });
  it("refuses files that aren't readable PDFs", async () => {
    const pdf = (s: string) => new File([s], "t.pdf", { type: "application/pdf" });
    expect(await checkPdf(pdf("%PDF-1.7\n1 0 obj\n%%EOF"))).toBeNull();
    expect(await checkPdf(pdf("PK\u0003\u0004zip"))).toMatch(/isn't a PDF/);
    expect(await checkPdf(pdf("%PDF-1.7\ntrailer << /Encrypt 5 0 R >>"))).toMatch(/password/);
    const big = { size: 41 * 1024 * 1024, slice: () => new Blob(["%PDF-"]) } as unknown as File;
    expect(await checkPdf(big)).toMatch(/over 40 MB/);
  });
});
