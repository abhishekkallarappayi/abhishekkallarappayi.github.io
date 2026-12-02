// Icing, power and anomaly simulator. A deliberately simplified, textbook-style model for teaching:
// accretion follows the familiar form "collision efficiency x liquid water content x wind speed",
// on an arbitrary scale. It is not the owner's research model and its numbers are not research results.
import { rng } from './forecast-core.js';

export const STEP_H = 1 / 6; // 10-minute steps

export function powerCurve(v) {
  if (v < 3 || v >= 25) return 0;
  if (v >= 12) return 1;
  return (v ** 3 - 27) / (12 ** 3 - 27);
}

/** Weather: a cold event of given duration, then a return to `after` °C. */
export function weather({ hours = 72, start = 12, duration = 18, temp = -6, wind = 9, lwc = 0.25, after = 2, seed = 3 } = {}) {
  const r = rng(seed); const n = Math.round(hours / STEP_H); const w = [];
  for (let i = 0; i < n; i++) {
    const t = i * STEP_H;
    const inEvent = t >= start && t < start + duration;
    const T = inEvent ? temp : t < start ? temp + 3 : temp + (after - temp) * Math.min(1, (t - start - duration) / 8);
    const V = Math.max(0, wind + 2.2 * Math.sin(t / 5) + 0.8 * r.n());
    const L = inEvent ? Math.max(0, lwc * (0.85 + 0.3 * r.u())) : 0.01;
    w.push({ t, T, V, L });
  }
  return w;
}

export function simulate(w, { ips = false, lossMax = 0.6, seed = 11 } = {}) {
  const r = rng(seed); let I = 0; const out = [];
  for (const s of w) {
    const freeze = Math.min(1, Math.max(0, -s.T / 2));
    let dI = 0.5 * 0.6 * s.L * s.V * freeze;                // arbitrary-scale accretion rate (mm/h)
    if (s.T > 0) dI -= 0.5 * s.T;                            // melting
    let heat = 0;
    if (ips && I > 0.3) { dI = dI * 0.2 - 1.0; heat = 0.03; } // blade heating: slows accretion, removes ice, costs power
    I = Math.max(0, I + dI * STEP_H);
    const clean = powerCurve(s.V);
    const iced = clean * (1 - lossMax * (1 - Math.exp(-I / 2)));
    const net = Math.max(0, iced - (heat && clean > 0 ? heat : 0));
    out.push({ ...s, I, clean, iced, net, heat: heat > 0, measP: Math.max(0, net + 0.02 * r.n()), measV: Math.max(0, s.V + 0.3 * r.n()) });
  }
  return out;
}

/** Residual detector: flag when the rolling mean relative shortfall against the power curve exceeds `thr` in cold weather. */
export function detect(sim, { thr = 0.1, window = 6, coldMax = 1 } = {}) {
  const rel = sim.map((s) => { const exp = powerCurve(s.measV); return exp > 0.05 ? (s.measP - exp) / exp : 0; });
  const flags = sim.map((s, i) => {
    if (i < window - 1 || s.T > coldMax) return false;
    let m = 0; for (let k = i - window + 1; k <= i; k++) m += rel[k];
    return m / window < -thr;
  });
  const truth = sim.map((s) => s.I > 0.3);
  let tp = 0, fp = 0, fn = 0; flags.forEach((f, i) => { if (f && truth[i]) tp++; else if (f) fp++; else if (truth[i]) fn++; });
  const firstTrue = truth.indexOf(true), firstFlag = flags.indexOf(true);
  return { flags, truth, precision: tp + fp ? tp / (tp + fp) : null, recall: tp + fn ? tp / (tp + fn) : null,
    delayH: firstTrue >= 0 && firstFlag >= firstTrue ? (firstFlag - firstTrue) * STEP_H : null };
}

export function energy(sim) {
  const sum = (k) => sim.reduce((s, x) => s + x[k], 0) * STEP_H;
  const clean = sum('clean'), net = sum('net');
  return { clean, net, lostPct: clean ? (100 * (clean - net)) / clean : 0, heatHours: sim.filter((s) => s.heat).length * STEP_H };
}
