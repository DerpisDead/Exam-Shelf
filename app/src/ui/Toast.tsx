import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";

type ToastInput = { text: string; action?: { label: string; to?: string; onClick?: () => void } };
type ToastItem = ToastInput & { id: number };

const ToastContext = createContext<(t: ToastInput) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [item, setItem] = useState<ToastItem | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const remaining = useRef(4500);
  const started = useRef(0);
  const navigate = useNavigate();

  const dismiss = useCallback(() => setItem(null), []);

  const start = useCallback(() => {
    window.clearTimeout(timer.current);
    started.current = Date.now();
    timer.current = window.setTimeout(dismiss, remaining.current);
  }, [dismiss]);

  const show = useCallback(
    (t: ToastInput) => {
      setItem({ ...t, id: Date.now() });
      remaining.current = t.action ? 6000 : 4000;
      start();
    },
    [start],
  );

  // Pause the timer while the tab is hidden, so a toast is never missed.
  useEffect(() => {
    const onVis = () => {
      if (!item) return;
      if (document.hidden) {
        window.clearTimeout(timer.current);
        remaining.current -= Date.now() - started.current;
      } else start();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [item, start]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {item && (
          <div className="toast" key={item.id}>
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
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
