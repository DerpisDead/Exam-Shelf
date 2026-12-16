import { createContext, useCallback, useContext, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { useNavigate } from "../lib/nav";
import { EASE_OUT, reducedMotion } from "../lib/motion";

type ToastInput = { text: string; action?: { label: string; to?: string; onClick?: () => void } };
type ToastItem = ToastInput & { id: number; closing?: boolean };

const ToastContext = createContext<(t: ToastInput) => void>(() => {});
const EXIT_MS = 220;

/**
 * One toast at a time, in glass above the tab bar. A hairline along its foot runs down the time
 * it has left; the timer pauses while the tab is hidden, while a pointer rests on it, and while
 * it is being dragged. Flick it down or sideways to dismiss it.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [item, setItem] = useState<ToastItem | null>(null);
  const timer = useRef<Animation | null>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const el = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const dismiss = useCallback(() => {
    timer.current?.cancel();
    setItem((t) => (t && !t.closing ? { ...t, closing: true } : t));
  }, []);

  useEffect(() => {
    if (!item?.closing) return;
    const t = window.setTimeout(() => setItem((cur) => (cur?.id === item.id ? null : cur)), EXIT_MS);
    return () => window.clearTimeout(t);
  }, [item]);

  const show = useCallback((t: ToastInput) => setItem({ ...t, id: Date.now() }), []);

  // The countdown is the hairline's own animation: when it runs out, the toast goes.
  useEffect(() => {
    if (!item || item.closing || !bar.current) return;
    const ms = item.action ? 6000 : 4000;
    const a = bar.current.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: ms, easing: "linear", fill: "forwards" });
    a.onfinish = dismiss;
    timer.current = a;
    if (document.hidden) a.pause();
    return () => a.cancel();
  }, [item?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onVis = () => (document.hidden ? timer.current?.pause() : timer.current?.play());
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __toast?: typeof show }).__toast = show;
  }, [show]);

  // ---- drag to dismiss: a quick flick is enough, no matter how short ----
  const drag = useRef<{ id: number; x: number; y: number; t: number; dx: number; dy: number } | null>(null);
  function onDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (drag.current || (e.target as HTMLElement).closest("button")) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    timer.current?.pause();
    if (el.current) el.current.style.transition = "none";
  }
  function onMove(e: ReactPointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !el.current) return;
    d.dx = e.clientX - d.x;
    // Down follows the finger; up meets growing resistance.
    const raw = e.clientY - d.y;
    d.dy = raw > 0 ? raw : -Math.sqrt(-raw) * 2;
    el.current.style.transform = `translate(${d.dx}px, ${d.dy}px) rotate(${d.dx / 40}deg)`;
    el.current.style.opacity = String(Math.max(0.35, 1 - Math.hypot(d.dx, Math.max(0, d.dy)) / 260));
  }
  function onUp(e: ReactPointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !el.current) return;
    drag.current = null;
    const node = el.current;
    const dist = Math.hypot(d.dx, Math.max(0, d.dy));
    const velocity = dist / Math.max(1, performance.now() - d.t);
    node.style.transition = "";
    if (dist > 64 || velocity > 0.11) {
      const k = 320 / Math.max(1, dist);
      const fly = node.animate(
        [{ transform: node.style.transform, opacity: node.style.opacity }, { transform: `translate(${d.dx * k}px, ${Math.max(0, d.dy) * k}px) rotate(${(d.dx * k) / 40}deg)`, opacity: 0 }],
        { duration: 200, easing: EASE_OUT, fill: "forwards" },
      );
      fly.onfinish = () => setItem(null);
      timer.current?.cancel();
    } else {
      node.style.transform = "";
      node.style.opacity = "";
      timer.current?.play();
    }
  }

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {item && (
          <div
            className="toast"
            key={item.id}
            ref={el}
            data-state={item.closing ? "closed" : "open"}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onPointerEnter={(e) => e.pointerType === "mouse" && timer.current?.pause()}
            onPointerLeave={(e) => e.pointerType === "mouse" && !drag.current && timer.current?.play()}
          >
            <span>{item.text}</span>
            {item.action && (
              <button
                type="button"
                className="es-link"
                onClick={() => {
                  dismiss();
                  if (item.action?.to) navigate(item.action.to);
                  item.action?.onClick?.();
                }}
              >
                {item.action.label}
              </button>
            )}
            <span className="toast__time" ref={bar} aria-hidden="true" style={reducedMotion() ? { opacity: 0 } : undefined} />
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
