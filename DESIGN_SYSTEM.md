# Design system

**Idea:** a research monograph crossed with a field instrument chart. Ruled pages instead of cards, one deep fjord-blue band, real published results drawn as exact charts. No decoration without data behind it.

## Tokens (`src/styles/global.css`)

Colours use CSS `light-dark()`; the theme follows the system until the visitor chooses (stored as `ak-theme`).

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | #ffffff | #0c1218 | page ground |
| `--ink` / `--ink-2` / `--ink-3` | #101820 / #3f4b57 / #5b6874 | #e8eef2 / #b4c1cb / #93a3af | text levels (all meet AA on `--bg`) |
| `--field` | #113a57 | #0f2c42 | the one signature band (home hero) |
| `--data` | #1d6a99 | #74c2e8 | links, data marks |
| `--accent` | #c4421a | #ff8a5c | the one point that matters (improved result, current nav item, focus) |
| `--ok` / `--warn` | #2f6b3a / #8a5a00 | #8ccf98 / #e7b65c | status: published or completed / ongoing |

**Type:** Source Serif 4 (display, 600) and Inter (text), self-hosted via Fontsource, so no requests go to Google. Four sizes: display (clamp 2.5–4.25rem), h2 (1.65–2.3rem), body 17px, small 14px. Measure 68ch.

**Layout:** content to 1200px, gutter `max(5vw, 16px)`; `.split` (label column plus content) for most sections; stacks below 760–900px. Lists are `.ruled` rows with `.entry` (date column plus content), not cards.

**Components:** `.btn` / `.btn.ghost`, `.chip` (pressed or checked state), `.status` (published / ongoing / completed), `.tag`, `.facts` (definition grid), `.note` / `.note.ai`, `.figure`, the F1 dumbbell chart (`F1Dumbbell.astro`, HTML rows, exact values), the command palette (`CommandPalette.astro`).

**Motion:** none by default. The research graph is laid out before display, with no animation. `prefers-reduced-motion` disables transitions.

**Accessibility:** 44px targets, visible focus ring in `--focus`, skip link, ARIA tabs and radio groups, list alternatives for the graph, `role=status` on live results. Axe WCAG 2.2 AA reports no violations (see `TEST_REPORT.md`).

**Avoided on purpose:** gradients, glass effects, rounded card grids, neon, stock imagery, emoji icons, tracked capitals.
