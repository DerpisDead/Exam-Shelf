// Sound and vibration for the few moments that deserve them (sign-in, setup).
// Sounds are synthesized with Web Audio, so there are no audio files to load. They are quiet and short,
// and an iPhone on silent plays none of them. One "Sounds and vibration" switch on the Me screen turns
// both off. Vibration: Android gets real patterns; iPhone (iOS 18+) gets one light tap per pulse through
// the built-in switch control, the only haptic a web app can reach there.

const KEY = "exam-shelf-feedback";

export function feedbackOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setFeedbackOn(on: boolean) {
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, "off");
  } catch {
    /* private mode: the switch just won't persist */
  }
}

/* ---------- vibration ---------- */

const isIOS =
  typeof navigator !== "undefined" &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
const canVibrate = typeof navigator !== "undefined" && "vibrate" in navigator && !isIOS;

function iosTap() {
  const label = document.createElement("label");
  label.ariaHidden = "true";
  label.style.display = "none";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  label.appendChild(input);
  document.head.appendChild(label);
  label.click();
  label.remove();
}

/** Pattern in ms, on/off/on… Android plays it; iPhone taps once per "on" pulse. */
function buzz(pattern: number[]) {
  if (canVibrate) {
    try {
      navigator.vibrate(pattern);
    } catch {
      /* ignore */
    }
    return;
  }
  if (!isIOS) return;
  let t = 0;
  pattern.forEach((ms, i) => {
    if (i % 2 === 0) setTimeout(iosTap, t);
    t += ms;
  });
}

/* ---------- sound ---------- */

let ac: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

function ctx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ac) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    const comp = ac.createDynamicsCompressor();
    master = ac.createGain();
    master.gain.value = 0.55;
    master.connect(comp);
    comp.connect(ac.destination);
    const n = ac.sampleRate;
    noiseBuf = ac.createBuffer(1, n, n);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== "running") void ac.resume();
  return ac;
}

/**
 * Browsers only start audio after a tap or key press. Every sound here follows one, but some play after
 * a network round trip, so the context is woken on the first press and stays awake.
 */
export function primeFeedback() {
  const wake = () => {
    if (feedbackOn()) ctx();
  };
  window.addEventListener("pointerdown", wake, { capture: true, passive: true });
  window.addEventListener("keydown", wake, { capture: true });
}

function env(g: GainNode, t: number, peak: number, a: number, d: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}

function tone(t: number, f: number, o: { f2?: number; type?: OscillatorType; peak?: number; a?: number; d?: number } = {}) {
  const { f2, type = "sine", peak = 0.3, a = 0.004, d = 0.2 } = o;
  const osc = ac!.createOscillator();
  const g = ac!.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  if (f2) osc.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  env(g, t, peak, a, d);
  osc.connect(g);
  g.connect(master!);
  osc.start(t);
  osc.stop(t + a + d + 0.05);
}

function hiss(t: number, o: { type?: BiquadFilterType; f?: number; f2?: number; q?: number; peak?: number; a?: number; d?: number } = {}) {
  const { type = "bandpass", f = 1000, f2, q = 1, peak = 0.15, a = 0.003, d = 0.06 } = o;
  const src = ac!.createBufferSource();
  const bq = ac!.createBiquadFilter();
  const g = ac!.createGain();
  src.buffer = noiseBuf;
  bq.type = type;
  bq.frequency.setValueAtTime(f, t);
  if (f2) bq.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  bq.Q.value = q;
  env(g, t, peak, a, d);
  src.connect(bq);
  bq.connect(g);
  g.connect(master!);
  src.start(t, Math.random() * 0.4);
  src.stop(t + a + d + 0.05);
}

const SOUNDS = {
  /** Wrong code: two soft low knocks with the shake. */
  wrong(t: number) {
    for (const [dt, k] of [[0, 1], [0.11, 0.7]] as const) {
      tone(t + dt, 240, { f2: 130, type: "triangle", peak: 0.32 * k, d: 0.14 });
      tone(t + dt, 480, { f2: 300, peak: 0.08 * k, d: 0.06 });
      hiss(t + dt, { type: "lowpass", f: 900, peak: 0.12 * k, d: 0.05 });
    }
  },
  /** You're in: a two-note wooden rise (C5 → G5) as the screen opens. */
  in(t: number) {
    [523.25, 783.99].forEach((f, i) => {
      const at = t + i * 0.13;
      tone(at, f, { peak: i ? 0.22 : 0.2, a: 0.006, d: i ? 1.1 : 0.7 });
      tone(at, f * 4, { peak: 0.045, a: 0.002, d: 0.09 });
      tone(at, f * 2, { peak: 0.03, a: 0.004, d: 0.25 });
    });
  },
  /** A book lands on the shelf: a soft wooden knock, pitched a little differently per book. */
  land(t: number, v = 0) {
    const p = [1, 1.09, 0.94, 1.15, 1.03, 0.9][v % 6];
    tone(t, 300 * p, { f2: 190 * p, type: "triangle", peak: 0.3, d: 0.09 });
    tone(t, 900 * p, { peak: 0.07, a: 0.001, d: 0.035 });
    hiss(t, { f: 1600 * p, q: 2.5, peak: 0.1, a: 0.001, d: 0.025 });
  },
  /** The book next to it gets nudged. */
  nudge(t: number) {
    tone(t, 1150, { peak: 0.03, a: 0.001, d: 0.02 });
  },
  /** Go to my shelf: a quiet slide as the books move up, and a small knock as they settle (~480ms). */
  slide(t: number) {
    hiss(t, { f: 500, f2: 1900, q: 0.8, peak: 0.08, a: 0.14, d: 0.3 });
    hiss(t + 0.05, { type: "highpass", f: 3000, peak: 0.025, a: 0.1, d: 0.25 });
    tone(t + 0.48, 340, { f2: 230, type: "triangle", peak: 0.12, d: 0.07 });
  },
};

export type Cue = keyof typeof SOUNDS;

const HAPTICS: Partial<Record<Cue, { at: number; pattern: number[] }[]>> = {
  wrong: [{ at: 0, pattern: [28, 70, 28] }],
  in: [{ at: 0, pattern: [40] }],
  land: [{ at: 0, pattern: [14] }],
  slide: [{ at: 480, pattern: [12] }],
};

/** Play a cue `delay` ms from now. Sound runs on the audio clock; the buzz on a timer. */
export function cue(name: Cue, delay = 0, variant = 0) {
  if (!feedbackOn()) return;
  const a = ctx();
  if (a && master) {
    try {
      SOUNDS[name](a.currentTime + delay / 1000 + 0.01, variant);
    } catch {
      /* audio is a nicety: never let it break the flow */
    }
  }
  for (const h of HAPTICS[name] ?? []) {
    const at = delay + h.at;
    if (at > 0) setTimeout(() => buzz(h.pattern), at);
    else buzz(h.pattern);
  }
}
