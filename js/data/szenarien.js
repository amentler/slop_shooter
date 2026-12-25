/* 30 feste Aufgaben zum Austarieren der Schwierigkeit: je Mission drei Ausrüstungen. Nur Werte. Kein Teil der Kampagne.
   Grundlage ist die Geldkurve (GELDKURVE.md, js/model/geldkurve.js): So viel Geld hat man bis dahin verdient, und das kauft ein durchschnittlicher Spieler
   davon, der auch das Übliche gefunden hat.
     knapp   – die Mission davor eben geschafft: Der erste Anlauf geht meist schief, 3 bis 5 Versuche (Mission 1 bis 3: 2 bis 4)
     passend – dazu einmal gescheitert oder die Mission davor wiederholt: 2 bis 3 Versuche (ab Mission 7: 2,5 bis 3,5)
     stark   – dasselbe noch einmal: 1 bis 2 Versuche, deutlich leichter, fordert aber noch
   Mission 7 bis 10 sind älter: aus gemessenen Kampagnenläufen (BALANCE.md, Abschnitt 18), noch nicht aus der Geldkurve.
   Felder: budget = Geld laut Geldkurve · wert = Neupreis beim Zusammenstellen; er liegt über dem Budget, weil Funde nichts kosten. Ändern sich Preise oder
     Einnahmen, meldet es der Selbsttest (js/tests/geldkurve.js); neu rechnen: node tools\balance\ausruestung.js -schreiben ·
     m = Mission ab 0 · schiff · waffen = Schlüssel "id:stufe:feuerrate:krit" in der Reihenfolge der Belegung (der erste sitzt in
     der Hauptfassung) · co = Waffe des Co-Piloten (braucht das Gerät copilot) · kuehler = Stufe der Waffenkühler, eine Zahl für alle
     besetzten Plätze oder eine je Platz (letzter: Kanzel) · geraete = "id:stufe" · attr = Stufen je Attribut, eine Zahl für alle oder eine
     Liste wie SP.ATTRS (Hülle, Schild, Tempo, Wendigkeit, Aufladung, Fähigkeit, Kühlung, Energie) · wing = Wingmen ·
     ziel = Zielwerte [von, bis] des Messpiloten: versuche je Mission · treffer je Minute · verlust = tiefster Einbruch im siegreichen
     Durchgang: so viel % von Hülle + Schild fehlten im schlimmsten Augenblick (nicht die Summe aller Treffer: Weil der Schild nachlädt, käme der
     Flug des Auftraggebers mit der Aegis sonst auf 189 %, obwohl seine Hülle heil blieb – so gezählt waren es höchstens 40 %) · boss, waechter = Dauer in s · heiss = % der Zeit überhitzt
   Rechnung und Leihen: js/model/szenarien.js · Messen: tools/balance/szenarien.ps1 · Selbst fliegen: Hauptmenü, „Scenarios". */
(function () {
  'use strict';
  const SP = window.SP;

  /* Zielwerte je Art; Versuche und Treffer hängen dazu von der Mission ab */
  const ART = {
    knapp:   { verlust: [75, 100], boss: [45, 110], waechter: [12, 40], heiss: [0, 10] },
    passend: { verlust: [65, 95], boss: [40, 90],  waechter: [10, 30], heiss: [0, 5] },
    stark:   { verlust: [50, 85], boss: [35, 75],  waechter: [8, 25],  heiss: [0, 3] }
  };
  const VERSUCHE = { knapp: [[2, 4], [3, 5], [3, 5]], passend: [[1.5, 3], [2, 3], [2.5, 3.5]], stark: [[1, 2], [1, 2], [1, 2]] }, TREFFER = [[6, 14], [5, 11], [4, 10]];   // Mission 1–3, 4–6, 7–10
  const MIS = ['truemmer', 'nebel', 'zitadelle', 'guertel', 'traeger', 'schlund', 'spiegelmeer', 'zwielicht', 'treibjagd', 'herzwerk'];   // sz(1 … 10): Mission nach Kennung, nicht nach Platz
  const sz = function (m, art, name, o) {
    const g = m <= 3 ? 0 : m <= 6 ? 1 : 2;
    return Object.assign({ id: 'm' + m + '-' + art, m: SP.missionIdx(MIS[m - 1]), art: art, name: name }, o, { ziel: Object.assign({ versuche: VERSUCHE[art][g], treffer: TREFFER[g] }, ART[art], o.ziel) });
  };

  SP.SZENARIEN = [
    /* Mission 1 bis 6: Budget, Neupreis und Ausrüstung stammen aus tools/balance/ausruestung.js, nicht von Hand ändern */
    /* 1 Trümmerfeld: ohne Geld, noch keine Funde */
    sz(1, 'knapp', 'First launch', { budget: 0, wert: 600, schiff: 'vanguard', waffen: ['blase:1', null], kuehler: [0, 0], geraete: [], attr: [0, 0, 0, 0, 0, 0, 0, 0] }),
    sz(1, 'passend', 'First coins spent', { budget: 10975, wert: 22900, schiff: 'vanguard', waffen: ['brand:2:0:1', 'blase:2'], kuehler: [0, 0], geraete: ['kapgen:1'], attr: [2, 4, 3, 0, 2, 0, 2, 2] }),
    sz(1, 'stark', 'Stiletto with napalm', { budget: 21950, wert: 36400, schiff: 'stilett', waffen: ['napalm:2:1:1'], kuehler: [1], geraete: ['kapgen:1'], attr: [2, 2, 2, 1, 2, 0, 3, 2] }),
    /* 2 Ionen-Nebel */
    sz(2, 'knapp', 'Vanguard with Forge Blow', { budget: 24655, wert: 55900, schiff: 'vanguard', waffen: ['kanone_streu_flamme_stoss:3:1:0', 'blase_welle:3'], kuehler: [1, 0], geraete: ['kapgen:1'], attr: [3, 3, 3, 2, 2, 0, 4, 4] }),
    sz(2, 'passend', 'First new ship: Magpie', { budget: 50075, wert: 99000, schiff: 'sammler', waffen: ['kanone_streu_flamme_stoss:3:2:1', 'gewehr_blase_welle:2:1:0'], kuehler: [1, 0], geraete: ['kapgen:1', 'energie:1', 'kuehler:1'], attr: [4, 4, 5, 2, 3, 0, 3, 4] }),
    sz(2, 'stark', 'Early Phantom', { budget: 75490, wert: 148800, schiff: 'phantom', waffen: ['kanone_streu_flamme_stoss:3:0:3', 'blase:3:1:3', 'schrot:2:0:5'], kuehler: [2, 1, 1], geraete: ['energie:1', 'kuehler:2'], attr: [6, 5, 3, 3, 5, 2, 5, 2] }),
    /* 3 Zitadelle: Bosswaffen des Goliath und der Hydra */
    sz(3, 'knapp', 'Fresh Phantom', { budget: 79925, wert: 205400, schiff: 'phantom', waffen: ['kanone_streu_flamme_stoss:3:1:1', 'blase:3:2:1', 'napalm:3:1:3'], kuehler: [3, 1, 0], geraete: ['energie:1', 'kuehler:1'], attr: [6, 6, 6, 6, 5, 4, 6, 6] }),
    sz(3, 'passend', 'Hedgehog with Hydra Bite', { budget: 120995, wert: 317800, schiff: 'igel', waffen: ['kanone_streu_flamme_stoss:3:4:5', 'blase_welle_drohne_blitz:3:4:7'], kuehler: [2, 3], geraete: ['kapgen:2', 'energie:1', 'panzer:3', 'panzer:2', 'kuehler:2', 'repair:2'], attr: [6, 6, 6, 6, 6, 6, 6, 6] }),
    sz(3, 'stark', 'Phantom, well tuned', { budget: 162065, wert: 389500, schiff: 'phantom', waffen: ['kanone_streu_flamme_stoss:3:5:7', 'blase:3:5:6', 'ion:3:4:7'], kuehler: [4, 4, 4], geraete: ['schub:1', 'energie:1', 'kuehler:3'], attr: [6, 6, 6, 6, 6, 6, 6, 6] }),
    /* 4 Minengürtel */
    sz(4, 'knapp', 'Freshly bought Falcon', { budget: 163775, wert: 233800, schiff: 'falke', waffen: ['gewehr_blase_welle:3:4:4', 'welle_strahl_blitz_stoss:3:5:5', 'blase_flamme_welle:3:2:4'], kuehler: [3, 3, 2], geraete: ['schub:1', 'kapgen:1', 'energie:2', 'kuehler:1'], attr: [3, 3, 3, 3, 3, 3, 3, 4] }),
    sz(4, 'passend', 'Tandem with a co-pilot', { budget: 227335, wert: 396100, schiff: 'tandem', waffen: ['welle_strahl_blitz_stoss:4:5:5', 'kanone_streu_flamme_stoss:3:6:5'], co: 'blase:3:3:3', kuehler: [4, 3, 0, 0, 0, 0], geraete: ['schub:1', 'kapgen:1', 'energie:2', 'panzer:2', 'kuehler:2', 'copilot:1'], attr: [6, 4, 7, 6, 5, 5, 6, 6] }),
    sz(4, 'stark', 'Dynamo with Deep Echo', { budget: 290890, wert: 488800, schiff: 'dynamo', waffen: ['kanone_streu_flamme_stoss:3:6:4', 'welle_strahl_blitz_stoss:4:6:5', 'photonenlanze:4:2:4'], kuehler: [4, 4, 3], geraete: ['schub:1', 'manoever:1', 'kapgen:3', 'energie:1', 'energie:1', 'panzer:2', 'kuehler:2', 'repair:2'], attr: [7, 6, 4, 7, 5, 6, 6, 7] }),
    /* 5 Schwarmträger: Waffen bis Stufe 4 */
    sz(5, 'knapp', 'Salamander with Spider Web', { budget: 286525, wert: 605600, schiff: 'salamander', waffen: ['gewehr_streu_laser_blitz:4:4:5', 'welle_strahl_blitz_stoss:4:6:7', 'kanone_streu_flamme_stoss:3:7:6'], kuehler: [4, 4, 4], geraete: ['schub:1', 'kapgen:1', 'panzer:3', 'kuehler:2', 'kuehler:1'], attr: [7, 7, 7, 7, 7, 7, 7, 7] }),
    sz(5, 'passend', 'Dynamo in top shape', { budget: 386515, wert: 712400, schiff: 'dynamo', waffen: ['gewehr_streu_laser_blitz:4:6:8', 'welle_strahl_blitz_stoss:4:6:9', 'gewehr_blase_welle:4:5:6'], kuehler: [4, 4, 2], geraete: ['schub:1', 'manoever:1', 'kapgen:4', 'energie:1', 'energie:1', 'panzer:4', 'kuehler:3', 'repair:3'], attr: [7, 7, 7, 7, 7, 7, 7, 7] }),
    sz(5, 'stark', 'Corsair bought on a shoestring', { budget: 486500, wert: 1104900, schiff: 'corsair', waffen: ['welle_strahl_blitz_stoss:4:8:7', 'gewehr_streu_laser_blitz:4:8:7', 'ion:4:8:5', 'kanone_streu_flamme_stoss:4:7:6'], kuehler: [4, 4, 3, 3], geraete: ['schub:1', 'manoever:1', 'kapgen:4', 'energie:2', 'energie:3', 'panzer:4', 'kuehler:3', 'kuehler:3', 'repair:3', 'traktor:1'], attr: [8, 8, 8, 8, 8, 8, 8, 8] }),
    /* 6 Schlund: Waffen bis Stufe 5 */
    sz(6, 'knapp', 'Bulwark with Deep Echo', { budget: 459385, wert: 876200, schiff: 'schildwall', waffen: ['blase:4:7:7', 'welle_strahl_blitz_stoss:5:10:10', 'gewehr_streu_laser_blitz:4:7:8'], kuehler: [4, 4, 4], geraete: ['schub:1', 'kapgen:4', 'kapgen:4', 'energie:2', 'energie:2', 'kuehler:4'], attr: [7, 7, 7, 7, 7, 7, 7, 7] }),
    sz(6, 'passend', 'Corsair with boss weapons', { budget: 611985, wert: 1382100, schiff: 'corsair', waffen: ['gewehr_streu_laser_blitz:4:9:10', 'welle_strahl_blitz_stoss:4:10:10', 'gauss:3', 'kanone_streu_flamme_stoss:5:10:10'], kuehler: [4, 4, 4, 4], geraete: ['schub:1', 'manoever:1', 'kapgen:4', 'energie:4', 'energie:2', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:4', 'traktor:1'], attr: [8, 8, 8, 8, 8, 8, 8, 8] }),
    sz(6, 'stark', 'Corsair with a co-pilot', { budget: 764585, wert: 1378000, schiff: 'corsair', waffen: ['welle_strahl_blitz_stoss:4:9:9', 'gewehr_streu_laser_blitz:5:9:9', 'drachen:3:8:6', 'kanone_streu_flamme_stoss:4:9:9'], co: 'explosiv:4', kuehler: [4, 4, 4, 4, 0, 0], geraete: ['schub:1', 'manoever:1', 'kapgen:4', 'energie:4', 'energie:3', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:4', 'traktor:1', 'copilot:1'], attr: [8, 8, 8, 8, 8, 8, 8, 8] }),
    /* Ab hier von Hand zusammengestellt, noch ohne Budget: Die Kampagne wird dort umgebaut */
    /* 7 Spiegelmeer: Waffen bis Stufe 6 */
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
