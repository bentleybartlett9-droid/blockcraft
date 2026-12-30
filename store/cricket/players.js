// The cricketers. Bodies are adapted from Microsoft Rocketbox avatars (MIT, see models/ROCKETBOX-LICENSE.md);
// kit, gear and animation are made by tools/people.py.
import { gesture, sprint, MOVES, lasts } from './gestures.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { starOf } from './stars.js';
import { dressUp, mend, gearMaterial, batMaterial } from './gear.js';
import { rimmed } from './look.js';

const KINDS = ['fielder1', 'fielder2', 'fielder3', 'fielder4', 'fielder5', 'fielder6', 'bowler', 'spinner', 'keeper', 'batter', 'umpire', 'tarrant', 'tarrantbat', 'louis', 'louisbat', 'hartley', 'hartleybat'], REGULARS = KINDS.slice(0, -6), PICKED = ['fielder1', 'fielder5', 'fielder6', 'bowler', 'fielder3', 'spinner', 'fielder4', 'umpire'], HIS = { test: k => !!starOf(k) };
// Whose skin and face each body wears, and which kit cut (texture layout) it has.
const FACE = { fielder1: 'fielder1', fielder2: 'fielder2', bowler: 'fielder2' }, CUT = { fielder2: 'fielder2', bowler: 'fielder2', fielder4: 'fielder2', fielder6: 'fielder2' };
for (const k of PICKED) { KINDS.push(k + 'bat'); FACE[k + 'bat'] = FACE[k] || k; if (CUT[k]) CUT[k + 'bat'] = CUT[k]; } // you, dressed to bat
const HAIR = new Set(['fielder2', 'fielder3', 'spinner', 'keeper']);
const LOUIS = /^louis/, LOOP = new Set(['run', 'jog', 'walk', 'idle', 'ready', 'squat', 'cheer', 'four', 'bat', 'stance']);
// Natural speed of each gait, m/s, at which the planted foot stays exactly still on the grass.
const GAIT = { run: 3.47 / 0.62, jog: 2.36 / 0.76, walk: 1.485 / 1.1 };
const WAITS = new Set(['ready', 'idle', 'squat', 'stance', 'cheer', 'sad']), DIVE = 1.47, UP = 0.34; // how far over a dive goes, and how long he is in the air
const around = a => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// Shirt, trousers and trim are tinted through a mask, so one texture serves every team.
const PRINT = [0.34, 0.06, 0.32, 0.76]; // the part of the kit's texture that is the shirt, front and back
function kitMaterial(t, shirt, pants, trim, print) {
  const m = new THREE.MeshLambertMaterial({ map: t.body, normalMap: t.normal, side: THREE.DoubleSide });
  m.normalScale.set(0.9, 0.9);
  m.userData.u = { uMask: { value: t.mask }, uShirt: { value: new THREE.Color(shirt) }, uPants: { value: new THREE.Color(pants) }, uTrim: { value: new THREE.Color(trim) }, uPrint: { value: print } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMask,uPrint;uniform vec3 uShirt,uPants,uTrim;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec3 mk=texture2D(uMask,vMapUv).rgb;
      diffuseColor.rgb*=mix(vec3(1.),uShirt,mk.r);diffuseColor.rgb*=mix(vec3(1.),uPants,mk.g);
      diffuseColor.rgb=mix(diffuseColor.rgb,uTrim*.8,mk.b);
      vec2 pu=(vMapUv-vec2(${PRINT[0]},${PRINT[1]}))/vec2(${PRINT[2]},${PRINT[3]});vec4 pr=texture2D(uPrint,pu);diffuseColor.rgb=mix(diffuseColor.rgb,pr.rgb*.92,pr.a*step(0.,pu.x)*step(pu.x,1.)*step(0.,pu.y)*step(pu.y,1.));`); rimmed(s);
  };
  return m;
}

// Skin: pores and wrinkles from the picture itself, a little sheen, and light that gets into the shadows, as it does through real skin.
function skin(map) {
  const m = new THREE.MeshPhongMaterial({ map, bumpMap: map, bumpScale: 1, shininess: 16, specular: 0x241c18, emissive: 0x3a2018, emissiveMap: map });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_phong_fragment>', `#include <lights_phong_fragment>
    float eye_=step(.76,vMapUv.y)*step(vMapUv.y,1.),lip_=smoothstep(.055,.03,abs(vMapUv.x-.5))*smoothstep(.383,.392,vMapUv.y)*smoothstep(.428,.418,vMapUv.y),oil_=smoothstep(.12,.0,length((vMapUv-vec2(.5,.30))*vec2(1.6,1.)));
    material.specularShininess=mix(mix(material.specularShininess,46.,max(lip_,oil_*.4)),190.,eye_);material.specularColor*=1.+eye_*4.5+lip_*2.2+oil_*1.1;`)
    .replace('#include <opaque_fragment>', 'float veil=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),3.5);outgoingLight+=diffuseColor.rgb*vec3(1.,.72,.6)*veil*.28;\n#include <opaque_fragment>'); rimmed(s, 0.7, 4); };
  return m;
}

// Hand somebody the batter's bat, gloves and strokes: the same bones by name, so the gear moves with them.
function borrow(to, from) {
  const bones = {}, id = n => n.name.replace(/ /g, '_'), take = []; to.scene.traverse(n => { if (n.isBone) bones[id(n)] = n; }); to.scene.updateMatrixWorld(true);
  from.scene.traverse(n => { if (n.isSkinnedMesh && /^(Willow|Grip|Glove|Pad|Strap|Metal)$/.test(n.material.name)) take.push(n); });
  for (const n of take) { const m = new THREE.SkinnedMesh(n.geometry, n.material); m.name = n.name; m.bind(new THREE.Skeleton(n.skeleton.bones.map(b => bones[id(b)] || bones.Bip01_Pelvis), n.skeleton.boneInverses.map(q => q.clone())), n.bindMatrix.clone()); to.scene.add(m); }
  to.animations = from.animations;
}

export async function loadPeople(want = REGULARS) { // want: only these, for a game that does not need them all
  const FOR = KINDS.filter(k => want.includes(k));
  const L = new GLTFLoader(), T = new THREE.TextureLoader(), tex = {}, file = n => new URL('./models/' + n, import.meta.url).href;
  const image = async (n, srgb) => { const t = await T.loadAsync(file(n + '.webp')); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const cut = {}; await Promise.all(['fielder1', 'fielder2'].map(async n => { const [mask, normal] = await Promise.all([image(n + '_mask'), image(n + '_normal')]); cut[n] = { mask, normal }; }));
  await Promise.all(KINDS.filter(k => k !== 'batter' && !HIS.test(k) && (!FACE[k] || FACE[k] === k) && FOR.some(w => (HIS.test(w) ? 'fielder1' : FACE[w] || w) === k)).map(async n => {
    const [body, head, opacity] = await Promise.all([image(n + '_body', true), image(n + '_head', true), HAIR.has(n) ? image(n + '_opacity', true) : null]); tex[n] = { body, head, opacity, ...cut[CUT[n] || 'fielder1'] };
  }));
  if (FOR.includes('batter')) tex.batter = { ...cut.fielder1, ...tex.fielder1, head: await image('batter_head', true) };
  for (const k of ['tarrant', 'louis', 'hartley']) if (FOR.some(w => w.startsWith(k))) tex[k] = tex[k + 'bat'] = { ...starOf(k).paint(tex.fielder1), ...await starOf(k).extra(n => image(n, true), file) };
  const models = {}, moves = {}; await Promise.all(['move02', 'move03'].map(async n => { moves[n] = (await L.loadAsync(file(n + '.glb'))).animations; })); // running, walking and bowling, one set for each skeleton
  await Promise.all(FOR.map(async k => { const own = !HIS.test(k) && /bat$/.test(k) && k !== 'bat', g = await L.loadAsync(file((HIS.test(k) ? /bat$/.test(k) ? 'batter' : 'fielder1' : own ? k.slice(0, -3) : k) + '.glb')); if (own) borrow(g, await L.loadAsync(file('batter.glb'))); models[k] = { scene: g.scene, clips: Object.fromEntries([...g.animations, ...moves[CUT[k] ? 'move03' : 'move02'].filter(a => (HIS.test(k) && !/bat$/.test(k)) || GAIT[a.name] || g.animations.some(b => b.name === a.name))]
    .map(a => [a.name, a])) }; g.scene.traverse(n => { if (n.isMesh && n.material.name === 'Kit') mend(n.geometry); }); if (HIS.test(k)) starOf(k).shape(g.scene, tex[k], /bat$/.test(k) ? () => dressUp(g.scene, 'batter', models[k].clips, starOf(k).BARE ? 'all' : true) : null); else if (own) { dressUp(g.scene, k.slice(0, -3), models[k].clips); dressUp(g.scene, 'batter', models[k].clips, 'hair'); } else dressUp(g.scene, k, models[k].clips); }));
  return { tex, models };
}

export class Squad {
  constructor(scene, assets) {
    this.scene = scene; this.assets = assets; this.players = []; this.mats = new Map();
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    r.addColorStop(0, 'rgba(0,0,0,.5)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    this.blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }), 16);
    this.blobs.frustumCulled = false; this.blobs.renderOrder = 2; scene.add(this.blobs);
    // Bits of grass and dust thrown up by skids, dives and the ball.
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0, 1.6, 0], 3)); tri.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    this.bits = new THREE.InstancedMesh(tri, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 72); this.bits.frustumCulled = false; this.bits.visible = false; this.grit = Array.from({ length: 72 }, () => ({ t: 9 })); this.nextBit = 0; for (let i = 0; i < 72; i++) this.bits.setColorAt(i, new THREE.Color(0x4f8a35)); scene.add(this.bits);
  }
  turf(x, z, n, vx = 0, vz = 0, dust = false) {
    const c = new THREE.Color(), q = () => Math.random() - 0.5;
    for (let i = 0; i < n; i++) { const k = this.nextBit = (this.nextBit + 1) % 72; this.grit[k] = { x: x + q() * 0.4, y: 0.03, z: z + q() * 0.4, vx: vx * Math.random() + q() * 1.6, vy: 0.7 + Math.random() * (dust ? 1 : 1.9), vz: vz * Math.random() + q() * 1.6, a: Math.random() * 6, w: q() * 20, s: 0.012 + Math.random() * 0.02, t: 0 }; this.bits.setColorAt(k, c.setHSL(dust ? 0.1 : 0.27, dust ? 0.35 : 0.5, (dust ? 0.5 : 0.24) + Math.random() * 0.16)); }
    this.bits.instanceColor.needsUpdate = true; this.bits.visible = true;
  }
  fly(dt) {
    const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(); let live = 0;
    this.grit.forEach((b, i) => { b.t += dt; const on = b.t < 0.9; if (on) { live++; b.vy -= 7 * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y = Math.max(0.01, b.y + b.vy * dt); if (b.y <= 0.01) b.vx = b.vz = b.w = 0; b.a += b.w * dt; } const s = on ? b.s * Math.min(1, (0.9 - b.t) * 5) : 0; this.bits.setMatrixAt(i, M.compose(P.set(b.x || 0, on ? b.y : -9, b.z || 0), Q.setFromEuler(E.set(b.a || 0, b.a * 1.7 || 0, 0)), Z.setScalar(s || 1e-4))); });
    this.bits.instanceMatrix.needsUpdate = true; this.bits.visible = live > 0;
  }
  night(on) { // floodlights throw a faint shadow four ways
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), blob = (x, y, rx, ry, rot, a) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(rx, ry); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, `rgba(0,0,0,${a})`); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); };
    blob(128, 128, on ? 20 : 30, on ? 20 : 30, 0, 0.55); if (on) for (const a of [0.75, 2.4, 3.9, 5.55]) { blob(128 - Math.sin(a) * 50, 128 - Math.cos(a) * 50, 11, 60, -a, 0.42); blob(128 - Math.sin(a) * 78, 128 - Math.cos(a) * 78, 13, 34, -a, 0.2); } else blob(128 - 33, 128 - 20, 13, 46, -1.03, 0.42);
    this.blobs.material.map = new THREE.CanvasTexture(c); this.blobs.material.needsUpdate = true;
  }
  material(kind, slot, kit) {
    const t = this.assets.tex[FACE[kind] || kind], key = [slot === 'Head' || slot === 'Hair' ? FACE[kind] || kind : '', slot, /Cap|Shell|Gear/.test(slot) ? kit.cap : ''].join();
    if (!this.mats.has(key)) {
      const flat = c => new THREE.MeshLambertMaterial({ color: c });
      this.mats.set(key, slot === 'Gear' ? gearMaterial(kit.cap) : slot === 'Bat' ? batMaterial() : slot === 'Shell' ? new THREE.MeshPhongMaterial({ color: kit.cap, shininess: 95, specular: 0x262626, side: THREE.DoubleSide })
        : slot === 'Head' ? skin(t.head)
        : slot === 'Hair' ? new THREE.MeshLambertMaterial(t.opacity ? { map: t.opacity, alphaTest: 0.45, side: THREE.DoubleSide } : { map: t.head }) : slot === 'Cap' ? new THREE.MeshLambertMaterial({ color: kit.cap, side: THREE.DoubleSide })
        : flat(0xffffff));
    }
    return this.mats.get(key);
  }
  add(o) { const p = new Player(this, this.players.length, o); this.players.push(p); return p; }
  update(dt, time, ball) {
    const M = new THREE.Matrix4();
    this.players.forEach((p, i) => { p.update(dt, time, ball); const o = p.dive ? Math.sin(p.root.rotation.x) * 0.9 : 0; this.blobs.setMatrixAt(i, M.makeTranslation(p.pos.x + (o && p.dive.x * o), p.hidden ? -5 : 0.022, p.pos.z + (o && p.dive.z * o))); });
    if (this.bits.visible) this.fly(dt);
    this.blobs.count = this.players.length; this.blobs.instanceMatrix.needsUpdate = true;
  }
}

export class Player {
  constructor(squad, index, o) {
    this.squad = squad; this.index = index; this.kind = o.kind; this.role = o.role; this.home = { x: o.x, z: o.z }; this.pos = { x: o.x, z: o.z };
    this.shadow = o.shadow !== false; this.make();
    this.held = []; // joints posed by hand: put back before every new frame, or the turns pile up and the limb spins
    this.kit(o.kit); this.heading = 0; this.target = null; this.speed = 5; this.face = null; this.mode = ''; this.lag = index * 0.013; this.vel = 0; this.lean = 0; this.tilt = 0; this.eyes = { yaw: 0, pitch: 0, bend: 0 }; this.dive = null; this.coast = null; this.focus = null; this.queue = null;
    this.rest = this.actions.bat ? 'bat' : 'idle'; this.setMode('idle'); this.now.time = index * 0.6;
  }
  // Somebody else in the same place, such as the boss.
  become(kind) {
    if (kind === this.kind || !this.squad.assets.models[kind]) return; const w = this.wears, tag = this.tag, flip = this.flip, off = this.hidden, m = this.mode, rest = this.rest; if (flip) this.mirror(false); this.mixer.stopAllAction(); this.root.removeFromParent(); this.skin.dispose(); this.paper.dispose(); this.kind = kind; this.skin = this.printed = this.now = null; this.held = []; this.dive = this.coast = this.queue = null; const run = this.target; this.target = null;
    this.make(); this.kit(w); if (tag) this.print(...tag); this.rest = this.actions[rest] ? rest : this.actions.stance ? 'stance' : 'idle'; this.mode = ''; this.setMode('idle'); if (m && m !== 'bowl' && m !== 'run') this.setMode(m); if (run) this.runTo(run.x, run.z, this.speed || 3, run.then); if (flip) this.mirror(true); this.show(!off);
  }
  make() {
    const squad = this.squad, index = this.index, src = squad.assets.models[this.kind]; this.rHand = this.lHand = null; this.root = clone(src.scene); squad.scene.add(this.root);
    this.root.scale.setScalar(HIS.test(this.kind) ? starOf(this.kind).TALL : 0.98 + (index * 7 % 5) * 0.012);
    this.limbs = null; this.joints = {}; this.meshes = []; this.root.traverse(n => {
      if (n.isMesh) { n.userData.slot = n.material.name; n.frustumCulled = true; n.castShadow = this.shadow; this.meshes.push(n); if (n.isSkinnedMesh) n.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.2), n.boundingSphere = n.geometry.boundingSphere; }
      if (/R_?Finger21$/.test(n.name.replace(/ /g, '_'))) this.rHand = n;
      if (/L_?Finger21$/.test(n.name.replace(/ /g, '_'))) this.lHand = n;
      const j = /_(Spine|Spine2|Neck|Head)$/.exec(n.name.replace(/ /g, '_')); if (j) this.joints[j[1]] = { b: n, raw: n.quaternion.clone() };
    });
    this.mixer = new THREE.AnimationMixer(this.root); this.actions = {};
    for (const k in src.clips) { const a = this.mixer.clipAction(src.clips[k]); if (!LOOP.has(k)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } this.actions[k] = a; }
  }
  kit(k) {
    this.asked = k;
    if (HIS.test(this.kind) && (/bat$/.test(this.kind) || /bowler|you/.test(this.role))) k = starOf(this.kind).KIT; // stars wear their own clothes at the cricket
    if (!this.skin) { // a shirt of their own, for the name on the back
      const c = document.createElement('canvas'); c.width = 256; c.height = 512; this.paper = new THREE.CanvasTexture(c); Object.assign(this.paper, { flipY: false, colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
      this.skin = kitMaterial(this.squad.assets.tex[FACE[this.kind] || this.kind], 0, 0, 0, this.paper); if (HIS.test(this.kind)) starOf(this.kind).legs(this.skin, this.squad.assets.tex[this.kind].leg);
    }
    const u = this.skin.userData.u; u.uShirt.value.set(k.shirt); u.uPants.value.set(k.pants); u.uTrim.value.set(k.trim); this.wears = k;
    for (const m of this.meshes) if (m.userData.slot === 'OwnHood') { const n = 'hood' + k.shirt, L = this.squad.mats; if (!L.has(n)) { L.set(n, m.material.clone()); L.get(n).color.set(k.shirt); } m.material = L.get(n); } // the same cloth as the rest of it
    for (const m of this.meshes) if (!m.userData.slot.startsWith('Own')) m.material = m.userData.slot === 'Kit' ? this.skin : this.squad.material(this.kind, m.userData.slot, k); if (this.tag) this.print(...this.tag);
  }
  print(name, number) { // surname and number across the back, sponsor on the front
    const ink = this.wears.ink, key = [name, number, ink, !!this.flip].join(), side = this.flip ? -1 : 1; this.tag = [name, number]; if (!ink || key === this.printed) return; this.printed = key;
    const c = this.paper.image, g = c.getContext('2d'), F = '"Arial Narrow", Arial, sans-serif', at = (u, v) => [(u - PRINT[0]) / PRINT[2] * 256, (v - PRINT[1]) / PRINT[3] * 512]; g.clearRect(0, 0, 256, 512); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink;
    g.save(); g.translate(...at(0.5, 0.345)); g.rotate(Math.PI); g.scale(side, 1); g.font = `700 24px ${F}`; g.fillText(name.toUpperCase(), 0, 4, 98); g.font = `900 84px ${F}`; g.fillText(String(number), 0, 62); g.restore();
    if (this.wears.sponsor) { g.save(); g.translate(...at(0.5, 0.595)); g.scale(side, 1); g.font = `italic 900 25px ${F}`; g.fillText(this.wears.sponsor, 0, 0, 120); g.restore(); }
    this.paper.needsUpdate = true;
  }
  // Something to do with his arms, his back or his knees on top of what he is up to. secs: how long. wait: seconds before it starts.
  act(name, secs, wait = 0) { if (!MOVES[name] || (LOUIS.test(this.kind) && !/sulk|loft|rock/.test(name))) return; this.doing = { n: name, t: -wait, T: secs || lasts(name), w: this.doing?.n === name ? this.doing.w : 0 }; }
  play(name, fade = 0.18, rate = 1) {
    const a = this.actions[name] || this.actions[this.rest]; a.timeScale = rate;
    if (a === this.now) return; a.reset().setEffectiveWeight(1).setEffectiveTimeScale(rate).play(); a.timeScale = rate;
    if (this.now) this.now.crossFadeTo(a, fade, false); this.now = a;
  }
  setMode(m, ball) {
    if (this.dive) { if (m !== 'catch') this.queue = m; return; } // get up first
    if (this.target && WAITS.has(m)) { this.target.then = m; return; } // finish the run before standing still, or he would skate
    if (this.mode === m && m !== 'catch') return; this.mode = m; this.modeT = 0;
    if (m === 'catch') { const h = ball?.y ?? 1; this.play(h > 1.45 ? 'high' : h > 0.55 ? 'mid' : 'low', 0.1); }
    else if (m === 'ready') this.play(this.actions.ready ? 'ready' : 'idle', 0.3);
    else if (m !== 'run' && m !== 'bowl') this.play(m === 'idle' ? this.rest : m, m === 'throw' ? 0.08 : 0.25);
    if (m === 'cheer') { this.now.time = this.index * 0.37 % this.now.getClip().duration; this.now.timeScale = 0.9 + this.index * 7 % 5 * 0.06; } // not all in step
  }
  runTo(x, z, speed, then = 'idle', quick = false) { // quick: hardly slows down at the end, for turning straight round
    // Get up to speed and slow down like a person, but still arrive exactly when asked.
    const dx = x - this.pos.x, dz = z - this.pos.z, d = Math.hypot(dx, dz), T = d / Math.max(0.1, speed), v0 = Math.min(this.vel, speed * 1.2), way = Math.atan2(dx, dz), off = Math.abs(around(way - this.heading));
    const back = then !== 'catch' && then !== 'dive' && !quick && d < 5 && speed < 2.4 && off > 2.1 && !!(this.focus || this.face || this.saw); // a few steps back to his place, still watching the game
    const w = v0 > 0.8 || back || off < 0.7 ? 0 : Math.min(0.2, T * 0.14) * off / Math.PI, t = T - w, a = Math.min(quick ? 0.35 : 0.5, t * 0.35), b = then === 'catch' || then === 'dive' ? 0 : quick ? 0.12 : Math.min(0.5, t * 0.3); // w: turns on the spot before he sets off
    const go = v0 > 1.2 && off > 0.5 ? Math.min(d * 0.7, 5, v0 * 0.9) * Math.min(1, off) : 0, h = this.heading; // already running: he swings round in a curve instead of snapping on to the new line
    this.trip = { x0: this.pos.x, z0: this.pos.z, d, T, w, v0, a, b, v: Math.max(0.05, (d - v0 * a / 2) / Math.max(0.05, t - a / 2 - b / 2)), t: 0, cx: go * Math.sin(h), cz: go * Math.cos(h), way, back };
    this.target = { x, z, then }; if (!back) this.focus = null; this.dive = this.coast = this.queue = null; this.speed = speed; this.mode = 'run'; this.modeT = 0; this.gaitT = 9; if (!w) this.stride(Math.max(v0, Math.min(this.trip.v, 2.4)));
  }
  stride(v) { // the gait for this speed, carrying on from the same foot
    const at = this.now?.getClip().name, up = at === 'run' ? 3.6 : 4.4, mid = at === 'jog' || at === 'run' ? 1.5 : 1.9, g = v > up ? 'run' : v > mid ? 'jog' : 'walk', was = this.now; if (was === this.actions[g] || (this.gaitT || 0) < 0.2) return;
    const k = was && GAIT[at] ? was.time / was.getClip().duration : null; this.gaitT = 0; this.play(g, 0.24, 1); if (k !== null) this.now.time = k * this.now.getClip().duration;
  }
  bowl(t, style) { // t: seconds from release, negative before it
    if (this.mode !== 'bowl') { this.mode = 'bowl'; this.play(style.clip, 0.12, 0); this.dive = this.coast = null; } this.bt = t; this.style = style; this.target = null;
  }
  mirror(on) { // a left-armer is the same person the other way round, with the writing on the shirt put right
    on = !!on; if (on === !!this.flip) return; this.flip = on; this.root.scale.x = Math.abs(this.root.scale.x) * (on ? -1 : 1); if (this.tag) this.print(...this.tag);
  }
  bowlPos(t, st) {
    const T = st.time, v = st.v; let z;
    if (t < 0) { const s = Math.max(0, t + T), a = 0.9; z = st.zRel - v * T + v * a / 2 + (s < a ? v * s * s / (2 * a) : v * (s - a / 2)); }
    else z = st.zRel + v * 0.36 * (1 - Math.exp(-t / 0.36));
    return { x: st.x + (t > 0.15 ? smooth((t - 0.15) / 0.8) * 1.3 * Math.sign(st.x) : 0), z };
  }
  hand(side = 'r') { const h = side === 'r' ? this.rHand : this.lHand; h.updateWorldMatrix(true, false); return new THREE.Vector3().setFromMatrixPosition(h.matrixWorld); }
  show(on) { this.hidden = !on; this.root.visible = on; }
  settle() { // drop every blend, so the pose is exactly the current clip
    for (const k in this.actions) if (this.actions[k] !== this.now) this.actions[k].stop(); this.now.stopFading().setEffectiveWeight(1);
  }
  update(dt, time, ball) {
    this.modeT += dt; let turn = null, pitch = 0, lift = 0, quickTurn = 9; const v0 = this.vel; this.saw = ball || this.saw;
    if (this.hop > 0) { this.hop -= dt; const u = 1 - this.hop / 0.3; if (u > 0 && u < 1 && !this.target && !this.dive) lift = 0.075 * Math.sin(Math.PI * u); } // a little jump on to his toes as the ball is let go
    if (this.mode === 'bowl') {
      const q = this.bowlPos(this.bt, this.style); this.pos.x = q.x; this.pos.z = q.z; this.heading = 0; const c = this.now.getClip().duration;
      this.now.paused = false; this.now.enabled = true; this.now.setEffectiveTimeScale(0); this.now.time = Math.min(c - 0.001, Math.max(0, this.bt + this.style.time));
    } else if (this.target) {
      const q = this.trip, dx = this.target.x - q.x0, dz = this.target.z - q.z0; q.t += dt; this.gaitT += dt;
      if (this.target.then === 'dive' && q.T - q.t < UP) { // take off, arms out in front
        if (!this.dive) { this.dive = { x: dx / q.d, z: dz / q.d, v: q.v }; this.play('high', 0.14, 0.5); this.now.time = 0.14; }
        const u = Math.min(1, 1 - (q.T - q.t) / UP); pitch = DIVE * u * (2 - u); lift = 0.1 * u + 0.5 * u * (1 - u);
      }
      if (q.t >= q.T || q.d < 0.01) {
        this.pos.x = this.target.x; this.pos.z = this.target.z; this.vel = q.b ? 0 : q.v; const then = this.target.then; this.target = null;
        if (then === 'dive') { this.mode = 'dive'; this.modeT = 0; this.now.timeScale = 0; this.squad.turf?.(this.pos.x + this.dive.x * 1.2, this.pos.z + this.dive.z * 1.2, 26, this.dive.x * 3, this.dive.z * 3); }
        else { if (then === 'catch' && this.role === 'field' && q.v > 2.5) { this.coast = { x: dx / q.d * q.v, z: dz / q.d * q.v }; this.squad.turf?.(this.pos.x, this.pos.z, 9, dx / q.d * 2, dz / q.d * 2); } this.setMode(then, ball); }
      } else {
        const t = Math.max(0, q.t - q.w), e = q.T - q.w - q.b, s = t < q.a ? q.v0 * t + (q.v - q.v0) * t * t / (2 * q.a) : t < e ? (q.v0 + q.v) * q.a / 2 + q.v * (t - q.a) : q.d - q.v * (q.T - q.w - t) ** 2 / (2 * q.b);
        this.vel = t < q.a ? q.v0 + (q.v - q.v0) * t / q.a : t < e ? q.v : q.v * (q.T - q.w - t) / q.b; const k = Math.min(1, Math.max(0, s / q.d)), c = k * (1 - k) * (1 - k), px = this.pos.x, pz = this.pos.z; this.pos.x = q.x0 + dx * k + q.cx * c; this.pos.z = q.z0 + dz * k + q.cz * c;
        if (q.t >= q.w) this.stride(this.vel); const g = GAIT[this.now.getClip().name]; if (g) this.now.setEffectiveTimeScale(Math.max(0.3, this.vel / g / this.root.scale.y) * (q.back ? -1 : 1));
        if (q.back) { const f = this.focus || this.face || this.saw; turn = Math.atan2(f.x - this.pos.x, f.z - this.pos.z); } else if (!this.target.slide) { const mx = this.pos.x - px, mz = this.pos.z - pz; turn = q.cx || q.cz ? Math.hypot(mx, mz) > 1e-4 ? Math.atan2(mx, mz) : this.heading : q.way; if (q.t < q.w + 0.15) quickTurn = 15; }
      }
    } else if (this.dive) { // along the grass on his front, then back up on to his feet
      const d = this.dive, t = this.modeT, u = smooth((t - 0.5) / 0.6), v = t < 0.5 ? d.v * 0.55 * Math.exp(-t / 0.16) : 1.5 * Math.sin(Math.PI * Math.min(1, (t - 0.5) / 0.6));
      this.pos.x += d.x * v * dt; this.pos.z += d.z * v * dt; this.vel = 0; pitch = DIVE * (1 - u); lift = 0.1 * (1 - u);
      if (t > 0.5 && !d.up) { d.up = true; this.play('low', 0.3, 0.75); this.now.time = 0.18; }
      if (t > 1.12) { this.dive = null; this.mode = 'catch'; this.modeT = 0; if (this.queue) { const m = this.queue; this.queue = null; this.setMode(m, ball); } }
    } else {
      const c = this.coast; this.vel = 0;
      if (c) { if (!c.said) { c.said = true; const v = Math.hypot(c.x, c.z); if (this.role === 'field') { if (v > 4.6 && Math.random() < 0.35) this.act('slide', 0.62); else if (v > 2.2 && this.now === this.actions.low) this.act('scoop', 0.42); } } const k = Math.exp(-dt / 0.17); this.pos.x += c.x * dt; this.pos.z += c.z * dt; c.x *= k; c.z *= k; this.vel = Math.hypot(c.x, c.z); if (this.vel < 0.7) this.coast = null; } // feet out in front, skidding to a stop
      const f = this.focus || this.face || ball; if (f && !this.coast) turn = Math.atan2(f.x - this.pos.x, f.z - this.pos.z);
      if (this.mode === 'throw' && this.modeT > 0.95) this.setMode('idle');
    }
    const was = this.heading;
    if (turn !== null) { let d = (turn - this.heading) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; this.heading += d * Math.min(1, dt * quickTurn); }
    if (dt > 0) { // lean into a turn, forward to get going and back to stop
      const bank = Math.max(-0.22, Math.min(0.22, -(this.heading - was) / dt * this.vel * 0.035)), acc = this.coast ? -14 : (this.vel - v0) / dt, up = this.mode === 'bowl' || this.dive ? 0 : Math.max(-0.2, Math.min(0.2, acc * 0.018)) + Math.max(0, this.vel - 3) * 0.012;
      this.lean += (bank - this.lean) * Math.min(1, dt * 8); this.tilt += (up - this.tilt) * Math.min(1, dt * 9); if (this.mode === 'bowl') this.tilt = 0;
    }
    this.root.position.set(this.pos.x, lift, this.pos.z); this.root.rotation.order = 'YXZ'; this.root.rotation.set(this.tilt + pitch, this.heading, this.lean);
    // Men out in the deep, standing about, only need a few updates a second.
    this.lag += dt; const far = Math.hypot(this.pos.x, this.pos.z) > 24, every = far && (this.mode === 'idle' || this.mode === 'ready') ? 0.07 : 0;
    for (const k in this.joints) this.joints[k].b.quaternion.copy(this.joints[k].raw); for (const h of this.held) h.b.quaternion.copy(h.raw);
    if (this.lag >= every) { this.mixer.update(this.lag); this.lag = 0; for (const k in this.joints) this.joints[k].raw.copy(this.joints[k].b.quaternion); for (const h of this.held) h.raw.copy(h.b.quaternion); }
    this.watch(dt, this.gaze || this.focus && { x: this.focus.x, y: 1.6, z: this.focus.z } || ball);
    const go = this.target && !this.trip.back && !this.dive && this.mode === 'run' && !LOUIS.test(this.kind) && !(this.doing?.w > 0) ? Math.max(0, Math.min(1, (this.vel - 2.6) / 2.4)) : 0; this.pump = (this.pump || 0) + (go - (this.pump || 0)) * Math.min(1, dt * 8); if (this.pump > 0.02) sprint(this, this.pump, Math.min(1.25, this.vel / 5.6));
    const d = this.doing; if (d) { d.t += dt; if (d.t > 0) { const on = d.t < d.T && this.mode !== 'bowl' && !this.dive; d.w = Math.max(0, Math.min(1, d.w + (on ? dt / 0.2 : -dt / 0.24))); if (d.w > 0) gesture(this, d.n, d.t, d.w * d.w * (3 - 2 * d.w), this.index); else if (!on) this.doing = null; } }
  }
  // Eyes on the ball: the chest, neck and head share the turn. Runners bend forward at the waist as well.
  watch(dt, at) {
    const e = this.eyes, J = this.joints; if (this.mode === 'bowl' || this.dive || !J.Head) { e.yaw = e.pitch = e.bend = 0; return; }
    let yaw = 0, pitch = 0; if (at) { const dx = at.x - this.pos.x, dz = at.z - this.pos.z, d = Math.hypot(dx, dz); yaw = (Math.atan2(dx, dz) - this.heading) % (Math.PI * 2); if (yaw > Math.PI) yaw -= Math.PI * 2; if (yaw < -Math.PI) yaw += Math.PI * 2; const far = Math.abs(yaw) > 2.5 ? 0 : 1; yaw = far * Math.max(-1.25, Math.min(1.25, yaw)); pitch = far * Math.max(-0.7, Math.min(0.75, Math.atan2(at.y - 1.6, Math.max(0.6, d)))); if (d < 0.9) yaw = 0; }
    const k = Math.min(1, dt * 7); e.yaw += (yaw - e.yaw) * k; e.pitch += (pitch - e.pitch) * k; e.bend += ((this.target ? Math.max(0, Math.min(0.2, (this.vel - 2.5) * 0.055)) : 0) - e.bend) * k;
    const turnBy = (j, y, p) => { // turn a joint by world angles: left or right, then up or down along the way it faces
      if (!j || Math.abs(y) + Math.abs(p) < 0.004) return; W.identity(); for (let n = j.b.parent; n; n = n.parent) W.premultiply(n.quaternion);
      const f = this.flip ? -1 : 1, h = this.heading + e.yaw * 0.6 * f; y *= f; R1.setFromAxisAngle(AX.set(-Math.cos(h), 0, Math.sin(h)), p); R2.setFromAxisAngle(AX.set(0, 1, 0), y); R1.multiply(R2); j.b.quaternion.premultiply(W).premultiply(R1).premultiply(W.invert());
    };
    turnBy(J.Spine, 0, -e.bend); turnBy(J.Spine2, e.yaw * 0.22, -e.bend * 0.3); turnBy(J.Neck, e.yaw * 0.3, e.pitch * 0.35 + e.bend * 0.6); turnBy(J.Head, e.yaw * 0.4, e.pitch * 0.5 + e.bend * 0.7 + Math.max(0, this.tilt));
  }
}
const W = new THREE.Quaternion(), R1 = new THREE.Quaternion(), R2 = new THREE.Quaternion(), AX = new THREE.Vector3();
