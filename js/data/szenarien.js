/* 30 feste Aufgaben zum Austarieren der Schwierigkeit: je Mission drei Ausrüstungen, Kennung m<Nummer der Mission>-<Art>. Nur Werte. Kein Teil der Kampagne.
   Mission 5 fehlt: Dort fliegt man ein geliehenes Flugzeug, die eigene Ausrüstung zählt nicht (js/data/einsaetze.js).
   Grundlage ist die Geldkurve (GELDKURVE.md, js/model/geldkurve.js): So viel Geld hat man bis dahin verdient, und das kauft ein durchschnittlicher Spieler
   davon, der auch das Übliche gefunden hat.
     knapp   – die Mission davor eben geschafft: Der erste Anlauf geht meist schief, 3 bis 5 Versuche (Mission 1 bis 3: 2 bis 4)
     passend – dazu einmal gescheitert oder die Mission davor wiederholt: 2 bis 3 Versuche (ab Mission 7: 2,5 bis 3,5)
     stark   – dasselbe noch einmal: 1 bis 2 Versuche, deutlich leichter, fordert aber noch
   m11-stark ist die Aegis des Auftraggebers, von Hand und ohne Budget (fest: true).
   Felder: budget = Geld laut Geldkurve · wert = Neupreis beim Zusammenstellen; er liegt über dem Budget, weil Funde nichts kosten. Ändern sich Preise oder
     Einnahmen, meldet es der Selbsttest (js/tests/geldkurve.js); neu rechnen: node tools\balance\ausruestung.js -schreiben ·
     mis = Kennung der Mission, m = ihr Platz ab 0 (setzt js/data/aufstellung.js) · schiff · waffen = Schlüssel "id:stufe:feuerrate:krit" in der Reihenfolge der Belegung (der erste sitzt in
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
  const VERSUCHE = { knapp: [[2, 4], [3, 5], [3, 5]], passend: [[1.5, 3], [2, 3], [2.5, 3.5]], stark: [[1, 2], [1, 2], [1, 2]] }, TREFFER = [[6, 14], [5, 11], [4, 10]];   // Mission 1–3, 4–6, 7–11
  const MIS = SP.KAMPAGNE.plan[2];   // sz(1 … 11): Mission nach Kennung
  const sz = function (m, art, name, o) {
    const g = m <= 3 ? 0 : m <= 6 ? 1 : 2;
    return Object.assign({ id: 'm' + m + '-' + art, mis: MIS[m - 1], m: m - 1, art: art, name: name }, o, { ziel: Object.assign({ versuche: VERSUCHE[art][g], treffer: TREFFER[g] }, ART[art], o.ziel) });
  };

  SP.SZENARIEN = [
    /* Budget, Neupreis und Ausrüstung stammen aus tools/balance/ausruestung.js, nicht von Hand ändern */
    /* 1 Trümmerfeld: knapp und passend sind beide die Startausrüstung (SP.START_GEAR, js/tests/startwaffen.js wacht darüber); stark ist nur für die Rückkehr mit Geld
       und taugt nicht zum Austarieren */
    sz(1, 'knapp', 'First launch', { budget: 0, wert: 3200, schiff: 'vanguard', waffen: ['kanone:1', 'lader:1'], kuehler: [0, 0], geraete: [], attr: [0, 0, 0, 0, 0, 0, 0, 0] }),
    sz(1, 'passend', 'First launch, second try', { budget: 10330, wert: 3200, schiff: 'vanguard', waffen: ['kanone:1', 'lader:1'], kuehler: [0, 0], geraete: [], attr: [0, 0, 0, 0, 0, 0, 0, 0] }),
    sz(1, 'stark', 'Stiletto with a fresh fusion', { budget: 20660, wert: 40100, schiff: 'stilett', waffen: ['kanone_gewehr_blitz:2:2:0'], kuehler: [1], geraete: ['kapgen:1'], attr: [2, 3, 2, 1, 2, 0, 2, 2] }),
    /* 2 Ionen-Nebel */
    sz(2, 'knapp', 'Vanguard with Forge Blow', { budget: 24040, wert: 55900, schiff: 'vanguard', waffen: ['kanone_streu_flamme_stoss:3:1:0', 'blase_welle:3'], kuehler: [1, 0], geraete: ['kapgen:1'], attr: [3, 3, 3, 2, 2, 0, 4, 4] }),
    sz(2, 'passend', 'First new ship: Magpie', { budget: 47990, wert: 88200, schiff: 'sammler', waffen: ['kanone_streu_flamme_stoss:2:1:1', 'plasmasturm:2:0:2'], kuehler: [1, 1], geraete: ['kapgen:1', 'energie:1', 'kuehler:1'], attr: [5, 4, 3, 5, 3, 1, 2, 1] }),
    sz(2, 'stark', 'Early Phantom', { budget: 71940, wert: 126900, schiff: 'phantom', waffen: ['kanone_streu_flamme_stoss:2:1:2', 'photonenbombe:2:0:2', 'napalm:3:1:2'], kuehler: [2, 2, 0], geraete: ['energie:1', 'kuehler:1'], attr: [4, 5, 4, 3, 4, 2, 5, 5] }),
    /* 3 Schlafende Riesen: Bosswaffen des Goliath und der Hydra */
    sz(3, 'knapp', 'Fresh Phantom', { budget: 76355, wert: 210700, schiff: 'phantom', waffen: ['kanone_streu_flamme_stoss:3:1:3', 'blase:3:1:2', 'supernova:3:1:4'], kuehler: [1, 1, 0], geraete: ['energie:1', 'kuehler:1'], attr: [6, 6, 6, 6, 6, 4, 6, 6] }),
    sz(3, 'passend', 'Hedgehog, armored up', { budget: 113360, wert: 305600, schiff: 'igel', waffen: ['kanone_streu_flamme_stoss:3:5:8', 'blase_welle:3:4:2'], kuehler: [1, 0], geraete: ['kapgen:1', 'energie:1', 'panzer:3', 'panzer:2', 'kuehler:1', 'repair:2'], attr: [6, 6, 6, 6, 6, 6, 6, 6] }),
    sz(3, 'stark', 'Phantom, well tuned', { budget: 150365, wert: 320100, schiff: 'phantom', waffen: ['kanone_streu_flamme_stoss:3:3:7', 'blase:3:3:5', 'supernova:3:4:7'], kuehler: [3, 2, 2], geraete: ['schub:1', 'energie:1', 'kuehler:1'], attr: [6, 6, 6, 6, 6, 6, 6, 6] }),
    /* 4 Zitadelle */
    sz(4, 'knapp', 'Freshly bought Falcon', { budget: 178070, wert: 202600, schiff: 'falke', waffen: ['napalm:3:3:5', 'kanone_streu_flamme_stoss:3:2:5', 'photonenlanze:2:0:5'], kuehler: [2, 2, 1], geraete: ['schub:1', 'kapgen:1', 'energie:1', 'kuehler:1'], attr: [4, 5, 3, 3, 3, 3, 3, 3] }),
    sz(4, 'passend', 'Tandem with a co-pilot', { budget: 239645, wert: 368400, schiff: 'tandem', waffen: ['kanone_streu_flamme_stoss:3:3:7', 'schrot:3:3:7'], co: 'blase:4:3:4', kuehler: [3, 1, 0, 0, 0, 0], geraete: ['schub:1', 'kapgen:1', 'energie:3', 'panzer:2', 'kuehler:1', 'traktor:1', 'copilot:2'], attr: [7, 7, 3, 4, 4, 5, 6, 5] }),
    sz(4, 'stark', 'Dynamo with Forge Blow', { budget: 301215, wert: 457600, schiff: 'dynamo', waffen: ['explosiv:4:6:4', 'kanone_streu_flamme_stoss:4:5:6', 'laser_blase_welle:3:5:4'], kuehler: [3, 2, 1], geraete: ['schub:1', 'manoever:1', 'kapgen:2', 'energie:2', 'energie:1', 'panzer:2', 'kuehler:2', 'repair:1'], attr: [7, 7, 5, 6, 4, 4, 7, 5] }),
    /* 6 Minengürtel */
    sz(6, 'knapp', 'Bulwark with Deep Echo', { budget: 550020, wert: 795300, schiff: 'schildwall', waffen: ['flak:5:3:7', 'welle_strahl_blitz_stoss:4:5:10', 'kanone_streu_flamme_stoss:3:5:8'], co: 'laser_blase_welle:4:4:7', kuehler: [4, 3, 3, 0, 0, 0], geraete: ['schub:1', 'kapgen:4', 'kapgen:4', 'energie:3', 'energie:2', 'kuehler:3', 'copilot:2'], attr: [7, 7, 7, 7, 7, 7, 7, 7] }),
    sz(6, 'passend', 'Corsair with a co-pilot', { budget: 707390, wert: 1253600, schiff: 'corsair', waffen: ['kanone_streu_flamme_stoss:3:7:9', 'welle_strahl_blitz_stoss:4:8:9', 'streubomben:3:6:8', 'photon:5:7:9'], co: 'blase:5:7:7', kuehler: [4, 4, 3, 2, 0, 0], geraete: ['schub:2', 'manoever:2', 'kapgen:4', 'energie:3', 'energie:3', 'panzer:4', 'kuehler:3', 'kuehler:2', 'repair:4', 'traktor:2', 'copilot:2'], attr: [8, 8, 7, 7, 7, 8, 8, 8] }),
    sz(6, 'stark', 'Freshly bought Sentinel', { budget: 864755, wert: 1378200, schiff: 'posten', waffen: ['supernova:4:9:10', 'welle_strahl_blitz_stoss:4:9:10', 'kanone_streu_flamme_stoss:3:8:9', 'photon:5:7:9'], kuehler: [4, 4, 4, 1], geraete: ['schub:2', 'kapgen:4', 'energie:4', 'energie:1', 'panzer:4', 'panzer:4', 'kuehler:4', 'kuehler:1', 'repair:3'], attr: [8, 8, 8, 8, 5, 8, 8, 6] }),
    /* 7 Kernschmelze */
    sz(7, 'knapp', 'Sentinel on a budget', { budget: 855800, wert: 1050600, schiff: 'posten', waffen: ['kanone_streu_flamme_stoss:3:7:8', 'gewehr_streu_laser_blitz:5:6:8', 'welle_strahl_blitz_stoss:4:7:10', 'supernova:4:7:10'], kuehler: [4, 4, 4, 4], geraete: ['schub:3', 'kapgen:2', 'energie:4', 'energie:2', 'panzer:4', 'panzer:4', 'kuehler:4', 'kuehler:1', 'repair:1'], attr: [8, 7, 3, 3, 3, 3, 5, 4] }),
    sz(7, 'passend', 'Sentinel with Spider Web', { budget: 1022650, wert: 1224400, schiff: 'posten', waffen: ['kanone_streu_flamme_stoss:4:8:8', 'gewehr_streu_laser_blitz:5:7:10', 'welle_strahl_blitz_stoss:4:8:10', 'supernova:4:7:10'], kuehler: [4, 4, 4, 4], geraete: ['schub:3', 'kapgen:4', 'energie:4', 'energie:2', 'panzer:4', 'panzer:4', 'kuehler:4', 'kuehler:2', 'repair:4'], attr: [8, 7, 5, 5, 4, 5, 6, 5] }),
    sz(7, 'stark', 'Corsair fully loaded', { budget: 1189495, wert: 1837100, schiff: 'corsair', waffen: ['welle_strahl_blitz_stoss:4:9:10', 'gewehr_streu_laser_blitz:5:9:10', 'supernova:5:9:10', 'kanone_streu_flamme_stoss:4:9:10'], co: 'blase:5:9:10', kuehler: [4, 4, 4, 4, 0, 0], geraete: ['schub:2', 'manoever:2', 'kapgen:4', 'energie:4', 'energie:4', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:4', 'traktor:2', 'copilot:4'], attr: [8, 8, 8, 8, 8, 8, 8, 8] }),
    /* 8 Schlund */
    sz(8, 'knapp', 'Sentinel with Plasma Storm', { budget: 1382710, wert: 1630700, schiff: 'posten', waffen: ['plasmasturm:5:7:10', 'gewehr_streu_laser_blitz:6:8:10', 'welle_strahl_blitz_stoss:4:8:10', 'kanone_streu_flamme_stoss:4:8:10'], kuehler: [4, 4, 4, 4], geraete: ['schub:3', 'kapgen:4', 'energie:4', 'energie:3', 'panzer:4', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:4'], attr: [8, 8, 8, 8, 8, 8, 8, 8] }),
    sz(8, 'passend', 'Corsair with Twin Stars', { budget: 1780795, wert: 1643900, schiff: 'corsair', waffen: ['zwillingsgestirn:6:6:10', 'welle_strahl_blitz_stoss:5:10:10', 'photonenlanze:5:6:4', 'gauss:5:9:10'], co: 'sonnenlanze:6:3:0', kuehler: [4, 4, 4, 4, 0, 0], geraete: ['schub:3', 'manoever:2', 'kapgen:4', 'energie:4', 'energie:4', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:4', 'traktor:2', 'copilot:4'], attr: [8, 8, 8, 8, 8, 8, 8, 8] }),
    sz(8, 'stark', 'Freshly bought Aegis', { budget: 2178880, wert: 2250100, schiff: 'aegis', waffen: ['napalm:7:4:6', 'welle_strahl_blitz_stoss:4:9:10', 'gewehr_streu_laser_blitz:5:9:10', 'zwillingsgestirn:6:0:7', 'supernova:5:2:2'], co: 'streubomben:6:3:3', kuehler: [4, 4, 4, 4, 4, 0], geraete: ['kapgen:4', 'kapgen:4', 'energie:3', 'energie:4', 'panzer:4', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:4', 'copilot:3'], attr: [10, 9, 4, 4, 4, 4, 6, 6] }),
    /* 9 Spiegelbild */
    sz(9, 'knapp', 'Banshee, all offense', { budget: 2174770, wert: 1871200, schiff: 'banshee', waffen: ['schwarzesonne:6:7:3', 'gewehr_streu_laser_blitz:4:9:10', 'welle_strahl_blitz_stoss:6:10:10', 'photon:5:9:10', 'napalm:6:3:2'], kuehler: [4, 4, 4, 4, 4], geraete: ['schub:3', 'manoever:3', 'kapgen:4', 'energie:4', 'energie:4', 'kuehler:4', 'kuehler:4', 'traktor:2'], attr: [8, 8, 8, 8, 8, 8, 8, 8] }),
    sz(9, 'passend', 'Aegis with Black Sun', { budget: 2625755, wert: 2787500, schiff: 'aegis', waffen: ['schwarzesonne:6:8:8', 'welle_strahl_blitz_stoss:4:10:10', 'gewehr_streu_laser_blitz:5:9:9', 'zwillingsgestirn:6:5:9', 'gauss:7:5:7'], co: 'napalm:6:5:3', kuehler: [4, 4, 4, 4, 4, 0], geraete: ['kapgen:4', 'kapgen:4', 'energie:4', 'energie:4', 'panzer:4', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:4', 'copilot:3'], attr: [10, 10, 5, 7, 7, 6, 10, 7] }),
    sz(9, 'stark', 'Aegis, well tuned', { budget: 3076735, wert: 3508200, schiff: 'aegis', waffen: ['schwarzesonne:6:10:10', 'welle_strahl_blitz_stoss:5:9:10', 'gewehr_streu_laser_blitz:5:9:10', 'kanone_streu_flamme_stoss:4:9:10', 'streubomben:7:6:7'], co: 'napalm:7:6:9', kuehler: [4, 4, 4, 4, 4, 0], geraete: ['kapgen:4', 'kapgen:4', 'energie:4', 'energie:4', 'panzer:4', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:4', 'copilot:4'], attr: [10, 10, 10, 9, 6, 10, 10, 10] }),
    /* 10 Echo */
    sz(10, 'knapp', 'Aegis with Kaleidoscope', { budget: 3514165, wert: 3597900, schiff: 'aegis', waffen: ['zwillingsgestirn:6:5:10', 'gewehr_streu_laser_blitz:5:9:10', 'welle_strahl_blitz_stoss:5:10:10', 'kaleidoskop:7:4:10', 'gauss:7:3:1'], co: 'schwarzesonne:6:10:10', kuehler: [4, 4, 4, 4, 4, 0], geraete: ['kapgen:4', 'kapgen:4', 'energie:4', 'energie:4', 'panzer:4', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:4', 'copilot:4'], attr: [10, 10, 10, 10, 10, 10, 10, 10], wing: 1 }),
    sz(10, 'passend', 'Freshly bought Seraph', { budget: 4158395, wert: 3161600, schiff: 'seraph', waffen: ['schwarzesonne:6:10:10', 'kaleidoskop:7:8:9', 'gewehr_streu_laser_blitz:5:10:10', 'plasmasturm:7:4:8'], kuehler: [4, 4, 4, 4], geraete: ['schub:4', 'manoever:3', 'kapgen:4', 'kapgen:4', 'energie:4', 'energie:4', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:4', 'traktor:3'], attr: [9, 9, 4, 4, 4, 4, 7, 8], wing: 1 }),
    sz(10, 'stark', 'Aegis with Sun Lance', { budget: 4802620, wert: 3782800, schiff: 'aegis', waffen: ['schwarzesonne:6:10:10', 'welle_strahl_blitz_stoss:6:10:10', 'kaleidoskop:7:7:10', 'zwillingsgestirn:6:7:10', 'sonnenlanze:8:7:3'], co: 'drachen:6:7:6', kuehler: [4, 4, 4, 4, 4, 0], geraete: ['kapgen:4', 'kapgen:4', 'energie:4', 'energie:4', 'panzer:4', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:4', 'copilot:4'], attr: [10, 10, 10, 10, 10, 10, 10, 10], wing: 1 }),
    /* 11 Herzwerk */
    sz(11, 'knapp', 'Aegis fully upgraded', { budget: 5295820, wert: 4043500, schiff: 'aegis', waffen: ['schwarzesonne:6:10:10', 'welle_strahl_blitz_stoss:6:10:10', 'kaleidoskop:7:10:10', 'gauss:7:10:10', 'gauss:8:2:0'], co: 'napalm:6:4:3', kuehler: [4, 4, 4, 4, 4, 0], geraete: ['kapgen:4', 'kapgen:4', 'energie:4', 'energie:4', 'panzer:4', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:4', 'copilot:4'], attr: [10, 10, 10, 10, 10, 10, 10, 10], wing: 1 }),
    sz(11, 'passend', 'Seraph fully upgraded', { budget: 6496815, wert: 4423800, schiff: 'seraph', waffen: ['photonenlanze:8:10:10', 'kaleidoskop:7:10:10', 'gewehr_streu_laser_blitz:6:10:10', 'schwarzesonne:6:10:10'], kuehler: [4, 4, 4, 4], geraete: ['schub:4', 'manoever:4', 'kapgen:4', 'kapgen:4', 'energie:4', 'energie:4', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:4', 'traktor:4'], attr: [10, 10, 10, 10, 10, 10, 10, 10], wing: 1 }),
    /* Ausrüstung des Auftraggebers, mit der ihm das Herzwerk (damals Mission 10) zu leicht war: 16 Treffer in 268 s, keine Hülle verloren (vor der neuen Hitze-Regel) */
    sz(11, 'stark', 'The client\'s Aegis', { fest: true, schiff: 'aegis', waffen: ['brandhagel:4:10:10', 'kanone_blase_drohne:4:10:10', 'streu_laser_drohne:4:10:10', 'drohne:7:10:10', 'napalm:8:10:10'], co: 'streu_blase_eis:5:10:10', kuehler: 4, geraete: ['kapgen:4', 'kapgen:4', 'energie:4', 'energie:4', 'panzer:4', 'panzer:4', 'kuehler:4', 'kuehler:4', 'repair:4', 'copilot:4'], attr: 10 })
  ];
})();
