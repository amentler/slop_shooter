/* Gestalt von Fenris und Kronos (Verhalten: js/game/bosses-end.js) und der Gegner Hetzer, Zahnling und Welpe. Zwischenbilder über
   art.part; gezeichnet wird um den Ursprung in Grundmaßen, Bug nach unten. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, TAU = Math.PI * 2, B = art.boss, E = art.enemy;
  const mir = art.mir, body = art.body, path = art.path, tone = art.tone, glow = art.glow, lamp = art.lamp;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ====================== FENRIS – Wolfskopf-Jäger: zwei Kieferhälften, Augen, Rückenkamm, zwei lange Triebwerksschweife ====================== */
  const ST = '#aebbdc', RO = '#ff4a5e', FE = SP.BOSSES.fenris.color;
  art.plume('fl-fenris', '#ff7a5a'); art.plume('fl-welpe', '#ff9a6a'); art.plume('fl-hetzer', '#ff8a5a');
  art.part('fen-rumpf', 62, 84, function (c) {
    for (let s = -1; s <= 1; s += 2) {   // Ohren und Schulterflossen
      c.save(); c.scale(s, 1);
      body(c, [16, -8, 30, -30, 58, -62, 52, -24, 40, 4, 22, 14], ST, [[[16, -8, 30, -30, 58, -62, 38, -16], 0.85], [[38, -16, 58, -62, 52, -24, 40, 4, 22, 14], 0.35]], [[38, -16, 22, 14], [30, -30, 40, 4]], { mirror: false, lw: 1.8 });
      c.restore();
    }
    body(c, mir([0, 22, 16, 18, 26, 0, 24, -28, 15, -56, 8, -76, 0, -70]), ST, [[[0, 22, 16, 18, 26, 0, 10, -8, 0, -4], 0.8], [[26, 0, 24, -28, 9, -34, 10, -8], 0.5], [[24, -28, 15, -56, 8, -76, 0, -70, 0, -40, 9, -34], 0.28]], [[10, -8, 26, 0], [9, -34, 24, -28], [0, -4, 0, -70]], { lw: 2 });
    for (let i = 0; i < 4; i++) { c.fillStyle = tone(RO, 0.9 - i * 0.15); path(c, [0, -14 - i * 15, 5, -24 - i * 15, 0, -30 - i * 15, -5, -24 - i * 15]); c.fill(); c.strokeStyle = '#ffd6da'; c.lineWidth = 1; c.stroke(); }   // Rückenkamm
    art.dots(c, '#ffffff', [[20, -8], [18, -36], [46, -44]], 1.4);
  });
  art.part('fen-kiefer', 32, 46, function (c) {   // rechte Kieferhälfte, Gelenk im Ursprung, Zähne nach innen
    body(c, [-4, -8, 14, -10, 25, 4, 22, 24, 8, 42, 3, 40, 9, 22, 6, 10, -4, 6], ST, [[[-4, -8, 14, -10, 25, 4, 10, 6, -4, 6], 0.8], [[25, 4, 22, 24, 8, 42, 9, 22, 10, 6], 0.45]], [[10, 6, 25, 4], [9, 22, 22, 24]], { mirror: false, lw: 1.8 });
    c.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) { const y = 13 + i * 7, x = 7.5 - i * 0.6; path(c, [x + 1, y - 3, x - 7 + i, y + 2, x + 1.5, y + 4]); c.fill(); }
    c.fillStyle = '#0a0610'; path(c, [6, -3, 18, -6, 20, 0, 9, 3]); c.fill(); c.fillStyle = RO; path(c, [8, -2, 17, -4.5, 18, -0.5, 10, 1.5]); c.fill(); c.strokeStyle = '#ffd6da'; c.lineWidth = 1; c.stroke();   // Auge
  });
  B.fenris = function (c, e, t, fl) {
    const m = e.maul || 0, ph = e.phase || 1;
    c.save(); c.rotate(e.dreh || 0);
    for (let s = -1; s <= 1; s += 2) {
      const aus = ph > 2 && s > 0;   // in Phase 3 brennt ein Triebwerk
      art.flame(c, 'fenris', s * 12, -66, 1.1, aus ? 0.8 : 2.4 + 0.4 * Math.sin(t * 9 + s), t);
      if (aus) for (let i = 0; i < 4; i++) { const u = (t * 1.6 + i / 4) % 1; glow(c, 14 + Math.sin(i * 3 + t * 5) * 9, -62 - 46 * u, 9 * (1 - u) + 2, i % 2 ? '#ff7a2e' : RO, 0.8 * (1 - u)); }
    }
    if (m > 0) glow(c, 0, 40, 10 + 16 * m, RO, 0.85 * m);   // Glut im Rachen
    for (let s = -1; s <= 1; s += 2) { c.save(); c.scale(s, 1); c.translate(9, 14); c.rotate(-0.12 - 0.5 * m); art.put(c, 'fen-kiefer', 0, 0, 0, 1, 1, fl); glow(c, 13, -1.5, 5 + 3 * m, RO, 0.9); c.restore(); }
    art.put(c, 'fen-rumpf', 0, 0, 0, 1, 1, fl);
    if (ph > 1) { c.strokeStyle = '#ffb0a0'; c.lineWidth = 1.5; c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 13); c.beginPath(); c.moveTo(-22, -20); c.lineTo(-12, -12); c.lineTo(-17, -2); if (ph > 2) { c.moveTo(20, -44); c.lineTo(10, -36); c.lineTo(15, -24); c.lineTo(8, -14); } c.stroke(); c.globalAlpha = 1; }
    c.restore();
  };

  /* Welpe: der kleine Bruder, gedrungen, mit Schnappkiefer */
  gfx.SHAPES.welpe = mir([0, 16, 8, 14, 11, 2, 18, -14, 8, -8, 4, -15, 0, -12]);
  art.part('welpe', 22, 20, function (c) {
    body(c, gfx.SHAPES.welpe, ST, [[[0, 6, 8, 14, 11, 2, 0, -4], 0.8], [[11, 2, 18, -14, 8, -8], 0.5], [[0, -4, 11, 2, 8, -8, 4, -15, 0, -12], 0.25]], [[0, -4, 11, 2]], { lw: 1.6 });
    c.fillStyle = RO; path(c, [3, 1, 9, -1, 8, 3]); c.fill(); path(c, [-3, 1, -9, -1, -8, 3]); c.fill(); c.fillStyle = '#ffffff'; path(c, [2, 14, 4, 8, 6, 14]); c.fill(); path(c, [-2, 14, -4, 8, -6, 14]); c.fill();
  });
  E.welpe = function (c, e, t, fl, b) { art.flame(c, 'welpe', -5, -12, 0.6, 1.1, t); art.flame(c, 'welpe', 5, -12, 0.6, 1.1, t); if (e.maul) glow(c, 0, 14, 12, RO, 0.8); art.bank(c, 'welpe', b, fl); };

  /* Hetzer: flacher Keil mit langem Zwillingsrohr */
  const HE = SP.ENEMIES.hetzer.color;
  gfx.SHAPES.hetzer = mir([0, 20, 4, 6, 9, 2, 16, -12, 8, -9, 3, -14, 0, -12]);
  art.part('hetzer', 20, 24, function (c) {
    body(c, gfx.SHAPES.hetzer, HE, [[[0, 20, 4, 6, 9, 2, 0, -2], 0.9], [[9, 2, 16, -12, 8, -9, 0, -2], 0.45], [[0, -2, 8, -9, 3, -14, 0, -12], 0.2]], [[0, -2, 9, 2], [0, 20, 0, 4]], { lw: 1.6 });
    lamp(c, 0, -4, 3.4, '#ffd6c0');
  });
  E.hetzer = function (c, e, t, fl) { art.flame(c, 'hetzer', 0, -12, 0.8, 1.6, t); art.put(c, 'hetzer', 0, 0, 0, 1, 1, fl); if (e.ziel) glow(c, 0, 19, 3 + 8 * e.ziel, RO, e.ziel); };

  /* Zahnling: Zahnrad mit Auge */
  const ZA = SP.ENEMIES.zahnling.color;
  function rad(n, r, z, w) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, d = TAU / n; [[0, r], [w * d, r], [(w + 0.1) * d, r + z], [(0.9) * d, r + z]].forEach(function (q) { p.push(Math.cos(a + q[0]) * q[1], Math.sin(a + q[0]) * q[1]); }); } return p; }
  gfx.SHAPES.zahnling = rad(8, 12.5, 4.5, 0.42);
  art.part('zahnling', 20, 20, function (c) {
    body(c, gfx.SHAPES.zahnling, ZA, [[[0, 0, 17, 0, 12, 12, 0, 17], 0.7], [[0, 0, -17, 0, -12, -12, 0, -17], 0.2]], null, { mirror: false, lw: 1.6 });
    c.strokeStyle = tone(ZA, 0.9); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.stroke(); lamp(c, 0, 0, 5, RO);
  });
  E.zahnling = function (c, e, t, fl) { const k = e.bereit || 0; if (k > 0) glow(c, 0, 0, 10 + 14 * k, '#c8fff6', 0.7 * k); art.put(c, 'zahnling', 0, 0, 0, 1 + 0.1 * k, 1 + 0.1 * k, fl); };

  /* ====================== KRONOS – stehendes Zifferblatt: Zahnkranz, zwölf Stundenlampen, zwei Zeiger, Pendel, zuletzt das offene Herz ====================== */
  const PE = '#3f8f92', ME = '#c79a58';
  art.part('kro-kranz', 84, 84, function (c) {
    const p = rad(18, 66, 9, 0.45); path(c, p); c.strokeStyle = PE; c.globalAlpha = 0.25; c.lineWidth = 10; c.stroke(); c.globalAlpha = 1; c.fillStyle = tone(ME, 0.55); c.fill(); c.strokeStyle = '#f0d8b0'; c.lineWidth = 1.7; c.stroke();
    c.fillStyle = '#0b1418'; c.beginPath(); c.arc(0, 0, 59, 0, TAU); c.fill(); c.strokeStyle = tone(ME, 0.95); c.lineWidth = 3; c.stroke();
    c.fillStyle = tone(ME, 0.95); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; c.beginPath(); c.arc(Math.cos(a) * 64, Math.sin(a) * 64, 1.7, 0, TAU); c.fill(); }
  });
  art.part('kro-blatt', 60, 60, function (c) {
    c.fillStyle = '#123038'; c.beginPath(); c.arc(0, 0, 55, 0, TAU); c.fill(); c.fillStyle = '#1c4a52'; c.beginPath(); c.arc(0, 0, 55, Math.PI, TAU); c.fill(); c.strokeStyle = '#9fe8de'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 55, 0, TAU); c.stroke();
    c.strokeStyle = '#5fb8b0'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, r = i % 5 ? 50 : 46; c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * 53, Math.sin(a) * 53); } c.stroke();
    c.globalAlpha = 0.55; c.strokeStyle = ME; c.lineWidth = 2; [[-19, 14, 13], [18, 17, 10], [4, -23, 11]].forEach(function (q) { c.save(); c.translate(q[0], q[1]); path(c, rad(10, q[2] - 3, 4, 0.45)); c.stroke(); c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.stroke(); c.restore(); }); c.globalAlpha = 1;
  });
  art.part('kro-lang', 60, 10, function (c) { body(c, [54, 0, 30, 5, 0, 4, -14, 7, -14, -7, 0, -4, 30, -5], ME, [[[54, 0, 30, 5, 0, 4, 0, 0], 0.95], [[54, 0, 30, -5, 0, -4, 0, 0], 0.5]], null, { mirror: false, lw: 1.5, edge: '#fff2d8' }); });
  art.part('kro-kurz', 40, 12, function (c) { body(c, [32, 0, 20, 8, 12, 3, 0, 3, 0, -3, 12, -3, 20, -8], '#9fe8de', [[[32, 0, 20, 8, 12, 3, 0, 0], 0.9]], null, { mirror: false, lw: 1.4 }); });
  art.part('kro-pendel', 22, 62, function (c) {   // Aufhängung im Ursprung (oben)
    c.strokeStyle = tone(ME, 0.95); c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 38); c.stroke(); c.strokeStyle = '#fff2d8'; c.lineWidth = 1; c.stroke();
    c.fillStyle = tone(ME, 0.6); c.beginPath(); c.arc(0, 45, 14, 0, TAU); c.fill(); c.strokeStyle = '#fff2d8'; c.lineWidth = 1.8; c.stroke(); c.fillStyle = '#0b1418'; c.beginPath(); c.arc(0, 45, 7, 0, TAU); c.fill(); lamp(c, 0, 45, 5, '#9fe8de');
  });
  art.part('kro-herz', 30, 30, function (c) {
    const p = mir([0, 24, 12, 12, 21, -2, 17, -15, 7, -17, 0, -9]);
    body(c, p, RO, [[[0, 24, 12, 12, 21, -2, 6, -2, 0, 4], 0.9], [[21, -2, 17, -15, 7, -17, 0, -9, 6, -2], 0.6]], [[0, 4, 6, -2], [6, -2, 17, -15]], { lw: 2, edge: '#ffd6da' });
  });
  /* Sanduhr (Rücklauf): e.auf = klappt auf und dreht sich, e.sand = Anteil, der schon nach oben gelaufen ist; Sprünge im Glas nach ihrem Leben */
  const GLAS = [-17, -25, 17, -25, 16, -15, 3.2, -2, 3.2, 2, 16, 15, 17, 25, -17, 25, -16, 15, -3.2, 2, -3.2, -2, -16, -15];
  gfx.SHAPES.sanduhr = [-23, -32, 23, -32, 23, -25, 17, -24, 16, -14, 5, 0, 16, 14, 17, 24, 23, 25, 23, 32, -23, 32, -23, 25, -17, 24, -16, 14, -5, 0, -16, -14, -17, -24, -23, -25];
  art.part('sanduhr', 28, 36, function (c) {
    path(c, GLAS); c.fillStyle = 'rgba(16,48,60,.88)'; c.fill(); c.strokeStyle = '#d8fbff'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = tone(ME, 0.9); c.lineWidth = 3; c.beginPath(); for (let s = -1; s <= 1; s += 2) { c.moveTo(s * 20.5, -26); c.lineTo(s * 20.5, 26); } c.stroke();
    for (let s = -1; s <= 1; s += 2) { c.fillStyle = tone(ME, 0.75); c.fillRect(-24, s * 29 - 3.5, 48, 7); c.strokeStyle = '#fff2d8'; c.lineWidth = 1.5; c.strokeRect(-24, s * 29 - 3.5, 48, 7); }
  });
  const RISSE = [[-14, -20, -7, -13, -9, -8, -2, -4], [14, 22, 8, 15, 10, 10, 3, 5], [15, -19, 6, -15, 5, -8], [-15, 18, -8, 16, -5, 9, -9, 6]];
  E.sanduhr = function (c, e, t, fl) {
    const a = e.auf === undefined ? 1 : e.auf, s = e.sand || 0, w = a * a * (3 - 2 * a), k = 0.3 + 0.7 * Math.min(1, a * 1.8), hp = e.maxhp ? e.hp / e.maxhp : 1; let i;
    glow(c, 0, 0, 46 * k, '#ffd98a', 0.45 + 0.15 * Math.sin(t * 7));
    c.save(); c.scale(k, k); c.rotate(Math.PI * w); art.put(c, 'sanduhr', 0, 0, 0, 1, 1, fl);
    c.rotate(-Math.PI * w); c.globalAlpha = 1; c.fillStyle = '#ffd070';   // der Sand steht immer aufrecht: unten der Rest, oben, was schon hinaufgelaufen ist
    const u = 23 * (1 - s), o = 21 * s, b = function (y) { return y < 15 ? 2.6 + 11.5 * Math.max(0, y - 2) / 13 : 14.6; };
    if (u > 0.5) { c.beginPath(); c.moveTo(-14.6, 24); c.lineTo(14.6, 24); c.lineTo(b(24 - u), 24 - u); c.lineTo(-b(24 - u), 24 - u); c.closePath(); c.fill(); }
    if (o > 0.5) { const h = Math.min(22, 2 + o); c.beginPath(); c.moveTo(-2.4, -2); c.lineTo(2.4, -2); c.lineTo(b(h), -h); c.lineTo(-b(h), -h); c.closePath(); c.fill(); }
    if (s > 0 && s < 1) { c.fillStyle = '#fff4d0'; for (i = 0; i < 6; i++) { const y = 22 - ((t * 1.9 + i / 6) % 1) * 40; c.fillRect(-1.1 + Math.sin(i * 5 + t * 9) * 1.2, y, 2.2, 3.6); } }   // Körner steigen
    const n = hp > 0.98 ? 0 : hp > 0.72 ? 1 : hp > 0.48 ? 2 : hp > 0.24 ? 3 : 4;
    if (n) { c.strokeStyle = '#ffffff'; c.lineWidth = 1.7; c.beginPath(); for (i = 0; i < n; i++) { const q = RISSE[i]; c.moveTo(q[0], q[1]); for (let j = 2; j < q.length; j += 2) c.lineTo(q[j], q[j + 1]); } c.stroke(); }
    c.restore();
  };
  /* Noch einmal über dem eigenen Feuer, auf dunklem Hof: Sie ist das Ziel, das man treffen soll (wie die Raketen in kern.js) */
  gfx.drawSanduhr = function (c, S, t) {
    const e = S.rueck && S.rueck.uhr; if (!e || e.dead) return; const op = c.globalCompositeOperation; c.globalCompositeOperation = 'source-over';
    glow(c, e.x, e.y, 62 * e.z, '#03040b', 0.95); c.globalAlpha = 1; c.save(); c.translate(e.x, e.y); c.scale(e.z, e.z); E.sanduhr(c, e, t, 0.3 * SP.fx.flashOf(e)); c.restore();
    c.globalAlpha = 1; c.globalCompositeOperation = op; c.lineCap = 'round';
  };
  B.kronos = function (c, e, t, fl) {
    const ph = e.phase || 1, k = e.lade || 0, off = cap(ph - 1, 0, 4), m = SP.game.S ? SP.game.sys.takt() : null, puls = m ? Math.max(0, 1 - m.seit * 2.2) : 0;
    c.save(); c.translate(0, 52); c.rotate(e.pa || 0); art.put(c, 'kro-pendel', 0, 0, 0, 1, 1, fl); if (ph === 4) glow(c, 0, 45, 14 + 12 * k, '#b8ffd8', 0.5 + 0.5 * k); c.restore();
    const n = e.nr > 0 ? e.nr : 0; art.put(c, 'kro-kranz', 0, 0, (n + (m ? 1 - Math.pow(1 - cap(m.seit / 0.4, 0, 1), 3) : 0) + (e.zr || 0)) * TAU / 18, 1, 1, fl);
    art.put(c, 'kro-blatt', 0, 0, 0, 1, 1, fl);
    for (let i = 0; i < 12; i++) {   // je Phase verlöschen drei Stunden
      const a = -Math.PI / 2 + i / 12 * TAU, an = i >= off * 3, x = Math.cos(a) * 41, y = Math.sin(a) * 41;
      if (an) glow(c, x, y, 5 + 3 * puls + 4 * k, i % 3 ? '#9fe8de' : '#ffffff', 0.9); else { c.fillStyle = '#04080a'; c.beginPath(); c.arc(x, y, 3.4, 0, TAU); c.fill(); }
    }
    if (ph > 1) { c.strokeStyle = '#04080a'; c.lineWidth = 2.6; const R = [[-52, -14, -30, -8, -36, 6, -14, 12], [50, -20, 28, -12, 34, 2, 18, 8], [-20, 50, -14, 30, 0, 34, 6, 18], [14, -52, 10, -32, -4, -28, 2, -14]]; c.beginPath(); for (let i = 0; i < off; i++) { const q = R[i]; c.moveTo(q[0], q[1]); for (let j = 2; j < q.length; j += 2) c.lineTo(q[j], q[j + 1]); } c.stroke(); c.strokeStyle = '#c8fff6'; c.lineWidth = 0.9; c.globalAlpha = 0.7; c.stroke(); c.globalAlpha = 1; }
    if (ph > 4) { const s = 1 + 0.22 * puls + 0.03 * Math.sin(t * 9); glow(c, 0, 0, 40 + 14 * puls, RO, 0.8); art.put(c, 'kro-herz', 0, 0, 0, s, s, fl); }
    art.put(c, 'kro-kurz', 0, 0, -Math.PI / 2 + (n + (e.zr || 0)) * TAU / 12 * 1.5, 1, 1, fl); art.put(c, 'kro-lang', 0, 0, e.za === undefined ? -Math.PI / 2 : e.za, 1, 1, fl);
    glow(c, 0, 0, 7 + 5 * puls, '#ffffff', 0.95);
    if (e.strahl && e.strahl.t < e.strahl.sek) glow(c, Math.cos(e.za) * 52, Math.sin(e.za) * 52, 5 + 16 * e.strahl.t / e.strahl.sek, RO, 0.9);
    if (SP.game.S && SP.game.S.halt > 0 && ph === 2) { c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.globalAlpha = 0.8; c.beginPath(); c.arc(0, 0, 82, -Math.PI / 2, -Math.PI / 2 + TAU * SP.game.S.halt / e.def.halt); c.stroke(); c.globalAlpha = 1; }
    const r = SP.game.S && SP.game.S.rueck; if (r && r.st !== 'vor') { c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.globalAlpha = 0.8; c.beginPath(); c.arc(0, 0, 82, -Math.PI / 2, -Math.PI / 2 - TAU * (r.st === 'los' ? cap(1 - r.t / (r.bis + 0.2), 0, 1) : 1), true); c.stroke(); c.globalAlpha = 1; }   // Rücklauf: Bogen läuft gegen den Uhrzeigersinn ab
  };
})();
