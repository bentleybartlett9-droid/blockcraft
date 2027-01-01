// Cricket's menu pages for changing your bat and your hands, in the middle of a game or before one, and the page of other things to play.
import { controller, fit } from '../sports/menus.js';
const DIM = '#b6bfd0', INK = '#10151f', GOLD = '#ffc93c';

// d: { g, text, btn, wrap, MW }. o: { bats, pic(id) gives a photo or nothing yet, bat(), setBat(id), hands: { side, ctrl, set(side, ctrl), later, bowling }, two(), setTwo(v), lean(), setLean(v), real, paused, on(): carry on, back() }
export function buildPages(o) {
let leaf = 0;
  let silly = null;
  // A button with a picture down its left side. draw(x, y, w, h, ink)
  const card = (d, label, sub, x, y, w, h, fn, b = {}) => {
    const ink = b.on || b.big ? INK : '#fff', p = b.draw ? Math.min(h * 0.95, w * 0.34) : 0, X = x + (p ? p + 14 : 22), W = w - (X - x) - 12, size = b.size || Math.min(40, h * 0.36); d.btn(x, y, w, h, '', b.on, fn, b.big, 1, b.col); d.last().label = label; if (p) b.draw(x + 10, y + 6, p - 8, h - 12, ink);
    d.text(label, X, y + h / 2 - (sub ? size * 0.42 : -2), size, ink, W, 800); if (sub) d.text(sub, X, y + h / 2 + size * 0.62, Math.max(22, size * 0.6), b.on || b.big ? '#4a5263' : DIM, W, 600);
  };
  const line = (d, list, y, h, gap = 14) => { const w = (d.MW - 88 - gap * (list.length - 1)) / list.length; list.forEach(([l, s, fn, b], i) => card(d, l, s, 44 + i * (w + gap), y, w, h, fn, b)); };
  const photo = (d, id) => (x, y, w, h) => { const q = o.pic(id); if (q) fit(d.g, q, x, y, w, h); }, stick = (d, side) => (x, y, w, h, c) => controller(d.g, side, x + w / 2, y + h / 2, h * 0.9, c, c === '#fff' ? '#0007' : '#fff');
  const cog = d => (x, y, w, h, c) => { const g = d.g, r = Math.min(w, h) * 0.27; g.save(); g.translate(x + w / 2, y + h / 2); g.fillStyle = c; for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillRect(-r * 0.22, -r * 1.35, r * 0.44, r * 0.6); } g.beginPath(); g.arc(0, 0, r, 0, 7); g.closePath(); g.moveTo(r * 0.42, 0); g.arc(0, 0, r * 0.42, 0, Math.PI * 2, true); g.fill('evenodd'); g.restore(); };
  const inHand = () => { const h = o.hands(); return h.bowling ? `Ball in your ${h.ctrl} hand` : `Bat ${h.side}-handed`; };
  const foot = d => { d.btn(44, 828, 300, 92, 'Back', 0, o.back, 0, 38); d.btn(358, 828, d.MW - 402, 92, o.paused() ? 'Carry on playing' : 'Done', 0, o.paused() ? o.on : o.done, 1, 44); };
  return { card, line, cog,
    batCard: (d, go, label = 'Bat') => [label, o.bats[o.bat()].name, go, { draw: photo(d, o.bat()) }], handCard: (d, go, label = 'Hands') => [label, inHand(), go, { draw: stick(d, o.hands().ctrl) }],
    bat(d) {
      const now = o.bat(), all = Object.entries(o.bats).filter(([k, b]) => o.mine ? o.mine(k, b) : true), odd = all.filter(([, b]) => b.silly), whole = (silly ??= !!o.bats[now].silly) ? odd : all.filter(([, b]) => !b.silly), leaves = Math.max(1, Math.ceil(whole.length / 16)), list = whole.slice((leaf %= leaves) * 16, leaf * 16 + 16), cols = 4, rows = Math.ceil(list.length / cols), W = (d.MW - 88 - 12 * (cols - 1)) / cols, H = Math.min(212, (812 - 206 - 12 * (rows - 1)) / rows);
      d.text('Pick your bat', 44, 60, 56, '#fff', 560, 900); d.text(`In your hand: ${o.bats[now].name}`, 640, 62, 34, GOLD, 750, 700); [['Proper bats', false], ['Silly bats', true]].forEach(([l, v], i) => d.btn(44 + i * 534, 128, 520, 66, `${l} (${v ? odd.length : all.length - odd.length})`, silly === v, () => { silly = v; leaf = 0; }, 0, 34));
      if (leaves > 1) d.btn(1112, 128, 284, 66, `More (${leaf + 1}/${leaves}) \u203a`, 0, () => { leaf = (leaf + 1) % leaves; }, 0, 32);
      list.forEach(([k, b], i) => { const x = 44 + (i % cols) * (W + 12), y = 206 + Math.floor(i / cols) * (H + 12), on = k === now, tall = H > 170, p = tall ? W * 0.32 : H * 0.55; d.btn(x, y, W, H, '', on, () => o.setBat(k), 0, 1); d.last().label = b.name; photo(d, k)(x + 8, y + 8, p - 8, H - 16); d.text(b.name, x + p + 8, y + (tall ? 34 : 28), 32, on ? INK : '#fff', W - p - 16, 800); d.wrap(b.blurb, x + p + 8, y + (tall ? 72 : 62), W - p - 18, 22, on ? '#4a5263' : DIM); if (on && tall) d.text('In your hand', x + p + 8, y + H - 22, 24, '#0c7a45', W - p - 16, 900); });
      foot(d);
    },
    hands(d) {
      const h = o.hands(), pair = (y, ask, opts, cur, set, tall = 112) => { d.text(ask, 44, y + tall / 2, 38, '#fff', 340, 800); const w = (d.MW - 44 - 400 - 14 * (opts.length - 1)) / opts.length; opts.forEach(([v, l, side, sub], i) => card(d, l, sub, 400 + i * (w + 14), y, w, tall, () => set(v), { on: v === cur, size: 38, ...(side && { draw: stick(d, side) }) })); };
      d.text('Your hands', 44, 60, 56, '#fff', 560, 900); d.text(h.later ? 'Ready for the next ball' : 'Change them whenever you like', 640, 62, 32, h.later ? GOLD : DIM, 750);
      if (h.bowling) { pair(180, 'You bowl with', [['left', 'Left hand', 'left', 'Left controller'], ['right', 'Right hand', 'right', 'Right controller']], h.ctrl, v => h.set(h.side, v), 180); d.text('You can also pull the trigger on the other controller to swap.', 44, 440, 32); foot(d); return; }
      pair(134, 'You bat', [['left', 'Left-handed'], ['right', 'Right-handed']], h.side, v => h.set(v, h.ctrl)); pair(262, 'Bat is in', [['left', 'Left controller', 'left'], ['right', 'Right controller', 'right']], h.ctrl, v => h.set(h.side, v), 140);
      pair(418, 'Hold it with', [['one', 'One hand'], ['two', 'Two hands'], ...(o.paused() && !o.real() ? [] : [['real', 'A real bat']])], o.real() ? 'real' : o.two() ? 'two' : 'one', o.setTwo); pair(546, 'Bat lean', [[-5, 'Lean back'], [0, `${o.lean()}\u00b0`, 0, 'Tap to reset'], [5, 'Lean forward']], null, o.setLean);
      d.text(h.later ? 'A ball is on its way, so this changes as soon as it is over.' : 'Any mix works. You can bat left-handed and hold the bat in your right controller.', 44, 708, 32, h.later ? GOLD : DIM, d.MW - 88); d.text(o.two() && !o.real() ? 'Two hands: hold the other controller next to the first when you take guard.' : o.paused() ? 'You will take guard again when you carry on.' : '', 44, 756, 32, DIM, d.MW - 88); foot(d);
    },
  };
}
