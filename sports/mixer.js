// How loud everything is, in every sport. One set of levels for the headset, because it is the same speakers whoever is playing.
const KEY = 'sportsSound', FRESH = { all: 1, music: 0.45, crowd: 1, game: 1, voice: 1, play: false }, taps = [];
export const PARTS = [['all', 'Everything'], ['music', 'Music'], ['crowd', 'Crowd'], ['game', 'Hits and effects'], ['voice', 'Voices']];
export const STEPS = [[0, 'Off'], [0.2, 'Low'], [0.45, 'Medium'], [0.7, 'High'], [1, 'Full']];
let L = FRESH; try { L = { ...FRESH, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private window */ }
for (const k of Object.keys(FRESH)) if (typeof L[k] !== typeof FRESH[k] || !(L[k] >= 0 && L[k] <= 1)) L[k] = FRESH[k];
export const level = k => L[k];
export function setLevel(k, v) { L[k] = v; try { localStorage.setItem(KEY, JSON.stringify(L)); } catch { /* private window */ } for (const t of taps) if (t.k === k) t.g.gain.setTargetAtTime(+v, t.ctx.currentTime, 0.05); }
// The way out for one page's sound. Everything ends up in `all`. Each kind of sound has a tap of its own on the way, and lane() makes another that comes out somewhere else.
export function mixer(ctx) {
  const tap = (k, to) => { const g = ctx.createGain(); g.gain.value = L[k]; g.connect(to); taps.push({ ctx, k, g }); return g; }, n = { lane: tap, all: tap('all', ctx.destination) };
  for (const [k] of PARTS.slice(1)) n[k] = tap(k, n.all); return n;
}
