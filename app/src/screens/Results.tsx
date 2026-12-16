// Screen 09: the score, topics weakest first, this class so far. On a laptop the review sits beside it.
import { useLayoutEffect, useRef } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useNavigate } from "../lib/nav";
import { qk, useAttemptBundle, useAttempts, useClasses, useLiveRow, useSets, type AttemptBundle } from "../data/queries";
import { pct, plural } from "../lib/format";
import { Header } from "../ui/Header";
import { Button, EmptyState, Kv, Placeholder, Section, TopicRow } from "../ui/kit";
import { fillMeters } from "../lib/motion";
import { RollingScore, Stamp } from "../ui/marks";
import { Dock } from "../ui/Shell";
import { fmtPts } from "./Practice";
import { ReviewPanel } from "./Review";

export function topicTallies(b: AttemptBundle) {
  const m = new Map<string, { got: number; of: number }>();
  for (const q of b.questions) {
    const k = q.topic || "Other";
    const t = m.get(k) ?? { got: 0, of: 0 };
    t.of += 1;
    if (b.answers.get(q.id)?.verdict === "correct") t.got += 1;
    m.set(k, t);
  }
  return [...m].map(([name, t]) => ({ name, ...t })).sort((a, b) => a.got / a.of - b.got / b.of || b.of - a.of);
}

export function Results() {
  const { attemptId } = useParams();
  const bundle = useAttemptBundle(attemptId);
  const navigate = useNavigate();
  const status = bundle.data?.attempt.status;
  useLiveRow("attempts", attemptId, [qk.attempt(attemptId ?? ""), qk.attempts], status === "graded");
  const attempts = useAttempts();
  const sets = useSets();
  const classes = useClasses();
  const topicsRef = useRef<HTMLDivElement>(null);
  const filled = useRef(false);
  useLayoutEffect(() => {
    if (filled.current || !topicsRef.current || status !== "graded") return;
    filled.current = true;
    fillMeters(topicsRef.current);
  });

  if (bundle.isPending) {
    return (
      <div>
        <Header title="Results" left={null} hero=" " />
        <div className="stack-pad" style={{ paddingTop: "var(--space-6)" }}><Placeholder h={220} /></div>
      </div>
    );
  }
  if (!bundle.data) {
    return (
      <div className="page--bare">
        <Header title="Results" />
        <div className="sp-6" />
        <div className="es-pad"><EmptyState icon="chart-line" title="These results aren't here" action={<Button sm onClick={() => navigate("/practice")}>Go to Practice</Button>} /></div>
      </div>
    );
  }

  const b = bundle.data;
  const a = b.attempt;
  if (a.status === "in_progress") return <Navigate to={`/take/${a.id}`} replace />;
  const grading = a.status === "grading";
  const cls = classes.data?.find((c) => c.id === b.set.class_id);
  const shortCount = b.questions.filter((q) => q.type === "short").length;
  const ungraded = b.questions.filter((q) => q.type === "short" && b.answers.get(q.id)?.verdict == null && (b.answers.get(q.id)?.response ?? "").trim()).length;
  const correct = b.questions.filter((q) => b.answers.get(q.id)?.verdict === "correct").length;
  const perfect = !grading && correct === b.questions.length;
  const topics = topicTallies(b);
  const minutes =
    b.set.time_limit_minutes && a.time_left_seconds != null
      ? Math.max(1, Math.round(b.set.time_limit_minutes - a.time_left_seconds / 60))
      : null;

  // This class so far: other graded sets from the same class.
  const setIds = new Set((sets.data ?? []).filter((s) => s.class_id === b.set.class_id).map((s) => s.id));
  const classAttempts = (attempts.data ?? []).filter((x) => x.status === "graded" && setIds.has(x.set_id) && x.percent != null);
  const best = classAttempts.reduce((m, x) => Math.max(m, Number(x.percent)), 0);
  const avg = classAttempts.length ? classAttempts.reduce((n, x) => n + Number(x.percent), 0) / classAttempts.length : null;
  // Earlier sets only: a stamp says this one beat them.
  const before = classAttempts.filter((x) => x.id !== a.id && new Date(x.submitted_at ?? 0) < new Date(a.submitted_at ?? 0));
  const prevBest = before.reduce((m, x) => Math.max(m, Number(x.percent)), -1);
  const stamp = grading || a.percent == null ? null : perfect ? "Perfect" : before.length > 0 && Number(a.percent) > prevBest ? "New best" : null;

  const scoreLine = grading ? (
    <div className="score-line" aria-live="polite">
      <b>…</b>
      <span>Grading {plural(ungraded || shortCount, "short answer")}</span>
    </div>
  ) : (
    <div className="score-line" aria-label={`${Math.round(Number(a.percent))} percent, ${fmtPts(a.points ?? 0)} of ${fmtPts(a.max_points ?? 0)}`}>
      <b>{a.percent == null ? pct(a.percent) : <RollingScore percent={Number(a.percent)} />}</b>
      <span>{fmtPts(a.points ?? 0)} of {fmtPts(a.max_points ?? 0)}</span>
      {stamp && <Stamp label={stamp} />}
    </div>
  );

  return (
    <div className="page--dock">
      <Header
        title="Results"
        left={{ icon: "x", label: "Close", onClick: () => navigate("/practice") }}
        extra={
          <>
            {scoreLine}
            <p className="es-header__sub" style={{ textAlign: "center", marginTop: "var(--space-2)" }}>
              {b.set.title}{minutes ? ` · ${minutes} min` : ""}
            </p>
          </>
        }
      />
      <div className="sp-6" />
      <div className="results-cols">
        <div>
          {perfect ? (
            <div className="es-pad"><p className="caption" style={{ fontSize: 15, lineHeight: "22px", color: "var(--ink)" }}>Every topic right. Try a longer set or a harder teacher's test.</p></div>
          ) : (
            <>
              <Section title="By topic" sub="Weakest first" />
              <div className="es-pad">
                <div className="es-list__card" ref={topicsRef}>
                  {topics.map((t, i) => <TopicRow key={t.name} name={t.name} got={t.got} of={t.of} lead={i === 0 && t.got < t.of} />)}
                </div>
              </div>
            </>
          )}
          {classAttempts.length > 1 && !grading && (
            <>
              <div className="es-gap-section" />
              <Section title={`${cls?.name ?? "This class"} so far`} />
              <div className="es-pad">
                <div className="es-list__card">
                  <Kv k="This set" v={pct(a.percent)} />
                  <Kv k={`Your best in ${cls?.name ?? "this class"}`} v={pct(best)} />
                  <Kv k={`Average, ${classAttempts.length} sets`} v={pct(avg)} />
                </div>
              </div>
            </>
          )}
          <div className="only-laptop es-pad results-next">
            {perfect ? (
              <Button quiet onClick={() => navigate(`/practice/new?test=${b.set.source_test_ids[0]}`)}>Make another set</Button>
            ) : (
              <Button quiet disabled={grading} onClick={() => navigate(`/practice/new?from=${a.id}`)}>Practice misses</Button>
            )}
          </div>
        </div>
        <div className="results-review">
          {!grading && <ReviewPanel b={b} embedded />}
        </div>
      </div>
      <div className="only-phone">
      <Dock>
        {perfect ? (
          <Button quiet onClick={() => navigate(`/practice/new?test=${b.set.source_test_ids[0]}`)}>Make another set</Button>
        ) : (
          <Button quiet disabled={grading} onClick={() => navigate(`/practice/new?from=${a.id}`)}>Practice misses</Button>
        )}
        <Button className="only-phone-btn" disabled={grading} onClick={() => navigate(`/results/${a.id}/review${perfect ? "" : "?filter=missed"}`)}>
          Review answers
        </Button>
      </Dock>
      </div>
    </div>
  );
}
