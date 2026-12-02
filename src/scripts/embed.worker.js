// Embedding worker. Loads Transformers.js from a pinned CDN URL only after the visitor consents.
let extractor = null;

self.onmessage = async (e) => {
  const m = e.data || {};
  try {
    if (m.type === 'load') {
      const T = await import(/* @vite-ignore */ m.lib);
      const progress_callback = (p) => self.postMessage({ type: 'progress', status: p.status, file: p.file, loaded: p.loaded, total: p.total, progress: p.progress });
      try {
        extractor = await T.pipeline('feature-extraction', m.model, { dtype: 'q8', progress_callback });
      } catch {
        // Some model repositories have no quantised weights; fall back to full precision.
        extractor = await T.pipeline('feature-extraction', m.model, { dtype: 'fp32', progress_callback });
      }
      self.postMessage({ type: 'ready', model: m.model });
    } else if (m.type === 'embed') {
      if (!extractor) throw new Error('Model not loaded');
      const out = await extractor(m.texts, { pooling: 'mean', normalize: true });
      self.postMessage({ type: 'vectors', id: m.id, vectors: out.tolist() });
    }
  } catch (err) {
    self.postMessage({ type: 'error', id: m.id, message: String(err && err.message ? err.message : err) });
  }
};
