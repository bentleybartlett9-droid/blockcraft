// Bowler against batter: reading your bowling action, and how the computer bats. No graphics in here.
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (n, a, b) => Math.min(b, Math.max(a, n)), pick = a => a[Math.floor(Math.random() * a.length)];

// log: recent poses of the bowling hand, [{t, p, q}], newest last. Returns the delivery it makes, or null if the arm was not swung.
export function releaseFrom(log, kind) {
  if (log.length < 4) return null; const seg = [];
  for (let i = Math.max(1, log.length - 9); i < log.length; i++) {
    const a = log[i - 1], b = log[i], dt = b.t - a.t; if (dt < 1e-4) continue;
    const s = a.q.x * b.q.x + a.q.y * b.q.y + a.q.z * b.q.z + a.q.w * b.q.w < 0 ? -1 : 1, A = a.q, B = { x: b.q.x * s, y: b.q.y * s, z: b.q.z * s, w: b.q.w * s };
    const wz = 2 * (-B.w * A.z - B.x * A.y + B.y * A.x + B.z * A.w) / dt; // turn of the wrist about the line down the pitch
    seg.push({ x: (b.p.x - a.p.x) / dt, y: (b.p.y - a.p.y) / dt, z: (b.p.z - a.p.z) / dt, wz });
  }
  const mean = l => { const o = { x: 0, y: 0, z: 0, wz: 0 }; for (const k in o) o[k] = l.reduce((s, q) => s + q[k], 0) / l.length; return o; }, sp = v => Math.hypot(v.x, v.y, v.z);
  let hand = 0; for (let i = 0; i + 2 < seg.length + 1; i++) hand = Math.max(hand, sp(mean(seg.slice(i, i + 2))));
  const dir = mean(seg.slice(-3)); if (hand < 2.5 || dir.z < 0.5) return null;
  const roll = Math.abs(dir.wz) < 2 ? 0 : dir.wz - Math.sign(dir.wz) * 2, spin = kind === 'spin';
  return { kind, hand, speed: spin ? clamp(15.5 + hand * 0.95, 17, 27) : clamp(15 + hand * 2, 19, 41), dir, turn: spin ? clamp(-roll * 0.36, -4.2, 4.2) : 0, swing: spin ? 0 : clamp(-roll * 0.75, -8.5, 8.5) };
}

const SKILL = { rookie: 0.42, club: 0.58, pro: 0.74, legend: 0.88, insane: 0.97 };
// d: the delivery with .arrive. want: runs a ball they are after. field: [{x, z}]. The batter is right-handed, off side is +x.
export function faceBall(d, level, want, field) {
  const skill = SKILL[level], a = clamp(want / 2.2, 0.1, 1), x = d.arrive.x, y = d.arrive.y, L = d.length, short = L > 7.8, full = L < 4.6;
  const move = d.kind === 'spin' ? Math.min(1, Math.abs(d.turn) / 4) : Math.abs(d.swing) / 8.5 + Math.abs(d.turn) * 0.2, quick = Math.max(0, (d.speed - 20) / 20);
  // How good is this ball? Yorkers, a good length and movement near the stumps all trouble the batter.
  const spot = L < 2.4 ? 0.85 : L < 4.2 ? 0.15 : L < 7.4 ? 0.65 : L < 8.8 ? 0.25 : 0.5, line = Math.exp(-Math.pow((x - 0.1) / 0.32, 2)), good = clamp(0.2 * quick + 0.45 * spot * line + 0.35 * move * (0.4 + 0.6 * line), 0, 1);
  if (Math.abs(x) > 1.05 || y > 2.1) return { contact: false, clip: 'leave' };
  if (x > 0.48 && a < 0.45 && Math.random() < 0.7) return { contact: false, clip: 'leave' };
  const attack = Math.random() < 0.18 + 0.72 * a - 0.3 * good, clip = !attack ? 'block' : short || (x < -0.12 && !full) ? 'pull' : 'drive';
  const trouble = (0.035 + 0.5 * good * good + 0.1 * good) * (1.35 - skill) * (attack ? 1 + 0.5 * a : 0.75) * (Math.abs(x) > 0.7 ? 1.5 : 1), u = Math.random();
  if (u < trouble * 0.42) return { contact: false, clip };
  const send = (deg, sp, up) => { const t = deg * Math.PI / 180, e = up * Math.PI / 180, h = Math.cos(e) * sp; return { x: Math.sin(t) * h, y: Math.sin(e) * sp, z: -Math.cos(t) * h }; };
  if (u < trouble) return { contact: true, clip, edge: true, quality: 0.2, v: Math.random() < 0.5 ? send(rnd(158, 180), rnd(14, 22), rnd(2, 14)) : send(rnd(-110, 110), rnd(14, 24), rnd(28, 62)) };
  if (!attack) return Math.random() < 0.45 ? { contact: true, clip, quality: 0.6, v: send(pick([-60, -40, 35, 70]) + rnd(-15, 15), rnd(9, 15), rnd(-8, 0)) } : { contact: true, clip, quality: 0.6, v: send(rnd(-35, 40), rnd(3, 7), -12) };
  // Look for the gaps: weigh a few directions by how far they are from a fielder.
  const base = clip === 'pull' ? [-125, -45] : x > 0.35 ? [35, 110] : x < -0.05 ? [-85, -5] : [-45, 65], ang = field.map(f => Math.atan2(f.x, -f.z) * 180 / Math.PI); let deg = 0, best = -1;
  for (let i = 0; i < 1 + Math.round(skill * 4); i++) { const t = rnd(...base), gap = Math.min(...ang.map(q => Math.abs(((q - t + 540) % 360) - 180))); if (gap > best) { best = gap; deg = t; } }
  const timing = clamp(rnd(0.45, 1) + skill * 0.2 - good * 0.35, 0.25, 1), loft = Math.random() < 0.12 + 0.42 * a;
  return { contact: true, clip, quality: timing, v: send(deg, (loft ? 24 : 21) + 12 * timing * (0.75 + 0.3 * a), loft ? rnd(20, 40) : rnd(-4, 7)) };
}
