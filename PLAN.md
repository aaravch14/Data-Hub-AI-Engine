# Data Hub AI Engine

Draft for review · Planning only · ₹0 spending limit

## First demo

A student selects two PDFs with selectable text and asks one question that needs both. For example, Schedule.pdf page 2 gives the exam date and Rules.pdf page 4 lists what to bring. The answer should combine both facts. Clicking each reference opens the right PDF and highlights the supporting words. If the student deselects Rules.pdf, the app should say the selected file lacks packing instructions, even after an earlier answer included them.

## First release

- Start with students. Keep the design useful for researchers and businesses later.
- Guests can upload 3 PDFs, retained for 1 hour. Registered users can upload 10, retained for 7 days. Each PDF has a 10 MB and 100 page limit. Allow earlier deletion. Proposed counting rule is per active account or guest session across folders.
- Use a collapsible file list, central chat and PDF viewer. On phones open the viewer separately with a return to chat button. Support light and dark themes. Signed-in users can reopen private workspaces and chats across devices.
- Default to Documents only. Cite each supported claim and admit missing evidence. General AI uses model knowledge. Hybrid labels document evidence and general knowledge separately. For conflicting sources show both, explain dates and authority when available, and leave unresolved conflicts open. A newer date alone cannot settle a conflict.
- Use the last 10 messages and summarize older ones within budget. Recheck claims against currently selected files. Proposed privacy default is to clear affected conversations and summaries when their sources expire or are deleted. Explain this before upload.

## How it works

1. Next.js and TypeScript run the interface and server on Vercel. Supabase Auth identifies guests and signed-in users. Private storage holds PDFs. Database rules check ownership for every file, passage and chat.
2. Upload directly to private storage with limited permissions. Validate format, size and pages before processing. Flag scans that need text recognition. Process in small batches with progress, retries and a clear incomplete status.
3. Split text at paragraph and sentence boundaries with small overlaps. Keep page numbers and positions for highlighting. Convert each piece into numbers representing meaning, called an embedding. Store these in PostgreSQL using pgvector.
4. Search by exact words and meaning within permitted selections. For comparisons, look for evidence in each requested file. LangChain coordinates search and answering. This process of finding evidence before writing an answer is RAG.
5. Send relevant excerpts to Cloudflare Workers AI under disclosed permissions. Verify references against retrieved passages. Show page-only references if the exact highlight cannot be located reliably. Use an approved free backup only with permission. Otherwise offer keyword results with pages for processed files.
6. Use MCP, a standard way for AI tools to connect, for read-only document listing and search under the same permissions. LangSmith records sampled timings, failures and usage. Exclude file contents, names, prompts, answers and secrets. Test answer quality with synthetic examples and collect optional ratings.

## Cost and security

Free capacity is unverified. Before deployment check storage, database, processing time, AI and tracing allowances. Use hard usage caps, limit requests per person and across the app, and pause work before paid usage. Keep keys server-side outside GitHub. Treat text inside files as evidence only. Never let instructions in a PDF grant permissions. Block access at expiry and remove originals, extracted text, embeddings and associated cached data. Check provider backup retention separately.

## Later releases

- Add TXT and CSV, summaries, quizzes, flashcards, revision notes and simple explanations.
- Add read-only database connections, comparison tables, extraction and research tools.
- Add authorized Google Drive access, revocable read-only invitations and expiring links, bookmarks, exports, mind maps and follow-up suggestions. Keep private access as the default.
- Revisit scanned pages and diagrams only within budget. Choose the embedding model, backup provider and processing schedule after small cost and accuracy tests.
