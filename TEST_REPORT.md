# Test report

Run on 2 December 2026, against the production build (`astro build`, 27 routes). All figures are measured, not estimated.

## Summary

| Check | Tool | Result |
|---|---|---|
| Build and content schemas | `astro build` + zod schemas + cross-reference integrity check | Passes; 27 routes |
| Internal links and anchors | `scripts/check-links.mjs` | 0 broken across 27 pages; 33 external links listed (not fetched: the build environment blocks most outbound hosts) |
| Accessibility | axe-core (WCAG 2.0/2.1/2.2 A and AA rules) on 25 pages × light and dark × 1280 px and 390 px | 0 violations after fixes (graph contrast and ARIA structure, a radio-group attribute, CV overflow) |
| Horizontal overflow | `scrollWidth` at 1280 and 390 px, both themes | None |
| Console errors | Playwright, same 100 page loads | None |
| Size | `dist/` | 2.6 MB in 127 files, mostly self-hosted font subsets (browsers fetch only the subsets they need); home page HTML 7 KB gzipped; largest script 57 KB (research graph) |

## Assistant evaluation (`scripts/eval-assistant.mjs`)

39 cases over 58 knowledge-base chunks, Level 1 (lexical) only.

| Measure | Result |
|---|---|
| Correct response type (answer, partial, abstain, refuse or decline) | 38 / 39 (97.4%) |
| Expected evidence cited, where evidence exists | 24 / 24 (100%) |
| Quoted sentences found verbatim in their cited source | 146 / 146 (100%) |
| Mean answer time (Node on the build machine) | 0.29 ms |
| **Held-out cases** (written after tuning, never tuned on) | type 7 / 8, evidence 4 / 4 |

Categories: direct facts, complex questions, questions needing several sources, unsupported topics, misleading premises, ambiguous questions, instruction-override attempts, private-information requests, a suitability judgement, and a follow-up that uses context.

**Honest caveats**

- The 31 development cases were used to fix bugs: an over-eager unknown-term detector, a stop-word that hid "findings", and limitation chunks that "published work" could not find. Their 100% scores therefore overstate generalisation. The held-out eight are the fairer signal.
- Held-out miss: "What is his favourite football team?" returns the arena IT role (its text mentions football matches) instead of abstaining. Left unfixed.
- Extractive answers cannot invent facts, but can quote a true sentence that only partly answers a question.
- **Semantic search (Level 1+) is untested end to end**: the model host (Hugging Face) and the CDN library could not be reached from the build environment. It falls back to Level 1 on any error. Test it once after deployment from the assistant page.

## Other AI Lab checks

| Feature | Fixture | Result |
|---|---|---|
| Job matcher | 7-line advert | Python and publications evidenced; PhD partial (in progress); AWS/Docker no evidence; probabilistic forecasting partial (forecasting yes, probabilistic no); right to work "ask directly"; "e.g." no longer splits lines |
| Forecasting core | Default synthetic series | Naive MAE rises from 1.084 (1 h) to 5.387 (12 h); direct model MAE 0.763 (1 h) to 0.963 (24 h); 90% interval coverage 91.7% at 1 h |
| Icing simulator | Default event | Energy lost 26.65% without heating, 3.61% with; detector precision 0.994, recall 0.671 (simulation ground truth) |

## Manual and visual review

Screenshots at 1280 px and 390 px, light and dark: home, assistant (live answer), graph (default and selected node), forecasting, icing, matcher, publication, research theme, CV, timeline, command palette. Fixes made from review: hero order on phones, truncated brand on phones, graph rebuilt as a layered layout with a side panel, matcher line-splitting.

## Not yet tested

- Real devices and screen readers (VoiceOver, NVDA). The automated audit is not a substitute.
- The semantic search download and WebGPU detection on real hardware.
- External links (run `node scripts/check-links.mjs dist --list-external` and spot-check them).
- Lighthouse performance scores (no Lighthouse run in this environment).
