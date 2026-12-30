// Painted detail for the grounds: trees, roof panels and the people in the stands.
import * as THREE from 'three';
import { spent } from '../sports/guard.js';
import { pictures, put } from './baked.js';
const art = {}; export const loadTrees = async () => { if (!atlas && !art.trees) Object.assign(art, await pictures('trees')); }; // ask for them before treeTextures(), or they are painted by hand
const R = Math.random, rnd = (a, b) => a + R() * (b - a), canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const texture = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// ---------- trees ----------
// Eight trees, leaf by leaf. The play is always in the middle and they are 90 m away, so each stands as one card facing in.
let atlas = null, line = null;
function paintTree(g, S, gum) {
  const trunk = gum ? ['#6d6354', '#a89d8a'] : ['#3b2d20', '#6a543e'], cx = S / 2, tips = [];
  const limb = (x, y, a, l, w, d) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l, q = g.createLinearGradient(x - w, 0, x + w, 0); q.addColorStop(0, trunk[1]); q.addColorStop(1, trunk[0]); g.strokeStyle = q; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + X) / 2 + rnd(-6, 6), (y + Y) / 2, X, Y); g.stroke();
    if (d === 0) { tips.push([X, Y]); return; } const n = d > 2 ? 3 : 2; for (let i = 0; i < n; i++) limb(X, Y, a + (i - (n - 1) / 2) * rnd(0.55, 0.85) + rnd(-0.15, 0.15), l * rnd(0.62, 0.8), w * 0.62, d - 1); };
  limb(cx + rnd(-10, 10), S - 3, -Math.PI / 2 + rnd(-0.06, 0.06), S * (gum ? 0.34 : 0.27), gum ? 17 : 22, 3);
  const top = S * 0.07, mid = S * (gum ? 0.36 : 0.4), blobs = tips.map(([x, y]) => ({ x: Math.min(S - 85, Math.max(85, x)), y: Math.min(S * 0.66, Math.max(70, y)), r: rnd(34, 54) * (gum ? 0.9 : 1.1) }));
  for (let i = 0; i < (gum ? 9 : 22); i++) { const a = R() * 6.283, d = Math.sqrt(R()); blobs.push({ x: cx + Math.cos(a) * d * S * 0.33, y: mid + Math.sin(a) * d * S * 0.25, r: rnd(34, 58) * (gum ? 0.8 : 1.1) }); }
  const H = gum ? rnd(74, 88) : rnd(86, 108), sat = gum ? 24 : 36; blobs.forEach(b => { b.z = R(); }); blobs.sort((a, b) => a.z - b.z);
  for (const b of blobs) for (let i = 0; i < (gum ? 230 : 330); i++) {
    const a = R() * 6.283, d = Math.pow(R(), 0.6), x = b.x + Math.cos(a) * d * b.r, y = b.y + Math.sin(a) * d * b.r * 0.78; if (x < 6 || x > S - 6 || y < 6) continue;
    const up = (b.y - y) / b.r, side = (b.x - x) / b.r, high = 1 - (y - top) / (S * 0.6), k = i / 330, l = 9 + b.z * 7 + high * 9 + (up * 0.75 + side * 0.4) * 13 * (0.4 + k) + rnd(-3, 4);
    g.fillStyle = `hsl(${H + rnd(-9, 9) - Math.max(0, up) * 12},${sat + rnd(-6, 8)}%,${Math.max(5, l)}%)`; g.save(); g.translate(x, y); g.rotate(gum ? Math.PI / 2 + rnd(-0.7, 0.7) : R() * 3.14); g.beginPath(); g.ellipse(0, 0, gum ? rnd(4, 8) : rnd(3, 6), gum ? rnd(1.2, 2.2) : rnd(2, 3.6), 0, 0, 7); g.fill(); g.restore();
  }
}
let wood = null, grown = 0;
function growTree() { const S = 512, i = grown++, g = (wood ??= canvas(S * 4, S * 2)).getContext('2d'); g.save(); g.translate(i % 4 * S, Math.floor(i / 4) * S); g.beginPath(); g.rect(2, 2, S - 4, S - 4); g.clip(); paintTree(g, S, i % 4 === 3 || i === 5); g.restore(); }
// One tree at a time while the game loads, so that the first big ground does not have to wait for all eight. (Only if their picture would not come.)
export async function growTrees(send) { while (!art.trees && !atlas && grown < 8) { growTree(); await new Promise(r => setTimeout(r, 0)); } treeTextures(); for (const t of [atlas, line]) if (t.image.width) { spent(t); send?.(t); } }
export function treeTextures() {
  if (atlas) return { atlas, line };
  const S = 512, c = put(art, 'trees', wood ??= canvas(S * 4, S * 2), () => { while (grown < 8) growTree(); }); atlas = texture(c); wood = null;
  // A far treeline made from the same trees, faded by distance, that repeats round the ground.
  const d = canvas(2048, 256), q = d.getContext('2d'); for (let r = 0; r < 3; r++) { for (let i = 0; i < 34; i++) { const k = Math.floor(R() * 8), s = rnd(150, 215) - r * 18, x = (i + R()) * 2048 / 34, y = 268 - s + rnd(0, 14); for (const o of [-2048, 0, 2048]) q.drawImage(c, k % 4 * S, Math.floor(k / 4) * S, S, S, x + o - s / 2, y, s, s); }
    q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(146,168,176,.17)'; q.fillRect(0, 0, 2048, 256); q.globalCompositeOperation = 'source-over'; }
  const u = q.createLinearGradient(0, 175, 0, 256); u.addColorStop(0, 'rgba(38,52,26,0)'); u.addColorStop(0.55, 'rgba(38,52,26,1)'); q.fillStyle = u; q.fillRect(0, 175, 2048, 81);
  line = texture(d); line.wrapS = THREE.RepeatWrapping; return { atlas, line };
}
// Cut-out foliage: canvas edges carry no colour, so divide it back out to avoid dark rims.
export function foliage(map) {
  const m = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.42 });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 t=texture2D(map,vMapUv);diffuseColor*=vec4(t.rgb/max(t.a,.3),t.a);'); }; return m;
}

// ---------- roofs ----------
// One bay of roof between two trusses, front edge at v=0. Lower half of the picture: seen from beneath. Upper half: from above.
export function roofTexture(style) {
  const W = 512, H = 1024, c = canvas(W, H), g = c.getContext('2d'), cloth = style === 'sail' || style === 'shell';
  for (const under of [1, 0]) {
    const y0 = under ? H : H / 2, Y = v => y0 - v * H / 2, L = H / 2; g.save(); g.beginPath(); g.rect(0, y0 - L, W, L); g.clip();
    g.fillStyle = under ? (cloth ? '#dcdfe0' : '#b4bac0') : (cloth ? '#eff0ee' : '#dfe3e6'); g.fillRect(0, y0 - L, W, L);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '70,76,84' : '255,255,255'},${rnd(0.02, cloth ? 0.03 : 0.06)})`; g.fillRect(R() * W, y0 - L, rnd(8, 60), L); }
    if (!cloth) for (let x = 0; x < W; x += 8) { g.fillStyle = 'rgba(40,48,58,.17)'; g.fillRect(x, y0 - L, 3, L); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x + 4, y0 - L, 2, L); }
    else { g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.strokeStyle = `rgba(80,88,98,${under ? 0.34 : 0.2})`; g.beginPath(); g.moveTo(i * W / 6, Y(0)); g.lineTo(W / 2 + (i * W / 6 - W / 2) * 0.8, Y(1)); g.stroke(); } }
    if (style === 'glass') for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = i * W / 6, v0 = 0.02 + j * 0.088, q = g.createLinearGradient(x, Y(v0), x + W / 6, Y(v0 + 0.088)), t = rnd(-12, 12); q.addColorStop(0, `rgb(${176 + t},${201 + t},${219 + t})`); q.addColorStop(1, `rgb(${206 + t},${222 + t},${232 + t})`); g.fillStyle = q; g.fillRect(x + 3, Y(v0 + 0.084), W / 6 - 6, 0.08 * L); }
    else if (!cloth) for (const x of [0.27, 0.7]) { g.fillStyle = under ? 'rgba(236,246,250,.75)' : 'rgba(168,190,204,.6)'; g.fillRect(x * W, Y(0.86), 26, 0.76 * L); }
    // purlins across, with the shadow each one throws
    if (under) { const n = cloth ? 5 : 11; for (let i = 0; i <= n; i++) { const y = Y(0.02 + i * 0.96 / n); g.fillStyle = 'rgba(30,36,44,.32)'; g.fillRect(0, y - 9, W, 7); g.fillStyle = cloth ? '#8f979f' : '#79828c'; g.fillRect(0, y - 3, W, 5); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, y + 1, W, 1.5); } }
    else for (let i = 1; i < 7; i++) { g.fillStyle = 'rgba(60,68,78,.28)'; g.fillRect(0, Y(i / 7), W, 2.5); }
    for (let i = 0; i < 46; i++) { const x = R() * W, y = Y(R()), l = rnd(20, 130), q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(66,60,50,${rnd(0.04, 0.14)})`); q.addColorStop(1, 'rgba(66,60,50,0)'); g.fillStyle = q; g.fillRect(x, y, rnd(2, 7), l); }
    if (under) { // darker beside each truss and towards the back of the stand
      for (const [a, b] of [[0, 90], [W, W - 90]]) { const q = g.createLinearGradient(a, 0, b, 0); q.addColorStop(0, `rgba(14,18,26,${cloth ? 0.26 : 0.5})`); q.addColorStop(1, 'rgba(14,18,26,0)'); g.fillStyle = q; g.fillRect(Math.min(a, b), y0 - L, 90, L); }
      const q = g.createLinearGradient(0, Y(0.12), 0, Y(1)); q.addColorStop(0, 'rgba(16,20,30,0)'); q.addColorStop(1, `rgba(16,20,30,${cloth ? 0.4 : 0.72})`); g.fillStyle = q; g.fillRect(0, y0 - L, W, L);
    }
    g.restore();
  }
  const t = texture(c); t.wrapS = THREE.RepeatWrapping; return t;
}

// ---------- the crowd ----------
// 64 people, painted with light from above. Shirts are painted in pure magenta shades, which the crowd shader swaps for a colour of its own.
export function crowdTexture() { // painted stand-ins first; the photographed-looking people replace them once loaded
  const t = paintedCrowd(); t.userData.ready = new Promise(done => new THREE.ImageLoader().load(new URL('./models/crowd.webp', import.meta.url).href, img => { t.image = img; t.premultiplyAlpha = false; t.userData.real = true; t.dispose(); t.needsUpdate = true; done(true); }, undefined, () => done(false))); return t;
}
function paintedCrowd() {
  const c = canvas(2048, 512), g = c.getContext('2d'), pick = a => a[Math.floor(R() * a.length)], skins = [[236, 190, 152], [214, 160, 120], [180, 126, 86], [138, 90, 58], [92, 58, 38], [226, 176, 138], [240, 200, 168]], hairs = ['#17110d', '#2b1c12', '#4a2f1b', '#80603a', '#0d0d10', '#8d8a86', '#5b3520'];
  const rgb = (s, k) => `rgb(${s.map(v => Math.min(255, Math.round(v * k)))})`, cloth = v => `rgb(${v},0,${v})`;
  for (let r = 0; r < 2; r++) for (let i = 0; i < 32; i++) {
    const x = i * 64 + 32, y = r * 256, s = pick(skins), pose = pick(['sit', 'sit', 'sit', 'lean', 'fold', 'clap', 'up', 'phone', 'drink']), lean = rnd(-4, 4), hy = y + 102 + rnd(-6, 12) + (pose === 'lean' ? 8 : 0), wd = rnd(17, 22), sleeve = R() < 0.35, hx = x + lean;
    g.save(); g.beginPath(); g.rect(i * 64 + 1, y, 62, 256); g.clip(); g.lineCap = g.lineJoin = 'round';
    const body = g.createLinearGradient(x - wd, 0, x + wd, 0); body.addColorStop(0, cloth(235)); body.addColorStop(0.45, cloth(205)); body.addColorStop(1, cloth(112));
    // torso, with sloping shoulders and folds
    g.fillStyle = body; g.beginPath(); g.moveTo(hx - 7, hy + 27); g.quadraticCurveTo(x - wd, hy + 31, x - wd - 1, hy + 46); g.lineTo(x - wd + 2, hy + 104); g.lineTo(x + wd - 2, hy + 104); g.lineTo(x + wd + 1, hy + 46); g.quadraticCurveTo(x + wd, hy + 31, hx + 7, hy + 27); g.closePath(); g.fill();
    g.strokeStyle = cloth(92); g.lineWidth = 1.6; for (let k = 0; k < 4; k++) { const fx = x + rnd(-wd * 0.7, wd * 0.7), fy = hy + rnd(52, 84); g.beginPath(); g.moveTo(fx, fy); g.quadraticCurveTo(fx + rnd(-4, 4), fy + 9, fx + rnd(-7, 7), fy + 17); g.stroke(); }
    // lap and legs
    const jean = pick(['#27324a', '#39414d', '#8c7b5e', '#1c1f27', '#4d5a70', '#6b6354']); g.fillStyle = jean; g.beginPath(); g.roundRect(x - wd + 1, hy + 98, wd * 2 - 2, 26, 9); g.fill(); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x - 1.5, hy + 102, 3, 60); g.fillStyle = jean; g.fillRect(x - wd + 3, hy + 116, 13, 60); g.fillRect(x + wd - 16, hy + 116, 13, 60); g.fillStyle = 'rgba(0,0,0,.36)'; g.fillRect(x - wd, hy + 118, wd * 2, 70);
    // arms
    const arm = (sx, pts, lit) => { g.lineWidth = 9; g.strokeStyle = sleeve ? cloth(lit ? 220 : 120) : rgb(s, lit ? 0.95 : 0.62); g.beginPath(); g.moveTo(sx, hy + 42); pts.forEach(p => g.lineTo(x + p[0], hy + p[1])); g.stroke(); g.lineWidth = 11; g.strokeStyle = cloth(lit ? 230 : 118); g.beginPath(); g.moveTo(sx, hy + 41); g.lineTo(sx + (x + pts[0][0] - sx) * 0.45, hy + 41 + (pts[0][1] - 41) * 0.45); g.stroke(); const e = pts.at(-1); g.fillStyle = rgb(s, lit ? 1.02 : 0.74); g.beginPath(); g.arc(x + e[0], hy + e[1], 5, 0, 7); g.fill(); };
    const A = { sit: [[[-wd - 1, 72], [-7, 98]], [[wd + 1, 72], [8, 98]]], lean: [[[-wd, 74], [-4, 62]], [[wd, 74], [4, 62]]], fold: [[[-wd - 1, 68], [9, 70]], [[wd + 1, 68], [-9, 75]]], clap: [[[-wd - 2, 66], [-3, 50]], [[wd + 2, 66], [3, 49]]], up: [[[-wd - 4, 20], [-wd - 1, -14]], [[wd + 4, 20], [wd + 2, -12]]], phone: [[[-wd - 1, 64], [-2, 36]], [[wd + 1, 72], [8, 98]]], drink: [[[-wd - 1, 72], [-7, 98]], [[wd + 2, 66], [9, 44]]] }[pose];
    arm(x - wd + 3, A[0], true); arm(x + wd - 3, A[1], false); if (pose === 'phone') { g.fillStyle = '#20242c'; g.fillRect(x - 6, hy + 26, 8, 12); } if (pose === 'drink') { g.fillStyle = '#e9e4d2'; g.fillRect(x + 6, hy + 33, 8, 12); }
    // neck and head, lit from upper left
    g.fillStyle = rgb(s, 0.6); g.fillRect(hx - 5, hy + 20, 10, 13); const f = g.createRadialGradient(hx - 4, hy + 3, 2, hx, hy + 9, 19); f.addColorStop(0, rgb(s, 1.1)); f.addColorStop(0.6, rgb(s, 0.9)); f.addColorStop(1, rgb(s, 0.52)); g.fillStyle = f; g.beginPath(); g.ellipse(hx, hy + 10, 11.5, 15, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(28,14,10,.62)'; if (R() < 0.35) g.fillRect(hx - 9, hy + 6, 18, 5); else { g.fillRect(hx - 6.5, hy + 7, 4, 2.6); g.fillRect(hx + 2.5, hy + 7, 4, 2.6); } g.fillStyle = 'rgba(120,48,40,.55)'; g.fillRect(hx - 4, hy + 16.5, 8, pose === 'up' ? 4 : 1.8); if (R() < 0.22) { g.fillStyle = 'rgba(40,26,18,.5)'; g.beginPath(); g.ellipse(hx, hy + 18, 9, 7, 0, 0, 3.14); g.fill(); }
    const hat = R(); if (hat < 0.3) { g.fillStyle = pick(['#e8e4d6', '#f4f2ea', '#c9b48a', '#2c4a7c', '#2c6a48', '#d8ab2e']); g.beginPath(); g.ellipse(hx, hy + 1, 12, 11, 0, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(hx, hy + 1.5, hat < 0.16 ? 19 : 14, 3.6, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(hx - 11, hy + 3, 22, 3.4); }
    else { g.fillStyle = pick(hairs); g.beginPath(); g.ellipse(hx, hy + 3, 12.6, 11.5, 0, Math.PI * 0.94, Math.PI * 2.06); g.fill(); if (R() < 0.38) { g.fillRect(hx - 13, hy + 1, 5, 24); g.fillRect(hx + 8, hy + 1, 5, 24); } g.fillStyle = 'rgba(255,240,215,.18)'; g.beginPath(); g.ellipse(hx - 4, hy - 4, 6, 3, -0.5, 0, 7); g.fill(); }
    g.restore();
  }
  const t = texture(c); t.wrapS = THREE.RepeatWrapping; return t;
}

// ---------- the city beyond ----------
export function cityTexture(kind) {
  const flats = kind === 'flats', W = flats ? 512 : 2048, H = flats ? 768 : 512, c = canvas(W, H), g = c.getContext('2d'), nc = canvas(W, H), n = nc.getContext('2d');
  const tower = (x, w, h, base, win, k) => { const y = H - h, q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, `hsl(${base[0]},${base[1]}%,${base[2] + 8}%)`); q.addColorStop(0.62, `hsl(${base[0]},${base[1]}%,${base[2]}%)`); q.addColorStop(0.63, `hsl(${base[0]},${base[1]}%,${base[2] - 14}%)`); q.addColorStop(1, `hsl(${base[0]},${base[1]}%,${base[2] - 17}%)`); g.fillStyle = q; g.fillRect(x, y, w, h); n.fillStyle = `hsl(222,24%,${rnd(7, 11)}%)`; n.fillRect(x, y, w, h);
    for (let v = y + 5; v < H - 4; v += win[1]) for (let u = x + 3; u < x + w - win[0]; u += win[0]) { g.fillStyle = `rgba(${R() < 0.12 ? '225,236,244' : '44,62,82'},${rnd(0.28, 0.62) * k})`; g.fillRect(u, v, win[0] * 0.66, win[1] * 0.55); if (R() < 0.36) { n.fillStyle = `hsl(${rnd(34, 50)},${rnd(45, 85)}%,${rnd(42, 78)}%)`; n.fillRect(u, v, win[0] * 0.66, win[1] * 0.55); } } };
  if (flats) { tower(20, 330, 690, [30, 9, 66], [33, 26], 1); tower(300, 200, 610, [210, 10, 54], [25, 26], 1); g.strokeStyle = 'rgba(245,245,240,.75)'; g.lineWidth = 4; for (let y = H - 684; y < H; y += 26) { g.beginPath(); g.moveTo(24, y); g.lineTo(225, y); g.stroke(); } }
  else { for (let r = 0; r < 3; r++) for (let i = 0; i < 26; i++) { const u = (i + R()) / 26, peak = Math.exp(-Math.pow((u - 0.5) / 0.24, 2)), w = rnd(34, 72) - r * 4, h = 215 + peak * rnd(30, 250 - r * 55) + rnd(-20, 25); tower(u * W - w / 2, w, h, [rnd(196, 226) - (R() < 0.3 ? 175 : 0), rnd(6, 20), rnd(44, 68)], [6 + R() * 4, 6 + R() * 3], 0.75); if (R() < 0.25) { g.fillStyle = '#7d8a97'; g.fillRect(u * W - 2, H - h - 30, 4, 32); } }
    g.globalCompositeOperation = 'source-atop'; const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, 'rgba(150,176,206,.16)'); q.addColorStop(1, 'rgba(170,192,214,.42)'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  const t = texture(c); t.userData.night = texture(nc); return t;
}

// The old Adelaide board, with made-up players.
export function boardTexture() {
  const c = canvas(2048, 712), g = c.getContext('2d'), Y = '#f0b429', put = (t, x, y, s = 38, al = 'left', col = Y) => { g.fillStyle = col; g.font = `800 ${s}px "Arial Narrow",Arial,sans-serif`; g.textAlign = al; g.fillText(t, x, y); }, flap = (x, y, w, t) => { g.fillStyle = '#0c0e0f'; g.fillRect(x, y - 36, w, 44); if (t) put(t, x + w / 2, y, 36, 'center', '#f4f2e8'); };
  g.fillStyle = '#17191a'; g.fillRect(0, 0, 2048, 712); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},.04)`; g.fillRect(i * 34.2, 0, 32, 712); }
  g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 2; for (let y = 88; y < 700; y += 52) { g.beginPath(); g.moveTo(0, y); g.lineTo(2048, y); g.stroke(); }
  put('AUSTRALIA', 250, 56, 38, 'center', '#f4f2e8'); ['1ST INNINGS', '2ND INNINGS', '1ST INNINGS', '2ND INNINGS', 'WICKETS', '', 'SUNDRIES', 'TOTAL'].forEach((t, i) => { const y = 128 + i * 64; if (t) { put(t, 34, y, 42); flap(356, y, 110, i === 0 ? '312' : i === 4 ? '4' : i === 6 ? '11' : i === 7 ? '187' : ''); } });
  put('BOWLERS', 560, 56); put('W', 880, 56); put('RUNS', 960, 56); put('BATSMEN', 1160, 56); put('OUT', 1530, 56); put('RUNS', 1660, 56); put('FALL', 1890, 56);
  const bw = ['HARRIS', 'SINGH', 'COOPER', 'WALSH', 'MURRAY'], bt = ['TAYLOR', 'OBRIEN', 'KELLY', 'NGUYEN', 'PATEL', 'BAKER', 'WRIGHT', 'HUGHES', 'STONE', 'FLYNN', 'REID'];
  for (let i = 0; i < 11; i++) { const y = 126 + i * 52; if (i < 9) { put(String(i + 1), 510, y, 36); flap(560, y, 290, bw[i] || ''); flap(870, y, 60, bw[i] ? String(Math.floor(R() * 3)) : ''); flap(955, y, 110, bw[i] ? String(Math.floor(rnd(12, 70))) : ''); } flap(1160, y, 340, bt[i]); flap(1525, y, 90, i < 4 ? 'OUT' : ''); flap(1655, y, 120, i < 6 ? String(Math.floor(rnd(2, 88))) : ''); put(String(i + 1), 1850, y, 36); flap(1900, y, 120, i < 4 ? String(31 + i * 38) : ''); }
  put('UMPIRES', 560, 690, 38); return texture(c);
}

// ---------- the front wall, the boxes and the concourse behind the top seats ----------
// All drawn in metres, so nothing is stretched. They repeat round the ground.
const pick = a => a[Math.floor(R() * a.length)], cache = {}, once = (k, f) => cache[k] ??= f(), INK = ['#1b3f9e', '#b3202c', '#141414', '#0c6b3c'];
const metres = (W, H, w, h, draw) => { const c = canvas(W, H), g = c.getContext('2d'); g.scale(W / w, H / h); draw(g); const t = texture(c); t.wrapS = THREE.RepeatWrapping; return t; };
export const wallTexture = () => once('wall', () => metres(4096, 96, 110, 2.4, g => { // concrete, a rail along the top, and bedsheet banners
  const q = g.createLinearGradient(0, 0, 0, 2.4); q.addColorStop(0, '#8d9298'); q.addColorStop(0.5, '#73787f'); q.addColorStop(1, '#4b5057'); g.fillStyle = q; g.fillRect(0, 0, 110, 2.4);
  for (let x = 0; x < 110; x += 2.75) { g.fillStyle = 'rgba(20,24,30,.4)'; g.fillRect(x, 0, 0.06, 2.4); g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${rnd(0, 0.07)})`; g.fillRect(x, 0, 2.75, 2.4); }
  for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(40,36,30,.12)'; g.fillRect(R() * 110, 0.1, rnd(0.05, 0.2), rnd(0.4, 1.6)); }
  g.fillStyle = '#d9dde0'; g.fillRect(0, 0.02, 110, 0.07); g.fillRect(0, 0.2, 110, 0.03);
  const T = ['HIT IT HERE', 'HOWZAT!', 'GO BLUES', 'SIX PLEASE!', 'CATCH THIS', 'BAY 13', 'WE LOVE CRICKET', 'NOT OUT!', 'BOWL HIM A BOUNCER', 'HI MUM!', 'REDS ARMY', 'ONE MORE RUN', 'IS IT TEA YET?', 'SWING HARD'];
  T.forEach((t, i) => { const w = Math.min(6.2, 1.2 + t.length * 0.36), x = i * 7.8 + rnd(0.3, 7.6 - w), a = rnd(-0.015, 0.015), dark = R() < 0.3, ink = t === 'REDS ARMY' ? '#b3202c' : t === 'GO BLUES' ? '#1b3f9e' : INK[i % 4]; g.save(); g.translate(x + w / 2, 0.68); g.rotate(a);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-w / 2 + 0.05, -0.44, w, 0.98); g.fillStyle = dark ? ink : ['#f3f0e6', '#fbf6d8', '#ffffff'][i % 3]; g.beginPath(); g.moveTo(-w / 2, -0.48); g.quadraticCurveTo(0, -0.42, w / 2, -0.48); g.lineTo(w / 2, 0.46); g.quadraticCurveTo(0, 0.53, -w / 2, 0.46); g.fill();
    for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(-w / 2 + R() * w, -0.44, 0.12, 0.9); } g.fillStyle = dark ? '#fff' : ink; g.font = '900 0.66px "Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 0.03, w - 0.35); g.restore(); });
}));
const figure = (g, x, y, h, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y - h + 0.13, 0.12, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - 0.23, y - h + 0.28, 0.46, h * 0.42, 0.12); g.fill(); g.fillRect(x - 0.17, y - h * 0.5, 0.15, h * 0.5); g.fillRect(x + 0.02, y - h * 0.5, 0.15, h * 0.5); };
const DRESS = ['#23262e', '#3a2f2a', '#2c3b57', '#5a2630', '#4b4a45', '#1d3a30', '#6b5a43'];
export const boxTexture = () => once('box', () => metres(2048, 256, 61, 2.7, g => { // hospitality boxes: people at the glass, lamps and a table behind
  g.fillStyle = '#151a22'; g.fillRect(0, 0, 61, 2.7);
  for (let i = 0; i < 16; i++) { const w = 61 / 16, x = i * w, lit = R() < 0.72, q = g.createLinearGradient(0, 0.1, 0, 2.6); q.addColorStop(0, lit ? '#d9b983' : '#3a4a5e'); q.addColorStop(0.45, lit ? '#a37f4d' : '#28364a'); q.addColorStop(1, lit ? '#5a4227' : '#141d29'); g.save(); g.beginPath(); g.rect(x + 0.1, 0.12, w - 0.2, 2.46); g.clip(); g.fillStyle = q; g.fillRect(x, 0, w, 2.7);
    if (lit) { for (const e of [0.9, 2.8]) { const l = g.createRadialGradient(x + e, 0.22, 0.02, x + e, 0.22, 1); l.addColorStop(0, 'rgba(255,246,215,.95)'); l.addColorStop(0.2, 'rgba(255,232,180,.4)'); l.addColorStop(1, 'rgba(255,232,180,0)'); g.fillStyle = l; g.fillRect(x, 0, w, 1.6); } g.fillStyle = '#3c2c1c'; g.fillRect(x + rnd(0.4, 1.6), 1.9, 1.5, 0.1); }
    for (let k = 0, n = Math.floor(rnd(2, 6)); k < n; k++) figure(g, x + 0.4 + (k + R() * 0.7) * (w - 0.8) / n, 2.75, rnd(1.5, 1.85), pick(DRESS)); g.fillStyle = 'rgba(210,228,245,.13)'; for (const e of [0.4, 1.5]) { g.beginPath(); g.moveTo(x + e, 2.6); g.lineTo(x + e + 0.9, 0.1); g.lineTo(x + e + 1.3, 0.1); g.lineTo(x + e + 0.4, 2.6); g.fill(); } g.restore(); }
}));
export const concourseTexture = () => once('hall', () => metres(2048, 256, 61, 8, g => { // the wall behind the back row: ways out to the food, with signs over them
  const q = g.createLinearGradient(0, 0, 0, 8); q.addColorStop(0, '#20262f'); q.addColorStop(0.6, '#3a424d'); q.addColorStop(1, '#4b545f'); g.fillStyle = q; g.fillRect(0, 0, 61, 8); for (let x = 0; x < 61; x += 1.525) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, 0, 0.06, 8); } for (const y of [1.6, 3.2]) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, 61, 0.07); }
  const S = ['PIES', 'GATE 4', 'COLD DRINKS', 'ICE CREAM', 'GATE 7', 'HOT CHIPS', 'COFFEE', 'GATE 2'];
  S.forEach((t, i) => { const x = i * 7.625 + 1.6, w = 4.2, gate = t.startsWith('GATE'), l = g.createLinearGradient(0, 4.4, 0, 7.4); l.addColorStop(0, gate ? '#aab6bb' : '#c9a35f'); l.addColorStop(1, gate ? '#5d6b72' : '#6e4f2b'); g.fillStyle = l; g.fillRect(x, 4.4, w, 3.6); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, 4.4, w, 0.14); for (let k = 0; k < 6; k++) figure(g, x + 0.35 + R() * (w - 0.7), rnd(7.4, 7.9), rnd(1.55, 1.85), pick(DRESS)); g.fillStyle = gate ? '#0b4f30' : ['#7d1a22', '#1a2f6b', '#8a5c12'][i % 3]; g.fillRect(x + 0.3, 3.7, w - 0.6, 0.6); g.fillStyle = '#e8e6dc'; g.font = '800 0.46px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + w / 2, 4.02, w); });
}));
// Flags the crowd brings: only waved hard when something happens. spots: [x, y, z, angle round the ground].
export function crowdFlags(spots, time, excite, fans) { // fans: two colours, instead of the cricket ones
  const N = 7, p = [], a = [], c = [], ix = []; spots.forEach(([x, y, z, t], n) => {
    const kind = n % 5, phase = R() * 6.28, calm = R(), size = rnd(0.85, 1.35), b0 = p.length / 3; const v = (u, w) => { p.push(x, y, z); a.push(u * size, w, t, phase); c.push(kind, calm, Math.min(1, Math.max(0, u / 1.9))); };
    v(-0.03, 0); v(0.03, 0); v(-0.03, 2.35); v(0.03, 2.35); ix.push(b0, b0 + 1, b0 + 2, b0 + 1, b0 + 3, b0 + 2); const b = p.length / 3; for (let i = 0; i < N; i++) { v(0.03 + 1.87 * i / (N - 1), 1.15); v(0.03 + 1.87 * i / (N - 1), 2.35); if (i) { const k = b + (i - 1) * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('flag', new THREE.Float32BufferAttribute(a, 4)); g.setAttribute('kind', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: time, uE: excite, light: { value: 1 }, B: { value: fans ? new THREE.Color(fans[0]) : new THREE.Color().setRGB(0.015, 0.07, 0.42) }, G: { value: fans ? new THREE.Color(0xf4f2ea) : new THREE.Color().setRGB(0.85, 0.47, 0.02) }, Rd: { value: fans ? new THREE.Color(fans[1] ?? fans[0]) : new THREE.Color().setRGB(0.5, 0.012, 0.02) } },
    vertexShader: `attribute vec4 flag;attribute vec3 kind;uniform float uT,uE;varying vec3 k;varying float sh,hy;void main(){k=kind;hy=(flag.y-1.15)/1.2;float up=smoothstep(kind.y*1.1-.12,kind.y*1.1+.05,uE+.24),go=.5+uE*1.6,s=sin(uT*(1.5+go*2.2)+flag.w)*(.16+.3*uE);
      float u=flag.x,w=flag.y,ph=u*3.1-uT*(5.+go*3.)+flag.w,z=sin(ph)*.13*min(1.,u)*step(.04,u);sh=.86+.22*cos(ph)*min(1.,u);w=mix(-1.4,w,up)-u*u*.05*step(.04,u);vec2 q=vec2(u*cos(s)+w*sin(s),w*cos(s)-u*sin(s));
      vec3 t=vec3(-cos(flag.z),0.,sin(flag.z)),n=vec3(-sin(flag.z),0.,-cos(flag.z));gl_Position=projectionMatrix*modelViewMatrix*vec4(position+t*q.x+vec3(0.,q.y+.5,0.)+n*(z+.35),1.);}`,
    fragmentShader: `uniform float light;uniform vec3 B,G,Rd;varying vec3 k;varying float sh,hy;void main(){vec3 Wh=vec3(.8),c;float f=k.x,u=k.z;
      if(u<=.0)c=vec3(.5);else if(f<.5)c=mod(floor(u*5.),2.)<.5?B:G;else if(f<1.5)c=abs(hy-.5+(u-.5)*.5)<.13?Wh:Rd;else if(f<2.5)c=length(vec2(u-.5,(hy-.5)*.62))<.2?B:G;else if(f<3.5)c=abs(u-hy)<.13?B:G;else c=mod(floor(u*4.)+floor(hy*3.),2.)<.5?Wh:Rd;
      gl_FragColor=vec4(c*sh*light,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}

// Signs people hold up. Fours and sixes come out for a four or a six; the rest are up now and then, and all of them when something happens.
const SAY = [['4', '#1b3f9e', '#ffffff'], ['6', '#c21f2b', '#ffffff'], ['HOWZAT!', '#f7f3e4', '#b3202c'], ['HI MUM!', '#ffe45c', '#141414'], ['4', '#f2b51d', '#141414'], ['6', '#f7f3e4', '#c21f2b'], ['HIT IT HERE', '#f7f3e4', '#1b3f9e'], ['WE LOVE CRICKET', '#d9f0ff', '#1b3f9e'], ['4', '#0c6b3c', '#ffffff'], ['6', '#5b2a8a', '#ffe45c'], ['BOOM!', '#ff7a1a', '#ffffff'], ['BAT ALL DAY', '#f7f3e4', '#0c6b3c'], ['4', '#f7f3e4', '#1b3f9e'], ['6', '#ffe45c', '#141414'], ['MY BOSS THINKS IM SICK', '#f7f3e4', '#141414'], ['GO BLUES', '#1b3f9e', '#ffd02e']];
export function crowdSigns(spots, time, excite, call, say = SAY) {
  const c = canvas(1024, 768), g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  say.forEach(([t, bg, ink], i) => { const x = i % 4 * 256, y = Math.floor(i / 4) * 192; g.fillStyle = bg; g.fillRect(x, y, 256, 192); g.strokeStyle = ink; g.lineWidth = 8; g.strokeRect(x + 10, y + 10, 236, 172); g.fillStyle = ink; if (t.length === 1) { g.font = '900 178px Arial,sans-serif'; g.fillText(t, x + 128, y + 104); return; }
    const words = t.split(' '), lines = words.length > 2 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : words, S = lines.length > 1 ? 66 : 74; g.font = `900 ${S}px "Arial Narrow",Arial,sans-serif`; lines.forEach((l, k) => g.fillText(l, x + 128, y + 98 + (k - (lines.length - 1) / 2) * 74, 220)); });
  const map = spent(texture(c)), p = [], a = [], k = [], ix = []; spots.forEach(([x, y, z, t], n) => { const i = R() < 0.62 ? pick([0, 1, 4, 5, 8, 9, 12, 13]) : pick([2, 3, 6, 7, 10, 11, 14, 15]), num = say === SAY && i % 4 < 2 ? (i % 4 ? 6 : 4) : 0, b = p.length / 3, ph = R() * 6.28, calm = R(); for (const v of [0, 1]) for (const u of [0, 1]) { p.push(x, y, z); a.push(u - 0.5, v - 0.5, t, ph); k.push((i % 4 + 0.01 + u * 0.98) / 4, 1 - (Math.floor(i / 4) + 0.99 - v * 0.98) / 4, num, calm); } ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); });
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('card', new THREE.Float32BufferAttribute(a, 4)); q.setAttribute('kind', new THREE.Float32BufferAttribute(k, 4)); q.setIndex(ix);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: time, uE: excite, uCall: call, map: { value: map }, light: { value: 1 } },
    vertexShader: `attribute vec4 card;attribute vec4 kind;uniform float uT,uE,uCall;varying vec2 v;varying float sh;void main(){v=kind.xy;float e=smoothstep(kind.w*.5+.02,kind.w*.5+.14,uE),up=kind.z>.5?(abs(uCall-kind.z)<.5?e:0.):max(e,step(.62,fract(uT*(.013+.02*kind.w)+card.w)));
      float s=sin(uT*(1.2+uE*7.)+card.w)*(.06+.12*uE),y=mix(-.4,1.72+abs(sin(uT*4.6+card.w))*.42*uE,up);vec2 q=card.xy*vec2(1.34,1.)*step(.02,up);q=vec2(q.x*cos(s)+q.y*sin(s),q.y*cos(s)-q.x*sin(s));sh=.86+.2*card.y+.1*sin(s*3.);
      vec3 t=vec3(-cos(card.z),0.,sin(card.z)),n=vec3(-sin(card.z),0.,-cos(card.z));gl_Position=projectionMatrix*modelViewMatrix*vec4(position+t*q.x+vec3(0.,y+q.y,0.)+n*(.3-q.y*.18),1.);}`,
    fragmentShader: `uniform sampler2D map;uniform float light;varying vec2 v;varying float sh;void main(){gl_FragColor=vec4(texture2D(map,v).rgb*sh*light,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(q, m); o.frustumCulled = false; m.addEventListener('dispose', () => map.dispose()); return o;
}
