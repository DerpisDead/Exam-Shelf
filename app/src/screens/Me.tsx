// Me tab (phase 1 of screen 14): profile, classes, history, appearance, sign out.
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useAuth } from "../lib/auth";
import { useClasses, useProfile, type ClassRow } from "../data/queries";
import { cue, feedbackOn, setFeedbackOn } from "../lib/feedback";
import { useLiquidThumb } from "../lib/liquid";
import { revealFrom } from "../lib/motion";
import { getThemePref, setThemePref, type ThemePref } from "../lib/theme";
import { supabase } from "../lib/supabase";
import { Header } from "../ui/Header";
import { Icon } from "../ui/Icon";
import { Disc, ListCard, Row } from "../ui/kit";
import { EditClassSheet } from "./EditClass";

const LEVEL: Record<string, string> = { middle: "Middle school", high: "High school", college: "College" };

export function Me() {
  const profile = useProfile();
  const classes = useClasses();
  const { session } = useAuth();
  const [theme, setTheme] = useState<ThemePref>(getThemePref());
  const [feedback, setFeedback] = useState(feedbackOn);
  const [editing, setEditing] = useState<ClassRow | "new" | null>(null);
  const seg = useRef<HTMLDivElement>(null);
  const segThumb = useRef<HTMLSpanElement>(null);
  useLiquidThumb(seg, segThumb, 'button[aria-pressed="true"]', theme);
  const p = profile.data;
  const name = [p?.first_name, p?.last_name].filter(Boolean).join(" ") || "You";
  const initials = ((p?.first_name?.[0] ?? "") + (p?.last_name?.[0] ?? "")).toUpperCase() || "?";
  const school = [p?.school_level && LEVEL[p.school_level], p?.school_year].filter(Boolean).join(" · ");

  return (
    <div className="me-page">
      <Header title="Me" left={null} />
      <div className="es-pad">
        <div className="me-card es-card">
          <div className="es-avatar" style={{ width: 64, height: 64, fontSize: 24, boxShadow: "none" }} aria-hidden="true">{initials}</div>
          <div style={{ minWidth: 0 }}>
            <h2 className="card-h" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{name}</h2>
            <p className="card-sub">{school || "School not set"}</p>
            <p className="card-sub es-mono" style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis" }}>{session?.user.email}</p>
          </div>
        </div>
      </div>
      <div className="es-gap-section" />
      <ListCard label="Classes">
        {(classes.data ?? []).map((c) => (
          <Row key={c.id} label={c.name} lead={<Disc code={c.code} color={c.color} />} value={c.teacher || undefined} onClick={() => setEditing(c)} />
        ))}
        <Row label="Add a class" icon="plus" chev={false} onClick={() => setEditing("new")} />
      </ListCard>
      <div className="es-gap-section" />
      <ListCard label="Practice">
        <Row label="Practice history" icon="chart-line" to="/history" />
      </ListCard>
      <div className="es-gap-section" />
      <div className="es-pad">
        <div className="es-list">
          <span className="es-list__label" id="theme-label">Appearance</span>
          <div className="seg" role="group" aria-labelledby="theme-label" ref={seg}>
            <span className="seg__thumb" ref={segThumb} aria-hidden="true" />
            {(["system", "light", "dark"] as ThemePref[]).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={theme === t}
                onClick={(e) => {
                  if (t === theme) return;
                  // The new colours spread out from the button you pressed.
                  const r = e.currentTarget.getBoundingClientRect();
                  void revealFrom(r.left + r.width / 2, r.top + r.height / 2, () => flushSync(() => { setTheme(t); setThemePref(t); }));
                }}
              >
                {t === "system" ? "System" : t === "light" ? "Light" : "Dark"}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="sp-3" />
      <ListCard>
        <label className="es-row">
          <span className="es-row__icon">
            <Icon name="volume-2" size={18} />
          </span>
          <span className="es-row__label">Sounds and vibration</span>
          <input
            type="checkbox"
            role="switch"
            className="es-switch"
            checked={feedback}
            onChange={(e) => {
              const on = e.target.checked;
              setFeedback(on);
              setFeedbackOn(on);
              if (on) cue("land"); // a sample, so you know what you turned on
            }}
          />
        </label>
      </ListCard>
      <div className="es-gap-section" />
      <ListCard>
        <Row label="Sign out" icon="log-out" chev={false} danger onClick={() => supabase.auth.signOut()} />
      </ListCard>
      <div className="sp-5" />
      <div className="es-pad">
        <p className="fine">Your tests, answers and scores are private to you. Sharing with study groups arrives in a later version.</p>
      </div>
      {editing && <EditClassSheet existing={editing === "new" ? undefined : editing} classes={classes.data ?? []} onClose={() => setEditing(null)} />}
    </div>
  );
}
