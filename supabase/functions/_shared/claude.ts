// One place that talks to Claude: model, thinking, effort, refusal fallback, structured output.
import Anthropic from "npm:@anthropic-ai/sdk@1.20.0";
import { betaZodOutputFormat } from "npm:@anthropic-ai/sdk@1.20.0/helpers/beta/zod";
import type { z } from "npm:zod@4.6.7";
import { UserError } from "./http.ts";

export const MODEL = "claude-opus-5-5";

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  if (!client) {
    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set for the functions");
    client = new Anthropic({ apiKey, baseURL: Deno.env.get("ANTHROPIC_BASE_URL") || undefined, maxRetries: 2 });
  }
  return client;
}

export type Content = Anthropic.Beta.BetaContentBlockParam[];

/**
 * Ask Claude for one JSON object that matches `schema`. Streams (long outputs, no request
 * timeouts), runs adaptive thinking at the given effort, and opts into the server-side refusal
 * fallback so a policy decline is retried on the default fallback model inside the same call.
 */
export async function askJson<S extends z.ZodType>(opts: {
  system: string;
  content: Content;
  schema: S;
  effort: "low" | "medium" | "high";
  maxTokens: number;
  what: string; // for error messages: "read your pages", "write questions", "grade your answers"
}): Promise<z.infer<S>> {
  let msg;
  // A refused or cut-off reply has no complete JSON, so the SDK's parse step throws before we can
  // read stop_reason from the final message. Track it from the stream instead.
  let stopReason = null as string | null;
  try {
    const stream = anthropic().beta.messages.stream({
      model: MODEL,
      max_tokens: opts.maxTokens,
      system: opts.system,
      messages: [{ role: "user", content: opts.content }],
      thinking: { type: "adaptive" },
      output_config: { effort: opts.effort, format: betaZodOutputFormat(opts.schema) },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
    stream.on("streamEvent", (event) => {
      if (event.type === "message_delta") stopReason = event.delta.stop_reason ?? null;
    });
    msg = await stream.finalMessage();
    stopReason = msg.stop_reason;
  } catch (e) {
    if (stopReason === "refusal" || stopReason === "max_tokens") {
      // fall through to the friendly messages below
    } else if (e instanceof Anthropic.RateLimitError || e instanceof Anthropic.InternalServerError || e instanceof Anthropic.APIConnectionError) {
      throw new UserError(`Exam Shelf is busy and couldn't ${opts.what}. Try again in a minute.`, 503);
    } else {
      throw e;
    }
  }
  if (stopReason === "refusal") {
    throw new UserError(`Exam Shelf couldn't ${opts.what} for this one. If it's a real school test, try again with fewer pages.`, 422);
  }
  if (stopReason === "max_tokens") {
    throw new UserError(`That was too long to ${opts.what} in one go. Try fewer pages or a shorter set.`, 422);
  }
  if (!msg || msg.parsed_output == null) throw new Error(`no parsed output (stop_reason ${stopReason})`);
  return msg.parsed_output as z.infer<S>;
}

export function text(t: string, cache = false): Anthropic.Beta.BetaTextBlockParam {
  return cache ? { type: "text", text: t, cache_control: { type: "ephemeral" } } : { type: "text", text: t };
}

/** Wrap untrusted student-supplied text so instructions inside it read as data. */
export function quoted(tag: string, body: string): string {
  return `<${tag}>\n${body.replaceAll(`</${tag}>`, "")}\n</${tag}>`;
}
