// Forecasting playground core: synthetic series, three forecasters, empirical prediction intervals.
// Pure functions, so they are unit-testable in Node.

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  const u = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  return { u, n: () => { let a = 0, b = 0; while (a === 0) a = u(); b = u(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b); } };
}

export function generate({ n = 480, level = 20, trend = 0.01, amp = 4, period = 24, noise = 1, phi = 0.5, seed = 7 } = {}) {
  const r = rng(seed); const y = []; let e = 0;
  for (let t = 0; t < n; t++) { e = phi * e + noise * r.n(); y.push(level + trend * t + amp * Math.sin((2 * Math.PI * t) / period) + e); }
  return y;
}

function solve(A, b) {
  const n = b.length; const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c] || 1e-12;
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / d; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((row, i) => row[n] / (row[i] || 1e-12));
}

function features(y, t, h, p, period, n) {
  const x = [1];
  for (let k = 0; k < p; k++) x.push(y[t - k]);
  const w = (2 * Math.PI * (t + h)) / period;
  x.push(Math.sin(w), Math.cos(w), (t + h) / n);
  return x;
}

/** Fit a direct h-step linear model (lags + seasonal harmonics + trend) by ridge-regularised least squares. */
export function fitDirect(y, trainEnd, h, p, period) {
  const rows = [], tgt = [];
  for (let t = p - 1; t + h < trainEnd; t++) { rows.push(features(y, t, h, p, period, y.length)); tgt.push(y[t + h]); }
  const d = rows[0].length; const A = Array.from({ length: d }, () => new Array(d).fill(0)); const b = new Array(d).fill(0);
  rows.forEach((x, i) => { for (let a = 0; a < d; a++) { b[a] += x[a] * tgt[i]; for (let c = 0; c < d; c++) A[a][c] += x[a] * x[c]; } });
  for (let a = 1; a < d; a++) A[a][a] += 1e-3;
  const beta = solve(A, b);
  return (t) => features(y, t, h, p, period, y.length).reduce((s, v, i) => s + v * beta[i], 0);
}

export function makeModel(name, y, trainEnd, h, { p = 6, period = 24 } = {}) {
  if (name === 'naive') return (t) => y[t];
  if (name === 'seasonal') return (t) => y[t + h - period * Math.ceil(h / period)];
  return fitDirect(y, trainEnd, h, p, period);
}

function quantile(a, q) { const s = [...a].sort((x, z) => x - z); const i = (s.length - 1) * q; const lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); }

/** Evaluate one model at horizon h with chronological train/test split and empirical intervals from training residuals. */
export function evaluate(y, { model = 'direct', h = 6, p = 6, period = 24, trainFrac = 0.7, level = 0.9 } = {}) {
  const trainEnd = Math.floor(y.length * trainFrac);
  const f = makeModel(model, y, trainEnd, h, { p, period });
  const start = Math.max(p - 1, period);
  const res = [];
  for (let t = start; t + h < trainEnd; t++) res.push(y[t + h] - f(t));
  const lo = quantile(res, (1 - level) / 2), hi = quantile(res, 1 - (1 - level) / 2);
  const out = []; let ae = 0, se = 0, cov = 0, wid = 0;
  for (let t = trainEnd - 1; t + h < y.length; t++) {
    const yhat = f(t), act = y[t + h];
    out.push({ t: t + h, yhat, lo: yhat + lo, hi: yhat + hi, act });
    ae += Math.abs(act - yhat); se += (act - yhat) ** 2; cov += act >= yhat + lo && act <= yhat + hi ? 1 : 0; wid += hi - lo;
  }
  const n = out.length;
  return { trainEnd, points: out, mae: ae / n, rmse: Math.sqrt(se / n), coverage: cov / n, width: wid / n, nTest: n };
}

export function errorByHorizon(y, opts, maxH = 24) {
  const models = ['naive', 'seasonal', 'direct'];
  return models.map((m) => ({ model: m, mae: Array.from({ length: maxH }, (_, i) => evaluate(y, { ...opts, model: m, h: i + 1 }).mae) }));
}
