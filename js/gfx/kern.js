/* Kernschmelze zeichnen (Regeln: js/game/kern.js): Wände und Inseln des Kraftwerks, Rohre der Gabelungen, Schranken, Geschütze, Trümmer.
   Werfer und Rohre unterscheiden sich in Form und Bewegung, nicht nur in der Farbe: Raketenwerfer sind breite Kästen auf einem Drehkranz, die sich
   wiegen und vor dem Start ihre Klappe öffnen; Rohrgeschütze sind schmale Läufe auf flachem Sockel und stehen still. Ventile sind blaue Handräder.
   Die Wände wechseln mit der Hitze von Stahlblau über Orange nach Rot. Nur Linien und einfarbige Flächen; ändert nichts am Spielzustand. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, V = gfx.view, W = V.W, K = SP.KERN, TAU = Math.PI * 2, T = gfx.TER;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const glow = function (c, x, y, r, col, a) { const o = c.globalAlpha; SP.fx.glow(c, x, y, r, col, cap(a, 0, 1)); c.globalAlpha = o; };
  const stufe = function (h) { return Math.round(h * 12) / 12; };
  function ton(b) { const h = stufe(b.hitze); return h < K.mitte ? art.mix('#6d8fc4', '#ff9a4d', stufe(h / K.mitte * 0.6)) : art.mix('#d9905f', '#ff3b3b', stufe((h - K.mitte) / (1 - K.mitte))); }

  /* Fläche zwischen zwei Kanten in Vierecken von Stützpunkt zu Stützpunkt; q = [[s, x0, x1], …] */
  function flaeche(c, b, q) {
    const Y = SP.game.sys.kernOrt;
    for (let i = 1; i < q.length; i++) { const y0 = Y(b, q[i - 1][0]), y1 = Y(b, q[i][0]); if (y1 > V.H + 5 || y0 < -5) continue; c.beginPath(); c.moveTo(q[i - 1][1], y0); c.lineTo(q[i][1], y1); c.lineTo(q[i][2], y1); c.lineTo(q[i - 1][2], y0); c.closePath(); c.fill(); }
  }
  function linie(c, b, q, k, dx) {   // Kante k (1 | 2) der sichtbaren Stützpunkte
    const Y = SP.game.sys.kernOrt; let da = false; c.beginPath();
    for (let i = 0; i < q.length; i++) { const vor = i && Y(b, q[i - 1][0]), y = Y(b, q[i][0]), nach = i + 1 < q.length ? Y(b, q[i + 1][0]) : y; if ((i && y > V.H + 5 && nach > V.H + 5) || (y < -5 && (!i || vor < -5))) continue; if (da) c.lineTo(q[i][k] + dx, y); else { c.moveTo(q[i][k] + dx, y); da = true; } }
    if (da) c.stroke();
  }
  T.anlage = function (c, b, t) {
    const S = SP.game.S, sys = SP.game.sys, col = ton(b), links = b.wand.map(function (q) { return [q[0], -14, q[1]]; }), rechts = b.wand.map(function (q) { return [q[0], q[2], W + 14]; }), Y = sys.kernOrt;
    c.globalAlpha = 1; c.fillStyle = art.mix('#0a0e18', col, 0.12);
    flaeche(c, b, links); flaeche(c, b, rechts); b.inseln.forEach(function (q) { flaeche(c, b, q); });
    /* Platten: Fugen und Nieten, wandern mit der Strecke */
    const von = Math.max(0, Math.floor((b.s - V.H - 50) / 46)), bis = Math.floor((b.s + 10) / 46), niet = [];
    c.strokeStyle = col; c.lineWidth = 1; c.globalAlpha = 0.26; c.beginPath();
    for (let i = von; i <= bis; i++) {
      const s = i * 46, q = sys.kernAn(b, s), y = Y(b, s);
      if (q[0] > 4) { c.moveTo(-4, y + 9); c.lineTo(q[0] - 9, y); if (i % 2 && q[0] > 60) { c.moveTo(q[0] - 34, y); c.lineTo(q[0] - 34, y - 46); } niet.push(q[0] - 14, y - 9); }
      if (q[1] < W - 4) { c.moveTo(W + 4, y + 9); c.lineTo(q[1] + 9, y); if (i % 2 === 0 && q[1] < W - 60) { c.moveTo(q[1] + 34, y); c.lineTo(q[1] + 34, y - 46); } niet.push(q[1] + 14, y - 9); }
      if (q[2] >= 0 && q[3] - q[2] > 24) { c.moveTo(q[2] + 8, y); c.lineTo(q[3] - 8, y); niet.push((q[2] + q[3]) / 2, y - 12); }
    }
    c.stroke(); c.globalAlpha = 0.5; c.fillStyle = col; for (let i = 0; i < niet.length; i += 2) c.fillRect(niet[i] - 1.5, niet[i + 1] - 1.5, 3, 3);
    /* Kanten: weiter Schein, klare Linie */
    c.lineJoin = 'round'; c.strokeStyle = col;
    const kanten = function () { linie(c, b, links, 2, 0); linie(c, b, rechts, 1, 0); b.inseln.forEach(function (q) { linie(c, b, q, 1, 0); linie(c, b, q, 2, 0); }); };
    c.globalAlpha = 0.16 + 0.2 * b.hitze; c.lineWidth = 9 + 5 * b.hitze; kanten(); c.globalAlpha = 1; c.lineWidth = 2; kanten();
    b.gabeln.forEach(function (g) { rohre(c, b, g, t); });
    for (const q of b.strahlen) schranke(c, b, q, t);
    for (const e of b.teile) if (e.type === 'w_tor') riegel(c, b, e);
    for (const q of b.dampf) for (let i = 0; i < 6; i++) { const k = cap(q.t * 1.4 - i * 0.12, 0, 1); if (k > 0 && k < 1) { c.globalAlpha = 0.4 * (1 - k); c.fillStyle = '#cfe9ff'; c.beginPath(); c.arc(q.x + q.a * (14 + 70 * k), Y(b, q.s) - 12 * k + Math.sin(i * 4) * 9, 4 + 13 * k, 0, TAU); c.fill(); } }
    /* Hitze: aus den Fugen quillt Dampf */
    if (b.hitze > K.mitte) for (let i = von; i <= bis; i += 4) { const s = i * 46 + 20, q = sys.kernAn(b, s), k = (t * 0.8 + i * 0.37) % 1, l = i % 8 === 0, x = l ? q[0] + 26 * k : q[1] - 26 * k; c.globalAlpha = (1 - k) * 0.45 * (b.hitze - K.mitte) / (1 - K.mitte); c.fillStyle = art.mix('#ffd9b8', col, 0.4); c.beginPath(); c.arc(x, Y(b, s) - 14 * k, 4 + 11 * k, 0, TAU); c.fill(); }
    if (b.flucht >= 0 && S.over !== 'win') { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) glow(c, 40 + 80 * i, V.H + 10 + 14 * Math.sin(t * 6 + i * 2), 110, i % 2 ? '#ff8a3d' : '#ff4d2e', 0.55); c.globalCompositeOperation = 'source-over'; }   // die Glut steigt nach
    for (const q of b.truemmer) if (q.t >= 0) { c.save(); c.translate(q.x, q.y); c.rotate(q.w + t * 4); const p = []; for (let i = 0; i < 6; i++) { const r = q.r * (i % 2 ? 0.8 : 1.15); p.push(Math.cos(i / 6 * TAU) * r, Math.sin(i / 6 * TAU) * r); } art.path(c, p); c.globalAlpha = 1; c.fillStyle = '#1a1210'; c.fill(); c.strokeStyle = '#ffb03d'; c.lineWidth = 2; c.stroke(); c.restore(); }
    if (b.blitz > 0) { c.globalAlpha = 0.4 * b.blitz * SP.fx.blitzK(); c.fillStyle = '#ff9a4d'; c.fillRect(0, 0, W, V.H); }
    else if (b.alarm > 0) { c.globalAlpha = 0.1 + 0.1 * SP.fx.blitzK() * Math.sin(t * 20); c.fillStyle = '#ff3b3b'; c.fillRect(0, 0, W, V.H); }
    c.globalAlpha = 1;
  };
  /* Rohre am Rand der Gänge: heiß = gezackt, rot, mit eilenden Marken · kühl = gerade Doppellinie, blau, mit ruhigen Marken */
  function rohre(c, b, g, t) {
    const sys = SP.game.sys, Y = sys.kernOrt; if (Y(b, g.bis) > V.H || Y(b, g.von) < 0) return;
    for (let i = 0; i < 2; i++) {
      const heiss = (i === 0) === (g.heiss === 'l'), col = heiss ? '#ff5a3d' : '#5aa8ff', z = heiss ? 11 : 22, n = Math.floor((g.bis - g.von) / z);
      c.strokeStyle = col; c.lineWidth = heiss ? 2.4 : 1.6;
      for (let k = 0; k < (heiss ? 1 : 2); k++) {
        let da = false; c.beginPath(); c.globalAlpha = heiss ? 0.75 + 0.25 * Math.sin(t * 6) : 0.8;
        for (let j = 0; j <= n; j++) { const s = g.von + j * z, y = Y(b, s); if (y < -30 || y > V.H + 30) continue; const q = sys.kernAn(b, s), x = i ? q[1] + 8 + k * 5 + (heiss && j % 2 ? 5 : 0) : q[0] - 8 - k * 5 - (heiss && j % 2 ? 5 : 0); if (da) c.lineTo(x, y); else { c.moveTo(x, y); da = true; } }
        c.stroke();
      }
      c.fillStyle = heiss ? '#ffd27a' : '#dff0ff'; c.globalAlpha = 0.9;
      for (let j = 0; j < 8; j++) { const s = g.von + ((j * 90 + t * (heiss ? 170 : 45)) % (g.bis - g.von)), y = Y(b, s); if (y < 0 || y > V.H) continue; const q = sys.kernAn(b, s), x = i ? q[1] + 10 : q[0] - 10; c.beginPath(); if (heiss) { c.moveTo(x - 4, y + 5); c.lineTo(x, y - 5); c.lineTo(x + 4, y + 5); c.closePath(); } else c.arc(x, y, 3, 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
  }
  function riegel(c, b, e) { const q = SP.game.sys.kernAn(b, e.sK); [[q[0], e.x - 17], [e.x + 17, q[1]]].forEach(function (u) { c.globalAlpha = 1; c.fillStyle = '#2a2418'; c.strokeStyle = e.def.color; c.lineWidth = 2; c.beginPath(); c.rect(u[0], e.y - 7, u[1] - u[0], 14); c.fill(); c.stroke(); c.lineWidth = 3; c.globalAlpha = 0.6; c.beginPath(); for (let x = u[0] + 8; x < u[1] - 4; x += 14) { c.moveTo(x, e.y + 5); c.lineTo(x + 7, e.y - 5); } c.stroke(); }); c.globalAlpha = 1; }
  function schranke(c, b, q, t) {
    if (q.y === undefined || q.y < -10 || q.y > V.H + 10) return; const x0 = q.e.ein > 0 ? q.l + 18 : q.l, x1 = q.e.ein > 0 ? q.r : q.r - 18, gegen = q.e.ein > 0 ? q.r : q.l;
    c.fillStyle = '#2a2f40'; c.strokeStyle = '#8a93ac'; c.lineWidth = 1.5; c.globalAlpha = 1; c.beginPath(); c.rect(gegen - 6, q.y - 9, 12, 18); c.fill(); c.stroke();
    if (q.e.dead || q.an <= 0) return;
    c.strokeStyle = '#ff5a3d';
    if (q.an < 1) { c.globalAlpha = 0.35 + 0.5 * q.an; c.lineWidth = 1.5; c.setLineDash([6, 7]); c.beginPath(); c.moveTo(x0, q.y); c.lineTo(x1, q.y); c.stroke(); c.setLineDash([]); return; }
    c.globalAlpha = 0.3; c.lineWidth = 14; c.beginPath(); c.moveTo(x0, q.y); c.lineTo(x1, q.y); c.stroke(); c.globalAlpha = 1; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#fff0dc'; c.lineWidth = 1.8; c.beginPath(); for (let i = 0; i <= 10; i++) { const x = x0 + (x1 - x0) * i / 10, y = q.y + (i % 10 ? Math.sin(t * 40 + i * 2.1) * 2.5 : 0); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
  }

  /* ---------- Geschütze: Sockel zur Wand, Rohr nach e.ang ---------- */
  function sockel(c, e, r) {   // flach, vernietet, unbewegt
    const s = -e.ein; c.beginPath(); c.moveTo(s * 18, -r - 3); c.lineTo(s * 4, -r); c.lineTo(-s * 3, -r * 0.5); c.lineTo(-s * 3, r * 0.5); c.lineTo(s * 4, r); c.lineTo(s * 18, r + 3); c.closePath();
    c.fillStyle = '#343b4d'; c.globalAlpha = 1; c.fill(); c.strokeStyle = '#aab4cb'; c.lineWidth = 1.8; c.stroke();
  }
  function lauf(c, e, l, b, col, zwei) {
    c.save(); c.rotate(e.ang); c.fillStyle = '#1b2030'; c.strokeStyle = col; c.lineWidth = 1.8; c.globalAlpha = 1; const z = e.salve > 0 ? 4 : 0;
    (zwei ? [-b * 0.9, b * 0.9] : [0]).forEach(function (y) { c.beginPath(); c.rect(2, y - b / 2, l - z, b); c.fill(); c.stroke(); c.beginPath(); c.rect(l - 3 - z, y - b / 2 - 1.5, 5, b + 3); c.fill(); c.stroke(); });
    if (e.lade > 0) glow(c, l, 0, 5 + 12 * e.lade, col, 0.9 * e.lade); c.restore();
    c.beginPath(); c.arc(0, 0, b * 0.9 + 2, 0, TAU); c.fillStyle = '#1b2030'; c.fill(); c.strokeStyle = col; c.lineWidth = 1.8; c.stroke();
  }
  function blitz(c, r, fl) { if (fl > 0) { c.globalAlpha = Math.min(1, fl / 2); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.globalAlpha = 1; } }
  const E = art.enemy;
  E.w_rohr = function (c, e, t, fl) { sockel(c, e, 12); lauf(c, e, 25, 5, e.def.color); blitz(c, 12, fl); };
  E.w_doppel = function (c, e, t, fl) { sockel(c, e, 14); lauf(c, e, 23, 5, e.def.color, true); blitz(c, 13, fl); };
  E.w_wucht = function (c, e, t, fl) { sockel(c, e, 16); lauf(c, e, 28, 11, e.def.color); blitz(c, 15, fl); };
  E.w_quelle = function (c, e, t, fl) { sockel(c, e, 12); const col = e.def.color; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); for (let i = -1; i <= 1; i++) { c.moveTo(e.ein * (6 + 4 * i), -9); c.lineTo(e.ein * (6 + 4 * i), 9); } c.stroke(); glow(c, e.ein * 14, 0, 12, col, 0.6); blitz(c, 12, fl); };
  /* Kasten mit vier Raketen: wiegt sich, Warnlampe kreist; Klappe öffnet sich mit e.klappe */
  E.w_werfer = function (c, e, t, fl) {
    const col = e.def.color, k = e.klappe || 0, w = 0.16 * Math.sin(t * 2.6 + e.x0); if (!e.wirt) { c.strokeStyle = '#aab4cb'; c.lineWidth = 6; c.globalAlpha = 1; c.beginPath(); c.moveTo(-e.ein * 20, 0); c.lineTo(0, 0); c.stroke(); }
    glow(c, 0, 0, 30 + 18 * k, col, 0.35 + 0.5 * k); c.save(); c.rotate(w); c.globalAlpha = 1; c.fillStyle = '#2b1016'; c.strokeStyle = '#ffd2cc'; c.lineWidth = 2.2; c.beginPath(); c.rect(-20, -15, 40, 30); c.fill(); c.stroke();
    for (let i = 0; i < 4; i++) { const x = -13.5 + 9 * i; c.fillStyle = '#fff3ea'; c.beginPath(); c.moveTo(x, 13 + 5 * k); c.lineTo(x - 3.2, 6); c.lineTo(x - 3.2, -7); c.lineTo(x + 3.2, -7); c.lineTo(x + 3.2, 6); c.closePath(); c.fill(); c.fillStyle = col; c.fillRect(x - 3.2, -3, 6.4, 3); }
    c.fillStyle = col; if (k < 0.95) { c.fillRect(-19, -14, 38 * (1 - k) / 2, 28); c.fillRect(19 - 38 * (1 - k) / 2, -14, 38 * (1 - k) / 2, 28); }   // Klappe
    c.strokeStyle = '#ffd2cc'; c.lineWidth = 1.2; if (k < 0.5) { c.beginPath(); c.moveTo(0, -14); c.lineTo(0, 14); for (let i = -1; i <= 1; i += 2) { c.moveTo(i * 13, -8); c.lineTo(i * 6, 0); c.lineTo(i * 13, 8); } c.stroke(); }
    const a = t * 5; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(Math.cos(a) * 25, Math.sin(a) * 20, 2.6, 0, TAU); c.fill(); c.restore(); blitz(c, 18, fl);
  };
  E.w_rakete = function (c, e, t, fl) {
    c.save(); for (let i = 0; i < e.spur.length; i += 2) { const k = i / e.spur.length; c.globalAlpha = 0.5 * k; c.fillStyle = '#ffc9a0'; c.beginPath(); c.arc(e.spur[i] - e.x, e.spur[i + 1] - e.y, 1.5 + 3 * k, 0, TAU); c.fill(); }
    glow(c, 0, 0, 18, '#ff4d4d', 0.7); c.rotate(e.ang); glow(c, -10, 0, 9 + 3 * Math.sin(t * 40), '#ffd27a', 0.9); c.globalAlpha = 1; c.fillStyle = '#fff3ea'; c.strokeStyle = '#ff4d4d'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(11, 0); c.lineTo(4, 4); c.lineTo(-6, 4); c.lineTo(-10, 8); c.lineTo(-10, -8); c.lineTo(-6, -4); c.lineTo(4, -4); c.closePath(); c.fill(); c.stroke(); c.restore(); blitz(c, 6, fl);
  };
  /* Noch einmal über dem eigenen Feuer, auf dunklem Hof: Raketen muss man sehen, um sie abzuschießen oder ihnen auszuweichen */
  gfx.drawRaketen = function (c, S, t) {
    if (!S.kern) return; const op = c.globalCompositeOperation; c.globalCompositeOperation = 'source-over';
    for (const e of S.enemies) if (e.type === 'w_rakete' && !e.dead) { c.globalAlpha = 1; glow(c, e.x, e.y, 27, '#03040b', 0.95); c.globalAlpha = 1; gfx.drawEnemy(c, e, t); }
    c.globalAlpha = 1; c.globalCompositeOperation = op; c.lineCap = 'round';
  };
  E.w_tor = function (c, e, t, fl) {   // Schloss; die Riegel zeichnet das Gelände
    const col = e.def.color, k = 1 - e.hp / e.maxhp; glow(c, 0, 0, 34, col, 0.5 + 0.2 * Math.sin(t * 5)); c.globalAlpha = 1; c.fillStyle = '#2a2418'; c.strokeStyle = col; c.lineWidth = 2.6; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; if (i) c.lineTo(Math.cos(a) * 18, Math.sin(a) * 18); else c.moveTo(18, 0); } c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.arc(0, 0, 9, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - k)); c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.fill(); blitz(c, 17, fl);
  };
  E.w_ventil = function (c, e, t, fl) {
    const col = e.def.color; glow(c, 0, 0, 30, col, 0.35); c.save(); c.rotate(t * 0.8); c.strokeStyle = col; c.lineWidth = 3.4; c.globalAlpha = 1; c.fillStyle = '#0d1c30'; c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fill(); c.stroke();
    c.lineWidth = 2.6; c.beginPath(); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI; c.moveTo(Math.cos(a) * 14, Math.sin(a) * 14); c.lineTo(-Math.cos(a) * 14, -Math.sin(a) * 14); } c.stroke(); c.restore();
    c.fillStyle = '#eaf6ff'; c.beginPath(); c.moveTo(0, -7); c.quadraticCurveTo(6, 1, 0, 5); c.quadraticCurveTo(-6, 1, 0, -7); c.fill(); blitz(c, 14, fl);
  };
})();
