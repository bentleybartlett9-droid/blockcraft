// Paints the sky and ranges outside the shed. It is slow, so it is done once: node tools/bake.mjs saves it as yard_sky.webp, and yard.js uses that.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, st = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { let t = 0, a = 0.5; for (let o = 0; o < 4; o++) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v); t += a * ((hash(i, j) * (1 - U) + hash(i + 1, j) * U) * (1 - V) + (hash(i, j + 1) * (1 - U) + hash(i + 1, j + 1) * U) * V); x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; a *= 0.5; } return t / 0.9375; };
// The sky and the far ranges, worked out dot by dot on the part of a dome you can see through a door.
const WIDE = 172 * Math.PI / 180, UP = 62 * Math.PI / 180, DOWN = 4 * Math.PI / 180;
export function backdrop() {
  const ridge = [[0.105, 2.1, 3.3, [128, 150, 184]], [0.066, 3.4, 9.1, [138, 134, 144]], [0.036, 5.2, 17.7, [146, 126, 98]]]; // how high, how lumpy, where in the noise, colour
  return tex(1280, 512, (g, W, H) => { const im = g.createImageData(W, H), d = im.data;
    for (let i = 0; i < W; i++) { const a = (i / W - 0.5) * WIDE, tops = ridge.map(([h, f, o]) => h * (0.42 + 1.05 * noise(a * f + o, o * 1.7) + 0.16 * noise(a * f * 5 + o, 4)));
      for (let j = 0; j < H; j++) { const e = UP - j / H * (UP + DOWN), up = Math.max(0, Math.sin(e)); let c = lerp3([232, 224, 206], [168, 200, 228], st(0, 0.13, up)); c = lerp3(c, [92, 146, 206], st(0.08, 0.42, up)); c = lerp3(c, [54, 104, 176], st(0.38, 0.9, up));
        if (up > 0.015) { const k = 1.25 / (up + 0.16), x = Math.sin(a) * Math.cos(e) * k, z = Math.cos(a) * Math.cos(e) * k, n = noise(x * 1.3 + 5, z * 2.3 + 2) * 0.68 + noise(x * 5.1 + 1, z * 7.4 + 8) * 0.32, m = noise(x * 1.3 + 5.12, z * 2.3 + 2.1) * 0.68 + noise(x * 5.1 + 1.3, z * 7.4 + 8.2) * 0.32, cov = st(0.5, 0.68, n) * st(0.02, 0.16, up) * 0.92, lit = clamp(0.62 + (n - m) * 3.4, 0, 1); c = lerp3(c, lerp3([186, 192, 206], [255, 251, 243], lit), cov); }
        const glow = Math.exp(-(((a + 0.95) / 0.55) ** 2) - ((e - 0.12) / 0.3) ** 2); c = [c[0] + 34 * glow, c[1] + 22 * glow, c[2] - 6 * glow];
        for (let r = 0; r < 3; r++) if (e < tops[r]) { const [, , o, tint] = ridge[r], gully = noise(a * 46 + o + e * 30, e * 120 + o), slope = noise(a * 13 + o, e * 34 + o * 2), k = 0.8 + 0.3 * slope + 0.22 * (gully - 0.5), low = st(tops[r], 0, e); c = lerp3(tint.map(v => v * k), [206, 200, 188], 0.10 + low * (0.30 - r * 0.07)); }
        const q = (j * W + i) * 4; d[q] = clamp(c[0], 0, 255); d[q + 1] = clamp(c[1], 0, 255); d[q + 2] = clamp(c[2], 0, 255); d[q + 3] = 255; } } g.putImageData(im, 0, 0); });
}
