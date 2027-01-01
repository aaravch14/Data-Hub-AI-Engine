const assert = require("node:assert/strict");
process.env.SUPABASE_URL = "https://demo.supabase.co";
process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
delete process.env.DATAHUB_CATALOG_URL;
delete process.env.DATAHUB_CATALOG_KEY;
global.fetch = async (url, init) => {
  if (String(url).includes("/auth/v1/user"))
    return Response.json({ id: "example" });
  assert.match(String(url), /rest\/v1\/datahub_catalog\?/);
  assert.equal(init.method, "GET");
  return Response.json([
    { code: "LIB-12", topic: "Amber Box", detail: "Cedar Hall, room 204" },
    { code: "FIN", topic: "Green Box", detail: "Pine Hall" },
  ]);
};
const { POST } = require("./app/api/mcp/route.ts");
async function call(method, params, auth = true, id = 1) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  if (auth) headers.Authorization = "Bearer test";
  return POST(
    new Request("https://example.org/api/mcp", {
      method: "POST",
      headers,
      body: JSON.stringify({ jsonrpc: "2.0", method, params, id }),
    }),
  );
}
(async () => {
  assert.equal((await call("tools/list", {}, false)).status, 401);
  const tools = await (await call("tools/list", {})).json();
  assert.deepEqual(
    tools.result.tools.map((t) => t.name),
    ["search_catalog"],
  );
  const result = await (
    await call("tools/call", {
      name: "search_catalog",
      arguments: { query: "Amber" },
    })
  ).json();
  assert.equal(result.result.structuredContent.rows.length, 1);
  assert.equal(result.result.structuredContent.rows[0].code, "LIB-12");
  console.log("Read-only MCP checks passed");
})();
