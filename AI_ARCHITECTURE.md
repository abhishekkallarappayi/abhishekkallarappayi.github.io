# AI architecture

All AI runs in the visitor's browser on public content or synthetic data. There is no server, API key or analytics. The live, visitor-facing version of this document is `/lab/transparency/`.

## Knowledge base

`src/lib/data.ts → knowledgeBase()` turns the schema-validated content into small citable chunks (`/ai/kb.json`, 58 chunks at last build). Each chunk has an id, kind, title, text, page link, source label and status. It is built only from public content, rebuilt on every build, and includes skills (with evidence levels), qualifications and publications for the matcher.

## Portfolio assistant (`src/scripts/assistant-core.js`)

- **Level 1 (always on):** BM25 retrieval (`retrieval.js`: tokenisation, light stemming, a domain synonym table, title and tag boosting, k₁ 1.4, b 0.7). The answer quotes the best sentences from up to four chunks and numbers each source. It abstains below `MIN_SCORE` (2.2). Guards run before retrieval: instruction override (refused), impersonation (refused), private information (declined), suitability judgements (declined, then evidence is shown). Named entities or specific technical terms absent from the knowledge base are reported as unsupported. Short follow-ups reuse the previous question's topic.
- **Level 1+ (opt-in):** `semantic.js` and `embed.worker.js` load Transformers.js 4.3.2 from jsDelivr and `onnx-community/all-MiniLM-L6-v2-ONNX` (q8, falling back to fp32) after explicit consent, show download progress, and blend normalised BM25 with cosine similarity 55:45. Removable from the assistant page. **Untested end to end**: the build environment could not reach the model host. Test after deployment (see `TEST_REPORT.md`).
- **Level 2 (deferred):** generative answers via WebLLM and WebGPU. Deferred because of model size (hundreds of MB to GB), the device requirements, and the need to show that generated text adds nothing beyond the evidence. It should be enabled only as an opt-in that passes `scripts/eval-assistant.mjs`.

## Other features

| Feature | Core | Method |
|---|---|---|
| Command palette | `chrome.ts` | Intent rules (CV, publications about X, projects involving X, evidence for X, theme, contact) plus BM25 over pages and chunks |
| Visitor modes | CSS `order` on `[data-mode]` | Explicit choice, stored locally; nothing hidden |
| Research graph | `lab/graph.astro`, `graph.yaml` | Curated nodes and edges; d3-force layout computed before display |
| Job matcher | `matcher-core.js` | Requirement splitting, skill-alias matching with evidence levels, qualification and publication rules, a gap dictionary; no scores |
| Professional brief | `lab/brief.astro` | Build-time templates from verified facts |
| Forecasting playground | `forecast-core.js` | Synthetic AR(1) plus seasonal series; naive, seasonal naive and direct ridge regression; empirical residual intervals |
| Icing simulator | `icing-core.js` | Textbook-form accretion on an arbitrary scale, a generic power curve, heating, residual-based detector |

## Security notes

Visitor text is never inserted as HTML (`esc()`), links are filtered by `safeHref()`, no generated code runs, retrieval is limited to the public knowledge base, and nothing is sent anywhere. Rule-based guards are not exhaustive; because answers are extractive, a missed injection can only surface public content.
