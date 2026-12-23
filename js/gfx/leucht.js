/* Leuchtschicht: sammelt weiche Leuchtscheiben (FX.glow, Feuer- und Rauchwolken) eines Bildes und setzt sie in einem Zug
   auf die Leinwand. Hunderte einzelner drawImage-Aufrufe waren der mit Abstand größte Posten im Explosionsgewitter; hier
   zeichnet sie die Grafikkarte (WebGL) in eine Schicht halber Auflösung – für weiche Verläufe nicht zu unterscheiden,
   aber nur ein Viertel der Fläche. Additiv auf Schwarz gesammelt und additiv aufgelegt ergibt dasselbe wie einzeln
   gezeichnet; Rauch wird genauso, aber deckend gesammelt.
     gfx.leucht.start(c, rauch)      ab jetzt sammeln (Koordinaten des Spielfelds, c ohne eigene Verschiebung)
     gfx.leucht.scheibe(x, y, r, farbe, a)   r = Außenradius, farbe '#rrggbb'; anderes zählt als Weiß
     gfx.leucht.ende(c)              auflegen; ohne start geschieht nichts
     gfx.leucht.offen                wird gerade gesammelt?
   Ohne WebGL (oder mit nur wenigen Scheiben) zeichnet ende dieselben Bilder einzeln: gfx.leucht.bild(farbe). */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, V = gfx.view, W = V.W;
  const N = 4096, WENIG = 16, RAND = 8;   // Scheiben je Zug; bis WENIG lohnt der Umweg nicht; RAND = Zugabe für das Wackeln
  const buf = new ArrayBuffer(N * 80), F = new Float32Array(buf), U = new Uint32Array(buf);   // 4 Ecken zu 20 Byte: Ort, Lage in der Scheibe, Farbe
  const D = new Float32Array(N * 6), K = new Array(N);   // x, y, r, a, dx, dy und Farbe; dx, dy ungleich 0 = Strich der Breite r
  let n = 0, rauch = false, cv = null, g = null, geht = null, uM = null, x0, y0, x1, y1;
  const L = gfx.leucht = { offen: false, letzte: 0, flaeche: 0, sparen: 1 };   // letzte/flaeche: Scheiben und Fläche (in Spielfeldern) des letzten Bildes; sparen: Auflösung der Schicht (Qualitätsstufe)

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
  const VS = 'attribute vec2 p;attribute vec2 l;attribute vec4 f;uniform vec4 m;varying vec2 vl;varying vec4 vf;void main(){vl=l;vf=f;gl_Position=vec4(p*m.xy+m.zw,0.,1.);}';
  const FS = 'precision mediump float;varying vec2 vl;varying vec4 vf;void main(){float d=length(vl);float a=vl.x>5.?1.-smoothstep(.5,1.,abs(vl.y)):d<.4?1.-d*1.3725:max(0.,(1.-d)*.7516);a*=vf.a;gl_FragColor=vec4(vf.rgb*a,a);}';   // Verlauf wie in L.bild
  function bauen() {
    geht = false;
    try {
      if (!cv) {
        cv = document.createElement('canvas');
        cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); geht = false; });
        cv.addEventListener('webglcontextrestored', bauen);
      }
      g = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: true });
      if (!g) return;
      const pr = g.createProgram();
      [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]].forEach(function (s) { const o = g.createShader(s[0]); g.shaderSource(o, s[1]); g.compileShader(o); g.attachShader(pr, o); });
      ['p', 'l', 'f'].forEach(function (k, i) { g.bindAttribLocation(pr, i, k); });
      g.linkProgram(pr);
      if (!g.getProgramParameter(pr, g.LINK_STATUS)) return;
      g.useProgram(pr); uM = g.getUniformLocation(pr, 'm');
      const ix = new Uint16Array(N * 6);
      for (let i = 0; i < N; i++) { const o = i * 6, e = i * 4; ix[o] = e; ix[o + 1] = ix[o + 3] = e + 1; ix[o + 2] = ix[o + 5] = e + 2; ix[o + 4] = e + 3; }
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ix, g.STATIC_DRAW);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, buf.byteLength, g.DYNAMIC_DRAW);
      g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 20, 0);
      g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 2, g.FLOAT, false, 20, 8);
      g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 4, g.UNSIGNED_BYTE, true, 20, 16);
      g.enable(g.BLEND); g.clearColor(0, 0, 0, 0);
      geht = true;
    } catch (e) { geht = false; }
  }
  L.webgl = function (v) { if (v !== undefined) geht = v ? null : false; return !!geht; };   // v = false: ohne Grafikkarte zeichnen (Prüfung des Ersatzwegs)

  /* ---------- Sammeln ---------- */
  let sum = 0, fl = 0;
  L.start = function (c, alsRauch) {
    if (geht === null) bauen();
    n = 0; rauch = !!alsRauch; L.offen = true; x0 = y0 = 1e9; x1 = y1 = -1e9;
  };
  L.scheibe = function (x, y, r, col, a) {
    if (!(a > 0.003) || !(r > 0) || x + r < -RAND || x - r > W + RAND || y + r < -RAND || y - r > V.H + RAND || n >= N) return;
    const o = n * 6;
    D[o] = x; D[o + 1] = y; D[o + 2] = r; D[o + 3] = a > 1 ? 1 : a; D[o + 4] = D[o + 5] = 0; K[n++] = col;
    if (x - r < x0) x0 = x - r; if (x + r > x1) x1 = x + r; if (y - r < y0) y0 = y - r; if (y + r > y1) y1 = y + r;
    fl += r * r * 4;
  };
  /* Leuchtstrich (Funke, Glutpunkt) von (x, y) nach (x + dx, y + dy), Breite b. */
  L.strich = function (x, y, dx, dy, b, col, a) {
    if (!(a > 0.003) || x < -RAND || x > W + RAND || y < -RAND || y > V.H + RAND || n >= N) return;
    const o = n * 6;
    D[o] = x; D[o + 1] = y; D[o + 2] = b; D[o + 3] = a > 1 ? 1 : a; D[o + 4] = dx; D[o + 5] = dy || 0.001; K[n++] = col;
    if (Math.min(x, x + dx) - 2 < x0) x0 = Math.min(x, x + dx) - 2; if (Math.max(x, x + dx) + 2 > x1) x1 = Math.max(x, x + dx) + 2;
    if (Math.min(y, y + dy) - 2 < y0) y0 = Math.min(y, y + dy) - 2; if (Math.max(y, y + dy) + 2 > y1) y1 = Math.max(y, y + dy) + 2;
  };
  L.ende = function (c) {
    if (!L.offen) return;
    L.offen = false; sum += n;
    if (!n) return;
    c.globalCompositeOperation = rauch ? 'source-over' : 'lighter';
    if (!geht || n <= WENIG) {
      for (let i = 0; i < n; i++) {
        const o = i * 6, r = D[o + 2]; c.globalAlpha = D[o + 3];
        if (D[o + 5]) { c.strokeStyle = K[i]; c.lineWidth = r; c.beginPath(); c.moveTo(D[o], D[o + 1]); c.lineTo(D[o] + D[o + 4], D[o + 1] + D[o + 5]); c.stroke(); }
        else c.drawImage(L.bild(K[i]), D[o] - r, D[o + 1] - r, r * 2, r * 2);
      }
    } else {
      const s = Math.min(1.5, V.scale * 0.75) * L.sparen, w = Math.ceil((W + 2 * RAND) * s), h = Math.ceil((V.H + 2 * RAND) * s);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      g.viewport(0, 0, w, h); g.clear(g.COLOR_BUFFER_BIT);
      g.blendFunc(g.ONE, rauch ? g.ONE_MINUS_SRC_ALPHA : g.ONE);
      g.uniform4f(uM, 2 * s / w, -2 * s / h, 2 * s * RAND / w - 1, 1 - 2 * s * RAND / h);
      for (let i = 0; i < n; i++) {
        const o = i * 6, x = D[o], y = D[o + 1], r = D[o + 2], k = (pack(K[i]) | (D[o + 3] * 255 + 0.5 | 0) << 24) >>> 0, q = i * 20;
        if (D[o + 5]) {   // Strich: Rechteck in Laufrichtung, weiche Kanten; dünner als ein Bildpunkt = blasser
          const dx = D[o + 4], dy = D[o + 5], l = Math.sqrt(dx * dx + dy * dy), px = 1.4 / s, h = Math.max(r, px) * 0.68, ux = dx / l * h, uy = dy / l * h;
          const j = r < px ? (pack(K[i]) | (D[o + 3] * 255 * r / px + 0.5 | 0) << 24) >>> 0 : k, ax = x - ux * 0.6, ay = y - uy * 0.6, bx = x + dx + ux * 0.6, by = y + dy + uy * 0.6;
          F[q] = ax + uy; F[q + 1] = ay - ux; F[q + 2] = 9; F[q + 3] = -1; U[q + 4] = j;
          F[q + 5] = bx + uy; F[q + 6] = by - ux; F[q + 7] = 9; F[q + 8] = -1; U[q + 9] = j;
          F[q + 10] = ax - uy; F[q + 11] = ay + ux; F[q + 12] = 9; F[q + 13] = 1; U[q + 14] = j;
          F[q + 15] = bx - uy; F[q + 16] = by + ux; F[q + 17] = 9; F[q + 18] = 1; U[q + 19] = j;
          continue;
        }
        F[q] = x - r; F[q + 1] = y - r; F[q + 2] = -1; F[q + 3] = -1; U[q + 4] = k;
        F[q + 5] = x + r; F[q + 6] = y - r; F[q + 7] = 1; F[q + 8] = -1; U[q + 9] = k;
        F[q + 10] = x - r; F[q + 11] = y + r; F[q + 12] = -1; F[q + 13] = 1; U[q + 14] = k;
        F[q + 15] = x + r; F[q + 16] = y + r; F[q + 17] = 1; F[q + 18] = 1; U[q + 19] = k;
      }
      g.bufferSubData(g.ARRAY_BUFFER, 0, F.subarray(0, n * 20));
      g.drawElements(g.TRIANGLES, n * 6, g.UNSIGNED_SHORT, 0);
      /* nur den benutzten Ausschnitt auflegen */
      const u0 = Math.max(0, Math.floor((x0 + RAND) * s)), v0 = Math.max(0, Math.floor((y0 + RAND) * s)), uw = Math.min(w, Math.ceil((x1 + RAND) * s)) - u0, vh = Math.min(h, Math.ceil((y1 + RAND) * s)) - v0;
      if (uw > 0 && vh > 0) { c.globalAlpha = 1; c.drawImage(cv, u0, v0, uw, vh, u0 / s - RAND, v0 / s - RAND, uw / s, vh / s); }
    }
    c.globalAlpha = 1;
  };
  /* Einmal je Bild (render.js): Zähler abschließen. */
  L.bildEnde = function () { L.letzte = sum; L.flaeche = fl / (W * V.H); sum = 0; fl = 0; };
})();
