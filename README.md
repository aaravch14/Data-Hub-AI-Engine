# DataHub AI Engine

Local prototype. Use Node 24, run `npm ci` and `npm run dev`, then open http://localhost:3000. For production checks run `npm run build`, then `npm start -- -p 3100` and run `npm test` in another terminal with Chromium installed at /usr/bin/chromium.

Try “How do neural networks learn?” and click a page reference. Uploading files replaces the examples. Up to three files, with PDFs, each up to 10 MB and 100 pages. Use selectable text. Refresh clears local files and session history.

- app/page.tsx contains the interactive workspace and PDF canvas.
- app/engine.ts reads text and ranks matching excerpts. The shortcuts show selected passages from each file.
- app/style.css controls layout, mobile navigation and colors.

## Optional services

Use a free Cloudflare Workers AI account with CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN scoped to Workers AI. The opt-in AI control sends a question and up to nine excerpts. LangChain runs the answer and reference checks. The per-instance throttle is best effort. Keep provider billing off.

LANGSMITH_API_KEY enables redacted traces in DataHub AI Engine. Set LANGSMITH_ENDPOINT to the regional endpoint from your workspace if different from the AWS US default. Set LANGSMITH_TRACING=false to disable.

SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY enable email and password sign-in in Settings. Only sb_publishable_ keys are supported. Use the project URL and set the Auth site URL to the production origin. Keep files, answers and bookmarks in memory. Database persistence and semantic search are pending.

Set values in Vercel Production, then redeploy. Never commit credentials. Run node test-services.cjs on Node 24 for offline service checks.

### Optional signed-in workspace

Run supabase/setup.sql once in the project's Supabase SQL Editor as database owner. This creates a private table, an authenticated function and a pg_cron cleanup job. No service-role key is needed in Vercel. Sign in before uploading. Settings saves one replacement snapshot per account (up to three PDFs, roughly 10 MB combined with history). Restore it manually after refresh. Delete cloud copy removes the snapshot independently of the local tab. Access ends seven days after each save, with cleanup every 15 minutes. Provider backups may have separate retention. Monitor database usage on the free plan.

### Semantic search

After setup.sql, run supabase/vectors.sql in Supabase SQL Editor. Sign in, enable Cloudflare AI, then enable semantic search. All loaded PDF passages go to Workers AI (BGE small English v1.5, 384 dimensions). Maximum 96 passages per workspace, 24 per embedding batch. The app limits embedding requests to 40 per user and 200 total per database day, including failed provider requests. These limits do not cap other Cloudflare usage. Save workspace to persist the vectors for seven days. Unsaved indexes use browser cosine similarity. Saved indexes use pgvector with browser fallback. Keyword matches are retained. Summaries and comparisons use representative excerpts. Similarity and citation numbers do not guarantee factual accuracy.

### Multi-document retrieval

Keyword ranking gives extra weight to exact numbers. Semantic search merges the keyword and vector rankings with reciprocal rank fusion, taking the highest ranked passage from each matching file before filling remaining slots with distinct pages. The Compare documents shortcut checks that citations cover each represented PDF. This checks citation coverage only. Run node test-rag.cjs and node test-services.cjs for ranking and citation tests.

### CSV files

Upload UTF-8 comma-separated files with a unique header per column. Each CSV supports up to 1 MB, 2,000 data records, 50 columns and 800 characters per formatted row including labels. Quoted commas and embedded line breaks are supported. Row numbers count records beginning with header row 1, ignoring blank lines. Click a row citation to inspect its values. Search and answers use matching samples and cannot guarantee whole-file calculations. The semantic index still has a combined 96-passage limit. Run node test-csv.cjs to check parsing and row lookup.

### Plain text

Upload UTF-8 .txt files up to 1 MB and 10,000 lines. Blank lines count toward line numbers. Search for a phrase or ask “What is on line 3?” and click a citation to inspect the highlighted line. Semantic search keeps its combined limit of 96 passages. Long lines can span several passages. Run node test-txt.cjs for text extraction and citation checks.

### Supabase catalog and MCP

Run supabase/records.sql once as the owner in the existing Supabase project. Only put shared data in public.datahub_catalog. Every authenticated user can read it. In Documents, expand Connect database, optionally enter a substring and import. The first 1,000 ordered rows are searched, returning up to 90 records. A CSV snapshot occupies a separate slot. Removing and importing again refreshes it and removes dependent chats. Cloud saving and optional AI processing apply to the imported copy like other files.

The stateless MCP endpoint POST /api/mcp requires a valid DataHub Supabase bearer token. It exposes only search_catalog with an optional query string. No arbitrary SQL or user-defined hosts. Run node test-mcp.cjs with Node 24 for mock backend checks.

Optional separate Supabase catalog for deliberately public data only: set DATAHUB_CATALOG_URL and DATAHUB_CATALOG_KEY (publishable) on the server and provision the same catalog columns with anonymous SELECT access in that external project. Never grant anonymous access to private records. The supplied SQL uses authenticated-only access for the default same-project setup.
