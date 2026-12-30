// Makes store/one/: the whole headset app in one page. Called by tools/store.py after bundle.mjs's copy of the files is ready: node one.mjs <esbuild> <folder> <sport>...
import { pathToFileURL } from 'node:url'; import fs from 'node:fs'; import path from 'node:path';
const [, , lib, root, ...games] = process.argv, esbuild = (await import(pathToFileURL(lib).href)).default, out = process.env.ONE || `${root}/one`; fs.mkdirSync(out, { recursive: true });
await esbuild.build({ entryPoints: [`${root}/lib/three/three.js`], outfile: `${out}/three.js`, bundle: true, format: 'esm', target: 'es2022', minify: true, charset: 'utf8', legalComments: 'eof', logLevel: 'error' });
await esbuild.build({ entryPoints: [new URL('./one/one.js', import.meta.url).pathname], outfile: `${out}/one.js`, bundle: false, format: 'esm', target: 'es2022', minify: true, charset: 'utf8', logLevel: 'error' });
for (const g of games) {
  const r = await esbuild.build({ entryPoints: [`${root}/${g}/game.js`], bundle: true, write: false, format: 'esm', target: 'es2022', minify: true, charset: 'utf8', legalComments: 'none', logLevel: 'error', plugins: [{ name: 'shed', setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'shared' })); b.onLoad({ filter: /.*/, namespace: 'shared' }, () => ({ contents: 'module.exports = SHED_T;', loader: 'js' })); b.onResolve({ filter: /^three\/addons\// }, a => ({ path: root + '/lib/three/addons/' + a.path.slice(13) }));
    b.onLoad({ filter: /\.m?js$/, namespace: 'file' }, a => { const s = fs.readFileSync(a.path, 'utf8'); return { loader: 'js', contents: s.includes('import.meta.url') ? s.replaceAll('import.meta.url', `new URL(${JSON.stringify(path.relative(`${root}/${g}`, a.path).replaceAll('\\', '/'))}, SHED_AT).href`) : s }; });
  } }] });
  const code = r.outputFiles[0].text.replace(/export\s*\{[^}]*\};?\s*$/, ''); if (/^\s*(import|export)[\s{*]/m.test(code) || code.includes('import.meta')) throw Error(`${g}: something is still imported`);
  fs.writeFileSync(`${out}/${g}.js`, `export default async function({T:SHED_T,at:SHED_AT,setTimeout,clearTimeout,setInterval,clearInterval,requestAnimationFrame,cancelAnimationFrame,localStorage,sessionStorage,indexedDB}){${code}\n}\n`);
}
const css = fs.readFileSync(`${root}/hub/index.html`, 'utf8'), manifest = css.match(/<link rel="manifest"[^>]*>/)?.[0] || '';
const shell = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<title>Shed Sports</title>\n${process.env.ONE ? '<meta name="robots" content="noindex">' : manifest}\n<style>html,body{margin:0;background:#0a0e17}</style>\n${process.env.ONE ? '' : '<script type="module" src="../lib/start.js"></script>\n'}<script type="module" src="./one.js"></script>\n</head>\n<body></body>\n</html>\n`;
if (process.env.ONE) fs.writeFileSync(`${out}/index.html`, shell);
else fs.writeFileSync(`${out}/shell.html`, shell.replace('<script type="module" src="./one.js"></script>', "<script type=\"module\">import('../one/one.js').catch(() => location.replace('./page.html' + location.search))</script>")); // store.py makes this the menu's page, and keeps the old one as page.html
