// Daft cartoons for the big screens. The pencils live here; each sport has its own clips.
export const TW = 640, TH = 256;
export const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), S = v => { v = cl(v); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k, sin = Math.sin, cos = Math.cos, PI = Math.PI, INK = '#1a1220';
export const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
export const blob = (g, c, x, y, rx, ry = rx, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), a, 0, 7); g.fill(); };
export const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
export const rect = (g, c, x, y, w, h, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
// eyes: 'ok' 'wide' 'dead' 'shut' 'mad' 'love', mouth: 'smile' 'yell' 'sad' 'flat' 'tongue' 'teeth'. look: where the pupils point, -1 to 1
export function face(g, x, y, s, eyes = 'ok', mouth = 'smile', look = 0, lookY = 0) {
  for (const d of [-1, 1]) {
    const ex = x + d * s * 0.46; if (eyes === 'dead') { line(g, INK, s * 0.14, [ex - s * 0.26, y - s * 0.26], [ex + s * 0.26, y + s * 0.26]); line(g, INK, s * 0.14, [ex + s * 0.26, y - s * 0.26], [ex - s * 0.26, y + s * 0.26]); continue; }
    if (eyes === 'shut') { g.strokeStyle = INK; g.lineWidth = s * 0.14; g.beginPath(); g.arc(ex, y, s * 0.28, PI * 1.1, PI * 1.9); g.stroke(); continue; }
    if (eyes === 'love') { g.save(); g.translate(ex, y); g.fillStyle = '#ff2f5e'; g.beginPath(); g.moveTo(0, s * 0.42); g.bezierCurveTo(-s * 0.8, -s * 0.2, -s * 0.3, -s * 0.65, 0, -s * 0.2); g.bezierCurveTo(s * 0.3, -s * 0.65, s * 0.8, -s * 0.2, 0, s * 0.42); g.fill(); g.restore(); continue; }
    const r = s * (eyes === 'wide' ? 0.6 : 0.46); blob(g, INK, ex, y, r + s * 0.07); blob(g, '#fff', ex, y, r); const p = eyes === 'wide' ? 0.13 : 0.21; blob(g, INK, ex + look * r * 0.5, y + lookY * r * 0.5, s * p); if (eyes === 'mad') line(g, INK, s * 0.16, [ex - d * s * 0.42, y - s * 0.38], [ex + d * s * 0.42, y - s * 0.68]);
  }
  const my = y + s * 1.15; if (mouth === 'yell') { blob(g, INK, x, my + s * 0.15, s * 0.42, s * 0.55); blob(g, '#ff5a6a', x, my + s * 0.42, s * 0.26, s * 0.22); } else if (mouth === 'teeth') { rect(g, INK, x - s * 0.62, my - s * 0.24, s * 1.24, s * 0.56, s * 0.2); for (let i = 0; i < 4; i++) rect(g, '#fff', x - s * 0.52 + i * s * 0.27, my - s * 0.16, s * 0.22, s * 0.4, s * 0.05); }
  else if (mouth === 'flat') line(g, INK, s * 0.14, [x - s * 0.35, my], [x + s * 0.35, my]); else { g.strokeStyle = INK; g.lineWidth = s * 0.14; g.lineCap = 'round'; g.beginPath(); if (mouth === 'sad') g.arc(x, my + s * 0.4, s * 0.42, PI * 1.2, PI * 1.8); else g.arc(x, my - s * 0.25, s * 0.48, PI * 0.15, PI * 0.85); g.stroke(); if (mouth === 'tongue') { blob(g, '#ff5a6a', x + s * 0.12, my + s * 0.42, s * 0.22, s * 0.4); } }
}
export const burst = (g, x, y, r, c, n = 12, spin = 0) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * PI / n + spin, q = i % 2 ? r * 0.55 : r; g.lineTo(x + cos(a) * q, y + sin(a) * q); } g.closePath(); g.fill(); };
export const rays = (g, a, b, spin, x = TW / 2, y = TH * 0.6) => { rect(g, a, 0, 0, TW, TH); g.fillStyle = b; for (let i = 0; i < 12; i++) { const q = i * PI / 6 + spin; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(q) * 700, y + sin(q) * 700); g.lineTo(x + cos(q + PI / 12) * 700, y + sin(q + PI / 12) * 700); g.fill(); } };
export const outback = (g, off = 0) => { const s = g.createLinearGradient(0, 0, 0, 180); s.addColorStop(0, '#2a8fd8'); s.addColorStop(1, '#ffd79a'); g.fillStyle = s; g.fillRect(0, 0, TW, TH); blob(g, '#ffe14d', 540, 44, 26); for (let i = 0; i < 4; i++) blob(g, '#b5603a', ((i * 230 - off * 0.2) % 920 + 920) % 920 - 100, 186, 140, 40); rect(g, '#c8743a', 0, 180, TW, 76); for (let i = 0; i < 9; i++) { const x = ((i * 95 - off) % 855 + 855) % 855 - 60; blob(g, '#7d8f3a', x, 200 + (i * 37 % 44), 20, 7); } };
export const puff = (g, x, y, r, c = '#fff', a = 0.8) => { g.globalAlpha = cl(a); for (let i = 0; i < 5; i++) blob(g, c, x + cos(i * 1.26) * r * 0.55, y + sin(i * 1.26) * r * 0.4, r * 0.6); g.globalAlpha = 1; };
// The big wobbly word at the end.
export function title(g, s, t, c = '#ffd35c', y = 84, size = 96) {
  if (t <= 0) return; g.font = `italic 900 ${size}px "Arial Black", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const w = [...s].map(q => g.measureText(q).width * 0.96), W = w.reduce((a, b) => a + b, 0), k = Math.min(1, 600 / W); let x = TW / 2 - W * k / 2;
  [...s].forEach((q, i) => { const u = cl((t - i * 0.05) * 5), z = u < 1 ? 0.3 + u * 1.0 - Math.max(0, u - 0.75) * 1.2 : 1; if (u > 0) { g.save(); g.translate(x + w[i] * k / 2, y + sin(t * 7 + i * 0.8) * 6); g.rotate(sin(t * 5 + i) * 0.06); g.scale(z * k, z * k); g.lineWidth = 20; g.strokeStyle = INK; g.strokeText(q, 0, 0); g.fillStyle = c; g.fillText(q, 0, 0); g.restore(); } x += w[i] * k; });
}
export const hop = (t, v, f) => Math.max(0, v * t - f * t * t); // up and down again
export const kangaroo = (g, x, y, s, o = {}) => { // facing right, with boxing gloves
  g.save(); g.translate(x, y - (o.up || 0)); g.scale(s, s); g.rotate(o.tilt || 0); const f = '#b9743e', d = '#8f5328', p = '#e8c199'; line(g, d, 13, [-26, -34], [-58, -18], [-88, -4 - (o.up ? 8 : 0)]); blob(g, d, -10, -26, 15, 24, 0.5); line(g, d, 10, [-14, -10], [14, -2]); blob(g, f, -8, -48, 26, 34, 0.35); blob(g, p, 6, -44, 14, 24, 0.3); blob(g, f, -2, -28, 17, 22, -0.4); line(g, f, 11, [0, -10], [28, -2]); line(g, f, 17, [6, -76], [18, -100]); blob(g, f, 26, -108, 19, 13, 0.15); blob(g, f, 12, -130, 6, 18, -0.15); blob(g, f, 22, -130, 6, 18, 0.2); blob(g, p, 22, -128, 3, 12, 0.2); blob(g, INK, 44, -107, 4, 3); blob(g, '#fff', 27, -114, 6.5); blob(g, INK, 29, -114, 3); line(g, INK, 2.5, [36, -99], [26, -98]); line(g, INK, 3, [20, -122], [34, -119]);
  for (const [a, y0] of [[o.hitA || 0, -70], [o.hitB || 0, -62]]) { const hx = 20 + a * 52, hy = y0 - 4; line(g, f, 9, [4, y0], [12 + a * 24, y0 + 8 - a * 8], [hx, hy]); blob(g, INK, hx + 5, hy, 13.5, 12); blob(g, '#e2262f', hx + 5, hy, 11.5, 10); blob(g, '#ff8a8a', hx + 2, hy - 4, 4, 2); } g.restore();
};
export const magpie = (g, x, y, s, flap, dive = 0) => { g.save(); g.translate(x, y); g.rotate(dive); g.scale(s, s); poly(g, '#15151c', [-20, -2], [-56, -8], [-54, 8]); blob(g, '#15151c', 0, 0, 26, 13); blob(g, '#fff', -8, -7, 13, 5); blob(g, '#15151c', 26, -6, 12, 10); blob(g, '#fff', 15, -8, 5, 7); poly(g, '#cfd6de', [36, -9], [58, -3], [35, -1]); blob(g, '#ff3b1f', 29, -9, 4); blob(g, INK, 30, -9, 1.8); line(g, '#15151c', 3, [22, -17], [34, -12]); const w = flap * 34; poly(g, '#15151c', [8, -4], [-14, -4], [-26, -6 - w]); poly(g, '#fff', [2, -4], [-12, -4], [-19, -5 - w * 0.6]); g.restore(); };
// clips: { name: { for: when it is shown, T: seconds, cues: [[when, noise]], draw(g, t, o) } }. The same clip never comes up twice in a row.
export class Toons {
  constructor(canvas, noise, clips) { this.clips = clips; this.by = {}; for (const k in clips) (this.by[clips[k].for] ??= []).push(k); this.c = canvas; canvas.width = TW; canvas.height = TH; this.g = canvas.getContext('2d'); this.noise = noise; this.id = null; this.last = {}; this.deck = {}; }
  pick(kind) { let d = this.deck[kind]; if (!d?.length) { d = this.deck[kind] = this.by[kind].slice(); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } if (d.length > 1 && d.at(-1) === this.last[kind]) d.unshift(d.pop()); } return this.last[kind] = d.pop(); }
  play(kind, o = {}, wait = 0) { if (!this.clips[kind] && !this.by[kind]) return; this.id = this.clips[kind] ? kind : this.pick(kind); this.t = -wait; this.o = o; this.cue = 0; this.due = 0; }
  stop() { this.id = null; }
  get left() { return this.id ? this.clips[this.id].T - this.t : 0; }
  get on() { return !!this.id && this.t >= 0; }
  tick(dt) { // true when there is a new picture to show
    if (!this.id) return false; const c = this.clips[this.id]; this.t += dt; if (this.t < 0) return false; if (this.t >= c.T) { this.stop(); return true; } while (this.cue < c.cues.length && c.cues[this.cue][0] <= this.t) this.noise?.(c.cues[this.cue++][1]); if ((this.due -= dt) > 0) return false; this.due = 0.048; this.paint(this.id, this.t, this.o); return true;
  }
  paint(id, t, o) { const g = this.g; g.save(); g.clearRect(0, 0, TW, TH); g.beginPath(); g.rect(0, 0, TW, TH); g.clip(); this.clips[id].draw(g, t, o); g.restore(); g.globalAlpha = 1; }
}
