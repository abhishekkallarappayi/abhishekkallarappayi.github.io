# Decisions

| # | Decision | Why | Alternatives considered |
|---|---|---|---|
| 1 | **Astro 7, static output** | Content-first, zero JS by default, islands where needed, first-class Markdown and MDX, static export for Pages. Version 7.4.14 checked against the official v7 upgrade guide (Rust compiler, Vite 8). | Next.js static export: heavier runtime for a mostly static site |
| 2 | **Plain CSS tokens, not Tailwind** | Bespoke editorial design with a small token set; no build plugin; easier for the owner to read. | Tailwind (listed as a preference in the brief) |
| 3 | **Self-hosted fonts (Fontsource)** | No third-party requests and no visitor IP sent to Google. | Google Fonts CDN |
| 4 | **YAML content collections plus integrity checks** | One source of truth; schema validation; build fails on dangling ids. | JSON, a headless CMS |
| 5 | **Assistant Level 1 is extractive BM25** | Works everywhere instantly, cannot invent facts, fully testable offline. | Embeddings-only retrieval; generative RAG |
| 6 | **Semantic search opt-in via CDN** | Avoids bundling ONNX Runtime; downloads only with consent; pinned version. | npm bundle; build-time embeddings (model host blocked in build environment) |
| 7 | **No generative model (yet)** | Size and device demands, and the no-invention requirement; documented on the transparency page. | WebLLM opt-in now |
| 8 | **No contact form** | No backend and no data collection; email and LinkedIn instead. | Formspree (third party, collects data) |
| 9 | **Email assembled in the browser** | Light protection from simple scrapers; plain text on the CV for printing. | Plain mailto everywhere |
| 10 | **Manual-trigger deploy workflow** | The brief forbids publishing before authorisation. | Deploy on push |
| 11 | **Private repo until launch** | The site content is public-safe, but should be reviewed before exposure. GitHub Pages on a free plan needs a public repo at launch. | Public from the start |
| 12 | **Thesis described qualitatively** | Owner's instruction (2 Dec 2026): no unpublished results, numbers, equations or framework names. | Full description |
| 13 | **Charts as HTML rows or hand-written SVG** | Exact, accessible, theme-aware, no chart library. | D3 or Plotly for every chart |
| 14 | **No blog posts generated** | Brief §6: no AI-written posts as the owner's work. Infrastructure, RSS and template only. | Seed posts |
| 15 | **Graph text labels `aria-hidden`, nodes are buttons** | Removes duplicate announcements; axe clean; list alternative provided. | `role=img` SVG |
