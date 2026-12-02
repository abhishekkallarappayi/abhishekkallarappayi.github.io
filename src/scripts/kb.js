// Loads the public knowledge base once per page and builds the BM25 index.
import { buildIndex } from './retrieval.js';

let promise = null;
export function base() { return document.body.dataset.base || '/'; }

/** Resolve a site path against the deployment base. Normally a no-op; in a relative-path preview build
 *  (data-base starting with ".") it makes paths relative and points directories at index.html. */
export function resolveHref(h) {
  const b = base();
  let s = String(h || '');
  if (!b.startsWith('.')) return s;
  if (s.startsWith('/')) s = b + s.slice(1);
  const [path, hash] = s.split('#');
  const [p0, q] = path.split('?');
  const p1 = p0.endsWith('/') ? p0 + 'index.html' : p0;
  return p1 + (q ? '?' + q : '') + (hash ? '#' + hash : '');
}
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
  const s = resolveHref(h);
  return /^(\/|https:\/\/|\.\.?\/)/.test(s) ? s : '#';
}
