/* Zustände der Gegner durch Eis und Elektro, Kettensprung und rohe Stoffe am Schiff. Werte: SP.ZUSTAND (balance.js).
   Felder am Gegner: coldT (kalt, Sekunden), chill (Kälte bis zum Einfrieren), haltT und haltBy ('eis' | 'blitz': festgehalten),
   iceImm und haltImm (so lange nicht wieder). S.funken = Lichtbögen fürs Zeichnen: { x1, y1, x2, y2, t, color }. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, Z = SP.ZUSTAND;
  const solid = function (e) { return !!e.def.solid; };

  function hold(e, secs, by) {
    if (e.dead || solid(e) || e.haltT > 0 || e.haltImm > 0) return;
    const b = e.boss ? Z.halt.boss : null;
    e.haltT = b ? Math.min(b.t, secs) : secs; e.haltBy = by; e.haltImm = e.haltT + (b ? b.immun : Z.halt.immun);
  }
  function chill(e, n, w) {   // w = Waffe, deren Kälte es ist (zerspringt ab Stufe 7, js/game/wild.js)
    if (e.dead || solid(e)) return;
    if (w) { e.eisW = w; e.eisG = 0; }
    e.coldT = Z.kalt.t;
    if (e.boss || e.iceImm > 0) return;
    e.chill = (e.chill || 0) + n;
    if (e.chill < Z.kalt.voll) return;
    e.chill = 0; e.haltT = Z.frost.t; e.haltBy = 'eis'; e.iceImm = Z.frost.t + Z.frost.immun;
  }
  /* Läuft je Gegner und Bild; liefert die Zeit, die für ihn vergeht (0 = steht still). */
  function flow(e, dt) {
    if (e.haltImm > 0) e.haltImm -= dt;
    if (e.iceImm > 0) e.iceImm -= dt;
    let k = 1;
    if (e.coldT > 0) { e.coldT -= dt; k = e.boss ? Z.kalt.boss : Z.kalt.slow; if (e.coldT <= 0) e.chill = 0; }
    if (e.haltT > 0) { e.haltT -= dt; k = e.boss ? Z.halt.boss.slow : 0; }
    return dt * k;
  }
  /* Springt von e auf n weitere Gegner, jeden höchstens einmal; d = Schaden des Treffers (Abnahme: SP.ZUSTAND.kette). Der Schaden fällt sofort,
     gezeigt wird die Kette Bogen für Bogen und nicht öfter als alle bild Sekunden – jede gezeigte dafür ganz. */
  function jump(e, d, n, color, not) {   // not = Liste der Gegner, die schon getroffen sind
    const S = G.S, R = Z.kette.reach + Z.kette.weiter * n, R2 = R * R, zeig = S.t >= (S.funkeT || 0), seen = not ? not.slice() : [e];
    let from = e; d *= Z.kette.dmg / Z.kette.sanft;
    for (let i = 0; i < n; i++) {
      let best = null, bd = R2;
      for (const o of S.enemies) {
        if (o.dead || o.y < -o.r || seen.indexOf(o) >= 0 || solid(o)) continue;
        const dx = o.x - from.x, dy = o.y - from.y, q = dx * dx + dy * dy;
        if (q < bd) { bd = q; best = o; }
      }
      if (!best) return;
      d *= Z.kette.sanft; if (zeig) { arc(from.x, from.y, best.x, best.y, color, i * Z.kette.folge); S.funkeT = S.t + Z.kette.bild; } seen.push(best); from = best;
      sys.damage(best, d, false);
    }
  }
  function arc(x1, y1, x2, y2, color, spaet) {
    const A = G.S.funken || (G.S.funken = []);
    if (A.length >= Z.kette.max) A.shift();
    A.push({ x1: x1, y1: y1, x2: x2, y2: y2, t: G.S.t + spaet, color: color });
  }
  /* Eis und Elektro eines Treffers; src = Geschoss oder Waffe. */
  function strike(src, e, d) {
    if (src.frost) chill(e, src.frost, src.w);
    if (src.hold) hold(e, src.hold, 'blitz');
    if (src.chain) jump(e, d, src.chain, src.color);
  }
  /* Rohstoff: wirkt nur auf Gegner, die das Schiff fast berühren. */
  function aura(w) {
    const S = G.S, p = S.p;
    for (const e of S.enemies) {
      if (e.dead || !sys.near(e, p.x, p.y, Z.aura)) continue;
      if (e.def.koloss) { sys.kolossAura(e, w); continue; }   // js/game/schleichflug.js
      sys.dot(e, w.dmg);
      if (w.burn && !e.dead) { e.burn = Math.max(e.burn, w.burn); e.burnT = 3; }
      if (w.frost && !e.dead && !solid(e)) e.coldT = Z.kalt.t;
    }
  }
  Object.assign(sys, { bogen: arc, hold: hold, chill: chill, flow: flow, jump: jump, strike: strike, aura: aura });
})();
