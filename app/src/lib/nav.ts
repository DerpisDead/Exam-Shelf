// Screen-to-screen motion. Every route change runs inside a view transition whose kind says how
// the screens relate: a tab swap slides sideways in tab order, a pushed screen slides in from the
// right over the one it came from, and going back slides it away again. CSS in app.css gives each
// kind its timing; reduced motion skips the transition and just swaps the screen.
import { useCallback, useEffect } from "react";
import { flushSync } from "react-dom";
import { useNavigate as useRouterNavigate, type NavigateOptions, type To } from "react-router-dom";
import { reducedMotion, until, viewTransition } from "./motion";

const TABS = ["/", "/practice", "/me"];

/** How two routes relate: "tab-fwd" / "tab-back" between tabs, "back" up the stack, "push" deeper. */
export function routeKind(from: string, to: string): "" | "tab-fwd" | "tab-back" | "back" | "push" {
  if (from === to) return "";
  const a = TABS.indexOf(from);
  const b = TABS.indexOf(to);
  if (a >= 0 && b >= 0) return b > a ? "tab-fwd" : "tab-back";
  if (b >= 0 || from.startsWith(`${to}/`)) return "back";
  return "push";
}

const frames = (n: number) => new Promise<void>((r) => setTimeout(r, 16 * n));

function pathOf(to: To): string {
  if (typeof to === "string") return new URL(to, window.location.href).pathname;
  return to.pathname ?? window.location.pathname;
}

/** react-router's useNavigate, with the screen transition for the kind of move. */
export function useNavigate() {
  const navigate = useRouterNavigate();
  return useCallback(
    (to: To | number, opts?: NavigateOptions) => {
      const from = window.location.pathname;
      if (typeof to === "number") {
        void viewTransition("back", async () => {
          navigate(to);
          await until(() => window.location.pathname !== from, 600);
          await frames(2);
        });
        return;
      }
      const kind = routeKind(from, pathOf(to));
      if (!kind) return void navigate(to, opts);
      void viewTransition(kind, () => {
        flushSync(() => navigate(to, opts));
        if (kind === "push" || kind.startsWith("tab")) window.scrollTo(0, 0);
      });
    },
    [navigate],
  );
}

/**
 * Plain links (rows, tabs, the rail) get the same transitions: a click on an in-app link is
 * caught before react-router's own handler and replayed inside a view transition. Links that
 * run their own transition (a test's paper opening) carry data-vt-own and are left alone.
 */
export function useLinkTransitions() {
  const navigate = useRouterNavigate();
  useEffect(() => {
    const doc = document as Document & { startViewTransition?: unknown };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!doc.startViewTransition || reducedMotion()) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target || a.hasAttribute("download") || a.closest("[data-vt-own]")) return;
      const url = new URL(a.href);
      if (url.origin !== window.location.origin) return;
      const kind = routeKind(window.location.pathname, url.pathname);
      if (!kind) return;
      e.preventDefault();
      void viewTransition(kind, () => {
        flushSync(() => navigate(url.pathname + url.search + url.hash));
        if (kind === "push" || kind.startsWith("tab")) window.scrollTo(0, 0);
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [navigate]);
}
