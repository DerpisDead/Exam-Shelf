// Screen 05: one test. Pages, practice facts, topics, and "Make a practice test".
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { qk, useClasses, useLiveRow, useTest, useTestPages, type TestRow } from "../data/queries";
import { longDate, shortDate } from "../lib/format";
import { useUserId } from "../lib/auth";
import { supabase, type Tables } from "../lib/supabase";
import { versionLabel } from "../lib/version";
import { markFailed, readStoredTest, tagLocally } from "../reading/run";
import { Header } from "../ui/Header";
import { Icon } from "../ui/Icon";
import { Button, Chips, EmptyState, IconButton, Kv, Placeholder, Row } from "../ui/kit";
import { paperBack, TestPaper } from "../ui/paper";
import { Sheet } from "../ui/Sheet";
import { Dock } from "../ui/Shell";
import { useToast } from "../ui/Toast";

type Page = Tables<"test_pages">;

function useSignedUrls(pages: Page[] | undefined) {
  return useQuery({
    queryKey: ["signed", pages?.map((p) => p.storage_path).join(",")],
    enabled: !!pages?.length,
    staleTime: 8 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("test-pages").createSignedUrls(pages!.map((p) => p.storage_path), 600);
      if (error) throw error;
      return data.map((d) => d.signedUrl ?? "");
    },
  });
}

function sourceLine(t: TestRow) {
  const when = shortDate(t.created_at);
  if (t.source === "typed") return `Typed in ${when}.`;
  if (t.source === "pdf") return `Uploaded as a PDF ${when}.`;
  return `Scanned ${when}. Your marks and your teacher's are kept.`;
}

export function TestPage() {
  const { testId } = useParams();
  const test = useTest(testId);
  const pages = useTestPages(testId);
  const classes = useClasses();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const uid = useUserId();
  const [viewing, setViewing] = useState<number | null>(null);
  // This phone's own attempt: while it runs, a failure the server writes is not the last word,
  // and if it fails, its reason is shown (a student can't overwrite the server's read_error).
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const status = test.data?.status;
  const reading = status === "reading" || status === "uploading";
  useLiveRow("tests", testId, [qk.test(testId ?? ""), qk.tests], !reading);
  const urls = useSignedUrls(pages.data?.filter((p) => p.content_type.startsWith("image/")));
  // Tests read before the device found topics: find them from the saved questions, once per visit.
  const tagged = useRef<string | null>(null);
  const untagged = status === "ready" && !test.data?.topics.length && (test.data?.question_count ?? 0) > 0;
  useEffect(() => {
    if (!untagged || !testId || tagged.current === testId) return;
    tagged.current = testId;
    tagLocally(testId)
      .then((topics) => {
        if (topics.length) qc.invalidateQueries({ queryKey: qk.test(testId) });
      })
      .catch((e) => console.error("topics", e));
  }, [untagged, testId, qc]);

  if (test.isPending) {
    return (
      <div className="stack-pad" style={{ paddingTop: "var(--space-8)" }}>
        <Placeholder h={180} />
        <Placeholder h={180} />
      </div>
    );
  }
  if (test.isError || !test.data) {
    return (
      <div className="page--bare">
        <Header title="Test" />
        <div className="sp-6" />
        <div className="es-pad">
          <EmptyState icon="file-text" title="This test isn't on your shelf" action={<Button sm onClick={() => navigate("/")}>Back to shelf</Button>}>
            It may have been deleted.
          </EmptyState>
        </div>
      </div>
    );
  }

  const t = test.data;
  const cls = classes.data?.find((c) => c.id === t.class_id);
  const n = t.source === "typed" ? 0 : t.page_count || pages.data?.length || 0;
  const sub = [cls?.name, t.teacher || cls?.teacher, longDate(t.taken_on)].filter(Boolean).join(" · ");
  const firstPhoto = urls.data?.[0];

  async function retry() {
    setRetrying(true);
    setRetryError(null);
    await supabase.from("tests").update({ status: "reading" }).eq("id", t.id);
    qc.invalidateQueries({ queryKey: qk.test(t.id) });
    try {
      const out = await readStoredTest(t.id, uid);
      if (out.kind === "check") toast({ text: "Read the pages, but some questions may have run together." });
    } catch (e) {
      console.error("retry", e);
      setRetryError(e instanceof Error ? e.message : String(e));
      await markFailed(t.id);
    } finally {
      setRetrying(false);
      qc.invalidateQueries({ queryKey: qk.test(t.id) });
    }
  }

  async function remove() {
    const paths = (pages.data ?? []).map((p) => p.storage_path);
    if (paths.length) await supabase.storage.from("test-pages").remove(paths);
    const { error } = await supabase.from("tests").delete().eq("id", t.id);
    if (error) return toast({ text: "We couldn't delete the test. Try again." });
    await Promise.all([qc.invalidateQueries({ queryKey: qk.tests }), qc.invalidateQueries({ queryKey: qk.classes })]);
    toast({ text: `Deleted ${t.title || "the test"}` });
    navigate(-1);
  }

  return (
    <div className="page--dock">
      <Header title="Test" hero={t.title || "Untitled test"} sub={sub} onBack={() => paperBack(navigate, t.id)} right={{ icon: "ellipsis", label: "More", onClick: () => setMore(true) }} />
      <div className="sp-6" />
      <div className="two-col">
        <div className="es-pad">
          <div className="es-card pages">
            <button type="button" className="pages__art" onClick={() => setViewing(0)} aria-label="View pages" style={{ appearance: "none", border: 0, background: "none", padding: 0, cursor: "pointer" }}>
              {firstPhoto ? <img className="pages__photo" src={firstPhoto} alt="" /> : <TestPaper test={t} cls={cls} />}
            </button>
            <div className="stack gap-2">
              <div>
                <p className="card-h">{t.source === "typed" ? `${t.question_count ?? 0} typed questions` : t.source === "pdf" ? "PDF" : `${n} ${n === 1 ? "page" : "pages"}`}</p>
                {t.source !== "typed" && status === "ready" && <p className="card-sub">{t.question_count ? `${t.question_count} ${t.question_count === 1 ? "question" : "questions"} read` : "No questions read"}</p>}
                <p className="card-sub">{sourceLine(t)}</p>
              </div>
              <Button quiet sm style={{ alignSelf: "flex-start" }} onClick={() => setViewing(0)}>
                {t.source === "typed" ? "View questions" : "View pages"}
              </Button>
            </div>
          </div>
          {retrying && (
            <>
              <div className="sp-3" />
              <p className="inline-note" aria-live="polite">
                <Icon name="scan-line" size={16} /> Reading your pages on this device ({versionLabel}).
              </p>
            </>
          )}
          {status === "failed" && !retrying && (
            <>
              <div className="sp-3" />
              <p className="inline-error" role="alert">
                <Icon name="circle-x" size={16} />{" "}
                <span>
                  {retryError ? "We couldn't read these pages on this device." : t.read_error || "We couldn't read these pages."} ({versionLabel}){" "}
                  {retryError && <span className="caption" style={{ display: "block" }}>Reason: {retryError}</span>}
                </span>
                <button type="button" className="es-link link-inline" onClick={retry}>Try again</button>
              </p>
            </>
          )}
        </div>
        <div>
          <div className="sp-6 only-phone" />
          <div className="es-pad">
            <div className="es-list">
              <span className="es-list__label">Your practice</span>
              <div className="es-list__card">
                <Kv k="Best score" v={t.best_percent == null ? "—" : `${Math.round(t.best_percent)}%`} />
                <Kv k="Practice sets" v={t.set_count} />
                <Kv k="Last practiced" v={t.last_practiced ? shortDate(t.last_practiced) : "Not yet"} />
              </div>
            </div>
          </div>
          <div className="es-gap-section" />
          <div className="es-pad">
            <div className="es-list">
              <span className="es-list__label">Topics on this test</span>
              {reading ? (
                <p className="read-note"><Icon name="scan-line" size={16} /> Reading your pages. Topics appear in about a minute.</p>
              ) : t.topics.length ? (
                <Chips wrap label="Topics">
                  {t.topics.map((topic) => (
                    <button key={topic} type="button" className="es-chip" aria-pressed="false" onClick={() => navigate(`/practice/new?test=${t.id}&topic=${encodeURIComponent(topic)}`)}>
                      {topic}
                    </button>
                  ))}
                </Chips>
              ) : (
                <p className="caption">No topics found on this test yet</p>
              )}
              {!reading && t.topics.length > 0 && <p className="fine">Tap a topic to practice just that</p>}
            </div>
          </div>
        </div>
      </div>
      {reading && <p className="dock-note caption" id="make-why">Reading your pages. Topics appear in about a minute.</p>}
      <Dock>
        <Button
          aria-disabled={reading || undefined}
          aria-describedby={reading ? "make-why" : undefined}
          onClick={() => !reading && navigate(`/practice/new?test=${t.id}`)}
        >
          Make a practice test
        </Button>
      </Dock>
      {viewing != null && <Viewer test={t} pages={pages.data ?? []} start={viewing} onClose={() => setViewing(null)} />}
      {more && !confirmDelete && (
        <Sheet title="Test" onClose={() => setMore(false)}>
          <div className="sheet-list">
            {cls && <Row label={`Open ${cls.name}`} icon="library-big" to={`/class/${cls.id}`} />}
            <Row label="Delete test" icon="trash-2" danger chev={false} onClick={() => setConfirmDelete(true)} />
          </div>
        </Sheet>
      )}
      {confirmDelete && (
        <Sheet title="Delete this test?" onClose={() => { setConfirmDelete(false); setMore(false); }}>
          <p className="caption" style={{ fontSize: 15, lineHeight: "22px" }}>
            Its pages leave your shelf for good. Practice sets you already made from it stay in Practice.
          </p>
          <div style={{ display: "flex", gap: "var(--space-3)" }}>
            <Button quiet style={{ flex: 1 }} onClick={() => { setConfirmDelete(false); setMore(false); }}>Keep it</Button>
            <Button style={{ flex: 1, background: "var(--wrong)", borderColor: "var(--wrong)" }} onClick={remove}>Delete test</Button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- page viewer */

function Viewer({ test, pages, start, onClose }: { test: TestRow; pages: Page[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const [zoom, setZoom] = useState(false);
  const urls = useSignedUrls(pages.length ? pages : undefined);
  const ref = useRef<HTMLDivElement>(null);
  const total = test.source === "typed" ? 1 : pages.length;
  const page = pages[i];
  const isPdf = page?.content_type === "application/pdf";

  useEffect(() => {
    document.body.classList.add("is-locked");
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setI((x) => Math.min(total - 1, x + 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.classList.remove("is-locked");
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose, total]);

  const title = test.source === "typed" ? "Typed questions" : isPdf ? "PDF" : `Page ${i + 1} of ${total}`;
  return (
    <div className="viewer" ref={ref} role="dialog" aria-modal="true" aria-label={`${test.title}, pages`}>
      <div className="viewer__bar">
        <IconButton icon="x" label="Close pages" onClick={onClose} style={{ color: "var(--on-header)" }} />
        <p className="viewer__title" aria-live="polite">{title}</p>
        {!isPdf && test.source !== "typed" ? (
          <IconButton icon="zoom-in" label={zoom ? "Fit page" : "Zoom in"} aria-pressed={zoom} onClick={() => setZoom(!zoom)} style={{ color: "var(--on-header)" }} />
        ) : (
          <span />
        )}
      </div>
      <div className="viewer__page" data-zoom={zoom || undefined}>
        {test.source === "typed" ? (
          <p className="viewer__text">{test.body_text}</p>
        ) : !urls.data ? (
          <span className="es-spinner" aria-label="Loading page" />
        ) : isPdf ? (
          <iframe src={urls.data[i]} title={`${test.title} PDF`} />
        ) : (
          <img src={urls.data[i]} alt={`Page ${i + 1}${page?.ocr_text ? `: ${page.ocr_text.slice(0, 200)}` : ""}`} />
        )}
      </div>
      {total > 1 && (
        <>
          <div className="viewer__nav">
            <IconButton icon="arrow-left" label="Previous page" disabled={i === 0} onClick={() => setI(i - 1)} ghost={false} />
            <IconButton icon="arrow-right" label="Next page" disabled={i === total - 1} onClick={() => setI(i + 1)} ghost={false} />
          </div>
          <div className="viewer__strip">
            {pages.map((p, k) => (
              <button key={p.id} type="button" aria-label={`Page ${k + 1}`} aria-current={k === i} onClick={() => setI(k)}>
                {urls.data && !isPdf && <img src={urls.data[k]} alt="" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
