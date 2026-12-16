// Screen 06, frame 2: Claude writing the set, with the real stages from the job.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useNavigate } from "../lib/nav";
import { startAttempt, watchSet } from "../data/actions";
import { qk, useClasses, useLiveRow, useSet, useTests } from "../data/queries";
import { useUserId } from "../lib/auth";
import { joinAnd } from "../lib/format";
import { callFunction, supabase } from "../lib/supabase";
import { Icon } from "../ui/Icon";
import { Button, IconButton, Placeholder } from "../ui/kit";
import { Paper, TestPaper } from "../ui/paper";
import { PracticeCard, setSources } from "../ui/practice";
import { Dock } from "../ui/Shell";
import { useToast } from "../ui/Toast";

type Progress = { written?: number; total?: number; format_note?: string; teachers?: string[] };

export function Writing() {
  const { setId } = useParams();
  const uid = useUserId();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const set = useSet(setId);
  const tests = useTests();
  const classes = useClasses();
  const status = set.data?.status;
  const done = status === "ready" || status === "failed";
  useLiveRow("practice_sets", setId, [qk.set(setId ?? "")], done);
  const [busy, setBusy] = useState(false);
  const p = (set.data?.progress ?? {}) as Progress;

  // The first two questions, as they arrive, fill the new paper on the stack.
  const firstQs = useQuery({
    queryKey: ["set-first", setId, Math.min(2, p.written ?? 0)],
    enabled: !!setId && (p.written ?? 0) > 0,
    queryFn: async () =>
      (await supabase.from("practice_questions").select("number, stem, type").eq("set_id", setId!).order("number").limit(2)).data ?? [],
  });

  const close = () => (window.history.length > 1 ? navigate(-1) : navigate("/practice"));

  if (set.isPending || tests.isPending) {
    return (
      <div className="writing-page"><div className="writing"><Placeholder h={196} w={220} /><Placeholder h={160} /></div></div>
    );
  }
  if (!set.data) return <Navigate to="/practice" replace />;

  const s = set.data;
  const src = setSources(s, tests.data ?? []);
  const cls = classes.data?.find((c) => c.id === s.class_id);
  const teachers = p.teachers?.length ? p.teachers : [...new Set(src.map((t) => t.teacher).filter(Boolean))];
  const total = p.total ?? s.length;
  const written = p.written ?? 0;

  async function start() {
    setBusy(true);
    try {
      const id = await startAttempt(s, uid);
      qc.invalidateQueries({ queryKey: qk.attempts });
      navigate(`/take/${id}`, { replace: true });
    } catch (e) {
      toast({ text: (e as Error).message });
      setBusy(false);
    }
  }

  async function retry() {
    setBusy(true);
    try {
      const res = await callFunction<{ set_id: string }>("write-practice", {
        source_test_ids: s.source_test_ids,
        length: s.length,
        mix: s.mix,
        focus_topics: s.focus_topics,
        time_limit_minutes: s.time_limit_minutes,
      });
      await supabase.from("practice_sets").delete().eq("id", s.id);
      qc.invalidateQueries({ queryKey: qk.sets });
      navigate(`/practice/writing/${res.set_id}`, { replace: true });
    } catch (e) {
      toast({ text: (e as Error).message });
    }
    setBusy(false);
  }

  if (status === "ready") {
    return (
      <div className="writing-page page--dock">
        <div className="writing">
          <div style={{ alignSelf: "stretch", display: "flex" }}>
            <IconButton icon="x" label="Close" onClick={() => navigate("/practice", { replace: true })} />
          </div>
          <div>
            <h1 className="setup__title">Your practice set is ready</h1>
            <p className="setup__sub">{total} new questions in {teachers.length ? `${joinAnd(teachers)}'s` : "your teacher's"} style.</p>
          </div>
          <div style={{ alignSelf: "stretch" }}>
            <PracticeCard
              set={s}
              tests={tests.data ?? []}
              classes={classes.data ?? []}
              fine={s.time_limit_minutes ? `${s.time_limit_minutes} minutes. The answer key opens after you submit.` : "No time limit. The answer key opens after you submit."}
              action={<Button sm block busy={busy} onClick={start}>Start practice</Button>}
            />
          </div>
        </div>
        <Dock>
          <Button quiet block onClick={() => navigate("/practice", { replace: true })}>Later</Button>
        </Dock>
      </div>
    );
  }

  if (status === "failed") {
    return (
      <div className="writing-page page--dock">
        <div className="writing">
          <div style={{ alignSelf: "stretch", display: "flex" }}>
            <IconButton icon="x" label="Close" onClick={close} />
          </div>
          <div className="es-empty__icon"><Icon name="rotate-ccw" /></div>
          <div>
            <h1 className="setup__title">This set didn't finish</h1>
            <p className="setup__sub">{s.error || "We couldn't finish this set. Nothing was lost; try again, or pick fewer tests."}</p>
          </div>
        </div>
        <Dock>
          <Button quiet onClick={() => navigate(`/practice/new?test=${s.source_test_ids[0]}`, { replace: true })}>Pick tests</Button>
          <Button busy={busy} onClick={retry}>Try again</Button>
        </Dock>
      </div>
    );
  }

  const stage = status === "keying" ? 3 : status === "writing" ? (p.format_note ? 2 : 1) : 0;
  const st = (i: number) => (stage > i ? "done" : stage === i ? "now" : undefined);
  const fromLine = `Read ${src.length || s.source_test_ids.length} ${(src.length || s.source_test_ids.length) === 1 ? "test" : "tests"}${teachers.length ? ` from ${joinAnd(teachers)}` : ""}`;

  return (
    <div className="writing-page page--dock">
      <div className="writing">
        <div style={{ alignSelf: "stretch", display: "flex" }}>
          <IconButton icon="x" label="Close" onClick={close} />
        </div>
        <div className="writing__stack" aria-hidden="true">
          {src.slice(0, 2).reverse().map((t) => (
            <TestPaper key={t.id} test={t} cls={cls} />
          ))}
          {src.length < 2 && <Paper color={cls?.color ?? "cobalt"} head="" lines={[]} />}
          <Paper
            className="is-new"
            color={cls?.color ?? "cobalt"}
            head={s.title}
            lines={(firstQs.data ?? []).map((q) => `${q.number}. ${q.stem}`)}
            mc={firstQs.data?.[0]?.type === "mc"}
          />
        </div>
        <div>
          <h1 className="setup__title">Writing {total} new questions</h1>
          <p className="setup__sub">Usually under a minute. You can leave; the set waits for you in Practice.</p>
        </div>
        <ol className="steps" aria-live="polite">
          <li data-s={st(0)}><span className="dot">{stage > 0 && <Icon name="check" size={14} />}</span>{fromLine}</li>
          <li data-s={st(1)}><span className="dot">{stage > 1 && <Icon name="check" size={14} />}</span>{p.format_note ? `Matched the format: ${p.format_note}` : "Matching the format"}</li>
          <li data-s={st(2)}>
            <span className="dot">{stage > 2 && <Icon name="check" size={14} />}</span>
            <span>Writing questions <span className="es-mono" aria-hidden={stage === 2 || undefined}>{written} / {total}</span></span>
          </li>
          <li data-s={st(3)}><span className="dot" />Writing the answer key</li>
        </ol>
      </div>
      <Dock>
        <Button
          quiet
          block
          onClick={() => {
            watchSet(s.id);
            toast({ text: "We'll tell you here when it's ready." });
            navigate("/practice", { replace: true });
          }}
        >
          Notify me when it's ready
        </Button>
      </Dock>
    </div>
  );
}
