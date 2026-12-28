// The catching games: edges to the slips, and big hits coming down out of the sky. Your hands are the ones you have.
export const GRAV = 9.8, DT = 1 / 240;
// How it goes at each level. slip: how fast the edges come, m/s. reach: how far from your middle they go. hand: how near the ball has to be to your palm. sky: seconds in the air. stray: how far you may have to move. wind: how much it drifts.
export const CATCH = {
  rookie: { slip: 12.5, reach: 0.42, hand: 0.2, sky: 3.1, stray: 0.35, wind: 0, more: 0.008 }, club: { slip: 16, reach: 0.55, hand: 0.17, sky: 3.6, stray: 0.7, wind: 0.25, more: 0.011 }, pro: { slip: 20, reach: 0.68, hand: 0.148, sky: 4.1, stray: 1.2, wind: 0.6, more: 0.013 },
  legend: { slip: 24.5, reach: 0.78, hand: 0.13, sky: 4.6, stray: 1.8, wind: 1, more: 0.013 }, insane: { slip: 29, reach: 0.88, hand: 0.116, sky: 5, stray: 2.5, wind: 1.5, more: 0.013 },
};
const rnd = (a, b, r) => a + r() * (b - a);
export function stepCatch(b, dt) { // drag is small enough to leave out; the wind pushes one way and then a little back
  for (let left = dt; left > 1e-6; left -= DT) { const h = Math.min(DT, left); b.t += h; const w = b.wind * Math.sin(b.t * 1.9 + 0.4); b.v.x += (b.side.x * w) * h; b.v.z += (b.side.z * w) * h; b.v.y -= GRAV * h; b.p.x += b.v.x * h; b.p.y += b.v.y * h; b.p.z += b.v.z * h; } return b;
}
// One to catch. from: where it is hit. me: { x, z, h } your feet and how high your eyes are. n: how many you have held, as it gets quicker.
export function feed(kind, level, from, me, n = 0, r = Math.random) {
  const C = CATCH[level], dx = me.x - from.x, dz = me.z - from.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, side = { x: -uz, z: ux }, up = 1 + Math.min(0.6, n * C.more); let T, off, y, on = 0;
  if (kind === 'slips') { const reach = Math.min(0.95, C.reach * (1 + n * 0.006)); off = (r() < 0.5 ? -1 : 1) * rnd(reach * 0.25, reach, r); y = rnd(me.h * 0.24, me.h * 0.98, r); if (Math.abs(off) > 0.6) y = Math.max(y, me.h * 0.35); T = d / (C.slip * up); on = -0.32; }
  else { const s = C.stray * (1 + n * 0.02), a = r() * 6.28, q = Math.sqrt(rnd(0.05, 1, r)) * s; off = Math.cos(a) * q; on = Math.sin(a) * q * 0.8 - 0.25; y = me.h * 0.86; T = C.sky * rnd(0.88, 1.1, r); }
  const to = { x: me.x + side.x * off + ux * on, y, z: me.z + side.z * off + uz * on }, wind = kind === 'slips' ? 0 : C.wind * (r() < 0.5 ? -1 : 1) * rnd(0.5, 1, r), v = { x: (to.x - from.x) / T, y: (to.y - from.y) / T + GRAV * T / 2, z: (to.z - from.z) / T };
  for (let i = 0; i < 3; i++) { const b = stepCatch({ p: { ...from }, v: { ...v }, t: 0, wind, side }, T); v.x -= (b.p.x - to.x) / T; v.y -= (b.p.y - to.y) / T; v.z -= (b.p.z - to.z) / T; } // allow for the wind
  return { p: { ...from }, v, t: 0, wind, side, to, T, off, kind };
}
// Does the ball meet a hand in this moment? a, b: the ball before and after. h0, h1: the palm before and after. Returns how close it came.
export function near(a, b, h0, h1) {
  const px = a.x - h0.x, py = a.y - h0.y, pz = a.z - h0.z, dx = b.x - a.x - h1.x + h0.x, dy = b.y - a.y - h1.y + h0.y, dz = b.z - a.z - h1.z + h0.z, l = dx * dx + dy * dy + dz * dz, t = l < 1e-9 ? 0 : Math.max(0, Math.min(1, -(px * dx + py * dy + pz * dz) / l));
  return Math.hypot(px + dx * t, py + dy * t, pz + dz * t);
}
export const palmSize = (level, both) => CATCH[level].hand + (both ? 0.045 : 0); // two hands together make a bigger target
