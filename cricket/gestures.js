// Arms, legs and backs posed on top of whatever a player is already doing: clapping, hands on heads, arms out like an aeroplane, sliding on the grass, going down on one knee.
// Everything is worked out as the body sees it: +z the way he faces, +y up, +x his left.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), A = V(), B = V(), C = V(), D = V(), E = V(), F = V(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), ID = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const NEED = ['L_UpperArm', 'L_Forearm', 'L_Hand', 'R_UpperArm', 'R_Forearm', 'R_Hand', 'L_Thigh', 'L_Calf', 'L_Foot', 'R_Thigh', 'R_Calf', 'R_Foot', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'];
const ease = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, sin = Math.sin, abs = Math.abs;
export function bonesOf(p) { const b = {}; p.root.traverse(n => { const k = /^Bip01_(.+)$/.exec(n.name.replace(/ /g, '_'))?.[1]; if (k && NEED.includes(k)) b[k] = n; }); return b; }
const keep = (p, n) => { if (!p.held.some(h => h.b === n) && !Object.values(p.joints).some(j => j.b === n)) p.held.push({ b: n, raw: n.quaternion.clone() }); };
const turned = (n, root, out) => { out.identity(); for (; n && n !== root; n = n.parent) out.premultiply(n.quaternion); return out; };
const place = (n, root, out) => { out.set(0, 0, 0); for (; n && n !== root; n = n.parent) out.applyQuaternion(n.quaternion).add(n.position); return out; };
const turn = (p, n, r) => { keep(p, n); turned(n.parent, p.root, qc); n.quaternion.premultiply(qc).premultiply(r).premultiply(qc.invert()); };
const lean = (p, n, ax, a) => { if (n && abs(a) > 0.002) turn(p, n, qa.setFromAxisAngle(ax, a)); };
function aim(p, n, child, x, y, z, w) { turned(n, p.root, qb); A.copy(child.position).normalize().applyQuaternion(qb); B.set(x, y, z).normalize(); qa.setFromUnitVectors(A, B); if (w < 1) qa.copy(qb.copy(ID).slerp(qa, w)); turn(p, n, qa); }
function leg(p, b, s, to, w) { // the foot goes to a spot and the knee goes where it must
  const T = b[s + '_Thigh'], K = b[s + '_Calf'], G = b[s + '_Foot'], h = place(T, p.root, C), k = place(K, p.root, D), f = place(G, p.root, E), l1 = k.distanceTo(h), l2 = f.distanceTo(k); F.copy(f).lerp(to, w).sub(h); const d = Math.min(F.length(), (l1 + l2) * 0.998); F.normalize(); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const q = turned(G, p.root, new THREE.Quaternion()), pole = V().set(s === 'L' ? 0.15 : -0.15, 0, 1).addScaledVector(F, -F.z).normalize(), u = F.clone().multiplyScalar(x).addScaledVector(pole, y), v = F.clone().multiplyScalar(d).sub(u); aim(p, T, K, u.x, u.y, u.z, 1); aim(p, K, G, v.x, v.y, v.z, 1); keep(p, G); turned(K, p.root, qc); G.quaternion.copy(qc.invert().multiply(q));
}
// Each one: t is seconds in, k somebody's own number so no two are in step. It says where the upper arms (U) and forearms (F) point, for the left side; the right is the mirror image unless given as R.
export const MOVES = {
  clap: (t, k) => { const c = abs(sin(t * (7.5 + k % 3 * 0.8) + k)); return { U: [0.32, -0.78, 0.5], F: [-0.42 + c * 0.34, 0.42, 0.8] }; },
  overhead: (t, k) => { const c = abs(sin(t * 6.4 + k)); return { U: [0.4, 0.8, 0.28], F: [-0.42 + c * 0.45, 0.9, 0.2] }; },
  head: (t, k) => ({ U: [0.86, 0.42, 0.24], F: [-0.8, 0.62, -0.1], back: -0.1 + 0.02 * sin(t * 2 + k), nod: -0.12 }),
  hips: (t, k) => ({ U: [0.62, -0.78, -0.22], F: [-0.72, -0.62, 0.42], nod: 0.16 + 0.05 * sin(t * 1.3 + k) }),
  plane: (t, k) => ({ U: [1, 0.05 + 0.2 * sin(t * 3 + k), -0.05], F: [1, 0.12 + 0.2 * sin(t * 3 + k), 0.02], R: { U: [-1, 0.05 - 0.2 * sin(t * 3 + k), -0.05], F: [-1, 0.12 - 0.2 * sin(t * 3 + k), 0.02] }, roll: 0.16 * sin(t * 3 + k), nod: -0.15 }),
  hoist: t => ({ U: [0.35, -0.85, 0.3], F: [0.1, -0.2, 0.95], R: { U: [-0.16, 0.97, 0.12], F: [-0.02, 1, 0.08 + 0.05 * sin(t * 9)] }, back: -0.1, nod: -0.22 }),
  pump: (t, k) => { const c = 0.5 + 0.5 * sin(t * 8 + k); return { U: [0.4, -0.8, 0.35], F: [0, 0.3, 0.95], R: { U: [-0.35, -0.55 + 0.6 * c, 0.6], F: [0.1, 0.95, 0.45 - 0.3 * c] }, back: 0.12 * c }; },
  fives: (t, k) => ({ U: [0.35, -0.9, 0.15], F: [0.05, -0.4, 0.9], R: { U: [-0.2, 0.45 + 0.25 * sin(t * 5 + k), 0.8], F: [-0.05, 0.92, 0.35 + 0.3 * sin(t * 5 + k)] } }),
  huddle: (t, k) => ({ U: [0.82, 0.02, 0.5], F: [0.5, 0.05 + 0.05 * sin(t * 4 + k), 0.85], back: 0.2 }),
  mine: t => ({ U: [0.55, -0.6, 0.55], F: [0.1, 0.5, 0.85], R: { U: [-0.45, 0.86, 0.2], F: [-0.3 + 0.35 * sin(t * 9), 0.95, 0.1] }, nod: -0.25 }),
  appeal: (t, k) => ({ U: [0.34, 0.75, 0.55], F: [0.1, 0.92, 0.35], back: -0.22 + 0.04 * sin(t * 11 + k), nod: -0.05, drop: 0.12 }),
  point: () => ({ U: [0.4, -0.85, 0.2], F: [0.05, -0.45, 0.85], R: { U: [-0.25, 0.1, 0.95], F: [-0.1, 0.12, 1] } }),
  rub: (t, k) => ({ U: [0.35, -0.85, 0.3], F: [-0.5, 0.12, 0.85], R: { U: [-0.35, -0.85, 0.3], F: [0.42, -0.05 + 0.14 * sin(t * 7 + k), 0.85] }, nod: 0.3 }),
  sulk: (t, k) => ({ back: 0.22, nod: 0.55 + 0.05 * sin(t * 1.6 + k), roll: 0.04 * sin(t * 3.4) }),
  salute: t => ({ R: { U: [-0.32, 0.78, 0.5], F: [-0.1, 0.95, 0.22 + 0.05 * sin(t * 5)] }, back: -0.06, nod: -0.1, only: 'R' }),
  loft: t => ({ back: -0.2 * ease(t / 0.5), nod: -0.2 * ease(t / 0.4) }),
  sweep: () => ({ drop: 0.36, L: [0.02, 0, 0.36], RL: [-0.04, 0.05, -0.34], back: 0.22 }),
  lunge: () => ({ drop: 0.13, L: [0, 0, 0.3], RL: [0, 0.02, -0.1], back: 0.12 }),
  rock: () => ({ back: -0.1, drop: 0.03 }),
  scoop: () => ({ drop: 0.34, L: [0.04, 0, 0.34], RL: [-0.04, 0.05, -0.34], back: 0.95, nod: -0.25, U: [0.5, -0.4, -0.55], F: [0.35, -0.35, -0.3], R: { U: [-0.1, -0.95, 0.42], F: [0.05, -0.96, 0.3] } }),
  slide: t => ({ tip: -0.86, down: 0.5, U: [0.75, -0.25, 0.5], F: [0.35, 0.1, 0.9], R: { U: [-0.6, -0.75, 0.1], F: [-0.35, -0.6, 0.7] }, legs: { L: [0.1, -0.74, 0.66, 0.08, -0.8, 0.6], R: [-0.72, -0.36, 0.6, 0.62, 0.05, -0.5] }, back: 0.5, nod: 0.1 }),
};
// Running flat out: elbows bent, and each arm drives against the leg on the other side, however fast the legs are going. big: how hard.
export function sprint(p, w, big = 1) {
  const b = p.limbs ??= bonesOf(p), R = p.root; if (!b.L_Thigh || !b.Head) return;
  const swing = s => clampTo((place(b[s + '_Calf'], R, V()).z - place(b[s + '_Thigh'], R, V()).z) / 0.42), l = swing('L') * big, r = swing('R') * big, mid = (l + r) / 2;
  const arm = (c, x, q) => { aim(p, b[c + '_UpperArm'], b[c + '_Forearm'], x * 0.3, -0.85, 1.15 * q - 0.12, w); aim(p, b[c + '_Forearm'], b[c + '_Hand'], x * (-0.12 - 0.2 * Math.max(0, q)), 0.15 + 0.75 * q, 0.95 - 0.35 * Math.abs(q), w); };
  for (const n of ['Spine1', 'Spine2']) lean(p, b[n], Y, (l - r) * -0.07 * w); arm('L', 1, r - mid); arm('R', -1, l - mid);
}
const clampTo = v => v < -1 ? -1 : v > 1 ? 1 : v;
const LAST = { scoop: 0.42, loft: 1.2, sweep: 0.8, lunge: 0.8, slide: 0.75 };
// w: how far into it he is. Returns nothing: it moves the bones, and the root for a drop or a tilt.
export function gesture(p, name, t, w, k = 0) {
  const m = MOVES[name](t, k), b = p.limbs ??= bonesOf(p); if (!b.L_UpperArm || !b.Head) return; const R = p.root;
  if (m.tip) { R.rotation.x += m.tip * w; R.position.y -= m.down * w; const h = p.heading; R.position.x -= sin(h) * 0.35 * w * m.tip * -1; R.position.z -= Math.cos(h) * 0.35 * w * m.tip * -1; }
  if (m.drop || m.L) { const s = p.scaleY || R.scale.y, d = (m.drop || 0) * w, to = {}; for (const [c, o] of [['L', m.L], ['R', m.RL]]) to[c] = place(b[c + '_Foot'], R, V()).add(B.set(o?.[0] || 0, (o?.[1] || 0) + 0, o?.[2] || 0).multiplyScalar(w)).add(C.set(0, d / s, 0)); R.position.y -= d; for (const c of ['L', 'R']) leg(p, b, c, to[c], 1); }
  if (m.legs) for (const c of ['L', 'R']) { const q = m.legs[c]; aim(p, b[c + '_Thigh'], b[c + '_Calf'], q[0], q[1], q[2], w); aim(p, b[c + '_Calf'], b[c + '_Foot'], q[3], q[4], q[5], w); }
  if (m.back || m.roll) for (const n of ['Spine', 'Spine1', 'Spine2']) { lean(p, b[n], X, (m.back || 0) * w / 3); lean(p, b[n], Z, (m.roll || 0) * w / 3); } if (m.nod) for (const n of ['Neck', 'Head']) lean(p, b[n], X, m.nod * w / 2);
  const arm = (c, U, F) => { if (!U) return; aim(p, b[c + '_UpperArm'], b[c + '_Forearm'], ...U, w); aim(p, b[c + '_Forearm'], b[c + '_Hand'], ...F, w); }; if (m.only !== 'R') arm('L', m.U, m.F); if (m.R) arm('R', m.R.U, m.R.F); else if (m.U) arm('R', [-m.U[0], m.U[1], m.U[2]], [-m.F[0], m.F[1], m.F[2]]);
}
export const lasts = n => LAST[n] || 2;
