// Screen 01, steps 2 and 3: name, school stage and year, then the classes that give tests.
import { useQueryClient } from "@tanstack/react-query";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { qk, useClasses, useProfile, type ClassRow } from "../data/queries";
import { cue } from "../lib/feedback";
import { supabase } from "../lib/supabase";
import { animate, EASE_OUT, playShelfIntro, until, viewTransition } from "../lib/motion";
import { Icon } from "../ui/Icon";
import { MiniShelf } from "../ui/ShelfArt";
import { Button, Chip, Chips, Disc, Field, IconButton } from "../ui/kit";
import { EditClassSheet } from "./EditClass";

const YEARS: Record<string, string[]> = {
  middle: ["6th grade", "7th grade", "8th grade"],
  high: ["9th grade", "10th grade", "11th grade", "12th grade"],
  college: ["1st year", "2nd year", "3rd year", "4th year", "Grad school"],
};
const STAGES = [
  { id: "middle", label: "Middle school" },
  { id: "high", label: "High school" },
  { id: "college", label: "College" },
];

export function Setup() {
  const profile = useProfile();
  const [step, setStep] = useState<2 | 3>(profile.data?.first_name ? 3 : 2);
  if (profile.isPending) return null;
  return step === 2 ? <NameStep onDone={() => setStep(3)} /> : <ClassesStep onBack={() => setStep(2)} />;
}

function StepHead({ n, title, sub, onBack }: { n: number; title: string; sub: string; onBack?: () => void }) {
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: 44 }}>
        {onBack ? <IconButton icon="arrow-left" label="Back" onClick={onBack} /> : <span style={{ width: 44 }} />}
        <span className="setup__step" aria-hidden="true">
          STEP {n} OF 3
        </span>
        <span style={{ width: 44 }} />
      </div>
      <div>
        <h1 className="setup__title">
          <span className="es-sr">Step {n} of 3, </span>
          {title}
        </h1>
        <p className="setup__sub">{sub}</p>
      </div>
    </>
  );
}

function NameStep({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const profile = useProfile();
  const [first, setFirst] = useState(profile.data?.first_name ?? "");
  const [last, setLast] = useState(profile.data?.last_name ?? "");
  const [stage, setStage] = useState(profile.data?.school_level ?? "high");
  const [year, setYear] = useState(profile.data?.school_year ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function next() {
    if (!first.trim()) return setError("Add your first name so classmates know who you are.");
    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update({ first_name: first.trim(), last_name: last.trim(), school_level: stage, school_year: year || null })
      .eq("id", profile.data!.id);
    setBusy(false);
    if (error) return setError("We couldn't save that. Try again.");
    await qc.invalidateQueries({ queryKey: qk.profile });
    onDone();
  }

  return (
    <div className="setup-page page--dock">
      <div className="setup">
        <StepHead n={2} title="What should classmates call you?" sub="Your name shows only to people you share tests with." />
        <div className="es-sheet__grid">
          <Field label="First name" id="first" invalid={!!error} help={error ?? undefined}>
            <input id="first" autoComplete="given-name" value={first} maxLength={40} onChange={(e) => { setFirst(e.target.value); setError(null); }} />
          </Field>
          <Field label="Last name" id="last">
            <input id="last" autoComplete="family-name" value={last} maxLength={40} onChange={(e) => setLast(e.target.value)} />
          </Field>
        </div>
        <div className="stack gap-3">
          <span className="es-sheet__label" id="stage-label">School</span>
          <Chips wrap label="School">
            {STAGES.map((s) => (
              <Chip key={s.id} pressed={stage === s.id} onClick={() => { setStage(s.id); setYear(""); }}>
                {s.label}
              </Chip>
            ))}
          </Chips>
        </div>
        <div className="stack gap-3">
          <span className="es-sheet__label">Year</span>
          <Chips wrap label="Year">
            {YEARS[stage].map((y) => (
              <Chip key={y} pressed={year === y} onClick={() => setYear(year === y ? "" : y)}>
                {y}
              </Chip>
            ))}
          </Chips>
          <p className="caption">Optional. It helps when you join a study group later.</p>
        </div>
      </div>
      <div className="dock">
        <Button busy={busy} onClick={next}>
          Next
        </Button>
      </div>
    </div>
  );
}

function ClassesStep({ onBack }: { onBack: () => void }) {
  const qc = useQueryClient();
  const profile = useProfile();
  const classes = useClasses();
  const [editing, setEditing] = useState<ClassRow | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const list = useMemo(() => classes.data ?? [], [classes.data]);

  async function finish() {
    setBusy(true);
    await supabase.from("profiles").update({ setup_done: true }).eq("id", profile.data!.id);
    playShelfIntro();
    // The small shelf grows into the Shelf header and each book flies to its place on it.
    await viewTransition("shelf", async () => {
      qc.setQueryData(qk.profile, { ...profile.data!, setup_done: true });
      await until(() => !!document.querySelector(".shelf-hdr"), 2000);
      // The books start moving as soon as the new screen is ready.
      if (list.length) cue("slide");
    });
    await qc.invalidateQueries({ queryKey: qk.profile });
  }

  // A new class's row opens to its height instead of popping in.
  const rowsRef = useRef<HTMLDivElement>(null);
  const seenRows = useRef<Set<string> | null>(null);
  useLayoutEffect(() => {
    const ids = list.map((c) => c.id);
    if (!seenRows.current) {
      if (classes.data) seenRows.current = new Set(ids);
      return;
    }
    for (const id of ids) {
      if (seenRows.current.has(id)) continue;
      seenRows.current.add(id);
      const el = rowsRef.current?.querySelector<HTMLElement>(`[data-row="${id}"]`);
      if (!el) continue;
      const h = el.offsetHeight;
      animate(el, [{ height: "0px", opacity: 0, overflow: "hidden" }, { height: `${h}px`, opacity: 1, overflow: "hidden" }], { duration: 240, delay: 120, easing: EASE_OUT, fill: "backwards" });
    }
  }, [list, classes.data]); // classes.data: first load seeds the "already shown" set

  return (
    <div className="setup-page page--dock">
      <div className="setup">
        <StepHead
          n={3}
          title="Which classes give you tests?"
          sub="Each class gets a colour and a short code, so its tests are easy to spot on your shelf."
          onBack={onBack}
        />
        <MiniShelf classes={list} />
        <div className="es-card" style={{ padding: "var(--space-2)" }} ref={rowsRef}>
          {list.map((c) => (
            <button key={c.id} type="button" className="classrow" data-row={c.id} onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`}>
              <Disc code={c.code} color={c.color} />
              <span className="person__body">
                <span className="person__name" style={{ display: "block" }}>{c.name}</span>
                <span className="person__meta" style={{ display: "block" }}>{[c.teacher, c.period && `${c.period} period`].filter(Boolean).join(" · ") || "No teacher yet"}</span>
              </span>
              <span className="es-row__chev"><Icon name="chevron-right" size={18} /></span>
            </button>
          ))}
          <button type="button" className="es-addlink" style={{ padding: "var(--space-3) var(--space-2)" }} onClick={() => setEditing("new")}>
            <Icon name="plus" size={18} /> Add a class
          </button>
        </div>
        {list.length === 0 && <p className="caption">Add one now or skip this. You can add classes any time from your shelf.</p>}
      </div>
      <div className="dock">
        <Button busy={busy} onClick={finish}>
          {list.length === 0 ? "Skip for now" : "Go to my shelf"}
        </Button>
      </div>
      {editing && (
        <EditClassSheet
          existing={editing === "new" ? undefined : editing}
          classes={list}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
