// Ten-pin: the twelve star challenges. See ../sports/quests.js.
const N = ['pin', 'pins'];
export const QUESTS = [
  { id: 'five', name: 'Warm up', sub: 'Five frames on the house lane. No bumpers.', mode: 'quick', lv: 'normal', o: { oil: 'house' }, unit: N, stars: [45, 70, 100] },
  { id: 'spare', name: 'Tidy up', sub: 'Ten lots of pins left standing. One ball at each.', mode: 'spares', lv: 'normal', o: { oil: 'house' }, unit: ['cleared', 'cleared'], stars: [3, 6, 9] },
  { id: 'ricky', name: 'Beat Ricky', sub: 'Five frames against Ricky the rookie. Win by plenty.', mode: 'quick', lv: 'normal', o: { foe: 'easy', oil: 'house' }, unit: 'win', stars: [1, 15, 35] },
  { id: 'clock', name: 'Sixty seconds', sub: 'Knock down all the pins you can. A strike gives you 5 more seconds.', mode: 'clock', lv: 'normal', o: { oil: 'house' }, unit: N, stars: [40, 65, 95] },
  { id: 'posts', name: 'Mind the bollards', sub: 'Five frames with posts sliding about in the way.', mode: 'posts', lv: 'normal', o: { oil: 'house' }, unit: N, stars: [25, 45, 70] },
  { id: 'big', name: 'Big mob', sub: 'Twenty four pins and two balls a go. Five goes.', mode: 'big', lv: 'normal', o: { oil: 'house' }, unit: ['point', 'points'], stars: [70, 100, 135] },
  { id: 'oil', name: 'Slippery', sub: 'Oil nearly all the way down, so the ball will not turn until late.', mode: 'quick', lv: 'normal', o: { oil: 'long' }, unit: N, stars: [40, 65, 95] },
  { id: 'low', name: 'Barely touch them', sub: 'Five frames, and the fewest pins wins. But a gutter ball counts as 10.', mode: 'low', lv: 'normal', o: { oil: 'house' }, low: true, unit: N, stars: [35, 22, 13] },
  { id: 'crank', name: 'Round the bend', sub: 'Mo Banks bends it round corners. Five frames on a dry lane.', mode: 'quick', lv: 'normal', o: { foe: 'crank', oil: 'dry' }, unit: 'win', stars: [1, 10, 25] },
  { id: 'split', name: 'Nasty gaps', sub: 'Eight splits, one ball at each. The last ones are cruel.', mode: 'splits', lv: 'normal', o: { oil: 'house' }, unit: ['picked up', 'picked up'], stars: [1, 2, 4] },
  { id: 'three', name: 'Three lives', sub: 'Get a strike or a spare every frame, or lose a life. Not much help now.', mode: 'lives', lv: 'pro', o: { oil: 'house' }, unit: ['cleared', 'cleared'], stars: [2, 5, 10] },
  { id: 'boss', name: 'Lane legend', sub: 'Vic Lightfoot hardly ever misses. Five frames on the hardest oil.', mode: 'quick', lv: 'pro', o: { foe: 'ace', oil: 'sport' }, unit: 'win', stars: [1, 5, 15] },
];
