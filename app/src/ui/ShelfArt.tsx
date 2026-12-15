// Your classes as book spines: on the small shelf in setup step 3 and on the empty shelf in the
// Shelf header. Each spine keeps one view-transition name, so it can fly from one to the other.
import { useLayoutEffect, useRef } from "react";
import type { ClassRow } from "../data/queries";
import spines from "../assets/shelf-spines.svg";
import { animate, reducedMotion, SPRING, SPRING_LAND } from "../lib/motion";
import { cue } from "../lib/feedback";

// Spine sizes in units where the tallest book is 126; the header scales them to its own height.
const WIDTHS = [26, 22, 30, 24, 23, 27, 25, 29];
const HEIGHTS = [118, 104, 126, 110, 100, 122, 114, 108];
const DARK_INK = new Set(["sun", "sky"]);

function shape(i: number) {
  return { w: WIDTHS[i % WIDTHS.length], h: HEIGHTS[(i * 3) % HEIGHTS.length] };
}

export function Spine({ cls, i, unit }: { cls: ClassRow; i: number; unit: "px" | "art" }) {
  const { w, h } = shape(i);
  const size =
    unit === "px"
      ? { width: Math.round(w * 0.85), height: Math.round(h * 0.78) }
      : { width: `calc(${(w / 126).toFixed(4)} * var(--book-h))`, height: `calc(${(h / 126).toFixed(4)} * var(--book-h))` };
  return (
    <span
      className="spine"
      data-class={cls.id}
      style={{ ...size, background: `var(--subject-${cls.color})`, ["--vt" as string]: `spine-${cls.id}` }}
      aria-hidden="true"
    >
      <span className="spine__tag" />
      <span className="spine__code" style={{ color: DARK_INK.has(cls.color) ? "var(--ink)" : "#fff" }}>
        {cls.code}
      </span>
    </span>
  );
}

/**
 * Setup step 3's small shelf. A class added after the first render drops onto it with a spring
 * and nudges the book beside it.
 */
export function MiniShelf({ classes }: { classes: ClassRow[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useRef<Set<string> | null>(null);
  useLayoutEffect(() => {
    const ids = classes.map((c) => c.id);
    if (!seen.current) {
      seen.current = new Set(ids);
      return;
    }
    const fresh = ids.filter((id) => !seen.current!.has(id));
    ids.forEach((id) => seen.current!.add(id));
    fresh.forEach((id, k) => {
      const el = ref.current?.querySelector<HTMLElement>(`[data-class="${id}"]`);
      if (!el) return;
      const delay = 180 + k * 90; // after the class sheet has started closing
      animate(
        el,
        [
          { transform: "translateY(-150px) rotate(-12deg)", opacity: 0 },
          { transform: "translateY(-110px) rotate(-9deg)", opacity: 1, offset: 0.12 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 560, delay, easing: SPRING, fill: "backwards" },
      );
      // The knock and tap land with the book, not with the tap on "Add class".
      const land = reducedMotion() ? 60 : Math.round(delay + 560 * SPRING_LAND);
      cue("land", land, ids.indexOf(id));
      const prev = el.previousElementSibling;
      if (prev) {
        animate(prev, [{ transform: "none" }, { transform: "rotate(-4deg)" }, { transform: "none" }], { duration: 300, delay: land, easing: "ease-out" });
        if (!reducedMotion()) cue("nudge", land + 90);
      }
    });
  }, [classes]);

  return (
    <div className="minishelf" ref={ref} aria-hidden="true">
      <div className="minishelf__ledge" />
      {classes.length === 0 && <p className="minishelf__empty">Classes you add stand here.</p>}
      <div className="minishelf__books">
        {classes.slice(0, 12).map((c, i) => (
          <Spine key={c.id} cls={c} i={i} unit="px" />
        ))}
      </div>
    </div>
  );
}

/**
 * The Shelf header's art. No classes: the full bookshelf picture, as before. With classes: an
 * empty shelf with your own classes standing at the right end of the top board, clear of the
 * greeting on the left.
 */
export function HeaderArt({ classes }: { classes: ClassRow[] | undefined }) {
  if (!classes?.length) return <img className="es-header__bg" src={spines} alt="" />;
  return (
    <div className="hdr-art" aria-hidden="true">
      <span className="hdr-art__board hdr-art__board--top" />
      <span className="hdr-art__board hdr-art__board--low" />
      <div className="hdr-art__books">
        {classes.slice(0, 12).map((c, i) => (
          <Spine key={c.id} cls={c} i={i} unit="art" />
        ))}
      </div>
    </div>
  );
}
