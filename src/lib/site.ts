// Shared helpers: base-aware URLs, dates, citations and BibTeX.
const BASE = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : import.meta.env.BASE_URL + '/';

/** Prefix an internal path with the deployment base path. */
export function url(path = '/'): string {
  if (/^(https?:|mailto:|#)/.test(path)) return path;
  return BASE + path.replace(/^\//, '');
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON = MONTHS.map((m) => m.slice(0, 3));

/** Format 2023, "2023-05" or a Date for display. */
export function ymLabel(v: number | string | Date | null | undefined, short = true): string {
  if (v === null || v === undefined) return 'present';
  if (v instanceof Date) return `${v.getUTCDate()} ${(short ? MON : MONTHS)[v.getUTCMonth()]} ${v.getUTCFullYear()}`;
  const s = String(v);
  const [y, m] = s.split('-');
  return m ? `${(short ? MON : MONTHS)[Number(m) - 1]} ${y}` : y;
}

export function range(start: number | string, end: number | string | null): string {
  return `${ymLabel(start)} – ${ymLabel(end)}`;
}

export function dateRange(a: Date, b: Date): string {
  const sameMonth = a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear();
  if (a.getTime() === b.getTime()) return ymLabel(a);
  if (sameMonth) return `${a.getUTCDate()}–${b.getUTCDate()} ${MON[b.getUTCMonth()]} ${b.getUTCFullYear()}`;
  return `${ymLabel(a)} – ${ymLabel(b)}`;
}

/** Sortable numeric key from a year, year-month or Date. */
export function sortKey(v: number | string | Date | null): number {
  if (v === null) return 999999;
  if (v instanceof Date) return v.getUTCFullYear() * 100 + v.getUTCMonth() + 1;
  const [y, m] = String(v).split('-');
  return Number(y) * 100 + (m ? Number(m) : 1);
}

type Pub = {
  id: string;
  data: {
    type: string; title: string; authors: string[]; year: number; venue: string;
    volume?: string; articleNumber?: string; doi?: string; status: string;
  };
};

function initials(given: string) {
  return given.split(/[\s-]+/).filter(Boolean).map((p) => p[0] + '.').join(' ');
}
function splitName(full: string) {
  const parts = full.trim().split(/\s+/);
  const family = parts.pop() as string;
  return { family, given: parts.join(' ') };
}

/** APA 7 style reference (plain text). */
export function apa(p: Pub): string {
  const a = p.data.authors.map((n) => { const { family, given } = splitName(n); return `${family}, ${initials(given)}`; });
  const authors = a.length > 1 ? a.slice(0, -1).join(', ') + ', & ' + a[a.length - 1] : a[0];
  let s = `${authors} (${p.data.year}). ${p.data.title}.`;
  if (p.data.type === 'journal-article') {
    s += ` ${p.data.venue}`;
    if (p.data.volume) s += `, ${p.data.volume}`;
    if (p.data.articleNumber) s += `, Article ${p.data.articleNumber}`;
    s += '.';
  } else {
    s += ` [Conference abstract]. ${p.data.venue}.`;
  }
  if (p.data.doi) s += ` https://doi.org/${p.data.doi}`;
  return s;
}

/** Harvard style reference (plain text). */
export function harvard(p: Pub): string {
  const a = p.data.authors.map((n) => { const { family, given } = splitName(n); return `${family}, ${initials(given)}`; });
  const authors = a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0];
  let s = `${authors} (${p.data.year}) '${p.data.title}',`;
  if (p.data.type === 'journal-article') {
    s += ` ${p.data.venue}`;
    if (p.data.volume) s += `, ${p.data.volume}`;
    if (p.data.articleNumber) s += `, p. ${p.data.articleNumber}`;
    s += '.';
  } else {
    s += ` ${p.data.venue}.`;
  }
  if (p.data.doi) s += ` doi:${p.data.doi}.`;
  return s;
}

/** BibTeX entry. */
export function bibtex(p: Pub): string {
  const key = p.id.replace(/-/g, '');
  const authors = p.data.authors.map((n) => { const { family, given } = splitName(n); return `${family}, ${given}`; }).join(' and ');
  const isArticle = p.data.type === 'journal-article';
  const lines = [
    `@${isArticle ? 'article' : 'inproceedings'}{${key},`,
    `  author = {${authors}},`,
    `  title = {${p.data.title}},`,
    isArticle ? `  journal = {${p.data.venue}},` : `  booktitle = {${p.data.venue}},`,
    `  year = {${p.data.year}},`,
  ];
  if (p.data.volume) lines.push(`  volume = {${p.data.volume}},`);
  if (p.data.articleNumber) lines.push(`  pages = {${p.data.articleNumber}},`);
  if (p.data.doi) lines.push(`  doi = {${p.data.doi}},`);
  if (!isArticle) lines.push('  note = {Conference abstract},');
  lines[lines.length - 1] = lines[lines.length - 1].replace(/,$/, '');
  lines.push('}');
  return lines.join('\n');
}

export const PUB_TYPE: Record<string, string> = {
  'journal-article': 'Peer-reviewed journal article',
  'conference-abstract': 'Conference contribution',
  preprint: 'Preprint',
  manuscript: 'Manuscript in preparation',
};
export const STATUS_LABEL: Record<string, string> = {
  published: 'Published', accepted: 'Accepted', submitted: 'Submitted', 'in-preparation': 'In preparation',
  ongoing: 'Ongoing', mixed: 'Published and ongoing', completed: 'Completed', experimental: 'Experimental', proposed: 'Proposed',
};

export function readingMinutes(text: string): number {
  return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 220));
}
