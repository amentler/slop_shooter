/* Hintergrundwelten: gezeichnet mit WebGL in eine eigene Textur, die unter allem anderen liegt (js/gfx/leucht.js).
   Jede Welt besteht aus wenigen kleinen Zwischenbildern (js/gfx/welt-maler.js), die in Portionen von wenigen Millisekunden
   gerechnet werden – im Menü für die nächste offene Mission; wer vorher oder anderswo losfliegt, sieht zuerst grobe Bilder. Je Bild liest die
   Welt nur den Flugzustand (Zeit, Boss, Schiff, Superwaffen) und legt etwa zehn Ebenen übereinander.
     gfx.welt.bild(S)            Ebenen für den Flugzustand S zeichnen; false = diese Mission hat keine Welt
     gfx.welt.vor(id)            Zwischenbilder einer Welt vorab rechnen (Menü)
     gfx.welt.fertig(id)         alles sofort zu Ende rechnen (Prüfhilfe)
     gfx.welt.schein(x, y, k, farbe)   große Explosion: die Wolken dort leuchten kurz auf
     gfx.welt.messen()           Leuchtdichte des letzten Bildes ohne Sterne { median, p99, max, mitte } (Prüfhilfe)
     gfx.welt.webgl(v)           läuft die Kulisse über WebGL? v = false erzwingt den Ersatzweg
   Lesbarkeit: Jede Ebene begrenzt ihre Leuchtdichte auf SP.WELT_DECKEL, und alle Ebenen decken einander ab statt sich zu
   addieren – so kann auch die Summe den Deckel nie überschreiten. Zur Feldmitte sinkt er um SP.WELT_RUHE. Ohne WebGL rechnet derselbe Ablauf in JavaScript ein
   grobes Bild, zeilenweise über mehrere Bilder verteilt.
   Zufall: eigener Generator mit festem Startwert; weder SP.rng noch Math.random. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, V = gfx.view, W = V.W, TAU = Math.PI * 2;
  const PUFFER = 0.83;   // der Schattierer rechnet Leuchtdichte und Wurzel genähert: so weit bleibt er unter dem Deckel
  const SPITZE = 2.2;   // Lichter und Linien unter 2 Einheiten dürfen über den Deckel: Fenster, sonnenseitiger Planetenrand
  const RAND = 30;   // so weit ragen die Ebenen über den Bildrand (Wackeln)
  const M = gfx.weltMaler = {};   // Welten: { bilder: { name: { w, h, malen: function* } }, szene: function (z, b) }
  let cv = null, g = null, geht = null, P = null, qb = null, x2 = null, takt = 0, vorhin = 0, gezeigt = null, dran = false, breit = 0, hoch = 0;
  const saetze = {};   // Kennung → { id, bilder, arbeit, zuletzt }
  let nr = 0;

  /* ---------- Zwischenbilder rechnen ----------
     Jedes Bild gibt es zweimal: grob (ein Viertel der Kantenlänge, ein Sechzehntel der Arbeit; für den Kaltstart) und fein. Im Menü
     entsteht gleich das feine. Im Flug kommt zuerst das grobe, das feine nur in ruhigen Augenblicken; es blendet dann darüber. */
  const VORRAT = 2;   // Welten im Speicher: die laufende und die nächste; die am längsten unbenutzte weicht
  function satz(id) {
    let s = saetze[id];
    if (!s) {
      s = saetze[id] = { id: id, bilder: {}, fein: [], grob: [], zuletzt: 0 };
      for (const n in M[id].bilder) {
        const b = M[id].bilder[n], x = s.bilder[n] = { fein: null, grob: null, da: 0 }, gw = Math.max(32, b.w >> 2), gh = Math.max(32, b.h >> 2);
        s.fein.push({ b: x, art: 'fein', w: b.w, h: b.h, malen: b.malen, lauf: null, roh: null });
        s.grob.push({ b: x, art: 'grob', w: gw, h: gh, malen: b.grob || b.malen, lauf: null, roh: null });
      }
      const alle = Object.keys(saetze);
      if (alle.length > VORRAT) { const alt = alle.filter(function (k) { return k !== id; }).sort(function (a, b) { return saetze[a].zuletzt - saetze[b].zuletzt; })[0]; for (const n in saetze[alt].bilder) { frei(saetze[alt].bilder[n], 'fein'); frei(saetze[alt].bilder[n], 'grob'); } delete saetze[alt]; }
    }
    s.zuletzt = ++nr;
    return s;
  }
  function frei(b, art) { if (b[art] && b[art].tex && g) g.deleteTexture(b[art].tex); b[art] = null; }
  function uhr() { return performance.now(); }
  /* Rechnet bis zu ms Millisekunden an der Liste (fein oder grob); true = nichts mehr offen. */
  function arbeite(l, ms) {
    const bis = uhr() + ms;
    while (l.length) {
      const a = l[0];
      if (a.art === 'grob' && a.b.fein) { l.shift(); continue; }
      if (!a.lauf) { a.roh = new Uint8ClampedArray(a.w * a.h * 4); a.lauf = a.malen(a.roh, a.w, a.h); }
      do { if (a.lauf.next().done) { l.shift(); a.b[a.art] = laden(a); break; } } while (uhr() < bis);
      if (uhr() >= bis) return !l.length;
    }
    return true;
  }
  function laden(a) {
    const b = { w: a.w, h: a.h, d: a.roh, tex: null };
    if (geht) {
      b.tex = textur(g.REPEAT);
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, b.w, b.h, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(b.d.buffer)); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);   // so erwartet es die Leuchtschicht
      b.d = null;   // liegt jetzt im Bildspeicher; nach einem Kontextverlust wird neu gerechnet
    }
    return b;
  }
  /* Ruhiger Augenblick im Flug: kein Boss, wenig zu sehen – dann darf nebenbei gerechnet werden */
  function pause(S) { return !!S.over || (!S.boss && S.enemies.length < 5 && S.eb.length < 9); }

  /* ---------- WebGL ----------
     Eine Ebene ist ein Rechteck; q = lineare Abbildung des Ortes w (Spieleinheiten) in das Bild. art 0 = Bild oder Kachel,
     1 = Ring oder Strudel (q = Ort in der Ringebene, Außenrand bei 1), 2 = Kugel mit drehender Oberfläche und Sonne. */
  const VS = 'attribute vec2 p;uniform vec4 v[4];varying vec2 w,q;void main(){w=mix(v[0].xy,v[0].zw,p);vec3 e=vec3(w,1.);q=vec2(dot(v[1].xyz,e),dot(v[2].xyz,e));gl_Position=vec4(w*v[3].xy+v[3].zw,0.,1.);}';
  const FS = 'precision highp float;varying vec2 w,q;uniform sampler2D t;uniform vec4 u[12];\n' +
    '#define art u[0].x\n#define al u[0].y\n#define hof u[0].z\n#define sterne u[0].w\n#define p1 u[1]\n#define p2 u[2]\n#define ton u[3]\n#define em u[4]\n#define l1 u[5]\n#define l2 u[6]\n#define bu u[7]\n#define sonne u[8]\n#define f1 u[9].rgb\n#define f2 u[10].rgb\n#define deckel u[11].x\n#define tief u[10].w\n#define zeit u[11].y\n#define spitz u[11].z\n#define ruhe u[11].w\n' +
    'float hz(vec2 p){vec3 v=fract(vec3(p.xyx)*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}' +
    'float stern(vec2 p,float z,float s){vec2 i=floor(p/z),f=p-i*z;float h=hz(i+s);if(h<.45)return 0.;vec2 c=(.2+.6*vec2(hz(i+s+7.),hz(i+s+19.)))*z;float r=.45+.35*h*h;return (1.-smoothstep(r,r+.7,length(f-c)))*(.3+.7*h)*(.8+.2*sin(zeit*1.7+h*40.));}' +
    'float lum(vec3 c){c=c*(c*(c*.305306+.682171)+.0125229);return dot(c,vec3(.2126,.7152,.0722));}' +
    'void main(){vec4 c;float d=1.,sp=0.;' +
    'if(art<.5){vec2 uv=q+p1.xy*sin(w.yx*p1.z+p1.w);if(p2.x>.5&&(q.x<0.||q.y<0.||q.x>1.||q.y>1.))discard;c=texture2D(t,uv);}' +
    'else if(art<1.5){float r=length(q);if(r>1.||r<p1.x||q.y*p2.w<0.)discard;float o=p2.z>.5?log(r)*p2.x+p2.y:(r-p1.x)/(1.-p1.x)*p2.x+p2.y;c=texture2D(t,vec2(atan(q.y,q.x)*.1591549*p1.y+p1.z*log(r)+p1.w,o));d=smoothstep(p1.x,p1.x+hof,r)*(1.-smoothstep(1.-hof,1.,r));if(abs(p2.w)>1.5)d*=smoothstep(0.,.7,q.y*p2.w);}' +
    'else{float r=length(q);if(r>1.25)discard;vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));if(r>1.)n.xy/=r;float s=dot(n,sonne.xyz),h=smoothstep(-.12,1.,s);' +
    'if(r<1.){c=texture2D(t,vec2(atan(n.x,n.z)*.1591549*p1.x+p1.w,asin(clamp(n.y,-1.,1.))*.3183099*p1.y+.5));c.rgb*=h*h*.75+h*.4;float k=1.-n.z;c.rgb+=p2.rgb*k*k*(.25+k)*smoothstep(-.35,.6,s);c.a=1.;}' +
    'else{c=vec4(p2.rgb,exp(-(r-1.)*p2.w)*(1.-smoothstep(1.15,1.25,r))*smoothstep(-.4,.7,s)*.8);}' +
    'if(r<1.&&r>1.-hof){sp=smoothstep(1.-hof,1.,r)*smoothstep(-.05,.75,s);c.rgb=mix(c.rgb,p2.rgb*smoothstep(-.4,.7,s),smoothstep(1.-hof,1.,r)*.45)+p2.rgb*sp;}}' +
    'float m=dot(c.rgb,vec3(.3333)),z=al*d*(em.w>.5?1.:c.a);vec3 o=c.rgb*ton.rgb;' +
    'if(em.w>.5){o+=em.rgb*min(c.a,.55);}else if(em.w>0.){sp=em.w*2.*smoothstep(.975,1.,c.a);o+=em.rgb*sp;}' +
    'vec2 e=(w-l1.xy)/l1.z;o+=f1*m*exp(-dot(e,e));e=(w-l2.xy)/l2.z;o+=f2*(m+.14)*exp(-dot(e,e));' +
    'e=(w-bu.xy)/bu.z;o*=1.-bu.w*exp(-dot(e,e));' +
    'e=(w-vec2(200.,ton.w*.5))/vec2(170.,ton.w*.42);e.x=dot(e,e);float D=deckel*u[9].w*mix(sonne.w,1.,smoothstep(.36,.5,w.y/ton.w))*(1.-ruhe*exp(-e.x*e.x))*(1.+spitz*sp);o*=pow(D/(lum(o)+D*.62),.5);float q0=1.-min(1.,lum(o)/D);o*=1.-tief*q0*q0;' +
    'if(sterne>0.){float s=stern(w+vec2(0.,-zeit*7.),46.,3.)*.7+stern(w+vec2(0.,-zeit*15.),71.,31.);o+=vec3(.62,.74,1.)*s*sterne*max(0.,1.-m*2.2);}' +
    'o+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(max(o,0.)*z,z);}';
  const NAMEN = ['v', 't', 'u'], UV = new Float32Array(16), UU = new Float32Array(48);   // je Ebene genau zwei Übergaben: Lage und Werte (in Firefox kostet jeder Aufruf)
  function vier(o, x, y, z, w) { UU[o] = x; UU[o + 1] = y; UU[o + 2] = z; UU[o + 3] = w; }
  /* Die Welt zeichnet mit dem Kontext der Leuchtschicht in eine eigene Textur; die Schicht legt sie unter alles (L.kulisse). Ohne WebGL
     bekommt sie eine eigene kleine 2D-Leinwand (#welt) unter dem dann durchsichtigen #cv. */
  const L = gfx.leucht;
  let kontext, ziel = null;
  function bauen() {   // stellt fest, ob der Kontext noch derselbe ist, und richtet sich sonst neu ein; true = WebGL
    const kx = L.kontext();
    if (kx === kontext) return geht;
    kontext = kx; geht = !!kx; g = kx && kx.g; P = ziel = null; breit = 0; for (const k in saetze) delete saetze[k];
    if (cv) cv.style.display = 'none';
    if (!geht) {
      if (!cv) { cv = document.createElement('canvas'); cv.id = 'welt'; cv.style.display = 'none'; const feld = document.getElementById('cv'); feld.parentNode.insertBefore(cv, feld); x2 = cv.getContext('2d'); }
      return false;
    }
    const pr = g.createProgram();
    [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]].forEach(function (s) { const o = g.createShader(s[0]); g.shaderSource(o, s[1]); g.compileShader(o); g.attachShader(pr, o); });
    g.bindAttribLocation(pr, 0, 'p'); g.linkProgram(pr);
    qb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, qb); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW);
    P = { pr: pr, neu: true }; ziel = { t: textur(g.CLAMP_TO_EDGE), f: g.createFramebuffer() };
    return true;
  }
  function textur(rand) {
    const t = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t);
    [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, rand], [g.TEXTURE_WRAP_T, rand]].forEach(function (q) { g.texParameteri(g.TEXTURE_2D, q[0], q[1]); });
    return t;
  }
  /* Das Programm übersetzt der Browser im Hintergrund; abgefragt wird es erst, wenn er fertig ist – sonst stünde das Bild. */
  const FERTIG = 0x91B1;   // COMPLETION_STATUS_KHR
  function bereit(sofort) {
    if (!P || g.isContextLost()) return false;
    if (!P.neu) return true;
    if (!sofort && g.getExtension('KHR_parallel_shader_compile') && !g.getProgramParameter(P.pr, FERTIG)) return false;
    if (!g.getProgramParameter(P.pr, g.LINK_STATUS)) { const f = g.getProgramInfoLog(P.pr); if (window.console) console.warn('Welt: ' + f); P = null; return false; }
    NAMEN.forEach(function (n) { P[n] = g.getUniformLocation(P.pr, n); });
    P.neu = false;
    /* Ein unsichtbarer Probezug: manche Grafiktreiber übersetzen erst beim ersten Zeichnen – das soll im Menü geschehen */
    groesse(); g.bindFramebuffer(g.FRAMEBUFFER, ziel.f); g.viewport(0, 0, breit, hoch); g.bindTexture(g.TEXTURE_2D, null);
    g.useProgram(P.pr); g.bindBuffer(g.ARRAY_BUFFER, qb); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.bindFramebuffer(g.FRAMEBUFFER, null);
    return true;
  }

  /* ---------- Ebenen: die Szene einer Welt ruft diese Befehle ---------- */
  const zuege = [];
  let nz = 0, akt = null, Z = null;
  const LEER = [0, 0, 0, 0], EINS = [1, 1, 1], EIS = [0.7, 0.92, 1];
  /* o: alpha, ton [r, g, b] (Vorgabe 0,45 × Helligkeit der Szene), sterne, blitz (Anteil am Blitzlicht), echo (Anteil am Schein der
     Superwaffen), glut [r, g, b] (das Bild deckt ganz, sein Alphakanal leuchtet in dieser Farbe), fenster 0..0,5 (volle Deckung im Bild glänzt in der Farbe glanz:
     Linien unter 2 Einheiten), deckel (Anteil am Helligkeitsdeckel, für Ebenen, die sich zurückhalten sollen),
     ueber (Vielfaches des Deckels für einzelne Lichtquellen; läuft zur Bildmitte aus, wirkt also nur oben; dort trägt der Saum die Geschosse) */
  function zug(name, art, k, q, a, b, o) {
    const bild = akt.bilder[name];
    if (!bild || !(bild.fein || bild.grob)) return;
    if (bild.fein && !bild.da) bild.da = Z.uhr;
    const al = o.alpha === undefined ? 1 : o.alpha, neu = bild.fein ? Math.min(1, (Z.uhr - bild.da) / 900 + (Z.sofort || !bild.grob ? 1 : 0)) : 0;
    if (al < 0.004) return;
    if (neu < 1) lege(bild.grob, art, k, q, a, b, o, al); else if (bild.grob) frei(bild, 'grob');
    if (neu > 0) lege(bild.fein, art, k, q, a, b, o, al * neu);
  }
  function lege(bild, art, k, q, a, b, o, al) {
    const h = 1.1 * Z.hell * (o.hell === undefined ? 1 : o.hell), t = o.ton || EINS;
    zuege[nz++] = { bild: bild, art: art, k: k, q: q, a: a, b: b, al: al, hof: o.hof || 0.02, ton: [t[0] * h, t[1] * h, t[2] * h], sterne: o.sterne || 0, blitz: o.blitz || 0, echo: o.echo || 0, glut: o.glut || null, fenster: o.fenster || 0, glanz: o.glanz || EIS, deckel: o.deckel || 1, ueber: o.ueber || 1, gh: Z.hell, sonne: o.sonne || LEER, buehne: o.buehne === undefined ? 1 : o.buehne };
  }
  function mod(v, m) { return ((v % m) + m) % m; }
  function drehen(b, h, dx, dy, w) { const c = Math.cos(w), s = Math.sin(w); return [c / b, s / b, -mod((c * dx + s * dy) / b, 1), -s / h, c / h, -mod((-s * dx + c * dy) / h, 1)]; }
  const GANZ = [-1e4, -1e4, 1e4, 1e4]; let feld = GANZ;
  const B = {
    /* Ausschnitt [x0, y0, x1, y1] für alle folgenden Ebenen (Horizont, Dämmerungsgrenze); ohne Angabe wieder das ganze Bild */
    feld: function (x0, y0, x1, y1) { feld = x0 === undefined ? GANZ : [x0, y0, x1, y1]; },
    /* bildfüllende Kachel der Größe b × h, verschoben um dx, dy, um o.dreh gedreht; o.schwung [Weite x, Weite y, Dichte, Lauf]: weiches Wehen */
    kachel: function (name, b, h, dx, dy, o) { const p = kasten(-RAND, -RAND, W + RAND, V.H + RAND); if (p) zug(name, 0, p, drehen(b, h, dx, dy, o.dreh || 0), o.schwung || LEER, LEER, o); },
    /* einzelnes Bild um (x, y), gedreht um w */
    bild: function (name, x, y, b, h, w, o) {
      const c = Math.cos(w), s = Math.sin(w), ex = (Math.abs(c) * b + Math.abs(s) * h) / 2, ey = (Math.abs(s) * b + Math.abs(c) * h) / 2;
      const p = kasten(x - ex, y - ey, x + ex, y + ey);
      if (p) zug(name, 0, p, [c / b, s / b, 0.5 - (c * x + s * y) / b, -s / h, c / h, 0.5 - (-s * x + c * y) / h], o.schwung || LEER, [1, 0, 0, 0], o);
    },
    /* Ring um (x, y): Halbmesser rx, gestaucht auf ry, geneigt um w. innen = Innenrand (Anteil), mal = Wiederholungen rundum,
       lauf = Drehung (in Bildbreiten), zug = Windung (Strudel), tiefe = Wiederholungen nach außen, weit = Verschiebung nach außen,
       log = Abstand logarithmisch, seite = 1 nur vordere, -1 nur hintere Hälfte (±2: mit weichem Übergang) */
    ring: function (name, x, y, rx, ry, w, o) {
      const c = Math.cos(w), s = Math.sin(w), ex = Math.sqrt(c * c * rx * rx + s * s * ry * ry), ey = Math.sqrt(s * s * rx * rx + c * c * ry * ry), p = kasten(x - ex, y - ey, x + ex, y + ey);
      if (p) zug(name, 1, p, [c / rx, s / rx, -(c * x + s * y) / rx, -s / ry, c / ry, -(-s * x + c * y) / ry], [o.innen || 0.01, o.mal || 1, o.zug || 0, mod(o.lauf || 0, 1)], [o.tiefe || 1, mod(o.weit || 0, 1), o.log ? 1 : 0, o.seite || 0], o);
    },
    /* Kugel mit Halbmesser r, Achse um w geneigt; dreh = Drehung, luft [r, g, b] = Farbe des Lufthauchs, sonne = Richtung im Bild
       (zum Licht, z nach vorn), mal = Wiederholungen der Oberfläche rundum */
    kugel: function (name, x, y, r, w, o) {
      const c = Math.cos(w), s = Math.sin(w), p = kasten(x - r * 1.25, y - r * 1.25, x + r * 1.25, y + r * 1.25), n = o.sonne, l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]);
      if (p) zug(name, 2, p, [c / r, s / r, -(c * x + s * y) / r, -s / r, c / r, -(-s * x + c * y) / r], [o.mal || 1, 1, 0, mod(o.dreh || 0, 1)], [o.luft[0], o.luft[1], o.luft[2], o.dunst || 16], { alpha: o.alpha, ton: o.ton, hell: o.hell, echo: o.echo, ueber: o.ueber, hof: 3 / r, buehne: o.buehne, sonne: [(c * n[0] + s * n[1]) / l, (-s * n[0] + c * n[1]) / l, n[2] / l, 0] });
    }
  };
  function kasten(x0, y0, x1, y1) {
    x0 = Math.max(-RAND, x0, feld[0]); y0 = Math.max(-RAND, y0, feld[1]); x1 = Math.min(W + RAND, x1, feld[2]); y1 = Math.min(V.H + RAND, y1, feld[3]);
    return x1 > x0 && y1 > y0 ? [x0, y0, x1, y1] : null;
  }

  /* ---------- Verlauf: liest den Flugzustand ---------- */
  const ruhig = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let flug = null;   // Zustand der Welt zum laufenden Flug
  const wid = function (L) { return L.kulisse || L.id; };   // kulisse: Level außerhalb der Kampagne vor dem Bild einer vorhandenen Welt
  function neuerFlug(S) {
    const w = SP.WELTEN[wid(S.L)];
    let ende = 0; (S.L.waves || []).forEach(function (q) { ende = Math.max(ende, q[0]); });
    return { S: S, w: w, t: 0, T: S.t, ende: Math.max(20, ende + 8), px: 0, py: 0, boss: 0, bossAn: false, sieg: 0, phase: 1, puls: 0, gang: 0, ex: 200, ey: 300, ek: 0, ef: [1, 1, 1], weg: 0,
      blitzT: 3, blitzN: 1, blitz: 0, bx: 200, by: 300, bn: 0 };
  }
  const zahlen = {};
  function rgb(c) { return zahlen[c] || (zahlen[c] = /^#[0-9a-f]{6}$/i.test(c) ? [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16) / 255; }) : [1, 1, 1]); }
  function schein(f, x, y, k, col) { if (k > f.ek) { f.ex = x; f.ey = y; f.ek = k; f.ef = rgb(col); } }
  function verlauf(S) {
    if (!flug || flug.S !== S) flug = neuerFlug(S);
    const f = flug, dt = Math.max(0, Math.min(0.1, S.t - f.T)), p = S.p; f.T = S.t; f.t += dt * (S.weltTempo || 1) * (ruhig && ruhig.matches ? 0.35 : 1);
    /* Reiseweg: S.L.welt nennt den Abschnitt der Etappe (js/model/run.js); ohne Etappen führt der eine Flug über den ganzen Weg */
    const an = f.w.weg, mehr = +S.stages > 1, e = an[Math.min(an.length - 1, Math.max(0, +(S.L.welt === undefined ? S.stage : S.L.welt) || 0))], von = mehr ? e[0] : 0, bis = mehr ? e[1] : 1;
    const ziel = f.bossAn ? 1 : von + (bis - von) * Math.min(1, S.t / f.ende);
    f.weg += (ziel - f.weg) * Math.min(1, dt * 0.8 + (f.t < 0.2 ? 1 : 0));
    f.px += ((p.x - 200) / 200 - f.px) * Math.min(1, dt * 3); f.py += ((p.y / V.H - 0.8) - f.py) * Math.min(1, dt * 3);
    if (S.boss && !f.bossAn) f.bossAn = true;
    if (f.bossAn) f.boss = Math.min(1, f.boss + dt / 2.5);
    if (S.over === 'win') f.sieg = Math.min(1, f.sieg + dt / 1.5);
    if (S.boss && S.boss.phase && S.boss.phase !== f.phase) { f.phase = S.boss.phase; f.puls = 1; }
    f.puls = Math.max(0, f.puls - dt); f.ek = Math.max(0, f.ek - dt / 1.1 * Math.max(0.35, f.ek));
    let gang = 0, gr = null; if (S.ter) for (const b of S.ter) { if (b.kind === 'gang') gang = 1; else if (b.kind === 'grenze') gr = b.x; }   // echte Wände im Bild: Kulissenwände treten zurück
    f.gang += Math.max(-dt, Math.min(dt, gang - f.gang));
    if (f.w.grenze) { const q = gr === null ? f.w.grenze[f.bossAn ? 2 : Math.max(0, an.indexOf(e))] : gr; f.grenze = f.grenze === undefined ? q : f.grenze + (q - f.grenze) * Math.min(1, dt * 6); }   // folgt der echten Dämmerungsgrenze
    /* Schein der Superwaffen: Mündung und Nachexplosionen */
    for (const w of S.weapons) if (w.tier && w.charge && (w.flashT > 0 || w.burstT > 0)) schein(f, p.x + (w.mx || 0), p.y - (w.burstT > 0 ? 210 : 60), 0.55 + 0.15 * w.tier, w.color);
    for (const q of S.blasts) if (q.t - S.t < 0.03) schein(f, q.x, q.y, 1, q.color);
    /* Blitze (nur Welten, die sie zeigen): eigener Zufall, sanfter Anstieg, ein Nachleuchten */
    f.blitzT -= dt;
    if (f.blitzT <= 0) { f.bn++; const z = M.zufall(f.bn * 977 + 13); f.blitzT = 4.5 + 4.5 * z() - 2 * f.weg; f.bx = 60 + 280 * z(); f.by = V.H * (0.15 + 0.5 * z()); f.blitzN = 0; }
    f.blitzN += dt;
    const u = f.blitzN; f.blitz = u < 0.09 ? u / 0.09 : u < 0.2 ? 1 - 0.55 * (u - 0.09) / 0.11 : u < 0.28 ? 0.45 + 0.5 * (u - 0.2) / 0.08 : 0.95 * Math.exp(-(u - 0.28) * 2.6);
    f.blitz *= Math.min(ruhig && ruhig.matches ? 0.3 : 1, SP.fx.blitzK());
    const b = f.boss, dunkel = b <= 0 || b >= 1 ? 0 : b < 0.4 ? glatt(b / 0.4) : 1 - glatt((b - 0.4) / 0.6);
    return { t: f.t, weg: f.weg, boss: glatt((b - 0.3) / 0.7), bossRoh: b, hell: (1 - 0.6 * dunkel) * (1 + 0.15 * f.sieg), sieg: f.sieg, puls: f.puls, gang: f.gang, grenze: f.grenze, phase: f.phase, px: f.px, py: f.py, H: V.H, W: W, blitz: f.blitz, blitzNr: f.bn, bx: f.bx, by: f.by,
      sparsam: gfx.quality.level() === 0, uhr: uhr(), sofort: !!Welt.sofort, w: f.w, f: f };
  }
  function glatt(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  /* ---------- Zeichnen ---------- */
  const DICHTE = [1, 1.25, 1.6, 1.6];   // Bildpunkte je Einheit und Güte: mehr sieht man der weichen Kulisse nicht an
  function groesse() {
    const s = geht ? Math.min(V.scale, DICHTE[gfx.quality.level()]) : 0.26, w = Math.max(16, Math.round(W * s)), h = Math.max(16, Math.round(V.H * s));
    if (w === breit && h === hoch) return;
    breit = w; hoch = h; puffer = null; gezeigt = null;
    if (!geht) { cv.width = w; cv.height = h; return; }
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, ziel.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    g.bindFramebuffer(g.FRAMEBUFFER, ziel.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, ziel.t, 0);
  }
  function lichter(z, o) {   // Blitz und Schein für eine Ebene
    const f = z.f, w = z.w, bl = w.blitz ? rgb(w.blitz) : EINS, k = o.blitz * z.blitz, e = o.echo * f.ek;
    return [[f.bx, f.by, 230, 0], [bl[0] * k, bl[1] * k, bl[2] * k], [f.ex, f.ey, 210, 0], [f.ef[0] * e, f.ef[1] * e, f.ef[2] * e]];
  }
  function malGL(z) {
    g.bindFramebuffer(g.FRAMEBUFFER, ziel.f); g.viewport(0, 0, breit, hoch);
    const f0 = rgb(z.w.farben[0]); g.clearColor(f0[0] * 0.6, f0[1] * 0.6, f0[2] * 0.6, 1); g.clear(g.COLOR_BUFFER_BIT); g.clearColor(0, 0, 0, 0);
    g.useProgram(P.pr); g.bindBuffer(g.ARRAY_BUFFER, qb); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.activeTexture(g.TEXTURE0); g.uniform1i(P.t, 0);
    UV.set([2 / W, -2 / V.H, 2 * (V.sx || 0) * 0.5 / W - 1, 1 - 2 * (V.sy || 0) * 0.5 / V.H], 12); vier(44, SP.WELT_DECKEL * PUFFER, z.t % 3000, ohneSterne ? 0 : SPITZE, z.w.ruhe || SP.WELT_RUHE);
    const bu = z.w.buehne;
    for (let i = 0; i < nz; i++) {
      const o = zuege[i], l = lichter(z, o), e = o.glut;
      g.bindTexture(g.TEXTURE_2D, o.bild.tex);
      UV.set(o.k); for (let j = 0; j < 3; j++) { UV[4 + j] = o.q[j]; UV[8 + j] = o.q[3 + j]; }
      vier(0, o.art, o.al, o.hof, ohneSterne ? 0 : o.sterne); UU.set(o.a, 4); UU.set(o.b, 8); vier(12, o.ton[0], o.ton[1], o.ton[2], V.H);
      if (e) vier(16, e[0] * o.gh, e[1] * o.gh, e[2] * o.gh, 1); else vier(16, o.glanz[0], o.glanz[1], o.glanz[2], o.fenster);
      UU.set(l[0], 20); UU.set(l[2], 24); vier(28, bu[0], bu[1], bu[2], 0.75 * z.boss * o.buehne); UU.set(o.sonne, 32); UU.set(l[1], 36); UU.set(l[3], 40); UU[39] = o.deckel; UU[35] = ohneSterne && !voll ? 1 : Math.min(kappe, o.ueber); UU[43] = z.w.tiefe || 0;
      g.uniform4fv(P.v, UV); g.uniform4fv(P.u, UU);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    }
    g.disable(g.BLEND); g.bindFramebuffer(g.FRAMEBUFFER, null);
  }
  let ohneSterne = false, voll = false, kappe = 99;

  /* Ersatzweg: dieselbe Rechnung wie oben im Schattierer, ein grobes Bild, je Aufruf nur einige Zeilen */
  let puffer = null, zeile = 0, stand = null;
  const C = [0, 0, 0, 0];
  function tex(b, u, v) {
    let x = u * b.w - 0.5, y = v * b.h - 0.5; const i = Math.floor(x), j = Math.floor(y), a = b.w - 1, e = b.h - 1, d = b.d; x -= i; y -= j;
    const p = ((j & e) * b.w + (i & a)) * 4, q = ((j & e) * b.w + (i + 1 & a)) * 4, r = ((j + 1 & e) * b.w + (i & a)) * 4, s = ((j + 1 & e) * b.w + (i + 1 & a)) * 4;
    for (let k = 0; k < 4; k++) C[k] = ((d[p + k] * (1 - x) + d[q + k] * x) * (1 - y) + (d[r + k] * (1 - x) + d[s + k] * x) * y) / 255;
  }
  function stufe(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function lin(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function lum(r, g1, b) { return 0.2126 * lin(r) + 0.7152 * lin(g1) + 0.0722 * lin(b); }
  function punkt(z, zg, x, y, aus) {
    const f0 = rgb(z.w.farben[0]), bu = z.w.buehne; aus[0] = f0[0] * 0.6; aus[1] = f0[1] * 0.6; aus[2] = f0[2] * 0.6;
    for (let i = 0; i < zg.length; i++) {
      const o = zg[i], k = o.k, a = o.a, b = o.b; if (x < k[0] || y < k[1] || x > k[2] || y > k[3]) continue;
      const u = o.q[0] * x + o.q[1] * y + o.q[2], v = o.q[3] * x + o.q[4] * y + o.q[5]; let d = 1;
      if (o.art === 0) { if (b[0] > 0.5 && (u < 0 || v < 0 || u > 1 || v > 1)) continue; tex(o.bild, u + a[0] * Math.sin(y * a[2] + a[3]), v + a[1] * Math.sin(x * a[2] + a[3])); }
      else {
        const r = Math.sqrt(u * u + v * v);
        if (o.art === 1) {
          if (r > 1 || r < a[0] || v * b[3] < 0) continue;
          tex(o.bild, Math.atan2(v, u) / TAU * a[1] + a[2] * Math.log(r) + a[3], b[2] > 0.5 ? Math.log(r) * b[0] + b[1] : (r - a[0]) / (1 - a[0]) * b[0] + b[1]);
          d = stufe(a[0], a[0] + o.hof, r) * (1 - stufe(1 - o.hof, 1, r)) * (Math.abs(b[3]) > 1.5 ? stufe(0, 0.7, v * b[3]) : 1);
        } else {
          if (r > 1.25) continue;
          const n = r > 1 ? 1 / r : 1, nx = u * n, ny = v * n, nz1 = Math.sqrt(Math.max(0, 1 - r * r)), s = nx * o.sonne[0] + ny * o.sonne[1] + nz1 * o.sonne[2], h = stufe(-0.12, 1, s);
          if (r < 1) { tex(o.bild, Math.atan2(nx, nz1) / TAU * a[0] + a[3], Math.asin(ny) / Math.PI * a[1] + 0.5); const q = 1 - nz1, e = q * q * (0.25 + q) * stufe(-0.35, 0.6, s), m = h * h * 0.75 + h * 0.4; for (let j = 0; j < 3; j++) C[j] = C[j] * m + b[j] * e; C[3] = 1; }
          else { C[0] = b[0]; C[1] = b[1]; C[2] = b[2]; C[3] = Math.exp(-(r - 1) * b[3]) * (1 - stufe(1.15, 1.25, r)) * stufe(-0.4, 0.7, s) * 0.8; }
        }
      }
      const m = (C[0] + C[1] + C[2]) / 3, e = o.glut, A = o.al * d * (e ? 1 : C[3]), l = o.licht; let R = C[0] * o.ton[0], G = C[1] * o.ton[1], Bl = C[2] * o.ton[2];
      if (e) { const q = Math.min(0.55, C[3]) * o.gh; R += e[0] * q; G += e[1] * q; Bl += e[2] * q; }
      for (let j = 0; j < 4; j += 2) { const f = l[j + 1]; if (f[0] + f[1] + f[2] > 0.004) { const dx = (x - l[j][0]) / l[j][2], dy = (y - l[j][1]) / l[j][2], q = (m + (j ? 0.14 : 0)) * Math.exp(-dx * dx - dy * dy); R += f[0] * q; G += f[1] * q; Bl += f[2] * q; } }
      const bx = (x - bu[0]) / bu[2], by = (y - bu[1]) / bu[2], q = 1 - 0.75 * z.boss * o.buehne * Math.exp(-bx * bx - by * by); R *= q; G *= q; Bl *= q;
      const cx = (x - 200) / 170, cy = (y - V.H * 0.5) / (V.H * 0.42), ce = cx * cx + cy * cy, D = SP.WELT_DECKEL * PUFFER * o.deckel * (ohneSterne && !voll ? 1 : o.ueber + (1 - o.ueber) * stufe(0.36, 0.5, y / V.H)) * (1 - (z.w.ruhe || SP.WELT_RUHE) * Math.exp(-ce * ce)), w = Math.pow(D / (lum(R, G, Bl) + D * 0.62), 0.5), q0 = 1 - Math.min(1, lum(R, G, Bl) * w * w / D), w2 = w * (1 - (z.w.tiefe || 0) * q0 * q0); R *= w2; G *= w2; Bl *= w2;
      aus[0] += (R - aus[0]) * A; aus[1] += (G - aus[1]) * A; aus[2] += (Bl - aus[2]) * A;
    }
  }
  /* Sterne des Ersatzwegs, kleiner als ein Bildpunkt und deshalb matt */
  function sterneJS(z) {
    const r = M.zufall(7), c = rgb(z.w.farben[2]); x2.fillStyle = 'rgba(' + c.map(function (v) { return Math.round(127 + 128 * v); }).join() + ',0.55)';
    for (let i = 0; i < 60; i++) { const x = r() * breit, y = (r() * hoch + z.t * (1 + 2 * r())) % hoch, q = 0.45 + 0.4 * r(); x2.fillRect(x, y, q, q); }
  }
  /* Erstes Bild des Ersatzwegs, bis die Kulisse fertig gerechnet ist: Grundfarbe, Verlauf und Sterne */
  function skizze(z) {
    const f = z.w.farben, v = x2.createLinearGradient(0, 0, breit * 0.4, hoch); x2.globalAlpha = 1; x2.fillStyle = f[0]; x2.fillRect(0, 0, breit, hoch);
    v.addColorStop(0, f[1]); v.addColorStop(0.55, f[0]); v.addColorStop(1, f[1]); x2.globalAlpha = 0.35; x2.fillStyle = v; x2.fillRect(0, 0, breit, hoch); x2.globalAlpha = 1; sterneJS(z);
  }
  const AUS = [0, 0, 0];
  function malJS(z, ms) {
    const bis = uhr() + ms;
    if (!puffer) { puffer = x2.createImageData(breit, hoch); zeile = 0; stand = null; skizze(z); }
    if (z.sofort) zeile = 0;
    if (!zeile || !stand) { stand = { z: z, zg: zuege.slice(0, nz) }; stand.zg.forEach(function (o) { o.licht = lichter(z, o); }); }
    const d = puffer.data;
    do {
      for (let i = 0, o = zeile * breit * 4; i < breit; i++, o += 4) { punkt(stand.z, stand.zg, (i + 0.5) / breit * W, (zeile + 0.5) / hoch * V.H, AUS); const r = ((i * 7 + zeile * 13) % 16) / 16 - 0.5; d[o] = AUS[0] * 255 + r; d[o + 1] = AUS[1] * 255 + r; d[o + 2] = AUS[2] * 255 + r; d[o + 3] = 255; }
      if (++zeile >= hoch) { zeile = 0; x2.putImageData(puffer, 0, 0); if (!ohneSterne) sterneJS(stand.z); break; }
    } while (uhr() < bis);
  }

  /* ---------- Schnittstelle ---------- */
  const Welt = gfx.welt = { sofort: false };
  function da(id) { return SP.has(SP.WELTEN, id) && !!M[id]; }
  Welt.webgl = function (v) { if (v !== undefined) L.webgl(v); return bauen(); };
  Welt.bild = function (S) {
    if (!da(wid(S.L))) { if (cv) cv.style.display = 'none'; return false; }
    bauen();
    const s = satz(wid(S.L)), z = verlauf(S), spar = z.sparsam;
    if (geht) { const frisch = P && P.neu; if (!bereit(z.sofort) || (frisch && !z.sofort)) return false; }   // bis dahin einfache Kulisse; Übersetzen und Rechnen nie im selben Bild
    else cv.style.display = '';
    /* Die Kulisse zieht langsam: 30 Bilder je Sekunde genügen (Sparsam 20). In einem der Bilder dazwischen wird gerechnet, was noch fehlt. */
    takt += z.uhr - vorhin; vorhin = z.uhr;
    const neu = gezeigt !== s;
    if (s.fein.length && z.sofort) arbeite(s.fein, 1e6);
    if (!z.sofort && takt < (spar ? 45 : 28) && !neu && geht) { if (dran) { dran = false; rechne(s, S, 3); } L.kulisse = ziel.t; return true; }
    if (neu || !geht) rechne(s, S, neu ? 14 : 2.5);
    groesse(); if (neu) puffer = null;
    takt = 0; gezeigt = s; dran = true; Z = z; akt = s; nz = 0;
    M[wid(S.L)].szene(z, B);
    if (geht) { malGL(z); L.kulisse = ziel.t; } else malJS(z, z.sofort ? 1e5 : 2);
    return true;
  };
  function rechne(s, S, ms) { if (arbeite(s.grob, ms) && pause(S)) arbeite(s.fein, Math.min(ms, 3)); }
  Welt.vor = function (id) {   // true = fertig
    if (!da(id)) return true;
    bauen();
    if (geht && !bereit()) return false;
    return arbeite(satz(id).fein, 6);
  };
  /* Eine große Explosion bei (x, y) hellt Wolken und Dunst dort kurz auf; k = Stärke, col = '#rrggbb' */
  Welt.schein = function (x, y, k, col) { if (flug && flug.S === SP.game.S) schein(flug, x, y, k, col); };
  Welt.lauf = function (S) { return verlauf(S); };   // nur die Zeit weiterführen (Prüfhilfe)
  Welt.fertig = function (id) { bauen(); if (geht) bereit(true); if (da(id)) arbeite(satz(id).fein, 1e6); };
  Welt.speicher = function () { let n = breit * hoch * 4; for (const k in saetze) for (const b in saetze[k].bilder) { const q = saetze[k].bilder[b]; if (q.fein) n += q.fein.w * q.fein.h * 4; if (q.grob) n += q.grob.w * q.grob.h * 4; } return n; };
  /* mit = auch die Lichtquellen über dem Deckel (ueber); unten = hellster Punkt der unteren Hälfte, ueber = Anteil des Bilds über dem Deckel */
  Welt.messen = function (S, mit) {
    voll = !!mit; const l = []; ohneSterne = true; Welt.sofort = true; Welt.bild(S);
    let d; if (geht) { d = new Uint8Array(breit * hoch * 4); g.bindFramebuffer(g.FRAMEBUFFER, ziel.f); g.readPixels(0, 0, breit, hoch, g.RGBA, g.UNSIGNED_BYTE, d); g.bindFramebuffer(g.FRAMEBUFFER, null); } else d = x2.getImageData(0, 0, breit, hoch).data;
    ohneSterne = false; Welt.sofort = false; voll = false;
    let mitte = 0, unten = 0, ueber = 0;   // hellster Punkt der Spielfeldmitte (halbe Breite, halbe Höhe, elliptisch)
    for (let i = 0; i < d.length; i += 4) { const v = lum(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255), x = (i / 4 % breit / breit - 0.5) * 4, y = ((i / 4 / breit | 0) / hoch - 0.5) * 4; l.push(v); if (x * x + y * y < 1) mitte = Math.max(mitte, v); if (geht ? y < 0 : y > 0) unten = Math.max(unten, v); if (v > SP.WELT_DECKEL) ueber++; }
    l.sort(function (a, b) { return a - b; });
    const q = function (p) { return l[Math.min(l.length - 1, l.length * p | 0)]; };
    return { median: q(0.5), p99: q(0.99), max: q(1), mitte: mitte, unten: unten, ueber: ueber / l.length };
  };
  /* Ein Standbild der fertig vorgerechneten Welt als eigene Leinwand (für Menüs), weg = Stand der Reise 0..1; null ohne WebGL */
  Welt.standbild = function (id, weg) {
    if (!da(id) || !bauen() || !bereit() || satz(id).fein.length) return null;
    const alt = [flug, vorhin, takt, dran, gezeigt, Z, akt], w = SP.WELTEN[id], S = { L: { id: id, waves: [] }, t: 14, stages: 0, enemies: [], eb: [], weapons: [], blasts: [], p: { x: 200, y: V.H * 0.8 } };
    flug = neuerFlug(S); flug.t = 14; flug.weg = weg; if (w.grenze) flug.grenze = w.grenze[2];
    const z = verlauf(S); z.weg = weg; groesse(); Z = z; akt = satz(id); nz = 0; Welt.sofort = z.sofort = true; M[id].szene(z, B); kappe = 3; malGL(z); kappe = 99; Welt.sofort = false;   // Lichtquellen gedämpft: darüber steht Text
    const d = new Uint8Array(breit * hoch * 4), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = breit; c.height = hoch; const p = x.createImageData(breit, hoch), n = breit * 4;
    g.bindFramebuffer(g.FRAMEBUFFER, ziel.f); g.readPixels(0, 0, breit, hoch, g.RGBA, g.UNSIGNED_BYTE, d); g.bindFramebuffer(g.FRAMEBUFFER, null);
    for (let y = 0; y < hoch; y++) p.data.set(d.subarray((hoch - 1 - y) * n, (hoch - y) * n), y * n);
    x.putImageData(p, 0, 0); flug = alt[0]; vorhin = alt[1]; takt = alt[2]; dran = alt[3]; gezeigt = alt[4]; Z = alt[5]; akt = alt[6];
    return c;
  };
  Welt.leuchtdichte = function (col) { const c = rgb(col); return lum(c[0], c[1], c[2]); };
  Welt.maler = M;
  Welt.stand = function () { return Z; };   // Zustand des letzten Bildes (Prüfhilfe)

  /* Im Menü die Welt der nächsten offenen Mission vorrechnen: kurze Häppchen, solange nicht geflogen wird. Alle anderen Missionen beginnen
     mit dem groben Sofortbild. */
  function naechste() { return wid(SP.save ? SP.LEVELS[SP.save === SP.root ? SP.naechste() : Math.min(SP.LEVELS.length, SP.root.unlocked) - 1] : SP.LEVELS[0]); }
  let wecker = 0, standT = 0, seit = 0;   // steht die Flugzeit seit einer halben Sekunde, ist Pause
  function haeppchen() {
    const S = SP.game && SP.game.S;
    if (S && S.t !== standT) { standT = S.t; seit = uhr(); }
    if (!SP.game || document.hidden || (S && uhr() - seit < 500)) { wecker = setTimeout(haeppchen, 600); return; }
    const id = S ? wid(S.L) : naechste(), fertig = Welt.vor(id); if (fertig && Welt.ruhe) Welt.ruhe(id);
    wecker = setTimeout(haeppchen, fertig ? 1000 : 24);   // in der Pause die laufende
  }
  window.addEventListener('load', function () { wecker = setTimeout(haeppchen, 250); });
})();
