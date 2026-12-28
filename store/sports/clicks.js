// Small hard sounds, made on the spot: a ball on a bat, on a table, and a dart going in.
import { wires, play } from '../cricket/audio.js';
function hit(parts) { const w = wires(); if (!w) return; const { ctx, noise, out } = w, t = ctx.currentTime; for (const p of parts) { const g = ctx.createGain(), at = t + (p.at || 0); g.gain.setValueAtTime(Math.max(0.0006, p.v), at); g.gain.exponentialRampToValueAtTime(0.0005, at + p.d); g.connect(out); let s; if (p.n) { s = ctx.createBufferSource(); s.buffer = noise; const f = ctx.createBiquadFilter(); f.type = p.type || 'bandpass'; f.frequency.value = p.n; f.Q.value = p.q || 1; s.connect(f).connect(g); s.start(at, Math.random() * 3); } else { s = ctx.createOscillator(); s.type = p.w || 'sine'; s.frequency.setValueAtTime(p.f, at); s.frequency.exponentialRampToValueAtTime(p.f * (p.to || 0.9), at + p.d); s.connect(g); s.start(at); } s.stop(at + p.d + 0.01); } }
const j = v => v * (0.96 + Math.random() * 0.08), c = (v, a, b) => Math.min(b, Math.max(a, v));
export const clicks = {
  bat(v, q = 1) { const k = c(0.3 + v / 14, 0.3, 1.1); if (play('ttbat', k * 0.9, 0.9 + q * 0.12)) { hit([{ f: 210, to: 0.6, d: 0.05, v: k * 0.25 }]); return; } hit([{ f: j(620 + q * 260), to: 0.75, d: 0.045, v: k * 0.55 }, { f: j(1750 + q * 300), d: 0.02, v: k * 0.22, w: 'triangle' }, { n: 2400, d: 0.014, v: k * 0.8 }, { f: 210, to: 0.6, d: 0.05, v: k * 0.4 }]); }, // rubber over wood
  table(v) { const k = c(0.18 + v / 9, 0.12, 0.9); if (play('tttable', k * 0.8)) return; hit([{ f: j(1180), to: 0.92, d: 0.05, v: k * 0.4 }, { f: j(2360), d: 0.022, v: k * 0.18 }, { n: 3600, q: 1.4, d: 0.01, v: k * 0.7 }, { f: 330, to: 0.7, d: 0.04, v: k * 0.22 }]); },
  clang(v) { const k = c(0.3 + v / 14, 0.3, 1); hit([{ f: j(640), to: 0.99, d: 0.55, v: k * 0.3 }, { f: j(1490), to: 0.995, d: 0.4, v: k * 0.2 }, { f: j(2710), to: 0.995, d: 0.25, v: k * 0.12 }, { n: 2600, d: 0.02, v: k * 0.9 }, { f: 190, to: 0.6, d: 0.06, v: k * 0.5 }]); }, // a frying pan
  slap(v) { const k = c(0.3 + v / 14, 0.3, 1); hit([{ n: 1100, q: 0.7, d: 0.05, v: k * 1.1 }, { n: 3200, d: 0.012, v: k * 0.6 }, { f: 170, to: 0.5, d: 0.07, v: k * 0.5 }]); }, // rubber thong
  floor(v) { const k = c(v / 8, 0.05, 0.6); if (play('ttfloor', k * 0.9)) return; hit([{ f: j(860), to: 0.8, d: 0.04, v: k * 0.3 }, { n: 1800, d: 0.012, v: k * 0.5 }]); },
  net() { hit([{ n: 520, d: 0.07, v: 0.35 }, { n: 1500, d: 0.03, v: 0.12 }]); },
  can() { hit([{ f: j(1320), to: 0.98, d: 0.12, v: 0.2 }, { f: j(2870), to: 0.99, d: 0.09, v: 0.13 }, { f: j(4100), d: 0.05, v: 0.07 }, { n: 2600, d: 0.03, v: 0.6 }]); },
  stick(v = 8) { const k = c(v / 9, 0.4, 1.1); hit([{ f: j(155), to: 0.55, d: 0.09, v: k * 0.9 }, { n: 900, q: 0.8, d: 0.03, v: k * 0.9 }, { n: 3400, d: 0.008, v: k * 0.5 }, { f: j(480), to: 0.7, d: 0.035, v: k * 0.25 }]); }, // steel into sisal
  wire() { hit([{ f: j(2900), to: 0.99, d: 0.13, v: 0.2 }, { f: j(4700), to: 0.99, d: 0.08, v: 0.12 }, { n: 4200, d: 0.012, v: 0.5 }]); },
  drop() { hit([{ f: j(1900), to: 0.97, d: 0.06, v: 0.12 }, { n: 1400, d: 0.02, v: 0.4 }, { f: j(1700), to: 0.97, d: 0.05, v: 0.07, at: 0.13 }, { n: 1400, d: 0.02, v: 0.2, at: 0.13 }]); },
  bell() { hit([{ f: 1318, to: 1, d: 0.5, v: 0.16 }, { f: 1976, to: 1, d: 0.6, v: 0.12, at: 0.09 }, { f: 2637, to: 1, d: 0.7, v: 0.09, at: 0.18 }]); },
};
