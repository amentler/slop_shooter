/* Gegnergeschosse, angekündigte Strahlen, Lichtbögen, Fäden (S.ebeams) und die an Gegnern montierten Waffen.
   Lesbarkeit vor Schmuck: jedes Gegnergeschoss hat einen dunklen Saum, eine kräftige Farbkante und einen weißen Kern. Die Form
   verrät die Art: Pfeil = gezielt · Tropfen = Fächer und Vorhang · Kristall = schwere Wand · Ring = Sonar · Kugel = übrige.
   Gefahrenton: Jedes Gegnerprojektil ist pink bis magenta (GEFAHR, je Form ein Ton; Abstand zu den glutorangen Feuergeschossen des Spielers), nie golden, gelb oder orange – das ist Beute
   (beute.js). Geschosse aus Spielerwaffen behalten Form und Bewegung, bekommen aber den Gefahrenton und den feindlichen Rand;
   nur Flammen, Strahlen und Blitze behalten ihre Farbe. Prüfung: js/tests/zeichen.js.
   Angriffe mit Wirkung (Feld hit) tragen ein Zeichen in eigener Farbe (EFFECT): stoßend · betäubend · festhaltend · verlangsamend · Waffen aus ·
   Schild kurzgeschlossen · heranziehend (die letzten vier und einzelne Betäubungen: js/data/wirkung.js). */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, V = gfx.view, TAU = Math.PI * 2, FOE = '#ff2e86', DARK = '#03040b';
  const EFFECT = gfx.EFFECT = { push: '#ffffff', stun: '#c9a6ff', root: '#7fe9ff' }, WK = SP.WIRKUNG.arten; Object.keys(WK).forEach(function (k) { EFFECT[k] = WK[k].farbe; });
  const effectOf = function (h) { return !h ? null : h.wk ? SP.game.sys.wirkArt(h) : h.root ? 'root' : h.stun ? 'stun' : h.push ? 'push' : null; };

  /* ---------- Zwischenbilder der Geschosse (Farbe + Form), Spitze nach rechts, Grundradius 4,5 ---------- */
  const FORM = {
    kugel: function (c) { c.arc(0, 0, 4.9, -2.5, 2.5); c.lineTo(-9.5, 0); c.closePath(); },
    pfeil: function (c) { c.moveTo(10, 0); c.lineTo(-3, 5.2); c.lineTo(-7, 3); c.lineTo(-4.5, 0); c.lineTo(-7, -3); c.lineTo(-3, -5.2); c.closePath(); },
    tropfen: function (c) { c.moveTo(-10, 0); c.quadraticCurveTo(-3, 4.6, 1, 4.6); c.arc(1, 0, 4.6, Math.PI / 2, -Math.PI / 2, true); c.quadraticCurveTo(-3, -4.6, -10, 0); c.closePath(); },
    schwer: function (c) { c.moveTo(7.4, 0); c.lineTo(2, 5.8); c.lineTo(-7.4, 0); c.lineTo(-2, -5.8); c.closePath(); },
    ring: function (c) { c.arc(0, 0, 5.6, 0, TAU); }
  };
  const GEFAHR = gfx.GEFAHR = { kugel: '#ff3d94', pfeil: '#ff2e86', tropfen: '#ff4aa6', schwer: '#ff3dd0', ring: '#ff5ae0' }, HELL = '#ffd6e4', TIEF = '#c4185a';
  const seen = {};
  function shotPart(look, col) {
    const key = 'es-' + look + col;
    if (!seen[key]) {
      seen[key] = 1;
      art.part(key, 17, 17, function (c) {
        const f = function () { c.beginPath(); FORM[look](c); };
        const g = c.createRadialGradient(0, 0, 3, 0, 0, 16); g.addColorStop(0, col + '44'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(-17, -17, 34, 34);
        f(); c.strokeStyle = DARK; c.globalAlpha = 0.93; c.lineWidth = 7.2; c.stroke(); c.globalAlpha = 1;   // dunkler Saum: 4,5 : 1 auf jeder Kulisse (js/tests/welten.js)
        f(); c.fillStyle = look === 'ring' ? DARK : art.mix('#1a0410', col, 0.55); c.fill(); c.strokeStyle = col; c.lineWidth = 2.1; c.stroke();
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(look === 'tropfen' ? 1 : 0, 0, look === 'ring' ? 1.7 : 2.3, 0, TAU); c.fill();
      });
    }
    return key;
  }
  /* Zeichen der Wirkung um (x, y): push = Doppelwinkel voraus, stun = Blitzzacken, root und slow = Eiskristall, jam = Kreuz im Ring, short = zerbrochener Ring, hook = Widerhaken nach hinten */
  function mark(c, kind, x, y, r, a, t, zart) {
    c.strokeStyle = EFFECT[kind]; c.lineWidth = 1.8; c.globalAlpha = 0.95 * (zart || 1); c.beginPath();
    if (kind === 'push') for (let i = 0; i < 2; i++) { const d = r + 3 + i * 4.5, q = 0.62; c.moveTo(x + Math.cos(a - q) * d, y + Math.sin(a - q) * d); c.lineTo(x + Math.cos(a) * (d + 3), y + Math.sin(a) * (d + 3)); c.lineTo(x + Math.cos(a + q) * d, y + Math.sin(a + q) * d); }
    else if (kind === 'stun') { const n = 14, s = Math.floor(t * 18); for (let i = 0; i <= n; i++) { const w = i / n * TAU, d = r + (i % 2 ? 7 : 2.5) + (i + s) % 3; c.lineTo(x + Math.cos(w) * d, y + Math.sin(w) * d); } }
    else if (kind === 'jam') { const d = r + 6; for (let i = 0; i < 4; i++) { const w = TAU / 8 + i * TAU / 4; c.moveTo(x + Math.cos(w) * (r + 1), y + Math.sin(w) * (r + 1)); c.lineTo(x + Math.cos(w) * (d + 3), y + Math.sin(w) * (d + 3)); c.moveTo(x + Math.cos(w + 0.35) * d, y + Math.sin(w + 0.35) * d); c.arc(x, y, d, w + 0.35, w + TAU / 4 - 0.35); } }
    else if (kind === 'short') for (let i = 0; i < 3; i++) { const w = i * TAU / 3 + t * 2.2, d = r + 5; c.moveTo(x + Math.cos(w) * d, y + Math.sin(w) * d); c.arc(x, y, d, w, w + 1.35); c.lineTo(x + Math.cos(w + 1.5) * (d + 5), y + Math.sin(w + 1.5) * (d + 5)); c.lineTo(x + Math.cos(w + 1.65) * (d - 2), y + Math.sin(w + 1.65) * (d - 2)); }
    else if (kind === 'hook') for (let q = -1; q <= 1; q += 2) { const d = r + 9; c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); c.lineTo(x + Math.cos(a + q * 1.15) * (d - 1), y + Math.sin(a + q * 1.15) * (d - 1)); c.lineTo(x + Math.cos(a + q * 1.0) * (r + 2), y + Math.sin(a + q * 1.0) * (r + 2)); }
    else for (let i = 0; i < 6; i++) { const w = i * TAU / 6 + t * 0.8, d = r + 7; c.moveTo(x + Math.cos(w) * r, y + Math.sin(w) * r); c.lineTo(x + Math.cos(w) * d, y + Math.sin(w) * d); c.moveTo(x + Math.cos(w - 0.28) * (d + 1), y + Math.sin(w - 0.28) * (d + 1)); c.lineTo(x + Math.cos(w) * (d - 3), y + Math.sin(w) * (d - 3)); c.lineTo(x + Math.cos(w + 0.28) * (d + 1), y + Math.sin(w + 0.28) * (d + 1)); }
    c.stroke(); c.globalAlpha = 1;
  }
  gfx.shotPart = shotPart; Object.keys(GEFAHR).forEach(function (l) { shotPart(l, GEFAHR[l]); });   // sofort anmelden: gfx.vorrat zeichnet sie vor dem Flug
  gfx.drawEnemyShots = function (c, t) {
    const S = SP.game.S;
    const least = SP.SIZE.min.foeShot / V.cssScale / 11.9;   // Mindestgröße am Gerät (Kugel: 11,9 Einheiten Durchmesser bei Radius 4,5)
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    for (const b of S.eb) {
      if (b.arm) continue;
      if (b.wand) { gfx.wandSchuss(c, b, t); continue; }
      const look = b.look || (b.color === '#ff3d6e' ? 'kugel' : 'pfeil'), k = Math.max(least, b.r / 4.5) * (1 + 0.07 * Math.sin(t * 11 + b.x * 0.1));   // pulsiert
      art.put(c, shotPart(look, GEFAHR[look]), b.x, b.y, look === 'schwer' ? t * 5 + b.x * 0.05 : look === 'ring' ? 0 : Math.atan2(b.vy, b.vx), k, k, 0);
    }
    /* Geschosse aus Spielerwaffen */
    for (const b of S.eb) if (b.arm && b.form !== 'flame' && b.color !== FOE) { b.color = FOE; b.c2 = HELL; b.c3 = TIEF; b.rb = false; }
    c.fillStyle = DARK;
    for (const b of S.eb) if (b.arm && b.form !== 'flame') { c.globalAlpha = 0.9; c.beginPath(); c.arc(b.x, b.y, b.r + 6, 0, TAU); c.fill(); }
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const b of S.eb) if (b.arm) gfx.drawShot(c, b, t);
    c.globalCompositeOperation = 'source-over';
    for (const b of S.eb) if (b.arm) {
      if (b.form === 'flame') { const k = b.life / b.max; c.globalAlpha = 0.8 * k; c.strokeStyle = FOE; c.lineWidth = 1.4; c.beginPath(); c.arc(b.x, b.y, b.r + 1, 0, TAU); c.stroke(); continue; }
      c.globalAlpha = 1; c.strokeStyle = FOE; c.lineWidth = 1.8; c.beginPath(); c.arc(b.x, b.y, b.r + 3, 0, TAU); c.stroke();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(b.x, b.y, Math.max(1.8, b.r * 0.42), 0, TAU); c.fill();
    }
    c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; for (const b of S.eb) if (b.prall) { c.globalAlpha = 0.9; c.beginPath(); c.arc(b.x, b.y, b.r + 4.5, 0, TAU); c.stroke(); }   // abgeprallt: heller Saum
    for (const b of S.eb) if (b.hit) mark(c, effectOf(b.hit), b.x, b.y, b.r + 3, Math.atan2(b.vy, b.vx), t);
    c.globalAlpha = 1;
  };

  /* Deckkraft der Ansagen: Ein Boss mit def.zart zeigt sie blasser (nur Kronos) */
  const zartheit = function (e) { return e && e.def && e.def.zart || 1; };
  /* ---------- Strahlen und Linien ---------- */
  function line(c, b, w, off) { const ux = Math.cos(b.a), uy = Math.sin(b.a), ox = -uy * (off || 0), oy = ux * (off || 0); c.lineWidth = w; c.beginPath(); c.moveTo(b.x + ox, b.y + oy); c.lineTo(b.x + ux * b.len + ox, b.y + uy * b.len + oy); c.stroke(); }
  function zap(c, b, w, t, amp) {   // gezackter Lichtbogen
    const n = Math.max(3, Math.round(b.len / 13)), ux = Math.cos(b.a), uy = Math.sin(b.a); c.lineWidth = w; c.beginPath(); c.moveTo(b.x, b.y);
    for (let i = 1; i < n; i++) { const o = amp * Math.sin(i * 12.9 + Math.floor(t * 24) * 7.7) * (i % 2 ? 1 : -1), d = b.len * i / n; c.lineTo(b.x + ux * d - uy * o, b.y + uy * d + ux * o); }
    c.lineTo(b.x + ux * b.len, b.y + uy * b.len); c.stroke();
  }
  /* Stoßwelle eines Gegners: erst die ganze Fläche als Bogen mit laufender Füllung, zuletzt weiß blinkend, dann die Front mit feindlichem Rand */
  function sektor(c, f, r, kanten) {
    const n = Math.max(8, Math.ceil(r * f.arc / 14)), voll = f.arc > 6.2;
    c.beginPath(); if (kanten && !voll) c.moveTo(f.x, f.y);
    for (let i = 0; i <= n; i++) { const w = f.a + (i / n - 0.5) * f.arc, x = f.x + Math.cos(w) * r, y = f.y + Math.sin(w) * r; if (i || (kanten && !voll)) c.lineTo(x, y); else c.moveTo(x, y); }
    if (kanten && !voll) c.closePath();
    c.stroke();
  }
  function foeFront(c, f, t) {
    if (f.color !== FOE) { f.color = FOE; f.c2 = HELL; f.c3 = TIEF; f.rb = false; }   // Fronten sind Projektile: immer im Gefahrenton
    c.globalCompositeOperation = 'source-over'; c.lineCap = 'butt';
    const k = Math.min(1, f.t / f.warn);
    if (k < 1) {
      const last = k > SP.ARMS.lock, z = zartheit(f.src);
      c.strokeStyle = last ? '#ffffff' : FOE; c.globalAlpha = z * (last ? 0.65 + 0.35 * Math.sin(t * 34) : 0.6); c.lineWidth = last ? 1.9 : 1.4;
      if (!last) c.setLineDash([8, 7]); sektor(c, f, f.R, true); c.setLineDash([]);
      c.strokeStyle = FOE; c.lineWidth = 5; c.globalAlpha = z * (0.16 + 0.12 * k); for (let i = 1; i <= 3; i++) sektor(c, f, f.R * k * i / 3.2, false);
      if (f.hit) mark(c, effectOf(f.hit), f.x + Math.cos(f.a) * f.R * 0.6, f.y + Math.sin(f.a) * f.R * 0.6, 3, f.a, t, z);
      c.globalAlpha = 1; return;
    }
    const q = Math.max(0, 1 - f.out / 0.16);
    c.strokeStyle = DARK; c.globalAlpha = 0.5 * q; c.lineWidth = 14; sektor(c, f, f.r, false);
    c.globalCompositeOperation = 'lighter'; gfx.drawFront(c, f, t, f.a, q);
    c.globalCompositeOperation = 'source-over'; c.strokeStyle = FOE; c.globalAlpha = 0.95 * q; c.lineWidth = 2.4; sektor(c, f, f.r + 4, false);
    c.globalAlpha = 1;
  }
  /* Liegt wie die Ankündigungen über allen Effekten: in der Leuchtschicht zuletzt und deckend (ohne WebGL zuletzt auf c). */
  gfx.drawEnemyBeams = function (c, t) {
    c = gfx.leucht.stift(c);
    const S = SP.game.S;
    for (const f of S.efronts) foeFront(c, f, t);
    for (const b of S.ebeams) {
      const on = SP.game.sys.beamHot(b), k = Math.min(1, b.t / b.warn), ef = effectOf(b.hit);
      if (!on && b.stumm) continue;   // Mission mit ohneLinie: Das glühende Rohr sagt den Strahl an
      c.globalCompositeOperation = 'source-over'; c.lineCap = 'butt'; c.strokeStyle = b.color;
      if (!on) {   // Ankündigung: Bahn getönt, Randlinien laufen zusammen, zuletzt weiß blinkend
        const last = k > SP.ARMS.lock, z = zartheit(b.src);
        if (b.style === 'arc') { c.globalAlpha = z * (0.25 + 0.4 * k); c.setLineDash([3, 9]); line(c, b, 1.6); c.setLineDash([]); }
        else if (b.style === 'thread') { c.globalAlpha = z * (0.45 + 0.4 * k); c.setLineDash([6, 7]); c.lineDashOffset = -t * 20; line(c, b, 1.6); c.setLineDash([]); }
        else if (b.half < 2) { c.globalAlpha = z * (last ? 0.95 : 0.55); if (last) c.strokeStyle = '#ffffff'; else c.setLineDash([9, 7]); line(c, b, last ? 2 : 1.3); c.setLineDash([]); }
        else {
          c.globalAlpha = z * (0.07 + 0.15 * k); line(c, b, b.half * 2);
          c.globalAlpha = z * (last ? 0.6 + 0.4 * Math.sin(t * 34) : 0.55); if (last) c.strokeStyle = '#ffffff';
          const w = b.half * (2 - k); line(c, b, 1.3, w); line(c, b, 1.3, -w);
        }
        if (ef) for (let d = 26 + (t * 90) % 60; d < b.len && d < 900; d += 60) mark(c, ef, b.x + Math.cos(b.a) * d, b.y + Math.sin(b.a) * d, 1.5, b.a, t, z);   // Zeichen laufen die Bahn entlang
        c.globalAlpha = 1; continue;
      }
      if (b.rail) continue;   // Railgun: der Schuss selbst ist unsichtbar, es bleibt die Spur (S.rails)
      if (b.style === 'arc') { c.strokeStyle = DARK; c.globalAlpha = 0.5; line(c, b, 11); c.globalCompositeOperation = 'lighter'; c.strokeStyle = b.color; c.globalAlpha = 0.8; zap(c, b, 4.5, t, 6); c.strokeStyle = ef ? EFFECT[ef] : '#ffffff'; c.globalAlpha = 1; zap(c, b, 1.8, t + 0.3, 5); }
      else if (b.style === 'thread') { c.strokeStyle = DARK; c.globalAlpha = 0.5; line(c, b, 9); c.globalCompositeOperation = 'lighter'; c.strokeStyle = ef ? EFFECT[ef] : '#ff8a2e'; c.globalAlpha = 0.7 + 0.2 * Math.sin(t * 20); line(c, b, 5); c.strokeStyle = '#ffffff'; c.globalAlpha = 1; line(c, b, 1.8); }
      else {
        c.strokeStyle = DARK; c.globalAlpha = 0.55; line(c, b, b.half * 2 + 9);
        c.globalCompositeOperation = 'lighter'; const u = Math.max(0.05, Math.min(1, (b.warn + b.fire - b.t) / 0.15, (b.t - b.warn) / 0.06 + 0.3));
        gfx.drawBeam(c, { x: b.x, y: b.y, a: b.a, len: b.len, half: b.half * u, color: b.color, c2: b.w.c2, c3: b.w.c3, tg: b.w.tg, rb: b.w.rb }, t);
        c.globalCompositeOperation = 'source-over'; c.strokeStyle = FOE; c.globalAlpha = 0.95; line(c, b, 1.6, b.half + 2); line(c, b, 1.6, -b.half - 2);
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
  };

  /* ---------- Montierte Waffe ----------
     Gehäuse und Lauf in Waffenfarbe; die Laufform folgt den Zutaten wie bei den Geschossen. */
  function gunPart(w) {
    const key = 'gun-' + w.id;
    if (seen[key]) return key;
    seen[key] = 1;
    const g = w.tg, col = w.color, D = '#0c0f1c';
    art.part(key, 24, 11, function (c) {
      const tube = function (x, y, l, h, f) { c.fillStyle = f || D; c.fillRect(x, y - h / 2, l, h); c.strokeStyle = col; c.lineWidth = 1.2; c.strokeRect(x, y - h / 2, l, h); };
      if (g.gewehr) { tube(3, 0, 18, 3); tube(17, 0, 4, 5, col); }
      if (g.kanone) { tube(3, -2.9, 12, 2.8); tube(3, 2.9, 12, 2.8); }
      if (g.streu) { c.fillStyle = D; c.strokeStyle = col; c.lineWidth = 1.3; c.beginPath(); c.moveTo(3, -2.5); c.lineTo(14, -7.5); c.lineTo(14, 7.5); c.lineTo(3, 2.5); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(6, 0); c.lineTo(14, 0); c.stroke(); }
      if (g.licht) { c.fillStyle = col; c.beginPath(); c.moveTo(3, -3.4); c.lineTo(16, -1.2); c.lineTo(16, 1.2); c.lineTo(3, 3.4); c.closePath(); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(4, -0.8, 13, 1.6); }
      if (g.flamme) { c.fillStyle = D; c.strokeStyle = w.c3; c.lineWidth = 1.5; c.beginPath(); c.moveTo(3, -3); c.lineTo(9, -3); c.lineTo(15, -6); c.lineTo(15, 6); c.lineTo(9, 3); c.lineTo(3, 3); c.closePath(); c.fill(); c.stroke(); }
      if (g.blase) { c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); c.arc(12, 0, 5, 0, TAU); c.fillStyle = D; c.fill(); c.stroke(); art.lamp(c, 12, 0, 3.4, col); }
      if (g.welle) { c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(9, 0, 6.5, -1.3, 1.3); c.moveTo(16.2, -5.6); c.arc(8, 0, 10, -0.6, 0.6); c.stroke(); }
      if (g.stoss) { c.strokeStyle = col; c.lineWidth = 2.2; c.beginPath(); c.moveTo(3, 0); c.lineTo(9, 0); c.stroke(); c.beginPath(); c.arc(5, 0, 8, -0.95, 0.95); c.stroke(); c.beginPath(); c.arc(5, 0, 13, -0.75, 0.75); c.stroke(); }
      if (g.drohne) for (let s = -1; s <= 1; s += 2) { c.fillStyle = w.c2; c.beginPath(); c.moveTo(12, s * 5); c.lineTo(4, s * 2.4); c.lineTo(4, s * 7.8); c.closePath(); c.fill(); }
      if (g.lader) { c.strokeStyle = col; c.lineWidth = 2.6; c.beginPath(); c.arc(11, 0, 6.5, 0.5, TAU - 0.5); c.stroke(); }
      if (!Object.keys(g).length) tube(3, 0, 10, 4);
      c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * TAU / 6) * 6.4, Math.sin(i * TAU / 6) * 6.4); c.closePath(); c.fillStyle = art.tone('#8b93b8', 0.4); c.fill(); c.strokeStyle = '#e8ecff'; c.lineWidth = 1.3; c.stroke(); art.lamp(c, 0, 0, 4, col);
    });
    return key;
  }
  gfx.drawArm = function (c, e, t) {
    const m = e.arm, z = armZ(e);
    art.put(c, gunPart(m.w), e.x + m.mx, e.y + m.my, m.a, z, z, 0);
  };
  function armZ(e) { return (e.elite ? 1.25 : e.def.r < SP.ARMS.big ? 0.8 : 1.05) * SP.SIZE.foe; }
  /* Ankündigungen aller ladenden Gegnerwaffen: eigener Durchgang über den Effekten (render.js). Größe bleibt: Lesbarkeit. */
  gfx.drawArmTells = function (c, t) {
    c = gfx.leucht.stift(c);
    c.globalCompositeOperation = 'source-over'; c.lineCap = 'butt';
    for (const e of SP.game.S.enemies) { const m = e.boss ? e.sig : e.arm; if (m && m.k > 0 && e.y > -140) tell(c, e, t, m); if (e.mehr) for (const q of e.mehr) if (q.k > 0) tell(c, e, t, q); }   // mehr: Spiegelbild, Nyx
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  };
  function tell(c, e, t, m) {
    const z = armZ(e) * (e.boss ? 1.8 : 1), x = e.x + m.mx, y = e.y + m.my;
    const mx = x + Math.cos(m.a) * 17 * z, my = y + Math.sin(m.a) * 17 * z, k = m.k, r = (m.kind === 'charge' ? 7 : 4) + 9 * k, ef = effectOf(m.hit), col = m.kind === 'beam' || m.kind === 'flame' ? m.w.color : FOE;   // Ankündigung: Mündung lädt auf, Funken strömen ein
    art.glow(c, mx, my, r, col, 0.9); art.glow(c, mx, my, r * 0.45, '#ffffff', k);
    if (ef) mark(c, ef, mx, my, 5 + 5 * k, m.a, t);
    c.fillStyle = col === FOE ? HELL : m.w.c2; for (let i = 0; i < 4; i++) { const f = (t * 2.2 + i / 4) % 1, a = i * TAU / 4 + t * 2, d = 20 * (1 - f); c.globalAlpha = f * k; c.beginPath(); c.arc(mx + Math.cos(a) * d, my + Math.sin(a) * d, 1.5, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    if (SP.game.sys.ohneLinie(e, m)) return;   // Mission mit ohneLinie: Das stehende, glühende Rohr sagt den Schuss an (enemy-weapons.js)
    if (m.kind === 'aim' || m.kind === 'flame' || m.kind === 'charge') {   // Richtung ansagen: Linie bzw. Flammenkegel
      const lock = k > SP.ARMS.lock; c.strokeStyle = lock ? '#ffffff' : col; c.globalAlpha = lock ? 0.85 : 0.45; c.lineWidth = lock ? 1.8 : 1.2; if (!lock) c.setLineDash([7, 7]);
      const s = m.kind === 'flame' ? 0.3 : 0, L = m.kind === 'flame' ? 150 : m.kind === 'aim' || m.linie ? 900 : 130; c.beginPath();
      for (let q = -1; q <= 1; q += 2) { c.moveTo(mx, my); c.lineTo(mx + Math.cos(m.a + s * q) * L, my + Math.sin(m.a + s * q) * L); }
      c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    }
  }
  gfx.gunPart = gunPart; gfx.drawEffectMark = mark; gfx.FOE = FOE;
})();
