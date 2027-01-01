export const dynamic = "force-dynamic";
export function GET() {
  const {
    SUPABASE_URL: url,
    SUPABASE_PUBLISHABLE_KEY: key,
    CLOUDFLARE_ACCOUNT_ID: id,
    CLOUDFLARE_API_TOKEN: token,
    LANGSMITH_API_KEY: trace,
  } = process.env;
  // A service role key must never reach the browser, even if pasted into the wrong field.
  const auth =
    url &&
    /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) &&
    key?.startsWith("sb_publishable_")
      ? { url, key }
      : null;
  return Response.json(
    {
      auth,
      ai: Boolean(id && token),
      tracing: Boolean(trace) && process.env.LANGSMITH_TRACING !== "false",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
