// The computer players. They stand at -z.
import { H, L, W, TOP, shot, serveShot } from './physics.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
// run: metres a second. think: seconds before they move. miss: how often a comfortable shot goes wrong. pace: how hard they hit. nasty: how far from you they aim. spin: how much.
export const FOES = [
  { id: 'reg', name: 'Pop Reg', level: 'easy', run: 1.9, think: 0.27, miss: 0.13, pace: [3.3, 4.3], nasty: 0.25, spin: 40, serve: [3.2, 4], about: 'Friendly. Has a cuppa on the go.' },
  { id: 'baz', name: 'Baz Kelly', level: 'club', run: 2.1, think: 0.24, miss: 0.1, pace: [4.2, 5.8], nasty: 0.5, spin: 110, serve: [4, 5.2], about: 'King of the shed. Loves a big swing.' },
  { id: 'ravi', name: 'Ravi Sen', level: 'pro', run: 2.9, think: 0.17, miss: 0.06, pace: [5.4, 7.4], nasty: 0.7, spin: 210, serve: [4.6, 6.2], about: 'Spins everything. Watch the bat.' },
  { id: 'otto', name: 'Otto Brandt', level: 'pro', run: 3.6, think: 0.12, miss: 0.028, pace: [4.2, 5.6], nasty: 0.45, spin: -150, serve: [4, 5], about: 'The Wall. Chops it all back.' },
  { id: 'kai', name: 'Kai Zhou', level: 'legend', run: 4.2, think: 0.1, miss: 0.03, pace: [7.4, 10.5], nasty: 0.95, spin: 280, serve: [5.4, 7], about: 'World number one. Blink and it is gone.' },
];
export const harder = (f, n) => n ? { ...f, run: f.run * (1 + 0.07 * n), think: f.think * 0.88 ** n, miss: f.miss * 0.75 ** n, pace: f.pace.map(v => Math.min(13, v * (1 + 0.07 * n))), nasty: Math.min(1, f.nasty + 0.1 * n) } : f;
export const REACH = { fh: 0.46, bh: 0.2 };
// The best place along a coming ball to hit it from. end: the half the hitter is on. at: where they are. hand: +1 right, -1 left.
export function meet(f, end, at, o = {}) {
  const { run = 3, think = 0, hand = 1 } = o; let best = null; const i = f.hits.findIndex(h => h.s === end), up = f.hits[i]; if (!up) return null; const end2 = f.hits[i + 1]?.t ?? 9;
  for (const p of f.pts) { if (p.t < up.t + 0.05 || p.t >= end2 || Math.sign(p.z) !== end || p.y < H - 0.22 || p.y > H + 0.75) continue; const d = Math.abs(p.z); if (d < 0.5 || d > 3.4) continue;
    for (const side of ['fh', 'bh']) { const dir = (side === 'fh' ? 1 : -1) * hand * end, x = p.x - dir * REACH[side], z = end * Math.max(L + 0.3, d + 0.32), need = Math.hypot(x - at.x, (z - at.z) * 0.6), late = need / run + think - p.t, cost = Math.max(0, late) * 16 + Math.abs(p.y - H - 0.2) * 1.6 + Math.abs(d - 1.55) * 0.7 + need * 0.25 + (side === 'bh' ? 0.05 : 0); if (!best || cost < best.cost) best = { cost, t: p.t, x, z, y: p.y, side, late, bx: p.x, bz: p.z, need }; } }
  return best;
}
// How they hit it back. m: from meet(). you: the x they think you are at. Returns the ball, and whether it was meant to go wrong.
export function reply(m, you, foe, stay = false) {
  const strain = clamp(m.need / 1.1, 0, 1) * 0.5 + clamp(m.late * 6 + 0.3, 0, 1) * 0.5, wrong = Math.random() < foe.miss * (0.6 + strain * 2.6), high = m.y > H + 0.42, smash = high && !stay && Math.random() < 0.25 + foe.nasty * 0.6, brave = foe.nasty * (1 - strain * 0.4), far = you > 0 ? -1 : 1;
  let pace = rnd(...foe.pace) * (1 - strain * 0.2) * (smash ? 1.5 : 1), x = stay ? you + rnd(-0.28, 0.34) : Math.random() < 0.25 ? you + rnd(-0.3, 0.3) : you * (1 - brave) * 0.6 + far * rnd(0.15, W - 0.12) * brave + rnd(-0.35, 0.35), z = rnd(0.62, 0.86) + brave * 0.38 * Math.random() + (pace > 6 ? 0.1 : 0); x = clamp(x, 0.1 - W, W - 0.1);
  const short = !stay && !smash && strain < 0.35 && m.y < H + 0.25 && Math.random() < foe.nasty * 0.09; if (short) { z = rnd(0.3, 0.42); pace = 3; } let spin = foe.spin * rnd(0.6, 1.2) * (smash ? 0.4 : 1); if (Math.random() < 0.14 && !smash) spin = -spin * 0.6; if (short) spin = -90; const side = foe.nasty > 0.6 ? rnd(-90, 90) : 0, from = { x: m.bx, y: Math.max(H - 0.2, m.y), z: m.bz }; const how = Math.random();
  if (wrong && how < 0.45) z = rnd(1.45, 1.8); else if (wrong && how < 0.7) x = Math.sign(x || 1) * rnd(0.82, 1.05); const d = Math.hypot(x - from.x, z - from.z);
  let b = shot(from, { x, z: Math.min(z, 1.3) }, d / pace, spin, side, short ? 0.02 : 0.02 + 0.06 * Math.random()); if (wrong && how < 0.45) { b.vz *= 1.22; b.vy += 0.35; } else if (wrong && how >= 0.7) { b.vy -= rnd(0.7, 1.1); b.vz *= 0.96; } return { b, wrong, smash, short, spin, x, z };
}
export function serve(foe, from) { const v = rnd(...foe.serve), wrong = Math.random() < foe.miss * 0.35, x = rnd(-0.55, 0.55) * (0.4 + foe.nasty * 0.6), b = serveShot(from, { x, z: rnd(0.6, 0.85) + foe.nasty * 0.3 * Math.random() }, v, clamp(foe.spin * rnd(0.4, 1), -140, 170), foe.nasty > 0.4 ? rnd(-110, 110) : 0); if (wrong) b.vz *= 0.7; return { b, wrong }; }
export { TOP };
