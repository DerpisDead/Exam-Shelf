// Edit class sheet (screen 04, frame 3). Also the blank "Add a class" sheet in setup and on the shelf.
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { qk, type ClassRow } from "../data/queries";
import { CLASS_COLORS, defaultCode, nextColor } from "../lib/classes";
import { supabase } from "../lib/supabase";
import { Button, Field } from "../ui/kit";
import { Sheet } from "../ui/Sheet";

export function EditClassSheet({
  existing,
  classes,
  onClose,
  onSaved,
  onArchived,
}: {
  existing?: ClassRow;
  classes: ClassRow[];
  onClose: () => void;
  onSaved?: (c: ClassRow) => void;
  onArchived?: () => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState(existing?.name ?? "");
  const [teacher, setTeacher] = useState(existing?.teacher ?? "");
  const [period, setPeriod] = useState(existing?.period ?? "");
  const [code, setCode] = useState(existing?.code ?? "");
  const [codeTouched, setCodeTouched] = useState(!!existing);
  const [color, setColor] = useState<string>(existing?.color ?? nextColor(classes.map((c) => c.color)));
  const [error, setError] = useState<{ field: "name" | "code"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const shownCode = codeTouched ? code : defaultCode(name);

  async function save() {
    const finalCode = shownCode.trim().toUpperCase();
    if (!name.trim()) return setError({ field: "name", text: "Give the class a name, like AP Chemistry." });
    if (!/^[A-Z0-9]{1,2}$/.test(finalCode)) return setError({ field: "code", text: "Use one or two letters or numbers." });
    const clash = classes.find((c) => c.id !== existing?.id && c.code === finalCode && c.color === color);
    if (clash) return setError({ field: "code", text: `${clash.name} already uses ${finalCode} in ${color}. Pick another code or colour.` });
    setBusy(true);
    setError(null);
    const row = { name: name.trim(), teacher: teacher.trim(), period: period.trim(), code: finalCode, color };
    const res = existing
      ? await supabase.from("classes").update(row).eq("id", existing.id).select().single()
      : await supabase.from("classes").insert({ ...row, position: classes.length }).select().single();
    setBusy(false);
    if (res.error) return setError({ field: "name", text: "We couldn't save the class. Try again." });
    await qc.invalidateQueries({ queryKey: qk.classes });
    onSaved?.({ ...res.data, test_count: existing?.test_count ?? 0 });
    onClose();
  }

  async function archive() {
    if (!existing) return;
    setBusy(true);
    await supabase.from("classes").update({ archived_at: new Date().toISOString() }).eq("id", existing.id);
    await qc.invalidateQueries({ queryKey: qk.classes });
    setBusy(false);
    onClose();
    onArchived?.();
  }

  return (
    <Sheet title={existing ? "Edit class" : "Add a class"} onClose={onClose}>
      <div className="es-sheet__section">
        <Field label="Class name" id="class-name" invalid={error?.field === "name"} help={error?.field === "name" ? error.text : undefined}>
          <input id="class-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="AP Chemistry" aria-describedby={error?.field === "name" ? "class-name-help" : undefined} />
        </Field>
        <Field label="Teacher" id="class-teacher">
          <input id="class-teacher" value={teacher} onChange={(e) => setTeacher(e.target.value)} maxLength={80} placeholder="Mr. Okafor" />
        </Field>
        <div className="es-sheet__grid">
          <Field label="Code" id="class-code" invalid={error?.field === "code"}>
            <input
              id="class-code"
              className="es-mono"
              value={shownCode}
              maxLength={2}
              onChange={(e) => {
                setCodeTouched(true);
                setCode(e.target.value.toUpperCase());
              }}
              aria-describedby={error?.field === "code" ? "class-code-err" : undefined}
            />
          </Field>
          <Field label="Period" id="class-period">
            <input id="class-period" value={period} onChange={(e) => setPeriod(e.target.value)} maxLength={30} placeholder="4th" />
          </Field>
        </div>
        {error?.field === "code" && (
          <p className="inline-error" id="class-code-err" role="alert">
            {error.text}
          </p>
        )}
      </div>
      <div className="es-sheet__section">
        <span className="es-sheet__label" id="colour-label">
          Colour
        </span>
        <div className="swatches" role="radiogroup" aria-labelledby="colour-label">
          {CLASS_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={c === color}
              aria-label={c[0].toUpperCase() + c.slice(1)}
              className={`es-disc--${c}`}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
      </div>
      <Button block busy={busy} onClick={save}>
        {existing ? "Save changes" : "Add class"}
      </Button>
      {existing && (
        <button type="button" className="es-link" style={{ alignSelf: "center", color: "var(--wrong)" }} onClick={archive}>
          Archive class
        </button>
      )}
    </Sheet>
  );
}
