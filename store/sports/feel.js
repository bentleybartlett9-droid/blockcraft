// Vibration. A pattern is a list of [strength 0-1, milliseconds, silence after it], played one after another in one hand.
export const FEEL = {
  sweet: [[1, 20, 4], [0.35, 26]], // the middle: one clean knock
  thud: [[0.85, 34, 6], [0.6, 26, 8], [0.45, 26, 10], [0.25, 24]], // off the middle: it shudders in your hand
  frame: [[1, 14, 14], [0.95, 14, 14], [0.8, 14, 14], [0.6, 14, 14], [0.4, 14]], // off the rim: it rattles
  crack: [[1, 45, 4], [0.5, 40]], sting: [[1, 26, 10], [0.9, 24, 12], [0.8, 24, 14], [0.65, 24, 16], [0.5, 24, 18], [0.3, 24]], // a bat in the middle, and near the hands
  tip: [[0.5, 12]], tick: [[0.22, 12]], pop: [[0.6, 16, 8], [0.25, 14]], cord: [[0.3, 16, 20], [0.2, 16]],
  good: [[0.4, 40, 60], [0.6, 60]], win: [[0.5, 60, 70], [0.5, 60, 70], [0.95, 220]], lose: [[0.5, 90, 60], [0.25, 160]],
};
// pulse(hand, strength, ms) is the game's own way to shake a controller. Call tick(dt) every frame.
export function feel(pulse) {
  const now = new Map(), hums = new Map(); let t = 0;
  return {
    play(h, name, k = 1) { if (!h) return; const p = typeof name === 'string' ? FEEL[name] : name; let at = t; const q = p.map(([s, ms, gap = 0]) => { const e = { at, s: s * k, ms }; at += (ms + gap) / 1000; return e; }); now.set(h, { q, end: at }); this.run(h); },
    // Something that goes on: call it every frame with how strong it is. A knock always beats it.
    hum(h, s) { if (!h) return; if (s < 0.03) { hums.delete(h); return; } const m = hums.get(h) || { next: 0 }; m.s = s; hums.set(h, m); if (now.has(h) || t < m.next) return; m.next = t + 0.045; pulse(h, Math.min(1, s), 50); },
    run(h) { const p = now.get(h); while (p.q.length && p.q[0].at <= t + 0.004) { const e = p.q.shift(); pulse(h, Math.min(1, e.s), e.ms); } if (!p.q.length && t >= p.end) now.delete(h); },
    tick(dt) { t += dt; for (const h of now.keys()) this.run(h); },
    stop() { now.clear(); hums.clear(); },
  };
}
