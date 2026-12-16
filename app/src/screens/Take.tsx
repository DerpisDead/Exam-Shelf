// Screen 08: taking a practice set. One question at a time; every answer saves as it changes.
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useNavigate } from "../lib/nav";
import { qk, useAttemptBundle, useClasses, type AttemptBundle } from "../data/queries";
import { useUserId } from "../lib/auth";
import { clock, joinAnd, pad2, plural } from "../lib/format";
import { callFunction, supabase } from "../lib/supabase";
import { animate, EASE_OUT } from "../lib/motion";
import { Icon } from "../ui/Icon";
import { Button, IconButton, Placeholder } from "../ui/kit";
import { Sheet } from "../ui/Sheet";
import { useToast } from "../ui/Toast";

const KEYS = ["A", "B", "C", "D", "E"];

export function symbolsFor(className: string | undefined): string[] {
  const n = (className ?? "").toLowerCase();
  if (/chem|bio|physic|science/.test(n)) return ["₂", "₃", "→", "⇌", "°", "×10ⁿ"];
  if (/calc|math|algebra|geometry|stat|trig/.test(n)) return ["²", "³", "√", "π", "≤", "≥"];
  return [];
}

export function Take() {
  const { attemptId } = useParams();
  const bundle = useAttemptBundle(attemptId, { fresh: true });
  const [openedAt] = useState(() => Date.now());
  if (bundle.isPending || (bundle.dataUpdatedAt < openedAt && bundle.isFetching))
    return (
      <div className="take-page"><div className="take"><Placeholder h={44} /><Placeholder h={240} /></div></div>
    );
  if (!bundle.data) return <Navigate to="/practice" replace />;
  if (bundle.data.attempt.status !== "in_progress") return <Navigate to={`/results/${attemptId}`} replace />;
  return <TakeInner b={bundle.data} />;
}

function TakeInner({ b }: { b: AttemptBundle }) {
  const uid = useUserId();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const classes = useClasses();
  const cls = classes.data?.find((c) => c.id === b.set.class_id);
  const qs = b.questions;
  const total = qs.length;

  const [idx, setIdx] = useState(Math.min(Math.max(0, b.attempt.current_q - 1), Math.max(0, total - 1)));
  const [resp, setResp] = useState<Map<string, string>>(() => new Map([...b.answers].map(([k, a]) => [k, a.response])));
  const [left, setLeft] = useState<number | null>(b.attempt.time_left_seconds);
  const [elapsed, setElapsed] = useState(0);
  const [review, setReview] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [pausing, setPausing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const stored = useRef(new Set(b.answers.keys()));
  const pending = useRef(new Map<string, number>());
  const leftRef = useRef(left);
  leftRef.current = left;
  const hiddenAt = useRef<number | null>(null);

  // A new question slides in from the side you are heading: next from the right, back from the left.
  const qRef = useRef<HTMLDivElement>(null);
  const shownIdx = useRef(idx);
  useLayoutEffect(() => {
    const dir = Math.sign(idx - shownIdx.current);
    shownIdx.current = idx;
    if (!dir) return;
    animate(qRef.current, [{ opacity: 0, transform: `translateX(${dir * 28}px)`, filter: "blur(3px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], {
      duration: 320,
      easing: EASE_OUT,
    });
  }, [idx]);

  const q = qs[idx];
  const opts = (Array.isArray(q?.options) ? q.options : []) as string[];
  const answered = qs.filter((x) => (resp.get(x.id) ?? "").trim()).length;
  const blanks = qs.map((x, i) => ((resp.get(x.id) ?? "").trim() ? null : i + 1)).filter((n): n is number => n != null);

  /* ---- saving ---- */
  const saveAnswer = useCallback(
    async (questionId: string, response: string) => {
      const row = { attempt_id: b.attempt.id, question_id: questionId, owner_id: uid, response };
      if (stored.current.has(questionId)) {
        await supabase.from("answers").update({ response }).eq("attempt_id", b.attempt.id).eq("question_id", questionId);
        return;
      }
      const ins = await supabase.from("answers").insert(row);
      if (!ins.error) stored.current.add(questionId);
      else if (ins.error.code === "23505") {
        stored.current.add(questionId);
        await supabase.from("answers").update({ response }).eq("attempt_id", b.attempt.id).eq("question_id", questionId);
      }
    },
    [b.attempt.id, uid],
  );

  function setAnswer(questionId: string, value: string, delay = 0) {
    setResp((m) => new Map(m).set(questionId, value));
    window.clearTimeout(pending.current.get(questionId));
    if (delay === 0) saveAnswer(questionId, value);
    else pending.current.set(questionId, window.setTimeout(() => { pending.current.delete(questionId); saveAnswer(questionId, value); }, delay));
  }

  async function flush() {
    const jobs: Promise<void>[] = [];
    for (const [id, t] of pending.current) {
      window.clearTimeout(t);
      jobs.push(saveAnswer(id, resp.get(id) ?? ""));
    }
    pending.current.clear();
    await Promise.all(jobs);
  }

  const saveTimer = useCallback(() => {
    if (leftRef.current == null) return;
    return supabase.from("attempts").update({ time_left_seconds: Math.max(0, Math.round(leftRef.current)) }).eq("id", b.attempt.id).then(() => undefined);
  }, [b.attempt.id]);

  // where you are
  useEffect(() => {
    supabase.from("attempts").update({ current_q: idx + 1 }).eq("id", b.attempt.id).then(() => undefined);
  }, [idx, b.attempt.id]);

  /* ---- timer: runs only while the page is visible ---- */
  useEffect(() => {
    const t = window.setInterval(() => {
      if (document.hidden || timeUp) return;
      if (leftRef.current == null) setElapsed((e) => e + 1);
      else setLeft((l) => (l == null ? l : Math.max(0, l - 1)));
    }, 1000);
    const save = window.setInterval(saveTimer, 15000);
    const onVis = () => {
      if (document.hidden) {
        hiddenAt.current = Date.now();
        saveTimer();
      } else if (hiddenAt.current && leftRef.current != null && Date.now() - hiddenAt.current > 3000) {
        toast({ text: `Timer paused at ${clock(leftRef.current)}` });
        hiddenAt.current = null;
      }
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", saveTimer);
    return () => {
      window.clearInterval(t);
      window.clearInterval(save);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", saveTimer);
      saveTimer();
    };
  }, [saveTimer, toast, timeUp]);

  useEffect(() => {
    if (left == null) return;
    if (left === 600) setAnnounce("10 minutes left");
    if (left === 300) setAnnounce("5 minutes left");
    if (left === 60) setAnnounce("1 minute left");
    if (left === 0 && !timeUp) {
      setTimeUp(true);
      setReview(true);
      saveTimer();
    }
  }, [left, timeUp, saveTimer]);

  /* ---- keyboard: 1-5 and A-E pick an option (not while typing) ---- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (review || pausing || !q || q.type !== "mc") return;
      const el = e.target as HTMLElement;
      if (el.tagName === "TEXTAREA" || el.tagName === "INPUT" || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toUpperCase();
      const i = /^[1-5]$/.test(k) ? Number(k) - 1 : KEYS.indexOf(k);
      if (i >= 0 && i < opts.length) {
        e.preventDefault();
        setAnswer(q.id, KEYS[i]);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }); // re-bound each render so it sees the current question

  function go(n: number) {
    setIdx(Math.max(0, Math.min(total - 1, n)));
    window.scrollTo({ top: 0 });
  }

  async function submit() {
    if (!navigator.onLine) return setSubmitError("You're offline. Your answers are saved; submit again when you reconnect.");
    setBusy(true);
    setSubmitError(null);
    await flush();
    await saveTimer();
    try {
      await callFunction("grade-attempt", { attempt_id: b.attempt.id });
      await Promise.all([qc.invalidateQueries({ queryKey: qk.attempts }), qc.invalidateQueries({ queryKey: qk.attempt(b.attempt.id) })]);
      navigate(`/results/${b.attempt.id}`, { replace: true });
    } catch (e) {
      setSubmitError((e as Error).message);
      setBusy(false);
    }
  }

  async function pause() {
    await flush();
    await saveTimer();
    qc.invalidateQueries({ queryKey: qk.attempts });
    navigate("/practice", { replace: true });
  }

  function onOptionKey(e: ReactKeyboardEvent, i: number) {
    const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const j = (i + d + opts.length) % opts.length;
    setAnswer(q.id, KEYS[j]);
    (e.currentTarget.parentElement?.children[j] as HTMLElement | undefined)?.focus();
  }

  if (!q) return <Navigate to="/practice" replace />;
  const counter = [`Q ${pad2(idx + 1)} / ${total}`, q.type === "short" ? "Short answer" : (cls?.name ?? ""), q.points > 1 ? `${q.points} points` : ""].filter(Boolean).join(" · ");
  const pctDone = Math.round((answered / total) * 100);
  const last = idx === total - 1;
  const chosen = resp.get(q.id) ?? "";
  const tools = symbolsFor(cls?.name);

  const grid = (
    <div className="qgrid" role="group" aria-label="Questions">
      {qs.map((x, i) => {
        const done = !!(resp.get(x.id) ?? "").trim();
        return (
          <button
            key={x.id}
            type="button"
            data-s={done ? "done" : "open"}
            aria-current={i === idx}
            aria-label={`Question ${i + 1}, ${done ? "answered" : "blank"}`}
            onClick={() => { setReview(false); go(i); }}
          >
            {i + 1}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="take-page">
      <div className="take-layout">
        <aside className="take-side" aria-label="Jump to a question">
          <p className="es-q__count">{answered} of {total} answered</p>
          {grid}
        </aside>
        <div className="take">
          <div style={{ height: 8 }} />
          <div className="take__top">
            <IconButton icon="x" label="Pause and quit" onClick={() => setPausing(true)} />
            <span className="es-chip es-chip--mono timer-chip" data-low={left != null && left <= 300 ? true : undefined} style={left == null ? { color: "var(--ink-muted)" } : undefined} aria-label={left == null ? `Time spent ${clock(elapsed)}` : `${clock(left)} left`}>
              <Icon name="timer" size={14} /> {clock(left ?? elapsed)}
            </span>
          </div>
          <p className="es-sr" aria-live="polite">{announce}</p>
          <div className="progress" role="progressbar" aria-valuenow={pctDone} aria-valuemin={0} aria-valuemax={100} aria-label={`${answered} of ${total} answered`}>
            <i style={{ width: `${pctDone}%` }} />
          </div>
          <div className="es-q" ref={qRef}>
            <span className="es-q__count">{counter}</span>
            <h1 className="es-q__stem" style={{ font: "400 17px/25px var(--font-sans)" }}>{q.stem}</h1>
            {q.type === "mc" ? (
              <div className="es-options" role="radiogroup" aria-label="Answer choices">
                {opts.map((o, i) => (
                  <button
                    key={i}
                    type="button"
                    className="es-option"
                    role="radio"
                    aria-checked={chosen === KEYS[i]}
                    tabIndex={chosen ? (chosen === KEYS[i] ? 0 : -1) : i === 0 ? 0 : -1}
                    onClick={() => setAnswer(q.id, KEYS[i])}
                    onKeyDown={(e) => onOptionKey(e, i)}
                  >
                    <span className="es-option__key">{KEYS[i]}</span>
                    <span className="es-option__text">{o}</span>
                  </button>
                ))}
              </div>
            ) : (
              <ShortAnswer key={q.id} value={chosen} onChange={(v) => setAnswer(q.id, v, 500)} tools={tools} points={q.points} />
            )}
          </div>
          <div className="take__nav">
            <Button quiet disabled={idx === 0} onClick={() => go(idx - 1)}>Back</Button>
            {last ? <Button onClick={() => setReview(true)}>Review and submit</Button> : <Button onClick={() => go(idx + 1)}>Next question</Button>}
          </div>
        </div>
      </div>

      {pausing && (
        <Sheet title="Pause this set?" onClose={() => setPausing(false)}>
          <p className="caption" style={{ fontSize: 15, lineHeight: "22px", color: "var(--ink)" }}>
            Your {plural(answered, "answer")} {answered === 1 ? "is" : "are"} saved{left != null ? " and the timer stops" : ""}. Pick it up any time from Practice.
          </p>
          <div style={{ display: "flex", gap: "var(--space-3)" }}>
            <Button quiet style={{ flex: 1 }} onClick={pause}>Pause</Button>
            <Button style={{ flex: 1.3 }} onClick={() => setPausing(false)}>Keep going</Button>
          </div>
        </Sheet>
      )}

      {review && (
        <Sheet
          title={timeUp ? "Time's up" : "Ready to submit?"}
          onClose={() => !timeUp && setReview(false)}
          left={timeUp ? { icon: "lock", label: "Time is up" } : { icon: "arrow-left", label: "Back to question" }}
        >
          <div className="es-sheet__section">
            {grid}
            <div className="legend"><span><i />Answered</span><span><i className="open" />Blank</span></div>
          </div>
          <div className="es-sheet__section">
            <p className="caption" style={{ fontSize: 14, lineHeight: "20px", color: "var(--ink)" }}>
              {blanks.length === 0
                ? `All ${total} answered.`
                : `${blanks.length === 1 ? "1 question is" : `${blanks.length} questions are`} blank: ${joinAnd(blanks)}. Blank answers count as wrong.`}
            </p>
            <p className="fine">
              {left != null && !timeUp ? `${Math.max(1, Math.ceil(left / 60))} ${Math.ceil(left / 60) === 1 ? "minute" : "minutes"} left. ` : ""}
              Submitting {left != null && !timeUp ? "ends the timer and " : ""}opens the answer key.
            </p>
            {submitError && <p className="inline-error" role="alert"><Icon name="circle-x" size={16} /> {submitError}</p>}
          </div>
          <div style={{ display: "flex", gap: "var(--space-3)" }}>
            {!timeUp && (
              <Button quiet style={{ flex: 1 }} onClick={() => { setReview(false); go(blanks.length ? blanks[0] - 1 : 0); }}>
                {blanks.length ? `Go to Q ${blanks[0]}` : "Check answers"}
              </Button>
            )}
            <Button style={{ flex: 1.3 }} busy={busy} onClick={submit}>
              {busy ? "Submitting" : "Submit answers"}
            </Button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

function ShortAnswer({ value, onChange, tools, points }: { value: string; onChange: (v: string) => void; tools: string[]; points: number }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  function insert(sym: string) {
    const el = ref.current;
    if (!el) return;
    const text = sym === "×10ⁿ" ? "×10^" : sym;
    const s = el.selectionStart ?? value.length;
    const e = el.selectionEnd ?? value.length;
    const next = value.slice(0, s) + text + value.slice(e);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + text.length, s + text.length);
    });
  }
  return (
    <>
      <textarea
        ref={ref}
        className="answer-box textarea"
        aria-label="Your answer"
        placeholder="Type your answer. Show the steps that earn the points."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={5}
      />
      {tools.length > 0 && (
        <div className="tools" role="group" aria-label="Insert symbol">
          {tools.map((s) => (
            <button key={s} type="button" className="es-chip" aria-label={`Insert ${s}`} onMouseDown={(e) => e.preventDefault()} onClick={() => insert(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      <p className="fine">
        Graded against the answer key when you submit{points > 1 ? `, worth ${points} points` : ""}. Spelling and spacing don't count.
      </p>
    </>
  );
}

