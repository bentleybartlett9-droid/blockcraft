// How a tennis ball flies, bounces, meets the net and leaves a racket. No graphics in here, so node can test it.
// You are at +z and hit towards -z. The net stands at z = 0. Metres and seconds.
export const HALF = 11.885, SIDE = 4.115, SERVICE = 6.4, NET = 0.914, POST = 1.07, WIDE = 5.03, R = 0.033, G = 9.81;
export const SURFACES = { // how high it comes up, and how much the ground grabs it
  hard: { name: 'Hard court', up: 0.75, grab: 0.6 }, clay: { name: 'Clay', up: 0.79, grab: 0.85 }, grass: { name: 'Grass', up: 0.68, grab: 0.42 }, orroroo: { name: 'Country hard court', up: 0.77, grab: 0.66 },
  sunset: { name: 'Hard court', up: 0.75, grab: 0.6 }, alpine: { name: 'Green clay', up: 0.77, grab: 0.78 }, roof: { name: 'Hard court', up: 0.75, grab: 0.58 },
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
// How far inside the lines it came down, in metres, to the edge of the ball. Less than nothing is out. Only for a ball in the right half.
export function margin(x, z, end, box = 'court') { const e = R * 0.9, d = Math.abs(z), side = SIDE + e - Math.abs(x), long = (box === 'court' ? HALF : SERVICE) + e - d; return Math.min(side, long, box === 'court' ? 9 : x * boxSide(end, box) + e); }
export const boxSide = (end, box) => (box === 'deuce' ? 1 : -1) * end; // the sign of x inside that service box, in the half `end`
// The speed to hit a ball with so that it lands on a spot. T: how long it should take. spin: rad/s forward, or backward if it is negative.
// side: rad/s round and round, which bends it through the air.
export function solve(from, to, T, spin = 0, s, side = 0) {
  const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 1, w = [spin * dz / d, side, -spin * dx / d]; let vx = dx / T, vz = dz / T, vy = (R - from.y) / T + G * T / 2, b;
  for (let i = 0; i < 9; i++) {
    b = ball([from.x, from.y, from.z], [vx, vy, vz], w); let t = 0; while (t < 5) { const y0 = b.y, x0 = b.x, z0 = b.z, sp = Math.hypot(b.vx, b.vy, b.vz); // the same flight without a net
      b.vx += (-DRAG * sp * b.vx + LIFT * (b.wy * b.vz - b.wz * b.vy)) * DT; b.vy += (-G - DRAG * sp * b.vy + LIFT * (b.wz * b.vx - b.wx * b.vz)) * DT; b.vz += (-DRAG * sp * b.vz + LIFT * (b.wx * b.vy - b.wy * b.vx)) * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT; t += DT;
      if (b.y <= R && b.vy < 0) { const k = (y0 - R) / (y0 - b.y); b.x = x0 + (b.x - x0) * k; b.z = z0 + (b.z - z0) * k; t += (k - 1) * DT; break; } }
    const ex = to.x - b.x, ez = to.z - b.z, et = T - t; if (Math.abs(ex) + Math.abs(ez) < 0.02 && Math.abs(et) < 0.004) break; vx += ex / T; vz += ez / T; vy += et * G / 2;
  }
  return ball([from.x, from.y, from.z], [vx, vy, vz], w);
}
// The quickest way there that still clears the net by `over`.
export function shot(from, to, T, spin, s, over = 0.18, side = 0) { let b; for (let i = 0; i < 16; i++) { b = solve(from, to, T, spin, s, side); const f = future(b, s, 4); if (!f.net && (f.clear === null || f.clear > over)) break; T *= 1.07; } return b; }

// ---------- the racket ----------
export const LEVELS = { // help: how much a serve is steered into the box. tip, turn: how far off, in radians, the strings can be up or down, or sideways, and a shot still go in. soft: the gentlest hit that still carries, in m/s
  // head: how much bigger the strings are than a real racket's. top: the most pace in m/s. feet: how fast you are carried to the ball
  easy: { name: 'Easy', help: 0.9, tip: 0.23, turn: 0.25, soft: 6, head: 1.6, top: 26, feet: 8.4 }, club: { name: 'Club', help: 0.82, tip: 0.145, turn: 0.16, soft: 8, head: 1.35, top: 32, feet: 7.2 }, pro: { name: 'Pro', help: 0.7, tip: 0.105, turn: 0.115, soft: 9.5, head: 1.16, top: 40, feet: 6.5 }, legend: { name: 'Legend', help: 0.5, tip: 0.072, turn: 0.08, soft: 10.5, head: 1, top: 52, feet: 6 }, real: { name: 'Real', help: 0.2, tip: 0.05, turn: 0.056, soft: 11, head: 1, top: 58, feet: 5.6 },
};
// How fast the ball you throw up comes down, next to a real one. Slower gives you time to line it up.
export const FALL = { easy: 0.5, club: 0.62, pro: 0.8, legend: 0.94, real: 1 };
// How far under the top of the net a ball gets there.
function under(b0) { const b = copy(b0); for (let t = 0; t < 3; t += DT) { const z = b.z, sp = Math.hypot(b.vx, b.vy, b.vz); b.vy += (-G - DRAG * sp * b.vy) * DT; b.vz -= DRAG * sp * b.vz * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT; if ((z > 0) !== (b.z > 0)) return netAt(b.x) - b.y; if (b.y < -3) return 1.6; } return 1; }
const lev = o => { const L = LEVELS[o.level] || LEVELS.club, q = o.tune; return q ? { ...L, top: L.top * q.power, tip: L.tip * q.control, turn: L.turn * q.control } : L; }; // tune: what you have trained, in your career
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
// b: the ball. rv: how fast that part of the strings is moving. n: which way the strings face. o: { level, serve: 'deuce'|'ad'|null, lob, across, side }. off: how far from the middle, 0 to 1, and more than 1 on the frame.
// side: which way is across the strings, and across: how far that way the ball hit, -1 to 1. Off the middle, the racket twists in your hand and gives less.
export function strike(b, rv, n, o, s, off = 0) {
  const help = (LEVELS[o.level] || LEVELS.club).help, rim = off > 1; if (o.side && o.across) { const k = o.across * (rim ? 0.55 : 0.26) * (1.1 - help); n = n.map((v, i) => v + o.side[i] * k); const l = len(n); n = n.map(v => v / l); } off = Math.min(1, off);
  const bv = [b.vx, b.vy, b.vz], rel = [bv[0] - rv[0], bv[1] - rv[1], bv[2] - rv[2]]; let d = dot(rel, n); if (d > 0) { n = n.map(v => -v); d = -d; }
  const e = rim ? 0.3 : 0.74 - 0.34 * off * off, grab = (1 - help) * R, sp = [(b.wy * n[2] - b.wz * n[1]) * -grab, (b.wz * n[0] - b.wx * n[2]) * -grab, (b.wx * n[1] - b.wy * n[0]) * -grab], v = bv.map((q, i) => q - (1 + e) * d * n[i]), t = rel.map((q, i) => q - d * n[i]), L = lev(o); for (let i = 0; i < 3; i++) v[i] -= (t[i] + sp[i]) * 0.22; // the strings grip a spinning ball, so topspin climbs off them and slice dives
  { const q = dot(bv, n); for (let i = 0; i < 3; i++) v[i] -= (bv[i] - q * n[i]) * 0.5; } // it goes where you swing, more than where it was already going: a falling ball does not drag a smash into the net
  const speed = len(v), flat = Math.hypot(v[0], v[2]) || 1, rub = -t[1]; let spin = Math.max(-260, Math.min(330, rub * 34)); // strings going up the back of the ball: topspin
  const raw = ball([b.x, b.y, b.z], v, [spin * v[2] / flat, 0, -spin * v[0] / flat]); if (speed < 0.5) return raw;
  const back = v[2] > -0.25 * flat, dir = back ? Math.sign(v[0] || 1) * 0.6 : v[0] / -v[2]; if (!o.serve) return played(b, v, spin, off, rim, back, L, s, raw);
  // A serve: the same direction and about the same pace, with the landing spot pulled towards the box. The harder the level, the more it lands where you really hit it.
  const aid = L.help + (1 - L.help) * 0.42, k = (0.16 + 0.8 * aid) * (rim ? 0.45 : 1 - 0.3 * off * off); if (back) { raw.why = 'Strings facing the wrong way'; if (k < 0.7) return raw; }
  const f = future(raw, s, 4), land = f.net || back || !f.first ? null : f.first, pace = Math.max(13, Math.min(L.top * 1.25, speed)), hard = Math.min(1, (pace - 10) / 22);
  const deep = 4.5 + 1.3 * hard, real = land ? Math.max(-27, Math.min(3, land.z)) : f.net ? 2.6 + 6 * Math.max(0, under(raw)) : -13, z = real + (-deep - real) * k, why = rim ? 'Off the frame' : f.net ? (speed < 14 ? 'Swing faster' : 'Strings tipped down too far') : real < -SERVICE ? 'Strings tipped back too far' : ''; if (z > -1.2) { raw.why = why || 'Swing faster'; return raw; } // into the net, fair and square
  const q = boxSide(-1, o.serve), lo = q > 0 ? 0.3 : 0.35 - SIDE, hi = q > 0 ? SIDE - 0.35 : -0.3, x0 = b.x + dir * (b.z - z), x1 = Math.min(hi, Math.max(lo, x0)), x = x1 + Math.max(-4, Math.min(4, x0 - x1)) * (1 - k) * 0.75;
  const side = Math.max(-240, Math.min(240, -t[0] * 30)); spin = Math.max(-150, Math.min(300, spin + 90 * k)); // brush across the back of the ball and it bends in the air
  const dist = Math.hypot(x - b.x, z - b.z), r = shot({ x: b.x, y: Math.max(0.15, b.y), z: b.z }, { x, z }, Math.max(0.28, dist / pace * 1.04), spin, s, 0.08, side); r.why = -z > SERVICE ? why || 'Hit too long' : x * q < 0.3 ? 'Aimed at the wrong box' : Math.abs(x) > SIDE - 0.35 ? 'Aimed too wide' : ''; r.kind = Math.abs(side) > 110 && Math.abs(side) > spin * 0.7 ? 'Slice' : spin > 190 ? 'Kick' : ''; return r;
}
// A shot in a rally. Work out what you were trying to play, a drive or a lob, then see how far off the strings were. Close enough and it goes there, only a bit
// shorter or deeper. Further off, and the rest of the mistake stays in it: long, wide or into the net. why: what went wrong, in a few words.
function played(b, v, spin, off, rim, back, L, s, raw) {
  if (back) { raw.why = 'Strings facing the wrong way'; return raw; } const clamp = (q, lo, hi) => Math.min(hi, Math.max(lo, q)), speed = len(v), up = Math.atan2(v[1], Math.hypot(v[0], v[2])), yaw = Math.atan2(v[0], -v[2]), tilt = q => Math.atan2(q.vy, Math.hypot(q.vx, q.vz)), way = q => Math.atan2(q.vx, -q.vz);
  const pace = clamp(speed, 9.5, L.top), hard = clamp((pace - 10) / 22, 0, 1), turned = clamp(spin + 40 + 70 * hard, -150, 300), brush = spin > 60 ? 1 + Math.min(0.2, (spin - 60) / 900) : 1, care = (rim ? 0.35 : 1 - 0.4 * off * off) * (1.08 - 0.33 * hard) * brush, from = { x: b.x, y: Math.max(0.15, b.y), z: b.z };
  const aim = (deep, lob) => { const edge = SIDE - 0.3, x0 = b.x + v[0] / -v[2] * (b.z + deep), x = clamp(x0, -edge, edge), d = Math.hypot(x - b.x, deep + b.z); return shot(from, { x, z: -deep }, Math.max(0.28, d / (lob ? Math.min(pace, 14) * 0.5 : pace) * 1.04), lob ? Math.max(40, turned * 0.4) : turned, s, lob ? 2.2 : 0.1); };
  let deep = clamp(6.6 + 3.4 * hard - (spin < -60 ? 1.3 : 0), 4, 10), tip = L.tip * care, lob = false, o1 = aim(deep), err = up - tilt(o1); if (err > tip && speed < 24 && b.y < 1.7) { const o2 = aim(9.3, true), e2 = up - tilt(o2); if (Math.abs(e2) < tip * 1.7) { o1 = o2; err = e2; tip *= 1.7; deep = 9.3; lob = true; } } // tipped right back under a low ball: you meant to lob it
  err += Math.max(0, speed - L.top) * 0.012 * (1.1 - L.help); if (!lob) tip *= err > 0 ? 1.35 : 1 + 1.7 * clamp((b.y - 1.65) / 0.45, 0, 1); /* an open racket is the easier mistake to make, so there is more room that way, and a high ball is there to be hit down */ const e = clamp(err / tip, -1, 1); if (Math.abs(e) > 0.12) o1 = aim(clamp(deep + e * (e > 0 ? 1.7 : 2.6), 3.4, 11.5), lob);
  const past = (q, m) => Math.sign(q) * Math.max(0, Math.abs(q) - m), lift = clamp(past(err, tip), -0.9, 0.9), bend = clamp(past(yaw - way(o1), L.turn * care), -1, 1), s1 = Math.hypot(o1.vx, o1.vy, o1.vz) * (speed < L.soft ? 0.5 + 0.5 * speed / L.soft : 1), el = tilt(o1) + lift * 0.85, az = way(o1) + bend * 0.85;
  o1.vx = Math.sin(az) * Math.cos(el) * s1; o1.vz = -Math.cos(az) * Math.cos(el) * s1; o1.vy = Math.sin(el) * s1; o1.lob = lob; o1.why = rim ? 'Off the frame' : speed < L.soft ? 'Swing through it more' : Math.abs(bend) > Math.abs(lift) ? 'Strings turned too far round' : lift > 0 ? (speed > L.top + 3 ? 'Hit too hard' : 'Strings tipped back too far') : lift < 0 ? 'Strings tipped down too far' : off > 0.75 ? 'Off the edge of the strings' : ''; return o1;
}
