// The cricketers. Bodies are adapted from Microsoft Rocketbox avatars (MIT, see models/ROCKETBOX-LICENSE.md);
// kit, gear and animation are made by tools/people.py.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const KINDS = ['fielder1', 'fielder2', 'fielder3', 'fielder4', 'fielder5', 'fielder6', 'bowler', 'spinner', 'keeper', 'batter', 'umpire'];
// Whose skin and face each body wears, and which kit cut (texture layout) it has.
const FACE = { fielder1: 'fielder1', batter: 'fielder1', fielder2: 'fielder2', bowler: 'fielder2' }, CUT = { fielder2: 'fielder2', bowler: 'fielder2', fielder4: 'fielder2', fielder6: 'fielder2' };
const HAIR = new Set(['fielder2', 'fielder3', 'spinner', 'keeper']);
const LOOP = new Set(['run', 'jog', 'walk', 'idle', 'ready', 'squat', 'cheer', 'four', 'bat', 'stance']);
const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// Shirt, trousers and trim are tinted through a mask, so one texture serves every team.
function kitMaterial(t, shirt, pants, trim) {
  const m = new THREE.MeshLambertMaterial({ map: t.body, normalMap: t.normal, side: THREE.DoubleSide });
  m.normalScale.set(0.9, 0.9);
  m.userData.u = { uMask: { value: t.mask }, uShirt: { value: new THREE.Color(shirt) }, uPants: { value: new THREE.Color(pants) }, uTrim: { value: new THREE.Color(trim) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMask;uniform vec3 uShirt,uPants,uTrim;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec3 mk=texture2D(uMask,vMapUv).rgb;
      diffuseColor.rgb*=mix(vec3(1.),uShirt,mk.r);diffuseColor.rgb*=mix(vec3(1.),uPants,mk.g);
      diffuseColor.rgb=mix(diffuseColor.rgb,uTrim*.8,mk.b);`);
  };
  return m;
}

export async function loadPeople() {
  const L = new GLTFLoader(), T = new THREE.TextureLoader(), tex = {}, file = n => new URL('./models/' + n, import.meta.url).href;
  const image = async (n, srgb) => { const t = await T.loadAsync(file(n + '.webp')); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const cut = {}; await Promise.all(['fielder1', 'fielder2'].map(async n => { const [mask, normal] = await Promise.all([image(n + '_mask'), image(n + '_normal')]); cut[n] = { mask, normal }; }));
  await Promise.all(KINDS.filter(k => !FACE[k] || FACE[k] === k).map(async n => {
    const [body, head, opacity] = await Promise.all([image(n + '_body', true), image(n + '_head', true), HAIR.has(n) ? image(n + '_opacity', true) : null]); tex[n] = { body, head, opacity, ...cut[CUT[n] || 'fielder1'] };
  }));
  const models = {};
  await Promise.all(KINDS.map(async k => { const g = await L.loadAsync(file(k + '.glb')); models[k] = { scene: g.scene, clips: Object.fromEntries(g.animations.map(a => [a.name, a])) }; }));
  return { tex, models };
}

export class Squad {
  constructor(scene, assets) {
    this.scene = scene; this.assets = assets; this.players = []; this.mats = new Map();
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    r.addColorStop(0, 'rgba(0,0,0,.5)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    this.blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }), 16);
    this.blobs.frustumCulled = false; this.blobs.renderOrder = 2; scene.add(this.blobs);
  }
  night(on) { // floodlights throw a faint shadow four ways
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), blob = (x, y, rx, ry, rot, a) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(rx, ry); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, `rgba(0,0,0,${a})`); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); };
    blob(128, 128, on ? 22 : 30, on ? 22 : 30, 0, 0.5); if (on) for (const a of [0.75, 2.4, 3.9, 5.55]) blob(128 - Math.sin(a) * 55, 128 - Math.cos(a) * 55, 13, 66, -a, 0.3);
    this.blobs.material.map = new THREE.CanvasTexture(c); this.blobs.material.needsUpdate = true;
  }
  material(kind, slot, kit) {
    const t = this.assets.tex[FACE[kind] || kind], key = [slot === 'Kit' || slot === 'Head' || slot === 'Hair' ? FACE[kind] || kind : '', slot, slot === 'Kit' ? kit.shirt + '/' + kit.pants + '/' + kit.trim : slot === 'Cap' ? kit.cap : ''].join();
    if (!this.mats.has(key)) {
      const flat = c => new THREE.MeshLambertMaterial({ color: c });
      this.mats.set(key, slot === 'Kit' ? kitMaterial(t, kit.shirt, kit.pants, kit.trim) : slot === 'Head' ? new THREE.MeshLambertMaterial({ map: t.head })
        : slot === 'Hair' ? new THREE.MeshLambertMaterial(t.opacity ? { map: t.opacity, alphaTest: 0.45, side: THREE.DoubleSide } : { map: t.head }) : slot === 'Cap' ? new THREE.MeshLambertMaterial({ color: kit.cap, side: THREE.DoubleSide })
        : flat({ Pad: 0xf3f3ee, Strap: 0xdadad2, Glove: 0xf6f6f2, Metal: 0x9aa3ad, Grip: 0xc8323e, Willow: 0xe6cb95 }[slot] ?? 0xffffff));
    }
    return this.mats.get(key);
  }
  add(o) { const p = new Player(this, this.players.length, o); this.players.push(p); return p; }
  update(dt, time, ball) {
    const M = new THREE.Matrix4();
    this.players.forEach((p, i) => { p.update(dt, time, ball); this.blobs.setMatrixAt(i, M.makeTranslation(p.pos.x, p.hidden ? -5 : 0.022, p.pos.z)); });
    this.blobs.count = this.players.length; this.blobs.instanceMatrix.needsUpdate = true;
  }
}

export class Player {
  constructor(squad, index, o) {
    this.squad = squad; this.index = index; this.kind = o.kind; this.role = o.role; this.home = { x: o.x, z: o.z }; this.pos = { x: o.x, z: o.z };
    const src = squad.assets.models[o.kind]; this.root = clone(src.scene); squad.scene.add(this.root);
    this.root.scale.setScalar(0.98 + (index * 7 % 5) * 0.012);
    this.meshes = []; this.root.traverse(n => {
      if (n.isMesh) { n.userData.slot = n.material.name; n.frustumCulled = true; n.castShadow = o.shadow !== false; this.meshes.push(n); if (n.isSkinnedMesh) n.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.2), n.boundingSphere = n.geometry.boundingSphere; }
      if (/R_?Finger21$/.test(n.name.replace(/ /g, '_'))) this.rHand = n;
      if (/L_?Finger21$/.test(n.name.replace(/ /g, '_'))) this.lHand = n;
    });
    this.mixer = new THREE.AnimationMixer(this.root); this.actions = {};
    for (const k in src.clips) { const a = this.mixer.clipAction(src.clips[k]); if (!LOOP.has(k)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } this.actions[k] = a; }
    this.kit(o.kit); this.heading = 0; this.target = null; this.speed = 5; this.face = null; this.mode = ''; this.lag = index * 0.013;
    this.rest = this.actions.bat ? 'bat' : 'idle'; this.setMode('idle'); this.now.time = index * 0.6;
  }
  kit(k) { for (const m of this.meshes) m.material = this.squad.material(this.kind, m.userData.slot, k); }
  play(name, fade = 0.18, rate = 1) {
    const a = this.actions[name] || this.actions[this.rest]; a.timeScale = rate;
    if (a === this.now) return; a.reset().setEffectiveWeight(1).setEffectiveTimeScale(rate).play(); a.timeScale = rate;
    if (this.now) this.now.crossFadeTo(a, fade, false); this.now = a;
  }
  setMode(m, ball) {
    if (this.mode === m && m !== 'catch') return; this.mode = m; this.modeT = 0;
    if (m === 'catch') { const h = ball?.y ?? 1; this.play(h > 1.45 ? 'high' : h > 0.55 ? 'mid' : 'low', 0.1); }
    else if (m === 'ready') this.play(this.actions.ready ? 'ready' : 'idle', 0.3);
    else if (m !== 'run' && m !== 'bowl') this.play(m === 'idle' ? this.rest : m, m === 'throw' ? 0.08 : 0.25);
  }
  runTo(x, z, speed, then = 'idle') {
    this.target = { x, z, then }; this.speed = speed; this.mode = 'run'; this.modeT = 0;
    const gait = speed > 4.6 ? ['run', 5.6] : speed > 1.9 ? ['jog', 3.1] : ['walk', 1.35]; this.play(gait[0], 0.18, Math.min(1.7, speed / gait[1]));
  }
  bowl(t, style) { // t: seconds from release, negative before it
    if (this.mode !== 'bowl') { this.mode = 'bowl'; this.play(style.clip, 0.12, 0); } this.bt = t; this.style = style; this.target = null;
  }
  bowlPos(t, st) {
    const T = st.time, v = st.v; let z;
    if (t < 0) { const s = Math.max(0, t + T), a = 0.9; z = st.zRel - v * T + v * a / 2 + (s < a ? v * s * s / (2 * a) : v * (s - a / 2)); }
    else z = st.zRel + v * 0.36 * (1 - Math.exp(-t / 0.36));
    return { x: st.x + (t > 0.15 ? smooth((t - 0.15) / 0.8) * 1.3 : 0), z };
  }
  hand(side = 'r') { const h = side === 'r' ? this.rHand : this.lHand; h.updateWorldMatrix(true, false); return new THREE.Vector3().setFromMatrixPosition(h.matrixWorld); }
  show(on) { this.hidden = !on; this.root.visible = on; }
  settle() { // drop every blend, so the pose is exactly the current clip
    for (const k in this.actions) if (this.actions[k] !== this.now) this.actions[k].stop(); this.now.stopFading().setEffectiveWeight(1);
  }
  update(dt, time, ball) {
    this.modeT += dt; let turn = null;
    if (this.mode === 'bowl') {
      const q = this.bowlPos(this.bt, this.style); this.pos.x = q.x; this.pos.z = q.z; this.heading = 0; const c = this.now.getClip().duration;
      this.now.paused = false; this.now.enabled = true; this.now.setEffectiveTimeScale(0); this.now.time = Math.min(c - 0.001, Math.max(0, this.bt + this.style.time));
    } else if (this.target) {
      const dx = this.target.x - this.pos.x, dz = this.target.z - this.pos.z, d = Math.hypot(dx, dz), step = this.speed * dt;
      if (d <= step) { this.pos.x = this.target.x; this.pos.z = this.target.z; const then = this.target.then; this.target = null; this.setMode(then, ball); }
      else { this.pos.x += dx / d * step; this.pos.z += dz / d * step; if (!this.target.slide) turn = Math.atan2(dx, dz); }
    } else {
      const f = this.face || ball; if (f) turn = Math.atan2(f.x - this.pos.x, f.z - this.pos.z);
      if (this.mode === 'throw' && this.modeT > 0.95) this.setMode('idle');
    }
    if (turn !== null) { let d = (turn - this.heading) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; this.heading += d * Math.min(1, dt * 9); }
    this.root.position.set(this.pos.x, 0, this.pos.z); this.root.rotation.y = this.heading;
    // Men out in the deep, standing about, only need a few updates a second.
    this.lag += dt; const far = Math.hypot(this.pos.x, this.pos.z) > 24, every = !far ? 0 : this.mode === 'idle' || this.mode === 'ready' ? 0.07 : 0.026;
    if (this.lag >= every) { this.mixer.update(this.lag); this.lag = 0; }
  }
}
