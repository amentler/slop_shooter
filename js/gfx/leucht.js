/* Zeichenschicht: das ganze Spielfeld (Kulisse, Gelände, Gegner, Schiff, Geschosse, Effekte, Zahlen) kommt in eine WebGL-Leinwand
   (#leucht), die über #cv liegt. Bilder, Striche und Flächen werden als Vierecke gesammelt und in einem Zug gezeichnet; dazu
   Bloom und Bildblitz. Einzeln auf der 2D-Leinwand kosten dieselben Aufrufe am Handy 50 µs je Stück, und Firefox rechnet
   große Flächen auf dem Prozessor.
     gfx.leucht.stift(c)             Zeichenstift mit den Befehlen eines 2D-Kontexts (c.stift === true), der in die Schicht zeichnet. Kann
                                     Pfade, Striche, Flächen, Verschiebung/Drehung/Streckung, drawImage und Text. Verläufe, clip und
                                     Schatten gehen nur über einen langsamen Rückfall (stift-ersatz.js) und gehören in ein Zwischenbild. Ohne WebGL (oder wenn c nicht zur Leinwand unter der Schicht gehört, siehe buehne.js) c selbst.
       stift.ton(farbe, k)           bis ton() alles um k (0..1) zu farbe hin färben
       stift.hell                    so viel Weiß mischen folgende drawImage bei (Aufblitzen)
     gfx.leucht.start(c, rauch) … ende(c)           Sammeln ohne Umweg über den Stift, für die Teilchen (Koordinaten des Spielfelds)
     gfx.leucht.scheibe(x, y, r, farbe, a)          weiche Leuchtscheibe, r = Außenradius
     gfx.leucht.strich(x, y, dx, dy, b, farbe, a)   feiner Leuchtstrich, Breite b
     gfx.leucht.daempfen(x, y, r, a) Bloom im Umkreis r um den Anteil a schwächen
     gfx.leucht.vorlegen(bild)       Bild schon jetzt in den Bildatlas laden
     gfx.leucht.deckeln(an)          an: Leuchtendes deckt ein wenig (SP.GLANZ.deckel). Viele Lagen übereinander laufen so gegen ihre Farbe statt gegen Weiß
     gfx.leucht.vorn()               was bis fertig() noch kommt, liegt auch über dem Bloom: eigenes Schiff, Ansagen, Gegnergeschosse, Banner
     gfx.leucht.blitz(a)             ganzes Bild um a (0..1) aufhellen
     gfx.leucht.fertig(feld, bloom)  einmal je Bild am Schluss: Schicht zeichnen; feld = Bild darunter, das mit in den Bloom soll (null = keins); false = keine Schicht, Bloom selbst zeichnen
   Farben sind vormultipliziert: Deckung 0 mit Farbe = additiv ('lighter'), sonst deckt das Stück normal ab. Es gilt die Reihenfolge
   der Aufrufe. Bilder (Leinwände) wandern beim ersten Gebrauch in den Bildatlas und dürfen sich danach nicht mehr ändern.
   Ohne WebGL zeichnet ende dieselben Scheiben einzeln auf die 2D-Leinwand: gfx.leucht.bild(farbe). */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, V = gfx.view, W = V.W;
  const N = 9000, Z = 7;   // Stücke je Zug, Zahlen je Ecke (Ort 2, Lage 2, Farbe, Art, Maß)
  const buf = new ArrayBuffer(N * Z * 16), F = new Float32Array(buf), U = new Uint32Array(buf);
  let n = 0, gesamt = 0, frisch = true, rauch = false, hell = 0, cv = null, g = null, geht = null, P = null, T = null, B = null, vb = null, qb = null, fl = 0;
  const DIM = [0, 0, 1, 1, 0];   // Bloom-Dämpfung: Ort, Maß, Anteil
  const L = gfx.leucht = { offen: false, letzte: 0, flaeche: 0, geladen: 0, feld: null };   // letzte/flaeche: Stücke und Leuchtfläche (in Spielfeldern) des letzten Bildes; geladen: Bilder, die in den Atlas kamen

  /* ---------- Farben und Einzelbilder ---------- */
  const PACK = {}, DECK = {}, TEX = {};
  const NORM = document.createElement('canvas').getContext('2d');
  let tn = 0, pn = 0;
  function pack(col) {   // '#rrggbb' → 0xbbggrr
    let v = PACK[col];
    if (v === undefined) {
      if (typeof col !== 'string') return 0xffffff;
      if (/^hsl\(\d+,100%,62%\)$/.test(col)) return (PACK[col] = hsl(parseInt(col.slice(4), 10)));
      if (++pn > 6000) { for (const q in PACK) { delete PACK[q]; delete DECK[q]; } pn = 0; }
      if (col.indexOf('rgb') === 0) { const m = col.match(/[\d.]+/g); if (m[3] !== undefined) DECK[col] = +m[3]; return (PACK[col] = m[2] << 16 | m[1] << 8 | m[0]); }   // rgb(…), rgba(…)
      if (col.length !== 7 || col.charCodeAt(0) !== 35) {   // andere Schreibweisen übersetzt der Browser
        NORM.fillStyle = '#ffffff'; NORM.fillStyle = col; const q = NORM.fillStyle;
        v = q === col ? 0xffffff : pack(q); if (DECK[q] !== undefined) DECK[col] = DECK[q];
        return (PACK[col] = v);
      }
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
  const VS = 'attribute vec2 p;attribute vec2 l;attribute vec4 f;attribute vec2 k;uniform vec4 m;uniform vec2 v;varying vec2 vl;varying vec4 vf;varying vec3 vk;void main(){float z=step(15.5,k.x),q=k.x-16.*z,o=step(7.5,q);vl=l;vf=vec4(f.rgb,f.a*max(o,v.x));vk=vec3(q-8.*o,k.y,max(o,z*v.y));gl_Position=vec4(p*m.xy+m.zw,0.,1.);}';
  /* k.x: 0 = weiche Scheibe (Verlauf wie in L.bild) · 1 = Strich oder Fläche, l = halbe Breite und Abstand von der Mitte in Bildpunkten ·
     2 = Ring, l = Abstand in Bildpunkten, k.y = Radius, Stärke in den Nachkommastellen von k.x (halbe Breite / 1000) · 3 = volle
     Ellipse, k.y = kleiner Halbmesser in Bildpunkten · 4 = Bild, l = Ort im Atlas, k.y = Anteil, um den es zur Farbe hin gefärbt
     wird · 5 = Ellipsenrand, wie 2, k.y = beide Halbmesser · 6 = Muster (Kachel von 96 Punkten, Ort im Atlas in Rot und Grün).
     Dazu 8, wenn das Stück deckt statt zu leuchten, oder 16, wenn es leuchtet und dabei ein wenig deckt (v.y, siehe deckeln); das löst der Eckenteil auf (vk.z = Deckung).
     v.x = Helligkeit des Leuchtenden: beim zweiten Zeichnen über dem Bloom ist das meiste davon schon da. */
  const FS = 'precision highp float;varying vec2 vl;varying vec4 vf;varying vec3 vk;uniform sampler2D a;uniform vec2 s;void main(){float k=vk.x,d=length(vl),q;' +
    'if(k>3.5&&k<4.5){vec4 t=texture2D(a,vl);gl_FragColor=vec4(mix(t.rgb,vf.rgb*t.a,vk.y)*vf.a,t.a*vf.a*vk.z);return;}' +
    'if(k>5.95){vec2 y=clamp(fract(vl/96.)*96.,.5,95.5);gl_FragColor=texture2D(a,(floor(vf.xy*255.+.5)*16.+y)*s)*vf.a;return;}' +
    'if(k<.5)q=d<.4?1.-d*1.3725:max(0.,(1.-d)*.7516);else if(k<1.5)q=clamp(vl.x-abs(vl.y)+.5,0.,1.);else if(k<2.9)q=clamp((k-2.)*1000.-abs(d-vk.y)+.5,0.,1.);else if(k<3.5)q=clamp((1.-d)*vk.y+.5,0.,1.);' +
    'else{float y=floor(vk.y/1024.+.0002),x=vk.y-y*1024.;vec2 e=vec2(max(x,1.),max(y,1.))/4.,w=vl/e;float g=length(w);q=clamp((k-5.)*1000.-abs(g*(g-1.)/max(length(w/e),.0001))+.5,0.,1.);}' +
    'q*=vf.a;gl_FragColor=vec4(vf.rgb*q,q*vk.z);}';
  const VQ = 'attribute vec2 p;varying vec2 t;void main(){t=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const HF = 'precision mediump float;varying vec2 t;uniform sampler2D a,b,c,d;uniform vec4 w;uniform vec2 s;uniform float h;uniform vec4 o;uniform float j;';
  const FM = HF + 'void main(){vec4 g=texture2D(b,t);gl_FragColor=vec4(texture2D(a,vec2(t.x,1.-t.y)).rgb*(1.-g.a)+g.rgb,1.);}';   // Szene + Schicht = was der Spieler sieht
  const FD = HF + 'void main(){gl_FragColor=.25*(texture2D(a,t+s)+texture2D(a,t-s)+texture2D(a,t+vec2(s.x,-s.y))+texture2D(a,t+vec2(-s.x,s.y)));}';   // verkleinern
  const FE = HF + 'uniform sampler2D k;uniform float u;void main(){vec4 g=texture2D(a,t);vec3 q=vec3(0.);if(w.x>0.){vec2 e=s;q=w.x*texture2D(b,t).rgb+w.y*.25*(texture2D(c,t+e).rgb+texture2D(c,t-e).rgb+texture2D(c,t+vec2(e.x,-e.y)).rgb+texture2D(c,t+vec2(-e.x,e.y)).rgb);e*=2.;q+=w.z*.25*(texture2D(d,t+e).rgb+texture2D(d,t-e).rgb+texture2D(d,t+vec2(e.x,-e.y)).rgb+texture2D(d,t+vec2(-e.x,e.y)).rgb);q*=(1.-j*(1.-smoothstep(.5,1.,length((t-o.xy)*o.zw))))/(1.+w.w*(q.r+q.g+q.b));}vec3 z=g.rgb+q+h;gl_FragColor=u>0.?vec4(texture2D(k,t).rgb*(1.-g.a)+z,1.):vec4(z,g.a);}';
  function programm(vs, fs, namen) {
    const pr = g.createProgram();
    [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].forEach(function (s) { const o = g.createShader(s[0]); g.shaderSource(o, s[1]); g.compileShader(o); g.attachShader(pr, o); });
    ['p', 'l', 'f', 'k'].forEach(function (k, i) { g.bindAttribLocation(pr, i, k); });
    g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr));
    const u = { pr: pr }; g.useProgram(pr);
    namen.forEach(function (k) { u[k] = g.getUniformLocation(pr, k); });
    ['a', 'b', 'c', 'd', 'k'].forEach(function (k, i) { if (u[k]) g.uniform1i(u[k], i); });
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
      }
      g = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: !L.erzwingen });
      if (!g) { cv.style.display = 'none'; return; }
      P = { s: programm(VS, FS, ['m', 'a', 's', 'v']), m: programm(VQ, FM, ['a', 'b']), d: programm(VQ, FD, ['a', 's']), e: programm(VQ, FE, ['a', 'b', 'c', 'd', 'w', 's', 'h', 'o', 'j', 'k', 'u']) };
      const ix = new Uint16Array(N * 6);
      for (let i = 0; i < N; i++) { const o = i * 6, e = i * 4; ix[o] = e; ix[o + 1] = ix[o + 3] = e + 1; ix[o + 2] = ix[o + 5] = e + 2; ix[o + 4] = e + 3; }
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ix, g.STATIC_DRAW);
      vb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, vb); g.bufferData(g.ARRAY_BUFFER, buf.byteLength, g.DYNAMIC_DRAW);
      qb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, qb); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
      T = { w: 0, h: 0, grund: textur(), atlas: null };
      g.texImage2D(g.TEXTURE_2D, 0, g.RGB, 1, 1, 0, g.RGB, g.UNSIGNED_BYTE, new Uint8Array([3, 4, 11]));   // Himmel: die leere Leinwand darunter, für den Bloom
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); atlasNeu(2048);
      T.ziel = [0, 1, 2, 3].map(function () { return { t: textur(), f: g.createFramebuffer(), w: 0, h: 0 }; });   // 0 = Schicht, 1..3 = 1/4, 1/8, 1/16
      g.clearColor(0, 0, 0, 0);
      cv.style.display = ''; geht = true; KX = { g: g }; n = 0; frisch = true;
    } catch (e) { geht = false; if (cv) cv.style.display = 'none'; }
  }
  /* Läuft die Schicht? v = false: ohne WebGL zeichnen (Prüfung des Ersatzwegs), true: wieder mit. */
  L.webgl = function (v) { if (v !== undefined) { geht = v ? null : false; if (cv) cv.style.display = v ? '' : 'none'; } if (geht === null) bauen(); return !!geht; };
  /* Für die Hintergrundwelten (welt.js): derselbe WebGL-Kontext als { g }, nach jedem Neuaufbau ein neues Objekt; null = kein WebGL.
     L.kulisse = Textur: liegt im nächsten fertig() deckend unter der Schicht. */
  let KX = null;
  L.kulisse = null;
  L.kontext = function () { if (geht === null) bauen(); return geht && !g.isContextLost() ? KX : null; };
  L.leinwand = function () { return geht ? cv : null; };

  /* ---------- Sammeln ---------- */
  let ab = 0;   // erstes Stück des laufenden Abschnitts, nur für den Ersatzweg
  const D = new Float32Array(N * 6), K = new Array(N);   // Ersatzweg: x, y, r, a, dx, dy und Farbe
  L.start = function (c, alsRauch) {
    if (geht === null) bauen();
    rauch = !!alsRauch; L.offen = true;
    if (geht) groesse(); else ab = n = 0;
  };
  function platzFuer() { if (n >= N) schub(); return n++ * Z * 4; }   // Anfang des nächsten Stücks in F
  let licht = 0, vornAb = -1;   // licht: 16 = Leuchtendes deckt ein wenig · vornAb: erstes Stück, das auch über dem Bloom liegt
  L.deckeln = function (an) { licht = an ? 16 : 0; };
  L.vorn = function () { vornAb = n; };
  function eck(q, x, y, u, v, k, art, m) { F[q] = x; F[q + 1] = y; F[q + 2] = u; F[q + 3] = v; U[q + 4] = k; F[q + 5] = art; F[q + 6] = m; }
  function vier(x, y, ax, ay, bx, by, u, v, k, art, m) {   // Raute um (x, y) mit den Halbachsen a und b
    const q = platzFuer();
    eck(q, x - ax - bx, y - ay - by, -u, -v, k, art, m); eck(q + 7, x + ax - bx, y + ay - by, u, -v, k, art, m); eck(q + 14, x - ax + bx, y - ay + by, -u, v, k, art, m); eck(q + 21, x + ax + bx, y + ay + by, u, v, k, art, m);
  }
  let tonK = 0, tonF = 0;   // Färbung: Anteil und Farbe
  function mischen(v, k) { const f = function (s) { const p = v >> s & 255; return Math.round(p + ((tonF >> s & 255) - p) * k) << s; }; return f(16) | f(8) | f(0); }
  function farbe(col, a) {
    let v = pack(col); if (DECK[col] !== undefined) a *= DECK[col];
    if (tonK) v = mischen(v, tonK);
    return (v | ((a > 1 ? 1 : a) * 255 + 0.5 | 0) << 24) >>> 0;
  }

  L.scheibe = function (x, y, r, col, a, deckt) {
    if (!(a > 0.003) || !(r > 0) || x + r < -8 || x - r > W + 8 || y + r < -8 || y - r > V.H + 8) return;
    if (a > 1) a = 1;
    fl += r * r * 4;
    if (!geht) { if (n >= N) return; const o = n * 6; D[o] = x; D[o + 1] = y; D[o + 2] = r; D[o + 3] = a; D[o + 5] = 0; K[n++] = col; return; }
    vier(x, y, r, 0, 0, r, 1, 1, farbe(col, a), rauch || deckt ? 8 : licht, 0);
  };
  function linie(x0, y0, x1, y1, b, k, deckt) {
    let h = b * T.s / 2;   // halbe Breite in Bildpunkten der Schicht; dünner als einer: blasser statt lückenhaft
    if (h < 0.5) { k = (k & 0xffffff | (k >>> 24) * h * 2 << 24) >>> 0; h = 0.5; }
    const dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy) || 1e-6, m = (h + 1) / T.s, ux = dx / l, uy = dy / l, e = b * 0.35, q = platzFuer();
    const ax = x0 - ux * e, ay = y0 - uy * e, bx = x1 + ux * e, by = y1 + uy * e, px = -uy * m, py = ux * m, art = 1 + deckt;
    eck(q, ax - px, ay - py, h, -h - 1, k, art, 0); eck(q + 7, bx - px, by - py, h, -h - 1, k, art, 0); eck(q + 14, ax + px, ay + py, h, h + 1, k, art, 0); eck(q + 21, bx + px, by + py, h, h + 1, k, art, 0);
  }
  L.strich = function (x, y, dx, dy, b, col, a) {
    if (!(a > 0.003) || x < -8 || x > W + 8 || y < -8 || y > V.H + 8) return;
    if (a > 1) a = 1;
    if (!geht) { if (n >= N) return; const o = n * 6; D[o] = x; D[o + 1] = y; D[o + 2] = b; D[o + 3] = a; D[o + 4] = dx; D[o + 5] = dy || 0.001; K[n++] = col; return; }
    linie(x, y, x + dx, y + dy, b, farbe(col, a), licht);
  };
  L.daempfen = function (x, y, r, a) { DIM[0] = (x + (V.sx || 0)) / W; DIM[1] = 1 - (y + (V.sy || 0)) / V.H; DIM[2] = W / r; DIM[3] = V.H / r; DIM[4] = a; };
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

  /* ---------- Bildatlas ----------
     Zwischenbilder liegen in einer gemeinsamen Textur, in Reihen gleicher Höhe. Voll: erst doppelt so hoch
     (der Inhalt wandert mit), dann von vorn. */
  let A = null, gen = 0, wuchs = -1;   // wuchs = Stand gen, der durch Wachsen entstand
  function wachsen() {   // von 2048 auf 4096 Zeilen, ohne ein Bild neu zu laden
    const alt = T.atlas, a = A, f = g.createFramebuffer();
    T.atlas = null; atlasNeu(4096); A.x = a.x; A.y = a.y; A.reihen = a.reihen; wuchs = gen;
    g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, alt, 0);
    g.bindTexture(g.TEXTURE_2D, T.atlas); g.copyTexSubImage2D(g.TEXTURE_2D, 0, 0, 0, 0, 0, a.w, a.h);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(f); g.deleteTexture(alt);
  }
  function gilt(z) {   // liegt noch an seinem Platz
    if (!z || z.g === gen) return !!z;
    if (z.g !== gen - 1 || wuchs !== gen) return false;
    z.g = gen; z.v /= 2; z.dv /= 2; return true;
  }
  function atlasNeu(h) {
    A = { w: 2048, h: h, x: 0, y: 0, reihen: [] }; gen++;
    if (!T.atlas) T.atlas = textur(); else g.bindTexture(g.TEXTURE_2D, T.atlas);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, A.w, A.h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
  }
  function lage(img) {   // Platz des Bildes: Ort und Maß eines Bildpunkts in der Textur
    let z = img.atlas;
    if (gilt(z)) return z;
    if (!(img.width > 0) || !(img.height > 0)) return null;
    let q = img.malen ? img.malen() : img;   // Buchstaben entstehen erst hier, auf der gemeinsamen Hilfsleinwand
    const k = Math.min(1, 1000 / img.width, 1000 / img.height);
    if (k < 1) { q = document.createElement('canvas'); q.width = Math.floor(img.width * k); q.height = Math.floor(img.height * k); q.getContext('2d').drawImage(img, 0, 0, q.width, q.height); }
    const w = Math.ceil((q.width + 2) / 16) * 16, h = Math.ceil((q.height + 2) / 16) * 16;
    let r = null;
    for (const o of A.reihen) if (o.h >= h && o.h <= h * 1.5 && o.x + w <= A.w) { r = o; break; }
    if (!r) {
      if (A.y + h > A.h) {
        schub();
        if (A.h < 4096 && g.getParameter(g.MAX_TEXTURE_SIZE) >= 4096) wachsen(); else atlasNeu(A.h);
      }
      r = { x: 0, y: A.y, h: h }; A.y += h; A.reihen.push(r);
    }
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, T.atlas);
    g.texSubImage2D(g.TEXTURE_2D, 0, r.x, r.y, g.RGBA, g.UNSIGNED_BYTE, q);
    z = img.atlas = { g: gen, x: r.x, y: r.y, u: r.x / A.w, v: r.y / A.h, du: q.width / img.width / A.w, dv: q.height / img.height / A.h };
    r.x += w; L.geladen++;
    return z;
  }
  L.stand = function () { return A && { hoehe: A.h, voll: A.y, neu: gen }; };   // für Messungen
  L.vorlegen = function (img) { if (geht) lage(img); };

  /* ---------- Zeichenstift ----------
     Punkte werden beim Anlegen des Pfads verschoben und gedreht, wie im 2D-Kontext. Flächen dürfen einspringen, aber keine Löcher haben. */
  let ma = 1, mb = 0, mc = 0, md = 1, me = 0, mf = 0, mq = 1;   // Verschiebung, Drehung, Streckung; mq = mittlerer Maßstab
  let X = new Float64Array(4096), xn = 0, sn = 0, rn = 0, strichel = [], R;   // R = Rückfall auf Canvas (js/gfx/stift-ersatz.js)
  const ST = [], ZR = 7;   // Anfänge der Linienzüge in X; ganze Kreise: Mitte, zwei Halbmesser, Winkel, Drehsinn (Teil von Loch)
  let RU = new Float64Array(ZR * 256), loch = false;
  function punkt(x, y) { if (xn + 2 > X.length) { const a = new Float64Array(X.length * 2); a.set(X); X = a; } X[xn++] = ma * x + mc * y + me; X[xn++] = mb * x + md * y + mf; }
  function rund(x, y, rx, ry, w, gegen) {
    if ((rn + 1) * ZR > RU.length) { const a = new Float64Array(RU.length * 2); a.set(RU); RU = a; }
    const o = rn++ * ZR, l1 = Math.sqrt(ma * ma + mb * mb), l2 = Math.sqrt(mc * mc + md * md), eben = Math.abs(l1 - l2) < 0.02 * mq;
    RU[o + 6] = gegen ? 1 : 0; if (gegen) loch = true;
    RU[o] = ma * x + mc * y + me; RU[o + 1] = mb * x + md * y + mf;
    if (eben) { RU[o + 2] = rx * mq; RU[o + 3] = ry * mq; RU[o + 4] = w + Math.atan2(mb, ma); }   // Spiegelung ist bei w = 0 ohne Belang
    else { RU[o + 2] = rx * l1; RU[o + 3] = ry * l2; RU[o + 4] = w + Math.atan2(mb, ma); }
  }
  const FELDER = ['globalAlpha', 'globalCompositeOperation', 'strokeStyle', 'fillStyle', 'lineWidth', 'lineCap', 'lineJoin', 'lineDashOffset', 'font', 'textAlign', 'textBaseline', 'shadowBlur', 'shadowColor', 'shadowOffsetX', 'shadowOffsetY', 'filter', 'miterLimit'], FN = FELDER.length, STAPEL = [];
  let tief = 0;
  function mass() { mq = Math.sqrt(Math.abs(ma * md - mb * mc)); }
  const S = {
    stift: true, globalAlpha: 1, globalCompositeOperation: 'source-over', strokeStyle: '#ffffff', fillStyle: '#ffffff', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', lineDashOffset: 0, font: '12px sans-serif', textAlign: 'left', textBaseline: 'alphabetic', hell: 0,
    save: function () {
      const o = STAPEL[tief] || (STAPEL[tief] = {}); tief++;
      for (let i = 0; i < FN; i++) o[FELDER[i]] = S[FELDER[i]];
      o.a = ma; o.b = mb; o.c = mc; o.d = md; o.e = me; o.f = mf; o.s = strichel; o.k = R.schnitt();
    },
    restore: function () {
      if (!tief) return;
      const o = STAPEL[--tief];
      for (let i = 0; i < FN; i++) S[FELDER[i]] = o[FELDER[i]];
      ma = o.a; mb = o.b; mc = o.c; md = o.d; me = o.e; mf = o.f; strichel = o.s; R.schnitt(o.k); mass();
    },
    translate: function (x, y) { me += ma * x + mc * y; mf += mb * x + md * y; },
    rotate: function (w) { const c = Math.cos(w), s = Math.sin(w), a = ma, b = mb; ma = a * c + mc * s; mb = b * c + md * s; mc = mc * c - a * s; md = md * c - b * s; },
    scale: function (x, y) { ma *= x; mb *= x; mc *= y; md *= y; mass(); },
    transform: function (a, b, c, d, e, f) { const q = ma, r = mb, s = mc, t = md; me += q * e + s * f; mf += r * e + t * f; ma = q * a + s * b; mb = r * a + t * b; mc = q * c + s * d; md = r * c + t * d; mass(); },
    /* Angaben wie auf der Leinwand darunter, in deren Bildpunkten */
    setTransform: function (a, b, c, d, e, f) {
      if (typeof a === 'object') { f = a.f; e = a.e; d = a.d; c = a.c; b = a.b; a = a.a; }
      if (a === undefined) { a = d = 1; b = c = e = f = 0; }
      const s = V.scale; ma = a / s; mb = b / s; mc = c / s; md = d / s; me = e / s - (V.sx || 0); mf = f / s - (V.sy || 0); mass();
    },
    resetTransform: function () { S.setTransform(1, 0, 0, 1, 0, 0); },
    getTransform: function () { const s = V.scale; return new DOMMatrix([ma * s, mb * s, mc * s, md * s, (me + (V.sx || 0)) * s, (mf + (V.sy || 0)) * s]); },
    beginPath: function () { xn = sn = rn = 0; loch = false; },
    moveTo: function (x, y) { ST[sn++] = xn; punkt(x, y); },
    lineTo: function (x, y) { if (!sn) ST[sn++] = xn; punkt(x, y); },
    closePath: function () { if (sn) { const a = ST[sn - 1], x = X[a], y = X[a + 1]; if (xn - a > 2 && (X[xn - 2] !== x || X[xn - 1] !== y)) { punkt(0, 0); X[xn - 2] = x; X[xn - 1] = y; } } },
    rect: function (x, y, w, h) { S.moveTo(x, y); S.lineTo(x + w, y); S.lineTo(x + w, y + h); S.lineTo(x, y + h); S.closePath(); },
    quadraticCurveTo: function (x1, y1, x, y) {
      if (!sn) S.moveTo(x1, y1);
      const px = X[xn - 2], py = X[xn - 1], qx = ma * x1 + mc * y1 + me, qy = mb * x1 + md * y1 + mf, rx = ma * x + mc * y + me, ry = mb * x + md * y + mf;
      const m = Math.max(2, Math.min(14, Math.ceil(Math.sqrt(Math.abs(px - 2 * qx + rx) + Math.abs(py - 2 * qy + ry)) * 0.9)));
      for (let i = 1; i <= m; i++) { const u = i / m, v = 1 - u; punkt(0, 0); X[xn - 2] = v * v * px + 2 * u * v * qx + u * u * rx; X[xn - 1] = v * v * py + 2 * u * v * qy + u * u * ry; }
    },
    bezierCurveTo: function (x1, y1, x2, y2, x, y) {
      if (!sn) S.moveTo(x1, y1);
      const px = X[xn - 2], py = X[xn - 1], t = function (a, b) { return [ma * a + mc * b + me, mb * a + md * b + mf]; }, p = t(x1, y1), q = t(x2, y2), r = t(x, y);
      const m = Math.max(3, Math.min(24, Math.ceil(Math.sqrt(Math.abs(px - 2 * p[0] + q[0]) + Math.abs(py - 2 * p[1] + q[1]) + Math.abs(p[0] - 2 * q[0] + r[0]) + Math.abs(p[1] - 2 * q[1] + r[1])) * 1.3)));
      for (let i = 1; i <= m; i++) { const u = i / m, v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; punkt(0, 0); X[xn - 2] = a * px + b * p[0] + c * q[0] + d * r[0]; X[xn - 1] = a * py + b * p[1] + c * q[1] + d * r[1]; }
    },
    arcTo: function (x1, y1, x2, y2, r) {   // Ecke bei (x1, y1) mit Halbmesser r abrunden
      if (!sn) { S.moveTo(x1, y1); return; }
      const e = ma * md - mb * mc || 1e-9, u = X[xn - 2] - me, v = X[xn - 1] - mf, x0 = (md * u - mc * v) / e, y0 = (ma * v - mb * u) / e;
      const a = Math.atan2(y0 - y1, x0 - x1), b = Math.atan2(y2 - y1, x2 - x1); let w = b - a; w -= Math.round(w / 6.283185307) * 6.283185307;
      const t = Math.abs(Math.tan(w / 2)); if (!(r > 0) || t < 1e-4 || t > 1e4) { S.lineTo(x1, y1); return; }
      const l = r / t, z = r / Math.abs(Math.sin(w / 2)), cx = x1 + Math.cos(a + w / 2) * z, cy = y1 + Math.sin(a + w / 2) * z;
      S.lineTo(x1 + Math.cos(a) * l, y1 + Math.sin(a) * l);
      const p = Math.atan2(y1 + Math.sin(a) * l - cy, x1 + Math.cos(a) * l - cx); let k = Math.atan2(y1 + Math.sin(b) * l - cy, x1 + Math.cos(b) * l - cx) - p; k -= Math.round(k / 6.283185307) * 6.283185307;
      for (let i = 1; i <= 8; i++) S.lineTo(cx + Math.cos(p + k * i / 8) * r, cy + Math.sin(p + k * i / 8) * r);
    },
    roundRect: function (x, y, w, h, r) {
      r = Math.min(Array.isArray(r) ? r[0] || 0 : r || 0, Math.abs(w) / 2, Math.abs(h) / 2);
      S.moveTo(x + r, y); S.lineTo(x + w - r, y); S.arcTo(x + w, y, x + w, y + h, r); S.lineTo(x + w, y + h - r); S.arcTo(x + w, y + h, x, y + h, r);
      S.lineTo(x + r, y + h); S.arcTo(x, y + h, x, y, r); S.lineTo(x, y + r); S.arcTo(x, y, x + w, y, r); S.closePath();
    },
    arc: function (x, y, r, a, b, ccw) {
      let w = b - a;
      if (Math.abs(w) > 6.28) { rund(x, y, r, r, 0, ccw); return; }
      if (!ccw && w < 0) w += Math.PI * 2; else if (ccw && w > 0) w -= Math.PI * 2;
      const m = Math.max(2, Math.ceil(Math.abs(w) * Math.sqrt(r * mq + 1)));
      if (!sn) ST[sn++] = xn;
      for (let i = 0; i <= m; i++) punkt(x + Math.cos(a + w * i / m) * r, y + Math.sin(a + w * i / m) * r);
    },
    ellipse: function (x, y, rx, ry, w, a, b, ccw) {
      if (b === undefined || Math.abs(b - a) > 6.28) { rund(x, y, rx, ry, w, ccw); return; }
      const k = [ma, mb, mc, md, me, mf]; S.translate(x, y); S.rotate(w); S.scale(rx, ry); S.arc(0, 0, 1, a, b, ccw);
      ma = k[0]; mb = k[1]; mc = k[2]; md = k[3]; me = k[4]; mf = k[5]; mass();
    },
    setLineDash: function (d) { strichel = d; },
    getLineDash: function () { return strichel; },
    fillRect: function (x, y, w, h) { S.beginPath(); S.rect(x, y, w, h); S.fill(); },
    strokeRect: function (x, y, w, h) { S.beginPath(); S.rect(x, y, w, h); S.stroke(); },
    fill: function (regel) {
      const d = deckt(), wie = R.fremd(S.fillStyle) || (regel === 'evenodd' ? regel : loch && rn + sn > 1 ? 'Fläche mit Loch' : '');
      if (wie) { R.flaeche(wie, regel); return; }
      if (typeof S.fillStyle !== 'string') { muster(S.fillStyle, d); return; }
      const k = farbe(S.fillStyle, S.globalAlpha);
      for (let i = 0; i < sn; i++) { const e = i + 1 < sn ? ST[i + 1] : xn; if (e - ST[i] > 4) flaeche(ST[i], e, k, d); }
      for (let i = 0; i < rn; i++) {
        const o = i * ZR, u = RU[o + 2], v = RU[o + 3], g1 = 1 / T.s, cs = Math.cos(RU[o + 4]), sw = Math.sin(RU[o + 4]), a = u + g1, b = v + g1, r = Math.min(u, v), q = 1 + g1 / r;
        vier(RU[o], RU[o + 1], cs * a, sw * a, -sw * b, cs * b, q, q, k, 3 + d, r * T.s);
      }
    },
    stroke: function () {
      const wie = R.fremd(S.strokeStyle); if (wie || typeof S.strokeStyle !== 'string') { R.strich(wie || 'Muster als Strich'); return; }
      const k = farbe(S.strokeStyle, S.globalAlpha), d = deckt(), b = S.lineWidth * mq;
      for (let j = 0; j < sn; j++) {
        const a = ST[j], e = j + 1 < sn ? ST[j + 1] : xn;
        for (let i = a + 2; i < e; i += 2) {
          if (X[i] === X[i - 2] && X[i + 1] === X[i - 1] && e - a > 4) continue;
          if (strichel.length) gestrichelt(X[i - 2], X[i - 1], X[i], X[i + 1], b, k, d); else linie(X[i - 2], X[i - 1], X[i], X[i + 1], b, k, d);
        }
      }
      for (let i = 0; i < rn; i++) {
        const o = i * ZR, u = RU[o + 2] * T.s, v = RU[o + 3] * T.s;
        let h = b * T.s / 2, f = k; if (h < 0.5) { f = (k & 0xffffff | (k >>> 24) * h * 2 << 24) >>> 0; h = 0.5; }
        const m = u + h + 1, w = v + h + 1, t = Math.min(0.85, h / 1000);
        if (Math.abs(u - v) < 0.3) vier(RU[o], RU[o + 1], m / T.s, 0, 0, m / T.s, m, m, f, 2 + d + t, u);
        else { const cs = Math.cos(RU[o + 4]) / T.s, sw = Math.sin(RU[o + 4]) / T.s; vier(RU[o], RU[o + 1], cs * m, sw * m, -sw * w, cs * w, m, w, f, 5 + d + t, Math.min(1023, Math.round(u * 4)) + 1024 * Math.min(1023, Math.round(v * 4))); }
      }
    },
    /* wie im 2D-Kontext: (bild, x, y) · (bild, x, y, w, h) · (bild, sx, sy, sw, sh, x, y, w, h) */
    drawImage: function (img, a, b, c, d, x, y, w, h) {
      if (y === undefined) { x = a; y = b; w = c === undefined ? img.width : c; h = c === undefined ? img.height : d; a = b = 0; c = img.width; d = img.height; }
      const wie = R.fremd(); if (wie) { R.bild(wie, arguments, [x, y, w, h]); return; }
      const z = lage(img); if (!z) return;
      bild(z, a, b, c, d, ma * x + mc * y + me, mb * x + md * y + mf, ma * w, mb * w, mc * h, md * h, S.hell);
    },
    /* Teil s = { n: Leinwand, hw, hh } um (x, y), gedreht um rot, gestreckt um sx, sy; fl = Aufblitzen (art.put). */
    teil: function (s, x, y, rot, sx, sy, fl) {
      const wie = R.fremd(); if (wie) { R.teil(wie, s, x, y, rot, sx, sy); return; }
      const z = lage(s.n), cs = rot ? Math.cos(rot) : 1, sw = rot ? Math.sin(rot) : 0, u = 2 * s.hw * sx, v = 2 * s.hh * sy;
      const ax = (ma * cs + mc * sw) * u, ay = (mb * cs + md * sw) * u, bx = (mc * cs - ma * sw) * v, by = (md * cs - mb * sw) * v;
      bild(z, 0, 0, s.n.width, s.n.height, ma * x + mc * y + me - (ax + bx) / 2, mb * x + md * y + mf - (ay + by) / 2, ax, ay, bx, by, fl);
    },
    ton: function (col, k) { tonK = k || 0; tonF = k ? pack(col) : 0; },
    fillText: function (t, x, y) { schrift(String(t), x, y, false); },
    strokeText: function (t, x, y) { schrift(String(t), x, y, true); },
    measureText: function (t) { return { width: weite(schriftart(), String(t)) }; }
  };
  function deckt() { return S.globalCompositeOperation === 'lighter' ? licht : 8; }
  function bild(z, sx, sy, sw, sh, x, y, ax, ay, bx, by, hell) {   // Ecke (x, y), Kanten a und b
    const x0 = Math.min(x, x + ax, x + bx, x + ax + bx), y0 = Math.min(y, y + ay, y + by, y + ay + by), r = Math.abs(ax) + Math.abs(ay) + Math.abs(bx) + Math.abs(by);
    if (x0 > W + 8 || y0 > V.H + 8 || x0 + r < -8 || y0 + r < -8 || !(S.globalAlpha > 0.003)) return;
    const u = z.u + sx * z.du, v = z.v + sy * z.dv, uu = u + sw * z.du, vv = v + sh * z.dv, m = tonK || (hell > 0 ? hell : 0);
    const k = ((tonK ? tonF : 0xffffff) | (Math.min(1, S.globalAlpha) * 255 + 0.5 | 0) << 24) >>> 0, art = 4 + deckt(), q = platzFuer();
    eck(q, x, y, u, v, k, art, m); eck(q + 7, x + ax, y + ay, uu, v, k, art, m); eck(q + 14, x + bx, y + by, u, vv, k, art, m); eck(q + 21, x + ax + bx, y + ay + by, uu, vv, k, art, m);
  }
  function muster(p, d) {   // Fläche mit Kachelmuster (CanvasPattern mit Feld bild = Leinwand, 96 × 96), nur Vierecke, nur verschoben
    let eben = !rn && Math.abs(mb) + Math.abs(mc) + Math.abs(ma - 1) + Math.abs(md - 1) < 1e-6; for (let i = 0; eben && i < sn; i++) { const m = (i + 1 < sn ? ST[i + 1] : xn) - ST[i]; eben = m === 8 || m === 10; }
    if (!eben) { R.flaeche('Muster auf anderer Fläche als Viereck'); return; }
    const z = p.bild && lage(p.bild); if (!z) return;
    const k = (z.x / 16 | z.y / 16 << 8 | (Math.min(1, S.globalAlpha) * 255 + 0.5 | 0) << 24) >>> 0;
    for (let i = 0; i < sn; i++) {
      const a = ST[i], q = platzFuer(), f = function (o, j) { eck(o, X[a + j], X[a + j + 1], X[a + j] - me, X[a + j + 1] - mf, k, 6 + d, 0); };
      f(q, 0); f(q + 7, 2); f(q + 14, 6); f(q + 21, 4);
    }
  }
  function gestrichelt(x0, y0, x1, y1, b, k, d) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy) || 1, an = strichel[0] * mq, um = an + strichel[1] * mq;
    for (let s = -(((S.lineDashOffset * mq % um) + um) % um); s < l; s += um) { const u = Math.max(0, s) / l, v = Math.min(l, s + an) / l; if (v > u) linie(x0 + dx * u, y0 + dy * u, x0 + dx * v, y0 + dy * v, b, k, d); }
  }
  /* Fläche aus den Punkten X[a..e): vier Ecken direkt, sternförmige als Fächer um die Mitte, übrige durch Abschneiden von Ohren. */
  function flaeche(a, e, k, d) {
    if (X[a] === X[e - 2] && X[a + 1] === X[e - 1]) e -= 2;
    const m = (e - a) / 2, r = 1 + d; if (m < 3) return;
    const kreuz = function (i, j, l) { return (X[j] - X[i]) * (X[l + 1] - X[i + 1]) - (X[j + 1] - X[i + 1]) * (X[l] - X[i]); };
    const vier4 = function (i, j, l, o) { const q = platzFuer(); eck(q, X[i], X[i + 1], 9, 0, k, r, 0); eck(q + 7, X[j], X[j + 1], 9, 0, k, r, 0); eck(q + 14, X[l], X[l + 1], 9, 0, k, r, 0); eck(q + 21, X[o], X[o + 1], 9, 0, k, r, 0); };
    if (m === 3) { vier4(a, a + 2, a + 4, a + 4); return; }
    if (m === 4) {
      const p = kreuz(a, a + 2, a + 4), q = kreuz(a, a + 4, a + 6), u = kreuz(a + 2, a + 4, a + 6), v = kreuz(a + 6, a, a + 2);
      if (p * q >= 0 && u * v >= 0) { vier4(a, a + 2, a + 6, a + 4); return; }
    }
    let cx = 0, cy = 0; for (let i = a; i < e; i += 2) { cx += X[i] / m; cy += X[i + 1] / m; }
    let plus = 0, minus = 0;
    for (let i = a; i < e; i += 2) { const j = i + 2 < e ? i + 2 : a, w = (X[i] - cx) * (X[j + 1] - cy) - (X[i + 1] - cy) * (X[j] - cx); if (w > 1e-6) plus++; else if (w < -1e-6) minus++; }
    if (!plus || !minus) {
      for (let i = a; i < e; i += 4) {   // zwei Dreiecke je Stück
        const j = i + 2 < e ? i + 2 : a, l = i + 2 < e ? (i + 4 < e ? i + 4 : a) : a, q = platzFuer();
        eck(q, X[i], X[i + 1], 9, 0, k, r, 0); eck(q + 7, cx, cy, 9, 0, k, r, 0); eck(q + 14, X[j], X[j + 1], 9, 0, k, r, 0); eck(q + 21, X[l], X[l + 1], 9, 0, k, r, 0);
      }
      return;
    }
    let f = 0; const I = []; for (let i = a; i < e; i += 2) { const j = i + 2 < e ? i + 2 : a; f += X[i] * X[j + 1] - X[j] * X[i + 1]; I.push(i); }
    const s = f > 0 ? 1 : -1;
    for (let i = 0, fehl = 0; I.length > 3 && fehl < I.length;) {
      const l = I.length, p = I[(i + l - 1) % l], q = I[i % l], u = I[(i + 1) % l];
      let ohr = kreuz(p, q, u) * s > 0;
      for (let j = 0; ohr && j < l; j++) { const o = I[j]; if (o !== p && o !== q && o !== u && kreuz(p, q, o) * s >= 0 && kreuz(q, u, o) * s >= 0 && kreuz(u, p, o) * s >= 0) ohr = false; }
      if (ohr) { vier4(p, q, u, u); I.splice(i % l, 1); fehl = 0; i = i % I.length; } else { i = (i + 1) % l; fehl++; }
    }
    vier4(I[0], I[1], I[2], I[2]);
  }
  /* ---------- Schrift: jedes Zeichen einmal weiß gezeichnet, im Flug nur gefärbt gesetzt ----------
     Ein neues Zeichen kostet am Handy 1 bis 3 ms. Ein Bild legt darum höchstens NEU ms lang Zeichen an; was dann noch fehlt, steht kurz in
     einer schon vorhandenen Größe da (oder gar nicht) und kommt über L.schriftNach in den nächsten Bildern. */
  const ART = {}, NEU = 2.5, WART = new Map(); let nurLaden = false, neuMs = 0;
  const hilf = document.createElement('canvas'), hx = hilf.getContext('2d', { willReadFrequently: true });
  function schriftart() {   // '700 12px system-ui' → Maß und Zeichenbilder je Stärke und Schrift
    let o = ART[S.font]; if (o) return o;
    const m = /^(.*?)([\d.]+)px\s*(.*)$/.exec(S.font) || ['', '', '12', 'sans-serif'], id = m[1] + '|' + m[3], px = +m[2];
    let b = ART[id];
    if (!b) {
      const c = document.createElement('canvas').getContext('2d'), h = function (l) { c.textBaseline = l; return c.measureText('H').actualBoundingBoxAscent || 0; };
      c.font = m[1] + '100px ' + m[3];
      b = ART[id] = { vor: m[1], nach: m[3], c: c, w: {}, z: {}, da: {}, id: id, mitte: (h('alphabetic') - h('middle')) / 100 };
    }
    return (ART[S.font] = { b: b, px: px });
  }
  function weite(o, t) { let w = 0; for (const z of t) w += o.b.w[z] || (o.b.w[z] = o.b.c.measureText(z).width / 100); return w * o.px; }
  function zeichen(b, z, g1, rand) {   // g1 = Bildpunkte je Geviert, rand = Linienbreite in Geviert (0 = gefüllt)
    const key = z + g1 + '|' + rand; let s = b.z[key]; if (s) return s;
    const w = weite({ b: b, px: 1 }, z), p = rand / 2 + 0.12, c = { width: Math.ceil((w + 2 * p) * g1), height: Math.ceil((1.2 + 2 * p) * g1), atlas: null, malen: function () { return malen(c, b, z, g1, rand, p); } };
    s = b.z[key] = { c: c, p: p, w: c.width / g1, h: c.height / g1, g1: g1, rand: rand }; (b.da[z] = b.da[z] || []).push(s);
    return s;
  }
  function malen(c, b, z, g1, rand, p) {
    const x = hx; hilf.width = c.width; hilf.height = c.height; x.font = b.vor + g1 + 'px ' + b.nach; x.fillStyle = x.strokeStyle = '#ffffff'; x.lineJoin = 'round';
    if (rand) { x.lineWidth = rand * g1; x.strokeText(z, p * g1, (0.92 + p) * g1); } else x.fillText(z, p * g1, (0.92 + p) * g1);
    return hilf;
  }
  function liegt(s) { return !!s && gilt(s.c.atlas); }
  function ersatz(b, z, g1, rand) {   // dasselbe Zeichen in der nächstliegenden Größe, die schon im Atlas liegt
    let r = null, d = 1e9; for (const s of b.da[z] || []) { const e = Math.abs(s.g1 - g1) + Math.abs(s.rand - rand) * 40; if (!s.rand === !rand && e < d && liegt(s)) { r = s; d = e; } }
    return r;
  }
  /* Ein zurückgestelltes Zeichen nachholen; false = keines offen */
  L.schriftNach = function () {
    if (!geht || !WART.size) return false;
    const e = WART.entries().next().value, q = e[1]; WART.delete(e[0]); lage(zeichen(q[0], q[1], q[2], q[3]).c); return true;
  };
  function schrift(t, x, y, rand) {
    const wie = !nurLaden && (R.fremd(rand ? S.strokeStyle : S.fillStyle) || (typeof (rand ? S.strokeStyle : S.fillStyle) !== 'string' ? 'Muster als Schriftfarbe' : '')); if (wie) { R.text(wie, t, x, y, rand); return; }
    const o = schriftart(), px = o.px, b = o.b, g1 = [16, 24, 36, 54, 80].find(function (v) { return v >= px * mq * T.s * 0.9; }) || 80, lw = rand ? Math.max(0.02, Math.round(S.lineWidth / px * 25) / 25) : 0;
    if (S.textAlign === 'center') x -= weite(o, t) / 2; else if (S.textAlign === 'right' || S.textAlign === 'end') x -= weite(o, t);
    if (S.textBaseline === 'middle') y += b.mitte * px;
    const vk = tonK, vf = tonF; tonF = farbe(rand ? S.strokeStyle : S.fillStyle, 1) & 0xffffff; tonK = 1;
    for (const z of t) {
      if (z !== ' ') {
        let s = b.z[z + g1 + '|' + lw];
        if (!liegt(s)) {
          if (nurLaden || neuMs < NEU) { const a = performance.now(); s = zeichen(b, z, g1, lw); lage(s.c); if (!nurLaden) neuMs += performance.now() - a; }
          else { WART.set(b.id + z + g1 + '|' + lw, [b, z, g1, lw]); s = ersatz(b, z, g1, lw); }
        }
        if (s && !nurLaden) S.drawImage(s.c, x - s.p * px, y - (0.92 + s.p) * px, s.w * px, s.h * px);
      }
      x += weite(o, z);
    }
    tonK = vk; tonF = vf;
  }
  /* Große Einblendung (Banner): legt fehlende Zeichen an, höchstens ms Millisekunden lang; false = noch nicht alle da, der Aufrufer
     lässt den Text dieses Bild aus. Ein ganzes Banner auf einmal kostet am Handy über 100 ms, so kommt es wenige Bilder später. */
  let bereit = '';
  L.schriftBereit = function (font, t, ms) {
    const m = Math.round(V.scale * 100) + font;   // andere Auflösung, andere Zeichenbilder
    if (!geht || bereit === m + t) return true;
    const e = performance.now() + ms; let neu = 0;
    for (const z of new Set(t)) {
      if (performance.now() > e && neu) return false;
      const k = m + z; if (!DA[k]) { DA[k] = 1; neu++; L.buchstaben(font, z); }
    }
    bereit = m + t; return true;
  };
  const DA = {};
  /* Zeichen t in der Schrift font schon jetzt anlegen; rand = Linienbreite der Kontur (js/gfx/vorrat.js) */
  L.buchstaben = function (font, t, rand) {
    if (!geht) return; groesse();
    const alt = S.font, lw = S.lineWidth; S.font = font; S.lineWidth = rand || 1; ma = md = mq = 1; nurLaden = true; schrift(t, 0, 0, !!rand); nurLaden = false; S.font = alt; S.lineWidth = lw;
  };
  /* Rückfall: fertiges Bild q an diese Stelle der Reihenfolge setzen; misch = Mischart wie im 2D-Kontext */
  R = gfx.stiftErsatz(S, {
    pfad: function () { return { X: X, xn: xn, ST: ST, sn: sn, RU: RU, rn: rn }; },
    lage: function () { return [ma, mb, mc, md, me, mf]; }, mass: function () { return T.s; }, feld: function () { return [W, V.H, V.scale]; }, scheibe: L.bild,
    einfuegen: function (q, x, y, w, h, misch) {
      schub();
      if (!T.hilf) T.hilf = textur(); else { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, T.hilf); }
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, q);
      const o = platzFuer(), k = 0xffffffff, art = misch === 'lighter' ? 4 : 12;
      eck(o, x, y, 0, 0, k, art, 0); eck(o + 7, x + w, y, 1, 0, k, art, 0); eck(o + 14, x, y + h, 0, 1, k, art, 0); eck(o + 21, x + w, y + h, 1, 1, k, art, 0);
      schub(T.hilf, misch);
    }
  });
  L.pruefstift = null;   // gesetzt: stift() liefert ihn statt des eigenen (js/tests/stift.js)
  L.probe = function () { return gfx.stiftErsatz.probe(S); };
  L.stift = function (c) {
    if (c.stift) return c;
    if (L.pruefstift) return L.pruefstift;
    if (geht === null) bauen();
    if (!geht || (L.feld ? c.canvas !== L.feld : c.canvas.id !== 'cv')) return c;
    groesse();
    ma = md = mq = 1; mb = mc = me = mf = 0; tief = 0; strichel = []; tonK = 0; S.hell = 0; S.lineDashOffset = 0; R.neu();
    S.globalCompositeOperation = 'source-over'; S.globalAlpha = 1; S.lineWidth = 1; S.textAlign = 'left'; S.textBaseline = 'alphabetic';
    return S;
  };
  /* Leuchtscheibe an der Stelle des Stifts (FX.glow) */
  S.schein = function (x, y, r, col, a) {
    const wie = R.fremd(); if (wie) { R.schein(wie, x, y, r, col, a); return; }
    if (tonK) { const k = farbe(col, 1) & 0xffffff; col = '#' + ('00000' + ((k & 255) << 16 | k & 0xff00 | k >> 16).toString(16)).slice(-6); } L.scheibe(ma * x + mc * y + me, mb * x + md * y + mf, r * mq, col, a, S.globalCompositeOperation !== 'lighter'); };

  /* ---------- Schicht zeichnen ---------- */
  function groesse() {
    T.s = Math.min(2.5, V.scale);   // Bildpunkte der Schicht je Spieleinheit
    const w = Math.max(16, Math.round(W * T.s)), h = Math.max(16, Math.round(V.H * T.s));
    if (T.w === w && T.h === h) return;
    T.w = cv.width = w; T.h = cv.height = h;
    T.ziel.forEach(function (z, i) {
      const d = i ? 4 << (i - 1) : 1; z.w = Math.max(2, i ? feldTeil(W, d) : w); z.h = Math.max(2, i ? feldTeil(V.H, d) : h);
      g.bindTexture(g.TEXTURE_2D, z.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, z.w, z.h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
      g.bindFramebuffer(g.FRAMEBUFFER, z.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, z.t, 0);
    });
  }
  function feldTeil(v, d) { return Math.round(v * Math.min(2, V.scale) / d); }   // Bloom-Stufen: 1/4, 1/8, 1/16 des Bildes, höchstens von 2 Bildpunkten je Einheit
  function voll(z) { if (z) { g.bindFramebuffer(g.FRAMEBUFFER, z.f); g.viewport(0, 0, z.w, z.h); } else { g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, T.w, T.h); } g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
  function tex(i, t) { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); }
  function schub(t, misch) {   // gesammelte Stücke in die Schicht zeichnen
    const z0 = T.ziel[0];
    g.bindFramebuffer(g.FRAMEBUFFER, z0.f); g.viewport(0, 0, z0.w, z0.h);
    if (frisch) { g.clear(g.COLOR_BUFFER_BIT); frisch = false; }
    if (!n) return;
    g.bindBuffer(g.ARRAY_BUFFER, vb); g.bufferSubData(g.ARRAY_BUFFER, 0, F.subarray(0, n * Z * 4));
    stuecke(0, n, t || T.atlas, misch, 1);
    if (vornAb > 0) vornAb = 0;   // ein voller Puffer mittendrin: über dem Bloom liegt nur, was danach kommt
    gesamt += n; n = 0;
  }
  function stuecke(von, zahl, t, misch, hellK) {   // Stücke aus vb zeichnen
    g.useProgram(P.s.pr); g.uniform4f(P.s.m, 2 / W, -2 / V.H, 2 * (V.sx || 0) / W - 1, 1 - 2 * (V.sy || 0) / V.H); g.uniform2f(P.s.s, 1 / A.w, 1 / A.h); g.uniform2f(P.s.v, hellK, SP.GLANZ.deckel);
    tex(0, t); g.bindBuffer(g.ARRAY_BUFFER, vb);
    for (let i = 0; i < 4; i++) g.enableVertexAttribArray(i);
    g.vertexAttribPointer(0, 2, g.FLOAT, false, 28, 0); g.vertexAttribPointer(1, 2, g.FLOAT, false, 28, 8);
    g.vertexAttribPointer(2, 4, g.UNSIGNED_BYTE, true, 28, 16); g.vertexAttribPointer(3, 2, g.FLOAT, false, 28, 20);
    g.enable(g.BLEND); g.blendFunc(misch === 'destination-out' ? g.ZERO : misch === 'multiply' ? g.DST_COLOR : g.ONE, misch === 'screen' ? g.ONE_MINUS_SRC_COLOR : g.ONE_MINUS_SRC_ALPHA);
    g.drawElements(g.TRIANGLES, zahl * 6, g.UNSIGNED_SHORT, von * 12);
    g.disable(g.BLEND);
    for (let i = 1; i < 4; i++) g.disableVertexAttribArray(i);
  }
  L.fertig = function (feld, bloom) {
    L.flaeche = fl / (W * V.H); fl = 0;
    if (geht === null) bauen();
    if (!geht || g.isContextLost()) { n = 0; hell = 0; vornAb = -1; licht = 0; return false; }
    groesse(); const m = vornAb < 0 ? 0 : vornAb, zv = vornAb < 0 ? 0 : n - vornAb; vornAb = -1; licht = 0; schub(); frisch = true; neuMs = 0;
    const z0 = T.ziel[0];
    g.bindBuffer(g.ARRAY_BUFFER, qb); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    if (bloom) {   // verkleinertes Bild in drei Stufen
      if (feld) { tex(0, T.szene || (T.szene = textur())); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, feld); }
      tex(0, feld ? T.szene : T.grund); tex(1, z0.t); g.useProgram(P.m.pr); voll(T.ziel[1]);
      g.useProgram(P.d.pr);
      for (let i = 2; i < 4; i++) { const q = T.ziel[i - 1]; tex(0, q.t); g.uniform2f(P.d.s, 0.5 / q.w, 0.5 / q.h); voll(T.ziel[i]); }
    }
    g.useProgram(P.e.pr); g.uniform1f(P.e.h, hell); g.uniform4f(P.e.o, DIM[0], DIM[1], DIM[2], DIM[3]); g.uniform1f(P.e.j, DIM[4]);
    g.uniform4f(P.e.w, bloom ? 0.5 : 0, 0.5, 0.45, SP.GLANZ.bloomdeckel / 3); g.uniform2f(P.e.s, 0.5 / T.ziel[2].w, 0.5 / T.ziel[2].h);
    tex(0, z0.t); tex(1, T.ziel[1].t); tex(2, T.ziel[2].t); tex(3, T.ziel[3].t);
    g.uniform1f(P.e.u, L.kulisse ? 1 : 0); if (L.kulisse) tex(4, L.kulisse); L.kulisse = null;
    voll(null);
    if (zv > 0 && (bloom || hell > 0)) stuecke(m, zv, T.atlas, '', SP.GLANZ.vorn);   // liegt noch im Puffer: nur ein weiterer Zug
    L.letzte = gesamt; gesamt = 0; hell = 0; DIM[4] = 0;
    return true;
  };
})();
