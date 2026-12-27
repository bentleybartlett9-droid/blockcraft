// The grounds. Our own simplified models, built around what makes each one recognisable.
// Angles are in degrees round the oval: 0 is behind the batter, 180 is behind the bowler, 270 is on the batter's left.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FIELD } from './physics.js';
import { COUNTRY } from './country.js';
import { treeTextures, foliage, roofTexture, cityTexture, boardTexture, wallTexture, boxTexture, concourseTexture, crowdFlags } from './scenery.js';

const RAD = Math.PI / 180, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const low = (rows = 14, r0 = 71.6, y0 = 2.35, dy = 0.54) => ({ r0, y0, rows, dy });
export const SUN = new THREE.Vector3(20, 30, 12); // towards the day sun
export const GROUNDS = {
  mcg: { name: 'MCG', city: 'Melbourne', crowd: 0.86, shade: 1, mow: [0.25, 1], brand: ['#0b3f9c', '#0a1c4a', '#ffffff'], pole: 0xe8ebee, seats: [0x8ea6b4, 0x7f9aab, 0x9db2bd], lights: [[35, 62], [90, 62], [145, 62], [215, 62], [270, 62], [325, 62]], screens: [[180, 85, 27, 26, 10], [0, 85, 27, 26, 10]],
    stands: [{ from: 95, to: 265, tiers: [low(17, 71.6, 2.2, 0.5), low(8, 88.5, 14.2, 0.62), low(15, 93, 22, 0.78)], roof: { r0: 84, y0: 41, r1: 113, y1: 39.5, color: 0x8b96a0, under: 0x66717c, edge: 0x2e3740, glassy: true, mast: 8, mastAt: 9, gap: 2.6 }, wall: 0x77818b },
      { from: 265, to: 455, tiers: [low(17, 71.6, 2.2, 0.5), low(6, 88.5, 13.6, 0.6), low(8, 91, 19.6, 0.66), low(13, 94.5, 26.4, 0.8)], roof: { r0: 86, y0: 44, r1: 113, y1: 42.5, color: 0x97a2ac, under: 0x74808b, edge: 0x36404a, glassy: true, mast: 8, mastAt: 9, gap: 2.2 }, wall: 0x8896a2 }] },
  scg: { name: 'SCG', crowd: 0.86, shade: 0, mow: [0.7, 0.7], brand: ['#b01e3c', '#7d1029', '#ffffff'], pole: 0x6d757b, city: 'Sydney', skyline: [198, 268], seats: [0x2b6b4d, 0x337a58, 0x245c42], lights: [[28, 52], [82, 52], [140, 52], [200, 52], [262, 52], [322, 52]], screens: [[168, 89, 24, 20, 8], [12, 89, 24, 20, 8]],
    stands: [{ from: 60, to: 203, tiers: [low(15), low(7, 86, 12.2, 0.62), low(11, 90.5, 19, 0.74)], roof: { r0: 80, y0: 35.5, r1: 104, y1: 29.5, color: 0xf6f7f5, sail: 15 }, wall: 0xb8bfc2 },
      { from: 262, to: 318, tiers: [low(15), low(11, 85, 13.2, 0.7)], roof: { r0: 81, y0: 26.5, r1: 100, y1: 25, color: 0xe9ece9 }, wall: 0xb8bfc2 },
      { from: 318, to: 420, tiers: [low(15), low(12, 86, 14, 0.7)], roof: { r0: 80, y0: 31, r1: 101, y1: 27, color: 0xf6f7f5, sail: 17 }, wall: 0xb8bfc2 }],
    pavilions: [{ at: 219, w: 42, clock: true }, { at: 248, w: 29 }], trees: [[204, 262, 122, 14, 1.3]] },
  adelaide: { name: 'Adelaide Oval', city: 'Adelaide', crowd: 0.86, shade: 0, mow: [1, 0], brand: ['#16264f', '#a81e2d', '#ffffff'], pole: 0xe9ebec, seats: [0x5c8393, 0x6b91a0, 0x4f7484], lights: [[52, 55], [128, 55], [232, 55], [308, 55]], screens: [[211, 97, 16.5, 13, 8], [0, 90, 28, 22, 9]],
    stands: [{ from: 40, to: 126, tiers: [low(16), low(7, 87.5, 12.6, 0.62), low(14, 91, 19, 0.78)], roof: { r0: 79, y0: 38, r1: 109, y1: 29, color: 0xfafaf7, shell: 4 }, wall: 0xc9b99c },
      { from: 234, to: 322, tiers: [low(16), low(7, 87.5, 12.6, 0.62), low(14, 91, 19, 0.78)], roof: { r0: 79, y0: 38, r1: 109, y1: 29, color: 0xfafaf7, shell: 4 }, wall: 0xc9b99c },
      { from: 326, to: 396, tiers: [low(16), low(16, 87.5, 13.2, 0.72)], roof: { r0: 80, y0: 32.5, r1: 104, y1: 27.5, color: 0xfafaf7, shell: 3 }, wall: 0xc9b99c }],
    hill: [138, 226], board: 197, cathedral: 172, trees: [[139, 163, 101, 9, 1.55], [204, 225, 101, 8, 1.55], [130, 230, 135, 26, 1.1]] },
  gabba: { name: 'The Gabba', city: 'Brisbane', crowd: 0.68, shade: 1, mow: [0.8, 0.8], brand: ['#0f3a78', '#c8202f', '#ffffff'], pole: 0xeef0f1, towers: [[199, 132, 36, 74], [153, 150, 26, 78], [292, 132, 44, 70], [68, 140, 30, 74]], seats: [0x7a1f3d, 0xe3b52f, 0x2c7fb8, 0x1d9a8a, 0xf0ede2, 0x26365f], confetti: true, lights: [[25, 66], [90, 66], [155, 66], [205, 66], [270, 66], [335, 66]], screens: [[166, 88, 27, 17, 7.5], [346, 88, 27, 17, 7.5]],
    stands: [{ from: 0, to: 360, tiers: [low(19, 71.6, 2.1, 0.46), low(12, 88.5, 16.2, 0.7)], roof: { r0: 80, y0: 30.5, r1: 105, y1: 27.5, color: 0xf2f0e8, under: 0xe6e0d0, edge: 0xf6f6f2, mast: 2.4, mastAt: 3, mastAll: true, ribs: 0xd5d8da, gap: 1.2 }, wall: 0x9aa3aa }] },
  arena: { name: 'Grand Arena', city: 'Anywhere', crowd: 0.9, shade: 1, seats: [0x24478f], lights: [[43, 52], [137, 52], [223, 52], [318, 52]], screens: [[180, 81, 19.5, 24, 9.84]],
    stands: [{ from: 0, to: 360, tiers: [low(14), low(13, 85.6, 14.9, 0.667)], roof: { r0: 79.6, y0: 35, r1: 104, y1: 29, color: 0xe6eaf0 }, wall: 0x8a8f97 }] },
  village: { name: 'Village Green', city: 'The country', crowd: 0.6, shade: 0, seats: [0x7a5a3a], lights: [], screens: [], fence: true, stands: [], pavilions: [{ at: 232, w: 24, clock: true, small: true }], trees: [[0, 360, 92, 60, 1.05], [0, 360, 108, 60, 1.35], [0, 360, 128, 60, 1.6]], church: 158, board: 204 },
  orroroo: { name: 'Orroroo Oval', city: 'Orroroo, South Australia', crowd: 0.55, shade: 0, mow: [0.12, 0], dry: 0.5, clear: 0.12, seats: [0x5b4a3c], lights: [[208.7, 15, 71], [195, 15, 71], [240, 15, 71], [150, 15, 71], [330, 15, 71], [60, 15, 71]], pole: 0x4a4038, screens: [], fence: 'rail', stands: [], board: 252.5, club: 'ORROROO CRICKET CLUB' },
  brokenhill: { name: 'Memorial Oval', city: 'Broken Hill, New South Wales', crowd: 0.55, shade: 0, mow: [0.15, 0], dry: 0.85, clear: 0.17, seats: [0x6d7f8c], lights: [[196, 24, 82], [232, 24, 82], [150, 24, 82], [108, 24, 82], [270, 24, 82], [312, 24, 82], [60, 24, 82], [10, 24, 82]], pole: 0xb9bdbd, screens: [], fence: 'rail', stands: [], board: 247, club: 'MEMORIAL OVAL' },
};

export function buildGround(id, { tex, people, ads, screenTex, time, excite, renderer }) {
  const G = GROUNDS[id], group = new THREE.Group(); group.position.z = FIELD.cz; const own = [];
  const keep = x => (own.push(x), x), col = new THREE.Color(), pos = [], cols = [], idx = [];
  const add = (geo, color, k = 1, shade, mid) => { // merge a geometry as vertex colours, with simple light from above and the sun side
    const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal; if (mid) for (let i = 0; i < p.count; i++) { const x = p.getX(i) - mid[0], y = p.getY(i) - mid[1], z = p.getZ(i) - mid[2], l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); } const b = pos.length / 3; col.set(color);
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); const l = k * (0.68 + 0.27 * n.getY(i) + 0.14 * n.getX(i)) * (shade ? shade(p.getX(i), p.getY(i), p.getZ(i)) : 1); cols.push(col.r * l, col.g * l, col.b * l); idx.push(b + i); }
  };
  // How far inside (+) or outside (-) the sunlight a point is, in metres: follow the ray up to each roof's front edge.
  const sunAt = (x, y, z) => { let d = 9; for (const s of G.stands) { const t = (s.roof.y0 - y) / SUN.y; if (t <= 0) continue; const X = x + SUN.x * t, Z = z + SUN.z * t, R = Math.hypot(X, Z), a = ((Math.atan2(X, Z) / RAD - s.from) % 360 + 360) % 360, w = s.to - s.from; d = Math.min(d, -Math.min(R - s.roof.r0, w >= 360 ? 99 : (a < w ? Math.min(a, w - a) : -Math.min(a - w, 360 - a)) * RAD * R)); } return Math.max(-9, d); };
  const sunlit = p => { const o = new Float32Array(p.length / 3); for (let i = 0; i < o.length; i++) o[i] = sunAt(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); return new THREE.BufferAttribute(o, 1); }, uSun = { value: 1 };
  const LIGHT = 'mix(vec3(1.),mix(vec3(.40,.46,.56),vec3(1.38,1.31,1.17),smoothstep(-.5,.5,vSun)),uSun)';
  const strip = (profile, a0, a1, color) => { // [radius, height, brightness] points swept round the oval
    const n = Math.max(1, Math.ceil((a1 - a0) / 4)); col.set(color); const c = col.clone();
    for (let j = 1; j < profile.length; j++) { const b = pos.length / 3; for (const q of [profile[j - 1], profile[j]]) for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * RAD, k = q[2] ?? 1; pos.push(Math.sin(a) * q[0], q[1], Math.cos(a) * q[0]); cols.push(c.r * k, c.g * k, c.b * k); } for (let i = 0; i < n; i++) idx.push(b + i, b + n + 1 + i, b + i + 1, b + n + 1 + i, b + n + 2 + i, b + i + 1); }
  };
  const cap = (pts, a, color, k) => { const s = Math.sin(a * RAD), c = Math.cos(a * RAD), sh = new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])))), p = sh.attributes.position, b = pos.length / 3; col.set(color); for (let i = 0; i < p.count; i++) { pos.push(s * p.getX(i), p.getY(i), c * p.getX(i)); cols.push(col.r * k, col.g * k, col.b * k); } for (const i of sh.index.array) idx.push(b + i); };
  const at = (geo, a, r, y = 0) => geo.applyMatrix4(new THREE.Matrix4().makeRotationY(a * RAD + Math.PI).setPosition(Math.sin(a * RAD) * r, y, Math.cos(a * RAD) * r));
  const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

  // ---- spectators: one ribbon per row ----
  const rp = [], ru = [], rr = [], rs = [], ri = [], rd = []; let rowN = 0; const seatCol = G.seats.map(c => new THREE.Color(c));
  const row = (points, dark, shade) => { // points: [x, y, z, angle, metres along]
    const b = rp.length / 3, o = Math.floor(Math.random() * 32) / 32, s = seatCol[rowN % seatCol.length]; rowN++;
    points.forEach(([x, y, z, a, m], i) => { for (const v of [0, 1]) { rp.push(x, y + v * 1.5, z); rd.push(shade); ru.push(m / 0.62 / 32 + o, v); rr.push(rowN, a, dark); rs.push(s.r, s.g, s.b); } if (i) { const k = b + (i - 1) * 2; ri.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
  };
  const arcRow = (R, y, a0, a1, dark) => { const n = Math.max(2, Math.ceil((a1 - a0) / 3.8)), p = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * RAD; p.push([Math.sin(a) * R, y, Math.cos(a) * R, a, a * R]); } row(p, dark); };

  // A sheet of roof: P(u, v) gives [angle, radius, height], with u along the stand and v from the front edge back.
  const sheets = {}, sheet = (style, P, nu, nv, bays, under, color, k = 1) => {
    const q = sheets[style] ??= { p: [], t: [], c: [], i: [] }, b = q.p.length / 3; col.set(color);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, w = j / nv, [a, R, y] = P(u, w); q.p.push(Math.sin(a * RAD) * R, y, Math.cos(a * RAD) * R); q.t.push(u * bays, (under ? 0 : 0.5) + 0.004 + w * 0.492); q.c.push(col.r * k, col.g * k, col.b * k); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const e = b + j * (nu + 1) + i; q.i.push(e, e + 1, e + nu + 1, e + 1, e + nu + 2, e + nu + 1); }
  };
  const steel = [], lit = [], spots = [];
  for (const s of G.stands) {
    const { from, to, tiers, roof, wall } = s, full = to - from >= 360, prof = [[70.6, 0]]; strip([[70.6, 0, 0.5], [70.6, tiers[0].y0, 0.95], [71, tiers[0].y0, 1], [71, tiers[0].y0 - 0.4, 0.5]], from, to, wall);
    const span = (to - from) * RAD, mk = (R, h, map, rep, y, tall = 1, shade = false) => { const c = keep(map.clone()); c.repeat.set(-rep * (to - from) / 360, tall); c.needsUpdate = true; const m = new THREE.Mesh(keep(new THREE.CylinderGeometry(R, R, h, Math.ceil((to - from) / 4), 1, true, from * RAD, span)), keep(new THREE.MeshBasicMaterial({ map: c, side: THREE.BackSide }))); m.position.y = y; m.userData.themed = shade; group.add(m); };
    mk(70.55, tiers[0].y0, wallTexture(), 4, tiers[0].y0 / 2, 1, true);
    tiers.forEach((t, ti) => {
      const top = 0.98 - ti * 0.1, end = top - 0.48, o = []; if (ti) prof.push([t.r0 - 1.2, t.y0 - 2.6]); prof.push([t.r0 - 0.6, t.y0]);
      for (let i = 0; i < t.rows; i++) { const k = top + (end - top) * i / t.rows, x = t.r0 + i * 1.08 - 0.45, y = t.y0 + i * t.dy - 0.28; o.push([x, y - t.dy, k * 0.5], [x, y, k * 0.62], [x, y, k], [x + 1.08, y, k * 0.8]); arcRow(t.r0 + i * 1.08, t.y0 + i * t.dy, from + (full ? 0 : 0.6), to - (full ? 0 : 0.6), k * 0.98); }
      strip(o, from, to, 0x8a8f97); const r1 = t.r0 + t.rows * 1.08, y1 = t.y0 + t.rows * t.dy, nx = tiers[ti + 1]; prof.push([r1, y1]);
      if (nx) { // boxes and the front of the deck above
        strip([[r1, y1 - 0.6, 0.35], [r1, nx.y0 - 2.4, 0.2], [nx.r0 - 1.3, nx.y0 - 2.4, 0.32], [nx.r0 - 1.3, nx.y0 - 2, 0.9]], from, to, wall); strip([[nx.r0 - 1.3, nx.y0 - 0.65, 0.9], [nx.r0 - 1.3, nx.y0, 1.05], [nx.r0 - 1, nx.y0, 1.05]], from, to, wall);
        const gap = Math.max(1, nx.y0 - 2.4 - y1 + 0.5);
        mk(r1 - 0.1, gap, boxTexture(), 9, y1 - 0.55 + gap / 2); mk(nx.r0 - 1.36, 1.35, ads, 9, nx.y0 - 1.32);
      } else { const yr = roof.y0 + (roof.y1 - roof.y0) * Math.min(1, Math.max(0, (r1 - roof.r0) / (roof.r1 - roof.r0))); const h = yr - 0.6 - (roof.gap || 0); strip([[r1, y1 - 0.5, 0.42], [r1, h, 0.24]], from, to, wall); prof.push([r1, h]); const tall = h - y1 + 0.5; if (tall > 4.4) mk(r1 - 0.06, tall, concourseTexture(), 9, y1 - 0.5 + tall / 2, tall / 8, true); }
    });
    tiers.forEach(t => { for (let k = 0, n = Math.round((to - from) / 360 * (t.rows > 10 ? 26 : 9)); k < n; k++) { const i = Math.floor(rnd(1, t.rows - 1)), a = rnd(from + 1.5, to - 1.5) * RAD, q = t.r0 + i * 1.08; if (Math.abs(Math.sin(a)) > 0.13) spots.push([Math.sin(a) * q, t.y0 + i * t.dy, Math.cos(a) * q, a]); } });
    const back = tiers.at(-1).r0 + tiers.at(-1).rows * 1.08 + 1; prof.push([back, 0]); if (!full) for (const a of [from, to]) cap(prof, a, wall, 0.62);
    // ---- roofs ----
    const { r0, y0, r1, y1, color } = roof, slope = (y1 - y0) / (r1 - r0), roofY = r => y0 + (r - r0) * slope;
    if (roof.sail || roof.shell) { // SCG peaked sails; Adelaide's curved white shells
      const n = roof.sail || roof.shell, w = (to - from) / n, U = 10, Vn = 7;
      for (let i = 0; i < n; i++) for (const under of [0, 1]) sheet(roof.sail ? 'sail' : 'shell', (u, pv) => { const pu = u * 2 - 1, lift = roof.sail ? Math.cos(pu * Math.PI / 2) * 2.1 * (1 - pv * 0.55) : (1 - pu * pu) * 1.8 + Math.sin(pv * Math.PI) * 5.2 - (1 - pv) * (pu * pu) * 1.5, R = r0 + (r1 - r0) * pv - (roof.sail ? Math.cos(pu * Math.PI / 2) * 1.7 * (1 - pv) : (1 - pu * pu) * 2.5 * (1 - pv)); return [from + w * (i + 0.5 + pu * 0.492), R, y0 + (y1 - y0) * pv + lift - under * 0.35]; }, U, Vn, roof.sail ? 1 : 4, under, color);
    } else {
      const bays = Math.round((to - from) / 6.5), nu = Math.ceil((to - from) / 3.25), style = roof.glassy ? 'glass' : 'metal';
      strip([[r0 + 1, y0 - 0.4, 0.8], [r0, y0 - 0.5, 1.1], [r0, y0 + 0.5, 1.2], [r0 + 1, y0 + 0.5, 1.1]], from, to, roof.edge ?? color);
      sheet(style, (u, v) => [from + (to - from) * u, r0 + 1 + (r1 - r0 - 1) * v, y0 - 0.4 + (y1 - y0 - 0.1) * v], nu, 1, bays, 1, roof.under ?? color); sheet(style, (u, v) => [from + (to - from) * u, r0 + 1 + (r1 - r0 - 1) * v, y0 + 0.5 + (y1 - y0 - 0.1) * v], nu, 1, bays, 0, color);
    }
    const n = Math.round((to - from) / 6.5); for (let i = 0; i <= n - (full ? 1 : 0); i++) { const a = from + (to - from) * i / n, L = r1 - r0, bar = (za, ya, zb, yb, t) => { const g = new THREE.BoxGeometry(t, t, Math.hypot(zb - za, yb - ya)); g.rotateX(-Math.atan2(yb - ya, zb - za)); g.translate(0, (ya + yb) / 2, (za + zb) / 2); g.rotateY(a * RAD); steel.push(g); };
      { // a lattice truss, shallow at the front and deep at the back
        const N = 6, up = k => [r0 + 0.8 + (L - 1.2) * k, y0 - 0.65 + (y1 - y0) * k], dn = k => { const [z, y] = up(k); return [z, y - 0.5 - k * 1.7]; }; bar(...up(0), ...up(1), 0.24); bar(...dn(0), ...dn(1), 0.2);
        for (let q = 0; q < N; q++) { bar(...dn(q / N), ...up((q + 0.5) / N), 0.12); bar(...up((q + 0.5) / N), ...dn((q + 1) / N), 0.12); } }
      if (i % 2 === 0) { const x = tiers.at(-1).r0 + tiers.at(-1).rows * 1.08 - 0.4, h = roofY(x) - 12, c = new THREE.CylinderGeometry(0.26, 0.32, h, 8); c.translate(0, 12 + h / 2 - 0.6, x); c.rotateY(a * RAD); steel.push(c); }
      if (roof.mast && (roof.mastAll || i % 2 === 0)) { const R = roof.mastAt ? r0 + roof.mastAt : r1 - 7, yb = roofY(R); bar(R, yb, R, yb + roof.mast, roof.mastAt ? 0.3 : 0.4); bar(r0 + 0.6, y0 + 0.4, R, yb + roof.mast - 0.4, 0.09); bar(R, yb + roof.mast - 0.4, r1 - 1, y1 + 0.4, 0.09); }
      if (!roof.sail && !roof.shell) { const l = new THREE.BoxGeometry(2.4, 0.12, 0.35); l.translate(0, y0 - 0.65, r0 + 0.7); l.rotateY(a * RAD); lit.push(l); } }
  }

  // ---- heritage pavilions: cream verandahs, iron lace, green roofs ----
  const flag = (put, x, y, z, h, c = 0x23408c) => { put(new THREE.CylinderGeometry(0.05, 0.07, h, 5).translate(x, y + h / 2, z), 0xf2f2f2); put(box(1.9, 1, 0.05, x + 0.98, y + h - 0.6, z), c); put(box(0.7, 0.45, 0.07, x + 0.4, y + h - 0.35, z), 0xb8323c); };
  for (const p of G.pavilions || []) if (!p.small) {
    const a = p.at, W = p.w, D = 13, R = 72 + D / 2, sage = 0x84a37c, dark = 0x4c6b4e, cream = 0xeee3c4, put = (g, c, k) => add(at(g, a, R), c, k), M = new THREE.Matrix4().makeRotationY(a * RAD + Math.PI).setPosition(Math.sin(a * RAD) * R, 0, Math.cos(a * RAD) * R);
    const seats = (y, z, n, k, w = W - 1) => { for (let r = 0; r < n; r++) row([-w / 2, 0, w / 2].map(x => { const v = new THREE.Vector3(x, y + r * 0.46, z - r * 1.02).applyMatrix4(M); return [v.x, v.y, v.z, a * RAD + x * 1e-4, x + W]; }), k * (1 - r * 0.07)); };
    // a hipped roof with a flared eave: w by d at the eaves, ridge length l
    const hip = (w, d, h, l, x, y, z, c) => { const v = [], ring = (a, b, t) => [[-a, t, b], [a, t, b], [a, t, -b], [-a, t, -b]], L = [ring(w / 2, d / 2, 0), ring(w / 2 - d * 0.14, d * 0.36, h * 0.24), ring(l / 2, 0.12, h)]; for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) { const [A, B, C, E] = [L[i][k], L[i][(k + 1) % 4], L[i + 1][(k + 1) % 4], L[i + 1][k]]; v.push(...A, ...B, ...C, ...A, ...C, ...E); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); put(g.translate(x, y, z), c, 0.92); put(box(l + 0.4, 0.22, 0.4, x, y + h, z), dark); put(box(w, 0.32, 0.12, x, y - 0.1, z + d / 2 - 0.05), cream); for (let q = -w / 2 + 1.2; q < w / 2 - 1; q += 1.3) { const t = Math.min(1, (w / 2 - Math.abs(q)) / (d * 0.5)); const s = box(0.07, 0.07, d * 0.36 * t, 0, 0, 0); s.rotateX(Math.atan2(h * 0.76, d * 0.35)); put(s.translate(x + q, y + h * (0.24 + 0.36 * t) + 0.03, z + d * (0.36 - 0.17 * t)), dark, 1.15); } };
    const lace = (y, z, w = W) => { put(box(w, 0.1, 0.12, 0, y + 1, z), cream); put(box(w, 0.1, 0.12, 0, y + 0.1, z), cream); put(box(w, 0.8, 0.04, 0, y + 0.55, z), cream, 0.62); for (let x = -w / 2 + 0.2; x < w / 2; x += 0.62) put(box(0.12, 0.8, 0.07, x, y + 0.55, z + 0.02), cream); };
    const posts = (y, h, z) => { const n = Math.round(W / 4.2); for (let i = 0; i <= n; i++) { const x = -W / 2 + W * i / n; put(box(0.2, h, 0.2, x, y + h / 2, z), cream); if (i < n) { put(box(W / n, 0.22, 0.1, x + W / n / 2, y + h - 0.35, z), cream); for (const e of [0.35, W / n - 0.35]) put(box(0.7, 0.4, 0.06, x + e, y + h - 0.65, z), cream, 0.85); } } };
    put(box(W + 1, 1.5, D, 0, 0.75, 0), 0x9a4f3c, 0.9); put(box(W, 4, 0.3, 0, 3.6, -D / 2 + 2), 0x6e4a34, 0.42); seats(1.7, D / 2 - 0.8, 6, 0.62); posts(1.5, 4.2, D / 2 - 5.2);
    put(box(W + 0.6, 0.4, D - 3, 0, 5.9, -1.5), dark, 0.7); { const s = box(W + 1.2, 0.14, 2.6, 0, 0, 0); s.rotateX(0.32); put(s.translate(0, 5.75, D / 2 - 1.5), sage, 1.05); }
    lace(6.2, D / 2 - 2.6); posts(6.1, 4.7, D / 2 - 2.8); put(box(W, 4.6, 0.3, 0, 8.4, -D / 2 + 1.5), 0x8d6c48, 0.5); for (let x = -W / 2 + 3; x < W / 2 - 2; x += 5.2) put(box(1.9, 2.6, 0.1, x, 9, -D / 2 + 1.8), 0xffdf9a, 0.95); seats(6.3, D / 2 - 3.4, 5, 0.6);
    hip(W + 2, D + 1, 4.2, W - 9, 0, 10.9, -1, sage); const mid = p.clock ? W * 0.4 : W * 0.3; hip(mid, D + 1.6, 5, mid - 9, 0, 11.4, -0.7, sage);
    for (const [r, c, z, k] of [[1, cream, 0, 1.05], [0.88, 0x7c5a44, 0.06, 1], [0.8, 0xf1dfa8, 0.12, 1], [0.3, 0x2f5f9a, 0.18, 1]]) put(new THREE.CircleGeometry(3.9 * r, 24, 0, Math.PI).scale(1, 0.46, 1).translate(0, 11.5 + (1 - r) * 0.25, D / 2 + 0.2 + z), c, k);
    const vent = (x, y) => { put(box(1.9, 1.5, 1.9, x, y + 0.75, -1), sage); put(box(2.2, 0.16, 2.2, x, y + 1.55, -1), cream); for (const e of [-1, 1]) for (const f of [-1, 1]) put(box(0.1, 0.7, 0.1, x + e, y + 1.95, -1 + f), dark); flag(put, x, y + 1.6, -1, 4.6, x > 0 ? 0x2b6fb0 : 0x23408c); };
    if (p.clock) { vent(-W * 0.33, 14.6); vent(W * 0.33, 14.6); put(box(3.4, 1.4, 3.4, 0, 16.6, -0.7), sage); put(box(2.7, 3.2, 2.7, 0, 18.6, -0.7), cream); put(box(3.1, 0.2, 3.1, 0, 20.2, -0.7), dark); put(new THREE.ConeGeometry(2.5, 1.1, 4).rotateY(Math.PI / 4).translate(0, 20.8, -0.7), sage, 1.1); put(new THREE.ConeGeometry(1.3, 2.4, 4).rotateY(Math.PI / 4).translate(0, 22, -0.7), sage, 1.1);
      for (const [r, c, z] of [[1.12, 0x3a3a34, 0], [0.98, 0xffffff, 0.05]]) for (const s of [0, 1, -1]) put(new THREE.CircleGeometry(r, 24).translate(0, 0, 1.4 + z).rotateY(s * Math.PI / 2).translate(0, 18.7, -0.7), c, 1.25); put(box(0.12, 0.8, 0.05, 0, 19.05, 0.8), 0x111111); put(box(0.6, 0.12, 0.05, 0.25, 18.7, 0.8), 0x111111); flag(put, 0, 23, -0.7, 6.5); } else vent(0, 16);
  } else {
    const a = p.at, W = p.w, D = 12, H = p.small ? 1 : 3, R = 72 + D / 2, cream = 0xe9dfc3, green = 0x2f6d4c, put = (g, c, k) => add(at(g, a, R), c, k);
    put(box(W, 1.8, D, 0, 0.9, 0), 0x9b5a43);
    for (let f = 0; f < H; f++) {
      const y = 1.8 + f * 4.6, z = D / 2 - f * 1.2; put(box(W, 0.35, D - f * 1.2, 0, y, -f * 0.6), cream); put(box(W, 4.4, 0.3, 0, y + 2.3, -D / 2 + 2.4), 0xb79a72, 0.62);
      const n = Math.round(W / 3.2); for (let i = 0; i <= n; i++) { const x = -W / 2 + W * i / n; put(box(0.16, 4.4, 0.16, x, y + 2.3, z - 0.15), cream); if (i < n) { put(box(W / n, 0.55, 0.06, x + W / n / 2, y + 4.15, z - 0.12), green); put(box(W / n, 0.1, 0.08, x + W / n / 2, y + 1.15, z - 0.1), cream); for (let q = 1; q < 6; q++) put(box(0.05, 0.9, 0.05, x + W / n * q / 6, y + 0.7, z - 0.1), cream); } }
      const m = new THREE.Matrix4().makeRotationY(a * RAD + Math.PI).setPosition(Math.sin(a * RAD) * R, 0, Math.cos(a * RAD) * R); for (let r = 0; r < 4; r++) { const e = [-W / 2 + 0.6, W / 2 - 0.6].map(x => new THREE.Vector3(x, y + 0.15 + r * 0.42, z - 1 - r * 1.05).applyMatrix4(m)); row(e.map((v, i) => [v.x, v.y, v.z, a * RAD + (i ? 0.02 : 0), i * W]), 0.78 - r * 0.1); }
    }
    const y = 1.8 + H * 4.6, gable = (w, h, d, x, y, z, across) => { const s = new THREE.Shape(); s.moveTo(-(across ? w : d) / 2, 0); s.lineTo((across ? w : d) / 2, 0); s.lineTo(0, h); const g = new THREE.ExtrudeGeometry(s, { depth: across ? d : w, bevelEnabled: false }); g.translate(0, 0, -(across ? d : w) / 2); if (!across) g.rotateY(Math.PI / 2); return g.translate(x, y, z); };
    put(gable(W + 1.6, p.small ? 4 : 5.2, D + 2.4, 0, y, -0.6), green); for (const x of [-W * 0.32, W * 0.32]) { put(gable(7, 3.8, D * 0.7, x, y + 0.1, 2.6, true), green, 1.1); put(gable(5.6, 2.9, 0.2, x, y + 0.35, 2.7 + D * 0.35, true), cream); }
    if (p.clock) { put(box(4, 6.5, 4, 0, y + 4.6, 0), cream); put(new THREE.ConeGeometry(3.6, 4.6, 4).rotateY(Math.PI / 4).translate(0, y + 10.1, 0), green); put(new THREE.CylinderGeometry(1.35, 1.35, 0.2, 20).rotateX(Math.PI / 2).translate(0, y + 5.7, 2.05), 0xffffff, 1.3); put(box(0.14, 1, 0.1, 0, y + 6.1, 2.2), 0x111111); put(box(0.7, 0.14, 0.1, 0.3, y + 5.7, 2.2), 0x111111); put(new THREE.CylinderGeometry(0.06, 0.06, 5, 5).translate(0, y + 14.4, 0), 0xeeeeee); put(box(2, 1.1, 0.05, 1, y + 16.2, 0), 0x24408e); }
  }
  // ---- grass bank, trees, scoreboard, cathedral ----
  const BANK = [[70.6, 0.9], [71, 1], [84, 5.4], [97, 8.2], [125, 9], [150, 2]], bankY = r => { for (let i = 1; i < BANK.length; i++) if (r <= BANK[i][0]) { const [a, b] = [BANK[i - 1], BANK[i]]; return a[1] + (b[1] - a[1]) * Math.max(0, r - a[0]) / (b[0] - a[0]); } return 2; };
  if (G.hill) { strip([[70.6, 0, 0.8], [70.6, 0.9, 0.95], [71, 1, 1], [84, 5.4, 0.95], [97, 8.2, 0.85], [125, 9, 0.6], [150, 2, 0.4]], ...G.hill, 0x5a7d3a); for (let r = 0; r < 17; r += 1.2) arcRow(73 + r * 1.35, bankY(73 + r * 1.35) - 0.3, G.hill[0] + 1 + Math.random() * 2, G.hill[1] - 1 - Math.random() * 2, 0.96); for (let k = 0; k < 14; k++) { const a = rnd(G.hill[0] + 3, G.hill[1] - 3) * RAD, q = rnd(74, 92); spots.push([Math.sin(a) * q, bankY(q) - 0.2, Math.cos(a) * q, a]); } }
  const leaves = [], outback = COUNTRY[id]?.({ row, group, keep, tex, renderer, sun: SUN, time });
  if (G.trees) {
    if (!G.fence) strip([[70.6, -0.06, 0.8], [100, -0.06, 0.62], [160, 0.5, 0.45]], 0, 360, 0x5a7d3a);
    const { atlas, line } = treeTextures(), p = [], t = [], ix = [];
    for (const [a0, a1, R, n, s] of G.trees) for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * (i + rnd(0.1, 0.9)) / n, r = R + rnd(-4, 5); if (Math.abs(a - 180) < 7 && R < 120) continue;
      const base = G.hill && a > G.hill[0] && a < G.hill[1] ? bankY(r) : G.fence ? Math.min(3, (r - 69) * 0.03) : 0, S = 15.5 * s * rnd(0.8, 1.2), W = S * rnd(0.92, 1.1), k = Math.floor(Math.random() * 8), flip = Math.random() < 0.5, c = Math.cos(a * RAD), q = Math.sin(a * RAD), b = p.length / 3;
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = (u - 0.5) * W; p.push(q * r + c * x, base - 0.25 + v * S, c * r - q * x); t.push((k % 4 + 0.004 + (flip ? 1 - u : u) * 0.992) / 4, (1 - Math.floor(k / 4) + 0.006 + v * 0.988) / 2); } ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); const m = keep(foliage(atlas)), o = new THREE.Mesh(g, m); o.frustumCulled = false; group.add(o); leaves.push(m);
    { const far = keep(foliage(line)), ring = new THREE.Mesh(keep(new THREE.CylinderGeometry(158, 158, 24, 72, 1, true)), far); { const u = ring.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * 5); } ring.position.y = 11; ring.frustumCulled = false; group.add(ring); leaves.push(far); }
  }
  const far = [], card = (map, a, R, w, h, y = 0) => { keep(map.userData.night); const m = keep(foliage(keep(map))), o = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), m); o.position.set(Math.sin(a * RAD) * R, y + h / 2, Math.cos(a * RAD) * R); o.rotation.y = a * RAD + Math.PI; group.add(o); m.userData.day = map; far.push(m); };
  if (G.skyline) { const [a, b] = G.skyline; card(cityTexture('skyline'), (a + b) / 2, 300, 2 * 300 * Math.tan((b - a) / 2 * RAD), 104); }
  for (const [a, R, w, h] of G.towers || []) card(cityTexture('flats'), a, R, w, h);
  if (id === 'adelaide') { // the heritage scoreboard: black boards, yellow letters, cream crown and clock
    const a = G.board, R = 99, y = 8.6, w = 27, put = (g, c, k) => add(at(g, a, R), c, k), cream = 0xd9dcc0, sage = 0x8fa68b;
    put(box(w + 1.2, 12.4, 6, 0, y + 6.4, -1.5), 0xe2dcc0); put(box(w + 0.4, 2.7, 0.3, 0, y + 1.3, 1.7), 0x2a3a30, 0.6); for (let i = 0; i <= 9; i++) { const x = -w / 2 + w * i / 9; put(box(0.24, 2.7, 0.24, x, y + 1.3, 2.5), sage); if (i < 9) put(new THREE.RingGeometry(1.15, 1.5, 12, 1, 0, Math.PI).scale(1, 0.55, 1).translate(x + w / 18, y + 1.8, 2.6), sage); }
    put(box(w + 1.4, 0.25, 2.2, 0, y + 2.75, 2), sage); put(box(w + 1.8, 0.6, 2.4, 0, y + 12.9, 1.2), cream); for (let i = 0; i < 28; i++) put(box(0.3, 0.7, 0.7, -w / 2 + w * i / 27, y + 12.3, 2), cream, 0.9); put(box(w + 1.2, 1.1, 0.5, 0, y + 13.7, 1), cream); for (const s of [-1, 1]) { put(box(1.5, 2, 1, s * w / 2, y + 14.1, 1), cream); put(box(1.8, 0.2, 1.3, s * w / 2, y + 15.2, 1), sage); flag(put, s * (w / 2 - 2), y + 14.2, 0.6, 4.6, s < 0 ? 0x23408c : 0x9c2430); }
    put(new THREE.CircleGeometry(5, 28, 0, Math.PI).scale(1, 0.6, 1).translate(0, y + 14, 1.35), cream, 1.05); put(box(3.6, 0.3, 0.9, 0, y + 17, 1), sage); put(new THREE.CircleGeometry(1.25, 24).translate(0, y + 15.4, 1.42), 0x2a2a28); put(new THREE.CircleGeometry(1.1, 24).translate(0, y + 15.4, 1.46), 0xffffff, 1.2); put(box(0.12, 0.85, 0.04, 0, y + 15.75, 1.5), 0x111111); put(box(0.65, 0.12, 0.04, 0.27, y + 15.4, 1.5), 0x111111); put(new THREE.SphereGeometry(0.35, 8, 6).translate(0, y + 18.3, 1), 0xd9a92e, 1.2); put(new THREE.CylinderGeometry(0.06, 0.06, 2, 5).translate(0, y + 18, 1), 0xd9a92e);
    const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, 9.4)), keep(new THREE.MeshBasicMaterial({ map: keep(boardTexture()) }))); m.position.set(Math.sin(a * RAD) * (R - 1.62), y + 7.6, Math.cos(a * RAD) * (R - 1.62)); m.rotation.y = a * RAD + Math.PI; m.userData.themed = true; group.add(m);
  } else if (G.board) { const small = !!G.fence, a = G.board, R = G.club ? 82 : small ? 74 : 99, y = small ? 0 : 8, w = small ? 9 : 24, h = small ? 4 : 11; add(at(box(w, h, 3, 0, y + h / 2 + (small ? 1.2 : 1.5), 0), a, R), 0x1d2b22); add(at(box(w + 0.8, 0.5, 3.6, 0, y + h + (small ? 1.4 : 1.8), 0), a, R), 0xe6dcc0); for (const x of [-w / 2 + 0.6, w / 2 - 0.6]) add(at(box(0.5, 3, 0.5, x, y + 0.5, 0), a, R), 0x2a3a30);
    if (!small) { const s = new THREE.Shape(); s.moveTo(-4, 0); s.lineTo(4, 0); s.lineTo(0, 2.6); add(at(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, y + h + 2, 0.6), a, R), 0xe6dcc0); add(at(new THREE.CylinderGeometry(0.8, 0.8, 0.15, 18).rotateX(Math.PI / 2).translate(0, y + h + 2.9, 1.7), a, R), 0xffffff, 1.3); }
    const t = keep(tex(1024, 470, g => { g.fillStyle = '#18241c'; g.fillRect(0, 0, 1024, 470); g.fillStyle = '#f2efe2'; g.font = '700 34px Georgia,serif'; g.textAlign = 'center'; g.fillText(G.club || (small ? 'VILLAGE CRICKET CLUB' : 'SCOREBOARD'), 512, 44); g.font = '600 26px Georgia,serif'; ['BATSMEN', 'BOWLERS'].forEach((s, i) => g.fillText(s, 250 + i * 524, 88)); for (let c = 0; c < 2; c++) for (let r = 0; r < 9; r++) { g.fillStyle = r % 2 ? '#22332a' : '#1c2b22'; g.fillRect(24 + c * 512, 104 + r * 39, 464, 36); g.fillStyle = '#f2efe2'; g.textAlign = 'left'; g.font = '600 25px Georgia,serif'; g.fillText(pick(['HARRIS', 'WALSH', 'TAYLOR', 'SINGH', 'OBRIEN', 'COOPER', 'NGUYEN', 'MURRAY', 'KELLY', 'PATEL']), 40 + c * 512, 131 + r * 39); g.textAlign = 'right'; g.fillText(String(Math.floor(Math.random() * 90)), 470 + c * 512, 131 + r * 39); } })), m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w - 1, h - 0.8)), keep(new THREE.MeshBasicMaterial({ map: t }))); m.position.set(Math.sin(a * RAD) * (R - 1.55), y + h / 2 + (small ? 1.2 : 1.5), Math.cos(a * RAD) * (R - 1.55)); m.rotation.y = a * RAD + Math.PI; m.userData.themed = true; group.add(m); }
  if (G.cathedral || G.church) { const a = G.cathedral || G.church, two = !!G.cathedral, R = two ? 205 : 150, k = two ? 1.5 : 0.8, st = 0xb3976e, sl = 0x59606b, put = (g, c) => add(at(g.scale(k, k, k), a, R), c); put(box(16, 18, 34, 0, 9, -14), st); { const s = new THREE.Shape(); s.moveTo(-8.6, 0); s.lineTo(8.6, 0); s.lineTo(0, 10); put(new THREE.ExtrudeGeometry(s, { depth: 34, bevelEnabled: false }).translate(0, 18, -31), sl); }
    for (const x of two ? [-10.5, 10.5] : [0]) { put(box(7.5, 33, 7.5, x, 16.5, 4), st); put(new THREE.ConeGeometry(5.2, 23, 8).translate(x, 44.5, 4), st); for (const dx of [-3.3, 3.3]) for (const dz of [-3.3, 3.3]) put(new THREE.ConeGeometry(0.9, 6, 4).translate(x + dx, 36, 4 + dz), st); for (const y of [12, 22, 28]) put(box(1.6, 5, 0.3, x, y, 7.8), 0x3b3a40); } if (two) put(new THREE.CylinderGeometry(3.3, 3.3, 0.4, 20).rotateX(Math.PI / 2).translate(0, 19, 3.2), 0x3d4a63); }
  if (!G.fence) {
    for (const [a, c] of [[64, 0x2355dd], [296, 0xb52231]]) { const put = (g, col, k) => add(at(g, a, 66.9), col, k), W = 9.4; { const t = box(W, 0.1, 1.9); t.rotateX(-0.16); put(t.translate(0, 2.25, -0.1), c, 1.1); } put(box(W, 2.2, 0.08, 0, 1.1, -0.85), 0xdfe5ea, 0.8); put(box(W, 0.35, 0.1, 0, 2.05, 0.82), c); for (const x of [-W / 2, 0, W / 2]) for (const z of [-0.8, 0.8]) put(box(0.08, 2.2, 0.08, x, 1.1, z), 0xf4f6f8); put(box(W - 0.4, 0.42, 0.5, 0, 0.21, -0.35), 0x2b3340);
      const R = 67.15, n = 13, u = 0.62 / R, a0 = Math.ceil((a * RAD - n * u / 2) / u) * u, p = []; for (let i = 0; i <= n; i++) p.push([Math.sin(a0 + i * u) * R, 0.3, Math.cos(a0 + i * u) * R, a0 + i * u, (a0 + i * u) * R]); row(p, 0.9); }
    { const g = new THREE.CylinderGeometry(1.5, 1.5, 6.5, 14, 1, false, -Math.PI / 2, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.scale(1, 0.62, 1.1); add(at(g.translate(0, 0.12, 0), 38, 66.7), 0xe9edf0); add(at(box(6.7, 0.24, 3.4, 0, 0.12, 0), 38, 66.7), 0x2a4a86); }
    for (const a of [22, 118, 154, 206, 242, 338]) { const put = (g, col, k) => add(at(g, a, 66.6), col, k); for (const e of [0, 2.1, 4.2]) { const l = box(0.05, 1.45, 0.05, 0, -0.72, 0); l.rotateX(0.28); l.rotateY(e); put(l.translate(0, 1.42, 0), 0x22262c); } put(box(0.34, 0.36, 0.72, 0, 1.62, 0), 0x2b2f36); put(new THREE.CylinderGeometry(0.13, 0.16, 0.42, 8).rotateX(Math.PI / 2).translate(0, 1.62, 0.52), 0x121418); put(new THREE.ConeGeometry(1.15, 0.5, 8).translate(0.2, 2.55, -0.5), a % 4 ? 0x1c44b5 : 0xe8b52c, 1.05); put(box(0.05, 2.4, 0.05, 0.2, 1.2, -0.5), 0xcfd4d8); }
  }
  if (G.fence && !outback) { for (let i = 0; i < 260; i++) { const a = i / 260 * 360; add(at(box(0.9, 0.95, 0.05, 0, 0.55, 0), a, 67.6), 0xf4f3ec); } strip([[69, 0, 0.8], [90, 0.4, 0.7], [160, 3, 0.5]], 0, 360, 0x587d38); }

  // ---- one mesh each for structure, steel, lamps ----
  const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx);
  g.setAttribute('sunk', sunlit(pos)); const solid = keep(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); solid.onBeforeCompile = s => { s.uniforms.uSun = uSun; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sunk;varying float vSun;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSun=sunk;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSun;uniform float uSun;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=' + LIGHT + ';'); }; const body = new THREE.Mesh(g, solid); body.frustumCulled = false; group.add(body);
  const steelM = keep(new THREE.MeshBasicMaterial({ color: 0x59626e, vertexColors: true })), steelC = new THREE.Color(G.stands[0]?.roof.ribs ?? 0x59626e); const shaded = list => { const g = keep(mergeGeometries(list)), n = g.attributes.normal, c = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) c.fill(0.82 + 0.42 * n.getY(i) + 0.14 * n.getX(i), i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }; if (steel.length) group.add(new THREE.Mesh(shaded(steel), steelM));
  const roofM = Object.entries(sheets).map(([style, q]) => { const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.t, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3)); g.setIndex(q.i); const m = keep(new THREE.MeshBasicMaterial({ map: keep(roofTexture(style)), vertexColors: true, side: THREE.DoubleSide })), o = new THREE.Mesh(g, m); o.frustumCulled = false; group.add(o); return m; });
  let eaves = null; if (lit.length) { eaves = new THREE.Mesh(keep(mergeGeometries(lit)), keep(new THREE.MeshBasicMaterial({ color: 0xfff6dc, toneMapped: false }))); group.add(eaves); }

  const crowdMat = keep(new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { map: { value: people }, uT: time, uE: excite, uSun, light: { value: 0.8 }, full: { value: G.crowd }, conf: { value: G.confetti ? 1 : 0 }, bank: { value: G.hill || G.fence ? 1 : 0 }, night: { value: 0 } },
    vertexShader: 'attribute vec3 seat;attribute vec3 tint;attribute float sunk;varying float vSun;varying vec2 u;varying vec3 s;varying vec3 c0;void main(){u=uv;vSun=sunk;s=seat;c0=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform float uT,uE,light,full,conf,bank,night;varying vec2 u;varying vec3 s;varying vec3 c0;varying float vSun;uniform float uSun;
      const int FAN[18]=int[18](0,3,5,6,8,10,11,14,16,17,19,21,24,25,26,27,30,30);
      #define DONE(x) gl_FragColor=vec4(x,al);
      void main(){float c=floor(u.x*32.);float h=fract(sin(c*12.9898+floor(s.x+.5)*78.233)*43758.5453);float h2=fract(h*57.31);
      if(s.x<15.5&&abs(sin(s.y))<.108)discard;float dk=s.z*light,al=1.;vec3 o;
      bool grassy=bank>.5&&abs(s.y-3.1766)<.77;
      if(fract(s.y*4.4563+.5)<.05&&!grassy){if(u.y>.30)discard;o=mix(vec3(.42,.43,.44),vec3(.72,.62,.2),step(.25,u.y))*dk;}
      else if(h>full*(grassy?.62:1.)){if(grassy)discard;float f=abs(fract(u.x*32.)-.5);if(f>.40||u.y>.56)discard;
        vec3 q=c0;if(conf>.5){q=h2<.2?vec3(.19,.014,.045):h2<.4?vec3(.76,.46,.03):h2<.6?vec3(.025,.21,.47):h2<.8?vec3(.012,.32,.25):vec3(.86,.83,.74);}
        o=q*(.12+u.y*1.25)*(1.-smoothstep(.32,.40,f)*.6)*dk*.8;}
      else{ // a person: which of the 64, how tall, where in the seat, and what they are wearing all come from the seat's own number
        float h3=fract(h*193.7),h4=fract(h2*71.9),h5=fract(h3*37.7),h6=fract(h4*53.3),sc=.88+.2*h3;
        // supporters sit together: some bays are nearly all blue and gold, some red, the rest a mixture
        float bay=fract(sin(floor(s.y*4.4563+.5)*41.37+floor(s.x/9.)*17.71)*9176.31),side=fract(h3*91.3),mine=bay<.30?.80:bay>.86?.06:.24,theirs=bay>.86?.74:bay<.30?.02:.10;float fan=side<mine?1.:side<mine+theirs?2.:0.;
        // arms go up when something happens, and once in a while a wave goes round the ground
        float wt=mod(uT,130.)-60.,wv=wt>0.&&wt<17.?smoothstep(.26,.1,abs(mod(s.y-wt*.42+3.1416,6.2832)-3.1416)):0.;float up=max(step(h6,uE*1.25-.14)*step(.16,fract(uT*(.35+.5*h)+h4)),step(.5,wv));
        float hop=abs(sin(uT*(4.+3.*h)+h*6.283))*uE*.2+wv*.16;
        float who=fan>.5?float(FAN[int(h2*18.)]):floor(h2*32.),top=step(.5,h5),four=mod(who,4.),raised=step(15.5,who)*(top>.5?step(2.5,four):step(four,.5));
        if(up>.5){float k=floor(h2*8.);if(fan>.5)k=k<2.?0.:k<4.?2.:k<6.?4.:6.;top=step(k,3.5);who=top>.5?19.+4.*k:16.+4.*(k-4.);}else if(raised>.5)top=1.-top;
        float fx=(fract(u.x*32.)-.5)/sc+.5+(h4-.5)*.14+sin(uT*(.5+h)+h*40.)*.018+up*sin(uT*(5.+3.*h)+h4*6.)*.05*smoothstep(.5,1.,u.y),fy=(u.y-hop)/sc-(h5-.5)*.05;if(fx<.02||fx>.98||fy>.985||fy<0.)discard;
        vec2 dx=dFdx(u)*vec2(1.,.5),dy=dFdy(u)*vec2(1.,.5);vec4 t=textureGrad(map,vec2((who+fx)/32.,fy*.5+top*.5),dx,dy);al=clamp((t.a-.45)/max(fwidth(t.a),.08)+.5,0.,1.);if(al<.02)discard;vec3 p=t.rgb;
        vec3 w=h4<.17?vec3(.72,.71,.68):h4<.30?vec3(.05,.06,.075):h4<.42?vec3(.22,.24,.27):h4<.53?vec3(.03,.06,.17):h4<.62?vec3(.10,.21,.42):h4<.71?vec3(.74,.47,.06):h4<.79?vec3(.03,.20,.10):h4<.85?vec3(.42,.05,.05):h4<.91?vec3(.40,.52,.62):h4<.95?vec3(.50,.36,.24):vec3(.52,.16,.26);
        if(fan>1.5)w=h4<.75?vec3(.60,.012,.022):h4<.9?vec3(.78,.76,.74):vec3(.05,.05,.06);else if(fan>.5)w=h4<.52?vec3(.86,.47,.015):h4<.93?vec3(.02,.09,.52):vec3(.80,.79,.76);
        float m=max(0.,min(p.r,p.b)-p.g);p=p-vec3(m,0.,m)+w*m*1.6;
        p=p*p*.5+p*.55;o=p*dk*(.70+.34*h3)*(.12+.95*smoothstep(.22,.62,u.y));
        o+=night*vec3(5.,5.2,5.6)*step(.9994-uE*.003,fract(h*917.3+floor(uT*8.+h2*8.)*.61803))*smoothstep(.16,.02,length(vec2(fx-.5,(u.y-.66)*1.6)));}
      o*=${LIGHT};DONE(o)
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
  if (rp.length) { const cg = keep(new THREE.BufferGeometry()); cg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); cg.setAttribute('seat', new THREE.Float32BufferAttribute(rr, 3)); cg.setAttribute('tint', new THREE.Float32BufferAttribute(rs, 3)); { const q = sunlit(rp); rd.forEach((d, i) => { if (d) q.array[i] = -9; }); cg.setAttribute('sunk', q); } cg.setIndex(ri); const m = new THREE.Mesh(cg, crowdMat); m.frustumCulled = false; group.add(m); }
  const flags = crowdFlags(spots, time, excite); own.push(flags.geometry, flags.material); if (spots.length) group.add(flags);

  // ---- screens and light towers ----
  const screenMat = keep(new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })), frame = keep(new THREE.MeshBasicMaterial({ color: 0x151b28 }));
  for (const [a, R, y, w, h] of G.screens) { const H = new THREE.Group(); H.position.set(Math.sin(a * RAD) * R, y, Math.cos(a * RAD) * R); H.rotation.y = a * RAD + Math.PI; const f = new THREE.Mesh(keep(new THREE.BoxGeometry(w + 1, h + 1, 0.5)), frame), s = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), screenMat); s.position.z = 0.3; H.add(f, s); group.add(H); }
  const glowT = keep(tex(128, 128, q => { const r = q.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(255,250,230,.9)'); r.addColorStop(0.3, 'rgba(255,240,210,.22)'); r.addColorStop(1, 'rgba(255,240,210,0)'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); })), glows = [], lampM = keep(new THREE.MeshBasicMaterial({ color: 0xfffbe8, toneMapped: false })), lamps = [], poles = [], poleC = new THREE.Color(G.pole ?? 0x7c858e), poleM = keep(new THREE.MeshBasicMaterial({ vertexColors: true }));
  for (const [a, H, r] of G.lights) if (r) { // a country ground's lights: a plain pole with a few lamps
    const x = Math.sin(a * RAD) * r, z = Math.cos(a * RAD) * r; poles.push(new THREE.CylinderGeometry(0.11, 0.19, H, 8).translate(x, H / 2, z), at(box(2.6, 0.12, 0.12), a, r, H)); for (const e of [-1, -0.33, 0.33, 1]) lamps.push(at(box(0.55, 0.42, 0.22).rotateX(0.5).translate(e * 1.15, 0.3, 0.15), a, r, H)); const s = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowT, blending: THREE.AdditiveBlending, depthWrite: false }))); s.scale.setScalar(H * 0.7); s.position.set(x * 0.98, H + 0.3, z * 0.98); group.add(s); glows.push(s);
  } else { const R = id === 'arena' ? 108 : 118, x = Math.sin(a * RAD) * R, z = Math.cos(a * RAD) * R; poles.push(new THREE.CylinderGeometry(0.75, 1.35, H - 4, 10).translate(x, H / 2 - 2, z)); for (let j = 0; j < 6; j++) { const n = 6 + Math.floor(j / 1.5); for (let i = 0; i < n; i++) lamps.push(at(new THREE.CylinderGeometry(0.62, 0.5, 0.4, 7).rotateX(Math.PI / 2).translate((i - (n - 1) / 2) * 1.5, (j - 2) * 1.5, 0).rotateX(0.3), a, R, H + 1.5)); poles.push(at(box(n * 1.5, 0.2, 0.5, 0, (j - 2) * 1.5 - 0.7, -0.35).rotateX(0.3), a, R, H + 1.5)); } for (const e of [-1, 1]) { const b = box(0.25, 9.6, 0.3, 0, 0, -0.5); b.rotateZ(-e * 0.17); poles.push(at(b.translate(e * 5.2, 0.8, 0).rotateX(0.3), a, R, H + 1.5)); } const s = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowT, blending: THREE.AdditiveBlending, depthWrite: false }))); s.scale.setScalar(34); s.position.set(x * 0.98, H + 3, z * 0.98); group.add(s); glows.push(s); }
  if (poles.length) group.add(new THREE.Mesh(shaded(poles), poleM), new THREE.Mesh(keep(mergeGeometries(lamps)), lampM));
  // The same shadows laid on the turf, as a small picture the grass reads.
  const N = 256, sh = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) sh[(j * N + i) * 4] = Math.max(0, Math.min(1, sunAt((i + 0.5) / N * 200 - 100, 0, (j + 0.5) / N * 200 - 100) / 1.6 + 0.5)) * 255;
  const shadow = keep(new THREE.DataTexture(sh, N, N)); shadow.minFilter = shadow.magFilter = THREE.LinearFilter; shadow.needsUpdate = true;
  return { group, shadow: outback?.shadow || shadow, size: outback?.size || 200, dry: G.dry || 0, mow: G.mow || [1, 0],
    theme(day, dull = 1) { outback?.theme(day, dull); uSun.value = day && dull === 1 ? 1 : 0; far.forEach(m => { m.map = day ? m.userData.day : m.userData.day.userData.night; m.color.setScalar(dull); }); solid.color.setScalar((day ? 1 : 0.62) * dull); roofM.forEach(m => m.color.setScalar((day ? 1.08 : 0.66) * dull)); leaves.forEach(m => m.color.setScalar((day ? 1.45 : 0.3) * dull)); crowdMat.uniforms.light.value = (day ? 1.15 : 0.8) * dull; crowdMat.uniforms.night.value = day ? 0 : 1; flags.material.uniforms.light.value = (day ? 1.15 : 0.75) * dull; poleM.color.copy(poleC).multiplyScalar(day ? 1 : 0.4); steelM.color.copy(steelC).multiplyScalar(day ? 1 : 0.55); glows.forEach(s => s.visible = !day); lampM.color.set(day ? 0x9aa4b5 : 0xfffbe8); if (eaves) eaves.visible = !day; group.traverse(m => { if (m.userData.themed) m.material.color.setScalar(day ? 1 : 0.7); }); },
    dispose() { group.removeFromParent(); own.forEach(x => x.dispose()); } };
}
