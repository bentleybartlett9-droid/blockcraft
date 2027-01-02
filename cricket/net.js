// A direct link between two headsets. PeerJS's public server only introduces them; it sees the room code, not the game.
const LIB = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', ID = 'middle-stump-vr-';
let loading; const lib = () => loading ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = () => { loading = null; no(Error('No internet connection.')); }; document.head.append(s); });
const five = (a, b) => String(Math.floor(a + Math.random() * (b - a)));
export const newCode = () => five(10000, 90000), newTourCode = () => five(90000, 100000), isTourCode = c => /^9\d{4}$/.test(c); // rooms and tournaments never share a code
const quiet = f => { try { f(); } catch { /* already gone */ } }, isObj = d => d && typeof d === 'object' && !Array.isArray(d);
const FULL = 8; // the most headsets in one tournament

// on: { open(host), message(obj), closed(why), wait() }. why is 'left' when they had been connected. Returns { send(obj), close() }.
// patient: keep trying until the other one is there. Used when two people both know they are meeting.
export function openLink(host, code, on, patient) {
  if (new URLSearchParams(location.search).has('local')) return tabLink(host, code, on); // two tabs on one computer, for testing
  return dial(on, me => {
    const start = () => {
      const peer = me.fresh(host ? ID + code : undefined); if (host) { peer.on('open', () => on.wait?.()); peer.on('connection', c => me.use(c)); }
      const call = () => { const c = peer.connect(ID + code, { reliable: true }); me.use(c); me.later(() => { if (patient) { quiet(() => c.close()); call(); } else me.end('Could not reach them. Try again.'); }, 14000); };
      peer.on('open', () => { if (!host) call(); });
      peer.on('error', e => { if (me.up) return; if (patient) { me.later(e.type === 'peer-unavailable' ? call : start, 2500); return; } me.end({ 'peer-unavailable': 'Nobody has that code open.', 'unavailable-id': 'That code is taken. Try again.', network: 'No internet connection.' }[e.type] || 'Could not connect.'); });
    }; start();
  });
}
// Anyone else who is looking right now. There are a few places to wait in: try each, and if it is empty wait there yourself. Nothing is kept anywhere.
// Strangers are only matched with people in the same part of the world, worked out from the device's time zone. Nothing finer than this is used.
const region = () => { let z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/')[0]; } catch { /* no time zone: the last group */ } return { Australia: 'oce', Pacific: 'oce', Antarctica: 'oce', America: 'ame', US: 'ame', Canada: 'ame', Europe: 'eur', Africa: 'eur', Atlantic: 'eur', Asia: 'asi', Indian: 'asi' }[z] || 'any'; };
// wide: both people have said yes to a match from further away, so they wait for each other in one place for the whole world.
export function findMatch(kind, on, wide) {
  const N = 4, at = i => `${ID}find2-${wide ? 'all' : region()}-${kind}-${i}`; let place = 0;
  return dial(on, me => {
    const look = () => {
      const peer = me.fresh(); let c; const next = () => { place = (place + 1) % N; ask(); }, ask = () => { quiet(() => c?.close()); c = peer.connect(at(place), { reliable: true }); me.use(c, false); me.later(next, 7000); };
      peer.on('open', ask); peer.on('error', e => { if (!me.up) me.later(e.type === 'peer-unavailable' ? wait : look, e.type === 'peer-unavailable' ? 0 : 3000); });
    }, wait = () => {
      const peer = me.fresh(at(place)); peer.on('connection', c => me.use(c, true)); peer.on('open', () => { on.wait?.(); if (place) me.later(() => { place = 0; look(); }, 15000); }); // an earlier place may have been taken by someone since
      peer.on('error', () => { if (!me.up) me.later(look, 400 + Math.random() * 1400); });
    }; look();
  }, true);
}
// Movement ('p') is sent many times a second and only the newest matters, so it gets its own channel that never resends or queues:
// on the ordinary one, a single lost packet held up everything behind it. A game from before this has no such channel, so movement
// goes both ways until something has been heard on the new one. n numbers them, so a late one never winds the other player back.
export function movement(conn, take) {
  let ch = null, heard = false, sent = 0, got = 0;
  try { ch = conn.peerConnection.createDataChannel('move', { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 }); } catch { /* the ordinary channel does it all */ }
  const pass = m => { if (m.k === 'p' && m.n !== undefined) { if (m.n <= got) return; got = m.n; } take(m); };
  if (ch) ch.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } heard = true; if (isObj(m) && m.k === 'p') pass(m); };
  return { pass, send: m => { if (m.k !== 'p') { conn.send(m); return; } const q = { ...m, n: ++sent }; if (ch?.readyState === 'open') try { ch.send(JSON.stringify(q)); if (heard) return; } catch { heard = false; } conn.send(q); } };
}
function dial(on, begin, leave) {
  let peer, conn, moves, dead = false, timer = 0; const drop = () => { clearTimeout(timer); if (peer) quiet(() => peer.destroy()); }, me = {
    get up() { return dead || !!conn; },
    later(f, ms) { clearTimeout(timer); timer = setTimeout(() => { if (!me.up) f(); }, ms); },
    end(why) { if (dead) return; dead = true; drop(); on.closed(why); },
    fresh(id) { drop(); const p = peer = id ? new Peer(id) : new Peer(); p.on('disconnected', () => { if (!me.up && p === peer && !p.destroyed) setTimeout(() => { if (!me.up && p === peer) quiet(() => p.reconnect()); }, 2000); }); return p; }, // a headset that dozes off loses the server: go back to waiting when it wakes
    use(c, host) {
      c.on('open', () => { if (dead || (conn && conn !== c)) { quiet(() => c.close()); return; } conn = c; moves = movement(c, m => { if (!dead) on.message(m); }); clearTimeout(timer); if (leave) setTimeout(() => quiet(() => peer.disconnect()), 3000); on.open(host); }); // matched: give up the waiting place for the next pair
      c.on('data', d => { if (!dead && c === conn && isObj(d)) moves.pass(d); }); c.on('close', () => { if (c === conn) me.end('left'); }); c.on('error', () => { if (c === conn) me.end('left'); });
    },
  };
  lib().then(() => { if (!dead) begin(me); }).catch(e => me.end(e.message));
  return { send: m => { if (!dead && conn?.open) moves.send(m); }, close: () => { dead = true; drop(); } };
}
// The headset that made a tournament: everybody in it stays joined to this one. on: { open(), message(who, obj), gone(who) }. Returns { send(who or null for all, obj), close() }.
export function openHub(code, on) {
  let peer, dead = false, timer = 0; const conns = new Map(), again = ms => { if (dead) return; clearTimeout(timer); timer = setTimeout(start, ms); };
  function start() {
    if (dead) return; quiet(() => peer?.destroy()); conns.forEach((c, k) => on.gone(k)); conns.clear(); const p = peer = new Peer(ID + code); p.on('open', () => { if (p === peer) on.open(); });
    p.on('connection', c => { c.on('open', () => { if (dead || conns.size >= FULL) { quiet(() => c.close()); return; } conns.set(c.peer, c); }); c.on('data', d => { if (!dead && conns.get(c.peer) === c && isObj(d)) on.message(c.peer, d); }); const off = () => { if (conns.get(c.peer) === c) { conns.delete(c.peer); on.gone(c.peer); } }; c.on('close', off); c.on('error', off); });
    p.on('disconnected', () => { if (!dead && p === peer && !p.destroyed) setTimeout(() => { if (!dead && p === peer) quiet(() => p.reconnect()); }, 2000); }); p.on('error', e => { if (p === peer && /unavailable-id|network|server|socket/.test(e.type) && (p.destroyed || !p.open)) again(4000); });
  }
  lib().then(start).catch(() => { if (!dead) timer = setTimeout(() => lib().then(start).catch(() => {}), 5000); });
  return { send: (who, m) => { for (const [k, c] of conns) if ((who === null || who === k) && c.open) quiet(() => c.send(m)); }, close: () => { dead = true; clearTimeout(timer); quiet(() => peer?.destroy()); } };
}
function tabLink(host, code, on) {
  const ch = new BroadcastChannel(ID + code), me = Math.random(); let up = false, them = null, shut = false; const post = d => { if (!shut) ch.postMessage({ ...d, from: me, to: them }); };
  ch.onmessage = ({ data: d }) => { if (d.sys === 'hi') { if (host && !up) { up = true; them = d.from; post({ sys: 'ok' }); on.open(); } } else if (d.sys === 'ok') { if (!host && !up && d.to === me) { up = true; them = d.from; on.open(); } } else if (!up || d.from !== them) return; else if (d.sys === 'bye') { shut = true; ch.close(); on.closed('left'); } else on.message(d); };
  if (!host) post({ sys: 'hi' }); else setTimeout(() => { if (!up) on.wait?.(); }, 50); return { send: post, close: () => quiet(() => { post({ sys: 'bye' }); shut = true; ch.close(); }) };
}
