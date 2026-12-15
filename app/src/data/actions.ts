// Writes that more than one screen makes.
import { supabase } from "../lib/supabase";
import type { SetRow } from "./queries";

/** Start a new attempt on a set and return its id. The timer starts from the set's limit. */
export async function startAttempt(set: SetRow, ownerId: string): Promise<string> {
  const id = crypto.randomUUID();
  const { error } = await supabase.from("attempts").insert({
    id,
    set_id: set.id,
    owner_id: ownerId,
    time_left_seconds: set.time_limit_minutes ? set.time_limit_minutes * 60 : null,
  });
  if (error) throw new Error("We couldn't start the set. Try again.");
  return id;
}

// Sets the student asked to hear about ("Notify me when it's ready"). Kept for this browser tab.
const KEY = "exam-shelf-notify";
export function watchSet(id: string) {
  const s = new Set<string>(JSON.parse(sessionStorage.getItem(KEY) ?? "[]"));
  s.add(id);
  sessionStorage.setItem(KEY, JSON.stringify([...s]));
  window.dispatchEvent(new Event(KEY));
}
export function watchedSets(): string[] {
  return JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
}
export function unwatchSet(id: string) {
  sessionStorage.setItem(KEY, JSON.stringify(watchedSets().filter((x) => x !== id)));
}
export const WATCH_EVENT = KEY;
