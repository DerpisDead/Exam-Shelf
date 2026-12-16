// Screen 10: practice history. Scores over time per class, weak topics, and every finished set.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, drawStroke, EASE_OUT } from "../lib/motion";
import { Link, useSearchParams } from "react-router-dom";
import { useAttempts, useClasses, useSets, useTallies, type AttemptRow, type SetRow } from "../data/queries";
import { metaDate, pct, plural, shortDate } from "../lib/format";
import { Header } from "../ui/Header";
import { Chip, Chips, Disc, EmptyState, ListCard, Placeholder, Section, TopicRow } from "../ui/kit";
import { MiniPaper } from "../ui/paper";
import { fmtPts } from "./Practice";

type Pt = { a: AttemptRow; s: SetRow; v: number };

export function History() {
  const attempts = useAttempts();
  const sets = useSets();
  const classes = useClasses();
  const tallies = useTallies();
  const [params, setParams] = useSearchParams();

  if (attempts.isPending || sets.isPending || classes.isPending) {
    return (
      <div>
        <Header title="Practice history" sub="Every finished set, by class. Scores stay private." />
        <div className="stack-pad" style={{ paddingTop: "var(--space-6)" }}><Placeholder h={240} /><Placeholder h={200} /></div>
      </div>
    );
  }

  const setById = new Map((sets.data ?? []).map((s) => [s.id, s]));
  const graded = (attempts.data ?? [])
    .filter((a) => a.status === "graded" && a.percent != null && setById.has(a.set_id))
    .sort((x, y) => (x.submitted_at ?? "").localeCompare(y.submitted_at ?? ""));
  const cls = (classes.data ?? []).filter((c) => graded.some((a) => setById.get(a.set_id)?.class_id === c.id));
  const latest = graded[graded.length - 1];
  const chosen = params.get("class") ?? (latest ? setById.get(latest.set_id)?.class_id ?? "all" : "all");
  const pick = (id: string) => setParams({ class: id }, { replace: true });

  return (
    <div className="page--bare">
      <Header title="Practice history" sub="Every finished set, by class. Scores stay private." />
      <div className="sp-5" />
      {graded.length === 0 ? (
        <div className="es-pad">
          <EmptyState icon="chart-line" title="No finished sets yet" action={<Link className="es-btn es-btn--sm" to="/practice">Go to Practice</Link>}>
            Finish a practice set and your scores start here.
          </EmptyState>
        </div>
      ) : (
        <>
          <Chips label="Class">
            {cls.map((c) => (
              <Chip key={c.id} pressed={chosen === c.id} onClick={() => pick(c.id)}>{c.name}</Chip>
            ))}
            <Chip pressed={chosen === "all"} onClick={() => pick("all")}>All classes</Chip>
          </Chips>
          <div className="sp-5" />
          {chosen === "all" ? (
            <AllClasses graded={graded} setById={setById} />
          ) : (
            <OneClass
              key={chosen}
              classId={chosen}
              color={(classes.data ?? []).find((c) => c.id === chosen)?.color ?? "cobalt"}
              points={graded.filter((a) => setById.get(a.set_id)?.class_id === chosen).map((a) => ({ a, s: setById.get(a.set_id)!, v: Number(a.percent) }))}
              tallies={tallies.data ?? []}
            />
          )}
        </>
      )}
    </div>
  );
}

function AllClasses({ graded, setById }: { graded: AttemptRow[]; setById: Map<string, SetRow> }) {
  const classes = useClasses();
  const [, setParams] = useSearchParams();
  const rows = (classes.data ?? [])
    .map((c) => {
      const mine = graded.filter((a) => setById.get(a.set_id)?.class_id === c.id);
      if (!mine.length) return null;
      const avg = mine.reduce((n, a) => n + Number(a.percent), 0) / mine.length;
      return { c, n: mine.length, last: mine[mine.length - 1].percent, avg };
    })
    .filter((r): r is NonNullable<typeof r> => !!r);
  const questions = graded.reduce((n, a) => n + (setById.get(a.set_id)?.length ?? 0), 0);
  return (
    <>
      <ListCard>
        {rows.map(({ c, n, last, avg }) => (
          <button key={c.id} type="button" className="es-row" onClick={() => setParams({ class: c.id }, { replace: true })}>
            <Disc code={c.code} color={c.color} />
            <span className="testrow__body">
              <span className="es-row__label">{c.name}</span>
              <span className="testrow__meta"><span className="es-mono">{plural(n, "set")} · last {pct(last)}</span></span>
            </span>
            <span className="testrow__score"><b>{pct(avg)}</b><span>average</span></span>
          </button>
        ))}
      </ListCard>
      <div className="sp-5" />
      <div className="es-pad">
        <p className="caption">{plural(graded.length, "set")}, {questions} questions answered since {shortDate(graded[0].submitted_at)}.</p>
      </div>
    </>
  );
}

function OneClass({ classId, color, points, tallies }: { classId: string; color: string; points: Pt[]; tallies: { attempt_id: string; class_id: string | null; topic: string | null; total: number | null; correct: number | null; submitted_at: string | null }[] }) {
  const [on, setOn] = useState<string | null>(null);
  const [table, setTable] = useState(false);
  const best = points.reduce((m, p) => (p.v > m.v ? p : m), points[0]);
  const last = points[points.length - 1];
  const recent = new Set(points.slice(-3).map((p) => p.a.id));
  const topicMap = new Map<string, { got: number; of: number }>();
  for (const t of tallies) {
    if (!recent.has(t.attempt_id) || !t.topic) continue;
    const x = topicMap.get(t.topic) ?? { got: 0, of: 0 };
    x.got += Number(t.correct ?? 0);
    x.of += Number(t.total ?? 0);
    topicMap.set(t.topic, x);
  }
  const topics = [...topicMap].map(([name, x]) => ({ name, ...x })).sort((a, b) => a.got / a.of - b.got / b.of);

  return (
    <>
      <div className="es-pad">
        <div className="es-card stack gap-3" style={{ padding: "var(--space-4) var(--space-5)" }}>
          <div>
            <p className="card-h">{points.length === 1 ? "1 set so far" : `${points.length} sets since ${shortDate(points[0].a.submitted_at)}`}</p>
            <p className="card-sub">
              {points.length === 1
                ? `${pct(last.v)} on ${shortDate(last.a.submitted_at)}. Finish another set to see a trend.`
                : `Best ${pct(best.v)} on ${shortDate(best.a.submitted_at)}. Latest ${pct(last.v)}.`}
            </p>
          </div>
          {points.length > 1 &&
            (table ? (
              <table className="chart-table">
                <thead><tr><th scope="col">Date</th><th scope="col">Set</th><th scope="col">Score</th></tr></thead>
                <tbody>
                  {points.map((p) => (
                    <tr key={p.a.id}><td>{shortDate(p.a.submitted_at)}</td><td>{p.s.title}</td><td>{pct(p.v)}</td></tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <Chart points={points} best={best} on={on} setOn={setOn} />
            ))}
          {points.length > 1 && (
            <button type="button" className="es-link link-inline" style={{ alignSelf: "flex-start", fontSize: 13 }} onClick={() => setTable(!table)}>
              {table ? "Show as chart" : "Show as table"}
            </button>
          )}
        </div>
      </div>
      <div className="history-cols">
        {topics.length > 0 && (
          <div>
            <div className="es-gap-section" />
            <Section title="By topic" sub={points.length >= 3 ? "Last 3 sets" : `Last ${plural(points.length, "set")}`} />
            <div className="es-pad">
              <div className="es-list__card">
                {topics.map((t, i) => (
                  <Link key={t.name} to={`/practice/new?class=${classId}&topic=${encodeURIComponent(t.name)}`} className="topic-link" aria-label={`${t.name}, ${t.got} of ${t.of}. Practice this topic`}>
                    <TopicRow name={t.name} got={t.got} of={t.of} lead={i === 0 && t.got < t.of} />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
        <div>
          <div className="es-gap-section" />
          <Section title="Sets" sub="Newest first" />
          <ListCard>
            {[...points].reverse().map((p) => (
              <Link key={p.a.id} className="testrow" to={`/results/${p.a.id}`} data-on={on === p.a.id || undefined}>
                <MiniPaper color={color} />
                <span className="testrow__body">
                  <span className="testrow__name">{p.s.title}</span>
                  <span className="testrow__meta"><span className="es-mono">{metaDate(p.a.submitted_at)} · {fmtPts(p.a.points ?? 0)} / {fmtPts(p.a.max_points ?? 0)}</span></span>
                </span>
                <div className="testrow__score"><b>{pct(p.v)}</b><span>score</span></div>
              </Link>
            ))}
          </ListCard>
        </div>
      </div>
    </>
  );
}

function Chart({ points, best, on, setOn }: { points: Pt[]; best: Pt; on: string | null; setOn: (id: string | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(311);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = W > 600 ? 220 : 170;
  const [L, R, T, B] = [30, 12, 16, 26];
  const low = points.some((p) => p.v < 50);
  const lo = low ? 0 : 50;
  const lines = low ? [100, 50, 0] : [100, 75, 50];
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, points.length - 1);
  const y = (v: number) => T + ((100 - v) / (100 - lo)) * (H - T - B);
  const lastI = points.length - 1;
  const bestI = points.indexOf(best);
  const sel = points.findIndex((p) => p.a.id === on);
  // Label the first set of each month, skipping any that would sit closer than 40px to the last label.
  const monthTicks: number[] = [];
  points.forEach((p, i) => {
    const m = metaDate(p.a.submitted_at).slice(0, 3);
    const prev = monthTicks.length ? monthTicks[monthTicks.length - 1] : -1;
    if (prev >= 0 && metaDate(points[prev].a.submitted_at).slice(0, 3) === m) return;
    if (prev >= 0 && x(i) - x(prev) < 40) return;
    monthTicks.push(i);
  });
  const label = points.map((p) => `${shortDate(p.a.submitted_at)}, ${Math.round(p.v)} percent`).join("; ");

  // The line draws itself left to right; each point pops as the pen reaches it, then the numbers show.
  const svg = useRef<SVGSVGElement>(null);
  const series = points.map((p) => p.a.id).join();
  useLayoutEffect(() => {
    const root = svg.current;
    if (!root) return;
    const DRAW = 900;
    drawStroke(root.querySelector<SVGPathElement>(".line"), DRAW, 120, "cubic-bezier(0.5, 0, 0.3, 1)");
    animate(root.querySelector(".area"), [{ opacity: 0, clipPath: "inset(0 100% 0 0)" }, { opacity: 1, clipPath: "inset(0 0 0 0)" }], { duration: DRAW, delay: 120, easing: "cubic-bezier(0.5, 0, 0.3, 1)", fill: "backwards" });
    const n = Math.max(1, points.length - 1);
    root.querySelectorAll(".pt").forEach((pt, i) =>
      animate(pt, [{ opacity: 0, transform: "scale(0.2)" }, { opacity: 1, transform: "scale(1.35)", offset: 0.6 }, { opacity: 1, transform: "none" }], {
        duration: 360,
        delay: 120 + DRAW * (i / n) * 0.92,
        easing: EASE_OUT,
        fill: "backwards",
      }),
    );
    root.querySelectorAll(".lbl").forEach((t) => animate(t, [{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: 120 + DRAW, easing: EASE_OUT, fill: "backwards" }));
  }, [series]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={box}>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Practice scores: ${label}`} ref={svg}>
        <defs>
          <linearGradient id="chart-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.14" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {lines.map((g) => (
          <g key={g}>
            <line className="grid" x1={L} x2={W - R} y1={y(g)} y2={y(g)} />
            <text x={0} y={y(g) + 3}>{g}%</text>
          </g>
        ))}
        <polygon className="area" fill="url(#chart-area)" points={`${x(0).toFixed(1)},${y(lo).toFixed(1)} ${points.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ")} ${x(lastI).toFixed(1)},${y(lo).toFixed(1)}`} />
        <polyline className="line" pathLength={1} points={points.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ")} />
        {points.map((p, i) => (
          <circle
            key={p.a.id}
            className={`pt${i === lastI ? " pt--last" : ""}`}
            cx={x(i)}
            cy={y(p.v)}
            r={4}
            data-on={on === p.a.id || undefined}
            tabIndex={0}
            role="button"
            aria-label={`${shortDate(p.a.submitted_at)}, ${Math.round(p.v)} percent, ${p.s.title}`}
            onClick={() => setOn(on === p.a.id ? null : p.a.id)}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOn(on === p.a.id ? null : p.a.id))}
          />
        ))}
        {sel < 0 && bestI !== lastI && <text className="lbl" x={x(bestI)} y={y(best.v) - 10} textAnchor="middle">{Math.round(best.v)}</text>}
        {sel < 0 && <text className="lbl" x={x(lastI) - 2} y={y(points[lastI].v) + 18} textAnchor="end">{Math.round(points[lastI].v)}</text>}
        {sel >= 0 && (
          <text className="lbl" x={Math.min(Math.max(x(sel), L + 60), W - R - 60)} y={Math.max(12, y(points[sel].v) - 12)} textAnchor="middle">
            {Math.round(points[sel].v)}% · {points[sel].s.title.length > 26 ? points[sel].s.title.slice(0, 25) + "…" : points[sel].s.title}
          </text>
        )}
        {monthTicks.map((i) => (
          <text key={`x${i}`} x={x(i)} y={H - 6} textAnchor="middle">{metaDate(points[i].a.submitted_at).slice(0, 3)}</text>
        ))}
      </svg>
    </div>
  );
}

