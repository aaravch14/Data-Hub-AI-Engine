const assert = require("node:assert/strict");
const { registerHooks } = require("node:module");
registerHooks({
  resolve(specifier, context, next) {
    return next(
      specifier === "next/server" ? "next/server.js" : specifier,
      context,
    );
  },
});
const { POST } = require("./app/api/chat/route.ts");
const { GET } = require("./app/api/services/route.ts");
async function run() {
  delete process.env.LANGSMITH_API_KEY;
  delete process.env.CLOUDFLARE_API_TOKEN;
  const send = (passages, extra = {}) =>
    POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: "Exam date?", passages, ...extra }),
      }),
    );
  assert.equal((await send([])).status, 400);
  assert.equal((await send(["test"])).status, 503);
  process.env.SUPABASE_URL = "https://demo.supabase.co";
  process.env.SUPABASE_PUBLISHABLE_KEY = "sb_secret_unsafe";
  assert.equal((await GET().json()).auth, null);
  process.env.CLOUDFLARE_ACCOUNT_ID = "a".repeat(32);
  process.env.CLOUDFLARE_API_TOKEN = "test";
  let response = "Monday [1]";
  global.fetch = async () => Response.json({ result: { response } });
  assert.equal((await (await send(["Monday"])).json()).answer, response);
  const chat = (passages) =>
    POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          question: "How can I use you?",
          mode: "chat",
          passages,
          history: [{ q: "Hi", answer: "Hello" }],
        }),
      }),
    );
  assert.equal((await chat(["private"])).status, 400);
  global.fetch = async (_, options) => {
    const { messages } = JSON.parse(options.body);
    assert.deepEqual(
      messages.slice(1).map((m) => m.content),
      ["Hi", "Hello", "How can I use you?"],
    );
    return Response.json({ result: { response: "Attach a PDF." } });
  };
  assert.equal((await (await chat([])).json()).answer, "Attach a PDF.");
  global.fetch = async () => Response.json({ result: { response } });
  const compare = () =>
    send(["Monday", "Tuesday"], {
      compare: true,
      sources: [
        { file: 1, page: 2 },
        { file: 2, page: 1 },
      ],
    });
  assert.equal((await compare()).status, 422);
  response = "Monday [1] conflicts with Tuesday [2].";
  assert.equal((await compare()).status, 200);
  response = "Both [1, 2]";
  assert.equal((await (await compare()).json()).answer, "Both [1] [2]");
  response = "Bad [1, 3]";
  assert.equal((await compare()).status, 422);
  response = "Tuesday [2]";
  assert.equal((await send(["Monday"])).status, 422);
  global.fetch = async () => new Response("", { status: 429 });
  assert.equal((await send(["Monday"])).status, 502);
  console.log("Service checks passed");
}
run();
