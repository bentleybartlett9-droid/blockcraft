// Bag time: two hundred on the board, and Tarrant runs on covered in white powder, yelling. The voice is Tarrant's own.
import * as THREE from 'three';
import { Player } from './players.js';
import { KIT } from './tarrant.js';
import { words } from './dogs.js';
import { stripe } from './bats.js';
import { Fx } from '../sports/fx.js';
import { STORE } from '../sports/edition.js';
export const LONG = 40, EVERY = 5, LINES = ["IT'S BAG TIME!", "WHO'S GOT THE BAG?!"];
const st = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, V = new THREE.Vector3(), rnd = (a, b) => a + Math.random() * (b - a);

// White all over the face and down the shirt. It is worked out from where each bit of him is when he stands still, so it stays put as he moves.
function powder(m, how) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() || ''; m.onBeforeCompile = (s, r) => { was?.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPow=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vPow;float ph(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float pn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(ph(i),ph(i+vec3(1,0,0)),f.x),mix(ph(i+vec3(0,1,0)),ph(i+vec3(1,1,0)),f.x),f.y),mix(mix(ph(i+vec3(0,0,1)),ph(i+vec3(1,0,1)),f.x),mix(ph(i+vec3(0,1,1)),ph(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <normal_fragment_begin>', `{float n=pn(vPow*22.)*.5+pn(vPow*61.)*.3+pn(vPow*170.)*.2,fine=pn(vPow*900.),w=0.;
      ${how === 'face' ? 'float d=length((vPow-vec3(.006,1.632,.125))*vec3(1.,.8,1.));w=smoothstep(.074,.020,d+(n-.5)*.13)*.97;w=max(w,smoothstep(.55,.63,n)*smoothstep(.02,.08,vPow.z)*.8);' : how === 'hair' ? 'w=smoothstep(.56,.74,n)*.6*smoothstep(0.,.08,vPow.z);' : 'float f=smoothstep(-.02,.07,vPow.z)*smoothstep(.86,.98,vPow.y);float d=length((vPow-vec3(.02,1.30,.12))*vec3(.9,.62,.5));w=f*smoothstep(.25,.06,d+(n-.5)*.30)*.95;w=max(w,f*smoothstep(.57,.66,n)*.8);w=max(w,smoothstep(.62,.7,n)*.45*smoothstep(.9,1.,vPow.y));'}
      w*=.78+.4*fine;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.91,.93)*(.86+.16*n),clamp(w,0.,1.));}
      #include <normal_fragment_begin>`); }; m.customProgramCacheKey = () => key + 'powder' + how; m.needsUpdate = true; return m;
}
const dusted = (m, how) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; return powder(c, how); };

function bag() { // a clear zip bag, half full
  const G = new THREE.Group(), pillow = (w, h, d, y) => { const g = new THREE.SphereGeometry(1, 18, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), Y = p.getY(i), z = p.getZ(i), sq = v => Math.sign(v) * Math.abs(v) ** 0.55; p.setXYZ(i, sq(x) * w, sq(Y) * h + y, z * d * (1 - 0.35 * Math.max(0, Y))); } g.computeVertexNormals(); return g; };
  G.add(new THREE.Mesh(pillow(0.074, 0.062, 0.03, -0.115), new THREE.MeshLambertMaterial({ color: 0xf4f6f8 })), new THREE.Mesh(pillow(0.084, 0.1, 0.035, -0.085), new THREE.MeshPhongMaterial({ color: 0xdfefff, transparent: true, opacity: 0.3, shininess: 120, specular: 0xffffff, depthWrite: false })), new THREE.Mesh(new THREE.BoxGeometry(0.162, 0.012, 0.007).translate(0, 0.006, 0), new THREE.MeshPhongMaterial({ color: 0xe23b4a, shininess: 80 }))); return G;
}
const icon = (g, k) => { g.lineWidth = k * 0.05; g.strokeStyle = '#ffffff'; g.fillStyle = '#bcd9f2'; g.beginPath(); g.roundRect(-0.2 * k, -0.24 * k, 0.4 * k, 0.5 * k, 0.05 * k); g.stroke(); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-0.17 * k, 0.02 * k); g.quadraticCurveTo(0, -0.08 * k, 0.17 * k, 0.02 * k); g.lineTo(0.17 * k, 0.22 * k); g.lineTo(-0.17 * k, 0.22 * k); g.fill(); g.fillStyle = '#e23b4a'; g.fillRect(-0.2 * k, -0.24 * k, 0.4 * k, 0.07 * k); };
// In the shop's copy the bag is his cricket bag. No powder, and no lines: he has lost it, he runs about yelling for it, and it turns up in the end.
function kitBag() {
  const G = new THREE.Group(), cloth = new THREE.MeshLambertMaterial({ color: 0x173a8c }), trim = new THREE.MeshLambertMaterial({ color: 0xffc93c }), black = new THREE.MeshLambertMaterial({ color: 0x15181f }), add = (g, m) => G.add(new THREE.Mesh(g, m)), tube = new THREE.CapsuleGeometry(0.15, 0.62, 6, 16).rotateZ(Math.PI / 2);
  add(tube, cloth); for (const x of [-0.27, 0.27]) add(new THREE.TorusGeometry(0.153, 0.016, 6, 24).rotateY(Math.PI / 2).translate(x, 0, 0), trim); add(new THREE.BoxGeometry(0.66, 0.012, 0.03).translate(0, 0.15, 0), black); add(new THREE.TorusGeometry(0.17, 0.014, 6, 18, Math.PI).translate(0, 0.12, 0), black);
  add(new THREE.CylinderGeometry(0.017, 0.017, 0.3, 10).rotateZ(Math.PI / 2).translate(-0.5, 0.03, 0.02), new THREE.MeshLambertMaterial({ color: 0xb5202f })); add(new THREE.BoxGeometry(0.2, 0.05, 0.1).translate(-0.36, 0.02, 0.02), new THREE.MeshLambertMaterial({ color: 0xe3c48c })); return G;
}
const kitIcon = (g, k) => { g.fillStyle = '#173a8c'; g.strokeStyle = '#ffffff'; g.lineWidth = k * 0.05; g.beginPath(); g.arc(0, -0.08 * k, 0.14 * k, Math.PI, 0); g.stroke(); g.beginPath(); g.roundRect(-0.3 * k, -0.1 * k, 0.6 * k, 0.32 * k, 0.12 * k); g.stroke(); g.fill(); g.fillStyle = '#ffc93c'; for (const x of [-0.17, 0.12]) g.fillRect(x * k, -0.1 * k, 0.05 * k, 0.32 * k); };
function shout() { // what is being yelled, up over the head
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.renderOrder = 8; s.visible = false; let said = '';
  s.userData.say = q => { if (q === said) return; said = q; g.clearRect(0, 0, 1024, 256); g.font = 'italic 900 118px "Arial Black",Impact,system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = '#0b1440'; g.strokeText(q, 512, 128, 970); g.fillStyle = '#fff'; g.fillText(q, 512, 128, 970); t.needsUpdate = true; }; return s;
}

// Bend right down so his nose is at a point in the world: hips and knees, back, then a step to where it lines up. k: how far into it he is.
const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), AX = new THREE.Vector3(), H = new THREE.Vector3(), K = new THREE.Vector3(), A = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3();
const spin = (b, q) => { b.parent.getWorldQuaternion(Q2); b.quaternion.premultiply(Q2).premultiply(q).premultiply(Q2.invert()); b.updateMatrixWorld(true); }, where = (b, o) => o.setFromMatrixPosition(b.matrixWorld);
function stooper(p) {
  const B = {}, find = n => { let f = null; p.root.traverse(q => { if (!f && q.isBone && q.name.replace(/ /g, '_').endsWith(n)) f = q; }); return f; }; for (const n of ['L_Thigh', 'L_Calf', 'L_Foot', 'R_Thigh', 'R_Calf', 'R_Foot', 'Bip01_Spine', 'Spine2', 'Neck', 'Bip01_Head']) B[n] = find(n);
  const m = p.meshes.find(q => q.userData.slot === 'Head'), i = m.skeleton.bones.indexOf(B.Bip01_Head), tip = new THREE.Vector3(0.004, 1.585, 0.15).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[i]); // the end of the nose, as his head sees it
  for (const n of ['L_Thigh', 'L_Calf', 'L_Foot', 'R_Thigh', 'R_Calf', 'R_Foot']) if (!p.held.some(h => h.b === B[n])) p.held.push({ b: B[n], raw: B[n].quaternion.clone() });
  const nose = o => o.copy(tip).applyMatrix4(B.Bip01_Head.matrixWorld), back = ['Bip01_Spine', 'Spine2', 'Neck', 'Bip01_Head'].map((n, j) => [B[n], [0.52, 0.42, 0.12, -0.3][j]]);
  const legs = drop => { const ankles = ['L', 'R'].map(c => [c, where(B[c + '_Foot'], new THREE.Vector3()), B[c + '_Foot'].getWorldQuaternion(new THREE.Quaternion())]); p.root.position.y -= drop; p.root.updateMatrixWorld(true);
    for (const [c, to, q] of ankles) { const T = B[c + '_Thigh'], C = B[c + '_Calf'], F = B[c + '_Foot']; where(T, H); where(C, K); where(F, A); const a = H.distanceTo(K), b = K.distanceTo(A); U.subVectors(to, H); const d = Math.min(U.length(), (a + b) * 0.998); U.normalize(); const x = (a * a - b * b + d * d) / (2 * d), y = Math.sqrt(Math.max(0, a * a - x * x)); W.set(Math.sin(p.heading), 0, Math.cos(p.heading)).addScaledVector(U, -(U.x * Math.sin(p.heading) + U.z * Math.cos(p.heading))).normalize(); const knee = U.clone().multiplyScalar(x).addScaledVector(W, y).normalize(); // knees go forwards
      spin(T, Q1.setFromUnitVectors(K.sub(H).normalize(), knee)); where(C, K); where(F, A); spin(C, Q1.setFromUnitVectors(A.sub(K).normalize(), U.subVectors(to, K).normalize())); F.parent.getWorldQuaternion(Q2); F.quaternion.copy(Q2.invert().multiply(q)); F.updateMatrixWorld(true); } };
  const start = back.map(() => new THREE.Quaternion());
  return (at, k) => { if (k <= 0) return; p.root.updateMatrixWorld(true); nose(V); const y0 = V.y, y1 = y0 + (at.y - y0) * k, drop = Math.min(0.34, Math.max(0, (1.02 - at.y) * 0.62)) * k; if (drop > 0.004) legs(drop); back.forEach(([b], j) => start[j].copy(b.quaternion)); AX.set(Math.cos(p.heading), 0, -Math.sin(p.heading)); const ax = AX.clone();
    const bend = a => { back.forEach(([b], j) => b.quaternion.copy(start[j])); p.root.updateMatrixWorld(true); back.forEach(([b, w]) => spin(b, Q1.setFromAxisAngle(ax, a * w))); return nose(V).y; }; let lo = -0.35, hi = 1.75; for (let n = 0; n < 9; n++) { const a = (lo + hi) / 2; if (bend(a) > y1) lo = a; else hi = a; } bend((lo + hi) / 2);
    const dx = (at.x - V.x) * k, dz = (at.z - V.z) * k; p.root.position.x += dx; p.root.position.z += dz; p.root.updateMatrixWorld(true); return nose(V); };
}

// o: { scene, squad, yell(which, how loud), load() gets the model }
export function buildBagTime({ scene, squad, yell, load, bat, sniff }) { // bat(): the bag bat, if that's what the player is holding
  const lostAt = () => ({ x: -9.5, z: 4 }); let found = false, p = null, on = false, t = 0, legs = [], next = 0, count = 0, puff = 0, face = null, R = 56, stop = 0, held = null, was = false, line = null, stoop = null, vape = [], kept = false; const spot = new THREE.Vector3(), out = new THREE.Vector3(), white = stripe(); white.visible = false; const sky = words(STORE ? kitIcon : icon), said = shout(), fx = STORE ? { burst() {}, tick() {} } : new Fx(scene, 200); scene.add(sky, said);
  const make = () => { if (p || !squad.assets.models.tarrant) return !!p; p = new Player(squad, 3, { kind: 'tarrant', role: 'bag', x: 0, z: 0, kit: KIT }); for (const m of p.meshes) { const s = m.userData.slot; if (STORE) continue; if (s === 'Kit') m.material = p.skin = powder(p.skin, 'shirt'); else if (s === 'Head') m.material = dusted(m.material, 'face'); else if (s === 'OwnHair') m.material = dusted(m.material, 'hair'); } p.show(false); held = STORE ? kitBag() : bag(); squad.scene.add(held); held.visible = false; return true; };
  const run = (x, z, v) => p.runTo(x, z, v, 'idle', true);
  // A ball is on its way before he has got to you: he waits beside the pitch, then comes on in when it is dead.
  const aside = () => { const s = p.pos.x < face.x ? -1 : 1, x = face.x + s * 6, z = face.z - 1.5; kept = true; p.focus = null; run(x, z, Math.max(5, Math.min(9.6, Math.hypot(x - p.pos.x, z - p.pos.z) / 2))); }, front = () => run(face.x + 1.6, face.z - 4.2, Math.min(9.4, R / 5.6));
  // Round and round the pitch, close in. While a ball is being played he goes up and down one side of it, never across.
  let way = 1; const side = () => p.pos.x < 0 ? -1 : 1, lap = busy => {
    if (busy) { const z = p.pos.z > -10 ? rnd(-19, -14) : rnd(-6, -1); run(side() * rnd(7.5, 10), z, rnd(5.4, 6.6)); return; }
    if (Math.random() < 0.16) way = -way; const a = Math.atan2(p.pos.x / 6.5, (p.pos.z + 9.5) / 15) + way * rnd(0.55, 0.95), k = rnd(0.85, 1.2); run(Math.sin(a) * 6.5 * k, -9.5 + Math.cos(a) * 15 * k, rnd(5.6, 7) * (line ? 1.25 : 1)); };
  // A line on the bag bat. He comes right up to it, wherever it's being held, and follows it if it moves.
  const DOWN = 0.75, ALONG = 1.7, UP = 0.45, close = () => { const b = bat?.(); if (!b) return null; if (white.parent !== b) b.add(white); b.updateWorldMatrix(true, false); return b; };
  const beside = (b, side) => { white.userData.at(0.5, side, spot).applyMatrix4(b.matrixWorld); let x = spot.x - face.x, z = spot.z - face.z, d = Math.hypot(x, z); if (d < 0.12) { x = 0; z = -1; d = 1; } return { x: spot.x + x / d * 0.42, z: spot.z + z / d * 0.42 }; }; // the far side of it from whoever is holding it
  const which = b => { const q = beside(b, 1); out.set(0, 0, 1).transformDirection(b.matrixWorld); return out.x * (q.x - spot.x) + out.z * (q.z - spot.z) + out.y * 0.5 >= 0 ? 1 : -1; };
  const doLine = (dt, busy) => { if (busy && line.t < DOWN + ALONG * 0.6) { line.t = line.k = 0; line.heard = false; white.userData.left(0, line.side); white.visible = true; aside(); return; } // here comes the bowler: later, then
    const b = close(); if (!b || (line.t > 0 && line.t < DOWN + ALONG && spot.distanceTo(line.was) > 1.1)) { white.visible = false; line.gone = true; return; }
    line.t += dt; const u = line.t, along = st(DOWN, DOWN + ALONG, u), k = st(0, DOWN, u) * st(DOWN + ALONG + UP, DOWN + ALONG, u), q = beside(b, line.side), go = Math.min(1, dt * 5); p.pos.x += (q.x - p.pos.x) * go; p.pos.z += (q.z - p.pos.z) * go; line.was.copy(spot);
    white.userData.at(along, line.side, spot).applyMatrix4(b.matrixWorld); p.focus = { x: spot.x, z: spot.z }; line.k = k; white.userData.left(along, line.side); white.visible = along < 0.995;
    if (u > DOWN && !line.heard) { line.heard = true; sniff(ALONG); } if (along > 0 && along < 1 && Math.random() < dt * 22) fx.burst(spot.x, spot.y, spot.z, { n: 1, color: 0xffffff, size: [0.008, 0.05], spread: 0.12, up: [0.02, 0.2], fall: 0.3, drag: 2, life: 0.5, fade: 0.6 });
    if (u > DOWN + ALONG + UP) line.gone = true; };
  const me = {
    get close() { return !!line && !line.gone && line.t > 0; }, get line() { return line; },
    get on() { return on; }, get t() { return t; }, get at() { return on ? p.pos : null; }, get man() { return p; }, sky,
    ready: () => Promise.resolve(load()).then(make),
    go(eye, r = 60) { if (!make()) { me.ready(); return false; } on = true; t = 0; next = 0.35; count = 0; puff = 0; stop = 0; was = me.home = found = false; way = Math.random() < 0.5 ? -1 : 1; R = Math.min(56, r - 4); kept = false; face = { x: eye.x, z: eye.z }; const a = 2.4; p.dive = p.coast = p.target = null; p.vel = 0; p.pos.x = Math.sin(a) * R; p.pos.z = Math.cos(a) * R; p.heading = -Math.PI + a; p.focus = null; p.show(true); held.visible = true; sky.visible = true; sky.userData.say("IT'S BAG TIME"); p.mode = ''; p.setMode('idle'); line = null; const b = close(); if (b) { const q = beside(b, 1); line = { t: 0, k: 0, side: which(b), was: spot.clone() }; white.userData.left(0, line.side); white.visible = true; run(q.x, q.z, Math.min(9.8, R / 5.4)); } else { white.visible = false; front(); } legs = []; return true; },
    stop() { on = false; line = null; white.visible = false; p?.show(false); if (held) held.visible = false; sky.visible = said.visible = false; },
    // busy: a ball is being played, so he keeps to the outfield
    step(dt, time, busy) {
      if (!STORE) fx.tick(dt); if (!on) return; t += dt; const k = st(0, 0.5, t) * st(LONG, LONG - 0.6, t); sky.visible = k > 0; sky.userData.beat(time, k * (t < 0.7 ? 1 + 0.25 * Math.sin(t / 0.7 * Math.PI) : 1));
      const open = line && !line.gone && !line.t; if (busy && !kept && (open || (!stop && !line && t < LONG - 8))) aside(); else if (!busy && kept) { kept = false; if (!line || line.gone) front(); } else if (busy && !was && stop && t < LONG - 6 && p.target && p.target.x * p.pos.x < 0) lap(true); was = busy; // about to cross as the bowler comes in: stay this side
      if (line && !line.gone && !line.t) { const b = close(); if (!b || t > LONG - 8) { line.gone = true; white.visible = false; } else if (kept) { if (!p.target) p.focus = face; } else if (!p.target && Math.hypot(beside(b, line.side).x - p.pos.x, beside(b, line.side).z - p.pos.z) < 0.7) { p.setMode('ready'); line.t = 1e-4; line.side = which(b); line.was.copy(spot); } else { const q = beside(b, line.side), far = Math.hypot(q.x - p.pos.x, q.z - p.pos.z); if (!p.target || (Math.hypot(q.x - p.target.x, q.z - p.target.z) > 0.35 && far > 1.5)) run(q.x, q.z, Math.max(4, Math.min(9.8, far / Math.max(0.5, 5.4 - t)))); } }
      if (line && !line.gone && line.t) doLine(dt, busy); else if ((line && !line.gone) || kept) { if (kept && !p.target) p.focus = face; }
      else if (!p.target) { // got there
        if (!stop && !busy && t < LONG - 8) { stop = t; p.focus = face; p.setMode('cheer'); fx.burst(p.pos.x, 1.5, p.pos.z, { n: 60, color: [0xffffff, 0xf1f4f8], size: [0.05, 0.42], spread: 1.7, up: [0.2, 1.9], fall: 0.5, drag: 1.9, life: 2.4, fade: 0.55 }); }
        else if (t > LONG - 6) { p.focus = null; if (me.home) { me.stop(); return; } if (STORE && !found) { found = true; const c = lostAt(); run(c.x, c.z, 8.4); return; } me.home = true; if (STORE) said.userData.say('GOT THE BAG!'), said.userData.t = 0; const a = Math.atan2(p.pos.x, p.pos.z + 9); run(Math.sin(a) * (R + 4), Math.cos(a) * (R + 4) - 4, 8.6); }
        else if (t - stop > 2.4 || busy) { p.focus = null; stop ||= t; lap(busy); }
      }
      p.update(dt, time, null); p.root.updateMatrixWorld(true); if (line && line.k > 0 && !line.gone) { stoop ??= stooper(p); stoop(spot, line.k); } const h = p.hand('r'); held.position.copy(h); held.visible = !me.close; if (STORE) { if (me.home) held.position.y -= 0.3; else { const c = lostAt(); held.position.set(c.x, 0.16, c.z); } } if (vape.length === 0) vape = p.meshes.filter(m => /vape/i.test(m.userData.slot)); for (const m of vape) m.visible = !me.close; STORE && !me.home ? held.rotation.set(0, 0.7, 0) : held.rotation.set(0.35 * Math.sin(time * 9), p.heading, 0.4 * Math.sin(time * 7));
      if (t >= next && t < LONG - 0.5 && !(STORE && me.home)) { const w = count ? 1 : 0; count++; next = w ? next + EVERY : EVERY; said.userData.say(LINES[w]); said.userData.t = 0; yell(w, Math.max(w ? 0.5 : 0.95, Math.min(1, 16 / (9 + Math.hypot(p.pos.x - face.x, p.pos.z - face.z))))); fx.burst(p.pos.x, 1.62, p.pos.z, { n: 16, color: 0xffffff, size: [0.03, 0.2], spread: 0.9, up: [0.1, 0.9], fall: 0.6, drag: 2.2, life: 1.3, fade: 0.6 }); }
      const u = said.userData.t = (said.userData.t ?? 9) + dt; said.visible = u < 2.3; if (said.visible) { const far = Math.hypot(p.pos.x - face.x, p.pos.z - face.z), z = (0.5 + far * 0.055) * st(0, 0.12, u) * st(2.3, 2.1, u); said.scale.set(z * 4, z, 1); said.position.set(p.pos.x + 0.02 * Math.sin(u * 60), 2.05 + z * 0.55, p.pos.z); if (me.close) said.visible = false; }
      if ((puff -= dt) < 0) { puff = p.vel > 2 ? 0.07 : me.close ? 1 : 0.3; fx.burst(h.x, h.y - 0.05, h.z, { n: 2, color: [0xffffff, 0xeef2f6], size: [0.03, 0.3], spread: 0.35, up: [0, 0.5], fall: 0.35, drag: 1.6, life: 1.7, fade: 0.4 }); } // a trail of it behind him
      if (t > LONG + 1.5) me.stop();
    } }; return me;
}
