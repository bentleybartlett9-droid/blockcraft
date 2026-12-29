// Hartley. The fielder's body again, made tall and slim: messy dark hair with a fringe, a big grey and white hoodie, short black shorts and sandals.
import * as THREE from 'three';
import { hairCloth, LOCKS } from './tarrant.js';
import { feet, SUN } from './hartley_feet.js';
export { zesty as pose } from './zesty.js';
export const NAME = 'Hartley', KIT = { shirt: 0x5f5c5a, pants: 0x101013, trim: 0xa8141c, cap: 0x2a2a2e, ink: '' };
export const ABOUT = 'Hoodie, short shorts and sandals. Match ready.', TALL = 1.015;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), step = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
const dice = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Painted by hartley_art.js and saved.
export const paint = t => ({ ...t });
export const extra = async image => {
  const [head, leg, hair, scalp] = await Promise.all([image('hartley_head', true), image('hartley_logo'), image('tarrant_hair'), image('tarrant_scalp')]); leg.wrapS = leg.wrapT = THREE.ClampToEdgeWrapping; leg.colorSpace = THREE.NoColorSpace;
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(scalp.image, 0, 0); const px = g.getImageData(0, 0, W, H).data; scalp.dispose();
  return { head, leg, hair, hairAt: (u, v) => v < 0.44 && px[(clamp(v * W | 0, 0, H - 1) * W + clamp(u * W | 0, 0, W - 1)) * 4] > 127 };
};

// ---------- his hair ----------
// Loose, nearly straight locks. They start at the crown, fall forwards into a fringe and down over the tops of his ears.
const C = V(0, 1.7, 0.006), OVAL = V(0.077, 0.105, 0.103), CROWN = V(0.012, 1.806, -0.035);
function mop(head, isHair) {
  const P = head.geometry.attributes.position, U = head.geometry.attributes.uv, ix = head.geometry.index, R = dice(23), N = () => R() + R() - 1, a = V(), b = V(), c = V(), tri = []; let sum = 0;
  for (let i = 0; i < ix.count; i += 3) { const q = [0, 1, 2].map(k => ix.getX(i + k)), u = q.reduce((s, k) => s + U.getX(k), 0) / 3, v = q.reduce((s, k) => s + U.getY(k), 0) / 3; a.fromBufferAttribute(P, q[0]); b.fromBufferAttribute(P, q[1]); c.fromBufferAttribute(P, q[2]); const y = (a.y + b.y + c.y) / 3, z = (a.z + b.z + c.z) / 3, x = (a.x + b.x + c.x) / 3; if (y < 1.63 || (y < 1.757 && z > 0.052) || (y < 1.7 && z > 0.02) || (y < 1.69 && z > -0.03 && Math.abs(x) > 0.05) || (!isHair(u, v) && y < 1.78)) continue; sum += b.clone().sub(a).cross(c.clone().sub(a)).length(); tri.push({ q, sum }); }
  const pick = () => { const s = R() * sum, T = tri.find(t => t.sum >= s); let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } a.fromBufferAttribute(P, T.q[0]); b.fromBufferAttribute(P, T.q[1]); c.fromBufferAttribute(P, T.q[2]); return a.clone().multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v); };
  const pos = [], nor = [], uv = [], col = [], idx = [], SEG = 11, over = q => { const d = q.clone().sub(C); return Math.hypot(d.x / OVAL.x, Math.max(d.y, -0.02) / OVAL.y, d.z / OVAL.z); }, away = q => { const o = q.clone().sub(C); o.y *= step(1.64, 1.74, q.y); if (!o.y) o.y = 0.01; return o.normalize(); };
  const lock = (p, layer, fair = 0) => {
    const out = away(p), top = step(1.745, 1.79, p.y), front = step(0.0, 0.06, p.z) * step(1.735, 1.76, p.y), side = step(0.035, 0.066, Math.abs(p.x)) * (1 - top), low = step(1.7, 1.64, p.y), S = Math.sign(p.x) || 1, crown = step(0.03, 0.01, Math.hypot(p.x - CROWN.x, p.z - CROWN.z)) * top;
    const part = N() * 0.5, L = (0.05 + 0.014 * top + 0.03 * front - 0.018 * side * (1 - low) - 0.022 * low) * (0.85 + R() * 0.35), full = (1 - 0.6 * crown) * 0.003 + (1 - 0.7 * crown) * layer * (0.007 + 0.005 * top + 0.002 * side + 0.004 * front - 0.003 * low), wide = fair ? 0.0011 + R() * 0.001 : 0.0105 + R() * 0.006, k = R() * LOCKS | 0, turn = N() * (0.3 + 0.25 * front), curl = N() * 0.13, begin = 0.35 + R() * 0.25, lift = R() * R() * 0.3 * (1 - top);
    // which way it lies: out from the crown, then down; the fringe comes forward, swept a little to his left
    const flow = q => { const o = away(q), r = q.clone().sub(CROWN); r.y *= 0.3; r.normalize(); const f = step(0.02, 0.075, q.z) * step(1.7, 1.76, q.y); r.addScaledVector(V(0, -1, 0), 0.25 + (q.y < 1.77 ? 0.75 : 0)).add(V(-0.42 * f + part * f, -0.25 * f, 0.25 * f)); r.addScaledVector(o, -r.dot(o) * 0.95); return r.normalize(); };
    const line = [p.clone()], at = p.clone(), dir = flow(p).applyAxisAngle(out, turn).addScaledVector(out, (0.2 + 0.2 * R()) * (1 - crown)).normalize(), h0 = (over(p) - 1) * 0.09;
    for (let s = 1; s <= SEG; s++) { const t = s / SEG, o = away(at), h = (over(at) - 1) * 0.09 - h0 * (1 - 0.7 * t), want = full * step(0, 0.3, t) + (front ? 0.006 * step(0.4, 1, t) : 0); dir.lerp(flow(at), 0.22 * (1 - 0.6 * t)); dir.applyAxisAngle(o, curl * step(begin, begin + 0.3, t)); dir.addScaledVector(o, clamp((want - h) * 18, -0.35 - 0.5 * top, 0.5 - 0.3 * top)); const tip = step(0.62, 1, t) * lift; dir.addScaledVector(o, tip * (front ? 0.55 : 0.9)).normalize(); at.addScaledVector(dir, L / SEG); if (front && at.y < 1.694) at.y = 1.694 + (at.y - 1.694) * 0.3; line.push(at.clone()); }
    const ph = R() * 6.28, turns = 1 + R() * 1.4, big = (0.002 + 0.004 * R()) * (fair ? 0.6 : 1), i0 = pos.length / 3, shade = [0.55, 0.8, 1][Math.min(2, layer * 2 | 0)] * (0.75 + R() * 0.45), warm = fair ? 0.5 + R() * 0.5 : R() < 0.22 ? R() * 0.4 : 0, pts = line.map((q, s) => { const t = s / SEG, T = line[Math.min(SEG, s + 1)].clone().sub(line[Math.max(0, s - 1)]).normalize(), sd = V().crossVectors(T, away(q)).normalize(); return q.clone().addScaledVector(sd, Math.sin(ph + t * turns * 3) * big * step(0.1, 0.5, t)); });
    pts.forEach((q, s) => { const t = s / SEG, T = pts[Math.min(SEG, s + 1)].clone().sub(pts[Math.max(0, s - 1)]).normalize(), o = away(q), sd = V().crossVectors(T, o).normalize(), nn = V().crossVectors(sd, T).normalize(); if (nn.dot(o) < 0) nn.negate(); const m = nn.multiplyScalar(0.8).addScaledVector(o, 0.5).add(V(0, 0.15, 0)).normalize(), tone = [[0.013, 0.0095, 0.008], [0.03, 0.0205, 0.015], [0.115, 0.072, 0.04]], w0 = step(0.05, 0.6, t) * 0.8, lum = shade * (0.8 + 0.2 * step(1.62, 1.74, q.y)) * 1.35, W = wide * (1 - 0.2 * t);
      for (const e of [-1, 1]) { pos.push(q.x + sd.x * e * W, q.y + sd.y * e * W, q.z + sd.z * e * W); const v = m.clone().addScaledVector(sd, e * 0.4).normalize(); nor.push(v.x, v.y, v.z); uv.push((k + 0.5 + e * (fair ? 0.17 : 0.48)) / LOCKS, 0.004 + t * 0.985); for (let z = 0; z < 3; z++) col.push(mix(mix(tone[0][z], tone[1][z], w0), tone[2][z], warm * step(0.2, 0.7, t)) * lum); }
      if (s < SEG) idx.push(i0 + s * 2, i0 + s * 2 + 2, i0 + s * 2 + 1, i0 + s * 2 + 1, i0 + s * 2 + 2, i0 + s * 2 + 3); });
  };
  for (let i = 0; i < 300; i++) lock(pick(), 0); for (let i = 0; i < 320; i++) lock(pick(), 0.5); for (let i = 0; i < 260; i++) lock(pick(), 1); for (let i = 0; i < 260; i++) { const p = pick(); if (p.z > 0.035 && p.y > 1.745) { lock(p, 0.4 + R() * 0.7); lock(p, 0.9 + R() * 0.4); } } for (let i = 0; i < 330; i++) lock(pick(), 0.95 + R() * 0.3, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}

// ---------- the hood ----------
// Thick cloth standing up round his neck, crossed over at the front, with the rest of it hanging down his back.
function hood() {
  const A = 64, B = 18, pos = [], col = [], idx = []; for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2, f = Math.cos(a), s = Math.sin(a), fr = Math.max(0, f), bk = Math.max(0, -f);
    const lip = V(s * (0.09 + 0.01 * bk), 1.588 - 0.165 * fr ** 2.6 - 0.004 * bk, 0.0 + 0.084 * f - 0.02 * bk + 0.034 * fr ** 2), foot = V(s * (0.15 + 0.005 * bk), 1.455 - 0.07 * fr ** 2 - 0.11 * bk ** 1.5 - 0.09 * bk ** 5, -0.02 + 0.135 * f - 0.035 * bk);
    for (let j = 0; j <= B; j++) { const t = j / B, puff = Math.sin(Math.PI * Math.min(1, t * 1.05)) * (0.03 + 0.03 * bk), q = lip.clone().lerp(foot, step(0, 1, t)), o = V(s, 0.35, f).normalize(); q.addScaledVector(o, puff + 0.003 * Math.sin(a * 5 + t * 4) * t); if (j === 0) q.addScaledVector(o, -0.004), q.y -= 0.07; pos.push(q.x, q.y, q.z); const l = 0.72 + 0.28 * step(0, 0.25, t) - 0.35 * step(0.88, 1, t) - 0.13 * Math.exp(-(((t - 0.3) / 0.035) ** 2)) - 0.12 * bk * Math.exp(-((s / 0.03) ** 2)) * step(0.3, 0.4, t); col.push(l, l, l); } }
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const p = i * (B + 1) + j, q = p + B + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); { const n = g.attributes.normal; for (let j = 0; j <= B; j++) { const e = A * (B + 1) + j; const x = n.getX(j) + n.getX(e), y = n.getY(j) + n.getY(e), z = n.getZ(j) + n.getZ(e), l = Math.hypot(x, y, z) || 1; n.setXYZ(j, x / l, y / l, z / l); n.setXYZ(e, x / l, y / l, z / l); } } return g;
}
// The middle of the arm, from the shoulder to the wrist, on the standing figure. k: how far along it, in metres
const ARM = [[0.17, 1.415, -0.024], [0.25, 1.345, -0.02], [0.33, 1.275, -0.019], [0.405, 1.22, -0.014], [0.465, 1.18, 0.005], [0.51, 1.143, 0.026], [0.555, 1.08, 0.056], [0.62, 0.97, 0.105]].map(q => V(...q));
function along(x, y, z) { const p = V(x, y, z); let best = null, run = 0; for (let i = 0; i + 1 < ARM.length; i++) { const d = ARM[i + 1].clone().sub(ARM[i]), L = d.length(); d.divideScalar(L); const t = clamp(p.clone().sub(ARM[i]).dot(d), 0, L), q = ARM[i].clone().addScaledVector(d, t), e = q.distanceTo(p); if (!best || e < best.e) best = { q, e, k: run + t }; run += L; } return best; }
const legX = y => mix(0.098, 0.113, step(0.75, 0.2, y));

export function shape(g, t, gear) {
  const bones = {}, M = {}; g.traverse(n => { if (n.isBone) bones[n.name.replace(/ /g, '_').replace(/^Bip01_/, '')] = n; if (n.isMesh) M[n.material.name] = n; }); g.updateMatrixWorld(true);
  { // a long face with a clean jaw, a rounder end to the nose, and ears that stand out
    const p = M.Head.geometry.attributes.position, u = M.Head.geometry.attributes.uv; for (let i = 0; i < p.count; i++) { if (u.getY(i) > 0.76 || (u.getY(i) > 0.6 && u.getX(i) < 0.36)) continue;
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(x), front = step(0.05, 0.09, z), jaw = step(1.555, 1.6, y) * step(1.665, 1.625, y), neck = step(1.6, 1.55, y), ear = step(0.072, 0.082, ax) * step(1.62, 1.635, y) * step(1.715, 1.7, y) * step(0.045, 0.03, z);
      const nose = step(0.03, 0.02, ax) * step(0.112, 0.124, z) * step(1.63, 1.638, y) * step(1.672, 1.655, y), chin = step(1.6, 1.578, y) * step(1.54, 1.56, y) * front;
      p.setX(i, x * (1 - 0.05 * jaw * step(0.03, 0.055, ax) - 0.03 * step(1.62, 1.66, y) * step(0.045, 0.06, ax) * (1 - ear) + 0.12 * ear - 0.14 * neck + 0.05 * nose * step(0.004, 0.014, ax))); p.setY(i, y - 0.006 * chin + 0.002 * nose); p.setZ(i, z < 0.05 ? 0.005 + (z - 0.005) * (1 - 0.06 * neck) : z + 0.003 * nose + 0.003 * chin); }
    p.needsUpdate = true; M.Head.geometry.computeBoundingSphere(); }
  { // the big hoodie, short shorts and thin legs. The arms hang out to the side in this pose, from the shoulder (.19, 1.4) to the wrist
    const p = M.Kit.geometry.attributes.position, I = M.Kit.geometry.index, keep = []; for (let i = 0; i < I.count; i += 3) { const t = [0, 1, 2].map(k => I.getX(i + k)); if ((Math.min(...t.map(k => p.getY(k))) > 0.15 && Math.max(...t.map(k => p.getY(k))) > 0.16) || Math.max(...t.map(k => p.getY(k))) > 0.2) keep.push(...t); } M.Kit.geometry.setIndex(keep); /* no shoes */ for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const S = Math.sign(x) || 1, ax = Math.abs(x);
      if (y > 0.8 || ax > 0.3) {
        const torso = step(0.86, 0.95, y) * step(1.5, 1.4, y) * step(0.27, 0.19, ax), hem = Math.exp(-(((y - 0.93) / 0.07) ** 2)) * step(0.27, 0.19, ax); x *= 1 + 0.24 * torso + 0.08 * hem; z = (z - 0.01) * (1 + 0.3 * torso + 0.1 * hem) + 0.01;
        if (ax > 0.17 && y > 0.8) { const { q, k } = along(ax, y, p.getZ(i)), on = step(0.2, 0.255, ax) * step(0.533, 0.518, k); if (on > 0) { const w = V(ax, y, p.getZ(i)).sub(q), want = mix(0.086, 0.076, step(0.05, 0.4, k)) * mix(1, 0.6, step(0.455, 0.5, k)) * (1 + 0.035 * Math.sin(k * 52 + p.getZ(i) * 30)); w.multiplyScalar(mix(1, (want - (k < 0.3 && w.length() < 0.054 ? 0.006 : 0)) / Math.max(0.01, w.length()), on)); x = S * (q.x + w.x); y = q.y + w.y; z = q.z + w.z; } }
      } else if (y > 0.13) { // the shorts keep their cloth; below them, bare legs: thigh, knee, calf, ankle
          const cx = legX(y) * S, cz = mix(-0.03, 0.0, step(0.1, 0.45, y)), short = step(0.69, 0.703, y), dx = x - cx, dz = z - cz, r = Math.hypot(dx, dz) || 1e-6, a = dz / r, want = mix(0.034, 0.05, step(0.12, 0.3, y)) - 0.004 * step(0.38, 0.45, y) * step(0.56, 0.5, y) + mix(0, 0.026, step(0.46, 0.68, y)) + 0.012 * Math.max(0, -a) * Math.exp(-(((y - 0.33) / 0.085) ** 2)) - 0.004 * step(0.215, 0.195, y) + 0.005 * Math.max(0, a) * Math.exp(-(((y - 0.485) / 0.035) ** 2));
          const k = mix(want / r, 1.0, short); x = cx + dx * k; z = cz + dz * k; if (short && y < 0.76) z = cz + (z - cz) * 1.04;
        } else { const cx = legX(y) * S; const slim = Math.min(1, 0.027 / (Math.hypot(x - cx, z + 0.03) || 1e-6)); x = cx + (x - cx) * slim; z = -0.03 + (z + 0.03) * slim; y = 0.15; // tucked away inside the ankle
        }
      p.setXYZ(i, x, y, z); } p.needsUpdate = true; }
  const onto = (bone, m, slot) => { m.material.name = slot; m.updateMatrixWorld(true); bone.matrixWorld.clone().invert().multiply(m.matrixWorld).decompose(m.position, m.quaternion, m.scale); bone.add(m); };
  onto(bones.Head, new THREE.Mesh(mop(M.Head, t.hairAt), hairCloth(t.hair)), 'OwnHair');
  onto(bones.Spine2 || bones.Neck, new THREE.Mesh(hood(), new THREE.MeshLambertMaterial({ color: 0x5f5c5a, vertexColors: true, side: THREE.DoubleSide })), 'OwnHood');
  M.Kit.parent.add(feet(M.Kit, bones)); gear?.(); M.Cap?.removeFromParent();
}
// What is cloth, what is skin and what is sandal, worked out from where each bit is on the standing figure.
export function legs(m, art) { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was(s, r); s.uniforms.uArt = { value: art }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vStand;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvStand=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vStand;uniform sampler2D uArt;float bare_;const vec3 sun_=vec3(' + SUN.map(v => v.toFixed(3)) + ');').replace('vec2 pu=', `
      vec3 P=vStand;float ax=abs(P.x),along=dot(vec2(ax-.19,P.y-1.405),vec2(.755,-.656)),sleeve=step(.25,ax)*step(along,.492),hand=step(.25,ax)*step(.492,along),top=step(.885,P.y)*step(ax,.25+.02);
      vec3 grey=uShirt,pale=vec3(.76,.74,.70),knit=vec3(.93+.07*sin(P.y*1900.)*sin(P.x*1900.+P.z*1900.));float fold=.9+.1*sin(P.y*37.+sin(P.x*21.)*2.)*sin(P.x*29.+P.z*17.+P.y*11.);
      if(top+sleeve>.5&&hand<.5){vec3 cl=grey;
        if(sleeve<.5){float w=smoothstep(1.22,.93,P.y)*.13;float edge=.25-w;if(ax>edge&&P.y>.972&&P.y<1.22)cl=pale;if(P.y<.972)cl=grey*(.86+.1*step(.5,fract((P.x+P.z)*110.)));}
        else{float under=dot(vec2(ax-.19,P.y-1.405),vec2(-.656,-.755));if(along>.1&&along<.442&&under>.02-.075*smoothstep(.1,.36,along))cl=pale;if(along>.442)cl=grey*(.86+.1*step(.5,fract(atan(P.z+.03,under)*9.)));}
        diffuseColor.rgb=cl*knit*fold;
        if(sleeve<.5&&P.z>.03){vec2 q=vec2(P.x/.36+.5,(P.y-1.19)/.2);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec3 l=texture2D(uArt,vec2(q.x,1.-q.y)).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03),l.g*.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72),l.r*.9);}}}
      if(hand>.5||(P.y>1.38&&ax<.12&&mk.r+mk.g+mk.b<.5)){float l=dot(diffuseColor.rgb,vec3(.45,.4,.15));diffuseColor.rgb=mix(diffuseColor.rgb,l*vec3(1.72,1.2,1.02),.8)*sun_;}
      bare_=0.;if(ax<.3&&P.y<.885){
        if(P.y>.7){diffuseColor.rgb=uPants*(.85+.15*fold);float sd=ax-(.17+.0);if(ax>.15&&abs(P.z)<.02&&P.y<.87)diffuseColor.rgb=uTrim*.9;}
        else{bare_=1.;vec3 leg=vec3(.67,.43,.335)*(.9+.1*smoothstep(-.06,.05,P.z))*(.97+.03*sin(P.y*900.+P.x*2100.)*sin(P.x*1300.+P.z*900.));leg=mix(leg,vec3(.66,.37,.29),smoothstep(.06,.0,abs(P.y-.47))*step(0.,P.z)*.6);diffuseColor.rgb=leg*sun_;}}
      vec2 pu=P.z>.02?vec2(9.):`).replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale*(1.-.85*bare_);')); }; m.customProgramCacheKey = () => 'hartley'; m.needsUpdate = true; }
