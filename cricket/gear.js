// What a batter and a keeper wear: helmet, pads, gloves, arm guard and bat, shaped here and fixed to the skeleton once, when the people load.
// Everything is drawn in the pose the model was made in (arms out, facing +z), so it always fits the body underneath.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, clamp = (n, a, b) => Math.min(b, Math.max(a, n)), D = Math.PI / 180, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const WHITE = [0.93, 0.93, 0.9], CREAM = [0.86, 0.83, 0.74], GREY = [0.62, 0.62, 0.6], DARK = [0.055, 0.06, 0.07], STEEL = [0.42, 0.45, 0.5];
const slot = m => m.material.name, named = n => n.name.replace(/ /g, '_');

// Collects patches of surface into one skinned mesh. tint: how much of the team's colour a point takes.
class Patchwork {
  constructor(bones) { this.bones = bones; this.p = []; this.n = []; this.c = []; this.t = []; this.si = []; this.sw = []; this.ix = []; }
  bone(name) { const i = this.bones.findIndex(b => named(b) === 'Bip01_' + name); if (i < 0) throw Error('no bone ' + name); return i; }
  point(p, n, c, t, w) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(...c); this.t.push(t); const l = [...w, [0, 0], [0, 0], [0, 0]].slice(0, 4); this.si.push(...l.map(q => q[0])); this.sw.push(...l.map(q => q[1])); return this.p.length / 3 - 1; }
  // a sheet nu by nv, at(u, v) gives the place, skin(u, v, p) its bones. mirror: also the same on the right-hand side
  sheet(nu, nv, at, { color = WHITE, tint = 0, skin, both = false, turn = false, loop = false }) {
    for (const side of both ? [1, -1] : [1]) {
      const P = [], C = [], S = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = at(loop && i === nu ? 0 : u, v); p.x *= side; P.push(p); C.push([typeof color === 'function' ? color(u, v) : color, typeof tint === 'function' ? tint(u, v) : tint]); S.push(skin(side, u, v, p)); }
      const N = P.map(() => V(0, 0, 0)), T = [], flip = (side < 0) !== turn, W = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; for (const t of [[a, b, d], [a, d, c]]) T.push(flip ? [t[0], t[2], t[1]] : t); }
      const e = V(), f = V(); for (const [a, b, c] of T) { e.subVectors(P[b], P[a]); f.subVectors(P[c], P[a]); e.cross(f); for (const k of [a, b, c]) N[k].add(e); }
      if (loop) for (let j = 0; j <= nv; j++) { N[j * W].add(N[j * W + nu]); N[j * W + nu].copy(N[j * W]); }
      const id = P.map((p, i) => this.point(p, N[i].lengthSq() > 0 ? N[i].normalize() : V(0, 1, 0), C[i][0], C[i][1], S[i])); for (const t of T) this.ix.push(...t.map(k => id[k]));
    }
  }
  take(mesh, keep, grow, paint) { // part of a mesh the model came with, puffed out a little along its normals
    const g = mesh.geometry, A = g.attributes, I = g.index, map = new Map(), at = i => { if (!map.has(i)) { const n = V().fromBufferAttribute(A.normal, i), p = V().fromBufferAttribute(A.position, i).addScaledVector(n, grow), w = [0, 1, 2, 3].map(k => [A.skinIndex.getComponent(i, k), A.skinWeight.getComponent(i, k)]), [c, t] = paint(i, p, n); map.set(i, this.point(p, n, c, t, w)); } return map.get(i); };
    for (let k = 0; k < I.count; k += 3) { const t = [0, 1, 2].map(q => I.getX(k + q)); if (t.every(keep)) this.ix.push(...t.map(at)); }
  }
  mesh(like, name) {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('tint', f(this.t, 1)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', f(this.sw, 4)); g.setIndex(this.ix);
    const m = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial({ name })); m.position.copy(like.position); m.quaternion.copy(like.quaternion); m.scale.copy(like.scale); m.bind(like.skeleton, like.bindMatrix); like.parent.add(m); return m;
  }
}
// The team's colour goes where the tint is.
export function gearMaterial(color) {
  const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 24, specular: 0x161616, side: THREE.DoubleSide }), u = { uTint: { value: new THREE.Color(color) } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tint;varying float vTint;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint=tint;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint;varying float vTint;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,uTint*(.35+.65*diffuseColor.g),vTint);').replace('#include <lights_phong_fragment>', '#include <lights_phong_fragment>\nmaterial.specularStrength*=1.-.9*vTint;'); };
  return m;
}

// ---- pads ----
const KNEE = V(0.109, 0.497, 0.016), FOOT = V(0.117, 0.102, -0.015), HIP = V(0.088, 0.895, 0), OUT = 16; // the left leg; the foot points 16 degrees outwards
const legAt = y => y < KNEE.y ? V().lerpVectors(KNEE, FOOT, (KNEE.y - y) / (KNEE.y - FOOT.y)) : V().lerpVectors(KNEE, HIP, (y - KNEE.y) / (HIP.y - KNEE.y));
const round = (y, a, r) => { const c = legAt(y), q = (a + OUT) * D; return V(c.x + Math.sin(q) * r, y, c.z + Math.cos(q) * r); };
function pads(w) {
  const calf = { 1: w.bone('L_Calf'), [-1]: w.bone('R_Calf') }, thigh = { 1: w.bone('L_Thigh'), [-1]: w.bone('R_Thigh') }, shin = s => [[calf[s], 1]], over = k => s => [[calf[s], 1 - k], [thigh[s], k]];
  // the long canes down the shin, with a wing round each side, sweeping out over the boot
  const rib = (n, half, a) => Math.abs(a) >= half ? 0 : Math.pow(Math.abs(Math.sin((a + half) / (2 * half) * n * Math.PI)), 0.55);
  const cols = []; cols.push([-104, -1], [-103, 0], [-86, 0], [-70, 0]); for (let i = 0; i <= 28; i++) cols.push([-64 + i / 28 * 128, 1]); cols.push([72, 0], [94, 0], [116, 0], [117, -1]);
  const rows = [[0.118, -1], [0.112, 0], [0.13, 0], [0.165, 0], [0.24, 0], [0.34, 0], [0.43, 0], [0.478, 0]], n = cols.length - 1, m = rows.length - 1;
  const base = (y, a) => 0.1 + 0.03 * ease((0.2 - y) / 0.09) * Math.pow(Math.max(0, Math.cos(a * D)), 0.7) + 0.006 * ease((y - 0.4) / 0.1);
  w.sheet(n, m, (u, v) => { const [a, k] = cols[Math.round(u * n)], [y, e] = rows[Math.round(v * m)]; return round(y + 0.012 * (Math.abs(a) > 66 ? 1 : 0) * (y < 0.14 ? 1 : 0), a, base(y, a) + (k < 0 || e < 0 ? -0.012 : 0.004 + 0.012 * rib(7, 64, a))); }, { both: true, skin: shin, color: (u, v) => { const [a, k] = cols[Math.round(u * n)], q = k < 1 ? 0.95 : mix(0.66, 1, rib(7, 64, a)); return WHITE.map(c => c * q); }, tint: u => { const a = cols[Math.round(u * n)][0]; return a > 90 || a < -84 ? 1 : 0; } });
  // three rolls across the knee
  [[0.492, 0.021, 80, 0], [0.53, 0.022, 82, 1], [0.567, 0.02, 78, 0]].forEach(([y, h, A, t], i) => w.sheet(14, 7, (u, v) => { const s = u * 2 - 1, k = Math.pow(Math.max(0, 1 - s ** 6), 0.5), q = mix(-100, 100, v) * D; return round(y + Math.sin(q) * h * k, s * A, 0.103 + Math.cos(q) * 0.026 * k); }, { both: true, skin: over(i * 0.12), tint: t, color: (u, v) => WHITE.map(c => c * mix(0.7, 1, Math.sin(v * Math.PI))) }));
  // the top flap: five soft ribs with rounded shoulders, and its lining
  const top = s => 0.742 - 0.05 * Math.abs(s) ** 3.5, FL = 30; for (const back of [0, 1]) w.sheet(back ? 8 : FL, 6, (u, v) => { const s = u * 2 - 1, vv = [0, 0.04, 0.3, 0.62, 0.9, 0.985, 1][Math.round(v * 6)], y = mix(0.582, top(s), vv), edge = v === 0 || v === 1 || Math.abs(s) === 1; return round(y, s * 66, back ? 0.1 : edge ? 0.104 : 0.112 + 0.011 * rib(5, 1, s * 0.96)); }, { both: true, turn: !!back, skin: (s, u, v) => over(0.32 + v * 0.18)(s), tint: back ? 0 : (u, v) => v > 0.8 ? 1 : 0, color: back ? GREY : (u, v) => WHITE.map(c => c * (v > 0.8 ? 1 : mix(0.68, 1, rib(5, 1, (u * 2 - 1) * 0.96)))) });
  // straps round the back of the calf
  for (const y of [0.19, 0.305, 0.425]) w.sheet(12, 2, (u, v) => round(y + (v - 0.5) * 0.026, mix(108, 262, u), v === 0.5 ? 0.0965 : 0.0945), { both: true, skin: shin, color: u => u > 0.12 && u < 0.24 ? DARK : [0.8, 0.8, 0.78] });
}

// ---- gloves ----
const ELBOW = V(0.416, 1.23, -0.019), WRIST = V(0.588, 1.046, 0.081), LONG = WRIST.clone().sub(ELBOW), ALONG = LONG.clone().normalize(), BACK = V(0.73, 0.66, 0.15).addScaledVector(ALONG, -V(0.73, 0.66, 0.15).dot(ALONG)).normalize(), ACROSS = ALONG.clone().cross(BACK); // the left forearm; BACK is the way the back of the hand looks
const cuffAt = (t, a, r) => ELBOW.clone().addScaledVector(LONG, t).addScaledVector(BACK, Math.cos(a * D) * r).addScaledVector(ACROSS, Math.sin(a * D) * r);
function gloves(w, kit, rolls, keeper) {
  const arm = { 1: w.bone('L_Forearm'), [-1]: w.bone('R_Forearm') }, hand = { 1: w.bone('L_Hand'), [-1]: w.bone('R_Hand') }, inHand = new Set(w.bones.map((b, i) => /Hand|Finger/.test(b.name) ? i : -1)), S = kit.geometry.attributes, main = (g, i) => { let k = 0; for (let q = 1; q < 4; q++) if (g.skinWeight.getComponent(i, q) > g.skinWeight.getComponent(i, k)) k = q; return g.skinIndex.getComponent(i, k); };
  const covered = i => inHand.has(main(S, i)), palm = (i, p, n) => { const s = Math.sign(p.x), b = n.x * s * BACK.x + n.y * BACK.y + n.z * BACK.z; return b > 0.1 ? [WHITE, keeper ? 1 : 0] : [keeper ? [0.55, 0.42, 0.3] : CREAM, 0]; };
  w.take(kit, covered, keeper ? 0.009 : 0.0045, palm);
  const R = rolls.geometry.attributes, tip = i => /Finger\d1/.test(w.bones[main(R, i)].name); w.take(rolls, i => inHand.has(main(R, i)), keeper ? 0.004 : 0.0015, i => [WHITE, !keeper && tip(i) ? 1 : 0]);
  // the cuff: stiff, flared, open at the back end, with a strap round the wrist
  const long = keeper ? 0.52 : 0.7, prof = [[1.1, 0.043], [1.0, 0.0445], [0.93, 0.045], [0.86, 0.05], [long, keeper ? 0.066 : 0.058], [long - 0.012, keeper ? 0.063 : 0.055], [long + 0.02, 0.052], [0.9, 0.042]], N = prof.length - 1;
  w.sheet(16, N, (u, v) => { const [t, r] = prof[Math.round(v * N)]; return cuffAt(t, u * 360, r * (1 + 0.1 * Math.cos(u * 4 * Math.PI))); }, { both: true, loop: true, turn: true, skin: (s, u, v) => { const k = ease((prof[Math.round(v * N)][0] - 0.93) / 0.17); return [[arm[s], 1 - k], [hand[s], k]]; }, color: (u, v) => v > 0.7 ? GREY : WHITE, tint: (u, v) => keeper && v < 0.7 ? 1 : 0 });
  w.sheet(16, 2, (u, v) => cuffAt(mix(0.985, 0.9, v), u * 360, (v === 0.5 ? 0.0485 : 0.0465) * (1 + 0.1 * Math.cos(u * 4 * Math.PI))), { both: true, loop: true, turn: true, skin: s => [[arm[s], 0.8], [hand[s], 0.2]], tint: 1 });
  const I = kit.geometry.index, left = []; for (let k = 0; k < I.count; k += 3) { const t = [0, 1, 2].map(q => I.getX(k + q)); if (!t.every(covered)) left.push(...t); } kit.geometry.setIndex(left); // the bare hand inside is never seen
}
function armGuard(w) { // on the arm nearest the bowler
  const b = w.bone('L_Forearm'), skin = () => [[b, 1]], r = (t, a) => mix(0.061, 0.047, (t - 0.2) / 0.45) + 0.005 * Math.pow(Math.abs(Math.sin((a + 72) / 144 * 3 * Math.PI)), 0.6);
  w.sheet(14, 5, (u, v) => { const a = mix(-72, 72, u), t = mix(0.62, 0.16, v), e = u === 0 || u === 1 || v === 0 || v === 1; return cuffAt(t, a, r(t, a) - (e ? 0.008 : 0)); }, { skin, turn: true, color: u => WHITE.map(c => c * mix(0.72, 1, Math.pow(Math.abs(Math.sin(u * 3 * Math.PI)), 0.6))) });
  for (const t of [0.29, 0.5]) w.sheet(10, 1, (u, v) => cuffAt(t - (v - 0.5) * 0.09, mix(70, 290, u), mix(0.063, 0.046, (t - 0.2) / 0.5)), { skin, turn: true, color: DARK, tint: 0.6 });
}

// ---- helmet ----
const HEAD = V(0, 1.716, 0.02);
const rim = a => { a = Math.abs((a + 540) % 360 - 180); return mix(mix(1.727, 1.632, ease((a - 58) / 22)), 1.612, ease((a - 105) / 45)); }; // how low the shell comes, by the angle round the head: 0 is the front
const shell = (a, y, grow = 0) => { const up = clamp((y - HEAD.y) / (0.112 + grow), -1, 1), k = y > HEAD.y ? Math.sqrt(Math.max(0, 1 - up * up)) : 1 - 0.09 * ((HEAD.y - y) / 0.1) ** 2, c = Math.cos(a * D), s = Math.sin(a * D); return V(s * (0.107 + grow) * k, y, HEAD.z + c * ((c > 0 ? 0.126 : 0.122) + grow) * k); };
function helmet(w, cap) {
  const b = w.bone('Head'), skin = () => [[b, 1]], at = (w2, grow) => (u, v) => { const a = u * 360, q = v * 1.0, low = rim(a), y0 = HEAD.y + 0.112 + grow, y = q < 0.5 ? HEAD.y + (y0 - HEAD.y) * Math.cos(q * Math.PI) : 0; if (q < 0.5 && y > low) return shell(a, y, grow); return shell(a, Math.max(low, mix(HEAD.y, 1.6, (q - 0.5) * 2)), grow); };
  cap.sheet(30, 16, at(0, 0.004), { skin, loop: true, turn: false }); w.sheet(24, 12, at(0, -0.004), { skin, loop: true, turn: true, color: DARK });
  cap.sheet(30, 1, (u, v) => shell(u * 360, rim(u * 360), mix(0.004, -0.005, v)), { skin, loop: true }); // the edge
  // a raised ridge over the crown, and the peak
  for (const x of [-1, 0, 1]) cap.sheet(3, 12, (u, v) => { const q = mix(28, 152, v) * D, k = 0.116 + 0.004 + (u > 0 && u < 1 && v > 0 && v < 1 ? 0.0045 : -0.002), s = (u - 0.5) * 0.018 * Math.sin(q) + x * 0.036; return V(s, HEAD.y + Math.sin(q) * (k - 0.004) * Math.sqrt(1 - (x * 0.036 / 0.11) ** 2), HEAD.z + Math.cos(q) * (k + 0.009) * Math.sqrt(1 - (x * 0.036 / 0.11) ** 2)); }, { skin, turn: true });
  const reach = a => 0.062 * Math.pow(Math.max(0, Math.cos(a / 74 * Math.PI / 2)), 0.65), P = 18;
  for (const under of [0, 1]) (under ? w : cap).sheet(P, 4, (u, v) => { const a = mix(-74, 74, u), q = shell(a, 1.735, 0.001), out = reach(a) * v, s = Math.sin(a * D), c = Math.cos(a * D); return V(q.x + s * out * 0.55, q.y - 0.004 - out * 0.2 - 0.05 * (q.x / 0.11) ** 2 * v * 0.35 - (under ? 0.0045 * (1 - v) + 0.002 : 0), q.z + c * out + out * 0.25); }, { skin, turn: !under, color: DARK });
  // the grille: bars bent round the jaw, two uprights, and the bolts that hold it
  const tube = (pts, r, n, color = STEEL) => { const c = new THREE.CatmullRomCurve3(pts), F = c.computeFrenetFrames(n, false); w.sheet(5, n, (u, v) => { const i = Math.round(v * n), q = u * 2 * Math.PI; return c.getPointAt(v).addScaledVector(F.normals[i], Math.cos(q) * r).addScaledVector(F.binormals[i], Math.sin(q) * r); }, { skin, loop: true, color }); };
  const bar = (y, a, z, x) => [-1, -0.72, -0.36, 0, 0.36, 0.72, 1].map(s => { const q = s * a * D; return V(Math.sin(q) * x, y + 0.004 * s * s, HEAD.z + 0.004 + Math.cos(q) * z); });
  [[1.683, 82, 0.158, 0.113], [1.662, 82, 0.164, 0.113], [1.641, 80, 0.166, 0.112], [1.62, 78, 0.164, 0.11], [1.599, 74, 0.158, 0.106], [1.577, 66, 0.148, 0.1]].forEach(([y, a, z, x]) => tube(bar(y, a, z, x), 0.0026, 14));
  for (const s of [-1, 1]) { tube([V(s * 0.052, 1.688, 0.17), V(s * 0.052, 1.64, 0.178), V(s * 0.05, 1.576, 0.154)], 0.0026, 5); tube([V(s * 0.107, 1.69, 0.045), V(s * 0.106, 1.64, 0.04), V(s * 0.094, 1.582, 0.075)], 0.003, 6); }
  for (const s of [-1, 1]) w.sheet(8, 1, (u, v) => { const q = u * 2 * Math.PI; return V(s * (0.115 - 0.001 * v), 1.668 + Math.sin(q) * 0.008 * (1 - v), 0.03 + Math.cos(q) * 0.008 * (1 - v)); }, { skin, loop: true, color: GREY });
  // the strap under the chin, and the badge on the front
  w.sheet(10, 1, (u, v) => { const q = mix(-90, 90, u) * D; return V(Math.sin(q) * 0.074, 1.63 - Math.cos(q) * 0.078, 0.032 + Math.cos(q) * 0.048 + (v - 0.5) * 0.016); }, { skin, color: DARK });
  w.sheet(8, 2, (u, v) => { const s = (u - 0.5) * 2, y = 1.783 - v * 0.034, x = s * 0.0155 * (v < 0.6 ? 1 : 1.35 - v * 0.85), a = Math.asin(clamp(x / 0.1, -1, 1)) / D, q = shell(a, y, 0.0075); return V(x, y, q.z); }, { skin, turn: true, color: (u, v) => Math.abs(u - 0.5) > 0.32 || v === 1 ? [0.5, 0.36, 0.07] : [0.5, 0.5, 0.48] });
}

// ---- caps and hats: cut to fit each head, sitting above the eyes ----
function headwear(w, M, brimmed) {
  const A = M.Head.geometry.attributes.position, box = (lo, hi) => { let x = 0, f = 0, b = 0, t = 0; for (let i = 0; i < A.count; i++) { const y = A.getY(i); t = Math.max(t, y); if (y > lo && y < hi) { x = Math.max(x, Math.abs(A.getX(i))); f = Math.max(f, A.getZ(i)); b = Math.min(b, A.getZ(i)); } } return [x, f, b, t]; };
  const [X, F, Bk, top] = box(1.728, 1.775), g = 0.009, cz = (F + Bk) / 2, rz = (F - Bk) / 2 + g, rx = Math.min(X, 0.092) + g, sit = 1.734, high = top + 0.012 - sit, b = w.bone('Head'), skin = () => [[b, 1]], back = a => Math.max(0, -Math.cos(a * D));
  const low = a => sit - 0.026 * back(a) ** 0.8, crown = (a, v, grow = 0) => { const q = v * Math.PI / 2, k = Math.pow(Math.sin(q), 0.72), y = v < 1 ? sit + (high + grow) * Math.pow(Math.cos(q), 0.86) : low(a), puff = 1 + (brimmed ? 0 : 0.05 * Math.sin(Math.min(1, v * 1.15) * Math.PI)); return V(Math.sin(a * D) * (rx + grow) * k * puff, y, cz + Math.cos(a * D) * (rz + grow) * k * puff); };
  const seam = u => { const q = (u * 6 + 0.5) % 1, d = Math.min(q, 1 - q); return d < 0.03 ? 0.3 : d < 0.12 ? 0.8 : 1; }, dent = u => { const q = (u * 6 + 0.5) % 1, d = Math.min(q, 1 - q); return 0.0012 * Math.sin(Math.min(1, d * 2.6) * Math.PI / 2) - 0.0008; }; // six panels, a little full between the seams
  w.sheet(brimmed ? 24 : 36, 6, (u, v) => crown(u * 360, v, brimmed ? 0 : dent(u) * Math.min(1, v * 3)), { skin, loop: true, color: (u, v) => WHITE.map(() => (brimmed ? 1 : seam(u)) * (v > 0.95 ? 0.75 : 1)), tint: 1 });
  w.sheet(18, 1, (u, v) => { const p = crown(u * 360, 1); return V(p.x * (0.985 - v * 0.08), p.y + v * 0.02, cz + (p.z - cz) * (0.985 - v * 0.08)); }, { skin, loop: true, turn: false, color: DARK });
  if (brimmed) {
    const at = (u, v, d) => { const a = u * 360, p = crown(a, 1), o = 0.074 * v; return V(p.x + Math.sin(a * D) * o, sit - 0.006 - 0.016 * v - 0.014 * v * Math.cos(2 * a * D) - d, p.z + Math.cos(a * D) * o); }; w.sheet(24, 2, (u, v) => at(u, v, 0), { skin, loop: true, tint: 1, color: WHITE }); w.sheet(24, 2, (u, v) => at(u, v, 0.004 * (1 - v) + 0.001), { skin, loop: true, turn: true, tint: 1, color: () => [0.5, 0.45, 0.5] });
    w.sheet(24, 1, (u, v) => { const p = crown(u * 360, 1); return V(p.x * 1.02, sit - 0.004 + v * 0.02, cz + (p.z - cz) * 1.02); }, { skin, loop: true, color: DARK }); return;
  }
  const reach = a => 0.066 * Math.pow(Math.max(0, Math.cos(a / 66 * Math.PI / 2)), 0.6); for (const under of [0, 1]) w.sheet(24, under ? 2 : 9, (u, v) => { const a = mix(-66, 66, u), p = crown(a, 1), out = reach(a) * v, x = p.x + Math.sin(a * D) * out * 0.35; return V(x, sit + 0.004 - (v === 0 ? 0 : 0.002) - out * 0.3 - 0.03 * (x / 0.1) ** 2 * v - (under ? 0.0035 * (1 - v) + 0.0015 : 0), p.z + out * (0.55 + 0.45 * Math.cos(a * D)) + (v === 0 ? -0.007 : 0.002)); }, { skin, turn: !under, tint: under ? 0 : 1, color: under ? [0.09, 0.1, 0.09] : (u, v) => WHITE.map(c => c * (v > 0.95 ? 0.6 : Math.round(v * 9) % 2 ? 0.86 : 1)) });
  w.sheet(8, 1, (u, v) => { const q = u * 2 * Math.PI, k = 0.008 * v; return V(Math.sin(q) * k, sit + high + 0.004 - v * 0.004, cz + Math.cos(q) * k); }, { skin, loop: true, tint: 1 });
  w.sheet(8, 2, (u, v) => { const x = (u - 0.5) * 0.034 * (v < 0.6 ? 1 : 1.35 - v * 0.85), y = sit + 0.046 - v * 0.032, k = Math.acos(clamp(Math.pow((y - sit) / high, 1 / 0.86), 0, 1)) / (Math.PI / 2), p = crown(0, k), a = Math.asin(clamp(x / rx, -1, 1)); return V(x, y, cz + (p.z - cz) * Math.cos(a) + 0.003); }, { skin, turn: true, color: (u, v) => Math.abs(u - 0.5) > 0.32 || v === 1 ? [0.5, 0.36, 0.07] : [0.5, 0.5, 0.48] });
}
function trim(mesh, over) { // hair that would come through the cloth
  const g = mesh.geometry, p = g.attributes.position, I = g.index, l = []; for (let k = 0; k < I.count; k += 3) { const t = [0, 1, 2].map(q => I.getX(k + q)); if (!t.some(i => p.getY(i) > over(Math.hypot(p.getX(i), p.getZ(i))))) l.push(...t); } g.setIndex(l);
}

// ---- the bat ----
let paint = null;
function batSkin() { // the face on the left half of the picture, the back on the right
  if (paint) return paint; const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'), R = Math.random; g.fillStyle = '#e3c892'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(150,102,52,${0.12 + R() * 0.22})`; g.lineWidth = 1 + R(); const x = i * 10 + R() * 6; g.beginPath(); for (let y = 0; y <= 512; y += 32) g.lineTo(x + Math.sin(y * 0.01 + i) * 1.5, y); g.stroke(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '120,78,34' : '255,244,214'},${R() * 0.12})`; g.fillRect(R() * 256, R() * 512, 1, 8 + R() * 30); }
  const shield = (x, y0, y1, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 64, y0 + 16); g.lineTo(x + 128, y0); g.lineTo(x + 128, y1 - 26); g.lineTo(x + 64, y1); g.lineTo(x, y1 - 26); g.closePath(); g.fill(); };
  shield(0, 74, 232, '#ffffff'); shield(0, 78, 226, '#15307e'); g.fillStyle = '#f2b632'; g.beginPath(); g.moveTo(0, 176); g.lineTo(64, 202); g.lineTo(128, 176); g.lineTo(128, 188); g.lineTo(64, 214); g.lineTo(0, 188); g.fill();
  const word = (t, x, y, s, col) => { g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); g.font = `italic 900 ${s}px "Arial Black",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, 0, 0, 120); g.restore(); };
  word('MIDDLE', 64, 134, 34, '#fff'); g.fillStyle = '#ffffff'; g.fillRect(176, 60, 32, 330); g.fillStyle = '#15307e'; g.fillRect(180, 60, 24, 330); g.fillStyle = '#f2b632'; g.fillRect(180, 330, 24, 14); word('CRICKET', 192, 200, 19, '#fff');
  const q = g.createLinearGradient(0, 470, 0, 512); q.addColorStop(0, 'rgba(90,60,30,0)'); q.addColorStop(1, 'rgba(70,46,24,.55)'); g.fillStyle = q; g.fillRect(0, 470, 256, 42); g.fillStyle = 'rgba(178,40,36,.35)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(22 + R() * 84, 290 + R() * 170, 5 + R() * 5, 4 + R() * 4, 0, 0, 7); g.fill(); }
  paint = new THREE.CanvasTexture(c); paint.colorSpace = THREE.SRGBColorSpace; paint.anisotropy = 4; return paint;
}
function batShape() { // the hand is at 0, the blade hangs below it and the face looks along +z
  const p = [], uv = [], col = [], ix = [], rows = [[-0.118, 0.018, 0.012, 0.014], [-0.132, 0.034, 0.014, 0.018], [-0.15, 0.05, 0.016, 0.022], [-0.2, 0.054, 0.018, 0.026], [-0.38, 0.054, 0.02, 0.034], [-0.52, 0.054, 0.021, 0.04], [-0.62, 0.054, 0.02, 0.034], [-0.675, 0.052, 0.018, 0.022], [-0.69, 0.042, 0.014, 0.014]];
  const ring = ([y, h, f, b]) => [[-h, f - 0.004, 0], [-h * 0.92, f, 0.04], [0, f + 0.0025, 0.5], [h * 0.92, f, 0.96], [h, f - 0.004, 1], [h, -0.006, 1.02], [h * 0.45, -b * 0.55, 1.28], [h * 0.12, -b, 1.44], [-h * 0.12, -b, 1.56], [-h * 0.45, -b * 0.55, 1.72], [-h, -0.006, 1.98], [-h, f - 0.004, 2]].map(([x, z, u]) => [x, y, z, u / 2]);
  rows.forEach(r => ring(r).forEach(([x, y, z, u]) => { p.push(x, y, z); uv.push(u, 1 - (-0.118 - y) / 0.572); col.push(1, 1, 1); })); const n = 12; for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < n; i++) { const a = j * n + i, c = a + n; ix.push(a, c, a + 1, a + 1, c, c + 1); }
  for (const [j, s] of [[0, 1], [rows.length - 1, 0]]) { const o = p.length / 3; p.push(0, rows[j][0] - (s ? 0 : 0.004), 0); uv.push(0.3, s ? 0.99 : 0.01); col.push(0.8, 0.8, 0.8); for (let i = 0; i + 1 < n; i++) { const a = j * n + i; ix.push(...(s ? [a, a + 1, o] : [a + 1, a, o])); } }
  const H = 11, L = 18; for (let j = 0; j <= L; j++) { const y = mix(-0.135, 0.165, j / L), r = 0.0165 + (j === L ? -0.006 : 0.0013 * (j % 2)); for (let i = 0; i <= H; i++) { const a = i / H * 2 * Math.PI; p.push(Math.sin(a) * r * 0.92, y, Math.cos(a) * r); uv.push(0.02 + 0.05 * i / H, 0.5); const k = j % 2 ? 1 : 0.72; col.push(0.86 * k, 0.1 * k, 0.12 * k); } } const o = rows.length * n + 2; for (let j = 0; j < L; j++) for (let i = 0; i < H; i++) { const a = o + j * (H + 1) + i, c = a + H + 1; ix.push(a, a + 1, c, a + 1, c + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export const batMaterial = () => new THREE.MeshPhongMaterial({ map: batSkin(), vertexColors: true, shininess: 22, specular: 0x222222 });
// Where the bat the model came with sits, in the pose of a clip: its middle line, its width, and the way its face looks.
export function batFrame(willow, grip) {
  const dots = m => Array.from({ length: m.geometry.attributes.position.count }, (_, i) => m.localToWorld(m.getVertexPosition(i, V()))), mid = l => l.reduce((s, q) => s.add(q), V(0, 0, 0)).divideScalar(l.length), W = dots(willow), w0 = mid(W), up = mid(dots(grip)).sub(w0).normalize(); let wide = null, far = 0;
  for (const q of W) { const d = q.clone().sub(w0); d.addScaledVector(up, -d.dot(up)); if (d.length() > far) { far = d.length(); wide = d; } } // the corner furthest out: nearly along the blade's width
  const x = V(0, 0, 0); for (const q of W) { const d = q.clone().sub(w0); d.addScaledVector(up, -d.dot(up)); x.addScaledVector(d, Math.sign(d.dot(wide)) || 1); } x.normalize(); const z = x.clone().cross(up); if (z.z < 0) { x.negate(); z.negate(); }
  const top = Math.max(...W.map(q => q.clone().sub(w0).dot(up))); return new THREE.Matrix4().makeBasis(x, up, z).setPosition(w0.addScaledVector(up, top + 0.115)); // the same origin as your own bats: where the hand goes
}

// ---- mending the trousers: the cloth folded through itself above the knee, on everyone ----
export function mend(g) {
  const p = g.attributes.position, n = g.attributes.normal, a = V(), in_ = new Uint8Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), s = Math.sign(p.getX(i)) || 1, x = Math.abs(p.getX(i)); if (y < 0.5 || y > 0.69 || x > 0.3) continue; const c = legAt(y), dx = x - c.x, dz = p.getZ(i) - c.z, r = Math.hypot(dx, dz) || 1e-6, k = ease((y - 0.5) / 0.03) * ease((0.69 - y) / 0.04), R = mix(r, mix(0.0885, 0.0985, (y - 0.5) / 0.19), k);
    p.setX(i, s * (c.x + dx / r * R)); p.setZ(i, c.z + dz / r * R); a.set(dx / r * s, 0.03, dz / r).normalize(); n.setXYZ(i, mix(n.getX(i), a.x, k), mix(n.getY(i), a.y, k), mix(n.getZ(i), a.z, k)); if (k > 0.2) in_[i] = 1;
  }
  const I = g.index, keep = [], A = V(), B = V(), C = V(); for (let k = 0; k < I.count; k += 3) { const t = [0, 1, 2].map(q => I.getX(k + q)); if (t.every(i => in_[i])) { A.fromBufferAttribute(p, t[0]); B.fromBufferAttribute(p, t[1]).sub(A); C.fromBufferAttribute(p, t[2]).sub(A); B.cross(C); const m = V(0, 0, 0); for (const i of t) m.add(a.fromBufferAttribute(n, i)); if (B.dot(m) <= 0) continue; } keep.push(...t); } g.setIndex(keep);
  p.needsUpdate = n.needsUpdate = true;
}

// ---- a proper stance: knees bent, weight forward, head level ----
function crouch(root, clip, bones, how) {
  const mixer = new THREE.AnimationMixer(root), act = mixer.clipAction(clip), n = Math.max(2, Math.round(clip.duration * 24)), times = [], q = V(), w = new THREE.Quaternion(), out = {}, names = ['Pelvis', 'Spine1', 'Spine2', 'Neck', 'Head', 'L_Thigh', 'L_Calf', 'L_Foot', 'R_Thigh', 'R_Calf', 'R_Foot'], P = []; for (const k of names) out[k] = []; act.play();
  const where = b => V().setFromMatrixPosition(b.matrixWorld), spin = (b, r) => { b.parent.getWorldQuaternion(w); b.quaternion.premultiply(w).premultiply(r).premultiply(w.invert()); root.updateMatrixWorld(true); }, B = k => bones['Bip01_' + k];
  let raw = null; const all = Object.values(bones); // the mixer only writes what has changed, so put the last frame back as it was first
  for (let i = 0; i <= n; i++) {
    const t = Math.min(clip.duration - 1e-4, clip.duration * i / n); times.push(clip.duration * i / n); raw?.forEach(([p, q], k) => { all[k].position.copy(p); all[k].quaternion.copy(q); }); mixer.setTime(t); raw = all.map(b => [b.position.clone(), b.quaternion.clone()]); root.updateMatrixWorld(true); const [drop, lean, knees] = how(t);
    const feet = ['L', 'R'].map(s => ({ s, at: where(B(s + '_Foot')), q: B(s + '_Foot').getWorldQuaternion(new THREE.Quaternion()) })), line = where(B('L_UpperArm')).sub(where(B('R_UpperArm'))).setY(0).normalize(), R = a => new THREE.Quaternion().setFromAxisAngle(line, a);
    B('Pelvis').position.add(q.set(-line.z, 0, line.x).multiplyScalar(-knees)); B('Pelvis').position.y -= drop; root.updateMatrixWorld(true); // back over the heels and down
    spin(B('Spine1'), R(lean * 0.55)); spin(B('Spine2'), R(lean * 0.45)); spin(B('Neck'), R(-lean * 0.5)); spin(B('Head'), R(-lean * 0.4));
    for (const f of feet) { // hip and knee bend so that the foot stays where it was
      const T = B(f.s + '_Thigh'), C = B(f.s + '_Calf'), F = B(f.s + '_Foot'), a = where(T), k = where(C), e = where(F), l1 = k.distanceTo(a), l2 = e.distanceTo(k), dir = f.at.clone().sub(a), d = Math.min(dir.length(), l1 + l2 - 0.002); dir.normalize(); const toe = where(B(f.s + '_Toe0')).sub(e).setY(0).normalize(), x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), pole = toe.addScaledVector(dir, -toe.dot(dir)).normalize(), knee = a.clone().addScaledVector(dir, x).addScaledVector(pole, h);
      spin(T, new THREE.Quaternion().setFromUnitVectors(k.sub(a).normalize(), knee.clone().sub(a).normalize())); const k2 = where(C), e2 = where(F); spin(C, new THREE.Quaternion().setFromUnitVectors(e2.sub(k2).normalize(), a.clone().addScaledVector(dir, d).sub(k2).normalize())); F.parent.getWorldQuaternion(w); F.quaternion.copy(w.invert().multiply(f.q)); root.updateMatrixWorld(true);
    }
    for (const k of names) out[k].push(...B(k).quaternion.toArray()); P.push(...B('Pelvis').position.toArray());
  }
  act.stop(); mixer.uncacheRoot(root); const swap = new Map(names.map(k => [B(k).name + '.quaternion', new THREE.QuaternionKeyframeTrack(B(k).name + '.quaternion', times, out[k])])); swap.set(B('Pelvis').name + '.position', new THREE.VectorKeyframeTrack(B('Pelvis').name + '.position', times, P));
  clip.tracks = clip.tracks.filter(t => !swap.has(t.name)).concat([...swap.values()]); return clip;
}

// Dress a model: kind is 'batter' or 'keeper'. The plain gear it came with goes, and this takes its place.
export function dressUp(scene, kind, clips, bare) { // bare: no helmet. bare = 'hair': their own hair and hat stay on. bare = 'all': nothing but the bat
  const M = {}, bones = {}; scene.traverse(n => { if (n.isMesh) M[slot(n)] = n; if (n.isBone) bones[named(n)] = n; }); const kit = M.Kit, w = new Patchwork(kit.skeleton.bones), old = ['Pad', 'Strap', 'Glove', 'Metal'];
  if (kind !== 'batter' && kind !== 'keeper') { if (!M.Cap) return; headwear(w, M, kind === 'fielder5' || kind === 'umpire'); if (M.Hair) { trim(M.Hair, () => 1.7); trim(M.Head, r => r > 0.118 ? 1.728 : 1.76); } w.mesh(kit, 'Gear'); M.Cap.removeFromParent(); return; }
  const naked = bare === 'all'; if (naked) old.push('Shoe'); else { gloves(w, kit, M.Glove, kind === 'keeper'); pads(w); }
  const cap = new Patchwork(kit.skeleton.bones); if (!bare) helmet(w, cap); old.push(...(bare === 'hair' ? [] : ['Cap', 'Hair'])); if (!bare) cap.mesh(kit, 'Shell');
  if (kind === 'batter') {
    if (!naked) armGuard(w);
    const [c0, c1] = [0.085, 13 * D]; for (const [k, f] of Object.entries({ stance: () => [c0, c1, 0.05], block: () => [c0, c1, 0.04], leave: () => [c0 * 0.7, c1 * 0.8, 0.03], drive: t => [mix(c0, 0.045, ease(t / 0.5)), mix(c1, 7 * D, ease(t / 0.5)), 0.03], pull: t => [mix(c0, 0.05, ease(t / 0.4)), mix(c1, 4 * D, ease(t / 0.4)), 0.03] })) if (clips[k]) crouch(scene, clips[k], bones, f);
    const mixer = new THREE.AnimationMixer(scene); mixer.clipAction(clips.stance).play(); mixer.setTime(0); scene.updateMatrixWorld(true); scene.traverse(n => n.skeleton?.update()); const hand = bones.Bip01_R_Hand, bat = new THREE.Mesh(batShape(), new THREE.MeshBasicMaterial({ name: 'Bat' })); hand.matrixWorld.clone().invert().multiply(batFrame(M.Willow, M.Grip)).decompose(bat.position, bat.quaternion, bat.scale); hand.add(bat); mixer.stopAllAction(); mixer.uncacheRoot(scene); old.push('Willow', 'Grip');
  }
  if (!naked) w.mesh(kit, 'Gear'); for (const k of old) M[k]?.removeFromParent();
}
