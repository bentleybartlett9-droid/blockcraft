// Prize money and training for the careers in every sport but cricket, which has its own. The money and what you have learnt are kept with the career: c.cash, c.sk.
export const COST = [100, 220, 420, 700, 1100], TOP = COST.length, PAY = [50, 80, 120, 180, 260], TITLE = 500;
export const learnt = (c, id) => Math.min(TOP, Math.max(0, c?.sk?.[id] | 0));
// How good you are at something: lo when you start out, a bit worse than a match against a friend, up to hi with all the training there is.
export const up = (c, id, lo, hi) => lo + (hi - lo) * learnt(c, id) / TOP;
export const cost = (c, id) => COST[learnt(c, id)] ?? null;
export function train(c, id) { const p = cost(c, id); if (p === null || (c.cash || 0) < p) return false; c.cash -= p; (c.sk ??= {})[id] = learnt(c, id) + 1; return true; }
// The end of a match. result: the shared one from career.js. Pays you for the win, or a third for turning up, and a quarter more for each goal.
export function payDay(c, spec, result, won, met, rand) {
  const base = PAY[Math.min(PAY.length - 1, c.tier)], had = c.titles, lines = result(c, spec, won, met, rand), sum = Math.round(base * ((won ? 1 : 1 / 3) + 0.25 * met.filter(Boolean).length)) + (c.titles > had ? TITLE : 0); c.cash = (c.cash || 0) + sum; if (lines.length) lines[0] += ` You earn $${sum}.`; return lines;
}
export const affords = (c, L) => L.some(q => { const p = cost(c, q.id); return p !== null && (c.cash || 0) >= p; });
// The page. o: { c, list: [{ id, name, about }], K, main, dim, box, lit, back }
export function trainPage(ui, o) {
  const { c, K } = o, g = ui.g, plate = (x, y, w, h, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill(); }; ui.title('Training'); if (!c) { K.back(ui, 'career'); return; }
  ui.text(`You have $${c.cash || 0}`, 44, 152, 44, o.main, 700, 900); ui.text('Win matches and meet your goals to earn more.', 1396, 152, 30, o.dim, 660, 600, 'right');
  o.list.forEach((q, i) => { const y = 200 + i * 192, n = learnt(c, q.id), p = cost(c, q.id), can = p !== null && (c.cash || 0) >= p; plate(44, y, 1352, 176, o.box); ui.text(q.name, 76, y + 50, 46, '#fff', 560, 900); ui.text(q.about, 76, y + 98, 30, o.dim, 900, 600); for (let k = 0; k < TOP; k++) plate(76 + k * 116, y + 128, 104, 18, k < n ? o.main : '#ffffff26');
    if (p === null) ui.text('As good as it gets', 1364, y + 90, 32, o.main, 330, 800, 'right'); else if (can) ui.btn(`Train for $${p}`, 1030, y + 38, 336, 100, () => { if (train(c, q.id)) K.save(); }, { main: true, size: 40 }); else { ui.text(`$${p}`, 1364, y + 70, 44, '#fff', 330, 900, 'right'); ui.text(`$${p - (c.cash || 0)} to go`, 1364, y + 116, 28, o.dim, 330, 600, 'right'); } });
  K.back(ui, 'career');
}
