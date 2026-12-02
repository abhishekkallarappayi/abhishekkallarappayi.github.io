// Skills-to-job matcher. Deterministic, local, no scores: each requirement is shown with its evidence or marked unsupported.

// Common job requirements that have no evidence in the owner's verified record. Matched only when no skill alias matches.
const GAPS = ['aws', 'azure', 'gcp', 'google cloud', 'cloud', 'docker', 'kubernetes', 'containers', 'mlops', 'mlflow', 'airflow', 'dbt', 'ci/cd', 'continuous integration',
  'git', 'github', 'version control', 'linux', 'hpc', 'gpu', 'cuda', 'llm', 'llms', 'large language model', 'large language models', 'generative ai', 'rag', 'prompt engineering', 'fine-tuning',
  'bayesian', 'uncertainty quantification', 'probabilistic forecasting', 'probabilistic', 'quantile', 'causal inference', 'reinforcement learning', 'c++', 'java', 'scala', 'matlab',
  'julia', 'rust', 'javascript', 'typescript', 'react', 'snowflake', 'databricks', 'bigquery', 'kafka', 'optimisation', 'optimization', 'operations research', 'gis', 'cfd',
  'digital twin', 'digital twins', 'signal processing', 'control systems', 'electricity markets', 'power markets', 'trading', 'power systems', 'grid', 'solar', 'battery', 'batteries',
  'demand response', 'shap', 'explainable ai', 'xai', 'a/b testing', 'experimentation', 'computer vision production', 'api development', 'rest api', 'microservices',
  'product management', 'agile', 'scrum', 'driving licence', 'security clearance', 'line management', 'grant writing', 'funding applications', 'module leadership', 'lecturing'];

const QUAL = [
  { re: /\b(phd|doctorate|doctoral)\b/i, id: 'phd', partial: true, note: 'PhD in progress; thesis submission expected December 2026.' },
  { re: /\b(master'?s|msc|postgraduate degree)\b/i, id: 'msc', note: 'MSc Data Science, Distinction.' },
  { re: /\b(bachelor'?s|bsc|undergraduate degree|degree in computer science)\b/i, id: 'bsc', note: 'BSc Computer Science.' },
  { re: /\b(fhea|afhea|hea fellowship|higher education academy|pgcert)\b/i, id: 'afhea', note: 'Associate Fellow of the Higher Education Academy.' },
];
const PUBS = /\b(publications?|peer[- ]reviewed|publish(ed|ing)?|journal articles?|track record of research)\b/i;
const RIGHT = /\b(right to work|visa|sponsorship|work permit|eligib(le|ility) to work)\b/i;
const PRESENT = /\b(present(ing|ations?)?|public speaking|conference talks?)\b/i;
const ESSENTIAL = /\b(essential|required|must|minimum|you will have|you have)\b/i;
const DESIRABLE = /\b(desirable|nice to have|preferred|advantageous|bonus|ideally|plus)\b/i;

function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'); }
function has(text, term) { return new RegExp(`(^|[^a-z0-9+#])${escRe(term)}($|[^a-z0-9+#])`, 'i').test(text); }

export function splitRequirements(jd) {
  return String(jd).slice(0, 20000)
    .split(/\r?\n|(?<!\b(?:e\.g|i\.e|etc|vs|incl)\.)(?<=[.;])\s+(?=[A-Z])|\s[•·▪●◦]\s|^\s*[-*]\s+/m)
    .flatMap((l) => l.split(/\s[•·▪●◦]\s/))
    .map((l) => l.replace(/^[\s\-*•·▪●◦\d.)]+/, '').trim())
    .filter((l) => l.length >= 12 && l.length <= 400 && /[a-z]/i.test(l));
}

/** @returns {{rows: object[], counts: object}} */
export function match(jd, kb) {
  const rows = [];
  let section = null;
  for (const line of splitRequirements(jd)) {
    if (/^(essential|required)/i.test(line) && line.length < 40) { section = 'essential'; continue; }
    if (/^(desirable|preferred|nice to have)/i.test(line) && line.length < 40) { section = 'desirable'; continue; }
    const priority = DESIRABLE.test(line) ? 'desirable' : ESSENTIAL.test(line) ? 'essential' : section;
    const ev = [];
    const seen = new Set();
    for (const s of kb.skills) {
      const hit = s.aliases.find((a) => has(line, a));
      if (hit && !seen.has(s.id)) { seen.add(s.id); ev.push({ kind: 'skill', term: hit, name: s.name, level: s.level, evidence: s.evidence }); }
    }
    for (const q of QUAL) {
      if (q.re.test(line)) { const Q = kb.quals.find((x) => x.id === q.id); if (Q) ev.push({ kind: 'qualification', term: line.match(q.re)[0], name: Q.title, level: q.partial ? 'in-progress' : 'demonstrated', note: q.note, evidence: [{ id: Q.id, href: Q.href, title: Q.title }] }); }
    }
    if (PUBS.test(line)) {
      const p = kb.pubs.filter((x) => x.type === 'journal-article');
      ev.push({ kind: 'publication', term: line.match(PUBS)[0], name: `${p.length} peer-reviewed journal article${p.length === 1 ? '' : 's'} (first author) and 1 conference abstract`, level: 'demonstrated', evidence: kb.pubs.map((x) => ({ id: x.id, href: x.href, title: x.title })) });
    }
    const gaps = GAPS.filter((g) => has(line, g) && !ev.some((e) => e.term && e.term.toLowerCase() === g));
    let note = null;
    if (RIGHT.test(line)) note = 'Right to work is not covered on this site. Please ask directly.';
    if (PRESENT.test(line)) note = 'No conference presentations are recorded; teaching support involved explaining technical material in labs and tutorials.';
    let status;
    if (RIGHT.test(line)) status = 'ask';
    else if (ev.some((e) => e.kind === 'qualification' && e.level === 'in-progress')) status = 'partial';
    else if (ev.some((e) => e.level === 'demonstrated')) status = gaps.length ? 'partial' : 'evidenced';
    else if (ev.length) status = 'partial';
    else if (gaps.length || PRESENT.test(line)) status = 'unsupported';
    else status = 'unassessed';
    rows.push({ text: line, priority, status, evidence: ev, gaps, note });
  }
  const counts = rows.reduce((c, r) => ((c[r.status] = (c[r.status] || 0) + 1), c), {});
  return { rows, counts };
}
