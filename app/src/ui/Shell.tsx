import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { unwatchSet, watchedSets, WATCH_EVENT } from "../data/actions";
import { useSets } from "../data/queries";
import { useToast } from "./Toast";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { AddTestFlow } from "../screens/AddTest";
import { Icon, type IconName } from "./Icon";
import { liquidSlide } from "../lib/liquid";

type AddOptions = { classId?: string };
const AddTestContext = createContext<(o?: AddOptions) => void>(() => {});
export const useAddTest = () => useContext(AddTestContext);

// Phase 1 tabs. Friends (screen 11) joins in phase 2 with study groups and sharing.
const TABS: { to: string; icon: IconName; label: string }[] = [
  { to: "/", icon: "library-big", label: "Shelf" },
  { to: "/practice", icon: "notebook-pen", label: "Practice" },
  { to: "/me", icon: "user", label: "Me" },
];

function TabBar({ add }: { add?: () => void }) {
  const nav = useRef<HTMLElement>(null);
  const blob = useRef<HTMLSpanElement>(null);
  const { pathname } = useLocation();
  // The ink drop under the current tab. Moving tabs, it stretches toward the new one like a bead
  // of liquid, then settles round under it.
  useLayoutEffect(() => {
    const active = nav.current?.querySelector<HTMLElement>('.es-tab[aria-current="page"]');
    liquidSlide(blob.current, active, "x");
  }, [pathname]);
  return (
    <div className="es-tabbar-dock app-tabbar">
      <nav className="es-tabbar glass" aria-label="Main" ref={nav}>
        <span className="es-tabbar__blob" ref={blob} aria-hidden="true" />
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.to === "/"} className="es-tab">
            <Icon name={t.icon} />
            <span className="es-sr">{t.label}</span>
          </NavLink>
        ))}
      </nav>
      {add && (
        <button type="button" className="add-disc" aria-label="Add a test" onClick={add}>
          <Icon name="plus" size={26} />
        </button>
      )}
    </div>
  );
}

function Rail({ add }: { add: () => void }) {
  const nav = useRef<HTMLElement>(null);
  const blob = useRef<HTMLSpanElement>(null);
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const active = nav.current?.querySelector<HTMLElement>(".rail__item.active");
    liquidSlide(blob.current, active, "y");
  }, [pathname]);
  return (
    <aside className="rail" aria-label="Main">
      <p className="rail__brand">Exam Shelf</p>
      <button type="button" className="es-btn es-btn--block rail__add" onClick={add}>
        <Icon name="plus" size={18} /> Add a test
      </button>
      <nav className="rail__nav" ref={nav}>
        <span className="rail__blob" ref={blob} aria-hidden="true" />
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.to === "/"} className="rail__item">
            <Icon name={t.icon} size={20} />
            <span>{t.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

/** "Notify me when it's ready": while a watched set is being written, poll and toast once it's done. */
function ReadyWatcher() {
  const [watched, setWatched] = useState(watchedSets);
  useEffect(() => {
    const on = () => setWatched(watchedSets());
    window.addEventListener(WATCH_EVENT, on);
    return () => window.removeEventListener(WATCH_EVENT, on);
  }, []);
  const sets = useSets();
  const toast = useToast();
  const pending = watched.length > 0;
  useEffect(() => {
    if (!pending) return;
    const t = window.setInterval(() => sets.refetch(), 4000);
    return () => window.clearInterval(t);
  }, [pending]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    for (const id of watched) {
      const s = sets.data?.find((x) => x.id === id);
      if (!s || (s.status !== "ready" && s.status !== "failed")) continue;
      unwatchSet(id);
      setWatched(watchedSets());
      toast(
        s.status === "ready"
          ? { text: `${s.title} is ready`, action: { label: "Open", to: `/practice/writing/${s.id}` } }
          : { text: "A practice set didn't finish", action: { label: "See why", to: `/practice/writing/${s.id}` } },
      );
    }
  }, [sets.data, watched, toast]);
  return null;
}

/** Signed-in frame. Top-level tabs show the floating tab bar; pushed screens hide it (they have docks). */
export function Shell() {
  const [adding, setAdding] = useState<AddOptions | null>(null);
  const open = useCallback((o?: AddOptions) => setAdding(o ?? {}), []);
  const { pathname } = useLocation();
  const topLevel = pathname === "/" || pathname === "/practice" || pathname === "/me";
  return (
    <AddTestContext.Provider value={open}>
      <div className="app-shell">
        <Rail add={() => open()} />
        <main className="app-main" data-top={topLevel || undefined}>
          <Outlet />
        </main>
        {topLevel && <TabBar add={pathname === "/" ? () => open() : undefined} />}
      </div>
      <ReadyWatcher />
      {adding && <AddTestFlow classId={adding.classId} onClose={() => setAdding(null)} />}
    </AddTestContext.Provider>
  );
}

/** Bottom action dock on pushed screens (screens.css .dock), fixed to the viewport. */
export function Dock({ children, col }: { children: ReactNode; col?: boolean }) {
  return <div className={col ? "dock dock--col" : "dock"}>{children}</div>;
}
