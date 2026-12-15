// Practice set card (design system PracticeCard) used on Practice, Writing and Shelf.
import type { ReactNode } from "react";
import type { ClassRow, SetRow, TestRow } from "../data/queries";
import { shortDate } from "../lib/format";
import { TestPaper, Paper } from "./paper";

export function setSources(set: SetRow, tests: TestRow[]): TestRow[] {
  return set.source_test_ids.map((id) => tests.find((t) => t.id === id)).filter((t): t is TestRow => !!t);
}

/** "Made from your Oct 14 and Sep 22 tests." */
export function madeFrom(set: SetRow, tests: TestRow[]): string {
  const src = setSources(set, tests);
  if (src.length === 0) return "Made from tests on your shelf.";
  const dates = src.map((t) => shortDate(t.taken_on ?? t.created_at));
  const joined = dates.length <= 1 ? dates.join("") : `${dates.slice(0, -1).join(", ")} and ${dates[dates.length - 1]}`;
  return `Made from your ${joined} ${src.length === 1 ? "test" : "tests"}.`;
}

export function PracticeCard({
  set,
  tests,
  classes,
  fine,
  action,
  chip,
}: {
  set: SetRow;
  tests: TestRow[];
  classes: ClassRow[];
  fine?: string;
  action: ReactNode;
  chip?: string;
}) {
  const src = setSources(set, tests)[0];
  const cls = classes.find((c) => c.id === set.class_id);
  return (
    <article className="es-card es-practice">
      <span className="es-chip es-chip--mono" aria-hidden="true">{chip ?? `${set.length} QUESTIONS`}</span>
      <div className="es-practice__art">
        {src ? <TestPaper test={src} cls={cls} /> : <Paper color={cls?.color ?? "cobalt"} head={set.title} lines={[]} />}
      </div>
      <h3 className="es-practice__title">{set.title}</h3>
      <p className="es-practice__fine">{fine ?? madeFrom(set, tests)}</p>
      {action}
    </article>
  );
}
