// A direct link between two headsets. PeerJS's public server only introduces them; it sees the room code, not the game.
const LIB = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', ID = 'middle-stump-vr-';
let loading; const lib = () => loading ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = () => { loading = null; no(Error('No internet connection.')); }; document.head.append(s); });
export const newCode = () => String(Math.floor(10000 + Math.random() * 90000));

// on: { open(), message(obj), closed(why) }. Returns { send(obj), close() }.
export function openLink(host, code, on) {
  if (new URLSearchParams(location.search).has('local')) return tabLink(host, code, on); // two tabs on one computer, for testing
  let peer, conn, dead = false; const end = why => { if (dead) return; dead = true; try { peer?.destroy(); } catch { /* already gone */ } on.closed(why); };
  const use = c => { conn = c; c.on('open', () => { if (!dead) on.open(); }); c.on('data', d => { if (!dead && d && typeof d === 'object') on.message(d); }); c.on('close', () => end('Your friend left.')); c.on('error', () => end('The connection dropped.')); };
  lib().then(() => {
    if (dead) return; peer = host ? new Peer(ID + code) : new Peer();
    peer.on('open', () => { if (!host) use(peer.connect(ID + code, { reliable: true })); });
    peer.on('connection', c => { if (!host || conn) { c.on('open', () => c.close()); return; } use(c); });
    peer.on('error', e => end({ 'peer-unavailable': 'No room with that code.', 'unavailable-id': 'That code is taken. Try again.', network: 'No internet connection.' }[e.type] || 'Could not connect.'));
  }).catch(e => end(e.message));
  return { send: m => { if (conn?.open) conn.send(m); }, close: () => { dead = true; try { peer?.destroy(); } catch { /* already gone */ } } };
}
function tabLink(host, code, on) {
  const ch = new BroadcastChannel(ID + code); let up = false;
  ch.onmessage = ({ data: d }) => { if (d.sys === 'hi') { if (host && !up) { up = true; ch.postMessage({ sys: 'ok' }); on.open(); } } else if (d.sys === 'ok') { if (!host && !up) { up = true; on.open(); } } else if (d.sys === 'bye') { ch.close(); on.closed('Your friend left.'); } else on.message(d); };
  if (!host) ch.postMessage({ sys: 'hi' }); return { send: m => ch.postMessage(m), close: () => { ch.postMessage({ sys: 'bye' }); ch.close(); } };
}
