# Abhishek Kallarappayi: academic and professional portfolio

A static Astro site with browser-based AI features, built to be hosted free on GitHub Pages.

- **Live (after launch):** https://abhishekkallarappayi.github.io/
- **Stack:** Astro 7 (static output), TypeScript, plain CSS design tokens, MDX blog with KaTeX, d3-force for the graph, optional Transformers.js for semantic search. No backend, no paid services, no API keys.

## Quick start

```bash
npm ci
npm run dev          # http://localhost:4321
npm run build        # static site in dist/
npm test             # build + link check + AI evaluation
```

## Updating content (single source of truth)

All professional facts live in `src/data/*.yaml` and are schema-checked at build (`src/content.config.ts`). Cross-references between files are checked too: a typo in an id fails the build.

| To change | Edit |
|---|---|
| Name, headline, bio, contact, availability | `src/data/profile.yaml` |
| Add a publication | `src/data/publications.yaml` (set `status`: published, accepted, submitted or in-preparation) |
| Research themes | `src/data/research.yaml` |
| Projects and case studies | `src/data/projects.yaml` |
| Jobs and teaching | `src/data/experience.yaml` |
| Degrees, awards, conferences | `education.yaml`, `awards.yaml`, `events.yaml` |
| Skills and evidence | `src/data/skills.yaml` |
| Research graph | `src/data/graph.yaml` |
| Blog post | copy `src/content/blog/_TEMPLATE.mdx`, write, set `approvedByOwner: true` |

The assistant's knowledge base (`/ai/kb.json`), search index, timeline, CV and sitemap are rebuilt from these files automatically. After content changes, run `npm test` and check `src/data/eval-results.json`.

## Documentation

`CONTENT_INVENTORY.md` (what is public), `DESIGN_SYSTEM.md`, `AI_ARCHITECTURE.md`, `DECISIONS.md`, `TEST_REPORT.md`, `DEPLOYMENT.md`, `PROJECT_PLAN.md`, `CLAUDE.md` (instructions for AI assistants working on this repo).
