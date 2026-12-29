// The player's side of bowling: the balls you can pick, and what each batter hates and loves. No graphics in here.
// turn: off the pitch. swing: through the air. speed: against your usual. guile: how well it hides what it is. hard: how much harder it is to land where you want.
export const TRICKS = {
  pace: {
    straight: { name: 'Straight', about: 'Easiest to land where you want', turn: 0, swing: 0 },
    out: { name: 'Outswinger', about: 'Curves away through the air', turn: 0, swing: 7.3 },
    in: { name: 'Inswinger', about: 'Curves back in at the stumps', turn: 0, swing: -7.3 },
    legcut: { name: 'Leg cutter', about: 'Goes straight, then jumps away off the pitch', turn: 1.9, swing: 0, speed: 0.92, guile: 0.12, hard: 1.12 },
    offcut: { name: 'Off cutter', about: 'Goes straight, then jumps back in off the pitch', turn: -1.9, swing: 0, speed: 0.92, guile: 0.12, hard: 1.12 },
    slower: { name: 'Slower ball', about: 'Same arm, a lot less pace. They swing too early', turn: 0, swing: 0, speed: 0.74, dip: 1.6, guile: 0.34, hard: 1.3 },
  },
  spin: {
    leg: { name: 'Leg break', about: 'Spins away from the batter', turn: 3.4, swing: 0 },
    off: { name: 'Off break', about: 'Spins back in at the batter', turn: -3.4, swing: 0 },
    googly: { name: 'Googly', about: 'Looks like a leg break and goes the other way', turn: -2.9, swing: 0, guile: 0.42, hard: 1.35 },
    top: { name: 'Top spinner', about: 'Drops quickly and jumps up', turn: 0.1, swing: 0, dip: 1.5, lift: 1.2, guile: 0.2, hard: 1.15 },
    arm: { name: 'Arm ball', about: 'No spin. Quicker, and it skids on low', turn: 0.1, swing: -2.2, speed: 1.16, lift: 0.82, keep: 1.12, guile: 0.26, hard: 1.1 },
  },
};
export const WRIST = { pace: { name: 'Your wrist decides', about: 'Twist it as you let go and it swings' }, spin: { name: 'Your wrist decides', about: 'Twist it as you let go and it spins' } };
export const trickOf = (kind, id) => TRICKS[kind][id] || null;
export const trickAfter = (kind, id, wrist) => { const l = [...(wrist ? ['wrist'] : []), ...Object.keys(TRICKS[kind])]; return l[(l.indexOf(id) + 1) % l.length]; };

// ---------- the batters ----------
// Every batter has one thing he hates and one he loves. The same name is always the same batter.
export const TASTES = {
  short: { say: 'short balls', is: d => d.length > 7.4 },
  yorker: { say: 'yorkers', is: d => d.length < 2.7 },
  away: { say: 'balls that go away', is: d => d.swing > 3 || d.turn > 1.2 },
  into: { say: 'balls that come in', is: d => d.swing < -3 || d.turn < -1.2 },
  quick: { say: 'real pace', is: d => d.kind === 'pace' && d.speed > 36.5 },
  slow: { say: 'slower balls', is: d => d.trick === 'slower' || (d.kind === 'spin' && d.speed < 20.5) },
  wide: { say: 'balls wide of off', is: d => (d.arrive?.x ?? d.line) > 0.42 },
};
export function tasteOf(name) {
  let h = 7; for (const c of String(name || '')) h = (h * 31 + c.charCodeAt(0)) % 100003; const k = Object.keys(TASTES), a = h % k.length, b = (a + 1 + Math.floor(h / 7) % (k.length - 1)) % k.length; return { hates: k[a], loves: k[b] };
}
export const suits = (d, taste) => taste ? TASTES[taste.hates].is(d) ? -1 : TASTES[taste.loves].is(d) ? 1 : 0 : 0; // -1: he hates it. 1: just what he wanted

// How close it landed to the ring, in words.
export function landed(d) {
  if (!d.want) return ''; const long = d.length - d.want.length, wide = Math.abs(d.line - d.want.line); if (Math.abs(long) < 0.45 && wide < 0.12) return 'right on the spot';
  if (Math.abs(long) >= 0.45) { const how = Math.abs(long) < 1.1 ? 'a bit' : Math.abs(long) < 2.4 ? 'too' : 'way too'; return `${how} ${long > 0 ? 'short' : 'full'}`; } return 'off line';
}
