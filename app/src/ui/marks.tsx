// Results motion: a score that rolls up like a counter, and the pen marks a teacher would make.
import { useLayoutEffect, useRef, useState } from "react";
import { cue } from "../lib/feedback";
import { animate, drawStroke, EASE_OUT, reducedMotion } from "../lib/motion";

/** The score as text, with a rolling counter laid over it the first time it shows. */
export function RollingScore({ percent }: { percent: number }) {
  const value = Math.max(0, Math.round(percent));
  const [rolling, setRolling] = useState(() => !reducedMotion());
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!rolling) return;
    const strips = [...(ref.current?.querySelectorAll<HTMLElement>(".odo__strip") ?? [])];
    const runs = strips.map((s, i) => {
      const n = s.children.length;
      return animate(s, [{ transform: "translateY(0)" }, { transform: `translateY(-${((n - 1) / n) * 100}%)` }], {
        duration: i === strips.length - 1 ? 900 : 760 + i * 40,
        easing: EASE_OUT,
        fill: "forwards",
      });
    });
    Promise.all(runs.map((r) => r?.finished.catch(() => {}))).then(() => setRolling(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const digits = String(value).split("").map(Number);
  return (
    <span className="odo" data-rolling={rolling || undefined}>
      <span className="odo__final">{value}%</span>
      {rolling && (
        <span className="odo__roll" ref={ref} aria-hidden="true">
          {digits.map((d, i) => {
            // The ones digit spins past once before it lands; the others roll straight to theirs.
            const laps = i === digits.length - 1 ? 1 : 0;
            const count = laps * 10 + d + 1;
            return (
              <span className="odo__col" key={i}>
                <span className="odo__strip">
                  {Array.from({ length: count }, (_, k) => (
                    <span key={k}>{k % 10}</span>
                  ))}
                </span>
              </span>
            );
          })}
          <span>%</span>
        </span>
      )}
    </span>
  );
}

/** A hand-drawn pen circle around a right answer. Place inside a positioned element. */
export function PenRing({ delay = 220 }: { delay?: number }) {
  const ref = useRef<SVGPathElement>(null);
  useLayoutEffect(() => {
    drawStroke(ref.current, 420, delay);
  }, [delay]);
  return (
    <svg className="pen pen--ring" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true">
      <path ref={ref} pathLength={1} d="M 46 6 C 130 -1, 262 1, 290 20 C 306 38, 236 57, 146 56 C 56 55, 4 46, 7 29 C 10 13, 66 4, 132 5" />
    </svg>
  );
}

/** A quick pen stroke through a wrong answer. Place inside an inline-block, positioned element. */
export function PenStrike({ delay = 100 }: { delay?: number }) {
  const ref = useRef<SVGPathElement>(null);
  useLayoutEffect(() => {
    drawStroke(ref.current, 200, delay);
  }, [delay]);
  return (
    <svg className="pen pen--strike" viewBox="0 0 46 14" preserveAspectRatio="none" aria-hidden="true">
      <path ref={ref} pathLength={1} d="M2 10 C 14 7, 30 5, 44 3" />
    </svg>
  );
}

/**
 * A teacher's rubber stamp pressed beside the score: "Perfect" for every question right, "New best"
 * when this set beats your best in the class. It drops in from above, lands with a knock, and the
 * ink spreads a little as it lifts.
 */
export function Stamp({ label, delay = 1000 }: { label: string; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    animate(
      ref.current,
      [
        { opacity: 0, transform: "rotate(-16deg) scale(1.9)" },
        { opacity: 1, transform: "rotate(-9deg) scale(0.94)", offset: 0.55 },
        { opacity: 1, transform: "rotate(-8deg) scale(1)" },
      ],
      { duration: 520, delay, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "backwards" },
    );
    animate(ref.current?.querySelector(".stamp__ink"), [{ opacity: 0.6, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.5)" }], {
      duration: 600,
      delay: delay + 290,
      easing: EASE_OUT,
      fill: "both",
    });
    // Sound and buzz need a tap first; landing here straight from a link stays silent.
    const active = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive ?? true;
    if (active) cue("land", reducedMotion() ? delay * 0.3 : delay + 290);
  }, [delay]);
  return (
    <span className="stamp" ref={ref}>
      <span className="stamp__ink" aria-hidden="true" />
      {label}
    </span>
  );
}
