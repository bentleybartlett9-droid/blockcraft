// Bowler against batter: reading your bowling action, and how the computer bats. No graphics in here.
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (n, a, b) => Math.min(b, Math.max(a, n)), pick = a => a[Math.floor(Math.random() * a.length)];

// The harder your arm comes over, the faster it goes: 70 km/h for a gentle one, 160 flat out.
export const paceOf = (hand, spin) => spin ? clamp(12.5 + hand * 1.3, 15, 29) : clamp(12.5 + hand * 2.7, 16, 45);
// log: recent poses of the bowling hand, [{t, p, q}], newest last. Returns the delivery it makes, or null if the arm was not swung.
// Nobody lets go of a trigger at exactly the right moment, so the moment your arm was coming over the top counts as well as the moment you let go.
export function releaseFrom(log, kind) {
  if (log.length < 4) return null; const seg = [];
  for (let i = Math.max(1, log.length - 18); i < log.length; i++) {
    const a = log[i - 1], b = log[i], dt = b.t - a.t; if (dt < 1e-4) continue;
    const s = a.q.x * b.q.x + a.q.y * b.q.y + a.q.z * b.q.z + a.q.w * b.q.w < 0 ? -1 : 1, A = a.q, B = { x: b.q.x * s, y: b.q.y * s, z: b.q.z * s, w: b.q.w * s };
    const wz = 2 * (-B.w * A.z - B.x * A.y + B.y * A.x + B.z * A.w) / dt; // turn of the wrist about the line down the pitch
    const q = { x: (b.p.x - a.p.x) / dt, y: (b.p.y - a.p.y) / dt, z: (b.p.z - a.p.z) / dt, wz }; if (Math.hypot(q.x, q.y, q.z) < 24) seg.push(q); // a tracking jump is not a swing
  }
  const mean = l => { const o = { x: 0, y: 0, z: 0, wz: 0 }; for (const k in o) o[k] = l.reduce((s, q) => s + q[k], 0) / l.length; return o; }, sp = v => Math.hypot(v.x, v.y, v.z); if (seg.length < 3) return null;
  let hand = 0, top = null; for (let i = 0; i + 2 < seg.length; i++) { hand = Math.max(hand, sp(mean(seg.slice(i, i + 3)))); const w = mean(seg.slice(i, i + 3)); if (!top || w.z > top.z) top = w; }
  const end = mean(seg.slice(-3)), wrist = mean(seg.slice(-6)).wz; if (!top || hand < 2.5 || top.z < 1.2) return null; const k = end.z < 0.5 ? 0 : 0.5, dir = { x: end.x * k + top.x * (1 - k), y: end.y * k + top.y * (1 - k), z: end.z * k + top.z * (1 - k), wz: wrist };
  const roll = Math.abs(dir.wz) < 2 ? 0 : dir.wz - Math.sign(dir.wz) * 2, spin = kind === 'spin';
  return { kind, hand, speed: paceOf(hand, spin), dir, turn: spin ? clamp(-roll * 0.36, -4.2, 4.2) : 0, swing: spin ? 0 : clamp(-roll * 0.75, -8.5, 8.5) };
}
// How far off your ring the ball lands. e: how far your arm was from the perfect line, in radians, { up, side }. arm: how yours usually comes over, learnt ball by ball, so a habit does not count against you.
const WOBBLE = { rookie: [3.2, 0.8], club: [5, 1.25], pro: [7, 1.9], legend: [9, 2.9], insane: [11, 4.2] };
// Flat out costs you some control, as it does for anybody.
const strain = d => (d.hard || 1) + Math.max(0, d.speed - (d.kind === 'spin' ? 25 : 35)) * (d.kind === 'spin' ? 0.12 : 0.07);
export function steer(d, e, level, arm) {
  const [L, S] = (WOBBLE[level] || WOBBLE.club).map(w => w * strain(d)), trust = arm ? Math.min(1, arm.n / 3) * 0.85 : 0, up = clamp(e.up - (arm?.up || 0) * trust, -0.5, 0.5), side = clamp(e.side - (arm?.side || 0) * trust, -0.5, 0.5);
  d.length = clamp(d.length - up * L, 0.9, 13.5); d.line = clamp(d.line + side * S, -2, 2); return d;
}
export function learnArm(arm, e) { const a = arm || { up: 0, side: 0, n: 0 }, k = Math.max(0.12, 1 / (a.n + 1)); return { up: a.up + (clamp(e.up, -0.8, 0.8) - a.up) * k, side: a.side + (clamp(e.side, -0.8, 0.8) - a.side) * k, n: Math.min(50, a.n + 1) }; }

const SKILL = { rookie: 0.3, club: 0.45, pro: 0.66, legend: 0.84, insane: 0.95 };
const SHAKY = { rookie: 0.125, club: 0.1, pro: 0.088, legend: 0.074, insane: 0.062 }; // how easily each kind of batter gets into trouble
// Not what they were expecting: a change of pace, of length, or of the way it moves.
export const surprise = (d, was) => !was ? 0.5 * (d.guile || 0) : clamp((d.guile || 0) * (was.trick === d.trick ? 0.25 : 1) + (was.kind !== d.kind ? 0.5 : 0) + Math.max(0, Math.abs(was.speed - d.speed) - 2.5) * 0.09 + Math.max(0, Math.abs(was.length - d.length) - 2) * 0.09 + (Math.abs((was.turn || 0) - (d.turn || 0)) > 2.5 || Math.abs((was.swing || 0) - (d.swing || 0)) > 5 ? 0.3 : 0), 0, 1);
// The same ball over and over is easy to line up. How many like it there have been in a row.
export const alike = (d, was) => was && surprise(d, was) < 0.12 && Math.abs(was.length - d.length) < 1.1 && Math.abs((was.x ?? 0) - (d.arrive?.x ?? 0)) < 0.22 ? (was.same || 0) + 1 : 0;
// o.taste: -1 when it is the ball they hate, 1 when it is just what they wanted. o.dots: balls in a row without a run, which gets to them.
// d: the delivery with .arrive. want: runs a ball they are after. field: [{x, z}]. o.was: the ball before. o.faced: how many this batter has had. The batter is right-handed, off side is +x.
export function faceBall(d, level, want, field, o = {}) {
  const skill = SKILL[level], press = clamp((o.dots || 0) - 1, 0, 4), taste = o.taste || 0, a = clamp(want / 2.2 + press * 0.07 + (taste > 0 ? 0.15 : 0), 0.1, 1), x = d.arrive.x, y = d.arrive.y, L = d.length, short = L > 7.8, full = L < 4.6, yorker = L < 2.4;
  const move = clamp(d.kind === 'spin' ? Math.abs(d.turn) / 3.6 : Math.abs(d.swing) / 7.5 + Math.abs(d.turn) * 0.32, 0, 1), quick = Math.max(0, (d.speed - 22) / 20);
  // How good is this ball? Yorkers, a good length and movement near the stumps all trouble the batter.
  const spot = yorker ? 0.95 : L < 4.2 ? 0.3 : L < 7.4 ? 0.75 : L < 8.8 ? 0.35 : 0.55, line = Math.exp(-(((x - 0.05) / 0.34) ** 2)), good = clamp(0.36 * quick + 0.5 * spot * (0.25 + 0.75 * line) + 0.35 * move * (0.4 + 0.6 * line), 0, 1), odd = surprise(d, o.was), seen = Math.min(3, alike(d, o.was));
  if (Math.abs(x) > 1.05 || y > 2.1) return { contact: false, clip: 'leave' };
  if (x > 0.48 && a < 0.45 && Math.random() < 0.7) return { contact: false, clip: 'leave' };
  const attack = Math.random() < (0.18 + 0.72 * a - 0.35 * good + 0.08 * seen) * (yorker ? 0.5 : 1), clip = !attack ? 'block' : short || (x < -0.12 && !full) ? 'pull' : 'drive', at = Math.abs(x) < 0.24 && y < 0.95; // at: straight enough to bowl them
  const trouble = Math.min(0.72, SHAKY[level] * (0.4 + 1.5 * good) * (attack ? 1.05 + 0.45 * a : 0.8) * (Math.abs(x) > 0.7 ? 1.3 : 1) * (1 + 0.7 * odd) * (taste < 0 ? 1.5 : taste > 0 ? 0.62 : 0.92) * (1 + 0.07 * press) * (1 - 0.2 * seen) * ((o.faced ?? 9) < 3 ? 1.2 : 1)), u = Math.random(), missed = at ? 0.48 : short ? 0.3 : 0.4;
  if (u < trouble * missed) return { contact: false, clip, odd, stump: d.kind === 'spin' && attack && !at && Math.abs(x) < 0.75 && Math.random() < 0.55 }; // stump: out of their ground, and the keeper has it
  const send = (deg, sp, up) => { const t = deg * Math.PI / 180, e = up * Math.PI / 180, h = Math.cos(e) * sp; return { x: Math.sin(t) * h, y: Math.sin(e) * sp, z: -Math.cos(t) * h }; }, toward = f => Math.atan2(f.x - x, -(f.z + 1.4)) * 180 / Math.PI, far = f => Math.hypot(f.x - x, f.z + 1.4);
  if (u < trouble) { // off the edge: a nick behind, or up in the air towards somebody
    const back = field.filter(f => f.z > 2 && far(f) < 16), out = field.filter(f => far(f) > 9 && far(f) < 48);
    if (back.length && !short && Math.random() < 0.5) { const f = pick(back), sp = rnd(15, 22), t = far(f) / sp; return { contact: true, clip, odd, edge: true, quality: 0.2, v: send(toward(f) + rnd(-5, 5), sp, clamp(Math.atan2(rnd(0.5, 1.4) - y + 4.9 * t * t, far(f)) * 180 / Math.PI, -2, 26)) }; }
    const f = out.length ? pick(out) : { x: 5, z: -20 }, up = rnd(44, 64), R = Math.max(8, far(f) + rnd(-4.5, 3)); return { contact: true, clip, odd, edge: true, quality: 0.2, v: send(toward(f) + rnd(-9, 9), Math.sqrt(R * 9.81 / Math.sin(up * Math.PI / 90)) * (1 + R * 0.0022), up) };
  }
  if (!attack) return Math.random() < 0.45 && !yorker ? { contact: true, clip, quality: 0.6, v: send(pick([-60, -40, 35, 70]) + rnd(-15, 15), rnd(8, 14), rnd(-8, 0)) } : { contact: true, clip, quality: 0.6, v: send(rnd(-35, 40), rnd(3, 7), -12) };
  // Look for the gaps: weigh a few directions by how far they are from a fielder.
  const base = clip === 'pull' ? [-125, -45] : x > 0.35 ? [35, 110] : x < -0.05 ? [-85, -5] : [-45, 65], ang = field.map(f => Math.atan2(f.x, -f.z) * 180 / Math.PI); let deg = 0, best = -1;
  for (let i = 0; i < 1 + Math.round(skill * 4); i++) { const t = rnd(...base), gap = Math.min(...ang.map(q => Math.abs(((q - t + 540) % 360) - 180))); if (gap > best) { best = gap; deg = t; } }
  const timing = clamp(rnd(0.3, 0.9) + skill * 0.3 - good * 0.4 + seen * 0.06 + taste * 0.12, 0.15, 1), loft = Math.random() < 0.12 + 0.42 * a, power = (0.86 + 0.14 * skill) * (yorker ? 0.76 : 1);
  return { contact: true, clip, quality: timing, v: send(deg, ((loft ? 23.5 : 20.5) + 13 * timing * (0.75 + 0.3 * a)) * power, loft ? rnd(22, 46) : rnd(-4, 7)) };
}
