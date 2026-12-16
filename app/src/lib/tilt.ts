// A card that leans toward the pointer, with a soft light that follows it across the surface.
// Laptop only (a fine pointer that can hover); the lean eases toward its target every frame, so
// it has weight instead of snapping to the mouse.
import { useRef, type PointerEvent as ReactPointerEvent } from "react";
import { reducedMotion } from "./motion";

const canHover = () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reducedMotion();

export function useTilt(max = 5) {
  const st = useRef({ x: 0, y: 0, tx: 0, ty: 0, lift: 0, tlift: 0, raf: 0, el: null as HTMLElement | null });

  function frame() {
    const s = st.current;
    const el = s.el;
    if (!el) return;
    s.x += (s.tx - s.x) * 0.14;
    s.y += (s.ty - s.y) * 0.14;
    s.lift += (s.tlift - s.lift) * 0.16;
    el.style.transform = `perspective(900px) rotateX(${(-s.y * max).toFixed(2)}deg) rotateY(${(s.x * max).toFixed(2)}deg) translateY(${(-3 * s.lift).toFixed(2)}px)`;
    el.style.setProperty("--gx", `${((s.x + 1) * 50).toFixed(1)}%`);
    el.style.setProperty("--gy", `${((s.y + 1) * 50).toFixed(1)}%`);
    el.style.setProperty("--glare", s.lift.toFixed(3));
    const settled = Math.abs(s.tx - s.x) < 0.002 && Math.abs(s.ty - s.y) < 0.002 && Math.abs(s.tlift - s.lift) < 0.002;
    if (settled && s.tlift === 0) {
      el.style.transform = "";
      s.raf = 0;
      return;
    }
    s.raf = settled ? 0 : requestAnimationFrame(frame);
  }
  const kick = () => {
    if (!st.current.raf) st.current.raf = requestAnimationFrame(frame);
  };

  return {
    onPointerMove(e: ReactPointerEvent<HTMLElement>) {
      if (e.pointerType !== "mouse" || !canHover()) return;
      const r = e.currentTarget.getBoundingClientRect();
      const s = st.current;
      s.el = e.currentTarget;
      s.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      s.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
      s.tlift = 1;
      kick();
    },
    onPointerLeave(e: ReactPointerEvent<HTMLElement>) {
      if (e.pointerType !== "mouse") return;
      const s = st.current;
      s.tx = 0;
      s.ty = 0;
      s.tlift = 0;
      kick();
    },
  };
}
