/* Gestalt der Nyx: schwarzer Jäger mit nach vorn gepfeilten Schwingen und giftgrünen Kanten, Bug nach unten (Regeln: js/game/rivale.js).
   Alle Waffen der Phase sitzen sichtbar am Schiff; die gerade feuert oder lädt, ist doppelt so groß. Ein dunkler Saum hält die Gestalt im eigenen Feuer lesbar. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, TAU = Math.PI * 2, B = SP.NYX, COL = B.farbe;
  const HALB = [0, 25, 2.6, 19, 4.4, 9, 9, 5, 19, 17, 22.5, 14, 17, -3, 9.5, -8, 12, -18, 6, -14, 3, -11, 0, -13], UMRISS = art.mir(HALB);
  art.part('nyx', 30, 32, function (c) {
    art.path(c, UMRISS); c.strokeStyle = '#03040b'; c.lineWidth = 7; c.globalAlpha = 0.9; c.stroke(); c.globalAlpha = 1;
    art.body(c, UMRISS, COL, [[[0, 25, 2.6, 19, 4.4, 9, 3, -11, 0, -13], 0.34], [[9, 5, 19, 17, 22.5, 14, 17, -3], 0.2], [[4.4, 9, 9, 5, 17, -3, 9.5, -8, 3, -11], 0.08], [[9.5, -8, 12, -18, 6, -14], 0.28]],
      [[4.4, 9, 3, -11], [9, 5, 17, -3], [9.5, -8, 3, -4]], { base: 0.05, lw: 1.9, edge: COL });
    c.strokeStyle = COL; c.lineWidth = 1.1; c.globalAlpha = 0.8; c.beginPath(); for (let s = -1; s <= 1; s += 2) { c.moveTo(s * 7.5, 2); c.lineTo(s * 17.5, 11.5); } c.stroke(); c.globalAlpha = 1;
    art.path(c, [0, 17, 2, 11, 1.5, 4, 0, 1, -1.5, 4, -2, 11]); c.fillStyle = '#f4ffd8'; c.fill(); c.strokeStyle = COL; c.lineWidth = 0.9; c.stroke();   // Kanzel: heller Schlitz
  });
  art.plume('fl-nyx', COL);

  function waffen(c, e, a) {
    for (const m of e.mehr) {
      const an = m.k > 0 || m.n > 0, k = an ? 1.25 + 0.2 * m.k : 0.62;
      c.globalAlpha = a * (an ? 1 : 0.75); art.put(c, gfx.gunPart(m.w), m.mx / e.z, m.my / e.z, m.a, k, k, 0);
    }
    c.globalAlpha = a;
  }
  function nyx(c, e, t, fl) {
    const S = SP.game.S, a = c.globalAlpha, ruhig = SP.game.sys.calm(), flink = Math.max(-1, Math.min(1, (e.vx || 0) / 330)); if (!e.mehr) return;
    if (e.tarn) {   // Flimmern: blasse Gestalt, dazu versetzte Abbilder und ein laufender Umriss. Nie ganz unsichtbar: Zielen soll sich lohnen
      const zuck = S.t - (e.flimmer || -9) < 0.12, n = ruhig ? 0 : 1, fl0 = 0.32 + n * 0.12 * Math.sin(t * 23) * Math.sin(t * 7.3) + (zuck ? 0.3 : 0);
      for (let i = 0; i < 2 * n; i++) { c.globalAlpha = a * 0.22; art.put(c, 'nyx', Math.sin(t * 31 + i * 2.4) * 6, Math.cos(t * 19 + i * 3.1) * 2.5, 0, 1, 1, 0); }
      c.globalAlpha = a * fl0; art.put(c, 'nyx', 0, 0, 0, 1, 1, 0);
      c.globalAlpha = a * (zuck ? 1 : 0.9); c.strokeStyle = zuck ? '#ffffff' : COL; c.lineWidth = 2.1; c.setLineDash([7, 5]); c.lineDashOffset = -n * t * 46; art.path(c, UMRISS); c.stroke(); c.setLineDash([]);
      c.globalAlpha = a; return;
    }
    if (e.dash > 0 && !ruhig) for (let i = 2; i > 0; i--) { c.globalAlpha = a * 0.16; art.put(c, 'nyx', -e.dashV * i * 13, 0, 0, 1, 1, 0); }
    c.globalAlpha = a; art.glow(c, 0, 0, 36, COL, 0.08);
    const schub = 0.75 + Math.min(0.5, Math.abs(e.vy || 0) / 500); art.flame(c, 'nyx', -5, -13, 0.7, schub, t); art.flame(c, 'nyx', 5, -13, 0.7, schub, t + 0.4);
    art.bank(c, 'nyx', flink, fl);
    waffen(c, e, a);
    const m = e.schwer;
    if (m && m.k > 0) {   // Aufladen: Ring in Waffenfarbe läuft voll, zuletzt weiß
      const fest = m.k > m.q.rast; c.strokeStyle = '#03040b'; c.globalAlpha = a * 0.7; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 39, 0, TAU); c.stroke();
      c.strokeStyle = fest ? '#ffffff' : m.w.color; c.globalAlpha = a; c.lineWidth = 3.4; c.beginPath(); c.arc(0, 0, 39, -TAU / 4, -TAU / 4 + TAU * m.k); c.stroke();
      art.glow(c, m.mx / e.z, m.my / e.z, 16 + 20 * m.k, m.w.color, 0.5 * m.k);
    }
    if (e.modus === 'offen' || e.modus === 'auf') {   // Fenster: glühender Kern, vier Klammern
      const q = ruhig ? 0.8 : 0.7 + 0.3 * Math.sin(t * 9); art.glow(c, 0, -3, 17, '#ff7a2e', 0.7 * q);
      c.globalAlpha = a * q; c.strokeStyle = '#ffffff'; c.lineWidth = 2.2; c.beginPath(); for (let i = 0; i < 4; i++) { const w = i * TAU / 4 + TAU / 8; c.moveTo(Math.cos(w - 0.32) * 36, Math.sin(w - 0.32) * 36); c.arc(0, 0, 36, w - 0.32, w + 0.32); } c.stroke();
    }
    c.globalAlpha = a;
  }
  art.enemy.nyx = art.boss.nyx = nyx;
})();
