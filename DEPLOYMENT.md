# Deployment

Target: GitHub Pages user site `https://abhishekkallarappayi.github.io/` (free; static; checked against GitHub's published limits: sites up to 1 GB, 100 GB per month soft bandwidth, 10-minute deployment timeout).

## Launch checklist (owner)

1. Review `CONTENT_INVENTORY.md` and the preview; approve or correct the wording.
2. Repository → **Settings → General → Danger zone → Change visibility → Public**. GitHub Pages on a free account needs a public repository.
3. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
4. **Actions → "Build, test and deploy" → Run workflow** on `main`. The workflow builds, checks links, runs the AI evaluation (it fails if results regress), and deploys.
5. Visit the site. On the assistant page, try **Download and enable** semantic search once to confirm the model loads (it could not be tested before deployment).
6. Optional: to deploy on every push, add `push: { branches: [main] }` under `on:` in `.github/workflows/deploy.yml`.

## Configuration

`SITE_URL` and `BASE_PATH` are set in the workflow. For a project site (`/repo-name/`), set `BASE_PATH: /repo-name/`; all internal links use the base-aware `url()` helper.

## Custom domain (later, optional, paid)

Add a `CNAME` file in `public/`, set DNS as GitHub documents, and change `SITE_URL`. No other changes are needed.

## Maintenance

- Content: edit `src/data/*.yaml`, run `npm test`, commit, run the workflow.
- Dependencies: versions are pinned in `package-lock.json`. Update with `npm outdated`, then `npm test`.
- The Transformers.js version is pinned in `src/scripts/semantic.js` (`LIB`).
