// The other bowlers. Bodies are the cricket game's (Microsoft Rocketbox avatars, MIT, see ../cricket/models/ROCKETBOX-LICENSE.md) in bowling shirts.
// They walk with recorded motion; the bowling itself, arm swing, slide and low finish, is worked out here.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { BALL_R } from './physics.js';
import { starOf } from '../cricket/stars.js';
import { mend } from '../cricket/gear.js';

const WHO = { bowler: { skin: 'fielder2', cut: 'fielder2', hair: true, moves: 'move03' }, spinner: { skin: 'spinner', cut: 'fielder1', hair: true, moves: 'move02' }, fielder4: { skin: 'fielder4', cut: 'fielder2', moves: 'move03' }, fielder1: { skin: 'fielder1', cut: 'fielder1', moves: 'move02' },
  fielder3: { skin: 'fielder3', cut: 'fielder1', hair: true, moves: 'move02' }, fielder5: { skin: 'fielder5', cut: 'fielder1', moves: 'move02' }, fielder6: { skin: 'fielder6', cut: 'fielder2', moves: 'move03' }, umpire: { skin: 'umpire', cut: 'fielder1', moves: 'move02' }, tarrant: { skin: 'fielder1', cut: 'fielder1', moves: 'move02' }, louis: { skin: 'fielder1', cut: 'fielder1', moves: 'move02' }, hartley: { skin: 'fielder1', cut: 'fielder1', moves: 'move02' } }, REGULARS = ['bowler', 'spinner', 'fielder4', 'fielder1'];
const WALK = 1.35, smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
const PRINT = [0.34, 0.06, 0.32, 0.76];
const file = n => new URL('../cricket/models/' + n, import.meta.url).href;

export async function loadPeople(want = REGULARS) {
  const L = new GLTFLoader(), T = new THREE.TextureLoader(), tex = async (n, srgb) => { const t = await T.loadAsync(file(n + '.webp')); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, once = {}, img = (n, s) => once[n] ??= tex(n, s), glb = n => once['g' + n] ??= L.loadAsync(file(n + '.glb'));
  const out = {}; await Promise.all([...new Set(want)].map(async k => { const w = WHO[k]; const [body, head, hair, mask, normal, model, moves] = await Promise.all([img(w.skin + '_body', true), img(w.skin + '_head', true), w.hair ? img(w.skin + '_opacity', true) : null, img(w.cut + '_mask'), img(w.cut + '_normal'), starOf(k) ? L.loadAsync(file('fielder1.glb')) : glb(k), glb(w.moves)]); out[k] = { body, head, hair, mask, normal, scene: model.scene, clips: Object.fromEntries([...model.animations, ...moves.animations].map(a => [a.name, a])) }; if (starOf(k)) { Object.assign(out[k], starOf(k).paint(out[k]), await starOf(k).extra(n => img(n, true), file)); model.scene.traverse(n => { if (n.isMesh && n.material.name === 'Kit') mend(n.geometry); }); starOf(k).shape(model.scene, out[k]); } })); return out;
}
function shirt(t, kit, name) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'), at = (u, v) => [(u - PRINT[0]) / PRINT[2] * 256, (v - PRINT[1]) / PRINT[3] * 512]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = kit.ink;
  g.save(); g.translate(...at(0.5, 0.345)); g.rotate(Math.PI); g.font = 'italic 900 34px Arial'; g.fillText(name.toUpperCase(), 0, 10, 104); g.font = '700 17px Arial'; g.fillText('HEAD PIN LANES', 0, 42, 104); g.restore(); g.save(); g.translate(...at(0.5, 0.595)); g.font = 'italic 900 22px Arial'; g.fillText('HEAD PIN', 0, 0, 104); g.restore();
  const p = new THREE.CanvasTexture(c); Object.assign(p, { flipY: false, colorSpace: THREE.SRGBColorSpace, anisotropy: 4 }); const m = new THREE.MeshLambertMaterial({ map: t.body, normalMap: t.normal, side: THREE.DoubleSide }); m.normalScale.set(0.9, 0.9);
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uMask: { value: t.mask }, uPrint: { value: p }, uShirt: { value: new THREE.Color(kit.shirt) }, uPants: { value: new THREE.Color(kit.pants) }, uTrim: { value: new THREE.Color(kit.trim) } }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMask,uPrint;uniform vec3 uShirt,uPants,uTrim;').replace('#include <map_fragment>', `#include <map_fragment>
    vec3 mk=texture2D(uMask,vMapUv).rgb;diffuseColor.rgb*=mix(vec3(1.),uShirt,mk.r);diffuseColor.rgb*=mix(vec3(1.),uPants,mk.g);diffuseColor.rgb=mix(diffuseColor.rgb,uTrim*.8,mk.b);
    vec2 pu=(vMapUv-vec2(${PRINT[0]},${PRINT[1]}))/vec2(${PRINT[2]},${PRINT[3]});vec4 pr=texture2D(uPrint,pu);diffuseColor.rgb=mix(diffuseColor.rgb,pr.rgb*.92,pr.a*step(0.,pu.x)*step(pu.x,1.)*step(0.,pu.y)*step(pu.y,1.));`); }; return m;
}
const a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Quaternion(), ID = new THREE.Quaternion(), F = new THREE.Vector3(), R = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0), knee = new THREE.Vector3(), d1 = new THREE.Vector3();
const at = (n, o) => o.setFromMatrixPosition(n.matrixWorld);
// Turn a bone so that its child lies along a direction, by the amount k.
function aim(bone, child, dir, k = 1) { bone.updateWorldMatrix(true, false); child.updateWorldMatrix(false, false); at(bone, a); at(child, b).sub(a).normalize(); q.setFromUnitVectors(b, dir); if (k < 1) q.slerp(ID, 1 - k); spin(bone, q); }
function spin(bone, by) { bone.parent.getWorldQuaternion(w); bone.quaternion.premultiply(w).premultiply(by).premultiply(w.invert()); bone.updateWorldMatrix(false, false); }

export const RUNUP = 2.35, REST = { x: 0.42, z: 4.15 }; // seconds from the first step to letting go, and where they wait
const his = (t, kit, name, kind) => { const m = shirt(t, kit, name); starOf(kind).legs(m, t.leg); return m; };
export class Bowler {
  constructor(scene, assets, kind, kit, name, lane = 0) {
    const t = assets[kind]; this.name = name; this.lane = lane; this.root = clone(t.scene); scene.add(this.root); if (starOf(kind)) this.root.scale.setScalar(starOf(kind).TALL); this.root.traverse(n => {
      const j = /^Bip01_(.+)$/.exec(n.name.replace(/ /g, '_')); if (j) (this.j ??= {})[j[1]] = n; if (!n.isMesh) return; const s = n.material.name; n.frustumCulled = false; if (s === 'OwnHood') { n.material = n.material.clone(); n.material.color.set(kit.shirt); return; } if (s.startsWith('Own')) return;
      n.material = s === 'Kit' ? starOf(kind) ? his(t, kit, name, kind) : shirt(t, kit, name) : s === 'Head' ? new THREE.MeshLambertMaterial({ map: t.head }) : s === 'Hair' ? new THREE.MeshLambertMaterial(t.hair ? { map: t.hair, alphaTest: 0.45, side: THREE.DoubleSide } : { map: t.head }) : new THREE.MeshLambertMaterial({ color: s === 'Cap' && kit.cap != null ? kit.cap : 0x222222, side: s === 'Cap' ? THREE.DoubleSide : THREE.FrontSide }); if (s === 'Cap') { n.visible = kit.cap != null; this.hatted = true; }
    });
    this.raw = ['Spine', 'Spine1', 'Spine2', 'Neck', 'L_Thigh', 'L_Calf', 'L_Foot', 'R_Thigh', 'R_Calf', 'R_Foot', 'L_UpperArm', 'L_Forearm', 'R_UpperArm', 'R_Forearm'].map(k => this.j[k]).filter(Boolean).map(b => [b, b.quaternion.clone()]);
    this.mixer = new THREE.AnimationMixer(this.root); this.act = {}; for (const k of ['idle', 'walk', 'cheer', 'sad']) if (t.clips[k]) { this.act[k] = this.mixer.clipAction(t.clips[k]); if (k === 'sad') { this.act[k].setLoop(THREE.LoopOnce); this.act[k].clampWhenFinished = true; } }
    this.x = REST.x; this.z = REST.z; this.turn = Math.PI; this.face = Math.PI; this.t = -1; this.low = 0; this.hand = new THREE.Vector3(); this.holding = false; this.play('idle'); this.now.time = Math.random() * 3; this.show(true);
  }
  drop() { this.root.removeFromParent(); this.root.traverse(n => { if (n.isMesh && !n.material.name.startsWith('Own')) n.material.dispose(); }); }
  show(on) { this.root.visible = on; }
  play(n, fade = 0.25) { const c = this.act[n] || this.act.idle; if (c === this.now) return; c.reset().setEffectiveWeight(1).play(); if (this.now) this.now.crossFadeTo(c, fade, false); this.now = c; }
  // Bowl. x: where the ball should leave from. let_go is called with the ball's place at that moment.
  bowl(x, let_go) { this.goal = null; this.t = 0; this.to = x - 0.2; this.from = { x: this.x, z: this.z }; this.letGo = let_go; this.holding = true; this.face = Math.PI; }
  go(x, z, face, then) { this.goal = { x, z, face, then }; }
  cheer(on) { this.play(on ? 'cheer' : 'sad'); this.mood = on ? 2.6 : 2.2; }
  update(dt) {
    let v = 0; const T = RUNUP;
    if (this.t >= 0) { // four steps, a slide, and stay down on the follow-through
      const t = this.t += dt, k = smooth(t / T), z = mix(this.from.z, 0.62, Math.min(1, k + 0)), x = mix(this.from.x, this.to, smooth(t / T * 1.6)); v = Math.hypot(x - this.x, z - this.z) / dt; this.x = x; this.z = z;
      if (t < T * 0.86) { this.play('walk', 0.2); this.now.timeScale = Math.min(2, Math.max(0.5, v / WALK)); } else this.now.timeScale = 0.25; this.low = smooth((t - T * 0.7) / (T * 0.3)) * (1 - smooth((t - T - 1.0) / 0.6)); if (t > T + 1.0) this.play('idle', 0.5); if (t > T + 1.7) { this.t = -1; this.low = 0; this.play('idle'); this.now.timeScale = 1; }
    } else if (this.mood > 0) { if ((this.mood -= dt) <= 0) this.play('idle'); }
    else if (this.goal) { const g = this.goal, dx = g.x - this.x, dz = g.z - this.z, d = Math.hypot(dx, dz); if (d < 0.05) { this.face = g.face; this.goal = null; this.play('idle', 0.3); this.now.timeScale = 1; g.then?.(); } else { const s = Math.min(1.35, 0.4 + d * 1.5), m = Math.min(d, s * dt); this.x += dx / d * m; this.z += dz / d * m; this.face = Math.atan2(dx, dz); this.play('walk', 0.25); this.now.timeScale = s / WALK; } }
    let e = this.face - this.turn; e = Math.atan2(Math.sin(e), Math.cos(e)); this.turn += e * Math.min(1, dt * 7);
    // The recorded motion only writes joints that moved, so take our own bends off first.
    for (const [b, q] of this.raw) b.quaternion.copy(q); this.mixer.update(dt); for (const [b, q] of this.raw) q.copy(b.quaternion); const r = this.root; r.position.set(this.lane + this.x, -0.35 * this.low, this.z); r.rotation.y = this.turn; r.updateMatrixWorld(true); if (this.t >= 0) this.pose();
  }
  // For the screen: you, standing where your head is with your hand where it is. side: 'L' or 'R'; hand may be null
  mimic(dt, head, face, side, hand, step) { // step: walk when the head moves along the floor
    this.t = -1; this.goal = null; this.x = head.x - Math.sin(face) * 0.06 - this.lane; this.z = head.z - Math.cos(face) * 0.06; this.turn = this.face = face; if (step) { const v = Math.hypot(this.x - (this.wasX ?? this.x), this.z - (this.wasZ ?? this.z)) / Math.max(dt, 0.005); this.wasX = this.x; this.wasZ = this.z; this.pace = (this.pace || 0) + (v - (this.pace || 0)) * Math.min(1, dt * 8); this.play(this.pace > 0.25 ? 'walk' : 'idle', 0.25); this.now.timeScale = this.pace > 0.25 ? Math.min(1.8, Math.max(0.6, this.pace / WALK)) : 1; } this.update(dt); if (!hand) return; const j = this.j, S = j[side + '_UpperArm'], E = j[side + '_Forearm'], H = j[side + '_Hand']; if (!S || !E || !H) return;
    const s = at(S, new THREE.Vector3()), e = at(E, new THREE.Vector3()), l1 = s.distanceTo(e), l2 = e.distanceTo(at(H, a)), to = hand.clone().sub(s), d = Math.min((l1 + l2) * 0.995, Math.max(Math.abs(l1 - l2) + 0.02, to.length())); to.normalize(); const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), pole = new THREE.Vector3(-Math.sin(face) * 0.7, -0.8, -Math.cos(face) * 0.7); pole.addScaledVector(to, -pole.dot(to)).normalize();
    aim(S, E, to.clone().multiplyScalar(c).addScaledVector(pole, Math.sqrt(Math.max(0, 1 - c * c))).normalize()); aim(E, H, s.addScaledVector(to, d).sub(at(E, new THREE.Vector3())).normalize());
  }
  pose() {
    const j = this.j, T = RUNUP, t = this.t, u = t / T, L = this.low, end = 1 - smooth((t - T - 0.9) / 0.6); F.set(Math.sin(this.turn), 0, Math.cos(this.turn)); R.set(-F.z, 0, F.x);
    if (L > 0.001) { // bend at the hips and get low, one foot sliding, the other out behind
      const feet = [[j.L_Thigh, j.L_Calf, j.L_Foot, -0.07, 0.4, 0.09, 0], [j.R_Thigh, j.R_Calf, j.R_Foot, -0.42, -0.66, 0.13, 0.75]].map(([h, k, f, side, fwd, up, toe]) => { const p = at(f, new THREE.Vector3()), g = new THREE.Vector3(this.lane + this.x, up, this.z).addScaledVector(R, side).addScaledVector(F, fwd); return { h, k, f, p: p.lerp(g, L), rot: f.getWorldQuaternion(new THREE.Quaternion()), toe }; });
      q.setFromAxisAngle(R, -0.44 * L); const lean = q.clone(); spin(j.Spine, lean); spin(j.Spine2 || j.Spine1, lean); q.setFromAxisAngle(R, 0.6 * L); const up = q.clone(); spin(j.Neck, up);
      for (const s of feet) { at(s.h, a); const hip = a.clone(), l1 = at(s.k, b).distanceTo(hip), l2 = at(s.f, d1).distanceTo(b), D = d1.copy(s.p).sub(hip), dist = Math.min(D.length(), (l1 + l2) * 0.999); D.normalize(); const c = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), h = Math.sqrt(Math.max(0, 1 - c * c)) * l1; knee.copy(F).addScaledVector(D, -F.dot(D)).normalize().multiplyScalar(h).addScaledVector(D, c * l1); const kn = knee.clone().add(hip), foot = hip.clone().addScaledVector(D, dist); aim(s.h, s.k, knee.normalize()); aim(s.k, s.f, foot.sub(kn).normalize()); s.f.parent.getWorldQuaternion(w); q.setFromAxisAngle(R, -s.toe * L); s.f.quaternion.copy(w.invert()).multiply(q.multiply(s.rot)); s.f.updateWorldMatrix(false, true); }
    }
    // the swing: out in front, down, back behind, and through
    const keys = [[0, 0.75, 1.35], [0.3, 0.85, 0.9], [0.5, 0.05, 0.1], [0.74, -1.15, 0.04], [0.86, -0.75, 0.02], [1, 0.32, 0.02], [1.16, 1.9, 0.12], [1.45, 2.3, 0.35], [1.7, 1.2, 0.4]]; let i = 0; while (i < keys.length - 2 && u > keys[i + 1][0]) i++; const k = Math.min(1, Math.max(0, (u - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))), s = i >= 4 && i < 6 ? k : smooth(k), th = mix(keys[i][1], keys[i + 1][1], s), bend = mix(keys[i][2], keys[i + 1][2], s), on = Math.min(1, u * 6) * end;
    const dir = (x, o) => d1.copy(U).multiplyScalar(-Math.cos(x)).addScaledVector(F, Math.sin(x)).addScaledVector(R, o).normalize(); aim(j.R_UpperArm, j.R_Forearm, dir(th - bend * 0.45, 0.1), on); aim(j.R_Forearm, j.R_Hand, dir(th + bend * 0.75, u < 0.4 ? -0.15 : 0.02), on);
    const off = on * smooth((u - 0.35) / 0.4); if (u < 0.45) { aim(j.L_UpperArm, j.L_Forearm, dir(0.35, -0.05), on * (1 - smooth((u - 0.3) / 0.15))); aim(j.L_Forearm, j.L_Hand, dir(1.5, 0.45), on * (1 - smooth((u - 0.3) / 0.15))); } aim(j.L_UpperArm, j.L_Forearm, dir(-0.55, -1.5), off); aim(j.L_Forearm, j.L_Hand, dir(-0.35, -1.6), off);
    at(j.R_Hand, this.hand); at(j.R_Forearm, a); b.copy(this.hand).sub(a).normalize(); this.hand.addScaledVector(b, 0.09 + BALL_R * 0.72); if (u < 0.5) this.hand.y += 0.05 * (1 - smooth(u * 2));
    if (this.holding && t >= T) { this.holding = false; this.letGo?.(this.hand.clone()); }
  }
}
