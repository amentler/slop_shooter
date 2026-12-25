/* Stellt die Missionen nach der gültigen Fassung der Kampagne auf (SP.KAMPAGNE.aktiv, js/data/kampagne.js). Muss als letzte der Datendateien laden:
   Hier stehen die Konzeptmissionen bereit, die ihre Werte in eigenen Dateien haben.
     SP.MISSION   Kennung -> Mission wie in SP.LEVELS. Dazu: konzept = eigenes Zeichen auf der Kampagnenseite · leih = Kennung des Einsatzes, dessen Flugzeug
                  man fliegt (js/model/einsatz.js) · frei = nach so vielen Niederlagen öffnet sich die nächste Mission auch ohne Sieg ·
                  bossVon = der Boss, der mit dieser Mission als besiegt gilt, wenn L.boss ein eigener ist · kulisse = Welt einer anderen Mission ·
                  gabe = besondere Belohnung beim ersten Sieg (js/model/gaben.js)
     SP.UMBAU     die umgebauten Missionen der Fassung 2 (js/data/umbau.js); sie gehen den alten gleicher Kennung vor
   Zusatzeinsätze haben für alle, die das Finale geschafft haben, Stärke und Beute der Stufe 10, sonst ihre alten Werte (Umsteiger, die sie schon offen hatten).
   In Fassung 1 ändert die Datei nichts. ?kampagne=2 zeigt die nächste Fassung, ohne etwas zu speichern (js/data/kampagne.js). */
(function () {
  'use strict';
  const SP = window.SP, K = SP.KAMPAGNE, ALT = SP.LEVELS.slice();
  const einsatz = function (l, id) { return l.filter(function (e) { return e.id === id; })[0]; };
  /* Etappe mit eigener Karte in der Welt der Mission e.m, wie SP.karte sie im Prüfstand zusammensetzt */
  const karte = function (e, mehr) { const B = ALT[e.m]; return Object.assign({}, B, { stages: undefined, terrain: [], einfluege: [], tempo: 1, kulisse: B.id, stufe: e.m + 1 }, e.karte, mehr); };
  const satz = einsatz(SP.EINSAETZE, 'ez-morgenstern'), bild = einsatz(SP.PROBEN, 'spiegelbild');
  SP.MISSION = {
    schleich: Object.assign({}, SP.SCHLEICH, { stufe: 3, konzept: true, frei: 3, gabe: 'glimmer' }),
    'ez-morgenstern': karte(satz, { id: 'ez-morgenstern', desc: 'Five borrowed weapons, and every one has to be charged. Wait for the right moment: Fenris holds still for a second after each charge.',
      leih: 'ez-morgenstern', konzept: true, stufe: 5, boss: 'fenris', bossHp: 0.17, bossDmg: 0.6, bossGeld: 20000, creditMul: 37, reward: 30000, first: 90000, gabe: 'leihwaffe' }),
    kernschmelze: Object.assign({}, SP.KERNWERK, { stufe: 7, konzept: true, gabe: 'kuehler' }),
    spiegelbild: karte(bild, { kulisse: undefined, konzept: true, stufe: 9, bossVon: 'narziss', gabe: 'ebenbild' }),
    echo: Object.assign({}, SP.ECHO_LEVEL, { stufe: 9, probe: false, konzept: true, gabe: 'doppel' })
  };
  /* Zusatzeinsatz mit zwei Gesichtern: Jedes Feld liest sich nach dem Spielstand aus der alten oder der starken Mission */
  const STARK = { traeger: [6.2, 0.26], spiegelmeer: [2.4, 0.25], zwielicht: [1.6, 0.29], treibjagd: [2, 0.3] };   // Leben des Bosses, bossDmg
  const doppelt = function (id) {
    const L = ALT.filter(function (l) { return l.id === id; })[0], q = STARK[id];
    const S = Object.assign({}, L, { stufe: 10, hpMul: 14, dmgMul: 23.5, bossHp: q[0], bossDmg: q[1], creditMul: 165, reward: 360000, first: 150000,
      stages: L.stages && L.stages.map(function (s) { return s.guard ? Object.assign({}, s, { guard: Object.assign({}, s.guard, { hp: 13000, cr: 45000 }) }) : s; }) }), o = {};
    Object.keys(S).forEach(function (k) { Object.defineProperty(o, k, { enumerable: true, get: function () { return (SP.root && SP.root.completed[SP.FINALE] ? S : L)[k]; } }); });
    return o;
  };
  const extra = {}; K.zusatz[2].forEach(function (id) { extra[id] = doppelt(id); });
  const mission = function (id) { return (K.aktiv > 1 && (SP.UMBAU[id] || extra[id])) || ALT.filter(function (l) { return l.id === id; })[0] || SP.MISSION[id]; };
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
