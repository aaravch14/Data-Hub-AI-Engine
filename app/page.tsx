"use client";
import { useState, useRef, useEffect } from "react";
import {
  Plus,
  PanelLeft,
  FolderOpen,
  MessageSquare,
  Sun,
  Moon,
  Bookmark,
  ArrowUp,
  Paperclip,
  ChevronDown,
  Upload,
  FileText,
  GitCompareArrows,
  Lightbulb,
  Trash2,
  X,
  Check,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  UserRound,
  Settings2,
  House,
} from "lucide-react";
import { questions } from "./questions";
import { catalogFile, catalogName } from "./catalog";
import samples from "./samples.json";
import { Doc, extract, openPDF, actions, search } from "./engine";
import { Account, useServices } from "./account";
function quickReply(input: string) {
  const q = input
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .trim()
    .replace(/ +/g, " ");
  if (
    /^(?:(?:hi+|hy|he+y+|hello+|hola|good morning|good evening) )?(?:how (?:are|ae|r) (?:you|u)(?: doing)?|whats up|hi+|hy|hey+|hello+|hola|good morning|good evening)$/.test(
      q,
    )
  )
    return "Hi! I’m ready to help. How are you? You can ask what I do or try a question about your files.";
  if (
    /^(who are you|what (?:are you|do you do|can you do|is (?:the )?use+ of you|is your (?:use|purpose))|how (?:can|do) i use (?:you|this|datahub)|how (?:does this|do you) work|help)$/.test(
      q,
    )
  )
    return "I help you find and compare information across files. Attach up to three PDF, CSV or TXT files with the paperclip, and ask a question. Click a source to open the exact page, row or line. You can also ask everyday questions right here.";
  return "";
}
import { pack, unpack } from "./snapshot";
import { buildIndex, rank, passages, type Index } from "./semantic";
export type Turn = {
  chat?: boolean;
  local?: boolean;
  answer?: string;
  pending?: boolean;
  fallback?: boolean;
  q: string;
  hits: ReturnType<typeof search>;
};
function Logo() {
  return (
    <svg viewBox="0 0 64 64" width="100%" aria-hidden>
      <path fill="#89d6c1" d="M2 44 32 28 62 44 32 61Z" />
      <path fill="#26aa94" d="M2 32 32 16 62 32 32 49Z" />
      <path fill="#00786c" d="M2 20 32 4 62 20 32 37Z" />
    </svg>
  );
}
function Waves() {
  return (
    <svg
      className="waves"
      viewBox="0 0 1100 220"
      preserveAspectRatio="none"
      aria-hidden
    >
      {Array.from({ length: 46 }, (_, i) => (
        <path
          key={i}
          fill="none"
          stroke="currentColor"
          strokeWidth=".75"
          d={`M-5 ${60 + i * 2.9} C170 ${-70 + i * 5},230 ${270 - i * 2.7},490 ${128 + i * 0.6} S780 ${-30 + i * 6},1105 ${110 - i * 1.8}`}
        />
      ))}
    </svg>
  );
}
function Viewer({
  doc,
  start,
  close,
}: {
  doc: Doc;
  start: number;
  close: () => void;
}) {
  const [page, set] = useState(start),
    ref = useRef<HTMLCanvasElement>(null),
    [error, msg] = useState("");
  useEffect(() => {
    let active = true;
    if (doc.csv || doc.txt) return;
    openPDF(doc.url)
      .then(async (pdf) => {
        try {
          const p = await pdf.getPage(page + 1);
          if (!active) return;
          const viewport = p.getViewport({
            scale: 1000 / p.getViewport({ scale: 1 }).width,
          });
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await p.render({ canvas, viewport }).promise;
          const target = ref.current;
          if (active && target) {
            target.width = canvas.width;
            target.height = canvas.height;
            target.getContext("2d")!.drawImage(canvas, 0, 0);
          }
        } finally {
          await pdf.loadingTask.destroy();
        }
      })
      .catch(() => msg("Preview unavailable"));
    return () => {
      active = false;
    };
  }, [page, doc]);
  return (
    <div className="veil" onClick={close}>
      <section className="viewer" onClick={(e) => e.stopPropagation()}>
        <div className="row">
          <strong>{doc.name}</strong>
          <button onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        <div className="row">
          <button disabled={!page} onClick={() => set(page - 1)}>
            <ChevronLeft />
          </button>
          {doc.csv
            ? "Row " + (page + 2) + " of " + (doc.pages.length + 1)
            : (doc.txt ? "Line " : "Page ") +
              (page + 1) +
              " of " +
              doc.pages.length}
          <button
            disabled={page === doc.pages.length - 1}
            onClick={() => set(page + 1)}
          >
            <ChevronRight />
          </button>
        </div>
        {error}
        {doc.txt ? (
          <div className="txtPreview" aria-label="Text preview">
            {doc.pages.slice(Math.max(0, page - 3), page + 6).map((line, i) => {
              const n = Math.max(0, page - 3) + i;
              return (
                <button
                  key={n}
                  aria-current={n === page}
                  onClick={() => set(n)}
                >
                  <span>{n + 1}</span>
                  <span>{line || " "}</span>
                </button>
              );
            })}
          </div>
        ) : doc.csv ? (
          <>
            <p>Row 1 contains column names.</p>
            <div className="gridScroll">
              <table className="csvGrid">
                <thead>
                  <tr>
                    <th>#</th>
                    {doc.csv.headers.map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {doc.csv.rows
                    .slice(Math.max(0, page - 4), page + 6)
                    .map((cells, k) => {
                      const n = Math.max(0, page - 4) + k;
                      return (
                        <tr key={n} aria-current={n === page}>
                          <th scope="row">
                            <button onClick={() => set(n)}>{n + 2}</button>
                          </th>
                          {cells.map((v, i) => (
                            <td key={i}>{v}</td>
                          ))}
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <canvas ref={ref} />
        )}
      </section>
    </div>
  );
}
export default function Home() {
  const services = useServices();
  return <Workspace key={services.email} services={services} />;
}
function Workspace({ services }: { services: ReturnType<typeof useServices> }) {
  const [index, setIndex] = useState<Index>();
  const [semantic, setSemantic] = useState(false);
  async function prepare() {
    if (!services.client || busy) return;
    U(true);
    setSemantic(true);
    N("Building semantic search…");
    try {
      setIndex(await buildIndex(services.client, docs));
      setSemantic(true);
      N("Semantic search ready. Save your workspace to keep it.");
    } catch (e) {
      setSemantic(false);
      N((e as Error).message);
    } finally {
      U(false);
    }
  }
  const [cloud, allow] = useState(false);
  const [docs, D] = useState<Doc[]>(samples),
    [off, O] = useState<string[]>([]),
    [text, T] = useState(""),
    [dark, B] = useState(false),
    [toggle, S] = useState(false),
    [menu, M] = useState(false),
    [status, N] = useState(""),
    [busy, U] = useState(false);
  const [view, V] = useState<{ doc: Doc; start: number }>(),
    [tab, A] = useState("Workspace"),
    [history, H] = useState<Turn[][]>(() =>
      [
        "How do neural networks learn?",
        "AI applications in healthcare",
        "Supervised vs unsupervised learning",
      ].map((q) => [{ q, hits: search(q, samples) }]),
    ),
    [id, I] = useState(-1),
    [saved, F] = useState<Turn[]>([]);
  const file = useRef<HTMLInputElement>(null),
    bottom = useRef<HTMLDivElement>(null);
  const active = docs.filter((d) => !off.includes(d.url)),
    turns = tab === "Saved" ? saved : history[id] || [];
  function go(name = "Workspace", i = -1) {
    A(name);
    if (name !== "Settings") I(i);
    M(false);
    N("");
    T("");
    if (innerWidth < 801) S(false);
  }
  async function ask(q: string) {
    if (busy || !q.trim()) return;
    const parts = questions(q);
    if (parts.length > 8) {
      N("Please send up to eight questions at a time.");
      return;
    }
    const pending: Turn[] = parts.map((part, i) => ({
      q:
        parts.length > 1 && !/^\d+[.)]\s/.test(part)
          ? i + 1 + ". " + part
          : part,
      hits: [],
      pending: true,
    }));
    U(true);
    N("");
    T("");
    M(false);
    H((h) =>
      id < 0
        ? [pending, ...h]
        : h.map((chat, i) => (i === id ? [...chat, ...pending] : chat)),
    );
    I(id < 0 ? 0 : id);
    setTimeout(
      () => bottom.current?.scrollIntoView({ behavior: "smooth" }),
      80,
    );
    const context = parts.some((x) =>
      /\b(pdfs?|csvs?|txt|catalog|database|text files?|lines? #?\d+|rows? \d+|documents?|files?)\b/i.test(
        x,
      ),
    );
    try {
      await Promise.all(
        parts.map(async (part, i) => {
          const placeholder = pending[i];
          const result = await answerOne(
            part.replace(/^\d+[.)]\s+/, ""),
            context && parts.length > 1,
          );
          const finished = { ...result, q: placeholder.q };
          const replace = (t: Turn) => (t === placeholder ? finished : t);
          H((h) => h.map((chat) => chat.map(replace)));
          F((items) => items.map(replace));
        }),
      );
    } finally {
      U(false);
    }
  }
  async function answerOne(q: string, documentBatch: boolean): Promise<Turn> {
    const clean =
      q
        .trim()
        .replace(/^(?:hi+|hy|hello+|hey+|hola|namaste)\b[\s,!?.]*/i, "")
        .trim() || q.trim();
    const quick = quickReply(clean) || quickReply(q);
    const previous = turns.at(-1);
    const follow =
      !!previous?.hits.length &&
      /^(?:explain (?:it|that|more)|tell me more|why|go on|simplify (?:it|that)|what about (?:it|that)|give (?:me )?an example)[?.! ]*$/i.test(
        clean,
      );
    const explicit =
      /\b(?:pdfs?|csvs?|txt|catalog|database|text files?|lines? #?\d+|rows? \d+|documents?|files?|uploaded|pages? \d+|sources?|excerpts?|attachments?)\b/i.test(
        clean,
      );
    const overview =
      /^(?:(?:please|can you|could you) )?(?:summari[sz]e|give me a summary|compare|key takeaways|what (?:is|are) (?:in|inside))(?: (?:of|my|these|the|this|both|all|two|uploaded|pdfs?|csvs?|txt|catalog|database|text files?|documents?|files?|them|it|sources?))*[?.! ]*$/i.test(
        clean,
      );
    const social =
      /^(?:thanks|thank you|ok(?:ay)?|bye|goodbye|good night|namaste|how are you today|how's it going|i(?:'m| am) (?:good|fine|great))[!.? ]*$/i.test(
        clean,
      ) && !explicit;
    let hits =
      quick || social
        ? []
        : follow
          ? previous!.hits.filter((h) => active.includes(h.doc))
          : search(
              overview
                ? actions[
                    /compare/i.test(clean)
                      ? 1
                      : /takeaways/i.test(clean)
                        ? 2
                        : 0
                  ]
                : clean,
              active,
            );

    if (
      !/\b(?:line|row)\s*#?\s*\d+/i.test(clean) &&
      semantic &&
      index &&
      cloud &&
      services.ai &&
      services.client &&
      active.length &&
      !quick &&
      !social &&
      !overview &&
      !follow
    ) {
      try {
        hits = await rank(services.client, index, clean, active, hits);
      } catch {
        N("Semantic search unavailable. Using keyword search.");
      }
    }
    if (documentBatch && !hits.length && !quick && !social && active.length)
      hits = search(actions[0], active);
    const chat =
      !!quick || social || (!follow && !explicit && !overview && !hits.length);
    if (!chat && !active.length) {
      return {
        q,
        hits: [],
        answer: "Attach a file or select a source first.",
        chat: true,
        local: true,
      };
    }
    const online = services.ai && cloud;
    const turn: Turn = {
      q: q.trim(),
      chat,
      hits,
      answer:
        chat && !online
          ? quick ||
            (social
              ? "Happy to help!"
              : services.ai
                ? "Enable Cloudflare AI below to get a conversational answer."
                : "AI is currently unavailable.")
          : undefined,
      local: chat,
    };
    if (online && (chat || turn.hits.length)) {
      return fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(22000),
        body: JSON.stringify({
          question: follow ? previous!.q.slice(0, 500) + " — " + clean : turn.q,
          mode: chat ? "chat" : "pdf",
          history: chat
            ? turns
                .filter((t) => t.chat && !t.local && t.answer)
                .slice(-3)
                .map((t) => ({ q: t.q, answer: t.answer?.slice(0, 1200) }))
            : [],
          passages: turn.hits.map((h) => h.text),
          sources: turn.hits.map((h) => ({
            file: active.indexOf(h.doc) + 1,
            page: h.index + (h.doc.csv ? 2 : 1),
            csv: !!h.doc.csv,
            txt: !!h.doc.txt,
          })),
          compare: overview && /compare/i.test(clean) && active.length > 1,
        }),
      })
        .then((r) => r.json())
        .catch(() => ({}))
        .then(({ answer }) => {
          const finished = {
            ...turn,
            answer: answer || (chat ? quick : undefined),
            local: !answer,
            pending: false,
            fallback: !answer,
          };
          return finished;
        });
    }
    return turn;
  }
  const [filter, changeFilter] = useState("");
  async function connectCatalog() {
    if (!services.client || busy) return;
    U(true);
    N("Reading the database…");
    try {
      const { file, limited } = await catalogFile(services.client, filter);
      await upload([file], true, limited);
    } catch (e) {
      N((e as Error).message);
    } finally {
      U(false);
    }
  }
  async function upload(files: File[], catalog = false, limited = false) {
    if (!files.length || busy) return;
    const existing = docs.filter((d) => d.url.startsWith("blob:"));
    if (!catalog && files.some((f) => f.name === catalogName)) {
      N(
        "Rename this file. Database catalog.csv is reserved for database imports.",
      );
      return;
    }
    if (catalog && existing.some((d) => d.name === catalogName)) {
      N("Remove the previous database copy before importing again.");
      return;
    }
    if (
      !catalog &&
      files.length + existing.filter((d) => d.name !== catalogName).length > 3
    ) {
      N("Guest limit is 3 uploads. Remove a file to make room.");
      return;
    }
    U(true);
    N("Reading files…");
    const added: Doc[] = [];
    const errors: string[] = [];
    for (const f of files) {
      try {
        added.push(await extract(f));
      } catch (e) {
        errors.push(f.name + " — " + (e as Error).message);
      }
    }
    if (added.length) {
      setSemantic(false);
      setIndex(undefined);
      D([...existing, ...added]);
      if (!existing.length) {
        H([]);
        F([]);
        O([]);
      }
      go();
    }
    N(
      errors.join(" ") ||
        (catalog
          ? limited
            ? "Partial database copy. Filter to narrow the results."
            : "Database copy added. Remove and import again to refresh."
          : ""),
    );
    U(false);
  }
  async function snapshot(operation: "save" | "load" | "delete") {
    if (!services.client || !services.email || busy) return;
    if (
      !confirm(
        {
          save: "Save files, chats and bookmarks to Supabase? This replaces your previous cloud copy.",
          load: "Replace this tab’s work with your cloud copy?",
          delete: "Delete your cloud copy? This tab stays open.",
        }[operation],
      )
    )
      return;
    U(true);
    N("Working…");
    try {
      const payload =
        operation === "save"
          ? {
              ...(await pack(docs, history, saved, off, id)),
              embeddings: index?.embeddings,
              vectorId: index?.vectorId,
            }
          : null;
      if (payload && new Blob([JSON.stringify(payload)]).size > 14500000) {
        N("Cloud copy too large. Try smaller files or fewer chats.");
        return;
      }
      const { data, error } = await services.client.rpc("datahub_workspace", {
        operation,
        payload,
      });
      if (error) {
        N(
          error.code === "PGRST202"
            ? "Cloud storage needs database setup. Your work is still in this tab."
            : "Cloud request failed. Check your connection and sign-in.",
        );
        return;
      }
      if (index && operation !== "load")
        setIndex({ ...index, stored: operation === "save" });
      if (operation === "load") {
        if (!data) {
          N("No saved workspace found. Copies expire after seven days.");
          return;
        }
        const copy = await unpack(data);
        docs.forEach((d) => URL.revokeObjectURL(d.url));
        const parts = passages(copy.docs);
        setSemantic(false);
        setIndex(
          data.vectorId && data.embeddings?.length === parts.length
            ? {
                parts,
                vectorId: data.vectorId,
                embeddings: data.embeddings,
                stored: true,
              }
            : undefined,
        );
        D(copy.docs);
        H(copy.chats);
        F(copy.saved);
        O(copy.off);
        go("Workspace", copy.id < 0 && copy.chats.length ? 0 : copy.id);
      }
      N(
        {
          save: "Workspace saved for seven days.",
          load: "Workspace restored.",
          delete: "Cloud copy deleted.",
        }[operation],
      );
    } catch {
      N("Could not finish. Your current workspace is unchanged.");
    } finally {
      U(false);
    }
  }
  function remove(d: Doc) {
    setSemantic(false);
    setIndex(undefined);
    const keep = (t: Turn) => !t.hits.some((h) => h.doc === d);
    D(docs.filter((x) => x !== d));
    H(history.filter((h) => h.every(keep)));
    F(saved.filter(keep));
    go();
    URL.revokeObjectURL(d.url);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        V(undefined);
        M(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const check = (d: Doc) => (
    <button
      className={"tick " + (!off.includes(d.url) ? "checked" : "")}
      aria-label={"Select " + d.name}
      aria-pressed={!off.includes(d.url)}
      onClick={() =>
        O(
          off.includes(d.url)
            ? off.filter((x) => x !== d.url)
            : [...off, d.url],
        )
      }
    >
      {!off.includes(d.url) && <Check size={13} />}
    </button>
  );
  const library = (
    <section className="library">
      <div className="row">
        <h2>
          Documents <small>{docs.length}</small>
        </h2>
        <button
          className="upload"
          disabled={busy}
          onClick={() => file.current?.click()}
        >
          <Upload />
          Upload PDF, CSV or TXT
        </button>
      </div>
      <details className="catalog">
        <summary>Connect database · MCP</summary>
        {services.email ? (
          <>
            <p>
              Import a read-only copy of up to 90 shared records. Searches the
              first 1,000 records by code.
            </p>
            <div className="catalogForm">
              <input
                aria-label="Filter database"
                placeholder="Topic or keyword (optional)"
                maxLength={100}
                value={filter}
                onChange={(e) => changeFilter(e.target.value)}
              />
              <button
                className="upload"
                disabled={busy}
                onClick={connectCatalog}
              >
                Import records
              </button>
            </div>
          </>
        ) : (
          <p>Sign in through Settings to import records.</p>
        )}
      </details>
      <div className="files">
        {docs.map((d) => (
          <div key={d.url} className="file">
            {check(d)}
            <button className="open" onClick={() => V({ doc: d, start: 0 })}>
              <span className="pdf">
                <FileText />
              </span>
              <strong>{d.name}</strong>
            </button>
            <span>
              {d.pages.length} {d.csv ? "rows" : d.txt ? "lines" : "pages"}
            </span>
            <button
              disabled={busy}
              title="Remove document and linked chats"
              onClick={() => remove(d)}
            >
              <Trash2 />
            </button>
          </div>
        ))}
      </div>
      <p className="note">
        {docs.some((d) => d.url.startsWith("blob:"))
          ? "Refresh to clear files and chats"
          : "Sample documents · Upload your own files to replace them"}
      </p>
    </section>
  );
  return (
    <div
      className={"shell " + (dark ? "dark " : "") + (toggle ? "toggle" : "")}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        upload(Array.from(e.dataTransfer.files));
      }}
    >
      <input
        hidden
        multiple
        type="file"
        accept=".pdf,.csv,.txt,text/csv,text/plain"
        ref={file}
        onChange={(e) => {
          upload(Array.from(e.target.files || []));
          e.target.value = "";
        }}
      />
      <aside>
        <div className="brand">
          <Logo />
          DataHub <b>AI</b>
        </div>
        <button className="new" onClick={() => go()}>
          <Plus />
          New chat
        </button>
        {["Workspace", "Documents", "Saved"].map((name, i) => {
          const Icon = [House, FolderOpen, Bookmark][i];
          return (
            <button
              key={name}
              className={tab === name && id < 0 ? "active" : ""}
              onClick={() => go(name)}
            >
              <Icon />
              {name}
            </button>
          );
        })}
        <h4>
          {docs.some((d) => d.url.startsWith("blob:"))
            ? "Recent chats"
            : "Sample chats"}
        </h4>
        <nav>
          {history.map((h, i) => (
            <button
              key={i}
              className={id === i ? "active" : ""}
              onClick={() => go("Workspace", i)}
            >
              <MessageSquare />
              <span>{h[0].q}</span>
            </button>
          ))}
        </nav>
        <div className="profile">
          <UserRound />
          <div>
            {services.email ? "Signed in" : "Guest user"}
            <small>Tab session</small>
          </div>
          <button title="Session settings" onClick={() => go("Settings")}>
            <Settings2 />
          </button>
        </div>
      </aside>
      {toggle && <div className="shade" onClick={() => S(false)} />}
      <main onClick={() => menu && M(false)}>
        <header>
          <button title="Toggle sidebar" onClick={() => S(!toggle)}>
            <PanelLeft />
          </button>
          <i />
          {tab}
          <div />
          <button title="Switch theme" onClick={() => B(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
        </header>
        {tab === "Workspace" && id < 0 && <Waves />}
        <article>
          {status && <p role="status">{status}</p>}
          {tab === "Settings" ? (
            <section>
              <h2>Session settings</h2>
              {services.email && (
                <section className="account">
                  <h3>Private workspace</h3>
                  <p>
                    One cloud copy for 7 days from your last save. Allow about
                    10 MB total for files and chats. Changes stay local until
                    you save again.
                  </p>
                  <div className="cloudActions">
                    {(["save", "load", "delete"] as const).map((op) => (
                      <button
                        key={op}
                        disabled={busy}
                        className="upload"
                        onClick={() => snapshot(op)}
                      >
                        {
                          {
                            save: "Save workspace",
                            load: "Restore workspace",
                            delete: "Delete cloud copy",
                          }[op]
                        }
                      </button>
                    ))}
                  </div>
                </section>
              )}
              <p>
                Unsaved work clears on refresh. Sign in before uploading to save
                a copy. Signing in or out resets this tab. Optional AI sends
                your question and matching text to Cloudflare. Tracing excludes
                message content.
              </p>
              <Account {...services} />
              <button className="upload" onClick={() => location.reload()}>
                Clear session and restore samples
              </button>
            </section>
          ) : tab === "Documents" ? (
            library
          ) : (
            <>
              {tab === "Workspace" && id < 0 ? (
                <div className="hero">
                  <Logo />
                  <h1>Ask DataHub</h1>
                  <p>
                    Say hello, ask a question, or compare your files. I’ll find
                    relevant passages automatically.
                  </p>
                </div>
              ) : (
                <section className="thread">
                  {tab === "Saved" && <h2>Saved answers</h2>}
                  {!turns.length && "Bookmark a result to see it here."}
                  {turns.map((t, i) => (
                    <section key={i}>
                      <div className="row">
                        <h2>{t.q}</h2>
                        <button
                          title="Bookmark"
                          onClick={() =>
                            F(
                              saved.includes(t)
                                ? saved.filter((x) => x !== t)
                                : [...saved, t],
                            )
                          }
                        >
                          <Bookmark
                            fill={saved.includes(t) ? "currentColor" : "none"}
                          />
                        </button>
                      </div>
                      {(!t.answer || t.local) && (
                        <small>
                          {t.chat
                            ? t.pending
                              ? "Thinking…"
                              : t.local
                                ? t.answer
                                  ? "DataHub · Quick help"
                                  : "Cloudflare is unavailable. Please try again."
                                : "Cloudflare · General chat"
                            : t.pending
                              ? "Reading excerpts…"
                              : t.fallback
                                ? "AI could not provide a cited answer · Local results"
                                : t.answer
                                  ? "Cloudflare AI · Check the sources below"
                                  : t.hits.length
                                    ? "Source excerpts · Local search"
                                    : "No matching passages. Try other keywords."}
                        </small>
                      )}
                      {t.answer && (
                        <p className="reply">
                          {t.answer.split(/(\[\d+\])/g).map((part, j) => {
                            const h = t.hits[Number(part.slice(1, -1)) - 1];
                            return h && /^\[\d+\]$/.test(part) ? (
                              <button
                                className="ref"
                                key={j}
                                onClick={() =>
                                  V({ doc: h.doc, start: h.index })
                                }
                              >
                                {part}
                              </button>
                            ) : (
                              part
                            );
                          })}
                        </p>
                      )}
                      {!!t.hits.length && (
                        <details open={!t.answer}>
                          <summary>
                            Sources · {new Set(t.hits.map((h) => h.doc)).size}{" "}
                            file
                            {new Set(t.hits.map((h) => h.doc)).size === 1
                              ? ""
                              : "s"}{" "}
                            · {t.hits.length} passage
                            {t.hits.length === 1 ? "" : "s"}
                          </summary>
                          {t.hits.map((h, k) => (
                            <p key={k}>
                              {h.text}
                              <button
                                className="cite"
                                onClick={() =>
                                  V({ doc: h.doc, start: h.index })
                                }
                              >
                                [{k + 1}] {h.doc.name} ·{" "}
                                {h.doc.csv
                                  ? "row " + (h.index + 2)
                                  : (h.doc.txt ? "line " : "p. ") +
                                    (h.index + 1)}
                              </button>
                            </p>
                          ))}
                        </details>
                      )}
                    </section>
                  ))}
                  {tab === "Workspace" && !busy && turns.length > 0 && (
                    <div className="nextQuestions">
                      <strong>Would you like to explore more?</strong>
                      <div className="actions">
                        {(turns.at(-1)?.hits.length
                          ? ["Summarize", "Key takeaways", "Explain it"]
                          : ["Tell me more", "Give me an example"]
                        ).map((label) => (
                          <button key={label} onClick={() => ask(label)}>
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              )}
              {tab === "Workspace" && (
                <>
                  <div className="composer">
                    <textarea
                      maxLength={800}
                      aria-label="Question"
                      placeholder="Ask anything or explore your files…"
                      value={text}
                      onChange={(e) => T(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          ask(text);
                        }
                      }}
                    />
                    <div className="row">
                      <button
                        title="Attach PDF, CSV or TXT"
                        disabled={busy}
                        onClick={() => file.current?.click()}
                      >
                        <Paperclip />
                      </button>
                      <i />
                      <button onClick={() => M(!menu)}>
                        <BookOpen />
                        {active.length} sources
                        <ChevronDown size={14} />
                      </button>
                      <div />
                      <button
                        className="send"
                        title="Send question"
                        disabled={busy}
                        onClick={() =>
                          text.trim()
                            ? ask(text)
                            : N("Type a question or choose a suggestion below.")
                        }
                      >
                        <ArrowUp />
                      </button>
                    </div>
                    {menu && (
                      <section
                        className="menu"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {docs.map((d) => (
                          <div className="file" key={d.url}>
                            {check(d)}
                            {d.name}
                          </div>
                        ))}
                        {!docs.length && "Upload a file to begin."}
                      </section>
                    )}
                  </div>
                  {services.ai && (
                    <div className="opt">
                      <label>
                        <input
                          type="checkbox"
                          checked={cloud}
                          disabled={busy}
                          onChange={(e) => {
                            allow(e.target.checked);
                            setSemantic(false);
                          }}
                        />{" "}
                        Use Cloudflare AI · Sends your question and matching
                        file excerpts or up to 3 recent general exchanges.
                      </label>
                    </div>
                  )}
                  {services.ai && (
                    <div className="opt">
                      <label>
                        <input
                          type="checkbox"
                          aria-label="Semantic search"
                          checked={cloud && semantic}
                          disabled={
                            busy || !cloud || !services.email || !docs.length
                          }
                          onChange={(e) => {
                            N("");
                            if (e.target.checked && !index) void prepare();
                            else setSemantic(e.target.checked);
                          }}
                        />{" "}
                        Semantic search ·{" "}
                        {!services.email
                          ? "Sign in to use this feature."
                          : !cloud
                            ? "Enable Cloudflare AI first."
                            : !docs.length
                              ? "Upload a file first."
                              : semantic
                                ? index
                                  ? index.parts.length +
                                    " passages · " +
                                    (index.stored ? "Saved" : "This tab")
                                  : "Preparing…"
                                : index
                                  ? "Reuse indexed files without uploading them again."
                                  : "Sends text from all loaded files to Cloudflare. Only selected sources are used for answers."}
                      </label>
                    </div>
                  )}
                  {!turns.length && (
                    <div className="actions">
                      {actions.map((a, i) => {
                        const Icon = [FileText, GitCompareArrows, Lightbulb][i];
                        return (
                          <button
                            key={a}
                            disabled={!active.length || busy}
                            onClick={() => ask(a)}
                          >
                            <Icon />
                            {a}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {!active.length && (
                    <p>Select a document to start searching.</p>
                  )}
                  {id < 0 && library}
                  <div ref={bottom} />
                </>
              )}
            </>
          )}
        </article>
      </main>
      {view && <Viewer {...view} close={() => V(undefined)} />}
    </div>
  );
}
