// node contact.test.mjs: made-up swings, where the right answer is known, with a hand that shakes a bit
import assert from 'node:assert'; import { speedAt } from './contact.js';
const len = a => Math.hypot(...a), ang = (a, b) => Math.acos(Math.min(1, a.reduce((s, q, i) => s + q * b[i], 0) / len(a) / len(b))) * 57.3, bell = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2;
// A swing that starts still and turns quicker and quicker: r metres from the shoulder, w rad/s when it meets the ball, over `up` seconds.
function trial(r, w, up, frames) {
  let eo = 0, en = 0, so = 0, sn = 0; const N = 3000; for (let i = 0; i < N; i++) {
    const h = 1 / 72, u = Math.random(), a = t => { const s = t / up; return w * up * (s * s / 2) * (1 - 0) - w * up / 2; }, at = t => [r * Math.sin(a(t)), 0.3 * r * Math.sin(a(t)), -r * Math.cos(a(t))], P = [], T = []; for (let k = frames - 1; k >= 0; k--) { const t = up + (1 - u) * h - k * h; P.push(at(Math.max(0, t)).map(q => q + bell() * 0.0006)); T.push(t); }
    const e = 1e-5, A = at(up - e), B = at(up + e), real = B.map((q, j) => (q - A[j]) / (2 * e)), H = T.at(-1) - T[0], old = P.at(-1).map((q, j) => (q - P[0][j]) / H), now = speedAt(P, T, u); eo += ang(old, real); en += ang(now, real); so += len(old) / len(real); sn += len(now) / len(real); }
  return { old: +(eo / N).toFixed(1), now: +(en / N).toFixed(1), oldSpeed: +(so / N).toFixed(3), nowSpeed: +(sn / N).toFixed(3) };
}
for (const [n, a] of Object.entries({ tennis: [1.1, 16, 0.2, 4], 'table tennis': [0.6, 14, 0.14, 5], baseball: [1.2, 24, 0.16, 5] })) { const q = trial(...a); if (process.argv[2]) console.log(n, q); assert.ok(q.now < 3 && q.now < q.old / 3, `${n}: ${JSON.stringify(q)}`); assert.ok(Math.abs(q.nowSpeed - 1) < 0.04, `${n}: ${JSON.stringify(q)}`); }
const still = speedAt([[0, 0, 0], [0, 0, -0.2], [0, 0, -0.4], [0, 0, -0.4]], [0, 1 / 72, 2 / 72, 3 / 72], 0.5); assert.ok(len(still) > 8, 'the same place twice'); // a frame that repeats does not kill the shot
console.log('ok contact');
