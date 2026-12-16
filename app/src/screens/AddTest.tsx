// Screen 03: add a test by photographing pages, uploading a PDF, or typing the questions.
// The test row is created as a draft (saved = false) as soon as pages exist, so Claude can read them
// while the student checks the details. Closing before "Save to shelf" deletes the draft.
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { qk, useClasses, useLiveRow, useTest, type ClassRow } from "../data/queries";
import { useUserId } from "../lib/auth";
import { todayISO } from "../lib/format";
import { supabase } from "../lib/supabase";
import { versionLabel } from "../lib/version";
import { stopReading } from "../reading/extract";
import { detectedFrom, type Detected as ReadDetails } from "../reading/columns";
import { editableQuestions, markFailed, readTest, replaceQuestions, tagTypedTest, type EditableQuestion } from "../reading/run";
import { Icon } from "../ui/Icon";
import { Button, Chip, Chips, Disc, Field, IconButton } from "../ui/kit";
import { Sheet } from "../ui/Sheet";
import { useToast } from "../ui/Toast";
import { EditClassSheet } from "./EditClass";

type Source = "scan" | "pdf" | "typed";
type Stage = "source" | "scan" | "type" | "details" | "fix";
/** `blob` is the small JPEG that's uploaded; `original` is the full photo, read on the device. */
type Shot = { id: string; blob: Blob; original: Blob; url: string };
type TypedQ = EditableQuestion;

const MAX_PDF = 40 * 1024 * 1024;
const SOURCE_KEY = "exam-shelf-last-source";
const BUCKET = "test-pages";

const FINE: Record<Source, string> = {
  scan: "Lay the pages flat in good light, so the print is sharp. After each photo you can add the next page.",
  pdf: "A PDF from your school portal or a scanner app, up to 40 MB. It's read on this device.",
  typed: "Type or paste the questions. Good for quizzes you only have on screen.",
};

/** Downscale a photo to about 1600px on the long edge, as JPEG. */
async function downscale(file: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.85));
}

/** Returns an error sentence, or null when the file is a readable PDF. */
export async function checkPdf(file: File): Promise<string | null> {
  if (file.size > MAX_PDF) return "This PDF is over 40 MB. Split it, or scan the pages.";
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  if (String.fromCharCode(...head) !== "%PDF-") return "This file isn't a PDF. Choose a PDF, or scan the pages.";
  // An encrypted PDF names its /Encrypt dictionary in the trailer, near the end of the file.
  const tail = await file.slice(Math.max(0, file.size - 64 * 1024)).text();
  const start = await file.slice(0, 64 * 1024).text();
  if (/\/Encrypt\s/.test(tail) || /\/Encrypt\s/.test(start)) return "This PDF has a password, so we can't read it.";
  return null;
}

function mb(n: number) {
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

const finePointer = () => window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;

export function AddTestFlow({ classId, onClose }: { classId?: string; onClose: () => void }) {
  const uid = useUserId();
  const qc = useQueryClient();
  const [source, setSource] = useState<Source>(() => (localStorage.getItem(SOURCE_KEY) as Source) || "scan");
  const [stage, setStage] = useState<Stage>("source");
  const [shots, setShots] = useState<Shot[]>([]);
  const [pdf, setPdf] = useState<{ file: File; error: string | null } | null>(null);
  const [typed, setTyped] = useState<TypedQ[]>([{ stem: "", mc: false, options: ["", "", "", ""] }]);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  // Questions the reader wasn't sure of. "now": no Claude, so the student checks them.
  // "if-failed": Claude was asked; offer them only if Claude's reading fails.
  const [check, setCheck] = useState<{ qs: TypedQ[]; when: "now" | "if-failed" } | null>(null);
  const [found, setFound] = useState<ReadDetails | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [fixing, setFixing] = useState<TypedQ[]>([]);
  const [fixError, setFixError] = useState<string | null>(null);
  const saved = useRef(false);
  // `discarded`: the draft was thrown away, so reading stops. Saving or closing after a save
  // doesn't stop it: the reading finishes in the background and updates the saved test.
  const discarded = useRef(false);
  const mounted = useRef(true);
  const readingNow = useRef(false);
  const draftRef = useRef<string | null>(null);
  const pdfInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    mounted.current = true; // StrictMode mounts twice in development; the first cleanup must not stick
    return () => {
      mounted.current = false;
      shots.forEach((s) => URL.revokeObjectURL(s.url));
      if (!readingNow.current) stopReading();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function pick(s: Source) {
    setSource(s);
    localStorage.setItem(SOURCE_KEY, s);
    setPdf(null);
  }

  async function close() {
    const id = draftRef.current;
    if (id && !saved.current) {
      discarded.current = true;
      stopReading();
    }
    onClose();
    if (id && !saved.current) {
      const { data } = await supabase.storage.from(BUCKET).list(`${uid}/${id}`);
      if (data?.length) await supabase.storage.from(BUCKET).remove(data.map((f) => `${uid}/${id}/${f.name}`));
      await supabase.from("tests").delete().eq("id", id);
    }
  }

  /** Create the draft row and upload the files. Returns the test's id, or null if it didn't work. */
  async function createDraft(kind: Source, files: { name: string; blob: Blob; type: string }[], extra?: { body_text: string; question_count: number; questions: TypedQ[] }): Promise<string | null> {
    setBusy(true);
    setUploadError(null);
    const id = crypto.randomUUID();
    const ins = await supabase.from("tests").insert({
      id,
      owner_id: uid,
      class_id: classId ?? null,
      source: kind,
      status: kind === "typed" ? "reading" : "uploading",
      page_count: files.length,
      body_text: extra?.body_text ?? "",
      question_count: extra?.question_count ?? null,
    });
    if (ins.error) {
      setBusy(false);
      setUploadError("We couldn't start this test. Check your connection and try again.");
      return null;
    }
    draftRef.current = id;
    setDraftId(id);
    try {
      for (let i = 0; i < files.length; i++) {
        const path = `${uid}/${id}/${files[i].name}`;
        const up = await supabase.storage.from(BUCKET).upload(path, files[i].blob, { contentType: files[i].type, upsert: true });
        if (up.error) throw up.error;
        const row = await supabase.from("test_pages").insert({ test_id: id, owner_id: uid, page_no: i + 1, storage_path: path, content_type: files[i].type });
        if (row.error) throw row.error;
      }
      if (extra) {
        const rows = extra.questions.map((q, i) => ({
          test_id: id,
          owner_id: uid,
          number: i + 1,
          type: q.mc ? "mc" : "short",
          stem: q.stem.trim(),
          options: q.mc ? q.options.map((o) => o.trim()).filter(Boolean) : [],
          points: 1,
        }));
        const r = await supabase.from("test_questions").insert(rows);
        if (r.error) throw r.error;
      } else {
        await supabase.from("tests").update({ status: "reading" }).eq("id", id);
      }
    } catch {
      setBusy(false);
      setUploadError("The upload stopped partway. Check your connection and try again.");
      return null;
    }
    setBusy(false);
    setStage("details");
    return id;
  }

  /** Read the pages on this device while the student fills in the details. */
  async function read(id: string, kind: "scan" | "pdf", files: Blob[]) {
    setProgress(null);
    readingNow.current = true;
    try {
      const out = await readTest({
        testId: id,
        uid,
        source: kind,
        files,
        alive: () => !discarded.current,
        onProgress: ({ page, pages }) => setProgress(pages > 1 ? `Reading page ${page} of ${pages}.` : null),
        onAsk: (parsed) => {
          setFound(detectedFrom(parsed));
          setCheck({ qs: editableQuestions(parsed), when: "if-failed" });
        },
      });
      if (out.kind === "gone") return;
      setFound(detectedFrom(out.parsed));
      setCheck(out.kind === "check" ? { qs: editableQuestions(out.parsed), when: "now" } : null);
    } catch (e) {
      console.error("read", e);
      setReadError(e instanceof Error ? e.message : String(e));
      if (!discarded.current) await markFailed(id);
    } finally {
      readingNow.current = false;
      setProgress(null);
      if (!mounted.current) stopReading();
      qc.invalidateQueries({ queryKey: qk.tests });
    }
  }

  async function saveFixed() {
    if (!draftId) return;
    setBusy(true);
    setFixError(null);
    try {
      await replaceQuestions(draftId, uid, fixing);
      const n = fixing.filter((q) => q.stem.trim()).length;
      setFound((f) => f && { ...f, question_count: n || null });
      setCheck(null);
      setStage("details");
      qc.invalidateQueries({ queryKey: qk.test(draftId) });
    } catch {
      setFixError("We couldn't save the questions. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onPdfChosen(file: File | undefined) {
    if (!file) return;
    const error = await checkPdf(file);
    setPdf({ file, error });
    if (error) return;
    const id = await createDraft("pdf", [{ name: "original.pdf", blob: file, type: "application/pdf" }]);
    if (id) read(id, "pdf", [file]);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (!f) return;
    pick("pdf");
    onPdfChosen(f);
  }

  async function finishScan() {
    const id = await createDraft(
      "scan",
      shots.map((s, i) => ({ name: `${i + 1}.jpg`, blob: s.blob, type: "image/jpeg" })),
    );
    if (id) read(id, "scan", shots.map((s) => s.original));
  }

  async function finishTyping() {
    const qs = typed.filter((q) => q.stem.trim());
    const body = qs
      .map((q, i) => `${i + 1}. ${q.stem.trim()}${q.mc ? "\n" + q.options.filter((o) => o.trim()).map((o, j) => `   ${"ABCDE"[j]}. ${o.trim()}`).join("\n") : ""}`)
      .join("\n");
    const id = await createDraft("typed", [], { body_text: body, question_count: qs.length, questions: qs });
    if (id) tagTypedTest(id).finally(() => qc.invalidateQueries({ queryKey: qk.test(id) }));
  }

  if (stage === "scan")
    return (
      <ScanPages
        shots={shots}
        setShots={setShots}
        onClose={() => setStage("source")}
        onDone={finishScan}
        busy={busy}
        error={uploadError}
      />
    );

  if (stage === "type")
    return <TypeQuestions qs={typed} setQs={setTyped} onBack={() => setStage("source")} onDone={finishTyping} busy={busy} error={uploadError} />;

  if (stage === "fix")
    return (
      <TypeQuestions
        title="Check the questions"
        hint="Some of this was hard to read. Fix anything that looks wrong, split questions that ran together, and delete what isn't a question."
        done="Save questions"
        qs={fixing}
        setQs={setFixing}
        onBack={() => setStage("details")}
        onDone={saveFixed}
        busy={busy}
        error={fixError}
      />
    );

  if (stage === "details" && draftId)
    return (
      <DetailsSheet
        testId={draftId}
        source={source}
        pages={source === "scan" ? shots.length : source === "typed" ? typed.filter((q) => q.stem.trim()).length : 0}
        classId={classId}
        progress={progress}
        found={found}
        readError={readError}
        check={check?.when ?? null}
        onCheck={() => {
          setFixing(check?.qs ?? []);
          setStage("fix");
        }}
        onBack={close}
        onSaved={() => {
          saved.current = true;
          onClose();
        }}
      />
    );

  const next = source === "scan" ? (finePointer() ? "Choose page photos" : "Open camera") : source === "pdf" ? "Choose a PDF" : "Start typing";
  return (
    <Sheet title="Add a test" onClose={close}>
      <div className="es-sheet__section" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
        <span className="es-sheet__label" id="src-label">How do you have it?</span>
        <div className="es-source" role="group" aria-labelledby="src-label">
          <button type="button" aria-pressed={source === "scan"} onClick={() => pick("scan")}>
            <Icon name="scan-line" />
            Scan pages
          </button>
          <button type="button" aria-pressed={source === "pdf"} onClick={() => pick("pdf")}>
            <Icon name="upload" />
            Upload PDF
          </button>
          <button type="button" aria-pressed={source === "typed"} onClick={() => pick("typed")}>
            <Icon name="keyboard" />
            Type it in
          </button>
        </div>
        {!pdf?.error && <p className="fine">{FINE[source]}{source === "pdf" && finePointer() ? " You can also drop it here." : ""}</p>}
      </div>
      {pdf?.error && (
        <div className="es-sheet__section">
          <div className="es-field" data-invalid>
            <span className="es-field__label">File</span>
            <span className="es-field__control" aria-describedby="pdf-err">
              <Icon name={/password/.test(pdf.error) ? "lock" : "file-text"} size={18} />
              <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{pdf.file.name}</span>
              <span className="es-mono caption">{mb(pdf.file.size)}</span>
            </span>
            <span className="es-field__help" id="pdf-err" role="alert">
              <Icon name="circle-x" size={14} /> {pdf.error}
            </span>
          </div>
          {/password/.test(pdf.error) && (
            <p className="caption" style={{ fontSize: 13, lineHeight: "18px" }}>
              Download it again from your school portal without a password, or scan the paper pages instead.
            </p>
          )}
        </div>
      )}
      {uploadError && (
        <p className="inline-error" role="alert">
          <Icon name="circle-x" size={16} /> {uploadError}
        </p>
      )}
      <input ref={pdfInput} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { onPdfChosen(e.target.files?.[0]); e.target.value = ""; }} />
      {pdf?.error ? (
        <div style={{ display: "flex", gap: "var(--space-3)" }}>
          <Button quiet style={{ flex: 1 }} onClick={() => { pick("scan"); setStage("scan"); }}>
            Scan instead
          </Button>
          <Button style={{ flex: 1.4 }} onClick={() => pdfInput.current?.click()}>
            Choose another PDF
          </Button>
        </div>
      ) : (
        <Button
          block
          busy={busy}
          onClick={() => {
            if (source === "scan") setStage("scan");
            else if (source === "pdf") pdfInput.current?.click();
            else setStage("type");
          }}
        >
          {busy ? "Uploading" : next}
        </Button>
      )}
    </Sheet>
  );
}

/* ---------------------------------------------------------------- scanning */

function ScanPages({
  shots,
  setShots,
  onClose,
  onDone,
  busy,
  error,
}: {
  shots: Shot[];
  setShots: (f: (s: Shot[]) => Shot[]) => void;
  onClose: () => void;
  onDone: () => void;
  busy: boolean;
  error: string | null;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const [working, setWorking] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.body.classList.add("is-locked");
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.classList.remove("is-locked");
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setWorking(true);
    const next: Shot[] = [];
    for (const f of Array.from(files)) {
      if (!f.type.startsWith("image/")) continue;
      try {
        const blob = await downscale(f);
        next.push({ id: crypto.randomUUID(), blob, original: f, url: URL.createObjectURL(blob) });
      } catch {
        setNote("One photo couldn't be opened. Try taking it again.");
      }
    }
    setShots((s) => [...s, ...next]);
    setWorking(false);
    if (next.length) setNote(next.length === 1 ? `Page ${shots.length + 1} captured` : `${next.length} pages added`);
  }

  function move(i: number, d: -1 | 1) {
    setShots((s) => {
      const c = [...s];
      const j = i + d;
      if (j < 0 || j >= c.length) return s;
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
  }

  function remove(i: number) {
    setShots((s) => {
      URL.revokeObjectURL(s[i].url);
      return s.filter((_, k) => k !== i);
    });
  }

  const n = shots.length;
  return (
    <div className="camera" ref={ref} role="dialog" aria-modal="true" aria-label="Scan pages">
      <div className="camera__bar">
        <IconButton icon="x" label="Close camera" onClick={onClose} style={{ color: "var(--on-header)" }} />
        <span className="es-mono" style={{ fontSize: 12, color: "var(--on-header-muted)" }}>
          {n === 0 ? "No pages yet" : `${n} ${n === 1 ? "page" : "pages"}`}
        </span>
        <span style={{ width: 44 }} />
      </div>
      <div className="camera__view camera__view--grid">
        {n === 0 ? (
          <div className="camera__empty">
            <p style={{ margin: 0, maxWidth: "28ch" }}>
              Photograph page 1. Lay it flat in good light and fill the frame with the page.
            </p>
          </div>
        ) : (
          <div className="pagegrid">
            {shots.map((s, i) => (
              <figure key={s.id}>
                <img src={s.url} alt={`Page ${i + 1}`} />
                <figcaption>
                  <span>Page {i + 1}</span>
                  <span style={{ display: "flex", gap: "var(--space-1)" }}>
                    <IconButton icon="arrow-left" size={16} label={`Move page ${i + 1} earlier`} onClick={() => move(i, -1)} disabled={i === 0} />
                    <IconButton icon="arrow-right" size={16} label={`Move page ${i + 1} later`} onClick={() => move(i, 1)} disabled={i === n - 1} />
                    <IconButton icon="trash-2" size={16} label={`Delete page ${i + 1}`} onClick={() => remove(i)} />
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
      <p className="es-sr" aria-live="polite">{note}</p>
      {error && (
        <p className="inline-error" role="alert" style={{ padding: "0 var(--space-5) var(--space-3)", color: "var(--on-header)" }}>
          <Icon name="circle-x" size={16} /> {error}
        </p>
      )}
      <input ref={input} type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <div className="camera__tray">
        <div className="thumbs" aria-label={`${n} ${n === 1 ? "page" : "pages"} so far`}>
          {n > 0 && (
            <>
              <span />
              <span style={{ backgroundImage: `url(${shots[n - 1].url})`, backgroundSize: "cover" }} />
              <b>{n}</b>
            </>
          )}
        </div>
        <button type="button" className="shutter" aria-label={`Take photo of page ${n + 1}`} aria-busy={working || undefined} onClick={() => input.current?.click()} />
        <button type="button" className="cam-done" disabled={n === 0 || busy || working} onClick={onDone}>
          {busy ? "Uploading" : "Done"}
        </button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- typing */

function TypeQuestions({
  title = "Type it in",
  hint = "One question per box. Turn on multiple choice to add the A to D answers.",
  done,
  qs,
  setQs,
  onBack,
  onDone,
  busy,
  error,
}: {
  title?: string;
  hint?: string;
  done?: string;
  qs: TypedQ[];
  setQs: (q: TypedQ[]) => void;
  onBack: () => void;
  onDone: () => void;
  busy: boolean;
  error: string | null;
}) {
  const [invalid, setInvalid] = useState(false);
  const set = (i: number, patch: Partial<TypedQ>) => setQs(qs.map((q, k) => (k === i ? { ...q, ...patch } : q)));
  const filled = qs.filter((q) => q.stem.trim()).length;

  return (
    <Sheet title={title} onClose={onBack} left={{ icon: "arrow-left", label: "Back" }} wide>
      <div className="es-sheet__section">
        <p className="fine">{hint}</p>
        {qs.map((q, i) => (
          <div className="qeditor" key={i}>
            <div className="qeditor__head">
              <span className="es-q__count">Q {String(i + 1).padStart(2, "0")}</span>
              <span style={{ display: "flex", gap: "var(--space-2)", alignItems: "center" }}>
                <Chip pressed={q.mc} onClick={() => set(i, { mc: !q.mc })}>Multiple choice</Chip>
                {qs.length > 1 && <IconButton icon="trash-2" size={18} label={`Delete question ${i + 1}`} onClick={() => setQs(qs.filter((_, k) => k !== i))} />}
              </span>
            </div>
            <textarea
              className="textarea"
              rows={3}
              aria-label={`Question ${i + 1}`}
              placeholder={i === 0 ? "How many grams of O₂ are needed to burn 12.0 g of CH₄?" : "Next question"}
              value={q.stem}
              aria-invalid={invalid && i === 0 && !filled}
              onChange={(e) => { set(i, { stem: e.target.value }); setInvalid(false); }}
            />
            {q.mc && (
              <div className="qeditor__opts">
                {q.options.map((o, j) => (
                  <label className="qeditor__opt" key={j}>
                    <span className="es-option__key">{"ABCDE"[j]}</span>
                    <span className="es-field__control">
                      <input
                        value={o}
                        aria-label={`Question ${i + 1}, answer ${"ABCDE"[j]}`}
                        onChange={(e) => set(i, { options: q.options.map((x, k) => (k === j ? e.target.value : x)) })}
                      />
                    </span>
                  </label>
                ))}
                {q.options.length < 5 && (
                  <button type="button" className="es-addlink" onClick={() => set(i, { options: [...q.options, ""] })}>
                    <Icon name="plus" size={16} /> Add answer E
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
        <button type="button" className="es-addlink" onClick={() => setQs([...qs, { stem: "", mc: qs[qs.length - 1]?.mc ?? false, options: ["", "", "", ""] }])}>
          <Icon name="plus" size={18} /> Add question {qs.length + 1}
        </button>
      </div>
      {invalid && (
        <p className="inline-error" role="alert">
          <Icon name="circle-x" size={16} /> Type at least one question first.
        </p>
      )}
      {error && (
        <p className="inline-error" role="alert">
          <Icon name="circle-x" size={16} /> {error}
        </p>
      )}
      <Button block busy={busy} onClick={() => (filled ? onDone() : setInvalid(true))}>
        {done ?? (filled ? `Next: ${filled} ${filled === 1 ? "question" : "questions"}` : "Next")}
      </Button>
    </Sheet>
  );
}

/* ---------------------------------------------------------------- details */

type Detected = {
  title?: string | null;
  taken_on?: string | null;
  question_count?: number | null;
  kind?: "test" | "quiz" | null;
  course?: string | null;
  teacher?: string | null;
};

export function guessClass(classes: ClassRow[], d: Detected): ClassRow | undefined {
  const course = d.course?.toLowerCase().replace(/\bap\b/g, "").trim();
  const teacher = d.teacher?.toLowerCase().replace(/^(mr|ms|mrs|dr)\.?\s+/, "");
  return classes.find((c) => {
    const n = c.name.toLowerCase().replace(/\bap\b/g, "").trim();
    const t = c.teacher.toLowerCase().replace(/^(mr|ms|mrs|dr)\.?\s+/, "");
    return (course && (n.includes(course) || course.includes(n))) || (teacher && t && (t.includes(teacher) || teacher.includes(t)));
  });
}

function DetailsSheet({
  testId,
  source,
  pages,
  classId,
  progress,
  found,
  readError,
  check,
  onCheck,
  onBack,
  onSaved,
}: {
  testId: string;
  source: Source;
  pages: number;
  classId?: string;
  progress?: string | null;
  /** What the device reader found; the server's `detected` wins when Claude read the test. */
  found?: ReadDetails | null;
  /** Why this device's reading failed, if it did. */
  readError?: string | null;
  check?: "now" | "if-failed" | null;
  onCheck?: () => void;
  onBack: () => void;
  onSaved: () => void;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const test = useTest(testId);
  const classes = useClasses();
  const status = test.data?.status;
  useLiveRow("tests", testId, [qk.test(testId)], status === "ready" || status === "failed");

  const [title, setTitle] = useState("");
  const [cls, setCls] = useState<string | null>(classId ?? null);
  const [date, setDate] = useState("");
  const [count, setCount] = useState("");
  const [kind, setKind] = useState<"test" | "quiz">("test");
  const touched = useRef(new Set<string>());
  const touch = (k: string) => touched.current.add(k);
  const [picking, setPicking] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<{ field: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const detected = (test.data?.detected as Detected | null | undefined) ?? found ?? null;
  const reading = status === "uploading" || status === "reading";
  const needsCheck = check === "now" || (check === "if-failed" && status === "failed");

  // Fill fields Claude read, but never overwrite what the student already typed.
  useEffect(() => {
    if (!detected) return;
    if (!touched.current.has("title") && detected.title) setTitle(detected.title);
    if (!touched.current.has("date") && detected.taken_on) setDate(detected.taken_on);
    if (!touched.current.has("count") && detected.question_count) setCount(String(detected.question_count));
    if (!touched.current.has("kind") && detected.kind) setKind(detected.kind);
    if (!touched.current.has("class") && !cls && classes.data) {
      const g = guessClass(classes.data, detected);
      if (g) setCls(g.id);
    }
  }, [detected, classes.data]); // eslint-disable-line react-hooks/exhaustive-deps

  // Typed tests already know their count.
  useEffect(() => {
    if (test.data?.question_count && !touched.current.has("count") && !count) setCount(String(test.data.question_count));
  }, [test.data?.question_count]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = classes.data ?? [];
  const chosen = list.find((c) => c.id === cls);
  const note =
    source === "typed"
      ? `From the ${pages} ${pages === 1 ? "question" : "questions"} you typed.`
      : reading
        ? progress
          ? `${progress} You can fill this in now.`
          : source === "pdf"
            ? "Reading your PDF. You can fill this in now."
            : `Reading your ${pages} ${pages === 1 ? "page" : "pages"}. You can fill this in now.`
        : needsCheck
          ? "Read your pages, but some questions or choices were hard to read."
          : status === "failed"
            ? `We couldn't read the pages (${versionLabel}). Fill these in and the test still saves.${readError ? ` Reason: ${readError}` : ""}`
            : source === "pdf"
            ? "Read from your PDF. Check it before you save."
            : `Read from your ${pages} ${pages === 1 ? "page" : "pages"}. Check it before you save.`;

  const missing = !reading && status === "ready" && detected && source !== "typed";

  async function save() {
    if (!title.trim()) return setError({ field: "title", text: "Give the test a name, like Unit 4 test: Stoichiometry." });
    const n = count ? Number(count) : null;
    if (count && (!Number.isInteger(n) || n! < 1 || n! > 300)) return setError({ field: "count", text: "Enter at least 1 question, or we'll count them when the pages are read." });
    setBusy(true);
    const { error } = await supabase
      .from("tests")
      .update({ title: title.trim(), class_id: cls, taken_on: date || null, question_count: n, kind, teacher: chosen?.teacher ?? detected?.teacher ?? "", saved: true })
      .eq("id", testId);
    setBusy(false);
    if (error) return setError({ field: "save", text: "We couldn't save the test. Try again." });
    await Promise.all([qc.invalidateQueries({ queryKey: qk.tests }), qc.invalidateQueries({ queryKey: qk.classes })]);
    toast({ text: `Saved to ${chosen?.name ?? "your shelf"}`, action: { label: "Make practice", to: `/practice/new?test=${testId}` } });
    onSaved();
  }

  if (adding) return <EditClassSheet classes={list} onClose={() => setAdding(false)} onSaved={(c) => { setCls(c.id); touch("class"); }} />;

  if (picking)
    return (
      <Sheet title="Class" onClose={() => setPicking(false)} left={{ icon: "arrow-left", label: "Back to details" }}>
        <div className="sheet-list" role="listbox" aria-label="Class">
          <button type="button" className="es-row" onClick={() => { setPicking(false); setAdding(true); }}>
            <span className="es-row__icon"><Icon name="plus" size={18} /></span>
            <span className="es-row__label">Add a class</span>
          </button>
          {list.map((c) => (
            <button key={c.id} type="button" role="option" aria-selected={c.id === cls} className="es-row" onClick={() => { setCls(c.id); touch("class"); setPicking(false); }}>
              <Disc code={c.code} color={c.color} />
              <span className="es-row__label">{c.name}</span>
              {c.id === cls && <span className="es-row__chev"><Icon name="check" size={18} /></span>}
            </button>
          ))}
        </div>
      </Sheet>
    );

  return (
    <Sheet title="Test details" onClose={onBack} left={{ icon: "x", label: "Discard this test" }}>
      <div className="es-sheet__section">
        <p className="read-note" aria-live="polite">
          <Icon name={source === "typed" ? "keyboard" : reading ? "scan-line" : needsCheck ? "list-checks" : "circle-check"} size={16} /> {note}
        </p>
        {needsCheck && !reading && (
          <Button quiet sm style={{ alignSelf: "flex-start" }} onClick={onCheck}>
            Check the questions
          </Button>
        )}
        <Field label="Test name" id="t-title" invalid={error?.field === "title"} help={error?.field === "title" ? error.text : undefined}>
          <input id="t-title" value={title} maxLength={160} placeholder={reading ? "Reading the title…" : "Unit 4 test: Stoichiometry"} onChange={(e) => { setTitle(e.target.value); touch("title"); setError(null); }} />
        </Field>
        <div className="es-field">
          <span className="es-field__label" id="cls-label">Class</span>
          <button type="button" className="pick" aria-labelledby="cls-label cls-value" onClick={() => setPicking(true)}>
            {chosen ? <Disc code={chosen.code} color={chosen.color} /> : <Icon name="library-big" size={18} />}
            <span className="pick__label" id="cls-value">{chosen?.name ?? (list.length ? "Choose a class" : "Add a class")}</span>
            <Icon name="chevron-down" size={18} />
          </button>
        </div>
        <div className="es-sheet__grid date-grid">
          <label className="es-fieldbox">
            <span className="es-sheet__label">Date taken</span>
            <span className="es-pillval">
              <Icon name="calendar" size={16} />
              <input type="date" className="es-mono" value={date} max={todayISO()} onChange={(e) => { setDate(e.target.value); touch("date"); }} style={{ all: "unset", font: "400 14px/20px var(--font-mono)", minWidth: 0, flex: 1 }} />
            </span>
          </label>
          <label className="es-fieldbox">
            <span className="es-sheet__label">Questions</span>
            <span className="es-pillval">
              <Icon name="file-text" size={16} />
              <input inputMode="numeric" className="es-mono" value={count} placeholder="—" onChange={(e) => { setCount(e.target.value.replace(/\D/g, "").slice(0, 3)); touch("count"); setError(null); }} style={{ all: "unset", font: "400 14px/20px var(--font-mono)", minWidth: 0, flex: 1 }} aria-describedby={error?.field === "count" ? "count-err" : undefined} />
            </span>
          </label>
        </div>
        {missing && (!detected?.taken_on || !detected?.question_count) && (
          <p className="inline-note">
            {!detected?.taken_on ? "Couldn't find a date on the pages." : ""} {!detected?.question_count ? "Couldn't count the questions." : ""}
          </p>
        )}
        {error?.field === "count" && (
          <p className="inline-error" id="count-err" role="alert"><Icon name="circle-x" size={16} /> {error.text}</p>
        )}
      </div>
      <div className="es-sheet__section">
        <span className="es-sheet__label">Is it a test or a quiz?</span>
        <Chips wrap label="Test or quiz">
          <Chip pressed={kind === "test"} onClick={() => { setKind("test"); touch("kind"); }}>Test</Chip>
          <Chip pressed={kind === "quiz"} onClick={() => { setKind("quiz"); touch("kind"); }}>Quiz</Chip>
        </Chips>
        <p className="fine">Only you can see it. Sharing with study groups comes later.</p>
      </div>
      {error?.field === "save" && <p className="inline-error" role="alert"><Icon name="circle-x" size={16} /> {error.text}</p>}
      <Button block busy={busy} onClick={save}>
        Save to shelf
      </Button>
    </Sheet>
  );
}

