// Screen 01, steps "Welcome" and "Sign-in code".
import { useEffect, useRef, useState, type FormEvent } from "react";
import spines from "../assets/shelf-spines.svg";
import { supabase } from "../lib/supabase";
import { Icon } from "../ui/Icon";
import { Button, Field, IconButton } from "../ui/kit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_TRIES = 5;

export function Welcome() {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  return step === "email" ? (
    <EmailStep email={email} setEmail={setEmail} onSent={() => setStep("code")} />
  ) : (
    <CodeStep email={email} onBack={() => setStep("email")} />
  );
}

function friendlyAuthError(message: string): string {
  if (/rate|seconds|too many/i.test(message)) return "We just sent a code. Wait a minute, then ask for a new one.";
  return "We couldn't send the code. Check your connection and try again.";
}

function EmailStep({ email, setEmail, onSent }: { email: string; setEmail: (v: string) => void; onSent: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setError("Enter an email address like name@school.org.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({ email: value, options: { shouldCreateUser: true } });
    setBusy(false);
    if (error) setError(friendlyAuthError(error.message));
    else onSent();
  }

  return (
    <div className="welcome">
      <div className="welcome__art">
        <img src={spines} alt="" />
        <div className="welcome__brand">
          <p className="wordmark">Exam Shelf</p>
          <p className="welcome__line">Every test you get back, in one place.</p>
        </div>
      </div>
      <div className="welcome__body">
        <p className="caption" style={{ fontSize: 14, lineHeight: "20px", marginBottom: "var(--space-3)" }}>
          File your old tests, find any of them again in seconds, and practice on new questions written in your teacher's style.
        </p>
        <form onSubmit={submit} noValidate>
          <Field label="School or personal email" id="email" invalid={!!error} help={error ?? undefined}>
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="off"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-describedby={error ? "email-help" : undefined}
              aria-invalid={!!error}
            />
          </Field>
          <Button type="submit" block busy={busy}>
            Email me a sign-in code
          </Button>
        </form>
        <p className="fine center">No password. We send a 6-digit code each time you sign in.</p>
      </div>
    </div>
  );
}

function CodeStep({ email, onBack }: { email: string; onBack: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const locked = lockedUntil != null && Date.now() < lockedUntil;

  useEffect(() => inputRef.current?.focus(), []);

  async function verify(token: string) {
    if (locked) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
    setBusy(false);
    if (!error) return; // the auth listener moves the app on
    if (/expired/i.test(error.message)) {
      await supabase.auth.signInWithOtp({ email });
      setError("This code expired. We sent a new one.");
      setCode("");
      return;
    }
    const n = tries + 1;
    setTries(n);
    setCode("");
    if (n >= MAX_TRIES) {
      setLockedUntil(Date.now() + 10 * 60 * 1000);
      setError("Too many wrong codes. Sign-in is locked for 10 minutes. Then send a new code.");
    } else {
      setError("That code doesn't match. Check the newest email from Exam Shelf, or send a new code.");
    }
  }

  function onChange(v: string) {
    const digits = v.replace(/\D/g, "").slice(0, 6);
    setCode(digits);
    setError(null);
    if (digits.length === 6) verify(digits);
  }

  async function resend() {
    setNote(null);
    const { error } = await supabase.auth.signInWithOtp({ email });
    if (error) setError(friendlyAuthError(error.message));
    else {
      setTries(0);
      setLockedUntil(null);
      setError(null);
      setNote(`We sent a new code to ${email}.`);
    }
    inputRef.current?.focus();
  }

  const boxes = Array.from({ length: 6 }, (_, i) => code[i] ?? "");
  return (
    <div className="setup-page">
      <div className="setup">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <IconButton icon="arrow-left" label="Back" onClick={onBack} />
          <span className="setup__step" aria-hidden="true">
            STEP 1 OF 3
          </span>
          <span style={{ width: 44 }} />
        </div>
        <div>
          <h1 className="setup__title">
            <span className="es-sr">Step 1 of 3, </span>Check your email
          </h1>
          <p className="setup__sub">We sent a 6-digit code to {email}. It works for 10 minutes.</p>
        </div>
        <div className="code" data-invalid={error ? true : undefined} onClick={() => inputRef.current?.focus()}>
          {boxes.map((d, i) => (
            <span key={i} data-focus={i === Math.min(code.length, 5) && !busy ? true : undefined} aria-hidden="true">
              {d}
            </span>
          ))}
          <input
            ref={inputRef}
            aria-label="Sign-in code"
            autoComplete="one-time-code"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            value={code}
            disabled={locked || busy}
            onChange={(e) => onChange(e.target.value)}
            aria-describedby="code-help"
            aria-invalid={!!error}
          />
        </div>
        <p className={error ? "caption code-help" : "caption"} id="code-help" role={error ? "alert" : undefined}>
          {error ? (
            <>
              <Icon name="circle-x" size={14} /> {error}
            </>
          ) : busy ? (
            "Checking the code…"
          ) : (
            note ?? "The code fills in by itself when you paste it."
          )}
        </p>
        <div style={{ display: "flex", gap: "var(--space-4)" }}>
          <button type="button" className="es-link" style={{ color: "var(--ink)" }} onClick={resend}>
            Send a new code
          </button>
          <button type="button" className="es-link" onClick={onBack}>
            Use a different email
          </button>
        </div>
      </div>
    </div>
  );
}
