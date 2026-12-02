// Site chrome: theme, mobile menu, visitor mode and the command palette.
import { loadKB, esc, safeHref, base } from './kb.js';
import { search } from './retrieval.js';

const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string | null) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
};

function initTheme() {
  const btn = document.getElementById('theme-btn');
  if (!btn) return;
  const order = ['system', 'light', 'dark'];
  const label = () => { const t = store.get('ak-theme') || 'system'; btn.setAttribute('aria-label', `Colour theme: ${t}. Change theme`); btn.title = `Theme: ${t}`; };
  label();
  btn.addEventListener('click', () => {
    const cur = store.get('ak-theme') || 'system';
    const next = order[(order.indexOf(cur) + 1) % order.length];
    if (next === 'system') { store.set('ak-theme', null); delete document.documentElement.dataset.theme; }
    else { store.set('ak-theme', next); document.documentElement.dataset.theme = next; }
    label();
    document.dispatchEvent(new CustomEvent('themechange'));
  });
}

function initMenu() {
  const btn = document.getElementById('menu-btn');
  const nav = document.getElementById('site-nav');
  if (!btn || !nav) return;
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    nav.dataset.open = String(open);
  });
}

export function setMode(mode: string | null) {
  if (mode) { store.set('ak-mode', mode); document.documentElement.dataset.mode = mode; }
  else { store.set('ak-mode', null); delete document.documentElement.dataset.mode; }
  document.querySelectorAll<HTMLButtonElement>('[data-set-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setMode === (mode || 'general'))));
  document.dispatchEvent(new CustomEvent('modechange', { detail: mode }));
}

function initModes() {
  const cur = store.get('ak-mode') || 'general';
  document.querySelectorAll<HTMLButtonElement>('[data-set-mode]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.setMode === cur));
    b.addEventListener('click', () => setMode(b.dataset.setMode === 'general' ? null : b.dataset.setMode!));
  });
}

type Item = { kind: string; title: string; sub?: string; href?: string; run?: () => void };

function intents(q: string): Item[] {
  const b = base();
  const s = q.trim();
  const low = s.toLowerCase();
  const out: Item[] = [];
  const topic = (re: RegExp) => { const m = low.match(re); return m ? m[m.length - 1].trim().replace(/[?.!]+$/, '') : ''; };
  if (/\b(download|get|see|open|show)\b.*\bcv\b|^cv$|\bresume\b|\bacademic cv\b/.test(low)) out.push({ kind: 'Action', title: 'Open the CV', sub: 'Structured CV; use Print to save a PDF', href: b + 'cv/' });
  let t = topic(/\b(publications?|papers?|articles?)\b.*?\b(about|on|in|with|using|involving|regarding)\b\s+(.+)/);
  if (t) out.push({ kind: 'Action', title: `Publications about "${t}"`, sub: 'Filter the publication library', href: b + 'publications/?q=' + encodeURIComponent(t) });
  t = topic(/\b(projects?|case stud(y|ies))\b.*?\b(about|on|in|with|using|involving)\b\s+(.+)/);
  if (t) out.push({ kind: 'Action', title: `Projects involving "${t}"`, sub: 'Filter projects', href: b + 'projects/?q=' + encodeURIComponent(t) });
  t = topic(/\b(experience|skills?|evidence)\b.*?\b(relevant to|related to|with|in|using|for)\b\s+(.+)/);
  if (t) out.push({ kind: 'Action', title: `Evidence for "${t}"`, sub: 'Ask the portfolio assistant', href: b + 'lab/assistant/?q=' + encodeURIComponent(`What experience does he have with ${t}?`) });
  if (/\b(explain|summari[sz]e|what is|tell me about)\b.*\b(phd|doctoral|thesis|research)\b/.test(low)) out.push({ kind: 'Action', title: 'Explain the doctoral research', sub: 'Research themes', href: b + 'research/' });
  if (/\b(contact|email|reach|get in touch|linkedin)\b/.test(low)) out.push({ kind: 'Action', title: 'Contact details', href: b + 'contact/' });
  if (/\b(dark|light) (mode|theme)\b/.test(low)) {
    const want = low.includes('dark') ? 'dark' : 'light';
    out.push({ kind: 'Action', title: `Switch to ${want} theme`, run: () => { store.set('ak-theme', want); document.documentElement.dataset.theme = want; } });
  }
  if (/\bjob (description|advert|spec)|\bmatch\b|\bsuitab/.test(low)) out.push({ kind: 'Action', title: 'Compare a job description with the evidence', href: b + 'lab/matcher/' });
  if (s.length > 2) out.push({ kind: 'Ask', title: `Ask the assistant: "${s.slice(0, 80)}"`, sub: 'Answers quote verified content, with sources', href: b + 'lab/assistant/?q=' + encodeURIComponent(s) });
  return out;
}

function initPalette() {
  const dlg = document.getElementById('palette') as HTMLDialogElement | null;
  const input = document.getElementById('pal-input') as HTMLInputElement | null;
  const list = document.getElementById('pal-list');
  const status = document.getElementById('pal-status');
  if (!dlg || !input || !list || !status) return;
  let items: Item[] = []; let sel = 0;

  const open = () => {
    if (typeof dlg.showModal !== 'function') { location.href = base() + 'lab/assistant/'; return; }
    dlg.showModal(); input.value = ''; render(''); input.focus();
    loadKB().catch(() => { status.textContent = 'Search index unavailable. Use the navigation instead.'; });
  };
  document.getElementById('palette-open')?.addEventListener('click', open);
  document.getElementById('pal-close')?.addEventListener('click', () => dlg.close());
  document.querySelectorAll('[data-open-palette]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); open(); }));
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); dlg.open ? dlg.close() : open(); }
    else if (e.key === '/' && !dlg.open && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) { e.preventDefault(); open(); }
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  async function render(q: string) {
    items = intents(q);
    if (q.trim().length > 1) {
      try {
        const kb = await loadKB();
        const pages = search(kb.pageIndex, q, { k: 5 }).map((h: any) => ({ kind: 'Page', title: h.chunk.title, sub: h.chunk.text, href: h.chunk.href }));
        const ev = search(kb.index, q, { k: 6 }).filter((h: any) => h.score > 1.2).map((h: any) => ({ kind: kindLabel(h.chunk.kind), title: h.chunk.title, sub: h.chunk.text.slice(0, 140), href: h.chunk.href }));
        items = [...items.filter((i) => i.kind === 'Action'), ...pages, ...ev, ...items.filter((i) => i.kind === 'Ask')];
      } catch { /* index unavailable: intents only */ }
    } else {
      const b = base();
      items = [
        { kind: 'Page', title: 'Research themes', href: b + 'research/' },
        { kind: 'Page', title: 'Publications', href: b + 'publications/' },
        { kind: 'Page', title: 'CV', href: b + 'cv/' },
        { kind: 'Page', title: 'Portfolio assistant', href: b + 'lab/assistant/' },
        { kind: 'Page', title: 'Skills-to-job matcher', href: b + 'lab/matcher/' },
      ];
    }
    sel = 0; draw();
    status.textContent = q.trim() ? `${items.length} result${items.length === 1 ? '' : 's'}` : 'Suggestions';
  }
  function draw() {
    list!.innerHTML = items.map((it, i) => `<li role="option" id="pal-${i}" aria-selected="${i === sel}" data-i="${i}"><span class="k">${esc(it.kind)}</span><span class="t">${esc(it.title)}</span>${it.sub ? `<span class="s">${esc(it.sub)}</span>` : ''}</li>`).join('');
    input!.setAttribute('aria-activedescendant', items.length ? `pal-${sel}` : '');
    list!.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }
  function go(i: number) {
    const it = items[i]; if (!it) return;
    if (it.run) { it.run(); dlg!.close(); return; }
    if (it.href) location.href = safeHref(it.href);
  }
  let timer: number | undefined;
  input.addEventListener('input', () => { clearTimeout(timer); timer = window.setTimeout(() => render(input.value), 90); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); }
    else if (e.key === 'Enter') { e.preventDefault(); go(sel); }
  });
  list.addEventListener('click', (e) => { const li = (e.target as HTMLElement).closest('li[data-i]') as HTMLElement | null; if (li) go(Number(li.dataset.i)); });
}

function kindLabel(k: string) {
  return ({ publication: 'Publication', finding: 'Finding', limitation: 'Limitation', research: 'Research', project: 'Project', experience: 'Experience', education: 'Education', award: 'Award', event: 'Event', skill: 'Skills', teaching: 'Teaching', profile: 'About', contact: 'Contact', collaboration: 'About' } as Record<string, string>)[k] || 'Evidence';
}

export function initChrome() {
  initTheme(); initMenu(); initModes(); initPalette();
}
