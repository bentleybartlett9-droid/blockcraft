// node beat.test.mjs
import assert from 'node:assert/strict'; import * as P from './roll.js'; import { Beat, gap } from './beat.js';
for (let i = 1; i < 40; i++) assert.ok(gap(i) <= gap(i - 1) && gap(i) >= 0.24);
const world = X => { const W = P.world(14, -20); X.setup(W); return W; }, put = (W, d) => { const b = P.bowlAt(0, { x: W.jack.x + d + P.TOUCH, z: W.jack.z, curl: 0 }); W.all.push(b); W.now = b; };
const X = new Beat(); for (let i = 0; i < 12; i++) { const W = world(X); assert.ok(Math.abs(X.far(X.foe, W) - gap(i)) < 1e-6); assert.ok(Math.hypot(X.foe.x - W.jack.x, X.foe.z - W.jack.z) > 0.2); put(W, gap(i) * 0.9); assert.equal(X.bowled(W), 1); } assert.equal(X.score, 12); assert.equal(X.lives, 3);
for (let i = 0; i < 3; i++) { assert.equal(X.done, false); const W = world(X); put(W, 3); assert.equal(X.bowled(W), 0); } assert.ok(X.done); assert.equal(X.score, 12);
{ const X = new Beat(), W = world(X); W.now = null; assert.equal(X.bowled(W), 0); }
console.log('ok beat');
