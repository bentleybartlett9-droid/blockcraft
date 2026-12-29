import assert from 'node:assert';
import { releaseFrom, faceBall } from './duel.js';
import * as P from './physics.js';
// An arm coming over at `speed` m/s, wrist turning at w rad/s about the line of the pitch.
const log = (speed, w, n = 12, dt = 1 / 72) => Array.from({ length: n }, (_, i) => { const t = i * dt, a = speed / 0.7 * (t - (n - 1) * dt) + 0.1, h = w * t / 2; return { t, p: { x: 0.8, y: 1.45 + Math.cos(a) * 0.7, z: -19.4 + Math.sin(a) * 0.7 }, q: { x: 0, y: 0, z: Math.sin(h), w: Math.cos(h) } }; });
for (const s of [4, 7, 10, 13]) { const r = releaseFrom(log(s, 0), 'pace'); console.log('hand', s, 'm/s ->', (r.speed * 3.6).toFixed(0), 'km/h, spin', (releaseFrom(log(s, 0), 'spin').speed * 3.6).toFixed(0)); assert(r.turn === 0 && r.swing === 0); }
for (const w of [-14, -7, 7, 14]) { const a = releaseFrom(log(6, w), 'spin'), b = releaseFrom(log(9, w), 'pace'); console.log('wrist', w, 'turn', a.turn.toFixed(2), 'swing', b.swing.toFixed(2)); assert(Math.sign(a.turn) === -Math.sign(w) && Math.sign(b.swing) === -Math.sign(w)); }
assert(releaseFrom(log(1, 0), 'pace') === null); assert(releaseFrom([], 'pace') === null);
const F = [[25, 30], [60, 27], [-62, 28], [-22, 30]].map(([a, r]) => ({ x: Math.sin(a / 57.3) * r, z: -Math.cos(a / 57.3) * r }));
for (const lv of Object.keys(P.LEVELS)) for (let i = 0; i < 3000; i++) { const d = { kind: i % 2 ? 'spin' : 'pace', speed: 17 + Math.random() * 24, length: 0.9 + Math.random() * 12, turn: Math.random() * 4 - 2, swing: Math.random() * 8 - 4, arrive: { x: Math.random() * 3 - 1.5, y: Math.random() * 2.5, t: 0.6 } }, s = faceBall(d, lv, Math.random() * 6, F); assert(['block', 'drive', 'pull', 'leave'].includes(s.clip)); if (s.contact) assert(Object.values(s.v).every(Number.isFinite) && Math.hypot(s.v.x, s.v.y, s.v.z) < 48); }
import { TRICKS, tasteOf, suits, landed, trickAfter } from './bowling.js';
{ const names = Array.from({ length: 200 }, (_, i) => 'Bat ' + i), n = {}; for (const x of names) { const t = tasteOf(x); assert(t.hates !== t.loves); assert.deepEqual(t, tasteOf(x)); n[t.hates] = (n[t.hates] || 0) + 1; } assert(Object.keys(n).length === 7); // everybody the same each time, and all kinds of them
  for (const k of ['pace', 'spin']) { let id = 'wrist'; const seen = new Set(); for (let i = 0; i < 9; i++) { id = trickAfter(k, id, true); seen.add(id); } assert(seen.size === Object.keys(TRICKS[k]).length + 1); }
  assert(suits({ length: 9, swing: 0, turn: 0, line: 0 }, { hates: 'short', loves: 'yorker' }) === -1); assert(landed({ length: 6.05, line: 0, want: { length: 6, line: 0.05 } }) === 'right on the spot'); assert(landed({ length: 9, line: 0, want: { length: 6, line: 0 } }) === 'way too short'); }
console.log('ALL OK');
