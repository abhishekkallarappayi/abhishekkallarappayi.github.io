// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// SITE_URL and BASE_PATH are set in CI (see DEPLOYMENT.md).
// User site (username.github.io): BASE_PATH="/". Project site: BASE_PATH="/repo-name/".
const site = process.env.SITE_URL || 'https://abhishekkallarappayi.github.io';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  output: 'static',
  integrations: [mdx(), sitemap()],
  markdown: {
    // Astro 7 defaults to the Sätteri processor; maths needs the unified (remark/rehype) processor.
    processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] }),
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
});
