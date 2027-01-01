# Data Hub AI Engine checklist

Planning draft. All implementation tasks are pending.

For each task, explain the idea in plain language, build one small change, test it and review the code. Save verified changes in GitHub. Verify milestones on Vercel within the free budget. Record lessons, remaining issues and the next step for future sessions.

- [ ] 1. Prepare two invented PDFs and expected answers. Include a question requiring both files, a missing fact and conflicting dates. Learn how to measure accuracy.
- [ ] 2. Check free limits and choose providers. Show that exhausted quotas pause processing without paid requests.
- [ ] 3. Set up private workspaces and login. Confirm a second account and a separate guest cannot read the first user's files or chats.
- [ ] 4. Build upload and text extraction. Test the size and page boundaries, scanned files, a failed upload and a retry without duplicate passages.
- [ ] 5. Split text and store embeddings. Confirm every passage leads back to its original page.
- [ ] 6. Combine keyword and meaning searches. Verify exact dates, differently worded questions and evidence from both PDFs.
- [ ] 7. Connect LangChain and the chat interface. Check all three answer modes, follow-ups, conflict handling, clickable citations and mobile navigation.
- [ ] 8. Add read-only MCP tools. Verify they cannot access unselected files. Test that switching files prevents earlier chat content from becoming evidence.
- [ ] 9. Check expiry and manual deletion with shortened test timers. Confirm old links, search results and chat memory cannot recover removed content.
- [ ] 10. Add privacy-safe LangSmith monitoring, feedback and sample evaluations. Verify no private text appears in traces. Test backup and search-only behavior.
- [ ] 11. Review security, accessibility, accuracy and usage. Repeat the two-PDF demo on the deployed site and document results.
