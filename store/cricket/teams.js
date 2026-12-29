// The teams. Every one has its own colours, its own eleven and its own sort of bowling. The clubs and all of the players are made up.
import { STYLES } from './physics.js';

// [shirt, pants, trim, cap], what they are like, three bowlers they always have, and the eleven in batting order (the last five do most of the bowling)
const CLUB = { // 20 of them, from the smallest to the best: seven in the village league, seven in the city league and six in the state league
  'Meat Pie United': [[0xb3241c, 0xd8a24a, 0xffe08a, 0x8a5a1c], 'Slow through the air, and hot in the middle.', 'flight,darts,off', 'Barry Crustworth,Gaz Gravely,Damo Saucell,Trev Mincely,Shorty Pasterfield,Wally Hotham-Pye,Bazza Flakes,Dutchy Ovenden,Robbo Pepperell,Chook Peasgood,Big Kev Lidd'],
  'Creek Bed Yabbies': [[0x3f6fae, 0x7a5a3a, 0xf0a060, 0x2a4a75], 'They hide in the mud, then they nip you.', 'finger,medium,cutter', 'Davo Clawson,Lenny Muddle,Pete Pondworth,Squizzy Nettel,Hamish Traplin,Jaxon Billings-Low,Spud Creekmore,Tim Netterby,Ozzie Pincher,Reuben Siltman,Gav Dampier'],
  'Tin Shed Terriers': [[0xf3ead8, 0x7a4a28, 0x7a4a28, 0x5c3519], 'Small, brown and white, and they never let go.', 'medium,off,cutter', 'Rex Barkley,Scout Fetcham,Buster Wagstaff,Alfie Kennel,Monty Digby,Ralph Leeder,Archie Biscoe,Toby Snapes,Jasper Howell-Pugh,Frankie Collar,Bones Maddigan'],
  'Paddock Bulls': [[0x7a2b1d, 0xe7d9b8, 0xe7d9b8, 0x54190f], 'Head down, run in, and knock the fence over.', 'fast,medium,darts', 'Angus Hornby,Merv Gatesworth,Clancy Trough,Buck Haywood,Tommo Fencott,Lyle Stockman-Bray,Hughie Paddon,Bruce Bellower,Colt Ringland,Digby Furrow,Norm Bullivant'],
  'Galah Hill': [[0xf07aa8, 0x8b929c, 0x5d646e, 0x6d747e], 'Loud, silly, and hard to pick.', 'mystery,medium,flight', 'Pinky Sayers,Dan Crestwell,Robbo Squire,Milo Featherby,Jai Perchard,Ollie Nestor,Tex Cackett,Benji Roost,Gil Wingate-Lowe,Nat Beakley,Harvey Plume'],
  'Lighthouse Gulls': [[0xe9f1f7, 0x1f3d66, 0xd9412f, 0x1f3d66], 'They pinch your chips and your wickets.', 'leftswing,flight,medium', 'Skip Beaconsfell,Corey Gullan,Morris Pierpoint,Dermot Foghorne,Alby Chipperton,Sandy Wharfe,Lionel Gannet-Hay,Jono Seabright,Percy Lampard-Rowe,Struan Buoyd,Ernie Squall'],
  'Outback Emus': [[0x9a7b4f, 0x6f5634, 0x2b6b3f, 0x2b4a30], 'They run in all day and never get tired.', 'fast,cutter,off', 'Bluey Harkness,Colby Drayne,Mick Tanami,Shane Oodnall,Darcy Finke,Lenny Coward,Wade Birdsell,Troy Marree,Jock Hallett,Digger Pask,Clancy Rudd'],
  'Ironbark Miners': [[0x34363c, 0x222429, 0xff8a1f, 0x17181c], 'Heavy balls that hit the bat hard.', 'seam,express,medium', 'Rusty Pickworth,Garth Oreton,Dougie Shaftoe,Con Vassilaki,Nev Tippett,Ashley Coalbrook,Stan Drillham,Billy Stopes,Kev Undermine,Mal Rockliff-Jones,Barney Slagg'],
  'River Tigers': [[0xf07c1c, 0x23211f, 0x23211f, 0x23211f], 'Slow left-armers who never miss.', 'finger,leftwrist,cutter', 'Arjun Tamhane,Sajid Barua,Rohan Mirpuri,Kabir Selwyn,Tanvir Hoque,Pranav Iyengar-Shaw,Nabil Sorker,Ishan Dhole,Mahir Kundal,Vihaan Rupra,Joy Talukar'],
  'Salt Pan Scorpions': [[0x202225, 0x202225, 0xb6f02c, 0x0f1012], 'A sting in the tail: yorker after yorker.', 'death,quick,fast', 'Rafi Stinger,Cruz Barbado,Leon Drysdale-Orr,Emil Sandoz,Hector Pinzer,Santi Whitepan,Marco Scuttle,Arlo Venner,Diego Crusty,Kane Sidewell,Tino Tayle'],
  'Harbour Kings': [[0x0f7f9c, 0x0b5f78, 0xf2c94c, 0x083c4d], 'Swing it both ways off the sea breeze.', 'swing,leftswing,off', 'Dane Mortlock,Gus Ferriby,Lachie Dunmore,Haroon Vasey,Pete Culloden,Eli Marchbank,Vik Sarangan,Bo Trelawn,Hugo Stannard,Mac Oduya,Reg Pinder'],
  'Highland Bears': [[0x5a3a22, 0x432a18, 0xe9d3a4, 0x2e1c0f], 'Big units who bang it in short.', 'fast,seam,darts', 'Angus Strathy,Fergus Mowatt,Callan Dunrae,Struan Keir,Lewis Abernock,Hamish Torrance,Blair Lochley,Gregor Fyvie,Ross Tulloch,Magnus Orrin,Craig Balfron'],
  'Reef Sharks': [[0x16b8a6, 0x0d3c4a, 0xffffff, 0x0d3c4a], 'Left-armers who smell blood.', 'leftfast,leftswing,leg', 'Kai Finlayson,Tama Coralwood,Jonah Ripley,Manu Tidewell,Brock Lagoona,Seth Harpoole,Levi Undertow,Noa Salter,Finlay Gillard,Reef Anders,Bruce Jawson'],
  'Midnight Owls': [[0x16245c, 0x0e173c, 0xc7b8ff, 0x0a1029], 'Best under lights, when the ball moves.', 'swing,mystery,seam', 'Edgar Nightley,Silas Duskin,Lucian Moor,Teddy Hoothe,Ivo Darkwell,Perry Twilight,Callum Starkie,Ambrose Shade,Winston Eclair,Dorian Lampley,Otto Moonie'],
  'Northern Comets': [[0x4b2e9e, 0x37217a, 0x7fe3ff, 0x27175a], 'Seam it off a good length all day.', 'seam,cutter,finger', 'Alfie Thornby,Joss Heckmond,Nikhil Barwal,Ewan Skelding,Harry Ostler,Reece Dunford,Tariq Holme,Callum Birtwell,Jude Ackroyd,Sam Whinfell,Ned Garsdale'],
  'Desert Foxes': [[0xe08a2c, 0xb96a1a, 0x4a2408, 0x7a3f0e], 'Spin from both ends, and plenty of tricks.', 'mystery,quick,leg', 'Zayd Marwani,Omar Quillan,Bilal Tashkar,Faris Hadlow,Rashid Amberley,Karim Doost,Idris Sallow,Nadeem Farrar,Jalal Voss,Sami Rookwood,Hamza Dunestan'],
  'Volcano Vipers': [[0x7ac52a, 0x2a4d12, 0xff5a1f, 0x1f3a0d], 'Balls that spit and bite off the pitch.', 'quick,leftwrist,express', 'Ash Magmar,Rocco Lavelle,Zeke Fangwell,Cinder Boyle,Dante Smoulder,Blaise Ventris,Jett Hisslop,Igor Craterby,Vesper Coyle,Pablo Scaldwell,Slade Venmore'],
  'Redback City': [[0xd32b3a, 0x1d1a20, 0x1d1a20, 0x7c1720], 'Quick, mean, and always at your toes.', 'fast,death,medium', 'Jarrah Colt,Wes Tillbrook,Noah Garrity,Aman Sidhal,Clem Rusk,Toby Whelan,Ziggy Mbeki-Lane,Dale Corrigan,Rhys Banyard,Kit Osmond,Vince Lomas'],
  'Island Storm': [[0x8a1f3f, 0x6c1530, 0xffc93c, 0x4d0e22], 'The fastest bowlers of any club.', 'express,leftfast,flight', 'Delroy Hamblin,Kemar Fontaine,Andre Whitlock,Jaden St Clare,Marlon Pryce-Bell,Tyrell Augustine,Devon Laroche,Shai Beckles,Romario Finch,Curtis Merrow,Winston Dacre'],
  'Iron City Rhinos': [[0xaab2bd, 0x3b424d, 0xe23b4a, 0x3b424d], 'The champions. Pace all day and no smiles.', 'express,seam,leftwrist', 'Magnus Steele-Orr,Viktor Anvilson,Lars Girdwood,Kofi Hammond-Ray,Brett Foundry,Dimitri Rivetts,Joel Smelter,Axel Ingotby,Corbin Plateau,Nash Boltwood,Titus Forgeham'],
};
const COUNTRY = {
  Australia: [[0xffcd1c, 0x1d7a3e, 0x1d7a3e, 0x14532d], 'Fast, fierce, and they hate losing.', 'express,leftfast,leg', 'Lachlan Orrwood,Jye Tamworthy,Mitch Corbould,Bailey Strand-Hughes,Cooper Wanganeen-Roe,Riley Dunnart,Heath Yarrick,Declan Pyneham,Angus Brumfield,Ty Kingscote,Jack Mulwarra'],
  England: [[0x1e4fb0, 0x163c88, 0xe03a3e, 0x10295e], 'Swing, swing and more swing.', 'swing,seam,off', 'Rupert Hathersage,Ollie Pembrey,Will Tattershaw,Jamie Colefax,Freddie Usk,George Wetherall,Toby Lindqvist-Hall,Adil Bransby,Charlie Ormskirk,Luke Threlkeld,Barnaby Stoke'],
  India: [[0x2a86ea, 0x1f68bb, 0xff8a1f, 0x174a86], 'Spin that turns a mile, and a quick at the death.', 'leg,finger,death', 'Aarav Deshmane,Karthik Vellore,Nikhil Rathwar,Samar Chaudhuri-Rao,Devansh Kolte,Raghav Menonath,Ishaan Purkar,Tejas Bhandary,Yuvan Sareen,Aniket Gokhre,Mohit Lakshar'],
  'New Zealand': [[0x17191d, 0x17191d, 0xd6dde4, 0x0b0c0e], 'They seam it, and they catch everything.', 'seam,leftswing,flight', 'Tane Whakatu,Josh Aldermoor,Finn Papariki,Hemi Rotorangi,Caleb Southgrove,Matiu Oakden,Ryan Fernleigh,Sione Vailahi,Blake Milfordson,Ethan Takapo,Wiremu Hollis'],
  'South Africa': [[0x1b7a45, 0x125a32, 0xffc42e, 0x0d3f23], 'Tall quicks with steep bounce.', 'fast,express,darts', 'Pieter Vanderholt,Kagi Nkosane,Ruan Oosterveld,Sipho Dlaminge,Hennie Strydmeer,Luthando Mbeko,Christo Bruwerman,Themba Zwelakhe,Werner Kleinhout,Anrich Bosveld,Lungi Mokwane'],
  'West Indies': [[0x7d1230, 0x5f0c23, 0xffc93c, 0x42071a], 'Raw pace, then a laugh.', 'express,fast,mystery', 'Shamar Bellegarde,Kieron Toussainte,Javon Pilgrimson,Akeem Lashleigh,Rovell Cumbermack,Nkosi Drakesmith,Oshane Fairwood,Alzari Mapperson,Jomel Tobagan,Kemroy Sealyard,Raheem Holderby'],
  Pakistan: [[0x0f6b3c, 0x9fd8a8, 0xbdf0c0, 0x07401f], 'Late swing and toe-crushing yorkers.', 'leftfast,death,quick', 'Hamid Qureshan,Fawad Lodhian,Asim Baloshi,Saad Mirzada,Usman Khattari,Imad Sialvi,Danish Rawalan,Zohaib Gilani-Shah,Haris Peshawi,Naseer Afridan,Waleed Junaidi'],
  'Sri Lanka': [[0x1b3a94, 0x142b70, 0xffc42e, 0x0d1d4e], 'Mystery spin you cannot pick.', 'mystery,off,cutter', 'Dinuk Perathne,Kasun Weerathilaka,Pathum Jayalath-Silva,Charith Gunawella,Sadeera Ranatissa,Dasun Hettikanda,Wanuja Kumarage,Maheesh Dissanaka,Lahiru Pathirage,Nuwan Senarath,Asitha Bandarage'],
  Bangladesh: [[0x0b6a55, 0x084d3d, 0xe5383b, 0x053528], 'Slow, sticky, and hard to get away.', 'finger,cutter,off', 'Tamim Rahatul,Litun Sarkeria,Najmul Hossan-Roy,Towhid Kabiraj,Mushfiq Alamgiri,Afif Chowdhar,Mehidy Talukder-Khan,Rishad Moinul,Taskin Barishal,Shoriful Nadvi,Ebadot Sylheti'],
  Afghanistan: [[0x1466d8, 0xc52f34, 0xe8433f, 0x0c3a7d], 'Fast leg spin that skids on.', 'quick,mystery,leftfast', 'Rahman Kunduzai,Ibrahim Laghmani,Sediq Ataland,Najib Paktiar,Gulbadin Wardaki,Azmat Helmandi,Karim Jananzai,Noor Khostai,Fazal Logarwal,Naveen Zazaid,Mujeeb Nangarkhel'],
  Ireland: [[0x35b56a, 0x1c2f5e, 0x1c2f5e, 0x1c2f5e], 'Never beaten until the last ball.', 'medium,seam,leftwrist', 'Paddy Kilgarran,Conor Ballymoor,Cillian Dunleary,Harry Tullamoor,Lorcan Fennessy,Declan Roscrea,Mark Adarnell,Barry Clonmell,Eoin Craigavane,Josh Portrane,Niall Drumlish'],
  Zimbabwe: [[0xe0262f, 0xb71c25, 0xffd23c, 0x3a0c10], 'Bowl straight, and wait for you to miss.', 'medium,off,swing', 'Tendai Mutasari,Craig Umfoli,Sean Gwerudze,Wessly Chivhuna,Sikandar Matopo,Ryan Bulawa,Clive Madzimure,Brandon Karibah,Blessing Muzarabwe,Richard Ngaravani,Tino Masvingwe'],
};
const word = (c, k = 1) => '#' + [16, 8, 0].map(s => Math.min(255, Math.round((c >> s & 255) * k)).toString(16).padStart(2, '0')).join('');
const light = c => (0.3 * (c >> 16 & 255) + 0.59 * (c >> 8 & 255) + 0.11 * (c & 255)) / 255;
const apart = (a, b) => Math.hypot((a >> 16 & 255) - (b >> 16 & 255), (a >> 8 & 255) - (b >> 8 & 255), (a & 255) - (b & 255));
const make = (all, land) => Object.fromEntries(Object.entries(all).map(([n, [[shirt, pants, trim, cap], line, bowl, eleven]]) => [n, { n, land, line, bowl: bowl.split(','), eleven, look: { shirt, pants, trim, cap, sponsor: land ? n.toUpperCase() : n.split(' ').at(-1).toUpperCase() } }]));
export const HOMES = { Australia: 'mcg', England: 'lords', India: 'eden', 'New Zealand': 'alps', 'South Africa': 'table', 'West Indies': 'palm', Pakistan: 'lahore', 'Sri Lanka': 'fort', Bangladesh: 'delta', Afghanistan: 'kite', Ireland: 'emerald', Zimbabwe: 'baobab' }; // where each country plays
export const INFO = { ...make(CLUB, false), ...make(COUNTRY, true) }, CLUBS = Object.keys(CLUB), NATIONS = Object.keys(COUNTRY), LEAGUES = [CLUBS.slice(0, 7), CLUBS.slice(7, 14), CLUBS.slice(14)];

// Careers used to start against real towns. A season already under way keeps them, in a club's colours.
const TOWN = { Carrieton: 'Highland Bears', Peterborough: 'Ironbark Miners', Jamestown: 'Northern Comets', Booleroo: 'Harbour Kings', Wilmington: 'Island Storm', Quorn: 'River Tigers', Hawker: 'Outback Emus', Melrose: 'Volcano Vipers', Burra: 'Galah Hill', Cradock: 'Tin Shed Terriers' };
export const team = n => INFO[n] || INFO[TOWN[n]] || null;
export const bowlers = n => team(n)?.bowl.map(k => STYLES[k].name) || [];
// Five bowlers for an innings: their three, and two more who change every match. Quick and slow take turns as far as they can.
export function attackOf(n, spare, r = Math.random) {
  const t = team(n); if (!t) return null; const own = [...t.bowl], more = spare.filter(k => !own.includes(k)).slice(0, 5 - own.length), all = [...own, ...more], pace = all.filter(k => STYLES[k].kind === 'pace'), spin = all.filter(k => STYLES[k].kind === 'spin'), out = [];
  if (r() < 0.5) pace.reverse(); while (pace.length || spin.length) { if (pace.length) out.push(pace.shift()); if (spin.length) out.push(spin.shift()); } return out;
}

// ---------- colours ----------
const DARK = 0x10142a, ink = c => light(c) > 0.55 ? '#161b33' : '#ffffff';
const shirtOf = q => ({ ...q, ink: apart(q.shirt, q.trim) > 170 ? word(q.trim) : ink(q.shirt) });
const away = q => { const c = light(q.shirt) > 0.55 ? q.pants : 0xeceff4; return { ...q, shirt: c, pants: light(q.shirt) > 0.55 ? q.shirt : q.pants, trim: apart(c, q.trim) > 90 ? q.trim : q.shirt }; }; // when both sides would look the same
const whites = q => { const c = light(q.cap) > 0.5 ? DARK : q.cap; return { shirt: 0xfffdf4, pants: 0xfffdf4, trim: light(q.shirt) > 0.7 ? c : q.shirt, cap: c, ink: word(c) }; };
const kept = new Map();
// What the two sides wear. you, foe: names, or nothing for the plain blue and red. The same pair always gives the same objects, so it is cheap to ask.
export function kitsFor(you, foe, white, plain) {
  const key = `${you}|${foe}|${!!white}`; if (kept.has(key)) return kept.get(key);
  const a = team(you)?.look, b = team(foe)?.look, k = {}; if (white) { k.you = a ? whites(a) : plain.white.you; k.foe = b ? whites(b) : plain.white.foe; }
  else { k.you = a ? shirtOf(a) : plain.colour.you; k.foe = b ? shirtOf(b) : plain.colour.foe; if (apart(k.you.shirt, k.foe.shirt) < 95) { if (b) k.foe = shirtOf(away(b)); else k.foe = { ...k.foe, shirt: 0xf2c230, pants: 0xd3a21a, trim: 0x2a1016, ink: '#2a1016' }; } }
  if (kept.size > 80) kept.clear(); kept.set(key, k); return k;
}
const strip = n => { const q = team(n)?.look; if (!q) return null; const c = light(q.shirt) > 0.5 && light(q.pants) < 0.5 ? q.pants : q.shirt; return word(c, light(c) > 0.42 ? 0.42 / light(c) : 1); }, num = w => parseInt(w.slice(1), 16);
export const barsFor = (you, foe) => { const a = strip(you) || '#1f4fd1', b = strip(foe) || '#c0263a', q = c => apart(num(a), num(c)) > 60; return { you: a, foe: q(b) ? b : q('#c0263a') ? '#c0263a' : '#1f4fd1' }; }; // the scoreboard's colours: dark enough for white writing, and never both the same

// A shirt, drawn for the menus.
export function drawShirt(g, q, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.lineJoin = 'round'; const path = () => { g.beginPath(); g.moveTo(32, 8); g.quadraticCurveTo(50, 22, 68, 8); g.lineTo(98, 26); g.lineTo(86, 50); g.lineTo(75, 44); g.lineTo(75, 95); g.lineTo(25, 95); g.lineTo(25, 44); g.lineTo(14, 50); g.lineTo(2, 26); g.closePath(); };
  path(); g.fillStyle = word(q.shirt); g.fill(); g.save(); path(); g.clip(); g.fillStyle = word(q.trim); g.fillRect(0, 60, 100, 9); g.beginPath(); g.moveTo(2, 26); g.lineTo(14, 50); g.lineTo(20, 47); g.lineTo(8, 22); g.fill(); g.beginPath(); g.moveTo(98, 26); g.lineTo(86, 50); g.lineTo(80, 47); g.lineTo(92, 22); g.fill(); g.fillStyle = word(q.pants); g.fillRect(25, 84, 50, 11); g.restore();
  path(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.stroke(); g.beginPath(); g.moveTo(32, 8); g.quadraticCurveTo(50, 22, 68, 8); g.strokeStyle = word(q.trim); g.lineWidth = 5; g.stroke(); g.restore();
}

// The page: which side you play for, and who you play.
export function teamPage(o) { // o: { you(), foe(), set(which, name), plain, back, paused }
  let who = 'foe', land = false;
  return Object.assign(d => {
    const { g, text, btn, MW } = d, now = who === 'you' ? o.you() : o.foe(), first = who === 'you' ? ['', 'Your team'] : ['', land ? 'Any country' : 'Any club'], q = n => team(n)?.look || o.plain.colour[who];
    text('Teams', 44, 60, 56, '#fff', 400, 900); text('Every team has its own colours, players and bowlers', 1396, 62, 30, '#c9d4f4', 900, 600, 'right');
    [['you', 'You play for', o.you() || 'Your team', o.you()], ['foe', 'You play against', o.foe() === '*' ? 'Any country' : o.foe() || 'Any club', o.foe()]].forEach(([k, l, n, id], i) => { const x = 44 + i * 683, on = who === k; btn(x, 130, 669, 98, '', on, () => { who = k; }, 0, 1); d.last().label = l; drawShirt(g, team(id)?.look || o.plain.colour[k], x + 16, 136, 86); text(l, x + 122, 156, 26, on ? '#3a4568' : '#9fb0e2', 520, 700); text(n, x + 122, 200, 44, on ? '#0b1638' : '#fff', 530, 900); });
    [['Clubs', false], ['Countries', true]].forEach(([l, v], i) => btn(44 + i * 683, 238, 669, 54, l, land === v, () => { land = v; }, 0, 32));
    const list = [first, ...(land ? NATIONS : CLUBS).map(n => [n, n])], cols = 7, W = (MW - 88 - 10 * (cols - 1)) / cols, H = 146;
    list.forEach(([id, l], i) => { const key = !id && who === 'foe' && land ? '*' : id, x = 44 + (i % cols) * (W + 10), y = 302 + Math.floor(i / cols) * (H + 10), on = now === key; btn(x, y, W, H, '', on, () => o.set(who, key), 0, 1); d.last().label = l; const ask = !id && who === 'foe'; const w = l.split(' '), two = w.length > 1 ? [w.slice(0, -1).join(' '), w.at(-1)] : [l], col = on ? '#0b1638' : '#fff'; if (ask) text('?', x + W / 2, y + 44, 64, on ? col : '#ffc93c', 90, 900, 'center'); else drawShirt(g, q(id), x + W / 2 - 38, y + 7, 76); two.forEach((q, j) => text(q, x + W / 2, y + (two.length > 1 ? 101 + j * 27 : 114), 26, col, W - 12, 800, 'center')); });
    const t = team(now); text(t ? t.line : who === 'you' ? 'Your own side, in blue.' : now === '*' ? 'A different country every match.' : 'A different club every match.', 44, 790, 30, '#ffc93c', 720, 700); if (t) text(`Bowlers: ${bowlers(now).join(', ')}`, 1396, 790, 27, '#c9d4f4', 620, 600, 'right');
    btn(44, 828, MW - 88, 92, 'Done', 0, o.back, 1, 44);
  }, { ask: k => { who = k; land = !!team(k === 'you' ? o.you() : o.foe())?.land || o.foe() === '*' && k === 'foe'; } });
}
