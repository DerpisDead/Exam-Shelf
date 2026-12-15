// Pure scoring helpers for grade-attempt, kept apart so tests can import them.

export function verdictFor(points: number, max: number): "correct" | "partial" | "wrong" {
  if (points >= max - 1e-9) return "correct";
  if (points > 0) return "partial";
  return "wrong";
}

export function clampPoints(p: number, max: number) {
  if (!Number.isFinite(p)) return 0;
  return Math.round(Math.max(0, Math.min(max, p)) * 2) / 2; // half points at most
}
