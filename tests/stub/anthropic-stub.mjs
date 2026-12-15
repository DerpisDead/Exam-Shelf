// A stand-in for the Claude API, for local tests only. It answers POST /v1/messages with a
// streamed, schema-valid JSON reply chosen by the requested output schema, so the Edge Functions
// can be exercised without an API key. Every request is appended to the log for assertions.
// All content it returns is synthetic test data.
import { appendFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";

const PORT = Number(process.env.STUB_PORT ?? 8787);
const LOG = process.env.STUB_LOG ?? "stub-requests.jsonl";
writeFileSync(LOG, "");

function texts(body) {
  const out = [];
  for (const m of body.messages ?? []) for (const c of Array.isArray(m.content) ? m.content : [{ type: "text", text: m.content }]) if (c.type === "text") out.push(c.text);
  return out.join("\n");
}

function reply(body) {
  const props = Object.keys(body.output_config?.format?.schema?.properties ?? {});
  const t = texts(body);
  if (props.includes("pages")) {
    const images = (body.messages[0].content ?? []).filter((c) => c.type === "image" || c.type === "document").length || 1;
    return {
      title: "Unit 5 quiz: Gases",
      taken_on: "2026-11-20",
      kind: "quiz",
      course: "AP Chemistry",
      teacher: "Mr. Okafor",
      pages: Array.from({ length: images }, (_, i) => ({ page_no: i + 1, text: `Synthetic page ${i + 1}. 1. A gas at 2.0 atm occupies 4.0 L. What volume at 1.0 atm?`, unreadable: false })),
      questions: [
        { number: 1, page_no: 1, type: "mc", stem: "A gas at 2.0 atm occupies 4.0 L. What volume does it occupy at 1.0 atm?", options: ["2.0 L", "4.0 L", "8.0 L", "16 L"], points: 1, topic: "Boyle's law" },
        { number: 2, page_no: 1, type: "mc", stem: "Which gas law relates volume and temperature at constant pressure?", options: ["Boyle's", "Charles's", "Dalton's", "Graham's"], points: 1, topic: "Charles's law" },
        { number: 3, page_no: 1, type: "short", stem: "How many moles of gas fill 22.4 L at STP? Show your work.", options: [], points: 2, topic: "Ideal gas law" },
      ],
      format: { mc: 2, short: 1, points_total: 4, style: "Short stems with numbers in SI units; short answers ask for work." },
      topics: ["Boyle's law", "Charles's law", "Ideal gas law"],
    };
  }
  if (props.includes("fixes")) return { fixes: [] };
  if (props.includes("grades")) {
    const grades = [...t.matchAll(/Question (\d+) \(worth ([\d.]+)\)/g)].map((m) => ({ number: Number(m[1]), points_awarded: Number(m[2]) / 2, feedback: "Setup right, final value missing." }));
    return { grades };
  }
  if (props.includes("upheld")) {
    const worth = Number(/worth ([\d.]+)/.exec(t)?.[1] ?? 1);
    return { upheld: true, points_awarded: worth, feedback: "Your answer is equivalent to the key, so it earns full credit." };
  }
  if (props.includes("questions")) {
    const m = /Write questions (\d+) to (\d+)/.exec(t);
    const from = Number(m?.[1] ?? 1);
    const to = Number(m?.[2] ?? from);
    const mc = Number(/(\d+) multiple choice/.exec(t.split("Write questions")[1] ?? "")?.[1] ?? to - from + 1);
    const questions = [];
    for (let n = from; n <= to; n++) {
      const isMc = n - from < mc;
      questions.push({
        type: isMc ? "mc" : "short",
        stem: isMc ? `Synthetic question ${n}: a gas at ${n + 1}.0 atm occupies 3.0 L. What volume at 1.0 atm?` : `Synthetic question ${n}: find the moles in ${(n * 11.2).toFixed(1)} L of gas at STP.`,
        options: isMc ? [`${(n + 1) * 1.5} L`, `${(n + 1) * 3} L`, `${(n + 1) * 6} L`, "1.0 L"] : [],
        answer: isMc ? "B" : `${(n / 2).toFixed(2)} mol`,
        explanation: "Synthetic explanation: P₁V₁ = P₂V₂, so V₂ = P₁V₁ / P₂.",
        rubric: isMc ? "" : "1 point for 22.4 L/mol, 1 point for the answer.",
        points: isMc ? 1 : 2,
        topic: isMc ? "Boyle's law" : "Ideal gas law",
        source_test: 1,
        source_number: 1,
      });
    }
    return { questions };
  }
  return { note: "unknown schema" };
}

function sse(res, events) {
  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", "request-id": "req_stub" });
  for (const [event, data] of events) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  res.end();
}

createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    if (req.method !== "POST" || !req.url.startsWith("/v1/messages")) {
      res.writeHead(404).end();
      return;
    }
    const body = JSON.parse(raw);
    appendFileSync(LOG, JSON.stringify({ url: req.url, beta: req.headers["anthropic-beta"], model: body.model, thinking: body.thinking, effort: body.output_config?.effort, fallbacks: body.fallbacks, stream: body.stream, schema: Object.keys(body.output_config?.format?.schema?.properties ?? {}) }) + "\n");
    // A test can ask for a policy decline by including this marker in its content.
    const refuse = texts(body).includes("STUB_REFUSE");
    const json = refuse ? "" : JSON.stringify(reply(body));
    const id = `msg_stub_${Date.now()}`;
    const events = [
      ["message_start", { type: "message_start", message: { id, type: "message", role: "assistant", model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 100, output_tokens: 1 } } }],
      ["content_block_start", { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }],
    ];
    for (let i = 0; i < json.length; i += 400) events.push(["content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: json.slice(i, i + 400) } }]);
    events.push(["content_block_stop", { type: "content_block_stop", index: 0 }]);
    events.push(["message_delta", { type: "message_delta", delta: { stop_reason: refuse ? "refusal" : "end_turn", stop_sequence: null }, usage: { output_tokens: 200 } }]);
    events.push(["message_stop", { type: "message_stop" }]);
    sse(res, events);
  });
}).listen(PORT, "0.0.0.0", () => console.log(`anthropic stub on :${PORT}`));
