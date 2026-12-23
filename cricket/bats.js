// The bats: what each one does, and how each one looks.
// w: blade width, len: blade length, power: how hard it hits, sweet: size of the middle, weight: how dull or crisp it sounds.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export const BATS = {
  classic: { name: 'Classic', blurb: 'The normal bat. Balanced in every way.', w: 1, len: 1, power: 1, sweet: 1, weight: 1, spine: 1, wood: ['#e9cf9b', '#c79b5e'], ink: '#17307c', ink2: '#ffc93c', word: 'MIDDLE', grip: 0xe23b4a },
  big: { name: 'Barn Door', blurb: 'Extra wide and long. The easiest to hit with.', w: 1.55, len: 1.08, power: 0.97, sweet: 1.6, weight: 1.15, spine: 1.3, wood: ['#ecd3a0', '#c99c60'], ink: '#b5202f', ink2: '#ffffff', word: 'BARN DOOR', grip: 0xffc93c },
  power: { name: 'Thumper', blurb: 'Thick edges. Hits furthest, with a smaller middle.', w: 0.98, len: 0.98, power: 1.16, sweet: 0.78, weight: 1.35, spine: 1.6, wood: ['#dfbd82', '#a87440'], ink: '#111318', ink2: '#ff6a1a', word: 'THUMPER', grip: 0x16181d },
  touch: { name: 'Feather', blurb: 'Light with a big middle. Made for placement.', w: 1.06, len: 1, power: 0.9, sweet: 1.3, weight: 0.75, spine: 0.75, wood: ['#f3e0b8', '#d9b77c'], ink: '#0d7a66', ink2: '#e8fff8', word: 'FEATHER', grip: 0xf4f4f0 },
  long: { name: 'Longbow', blurb: 'Long blade. Digs out yorkers and full balls.', w: 0.96, len: 1.16, power: 1.05, sweet: 0.95, weight: 1.05, spine: 1.1, wood: ['#e6c78e', '#bd8f55'], ink: '#4b2394', ink2: '#7ee0ff', word: 'LONGBOW', grip: 0x3aa6d8 },
  vintage: { name: 'Grandad', blurb: 'Dark, thin and old. For showing off.', w: 0.9, len: 0.97, power: 0.88, sweet: 0.7, weight: 0.9, spine: 0.45, wood: ['#a9773f', '#6b4322'], ink: '#2c1a0c', ink2: '#e7cf9a', word: 'EST. 1921', grip: 0x5a3a22 },
};

const TOP = -0.115, BOT = -0.69, SEG = 40, STEPS = 40;
function bladeGeometry(b) { // loft: a section at each step from shoulder to toe
  const pos = [], uv = [], idx = [], L = (TOP - BOT) * b.len;
  for (let j = 0; j <= STEPS; j++) {
    const m = j / STEPS, t = m < 0.7 ? m / 0.7 * 0.92 : 0.92 + 0.08 * Math.sin((m - 0.7) / 0.3 * Math.PI / 2), shoulder = 0.1 + 0.05 * b.w, sh = Math.min(1, t / shoulder), toe = Math.max(0, (t - 0.92) / 0.08), half = (0.0165 + (0.054 * b.w - 0.0165) * (sh * sh * (3 - 2 * sh))) * (1 - 0.3 * (1 - Math.sqrt(1 - Math.pow(toe, 3) * 0.999)));
    const edge = 0.012 + 0.012 * b.spine * Math.min(1, t * 2.4) * (1 - toe * toe * 0.35), swell = Math.exp(-Math.pow((t - 0.66) / 0.3, 2)), back = 0.012 + (0.018 + 0.026 * swell) * Math.min(1.35, b.spine) * (1 - toe * toe * 0.5), y = TOP - t * L, bow = 0.004 * Math.sin(t * Math.PI);
    for (let i = 0; i <= SEG; i++) {
      const f = i / SEG; let x, z, u;
      if (f <= 0.5) { const q = f * 4 - 1; x = q * half; z = 0.02 - 0.004 * Math.pow(Math.abs(q), 3) + bow * -1; u = (q + 1) / 4; } // hitting face, left edge to right
      else { const q = 1 - (f - 0.5) * 4, a = Math.abs(q); x = q * half; z = 0.016 - edge - (back - edge * 0.45) * Math.pow(1 - a, 0.85); u = 0.5 + (1 - q) / 4; }
      pos.push(x, y, z); uv.push(u, 1 - t);
    }
  }
  const n = SEG + 1; for (let j = 0; j < STEPS; j++) for (let i = 0; i <= SEG; i++) { const a = j * n + i, c = j * n + (i + 1) % n; idx.push(a, a + n, c, c, a + n, c + n); }
  const toeAt = pos.length / 3; pos.push(0, BOT * 1 - (b.len - 1) * (TOP - BOT) - 0.002, 0); uv.push(0.25, 0.002); for (let i = 0; i < SEG; i++) idx.push(STEPS * n + i, toeAt, STEPS * n + i + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return toCreasedNormals(g, 0.6); // smooth wood, crisp edges
}
function skin(b) { // left half: face, right half: back
  const W = 1024, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = Math.random;
  for (const x0 of [0, 512]) {
    const q = g.createLinearGradient(x0, 0, x0 + 512, 0); q.addColorStop(0, b.wood[1]); q.addColorStop(0.12, b.wood[0]); q.addColorStop(0.88, b.wood[0]); q.addColorStop(1, b.wood[1]); g.fillStyle = q; g.fillRect(x0, 0, 512, H);
    for (let i = 0; i < 10; i++) { const x = x0 + 24 + i * 50 + R() * 16, wob = R() * 5; g.strokeStyle = `rgba(128,82,36,${0.12 + R() * 0.16})`; g.lineWidth = 1.5 + R() * 2.5; g.beginPath(); for (let y = 0; y <= H; y += 32) g.lineTo(x + Math.sin(y * 0.006 + i) * wob, y); g.stroke(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '96,58,22' : '255,236,190'},${R() * 0.14})`; g.fillRect(x0 + R() * 512, R() * H, 1.5, 20 + R() * 110); }
  }
  // wear in the middle: ball marks, a little red, and the tape on the edges
  for (let i = 0; i < 26; i++) { const x = 256 + (R() + R() - 1) * 170, y = 660 + (R() + R() - 1) * 230, r = 16 + R() * 20, q = g.createRadialGradient(x, y, 2, x, y, r); q.addColorStop(0, `rgba(${R() < 0.3 ? '150,40,34' : '120,84,44'},${0.12 + R() * 0.16})`); q.addColorStop(1, 'rgba(120,84,44,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  const word = (x, y, w, size, col) => { g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); g.fillStyle = col; g.font = `italic 900 ${size}px "Arial Black",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.word, 0, 0, w); g.restore(); };
  const sticker = (x0, y, h, flip) => { g.save(); g.beginPath(); g.moveTo(x0, y + 60 * flip); g.lineTo(x0 + 512, y); g.lineTo(x0 + 512, y + h - 60 * flip); g.lineTo(x0, y + h); g.closePath(); g.clip(); const q = g.createLinearGradient(x0, y, x0 + 512, y + h); q.addColorStop(0, b.ink); q.addColorStop(0.55, b.ink); q.addColorStop(1, b.ink2); g.fillStyle = q; g.fillRect(x0, y, 512, h); g.globalAlpha = 0.25; g.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(x0 + i * 90 - 60, y + h); g.lineTo(x0 + i * 90 + 90, y); g.lineTo(x0 + i * 90 + 112, y); g.lineTo(x0 + i * 90 - 38, y + h); g.fill(); } g.restore(); g.fillStyle = b.ink2; };
  sticker(0, 70, 400, 1); word(256, 270, 330, 150, '#fff'); sticker(512, 150, 640, 1); word(768, 470, 560, 170, '#fff');
  g.fillStyle = b.ink; g.fillRect(0, 984, 1024, 40); g.fillStyle = b.ink2; g.fillRect(0, 976, 1024, 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function handle(b) {
  const pts = []; for (let i = 0; i <= 60; i++) { const y = -0.17 + i * 0.35 / 60, rib = y > -0.085 && i % 3 === 0 ? 0.0012 : 0; pts.push(new THREE.Vector2(0.0168 + rib + (y > 0.16 ? 0.0025 : 0) - (y < -0.09 ? 0.0015 : 0) - (y < -0.125 ? (-0.125 - y) * 0.25 : 0), y)); } pts.push(new THREE.Vector2(0, 0.184));
  return new THREE.LatheGeometry(pts, 14);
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
  const bat = new THREE.Group(), blade = new THREE.Group(), stem = new THREE.Mesh(handle(), lam({ color: 0xe23b4a })); bat.add(blade, stem);
  const gloves = new THREE.Group(); bat.add(gloves);
  hand().then(parts => parts.forEach(([g, m]) => { const o = new THREE.Mesh(g, m); o.castShadow = !onShow; o.frustumCulled = false; gloves.add(o); })).catch(e => console.warn('No hand', e));
  const made = {}; let now = '';
  bat.userData = { blade, gloves, set(id) {
    if (!BATS[id]) id = 'classic'; if (now === id) return; now = id; const b = BATS[id];
    made[id] ??= new THREE.Mesh(bladeGeometry(b), new THREE.MeshPhongMaterial({ map: skin(b), side: THREE.DoubleSide, specular: 0x4a4236, shininess: 38 })); blade.clear(); blade.add(made[id]); stem.material.color.set(b.grip);
    bat.traverse(o => { o.castShadow = !onShow; o.frustumCulled = false; });
  } };
  bat.userData.set('classic'); return bat;
}
