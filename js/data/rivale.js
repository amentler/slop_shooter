/* Nyx, der Rivale: ein Jäger, so klein und so wendig wie das eigene Schiff, mit Schild, Tarnung und sechs Waffen, die auch der Spieler haben kann.
   Nur Werte; Regeln: js/game/rivale.js, Gestalt: js/gfx/rivale.js, Beschreibung: GEGNER.md 8.7.
   Zwei Fassungen aus denselben Bausteinen:
     Zwischengegner  guard: { type: 'nyx', name, hp, zeit, cr, stufe = Stufe seiner Waffen } am Level: drei Waffen, zieht sich mit einem Rest Leben zurück, eine Waffe fällt.
                     In der Kampagne: Mission 6, Ende der zweiten Etappe (js/data/umbau.js)
     Endgegner       boss: 'nyx': drei Phasen mit drei, fünf und sechs Waffen; nyxStufe am Level = Stufe seiner Waffen. In der Kampagne vorbereitet für Mission 8: ein Schalter,
                     SP.KAMPAGNE.schlundBoss (js/data/kampagne.js)
   Vor aufstellung.js laden (sie rechnet die Mission der Proben um), nach szenarien.js (von dort kommt die Ausrüstung). */
(function () {
  'use strict';
  const SP = window.SP;
  SP.NYX = {
    farbe: '#c8ff3d', huelle: '#9d8bff', r: 20, hits: [[0, 2, 13], [-13, 3, 7], [13, 3, 7]],   // Trefferflächen in Grundmaßen: so groß wie das eigene Schiff
    /* Waffen in der Reihenfolge, in der sie dazukommen. x, y = Sitz am Schiff (Grundmaße, y nach vorn).
       leicht  feuert in Salven, Ansage und Schaden wie bei jedem Gegner (SP.ARMS). Dabei keine Strahlwaffe unter den ersten drei: Der Zwischengegner bliebe an ihr hängen (e.hold)
       schwer  lädt sichtbar auf, und Nyx steht dabei still: vor = Ansage (Grundzeit), rast = Anteil, ab dem die Richtung steht, dreh = so schnell zielt sie nach,
               n, arc, sp, r = Salve (Tempo mal Mission wie bei jedem Geschoss), dmg = Schaden vor dem Faktor der Mission, linie = Ziellinie über das ganze Feld, wk = Wirkung des Treffers (js/data/wirkung.js)
       sucht   die einzige suchende: Tempo und Drehung des Seeker Plasma Shot in Spielerhand (tempo = Waffe, nach der sie sich richtet; dreh wie w.homing in combat.js), zeit = so lange lenkt sie.
               Ausnahme von der Regel in SP.ARMS.lenk, vom Auftraggeber für diese eine Waffe verlangt; dafür der kleinste Schaden */
    waffen: [
      { id: 'blase_kanone_gewehr', x: -8, y: 9 },
      { id: 'blase_streu', x: 8, y: 9 },
      { id: 'blase_gewehr_lader', x: 0, y: 14, vor: 1.45, rast: 0.68, dreh: 2.6, n: 1, sp: 400, r: 7, dmg: 24, linie: true, wk: 'nyxLader' },
      { id: 'rail', x: -16, y: 5 },
      { id: 'blase_lader', x: 16, y: 5, vor: 1.6, rast: 0.6, dreh: 2.2, n: 1, sp: 150, r: 17, dmg: 27, wk: 'nyxBlase' },
      { id: 'blase_streu_drohne_lader', x: 0, y: -3, vor: 1.7, rast: 0.9, dreh: 3, n: 3, arc: 1.5, sp: 180, r: 6, dmg: 5, sucht: { tempo: 'blase_streu_drohne', dreh: 4.2, zeit: 1.5 } }
    ],
    /* Ausweichen: sieht = so weit voraus (Sekunden) bemerkt er ein Geschoss, reakt = so lange braucht er dafür, dauer und mal = Satz zur Seite, breit = Abstand, den er hält.
       Suchenden Geschossen weicht er nicht aus: dafür hat er die Tarnung */
    ausweichen: { sieht: 0.42, reakt: 0.1, dauer: 0.24, mal: 1.9, breit: 9, strahl: 0.4 },
    flug: { rand: 38, oben: 112, tief: 0.36, neben: [62, 150], weg: [0.6, 1.15], traege: 0.11 },   // neben = so weit neben der Bahn des Spielers fliegt er
    /* Tarnung: dauer Sekunden, darin füllt sich der leere Schild ganz; jeder Treffer verkürzt sie um kurz × Anteil am Leben, verirrte suchende Geschosse ausgenommen; ab stoer Sekunden Kürzung gilt sie als aufgebrochen: auf = Fenster danach.
       Läuft sie ungestört ab, taucht er mit einem Überfall auf: Er lädt sofort nacheinander hiebe schwere Waffen und feuert dabei die leichten;
       peil = Treffer suchender Geschosse bringen die nächste Tarnung näher (Sekunden × Anteil am Leben): Wer nur zielsucht, sieht ihn öfter verschwinden */
    tarn: { dauer: 4.6, kurz: 40, stoer: 1.3, auf: 2.4, bruch: 2.2, peil: 45, hiebe: 2 },
    schild: 0.15, wund: 1.45, voll: 34,   // Schild als Anteil des Lebens · Schaden im offenen Fenster · ab so vielen Geschossen wartet er
    /* Verhalten je Fassung und Phase: waffen = Zahl der Waffen, jagd = Sekunden zwischen zwei schweren Schüssen, offen = Fenster nach dem Schuss, gap = Pause zwischen leichten Salven, zugleich = so viele davon auf einmal,
       ruhe = Pause zwischen zwei Ausweichsätzen, tarn = Abstand der Tarnungen, eile = Ansage der schweren Waffen mal diesem Wert */
    wache: { waffen: 3, stufe: 3, jagd: 2.5, offen: 1.2, gap: 0.4, zugleich: 2, tempo: 270, ruhe: 1.5, tarn: 9, eile: 1, flucht: 0.15 },
    phasen: [
      { waffen: 3, jagd: 2.6, offen: 1.3, gap: 0.45, zugleich: 2, tempo: 285, ruhe: 1.4, tarn: 13, eile: 1 },
      { waffen: 5, jagd: 2.6, offen: 1.2, gap: 0.5, zugleich: 2, tempo: 300, ruhe: 1.2, tarn: 13, eile: 0.95 },
      { waffen: 6, jagd: 2.2, offen: 1.1, gap: 0.4, zugleich: 2, tempo: 320, ruhe: 1, tarn: 12, eile: 0.9 }
    ],
    ab: [0.68, 0.34], stufe: 4,   // Schwellen der Phasen · Stufe seiner Waffen als Endgegner: So bringen alle sechs beim Verkauf höchstens etwa die Hälfte der Prämie (GELDKURVE.md)
    beute: { erst: 6, wieder: 2 }   // Waffen, die der Endgegner beim ersten Sieg und bei Wiederholungen fallen lässt
  };
  /* Nicht aufzählbar wie das Spiegelbild: Keine Liste (Begegnungen, Händler, Endlosmodus) führt ihn; Missionen nennen ihn selbst */
  const stumm = function (o, k, v) { Object.defineProperty(o, k, { value: v, enumerable: false }); }, B = SP.NYX;
  stumm(SP.ENEMIES, 'nyx', { name: 'Nyx', hp: 700, r: B.r, speed: 270, ai: 'nyx', credits: 60, color: B.farbe });
  stumm(SP.BOSSES, 'nyx', { name: 'Nyx', hp: 19000, zeit: 40, r: B.r, credits: 33300, color: B.farbe, hit: { push: 0.6 } });
  stumm(SP.ARMS.boss, 'nyx', B.waffen.map(function (w) { return w.id + ':' + B.stufe; }));

  /* Zwei Proben für alle Spieler (Ansicht „Scenarios“) mit der passenden Ausrüstung ihrer Mission */
  const probe = function (id, von, name, ziel, karte) {
    const s = SP.SZENARIEN.filter(function (x) { return x.id === von; })[0];
    SP.PROBEN.push(Object.assign({}, s, { id: id, art: 'probe', name: name, sonder: true, ziel: Object.assign({}, s.ziel, ziel), karte: Object.assign({ id: id, name: name, tint: B.farbe, boss: null, druck: null, terrain: [] }, karte) }));
  };
  probe('pr-nyx1', 'm4-passend', 'Nyx: First Contact', { versuche: [1, 2], waechter: [15, 30] }, {
    kulisse: 'guertel', stufe: 4, desc: 'Someone is hunting in the mine belt. Small, fast, and gone before you can lock on.',
    hpMul: 3, dmgMul: 17, creditMul: 32, reward: 12000, first: 0,
    guard: { type: 'nyx', name: 'Nyx', hp: 3400, zeit: 17, cr: 4500 },
    waves: [[1, 'drone', 8, 0.3, 's'], [6, 'jaeger', 5, 0.4, 'z'], [11, 'schuetze', 3, 0.5, 's'], [15, 'jaeger', 6, 0.3, 'r']]
  });
  probe('pr-nyx2', 'm6-passend', 'Nyx: Showdown', { versuche: [1.5, 2.5], boss: [60, 90] }, {
    kulisse: 'schlund', stufe: 6, desc: 'Nyx is back, with twice the weapons. Aim for the moments when she stands still.',
    boss: 'nyx', hpMul: 4.2, dmgMul: 5.2, bossDmg: 1.32, creditMul: 40, reward: 85000, first: 21000,
    waves: [[1, 'drone', 12, 0.2, 's'], [6, 'jaeger', 6, 0.35, 'z'], [11, 'schuetze', 4, 0.4, 's'], [16, 'jaeger', 8, 0.25, 'r']]
  });
})();
