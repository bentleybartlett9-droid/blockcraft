// Things you earn: new places and new gear. need: { tier: how far your career has got, titles: world titles, wins: matches won }. Any one of them is enough. Or { stars: from the challenges }, where only that counts: any wins next to it are for old copies of this file.
// Once earned it is yours for good, even if you start your career over. sets: { gear: list, place: list }, wins(): matches won so far, tiers: names of the career's leagues.
export const needOf = q => (Array.isArray(q) ? q[2] : q?.need) || null, nameOf = q => Array.isArray(q) ? q[0] : q.name;
const stars = s => Object.values(s?.quest || {}).reduce((a, n) => a + Math.min(3, Math.max(0, n)), 0); // from the challenges, see quests.js
export const met = (n, c, wins, st = 0) => !n || n.stars !== undefined ? !n || st >= n.stars : (n.tier !== undefined && !!c && (c.best || 0) >= n.tier) || (n.titles !== undefined && !!c && (c.titles || 0) >= n.titles) || (n.wins !== undefined && wins >= n.wins);
export const how = (n, tiers) => { if (n.stars !== undefined) return `Earn ${n.stars} stars in Challenges`; const L = [n.tier !== undefined && `reach the ${tiers[n.tier].toLowerCase()}`, n.titles !== undefined && (n.titles === 1 ? 'win a world title' : `win ${n.titles} world titles`), n.wins !== undefined && `win ${n.wins} matches`].filter(Boolean).join(' or '); return L[0].toUpperCase() + L.slice(1); };
export function locks(S, { sets, wins, tiers }) {
  const all = Object.entries(sets).flatMap(([k, list]) => Object.entries(list).filter(([, q]) => needOf(q)).map(([id, q]) => [`${k}:${id}`, q])), L = {
    open(kind, id) { const q = sets[kind]?.[id], n = needOf(q); return !n || !!S().earned?.includes(`${kind}:${id}`) || met(n, S().career, wins(), stars(S())); },
    how: (kind, id) => how(needOf(sets[kind][id]), tiers()), left: () => all.filter(([k]) => { const [a, b] = k.split(':'); return !L.open(a, b); }).length,
    // Call it after a match. Gives back the names of what is new, and keeps them in L.news until the next match.
    check() { const s = S(), had = s.earned || [], now = all.filter(([k, q]) => !had.includes(k) && met(needOf(q), s.career, wins(), stars(s))); if (now.length) s.earned = [...had, ...now.map(([k]) => k)]; return L.news = now.map(([, q]) => nameOf(q)); },
    news: [],
  }; return L;
}
