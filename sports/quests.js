// The star challenges, the same way in every sport: twelve of them, up to three stars each. Stars open the special gear (see need.stars in unlocks.js).
// One challenge: { id, name, sub: what you do, mode, o: what begin() is given, lv: how much help everybody gets, unit: [one, many] or 'win', stars: [for one, for two, for three], low: true when fewer is better }
// unit 'win' counts how many points you win by, so 1 is any win at all.
export const starsOf = (q, v) => v === null || v === undefined || Number.isNaN(v) ? 0 : q.stars.filter(t => q.low ? v <= t : v >= t).length;
export const said = (q, n) => q.unit === 'win' ? (n <= 1 ? 'Win' : `Win by ${n}`) : `${n} ${n === 1 ? q.unit[0] : q.unit[1]}${q.low ? ' or fewer' : ''}`;
export const total = s => Object.values(s?.quest || {}).reduce((a, n) => a + (n > 0 ? Math.min(3, n) : 0), 0);
const HELP = { easy: 'lots', club: 'some', normal: 'some', pro: 'a little', legend: 'hardly any', real: 'none' };
export function star(g, x, y, r, on, col = '#ffcf3f') { g.save(); g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.44 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * 0.16; g.strokeStyle = on ? '#8a5a00' : '#ffffff66'; g.fillStyle = on ? col : '#00000055'; g.stroke(); g.fill(); g.restore(); }
const lines = (g, s, w) => { const L = ['']; for (const q of s.split(' ')) { const t = L.at(-1) ? `${L.at(-1)} ${q}` : q; if (g.measureText(t).width > w && L.at(-1)) L.push(q); else L[L.length - 1] = t; } return L; };
// o: { list, S(): the open save, save(), begin(q), value(q): how you did, after(): the over page is about to open, go(page), home(), locks, look: { main, dim, box }, box: [x, y, w, h], cols, foot: [y, h] }
export function ladder(o) {
  const got = q => Math.min(3, o.S().quest?.[q.id] || 0), done = () => o.list.filter(q => got(q)).length, C = { main: '#ffc93c', dim: '#c5d3ee', box: '#232c3b', ...o.look }, L = {
    list: o.list, last: null, at: null, got, stars: () => total(o.S()), most: o.list.length * 3,
    open: q => got(q) > 0 || o.list.indexOf(q) < done() + 3, // three to choose from, and every one you do opens another
    next(q) { const i = o.list.indexOf(q); return o.list.find((p, j) => j > i && L.open(p) && got(p) < 3) || o.list.find(p => p !== q && L.open(p) && got(p) < 3) || null; },
    label: () => `${L.stars()} of ${L.most} stars`,
    go(q) { L.at = q; if (o.locks) o.locks.news = []; o.begin(q); },
    // The game is over: how many stars was that? Call it once, just before the page with the result.
    end(q) {
      const v = o.value(q), n = starsOf(q, v), was = got(q), s = o.S(), news = o.locks?.news || []; if (n > was) s.quest = { ...(s.quest || {}), [q.id]: n }; if (o.locks) o.locks.news = [...news, ...o.locks.check()]; o.save();
      return L.last = { q, v, n, was };
    },
    row(g, x, y, r, n, gap = 2.5) { for (let i = 0; i < 3; i++) star(g, x + i * r * gap, y, r, i < n); },
    page(ui) {
      const [X, Y, W, H] = o.box, rows = Math.ceil(o.list.length / o.cols), w = (W - 14 * (o.cols - 1)) / o.cols, h = (H - 12 * (rows - 1)) / rows, g = ui.g; ui.title('Challenges'); star(g, X + 20, Y - 38, 20, true); ui.text(`${L.label()}. Stars win you special gear.`, X + 54, Y - 36, 32, C.dim, W - 60, 700);
      o.list.forEach((q, i) => { const x = X + (i % o.cols) * (w + 14), y = Y + Math.floor(i / o.cols) * (h + 12), on = L.open(q); ui.btn(q.name, x, y, w, h, () => { if (on) { L.at = q; o.go('quest1'); } }, { blank: true, size: 1, thin: true }); g.save(); if (!on) g.globalAlpha = 0.4; ui.text(`${i + 1}. ${q.name}`, x + 24, y + h * 0.3, 36, '#fff', w - 44, 800); if (on) L.row(g, x + 42, y + h * 0.7, 18, got(q)); g.restore(); if (!on) ui.text('Do another one first', x + 24, y + h * 0.7, 26, C.dim, w - 44, 600); else ui.text(got(q) === 3 ? 'All done' : got(q) ? 'Go for more' : 'New', x + w - 24, y + h * 0.7, 26, got(q) === 3 ? C.main : C.dim, w * 0.42, 700, 'right'); });
      ui.btn('Back', X, o.foot[0], W, o.foot[1], () => o.go('home'), { size: 42 });
    },
    // One of them: what to do, what each star takes, and off you go.
    one(ui) {
      const q = L.at || o.list[0], [X, Y, W] = o.box, g = ui.g; ui.title(q.name); g.font = `600 40px ${o.font}`; const T = lines(g, q.sub, W - 20); T.forEach((s, i) => ui.text(s, X, Y + 6 + i * 50, 40, '#fff', W)); let y = Y + 6 + T.length * 50 + 10; ui.text(`Everybody gets the same help here: ${HELP[q.lv] || 'some'}.`, X, y, 30, C.dim, W); y += 44;
      q.stars.forEach((t, i) => { const h = 104, n = got(q) > i; g.fillStyle = C.box; g.beginPath(); g.roundRect(X, y, W, h, 16); g.fill(); L.row(g, X + 56, y + h / 2, 24, i + 1); ui.text(said(q, t), X + 230, y + h / 2 + 2, 44, '#fff', W - 430, 800); if (n) ui.text('Got it', X + W - 30, y + h / 2 + 2, 36, C.main, 180, 800, 'right'); y += h + 12; });
      const [fy, fh] = o.foot; ui.btn('Back', X, fy, 300, fh, () => o.go('quests'), { size: 42 }); ui.btn('Play', X + 314, fy, W - 314, fh, () => L.go(q), { main: true, size: 48 });
    },
    over(ui) {
      const { q, v, n, was } = L.last, [X, , W] = o.box, g = ui.g, nx = L.next(q), t = q.stars[Math.max(n, was)], top = q.unit === 'win' ? (v > 0 ? 'You win!' : 'Not this time') : v === null ? 'Not this time' : `${v} ${v === 1 ? q.unit[0] : q.unit[1]}`;
      ui.title(top, 110, 96); ui.text(q.name, X, 196, 42, C.dim, W, 700); for (let i = 0; i < 3; i++) star(g, X + W / 2 + (i - 1) * 190, 330, 82, i < n);
      ui.text(n > was ? (was ? `${n - was} more star${n - was > 1 ? 's' : ''}!` : `${n} star${n > 1 ? 's' : ''}!`) : n === 3 ? 'All three again' : was > n ? `You already have ${was} here` : n ? 'Same as last time' : 'No star yet', X + W / 2, 456, 46, n > was ? C.main : '#fff', W, 800, 'center'); ui.text(t !== undefined ? `Next star: ${said(q, t)}` : `${L.label()} so far`, X + W / 2, 512, 36, C.dim, W, 700, 'center');
      const half = (W - 16) / 2, y = 566, go = nx && n > 0; ui.btn(go ? 'Next challenge' : 'Try again', X, y, W, 118, () => { if (go) { L.at = nx; o.home(); o.go('quest1'); } else L.go(q); }, { main: true, size: 48 }); ui.btn(go ? 'Try again' : 'All challenges', X, y + 132, half, 96, () => { if (go) L.go(q); else { o.home(); o.go('quests'); } }, { size: 40 }); ui.btn(go ? 'All challenges' : 'Menu', X + half + 16, y + 132, half, 96, () => { o.home(); if (go) o.go('quests'); }, { size: 40 });
    },
  }; return L;
}
