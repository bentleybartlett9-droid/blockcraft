// One small mistake must never stop the whole game. The headset asks for the next picture only after this one is finished, so an error
// half way through would leave the picture frozen for good. Each part of a frame goes through here: if it fails it is noted, and the rest carries on.
const told = new Set(); export const slips = [];
export function steady(f, ...a) { try { return f(...a); } catch (e) { const k = String(e?.stack || e).slice(0, 300); if (!told.has(k) && told.size < 40) { told.add(k); slips.push(k); console.error('Carried on after:', e); } } }
