export type Doc = { name: string; url: string; pages: string[] };
export async function openPDF(url: string) {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  return pdf.getDocument({ url }).promise;
}
export async function extract(file: File) {
  if (file.size > 10000000 || !/\.pdf$/i.test(file.name))
    throw Error("Choose a PDF up to 10 MB.");
  const url = URL.createObjectURL(file);
  try {
    const pdf = await openPDF(url);
    try {
      if (pdf.numPages > 100) throw Error("Each PDF can have up to 100 pages.");
      const pages: string[] = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        pages.push(
          (await page.getTextContent()).items
            .map((x) => ("str" in x ? x.str : ""))
            .join(" ")
            .replace(/\s+/g, " ")
            .trim(),
        );
      }
      if (!pages.some(Boolean))
        throw Error("No readable text found. Try a PDF with selectable text.");
      return { name: file.name, pages, url };
    } finally {
      await pdf.loadingTask.destroy();
    }
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}
function tokens(s: string) {
  return (
    s
      .toLowerCase()
      .match(/[\p{L}\d]+/gu)
      ?.filter(
        (w) =>
          !"how what is a the in on it an and do does are of for to my when should i about from explain which me tell these this with can you where why who both all compare pdf pdfs document documents files file according across between two"
            .split(" ")
            .includes(w),
      )
      .map((w) => (w.length > 4 ? w.replace(/s$/, "") : w)) || []
  );
}
export const actions = ["Summarize", "Compare documents", "Key takeaways"];
export function search(q: string, docs: Doc[]) {
  const mode = actions.indexOf(q),
    words = new Set(tokens(q));
  const candidates = docs.flatMap((doc) => {
    const hits = doc.pages.flatMap((page, index) =>
      (page.match(/.{1,420}(?:\s|$)|.{1,420}/gu) || []).map((text) => {
        const match = new Set(tokens(text).filter((w) => words.has(w)));
        // Prefer rare literal identifiers and dates when the user supplies them.
        const exact = [...match].filter((w) => /\d/.test(w)).length;
        return { doc, index, text, score: match.size + exact * 2 };
      }),
    );
    if (mode === 0 || mode === 1) {
      // Extract a representative passage using words repeated throughout this PDF.
      const counts = new Map<string, number>();
      for (const h of hits)
        for (const w of new Set(tokens(h.text)))
          counts.set(w, (counts.get(w) || 0) + 1);
      const weight = (h: (typeof hits)[number]) =>
        Array.from(new Set(tokens(h.text))).reduce(
          (sum, w) => sum + (counts.get(w) || 0),
          0,
        ) / Math.sqrt(h.text.length + 1);
      return hits
        .map((h) => ({ ...h, score: weight(h) }))
        .sort((a, b) => b.score - a.score)
        .filter((h, i, all) => all.findIndex((x) => x.index === h.index) === i)
        .slice(0, 3);
    }
    if (mode === 2)
      return hits
        .filter((h, i, a) => a.findIndex((t) => t.index === h.index) === i)
        .slice(0, 3);
    return hits
      .filter((h) => h.score)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  });

  return candidates.sort((a, b) => b.score - a.score);
}
