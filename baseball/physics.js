// How a baseball is pitched, hit, flies and bounces. No graphics, so node can test it.
// Home plate is at the middle (0, 0, 0) and the pitcher throws from -z. First base is to the right, +x. Metres and seconds.
export const R = 0.0368, G = 9.81, MOUND = 18.44, BASE = 27.43, DT = 1 / 240, RELEASE = 1.75, PLATE = 0.2159, WALL = 2.7;
const DRAG = 0.0062, LIFT = 0.00062, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ZONE = { x: PLATE + R, lo: 0.5, hi: 1.12 };
export const ball = (p, v = [0, 0, 0], w = [0, 0, 0]) => ({ x: p[0], y: p[1], z: p[2], vx: v[0], vy: v[1], vz: v[2], wx: w[0], wy: w[1], wz: w[2] });
// The wind only pushes a ball that has been hit. x and z: which way it blows, m/s.
export const wind = { x: 0, z: 0 }; export const setWind = (speed = 0, a = 0) => { wind.x = Math.sin(a) * speed; wind.z = -Math.cos(a) * speed; }; // a: 0 blows out to the middle, like angle()
const air = (b, dt) => { const high = b.fly ? Math.min(1, 0.35 + b.y / 14) : 0, vx = b.vx - wind.x * high, vz = b.vz - wind.z * high, s = Math.hypot(vx, b.vy, vz), ax = -DRAG * s * vx + LIFT * (b.wy * vz - b.wz * b.vy), ay = -G - DRAG * s * b.vy + LIFT * (b.wz * vx - b.wx * vz), az = -DRAG * s * vz + LIFT * (b.wx * b.vy - b.wy * vx); b.vx += ax * dt; b.vy += ay * dt; b.vz += az * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; };
// How far the fence is, by angle from straight away: 95 m down the lines, 112 m in the middle.
export const fence = a => 95 + 17 * Math.cos(Math.min(1, Math.abs(a) / (Math.PI / 4)) * Math.PI / 2);
export const angle = (x, z) => Math.atan2(x, -z); // 0 is straight over the pitcher, + is towards first base
export const fairAt = (x, z) => z < 0 && Math.abs(x) <= -z + R;
// Dirt or grass? The skin of the infield, the mound, round each base, and the track along the fence.
const D2 = BASE / Math.SQRT2; export function dirtAt(x, z) {
  if (Math.hypot(x, z) < 3.96 || Math.hypot(x, z + MOUND) < 2.75) return true; for (const [bx, bz] of [[D2, -D2], [0, -2 * D2], [-D2, -D2]]) if (Math.hypot(x - bx, z - bz) < 3.9) return true;
  const a = angle(x, z), r = Math.hypot(x, z); if (Math.abs(a) < Math.PI / 4 + 0.03) { if (r > fence(a) - 5) return true; const inside = Math.abs(x) + Math.abs(z + D2) < D2 - 2.4; return !inside && Math.hypot(x, z + MOUND) < 29 && z < 0; } return false;
}
export function step(b, dt) { // returns '', 'bounce' or 'wall'
  const r0 = Math.hypot(b.x, b.z); air(b, dt); let what = ''; if (b.y < R) { b.y = R; const dirt = dirtAt(b.x, b.z);
    if (b.vy < -0.9) { // the ground grips the ball: backspin checks it, topspin shoots it on, and it leaves turning
      const e = clamp((dirt ? 0.53 : 0.47) + b.vy * 0.006, 0.28, 0.55), mu = dirt ? 0.42 : 0.55, sx = b.vx + b.wz * R, sz = b.vz - b.wx * R, sl = Math.hypot(sx, sz) || 1, J = Math.min(mu * (1 + e) * -b.vy, sl * 2 / 7), jx = -J * sx / sl, jz = -J * sz / sl; b.vx += jx; b.vz += jz; b.wx -= jz / (0.4 * R); b.wz += jx / (0.4 * R); b.wy *= 0.6; b.vy *= -e; const soak = dirt ? 0.94 : 0.9; b.vx *= soak; b.vz *= soak; what = 'bounce'; }
    else { b.vy = 0; const s = Math.hypot(b.vx, b.vz), k = s > 0.05 ? Math.max(0, s - (dirt ? 2.1 : 2.8) * dt) / s : 0; b.vx *= k; b.vz *= k; b.wx = b.vz / R; b.wz = -b.vx / R; } }
  const a = angle(b.x, b.z), r = Math.hypot(b.x, b.z); if (Math.abs(a) < Math.PI / 4 + 0.02 && r > fence(a) - 0.2 && r0 <= fence(a) && b.y < WALL) { const nx = Math.sin(a), nz = -Math.cos(a), d = b.vx * nx + b.vz * nz; if (d > 0) { b.vx -= 1.4 * d * nx; b.vz -= 1.4 * d * nz; what = 'wall'; } } return what;
}
// ---------- pitches ----------
// k: how fast compared with their quickest. w: spin. Straight ones ride, curves drop, sliders slide.
export const PITCHES = { fast: { name: 'Fastball', k: 1, w: [-215, 25, 0] }, two: { name: 'Two-seamer', k: 0.97, w: [-120, 150, 0] }, change: { name: 'Changeup', k: 0.83, w: [-90, 60, 0] }, curve: { name: 'Curveball', k: 0.79, w: [235, -70, 0] }, slider: { name: 'Slider', k: 0.88, w: [20, -230, 0] }, cutter: { name: 'Cutter', k: 0.94, w: [-130, -140, 0] }, split: { name: 'Splitter', k: 0.86, w: [150, 30, 0] }, sweeper: { name: 'Sweeper', k: 0.82, w: [90, -330, 0] }, knuckle: { name: 'Knuckleball', k: 0.68, w: [0, 0, 0], float: true } };
export function pitch(from, to, v, w) { // the throw that gets there
  let vx = (to.x - from.x) / 1, vy, T = (to.z - from.z) / v, vz = v; vx = (to.x - from.x) / T; vy = (to.y - from.y) / T + G * T / 2; let b;
  for (let i = 0; i < 9; i++) { b = ball([from.x, from.y, from.z], [vx, vy, vz], w); let t = 0; while (b.z < to.z && t < 3) { air(b, DT); t += DT; } const o = (b.z - to.z) / b.vz, ex = to.x - (b.x - b.vx * o), ey = to.y - (b.y - b.vy * o); if (Math.abs(ex) + Math.abs(ey) < 0.002) break; vx += ex / t; vy += ey / t; } return ball([from.x, from.y, from.z], [vx, vy, vz], w);
}
export function crossing(b0, z = 0) { const b = { ...b0 }; let t = 0; while (b.z < z && t < 3) { air(b, DT); t += DT; } return { x: b.x, y: b.y, t, v: Math.hypot(b.vx, b.vy, b.vz) }; }
export const strike = p => Math.abs(p.x) <= ZONE.x && p.y >= ZONE.lo - R && p.y <= ZONE.hi + R;

// ---------- the bat ----------
export const LONG = 0.84, SWEET = 0.62; // from the bottom hand: the end of the bat and the best part of it
export const LEVELS = { // help: how much a hit is steered. fat: how much thicker the bat is than it looks. boost: how much harder it hits, because a controller weighs nothing
  easy: { name: 'Easy', help: 0.85, fat: 2.6, boost: 1.95 }, club: { name: 'Club', help: 0.6, fat: 1.95, boost: 1.74 }, pro: { name: 'Pro', help: 0.32, fat: 1.45, boost: 1.6 }, legend: { name: 'Legend', help: 0.1, fat: 1.1, boost: 1.48 }, real: { name: 'Real', help: 0, fat: 0.92, boost: 1.42 },
};
// b: the ball. d: which way the bat points. bv: how fast it is moving there. along: how far up the bat it met. o: how far above (+) or below (-) the middle of the bat, -1 to 1.
export function hit(b, d, bv, along, o, level, power = 1) { // power: what you have trained, in your career
  const L = LEVELS[level] || LEVELS.club, vp = Math.hypot(b.vx, b.vy, b.vz), sw = Math.hypot(...bv); let nx = -d[2], nz = d[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (nx * bv[0] + nz * bv[2] < 0) { nx = -nx; nz = -nz; } // square to the bat
  const far = clamp(1 - ((along - SWEET) / 0.36) ** 2, 0.12, 1), mid = 1 - 0.5 * o * o, hard = (0.2 * vp + 1.18 * sw * L.boost * power) * (0.35 + 0.65 * far) * mid, ev = clamp(hard > 40 ? 40 + (hard - 40) * 0.6 : hard, 3, 52); let yaw = Math.atan2(nx, -nz); if (Math.abs(yaw) > 2.4) return null; if (Math.abs(yaw) < 1.25) yaw = clamp(yaw, -1.25, 1.25) * (1 - 0.38 * L.help);
  const path = Math.atan2(bv[1], Math.hypot(bv[0], bv[2]) || 1), raw = path * 0.7 + o * 0.95 + 0.12, want = 0.33 + o * 0.3, el = clamp(raw + (want - raw) * L.help, -0.8, 1.35), c = Math.cos(el), vx = Math.sin(yaw) * c * ev, vz = -Math.cos(yaw) * c * ev, back = clamp(130 + o * 170, -160, 260); // under the ball: backspin, and it carries
  return Object.assign(ball([b.x, b.y, b.z], [vx, Math.sin(el) * ev, vz], [back * Math.cos(yaw), yaw * -60, back * Math.sin(yaw)]), { fly: 1, far, el, ev });
}
// Only just got a piece of it: how likely, by how far off the middle it was. It carries on past you, up or down a little.
export const thin = (o, level) => Math.abs(o) > 1 - 0.16 * (1 - (LEVELS[level] || LEVELS.club).help);
export function tip(b, o) { const k = 0.86 + Math.random() * 0.06, up = Math.sign(o) * (0.05 + Math.random() * 0.3); return Object.assign(ball([b.x, b.y, b.z], [b.vx * k + (Math.random() - 0.5) * 5, b.vy * k + up * Math.abs(b.vz), b.vz * k], [Math.sign(o) * -240, 0, 0]), { fly: 1, tip: 1, up }); }
// Will a wooden bat break? In on the hands or off the very end, against a quick one.
export const snaps = (along, b) => { const bad = clamp((0.44 - along) / 0.16, 0, 1) + clamp((along - 0.785) / 0.06, 0, 1), v = Math.hypot(b.vx, b.vy, b.vz); return Math.random() < bad * clamp((v - 17) / 16, 0, 1) * 0.75; };
