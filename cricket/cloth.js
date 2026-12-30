// Skin, cloth and faces, for the people in every sport. The pictures and the face movements come out of the original avatars with tools/people.
import * as THREE from 'three';
import { rimmed } from './look.js';

// ---- the kit ----
// Shirt, trousers and trim are tinted through a mask, so one texture serves every team. The "folds" picture holds which way the cloth faces (red, green) and how deep in a crease it is (blue).
// What is printed on the shirt: one picture, the back above and the front below. Each is a rectangle of the kit's texture: left, top, width, height.
export const BACK = [0.36, 0.165, 0.28, 0.21], FRONT = [0.36, 0.505, 0.28, 0.14], PX = 512 / 0.28;
const vec4 = a => `vec4(${a.map(v => v.toFixed(4)).join()})`;
let knit = null;
function weave() { // a sports shirt: small round holes in rows, each row half a step along. As slopes, like the folds
  if (knit) return knit; const n = 64, d = new Uint8Array(n * n * 4), h = (x, y) => { const j = Math.floor(y / 8), dx = ((x + (j % 2) * 4) % 8 + 8) % 8 - 3.5, dy = (y % 8 + 8) % 8 - 3.5; return -Math.exp(-(dx * dx + dy * dy) / 3.2); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4; d[o] = 128 - 150 * (h(x + 1, y) - h(x - 1, y)); d[o + 1] = 128 + 150 * (h(x, y + 1) - h(x, y - 1)); d[o + 2] = 255 + 120 * h(x, y); d[o + 3] = 255; }
  knit = new THREE.DataTexture(d, n, n); knit.wrapS = knit.wrapT = THREE.RepeatWrapping; knit.magFilter = THREE.LinearFilter; knit.minFilter = THREE.LinearMipmapLinearFilter; knit.generateMipmaps = true; knit.anisotropy = 4; knit.needsUpdate = true; return knit;
}
const FOLDED = `#ifdef USE_NORMALMAP_TANGENTSPACE
  { vec3 mapN=vec3(way_*normalScale,0.);mapN.z=sqrt(max(.04,1.-min(.96,dot(mapN.xy,mapN.xy))));normal=normalize(tbn*mapN); }
#endif`;
export function kitMaterial(t, shirt, pants, trim, print) {
  const m = new THREE.MeshLambertMaterial({ map: t.body, normalMap: t.normal, side: THREE.DoubleSide });
  m.normalScale.set(1.15, 1.15);
  m.userData.u = { uMask: { value: t.mask }, uShirt: { value: new THREE.Color(shirt) }, uPants: { value: new THREE.Color(pants) }, uTrim: { value: new THREE.Color(trim) }, uPrint: { value: print }, uKnit: { value: weave() }, uDeep: { value: t.plain ? 0 : 1 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMask,uPrint,uKnit;uniform vec3 uShirt,uPants,uTrim;uniform float uDeep;vec2 way_;float worn_;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec3 mk=texture2D(uMask,vMapUv).rgb,fold_=texture2D(normalMap,vNormalMapUv).rgb;mk=clamp((mk-.5)/clamp(fwidth(mk)*1.5,.12,1.)+.5,0.,1.);worn_=min(1.,mk.r+mk.g+mk.b);way_=fold_.xy*2.-1.;
      diffuseColor.rgb*=mix(vec3(1.),uShirt,mk.r);diffuseColor.rgb*=mix(vec3(1.),uPants,mk.g);
      diffuseColor.rgb=mix(diffuseColor.rgb,uTrim*.8,mk.b);
      bool fr_=vMapUv.y>.45;vec4 pb=fr_?${vec4(FRONT)}:${vec4(BACK)};vec2 pu=(vMapUv-pb.xy)/pb.zw;vec4 pr=texture2D(uPrint,vec2(pu.x,fr_?.6+pu.y*.4:pu.y*.6));diffuseColor.rgb=mix(diffuseColor.rgb,pow(pr.rgb,vec3(2.2))*.92,pr.a*step(0.,pu.x)*step(pu.x,1.)*step(0.,pu.y)*step(pu.y,1.));
      {vec3 kn=texture2D(uKnit,vMapUv*vec2(62.,74.)).rgb;float on=min(1.,mk.r+mk.b*.7);way_+=(kn.xy*2.-1.)*on*.55;diffuseColor.rgb*=mix(1.,kn.b,on*.55);}
      diffuseColor.rgb*=mix(1.,clamp(fold_.b*1.22,0.,1.12),worn_*uDeep);`)
      .replace('#include <normal_fragment_maps>', FOLDED)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.042,.0144,.0091)*(1.-worn_);'); rimmed(s); // bare arms: the same light through the skin as the face has
  };
  return m;
}
// The name and number across the back; a badge, a maker's mark and the sponsor on the front.
export function printer() { const c = document.createElement('canvas'); c.width = 512; c.height = 640; return Object.assign(new THREE.CanvasTexture(c), { flipY: false, type: THREE.UnsignedShort4444Type, anisotropy: 8 }); } // half the memory of an ordinary picture, and there is one for every shirt
export function printShirt(paper, { ink, trim = 0x222222, name = '', number = '', sponsor = '', under = '', side = 1, badges = true }) {
  const c = paper.image, g = c.getContext('2d'), F = '"Arial Narrow", Arial, sans-serif', put = (R, y0, u, v, turn = false) => { g.save(); g.translate((u - R[0]) * PX, y0 + (v - R[1]) * PX); if (turn) g.rotate(Math.PI); g.scale(side, 1); };
  g.clearRect(0, 0, 512, 640); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink;
  put(BACK, 0, 0.5, 0.345, true); g.font = `700 54px ${F}`; g.fillText(name.toUpperCase(), 0, 9, 224); if (number !== '') { g.font = `900 192px ${F}`; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#' + new THREE.Color(trim).getHexString(); g.strokeText(String(number), 0, 146); g.fillText(String(number), 0, 146); } if (under) { g.font = `700 39px ${F}`; g.fillText(under, 0, 88, 238); } g.restore();
  if (sponsor) { put(FRONT, 384, 0.5, 0.612); g.font = `italic 900 57px ${F}`; g.fillText(sponsor, 0, 0, 270); g.restore(); }
  if (!badges) { paper.needsUpdate = true; return; }
  put(FRONT, 384, 0.565, 0.545); const badge = k => { g.beginPath(); g.moveTo(-24 * k, -27 * k); g.lineTo(0, -21 * k); g.lineTo(24 * k, -27 * k); g.lineTo(24 * k, 6 * k); g.quadraticCurveTo(20 * k, 24 * k, 0, 33 * k); g.quadraticCurveTo(-20 * k, 24 * k, -24 * k, 6 * k); g.closePath(); }; g.fillStyle = '#d8a62a'; badge(1); g.fill(); g.fillStyle = '#' + new THREE.Color(trim).getHexString(); badge(0.84); g.fill(); g.fillStyle = '#f4efdf'; for (const x of [-9, 0, 9]) g.fillRect(x - 2, -10, 4, 25); g.beginPath(); g.arc(0, -15, 4.5, 0, 7); g.fill(); g.restore();
  put(FRONT, 384, 0.436, 0.545); g.fillStyle = ink; g.beginPath(); g.moveTo(-20, 8); g.lineTo(-6, -12); g.lineTo(0, -3); g.lineTo(-7, 8); g.closePath(); g.moveTo(-1, 8); g.lineTo(13, -12); g.lineTo(20, 8); g.closePath(); g.fill(); g.restore();
  paper.needsUpdate = true;
}

const grow = (g, name, more) => { const o = g.attributes[name], q = new o.array.constructor(o.array.length + more.length); q.set(o.array); q.set(more, o.array.length); g.setAttribute(name, new THREE.BufferAttribute(q, o.itemSize, o.normalized)); };
// A turned-down collar, grown out of the edge of the shirt's neck, and part of the same mesh so it costs nothing extra to draw.
export function collar(g) {
  const A = g.attributes, P = A.position, I = g.index, key = i => [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 1e4)).join(), id = new Map(), w = []; for (let i = 0; i < P.count; i++) { const k = key(i); if (!id.has(k)) id.set(k, i); w[i] = id.get(k); }
  const E = new Map(); for (let t = 0; t < I.count; t += 3) for (let e = 0; e < 3; e++) { const a = w[I.getX(t + e)], b = w[I.getX(t + (e + 1) % 3)]; if (a === b) continue; const r = b + ',' + a; if (E.has(r)) E.delete(r); else E.set(a + ',' + b, [a, b]); }
  const next = new Map(); for (const [a, b] of E.values()) if (P.getY(a) > 1.44 && Math.abs(P.getX(a)) < 0.1) next.set(a, b);
  let loop = []; for (const s of next.keys()) { const l = []; let q = s; while (q != null && next.has(q) && !l.includes(q)) { l.push(q); q = next.get(q); } if (q === s && l.length > loop.length) loop = l; } if (loop.length < 12) return;
  const front = loop.reduce((b, i, k) => P.getZ(i) > P.getZ(loop[b]) ? k : b, 0); loop = [...loop.slice(front), ...loop.slice(0, front)];
  const at = i => new THREE.Vector3().fromBufferAttribute(P, i), len = [0]; for (let k = 0; k < loop.length; k++) len.push(len[k] + at(loop[k]).distanceTo(at(loop[(k + 1) % loop.length]))); const L = len.at(-1), mid = loop.reduce((s, i) => s.add(at(i)), new THREE.Vector3()).divideScalar(loop.length);
  const N = 34, ROWS = [[-0.004, 0.002], [0.010, 0.001], [0.0235, -0.003], [0.026, 0.0015], [0.0215, 0.0065], [0.004, 0.0125], [-0.012, 0.0175]], p = [], n = [], uv = [], si = [], sw = [], ix = [], base = P.count; // up and out from the neck edge: the stand, the roll, the fall
  const line = Array.from({ length: N + 1 }, (_, c) => { const t = (0.012 + c / N * 0.976) * L; let k = 0; while (len[k + 1] < t) k++; return at(loop[k]).lerp(at(loop[(k + 1) % loop.length]), (t - len[k]) / (len[k + 1] - len[k])); }); for (let x = 0; x < 6; x++) { const o = line.map(v => v.clone()); for (let c = 1; c < N; c++) line[c].copy(o[c]).multiplyScalar(0.5).addScaledVector(o[c - 1], 0.25).addScaledVector(o[c + 1], 0.25); }
  for (let c = 0; c <= N; c++) {
    const f = c / N, t = (0.012 + f * 0.976) * L; let k = 0; while (len[k + 1] < t) k++; const u = (t - len[k]) / (len[k + 1] - len[k]), a = loop[k], b = loop[(k + 1) % loop.length], q = line[c], near = u < 0.5 ? a : b, o = q.clone().sub(mid).setY(0).normalize(), d = Math.min(f, 1 - f), tip = Math.max(0, 1 - d / 0.11) ** 1.4, low = 1 - 0.5 * Math.max(0, 1 - d / 0.06);
    ROWS.forEach(([up, out], r) => { const fall = r > 3 ? (r - 3) / 3 : 0, v = q.clone().addScaledVector(o, out + 0.003 * fall * tip); v.y += (up > 0 ? up * low : up) - fall * 0.019 * tip; p.push(v.x, v.y, v.z); n.push(0, 1, 0); uv.push(0.362 + 0.01 * f, 0.17 + 0.004 * r); for (let x = 0; x < 4; x++) { si.push(A.skinIndex.getComponent(near, x)); sw.push(A.skinWeight.getComponent(near, x)); } });
  }
  const R = ROWS.length; for (let c = 0; c < N; c++) for (let r = 0; r + 1 < R; r++) { const a = base + c * R + r, b = a + R; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  { const V = k => new THREE.Vector3(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]), S = Array.from({ length: p.length / 3 }, () => new THREE.Vector3()); for (let t = 0; t < ix.length; t += 3) { const [a, b, c] = [ix[t] - base, ix[t + 1] - base, ix[t + 2] - base], q = V(b).sub(V(a)).cross(V(c).sub(V(a))); S[a].add(q); S[b].add(q); S[c].add(q); } const o = V((N >> 1) * R + 5).sub(mid).setY(0), flip = S[(N >> 1) * R + 5].dot(o) < 0; S.forEach((v, k) => { v.normalize(); if (flip) v.negate(); n[k * 3] = v.x; n[k * 3 + 1] = v.y; n[k * 3 + 2] = v.z; }); if (flip) for (let t = 0; t < ix.length; t += 3) [ix[t + 1], ix[t + 2]] = [ix[t + 2], ix[t + 1]]; }
  if (A.position.isInterleavedBufferAttribute) return; grow(g, 'position', p); grow(g, 'normal', n); grow(g, 'uv', uv); grow(g, 'skinIndex', si); grow(g, 'skinWeight', A.skinWeight.normalized ? sw.map(v => v * (A.skinWeight.array instanceof Uint8Array ? 255 : 65535)) : sw); g.setIndex([...I.array, ...ix]);
}

// ---- skin ----
// Which way it faces, wrinkles and all, and where it shines, are in the "face" picture. A little light gets into the shadows, as it does through real skin.
export function skin(map, face) {
  const m = new THREE.MeshPhongMaterial({ map, normalMap: face, shininess: 20, specular: 0x2c2420, emissive: 0x3a2018, emissiveMap: map }); m.normalScale.set(1.25, 1.25);
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvec2 way_;float shine_;').replace('#include <map_fragment>', '#include <map_fragment>\n{vec3 f=texture2D(normalMap,vNormalMapUv).rgb;way_=f.xy*2.-1.;shine_=f.z;}').replace('#include <normal_fragment_maps>', FOLDED).replace('#include <lights_phong_fragment>', `#include <lights_phong_fragment>
    float eye_=step(.84,vMapUv.y)*step(.2,vMapUv.x)*step(vMapUv.x,.36),lip_=smoothstep(.055,.03,abs(vMapUv.x-.5))*smoothstep(.383,.392,vMapUv.y)*smoothstep(.428,.418,vMapUv.y);
    material.specularShininess=mix(mix(12.+shine_*26.,46.,lip_),190.,eye_);material.specularColor*=mix(.25+shine_*2.6,1.,lip_)+eye_*4.5+lip_*2.2;`)
    .replace('#include <opaque_fragment>', 'float veil=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),3.5);outgoingLight+=diffuseColor.rgb*vec3(1.,.72,.6)*veil*.28;\n#include <opaque_fragment>'); rimmed(s, 0.7, 4); };
  return m;
}

// ---- faces that move ----
let moves = null; // faces.bin: how far each point of each head goes to blink, smile, shout and scowl
const loadMoves = () => moves ??= fetch(new URL('./models/faces.bin', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(Error('no faces'))).then(b => { const n = new DataView(b).getUint32(0, true); return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), data: b.slice(4 + n) }; }).catch(() => { moves = null; return null; });
export async function faceMoves(mesh, kind) { // before anything else changes the head's shape
  const f = await loadMoves(), g = mesh.geometry, q = f?.head[kind]; if (!q || q[2] !== g.attributes.position.count) return; const a = new Int16Array(f.data, q[0], q[1] * 13);
  const to = [0, 1, 2, 3].map(() => new Float32Array(q[2] * 3)); for (let r = 0; r < q[1]; r++) for (let s = 0; s < 4; s++) for (let c = 0; c < 3; c++) to[s][a[r * 13] * 3 + c] = a[r * 13 + 1 + s * 3 + c] * 1e-5;
  { // a few bits of the mouth join the top teeth to the bottom ones: they get points of their own, and the dark of the mouth, or a tooth stretches when it opens
    const U = g.attributes.uv, P = g.attributes.position, I = g.index.array.slice(), more = [], fall = i => to[2][i * 3 + 1]; let n = P.count;
    for (let t = 0; t < I.length; t += 3) { const q = [I[t], I[t + 1], I[t + 2]]; if (q.some(i => U.getY(i) < 0.6 || U.getX(i) > 0.2) || Math.max(...q.map(fall)) - Math.min(...q.map(fall)) < 0.006) continue; for (let e = 0; e < 3; e++) { more.push(q[e]); I[t + e] = n++; } }
    if (more.length) { for (const k in g.attributes) { const o = g.attributes[k], z = o.itemSize; grow(g, k, k === 'uv' ? more.flatMap((_, i) => [0.166 + 0.004 * (i % 3), 0.925 + 0.003 * (i % 2)]) : more.flatMap(i => [...o.array.slice(i * z, i * z + z)])); } g.setIndex(new THREE.BufferAttribute(I, 1)); for (let s = 0; s < 4; s++) { const v = new Float32Array(n * 3); v.set(to[s]); more.forEach((i, k) => v.set(to[s].subarray(i * 3, i * 3 + 3), (n - more.length + k) * 3)); to[s] = v; } }
  }
  g.morphAttributes.position = to.map((v, i) => Object.assign(new THREE.BufferAttribute(v, 3), { name: 'face' + i })); g.morphTargetsRelative = true; mesh.updateMorphTargets();
}
const MOODS = { cheer: t => [0, 0.75 + 0.25 * Math.sin(t * 1.7), Math.max(0, Math.sin(t * 2.3)) ** 0.6, 0], sad: () => [0.18, 0, 0, 0.95], game: () => [0.04, 0, 0, 0.6], puff: t => [0, 0, 0.16 + 0.1 * Math.sin(t * 9), 0.3], calm: t => [0, 0.16 * Math.max(0, Math.sin(t * 0.31)), 0, 0.06], shout: () => [0, 0.2, 1, 0.15] };
export class Face {
  constructor(mesh, seed = 0) { this.f = mesh?.morphTargetInfluences?.length === 4 ? mesh.morphTargetInfluences : null; this.t = seed * 1.37; this.next = 1 + seed % 3; this.v = [0, 0, 0, 0]; }
  tick(dt, mood = 'calm', much = 1) {
    if (!this.f) return; this.t += dt; const to = (MOODS[mood] || MOODS.calm)(this.t), k = Math.min(1, dt * 7); for (let i = 0; i < 4; i++) this.v[i] += (to[i] * (i === 1 || i === 2 ? much : 1) - this.v[i]) * k;
    if ((this.next -= dt) < -0.17) this.next = Math.random() < 0.15 ? 0.12 : 2 + Math.random() * 3.6; const b = this.next < 0 ? Math.sin(Math.min(1, -this.next / 0.17) * Math.PI) : 0; // a blink takes a sixth of a second
    this.f[0] = Math.max(b, 0.07 + this.v[0]); this.f[1] = this.v[1]; this.f[2] = this.v[2]; this.f[3] = this.v[3];
  }
}
