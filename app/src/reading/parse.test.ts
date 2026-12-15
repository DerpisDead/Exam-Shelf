// Synthetic test text (not a real school's test) in the shapes pdf.js and Tesseract produce.
import { describe, expect, it } from "vitest";
import { findDate, parseTest, type PageText } from "./parse";

const pdf = (...texts: string[]): PageText[] => texts.map((text, i) => ({ page_no: i + 1, text, confidence: 100, ocr: false }));
const ocr = (confidence: number, ...texts: string[]): PageText[] => texts.map((text, i) => ({ page_no: i + 1, text, confidence, ocr: true }));

const CHEM = `AP Chemistry          Mr. Okafor
Unit 4 Test: Stoichiometry
Name: ______________   Date: 11/18/2026   Period: ___

1. How many grams of O2 are needed to burn 12.0 g of CH4 completely? (3 pts)
A. 12.0 g
B. 24.0 g
C. 48.0 g
D. 96.0 g
2. Which reactant is limiting when 5.0 g of H2 reacts with 32.0 g of O2?
A) H2     B) O2
C) Neither     D) Both
3. A student collects 8.2 g of product when the theoretical yield is 10.0 g.
What is the percent yield? Show your work. [4 points]
4. Balance: __ Al + __ O2 → __ Al2O3`;

describe("parseTest on a clean digital PDF", () => {
  const r = parseTest(pdf(CHEM));

  it("reads the header", () => {
    expect(r.title).toBe("Unit 4 Test: Stoichiometry");
    expect(r.teacher).toBe("Mr. Okafor");
    expect(r.course).toBe("AP Chemistry");
    expect(r.kind).toBe("test");
    expect(r.taken_on).toBe("2026-11-18");
  });

  it("splits questions and choices", () => {
    expect(r.questions.map((q) => q.number)).toEqual([1, 2, 3, 4]);
    expect(r.questions[0]).toMatchObject({ type: "mc", points: 3, options: ["12.0 g", "24.0 g", "48.0 g", "96.0 g"] });
    expect(r.questions[0].stem).toBe("How many grams of O2 are needed to burn 12.0 g of CH4 completely?");
    expect(r.questions[1]).toMatchObject({ type: "mc", options: ["H2", "O2", "Neither", "Both"] });
    expect(r.questions[2]).toMatchObject({ type: "short", points: 4 });
    expect(r.questions[2].stem).toContain("What is the percent yield?");
    expect(r.questions[3].type).toBe("short");
    expect(r.format).toMatchObject({ mc: 2, short: 2, points_total: 9 });
  });

  it("is confident", () => {
    expect(r.doubts).toEqual([]);
    expect(r.confident).toBe(true);
  });
});

describe("parseTest on OCR text", () => {
  it("keeps going across pages and puts each question on its page", () => {
    const r = parseTest(ocr(88, "Quiz 3: Cell Transport\n1. What moves water across a membrane?\na. osmosis\nb. diffusion\nc. active transport", "2. Define a hypertonic solution.\n3. Q is a stray letter, not a choice."));
    expect(r.kind).toBe("quiz");
    expect(r.questions.map((q) => [q.number, q.page_no, q.type])).toEqual([[1, 1, "mc"], [2, 2, "short"], [3, 2, "short"]]);
    expect(r.questions[0].options).toEqual(["osmosis", "diffusion", "active transport"]);
    expect(r.confident).toBe(true);
  });

  it("treats long lower-case parts as sub-questions, not choices", () => {
    const r = parseTest(pdf("1. A ball is thrown upward at 12 m/s.\na) Calculate the maximum height the ball reaches above the launch point.\nb) How long does the ball take to return to the hand that threw it?\n2. State Newton's second law."));
    expect(r.questions[0].type).toBe("short");
    expect(r.questions[0].stem).toContain("(a) Calculate the maximum height");
  });

  it("is not confident when text confidence is low", () => {
    const r = parseTest(ocr(52, "1. What is 2 + 2?\n2. What is 3 + 3?"));
    expect(r.confident).toBe(false);
    expect(r.doubts.join()).toMatch(/confidence/);
  });

  it("is not confident when numbering skips more than one question", () => {
    const r = parseTest(pdf("1. One?\n2. Two?\n5. Five?\n8. Eight?"));
    expect(r.questions.map((q) => q.number)).toEqual([1, 2, 5, 8]);
    expect(r.confident).toBe(false);
  });

  it("does not take a number inside a stem as a new question", () => {
    const r = parseTest(pdf("1. Solve for x:\n12. 0 is not a question\n2. Next one."));
    expect(r.questions.map((q) => q.number)).toEqual([1, 2]);
    expect(r.questions[0].stem).toContain("12. 0 is not a question");
  });

  it("continues numbering when a section restarts at 1", () => {
    const r = parseTest(pdf("Part I\n1. First?\n2. Second?\nPart II\n1. Third?\n2. Fourth?"));
    expect(r.questions.map((q) => q.number)).toEqual([1, 2, 3, 4]);
    expect(r.questions[1].stem).toBe("Second? Part II");
  });
});

describe("parseTest edge cases", () => {
  it("handles an empty page and no questions", () => {
    const r = parseTest(ocr(0, ""));
    expect(r.questions).toEqual([]);
    expect(r.pages[0].unreadable).toBe(true);
    expect(r.confident).toBe(false);
    expect(r.title).toBeNull();
    expect(r.taken_on).toBeNull();
  });

  it("never guesses a date from a blank", () => {
    const r = parseTest(pdf("Chapter 7 Quiz\nDate: ________\n1. A?\n2. B?"));
    expect(r.taken_on).toBeNull();
    expect(r.title).toBe("Chapter 7 Quiz");
  });

  it("handles a long title and a teacher with two names", () => {
    const r = parseTest(pdf("Honors World History — Ms. De La Cruz\nUnit 9 Assessment: Revolutions in France, Haiti and Latin America, 1789 to 1830\n1. Who led the Haitian Revolution?\n2. Name one cause of the French Revolution."));
    expect(r.teacher).toBe("Ms. De La Cruz");
    expect(r.course).toBe("Honors World History");
    expect(r.title).toBe("Unit 9 Assessment: Revolutions in France, Haiti and Latin America, 1789 to 1830");
  });
});

describe("findDate", () => {
  it.each([
    ["Date: 11/18/2026", "2026-11-18"],
    ["Given Dec 3, 2026", "2026-12-03"],
    ["3rd December 2026", "2026-12-03"],
    ["2026-04-09", "2026-04-09"],
    ["9/31/2026", null],
    ["Date: ____", null],
  ])("%s", (text, want) => expect(findDate(text)).toBe(want));
});

describe("doubts that catch a bad OCR read", () => {
  it("flags choices left in a stem", () => {
    const r = parseTest(pdf("1. Which reactant is limiting? B) O2 C) Neither D) Both\n2. Next?"));
    expect(r.doubts.join()).toMatch(/choices ended up/);
  });
  it("flags a question that lost choices", () => {
    const r = parseTest(pdf("1. One?\nA. a\nB. b\n2. Two?\nA. a\nB. b\nC. c\nD. d\n3. Three?\nA. a\nB. b\nC. c\nD. d"));
    expect(r.doubts.join()).toMatch(/fewer choices/);
  });
  it("does not flag tests that mix two- and four-choice questions evenly", () => {
    const r = parseTest(pdf("1. True or false?\nA. True\nB. False\n2. Two?\nA. a\nB. b\nC. c\nD. d"));
    expect(r.confident).toBe(true);
  });
  it("flags shaky OCR lines", () => {
    const r = parseTest([{ page_no: 1, text: "1. One?\n2. Two?", confidence: 90, ocr: true, shaky: 2 }]);
    expect(r.doubts.join()).toMatch(/2 question or choice lines hard to read/);
  });
});

it("keeps a choice OCR couldn't read as an empty choice, and doubts it", () => {
  const r = parseTest(ocr(90, "1. How many grams?\nA.\nB. 24.0 g\nC. 48.0 g\nD. 96.0 g\n2. Next?"));
  expect(r.questions[0]).toMatchObject({ type: "mc", options: ["", "24.0 g", "48.0 g", "96.0 g"] });
  expect(r.doubts.join()).toMatch(/a choice has no text/);
});
