// On a headset, one small page stays open the whole time and holds on to VR. The main menu and the sports are swapped inside it, in a frame. Changing the page itself in the middle of VR can bring the headset's browser down.
// The first script in every index.html puts this page up. sports/trip.js is the other side of it.
(() => {
  const W = window, frame = document.getElementById('game'), shed = W.shed = { s: null, old: () => { try { localStorage.shedPlain = Date.now(); } catch { /* private window */ } } };
  const VS = 'attribute vec2 p;uniform mat4 P,V,M;uniform vec4 r;varying vec2 u;void main(){u=p*.5+.5;gl_Position=P*V*M*vec4(r.xy+p*r.zw,0.,1.);}', FS = 'precision mediump float;uniform sampler2D t;uniform vec4 c;varying vec2 u;void main(){if(c.a>0.){float d=length(u-.5);if(d>.5)discard;gl_FragColor=vec4(c.rgb*c.a,1.);}else gl_FragColor=texture2D(t,vec2(u.x,1.-u.y));}';
  let ear = [], turns = new Set(), sign = null, mine = false, waiting = []; const raw = (s, k) => XRSession.prototype[k].bind(s);
  // ---------- the loading sign ----------
  const make = s => {
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { xrCompatible: true, antialias: false, depth: false, stencil: false }); if (!gl) throw Error('no graphics');
    const pr = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(k); gl.shaderSource(h, src); gl.compileShader(h); gl.attachShader(pr, h); } gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const q = { s, gl, canvas, u: Object.fromEntries(['P', 'V', 'M', 'r', 'c'].map(n => [n, gl.getUniformLocation(pr, n)])), layer: new XRWebGLLayer(s, gl, { antialias: false, depth: false, framebufferScaleFactor: 0.7 }), space: null, where: null, n: 0 };
    canvas.addEventListener('webglcontextlost', () => { if (sign === q) sign = null; }); raw(s, 'requestReferenceSpace')('local').then(v => { q.space = v; }, () => {}); return q;
  };
  const write = name => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), gl = sign.gl; g.fillStyle = '#0a0e17'; g.fillRect(0, 0, 1024, 512); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '800 120px system-ui, sans-serif'; g.fillText(name, 512, 220, 960); g.fillStyle = '#b6bfd0'; g.font = '600 48px system-ui, sans-serif'; g.fillText('Loading', 512, 310); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); };
  const draw = (t, f) => {
    const q = sign; if (!mine || !q || q.s !== shed.s) { q && (q.on = false); return; } raw(q.s, 'requestAnimationFrame')(draw);
    const { gl, layer, u } = q, pose = q.space && f.getViewerPose(q.space); gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.clearColor(0.02, 0.03, 0.05, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (pose) {
      if (!q.where) { const m = pose.transform.matrix, y = Math.atan2(m[8], m[10]), S = Math.sin(y), K = Math.cos(y); q.where = new Float32Array([K, 0, -S, 0, 0, 1, 0, 0, S, 0, K, 0, m[12] - S * 2.4, m[13], m[14] - K * 2.4, 1]); } // straight in front of you
      for (const v of pose.views) { const w = layer.getViewport(v); gl.viewport(w.x, w.y, w.width, w.height); gl.uniformMatrix4fv(u.P, false, v.projectionMatrix); gl.uniformMatrix4fv(u.V, false, v.transform.inverse.matrix); gl.uniformMatrix4fv(u.M, false, q.where); gl.uniform4f(u.c, 0, 0, 0, 0); gl.uniform4f(u.r, 0, 0, 1, 0.5); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        for (let i = 0; i < 3; i++) { gl.uniform4f(u.c, 1, 0.79, 0.24, 0.35 + 0.65 * Math.max(0, Math.sin(t / 260 - i * 0.9))); gl.uniform4f(u.r, (i - 1) * 0.09, -0.3, 0.022, 0.022); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
    }
    shed.frames = (shed.frames || 0) + 1; if (++q.n >= 3) for (const r of waiting.splice(0)) r(true);
  };
  // ---------- holding on to VR ----------
  // Everything the game inside asks VR to call is written down, so it can all be let go of when that game is put away. Otherwise VR would keep the whole of it in memory.
  const hold = s => {
    shed.s = s; const on = raw(s, 'addEventListener'), off = raw(s, 'removeEventListener'), raf = raw(s, 'requestAnimationFrame'), caf = raw(s, 'cancelAnimationFrame');
    s.addEventListener = (t, f, o) => { ear.push([t, f, o]); on(t, f, o); }; s.removeEventListener = (t, f, o) => { ear = ear.filter(e => e[0] !== t || e[1] !== f); off(t, f, o); };
    const space = raw(s, 'requestReferenceSpace'); s.requestReferenceSpace = async k => { const q = await space(k), add = q.addEventListener.bind(q); q.addEventListener = (t, f, o) => { ear.push([t, f, o, q]); add(t, f, o); }; return q; };
    s.requestAnimationFrame = f => { if (mine) return 0; const id = raf((t, x) => { turns.delete(id); f(t, x); }); turns.add(id); return id; }; s.cancelAnimationFrame = id => { turns.delete(id); if (id) caf(id); };
    on('end', () => { if (shed.s !== s) return; shed.s = null; mine = false; sign = null; turns.clear(); for (const r of waiting.splice(0)) r(false); setTimeout(() => { ear = []; }, 0); });
    try { sign = make(s); } catch { sign = null; /* tried again when it is wanted */ } return s;
  };
  // The game inside asks for VR: the one we have, or a new one.
  shed.ask = async o => { if (!shed.s) hold(await navigator.xr.requestSession('immersive-vr', o)); else shed.s.early = true; mine = false; return shed.s; };
  // The game inside is going: put the sign up in its place. True once it can be seen.
  shed.take = name => {
    const s = shed.s; if (!s) return Promise.resolve(false);
    try { sign ??= make(s); write(name); s.updateRenderState({ baseLayer: sign.layer }); } catch { return Promise.resolve(false); }
    mine = true; for (const [t, f, o, q] of ear.splice(0)) { if (q) q.removeEventListener(t, f, o); else raw(s, 'removeEventListener')(t, f, o); } for (const id of turns) raw(s, 'cancelAnimationFrame')(id); turns.clear(); sign.n = 0; sign.where = null; if (!sign.on) { sign.on = true; raw(s, 'requestAnimationFrame')(draw); }
    return new Promise(r => { waiting.push(r); setTimeout(() => r(true), 700); });
  };
  // Opened from another VR page: the headset says "carry on".
  navigator.xr?.addEventListener?.('sessiongranted', () => { if (!shed.s) shed.ask({ requiredFeatures: ['local-floor'], optionalFeatures: ['bounded-floor'] }).then(() => { shed.s.early = true; const w = frame.contentWindow; w.vrAsked = 1; w.dispatchEvent(new w.Event('vrgiven')); }, () => {}); });
  frame.addEventListener('load', () => { try { document.title = frame.contentDocument.title; const m = frame.contentDocument.querySelector('link[rel=manifest]'); if (m && !document.querySelector('link[rel=manifest]')) document.head.append(Object.assign(document.createElement('link'), { rel: 'manifest', href: m.href })); frame.contentWindow.focus(); } catch { /* gone somewhere else */ } });
})();
