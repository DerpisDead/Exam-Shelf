// Screen 04: one class, its tests grouped by month, and "Practice this class".
import { useState } from "react";
import { useParams } from "react-router-dom";
import { useNavigate } from "../lib/nav";
import { useClasses, useTests, type TestRow } from "../data/queries";
import { monthLabel, plural } from "../lib/format";
import { Header } from "../ui/Header";
import { Icon } from "../ui/Icon";
import { Button, Chip, Chips, Disc, EmptyState, Placeholder } from "../ui/kit";
import { TestRowLink } from "../ui/paper";
import { Dock, useAddTest } from "../ui/Shell";
import { EditClassSheet } from "./EditClass";

type Filter = "all" | "test" | "quiz" | "fresh";

export function ClassPage() {
  const { classId } = useParams();
  const classes = useClasses();
  const tests = useTests();
  const navigate = useNavigate();
  const add = useAddTest();
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState(false);

  const cls = classes.data?.find((c) => c.id === classId);
  if (classes.isPending || tests.isPending) {
    return (
      <div className="stack-pad" style={{ paddingTop: "var(--space-8)" }}>
        <Placeholder h={160} />
        <Placeholder h={240} />
      </div>
    );
  }
  if (!cls) {
    return (
      <div className="page--bare">
        <Header title="Class" />
        <div className="sp-6" />
        <div className="es-pad">
          <EmptyState icon="library-big" title="This class isn't on your shelf" action={<Button sm onClick={() => navigate("/")}>Back to shelf</Button>}>
            It may have been archived. Its tests are still searchable from the shelf.
          </EmptyState>
        </div>
      </div>
    );
  }

  const all = (tests.data ?? []).filter((t) => t.class_id === cls.id);
  const shown = all.filter((t) => (filter === "all" ? true : filter === "fresh" ? t.set_count === 0 : t.kind === filter));
  const groups = new Map<string, TestRow[]>();
  for (const t of [...shown].sort((a, b) => (b.taken_on ?? b.created_at).localeCompare(a.taken_on ?? a.created_at))) {
    const m = monthLabel(t.taken_on ?? t.created_at);
    groups.set(m, [...(groups.get(m) ?? []), t]);
  }
  const meta = [cls.teacher, cls.period && `${cls.period} period`, plural(all.length, "test")].filter(Boolean).join(" · ");

  return (
    <div className="page--dock">
      <Header
        title={cls.name}
        right={{ icon: "settings", label: "Edit class", onClick: () => setEditing(true) }}
        extra={
          <p className="hdr-meta">
            <Disc code={cls.code} color={cls.color} size="sm" />
            <span>{meta}</span>
          </p>
        }
      />
      <div className="sp-5" />
      {all.length > 0 && (
        <>
          <Chips label="Filter tests">
            <Chip pressed={filter === "all"} onClick={() => setFilter("all")}>All</Chip>
            <Chip pressed={filter === "test"} onClick={() => setFilter("test")}>Tests</Chip>
            <Chip pressed={filter === "quiz"} onClick={() => setFilter("quiz")}>Quizzes</Chip>
            <Chip pressed={filter === "fresh"} onClick={() => setFilter("fresh")}>Not practiced</Chip>
          </Chips>
          <div className="sp-5" />
        </>
      )}
      {all.length === 0 ? (
        <div className="es-pad">
          <EmptyState icon="file-text" title={`No tests in ${cls.name} yet`} action={<Button sm onClick={() => add({ classId: cls.id })}>Add a test</Button>}>
            Add the next one you get back, and it lands here with {cls.teacher || "your teacher"}'s name on it.
          </EmptyState>
        </div>
      ) : shown.length === 0 ? (
        <div className="es-pad">
          <p className="caption" style={{ fontSize: 14, lineHeight: "20px" }}>
            {filter === "fresh" ? "You've practiced every test in this class." : filter === "quiz" ? "No quizzes here yet." : "No tests here yet, only quizzes."}
          </p>
        </div>
      ) : (
        <div className="stack gap-5">
          {[...groups].map(([month, rows]) => (
            <div className="es-pad" key={month}>
              <div className="es-list">
                <span className="es-list__label">{month}</span>
                <div className="es-list__card">
                  {rows.map((t) => (
                    <TestRowLink key={t.id} test={t} cls={cls} />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <Dock>
        <Button disabled={all.length === 0} onClick={() => navigate(`/practice/new?class=${cls.id}`)}>
          Practice this class
        </Button>
        <button type="button" className="es-btn es-btn--quiet" aria-label={`Add a test to ${cls.name}`} onClick={() => add({ classId: cls.id })}>
          <Icon name="plus" size={20} />
        </button>
      </Dock>
      {editing && <EditClassSheet existing={cls} classes={classes.data ?? []} onClose={() => setEditing(false)} onArchived={() => navigate("/", { replace: true })} />}
    </div>
  );
}
