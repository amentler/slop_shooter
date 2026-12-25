/* Ringsalven (Nova, m.wende): Der Ring öffnet sich rundum, nach wende Sekunden knickt jeder Schuss einmal auf den Gegner ein, der ihm am nächsten ist,
   und fliegt von da an gerade weiter. So trifft eine Nova auch einen einzelnen Gegner, statt dreiundzwanzig von vierundzwanzig Schüssen zu verlieren.
   Sie lenkt nicht: Wer ausweicht, entkommt. Ohne Gegner in weite px fliegt der Schuss geradeaus. Werte: SP.TRAITS.base.lader.nova. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys;
  sys.wenden = function (b) {
    const N = SP.TRAITS.base.lader.nova, sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy) * N.schub; let best = null, bd = N.weite * N.weite;
    b.wende = 0;
    for (const e of G.S.enemies) {
      if (e.dead || e.zu || e.y < 0 || (b.hit && b.hit.indexOf(e) >= 0)) continue;
      const dx = e.x - b.x, dy = e.y - b.y, d2 = sys.zielRang(e, dx * dx + dy * dy);
      if (d2 < bd) { bd = d2; best = e; }
    }
    if (!best) return;
    const t = Math.sqrt((best.x - b.x) * (best.x - b.x) + (best.y - b.y) * (best.y - b.y)) / sp, dx = best.x + (best.mvx || 0) * t - b.x, dy = best.y + (best.mvy || 0) * t - b.y, l = Math.sqrt(dx * dx + dy * dy) || 1;   // hält vor
    b.vx = dx / l * sp; b.vy = dy / l * sp;
    if (b.wave && !b.homing) { const f = l / sp; b.age = 0; b.takt = Math.max(1, Math.round(11 * f / Math.PI)) * Math.PI / f; }   // Pendler kreuzen ihre neue Mittellinie am Ziel
  };
})();
