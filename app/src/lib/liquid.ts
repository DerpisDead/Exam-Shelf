// The "liquid" selection thumb shared by the tab bar, the laptop rail, filter chips and the
// segmented control. One element sits under the selected item. When the selection moves, the
// thumb stretches toward its new place like a bead of water, overshoots a hair and settles.
import { useLayoutEffect, type RefObject } from "react";
import { animate } from "./motion";

type Box = { x: number; y: number; w: number; h: number };
const last = new WeakMap<HTMLElement, Box>();

function boxOf(el: HTMLElement): Box {
  return { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
}

/** Place `thumb` under `target` (both inside the same positioned parent), animating from where it was. */
export function liquidSlide(thumb: HTMLElement | null, target: HTMLElement | null | undefined, axis: "x" | "y" = "x", instant = false) {
  if (!thumb) return;
  if (!target) {
    thumb.style.opacity = "0";
    last.delete(thumb);
    return;
  }
  const to = boxOf(target);
  const from = last.get(thumb);
  last.set(thumb, to);
  thumb.style.opacity = "1";
  thumb.style.width = `${to.w}px`;
  thumb.style.height = `${to.h}px`;
  thumb.style.transform = `translate(${to.x}px, ${to.y}px)`;
  if (!from || instant || (from.x === to.x && from.y === to.y && from.w === to.w)) return;

  const t = (b: Box, sx = 1, sy = 1) => `translate(${b.x}px, ${b.y}px) scale(${(b.w / to.w) * sx}, ${(b.h / to.h) * sy})`;
  // Mid-flight the bead spans most of the gap: its leading edge is ahead, its trailing edge behind.
  const lo = axis === "x" ? Math.min(from.x, to.x) : Math.min(from.y, to.y);
  const hi = axis === "x" ? Math.max(from.x + from.w, to.x + to.w) : Math.max(from.y + from.h, to.y + to.h);
  const travel = axis === "x" ? Math.abs(to.x - from.x) : Math.abs(to.y - from.y);
  const span = hi - lo - travel * 0.5;
  const mid: Box =
    axis === "x"
      ? { x: lo + travel * 0.25, y: to.y, w: span, h: to.h }
      : { x: to.x, y: lo + travel * 0.25, w: to.w, h: span };
  const dir = axis === "x" ? Math.sign(to.x - from.x) : Math.sign(to.y - from.y);
  const over: Box = axis === "x" ? { ...to, x: to.x + dir * 2 } : { ...to, y: to.y + dir * 2 };
  const squash = axis === "x" ? [0.9, 1.04] : [1.04, 0.9];
  animate(
    thumb,
    [
      { transform: t(from), easing: "cubic-bezier(0.45, 0, 0.55, 1)" },
      { transform: t(mid, 1, axis === "x" ? squash[0] : 1), offset: 0.42, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" },
      { transform: t(over, axis === "x" ? 0.97 : squash[1], axis === "x" ? squash[1] : 0.97), offset: 0.78, easing: "ease-in-out" },
      { transform: t(to) },
    ],
    // Short hops are quick; a long way across takes a little longer, never more than ~450ms.
    { duration: Math.round(300 + Math.min(travel, 240) * 0.6) },
  );
}

/**
 * Keep a thumb under the selected item of a group. `selector` finds the selected item inside
 * `root`; `key` changes whenever the selection may have moved.
 */
export function useLiquidThumb(root: RefObject<HTMLElement | null>, thumb: RefObject<HTMLElement | null>, selector: string, key: unknown, axis: "x" | "y" = "x") {
  useLayoutEffect(() => {
    liquidSlide(thumb.current, root.current?.querySelector<HTMLElement>(selector), axis);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => liquidSlide(thumb.current, root.current?.querySelector<HTMLElement>(selector), axis, true));
    ro.observe(el);
    return () => ro.disconnect();
  }, [selector]); // eslint-disable-line react-hooks/exhaustive-deps
}
