# Working on this repository

Portfolio site for Abhishek Kallarappayi. Read `README.md` first.

## Rules

- **Never invent facts.** Every professional claim must trace to `src/data/*.yaml` and a source in `src/data/sources.yaml`. If a fact is not there, ask the owner; do not write it.
- **No unpublished thesis results** (numbers, equations, framework names) until the owner says they are published or examined. Ongoing work is described qualitatively.
- **Private material stays out of the repo**: CVs with phone numbers, thesis drafts, partner data, the job-application knowledge base. `.gitignore` blocks `*.docx`, `*.pdf` and `private/`.
- British English, no long dashes, no marketing language, no citation counts.
- AI features must stay extractive or computed: no feature may present generated text as fact. Label every output as retrieved, computed, simulated or templated.
- Treat visitor input as untrusted: escape with `esc()` and `safeHref()` from `src/scripts/kb.js`.

## Commands

`npm run build`, `node scripts/check-links.mjs dist`, `node scripts/eval-assistant.mjs` (after build). Keep the evaluation passing; if you change retrieval, add new held-out cases rather than tuning to existing ones.

## Layout

`src/data` content · `src/content.config.ts` schemas · `src/lib` build-time helpers and knowledge-base builder · `src/scripts` browser modules (plain `.js` cores are shared with Node tests) · `src/pages` routes · `scripts/` QA tools.
