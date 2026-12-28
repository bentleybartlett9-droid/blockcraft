// Shot timing: was the bat at its quickest when it met the ball? The speed of the bat is written down all the time, and a moment
// after each shot (so the follow-through counts too) it is compared with when the ball got there.

const KEEP = 0.75, AFTER = 0.13, NEAR = 0.88; // seconds of swing kept, how long to wait for the rest of it, and how close to its best speed still counts as the best part
// log: [{ t, v }] oldest first. Returns seconds early (minus) or late (plus), 0 for right on time, or null when it was not really a swing.
export function timed(log, at, before = 0.26, after = AFTER) {
  const L = log.filter(q => q.t >= at - before && q.t <= at + after); if (L.length < 3) return null; let k = 0; L.forEach((q, i) => { if (q.v > L[k].v) k = i; }); if (L[k].v < 4.2) return null;
  let a = k, b = k; while (a > 0 && L[a - 1].v >= L[k].v * NEAR) a--; while (b < L.length - 1 && L[b + 1].v >= L[k].v * NEAR) b++; // the fastest part of the swing
  return at < L[a].t ? L[a].t - at : at > L[b].t ? L[b].t - at : 0; // still speeding up when it got there: late. Already slowing down: early
}
// Keeps the speed of the bat, and works out each shot a moment later for the page of your shots. Nothing is shown while you play.
export class Timing {
  constructor() { this.log = []; this.wait = null; }
  note(t, v) { const L = this.log; if (L.length && t - L.at(-1).t > 0.2) L.length = 0; L.push({ t, v }); while (L[0].t < t - KEEP) L.shift(); }
  judge(t, done) { this.wait = { t, done }; }
  clear() { this.wait = null; }
  step(time) { const w = this.wait; if (!w || time < w.t + AFTER) return; this.wait = null; const d = timed(this.log, w.t); if (d !== null) w.done(d); }
}
