// The sign you see in VR while a sport loads. It is small and needs nothing else, so it is up long before the game is, and the headset always has a picture to show. The game takes over from it in trip.js.
(() => {
  const W = window, door = W.door = { frames: 0 }; let on = false;
  const VS = 'attribute vec2 p;uniform mat4 P,V,M;uniform vec4 r;varying vec2 u;void main(){u=p*.5+.5;gl_Position=P*V*M*vec4(r.xy+p*r.zw,0.,1.);}', FS = 'precision mediump float;uniform sampler2D t;uniform vec4 c;varying vec2 u;void main(){if(c.a>0.){float d=length(u-.5);if(d>.5)discard;gl_FragColor=vec4(c.rgb*c.a,1.);}else gl_FragColor=texture2D(t,vec2(u.x,1.-u.y));}';
  const picture = () => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), name = document.title.split(/[·|:,]/)[0].trim() || 'Shed Sports'; g.fillStyle = '#0a0e17'; g.fillRect(0, 0, 1024, 512); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '800 120px system-ui, sans-serif'; g.fillText(name, 512, 220, 960); g.fillStyle = '#b6bfd0'; g.font = '600 48px system-ui, sans-serif'; g.fillText('Loading', 512, 310); return c; };
  const show = async () => {
    const mine = W.vrGiven; if (!mine || on) return; on = true;
    try {
      const s = await mine, free = () => W.vrGiven !== mine; if (free()) return;
      const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { xrCompatible: true, antialias: false, depth: false, stencil: false }); if (!gl) return;
      const layer = new XRWebGLLayer(s, gl, { antialias: false, depth: false, framebufferScaleFactor: 0.7 }); await s.updateRenderState({ baseLayer: layer }); const space = await s.requestReferenceSpace('local'); if (free()) return;
      const pr = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(k); gl.shaderSource(h, src); gl.compileShader(h); gl.attachShader(pr, h); } gl.linkProgram(pr); gl.useProgram(pr); const at = n => gl.getUniformLocation(pr, n), [P, V, M, R, C] = ['P', 'V', 'M', 'r', 'c'].map(at);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      let where = null, ended = false; const done = () => { if (ended) return; ended = true; setTimeout(() => gl.getExtension('WEBGL_lose_context')?.loseContext(), 3000); }; s.addEventListener('end', done);
      const draw = (t, f) => {
        if (ended) return; if (free()) { done(); return; } s.requestAnimationFrame(draw); const pose = f.getViewerPose(space); gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.clearColor(0.02, 0.03, 0.05, 1); gl.clear(gl.COLOR_BUFFER_BIT); if (!pose) return;
        if (!where) { const m = pose.transform.matrix, y = Math.atan2(m[8], m[10]), S = Math.sin(y), K = Math.cos(y); where = new Float32Array([K, 0, -S, 0, 0, 1, 0, 0, S, 0, K, 0, m[12] - S * 2.4, m[13], m[14] - K * 2.4, 1]); } // straight in front of you
        for (const v of pose.views) { const q = layer.getViewport(v); gl.viewport(q.x, q.y, q.width, q.height); gl.uniformMatrix4fv(P, false, v.projectionMatrix); gl.uniformMatrix4fv(V, false, v.transform.inverse.matrix); gl.uniformMatrix4fv(M, false, where); gl.uniform4f(C, 0, 0, 0, 0); gl.uniform4f(R, 0, 0, 1, 0.5); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          for (let i = 0; i < 3; i++) { gl.uniform4f(C, 1, 0.79, 0.24, 0.35 + 0.65 * Math.max(0, Math.sin(t / 260 - i * 0.9))); gl.uniform4f(R, (i - 1) * 0.09, -0.3, 0.022, 0.022); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
        door.frames++;
      };
      s.requestAnimationFrame(draw);
    } catch (e) { door.no = String(e?.message || e); }
  };
  addEventListener('vrgiven', show); show();
})();
