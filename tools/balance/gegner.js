/* Messung der Gegner je Etappe, ein Modus der Messseite: szenarien.ps1 -query "?m=gegner&flug=guertel,schlund&seeds=82,159"
   Aus den Daten: Zahl, Leben (vor hpMul) und Credits (vor creditMul) samt Nachwuchs, Anteil der Gruppen, die seitlich hereinkommen, Anteil je Typ.
   Geflogen, ohne eigene Waffen (SP.feuerProbe, js/tests/feuer.js): Gegner und Geschosse je Minute, Gegner gleichzeitig im Bild.
   Verfolger (renner) zählen im Flug mit, in den Daten nicht. Echo hat keine Wellenliste und wird nur geflogen. */
(function () {
  'use strict';
  const SEITE = ['quer', 'welle', 'schraeg', 'bogen', 'schleife', 'zange', 'sturz', 'aufstieg'];
  window.BALMODI.gegner = function (T) {
    const SP = T.SP, E = SP.ENEMIES, z = [['Mission', 'Etappe', 'Gegner', 'Leben', 'Credits', 'seitlich %', 'Gegner/min', 'Geschosse/min', 'im Bild', 'Typen %']], f0 = function (x) { return Math.round(x); };
    const wert = function (t, k) { const d = E[t]; return (t === 'koppler' ? 2 : 1) * d[k] + (d.split ? d.split.n * E[d.split.type][k] : 0) + (d.bay ? d.bay.max * 2 * E[d.bay.type][k] : 0); };
    SP.resetSave(); SP.save.unlocked = SP.LEVELS.length;
    T.list('flug', 'nebel,zitadelle,ez-morgenstern,guertel,schlund,spiegelbild,echo,herzwerk').forEach(function (id) {
      const idx = SP.missionIdx(id);
      SP.stagesOf(SP.missionVon(idx)).forEach(function (s, st) {
        const n = {}; let g = 0, hp = 0, cr = 0, seit = 0;
        const dazu = function (t, k, quer) { n[t] = (n[t] || 0) + k; g += k; hp += k * wert(t, 'hp'); cr += k * wert(t, 'credits'); if (quer) seit += k; };
        (s.waves || []).forEach(function (w) { dazu(w[1], w[2] * SP.ENEMY_MORE, w[1] === 'querlaeufer'); }); (s.einfluege || []).forEach(function (w) { dazu(w[2], w[3], SEITE.indexOf(w[1]) >= 0); });
        const p = T.list('seeds', '82,159').map(function (x) { return SP.feuerProbe(idx, st, +x); }), mit = function (k) { return p.reduce(function (a, q) { return a + q[k]; }, 0) / p.length; };
        z.push([id, s.name, f0(g), f0(hp), f0(cr), g ? f0(100 * seit / g) : 0, f0(mit('gegner')), f0(mit('schuesse')), mit('zugleich').toFixed(1), Object.keys(n).sort(function (a, b) { return n[b] - n[a]; }).map(function (t) { return E[t].name + ' ' + f0(100 * n[t] / g); }).join(', ')]);
      });
    });
    window.SZTEILE.tabelle(T, z); return 'gegner';
  };
})();
