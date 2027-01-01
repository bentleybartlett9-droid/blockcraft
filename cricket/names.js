// Made-up players: each club gets a few new ones every season, so you are not forever reading the same names.
const FIRST = 'Ace Alby Angus Archer Banjo Baz Beau Billy Blue Bodie Brodie Bruno Buck Cal Chase Clancy Clem Cooper Dash Deano Denny Digger Drew Eddie Fergus Flynn Gibbo Gus Hank Harvey Hugo Iggy Jarrah Jedda Jimbo Jock Joss Kade Kip Knox Lachie Lenny Lockie Macca Mako Milo Monty Murph Ned Nate Ollie Otto Paddy Parker Quinn Rafe Remy Rocco Rory Rusty Sandy Seb Shep Sonny Spud Tarkyn Tex Toby Tyke Vinnie Wade Wally Woody Xavi Yoshi Zac Zeb'.split(' ');
const LAST = 'Applegarth Bancroft-Lee Billabine Blackwattle Bottlebrush Brindlecombe Cobbleton Crakenthorp Dampwell Drinkwater Dunnart Eversprig Fairweather Featherby Fernsby Gumtreeson Hackleford Halfpenny Hoppleton Ironside Jolliffe Kettlewell Kingfisher Lamington Larrikin Loxwood Mallee Marrowby Mudlark Nettleship Oakenfull Paddick Pardalote Pennyfeather Pobblebonk Quandong Quickfall Ramsbottom Saltbush Scattergood Shearwater Snodgrass Spindlewood Stockyard Tanglewood Thistlethwaite Tumbleweed Underhay Verandah Wagtail Whipbird Wigglesworth Windlass Yabsley'.split(' ');
export function newFaces(list, key) {
  let h = 7; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const out = [...list], roll = n => { h = (h * 1103515245 + 12345) >>> 0; return (h >>> 16) % n; };
  for (const i of [1, 6, 9]) if (i < out.length) out[i] = `${FIRST[roll(FIRST.length)]} ${LAST[roll(LAST.length)]}`;
  return out;
}
