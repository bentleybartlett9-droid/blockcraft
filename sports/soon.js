// One heavy job for each picture. Drawing a scoreboard and handing it to the graphics chip takes a headset longer than one picture lasts, and three or four of them used to land just as the ball was hit.
import { Texture } from 'three';
const now = () => performance.now(), set = Object.getOwnPropertyDescriptor(Texture.prototype, 'needsUpdate').set, jobs = new Map(), waiting = new Set(); let last = -1e9, rest = 0;
const still = () => now() - last > 250; // nothing is being drawn, so there is nothing to hold up
// Do this in one of the next pictures. The same key again takes the place of the one before.
export const soon = (key, job) => { if (still()) { jobs.delete(key); job(); } else jobs.set(key, job); };
// A drawn picture that waits its turn whenever it changes. The first time it goes straight over.
export const gentle = t => { let n = 0; Object.defineProperty(t, 'needsUpdate', { configurable: true, set(v) { if (v !== true) return; if (!n++ || still()) { waiting.delete(t); set.call(t, true); } else waiting.add(t); } }); return t; };
// Every picture, before it is drawn.
export const flow = () => {
  last = now(); if (rest > 0) { rest--; return; } // one missed picture is hard to see. Three in a row are not
  for (const t of waiting) { waiting.delete(t); set.call(t, true); rest = 2; return; }
  for (const [k, job] of jobs) { jobs.delete(k); job(); return; }
};
