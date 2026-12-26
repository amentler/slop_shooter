/* Gegner und Schließtore (Tor: js/game/mech-schott.js, Werte: SP.MECH.schott.gegner): Niemand fliegt gegen ein Tor oder darüber hinweg. Wer auf eines zufliegt oder von ihm
   eingeholt wird, dreht rechtzeitig zur Öffnung. Ist sie zu oder schlösse sie sich, bevor er hindurch ist, wartet er davor und zieht mit dem Tor, bis sie aufgeht oder das Tor fort ist.
   Gilt für jeden Gegner nach seiner eigenen Bewegung, also auch für suchende, Kamikaze, Einflüge und Verfolger; ausgenommen sind Bosse, Wächter, Randgeschütze und alles,
   was am Gelände sitzt. Kein Zufall. Einflüge fragen vorher selbst nach dem Tor (js/game/einfluege.js). */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, W = SP.gfx.view.W, M = SP.MECH.schott, Q = M.gegner;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const frei = function (e) { const d = e.def; return !e.dead && !e.boss && !e.guard && !d.solid && !d.rand && !d.koloss && !e.host && !e.von; };
  /* Versatz samt der Punkte, von denen aus Bahnen rechnen (Pendeln, Paare, Halten vor dem Schiff) */
  function schieb(e, dx, dy) { e.x += dx; e.y += dy; if (e.x0 !== undefined) e.x0 += dx; if (e.vx0 !== undefined) e.vx0 += dx; if (e.cy !== undefined) e.cy += dy; }

  function lenke(b, e, dt) {
    const r = e.r + 3, nah = M.h / 2 + r, v0 = b.w.tempo; let q = b.wer.get(e), d = e.y - b.y;
    if (!q) b.wer.set(e, q = { s: d < 0 ? -1 : 1, f: cap(e.x / W, 0, 1), drin: false });   // s: auf welcher Seite des Tors er ist, f: Platz im Schwarm
    if (Math.abs(d) >= nah) { q.s = d < 0 ? -1 : 1; q.drin = false; }
    const rel = -q.s * ((e.mvy || 0) - v0), zeit = Math.max(0, Math.abs(d) - nah) / Math.max(1, rel), quer = 2 * nah / Math.max(Q.durch, rel);   // rel: so schnell nähert er sich
    if (!q.drin && rel > 4 && zeit < Q.sicht) {
      const o = sys.schottOffen(b, r, zeit, zeit + quer), z = o || (b.takt ? [W / 2 - M.mitte / 2 + r, W / 2 + M.mitte / 2 - r] : b.seite > 0 ? [M.kante + r, W - r] : [r, W - M.kante - r]);
      if (e.x < z[0] || e.x > z[1]) { const dx = z[0] + (z[1] - z[0]) * q.f - e.x, l = Math.min(Q.seite, 40 + 5 * Math.abs(dx)) * dt; schieb(e, cap(dx, -l, l), 0); }
    }
    if (Math.abs(d) >= nah) return;
    if (!q.drin) {
      const o = rel > 4 && sys.schottOffen(b, r, 0, quer);
      if (!o || e.x < o[0] || e.x > o[1]) { schieb(e, 0, b.y + q.s * nah - e.y); return; }   // wartet davor
      q.drin = true;
    }
    const o = sys.schottOffen(b, r, 0, 0); if (o) schieb(e, cap(e.x, o[0], o[1]) - e.x, 0);
    if (rel < Q.durch) schieb(e, 0, -q.s * (Q.durch - Math.max(0, rel)) * dt);   // nicht in der Öffnung verweilen
  }
  const alt = G.huelle('updateEnemies', function (dt) {
    alt(dt); const S = G.S;
    for (const b of S.ter) if (b.kind === 'schott' && !b.bruch && !b.dead) {
      if (!b.wer) b.wer = new Map();
      for (const e of S.enemies) if (frei(e)) lenke(b, e, dt);
    }
  });
})();
