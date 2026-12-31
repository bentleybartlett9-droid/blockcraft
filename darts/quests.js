// Darts: the twelve star challenges. See ../sports/quests.js.
const P = ['point', 'points'], D = ['dart', 'darts'];
export const QUESTS = [
  { id: 'nine', name: 'Nine darts', sub: 'Three goes at the board. Score as many as you can.', mode: 'high', lv: 'club', o: { rounds: 3 }, unit: P, stars: [90, 160, 260] },
  { id: 'pop', name: 'Pop pop pop', sub: 'You have 30 seconds. The gold balloons are worth five.', mode: 'pop', lv: 'club', o: { secs: 30 }, unit: P, stars: [10, 20, 34] },
  { id: 'reg', name: 'Beat Pop Reg', sub: 'One quick leg of 101. Win with as much left on Reg’s score as you can.', mode: 'x501', lv: 'club', o: { foe: 'reg', len: 'a' }, unit: 'win', stars: [1, 25, 55] },
  { id: 'clock', name: 'Beat the clock', sub: 'Hit 1 to 20 in order, then the bull. Doubles and trebles skip ahead. Fewer darts is better.', mode: 'clock', lv: 'club', o: {}, low: true, unit: D, stars: [90, 60, 38] },
  { id: 'shrink', name: 'Shrinking board', sub: 'The board gets smaller after every go. Fifteen darts, most points.', mode: 'high', lv: 'club', o: { shrink: 0.86 }, unit: P, stars: [100, 200, 320] },
  { id: 'dazza', name: 'Never the same twice', sub: 'Dazza Pike is brilliant or awful. One leg of 301.', mode: 'x501', lv: 'club', o: { foe: 'dazza', len: 'b' }, unit: 'win', stars: [1, 60, 140] },
  { id: 'shang', name: 'Shanghai surprise', sub: 'Round one only counts 1s, round two only 2s. Seven rounds. All three rings in one go is 100 more.', mode: 'shang', lv: 'club', o: {}, unit: P, stars: [25, 50, 90] },
  { id: 'outs', name: 'Finish them off', sub: 'Six scores to finish on a double, with three darts at each.', mode: 'outs', lv: 'club', o: { goes: 6 }, unit: ['finished', 'finished'], stars: [1, 2, 4] },
  { id: 'halve', name: 'Hold your nerve', sub: 'Miss the target with all three and your score is cut in half.', mode: 'halve', lv: 'club', o: {}, unit: P, stars: [40, 110, 220] },
  { id: 'plate', name: 'Saucer sized', sub: 'The board is the size of a saucer. Nine darts, most points.', mode: 'high', lv: 'club', o: { rounds: 3, tiny: 0.5 }, unit: P, stars: [45, 90, 160] },
  { id: 'steady', name: 'Steady hands', sub: 'Fifteen darts with hardly any help. Most points.', mode: 'high', lv: 'legend', o: {}, unit: P, stars: [80, 180, 300] },
  { id: 'ace', name: 'Knock off the champ', sub: 'Ace Rafferty, the world champion. One leg of 301, and you throw first.', mode: 'x501', lv: 'pro', o: { foe: 'ace', len: 'b' }, unit: 'win', stars: [1, 30, 80] },
];
