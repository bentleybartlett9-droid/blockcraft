// Showdown: two people, one go each at every sport they pick. On one headset you take turns; with two you both play and swap scores.
// It carries on from page to page, so it is kept in this browser. Each game gives it a way to draw, to start a go, and says when the go is over.
import { openLink, newCode } from '../cricket/net.js';
import * as Users from '../cricket/saves.js';
import * as Ed from './edition.js';
const travel = Ed.travel || ((url, ms = 0) => setTimeout(() => { if (url) location.href = url; else location.reload(); }, ms)); // just after an update a browser can still have the old edition.js
const KEY = 'sportsShowdown', WINS = 'sportsShowdownWins', read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch { /* private window */ } };
export const EVENTS = {
  cricket: { name: 'Cricket', what: 'One over, six balls. Most runs. Getting out costs 5.', unit: 'run' }, bowling: { name: 'Bowling', what: 'Three frames. Most points.', unit: 'point' },
  tennis: { name: 'Tennis', what: 'Ten balls. In is 1 point. On the ring is up to 5.', unit: 'point' }, baseball: { name: 'Baseball', what: 'Eight pitches. A single is 1, a home run is 4.', unit: 'base' },
  tabletennis: { name: 'Table tennis', what: 'Ten balls. On the table is 1 point. On the ring is up to 5.', unit: 'point' }, darts: { name: 'Darts', what: 'Nine darts. Highest total.', unit: 'point' },
  bowls: { name: 'Lawn bowls', what: 'Four bowls at the rings. The middle is 10.', unit: 'point' },
}, SPORTS = Object.keys(EVENTS), HELP = { easy: 'Easy', club: 'Normal', pro: 'Hard' };
const many = (n, u) => `${n} ${u}${n === 1 ? '' : 's'}`, clean = s => String(s ?? '').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 14), num = v => typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(9999, Math.round(v))) : null, hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const empty = n => Array.from({ length: n }, () => [null, null]);

// ---------- the scoring, with nothing drawn, so node can test it ----------
// sports: which ones are in it. It starts with the one you are at, if that is one of them. d.n: how many there are before any deciders
export const fresh = (first, p, { sports, ...o } = {}) => { let L = SPORTS.filter(s => !sports || sports.includes(s)); if (!L.length) L = SPORTS; const i = Math.max(0, L.indexOf(first)), order = L.map((_, k) => L[(i + k) % L.length]); return { id: Math.random().toString(36).slice(2, 9), on: true, order, n: L.length, r: empty(L.length), p, ...o }; };
export const count = d => d.n || 4;
export const winnerOf = ([a, b]) => a === null || b === null ? null : a > b ? 0 : b > a ? 1 : -1; // -1: level
export const points = d => d.r.reduce((q, x) => { const w = winnerOf(x); if (w >= 0 && w !== null) q[w]++; return q; }, [0, 0]);
export const round = d => { const i = d.r.findIndex(x => winnerOf(x) === null); return i < 0 ? null : i; };
export function settle(d) { // level after everything? One more sport, the same one on both headsets
  if (round(d) !== null) return d; const [a, b] = points(d); if (a !== b || d.order.length >= count(d) + 2) return d; const last = d.order.at(-1), all = d.order.slice(0, count(d)), rest = all.filter(s => s !== last); d.order.push(rest.length ? rest[(hash(d.id) + d.order.length) % rest.length] : last); d.r.push([null, null]); return d; }
export const champion = d => { if (round(d) !== null) return null; const [a, b] = points(d); return a > b ? 0 : b > a ? 1 : -1; };
export const upNext = (d, mine) => { const i = round(d); if (i === null) return null; if (mine !== undefined) return d.r[i][mine] === null ? mine : null; const s = i % 2; return d.r[i][s] === null ? s : 1 - s; }; // on one headset you take it in turns to go first
export function merge(d, m, mine) { // what the other headset says. The host decides who and what; each side owns its own scores
  if (!m || typeof m !== 'object' || !Array.isArray(m.r) || !Array.isArray(m.order) || !m.order.length || m.order.length > 12 || !m.order.every(s => EVENTS[s]) || m.r.length !== m.order.length) return d; const r = m.r.map(x => [num(x?.[0]), num(x?.[1])]), him = 1 - mine;
  if (mine === 1 && d.id !== m.id) { delete d.told; d.id = String(m.id).slice(0, 12); d.order = m.order.slice(); d.n = Math.max(1, Math.min(m.order.length, num(m.n) || 4)); d.r = r; } else if (d.id !== m.id) return d; while (d.order.length < m.order.length) { d.order.push(m.order[d.order.length]); d.r.push([null, null]); }
  r.forEach((x, i) => { if (!d.r[i]) return; if (x[him] !== null) d.r[i][him] = x[him]; if (d.r[i][mine] === null && x[mine] !== null) d.r[i][mine] = x[mine]; }); const q = m.p?.[him]; if (q && clean(q.n)) { const n = clean(q.n); d.p[him] = { n: mine === 0 && n === d.p[0]?.n ? n + ' 2' : n, u: null, lv: HELP[q.lv] ? q.lv : 'club' }; } if (mine === 1 && d.p[1] && clean(m.p?.[1]?.n)) d.p[1].n = clean(m.p[1].n); return d; // two people with one name: the host says who is who
}

// ---------- one of these on each page ----------
// o: { sport, me(): who is using this headset, swap(id), play(level, seed), draw(): draw the menu again, open(): show our page, home(): leave it, save(), hand(side): set or read which way they play }
export function showdown(o) {
  let d = read(KEY), view = '', typed = '', link = null, up = false, going = false, gone = false, his = null, note = '', timer = 0, beat = 0, heard = 0, sure = false; if (!d?.on || !Array.isArray(d.r) || !Array.isArray(d.order)) d = null;
  const keep = () => write(KEY, d), mine = () => d?.net ? (d.net.host ? 0 : 1) : undefined, sd = {}, name = i => d.p[i]?.n || 'Them', local = new URLSearchParams(location.search).has('local');
  const setup = read(KEY + 'Setup') || {}; const people = () => Users.users(), title = u => u.name; const seat = i => { const U = people(), now = U.find(u => u.on) || U[0]; if (i === 0) return U.find(u => u.id === setup.a) || now; const a = seat(0), left = U.filter(u => u.id !== a.id); return left.find(u => u.id === setup.b) || (setup.b === null ? null : left[0]) || null; };
  const cycle = i => { const U = people(), L = i ? [...U.filter(u => u.id !== seat(0).id), null] : U, at = L.findIndex(u => (u?.id ?? null) === (seat(i)?.id ?? null)), n = L[(at + 1) % L.length]; if (i) setup.b = n ? n.id : null; else { setup.a = n.id; if (setup.b === n.id) delete setup.b; } write(KEY + 'Setup', setup); };
  const lv = i => HELP[setup['l' + i]] ? setup['l' + i] : 'club', nextLv = i => { const k = Object.keys(HELP); setup['l' + i] = k[(k.indexOf(lv(i)) + 1) % 3]; write(KEY + 'Setup', setup); };
  const picked = () => SPORTS.filter(s => !(setup.off || []).includes(s)), pick = s => { const L = new Set(setup.off || []); if (L.has(s)) L.delete(s); else if (picked().length > 1) L.add(s); setup.off = [...L]; write(KEY + 'Setup', setup); };
  const send = m => { if (up) link?.send(m); }, share = () => send({ k: 'st', id: d.id, order: d.order, n: count(d), r: d.r, p: d.p.map(q => q && { n: q.n, lv: q.lv }) });

  // Two headsets: whoever made the code waits for the other. The link drops every time somebody changes sport, so it is always being made again.
  function dial() {
    clearTimeout(timer); quit(); if (!d?.net) return; const again = ms => { up = false; clearTimeout(timer); timer = setTimeout(() => { if (d?.net) dial(); }, ms); }; heard = Date.now();
    link = openLink(d.net.host, 'sd' + d.net.code, { wait() {}, closed() { link = null; again(1500); o.draw(); }, open() { up = true; heard = Date.now(); clearTimeout(timer); if (!d.net.host) send({ k: 'hi', n: d.p[1].n, lv: d.p[1].lv }); if (d.p[1] && d.r) share(); o.draw(); }, message(m) { heard = Date.now(); if (m.k === 'bye') { link?.close(); link = null; again(d.net.host ? 200 : 1800); o.draw(); return; } if (m.k === 'end') { gone = true; note = champion(d) === null ? `${name(1 - mine())} has ended it.` : note; o.draw(); return; } if (m.k === 'live') { const v = num(m.v); if (v !== null && m.i === round(d)) { his = v; if (view === '') o.draw(); } return; }
      if (m.k === 'hi' && d.net.host) { const n = clean(m.n) || 'Player 2'; d.p[1] = { n: n === d.p[0].n ? n + ' 2' : n, u: null, lv: HELP[m.lv] ? m.lv : 'club' }; keep(); share(); o.draw(); return; } if (m.k === 'st') { if (d.net.host && !d.p[1]) return; const was = JSON.stringify(d), at = round(d); merge(d, m, mine()); settle(d); if (round(d) !== at) note = ''; if (JSON.stringify(d) !== was) { his = null; keep(); crown(); share(); o.draw(); } } } }, true); if (local) timer = setTimeout(() => { if (!up) dial(); }, 1500);
  }
  const tidyHand = () => { const b = d?.back; if (b && b.s === o.sport) { o.hand?.(b.h); delete d.back; keep(); } }; // a guest played with their own hand: put it back how it was
  const quit = () => { up = false; quietly(() => link?.close()); link = null; }, quietly = f => { try { f(); } catch { /* already gone */ } };
  setInterval(() => { if (!d?.net || !up) return; if (++beat % 2) send({ k: 'ping' }); if (Date.now() - heard > 14000) dial(); }, 2500);
  addEventListener('pagehide', () => { send({ k: 'bye' }); });
  function crown() { const w = d && champion(d); if (w === null || w === undefined || w < 0 || d.told) return; d.told = true; keep(); const W = read(WINS) || {}; W[name(w)] = (W[name(w)] || 0) + 1; write(WINS, W); }

  const go = s => { going = true; keep(); o.save?.(); send({ k: 'bye' }); travel(`../${s}/${location.search}#showdown`, d?.net ? 250 : 0); };
  const begin = p => { d = fresh(o.sport, p, { sports: picked() }); gone = false; keep(); note = ''; view = ''; }, end = () => { const u = d?.net ? null : d?.p[0].u; if (d?.net) { send({ k: 'end' }); const l = link; link = null; up = false; clearTimeout(timer); setTimeout(() => quietly(() => l?.close()), 300); } tidyHand(); d = null; keep(); if (location.hash === '#showdown') history.replaceState(null, '', location.pathname + location.search); view = ''; note = ''; if (u !== null && u !== undefined && u !== people().find(q => q.on)?.id) o.swap(u); };
  function play() { const i = round(d), t = upNext(d, mine()); if (t === null) return; const q = d.p[t]; if (!d.net && q.u !== null && q.u !== people().find(u => u.on)?.id) o.swap(q.u); else if (!d.net && q.u === null && o.hand) { d.back = { s: o.sport, h: o.hand() }; keep(); o.hand(q.h || 'right'); } note = ''; his = null; sd.playing = { i, t }; o.play(q.lv, hash(d.id + i)); }
  Object.defineProperties(sd, { on: { get: () => !!d }, here: { get: () => !!d && (location.hash === '#showdown' || !!d.net && !d.p[1]) }, state: { get: () => d }, up: { get: () => up } });
  sd.name = () => sd.playing && d ? name(sd.playing.t) : ''; sd.label = () => d ? 'Carry on Showdown' : 'Showdown'; sd.sub = () => d ? (d.p[1] ? `${name(0)} ${points(d)[0]}, ${name(1)} ${points(d)[1]}` : `Waiting. Code ${d.net?.code}`) : 'Pick your sports, 1 v 1';
  sd.hello = () => !sd.here ? '' : d.p[1] ? `Showdown: ${sd.sub()}.` : ''; // for the first page
  sd.live = v => { if (d?.net && sd.playing) send({ k: 'live', i: sd.playing.i, v }); };
  sd.stop = () => { sd.playing = null; tidyHand(); }; // they left before the end
  sd.done = v => { // the go is over
    const q = sd.playing; sd.playing = null; tidyHand(); if (!d || !q || !d.r[q.i]) return false; d.r[q.i][q.t] = num(v) ?? 0; const E = EVENTS[d.order[q.i]], w = winnerOf(d.r[q.i]); note = `${name(q.t)}: ${many(d.r[q.i][q.t], E.unit)}.`; if (w !== null) note = story(); else if (!d.net) note += ` Pass the headset to ${name(1 - q.t)}.`; settle(d); keep(); crown(); share(); return true; };
  // What happened in the last sport that is finished.
  const story = () => { const i = d.r.findLastIndex(x => winnerOf(x) !== null); if (i < 0) return ''; const [a, b] = d.r[i], w = winnerOf(d.r[i]), n = EVENTS[d.order[i]].name.toLowerCase(); return w < 0 ? `The ${n} is a draw, ${a} each.` : `${name(w)} wins the ${n}, ${Math.max(a, b)} to ${Math.min(a, b)}.`; };

  // ---------- pages. ui: { W, H, g, btn(label, x, y, w, h, fn, { main, on, size, sub }), text(s, x, y, size, colour, align, width, weight), title(s) } ----------
  const M = 44, INK = '#e8edf6', DIM = '#b9c4d6', GOLD = '#ffd35c';
  function hub(ui) {
    const { W, H } = ui, w = (W - M * 2 - 16) / 2, b = H - 128, D = H > 1000 ? 60 : 0; ui.title('Showdown'); ui.text('One go each at every sport. Tap a sport below to leave it out.', M, 142 + D, 32, INK, 'left', W - 2 * M); ui.text('Win a sport, get a point. Most points wins. If it is level, one more sport decides it.', M, 188 + D, 28, DIM, 'left', W - 2 * M);
    [0, 1].forEach(i => { const x = M + i * (w + 16), u = seat(i); ui.text(i ? 'Player 2' : 'Player 1', x, 252 + D, 30, GOLD, 'left', w, 800); ui.btn(u ? title(u) : 'Guest', x, 280 + D, w, 116, () => cycle(i), { sub: 'Tap to change', size: 42 }); ui.btn(HELP[lv(i)], x, 410 + D, w, 104, () => nextLv(i), { sub: 'How hard it is', size: 36 }); });
    const cols = W < 1200 ? Math.ceil(SPORTS.length / 2) : SPORTS.length, rows = Math.ceil(SPORTS.length / cols), cw = (w * 2 + 16 - (cols - 1) * 12) / cols, y1 = 536 + D, IN = picked(); SPORTS.forEach((s, i) => ui.btn(EVENTS[s].name, M + (i % cols) * (cw + 12), y1 + (i / cols | 0) * 94, cw, 82, () => pick(s), { on: IN.includes(s), size: 30 }));
    const y = y1 + rows * 94 + 10, h = Math.min(170, b - y - 16); ui.btn('Start, one headset', M, y, w, h, () => { const a = seat(0), c = seat(1), n = clean(a.name) || 'Player 1'; let m = c ? clean(c.name) || 'Player 2' : 'Guest'; if (m === n) m += ' 2'; begin([{ n, u: a.id, lv: lv(0) }, { n: m, u: c ? c.id : null, lv: lv(1) }]); }, { main: true, size: 42, sub: 'Take turns and pass it over' });
    ui.btn('Two headsets', M + w + 16, y, w, h, () => { view = 'net'; note = ''; }, { size: 42, sub: 'One each, joined by a code' }); ui.btn('Back', M, b, 300, 92, o.home); const T = Object.entries(read(WINS) || {}).sort((p, q) => q[1] - p[1]).slice(0, 3); if (T.length) ui.text(`Showdowns won:  ${T.map(([n, k]) => `${n} ${k}`).join(',  ')}`, M + 330, b + 46, 30, DIM, 'left', W - M * 2 - 330);
  }
  function net(ui) {
    const { W, H } = ui, b = H - 128, w = (W - M * 2 - 16) / 2, D = H > 1000 ? 60 : 0, me = () => ({ n: clean(o.me()) || 'Player', u: null, lv: lv(0) }); ui.title('Two headsets'); ui.text('One of you makes a code. The other types it in. It is fine to be on different sports.', M, 142 + D, 30, INK, 'left', W - 2 * M);
    ui.btn(HELP[lv(0)], M, 180 + D, w, 104, () => nextLv(0), { sub: 'How hard it is for you', size: 36 }); ui.btn('Make a code', M + w + 16, 180 + D, w, 104, () => { const code = newCode(); d = fresh(o.sport, [me(), null], { sports: picked(), net: { host: true, code } }); keep(); view = ''; dial(); }, { main: true, size: 42 });
    ui.text(typed ? typed.split('').join(' ') : 'Or type their code', W / 2, 340 + D * 1.5, typed ? 64 : 38, typed ? '#fff' : DIM, 'center', W - 2 * M, 800); const kw = (W - M * 2 - 4 * 14) / 5, kh = Math.min(150, (b - 390 - D * 2 - 28) / 2); '1234567890'.split('').forEach((c, i) => ui.btn(c, M + (i % 5) * (kw + 14), 390 + D * 2 + (i > 4 ? kh + 14 : 0), kw, kh, () => { if (typed.length < 5) typed += c; }, { size: 60 }));
    ui.btn('Back', M, b, 260, 92, () => { view = 'hub'; typed = ''; }); ui.btn('Delete', M + 274, b, 220, 92, () => { typed = typed.slice(0, -1); }); if (typed.length === 5) ui.btn('Join', M + 508, b, W - 2 * M - 508, 92, () => { d = { id: '', on: true, order: [o.sport], r: [[null, null]], p: [null, me()], net: { host: false, code: typed } }; typed = ''; keep(); view = ''; dial(); }, { main: true, size: 46 });
  }
  function lobby(ui) { const { W, H } = ui; ui.title('Showdown'); if (d.net.host) { ui.text('Your code', W / 2, 220, 40, INK, 'center'); ui.text(d.net.code.split('').join(' '), W / 2, 340, 150, GOLD, 'center', W - 2 * M, 900); ui.text('On the other headset, open any of the sports,', W / 2, 480, 36, INK, 'center', W - 2 * M); ui.text('then Showdown, then Two headsets, and type it in.', W / 2, 528, 36, INK, 'center', W - 2 * M); } else { ui.text(`Looking for ${d.net.code.split('').join(' ')}`, W / 2, 330, 64, GOLD, 'center', W - 2 * M, 900); ui.text('Check that the code is right and that they are still waiting.', W / 2, 440, 34, INK, 'center', W - 2 * M); } ui.btn('Cancel', M, H - 128, 360, 92, () => { end(); view = 'hub'; }); }
  function board(ui) {
    const { W, H, g } = ui, i = round(d), P = points(d), w = champion(d), me = mine(), t = upNext(d, me), b = H - 152, over = i === null; ui.title(over ? (w < 0 ? 'It is a draw!' : `${name(w)} wins the Showdown!`) : 'Showdown');
    const X = [W * 0.6, W * 0.85], y0 = H > 1000 ? 196 : 150, n = d.order.length, rh = Math.min(H > 1000 ? 118 : 92, (b - 130 - y0 - 62 - 66) / n); [0, 1].forEach(k => { ui.text(name(k), X[k], y0 - 4, 38, k === me ? GOLD : '#fff', 'center', W * 0.23, 800); ui.text(HELP[d.p[k].lv], X[k], y0 + 34, 22, DIM, 'center', W * 0.23); });
    d.order.forEach((s, k) => { const y = y0 + 62 + k * rh, on = k === i, q = winnerOf(d.r[k]); g.fillStyle = on ? 'rgba(255,255,255,.17)' : 'rgba(255,255,255,.06)'; g.beginPath(); g.roundRect(M, y, W - 2 * M, rh - 8, 12); g.fill(); ui.text(k >= count(d) ? `Decider: ${EVENTS[s].name}` : EVENTS[s].name, M + 24, y + rh / 2 - 3, Math.min(38, rh * 0.62), on ? GOLD : '#fff', 'left', W * 0.42, 800); [0, 1].forEach(p => { const v = d.r[k][p], live = on && d.net && p !== me && v === null && his !== null; if (q === p) { g.fillStyle = '#2f9e5b'; g.beginPath(); g.roundRect(X[p] - 62, y + 5, 124, rh - 18, 12); g.fill(); } ui.text(v !== null ? String(v) : live ? `${his}…` : on ? '–' : '', X[p], y + rh / 2 - 2, Math.min(50, rh * 0.62), live ? DIM : '#fff', 'center', 130, 900); }); });
    const yT = y0 + 62 + n * rh + 32; ui.text('Sports won', M + 24, yT, 38, GOLD, 'left', W * 0.4, 800); [0, 1].forEach(k => ui.text(String(P[k]), X[k], yT, 62, GOLD, 'center', 130, 900)); const s = i === null ? '' : d.order[i], E = EVENTS[s], here = s === o.sport;
    const line = over ? story() : note || (i ? story() : ''), low = over ? '' : gone ? '' : t === null ? (up ? `Waiting for ${name(1 - me)} to finish.` : `Waiting for ${name(1 - me)} to come back.`) : `Next: ${E.name}. ${E.what}`; ui.text(line, M, b - 78, 32, '#fff', 'left', W - 2 * M, 800); ui.text(low, M, b - 34, 28, DIM, 'left', W - 2 * M);
    const x2 = M + 300 + 16, ww = W - M - x2; ui.btn(sure ? 'Sure? Tap again' : over ? 'Finish' : 'End it', M, b, 300, 112, () => { if (!over && !sure) { sure = true; setTimeout(() => { if (sure) { sure = false; o.draw(); } }, 3500); return; } sure = false; end(); o.home(); }, { size: 34 });
    if (t !== null && !gone && here && !d.net && d.p[t].u === null && o.hand) ui.btn(d.p[t].h === 'left' ? 'Left-handed' : 'Right-handed', W - M - 330, b - 116, 330, 84, () => { d.p[t].h = d.p[t].h === 'left' ? 'right' : 'left'; keep(); }, { size: 32 });
    if (over) { if (!d.net || d.net.host) ui.btn('Play it again', x2, b, ww, 112, () => { const { p, net: N } = d; d = fresh(o.sport, p, { sports: d.order.slice(0, count(d)), ...(N ? { net: N } : {}) }); note = ''; keep(); share(); }, { main: true, size: 48 }); else ui.text(`${name(0)} can start another one.`, x2 + 20, b + 56, 34, INK, 'left', ww - 20); }
    else if (t !== null && !gone) { if (here) ui.btn(d.net ? 'Start' : `${name(t)}, you're up`, x2, b, ww, 112, play, { main: true, size: 50 }); else ui.btn(going ? `Going to ${E.name.toLowerCase()}…` : `Go to the ${E.name.toLowerCase()}`, x2, b, ww, 112, () => { if (!going) go(s); }, { main: true, size: 50 }); }
    else ui.text(his !== null ? `${name(1 - me)} has ${his} so far.` : gone ? 'You can end it here.' : up ? 'Joined up.' : 'Not joined right now. It keeps trying.', x2 + 20, b + 56, 34, INK, 'left', ww - 20);
  }
  sd.draw = ui => { if (!d) (view === 'net' ? net : hub)(ui); else if (!d.p[0] || !d.p[1] || !d.id) lobby(ui); else board(ui); }; sd.show = () => { if (!d) view = 'hub'; o.open(); };
  if (d?.net) dial(); return sd;
}
