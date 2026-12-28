// Louis the French bulldog, standing up on his back legs to play. His head was carved by hand (see tools/louis.py) from soft shapes, with
// his own markings: tan dots over the eyes, tan cheeks, tan legs and paws, and chocolate everywhere else.
import * as THREE from 'three';

export const KIT = { shirt: 0x4b3d36, pants: 0x4b3d36, trim: 0x4b3d36, cap: 0xffffff, ink: '#ffffff' }, NAME = 'Louis', BARE = true; // he does not wear clothes
export const ABOUT = 'French bulldog. Big ears, bigger appetite. Best boy.', TALL = 0.9;
const S = 0.146, HEAD = new THREE.Vector3(0, 1.668, 0.052); // half the width of his face in metres, and where the middle of his eyes sits
const dice = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const paper = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };

// Short fur, seen from the side: thousands of fine strokes all lying one way. Red: how light each hair is.
let furMap = null;
const fur = () => furMap ??= (() => { const R = dice(5), c = paper(512, 512, (g, W) => { g.fillStyle = '#808080'; g.fillRect(0, 0, W, W); g.lineCap = 'round'; for (let i = 0; i < 15000; i++) { const x = R() * W, y = R() * W, l = 14 + R() * 26, a = (R() + R() - 1) * 0.34, v = 128 + (R() + R() - 1) * 118 | 0; g.strokeStyle = `rgba(${v},${v},${v},.62)`; g.lineWidth = 0.7 + R() * 1.1; for (const ox of x > W - 40 ? [0, -W] : [0]) for (const oy of y > W - 44 ? [0, -W] : [0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.sin(a) * l * 0.5 + (R() - 0.5) * 3, y + oy + l * 0.5, x + ox + Math.sin(a) * l, y + oy + l); g.stroke(); } } }); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
// Fur in a shader. p: a place on him, standing still. n: which way it faces there. Hair runs back from his nose and down his legs.
const FUR = `uniform sampler2D uFur;varying vec3 vAt;varying vec3 vOut;
float hairs(vec3 p,vec3 n,float s){vec3 w=pow(abs(n)+.001,vec3(4.));w/=w.x+w.y+w.z;return texture2D(uFur,p.zy*s).r*w.x+texture2D(uFur,p.xz*s).r*w.y+texture2D(uFur,p.xy*s).r*w.z;}`;
const BACK = 'float hairs2(vec3 p,vec3 n,float s){vec3 w=pow(abs(n)+.001,vec3(4.));w/=w.x+w.y+w.z;return texture2D(uFur,p.yz*s).r*w.x+texture2D(uFur,p.xz*s).r*w.y+texture2D(uFur,p.xy*s).r*w.z;}';

// His coat: every hair catches the light, and the edges of him glow a little, as short velvety fur does.
function coat(size = 1) { // size: how many face-widths one unit is
  const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 22, specular: 0x2a231f }); m.onBeforeCompile = s => { s.uniforms.uFur = { value: fur() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float wet;varying float vWet;varying vec3 vAt;varying vec3 vOut;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvAt=position*${size.toFixed(3)};vOut=normal;vWet=wet;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define HAIRS ${size > 1 ? 'hairs' : 'hairs2'}\nvarying float vWet;` + FUR + BACK)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 nn=normalize(vOut);float dry=1.-vWet,h1=HAIRS(vAt,nn,.62),h2=HAIRS(vAt+vec3(.37,.11,.23),nn,1.35),hh=(h1*.6+h2*.4)-.5;
      float pores=texture2D(uFur,vAt.xy*2.7).r-.5;diffuseColor.rgb*=1.+dry*hh*1.25+vWet*pores*.35;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {float b=(HAIRS(vAt,nn,.62)*.6+HAIRS(vAt+vec3(.37,.11,.23),nn,1.35)*.4)*dry;vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 gr=sign(dt)*(dFdx(b)*r1+dFdy(b)*r2)*.0032;normal=normalize(abs(dt)*normal-gr);}`)
      .replace('#include <specularmap_fragment>', 'float specularStrength=(.35+vWet*2.6+max(0.,hh)*2.2*dry);')
      .replace('#include <opaque_fragment>', 'float rim=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);outgoingLight+=diffuseColor.rgb*rim*.9*dry;\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'louis' + (size > 1); return m;
}
function unpack(B) {
  const d = new DataView(B), n = d.getUint32(0, true), f = d.getUint32(4, true), L = [...Array(6)].map((_, i) => d.getFloat32(8 + i * 4, true)); let o = 32; const q = new Uint16Array(B, o, n * 4); o += n * 8; const nn = new Int8Array(B, o, n * 4); o += n * 4; const c = new Uint8Array(B, o, n * 4); o += n * 4; const ix = new Uint16Array(B, o, f * 3), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), W = new Float32Array(n);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = L[k] + q[i * 4 + k] / 65535 * (L[k + 3] - L[k]); N[i * 3 + k] = nn[i * 4 + k] / 127; C[i * 3 + k] = (c[i * 4 + k] / 255) ** 2; } W[i] = c[i * 4 + 3] / 255; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('wet', new THREE.BufferAttribute(W, 1)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g;
}
export const extra = async (image, file) => ({ carved: unpack(await (await fetch(file('louis.bin'))).arrayBuffer()), trunk: unpack(await (await fetch(file('louis_body.bin'))).arrayBuffer()) });
const eyeArt = () => paper(512, 512, (g, W) => { // amber, darker round the outside, with fine lines running in to a big pupil
  const R = dice(9), c = W / 2; g.fillStyle = '#b8a497'; g.fillRect(0, 0, W, W); const q = g.createRadialGradient(c, c, 60, c, c, 172); q.addColorStop(0, '#4e2f12'); q.addColorStop(0.35, '#7d5121'); q.addColorStop(0.72, '#5c3816'); q.addColorStop(0.93, '#2f1c0d'); q.addColorStop(1, '#140c07'); g.fillStyle = q; g.beginPath(); g.arc(c, c, 172, 0, 7); g.fill();
  for (let i = 0; i < 420; i++) { const a = R() * 6.283, r0 = 78 + R() * 30, r1 = 110 + R() * 46; g.strokeStyle = R() < 0.55 ? `rgba(226,168,86,${0.12 + R() * 0.3})` : `rgba(40,20,8,${0.12 + R() * 0.3})`; g.lineWidth = 0.8 + R() * 1.6; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a + 0.03) * r1, c + Math.sin(a + 0.03) * r1); g.stroke(); }
  g.fillStyle = '#050407'; g.beginPath(); g.arc(c, c, 78, 0, 7); g.fill(); const w = g.createRadialGradient(c - 44, c - 62, 2, c - 44, c - 62, 30); w.addColorStop(0, '#ffffff'); w.addColorStop(0.7, '#f4f8ff'); w.addColorStop(1, '#ffffff00'); g.fillStyle = w; g.fillRect(0, 0, W, W); g.fillStyle = 'rgba(215,230,255,.35)'; g.beginPath(); g.ellipse(c + 40, c + 60, 34, 18, -0.6, 0, 7); g.fill(); });

export const paint = t => ({ ...t, eye: Object.assign(new THREE.CanvasTexture(eyeArt()), { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 }) });
const step = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };

// Fit the carved body to the cricketer's skeleton: each point moves with the nearest bits of him, on the same side.
function dress(geo, kit) {
  if (geo.getAttribute('skinIndex')) return geo; const p = geo.attributes.position, K = kit.geometry.attributes, n = p.count, J = new Uint16Array(n * 4), W = new Float32Array(n * 4), P = K.position, q = P.count, bins = new Map(), at = k => kit.skeleton.bones.findIndex(b => b.name.replace(/ /g, '_') === `Bip01_${k}_Hand`), L = at('L'), R = at('R'), key = (x, y, z) => (Math.floor(x / 0.06) + 40) * 10000 + (Math.floor(y / 0.06) + 5) * 100 + Math.floor(z / 0.06) + 20;
  for (let i = 0; i < q; i++) { const k = key(P.getX(i), P.getY(i), P.getZ(i)); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(i); }
  for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), sum = new Map(), near = [], ax = Math.abs(x); for (let r = 1; r < 4 && near.length < 6; r++) { near.length = 0; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) for (const j of bins.get(key(x + a * 0.06, y + b * 0.06, z + c * 0.06)) || []) { const X = P.getX(j); if (y < 0.86 && X * x < 0) continue; near.push([Math.hypot(X - x, P.getY(j) - y, P.getZ(j) - z), j]); } }
    near.sort((a, b) => a[0] - b[0]); for (const [d, j] of near.slice(0, 9)) { const w = 1 / (d + 0.006) ** 2; for (let k = 0; k < 4; k++) { const v = K.skinWeight.getComponent(j, k); if (v) { const b = K.skinIndex.getComponent(j, k); sum.set(b, (sum.get(b) || 0) + v * w); } } }
    if (ax > 0.565) { const k = step(0.565, 0.6, ax), all = [...sum.values()].reduce((a, b) => a + b, 0) || 1; for (const [b, w] of sum) sum.set(b, w / all * (1 - k)); const b = x > 0 ? L : R; sum.set(b, (sum.get(b) || 0) + k); } // a paw is one firm piece
    const best = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), all = best.reduce((s, b) => s + b[1], 0) || 1; best.forEach(([b, w], k) => { J[i * 4 + k] = b; W[i * 4 + k] = w / all; }); }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); return geo;
}
// g: a fielder's scene, just loaded. It is made into Louis where it stands. gear: puts his pads and gloves on, once he is the right shape
export function shape(g, t, gear) {
  const bones = {}, M = {}; g.traverse(n => { if (n.isBone) bones[n.name.replace(/ /g, '_').replace(/^Bip01_/, '')] = n; if (n.isMesh) M[n.material.name] = n; }); g.updateMatrixWorld(true);
  const kit = M.Kit, body = dress(t.trunk, kit), skin = new THREE.SkinnedMesh(body, coat(1 / S)); skin.material.name = 'OwnBody'; kit.parent.add(skin); skin.bind(kit.skeleton, kit.bindMatrix);
  kit.geometry.setIndex([]); // nothing is left of the cricketer but his bones
  const own = (bone, m, slot) => { m.traverse(n => { if (n.isMesh) n.material.name = slot; }); m.updateMatrixWorld(true); bone.matrixWorld.clone().invert().multiply(m.matrixWorld).decompose(m.position, m.quaternion, m.scale); bone.add(m); };
  const skull = new THREE.Mesh(t.carved, coat()), eye = new THREE.MeshPhongMaterial({ map: t.eye, shininess: 160, specular: 0x777777, emissive: 0xffffff, emissiveMap: t.eye, emissiveIntensity: 0.12 });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.185, 28, 18, 0, Math.PI), eye); e.position.set(s * 0.605, -0.005, 0.555); e.rotation.y = s * 0.16; skull.add(e); }
  { // whiskers, and a few long hairs over his eyes
    const R = dice(21), P = []; for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const brow = i > 11, a = brow ? [s * (0.36 + R() * 0.12), 0.36 + R() * 0.08, 0.86] : [s * (0.3 + R() * 0.3), -0.52 - R() * 0.3, 1.02 - R() * 0.12], L = brow ? 0.26 : 0.34 + R() * 0.24, d = brow ? [s * 0.35, 0.8, 0.45] : [s * (0.85 + R() * 0.2), -0.15 - R() * 0.5, 0.5 - R() * 0.5], w = 0.0055; const at = k => [a[0] + d[0] * L * k, a[1] + d[1] * L * k - 0.12 * k * k * L, a[2] + d[2] * L * k - 0.2 * k * k * L]; for (let j = 0; j < 4; j++) { const p0 = at(j / 4), p1 = at((j + 1) / 4), u = w * (1 - j / 4), v = w * (1 - (j + 1) / 4); for (const [q, o] of [[p0, -u], [p0, u], [p1, v], [p0, -u], [p1, v], [p1, -v]]) P.push(q[0], q[1] + o, q[2] + o); } }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.computeVertexNormals(); skull.add(new THREE.Mesh(b, new THREE.MeshLambertMaterial({ color: 0x2a201c, side: THREE.DoubleSide }))); }
  skull.scale.setScalar(S); skull.position.copy(HEAD); own(bones.Head, skull, 'OwnCoat');
  const claw = new THREE.MeshPhongMaterial({ color: 0x1b1614, shininess: 90, specular: 0x555555 }), nail = new THREE.ConeGeometry(0.0062, 0.026, 8).rotateX(Math.PI / 2 + 0.5);
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) { const c = new THREE.Group(); for (let i = 0; i < 4; i++) { const o = i - 1.5, m = new THREE.Mesh(nail, claw); m.position.set(o * 0.0335, 0.028, 0.192 - 0.0085 * o * o); c.add(m); } c.position.x = s * 0.117; c.rotation.y = s * 0.17; own(bones[k + '_Toe0'] || bones[k + '_Foot'], c, 'OwnClaw');
    const f = new THREE.Group(), B = [0.543, -0.784, 0.301, -0.171, 0.247, 0.953, -0.821, -0.569, 0]; for (let i = 0; i < 4; i++) { const o = i - 1.5, m = new THREE.Mesh(nail, claw), at = [0.152 - 0.0075 * o * o, o * 0.0275, 0.026], q = c => (0.588 * (c === 0) + 1.046 * (c === 1) + 0.081 * (c === 2)) + at[0] * B[c] + at[1] * B[3 + c] + at[2] * B[6 + c]; m.position.set(q(0) * s, q(1), q(2)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -0.48, 0.88), new THREE.Vector3(s * (B[0] + 0.5 * B[6]), B[1] + 0.5 * B[7], B[2]).normalize()); f.add(m); } own(bones[k + '_Hand'], f, 'OwnClaw'); }
  { // a short thick tail, down to a point
    const T = new THREE.SphereGeometry(1, 18, 16), P = T.attributes.position, n = P.count; for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), k = (1 - y) / 2, w = 0.028 * Math.sqrt(Math.max(0, 1 - y * y)) * (1.15 - 0.55 * k); P.setXYZ(i, Math.cos(Math.atan2(P.getZ(i), x)) * w, 0.03 - k * 0.19, Math.sin(Math.atan2(P.getZ(i), x)) * w * 0.85 - 0.03 * k * k); } T.computeVertexNormals(); T.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [0.07, 0.047, 0.037][i % 3]), 3)); T.setAttribute('wet', new THREE.BufferAttribute(new Float32Array(n), 1)); const tail = new THREE.Mesh(T, skin.material); tail.position.set(0, 0.99, -0.135); tail.rotation.x = 0.85; own(bones.Pelvis || bones.Spine, tail, 'OwnBody'); }
  gear?.(); for (const k of ['Head', 'Hair', 'Cap']) { M[k]?.removeFromParent(); g.traverse(n => n); }
}
export function legs() { } // nothing of the clothes to colour
