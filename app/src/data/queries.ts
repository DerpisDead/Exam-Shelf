import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase, type Tables } from "../lib/supabase";

export type ClassRow = Tables<"classes"> & { test_count: number };
export type TestRow = Tables<"tests"> & {
  best_percent: number | null;
  set_count: number;
  last_practiced: string | null;
};
export type SetRow = Tables<"practice_sets">;
export type AttemptRow = Tables<"attempts">;
export type QuestionRow = Tables<"practice_questions">;
export type AnswerRow = Tables<"answers">;
export type KeyRow = Tables<"practice_keys">;

function must<R extends { data: unknown; error: { message: string } | null }>(res: R): NonNullable<R["data"]> {
  if (res.error) throw new Error(res.error.message);
  return res.data as NonNullable<R["data"]>;
}

export const qk = {
  profile: ["profile"] as const,
  classes: ["classes"] as const,
  tests: ["tests"] as const,
  test: (id: string) => ["tests", id] as const, // under "tests" so refreshing the list refreshes each test
  pages: (id: string) => ["pages", id] as const,
  testQuestions: (id: string) => ["test-questions", id] as const,
  sets: ["sets"] as const,
  set: (id: string) => ["sets", id] as const,
  attempts: ["attempts"] as const,
  attempt: (id: string) => ["attempts", id] as const,
  tallies: ["tallies"] as const,
};

export function useProfile() {
  return useQuery({
    queryKey: qk.profile,
    queryFn: async () => must(await supabase.from("profiles").select("*").single()),
  });
}

export function useClasses() {
  return useQuery({
    queryKey: qk.classes,
    queryFn: async (): Promise<ClassRow[]> => {
      const [classes, counts] = await Promise.all([
        supabase.from("classes").select("*").is("archived_at", null).order("position").order("created_at"),
        supabase.from("class_test_counts").select("*"),
      ]);
      const byId = new Map((must(counts) ?? []).map((c) => [c.class_id, Number(c.test_count ?? 0)]));
      return must(classes).map((c) => ({ ...c, test_count: byId.get(c.id) ?? 0 }));
    },
  });
}

/** Every saved test on the shelf, newest first, with practice stats. */
export function useTests() {
  return useQuery({
    queryKey: qk.tests,
    queryFn: async (): Promise<TestRow[]> => {
      const [tests, stats] = await Promise.all([
        supabase.from("tests").select("*").eq("saved", true).order("created_at", { ascending: false }),
        supabase.from("test_practice_stats").select("*"),
      ]);
      const byId = new Map((must(stats) ?? []).map((s) => [s.test_id, s]));
      return must(tests).map((t) => {
        const s = byId.get(t.id);
        return {
          ...t,
          best_percent: s?.best_percent ?? null,
          set_count: Number(s?.set_count ?? 0),
          last_practiced: s?.last_practiced ?? null,
        };
      });
    },
  });
}

export function useTest(id: string | undefined) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: qk.test(id ?? ""),
    enabled: !!id,
    // Opening from the shelf: show the row already in hand, so the page (and its paper) draws at once.
    placeholderData: () => qc.getQueryData<TestRow[]>(qk.tests)?.find((t) => t.id === id),
    queryFn: async (): Promise<TestRow> => {
      const [test, stats] = await Promise.all([
        supabase.from("tests").select("*").eq("id", id!).single(),
        supabase.from("test_practice_stats").select("*").eq("test_id", id!).maybeSingle(),
      ]);
      const t = must(test);
      const s = must(stats);
      return { ...t, best_percent: s?.best_percent ?? null, set_count: Number(s?.set_count ?? 0), last_practiced: s?.last_practiced ?? null };
    },
  });
}

export function useTestPages(testId: string | undefined) {
  return useQuery({
    queryKey: qk.pages(testId ?? ""),
    enabled: !!testId,
    queryFn: async () => must(await supabase.from("test_pages").select("*").eq("test_id", testId!).order("page_no")),
  });
}

export function useTestQuestions(testId: string | undefined) {
  return useQuery({
    queryKey: qk.testQuestions(testId ?? ""),
    enabled: !!testId,
    queryFn: async () => must(await supabase.from("test_questions").select("*").eq("test_id", testId!).order("number")),
  });
}

export function useSets() {
  return useQuery({
    queryKey: qk.sets,
    queryFn: async (): Promise<SetRow[]> =>
      must(await supabase.from("practice_sets").select("*").order("created_at", { ascending: false })),
  });
}

export function useSet(id: string | undefined) {
  return useQuery({
    queryKey: qk.set(id ?? ""),
    enabled: !!id,
    queryFn: async () => must(await supabase.from("practice_sets").select("*").eq("id", id!).single()),
  });
}

export function useAttempts() {
  return useQuery({
    queryKey: qk.attempts,
    queryFn: async (): Promise<AttemptRow[]> =>
      must(await supabase.from("attempts").select("*").order("started_at", { ascending: false })),
  });
}

export type AttemptBundle = {
  attempt: AttemptRow;
  set: SetRow;
  questions: QuestionRow[];
  answers: Map<string, AnswerRow>;
  keys: Map<string, KeyRow>;
};

/** An attempt with its set, questions, saved answers and (after submit) the key. */
export function useAttemptBundle(id: string | undefined, opts: { fresh?: boolean } = {}) {
  return useQuery({
    queryKey: qk.attempt(id ?? ""),
    enabled: !!id,
    // Taking a set must start from what the database holds, not a copy cached before answers saved.
    ...(opts.fresh ? { refetchOnMount: "always" as const, staleTime: 0 } : {}),
    queryFn: async (): Promise<AttemptBundle> => {
      const attempt = must(await supabase.from("attempts").select("*").eq("id", id!).single());
      const [set, questions, answers, keys] = await Promise.all([
        supabase.from("practice_sets").select("*").eq("id", attempt.set_id).single(),
        supabase.from("practice_questions").select("*").eq("set_id", attempt.set_id).order("number"),
        supabase.from("answers").select("*").eq("attempt_id", attempt.id),
        attempt.submitted_at
          ? supabase.from("practice_keys").select("*").eq("set_id", attempt.set_id)
          : Promise.resolve({ data: [] as KeyRow[], error: null }),
      ]);
      return {
        attempt,
        set: must(set),
        questions: must(questions),
        answers: new Map(must(answers).map((a) => [a.question_id, a])),
        keys: new Map((must(keys) as KeyRow[]).map((k) => [k.question_id, k])),
      };
    },
  });
}

export function useTallies() {
  return useQuery({
    queryKey: qk.tallies,
    queryFn: async () => must(await supabase.from("attempt_topic_tallies").select("*")),
  });
}

/**
 * Keep a query fresh while Claude works on a row: Realtime when it is available, plus a slow poll
 * as a fallback, until `done` says the work finished.
 */
export function useLiveRow(table: "tests" | "practice_sets" | "attempts", id: string | undefined, keys: readonly (readonly unknown[])[], done: boolean) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!id || done) return;
    const refresh = () => keys.forEach((k) => qc.invalidateQueries({ queryKey: k }));
    const channel = supabase
      .channel(`${table}:${id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table, filter: `id=eq.${id}` }, refresh)
      .subscribe();
    const timer = window.setInterval(refresh, 2500);
    return () => {
      window.clearInterval(timer);
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, id, done]);
}
