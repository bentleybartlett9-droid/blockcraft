// Lawn bowls: the twelve star challenges. See ../sports/quests.js.
const P = ['point', 'points'];
export const QUESTS = [
  { id: 'rings', name: 'Bullseye', sub: 'Eight bowls. Stop them on the rings.', mode: 'target', lv: 'club', o: { dist: 'mid' }, unit: P, stars: [15, 30, 50] },
  { id: 'gate', name: 'Mind the gap', sub: 'Through the gate, then stop on the rings. The gate gets narrower.', mode: 'gates', lv: 'club', o: { dist: 'mid' }, unit: P, stars: [18, 38, 62] },
  { id: 'norm', name: 'Scones with Norm', sub: 'Three ends against Norm Plum. Win it by plenty.', mode: 'match', lv: 'club', o: { foe: 'norm', len: 'a' }, unit: 'win', stars: [1, 2, 4] },
  { id: 'smash', name: 'Wrecking ball', sub: 'Bowl hard and knock their bowls away. Six goes.', mode: 'smash', lv: 'club', o: { dist: 'mid' }, unit: ['cleared', 'cleared'], stars: [4, 8, 12] },
  { id: 'ice', name: 'Black ice', sub: 'The green is like glass. Barely push it. Eight bowls at the rings.', mode: 'target', lv: 'club', o: { dist: 'mid', secs: 21 }, unit: P, stars: [12, 26, 44] },
  { id: 'near', name: 'Closest wins', sub: 'One bowl each time. Get nearer than theirs. Two misses and you are out.', mode: 'beat', lv: 'club', o: { dist: 'mid', lives: 2 }, unit: ['beaten', 'beaten'], stars: [2, 5, 9] },
  { id: 'merv', name: 'Hit and hope', sub: 'Merv Dunn bowls far too hard, but some of them work. Three ends.', mode: 'match', lv: 'club', o: { foe: 'merv', len: 'a' }, unit: 'win', stars: [1, 2, 4] },
  { id: 'banana', name: 'Banana bowls', sub: 'These bowls curl like mad. Eight of them at the rings.', mode: 'target', lv: 'club', o: { dist: 'mid', curl: 'big' }, unit: P, stars: [12, 26, 44] },
  { id: 'mud', name: 'Stuck in the mud', sub: 'It rained all night. Give it plenty. Eight bowls at the rings.', mode: 'target', lv: 'club', o: { dist: 'short', secs: 9.2 }, unit: P, stars: [14, 28, 46] },
  { id: 'long', name: 'The long one', sub: 'All the way down the green, eight times. Not much help now.', mode: 'target', lv: 'pro', o: { dist: 'full' }, unit: P, stars: [8, 20, 36] },
  { id: 'icegate', name: 'Ice gate', sub: 'Through the gate on a green like glass.', mode: 'gates', lv: 'pro', o: { dist: 'mid', secs: 19 }, unit: P, stars: [12, 28, 48] },
  { id: 'perry', name: 'Best in the world', sub: 'Perry Kirkwood, the world champion. Three ends.', mode: 'match', lv: 'pro', o: { foe: 'perry', len: 'a' }, unit: 'win', stars: [1, 2, 3] },
];
