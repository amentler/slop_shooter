/* Stellt die Missionen nach der gültigen Fassung der Kampagne auf (SP.KAMPAGNE.aktiv, js/data/kampagne.js). Muss als letzte der Datendateien laden:
   Hier stehen die Konzeptmissionen bereit, die ihre Werte in eigenen Dateien haben.
     SP.MISSION   Kennung -> Mission wie in SP.LEVELS. Dazu: konzept = eigenes Zeichen auf der Kampagnenseite · leih = Kennung des Einsatzes, dessen Flugzeug
                  man fliegt (js/model/einsatz.js) · frei = nach so vielen Niederlagen öffnet sich die nächste Mission auch ohne Sieg ·
                  bossVon = der Boss, der mit dieser Mission als besiegt gilt, wenn L.boss ein eigener ist · kulisse = Welt einer anderen Mission ·
                  gabe = besondere Belohnung beim ersten Sieg (js/model/gaben.js)
     SP.UMBAU     die umgebauten Missionen der Fassung 2 (js/data/umbau.js); sie gehen den alten gleicher Kennung vor
   Zusatzeinsätze haben für alle, die das Finale geschafft haben, Stärke und Beute der Stufe 10, sonst ihre alten Werte (Umsteiger, die sie schon offen hatten).
   Fassung 1 stellen nur noch Selbsttests auf (SP.kampagneAufstellen). */
(function () {
  'use strict';
  const SP = window.SP, K = SP.KAMPAGNE, ALT = SP.LEVELS.slice();
  if (K.aktiv > 1 && !SP.UMBAU) { K.aktiv = 1; SP.FINALE = K.plan[1].slice(-1)[0]; SP.ZUSATZ.length = 0; }   // eine ältere index.html aus dem Zwischenspeicher kennt umbau.js nicht: Dann gilt noch einmal Fassung 1, und der Spielstand bleibt richtig gezählt
  const einsatz = function (l, id) { return l.filter(function (e) { return e.id === id; })[0]; };
  /* Etappe mit eigener Karte in der Welt der Mission e.m, wie SP.karte sie im Prüfstand zusammensetzt */
  const karte = function (e, mehr) { const B = ALT[e.m]; return Object.assign({}, B, { stages: undefined, terrain: [], einfluege: [], tempo: 1, kulisse: B.id, stufe: e.m + 1 }, e.karte, mehr); };
  const satz = einsatz(SP.EINSAETZE, 'ez-morgenstern'), bild = einsatz(SP.PROBEN, 'spiegelbild');
  SP.MISSION = {
    schleich: Object.assign({}, SP.SCHLEICH, { stufe: 3, konzept: true, frei: 3, creditMul: 3.4, muenze: 1000, friede: 14000, reward: 25000, first: 6000, gabe: 'glimmer' }),
    'ez-morgenstern': karte(satz, { id: 'ez-morgenstern', desc: 'Five borrowed weapons, all to be charged. Fire when the chains jerk Fenris back.',
      leih: 'ez-morgenstern', konzept: true, stufe: 5, dmgMul: 5.6, boss: 'fenris', kette: true, bossHp: 0.54, bossDmg: 0.8, bossGeld: 20000, creditMul: 37, reward: 72000, first: 14000, gabe: 'leihwaffe' }),
    kernschmelze: Object.assign({}, SP.KERNWERK, { ohneLinie: true, stufe: 7, dmgMul: 10, bossDmg: 0.8, bossHp: 30000, konzept: true, reward: 240000, first: 36000, gabe: 'kuehler', desc: 'Every shot heats the reactor. Take out the missile launchers, dodge the rest.' }),
    spiegelbild: karte(bild, { ohneLinie: true, kulisse: undefined, dmgMul: 9.2, wand: 0.6, bossDmg: 0.36, konzept: true, stufe: 9, bossVon: 'narziss', creditMul: 150, reward: 610000, first: 90000, gabe: 'ebenbild' }),
    echo: Object.assign({}, SP.ECHO_LEVEL, { ohneLinie: true, stufe: 10, kampf: 9, dmgMul: 26, bossDmg: 0.85, probe: false, konzept: true, creditMul: 150, bossGeld: 200000, reward: 1300000, first: 160000, gabe: 'doppel', lohn: '', desc: 'It remembers every move. Your light flies again where you have been: be elsewhere.' })
  };
  /* Zusatzeinsatz mit zwei Gesichtern: Jedes Feld liest sich nach dem Spielstand aus der alten oder der starken Mission */
  const STARK = { traeger: [6.2, 0.26], spiegelmeer: [2.4, 0.25], zwielicht: [1.6, 0.29], treibjagd: [2, 0.3] };   // Leben des Bosses, bossDmg
  const doppelt = function (id) {
    const L = ALT.filter(function (l) { return l.id === id; })[0], q = STARK[id];
    const S = Object.assign({}, L, { stufe: 10, hpMul: 14, dmgMul: 23.5, bossHp: q[0], bossDmg: q[1], creditMul: 200, reward: 900000, first: 120000,
      stages: L.stages && L.stages.map(function (s) { return s.guard ? Object.assign({}, s, { guard: Object.assign({}, s.guard, { hp: 13000, cr: 45000 }) }) : s; }) }), o = {};
    Object.keys(S).forEach(function (k) { Object.defineProperty(o, k, { enumerable: true, get: function () { return (SP.root && SP.root.completed[SP.FINALE] ? S : L)[k]; } }); });
    o.ohneLinie = true; return o;
  };
  const extra = {}; K.zusatz[2].forEach(function (id) { extra[id] = doppelt(id); });
  const mission = function (id) { return (K.aktiv > 1 && (SP.UMBAU[id] || extra[id])) || ALT.filter(function (l) { return l.id === id; })[0] || SP.MISSION[id]; };
  const setze = function (l, ids) { l.splice.apply(l, [0, l.length].concat(ids.map(mission))); };
  /* Schaltet auf die Fassung v um (die Listen bleiben dieselben Objekte). Im Spiel nur einmal beim Laden, sonst nur in Selbsttests. */
  SP.kampagneAufstellen = function (v) { K.aktiv = v; SP.FINALE = K.plan[v].slice(-1)[0]; setze(SP.LEVELS, K.plan[v]); setze(SP.ZUSATZ, K.zusatz[v]); platz(); };
  /* Einsätze und Proben nennen ihre Mission als Platz in Fassung 1; ihr Platz wandert mit der Aufstellung */
  const plaetze = [], merk = function (o, k) { plaetze.push([o, k, ALT[o[k]].id]); };
  [SP.EINSAETZE, SP.PROBEN].forEach(function (l) { l.forEach(function (s) { merk(s, 'm'); }); }); merk(SP.SCHLEICH, 'idx'); merk(SP.MECH_PROBE, 'idx');
  SP.SZENARIEN.forEach(function (s) { plaetze.push([s, 'm', s.mis]); });   // sie nennen ihre Mission gleich beim Namen; gibt es sie in dieser Fassung nicht, gilt die alte Mission derselben Stufe
  const platz = function () { plaetze.forEach(function (q) { const i = SP.missionIdx(q[2]); q[0][q[1]] = typeof i === 'number' ? i : SP.MISSION[q[2]].stufe - 1; }); };
  if (K.aktiv !== 1) SP.kampagneAufstellen(K.aktiv); else platz();
})();
