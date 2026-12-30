// Rico, Rover and Gloria: the local dogs, who get on at Orroroo when somebody reaches a milestone. One carved body (tools/dog.py), three coats and sizes.
import * as THREE from 'three';

const TAU = Math.PI * 2, clamp = (n, a, b) => Math.min(b, Math.max(a, n)), mix = (a, b, t) => a + (b - a) * t, st = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const C = h => new THREE.Color(h), turnTo = (a, b) => { a = (b - a) % TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
const bump = (p, f, s) => { let o = 0; for (let i = 0; i < 6; i++) { const k = (n => Math.sin(n * 12.9898 + s * 78.233) * 43758.5453 % 1)(i + 1), l = (n => Math.sin(n * 39.425 + s * 11.13) * 24634.634 % 1)(i + 1), m = (n => Math.sin(n * 73.156 + s * 45.16) * 38645.123 % 1)(i + 1); o += Math.sin((p[0] * k + p[1] * l + p[2] * m) * f + i * 1.7 + s); } return o / 6; };

// How far a point on the dog is outside a round patch: below 0 is inside it.
const patch = (p, c, r) => Math.hypot((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]) - 1;
const WHITE = C(0xf3efe6), PINK = C(0xd9a79a), NOSE = C(0x17130f);
// Three Tenterfield terriers, all brown and white, each with its own markings: patches are [middle], [size]; blaze is half the width of the white stripe down the face
const COATS = {
  // a saddle, a patch at the tail, speckles, and a brown head split by a white blaze
  Rico: { tall: 1.06, collar: 0xc8202c, brown: [0x7c4522, 0x57301a], blaze: 0.0062, spots: 0.62, tail: 0, patches: [[[0.022, 0.275, -0.012], [0.062, 0.062, 0.06]], [[-0.03, 0.262, -0.118], [0.05, 0.062, 0.05]], [[0, 0.285, -0.152], [0.022, 0.05, 0.036]]] },
  // the big one: a dark brown blanket right over the back, a white collar and chest, and a thin blaze
  Rover: { tall: 1.18, collar: 0x1f5fc4, brown: [0x5e3219, 0x3c1f10], blaze: 0.0026, spots: 9, tail: 1, patches: [[[0, 0.28, -0.06], [0.085, 0.072, 0.135]], [[0, 0.27, -0.13], [0.075, 0.075, 0.06]], [[0, 0.285, 0.05], [0.06, 0.05, 0.05]]] },
  // the little one: nearly all white, with lighter brown, one round patch on her side, and a wide blaze
  Gloria: { tall: 0.98, collar: 0xee5fa8, brown: [0x9c5a2b, 0x7a4320], blaze: 0.0098, spots: 0.7, tail: 0, patches: [[[-0.045, 0.262, 0.03], [0.045, 0.044, 0.046]], [[0.036, 0.268, -0.12], [0.04, 0.05, 0.04]], [[0, 0.285, -0.152], [0.018, 0.04, 0.026]]] },
};
function coat(K, p) {
  const [x, y, z] = p, ax = Math.abs(x), brown = C(K.brown[0]), c = WHITE.clone(), wob = bump(p, 70, K.tall * 3) * 0.16; let k = 0;
  for (const [m, r] of K.patches) k = Math.max(k, st(0.1, -0.08, patch(p, m, r) + wob)); if (K.tail && z < -0.165 && y > 0.29) k = Math.max(k, st(0.392, 0.378, y));
  const stripe = st(K.blaze, K.blaze + 0.003, ax + bump(p, 160, 5) * 0.0012) * st(0.262, 0.247, z + bump(p, 120, 6) * 0.004), low = st(0.331, 0.338, y + (z - 0.2) * 0.1); if (y > 0.3 && z > 0.13) k = Math.max(k, stripe * low * st(0.135, 0.15, z + (y - 0.33) * 0.3)); if (y > 0.386 && z > 0.12) k = 1;
  c.lerp(mixC(brown, C(K.brown[1]), 0.45 + bump(p, 50, 9) * 0.6), k); if (k < 0.4 && bump(p, 420, 12) > K.spots) c.lerp(brown, 0.35); return c;
}
const mixC = (a, b, t) => a.clone().lerp(b, clamp(t, 0, 1));
export const DOGS = Object.keys(COATS);

// Bones: [name, parent, y, z, x]. The dog is flat enough that every joint works like a hinge across him.
const BONES = [['hips', null, 0.24, -0.09, 0], ['chest', 'hips', 0.24, -0.012, 0], ['neck', 'chest', 0.262, 0.125, 0], ['head', 'neck', 0.345, 0.184, 0], ['t1', 'hips', 0.275, -0.143, 0], ['t2', 't1', 0.306, -0.176, 0], ['t3', 't2', 0.352, -0.196, 0]];
for (const [s, x] of [['L', 1], ['R', -1]]) BONES.push(['ear' + s, 'head', 0.384, 0.177, x * 0.0225], ['tip' + s, 'ear' + s, 0.419, 0.1725, x * 0.0365], ['sh' + s, 'chest', 0.215, 0.088, x * 0.041], ['el' + s, 'sh' + s, 0.15, 0.066, x * 0.041], ['wr' + s, 'el' + s, 0.048, 0.074, x * 0.04], ['hp' + s, 'hips', 0.225, -0.105, x * 0.036], ['kn' + s, 'hp' + s, 0.142, -0.09, x * 0.041], ['ho' + s, 'kn' + s, 0.074, -0.146, x * 0.041]);
const AT = Object.fromEntries(BONES.map(([n, p, y, z, x], i) => [n, { i, p, y, z, x }]));
// What each bone carries: a line from here to there, and how thick the flesh is round it.
const FLESH = [['hips', 0, 0.24, -0.15, 0, 0.24, -0.05, 0.05], ['chest', 0, 0.235, 0, 0, 0.225, 0.12, 0.058], ['neck', 0, 0.27, 0.135, 0, 0.32, 0.165, 0.036], ['head', 0, 0.36, 0.185, 0, 0.345, 0.28, 0.032], ['t1', 0, 0.28, -0.15, 0, 0.306, -0.176, 0.011], ['t2', 0, 0.31, -0.178, 0, 0.35, -0.195, 0.008], ['t3', 0, 0.356, -0.196, 0, 0.44, -0.196, 0.005]];
for (const [s, x] of [['L', 1], ['R', -1]]) FLESH.push(['ear' + s, x * 0.0235, 0.388, 0.177, x * 0.0345, 0.414, 0.173, 0.012], ['tip' + s, x * 0.038, 0.423, 0.172, x * 0.046, 0.443, 0.169, 0.01], ['sh' + s, x * 0.039, 0.215, 0.09, x * 0.041, 0.155, 0.068, 0.023], ['el' + s, x * 0.041, 0.142, 0.066, x * 0.04, 0.055, 0.074, 0.013], ['wr' + s, x * 0.04, 0.04, 0.076, x * 0.04, 0.012, 0.1, 0.013], ['hp' + s, x * 0.036, 0.212, -0.108, x * 0.041, 0.152, -0.093, 0.036], ['kn' + s, x * 0.041, 0.134, -0.096, x * 0.041, 0.082, -0.139, 0.014], ['ho' + s, x * 0.041, 0.068, -0.145, x * 0.041, 0.012, -0.12, 0.012]);

let carving = null;
const carve = () => carving ??= fetch(new URL('./models/dog.bin', import.meta.url)).then(r => { if (!r.ok) throw Error('dog ' + r.status); return r.arrayBuffer(); }).then(B => {
  const d = new DataView(B), n = d.getUint32(0, true), f = d.getUint32(4, true), L = [...Array(6)].map((_, i) => d.getFloat32(8 + i * 4, true)), q = new Uint16Array(B, 32, n * 4), nn = new Int8Array(B, 32 + n * 8, n * 4), sh = new Uint8Array(B, 32 + n * 8, n * 4), ix = new Uint16Array(B, 32 + n * 12, f * 3), P = new Float32Array(n * 3), N = new Float32Array(n * 3), J = new Uint16Array(n * 4), W = new Float32Array(n * 4), shade = new Float32Array(n);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = L[k] + q[i * 4 + k] / 65535 * (L[k + 3] - L[k]); N[i * 3 + k] = nn[i * 4 + k] / 127; } shade[i] = sh[i * 4 + 3] / 255; const [x, y, z] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], w = [];
    for (const [name, ax, ay, az, bx, by, bz, r] of FLESH) { if (/[LR]$/.test(name) && x * AT[name].x < 0) continue; if (/^(ear|tip)/.test(name) && y < 0.372) continue; const ux = bx - ax, uy = by - ay, uz = bz - az, t = clamp(((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / (ux * ux + uy * uy + uz * uz), 0, 1); w.push([Math.exp(-Math.max(-0.01, Math.hypot(x - ax - ux * t, y - ay - uy * t, z - az - uz * t) - r) / (0.0035 + r * 0.16)), AT[name].i]); }
    w.sort((a, b) => b[0] - a[0]); const all = w.slice(0, 4).reduce((s, q) => s + q[0], 0); for (let k = 0; k < 4; k++) { J[i * 4 + k] = w[k][1]; W[i * 4 + k] = w[k][0] / all; } }
  return { n, P, N, J, W, ix, shade };
});

function build(name, D) {
  const K = COATS[name], g = new THREE.BufferGeometry(), col = new Float32Array(D.n * 3);
  for (let i = 0; i < D.n; i++) { const p = [D.P[i * 3], D.P[i * 3 + 1], D.P[i * 3 + 2]], [x, y, z] = p, n = [D.N[i * 3], D.N[i * 3 + 1], D.N[i * 3 + 2]]; let c = coat(K, p);
    if (z > 0.2805 && y > 0.342 && y < 0.357) c = NOSE.clone(); else if (z > 0.22 && Math.abs(y - (0.3345 - 0.05 * (z - 0.262))) < 0.0016 && Math.abs(x) > 0.002) c.multiplyScalar(0.35); else if (Math.hypot(Math.abs(x) - 0.0215, y - 0.3645, z - 0.2255) < 0.0092) c = C(0x1d1410);
    if (y > 0.392 && z > 0.12 && n[2] > 0.35) c.lerp(PINK, 0.55); // inside the ears
    const k = 0.42 + 0.58 * D.shade[i], hair = 1 + 0.1 * bump(p, 520, 17); col.set([c.r * k * hair, c.g * k * hair, c.b * k * hair], i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(D.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(D.N, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(D.J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(D.W, 4)); g.setIndex(new THREE.BufferAttribute(D.ix, 1));
  const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 14, specular: 0x1c1a18 }), skin = new THREE.SkinnedMesh(g, m), root = new THREE.Group(), body = new THREE.Group(), B = {};
  for (const [n, p, y, z, x] of BONES) { const b = B[n] = new THREE.Bone(); if (p) { b.position.set(x - AT[p].x, y - AT[p].y, z - AT[p].z); B[p].add(b); } else { b.position.set(x, y, z); body.add(b); } b.rotation.order = 'YXZ'; }
  body.add(skin); root.add(body); root.updateMatrixWorld(true); skin.bind(new THREE.Skeleton(BONES.map(([n]) => B[n]))); skin.castShadow = true; skin.frustumCulled = false;
  const eye = new THREE.MeshPhongMaterial({ color: 0x24140a, shininess: 190, specular: 0xffffff }); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0066, 14, 10), eye); e.position.set(s * 0.0188, 0.3642 - AT.head.y, 0.2242 - AT.head.z); B.head.add(e); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0362, 0.0032, 8, 30).scale(1, 1, 2), new THREE.MeshPhongMaterial({ color: K.collar, shininess: 40 })); ring.position.set(0, 0.293 - AT.neck.y, 0.148 - AT.neck.z); ring.rotation.x = -0.96; B.neck.add(ring);
  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.002, 18).rotateX(Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0xe8c14a, shininess: 120, specular: 0xffffff })); tag.position.set(0, 0.258 - AT.neck.y, 0.187 - AT.neck.z); B.neck.add(tag);
  root.scale.setScalar(K.tall); root.visible = false; return { name, root, body, B, tall: K.tall, x: 0, z: 0, yaw: 0, v: 0, turn: 0, beat: Math.random(), bow: 0, wag: Math.random() * 9 };
}

// ---------- how they move ----------
const ang = (y, z) => Math.atan2(z, y), len = (a, b) => Math.hypot(AT[a].y - AT[b].y, AT[a].z - AT[b].z);
const LEG = { front: { a: 'sh', b: 'el', c: 'wr', bend: -1, foot: [0.0, 0.084] }, back: { a: 'hp', b: 'kn', c: 'ho', bend: 1, foot: [0.0, -0.13] } };
for (const L of Object.values(LEG)) { const [a, b, c] = [L.a + 'L', L.b + 'L', L.c + 'L']; L.l1 = len(a, b); L.l2 = len(b, c); L.r1 = ang(AT[b].y - AT[a].y, AT[b].z - AT[a].z); L.r2 = ang(AT[c].y - AT[b].y, AT[c].z - AT[b].z); L.dy = AT[c].y; L.dz = AT[c].z - L.foot[1]; }
// Everything is worked out side-on: y up, z ahead, angles about the line across the dog.
const spin = (y, z, t) => [y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)];
function pose(d, dt) {
  const { B } = d, v = d.v / d.tall, fast = st(1.9, 3.6, v), go = st(0.05, 0.5, v), rate = v < 0.05 ? 0 : mix(1.5 + v * 0.75, 2.5 + v * 0.13, fast); d.beat = (d.beat + rate * dt) % 1; d.wag += dt * mix(15, 9, fast);
  const u = d.beat, reach = mix(0.055, 0.118, fast) * go, duty = clamp(reach * 2 * rate / Math.max(v, 0.05), 0.1, 0.62), wave = Math.cos((u - 0.05) * TAU), bow = d.bow;
  // Bounding: he folds up as his back feet come under him, then stretches right out
  const curl = fast * (0.05 + 0.3 * wave), hip = [AT.hips.y + fast * (0.012 * Math.sin(u * TAU) - 0.008) + go * (1 - fast) * 0.004 * Math.sin(u * 2 * TAU) + bow * 0.002, AT.hips.z], tilt = fast * 0.13 * Math.sin(u * TAU + 0.5) + bow * 0.42; // tilt: nose down
  B.hips.position.y = hip[0]; B.hips.rotation.x = tilt - curl * 0.5; B.chest.rotation.x = curl; const back = tilt - curl * 0.5, chestT = back + curl; const cp = spin(AT.chest.y - AT.hips.y, AT.chest.z - AT.hips.z, back), chest = [hip[0] + cp[0], hip[1] + cp[1]];
  B.neck.rotation.x = -chestT * 0.75 + fast * 0.34 - bow * 0.5; B.head.rotation.x = -chestT * 0.25 - fast * 0.3 + bow * 0.1; const look = clamp(d.turn * 0.22, -0.4, 0.4); B.neck.rotation.y = look * 0.7; B.head.rotation.y = look * 0.5 + (bow > 0.3 ? Math.sin(d.wag * 0.25) * 0.2 : 0); B.chest.rotation.y = look * 0.35; d.body.rotation.z = -clamp(d.turn * d.v * 0.035, -0.3, 0.3);
  const w = Math.sin(d.wag) * mix(0.55, 0.16, fast); B.t1.rotation.set(-fast * 0.75 + bow * 0.2, 0, w * 0.6); B.t2.rotation.set(-fast * 0.2 + 0.08 * Math.sin(u * TAU), 0, w * 0.5); B.t3.rotation.set(-fast * 0.12 + 0.1 * Math.sin(u * TAU - 0.8), 0, w * 0.5);
  const flap = fast * (0.55 + 0.35 * Math.sin(u * TAU + 1)); for (const [s, x] of [['L', 1], ['R', -1]]) { B['ear' + s].rotation.set(-flap * 0.9, 0, x * -flap * 0.25); B['tip' + s].rotation.set(mix(1.5, -0.35, fast) + 0.2 * Math.sin(u * TAU * 2 + x), 0, 0); }
  for (const s of ['L', 'R']) for (const k of ['front', 'back']) {
    const L = LEG[k], front = k === 'front', trot = (front ? 0 : 0.5) + (s === 'L' ? 0 : 0.5), run = (front ? 0.52 : 0) + (s === 'L' ? 0 : 0.09), q = (((u - mix(trot, run, fast > 0.5 ? 1 : 0)) % 1) + 1) % 1, slope = chestT * +front + back * +!front;
    let z = L.foot[1] + (front ? 0.012 : 0.02) * fast, y = 0, tip = 0; if (go > 0) { if (q < duty) z += reach * (1 - 2 * q / duty); else { const e = (q - duty) / (1 - duty), over = 0.2 * Math.sin(e * TAU) * fast; z += reach * (-Math.cos(e * Math.PI) - over * 1.6); y = go * (Math.sin(e * Math.PI) ** 0.8) * mix(0.028, front ? 0.075 : 0.07, fast); tip = go * (Math.sin(e * Math.PI) * mix(0.7, 1.25, fast) * (front ? -1 : 1) * (front ? 1 : 0.15) - (front ? 0.5 : 0.9) * Math.max(0, Math.sin(e * TAU)) * (front ? 1 : -1)); } }
    if (bow && front) { z += bow * 0.085; tip -= 0; }
    const from = front ? chest : hip, off = spin(AT[L.a + s].y - (front ? AT.chest : AT.hips).y, AT[L.a + s].z - (front ? AT.chest : AT.hips).z, slope), P = [from[0] + off[0], from[1] + off[1]], leg = spin(L.dy, L.dz, tip); let ty = y + leg[0] - P[0], tz = z + leg[1] - P[1]; const far = Math.hypot(ty, tz), D = clamp(far, Math.abs(L.l1 - L.l2) + 0.004, (L.l1 + L.l2) * 0.995); ty *= D / far; tz *= D / far;
    const in1 = Math.acos(clamp((L.l1 ** 2 + D * D - L.l2 ** 2) / (2 * L.l1 * D), -1, 1)), t1 = ang(ty, tz) + L.bend * in1 * -1, ky = Math.cos(t1) * L.l1, kz = Math.sin(t1) * L.l1, t2 = ang(ty - ky, tz - kz), w1 = t1 - L.r1, w2 = t2 - L.r2; B[L.a + s].rotation.x = w1 - slope; B[L.b + s].rotation.x = w2 - w1; B[L.c + s].rotation.x = tip - w2; }
  d.root.position.set(d.x, 0, d.z); d.root.rotation.y = d.yaw;
}
// Steer for a point, the way a dog does: flat out in the straight, and digging in to turn. Gives how far away it still is.
function chase(d, x, z, top, dt) { const dx = x - d.x, dz = z - d.z, far = Math.hypot(dx, dz), off = turnTo(d.yaw, Math.atan2(dx, dz)), want = top * mix(1, 0.42, st(0.5, 2.2, Math.abs(off))) * clamp(far / 1.2, 0.25, 1); d.v += clamp(want - d.v, -14 * dt, 8 * dt); const w = clamp(off * 5, -11 / Math.max(1.6, d.v), 11 / Math.max(1.6, d.v)); d.turn = THREE.MathUtils.damp(d.turn, w, 9, dt); d.yaw += d.turn * dt; d.x += Math.sin(d.yaw) * d.v * dt; d.z += Math.cos(d.yaw) * d.v * dt; return far; }

// ---------- the big words ----------
const paw = (g, size) => { g.fillStyle = '#8a4b22'; g.strokeStyle = '#ffffff'; g.lineWidth = size * 0.05; for (const [x, yy, a, b] of [[0, 0.16, 0.19, 0.16], [-0.23, -0.07, 0.075, 0.1], [-0.085, -0.2, 0.075, 0.105], [0.085, -0.2, 0.075, 0.105], [0.23, -0.07, 0.075, 0.1]]) { g.beginPath(); g.ellipse(x * size, yy * size, a * size, b * size, 0, 0, 7); g.stroke(); g.fill(); } };
export function words(icon = paw) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 1; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, toneMapped: false, depthWrite: false }), G = new THREE.Group();
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(80, 20), m); p.position.set(0, 21, -10 - s * 58); p.rotation.y = s > 0 ? 0 : Math.PI; p.renderOrder = 6; G.add(p); } G.visible = false; let said = '';
  G.userData.say = text => { if (said === text) return; said = text; if (c.width < 1024) { t.dispose(); c.width = 1024; c.height = 256; g.scale(0.5, 0.5); } /* no picture until there is something to say */ g.clearRect(0, 0, 2048, 512); const lines = text.length > 18 ? text.split(/(?<=AND) /) : [text], n = lines.length, size = n > 1 ? 232 : 420; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    lines.forEach((l, i) => { const y = n > 1 ? 136 + i * 240 : 262; g.font = `italic 900 ${size}px "Arial Black",Impact,system-ui,sans-serif`; const w = Math.min(1900, g.measureText(l).width); for (const [lw, k] of [[size * 0.24, '#0b1440'], [size * 0.13, '#ffffff']]) { g.lineWidth = lw; g.strokeStyle = k; g.strokeText(l, 1024, y, 1900); } const q = g.createLinearGradient(0, y - size * 0.45, 0, y + size * 0.4); q.addColorStop(0, '#ffe45c'); q.addColorStop(0.5, '#ffb01f'); q.addColorStop(1, '#ef5a13'); g.fillStyle = q; g.fillText(l, 1024, y, 1900);
      if (w < 1560) for (const e of [-1, 1]) { g.save(); g.translate(1024 + e * (w / 2 + size * 0.5), y); g.rotate(e * 0.25); icon(g, size); g.restore(); } }); t.needsUpdate = true; };
  G.userData.beat = (time, k) => { for (const p of G.children) { const b = 1 + 0.045 * Math.sin(time * 5); p.scale.setScalar(Math.max(0.001, k * b)); p.rotation.z = 0.035 * Math.sin(time * 2.5); } };
  return G;
}

// Who gets on for what. Rico for fifty, Rover too for a hundred, and Gloria as well for 150.
export const RUNS = { 50: ['Rico'], 100: ['Rover', 'Rico'], 150: ['Rover', 'Rico', 'Gloria'] }, LONG = 30;
export const reached = (before, now) => { let q = 0; for (const k of Object.keys(RUNS)) if (before < k && now >= k) q = +k; return q; };
const title = n => (n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n.at(-1) : n[0]) + ' time';
const GATE = [[62, 25], [50, 74]]; // where they get through the fence: by the grandstand, and up near the sheds

const VOICE = { Rover: 0.96, Rico: 1.1, Gloria: 1.24 }; // the smaller the dog, the higher the bark
export function buildDogs(scene, yap = null) { // yap(how high, how loud): plays a bark
  const all = {}, G = new THREE.Group(), sky = words(); let D = null, on = null, t = 0, plan = null, warm = 0; G.visible = false; scene.add(G, sky);
  const me = { root: G, sign: sky, get on() { return !!on; }, get t() { return t; }, get lead() { return on && plan ? plan.lead : null; }, dogs: all,
    ready: () => carve().then(d => { D = d; for (const n of DOGS) if (!all[n]) { all[n] = build(n, d); G.add(all[n].root); warm = 4; } }).catch(e => console.warn('No dogs', e)),
    go(names) { if (!D) { me.ready(); return ''; } warm = sky.position.y = 0; on = names.map(n => all[n]); t = 0; for (const n of DOGS) all[n].root.visible = names.includes(n); G.visible = sky.visible = true; sky.userData.say(title(names).toUpperCase());
      const lead = names.includes('Gloria') ? all.Gloria : all.Rico; plan = { lead, legs: [[7, 1], [3, -15], [-22, -34]], n: 0, a: Math.atan2(-22, -24), way: 1, play: 0 }; on.forEach((d, i) => { const k = d === lead ? 0 : 1 + on.filter(q => q !== lead).indexOf(d); d.x = GATE[0][0] + k * 1.5; d.z = GATE[0][1] + k * 0.9; d.yaw = Math.atan2(-1, -0.45); d.v = 9; d.turn = d.bow = 0; }); return title(names); },
    stop() { on = null; G.visible = sky.visible = false; },
    // busy: a ball is being played, so they keep to the outfield
    step(dt, time, busy) {
      if (!on) { if (warm) { warm--; G.visible = sky.visible = warm > 0; for (const n of DOGS) { const r = all[n].root; r.visible = warm > 0; r.position.y = -40; r.traverse(m => { m.frustumCulled = false; }); } sky.position.y = warm ? -200 : 0; sky.traverse(m => { m.frustumCulled = false; }); } return; } /* drawn once out of sight, under the ground, so there is no hitch when they come on */ t += dt; const k = st(0, 0.5, t) * st(LONG, LONG - 0.5, t); sky.visible = k > 0; sky.userData.beat(time, k * (t < 0.7 ? 1 + 0.25 * Math.sin(t / 0.7 * Math.PI) : 1)); const { lead } = plan, home = t > LONG - 6.5;
      // the one in front goes across past the batter, then round and round the outfield, changing its mind now and then
      if (!home && on.length > 1 && !plan.play && t > 15 && Math.hypot(lead.x, lead.z + 10) > 24 && Math.hypot(lead.x, lead.z) < 50) plan.play = 0.01; const playing = plan.play > 0 && plan.play < 4.2 && !home; if (plan.play) plan.play += dt;
      if (playing) { lead.v = Math.max(0, lead.v - 13 * dt); lead.turn = THREE.MathUtils.damp(lead.turn, 0, 8, dt); lead.x += Math.sin(lead.yaw) * lead.v * dt; lead.z += Math.cos(lead.yaw) * lead.v * dt; if (lead.v < 0.05 && on[on.length > 1 ? 0 : 0]) { const o = on.find(q => q !== lead); lead.yaw += clamp(turnTo(lead.yaw, Math.atan2(o.x - lead.x, o.z - lead.z)), -4 * dt, 4 * dt); } }
      else { if (home && !plan.home) { plan.home = true; plan.legs = [GATE[1].map(q => q * 0.86), [GATE[1][0] + 14, GATE[1][1] + 22]]; plan.n = 0; }
        // they cross past the batter between balls. If one is on its way they wait out on the grass, and cross when it is dead
        if (!home && busy && plan.n < 2 && !plan.late) { if (Math.hypot(lead.x, lead.z + 10) < 24) plan.n = 2; else { const s = lead.x < 0 ? -1 : 1; plan.late = true; plan.legs = [[s * 36, 14], [s * 30, 30], [s * 40, 4]]; plan.n = 0; } } else if (plan.late && !busy && !home && t < LONG - 10) { const s = lead.x < 0 ? -1 : 1; plan.late = false; plan.legs = [[s * 7, 1], [s * 3, -15], [s * -22, -34]]; plan.n = 0; }
        let [x, z] = plan.legs[plan.n] || [0, 0]; const far = chase(lead, x, z, home ? 9 : plan.n < 2 && !plan.late ? 12 : mix(7.6, 9.2, 0.5 + 0.5 * Math.sin(t * 0.9)), dt);
        if (far < (home ? 1.5 : 3.5)) { plan.n++; if (!plan.legs[plan.n] && !home) { if (Math.random() < 0.28) plan.way *= -1; const a = Math.atan2(lead.x, lead.z + 10) + plan.way * (0.45 + Math.random() * 0.6), r = 30 + Math.random() * 22; plan.legs.push([Math.sin(a) * r, -10 + Math.cos(a) * r]); } if (home && plan.n > 1) { me.stop(); return; } } }
      lead.bow = THREE.MathUtils.damp(lead.bow, playing && lead.v < 0.1 && plan.play > 1 ? 1 : 0, 9, dt);
      on.filter(d => d !== lead).forEach((d, i) => { // the others are after it
        if (playing) { const a = plan.play * 2.1 + i * Math.PI + lead.yaw, close = 1.15 + i * 0.35; chase(d, lead.x + Math.sin(a) * close, lead.z + Math.cos(a) * close, 3.4, dt); } else chase(d, lead.x - Math.sin(lead.yaw) * (1.1 + i * 0.7) + Math.cos(lead.yaw) * (i ? -0.7 : 0.5), lead.z - Math.cos(lead.yaw) * (1.1 + i * 0.7) - Math.sin(lead.yaw) * (i ? -0.7 : 0.5), lead.v + 1.6, dt);
        for (const o of on) if (o !== d) { const dx = d.x - o.x, dz = d.z - o.z, q = Math.hypot(dx, dz) || 0.01; if (q < 0.5) { d.x += dx / q * (0.5 - q); d.z += dz / q * (0.5 - q); } } d.bow = 0; });
      for (const d of on) pose(d, dt);
      if (yap && (plan.yap = (plan.yap ?? 0.4) - dt) < 0) { const d = on[Math.floor(Math.random() * on.length)]; plan.burst = plan.burst > 0 ? plan.burst - 1 : 1 + Math.floor(Math.random() * 3); plan.yap = plan.burst ? 0.28 + Math.random() * 0.12 : (playing ? 1.2 : 2.5) + Math.random() * 3; yap(VOICE[d === all.Rover ? 'Rover' : d === all.Rico ? 'Rico' : 'Gloria'], Math.max(0.12, Math.min(0.75, 9 / (6 + Math.hypot(d.x, d.z - 9))))); }
      if (t > LONG + 6) me.stop();
    } };
  me.pose = pose; return me;
}
