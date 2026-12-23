// Painted detail for the grounds: trees, roof panels and the people in the stands.
import * as THREE from 'three';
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
export function treeTextures() {
  if (atlas) return { atlas, line };
  const S = 512, c = canvas(S * 4, S * 2), g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.save(); g.translate(i % 4 * S, Math.floor(i / 4) * S); g.beginPath(); g.rect(2, 2, S - 4, S - 4); g.clip(); paintTree(g, S, i % 4 === 3 || i === 5); g.restore(); }
  atlas = texture(c);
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
