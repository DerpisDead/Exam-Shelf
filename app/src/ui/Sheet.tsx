import { useCallback, useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { reducedMotion } from "../lib/motion";
import { createPortal } from "react-dom";
import type { IconName } from "./Icon";
import { IconButton } from "./kit";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Bottom sheet on phones, centred dialog on laptops (screen 03 spec). Traps focus, closes on Escape
 * or a tap on the scrim, and returns focus to whatever opened it. On a phone it can be dragged down
 * by its top edge to close: a quick flick is enough, and dragging up meets growing resistance.
 */
export function Sheet({
  title,
  onClose,
  children,
  left = { icon: "x", label: "Close" },
  right,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  left?: { icon: IconName; label: string; onClick?: () => void };
  right?: { icon: IconName; label: string; onClick: () => void };
  wide?: boolean;
}) {
  const id = useId();
  const ref = useRef<HTMLElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Closing from inside the sheet (X, Escape, scrim, drag) plays the exit before unmounting.
  const close = useCallback(() => {
    if (reducedMotion()) return closeRef.current();
    setClosing(true);
    window.setTimeout(() => {
      closeRef.current();
      setClosing(false); // a sheet that refuses to close (time is up) slides back
    }, 240);
  }, []);
  const closeLatest = useRef(close);
  closeLatest.current = close;

  const drag = useRef<{ id: number; y: number; t: number; d: number; h: number } | null>(null);
  function onDown(e: ReactPointerEvent<HTMLElement>) {
    if (drag.current || closing || !window.matchMedia("(max-width: 767px)").matches) return;
    if ((e.target as HTMLElement).closest("button, a, input, textarea, select")) return;
    const el = ref.current;
    if (!el) return;
    drag.current = { id: e.pointerId, y: e.clientY, t: performance.now(), d: 0, h: el.offsetHeight };
    e.currentTarget.setPointerCapture(e.pointerId);
    el.style.transition = "none";
  }
  function onMove(e: ReactPointerEvent<HTMLElement>) {
    const d = drag.current;
    const el = ref.current;
    if (!d || d.id !== e.pointerId || !el) return;
    const raw = e.clientY - d.y;
    d.d = raw >= 0 ? raw : -Math.sqrt(-raw) * 2.5;
    el.style.transform = `translateY(${d.d}px)`;
    if (scrim.current) scrim.current.style.opacity = String(1 - Math.max(0, d.d) / d.h);
  }
  function onUp(e: ReactPointerEvent<HTMLElement>) {
    const d = drag.current;
    const el = ref.current;
    if (!d || d.id !== e.pointerId || !el) return;
    drag.current = null;
    const velocity = d.d / Math.max(1, performance.now() - d.t);
    el.style.transition = "";
    if (d.d > d.h * 0.3 || velocity > 0.11) {
      el.style.transform = "";
      if (scrim.current) scrim.current.style.opacity = "";
      close();
    } else {
      el.style.transform = "";
      if (scrim.current) scrim.current.style.opacity = "";
    }
  }

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const first = el?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeLatest.current();
      }
      if (e.key === "Tab" && el) {
        const items = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (items.length === 0) return;
        const a = items[0];
        const b = items[items.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          b.focus();
        } else if (!e.shiftKey && document.activeElement === b) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.classList.add("is-locked");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("is-locked");
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <>
      <div className="scrim" onClick={close} ref={scrim} data-state={closing ? "closed" : "open"} />
      <div className={wide ? "sheet-wrap sheet-wrap--wide" : "sheet-wrap"}>
        <section className="es-sheet" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref} data-state={closing ? "closed" : "open"}>
          <div className="sheet-handle" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <div className="grabber" />
          <div className="es-sheet__bar">
            <IconButton icon={left.icon} label={left.label} onClick={left.onClick ?? close} />
            <h2 className="es-sheet__title" id={id}>
              {title}
            </h2>
            {right ? <IconButton icon={right.icon} label={right.label} onClick={right.onClick} /> : <span />}
          </div>
          </div>
          {children}
        </section>
      </div>
    </>,
    document.body,
  );
}
