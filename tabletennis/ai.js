// The computer players. They stand at -z.
import { H, L, W, TOP, shot, serveShot } from './physics.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
// run: metres a second. think: seconds before they move. miss: how often a comfortable shot goes wrong. pace: how hard they hit. nasty: how far from you they aim. spin: how much. read: how much of your spin they can cope with, in rad/s.
export const FOES = [
  { id: 'reg', name: 'Pop Reg', level: 'easy', run: 1.9, think: 0.27, miss: 0.13, read: 60, pace: [3.9, 4.7], nasty: 0.25, spin: 40, serve: [3.2, 4], about: 'Friendly. Has a cuppa on the go.' },
  { id: 'baz', name: 'Baz Kelly', level: 'club', run: 2.1, think: 0.24, miss: 0.1, read: 110, pace: [4.2, 5.8], nasty: 0.5, spin: 110, serve: [4, 5.2], about: 'King of the shed. Loves a big swing.' },
  { id: 'ravi', name: 'Ravi Sen', level: 'pro', run: 2.9, think: 0.17, miss: 0.06, read: 210, pace: [5.4, 7.4], nasty: 0.7, spin: 210, serve: [4.6, 6.2], about: 'Spins everything. Watch the bat.' },
  { id: 'otto', name: 'Otto Brandt', level: 'pro', run: 3.6, think: 0.12, miss: 0.028, read: 240, pace: [4.2, 5.6], nasty: 0.45, spin: -150, serve: [4, 5], about: 'The Wall. Chops it all back.' },
  { id: 'kai', name: 'Kai Zhou', level: 'legend', run: 4.2, think: 0.1, miss: 0.03, read: 290, pace: [7.4, 10.5], nasty: 0.95, spin: 280, serve: [5.4, 7], about: 'World number one. Blink and it is gone.' },
  // r: where they come in the list, easiest first
  { id: 'stan', r: 0.5, name: 'Stan Perkins', level: 'club', run: 2.4, think: 0.19, miss: 0.05, read: 120, pace: [3.8, 4.6], nasty: 0.3, spin: -30, serve: [3.4, 4.2], kind: 'fielder3', shirt: 0x5b7f3a, trim: 0xf2e6cc, bat: 'sand', about: 'Blocks everything back, nice and slow.' },
  { id: 'milo', r: 1.5, name: 'Milo Reyes', level: 'club', run: 2.6, think: 0.2, miss: 0.095, read: 150, pace: [4.6, 6.6], nasty: 0.55, spin: 130, serve: [5.8, 7.2], kind: 'fielder1', shirt: 0xe23b6f, trim: 0xffffff, bat: 'feather', about: 'Serves like a rocket, then gets the wobbles.' },
  { id: 'yuri', r: 3.5, name: 'Yuri Volk', level: 'pro', run: 3.4, think: 0.13, miss: 0.075, read: 220, pace: [7.6, 10.2], nasty: 0.85, spin: 190, serve: [5, 6.6], kind: 'bowler', shirt: 0x15171c, trim: 0xe23b2e, bat: 'dragon', about: 'Smashes from anywhere. Misses a few.' },
];
export const harder = (f, n) => n ? { ...f, run: f.run * (1 + 0.07 * n), think: f.think * 0.88 ** n, miss: f.miss * 0.75 ** n, pace: f.pace.map(v => Math.min(13, v * (1 + 0.07 * n))), nasty: Math.min(1, f.nasty + 0.1 * n) } : f;
// Playing someone below their own level: they go easier on you. down: how many levels below.
export const softer = (f, down) => down > 0 ? { ...f, miss: f.miss * (1 + 0.8 * down), spin: f.spin * 0.74 ** down, read: f.read * 0.85 ** down, run: f.run * 0.95 ** down, pace: f.pace.map(v => Math.max(3.7, v * 0.9 ** down)), serve: f.serve.map(v => v * 0.94 ** down) } : f;
// Nobody keeps it up forever: every shot after the sixth is a bit harder to get back.
export const tired = (f, shots) => ({ ...f, miss: Math.min(0.4, f.miss + Math.max(0, shots - 6) * 0.012) });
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
  const strain = clamp(m.need / 1.1, 0, 1) * 0.5 + clamp(m.late * 6 + 0.3, 0, 1) * 0.5, load = clamp((Math.abs(m.spin || 0) - foe.read) / 260, 0, 1) * (stay ? 0 : 0.42), fooled = Math.random() < load, wrong = fooled || Math.random() < foe.miss * (0.6 + strain * 2.6), high = m.y > H + 0.42, smash = high && !stay && Math.random() < 0.25 + foe.nasty * 0.6, brave = foe.nasty * (1 - strain * 0.4), far = you > 0 ? -1 : 1;
  let pace = rnd(...foe.pace) * (1 - strain * 0.2) * (smash ? 1.5 : 1), x = stay ? you + rnd(-0.28, 0.34) : Math.random() < 0.25 ? you + rnd(-0.3, 0.3) : you * (1 - brave) * 0.6 + far * rnd(0.15, W - 0.12) * brave + rnd(-0.35, 0.35), z = rnd(0.62, 0.86) + brave * 0.38 * Math.random() + (pace > 6 ? 0.1 : 0); x = clamp(x, 0.1 - W, W - 0.1);
  const short = !stay && !smash && strain < 0.35 && m.y < H + 0.25 && Math.random() < foe.nasty * 0.09; if (short) { z = rnd(0.3, 0.42); pace = 3; } let spin = foe.spin * rnd(0.6, 1.2) * (smash ? 0.4 : 1); if (Math.random() < 0.14 && !smash) spin = -spin * 0.6; if (short) spin = -90; const side = foe.nasty > 0.6 ? rnd(-90, 90) : 0, from = { x: m.bx, y: Math.max(H - 0.2, m.y), z: m.bz }; const how = fooled ? (m.spin < 0 ? 0.8 : 0.2) : Math.random(); // your backspin drags it into the net, your topspin sends it long
  if (wrong && how < 0.45) z = rnd(1.45, 1.8); else if (wrong && how < 0.7) x = Math.sign(x || 1) * rnd(0.82, 1.05); const d = Math.hypot(x - from.x, z - from.z);
  let b = shot(from, { x, z: Math.min(z, 1.3) }, d / pace, spin, side, short ? 0.02 : 0.02 + 0.06 * Math.random()); if (wrong && how < 0.45) { b.vz *= 1.22; b.vy += 0.35; } else if (wrong && how >= 0.7) { b.vy -= rnd(0.7, 1.1); b.vz *= 0.96; } return { b, wrong, fooled, smash, short, spin, x, z };
}
export function serve(foe, from) { const v = rnd(...foe.serve), wrong = Math.random() < foe.miss * 0.35, x = rnd(-0.55, 0.55) * (0.4 + foe.nasty * 0.6), b = serveShot(from, { x, z: rnd(0.6, 0.85) + foe.nasty * 0.3 * Math.random() }, v, clamp(foe.spin * rnd(0.4, 1), -170, 210), foe.nasty > 0.6 ? rnd(80, 190) * (Math.random() < 0.5 ? -1 : 1) : foe.nasty > 0.4 ? rnd(-110, 110) : 0); if (wrong) b.vz *= 0.7; return { b, wrong }; }
export { TOP };
