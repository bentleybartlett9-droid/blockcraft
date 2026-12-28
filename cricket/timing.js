// Shot timing: was the bat at its quickest when it met the ball? The speed of the bat is written down all the time, and a moment
// after each shot (so the follow-through counts too) it is compared with when the ball got there.
import * as THREE from 'three';

const KEEP = 0.75, AFTER = 0.13, NEAR = 0.88; // seconds of swing kept, how long to wait for the rest of it, and how close to its best speed still counts as the best part
// log: [{ t, v }] oldest first. Returns seconds early (minus) or late (plus), 0 for right on time, or null when it was not really a swing.
export function timed(log, at, before = 0.26, after = AFTER) {
  const L = log.filter(q => q.t >= at - before && q.t <= at + after); if (L.length < 3) return null; let k = 0; L.forEach((q, i) => { if (q.v > L[k].v) k = i; }); if (L[k].v < 4.2) return null;
  let a = k, b = k; while (a > 0 && L[a - 1].v >= L[k].v * NEAR) a--; while (b < L.length - 1 && L[b + 1].v >= L[k].v * NEAR) b++; // the fastest part of the swing
  return at < L[a].t ? L[a].t - at : at > L[b].t ? L[b].t - at : 0; // still speeding up when it got there: late. Already slowing down: early
}
export function verdict(d, quality = 1, hit = true) { // what to call it: [words, colour, where on the bar from -1 to 1]
  const u = Math.max(-1, Math.min(1, d / 0.11)), n = Math.abs(d), w = d < 0 ? 'early' : 'late';
  if (n < 0.014) return hit ? quality > 0.6 ? ['Perfect timing', '#4be08a', u] : ['Good timing', '#a6e05a', u] : ['Right on time, wrong line', '#a6e05a', u];
  return n < 0.05 ? [`A touch ${w}`, '#ffd34d', u] : n < 0.11 ? [`Too ${w}`, '#ff9f43', u] : [`Far too ${w}`, '#ff6b6b', u];
}
export class Timing {
  constructor(scene, tex, font) {
    this.log = []; this.wait = null; this.last = null; this.font = font; this.left = 0;
    this.t = tex(512, 150, () => {}); this.m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.732), new THREE.MeshBasicMaterial({ map: this.t, transparent: true, depthTest: false, toneMapped: false })); this.m.renderOrder = 8; this.m.visible = false; scene.add(this.m);
  }
  note(t, v) { const L = this.log; if (L.length && t - L.at(-1).t > 0.2) L.length = 0; L.push({ t, v }); while (L[0].t < t - KEEP) L.shift(); }
  judge(t, quality, hit, done) { this.wait = { t, quality, hit, done }; }
  clear() { this.wait = null; this.left = 0; this.m.visible = false; }
  step(time, dt) {
    if (this.left > 0 && (this.left -= dt) <= 0) this.m.visible = false; const w = this.wait; if (!w || time < w.t + (w.hit ? AFTER : 0.24)) return;
    this.wait = null; const d = w.hit ? timed(this.log, w.t) : timed(this.log, w.t, 0.42, 0.24); if (d === null) return; const v = verdict(d, w.quality, w.hit); this.last = d; this.draw(v); w.done?.(v, d);
  }
  draw([words, color, u]) {
    const g = this.t.userData.g, W = 512, x = q => W / 2 + q * 210, bar = g.createLinearGradient(x(-1), 0, x(1), 0); g.clearRect(0, 0, W, 150); [[0, '#e0453a'], [0.22, '#f08a24'], [0.38, '#f6c935'], [0.46, '#2fcf78'], [0.54, '#2fcf78'], [0.62, '#f6c935'], [0.78, '#f08a24'], [1, '#e0453a']].forEach(q => bar.addColorStop(...q));
    g.fillStyle = 'rgba(9,16,44,.8)'; g.beginPath(); g.roundRect(4, 4, W - 8, 142, 26); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 50px ${this.font}`; g.fillStyle = color; g.fillText(words, W / 2, 44, W - 40);
    g.fillStyle = bar; g.beginPath(); g.roundRect(x(-1), 82, 420, 26, 13); g.fill(); g.font = `700 22px ${this.font}`; g.fillStyle = '#b9c5ea'; g.textAlign = 'left'; g.fillText('EARLY', x(-1), 128); g.textAlign = 'right'; g.fillText('LATE', x(1), 128);
    g.fillStyle = '#fff'; g.strokeStyle = '#0a1230'; g.lineWidth = 5; g.beginPath(); g.roundRect(x(u * 0.97) - 8, 72, 16, 46, 8); g.stroke(); g.fill(); this.t.needsUpdate = true; this.m.visible = true; this.left = 2.1;
  }
}
