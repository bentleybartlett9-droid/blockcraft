// Table tennis: the twelve star challenges. See ../sports/quests.js.
const P = ['point', 'points'], B = ['ball back', 'balls back'];
export const QUESTS = [
  { id: 'rings', name: 'On the money', sub: 'Ten balls. On the table is 1 point. On the ring is up to 5.', mode: 'targets', lv: 'club', o: { max: 10 }, unit: P, stars: [7, 14, 24] },
  { id: 'cans', name: 'Can crusher', sub: 'You have 40 seconds. Knock down all the cans you can.', mode: 'cans', lv: 'club', o: { left: 40 }, unit: ['can', 'cans'], stars: [8, 18, 30] },
  { id: 'reg', name: 'Cuppa with Reg', sub: 'First to 5 against Pop Reg. Win it by plenty.', mode: 'match', lv: 'club', o: { foe: 'reg', len: 'quick' }, unit: 'win', stars: [1, 3, 5] },
  { id: 'rally', name: 'Back and forth', sub: 'Keep a rally going with Reg for as long as you can.', mode: 'rally', lv: 'club', o: {}, unit: ['shot', 'shots'], stars: [10, 25, 50] },
  { id: 'wall', name: 'Quick hands', sub: 'Get every ball back as they speed up. Two misses and you are out.', mode: 'survival', lv: 'club', o: { lives: 2 }, unit: B, stars: [10, 22, 40] },
  { id: 'tiny', name: 'Biscuit bat', sub: 'Your bat has shrunk to the size of a biscuit. Ten balls at the ring.', mode: 'targets', lv: 'club', o: { max: 10, thin: 0.62 }, unit: P, stars: [6, 12, 20] },
  { id: 'stan', name: 'Break the blocker', sub: 'Stan Perkins just blocks everything back. First to 5.', mode: 'match', lv: 'club', o: { foe: 'stan', len: 'quick' }, unit: 'win', stars: [1, 3, 5] },
  { id: 'spin', name: 'Dizzy', sub: 'Every ball spins a different way. Two misses and you are out.', mode: 'spins', lv: 'club', o: { lives: 2 }, unit: B, stars: [8, 16, 30] },
  { id: 'hole', name: 'Dig yourself out', sub: 'Baz is 5-1 up in a game to 11. Win it anyway.', mode: 'match', lv: 'club', o: { foe: 'baz', len: 'one', from: [1, 5] }, unit: 'win', stars: [1, 3, 5] },
  { id: 'king', name: 'Shed royalty', sub: 'First to 3 points against each of them, one after another.', mode: 'king', lv: 'club', o: {}, unit: ['beaten', 'beaten'], stars: [1, 3, 5] },
  { id: 'dark', name: 'No help at all', sub: 'Get every ball back with nothing steering it for you. Three misses and you are out.', mode: 'survival', lv: 'real', o: {}, unit: B, stars: [3, 8, 16] },
  { id: 'kai', name: 'Biscuit final', sub: 'Kai Zhou, the world number one, first to 5. With a small bat.', mode: 'match', lv: 'pro', o: { foe: 'kai', len: 'quick', thin: 0.8 }, unit: 'win', stars: [1, 3, 4] },
];
