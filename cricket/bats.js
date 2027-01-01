// The bats: what each one does, and how each one looks.
// w: blade width, len: blade length, power: how hard it hits, sweet: size of the middle, weight: how heavy it is, and so how dull or crisp it sounds.
// edge and spine: how thick the wood is at the sides and down the middle of the back, in metres.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export const BATS = {
  classic: { name: 'Classic', blurb: 'The normal bat. Balanced in every way.', w: 1, len: 1, power: 1, sweet: 1, weight: 1, edge: 0.04, spine: 0.067, wood: ['#e9cf9b', '#c79b5e'], ink: '#17307c', ink2: '#ffc93c', word: 'MIDDLE', grip: 0xe23b4a },
  big: { name: 'Barn Door', blurb: 'Extra wide and long. The easiest to hit with.', w: 1.55, len: 1.08, power: 0.97, sweet: 1.6, weight: 1.15, edge: 0.042, spine: 0.07, wood: ['#ecd3a0', '#c99c60'], ink: '#b5202f', ink2: '#ffffff', word: 'BARN DOOR', grip: 0xffc93c },
  power: { name: 'Thumper', blurb: 'Hits furthest, but has a small middle.', w: 0.98, len: 0.98, power: 1.16, sweet: 0.78, weight: 1.35, edge: 0.047, spine: 0.078, wood: ['#dfbd82', '#a87440'], ink: '#111318', ink2: '#ff6a1a', word: 'THUMPER', grip: 0x16181d },
  touch: { name: 'Feather', blurb: 'Light with a big middle. Made for placement.', w: 1.06, len: 1, power: 0.9, sweet: 1.3, weight: 0.75, edge: 0.036, spine: 0.061, wood: ['#f3e0b8', '#d9b77c'], ink: '#0d7a66', ink2: '#e8fff8', word: 'FEATHER', grip: 0xf4f4f0 },
  long: { name: 'Longbow', blurb: 'Long blade. Digs out yorkers and full balls.', w: 0.96, len: 1.16, power: 1.05, sweet: 0.95, weight: 1.05, edge: 0.04, spine: 0.067, wood: ['#e6c78e', '#bd8f55'], ink: '#4b2394', ink2: '#7ee0ff', word: 'LONGBOW', grip: 0x3aa6d8 },
  reach: { name: 'The Stretch', blurb: 'The longest bat there is, at the normal width.', w: 1, len: 1.27, power: 1.06, sweet: 1, weight: 1.12, edge: 0.041, spine: 0.069, wood: ['#eed5a2', '#c79a5c'], ink: '#0d6b72', ink2: '#ffd447', word: 'STRETCH', grip: 0x12a19a },
  nichols: { name: 'Gay Nichols', blurb: 'Loud, proud and big in the middle.', w: 1.03, len: 1, power: 1.06, sweet: 1.15, weight: 1.1, edge: 0.044, spine: 0.073, wood: ['#f1dcb0', '#d2a868'], ink: '#7b2fbe', ink2: '#ffffff', bands: ['#e5262b', '#ff8a1c', '#ffd91f', '#1fa64a', '#2459d6', '#8a2fc4'], word: 'GAY NICHOLS', grip: 0xffffff },
  tarrant: { name: 'Tarrant', blurb: 'The brother of all bats.', w: 1.05, len: 1.02, power: 1.1, sweet: 1.1, weight: 1.15, edge: 0.046, spine: 0.076, wood: ['#eed6a4', '#c99a5a'], ink: '#0b5c3a', ink2: '#ffcf33', word: 'TARRANT', grip: 0x12804f },
  saturday: { name: "Tig's Saturday Night", blurb: 'A bag of coke on a cricket bat handle.', w: 1.5, len: 0.94, power: 1.04, sweet: 1.2, weight: 1.2, edge: 0.04, grip: 0xe23b4a, bag: true, silly: true, puff: [0xffffff, 0.8] },
  scott: { name: 'Scott', blurb: 'A longneck of Coopers Pale Ale. Give it a roll first.', w: 1.16, len: 0.96, power: 1.1, sweet: 1.05, weight: 1.3, edge: 0.05, grip: 0x1f8a4c, ale: true, silly: true, glass: true },
  billy: { name: 'Billy', blurb: 'A glass bong, packed and ready.', w: 1.24, len: 0.98, power: 1.07, sweet: 1.12, weight: 1.05, edge: 0.05, grip: 0xffffff, bands: ['#d02a2a', '#f2b91f', '#1b9a48'], bong: true, silly: true, glass: true },
  hartley: { name: "Hartley's Signature", blurb: 'Gatorade bottle bong, hose and all.', w: 1.45, len: 1.02, power: 1.04, sweet: 1.2, weight: 0.95, edge: 0.05, grip: 0xf47b20, bong: true, silly: true, gator: true },
  vintage: { name: 'Grandad', blurb: 'Dark, thin and old. For showing off.', w: 0.9, len: 0.97, power: 0.88, sweet: 0.7, weight: 0.9, edge: 0.022, spine: 0.044, wood: ['#a9773f', '#6b4322'], ink: '#2c1a0c', ink2: '#e7cf9a', word: 'EST. 1921', grip: 0x5a3a22 },
  bentley: { name: 'Bentley', blurb: "The maker's own bat. The first one.", w: 1.12, len: 1.04, power: 1.13, sweet: 1.35, weight: 1, edge: 0.047, spine: 0.077, wood: ['#f4e2ba', '#d6b27a'], ink: '#0a1a2c', ink2: '#19d3ff', word: 'BENTLEY', grip: 0xffffff, bands: ['#19d3ff', '#0a1a2c', '#ffc93c', '#0a1a2c'], fancy: true },
  hannah: { name: 'Hannah', blurb: 'Deadly. Light, with a big middle.', w: 1.04, len: 1, power: 1.05, sweet: 1.2, weight: 0.97, edge: 0.043, spine: 0.071, wood: ['#ecd2a0', '#c4965a'], ink: '#6a1fb0', ink2: '#ff6fb5', word: 'HANNAH', front: 'DEADLY', grip: 0xff6fb5 },
  op: { name: 'Op Shop Special', blurb: 'Two dollars. It was three until the edge fell off.', w: 0.9, len: 0.94, power: 0.82, sweet: 0.64, weight: 1.15, edge: 0.024, spine: 0.048, wood: ['#8d7a5c', '#5a4a34'], ink: '#6b6b63', ink2: '#b7b09c', word: '$2', grip: 0x6a655a, tape: true, career: true }, // the worst bat there is. Only in a career
  hand: { name: 'Hand-me-down', blurb: 'Your uncle had it first.', w: 0.95, len: 0.96, power: 0.87, sweet: 0.75, weight: 1.0, edge: 0.034, spine: 0.058, wood: ['#c3a274', '#86663c'], ink: '#3b3b3b', ink2: '#d8cfb8', word: 'HAND ME DOWN', grip: 0x4a6b8a },
  garage: { name: 'Garage Sale', blurb: 'Cheap, but it has a bit of life in it.', w: 0.98, len: 0.98, power: 0.93, sweet: 0.88, weight: 1.05, edge: 0.037, spine: 0.063, wood: ['#d2ac72', '#9c7440'], ink: '#7a1f1f', ink2: '#f2e3c0', word: 'BARGAIN', grip: 0x8a2f2f },
  colt: { name: 'Colt', blurb: 'The first good bat for a young one.', w: 1.0, len: 0.98, power: 0.97, sweet: 0.96, weight: 0.92, edge: 0.039, spine: 0.066, wood: ['#ead2a0', '#c19558'], ink: '#14508c', ink2: '#9fe0ff', word: 'COLT', grip: 0x14508c },
  gum: { name: 'Gumleaf', blurb: 'Smooth and easy to swing.', w: 1.02, len: 1.0, power: 1.0, sweet: 1.08, weight: 0.95, edge: 0.04, spine: 0.068, wood: ['#eeddae', '#c8a366'], ink: '#2f6b34', ink2: '#d7f2a8', word: 'GUMLEAF', grip: 0x3f8a46 },
  thunder: { name: 'Thunderclap', blurb: 'A solid step up in hitting.', w: 1.0, len: 1.01, power: 1.05, sweet: 1.07, weight: 1.1, edge: 0.043, spine: 0.072, wood: ['#e4c68c', '#b08248'], ink: '#22245c', ink2: '#ffe14a', word: 'THUNDER', grip: 0x2b2f7a },
  dust: { name: 'Red Dust', blurb: 'Made for big outback ovals.', w: 1.03, len: 1.02, power: 1.08, sweet: 1.1, weight: 1.1, edge: 0.044, spine: 0.074, wood: ['#e0b87e', '#a8713c'], ink: '#a8401c', ink2: '#ffd9a0', word: 'RED DUST', grip: 0xa8401c },
  comet: { name: 'Comet', blurb: 'Fast through the air.', w: 1.02, len: 1.03, power: 1.11, sweet: 1.13, weight: 0.9, edge: 0.046, spine: 0.076, wood: ['#f0dcae', '#cba566'], ink: '#0f1c3a', ink2: '#ff9d2e', word: 'COMET', grip: 0x101c3a },
  ironbark: { name: 'Ironbark', blurb: 'Heavy, tough and huge in the middle.', w: 1.08, len: 1.02, power: 1.12, sweet: 1.24, weight: 1.25, edge: 0.046, spine: 0.077, wood: ['#c99a62', '#85572c'], ink: '#2a160a', ink2: '#f0c878', word: 'IRONBARK', grip: 0x3a2414 },
  shed: { name: 'Shed Find', blurb: 'Found behind the mower.', w: 0.95, len: 0.96, power: 0.845, sweet: 0.7, weight: 0.92, edge: 0.033, spine: 0.056, wood: ['#d8b880', '#a27a44'], ink: '#334155', ink2: '#e2e8f0', word: 'SHED FIND', grip: 0x334155 },
  kid: { name: 'Kindling', blurb: 'Light and a bit thin.', w: 0.974, len: 0.97, power: 0.89, sweet: 0.81, weight: 0.96, edge: 0.035, spine: 0.06, wood: ['#e9cf9b', '#c79b5e'], ink: '#7c2d12', ink2: '#fed7aa', word: 'KINDLING', grip: 0x7c2d12 },
  net: { name: 'Net Worn', blurb: 'Covered in ball marks.', w: 0.983, len: 0.975, power: 0.915, sweet: 0.85, weight: 0.98, edge: 0.036, spine: 0.061, wood: ['#f0dcae', '#cba566'], ink: '#14532d', ink2: '#bbf7d0', word: 'NET WORN', grip: 0x14532d },
  club: { name: 'Clubman', blurb: 'An honest club bat.', w: 0.998, len: 0.983, power: 0.95, sweet: 0.92, weight: 1.01, edge: 0.038, spine: 0.064, wood: ['#e6c78e', '#bd8f55'], ink: '#1e3a8a', ink2: '#bfdbfe', word: 'CLUBMAN', grip: 0x1e3a8a },
  sunday: { name: 'Sunday Best', blurb: 'Saved for good games.', w: 1.02, len: 0.99, power: 0.98, sweet: 1.02, weight: 1.04, edge: 0.039, spine: 0.066, wood: ['#f3e0b8', '#d9b77c'], ink: '#831843', ink2: '#fbcfe8', word: 'SUNDAY BEST', grip: 0x831843 },
  magpie: { name: 'Magpie', blurb: 'Black and white and full of cheek.', w: 1.027, len: 0.993, power: 0.995, sweet: 1.05, weight: 1.06, edge: 0.04, spine: 0.068, wood: ['#eed6a4', '#c99a5a'], ink: '#111318', ink2: '#f5f5f5', word: 'MAGPIE', grip: 0x111318 },
  river: { name: 'River Red', blurb: 'Cut from a river gum.', w: 1.034, len: 1.002, power: 1.035, sweet: 1.08, weight: 1.09, edge: 0.042, spine: 0.071, wood: ['#c98f5c', '#8a4f2c'], ink: '#7f1d1d', ink2: '#fde68a', word: 'RIVER RED', grip: 0x7f1d1d },
  dingo: { name: 'Dingo', blurb: 'Quick hands like this one.', w: 1.036, len: 1.005, power: 1.05, sweet: 1.09, weight: 1.1, edge: 0.043, spine: 0.072, wood: ['#e4c68c', '#b08248'], ink: '#92400e', ink2: '#fef3c7', word: 'DINGO', grip: 0x92400e },
  kelpie: { name: 'Kelpie', blurb: 'Works hard all day.', w: 1.036, len: 1.007, power: 1.06, sweet: 1.09, weight: 1.11, edge: 0.043, spine: 0.072, wood: ['#dfbd82', '#a87440'], ink: '#0f766e', ink2: '#ccfbf1', word: 'KELPIE', grip: 0x0f766e },
  brumby: { name: 'Brumby', blurb: 'Wild and hard hitting.', w: 1.042, len: 1.015, power: 1.095, sweet: 1.12, weight: 1.15, edge: 0.045, spine: 0.075, wood: ['#d2ac72', '#9c7440'], ink: '#312e81', ink2: '#fde047', word: 'BRUMBY', grip: 0x312e81 },
  southern: { name: 'Southern Cross', blurb: 'Made for the big matches.', w: 1.049, len: 1.019, power: 1.115, sweet: 1.15, weight: 1.16, edge: 0.046, spine: 0.077, wood: ['#f1dcb0', '#d2a868'], ink: '#172554', ink2: '#ffffff', word: 'SOUTHERN CROSS', grip: 0x172554 },
  legendb: { name: 'Old Legend', blurb: 'One step short of the best.', w: 1.078, len: 1.022, power: 1.125, sweet: 1.28, weight: 1.17, edge: 0.046, spine: 0.077, wood: ['#f4e2ba', '#d6b27a'], ink: '#451a03', ink2: '#fcd34d', word: 'OLD LEGEND', grip: 0x451a03 },
  bentley2: { name: "Bentley's 2nd Gen", blurb: 'The best. Purple fire, and fireworks for sixes.', w: 1.15, len: 1.05, boost: 1.55, fires: true, power: 1.24, sweet: 1.52, weight: 1, edge: 0.05, spine: 0.081, wood: ['#ffffff', '#eef0f6'], ink: '#0b0b10', ink2: '#1e6bff', word: 'BENTLEY II', grip: 0x0b0b10, bands: ['#8a2be2', '#0b0b10', '#ffffff', '#1e6bff'], fancy: true, gen2: true },
  hartleyw: { name: 'Hartley', blurb: 'The worst bat in the game. By a long way.', w: 0.8, len: 0.9, power: 0.68, sweet: 0.45, weight: 1.4, edge: 0.018, spine: 0.036, wood: ['#7a6a50', '#473a28'], ink: '#5a2a2a', ink2: '#c9a27a', word: 'HARTLEY', grip: 0x4a3a2a, tape: true },
  spot: { name: 'The Sweet Spot', blurb: 'Hit the very middle and it leaves the ground.', w: 1.03, len: 1.02, power: 1.09, sweet: 1, weight: 1.1, edge: 0.045, spine: 0.074, wood: ['#f3dfb4', '#cfa86a'], ink: '#0b3d2e', ink2: '#ff3b3b', word: 'SWEET SPOT', grip: 0xff3b3b, spot: true },
  hartley2: { name: 'Hartley V2', blurb: 'A ghost of a bat. Off the good spot it flies.', w: 1.06, len: 1.02, power: 1.2, sweet: 1.37, weight: 1.05, edge: 0.048, spine: 0.078, wood: ['#f4e7c4', '#dcc48f'], ink: '#15171c', ink2: '#c4d2de', word: 'HARTLEY', grip: 0xffffff, bands: ['wrap'], boost: 1.5, ghost: true, fires: true },
  slogger: { name: 'Slogger', blurb: 'Short and fat. Made for swinging hard.', w: 1.02, len: 0.93, power: 1.14, sweet: 0.95, weight: 1.2, edge: 0.05, spine: 0.082, wood: ['#ecd29c', '#c4975a'], ink: '#d9480f', ink2: '#ffe45c', word: 'SLOGGER', grip: 0xffd23c },
  night: { name: 'Midnight', blurb: 'All black. Balanced, with a bit extra.', w: 1, len: 1, power: 1.05, sweet: 1.05, weight: 1.05, edge: 0.042, spine: 0.07, wood: ['#34343b', '#101014'], ink: '#0b0b0f', ink2: '#e8b84a', word: 'MIDNIGHT', grip: 0x101014 },
  trophy: { name: 'The Trophy', blurb: 'Gold all over, with a big middle.', w: 1.04, len: 1, power: 1.02, sweet: 1.25, weight: 1.12, edge: 0.043, spine: 0.071, wood: ['#f3cf5e', '#b9861a'], ink: '#8a5a00', ink2: '#fff3bf', word: 'CHAMPION', grip: 0xf6e7b0 },
  taped: { name: 'Old Faithful', blurb: 'Taped up. Very forgiving.', w: 1.08, len: 1, power: 0.93, sweet: 1.35, weight: 1, edge: 0.038, spine: 0.064, wood: ['#cfa468', '#94672f'], ink: '#5b2b1a', ink2: '#e7cf9a', word: 'OLD FAITHFUL', grip: 0x3d5a80, tape: true },
  louis: { name: 'Louis', blurb: 'Paw prints all over it. Louis likes it.', w: 1.1, len: 0.96, power: 1.04, sweet: 1.15, weight: 1.08, edge: 0.045, spine: 0.074, wood: ['#efe0c0', '#cdae7c'], ink: '#2b2b30', ink2: '#ff8fb8', word: 'LOUIS', grip: 0xff8fb8, paws: true },
  rico: { name: 'Rico', blurb: 'Brown and white, light and very quick.', w: 0.97, len: 1, power: 0.98, sweet: 1.05, weight: 0.8, edge: 0.038, spine: 0.064, wood: ['#f6f0e4', '#d8c7a8'], ink: '#8a4b22', ink2: '#f6f0e4', word: 'RICO', grip: 0x8a4b22, patch: true },
  plastic: { name: 'Backyard Plastic', blurb: 'Hollow yellow plastic. Goes bonk.', w: 1.22, len: 0.96, power: 0.96, sweet: 1.4, weight: 0.6, edge: 0.045, spine: 0.062, grip: 0x1f6fe0, ink: '#1f6fe0', plastic: true, hush: 0.3, silly: true },
  paling: { name: 'Fence Paling', blurb: 'Straight off the back fence, nails and all.', w: 1.12, len: 1.08, power: 1, sweet: 1.1, weight: 1.3, edge: 0.034, grip: 0x5b5f66, plank: true, hush: 0.3, silly: true },
  snag: { name: 'The Snag', blurb: 'A sausage in bread, with sauce. It squelches.', w: 1.45, len: 0.98, power: 1, sweet: 1.25, weight: 1.1, edge: 0.022, grip: 0xd8342a, snag: true, hush: 0.15, silly: true },
  thong: { name: 'The Thong', blurb: 'A very big thong. What a slap.', w: 1.62, len: 0.98, power: 0.98, sweet: 1.3, weight: 0.8, edge: 0.024, grip: 0x14a3a8, thong: true, hush: 0.15, silly: true },
};

const TOP = -0.115, LEN = 0.575, HALF = 0.054, R0 = 0.0178; // blade: top, length, half width; and the handle's radius where it goes in
const clamp = (n, a, b) => Math.min(b, Math.max(a, n)), mix = (a, b, t) => a + (b - a) * t, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
// The shape of a bat a fraction t of the way down the blade: half width, how thick the edges are, how thick the spine is, and where the face sits.
function shape(b, t) {
  if (b.bag) return bagShape(b, t); if (b.ale) return aleShape(b, t); if (b.gator) return gatorShape(b, t); if (b.bong) return bongShape(b, t); if (b.plank) return plankShape(b, t); if (b.snag) return snagShape(b, t); if (b.thong) return thongShape(b, t); const H = HALF * b.w, L = LEN * b.len, y = t * L, sh = 0.05 + 0.02 * b.w, up = clamp(y / sh, 0, 1), toe = L - y, rad = 0.024;
  let half = mix(R0 + 0.001, H, Math.pow(Math.sin(up * Math.PI / 2), 0.85)); if (toe < rad) half -= rad * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(1 - toe / rad, 2))));
  const edge = mix(0.03, b.edge, ease(t / 0.4)) * mix(1, 0.8, ease((t - 0.8) / 0.2)), spine = Math.max(edge + 0.002, mix(R0 * 2, b.spine, ease(t / 0.66)) * mix(1, 0.62, ease((t - 0.76) / 0.24)));
  return { half, edge, spine, y: TOP - y, face: mix(R0, 0.02, up) - 0.0025 * Math.sin(t * Math.PI) };
}
// A fence paling: a flat plank with the bottom corners sawn off.
function plankShape(b, t) { const z = b.edge / 2; return { half: HALF * b.w - 0.022 * clamp((t - 0.955) / 0.045, 0, 1), edge: b.edge, y: TOP - t * LEN * b.len, face: z, front: () => z, back: () => -z }; }
// A sausage lying in a slice of bread, sticking out at both ends.
const SNAG = 0.027; function snagShape(b, t) {
  const end = Math.min(t, 1 - t), tip = SNAG * Math.sqrt(Math.max(0.02, 1 - Math.pow(1 - clamp(end / 0.045, 0, 1), 2))), k = ease((end - 0.07) / 0.035), half = Math.max(tip, mix(tip, HALF * b.w * (1 + 0.02 * Math.sin(t * 13)), k)), bread = x => 0.012 + 0.006 * Math.pow(Math.abs(x) / half, 2) * k, round = x => Math.sqrt(Math.max(0, tip * tip - x * x));
  return { half, edge: 0.012, y: TOP - t * LEN * b.len, face: 0.006, front: x => Math.max(k > 0.02 ? bread(x) * k : 0, round(x) + 0.008 * k, 0.001), back: x => Math.min(k > 0.02 ? -0.014 * k : 0, -round(x) * (1 - 0.6 * k), -0.001) };
}
// A thong: the heel at the handle, narrow in the middle, wide at the toes. You hit it with the sole.
function thongShape(b, t) { const z = b.edge / 2, e = Math.sqrt(Math.max(0.03, 1 - Math.pow(1 - clamp(t / 0.1, 0, 1), 2))) * Math.sqrt(Math.max(0.02, 1 - Math.pow(clamp((t - 0.82) / 0.18, 0, 1), 2.4))); return { half: HALF * b.w * e * (0.78 - 0.1 * Math.exp(-Math.pow((t - 0.38) / 0.16, 2)) + 0.22 * ease((t - 0.42) / 0.3)), edge: b.edge, y: TOP - t * LEN * b.len, face: z, front: () => z, back: () => -z }; }
// A zip bag: flat and square at the top, where the handle pokes in, and fat with powder lower down.
function bagShape(b, t) {
  const H = HALF * b.w, h = H * (1 + 0.012 * Math.sin(t * 29) + 0.009 * Math.sin(t * 67 + 2)) - 0.007 * (1 - ease(t / 0.02)) - 0.01 * ease((t - 0.97) / 0.03), edge = 0.004;
  const tent = (R0 + 0.0015) * (1 - ease((t - 0.2) / 0.2)), fat = 0.029 * ease((t - 0.14) / 0.34) * (1 - 0.93 * ease((t - 0.86) / 0.14)) * (1 + 0.05 * Math.sin(t * 21 + 1));
  const z = (x, k) => edge / 2 + Math.max(tent * Math.exp(-Math.pow(x / 0.024, 2)), fat * k * (1 - Math.pow(Math.min(1, Math.abs(x) / h), 2.5)) * (1 + 0.06 * Math.sin(x * 75 + t * 9)));
  return { half: h, edge, y: TOP - t * LEN * b.len, face: edge / 2, front: x => z(x, 1), back: x => -z(x, 0.92) };
}
const crown = 0.0028; // the face is very slightly rounded across
const faceZ = (s, x) => s.front ? s.front(x) : s.face - crown * Math.pow(x / s.half, 2);
const backZ = (s, x) => { if (s.back) return s.back(x); const a = Math.min(1, Math.hypot(x / s.half, 0.09) - 0.02); return s.face - s.edge - (s.spine - s.edge) * Math.pow(Math.max(0, 1 - a), 1.45); }; // hollowed out either side of a rounded spine
function bladeGeometry(b) { // loft: a section at each step from shoulder to toe
  const H = HALF * b.w, rings = [], T = []; for (let i = 0; i <= 12; i++) T.push(0.13 * Math.pow(i / 12, 1.5)); for (let i = 1; i <= 22; i++) T.push(0.13 + 0.82 * i / 22); for (let i = 1; i <= 9; i++) T.push(0.95 + 0.05 * Math.sin(i / 9 * Math.PI / 2));
  const pos = [], uv = [], idx = [], U = { face: [0, 0.42], back: [0.42, 0.42], edge: [0.84, 0.16] };
  for (const t of T) {
    const s = shape(b, t), c = Math.min(0.0055, s.edge * 0.22), h = s.half, P = [], v = 1 - t, across = (x, k) => U[k][0] + U[k][1] * (x / H * 0.5 + 0.5), behind = x => across(-x, 'back'), put = (x, z, u) => P.push([x, z, u]);
    const arc = [0, 1, 2, 3, 4].map(i => i / 4 * Math.PI / 2), f = x => faceZ(s, x), k = x => backZ(s, x), zf = f(h - c), zb = k(h - c);
    for (const a of [...arc].reverse()) { const x = -(h - c) - Math.sin(a) * c; put(x, zf - c + Math.cos(a) * c, across(x, 'face')); }
    for (let i = 1; i < 14; i++) { const x = -(h - c) + i / 14 * 2 * (h - c); put(x, f(x), across(x, 'face')); }
    for (const a of arc) { const x = h - c + Math.sin(a) * c; put(x, zf - c + Math.cos(a) * c, across(x, 'face')); }
    for (let i = 0; i <= 3; i++) put(h, mix(zf - c, zb + c, i / 3), U.edge[0] + U.edge[1] * i / 3);
    for (const a of [...arc].reverse()) { const x = h - c + Math.sin(a) * c; put(x, zb + c - Math.cos(a) * c, behind(x)); }
    for (let i = 1; i < 22; i++) { const x = h - c - i / 22 * 2 * (h - c); put(x, k(x), behind(x)); }
    for (const a of arc) { const x = -(h - c) - Math.sin(a) * c; put(x, zb + c - Math.cos(a) * c, behind(x)); }
    for (let i = 0; i <= 3; i++) put(-h, mix(zb + c, zf - c, i / 3), U.edge[0] + U.edge[1] * i / 3);
    rings.push(P.length); for (const [x, z, u] of P) { pos.push(x, s.y, z); uv.push(u, v); }
  }
  const n = rings[0]; for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < n; i++) { const a = j * n + i, c = j * n + (i + 1) % n; idx.push(a, a + n, c, c, a + n, c + n); }
  for (const [row, flip] of [[0, true], [rings.length - 1, false]]) { const s = shape(b, T[row]), at = pos.length / 3; pos.push(0, s.y + (flip ? 0 : -0.0015), s.face - s.edge / 2); uv.push(0.92, flip ? 0.99 : 0.004); for (let i = 0; i < n; i++) { const p = row * n + i, q = row * n + (i + 1) % n; idx.push(...(flip ? [p, q, at] : [p, at, q])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return toCreasedNormals(g, 0.7);
}
const path2 = (g, P, x, y, s, col, line, lw = 6) => { g.save(); g.translate(x, y); g.beginPath(); P.forEach(([u, v], i) => g[i ? 'lineTo' : 'moveTo'](u * s, v * s)); g.closePath(); if (line) { g.lineJoin = 'round'; g.lineWidth = lw * 2; g.strokeStyle = line; g.stroke(); } g.fillStyle = col; g.fill(); g.restore(); };
const star = (g, x, y, r, col, line) => path2(g, [...Array(10)].map((_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? 0.42 : 1; return [Math.cos(a) * q, Math.sin(a) * q]; }), x, y, r, col, line, 5);
const crown2 = (g, x, y, r, gold = '#ffc93c') => { path2(g, [[-1.1, 0.65], [-1.25, -0.5], [-0.62, 0.05], [0, -0.85], [0.62, 0.05], [1.25, -0.5], [1.1, 0.65]], x, y, r, gold, '#0a1a2c', 5); for (const [u, v] of [[-1.25, -0.55], [0, -0.92], [1.25, -0.55]]) { g.fillStyle = '#fff3bf'; g.beginPath(); g.arc(x + u * r, y + v * r, r * 0.17, 0, 7); g.fill(); } for (const [u, c] of [[-0.6, '#19d3ff'], [0, '#ff4f6d'], [0.6, '#19d3ff']]) { g.fillStyle = c; g.beginPath(); g.arc(x + u * r, y + 0.38 * r, r * 0.14, 0, 7); g.fill(); } };
// The artwork: dark blue flames licking up from the toe, lightning, and gold stars. The middle of the face is left as bare wood, so that the marks of the ball show.
const BOLT = [[0.25, -1], [-0.55, 0.12], [-0.08, 0.12], [-0.3, 1], [0.55, -0.22], [0.08, -0.22], [0.5, -1]];
function fancy(g, b, { FW, EX, EW, H }) {
  const [A, Z, D, M] = b.gen2 ? ['#8a2be2', '#1e6bff', '#0b0b10', '#4a1a8c'] : ['#ffc93c', '#19d3ff', '#0a1a2c', '#0f4c8a'];
  const flames = (x0, w, top, tall) => { g.save(); g.beginPath(); g.rect(x0, 0, w, H); g.clip(); [[A, 0], [Z, 26], [D, 62]].forEach(([c, d], k) => { const q = g.createLinearGradient(0, top * H, 0, H); q.addColorStop(0, c); q.addColorStop(1, k === 2 ? M : c); g.fillStyle = q; g.beginPath(); g.moveTo(x0, H); const n = 5; for (let i = 0; i <= n; i++) { const x = x0 + i * w / n, lift = [0.9, 0.35, 0.7, 0.5, 0.3, 1][i], y = top * H + d + (1 - lift) * tall * H; if (!i) g.lineTo(x, y); else { const low = top * H + d + tall * H * 1.25, px = x - w / n; g.bezierCurveTo(px + w * 0.06, low, x - w * 0.12, low, x, y); } } g.lineTo(x0 + w, H); g.closePath(); g.fill(); }); g.restore(); };
  { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, D); q.addColorStop(0.5, M); q.addColorStop(1, D); g.globalAlpha = 0.93; g.fillStyle = q; g.beginPath(); g.moveTo(FW, 0.1 * H); g.lineTo(FW * 1.5, 0.05 * H); g.lineTo(FW * 2, 0.1 * H); g.lineTo(FW * 2, H); g.lineTo(FW, H); g.fill(); g.globalAlpha = 1; } // the whole back is painted
  flames(0, FW, 0.8, 0.1); flames(FW, FW, 0.8, 0.1); flames(EX, EW, 0.8, 0.08);
  for (const [x, y, s] of [[FW + 58, 0.3, 104], [FW * 2 - 62, 0.52, 104], [FW + 58, 0.7, 86]]) path2(g, BOLT, x, y * H, s, A, '#fff', 3); for (const [x, y, s] of [[74, 0.53, 96], [FW - 74, 0.53, 96]]) path2(g, BOLT, x, y * H, s, Z, D, 5);
  for (const [x, y, r] of [[FW + 52, 0.19, 20], [FW * 2 - 50, 0.25, 26], [FW * 2 - 56, 0.36, 15], [FW + 44, 0.45, 24], [FW + 60, 0.58, 14], [FW * 2 - 46, 0.68, 24], [FW + 96, 0.95, 24], [FW * 1.5, 0.925, 40], [FW * 2 - 96, 0.95, 24], [FW / 2 - 110, 0.955, 22], [FW / 2, 0.935, 36], [FW / 2 + 110, 0.955, 22]]) star(g, x, y * H, r, A);
}
function skin(b) { // three strips side by side: the face, the back and an edge
  const W = 1024, H = 2048, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = Math.random, FW = 430, EX = 860, EW = 164, px = H / (LEN * b.len); // px: pixels to a metre, down the blade
  const across = FW / (HALF * b.w * 2);
  for (const [x0, w] of [[0, FW], [FW, FW], [EX, EW]]) {
    g.save(); g.beginPath(); g.rect(x0, 0, w, H); g.clip(); g.fillStyle = b.wood[0]; g.fillRect(x0, 0, w, H);
    const q = g.createLinearGradient(x0, 0, x0 + w, 0); q.addColorStop(0, b.wood[1] + '66'); q.addColorStop(0.1, b.wood[1] + '00'); q.addColorStop(0.9, b.wood[1] + '00'); q.addColorStop(1, b.wood[1] + '88'); g.fillStyle = q; g.fillRect(x0, 0, w, H);
    if (w === FW) { const right = x0 === 0, hx = right ? x0 + w * 0.88 : x0, hw = w * 0.12; g.fillStyle = 'rgba(150,92,48,.28)'; g.beginPath(); g.moveTo(hx + (right ? 0 : hw), 0); for (let y = 0; y <= H; y += 64) g.lineTo(hx + (right ? 0 : hw) + Math.sin(y * 0.004) * 8, y); g.lineTo(right ? x0 + w : x0, H); g.lineTo(right ? x0 + w : x0, 0); g.fill(); } // a streak of darker heartwood
    const lines = w === FW ? 9 : 7; for (let i = 0; i < lines; i++) { const x = x0 + (i + 0.5) * w / lines + (R() - 0.5) * 9, a = R() * 6; g.strokeStyle = `rgba(142,92,44,${0.3 + R() * 0.25})`; g.lineWidth = 2 + R() * 1.6; g.beginPath(); for (let y = 0; y <= H; y += 48) g.lineTo(x + Math.sin(y * 0.0022 + a) * 4 + Math.sin(y * 0.011 + a) * 1.2, y); g.stroke(); g.strokeStyle = 'rgba(166,116,62,.13)'; g.lineWidth = 12; g.stroke(); } // the grain
    for (let i = 0; i < w * 3; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '110,68,28' : '255,244,212'},${R() * 0.13})`; g.fillRect(x0 + R() * w, R() * H, 1.6, 30 + R() * 160); }
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(120,76,36,${0.1 + R() * 0.14})`; g.beginPath(); g.ellipse(x0 + R() * w, 700 + R() * 1200, 2 + R() * 2.5, 5 + R() * 9, 0, 0, 7); g.fill(); } g.restore();
  }
  if (b.patch) for (const [x, y, r] of [[60, 900, 120], [360, 1250, 150], [120, 1600, 170], [FW + 60, 300, 130], [FW + 380, 1500, 160], [FW + 90, 1850, 150], [EX + 60, 500, 90], [EX + 100, 1500, 120]]) { g.save(); g.beginPath(); const x0 = x < FW ? 0 : x < EX ? FW : EX; g.rect(x0, 0, x0 === EX ? EW : FW, H); g.clip(); g.fillStyle = '#8a4b22'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, q = r * (1 + 0.16 * Math.sin(a * 3 + x) + 0.1 * Math.sin(a * 5 + y)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 1.3); } g.fill(); g.restore(); } // a terrier's coat
  // the splice: the cane handle let into the willow as a long V, front and back
  for (const x0 of [0, FW]) { const m = x0 + FW / 2, top = 0.019 * across, d = 0.125 * px; g.beginPath(); g.moveTo(m - top, 0); g.lineTo(m + top, 0); g.lineTo(m + 5, d); g.lineTo(m - 5, d); g.closePath(); g.fillStyle = '#c79a5c'; g.fill(); g.save(); g.clip(); for (let i = -7; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(92,56,24,.34)' : 'rgba(255,226,170,.2)'; g.fillRect(m + i * 12, 0, 5, d); } g.restore(); g.strokeStyle = 'rgba(74,42,16,.85)'; g.lineWidth = 3.5; g.stroke(); }
  const word = (t, x, y, w, size, col, line) => { g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); g.font = `italic 900 ${size}px "Arial Black",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (line) { g.strokeStyle = line; g.lineWidth = size * 0.13; g.lineJoin = 'round'; g.strokeText(t, 0, 0, w); } g.fillStyle = col; g.fillText(t, 0, 0, w); g.restore(); };
  // stickers. Face: a shield under the shoulders, bare wood below it to hit with. Back: one long flash down the spine.
  const flash = (x0, w, pts, fill) => { g.save(); g.beginPath(); g.rect(x0, 0, w, H); g.clip(); g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x0 + x * w, y * H)); g.closePath(); g.fillStyle = fill; g.fill(); g.restore(); };
  const shade = (y0, y1) => { const q = g.createLinearGradient(0, y0 * H, 0, y1 * H); if (b.bands && !b.fancy) b.bands.forEach((c, i, l) => { q.addColorStop(i / l.length, c); q.addColorStop((i + 1) / l.length, c); }); else { q.addColorStop(0, b.ink); q.addColorStop(0.7, b.ink); q.addColorStop(1, b.ink2); } return q; };
  if (b.fancy) fancy(g, b, { FW, EX, EW, H });
  if (!b.ghost) {
  flash(0, FW, [[0, 0.135], [0.5, 0.165], [1, 0.135], [1, 0.4], [0.5, 0.46], [0, 0.4]], '#ffffff'); flash(0, FW, [[0, 0.142], [0.5, 0.172], [1, 0.142], [1, 0.388], [0.5, 0.447], [0, 0.388]], shade(0.14, 0.45));
  flash(0, FW, [[0, 0.33], [0.5, 0.39], [1, 0.33], [1, 0.345], [0.5, 0.405], [0, 0.345]], b.ink2); word(b.front || b.word, FW / 2, 0.272 * H, 0.17 * H, 128, '#fff', 'rgba(0,0,0,.35)');
  flash(FW, FW, [[0.5, 0.1], [0.8, 0.17], [0.72, 0.72], [0.5, 0.86], [0.28, 0.72], [0.2, 0.17]], '#ffffff'); flash(FW, FW, [[0.5, 0.108], [0.775, 0.175], [0.7, 0.715], [0.5, 0.845], [0.3, 0.715], [0.225, 0.175]], shade(0.1, 0.86));
  flash(FW, FW, [[0.225, 0.175], [0.29, 0.2], [0.35, 0.7], [0.3, 0.715]], b.ink2); flash(FW, FW, [[0.775, 0.175], [0.71, 0.2], [0.65, 0.7], [0.7, 0.715]], b.ink2); word(b.word, FW * 1.5, 0.44 * H, 0.46 * H, 150, '#fff', 'rgba(0,0,0,.35)');
  flash(EX, EW, [[0.16, 0.3], [0.84, 0.3], [0.84, 0.62], [0.16, 0.62]], b.ink); word(b.word, EX + EW / 2, 0.46 * H, 0.28 * H, 74, '#fff');
  } else { // Hartley V2: clean willow, white shoulders, silver panels, and a big black ghost sweeping down the face
    const ghost = (x, y, r, a = -0.32) => { g.save(); g.translate(x, y); g.rotate(a); g.lineJoin = g.lineCap = 'round'; const body = () => { g.beginPath(); g.moveTo(-r, r * 0.9); g.lineTo(-r, 0); g.arc(0, 0, r, Math.PI, 0); g.quadraticCurveTo(r * 1.1, r * 1.5, r * 1.5, r * 2.6); g.quadraticCurveTo(r * 0.7, r * 2.1, r * 0.35, r * 1.5); g.quadraticCurveTo(r * 0.2, r * 2.1, r * 0.25, r * 2.5); g.quadraticCurveTo(-r * 0.4, r * 1.9, -r * 0.45, r * 1.35); g.quadraticCurveTo(-r * 0.7, r * 1.7, -r, r * 0.9); g.closePath(); };
      body(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = b.ink; g.lineWidth = r * 0.34; g.stroke(); g.fillStyle = b.ink; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(e * r * 0.36, -r * 0.05, r * 0.19, r * 0.3, e * 0.3, 0, 7); g.fill(); } g.beginPath(); g.ellipse(0, r * 0.55, r * 0.15, r * 0.22, 0, 0, 7); g.fill(); g.restore(); };
    const panel = (x, y, w, h, label) => { const q = g.createLinearGradient(x, y * H, x + w, (y + h) * H); q.addColorStop(0, '#f4f7f9'); q.addColorStop(0.45, b.ink2); q.addColorStop(1, '#93a5b6'); g.fillStyle = q; g.fillRect(x, y * H, w, h * H); g.fillStyle = '#d9c48c'; g.fillRect(x + w * 0.62, y * H, w * 0.07, h * H); if (label) word(label, x + w * 0.3, (y + h / 2) * H, h * H * 0.8, w * 0.42, '#2a2f38'); };
    const cap = x => { g.fillStyle = '#fbfbf8'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + FW, 0); g.lineTo(x + FW, 0.085 * H); g.lineTo(x + FW / 2, 0.13 * H); g.lineTo(x, 0.085 * H); g.fill(); };
    cap(0); panel(FW * 0.16, 0.34, FW * 0.52, 0.17, 'GHOST'); ghost(FW * 0.48, 0.19 * H, FW * 0.34); panel(FW * 0.5, 0.91, FW * 0.5, 0.06);
    cap(FW); panel(FW * 1.6, 0.13, FW * 0.34, 0.33); word(b.word, FW * 1.42, 0.35 * H, 0.47 * H, 190, '#f7f9fb', '#3a414d'); ghost(FW * 1.46, 0.68 * H, FW * 0.25); panel(FW * 1.5, 0.87, FW * 0.34, 0.1);
    word(b.word, EX + EW / 2, 0.46 * H, 0.32 * H, 84, b.ink);
  }
  if (b.fancy) { const top = b.gen2 ? '#8a2be2' : '#ffc93c'; crown2(g, FW * 1.5, 0.185 * H, 52, top); crown2(g, FW / 2, 0.41 * H, 30, top); for (const y of [0.35, 0.57]) star(g, EX + EW / 2, y * H, 34, top); }
  if (b.paws) { const paw = (x, y, s, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.ellipse(0, 10, 24, 19, 0, 0, 7); g.fill(); for (const [px, py, r] of [[-25, -12, -0.5], [-9, -26, -0.15], [9, -26, 0.15], [25, -12, 0.5]]) { g.beginPath(); g.ellipse(px, py, 8, 12, r, 0, 7); g.fill(); } g.restore(); }; [[120, 1010, 1.5, 0.2], [310, 1180, 1.5, 0.5], [130, 1370, 1.5, 0.1], [320, 1560, 1.5, 0.4], [140, 1760, 1.5, 0.2]].forEach(([x, y, k, a]) => paw(x, y, k, Math.PI + a, '#2b2b30')); [[FW + 60, 1000, 0.9, 0.3], [FW + 370, 1300, 0.9, -0.3], [FW + 215, 1850, 1.4, 0]].forEach(([x, y, k, a]) => paw(x, y, k, Math.PI + a, '#e0508c')); }
  if (b.tape) { // a crack, and a lot of old white tape
    g.strokeStyle = 'rgba(40,20,8,.85)'; g.lineWidth = 5; for (const x0 of [70, FW + 330]) { g.beginPath(); g.moveTo(x0, 1180); for (let i = 1; i < 14; i++) g.lineTo(x0 + (i % 2 ? 12 : -6) + i * 3, 1180 + i * 55); g.stroke(); }
    for (const [y, h, a] of [[1010, 110, 0.03], [1330, 130, -0.04], [1700, 150, 0.02]]) { g.save(); g.translate(0, y); g.transform(1, a * 0.4, 0, 1, 0, 0); g.fillStyle = '#ece7da'; g.fillRect(-10, 0, W + 20, h); g.fillStyle = 'rgba(90,70,40,.16)'; for (let i = 0; i < 260; i++) g.fillRect(R() * W, R() * h, 2 + R() * 26, 1.5); g.fillStyle = 'rgba(60,50,40,.35)'; g.fillRect(-10, 0, W + 20, 3); g.fillRect(-10, h - 3, W + 20, 3); g.fillRect(-10, h * 0.55, W + 20, 2); g.restore(); }
  }
  // the rubber on the toe
  g.fillStyle = '#23201d'; g.fillRect(0, H * 0.984, W, H); g.fillStyle = 'rgba(60,36,14,.3)'; g.fillRect(0, H * 0.978, W, H * 0.006);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// The skins of the stupid ones, on the same three strips: front, back and edge.
function sillySkin(b) {
  const W = 1024, H = 2048, FW = 430, EX = 860, EW = 164, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = Math.random, dots = (n, x, y, w, h, col, r0, r1) => { for (let i = 0; i < n; i++) { g.fillStyle = col(); g.beginPath(); g.ellipse(x + R() * w, y + R() * h, r0 + R() * r1, (r0 + R() * r1) * 0.8, R() * 3, 0, 7); g.fill(); } }, say = (t, x, y, w, size, col, font = '"Arial Black",system-ui,sans-serif') => { g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); g.font = `900 ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, 0, 0, w); g.restore(); };
  if (b.plastic) {
    g.fillStyle = '#ffd21f'; g.fillRect(0, 0, W, H); for (const x0 of [0, FW]) { g.fillStyle = '#ffe26a'; g.fillRect(x0 + 40, 260, 14, H - 420); g.fillStyle = '#d9a800'; g.fillRect(x0 + 54, 260, 6, H - 420); g.fillRect(x0 + FW - 62, 260, 6, H - 420); g.fillStyle = b.ink; g.beginPath(); g.roundRect(x0 + 95, 420, 240, 900, 60); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x0 + 107, 432, 216, 876, 50); g.fill(); say('BACKYARD', x0 + 215, 870, 800, 150, '#e0301e'); } g.fillStyle = '#d9a800'; g.fillRect(EX + EW / 2 - 4, 0, 8, H); dots(260, 0, 1200, W, 840, () => 'rgba(120,70,20,.16)', 2, 9); // the join down the side, and scuffs from the concrete
  } else if (b.plank) {
    for (const [x0, w] of [[0, FW], [FW, FW], [EX, EW]]) { g.save(); g.beginPath(); g.rect(x0, 0, w, H); g.clip(); g.fillStyle = '#9a8872'; g.fillRect(x0, 0, w, H); for (let i = 0; i < w * 1.6; i++) { g.fillStyle = `rgba(${R() < 0.55 ? '58,44,32' : '206,194,176'},${0.05 + R() * 0.2})`; g.fillRect(x0 + R() * w, R() * H, 1 + R() * 3, 120 + R() * 700); } for (let i = 0; i < 3 && w === FW; i++) { const x = x0 + 80 + R() * 270, y = 420 + i * 560 + R() * 120; for (let q = 7; q > 0; q--) { g.strokeStyle = `rgba(48,32,20,${0.25 + 0.06 * (7 - q)})`; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, q * 7, q * 15, 0, 0, 7); g.stroke(); } g.fillStyle = '#3d2a1b'; g.beginPath(); g.ellipse(x, y, 13, 22, 0, 0, 7); g.fill(); } g.strokeStyle = 'rgba(28,20,14,.8)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x0 + w * 0.7, H); g.lineTo(x0 + w * 0.68, H - 260); g.lineTo(x0 + w * 0.71, H - 420); g.stroke(); g.restore(); }
    for (const x0 of [0, FW]) for (const y of [300, 1560]) { g.fillStyle = 'rgba(120,58,20,.5)'; g.fillRect(x0 + 122, y, 10, 130); g.fillRect(x0 + 298, y, 10, 110); for (const x of [127, 303]) { g.fillStyle = '#4c4f55'; g.beginPath(); g.arc(x0 + x, y, 14, 0, 7); g.fill(); g.fillStyle = '#b9bec6'; g.beginPath(); g.arc(x0 + x - 4, y - 4, 5, 0, 7); g.fill(); } } // nails, and the rust that has run down from them
  } else if (b.snag) {
    g.fillStyle = '#f6e7c4'; g.fillRect(0, 0, W, H); dots(2600, 0, 0, W, H, () => `rgba(${R() < 0.5 ? '205,170,110' : '255,250,232'},${0.2 + R() * 0.3})`, 2, 7); for (const [x, w] of [[0, 20], [FW - 20, 40], [EX - 20, 20 + EW]]) { g.fillStyle = '#b5722f'; g.fillRect(x, 0, w, H); } const mid = FW / 2, r = SNAG / (HALF * b.w) * FW / 2 + 6; // the crust, then the sausage down the middle
    const q = g.createLinearGradient(mid - r, 0, mid + r, 0); q.addColorStop(0, '#4a1f0d'); q.addColorStop(0.3, '#a2532a'); q.addColorStop(0.5, '#bd6a38'); q.addColorStop(0.7, '#a2532a'); q.addColorStop(1, '#4a1f0d'); g.fillStyle = q; g.fillRect(mid - r, 0, r * 2, H); g.fillStyle = '#9a4c26'; g.fillRect(0, 0, W, H * 0.085); g.fillRect(0, H * 0.915, W, H * 0.085); for (let i = 0; i < 9; i++) { g.save(); g.translate(mid, 200 + i * 205); g.rotate(-0.6); g.fillStyle = 'rgba(40,14,4,.6)'; g.fillRect(-r * 0.8, -9, r * 1.6, 18); g.restore(); } // burnt bits off the grill
    for (const [w, k] of [[40, '#a3150d'], [28, '#dc2a1c'], [8, '#ff8a78']]) { g.strokeStyle = k; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= 60; i++) { const y = 240 + i * 26, x = mid + Math.sin(i * 0.78) * (r * 0.95) - (w < 10 ? 7 : 0); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  } else { // the thong: tread on the sole, stripes where your foot goes
    g.fillStyle = '#13989d'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 46) { g.strokeStyle = 'rgba(0,50,56,.6)'; g.lineWidth = 12; g.beginPath(); for (let x = 0; x <= FW; x += 27) g.lineTo(x, y + (x / 27 % 2 ? 20 : 0)); g.stroke(); g.strokeStyle = 'rgba(190,255,250,.3)'; g.lineWidth = 4; g.stroke(); } g.fillStyle = '#0c6f74'; g.beginPath(); g.roundRect(95, 1080, 240, 420, 40); g.fill(); say('SLAP', 215, 1290, 380, 150, '#d9fffb'); // so you know which side to hit it with
    g.fillStyle = '#f4f1e6'; g.fillRect(FW, 0, FW, H); for (let i = 0; i < 5; i++) { g.fillStyle = ['#ff6a4d', '#ffc93c', '#13989d', '#ffc93c', '#ff6a4d'][i]; g.fillRect(FW + 65 + i * 62, 0, 44, H); } dots(900, FW, 0, FW, H, () => 'rgba(70,60,50,.08)', 2, 14); for (const [y, h] of [[0.33, 0.34], [0.62, 0.38]]) { g.fillStyle = '#f4f1e6'; g.fillRect(EX, 0, EW * y, H); g.fillStyle = '#ff6a4d'; g.fillRect(EX + EW * y, 0, EW * h * 0.2, H); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function sillyMesh(b) {
  const o = new THREE.Group(); o.add(new THREE.Mesh(bladeGeometry(b), new THREE.MeshPhongMaterial({ map: sillySkin(b), specular: b.plastic ? 0x888888 : b.snag ? 0x4a3a2a : 0x1c1c1c, shininess: b.plastic ? 60 : 24 }))); if (!b.thong) return o;
  const L = LEN * b.len, V = (x, t, z) => new THREE.Vector3(x, TOP - t * L, -b.edge / 2 - z), m = new THREE.MeshPhongMaterial({ color: 0xff6a4d, specular: 0x553322, shininess: 40 }); for (const s of [1, -1]) o.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.79, -0.004), V(0, 0.775, 0.026), V(s * 0.034, 0.68, 0.05), V(s * 0.057, 0.54, 0.036), V(s * 0.056, 0.47, -0.004)]), 26, 0.0062, 8), m)); return o; // the straps, on the side you do not hit with
}
// Tig's Saturday Night: a clear zip bag with loose white powder slumped in the bottom of it.
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function lumps(x, y, z) { // smooth noise, 0 to 1
  const h = (a, b, c) => { const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return n - Math.floor(n); }, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = ease(x - i), v = ease(y - j), w = ease(z - k);
  const f = q => mix(mix(h(i, j, q), h(i + 1, j, q), u), mix(h(i, j + 1, q), h(i + 1, j + 1, q), u), v); return mix(f(k), f(k + 1), w);
}
const heap = (b, x) => { const u = x / (HALF * b.w); return 0.3 + 0.055 * u + 0.02 * Math.sin(u * 5 + 1) + 0.012 * Math.sin(u * 17) - 0.045 * Math.exp(-u * u * 9); }; // how far down the bag the powder starts, higher where it banks up round the handle
function powderGeometry(b) {
  const L = LEN * b.len, NU = 46, NV = 52, parts = [];
  for (const side of [1, -1]) {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const u = -1 + 2 * i / NU, v = Math.pow(j / NV, 1.25), x0 = u * HALF * b.w * 0.97, top = heap(b, x0), t = top + (0.982 - top) * v, s = bagShape(b, t), x = u * (s.half - 0.0022), d = (t - top) * L;
      const round = Math.sqrt(1 - Math.pow(1 - Math.min(1, d / 0.034), 2)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 9))) * Math.sqrt(Math.max(0, 1 - Math.pow(clamp((v - 0.9) / 0.1, 0, 1), 4))), n = 0.6 * lumps(x * 95, s.y * 95, side * 3) + 0.4 * lumps(x * 260, s.y * 260, side * 7);
      const deep = side > 0 ? s.front(x) : -s.back(x); pos.push(x, s.y + (1 - Math.min(1, d / 0.02)) * (n - 0.5) * 0.012, side * round * Math.max(0.0004, deep * 0.95 - n * 0.0052)); uv.push(u * 0.25 + (side > 0 ? 0.25 : 0.75), 1 - t);
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, c = a + NU + 1; idx.push(...(side > 0 ? [a, c, a + 1, a + 1, c, c + 1] : [a, a + 1, c, a + 1, c + 1, c])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); parts.push(g.toNonIndexed());
  }
  for (let i = 0; i < 46; i++) { // rocks that never got crushed, along the top and against the plastic
    const loose = i < 26, x = (Math.random() * 2 - 1) * HALF * b.w * 0.84, t = heap(b, x) + (loose ? Math.random() * 0.02 - 0.004 : 0.05 + Math.random() * 0.55), s = bagShape(b, t), r = loose ? 0.0025 + Math.random() * 0.006 : 0.004 + Math.random() * 0.006, k = Math.random() < 0.6 ? 1 : -1;
    const g = new THREE.IcosahedronGeometry(r, 1), q = g.attributes.position, sq = 0.7 + Math.random() * 0.5; for (let a = 0; a < q.count; a++) { const w = 0.72 + 0.5 * lumps(q.getX(a) / r * 1.6 + i * 9, q.getY(a) / r * 1.6, q.getZ(a) / r * 1.6); q.setXYZ(a, q.getX(a) * w, q.getY(a) * w * sq, q.getZ(a) * w * (loose ? 1 : 0.6)); }
    const deep = k > 0 ? s.front(x) : -s.back(x); g.rotateZ(Math.random() * 6); g.translate(x, s.y, loose ? (Math.random() * 2 - 1) * Math.max(0, deep * 0.8 - r) : k * Math.max(0, deep * 0.95 - r * 0.6)); g.computeVertexNormals(); parts.push(g);
  }
  return mergeGeometries(parts);
}
function powderTex() { // chalky: thousands of crumbs, each with a lit side and a shaded one
  const [c, g] = canvas(1024, 1024), R = Math.random; g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 420; i++) { const x = R() * 1024, y = R() * 1024, r = 20 + R() * 70, q = g.createRadialGradient(x, y, 0, x, y, r), k = R() < 0.5; q.addColorStop(0, k ? 'rgba(255,255,255,.35)' : 'rgba(196,192,180,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 9000; i++) { const x = R() * 1024, y = R() * 1024, r = 0.8 + Math.pow(R(), 5) * 9; g.fillStyle = `rgba(140,136,126,${0.16 + R() * 0.2})`; g.beginPath(); g.ellipse(x + r * 0.35, y + r * 0.45, r, r * (0.6 + R() * 0.4), R() * 3, 0, 7); g.fill(); g.fillStyle = R() < 0.8 ? '#fdfcf9' : '#eceae2'; g.beginPath(); g.ellipse(x, y, r, r * (0.6 + R() * 0.4), R() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const STRIPS = [[0, 430], [430, 430], [860, 164]]; // front, back and side of the bag on its pictures, 1024 across
function filmTex() { // the plastic itself: nearly clear, cloudy at the seams, dusty inside, with the zip across the top
  const W = 1024, H = 1024, [c, g] = canvas(W, H), R = Math.random; g.fillStyle = 'rgba(226,236,250,.12)'; g.fillRect(0, 0, W, H);
  for (const [x0, w] of STRIPS) {
    g.save(); g.beginPath(); g.rect(x0, 0, w, H); g.clip();
    for (let i = 0; i < 700; i++) { const y = H * (0.1 + R() * 0.3), x = x0 + R() * w, a = Math.pow(R(), 2) * (y / H) * 1.1; g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.ellipse(x, y, 1 + R() * 7, 1 + R() * 5, R() * 3, 0, 7); g.fill(); } // powder stuck to the inside
    for (let i = 0; i < 9; i++) { const y = H * (0.2 + R() * 0.16), x = x0 + R() * w, r = 26 + R() * 60, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    if (w > 200) for (const [x, d] of [[x0, 1], [x0 + w, -1]]) { const q = g.createLinearGradient(x, 0, x + d * 20, 0); q.addColorStop(0, 'rgba(240,246,255,.62)'); q.addColorStop(0.5, 'rgba(240,246,255,.22)'); q.addColorStop(1, 'rgba(240,246,255,0)'); g.fillStyle = q; g.fillRect(Math.min(x, x + d * 20), 0, 20, H); }
    g.fillStyle = 'rgba(240,246,255,.5)'; g.fillRect(x0, 0, w, 5); g.fillRect(x0, H - 16, w, 16);
    for (const [y, h, k] of [[58, 34, 'rgba(236,243,255,.34)'], [60, 7, 'rgba(255,255,255,.75)'], [69, 4, 'rgba(110,130,160,.4)'], [82, 7, 'rgba(255,255,255,.75)'], [90, 4, 'rgba(110,130,160,.4)'], [98, 9, 'rgba(214,32,44,.92)']]) { g.fillStyle = k; g.fillRect(x0, y, w, h); } // two ridges and the red line
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function creaseTex() { // wrinkles, as a map of which way the plastic leans
  const W = 512, H = 512, [c, g] = canvas(W, H), R = Math.random; g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); g.lineCap = 'round';
  const crease = (x, y, a, l, w) => { const bend = (R() - 0.5) * l * 0.5, ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l, mx = (x + ex) / 2 - Math.sin(a) * bend, my = (y + ey) / 2 + Math.cos(a) * bend; for (const [o, k] of [[0, 'rgba(255,255,255,.2)'], [w * 0.8, 'rgba(0,0,0,.2)']]) for (let q = 3; q > 0; q--) { g.strokeStyle = k; g.lineWidth = w * q / 3; g.beginPath(); g.moveTo(x + o, y + o); g.quadraticCurveTo(mx + o, my + o, ex + o, ey + o); g.stroke(); } };
  for (const [a, b] of STRIPS) {
    const x0 = a / 2, w = b / 2, m = x0 + w / 2; g.save(); g.beginPath(); g.rect(x0, 0, w, H); g.clip();
    for (let i = 0; i < 26; i++) crease(m + (R() - 0.5) * 50, 60 + R() * 40, Math.PI / 2 + (R() - 0.5) * 2.2, 50 + R() * 130, 4 + R() * 9); // pulled out from the handle
    for (let i = 0; i < 46; i++) { const l = R() < 0.5; crease(l ? x0 : x0 + w, 70 + R() * 430, l ? (R() - 0.5) * 1.2 : Math.PI + (R() - 0.5) * 1.2, 18 + R() * 60, 3 + R() * 7); } // puckers along the seams
    for (let i = 0; i < 44; i++) crease(x0 + R() * w, 130 + R() * 380, R() * 6.3, 20 + R() * 70, 2 + R() * 6); g.restore();
  }
  const d = g.getImageData(0, 0, W, H), h = new Float32Array(W * H); for (let i = 0; i < h.length; i++) h[i] = d.data[i * 4] / 255; const at = (x, y) => h[clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = (at(x - 1, y) - at(x + 1, y)) * 3.2, dy = (at(x, y + 1) - at(x, y - 1)) * 3.2, l = 1 / Math.hypot(dx, dy, 1), i = (y * W + x) * 4; d.data[i] = 127.5 + 127.5 * dx * l; d.data[i + 1] = 127.5 + 127.5 * dy * l; d.data[i + 2] = 127.5 + 127.5 * l; }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function shineTex() { // what the plastic reflects: dark, with a big bright light up to one side and smaller ones round it
  const [c, g] = canvas(256, 256); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.filter = 'blur(5px)';
  for (const [x, y, w, h, a, k] of [[78, 62, 34, 13, -0.7, 1], [186, 88, 9, 34, 0.45, 0.75], [128, 214, 46, 7, 0, 0.35], [48, 142, 6, 30, 0.1, 0.45], [160, 40, 14, 6, 0.5, 0.6]]) { g.fillStyle = `rgba(255,255,255,${k})`; g.beginPath(); g.ellipse(x, y, w, h, a, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function bagMesh(b) {
  const o = new THREE.Group(), film = bladeGeometry(b), L = LEN * b.len, add = (g, m, order) => { const q = new THREE.Mesh(g, m); q.renderOrder = order; o.add(q); };
  add(powderGeometry(b), new THREE.MeshLambertMaterial({ map: powderTex(), emissive: 0x23221f }), 0);
  add(new THREE.CylinderGeometry(R0 - 0.001, R0 * 0.8, L * 0.36, 16).translate(0, TOP - L * 0.18, 0), new THREE.MeshLambertMaterial({ color: 0xc99d61 }), 0); // the bare cane, going down into the powder
  add(film, new THREE.MeshLambertMaterial({ map: filmTex(), transparent: true, depthWrite: false }), 1);
  add(film, new THREE.MeshMatcapMaterial({ matcap: shineTex(), normalMap: creaseTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 }), 1); return o;
}
// The Scott: a longneck of Coopers Pale Ale, with a label drawn for the game, a little flatter than a real one so the ball meets the front of it.
const FLAT = 0.7, MID = -0.011; // how deep the bottle is against its width, and where its middle sits
function aleShape(b, t) {
  const H = HALF * b.w, half = mix(0.0255, H, ease((t - 0.1) / 0.3)) + 0.0016 * Math.exp(-Math.pow((t - 0.03) / 0.018, 2)) - 0.012 * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(clamp((t - 0.975) / 0.025, 0, 1), 2)))), z = x => half * FLAT * Math.sqrt(Math.max(0, 1 - Math.pow(x / half, 2)));
  const m = MID * ease((t - 0.1) / 0.3); return { half, edge: 0, y: TOP - t * LEN * b.len, face: m, front: x => m + z(x), back: x => m - z(x) };
}
function aleTex() { // everything on and in the glass: the head, bubbles, cold drops, and the label, once on the front and once on the back
  const W = 1024, H = 1664, [c, g] = canvas(W, H), R = Math.random, Y = t => t * H;
  const foam = g.createLinearGradient(0, Y(0.2), 0, Y(0.31)); foam.addColorStop(0, 'rgba(255,248,226,0)'); foam.addColorStop(0.2, 'rgba(255,248,226,.9)'); foam.addColorStop(0.75, 'rgba(255,240,205,.85)'); foam.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = foam; g.fillRect(0, Y(0.2), W, Y(0.11));
  for (let i = 0; i < 1500; i++) { const y = Y(0.21 + R() * 0.09); g.fillStyle = `rgba(${R() < 0.5 ? '255,255,250' : '214,178,110'},${0.2 + R() * 0.4})`; g.beginPath(); g.arc(R() * W, y, 1 + R() * 6, 0, 7); g.fill(); }
  for (let i = 0; i < 900; i++) { const y = Y(0.3 + R() * 0.68), r = 1 + R() * 3; g.strokeStyle = `rgba(255,238,180,${0.25 + R() * 0.5})`; g.lineWidth = 1.2; g.beginPath(); g.arc(R() * W, y, r, 0, 7); g.stroke(); }
  for (let i = 0; i < 420; i++) { const x = R() * W, y = Y(0.05 + R() * 0.93), r = 1.5 + Math.pow(R(), 3) * 7; g.fillStyle = 'rgba(40,16,2,.3)'; g.beginPath(); g.ellipse(x + 1, y + 1.5, r, r * 1.25, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(x, y, r * 0.85, r * 1.1, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.4, r * 0.28, 0, 7); g.fill(); } // cold drops on the outside
  const y0 = Y(0.5), y1 = Y(0.9), h = y1 - y0; g.fillStyle = '#f6ecd2'; g.fillRect(0, y0, W, h); g.fillStyle = '#c8922b'; g.fillRect(0, y0 + 8, W, 7); g.fillRect(0, y1 - 15, W, 7); g.fillStyle = '#0c6b3a'; g.fillRect(0, y0 + 24, W, h - 48);
  for (const m of [0, W / 2, W]) {
    g.save(); g.translate(m, (y0 + y1) / 2); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.beginPath(); g.rect(-256, -h / 2 + 24, 512, h - 48); g.clip(); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; g.fillStyle = i % 2 ? 'rgba(244,196,84,.24)' : 'rgba(244,196,84,.05)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 460, a, a + Math.PI / 20); g.fill(); }
    for (const [hx, hy] of [[-34, 206], [34, 206], [0, 218]]) for (let q = 0; q < 5; q++) for (let n = 0, N = [1, 3, 3, 2, 1][q]; n < N; n++) { g.fillStyle = (q + n) % 2 ? '#8cc152' : '#639a38'; g.beginPath(); g.ellipse(hx + (n - (N - 1) / 2) * 17, hy - 34 + q * 17, 12, 16, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(20,50,10,.45)'; g.lineWidth = 1.5; g.stroke(); } // hops
    g.fillStyle = '#f6ecd2'; g.beginPath(); g.ellipse(0, -46, 182, 200, 0, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#c8922b'; g.stroke(); g.lineWidth = 2.5; g.beginPath(); g.ellipse(0, -46, 168, 186, 0, 0, 7); g.stroke();
    g.fillStyle = '#b3241c'; g.font = 'italic 900 92px Georgia,serif'; g.fillText('Coopers', 0, -66, 318); g.fillStyle = '#c8922b'; g.fillRect(-120, -8, 240, 4); g.fillStyle = '#0c6b3a'; g.font = '800 54px Georgia,serif'; g.fillText('PALE ALE', 0, 34, 280); g.font = '700 21px system-ui,sans-serif'; g.fillStyle = '#8a6420'; g.fillText('THE SCOTT', 0, -152, 200); g.fillText('750 ML', 0, 92, 200); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function amberTex() { // how light comes through brown glass and ale: honey in the middle, nearly black round the rim
  const [c, g] = canvas(256, 256), q = g.createRadialGradient(118, 138, 6, 128, 128, 128); q.addColorStop(0, '#e09a2a'); q.addColorStop(0.45, '#b76a14'); q.addColorStop(0.75, '#733608'); q.addColorStop(0.93, '#3d1a05'); q.addColorStop(1, '#241003'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function aleMesh(b) {
  const o = new THREE.Group(), L = LEN * b.len, pts = []; for (let i = 0; i <= 60; i++) { const t = i < 44 ? i / 44 * 0.96 : 0.96 + 0.04 * (i - 44) / 16; pts.push(new THREE.Vector2(aleShape(b, t).half, -t * L)); } pts.push(new THREE.Vector2(0, -L + 0.006)); pts.reverse();
  const glass = new THREE.LatheGeometry(pts, 48), uv = glass.attributes.uv, q = glass.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 + q.getY(i) / L); glass.scale(1, 1, FLAT).translate(0, TOP, 0); for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) + MID * ease(((TOP - q.getY(i)) / L - 0.1) / 0.3));
  const add = (m, order, g = glass) => { const k = new THREE.Mesh(g, m); k.renderOrder = order; o.add(k); }; add(new THREE.MeshMatcapMaterial({ matcap: amberTex() }), 0); add(new THREE.MeshLambertMaterial({ map: aleTex(), transparent: true, depthWrite: false }), 1); add(new THREE.MeshMatcapMaterial({ matcap: shineTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 }), 1);
  const cap = new THREE.CylinderGeometry(0.0225, 0.0265, 0.013, 84, 1), v = cap.attributes.position; for (let i = 0; i < v.count; i++) if (v.getY(i) < 0) { const a = Math.atan2(v.getZ(i), v.getX(i)), k = 1 + 0.05 * Math.cos(a * 21); v.setX(i, v.getX(i) * k); v.setZ(i, v.getZ(i) * k); } cap.computeVertexNormals();
  add(new THREE.MeshPhongMaterial({ color: 0xd9a531, specular: 0xfff0c0, shininess: 60 }), 0, cap.translate(0, TOP - 0.002, 0)); return o;
}
// Weed. Each bud is a dark core wrapped in rows of little pointed pods that lean up and out, frosted at the tips, with orange hairs. list: where each bud sits and how big it is, all times r.
// tilt: how far they can lean over. leaves: [x, y, z, size, turn, lean] for whole leaves tucked in with them, seven toothed fingers each.
function weed(list, r, N, tilt = 0.3, leaves = []) { // N: pods to a bud
  const R = Math.random, parts = [], up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), d = new THREE.Vector3(), col = new THREE.Color(), Q = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4();
  const paint = (g, f) => { const q = g.attributes.position, c = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { f(q.getX(i), q.getY(i), q.getZ(i)); col.toArray(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; }, solid = g => g.index ? g.toNonIndexed() : g;
  for (const [x, y, z, s] of list) {
    M.compose(v.set(x * r, y * r, z * r), Q.setFromEuler(E.set((R() - 0.5) * 2 * tilt, R() * 6.3, (R() - 0.5) * 2 * tilt)), d.set(1, 1, 1).multiplyScalar(s * r)); const spin = R() * 6, purple = R() < 0.3, wide = t => 0.6 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * t)), 0.75) * (1.12 - 0.5 * t);
    parts.push(paint(solid(new THREE.IcosahedronGeometry(0.52, 1).scale(1, 1.6, 1)), () => col.setHex(0x3c5a18)).applyMatrix4(M));
    for (let i = 0; i < N; i++) {
      const t = clamp((i + R() - 0.5) / (N - 1), 0, 1), a = i * 2.4 + spin + (R() - 0.5) * 0.7, blade = i % 5 === 2, l = (0.56 - 0.12 * t) * (0.7 + R() * 0.6) * (blade ? 1.5 : 1), g = new THREE.ConeGeometry(0.2 * (1.15 - 0.35 * t) * (blade ? 0.55 : 1), l, 4, 2, true), q = g.attributes.position; for (let k = 0; k < q.count; k++) if (Math.abs(q.getY(k)) < l * 0.1) { q.setX(k, q.getX(k) * 1.85); q.setZ(k, q.getZ(k) * 1.85); } // a pod: fat in the middle, sharp at the end; or a thin little leaf
      const tone = R(), frost = blade ? 0 : Math.pow(R(), 2) * 0.32, top = new THREE.Color(blade ? 0x3f7a1e : tone < 0.4 ? 0x4c8a1c : tone < 0.8 ? 0x62a024 : 0x84b534); paint(g, (px, py) => { const u = clamp(py / l + 0.5, 0, 1); col.setHex(purple && tone < 0.25 ? 0x5a3a66 : 0x234410).lerp(top, Math.min(1, u * 1.7)); if (u > 0.4) col.lerp(new THREE.Color(0xf2f6dc), frost); });
      d.set(Math.cos(a) + (R() - 0.5) * 0.7, 0.5 + 1.7 * t + (R() - 0.5) * 0.5, Math.sin(a) + (R() - 0.5) * 0.7).normalize(); parts.push(solid(g.translate(0, l * 0.25, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d)).translate(Math.cos(a) * wide(t), -0.85 + 1.75 * t, Math.sin(a) * wide(t))).applyMatrix4(M));
      for (let k = 0; k < 2; k++) { // orange hairs, each one bent strip lying along the bud
        const b = a + (R() - 0.5) * 1.4, o = new THREE.Vector3(Math.cos(b), 0, Math.sin(b)), side = new THREE.Vector3(-o.z, 0, o.x), h = 0.2 + R() * 0.2, lean = (R() - 0.5) * 1.8, w = wide(t), at = (f, e, m) => o.clone().multiplyScalar(w + 0.16 + e).addScaledVector(side, lean * h * f + m).setY(-0.7 + 1.75 * t + h * f), A = at(0, 0, -0.018), B = at(0, 0, 0.018), C = at(0.6, 0.12, -0.016), D = at(0.6, 0.12, 0.016), F = at(1, 0.09, 0.05 * Math.sign(lean));
        const g = new THREE.BufferGeometry().setFromPoints([A, B, C, B, D, C, C, D, F]); g.computeVertexNormals(); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(18), 2)); const rust = R() < 0.5 ? 0xe07a22 : 0xb9561a; parts.push(paint(g, () => col.setHex(rust)).applyMatrix4(M));
      }
    }
  }
  for (const [x, y, z, s, turn, lean] of leaves) for (const [a, l] of [[0, 1], [0.6, 0.86], [-0.6, 0.86], [1.2, 0.62], [-1.2, 0.62], [1.9, 0.34], [-1.9, 0.34]]) {
    const f = new THREE.Shape(), n = 6, w = u => l * 0.135 * Math.sin(Math.PI * Math.pow(u, 0.8)); f.moveTo(0, 0); for (let i = 1; i <= n; i++) { f.lineTo(w(i / (n + 1)) * 1.25, l * (i / (n + 1) + 0.03)); f.lineTo(w(i / (n + 1)) * 0.8, l * (i / (n + 1) + 0.045)); } f.lineTo(0, l); for (let i = n; i > 0; i--) { f.lineTo(-w(i / (n + 1)) * 0.8, l * (i / (n + 1) + 0.045)); f.lineTo(-w(i / (n + 1)) * 1.25, l * (i / (n + 1) + 0.03)); }
    const g = solid(new THREE.ShapeGeometry(f)), q = g.attributes.position; paint(g, (px, py) => col.setHex(0x2f6b1f).lerp(new THREE.Color(0x6fa83a), clamp(py / l, 0, 1) * 0.7)); for (let i = 0; i < q.count; i++) q.setZ(i, -0.2 * q.getY(i) * q.getY(i) + 0.35 * Math.abs(q.getX(i))); g.computeVertexNormals();
    parts.push(g.rotateZ(a).scale(s * r, s * r, s * r).rotateX(lean).rotateY(turn).translate(x * r, y * r, z * r));
  }
  return mergeGeometries(parts);
}
// A brass cone packed with it, heaped over the rim. on: puts a piece on the end of the stem, so far along it.
function packCone(add, on, k0, r) {
  const brass = new THREE.MeshPhongMaterial({ color: 0xc99a3c, specular: 0xfff0c0, shininess: 70, side: THREE.DoubleSide });
  add(on(new THREE.CylinderGeometry(r * 0.36, r * 0.36, 0.012, 14), k0), brass, 0); add(on(new THREE.CylinderGeometry(r, r * 0.36, 0.028, 24, 1, true), k0 + 0.018), brass, 0); add(on(new THREE.TorusGeometry(r, 0.0018, 6, 26).rotateX(Math.PI / 2), k0 + 0.032), brass, 0);
  const bud = weed([[0, 0.75, 0, 0.95], [0.5, 0.3, 0.2, 0.62], [-0.45, 0.35, 0.3, 0.64], [0.05, 0.3, -0.52, 0.62], [-0.1, 0.25, 0.55, 0.55]], r, 26, 0.35, [[0.35, 0.35, 0.45, 1.5, 0.7, 0.5], [-0.4, 0.3, -0.4, 1.35, 3.9, 0.55]]);
  add(on(bud, k0 + 0.03), lam({ vertexColors: true, side: THREE.DoubleSide }), 0);
}
// The Billy: a beaker bong in green glass. A straight tube with an ice pinch, a wide foot with the water in it, and the stem and cone out of one side.
const WATER = 0.7; // how far down the water starts
function bongShape(b, t) {
  const H = HALF * b.w, lip = 0.0045 * Math.exp(-Math.pow((t - 0.012) / 0.016, 2)), pinch = 0.0055 * Math.exp(-Math.pow((t - 0.36) / 0.022, 2)), ring = 0.0026 * Math.exp(-Math.pow((t - 0.545) / 0.011, 2)), foot = 0.014 * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(clamp((t - 0.965) / 0.035, 0, 1), 2))));
  const half = mix(0.0395, H, Math.pow(clamp((t - 0.55) / 0.4, 0, 1), 1.15)) + lip - pinch + ring - foot, z = x => half * FLAT * Math.sqrt(Math.max(0, 1 - Math.pow(x / half, 2))), m = MID * 0.8;
  return { half, edge: 0, y: TOP - t * LEN * b.len, face: m, front: x => m + z(x), back: x => m - z(x) };
}
function bongTex() { // on the glass: a leaf sticker front and back, the rasta bands, and bubbles and scum in the water
  const W = 1024, H = 1664, [c, g] = canvas(W, H), R = Math.random, Y = t => t * H;
  for (const [t, h, k] of [[0.055, 0.012, '#d02a2a'], [0.069, 0.012, '#f2b91f'], [0.083, 0.012, '#1b9a48'], [0.537, 0.016, 'rgba(210,255,225,.55)']]) { g.fillStyle = k; g.fillRect(0, Y(t), W, Y(h)); }
  const scum = g.createLinearGradient(0, Y(WATER - 0.03), 0, Y(WATER + 0.02)); scum.addColorStop(0, 'rgba(120,96,40,0)'); scum.addColorStop(0.6, 'rgba(120,96,40,.45)'); scum.addColorStop(1, 'rgba(214,240,214,.25)'); g.fillStyle = scum; g.fillRect(0, Y(WATER - 0.03), W, Y(0.05));
  for (let i = 0; i < 520; i++) { const low = R() < 0.6, y = Y(low ? WATER + R() * 0.03 : WATER + 0.02 + R() * 0.26), r = 2 + Math.pow(R(), 2) * 11; g.strokeStyle = `rgba(232,255,240,${0.3 + R() * 0.5})`; g.lineWidth = 1.6; g.beginPath(); g.arc(R() * W, y, r, 0, 7); g.stroke(); }
  const leaf = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#fbfdf4'; g.beginPath(); g.arc(0, -8, 118, 0, 7); g.fill(); g.strokeStyle = '#1b7a3a'; g.lineWidth = 7; g.stroke();
    for (const [a, l] of [[0, 100], [0.62, 86], [-0.62, 86], [1.2, 62], [-1.2, 62], [1.85, 34], [-1.85, 34]]) { g.save(); g.translate(0, 34); g.rotate(a); const w = l * 0.17, n = 7; g.fillStyle = '#23913f'; g.beginPath(); g.moveTo(0, 0); for (let i = 1; i <= n; i++) { const q = i / n, k = w * Math.sin(Math.PI * Math.pow(q, 0.8)); g.lineTo(k + 3, -l * (q - 0.1)); g.lineTo(k * 0.8, -l * (q - 0.06)); } g.lineTo(0, -l); for (let i = n; i >= 1; i--) { const q = i / n, k = w * Math.sin(Math.PI * Math.pow(q, 0.8)); g.lineTo(-k * 0.8, -l * (q - 0.06)); g.lineTo(-k - 3, -l * (q - 0.1)); } g.closePath(); g.fill(); g.strokeStyle = '#0f5f27'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l * 0.94); g.stroke(); g.restore(); }
    g.strokeStyle = '#23913f'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 34); g.quadraticCurveTo(4, 58, -2, 78); g.stroke(); g.restore(); };
  for (const m of [0, W / 2, W]) { leaf(m, Y(0.215), 1.12); g.save(); g.translate(m, Y(0.455)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 88px "Arial Black",system-ui,sans-serif'; g.lineWidth = 16; g.lineJoin = 'round'; g.strokeStyle = '#0c3d1e'; g.strokeText('BILLY', 0, 0, 300); g.fillStyle = '#ffd84a'; g.fillText('BILLY', 0, 0, 300); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function bongMesh(b) {
  const o = new THREE.Group(), L = LEN * b.len, add = (g, m, order) => { const k = new THREE.Mesh(g, m); k.renderOrder = order; k.userData.inside = order > 1.2; o.add(k); }, see = (color, opacity, side = THREE.FrontSide) => new THREE.MeshLambertMaterial({ color, transparent: true, opacity, side, depthWrite: false });
  const turn = (from, k, shut) => { const p = []; if (shut) p.push(new THREE.Vector2(0, -from * L)); for (let i = 0; i <= 56; i++) { const t = from + (1 - from) * i / 56; p.push(new THREE.Vector2(Math.max(0, bongShape(b, t).half - k), -t * L + (i === 56 ? k : 0))); } p.push(new THREE.Vector2(0, -L + k)); p.reverse(); const g = new THREE.LatheGeometry(p, 36), u = g.attributes.uv, q = g.attributes.position; for (let i = 0; i < u.count; i++) u.setY(i, 1 + q.getY(i) / L); return g.scale(1, 1, FLAT).translate(0, TOP, MID * 0.8); };
  const glass = turn(0, 0), rim = (t, r) => new THREE.TorusGeometry(bongShape(b, t).half - 0.001, r, 8, 40).rotateX(Math.PI / 2).scale(1, 1, FLAT).translate(0, TOP - t * L, MID * 0.8);
  add(glass, see(0x1c7a45, 0.5, THREE.BackSide), 1.1); add(turn(WATER, 0.004, true), see(0x5f9a66, 0.72), 1.3); add(glass, see(0x35b56a, 0.34), 1.5); add(glass, new THREE.MeshLambertMaterial({ map: bongTex(), transparent: true, depthWrite: false }), 1.6); add(glass, new THREE.MeshMatcapMaterial({ matcap: shineTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 }), 1.7);
  const thick = new THREE.MeshPhongMaterial({ color: 0x2fa35c, specular: 0xffffff, shininess: 90 }); add(rim(0.012, 0.0042), thick, 0); add(rim(0.985, 0.0045), thick, 0);
  // the stem runs down through a rubber grommet into the water, and the brass cone sits on top of it
  const t0 = 0.79, s0 = bongShape(b, t0), a = new THREE.Vector3(s0.half - 0.004, s0.y, MID * 0.8), d = new THREE.Vector3(0.74, 0.67, 0).normalize(), up = new THREE.Vector3(0, 1, 0), aim = new THREE.Quaternion().setFromUnitVectors(up, d), along = (g, k) => g.applyQuaternion(aim).translate(a.x + d.x * k, a.y + d.y * k, a.z);
  add(along(new THREE.CylinderGeometry(0.0062, 0.0062, 0.135, 14), 0.002), new THREE.MeshPhongMaterial({ color: 0xa9dcbb, specular: 0xffffff, shininess: 80 }), 0); add(along(new THREE.CylinderGeometry(0.0105, 0.0125, 0.012, 18), 0.004), lam({ color: 0x17181a }), 0);
  packCone(add, along, 0.072, 0.019); return o;
}
// Hartley's Signature: a sports drink bottle turned into a bong. Clear ribbed plastic, an orange lid, blue drink left in the bottom, and a bit of garden hose out of one side with a brass cone in it. The label is drawn for the game.
const DRINK = 0.66, DEEP = 0.74, SIT = -0.012; // how far down the drink starts, how deep the bottle is against its width, and where its middle sits
function gatorShape(b, t) {
  const H = HALF * b.w, bump = (at, w) => Math.exp(-Math.pow((t - at) / w, 2)), foot = 0.016 * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(clamp((t - 0.96) / 0.04, 0, 1), 2))));
  let half = mix(0.036, H, Math.pow(ease((t - 0.085) / 0.23), 0.8)); half -= 0.0085 * (ease((t - 0.585) / 0.05) - ease((t - 0.73) / 0.06)); // the waist you grab it by
  for (const at of [0.2, 0.235, 0.27]) half -= 0.0028 * bump(at, 0.0085); for (const at of [0.63, 0.66, 0.69]) half -= 0.0022 * bump(at, 0.008); half -= 0.0026 * (bump(0.325, 0.007) + bump(0.578, 0.007)) + 0.0024 * bump(0.9, 0.009) + foot;
  const m = SIT * ease((t - 0.085) / 0.2), z = x => half * DEEP * Math.sqrt(Math.max(0, 1 - Math.pow(x / half, 2))); return { half, edge: 0, y: TOP - t * LEN * b.len, face: m, front: x => m + z(x), back: x => m - z(x) };
}
function gatorTex() { // on the plastic: smoke hanging inside, bubbles and a dirty tide line on the drink, and the label front and back
  const W = 1280, H = 1280, [c, g] = canvas(W, H), R = Math.random, Y = t => t * H;
  const smoke = g.createLinearGradient(0, Y(0.08), 0, Y(DRINK)); smoke.addColorStop(0, 'rgba(240,244,240,.12)'); smoke.addColorStop(1, 'rgba(240,244,240,.4)'); g.fillStyle = smoke; g.fillRect(0, Y(0.08), W, Y(DRINK - 0.08));
  for (let i = 0; i < 90; i++) { const x = R() * W, y = Y(0.12 + R() * 0.52), r = 30 + R() * 80, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(250,252,250,${0.08 + R() * 0.16})`); q.addColorStop(1, 'rgba(250,252,250,0)'); g.fillStyle = q; for (const k of [-W, 0, W]) { g.save(); g.translate(k, 0); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); } }
  const tide = g.createLinearGradient(0, Y(DRINK - 0.05), 0, Y(DRINK + 0.012)); tide.addColorStop(0, 'rgba(112,82,28,0)'); tide.addColorStop(0.75, 'rgba(112,82,28,.55)'); tide.addColorStop(1, 'rgba(225,244,255,.5)'); g.fillStyle = tide; g.fillRect(0, Y(DRINK - 0.05), W, Y(0.062));
  for (let i = 0; i < 430; i++) { const low = R() < 0.6, y = Y(low ? DRINK - 0.004 + R() * 0.03 : DRINK + 0.02 + R() * 0.28), r = 2 + Math.pow(R(), 2) * 9; g.fillStyle = 'rgba(220,244,255,.16)'; g.strokeStyle = `rgba(236,250,255,${0.35 + R() * 0.5})`; g.lineWidth = 1.6; g.beginPath(); g.arc(R() * W, y, r, 0, 7); g.fill(); g.stroke(); }
  const y0 = Y(0.335), y1 = Y(0.57), h = y1 - y0, m0 = (y0 + y1) / 2; const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, '#0d3f9e'); q.addColorStop(1, '#0a1f5c'); g.fillStyle = q; g.fillRect(0, y0, W, h); g.fillStyle = '#f47b20'; g.fillRect(0, y0, W, 9); g.fillRect(0, y1 - 9, W, 9);
  const bolt = (k, col) => { g.fillStyle = col; g.beginPath(); [[26, -118], [-46, 14], [-6, 14], [-28, 118], [50, -26], [8, -26]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * k, y * k)); g.closePath(); g.fill(); };
  for (const m of [0, W / 2, W]) {
    g.save(); g.translate(m, m0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.save(); g.translate(0, -34); g.font = '900 206px "Arial Black",Arial,system-ui,sans-serif'; g.fillStyle = '#ffffff'; g.fillText('G', 0, 8, 210); g.translate(12, 0); g.strokeStyle = '#0c318a'; g.lineWidth = 12; g.beginPath(); [[26, -118], [-46, 14], [-6, 14], [-28, 118], [50, -26], [8, -26]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * 0.86, y * 0.86)); g.closePath(); g.stroke(); bolt(0.86, '#f47b20'); g.restore();
    g.font = 'italic 900 56px "Arial Black",Arial,system-ui,sans-serif'; g.lineWidth = 9; g.strokeStyle = '#071640'; g.strokeText('GATORADE', 0, 102, 330); g.fillStyle = '#ffffff'; g.fillText('GATORADE', 0, 102, 330); g.restore();
  }
  for (const m of [W / 4, W * 0.75]) { g.save(); g.translate(m, m0); g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.font = '800 30px system-ui,sans-serif'; g.fillText('BLUE BOLT', 0, -40, 200); g.fillText('600 ML', 0, 0, 200); g.fillStyle = '#f47b20'; g.font = '900 34px system-ui,sans-serif'; g.fillText('HARTLEY\u2019S', 0, 50, 220); g.restore(); }
  for (const m of [0, W / 2, W]) { // signed in white marker, front and back
    g.save(); g.translate(m, Y(0.782)); g.rotate(-0.07); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 700 104px "Segoe Script","Brush Script MT","Dancing Script",cursive'; g.lineJoin = g.lineCap = 'round'; for (const [k, w] of [['rgba(6,40,96,.55)', 9], ['#ffffff', 2]]) { g.strokeStyle = k; g.lineWidth = w; g.strokeText('Hartley', 0, 0, 330); } g.fillStyle = '#ffffff'; g.fillText('Hartley', 0, 0, 330);
    for (const [k, w] of [['rgba(6,40,96,.55)', 13], ['#ffffff', 7]]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.moveTo(-150, 66); g.bezierCurveTo(-40, 40, 70, 44, 166, 50); g.bezierCurveTo(90, 56, 10, 66, -36, 84); g.stroke(); } g.restore();
  }
  for (let i = 0; i < 26; i++) { const x = R() * W, y = y0 + R() * h, l = 20 + R() * 60; g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * (R() - 0.5), Math.min(y1, y + l)); g.stroke(); } // scuffed
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function gatorMesh(b) {
  const o = new THREE.Group(), L = LEN * b.len, add = (g, m, order = 0) => { const k = new THREE.Mesh(g, m); k.renderOrder = order; k.userData.inside = order > 1.2; o.add(k); }, see = (color, opacity, side = THREE.FrontSide) => new THREE.MeshLambertMaterial({ color, transparent: true, opacity, side, depthWrite: false }), shiny = (color, shininess = 50) => new THREE.MeshPhongMaterial({ color, specular: 0x999999, shininess });
  const turn = (from, k, shut) => { // the bottle, or what's in it, spun round and then squashed a little front to back
    const p = shut ? [new THREE.Vector2(0, -from * L)] : [], N = 66, T = 28; for (let i = 0; i <= N; i++) { const t = from + (1 - from) * i / N; p.push(new THREE.Vector2(Math.max(0, gatorShape(b, t).half - k), -t * L + (i === N ? k : 0))); } p.push(new THREE.Vector2(0, -L + k)); p.reverse();
    const g = new THREE.LatheGeometry(p, T), u = g.attributes.uv, q = g.attributes.position; for (let i = 0; i < u.count; i++) { const t = -q.getY(i) / L; u.setY(i, 1 - t); q.setZ(i, q.getZ(i) * DEEP + SIT * ease((t - 0.085) / 0.2)); } g.computeVertexNormals(); const n = g.attributes.normal, P = p.length, a = new THREE.Vector3(), c = new THREE.Vector3(); for (let j = 0; j < P; j++) { a.fromBufferAttribute(n, j).add(c.fromBufferAttribute(n, T * P + j)).normalize(); n.setXYZ(j, a.x, a.y, a.z); n.setXYZ(T * P + j, a.x, a.y, a.z); } return g.translate(0, TOP, 0); // no crease where the ends meet
  };
  const skin = turn(0.07, 0); add(skin, see(0xa9c6d8, 0.3, THREE.BackSide), 1.1); add(turn(DRINK, 0.004, true), see(0x0f7fe0, 0.86), 1.3); add(skin, see(0xe4f2fa, 0.16), 1.5); add(skin, new THREE.MeshLambertMaterial({ map: gatorTex(), transparent: true, depthWrite: false }), 1.6); add(skin, new THREE.MeshMatcapMaterial({ matcap: shineTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }), 1.7);
  // the lid, ridged so you can grip it, and the ring it snapped off
  const lid = new THREE.CylinderGeometry(0.038, 0.0395, 0.034, 120, 1), v = lid.attributes.position; for (let i = 0; i < v.count; i++) { const a = Math.atan2(v.getZ(i), v.getX(i)), k = Math.hypot(v.getX(i), v.getZ(i)) > 0.01 ? 1 + 0.03 * Math.sign(Math.cos(a * 30)) : 1; v.setX(i, v.getX(i) * k); v.setZ(i, v.getZ(i) * k); } lid.computeVertexNormals(); const orange = shiny(0xf26a12, 40);
  add(lid.scale(1, 1, 0.9).translate(0, TOP - 0.013, 0), orange); add(new THREE.CylinderGeometry(0.0375, 0.0375, 0.005, 40).scale(1, 1, 0.9).translate(0, TOP - 0.0345, 0), orange);
  // garden hose, poked through a hole with a lump of putty round it, down into the drink
  const t0 = 0.79, s = gatorShape(b, t0), at = (x, y) => new THREE.Vector3(x, s.y + y, SIT), path = new THREE.CatmullRomCurve3([at(s.half - 0.055, -0.05), at(s.half - 0.004, 0), at(s.half + 0.036, 0.042), at(s.half + 0.058, 0.082)]), hose = new THREE.TubeGeometry(path, 26, 0.0088, 14), end = path.getPoint(1), d = path.getTangent(1), aim = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), on = (g, k) => g.applyQuaternion(aim).translate(end.x + d.x * k, end.y + d.y * k, end.z);
  const [hc, hg] = canvas(16, 64); hg.fillStyle = '#1f8a3c'; hg.fillRect(0, 0, 16, 64); hg.fillStyle = '#f0d43a'; hg.fillRect(0, 6, 16, 7); hg.fillRect(0, 38, 16, 7); const ht = new THREE.CanvasTexture(hc); ht.colorSpace = THREE.SRGBColorSpace; add(hose, new THREE.MeshPhongMaterial({ map: ht, specular: 0x555555, shininess: 30 }));
  const putty = new THREE.IcosahedronGeometry(0.0185, 3), w = putty.attributes.position; for (let i = 0; i < w.count; i++) { const k = 0.82 + 0.4 * lumps(w.getX(i) * 170, w.getY(i) * 170, w.getZ(i) * 170); w.setXYZ(i, w.getX(i) * k, w.getY(i) * k, w.getZ(i) * k); } putty.computeVertexNormals(); add(putty.scale(0.62, 1, 1).rotateZ(0.8).translate(s.half + 0.001, s.y + 0.004, SIT), lam({ color: 0x3f7fd0 }));
  // more of it sunk to the bottom of the drink, piled against the plastic, with crumbs drifting about above it
  const H = HALF * b.w, floor = TOP - L * 0.972, pile = [], bits = [], tucked = []; for (let i = 0; i < 17; i++) { const a = i * 2.4, ring = i < 10 ? 0.7 : i < 15 ? 0.42 : 0.1, up = i < 10 ? (i % 2 ? 0.05 : 0.95) : i < 15 ? 1.1 : 1.7; pile.push([Math.cos(a) * ring * H / 0.0155, up + Math.random() * 0.3, Math.sin(a) * ring * H * DEEP / 0.0155, 0.95 + Math.random() * 0.25]); }
  for (let i = 0; i < 6; i++) { const a = [1.25, 1.95, 4.4, 5.05, 0.1, 3.2][i]; tucked.push([Math.cos(a) * 0.74 * H / 0.0155, 1.35 + (i % 2) * 0.35, Math.sin(a) * 0.74 * H * DEEP / 0.0155, 1.75, Math.PI / 2 - a, -0.12]); }
  for (let i = 0; i < 34; i++) { const a = Math.random() * 6.3, q = 0.6 + Math.random() * 0.26, y = 0.05 + Math.pow(Math.random(), 1.6) * 0.075; bits.push(new THREE.IcosahedronGeometry(0.0011 + Math.random() * 0.0022, 0).scale(1, 0.6, 1).rotateZ(a).translate(Math.cos(a) * q * H, y, Math.sin(a) * q * H * DEEP)); }
  const buds = weed(pile, 0.0155, 34, 1.1, tucked), sunk = o => lam({ transparent: true, ...o }), drop = g => g.translate(0, floor, SIT); add(drop(buds), sunk({ vertexColors: true, color: 0xe4f2f4, side: THREE.DoubleSide }), 1.4); add(drop(mergeGeometries(bits)), sunk({ color: 0x5f9a35 }), 1.4);
  packCone(add, on, 0.002, 0.0195); return o;
}
// A puff of powder where the ball hit, left hanging in the air as the bat swings on.
function puffer() {
  const N = 70, c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  const G = new THREE.BufferGeometry(), P = new Float32Array(N * 3), V = new Float32Array(N * 3); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); const o = new THREE.Points(G, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.09, transparent: true, depthWrite: false, opacity: 0 })); o.frustumCulled = false; o.visible = false; let t = 9;
  let strong = 0.8;
  return { o, go(at, out, k, [col, a]) { t = 0; strong = a; o.material.color.set(col); o.visible = true; for (let i = 0; i < N; i++) { const s = (0.3 + Math.random() * 1.7) * k; for (let j = 0; j < 3; j++) { P[i * 3 + j] = at.getComponent(j) + (Math.random() - 0.5) * 0.04; V[i * 3 + j] = out.getComponent(j) * s + (Math.random() - 0.5) * 1.5 * k; } } G.attributes.position.needsUpdate = true; },
    update(dt) { if (!o.visible) return; t += dt; const d = Math.exp(-dt * 3.4); for (let i = 0; i < N * 3; i++) { V[i] = V[i] * d - (i % 3 === 1 ? 0.25 * dt : 0); P[i] += V[i] * dt; } G.attributes.position.needsUpdate = true; o.material.opacity = strong * Math.max(0, 1 - t / 1.5); o.material.size = 0.07 + t * 0.12; o.visible = t < 1.5; } };
}
const gripTexs = {}; const grip = bands => { // moulded chevrons, to be tinted by the grip's colour, or striped with colours of its own
  const key = String(bands || ''); if (gripTexs[key]) return gripTexs[key]; let gripTex, c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 64);
  for (let k = -1; k < 3; k++) for (const [dy, col, w] of [[0, '#8d8d8d', 11], [9, '#d6d6d6', 5]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(i * 32, k * 32 + dy + (i % 2 ? 20 : 0)); g.stroke(); }
  if (key === 'wrap') { g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#cfcfc8'; g.fillRect(0, 58, 256, 4); } // plain white tape
  else if (bands) { const H = 64 * bands.length, d = document.createElement('canvas'); d.width = 256; d.height = H; const e = d.getContext('2d'); bands.forEach((k, i) => { e.fillStyle = k; e.fillRect(0, i * 64, 256, 64); e.globalCompositeOperation = 'multiply'; e.drawImage(c, 0, i * 64); e.globalCompositeOperation = 'source-over'; }); c = d; }
  gripTex = gripTexs[key] = new THREE.CanvasTexture(c); gripTex.wrapS = gripTex.wrapT = THREE.RepeatWrapping; gripTex.repeat.set(1, bands ? 2 : 11); gripTex.colorSpace = THREE.SRGBColorSpace; gripTex.anisotropy = 4; return gripTex;
};
function handle() { // the grip, from the shoulders to a rolled rubber end
  const pts = [[R0 + 0.0012, -0.121], [R0 + 0.0014, -0.112], [0.0174, -0.1], [0.0168, -0.085], [0.0167, 0.0], [0.0168, 0.12], [0.0172, 0.15], [0.0186, 0.166], [0.0196, 0.172], [0.0196, 0.178], [0.0186, 0.1825], [0.0165, 0.1845], [0, 0.185]];
  const c = new THREE.CatmullRomCurve3(pts.slice(0, -1).map(([x, y]) => new THREE.Vector3(x, y, 0))), l = c.getPoints(48).map(p => new THREE.Vector2(p.x, p.y)); l.push(new THREE.Vector2(0, 0.185)); const g = new THREE.LatheGeometry(l, 20), u = g.attributes.uv, q = g.attributes.position; for (let i = 0; i < u.count; i++) u.setY(i, (q.getY(i) + 0.121) / 0.306); return g;
}
function collar() { return new THREE.CylinderGeometry(0.0188, 0.0204, 0.013, 20, 1, true).translate(0, -0.1095, 0); } // tape where the grip stops

// ---------- where the ball has hit ----------
// A line of white powder down the middle of the bag bat, for bag time. at(u): a point along it. left(u): how much has gone.
export function stripe(b = BATS.saturday) {
  const A = 0.4, Z = 0.74, N = 46, W = 6, mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, W, N), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8a8d90, side: THREE.DoubleSide })), P = mesh.geometry.attributes.position, z = (x, t, k) => { const s = shape(b, t); return k > 0 ? faceZ(s, x) : backZ(s, x); }, y = t => TOP - t * LEN * b.len; mesh.renderOrder = 3; mesh.frustumCulled = false; let was = '';
  const under = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 2, N), new THREE.MeshBasicMaterial({ color: 0x2c343e, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })); under.renderOrder = 2; under.frustumCulled = false; mesh.add(under);
  mesh.userData = { at: (u, k, o) => { const t = A + (Z - A) * u; return o.set(0, y(t), z(0, t, k) + 0.012 * k); }, left(u, k) { const key = u.toFixed(3) + k; if (key === was) return; was = key; const S = under.geometry.attributes.position;
    for (let j = 0; j <= N; j++) { const v = Math.max(j / N, u), t = A + (Z - A) * v, end = Math.sqrt(Math.max(0, Math.min(1, (v - u) * 22, (1 - v) * 22 + 0.02))), w = (0.0068 + 0.0016 * lumps(3, v * 40, 1)) * end; for (let i = 0; i <= W; i++) { const q = i / W * 2 - 1, x = q * w + 0.0012 * Math.sin(v * 31); P.setXYZ(j * (W + 1) + i, x, y(t), z(x, t, k) + k * (0.0012 + 0.0046 * end * (1 - q * q) * (0.7 + 0.6 * lumps(x * 500, v * 90, 2)))); } for (let i = 0; i < 3; i++) { const x = (i - 1) * (w + 0.0035 * end); S.setXYZ(j * 3 + i, x, y(t), z(x, t, k) + k * 0.0009); } }
    P.needsUpdate = S.needsUpdate = true; mesh.geometry.computeVertexNormals(); } }; return mesh;
}
export const MARKS = 24;
function smudge() { // a ball's print: a soft disc, darker round the rim, with the stitches of the seam across it
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 6, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,.62)'); q.addColorStop(0.62, 'rgba(255,255,255,.85)'); q.addColorStop(0.8, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.4})`; g.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 7, 2 + Math.random() * 3); } g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 4; g.setLineDash([5, 5]); for (const y of [57, 71]) { g.beginPath(); g.moveTo(20, y); g.lineTo(108, y); g.stroke(); }
  return new THREE.CanvasTexture(c);
}
// Where on a bat's surface a hit landed. h: x across the blade (-1 to 1), y down from the hands in metres, side: 'face', 'back' or 'edge'.
function spot(b, h, p, n) {
  const t = clamp((TOP - h.y) / (LEN * b.len), 0.06, 0.965), s = shape(b, t), x = clamp(h.x, -1, 1) * (s.half - 0.004);
  if (h.side === 'edge') { const k = Math.sign(h.x) || 1; n.set(k, 0, 0); return p.set(k * (s.half + 0.0006), s.y, s.face - s.edge / 2); }
  const f = h.side === 'back' ? backZ : faceZ, k = h.side === 'back' ? -1 : 1, d = 0.004; n.set(-(f(s, x + d) - f(s, x - d)) / (2 * d) * k, 0, k).normalize(); return p.set(x, s.y, f(s, x)).addScaledVector(n, 0.0009);
}
const lam = o => new THREE.MeshLambertMaterial(o);

// ---------- the hand ----------
// A real hand (WebXR Input Profiles, MIT, see models/HAND-LICENSE.md) closed round the handle, wearing a batting glove.
// Its own space: fingers along -y, palm facing -x, thumb towards -z. On the bat: thumb towards the blade, palm behind the hitting face.
let handParts = null;
function hand() {
  return handParts ??= new GLTFLoader().loadAsync(new URL('./models/hand.glb', import.meta.url).href).then(({ scene }) => {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), J = {}; let skin; scene.traverse(n => { if (n.isBone) J[n.name] = n; if (n.isSkinnedMesh) skin = n; }); scene.updateMatrixWorld(true);
    const at = n => V().setFromMatrixPosition(J[n].matrixWorld), turn = (n, axis, a) => { const b = J[n], q = b.getWorldQuaternion(new THREE.Quaternion()), w = b.parent.getWorldQuaternion(new THREE.Quaternion()); q.premultiply(new THREE.Quaternion().setFromAxisAngle(axis.normalize(), a)); b.quaternion.copy(w.invert().multiply(q)); scene.updateMatrixWorld(true); };
    const F = ['index', 'middle', 'ring', 'pinky'];
    // the model's bones are loose, so join each finger up first
    for (const f of [...F, 'thumb']) { const c = [f === 'thumb' ? '' : f + '-finger-metacarpal', ...(f === 'thumb' ? ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'] : [f + '-finger-phalanx-proximal', f + '-finger-phalanx-intermediate', f + '-finger-phalanx-distal', f + '-finger-tip'])].filter(Boolean); for (let i = 1; i < c.length; i++) J[c[i - 1]].attach(J[c[i]]); }
    scene.updateMatrixWorld(true);
    F.forEach((f, i) => { const k = f + '-finger-phalanx-', ax = V(0, [0.10, 0, -0.06, -0.12][i], -1); turn(k + 'proximal', ax.clone(), 0.92 + i * 0.05); turn(k + 'intermediate', ax.clone(), 1.27); turn(k + 'distal', ax.clone(), 0.85); });
    turn('thumb-metacarpal', V(0, 0, -1), 0.7); turn('thumb-phalanx-proximal', V(0, 0, -1), -0.3); turn('thumb-phalanx-distal', V(0, 0, -1), -0.85);
    const M = new THREE.Matrix4().makeBasis(V(0, 0, -1), V(-1, 0, 0), V(0, 1, 0)).multiply(new THREE.Matrix4().makeTranslation(-0.003, 0.023, -0.014));
    // bake the pose, swollen a little into a glove
    let g = skin.geometry.clone(), p = g.attributes.position; const v = V(); skin.skeleton.update(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); skin.applyBoneTransform(i, v); v.applyMatrix4(skin.matrixWorld).applyMatrix4(M); p.setXYZ(i, v.x, v.y, v.z); }
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); g = mergeVertices(g, 1e-5); p = g.attributes.position; g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * 0.0014, p.getY(i) + n.getY(i) * 0.0014, p.getZ(i) + n.getZ(i) * 0.0014);
    const white = [], blue = [], put = (list, geo) => list.push(geo.index ? geo.toNonIndexed() : geo), J2 = n => at(n).applyMatrix4(M);
    // sausage padding along the outside of each finger
    const roll = (list, a, b, out, w, t, over = 1) => { const d = b.clone().sub(a), l = d.length(), y = d.normalize(), z = out.clone().addScaledVector(y, -out.dot(y)).normalize(), x = V().crossVectors(y, z), c = new THREE.CapsuleGeometry(0.5, Math.max(0.05, l * over / t - 1), 6, 14); c.scale(w, t, t); c.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(a.clone().add(b).multiplyScalar(0.5).addScaledVector(z, 0.0095))); put(list, c); };
    F.forEach((f, i) => { const k = f + '-finger-phalanx-', q = ['proximal', 'intermediate', 'distal'].map(e => J2(k + e)).concat(J2(f + '-finger-tip')), w = i === 3 ? 0.0165 : 0.019;
      for (let e = 0; e < 3; e++) { const a = q[e], b = q[e + 1], mid = a.clone().add(b).multiplyScalar(0.5), out = V(mid.x, 0, mid.z), h = a.clone().lerp(b, 0.5); if (e === 0) { roll(white, a.clone().lerp(b, 0.04), h, out, w, 0.0135, 1.05); roll(blue, h, b.clone().lerp(a, 0.02), out, w, 0.0135, 1.05); } else roll(white, a.clone().lerp(b, 0.12), b, out, w, 0.0125, 0.95); } });
    { const t = ['metacarpal', 'phalanx-proximal', 'phalanx-distal', 'tip'].map(e => J2('thumb-' + (e === 'tip' ? 'tip' : e))); for (const [a, b, l] of [[1, 2, blue], [2, 3, white]]) { const m = t[a].clone().add(t[b]).multiplyScalar(0.5); roll(l, t[a], t[b], V(m.x, 0, m.z), 0.021, 0.014, 1.1); } }
    F.forEach((f, i) => { if (i === 3) return; const a = J2(f + '-finger-metacarpal'), b = J2(f + '-finger-phalanx-proximal'); roll(white, a.clone().lerp(b, 0.3), a.clone().lerp(b, 0.93), V(-0.25, 0, -1), 0.021, 0.0155, 1); });
    // elastic wristband and cuff, following the forearm up and back
    const wr = J2('wrist'), dir = V(-0.86, 0.5, -0.02).normalize(), basis = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir), band = (list, pts) => { const c = new THREE.LatheGeometry(pts.map(([R, y]) => new THREE.Vector2(R, y)), 28); c.scale(0.82, 1, 1.06); c.applyQuaternion(basis); c.translate(wr.x, wr.y, wr.z); put(list, c); };
    band(white, [[0.0285, -0.014], [0.0325, -0.008], [0.033, 0.0], [0.032, 0.008]]); band(blue, [[0.032, 0.007], [0.0345, 0.01], [0.0345, 0.03], [0.032, 0.033]]);
    band(white, [[0.032, 0.032], [0.036, 0.036], [0.039, 0.05], [0.041, 0.068], [0.0405, 0.0725], [0.038, 0.074], [0.036, 0.07], [0.034, 0.05], [0.001, 0.045]]);
    const leather = (c, sh) => new THREE.MeshPhongMaterial({ color: c, specular: 0x2a2a2a, shininess: sh }), strip = l => { const m = mergeGeometries(l.map(x => { x.deleteAttribute('uv'); return x; })); return m; };
    return [[g, leather(0xe9e7e0, 12)], [strip(white), leather(0xf7f7f4, 22)], [strip(blue), leather(0x1f4fd1, 26)]];
  });
}

// Every bat in the game that looks the same shares one picture: they are eight megabytes each. alone: for a photo, thrown away straight after.
const skins = {}, skinOf = (id, alone) => { if (alone) return Object.assign(skin(BATS[id]), { userData: { alone } }); const had = skins[id]?.deref(); if (had) return had; const t = skin(BATS[id]); skins[id] = new WeakRef(t); return t; };
export function buildBat(onShow = false, alone = false) { // onShow: a floating display bat, which casts no shadow
  const bat = new THREE.Group(), blade = new THREE.Group(), stem = new THREE.Mesh(handle(), new THREE.MeshPhongMaterial({ color: 0xe23b4a, map: grip(), specular: 0x222222, shininess: 14 })); bat.add(blade, stem, new THREE.Mesh(collar(), lam({ color: 0x17181c })));
  const gloves = new THREE.Group(); bat.add(gloves);
  hand().then(parts => parts.forEach(([g, m]) => { const o = new THREE.Mesh(g, m); o.castShadow = !onShow; o.frustumCulled = false; gloves.add(o); })).catch(e => console.warn('No hand', e));
  const made = {}; let now = '', prints = null, ring = null, hits = [], glow = 0, puff = null;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), p = new THREE.Vector3(), n = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1), S = new THREE.Vector3(), tint = new THREE.Color(), roll = new THREE.Quaternion();
  // The prints are there from the start, with none showing: made at the first hit, they stopped the picture just as you hit it.
  const inky = () => { if (prints) return;
      prints = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ map: smudge(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), MARKS); prints.frustumCulled = false; prints.renderOrder = 2; prints.setColorAt(0, tint.set(0xffffff)); prints.count = 0;
      ring = new THREE.Mesh(new THREE.RingGeometry(0.43, 0.5, 40), new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); ring.renderOrder = 3; ring.frustumCulled = false; bat.add(prints, ring);
  }; if (!onShow) inky();
  const draw = () => { if (!prints) return; hits.forEach((h, i) => { spot(BATS[now], h, p, n); Q.setFromUnitVectors(z, n).multiply(roll.setFromAxisAngle(z, h.roll)); const d = h.size, old = 1 - (hits.length - 1 - i) / MARKS * 0.55; S.set(h.side === 'edge' ? Math.min(d, BATS[now].edge * 0.8) : d, d, 1); prints.setMatrixAt(i, M.compose(p, Q, S)); prints.setColorAt(i, tint.set(h.red ? 0xa3161c : 0x5a5f78).lerp(new THREE.Color(h.red ? 0xb5835a : 0xb49a6e), 1 - old)); }); prints.count = hits.length; prints.instanceMatrix.needsUpdate = true; if (prints.instanceColor) prints.instanceColor.needsUpdate = true; };
  bat.userData = { blade, gloves, get hits() { return hits; }, set(id) {
    if (!BATS[id]) id = 'classic'; if (now === id) return; const old = made[now]; if (old?.userData.wood) { delete made[now]; old.geometry.dispose(); old.material.map.dispose(); old.material.dispose(); } now = id; const b = BATS[id]; // the last one is not kept: trying them all on used to fill the headset up
    made[id] ??= b.bag ? bagMesh(b) : b.ale ? aleMesh(b) : b.gator ? gatorMesh(b) : b.bong ? bongMesh(b) : b.plastic || b.plank || b.snag || b.thong ? sillyMesh(b) : Object.assign(new THREE.Mesh(bladeGeometry(b), new THREE.MeshPhongMaterial({ map: skinOf(id, alone), specular: 0x3a342a, shininess: 30 })), { userData: { wood: true } }); blade.clear(); blade.add(made[id]); stem.material.color.set(b.grip); stem.material.map = grip(b.bands);
    bat.traverse(o => { if (o !== prints && o !== ring) { o.castShadow = !onShow && !o.userData.inside; o.frustumCulled = false; } }); draw();
  },
  // Leave the ball's print where it struck, with a ring round the newest one for a few seconds.
  mark(h) {
    inky(); if (BATS[now].puff) { let top = bat; while (top.parent) top = top.parent; puff ??= puffer(); if (puff.o.parent !== top) top.add(puff.o); spot(BATS[now], h, p, n); bat.updateWorldMatrix(true, false); const a = bat.localToWorld(p.clone()); puff.go(a, bat.localToWorld(p.clone().add(n)).sub(a), 0.6 + clamp((h.speed || 10) / 30, 0, 1), BATS[now].puff); }
    hits.push({ roll: Math.random() * 3.1, size: 0.034 + 0.018 * clamp((h.speed || 10) / 30, 0, 1), ...h }); if (hits.length > MARKS) hits.shift(); draw();
    spot(BATS[now], h, p, n); ring.position.copy(p).addScaledVector(n, 0.0012); ring.quaternion.setFromUnitVectors(z, n); ring.material.color.set(h.quality > 0.82 ? 0x4dff9a : h.quality > 0.55 ? 0xffd23c : 0xff6a4d); glow = 6;
  },
  clean() { hits = []; glow = 0; if (prints) prints.count = 0; if (ring) ring.visible = false; },
  update(dt) { puff?.update(dt); if (!ring) return; glow = Math.max(0, glow - dt); ring.visible = glow > 0; ring.material.opacity = Math.min(1, glow); const k = 0.062 + 0.03 * Math.exp(-(6 - glow) * 7); ring.scale.set(k, k, 1); } };
  bat.userData.set('classic'); return bat;
}
