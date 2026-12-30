// Lists every code file a sport needs in its page, so the browser asks for them all at once and not one after another. Called by tools/store.py: node preload.mjs <esbuild> <sport>...
import { pathToFileURL } from 'node:url'; import fs from 'node:fs'; import path from 'node:path';
const [, , lib, ...games] = process.argv, esbuild = (await import(pathToFileURL(lib).href)).default;
for (const g of games) {
  const r = await esbuild.build({ entryPoints: [`${g}/game.js`], bundle: true, write: false, format: 'esm', target: 'es2022', metafile: true, logLevel: 'error', external: ['three', 'three/addons/*', 'https://*'], outdir: 'x' }), page = `${g}/index.html`, s = fs.readFileSync(page, 'utf8').replace(/<!-- files -->[\s\S]*?<!-- \/files -->\n/, '');
  const list = Object.keys(r.metafile.inputs).filter(f => f.endsWith('.js') || f.endsWith('.mjs')).map(f => { const q = path.relative(g, f).replaceAll('\\', '/'); return `<link rel="modulepreload" href="${q.startsWith('.') ? q : './' + q}">`; });
  const at = s.indexOf('<script type="module" src="./game.js">'); if (at < 0) throw Error(g + ': no game.js in the page'); const out = s.slice(0, at) + `<!-- files -->\n${list.join('\n')}\n<!-- /files -->\n` + s.slice(at); if (out !== fs.readFileSync(page, 'utf8')) fs.writeFileSync(page, out); console.log(g, list.length);
}
