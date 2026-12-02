// Lexical retrieval (BM25 with field boosts, light stemming and a small domain synonym table).
// Plain ES module so it runs in the browser and in Node (scripts/eval-assistant.mjs).

const STOP = new Set(('a an and are as at be been but by can could did do does for from had has have he her his how i if in into is it its me my of on or our she should so than that the their them then there these they this to was we were what when where which who whom why will with would you your about tell show give any some all also please much many more most just only over very via per up out like does did done cannot ' +
  'abhishek kallarappayi him he his').split(/\s+/));

// Synonyms expand query terms (not documents). Written as plain words; stemmed once at load.
const RAW_SYN = {
  ml: 'machine learning', ai: 'machine learning artificial intelligence', dl: 'deep learning neural', nn: 'neural network',
  neural: 'deep', paper: 'publication article', papers: 'publication article', article: 'publication', publish: 'publication',
  journal: 'publication article', job: 'experience role', jobs: 'experience role', work: 'experience role research', employment: 'experience role',
  career: 'experience education', degree: 'education qualification', degrees: 'education qualification', study: 'education research',
  phd: 'doctoral thesis', doctorate: 'phd thesis', doctoral: 'phd thesis', thesis: 'phd doctoral', uni: 'university',
  tool: 'skills', tools: 'skills', skill: 'skills tools', language: 'python skills', languages: 'python skills', code: 'python skills programming',
  coding: 'python skills programming', programming: 'python skills', teach: 'teaching tutorials laboratory', teaching: 'tutorials laboratory assessment',
  lecturer: 'teaching', contact: 'email', email: 'contact', forecast: 'prediction horizon', forecasting: 'prediction horizon',
  predict: 'forecasting', prediction: 'forecasting', ice: 'icing', icing: 'ice', weather: 'nwp forecast meteorological', nwp: 'weather',
  turbine: 'wind', turbines: 'wind', wind: 'turbine', energy: 'wind renewable', renewable: 'energy wind', results: 'findings f1',
  result: 'findings f1', findings: 'results', find: 'findings results', found: 'findings results', accuracy: 'f1 performance results', performance: 'f1 results', weakness: 'limitations',
  weaknesses: 'limitations', award: 'prize', awards: 'prize', prize: 'award', conference: 'event', conferences: 'event', talk: 'event conference',
  talks: 'event conference', presented: 'conference event', collaborate: 'collaboration partners', collaborators: 'collaboration partners',
  partners: 'collaboration', timeseries: 'time series', sensor: 'scada', sensors: 'scada', method: 'approach methodology',
  methods: 'approach methodology', methodology: 'approach', interpretable: 'physics interpretable', funding: 'royal society',
  funded: 'funding royal society', recognition: 'award prize', qualification: 'education degree', qualifications: 'education degree',
};
const SYN = {};
for (const [k, v] of Object.entries(RAW_SYN)) {
  const key = stem(k);
  SYN[key] = [...new Set([...(SYN[key] || []), ...v.split(' ').map(stem)])].filter((x) => x !== key);
}

export function stem(w) {
  if (w.length <= 3) return w;
  return w
    .replace(/(ational|tional)$/, 'tion')
    .replace(/(ization|isation)$/, 'is')
    .replace(/(iveness|fulness|ousness)$/, '')
    .replace(/(ments?|ings?|ations?|ers?|ies|ied|ed|es|ly|al|ic|s)$/, (m) => (m === 'ies' || m === 'ied' ? 'i' : ''))
    .replace(/e$/, '')
    .slice(0, 8);
}

export function tokenize(text, { keepStop = false } = {}) {
  const raw = String(text).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/time[\s-]series/g, 'timeseries').replace(/cnn-lstm/g, 'cnnlstm').replace(/f1[- ]score/g, 'f1');
  const out = [];
  for (const w of raw.split(/[^a-z0-9.]+/)) {
    const t = w.replace(/^\.+|\.+$/g, '');
    if (!t || (!keepStop && STOP.has(t))) continue;
    if (/^\d+(\.\d+)?$/.test(t) && t.length < 2) continue;
    out.push(stem(t));
  }
  return out;
}

/** Build a BM25 index over chunks. Title and tags are boosted by repetition. */
export function buildIndex(chunks) {
  const docs = chunks.map((c) => {
    const toks = [
      ...tokenize(c.title), ...tokenize(c.title),
      ...tokenize((c.tags || []).join(' ')),
      ...tokenize(c.text),
    ];
    const tf = new Map();
    toks.forEach((t) => tf.set(t, (tf.get(t) || 0) + 1));
    return { len: toks.length, tf };
  });
  const df = new Map();
  docs.forEach((d) => d.tf.forEach((_, t) => df.set(t, (df.get(t) || 0) + 1)));
  const avg = docs.reduce((s, d) => s + d.len, 0) / Math.max(1, docs.length);
  return { chunks, docs, df, avg, N: docs.length };
}

export function expandQuery(q) {
  const base = tokenize(q);
  const terms = new Map();
  base.forEach((t) => terms.set(t, 1));
  base.forEach((t) => (SYN[t] || []).forEach((s) => { if (!terms.has(s)) terms.set(s, 0.45); }));
  return { base, terms };
}

/** Score every chunk; returns [{chunk, score, matched}] sorted, highest first. */
export function search(index, q, { k = 8, kinds = null } = {}) {
  const { terms } = expandQuery(q);
  const k1 = 1.4, b = 0.7;
  const res = [];
  index.docs.forEach((d, i) => {
    const c = index.chunks[i];
    if (kinds && !kinds.includes(c.kind)) return;
    let s = 0; const matched = [];
    terms.forEach((w, t) => {
      const f = d.tf.get(t); if (!f) return;
      const n = index.df.get(t) || 0;
      const idf = Math.log(1 + (index.N - n + 0.5) / (n + 0.5));
      s += w * idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.len / index.avg));
      if (w === 1) matched.push(t);
    });
    if (s > 0) res.push({ chunk: c, score: s, matched });
  });
  res.sort((x, y) => y.score - x.score);
  return res.slice(0, k);
}

// Specific technical terms worth flagging when the knowledge base never mentions them.
const SPECIFIC = new Set(('kubernetes docker aws azure gcp kaggle reinforcement transformer transformers llm llms gpt bayesian causal quantum blockchain ' +
  'react java scala matlab julia rust javascript typescript airflow mlops snowflake databricks bigquery kafka cuda hpc gis cfd shap lidar radar ' +
  'nlp chatbot recommender genomics robotics vision').split(/\s+/));

/** Named entities or specific technical terms in the query that appear nowhere in the knowledge base.
 *  Ordinary words that merely do not occur ("clearly", "unreliable") are not flagged. */
export function unknownTerms(index, q) {
  const words = String(q).replace(/[?.,!;:()"']/g, ' ').split(/\s+/).filter(Boolean);
  const out = [];
  words.forEach((w, i) => {
    const lw = w.toLowerCase();
    if (STOP.has(lw) || lw.length < 3) return;
    const named = (i > 0 && /^[A-Z]/.test(w)) || /[A-Z].*[A-Z]/.test(w.slice(1)) || /\d/.test(w);
    if (!named && !SPECIFIC.has(lw)) return;
    const t = stem(lw);
    if (!index.df.has(t) && !(SYN[t] && SYN[t].some((x) => index.df.has(x)))) out.push(w);
  });
  return out;
}

/** Split text into sentences and score them against the query terms. */
export function bestSentences(text, q, n = 2) {
  const { terms } = expandQuery(q);
  const sents = String(text).split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/).filter((s) => s.length > 20);
  const scored = sents.map((s, i) => {
    const toks = tokenize(s);
    let sc = 0; toks.forEach((t) => { if (terms.has(t)) sc += terms.get(t); });
    return { s, i, sc: sc / Math.sqrt(toks.length + 1) };
  });
  const top = scored.filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, n).sort((a, b) => a.i - b.i);
  return top.length ? top.map((x) => x.s) : sents.slice(0, 1);
}
