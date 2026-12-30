// The grass hill: real turf worn by a summer of sitting on it, and a crowd in groups on their rugs instead of in rows of seats.
import * as THREE from 'three';
import { FIELD } from './physics.js';

const RAD = Math.PI / 180, R = Math.random, rnd = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)], clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// Which of the 64 painted people are on their feet and which are sitting down with nothing in the air. Row 1 is the top one.
export const UP = [1, 5, 9, 13, 18, 19, 22, 23, 26, 27, 30, 31].map(i => [i, 0]), DOWN = []; for (let i = 0; i < 32; i++) { if (i < 16 || i % 4 !== 3) DOWN.push([i, 1]); if (i < 16 ? i % 4 !== 1 : i % 4 === 1) DOWN.push([i, 0]); }
const PROFILE = [[70.6, 0.9], [71, 1], [78, 3.2], [84, 5.2], [91, 7.1], [97, 8.2], [104, 8.8], [125, 8.6], [150, 2]];

export function buildHill({ from, to, clearAt = 180, keep, group, add, at, person, sunlit, compile, turf, time, wide = [10, 8] }) {
  const a0 = from - wide[0], a1 = to + wide[1];
  const lump = (a, r) => Math.sin(a * 0.31 + r * 0.21) * 0.24 + Math.sin(a * 0.83 - r * 0.33) * 0.13, flat = r => { for (let i = 1; i < PROFILE.length; i++) if (r <= PROFILE[i][0]) { const [a, b] = [PROFILE[i - 1], PROFILE[i]]; return a[1] + (b[1] - a[1]) * Math.max(0, r - a[0]) / (b[0] - a[0]); } return 2; };
  const taper = (a, r) => ease(Math.min((a - a0) / (13 + 2 * Math.sin(r * 0.35)), (a1 - a) / (13 + 2 * Math.sin(r * 0.27 + 2)))), height = (a, r) => (flat(r) + lump(a, r) * clamp((r - 71) / 5, 0, 1)) * taper(a, r) - 0.06 * (1 - taper(a, r));

  // ---- the ground itself ----
  { const p = [], c = [], ix = [], rs = [70.6, 71, 72.4, 74.2, 76, 78, 80, 82, 84, 86.5, 89, 91.5, 94, 97, 100, 104, 112, 125, 138, 150], n = Math.ceil((a1 - a0) / 1.4), side = (a, r) => { const e = 0.6, q = r * e * RAD; return [(height(a + e, r) - height(a - e, r)) / (2 * q), (height(a, r + 0.8) - height(a, r - 0.8)) / 1.6]; };
    const put = (a, r, y, k) => { p.push(Math.sin(a * RAD) * r, y, Math.cos(a * RAD) * r); c.push(k, k, k); };
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; put(a, 70.6, -0.1, 0.55); }
    for (const r of rs) for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, [u, v] = side(a, r); put(a, r, height(a, r), clamp((1.04 - v * 0.22 + u * 0.8) * (r > 96 ? 1 - (r - 96) / 60 : 1), 0.4, 1.3)); }
    for (let j = 0; j < rs.length; j++) for (let i = 0; i < n; i++) { const b = j * (n + 1) + i; ix.push(b, b + n + 1, b + 1, b + n + 1, b + n + 2, b + 1); }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('sunk', sunlit(p)); g.setIndex(ix);
    const m = keep(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.customProgramCacheKey = () => 'hill'; m.onBeforeCompile = s => { compile(s); Object.assign(s.uniforms, { uBl: { value: turf.blades }, uMac: { value: turf.macro } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vH;uniform sampler2D uBl,uMac;').replace('#include <color_fragment>', `
        { vec2 g=vH.xz;float r=length(g),a=atan(g.x,g.y);vec3 n1=texture2D(uBl,g*.62).rgb,n2=texture2D(uBl,mat2(.8,.6,-.6,.8)*g*.23+.31).rgb;float m1=texture2D(uMac,g*.019+.2).r,m2=texture2D(uMac,g*.11+.4).r,m3=texture2D(uMac,g*.47).r;
          float m4=texture2D(uMac,vec2(a*r*.31,r*.105)).r,m5=texture2D(uMac,vec2(a*r*.085+.3,r*.030)).r,m6=texture2D(uMac,g*.034+.7).r;
          vec3 t=mix(n1,n2,.45)*(.50+.36*m1+.34*m2+.30*m3)*vec3(1.50,1.26,1.04);t=mix(vec3(dot(t,vec3(.3,.6,.1))),t,.86);
          t*=(.70+.62*smoothstep(.30,.68,m4))*(.82+.38*smoothstep(.34,.64,m5));                                    // tufts and hollows, stretched along the slope so they still read from the middle
          t=mix(t,t*vec3(1.55,1.16,.60),smoothstep(.45,.66,m1*.5+m2*.5)*.8);                                  // dry patches
          float path=smoothstep(.55,.0,abs(fract(a*4.7+sin(r*.16)*.22+m2*.2)-.5)*r*.21-.05),worn=max(path*.85,smoothstep(.60,.74,m2*.62+m3*.38));                 // ways up through the crowd
          float top=smoothstep(1.7,1.1,abs(r-97.2+(m2-.5)*2.));t=mix(t,vec3(.30,.225,.125)*(.62+.75*m3),clamp(worn*.55+top*.72,0.,.86)*smoothstep(71.2,73.,r)*step(r,110.));
          float fig=smoothstep(86.,98.,r+(m6-.5)*30.),fleck=smoothstep(.54,.66,texture2D(uMac,g*.31).r);t*=mix(vec3(1.10,1.07,.96),mix(vec3(.42,.50,.56),vec3(1.02,1.,.9),fleck*.7*smoothstep(108.,92.,r)),fig); // the big figs throw broken shade down the top of the hill
          diffuseColor.rgb*=t*smoothstep(-.35,.5,vH.y+(m3-.5)*.4+.25)*.96;}
        #include <color_fragment>`); };
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; group.add(o); height.material = m; }

  // ---- who is on it: groups on rugs, a line along the fence, and people standing about at the top ----
  const shade = [], groups = [], hide = (a, r) => Math.abs(a - clearAt) < 6.6 && r < 90, spots = [], signs = [];
  const one = (a, r, up, size = 1) => { const y = height(a, r); person(a, r, y, up, pick(up ? UP : DOWN), size); shade.push([a, r, up ? 1.7 * size : 0.95 * size]); };
  const lay = (a, r, w, d, turn, lift, color, k) => { const c = Math.cos(turn), s = Math.sin(turn), q = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v]) => { const x = u * w / 2, z = v * d / 2, A = a + (x * c - z * s) / r / RAD, Q = r + x * s + z * c; return [Math.sin(A * RAD) * Q, height(A, Q) + lift, Math.cos(A * RAD) * Q]; }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([q[0], q[2], q[1], q[1], q[2], q[3]].flat(), 3)); add(g, color, k); };
  for (let k = 0; k < 2600 && groups.length < 300; k++) {
    const r = 73.6 + 21.5 * Math.pow(R(), 1.05), a = rnd(from - 1, to + 1), n = pick([1, 2, 2, 3, 3, 4, 4, 5, 6]), w = 0.55 + n * 0.3; if (hide(a, r) || taper(a, r) < 0.62) continue;
    const path = Math.abs(((a > 180 ? a - 360 : a) * RAD * 4.7 + Math.sin(r * 0.16) * 0.22 + 40 + 0.1) % 1 - 0.5) * r * 0.21; if (path < 0.3 || groups.some(g => Math.hypot((g.a - a) * RAD * r, (g.r - r) * 1.15) < g.w + w + 0.3)) continue;
    groups.push({ a, r, w, n });
  }
  const RUG = [0x7a3230, 0x34466e, 0x3c5a42, 0xa3967a, 0xb4b0a4, 0x59606b, 0x7d5a3a];
  for (const { a, r, w, n } of groups) {
    const turn = rnd(-0.35, 0.35), rug = pick(RUG); if (R() < 0.5) { lay(a, r + 0.1, w * 1.8, 1.55, turn, 0.05, rug, 1.0); lay(a, r + 0.1, w * 1.5, 1.2, turn, 0.075, rug, R() < 0.5 ? 1.35 : 0.8); }
    for (let i = 0; i < n; i++) { const back = n > 3 && i % 2, x = (i - (n - 1) / 2) * 0.62 + rnd(-0.08, 0.08); one(a + x / r / RAD, r + (back ? 0.75 : -0.2) + rnd(-0.12, 0.12), R() < 0.09, R() < 0.1 ? 0.72 : 1); }
    if (R() < 0.34) { const A = a + (w * 0.95) / r / RAD, y = height(A, r); add(at(new THREE.BoxGeometry(0.56, 0.36, 0.36).translate(0, 0.16, 0), A, r, y), pick([0x1f5fae, 0xb8242c, 0x1f5fae, 0x2c7a4b]), 1.25); add(at(new THREE.BoxGeometry(0.6, 0.09, 0.4).translate(0, 0.38, 0), A, r, y), 0xe9edf0, 1.2); }
    if (n > 2 && R() < 0.17) brolly(a, r + 0.55, 1.15, 2.15);
    if (R() < 0.05) spots.push([a, r]); if (R() < 0.13) signs.push([a, r]);
  }
  for (let a = from - 2; a < to + 2; a += rnd(0.5, 1.05)) if (!hide(a, 72) && taper(a, 72) > 0.7) one(a, rnd(71.7, 72.6), R() < 0.72, R() < 0.18 ? 0.7 : 1); // leaning on the fence
  for (let a = from + 1; a < to; a += rnd(0.35, 1.5)) one(a, rnd(95.4, 99.6), R() < 0.93); // on their way to the bar
  function brolly(a, r, w, h) { const y = height(a, r), [p, q] = pick([[0xc4232c, 0xf2efe6], [0x1d3f94, 0xe0a92a], [0x1f7a4a, 0xf2efe6], [0xe7b52c, 0xf6f2e2], [0x24489e, 0xf2efe6]]); add(at(new THREE.CylinderGeometry(0.025, 0.025, h, 4, 1, true).translate(0, h / 2, 0), a, r, y), 0xdedede); const tilt = rnd(-0.16, 0.16); for (let i = 0; i < 8; i++) add(at(new THREE.ConeGeometry(w, w * 0.42, 1, 1, true, i * Math.PI / 4, Math.PI / 4).rotateZ(tilt).translate(0, h, 0), a, r, y), i % 2 ? p : q, 1.25); shade.push([a, r + 0.5, 2.6]); }
  for (const f of [0.17, 0.3, 0.62, 0.86]) { const a = from + (to - from) * f, r = 102.5, y = height(a, r); if (Math.abs(a - clearAt) < 4) continue; // drinks tents under the trees
    add(at(new THREE.ConeGeometry(3.3, 1.7, 4, 1, true).rotateY(Math.PI / 4).translate(0, 3.6, 0), a, r, y), 0xf3f1ea, 1.2); add(at(new THREE.BoxGeometry(4.66, 0.42, 4.66).translate(0, 2.6, 0), a, r, y), pick([0xb3202c, 0x1b3f9e, 0x0c6b3c]), 1.2); for (const x of [-2.2, 2.2]) add(at(new THREE.BoxGeometry(0.09, 2.6, 0.09).translate(x, 1.3, 2.2), a, r, y), 0xd9d9d6); add(at(new THREE.BoxGeometry(4.5, 1.05, 0.5).translate(0, 0.5, 2), a, r, y), 0xe6e2d6, 1.1); add(at(new THREE.PlaneGeometry(4.5, 2.6).translate(0, 1.3, -2), a, r, y), 0x4a4032, 0.8); }

  // ---- a white picket fence along the front, and long grass growing up behind it ----
  { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const q = c.getContext('2d'); for (let i = 0; i < 60; i++) { q.fillStyle = `hsl(${86 + R() * 20},42%,${16 + R() * 16}%)`; const x = R() * 256, h = 26 + R() * 34; q.beginPath(); q.moveTo(x - 4, 128); q.quadraticCurveTo(x, 128 - h * 0.6, x + rnd(-10, 10), 128 - h); q.lineTo(x + 5, 128); q.fill(); }
    q.fillStyle = '#c9ccc6'; q.fillRect(0, 44, 256, 9); q.fillRect(0, 92, 256, 9); for (let i = 0; i < 8; i++) { const x = i * 32 + 6; q.fillStyle = '#f4f4ee'; q.beginPath(); q.moveTo(x, 128); q.lineTo(x, 16); q.lineTo(x + 10, 3); q.lineTo(x + 20, 16); q.lineTo(x + 20, 128); q.fill(); q.fillStyle = 'rgba(70,80,90,.35)'; q.fillRect(x + 16, 16, 4, 112); }
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; const p = [], uv = [], ix = [], n = Math.ceil((a1 - a0) / 2); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, y = height(a, 71); for (const v of [0, 1]) { p.push(Math.sin(a * RAD) * 70.9, y - 0.08 + v * 0.98, Math.cos(a * RAD) * 70.9); uv.push(a * RAD * 70.9 / 1.7, v); } if (i) { const b = (i - 1) * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); height.fence = keep(new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, alphaTest: 0.4, alphaToCoverage: true })); const o = new THREE.Mesh(g, height.fence); o.frustumCulled = false; group.add(o); }

  // ---- soft shadows, falling away from the sun ----
  { const p = [], t = [], ix = [], S = 0.555, dx = -0.857, dz = -0.514; for (const [a, r, h] of shade) { const x = Math.sin(a * RAD) * r, z = Math.cos(a * RAD) * r, L = h * S + 0.35, w = 0.36 * (h > 2 ? 3 : 1), b = p.length / 3; for (const [u, v] of [[-1, -0.25], [1, -0.25], [-1, 1], [1, 1]]) { const X = x + dx * L * v - dz * w * u, Z = z + dz * L * v + dx * w * u; p.push(X, height(Math.atan2(X, Z) / RAD + (Math.atan2(X, Z) < 0 ? 360 : 0), Math.hypot(X, Z)) + 0.09, Z); t.push((u + 1) / 2, v > 0 ? 1 : 0); } ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), e = q.createRadialGradient(32, 32, 4, 32, 32, 31); e.addColorStop(0, 'rgba(8,14,10,.78)'); e.addColorStop(0.55, 'rgba(8,14,10,.5)'); e.addColorStop(1, 'rgba(8,14,10,0)'); q.fillStyle = e; q.fillRect(0, 0, 64, 64);
    height.shadow = keep(new THREE.MeshBasicMaterial({ map: keep(new THREE.CanvasTexture(c)), transparent: true, depthWrite: false, side: THREE.DoubleSide })); const o = new THREE.Mesh(g, height.shadow); o.frustumCulled = false; group.add(o); }

  // ---- a beach ball, forever being patted about ----
  { const g = keep(new THREE.SphereGeometry(0.42, 14, 10)), n = g.attributes.position, cl = new Float32Array(n.count * 3), k = new THREE.Color(); for (let i = 0; i < n.count; i++) { const a = Math.atan2(n.getX(i), n.getZ(i)) / Math.PI * 3 + 3; k.set([0xe8322f, 0xffffff, 0x1f63d1, 0xffd02e, 0xffffff, 0x1fa35a][Math.floor(a) % 6]).multiplyScalar(0.8 + 0.3 * n.getY(i) / 0.42); cl.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); height.ball = keep(new THREE.MeshBasicMaterial({ vertexColors: true }));
    const o = new THREE.Mesh(g, height.ball), h = i => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); }, turn = new THREE.Matrix4(), stop = i => { const f = 0.5 + 0.42 * Math.sin(i * 0.37) + (h(i) - 0.5) * 0.12, a = from + 6 + (to - from - 12) * clamp(f, 0, 1), r = 76 + 15 * h(i + 0.5); return [Math.sin(a * RAD) * r, height(a, r) + 1.5, Math.cos(a * RAD) * r]; }; o.frustumCulled = false; group.add(o);
    o.onBeforeRender = () => { const t = time.value * 0.42, i = Math.floor(t), f = t - i, A = stop(i), B = stop(i + 1), up = 3 + 3.5 * h(i + 0.2); o.matrixWorld.makeRotationX(t * 2.2).multiply(turn.makeRotationZ(t * 1.7)).setPosition(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f + 4 * up * f * (1 - f), A[2] + (B[2] - A[2]) * f + FIELD.cz); }; }
  return { height, spots: spots.map(([a, r]) => [Math.sin(a * RAD) * r, height(a, r) - 0.2, Math.cos(a * RAD) * r, a * RAD]), signs: signs.map(([a, r]) => [Math.sin(a * RAD) * r, height(a, r) - 0.3, Math.cos(a * RAD) * r, a * RAD]), a0, a1 };
}
