/* Einflüge ankündigen (Regeln: js/game/einfluege.js): Winkel am Rand, an der Stelle, an der gleich eine Gruppe hereinkommt. Die Bahnen
   von hinten zeichnet js/gfx/umfeld-end.js. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, V = gfx.view, W = V.W;
  /* Pfeil am Rand bei (x, y) nach innen (Winkel rot), Deckkraft a; s = -1 spiegelt ihn */
  function pfeil(c, x, y, s, rot, a, t) {
    c.save(); c.translate(x, y); c.scale(s, 1); c.rotate(rot);
    c.globalAlpha = 0.28 * a; c.fillStyle = '#ffb35a'; c.beginPath(); c.moveTo(-6, -26); c.lineTo(20, 0); c.lineTo(-6, 26); c.closePath(); c.fill();
    for (let i = 0; i < 3; i++) { const u = (t * 2.2 + i / 3) % 1, x = 8 + u * 34; c.globalAlpha = (1 - u) * a; c.strokeStyle = i % 2 ? '#ffd9a8' : '#ffb35a'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x - 7, -11); c.lineTo(x + 3, 0); c.lineTo(x - 7, 11); c.stroke(); }
    c.restore();
  }
  /* Einzelne Gegner der Wellen (und der Durchgänge von Echo), die gleich von der Seite oder von unten kommen; liest nur die Warteliste */
  function kommende(S) {
    const b = S.echo, l = b ? b.modus === 'flug' ? b.plan : [] : S.queue, t = b ? b.t : S.t, out = [];
    if (S.over || S.test) return out;
    for (let i = b ? b.pi : S.qi; i < l.length && l[i].t <= t + SP.RAMM.vor; i++) { const o = SP.game.sys.vonAussen(l[i].type, l[i].x); if (o && !out.some(function (q) { return Math.abs(q.x - o.x) + Math.abs(q.y - o.y) < 20; })) out.push(Object.assign(o, { rest: l[i].t - t })); }
    return out;
  }
  gfx.kommende = kommende;
  gfx.pfeile = function (c, S) {
    const l = kommende(S); if (!l.length) return; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const q of l) pfeil(c, q.x, q.y, 1, q.a, Math.min(1, (SP.RAMM.vor - q.rest) / 0.12), S.t);
    c.lineCap = 'butt'; c.lineJoin = 'miter'; c.globalAlpha = 1;
  };
  gfx.TER.einflug = function (c, b, t) {
    if (!b.liste || !b.warn || b.t > b.warn + 0.3) return;
    const a = Math.min(1, b.t / 0.12) * (b.t > b.warn ? 1 - (b.t - b.warn) / 0.3 : 1), auf = b.d.bahn === 'aufstieg' ? -1.2 : b.d.bahn === 'schraeg' ? 0.44 : 0;
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const s of [1, -1]) {
      const q = b.liste.filter(function (m) { return m.s === s; })[0]; if (!q) continue;
      pfeil(c, s > 0 ? 0 : W, q.y, s, auf, a, t);
    }
    c.lineCap = 'butt'; c.lineJoin = 'miter'; c.globalAlpha = 1;
  };
})();
