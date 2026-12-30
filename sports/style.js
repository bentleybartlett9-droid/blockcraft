// How every menu looks: one typeface, a dark slate sheet, flat cards, and one bright colour for each sport.
export const FACE = 'Figtree, system-ui, "Segoe UI", sans-serif';
export const TEXT = '#f5f7fb', DIM = '#b6bfd0', FAINT = '#8b96aa', INK = '#10151f', CARD = '#232c3b', HOT = '#33405a', WELL = '#0b0f17';
if (typeof document !== 'undefined' && typeof FontFace !== 'undefined' && ![...document.fonts].some(f => /Figtree/.test(f.family))) { // the typeface comes with the game. Do not hold the game up for it
  const f = new FontFace('Figtree', `url(${new URL('./figtree.woff2', import.meta.url)})`, { weight: '300 900' });
  await Promise.race([f.load().then(() => document.fonts.add(f)).catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
}
const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, h / 2, w / 2)); };
// The sheet a menu is drawn on, with a cool light from the top and a little of the sport's colour below. tint: the dark colour under it.
export function sheet(g, W, H, accent, tint = '#121824') {
  g.save(); round(g, 0, 0, W, H, 48); g.clip(); g.fillStyle = tint; g.fillRect(0, 0, W, H); const s = Math.max(W, H);
  for (const [x, y, r, col, a] of [[W * 0.9, -H * 0.3, 0.6, '#4d6a9e', '3d'], [W * 0.06, H * 1.25, 0.55, accent, '1a']]) { const q = g.createRadialGradient(x, y, 0, x, y, s * r); q.addColorStop(0, col + a); q.addColorStop(1, col + '00'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  g.restore(); g.strokeStyle = '#ffffff1f'; g.lineWidth = 3; round(g, 1.5, 1.5, W - 3, H - 3, 47); g.stroke();
}
// A button or a card. o: { on: picked, main: the big one, red: it ends something, tab: nothing behind it until you point at it, pick: a picked card (outline, words stay white), hot: pointed at, accent, ink: words on the accent, fill, rad }. Gives back the colour for the words.
export function box(g, x, y, w, h, o = {}) {
  const r = o.rad ?? Math.min(26, h * 0.36), a = o.accent || '#ffc93c'; round(g, x, y, w, h, r);
  if (o.main) { g.fillStyle = a; g.fill(); if (o.hot) { g.fillStyle = '#ffffff4d'; g.fill(); } return o.ink || INK; }
  if (o.on) { g.fillStyle = TEXT; g.fill(); return INK; }
  if (o.red) { g.fillStyle = o.hot ? '#6d2531' : '#431c25'; g.fill(); return '#ffb3bb'; }
  if (o.tab) { if (o.hot) { g.fillStyle = '#ffffff24'; g.fill(); } return o.hot ? TEXT : DIM; }
  g.fillStyle = o.fill || (o.hot ? HOT : CARD); g.fill(); if (o.fill && o.hot) { g.fillStyle = '#ffffff1f'; g.fill(); } if (o.pick) { g.fillStyle = '#ffffff0f'; g.fill(); g.strokeStyle = a; g.lineWidth = 5; round(g, x + 2.5, y + 2.5, w - 5, h - 5, r - 2); g.stroke(); } else { g.strokeStyle = '#ffffff12'; g.lineWidth = 2; round(g, x + 1, y + 1, w - 2, h - 2, r - 1); g.stroke(); }
  return TEXT;
}
// The dark slot a set of tabs or choices sits in.
export function slot(g, x, y, w, h, p = 4) { g.fillStyle = WELL; round(g, x - p, y - p, w + p * 2, h + p * 2, Math.min(32, h * 0.36 + p)); g.fill(); }
