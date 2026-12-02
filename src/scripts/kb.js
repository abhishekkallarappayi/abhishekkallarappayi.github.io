// Loads the public knowledge base once per page and builds the BM25 index.
import { buildIndex } from './retrieval.js';

let promise = null;
export function base() { return document.body.dataset.base || '/'; }
export function loadKB() {
  if (!promise) {
    promise = fetch(base() + 'ai/kb.json')
      .then((r) => { if (!r.ok) throw new Error('Knowledge base unavailable (' + r.status + ')'); return r.json(); })
      .then((kb) => ({ ...kb, index: buildIndex(kb.chunks), pageIndex: buildIndex(kb.pages.map((p, i) => ({ id: 'page-' + i, kind: 'page', title: p.title, text: p.text, href: p.href, tags: [] }))) }));
  }
  return promise;
}

/** Escape text before it joins HTML. All retrieved and visitor text goes through this. */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Only allow same-site relative links and https links into hrefs. */
export function safeHref(h) {
  const s = String(h || '');
  return /^(\/|https:\/\/)/.test(s) ? s : '#';
}
