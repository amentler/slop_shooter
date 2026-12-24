/* Stellt die Missionen nach der gültigen Fassung der Kampagne auf (SP.KAMPAGNE.aktiv, js/data/kampagne.js). Muss als letzte der Datendateien laden:
   Hier stehen die Konzeptmissionen bereit, die ihre Werte in eigenen Dateien haben.
     SP.MISSION   Kennung -> Mission wie in SP.LEVELS. Dazu: konzept = eigenes Zeichen auf der Kampagnenseite · leih = Kennung des Einsatzes, dessen Flugzeug
                  man fliegt (js/model/einsatz.js) · frei = nach so vielen Niederlagen öffnet sich die nächste Mission auch ohne Sieg ·
                  bossVon = der Boss, der mit dieser Mission als besiegt gilt, wenn L.boss ein eigener ist · kulisse = Welt einer anderen Mission
   In Fassung 1 ändert die Datei nichts. ?kampagne=2 zeigt die nächste Fassung, ohne etwas zu speichern (js/data/kampagne.js). */
(function () {
  'use strict';
  const SP = window.SP, K = SP.KAMPAGNE, ALT = SP.LEVELS.slice();
  const einsatz = function (l, id) { return l.filter(function (e) { return e.id === id; })[0]; };
  /* Etappe mit eigener Karte in der Welt der Mission e.m, wie SP.karte sie im Prüfstand zusammensetzt */
  const karte = function (e, mehr) { const B = ALT[e.m]; return Object.assign({}, B, { stages: undefined, terrain: [], einfluege: [], tempo: 1, kulisse: B.id, stufe: e.m + 1 }, e.karte, mehr); };
  const satz = einsatz(SP.EINSAETZE, 'ez-morgenstern'), bild = einsatz(SP.PROBEN, 'spiegelbild');
  SP.MISSION = {
    schleich: Object.assign({}, SP.SCHLEICH, { stufe: 3, konzept: true, frei: 3 }),
    'ez-morgenstern': karte(satz, { id: 'ez-morgenstern', desc: satz.satz, leih: 'ez-morgenstern', konzept: true }),
    kernschmelze: Object.assign({}, SP.KERNWERK, { stufe: 7, konzept: true }),
    spiegelbild: karte(bild, { kulisse: undefined, konzept: true, bossVon: 'narziss' }),
    echo: Object.assign({}, SP.ECHO_LEVEL, { stufe: 9, probe: false, konzept: true })
  };
  const mission = function (id) { return ALT.filter(function (l) { return l.id === id; })[0] || SP.MISSION[id]; };
  const setze = function (l, ids) { l.splice.apply(l, [0, l.length].concat(ids.map(mission))); };
  /* Schaltet auf die Fassung v um (die Listen bleiben dieselben Objekte). Im Spiel nur einmal beim Laden, sonst nur in Selbsttests. */
  SP.kampagneAufstellen = function (v) { K.aktiv = v; setze(SP.LEVELS, K.plan[v]); setze(SP.ZUSATZ, K.zusatz[v]); };
  if (K.aktiv === 1) return;
  SP.kampagneAufstellen(K.aktiv);
  /* Szenarien, Einsätze und Proben nennen ihre Mission als Platz in Fassung 1 */
  const platz = function (m) { return SP.missionIdx(ALT[m].id); };
  [SP.SZENARIEN, SP.EINSAETZE, SP.PROBEN].forEach(function (l) { l.forEach(function (s) { s.m = platz(s.m); }); });
  SP.SCHLEICH.idx = platz(SP.SCHLEICH.idx); SP.MECH_PROBE.idx = platz(SP.MECH_PROBE.idx);
})();
