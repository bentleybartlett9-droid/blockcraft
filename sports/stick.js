// Thumbsticks for every game: walking with one, turning with the other, and neither set off by a worn stick that will not sit still.
// A stick that rests off centre is measured while nobody is touching it, and that much is taken off everything it says from then on.
import * as THREE from 'three';

const KEY = 'sportsTurn', known = new Map();
export const TURN = { free: 'Free hand', play: 'Playing hand', off: 'Off' };
export const turnWith = () => { try { const v = localStorage.getItem(KEY); return TURN[v] ? v : 'free'; } catch { return 'free'; } };
export const setTurnWith = v => { try { localStorage.setItem(KEY, v); } catch { /* private window */ } };
export const nextTurnWith = () => { const k = Object.keys(TURN); setTurnWith(k[(k.indexOf(turnWith()) + 1) % k.length]); };
export const STEP = Math.PI / 6; // one flick turns you this far

const DEAD = 0.24;
// What a stick really says. src: the controller; dt: seconds since last asked.
export function readStick(src, dt) {
  const g = src?.gamepad, a = g?.axes; if (!a) return { x: 0, z: 0 }; const X = a[2] || 0, Z = a[3] || 0, id = src.handedness || 'none', touch = g.buttons?.[3]?.touched; let k = known.get(id); if (!k) known.set(id, k = { ox: 0, oz: 0, ax: X, az: Z, still: 0, feels: false, armed: false, x: 0, z: 0 });
  if (touch) k.feels = true; const off = touch === false && k.feels; // this controller can feel a thumb, and there is none on it
  if (Math.hypot(X - k.ax, Z - k.az) > 0.05 || touch) { k.ax = X; k.az = Z; k.still = 0; } else if ((k.still += dt) > (off ? 0.4 : 2.5) && Math.hypot(k.ax, k.az) < (off ? 0.95 : 0.35)) { k.ox += (k.ax - k.ox) * Math.min(1, dt * 6); k.oz += (k.az - k.oz) * Math.min(1, dt * 6); }
  let x = X - k.ox, z = Z - k.oz; if (off || Math.hypot(X, Z) < 0.15) x = z = 0;
  const m = Math.hypot(x, z), room = Math.max(0.35, 1 - Math.hypot(k.ox, k.oz) * 0.6), q = m < DEAD ? 0 : Math.min(1, (m - DEAD) / (room - DEAD)) / m; k.fx = x; k.fz = z; k.x = x * q; k.z = z * q; return k;
}
export const stickOf = h => known.get(h.src?.handedness || 'none') || { x: 0, z: 0 }; // as it was last read
export const forgetSticks = () => known.clear();
// Both hands at once. hands: [{ src }]; playing: which one holds the bat, racket or ball. Gives how to walk, and -1, 0 or 1 to turn left or right.
export function readSticks(hands, playing, dt) {
  const how = turnWith(), on = hands.filter(h => h.src?.gamepad), out = { x: 0, z: 0, turn: 0, all: { x: 0, z: 0 } }; // all: both sticks together, for steering things that are not you
  for (const h of on) {
    const k = readStick(h.src, dt), mine = h === playing, turner = how === 'play' ? mine : how === 'free' && !mine && on.length > 1; out.all.x += k.x; out.all.z += k.z;
    if (!turner) { k.armed = false; out.x += k.x; out.z += k.z; continue; }
    const side = Math.abs(k.fx || 0); if (side < 0.32) k.armed = true; else if (k.armed && side > 0.68 && side > Math.abs(k.fz) * 1.5) { k.armed = false; out.turn = Math.sign(k.fx); } // one flick, one turn: it has to come back to the middle first
  }
  const m = Math.hypot(out.x, out.z); if (m > 1) { out.x /= m; out.z /= m; } return out;
}
const at = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
// Turn the player on the spot, about their own head. way: 1 is to the right.
export function turnRig(rig, camera, way) { camera.updateWorldMatrix(true, false); at.setFromMatrixPosition(camera.matrixWorld).setY(0); const a = -way * STEP; rig.position.sub(at).applyAxisAngle(up, a).add(at); rig.rotation.y += a; rig.updateMatrixWorld(true); return a; }
