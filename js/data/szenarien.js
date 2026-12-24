/* 30 feste Aufgaben zum Austarieren der Schwierigkeit: je Mission drei Ausrüstungen. Nur Werte. Kein Teil der Kampagne.
     knapp   – was man bei zügigem Spiel mindestens hat: 3 bis 5 Versuche (Mission 1 bis 3: 2 bis 3)
     passend – was die Kampagne dann typischerweise hergibt: 2 bis 3 Versuche (Mission 1 bis 3: 1 bis 2, ab Mission 7: 2,5 bis 3,5)
     stark   – gut, aber nicht voll ausgebaut: 1 bis 2 Versuche, trotzdem geht mindestens 60 % der Gesundheit verloren
   Herkunft: gemessene Kampagnenläufe (bal.js, ?m=camp&pilot=4&kauf=phantom,corsair,aegis, vier Zufallsreihen), Stufen der Waffenfunde
   (SP.WEAPON_DROP) und Preise. Leistung und Leben dieser Läufe vor jeder Mission: BALANCE.md, Abschnitt 18.
   Felder: m = Mission ab 0 · schiff · waffen = Schlüssel "id:stufe:feuerrate:krit" in der Reihenfolge der Belegung (der erste sitzt in
     der Hauptfassung) · co = Waffe des Co-Piloten (braucht das Gerät copilot) · kuehler = Stufe der Waffenkühler, eine Zahl für alle
     besetzten Plätze oder eine je Platz (letzter: Kanzel) · geraete = "id:stufe" · attr = Stufen je Attribut, eine Zahl für alle oder eine
     Liste wie SP.ATTRS (Hülle, Schild, Tempo, Wendigkeit, Aufladung, Fähigkeit, Kühlung, Energie) · wing = Wingmen ·
     ziel = Zielwerte [von, bis] des Messpiloten: versuche je Mission · treffer je Minute · verlust = tiefster Einbruch im siegreichen
     Durchgang: so viel % von Hülle + Schild fehlten im schlimmsten Augenblick (nicht die Summe aller Treffer: Weil der Schild nachlädt, käme der
     Flug des Auftraggebers mit der Aegis sonst auf 189 %, obwohl seine Hülle heil blieb – so gezählt waren es höchstens 40 %) · boss, waechter = Dauer in s · heiss = % der Zeit überhitzt
   Rechnung und Leihen: js/model/szenarien.js · Messen: tools/balance/szenarien.ps1 · Selbst fliegen: Entwicklermodus, Prüfstand, „Szenarien". */
(function () {
  'use strict';
  const SP = window.SP;

  /* Zielwerte je Art; Versuche und Treffer hängen dazu von der Mission ab */
  const ART = {
    knapp:   { verlust: [70, 100], boss: [45, 110], waechter: [12, 40], heiss: [0, 10] },
    passend: { verlust: [65, 95], boss: [40, 90],  waechter: [10, 30], heiss: [0, 5] },
    stark:   { verlust: [60, 90], boss: [35, 75],  waechter: [8, 25],  heiss: [0, 3] }
  };
  const VERSUCHE = { knapp: [[2, 3], [3, 5], [3, 5]], passend: [[1, 2], [2, 3], [2.5, 3.5]], stark: [[1, 2], [1, 2], [1, 2]] }, TREFFER = [[6, 14], [5, 11], [4, 10]];   // Mission 1–3, 4–6, 7–10
  const MIS = ['truemmer', 'nebel', 'zitadelle', 'guertel', 'traeger', 'schlund', 'spiegelmeer', 'zwielicht', 'treibjagd', 'herzwerk'];   // sz(1 … 10): Mission nach Kennung, nicht nach Platz
  const sz = function (m, art, name, o) {
    const g = m <= 3 ? 0 : m <= 6 ? 1 : 2;
    return Object.assign({ id: 'm' + m + '-' + art, m: SP.missionIdx(MIS[m - 1]), art: art, name: name }, o, { ziel: Object.assign({ versuche: VERSUCHE[art][g], treffer: TREFFER[g] }, ART[art], o.ziel) });
  };

  SP.SZENARIEN = [
    /* 1 Trümmerfeld: 3 000 Credits Startkapital, noch keine Funde */
    sz(1, 'knapp', 'First launch', { schiff: 'vanguard', waffen: ['blase:1', 'kanone:1'], kuehler: 0, geraete: [], attr: 0 }),
    sz(1, 'passend', 'Starting funds spent', { schiff: 'vanguard', waffen: ['blase:2', 'explosiv:1'], kuehler: 0, geraete: [], attr: [0, 1, 0, 0, 0, 0, 0, 0] }),
    sz(1, 'stark', 'Long Barrel after the first failed flight', { schiff: 'stilett', waffen: ['explosiv:2'], kuehler: 0, geraete: [], attr: 1 }),
    /* 2 Ionen-Nebel: rund 21 000 nach Mission 1 */
    sz(2, 'knapp', 'Thrifty Vanguard', { schiff: 'vanguard', waffen: ['kanone_streu_flamme_stoss:1', 'elektroschuss:2'], kuehler: [1], geraete: [], attr: [3, 3, 2, 2, 1, 0, 3, 1] }),
    sz(2, 'passend', 'Magpie with Laser', { schiff: 'sammler', waffen: ['kanone_streu_flamme_stoss:2', 'laser:2'], kuehler: 1, geraete: ['energie:1'], attr: [3, 3, 2, 2, 2, 1, 2, 1] }),
    sz(2, 'stark', 'Early Phantom', { schiff: 'phantom', waffen: ['kanone_streu_flamme_stoss:2', 'laser:2', 'blase:1'], kuehler: 1, geraete: ['energie:1', 'kuehler:1'], attr: 2 }),
    /* 3 Zitadelle: Bosswaffe des Goliath oder der Hydra */
    sz(3, 'knapp', 'Vanguard at its limit', { schiff: 'vanguard', waffen: ['kanone_streu_flamme_stoss:3:0:1', 'laser_blase_flamme_blitz:2'], kuehler: 1, geraete: ['kapgen:1'], attr: [5, 5, 3, 4, 3, 0, 5, 3] }),
    sz(3, 'passend', 'Phantom with Hydra Bite', { schiff: 'phantom', waffen: ['blase_welle_drohne_blitz:3:1:1', 'explosiv:2', 'elektroschuss:3'], kuehler: 2, geraete: ['energie:1', 'kuehler:3'], attr: [4, 5, 4, 5, 4, 1, 5, 4] }),
    sz(3, 'stark', 'Armored Hedgehog', { schiff: 'igel', waffen: ['kanone_streu_flamme_stoss:3:3:2', 'blase_welle_drohne_blitz:3:3'], kuehler: 2, geraete: ['panzer:2', 'panzer:1', 'kapgen:1', 'energie:1', 'kuehler:2'], attr: 5 }),
    /* 4 Minengürtel: rund 68 000 nach Mission 3 */
    sz(4, 'knapp', 'Phantom without a switch', { schiff: 'phantom', waffen: ['frostkugel:3:2', 'stoss:3', 'flammenwerfer:3'], kuehler: 1, geraete: ['energie:1', 'kuehler:1'], attr: 5 }),
    sz(4, 'passend', 'Falcon with Railgun', { schiff: 'falke', waffen: ['rail:3:2:4', 'funkenhagel:3', 'welle_strahl_blitz_stoss:3:1'], kuehler: 1, geraete: ['energie:1', 'kuehler:2', 'schub:1', 'kapgen:1'], attr: 5 }),
    sz(4, 'stark', 'Tandem with rockets', { schiff: 'tandem', waffen: ['streubomben:3:3:4', 'kanone_streu_flamme_stoss:3'], co: 'elektroschuss:3:2', kuehler: 2, geraete: ['copilot:1', 'panzer:2', 'kapgen:2', 'energie:3', 'kuehler:2'], attr: 6 }),
    /* 5 Schwarmträger: rund 140 000 nach Mission 4, Waffen bis Stufe 4 */
    sz(5, 'knapp', 'Hot Salamander', { schiff: 'salamander', waffen: ['feuersturm:4:3', 'frosthagel:3:2', 'laser:4'], kuehler: 1, geraete: ['kuehler:2', 'panzer:1'], attr: 4 }),
    sz(5, 'passend', 'Dynamo with Spider Web', { schiff: 'dynamo', waffen: ['gewehr_streu_laser_blitz:4:4:3', 'froststrahl:4', 'explosiv:4:2'], kuehler: 2, geraete: ['energie:2', 'kuehler:3', 'kapgen:2', 'panzer:2', 'repair:1'], attr: 5 }),
    sz(5, 'stark', 'Corsair bought on a shoestring', { schiff: 'corsair', waffen: ['gewehr_streu_laser_blitz:4:6:4', 'kanone_streu_laser_blase:3', 'laser_blase_blitz:3', 'explosiv:4'], kuehler: 1, geraete: ['schub:1', 'kapgen:2', 'energie:2', 'energie:1', 'panzer:2', 'kuehler:4', 'repair:1'], attr: 5 }),
    /* 6 Schlund: rund 200 000 nach Mission 5, Waffen bis Stufe 5 */
    sz(6, 'knapp', 'Bulwark with broadsides', { schiff: 'schildwall', waffen: ['brandhagel:4:5:4', 'laser_blase_blitz:4', 'schrot:4'], kuehler: 2, geraete: ['kapgen:2', 'kapgen:1', 'energie:3', 'kuehler:3'], attr: 5 }),
    sz(6, 'passend', 'Corsair with Ember Brood', { schiff: 'corsair', waffen: ['gewehr_streu_laser_blitz:4:5:3', 'blase_flamme_drohne_stoss:4:4:3', 'prisma:4:3', 'lichtbogen:4'], kuehler: 1, geraete: ['schub:1', 'kapgen:3', 'energie:2', 'energie:1', 'panzer:3', 'kuehler:4', 'repair:1'], attr: 7 }),
    sz(6, 'stark', 'Upgraded Dynamo', { schiff: 'dynamo', waffen: ['gewehr_streu_laser_blitz:5:9:7', 'sonnenlanze:5:5:5', 'gewehr_streu_laser_flamme:5:5:4'], kuehler: 3, geraete: ['schub:2', 'manoever:1', 'kapgen:4', 'energie:3', 'energie:2', 'panzer:4', 'kuehler:4', 'repair:2'], attr: 7 }),
    /* 7 Spiegelmeer: rund 280 000 nach Mission 6, Waffen bis Stufe 6 */
    sz(7, 'knapp', 'Falcon stays aloft', { schiff: 'falke', waffen: ['gewehr_streu_laser_blitz:5:7:4', 'napalm:5:4', 'explosiv:5'], kuehler: 2, geraete: ['schub:2', 'manoever:1', 'kapgen:3', 'energie:4', 'kuehler:4'], attr: 7 }),
    sz(7, 'passend', 'Corsair with Black Sun', { schiff: 'corsair', waffen: ['gewehr_streu_laser_blitz:5:8:4', 'drohne:5:5', 'welle_strahl_blitz_stoss:5:3', 'schwarzesonne:5'], co: 'sonnenlanze:5', kuehler: 2, geraete: ['schub:1', 'manoever:1', 'kapgen:4', 'energie:3', 'energie:2', 'panzer:4', 'kuehler:4', 'kuehler:1', 'repair:1', 'copilot:3'], attr: 7 }),
    sz(7, 'stark', 'Corsair fully loaded', { schiff: 'corsair', waffen: ['gewehr_streu_laser_blitz:5:10:6', 'kanone_streu_laser_blase:5:5:3', 'streubomben:6:5', 'schwarzesonne:5:3:2'], co: 'laser:6', kuehler: 3, geraete: ['schub:2', 'manoever:1', 'kapgen:4', 'energie:4', 'energie:3', 'panzer:4', 'kuehler:4', 'kuehler:3', 'repair:2', 'copilot:4'], attr: 8 }),
    /* 8 Zwielicht: rund 350 000 nach Mission 7, Waffen bis Stufe 6 und 7 */
    sz(8, 'knapp', 'Corsair with frost', { schiff: 'corsair', waffen: ['kaleidoskop:5:6:4', 'frostkugel:6:5', 'lichtbogen:5', 'streubomben:6'], co: 'laser:6', kuehler: 2, geraete: ['schub:1', 'kapgen:4', 'energie:2', 'energie:2', 'panzer:3', 'kuehler:4', 'kuehler:1', 'repair:1', 'copilot:2'], attr: 7 }),
    sz(8, 'passend', 'Corsair with Kaleidoscope', { schiff: 'corsair', waffen: ['kaleidoskop:6:7:6', 'gewehr_streu_laser_blitz:5:6:4', 'napalm:6:5', 'streu_laser_eis:5'], co: 'kanone_gewehr_laser_welle:6', kuehler: 2, geraete: ['schub:2', 'manoever:1', 'kapgen:4', 'energie:4', 'energie:3', 'panzer:4', 'kuehler:4', 'kuehler:3', 'repair:2', 'copilot:4'], attr: 8 }),
    sz(8, 'stark', 'Freshly bought Aegis', { schiff: 'aegis', waffen: ['kaleidoskop:6:8:6', 'kanone_gewehr_streu_laser:6:6:4', 'streubomben:6:5', 'blase_flamme_drohne_stoss:5:4', 'drohne:6'], co: 'kanone_streu_laser_blase:6', kuehler: 2, geraete: ['kapgen:4', 'kapgen:2', 'energie:4', 'energie:3', 'panzer:4', 'panzer:2', 'kuehler:4', 'kuehler:3', 'repair:2', 'copilot:4'], attr: 6 }),
    /* 9 Treibjagd: rund 600 000 nach Mission 8, mit dem Erstbonus reicht es für die Aegis */
    sz(9, 'knapp', 'Corsair instead of Aegis', { schiff: 'corsair', waffen: ['zwillingsgestirn:7:8:6', 'glutvorhang:7:4', 'gewehr_streu_laser_blitz:6:4', 'kanone_welle:6'], co: 'rail:7', kuehler: 2, geraete: ['schub:2', 'manoever:1', 'kapgen:4', 'energie:4', 'energie:3', 'panzer:4', 'kuehler:4', 'kuehler:3', 'repair:2', 'copilot:4'], attr: 8 }),
    sz(9, 'passend', 'Aegis with Twin Stars', { schiff: 'aegis', waffen: ['zwillingsgestirn:7:7:6', 'brandhagel:6:6:4', 'kanone_gewehr_streu_laser:7:8:6', 'funkenhagel:6:3', 'stoss:6'], co: 'kanone_streu_blase_flamme:6', kuehler: 2, geraete: ['kapgen:4', 'kapgen:3', 'energie:4', 'energie:3', 'panzer:4', 'panzer:3', 'kuehler:4', 'kuehler:2', 'repair:2', 'copilot:4'], attr: [8, 8, 6, 6, 7, 6, 6, 7] }),
    sz(9, 'stark', 'Aegis with Railgun and ice', { schiff: 'aegis', waffen: ['prisma:8:10:10', 'zwillingsgestirn:8:9:8', 'streu_laser_eis:7:4', 'napalm:7:6:4', 'drohne:7:5'], co: 'kaleidoskop:7:5', kuehler: 3, geraete: ['kapgen:4', 'kapgen:4', 'energie:4', 'energie:4', 'panzer:4', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:3', 'copilot:4'], attr: 9 }),
    /* 10 Herzwerk: 1,4 Mio und mehr nach Mission 9, Waffen bis Stufe 9 */
    sz(10, 'knapp', 'Bare-bones Aegis', { schiff: 'aegis', waffen: ['zwillingsgestirn:7:4:2', 'streubomben:6:3', 'feuersturm:6:3', 'lichtbogen:6', 'gauss:6'], co: 'rail:7', kuehler: 2, geraete: ['kapgen:4', 'kapgen:2', 'energie:3', 'energie:3', 'panzer:4', 'panzer:2', 'kuehler:3', 'kuehler:3', 'repair:1', 'copilot:2'], attr: 7 }),
    sz(10, 'passend', 'Aegis with Fenris Pack', { schiff: 'aegis', waffen: ['fenrisrudel:8:7:5', 'streubomben:7:4:2', 'zwillingsgestirn:7:5:4', 'plasmasturm:6:3', 'welle_strahl_blitz_stoss:6'], co: 'welle_strahl_blitz_stoss:6', kuehler: 2, geraete: ['kapgen:4', 'kapgen:4', 'energie:4', 'energie:3', 'panzer:4', 'panzer:4', 'kuehler:4', 'kuehler:3', 'repair:2', 'copilot:4'], attr: 9 }),
    /* Ausrüstung des Auftraggebers, mit der ihm Mission 10 zu leicht war: 16 Treffer in 268 s, keine Hülle verloren (vor der neuen Hitze-Regel) */
    sz(10, 'stark', 'The client\'s Aegis', { schiff: 'aegis', waffen: ['brandhagel:4:10:10', 'kanone_blase_drohne:4:10:10', 'streu_laser_drohne:4:10:10', 'drohne:7:10:10', 'napalm:8:10:10'], co: 'streu_blase_eis:5:10:10', kuehler: 4, geraete: ['kapgen:4', 'kapgen:4', 'energie:4', 'energie:4', 'panzer:4', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:4', 'copilot:4'], attr: 10 })
  ];
})();
