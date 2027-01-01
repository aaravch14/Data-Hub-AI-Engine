import { extract, type Doc } from "./engine";
import samples from "./samples.json";
import type { Turn } from "./page";

async function encode(doc: Doc) {
  if (!doc.url.startsWith("blob:")) return { sample: doc.url };
  const blob = await (await fetch(doc.url)).blob();
  return new Promise<{ name: string; pdf: string }>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({ name: doc.name, pdf: String(reader.result).split(",")[1] });
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
export async function pack(
  docs: Doc[],
  history: Turn[][],
  saved: Turn[],
  off: string[],
  id: number,
) {
  const files = await Promise.all(docs.map(encode));
  const chats = history.map((chat) =>
    chat.map(({ hits, ...t }) => ({
      ...t,
      hits: hits.map(({ doc, ...hit }) => ({
        ...hit,
        file: docs.indexOf(doc),
      })),
    })),
  );
  const flat = history.flat();
  return {
    files,
    chats,
    bookmarks: saved.map((t) => flat.indexOf(t)),
    disabled: docs.map((d) => off.includes(d.url)),
    id,
  };
}
export async function unpack(s: Awaited<ReturnType<typeof pack>>) {
  const docs: Doc[] = [];
  try {
    if (s.files.length > 4) throw Error();
    for (const f of s.files) {
      if ("sample" in f) {
        const sample = samples.find((d) => d.url === f.sample);
        if (!sample) throw Error();
        docs.push(sample);
      } else {
        const bytes = Uint8Array.from(atob(f.pdf), (c) => c.charCodeAt(0));
        docs.push(
          await extract(
            new File([bytes], f.name, {
              type: /\.txt$/i.test(f.name)
                ? "text/plain"
                : /\.csv$/i.test(f.name)
                  ? "text/csv"
                  : "application/pdf",
            }),
          ),
        );
      }
    }
    const chats = s.chats.map((chat) =>
      chat.map(({ hits, ...t }) => ({
        ...t,
        hits: hits.map(({ file, ...hit }) => {
          if (!docs[file]?.pages[hit.index]) throw Error();
          return { ...hit, doc: docs[file] };
        }),
      })),
    );
    const flat = chats.flat();
    return {
      docs,
      chats,
      saved: s.bookmarks.map((i) => flat[i]).filter(Boolean),
      off: docs.filter((_, i) => s.disabled[i]).map((d) => d.url),
      id: s.id,
    };
  } catch (e) {
    docs.forEach((d) => URL.revokeObjectURL(d.url));
    throw e;
  }
}
