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
   Zufall nur aus FX.rand. Gezeichnet wird unter lebenden Gegnern, Spieler und Geschossen (Anmeldung über FX.layer).
   Die Zuordnung steht hier und nicht in SP.ENEMIES, weil sie kein Spielwert ist (Fingerabdruck).
   Öffentlich: FX.deaths = { KINDS, MAP, kindOf(typ, r), count(), check(ok) }; FX.kill und FX.bossBoom werden ersetzt. */
(function () {
  'use strict';
  const SP = window.SP, FX = SP.fx, gfx = SP.gfx, poly = gfx.poly, SHAPES = gfx.SHAPES, TAU = Math.PI * 2;
  const fr = FX.fr;

  const MAP = {
    drone: 'verpuffen', jaeger: 'ausbrennen', schuetze: 'dematerialisieren', kamikaze: 'knall', panzer: 'mehrfach',
    querlaeufer: 'ausbrennen', minenleger: 'mehrfach', mine: 'knall', bollwerk: 'implodieren', spalter: 'zersplittern',
    scherbe: 'zersplittern', brutschiff: 'mehrfach', stachel: 'zersplittern', meteor: 'broeckeln', geschuetz: 'knall',
    /* geplant (GEGNER.md) */
    klette: 'verpuffen', koppler: 'implodieren', elster: 'dematerialisieren', hueter: 'dematerialisieren', spuerer: 'knall',
    sichel: { art: 'mehrfach', fin: 'zersplittern' }, rottenfuehrer: { art: 'mehrfach', fin: 'ausbrennen' }, koecher: 'mehrfach',
    brennglas: { art: 'mehrfach', fin: 'zersplittern' }, strudel: { art: 'mehrfach', fin: 'implodieren' },
    /* Bosse: Kette, großer Knall und ein eigener Ausklang; weg = Reihenfolge der Kette über den Rumpf */
    goliath: { art: 'mehrfach', weg: 'seiten' }, hydra: { art: 'mehrfach', fin: 'ausbrennen' },
    leviathan: { art: 'mehrfach', fin: 'dematerialisieren', weg: 'laengs' }, arachne: { art: 'mehrfach', fin: 'zersplittern', weg: 'innen' },
    matriarchin: { art: 'mehrfach', fin: 'verpuffen', weg: 'innen' }, erebos: { art: 'mehrfach', fin: 'implodieren', weg: 'innen' }
  };
  const has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  function entry(type, r) {   // unbekannter Typ: nach Größe
    const m = has(MAP, type) ? MAP[type] : r <= 11 ? 'verpuffen' : r < 20 ? 'knall' : 'mehrfach';
    return typeof m === 'string' ? { art: m } : m;
  }

  const CAP = [14, 28, 48];      // gleichzeitige Hüllen je Qualitätsstufe; darüber nur ein kurzer Lichtpunkt
  const CROWD = 10;              // ab so vielen Hüllen: halbe Kette, keine Zusatzpartikel
  const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let list = [];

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
    let p = SHAPES[type];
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
  function mix(a, b, k) {   // Farbe zwischen a und b
    const key = a + b + k; if (MIX[key]) return MIX[key];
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
    if (list.length >= CAP[FX.q]) { FX.ring(src.x, src.y, src.r * 1.8, src.col, 0.25, { lw: 2 }); return null; }
    const g = geo(src.type, src.r), b = { k: K, x: src.x, y: src.y, r: src.r, s: src.s, rot: src.rot, vr: 0, vx: src.vx, vy: src.vy, col: src.col, g: g, src: src,
      t: 0, dur: K.dur * (src.r > 34 ? 1.7 : src.r > 25 ? 1.3 : 1), i: FX.rand() * 256 | 0, a: 0, n: 0 };
    if (o) Object.assign(b, o);
    if (K.start) K.start(b);
    list.push(b);
    return b;
  }
  const rnd = function (b, i) { return RN[(b.i + i) & 255]; };

  /* ---------- Bausteine ---------- */
  /* Splitterflächen eines Körpers: ein Pfad für alle, dazu ein zweiter für die Stücke, die gerade aufblitzen. */
  function drawParts(c, b, dist, spin, scale, fill, fillA, edge, a, lw, glint) {
    const ps = b.g.parts, cs = Math.cos(b.rot), sn = Math.sin(b.rot);
    for (let pass = 0; pass < (glint ? 2 : 1); pass++) {
      c.beginPath();
      for (let i = 0; i < ps.length; i++) {
        const w = Math.sin(b.t * 16 * (0.5 + rnd(b, i)) + i * 2.1);
        if (glint && (w > 0.9) !== (pass === 1)) continue;
        const P = ps[i], px = (P.x * cs - P.y * sn) * b.s, py = (P.x * sn + P.y * cs) * b.s, L = Math.sqrt(px * px + py * py) || 1;
        const d = dist * (0.45 + 0.9 * rnd(b, i + 9)), da = (rnd(b, i + 60) - 0.5) * 0.7, ux = px / L, uy = py / L;
        const X = b.x + px + (ux - uy * da) * d, Y = b.y + py + (uy + ux * da) * d;
        const ro = b.rot + spin * (rnd(b, i + 30) - 0.5) * 2, co = Math.cos(ro) * scale * b.s, si = Math.sin(ro) * scale * b.s, q = P.q;
        for (let j = 0; j < q.length; j += 2) { const x = X + q[j] * co - q[j + 1] * si, y = Y + q[j] * si + q[j + 1] * co; if (j) c.lineTo(x, y); else c.moveTo(x, y); }
        c.closePath();
      }
      c.globalAlpha = a * (pass ? Math.min(1, fillA * 1.6) : fillA); c.fillStyle = pass ? '#ffffff' : fill; c.fill();
      c.globalAlpha = a; c.strokeStyle = pass ? '#ffffff' : edge; c.lineWidth = lw; c.stroke();
    }
  }
  function body(c, b, s) { poly(c, b.g.p, b.x, b.y, b.s * s, b.rot); }

  const KINDS = {
    verpuffen: {
      dur: 0.6,
      draw: function (c, b, u) {
        const pale = mix(b.col, '#eef2ff', b.r > 34 ? 0.15 : 0.45), r = b.r, e = 1 - (1 - u) * (1 - u) * (1 - u), n = FX.q ? 9 : 6;
        if (u < 0.2) { const k = u / 0.2; c.globalAlpha = 0.8 * (1 - k); c.fillStyle = pale; body(c, b, 1 + 0.35 * k); c.fill(); }   // bläht sich auf
        const f = Math.min(1, u * 9) * Math.pow(1 - u, 1.15);
        for (let i = 0; i < n; i++) {   // Wolkenballen
          const a = i / n * TAU + rnd(b, i) * 0.7, d = r * (0.25 + (0.95 + 0.5 * rnd(b, i + 20)) * e), q = r * (0.5 + 0.55 * rnd(b, i + 40)) * (0.6 + 0.75 * e);
          const x = b.x + Math.cos(a) * d, y = b.y + Math.sin(a) * d - 10 * u;
          FX.glow(c, x, y, q * 1.25, i % 3 ? pale : b.col, 0.62 * f);
        }
        FX.glow(c, b.x, b.y - 6 * u, r * (1.1 + e), pale, (b.r > 34 ? 0.2 : 0.4) * f);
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
      dur: 0.85,
      draw: function (c, b, u) {
        const cl = b.g.cells, g = b.g, h = g.y1 - g.y0, cs = Math.cos(b.rot), sn = Math.sin(b.rot), z = g.g * 0.84 * b.s, rise = 16 + b.r * 1.5;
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
        drawParts(c, b, (b.r * 2.4 + 16) * e, b.spin * e, 1.08 - 0.35 * u, b.col, 0.42, mix(b.col, '#ffffff', 0.55), a, 1.4, true);
        c.globalCompositeOperation = 'source-over';
      }
    },
    implodieren: {
      dur: 0.72,
      update: function (b) {
        if (b.t < b.dur * 0.42 || b.n) return;
        b.n = 1; FX.ring(b.x, b.y, b.r * 3.4, mix(b.col, '#ffffff', 0.5), 0.34, { lw: 1.8, r0: 2 });
        shake(b.r > 34 ? 8 : 2);
        if (b.big) finale(b.src, 0);   // Boss: aus dem Punkt kommt der große Knall
      },
      draw: function (c, b, u) {
        const k = near0(u / 0.42), R = b.r * (3 - 2.6 * k * k);
        if (k < 1) {
          FX.glow(c, b.x, b.y, b.r * (2 - 1.1 * k), '#02030a', 0.9 * Math.min(1, k * 3));   // Umgebung verdunkelt
          c.globalCompositeOperation = 'lighter'; c.strokeStyle = b.col; c.lineWidth = 2;
          c.globalAlpha = 0.25 + 0.65 * k; c.beginPath(); c.arc(b.x, b.y, R, 0, TAU); c.stroke();
          c.beginPath();   // Licht strömt in Bögen nach innen
          for (let i = 0; i < 14; i++) {
            const a = i / 14 * TAU + rnd(b, i) * 0.4 + k * 1.6, d = b.r * (3.2 - 3 * near0(k * (0.8 + 0.6 * rnd(b, i + 5)))), l = b.r * 0.7 * (1 - k * 0.4);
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
      dur: 1.05,
      start: function (b) { b.vr = (FX.rand() < 0.5 ? -1 : 1) * fr(1.6, 3); b.vy = Math.max(b.vy, 20) + 25; b.e1 = b.e2 = 0; },
      update: function (b, dt) {
        const u = b.t / b.dur, r = b.r; b.vy += 55 * dt;
        if (u > 0.85) return;
        const k = (list.length > CROWD ? 0.4 : 1) * [0.4, 0.7, 1][FX.q];
        b.e1 += 46 * k * Math.sqrt(r / 14) * dt;
        while (b.e1 >= 1) {   // Flammen schlagen nach hinten weg
          b.e1--;
          FX.part(FX.FLAME, b.x + fr(-r, r) * 0.65, b.y + fr(-r, r) * 0.65, -b.vx * 0.3 + fr(-14, 14), -b.vy * 0.3 + fr(-60, -20), fr(0.25, 0.5), { r0: r * 0.42, r1: r * 0.75, ramp: FX.FIRE, a: 0.32 * Math.min(1, 14 / r), g: -40, drag: 1 });
          if (FX.rand() < 0.5) FX.part(FX.EMBER, b.x, b.y, fr(-40, 40), fr(-50, 30), fr(0.5, 1), { g: 60, c: '#ffb03d', r0: 2, rot: fr(0, 6) });
        }
        b.e2 += 16 * k * dt;
        while (b.e2 >= 1) { b.e2--; FX.smoke(b.x + fr(-3, 3), b.y - r * 0.3, fr(-8, 8), fr(-20, -4), fr(0.6, 1), r * 0.35, r * 0.95, 0.42); }
      },
      draw: function (c, b, u) {
        const s = 1 - 0.35 * u, a = u < 0.7 ? 1 : (1 - u) / 0.3;
        c.globalCompositeOperation = 'lighter'; FX.glow(c, b.x, b.y, b.r * 1.7, '#ff5a1e', 0.5 * a); c.globalCompositeOperation = 'source-over';
        body(c, b, s); c.lineJoin = 'round';
        c.globalAlpha = a; c.fillStyle = mix(b.col, '#150a06', near0(0.45 + u * 2)); c.fill();
        c.strokeStyle = u < 0.12 ? '#fff6c8' : u < 0.45 ? '#ffb03d' : u < 0.75 ? '#ff5a1e' : '#8a2410'; c.lineWidth = 2.4; c.stroke();
        c.globalAlpha = a * (0.55 + 0.35 * Math.sin(b.t * 40)); c.strokeStyle = '#ff8a3d'; c.lineWidth = 1.5; cracks(c, b, s, near0(u * 3)); c.stroke();
      }
    },
    knall: {
      dur: 0.2,
      start: function (b) {
        const o = b.src;
        FX.boom(b.x, b.y, b.col, o.st, b.r, { fire: o.fire, ramp: o.fire ? FX.FIRE : null, barrel: o.barrel, ang: o.ang });
      },
      draw: function (c, b, u) {   // Zackenblitz: gefüllter Stern
        const R = b.r * (1.6 + 2.6 * Math.sqrt(u)), n = 9;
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
        for (let i = 0; i < 5; i++) FX.smoke(b.x + fr(-b.r, b.r) * 0.5, b.y + fr(-b.r, b.r) * 0.5, fr(-26, 26), fr(-20, 14), fr(0.6, 1), b.r * 0.4, b.r * 1.1, 0.4);
        if (list.length < CROWD) for (let i = 0; i < 8; i++) FX.part(FX.SHARD, b.x, b.y, fr(-150, 150), fr(-130, 150), fr(0.5, 0.9), { r0: fr(2, 4), c: '#c08a62', sh: 1, vr: fr(-8, 8), drag: 1.4, rot: fr(0, 6) });
      },
      draw: function (c, b, u) {
        const e = 1 - (1 - u) * (1 - u), a = Math.min(1, (1 - u) * 2.4), hot = u < 0.4 ? '#ffb27a' : '#b98a66';
        if (u < 0.3) { c.globalCompositeOperation = 'lighter'; FX.glow(c, b.x, b.y, b.r * 1.5, '#ff8a3d', 0.6 * (1 - u / 0.3)); c.globalCompositeOperation = 'source-over'; }
        drawParts(c, b, (b.r * 1.5 + 8) * e, b.spin * e, 1 - 0.3 * u, '#40291c', 1, hot, a, 1.5, false);
      }
    },
    mehrfach: {
      dur: 1,   // aus der Größe, siehe start
      start: function (b) {
        const r = b.r, boss = b.src.boss;
        b.num = boss ? 11 : Math.max(3, Math.min(8, Math.round((r - 11) / 2.4)));
        b.dur = boss ? 1.3 : 0.24 + 0.032 * (r - 9);
        if (list.length > CROWD) { b.num = Math.max(2, b.num >> 1); b.dur *= 0.7; }
        b.vr = fr(-0.25, 0.25); b.vx *= 0.5; b.vy = b.vy * 0.4 + 10; b.hit = 0;
        /* Orte: gleichmäßig aus den Feldern des Körpers, dann nach Weg sortiert */
        const cl = b.g.cells, m = cl.length / 2, at = [], step = m / b.num;
        for (let i = 0; i < b.num; i++) { const j = Math.min(m - 1, (i + FX.rand()) * step | 0) * 2; at.push([cl[j], cl[j + 1]]); }
        const w = b.src.weg;
        if (w === 'laengs') at.sort(function (p, q) { return p[1] - q[1]; });
        else if (w === 'seiten') at.sort(function (p, q) { return p[0] - q[0]; }).sort(function (p, q) { return Math.abs(q[0]) - Math.abs(p[0]); });
        else if (w === 'innen') at.sort(function (p, q) { return (q[0] * q[0] + q[1] * q[1]) - (p[0] * p[0] + p[1] * p[1]); });
        else for (let i = at.length - 1; i > 0; i--) { const j = FX.rand() * (i + 1) | 0, h = at[i]; at[i] = at[j]; at[j] = h; }
        b.at = at;
      },
      update: function (b) {
        while (b.n < b.num && b.t >= b.dur * Math.pow(b.n / b.num, 0.8)) {
          const p = b.at[b.n], boss = b.src.boss, cs = Math.cos(b.rot), sn = Math.sin(b.rot), x = b.x + (p[0] * cs - p[1] * sn) * b.s, y = b.y + (p[0] * sn + p[1] * cs) * b.s;
          b.n++; b.hit = 1;
          if (!boss && list.length > CROWD) { pop(x, y, b.n % 2 ? '#ffb03d' : b.col, b.r * 0.5); continue; }   // Gedränge: sparsame Fassung
          FX.boom(x, y, b.n % 2 ? '#ffb03d' : b.col, boss && b.n % 3 === 0 ? 2 : 1, boss ? 14 : Math.max(5, b.r * 0.28), { quiet: true, fire: b.src.fire, shake: calm ? 0.1 : boss ? 6 : 2.5 });
        }
        if (b.t >= b.dur) finale(b.src, b);
      },
      draw: function (c, b, u) {
        const j = calm ? 0 : (0.5 + 1.8 * u) * (b.src.boss ? 1.6 : 1), x = b.x, y = b.y;
        b.x += Math.sin(b.t * 91) * j; b.y += Math.cos(b.t * 77) * j; b.hit = Math.max(0, b.hit - 0.12);
        c.globalCompositeOperation = 'lighter'; FX.glow(c, b.x, b.y, b.r * (1.3 + 0.5 * u), '#ff6a1e', 0.12 + 0.3 * u); c.globalCompositeOperation = 'source-over';
        body(c, b, 1); c.lineJoin = 'round';   // dunkler, toter Rumpf ohne Neonkante
        c.globalAlpha = 0.95; c.fillStyle = mix(b.col, '#0a0a12', 0.8); c.fill();
        c.globalAlpha = 0.55 + 0.4 * b.hit; c.strokeStyle = b.hit > 0.5 ? '#ffe9b0' : mix(b.col, '#3a1a10', 0.45); c.lineWidth = 2; c.stroke();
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
        if (b.t > b.dur * 0.6 || list.length > CROWD) return;
        b.e1 += 34 * [0.3, 0.6, 1][FX.q] * dt;
        while (b.e1 >= 1) { b.e1--; const a = fr(0, TAU), d = (b.r * 1.9 + 24) * (1 - Math.pow(1 - b.t / b.dur, 2.4)) * fr(0.7, 1.1) + b.r * 0.4; FX.part(FX.FLAME, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, 0, -10, 0.4, { r0: 5, r1: 2, ramp: FX.FIRE, a: 0.5 }); }
      },
      draw: function (c, b, u) {
        const e = 1 - Math.pow(1 - u, 2.4), a = Math.min(1, (1 - u) * 2);
        drawParts(c, b, (b.r * 1.9 + 24) * e, b.spin * e, 1 - 0.25 * u, mix(b.col, '#0b0d18', 0.72), 0.95, u < 0.35 ? '#ffd24d' : u < 0.65 ? '#ff7a2e' : mix(b.col, '#3a1a10', 0.4), a, b.src.boss ? 2.2 : 1.7, false);
      }
    }
  };
  /* Kleine Explosion der Kette, wenn viele zugleich sterben: Blitz, Ring, sechs Funken. */
  function pop(x, y, col, r) {
    FX.part(FX.GLOW, x, y, 0, 0, 0.14, { r0: r * 0.8, r1: r * 1.6, ramp: FX.WHITE });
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
    if (b && src.fin === 'implodieren') { add('implodieren', src, { big: true }); return; }
    if (boss) {
      FX.boom(x, y, col, 4, 36, { ringMax: 420, flash: 0.08, shake: calm ? 0.1 : 14, stop: 0.12, chain: false });
      FX.ring(x, y, 300, '#ffffff', 0.6, { lw: 4 });
      for (let i = 0, n = [16, 32, 50][FX.q]; i < n; i++) { const a = fr(0, TAU), v = fr(150, 520); FX.part(FX.SPARK, x, y, Math.cos(a) * v, Math.sin(a) * v, fr(0.4, 1), { drag: 2.5, c: i % 3 ? col : '#ffffff', must: true }); }
    } else {   // quiet: ohne Bildblitz; der Knall eines einzelnen Gegners soll nicht das ganze Bild aufhellen
      FX.boom(x, y, col, list.length > CROWD ? Math.min(2, src.st) : src.st, src.r, { fire: src.fire, ramp: src.fire ? FX.FIRE : null, chain: false, quiet: true, shake: calm ? 0.1 : src.st * 2.5 });
      if (list.length <= CROWD) FX.stop(0.04);
    }
    if (src.fin && src.fin !== 'implodieren') add(src.fin, src);
    if (!src.fin || src.fin === 'verpuffen' || src.fin === 'implodieren') add('truemmer', src);
  }

  /* ---------- Aufruf aus dem Spiel ---------- */
  function die(e) {
    const m = entry(e.type, e.r), fire = e.burnT > 0, solid = e.def.solid, st = FX.stageOf(e.r);
    let art = m.art;
    if (fire && (art === 'verpuffen' || art === 'dematerialisieren')) art = 'ausbrennen';   // brennend gestorben: brennt aus
    const v = 0.55, src = { type: e.type, x: e.x, y: e.y, r: e.r, col: e.def.color, rot: e.rot || 0, s: 1, vx: clamp(e.mvx * v, 90), vy: clamp(e.mvy * v, 90),
      st: Math.min(4, solid === 'turret' ? 2 : fire ? st + 1 : st), fire: fire, boss: !!e.boss, barrel: solid === 'turret', ang: e.ang, fin: m.fin, weg: m.weg };
    if (solid === 'rock') { src.col = '#ffb27a'; src.s = e.r / geo(e.type, e.r).r; }
    if (art !== 'knall' && art !== 'mehrfach') shake(e.r >= 16 ? 3 : 2);
    if (!add(art, src) && e.boss) finale(src, 0);   // voll: der Boss bekommt trotzdem seinen Knall
  }
  FX.kill = function (e) { if (!FX.muted()) die(e); };
  FX.bossBoom = function (x, y, color, e) {
    if (!FX.muted()) die(e || { type: 'goliath', def: { color: color }, x: x, y: y, r: 46, boss: true });
  };

  FX.layer({
    update: function (dt) {
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        b.t += dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt; b.vx *= 1 - 0.8 * dt;
        if (b.k.update) b.k.update(b, dt);
      }
      if (list.length) list = list.filter(function (b) { return b.t < b.dur; });
    },
    body: function (c) {
      if (!list.length) return;
      for (const b of list) b.k.draw(c, b, Math.min(1, b.t / b.dur));
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
    clear: function () { list = []; }
  });

  FX.deaths = {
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
      for (const t of types.concat('unbekannt')) for (let k = 0; k < 2; k++) {
        const d = SP.ENEMIES[t] || SP.BOSSES[t] || { r: 25, color: '#ffffff' }, e = { type: t, def: d, r: d.r, x: 200, y: 300, burnT: k, boss: !!SP.BOSSES[t] };
        FX.clear(); if (e.boss) FX.bossBoom(e.x, e.y, d.color, e); else FX.kill(e);
        if (list.length) drawn++;
        for (let i = 0; i < 260; i++) { FX.update(1 / 60); if (i % 6 === 0) FX.drawBodies(c); }
        if (list.length) drawn = -999;
      }
      FX.clear(); FX.quality(0); for (let i = 0; i < 60; i++) FX.kill({ type: 'brutschiff', def: SP.ENEMIES.brutschiff, r: 24, x: 200, y: 300, burnT: 0 });
      const n = list.length; FX.clear(); FX.quality(q); SP.rng = rng; Math.random = mr;
      ok('Todesarten: jede läuft durch und endet, ohne Zufall des Spiels; Obergrenze hält', drawn === (types.length + 1) * 2 && calls === 0 && n === CAP[0]);
    }
  };
})();
