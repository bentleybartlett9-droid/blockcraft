// The bats: what each one does, and how each one looks.
// w: blade width, len: blade length, power: how hard it hits, sweet: size of the middle, weight: how dull or crisp it sounds.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const BATS = {
  classic: { name: 'Classic', blurb: 'The normal bat. Balanced in every way.', w: 1, len: 1, power: 1, sweet: 1, weight: 1, spine: 1, wood: ['#e9cf9b', '#c79b5e'], ink: '#17307c', ink2: '#ffc93c', word: 'MIDDLE', grip: 0xe23b4a },
  big: { name: 'Barn Door', blurb: 'Extra wide and long. The easiest to hit with.', w: 1.75, len: 1.08, power: 0.97, sweet: 1.5, weight: 1.15, spine: 1.15, wood: ['#ecd3a0', '#c99c60'], ink: '#b5202f', ink2: '#ffffff', word: 'BARN DOOR', grip: 0xffc93c },
  power: { name: 'Thumper', blurb: 'Thick edges. Hits furthest, with a smaller middle.', w: 0.98, len: 0.98, power: 1.16, sweet: 0.78, weight: 1.35, spine: 1.6, wood: ['#dfbd82', '#a87440'], ink: '#111318', ink2: '#ff6a1a', word: 'THUMPER', grip: 0x16181d },
  touch: { name: 'Feather', blurb: 'Light with a big middle. Made for placement.', w: 1.06, len: 1, power: 0.9, sweet: 1.3, weight: 0.75, spine: 0.75, wood: ['#f3e0b8', '#d9b77c'], ink: '#0d7a66', ink2: '#e8fff8', word: 'FEATHER', grip: 0xf4f4f0 },
  long: { name: 'Longbow', blurb: 'Long blade. Digs out yorkers and full balls.', w: 0.96, len: 1.16, power: 1.05, sweet: 0.95, weight: 1.05, spine: 1.1, wood: ['#e6c78e', '#bd8f55'], ink: '#4b2394', ink2: '#7ee0ff', word: 'LONGBOW', grip: 0x3aa6d8 },
  vintage: { name: 'Grandad', blurb: 'Dark, thin and old. For showing off.', w: 0.9, len: 0.97, power: 0.88, sweet: 0.7, weight: 0.9, spine: 0.45, wood: ['#a9773f', '#6b4322'], ink: '#2c1a0c', ink2: '#e7cf9a', word: 'EST. 1921', grip: 0x5a3a22 },
};

const TOP = -0.115, BOT = -0.69, SEG = 28, STEPS = 26;
function bladeGeometry(b) { // loft: a section at each step from shoulder to toe
  const pos = [], uv = [], idx = [], L = (TOP - BOT) * b.len;
  for (let j = 0; j <= STEPS; j++) {
    const t = j / STEPS, sh = Math.min(1, t / 0.1), toe = Math.max(0, (t - 0.93) / 0.07), half = 0.054 * b.w * (0.34 + 0.66 * Math.sin(sh * Math.PI / 2)) * Math.sqrt(1 - toe * toe * 0.55);
    const edge = 0.012 + 0.012 * b.spine * Math.min(1, t * 2.4) * (1 - toe * 0.4), swell = Math.exp(-Math.pow((t - 0.66) / 0.3, 2)), back = 0.012 + (0.018 + 0.026 * swell) * Math.min(1.35, b.spine) * (1 - toe * 0.6), y = TOP - t * L, bow = 0.004 * Math.sin(t * Math.PI);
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
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); // crisp edges, smooth enough along the blade
  return flat;
}
function skin(b) { // left half: face, right half: back
  const W = 1024, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = Math.random;
  for (const x0 of [0, 512]) {
    const q = g.createLinearGradient(x0, 0, x0 + 512, 0); q.addColorStop(0, b.wood[1]); q.addColorStop(0.12, b.wood[0]); q.addColorStop(0.88, b.wood[0]); q.addColorStop(1, b.wood[1]); g.fillStyle = q; g.fillRect(x0, 0, 512, H);
    for (let i = 0; i < 10; i++) { const x = x0 + 24 + i * 50 + R() * 16, wob = R() * 5; g.strokeStyle = `rgba(110,66,24,${0.24 + R() * 0.2})`; g.lineWidth = 2 + R() * 4; g.beginPath(); for (let y = 0; y <= H; y += 32) g.lineTo(x + Math.sin(y * 0.006 + i) * wob, y); g.stroke(); }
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
  const pts = []; for (let i = 0; i <= 60; i++) { const y = -0.1 + i * 0.32 / 60, rib = i % 3 === 0 ? 0.0012 : 0; pts.push(new THREE.Vector2(0.0168 + rib + (y > 0.2 ? 0.002 : 0) + (y < -0.07 ? 0.004 : 0), y)); } pts.push(new THREE.Vector2(0, 0.222));
  return new THREE.LatheGeometry(pts, 14);
}
const lam = o => new THREE.MeshLambertMaterial(o);

export function buildBat() {
  const bat = new THREE.Group(), blade = new THREE.Group(), stem = new THREE.Mesh(handle(), lam({ color: 0xe23b4a })); bat.add(blade, stem);
  const gl = [], blue = [];
  for (const y of [0, 0.115]) {
    for (let i = 0; i < 4; i++) { const yy = y - 0.036 + i * 0.024; for (const [x, z, l, r] of [[0.012, 0.03, 0.022, 0.0135], [-0.022, 0.027, 0.018, 0.0145]]) { const c = new THREE.CapsuleGeometry(r, l, 4, 10); c.rotateZ(Math.PI / 2); c.translate(x, yy, z); gl.push(c); } const p = new THREE.CapsuleGeometry(0.0125, 0.018, 3, 8); p.rotateX(0.5); p.translate(-0.045, yy, 0.012); blue.push(p); }
    const thumb = new THREE.CapsuleGeometry(0.0125, 0.034, 4, 10); thumb.rotateZ(1.1); thumb.translate(0.006, y + 0.05, -0.022); gl.push(thumb);
    const back = new THREE.SphereGeometry(0.05, 14, 10); back.scale(0.55, 1.05, 0.85); back.translate(-0.045, y, -0.012); gl.push(back);
    const cuff = new THREE.CylinderGeometry(0.036, 0.043, 0.085, 14); cuff.rotateZ(1.25); cuff.translate(-0.1, y + 0.03, -0.02); gl.push(cuff);
    const band = new THREE.CylinderGeometry(0.0415, 0.0425, 0.024, 14); band.rotateZ(1.25); band.translate(-0.11, y + 0.033, -0.02); blue.push(band);
  }
  const gloves = new THREE.Group(); gloves.add(new THREE.Mesh(mergeGeometries(gl), lam({ color: 0xf8f8f8 })), new THREE.Mesh(mergeGeometries(blue), lam({ color: 0x1f4fd1 }))); bat.add(gloves);
  const made = {}; let now = '';
  bat.userData = { blade, gloves, set(id) {
    if (!BATS[id]) id = 'classic'; if (now === id) return; now = id; const b = BATS[id];
    made[id] ??= new THREE.Mesh(bladeGeometry(b), lam({ map: skin(b), side: THREE.DoubleSide })); blade.clear(); blade.add(made[id]); stem.material.color.set(b.grip);
    bat.traverse(o => { o.castShadow = true; o.frustumCulled = false; });
  } };
  bat.userData.set('classic'); return bat;
}
