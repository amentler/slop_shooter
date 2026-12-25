/* Gestalt von Narziss und Janus (Verhalten: js/game/bosses-more.js) und der Gegner Ebenbild und Glutling. Zwischenbilder über
   art.part wie in boss-art.js und enemy-art.js; gezeichnet wird um den Ursprung in Grundmaßen. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, TAU = Math.PI * 2, B = art.boss, E = art.enemy;
  const mir = art.mir, body = art.body, path = art.path, tone = art.tone, mix = art.mix, glow = art.glow, lamp = art.lamp;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ====================== NARZISS – Standspiegel: runde Scheibe, geschwungener Halter, Scherbenkrone ====================== */
  const SI = '#cfe4f2', NA = SP.BOSSES.narziss.color;
  art.plume('fl-narziss', NA);
  art.part('nar-halter', 78, 74, function (c) {   // zwei Sichelarme mit Drehzapfen, unten zum Fuß verbunden
    for (let s = -1; s <= 1; s += 2) {
      c.save(); c.scale(s, 1);
      body(c, [52, -4, 63, -8, 72, -30, 64, -58, 73, -34, 76, -6, 70, 22, 54, 44, 30, 58, 12, 70, 0, 72, 0, 58, 22, 48, 44, 32, 58, 14], SI,
        [[[63, -8, 72, -30, 64, -58, 73, -34, 76, -6], 0.8], [[76, -6, 70, 22, 54, 44, 44, 32, 58, 14, 63, -8], 0.45], [[54, 44, 30, 58, 12, 70, 0, 72, 0, 58, 22, 48, 44, 32], 0.28]], [[63, -8, 76, -6], [54, 44, 44, 32], [22, 48, 30, 58]], { mirror: false, lw: 1.7 });
      c.fillStyle = tone(SI, 0.3); c.beginPath(); c.arc(56, 0, 7, 0, TAU); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.stroke(); c.beginPath(); c.moveTo(52, 0); c.lineTo(60, 0); c.stroke();
      c.restore();
    }
    body(c, mir([0, 74, 6, 66, 4, 56, 0, 54]), NA, [[[0, 74, 6, 66, 0, 62], 0.7]], null, { lw: 1.2 });
  });
  art.part('nar-krone', 44, 30, function (c) {   // fünf Scherben über der Scheibe
    [[0, 0, 26, 7], [15, 3, 20, 6], [29, 11, 14, 5]].forEach(function (q) {
      for (let s = q[0] ? -1 : 1; s <= 1; s += 2) { c.save(); c.translate(q[0] * s, 14 + q[1]); c.rotate(q[0] * s * 0.022); body(c, [0, -q[2] - 10, q[3], -4, q[3] * 0.5, 6, -q[3] * 0.5, 6, -q[3], -4], NA, [[[0, -q[2] - 10, q[3], -4, q[3] * 0.5, 6, 0, 4], 0.75], [[0, -q[2] - 10, -q[3], -4, -q[3] * 0.5, 6, 0, 4], 0.35]], null, { mirror: false, lw: 1.3 }); c.restore(); }
    });
  });
  art.part('nar-scheibe', 52, 52, function (c) {
    let g = c.createLinearGradient(-34, -38, 34, 40); g.addColorStop(0, '#24506a'); g.addColorStop(0.45, '#0a1c2a'); g.addColorStop(0.55, '#123248'); g.addColorStop(1, '#050d16');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 44, 0, TAU); c.fill();
    c.save(); c.clip(); c.globalAlpha = 0.16; c.fillStyle = '#dff6ff'; path(c, [-60, 10, 10, -60, 24, -60, -60, 24]); c.fill(); path(c, [-60, 34, 34, -60, 38, -60, -60, 38]); c.fill(); c.restore();
    c.strokeStyle = SI; c.globalAlpha = 0.2; c.lineWidth = 11; c.beginPath(); c.arc(0, 0, 45, 0, TAU); c.stroke(); c.globalAlpha = 1;
    c.strokeStyle = tone(SI, 0.7); c.lineWidth = 7; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.7; c.beginPath(); c.arc(0, 0, 48.5, 0, TAU); c.stroke(); c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 41.5, 0, TAU); c.stroke();
    c.fillStyle = '#ffffff'; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; c.beginPath(); c.arc(Math.cos(a) * 45, Math.sin(a) * 45, 1, 0, TAU); c.fill(); }
  });
  art.part('nar-zacke', 10, 7, function (c) { body(c, [9, 0, -7, 5, -4, 0, -7, -5], NA, [[[9, 0, -7, 5, -4, 0], 0.4], [[9, 0, -7, -5, -4, 0], 0.8]], null, { mirror: false, lw: 1.2 }); });
  const seen = {};
  function schiff(id) {   // Schiff des Spielers als vorab gerechnetes Bild
    const k = 'nar-schiff-' + id; if (!seen[k]) { seen[k] = 1; art.part(k, 42, 42, function (c) { gfx.werksfarbe = true; gfx.drawShip(c, id, 0, 0, 1.15, 0, 0); gfx.werksfarbe = false; }); } return k;
  }
  B.narziss = function (c, e, t, fl) {
    const S = SP.game.S, bild = e.type === 'ebenbild', ph = bild ? 2 : e.phase || 1, k = bild ? 0 : e.kern === undefined ? 1 : e.kern, lade = e.lade || 0, w = 1 - 0.13 * Math.abs(Math.sin(e.t * 0.9));
    if (bild) c.globalAlpha = 0.85;
    art.flame(c, 'narziss', -34, -46, 1, 1.3, t); art.flame(c, 'narziss', 34, -46, 1, 1.3, t);
    if (ph < 3) art.put(c, 'nar-halter', 0, 0, 0, 1, 1, fl);
    else for (let i = 0; i < 24; i++) {   // zerbrochener Rahmen: Zackenkranz; wo die Lücke liegt, fehlen sie
      const a = i / 24 * TAU + e.t * 0.25; if (e.luecke && Math.abs(Math.atan2(Math.sin(a - e.luecke.a), Math.cos(a - e.luecke.a))) < 0.56) continue;
      const r = 57 + 5 * lade; art.put(c, 'nar-zacke', Math.cos(a) * r, Math.sin(a) * r, a, 1 + 0.4 * lade, 1, fl);
    }
    if (ph < 3) art.put(c, 'nar-krone', 0, -58, 0, 1, 1, fl);
    art.put(c, 'nar-scheibe', 0, 0, 0, w, 1, fl);
    if (S && S.ship && S.p) {   // das Spiegelbild des eigenen Schiffs, seitenverkehrt und auf dem Kopf
      const a = c.globalAlpha; c.globalAlpha = a * (0.3 + 0.35 * lade) * (bild ? 0.6 : 1); art.put(c, schiff(S.shipId), cap((S.p.x - e.x) * -0.05, -14, 14), 2, 0, -w, -1, 0); c.globalAlpha = a;
    }
    if (ph > 1 && !bild) { c.strokeStyle = '#eafaff'; c.globalAlpha = 0.85; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-30, -30); c.lineTo(-12, -14); c.lineTo(-18, 4); c.lineTo(-4, 14); c.moveTo(-12, -14); c.lineTo(6, -22); if (ph > 2) { c.moveTo(32, -22); c.lineTo(14, -6); c.lineTo(22, 12); c.lineTo(8, 28); c.moveTo(14, -6); c.lineTo(-4, 14); c.lineTo(-10, 38); } c.stroke(); c.globalAlpha = 1; }
    if (k > 0.02) { glow(c, 0, 20, (9 + 9 * lade) * k, '#ffffff', 0.95 * k); glow(c, 0, 20, 24 * k, '#7fe3ff', 0.7 * k); }   // heller Kern: nur der echte trägt ihn
    else if (lade > 0) glow(c, 0, 20, 5 + 8 * lade, '#7fe3ff', 0.7 * lade);
    if (e.tausch) { c.strokeStyle = '#ffffff'; c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 20); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 53, 0, TAU); c.stroke(); }
    if (ph === 1 && e.platten) for (const b of e.platten) {   // Haltearme zu den beiden Platten
      const z = e.z || 1, x = (b.x - e.x) / z, y = (b.y - e.y) / z, s = Math.sign(x); c.strokeStyle = '#7fa8bc'; c.lineWidth = 3; c.globalAlpha = 0.8; c.beginPath(); c.moveTo(s * 72, -20); c.quadraticCurveTo(s * 98, -34, x, y); c.stroke();
    }
    c.globalAlpha = 1;
  };
  E.ebenbild = function (c, e, t, fl) { B.narziss(c, e, t, fl); };

  /* ====================== JANUS – zwei Halbmasken Rücken an Rücken: links lachende Glut, rechts weinendes Eis ====================== */
  const GL = '#ff6a2e', FR = '#7ad8ff';
  const HALB = [0, -50, -14, -52, -32, -44, -45, -24, -48, 0, -43, 22, -30, 40, -14, 52, 0, 58];
  function maske(c, glut) {
    const col = glut ? GL : FR, L = function (p, l, k) { return [p, l, k]; };
    if (glut) for (let i = 0; i < 4; i++) {   // Flammenhaar
      const q = [[-10, -50, -14, -78], [-24, -47, -36, -72], [-37, -36, -56, -54], [-46, -14, -68, -24]][i]; c.beginPath(); c.moveTo(q[0] + 9, q[1] - 2); c.quadraticCurveTo(q[2] + 12, q[3] + 14, q[2], q[3]); c.quadraticCurveTo(q[2] - 2, q[3] + 18, q[0] - 6, q[1] + 12); c.closePath();
      c.fillStyle = tone(i % 2 ? '#ffb03d' : GL, 0.9); c.fill(); c.strokeStyle = mix(GL, '#ffe0a0', 0.4); c.lineWidth = 1.4; c.stroke();
    } else [[-8, -50, -10, -80, 7], [-24, -46, -38, -74, 6], [-38, -34, -62, -50, 6], [-46, -8, -72, -14, 5], [-44, 16, -64, 24, 4]].forEach(function (q) {   // Eiskristalle
      const dx = q[2] - q[0], dy = q[3] - q[1], l = Math.sqrt(dx * dx + dy * dy), nx = -dy / l * q[4], ny = dx / l * q[4];
      path(c, [q[0] + nx, q[1] + ny, q[0] + dx * 0.6 + nx * 0.8, q[1] + dy * 0.6 + ny * 0.8, q[2], q[3], q[0] + dx * 0.6 - nx * 0.8, q[1] + dy * 0.6 - ny * 0.8, q[0] - nx, q[1] - ny]);
      c.fillStyle = tone(FR, 0.75); c.fill(); c.strokeStyle = '#e8fbff'; c.lineWidth = 1.3; c.stroke(); c.globalAlpha = 0.6; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.stroke(); c.globalAlpha = 1;
    });
    body(c, HALB, col, [L([0, -50, -14, -52, -32, -44, -24, -20, 0, -16], 0.62), L([-32, -44, -45, -24, -48, 0, -24, -20], 0.42), L([-24, -20, 0, -16, 0, 18, -20, 14, -48, 0], 0.5), L([-48, 0, -43, 22, -30, 40, -20, 14], 0.3), L([-20, 14, 0, 18, 0, 58, -14, 52, -30, 40], 0.4)],
      [[-32, -44, -24, -20], [-48, 0, -20, 14], [-30, 40, -20, 14]], { mirror: false, lw: 2.2 });
    c.fillStyle = '#07050a'; path(c, glut ? [-36, -10, -24, -20, -8, -10, -12, -4, -28, -3] : [-38, -4, -26, -13, -9, -13, -10, -5, -26, -2]); c.fill();   // Auge
    c.fillStyle = glut ? '#ffd27a' : '#dff6ff'; c.beginPath(); c.arc(-21, glut ? -9 : -7, 3.6, 0, TAU); c.fill();
    c.strokeStyle = '#07050a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); if (glut) { c.moveTo(-27, 22); c.quadraticCurveTo(-17, 39, 0, 38); } else { c.moveTo(-26, 40); c.quadraticCurveTo(-18, 27, 0, 28); } c.stroke();   // Mund: lacht, weint
    c.strokeStyle = glut ? '#ffb03d' : '#dff6ff'; c.lineWidth = 1.6; c.stroke();
    if (!glut) { c.fillStyle = '#e8fbff'; path(c, [-22, 0, -18, 10, -22, 16, -26, 10]); c.fill(); }
    else { c.strokeStyle = '#ffcf6a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-44, 4); c.lineTo(-34, 10); c.lineTo(-37, 20); c.lineTo(-27, 27); c.moveTo(-10, -48); c.lineTo(-15, -36); c.lineTo(-8, -28); c.stroke(); }
  }
  art.part('jan-glut', 76, 86, function (c) { maske(c, true); });
  art.part('jan-frost', 76, 86, function (c) { maske(c, false); });
  art.part('jan-kern', 14, 62, function (c) {   // Naht: Achse, um die er sich dreht
    body(c, mir([0, -58, 5, -50, 7, 0, 5, 50, 0, 60]), '#cbbdd8', [[[0, -58, 5, -50, 7, 0, 0, 0], 0.7], [[0, 0, 7, 0, 5, 50, 0, 60], 0.35]], [[0, -24, 6, -24], [0, 24, 6, 24]], { lw: 1.4 });
  });
  B.janus = function (c, e, t, fl) {
    const L = e.lade || [0, 0], z = e.z || 1, d = e.dreh === undefined ? 0 : e.dreh, q = e.zwei;
    const eye = function (s, x, y, i) { const k = L[i]; glow(c, x, y, 7 + 12 * k, i ? '#dff6ff' : '#ffc04d', 0.9); if (k > 0) glow(c, s * 24, 6, 20 + 30 * k, i ? FR : GL, 0.55 * k); };
    if (q) {   // entzweit: zwei einzelne Hälften, jede um ihre eigene Mitte
      const x = (q.x - e.x) / z, y = (q.y - e.y) / z, dl = Math.sqrt(x * x + y * y) || 1;
      if (dl < 170) { c.strokeStyle = '#e8d8ff'; c.lineWidth = 1.4; c.globalAlpha = 0.5 * (1 - dl / 200); c.beginPath(); c.moveTo(0, 0); for (let i = 1; i < 7; i++) c.lineTo(x * i / 7 - y / dl * 9 * Math.sin(t * 23 + i * 2.4), y * i / 7 + x / dl * 9 * Math.sin(t * 23 + i * 2.4)); c.lineTo(x, y); c.stroke(); c.globalAlpha = 1; }
      c.save(); c.rotate(0.12 * Math.sin(t * 1.3)); c.translate(23, 0); art.put(c, 'jan-glut', 0, 0, 0, 1, 1, fl); eye(-1, -21, -9, 0); c.restore();
      c.save(); c.translate(x, y); c.rotate(0.12 * Math.sin(t * 1.1 + 2)); c.translate(-23, 0); art.put(c, 'jan-frost', 0, 0, 0, -1, 1, fl); eye(1, 21, -7, 1); c.restore();
      return;
    }
    const s = 36 * -d, a = cap((52 + s) / 52, 0.08, 1.7), b = cap((52 - s) / 52, 0.08, 1.7);   // Drehung um die senkrechte Achse: die Naht wandert
    art.put(c, 'jan-glut', s, 0, 0, a, 1, fl); art.put(c, 'jan-frost', s, 0, 0, -b, 1, fl); art.put(c, 'jan-kern', s, 0, 0, 1, 1, fl);
    if (a > 0.5) eye(-1, s - 21 * a, -9, 0); if (b > 0.5) eye(1, s + 21 * b, -7, 1);
    if (e.phase > 1) { c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.globalAlpha = 0.7 + 0.3 * Math.sin(t * 13); c.beginPath(); c.moveTo(s, -56); c.lineTo(s + 5, -30); c.lineTo(s - 6, -8); c.lineTo(s + 6, 16); c.lineTo(s - 4, 36); c.lineTo(s, 58); c.stroke(); c.globalAlpha = 1; }
  };

  /* ====================== Ebenbild (Gegner): glatter Spiegelkristall in Schiffsform, Bug nach unten ====================== */
  const SPG = SP.ENEMIES.spiegler.color, GLU = SP.ENEMIES.glutling.color;
  art.plume('fl-spiegler', SPG); art.plume('fl-glutling', GLU);
  gfx.SHAPES.spiegler = mir([0, 17, 5, 4, 18, -6, 15, -13, 5, -9, 0, -14]);
  gfx.SHAPES.glutling = (function () { const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; p.push(Math.cos(a) * (i % 2 ? 10 : 13), Math.sin(a) * (i % 2 ? 10 : 13)); } return p; })();
  art.part('spiegler', 21, 20, function (c) {
    body(c, gfx.SHAPES.spiegler, SPG, [[[0, 17, 5, 4, 0, -2], 0.95], [[5, 4, 18, -6, 15, -13, 5, -9], 0.5], [[0, -2, 5, 4, 5, -9, 0, -14], 0.2]], [[5, 4, 5, -9], [5, -3, 16, -9]], { lw: 1.6, edge: '#f2fdff' });
    c.globalAlpha = 0.75; c.strokeStyle = '#ffffff'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-14, -5); c.lineTo(-6, -11); c.moveTo(6, 0); c.lineTo(14, -10); c.stroke(); c.globalAlpha = 1;
  });
  E.spiegler = function (c, e, t, fl, b) {
    const k = e.arm ? 0 : cap(1 - (e.fireT || 0) / 0.6, 0, 1);
    art.flame(c, 'spiegler', -8, -9, 0.6, 0.8, t); art.flame(c, 'spiegler', 8, -9, 0.6, 0.8, t); art.bank(c, 'spiegler', b, fl);
    if (k > 0) for (let s = -1; s <= 1; s += 2) glow(c, s * 8, 9, 3 + 6 * k, '#8fe6ff', k);
    c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.globalAlpha = 0.35 + 0.25 * Math.sin(t * 4 + (e.x0 || 0)); c.beginPath(); c.moveTo(0, 22); c.lineTo(0, 34); c.stroke(); c.globalAlpha = 1;
  };
  /* Glutling: brodelnder Schlackeklumpen mit glühenden Rissen */
  art.part('glutling', 17, 17, function (c) {
    const p = gfx.SHAPES.glutling; body(c, p, GLU, [[[0, 0, 13, 0, 8.1, 5.9, 4, 12.4], 0.25], [[0, 0, -8.1, -5.9, -4, -12.4, 3.1, -9.5], 0.7]], null, { mirror: false, lw: 1.6 });
    c.strokeStyle = '#ffd27a'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(-9, 2); c.lineTo(-3, -1); c.lineTo(0, 5); c.lineTo(6, 2); c.lineTo(9, 5); c.moveTo(-3, -1); c.lineTo(-1, -8); c.moveTo(0, 5); c.lineTo(-3, 10); c.stroke();
    lamp(c, 0, 1, 5.5, '#ffb03d');
  });
  E.glutling = function (c, e, t, fl) {
    glow(c, 0, 0, 19 + 3 * Math.sin(t * 7 + (e.x0 || 0)), GLU, 0.5); art.put(c, 'glutling', 0, 0, e.t * 0.8, 1 + 0.05 * Math.sin(e.t * 9), 1 - 0.05 * Math.sin(e.t * 9), fl);
    for (let i = 0; i < 3; i++) { const u = (t * 1.3 + i / 3) % 1; glow(c, Math.sin(i * 2.4 + t) * 7, -8 - 18 * u, 3.5 * (1 - u) + 1, '#ffb03d', 0.8 * (1 - u)); }
  };
})();
