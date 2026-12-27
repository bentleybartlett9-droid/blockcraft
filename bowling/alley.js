// The bowling alley: lanes, pins, the pin machine and the hall around them. Everything is made here except the maple grain.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LANE_W, HEAD, GUT, TAIL, KICK, PROFILE, PIN_H, SPOTS, BALL_R, OIL } from './physics.js';
import { BALLS } from './aim.js';

export const PITCH = 2.05, NEAR = 3; // NEAR: the layer the pin camera sees
const LANES = [-4, -3, -2, -1, 0, 1, 2, 3, 4], WALL = 4.5 * PITCH + 0.5, BACK = 11, MASK = -HEAD + 0.62, LAMP = 3.2, CEIL = 3.5;
const C = { teal: '#0e9594', cream: '#f5dfbb', orange: '#f2542d', navy: '#11324d', mustard: '#f0a202', night: '#0a1626', wine: '#7d1d3f' };
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const tex = (c, o = {}) => Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }, o);
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4711);

// Builds many plain coloured shapes into one mesh.
class Kit {
  constructor() { this.g = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.g.push(g); return this;
  }
  box(w, h, d, c, x, y, z, ry = 0, rx = 0, rz = 0) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz); }
  soft(w, h, d, c, x, y, z, r = 0.05, ry = 0, rx = 0) { return this.add(new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z, rx, ry); }
  tube(r, h, c, x, y, z, rx = 0, rz = 0, r2 = r, n = 12) { return this.add(new THREE.CylinderGeometry(r2, r, h, n), c, x, y, z, rx, 0, rz); }
  mesh(mat) { const m = new THREE.Mesh(mergeGeometries(this.g), mat); this.g.length = 0; return m; }
}

// ---------- pins and balls ----------
export function pinGeometry(rings, around) {
  const c = new THREE.CatmullRomCurve3(PROFILE.map(([y, r]) => new THREE.Vector3(r, y, 0)), false, 'centripetal'), pts = []; for (let i = 0; i <= rings; i++) { const p = c.getPoint(i / rings); pts.push(new THREE.Vector2(Math.max(0, p.x), p.y)); }
  const g = new THREE.LatheGeometry(pts, around), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setY(i, p.getY(i) / PIN_H); return g;
}
const pinTexture = () => tex(canvas(8, 512, (g, w, h) => {
  g.fillStyle = '#fbf9f2'; g.fillRect(0, 0, w, h); const band = (a, b, c) => { g.fillStyle = c; g.fillRect(0, h * (1 - b / 15), w, h * (b - a) / 15); }; band(0, 0.35, '#c9c2b2'); band(9.75, 10.35, '#c81e2b'); band(10.95, 11.5, '#c81e2b');
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,110,90,${rnd() * 0.08})`; g.fillRect(0, h * (1 - (2 + rnd() * 5) / 15), w, 1 + rnd() * 2); }
}));
// Swirled colours, like a real reactive ball.
export function ballTexture(a, b) {
  return tex(canvas(256, 128, (g, w, h) => {
    const A = new THREE.Color(a).convertLinearToSRGB(), B = new THREE.Color(b).convertLinearToSRGB(), d = g.createImageData(w, h), s = 1 + rnd() * 3;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = (y + 0.5) / h * Math.PI, u = x / w * Math.PI * 2, X = Math.sin(v) * Math.cos(u), Y = Math.cos(v), Z = Math.sin(v) * Math.sin(u); let q = 0, X1 = X * 2 + s, Y1 = Y * 2, Z1 = Z * 2;
      for (let k = 0; k < 4; k++) { const t = X1; X1 += Math.sin(Y1 * 1.9 + k) * 0.8; Y1 += Math.sin(Z1 * 1.7 + s) * 0.8; Z1 += Math.sin(t * 1.8 + k * 2) * 0.8; } q = 0.5 + 0.5 * Math.sin(X1 * 1.6 + Y1 + Z1 * 1.3); q = q * q * (0.8 + 0.2 * Math.sin(Y1 * 9));
      const i = (y * w + x) * 4; d.data[i] = (A.r + (B.r - A.r) * q) * 255; d.data[i + 1] = (A.g + (B.g - A.g) * q) * 255; d.data[i + 2] = (A.b + (B.b - A.b) * q) * 255; d.data[i + 3] = 255;
    } g.putImageData(d, 0, 0);
  }));
}
const sphere = new THREE.SphereGeometry(BALL_R, 36, 24);
const holes = (() => { // two for the fingers and one for the thumb, at the top
  const k = new Kit(), at = (x, z, r) => { const n = new THREE.Vector3(x, 0, z), y = Math.sqrt(1 - n.lengthSq()); n.y = y; const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), e = new THREE.Euler().setFromQuaternion(q), s = BALL_R + 0.0006; k.add(new THREE.RingGeometry(r * 0.8, r * 1.25, 18), '#e9e4da', n.x * s, n.y * s, n.z * s, e.x, e.y, e.z); k.add(new THREE.CircleGeometry(r * 0.95, 18), '#08080a', n.x * (s + 0.0003), n.y * (s + 0.0003), n.z * (s + 0.0003), e.x, e.y, e.z); };
  at(-0.14, -0.3, 0.0125); at(0.14, -0.3, 0.0125); at(0, 0.42, 0.0145); const m = k.mesh(); return m.geometry;
})();

// ---------- the polished floor ----------
// The lamps you see in the polish are worked out from the view, and the pins and mural are really there, upside down, underneath.
const GLOSS = {
  vertexShader: 'varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform sampler2D map;uniform float uGlow,uFlash,uTime,uLane;uniform vec3 uTint;varying vec2 vUv;varying vec3 vW;
  vec3 hue(float h){return .5+.5*cos(6.2832*(h+vec3(0.,.33,.67)));}
  void main(){
    vec3 V=normalize(vW-cameraPosition),wood=texture2D(map,vUv).rgb*uTint;float c=clamp(-V.y,.001,1.),F=(.035+.965*pow(1.-c,5.))*.8;
    vec2 hit=vW.xz+V.xz/c*(${CEIL.toFixed(1)}-vW.y);float far=length(hit-vW.xz),blur=.05+far*.035;
    float d=abs(mod(hit.y,${LAMP.toFixed(1)})-${(LAMP / 2).toFixed(1)}),strip=(1.-smoothstep(.10,.12+blur,d))*(.11/(.11+blur*.5))*(1.-smoothstep(${(WALL - 1).toFixed(1)},${(WALL + 1).toFixed(1)},abs(hit.x)))*step(hit.y,9.)*step(${(-HEAD).toFixed(1)},hit.y);
    float shade=.98+.12*cos((vW.z-${(LAMP / 2).toFixed(1)})*6.2832/${LAMP.toFixed(1)})+.22*smoothstep(-16.,-19.,vW.z);
    vec3 day=wood*shade*vec3(1.,.965,.91),shine=vec3(1.,.93,.82)*strip*1.5;
    // lights down: only the neon and the black light are left
    float e=uLane>.5?min(abs(vW.x-uLane*0.-floor(vW.x/${PITCH.toFixed(2)}+.5)*${PITCH.toFixed(2)}),${(LANE_W / 2).toFixed(4)}):0.,side=uLane>.5?exp((e-${(LANE_W / 2).toFixed(4)})*13.):0.;
    vec3 neon=hue(vW.z*.03+uTime*.05+.55),night=wood*(vec3(.05,.035,.11)+neon*side*.75+vec3(.30,.32,.42)*smoothstep(-16.6,-18.6,vW.z)*uLane),glowShine=hue(hit.y*.045+uTime*.03)*strip*.5;
    float run=uFlash*exp(-abs(fract(vW.z*.09+uTime*1.6)-.5)*9.)*side;
    vec3 base=mix(day,night,uGlow)+run*vec3(1.,.75,.2),top=mix(shine,glowShine,uGlow);float a=uLane>.5?1.-F:1.;
    gl_FragColor=vec4((base*(1.-F)+top*F)/a,a);
    #include <colorspace_fragment>
  }`,
};

// ---------- pictures ----------
function boards(img, w, n, tint) { // planks laid side by side, each cut from a different part of the grain
  return canvas(w, w, g => { const b = w / n; for (let i = 0; i < n; i++) { g.save(); g.translate((i + 1) * b, 0); g.rotate(Math.PI / 2); g.drawImage(img, 0, rnd() * (img.height - 60), img.width, 14 + rnd() * 30, 0, 0, w, b + 0.5); g.restore(); const s = rnd(); g.fillStyle = s > 0.5 ? `rgba(255,214,150,${(s - 0.5) * 0.4})` : `rgba(96,48,14,${(0.5 - s) * 0.42})`; g.fillRect(i * b, 0, b, w); g.fillStyle = 'rgba(70,34,10,.38)'; g.fillRect(i * b, 0, 1.4, w); const cut = rnd() * w; g.fillRect(i * b, cut, b, 1.4); } g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.fillRect(0, 0, w, w); });
}
function drawPin(g, x, y, h, tilt = 0, fill = C.cream, band = C.orange) { // y: its foot
  g.save(); g.translate(x, y); g.rotate(tilt); const s = h / PIN_H; g.beginPath(); PROFILE.forEach(([a, r], i) => i ? g.lineTo(r * s, -a * s) : g.moveTo(r * s, 0)); [...PROFILE].reverse().forEach(([a, r]) => g.lineTo(-r * s, -a * s)); g.closePath(); g.fillStyle = fill; g.fill(); g.clip(); g.fillStyle = band; g.fillRect(-h, -h * 0.69, h * 2, h * 0.045); g.fillRect(-h, -h * 0.765, h * 2, h * 0.04); g.fillStyle = 'rgba(17,50,77,.16)'; g.fillRect(h * 0.055, -h, h, h); g.restore();
}
function drawBall(g, x, y, r, c, a = 0.6) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(17,50,77,.2)'; g.beginPath(); g.arc(x + r * 0.35, y + r * 0.35, r, 0, 7); g.rect(x + r * 2, y - r * 2, -r * 5, r * 5); g.fill('evenodd'); g.restore(); g.fillStyle = C.night; for (const [u, v] of [[-0.2, -0.35], [0.12, -0.45], [0.02, -0.08]]) { g.beginPath(); g.arc(x + (u * Math.cos(a) - v * Math.sin(a)) * r, y + (u * Math.sin(a) + v * Math.cos(a)) * r, r * 0.09, 0, 7); g.fill(); } }
function mural() {
  return canvas(4096, 352, (g, W, H) => {
    g.fillStyle = C.navy; g.fillRect(0, 0, W, H); const cx = W / 2, cy = H * 1.25, ink = [C.teal, C.navy, C.orange, C.navy, C.mustard, C.navy];
    for (let i = 0; i < 132; i++) { const a = Math.PI * (1 + i / 132), b = Math.PI * (1 + (i + 1) / 132), sq = q => [cx + Math.cos(q) * 3000, cy + Math.sin(q) * 3000 * 0.34]; g.fillStyle = ink[i % 6]; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(cx, cy); g.lineTo(...sq(a)); g.lineTo(...sq(b)); g.fill(); } g.globalAlpha = 1;
    const star = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const q = i * Math.PI / 8, R = i % 2 ? r * 0.22 : i % 4 ? r * 0.6 : r; g.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R); } g.fill(); };
    for (let i = 0; i < 26; i++) { const x = (i + 0.5) / 26 * W; if (Math.abs(x - cx) > 760) star(x + rnd() * 60, 34 + rnd() * 90, 16 + rnd() * 26, rnd() > 0.5 ? C.cream : C.mustard); }
    for (const s of [-1, 1]) for (const [k, x] of [[0, 930], [1, 1390], [2, 1850]]) { const X = cx + s * x; drawBall(g, X - s * 118, 214, 84, [C.orange, C.teal, C.mustard][k], s); drawPin(g, X + 10, 316, 250, s * 0.16, C.cream, C.orange); drawPin(g, X + s * 84, 322, 236, s * 0.62, C.cream, k === 1 ? C.teal : C.orange); drawPin(g, X - s * 18, 330, 214, -s * 0.34, C.cream, C.teal); }
    g.fillStyle = C.night; g.beginPath(); g.roundRect(cx - 700, 40, 1400, 232, 116); g.fill(); g.lineWidth = 9; g.strokeStyle = C.mustard; g.stroke(); g.lineWidth = 3; g.strokeStyle = C.cream; g.beginPath(); g.roundRect(cx - 682, 58, 1364, 196, 98); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.cream; g.font = 'italic 900 150px "Arial Black", Arial, sans-serif'; g.fillText('HEAD PIN LANES', cx, 162, 1220);
    g.fillStyle = C.night; g.fillRect(0, H - 48, W, 48); LANES.forEach(k => { const x = cx + k * PITCH / (9 * PITCH) * W; g.fillStyle = C.mustard; g.beginPath(); g.arc(x, H - 26, 22, 0, 7); g.fill(); g.fillStyle = C.night; g.font = '900 30px Arial, sans-serif'; g.fillText(String(k + 5), x, H - 24); });
  });
}
const sweeps = () => canvas(2048, 256, (g, W, H) => { // the stripes along the side walls
  g.fillStyle = '#e6cfa6'; g.fillRect(0, 0, W, H); [C.wine, C.orange, C.mustard, C.teal].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 20; g.beginPath(); for (let x = -20; x <= W + 20; x += 16) { const y = 92 + i * 21 + Math.sin(x / W * Math.PI * 4) * 46; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }); g.fillStyle = '#4a2a18'; g.fillRect(0, H - 34, W, 34); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, H - 38, W, 4);
});
const carpet = () => canvas(512, 512, (g, W) => {
  g.fillStyle = '#1b1238'; g.fillRect(0, 0, W, W); const put = f => { for (const a of [-W, 0, W]) for (const b of [-W, 0, W]) { g.save(); g.translate(a, b); f(); g.restore(); } }, ink = ['#e8467c', '#19b5b0', '#f0a202', '#6d4be0', '#f2542d'];
  for (let i = 0; i < 34; i++) { const x = rnd() * W, y = rnd() * W, r = 10 + rnd() * 26, c = ink[i % 5], k = i % 4, a = rnd() * 6; put(() => { g.translate(x, y); g.rotate(a); g.strokeStyle = g.fillStyle = c; g.lineWidth = 6; g.beginPath(); if (k === 0) { g.arc(0, 0, r * 0.5, 0, 7); g.fill(); } else if (k === 1) { for (let t = 0; t < 3; t++) g.lineTo(Math.cos(t * 2.09) * r * 0.8, Math.sin(t * 2.09) * r * 0.8); g.closePath(); g.stroke(); } else if (k === 2) { g.moveTo(-r, 0); g.bezierCurveTo(-r / 2, -r, 0, r, r, 0); g.stroke(); } else { g.arc(0, 0, r * 0.7, 0, 4); g.stroke(); } }); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${rnd() * 0.09})`; g.fillRect(rnd() * W, rnd() * W, 2, 2); }
});
const glowText = (s, color, w = 1024, h = 192, size = 130) => tex(canvas(w, h, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 700 ${size}px "Brush Script MT", "Segoe Script", "Comic Sans MS", cursive`; g.shadowColor = color; for (const b of [46, 24, 10]) { g.shadowBlur = b; g.strokeStyle = color; g.lineWidth = 7; g.strokeText(s, w / 2, h / 2, w * 0.92); } g.shadowBlur = 0; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.strokeText(s, w / 2, h / 2, w * 0.92); }));

export async function buildAlley(scene, renderer) {
  const img = await new THREE.ImageLoader().loadAsync(new URL('./img/maple.jpg', import.meta.url).href), A = { u: { uGlow: { value: 0 }, uFlash: { value: 0 }, uTime: { value: 0 } } }, near = o => { o.traverse(q => q.layers.enable(NEAR)); return o; };
  const lam = o => new THREE.MeshLambertMaterial(o), paint = lam({ vertexColors: true }), lit = new THREE.MeshBasicMaterial({ vertexColors: true });
  const sky = A.sky = new THREE.HemisphereLight(0xfff3e0, 0x9a7a5a, 2.5), sun = A.sun = new THREE.DirectionalLight(0xfff1dc, 1.5); sun.position.set(2.5, 9, 7); scene.add(near(sky), near(sun)); scene.background = new THREE.Color(0x120c0a);
  { // something for the balls and pins to reflect
    const e = new THREE.Scene(), add = (w, h, d, c, x, y, z, k = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); e.add(m); }; add(20, 8, 30, '#3a2a20', 0, 2, 0); add(19, 0.1, 29, '#b98a55', 0, -1.4, 0, 0.7); for (let i = -4; i < 5; i++) add(17, 0.05, 0.35, '#fff2dc', 0, 3, i * 3.2, 9); add(0.1, 2, 26, C.orange, 9.7, 1, 0, 0.8); add(0.1, 2, 26, C.teal, -9.7, 1, 0, 0.8);
    const p = new THREE.PMREMGenerator(renderer); A.env = p.fromScene(e, 0.02).texture; p.dispose();
  }
  // ---- floor ----
  const wood = tex(boards(img, 1024, 39, '#f6d6a6'), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 16 }), gloss = (lane, tint) => new THREE.ShaderMaterial({ uniforms: { map: { value: wood }, uLane: { value: lane }, uTint: { value: new THREE.Color(tint) }, ...A.u }, ...GLOSS, transparent: !!lane });
  const strip = (w, z0, z1, x, y = 0) => { const g = new THREE.PlaneGeometry(w, z0 - z1).rotateX(-Math.PI / 2).translate(x, y, (z0 + z1) / 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - x) / LANE_W + 0.5, p.getZ(i) / 4.2); return g; };
  const lanes = near(new THREE.Mesh(mergeGeometries(LANES.map(k => strip(LANE_W, 0, -TAIL, k * PITCH))), gloss(1, '#fff'))); lanes.renderOrder = 1; scene.add(lanes);
  const approach = new THREE.Mesh(strip(WALL * 2, 4.9, 0, 0), gloss(0, '#ecd3b0')); scene.add(approach);
  const black = near(new THREE.Mesh(new THREE.PlaneGeometry(WALL * 2, 26).rotateX(-Math.PI / 2).translate(0, -3.4, -12), new THREE.MeshBasicMaterial({ color: 0x100a08 }))); scene.add(black); A.black = black.material;
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(WALL * 2, BACK - 4.9).rotateX(-Math.PI / 2).translate(0, 0, (BACK + 4.9) / 2), lam({ color: 0xffffff, map: tex(carpet(), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: new THREE.Vector2(9, 3) }) })); scene.add(rug);
  // ---- arrows, dots and the foul line ----
  const marks = [], flat = (g, x, z) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); marks.push(g.rotateX(-Math.PI / 2).translate(x, 0.0016, z)); }, B = LANE_W / 39;
  for (const k of LANES) { const x = k * PITCH; for (let i = -3; i <= 3; i++) { const s = new THREE.Shape([[0, 0.15], [0.026, 0], [0, 0.035], [-0.026, 0]].map(p => new THREE.Vector2(...p))); flat(new THREE.ShapeGeometry(s), x + i * 5 * B, -(3.75 + (3 - Math.abs(i)) * 0.36)); } for (const b of [3, 5, 8, 11, 14]) for (const s of [-1, 1]) flat(new THREE.CircleGeometry(0.0095, 12), x + s * (20 - b) * B, -2.1); for (const z of [0.09, 3.66, 4.57]) for (let i = -3; i <= 3; i++) flat(new THREE.CircleGeometry(0.0125, 12), x + i * 5 * B, z); }
  flat(new THREE.PlaneGeometry(WALL * 2, 0.024), 0, 0.004); A.marks = new THREE.MeshBasicMaterial({ color: 0x3b1a0a, transparent: true, opacity: 0.88, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); const mm = new THREE.Mesh(mergeGeometries(marks), A.marks); mm.renderOrder = 2; scene.add(near(mm));
  // ---- gutters, capping, the pits ----
  { const k = new Kit(), GW = GUT / 2, gut = new THREE.CylinderGeometry(GW, GW, TAIL, 10, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, -0.62, 1), cap = PITCH - LANE_W - 2 * GUT;
    for (const l of LANES) for (const s of [-1, 1]) k.add(gut, '#565b66', l * PITCH + s * (LANE_W / 2 + GW), 0.002, -TAIL / 2); const g = near(k.mesh(lam({ vertexColors: true, side: THREE.DoubleSide }))); scene.add(g);
    for (let l = -4.5; l <= 4.5; l++) { const x = l * PITCH; k.soft(cap, 0.12, TAIL - 0.1, '#7a5231', x, -0.03, -TAIL / 2 - 0.05, 0.02); k.box(cap + 0.02, 1.7, 2.6, '#26262c', x, 0.85, MASK - 1.35); }
    k.box(WALL * 2, 2.2, 0.1, '#17171c', 0, 0.8, -TAIL - 1.2); k.box(WALL * 2, 0.06, 2.6, '#202026', 0, 1.32, MASK - 1.35); k.box(WALL * 2, 0.05, 1.2, '#0c0c10', 0, -0.3, -TAIL - 0.6); scene.add(near(k.mesh(paint)));
    const lines = new Kit(), mine = new Kit(); for (let l = -4.5; l <= 4.5; l++) for (const s of [-1, 1]) (Math.abs(l + s * 0.5) < 0.1 ? mine : lines).box(0.018, 0.016, TAIL - 1.4, '#ffffff', l * PITCH + s * (cap / 2 - 0.012), 0.034, -(TAIL - 1.4) / 2 - 0.05);
    A.neon = new THREE.MeshBasicMaterial({ color: 0x6b4a30 }); A.neonMine = new THREE.MeshBasicMaterial({ color: 0x6b4a30 }); scene.add(lines.mesh(A.neon), near(mine.mesh(A.neonMine)));
    k.box(9 * PITCH - 0.7, 0.05, 0.05, '#fff6e0', 0, 0.68, MASK - 0.09); A.front = new THREE.Group(); A.front.add(k.mesh(lit)); scene.add(A.front); }
  // ---- mural, with its reflection ----
  const art = tex(mural()), wall = new THREE.Mesh(new THREE.PlaneGeometry(9 * PITCH, 1.56), A.mural = new THREE.MeshBasicMaterial({ map: art })); wall.position.set(0, 0.64 + 0.78, MASK); const flip = wall.clone(); flip.material = A.muralFlip = new THREE.MeshBasicMaterial({ map: art }); flip.position.y *= -1; flip.scale.y = -1; A.front.add(wall); scene.add(flip);
  // ---- hall ----
  { const k = new Kit(), side = tex(sweeps(), { wrapS: THREE.RepeatWrapping, repeat: new THREE.Vector2(2, 1) }); A.walls = lam({ map: side }); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(BACK + TAIL + 1, 3.0), A.walls); w.position.set(s * WALL, 1.5, (BACK - TAIL - 1) / 2); w.rotation.y = -s * Math.PI / 2; scene.add(w); }
    k.box(WALL * 2, 2.0, 0.1, '#6b3040', 0, 3.2, MASK - 0.02); for (const s of [-1, 1]) k.box(0.1, 1.4, BACK + TAIL + 1, '#6b3040', s * WALL, 3.7, (BACK - TAIL - 1) / 2); k.box(WALL * 2, 4.4, 0.1, '#8a3450', 0, 2.2, BACK);
    k.box(WALL * 2, 0.1, TAIL + 3, '#b79a80', 0, CEIL + 0.06, -TAIL / 2 + 1.5); k.box(WALL * 2, 0.1, BACK - 3, '#8f7a86', 0, 4.25, (BACK + 3) / 2); k.box(WALL * 2, 0.75, 0.08, '#4a2a18', 0, 3.88, 3); for (let i = -4; i <= 4; i++) k.box(0.07, 0.09, TAIL + 3, '#6e503c', i * PITCH, CEIL, -TAIL / 2 + 1.5);
    // steps, seats and tables
    k.box(WALL * 2, 0.012, 0.09, '#caa24a', 0, 0.006, 4.9); for (const p of [-3, -1, 1, 3]) { const x = p * PITCH + PITCH / 2 - (p > 0 ? PITCH : 0) + (p > 0 ? 0.3 : -0.3), c = p % 4 === 1 || p === -3 ? '#d9482b' : '#0f8785'; for (const s of [-1, 1]) { k.soft(0.62, 0.2, 2.2, c, x + s * 1.2, 0.4, 6.7, 0.07); k.soft(0.2, 0.62, 2.2, c, x + s * 1.48, 0.72, 6.7, 0.08); k.box(0.5, 0.3, 2.0, '#22181a', x + s * 1.2, 0.15, 6.7); } k.soft(2.0, 0.2, 0.62, c, x, 0.4, 7.95, 0.07); k.soft(2.6, 0.62, 0.2, c, x, 0.72, 8.24, 0.08); k.box(1.9, 0.3, 0.5, '#22181a', x, 0.15, 7.95); k.tube(0.04, 0.7, '#8c8f96', x, 0.35, 6.7); k.tube(0.42, 0.04, C.cream, x, 0.72, 6.7, 0, 0, 0.42, 24); k.tube(0.24, 0.02, '#6b6e75', x, 0.01, 6.7, 0, 0, 0.24, 20); for (const [a, b, q] of [[-0.18, 0.1, '#e33b3b'], [0.16, -0.12, '#f7f3e8'], [0.05, 0.22, '#e33b3b']]) k.tube(0.03, 0.13, q, x + a, 0.805, 6.7 + b, 0, 0, 0.04, 10); }
    // the counter and the shoes behind it
    k.soft(6.4, 1.05, 0.7, '#7a4526', -3.2, 0.52, 9.4, 0.04); k.soft(6.7, 0.07, 0.9, '#efe2c8', -3.2, 1.08, 9.4, 0.03); for (let i = 0; i < 8; i++) k.box(0.5, 0.8, 0.02, i % 2 ? C.teal : C.orange, -5.95 + i * 0.785, 0.52, 9.04);
    for (let r = 0; r < 5; r++) { k.box(6.2, 0.03, 0.34, '#c79b66', -3.2, 1.0 + r * 0.3, 10.78); if (r < 4) for (let i = 0; i < 25; i++) for (const s of [-1, 1]) { const x = -6.1 + i * 0.24 + s * 0.045; k.box(0.075, 0.07, 0.24, ['#c8333b', '#f3efe4', '#2557a8', '#1f8d74'][(i + r) % 4], x, 1.055 + r * 0.3, 10.74); } } k.box(0.04, 1.25, 0.34, '#c79b66', -6.3, 1.6, 10.78); k.box(0.04, 1.25, 0.34, '#c79b66', -0.1, 1.6, 10.78);
    k.soft(0.5, 0.34, 0.3, '#23252c', -1.4, 1.28, 9.4, 0.04);
    // arcade machines
    [['#2b2f8f', '#36e0ff'], ['#8f2b4a', '#ffd23c'], ['#1f7a4d', '#ff6ad5'], ['#6a2b8f', '#7dff6a']].forEach(([c], i) => { const x = 2.6 + i * 1.05; k.box(0.78, 1.0, 0.8, c, x, 0.5, 10.45); k.box(0.78, 0.95, 0.5, c, x, 1.42, 10.65); k.box(0.82, 0.12, 0.44, '#15151b', x, 1.0, 10.1, 0, 0.3); k.box(0.78, 0.24, 0.62, '#15151b', x, 1.92, 10.55); for (const s of [-1, 0, 1]) k.tube(0.022, 0.03, ['#ff4040', '#ffd23c', '#40c0ff'][s + 1], x + 0.1 + s * 0.09, 1.085, 10.06, 0.3); k.tube(0.012, 0.1, '#ddd', x - 0.2, 1.11, 10.08); k.add(new THREE.SphereGeometry(0.03, 10, 8), '#ff3030', x - 0.2, 1.17, 10.07); });
    // racks for the house balls
    for (const s of [-1, 1]) for (let r = 0; r < 3; r++) { const x = s * (WALL - 0.32 - (2 - r) * 0.12), y = 0.35 + r * 0.36; k.box(0.05, 0.05, 3.4, '#3a3d46', x - 0.1, y, 2.6); k.box(0.05, 0.05, 3.4, '#3a3d46', x + 0.1, y, 2.6); for (const e of [-1.7, 0, 1.7]) k.box(0.3, y, 0.06, '#26282f', x, y / 2, 2.6 + e); }
    for (const p of [-3, -1, 1, 3]) { const x = p * PITCH + (p > 0 ? -0.72 : 0.72); k.tube(0.01, 1.3, '#15151b', x, 3.6, 6.7); k.add(new THREE.CylinderGeometry(0.1, 0.34, 0.24, 20, 1, true), C.orange, x, 2.9, 6.7); }
    const hall = k.mesh(lam({ vertexColors: true, side: THREE.DoubleSide })); scene.add(hall);
    // lamps
    for (let z = -HEAD + 1.2; z < 3; z += 0.01) if (Math.abs(((z % LAMP) + LAMP) % LAMP - LAMP / 2) < 0.005) k.box(WALL * 2 - 2, 0.03, 0.2, '#fff4de', 0, CEIL - 0.01, z); for (const z of [LAMP * 1.5, LAMP * 2.5]) for (let i = -4; i <= 4; i++) k.tube(0.16, 0.02, '#fff0d4', i * 2, 4.19, z, 0, 0, 0.16, 18); for (const p of [-3, -1, 1, 3]) k.add(new THREE.SphereGeometry(0.075, 12, 10), '#fff0c8', p * PITCH + (p > 0 ? -0.72 : 0.72), 2.85, 6.7); A.lamps = k.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })); scene.add(A.lamps);
    const screen = tex(canvas(512, 128, g => ['PIN QUEST', 'LANE RACER', 'BUG BLASTER', 'DISCO DOG'].forEach((n, i) => { const c = ['#36e0ff', '#ffd23c', '#ff6ad5', '#7dff6a'][i]; g.fillStyle = '#07070f'; g.fillRect(i * 128, 0, 128, 128); g.fillStyle = c; g.font = '900 20px Arial'; g.textAlign = 'center'; g.fillText(n, i * 128 + 64, 34, 118); for (let q = 0; q < 26; q++) g.fillRect(i * 128 + 12 + Math.floor(rnd() * 13) * 8, 50 + Math.floor(rnd() * 8) * 8, 7, 7); }))), sm = new THREE.MeshBasicMaterial({ map: screen }); for (let i = 0; i < 4; i++) { const g = new THREE.PlaneGeometry(0.62, 0.55), u = g.attributes.uv; for (let q = 0; q < 4; q++) u.setX(q, (u.getX(q) + i) / 4); const m = new THREE.Mesh(g, sm); m.position.set(2.6 + i * 1.05, 1.45, 10.39); m.rotation.set(0, Math.PI, 0); scene.add(m); }
    const sign = (s, c, w, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.1875), new THREE.MeshBasicMaterial({ map: glowText(s, c), transparent: true, depthWrite: false })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); }; sign('Head Pin Lanes', '#ff4f9a', 4.6, -3.2, 3.1, BACK - 0.07, Math.PI); sign('Games', '#36e0ff', 2.6, 4.2, 2.75, BACK - 0.07, Math.PI); sign('Snacks & Shoes', '#ffc13c', 2.6, -WALL + 0.06, 2.55, 7.2, Math.PI / 2); sign('Good times', '#7dff6a', 2.4, WALL - 0.06, 2.55, 7.2, -Math.PI / 2); }
  // ---- house balls ----
  const shine = o => new THREE.MeshStandardMaterial({ roughness: 0.14, metalness: 0, envMap: A.env, envMapIntensity: 0.55, ...o });
  { const spare = new THREE.InstancedMesh(new THREE.SphereGeometry(BALL_R, 16, 12), shine({ roughness: 0.2 }), 120), M = new THREE.Matrix4(); let n = 0; for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 14; i++) { if (rnd() < 0.12) continue; spare.setMatrixAt(n, M.makeTranslation(s * (WALL - 0.32 - (2 - r) * 0.12), 0.35 + r * 0.36 + 0.09, 1.05 + i * 0.236)); spare.setColorAt(n++, new THREE.Color(['#d8283c', '#1d5fe0', '#19a974', '#ff8a1f', '#7a2be0', '#15161c', '#ff5fa2', '#0fa3b1'][Math.floor(rnd() * 8)])); }
    // and on the ball returns of the other lanes
    for (const p of [-2, 1, 2].map(q => (q * 2 + 0.5 - (q > 0 ? 0 : 0)) * PITCH).concat(-1.5 * PITCH)) for (let i = 0; i < 4; i++) { spare.setMatrixAt(n, M.makeTranslation(p, 0.735, 1.95 + i * 0.24)); spare.setColorAt(n++, new THREE.Color(['#1d5fe0', '#ff8a1f', '#15161c', '#d8283c', '#19a974'][Math.floor(rnd() * 5)])); } spare.count = n; scene.add(spare); }
  // ---- ball returns ----
  { const k = new Kit(); for (const p of [-1.5, 0.5, 2.5, 4.4, -3.5]) { const x = p * PITCH; k.soft(0.34, 0.5, 1.7, '#2a2d36', x, 0.25, 2.35, 0.1); k.soft(0.42, 0.1, 1.86, '#d9482b', x, 0.55, 2.35, 0.05); for (const s of [-1, 1]) k.tube(0.013, 1.5, '#dfe3ea', x + s * 0.085, 0.655, 2.4, Math.PI / 2); for (const e of [-0.72, 0.72]) k.tube(0.012, 0.1, '#dfe3ea', x + 0.085, 0.6, 2.4 + e), k.tube(0.012, 0.1, '#dfe3ea', x - 0.085, 0.6, 2.4 + e); k.add(new THREE.SphereGeometry(0.24, 22, 14, 0, 7, 0, Math.PI / 2).scale(0.9, 1.25, 1.1), '#d9482b', x, 0.58, 1.62); k.add(new THREE.CircleGeometry(0.125, 22), '#08080c', x, 0.735, 1.892, -0.25); k.box(0.3, 0.03, 0.02, '#f5dfbb', x, 0.62, 3.29); } scene.add(k.mesh(lam({ vertexColors: true, side: THREE.DoubleSide }))); }
  A.rack = { x: 0.5 * PITCH, y: 0.755, z0: 1.98, gap: 0.236 };
  // ---- pins ----
  const pinTex = pinTexture(); A.pinMat = shine({ map: pinTex, roughness: 0.22, envMapIntensity: 0.35 }); A.pins = new THREE.InstancedMesh(pinGeometry(34, 22), A.pinMat, 10); A.others = new THREE.InstancedMesh(pinGeometry(13, 8), A.pinMat, 80);
  for (const m of [A.pins, A.others]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const f = new THREE.InstancedMesh(m === A.pins ? pinGeometry(20, 14) : m.geometry, A.pinMat, m.count); f.instanceMatrix = m.instanceMatrix; f.scale.y = -1; f.frustumCulled = false; scene.add(m, f); if (m === A.pins) near(m), near(f); }
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1); let o = 0; A.slot = {}; for (const l of LANES) if (l) { A.slot[l] = o; for (const [x, z] of SPOTS) A.others.setMatrixAt(o++, M.makeTranslation(l * PITCH + x, 0, z)); }
  // ---- soft shadows under pins, balls and people ----
  const soft = tex(canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(0.45, 'rgba(0,0,0,.3)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })); A.blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 110); A.blobs.frustumCulled = false; A.blobs.renderOrder = 3; scene.add(near(A.blobs)); for (let i = 0; i < 110; i++) A.blobs.setMatrixAt(i, M.makeScale(0, 0, 0)); o = 20; for (const l of LANES) if (l) for (const [x, z] of SPOTS) A.blobs.setMatrixAt(o++, M.compose(P.set(l * PITCH + x, 0.003, z), Q.identity(), new THREE.Vector3(0.21, 1, 0.21)));
  A.blob = (i, x, z, s, y = 0.003) => { A.blobs.setMatrixAt(i, M.compose(P.set(x, y, z), Q.identity(), ONE.set(s, 1, s))); ONE.set(1, 1, 1); A.blobs.instanceMatrix.needsUpdate = true; };
  // ---- balls you can bowl ----
  A.makeBall = i => { const b = BALLS[i], m = new THREE.Mesh(sphere, shine({ map: ballTexture(b.a, b.b), roughness: 0.08, envMapIntensity: 0.75 })), h = new THREE.Mesh(holes, lit); m.add(h); m.userData.i = i; return near(m); };
  A.balls = BALLS.map((b, i) => { const m = A.makeBall(i), r = near(new THREE.Group()); m.position.set(A.rack.x, A.rack.y, A.rack.z0 + i * A.rack.gap); m.rotation.set(0.5 + rnd(), rnd() * 6, rnd()); m.updateMatrix(); m.userData.home = { p: m.position.clone(), q: m.quaternion.clone() }; r.scale.y = -1; const f = new THREE.Mesh(sphere, m.material); r.add(near(f)); r.visible = false; m.userData.flip = f; m.userData.flipBox = r; scene.add(m, r); return m; });
  // ---- the machine: a bar that sweeps and a plate that sets the pins ----
  const bar = () => { const k = new Kit(); k.soft(LANE_W + GUT * 1.6, 0.2, 0.05, '#20242e', 0, 0, 0, 0.02); k.box(LANE_W + GUT * 1.2, 0.03, 0.054, C.orange, 0, 0.055, 0); for (const s of [-1, 1]) k.box(0.05, 0.9, 0.04, '#8b909b', s * (LANE_W / 2 + GUT * 0.6), 0.5, -0.02); const g = new THREE.Group(); g.add(k.mesh(paint)); const t = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.1), A.barText ??= new THREE.MeshBasicMaterial({ transparent: true, map: tex(canvas(512, 64, q => { q.fillStyle = C.cream; q.font = 'italic 900 50px "Arial Black", Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('HEAD PIN', 256, 34); })) })); t.position.set(0, -0.025, 0.028); g.add(t); near(g); scene.add(g); return g; };
  A.sweep = bar(); A.sweeps = { [-1]: bar(), 1: bar() }; for (const l of [-1, 1]) A.sweeps[l].position.set(l * PITCH, 1, -HEAD + 0.42);
  { const k = new Kit(); k.soft(LANE_W + 0.1, 0.05, 1.05, '#343944', 0, 0.09, -HEAD - 0.4, 0.02); for (const [x, z] of SPOTS) k.tube(0.052, 0.09, '#d7dbe2', x, 0.03, z, 0, 0, 0.04, 14); k.box(0.1, 1.2, 0.5, '#8b909b', 0, 0.7, -HEAD - 0.4); A.deck = near(k.mesh(paint)); scene.add(A.deck); }
  // ---- bumpers ----
  { const k = new Kit(); for (const s of [-1, 1]) { k.tube(0.021, TAIL - 1.5, '#ffffff', s * (LANE_W / 2 + 0.03), 0.1, -(TAIL - 1.5) / 2 - 0.2, Math.PI / 2); for (let i = 0; i < 8; i++) k.tube(0.01, 0.14, '#9aa0ab', s * (LANE_W / 2 + 0.045), 0.03, -0.8 - i * 2.3); } A.bumpers = k.mesh(paint); A.bumpers.position.y = -0.3; A.bumpers.visible = false; scene.add(near(A.bumpers)); }
  // ---- screens over the lanes ----
  A.score = canvas(1280, 512, () => {}); A.scoreTex = tex(A.score, { generateMipmaps: true }); A.view = new THREE.WebGLRenderTarget(640, 400, { samples: 4 }); A.view.texture.generateMipmaps = false;
  const S = A.screens = new THREE.Group(), frame = new Kit(); frame.soft(2.3, 0.96, 0.08, '#15161c', -0.72, 0, -0.05, 0.03); frame.soft(1.44, 0.96, 0.08, '#15161c', 1.19, 0, -0.05, 0.03); for (const x of [-1.5, 0.1, 1.2]) frame.tube(0.02, 0.8, '#6b6e75', x, 0.85, -0.06); S.add(frame.mesh(paint)); const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.88), new THREE.MeshBasicMaterial({ map: A.scoreTex })); sheet.position.x = -0.72; const cam = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.844), new THREE.MeshBasicMaterial({ map: A.view.texture })); cam.position.x = 1.19; A.camScreen = cam; S.add(sheet, cam); S.position.set(-0.1, 2.72, -4.6); S.rotation.x = 0.17; scene.add(S);
  A.pinCam = new THREE.PerspectiveCamera(31, 1.6, 0.1, 30); A.pinCam.position.set(0, 1.75, -HEAD + 2.5); A.pinCam.lookAt(0, 0.1, -HEAD - 0.42); A.pinCam.layers.set(NEAR); A.pinCam.updateMatrixWorld();
  { const other = tex(canvas(768, 640, (g) => { for (let r = 0; r < 2; r++) { const Y = r * 320; g.fillStyle = '#0c1a33'; g.fillRect(0, Y, 768, 320); g.fillStyle = r ? C.orange : C.teal; g.fillRect(0, Y, 768, 52); g.fillStyle = '#fff'; g.font = '900 34px Arial'; g.textBaseline = 'middle'; g.fillText(r ? 'FRIDAY LEAGUE' : 'OPEN BOWLING', 20, Y + 28); (r ? ['The Split Ends', 'Gutter Done', 'Pin Pals', 'Alley Cats'] : ['Mick', 'Jules', 'Priya', 'Deano']).forEach((n, i) => { const y = Y + 84 + i * 60; g.fillStyle = i % 2 ? '#14284a' : '#1a3158'; g.fillRect(12, y - 26, 744, 54); g.fillStyle = '#fff'; g.font = '700 28px Arial'; g.fillText(n, 24, y); for (let f = 0; f < 7; f++) { g.fillStyle = '#ffffff22'; g.fillRect(262 + f * 56, y - 20, 50, 42); g.fillStyle = '#ffe08a'; g.font = '700 22px Arial'; g.fillText(['X', '9/', '8-', '72', 'X', '6/', '9-'][Math.floor(rnd() * 7)], 272 + f * 56, y); } g.fillStyle = '#fff'; g.font = '900 30px Arial'; g.fillText(String(84 + Math.floor(rnd() * 90)), 676, y); }); } })), om = new THREE.MeshBasicMaterial({ map: other }), k = new Kit();
    for (const l of [-4, -3, -2, 2, 3, 4]) { const g = new THREE.PlaneGeometry(1.4, 0.58), u = g.attributes.uv; for (let q = 0; q < 4; q++) u.setY(q, u.getY(q) / 2 + (l % 2 ? 0.5 : 0)); const m = new THREE.Mesh(g, om); m.position.set(l * PITCH + (l > 0 ? 0.35 : -0.35), 2.74, -4.6); m.rotation.x = 0.17; scene.add(m); k.soft(1.48, 0.66, 0.07, '#15161c', m.position.x, 2.74, -4.645, 0.03, 0, 0.17); for (const s of [-0.5, 0.5]) k.tube(0.015, 0.7, '#6b6e75', m.position.x + s, 3.3, -4.7); } scene.add(k.mesh(paint)); }
  // ---- confetti for the big ones ----
  { const n = 160, g = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.035, 0.02), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n), bits = Array.from({ length: n }, () => ({ t: 99 })); for (let i = 0; i < n; i++) g.setColorAt(i, new THREE.Color([C.orange, C.teal, C.mustard, '#ff5fa2', '#ffffff'][i % 5])); g.frustumCulled = false; g.visible = false; scene.add(g); const E = new THREE.Euler();
    A.confetti = (x, y, z) => { g.visible = true; for (const b of bits) Object.assign(b, { t: -Math.random() * 0.5, x: x + (Math.random() - 0.5) * 2.4, y: y + Math.random() * 0.6, z: z + (Math.random() - 0.5) * 2, vx: (Math.random() - 0.5) * 1.2, vy: Math.random() * 1.4, a: Math.random() * 6, w: 3 + Math.random() * 8 }); };
    A.flutter = dt => { if (!g.visible) return; let on = 0; bits.forEach((b, i) => { b.t += dt; if (b.t > 0 && b.y > 0.01) { b.vy = Math.max(-0.95, b.vy - 3 * dt); b.x += (b.vx + Math.sin(b.t * 4 + b.a) * 0.4) * dt; b.y += b.vy * dt; b.a += b.w * dt; } const s = b.t > 5 || b.t < 0 ? 0 : 1; on += b.t < 5; g.setMatrixAt(i, M.compose(P.set(b.x, Math.max(0.01, b.y), b.z), Q.setFromEuler(E.set(b.y > 0.02 ? b.a : 1.57, b.a * 0.7, 0)), ONE.set(s, s, s))); }); ONE.set(1, 1, 1); g.instanceMatrix.needsUpdate = true; g.visible = on > 0; }; }
  // ---- neighbours' throws, recorded from the same physics ----
  A.tapes = await fetch(new URL('./tapes.bin', import.meta.url)).then(r => r.arrayBuffer()).then(b => { const d = new Int16Array(b), out = []; let i = 1; for (let k = 0; k < d[0]; k++) { const n = d[i++], down = d[i++]; out.push({ n, down, d: d.subarray(i, i + n * 77) }); i += n * 77; } return out; }).catch(() => []);
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), read = (d, i, p, q) => { p.set(d[i] / 1000, d[i + 1] / 1000, d[i + 2] / 1000); q.set(d[i + 3], d[i + 4], d[i + 5], d[i + 6]).normalize(); };
  A.play = (tape, t, lane, ball) => { const f = Math.min(tape.n - 1.001, Math.max(0, t * 30)), a = Math.floor(f), k = f - a; for (let i = 0; i < 11; i++) { read(tape.d, a * 77 + i * 7, p1, q1); read(tape.d, a * 77 + 77 + i * 7, p2, q2); p1.lerp(p2, k); q1.slerp(q2, k); p1.x += lane * PITCH; if (!i) { ball.position.copy(p1); ball.quaternion.copy(q1); ball.visible = p1.z > -TAIL - 0.9; A.blob(18 + (lane > 0), p1.x, p1.z, p1.z > -TAIL && p1.y > 0.09 ? 0.34 : 0); } else { A.others.setMatrixAt(A.slot[lane] + i - 1, M.compose(p1, q1, ONE)); A.blob(20 + A.slot[lane] + i - 1, p1.x, p1.z, p1.y > -0.05 && p1.y < 0.12 ? 0.21 : 0); } } A.others.instanceMatrix.needsUpdate = true; };
  A.reset = (lane, y = 0) => { SPOTS.forEach(([x, z], i) => { A.others.setMatrixAt(A.slot[lane] + i, M.makeTranslation(lane * PITCH + x, y, z)); A.blob(20 + A.slot[lane] + i, lane * PITCH + x, z, y < 0.1 ? 0.21 : 0); }); A.others.instanceMatrix.needsUpdate = true; };
  A.showPins = lane => { A.pins.count = lane.pins.length; lane.pins.forEach((p, i) => { const t = p.body.translation(), q = p.body.rotation(); A.pins.setMatrixAt(i, M.compose(P.set(t.x, t.y, t.z), Q.set(q.x, q.y, q.z, q.w), ONE)); A.blob(i, t.x, t.z, t.y > -0.05 && t.y < 0.15 && Math.abs(t.x) < LANE_W / 2 && t.z > -TAIL ? 0.21 : 0); }); for (let i = lane.pins.length; i < 10; i++) A.blob(i, 0, 0, 0); A.pins.instanceMatrix.needsUpdate = true; const s = lane.sweep.translation(); A.sweep.position.set(0, s.y, s.z); A.deck.position.y = 0.385 + (lane.job ? lane.job.deck : 1) * 0.78; };
  // Lights up, or lights down and glowing.
  A.glow = on => { A.on = on; A.u.uGlow.value = on ? 1 : 0; sky.intensity = on ? 0.75 : 2.5; sky.color.set(on ? 0x8f7bff : 0xfff3e0); sky.groundColor.set(on ? 0x2a1450 : 0x9a7a5a); sun.intensity = on ? 0.45 : 1.5; sun.color.set(on ? 0x8fb4ff : 0xfff1dc); A.pinMat.emissive.set(on ? 0x8fa8ff : 0); A.pinMat.emissiveMap = on ? pinTex : null; A.pinMat.emissiveIntensity = on ? 0.75 : 1; A.pinMat.envMapIntensity = on ? 0.12 : 0.35; A.pinMat.needsUpdate = true; for (const m of [A.mural, A.muralFlip]) m.color.set(on ? 0xa7a0ff : 0xffffff); A.lamps.material.color.set(on ? 0x3a2370 : 0xffffff); A.marks.color.set(on ? 0x6dffd8 : 0x3b1a0a); A.black.color.set(on ? 0x05030c : 0x100a08); scene.background.set(on ? 0x05030c : 0x120c0a); for (const b of A.balls) b.material.emissive.set(on ? BALLS[b.userData.i].a : 0).multiplyScalar(on ? 0.35 : 0); };
  const n1 = new THREE.Color(), base = new THREE.Color(0x6b4a30);
  A.tick = dt => { const t = A.u.uTime.value += dt; A.u.uFlash.value = Math.max(0, A.u.uFlash.value - dt * 0.45); const f = A.u.uFlash.value; n1.setHSL((t * 0.05 + 0.55) % 1, 1, 0.6); A.neon.color.copy(A.on ? n1 : base); A.neonMine.color.copy(A.on ? n1 : base); if (f > 0) A.neonMine.color.lerp(n1.setHSL((t * 1.7) % 1, 1, 0.65), Math.min(1, f * 1.5) * (0.6 + 0.4 * Math.sin(t * 22))); const y = A.bumpersUp ? 0 : -0.3; A.bumpers.position.y += (y - A.bumpers.position.y) * Math.min(1, dt * 5); A.bumpers.visible = A.bumpers.position.y > -0.27; A.flutter(dt); };
  A.film = () => { const rt = renderer.getRenderTarget(), xr = renderer.xr.enabled; renderer.xr.enabled = false; renderer.setRenderTarget(A.view); renderer.render(scene, A.pinCam); renderer.setRenderTarget(rt); renderer.xr.enabled = xr; };
  return A;
}
export { C, canvas, tex, drawPin, drawBall };
