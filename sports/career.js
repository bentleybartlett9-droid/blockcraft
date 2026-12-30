// A career: four leagues, then the world final. Shared by tennis and darts.
// spec: { tiers: [{ name, up, len, venue, from, to }] (the last one is the knock-out), final: [[name, len], ...], make(rand, t, i, tier) gives the rest of a rival, goals(tier, len) gives two goals [{ k, n, text }] }
const mix = (a, b, k) => a + (b - a) * k, pick = (l, r) => l[Math.floor(r() * l.length)];
export const WIN = 3; // league points for a win. Each goal you meet is one more.
const ROUNDS = [[[2, 3]], [[0, 3]], [[0, 1], [1, 3]], [[0, 2], [1, 2]]]; // which rivals play each other while you play rival 0, 1, 2, 3

export function rivals(c, spec, rand = Math.random) {
  const T = spec.tiers[c.tier], n = T.cup ? spec.final.length : 4, out = [], names = new Set();
  for (let i = 0; i < n; i++) { const t = mix(T.from, T.to, i / (n - 1)); let r, k = 0; do r = spec.make(rand, t, i, c.tier); while (names.has(r.name.split(' ').at(-1)) && ++k < 60); names.add(r.name.split(' ').at(-1)); out.push({ ...r, id: `c${c.season}_${i}`, t, boost: T.cup ? c.titles : 0, pts: 0, won: 0, played: 0 }); }
  if (!T.cup) { const order = [0, 1, 2, 3]; if (rand() < 0.5) [order[1], order[2]] = [order[2], order[1]]; return order.map(i => out[i]).map((r, i) => ({ ...r, id: `c${c.season}_${i}` })); }
  return out;
}
export function newCareer(spec, rand) { const c = { v: 1, tier: 0, season: 1, at: 0, titles: 0, played: 0, won: 0, goals: 0, best: 0, pts: 0, w: 0, l: 0, log: [] }; c.foes = rivals(c, spec, rand); c.aims = spec.goals(0, fixture(c, spec).len, rand || Math.random); return c; }
export function fixture(c, spec) { const T = spec.tiers[c.tier], cup = !!T.cup; return { foe: c.foes[c.at], len: cup ? spec.final[c.at][1] : T.len, venue: T.venue, cup, title: cup ? spec.final[c.at][0] : `Match ${c.at + 1} of ${c.foes.length}`, where: T.name }; }
export function table(c) { return [{ me: true, name: '', played: c.w + c.l, won: c.w, pts: c.pts }, ...c.foes].sort((a, b) => b.pts - a.pts || b.won - a.won || (b.me ? 1 : 0) - (a.me ? 1 : 0)); }
export const place = c => table(c).findIndex(r => r.me) + 1;
const nth = n => ['', '1st', '2nd', '3rd', '4th', '5th'][n];
// You have finished a match. met: which of the two goals you did. Gives back what to say about it.
export function result(c, spec, won, met, rand = Math.random) {
  const f = fixture(c, spec), T = spec.tiers[c.tier], out = [], done = met.filter(Boolean).length; c.played++; c.goals += done; if (won) c.won++; c.log = [{ won, name: f.foe.name, where: f.title }, ...c.log].slice(0, 5); let end = false;
  if (T.cup) {
    if (won && c.at === c.foes.length - 1) { c.titles++; end = true; out.push(c.titles === 1 ? 'You are the world champion!' : `World champion again! That is ${c.titles} titles.`, 'Now defend it. They will all be a bit better next time.'); }
    else if (won) { c.at++; out.push(`You are through to the ${spec.final[c.at][0].toLowerCase()}.`); } else { end = true; out.push(`Knocked out in the ${f.title.toLowerCase()}.`, 'You keep your place, so you can go again from the start of the finals.'); }
  } else {
    const p = (won ? WIN : 0) + done; c.pts += p; won ? c.w++ : c.l++; f.foe.played++; if (!won) { f.foe.won++; f.foe.pts += WIN + (rand() < 0.5 ? 1 : 0); } else if (rand() < 0.4) f.foe.pts++;
    for (const [a, b] of ROUNDS[c.at]) { const A = c.foes[a], B = c.foes[b], w = rand() < 1 / (1 + Math.exp((B.t - A.t) * 3)) ? A : B, l = w === A ? B : A; A.played++; B.played++; w.won++; w.pts += WIN + (rand() < 0.5 ? 1 : 0); if (rand() < 0.4) l.pts++; }
    out.push(`${p} league point${p === 1 ? '' : 's'}: ${won ? `${WIN} for the win` : 'none for the match'}${done ? `, ${done} for your goal${done > 1 ? 's' : ''}` : ''}.`); c.at++;
    if (c.at >= c.foes.length) { end = true; const at = place(c); if (at <= 2) { c.tier++; out.push(`You finish ${nth(at)} and move up to the ${spec.tiers[c.tier].name.toLowerCase()}!`); } else out.push(`You finish ${nth(at)}. The top two go up, so have another go next season.`); } else out.push(`You are ${nth(place(c))} in the league.`);
  }
  c.best = Math.max(c.best, c.tier); if (end) { c.season++; c.at = 0; c.pts = c.w = c.l = 0; c.foes = rivals(c, spec, rand); } c.aims = spec.goals(c.tier, fixture(c, spec).len, rand); return out;
}
// A made-up person. FIRST and LAST: lists. Later leagues draw from further afield.
const FIRST = ['Dusty', 'Nev', 'Trent', 'Darcy', 'Gaz', 'Wes', 'Clint', 'Jonno', 'Merv', 'Kev', 'Lachie', 'Bluey', 'Ivo', 'Mateo', 'Kenji', 'Lars', 'Omar', 'Pavel', 'Tomas', 'Felix', 'Rui', 'Henrik', 'Emeka', 'Jiro'], LAST = ['Pickett', 'Moffat', 'Quill', 'Birdsall', 'Tolley', 'Wragg', 'Plum', 'Dunstan', 'Nettle', 'Grubb', 'Sprigg', 'Tuttle', 'Okoro', 'Lindberg', 'Moreau', 'Kovar', 'Tanabe', 'Salgado', 'Brandvik', 'Castel', 'Haddad', 'Novotny', 'Ferro', 'Winther'];
export const person = (rand, tier) => { const far = tier > 2 || (tier === 2 && rand() < 0.4), h = l => pick(far ? l.slice(12) : l.slice(0, 12), rand); return `${h(FIRST)} ${h(LAST)}`; };
export const SHIRTS = [[0xe8752a, 0xffffff], [0x1f6b43, 0xf2b630], [0x7a2f3a, 0xf4ead2], [0x6a3fb0, 0xffffff], [0x15171c, 0xff5a4a], [0xf4c430, 0x15171c], [0x1b8f8a, 0xffffff], [0xd8416f, 0x20262e], [0xf4f4f0, 0x2a3b5e], [0x8a939c, 0xe23b2e]];
export const shirtOf = (rand, i) => SHIRTS[(Math.floor(rand() * 3) * 4 + i) % SHIRTS.length];

// ---------- the page ----------
// o: { c, spec, title, K, dim, box, lit, venue(id), len(id), about(foe), play(), resume (or null), start(), wipe() }
let sure = -99;
export function careerPage(ui, o) {
  const { c, spec, K } = o, g = ui.g, plate = (x, y, w, h, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill(); }; ui.title('Career'); const N = spec.tiers.length, w = (1352 - 12 * (N - 1)) / N;
  spec.tiers.forEach((T, i) => { const x = 44 + i * (w + 12), on = c && i === c.tier, past = c && i < c.tier; plate(x, 116, w, 74, on ? o.lit : o.box); ui.text(T.name, x + w / 2, past ? 142 : 154, 29, on ? '#fff' : past ? '#fff' : o.dim, w - 20, 800, 'center'); if (past) ui.text('Done', x + w / 2, 172, 22, o.dim, w - 20, 600, 'center'); });
  if (!c) { ['Start at the local club and work your way up to the world final.', 'Each league has four rivals. A win is worth 3 points.', 'Every match has two goals. Each one you meet is an extra point.', 'Finish in the top two to move up. If you miss out, you just go again.', 'You meet new rivals every season, and they get better at every step.', ...(o.train ? ['You start out a bit rusty. Matches earn money, and money buys training.'] : [])].forEach((s, i) => ui.text(s, 44, 270 + i * 66, 38)); K.back(ui); ui.btn('Start your career', 358, 812, 1038, 92, o.start, { main: true, size: 48 }); return; }
  const f = fixture(c, spec), r = f.foe;
  if (f.cup) { ui.text(c.titles ? `Defend your title. World titles: ${c.titles}` : 'Win three in a row to be world champion', 44, 236, 30, o.dim, 740, 700); c.foes.forEach((q, i) => { const y = 270 + i * 104; plate(44, y, 740, 92, i === c.at ? o.lit : o.box); ui.text(spec.final[i][0], 70, y + 47, 34, '#fff', 270, 800); ui.text(i < c.at ? `You beat ${q.name}` : i === c.at ? q.name : 'Waiting to see', 758, y + 47, 34, i > c.at ? o.dim : '#fff', 400, 700, 'right'); }); }
  else { ui.text(`Season ${c.season}`, 44, 236, 30, o.dim, 300, 700); [['Played', 560], ['Won', 652], ['Points', 742]].forEach(([t, x]) => ui.text(t, x, 236, 25, o.dim, 90, 600, 'center')); table(c).forEach((q, i) => { const y = 262 + i * 66; plate(44, y, 740, 58, q.me ? o.lit : o.box); ui.text(String(i + 1), 74, y + 30, 32, i < 2 ? o.main : o.dim, 30, 800); ui.text(q.me ? K.me() : q.name, 116, y + 30, 32, '#fff', 380, q.me ? 900 : 700); [[q.played, 560], [q.won, 652], [q.pts, 742]].forEach(([v, x]) => ui.text(String(v), x, y + 30, 32, '#fff', 80, 800, 'center')); }); ui.text('The top two move up.', 44, 616, 27, o.dim, 740); }
  ui.text(`Matches won: ${c.won} of ${c.played}.   Goals met: ${c.goals}`, 44, 662, 28, o.dim, 740); if (c.log[0]) ui.text(`Last match: you ${c.log[0].won ? 'beat' : 'lost to'} ${c.log[0].name}`, 44, 706, 28, o.dim, 740);
  plate(808, 214, 588, 574, o.box); ui.text(f.title, 836, 250, 30, o.main, 530, 800); K.hero.head(g, r.kind, 836, 278, 150); ui.text(r.name, 1006, 312, 42, '#fff', 370, 900); ui.text(r.about, 1006, 360, 25, o.dim, 372); ui.text(o.about(r), 1006, 398, 25, o.dim, 372); ui.text(`At: ${o.venue(f.venue)}`, 836, 470, 31, '#fff', 540, 700); ui.text(`Match: ${o.len(f.len)}`, 836, 514, 31, '#fff', 540, 700); ui.text(f.cup ? 'Goals' : 'Goals, one extra point each', 836, 584, 27, o.dim, 540, 700); c.aims.forEach((q, i) => ui.text(q.text, 836, 630 + i * 46, 32, '#fff', 540, 700));
  K.back(ui); const again = K.time - sure < 6; ui.btn(again ? 'Really? Tap again' : 'Start over', 358, 812, 260, 92, () => { if (K.time - sure < 6) { sure = -99; o.wipe(); } else sure = K.time; }, { size: 27 }); const t = o.train ? 350 : 0; if (t) ui.btn(`Training  $${c.cash || 0}`, 632, 812, 336, 92, o.train, { size: 38 }); ui.btn(o.resume ? 'Carry on your match' : 'Play the match', 632 + t, 812, 764 - t, 92, o.resume || o.play, { main: true, size: t ? 40 : 46 });
}
// The lines for the page after a match. notes: [won?, goals, lines]
export function careerNotes(ui, y, n, o) { n.aims.forEach((q, i) => { ui.text(n.met[i] ? 'Done' : 'Missed', 44, y + i * 46, 30, n.met[i] ? o.main : '#ff9d7a', 130, 800); ui.text(`Goal: ${q.text}`, 176, y + i * 46, 30, '#fff', 1200, 600); }); n.lines.forEach((s, i) => ui.text(s, 44, y + 104 + i * 46, 34, i ? '#fff' : o.main, 1350, 800)); }
