// How a table tennis ball flies, bounces, meets the net and leaves a bat. No graphics in here, so node can test it.
// You are at +z and hit towards -z. The net stands at z = 0. Metres and seconds.
export const H = 0.76, L = 1.37, W = 0.7625, NET = 0.1525, WIDE = 0.915, R = 0.02, G = 9.81, TOP = H + R, DT = 1 / 480;
const DRAG = 0.115, LIFT = 0.0038, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ball = (p, v = [0, 0, 0], w = [0, 0, 0]) => ({ x: p[0], y: p[1], z: p[2], vx: v[0], vy: v[1], vz: v[2], wx: w[0], wy: w[1], wz: w[2] });
export const over = (x, z, m = 0.008) => Math.abs(x) <= W + m && Math.abs(z) <= L + m; // is this spot above the table?
function fly(b, dt) { const sp = Math.hypot(b.vx, b.vy, b.vz), ax = -DRAG * sp * b.vx + LIFT * (b.wy * b.vz - b.wz * b.vy), ay = -G - DRAG * sp * b.vy + LIFT * (b.wz * b.vx - b.wx * b.vz), az = -DRAG * sp * b.vz + LIFT * (b.wx * b.vy - b.wy * b.vx); b.vx += ax * dt; b.vy += ay * dt; b.vz += az * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; }
// The ground, or the table, grabs the bottom of a spinning ball: topspin kicks on, backspin holds up.
function grab(b, e, mu) { const vn = Math.abs(b.vy), sx = b.vx + b.wz * R, sz = b.vz - b.wx * R, s = Math.hypot(sx, sz) || 1, k = Math.min(0.4, mu * (1 + e) * vn / s), kx = -k * sx, kz = -k * sz; b.vy = vn * e; b.vx += kx; b.vz += kz; b.wz += kx * 1.5 / R; b.wx -= kz * 1.5 / R; }
// One small step. Returns what happened: '', 'table', 'net', 'side' or 'floor'.
export function step(b, dt = DT) {
  const x0 = b.x, y0 = b.y, z0 = b.z; fly(b, dt); let what = '';
  if ((z0 > 0) !== (b.z > 0)) { const k = z0 / (z0 - b.z), y = y0 + (b.y - y0) * k, x = x0 + (b.x - x0) * k, top = H + NET;
    if (Math.abs(x) < WIDE + R && y < top + R && y > H - 0.02) { what = 'net'; b.x = x; if (y > top - 0.012) { b.vz *= 0.55; b.vx *= 0.75; b.vy = Math.abs(b.vy) * 0.25 + 0.55; b.y = top + R + 0.004; } else { b.z = Math.sign(z0) * (R + 0.006); b.vz *= -0.14; b.vx *= 0.3; b.vy *= 0.35; } b.wx *= 0.25; b.wy *= 0.25; b.wz *= 0.25; } }
  if (b.y < TOP && over(b.x, b.z)) {
    if (y0 >= TOP - 1e-7) { if (b.vy < 0) { const e = clamp(0.93 - 0.012 * Math.abs(b.vy), 0.8, 0.92); grab(b, e, 0.24); b.y = TOP + (TOP - b.y) * e; what = what || 'table'; } }
    else if (b.y > H - 0.06) { if (Math.abs(z0) > L) { b.z = Math.sign(z0) * (L + 0.012); b.vz *= -0.45; } else if (Math.abs(x0) > W) { b.x = Math.sign(x0) * (W + 0.012); b.vx *= -0.45; } else { b.y = H - 0.07; b.vy = -Math.abs(b.vy) * 0.5; } what = what || 'side'; }
  }
  if (b.y < R && b.vy < 0) { const slow = b.vy > -0.35; grab(b, 0.76, 0.3); b.y = R; if (slow) { b.vy = 0; b.vx *= 0.985; b.vz *= 0.985; } else what = what || 'floor'; }
  return what;
}
// Everything that will happen to a ball nobody touches, until it has bounced twice on one half or dropped to the floor.
export function future(b0, max = 3) {
  const b = { ...b0 }, pts = [{ t: 0, x: b.x, y: b.y, z: b.z, n: 0, side: 0, vy: b.vy, vz: b.vz }], hits = []; let net = false, land = null, clear = null, bad = false, top = b.y;
  for (let t = DT, i = 1; t < max; t += DT, i++) { const y0 = b.y, z0 = b.z, w = step(b); if (!hits.length && b.y > top) top = b.y; if ((z0 > 0) !== (b.z > 0) && clear === null) clear = b.y - R - H - NET;
    if (w === 'net') net = true; if (w === 'side') bad = true; if (!land && (w === 'table' || (y0 >= TOP && b.y < TOP))) land = { x: b.x, z: b.z, t }; if (w === 'table') hits.push({ x: b.x, z: b.z, t, s: Math.sign(b.z) });
    if (w || i % 4 === 0) pts.push({ t, x: b.x, y: b.y, z: b.z, n: hits.length, side: hits.length ? hits.at(-1).s : 0, vy: b.vy, vz: b.vz }); if (w === 'floor' || (hits.length > 1 && hits.at(-1).s === hits.at(-2).s) || hits.length > 3 || Math.abs(b.z) > 9 || Math.abs(b.x) > 7) break; }
  return { pts, hits, net, land, clear, bad, top };
}
// Is a shot hit from the half `from` (+1 or -1) good? A serve has to bounce on the server's own half first.
export const good = (f, from, serve = false) => serve ? f.hits.length > 1 && f.hits[0].s === from && f.hits[1].s === -from : !!f.hits.length && f.hits[0].s === -from;
// Spin forward (or back) and round, for a ball going the way (x, z). A ball spinning round is tipped over a little as well, so it kicks sideways off the table the way it curved.
const whirl = (x, z, spin, side) => [spin * z - 0.4 * side * x, side, -spin * x - 0.4 * side * z];
// The speed to hit a ball with so that it comes down on a spot on the table. T: how long it should take. spin: rad/s, forward or backward. side: rad/s round and round.
export function solve(from, to, T, spin = 0, side = 0) {
  const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 1, w = whirl(dx / d, dz / d, spin, side); let vx = dx / T, vz = dz / T, vy = (TOP - from.y) / T + G * T / 2, b;
  for (let i = 0; i < 26; i++) { b = ball([from.x, from.y, from.z], [vx, vy, vz], w); let t = 0, x0, y0, z0; do { x0 = b.x; y0 = b.y; z0 = b.z; fly(b, DT); t += DT; } while (t < 4 && !(b.y <= TOP && b.vy < 0)); const k = clamp((y0 - TOP) / ((y0 - b.y) || 1), 0, 1); b.x = x0 + (b.x - x0) * k; b.z = z0 + (b.z - z0) * k; t += (k - 1) * DT;
    const ex = to.x - b.x, ez = to.z - b.z, et = T - t; if (Math.abs(ex) + Math.abs(ez) < 0.006 && Math.abs(et) < 0.004) break; const k2 = i > 12 ? 0.6 : 1; vx += ex / T * k2; vz += ez / T * k2; vy += et * G / 2 * k2; }
  return ball([from.x, from.y, from.z], [vx, vy, vz], w);
}
// The quickest way there that still clears the net by `gap`, and never goes up out of sight. top: how high over the table it may go.
export function shot(from, to, T, spin = 0, side = 0, gap = 0.03, top = 0.55) {
  const s = Math.sign(from.z) || 1, roof = Math.max(H + top, from.y + 0.12); let best = null, low = 99; const go = (t, k) => { const b = solve(from, to, t, spin * k, side * k), f = future(b, 2.6); if (!good(f, s) || f.net || f.bad || !(f.clear > gap)) return null; if (f.top < low) { low = f.top; best = b; } return f.top <= roof ? b : null; };
  for (const k of [1, 0.6, 0.25]) { for (let i = 0; i < 15; i++) { const b = go(T * 1.06 ** i, k); if (b) return b; } for (let i = 1; i < 9; i++) { const b = go(T * 0.94 ** i, k); if (b) return b; } } // too slow goes high, too much spin will not come down: so a little quicker, then a little less spin
  if (best && low < H + 1.1) return best; for (let t = 0.34; t < 0.75; t += 0.05) { const b = solve(from, { x: to.x * 0.6, z: -s * 0.9 }, t), f = future(b, 2.6); if (good(f, s) && !f.net) return b; } return solve(from, to, 0.5);
}
// A serve: down on your own half, up over the net, and down on a spot on the other half. v: about how fast.
export function serveShot(from, to, v = 5, spin = 0, side = 0, gap = 0.012) {
  const s = Math.sign(from.z) || 1, z0 = Math.abs(from.z); let best = null, aim = to.x; const go = (u, z1) => { // hit it at u metres a second, down at z1 on your own half
    const b = solve(from, { x: from.x + (aim - from.x) * (z0 - z1) / (z0 + Math.abs(to.z)), z: s * z1 }, Math.max(0.03, (z0 - z1) / u), spin, side), f = future(b, 2.4); if (!good(f, s, true) || f.net || f.clear < gap) return null; const q = f.hits[1], e = Math.abs(Math.abs(q.z) - Math.abs(to.z)) + Math.abs(u - v) * 0.04; return { b, e, u, z1, x: q.x }; };
  const keep = r => { if (r && (!best || r.e < best.e)) best = r; }; for (const z1 of [0.72, 0.92, 1.1, 1.24]) if (z0 - z1 > 0.1) for (let u = 1.7; u < 10; u *= 1.17) keep(go(u, z1)); if (!best) return Math.abs(spin) + Math.abs(side) > 40 ? serveShot(from, to, v, spin * 0.55, side * 0.55, gap) : solve(from, { x: from.x * 0.5, z: s * 0.8 }, 0.16, 0, 0);
  for (const d of [0.06, 0.025]) { const { u, z1 } = best; keep(go(u * (1 + d), z1)); keep(go(u * (1 - d), z1)); } aim += to.x - best.x; const { u, z1 } = best; return (go(u, z1) || best).b; // side spin bends it, so aim off a little
}

// What sort of spin a ball has, going the way it is going: { kind, rpm }
export function spinOf(b) { const f = Math.hypot(b.vx, b.vz) || 1, along = (b.wx * b.vz - b.wz * b.vx) / f, side = Math.abs(b.wy), k = Math.max(Math.abs(along), side); return { kind: k < 55 ? '' : side > Math.abs(along) ? 'side' : along > 0 ? 'top' : 'back', rpm: Math.round(k * 9.55 / 50) * 50, along }; }

// ---------- the bat ----------
export const LEVELS = { // soak: how much of their spin is taken off it for you. help: how well a serve is steered. tip, turn: how far off, in radians, the bat can be up or down, or sideways, and the ball still go in. soft: the gentlest touch that still carries. head: how much bigger the bat is than a real one. top: the most pace in m/s. wild: how badly a serve can be hit and still go in
  easy: { name: 'Easy', soak: 0.84, help: 0.9, tip: 0.3, turn: 0.34, soft: 1.9, head: 1.5, top: 8.5, wild: 0.95 }, club: { name: 'Club', soak: 0.66, help: 0.8, tip: 0.205, turn: 0.235, soft: 2.6, head: 1.32, top: 11.5, wild: 0.75 }, pro: { name: 'Pro', soak: 0.5, help: 0.68, tip: 0.145, turn: 0.16, soft: 3, head: 1.18, top: 15, wild: 0.58 }, legend: { name: 'Legend', soak: 0.36, help: 0.5, tip: 0.085, turn: 0.095, soft: 3.3, head: 1.05, top: 20, wild: 0.42 }, real: { name: 'Real', soak: 0.15, help: 0.25, tip: 0.058, turn: 0.066, soft: 3.5, head: 1, top: 22, wild: 0.32 },
};
// What each bat does. speed: how lively it is. spin: how hard the rubber grips. head: how big. pips: it slides off the ball, so their spin goes back the other way. sure: how much more forgiving.
// How fast the ball you throw up comes down, next to a real one. Slower gives you time to line it up.
export const FALL = { easy: 0.42, club: 0.55, pro: 0.75, legend: 0.92, real: 1 };
export const RUBBER = { classic: { speed: 1, spin: 1 }, blue: { speed: 1.2, spin: 0.85, sure: 0.92 }, sticky: { speed: 0.92, spin: 1.55 }, gold: { speed: 1.1, spin: 1.25, head: 0.96, sure: 0.9 }, pips: { speed: 0.88, spin: 0.35, pips: true, sure: 1.1 }, pen: { speed: 1.06, spin: 1.2, head: 0.93 }, big: { speed: 0.9, spin: 0.9, head: 1.3, sure: 1.05 }, sand: { speed: 0.95, spin: 0.25, sure: 1.18 }, thong: { speed: 0.8, spin: 0.6, head: 1.05 }, pan: { speed: 1.28, spin: 0.1, head: 1.2, sure: 0.95 }, stump: { speed: 1.22, spin: 0.4, head: 0.95 }, feather: { speed: 0.94, spin: 1, sure: 1.2 }, pizza: { speed: 0.93, spin: 1.3, sure: 1.06, head: 1.04 }, dragon: { speed: 1.15, spin: 1.25 }, galaxy: { speed: 1.02, spin: 1.7, sure: 0.98 }, crown: { speed: 1.18, spin: 1.35, sure: 1.05, head: 1.03 }, biscuit: { speed: 0.92, spin: 1.1, sure: 1.2 }, melon: { speed: 1.12, spin: 1.3 }, star: { speed: 1.12, spin: 1.5, sure: 1.05, head: 1.02 } };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a);
// What the rubber really does to the ball. b: the ball. rv: how fast that part of the bat moves. n: which way the face points. off: how far from the middle, 0 to 1, more than 1 on the edge.
export function rubber(b, rv, n, off = 0, soak = 0, g = RUBBER.classic) { // g: which bat
  const v = [b.vx, b.vy, b.vz], w = [b.wx, b.wy, b.wz].map(q => q * (1 - (g.pips ? soak * 0.3 : soak))); let rel = v.map((q, i) => q - rv[i]), d = dot(rel, n); if (d > 0) { n = n.map(q => -q); d = -d; }
  const e = off > 1 ? 0.35 : clamp((0.84 - 0.28 * off * off) * g.speed, 0.2, 1.1), grip = g.pips ? 0.12 : 0.5 * Math.min(1, 0.45 + 0.55 * g.spin), r = n.map(q => -q * R), slip = rel.map((q, i) => q - d * n[i] + cross(w, r)[i]), J = slip.map(q => q * (off > 1 ? -0.15 : -grip)), out = v.map((q, i) => q - (1 + e) * d * n[i] + J[i]), dw = cross(n, J).map(q => -1.5 / R * 1.45 * Math.max(0.6, g.spin) * q); // a bit livelier than real rubber, so that brushing the ball shows
  return ball([b.x, b.y, b.z], out, w.map((q, i) => q + dw[i]));
}
// The same, then steered towards the table by as much as the level helps. o: { level, serve }
export function strike(b, rv, n, o, off = 0) {
  const A = LEVELS[o.level] || LEVELS.club, q0 = o.tune || { power: 1, control: 1, spin: 1 }, g0 = RUBBER[o.bat] || RUBBER.classic, g = { ...g0, speed: g0.speed * q0.power, spin: g0.spin * q0.spin }, sure = (g.sure || 1) * q0.control, max = A.top * g.speed, raw = rubber(b, rv, n, off, A.soak, g), v = [raw.vx, raw.vy, raw.vz], speed = len(v), flat = Math.hypot(v[0], v[2]) || 1; if (speed < 0.4) return raw;
  const back = v[2] > -0.2 * flat, dir = back ? Math.sign(v[0] || 1) * 0.5 : v[0] / -v[2], d = [v[0] / flat, v[2] / flat], keep = 1 - A.help * 0.35, spin = clamp((raw.wx * d[1] - raw.wz * d[0]) * keep, -300, 460), side = clamp(raw.wy * keep, -260, 260), rim = off > 1;
  if (o.serve) { // the further off the bat was, the less it is helped: a bit wild lands long or wide, very wild misses the table
    const steep = Math.atan2(v[1], flat), wide = Math.abs(Math.atan2(v[0], -v[2])), wild = Math.max(Math.abs(steep + 0.1), wide); if (back) { raw.why = 'Hit it towards the table'; return raw; }
    if (wild > A.wild * 1.25) { raw.why = wide > Math.abs(steep + 0.1) ? 'Bat turned too far round' : steep > 0 ? 'Bat tipped back too far' : 'Bat tipped down too far'; return raw; }
    const past = clamp((wild - A.wild) / (A.wild * 0.25), 0, 1) * (1 - A.help), z = clamp(0.45 + (speed - 2) * 0.13, 0.4, 1.2), loose = (1 - A.help) * 0.9, x = clamp(b.x + dir * (b.z + z), -W - 0.2 * (1 - A.help) * 4, W + 0.2 * (1 - A.help) * 4), aim = clamp(x, 0.09 - W, W - 0.09);
    const r = serveShot({ ...b, y: Math.max(b.y, H + (A.help > 0.7 ? 0.18 : 0.1)) }, { x: aim + (x - aim) * loose, z: -z * (1 + (steep > 0.5 ? loose * 0.5 : 0) + past * 0.6) }, clamp(speed, 3, 9), clamp(spin, -260, 300), clamp(side, -220, 220)); r.why = speed > 8 ? 'Hit too hard' : Math.abs(x) > W ? 'Aimed too wide' : ''; return r; }
  // Work out the shot you were trying to play, then see how far off the bat was. Close enough and it goes there. Further off, and the rest of the mistake stays in: long, wide or into the net.
  if (back) { raw.why = 'Bat facing the wrong way'; return raw; }
  const pace = clamp(speed, 3.4, max), hard = clamp((pace - 3.5) / 8, 0, 1), care = (rim ? 0.35 : 1 - 0.4 * off * off) * (1 - 0.35 * hard) * (spin > 120 ? 1.15 : 1), tip = A.tip * care * sure, turn = A.turn * care * sure, up = Math.atan2(v[1], flat), yaw = Math.atan2(v[0], -v[2]);
  const deep = 0.8 + 0.3 * hard - (spin < -60 ? 0.12 : 0), aim = z => { const edge = W - 0.08, x0 = b.x + dir * (b.z - z), x = clamp(x0, -edge, edge); return shot(b, { x, z }, Math.max(0.12, Math.hypot(x - b.x, z - b.z) / pace), spin, side, 0.012 + 0.03 * (1 - hard)); };
  let o1 = aim(-deep); const tilt = q => Math.atan2(q.vy, Math.hypot(q.vx, q.vz)), err = up - tilt(o1) + Math.max(0, speed - max) * 0.02, e = clamp(err / tip, -1, 1); if (Math.abs(e) > 0.15) o1 = aim(-clamp(deep + e * 0.22, 0.45, 1.27)); // even a good one lands shorter or deeper
  const past = (q, m) => Math.sign(q) * Math.max(0, Math.abs(q) - m), lift = clamp(past(err, tip), -0.9, 0.9), bend = clamp(past(yaw - Math.atan2(o1.vx, -o1.vz), turn), -1, 1), s1 = Math.hypot(o1.vx, o1.vy, o1.vz) * (speed < A.soft ? 0.45 + 0.55 * speed / A.soft : 1), el = tilt(o1) + lift * 0.8, az = Math.atan2(o1.vx, -o1.vz) + bend * 0.8;
  o1.vx = Math.sin(az) * Math.cos(el) * s1; o1.vz = -Math.cos(az) * Math.cos(el) * s1; o1.vy = Math.sin(el) * s1; o1.why = rim ? 'Off the edge of the bat' : speed < A.soft ? 'Too soft' : Math.abs(bend) > Math.abs(lift) ? 'Bat turned too far round' : lift > 0 ? (speed > max ? 'Hit too hard' : 'Bat tipped back too far') : lift < 0 ? 'Bat tipped down too far' : ''; return o1;
}
