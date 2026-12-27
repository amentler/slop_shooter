/* Gummiband (Werte: SP.BAND in js/data/balance.js): Normale Gegner und Wächter halten mehr aus, wenn das Schiff viel stärker ist, als die Etappe erwartet.
   Gemessen wird der Schaden, der wirklich ankommt, nicht der auf dem Papier: Zielsuchende und streuende Waffen treffen weit besser als andere mit gleichem Wert.
   Der Faktor gilt ab dem Erscheinen und ändert sich an fliegenden Gegnern nicht mehr. Er wirkt nur nach oben, und nur aufs Leben.
   Kein Aufschlag: bei angeschlagenem Schiff (heil), mit Verstärkung nach Niederlagen, solange ein Boss da ist, für Hindernisse, Minen und Randgeschütze, im
   Endlosmodus, im Testgelände und auf Karten mit eigener Regel (SP.RESISTENZ.ohne) oder Leihflugzeug.
   Eine Karte kann mit band eigene Werte setzen (Herzwerk): ref, max wie SP.BAND, dazu grund = festes Vielfaches des Lebens gewöhnlicher Gegner, auch ohne
   starkes Schiff und bei angeschlagenem, und wache: 0 = Wächter ohne Band. Der Flugbericht nennt nur das Band, ohne grund.
   S.band = { a: Schaden, z: Sekunden (beide klingen mit tau ab), n, summe, hoechst: für den Flugbericht } oder null. Ohne Zufall: Zeitraffer bleiben wiederholbar. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, V = SP.gfx.view, cap = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const ding = function (d) { return !!(d.solid || d.rand || d.ai === 'mine'); };

  function gilt(S) { return !S.test && !S.endlos && !S.hilfe && S.L.id !== 'mech' && !SP.RESISTENZ.ohne.some(function (k) { return S.L[k]; }) && !(S.ship && S.ship.leih); }
  const terrain0 = G.huelle('initTerrain', function () {
    terrain0(); const S = G.S, B = SP.BAND; if (!gilt(S)) { S.band = null; return; }
    S.band = { a: S.weapons.reduce(function (n, w) { return n + w.dps; }, 0) * B.start * B.ruhe, z: B.ruhe, n: 0, summe: 0, hoechst: 1 };
  });
  const wellen0 = G.huelle('updateWaves', function (dt) {
    const S = G.S, b = S.band;
    if (b && !S.boss && !S.guard) for (const e of S.enemies) if (!e.dead && e.y > 0 && e.y < V.H && !ding(e.def)) { const f = Math.exp(-dt / SP.BAND.tau); b.a *= f; b.z = b.z * f + dt; break; }
    wellen0(dt);
  });
  sys.bandTreffer = function (e, d) { if (!e.boss && !e.guard && !ding(e.def)) G.S.band.a += Math.min(d, Math.max(0, e.hp)) || 0; };
  /* Faktor auf das Leben eines Gegners mit den Daten d, der jetzt erscheint */
  sys.zaeh = function (d, wache) {
    const S = G.S, b = S.band, B = b && S.L.band ? Object.assign({}, SP.BAND, S.L.band) : SP.BAND, p = S.p; if (!b || S.boss || ding(d) || (wache && B.wache === 0)) return 1;
    const f = cap(Math.pow(b.a / b.z / (B.ref * S.L.hpMul), B.hoch), 1, B.max), grund = wache ? 1 : B.grund || 1, heil = cap(((p.hull + p.shield) / (S.st.hull + S.maxShield) - B.heil[0]) / (B.heil[1] - B.heil[0]), 0, 1), k = 1 + (f - 1) * heil;
    if (!(k >= 1)) return grund;   // ungültige Werte (Rettungsnetz in core.js)
    b.n++; b.summe += k; b.hoechst = Math.max(b.hoechst, k); return k * grund;
  };
})();
