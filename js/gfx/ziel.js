/* Licht am getroffenen Gegner: Form, Farbe und Schäden bleiben unter Dauerfeuer erkennbar. Stellschrauben: SP.GLANZ.ziel (js/data/size.js).
   Einzelne Treffer blitzen weiß auf (FX.mark, FX.flashOf), schnelle Folgen und Dauerschaden glimmen ruhig am Rand in der Farbe der
   Waffe (FX.touch, gezeichnet in FX.body). Über Gegnern unter Beschuss nimmt gfx.clearTargets das Licht aller Effekte zurück.
   Anzeige-Merker am Gegner: flash, flK, flAt, hitAt (Aufblitzen) · beamEnd, beamCol, beamKeep (Rand) · last (Beschuss 0..1) · hb, hbT
   (Vorrat für Trefferfunken), kritAt. Messen: tools/groesse/ziel.html. */
(function () {
  'use strict';
  const SP = window.SP, FX = SP.fx, gfx = SP.gfx, Q = SP.GLANZ.ziel, DAUER = 0.1;

  /* Treffer mit Schaden d: weiß blitzt nur, was nach einer Pause kommt oder schwer ist – höchstens alle Q.takt Sekunden. */
  FX.mark = function (e, d, t) {
    const gap = t - (e.hitAt === undefined ? -9 : e.hitAt); e.hitAt = t;
    if (t - (e.flAt === undefined ? -9 : e.flAt) < Q.takt) return;
    if (gap >= Q.takt) e.flK = 1; else if (d >= e.maxhp * Q.schwer) e.flK = 0.5; else return;
    e.flAt = t; e.flash = DAUER;
  };
  FX.flashOf = function (e) { return e.flash > 0 ? Math.min(1, e.flash / DAUER) * (e.flK || 1) * (e.boss ? Q.boss : Q.blitz) : 0; };
  /* Rand in der Farbe der Waffe; bei mehreren Waffen wechselt die Farbe höchstens alle 0,5 s. */
  FX.touch = function (e, col, t) {
    if (!(e.beamEnd > t) || t > e.beamKeep) { e.beamCol = col; e.beamKeep = t + 0.5; }
    e.beamEnd = t + 0.25;
  };
  /* Darf dieser Treffer noch Funken und Licht zeigen? Vorrat je Gegner über alle Waffen zusammen. */
  FX.hitRoom = function (e, t) {
    e.hb = Math.min(4, (e.hb === undefined ? 4 : e.hb) + Math.max(0, t - (e.hbT || 0)) * Q.funken); e.hbT = t;
    if (e.hb < 1) return false;
    e.hb--; return true;
  };

  /* Nach allen eigenen Effekten: über beschossenen und brennenden Gegnern Licht wegnehmen. In der Leuchtschicht als Aussparung in ihrer
     Form, ohne WebGL durch erneutes Zeichnen (höchstens 8 Gegner). */
  gfx.clearTargets = function (c, t) {
    const S = SP.game.S, L = gfx.leucht, list = [];
    for (const e of S.enemies) {
      const on = e.beamEnd > t || e.burnT > 0 ? 1 : 0;
      if (!on && !(e.last > 0)) { e.lastT = t; continue; }
      const dt = Math.max(0, Math.min(0.1, t - (e.lastT === undefined ? t : e.lastT))); e.lastT = t;
      e.last = on ? Math.min(1, (e.last || 0) + dt / 0.12) : Math.max(0, e.last - dt / 0.35);
      if (e.last > 0 && !e.dead && e.y > -e.r) list.push(e);
    }
    if (!list.length) return;
    if (L.webgl()) {
      L.aussparen(function (q) {
        for (const e of list) {
          const a = Q.frei * e.last, s = gfx.SHAPES[e.type];
          if (e.hits && (!s || e.type === 'leviathan')) { for (const h of e.hits) FX.glow(q, e.x + h[0], e.y + h[1], h[2] * 1.45, '#ffffff', a); continue; }
          if (!e.boss) FX.glow(q, e.x, e.y, e.r * 1.5, '#ffffff', a * 0.6);
          q.globalAlpha = a; q.fillStyle = '#ffffff';
          if (e.def.solid || !s) { q.beginPath(); q.arc(e.x, e.y, e.r, 0, Math.PI * 2); } else gfx.poly(q, s, e.x, e.y, (e.z || 1) * (e.boss ? 1.02 : 1.08), e.rot || 0);
          q.fill();
        }
      }, true);
      return;
    }
    const op = c.globalCompositeOperation; list.sort(function (a, b) { return b.last - a.last; });
    for (const e of list.slice(0, 8)) {
      c.globalCompositeOperation = 'source-over';
      for (const h of e.hits || [[0, 0, e.r]]) FX.glow(c, e.x + h[0], e.y + h[1], h[2] * 1.35, '#03040b', Q.frei * e.last * 0.8);
      c.globalAlpha = Math.min(1, e.last * 1.1); gfx.drawEnemy(c, e, t); c.globalAlpha = 1;
    }
    c.globalCompositeOperation = op; c.lineCap = 'round';
  };
})();
