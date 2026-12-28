// How fast a replay runs: a little under real speed, and right down for the part worth seeing. No drawing here, so node can test it.
export const FAST = 0.8, SLOW = 0.24, EDGE = 0.12;
export function pace(shot, at) { if (!shot.slow) return FAST; const [a, b] = shot.slow, d = at < a ? a - at : at > b ? at - b : 0; return d >= EDGE ? FAST : SLOW + (FAST - SLOW) * d / EDGE; }
export const lasts = (shots, dt = 1 / 60) => shots.reduce((n, s) => { let t = s.from; while (t < s.to && n < 60) { t += dt * pace(s, t); n += dt; } return n; }, 0);
// Put the soft shadow under each person to where they are now.
export function places(blobs, people) { const a = blobs.instanceMatrix.array; for (let i = 0; i < blobs.count; i++) a[i * 16 + 13] = -5; people.forEach((r, i) => { if (i >= blobs.count && i * 16 + 15 >= a.length) return; if (!r.visible) return; const k = i * 16; if (k + 15 >= a.length) return; a[k + 12] = r.position.x; a[k + 13] = 0.022; a[k + 14] = r.position.z; }); blobs.instanceMatrix.needsUpdate = true; }
