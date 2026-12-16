// Screen 07: every practice set. The hero line names the single most useful next step.
import { Link } from "react-router-dom";
import { useNavigate } from "../lib/nav";
import { useAttempts, useClasses, useSets, useTests, type AttemptRow, type SetRow } from "../data/queries";
import { clock, metaDate, pad2, shortDate } from "../lib/format";
import { Header } from "../ui/Header";
import { Button, EmptyState, ListCard, Placeholder, Section, SectionLink } from "../ui/kit";
import { Chevron, MiniPaper, TestRowLink } from "../ui/paper";
import { madeFrom, PracticeCard } from "../ui/practice";
import { useAddTest } from "../ui/Shell";

function unit(title: string) {
  return title.split(":")[0].replace(/,?\s*set \d+$/i, "");
}

export function Practice() {
  const sets = useSets();
  const attempts = useAttempts();
  const tests = useTests();
  const classes = useClasses();
  const navigate = useNavigate();
  const add = useAddTest();

  if (sets.isPending || attempts.isPending || tests.isPending) {
    return (
      <div>
        <Header title="Practice" left={null} hero=" " />
        <div className="stack-pad" style={{ paddingTop: "var(--space-6)" }}>
          <Placeholder h={360} />
          <Placeholder h={160} />
        </div>
      </div>
    );
  }

  const allSets = sets.data ?? [];
  const allAttempts = attempts.data ?? [];
  const allTests = tests.data ?? [];
  const cls = classes.data ?? [];
  const setById = new Map(allSets.map((s) => [s.id, s]));
  const colorOf = (s: SetRow) => cls.find((c) => c.id === s.class_id)?.color ?? "cobalt";

  const inProgress = allAttempts.filter((a) => a.status === "in_progress" && setById.has(a.set_id));
  const startedSetIds = new Set(allAttempts.map((a) => a.set_id));
  const ready = allSets.filter((s) => !startedSetIds.has(s.id) && s.status !== "failed");
  const finished = allAttempts.filter((a) => a.status !== "in_progress" && setById.has(a.set_id)).sort((a, b) => (b.submitted_at ?? "").localeCompare(a.submitted_at ?? ""));
  const unpracticed = allTests.filter((t) => t.set_count === 0 && t.status === "ready");

  const current = inProgress[0];
  const currentSet = current && setById.get(current.set_id);
  const firstReady = ready.find((s) => s.status === "ready");

  let hero = "Practice in your teacher's style";
  let sub = "Pick a test from your shelf. Exam Shelf writes a new set on the same topics, with an answer key.";
  if (currentSet && current) {
    const answered = Math.max(0, current.current_q - 1);
    hero = `Pick up ${unit(currentSet.title)} where you stopped`;
    sub = `${answered} of ${currentSet.length} answered ${relDay(current.updated_at)}. The answer key opens after you submit.`;
  } else if (firstReady) {
    hero = `Your ${unit(firstReady.title)} set is ready`;
    sub = `${firstReady.length} questions${firstReady.time_limit_minutes ? `, ${firstReady.time_limit_minutes} minutes` : ", no timer"}. Start whenever you're ready.`;
  } else if (unpracticed[0]) {
    const t = unpracticed[0];
    hero = `Practice your ${shortDate(t.taken_on ?? t.created_at)} ${cls.find((c) => c.id === t.class_id)?.name ?? ""} ${t.kind}`.replace(/\s+/g, " ");
  }

  const empty = allSets.length === 0;

  const resumeCard = currentSet && current && (
    <>
      <Section title="In progress" />
      <div className="es-pad">
        <PracticeCard
          set={currentSet}
          tests={allTests}
          classes={cls}
          fine={`${madeFrom(currentSet, allTests)}${currentSet.time_limit_minutes && current.time_left_seconds != null ? ` ${Math.ceil(current.time_left_seconds / 60)} of ${currentSet.time_limit_minutes} minutes left.` : ""}`}
          action={
            <Link className="es-btn es-btn--block es-btn--sm" to={`/take/${current.id}`}>
              Resume, Q {pad2(current.current_q)} / {currentSet.length}
            </Link>
          }
        />
      </div>
      {inProgress.length > 1 && (
        <>
          <div className="sp-3" />
          <ListCard>
            {inProgress.slice(1).map((a) => {
              const s = setById.get(a.set_id)!;
              return <SetLink key={a.id} to={`/take/${a.id}`} color={colorOf(s)} name={s.title} meta={`Q ${pad2(a.current_q)} / ${s.length}${a.time_left_seconds != null ? ` · ${clock(a.time_left_seconds)} left` : ""}`} />;
            })}
          </ListCard>
        </>
      )}
    </>
  );

  const readyList = ready.length > 0 && (
    <>
      <Section title="Ready for you" sub="Written, not started" />
      <ListCard>
        {ready.slice(0, 8).map((s) => {
          const writing = s.status !== "ready";
          const p = s.progress as { written?: number; total?: number };
          return (
            <SetLink
              key={s.id}
              to={`/practice/writing/${s.id}`}
              color={colorOf(s)}
              name={s.title}
              meta={writing ? `Writing · ${p.written ?? 0} / ${p.total ?? s.length}` : `${s.length} Q · ${s.time_limit_minutes ? `${s.time_limit_minutes} min` : "no timer"}`}
            />
          );
        })}
      </ListCard>
    </>
  );

  const results = finished.length > 0 && (
    <>
      <Section title="Recent results" link={<SectionLink to="/history">History</SectionLink>} />
      <ListCard>
        {finished.slice(0, 5).map((a) => (
          <ResultLink key={a.id} a={a} s={setById.get(a.set_id)!} color={colorOf(setById.get(a.set_id)!)} />
        ))}
      </ListCard>
    </>
  );

  return (
    <div>
      <Header title="Practice" left={null} right={{ icon: "plus", label: "New practice set", onClick: () => navigate("/practice/new") }} hero={hero} sub={sub} />
      <div className="sp-6" />
      {empty ? (
        <>
          <div className="es-pad">
            <EmptyState
              icon="notebook-pen"
              title="No practice sets yet"
              action={
                allTests.length ? (
                  <Button sm onClick={() => navigate(unpracticed[0] ? `/practice/new?test=${unpracticed[0].id}` : "/practice/new")}>Choose a test</Button>
                ) : (
                  <Button sm onClick={() => add()}>Add a test</Button>
                )
              }
            >
              {allTests.length ? "Your first set takes about a minute to write." : "Add a test you got back first. Practice sets are written from it."}
            </EmptyState>
          </div>
          {unpracticed.length > 0 && (
            <>
              <div className="es-gap-section" />
              <Section title="Not practiced yet" sub="From your shelf" />
              <ListCard>
                {unpracticed.slice(0, 6).map((t) => (
                  <TestRowLink key={t.id} test={t} cls={cls.find((c) => c.id === t.class_id)} right={<Chevron />} />
                ))}
              </ListCard>
            </>
          )}
        </>
      ) : (
        <div className="practice-cols">
          <div>{resumeCard || readyList}</div>
          <div className="stack">
            {resumeCard && readyList && (
              <>
                <div className="es-gap-section only-phone" />
                {readyList}
              </>
            )}
            {results && (
              <>
                {(resumeCard || readyList) && <div className="es-gap-section only-phone" />}
                {results}
              </>
            )}
            {!readyList && !results && unpracticed.length > 0 && (
              <>
                <div className="es-gap-section only-phone" />
                <Section title="Not practiced yet" sub="From your shelf" />
                <ListCard>
                  {unpracticed.slice(0, 4).map((t) => (
                    <TestRowLink key={t.id} test={t} cls={cls.find((c) => c.id === t.class_id)} right={<Chevron />} />
                  ))}
                </ListCard>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function relDay(iso: string) {
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `on ${d.toLocaleDateString("en-US", { weekday: "long" })}`;
  return `on ${shortDate(d)}`;
}

function SetLink({ to, color, name, meta }: { to: string; color: string; name: string; meta: string }) {
  return (
    <Link className="testrow" to={to}>
      <MiniPaper color={color} />
      <span className="testrow__body">
        <span className="testrow__name">{name}</span>
        <span className="testrow__meta"><span className="es-mono">{meta}</span></span>
      </span>
      <Chevron />
    </Link>
  );
}

function ResultLink({ a, s, color }: { a: AttemptRow; s: SetRow; color: string }) {
  const grading = a.status === "grading";
  const pctText = a.percent == null ? "—" : `${Math.round(a.percent)}%`;
  return (
    <Link className="testrow" to={`/results/${a.id}`} aria-label={`${s.title}, ${grading ? "grading" : `${pctText.replace("%", " percent")}, ${a.points} of ${a.max_points}`}`}>
      <MiniPaper color={color} />
      <span className="testrow__body">
        <span className="testrow__name">{s.title}</span>
        <span className="testrow__meta">
          <span className="es-mono">{metaDate(a.submitted_at)}{!grading && a.points != null ? ` · ${fmtPts(a.points)} / ${fmtPts(a.max_points ?? 0)}` : ""}</span>
        </span>
      </span>
      <div className="testrow__score">
        <b>{grading ? "…" : pctText}</b>
        <span>{grading ? "grading" : "score"}</span>
      </div>
    </Link>
  );
}

export function fmtPts(n: number) {
  return Number.isInteger(Number(n)) ? String(Number(n)) : Number(n).toFixed(1);
}
