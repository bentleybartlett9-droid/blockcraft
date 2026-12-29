// How Hartley's face, and the pattern on his hoodie, are painted. Done once, here, and saved: node tools/bake.mjs writes models/hartley_head and _logo.
const dice = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const paper = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); f(g, w, h); return c; };

export const TAN = [0.95, 0.89, 0.825]; // how much sun he has had
function face(map) {
  const R = dice(31); return paper(1024, 1024, (g, W) => {
    g.drawImage(map.image, 0, 0, W, W); const px = g.getImageData(0, 0, W, W).data, hair = i => { const y = (i / W | 0) / W; return y < 0.44 && px[i * 4] < 125 && px[i * 4] + px[i * 4 + 1] > 20; };
    { const d = g.getImageData(0, 0, W, W), q = d.data; for (let n = 0; n < W * W; n++) { const i = n * 4, y = (n / W | 0) / W, x = (n % W) / W; if (y > 0.76 || (y > 0.6 && x < 0.36 && q[i + 1] < q[i] * 0.55)) { const e = Math.hypot(x - 0.2628, y - 0.9307) * 1024; if (e < 19) { const l = (q[i] + q[i + 1] + q[i + 2]) / 3, k = Math.min(1, (19 - e) / 4) * (l > 190 ? 0 : 1); q[i] += (l * 1.05 - q[i]) * k; q[i + 1] += (l * 0.62 - q[i + 1]) * k; q[i + 2] += (l * 0.36 - q[i + 2]) * k; } continue; } // brown eyes
      if (hair(n)) continue; const l = q[i] * 0.4 + q[i + 1] * 0.4 + q[i + 2] * 0.2, L = Math.min(238, l * 0.97 + 4); q[i] = q[i] * 0.3 + L * 1.17 * 0.7; q[i + 1] = q[i + 1] * 0.3 + L * 0.94 * 0.7; q[i + 2] = q[i + 2] * 0.3 + L * 0.85 * 0.7; } g.putImageData(d, 0, 0); } // much fairer skin
    g.scale(W / 900, W / 900);
    const glow = (x, y, rx, ry, col, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(1, col.slice(0, 7) + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
    glow(450, 260, 320, 280, '#efd0c4', 0.4); glow(450, 180, 190, 60, '#f0cdbb', 0.4); // fair, young skin: fill in the lines of the man underneath
    for (const s of [-1, 1]) { glow(450 + s * 60, 330, 40, 44, '#ebc6b9', 0.5); glow(450 + s * 104, 318, 74, 60, '#dd8a82', 0.17); glow(450 + s * 60, 284, 34, 12, '#c58a80', 0.26); for (const [x, y] of [[70, 352], [96, 372], [60, 396]]) glow(450 + s * x, y, 44, 36, '#edcabd', 0.5); }
    for (let i = -5; i <= 5; i++) for (const h of [0, 1, 2]) glow(450 + i * 34, 452 + h * 32 - Math.abs(i) * 9, 50, 38, '#e6bfb0', 0.42); // no stubble
    glow(450, 302, 30, 46, '#dc8078', 0.26); glow(450, 326, 26, 16, '#d65f5a', 0.24); glow(450, 408, 60, 24, '#de8d80', 0.3); // a pink nose, and chin
    for (let i = 0; i < 230; i++) { const s = R() < 0.5 ? -1 : 1, x = 450 + s * R() * 140, y = 288 + R() * 66 + (R() - 0.5) * 30; g.globalAlpha = 0.1 + R() * 0.2; g.fillStyle = '#a5664c'; g.beginPath(); g.ellipse(x, y, 0.8 + R() * 1.1, 0.7 + R() * 0.9, 0, 0, 7); g.fill(); } // freckles
    // the brows that were there go, and his: low, straight, thin at the outside
    for (const s of [-1, 1]) for (let k = 0; k < 10; k++) for (const h of [-9, 0, 9]) glow(450 + s * (16 + k * 12), 226 + h - Math.sin(k / 9 * 2.6) * 6, 19, 11, '#e8c0b2', 0.6);
    const brow = (s, r) => [450 + s * (24 + r * 86), 232 - 6 * Math.sin(Math.min(1, r / 0.62) * Math.PI / 2) + 9 * Math.max(0, (r - 0.62) / 0.38) ** 1.5];
    for (const s of [-1, 1]) { g.filter = 'blur(2.4px)'; for (let k = 0; k <= 18; k++) { const [x, y] = brow(s, k / 18); glow(x, y, 9, 8.5 * Math.min(1, 0.7 + k / 14) * (1 - Math.max(0, k / 18 - 0.55) * 1.2), '#5c4436', 0.34); } g.filter = 'none';
      g.lineCap = 'round'; for (let i = 0; i < 260; i++) { const r = R(), [x, y] = brow(s, r), a = s > 0 ? -0.55 + r * 0.95 : Math.PI + 0.55 - r * 0.95; g.strokeStyle = ['#4a362b', '#5b4436', '#3c2b23'][R() * 3 | 0]; g.globalAlpha = 0.18 + R() * 0.2; g.lineWidth = 0.7 + R() * 0.5; const oy = (R() + R() - 1) * 6.5 * (1 - Math.max(0, r - 0.5)); g.beginPath(); g.moveTo(x, y + oy); g.lineTo(x + Math.cos(a) * 8, y + oy + Math.sin(a) * 8); g.stroke(); } }
    g.filter = 'blur(1.4px)'; for (const s of [-1, 1]) { g.strokeStyle = '#9a6354'; g.lineWidth = 2.2; g.globalAlpha = 0.42; g.beginPath(); g.ellipse(450 + s * 64, 254, 35, 15, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.strokeStyle = '#3c261f'; g.lineWidth = 2.2; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(450 + s * 64, 257, 31, 10, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); } g.filter = 'none'; g.globalAlpha = 1;
    { // the mouth: wide, a thin top lip and a fuller bottom one, closed, nearly a smile
      const q = g.createLinearGradient(0, 350, 0, 384); q.addColorStop(0, '#c98a80'); q.addColorStop(0.42, '#b76a66'); q.addColorStop(0.55, '#c97a76'); q.addColorStop(1, '#dba394'); g.globalAlpha = 0.72; g.fillStyle = q; g.beginPath(); g.moveTo(402, 361); g.bezierCurveTo(420, 357, 434, 351, 443, 352); g.quadraticCurveTo(450, 355, 457, 352); g.bezierCurveTo(466, 351, 480, 357, 498, 361); g.bezierCurveTo(484, 376, 466, 382, 450, 382); g.bezierCurveTo(434, 382, 416, 376, 402, 361); g.fill();
      g.globalAlpha = 0.8; g.strokeStyle = '#7a3f3c'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(400, 360); g.bezierCurveTo(422, 364, 438, 366, 450, 365); g.bezierCurveTo(462, 366, 478, 364, 500, 360); g.stroke(); g.globalAlpha = 1; }
    { const d = g.getImageData(0, 0, W, W), q = d.data; for (let n = 0; n < W * W; n++) { const y = (n / W | 0) / W, x = (n % W) / W, i = n * 4; if (hair(n) || y > 0.76 || (y > 0.6 && x < 0.36 && px[i + 1] < px[i] * 0.55)) continue; q[i] *= TAN[0]; q[i + 1] *= TAN[1]; q[i + 2] *= TAN[2]; } g.putImageData(d, 0, 0); } // a bit of sun
    { const d = g.getImageData(0, 0, W, W), q = d.data; for (let n = 0; n < W * W; n++) { const x = (n % W) / W, y = (n / W | 0) / W, i = n * 4; if (!hair(n) || (y > 0.2 && Math.abs(x - 0.5) < 0.142)) continue; q[i] = q[i] * 0.3 + 14; q[i + 1] = q[i + 1] * 0.27 + 9; q[i + 2] = q[i + 2] * 0.26 + 7; } g.putImageData(d, 0, 0); } // the scalp under his hair
  });
}
// Spiky branches across the chest, white over black. A pattern of our own: no words, and nobody's badge.
const logo = () => paper(512, 256, (g, W, H) => {
  const R = dice(17); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  const thorn = (x, y, a, l, w, col, deep) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l, px = -Math.sin(a) * w, py = Math.cos(a) * w; g.fillStyle = col; g.beginPath(); g.moveTo(x - px, y - py); g.quadraticCurveTo((x + x2) / 2 + px * 2, (y + y2) / 2 + py * 2, x2, y2); g.quadraticCurveTo((x + x2) / 2 - px, (y + y2) / 2 - py, x + px, y + py); g.fill(); if (deep) for (let i = 0; i < 2 + R() * 2; i++) { const t = 0.2 + R() * 0.55; thorn(x + (x2 - x) * t, y + (y2 - y) * t, a + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.7), l * (0.3 + R() * 0.3), w * 0.6, col, deep - 1); } };
  // red: the pale stitching. green: the dark stitching under it
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const x = W / 2 + s * (10 + i * 25), y = 118 - i * 3.2; thorn(x, y + 34, -Math.PI / 2 + s * (0.1 + i * 0.05), 66 + R() * 30 + i * 2, 4.4, '#f00', 1); thorn(x + s * 6, y, Math.PI / 2 - s * (0.12 + R() * 0.2), 64 + R() * 24, 4, '#f00', 1); thorn(x - s * 12, y + 14 + R() * 16, s > 0 ? -0.2 - R() * 0.3 : Math.PI + 0.2 + R() * 0.3, 34, 2, '#f00', 0); }
    for (let i = 0; i < 4; i++) thorn(W / 2 + s * 205, 100 + i * 14, s > 0 ? -0.95 + i * 0.35 : Math.PI + 0.95 - i * 0.35, 50 + R() * 16, 4.4, '#f00', 1);
    for (let i = 0; i < 7; i++) thorn(W / 2 + s * 4, 222 - i * 3, s > 0 ? -0.12 - i * 0.13 : Math.PI + 0.12 + i * 0.13, 120 + R() * 90, 3.4, '#0a0', 1); }
});
export const bake = t => ({ head: face(t.head), logo: logo() });
