// Bag time: two hundred on the board, and Tarrant runs on covered in white powder, yelling. The voice is Tarrant's own.
import * as THREE from 'three';
import { Player } from './players.js';
import { KIT } from './tarrant.js';
import { words } from './dogs.js';
import { Fx } from '../sports/fx.js';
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
function shout() { // what is being yelled, up over the head
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.renderOrder = 8; s.visible = false; let said = '';
  s.userData.say = q => { if (q === said) return; said = q; g.clearRect(0, 0, 1024, 256); g.font = 'italic 900 118px "Arial Black",Impact,system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = '#0b1440'; g.strokeText(q, 512, 128, 970); g.fillStyle = '#fff'; g.fillText(q, 512, 128, 970); t.needsUpdate = true; }; return s;
}

// o: { scene, squad, yell(which, how loud), load() gets the model }
export function buildBagTime({ scene, squad, yell, load }) {
  let p = null, on = false, t = 0, legs = [], next = 0, count = 0, puff = 0, face = null, R = 56, stop = 0, held = null, was = false; const sky = words(icon), said = shout(), fx = new Fx(scene, 200); scene.add(sky, said);
  const make = () => { if (p || !squad.assets.models.tarrant) return !!p; p = new Player(squad, 3, { kind: 'tarrant', role: 'bag', x: 0, z: 0, kit: KIT }); for (const m of p.meshes) { const s = m.userData.slot; if (s === 'Kit') m.material = p.skin = powder(p.skin, 'shirt'); else if (s === 'Head') m.material = dusted(m.material, 'face'); else if (s === 'OwnHair') m.material = dusted(m.material, 'hair'); } p.show(false); held = bag(); squad.scene.add(held); held.visible = false; return true; };
  const run = (x, z, v) => p.runTo(x, z, v, 'idle', true);
  // Round and round the pitch, close in. While a ball is being played he goes up and down one side of it, never across.
  let way = 1; const side = () => p.pos.x < 0 ? -1 : 1, lap = busy => {
    if (busy) { const z = p.pos.z > -10 ? rnd(-19, -14) : rnd(-6, -1); run(side() * rnd(7.5, 10), z, rnd(5.4, 6.6)); return; }
    if (Math.random() < 0.16) way = -way; const a = Math.atan2(p.pos.x / 6.5, (p.pos.z + 9.5) / 15) + way * rnd(0.55, 0.95), k = rnd(0.85, 1.2); run(Math.sin(a) * 6.5 * k, -9.5 + Math.cos(a) * 15 * k, rnd(5.6, 7)); };
  const me = {
    get on() { return on; }, get t() { return t; }, get at() { return on ? p.pos : null; }, get man() { return p; }, sky,
    ready: () => Promise.resolve(load()).then(make),
    go(eye, r = 60) { if (!make()) { me.ready(); return false; } on = true; t = 0; next = 0.35; count = 0; puff = 0; stop = 0; was = me.home = false; way = Math.random() < 0.5 ? -1 : 1; R = Math.min(56, r - 4); face = { x: eye.x, z: eye.z }; const a = 2.4; p.dive = p.coast = p.target = null; p.vel = 0; p.pos.x = Math.sin(a) * R; p.pos.z = Math.cos(a) * R; p.heading = -Math.PI + a; p.focus = null; p.show(true); held.visible = true; sky.visible = true; sky.userData.say("IT'S BAG TIME"); p.mode = ''; p.setMode('idle'); run(eye.x + 1.6, eye.z - 4.2, Math.min(9.4, R / 5.6)); legs = []; return true; },
    stop() { on = false; p?.show(false); if (held) held.visible = false; sky.visible = said.visible = false; },
    // busy: a ball is being played, so he keeps to the outfield
    step(dt, time, busy) {
      fx.tick(dt); if (!on) return; t += dt; const k = st(0, 0.5, t) * st(LONG, LONG - 0.6, t); sky.visible = k > 0; sky.userData.beat(time, k * (t < 0.7 ? 1 + 0.25 * Math.sin(t / 0.7 * Math.PI) : 1));
      if (busy && !was && t > 8 && t < LONG - 6 && p.target && p.target.x * p.pos.x < 0) lap(true); was = busy; // about to cross as the bowler comes in: stay this side
      if (!p.target) { // got there
        if (!stop && t < 12) { stop = t; p.focus = face; p.setMode('cheer'); fx.burst(p.pos.x, 1.5, p.pos.z, { n: 60, color: [0xffffff, 0xf1f4f8], size: [0.05, 0.42], spread: 1.7, up: [0.2, 1.9], fall: 0.5, drag: 1.9, life: 2.4, fade: 0.55 }); }
        else if (t > LONG - 6) { p.focus = null; if (me.home) { me.stop(); return; } me.home = true; const a = Math.atan2(p.pos.x, p.pos.z + 9); run(Math.sin(a) * (R + 4), Math.cos(a) * (R + 4) - 4, 8.6); }
        else if (t - stop > 2.4 || busy) { p.focus = null; lap(busy); }
      }
      p.update(dt, time, null); p.root.updateMatrixWorld(true); const h = p.hand('r'); held.position.copy(h); held.rotation.set(0.35 * Math.sin(time * 9), p.heading, 0.4 * Math.sin(time * 7));
      if (t >= next && t < LONG - 0.5) { const w = count ? 1 : 0; count++; next = w ? next + EVERY : EVERY; said.userData.say(LINES[w]); said.userData.t = 0; yell(w, Math.max(w ? 0.5 : 0.95, Math.min(1, 16 / (9 + Math.hypot(p.pos.x - face.x, p.pos.z - face.z))))); fx.burst(p.pos.x, 1.62, p.pos.z, { n: 16, color: 0xffffff, size: [0.03, 0.2], spread: 0.9, up: [0.1, 0.9], fall: 0.6, drag: 2.2, life: 1.3, fade: 0.6 }); }
      const u = said.userData.t = (said.userData.t ?? 9) + dt; said.visible = u < 2.3; if (said.visible) { const far = Math.hypot(p.pos.x - face.x, p.pos.z - face.z), z = (0.5 + far * 0.055) * st(0, 0.12, u) * st(2.3, 2.1, u); said.scale.set(z * 4, z, 1); said.position.set(p.pos.x + 0.02 * Math.sin(u * 60), 2.05 + z * 0.55, p.pos.z); }
      if ((puff -= dt) < 0) { puff = p.vel > 2 ? 0.07 : 0.3; fx.burst(h.x, h.y - 0.05, h.z, { n: 2, color: [0xffffff, 0xeef2f6], size: [0.03, 0.3], spread: 0.35, up: [0, 0.5], fall: 0.35, drag: 1.6, life: 1.7, fade: 0.4 }); } // a trail of it behind him
      if (t > LONG + 1.5) me.stop();
    } }; return me;
}
