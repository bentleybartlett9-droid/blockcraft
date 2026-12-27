// The bats: what each one does, and how each one looks.
// w: blade width, len: blade length, power: how hard it hits, sweet: size of the middle, weight: how heavy it is, and so how dull or crisp it sounds.
// edge and spine: how thick the wood is at the sides and down the middle of the back, in metres.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export const BATS = {
  classic: { name: 'Classic', blurb: 'The normal bat. Balanced in every way.', w: 1, len: 1, power: 1, sweet: 1, weight: 1, edge: 0.04, spine: 0.067, wood: ['#e9cf9b', '#c79b5e'], ink: '#17307c', ink2: '#ffc93c', word: 'MIDDLE', grip: 0xe23b4a },
  big: { name: 'Barn Door', blurb: 'Extra wide and long. The easiest to hit with.', w: 1.55, len: 1.08, power: 0.97, sweet: 1.6, weight: 1.15, edge: 0.042, spine: 0.07, wood: ['#ecd3a0', '#c99c60'], ink: '#b5202f', ink2: '#ffffff', word: 'BARN DOOR', grip: 0xffc93c },
  power: { name: 'Thumper', blurb: 'Thick edges. Hits furthest, with a smaller middle.', w: 0.98, len: 0.98, power: 1.16, sweet: 0.78, weight: 1.35, edge: 0.047, spine: 0.078, wood: ['#dfbd82', '#a87440'], ink: '#111318', ink2: '#ff6a1a', word: 'THUMPER', grip: 0x16181d },
  touch: { name: 'Feather', blurb: 'Light with a big middle. Made for placement.', w: 1.06, len: 1, power: 0.9, sweet: 1.3, weight: 0.75, edge: 0.036, spine: 0.061, wood: ['#f3e0b8', '#d9b77c'], ink: '#0d7a66', ink2: '#e8fff8', word: 'FEATHER', grip: 0xf4f4f0 },
  long: { name: 'Longbow', blurb: 'Long blade. Digs out yorkers and full balls.', w: 0.96, len: 1.16, power: 1.05, sweet: 0.95, weight: 1.05, edge: 0.04, spine: 0.067, wood: ['#e6c78e', '#bd8f55'], ink: '#4b2394', ink2: '#7ee0ff', word: 'LONGBOW', grip: 0x3aa6d8 },
  nichols: { name: 'Gay Nichols', blurb: 'Loud, proud and big in the middle.', w: 1.03, len: 1, power: 1.06, sweet: 1.15, weight: 1.1, edge: 0.044, spine: 0.073, wood: ['#f1dcb0', '#d2a868'], ink: '#7b2fbe', ink2: '#ffffff', bands: ['#e5262b', '#ff8a1c', '#ffd91f', '#1fa64a', '#2459d6', '#8a2fc4'], word: 'GAY NICHOLS', grip: 0xffffff },
  tarrant: { name: 'Tarrant', blurb: 'The brother of all bats.', w: 1.05, len: 1.02, power: 1.1, sweet: 1.1, weight: 1.15, edge: 0.046, spine: 0.076, wood: ['#eed6a4', '#c99a5a'], ink: '#0b5c3a', ink2: '#ffcf33', word: 'TARRANT', grip: 0x12804f },
  vintage: { name: 'Grandad', blurb: 'Dark, thin and old. For showing off.', w: 0.9, len: 0.97, power: 0.88, sweet: 0.7, weight: 0.9, edge: 0.022, spine: 0.044, wood: ['#a9773f', '#6b4322'], ink: '#2c1a0c', ink2: '#e7cf9a', word: 'EST. 1921', grip: 0x5a3a22 },
};

const TOP = -0.115, LEN = 0.575, HALF = 0.054, R0 = 0.0178; // blade: top, length, half width; and the handle's radius where it goes in
const clamp = (n, a, b) => Math.min(b, Math.max(a, n)), mix = (a, b, t) => a + (b - a) * t, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
// The shape of a bat a fraction t of the way down the blade: half width, how thick the edges are, how thick the spine is, and where the face sits.
function shape(b, t) {
  const H = HALF * b.w, L = LEN * b.len, y = t * L, sh = 0.05 + 0.02 * b.w, up = clamp(y / sh, 0, 1), toe = L - y, rad = 0.024;
  let half = mix(R0 + 0.001, H, Math.pow(Math.sin(up * Math.PI / 2), 0.85)); if (toe < rad) half -= rad * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(1 - toe / rad, 2))));
  const edge = mix(0.03, b.edge, ease(t / 0.4)) * mix(1, 0.8, ease((t - 0.8) / 0.2)), spine = Math.max(edge + 0.002, mix(R0 * 2, b.spine, ease(t / 0.66)) * mix(1, 0.62, ease((t - 0.76) / 0.24)));
  return { half, edge, spine, y: TOP - y, face: mix(R0, 0.02, up) - 0.0025 * Math.sin(t * Math.PI) };
}
const crown = 0.0028; // the face is very slightly rounded across
const faceZ = (s, x) => s.face - crown * Math.pow(x / s.half, 2);
const backZ = (s, x) => { const a = Math.min(1, Math.hypot(x / s.half, 0.09) - 0.02); return s.face - s.edge - (s.spine - s.edge) * Math.pow(Math.max(0, 1 - a), 1.45); }; // hollowed out either side of a rounded spine
function bladeGeometry(b) { // loft: a section at each step from shoulder to toe
  const H = HALF * b.w, rings = [], T = []; for (let i = 0; i <= 12; i++) T.push(0.13 * Math.pow(i / 12, 1.5)); for (let i = 1; i <= 22; i++) T.push(0.13 + 0.82 * i / 22); for (let i = 1; i <= 9; i++) T.push(0.95 + 0.05 * Math.sin(i / 9 * Math.PI / 2));
  const pos = [], uv = [], idx = [], U = { face: [0, 0.42], back: [0.42, 0.42], edge: [0.84, 0.16] };
  for (const t of T) {
    const s = shape(b, t), c = Math.min(0.0055, s.edge * 0.22), h = s.half, P = [], v = 1 - t, across = (x, k) => U[k][0] + U[k][1] * (x / H * 0.5 + 0.5), behind = x => across(-x, 'back'), put = (x, z, u) => P.push([x, z, u]);
    const arc = [0, 1, 2, 3, 4].map(i => i / 4 * Math.PI / 2), f = x => faceZ(s, x), k = x => backZ(s, x), zf = f(h - c), zb = k(h - c);
    for (const a of [...arc].reverse()) { const x = -(h - c) - Math.sin(a) * c; put(x, zf - c + Math.cos(a) * c, across(x, 'face')); }
    for (let i = 1; i < 14; i++) { const x = -(h - c) + i / 14 * 2 * (h - c); put(x, f(x), across(x, 'face')); }
    for (const a of arc) { const x = h - c + Math.sin(a) * c; put(x, zf - c + Math.cos(a) * c, across(x, 'face')); }
    for (let i = 0; i <= 3; i++) put(h, mix(zf - c, zb + c, i / 3), U.edge[0] + U.edge[1] * i / 3);
    for (const a of [...arc].reverse()) { const x = h - c + Math.sin(a) * c; put(x, zb + c - Math.cos(a) * c, behind(x)); }
    for (let i = 1; i < 22; i++) { const x = h - c - i / 22 * 2 * (h - c); put(x, k(x), behind(x)); }
    for (const a of arc) { const x = -(h - c) - Math.sin(a) * c; put(x, zb + c - Math.cos(a) * c, behind(x)); }
    for (let i = 0; i <= 3; i++) put(-h, mix(zb + c, zf - c, i / 3), U.edge[0] + U.edge[1] * i / 3);
    rings.push(P.length); for (const [x, z, u] of P) { pos.push(x, s.y, z); uv.push(u, v); }
  }
  const n = rings[0]; for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < n; i++) { const a = j * n + i, c = j * n + (i + 1) % n; idx.push(a, a + n, c, c, a + n, c + n); }
  for (const [row, flip] of [[0, true], [rings.length - 1, false]]) { const s = shape(b, T[row]), at = pos.length / 3; pos.push(0, s.y + (flip ? 0 : -0.0015), s.face - s.edge / 2); uv.push(0.92, flip ? 0.99 : 0.004); for (let i = 0; i < n; i++) { const p = row * n + i, q = row * n + (i + 1) % n; idx.push(...(flip ? [p, q, at] : [p, at, q])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return toCreasedNormals(g, 0.7);
}
function skin(b) { // three strips side by side: the face, the back and an edge
  const W = 1024, H = 2048, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = Math.random, FW = 430, EX = 860, EW = 164, px = H / (LEN * b.len); // px: pixels to a metre, down the blade
  const across = FW / (HALF * b.w * 2);
  for (const [x0, w] of [[0, FW], [FW, FW], [EX, EW]]) {
    g.save(); g.beginPath(); g.rect(x0, 0, w, H); g.clip(); g.fillStyle = b.wood[0]; g.fillRect(x0, 0, w, H);
    const q = g.createLinearGradient(x0, 0, x0 + w, 0); q.addColorStop(0, b.wood[1] + '66'); q.addColorStop(0.1, b.wood[1] + '00'); q.addColorStop(0.9, b.wood[1] + '00'); q.addColorStop(1, b.wood[1] + '88'); g.fillStyle = q; g.fillRect(x0, 0, w, H);
    if (w === FW) { const right = x0 === 0, hx = right ? x0 + w * 0.88 : x0, hw = w * 0.12; g.fillStyle = 'rgba(150,92,48,.28)'; g.beginPath(); g.moveTo(hx + (right ? 0 : hw), 0); for (let y = 0; y <= H; y += 64) g.lineTo(hx + (right ? 0 : hw) + Math.sin(y * 0.004) * 8, y); g.lineTo(right ? x0 + w : x0, H); g.lineTo(right ? x0 + w : x0, 0); g.fill(); } // a streak of darker heartwood
    const lines = w === FW ? 9 : 7; for (let i = 0; i < lines; i++) { const x = x0 + (i + 0.5) * w / lines + (R() - 0.5) * 9, a = R() * 6; g.strokeStyle = `rgba(142,92,44,${0.3 + R() * 0.25})`; g.lineWidth = 2 + R() * 1.6; g.beginPath(); for (let y = 0; y <= H; y += 48) g.lineTo(x + Math.sin(y * 0.0022 + a) * 4 + Math.sin(y * 0.011 + a) * 1.2, y); g.stroke(); g.strokeStyle = 'rgba(166,116,62,.13)'; g.lineWidth = 12; g.stroke(); } // the grain
    for (let i = 0; i < w * 3; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '110,68,28' : '255,244,212'},${R() * 0.13})`; g.fillRect(x0 + R() * w, R() * H, 1.6, 30 + R() * 160); }
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(120,76,36,${0.1 + R() * 0.14})`; g.beginPath(); g.ellipse(x0 + R() * w, 700 + R() * 1200, 2 + R() * 2.5, 5 + R() * 9, 0, 0, 7); g.fill(); } g.restore();
  }
  // the splice: the cane handle let into the willow as a long V, front and back
  for (const x0 of [0, FW]) { const m = x0 + FW / 2, top = 0.019 * across, d = 0.125 * px; g.beginPath(); g.moveTo(m - top, 0); g.lineTo(m + top, 0); g.lineTo(m + 5, d); g.lineTo(m - 5, d); g.closePath(); g.fillStyle = '#c79a5c'; g.fill(); g.save(); g.clip(); for (let i = -7; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(92,56,24,.34)' : 'rgba(255,226,170,.2)'; g.fillRect(m + i * 12, 0, 5, d); } g.restore(); g.strokeStyle = 'rgba(74,42,16,.85)'; g.lineWidth = 3.5; g.stroke(); }
  const word = (t, x, y, w, size, col, line) => { g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); g.font = `italic 900 ${size}px "Arial Black",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (line) { g.strokeStyle = line; g.lineWidth = size * 0.13; g.lineJoin = 'round'; g.strokeText(t, 0, 0, w); } g.fillStyle = col; g.fillText(t, 0, 0, w); g.restore(); };
  // stickers. Face: a shield under the shoulders, bare wood below it to hit with. Back: one long flash down the spine.
  const flash = (x0, w, pts, fill) => { g.save(); g.beginPath(); g.rect(x0, 0, w, H); g.clip(); g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x0 + x * w, y * H)); g.closePath(); g.fillStyle = fill; g.fill(); g.restore(); };
  const shade = (y0, y1) => { const q = g.createLinearGradient(0, y0 * H, 0, y1 * H); if (b.bands) b.bands.forEach((c, i, l) => { q.addColorStop(i / l.length, c); q.addColorStop((i + 1) / l.length, c); }); else { q.addColorStop(0, b.ink); q.addColorStop(0.7, b.ink); q.addColorStop(1, b.ink2); } return q; };
  flash(0, FW, [[0, 0.135], [0.5, 0.165], [1, 0.135], [1, 0.4], [0.5, 0.46], [0, 0.4]], '#ffffff'); flash(0, FW, [[0, 0.142], [0.5, 0.172], [1, 0.142], [1, 0.388], [0.5, 0.447], [0, 0.388]], shade(0.14, 0.45));
  flash(0, FW, [[0, 0.33], [0.5, 0.39], [1, 0.33], [1, 0.345], [0.5, 0.405], [0, 0.345]], b.ink2); word(b.word, FW / 2, 0.272 * H, 0.17 * H, 128, '#fff', 'rgba(0,0,0,.35)');
  flash(FW, FW, [[0.5, 0.1], [0.8, 0.17], [0.72, 0.72], [0.5, 0.86], [0.28, 0.72], [0.2, 0.17]], '#ffffff'); flash(FW, FW, [[0.5, 0.108], [0.775, 0.175], [0.7, 0.715], [0.5, 0.845], [0.3, 0.715], [0.225, 0.175]], shade(0.1, 0.86));
  flash(FW, FW, [[0.225, 0.175], [0.29, 0.2], [0.35, 0.7], [0.3, 0.715]], b.ink2); flash(FW, FW, [[0.775, 0.175], [0.71, 0.2], [0.65, 0.7], [0.7, 0.715]], b.ink2); word(b.word, FW * 1.5, 0.44 * H, 0.46 * H, 150, '#fff', 'rgba(0,0,0,.35)');
  flash(EX, EW, [[0.16, 0.3], [0.84, 0.3], [0.84, 0.62], [0.16, 0.62]], b.ink); word(b.word, EX + EW / 2, 0.46 * H, 0.28 * H, 74, '#fff');
  // the rubber on the toe
  g.fillStyle = '#23201d'; g.fillRect(0, H * 0.984, W, H); g.fillStyle = 'rgba(60,36,14,.3)'; g.fillRect(0, H * 0.978, W, H * 0.006);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const gripTexs = {}; const grip = bands => { // moulded chevrons, to be tinted by the grip's colour, or striped with colours of its own
  const key = String(bands || ''); if (gripTexs[key]) return gripTexs[key]; let gripTex, c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 64);
  for (let k = -1; k < 3; k++) for (const [dy, col, w] of [[0, '#8d8d8d', 11], [9, '#d6d6d6', 5]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(i * 32, k * 32 + dy + (i % 2 ? 20 : 0)); g.stroke(); }
  if (bands) { const H = 64 * bands.length, d = document.createElement('canvas'); d.width = 256; d.height = H; const e = d.getContext('2d'); bands.forEach((k, i) => { e.fillStyle = k; e.fillRect(0, i * 64, 256, 64); e.globalCompositeOperation = 'multiply'; e.drawImage(c, 0, i * 64); e.globalCompositeOperation = 'source-over'; }); c = d; }
  gripTex = gripTexs[key] = new THREE.CanvasTexture(c); gripTex.wrapS = gripTex.wrapT = THREE.RepeatWrapping; gripTex.repeat.set(1, bands ? 2 : 11); gripTex.colorSpace = THREE.SRGBColorSpace; gripTex.anisotropy = 4; return gripTex;
};
function handle() { // the grip, from the shoulders to a rolled rubber end
  const pts = [[R0 + 0.0012, -0.121], [R0 + 0.0014, -0.112], [0.0174, -0.1], [0.0168, -0.085], [0.0167, 0.0], [0.0168, 0.12], [0.0172, 0.15], [0.0186, 0.166], [0.0196, 0.172], [0.0196, 0.178], [0.0186, 0.1825], [0.0165, 0.1845], [0, 0.185]];
  const c = new THREE.CatmullRomCurve3(pts.slice(0, -1).map(([x, y]) => new THREE.Vector3(x, y, 0))), l = c.getPoints(48).map(p => new THREE.Vector2(p.x, p.y)); l.push(new THREE.Vector2(0, 0.185)); const g = new THREE.LatheGeometry(l, 20), u = g.attributes.uv, q = g.attributes.position; for (let i = 0; i < u.count; i++) u.setY(i, (q.getY(i) + 0.121) / 0.306); return g;
}
function collar() { return new THREE.CylinderGeometry(0.0188, 0.0204, 0.013, 20, 1, true).translate(0, -0.1095, 0); } // tape where the grip stops

// ---------- where the ball has hit ----------
export const MARKS = 24;
function smudge() { // a ball's print: a soft disc, darker round the rim, with the stitches of the seam across it
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 6, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,.62)'); q.addColorStop(0.62, 'rgba(255,255,255,.85)'); q.addColorStop(0.8, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.4})`; g.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 7, 2 + Math.random() * 3); } g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 4; g.setLineDash([5, 5]); for (const y of [57, 71]) { g.beginPath(); g.moveTo(20, y); g.lineTo(108, y); g.stroke(); }
  return new THREE.CanvasTexture(c);
}
// Where on a bat's surface a hit landed. h: x across the blade (-1 to 1), y down from the hands in metres, side: 'face', 'back' or 'edge'.
function spot(b, h, p, n) {
  const t = clamp((TOP - h.y) / (LEN * b.len), 0.06, 0.965), s = shape(b, t), x = clamp(h.x, -1, 1) * (s.half - 0.004);
  if (h.side === 'edge') { const k = Math.sign(h.x) || 1; n.set(k, 0, 0); return p.set(k * (s.half + 0.0006), s.y, s.face - s.edge / 2); }
  const f = h.side === 'back' ? backZ : faceZ, k = h.side === 'back' ? -1 : 1, d = 0.004; n.set(-(f(s, x + d) - f(s, x - d)) / (2 * d) * k, 0, k).normalize(); return p.set(x, s.y, f(s, x)).addScaledVector(n, 0.0009);
}
const lam = o => new THREE.MeshLambertMaterial(o);

// ---------- the hand ----------
// A real hand (WebXR Input Profiles, MIT, see models/HAND-LICENSE.md) closed round the handle, wearing a batting glove.
// Its own space: fingers along -y, palm facing -x, thumb towards -z. On the bat: thumb towards the blade, palm behind the hitting face.
let handParts = null;
function hand() {
  return handParts ??= new GLTFLoader().loadAsync(new URL('./models/hand.glb', import.meta.url).href).then(({ scene }) => {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), J = {}; let skin; scene.traverse(n => { if (n.isBone) J[n.name] = n; if (n.isSkinnedMesh) skin = n; }); scene.updateMatrixWorld(true);
    const at = n => V().setFromMatrixPosition(J[n].matrixWorld), turn = (n, axis, a) => { const b = J[n], q = b.getWorldQuaternion(new THREE.Quaternion()), w = b.parent.getWorldQuaternion(new THREE.Quaternion()); q.premultiply(new THREE.Quaternion().setFromAxisAngle(axis.normalize(), a)); b.quaternion.copy(w.invert().multiply(q)); scene.updateMatrixWorld(true); };
    const F = ['index', 'middle', 'ring', 'pinky'];
    // the model's bones are loose, so join each finger up first
    for (const f of [...F, 'thumb']) { const c = [f === 'thumb' ? '' : f + '-finger-metacarpal', ...(f === 'thumb' ? ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'] : [f + '-finger-phalanx-proximal', f + '-finger-phalanx-intermediate', f + '-finger-phalanx-distal', f + '-finger-tip'])].filter(Boolean); for (let i = 1; i < c.length; i++) J[c[i - 1]].attach(J[c[i]]); }
    scene.updateMatrixWorld(true);
    F.forEach((f, i) => { const k = f + '-finger-phalanx-', ax = V(0, [0.10, 0, -0.06, -0.12][i], -1); turn(k + 'proximal', ax.clone(), 0.92 + i * 0.05); turn(k + 'intermediate', ax.clone(), 1.27); turn(k + 'distal', ax.clone(), 0.85); });
    turn('thumb-metacarpal', V(0, 0, -1), 0.7); turn('thumb-phalanx-proximal', V(0, 0, -1), -0.3); turn('thumb-phalanx-distal', V(0, 0, -1), -0.85);
    const M = new THREE.Matrix4().makeBasis(V(0, 0, -1), V(-1, 0, 0), V(0, 1, 0)).multiply(new THREE.Matrix4().makeTranslation(-0.003, 0.023, -0.014));
    // bake the pose, swollen a little into a glove
    let g = skin.geometry.clone(), p = g.attributes.position; const v = V(); skin.skeleton.update(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); skin.applyBoneTransform(i, v); v.applyMatrix4(skin.matrixWorld).applyMatrix4(M); p.setXYZ(i, v.x, v.y, v.z); }
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); g = mergeVertices(g, 1e-5); p = g.attributes.position; g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * 0.0014, p.getY(i) + n.getY(i) * 0.0014, p.getZ(i) + n.getZ(i) * 0.0014);
    const white = [], blue = [], put = (list, geo) => list.push(geo.index ? geo.toNonIndexed() : geo), J2 = n => at(n).applyMatrix4(M);
    // sausage padding along the outside of each finger
    const roll = (list, a, b, out, w, t, over = 1) => { const d = b.clone().sub(a), l = d.length(), y = d.normalize(), z = out.clone().addScaledVector(y, -out.dot(y)).normalize(), x = V().crossVectors(y, z), c = new THREE.CapsuleGeometry(0.5, Math.max(0.05, l * over / t - 1), 6, 14); c.scale(w, t, t); c.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(a.clone().add(b).multiplyScalar(0.5).addScaledVector(z, 0.0095))); put(list, c); };
    F.forEach((f, i) => { const k = f + '-finger-phalanx-', q = ['proximal', 'intermediate', 'distal'].map(e => J2(k + e)).concat(J2(f + '-finger-tip')), w = i === 3 ? 0.0165 : 0.019;
      for (let e = 0; e < 3; e++) { const a = q[e], b = q[e + 1], mid = a.clone().add(b).multiplyScalar(0.5), out = V(mid.x, 0, mid.z), h = a.clone().lerp(b, 0.5); if (e === 0) { roll(white, a.clone().lerp(b, 0.04), h, out, w, 0.0135, 1.05); roll(blue, h, b.clone().lerp(a, 0.02), out, w, 0.0135, 1.05); } else roll(white, a.clone().lerp(b, 0.12), b, out, w, 0.0125, 0.95); } });
    { const t = ['metacarpal', 'phalanx-proximal', 'phalanx-distal', 'tip'].map(e => J2('thumb-' + (e === 'tip' ? 'tip' : e))); for (const [a, b, l] of [[1, 2, blue], [2, 3, white]]) { const m = t[a].clone().add(t[b]).multiplyScalar(0.5); roll(l, t[a], t[b], V(m.x, 0, m.z), 0.021, 0.014, 1.1); } }
    F.forEach((f, i) => { if (i === 3) return; const a = J2(f + '-finger-metacarpal'), b = J2(f + '-finger-phalanx-proximal'); roll(white, a.clone().lerp(b, 0.3), a.clone().lerp(b, 0.93), V(-0.25, 0, -1), 0.021, 0.0155, 1); });
    // elastic wristband and cuff, following the forearm up and back
    const wr = J2('wrist'), dir = V(-0.86, 0.5, -0.02).normalize(), basis = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir), band = (list, pts) => { const c = new THREE.LatheGeometry(pts.map(([R, y]) => new THREE.Vector2(R, y)), 28); c.scale(0.82, 1, 1.06); c.applyQuaternion(basis); c.translate(wr.x, wr.y, wr.z); put(list, c); };
    band(white, [[0.0285, -0.014], [0.0325, -0.008], [0.033, 0.0], [0.032, 0.008]]); band(blue, [[0.032, 0.007], [0.0345, 0.01], [0.0345, 0.03], [0.032, 0.033]]);
    band(white, [[0.032, 0.032], [0.036, 0.036], [0.039, 0.05], [0.041, 0.068], [0.0405, 0.0725], [0.038, 0.074], [0.036, 0.07], [0.034, 0.05], [0.001, 0.045]]);
    const leather = (c, sh) => new THREE.MeshPhongMaterial({ color: c, specular: 0x2a2a2a, shininess: sh }), strip = l => { const m = mergeGeometries(l.map(x => { x.deleteAttribute('uv'); return x; })); return m; };
    return [[g, leather(0xe9e7e0, 12)], [strip(white), leather(0xf7f7f4, 22)], [strip(blue), leather(0x1f4fd1, 26)]];
  });
}

export function buildBat(onShow = false) { // onShow: a floating display bat, which casts no shadow
  const bat = new THREE.Group(), blade = new THREE.Group(), stem = new THREE.Mesh(handle(), new THREE.MeshPhongMaterial({ color: 0xe23b4a, map: grip(), specular: 0x222222, shininess: 14 })); bat.add(blade, stem, new THREE.Mesh(collar(), lam({ color: 0x17181c })));
  const gloves = new THREE.Group(); bat.add(gloves);
  hand().then(parts => parts.forEach(([g, m]) => { const o = new THREE.Mesh(g, m); o.castShadow = !onShow; o.frustumCulled = false; gloves.add(o); })).catch(e => console.warn('No hand', e));
  const made = {}; let now = '', prints = null, ring = null, hits = [], glow = 0;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), p = new THREE.Vector3(), n = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1), S = new THREE.Vector3(), tint = new THREE.Color(), roll = new THREE.Quaternion();
  const draw = () => { if (!prints) return; hits.forEach((h, i) => { spot(BATS[now], h, p, n); Q.setFromUnitVectors(z, n).multiply(roll.setFromAxisAngle(z, h.roll)); const d = h.size, old = 1 - (hits.length - 1 - i) / MARKS * 0.55; S.set(h.side === 'edge' ? Math.min(d, BATS[now].edge * 0.8) : d, d, 1); prints.setMatrixAt(i, M.compose(p, Q, S)); prints.setColorAt(i, tint.set(h.red ? 0xa3161c : 0x5a5f78).lerp(new THREE.Color(h.red ? 0xb5835a : 0xb49a6e), 1 - old)); }); prints.count = hits.length; prints.instanceMatrix.needsUpdate = true; if (prints.instanceColor) prints.instanceColor.needsUpdate = true; };
  bat.userData = { blade, gloves, get hits() { return hits; }, set(id) {
    if (!BATS[id]) id = 'classic'; if (now === id) return; now = id; const b = BATS[id];
    made[id] ??= new THREE.Mesh(bladeGeometry(b), new THREE.MeshPhongMaterial({ map: skin(b), specular: 0x3a342a, shininess: 30 })); blade.clear(); blade.add(made[id]); stem.material.color.set(b.grip); stem.material.map = grip(b.bands);
    bat.traverse(o => { if (o !== prints && o !== ring) { o.castShadow = !onShow; o.frustumCulled = false; } }); draw();
  },
  // Leave the ball's print where it struck, with a ring round the newest one for a few seconds.
  mark(h) {
    if (!prints) {
      prints = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ map: smudge(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), MARKS); prints.frustumCulled = false; prints.renderOrder = 2;
      ring = new THREE.Mesh(new THREE.RingGeometry(0.43, 0.5, 40), new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); ring.renderOrder = 3; ring.frustumCulled = false; bat.add(prints, ring);
    }
    hits.push({ roll: Math.random() * 3.1, size: 0.034 + 0.018 * clamp((h.speed || 10) / 30, 0, 1), ...h }); if (hits.length > MARKS) hits.shift(); draw();
    spot(BATS[now], h, p, n); ring.position.copy(p).addScaledVector(n, 0.0012); ring.quaternion.setFromUnitVectors(z, n); ring.material.color.set(h.quality > 0.82 ? 0x4dff9a : h.quality > 0.55 ? 0xffd23c : 0xff6a4d); glow = 6;
  },
  clean() { hits = []; glow = 0; if (prints) prints.count = 0; if (ring) ring.visible = false; },
  update(dt) { if (!ring) return; glow = Math.max(0, glow - dt); ring.visible = glow > 0; ring.material.opacity = Math.min(1, glow); const k = 0.062 + 0.03 * Math.exp(-(6 - glow) * 7); ring.scale.set(k, k, 1); } };
  bat.userData.set('classic'); return bat;
}
