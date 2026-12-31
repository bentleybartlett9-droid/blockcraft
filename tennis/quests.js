// Tennis: the twelve star challenges. See ../sports/quests.js.
const P = ['point', 'points'], B = ['ball back', 'balls back'];
export const QUESTS = [
  { id: 'rings', name: 'Ring hunter', sub: 'Ten balls. Land them on the rings on the other side.', mode: 'targets', lv: 'club', o: { max: 10 }, unit: P, stars: [4, 10, 18] },
  { id: 'chat', name: 'Friendly rally', sub: 'Keep it going with Ollie for as long as you both can.', mode: 'rally', lv: 'club', o: {}, unit: ['shot', 'shots'], stars: [8, 18, 35] },
  { id: 'ollie', name: 'Beat Ollie', sub: 'One tie-break, first to 7. Win it by plenty.', mode: 'match', lv: 'club', o: { foe: 'ollie', len: 'tb' }, unit: 'win', stars: [1, 3, 6] },
  { id: 'wall', name: 'Human wall', sub: 'Get every ball back, and they keep getting quicker. Two misses and you are out.', mode: 'survival', lv: 'club', o: { lives: 2 }, unit: B, stars: [8, 18, 35] },
  { id: 'pop', name: 'Balloon rush', sub: 'You have 40 seconds. Pop all you can. The gold ones count for 3.', mode: 'balloons', lv: 'club', o: { left: 40 }, unit: ['popped', 'popped'], stars: [5, 12, 20] },
  { id: 'skinny', name: 'Skinny racket', sub: 'Somebody has squashed your racket. Ten balls at the rings with half of one.', mode: 'targets', lv: 'club', o: { max: 10, thin: 0.55 }, unit: P, stars: [3, 7, 14] },
  { id: 'gus', name: 'Drop shot dodger', sub: 'A tie-break with Gus Barker, who plays drop shots all day. Watch the net.', mode: 'match', lv: 'club', o: { foe: 'gus', len: 'tb' }, unit: 'win', stars: [1, 3, 5] },
  { id: 'smash', name: 'Smash and grab', sub: 'Twelve high balls. The harder you hit them down, the more you get.', mode: 'smash', lv: 'club', o: {}, unit: P, stars: [20, 45, 75] },
  { id: 'rocket', name: 'Rocket catcher', sub: 'Get serves back that are quicker every time. Two misses and you are out.', mode: 'rockets', lv: 'club', o: { lives: 2 }, unit: B, stars: [3, 7, 12] },
  { id: 'hole', name: 'Out of a hole', sub: 'You are 0-4 down to Marcus in a tie-break. Win it from there.', mode: 'match', lv: 'club', o: { foe: 'marcus', len: 'tb', from: [0, 4] }, unit: 'win', stars: [1, 2, 3] },
  { id: 'aces', name: 'Big server', sub: 'Ten serves at the rings. The fast ones are worth more. Not much help now.', mode: 'aces', lv: 'pro', o: {}, unit: P, stars: [8, 20, 36] },
  { id: 'king', name: 'Skinny king', sub: 'Viktor Hale, the world number one, in a tie-break. And your racket is thin.', mode: 'match', lv: 'pro', o: { foe: 'viktor', len: 'tb', thin: 0.75 }, unit: 'win', stars: [1, 2, 4] },
];
