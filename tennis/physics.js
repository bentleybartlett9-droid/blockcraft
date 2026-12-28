// How a tennis ball flies, bounces, meets the net and leaves a racket. No graphics in here, so node can test it.
// You are at +z and hit towards -z. The net stands at z = 0. Metres and seconds.
export const HALF = 11.885, SIDE = 4.115, SERVICE = 6.4, NET = 0.914, POST = 1.07, WIDE = 5.03, R = 0.033, G = 9.81;
export const SURFACES = { // how high it comes up, and how much the ground grabs it
  hard: { name: 'Hard court', up: 0.75, grab: 0.6 }, clay: { name: 'Clay', up: 0.79, grab: 0.85 }, grass: { name: 'Grass', up: 0.68, grab: 0.42 }, orroroo: { name: 'Country hard court', up: 0.77, grab: 0.66 },
};
const DRAG = 0.0165, LIFT = 0.00062;
export const netAt = x => NET + (POST - NET) * Math.min(1, Math.abs(x) / WIDE);
export const ball = (p, v = [0, 0, 0], w = [0, 0, 0]) => ({ x: p[0], y: p[1], z: p[2], vx: v[0], vy: v[1], vz: v[2], wx: w[0], wy: w[1], wz: w[2] });
// One small step. Returns what happened: '', 'bounce' or 'net'.
export function step(b, dt, s = SURFACES.hard) {
  const sp = Math.hypot(b.vx, b.vy, b.vz), z0 = b.z, x0 = b.x, y0 = b.y;
  b.vx += (-DRAG * sp * b.vx + LIFT * (b.wy * b.vz - b.wz * b.vy)) * dt; b.vy += (-G - DRAG * sp * b.vy + LIFT * (b.wz * b.vx - b.wx * b.vz)) * dt; b.vz += (-DRAG * sp * b.vz + LIFT * (b.wx * b.vy - b.wy * b.vx)) * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; let what = '';
  if ((z0 > 0) !== (b.z > 0)) { // over, into, or clipping the net
    const k = z0 / (z0 - b.z), y = y0 + (b.y - y0) * k, x = x0 + (b.x - x0) * k, top = netAt(x);
    if (Math.abs(x) < WIDE + R && y < top + R) {
      what = 'net'; b.x = x; if (y > top - 0.03) { b.vz *= 0.5; b.vx *= 0.7; b.vy = Math.abs(b.vy) * 0.3 + 1.1; b.y = top + R + 0.01; } else { b.z = Math.sign(z0) * (R + 0.02); b.vz *= -0.08; b.vx *= 0.25; b.vy *= 0.2; }
      b.wx *= 0.2; b.wy *= 0.2; b.wz *= 0.2;
    }
  }
  if (b.y < R && b.vy < 0) {
    b.y = R; const n = -b.vy, slow = n < 0.6; b.vy = slow ? 0 : n * s.up * (1 - 0.006 * Math.max(0, n - 6)); // the bottom of the ball slides or grips
    const ux = b.vx + b.wz * R, uz = b.vz - b.wx * R, u = Math.hypot(ux, uz); if (u > 1e-6) { const d = Math.min(0.4 * u, s.grab * n * (1 + s.up)), kx = -ux / u * d, kz = -uz / u * d; b.vx += kx; b.vz += kz; b.wz += kx * 1.5 / R; b.wx -= kz * 1.5 / R; }
    if (slow) { b.vx *= 0.985; b.vz *= 0.985; } else what = what || 'bounce';
  }
  return what;
}
const copy = b => ({ ...b });
export const DT = 1 / 240;
// Everything that will happen to a ball nobody touches, up to its second bounce.
export function future(b0, s, max = 5) {
  const b = copy(b0), pts = [{ t: 0, x: b.x, y: b.y, z: b.z, n: 0 }]; let n = 0, first = null, net = false, side = Math.sign(b.z) || 1, clear = null;
  for (let t = DT, i = 1; t < max; t += DT, i++) {
    const was = b.z, w = step(b, DT, s); if ((was > 0) !== (b.z > 0) && clear === null) clear = b.y - netAt(b.x); if (w === 'net') net = true; if (w === 'bounce') { n++; if (n === 1) first = { x: b.x, z: b.z, t }; }
    if (i % 4 === 0 || w) pts.push({ t, x: b.x, y: b.y, z: b.z, n, vy: b.vy, vz: b.vz }); if (n > 1 || Math.abs(b.z) > 26 || Math.abs(b.x) > 20) break;
  }
  return { pts, first, net, clear, over: !!first && Math.sign(first.z) !== side };
}
// Where it landed. box: 'court', or the service box for a serve: 'deuce' or 'ad' for whichever side the server stands. end: which half it has to land in, +1 or -1.
export function isIn(x, z, end, box = 'court') {
  const e = R * 0.9; if (Math.sign(z) !== end || Math.abs(x) > SIDE + e) return false; const d = Math.abs(z); if (box === 'court') return d <= HALF + e;
  return d <= SERVICE + e && x * boxSide(end, box) >= -e;
}
export const boxSide = (end, box) => (box === 'deuce' ? 1 : -1) * end; // the sign of x inside that service box, in the half `end`
// The speed to hit a ball with so that it lands on a spot. T: how long it should take. spin: rad/s forward, or backward if it is negative.
export function solve(from, to, T, spin = 0, s) {
  const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 1, w = [spin * dz / d, 0, -spin * dx / d]; let vx = dx / T, vz = dz / T, vy = (R - from.y) / T + G * T / 2, b;
  for (let i = 0; i < 9; i++) {
    b = ball([from.x, from.y, from.z], [vx, vy, vz], w); let t = 0; while (t < 5) { const y0 = b.y, x0 = b.x, z0 = b.z, sp = Math.hypot(b.vx, b.vy, b.vz); // the same flight without a net
      b.vx += (-DRAG * sp * b.vx + LIFT * (b.wy * b.vz - b.wz * b.vy)) * DT; b.vy += (-G - DRAG * sp * b.vy + LIFT * (b.wz * b.vx - b.wx * b.vz)) * DT; b.vz += (-DRAG * sp * b.vz + LIFT * (b.wx * b.vy - b.wy * b.vx)) * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT; t += DT;
      if (b.y <= R && b.vy < 0) { const k = (y0 - R) / (y0 - b.y); b.x = x0 + (b.x - x0) * k; b.z = z0 + (b.z - z0) * k; t += (k - 1) * DT; break; } }
    const ex = to.x - b.x, ez = to.z - b.z, et = T - t; if (Math.abs(ex) + Math.abs(ez) < 0.02 && Math.abs(et) < 0.004) break; vx += ex / T; vz += ez / T; vy += et * G / 2;
  }
  return ball([from.x, from.y, from.z], [vx, vy, vz], w);
}
// The quickest way there that still clears the net by `over`.
export function shot(from, to, T, spin, s, over = 0.18) { let b; for (let i = 0; i < 16; i++) { b = solve(from, to, T, spin, s); const f = future(b, s, 4); if (!f.net && (f.clear === null || f.clear > over)) break; T *= 1.07; } return b; }

// ---------- the racket ----------
export const LEVELS = { // help: how much a shot is steered into the court. head: how much bigger the strings are than a real racket's. top: the most pace in m/s. feet: how fast you are carried to the ball
  easy: { name: 'Easy', help: 0.94, head: 1.7, top: 25, feet: 8.4 }, club: { name: 'Club', help: 0.86, head: 1.4, top: 31, feet: 7.2 }, pro: { name: 'Pro', help: 0.74, head: 1.18, top: 39, feet: 6.5 }, legend: { name: 'Legend', help: 0.52, head: 1, top: 50, feet: 6 },
};
// How far under the top of the net a ball gets there.
function under(b0) { const b = copy(b0); for (let t = 0; t < 3; t += DT) { const z = b.z, sp = Math.hypot(b.vx, b.vy, b.vz); b.vy += (-G - DRAG * sp * b.vy) * DT; b.vz -= DRAG * sp * b.vz * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT; if ((z > 0) !== (b.z > 0)) return netAt(b.x) - b.y; if (b.y < -3) return 1.6; } return 1; }
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
// b: the ball. rv: how fast that part of the strings is moving. n: which way the strings face. o: { level, serve: 'deuce'|'ad'|null, lob, across, side }. off: how far from the middle, 0 to 1, and more than 1 on the frame.
// side: which way is across the strings, and across: how far that way the ball hit, -1 to 1. Off the middle, the racket twists in your hand and gives less.
export function strike(b, rv, n, o, s, off = 0) {
  const help = (LEVELS[o.level] || LEVELS.club).help, rim = off > 1; if (o.side && o.across) { const k = o.across * (rim ? 0.55 : 0.26) * (1.1 - help); n = n.map((v, i) => v + o.side[i] * k); const l = len(n); n = n.map(v => v / l); } off = Math.min(1, off);
  const bv = [b.vx, b.vy, b.vz], rel = [bv[0] - rv[0], bv[1] - rv[1], bv[2] - rv[2]]; let d = dot(rel, n); if (d > 0) { n = n.map(v => -v); d = -d; }
  const e = rim ? 0.3 : 0.74 - 0.34 * off * off, grab = (1 - help) * R, sp = [(b.wy * n[2] - b.wz * n[1]) * -grab, (b.wz * n[0] - b.wx * n[2]) * -grab, (b.wx * n[1] - b.wy * n[0]) * -grab], v = bv.map((q, i) => q - (1 + e) * d * n[i]), t = rel.map((q, i) => q - d * n[i]), L = LEVELS[o.level] || LEVELS.club; for (let i = 0; i < 3; i++) v[i] -= (t[i] + sp[i]) * 0.22; // the strings grip a spinning ball, so topspin climbs off them and slice dives
  const speed = len(v), flat = Math.hypot(v[0], v[2]) || 1, rub = -t[1]; let spin = Math.max(-260, Math.min(330, rub * 34)); // strings going up the back of the ball: topspin
  const raw = ball([b.x, b.y, b.z], v, [spin * v[2] / flat, 0, -spin * v[0] / flat]); if (speed < 0.5) return raw;
  // Help: the same direction and about the same pace, with the landing spot pulled towards the court. The harder the level, the more it lands where you really hit it.
  const back = v[2] > -0.25 * flat, dir = back ? Math.sign(v[0] || 1) * 0.6 : v[0] / -v[2], k = (o.serve ? 0.16 + 0.8 * L.help : L.help) * (rim ? 0.45 : 1 - 0.3 * off * off); if (back && k < 0.7) return raw;
  const f = future(raw, s, 4), land = f.net || back || !f.first ? null : f.first, pace = Math.max(o.serve ? 13 : 10.5, Math.min(L.top * (o.serve ? 1.25 : 1), speed)), hard = Math.min(1, (pace - 10) / 22);
  const deep = o.serve ? 4.5 + 1.3 * hard : o.lob ? 9.4 : 5.8 + 4.6 * hard - (spin < -60 ? 1.2 : 0), real = land ? Math.max(-27, Math.min(3, land.z)) : f.net ? 2.6 + 6 * Math.max(0, under(raw)) : -13, z = real + (-deep - real) * k; if (z > -1.2) return raw; // into the net, fair and square
  const q = o.serve ? boxSide(-1, o.serve) : 0, lo = o.serve ? (q > 0 ? 0.3 : 0.35 - SIDE) : 0.35 - SIDE, hi = o.serve ? (q > 0 ? SIDE - 0.35 : -0.3) : SIDE - 0.35, x0 = b.x + dir * (b.z - z) * (o.serve ? 1 : 0.95), x1 = Math.min(hi, Math.max(lo, x0)), x = x1 + Math.max(-4, Math.min(4, x0 - x1)) * (1 - k) * 0.75;
  spin = Math.max(-150, Math.min(300, spin + (o.serve ? 90 : 60 + 90 * hard) * k)); const dist = Math.hypot(x - b.x, z - b.z); return shot({ x: b.x, y: Math.max(0.15, b.y), z: b.z }, { x, z }, Math.max(0.28, dist / pace * (o.lob ? 2.1 : 1.04)), spin, s, o.serve ? 0.08 : 0.06 + 0.12 * k);
}
