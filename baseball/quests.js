// Baseball: the twelve star challenges. See ../sports/quests.js.
const H = ['home run', 'home runs'];
export const QUESTS = [
  { id: 'derby', name: 'Over the fence', sub: 'Six outs. Anything that is not a home run is an out.', mode: 'derby', lv: 'club', o: { most: 6 }, unit: H, stars: [1, 3, 6] },
  { id: 'heat', name: 'Feel the heat', sub: 'Every pitch is faster. Hit it fair. Three outs.', mode: 'derby', lv: 'club', o: { heat: true }, unit: ['hit', 'hits'], stars: [3, 8, 14] },
  { id: 'rockets', name: 'Rocket launch', sub: 'One inning against the Riverside Rockets. Win it by plenty.', mode: 'game', lv: 'club', o: { team: 'rockets', len: 'one' }, unit: 'win', stars: [1, 2, 4] },
  { id: 'far', name: 'Out of the park', sub: 'Six outs to hit one as far as you can. Only your longest home run counts.', mode: 'derby', lv: 'club', o: { most: 6 }, by: 'far', unit: ['metre', 'metres'], stars: [105, 120, 135] },
  { id: 'crabs', name: 'All junk', sub: 'The Coral Bay Crabs throw nothing fast and nothing straight. One inning.', mode: 'game', lv: 'club', o: { team: 'crabs', len: 'one' }, unit: 'win', stars: [1, 2, 4] },
  { id: 'twig', name: 'Broomstick', sub: 'Your bat is as thin as a broom. Six outs, home runs only.', mode: 'derby', lv: 'club', o: { most: 6, thin: 0.5 }, unit: H, stars: [1, 2, 4] },
  { id: 'last', name: 'Last gasp', sub: 'You are behind in the last inning, with nearly everybody out. Win it.', mode: 'last', lv: 'club', o: { team: 'hawks' }, unit: 'win', stars: [1, 2, 3] },
  { id: 'quickheat', name: 'Full oven', sub: 'The heat, but it starts fast and there is not much help.', mode: 'derby', lv: 'pro', o: { heat: true }, unit: ['hit', 'hits'], stars: [2, 6, 11] },
  { id: 'hawks', name: 'Bring down the Hawks', sub: 'Three innings against the Harbour Hawks.', mode: 'game', lv: 'club', o: { team: 'hawks', len: 'three' }, unit: 'win', stars: [1, 3, 5] },
  { id: 'three', name: 'One chance each', sub: 'Only three outs. How many can you put over the fence?', mode: 'derby', lv: 'pro', o: { most: 3 }, unit: H, stars: [1, 2, 4] },
  { id: 'rhinos', name: 'Charging Rhinos', sub: 'The Iron Range Rhinos only throw fast. Very fast. One inning.', mode: 'game', lv: 'pro', o: { team: 'rhinos', len: 'one' }, unit: 'win', stars: [1, 2, 3] },
  { id: 'owls', name: 'Night shift', sub: 'Three innings against the Night Owls, the champions.', mode: 'game', lv: 'pro', o: { team: 'owls', len: 'three' }, unit: 'win', stars: [1, 2, 4] },
];
