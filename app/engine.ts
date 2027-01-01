import { parse } from "csv-parse/browser/esm/sync";
export type Doc = {
  txt?: boolean;
  csv?: { headers: string[]; rows: string[][] };
  name: string;
  url: string;
  pages: string[];
};
export async function openPDF(url: string) {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  return pdf.getDocument({ url }).promise;
}
export async function extract(file: File): Promise<Doc> {
  if (/\.txt$/i.test(file.name)) {
    if (file.size > 1000000) throw Error("Choose a TXT file up to 1 MB.");
    let raw: string;
    try {
      raw = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
    } catch {
      throw Error("Save this text file as UTF-8 and try again.");
    }
    if (!raw.trim() || /[\x00-\x08\x0e-\x1f]/.test(raw))
      throw Error("Choose a readable, nonempty plain text file.");
    const pages = raw.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
    if (pages.length > 10000)
      throw Error("Choose a TXT file with up to 10,000 lines.");
    return {
      txt: true,
      name: file.name,
      url: URL.createObjectURL(file),
      pages,
    };
  }

  if (/\.csv$/i.test(file.name)) {
    if (file.size > 1000000) throw Error("Choose a UTF-8 CSV up to 1 MB.");
    let records: string[][];
    try {
      const raw = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
      if (raw.includes("\0")) throw Error();
      records = parse(raw, {
        bom: true,
        skip_empty_lines: true,
        max_record_size: 8192,
        to: 2002,
      });
    } catch {
      throw Error(
        "Check CSV quoting, UTF-8 encoding and the number of columns in each row.",
      );
    }
    const [head, ...rows] = records;
    if (!head || !rows.length)
      throw Error("Include a header and at least one data row.");
    const headers = head.map((h) => h.trim());
    if (headers.length > 50 || rows.length > 2000)
      throw Error("Use up to 50 columns and 2,000 data rows.");
    if (
      headers.some((h) => !h) ||
      new Set(headers.map((h) => h.toLowerCase())).size !== headers.length
    )
      throw Error("Give each column a unique, nonempty name.");
    const pages = rows.map((row, i) => {
      const line = row
        .map((v, j) => headers[j] + ": " + v)
        .join(" | ")
        .replace(/\s+/g, " ");
      if (line.length > 800)
        throw Error(
          "Row " + (i + 2) + " exceeds 800 characters including column names.",
        );
      return line;
    });
    return {
      name: file.name,
      url: URL.createObjectURL(file),
      pages,
      csv: { headers, rows },
    };
  }
  if (file.size > 10000000 || !/\.pdf$/i.test(file.name))
    throw Error("Choose a PDF up to 10 MB or a CSV or TXT file up to 1 MB.");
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
          !"how what is a the in on it an and do does are of for to my when should i about from explain which me tell these this with can you where why who both all compare pdf pdfs csv txt text line lines row rows document documents files file according across between two"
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
  const lineNumber = q.match(/\bline\s*#?\s*(\d+)\b/i);
  const rowNumber = q.match(/\brow\s*#?\s*(\d+)\b/i);
  const candidates = docs.flatMap((doc) => {
    if (lineNumber && docs.some((d) => d.txt)) {
      const index = Number(lineNumber[1]) - 1;
      const line = doc.txt && doc.pages[index];
      if (!line || !line.trim()) return [];
      return (line.match(/.{1,420}(?:\s|$)|.{1,420}/gu) || [])
        .filter((t) => t.trim())
        .slice(0, 3)
        .map((text) => ({ doc, index, text, score: 100 }));
    }
    if (doc.csv && rowNumber) {
      const index = Number(rowNumber[1]) - 2;
      return doc.pages[index]
        ? [{ doc, index, text: doc.pages[index], score: 100 }]
        : [];
    }
    const hits = doc.pages.flatMap((page, index) =>
      (doc.csv ? [page] : page.match(/.{1,420}(?:\s|$)|.{1,420}/gu) || [])
        .filter((t) => t.trim())
        .map((text) => {
          const match = new Set(tokens(text).filter((w) => words.has(w)));
          // Prefer rare literal identifiers and dates when the user supplies them.
          const valueMatches = doc.csv
            ? new Set(
                tokens(doc.csv.rows[index].join(" ")).filter((w) =>
                  words.has(w),
                ),
              ).size
            : 0;
          const exact = [...match].filter((w) => /\d/.test(w)).length;
          return {
            doc,
            index,
            text,
            score: match.size + exact * 2 + valueMatches * 3,
          };
        }),
    );
    if (mode === 0 || mode === 1) {
      // Extract a representative passage using words repeated throughout this file.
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
