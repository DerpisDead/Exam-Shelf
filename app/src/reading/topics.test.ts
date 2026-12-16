import { describe, expect, it } from "vitest";
import { parseTest } from "./parse";
import { findTopics, headingTopic, titleTopic, vocabTopic } from "./topics";

describe("titleTopic", () => {
  it("takes the part after a colon or dash", () => {
    expect(titleTopic("Unit 4 Test: Stoichiometry")).toBe("Stoichiometry");
    expect(titleTopic("Ch. 5 Quiz - Cell Division")).toBe("Cell Division");
  });
  it("drops course names, unit numbers and test words", () => {
    expect(titleTopic("Stoichiometry Test")).toBe("Stoichiometry");
    expect(titleTopic("Chemistry Unit 4 Test")).toBeNull();
    expect(titleTopic("AP Biology Chapter 7 Quiz")).toBeNull();
    expect(titleTopic(null)).toBeNull();
  });
});

describe("headingTopic", () => {
  it("names the topic of a labelled section", () => {
    expect(headingTopic("Part B: Limiting Reactants")).toBe("Limiting Reactants");
    expect(headingTopic("Section 2 - Gas Laws (10 pts)")).toBe("Gas Laws");
    expect(headingTopic("BALANCING EQUATIONS")).toBe("Balancing Equations");
  });
  it("is a heading with no topic for format labels", () => {
    expect(headingTopic("Part A: Multiple Choice")).toBeNull();
    expect(headingTopic("PART II")).toBeNull();
    expect(headingTopic("SHORT ANSWER")).toBeNull();
  });
  it("isn't a heading for ordinary lines", () => {
    expect(headingTopic("How many moles of O2 are needed?")).toBeUndefined();
    expect(headingTopic("A. 12.0 g")).toBeUndefined();
    expect(headingTopic("NaCl")).toBeUndefined();
  });
});

describe("vocabTopic", () => {
  it("matches common topics", () => {
    expect(vocabTopic("What is the limiting reactant when 4 g of H2 reacts?")).toBe("Limiting reactants");
    expect(vocabTopic("Find the molar mass of CaCO3.")).toBe("Mole conversions");
    expect(vocabTopic("Which organelle makes ATP? A. mitochondria B. ribosome")).toBe("Cell structure");
    expect(vocabTopic("Find the slope of the line through (1,2) and (3,8).")).toBe("Linear equations");
    expect(vocabTopic("What does the word 'mean' mean here?")).toBeNull();
  });
});

describe("findTopics", () => {
  it("ranks topics by how many questions they cover, title first", () => {
    const out = findTopics(
      [
        { stem: "Convert 10 g of NaOH to moles.", options: [] },
        { stem: "Find the molar mass of water.", options: [] },
        { stem: "Which is the limiting reactant?", options: ["H2", "O2"] },
        { stem: "Name this compound.", options: [] },
      ],
      "Unit 4 Test: Stoichiometry",
    );
    expect(out.topics).toEqual(["Stoichiometry", "Mole conversions", "Limiting reactants"]);
    expect(out.perQuestion).toEqual(["Mole conversions", "Mole conversions", "Limiting reactants", "Stoichiometry"]);
  });
  it("lets a section heading win", () => {
    expect(findTopics([{ stem: "How many moles?", options: [], section: "Gas Laws" }]).perQuestion).toEqual(["Gas Laws"]);
  });
});

describe("parseTest with sections", () => {
  const text = [
    "Unit 4 Test: Stoichiometry",
    "Part A: Mole Conversions",
    "1. How many moles are in 36 g of water?",
    "A. 1 B. 2 C. 3 D. 4",
    "2. What is the molar mass of CO2?",
    "A. 28 B. 44 C. 56 D. 12",
    "Part B: Limiting Reactants",
    "Directions: show your work.",
    "3. 4 g of H2 reacts with 32 g of O2. Which runs out first?",
    "4. How much water forms?",
  ].join("\n");
  const r = parseTest([{ page_no: 1, text, confidence: 100, ocr: false }]);
  it("files each question under its section and keeps headings out of the choices", () => {
    expect(r.questions.map((q) => q.topic)).toEqual(["Mole Conversions", "Mole Conversions", "Limiting Reactants", "Limiting Reactants"]);
    expect(r.questions[1].options).toEqual(["28", "44", "56", "12"]);
    expect(r.questions[2].stem).not.toMatch(/Directions/);
    expect(r.topics).toEqual(["Stoichiometry", "Mole Conversions", "Limiting Reactants"]);
    expect(r.title).toBe("Unit 4 Test: Stoichiometry");
  });
});
