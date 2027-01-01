# DataHub AI Engine

Local prototype. Use Node 24, run `npm ci` and `npm run dev`, then open http://localhost:3000. For production checks run `npm run build`, then `npm start -- -p 3100` and run `npm test` in another terminal with Chromium installed at /usr/bin/chromium.

Try “How do neural networks learn?” and click a page reference. Uploading PDFs replaces the examples. Up to three PDFs, each up to 10 MB and 100 pages. Use selectable text. Refresh clears local files and session history.

- app/page.tsx contains the interactive workspace and PDF canvas.
- app/engine.ts reads text and ranks matching excerpts. The shortcuts show selected passages from each file.
- app/style.css controls layout, mobile navigation and colors.

## Optional services

Use a free Cloudflare Workers AI account with CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN scoped to Workers AI. The opt-in AI control sends a question and up to nine excerpts. LangChain runs the answer and reference checks. The per-instance throttle is best effort. Keep provider billing off.

LANGSMITH_API_KEY enables redacted traces in DataHub AI Engine. Set LANGSMITH_ENDPOINT to the regional endpoint from your workspace if different from the AWS US default. Set LANGSMITH_TRACING=false to disable.

SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY enable email and password sign-in in Settings. Only sb_publishable_ keys are supported. Use the project URL and set the Auth site URL to the production origin. Keep files, answers and bookmarks in memory. Database persistence and semantic search are pending.

Set values in Vercel Production, then redeploy. Never commit credentials. Run node test-services.cjs on Node 24 for offline service checks.
