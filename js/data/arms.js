/* Spielerwaffen bei Gegnern und ihre Beute (GEGNER.md, Abschnitt 8). Nur Werte.
   Ein Gegner trägt höchstens eine Waffe, ein Boss mehrere. Jede ist ein Schlüssel wie im Inventar: 'id:stufe'. Sie sieht aus
   wie beim Spieler, wird aber immer angekündigt und richtet eigenen Schaden an (dmg). Programm: js/game/enemy-weapons.js. */
(function () {
  'use strict';
  const SP = window.SP;

  SP.ARMS = {
    /* Schaden je Treffer am Spieler nach Art (vor dem Schadensfaktor der Mission) und Zuwachs je Waffenstufe über 1 */
    dmg: { bullet: 9, orb: 11, flame: 6, beam: 18, charge: 24, front: 17 }, perLvl: 0.04,
    /* Ankündigung in Sekunden (Grundzeit, gezeigt wird sie kürzer: SP.ANSAGE): Mündung lädt in Waffenfarbe auf; Gewehr und Strahl zeigen zusätzlich ihre Linie. Nach dem
       Anteil lock dreht die Waffe nicht mehr nach. */
    tele: { bullet: 0.22, orb: 0.25, flame: 0.32, beam: 0.55, charge: 0.55, aim: 0.42, front: 0.6 }, lock: 0.62,
    every: { bullet: 2.6, orb: 2.9, flame: 3.4, beam: 4.4, charge: 5, aim: 3.2, front: 4.4 },   // Sekunden zwischen zwei Salven
    speed: { bullet: 175, orb: 130, flame: 190, charge: 200, aim: 290, front: 230 },            // Geschosstempo (dazu 10 % je Mission)
    /* Wirkung beim Treffer, nach Waffe oder Zutat: push = Stärke des Stoßes (1 = kräftig), stun = Sekunden betäubt,
       root = Sekunden festgehalten. Nur Angriffe mit langer Ankündigung; leichte Geschosse haben keine. Dieselben Angaben
       tragen einzelne Gegner (def.hit: Rammen) und Bossangriffe. Was sie bewirken, steht in js/game/impact.js. */
    hit: { blase_gewehr: { stun: 0.35 }, lader: { push: 1 }, stoss: { push: 0.7 } },
    front: { reach: 190, arc: 1.5 },   // Stoßwelle eines Gegners: Reichweite und Öffnung; beides zeigt die Ankündigung genau
    /* Lenkende Geschosse: Waffen mit der Zutat „drohne“, dazu ab Stufe ab (js/data/stufen.js) die genannten Waffen normaler Gegner und Wächter
       (nur solche mit ein oder zwei Geschossen je Salve, damit Fächer lesbar bleiben). turn = Drehung in rad/s, zeit = Sekunden, in
       denen sie lenken, nah = Abstand zum Schiff, ab dem der Kurs steht: So schüttelt sie auch das trägste Schiff ab, wenn es
       rechtzeitig zur Seite fliegt (js/tests/druck.js). */
    lenk: { turn: 1.1, zeit: 1.9, nah: 170, ab: 5, waffen: ['explosiv', 'photon', 'blase_flamme_kanone', 'blase_licht_kanone', 'frostkugel', 'elektroschuss', 'blase_blitz_kanone'] },
    most: 5,                       // höchstens so viele Geschosse je Salve (der Spieler hat mehr)
    railFire: 0.05,                // Railgun: ein einziger Augenblick; die Spur danach ist harmlos
    beamFire: 0.55, beamMax: 11,   // Strahldauer in Sekunden, größte halbe Breite
    /* Beute: Quote, mit der ein Waffenträger beim Abschuss seine Waffe fallen lässt. Bosse lassen immer fallen – bossMost
       verschiedene ihrer Waffen. gap = Mindestabstand in Sekunden zwischen zwei Waffen normaler Träger. */
    drop: { klein: 0.08, gross: 0.22, elite: 0.8, boss: 1 }, bossMost: 2, gap: 12,
    big: 17,                       // ab diesem Radius gilt ein Gegner als „größer“ (Quote gross)
    /* Stufe der Beute: Gewichte für die getragene Stufe, eine, zwei, drei darunter. Es zählen nur Stufen, die in der Mission
       fallen dürfen (SP.WEAPON_DROP.lvl). Beispiel Laser 3 in Mission 4: Laser 2 (50 %), 1 (38 %), selten 3 (12 %). */
    lvl: [1, 4, 3, 1],
    /* Elitegegner: größer, zäher, golden gezeichnet, immer bewaffnet */
    elite: { size: 1.3, hp: 2.4, credits: 1.3, every: 0.75 },
    /* Sitz der sichtbar montierten Waffe [x, y] am Körper; ohne Eintrag am Bug */
    mount: { drone: [0, 6], jaeger: [0, 6], schuetze: [0, 0], panzer: [0, -4], querlaeufer: [0, 3], minenleger: [0, 5], bollwerk: [0, 6], spalter: [0, 2], brutschiff: [0, -6], geschuetz: [0, 0] },
    /* Wer trägt was, je Mission: Typ → [Anteil der Träger, Waffen zur Auswahl] */
    carry: [
      { drone: [0.05, 'blase_kanone:1'], jaeger: [0.2, 'blase_kanone:1', 'blase_welle:1'], schuetze: [0.5, 'blase_gewehr:1', 'blase:1'], panzer: [1, 'blase_streu:1', 'blase:1'] },
      { jaeger: [0.14, 'blase_welle:1', 'blase_kanone:1'], schuetze: [0.35, 'laser:1', 'blase_gewehr:1'], panzer: [1, 'flammenwerfer:1', 'blase:1', 'blase_streu:2'], querlaeufer: [0.3, 'blase_drohne:1'] },
      { jaeger: [0.12, 'blase_streu:2', 'blase_welle:2'], schuetze: [0.3, 'laser:2', 'blase_gewehr:2'], panzer: [0.9, 'blase_kanone_streu:2', 'flammenwerfer:2', 'blase_gewehr:2', 'stoss:2'], spalter: [0.4, 'blase_welle:2'], querlaeufer: [0.3, 'blase:2'] },
      { jaeger: [0.14, 'blase_kanone:3', 'blase_streu:3'], schuetze: [0.5, 'laser:3', 'blase_gewehr:3'], panzer: [1, 'blase_streu:3', 'explosiv:3'], minenleger: [0.7, 'blase:3'], bollwerk: [0.8, 'puls:3'], querlaeufer: [0.25, 'blase_drohne:3'], spalter: [0.3, 'blase_welle:3'], geschuetz: [0.5, 'laser:3'] },
      { jaeger: [0.2, 'blase_kanone_welle:4'], schuetze: [0.6, 'photon:4', 'laser:4'], bollwerk: [0.8, 'strahl_flamme_streu:4', 'puls:4', 'stoss:4'], brutschiff: [1, 'blase_streu:4'], querlaeufer: [0.25, 'blase_flamme_kanone:4'], spalter: [0.3, 'blase:4'], geschuetz: [0.4, 'laser:4'], drone: [0.04, 'blase_kanone:4'] },
      { jaeger: [0.25, 'blase_gewehr_streu:5'], schuetze: [0.5, 'rail:5', 'photon:5'], panzer: [1, 'strahl_licht_streu:5', 'explosiv:5'], bollwerk: [0.8, 'blase_kanone_gewehr:5', 'lanze:5'], brutschiff: [1, 'blase_gewehr:5'], minenleger: [0.8, 'blase_streu:5'], querlaeufer: [0.25, 'blase_drohne:5'], spalter: [0.3, 'blase_kanone:5'], geschuetz: [0.4, 'laser:5'], drone: [0.04, 'blase_streu:5'] }
    ],
    /* Waffen der Bosse. Die erste ist die Hauptwaffe (Farbe von Turm, Maul, Zangen). Sie dürfen über den Stufen der Mission
       liegen – fallen dann aber in erlaubter Stufe. */
    boss: {
      goliath: ['blase_kanone_streu:2', 'blase_lader:2'], hydra: ['lanze:2', 'blase_welle:2', 'blase_drohne:2'], leviathan: ['strahl_licht_streu:3', 'blase_kanone:3'],
      arachne: ['blase_gewehr_lader:4', 'laser:4'], matriarchin: ['strahl_flamme_streu:5', 'blase_drohne_lader:5'], erebos: ['rail:6', 'blase_streu_lader:6', 'stoss_lader:6']
    }
  };
})();
