// Small formatting helpers shared by every screen. Dates follow the specs: mono caps in meta lines
// ("OCT 14"), sentence case in prose ("Oct 14, 2026").

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parse(d: string | Date): Date {
  if (d instanceof Date) return d;
  // Plain dates (YYYY-MM-DD) are calendar days, not instants: read them in local time.
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) {
    const [y, m, day] = d.split("-").map(Number);
    return new Date(y, m - 1, day);
  }
  return new Date(d);
}

/** "OCT 14" */
export function metaDate(d: string | Date | null | undefined): string {
  if (!d) return "";
  const x = parse(d);
  return `${MONTHS[x.getMonth()].toUpperCase()} ${String(x.getDate()).padStart(2, "0")}`;
}

/** "Oct 14, 2026" */
export function longDate(d: string | Date | null | undefined): string {
  if (!d) return "";
  const x = parse(d);
  return `${MONTHS[x.getMonth()]} ${x.getDate()}, ${x.getFullYear()}`;
}

/** "Oct 14" */
export function shortDate(d: string | Date | null | undefined): string {
  if (!d) return "";
  const x = parse(d);
  return `${MONTHS[x.getMonth()]} ${x.getDate()}`;
}

/** "October 2026" */
export function monthLabel(d: string | Date): string {
  const x = parse(d);
  return x.toLocaleString("en-US", { month: "long", year: "numeric" });
}

export function pct(n: number | null | undefined): string {
  return n == null ? "—" : `${Math.round(Number(n))}%`;
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** "31:08" */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0 ? `${h}:${pad2(m)}:${pad2(r)}` : `${pad2(m)}:${pad2(r)}`;
}

/** "3 questions" / "1 question" */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Join a list the way people write it: "5, 16 and 22". */
export function joinAnd(items: (string | number)[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Today as YYYY-MM-DD in the student's own time zone. */
export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
