// The computer player, and where you need to be. The computer stands at -z.
import { SIDE, HALF, future, shot, boxSide, ball } from './physics.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
// net: how often they follow a good shot in to the net. run: metres a second. think: seconds before they move. miss: how often a comfortable shot goes wrong. pace: how hard they hit. nasty: how far from you they aim. serve: how fast.
export const FOES = [
  { id: 'ollie', name: 'Ollie Tran', level: 'easy', run: 4.1, think: 0.42, miss: 0.1, pace: [12.5, 16.5], nasty: 0.28, serve: [17, 22], net: 0.04, first: 0.78, drop: 0, about: 'Friendly, but gets more back now.' },
  { id: 'marcus', name: 'Marcus Webb', level: 'club', run: 4.9, think: 0.33, miss: 0.1, pace: [15, 20], nasty: 0.52, serve: [27, 34], net: 0.22, first: 0.72, drop: 0.03, about: 'Club champion. Moves you side to side.' },
  { id: 'nico', name: 'Nico Duarte', level: 'pro', run: 5.7, think: 0.25, miss: 0.088, pace: [18.5, 25], nasty: 0.68, serve: [33, 43], net: 0.3, first: 0.68, drop: 0.09, about: 'Big forehand and sneaky drop shots.' },
  { id: 'boris', name: 'Boris Stone', level: 'pro', run: 7, think: 0.18, miss: 0.052, pace: [16, 20.5], nasty: 0.4, serve: [32, 40], net: 0.06, first: 0.85, drop: 0.02, about: 'The Wall. Gets everything back.' },
  { id: 'viktor', name: 'Viktor Hale', level: 'legend', run: 7.4, think: 0.15, miss: 0.04, pace: [24.5, 34], nasty: 0.97, serve: [48, 60], net: 0.38, first: 0.68, drop: 0.08, about: 'World number one.' },
  // r: where they come in the list, easiest first
  { id: 'gus', r: 0.5, name: 'Gus Barker', level: 'club', run: 4.6, think: 0.34, miss: 0.1, pace: [13, 17], nasty: 0.45, serve: [22, 28], net: 0.1, first: 0.8, drop: 0.42, kind: 'fielder6', shirt: 0xc9772b, trim: 0xfff0d0, racket: 'pan', about: 'Drop shots, all day long.' },
  { id: 'theo', r: 1.5, name: 'Theo Marsh', level: 'club', run: 4.7, think: 0.36, miss: 0.11, pace: [16, 21], nasty: 0.45, serve: [44, 55], net: 0.12, first: 0.6, drop: 0.02, kind: 'fielder1', shirt: 0x7a2be0, trim: 0xffd23c, racket: 'neon', about: 'A huge serve. Get it back and you are in.' },
  { id: 'lenny', r: 2.5, name: 'Lenny Frost', level: 'pro', run: 6.3, think: 0.2, miss: 0.075, pace: [17.5, 23], nasty: 0.62, serve: [32, 41], net: 0.95, first: 0.74, drop: 0.06, kind: 'fielder4', shirt: 0x1a8f8a, trim: 0xffffff, racket: 'candy', about: 'Runs to the net every chance. Go past or over.' },
];
// Every time round the opponents, King of the court makes them all quicker and surer.
export const harder = (f, n) => n ? { ...f, run: f.run * (1 + 0.07 * n), think: f.think * 0.85 ** n, miss: f.miss * 0.75 ** n, pace: f.pace.map(v => Math.min(40, v * (1 + 0.06 * n))), serve: f.serve.map(v => Math.min(62, v * (1 + 0.05 * n))), nasty: Math.min(1, f.nasty + 0.1 * n) } : f;
export const REACH = { fh: 0.72, bh: 0.62 };
// The best place along a coming ball to hit it from. end: the half the hitter is in. at: where they are. hand: +1 right, -1 left.
export function meet(f, end, at, o) {
  const { run, think = 0, hand = 1, volley = false } = o; let best = null; const bounced = f.pts.find(p => p.n === 1); if (!bounced) return null;
  for (const p of f.pts) {
    if (p.n > 1 || Math.sign(p.z) !== end || (p.n === 0 && (!volley || Math.abs(p.z) > 5.5)) || p.y < 0.28 || p.y > (p.n ? 1.75 : 2.1)) continue; if (Math.abs(p.z) < 0.6) continue;
    for (const side of ['fh', 'bh']) { // the racket side is on their right, and right is +x for somebody at +z
      const dir = (side === 'fh' ? 1 : -1) * hand * end, x = p.x - dir * REACH[side], z = p.z + end * 0.42, need = Math.hypot(x - at.x, (z - at.z)), late = need / run + think - p.t;
      const cost = Math.max(0, late) * 14 + Math.abs(p.y - 1) * 0.9 + need * 0.09 + (side === 'bh' ? 0.12 : 0) + (p.n && p.t - bounced.t < 0.12 ? 0.6 : 0) + (p.t) * 0.12; if (!best || cost < best.cost) best = { cost, air: !p.n, t: p.t, x, z, y: p.y, side, late, bx: p.x, bz: p.z, need };
    }
  }
  return best;
}
// How they hit it back. A short ball that sits up gets hit harder and further away from you. m: from meet(). you: where the other one is. Returns the ball, and whether it was meant to go wrong.
export function reply(m, you, foe, s, end = -1, stay = false) {
  if (m.air && !stay) return volley(m, you, foe, s, end);
  const strain = clamp(m.need / 6, 0, 1) * 0.6 + clamp(m.late * 4 + 0.3, 0, 1) * 0.5, wrong = Math.random() < foe.miss * (0.6 + strain * 2.4), far = you.x > 0 ? -1 : 1, brave = Math.min(1, foe.nasty * (1 - strain * 0.5) + (m.short && !stay && strain < 0.5 ? 0.12 + foe.nasty * 0.2 : 0)); const pounce = m.short && !stay && strain < 0.5 ? 0.35 + foe.nasty * 0.65 : 0; let pace = rnd(...foe.pace) * (1 - strain * 0.25) * (1 + 0.16 * pounce), lob = Math.abs(you.z) < 5 && Math.random() < 0.45, drop = !stay && !lob && strain < 0.45 && Math.abs(you.z) > 10.5 && Math.random() < (foe.drop || 0);
  let x = stay ? you.x + (Math.random() < 0.6 ? 0.7 : -0.65) + rnd(-0.25, 0.25) * (1 + foe.nasty) : you.x * (1 - brave) + far * rnd(0.5, SIDE - 0.5) * brave + rnd(-0.9, 0.9) * (1 - brave * 0.4); if (!stay && Math.random() < 0.28) x = you.x - far * rnd(0, 1.4); x = clamp(x, -SIDE + 0.45, SIDE - 0.45);
  let z = -end * (lob ? rnd(8.6, 10.6) : rnd(6.6, 7.6) + brave * 2.8 * Math.random() + (foe.pace[0] > 18 ? 0.8 : 0)); if (stay) z = -end * rnd(7, 8.6); if (drop) { z = -end * rnd(2.3, 3.6); x = clamp(far * rnd(0.6, 3.4), -3.6, 3.6); }
  const how = Math.random(); if (wrong) { if (how < 0.4) z = -end * rnd(12.3, 13.6); else if (how < 0.72) x = Math.sign(x || 1) * rnd(4.35, 5.2); }
  const from = { x: m.bx, y: Math.max(0.3, m.y), z: m.bz }, d = Math.hypot(x - from.x, z - from.z), spin = lob ? 60 : drop ? -170 : Math.random() < 0.16 ? -110 : rnd(90, 200) + foe.pace[0] * 3; let b;
  if (wrong && how >= 0.72) { b = shot(from, { x, z }, d / pace, spin, s, 0.2); b.vy -= rnd(1.6, 2.6); b.vz *= 0.95; } else b = shot(from, { x, z }, d / (lob ? 9.5 : drop ? 10.5 : pace) * 1.05, spin, s, wrong ? 0.1 : rnd(0.2, 0.6)); return { b, wrong, lob, drop, x, z };
}
// Up at the net they take it out of the air: away from you and into the open court, or short with a soft hand. A low or a quick one is harder.
export const NET_AT = 2.9; // how far back from the net they stand
function volley(m, you, foe, s, end) {
  const hard = clamp((0.75 - m.y) * 0.9, 0, 0.4) + clamp(m.need / 3, 0, 1) * 0.35 + clamp(m.late * 4 + 0.2, 0, 1) * 0.3, wrong = Math.random() < foe.miss * 1.1 + hard * (0.42 - foe.nasty * 0.22), far = you.x > 0 ? -1 : 1, from = { x: m.bx, y: Math.max(0.3, m.y), z: m.bz }, soft = !wrong && Math.random() < 0.12 + (foe.drop || 0); let x = clamp(far * rnd(1, 3.2) + you.x * (1 - foe.nasty) * 0.4, -3.6, 3.6), z = -end * (soft ? rnd(2.4, 3.8) : rnd(7, 9.8)); if (wrong) Math.random() < 0.5 ? z = -end * rnd(12.4, 13.6) : x = far * rnd(4.4, 5.3);
  const d = Math.hypot(x - from.x, z - from.z), pace = soft ? 8.5 : (m.y > 1.5 ? 1.15 : 0.82) * rnd(...foe.pace) * (1 - hard * 0.4); return { b: shot(from, { x, z }, d / pace, soft ? -60 : -40, s, wrong ? 0.1 : 0.12), wrong, x, z, air: true, drop: soft };
}
// Do they come in behind the shot they have just played? r: from reply(). m: where they hit it from.
export const comeIn = (foe, r, m, you) => !r.wrong && !r.lob && (r.drop || Math.abs(m.bz) < 8.5 || Math.abs(r.z) > 8.4 || Math.abs(you.x - r.x) > 2.6) && Math.random() < (foe.net || 0) * (Math.abs(m.bz) < 8.5 ? 2.3 : r.drop ? 1.6 : 1);
export function serve(foe, box, second, s, end = -1, from = null) {
  const q = boxSide(-end, box), at = from || { x: -end * -1 * (box === 'deuce' ? 0.9 : -0.9), y: 2.55, z: end * 11.75 }, good = Math.random() < (second ? 0.93 + foe.first * 0.07 : foe.first), v = rnd(...foe.serve) * (second ? 0.74 : 1); let x = q * (Math.random() < 0.5 - foe.nasty * 0.25 ? rnd(1.4, 2.6) : Math.random() < 0.5 ? rnd(0.35, 0.8) : rnd(3.1, 3.75)), z = -end * rnd(4.9, 6.05);
  if (!good) { if (Math.random() < 0.5) z = -end * rnd(6.65, 7.3); else { const b = shot(at, { x, z }, 12 / v, 60, s, 0.1); b.vy -= rnd(1.2, 2); return { b, good }; } } const d = Math.hypot(x - at.x, z - at.z); return { b: shot(at, { x, z }, d / v * 1.05, second ? 260 : 110, s, second ? 0.25 : 0.08), good };
}
