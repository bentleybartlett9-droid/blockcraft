// People (and dogs) with a look all of their own. Everybody else is one of the regulars.
import * as Tarrant from './tarrant.js';
import * as Louis from './louis.js';
export const STARS = { tarrant: Tarrant, louis: Louis };
export const starOf = kind => STARS[String(kind).replace(/bat$/, '')] || null;
