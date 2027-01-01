import type { SupabaseClient } from "@supabase/supabase-js";
import type { Doc, search } from "./engine";
type Hits = ReturnType<typeof search>;
export type Index = {
  parts: Hits;
  embeddings: number[][];
  vectorId: string;
  stored: boolean;
};
export function passages(docs: Doc[]) {
  return docs.flatMap((doc) =>
    doc.pages.flatMap((page, index) =>
      (page.match(/.{1,420}(?:\s|$)|.{1,420}/gu) || [])
        .filter((text) => text.trim())
        .map((text) => ({ doc, index, text, score: 0 })),
    ),
  );
}
async function embed(db: SupabaseClient, text: string[]): Promise<number[][]> {
  const session = (await db.auth.getSession()).data.session;
  if (!session) throw Error("Sign in first.");
  const r = await fetch("/api/embed", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + session.access_token,
    },
    body: JSON.stringify({ text }),
    signal: AbortSignal.timeout(22000),
  });
  if (!r.ok)
    throw Error(
      r.status === 503
        ? "Run vectors.sql in Supabase first."
        : r.status === 429
          ? "Daily search limit reached."
          : "Embedding service unavailable.",
    );
  return (await r.json()).vectors;
}
export async function buildIndex(
  db: SupabaseClient,
  docs: Doc[],
): Promise<Index> {
  const parts = passages(docs);
  if (!parts.length || parts.length > 96)
    throw Error("Choose smaller PDFs (up to 96 passages combined).");
  const embeddings: number[][] = [];
  for (let i = 0; i < parts.length; i += 24)
    embeddings.push(
      ...(await embed(
        db,
        parts.slice(i, i + 24).map((p) => p.text),
      )),
    );
  return { parts, embeddings, vectorId: crypto.randomUUID(), stored: false };
}
export async function rank(
  db: SupabaseClient,
  index: Index,
  q: string,
  active: Doc[],
  keywords: Hits,
) {
  const [vector] = await embed(db, [q]);
  let scores: number[] = [];
  if (index.stored) {
    const { data, error } = await db.rpc("datahub_match", {
      version_id: index.vectorId,
      query_embedding: JSON.stringify(vector),
    });
    if (!error && data?.length === index.parts.length)
      for (const row of data) scores[row.slot] = row.similarity;
  }
  if (!scores.length)
    scores = index.embeddings.map(
      (v) =>
        v.reduce((s, x, i) => s + x * vector[i], 0) /
        (Math.hypot(...v) * Math.hypot(...vector)),
    );
  const hits = index.parts
    .map((h, i) => ({ ...h, score: scores[i] }))
    .filter((h) => active.includes(h.doc) && h.score >= 0.58)
    .sort((a, b) => b.score - a.score);
  const combined: Hits = [];
  for (const h of [...hits.slice(0, 3), ...keywords, ...hits]) {
    if (combined.length >= 9) break;
    if (
      !combined.some(
        (x) => x.doc === h.doc && x.index === h.index && x.text === h.text,
      )
    )
      combined.push(h);
  }
  return combined;
}
