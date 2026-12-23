/* Leuchtschicht: alles Weiche und Additive eines Bildes (Leuchtscheiben, Feuer- und Rauchwolken, Funken, Glut, Bloom,
   Bildblitz) kommt in eine eigene WebGL-Leinwand (#leucht), die über dem Spielfeld (#cv) liegt. Der Browser legt beide beim
   Anzeigen übereinander – das kostet das Spiel nichts. Auf der 2D-Leinwand waren das Hunderte großer Zeichenaufrufe und drei Züge
   über das ganze Bild; Firefox rechnet solche Flächen auf dem Prozessor (15–20 ms je Zug).
     gfx.leucht.start(c, rauch)      ab jetzt sammeln (Koordinaten des Spielfelds, c ohne eigene Verschiebung)
     gfx.leucht.scheibe(x, y, r, farbe, a)          r = Außenradius, farbe '#rrggbb'; anderes zählt als Weiß
     gfx.leucht.strich(x, y, dx, dy, b, farbe, a)   feiner Leuchtstrich, Breite b
     gfx.leucht.ende(c)              Abschnitt zu Ende
     gfx.leucht.offen                wird gerade gesammelt?
     gfx.leucht.loch(x, y, r)        hier nimmt die Schicht nichts dazu: Gegnergeschosse bleiben vor Feuer lesbar
     gfx.leucht.blitz(a)             ganzes Bild um a (0..1) aufhellen
     gfx.leucht.fertig(cv, bloom)    einmal je Bild am Schluss: Schicht zeichnen; false = keine Schicht, Bloom selbst zeichnen
   Die Schicht rechnet mit vormultiplizierten Farben: Deckung 0 mit Farbe = additiv, Rauch deckt normal ab.
   Ohne WebGL zeichnet ende dieselben Bilder einzeln auf die 2D-Leinwand: gfx.leucht.bild(farbe). */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, V = gfx.view, W = V.W;
  const N = 6000, Z = 6, NL = 512;   // Scheiben und Striche je Bild, Zahlen je Ecke (Ort, Lage, Farbe, Art), Löcher
  const buf = new ArrayBuffer((N + NL) * Z * 16), F = new Float32Array(buf), U = new Uint32Array(buf);
  let n = 0, nl = 0, rauch = false, hell = 0, cv = null, g = null, geht = null, P = null, T = null, B = null, vb = null, qb = null, qui = null, klein = null, kx = null, fl = 0;
  const HOLE = new Float32Array(NL * 3);
  const L = gfx.leucht = { offen: false, letzte: 0, flaeche: 0, aufloesung: 1 };   // letzte/flaeche: Stück und Fläche (in Spielfeldern) des letzten Bildes; aufloesung: Anteil (Qualitätsstufe)

  /* ---------- Farben und Einzelbilder ---------- */
  const PACK = {}, TEX = {};
  let tn = 0;
  function pack(col) {   // '#rrggbb' → 0xbbggrr
    let v = PACK[col];
    if (v === undefined) {
      if (typeof col !== 'string' || col.length !== 7 || col.charCodeAt(0) !== 35) return 0xffffff;
      const h = parseInt(col.slice(1), 16);
      v = PACK[col] = (h & 255) << 16 | (h & 0xff00) | h >> 16;
    }
    return v;
  }
  L.bild = function (col) {
    let t = TEX[col];
    if (t) return t;
    if (typeof col !== 'string' || col.length !== 7 || col.charCodeAt(0) !== 35) return L.bild('#ffffff');   // Regenbogen (hsl) → Weiß
    if (tn >= 160) { for (const k in TEX) delete TEX[k]; tn = 0; }
    t = document.createElement('canvas'); t.width = t.height = 48;
    const x = t.getContext('2d'), v = x.createRadialGradient(24, 24, 0, 24, 24, 24);
    v.addColorStop(0, col); v.addColorStop(0.4, col + '73'); v.addColorStop(1, col + '00');
    x.fillStyle = v; x.fillRect(0, 0, 48, 48);
    tn++;
    return (TEX[col] = t);
  };

  /* ---------- WebGL ---------- */
  const VS = 'attribute vec2 p;attribute vec2 l;attribute vec4 f;attribute float k;uniform vec4 m;varying vec2 vl;varying vec4 vf;varying float vk;void main(){vl=l;vf=f;vk=k;gl_Position=vec4(p*m.xy+m.zw,0.,1.);}';
  /* k: 0 = Scheibe additiv, 1 = Strich, 2 = Rauch (deckt ab), 3 = Loch. Verlauf der Scheibe wie in L.bild. */
  const FS = 'precision mediump float;varying vec2 vl;varying vec4 vf;varying float vk;void main(){float d=length(vl);float a=d<.4?1.-d*1.3725:max(0.,(1.-d)*.7516);if(vk>2.5)a=1.-smoothstep(.72,1.,d);else if(vk>.5&&vk<1.5)a=1.-smoothstep(.5,1.,abs(vl.y));a*=vf.a;gl_FragColor=vec4(vf.rgb*a,vk>1.5?a:0.);}';
  const VQ = 'attribute vec2 p;varying vec2 t;void main(){t=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const HF = 'precision mediump float;varying vec2 t;uniform sampler2D a,b,c,d;uniform vec4 w;uniform vec2 s;uniform float h;';
  const FM = HF + 'void main(){vec4 g=texture2D(b,t);gl_FragColor=vec4(texture2D(a,vec2(t.x,1.-t.y)).rgb*(1.-g.a)+g.rgb,1.);}';   // Szene + Schicht = was der Spieler sieht
  const FD = HF + 'void main(){gl_FragColor=.25*(texture2D(a,t+s)+texture2D(a,t-s)+texture2D(a,t+vec2(s.x,-s.y))+texture2D(a,t+vec2(-s.x,s.y)));}';   // verkleinern
  const FE = HF + 'void main(){vec4 g=texture2D(a,t);vec3 q=vec3(0.);if(w.x>0.){vec2 e=s;q=w.x*texture2D(b,t).rgb+w.y*.25*(texture2D(c,t+e).rgb+texture2D(c,t-e).rgb+texture2D(c,t+vec2(e.x,-e.y)).rgb+texture2D(c,t+vec2(-e.x,e.y)).rgb);e*=2.;q+=w.z*.25*(texture2D(d,t+e).rgb+texture2D(d,t-e).rgb+texture2D(d,t+vec2(e.x,-e.y)).rgb+texture2D(d,t+vec2(-e.x,e.y)).rgb);}gl_FragColor=vec4(g.rgb+q+h,g.a);}';
  function programm(vs, fs, namen) {
    const pr = g.createProgram();
    [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].forEach(function (s) { const o = g.createShader(s[0]); g.shaderSource(o, s[1]); g.compileShader(o); g.attachShader(pr, o); });
    ['p', 'l', 'f', 'k'].forEach(function (k, i) { g.bindAttribLocation(pr, i, k); });
    g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr));
    const u = { pr: pr }; g.useProgram(pr);
    namen.forEach(function (k) { u[k] = g.getUniformLocation(pr, k); });
    ['a', 'b', 'c', 'd'].forEach(function (k, i) { if (u[k]) g.uniform1i(u[k], i); });
    return u;
  }
  function textur() {
    const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t);
    [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(function (q) { g.texParameteri(g.TEXTURE_2D, q[0], q[1]); });
    return t;
  }
  function bauen() {
    geht = false;
    try {
      const feld = document.getElementById('cv');
      if (!cv) {
        cv = document.createElement('canvas'); cv.id = 'leucht'; feld.parentNode.insertBefore(cv, feld.nextSibling);
        cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); geht = false; cv.style.display = 'none'; });
        cv.addEventListener('webglcontextrestored', bauen);
        klein = document.createElement('canvas'); kx = klein.getContext('2d', { alpha: false });
      }
      g = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: !L.erzwingen });
      if (!g) { cv.style.display = 'none'; return; }
      P = { s: programm(VS, FS, ['m']), m: programm(VQ, FM, ['a', 'b']), d: programm(VQ, FD, ['a', 's']), e: programm(VQ, FE, ['a', 'b', 'c', 'd', 'w', 's', 'h']) };
      const ix = new Uint16Array((N + NL) * 6);
      for (let i = 0; i < N + NL; i++) { const o = i * 6, e = i * 4; ix[o] = e; ix[o + 1] = ix[o + 3] = e + 1; ix[o + 2] = ix[o + 5] = e + 2; ix[o + 4] = e + 3; }
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ix, g.STATIC_DRAW);
      vb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, vb); g.bufferData(g.ARRAY_BUFFER, buf.byteLength, g.DYNAMIC_DRAW);
      qb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, qb); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
      T = { w: 0, h: 0, szene: textur() };
      T.ziel = [0, 1, 2, 3].map(function () { return { t: textur(), f: g.createFramebuffer(), w: 0, h: 0 }; });   // 0 = Schicht, 1..3 = 1/4, 1/8, 1/16
      g.clearColor(0, 0, 0, 0);
      cv.style.display = ''; geht = true;
    } catch (e) { geht = false; if (cv) cv.style.display = 'none'; }
  }
  /* Läuft die Schicht? v = false: ohne WebGL zeichnen (Prüfung des Ersatzwegs), true: wieder mit. */
  L.webgl = function (v) { if (v !== undefined) { geht = v ? null : false; if (cv) cv.style.display = v ? '' : 'none'; } if (geht === null) bauen(); return !!geht; };
  L.leinwand = function () { return geht ? cv : null; };

  /* ---------- Sammeln ---------- */
  let ab = 0;   // erstes Stück des laufenden Abschnitts, nur für den Ersatzweg
  const D = new Float32Array(N * 6), K = new Array(N);   // Ersatzweg: x, y, r, a, dx, dy und Farbe
  L.start = function (c, alsRauch) {
    if (geht === null) bauen();
    rauch = !!alsRauch; L.offen = true;
    if (geht) groesse(document.getElementById('cv')); else ab = n = 0;
  };
  function eck(q, x, y, u, v, k, art) { F[q] = x; F[q + 1] = y; F[q + 2] = u; F[q + 3] = v; U[q + 4] = k; F[q + 5] = art; }
  L.scheibe = function (x, y, r, col, a) {
    if (!(a > 0.003) || !(r > 0) || x + r < -8 || x - r > W + 8 || y + r < -8 || y - r > V.H + 8 || n >= N) return;
    if (a > 1) a = 1;
    fl += r * r * 4;
    if (!geht) { const o = n * 6; D[o] = x; D[o + 1] = y; D[o + 2] = r; D[o + 3] = a; D[o + 5] = 0; K[n++] = col; return; }
    const k = (pack(col) | (a * 255 + 0.5 | 0) << 24) >>> 0, q = n++ * Z * 4, art = rauch ? 2 : 0;
    eck(q, x - r, y - r, -1, -1, k, art); eck(q + 6, x + r, y - r, 1, -1, k, art); eck(q + 12, x - r, y + r, -1, 1, k, art); eck(q + 18, x + r, y + r, 1, 1, k, art);
  };
  L.strich = function (x, y, dx, dy, b, col, a) {
    if (!(a > 0.003) || x < -8 || x > W + 8 || y < -8 || y > V.H + 8 || n >= N) return;
    if (a > 1) a = 1;
    if (!geht) { const o = n * 6; D[o] = x; D[o + 1] = y; D[o + 2] = b; D[o + 3] = a; D[o + 4] = dx; D[o + 5] = dy || 0.001; K[n++] = col; return; }
    const px = 1.4 / T.s;   // dünner als ein Bildpunkt der Schicht: blasser statt lückenhaft
    if (b < px) { a *= b / px; b = px; }
    const l = Math.sqrt(dx * dx + dy * dy) || 1, h = b * 0.68, ux = dx / l * h, uy = dy / l * h, k = (pack(col) | (a * 255 + 0.5 | 0) << 24) >>> 0, q = n++ * Z * 4;
    const ax = x - ux * 0.6, ay = y - uy * 0.6, bx = x + dx + ux * 0.6, by = y + dy + uy * 0.6;
    eck(q, ax + uy, ay - ux, 0, -1, k, 1); eck(q + 6, bx + uy, by - ux, 0, -1, k, 1); eck(q + 12, ax - uy, ay + ux, 0, 1, k, 1); eck(q + 18, bx - uy, by + ux, 0, 1, k, 1);
  };
  L.loch = function (x, y, r) { if (geht && nl < NL) { const o = nl++ * 3; HOLE[o] = x; HOLE[o + 1] = y; HOLE[o + 2] = r; } };
  L.blitz = function (a) { hell = Math.max(hell, a); };
  L.ende = function (c) {
    if (!L.offen) return;
    L.offen = false;
    if (geht || !n) return;
    L.letzte = n;
    c.globalCompositeOperation = rauch ? 'source-over' : 'lighter';
    for (let i = ab; i < n; i++) {
      const o = i * 6, r = D[o + 2]; c.globalAlpha = D[o + 3];
      if (D[o + 5]) { c.strokeStyle = K[i]; c.lineWidth = r; c.beginPath(); c.moveTo(D[o], D[o + 1]); c.lineTo(D[o] + D[o + 4], D[o + 1] + D[o + 5]); c.stroke(); }
      else c.drawImage(L.bild(K[i]), D[o] - r, D[o + 1] - r, r * 2, r * 2);
    }
    n = 0; c.globalAlpha = 1;
  };

  /* ---------- Schicht zeichnen ---------- */
  function groesse(feld) {
    T.s = Math.min(1.5, V.scale * 0.75) * L.aufloesung;   // Bildpunkte der Schicht je Spieleinheit
    const w = Math.max(16, Math.round(W * T.s)), h = Math.max(16, Math.round(V.H * T.s));
    if (T.w === w && T.h === h) return;
    T.w = cv.width = w; T.h = cv.height = h;
    klein.width = Math.max(4, Math.min(feld.width, w) / 2 | 0); klein.height = Math.max(4, Math.min(feld.height, h) / 2 | 0);
    T.ziel.forEach(function (z, i) {
      const d = i ? 4 << (i - 1) : 1; z.w = Math.max(2, i ? feldTeil(W, d) : w); z.h = Math.max(2, i ? feldTeil(V.H, d) : h);
      g.bindTexture(g.TEXTURE_2D, z.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, z.w, z.h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
      g.bindFramebuffer(g.FRAMEBUFFER, z.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, z.t, 0);
    });
  }
  function feldTeil(v, d) { return Math.round(v * Math.min(2, V.scale) / d); }   // Bloom-Stufen: 1/4, 1/8, 1/16 des Bildes, höchstens von 2 Bildpunkten je Einheit
  function voll(z) { if (z) { g.bindFramebuffer(g.FRAMEBUFFER, z.f); g.viewport(0, 0, z.w, z.h); } else { g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, T.w, T.h); } g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
  function tex(i, t) { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); }
  L.fertig = function (feld, bloom) {
    L.flaeche = fl / (W * V.H); fl = 0;
    if (geht === null) bauen();
    if (!geht || g.isContextLost()) { n = nl = 0; hell = 0; return false; }
    groesse(feld);
    for (let i = 0; i < nl; i++) {
      const o = i * 3, x = HOLE[o], y = HOLE[o + 1], r = HOLE[o + 2], q = (n + i) * Z * 4, k = 0xffffffff;
      eck(q, x - r, y - r, -1, -1, k, 3); eck(q + 6, x + r, y - r, 1, -1, k, 3); eck(q + 12, x - r, y + r, -1, 1, k, 3); eck(q + 18, x + r, y + r, 1, 1, k, 3);
    }
    /* 1 sammeln */
    const z0 = T.ziel[0];
    g.bindFramebuffer(g.FRAMEBUFFER, z0.f); g.viewport(0, 0, z0.w, z0.h); g.clear(g.COLOR_BUFFER_BIT);
    if (n) {
      g.useProgram(P.s.pr); g.uniform4f(P.s.m, 2 / W, -2 / V.H, 2 * (V.sx || 0) / W - 1, 1 - 2 * (V.sy || 0) / V.H);
      g.bindBuffer(g.ARRAY_BUFFER, vb); g.bufferSubData(g.ARRAY_BUFFER, 0, F.subarray(0, (n + nl) * Z * 4));
      for (let i = 1; i < 4; i++) g.enableVertexAttribArray(i);
      g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 24, 0); g.vertexAttribPointer(1, 2, g.FLOAT, false, 24, 8);
      g.vertexAttribPointer(2, 4, g.UNSIGNED_BYTE, true, 24, 16); g.vertexAttribPointer(3, 1, g.FLOAT, false, 24, 20);
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      g.drawElements(g.TRIANGLES, n * 6, g.UNSIGNED_SHORT, 0);
      if (nl) { g.blendFunc(g.ZERO, g.ONE_MINUS_SRC_ALPHA); g.drawElements(g.TRIANGLES, nl * 6, g.UNSIGNED_SHORT, n * 12); }
      g.disable(g.BLEND);
      for (let i = 1; i < 4; i++) g.disableVertexAttribArray(i);
    }
    g.bindBuffer(g.ARRAY_BUFFER, qb); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    /* 2 Bloom: verkleinerte Szene samt Schicht in drei Stufen */
    if (bloom) {
      kx.drawImage(feld, 0, 0, klein.width, klein.height);
      tex(0, T.szene); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, klein);
      tex(1, z0.t); g.useProgram(P.m.pr); voll(T.ziel[1]);
      g.useProgram(P.d.pr);
      for (let i = 2; i < 4; i++) { const q = T.ziel[i - 1]; tex(0, q.t); g.uniform2f(P.d.s, 0.5 / q.w, 0.5 / q.h); voll(T.ziel[i]); }
    }
    /* 3 auflegen */
    g.useProgram(P.e.pr); g.uniform1f(P.e.h, hell);
    g.uniform4f(P.e.w, bloom ? 0.5 : 0, 0.5, 0.45, 0); g.uniform2f(P.e.s, 0.5 / T.ziel[2].w, 0.5 / T.ziel[2].h);
    tex(0, z0.t); tex(1, T.ziel[1].t); tex(2, T.ziel[2].t); tex(3, T.ziel[3].t);
    voll(null);
    L.letzte = n; n = nl = 0; hell = 0;
    return true;
  };
})();
