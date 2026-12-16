// The paper: a typeset page standing in for a test (design system TestCard art), filled from the
// test's own text so every thumbnail shows that test's real first questions.
import type { MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Link, useNavigate, type NavigateFunction } from "react-router-dom";
import { until, viewTransition } from "../lib/motion";
import { useTilt } from "../lib/tilt";
import type { ClassRow, TestRow } from "../data/queries";
import { colorVar } from "../lib/classes";
import { metaDate } from "../lib/format";
import { Icon } from "./Icon";
import { Disc, ScoreBlock } from "./kit";

export function firstQuestions(body: string, n = 2): string[] {
  return body
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, n);
}

export function shortName(cls: ClassRow | undefined, test: Pick<TestRow, "title" | "kind">): string {
  const course = cls?.name.replace(/^AP\s+/i, "AP ") ?? "";
  const unit = test.title.split(":")[0];
  return course ? `${course} · ${unit}` : unit;
}

export function Paper({ color, head, lines, mc, className, style }: { color: string; head: string; lines: string[]; mc?: boolean; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`es-paper ${className ?? ""}`} aria-hidden="true" style={style}>
      <div className="es-paper__band" style={{ background: colorVar(color) }} />
      <div className="es-paper__body">
        <div className="es-paper__head">{head}</div>
        <div className="es-paper__name" />
        {lines.length === 0 && (
          <>
            <div className="es-paper__q">
              <div className="paper-line" />
              <div className="paper-line paper-line--short" />
            </div>
            <div className="es-paper__q">
              <div className="paper-line" />
            </div>
          </>
        )}
        {lines.map((l, i) => (
          <div className="es-paper__q" key={i}>
            <div>{l}</div>
            {i === 0 && mc && (
              <div className="es-paper__opts">
                <span>A</span>
                <span>B</span>
                <span>C</span>
                <span>D</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function TestPaper({ test, cls, className }: { test: TestRow; cls?: ClassRow; className?: string }) {
  const fmt = (test.format ?? {}) as { mc?: number };
  return (
    <Paper
      color={cls?.color ?? "cobalt"}
      head={shortName(cls, test)}
      lines={firstQuestions(test.body_text)}
      mc={(fmt.mc ?? 0) > 0}
      className={className}
    />
  );
}

export function MiniPaper({ color, id }: { color: string; id?: string }) {
  return (
    <span className="mini-paper" aria-hidden="true" data-paper={id}>
      <b style={{ background: colorVar(color) }} />
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

export function testMeta(test: Pick<TestRow, "question_count" | "taken_on" | "created_at">): string {
  const parts: string[] = [];
  if (test.question_count) parts.push(`${test.question_count} Q`);
  parts.push(metaDate(test.taken_on ?? test.created_at));
  return parts.join(" · ");
}

function scoreLabel(test: TestRow) {
  if (test.status === "reading" || test.status === "uploading") return "Reading pages";
  return null;
}

// ---------- The paper opens into the test ----------
// The card's sheet of paper and the Test page's paper share one view-transition name for the
// length of the navigation, so the sheet moves and grows into place (and shrinks back on Back).

function namePaper(id: string): HTMLElement | null {
  const box = document.querySelector<HTMLElement>(`[data-paper="${CSS.escape(id)}"]`);
  // A test card marks its art box; the sheet itself is the first thing inside it.
  const el = (box?.matches(".es-test__art") ? box.firstElementChild : box) as HTMLElement | null;
  if (el) el.style.viewTransitionName = "test-paper";
  return el;
}

/** onClick for a link to a test: plain clicks open with the paper transition. */
export function usePaperOpen(testId: string) {
  const navigate = useNavigate();
  return (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const card = namePaper(testId);
    viewTransition("paper", async () => {
      if (card) card.style.viewTransitionName = "";
      flushSync(() => navigate(`/test/${testId}`));
      await until(() => !!document.querySelector(".pages__art"), 800);
    });
  };
}

/** Back from a test: the paper shrinks back into the card or row it came from. */
export function paperBack(navigate: NavigateFunction, testId: string) {
  const go = () => (window.history.length > 1 ? navigate(-1) : navigate("/"));
  viewTransition("paper-back", async () => {
    go();
    await until(() => !document.querySelector(".pages__art"), 800);
    await until(() => !!document.querySelector(`[data-paper="${CSS.escape(testId)}"]`), 400);
    const el = namePaper(testId);
    if (el) setTimeout(() => (el.style.viewTransitionName = ""), 600);
  });
}

export function TestCard({ test, cls }: { test: TestRow; cls?: ClassRow }) {
  const open = usePaperOpen(test.id);
  const tilt = useTilt();
  const reading = scoreLabel(test);
  const aria = [test.title, test.teacher, test.best_percent != null ? `best ${Math.round(test.best_percent)}%` : "not taken"].filter(Boolean).join(", ");
  return (
    <Link className="es-card es-test es-press" to={`/test/${test.id}`} aria-label={aria} onClick={open} data-vt-own="" {...tilt}>
      <span className="es-test__glare" aria-hidden="true" />
      <div className="es-test__art" data-paper={test.id}>
        <TestPaper test={test} cls={cls} />
      </div>
      <div className="es-test__row">
        <div>
          <h3 className="es-test__name">{test.title || "Untitled test"}</h3>
          <p className="es-test__meta">{test.teacher || cls?.teacher}</p>
        </div>
        {reading ? (
          <div className="es-test__score">
            <span>{reading}</span>
          </div>
        ) : (
          <ScoreBlock percent={test.best_percent} />
        )}
      </div>
      <div className="es-test__foot">
        <span className="es-test__meta es-mono">{testMeta(test)}</span>
        {cls && <Disc code={cls.code} color={cls.color} size="sm" />}
      </div>
    </Link>
  );
}

export function TestRowLink({ test, cls, meta, right }: { test: TestRow; cls?: ClassRow; meta?: React.ReactNode; right?: React.ReactNode }) {
  const open = usePaperOpen(test.id);
  return (
    <Link className="testrow" to={`/test/${test.id}`} onClick={open} data-vt-own="">
      <MiniPaper color={cls?.color ?? "cobalt"} id={test.id} />
      <span className="testrow__body">
        <span className="testrow__name">{test.title || "Untitled test"}</span>
        <span className="testrow__meta">{meta ?? <span className="es-mono">{testMeta(test)}</span>}</span>
      </span>
      {right ?? <ScoreBlock percent={test.best_percent} cls="testrow__score" />}
    </Link>
  );
}

export function Chevron() {
  return (
    <span className="es-row__chev">
      <Icon name="chevron-right" size={18} />
    </span>
  );
}
