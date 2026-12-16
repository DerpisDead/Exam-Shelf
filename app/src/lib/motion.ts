// Motion helpers shared by the screens. Everything here respects the reduced-motion setting:
// movement is dropped and only opacity changes stay (shorter), so nothing jumps.

export const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
export const EASE_IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";
export const EASE_DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)";
export const EASE_PEN = "cubic-bezier(0.45, 0, 0.25, 1)";

export function reducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** A spring (Apple-style: settle time plus bounce) sampled into a CSS linear() easing. */
function springEasing(bounce: number, samples = 48): string {
  const zeta = 1 - bounce;
  const w = 2 * Math.PI * 1.15;
  const wd = w * Math.sqrt(1 - zeta * zeta);
  const pts: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * 6;
    const v = i === samples ? 1 : 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + ((zeta * w) / wd) * Math.sin(wd * t));
    pts.push(v.toFixed(4));
  }
  return `linear(${pts.join(", ")})`;
}
const linearSupported = typeof CSS !== "undefined" && CSS.supports?.("animation-timing-function", "linear(0, 1)");
export const SPRING = linearSupported ? springEasing(0.2) : EASE_OUT;
/** Fraction of a SPRING animation's duration at which it first reaches its end (a dropped book touches down). */
export const SPRING_LAND = linearSupported
  ? (() => {
      const pts = springEasing(0.2).slice(7, -1).split(", ").map(Number);
      return pts.findIndex((v) => v >= 1) / (pts.length - 1);
    })()
  : 0.6;

type Frames = Keyframe[];

/** element.animate, with the reduced-motion fallback built in. */
export function animate(el: Element | null | undefined, frames: Frames, opts: KeyframeAnimationOptions & { duration: number }): Animation | null {
  if (!el || typeof (el as HTMLElement).animate !== "function") return null;
  if (reducedMotion()) {
    const faded = frames.map((k) => {
      const o: Keyframe = {};
      if (k.opacity != null) o.opacity = k.opacity;
      if (k.offset != null) o.offset = k.offset;
      return o;
    });
    if (!faded.some((k) => k.opacity != null)) return null;
    return el.animate(faded, { ...opts, duration: Math.min(opts.duration, 200), delay: Math.round(((opts.delay as number) ?? 0) * 0.3), easing: "ease" });
  }
  return el.animate(frames, opts);
}

/** Draw an SVG stroke (path with pathLength="1"). Reduced motion: fade it in. */
export function drawStroke(path: SVGPathElement | null, duration: number, delay = 0, easing = EASE_PEN) {
  if (!path) return null;
  if (reducedMotion()) return path.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: delay * 0.3, fill: "backwards" });
  return path.animate(
    [
      { strokeDasharray: "1", strokeDashoffset: 1, opacity: 0 },
      { strokeDasharray: "1", strokeDashoffset: 0.96, opacity: 1, offset: 0.04 },
      { strokeDasharray: "1", strokeDashoffset: 0, opacity: 1 },
    ],
    { duration, delay, easing, fill: "backwards" },
  );
}

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, reducedMotion() ? Math.min(ms, 150) : ms));

/** Resolve once `test()` is true (checked every frame-ish), or after `timeout` ms. */
export function until(test: () => boolean, timeout = 1500): Promise<void> {
  return new Promise((resolve) => {
    const start = Date.now();
    const tick = () => (test() || Date.now() - start > timeout ? resolve() : setTimeout(tick, 16));
    tick();
  });
}

type VTDocument = Document & { startViewTransition?: (cb: () => Promise<void> | void) => { finished: Promise<void> } };

/**
 * Run a DOM-changing update inside a view transition when the browser has them. `kind` is set
 * as data-vt on <html> for the duration, so CSS can give each kind its own timing.
 */
export async function viewTransition(kind: string, update: () => Promise<void> | void): Promise<void> {
  const doc = document as VTDocument;
  if (!doc.startViewTransition || reducedMotion()) {
    await update();
    return;
  }
  document.documentElement.dataset.vt = kind;
  try {
    const t = doc.startViewTransition(update);
    await t.finished;
  } catch {
    // A skipped transition still applied the update.
  } finally {
    if (document.documentElement.dataset.vt === kind) delete document.documentElement.dataset.vt;
  }
}

/** Topic meters fill from the left, one after another. Pass the list that holds the meters. */
export function fillMeters(root: Element | null, delay = 250) {
  root?.querySelectorAll(".meter > i").forEach((bar, i) =>
    animate(bar, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 520, delay: delay + i * 70, easing: EASE_OUT, fill: "backwards" }),
  );
}

// Set by setup's last step so the Shelf greets a brand-new student word by word.
let shelfIntro = false;
export function playShelfIntro() {
  shelfIntro = true;
}
export function takeShelfIntro(): boolean {
  const v = shelfIntro;
  shelfIntro = false;
  return v;
}

/**
 * Change the theme as a circle of the new colours spreading from the point that was tapped.
 * `update` must change the DOM synchronously (wrap React state in flushSync).
 */
export async function revealFrom(x: number, y: number, update: () => void): Promise<void> {
  const doc = document as VTDocument & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> } };
  if (!doc.startViewTransition || reducedMotion()) return update();
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  document.documentElement.dataset.vt = "theme";
  try {
    const t = doc.startViewTransition(update);
    await t.ready;
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 640, easing: EASE_IN_OUT, pseudoElement: "::view-transition-new(root)" },
    );
    await t.finished;
  } catch {
    // A skipped transition still applied the update.
  } finally {
    if (document.documentElement.dataset.vt === "theme") delete document.documentElement.dataset.vt;
  }
}
