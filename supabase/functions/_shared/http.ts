// Request plumbing shared by the functions: CORS, JSON replies, and the two database clients.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}

/** A sentence a student can act on; the app shows `error` as-is. */
export class UserError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export function fail(e: unknown): Response {
  if (e instanceof UserError) return json({ error: e.message }, e.status);
  console.error(e);
  return json({ error: "Something went wrong on our side. Try again in a minute." }, 500);
}

const url = () => Deno.env.get("SUPABASE_URL")!;

/** Runs as the signed-in student: row-level security decides what it can see. */
export function userClient(req: Request): SupabaseClient {
  const auth = req.headers.get("Authorization");
  if (!auth) throw new UserError("Sign in again to continue.", 401);
  return createClient(url(), Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
}

/** Service role: only for the columns students may not write (keys, grades, Claude's reading). */
export function adminClient(): SupabaseClient {
  return createClient(url(), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
}

export async function currentUserId(db: SupabaseClient): Promise<string> {
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) throw new UserError("Sign in again to continue.", 401);
  return data.user.id;
}

/** Keep working after the reply is sent (Supabase Edge Runtime), or just await it elsewhere. */
export function background(p: Promise<unknown>) {
  const rt = (globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime;
  const guarded = p.catch((e) => console.error("background job failed", e));
  if (rt) rt.waitUntil(guarded);
}
