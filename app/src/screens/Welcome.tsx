// Screen 01, steps "Welcome" and "Sign-in code".
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { useSignInHold } from "../lib/auth";
import { cue } from "../lib/feedback";
import { animate, drawStroke, EASE_DRAWER, EASE_IN_OUT, EASE_OUT, reducedMotion, sleep, until, viewTransition } from "../lib/motion";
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
  const [signedIn, setSignedIn] = useState<DOMRect | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLDivElement>(null);
  const shown = useRef(0);
  const sentAt = useRef(0); // when the newest code went out
  useEffect(() => {
    sentAt.current = Date.now();
  }, []);
  const { hold, release } = useSignInHold();
  const locked = lockedUntil != null && Date.now() < lockedUntil;

  useEffect(() => inputRef.current?.focus(), []);

  // Each new digit rolls up into its box; a pasted code rolls in left to right.
  useLayoutEffect(() => {
    const digits = codeRef.current?.querySelectorAll(".code__d") ?? [];
    for (let i = shown.current; i < code.length; i++) {
      animate(digits[i], [{ transform: "translateY(70%)", opacity: 0, filter: "blur(3px)" }, { transform: "none", opacity: 1, filter: "blur(0)" }], {
        duration: 180,
        delay: (i - shown.current) * 30,
        easing: EASE_OUT,
        fill: "backwards",
      });
    }
    shown.current = code.length;
  }, [code]);

  /** Wrong code: a short damped shake, then the digits drop out right to left. */
  async function shakeAndClear() {
    const row = codeRef.current;
    cue("wrong");
    animate(row, [0, -8, 7, -5, 3, -1, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 360, easing: "ease-out" });
    await sleep(380);
    const digits = [...(row?.querySelectorAll(".code__d") ?? [])].reverse();
    const drops = digits.map((d, k) =>
      animate(d, [{ transform: "none", opacity: 1 }, { transform: "translateY(60%)", opacity: 0 }], { duration: 160, delay: k * 28, easing: "ease-in", fill: "forwards" }),
    );
    await Promise.all(drops.map((a) => a?.finished.catch(() => {})));
    shown.current = 0;
    setCode("");
    drops.forEach((a) => a?.cancel());
  }

  /** Right code: the boxes slide together into one pill, then the pill opens over the whole screen. */
  async function celebrate() {
    const row = codeRef.current;
    if (!row) return release();
    const boxes = [...row.querySelectorAll<HTMLElement>(":scope > span")];
    const step = boxes.length > 1 ? boxes[1].offsetLeft - boxes[0].offsetLeft : 0;
    boxes.forEach((b, i) => {
      animate(b, [{ transform: "none" }, { transform: `translateX(${(2.5 - i) * step}px) scale(.9)` }], { duration: 320, easing: EASE_IN_OUT, fill: "forwards" });
      animate(b, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, delay: 60, easing: "ease-out", fill: "forwards" });
    });
    const pill = row.querySelector<HTMLElement>(".code__pill");
    animate(pill, [{ opacity: 0, transform: "scale(.9)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: 140, easing: EASE_OUT, fill: "both" });
    await sleep(380);
    setSignedIn(pill?.getBoundingClientRect() ?? row.getBoundingClientRect());
  }

  async function verify(token: string) {
    if (locked) return;
    setBusy(true);
    setError(null);
    hold(); // keep this screen up after the session arrives, for the "you're in" moment
    const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
    if (!error) {
      setNote(null);
      await celebrate();
      return;
    }
    release();
    // Supabase answers "expired or is invalid" for both a typo and an old code, so only treat it
    // as expired once the code is past its 10 minutes; otherwise it's a wrong code.
    if (Date.now() - sentAt.current > 10 * 60 * 1000) {
      sentAt.current = Date.now();
      setBusy(false);
      await supabase.auth.signInWithOtp({ email });
      setError("This code expired. We sent a new one.");
      setCode("");
      shown.current = 0;
      return;
    }
    const n = tries + 1;
    setTries(n);
    if (n >= MAX_TRIES) {
      setLockedUntil(Date.now() + 10 * 60 * 1000);
      setError("Too many wrong codes. Sign-in is locked for 10 minutes. Then send a new code.");
    } else {
      setError("That code doesn't match. Check the newest email from Exam Shelf, or send a new code.");
    }
    await shakeAndClear();
    setBusy(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function onChange(v: string) {
    const digits = v.replace(/\D/g, "").slice(0, 6);
    if (digits.length < shown.current) shown.current = digits.length;
    setCode(digits);
    setError(null);
    if (digits.length === 6) verify(digits);
  }

  async function resend() {
    setNote(null);
    const { error } = await supabase.auth.signInWithOtp({ email });
    if (error) setError(friendlyAuthError(error.message));
    else {
      sentAt.current = Date.now();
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
        <div className="code" ref={codeRef} data-invalid={error ? true : undefined} onClick={() => inputRef.current?.focus()}>
          {boxes.map((d, i) => (
            <span key={i} data-focus={i === Math.min(code.length, 5) && !busy ? true : undefined} aria-hidden="true">
              {d && <span className="code__d">{d}</span>}
            </span>
          ))}
          <div className="code__pill" aria-hidden="true">
            <Icon name="check" size={20} /> Signed in
          </div>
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
      {signedIn && <SignedInVeil from={signedIn} email={email} onDone={release} />}
    </div>
  );
}

/**
 * The "you're in" moment: the Signed in pill opens into a dark full screen, a check draws itself,
 * then the screen lifts away like a curtain onto the next step (setup, or the shelf).
 */
function SignedInVeil({ from, email, onDone }: { from: DOMRect; email: string; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const chimed = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (!chimed.current) cue("in"); // once, even if the effect re-runs
    chimed.current = true;
    const inset = `inset(${from.top}px ${vw - from.right}px ${vh - from.bottom}px ${from.left}px round ${from.height / 2}px)`;
    animate(el, [{ clipPath: inset }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], { duration: 560, easing: EASE_DRAWER });
    animate(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    animate(el.querySelector(".veil__art"), [{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 700, delay: 220, easing: EASE_OUT, fill: "backwards" });
    drawStroke(el.querySelector<SVGPathElement>(".veil__ring"), 520, 260, EASE_OUT);
    drawStroke(el.querySelector<SVGPathElement>(".veil__tick"), 300, 620, EASE_OUT);
    el.querySelectorAll(".veil__words > *").forEach((w, i) =>
      animate(w, [{ opacity: 0, transform: "translateY(8px)", filter: "blur(6px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], {
        duration: 460,
        delay: 520 + i * 90,
        easing: EASE_OUT,
        fill: "backwards",
      }),
    );
    (async () => {
      await sleep(1700);
      if (cancelled) return;
      if (reducedMotion()) {
        await animate(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" })?.finished;
        onDone();
        return;
      }
      await viewTransition("signin", async () => {
        flushSync(onDone);
        // Wait for the next screen to draw something (setup or the shelf) before the curtain lifts.
        await until(() => !!document.querySelector(".setup-page .setup__title, .app-shell"), 2500);
      });
    })();
    return () => {
      cancelled = true;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="veil" ref={ref} role="status" aria-live="polite">
      <img className="veil__art" src={spines} alt="" />
      <div className="veil__body">
        <svg className="veil__mark" viewBox="0 0 72 72" aria-hidden="true">
          <path className="veil__ring" pathLength={1} d="M36 4a32 32 0 1 1 0 64a32 32 0 1 1 0-64" />
          <path className="veil__tick" pathLength={1} d="M23 37l9 9 17-19" />
        </svg>
        <div className="veil__words">
          <p className="veil__title">You're in</p>
          <p className="veil__sub">Signed in as {email}</p>
        </div>
      </div>
    </div>
  );
}
