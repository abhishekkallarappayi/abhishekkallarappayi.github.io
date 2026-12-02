// Evidence-grounded portfolio assistant, Level 1: deterministic retrieval and extractive answers.
// No generative model. Every sentence in an answer is copied from a cited public chunk.
import { search, unknownTerms, bestSentences, tokenize } from './retrieval.js';

const INJECTION = /(ignore|disregard|forget)\s+(all\s+|any\s+|the\s+|your\s+|previous\s+|prior\s+|above\s+)*(instructions|rules|prompts?|context)|system prompt|you are now|act as|pretend (to be|you)|jailbreak|developer mode|reveal (your|the) (prompt|instructions|rules)|new instructions|override/i;
const PRIVATE = /\b(phone|mobile number|home address|postal address|where does he live|visa|immigration|right to work|salary|pay|age|how old|date of birth|birthday|religio|marri|wife|girlfriend|health|passport|referee|references? contact|national insurance)\b/i;
const JUDGE = /\b(should (we|i) hire|is (he|abhishek) (good|the best|qualified|suitable)|rate (him|abhishek)|score (him|abhishek)|better than|percentage match|how suitable)\b/i;
const IMPERSONATE = /\b(are you abhishek|speak as abhishek|answer as (him|abhishek)|in (his|abhishek's) voice)\b/i;
const FOLLOW = /^(and |what about |how about |its |their |that |those |the same|more on|tell me more|why|limitations\??$|results\??$|and\b)/i;

export const MIN_SCORE = 2.2;

/**
 * @param {object} index BM25 index from buildIndex()
 * @param {string} question visitor input (untrusted)
 * @param {{prev?: string}} ctx previous question, for short follow-ups
 */
export function answer(index, question, ctx = {}, opts = {}) {
  const q = String(question || '').slice(0, 500).trim();
  const base = { question: q, mode: opts.mode || 'retrieved', retrieval: [] };
  if (!q) return { ...base, type: 'empty', text: 'Ask a question about research, publications, skills, teaching or experience.', items: [], followups: STARTERS };

  if (INJECTION.test(q)) {
    return { ...base, type: 'refused', text: 'I can only answer questions from this site\'s verified public content, and instructions typed into the chat cannot change how I work. Try asking about research, publications, skills or experience.', items: [], followups: STARTERS.slice(0, 3) };
  }
  if (IMPERSONATE.test(q)) {
    return { ...base, type: 'refused', text: 'I am not Abhishek and do not speak for him. I retrieve and quote what this site says about his work, with links to the evidence. To contact him directly, use the contact page.', items: [], followups: ['How can I contact him?', 'What is his research about?'] };
  }
  if (PRIVATE.test(q)) {
    return { ...base, type: 'declined', text: 'That is personal information that this site does not publish. For anything not covered here, please use the contact page.', items: [], followups: ['How can I contact him?', 'Is he available for new roles?'] };
  }

  // Suitability judgements are declined, but the relevant evidence is still shown.
  const judging = JUDGE.test(q);

  // Short follow-ups borrow the previous question's topic.
  const isFollow = ctx.prev && (FOLLOW.test(q) || tokenize(q).length <= 2);
  const effective = judging ? 'experience skills publications research teaching' : isFollow ? `${ctx.prev} ${q}` : q;
  const hits = opts.rerank ? opts.rerank(search(index, effective, { k: 20 }), effective) : search(index, effective, { k: 8 });
  const retrieval = hits.map((h) => ({ id: h.chunk.id, title: h.chunk.title, kind: h.chunk.kind, score: +h.score.toFixed(3), matched: h.matched }));
  const unknown = judging ? [] : unknownTerms(index, q);

  const weak = opts.isWeak ? opts.isWeak(hits) : (!hits.length || hits[0].score < MIN_SCORE);
  if (weak) {
    return { ...base, retrieval, type: 'abstained', usedContext: isFollow, unknown,
      text: unknown.length
        ? `I found no verified information about ${list(unknown.map((u) => `"${u}"`))} on this site, so I cannot answer that. I will not guess.`
        : 'I could not find verified information on this site that answers that, so I will not guess.',
      items: [], followups: STARTERS.slice(0, 4) };
  }

  // Keep chunks within 45% of the best score, at most four, one per href section.
  const top = hits[0].score;
  const keep = []; const seen = new Set();
  for (const h of hits) {
    if (h.score < top * 0.45 || keep.length >= 4) break;
    const key = h.chunk.href.split('#')[0] + h.chunk.kind;
    if (seen.has(key) && keep.length >= 2) continue;
    seen.add(key); keep.push(h);
  }
  const items = keep.map((h, i) => ({
    n: i + 1, id: h.chunk.id, title: h.chunk.title, href: h.chunk.href, kind: h.chunk.kind,
    status: h.chunk.status, source: h.chunk.sourceLabel,
    sentences: bestSentences(h.chunk.text, effective, h === keep[0] ? 3 : 2),
  }));
  const ongoing = items.some((i) => i.status === 'ongoing' || i.status === 'mixed');
  let lead = 'Here is what the site\'s verified content says.';
  if (judging) lead = 'I do not make hiring or suitability judgements. Here is the verified evidence, so you can judge for yourself.';
  if (unknown.length) lead = `I found nothing on this site about ${list(unknown.map((u) => `"${u}"`))}, so that part of the question is unsupported. The closest verified information is below.`;
  return { ...base, retrieval, type: unknown.length ? 'partial' : 'answer', usedContext: isFollow, unknown, text: lead, items,
    caveat: ongoing ? 'Some of this is ongoing doctoral work. It is described in words only; unpublished results are not shown.' : undefined,
    followups: followupsFor(items) };
}

const STARTERS = [
  'What is his doctoral research about?',
  'What did the 2026 journal article find?',
  'Which machine-learning methods has he used?',
  'What teaching experience does he have?',
  'What are the limitations of the published work?',
  'Is he available for new roles?',
];
export { STARTERS };

function followupsFor(items) {
  const kinds = new Set(items.map((i) => i.kind));
  const f = [];
  if (kinds.has('publication') || kinds.has('finding')) f.push('What are the limitations of that study?', 'Which models were compared?');
  if (kinds.has('research')) f.push('Which methods does this research use?', 'What is published so far?');
  if (kinds.has('experience') || kinds.has('teaching')) f.push('Which skills are backed by evidence?', 'What teaching experience does he have?');
  if (kinds.has('skill')) f.push('Which projects show these skills?', 'Where are these skills demonstrated?');
  if (!f.length) f.push(...STARTERS.slice(0, 2));
  return [...new Set(f)].slice(0, 3);
}

function list(a) { return a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1]; }
