// How the players and the crowd carry on: celebrations, hands on heads, claps, a batter's trudge back to the sheds, a wave round the ground.
const pick = a => a[Math.floor(Math.random() * a.length)], hyp = Math.hypot, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// o: { fielders, keeper, bowler, striker, umpire, after(secs, fn), world, sfx, bowling(), soft() }
export function buildActing(o) {
  const { fielders, keeper, bowler, striker, after, world, sfx } = o, up = f => !f.hidden && f.root.visible, near = (p, n, max = 99) => fielders.filter(f => up(f) && hyp(f.pos.x - p.x, f.pos.z - p.z) < max).sort((a, b) => hyp(a.pos.x - p.x, a.pos.z - p.z) - hyp(b.pos.x - p.x, b.pos.z - p.z)).slice(0, n); let hold = 0, level = 0, late = 0;
  const me = {
    get holding() { return hold > 0; },
    crowd(l, secs) { hold = Math.max(hold, secs); level = Math.max(hold > 0 ? level : 0, l); world.excite.value = Math.max(world.excite.value, l); }, // they stay on their feet this long
    wave() { world.wave.value = world.time.value; },
    spot(x, z) { world.hit.value.set(Math.atan2(x, z), 1); }, // the people where it came down
    tick(dt) { if (hold > 0) { hold -= dt; world.excite.value = Math.max(world.excite.value, level); if (hold <= 0) level = 0; } const h = world.hit.value; if (h.y > 0) h.y = Math.max(0, h.y - dt * 0.28); late -= dt; },
    // The way a side gets round the one who did it. hero: the catcher, or nobody when it was all the bowler's.
    wicket(r) {
      const caught = r.how === 'c' && fielders[r.by] && fielders[r.by] !== keeper ? fielders[r.by] : null, big = Math.random() < 0.5; if (caught) { after(0.7, () => caught.act(big ? 'hoist' : 'pump', 1.6)); after(2.4, () => caught.act('fives', 1.2)); }
      for (const f of fielders) if (up(f) && f !== caught) { const j = f.index % 5, d = 0.05 + j * 0.06; if (f === keeper && r.how !== 'b') f.act('pump', 1.2, 0.1); else if (r.how === 'b' || caught) f.act(pick(['overhead', 'pump', 'plane', 'pump']), 1.3 + j * 0.15, d); else f.act('appeal', 0.9, d * 0.6); if (hyp(f.pos.x - 1, f.pos.z + 12) < 31) after(2.1 + j * 0.09, () => { if (up(f)) f.act(j % 2 ? 'fives' : 'huddle', 1.7); }); else after(1.7 + j * 0.1, () => { if (up(f)) f.act(j % 2 ? 'overhead' : 'clap', 2.2); }); }
      if (!striker.hidden) { striker.act('sulk', 9, 0.35); after(1.15, () => me.trudge()); }
    },
    trudge() { if (striker.hidden) return; striker.dive = null; striker.focus = null; striker.runTo(striker.pos.x - 9, striker.pos.z + 5, 1.35, 'idle'); me.gone = true; },
    // The next one in, walking out from where the last one went.
    next() { if (!me.gone) return; me.gone = false; striker.doing = null; const h = striker.home; striker.pos.x = h.x - 3.4; striker.pos.z = h.z + 1.3; striker.vel = 0; striker.runTo(h.x, h.z, 2.5, 'stance'); },
    four(at) { const q = near(at, 1)[0]; if (q) after(0.25, () => { q.coast = null; q.act(pick(['hips', 'head']), 2); }); if (up(bowler)) bowler.act(pick(['hips', 'hips', 'head']), 2.3, 0.4); if (up(keeper)) keeper.act('hips', 1.8, 0.7); },
    six(at, fan) { if (up(bowler)) bowler.act(pick(['head', 'head', 'hips']), 2.6, 0.2); for (const f of near(at, 2)) f.act(pick(['head', 'hips']), 2.2, 0.3 + f.index * 0.05); if (fan) me.spot(at.x, at.z); me.crowd(0.85, fan ? 2.6 : 1.8); },
    // Past the edge, or a rapped glove: the ones close in cannot believe it.
    close() { for (const f of [keeper, bowler, ...near({ x: 0, z: 6 }, 3, 14)]) if (up(f)) f.act('head', 1.35, 0.1 + f.index * 0.03); },
    dot() { if (late > 0) return; late = 7; if (up(keeper)) keeper.act('clap', 1.3, 0.55); for (const f of near({ x: 0, z: -8 }, 3, 26)) if (f !== keeper && f !== bowler && Math.random() < 0.75) f.act('clap', 1.2, 0.7 + f.index * 0.05); },
    mine(f) { if (f && up(f)) f.act('mine', 0.95, 0.25); },
    dropped(f) { if (f && up(f)) f.act('head', 1.1, 0.15); if (up(bowler)) bowler.act('head', 1.8, 0.2); },
    // Fifty or a hundred. Everybody has a clap, whichever side they are on.
    milestone(at) { me.crowd(at >= 100 ? 0.8 : 0.55, at >= 100 ? 7 : 4.5); if (at >= 100) after(3.2, me.wave); for (const f of fielders) if (up(f)) f.act('clap', 3 + f.index % 3 * 0.3, 0.3 + f.index * 0.07); if (!striker.hidden) striker.act('salute', 2.8, 0.2); },
    // Before the ball: the captain points, the bowler gives it a rub, someone near claps his hands.
    between() { const n = near({ x: 0, z: -10 }, 9, 34).filter(f => f !== bowler && f !== keeper && !f.target); if (n.length && Math.random() < 0.35) pick(n).act('point', 1.1, 0.4); if (n.length && Math.random() < 0.5) pick(n).act('clap', 1.2, 0.2); if (up(bowler) && Math.random() < 0.8) bowler.act('rub', 1.1, 0.1); },
    // A big ball coming up: slow claps that get quicker as the bowler runs in.
    build(secs) { sfx.slowclap(secs); world.excite.value = Math.max(world.excite.value, 0.2); hold = Math.max(hold, secs); level = Math.max(level, 0.2); },
    won() { me.crowd(0.95, 8); after(2.5, me.wave); for (const f of fielders) if (up(f)) f.act(o.bowling() ? pick(['overhead', 'plane', 'pump', 'fives']) : pick(['hips', 'head', 'clap']), 4, f.index * 0.06); },
    // The computer's batter: the shape of the shot, and the way his body goes to where he is hitting it.
    shot(s, D) {
      if (s.clip === 'leave') return; const v = s.v, a = v ? Math.atan2(v.x, -v.z) * 180 / Math.PI : 0, loft = v && v.y > 6 && !s.edge, spin = D.kind === 'spin';
      if (s.clip === 'pull' && spin && D.length < 6.6) striker.act('sweep', 0.85); else if (s.clip === 'drive' && loft) striker.act('loft', 1.5, 0.3); else if (s.clip === 'drive' && D.length < 6 || s.clip === 'block' && spin) striker.act('lunge', 0.75); else if (s.clip === 'pull') striker.act('rock', 0.8);
      const q = s.clip === 'drive' ? clamp(a, -40, 75) * 0.62 : s.clip === 'pull' ? clamp(a + 70, -35, 40) * 0.5 : 0, t = q * Math.PI / 180; striker.focus = { x: striker.pos.x + Math.sin(t) * 20, z: striker.pos.z - Math.cos(t) * 20 }; after(1.1, () => { if (!me.gone) striker.focus = null; });
    },
  };
  return me;
}
