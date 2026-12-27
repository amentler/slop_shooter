/* Todesarten der Gegner (VFX.md 2.7): Wie ein Gegner aus dem Bild verschwindet, hängt von seinem Typ ab. Rein optisch –
   der Gegner ist beim Aufruf schon tot; hier läuft nur sein Abbild („Hülle") nach, ohne Trefferfläche.
     verpuffen          weiche, helle Wolke in Gegnerfarbe, kein Feuer, kein Blitz
     dematerialisieren  der Körper zerfällt von oben nach unten in ein Raster, die Lichtfelder steigen auf und erlöschen
     zersplittern       der Körper springt in glasige Flächen, die auseinanderfliegen; kein Feuer
     implodieren        der Körper stürzt in einen dunklen Punkt, danach ein dünner Ring
     ausbrennen         der Körper verkohlt, trudelt brennend weiter und zieht Rauch nach
     knall              eine Detonation mit Zackenblitz (Sprengladungen, Geschütze)
     broeckeln          Fels bricht in gefüllte Brocken
     mehrfach           Kette kleiner Explosionen über den Rumpf, dann der große Knall und Trümmerflächen; je größer, desto
                        länger. fin = Todesart, in die der Knall übergeht (Bosse).
   Zufall nur aus FX.rand. Gezeichnet wird unter lebenden Gegnern, Spieler und Geschossen (FX.drawBodies in render.js).
   Leistung: Hüllen kommen als Bildfolge (book) bzw. Splitterbildchen (atlas) aus vorgerenderten Leinwänden; Pfade je Bild gibt
   es nur beim Boss. Jede Art hat eine volle und eine knappe Fassung; entschieden wird NUR in full().
   Die Zuordnung steht hier und nicht in SP.ENEMIES, weil sie kein Spielwert ist (Fingerabdruck).
   Größe: b.r und b.s (Körper) tragen den Faktor des Gegners (SP.SIZE.foe, boss), b.R ist der Radius davor und bestimmt Stufe,
   Zahl und Dauer. Wolken, Blitze und Wurfweiten kleiner Gegner sind zusätzlich um SP.SIZE.fx.klein enger (tight).
   Öffentlich: FX.deaths = { KINDS, MAP, kindOf(typ, r), count(), check(ok) }; FX.kill und FX.bossBoom werden ersetzt. */
(function () {
  'use strict';
  const SP = window.SP, FX = SP.fx, gfx = SP.gfx, poly = gfx.poly, SHAPES = gfx.SHAPES, TAU = Math.PI * 2, K0 = SP.SIZE;
  const fr = FX.fr, GOLD = '#ffd84d';

  const MAP = {
    drone: 'verpuffen', jaeger: 'ausbrennen', schuetze: 'dematerialisieren', kamikaze: 'knall', panzer: 'mehrfach',
    querlaeufer: 'ausbrennen', minenleger: 'mehrfach', mine: 'knall', bollwerk: 'implodieren', spalter: 'zersplittern',
    scherbe: 'zersplittern', brutschiff: 'mehrfach', stachel: 'zersplittern', meteor: 'broeckeln', geschuetz: 'knall', randgeschuetz: 'knall',
    koppler: 'implodieren', elster: 'dematerialisieren', hueter: 'dematerialisieren', knoten: 'zersplittern',
    /* geplant (GEGNER.md) */
    klette: 'verpuffen', spuerer: 'knall',
    sichel: { art: 'mehrfach', fin: 'zersplittern' }, rottenfuehrer: { art: 'mehrfach', fin: 'ausbrennen' }, koecher: 'mehrfach',
    brennglas: { art: 'mehrfach', fin: 'zersplittern' }, strudel: { art: 'mehrfach', fin: 'implodieren' },
    /* Bosse: Kette, großer Knall und ein eigener Ausklang; weg = Reihenfolge der Kette über den Rumpf */
    goliath: { art: 'mehrfach', weg: 'seiten' }, hydra: { art: 'mehrfach', fin: 'ausbrennen' },
    leviathan: { art: 'mehrfach', fin: 'dematerialisieren', weg: 'laengs' }, arachne: { art: 'mehrfach', fin: 'zersplittern', weg: 'innen' },
    hetzer: 'ausbrennen', zahnling: 'mehrfach', welpe: 'ausbrennen', sanduhr: 'zersplittern',
    fenris: { art: 'mehrfach', fin: 'ausbrennen', weg: 'laengs' }, kronos: { art: 'mehrfach', fin: 'implodieren', weg: 'innen' },
    spiegler: 'zersplittern', ebenbild: 'zersplittern', glutling: 'ausbrennen',
    narziss: { art: 'mehrfach', fin: 'zersplittern', weg: 'innen' }, janus: { art: 'mehrfach', fin: 'dematerialisieren', weg: 'seiten' },
    matriarchin: { art: 'mehrfach', fin: 'verpuffen', weg: 'innen' }, erebos: { art: 'mehrfach', fin: 'implodieren', weg: 'innen' }
  };
  const has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  function entry(type, r) {   // unbekannter Typ: nach Größe
    const m = has(MAP, type) ? MAP[type] : r <= 11 ? 'verpuffen' : r < 20 ? 'knall' : 'mehrfach';
    return typeof m === 'string' ? { art: m } : m;
  }
  /* Elitegegner: erst eine Kette von Explosionen, dann der Ausklang ihres Typs; dazu goldene Ringe (finale). */
  function eliteEntry(m) { return m.art === 'mehrfach' ? m : { art: 'mehrfach', fin: m.art === 'knall' ? undefined : m.art }; }
  /* Umrisse der Typen, die in SHAPES keinen haben: regelmäßiger Stern aus n Punkten mit den Radien rs im Wechsel */
  function star(n, rs, rot) { const p = []; for (let i = 0; i < n; i++) { const a = (rot || 0) + i / n * TAU, d = rs[i % rs.length]; p.push(Math.cos(a) * d, Math.sin(a) * d); } return p; }
  const OUTLINE = {
    schuetze: star(9, [19, 17, 11]), mine: star(16, [12.5, 7]), geschuetz: star(8, [14], TAU / 16), randgeschuetz: star(6, [14]), hueter: star(18, [18, 16.5, 16.5]),
    koppler: star(16, [16, 15.5, 7.5, 15.5]), knoten: star(12, [10.5, 6]), matriarchin: star(12, [82, 42]), erebos: star(16, [25])
  };

  const LEUCHT = SP.gfx.leucht;
  const CAP = [14, 28, 48];      // gleichzeitige Hüllen je Qualitätsstufe; darüber nur ein kurzer Ring
  /* Einzige Stelle, die über volle (true) oder knappe Fassung entscheidet – nach dem gemeinsamen Budget (FX.budget in fx.js).
     Kleine Gegner wechseln zuerst, große erst, wenn schon mehrere große in voller Fassung laufen (bei Andrang: eine), der
     Boss nie. self = eigene Hülle: die Kette fragt vor jeder Explosion neu. */
  function full(src, self) {
    if (src.boss) return true;
    const q = FX.q;
    if (src.R < 20) return FX.budget.voll(src.r) && list.length < (src.R < 14 ? [0, 3, 5] : [2, 4, 7])[q];
    let big = 0; for (const b of list) if (b !== self && b.full && b.R >= 20) big++;
    return big < (!FX.budget.voll(src.r) || list.length > 7 ? 1 : [1, 2, 3][q]);
  }
  const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let list = [];
  /* Enge der Effekte um den Körper: kleine Gegner bleiben nahe am eigenen Umriss */
  function tight(b) { return b.src.boss ? K0.fx.boss : b.R < 20 ? K0.fx.klein + 0.06 : K0.fx.gross; }

  /* ---------- Formen (je Typ einmal berechnet) ---------- */
  const RN = []; for (let i = 0; i < 256; i++) RN.push(FX.rand());   // fester Vorrat für die Streuung je Feld und Splitter
  const GEO = {}, MIX = {};
  function inside(p, x, y) {
    let hit = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
      if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) hit = !hit;
    return hit;
  }
  function geo(type, r) {
    const g0 = GEO[type]; if (g0) return g0;
    let p = SHAPES[type] || OUTLINE[type];
    if (!p) { p = []; const n = 9; for (let i = 0; i < n; i++) { const a = i / n * TAU, d = r * (0.85 + 0.25 * RN[i + 40]); p.push(Math.cos(a) * d, Math.sin(a) * d); } }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
    const g = Math.max(3, Math.sqrt((x1 - x0) * (y1 - y0) / 90)), cells = [];
    for (let y = y0 + g / 2; y < y1; y += g) for (let x = x0 + g / 2; x < x1; x += g) if (inside(p, x, y)) cells.push(x, y);
    if (!cells.length) cells.push(0, 0);
    /* Splitter: Keile von der Mitte zum Umriss, je Keil ein inneres und ein äußeres Stück; Punkte relativ zum Schwerpunkt */
    const parts = [], m = p.length / 2, cy = (y0 + y1) / 2, k = 0.45;
    const add = function (q) {
      let cx = 0, c2 = 0; const h = q.length / 2;
      for (let i = 0; i < q.length; i += 2) { cx += q[i] / h; c2 += q[i + 1] / h; }
      parts.push({ x: cx, y: c2, q: q.map(function (v, i) { return v - (i % 2 ? c2 : cx); }) });
    };
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m, ax = p[i * 2], ay = p[i * 2 + 1], bx = p[j * 2], by = p[j * 2 + 1];
      const ix = ax * k, iy = cy + (ay - cy) * k, jx = bx * k, jy = cy + (by - cy) * k;
      add([ix, iy, ax, ay, bx, by, jx, jy]);
      if (i % 2 === 0) { const l = (i + 2) % m, lx = p[l * 2] * k, ly = cy + (p[l * 2 + 1] - cy) * k; add([0, cy, ix, iy, jx, jy, lx, ly]); }
    }
    return (GEO[type] = { p: p, g: g, cells: cells, parts: parts, x0: x0, x1: x1, y0: y0, y1: y1, r: r });
  }
  /* Boss: Er hat viele bewegte Teile (Köpfe, Glieder, Beine, Blätter, Ringe). Deshalb ein Abbild seiner Gestalt im Augenblick
     des Todes; Felder und Splitter kommen aus dem Abbild, der Umriss p (Risse, Ausklang) vom Hauptkörper. */
  let snaps = 0;
  function snapshot(e) {
    const gl = LEUCHT.webgl(), o = Object.assign({ t: 1, phase: 1, hp: 1, maxhp: 1, rot: 0 }, e), H = Math.min(260, Math.max((e.hr || 0) / (e.z || 1), e.def.r * 1.6) + 34), z = dens(), col = e.def.color;
    const F = 8, n = Math.ceil(H * 2 / F), q = sheet(n, n).getContext('2d', { willReadFrequently: true }), draw = function (c) { gfx.art.boss[e.type](c, o, o.t, 0); };
    let t = null, d = null;
    if (gl) { q.setTransform(1 / F, 0, 0, 1 / F, H / F, H / F); draw(q); }   // nur die Maske; Hülle und Aufflackern zeichnet mehrfach aus der Gestalt selbst
    else {
      t = sheet(H * 2 * z, H * 2 * z); d = sheet(H * 2 * z, H * 2 * z); const c = t.getContext('2d'), k = d.getContext('2d');
      c.setTransform(z, 0, 0, z, H * z, H * z); draw(c);
      k.drawImage(t, 0, 0); k.globalCompositeOperation = 'source-atop'; k.fillStyle = mix(col, '#0a0a12', 0.85); k.globalAlpha = 0.72; k.fillRect(0, 0, d.width, d.height);
      q.drawImage(t, 0, 0, n, n);
    }
    const px = q.getImageData(0, 0, n, n).data, on = function (i, j) { return i >= 0 && j >= 0 && i < n && j < n && px[(j * n + i) * 4 + 3] > 90; };
    const cells = [], parts = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (on(i, j)) {
      const x = (i + 0.5) * F - H, y = (j + 0.5) * F - H; cells.push(x, y);
      x0 = Math.min(x0, x - F / 2); x1 = Math.max(x1, x + F / 2); y0 = Math.min(y0, y - F / 2); y1 = Math.max(y1, y + F / 2);
    }
    if (!cells.length) { cells.push(0, 0); x0 = y0 = -F; x1 = y1 = F; }
    /* Platten: grobes Raster mit verschobenen Ecken, nur wo der Körper ist */
    const G = Math.max(2, Math.round(Math.sqrt(cells.length / 2 / 34))), J = function (i, j, s) { return (RN[(i * 31 + j * 17 + s) & 255] - 0.5) * 0.75 * G * F; };
    for (let j = 0; j < n; j += G) for (let i = 0; i < n; i += G) {
      let h = 0; for (let v = 0; v < G; v++) for (let u = 0; u < G; u++) if (on(i + u, j + v)) h++;
      if (h < G * G * 0.3) continue;
      const X = (i + G / 2) * F - H, Y = (j + G / 2) * F - H, w = G * F / 2;
      parts.push({ x: X, y: Y, q: [[0, 0], [1, 0], [1, 1], [0, 1]].reduce(function (a, v) { return a.concat((v[0] * 2 - 1) * w + J(i / G + v[0], j / G + v[1], 0), (v[1] * 2 - 1) * w + J(i / G + v[0], j / G + v[1], 9)); }, []) });
    }
    if (!parts.length) parts.push({ x: 0, y: 0, q: [-8, -8, 8, -8, 8, 8, -8, 8] });
    const ro = e.type === 'leviathan' && o.dir !== undefined ? o.dir - Math.PI / 2 : 0, cs = Math.cos(ro), sn = Math.sin(ro), s = geo(e.type, e.def.r).p, p = [];
    for (let i = 0; i < s.length; i += 2) p.push(s[i] * cs - s[i + 1] * sn, s[i] * sn + s[i + 1] * cs);
    return { id: 'boss' + (++snaps), p: p, g: F, cells: cells, parts: parts, x0: x0, x1: x1, y0: y0, y1: y1, r: e.def.r, img: t, dark: d, H: H, draw: gl ? draw : null, tot: mix(col, '#0a0a12', 0.85), dx: cs, dy: sn };
  }
  function mix(a, b, k) {   // Farbe zwischen a und b
    k = Math.round(k * 32) / 32; const key = a + b + k; if (MIX[key]) return MIX[key];
    let s = '#';
    for (let i = 1; i < 7; i += 2) { const u = parseInt(a.substr(i, 2), 16), v = parseInt(b.substr(i, 2), 16); s += ('0' + Math.round(u + (v - u) * k).toString(16)).slice(-2); }
    return (MIX[key] = s);
  }
  const clamp = function (v, m) { return Math.max(-m, Math.min(m, v || 0)); };
  const near0 = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  function shake(v) { const S = SP.game && SP.game.S; if (S && !calm && S.shake < v) S.shake = v; }

  /* ---------- Hülle anlegen ---------- */
  function add(kind, src, o) {
    const K = KINDS[kind];
    if (list.length >= CAP[FX.q]) { FX.ring(src.x, src.y, src.r * 1.5, src.col, 0.25, { lw: 2 }); return null; }
    const g = src.geo || geo(src.type, src.r / src.s), b = { k: K, kind: kind, x: src.x, y: src.y, r: src.r, R: src.R, s: src.s, rot: src.rot, vr: 0, vx: src.vx, vy: src.vy, col: src.col, g: g, src: src,
      full: full(src), t: 0, dur: K.dur * (src.R > 34 ? 1.7 : src.R > 25 ? 1.3 : 1), i: FX.rand() * 256 | 0, a: 0, n: 0 };
    if (o) Object.assign(b, o);
    if (K.start) K.start(b);
    list.push(b);
    return b;
  }
  const rnd = function (b, i) { return RN[(b.i + i) & 255]; };

  /* ---------- Bausteine ---------- */
  /* Splitter eines Körpers als Bildchen: eine Leinwand je Typ und Aussehen, ein Feld je Stück. */
  let SHEETS = {};
  const dens = function () { return Math.max(1, Math.min(2, gfx.view.scale || 1)); };   // Bildpunkte je Spieleinheit
  function sheet(w, h) { const t = document.createElement('canvas'); t.width = Math.max(1, Math.ceil(w)); t.height = Math.max(1, Math.ceil(h)); return t; }
  function atlas(b, fill, fillA, edge, lw) {
    const key = 'a' + (b.g.id || b.src.type) + fill + fillA + edge; if (SHEETS[key]) return SHEETS[key];
    const ps = b.g.parts, z = dens(); let m = 0;
    for (const P of ps) for (let j = 0; j < P.q.length; j += 2) m = Math.max(m, Math.abs(P.q[j]), Math.abs(P.q[j + 1]));
    m += lw + 1;
    const D = Math.ceil(m * 2 * z), t = sheet(D * ps.length, D), c = t.getContext('2d');
    c.lineJoin = 'round'; c.fillStyle = fill; c.strokeStyle = edge; c.lineWidth = lw;
    ps.forEach(function (P, i) {
      c.setTransform(z, 0, 0, z, D * i + D / 2, D / 2); c.beginPath();
      for (let j = 0; j < P.q.length; j += 2) c.lineTo(P.q[j], P.q[j + 1]);
      c.closePath(); c.globalAlpha = fillA; c.fill(); c.globalAlpha = 1; c.stroke();
    });
    return (SHEETS[key] = { t: t, D: D, m: m });
  }
  function drawParts(c, b, dist, spin, scale, fill, fillA, edge, a, lw, glint) {
    const ps = b.g.parts, cs = Math.cos(b.rot), sn = Math.sin(b.rot), A = c.stift ? null : atlas(b, fill, fillA, edge, lw), B = glint && A ? atlas(b, '#ffffff', 0.6, '#ffffff', lw) : A;
    c.globalAlpha = a;
    for (let i = 0; i < ps.length; i += b.full ? 1 : 2) {
      const P = ps[i], px = (P.x * cs - P.y * sn) * b.s, py = (P.x * sn + P.y * cs) * b.s, L = Math.sqrt(px * px + py * py) || 1;
      const d = dist * (0.45 + 0.9 * rnd(b, i + 9)), da = (rnd(b, i + 60) - 0.5) * 0.7, ux = px / L, uy = py / L;
      const X = b.x + px + (ux - uy * da) * d, Y = b.y + py + (uy + ux * da) * d, ro = b.rot + spin * (rnd(b, i + 30) - 0.5) * 2;
      if (!A) {   // Zeichenstift: Splitter als Vierecke, ohne Bildchen
        const hell = glint && Math.sin(b.t * 16 * (0.5 + rnd(b, i)) + i * 2.1) > 0.9, q = scale * b.s, u = Math.cos(ro) * q, v = Math.sin(ro) * q;
        c.beginPath(); for (let j = 0; j < P.q.length; j += 2) c.lineTo(X + P.q[j] * u - P.q[j + 1] * v, Y + P.q[j] * v + P.q[j + 1] * u); c.closePath();
        c.globalAlpha = a * (hell ? 0.6 : fillA); c.fillStyle = hell ? '#ffffff' : fill; c.fill(); c.globalAlpha = a; c.strokeStyle = hell ? '#ffffff' : edge; c.lineWidth = lw * q; c.stroke();
        continue;
      }
      const S = Math.sin(b.t * 16 * (0.5 + rnd(b, i)) + i * 2.1) > 0.9 ? B : A, m = S.m * scale * b.s;
      c.translate(X, Y); c.rotate(ro); c.drawImage(S.t, S.D * i, 0, S.D, S.D, -m, -m, m * 2, m * 2); c.rotate(-ro); c.translate(-X, -Y);
    }
  }
  /* Bildfolge einer Hülle: K.frames Bilder von K.draw, einmal je Typ und Farbe gezeichnet, danach ein drawImage je Bild.
     K.box(r) = halbe Breite, Höhe oben, Höhe unten. Boss und gedrehte Körper ohne K.turn werden direkt gezeichnet. */
  function book(b) {
    const K = b.k, key = b.kind + b.src.type + b.col + b.s; if (SHEETS[key]) return SHEETS[key];
    const x = K.box(b.r), z = dens(), w = Math.ceil(x[0] * 2 * z), h = Math.ceil((x[1] + x[2]) * z), t = sheet(w * K.frames, h), c = t.getContext('2d');
    for (let i = 0; i < K.frames; i++) {
      const u = (i + 0.5) / K.frames, p = Object.assign({}, b, { x: 0, y: 0, rot: 0, i: 0, hit: 0, t: u * b.dur });
      c.save(); c.beginPath(); c.rect(w * i, 0, w, h); c.clip();
      c.setTransform(z, 0, 0, z, w * i + w / 2, x[1] * z);
      K.draw(c, p, u); c.restore();
    }
    return (SHEETS[key] = { t: t, w: w, h: h, x: x[0], y: x[1], W: x[0] * 2, H: x[1] + x[2] });
  }
  function show(c, b, u) {
    const K = b.k;
    if (c.stift) { c.globalCompositeOperation = 'source-over'; K.draw(c, b, u); return; }   // WebGL-Schicht: ohne Zwischenbilder (js/gfx/leucht.js)
    if (!K.box || b.R > 34 || (b.rot && !K.turn)) { K.draw(c, b, u); return; }
    const S = book(b), i = Math.min(K.frames - 1, u * K.frames | 0), j = b.kind === 'mehrfach' && !calm ? 0.5 + 1.8 * u : 0;
    const X = b.x + Math.sin(b.t * 91) * j, Y = b.y + Math.cos(b.t * 77) * j;
    c.globalAlpha = 1; c.translate(X, Y); if (K.turn) c.rotate(b.rot);
    c.drawImage(S.t, S.w * i, 0, S.w, S.h, -S.x, -S.y, S.W, S.H);
    if (K.turn) c.rotate(-b.rot); c.translate(-X, -Y);
  }

  function body(c, b, s) { poly(c, b.g.p, b.x, b.y, b.s * s, b.rot); }

  const KINDS = {
    verpuffen: {
      dur: 0.6, frames: 14, box: function (r) { return [r * 3.4, r * 3.4 + 10, r * 3.2]; },
      draw: function (c, b, u) {
        const pale = mix(b.col, '#eef2ff', b.R > 34 ? 0.15 : 0.45), r = b.r * tight(b), e = 1 - (1 - u) * (1 - u) * (1 - u), n = FX.q ? 9 : 6;
        if (u < 0.2) { const k = u / 0.2; c.globalAlpha = 0.8 * (1 - k); c.fillStyle = pale; body(c, b, 1 + 0.35 * k); c.fill(); }   // bläht sich auf
        const f = Math.min(1, u * 9) * Math.pow(1 - u, 1.15);
        for (let i = 0; i < n; i++) {   // Wolkenballen
          const a = i / n * TAU + rnd(b, i) * 0.7, d = r * (0.25 + (0.95 + 0.5 * rnd(b, i + 20)) * e), q = r * (0.5 + 0.55 * rnd(b, i + 40)) * (0.6 + 0.75 * e);
          const x = b.x + Math.cos(a) * d, y = b.y + Math.sin(a) * d - 10 * u;
          FX.glow(c, x, y, q * 1.25, i % 3 ? pale : b.col, 0.62 * f);
        }
        FX.glow(c, b.x, b.y - 6 * u, r * (1.1 + e), pale, (b.R > 34 ? 0.2 : 0.4) * f);
        c.strokeStyle = pale; c.lineWidth = 1.6; c.globalAlpha = 0.85 * f; c.beginPath();   // gebogene Wolkenkante
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU + rnd(b, i) * 0.7, d = r * (0.25 + (0.95 + 0.5 * rnd(b, i + 20)) * e), q = r * (0.5 + 0.55 * rnd(b, i + 40)) * (0.6 + 0.75 * e) * 0.75;
          const x = b.x + Math.cos(a) * d, y = b.y + Math.sin(a) * d - 10 * u;
          c.moveTo(x + Math.cos(a - 1) * q, y + Math.sin(a - 1) * q); c.arc(x, y, q, a - 1, a + 1);
        }
        c.stroke();
      }
    },
    dematerialisieren: {
      dur: 0.85, frames: 24, box: function (r) { return [r * 1.4 + 14, r * 3.3 + 26, r * 1.3 + 6]; },
      draw: function (c, b, u) {
        const cl = b.g.cells, g = b.g, h = g.y1 - g.y0, cs = Math.cos(b.rot), sn = Math.sin(b.rot), z = g.g * 0.84 * b.s, rise = (16 + b.r * 1.5) * tight(b);
        c.globalCompositeOperation = 'lighter';
        const front = (u - 0.04) / 0.55;   // Abtastlinie läuft von oben nach unten über den Körper
        for (let pass = 0; pass < 3; pass++) {   // 0 = noch fester Körper, 1 = eben gelöst (weiß), 2 = steigt auf
          c.beginPath();
          for (let i = 0; i < cl.length; i += 2) {
            const th = (cl[i + 1] - g.y0) / h * 0.8 + rnd(b, i) * 0.2, k = (front - th) / 0.7;
            if (k >= 1 || (k < 0 ? 0 : k < 0.16 ? 1 : 2) !== pass) continue;
            const kk = k < 0 ? 0 : k, x = b.x + (cl[i] * cs - cl[i + 1] * sn) * b.s + (rnd(b, i + 7) - 0.5) * 26 * kk, y = b.y + (cl[i] * sn + cl[i + 1] * cs) * b.s - kk * kk * rise * (0.6 + 0.8 * rnd(b, i + 3));
            const q = z * (pass === 1 ? 1.25 : 1 - 0.75 * kk);
            c.rect(x - q / 2, y - q / 2, q, q);
          }
          c.globalAlpha = pass === 0 ? 0.6 : pass === 1 ? 0.95 : 0.85 * Math.min(1, (1 - u) * 2.2);
          c.fillStyle = pass === 1 ? '#ffffff' : pass ? mix(b.col, '#ffffff', 0.25) : b.col; c.fill();
        }
        if (front > 0 && front < 1) {
          const y = b.y + (g.y0 + h * front) * b.s, w = (g.x1 - g.x0) * 0.62 * b.s;
          c.fillStyle = '#ffffff'; c.globalAlpha = 0.9; c.fillRect(b.x - w, y - 0.8, w * 2, 1.6);
          c.fillStyle = b.col; c.globalAlpha = 0.28; c.fillRect(b.x - w, y - 5, w * 2, 10);
        }
        c.globalCompositeOperation = 'source-over';
      }
    },
    zersplittern: {
      dur: 0.85,
      start: function (b) { b.spin = 3 + FX.rand() * 2; },
      draw: function (c, b, u) {
        const e = 1 - Math.pow(1 - u, 2.6), a = Math.min(1, (1 - u) * 1.9);
        if (b.t < 0.09) { c.globalAlpha = 1 - b.t / 0.09; c.fillStyle = '#ffffff'; body(c, b, 1.05); c.fill(); }
        c.globalCompositeOperation = 'lighter';
        drawParts(c, b, (b.r * 2.4 + 16) * tight(b) * e, b.spin * e, 1.08 - 0.35 * u, b.col, 0.42, mix(b.col, '#ffffff', 0.55), a, 1.4, true);
        c.globalCompositeOperation = 'source-over';
      }
    },
    implodieren: {
      dur: 0.72, frames: 20, box: function (r) { return [r * 4, r * 4, r * 4]; },
      update: function (b) {
        if (b.t < b.dur * 0.42 || b.n) return;
        b.n = 1; FX.ring(b.x, b.y, b.r * 3.4 * tight(b), mix(b.col, '#ffffff', 0.5), 0.34, { lw: 1.8, r0: 2 });
        shake(b.R > 34 ? 8 : 2);
        if (b.big) finale(b.src, 0);   // Boss: aus dem Punkt kommt der große Knall
      },
      draw: function (c, b, u) {
        const k = near0(u / 0.42), q0 = tight(b), R = b.r * (3 * q0 - (3 * q0 - 0.4) * k * k);
        if (k < 1) {
          FX.glow(c, b.x, b.y, b.r * (2 * q0 - (2 * q0 - 0.9) * k), '#02030a', 0.9 * Math.min(1, k * 3));   // Umgebung verdunkelt
          c.globalCompositeOperation = 'lighter'; c.strokeStyle = b.col; c.lineWidth = 2;
          c.globalAlpha = 0.25 + 0.65 * k; c.beginPath(); c.arc(b.x, b.y, R, 0, TAU); c.stroke();
          c.beginPath();   // Licht strömt in Bögen nach innen
          for (let i = 0; i < 14; i++) {
            const a = i / 14 * TAU + rnd(b, i) * 0.4 + k * 1.6, d = b.r * q0 * (3.2 - 3 * near0(k * (0.8 + 0.6 * rnd(b, i + 5)))), l = b.r * q0 * 0.7 * (1 - k * 0.4);
            c.moveTo(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d); c.lineTo(b.x + Math.cos(a - 0.22) * (d + l), b.y + Math.sin(a - 0.22) * (d + l));
          }
          c.globalAlpha = 0.8; c.lineWidth = 1.5; c.strokeStyle = mix(b.col, '#ffffff', 0.4); c.stroke();
          c.globalCompositeOperation = 'source-over';
          b.a = b.rot; b.rot += k * k * 4.5; body(c, b, 1 - 0.94 * k * k); b.rot = b.a;   // Körper stürzt drehend in sich zusammen
          c.globalAlpha = 0.92; c.fillStyle = mix(mix(b.col, '#0a0c18', 0.7), '#ffffff', k > 0.75 ? 0.8 : 0); c.fill();
          c.globalAlpha = 1; c.strokeStyle = mix(b.col, '#ffffff', 0.3); c.lineWidth = 2; c.stroke();
        } else {
          const q = (u - 0.42) / 0.58, d = b.r * 0.62 * (1 - q);   // schwarzer Punkt mit hellem Rand schließt sich
          c.globalCompositeOperation = 'lighter'; FX.glow(c, b.x, b.y, b.r * 1.5 * (1 - q * 0.5), b.col, 0.7 * (1 - q)); c.globalCompositeOperation = 'source-over';
          c.globalAlpha = 1; c.fillStyle = '#010208'; c.beginPath(); c.arc(b.x, b.y, d, 0, TAU); c.fill();
          c.globalAlpha = 1 - q; c.strokeStyle = '#ffffff'; c.lineWidth = 1.8; c.stroke();
        }
      }
    },
    ausbrennen: {
      dur: 1.05, frames: 12, turn: true, box: function (r) { return [r * 2.4, r * 2.4, r * 2.4]; },
      start: function (b) { b.vr = (FX.rand() < 0.5 ? -1 : 1) * fr(1.6, 3); b.vy = Math.max(b.vy, 20) + 25; b.e1 = b.e2 = 0; },
      update: function (b, dt) {
        const u = b.t / b.dur, r = b.r; b.vy += 55 * dt;
        if (u > 0.85) return;
        const k = (b.full ? 1 : 0.35) * [0.4, 0.7, 1][FX.q];
        b.e1 += 46 * k * Math.sqrt(r / 14) * dt;
        while (b.e1 >= 1) {   // Flammen schlagen nach hinten weg
          b.e1--;
          FX.part(FX.FLAME, b.x + fr(-r, r) * 0.65, b.y + fr(-r, r) * 0.65, -b.vx * 0.3 + fr(-14, 14), -b.vy * 0.3 + fr(-60, -20), fr(0.25, 0.5), { r0: r * 0.42, r1: r * 0.75, ramp: FX.FIRE, a: 0.32 * Math.min(1, 14 / r), g: -40, drag: 1 });
          if (FX.rand() < 0.5) FX.part(FX.EMBER, b.x, b.y, fr(-40, 40), fr(-50, 30), fr(0.5, 1), { g: 60, c: '#ff6a2e', r0: 2, rot: fr(0, 6) });
        }
        if (!b.full) return;   // knapp: keine Rauchfahne
        b.e2 += 16 * k * dt;
        while (b.e2 >= 1) { b.e2--; FX.smoke(b.x + fr(-3, 3), b.y - r * 0.3, fr(-8, 8), fr(-20, -4), fr(0.6, 1), r * 0.35, r * 0.95, 0.42); }
      },
      draw: function (c, b, u) {
        const s = 1 - 0.35 * u, a = u < 0.7 ? 1 : (1 - u) / 0.3;
        c.globalCompositeOperation = 'lighter'; FX.glow(c, b.x, b.y, b.r * 1.45, '#ff5a1e', 0.5 * a); c.globalCompositeOperation = 'source-over';
        body(c, b, s); c.lineJoin = 'round';
        c.globalAlpha = a; c.fillStyle = mix(b.col, '#150a06', near0(0.45 + u * 2)); c.fill();
        c.strokeStyle = u < 0.12 ? '#fff6c8' : u < 0.45 ? '#ffb03d' : u < 0.75 ? '#ff5a1e' : '#8a2410'; c.lineWidth = 2.4; c.stroke();
        c.globalAlpha = a * (0.55 + 0.35 * Math.sin(b.t * 40)); c.strokeStyle = '#ff8a3d'; c.lineWidth = 1.5; cracks(c, b, s, near0(u * 3)); c.stroke();
      }
    },
    knall: {
      dur: 0.2, frames: 5, box: function (r) { return [r * 5.2, r * 5.2, r * 5.2]; },
      start: function (b) {
        const o = b.src;
        if (!b.full) { pop(b.x, b.y, b.col, b.r); return; }
        FX.boom(b.x, b.y, b.col, o.st, b.r, { fire: o.fire, ramp: o.fire ? FX.FIRE : null, barrel: o.barrel, ang: o.ang });
      },
      draw: function (c, b, u) {   // Zackenblitz: gefüllter Stern
        const R = b.r * (1.6 + 2.6 * Math.sqrt(u)) * tight(b), n = 9;
        c.globalCompositeOperation = 'lighter';
        for (let q = 0; q < 2; q++) {
          c.beginPath();
          for (let i = 0; i < n * 2; i++) { const a = b.rot + i / (n * 2) * TAU, d = (i % 2 ? 0.42 : 0.75 + 0.45 * rnd(b, i)) * R * (q ? 0.6 : 1); c.lineTo(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d); }
          c.closePath(); c.globalAlpha = (q ? 0.9 : 0.6) * (1 - u); c.fillStyle = q ? '#fff6c8' : mix(b.col, '#ffb03d', 0.4); c.fill();
        }
        c.globalCompositeOperation = 'source-over';
      }
    },
    broeckeln: {
      dur: 1.0,
      start: function (b) {
        b.spin = 1.6 + FX.rand();
        for (let i = 0; i < (b.full ? 5 : 1); i++) FX.smoke(b.x + fr(-b.r, b.r) * 0.5, b.y + fr(-b.r, b.r) * 0.5, fr(-26, 26), fr(-20, 14), fr(0.6, 1), b.r * 0.4, b.r * 1.1, 0.4);
        if (b.full) for (let i = 0; i < 8; i++) FX.part(FX.SHARD, b.x, b.y, fr(-150, 150), fr(-130, 150), fr(0.5, 0.9), { r0: fr(2, 4), c: '#c08a62', sh: 1, vr: fr(-8, 8), drag: 1.4, rot: fr(0, 6) });
      },
      draw: function (c, b, u) {
        const e = 1 - (1 - u) * (1 - u), a = Math.min(1, (1 - u) * 2.4), hot = u < 0.4 ? '#ffb27a' : '#b98a66';
        if (u < 0.3) { c.globalCompositeOperation = 'lighter'; FX.glow(c, b.x, b.y, b.r * 1.5, '#ff8a3d', 0.6 * (1 - u / 0.3)); c.globalCompositeOperation = 'source-over'; }
        drawParts(c, b, (b.r * 1.5 + 8) * tight(b) * e, b.spin * e, 1 - 0.3 * u, '#40291c', 1, hot, a, 1.5, false);
      }
    },
    mehrfach: {
      dur: 1, frames: 12, turn: true, box: function (r) { return [r * 2.5, r * 2.5, r * 2.5]; },   // aus der Größe, siehe start
      start: function (b) {
        const boss = b.src.boss;
        b.num = boss ? 11 : Math.max(3, Math.min(8, Math.round((b.R - 11) / 2.4)));
        b.dur = boss ? 1.3 : 0.24 + 0.032 * (b.R - 9);
        if (!b.full) { b.num = Math.max(2, b.num >> 1); b.dur *= 0.7; }
        b.vr = fr(-0.25, 0.25); b.vx *= 0.5; b.vy = b.vy * 0.4 + 10; b.hit = 0;
        /* Orte: gleichmäßig aus den Feldern des Körpers, dann nach Weg sortiert */
        const cl = b.g.cells, m = cl.length / 2, at = [], step = m / b.num;
        for (let i = 0; i < b.num; i++) { const j = Math.min(m - 1, (i + FX.rand()) * step | 0) * 2; at.push([cl[j], cl[j + 1]]); }
        const w = b.src.weg;
        if (w === 'laengs') { const g = b.g, ax = -(g.dy || 0), ay = g.dx || 1; at.sort(function (p, q) { return p[0] * ax + p[1] * ay - q[0] * ax - q[1] * ay; }); }   // vom Schwanz zum Bug
        else if (w === 'seiten') at.sort(function (p, q) { return p[0] - q[0]; }).sort(function (p, q) { return Math.abs(q[0]) - Math.abs(p[0]); });
        else if (w === 'innen') at.sort(function (p, q) { return (q[0] * q[0] + q[1] * q[1]) - (p[0] * p[0] + p[1] * p[1]); });
        else for (let i = at.length - 1; i > 0; i--) { const j = FX.rand() * (i + 1) | 0, h = at[i]; at[i] = at[j]; at[j] = h; }
        b.at = at;
      },
      update: function (b) {
        while (b.n < b.num && b.t >= b.dur * Math.pow(b.n / b.num, 0.8)) {
          const p = b.at[b.n], boss = b.src.boss, cs = Math.cos(b.rot), sn = Math.sin(b.rot), x = b.x + (p[0] * cs - p[1] * sn) * b.s, y = b.y + (p[0] * sn + p[1] * cs) * b.s;
          b.n++; b.hit = 1; if (b.full) b.full = full(b.src, b);
          if (!b.full) { pop(x, y, b.n % 2 ? '#ffb03d' : b.col, b.r * 0.5); continue; }   // Gedränge: sparsame Fassung
          FX.boom(x, y, b.n % 2 ? '#ffb03d' : b.col, boss && b.n % 3 === 0 ? 2 : 1, boss ? 14 : Math.max(5, b.R * 0.28), { z: boss ? K0.fx.boss : K0.fx.gross, quiet: true, fire: b.src.fire, shake: calm ? 0.1 : boss ? 6 : 2.5 });
        }
        if (b.t >= b.dur) finale(b.src, b);
      },
      draw: function (c, b, u) {
        const j = calm ? 0 : (0.5 + 1.8 * u) * (b.src.boss ? 1.6 : 1), x = b.x, y = b.y;
        const n = 60 * Math.max(0, Math.min(0.1, b.t - (b.zT || 0))); b.zT = b.t;   // Bilder zu 1/60 s seit dem letzten Zeichnen
        b.x += Math.sin(b.t * 91) * j * n; b.y += Math.cos(b.t * 77) * j * n; b.hit = Math.max(0, b.hit - 0.12 * n);
        c.globalCompositeOperation = 'lighter'; FX.glow(c, b.x, b.y, b.r * (1.3 + 0.5 * u), '#ff6a1e', 0.12 + 0.3 * u); c.globalCompositeOperation = 'source-over';
        c.lineJoin = 'round';   // dunkler, toter Rumpf ohne Neonkante
        if (b.g.draw && c.stift) {   // Boss in der WebGL-Schicht: seine Gestalt, zum Dunklen gefärbt; das Aufflackern nimmt die Färbung kurz zurück
          c.save(); c.translate(b.x, b.y); c.rotate(b.rot); c.scale(b.s, b.s); c.globalAlpha = 1; c.ton(b.g.tot, 0.72 * (1 - 0.6 * b.hit)); b.g.draw(c); c.ton(); c.restore();
        } else if (b.g.dark) {   // Boss: sein Abbild, bei jeder Explosion flackert es noch einmal auf
          const H = b.g.H; c.translate(b.x, b.y); c.rotate(b.rot); c.scale(b.s, b.s);
          c.globalAlpha = 1; c.drawImage(b.g.dark, -H, -H, H * 2, H * 2);
          if (b.hit > 0) { c.globalAlpha = 0.6 * b.hit; c.drawImage(b.g.img, -H, -H, H * 2, H * 2); }
          c.scale(1 / b.s, 1 / b.s); c.rotate(-b.rot); c.translate(-b.x, -b.y);
        } else {
          const hit = b.src.boss ? b.hit : 0.4 * b.hit; body(c, b, 1);
          c.globalAlpha = 0.95; c.fillStyle = mix(b.col, '#0a0a12', 0.8); c.fill();
          c.globalAlpha = 0.55 + 0.4 * hit; c.strokeStyle = hit > 0.5 ? '#ffe9b0' : mix(b.col, '#3a1a10', 0.45); c.lineWidth = 2; c.stroke();
        }
        c.globalCompositeOperation = 'lighter'; c.strokeStyle = u > 0.7 ? '#fff2b0' : '#ff8a3d';   // glühende Risse wachsen vom Kern nach außen
        c.globalAlpha = 0.9; c.lineWidth = b.src.boss ? 2.6 : 1.6; cracks(c, b, 1, 0.25 + 0.75 * u); c.stroke();
        FX.glow(c, b.x, b.y, b.r * (0.25 + 0.55 * u * u), '#ffb03d', 0.15 + 0.7 * u * u); c.globalCompositeOperation = 'source-over';
        b.x = x; b.y = y;
      }
    },
    truemmer: {   // Nachlauf des großen Knalls: Rumpfplatten mit glühender Kante
      dur: 1.0, intern: true,
      start: function (b) { b.spin = 2 + FX.rand() * 2; b.e1 = 0; },
      update: function (b, dt) {
        if (b.t > b.dur * 0.6 || !b.full) return;
        b.e1 += 34 * [0.3, 0.6, 1][FX.q] * dt;
        while (b.e1 >= 1) { b.e1--; const a = fr(0, TAU), d = (b.r * 1.9 + 24) * tight(b) * (1 - Math.pow(1 - b.t / b.dur, 2.4)) * fr(0.7, 1.1) + b.r * 0.4; FX.part(FX.FLAME, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, 0, -10, 0.4, { r0: 5, r1: 2, ramp: FX.FIRE, a: 0.5 }); }
      },
      draw: function (c, b, u) {
        const e = 1 - Math.pow(1 - u, 2.4), a = Math.min(1, (1 - u) * 2);
        drawParts(c, b, (b.r * 1.9 + 24) * tight(b) * e, b.spin * e, 1 - 0.25 * u, mix(b.col, '#0b0d18', 0.72), 0.95, u < 0.35 ? '#ffd24d' : u < 0.65 ? '#ff7a2e' : mix(b.col, '#3a1a10', 0.4), a, b.src.boss ? 2.2 : 1.7, false);
      }
    }
  };
  /* Kleine Explosion der Kette, wenn viele zugleich sterben: Blitz, Ring, sechs Funken. */
  function pop(x, y, col, r) {
    FX.part(FX.GLOW, x, y, 0, 0, 0.14, { r0: r * 0.8, r1: r * 1.6, ramp: ['#ffffff'] });
    FX.ring(x, y, r * 2.6, col, 0.28, { lw: 2 });
    for (let i = 0; i < 6; i++) { const a = fr(0, TAU), v = fr(90, 260); FX.part(FX.SPARK, x, y, Math.cos(a) * v, Math.sin(a) * v, fr(0.2, 0.4), { drag: 4, c: i % 3 ? col : '#ffffff' }); }
  }
  /* Risslinien von der Mitte zu jeder zweiten Ecke, k = gewachsener Anteil (legt nur den Pfad an). */
  function cracks(c, b, s, k) {
    const p = b.g.p, m = p.length / 2, st = Math.max(1, Math.round(m / 6)), cs = Math.cos(b.rot) * b.s * s, sn = Math.sin(b.rot) * b.s * s;
    c.beginPath();
    for (let i = 0; i < m; i += st) {
      const x = p[i * 2] * k * 0.9, y = p[i * 2 + 1] * k * 0.9, h = (rnd(b, i) - 0.5) * 0.5, mx = x * 0.5 - y * h, my = y * 0.5 + x * h;
      c.moveTo(b.x, b.y); c.lineTo(b.x + mx * cs - my * sn, b.y + mx * sn + my * cs); c.lineTo(b.x + x * cs - y * sn, b.y + x * sn + y * cs);
    }
  }
  /* Der große Knall am Ende der Kette. b = Hülle der Kette (0: nach dem Zusammenstürzen, ohne neuen Ausklang). */
  function finale(src, b) {
    if (b) { src.x = b.x; src.y = b.y; src.rot = b.rot; src.vx = b.vx; src.vy = b.vy; }
    const boss = src.boss, x = src.x, y = src.y, col = src.col;
    if (b && src.elite) { FX.ring(x, y, src.r * 3, GOLD, 0.45, { lw: 3 }); FX.ring(x, y, src.r * 2, GOLD, 0.6, { lw: 1.6 }); }
    if (b && src.fin === 'implodieren') { add('implodieren', src, { big: true }); return; }
    if (boss) {
      FX.boom(x, y, col, 4, 36, { z: K0.fx.boss, ringMax: 420, flash: 0.08, shake: calm ? 0.1 : 14, stop: 0.12, chain: false, quiet: calm });   // quiet: kein Bildblitz
      FX.ring(x, y, 300, '#ffffff', 0.6, { lw: 4 });
      for (let i = 0, n = [16, 32, 50][FX.q]; i < n; i++) { const a = fr(0, TAU), v = fr(150, 520); FX.part(FX.SPARK, x, y, Math.cos(a) * v, Math.sin(a) * v, fr(0.4, 1), { drag: 2.5, c: i % 3 ? col : '#ffffff', must: true }); }
    } else if (b.full) {   // quiet: ohne Bildblitz; der Knall eines einzelnen Gegners soll nicht das ganze Bild aufhellen
      FX.boom(x, y, col, src.st, src.r, { fire: src.fire, ramp: src.fire ? FX.FIRE : null, chain: false, quiet: true, shake: calm ? 0.1 : src.st * 2.5 });
      FX.stop(0.04);
    } else pop(x, y, col, src.r * 1.3);
    if (src.fin && src.fin !== 'implodieren') add(src.fin, src);
    if (!src.fin || src.fin === 'verpuffen' || src.fin === 'implodieren') add('truemmer', src);
  }

  /* ---------- Aufruf aus dem Spiel ---------- */
  function die(e) {
    const m = e.elite ? eliteEntry(entry(e.type, e.R || e.r)) : entry(e.type, e.R || e.r), fire = e.burnT > 0, solid = e.def.solid, st = FX.stageOf(e.R || e.r);
    let art = m.art;
    if (fire && (art === 'verpuffen' || art === 'dematerialisieren')) art = 'ausbrennen';   // brennend gestorben: brennt aus
    const v = 0.55, src = { type: e.type, x: e.x, y: e.y, r: e.r, R: e.R || e.r, col: e.def.color, rot: e.rot || 0, s: e.z || 1, elite: !!e.elite, vx: clamp(e.mvx * v, 90), vy: clamp(e.mvy * v, 90),
      st: Math.min(4, solid === 'turret' ? 2 : fire ? st + 1 : st), fire: fire, boss: !!e.boss, barrel: solid === 'turret', ang: e.ang, fin: m.fin, weg: m.weg };
    if (e.boss && gfx.art.boss[e.type]) {
      src.geo = snapshot(e); src.rot = 0;
      if (e.type === 'erebos') src.r = 40 * src.s;   // Kern: Die Ringe zerspringen in der Kette, zusammen stürzt nur er
    }
    if (src.elite) FX.ring(e.x, e.y, e.r * 1.6, GOLD, 0.3, { lw: 2.4 });
    if (solid === 'rock') { src.col = '#ffb27a'; src.s = e.r / geo(e.type, e.r).r; }
    if (art !== 'knall' && art !== 'mehrfach') shake((e.R || e.r) >= 16 ? 3 : 2);
    if (!add(art, src) && e.boss) finale(src, 0);   // voll: der Boss bekommt trotzdem seinen Knall
  }
  let muted = false;
  FX.killPlain = FX.kill;   // schlichte Fassung aus fx.js, für den Vergleich in js/ui/deathtest.js
  FX.kill = function (e) { if (!muted) die(e); };
  FX.bossBoom = function (x, y, color, e) {
    if (!muted) die(e || { type: 'goliath', def: { color: color, r: 60 }, x: x, y: y, r: 60, boss: true });
  };

  /* Einhängen in den Ablauf von js/gfx/fx.js, ohne die Datei zu ändern. */
  const base = { update: FX.update, clear: FX.clear, reset: FX.reset, mute: FX.mute };
  FX.mute = function (v) { muted = !!v; base.mute(v); };
  FX.clear = function () { list = []; base.clear(); };
  FX.reset = function (s, w, h) { list = []; SHEETS = {}; muted = false; base.reset(s, w, h); warm(s && s.L); };
  FX.update = function (dt) { base.update(dt); step(dt); };
  /* Bildfolgen der Gegner einer Mission schon beim Start zeichnen, damit der erste Abschuss nicht stockt. */
  function warm(L) {
    const ts = {}; if (!L) return;
    (L.waves || []).forEach(function (w) { const d = SP.ENEMIES[w[1]]; if (!d) return; ts[w[1]] = 1; [d.split, d.lay, d.bay].forEach(function (q) { if (q && q.type) ts[q.type] = 1; }); }); (L.einfluege || []).forEach(function (q) { ts[q[2]] = 1; });
    Object.keys(ts).forEach(function (t) {
      const d = SP.ENEMIES[t], k = KINDS[entry(t, d.r).art]; if (!k.box || LEUCHT.webgl()) return;
      const src = { type: t, r: d.r * K0.foe, R: d.r, col: d.color };
      book({ k: k, kind: entry(t, d.r).art, src: src, r: d.r * K0.foe, R: d.r, s: K0.foe, col: d.color, g: geo(t, d.r), i: 0, dur: k.dur, a: 0, n: 0, hit: 0, rot: 0, x: 0, y: 0, t: 0 });
    });
  }
  function step(dt) {
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        b.t += dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt; b.vx *= 1 - 0.8 * dt;
        if (b.k.update) b.k.update(b, dt);
      }
      if (list.length) list = list.filter(function (b) { return b.t < b.dur; });
  }
  FX.drawBodies = function (c) {
      if (!list.length) return;
      for (const b of list) show(c, b, Math.min(1, b.t / b.dur));
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  };

  FX.deaths = {
    farbe: mix, farben: function () { return Object.keys(MIX).length; },   // für den Selbsttest
    KINDS: Object.keys(KINDS).filter(function (k) { return !KINDS[k].intern; }), MAP: MAP,
    kindOf: function (type, r) { return entry(type, r).art; },
    count: function () { return list.length; },
    /* Selbsttest: ok(Name, Bedingung) kommt aus js/main.js. */
    check: function (ok) {
      const D = FX.deaths, types = Object.keys(SP.ENEMIES).concat(Object.keys(SP.BOSSES)), good = function (k) { return D.KINDS.indexOf(k) >= 0; };
      const bad = types.filter(function (t) { return !has(MAP, t); }).concat(Object.keys(MAP).filter(function (t) { const m = entry(t, 0); return !good(m.art) || (m.fin && !good(m.fin)); }));
      ok('Todesarten: jeder Gegner und Boss hat eine gültige' + (bad.length ? ' (' + bad.join(', ') + ')' : ''), !bad.length);
      ok('Todesarten: unbekannter Typ nach Größe', good(D.kindOf('?', 9)) && good(D.kindOf('?', 15)) && D.kindOf('?', 30) === 'mehrfach');
      const c = document.createElement('canvas').getContext('2d'), rng = SP.rng, mr = Math.random, q = FX.q; let drawn = 0, calls = 0;
      SP.rng = Math.random = function () { calls++; return 0.5; };
      const elites = Object.keys(SP.ARMS.mount);
      const noShape = Object.keys(SP.ENEMIES).filter(function (t) { return t !== 'meteor' && !SHAPES[t] && !OUTLINE[t]; });
      ok('Todesarten: jeder Gegner hat seinen Umriss' + (noShape.length ? ' (' + noShape.join(', ') + ')' : ''), !noShape.length);
      for (const t of types.concat('unbekannt', elites.map(function (t) { return '+' + t; }))) for (let k = 0; k < 2; k++) {
        const el = t[0] === '+', id = el ? t.slice(1) : t, d = SP.ENEMIES[id] || SP.BOSSES[id] || { r: 25, color: '#ffffff' }, R = d.r * (el ? SP.ARMS.elite.size : 1), z = R / d.r * (SP.BOSSES[t] ? K0.boss : K0.foe), e = { type: id, def: d, elite: el, r: d.r * z, R: R, z: z, x: 200, y: 300, burnT: k, boss: !!SP.BOSSES[t] };
        FX.clear(); if (e.boss) FX.bossBoom(e.x, e.y, d.color, e); else FX.kill(e);
        if (list.length && (!el || (list[0].kind === 'mehrfach' && list[0].s === z))) drawn++;
        for (let i = 0; i < 260; i++) { FX.update(1 / 60); if (i % 6 === 0) FX.drawBodies(c); }
        if (list.length) drawn = -999;
      }
      FX.clear(); FX.quality(0); for (let i = 0; i < 60; i++) FX.kill({ type: 'brutschiff', def: SP.ENEMIES.brutschiff, r: 24, x: 200, y: 300, burnT: 0 });
      const n = list.length; FX.clear(); FX.quality(q); SP.rng = rng; Math.random = mr;
      ok('Todesarten: jede läuft durch und endet, ohne Zufall des Spiels; Obergrenze hält', drawn === (types.length + 1 + elites.length) * 2 && calls === 0 && n === CAP[0]);
    }
  };
})();
