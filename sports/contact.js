// How fast a point on your racket or bat was going, and which way it faced, at the moment it met the ball. Shared by tennis, table tennis and baseball.
// A swing turns so fast that an average over the last few frames points at where it was, not where it is. This looks at the last two frames, and bends the answer by how much the swing was speeding up.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]);
// P: where that point was, oldest first, [[x, y, z], ...], at least two. T: when, in seconds. u: how far between the last two frames it met the ball, 0 to 1.
export function speedAt(P, T, u = 1) {
  const n = P.length, h = Math.max(1 / 240, T[n - 1] - T[n - 2]), v = sub(P[n - 1], P[n - 2]).map(q => q / h), m = Math.max(0, n - 4), H = Math.max(1 / 240, T[n - 1] - T[m]), old = sub(P[n - 1], P[m]).map(q => q / H); if (n < 3) return v;
  if (len(v) < 0.45 * len(old)) return old; // the headset gave us the same place twice
  const h2 = Math.max(1 / 240, T[n - 2] - T[n - 3]), w = sub(P[n - 2], P[n - 3]).map(q => q / h2), k = (u - 0.5) * 2 * h / (h + h2), d = v.map((q, i) => (q - w[i]) * k), most = 0.3 * len(v), l = len(d), f = l > most ? most / l : 1; // never by much, or a shaky hand would count
  return v.map((q, i) => q + d[i] * f);
}
// The same for a thing held in the hand. hist: [{ p, q, t }] of three.js places, oldest first. at: the point on it. v: a spare Vector3
export const swungAt = (hist, at, u, v) => speedAt(hist.map(h => v.copy(at).applyQuaternion(h.q).add(h.p).toArray()), hist.map(h => h.t), u);
