// Screen 09, review: each question graded, with the reason, the source question and an appeal.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { useNavigate } from "../lib/nav";
import { qk, useAttemptBundle, type AttemptBundle, type QuestionRow } from "../data/queries";
import { pad2, shortDate } from "../lib/format";
import { callFunction, supabase } from "../lib/supabase";
import { Icon } from "../ui/Icon";
import { Button, Chip, Chips, IconButton, Placeholder } from "../ui/kit";
import { PenRing, PenStrike } from "../ui/marks";
import { fmtPts } from "./Practice";

const KEYS = ["A", "B", "C", "D", "E"];
type Filter = "all" | "missed" | "short";

export function Review() {
  const { attemptId } = useParams();
  const bundle = useAttemptBundle(attemptId);
  if (bundle.isPending) return <div className="take-page"><div className="take"><Placeholder h={300} /></div></div>;
  if (!bundle.data || bundle.data.attempt.status !== "graded") return <Navigate to={`/results/${attemptId}`} replace />;
  return (
    <div className="take-page">
      <ReviewPanel b={bundle.data} />
    </div>
  );
}

function isMiss(b: AttemptBundle, q: QuestionRow) {
  return b.answers.get(q.id)?.verdict !== "correct";
}

export function ReviewPanel({ b, embedded }: { b: AttemptBundle; embedded?: boolean }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const qs = b.questions;
  const missed = qs.filter((q) => isMiss(b, q));
  const shorts = qs.filter((q) => q.type === "short");
  const initial = (params.get("filter") as Filter) || (embedded && missed.length ? "missed" : "all");
  const [filter, setFilter] = useState<Filter>(initial);
  const list = filter === "missed" ? missed : filter === "short" ? shorts : qs;
  const [pos, setPos] = useState(0);
  const q = list[Math.min(pos, list.length - 1)];

  useEffect(() => setPos(0), [filter]);
  useEffect(() => {
    if (!embedded) setParams({ filter }, { replace: true });
  }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps

  const back = () => navigate(`/results/${b.attempt.id}`, { replace: true });
  const nextLabel = filter === "missed" ? "Next missed" : filter === "short" ? "Next short answer" : "Next question";
  const atEnd = pos >= list.length - 1;

  return (
    <div className="take">
      {!embedded && <div style={{ height: 8 }} />}
      <div className="qnav">
        {embedded ? <span className="es-section__title" style={{ font: "500 18px/24px var(--font-sans)" }}>Review</span> : <IconButton icon="x" label="Back to results" onClick={back} />}
        {q && <span className="es-mono">Q {pad2(q.number)} / {qs.length}</span>}
        {!embedded && <span style={{ width: 44 }} />}
      </div>
      <Chips label="Show">
        <Chip pressed={filter === "all"} onClick={() => setFilter("all")}>All {qs.length}</Chip>
        <Chip pressed={filter === "missed"} onClick={() => setFilter("missed")} disabled={!missed.length}>Missed {missed.length}</Chip>
        {shorts.length > 0 && <Chip pressed={filter === "short"} onClick={() => setFilter("short")}>Short answer</Chip>}
      </Chips>
      {q ? <Graded key={q.id} b={b} q={q} /> : <p className="caption">Nothing to show here</p>}
      {q && (
        <div className="take__nav">
          <Button quiet disabled={pos === 0} onClick={() => setPos(pos - 1)}>Back</Button>
          {atEnd ? (
            embedded ? <Button disabled>{`That's all ${filter === "missed" ? "the misses" : "of them"}`}</Button> : <Button onClick={back}>Back to results</Button>
          ) : (
            <Button onClick={() => { setPos(pos + 1); if (!embedded) window.scrollTo({ top: 0 }); }}>{nextLabel}</Button>
          )}
        </div>
      )}
      <div style={{ height: 24 }} />
    </div>
  );
}

function Graded({ b, q }: { b: AttemptBundle; q: QuestionRow }) {
  const a = b.answers.get(q.id);
  const key = b.keys.get(q.id);
  const response = (a?.response ?? "").trim();
  const opts = (Array.isArray(q.options) ? q.options : []) as string[];
  const counter = q.type === "short" ? `Short answer · ${q.points} ${q.points === 1 ? "point" : "points"}` : (q.topic ?? "");
  const keyIdx = key ? KEYS.indexOf(key.answer.trim().toUpperCase()) : -1;

  return (
    <>
      <div className="es-q">
        <span className="es-q__count">{counter}</span>
        <p className="es-q__stem">{q.stem}</p>
        {q.type === "mc" && (
          <div className="es-options" data-graded role="list">
            {opts.map((o, i) => {
              const mine = response.toUpperCase() === KEYS[i];
              const right = i === keyIdx;
              const r = right ? "correct" : mine ? "wrong" : "dim";
              const verdict = right ? (mine ? "Your answer, correct" : "Correct") : mine ? "Your answer" : null;
              return (
                <div key={i} className="es-option" data-result={r} role="listitem" aria-label={`${KEYS[i]}, ${o}${verdict ? `, ${verdict.toLowerCase()}${mine && !right ? ", wrong" : ""}` : ""}`}>
                  <span className="es-option__key">{KEYS[i]}</span>
                  <span className="es-option__text">
                    {mine && !right ? (
                      <span className="strike-host">
                        {o}
                        <PenStrike />
                      </span>
                    ) : (
                      o
                    )}
                  </span>
                  {right && <PenRing delay={mine ? 120 : 320} />}
                  {verdict && (
                    <span className="es-option__verdict">
                      <Icon name={right ? "circle-check" : "circle-x"} size={16} /> {verdict}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {q.type === "mc" && !response && (
        <p className="verdict verdict--wrong"><Icon name="circle-x" size={16} /> No answer</p>
      )}
      {q.type === "short" && (
        <div className="your-answer">
          <span className="es-sheet__label">Your answer</span>
          <p style={{ margin: 0, font: "400 16px/24px var(--font-sans)", whiteSpace: "pre-wrap" }}>{response || "No answer"}</p>
          <ShortVerdict verdict={a?.verdict ?? (response ? null : "blank")} got={a?.points_awarded ?? 0} of={q.points} feedback={a?.feedback ?? null} />
        </div>
      )}
      {key && (
        <div className="explain">
          <h3>{q.type === "mc" && keyIdx >= 0 ? `Why it's ${opts[keyIdx]}` : "Answer key"}</h3>
          {q.type === "short" && <p className="eq" style={{ fontWeight: 500 }}>{key.answer}</p>}
          {key.explanation && <p>{key.explanation}</p>}
          {q.source_question_id && <SourceLine id={q.source_question_id} />}
        </div>
      )}
      {a && (q.type === "short" || response) && a.verdict !== "correct" && <Appeal b={b} q={q} />}
    </>
  );
}

function ShortVerdict({ verdict, got, of, feedback }: { verdict: string | null; got: number; of: number; feedback: string | null }) {
  if (verdict === null) return <span className="verdict verdict--part">Grading…</span>;
  const cls = verdict === "correct" ? "verdict--correct" : verdict === "partial" ? "verdict--part" : "verdict--wrong";
  const head = verdict === "blank" ? "No answer" : `${fmtPts(got)} of ${fmtPts(of)} ${of === 1 ? "point" : "points"}`;
  return (
    <span className={`verdict ${cls}`}>
      <Icon name={verdict === "correct" ? "circle-check" : "circle-x"} size={16} /> {head}
      {feedback ? ` · ${feedback}` : ""}
    </span>
  );
}

function SourceLine({ id }: { id: string }) {
  const src = useQuery({
    queryKey: ["source-q", id],
    queryFn: async () => {
      const { data } = await supabase.from("test_questions").select("number, test_id, tests(taken_on, created_at, kind)").eq("id", id).maybeSingle();
      return data;
    },
  });
  if (!src.data) return null;
  const t = src.data.tests as unknown as { taken_on: string | null; created_at: string; kind: string } | null;
  return (
    <p className="source">
      <Icon name="file-text" size={14} />
      <span>
        Same idea as Q {src.data.number} on your {shortDate(t?.taken_on ?? t?.created_at)} {t?.kind ?? "test"}.{" "}
        <Link className="es-link link-inline" style={{ fontSize: 12 }} to={`/test/${src.data.test_id}`}>View page</Link>
      </span>
    </p>
  );
}

function Appeal({ b, q }: { b: AttemptBundle; q: QuestionRow }) {
  const a = b.answers.get(q.id)!;
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (a.appeal_status === "pending") return <p className="inline-note"><Icon name="rotate-ccw" size={16} /> We're taking a second look at this answer.</p>;
  if (a.appeal_status === "upheld")
    return <p className="verdict verdict--correct"><Icon name="circle-check" size={16} /> Second look: you were right. Your score is updated.{a.appeal_feedback ? ` ${a.appeal_feedback}` : ""}</p>;
  if (a.appeal_status === "rejected")
    return <p className="inline-note"><Icon name="circle-x" size={16} /> Second look: the grade stands.{a.appeal_feedback ? ` ${a.appeal_feedback}` : ""}</p>;

  async function send() {
    if (reason.trim().length < 5) return setError("Say in a few words why your answer works.");
    setBusy(true);
    setError(null);
    try {
      await callFunction("grade-attempt", { attempt_id: b.attempt.id, appeal: { question_id: q.id, reason: reason.trim() } });
      await Promise.all([qc.invalidateQueries({ queryKey: qk.attempt(b.attempt.id) }), qc.invalidateQueries({ queryKey: qk.attempts })]);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  if (!open)
    return (
      <button type="button" className="es-link link-inline" style={{ alignSelf: "flex-start" }} onClick={() => setOpen(true)}>
        I think my answer is right
      </button>
    );
  return (
    <div className="appeal">
      <label className="es-sheet__label" htmlFor={`appeal-${q.id}`}>Why is your answer right?</label>
      <textarea id={`appeal-${q.id}`} className="textarea" rows={3} value={reason} maxLength={600} onChange={(e) => setReason(e.target.value)} placeholder="The ratio is the same whether you reduce it or not." aria-invalid={!!error} />
      {error && <p className="inline-error" role="alert"><Icon name="circle-x" size={16} /> {error}</p>}
      <div style={{ display: "flex", gap: "var(--space-3)" }}>
        <Button quiet sm onClick={() => setOpen(false)}>Cancel</Button>
        <Button sm busy={busy} onClick={send}>Ask for a second look</Button>
      </div>
    </div>
  );
}
