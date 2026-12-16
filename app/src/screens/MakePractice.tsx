// Screen 06: set up a practice set. Claude writes it in the write-practice function.
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useNavigate } from "../lib/nav";
import { qk, useAttemptBundle, useClasses, useTests, type TestRow } from "../data/queries";
import { joinAnd, plural, shortDate } from "../lib/format";
import { callFunction } from "../lib/supabase";
import { Header } from "../ui/Header";
import { Icon } from "../ui/Icon";
import { Button, Chip, Chips, EmptyState, Placeholder, Section, SectionLink } from "../ui/kit";
import { MiniPaper, testMeta } from "../ui/paper";
import { Sheet } from "../ui/Sheet";
import { Dock } from "../ui/Shell";

type Mix = "same" | "mc" | "short";

/** The longest set we will write: a 3-question quiz allows 12; never more than 60. */
export function lengthCap(sourceQuestions: number): number {
  return Math.min(60, Math.max(12, sourceQuestions * 4));
}

/** Length chips: half, the first source's length, and one and a half times it. */
export function lengthChoices(first: number): number[] {
  const base = Math.max(1, first);
  return [...new Set([Math.max(1, Math.round(base / 2)), base, Math.round(base * 1.5)])].filter((n) => n <= 60);
}

export function defaultMinutes(length: number): number {
  return Math.max(5, Math.round((length * 1.9) / 5) * 5);
}

export function MakePractice() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const tests = useTests();
  const classes = useClasses();
  const from = useAttemptBundle(params.get("from") ?? undefined);

  const [picked, setPicked] = useState<string[] | null>(null);
  const [length, setLength] = useState<number | null>(null);
  const [mix, setMix] = useState<Mix>("same");
  const [focus, setFocus] = useState<string[] | null>(null);
  const [minutes, setMinutes] = useState<number | null | undefined>(undefined);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const all = useMemo(() => tests.data ?? [], [tests.data]);

  // Preselect from where the student came from: a test, a class, or a results screen.
  useEffect(() => {
    if (picked || !tests.data) return;
    const t = params.get("test");
    const c = params.get("class");
    if (params.get("from")) {
      if (!from.data) return;
      setPicked(from.data.set.source_test_ids.filter((id) => all.some((x) => x.id === id)));
      const missed = new Map<string, number>();
      for (const q of from.data.questions) {
        const a = from.data.answers.get(q.id);
        if (q.topic && a?.verdict !== "correct") missed.set(q.topic, (missed.get(q.topic) ?? 0) + 1);
      }
      setFocus([...missed].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k));
    } else if (t) {
      setPicked([t]);
      const topic = params.get("topic");
      if (topic) setFocus([topic]);
    } else if (c) {
      setPicked(all.filter((x) => x.class_id === c).map((x) => x.id).slice(0, 12));
      const topic = params.get("topic");
      if (topic) setFocus([topic]);
    }
    else setPicked([]);
  }, [tests.data, from.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const chosen = (picked ?? []).map((id) => all.find((t) => t.id === id)).filter((t): t is TestRow => !!t);
  const first = chosen[0];
  const firstLen = first?.question_count ?? 10;
  const totalQ = chosen.reduce((n, t) => n + (t.question_count ?? 10), 0);
  const cap = lengthCap(totalQ);
  const choices = lengthChoices(firstLen);
  const len = Math.min(length ?? firstLen, cap);
  const time = minutes === undefined ? defaultMinutes(len) : minutes;
  const topics = [...new Set(chosen.flatMap((t) => t.topics))];
  const focusOn = (focus ?? []).filter((f) => topics.includes(f));
  const reading = chosen.filter((t) => t.status === "reading" || t.status === "uploading");
  const teachers = [...new Set(chosen.map((t) => t.teacher).filter(Boolean))];

  async function write() {
    if (!chosen.length || reading.length) return;
    setBusy(true);
    setError(null);
    try {
      const res = await callFunction<{ set_id: string }>("write-practice", {
        source_test_ids: chosen.map((t) => t.id),
        length: len,
        mix,
        focus_topics: focusOn,
        time_limit_minutes: time,
      });
      qc.invalidateQueries({ queryKey: qk.sets });
      navigate(`/practice/writing/${res.set_id}`, { replace: true });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  if (tests.isPending || picked === null) {
    return (
      <div className="stack-pad" style={{ paddingTop: "var(--space-8)" }}>
        <Placeholder h={160} />
        <Placeholder h={200} />
      </div>
    );
  }

  const close = { icon: "x" as const, label: "Close", onClick: () => (window.history.length > 1 ? navigate(-1) : navigate("/practice")) };
  if (all.length === 0) {
    return (
      <div className="page--bare">
        <Header title="New practice set" left={close} />
        <div className="sp-6" />
        <div className="es-pad">
          <EmptyState icon="file-text" title="Add a test first" action={<Button sm onClick={() => navigate("/")}>Go to my shelf</Button>}>
            Practice sets are written from tests on your shelf. Add one you got back, then come here.
          </EmptyState>
        </div>
      </div>
    );
  }

  const summary = chosen.length
    ? `${len} questions${focusOn.length ? `, mostly on ${joinAnd(focusOn.map((f) => f.toLowerCase()))}` : ", on every topic in the tests"}. The answer key opens after you submit.`
    : "Pick at least one test to write from.";

  return (
    <div className="page--dock task-page">
      <Header title="New practice set" left={close} sub="Exam Shelf writes new questions in the style of the tests you pick. Same topics, new numbers." />
      <div className="make">
        <div className="sp-6" />
        <Section
          title="From these tests"
          sub={teachers.length === 1 ? (chosen.length > 1 ? `All from ${teachers[0]}` : `From ${teachers[0]}`) : chosen.length ? `${chosen.length} tests` : undefined}
          link={<SectionLink onClick={() => setPicking(true)}>{chosen.length ? "Change" : "Pick tests"}</SectionLink>}
        />
        <div className="es-pad">
          <div className="es-list__card">
            {chosen.length === 0 && (
              <button type="button" className="es-row" onClick={() => setPicking(true)}>
                <span className="es-row__icon"><Icon name="plus" size={18} /></span>
                <span className="es-row__label">Pick tests</span>
              </button>
            )}
            {chosen.map((t) => {
              const cls = classes.data?.find((c) => c.id === t.class_id);
              const r = t.status === "reading" || t.status === "uploading";
              return (
                <button key={t.id} type="button" className="es-row" role="checkbox" aria-checked="true" onClick={() => setPicked(picked.filter((x) => x !== t.id))} aria-label={`${t.title}, selected. Tap to remove.`}>
                  <MiniPaper color={cls?.color ?? "cobalt"} />
                  <span className="testrow__body">
                    <span className="testrow__name" style={{ WebkitLineClamp: 1 }}>{t.title}</span>
                    <span className="testrow__meta"><span className="es-mono">{r ? "Reading pages" : testMeta(t)}</span></span>
                  </span>
                  <span className="check"><Icon name="check" size={16} /></span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="es-gap-section" />
        <Section title="Length" sub={first ? `Your ${shortDate(first.taken_on ?? first.created_at)} ${first.kind} had ${firstLen} questions` : undefined} />
        <Chips label="Length">
          {choices.map((n) => (
            <Chip key={n} mono pressed={len === n} disabled={n > cap} onClick={() => { setLength(n); }}>
              {n}
            </Chip>
          ))}
        </Chips>
        {chosen.length > 0 && choices.some((n) => n > cap) && (
          <div className="es-pad" style={{ marginTop: "var(--space-3)" }}>
            <p className="inline-note">
              {chosen.length === 1 ? `Your ${first?.kind ?? "test"} has` : "Your tests have"} {plural(totalQ, "question")}. We can write up to {cap} that stay close to {chosen.length === 1 ? "it" : "them"}.
            </p>
          </div>
        )}

        <div className="es-gap-section" />
        <Section title="Question types" />
        <Chips label="Question types">
          <Chip pressed={mix === "same"} onClick={() => setMix("same")}>Same mix as the tests</Chip>
          <Chip pressed={mix === "mc"} onClick={() => setMix("mc")}>Multiple choice</Chip>
          <Chip pressed={mix === "short"} onClick={() => setMix("short")}>Short answer</Chip>
        </Chips>

        {topics.length > 0 && (
          <>
            <div className="es-gap-section" />
            <Section title="Focus on" sub="Leave all off to cover every topic" />
            <div className="es-pad">
              <Chips wrap multi label="Focus on topics">
                {topics.map((t) => (
                  <Chip key={t} pressed={focusOn.includes(t)} onClick={() => setFocus(focusOn.includes(t) ? focusOn.filter((x) => x !== t) : [...focusOn, t])}>
                    {t}
                  </Chip>
                ))}
              </Chips>
            </div>
          </>
        )}

        <div className="es-gap-section" />
        <Section title="Timing" />
        <div className="es-pad">
          <div className="es-sheet__grid">
            <div className="es-fieldbox">
              <span className="es-sheet__label" id="time-label">Time limit</span>
              <div className="stepper" role="group" aria-labelledby="time-label">
                <span className="es-pillval" style={{ flex: 1, justifyContent: "space-between", paddingRight: "var(--space-1)" }}>
                  <span style={{ display: "inline-flex", gap: "var(--space-2)", alignItems: "center" }}>
                    <Icon name="timer" size={16} />
                    <span className="es-mono" aria-live="polite">{time === null ? "Off" : `${time} min`}</span>
                  </span>
                  <span style={{ display: "inline-flex" }}>
                    <button type="button" className="es-link" aria-label={time !== null && time <= 5 ? "Turn the time limit off" : "5 minutes less"} disabled={time === null} onClick={() => setMinutes(time !== null && time > 5 ? time - 5 : null)} style={{ padding: "0 var(--space-2)", font: "500 18px/1 var(--font-mono)" }}>−</button>
                    <button type="button" className="es-link" aria-label="5 minutes more" disabled={time !== null && time >= 240} onClick={() => setMinutes(time === null ? defaultMinutes(len) : time + 5)} style={{ padding: "0 var(--space-2)", font: "500 18px/1 var(--font-mono)" }}>+</button>
                  </span>
                </span>
              </div>
            </div>
            <div className="es-fieldbox">
              <span className="es-sheet__label">Answer key</span>
              <span className="es-pillval"><Icon name="lock" size={16} /><span>After submit</span></span>
            </div>
          </div>
        </div>
        <div className="sp-6" />
        <div className="es-pad">
          <p className="fine" style={{ fontSize: 13, lineHeight: "18px" }}>{summary}</p>
          {error && (
            <p className="inline-error" role="alert" style={{ marginTop: "var(--space-3)" }}>
              <Icon name="circle-x" size={16} /> {error}
            </p>
          )}
        </div>
      </div>
      {reading.length > 0 && (
        <p className="dock-note caption" id="write-why">
          Waiting for {reading.length === 1 ? "one test" : `${reading.length} tests`} to finish reading. About a minute.
        </p>
      )}
      <Dock>
        <Button busy={busy} aria-disabled={!chosen.length || reading.length > 0 || undefined} aria-describedby={reading.length ? "write-why" : undefined} onClick={write}>
          Write practice set
        </Button>
      </Dock>
      {picking && (
        <PickTests
          all={all}
          initial={picked}
          onClose={() => setPicking(false)}
          onUse={(ids) => {
            setPicked(ids);
            setLength(null);
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}

function PickTests({ all, initial, onClose, onUse }: { all: TestRow[]; initial: string[]; onClose: () => void; onUse: (ids: string[]) => void }) {
  const classes = useClasses();
  const [sel, setSel] = useState<string[]>(initial);
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const shown = all.filter((t) => !needle || t.title.toLowerCase().includes(needle) || t.teacher.toLowerCase().includes(needle));
  const groups = (classes.data ?? []).map((c) => ({ c, tests: shown.filter((t) => t.class_id === c.id) })).filter((g) => g.tests.length);
  const loose = shown.filter((t) => !classes.data?.some((c) => c.id === t.class_id));

  const row = (t: TestRow, color: string) => {
    const on = sel.includes(t.id);
    return (
      <button key={t.id} type="button" className="es-row" role="checkbox" aria-checked={on} onClick={() => setSel(on ? sel.filter((x) => x !== t.id) : sel.length >= 12 ? sel : [...sel, t.id])}>
        <MiniPaper color={color} />
        <span className="testrow__body">
          <span className="testrow__name" style={{ WebkitLineClamp: 1 }}>{t.title}</span>
          <span className="testrow__meta"><span className="es-mono">{testMeta(t)}</span></span>
        </span>
        <span className="check"><Icon name="check" size={16} /></span>
      </button>
    );
  };

  return (
    <Sheet title="Pick tests" onClose={onClose} wide>
      <label className="es-search" style={{ height: 52 }}>
        <Icon name="search" />
        <span className="es-search__text">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pick a test" aria-label="Find a test" />
        </span>
      </label>
      <div className="picker-list">
        {groups.map(({ c, tests }) => (
          <div className="es-list" key={c.id} style={{ padding: "0 var(--space-2)", marginBottom: "var(--space-4)" }}>
            <span className="es-list__label">{c.name}</span>
            <div className="es-list__card">{tests.map((t) => row(t, c.color))}</div>
          </div>
        ))}
        {loose.length > 0 && (
          <div className="es-list" style={{ padding: "0 var(--space-2)" }}>
            <span className="es-list__label">No class</span>
            <div className="es-list__card">{loose.map((t) => row(t, "cobalt"))}</div>
          </div>
        )}
        {shown.length === 0 && <p className="caption" style={{ padding: "var(--space-2)" }}>No test on your shelf matches “{q}”.</p>}
      </div>
      <p className="fine">Mixing teachers is fine. Questions follow the format of the test you pick first. Up to 12 tests.</p>
      <Button block aria-disabled={sel.length === 0 || undefined} onClick={() => sel.length && onUse(sel)}>
        {sel.length === 0 ? "Pick a test" : `Use ${sel.length} ${sel.length === 1 ? "test" : "tests"}`}
      </Button>
    </Sheet>
  );
}
