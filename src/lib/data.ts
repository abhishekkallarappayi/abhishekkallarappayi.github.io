// Loads every collection once, checks cross-references, and builds the public knowledge base.
import { getCollection } from 'astro:content';
import { url, ymLabel, range, dateRange, apa, STATUS_LABEL, PUB_TYPE } from './site';

let cache: Awaited<ReturnType<typeof load>> | null = null;

async function load() {
  const [profileC, sources, publications, research, experience, education, awards, events, projects, skills, graph, blogAll] = await Promise.all([
    getCollection('profile'), getCollection('sources'), getCollection('publications'), getCollection('research'),
    getCollection('experience'), getCollection('education'), getCollection('awards'), getCollection('events'),
    getCollection('projects'), getCollection('skills'), getCollection('graph'), getCollection('blog'),
  ]);
  const profile = profileC[0].data;
  // Blog posts appear only when published and approved by the owner.
  const blog = blogAll.filter((p) => !p.data.draft && p.data.approvedByOwner).sort((a, b) => +b.data.date - +a.data.date);
  publications.sort((a, b) => +b.data.date - +a.data.date);
  research.sort((a, b) => a.data.order - b.data.order);

  // Integrity checks: every reference must resolve, or the build fails.
  const ids = new Set([...publications, ...research, ...experience, ...projects, ...awards, ...education, ...events].map((e) => e.id));
  const srcIds = new Set(sources.map((s) => s.id));
  const problems: string[] = [];
  const need = (id: string, where: string) => { if (!ids.has(id)) problems.push(`${where} → unknown id "${id}"`); };
  const needSrc = (id: string, where: string) => { if (!srcIds.has(id)) problems.push(`${where} → unknown source "${id}"`); };
  research.forEach((r) => { r.data.publications.forEach((p) => need(p, `research/${r.id}`)); needSrc(r.data.source, `research/${r.id}`); });
  projects.forEach((p) => { p.data.publications.forEach((x) => need(x, `projects/${p.id}`)); p.data.themes.forEach((x) => need(x, `projects/${p.id}`)); needSrc(p.data.source, `projects/${p.id}`); });
  publications.forEach((p) => { p.data.themes.forEach((x) => need(x, `publications/${p.id}`)); needSrc(p.data.source, `publications/${p.id}`); });
  skills.forEach((s) => s.data.evidence.forEach((x) => need(x, `skills/${s.id}`)));
  events.forEach((e) => { if (e.data.publication) need(e.data.publication, `events/${e.id}`); needSrc(e.data.source, `events/${e.id}`); });
  const gids = new Set(graph.map((g) => g.id));
  graph.forEach((g) => g.data.to.forEach((t) => { if (!gids.has(t.id)) problems.push(`graph/${g.id} → unknown node "${t.id}"`); }));
  if (problems.length) throw new Error('Content integrity check failed:\n' + problems.join('\n'));

  return { profile, sources, publications, research, experience, education, awards, events, projects, skills, graph, blog };
}

export async function data() {
  if (!cache) cache = await load();
  return cache;
}

/** Where an id lives on the site. */
export async function hrefFor(id: string): Promise<string> {
  const d = await data();
  if (d.publications.some((p) => p.id === id)) return url(`/publications/${id}/`);
  if (d.research.some((p) => p.id === id)) return url(`/research/${id}/`);
  const proj = d.projects.find((p) => p.id === id);
  if (proj) return proj.data.depth === 'case-study' ? url(`/projects/${id}/`) : url(`/projects/#${id}`);
  if (d.experience.some((p) => p.id === id)) return url(`/cv/#${id}`);
  if (d.awards.some((p) => p.id === id)) return url(`/cv/#awards`);
  if (d.events.some((p) => p.id === id)) return url(`/talks/#${id}`);
  return url('/');
}

export async function titleFor(id: string): Promise<string> {
  const d = await data();
  const all: { id: string; t: string }[] = [
    ...d.publications.map((p) => ({ id: p.id, t: p.data.title })),
    ...d.research.map((p) => ({ id: p.id, t: p.data.title })),
    ...d.projects.map((p) => ({ id: p.id, t: p.data.title })),
    ...d.experience.map((p) => ({ id: p.id, t: `${p.data.title}, ${p.data.organisation}` })),
    ...d.awards.map((p) => ({ id: p.id, t: p.data.title })),
    ...d.events.map((p) => ({ id: p.id, t: p.data.name })),
  ];
  return all.find((x) => x.id === id)?.t ?? id;
}

export type Chunk = {
  id: string; kind: string; title: string; text: string; href: string;
  source: string; sourceLabel: string; status?: string; tags: string[];
};

/** The public knowledge base: one small, citable chunk per fact group. Built only from public content. */
export async function knowledgeBase(): Promise<Chunk[]> {
  const d = await data();
  const srcLabel = (id: string) => d.sources.find((s) => s.id === id)?.data.label ?? id;
  const P = d.profile;
  const out: Chunk[] = [];
  const add = (c: Omit<Chunk, 'sourceLabel'>) => out.push({ ...c, sourceLabel: srcLabel(c.source) });

  add({ id: 'profile-summary', kind: 'profile', title: 'Who Abhishek is', text: `${P.name} is a ${P.role.toLowerCase()} at ${P.affiliation} (${P.centre}). ${P.statement} ${P.availability}`, href: url('/about/'), source: 'cv', tags: ['about', 'biography', 'summary', 'who', 'role', 'availability'] });
  P.bio.forEach((b, i) => add({ id: `bio-${i}`, kind: 'profile', title: 'Biography', text: b, href: url('/about/'), source: 'cv', tags: ['about', 'biography', 'background'] }));
  P.principles.forEach((p, i) => add({ id: `principle-${i}`, kind: 'profile', title: `Working principle: ${p.title}`, text: p.text, href: url('/about/#principles'), source: p.source, tags: ['philosophy', 'approach', 'methodology'] }));
  add({ id: 'contact', kind: 'contact', title: 'Contact', text: `Email ${P.email}. Profiles: ${P.links.map((l) => l.label).join(', ')}. Based in the ${P.location}.`, href: url('/contact/'), source: 'cv', tags: ['contact', 'email', 'linkedin', 'reach'] });

  for (const p of d.publications) {
    const x = p.data;
    add({ id: `pub-${p.id}`, kind: 'publication', title: x.title, text: `${PUB_TYPE[x.type]} (${STATUS_LABEL[x.status]}, ${x.year}). ${x.ownerRole}. ${apa(p)} ${x.summary}`, href: url(`/publications/${p.id}/`), source: x.source, status: x.status, tags: [...x.keywords, ...x.themes, 'publication', 'paper'] });
    const pubTags = [String(x.year), x.venue, PUB_TYPE[x.type], x.type === 'journal-article' ? 'journal article paper' : 'conference abstract paper'];
    if (x.findings) add({ id: `pub-${p.id}-findings`, kind: 'finding', title: `Findings: ${x.title}`, text: `${x.findingsMetric}: ` + x.findings.map((f) => `at ${f.horizon}, ${f.baseline.toFixed(2)} to ${f.improved.toFixed(2)} (${f.change.toLowerCase()})`).join('; ') + '. ' + (x.conclusions ?? []).join(' '), href: url(`/publications/${p.id}/#findings`), source: x.source, status: x.status, tags: ['results', 'findings', 'f1', 'performance', ...pubTags, ...x.keywords] });
    if (x.limitations) add({ id: `pub-${p.id}-limits`, kind: 'limitation', title: `Limitations: ${x.title}`, text: x.limitations.join(' '), href: url(`/publications/${p.id}/#limitations`), source: x.source, status: x.status, tags: ['limitations', 'generalisation', 'weaknesses', 'published', 'publication', 'paper', 'article', 'study', ...pubTags] });
    if (x.funding) add({ id: `pub-${p.id}-funding`, kind: 'publication', title: `Funding: ${x.title}`, text: x.funding, href: url(`/publications/${p.id}/`), source: x.source, tags: ['funding', 'royal society', 'grant'] });
  }
  for (const r of d.research) {
    const x = r.data;
    add({ id: `theme-${r.id}`, kind: 'research', title: x.title, text: `${x.short} Status: ${x.statusNote} Problem: ${x.problem} Motivation: ${x.motivation}`, href: url(`/research/${r.id}/`), source: x.source, status: x.status, tags: ['research', 'theme', ...x.methods] });
    add({ id: `theme-${r.id}-approach`, kind: 'research', title: `Approach: ${x.title}`, text: x.approach.join(' ') + ' ' + `Contribution: ${x.contribution}`, href: url(`/research/${r.id}/#approach`), source: x.source, status: x.status, tags: ['method', 'methodology', 'approach', ...x.methods] });
    if (x.findings.length) add({ id: `theme-${r.id}-findings`, kind: 'finding', title: `Findings: ${x.title}`, text: x.findings.join(' ') + (x.findingsNote ? ' ' + x.findingsNote : ''), href: url(`/research/${r.id}/#findings`), source: x.source, status: x.status, tags: ['findings', 'results'] });
    else if (x.findingsNote) add({ id: `theme-${r.id}-findings`, kind: 'finding', title: `Findings: ${x.title}`, text: x.findingsNote, href: url(`/research/${r.id}/#findings`), source: x.source, status: x.status, tags: ['findings', 'results', 'unpublished'] });
    add({ id: `theme-${r.id}-limits`, kind: 'limitation', title: `Limitations: ${x.title}`, text: x.limitations.join(' ') + ` Implications: ${x.implications}`, href: url(`/research/${r.id}/#limitations`), source: x.source, status: x.status, tags: ['limitations', 'implications'] });
  }
  for (const p of d.projects) {
    const x = p.data;
    const parts = [x.summary, x.context + '.', x.data ? `Data: ${x.data}` : '', x.results.length ? 'Results: ' + x.results.join(' ') : 'Results are not reported on this site.', `Technologies: ${x.technologies.join(', ')}.`];
    add({ id: `project-${p.id}`, kind: 'project', title: x.title, text: parts.filter(Boolean).join(' '), href: x.depth === 'case-study' ? url(`/projects/${p.id}/`) : url(`/projects/#${p.id}`), source: x.source, status: x.status, tags: ['project', ...x.technologies.map((t) => t.toLowerCase())] });
  }
  for (const e of d.experience) {
    const x = e.data;
    add({ id: `role-${e.id}`, kind: 'experience', title: `${x.title}, ${x.organisation}`, text: `${x.title} at ${x.organisation}${x.unit ? ` (${x.unit})` : ''}, ${range(x.start, x.end)}${x.basis ? `, ${x.basis.toLowerCase()}` : ''}. ${x.points.join(' ')}`, href: url(`/cv/#${e.id}`), source: x.source, tags: ['experience', 'job', 'role', x.category, ...x.skills] });
  }
  for (const e of d.education) {
    const x = e.data;
    add({ id: `edu-${e.id}`, kind: 'education', title: `${x.qualification}, ${x.institution}`, text: `${x.qualification}, ${x.institution}, ${x.start} to ${x.end ?? 'present'}${x.result ? `, ${x.result}` : ''}. ${x.detail ?? ''} ${x.supervisors ? 'Supervisory team: ' + x.supervisors + '.' : ''}`.trim(), href: url('/cv/#education'), source: x.source, tags: ['education', 'qualification', 'degree', 'university'] });
  }
  add({ id: 'awards', kind: 'award', title: 'Awards and recognition', text: d.awards.map((a) => `${a.data.title} (${a.data.body}${a.data.year ? ', ' + a.data.year : ''}).`).join(' '), href: url('/cv/#awards'), source: 'cv', tags: ['awards', 'prizes', 'recognition', 'afhea', 'fellowship'] });
  for (const ev of d.events) {
    const x = ev.data;
    add({ id: `event-${ev.id}`, kind: 'event', title: x.name, text: `${x.name}, ${dateRange(x.start, x.end)}${x.location ? ', ' + x.location : ''}. ${x.role}`, href: url(`/talks/#${ev.id}`), source: x.source, tags: ['conference', 'talk', 'event', x.kind] });
  }
  const groups = [...new Set(d.skills.map((s) => s.data.group))];
  for (const g of groups) {
    const list = d.skills.filter((s) => s.data.group === g);
    add({ id: `skills-${g.toLowerCase().replace(/\W+/g, '-')}`, kind: 'skill', title: `Skills: ${g}`, text: list.map((s) => `${s.data.name} (${s.data.level === 'demonstrated' ? 'demonstrated in work with a verifiable output' : s.data.level === 'coursework' ? 'demonstrated in MSc coursework' : 'listed on CV, no public example yet'})`).join('; ') + '.', href: url('/about/#skills'), source: 'kb', tags: ['skills', 'tools', 'technologies', ...list.flatMap((s) => s.data.aliases)] });
  }
  add({ id: 'teaching-summary', kind: 'teaching', title: 'Teaching', text: `Supported Data Science teaching and assessment at Coventry University from March 2023 to September 2026: Assistant Teaching Fellow (March to May 2023) and Graduate Teaching Assistant (May 2023 to September 2026). Supported laboratory sessions and tutorials in Python, R, statistics and machine learning; marked undergraduate and postgraduate assignments. Associate Fellow of the Higher Education Academy.`, href: url('/teaching/'), source: 'cv', tags: ['teaching', 'education', 'afhea', 'tutor', 'lecturer'] });
  add({ id: 'collaboration', kind: 'collaboration', title: 'Collaborations', text: 'Collaborated with André Bégin-Drolet (Université Laval and Icetek), Patrice Roberge (Icetek) and Charles Godreau (Nergica) in Canada, and with Dr Jonathan Nixon (University of Kent), contributing to a peer-reviewed article and an international conference contribution. Visited Vestas on the Isle of Wight and attended Winterwind 2026 in Sweden.', href: url('/about/#engagement'), source: 'cv', tags: ['collaboration', 'industry', 'partners', 'international', 'canada'] });
  return out;
}

export { ymLabel, range, dateRange };
