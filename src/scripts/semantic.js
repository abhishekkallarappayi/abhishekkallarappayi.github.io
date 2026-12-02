// Optional semantic retrieval (Level 1+). Loaded only after explicit consent.
// Transformers.js runs a small sentence-embedding model in a Web Worker; nothing leaves the browser
// except the model and library downloads themselves (from the Hugging Face hub and jsDelivr).
export const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
export const MODEL = 'onnx-community/all-MiniLM-L6-v2-ONNX';
const KEY = 'ak-semantic';

let worker = null, ready = null, seq = 0;
const pending = new Map();
let chunkVecs = null, chunkVecsFor = null;

export function supported() { return typeof Worker !== 'undefined' && typeof WebAssembly === 'object'; }
export function consented() { try { return localStorage.getItem(KEY) === 'on'; } catch { return false; } }
export function isReady() { return !!worker && !!chunkVecs; }

export function enable(onProgress) {
  if (ready) return ready;
  worker = new Worker(new URL('./embed.worker.js', import.meta.url), { type: 'module' });
  ready = new Promise((resolve, reject) => {
    worker.onmessage = (e) => {
      const m = e.data || {};
      if (m.type === 'progress') onProgress?.(m);
      else if (m.type === 'ready') { try { localStorage.setItem(KEY, 'on'); } catch {} resolve(m); }
      else if (m.type === 'vectors') { pending.get(m.id)?.resolve(m.vectors); pending.delete(m.id); }
      else if (m.type === 'error') {
        if (m.id !== undefined && pending.has(m.id)) { pending.get(m.id).reject(new Error(m.message)); pending.delete(m.id); }
        else { ready = null; reject(new Error(m.message)); }
      }
    };
    worker.onerror = (e) => { ready = null; reject(new Error(e.message || 'Worker failed')); };
    worker.postMessage({ type: 'load', lib: LIB, model: MODEL });
  });
  return ready;
}

function embed(texts) {
  const id = ++seq;
  return new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); worker.postMessage({ type: 'embed', id, texts }); });
}

export async function prepare(kb) {
  if (chunkVecs && chunkVecsFor === kb.generated) return;
  const texts = kb.chunks.map((c) => `${c.title}. ${c.text}`.slice(0, 1000));
  const vecs = [];
  for (let i = 0; i < texts.length; i += 16) vecs.push(...(await embed(texts.slice(i, i + 16))));
  chunkVecs = vecs; chunkVecsFor = kb.generated;
}

const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

/** Hybrid re-ranking: lexical BM25 (normalised) blended with cosine similarity. Returns hits with `cos`. */
export async function rerank(kb, lexHits, query) {
  const [qv] = await embed([query]);
  const cos = chunkVecs.map((v) => dot(qv, v));
  const maxBm = Math.max(1e-9, ...lexHits.map((h) => h.score));
  const byId = new Map(lexHits.map((h) => [h.chunk.id, h]));
  const cand = new Set(lexHits.map((h) => h.chunk.id));
  cos.map((c, i) => [c, i]).sort((a, b) => b[0] - a[0]).slice(0, 8).forEach(([, i]) => cand.add(kb.chunks[i].id));
  const out = [...cand].map((id) => {
    const i = kb.chunks.findIndex((c) => c.id === id);
    const lex = byId.get(id);
    const bm = lex ? lex.score / maxBm : 0;
    return { chunk: kb.chunks[i], score: 0.55 * bm + 0.45 * Math.max(0, cos[i]), bm25: lex ? lex.score : 0, cos: cos[i], matched: lex ? lex.matched : [] };
  });
  return out.sort((a, b) => b.score - a.score).slice(0, 8);
}

export async function clearAll() {
  try { localStorage.removeItem(KEY); } catch {}
  worker?.terminate(); worker = null; ready = null; chunkVecs = null;
  if ('caches' in self) for (const k of await caches.keys()) if (/transformers|onnx/i.test(k)) await caches.delete(k);
}
