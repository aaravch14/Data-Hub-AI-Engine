# DataHub AI Engine

Local prototype. Use Node 24, run `npm ci` and `npm run dev`, then open http://localhost:3000. For production checks run `npm run build`, then `npm start -- -p 3100` and run `npm test` in another terminal with Chromium installed at /usr/bin/chromium.

Try “How do neural networks learn?” and click a page reference. Uploading PDFs replaces the examples. Up to three PDFs, each up to 10 MB and 100 pages. Use selectable text. Refresh clears local files and session history.

- app/page.tsx contains the interactive workspace and PDF canvas.
- app/engine.ts reads text and ranks matching excerpts. The shortcuts show selected passages from each file.
- app/style.css controls layout, mobile navigation and colors.

No remote AI, account, storage or paid service is connected. See PLAN.md for the intended architecture and TASKS.md for release checks. Next milestone is evidence highlighting and tests with conflicting facts before connecting external services.
