// A party: two headsets that stay together. Wherever the leader goes, the other one goes too, and when the leader
// presses "Play with your party" in a sport, both are put in the same match.
// It has its own little link, made again on every page, since changing sport throws the old one away.
import { openLink, newCode } from '../cricket/net.js';
import { pass, travel } from './edition.js';

const KEY = 'shedParty', local = () => new URLSearchParams(location.search).has('local');
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };
const write = p => { try { p ? sessionStorage.setItem(KEY, JSON.stringify(p)) : sessionStorage.removeItem(KEY); } catch { /* private window: no party */ } };

// here: the page this is. on: { changed(), play(leader, room), save(), name() }
export function party(here, on = {}) {
  let link = null, up = false, going = false, match = 0, timer = 0, made = 0, beat = 0, heardAt = 0;
  const changed = () => on.changed?.();
  const clean = n => typeof n === 'string' ? n.replace(/[^\p{L}\p{N} '’-]/gu, '').trim().slice(0, 16) : '', myName = () => { const n = clean(on.name?.()); return n === 'You' || /^Player \d$/.test(n) ? '' : n; };
  const meet = m => { const n = clean(m.n), p = read(); if (p && n && n !== p.friend) { write({ ...p, friend: n }); changed(); } };
  const drop = () => { clearTimeout(timer); clearInterval(beat); const l = link; link = null; up = false; made++; try { l?.close(); } catch { /* already gone */ } };
  const tell = () => { if (up && read()?.lead) link.send({ k: 'at', s: here, m: match, n: myName() }); };
  function connect() {
    drop(); const p = read(); if (!p || going) return; const mine = made, now = () => mine === made && !going;
    const again = ms => { clearTimeout(timer); timer = setTimeout(() => { if (now() && !up) connect(); }, ms); };
    link = openLink(p.lead, `party-${p.code}`, {
      open: () => { if (!now()) return; up = true; clearTimeout(timer); heardAt = Date.now(); tell(); changed();
        // Check in every second and a half. A headset that has changed page says nothing more, so silence means: link up again.
        beat = setInterval(() => { if (!now()) return; if (Date.now() - heardAt > 12000) { connect(); changed(); return; } if (read()?.lead) tell(); else link.send({ k: 'here', n: myName() }); }, 1500); },
      message: m => { if (!now()) return; heardAt = Date.now(); meet(m); if (!read()?.lead) heard(m); },
      closed: () => { if (!now()) return; up = false; changed(); again(local() ? 0 : 3000); },
      wait: () => {},
    }, true);
    if (!p.lead) again(local() ? 6000 : 20000);
  }
  function heard(m) {
    const p = read(); if (!p || m.k === 'bye') { write(null); drop(); changed(); return; }
    if (m.k !== 'at' || !/^(hub|cricket|bowling|tennis|baseball|tabletennis|darts|bowls)$/.test(m.s)) return;
    if (m.s !== here) { going = true; drop(); on.save?.(); pass(); travel(`../${m.s}/${location.search}`, 250); return; }
    if (Number.isSafeInteger(m.m) && m.m > 0 && m.m !== p.played) { write({ ...p, played: m.m }); on.play?.(false, `p${p.code}-${m.m}`); }
  }
  addEventListener('pagehide', () => drop()); // say goodbye on the way out, so the other one links up again at once
  connect();
  return {
    state: read, up: () => up,
    // Who is in it, in words. '' when there is no party.
    who: () => { const p = read(); if (!p) return ''; const f = up ? p.friend || 'your friend' : p.lead ? 'nobody yet' : 'waiting for the leader'; return p.lead ? `You (leader) + ${f}` : up ? `${f} (leader) + you` : `You, ${f}`; },
    start: () => { write({ code: newCode(), lead: true }); connect(); changed(); },
    join: code => { write({ code, lead: false }); connect(); changed(); },
    leave: () => { if (up && read()?.lead) link.send({ k: 'bye' }); write(null); setTimeout(drop, 200); up = false; changed(); },
    play: () => { const p = read(); if (!p?.lead || !up) return; match = Date.now(); on.play?.(true, `p${p.code}-${match}`); tell(); },
  };
}
