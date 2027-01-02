// Cricket physics and rules. No three.js in here, so it can be tested in node.
// Units: metres, seconds. Striker's stumps at z=0, bowler's stumps at z=-20.12, y up.
export const PITCH = 20.12, CREASE = 1.22, BALL_R = 0.036, BALL_M = 0.156;
export const FIELD = { cx: 0, cz: -10, r: 65 };
export const STUMP_H = 0.711, STUMP_HALF_W = 0.114;
const G = 9.81, DRAG = 0.0065;

// Bat space: origin at the bottom hand, blade runs along -Y, hitting face is +Z.
export const BLADE = { x: 0.054, yTop: -0.13, yBot: -0.69, zFront: 0.02, zBack: -0.034, sweet: -0.50 };

const v = (x = 0, y = 0, z = 0) => ({ x, y, z });
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const len = a => Math.sqrt(dot(a, a));
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const mix = (a, b, t) => a + (b - a) * t;

export function rotate(q, p) {
  const tx = 2 * (q.y * p.z - q.z * p.y), ty = 2 * (q.z * p.x - q.x * p.z), tz = 2 * (q.x * p.y - q.y * p.x);
  return v(p.x + q.w * tx + q.y * tz - q.z * ty, p.y + q.w * ty + q.z * tx - q.x * tz, p.z + q.w * tz + q.x * ty - q.y * tx);
}
const conj = q => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
function nlerp(a, b, t) {
  const s = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0 ? -1 : 1;
  const q = { x: mix(a.x, s * b.x, t), y: mix(a.y, s * b.y, t), z: mix(a.z, s * b.z, t), w: mix(a.w, s * b.w, t) };
  const l = Math.hypot(q.x, q.y, q.z, q.w);
  q.x /= l; q.y /= l; q.z /= l; q.w /= l;
  return q;
}

// ---------- delivery ----------
// b: {p, v, swing, turn, keep, spun, lift, bounced}. lift: how much the pitch makes it bounce.
// Every ground has its own pitch.
export const PITCHES = {
  mcg: { note: 'A fair pitch' }, colossus: { note: 'A true pitch under a huge crowd' }, gabba: { note: 'Quick, with extra bounce', lift: 1.14, keep: 1.03 }, scg: { note: 'Takes spin', turn: 1.25, lift: 0.97 },
  adelaide: { note: 'The ball swings', swing: 1.3 }, arena: { note: 'Flat and good for hitting', turn: 0.8, swing: 0.8 }, village: { note: 'Slow, low and bumpy', lift: 0.9, keep: 0.95, bumps: 0.09 },
  hobart: { note: 'Green, and the ball moves about', swing: 1.25, lift: 1.04 }, perth: { note: 'The fastest and bounciest of all', lift: 1.2, keep: 1.05, swing: 0.95 }, eden: { note: 'Slow and dusty, with big turn', turn: 1.32, lift: 0.93, keep: 0.96 }, lords: { note: 'Swings all day, and seams', swing: 1.4, turn: 0.95 },
  alps: { note: 'Green and cold. It seams and swings', swing: 1.32, lift: 1.05 }, table: { note: 'Hard and quick, with steep bounce', lift: 1.17, keep: 1.04 }, palm: { note: 'Fast and true, with a sea breeze', lift: 1.08, keep: 1.05, turn: 0.88, swing: 1.1 },
  lahore: { note: 'Flat, with late swing', swing: 1.2, turn: 1.05, lift: 0.94 }, fort: { note: 'Turns from the first ball', turn: 1.38, lift: 0.95, swing: 0.85 }, delta: { note: 'Low and slow, and it grips', turn: 1.26, lift: 0.86, keep: 0.92 },
  kite: { note: 'Dry, and the ball skids on', turn: 1.14, lift: 0.96, keep: 1.05 }, emerald: { note: 'Soft and damp, and swings all day', swing: 1.38, lift: 0.93, keep: 0.96 }, baobab: { note: 'Baked and cracked, with odd bounce', lift: 1.02, turn: 1.08, bumps: 0.07 },
  yard: { note: 'Bumpy grass, a soft ball and a short boundary', lift: 0.9, keep: 0.93, bumps: 0.06, swing: 0.8 },
  orroroo: { note: 'Dry and dusty, and takes spin', turn: 1.18, lift: 0.96, bumps: 0.05 }, brokenhill: { note: 'Baked hard: quick, with bounce', lift: 1.09, keep: 1.02, swing: 0.85 },
};
export function stepDelivery(b, dt) {
  const s = len(b.v), k = DRAG * s;
  // In the air: a seamer swings late, a spinner drifts the other way first and then dips.
  const late = b.bounced ? 0 : clamp((b.p.z + 17) / 6.2, 0.12, 2), rip = b.bounced || !b.spun ? 0 : b.turn;
  b.v.x += (-k * b.v.x + late * b.swing - 0.4 * rip) * dt;
  b.v.y += (-G - k * b.v.y - (0.45 * Math.abs(rip) + (b.bounced ? 0 : b.dip)) * late) * dt;
  b.v.z += -k * b.v.z * dt;
  b.p.x += b.v.x * dt; b.p.y += b.v.y * dt; b.p.z += b.v.z * dt;
  if (b.p.y < BALL_R && b.v.y < 0) {
    b.p.y = BALL_R;
    b.v.y *= -0.57 * (b.bounced ? 1 : b.lift);
    if (!b.bounced) { b.bounced = true; b.v.z *= b.keep; b.v.x += b.turn; b.bounceAt = { ...b.p }; }
    return true;
  }
  return false;
}

export const newDelivery = (p, vel, d) =>
  ({ p: { ...p }, v: { ...vel }, swing: d.swing, turn: d.turn, keep: d.keep, spun: d.kind === 'spin', lift: d.lift ?? 1, dip: d.dip || 0, bounced: false, bounceAt: null });

function fly(p, vel, d, zEnd) {
  const b = newDelivery(p, vel, d);
  let t = 0;
  while (b.p.z < zEnd && t < 4) { stepDelivery(b, 1 / 400); t += 1 / 400; }
  // A ball that never lands before zEnd is carried on to find where it would land.
  const at = { x: b.p.x, y: b.p.y, t };
  while (!b.bounced && t < 5) { stepDelivery(b, 1 / 400); t += 1 / 400; }
  return { at, bz: b.bounceAt ? b.bounceAt.z : 10 };
}

// Find the release velocity that pitches `length` metres from the stumps and passes the batter at `line`.
export function solveDelivery(release, d) {
  const zEnd = -CREASE - 0.2;
  let vx = 0, vy = 0;
  const mk = (x, y) => v(x, y, Math.sqrt(Math.max(25, d.speed * d.speed - x * x - y * y)));
  for (let i = 0; i < 4; i++) {
    let lo = -14, hi = 9; // more upward speed always lands it closer to the batter
    for (let k = 0; k < 14; k++) {
      vy = (lo + hi) / 2;
      if (fly(release, mk(vx, vy), d, zEnd).bz < -d.length) lo = vy; else hi = vy;
    }
    const at = fly(release, mk(vx, vy), d, zEnd).at;
    vx += (d.line - at.x) / at.t;
  }
  const vel = mk(vx, vy);
  return { vel, arrive: fly(release, vel, d, zEnd).at };
}

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
// pad: extra reach of the bat (m). guide: how much the ball follows your swing. spare: chance that a ball heading for the stumps is bowled past them instead. mercy: chance that a hit in the air is not caught. early: how early a swing may be (s). carry: how much of a big hit's extra speed survives.
// rip: how far spin turns. bend: how much it swings. aim: how closely a hit goes where you swung. help: how much a gentle swing is boosted. carry: how much of a hard hit's speed is kept.
export const LEVELS = {
  rookie: { name: 'Rookie', rip: 0.4, bend: 0.6, aim: 0.75, pace: 0.46, assist: 2.1,  power: 2.05, run: 4.7, fly: 3.2, react: 0.68, reach: 0.4, hands: 0.4, drop: 0.6, rpo: 6, pad: 0.075, guide: 0.45, mercy: 0.95, spare: 0.62, early: 0.085, carry: 0.53, help: 1.18 },
  club:   { name: 'Club', rip: 0.43, bend: 0.66, aim: 0.72,   pace: 0.64, assist: 1.7,  power: 1.95, run: 5.2, fly: 3.7, react: 0.58, reach: 0.45, hands: 0.55,  rpo: 7, pad: 0.055, guide: 0.35, mercy: 0.85, spare: 0.52, early: 0.065, carry: 0.51, help: 1.13 },
  pro:    { name: 'Pro', rip: 0.44, bend: 0.68, aim: 0.68,    pace: 0.87,  assist: 1.3,  power: 1.65, run: 6.2, fly: 4.8, react: 0.46, reach: 0.6, hands: 0.72, rpo: 9.5, pad: 0.03, guide: 0.2, mercy: 0.65, spare: 0.4, early: 0.045, carry: 0.56, help: 1.07 },
  legend: { name: 'Legend', rip: 0.68, bend: 0.88, aim: 0.45, pace: 1.0,  assist: 1.0,  power: 1.4,  run: 6.8, fly: 5.8, react: 0.38, reach: 0.8, hands: 0.9, rpo: 12, pad: 0.012, guide: 0.08, mercy: 0.35, spare: 0.24, early: 0, carry: 0.64, help: 1.05 },
  insane: { name: 'Insane', rip: 0.78, bend: 0.95, aim: 0.32, pace: 1.16, assist: 0.9,  power: 1.35,  run: 7.3, fly: 6.6, react: 0.3, reach: 0.95, hands: 0.97, rpo: 13.5, pad: 0.006, guide: 0.04, mercy: 0.12, spare: 0.1, early: 0, carry: 0.68, help: 1.03 },
};

// Every bowler is one of these: their usual balls (repeats are more likely) and how quick they are for their kind.
// turn: how far theirs spins compared with the usual. left: bowls with the left arm, from the other side of the stumps.
export const STYLES = {
  express: { name: 'Express pace', kind: 'pace', speed: 1.2, balls: ['good', 'good', 'heavy', 'bouncer', 'bouncer', 'yorker', 'yorker', 'full'] },
  fast: { name: 'Fast', kind: 'pace', speed: 1.1, balls: ['good', 'good', 'full', 'yorker', 'bouncer', 'bouncer', 'out', 'reverse', 'slowbounce'] },
  swing: { name: 'Swing', kind: 'pace', speed: 0.97, balls: ['out', 'out', 'in', 'in', 'full', 'good', 'yorker', 'offcut'] },
  medium: { name: 'Medium', kind: 'pace', speed: 0.87, balls: ['good', 'full', 'slower', 'slower', 'legcut', 'legcut', 'offcut', 'yorker', 'slowbounce'] },
  leftfast: { name: 'Left-arm fast', kind: 'pace', speed: 1.08, left: true, balls: ['across', 'across', 'in', 'in', 'good', 'bouncer', 'yorker'] },
  leftswing: { name: 'Left-arm swing', kind: 'pace', speed: 0.95, left: true, balls: ['in', 'in', 'in', 'out', 'across', 'full', 'yorker', 'offcut'] },
  seam: { name: 'Seam', kind: 'pace', speed: 1.01, balls: ['wobble', 'wobble', 'wobble', 'heavy', 'heavy', 'good', 'legcut', 'full'] },
  cutter: { name: 'Cutters', kind: 'pace', speed: 0.92, balls: ['legcut', 'legcut', 'offcut', 'offcut', 'slower', 'knuckle', 'yorker'] },
  death: { name: 'Yorkers and slower balls', kind: 'pace', speed: 1.04, balls: ['yorker', 'yorker', 'yorker', 'wideyork', 'wideyork', 'slower', 'knuckle', 'slowbounce'] },
  off: { name: 'Off spin', kind: 'spin', speed: 1, balls: ['offbreak', 'offbreak', 'offbreak', 'offbreak', 'offbreak', 'offbreak', 'topspin', 'arm'] },
  finger: { name: 'Finger spin', kind: 'spin', speed: 1.05, left: true, balls: ['finger', 'finger', 'finger', 'finger', 'finger', 'finger', 'under', 'arm'] },
  leg: { name: 'Leg spin', kind: 'spin', speed: 0.93, turn: 1.15, balls: ['legbreak', 'legbreak', 'legbreak', 'legbreak', 'legbreak', 'googly', 'googly', 'slider', 'topspin', 'flipper'] },
  quick: { name: 'Fast spin', kind: 'spin', speed: 1.22, turn: 0.95, balls: ['legbreak', 'legbreak', 'legbreak', 'googly', 'googly', 'googly', 'flipper', 'topspin'] },
  mystery: { name: 'Mystery spin', kind: 'spin', speed: 1.04, balls: ['offbreak', 'offbreak', 'offbreak', 'doosra', 'doosra', 'carrom', 'carrom', 'carrom', 'flipper', 'topspin'] },
  leftwrist: { name: 'Left-arm wrist spin', kind: 'spin', speed: 0.95, turn: 1.15, left: true, balls: ['wrist', 'wrist', 'wrist', 'wrist', 'wrongun', 'wrongun', 'wrongun', 'topspin', 'flipper'] },
  flight: { name: 'Flight and drift', kind: 'spin', speed: 0.93, turn: 1.1, balls: ['drifter', 'drifter', 'drifter', 'drifter', 'loop', 'loop', 'loop', 'topspin', 'arm'] },
  darts: { name: 'Flat darts', kind: 'spin', speed: 1.18, turn: 0.82, balls: ['offbreak', 'offbreak', 'offbreak', 'offbreak', 'offbreak', 'skid', 'under'] },
};
export const BOWLERS = { mix: 'Mixed', pace: 'Any pace', spin: 'Any spin', ...Object.fromEntries(Object.entries(STYLES).map(([k, s]) => [k, s.name])) };
// Five bowlers for an innings, never the same again: quick and slow take turns, and no two bowl alike.
export function mixAttack() {
  const deck = kind => Object.keys(STYLES).filter(k => STYLES[k].kind === kind).map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]), q = deck('pace'), s = deck('spin');
  return [q[0], s[0], q[1], s[1], Math.random() < 0.5 ? q[2] : s[2]];
}
// off: +1 when the off side is +x (right-hander), -1 for a left-hander.
// What each ball is called, for picking one in the nets.
export const BALL_NAMES = { good: 'Stock ball', full: 'Full ball', out: 'Outswinger', in: 'Inswinger', yorker: 'Yorker', bouncer: 'Bouncer', slower: 'Slower ball', slowbounce: 'Slower bouncer', legcut: 'Leg cutter', offcut: 'Off cutter', reverse: 'Reverse swinger', across: 'Angled across', heavy: 'Heavy ball', wobble: 'Wobble seam', knuckle: 'Knuckle ball', wideyork: 'Wide yorker',
  offbreak: 'Off break', legbreak: 'Leg break', googly: 'Googly', arm: 'Arm ball', finger: 'Finger spinner', under: 'Undercutter', topspin: 'Top spinner', flipper: 'Flipper', doosra: 'Doosra', carrom: 'Carrom ball', wrist: 'Wrist spinner', wrongun: "Wrong 'un", slider: 'Slider', loop: 'Looper', drifter: 'Drifter', skid: 'Skidder' };
export const ballsOf = style => [...new Set(STYLES[style].balls)];
export const PICK_LENGTH = { any: ['Any length', 0], yorker: ['Right at your feet', 1.9], full: ['Full', 3.6], good: ['Good length', 6], short: ['Short', 8], bouncer: ['Head high', 9.8] }, PICK_LINE = { any: ['Any line', 0], wide: ['Wide outside off', 0.5], off: ['Outside off', 0.22], mid: ['At the stumps', 0.02], leg: ['Down the leg side', -0.24] };
export const pickSpeeds = kind => kind === 'spin' ? [0, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100] : [0, 70, 80, 90, 100, 110, 115, 120, 125, 130, 135, 140, 145, 150, 155, 160];
// The nets where you pick the ball: that ball every time, give or take a little, the way a good bowler repeats one.
export function pickedDelivery(q, level, off) {
  const st = STYLES[q.by], d = chooseDelivery(st.kind, level, off, false, q.by, q.ball === 'mix' ? null : q.ball), len = PICK_LENGTH[q.length], at = PICK_LINE[q.line], j = (a = 1) => (Math.random() - 0.5) * a;
  if (len?.[1]) { d.length = len[1] + j(0.7) * Math.min(1, len[1] / 4); if (/^(Good length|Full ball)$/.test(d.name)) d.name = { yorker: 'Yorker', full: 'Full ball', good: 'Good length', short: 'Short ball', bouncer: 'Bouncer' }[q.length]; }
  if (q.kmh) { d.speed = Math.max(14.5, (q.kmh + j(3)) / 3.6); } if (at && q.line !== 'any') d.line = off * (at[1] + j(0.1)) - (d.kind === 'spin' ? d.turn * 0.035 : 0); d.picked = true; return d;
}
export function chooseDelivery(kind, level, off, sixes = false, style = null, only = null) {
  const L = LEVELS[level];
  if (kind === 'mix') kind = Math.random() < 0.6 ? 'pace' : 'spin';
  const own = !sixes && STYLES[style]?.kind === kind ? STYLES[style] : null;
  let d;
  if (sixes) {
    // About one in three is there to be hit: the slot ball and the slower one. The rest are doing their best not to go for six.
    d = pick([{ name: 'Slot ball', speed: rnd(28, 32), length: rnd(3.6, 5.6), line: off * rnd(-0.02, 0.2) }, { name: 'Yorker', speed: rnd(32, 36), length: rnd(1.9, 2.6), line: off * rnd(-0.06, 0.16) }, { name: 'Back of a length', speed: rnd(33, 37), length: rnd(7.4, 9), line: off * rnd(0, 0.25) }, { name: 'Slower ball', speed: rnd(22, 25), length: rnd(4, 6), line: off * rnd(0.05, 0.35) }, { name: 'Good length', speed: rnd(34, 38), length: rnd(5.8, 7.4), line: off * rnd(-0.05, 0.25) }, { name: 'Wide one', speed: rnd(30, 34), length: rnd(4, 6), line: off * rnd(0.4, 0.55) }]); d.swing = off * rnd(-2.5, 2.5); d.turn = 0;
    kind = 'pace';
  } else if (kind === 'pace') {
    let type = only || pick(own?.balls || ['good', 'good', 'good', 'full', 'full', 'out', 'in', 'yorker', 'bouncer', 'slower']); if (type === 'slowbounce' && L.pace < 0.7 && !only) type = 'slower';
    d = { name: 'Good length', speed: rnd(35, 39), length: rnd(5.5, 7.5), line: off * rnd(-0.05, 0.3), swing: off * rnd(-2.2, 2.8), turn: rnd(-0.4, 0.4) };
    if (type === 'full') Object.assign(d, { name: 'Full ball', length: rnd(3, 4.5) });
    if (type === 'out') Object.assign(d, { name: 'Outswinger', swing: off * rnd(6.8, 8.6), length: rnd(4, 6), line: off * rnd(0.05, 0.4) });
    if (type === 'in') Object.assign(d, { name: 'Inswinger', swing: -off * rnd(6.8, 8.6), length: rnd(4, 6), line: off * rnd(-0.08, 0.15) });
    if (type === 'yorker') Object.assign(d, { name: 'Yorker', length: rnd(1.7, 2.2), line: off * rnd(-0.08, 0.12) });
    if (type === 'bouncer') Object.assign(d, { name: 'Bouncer', length: rnd(9, 10.5), speed: rnd(36, 40), line: off * rnd(0.05, 0.3) });
    if (type === 'slower') Object.assign(d, { name: 'Slower ball', speed: rnd(27, 30), length: rnd(4, 6) });
    if (type === 'slowbounce') Object.assign(d, { name: 'Slower bouncer', speed: rnd(28, 31), length: rnd(8.5, 10), line: off * rnd(0, 0.3) });
    if (type === 'legcut') Object.assign(d, { name: 'Leg cutter', speed: rnd(32, 35), length: rnd(4.5, 6.5), line: off * rnd(0.02, 0.32), turn: off * rnd(0.9, 1.6) });
    if (type === 'offcut') Object.assign(d, { name: 'Off cutter', speed: rnd(32, 35), length: rnd(4.5, 6.5), line: off * rnd(-0.08, 0.18), turn: -off * rnd(0.9, 1.6) });
    if (type === 'reverse') Object.assign(d, { name: 'Reverse swinger', swing: -off * rnd(8.8, 10.5), length: rnd(2.2, 3.4), line: off * rnd(-0.08, 0.1) });
    if (type === 'across') Object.assign(d, { name: 'Angled across', length: rnd(5, 7), line: off * rnd(0.15, 0.42) });
    if (type === 'heavy') Object.assign(d, { name: 'Heavy ball', length: rnd(6.8, 8.2), line: off * rnd(-0.03, 0.26), lift: 1.14, swing: off * rnd(-1, 1) });
    if (type === 'wobble') Object.assign(d, { name: 'Wobble seam', length: rnd(5, 6.8), line: off * rnd(-0.02, 0.26), turn: pick([-1, 1]) * rnd(0.7, 1.5) });
    if (type === 'knuckle') Object.assign(d, { name: 'Knuckle ball', speed: rnd(26, 29), length: rnd(3.5, 5.5), dip: 1.6, swing: pick([-1, 1]) * rnd(1.6, 3.8) });
    if (type === 'wideyork') Object.assign(d, { name: 'Wide yorker', length: rnd(1.8, 2.4), line: off * rnd(0.42, 0.62) });
  } else {
    const type = only || pick(own?.balls || ['offbreak', 'offbreak', 'finger', 'finger', 'legbreak', 'legbreak', 'googly', 'topspin', 'flipper', 'arm']);
    d = { name: 'Off break', speed: rnd(22, 25), length: rnd(3.5, 5.5), line: off * rnd(-0.08, 0.22), swing: 0, turn: -off * rnd(1.9, 3.3) };
    if (type === 'legbreak') Object.assign(d, { name: 'Leg break', turn: off * rnd(2.1, 3.7), line: off * rnd(0, 0.35) });
    if (type === 'googly') Object.assign(d, { name: 'Googly', turn: -off * rnd(1.9, 3.2) });
    if (type === 'arm') Object.assign(d, { name: 'Arm ball', turn: 0, speed: rnd(25, 27) });
    if (type === 'finger') Object.assign(d, { name: 'Finger spinner', turn: off * rnd(1.8, 3), line: off * rnd(-0.03, 0.28), speed: rnd(22.5, 25) });
    if (type === 'under') Object.assign(d, { name: 'Undercutter', turn: off * rnd(0.5, 1.1), line: off * rnd(-0.08, 0.12), speed: rnd(24.5, 26.5), lift: 0.8, keep: 0.92 });
    if (type === 'topspin') Object.assign(d, { name: 'Top spinner', turn: 0, length: rnd(4.2, 6), dip: 2.2, lift: 1.2 });
    if (type === 'flipper') Object.assign(d, { name: 'Flipper', turn: 0, speed: rnd(25.5, 27.5), length: rnd(4, 5.8), line: off * rnd(-0.06, 0.12), lift: 0.66, keep: 0.95 });
    if (type === 'doosra') Object.assign(d, { name: 'Doosra', turn: off * rnd(1.8, 3), line: off * rnd(0, 0.28) });
    if (type === 'carrom') Object.assign(d, { name: 'Carrom ball', turn: off * rnd(2.2, 3.6), line: off * rnd(0, 0.32), speed: rnd(21.5, 23.5) });
    if (type === 'wrist') Object.assign(d, { name: 'Wrist spinner', turn: -off * rnd(2.1, 3.6), line: off * rnd(0.02, 0.32) });
    if (type === 'wrongun') Object.assign(d, { name: "Wrong 'un", turn: off * rnd(1.9, 3.2), line: off * rnd(-0.05, 0.25) });
    if (type === 'slider') Object.assign(d, { name: 'Slider', turn: off * rnd(0.5, 1.1), line: off * rnd(-0.06, 0.12), speed: rnd(24.5, 26.5), keep: 0.93, lift: 0.88 });
    if (type === 'loop') Object.assign(d, { name: 'Looper', turn: -off * rnd(2.1, 3.4), speed: rnd(20, 22), length: rnd(3.6, 5), dip: 2.6, lift: 1.12 });
    if (type === 'drifter') Object.assign(d, { name: 'Drifter', turn: -off * rnd(2, 3.2), swing: off * rnd(3, 5), line: off * rnd(0, 0.25) });
    if (type === 'skid') Object.assign(d, { name: 'Skidder', turn: 0, speed: rnd(25, 27), length: rnd(3.8, 5.4), line: off * rnd(-0.06, 0.14), lift: 0.8, keep: 0.95 });
  }
  d.kind = kind; d.left = !!own?.left; if (own) { d.speed *= own.speed; if (kind === 'spin') d.turn *= own.turn || 1; }
  d.keep ??= kind === 'spin' ? 0.82 : 0.9;
  // Spin slows down less than pace does on the easier levels, or it would be unplayably loopy, but it is always the slower of the two.
  d.speed *= kind === 'spin' ? mix(1, L.pace, 0.62) : L.pace;
  d.speed = Math.max(d.speed, 14.5); d.swing *= L.pace * L.bend; d.turn *= kind === 'spin' ? L.rip : mix(0.45, 1, L.pace); if (kind === 'spin') d.line -= d.turn * 0.035; // it is still turning as it goes past the bat
  return d;
}

// ---------- bat on ball ----------
// ball moves p0->p1 while the bat moves poseA->poseB ({p,q}); batV/batW are its velocity and spin at the hand.
const RISE = 0.75;
export function batContact(p0, p1, ballV, poseA, poseB, batV, batW, dt, level, kind = { w: 1, len: 1, power: 1, sweet: 1 }) {
  const near = Math.min(Math.hypot(p0.x - poseB.p.x, p0.y - poseB.p.y, p0.z - poseB.p.z),
    Math.hypot(p1.x - poseB.p.x, p1.y - poseB.p.y, p1.z - poseB.p.z));
  const L = LEVELS[level], power = L.power * kind.power, yBot = BLADE.yBot - (kind.len - 1) * 0.575;
  const travel = Math.hypot(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z) + (len(batV) + len(batW) * 0.7) * dt;
  if (near > 1.25 + travel) return null;
  const n = clamp(Math.ceil(travel / 0.012), 2, 160);
  const hx = BLADE.x * L.assist * kind.w, grow = (L.assist - 1) * 0.05 + L.pad * 0.5, skin = BALL_R + L.pad;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const q = nlerp(poseA.q, poseB.q, t);
    const hand = v(mix(poseA.p.x, poseB.p.x, t), mix(poseA.p.y, poseB.p.y, t), mix(poseA.p.z, poseB.p.z, t));
    const w = v(mix(p0.x, p1.x, t), mix(p0.y, p1.y, t), mix(p0.z, p1.z, t));
    const l = rotate(conj(q), v(w.x - hand.x, w.y - hand.y, w.z - hand.z));
    const c = v(clamp(l.x, -hx, hx), clamp(l.y, yBot - grow, BLADE.yTop + grow), clamp(l.z, BLADE.zBack, BLADE.zFront));
    let nl = v(l.x - c.x, l.y - c.y, l.z - c.z);
    const dist = len(nl);
    if (dist > skin) continue;
    if (dist < 1e-5) {
      // Centre is inside the blade: push out of whichever face the ball came at.
      const vl = rotate(conj(q), ballV);
      nl = v(0, 0, vl.z > 0 ? -1 : 1);
    } else nl = v(nl.x / dist, nl.y / dist, nl.z / dist);
    const past = Math.max(Math.abs(l.x) - hx, yBot - grow - l.y, l.y - BLADE.yTop - grow), edge = past > 0.02 + L.pad * 0.6;
    if (edge) { nl.x *= 2; const k = len(nl); nl = v(nl.x / k, nl.y / k, nl.z / k); }
    if (!edge) { // a flat blade: anything that is not a real edge comes off the face, not off a rounded corner
      const side = nl.z >= 0 ? 1 : -1; nl = v(nl.x * 0.25, nl.y * 0.25, side); const k = len(nl); nl = v(nl.x / k, nl.y / k, nl.z / k);
    }
    const nw = rotate(q, nl);
    const r = v(w.x - hand.x, w.y - hand.y, w.z - hand.z);
    const bv = v(batV.x + batW.y * r.z - batW.z * r.y, batV.y + batW.z * r.x - batW.x * r.z, batV.z + batW.x * r.y - batW.y * r.x);
    const push0 = power * mix(L.help, 1, clamp((len(bv) - 7) / 11, 0, 1)) * clamp(len(bv) / 3, 0, 1) + (power > 1 ? 1 - clamp(len(bv) / 3, 0, 1) : 0); bv.x *= push0; bv.y *= push0; bv.z *= push0; // a real swing in a headset is slower than a batter's: gentle ones get the most help, a still bat gets none
    const rel = v(ballV.x - bv.x, ballV.y - bv.y, ballV.z - bv.z);
    const vn = dot(rel, nw);
    if (vn >= 0) continue;
    const offLen = Math.abs(l.y - BLADE.sweet) / (0.3 * kind.sweet), offWid = Math.abs(l.x) / hx / Math.sqrt(kind.sweet);
    const quality = clamp(1 - 0.5 * offLen * offLen - 0.35 * offWid * offWid, edge ? 0 : L.pad * 5, 1);
    // The bat is a free body when the ball meets it: away from its balance point it turns instead of pushing back, so toe and edge hits lose power.
    const mass = 1.15 * Math.pow(kind.weight || 1, 0.6), off = l.x / L.assist / Math.sqrt(kind.w * kind.sweet), low = (l.y - BLADE.sweet) / Math.sqrt(kind.sweet);
    const give = 1 / mass + low * low / 0.18 + off * off / 0.0042, ratio = 1 / (1 + BALL_M * give), e = mix(0.18, 0.62, quality) * (1 - 0.0022 * Math.max(0, -vn - 25));
    const j = -(1 + e) * ratio * vn, grip = 0.12;
    if (!edge) { // hit towards one side, the face twists open or shut while the ball is on it
      const a = clamp(BALL_M * j * off / 0.0022 * 0.0005, -0.22, 0.22) * (1 - L.aim), c1 = Math.cos(a), s1 = Math.sin(a), face = Math.sign(nl.z) || 1, t = v(nl.x * c1 + nl.z * s1 * face, nl.y, nl.z * c1 - nl.x * s1 * face), m = rotate(q, t); nw.x = m.x; nw.y = m.y; nw.z = m.z;
    }
    const out = v(0, 0, 0);
    for (const a of ['x', 'y', 'z']) out[a] = ballV[a] + j * nw[a] - grip * (rel[a] - vn * nw[a]);
    const swing = Math.hypot(bv.x, bv.z), flat = Math.hypot(out.x, out.z);
    if (!edge && swing > 6 && flat > 1 && out.x * bv.x + out.z * bv.z > 0) { // the ball goes where the swing goes
      const x = mix(out.x / flat, bv.x / swing, L.aim), z = mix(out.z / flat, bv.z / swing, L.aim), k = Math.hypot(x, z) || 1; out.x = x / k * flat; out.z = z / k * flat;
      const low = -flat * mix(0.6, 0.06, Math.min(1, L.guide * 2)); if (out.y < low) out.y = low; // not driven straight into the turf
    }
    // It goes up about as much as the bat was going up. Left alone it leaves far steeper than that, and an ordinary follow-through skies everything.
    if (!edge && swing > 4 && out.y > 0 && out.x * bv.x + out.z * bv.z > 0) {
      const h = Math.hypot(out.x, out.z), s0 = len(out), el = Math.atan2(out.y, h), rise = Math.max(0.03, Math.atan2(bv.y, swing)); if (el > rise) { const e1 = mix(el, rise, RISE), c = Math.cos(e1) * s0 / h; out.x *= c; out.z *= c; out.y = Math.sin(e1) * s0; }
    }
    // Beating the infield is easy; clearing the rope takes a hard swing out of the middle.
    if (!edge && quality > 0.4 && flat > 8) { // well hit and going up: ease it towards the angle that carries furthest
      const h = Math.hypot(out.x, out.z), s0 = len(out), el = Math.atan2(out.y, h), to = el > 0.75 ? 0.62 : el > 0.19 && el < 0.5 ? 0.5 : el, e1 = mix(el, to, Math.min(1, L.guide * 1)); if (e1 !== el) { const c = Math.cos(e1) * s0 / h; out.x *= c; out.z *= c; out.y = Math.sin(e1) * s0; }
    }
    const s = len(out), fast = 20, most = mix(24, 40, quality * quality) * Math.sqrt(kind.power), want = Math.min(most, s < fast ? s : fast + (s - fast) * L.carry);
    // The Sweet Spot bat: dead in the middle with a real swing, and it is gone, right out of the ground.
    if (kind.spot && !edge && quality > 0.985 && s > 22 && flat > 8) { const h = Math.hypot(out.x, out.z), el = 0.7; out.x *= Math.cos(el) * 66 / h; out.z *= Math.cos(el) * 66 / h; out.y = Math.sin(el) * 66; }
    else if (s > want) for (const a of ['x', 'y', 'z']) out[a] *= want / s;
    // A bat with a good spot of its own: off it, the ball goes that much harder than any other bat would send it.
    if (kind.boost && !edge && quality > 0.975 && s > 18) for (const a of ['x', 'y', 'z']) out[a] *= kind.boost;
    // Friction along the face spins the ball: cutting under it makes it hang, slicing across it makes it curl.
    const rt = v(rel.x - vn * nw.x, rel.y - vn * nw.y, rel.z - vn * nw.z), ks = 2.5 * grip / BALL_R;
    const spin = v(ks * (nw.y * rt.z - nw.z * rt.y), ks * (nw.z * rt.x - nw.x * rt.z), ks * (nw.x * rt.y - nw.y * rt.x)), sl = len(spin); if (sl > 120) for (const a of ['x', 'y', 'z']) spin[a] *= 120 / sl;
    // Start clear of the bat.
    const push = Math.max(0, BALL_R - dist) + 0.002;
    return { p: v(w.x + nw.x * push, Math.max(BALL_R, w.y + nw.y * push), w.z + nw.z * push), v: out, quality, edge, spin, side: clamp(l.x / hx, -1, 1), up: l.y - BLADE.sweet, at: { x: clamp(l.x / hx, -1, 1), y: clamp(l.y, yBot, BLADE.yTop), side: Math.abs(l.x) > hx * 0.98 && Math.abs(nl.x) > Math.abs(nl.z) ? 'edge' : nl.z >= 0 ? 'face' : 'back' }, batSpeed: len(bv) / push0, t };
  }
  return null;
}

// Height of the lowest corner of a bat held at p,q. Below zero, it is in the ground.
export function batLow(p, q, kind = { w: 1, len: 1 }) {
  const yBot = BLADE.yBot - (kind.len - 1) * 0.575; let low = Infinity;
  for (const x of [-BLADE.x * kind.w, BLADE.x * kind.w]) for (const y of [yBot, BLADE.yTop]) for (const z of [BLADE.zBack, BLADE.zFront]) low = Math.min(low, rotate(q, v(x, y, z)).y);
  return Math.min(low, rotate(q, v(0, 0.18, 0)).y) + p.y;
}
// Does this delivery hit the stumps if nobody touches it?
export function atStumps(release, d, vel) { // where a delivery is when it gets level with the stumps
  const b = newDelivery(release, vel, d); let a = b.p; for (let i = 0; i < 1600 && b.p.z < 0; i++) { a = { ...b.p }; stepDelivery(b, 1 / 300); } const t = b.p.z > a.z ? clamp(-a.z / (b.p.z - a.z), 0, 1) : 0; return { x: a.x + (b.p.x - a.x) * t, y: a.y + (b.p.y - a.y) * t };
}
export function onStumps(release, d, vel) {
  const b = newDelivery(release, vel, d); for (let i = 0; i < 1600; i++) { const a = { ...b.p }; stepDelivery(b, 1 / 300); if (hitsStumps(a, b.p)) return true; if (b.p.z > 0.1) return false; } return false;
}

// ---------- after the hit ----------
const inStumps = p => Math.abs(p.x) < STUMP_HALF_W + BALL_R && p.y < STUMP_H + BALL_R;
export const hitsStumps = (a, b) => {
  if (a.z > 0 === b.z > 0 || a.z === b.z) return false;
  const t = a.z / (a.z - b.z);
  return inStumps(v(mix(a.x, b.x, t), mix(a.y, b.y, t), 0));
};
export const radius = p => Math.hypot(p.x - FIELD.cx, p.z - FIELD.cz);
export const PATH_DT = 1 / 90;

// Whole flight of a struck ball, up to the rope, rest or 14 s.
const LIFT = 0.00057, TURF = 0.35;
// A struck ball landing: hard landings lose more bounce, and the turf grips or lets it skid depending on angle and spin.
export function turfBounce(vel, w) {
  const down = -vel.y, e = clamp(0.56 - 0.012 * down, 0.3, 0.56), sx = vel.x + w.z * BALL_R, sz = vel.z - w.x * BALL_R, s = Math.hypot(sx, sz);
  if (s > 1e-6) { const j = -Math.min(2 / 7 * s, TURF * (1 + e) * down) / s, jx = j * sx, jz = j * sz; vel.x += jx; vel.z += jz; w.x -= 2.5 / BALL_R * jz; w.z += 2.5 / BALL_R * jx; }
  vel.x *= 0.92; vel.z *= 0.92; vel.y = down * e; // the grass itself
}
export function simulatePath(p, vel, safe = false, spin = null) { // safe: it cannot be dragged on to the stumps
  const w = { x: spin?.x || 0, y: spin?.y || 0, z: spin?.z || 0 };
  const b = { p: { ...p }, v: { ...vel } }, pts = [{ ...b.p, air: true, s: len(vel) }];
  let air = true, rolling = false, carry = null, end = 'rest', t = 0;
  const sub = 3, dt = PATH_DT / sub;
  while (t < 14) {
    const prev = { ...b.p };
    for (let i = 0; i < sub; i++) {
      const s = len(b.v), k = DRAG * s;
      if (rolling) {
        const h = Math.hypot(b.v.x, b.v.z), nh = Math.max(0, h - (2.6 + 0.05 * h) * dt), f = h > 0 ? nh / h : 0;
        b.v.x *= f; b.v.z *= f; b.v.y = 0; b.p.y = BALL_R;
      } else {
        const { x, y, z } = b.v;
        b.v.x += (LIFT * (w.y * z - w.z * y) - k * x) * dt; b.v.y += (LIFT * (w.z * x - w.x * z) - G - k * y) * dt; b.v.z += (LIFT * (w.x * y - w.y * x) - k * z) * dt;
      }
      b.p.x += b.v.x * dt; b.p.y += b.v.y * dt; b.p.z += b.v.z * dt;
      if (!rolling && b.p.y < BALL_R && b.v.y < 0) {
        b.p.y = BALL_R;
        if (air) { air = false; carry = Math.hypot(b.p.x - p.x, b.p.z - p.z); }
        turfBounce(b.v, w);
        if (b.v.y < 0.7) rolling = true;
      }
    }
    t += PATH_DT;
    pts.push({ ...b.p, air, s: len(b.v) });
    if (t < 1.5 && !safe && hitsStumps(prev, b.p)) { end = 'stumps'; break; }
    if (radius(b.p) >= FIELD.r) { end = air ? 'six' : 'four'; break; }
    if (rolling && len(b.v) < 0.05) break;
  }
  if (carry === null) {
    // Over the rope on the full: carry on to the ground for the distance.
    let q = { ...b.p }, w = { ...b.v };
    while (q.y > 0) { const k = DRAG * len(w); w.x -= k * w.x * 0.01; w.y -= (G + k * w.y) * 0.01; w.z -= k * w.z * 0.01; q.x += w.x * 0.01; q.y += w.y * 0.01; q.z += w.z * 0.01; }
    carry = Math.hypot(q.x - p.x, q.z - p.z);
  }
  return { pts, end, carry };
}

// A ball nobody is chasing any more: over the rope, off the boards, up into the seats and back down. Returns false once it has stopped.
export function rollOn(o, dt) {
  const w = o.w ??= { x: 0, y: 0, z: 0 }, r0 = radius(o.p); let { x, y, z } = o.v; const k = DRAG * len(o.v);
  o.v.x -= k * x * dt; o.v.y -= (G + k * y) * dt; o.v.z -= k * z * dt; for (const a of ['x', 'y', 'z']) o.p[a] += o.v[a] * dt;
  const r = radius(o.p), nx = (o.p.x - FIELD.cx) / (r || 1), nz = (o.p.z - FIELD.cz) / (r || 1), vr = o.v.x * nx + o.v.z * nz;
  const B = FIELD.r < 60 ? FIELD.r + 5.5 : 67.9, S = FIELD.r < 60 ? 1e9 : 70; if (r0 < B && r >= B && o.p.y < (FIELD.r < 60 ? 1.7 : 1.1) && vr > 0) { o.v.x -= 1.35 * vr * nx; o.v.z -= 1.35 * vr * nz; o.p.x -= (r - B + 0.05) * nx; o.p.z -= (r - B + 0.05) * nz; o.v.y *= 0.6; } // the advertising boards, or the backyard fence
  const floor = r < S ? BALL_R : r < 88 ? 2 + (r - 70) * 0.5 : 14.5 + (r - 84) * 0.62;
  if (o.p.y < floor) {
    o.p.y = floor; if (r < S) { if (o.v.y < -0.7) turfBounce(o.v, w); else { o.v.y = 0; const h = Math.hypot(o.v.x, o.v.z), f = h > 0 ? Math.max(0, h - 3.2 * dt) / h : 0; o.v.x *= f; o.v.z *= f; } }
    else { o.v.y = Math.abs(o.v.y) * 0.32; o.v.x = o.v.x * 0.35 - nx * 0.8; o.v.z = o.v.z * 0.35 - nz * 0.8; o.hops = (o.hops || 0) + 1; } // seats and people
  }
  return !(o.hops > 7 || (r < S && o.v.y === 0 && Math.hypot(o.v.x, o.v.z) < 0.05));
}

// Who gets to the ball first? fielders: [{x,z,role}]
// Runs are simply how long it takes them to get the ball: one for every `per` seconds, three at most.
export const YOURS = { ...LEVELS.pro, hands: 0.9, reach: 0.75, run: 6.4, fly: 5, react: 0.44 }; // the fielders when you are the one bowling
const THROW = 0.9;
export const RUN_TIME = 2, RUN_TIME_AI = 2.5;
export function planFielding(path, fielders, level, random = Math.random, per = RUN_TIME) {
  const L = level.hands ? level : LEVELS[level], { pts } = path;
  let found = null;
  for (let i = 1; i < pts.length && !found; i++) {
    const p = pts[i], t = i * PATH_DT;
    if (p.y > 2.4) continue;
    const run = p.air ? L.fly : L.run; // fly: how much ground they make for a catch. On the ground they are quicker, and look it
    let best = Infinity;
    fielders.forEach((f, idx) => {
      const react = f.role === 'keeper' ? 0.14 : f.role === 'bowler' ? L.react + 0.2 : L.react;
      const reach = f.role === 'keeper' ? 1.0 : L.reach;
      if (t < react * 0.8) return;
      const d = Math.hypot(p.x - f.x, p.z - f.z), slack = d - reach - run * Math.max(0, t - react);
      if (slack <= 0 && slack < best) { best = slack; found = { fielder: idx, i, t, p, stretch: d / (reach + run * Math.max(0, t - react)) }; }
    });
  }
  if (!found) {
    if (path.end !== 'rest') return { type: path.end, runs: path.end === 'six' ? 6 : path.end === 'four' ? 4 : 0, i: pts.length - 1, t: (pts.length - 1) * PATH_DT };
    // Ball stopped dead: the nearest man walks over to it.
    const p = pts[pts.length - 1], d = fielders.map(f => Math.hypot(p.x - f.x, p.z - f.z)), idx = d.indexOf(Math.min(...d));
    found = { fielder: idx, i: pts.length - 1, t: Math.max(pts.length * PATH_DT, 0.4 + d[idx] / L.run), p, stretch: 0 };
  }
  if (found.p.air) {
    let chance = L.hands; // or, with `drop`, exactly that share go down however hard the catch is
    if (L.drop === undefined && found.p.s > 24) chance -= (found.p.s - 24) * 0.03;
    if (L.drop === undefined && found.stretch > 0.85) chance -= 0.2;
    if (L.drop === undefined && fielders[found.fielder].role === 'bowler') chance -= 0.25;
    if (random() < chance) return { ...found, type: 'caught', runs: 0 };
    found.dropped = true;
  }
  const home = found.t + (found.dropped ? 1.4 : found.t > 1.2 ? THROW * Math.min(1, (found.t - 1.2) / 0.8) : 0); // they can keep running while it is picked up and thrown in, unless it went straight to a man
  return { ...found, type: 'fielded', per, home, runs: clamp(Math.floor(home / per), 0, 3) };
}

export function shotName(vel, height, off, edge) {
  const a = Math.atan2(vel.x * off, -vel.z) * 180 / Math.PI;
  const s = len(vel), up = Math.asin(clamp(vel.y / s, -1, 1)) * 180 / Math.PI, high = up > 18;
  if (edge) return Math.abs(a) > 110 ? 'Edged behind' : 'Off the edge';
  if (s < 12) return 'Defended';
  if (Math.abs(a) <= 15) return high ? 'Lofted straight drive' : 'Straight drive';
  if (a > 0) {
    if (a < 35) return high ? 'Lofted off drive' : 'Off drive';
    if (a < 75) return height > 1 ? 'Back-foot punch' : high ? 'Lofted cover drive' : 'Cover drive';
    if (a < 125) return height > 0.6 ? 'Cut shot' : 'Square drive';
    return high ? 'Upper cut' : 'Late cut';
  }
  if (a > -35) return high ? 'Lofted on drive' : 'On drive';
  if (a > -75) return height > 0.9 ? 'Pull shot' : high ? 'Slog over midwicket' : 'Flick';
  if (a > -125) return height > 1.2 ? 'Hook shot' : height > 0.8 ? 'Pull shot' : 'Sweep';
  return 'Leg glance';
}
