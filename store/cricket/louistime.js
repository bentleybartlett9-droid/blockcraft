// Louis time: three boundaries in a row, and the French bulldog gets on, pinches a ball and goes for a run round the ground.
import * as THREE from 'three';
import { Player } from './players.js';
import { KIT } from './louis.js';
import { words } from './dogs.js';
import { Fx } from '../sports/fx.js';
export const LONG = 30, STREAK = 3;
const st = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, rnd = (a, b) => a + Math.random() * (b - a);
// How many boundaries in a row this makes. A wide in the middle does not spoil it.
export const streak = (n, r) => r.wide ? n : r.runs >= 4 && !r.wicket ? n + 1 : 0;

// o: { scene, squad, load() gets the model, bark(how high, how loud) }
export function buildLouisTime({ scene, squad, load, bark }) {
  let p = null, on = false, t = 0, face = null, R = 56, way = 1, stop = 0, home = false, was = false, kept = false, woof = 0, after = 0, dust = 0; const sky = words(), fx = new Fx(scene, 60); scene.add(sky);
  const held = new THREE.Mesh(new THREE.SphereGeometry(0.05, 18, 12), new THREE.MeshLambertMaterial({ color: 0xb3161f })); held.visible = false; scene.add(held);
  const make = () => { if (p || !squad.assets.models.louis) return !!p; p = new Player(squad, 5, { kind: 'louis', role: 'mascot', x: 0, z: 0, kit: KIT }); p.show(false); return true; };
  const run = (x, z, v) => p.runTo(x, z, v, 'idle', true);
  const front = () => run(face.x + 1.5, face.z - 3.8, Math.min(9.6, R / 5.4)), aside = () => { const s = p.pos.x < face.x ? -1 : 1, x = face.x + s * 6, z = face.z - 1.5; kept = true; p.focus = null; run(x, z, Math.max(5, Math.min(9.6, Math.hypot(x - p.pos.x, z - p.pos.z) / 2))); }; // a ball is on its way before he has got to you: he waits beside the pitch
  const lap = busy => { // round the outfield, and in close to the pitch when nobody is playing
    if (Math.random() < 0.2) way = -way; const a = Math.atan2(p.pos.x, p.pos.z + 10) + way * rnd(0.4, 0.8), r = busy ? rnd(34, R - 8) : rnd(20, R - 14); run(Math.sin(a) * r, -10 + Math.cos(a) * r, rnd(6.2, 7.6)); };
  const me = {
    get on() { return on; }, get t() { return t; }, get at() { return on ? p.pos : null; }, get man() { return p; }, sky,
    ready: () => Promise.resolve(load()).then(make),
    go(eye, r = 60) {
      if (!make()) { me.ready(); return false; } on = true; t = woof = after = stop = 0; was = home = kept = false; way = Math.random() < 0.5 ? -1 : 1; R = Math.min(56, r - 4); face = { x: eye.x, z: eye.z }; const a = 2.2; p.dive = p.coast = p.target = p.focus = null; p.vel = 0; p.pos.x = Math.sin(a) * R; p.pos.z = -10 + Math.cos(a) * R; p.heading = -Math.PI + a; p.show(true); held.visible = true; p.mode = ''; p.setMode('idle');
      sky.visible = true; sky.userData.say('LOUIS TIME'); front(); return true; },
    stop() { on = false; p?.show(false); held.visible = sky.visible = false; },
    // busy: a ball is being played, so he keeps right out of it. chasers: fielders who go after him.
    step(dt, time, busy, chasers = []) {
      fx.tick(dt); if (!on) return; t += dt; const k = st(0, 0.5, t) * st(LONG, LONG - 0.6, t); sky.visible = k > 0; sky.userData.beat(time, k * (t < 0.7 ? 1 + 0.25 * Math.sin(t / 0.7 * Math.PI) : 1));
      if (!stop && busy && !kept && t < LONG - 8) aside(); else if (!busy && kept) { kept = false; front(); } else if (stop && busy && !was && Math.hypot(p.pos.x, p.pos.z + 10) < 24) { p.focus = null; const s = p.pos.x < 0 ? -1 : 1; run(s * 34, p.pos.z - 4, 8.5); } was = busy; // out of the way, and not across the pitch
      if (!p.target) {
        if (kept && t < LONG - 6) p.focus = face; else if (!stop) { kept = false; stop = t; p.focus = face; p.setMode('cheer'); }
        else if (t > LONG - 6) { p.focus = null; if (home) { me.stop(); return; } home = true; const a = Math.atan2(p.pos.x, p.pos.z + 10); run(Math.sin(a) * (R + 3), -10 + Math.cos(a) * (R + 3), 8.4); }
        else if (t - stop > 1.9 || busy) { p.focus = null; lap(busy); }
      }
      if (!busy && t > 1.2 && t < 24 && (after -= dt) < 0) { after = 0.45; chasers.forEach((f, i) => { const d = Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z); if (d > 1.8) f.runTo(p.pos.x + (i ? 1.1 : -1.1), p.pos.z + 0.9, Math.min(6.8, d / 0.45), 'idle', true); }); }
      p.update(dt, time, null); p.root.updateMatrixWorld(true); const h = p.hand('r'); held.position.set(h.x, h.y + 0.02, h.z); held.rotation.x += dt * 2;
      if ((woof -= dt) < 0) { woof = Math.random() < 0.45 ? 0.3 : rnd(1.6, 3.4); bark(rnd(0.68, 0.76), Math.max(0.14, Math.min(0.9, 11 / (7 + Math.hypot(p.pos.x - face.x, p.pos.z - face.z))))); }
      if (p.vel > 3 && (dust -= dt) < 0) { dust = 0.16; fx.burst(p.pos.x, 0.05, p.pos.z, { n: 2, color: [0x8c9a55, 0xb9a878], size: [0.03, 0.14], spread: 0.4, up: [0.3, 0.9], fall: 3, drag: 2, life: 0.6, fade: 0.5 }); }
      if (t > LONG + 1.5) me.stop();
    } }; return me;
}
