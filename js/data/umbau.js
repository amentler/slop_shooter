/* Die umgebauten Missionen der zweiten Fassung (KAMPAGNE.md 1): Trümmerfeld, Ionen-Nebel, Zitadelle, Minengürtel und Schlund, jede mit einer eigenen
   Spielregel. SP.UMBAU: Kennung -> Mission wie in SP.LEVELS (js/data/levels.js); js/data/aufstellung.js setzt sie in Fassung 2 an die Stelle der alten.
   Was hier nicht steht (Name, Kulisse, Boss), kommt aus der alten Mission; diese bleibt für Fassung 1 und den Vorrat des Endlosmodus.
   Dazu kommt:
     feuer    { Gegnertyp: Feuer }: Schussdaten dieses Typs in dieser Mission oder Etappe statt derer aus js/data/world.js; so schießen auch Drohnen
     funde    die ersten Waffenfunde eines Flugs der Reihe nach (SP.festerFund): eine Liste = eine dieser Waffen; danach entscheidet der Zufall
     zugabe   true: der Boss beherrscht die Regel der Mission selbst (js/game/boss-zugabe.js, Werte: SP.ZUGABE)
     wand     Faktor auf den Schaden, wenn man Gelände streift (SP.TERRAIN.touch): spät in der Kampagne kostete ein Streifer sonst so viel wie ein Treffer des Bosses
     schilde  je Etappe { Gegnertyp: n }: jeder n-te dieses Typs trägt einen Schild, 'guard' den Wächter (Werte: SP.SCHILDTRAEGER)
   Die Stärke richtet sich nach dem Platz in der neuen Reihenfolge: hpMul und dmgMul sind die der alten Mission mit dieser Nummer. */
(function () {
  'use strict';
  const SP = window.SP;
  const alt = function (id) { return SP.LEVELS.filter(function (l) { return l.id === id; })[0]; };
  const bau = function (id, neu) { return Object.assign({}, alt(id), { zugabe: true }, neu); };
  const wache = function (id, st, neu) { return Object.assign({}, alt(id).stages[st].guard, neu); };

  /* Beigaben der Bosse (js/game/boss-zugabe.js)
       goliath   alle = Sekunden zwischen zwei Fässern, abwechselnd am linken und rechten Turm, ab = bis zum ersten. halt = so lange hängt es dort und lässt sich
                 abschießen: schaden an Goliath (mal hpMul, nur solange es hängt), sein Turm steht lahm Sekunden still. Danach fällt es mit tempo auf die Stelle zu, an der das Schiff gerade ist,
                 seitlich höchstens mit quer; am Schiff kostet es eigen (mal dmgMul). warn = so lange blinkt es vor dem Fall
       hydra     alle = Sekunden zwischen zwei Bissen von unten, vor = Ansage der Bahn, hoch = so weit kommt der Kopf (Anteil der Feldhöhe), halt = so lange bleibt er offen, mal = Schaden darin
       leviathan offen, zu = Sekunden der Rippen, mal = Schaden durch die Lücke ins Herz, eile = um so viel kürzer sind die Pausen zwischen Sonarring und Maulstrahl (0,1: Uhr läuft 1,1-mal so schnell)
       arachne   ab, alle = Sekunden bis zur ersten und zwischen zwei gesponnenen Mauern */
  SP.ZUGABE = {
    goliath: { ab: 2.5, alle: 7.5, halt: 4, warn: 1, lahm: 6, schaden: 330, eigen: 10, tempo: 115, quer: 60 },
    hydra: { ab: 6, alle: 10, vor: 1.2, hoch: 0.52, halt: 2.2, mal: 2, dmg: 12 },
    leviathan: { offen: 4.2, zu: 3.2, fahrt: 0.5, mal: 2.2, eile: 0.1 },
    arachne: { ab: 9, alle: 24 }
  };
  /* Schild normaler Gegner und Wächter (Felder: js/game/schild.js) */
  SP.SCHILDTRAEGER = { normal: { teil: 0.6, nach: 5, rate: 0.15, pause: 6, farbe: '#7fd8ff' }, guard: { teil: 0.35, nach: 6, rate: 0.12, pause: 10, farbe: '#7fd8ff' } };
  /* Brocken, die ins Loch stürzen (js/game/mech-brocken.js): vor = Ansage der Bahn, flug = Sekunden bis ins Loch, r = Radius, schaden = an Gegnern ohne Schild (mal hpMul),
     korona = Anteil, den ein Brocken vom Schild eines Bosses oder Wächters nimmt, eigen = am Schiff (mal dmgMul), loch = Ort des Lochs (Anteile des Felds) */
  SP.BROCKEN = { name: 'Falling Rock', vor: 1.3, flug: 1.5, r: 24, schaden: 60, korona: 0.4, eigen: 5, loch: [0.5, 0.17] };
  SP.TERRAIN.warn.brocken = 'ROCKFALL';

  /* Jede Mission hat ihre eigenen Gegner (GEGNER.md 3.5): vier bis sechs Typen, davon ein bis zwei als Masse, dazu einzelne Begleiter. Zwei Plätze warten auf neue Typen; bis sie da sind,
     steht hier ein vorhandener. Zum Einsetzen genügt die Kennung in dieser Zeile, danach Zahl und Lohn der Wellen nachrechnen (die Neuen haben mehr Leben). */
  const WYRMLING = 'switchback', WINDUP = 'bollwerk';

  SP.UMBAU = {
    /* 1: Treibstofftanks. Erst einzeln neben Drohnen, dann eine Kette mitten in Schützen; Goliath trägt sie neben seinen Türmen und lässt sie fallen. */
    truemmer: bau('truemmer', {
      dmgMul: 1.45, bossDmg: 0.42, funde: [['blase', 'blase_streu', 'explosiv']],
      feuer: { drone: { every: 1.55, type: 'down', speed: 130, dmg: 5 }, jaeger: { every: 1.45, type: 'aim', speed: 135, dmg: 6 }, schuetze: { every: 1.55, type: 'aim', speed: 150, dmg: 7 }, panzer: { every: 2.2, type: 'fan3', speed: 135, dmg: 12, r: 6.5, hit: { push: 0.8 } } },
      desc: 'Wreckage of an old fleet, and its fuel still drifts between the hulls. Shoot a tank and it takes everyone nearby with it.',
      terrain: [{ kind: 'tank', t: 7, stufe: 1, liste: [[0, 0.3], [2.6, 0.68]] }, { kind: 'tank', t: 21, stufe: 1 }, { kind: 'tank', t: 34, stufe: 2 }, { kind: 'tank', t: 47, stufe: 1, tempo: 60 }, { kind: 'tank', t: 56, stufe: 2 }],
      waves: [
        [1, 'drone', 6, 0.4, 0.3], [5, 'drone', 6, 0.4, 0.7], [9.5, 'drone', 7, 0.3, 0.3], [12.5, 'jaeger', 4, 0.6, 0.68],
        [17, 'jaeger', 5, 0.6, 'z'], [23, 'schuetze', 2, 1.2, 'v'], [26, 'drone', 12, 0.24, 's'], [30, 'kamikaze', 5, 0.5, 'r'],
        [35.5, 'panzer', 1, 0, 0.35], [36.5, 'schuetze', 3, 0.5, 's'], [40, 'jaeger', 6, 0.45, 'r'],
        [45, 'drone', 14, 0.2, 'z'], [50, 'panzer', 2, 1.8, 'v'], [54, 'kamikaze', 6, 0.45, 'r'],
        [57.5, 'schuetze', 4, 0.6, 's'], [60, 'jaeger', 7, 0.4, 's']
      ]
    }),
    /* 2: Verfolger auf markierten Bahnen, erst einer, dann Paare, dann Staffeln. Ein Kopf der Hydra beißt auf solcher Bahn zu. */
    nebel: bau('nebel', {
      creditMul: 14.5, reward: 12500,
      desc: 'Charged clouds blind your sensors, and something is catching up from behind. Watch the marked lanes.',
      stages: [
        { name: alt('nebel').stages[0].name, dmg: 1.2, guard: wache('nebel', 0),
          feuer: { drone: { every: 2.6, type: 'down', speed: 140, dmg: 8 }, jaeger: { every: 1.8, type: 'aim', speed: 165, dmg: 10 }, schuetze: { every: 1.7, type: 'aim', speed: 175, dmg: 12 } },
          einfluege: [[14, 'keil', 'jaeger', 5, 0.5], [24.5, 'schraeg', 'jaeger', 4, 'l'], [36, 'kette', 'jaeger', 4, 0.3]],
          terrain: [{ kind: 'renner', t: 5, type: 'drone', n: 1, every: 1, x: 0.3 }, { kind: 'renner', t: 13, type: 'drone', n: 2, every: 1.3, x: 0.72 }, { kind: 'renner', t: 21, type: 'drone', n: 3, every: 0.9, x: 'p' }, { kind: 'renner', t: 31, type: 'jaeger', n: 2, every: 1, x: 'v' }],
          waves: [
            [1, 'jaeger', 6, 0.35, 's'], [6, 'elster', 1, 0, 0.2], [7, 'kamikaze', 5, 0.3, 'r'], [11, 'schuetze', 4, 0.6, 'v'], [16, 'spalter', 3, 0.6, 's'], [20.5, 'schuetze', 2, 0.8, 0.7],
            [23, 'jaeger', 5, 0.35, 'z'], [27, 'spalter', 3, 0.5, 'r'], [30, 'kamikaze', 5, 0.3, 'v'], [32, 'elster', 1, 0, 0.8], [34, 'schuetze', 5, 0.5, 's'], [38, 'jaeger', 6, 0.3, 's']
          ] },
        { name: alt('nebel').stages[1].name,
          einfluege: [[6, 'bogen', 'drone', 6, 'r'], [22, 'keil', 'jaeger', 6, 0.5], [35, 'kette', 'jaeger', 5, 0.7]],
          terrain: [{ kind: 'renner', t: 4, type: 'drone', n: 3, every: 0.5, x: 'p' }, { kind: 'renner', t: 14, type: 'jaeger', n: 3, every: 0.45, x: 'p' }, { kind: 'renner', t: 26, type: 'drone', n: 6, every: 0.4, x: 'p' }, { kind: 'renner', t: 37, type: 'jaeger', n: 4, every: 0.5, x: 'p' }],
          waves: [
            [1, 'drone', 14, 0.14, 's'], [3, 'panzer', 2, 1, 'v'], [8, 'jaeger', 8, 0.28, 'z'], [12, 'kamikaze', 8, 0.25, 'r'], [17, 'spalter', 3, 0.6, 's'], [19, 'schuetze', 6, 0.4, 's'],
            [24, 'panzer', 2, 0.8, 'v'], [28, 'jaeger', 8, 0.28, 'r'], [32, 'kamikaze', 8, 0.25, 's'], [34, 'schuetze', 3, 0.5, 'v'], [37, 'elster', 1, 0, 0.5], [38, 'schuetze', 5, 0.4, 'z'], [41, 'jaeger', 8, 0.28, 's']
          ] }
      ]
    }),
    /* 4: Schließtore. Etappe 1: Ist das Tor zu, ist es zu; wer gleich losfliegt, kommt durch. Etappe 2: Tore im Takt in einem Gang, dann zwei eng hintereinander, auch ohne zweiten Weg. Leviathans Rippen öffnen und schließen genauso.
       Hier hält ein Boss zum ersten Mal den stärksten Stoff besser aus; dafür hat Leviathan etwas weniger Leben (1,52 statt 1,6, BALANCE.md 33). */
    zitadelle: bau('zitadelle', {
      desc: 'The enemy fortress shuts its gates in your face. See one closing? Go now or hit steel. The Leviathan waits inside.',
      ohneLinie: true,   // Zielschüsse der Gegner ohne gezeichnete Linie: Das Rohr bleibt kurz stehen, dann schießt es; ebenso ab Mission 6 und im Endlosmodus
      stufe: 4, hpMul: 3, dmgMul: 4.2, bossDmg: 0.46, bossEndlos: 0.42, bossHp: 1.52, bossGeld: 12000, creditMul: 28, reward: 38000, first: 9000, druck: { every: 9.2, boss: 9.2, art: ['flanke', 'jagd', 'zange'] },
      stages: [
        { name: alt('zitadelle').stages[0].name, dmg: 1.3, guard: wache('zitadelle', 0, { arm: 'blase_gewehr:3', hp: 1700, cr: 4500 }),
          einfluege: [[7, 'keil', 'glutling', 5, 0.5], [18, 'heck', 'drone', 3, 'treppe'], [27, 'kette', 'stachel', 4, 0.3], [40, 'heck', 'drone', 2, 'rand'], [45, 'quer', 'drone', 5, 'l']],
          terrain: [{ kind: 'schott', t: 10, stufe: 1, fahrt: 5 }, { kind: 'schott', t: 30, stufe: 1 }, { kind: 'schott', t: 48, stufe: 3 }],
          waves: [
            [1, 'stachel', 5, 0.5, 's'], [4, 'drone', 6, 0.3, 'r'], [13, 'glutling', 6, 0.3, 's'], [16, 'bollwerk', 2, 0.8, 'v'], [21, 'stachel', 5, 0.4, 'r'], [24, 'panzer', 3, 0.8, 's'], [25.5, 'hueter', 2, 1, 'v'],
            [32, 'kamikaze', 6, 0.3, 'z'], [36, 'bollwerk', 2, 0.8, 'v'], [39, 'panzer', 2, 1, 'v'], [41, 'hueter', 2, 1, 'v'], [43, 'kamikaze', 6, 0.3, 'z'], [52, 'stachel', 5, 0.35, 's'], [56, 'bollwerk', 2, 0.8, 'v']
          ] },
        { name: alt('zitadelle').stages[1].name, dmg: 1.05,
          einfluege: [[5, 'keil', 'glutling', 5, 0.5], [36, 'kette', 'stachel', 4, 0.7], [44, 'heck', 'drone', 3, 'schiff'], [61, 'keil', 'drone', 5, 0.4]],
          terrain: [
            { kind: 'gang', t: 9, speed: 60, step: 120, color: '#ff9ac4', walls: [[0.08, 0.08], [0.14, 0.1], [0.1, 0.16], [0.14, 0.14], [0.16, 0.1], [0.1, 0.14], [0.14, 0.14], [0.08, 0.08]], guns: [[1, 'l'], [5, 'r'], [6, 'l']] },
            { kind: 'schott', t: 13, stufe: 2 }, { kind: 'schott', t: 19, stufe: 2 }, { kind: 'schott', t: 25, stufe: 2 },
            { kind: 'schott', t: 48, stufe: 3, abstand: 260 }
          ],
          waves: [
            [1, 'stachel', 6, 0.35, 's'], [4, 'panzer', 2, 0.8, 'v'], [15, 'drone', 6, 0.4, 0.5], [21, 'stachel', 4, 0.6, 0.5], [27, 'drone', 7, 0.3, 0.5],
            [34, 'bollwerk', 2, 0.8, 'v'], [38, 'hueter', 2, 1, 'v'], [40, 'glutling', 6, 0.3, 'r'], [43, 'stachel', 4, 0.5, 'r'], [46, 'panzer', 2, 0.9, 'v'], [52, 'stachel', 5, 0.4, 'z'], [57, 'bollwerk', 2, 0.8, 'v'], [62, 'zahnling', 3, 0.4, 's']
          ] }
      ]
    }),
    /* 6: Mauern. Geröll, dann eine einzelne Mauer, der Wall mit Geschütz und an seinem Ende Nyx, der Rivale (js/data/rivale.js), zuletzt Mauern zwischen Minen. Arachne spinnt sie zwischen sich und das Schiff. */
    guertel: bau('guertel', {
      desc: 'A mined asteroid belt, sealed off by walls. Break the cracked plates. And keep moving: someone very fast is hunting here.',
      ohneLinie: true, stufe: 6, hpMul: 4.2, dmgMul: 5.6, bossDmg: 0.68, bossEndlos: 0.42, bossHp: 3, bossGeld: 33000, creditMul: 40, reward: 135000, first: 22000, druck: { every: 10, boss: 10, art: ['jagd'] },
      stages: [
        { name: alt('guertel').stages[0].name, dmg: 1.4, guard: wache('guertel', 0, { arm: 'blase_streu:5', hp: 3000, zeit: 15, cr: 6100 }),
          einfluege: [[18.5, 'heck', 'drone', 3, 'treppe'], [28, 'schwenk', 'schuetze', 2, 'r'], [47, 'keil', 'stachel', 5, 0.5]],
          terrain: [{ kind: 'meteore', t: 9, dur: 13, every: 1.1, size: [14, 28], fest: 0.25, speed: [55, 85] }, { kind: 'mauer', t: 27, stufe: 1 }, { kind: 'plattform', t: 38, x: 0.26, w: 100, h: 44, speed: 62, color: '#ffb84d', guns: [[-27, 20], [27, 20]] }],
          /* Dangler nur dort, wo in den nächsten zehn Sekunden keine Mauer und keine Plattform durch ihre Fäden fährt; Puffer gern neben Minen, ihre Stacheln zünden sie */
          waves: [[1, 'puffer', 4, 0.8, 's'], [4.5, 'schuetze', 3, 0.6, 's'], [8.5, 'dangler', 3, 0.8, 's'], [13, 'minenleger', 1, 0, 0.5], [16, 'puffer', 3, 0.8, 'r'], [17, 'mine', 4, 0.4, 'r'], [20.5, 'koppler', 2, 1.4, 'v'], [24, 'schuetze', 3, 0.5, 's'],
            [30, 'stachel', 5, 0.4, 'z'], [33, 'elster', 1, 0, 0.2], [35, 'minenleger', 2, 1, 'v'], [40, 'puffer', 4, 0.7, 's'], [44.5, 'dangler', 3, 0.7, 'z']] },
        { name: 'The Bulwark', dmg: 1.2, guard: { type: 'nyx', name: 'Nyx', stufe: 5, hp: 4600, zeit: 18, cr: 9000 },   // der Rivale zum ersten Mal: Er flieht und lässt eine Waffe fallen
          einfluege: [[8, 'schwenk', 'schuetze', 2, 'l'], [30, 'heck', 'drone', 3, 'treppe'], [41, 'keil', 'stachel', 4, 0.5]],
          terrain: [{ kind: 'mauer', t: 9, stufe: 1 }, { kind: 'mauer', t: 21, stufe: 2 }, { kind: 'mauer', t: 43, stufe: 2, tempo: 60 }],
          waves: [[1, 'koppler', 2, 1.2, 'v'], [5, 'puffer', 4, 0.7, 's'], [13, 'schuetze', 3, 0.5, 's'], [17, 'minenleger', 1, 0, 0.5], [24.5, 'puffer', 3, 0.7, 's'], [25, 'mine', 3, 0.5, 's'], [28, 'stachel', 5, 0.35, 'z'],
            [33, 'dangler', 4, 0.6, 's'], [36, 'schuetze', 3, 0.5, 'v'], [39, 'minenleger', 1, 0, 0.5], [41, 'elster', 1, 0, 0.8], [46, 'puffer', 4, 0.7, 'z'], [49, 'koppler', 1, 0, 0.5], [52, 'schuetze', 3, 0.4, 's']] },
        { name: alt('guertel').stages[1].name, dmg: 1.1,
          einfluege: [[10, 'schwenk', 'schuetze', 3, 'r'], [25, 'heck', 'drone', 3, 'treppe'], [38, 'keil', 'stachel', 4, 0.4]],
          terrain: [{ kind: 'meteore', t: 5, dur: 12, every: 0.9, size: [16, 36], fest: 0.35, speed: [55, 90] }, { kind: 'mauer', t: 22, stufe: 1, tempo: 60 }, { kind: 'mauer', t: 36, stufe: 2 }],
          waves: [[1, 'koppler', 2, 1.2, 'v'], [5, 'mine', 4, 0.4, 's'], [6, 'puffer', 4, 0.7, 's'], [8, 'minenleger', 2, 1, 'v'], [11.5, 'dangler', 3, 0.7, 's'], [16, 'schuetze', 3, 0.5, 's'], [20, 'elster', 1, 0, 0.8], [23, 'puffer', 4, 0.6, 'z'],
            [27, 'stachel', 6, 0.35, 'z'], [30, 'schuetze', 4, 0.5, 'v'], [34, 'koppler', 2, 1.6, 'v'], [39, 'minenleger', 2, 0.8, 'v'], [40, 'puffer', 5, 0.6, 's'], [44, 'schuetze', 4, 0.4, 's'], [48, 'dangler', 4, 0.6, 's']] }
      ]
    }),
    /* 8: Schilde. Stiller Anflug, dann einzelne Träger, dann Gruppen, dann ein Wächter mit Schild. Brocken stürzen auf gezeigter Bahn ins Loch und zerschlagen jeden Schild, durch den sie fliegen.
       Erebos trägt die Korona. */
    schlund: bau('schlund', {
      desc: 'Everything falls into the hole. The guards wear shields: lasers break them, falling rocks smash them.',
      ohneLinie: true, stufe: 8, hpMul: 7.5, dmgMul: 12.5, bossDmg: 0.5, bossEndlos: 0.37, bossHp: 2, bossGeld: 99000, creditMul: 70, reward: 360000, first: 58000, druck: { every: 10, boss: 12, art: ['jagd'] },
      schilde: [{ panzer: 1 }, { panzer: 1, brutschiff: 2, guard: 1 }, { panzer: 1, brutschiff: 1, glutling: 4 }],
      stages: [
        { name: alt('schlund').stages[0].name, dmg: 1.1, druck: { every: 14, boss: 12, art: ['jagd'] }, guard: wache('schlund', 0, { arm: 'blase_kanone_gewehr:7', hp: 6500, zeit: 17, cr: 15000 }),
          einfluege: [[27, 'keil', 'glutling', 3, 0.5], [36, 'heck', 'drone', 2, 'rand'], [45, 'kette', 'glutling', 4, 0.3]],
          /* Switchbacks kennen kein Gelände und sind rund zwölf Sekunden im Bild: in Etappe 2 nur vor und nach dem Gang */
          /* die ersten zwanzig Sekunden: nur Geröll, das vorbeizieht, und ein einzelner Schildträger am Ende */
          terrain: [{ kind: 'meteore', t: 3, dur: 15, every: 1.7, size: [14, 32], fest: 0.3, speed: [45, 65] }, { kind: 'brocken', t: 25, n: 1, every: 3 }, { kind: 'brocken', t: 37, n: 2, every: 2.6 }, { kind: 'brocken', t: 49, n: 2, every: 2.2 }],
          waves: [[13, 'glutling', 5, 0.6, 's'], [21, 'panzer', 1, 0, 0.5], [23, WYRMLING, 1, 0, 0.5], [28, 'kamikaze', 6, 0.5, 'r'], [32, 'panzer', 2, 1.2, 'v'], [33.5, 'angler', 2, 1.4, 'v'], [40, WYRMLING, 2, 1.4, 'v'], [42, 'brutschiff', 1, 0, 0.5],
            [46, 'panzer', 2, 0.8, 'v'], [48, 'angler', 1, 0, 0.5], [50, 'glutling', 4, 0.3, 'z']] },
        { name: alt('schlund').stages[1].name, dmg: 0.72, guard: wache('schlund', 1, { arm: 'strahl_licht_streu:5', hp: 5000, zeit: 14, cr: 15000, every: 8.5 }),
          einfluege: [[8, 'keil', 'glutling', 4, 0.5], [38, 'kette', 'glutling', 4, 0.7], [46, 'heck', 'drone', 2, 'schiff']],
          terrain: [
            { kind: 'brocken', t: 8, n: 3, every: 2 },
            { kind: 'gang', t: 17, speed: 80, step: 110, color: '#ff7a5a', walls: [[0.1, 0.1], [0.26, 0.12], [0.3, 0.26], [0.14, 0.32], [0.28, 0.3], [0.32, 0.14], [0.14, 0.14]], guns: [[1, 'l'], [2, 'r'], [3, 'r'], [4, 'l']] },
            { kind: 'brocken', t: 40, n: 4, every: 1.8 }
          ],
          waves: [[1, 'glutling', 4, 0.35, 's'], [1.5, 'angler', 1, 0, 0.5], [3.5, WYRMLING, 1, 0, 0.35], [6, 'panzer', 2, 0.8, 'v'], [11, 'brutschiff', 1, 0, 0.5], [20, 'glutling', 5, 0.35, 0.5], [30, 'glutling', 4, 0.35, 0.5],
            [35, 'panzer', 2, 0.6, 'v'], [37, 'hueter', 2, 1, 'v'], [39, 'angler', 2, 1.4, 'v'], [40, 'kamikaze', 6, 0.4, 'r'], [42, WYRMLING, 2, 1.4, 'v'], [45, 'brutschiff', 1, 0, 0.5]] },
        { name: alt('schlund').stages[2].name, dmg: 0.95,
          einfluege: [[6, 'kette', 'glutling', 4, 0.6], [17, 'heck', 'drone', 3, 'treppe'], [34, 'keil', 'glutling', 4, 0.4]],
          terrain: [{ kind: 'brocken', t: 6, n: 3, every: 1.8 }, { kind: 'brocken', t: 20, n: 4, every: 1.5 }, { kind: 'brocken', t: 35, n: 5, every: 1.3 }, { kind: 'brocken', boss: 12, wieder: 21, n: 2, every: 2.2 }],
          waves: [[1, 'glutling', 5, 0.35, 's'], [5, 'panzer', 3, 0.6, 's'], [8, 'hueter', 2, 0.6, 'v'], [10, 'kamikaze', 6, 0.4, 'r'], [12, WYRMLING, 1, 0, 0.5], [14, 'brutschiff', 1, 0, 0.5], [16.5, 'angler', 2, 1.4, 'v'], [23, WYRMLING, 2, 1.4, 'v'], [25, 'angler', 2, 1.4, 'v'],
            [28, 'kamikaze', 7, 0.3, 's'], [32, 'panzer', 3, 0.5, 's'], [36, 'brutschiff', 2, 0.8, 'v'], [39, 'glutling', 4, 0.35, 'r'], [41, WYRMLING, 2, 1.4, 'v'], [45, 'glutling', 3, 0.3, 'z']] }
      ]
    }),
    /* 10: das Finale der alten Kampagne, jetzt vor Echo, mit Lohn und Beute dieses Platzes (GELDKURVE.md), etwas weniger Schaden seit die Aegis schwächer ist (BALANCE.md 30).
       Seit Kronos den stärksten Stoff besser aushält, hat er weniger Leben und trifft härter: Der Kampf bleibt unter 70 s, wird aber nicht leichter (BALANCE.md 33).
       Seit er die Zeit zurückdreht, sind bossHp und bossDmg auf das Schiff abgestimmt, mit dem man hier ankommt: 60 bis 80 s, Treffer 1,5-mal so stark (BALANCE.md 42). */
    /* band: Hier kommt man mit der stärksten Ausrüstung an, die gewöhnlichen Gegner fielen, bevor sie schossen. Sie haben das zweieinhalbfache Grundleben und das Gummiband greift früher.
       Die Wächter haben festes Leben ohne Band; ihre Panzerung lässt sie jedes starke Schiff rund 10 s aufhalten (zeit, sonst wären es 19 s). Kronos bleibt davon unberührt (BALANCE.md 43). */
    /* Cuckoos kennen kein Gelände: nur zwischen den Toren und Plattformen, mit Luft danach */
    herzwerk: Object.assign({}, alt('herzwerk'), { ohneLinie: true, stufe: 9, kampf: 10, dmgMul: 23, wand: 0.6, bossHp: 0.8, bossDmg: 0.45, bossEndlos: 0.3, creditMul: 160, reward: 720000, first: 120000,
      band: { grund: 2.5, ref: 30, max: 2.5, wache: 0 },
      stages: alt('herzwerk').stages.map(function (s, i) { return Object.assign({}, s, s.guard ? { guard: Object.assign({}, s.guard, { hp: [10000, 14000][i], zeit: 12.5 }) } : null, { waves: [
        [
          [1, 'zahnling', 4, 0.5, 's'], [6, 'koppler', 2, 1.4, 'v'], [11, 'cuckoo', 1, 0, 0.2], [11.5, 'cuckoo', 1, 0, 0.46], [15, 'bollwerk', 2, 0.8, 'v'], [19, 'zahnling', 4, 0.4, 'z'], [23, 'stachel', 5, 0.5, 'r'], [28, 'zahnling', 4, 0.35, 's'],
          [32, 'koppler', 2, 1.4, 'v'], [36, WINDUP, 2, 0.8, 'v'], [41, 'stachel', 5, 0.4, 's'], [45, 'cuckoo', 3, 0.5, 'z'], [49, 'zahnling', 3, 0.4, 's']
        ], [
          [1, 'zahnling', 4, 0.4, 's'], [6, 'bollwerk', 2, 0.8, 'v'], [10, 'cuckoo', 3, 0.5, 's'], [14, 'koppler', 2, 1.4, 'v'], [18, 'zahnling', 4, 0.4, 'z'], [23, 'stachel', 5, 0.5, 'r'], [31, 'koppler', 2, 1.4, 'v'],
          [35, WINDUP, 2, 0.8, 'v'], [38, 'zahnling', 3, 0.4, 'z'], [43, 'stachel', 5, 0.4, 's'], [47, 'cuckoo', 3, 0.5, 's']
        ], [
          [1, 'koppler', 2, 1.4, 'v'], [4, 'zahnling', 5, 0.4, 's'], [9, 'stachel', 4, 0.5, 'r'], [13, 'bollwerk', 2, 0.8, 'v'], [18, 'cuckoo', 2, 0.6, 'v'], [22, 'koppler', 2, 1.4, 'v'], [26, WINDUP, 2, 0.8, 'v'],
          [29, 'zahnling', 4, 0.4, 's'], [31, 'cuckoo', 1, 0, 0.5], [34, 'stachel', 5, 0.4, 'z']
        ]
      ][i] }); }) })
  };

  /* Endgegner der Mission 8 (SP.KAMPAGNE.schlundBoss in js/data/kampagne.js): 'erebos' oder 'nyx'. Nyx kommt mit Waffen der Beutestufe dieser Mission und Leben für
     denselben Platz; Erebos gilt mit dem Sieg trotzdem als besiegt (bossVon), damit der Endlosmodus ihn kennt. Sein Black Sun gäbe es dann nur dort. */
  const BOSS8 = { erebos: { boss: 'erebos', bossVon: undefined, bossHp: 2, bossDmg: 0.5, nyxStufe: undefined, desc: SP.UMBAU.schlund.desc },
    nyx: { boss: 'nyx', bossVon: 'erebos', bossHp: 2.6, bossDmg: 0.6, nyxStufe: 7, desc: 'Everything falls into the hole. The guards wear shields: lasers break them, falling rocks smash them. And Nyx is back.' } };
  SP.schlundBoss = function (id) { Object.assign(SP.UMBAU.schlund, BOSS8[id] || BOSS8.erebos); };
  SP.schlundBoss(SP.KAMPAGNE.schlundBoss);
})();
