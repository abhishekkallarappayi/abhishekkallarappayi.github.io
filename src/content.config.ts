// Schema-validated content. A build fails if any data file breaks its schema.
import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

const source = z.string();
const link = z.object({ label: z.string(), url: z.string().url() });
const ym = z.union([z.number().int(), z.string().regex(/^\d{4}(-\d{2})?$/)]);

const profile = defineCollection({
  loader: file('src/data/profile.yaml'),
  schema: z.object({
    name: z.string(), givenName: z.string(), familyName: z.string(),
    role: z.string(), affiliation: z.string(), centre: z.string(),
    positioning: z.string(), headline: z.string(), statement: z.string(),
    availability: z.string(), location: z.string(), email: z.string().email(),
    photo: z.string().nullable(), photoSmall: z.string().optional(), photoAlt: z.string().optional(), links: z.array(link),
    bio: z.array(z.string()),
    journey: z.array(z.object({ period: z.string(), text: z.string() })),
    principles: z.array(z.object({ title: z.string(), text: z.string(), source })),
    source,
  }),
});

const sources = defineCollection({
  loader: file('src/data/sources.yaml'),
  schema: z.object({ label: z.string(), url: z.string().url().optional(), public: z.boolean(), checked: z.coerce.date() }),
});

const publications = defineCollection({
  loader: file('src/data/publications.yaml'),
  schema: z.object({
    type: z.enum(['journal-article', 'conference-abstract', 'preprint', 'manuscript']),
    status: z.enum(['published', 'accepted', 'submitted', 'in-preparation']),
    title: z.string(), authors: z.array(z.string()).min(1), ownerRole: z.string(),
    year: z.number().int(), date: z.coerce.date(), onlineDate: z.coerce.date().optional(),
    venue: z.string(), volume: z.string().optional(), articleNumber: z.string().optional(),
    pages: z.number().optional(), doi: z.string().optional(), openAccess: z.boolean().optional(),
    licence: z.string().optional(), links: z.array(link).default([]),
    themes: z.array(z.string()), keywords: z.array(z.string()).default([]),
    funding: z.string().optional(), summary: z.string(), abstract: z.string().optional(),
    findings: z.array(z.object({ horizon: z.string(), baseline: z.number(), improved: z.number(), change: z.string() })).optional(),
    findingsMetric: z.string().optional(),
    conclusions: z.array(z.string()).optional(), limitations: z.array(z.string()).optional(),
    explanationsApproved: z.boolean().default(false),
    explanations: z.object({ general: z.string(), technical: z.string(), expert: z.string() }).optional(),
    source,
  }),
});

const research = defineCollection({
  loader: file('src/data/research.yaml'),
  schema: z.object({
    order: z.number(), title: z.string(), short: z.string(),
    status: z.enum(['published', 'ongoing', 'mixed']), statusNote: z.string(),
    problem: z.string(), motivation: z.string(), approach: z.array(z.string()),
    findings: z.array(z.string()), findingsNote: z.string().optional(),
    contribution: z.string(), implications: z.string(), limitations: z.array(z.string()),
    publications: z.array(z.string()), methods: z.array(z.string()), source,
  }),
});

const experience = defineCollection({
  loader: file('src/data/experience.yaml'),
  schema: z.object({
    category: z.enum(['research', 'teaching', 'industry', 'enterprise']),
    title: z.string(), organisation: z.string(), unit: z.string().optional(),
    start: ym, end: ym.nullable(), basis: z.string().nullable(),
    points: z.array(z.string()), skills: z.array(z.string()).default([]), source,
  }),
});

const education = defineCollection({
  loader: file('src/data/education.yaml'),
  schema: z.object({
    qualification: z.string(), institution: z.string(), unit: z.string().optional(),
    start: z.number(), end: z.number().nullable(), result: z.string().optional(),
    detail: z.string().optional(), supervisors: z.string().optional(), source,
  }),
});

const awards = defineCollection({
  loader: file('src/data/awards.yaml'),
  schema: z.object({
    title: z.string(), body: z.string(), year: z.number().nullable(), date: z.coerce.date().optional(),
    category: z.string(), source,
  }),
});

const events = defineCollection({
  loader: file('src/data/events.yaml'),
  schema: z.object({
    name: z.string(), kind: z.enum(['conference', 'workshop', 'seminar', 'talk', 'poster']),
    start: z.coerce.date(), end: z.coerce.date(), location: z.string().nullable(),
    role: z.string(), publication: z.string().optional(), source,
  }),
});

const projects = defineCollection({
  loader: file('src/data/projects.yaml'),
  schema: z.object({
    depth: z.enum(['case-study', 'brief']), status: z.enum(['completed', 'ongoing', 'experimental', 'proposed']),
    title: z.string(), period: z.string(), context: z.string(), summary: z.string(),
    problem: z.string().optional(), motivation: z.string().optional(), data: z.string().optional(),
    methodology: z.array(z.string()).optional(), implementation: z.string().optional(),
    results: z.array(z.string()).default([]), evaluation: z.string().optional(),
    limitations: z.array(z.string()).optional(), technologies: z.array(z.string()),
    links: z.array(link).default([]), repository: z.string().url().nullable().optional(),
    repositoryNote: z.string().optional(), publications: z.array(z.string()).default([]),
    themes: z.array(z.string()).default([]), source,
  }),
});

const skills = defineCollection({
  loader: file('src/data/skills.yaml'),
  schema: z.object({
    name: z.string(), group: z.string(), level: z.enum(['demonstrated', 'coursework', 'listed']),
    evidence: z.array(z.string()), aliases: z.array(z.string()),
  }),
});

const graph = defineCollection({
  loader: file('src/data/graph.yaml'),
  schema: z.object({
    type: z.enum(['theme', 'question', 'publication', 'method', 'data', 'concept', 'finding']),
    label: z.string(), href: z.string().startsWith('/'), text: z.string(),
    ongoing: z.boolean().optional(), to: z.array(z.object({ id: z.string(), rel: z.string() })),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(), description: z.string(), date: z.coerce.date(),
    updated: z.coerce.date().optional(), tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false), approvedByOwner: z.boolean().default(false),
  }),
});

export const collections = { profile, sources, publications, research, experience, education, awards, events, projects, skills, graph, blog };
