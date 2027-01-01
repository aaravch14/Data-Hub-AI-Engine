import { createClient } from "@supabase/supabase-js";
export async function POST(req: Request) {
  const fail = (status: number) =>
    Response.json({ unavailable: true }, { status });
  const {
    SUPABASE_URL: url,
    SUPABASE_PUBLISHABLE_KEY: key,
    CLOUDFLARE_ACCOUNT_ID: id,
    CLOUDFLARE_API_TOKEN: token,
  } = process.env;
  if (!url || !key || !id || !token) return fail(503);
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return fail(401);
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length")) > 60000
  )
    return fail(400);
  const text = (await req.json().catch(() => null))?.text;
  if (
    !Array.isArray(text) ||
    !text.length ||
    text.length > 24 ||
    text.some((t) => typeof t !== "string" || !t.trim() || t.length > 800)
  )
    return fail(400);
  try {
    const db = createClient(url, key, {
      global: { headers: { Authorization: auth } },
      auth: { persistSession: false },
    });
    const { data, error } = await db.rpc("datahub_embed_budget");
    if (error) return fail(error.code === "PGRST202" ? 503 : 403);
    if (!data) return fail(429);
    const r = await fetch(
      "https://api.cloudflare.com/client/v4/accounts/" +
        id +
        "/ai/run/@cf/baai/bge-small-en-v1.5",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
        signal: AbortSignal.timeout(16000),
      },
    );
    if (!r.ok) return fail(502);
    const vectors = (await r.json()).result?.data;
    if (
      !Array.isArray(vectors) ||
      vectors.length !== text.length ||
      vectors.some(
        (v) =>
          !Array.isArray(v) || v.length !== 384 || !v.every(Number.isFinite),
      )
    )
      return fail(502);
    return Response.json(
      { vectors },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return fail(502);
  }
}
