// Class colours and codes (screen 01 behaviour): colours follow the design system's order and
// repeat after six; codes default to the first letters of the first two words, dropping "AP".

export const CLASS_COLORS = ["cobalt", "tomato", "sun", "moss", "plum", "sky"] as const;
export type ClassColor = (typeof CLASS_COLORS)[number];

export function nextColor(used: string[]): ClassColor {
  for (const c of CLASS_COLORS) if (!used.includes(c)) return c;
  return CLASS_COLORS[used.length % CLASS_COLORS.length];
}

export function defaultCode(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((w) => w.toUpperCase() !== "AP");
  if (words.length === 0) return "";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function colorVar(color: string | null | undefined): string {
  return `var(--subject-${color && (CLASS_COLORS as readonly string[]).includes(color) ? color : "cobalt"})`;
}
