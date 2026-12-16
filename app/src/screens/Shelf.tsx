// Screen 02: the shelf. Resume row, recent tests, classes, and search across titles and question text.
import { useQuery } from "@tanstack/react-query";
import { useDeferredValue, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { animate, EASE_OUT, viewTransition } from "../lib/motion";
import { Link } from "react-router-dom";
import { useAttempts, useClasses, useProfile, useSets, useTests, type ClassRow } from "../data/queries";
import { metaDate, pad2, plural } from "../lib/format";
import { supabase } from "../lib/supabase";
import { ShelfHeader } from "../ui/Header";
import { Icon } from "../ui/Icon";
import { Button, Chip, Chips, Disc, EmptyState, IconButton, ListCard, Placeholder, Row, Section, SectionLink } from "../ui/kit";
import { MiniPaper, TestCard } from "../ui/paper";
import { useAddTest } from "../ui/Shell";
import { EditClassSheet } from "./EditClass";

export function Shelf() {
  const profile = useProfile();
  const tests = useTests();
  const classes = useClasses();
  const [searching, setSearching] = useState(false);
  // The search pill in the header grows into the search screen's field, and shrinks back on Cancel.
  const openSearch = (on: boolean) => void viewTransition(on ? "search" : "search-back", () => flushSync(() => setSearching(on)));
  if (searching) return <Search onDone={() => openSearch(false)} />;
  // What is on the shelf, said plainly. Empty until both lists load, so the line never flickers.
  const nTests = tests.data?.length ?? 0;
  const nClasses = classes.data?.length ?? 0;
  const sub = !tests.data || !classes.data ? "" : nTests === 0 ? "Nothing filed yet" : `${plural(nTests, "test")} in ${plural(nClasses, "class", "classes")}`;
  return (
    <div>
      <ShelfHeader name={profile.data?.first_name ?? ""} sub={sub} classes={classes.data}>
        <button type="button" className="es-search es-search--on-header" onClick={() => openSearch(true)} style={{ width: "100%", border: 0, cursor: "text", textAlign: "left" }}>
          <Icon name="search" />
          <span className="es-search__text">
            <span style={{ font: "400 15px/20px var(--font-sans)" }}>Search your shelf</span>
            <span className="es-search__hint">Any class · Any year</span>
          </span>
          <span className="es-icon-btn" aria-hidden="true">
            <Icon name="sliders-horizontal" size={20} />
          </span>
        </button>
      </ShelfHeader>
      <div className="sp-6" />
      <ShelfBody />
    </div>
  );
}

function ShelfBody() {
  const tests = useTests();
  const classes = useClasses();
  const sets = useSets();
  const attempts = useAttempts();
  const add = useAddTest();
  const [editing, setEditing] = useState<ClassRow | "new" | null>(null);
  const [showAll, setShowAll] = useState(false);
  const rail = useRef<HTMLDivElement>(null);
  const ready = !!tests.data?.length;
  // Once a session, the recent tests are dealt onto the shelf from the right, like cards from a deck.
  useLayoutEffect(() => {
    if (!ready || !rail.current || sessionStorage.getItem("es-dealt") || document.documentElement.dataset.vt) return;
    sessionStorage.setItem("es-dealt", "1");
    rail.current.querySelectorAll<HTMLElement>(".es-test").forEach((card, i) => {
      if (i > 5) return;
      animate(card, [{ opacity: 0, transform: "translateX(56px) rotate(2.5deg)" }, { opacity: 1, transform: "none" }], {
        duration: 560,
        delay: 260 + i * 70 - i * i * 4,
        easing: EASE_OUT,
        fill: "backwards",
      });
    });
  }, [ready]);

  if (tests.isPending || classes.isPending) {
    return (
      <div className="stack-pad">
        <Placeholder h={72} />
        <div style={{ display: "flex", gap: "var(--space-4)", overflow: "hidden" }}>
          <Placeholder h={268} w={200} />
          <Placeholder h={268} w={200} />
        </div>
        <Placeholder h={200} />
      </div>
    );
  }
  if (tests.isError || classes.isError) {
    return (
      <div className="es-pad">
        <EmptyState icon="rotate-ccw" title="Your shelf didn't load" action={<Button sm onClick={() => { tests.refetch(); classes.refetch(); }}>Try again</Button>}>
          Check your connection. Nothing on your shelf was lost.
        </EmptyState>
      </div>
    );
  }

  const list = tests.data ?? [];
  const cls = classes.data ?? [];
  const byId = new Map(cls.map((c) => [c.id, c]));
  const inProgress = (attempts.data ?? []).find((a) => a.status === "in_progress");
  const resumeSet = inProgress && (sets.data ?? []).find((s) => s.id === inProgress.set_id);
  const resumeCls = resumeSet && byId.get(resumeSet.class_id ?? "");

  const byClass = (
    <>
      <Section title="By class" sub={cls.length === 0 ? "No classes yet" : `${plural(cls.length, "class", "classes")}${list.length === 0 ? ", no tests yet" : ""}`} />
      <ListCard>
        {cls.map((c) => (
          <Row key={c.id} label={c.name} lead={<Disc code={c.code} color={c.color} />} value={String(c.test_count)} to={`/class/${c.id}`} />
        ))}
        <Row label="Add a class" icon="plus" chev={false} onClick={() => setEditing("new")} />
      </ListCard>
    </>
  );

  return (
    <>
      {resumeSet && inProgress && (
        <>
          <Section title="Keep going" sub="Practice set in progress" />
          <ListCard>
            <Row
              label={resumeSet.title}
              lead={resumeCls ? <Disc code={resumeCls.code} color={resumeCls.color} /> : <Icon name="notebook-pen" />}
              value={<span className="es-mono">Q {pad2(inProgress.current_q)} / {resumeSet.length}</span>}
              to={`/take/${inProgress.id}`}
            />
          </ListCard>
          <div className="es-gap-section" />
        </>
      )}
      {list.length === 0 ? (
        <>
          <div className="es-pad">
            <EmptyState icon="file-text" title="Your shelf is empty" action={<Button sm onClick={() => add()}>Add a test</Button>}>
              Snap a photo of an old test or upload a PDF. You can practice on it as soon as it's read.
            </EmptyState>
          </div>
          <div className="es-gap-section" />
          {byClass}
        </>
      ) : (
        <div className="shelf-cols">
          <div>
            <Section title="Recent tests" sub="Latest first" link={list.length > 8 ? <SectionLink onClick={() => setShowAll(!showAll)}>{showAll ? "Show fewer" : "View all"}</SectionLink> : undefined} />
            <div className="es-rail" ref={rail}>
              {(showAll ? list : list.slice(0, 8)).map((t) => (
                <TestCard key={t.id} test={t} cls={byId.get(t.class_id ?? "")} />
              ))}
            </div>
            <div className="es-gap-section" />
          </div>
          <div>{byClass}</div>
        </div>
      )}
      {editing && <EditClassSheet existing={editing === "new" ? undefined : editing} classes={cls} onClose={() => setEditing(null)} />}
    </>
  );
}

function Search({ onDone }: { onDone: () => void }) {
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<string | null>(null);
  const deferred = useDeferredValue(q.trim());
  const classes = useClasses();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  const results = useQuery({
    queryKey: ["search", deferred, only],
    enabled: deferred.length >= 2,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("search_shelf", { q: deferred, ...(only ? { only_class: only } : {}) });
      if (error) throw error;
      return data;
    },
  });
  const byId = new Map((classes.data ?? []).map((c) => [c.id, c]));

  return (
    <div className="page--bare">
      <div className="hdr-pad" style={{ padding: "max(var(--space-4), env(safe-area-inset-top)) var(--space-5) 0", display: "flex", gap: "var(--space-3)", alignItems: "center" }}>
        <label className="es-search search-field" style={{ flex: 1, height: 52 }}>
          <Icon name="search" />
          <span className="es-search__text">
            <input
              ref={input}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search your shelf"
              aria-label="Search your shelf"
              onKeyDown={(e) => e.key === "Escape" && onDone()}
            />
          </span>
          {q && <IconButton icon="x" size={18} label="Clear search" onClick={() => { setQ(""); input.current?.focus(); }} />}
        </label>
        <button type="button" className="es-link" style={{ color: "var(--ink)" }} onClick={onDone}>
          Cancel
        </button>
      </div>
      <div className="sp-5" />
      <Chips label="Filter by class">
        <Chip pressed={!only} onClick={() => setOnly(null)}>All classes</Chip>
        {(classes.data ?? []).map((c) => (
          <Chip key={c.id} pressed={only === c.id} onClick={() => setOnly(only === c.id ? null : c.id)}>
            {c.name}
          </Chip>
        ))}
      </Chips>
      <div className="sp-5" />
      <div aria-live="polite">
        {deferred.length < 2 ? (
          <div className="es-pad">
            <p className="caption">Search titles and the words inside questions, like “limiting reagent” or “Gatsby”.</p>
          </div>
        ) : results.isPending ? (
          <div className="stack-pad"><Placeholder h={84} /><Placeholder h={84} /></div>
        ) : results.isError ? (
          <div className="es-pad"><p className="inline-error"><Icon name="circle-x" size={16} /> Search didn't work just now. Try again.</p></div>
        ) : results.data.length === 0 ? (
          <div className="es-pad">
            <p className="caption" style={{ fontSize: 14, lineHeight: "20px" }}>
              Nothing on your shelf mentions “{deferred}”. Try a shorter word, or check the spelling.
            </p>
          </div>
        ) : (
          <>
            <div className="es-pad">
              <p className="caption es-mono">
                {plural(results.data.length, "result")} · titles and questions
              </p>
            </div>
            <div className="sp-3" />
            <div className="es-pad">
              <div className="es-list__card">
                {results.data.map((r, i) => {
                  const c = byId.get(r.class_id);
                  return (
                    <Link key={`${r.test_id}-${r.question_number}-${i}`} className="result" to={`/test/${r.test_id}`} style={{ ["--i" as string]: Math.min(i, 8) }}>
                      <MiniPaper color={c?.color ?? "cobalt"} />
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span className="result__title" style={{ display: "block" }}>{r.title || "Untitled test"}</span>
                        <span className="result__snip" style={{ display: "block" }}>
                          {r.question_number ? `Q ${r.question_number} · ` : ""}
                          <Snippet html={r.snippet} />
                        </span>
                        <span className="result__where" style={{ display: "block" }}>
                          {[r.teacher, metaDate(r.taken_on)].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** ts_headline output: escape everything, then let only <mark> through. */
function Snippet({ html }: { html: string }) {
  const parts = html.split(/(<mark>|<\/mark>)/);
  let on = false;
  return (
    <>
      {parts.map((p, i) => {
        if (p === "<mark>") { on = true; return null; }
        if (p === "</mark>") { on = false; return null; }
        return on ? <mark key={i}>{p}</mark> : <span key={i}>{p}</span>;
      })}
    </>
  );
}
