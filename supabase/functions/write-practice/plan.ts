// Pure planning helpers for write-practice, kept apart so tests can import them.

export type Mix = "same" | "mc" | "short";

/** A 3-question quiz allows up to 12; never more than 60. */
export function lengthCap(sourceQuestions: number) {
  return Math.min(60, Math.max(12, sourceQuestions * 4));
}

/** How many of each type to write, following the sources' mix unless the student chose one. */
export function planMix(mix: Mix, length: number, srcMc: number, srcShort: number) {
  if (mix === "mc") return { mc: length, short: 0 };
  if (mix === "short") return { mc: 0, short: length };
  const total = srcMc + srcShort;
  const mc = total === 0 ? length : Math.round((length * srcMc) / total);
  return { mc, short: length - mc };
}

export function formatNote(mc: number, short: number) {
  const parts = [];
  if (mc) parts.push(`${mc} multiple choice`);
  if (short) parts.push(`${short} short answer`);
  return parts.join(", ");
}
