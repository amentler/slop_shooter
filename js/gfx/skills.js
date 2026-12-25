/* Bild der neuen Schiffsfähigkeiten: Fadenkreuze der Zielerfassung, Feldlinien des Magnetpulses, Blitze der Entladung,
   Ladeblitz des Co-Piloten. Aufruf aus render.js nach dem Schiff; ohne laufende Fähigkeit wird nichts gezeichnet. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, TAU = Math.PI * 2;
  gfx.drawSkill = function (c, S, t) {
    const p = S.p, col = S.ship.color;
    if (!S.arcs && (p.dead || (p.skill !== 'fokus' && p.skill !== 'magnet' && p.skill !== 'doppel'))) return;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = col;
    if (p.skill === 'fokus') {
      const end = Math.min(1, p.skillT / 0.6);
      S.enemies.filter(function (e) { return !e.dead && !e.tarn && e.y > 0; }).slice(0, 14).forEach(function (e) {
        const r = Math.min(e.r, 46) + 7, a = t * 1.6; c.globalAlpha = 0.75 * end; c.lineWidth = 1.6; c.beginPath();
        for (let i = 0; i < 4; i++) { const b = a + i * TAU / 4; c.moveTo(e.x + Math.cos(b) * r, e.y + Math.sin(b) * r); c.arc(e.x, e.y, r, b, b + 0.7); }
        c.stroke();
      });
      c.globalAlpha = 0.8 * end; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, 28, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, p.skillT) / SP.game.SKILLS.fokus.time); c.stroke();
    } else if (p.skill === 'magnet') {
      for (let i = 0; i < 4; i++) {   // Ringe laufen auf das Schiff zu
        const k = 1 - (t * 1.1 + i / 4) % 1, r = 26 + k * 150; c.globalAlpha = 0.5 * (1 - k); c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.stroke();
      }
    } else if (p.skill === 'doppel') {
      const k = 0.5 + 0.5 * Math.sin(t * 50); c.globalAlpha = 0.35 + 0.5 * k; c.fillStyle = '#ffffff';
      [-6, 6].forEach(function (x) { c.beginPath(); c.arc(p.x + x * SP.SIZE.ship, p.y - 2 * SP.SIZE.ship, 2 + 2 * k, 0, TAU); c.fill(); });
    }
    if (S.arcs) {
      const P = S.arcs.path, k = Math.max(0, S.arcs.t / SP.game.SKILLS.entladung.show);
      [[7, 0.28, col], [2.6, 0.95, col], [1.1, 1, '#ffffff']].forEach(function (l) {   // Schein, Farbe, weißer Kern
        c.lineWidth = l[0]; c.globalAlpha = l[1] * k; c.strokeStyle = l[2]; c.beginPath(); c.moveTo(P[0][0], P[0][1]);
        for (let i = 1; i < P.length; i++) {
          const a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.max(2, Math.round(Math.sqrt(dx * dx + dy * dy) / 16)), q = Math.sqrt(dx * dx + dy * dy) || 1;
          for (let j = 1; j < n; j++) { const w = Math.sin(j * 12.9 + i * 7.3 + Math.floor(t * 30) * 5.1) * 8; c.lineTo(a[0] + dx * j / n - dy / q * w, a[1] + dy * j / n + dx / q * w); }
          c.lineTo(b[0], b[1]);
        }
        c.stroke();
      });
    }
    c.restore();
  };
})();
