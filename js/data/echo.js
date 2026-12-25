/* Echo (KAMPAGNE.md, Mission 10): derselbe Abschnitt mehrmals, jeder frühere Durchgang fliegt als Licht mit. Regeln: js/game/echo.js.
   SP.ECHO_LEVEL ist ein gewöhnliches Level; dazu kommt echo = Liste der Etappen:
     dauer    Sekunden eines Durchgangs · auf [von, bis] = Knoten offen, halt = so lange muss man darin stehen (zusammengezählt)
     knoten   [x, Anteil der Bildhöhe]; so viele Knoten, so viele Durchgänge
     basis    Wellen jedes Durchgangs (wie L.waves, Zeit ab Beginn des Durchgangs)
     neu      je Durchgang die Gruppe, die hinzukommt, in mehreren Fassungen: Wer einen Durchgang wiederholt, trifft auf die nächste Fassung
     samen    je Durchgang, was der Leib selbst dazugibt: [Zeit, 'vorhang', Mitte der Lücke 0..1] = eine Reihe Samen von oben · [Zeit, 'l' | 'r', Anteil der Bildhöhe] = Drüse am Rand
              schwillt an und spuckt einen Fächer aufs Schiff. In jeder zweiten Fassung gespiegelt
     boss     statt der Knoten sind es die Knospen des Bosses, und der letzte Durchgang wiederholt sich, bis er aufgibt */
(function () {
  'use strict';
  const SP = window.SP;
  /* takt = Aufzeichnungen je Sekunde · spulen, zeigen, kurz, oeffnen, schluss = Sekunden der Übergänge · vor = Rand füllt sich so lange vorher · r = halbe Breite eines Knotens
     hoechstens = Geschosse eines Echos, die gleichzeitig unterwegs sind (darüber feuert es seltener und entsprechend stärker) · mehr = je Wiederholung bleibt der Knoten so viel länger offen, höchstens mehrMax
     farbe = Licht der Echos, schuss = Ton ihrer Geschosse (gedämpft: das eigene Feuer bleibt das hellste) · film = Bilder je Sekunde fürs Zurückspulen */
  SP.ECHO = { takt: 20, spulen: 1.2, zeigen: 2.5, kurz: 1.3, oeffnen: 2.4, schluss: 4.4, vor: 3, r: 62, hoechstens: 60, mehr: 0.3, mehrMax: 0.5, farbe: '#8ff2ea', schuss: '#2b8f93', film: 10,
    samen: { dmg: 6, abstand: 38, luecke: 104, tempo: 140, warn: 0.7, n: 3, arc: 0.5, sp: 165 },
    boss: { hp: 52000, zeit: 13, weg: 40, y: 150, regen: 1.7, saat: 2.1 } };

  SP.ECHO_LEVEL = {
    id: 'echo', probe: true, name: 'Echo', boss: 'matriarchin', tint: '#ffb08a',
    desc: 'Inside a creature that remembers your every move. Wherever you have been, your light flies again: be somewhere else this time.',
    lohn: 'Coming later: a second copy of your main weapon',
    hpMul: 13, dmgMul: 21, bossDmg: 0.44, creditMul: 62, reward: 360000, first: 180000, waves: [], terrain: [{ kind: 'brut', t: 0 }],
    echo: [
      { name: 'Two Nodes', dauer: 20, auf: [17.6, 20], halt: 1.5, knoten: [[86, 0.42], [314, 0.42]],
        samen: [[[5.5, 'vorhang', 0.3], [8.5, 'r', 0.3], [11.5, 'vorhang', 0.7], [14, 'l', 0.35], [16.4, 'r', 0.25]], [[3.5, 'l', 0.3], [7, 'l', 0.2], [10, 'r', 0.4], [13, 'vorhang', 0.45], [15.2, 'r', 0.2], [17.8, 'l', 0.15]]],
        basis: [[1, 'drone', 6, 0.3, 's'], [4, 'querlaeufer', 3, 0.7, 'lr'], [7, 'jaeger', 4, 0.4, 'z'], [10, 'spalter', 2, 0.6, 's'], [13, 'drone', 7, 0.25, 'z'], [15, 'schuetze', 1, 0, 0.5]],
        neu: [[[]], [[[2.5, 'querlaeufer', 5, 0.6, 'lr'], [6, 'spalter', 4, 0.5, 's'], [11, 'jaeger', 5, 0.35, 's'], [14.5, 'querlaeufer', 4, 0.5, 'lr']],
          [[2.5, 'spalter', 4, 0.5, 'z'], [6, 'kamikaze', 6, 0.45, 's'], [11, 'schuetze', 3, 0.5, 's'], [14.5, 'jaeger', 5, 0.3, 'z']],
          [[2.5, 'jaeger', 6, 0.35, 'z'], [6, 'querlaeufer', 6, 0.5, 'lr'], [11, 'spalter', 4, 0.4, 's'], [14.5, 'kamikaze', 6, 0.35, 'z']]]] },
      { name: 'Three Nodes', dauer: 24, auf: [21.6, 24], halt: 1.5, knoten: [[72, 0.36], [200, 0.58], [328, 0.36]],
        samen: [[[4, 'vorhang', 0.6], [6.5, 'l', 0.3], [9, 'vorhang', 0.25], [11, 'r', 0.3], [14, 'vorhang', 0.7], [16.5, 'l', 0.2], [19, 'r', 0.25], [21.4, 'l', 0.15]], [[3, 'r', 0.25], [7.8, 'r', 0.4], [12.5, 'l', 0.35], [15.2, 'r', 0.2], [18, 'vorhang', 0.4], [20.4, 'l', 0.3]],
          [[2, 'l', 0.2], [5.4, 'r', 0.2], [7.2, 'l', 0.4], [10.2, 'l', 0.2], [11.8, 'vorhang', 0.5], [13.4, 'r', 0.35], [16, 'r', 0.3], [17.4, 'l', 0.3], [19.8, 'vorhang', 0.6], [22, 'r', 0.15]]],
        basis: [[1, 'drone', 8, 0.25, 'z'], [3.5, 'spalter', 3, 0.6, 's'], [6.5, 'querlaeufer', 5, 0.6, 'lr'], [9.5, 'jaeger', 5, 0.4, 's'], [12.5, 'schuetze', 2, 0.6, 's'], [15.5, 'querlaeufer', 5, 0.5, 'lr'], [18.5, 'jaeger', 4, 0.3, 'z']],
        neu: [[[]], [[[2.5, 'querlaeufer', 5, 0.6, 'lr'], [5.5, 'brutschiff', 2, 0.6, 'lr'], [11, 'spalter', 5, 0.4, 's'], [14, 'schuetze', 3, 0.5, 'z'], [17.5, 'querlaeufer', 6, 0.4, 'lr']],
          [[2.5, 'kamikaze', 7, 0.4, 's'], [5.5, 'brutschiff', 2, 0.6, 'lr'], [11, 'jaeger', 6, 0.35, 'z'], [14, 'spalter', 5, 0.4, 's'], [17.5, 'schuetze', 4, 0.4, 's']],
          [[2.5, 'spalter', 5, 0.45, 'z'], [5.5, 'schuetze', 4, 0.5, 's'], [11, 'brutschiff', 2, 0.6, 'lr'], [14, 'querlaeufer', 6, 0.4, 'lr'], [17.5, 'jaeger', 6, 0.3, 's']]],
          [[[2, 'spalter', 6, 0.35, 's'], [5, 'brutschiff', 4, 0.5, 's'], [8.5, 'drone', 14, 0.14, 'z'], [11.5, 'panzer', 3, 0.5, 's'], [13.5, 'querlaeufer', 10, 0.3, 'lr'], [17, 'spalter', 6, 0.3, 'z'], [19, 'jaeger', 6, 0.25, 's']],
            [[2, 'jaeger', 8, 0.3, 'z'], [5, 'brutschiff', 4, 0.5, 's'], [8.5, 'kamikaze', 10, 0.25, 's'], [11.5, 'panzer', 3, 0.5, 'z'], [13.5, 'spalter', 7, 0.3, 's'], [17, 'querlaeufer', 10, 0.25, 'lr'], [19, 'schuetze', 5, 0.3, 'z']],
            [[2, 'querlaeufer', 10, 0.3, 'lr'], [5, 'schuetze', 6, 0.35, 's'], [8.5, 'brutschiff', 4, 0.5, 's'], [11.5, 'drone', 16, 0.12, 's'], [13.5, 'panzer', 3, 0.5, 's'], [17, 'jaeger', 8, 0.25, 'z'], [19, 'kamikaze', 8, 0.25, 's']]]] },
      { name: 'Matriarch', dauer: 19, auf: [8, 17.5], halt: 4.5, boss: true, knoten: [[92, 0.49], [200, 0.64], [308, 0.49]], samen: [[[6, 'l', 0.35]], [[7, 'r', 0.35], [11, 'l', 0.3], [15, 'r', 0.3]], [[10, 'r', 0.3], [14, 'l', 0.3]]],
        basis: [[2, 'drone', 6, 0.3, 's'], [10, 'drone', 4, 0.8, 'lr']],
        neu: [[[]], [[[5, 'querlaeufer', 3, 0.7, 'lr'], [11.5, 'querlaeufer', 4, 1.2, 'lr']], [[5, 'spalter', 3, 0.5, 's'], [11.5, 'jaeger', 3, 1, 's']]],
          [[[5, 'spalter', 3, 0.5, 's']], [[5, 'querlaeufer', 5, 0.5, 'lr']], [[5, 'kamikaze', 5, 0.4, 's']]]] }
    ]
  };
  (SP.PROBEN = SP.PROBEN || []).push({ id: 'pr-echo', art: 'probe', name: 'Echo', eigen: true, sonder: true, m: 8, karte: SP.ECHO_LEVEL });
})();
