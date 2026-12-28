import assert from 'node:assert/strict';
import { pace, lasts, places, FAST, SLOW } from './reel.js';
const s = { from: 0, to: 2, slow: [1, 1.4] };
assert.equal(pace(s, 0.2), FAST); assert.ok(Math.abs(pace(s, 1.2) - SLOW) < 1e-9); assert.ok(pace(s, 0.95) > SLOW && pace(s, 0.95) < FAST); assert.equal(pace({ from: 0, to: 1 }, 0.5), FAST);
assert.ok(lasts([s]) > 3 && lasts([s]) < 4.6, String(lasts([s])));
assert.ok(lasts([{ from: 0, to: 1e9 }]) <= 61); // never for ever
const b = { count: 3, instanceMatrix: { array: new Float32Array(48) } }; places(b, [{ visible: true, position: { x: 2, z: 5 } }, { visible: false, position: { x: 1, z: 1 } }]); assert.equal(b.instanceMatrix.array[12], 2); assert.equal(b.instanceMatrix.array[14], 5); assert.equal(b.instanceMatrix.array[29], -5);
console.log('replay reel ok');
