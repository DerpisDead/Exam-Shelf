// Topics without a model: from the test's section headings ("Part B: Limiting Reactants"), its title
// ("Unit 4 Test: Stoichiometry"), and a list of common school topics matched against each question.
// Claude's reader replaces these when a key is set. Pure: no I/O.

export type TopicInput = { stem: string; options: string[]; section?: string | null };

/** Section labels that name a question format, not a topic. */
const FORMAT_WORDS =
  /^(multiple[- ]choice|short[- ]answers?|free[- ]response|true[ /-]*(or[ ]*)?false|matching|fill[- ]in[- ]the[- ]blanks?|bonus|extra[- ]credit|directions?|instructions?|essays?|calculations?|problems?|word[- ]bank|constructed[- ]response|open[- ]response|written[- ]response|vocabulary|questions?|answers?|work|show your work|part [a-z0-9]+|section [a-z0-9]+)$/i;

/** "Part B: Limiting Reactants", "Section 2 - Gas Laws", "PART II". Group 1 is the name, if any. */
const LABELLED = /^(?:part|section)\s+(?:[A-H]|[IVX]{1,4}|\d{1,2})\b\s*[:.\-–—)]?\s*(.*)$/i;

/** A line that opens a new section of the test. Returns the topic it names (null for "Part B" or "Multiple Choice"), or undefined if it isn't a heading. */
export function headingTopic(line: string): string | null | undefined {
  const s = line.trim();
  const m = s.match(LABELLED);
  if (m) return topicName(m[1].replace(/\(.*?\)/g, ""));
  // A short all-caps line ("BALANCING EQUATIONS", "MULTIPLE CHOICE") with no digits.
  if (s.length <= 48 && /^[A-Z][A-Z &/'’,-]+$/.test(s) && s.replace(/[^A-Z]/g, "").length >= 6 && s.split(/\s+/).length <= 6) return topicName(s);
  return undefined;
}

function titleCase(s: string): string {
  const small = new Set(["and", "or", "of", "the", "in", "on", "to", "a", "an", "for", "vs"]);
  return s
    .toLowerCase()
    .split(" ")
    .map((w, i) => (i > 0 && small.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

/** Clean a heading or title fragment into a topic name, or null if it names nothing. */
function topicName(raw: string): string | null {
  let s = raw.replace(/[_*]+/g, " ").replace(/\s+/g, " ").replace(/^[\s:.\-–—]+|[\s:.\-–—]+$/g, "").trim();
  s = s.replace(/\s*[([]\s*\d+\s*(pts?|points?|marks?)\s*[)\]]\s*$/i, "").trim();
  if (!s || s.length < 4 || s.length > 48 || FORMAT_WORDS.test(s) || !/[a-z]{3}/i.test(s)) return null;
  return s === s.toUpperCase() ? titleCase(s) : s.charAt(0).toUpperCase() + s.slice(1);
}

const TITLE_NOISE =
  /\b(unit|chapter|ch|module|lesson|topic|test|quiz|exam|midterm|final|assessment|review|retake|practice|version|form|period|honors|hon|ap|ib|accelerated|chemistry|biology|physics|algebra|geometry|pre-?calculus|calculus|statistics|history|english|science|math|mathematics|spanish|french|economics|government|psychology|anatomy|physiology)\b\.?/gi;

/** The topic a test's title names, if any: "Unit 4 Test: Stoichiometry" gives "Stoichiometry"; "Chemistry Unit 4 Test" gives null. */
export function titleTopic(title: string | null | undefined): string | null {
  if (!title) return null;
  const after = title.match(/[:–—]\s*(.+)$/) ?? title.match(/\s-\s(.+)$/);
  const from = after ? after[1] : title;
  const left = from.replace(TITLE_NOISE, " ").replace(/\b[A-Z]?\d+[A-Z]?\b|#/g, " ").replace(/\b(on|and|the|of)\s*$/i, "");
  return topicName(left);
}

/** Common topics, most specific first. A question takes the first that matches its text. */
const VOCAB: [string, RegExp][] = [
  ["Supply and demand", /\bsupply and demand|\bsupply curve|\bdemand curve|\bequilibrium price/i],
  // chemistry
  ["Limiting reactants", /\blimiting (reactant|reagent)|\bexcess (reactant|reagent)/i],
  ["Percent yield", /\b(percent|percentage|theoretical|actual) yield/i],
  ["Empirical and molecular formulas", /\b(empirical|molecular) formula/i],
  ["Percent composition", /\bpercent(age)? (composition|by mass)/i],
  ["Molarity and solutions", /\bmolarity\b|\bmol\/L\b|\bsolution concentration|\bdilut/i],
  ["Gas laws", /\b(ideal gas|boyle|charles'?s?|gay-lussac|combined gas|PV ?= ?nRT|partial pressure|STP)\b/i],
  ["Stoichiometry", /\bstoichiometr|\bmole ratio|\bgrams? of \w+ (are|is) (produced|needed|formed|required)|\bhow many (grams|moles)\b/i],
  ["Mole conversions", /\bmoles?\b|\bmolar mass\b|\bavogadro|\b6\.02 ?[x×] ?10/i],
  ["Balancing equations", /\bbalanc(e|ed|ing)\b.*\bequation|\bcoefficients?\b/i],
  ["Reaction types", /\b(synthesis|decomposition|single replacement|double replacement|combustion) reaction/i],
  ["Acids and bases", /\b(acids?|bases?|pH|pOH|neutraliz|titrat|buffer)\b/i],
  ["Thermochemistry", /\b(enthalpy|endothermic|exothermic|specific heat|calorimet|ΔH|joules? of heat)/i],
  ["Equilibrium", /\b(equilibrium|le chatelier|Keq|Kc|Kp)\b/i],
  ["Reaction rates", /\b(reaction rate|rate law|activation energy|catalyst)/i],
  ["Chemical bonding", /\b(ionic|covalent|metallic) bond|\blewis (structure|dot)|\bVSEPR|\belectronegativ|\bpolar(ity)?\b/i],
  ["Periodic trends", /\b(periodic (table|trends?)|atomic radius|ionization energy|electron affinity)/i],
  ["Electron configuration", /\belectron configuration|\borbitals?\b|\bvalence electrons?/i],
  ["Atomic structure", /\b(protons?|neutrons?|isotopes?|atomic number|mass number)\b/i],
  ["Nuclear chemistry", /\b(half-life|radioactive|alpha decay|beta decay|fission|fusion)\b/i],
  ["Redox", /\b(oxidation|reduction|redox|oxidiz|reduc(ed|ing) agent)\b/i],
  // biology
  ["Cell structure", /\b(organelles?|mitochondri|ribosomes?|nucleus|cell membrane|golgi|endoplasmic|chloroplasts?|prokaryot|eukaryot)/i],
  ["Cell transport", /\b(diffusion|osmosis|active transport|hypertonic|hypotonic|isotonic)\b/i],
  ["Photosynthesis", /\bphotosynth|\bcalvin cycle|\blight[- ]dependent/i],
  ["Cellular respiration", /\b(cellular respiration|glycolysis|krebs|electron transport chain|fermentation|ATP)\b/i],
  ["Cell division", /\b(mitosis|meiosis|cell cycle|cytokinesis|prophase|metaphase|anaphase|telophase)\b/i],
  ["DNA and protein synthesis", /\b(DNA|RNA|transcription|translation|codons?|replication|protein synthesis)\b/i],
  ["Genetics", /\b(punnett|allele|genotype|phenotype|dominant|recessive|heterozygous|homozygous|mendel)/i],
  ["Evolution", /\b(evolution|natural selection|darwin|adaptation|speciation|common ancestor)\b/i],
  ["Ecology", /\b(ecosystems?|food (web|chain)|trophic|producers?|consumers?|biomes?|carrying capacity)\b/i],
  ["Enzymes", /\benzymes?\b|\bsubstrate\b|\bactive site/i],
  ["Human body systems", /\b(circulatory|respiratory|digestive|nervous|immune|endocrine|skeletal|muscular) system/i],
  // physics
  ["Kinematics", /\b(velocity|acceleration|displacement|free fall|projectile)\b/i],
  ["Forces and Newton's laws", /\b(newton'?s? (first|second|third)? ?law|net force|friction|free[- ]body|normal force|F ?= ?ma)\b/i],
  ["Energy and work", /\b(kinetic energy|potential energy|work done|conservation of energy|joules?)\b/i],
  ["Momentum", /\b(momentum|impulse|collisions?)\b/i],
  ["Circular motion and gravity", /\b(centripetal|circular motion|orbit|gravitational)\b/i],
  ["Waves and sound", /\b(waves?|wavelength|amplitude|doppler|hertz|Hz|speed of sound)\b/i],
  ["Electricity", /\b(circuits?|electric current|voltage|resistance|ohm'?s|resistors?|amperes?|amps)\b/i],
  ["Magnetism", /\bmagnet/i],
  ["Light and optics", /\b(refraction|reflection|lens|mirror|optics)\b/i],
  // math
  ["Derivatives", /\bderivative|\bdifferentiat|\bd\/dx|\bf'\(|\btangent line|\brate of change/i],
  ["Integrals", /\bintegra(l|te|tion)|∫|\bantiderivative|\barea under/i],
  ["Limits", /\blimits?\b|\blim\b/i],
  ["Probability", /\bprobability|\bodds\b|\bindependent events|\bat random\b/i],
  ["Statistics", /\b(the mean|mean of|median|standard deviation|variance|histogram|box plot|scatter ?plot|correlation|sample)\b/i],
  ["Trigonometry", /\b(sin|cos|tan|sine|cosine|tangent|trigonometr|radians?|unit circle)\b/i],
  ["Quadratics", /\bquadratic|\bparabola|\bfactor (the|completely)|\bvertex form|x\^?²|x\^2/i],
  ["Exponents and logarithms", /\b(exponents?|exponential|logarithms?|log|ln)\b/i],
  ["Polynomials", /\bpolynomials?\b|\bdegree of\b/i],
  ["Systems of equations", /\bsystems? of (linear )?equations|\bsimultaneous/i],
  ["Linear equations", /\bslope|\by-intercept|\blinear (equation|function)|\by ?= ?mx/i],
  ["Inequalities", /\binequalit/i],
  ["Functions", /\b(functions?|domain|range|f\(x\)|inverse)\b/i],
  ["Triangles", /\btriangles?\b|\bpythag|\bhypotenuse|\bcongruen/i],
  ["Circles", /\bcircles?\b|\bradius\b|\bdiameter\b|\bcircumference\b|\barc\b|\bchord\b/i],
  ["Area and volume", /\b(area|volume|surface area|perimeter)\b/i],
  ["Angles", /\bangles?\b|\bdegrees?\b|\bparallel lines|\btransversal/i],
  ["Fractions and ratios", /\b(fractions?|ratios?|proportions?|percent(age)?)\b/i],
  // history and government
  ["The Constitution", /\b(constitution|bill of rights|amendments?|federalis[mt])/i],
  ["The Civil War", /\bcivil war\b|\bconfedera|\breconstruction\b|\blincoln/i],
  ["World War I", /\bworld war (i|1|one)\b|\bwwi\b/i],
  ["World War II", /\bworld war (ii|2|two)\b|\bwwii\b|\bholocaust|\bnazi/i],
  ["The Cold War", /\bcold war\b|\bsoviet|\bcommunis/i],
  ["Revolutions", /\brevolution(ary)?\b/i],
  // English
  ["Literary devices", /\b(metaphor|simile|personification|alliteration|imagery|irony|foreshadowing|symbolism|hyperbole)\b/i],
  ["Grammar", /\b(subject[- ]verb|pronouns?|adjectives?|adverbs?|clauses?|punctuation|comma|verb tense)\b/i],
  ["Reading comprehension", /\b(main idea|central idea|the author|the passage|the narrator|infer)\b/i],
];

/** The topic a question's text points to, or null. */
export function vocabTopic(text: string): string | null {
  for (const [name, re] of VOCAB) if (re.test(text)) return name;
  return null;
}

const MAX_TOPICS = 8;

/**
 * Topics for each question and for the test, most-tested first. A question's section heading wins,
 * then the first topic its text matches, then the title's topic.
 */
export function findTopics(questions: TopicInput[], title?: string | null): { perQuestion: (string | null)[]; topics: string[] } {
  const fromTitle = titleTopic(title);
  const perQuestion = questions.map((q) => q.section || vocabTopic(`${q.stem} ${q.options.join(" ")}`) || fromTitle);
  const counts = new Map<string, number>();
  perQuestion.forEach((t) => t && counts.set(t, (counts.get(t) ?? 0) + 1));
  // The title names the whole test, so its topic leads.
  const topics = [...counts].sort((a, b) => b[1] - a[1]).map(([t]) => t).filter((t) => t !== fromTitle);
  if (fromTitle) topics.unshift(fromTitle);
  return { perQuestion, topics: topics.slice(0, MAX_TOPICS) };
}
