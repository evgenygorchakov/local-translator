import assert from "node:assert/strict";
import test from "node:test";
import { baseRequest } from "../src/lib/prompt.js";
import { chatWithRetry } from "../src/lib/translate.js";

// Фоновые модули работают с портами расширения. Сетевой обмен идёт через
// настоящий разбор SSE в llama.js, ответы задаём отдельно для каждого теста.
let connect;
const ignored = { addListener() {} };
globalThis.chrome = {
  runtime: {
    onInstalled: ignored, onMessage: ignored,
    onConnect: { addListener(fn) { connect = fn; } },
  },
  storage: {
    local: { get: async () => ({ llamaUrl: "http://localhost", model: "test", summaryReasoning: "high" }) },
    session: { get: async () => ({}), set: async () => {} },
  },
};
await import("../src/summary/background.js");

function stream(content, finish_reason = "stop") {
  const delta = { content, ...(finish_reason === "length" ? { reasoning_content: "..." } : {}) };
  const event = { choices: [{ delta, finish_reason }] };
  return new Response(`data: ${JSON.stringify(event)}\n\ndata: [DONE]\n\n`);
}

function server(t, ...responses) {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    if (url.includes("/props?")) return Response.json({ default_generation_settings: { n_ctx: 2048 } });
    calls.push(JSON.parse(opts.body));
    return responses.shift() ?? new Response("Unexpected request", { status: 400 });
  });
  return calls;
}

const ctx = { baseUrl: "http://localhost", model: "test", signal: new AbortController().signal };
const high = { ...baseRequest({ ...ctx, reasoningEffort: "high" }), max_tokens: 512 };

test("a known unsupported level is omitted without disabling thinking", async (t) => {
  const calls = server(t, stream("answer"));
  const body = baseRequest({ ...ctx, reasoningEffort: "high", templateCaps: { reasoning_effort_levels: ["low"] } });
  await chatWithRetry({ ...body, max_tokens: 256 }, ctx);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].reasoning_effort, undefined);
  assert.equal(calls[0].chat_template_kwargs.enable_thinking, true);
  assert.equal(calls[0].reasoning_budget_tokens, 128);
});

test("old templates can reject an effort, then use their default with the same budget", async (t) => {
  const calls = server(t, new Response("Unexpected reasoning effort high", { status: 500 }), stream("answer"));
  let attempts = 0;
  const result = await chatWithRetry(high, { ...ctx, beforeRequest() { attempts++; } });
  assert.equal(result.content, "answer");
  assert.equal(attempts, 2);
  assert.equal(calls[0].reasoning_budget_tokens, 256);
  assert.equal(calls[0].chat_template_kwargs.enable_thinking, true);
  const { reasoning_effort, ...fallback } = calls[0];
  assert.equal(reasoning_effort, "high");
  assert.deepEqual(calls[1], fallback);
});

test("retry only once on an explicit effort rejection", async (t) => {
  const reject = () => new Response('reasoning_effort "high" is not supported by the chat template', { status: 400 });
  const calls = server(t, reject(), reject());
  await assert.rejects(chatWithRetry(high, ctx), /not supported/);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].reasoning_effort, undefined);
});

test("unrelated HTTP failures never downgrade reasoning", async (t) => {
  const calls = server(t, new Response("Invalid schema", { status: 400 }));
  await assert.rejects(chatWithRetry(high, ctx), /Invalid schema/);
  assert.equal(calls.length, 1);
});

test("Off stays off even when the template rejects none", async (t) => {
  const calls = server(t, new Response("Unexpected reasoning effort none", { status: 400 }));
  await assert.rejects(chatWithRetry(baseRequest(ctx), ctx), /Unexpected reasoning effort/);
  assert.equal(calls.length, 1);
});

test("Off and requests without max_tokens get no reasoning budget", async (t) => {
  const calls = server(t, stream("answer"), stream("answer"));
  await chatWithRetry({ ...baseRequest(ctx), max_tokens: 512 }, ctx);
  await chatWithRetry(baseRequest({ ...ctx, reasoningEffort: "xhigh" }), ctx);
  assert.equal(calls[0].reasoning_effort, "none");
  assert.equal(calls[0].chat_template_kwargs.enable_thinking, false);
  assert.equal(calls[1].reasoning_effort, "xhigh");
  for (const body of calls) assert.equal(body.reasoning_budget_tokens, undefined);
});

function summarize(text, length) {
  return new Promise((resolve) => {
    let receive, close;
    connect({
      name: "summary",
      onMessage: { addListener(fn) { receive = fn; } },
      onDisconnect: { addListener(fn) { close = fn; } },
      postMessage(msg) {
        if (msg.type !== "result" && msg.type !== "error") return;
        close();
        resolve(msg);
      },
    });
    receive({ type: "summarize", text, length });
  });
}

test("retry an interrupted part and keep the completed part across summary lengths", async (t) => {
  const text = "article ".repeat(500);
  const calls = server(t, stream("first"), stream("", "length"), stream("second"), stream("summary"));
  const failed = await summarize(text, "short");
  assert.equal(failed.type, "error");
  assert.match(failed.message, /length limit/);
  assert.equal(calls.length, 2);
  assert.equal((await summarize(text, "long")).text, "summary");
  assert.equal(calls.length, 4);
  assert.deepEqual(calls[2], calls[1]);
  assert.match(calls[3].messages[1].content, /first[\s\S]+second/);
});

test("a truncated merge is discarded, but its source notes are reusable", async (t) => {
  const text = "another ".repeat(500);
  const note = "fact ".repeat(350);
  const calls = server(t, stream(note), stream(note), stream("partial", "length"),
    stream("merged A"), stream("merged B"), stream("summary"));
  assert.equal((await summarize(text, "short")).type, "error");
  assert.equal(calls.length, 3);
  assert.equal((await summarize(text, "long")).text, "summary");
  assert.equal(calls.length, 6);
  assert.deepEqual(calls[3], calls[2]);
  assert.equal(calls[5].messages[1].content, "merged A\n\nmerged B");
});
