// From a swing to a throw. Shared by the headset, the mouse and touch, and the computer's players.
import { HEAD, SPOTS, BALL_R } from './physics.js';
import { isSplit } from './score.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const BALLS = [ // pounds, kilograms, colours
  { lb: 8, kg: 3.63, a: '#ff5fa2', b: '#ffd1e6' }, { lb: 10, kg: 4.54, a: '#19a974', b: '#b8ffd9' }, { lb: 12, kg: 5.44, a: '#ff8a1f', b: '#ffe08a' },
  { lb: 14, kg: 6.35, a: '#1d5fe0', b: '#9fd0ff' }, { lb: 15, kg: 6.8, a: '#7a2be0', b: '#ff7ad9' }, { lb: 16, kg: 7.26, a: '#15161c', b: '#d8283c' }];
// help: how much a wobbly swing is straightened, how much the game points it at the pins for you, and how much it allows for the hook.
export const HELP = { easy: { name: 'Easy', yaw: 0.16, point: 1, hook: 1, spin: 0.75 }, normal: { name: 'Normal', yaw: 0.26, point: 0.6, hook: 0.5, spin: 1 }, pro: { name: 'Pro', yaw: 0.45, point: 0, hook: 0, spin: 1.15 } };
// How far sideways a spinning ball has moved by the time it gets to the pins.
export const hookOf = (side, v) => -Math.sign(side) * 0.041 * Math.abs(side) ** 0.93 * (7.5 / v) ** 1.5;
// Where to send the ball to knock down what is standing.
export function bestLine(left, hand = 1) {
  if (!left.length || left.includes(1)) return 0.055 * hand;
  const P = left.map(n => SPOTS[n - 1]), front = Math.max(...P.map(p => p[1])), key = P.filter(p => p[1] > front - 0.01).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]))[0]; if (P.length === 1) return key[0];
  const mean = P.reduce((s, p) => s + p[0], 0) / P.length; return clamp(key[0] + (isSplit(left) ? -Math.sign(mean - key[0]) * 0.1 : clamp((mean - key[0]) * 0.5, -0.06, 0.06)), -0.48, 0.48);
}
// speed: of the hand, m/s. yaw: which way the swing went, radians, + to the right. twist: of the wrist, rad/s, + anticlockwise seen from behind.
export function launch({ x, y = 0.2, z = 0, speed, yaw, twist = 0, vy = 0 }, { help = 'easy', kg = 6.35, left = [], hand = 1 } = {}) {
  const H = HELP[help] || HELP.easy, v = clamp(2.4 + speed * 1.12 * (1.1 - (kg - 3.63) * 0.045), 4.2, 11.5), side = Math.sign(twist) * clamp((Math.abs(twist) - 2) * 1.35 * H.spin, 0, 27), far = HEAD + z;
  const to = bestLine(left, hand) * H.point + x * (1 - H.point), swing = clamp(yaw, -0.7, 0.7) * H.yaw, vx = v * (Math.atan2(to - x, far) + swing) - hookOf(side, v) * H.hook * v / far;
  return { x, y: Math.max(BALL_R, y), z, vx, vy: clamp(vy * 0.35, -1.6, 0.9), vz: -v, side, roll: -v * 3, kg };
}
export const SKILL = { easy: { name: 'Rookie', miss: 0.36, v: 6.4, side: 0, wobble: 0.8 }, club: { name: 'Club bowler', miss: 0.17, v: 7.3, side: 9, wobble: 0.4 }, pro: { name: 'Pro', miss: 0.07, v: 8, side: 17, wobble: 0.2 } };
const bell = () => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return (s - 3) / 0.707; };
export function botThrow(left, skill = 'club', x0 = 0.18) { // the computer works out the right line, then misses it by as much as its skill allows
  const k = SKILL[skill], first = left.length > 6, side = first ? k.side + bell() * 1.2 : k.side * 0.25, v = k.v + bell() * k.wobble * 0.5, to = bestLine(left) + bell() * k.miss, x = first ? x0 : clamp(-bestLine(left) * 0.5, -0.25, 0.25);
  return { x, y: 0.16, z: -0.1, vx: (to - x - hookOf(side, v)) * v / (HEAD - 0.1), vy: 0, vz: -v, side, roll: -v * 3, kg: 6.35 };
}
