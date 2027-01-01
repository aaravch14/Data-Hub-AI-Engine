import type { SupabaseClient } from "@supabase/supabase-js";
export const catalogName = "Database catalog.csv";
export async function catalogFile(db: SupabaseClient, query: string) {
  const session = (await db.auth.getSession()).data.session;
  if (!session) throw Error("Sign in to connect.");
  async function send(method: string, params: object, id?: number) {
    const r = await fetch("/api/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Authorization: "Bearer " + session!.access_token,
        "MCP-Protocol-Version": "2025-06-18",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok)
      throw Error("Could not connect. Check your sign-in and try again.");
    if (id === undefined) return;
    const body = await r.json();
    if (body.error || !body.result) throw Error("MCP request failed.");
    return body.result;
  }
  await send(
    "initialize",
    {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "DataHub", version: "1.0.0" },
    },
    1,
  );
  await send("notifications/initialized", {});
  const result = await send(
    "tools/call",
    { name: "search_catalog", arguments: { query: query.trim() } },
    2,
  );
  if (result.isError) throw Error(result.content[0].text);
  const { rows, limited } = result.structuredContent;
  if (!rows.length) throw Error("No matching records in the first 1,000 rows.");
  const lines = rows.map((r: Record<string, string>) =>
    [r.code, r.topic, r.detail]
      .map((v) => '"' + v.replaceAll('"', '""') + '"')
      .join(","),
  );
  return {
    file: new File([["Code,Topic,Detail", ...lines].join("\n")], catalogName, {
      type: "text/csv",
    }),
    limited,
  };
}
