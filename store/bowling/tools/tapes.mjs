// Records a few real throws for the bowlers on the lanes next door. Run: node tools/tapes.mjs
import { writeFileSync } from 'fs'; import * as P from '../physics.js'; import { botThrow } from '../aim.js';
await P.init(); const lane = new P.Lane(), want = [10, 9, 8, 7, 10, 6, 9], out = [want.length];
for (const w of want) { let r; do r = P.rollOut(botThrow([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 'club'), { lane, record: true }); while (r.down !== w || r.t > 6.5 || r.gutter); const f = r.tape.filter((_, i) => i % 2 === 0); out.push(f.length, r.down); for (const q of f) for (let i = 0; i < q.length; i++) out.push(Math.max(-32767, Math.min(32767, Math.round(q[i] * (i % 7 < 3 ? 1000 : 32767))))); console.log(w, f.length, 'frames at 30 a second'); }
writeFileSync(new URL('../sounds/../tapes.bin', import.meta.url), Buffer.from(Int16Array.from(out).buffer));
