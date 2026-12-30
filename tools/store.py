#!/usr/bin/env python3
"""Makes the copy for the headset shop, in store/. The games on the web are not touched.
  python3 tools/store.py
All seven sports and the main menu go in, with every file they need, so it plays with no internet.
Real grounds, brands and clubs get made-up names here. If one is left anywhere, it stops and says where."""
import glob, hashlib, json, os, re, shutil, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT); OUT = 'store'
NAME, SHORT = 'Shed Sports', 'Shed Sports'; GAMES = ['hub', 'cricket', 'bowling', 'tennis', 'baseball', 'tabletennis', 'darts', 'bowls']
CONTACT = 'https://github.com/bentleybartlett9-droid/blockcraft/issues'

# (file, what it says on the web, what it says here). Each one must be there, or the build stops: that way a change on the web cannot slip through.
SWAP = [
    ('sports/edition.js', 'STORE = false', 'STORE = true'),
    ('hub/index.html', '<link rel="manifest" href="./app.json"><script type="module" src="./install.js"></script>\n', ''), # it has its own way of being installed
    ('cricket/index.html', 'https://github.com/bentleybartlett9-droid/blockcraft/blob/main/cricket/sounds/CREDITS.md', '../credits.html'),
    *[('cricket/grounds.js', a, b) for a, b in [
        ("name: 'MCG', city: 'Melbourne'", "name: 'The Great Southern', city: 'Big Smoke'"), ("name: 'SCG'", "name: 'Harbour Ground'"), ("city: 'Sydney'", "city: 'Harbour City'"), ("name: 'Adelaide Oval', city: 'Adelaide'", "name: 'Cathedral Oval', city: 'Cathedral City'"),
        ("name: 'The Gabba', city: 'Brisbane'", "name: 'The Furnace', city: 'Rivertown'"), ("name: 'Bellerive Oval', city: 'Hobart'", "name: 'River Oval', city: 'Rivermouth'"), ("name: 'Perth Stadium', city: 'Perth'", "name: 'The Cauldron', city: 'Westport'"),
        ("name: 'Eden Gardens', city: 'Kolkata'", "name: 'Garden of Noise', city: 'Bay City'"), ("name: \"Lord's\", city: 'London'", "name: 'The Old Slope', city: 'Old Town'"), ("SCG peaked sails; Adelaide's curved white shells", 'peaked sails, or curved white shells')]],
    *[('cricket/formats.js', f"foe: '{a}'", f"foe: '{b}'") for a, b in [('Hobart', 'Rivermouth'), ('Adelaide', 'Cathedral City'), ('Sydney', 'Harbour City'), ('Brisbane', 'Rivertown'), ('Perth', 'Westport'), ('Kolkata', 'Bay City'), ('London', 'Old Town'), ('Melbourne', 'Big Smoke')]],
    ('cricket/scenery.js', 'The old Adelaide board', 'The old board'),
    ('cricket/bats.js', "name: 'The Thong', blurb: 'A very big thong. What a slap.'", "name: 'The Flip-Flop', blurb: 'A very big flip-flop. What a slap.'"),
    ('cricket/bats.js', "name: 'Gay Nichols', blurb: 'Loud, proud and big in the middle.'", "name: 'Rainbow Bat', blurb: 'Bright, loud and big in the middle.'"), ('cricket/bats.js', 'GAY NICHOLS', 'RAINBOW'),
    ('cricket/bats.js', 'A longneck of Coopers Pale Ale.', 'A longneck of pale ale.'), ('cricket/bats.js', "g.fillText('Coopers', 0", "g.fillText('Longneck', 0"), ('cricket/bats.js', 'a longneck of Coopers Pale', 'a longneck of pale'),
    ('cricket/bats.js', '#0c6b3a', '#1d3f7a'), ('cricket/bats.js', '#b3241c', '#b85a12'), ('cricket/bats.js', 'grip: 0x1f8a4c', 'grip: 0x24508f'),
    ('cricket/bats.js', 'Gatorade bottle bong, hose and all.', 'Sports drink bottle bong, hose and all.'), ('cricket/bats.js', "'GATORADE'", "'GUZZLER'"), ('cricket/bats.js', "g.fillText('G', 0, 8, 210)", "g.fillText('H', 0, 8, 210)"), ('cricket/bats.js', "'BLUE BOLT'", "'BLUE STUFF'"), ('cricket/bats.js', "g.strokeStyle = '#0c318a'; g.lineWidth = 12;", "g.strokeStyle = 'rgba(0,0,0,0)';"), ('cricket/bats.js', " bolt(0.86, '#f47b20');", ''),
    ('cricket/bats.js', 'A bag of coke on a cricket bat handle.', 'A bag of white powder on a cricket bat handle.'), ('cricket/epic.js', "'An esky'", "'An ice box'"),
    ('cricket/scenery.js', "'GO BLUES'", "'GO TEAM'"), ('cricket/scenery.js', "'REDS ARMY'", "'LOUD MOB'"), ('cricket/scenery.js', "'BAY 13'", "'ROW ZED'"), ('sports/rooms.js', "'UP THE PIES'", "'UP THE EMUS'"),
    ('cricket/tarrant.js', 'Loves bags on a Saturday night. Short king.', 'Can never find his kit bag. Short king.'),
]
EVERY = [('KOOKA COLA', 'KOOKA FIZZ'), ('BILLABONG BANK', 'WATERHOLE BANK'), ('ORROROO CRICKET CLUB', 'COUNTRY CRICKET CLUB'), ('ORROROO TENNIS CLUB', 'COUNTRY TENNIS CLUB'), ('Open this page in your Quest browser to play in VR, or play on this screen.', 'Play it on your headset, or right here on this screen.')]
BANNED = r"\bMCG\b|\bSCG\b|Gabba\b|Bellerive|Adelaide|Sydney|Brisbane|\bPerth\b|Hobart|Melbourne|Kolkata|Eden Gardens|\bLord'?s\b|\bM\.?C\.?G\b|Coopers|Gatorade|Gay |GAY |Nichols\b|KOOKA COLA|BILLABONG|Kookaburra|Coca|Wimbledon|\bIPL\b|\bICC\b|Slazenger|Wilson|Adidas|Nike|jsdelivr|\bcoke\b|'An esky|GO BLUES|REDS ARMY|BAY 13|UP THE PIES|Barmy|Baggy Green|Big Bash|The Ashes|Hawk-Eye|Red Bull|Middle Stump|Head Pin Lanes"

def text(f): return f.endswith(('.js', '.html', '.json', '.md', '.css'))
def lib(tmp):
    """three.js and peerjs, from npm, kept with the game."""
    have = os.path.join(tempfile.gettempdir(), 'shop-lib'); os.makedirs(have, exist_ok=True)
    for p in ('three@0.160.0', 'peerjs@1.5.4'):
        d = os.path.join(have, p)
        if not os.path.exists(d + '/package'): os.makedirs(d, exist_ok=True); f = subprocess.run(['npm', 'pack', '--silent', p], cwd=d, capture_output=True, text=True, check=True).stdout.strip().split('\n')[-1]; subprocess.run(['tar', 'xzf', f], cwd=d, check=True)
    three, peer = (os.path.join(have, p, 'package') for p in ('three@0.160.0', 'peerjs@1.5.4')); L = tmp + '/lib'; os.makedirs(L + '/three/addons')
    shutil.copy(three + '/build/three.module.min.js', L + '/three/three.js'); shutil.copy(three + '/LICENSE', L + '/three/LICENSE'); shutil.copy(peer + '/dist/peerjs.min.js', L + '/peerjs.min.js'); shutil.copy(peer + '/LICENSE', L + '/peerjs-LICENSE')
    todo = sorted({m for f in glob.glob(tmp + '/**/*.js', recursive=True) for m in re.findall(r"from 'three/addons/([^']+)'", open(f, encoding='utf8', errors='ignore').read())}); done = set()
    while todo:
        a = todo.pop()
        if a in done: continue
        done.add(a); src = open(f'{three}/examples/jsm/{a}').read(); os.makedirs(os.path.dirname(f'{L}/three/addons/{a}'), exist_ok=True); open(f'{L}/three/addons/{a}', 'w').write(src)
        todo += [os.path.normpath(os.path.join(os.path.dirname(a), m)) for m in re.findall(r"from '(\.[^']+)'", src)]
def voices(tmp):
    """The commentators, without the lines that name real grounds."""
    at = tmp + '/cricket/sounds/calls'; idx = json.load(open(at + '.json')); old = open(at + '.bin', 'rb').read(); new = json.load(open('tools/shop.json')) if os.path.exists('tools/shop.json') else {}; nb = open('tools/shop.bin', 'rb').read() if new else b''
    sys.path.insert(0, 'tools'); import commentary; out, data = {}, b''
    for k, cs in idx.items():
        src, blob = (new[k], nb) if k in new else (cs, old)
        if k in commentary.SHOP and k not in new: continue
        for a, n, t in src: out.setdefault(k, []).append([len(data), n, t]); data += blob[a:a + n]
    json.dump(out, open(at + '.json', 'w'), separators=(',', ':')); open(at + '.bin', 'wb').write(data); return len(new)

START = """// Every page in the shop's copy runs this: keep the game on the headset, and go straight in when it was opened from its own icon.
const app = 'getDigitalGoodsService' in window || new URLSearchParams(location.search).has('app'); let granted = false; navigator.xr?.addEventListener?.('sessiongranted', () => { granted = window.shedGranted = true; });
const sw = navigator.serviceWorker, tell = (done, all) => { window.__kept = { done, all }; dispatchEvent(new Event('kept')); };
if (sw) { if (sw.controller) tell(1, 1); sw.addEventListener('message', e => { if (e.data?.kept) tell(...e.data.kept); }); sw.register(new URL('../sw.js', import.meta.url)).catch(() => { /* it still plays, with internet */ }); }
if (app) { const t0 = performance.now(), go = () => { const b = document.getElementById('vr'), s = document.getElementById('start'); if (granted && s?.hidden) return; if (!s || s.hidden || granted && performance.now() - t0 < 8000) return setTimeout(go, 60); if (!b || b.hidden || b.disabled) { if (performance.now() - t0 < 60000) setTimeout(go, 60); return; } b.click(); }; go(); }
"""
SW = """// Keeps every file of the game on the headset, so it plays with no internet. Made by tools/store.py.
// Each file is kept once, under a mark made from what is in it. A new version only fetches the files that changed, and touches nothing else, so it never gets in the way of a game.
const V = '%s', FILES = %s, NAME = 'shed-files', HERE = new URL('./', location).href, tag = h => HERE + '~' + h;
const say = async m => { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(m); }, nap = t => new Promise(r => setTimeout(r, t));
self.addEventListener('install', e => e.waitUntil((async () => {
  const now = await caches.open(NAME), got = new Set((await now.keys()).map(r => r.url)), first = !got.size, olds = await Promise.all((await caches.keys()).filter(n => n.startsWith('shed-') && n !== NAME).map(n => caches.open(n))), L = Object.entries(FILES), all = L.reduce((a, [, [, n]]) => a + n, 0); let done = 0, at = 0, told = 0;
  const one = async () => { while (at < L.length) { const [f, [h, n]] = L[at++], t = tag(h);
    if (!got.has(t)) { let r = null; for (const c of olds) r ??= await c.match(t); if (!r) { r = await fetch(new Request(HERE + f + '?' + h, { cache: 'no-cache' })); if (!r.ok) throw Error(f + ' ' + r.status); } await now.put(t, new Response(await r.blob(), { headers: { 'content-type': r.headers.get('content-type') || '' } })); got.add(t); if (!first) await nap(30); }
    done += n; if (done - told > all / 60 || done === all) { told = done; say({ kept: [done, all] }); } } };
  await Promise.all((first ? [1, 2, 3, 4] : [1]).map(one)); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const n of await caches.keys()) if (n.startsWith('shed-') && n !== NAME) await caches.delete(n); const c = await caches.open(NAME), want = new Set(Object.values(FILES).map(([h]) => tag(h))); for (const r of await c.keys()) if (!want.has(r.url)) await c.delete(r); await self.clients.claim(); say({ kept: [1, 1] }); })()));
let box = null; self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(HERE)) return; let k = decodeURIComponent((u.origin + u.pathname).slice(HERE.length)); if (!k || k.endsWith('/')) k += 'index.html'; const f = FILES[k]; if (!f) return;
  e.respondWith((async () => await (await (box ??= caches.open(NAME))).match(tag(f[0])) || fetch(e.request))()); });
"""
CSS = "body{margin:0;background:#1a120b;color:#f3e9da;font:18px/1.6 system-ui,sans-serif}main{max-width:44rem;margin:auto;padding:40px 20px 80px}h1{font-size:2.4rem;line-height:1.1;color:#ffc93c}h2{margin-top:2em;color:#ffc93c}a{color:#ffd977}img{width:100%;border-radius:12px}.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}.b{display:inline-block;background:#ffc93c;color:#241500;padding:14px 26px;border-radius:10px;font-weight:800;text-decoration:none}"
def page(title, body): return f'<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>{title}</title>\n<link rel="manifest" href="./manifest.json">\n<link rel="icon" href="./icons/192.png">\n<style>{CSS}</style>\n</head>\n<body><main>\n{body}\n<p><a href="./">Home</a> · <a href="./privacy.html">Privacy</a> · <a href="./support.html">Help</a> · <a href="./credits.html">Credits</a></p>\n</main></body>\n</html>\n'
def pages(tmp):
    w = lambda f, s: open(f'{tmp}/{f}', 'w').write(s)
    w('index.html', page(NAME, f'<h1><img src="./hub/logo.webp" alt="{NAME}" width="1024" height="663" style="width:min(420px,80vw);height:auto;border-radius:0"></h1>\n<p>Cricket, bowling, tennis, baseball, table tennis, darts and lawn bowls, in one shed. Made for headsets. Plays without internet.</p>\n<p><a class="b" href="./hub/">Play</a></p>\n<div class="g">' + ''.join(f'<img src="./hub/pics/{g}.webp" alt="{g}" loading="lazy">' for g in GAMES[1:]) + '</div>\n<p>For adults. Some of the jokes are about drugs, drink and smoking.</p>'))
    w('privacy.html', page(f'{NAME}: privacy', f"""<h1>Privacy</h1>
<p>This is the privacy policy for {NAME}.</p>
<h2>What is kept</h2><p>Player names you type in, your settings, saved matches and records. They are kept on your headset. They are not sent to us, and we cannot see them. There are no ads, no accounts and no tracking.</p>
<h2>Playing with other people</h2><p>If you choose to play online, your headset connects to the other player's headset. To set that up, a public service called PeerJS passes on the connection details, which include your internet address. The other player gets your moves and, when you join a friend with a code, the player name you typed. We do not store any of it. If you never play online, nothing is sent.</p>
<h2>Your movements</h2><p>The game uses where your headset and controllers are to play the sport. In an online match, the other headset gets those positions so it can draw you. They are not recorded by us.</p>
<h2>Copies of your saves</h2><p>If you ask for a copy of your saves, it goes in your headset's Downloads, or straight to another headset you type the code into. The code works once, for ten minutes. We never get a copy.</p>
<h2>The microphone and camera</h2><p>The game does not use them.</p>
<h2>Getting the game</h2><p>The game's files come from GitHub Pages, which, like any website, sees the internet address that asks for them. See <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub's privacy statement</a>.</p>
<h2>Deleting it</h2><p>To delete one player, use the player list in the game. To delete everything, uninstall the game or clear its data in your headset's settings. As nothing is kept by us, there is nothing else to delete.</p>
<h2>Children</h2><p>The game is for adults. It is not made for children, and we do not knowingly collect anything from them.</p>
<h2>Asking us</h2><p>Questions: <a href="{CONTACT}">write to us here</a>.</p>"""))
    w('support.html', page(f'{NAME}: help', f"""<h1>Help</h1>
<h2>Tell us about a problem</h2><p>Something broken, or another player's name or behaviour that is not OK? <a href="{CONTACT}">Write to us here</a>. Say which sport, and what happened.</p>
<h2>Common questions</h2>
<p><b>The aim feels off.</b> Hold the Meta button to face the front again.</p><p><b>I turn by myself.</b> Your thumbstick may be drifting. Open Settings and change how the stick turns you.</p><p><b>Does it need internet?</b> Only the first time, while it saves itself to the headset, and to play with somebody on another headset.</p><p><b>How much space?</b> Two metres each way is best for swinging. Darts and bowling need less.</p>"""))
    lic = lambda f, t: f'<h2>{t}</h2>\n<pre style="white-space:pre-wrap;font-size:13px">' + open(f, encoding='utf8').read().replace('&', '&amp;').replace('<', '&lt;') + '</pre>'
    w('credits.html', page(f'{NAME}: credits', '<h1>Credits</h1>' + ''.join(lic(tmp + '/' + f, t) for f, t in [('cricket/sounds/CREDITS.md', 'Cricket sounds and voices'), ('sports/sounds/CREDITS.md', 'Other sounds'), ('sports/music/CREDITS.md', 'Music'), ('bowling/sounds/CREDITS.md', 'Bowling sounds'), ('cricket/models/ROCKETBOX-LICENSE.md', 'People: Microsoft Rocketbox'), ('cricket/models/HAND-LICENSE.md', 'Hands'), ('bowling/vendor/RAPIER-LICENSE', 'Ten-pin physics: Rapier'), ('lib/three/LICENSE', '3D: three.js'), ('lib/peerjs-LICENSE', 'Online play: PeerJS')])))
    json.dump({'id': './hub/', 'name': NAME, 'short_name': SHORT, 'description': 'Seven sports for your headset.', 'start_url': './hub/', 'scope': './', 'display': 'standalone', 'orientation': 'landscape', 'background_color': '#1a120b', 'theme_color': '#1a120b', 'icons': [{'src': f'./icons/{n}.png', 'sizes': f'{n}x{n}', 'type': 'image/png', 'purpose': p} for n in (192, 512) for p in ('any', 'maskable')]}, open(tmp + '/manifest.json', 'w'), indent=1)

def bundle(tmp):
    """One file of code for each sport in place of sixty: a headset opens one big file much quicker than many small ones."""
    at = os.path.join(os.path.expanduser('~'), '.cache', 'shop-esbuild')
    if not os.path.exists(at + '/node_modules/esbuild'): os.makedirs(at, exist_ok=True); subprocess.run(['npm', 'i', '--silent', '--prefix', at, 'esbuild@0.25.0'], check=True, capture_output=True)
    subprocess.run(['node', 'tools/preload.mjs', at + '/node_modules/esbuild/lib/main.js', *GAMES], check=True, capture_output=True) # the browser's copy
    subprocess.run(['node', 'tools/one.mjs', at + '/node_modules/esbuild/lib/main.js', os.path.abspath(tmp), *GAMES], check=True, env={**os.environ, 'ONE': os.path.abspath('one')}) # all of them in one page, on a test link with saves of its own
    subprocess.run(['node', 'tools/one.mjs', at + '/node_modules/esbuild/lib/main.js', os.path.abspath(tmp), *GAMES], check=True) # and the same in the app
    subprocess.run(['node', 'tools/bundle.mjs', at + '/node_modules/esbuild/lib/main.js', os.path.abspath(tmp), *GAMES], check=True)
    os.rename(tmp + '/hub/index.html', tmp + '/hub/page.html'); os.rename(tmp + '/one/shell.html', tmp + '/hub/index.html') # the app opens at hub/: that is the one page now. The old menu is what it falls back on

def main():
    tmp = tempfile.mkdtemp(); skip = shutil.ignore_patterns('*.test.mjs', '*.rules.json', 'app.json', 'install.js')
    for g in GAMES + ['sports']: shutil.copytree(g, f'{tmp}/{g}', ignore=skip)
    shutil.copytree('tools/icons', tmp + '/icons'); bad = []
    def edit(f, fn): p = f'{tmp}/{f}'; s = open(p, encoding='utf8').read(); open(p, 'w', encoding='utf8').write(fn(s))
    for f, a, b in SWAP:
        def one(s): n = s.count(a); (n or bad.append(f'{f}: cannot find {a}')); return s.replace(a, b)
        edit(f, one)
    files = [os.path.relpath(f, tmp) for f in glob.glob(tmp + '/**/*', recursive=True) if os.path.isfile(f) and '/vendor/' not in f]
    for a, b in EVERY:
        n = 0
        for f in files:
            if f.endswith('.js'):
                s = open(f'{tmp}/{f}', encoding='utf8').read()
                if a in s: n += 1; open(f'{tmp}/{f}', 'w', encoding='utf8').write(s.replace(a, b))
        if not n: bad.append(f'nowhere: {a}')
    lib(tmp); edit('cricket/net.js', lambda s: s.replace("'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'", "new URL('../lib/peerjs.min.js', import.meta.url).href"))
    for g in GAMES: edit(f'{g}/index.html', lambda s: re.sub(r'https://cdn\.jsdelivr\.net/npm/three@0\.160\.0/examples/jsm/', '../lib/three/addons/', re.sub(r'https://cdn\.jsdelivr\.net/npm/three@0\.160\.0/build/three\.module\.js', '../lib/three/three.js', s)).replace('<title>', '<link rel="manifest" href="../manifest.json">\n<link rel="icon" href="../icons/192.png">\n<title>', 1).replace('</head>', '<script type="module" src="../lib/start.js"></script>\n</head>', 1))
    open(tmp + '/lib/start.js', 'w').write(START); spoken = voices(tmp); pages(tmp)
    for f in sorted(glob.glob(tmp + '/**/*', recursive=True)):
        if os.path.isfile(f) and text(f) and '/vendor/' not in f and '/lib/three/' not in f:
            for i, l in enumerate(open(f, encoding='utf8'), 1):
                for m in re.finditer(BANNED, l): bad.append(f'{os.path.relpath(f, tmp)}:{i}: {l[max(0, m.start() - 30):m.end() + 30].strip()}')
    if bad: print('NOT MADE. Fix these first:', *bad, sep='\n  '); sys.exit(1)
    bundle(tmp); files = sorted(os.path.relpath(f, tmp) for f in glob.glob(tmp + '/**/*', recursive=True) if os.path.isfile(f)); L = {f: [hashlib.sha256(open(f'{tmp}/{f}', 'rb').read()).hexdigest()[:12], os.path.getsize(f'{tmp}/{f}')] for f in files if not f.endswith('.md')}
    v = hashlib.sha256(json.dumps(L).encode()).hexdigest()[:10]; open(tmp + '/sw.js', 'w').write(SW % (v, json.dumps(L, separators=(',', ':'))))
    if os.path.exists(OUT): shutil.rmtree(OUT)
    shutil.copytree(tmp, OUT); shutil.rmtree(tmp); print(f'{OUT}/ {v}: {len(L)} files, {sum(n for _, n in L.values()) / 1e6:.1f} MB, {spoken} new ground calls')
if __name__ == '__main__': main()
