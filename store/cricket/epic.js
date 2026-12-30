// The long story of a career: growing older and saying goodbye, the Hall of Fame, the nets, the big moments, the series against England,
// the money league, the record books, your old club and the people you bat with. Rules only: the pages are in epicpage.js.
import { NATIONS, SMASH, team } from './teams.js';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], cap = (v, a, b) => Math.min(b, Math.max(a, v)), sum = a => a.reduce((x, y) => x + y, 0), mix = l => [...l].sort(() => Math.random() - 0.5);
const HOME = 'Australia', WANT = [30, 45, 65, 60];
export const YEARS = 1, START = 17; // a season is a year of your life

export function grow(c) { // what a career needs that older ones do not have yet
  { const now = START + YEARS * ((c.season || 1) - 1); c.age = Math.min(c.age ?? 31, now); if (c.age < 33) c.told = false; } /* for a while a season was two years: anybody who aged that fast gets the years back */ c.net ??= { power: 0, timing: 0, running: 0, eye: 0 }; c.nets ??= sessions(c); c.book ??= {}; c.ground ??= { seats: 0, lights: 0, rooms: 0, shop: 0 }; c.old ??= c.clubs?.[0] || c.club || ''; c.pals ??= {};
  c.tale ??= { ch: 0, m: 0 }; c.money ??= { n: 0, won: 0, paid: 0, best: 0 }; c.urn ??= { n: 0, won: 0, held: 'England', home: true }; c.big ??= null; c.bigs ??= { n: 0, ok: 0 }; return c;
}

// ---------- growing older ----------
export const ageAt = a => ({ running: a > 31 ? -(a - 31) * 0.75 : a >= 25 ? 1 : 0, power: a > 33 ? -(a - 33) * 0.4 : a >= 25 ? 1 : 0, eye: a > 29 ? (a - 29) * 0.4 : 0, timing: 0 });
export const ageWord = a => a < 21 ? 'The new kid' : a < 25 ? 'Coming good' : a <= 31 ? 'In your prime' : a <= 35 ? 'The old hand' : 'A living legend';
export const ageNote = a => a < 25 ? 'Your best years are 25 to 31.' : a <= 31 ? 'Quick, strong and at your best.' : a <= 35 ? 'Your legs are slower. Your eye is better than ever.' : 'The legs are going, but nobody reads a ball like you.';
// Calling it a day: one last match, at the big ground or at the club where it started. You can change your mind until you play it.
export function retire(c, at) { c.bye = { at }; c.trip = null; c.big = null; c.dropped = false; }
export const stay = c => { c.bye = null; };
const farewell = c => !!c.bye && !c.bye.played;
export function lastMatch(c, name, dash) { return farewell(c) ? { ground: c.bye.at, foe: dash?.t || c.foes[0].n, title: 'Your last match', tag: 'Last match', bye: true, trip: true, star: { n: 'Vince Carver', st: 'fast' }, guest: dash?.n || null } : null; }
export function wave(c, m, won, out) { c.bye.played = true; c.bye.won = won; c.bye.r = m.inns.map(i => `${i.r}${i.out ? '' : '*'}`).join(' and ') || '0'; out.push('That was your last match. The whole ground is standing up.'); }
const GRADES = [[420, 'Immortal', 'They will still be talking about this one in a hundred years.'], [240, 'Legend of the game', 'Kids copy that batting stance in the backyard.'], [120, 'One of the greats', 'A name that everybody in cricket knows.'], [50, 'Club hero', 'They drink for free at the club, for life.'], [0, 'Good sport', 'Never the best. Always the first one at training.']];
export const points = c => Math.round(c.runs / 40 + c.fifties * 2 + c.hundreds * 6 + c.titles * 15 + c.wc * 40 + c.urn.won * 25 + c.money.won * 15 + c.stars * 2 + (c.top === 3 ? 20 : 0) + c.got.length * 3 + c.bigs.ok * 4);
export function fame(c, name) { // the plaque on the wall, and enough of the career to walk around its trophy room again
  const p = points(c), [, grade, line] = GRADES.find(g => p >= g[0]), best = Object.entries(c.skill).sort((a, b) => b[1] - a[1])[0][0], { vs, mates, pals, log, goals, spare, event, bids, talks, trip, night, foes, race, tail, marks, made, res, ...kept } = c;
  return { n: name, p, grade, line, age: c.age, club: c.old, sides: c.clubs.length, top: c.top, seasons: c.hist.length, m: c.played, won: c.won, inns: c.inns, outs: c.outs, runs: c.runs, high: c.high, highNo: c.highNo, fif: c.fifties, hun: c.hundreds, six: c.sixes, titles: c.titles, wc: c.wc, urn: c.urn.won, money: c.money.won, got: c.got.length, bye: c.bye?.r || '', best, book: { ...c.book }, c: { ...JSON.parse(JSON.stringify(kept)), foes: [], race: [], vs: {}, mates: {}, pals: {}, log: [], goals: [], marks: [], made: [], res: [] } };
}
export const HALL = 10; // plaques on the wall. The weakest one makes room
export function hang(hall, f) { const l = [f, ...hall]; l.forEach((q, i) => { if (i > 5) delete q.c; }); if (l.length > HALL) { const i = l.reduce((a, q, j) => j && q.p < l[a || 1].p ? j : a || 1, 0); l.splice(i, 1); } return l; }
export function taught(c, f) { // your old player looks after the new one
  if (!f) return c; c.coach = { n: f.n, runs: f.runs, high: f.high, best: f.best, grade: f.grade, club: f.club }; c.skill[f.best] = Math.min(10, c.skill[f.best] + 1); for (const [k, q] of Object.entries(f.book || {})) c.book[k] = { ...q, n: q.me ? f.n : q.n, me: false }; return c;
}

// ---------- the nets: you get better by batting ----------
export const DRILLS = {
  power: { n: 'Over the top', about: 'Hit it a long way. Every ball that carries 50 metres counts.', unit: ['big hit', 'big hits'], at: [2, 4, 7] },
  timing: { n: 'Find the middle', about: 'Hit it with the middle of the bat. Swing smoothly and watch it on.', unit: ['clean hit', 'clean hits'], at: [3, 5, 8] },
  running: { n: 'Quick singles', about: 'Keep it down, find a gap, and run. Only ones, twos and threes count.', unit: ['run', 'runs'], at: [4, 7, 11] },
  eye: { n: 'Faster and faster', about: 'Every ball is quicker than the last. Just get your bat on them.', unit: ['ball hit', 'balls hit'], at: [5, 7, 10] },
}, DRILL_BALLS = 12;
export function drilled(k, h) { // what one ball is worth. h: { quality, carry, runs, edge }, or nothing if you missed it
  if (!h) return 0; return k === 'power' ? +(h.carry >= 50) : k === 'timing' ? +(h.quality >= 0.62 && !h.edge) : k === 'running' ? (h.runs > 0 && h.runs < 4 ? h.runs : 0) : +!h.edge;
}
export const sessions = c => 2 + ((c.ground?.lights || 0) > 0 ? 1 : 0), needed = lv => 4 + 2 * lv, starsAt = (k, n) => DRILLS[k].at.filter(a => n >= a).length;
export function session(c, k, n) { // one go at a drill is over. Stars fill the bar, and a full bar is a better player
  let s = starsAt(k, n); const extra = s && c.coach ? 1 : 0, was = c.skill[k]; c.nets = Math.max(0, c.nets - 1); if (was < 10) c.net[k] += s + extra; while (c.skill[k] < 10 && c.net[k] >= needed(c.skill[k])) { c.net[k] -= needed(c.skill[k]); c.skill[k]++; } if (c.skill[k] >= 10) c.net[k] = 0;
  return { k, n, s, extra, up: c.skill[k] - was };
}

// ---------- big moments: the end of a match, and it is all up to you ----------
export function comesTo(c, rounds) { // is the next one of those?
  c.big = null; if (c.dropped || c.trip || c.bye || c.played < 4 || c.match < 2 || c.match >= rounds || c.season * 10 + c.match - (c.bigs.at || 0) < 5 || Math.random() > 0.34) return; const t = c.tier, k = pick(['over', 'over', 'two', 'save']);
  c.bigs.at = c.season * 10 + c.match; c.big = k === 'over' ? { k, balls: 6, need: [9, 11, 12, 13][t] + Math.floor(rnd(0, 3)), down: 6 } : k === 'two' ? { k, balls: 12, need: [16, 19, 22, 24][t] + Math.floor(rnd(0, 3)), down: 5 } : { k, balls: 30, need: 0, down: 8 }; c.big.coins = 60 + 25 * t;
}
export const bigText = b => b.k === 'save' ? ['Save the Test', 'Five overs left and only two wickets. You cannot win it from here. Just do not get out.', 'Bat out the last five overs'] : [`${b.need} to win from ${b.balls === 6 ? 'the last over' : `${b.balls} balls`}`, 'The captain held you back for this. The whole match is up to you.', `Get the ${b.need} runs`];
export const bigDone = (b, res) => b.k === 'save' ? res >= 0 : res > 0;

// ---------- England: five Tests for a very small and very old trophy ----------
export const URN = 'The Burnt Bail', THERE = ['lords', 'emerald', 'arena', 'village', 'lords'], HERE = ['gabba', 'adelaide', 'perth', 'mcg', 'scg'];
export function england(c) { const home = c.urn.home, at = home ? HERE : THERE; c.trip = { ask: true, urn: true, land: 'England', home, at: 0, w: 0, l: 0, res: [], ms: at.map((ground, i) => ({ foe: 'England', ground, title: `${home ? 'England at home' : 'England away'}, Test ${i + 1} of 5` })) }; }
export function urnOn(c, t, res, out) { // after another Test. Drawing the series is enough for whoever has the trophy
  if (res < 0) t.l++; const left = 5 - t.at, lead = t.w - t.l, over = !left || Math.abs(lead) > left; if (!over) return null; const mine = c.urn.held === HOME, won = lead > 0, sc = `${Math.max(t.w, t.l)}-${Math.min(t.w, t.l)}`; c.urn.n++; c.urn.home = !t.home;
  if (won) { c.urn.held = HOME; c.urn.won++; c.coins += 250; c.shelf.push({ id: 'urn', t: URN, s: c.season - 1, tier: 3 }); out.push(`${mine ? `You win ${sc} and keep` : `You win ${sc}! You have won back`} ${URN}. 250 coins.`); } else if (!lead) out.push(mine ? `The series is level, so you keep ${URN}.` : `The series is level, so England keep ${URN}.`); else { c.urn.held = 'England'; out.push(`England win ${sc}${mine ? ` and take ${URN} home` : ''}.`); }
  return { won };
}

// ---------- the money league: six made-up teams, an auction, and four quick matches ----------
export const MONEY = 'Big Dollar League', SIDES6 = Object.keys(SMASH), BIGG = ['mcg', 'arena', 'gabba', 'perth', 'scg', 'adelaide'], ASKS = [['Cheap', 'Somebody will take you, and they may still fight over you', 0.5], ['Fair', 'About what you are worth right now', 1], ['Cheeky', 'A lot of money, if anybody says yes', 1.55]];
export const worth = c => Math.round([80, 110, 180, 280][c.tier] * cap(0.55 + (c.made?.length ? sum(c.made) / c.made.length : 0) / WANT[c.tier] * 0.6, 0.55, 1.6) / 5) * 5;
export function moneyCalls(c, half) { if (c.tier < 1 || c.match !== half || c.trip || c.bye || c.dropped || c.season - (c.money.last ?? -9) < 2) return; c.money.last = c.season; c.trip = { ask: true, money: true, worth: worth(c), at: 0, w: 0, res: [] }; }
export function auction(c, i) { // set your price. Then it is up to them
  const t = c.trip, from = Math.round(t.worth * ASKS[i][2] / 5) * 5, lim = mix(SIDES6).map(n => [n, t.worth * rnd(0.6, 1.75)]).filter(q => q[1] >= from); t.ask_ = i; t.bids = []; t.seen = 0; let at = from, last = '';
  while (lim.length) { const can = lim.filter(q => q[0] !== last && q[1] >= at); if (!can.length) break; const q = pick(can); last = q[0]; t.bids.push([last, at]); if (t.bids.length > 9) break; at += Math.max(5, Math.round(from * rnd(0.08, 0.2) / 5) * 5); }
  if (!t.bids.length) { t.late = true; t.bids.push([pick(SIDES6), Math.round(t.worth * 0.4 / 5) * 5]); } // nobody. Then the phone rings
}
export function hammer(c) { // sold: they pay you now, and here is who you play
  const t = c.trip, [side, fee] = t.bids.at(-1); t.side = side; t.fee = fee; c.coins += fee; c.money.n++; c.money.paid += fee; c.money.best = Math.max(c.money.best, fee); const l = mix(SIDES6.filter(n => n !== side)), g = mix(BIGG); t.ms = l.map((foe, i) => ({ foe, ground: i === 4 ? 'mcg' : g[i], title: i < 4 ? `${MONEY}, match ${i + 1} of 4` : `${MONEY} final` })); t.ask = false;
}
export function moneyOn(c, t, res, out) { if (t.at < 4) return null; if (t.at === 4) { if (t.w >= 3 || (t.w === 2 && Math.random() < 0.5)) { out.push(`${t.w} wins from four. The ${t.side} are in the final!`); return null; } out.push(`${t.w} win${t.w === 1 ? '' : 's'} from four is not enough for the final. You keep the money.`); return { won: false }; }
  if (res > 0) { c.money.won++; c.coins += 200; c.shelf.push({ id: 'money', t: MONEY, s: c.season, tier: c.tier }); out.push(`The ${t.side} win the ${MONEY}! 200 more coins.`); return { won: true }; } out.push(`Beaten in the ${MONEY} final. The money helps.`); return { won: false }; }

// ---------- the record books. Everybody in them is made up ----------
const OLD = { village: ['Nobby Clutterbuck', 58], orroroo: ['Dusty Merriweather', 66], brokenhill: ['Snow Harrigan', 73], yard: ['Your next-door neighbour', 40], hobart: ['Bertie Appleyard', 84], adelaide: ['Silk Pemberton', 91], arena: ['Lightning Lou Farrow', 95], scg: ['The Duke of Dubbo', 103], perth: ['Wild Bill Tasker', 98], gabba: ['Sticky Wickham', 108], mcg: ['Sir Reginald Thwack', 124], lords: ['Lord Percy Biscuit-Barrel', 118], eden: ['Raja Sundaresh', 127], alps: ['Hoani Snowdrift', 92], table: ['Koos van der Klap', 101], palm: ['Sugarcane Joe Baptiste', 112], lahore: ['Mirza the Magnificent', 115], fort: ['Upul the Unbowled', 96], delta: ['Shafiq Monsoon', 88], kite: ['Zmarai Skyhigh', 94], emerald: ['Seamus O\u2019Blarney', 86], baobab: ['Farai Longstick', 90] };
export const FEATS = { season0: ['Most runs in a village season', 'Nobby Clutterbuck', 402], season1: ['Most runs in a city season', 'Slogger Pettifer', 548], season2: ['Most runs in a state season', 'Silk Pemberton', 716], season3: ['Most runs in a season for Australia', 'Sir Reginald Thwack', 845], six: ['Most sixes in a match', 'Wild Bill Tasker', 11], fast: ['Fastest fifty, in balls', 'Lightning Lou Farrow', 19] };
export const holder = (c, id) => c.book[id] || (OLD[id] ? { n: OLD[id][0], r: OLD[id][1] } : FEATS[id] ? { n: FEATS[id][1], r: FEATS[id][2] } : null), GROUNDS_ = Object.keys(OLD).filter(k => k !== 'yard');
function take(c, id, r, low) { const h = holder(c, id); if (!h || !(low ? r < h.r : r > h.r)) return null; const mine = h.me; c.book[id] = { n: 'You', me: true, r, s: c.season }; return mine ? null : { id, r, was: h }; } // beating your own is nice, but it is not news
export function inBook(c, m, cards, ground) { // what this match has done to the record books
  const top = Math.max(-1, ...m.inns.map(i => i.r)), out = [take(c, ground, top), m.sixes && take(c, 'six', m.sixes), c.yr && take(c, `season${c.tier}`, c.yr.r)]; for (const k of cards) for (const b of k.bats || []) if (b.me && b.at50 && k.who === 'you') out.push(take(c, 'fast', b.at50, true)); return out.filter(Boolean);
}
export const newsOf = q => q.id === 'six' ? `${q.r} sixes in a match. ${q.was.n} had the old record, with ${q.was.r}.` : q.id === 'fast' ? `A fifty in ${q.r} balls. ${q.was.n} took ${q.was.r}.` : q.id.startsWith('season') ? `${q.r} runs in one season. ${q.was.n} made ${q.was.r}.` : `${q.r}, the highest score ever made at this ground. ${q.was.n} made ${q.was.r}.`;

// ---------- Vince Carver has a story too ----------
export function vinceMet(c, off, final, won, pay) { // after a match where he bowled at you
  const t = c.tale; t.m++; if (t.bet) { const ok = off.r >= t.bet; if (ok) c.coins += 90; else { const n = Math.min(40, c.coins); c.coins -= n; if (n) pay.push(['Your bet with Vince', -n]); } if (ok) pay.push(['Your bet with Vince', 90]); t.bet = 0; }
  if (t.ch < 4 && !t.due && t.m >= [1, 3, 5, 7][t.ch]) { t.ch++; t.due = true; } else if (t.ch === 4 && !t.due && final && won && !off.w) { t.ch = 5; t.due = true; c.coins += 200; pay.push(['Beating Vince at last', 200]); c.shelf.push({ id: 'vince', t: 'Vince\u2019s last ball', s: c.season, tier: c.tier }); }
}
export const friend = c => c.tale?.ch >= 5; // he is on your side now

// ---------- the club where it all started ----------
export const BUILD = { seats: ['Seats', ['Hay bales', 'Two rows of benches', 'A small stand', 'A proper grandstand']], lights: ['Lights', ['A torch', 'Two poles', 'Four poles', 'Real towers']], rooms: ['Clubrooms', ['An old shed', 'New paint and a verandah', 'A second building', 'Flags and a balcony']], shop: ['Food and drink', ['An ice box', 'A snag stall', 'A food van', 'A whole row of stalls']] }, COST = [90, 220, 480];
export const built = c => sum(Object.values(c.ground)), gate = c => built(c) * 3;
export function build(c, k) { const lv = c.ground[k]; if (lv >= 3 || c.coins < COST[lv]) return false; c.coins -= COST[lv]; c.ground[k]++; if (k === 'lights' && !lv) c.nets++; return true; }
export const groundWord = n => n >= 12 ? 'The best little ground in the bush' : n >= 9 ? 'People drive for hours to see it' : n >= 6 ? 'It is starting to look like something' : n >= 3 ? 'A bit of a crowd on Saturdays' : n ? 'A coat of paint goes a long way' : 'A paddock with a mower';

// ---------- the people you bat with ----------
export const MOODS = { pumped: ['pumped up', 'He is swinging at everything today', 1.2, 1.15], calm: ['nice and calm', 'He will be here a while', 0.95, 0.72], nervous: ['nervous', 'Settle him down', 0.9, 1.3], grumpy: ['grumpy', 'He is blocking everything', 0.72, 0.9], happy: ['in a good mood', 'He had a big breakfast', 1.05, 0.9] };
export const palWord = b => b >= 75 ? 'Best mates' : b >= 45 ? 'Good mates' : b >= 18 ? 'Getting on well' : 'Hardly know each other', hearts = b => b >= 75 ? 3 : b >= 45 ? 2 : b >= 18 ? 1 : 0;
export function moods(c, side) { return Object.fromEntries((team(side)?.eleven || '').split(',').filter(Boolean).map(n => [n, { m: pick(Object.keys(MOODS)), b: Math.round(c.pals[n]?.b || 0) }])); }
export function patter(c, n, q) { const p = c.pals[n], [w, line] = MOODS[q.m]; return `${w[0].toUpperCase()}${w.slice(1)}. ${p?.r ? `${palWord(p.b)}: ${p.r} runs together` : line}`; }
export function stood(c, cards) { // after a match: runs you made together count, and so does running him out
  for (const k of cards) if (k.who === 'you' && !k.so) for (const b of k.bats || []) if (!b.me && b.wm !== undefined) { const p = c.pals[b.n] ??= { r: 0, m: 0, b: 0, top: 0 }; p.r += b.wm; p.m++; p.top = Math.max(p.top, b.wm); p.b = cap(p.b + (b.wm >= 50 ? 18 : b.wm >= 20 ? 11 : b.wm >= 6 ? 6 : 2) - (b.out === 'run out' ? 8 : 0), 0, 100); }
  const l = Object.keys(c.pals); if (l.length > 60) for (const n of l.sort((a, b) => c.pals[a].b - c.pals[b].b).slice(0, l.length - 60)) delete c.pals[n];
}
export const topPal = (c, side) => (team(side)?.eleven || '').split(',').filter(n => c.pals[n]).sort((a, b) => c.pals[b].b - c.pals[a].b)[0];
