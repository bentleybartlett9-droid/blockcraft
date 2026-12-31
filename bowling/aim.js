// From a swing to a throw. Shared by the headset, the mouse and touch, and the computer's players.
import { HEAD, SPOTS, BALL_R, BIG, OILS } from './physics.js';
import { isSplit } from './score.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const BALLS = [ // pounds, kilograms, colours
  { lb: 8, kg: 3.63, a: '#ff5fa2', b: '#ffd1e6' }, { lb: 10, kg: 4.54, a: '#19a974', b: '#b8ffd9' }, { lb: 12, kg: 5.44, a: '#ff8a1f', b: '#ffe08a' },
  { lb: 14, kg: 6.35, a: '#1d5fe0', b: '#9fd0ff' }, { lb: 15, kg: 6.8, a: '#7a2be0', b: '#ff7ad9' }, { lb: 16, kg: 7.26, a: '#15161c', b: '#d8283c' }];
// help: how much a wobbly swing is straightened, how much the game points it at the pins for you, and how much it allows for the hook.
export const HELP = { easy: { name: 'Easy', yaw: 0.3, wrist: 3, point: 0.52, hook: 0.6, spin: 0.8 }, normal: { name: 'Normal', yaw: 0.36, wrist: 2, point: 0.2, hook: 0.2, spin: 1 }, pro: { name: 'Pro', yaw: 0.6, wrist: 1.2, point: 0, hook: 0, spin: 1.15 }, real: { name: 'None', yaw: 0.85, wrist: 0.5, point: 0, hook: 0, spin: 1.3 } };
// How far sideways a spinning ball has moved by the time it gets to the pins.
export const hookOf = (side, v) => -Math.sign(side) * 0.041 * Math.abs(side) ** 0.93 * (7.5 / v) ** 1.5;
// Where to send the ball to knock down what is standing.
const spotOf = (n, big) => big ? BIG[n - 1].slice(1) : SPOTS[n - 1];
export function bestLine(left, hand = 1, big = false) {
  if (!left.length || left.includes(1)) return 0.055 * hand;
  const P = left.map(n => spotOf(n, big)), front = Math.max(...P.map(p => p[1])), key = P.filter(p => p[1] > front - 0.01).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]))[0]; if (P.length === 1) return key[0];
  const mean = P.reduce((s, p) => s + p[0], 0) / P.length; return clamp(key[0] + (!big && isSplit(left) ? -Math.sign(mean - key[0]) * 0.1 : clamp((mean - key[0]) * 0.5, -0.06, 0.06)), -0.48, 0.48);
}
// Fewest pins: the outside edge of whatever stands furthest out, on the side you are aiming for.
export function wideLine(left, side = 1) { const P = left.map(n => SPOTS[n - 1][0]).filter(x => x * side >= 0), x = P.length ? P.reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a) : side * 0.4; return clamp(x + side * 0.05, -0.495, 0.495); }
// Where a ball is when it has gone d metres: straight on, with the hook coming in late.
export const pathAt = (L, d, oil = 'house') => { const v = -L.vz, far = HEAD + L.z; return L.x + L.vx / v * d + hookOf(L.side, v) * (OILS[oil]?.hook || 1) * (d / far) ** 2; };
// How a wrist, the stick or the slider becomes spin. dial: -1 (hook left) to 1 (hook right).
export const dialTwist = v => Math.abs(v) < 0.06 ? 0 : -Math.sign(v) * (1.2 + Math.abs(v) * 11);
// Everybody's wrist rolls a little as they let go. This much of it is ignored, and only a real twist spins the ball.
export const wristSpin = (twist, help) => { const d = (HELP[help] || HELP.easy).wrist, a = Math.abs(twist); return a <= d ? 0 : Math.sign(twist) * (a - d + 1.2); };
// Most people swing a bit across their body. After a few balls the game knows which way yours goes and takes most of it off (not on Pro).
export const straighten = (yaw, arm, help) => /pro|real/.test(help) || !arm ? yaw : yaw - clamp(arm.yaw * Math.min(1, arm.n / 3) * 0.85, -0.25, 0.25);
export function learnSwing(arm, yaw) { const a = arm || { yaw: 0, n: 0 }, k = Math.max(0.12, 1 / (a.n + 1)); return { yaw: a.yaw + (clamp(yaw, -0.5, 0.5) - a.yaw) * k, n: Math.min(40, a.n + 1) }; }
// speed: of the hand, m/s. yaw: which way the swing went, radians, + to the right. twist: of the wrist, rad/s, + anticlockwise seen from behind.
export function launch({ x, y = 0.2, z = 0, speed, yaw, twist = 0, vy = 0 }, { help = 'easy', kg = 6.35, left = [], hand = 1, oil = 'house', big = false, low = false, tune = null } = {}) { // tune: what you have trained, in your career
  const H = HELP[help] || HELP.easy, v = clamp(2.4 + speed * 1.12 * (1.1 - (kg - 3.63) * 0.045), 4.2, 11.5), far = HEAD + z; let side = Math.sign(twist) * clamp((Math.abs(twist) - 1.2) * 1.9 * H.spin * (tune?.spin ?? 1), 0, 25);
  const to = (low ? wideLine(left, Math.sign(yaw + x * 0.05) || 1) : bestLine(left, hand, big)) * H.point + x * (1 - H.point), swing = clamp(yaw, -0.7, 0.7) * H.yaw * (tune?.line ?? 1), out = () => v * Math.atan2(to - x, far) - hookOf(side, v) * (OILS[oil]?.hook || 1) * H.hook * v / far; let vx = out();
  if (H.hook) for (let i = 0; i < 14; i++) { const L = { x, z, vx, vz: -v, side }; if (![6, 8, 10, 12, 14].some(d => Math.abs(pathAt(L, d, oil)) > 0.43)) break; side *= 0.9; vx = out(); } // with help on, no more spin than the lane has room for
  vx += v * swing;
  return { x, y: Math.max(BALL_R, y), z, vx, vy: clamp(vy * 0.35, -1.6, 0.9), vz: -v, side, roll: -v * 3, kg };
}
export const SKILL = { easy: { name: 'Rookie', miss: 0.27, v: 6.6, side: 0, wobble: 0.7 }, club: { name: 'Club bowler', miss: 0.17, v: 7.4, side: 9, wobble: 0.35 }, pro: { name: 'Pro', miss: 0.062, v: 8, side: 17, wobble: 0.2 }, champ: { name: 'Champion', miss: 0.03, v: 8.3, side: 19, wobble: 0.1 }, crank: { name: 'Big hook', miss: 0.14, v: 7.7, side: 27, wobble: 0.4 }, ace: { name: 'Legend', miss: 0.012, v: 8.3, side: 21, wobble: 0.05 } };
const bell = () => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return (s - 3) / 0.707; };
export function botThrow(left, skill = 'club', x0 = 0.18, { oil = 'house', low = false, big = false } = {}) { // the computer works out the right line, then misses it by as much as its skill allows
  const k = typeof skill === 'object' ? skill : SKILL[skill], first = left.length > 6, side = low ? 0 : first ? k.side + bell() * 1.2 : k.side * 0.25, v = k.v + bell() * k.wobble * 0.5, aim = low && left.length ? wideLine(left, Math.random() < 0.5 ? -1 : 1) : bestLine(left, 1, big), to = aim + bell() * k.miss * (low ? 0.4 : 1), x = low ? aim * 0.8 : first ? x0 : clamp(-aim * 0.5, -0.25, 0.25);
  return { x, y: 0.16, z: -0.1, vx: (to - x - hookOf(side, v) * (OILS[oil]?.hook || 1)) * v / (HEAD - 0.1), vy: 0, vz: -v, side, roll: -v * 3, kg: 6.35 };
}
