/* Gelände der Missionen 9 und 10 zeichnen (gfx.TER, Regeln: js/game/umfeld-end.js): Verfolgerbahn, Biss, Takt, Tor; dazu der dunkle
   Rand der Münzen in der Schwefelschlucht. Nur Flächen, Linien und Zwischenbilder (ARCHITEKTUR.md 2.12). */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, V = gfx.view, W = V.W, D = gfx.TER, T = SP.TERRAIN;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const ROT = '#ff5a78';
  const zeigen = function () { return SP.game.sys.ansage(null, T.takt.zeigen, 'voll'); };   // so lange vorher ist der nächste Takt zu sehen

  /* ---------- Verfolgerbahn: schmale Spur mit Winkeln, die nach oben laufen; ein Pfeil auf halber Höhe zeigt sie auch dann, wenn der Finger den unteren Rand verdeckt ---------- */
  D.renner = function () {};
  D.spur = function (c, b, t) {
    const H = V.H, k = Math.min(1, b.t / b.warn), a = b.los ? Math.max(0, 1 - (b.t - b.warn) * 2) : 1, h = T.renner.halb;
    c.globalAlpha = (0.08 + 0.12 * k) * a; c.fillStyle = ROT; c.fillRect(b.x - h, H * 0.38, h * 2, H * 0.62);
    c.strokeStyle = ROT; c.lineWidth = 1.5; c.globalAlpha = (0.35 + 0.5 * k) * a; c.setLineDash([10, 8]); c.lineDashOffset = t * 90;
    c.beginPath(); c.moveTo(b.x - h, H); c.lineTo(b.x - h, H * 0.38); c.moveTo(b.x + h, H); c.lineTo(b.x + h, H * 0.38); c.stroke(); c.setLineDash([]);
    c.lineWidth = 3.2; c.strokeStyle = '#ffd6de'; c.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const u = (t * 1.6 + i / 4) % 1, y = H - 16 - u * 150; c.globalAlpha = (1 - u) * a; c.beginPath(); c.moveTo(b.x - 11, y + 9); c.lineTo(b.x, y); c.lineTo(b.x + 11, y + 9); c.stroke(); }
    const p = 0.75 + 0.25 * Math.sin(t * 16), y = H * 0.48 - 7 * k; c.globalAlpha = p * a; c.fillStyle = ROT; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(b.x, y - 17); c.lineTo(b.x + 16, y + 3); c.lineTo(b.x + 7, y + 3); c.lineTo(b.x + 7, y + 19); c.lineTo(b.x - 7, y + 19); c.lineTo(b.x - 7, y + 3); c.lineTo(b.x - 16, y + 3); c.closePath(); c.fill(); c.stroke(); c.lineJoin = 'miter';
    c.lineCap = 'butt'; c.globalAlpha = 1;
  };

  /* ---------- Biss: schraffierte Zone, dann eine Zahnreihe, die von unten zuschnappt ---------- */
  art.part('biss-zahn', 26, 62, function (c) {
    const p = [0, -58, 9, -18, 22, 58, -22, 58, -9, -18];
    art.body(c, p, '#b8c2dc', [[[0, -58, 9, -18, 22, 58, 0, 58], 0.75], [[0, -58, -9, -18, -22, 58, 0, 58], 0.35]], [[-14, 22, 14, 22]], { mirror: false, lw: 1.8, edge: '#ffffff' });
    c.strokeStyle = ROT; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, -18); c.lineTo(0, -58); c.lineTo(9, -18); c.stroke();
  });
  D.biss = function (c, b, t) {
    const H = V.H, w = b.warn, k = cap(b.t / w, 0, 1), zu = b.t - w, hoch = H - b.y;
    if (zu < 0) {
      const x0 = -((t * 34) % 28);
      c.globalAlpha = 0.1 + 0.16 * k; c.fillStyle = '#ff2e50'; c.fillRect(0, b.y, W, hoch);
      c.strokeStyle = ROT; c.globalAlpha = 0.25 + 0.3 * k; c.lineWidth = 4; c.beginPath(); for (let x = x0 - hoch; x < W; x += 56) { c.moveTo(x, H); c.lineTo(x + hoch, b.y); } c.stroke();
      c.strokeStyle = '#ffd6de'; c.lineWidth = 2.4; c.globalAlpha = 0.6 + 0.4 * Math.sin(t * (8 + 10 * k)); c.beginPath(); c.moveTo(0, b.y); c.lineTo(W, b.y); c.stroke();
      c.lineWidth = 3.4; c.lineCap = 'round'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = W * (i + 0.5) / 3, y = b.y + 34 + j * 13 - 5 * Math.sin(t * 9); c.beginPath(); c.moveTo(x - 12, y + 9); c.lineTo(x, y); c.lineTo(x + 12, y + 9); c.stroke(); } c.lineCap = 'butt';
    }
    const u = zu < 0 ? -0.86 + 0.16 * k * k : zu < 0.1 ? -0.7 + 1.7 * zu / 0.1 : zu < T.biss.dur ? 1 : 1 - (zu - T.biss.dur) / 0.45 * 1.9;   // Zähne lauern am Rand, schnellen hoch, sinken zurück
    c.globalAlpha = 1; const s = hoch / 116, y = H + hoch / 2 - (u + 0.86) / 1.86 * hoch;
    if (u > -0.86) for (let i = 0; i < 9; i++) art.put(c, 'biss-zahn', (i + 0.5) * W / 9, y + (i % 2 ? 12 : 0), 0, 1, s, 0);
    c.globalAlpha = 1;
  };

  /* ---------- Takt: vier Randlinien laufen bis zum Schlag zusammen und blitzen dann ---------- */
  D.takt = function (c, b) {
    const H = V.H, f = 1 - b.t / b.per, w = W * f / 2, h = H * f / 2, bl = Math.max(0, 1 - b.seit * 2.5);
    c.fillStyle = b.t < zeigen() ? '#ffffff' : '#5fd0c4'; c.globalAlpha = 0.35 + 0.5 * f;
    c.fillRect(0, 0, 2.5, h); c.fillRect(0, H - h, 2.5, h); c.fillRect(W - 2.5, 0, 2.5, h); c.fillRect(W - 2.5, H - h, 2.5, h); c.fillRect(0, H - 2.5, w, 2.5); c.fillRect(W - w, H - 2.5, w, 2.5);
    if (bl > 0) { c.globalAlpha = 0.7 * bl * SP.fx.blitzK(); c.fillStyle = '#c8fff6'; c.fillRect(0, 0, 7, H); c.fillRect(W - 7, 0, 7, H); c.fillRect(0, H - 7, W, 7); }
    /* springende Plattformen: 0,9 s vorher Pfeil und Umriss am Ziel */
    if (b.t < zeigen()) for (const q of SP.game.S.ter) if (q.hub && q.y > -30) {
      const x = q.x0 + (b.n % 2 ? 0 : q.hub), s = x > q.x ? 1 : -1; c.globalAlpha = 0.8; c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.setLineDash([7, 6]); c.strokeRect(x - q.w / 2, q.y - q.h / 2, q.w, q.h); c.setLineDash([]);
      c.lineWidth = 3; c.beginPath(); c.moveTo(q.x + s * (q.w / 2 + 6), q.y - 9); c.lineTo(q.x + s * (q.w / 2 + 15), q.y); c.lineTo(q.x + s * (q.w / 2 + 6), q.y + 9); c.stroke();
    }
    c.globalAlpha = 1;
  };

  /* ---------- Tor: zwei Wandstücke mit Zahnstange; die nächste Lücke ist vorher umrissen ---------- */
  art.part('tor', 214, 20, function (c) {   // rechtes Wandstück, Kante links bei -200
    const h = T.tor.h / 2, p = [-200, -h + 5, -194, -h, 214, -h, 214, h, -194, h, -200, h - 5];
    art.path(c, p); c.strokeStyle = '#5fd0c4'; c.globalAlpha = 0.2; c.lineWidth = 10; c.stroke(); c.globalAlpha = 1; c.fillStyle = '#0c1a20'; c.fill();
    c.fillStyle = '#23404a'; c.fillRect(-196, -h + 3, 410, 7); c.strokeStyle = '#a8efe6'; c.lineWidth = 1.8; art.path(c, p); c.stroke();
    c.strokeStyle = '#4f9a98'; c.lineWidth = 1.4; c.beginPath(); for (let x = -184; x < 214; x += 14) { c.moveTo(x, h - 1); c.lineTo(x + 3, h - 7); c.lineTo(x + 8, h - 7); c.lineTo(x + 11, h - 1); } c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-190, 0, 2.6, 0, 7); c.fill();
  });
  D.tor = function (c, b, t) {
    art.put(c, 'tor', b.x + b.w / 2 + 200, b.y, 0, 1, 1, 0); art.put(c, 'tor', b.x - b.w / 2 - 200, b.y, 0, -1, 1, 0);
    if (b.rest < zeigen() && b.k >= 1) {
      const x = b.spalten[(b.i + 1) % b.spalten.length] * W, s = x > b.x ? 1 : -1, a = 0.55 + 0.45 * Math.sin(t * 16);
      c.strokeStyle = '#b8ffd8'; c.lineWidth = 2; c.globalAlpha = a; c.setLineDash([8, 6]); c.strokeRect(x - b.w / 2, b.y - b.h / 2 - 3, b.w, b.h + 6); c.setLineDash([]);
      c.lineWidth = 3.2; for (let i = 0; i < 3; i++) { const q = b.x + s * (14 + i * 13); c.beginPath(); c.moveTo(q, b.y - 8); c.lineTo(q + s * 8, b.y); c.lineTo(q, b.y + 8); c.stroke(); }
    }
    c.globalAlpha = 1;
  };

  /* ---------- Münzen vor gelbem Grund: dunkler Hof mit weißem Ring (L.muenzrand) ---------- */
  art.part('muenzrand', 16, 16, function (c) {
    c.fillStyle = '#04060f'; c.globalAlpha = 0.8; c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill(); c.globalAlpha = 1; c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.stroke();
  });
  gfx.muenzrand = function (c, S, s) { for (const m of S.coins) { const k = SP.COINS.kinds[m.k].r * s * 1.45 / 13; art.put(c, 'muenzrand', m.x, m.y, 0, k, k, 0); } };
})();
