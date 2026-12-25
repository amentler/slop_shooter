/* Geldkurve (Werte: js/data/geldkurve.js, Plan: GELDKURVE.md): Was bringt eine Mission, und wie viel Geld hat man damit insgesamt verdient, wenn man
   vor ihr steht? Gerechnet allein aus Wellen, Münzfaktoren, Prämien und Bergung, ohne Flug. idx = Platz in der Kampagne ab 0.
   Vorrat = alles bis dahin Verdiente, ausgegeben oder nicht. Der übliche Weg: Mission 1 im ersten Anlauf, danach jede Mission im zweiten.
     knapp    die Mission davor eben geschafft: der erste Antritt
     passend  dazu einmal gescheitert oder die Mission davor wiederholt (Mittel aus beidem; vor Mission 1 nur gescheitert)
     stark    dasselbe noch einmal */
(function () {
  'use strict';
  const SP = window.SP, K = SP.GELDKURVE, C = SP.COINS, Q = SP.geldkurve = { ARTEN: ['knapp', 'passend', 'stark'] };
  const rund = function (n) { return Math.round(n / C.round) * C.round; }, quote = function (idx) { return K.quote[Math.min(K.quote.length - 1, idx)]; };
  /* Münzwert eines Abschusses im Mittel; jeder thin-te kleine lässt nur einen Kleinstbetrag fallen */
  const wert = function (typ, mul) { const b = SP.ENEMIES[typ].credits, v = Math.max(C.round, b * mul); return b < C.thinMax ? (v * (C.thin - 1) + C.round) / C.thin : v; };
  /* Missionen ohne Wellenliste: Münzen vor dem Faktor quote, aus ihren eigenen Quellen */
  const EIGEN = {
    schleich: function (L) { return L.herde.reduce(function (n, h) { return n + (h[1] === 'beute' ? h[3] * L.muenze : 0); }, 0) + K.friede * L.friede; },   // Beute und die Zugabe für friedliche Flüge
    kernschmelze: function (L) { const A = SP.KERN.arten; return L.anlage.teile.reduce(function (n, q) { const d = A[q[1]]; return n + (q[1] === 'beute' ? K.gang * q[3] * L.anlage.muenze : d && !d.rohr ? wert2(d.credits, L.creditMul) : 0); }, 0); },   // was man ausschalten soll, und die Beute der Gänge, durch die man kommt
    echo: function (L) { return K.echo * L.creditMul; },
    spiegelbild: function (L) { return SP.SPIEGEL.bilderMin * wert('spiegelflug', L.creditMul); }
  }, wert2 = function (b, mul) { return Math.max(C.round, b * mul); };
  /* Je Etappe: gegner = Münzen aller Gegner, die nicht aus Nachwuchs stammen, wache = Münzen des Wächters */
  Q.etappen = function (L) {
    return SP.stagesOf(L).map(function (s) {
      let n = EIGEN[L.id] ? EIGEN[L.id](L) : 0;
      s.waves.forEach(function (w) { n += w[2] * SP.ENEMY_MORE * wert(w[1], L.creditMul); });
      (s.einfluege || []).forEach(function (w) { n += w[3] * wert(w[2], L.creditMul); });
      (s.terrain || []).forEach(function (t) { n += (t.guns || []).length * wert('geschuetz', L.creditMul); });
      return { gegner: n, wache: s.guard ? s.guard.cr : 0 };
    });
  };
  /* Einnahmen der Mission: { erst = erster Sieg, wieder = Sieg bei einer Wiederholung, fehl = zusätzlich durch einen gescheiterten Anlauf an der letzten
     Etappe, hand = was man nach diesem Scheitern seit dem Antritt eingenommen hat (geschaffte Etappen samt Prämie und fehl) } */
  Q.mission = function (idx) {
    const L = SP.LEVELS[idx], q = quote(idx), E = Q.etappen(L), n = E.length, vor = E.slice(0, n - 1).reduce(function (a, e, i) { return a + e.gegner * q + e.wache + SP.stageShare(L, i); }, 0);
    const muenzen = E.reduce(function (a, e) { return a + e.gegner * q + e.wache; }, 0) + (L.bossGeld || (L.boss ? SP.BOSSES[L.boss].credits : 0)), fehl = E[n - 1].gegner * q * K.fehl * (1 + SP.RUN.salvage[n - 1]);
    return { erst: rund(muenzen + L.reward + (L.first || 0)), wieder: rund(muenzen + L.reward), fehl: rund(fehl), hand: rund(vor + fehl) };
  };
  Q.vorrat = function (idx) {
    let n = SP.START_CREDITS;
    for (let i = 0; i < idx; i++) { const m = Q.mission(i); n += m.erst + (i ? m.fehl : 0); }
    const jetzt = Q.mission(idx), plus = idx ? (jetzt.hand + Q.mission(idx - 1).wieder) / 2 : jetzt.hand;
    return { knapp: rund(n), passend: rund(n + plus), stark: rund(n + 2 * plus) };
  };
})();