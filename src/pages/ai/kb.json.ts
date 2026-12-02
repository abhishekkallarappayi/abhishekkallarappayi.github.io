// Public knowledge base for the assistant, command palette and job matcher. Rebuilt on every build.
import type { APIRoute } from 'astro';
import { data, knowledgeBase, hrefFor, titleFor } from '../../lib/data';
import { url } from '../../lib/site';

export const GET: APIRoute = async () => {
  const d = await data();
  const chunks = await knowledgeBase();
  const pages = [
    ['Home', '/', 'Overview, featured publication and research themes'],
    ['About', '/about/', 'Biography, research journey, principles, skills'],
    ['Research', '/research/', 'Research themes'],
    ...d.research.map((r) => [r.data.title, `/research/${r.id}/`, r.data.short]),
    ['Publications', '/publications/', 'Searchable publication library with BibTeX'],
    ...d.publications.map((p) => [p.data.title, `/publications/${p.id}/`, `${p.data.venue}, ${p.data.year}`]),
    ['Projects', '/projects/', 'Project case studies'],
    ...d.projects.filter((p) => p.data.depth === 'case-study').map((p) => [p.data.title, `/projects/${p.id}/`, p.data.summary]),
    ['Teaching', '/teaching/', 'Teaching experience and recognition'],
    ['Talks and conferences', '/talks/', 'Conferences and academic events'],
    ['Career timeline', '/timeline/', 'Education, roles, publications and events by date'],
    ['CV', '/cv/', 'Structured, printable CV'],
    ['Writing', '/blog/', 'Technical and research writing'],
    ['Contact', '/contact/', 'Email and profiles'],
    ['AI Lab', '/lab/', 'Interactive AI and machine-learning experiences'],
    ['Portfolio assistant', '/lab/assistant/', 'Ask questions answered from verified content'],
    ['Research knowledge graph', '/lab/graph/', 'How questions, methods, data and findings connect'],
    ['Forecasting playground', '/lab/forecasting/', 'Horizons, noise, seasonality and prediction intervals'],
    ['Icing and power simulator', '/lab/icing/', 'Simplified simulation of icing and power loss'],
    ['Skills-to-job matcher', '/lab/matcher/', 'Compare a job description with verified evidence'],
    ['Professional brief', '/lab/brief/', 'A printable profile built from verified facts'],
    ['AI transparency', '/lab/transparency/', 'How the AI features work, with a retrieval inspector'],
  ].map(([title, path, text]) => ({ title, href: url(path), text }));
  const skills = await Promise.all(d.skills.map(async (s) => ({
    id: s.id, name: s.data.name, group: s.data.group, level: s.data.level, aliases: s.data.aliases,
    evidence: await Promise.all(s.data.evidence.map(async (e) => ({ id: e, href: await hrefFor(e), title: await titleFor(e) }))),
  })));
  const quals = [
    ...d.education.map((e) => ({ id: e.id, title: `${e.data.qualification}, ${e.data.institution}`, detail: e.data.result ?? (e.data.end ? '' : 'in progress, submission expected December 2026'), href: url('/cv/#education') })),
    { id: 'afhea', title: 'Associate Fellow of the Higher Education Academy', detail: 'Advance HE', href: url('/teaching/') },
  ];
  const pubs = d.publications.map((p) => ({ id: p.id, title: p.data.title, type: p.data.type, href: url(`/publications/${p.id}/`) }));
  const body = { version: 1, generated: new Date().toISOString(), chunks, pages, skills, quals, pubs };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
};
