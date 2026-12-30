// Puts all the code of each sport into one small file, for the headset shop's copy. Called by tools/store.py: node bundle.mjs <esbuild> <folder> <sport>...
// Files find their sounds and pictures from where they are themselves, so that is written into each one before they are put together.
import { pathToFileURL } from 'node:url'; import fs from 'node:fs'; import path from 'node:path';
const [, , lib, root, ...games] = process.argv, esbuild = (await import(pathToFileURL(lib).href)).default, used = new Set();
for (const g of games) {
  const page = `${root}/${g}/index.html`; let html = fs.readFileSync(page, 'utf8');
  const r = await esbuild.build({ entryPoints: [`${root}/${g}/game.js`], outfile: `${root}/${g}/game.min.js`, bundle: true, format: 'esm', target: 'es2022', minify: true, charset: 'utf8', legalComments: 'eof', metafile: true, logLevel: 'error', plugins: [{ name: 'shed', setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: root + '/lib/three/three.js' })); b.onResolve({ filter: /^three\/addons\// }, a => ({ path: root + '/lib/three/addons/' + a.path.slice(13) }));
    b.onLoad({ filter: /\.m?js$/ }, a => { const s = fs.readFileSync(a.path, 'utf8'); return { loader: 'js', contents: s.includes('import.meta.url') ? s.replaceAll('import.meta.url', `new URL(${JSON.stringify(path.relative(`${root}/${g}`, a.path).replaceAll('\\', '/'))}, import.meta.url).href`) : s }; });
  } }] });
  for (const f of Object.keys(r.metafile.inputs)) used.add(path.resolve(f)); const n = html.split('src="./game.js"').length; if (n !== 2) throw Error(`${g}: no game.js in the page`);
  fs.writeFileSync(page, html.replace('src="./game.js"', 'src="./game.min.js"').replace(/<!-- files -->[\s\S]*?<!-- \/files -->\n/, '').replace(/<script type="importmap">[\s\S]*?<\/script>\n?/, ''));
}
for (const f of used) if (f.startsWith(path.resolve(root)) && f.endsWith('.js')) fs.rmSync(f); // nobody asks for these any more
