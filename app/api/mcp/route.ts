import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

export async function POST(req: Request) {
  const jwt = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!jwt) return new Response(null, { status: 401 });
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin)
    return new Response(null, { status: 403 });
  if (Number(req.headers.get("content-length")) > 8192)
    return new Response(null, { status: 413 });
  const {
    SUPABASE_URL: url,
    SUPABASE_PUBLISHABLE_KEY: key,
    DATAHUB_CATALOG_URL: remote,
    DATAHUB_CATALOG_KEY: remoteKey,
  } = process.env;
  if (!url || !key?.startsWith("sb_publishable_"))
    return new Response(null, { status: 503 });
  const db = createClient(url, key, {
    global: { headers: { Authorization: "Bearer " + jwt } },
    auth: { persistSession: false },
  });
  const { data } = await db.auth.getUser(jwt);
  if (!data.user) return new Response(null, { status: 401 });
  const server = new McpServer({ name: "datahub", version: "1.0.0" });
  // A separate Supabase project may expose a shared catalog. Never forward the login token there.
  server.registerTool(
    "search_catalog",
    {
      description:
        "Read up to 90 shared catalog records by topic, code or detail. Omit query to list records.",
      inputSchema: { query: z.string().trim().max(100).optional() },
      annotations: { readOnlyHint: true },
    },
    async ({ query }) => {
      const error = {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: "Catalog unavailable. Check the database settings and records.sql.",
          },
        ],
      };
      if (
        (remote || remoteKey) &&
        (!remote ||
          !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(remote) ||
          !remoteKey?.startsWith("sb_publishable_"))
      )
        return error;
      const source =
        remote && remoteKey
          ? createClient(remote, remoteKey, { auth: { persistSession: false } })
          : db;
      const { data: rows, error: failure } = await source
        .from("datahub_catalog")
        .select("code,topic,detail")
        .order("code")
        .limit(1000);
      if (failure || !rows) return error;
      const matches = rows.filter(
        (r) =>
          !query ||
          [r.code, r.topic, r.detail].some((x) =>
            String(x).toLowerCase().includes(query.toLowerCase()),
          ),
      );
      const result = {
        rows: matches.slice(0, 90),
        limited: matches.length > 90 || rows.length === 1000,
      };
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
        structuredContent: result,
      };
    },
  );
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  try {
    return await transport.handleRequest(req);
  } finally {
    await server.close();
  }
}
