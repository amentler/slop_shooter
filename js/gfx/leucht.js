/* Leuchtschicht: alles Weiche und Additive eines Bildes (Leuchtscheiben, Feuer- und Rauchwolken, Funken, Glut, Bloom,
   Bildblitz) kommt in eine eigene WebGL-Leinwand (#leucht), die über dem Spielfeld (#cv) liegt. Der Browser legt beide beim
   Anzeigen übereinander – das kostet das Spiel nichts. Auf der 2D-Leinwand waren das Hunderte großer Zeichenaufrufe und drei Züge
   über das ganze Bild; Firefox rechnet solche Flächen auf dem Prozessor (15–20 ms je Zug).
     gfx.leucht.start(c, rauch)      ab jetzt sammeln (Koordinaten des Spielfelds, c ohne eigene Verschiebung)
     gfx.leucht.scheibe(x, y, r, farbe, a)          r = Außenradius, farbe '#rrggbb'; anderes zählt als Weiß
     gfx.leucht.strich(x, y, dx, dy, b, farbe, a)   feiner Leuchtstrich, Breite b
     gfx.leucht.ende(c)              Abschnitt zu Ende
     gfx.leucht.offen                wird gerade gesammelt?
     gfx.leucht.stift(c)             Zeichenstift mit den Befehlen von c, der in die Schicht zeichnet (Striche, Ringe, einfache Flächen)
     gfx.leucht.loch(x, y, r, a)     hier nimmt die Schicht nichts dazu: Gegnergeschosse bleiben vor Feuer lesbar
     gfx.leucht.aussparen(fn, bloom) was fn(stift) zeichnet, schneidet alles bis hierher Gesammelte aus (Schiff unter den Effekten);
                                     bloom = true: dort überstrahlt auch die Umgebung nicht (Gegner unter Beschuss)
     gfx.leucht.daempfen(x, y, r, a) Bloom im Umkreis r um den Anteil a schwächen
     gfx.leucht.grund()              alles bisher Gesammelte ist Hintergrund und bleibt von Löchern verschont
     gfx.leucht.blitz(a)             ganzes Bild um a (0..1) aufhellen
     gfx.leucht.fertig(cv, bloom)    einmal je Bild am Schluss: Schicht zeichnen; false = keine Schicht, Bloom selbst zeichnen
   Die Schicht rechnet mit vormultiplizierten Farben: Deckung 0 mit Farbe = additiv, Rauch deckt normal ab.
   Ohne WebGL zeichnet ende dieselben Bilder einzeln auf die 2D-Leinwand: gfx.leucht.bild(farbe). */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, V = gfx.view, W = V.W;
  const N = 9000, Z = 7, NL = 1000;   // Stücke je Bild, Zahlen je Ecke (Ort 2, Lage 2, Farbe, Art, Maß), Löcher
  const buf = new ArrayBuffer((N + NL) * Z * 16), F = new Float32Array(buf), U = new Uint32Array(buf);
  let n = 0, ng = 0, nl = 0, rauch = false, hell = 0, cv = null, g = null, geht = null, P = null, T = null, B = null, vb = null, qb = null, qui = null, klein = null, kx = null, fl = 0;
  const HOLE = new Float32Array(NL * 4), DIM = [0, 0, 1, 1, 0];
  let cuts = [], cutB = [];   // Aussparungen: Anfang und Ende in der Reihe der Stücke; cutB: die davon auch für den Bloom gelten
  const L = gfx.leucht = { offen: false, letzte: 0, flaeche: 0, aufloesung: 1 };   // letzte/flaeche: Stück und Fläche (in Spielfeldern) des letzten Bildes; aufloesung: Anteil (Qualitätsstufe)

  /* ---------- Farben und Einzelbilder ---------- */
  const PACK = {}, TEX = {};
  let tn = 0;
  function pack(col) {   // '#rrggbb' → 0xbbggrr
    let v = PACK[col];
    if (v === undefined) {
      if (typeof col === 'string' && col.charCodeAt(0) === 104) return (PACK[col] = hsl(parseInt(col.slice(4), 10) || 0));
      if (typeof col !== 'string' || col.length !== 7 || col.charCodeAt(0) !== 35) return 0xffffff;
      const h = parseInt(col.slice(1), 16);
      v = PACK[col] = (h & 255) << 16 | (h & 0xff00) | h >> 16;
    }
    return v;
  }
  function hsl(w) {   // Regenbogen aus shots.js: hsl(w, 100 %, 62 %)
    const f = function (q) { const k = (q + w / 30) % 12; return Math.round(255 * (0.62 - 0.38 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
    return f(4) << 16 | f(8) << 8 | f(0);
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
  const VS = 'attribute vec2 p;attribute vec2 l;attribute vec4 f;attribute vec2 k;uniform vec4 m;varying vec2 vl;varying vec4 vf;varying vec2 vk;void main(){vl=l;vf=f;vk=k;gl_Position=vec4(p*m.xy+m.zw,0.,1.);}';
  /* k.x: 0 = weiche Scheibe (Verlauf wie in L.bild) · 1 = Strich oder Fläche, l = halbe Breite und Abstand von der Mitte in Bildpunkten ·
     2 = Ring, l = Abstand in Bildpunkten, k.y = Radius, Stärke in den Nachkommastellen von k.x (halbe Breite / 1000) · 3 = volle
     Ellipse, k.y = kleiner Halbmesser in Bildpunkten · 5 = Loch (immer deckend). Dazu 8, wenn das Stück deckt statt zu leuchten. */
  const FS = 'precision highp float;varying vec2 vl;varying vec4 vf;varying vec2 vk;void main(){float o=step(7.5,vk.x),k=vk.x-8.*o,d=length(vl),a;if(k<.5)a=d<.4?1.-d*1.3725:max(0.,(1.-d)*.7516);else if(k<1.5)a=clamp(vl.x-abs(vl.y)+.5,0.,1.);else if(k<2.9)a=clamp((k-2.)*1000.-abs(d-vk.y)+.5,0.,1.);else if(k<3.5)a=clamp((1.-d)*vk.y+.5,0.,1.);else a=1.-smoothstep(.72,1.,d);a*=vf.a;gl_FragColor=vec4(vf.rgb*a,a*o);}';
  const VQ = 'attribute vec2 p;varying vec2 t;void main(){t=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const HF = 'precision mediump float;varying vec2 t;uniform sampler2D a,b,c,d;uniform vec4 w;uniform vec2 s;uniform float h;uniform vec4 o;uniform float j;';
  const FM = HF + 'void main(){vec4 g=texture2D(b,t);gl_FragColor=vec4(texture2D(a,vec2(t.x,1.-t.y)).rgb*(1.-g.a)+g.rgb,1.);}';   // Szene + Schicht = was der Spieler sieht
  const FD = HF + 'void main(){gl_FragColor=.25*(texture2D(a,t+s)+texture2D(a,t-s)+texture2D(a,t+vec2(s.x,-s.y))+texture2D(a,t+vec2(-s.x,s.y)));}';   // verkleinern
  const FE = HF + 'void main(){vec4 g=texture2D(a,t);vec3 q=vec3(0.);if(w.x>0.){vec2 e=s;q=w.x*texture2D(b,t).rgb+w.y*.25*(texture2D(c,t+e).rgb+texture2D(c,t-e).rgb+texture2D(c,t+vec2(e.x,-e.y)).rgb+texture2D(c,t+vec2(-e.x,e.y)).rgb);e*=2.;q+=w.z*.25*(texture2D(d,t+e).rgb+texture2D(d,t-e).rgb+texture2D(d,t+vec2(e.x,-e.y)).rgb+texture2D(d,t+vec2(-e.x,e.y)).rgb);q*=1.-j*(1.-smoothstep(.5,1.,length((t-o.xy)*o.zw)));}gl_FragColor=vec4(g.rgb+q+h,g.a);}';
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
      P = { s: programm(VS, FS, ['m']), m: programm(VQ, FM, ['a', 'b']), d: programm(VQ, FD, ['a', 's']), e: programm(VQ, FE, ['a', 'b', 'c', 'd', 'w', 's', 'h', 'o', 'j']) };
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
  function eck(q, x, y, u, v, k, art, m) { F[q] = x; F[q + 1] = y; F[q + 2] = u; F[q + 3] = v; U[q + 4] = k; F[q + 5] = art; F[q + 6] = m; }
  function vier(x, y, ax, ay, bx, by, u, v, k, art, m) {   // Raute um (x, y) mit den Halbachsen a und b
    const q = n++ * Z * 4;
    eck(q, x - ax - bx, y - ay - by, -u, -v, k, art, m); eck(q + 7, x + ax - bx, y + ay - by, u, -v, k, art, m); eck(q + 14, x - ax + bx, y - ay + by, -u, v, k, art, m); eck(q + 21, x + ax + bx, y + ay + by, u, v, k, art, m);
  }
  function farbe(col, a) { return (pack(col) | ((a > 1 ? 1 : a) * 255 + 0.5 | 0) << 24) >>> 0; }
  L.scheibe = function (x, y, r, col, a, deckt) {
    if (!(a > 0.003) || !(r > 0) || x + r < -8 || x - r > W + 8 || y + r < -8 || y - r > V.H + 8 || n >= N) return;
    if (a > 1) a = 1;
    fl += r * r * 4;
    if (!geht) { const o = n * 6; D[o] = x; D[o + 1] = y; D[o + 2] = r; D[o + 3] = a; D[o + 5] = 0; K[n++] = col; return; }
    vier(x, y, r, 0, 0, r, 1, 1, farbe(col, a), rauch || deckt ? 8 : 0, 0);
  };
  function linie(x0, y0, x1, y1, b, k, deckt) {
    if (n >= N) return;
    let h = b * T.s / 2;   // halbe Breite in Bildpunkten der Schicht; dünner als einer: blasser statt lückenhaft
    if (h < 0.5) { k = (k & 0xffffff | (k >>> 24) * h * 2 << 24) >>> 0; h = 0.5; }
    const dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy) || 1e-6, m = (h + 1) / T.s, ux = dx / l, uy = dy / l, e = b * 0.35, q = n++ * Z * 4;
    const ax = x0 - ux * e, ay = y0 - uy * e, bx = x1 + ux * e, by = y1 + uy * e, px = -uy * m, py = ux * m, art = 1 + deckt;
    eck(q, ax - px, ay - py, h, -h - 1, k, art, 0); eck(q + 7, bx - px, by - py, h, -h - 1, k, art, 0); eck(q + 14, ax + px, ay + py, h, h + 1, k, art, 0); eck(q + 21, bx + px, by + py, h, h + 1, k, art, 0);
  }
  L.strich = function (x, y, dx, dy, b, col, a) {
    if (!(a > 0.003) || x < -8 || x > W + 8 || y < -8 || y > V.H + 8 || n >= N) return;
    if (a > 1) a = 1;
    if (!geht) { const o = n * 6; D[o] = x; D[o + 1] = y; D[o + 2] = b; D[o + 3] = a; D[o + 4] = dx; D[o + 5] = dy || 0.001; K[n++] = col; return; }
    linie(x, y, x + dx, y + dy, b, farbe(col, a), 0);
  };
  L.loch = function (x, y, r, a) { if (geht && nl < NL) { const o = nl++ * 4; HOLE[o] = x; HOLE[o + 1] = y; HOLE[o + 2] = r; HOLE[o + 3] = a === undefined ? 1 : a; } };
  L.aussparen = function (fn, bloom) { if (!geht) return; const a = n, s = L.stift(null); s.globalCompositeOperation = 'source-over'; fn(s); if (n > a) { cuts.push(a, n); if (bloom) cutB.push(a, n); } };
  L.daempfen = function (x, y, r, a) { DIM[0] = (x + (V.sx || 0)) / W; DIM[1] = 1 - (y + (V.sy || 0)) / V.H; DIM[2] = W / r; DIM[3] = V.H / r; DIM[4] = a; };
  /* Was bisher gesammelt ist, gehört zum Hintergrund: Löcher sparen es nicht aus (sonst dunkle Höfe im Nebel). */
  L.grund = function () { if (geht) ng = n; };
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

  /* ---------- Zeichenstift ----------
     Kann, was die Zeichenroutinen für Leuchtendes von einem 2D-Kontext brauchen, und legt es in die Schicht: Linien, Kreise,
     Ellipsen, einfache Flächen (sternförmig um ihre Mitte). Koordinaten des Spielfelds, keine Verschiebung. */
  let sub = [], rund = [], strichel = [];   // offene Linienzüge [x, y, …], Kreise [x, y, rx, ry, Winkel]
  const S = {
    stift: true, globalAlpha: 1, globalCompositeOperation: 'lighter', strokeStyle: '#ffffff', fillStyle: '#ffffff', lineWidth: 1, lineCap: 'round', lineJoin: 'round', lineDashOffset: 0,
    beginPath: function () { sub.length = rund.length = 0; },
    moveTo: function (x, y) { sub.push([x, y]); },
    lineTo: function (x, y) { if (sub.length) sub[sub.length - 1].push(x, y); else sub.push([x, y]); },
    closePath: function () { const p = sub[sub.length - 1]; if (p) p.push(p[0], p[1]); },
    rect: function (x, y, w, h) { sub.push([x, y, x + w, y, x + w, y + h, x, y + h, x, y]); },
    arc: function (x, y, r, a, b, ccw) {
      if (Math.abs(b - a) > 6.28) { rund.push([x, y, r, r, 0]); return; }
      const m = Math.max(2, Math.ceil(Math.abs(b - a) * 3)); let p = sub[sub.length - 1];
      if (!p || p.length > 2 || Math.abs(p[0] - x - Math.cos(a) * r) + Math.abs(p[1] - y - Math.sin(a) * r) > 0.01) { p = []; sub.push(p); } else p.length = 0;
      for (let i = 0; i <= m; i++) p.push(x + Math.cos(a + (b - a) * i / m) * r, y + Math.sin(a + (b - a) * i / m) * r);
    },
    ellipse: function (x, y, rx, ry, w) { rund.push([x, y, rx, ry, w]); },
    setLineDash: function (d) { strichel = d; },
    fillRect: function (x, y, w, h) { flaeche([x, y, x + w, y, x + w, y + h, x, y + h], farbe(S.fillStyle, S.globalAlpha), deckt()); },
    fill: function () {
      const k = farbe(S.fillStyle, S.globalAlpha), d = deckt();
      for (const p of sub) if (p.length > 4) flaeche(p, k, d);
      for (const q of rund) if (n < N) { const e = 1 / T.s, r = Math.min(q[2], q[3]), g1 = 1 + e / r, cs = Math.cos(q[4]), sn = Math.sin(q[4]); vier(q[0], q[1], cs * q[2] * g1, sn * q[2] * g1, -sn * q[3] * g1, cs * q[3] * g1, g1, g1, k, 3 + d, r * T.s); }
    },
    stroke: function () {
      const k = farbe(S.strokeStyle, S.globalAlpha), d = deckt(), b = S.lineWidth;
      for (const p of sub) for (let i = 2; i < p.length; i += 2) strichel.length ? gestrichelt(p[i - 2], p[i - 1], p[i], p[i + 1], b, k, d) : linie(p[i - 2], p[i - 1], p[i], p[i + 1], b, k, d);
      for (const q of rund) if (n < N) {
        let h = b * T.s / 2, f = k; if (h < 0.5) { f = (k & 0xffffff | (k >>> 24) * h * 2 << 24) >>> 0; h = 0.5; }
        const m = q[2] * T.s + h + 1, r = m / T.s; vier(q[0], q[1], r, 0, 0, r, m, m, f, 2 + d + Math.min(0.85, h / 1000), q[2] * T.s);
      }
    }
  };
  function deckt() { return S.globalCompositeOperation === 'lighter' ? 0 : 8; }
  function gestrichelt(x0, y0, x1, y1, b, k, d) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy) || 1, an = strichel[0], um = an + strichel[1];
    for (let s = -(((S.lineDashOffset % um) + um) % um); s < l; s += um) { const u = Math.max(0, s) / l, v = Math.min(l, s + an) / l; if (v > u) linie(x0 + dx * u, y0 + dy * u, x0 + dx * v, y0 + dy * v, b, k, d); }
  }
  function flaeche(p, k, d) {   // Fächer um die Mitte der Punkte
    let m = p.length; if (p[0] === p[m - 2] && p[1] === p[m - 1]) m -= 2;
    if (m === 8 && n < N) { const q = n++ * Z * 4, a = 1 + d; eck(q, p[0], p[1], 9, 0, k, a, 0); eck(q + 7, p[2], p[3], 9, 0, k, a, 0); eck(q + 14, p[6], p[7], 9, 0, k, a, 0); eck(q + 21, p[4], p[5], 9, 0, k, a, 0); return; }
    let cx = 0, cy = 0; for (let i = 0; i < m; i += 2) { cx += p[i] * 2 / m; cy += p[i + 1] * 2 / m; }
    for (let i = 0; i < m && n < N; i += 2) {
      const j = (i + 2) % m, q = n++ * Z * 4;
      eck(q, cx, cy, 9, 0, k, 1 + d, 0); eck(q + 7, p[i], p[i + 1], 9, 0, k, 1 + d, 0); eck(q + 14, p[j], p[j + 1], 9, 0, k, 1 + d, 0); eck(q + 21, p[j], p[j + 1], 9, 0, k, 1 + d, 0);
    }
  }
  /* Stift für Leuchtendes, das auf c gezeichnet würde; ohne WebGL c selbst. */
  L.stift = function (c) {
    if (geht === null) bauen();
    if (!geht) return c;
    groesse(document.getElementById('cv')); S.globalCompositeOperation = 'lighter'; S.globalAlpha = 1; strichel = [];
    return S;
  };

  /* ---------- Schicht zeichnen ---------- */
  function groesse(feld) {
    T.s = Math.min(2.5, V.scale) * L.aufloesung;   // Bildpunkte der Schicht je Spieleinheit
    const w = Math.max(16, Math.round(W * T.s)), h = Math.max(16, Math.round(V.H * T.s));
    if (T.w === w && T.h === h) return;
    T.w = cv.width = w; T.h = cv.height = h;
    klein.width = Math.max(4, Math.min(feld.width >> 1, feldTeil(W, 3))); klein.height = Math.max(4, Math.min(feld.height >> 1, feldTeil(V.H, 3)));
    T.ziel.forEach(function (z, i) {
      const d = i ? 4 << (i - 1) : 1; z.w = Math.max(2, i ? feldTeil(W, d) : w); z.h = Math.max(2, i ? feldTeil(V.H, d) : h);
      g.bindTexture(g.TEXTURE_2D, z.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, z.w, z.h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
      g.bindFramebuffer(g.FRAMEBUFFER, z.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, z.t, 0);
    });
  }
  function feldTeil(v, d) { return Math.round(v * Math.min(2, V.scale) / d); }   // Bloom-Stufen: 1/4, 1/8, 1/16 des Bildes, höchstens von 2 Bildpunkten je Einheit
  function voll(z) { if (z) { g.bindFramebuffer(g.FRAMEBUFFER, z.f); g.viewport(0, 0, z.w, z.h); } else { g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, T.w, T.h); } g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
  function tex(i, t) { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); }
  function ecken() {
    g.bindBuffer(g.ARRAY_BUFFER, vb);
    for (let i = 0; i < 4; i++) g.enableVertexAttribArray(i);
    g.vertexAttribPointer(0, 2, g.FLOAT, false, 28, 0); g.vertexAttribPointer(1, 2, g.FLOAT, false, 28, 8);
    g.vertexAttribPointer(2, 4, g.UNSIGNED_BYTE, true, 28, 16); g.vertexAttribPointer(3, 2, g.FLOAT, false, 28, 20);
  }
  L.fertig = function (feld, bloom) {
    L.flaeche = fl / (W * V.H); fl = 0;
    if (geht === null) bauen();
    if (!geht || g.isContextLost()) { n = ng = nl = 0; hell = 0; cuts.length = cutB.length = 0; return false; }
    groesse(feld);
    for (let i = 0; i < nl; i++) {
      const o = i * 4, x = HOLE[o], y = HOLE[o + 1], r = HOLE[o + 2], q = (n + i) * Z * 4, k = farbe('#ffffff', HOLE[o + 3]);
      eck(q, x - r, y - r, -1, -1, k, 13, 0); eck(q + 7, x + r, y - r, 1, -1, k, 13, 0); eck(q + 14, x - r, y + r, -1, 1, k, 13, 0); eck(q + 21, x + r, y + r, 1, 1, k, 13, 0);
    }
    /* 1 sammeln */
    const z0 = T.ziel[0];
    g.bindFramebuffer(g.FRAMEBUFFER, z0.f); g.viewport(0, 0, z0.w, z0.h); g.clear(g.COLOR_BUFFER_BIT);
    if (n) {
      g.useProgram(P.s.pr); g.uniform4f(P.s.m, 2 / W, -2 / V.H, 2 * (V.sx || 0) / W - 1, 1 - 2 * (V.sy || 0) / V.H);
      g.bindBuffer(g.ARRAY_BUFFER, vb); g.bufferSubData(g.ARRAY_BUFFER, 0, F.subarray(0, (n + nl) * Z * 4)); ecken();
      g.enable(g.BLEND);
      let ab0 = ng; const zug = function (bis, src) { if (bis > ab0) { g.blendFunc(src, g.ONE_MINUS_SRC_ALPHA); g.drawElements(g.TRIANGLES, (bis - ab0) * 6, g.UNSIGNED_SHORT, ab0 * 12); ab0 = bis; } };
      for (let i = 0; i < cuts.length; i += 2) { zug(cuts[i], g.ONE); zug(cuts[i + 1], g.ZERO); }
      zug(n, g.ONE);
      if (nl) { g.blendFunc(g.ZERO, g.ONE_MINUS_SRC_ALPHA); g.drawElements(g.TRIANGLES, nl * 6, g.UNSIGNED_SHORT, n * 12); }
      if (ng) { g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.drawElements(g.TRIANGLES, ng * 6, g.UNSIGNED_SHORT, 0); }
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
      if (cutB.length) {   // über Gegnern unter Beschuss auch das Überstrahlen wegnehmen
        g.useProgram(P.s.pr); ecken(); g.enable(g.BLEND); g.blendFunc(g.ZERO, g.ONE_MINUS_SRC_ALPHA);
        for (let i = 2; i < 4; i++) {   // nur die weiten Stufen: der eigene enge Schein des Gegners bleibt
          const q = T.ziel[i]; g.bindFramebuffer(g.FRAMEBUFFER, q.f); g.viewport(0, 0, q.w, q.h);
          for (let j = 0; j < cutB.length; j += 2) g.drawElements(g.TRIANGLES, (cutB[j + 1] - cutB[j]) * 6, g.UNSIGNED_SHORT, cutB[j] * 12);
        }
        g.disable(g.BLEND); for (let i = 1; i < 4; i++) g.disableVertexAttribArray(i);
        g.bindBuffer(g.ARRAY_BUFFER, qb); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
      }
    }
    /* 3 auflegen */
    g.useProgram(P.e.pr); g.uniform1f(P.e.h, hell); g.uniform4f(P.e.o, DIM[0], DIM[1], DIM[2], DIM[3]); g.uniform1f(P.e.j, DIM[4]);
    g.uniform4f(P.e.w, bloom ? 0.5 : 0, 0.5, 0.45, 0); g.uniform2f(P.e.s, 0.5 / T.ziel[2].w, 0.5 / T.ziel[2].h);
    tex(0, z0.t); tex(1, T.ziel[1].t); tex(2, T.ziel[2].t); tex(3, T.ziel[3].t);
    voll(null);
    L.letzte = n; n = ng = nl = 0; hell = 0; cuts.length = cutB.length = 0; DIM[4] = 0;
    return true;
  };
})();
