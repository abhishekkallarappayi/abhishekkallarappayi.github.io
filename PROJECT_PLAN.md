# Project plan and status

Updated 2 December 2026.

| Phase | Scope | Status |
|---|---|---|
| 1 Foundation | Source inventory, architecture, design system, layout, home, about, content schema | Done |
| 2 Academic and professional | Publications (search, filter, APA, Harvard, BibTeX), research themes (3 pages), projects (case study and brief), teaching, talks, filterable timeline, printable web CV, blog infrastructure (MDX, KaTeX, RSS, tags, reading time), contact, 404, sitemap, robots, Open Graph, JSON-LD (Person, ScholarlyArticle) | Done; CV PDFs await approval |
| 3 Core AI | Knowledge base, Level 1 assistant, command palette (Ctrl+K), visitor modes, research graph | Done; Level 1+ semantic implemented, untested end to end |
| 4 AI Lab | Matcher, brief, forecasting playground (with uncertainty), icing simulator (with anomaly detection), methods-transfer explorer, three-level paper explanations, transparency dashboard and retrieval inspector | Done |
| 5 Review | Axe audit, link check, AI evaluation, screenshots | Done for this pass; independent visual and academic review by the owner pending |
| 6 Deployment | Workflow (manual trigger), docs | Ready; launch awaits owner authorisation |

## Deferred, with reasons

- **Generative assistant (Level 2, WebLLM):** see `DECISIONS.md` #7.
- **Separate explainable-AI explorer:** the brief lists it; not built in this pass. A mathematically honest version (exact Shapley values for a linear model on synthetic data) is the planned approach. Note that XAI is not in the owner's evidenced skills, so the page must stay clearly educational.
- **Downloadable CV variants:** need approved PDFs without the phone number.

## Known issues

- Held-out evaluation: "What is his favourite football team?" returns the arena IT role (its text mentions football matches) instead of abstaining. Lexical overlap; a fix is a minimum-coverage rule for the question's content words. Left unfixed so the reported result stays honest.
- Semantic re-ranking uses the raw question, not the follow-up-expanded one.
