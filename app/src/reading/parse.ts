// Turns the text of a test's pages into the same fields Claude's reader returns (see
// supabase/functions/read-test/index.ts), using patterns instead of a model. Pure: no I/O.
// Topics come from headings, the title and a list of common topics (topics.ts); the teacher's
// writing style needs a model, so it stays empty here.
import { findTopics, headingTopic } from "./topics";

export type PageText = {
  page_no: number;
  text: string;
  /** 0-100. A PDF text layer counts as 100; OCR pages carry Tesseract's mean word confidence. */
  confidence: number;
  /** True when this page went through OCR (a photo or a scanned PDF page). */
  ocr: boolean;
  /** OCR only: question or choice lines that read poorly. */
  shaky?: number;
};

export type ParsedQuestion = {
  number: number;
  page_no: number | null;
  type: "mc" | "short";
  stem: string;
  options: string[];
  points: number;
  /** The section heading it sits under, or the topic its text points to. */
  topic: string | null;
};

export type Parsed = {
  title: string | null;
  taken_on: string | null;
  kind: "test" | "quiz" | null;
  course: string | null;
  teacher: string | null;
  pages: { page_no: number; text: string; unreadable: boolean }[];
  questions: ParsedQuestion[];
  format: { mc: number; short: number; points_total: number | null; style: string };
  topics: string[];
  /** True when the questions came out cleanly enough to save without a second reader. */
  confident: boolean;
  /** Why it isn't confident, for logs and tests. */
  doubts: string[];
};

const UNREADABLE_CHARS = 20;
const MIN_CONFIDENCE = 70;

/** A line that starts a question: "1.", "1)", "(1)", "Q1", "Question 1:". Group 1 is the number, group 2 the rest. */
const Q_PREFIXED = /^(?:Q|Question|Problem)\s*#?\s*(\d{1,3})\s*[.):\-–]?\s*(.*)$/i;
const Q_PLAIN = /^[([]?(\d{1,3})\s*[.)\]]\s*(.*)$/;
/** An answer choice at the start of a line: "A.", "A)", "(A)", "a)". */
const OPT_START = /^[([]?([A-Ea-e])\s*[.)\]:]\s*(.*)$/;
/** Answer choices later in a line, after a gap: "A) 12 g   B) 24 g". Only capitals, to spare "(a) find…". */
const OPT_INLINE = /(?:^|\s)[([]?([A-E])\s*[.)\]]\s+/g;
const POINTS = /[([]\s*(\d{1,3}(?:\.\d+)?)\s*(?:pts?|points?|marks?)\.?\s*[)\]]|\b(\d{1,3}(?:\.\d+)?)\s*(?:pts|points|marks)\b\.?/i;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const SUBJECTS =
  "Chemistry|Biology|Physics|Algebra(?: I{1,2}| 1| 2)?|Geometry|Pre-?calculus|Calculus(?: AB| BC)?|Statistics|" +
  "U\\.?S\\.? History|World History|European History|History|English(?: Language| Literature)?|Literature|Spanish(?: [1-4I]+)?|French(?: [1-4I]+)?|" +
  "Economics|Macroeconomics|Microeconomics|Government|Psychology|Environmental Science|Earth Science|Computer Science(?: A| Principles)?|Anatomy|Physiology|Physical Science";
const COURSE = new RegExp(`\\b((?:(?:AP|IB|Honors|Hon\\.?|Accelerated)\\s+)?(?:${SUBJECTS})(?:\\s+(?:Honors|SL|HL))?)\\b`, "i");
const TEACHER = /\b(Mr|Mrs|Ms|Miss|Mx|Dr)\.?[ \t]+([A-Z][A-Za-z'’-]+(?:[ \t]+[A-Z][A-Za-z'’-]+){0,2})/;
const TITLE_WORD = /\b(unit|test|quiz|chapter|exam|midterm|final|assessment|review)\b/i;
const FILL_IN = /\b(name|period|date|class|score|hour|block|teacher)\s*[:#]?\s*_{2,}/i;

function clean(line: string): string {
  return line
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/ /g, " ")
    .replace(/[ \t]+$/g, "")
    .replace(/^\s+/, "");
}

function oneLine(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

function validDate(y: number, m: number, d: number): string | null {
  if (y < 100) y += 2000;
  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCMonth() !== m - 1) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** The first real date in the text, as YYYY-MM-DD. US order for slashes. Null if none: never a guess. */
export function findDate(text: string): string | null {
  const iso = text.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (iso) {
    const v = validDate(+iso[1], +iso[2], +iso[3]);
    if (v) return v;
  }
  const us = text.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/);
  if (us) {
    const v = validDate(+us[3], +us[1], +us[2]);
    if (v) return v;
  }
  const named = text.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/i);
  if (named) {
    const v = validDate(+named[3], MONTHS.indexOf(named[1].slice(0, 3).toLowerCase()) + 1, +named[2]);
    if (v) return v;
  }
  const dayFirst = text.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)[a-z]*\.?,?\s+(\d{4})\b/i);
  if (dayFirst) {
    const v = validDate(+dayFirst[3], MONTHS.indexOf(dayFirst[2].slice(0, 3).toLowerCase()) + 1, +dayFirst[1]);
    if (v) return v;
  }
  return null;
}

/** Split "What is x? A) 12 g  B) 24 g" into the text before the choices and the choices by letter. */
function inlineOptions(line: string): { before: string; opts: [string, string][] } | null {
  const marks: { letter: string; at: number; end: number }[] = [];
  for (const m of line.matchAll(OPT_INLINE)) marks.push({ letter: m[1], at: m.index!, end: m.index! + m[0].length });
  if (marks.length < 2) return null;
  // The letters must run in order from wherever they start (A B C, or C D on a second row).
  for (let i = 1; i < marks.length; i++) if (marks[i].letter.charCodeAt(0) !== marks[i - 1].letter.charCodeAt(0) + 1) return null;
  const opts: [string, string][] = marks.map((m, i) => [m.letter, oneLine(line.slice(m.end, marks[i + 1]?.at ?? line.length))]);
  if (opts.some(([, t]) => !t)) return null;
  return { before: oneLine(line.slice(0, marks[0].at)), opts };
}

type Draft = { printed: number; page_no: number; stem: string[]; opts: Map<string, string>; lastOpt: string | null; lower: boolean; section: string | null };

function finish(d: Draft, number: number): ParsedQuestion | null {
  let stem = oneLine(d.stem.join(" "));
  let points = 1;
  const p = stem.match(POINTS);
  if (p) {
    const v = Number(p[1] ?? p[2]);
    if (v > 0 && v <= 100) points = v;
    stem = oneLine(stem.replace(p[0], " "));
  }
  // Choices count only when they run A, B, C… with none missing.
  const letters = [...d.opts.keys()].map((l) => l.toUpperCase()).sort();
  const run = letters.length >= 2 && letters.every((l, i) => l === "ABCDE"[i]);
  let options: string[] = run ? letters.map((l) => d.opts.get(l) ?? d.opts.get(l.toLowerCase()) ?? "") : [];
  // Lower-case (a) (b) parts are usually sub-questions, not choices, when they read like instructions.
  if (run && d.lower && options.some((o) => o.length > 60 || /\?$/.test(o))) {
    stem = oneLine(`${stem} ${letters.map((l) => `(${l.toLowerCase()}) ${d.opts.get(l.toLowerCase())}`).join(" ")}`);
    options = [];
  } else if (!run && d.opts.size) {
    stem = oneLine(`${stem} ${[...d.opts].map(([l, t]) => `${l}) ${t}`).join(" ")}`);
  }
  if (!stem && !options.length) return null;
  return { number, page_no: d.page_no, type: options.length >= 2 ? "mc" : "short", stem, options: options.slice(0, 5), points, topic: d.section };
}

export function parseTest(pages: PageText[]): Parsed {
  const doubts: string[] = [];
  const outPages = pages.map((p) => ({ page_no: p.page_no, text: p.text.trim(), unreadable: p.text.replace(/\s/g, "").length < UNREADABLE_CHARS }));

  const header: string[] = [];
  const questions: ParsedQuestion[] = [];
  const printed: number[] = [];
  let cur: Draft | null = null;
  /** The topic named by the last section heading ("Part B: Gas Laws"), if any. */
  let section: string | null = null;

  const close = () => {
    if (!cur) return;
    const last = questions[questions.length - 1]?.number ?? 0;
    // Keep printed numbers; a section that restarts at 1 continues the count instead of clashing.
    const q = finish(cur, cur.printed > last ? cur.printed : last + 1);
    if (q) {
      questions.push(q);
      printed.push(cur.printed);
    }
    cur = null;
  };

  for (const page of pages) {
    for (const raw of page.text.split(/\r?\n/)) {
      const line = clean(raw);
      if (!line) continue;
      const qm = line.match(Q_PREFIXED) ?? line.match(Q_PLAIN);
      const num = qm ? Number(qm[1]) : NaN;
      const lastPrinted = cur ? (cur as Draft).printed : printed[printed.length - 1] ?? 0;
      // A number only starts a question when it follows the last one (one skipped number allowed),
      // or restarts a section at 1. Anything else, like "2. 5 g" inside a stem, stays text.
      const starts = qm && num >= 1 && ((num > lastPrinted && num <= lastPrinted + 3) || (num === 1 && lastPrinted >= 2));
      if (starts) {
        close();
        cur = { printed: num, page_no: page.page_no, stem: [], opts: new Map(), lastOpt: null, lower: false, section };
        const rest = qm![2] ?? "";
        const inl = rest ? inlineOptions(rest) : null;
        if (inl) {
          cur.stem.push(inl.before);
          for (const [l, t] of inl.opts) cur.opts.set(l, t);
          cur.lastOpt = inl.opts[inl.opts.length - 1][0];
        } else if (rest) cur.stem.push(rest);
        continue;
      }
      // A section heading ends the question before it. Above the first question only "Part …" or
      // "Section …" counts, so an all-caps title stays the title.
      const heading = headingTopic(line);
      if (heading !== undefined && (questions.length || cur || /^(part|section)\b/i.test(line))) {
        close();
        section = heading;
        if (!questions.length) header.push(line);
        continue;
      }
      if (!cur) {
        // Directions between sections aren't part of any question.
        if (!questions.length) header.push(line);
        continue;
      }
      const d: Draft = cur;
      const inl = inlineOptions(line);
      if (inl && (inl.opts[0][0] === "A" || d.opts.size)) {
        if (inl.before && !d.lastOpt) d.stem.push(inl.before);
        for (const [l, t] of inl.opts) d.opts.set(l, t);
        d.lastOpt = inl.opts[inl.opts.length - 1][0];
        continue;
      }
      const om = line.match(OPT_START);
      if (om) {
        const letter = om[1];
        const expected = d.opts.size === 0 ? "a" : String.fromCharCode(Math.max(...[...d.opts.keys()].map((k) => k.toLowerCase().charCodeAt(0))) + 1);
        if (letter.toLowerCase() === expected || (d.opts.size && !d.opts.has(letter))) {
          d.opts.set(letter, oneLine(om[2]));
          d.lastOpt = letter;
          if (letter === letter.toLowerCase()) d.lower = true;
          continue;
        }
      }
      // A plain line continues the last choice if choices have started, otherwise the stem.
      if (d.lastOpt) d.opts.set(d.lastOpt, oneLine(`${d.opts.get(d.lastOpt)} ${line}`));
      else d.stem.push(line);
    }
  }
  close();

  // --- details, from the lines above the first question (or the top of page 1)
  const top = header.length ? header : (pages[0]?.text ?? "").split(/\r?\n/).map(clean).filter(Boolean).slice(0, 12);
  const topText = top.join("\n");
  const titleLine = top.find((l) => TITLE_WORD.test(l) && !FILL_IN.test(l) && l.length <= 90 && !/^(name|date|period)\b/i.test(l));
  const title = titleLine ? oneLine(titleLine.replace(/_{2,}/g, " ")) : null;
  const t = topText.match(TEACHER);
  const teacher = t ? `${t[1]}. ${t[2]}`.replace("Miss.", "Miss") : null;
  const courseM = topText.match(COURSE);
  const course = courseM ? oneLine(courseM[1]) : null;
  const kind = /\bquiz\b/i.test(topText) ? "quiz" : /\b(test|exam|midterm|final|assessment)\b/i.test(topText) ? "test" : null;
  const taken_on = findDate(topText);

  // --- how sure are we
  const readable = pages.filter((_, i) => !outPages[i].unreadable);
  const conf = readable.length ? readable.reduce((s, p) => s + p.confidence, 0) / readable.length : 0;
  let gaps = 0;
  for (let i = 1; i < printed.length; i++) if (printed[i] > printed[i - 1]) gaps += printed[i] - printed[i - 1] - 1;
  if (questions.length < 2) doubts.push(`found ${questions.length} question${questions.length === 1 ? "" : "s"}`);
  if (gaps > 1) doubts.push(`${gaps} question numbers missing`);
  if ((printed[0] ?? 1) > 2) doubts.push(`numbering starts at ${printed[0]}`);
  if (conf < MIN_CONFIDENCE) doubts.push(`text confidence ${Math.round(conf)}`);
  if (outPages.some((p) => p.unreadable)) doubts.push("a page had almost no text");
  if (questions.some((q) => !q.stem)) doubts.push("a question has no text");
  if (questions.some((q) => q.options.some((o) => !o))) doubts.push("a choice has no text");
  const shaky = pages.reduce((n, p) => n + (p.shaky ?? 0), 0);
  if (shaky) doubts.push(`${shaky} question or choice line${shaky === 1 ? "" : "s"} hard to read`);
  // Choices left in a stem ("… of O2 B) 02 C) Neither") mean the letters didn't line up.
  if (questions.some((q) => (q.stem.match(/(?:^|\s)[([]?[A-E][.)]\s/g) ?? []).length >= 2)) doubts.push("choices ended up in a question's text");
  // A multiple-choice question with fewer choices than the others probably lost some.
  const counts = questions.filter((q) => q.type === "mc").map((q) => q.options.length);
  if (counts.length >= 2 && Math.min(...counts) < Math.max(...counts) && counts.filter((c) => c === Math.max(...counts)).length > counts.length / 2) doubts.push("a question has fewer choices than the rest");

  const found = findTopics(questions.map((q) => ({ stem: q.stem, options: q.options, section: q.topic })), title);
  questions.forEach((q, i) => (q.topic = found.perQuestion[i]));

  const mc = questions.filter((q) => q.type === "mc").length;
  const pointsSum = questions.reduce((s, q) => s + q.points, 0);
  return {
    title,
    taken_on,
    kind,
    course,
    teacher,
    pages: outPages,
    questions,
    format: { mc, short: questions.length - mc, points_total: questions.length ? pointsSum : null, style: "" },
    topics: found.topics,
    confident: doubts.length === 0,
    doubts,
  };
}
