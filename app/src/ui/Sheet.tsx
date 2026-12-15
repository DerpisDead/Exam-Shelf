import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { IconName } from "./Icon";
import { IconButton } from "./kit";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Bottom sheet on phones, centred dialog on laptops (screen 03 spec). Traps focus, closes on Escape
 * or a tap on the scrim, and returns focus to whatever opened it.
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
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const first = el?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeRef.current();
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
      <div className="scrim" onClick={onClose} />
      <div className={wide ? "sheet-wrap sheet-wrap--wide" : "sheet-wrap"}>
        <section className="es-sheet" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}>
          <div className="grabber" />
          <div className="es-sheet__bar">
            <IconButton icon={left.icon} label={left.label} onClick={left.onClick ?? onClose} />
            <h2 className="es-sheet__title" id={id}>
              {title}
            </h2>
            {right ? <IconButton icon={right.icon} label={right.label} onClick={right.onClick} /> : <span />}
          </div>
          {children}
        </section>
      </div>
    </>,
    document.body,
  );
}
