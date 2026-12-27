/* Endlosmodus (ENDLOS.md): Themen, Rollen, Rhythmus, Steigerung, Grenzen und Einnahmen des Etappengenerators. Nur Werte.
   Programm: js/model/endlosplan.js. Alle Zahlen sind gerechnete Startwerte; END-7 misst sie nach.
   G = Gefahr im Maß der Missionen (4,5 liegt zwischen Mission 4 und 5), C = Zahl der abgeschlossenen Missionen beim Start. */
(function () {
  'use strict';
  const SP = window.SP;

  SP.ENDLOS = {
    abC: 3,        // der Modus öffnet nach Mission 3; darunter rechnet der Generator mit 3
    sektor: 5,     // Etappen je Sektor
    versuche: 20,  // so viele Anläufe je Plan, danach die feste Ersatzetappe (ersatz)
    locker: 10,    // ab diesem Anlauf gilt die Regel „nicht im selben Abschnitt der Vorgängeretappe" nicht mehr
    wegMax: 8,     // so viele Einträge behält der Laufstand in weg

    /* ---------- Gefahr (3.1) ----------
       start: Gefahr der ersten Etappe (c: true = dazu kommt C) · bis: [[Etappe, Zuwachs je Etappe bis zu dieser], …, [null, danach]] */
    gefahr: {
      schiff: { start: -0.5, c: true, bis: [[9, 0.25], [17, 0.35], [null, 0.5]] },
      neu: { start: 1, c: false, bis: [[11, 0.35], [21, 0.45], [null, 0.6]] }
    },
    /* Karten der Zwischenstation (4): g = Aufschlag auf die Gefahr nur dieser Etappe, cr = Faktor auf die Einnahme.
       Beute-Schwerpunkte und sichtbare Nachteile kommen mit END-5 als weitere Felder dieser Zeilen. */
    karten: [{ id: 'kurs', name: 'Stay on Course', g: 0, cr: 1 }, { id: 'umweg', name: 'Detour', g: 0.35, cr: 1.3 }],

    /* ---------- Rhythmus (2.2): Plätze im Sektor ----------
       dichte = Faktor auf das Budget · anteil = Anteil an den Einnahmen · abschluss: 'welle' | 'gruppe' | 'boss' · bau = Zeile in bau ·
       gelaende = Anteil der Etappen dieses Platzes mit Gelände (sofern das Thema welches hat) · ohne = dort nie diese Geländearten */
    plaetze: [
      { rolle: 'Opener', dichte: 0.8, anteil: 0.8, abschluss: 'welle', bau: 'voll', gelaende: 0.3 },
      { rolle: 'Mechanic', dichte: 1, anteil: 0.8, abschluss: 'welle', bau: 'voll', gelaende: 1 },
      { rolle: 'Duel', dichte: 1, anteil: 1.1, abschluss: 'gruppe', bau: 'voll', gelaende: 0.3, ohne: ['gang', 'plattform'] },
      { rolle: 'Onslaught', dichte: 1.1, anteil: 0.8, abschluss: 'welle', bau: 'voll', gelaende: 0.8 },
      { rolle: 'Boss', dichte: 1, anteil: 1.5, abschluss: 'boss', bau: 'boss', gelaende: 0 }
    ],
    /* Abschluss einer Etappe. gruppe: Ersatzgruppe, bis es Zwischengegner gibt (END-6 ersetzt die Zeile durch zwischengegner);
       ein Typ, der bei dieser Gefahr noch nicht auftreten darf, wird durch statt ersetzt (mal-fache Anzahl). */
    abschluss: {
      gruppe: { name: 'Substitute group', waves: [[54, 'panzer', 2, 1.5, 'v'], [55, 'bollwerk', 2, 1, 'v'], [56, 'jaeger', 6, 0.4, 's']], statt: 'jaeger', mal: 2 }
    },
    zwischengegner: [],   // END-6: { id, ab: G, … }
    /* vor: ein Boss kommt frühestens, wenn G ≥ seine Mission − vor · hast: so viel schneller läuft seine Uhr (Bewegung, Ankündigung, Abstand der Angriffe;
       seine Geschosse fliegen wie sonst). Der Kampf ist kürzer als in der Kampagne (Ziel 30–45 s, 2.2), dafür dichter (BALANCE.md 34).
       leben: Faktor auf sein Leben, wenn seine Fähigkeiten den Kampf verlängern (Kronos dreht die Zeit zurück und heilt sich dabei) */
    boss: { vor: 2, hast: 1.2, leben: { kronos: 0.65 } },

    /* ---------- Bauplan einer Etappe (2.3) ----------
       Abschnitt: von–bis in Sekunden, druck = Faktor auf das Budget (0 = Pause, keine Wellen), zieht = woher die Wellen kommen:
       typen (feste Liste) | leit (Leitgegner des Themas im Wechsel) | rollen (so viele verschiedene Rollen aus der Liste aus, im Wechsel);
       masse: true = im Wechsel mit Masse. Reicht nichts davon, füllt Masse auf (in jedem Abschnitt erlaubt). */
    bau: {
      voll: [
        { id: 'auftakt', von: 2, bis: 12, druck: 0.7, typen: ['drone', 'jaeger', 'querlaeufer'] },
        { id: 'thema', von: 12, bis: 26, druck: 0.9, leit: true },
        { id: 'pause', von: 26, bis: 30, druck: 0 },
        { id: 'druck', von: 30, bis: 46, druck: 1.2, rollen: 2, aus: ['fern', 'flanke', 'sperre', 'traeger', 'stuetze'] },
        { id: 'schluss', von: 46, bis: 54, druck: 1.4, rollen: 1, aus: ['sperre', 'fern', 'flanke'], masse: true }
      ],
      boss: [
        { id: 'auftakt', von: 2, bis: 12, druck: 0.7, typen: ['drone', 'jaeger', 'querlaeufer'] },
        { id: 'druck', von: 12, bis: 25, druck: 1.2, rollen: 2, aus: ['fern', 'flanke', 'sperre'] }
      ]
    },
    takt: 4,   // Sekunden zwischen zwei Wellen eines Abschnitts
    /* Entlastung einzelner Etappen: Etappe → Anteil der Gegner, der wegfällt. Zuerst Flankenwellen in den Abschnitten aus, wo sie auf den
       Fernkampf treffen, dann andere Wellen dort. Budget, Einnahmen und Druck bleiben. */
    entlasten: { etappen: { 3: 0.035 }, aus: ['druck', 'schluss'] },
    /* Budget je Abschnitt = Dauer × B(G) × druck × dichte, bezahlt mit den Grund-Credits der Typen. B(G) = start + je × (G − 1), höchstens max.
       ueber = so viel darf ein Abschnitt sein Budget überziehen · Anzahl einer Karte: von- bis bis-fach, Abstand mindestens abstand s */
    budget: { start: 12, je: 4, max: 34, ueber: 0.15, von: 0.6, bis: 1.5, abstand: 0.1 },

    /* ---------- Rollen (2.3) ----------
       Jeder Gegnertyp, der in Wellen vorkommt, hat genau eine Rolle; ein Typ ohne Zeile bleibt aus dem Vorrat. */
    rollen: {
      masse: ['drone', 'jaeger'],
      flanke: ['querlaeufer', 'spalter', 'kamikaze', 'hetzer'],
      fern: ['schuetze', 'bollwerk', 'spiegler', 'zahnling'],
      sperre: ['minenleger', 'stachel', 'panzer', 'glutling', 'koppler'],
      traeger: ['brutschiff'],
      stuetze: ['hueter', 'elster']
    },
    /* flanke: höchstens so viele Wellen je Abschnitt · fern: höchstens so viele im Zeitfenster (s) · sperre: höchstens eine Art je Abschnitt ·
       traeger: höchstens so viele je Etappe, nie im Gang · stuetze: höchstens so viele Wellen je Etappe · starr: Rollen, deren Anzahl nicht angepasst wird */
    regeln: { flanke: 2, fern: 6, fernFenster: 8, traeger: 2, stuetze: 1, starr: ['stuetze'] },
    vertreter: 'jaeger',   // vertritt einen Leitgegner, der bei dieser Gefahr noch nicht auftreten darf
    typAb: 1,              // ein Typ tritt frühestens auf, wenn G ≥ Mission seines ersten Auftritts − typAb
    /* Elite-Wellen der Kampagne bleiben aus dem Vorrat; Elitegegner macht das Gewitter aus einzelnen Gegnern des Plans (sturm.stufen, elite) */

    /* ---------- Themen (2.4) ----------
       Kennung = Kennung der Herkunftsmission (SP.LEVELS): Name, Farbe, Kulisse, Boss und Randdruck kommen von dort.
       leit = Leitgegner · gelaende = Geländearten, die aus dieser Mission kopiert werden dürfen · mechanik = END-6.
       Eine Mission ohne Zeile ist ein Thema ohne Leitgegner und ohne Gelände. */
    themen: {
      truemmer: { leit: ['jaeger', 'panzer'], gelaende: [], mechanik: null },
      nebel: { leit: ['querlaeufer', 'schuetze'], gelaende: [], mechanik: null },
      zitadelle: { leit: ['spalter', 'schuetze'], gelaende: [], mechanik: null },
      guertel: { leit: ['minenleger', 'bollwerk'], gelaende: ['meteore', 'plattform'], mechanik: null },
      traeger: { leit: ['brutschiff', 'stachel'], gelaende: ['gang'], mechanik: null },
      schlund: { leit: ['stachel', 'bollwerk'], gelaende: ['meteore', 'plattform', 'gang'], mechanik: null },
      spiegelmeer: { leit: ['spiegler', 'schuetze'], gelaende: ['spiegel', 'gang'], mechanik: null },
      zwielicht: { leit: ['glutling', 'bollwerk'], gelaende: ['sturm', 'nacht', 'grenze'], mechanik: null },
      treibjagd: { leit: ['hetzer', 'querlaeufer'], gelaende: ['renner', 'biss', 'gang'], mechanik: null },
      herzwerk: { leit: ['zahnling', 'spalter'], gelaende: ['tor', 'plattform'], mechanik: null }
    },
    /* Gelände: Kopien aller Einträge einer Art aus einer Etappe der Herkunftsmission; geändert werden nur Startzeit und Seite.
       start = der erste Eintrag beginnt in diesem Bereich (s) · spaet = spätere Einträge entfallen · fest = Arten, die ihre Zeit behalten ·
       begleit = Arten, die nicht als eigene Geländeart zählen und aus derselben Etappe mitkommen · spiegelbar = Arten, die auch
       seitenverkehrt vorkommen · feldH = Höhe des Spielfelds (js/gfx/shapes.js), für die Dauer eines Gangs */
    gelaende: { start: [6, 12], spaet: 40, fest: ['nacht'], begleit: ['takt'], spiegelbar: ['gang', 'plattform', 'spiegel', 'sturm', 'tor', 'renner'], feldH: 700 },

    /* ---------- Steigerung (3.2) ----------
       Zeilen für G = 1 … 10, dazwischen bei Leben geometrisch, sonst linear; mehr = Zuschlag je weiterem G darüber (gleichmäßig, ohne
       Obergrenze). Dazu kommt der Faktor der Referenz aus veredelung: Leben und Boss nach den Waffen, Schaden nach den Geräten.
       leben, schaden = hpMul und dmgMul der Etappe; die Startwerte sind die Spalten der Kampagne (schaden geglättet, damit er nie fällt).
       boss = Leben des Bosses. tempo, schuss, takt = Faktor je G über 1 mit Obergrenze (Tempo der Gegner, Tempo der Geschosse,
       Teiler des Schussabstands); pxMax = kein Geschoss schneller als so viele px/s. */
    steig: {
      leben: [1, 1.4, 1.7, 3, 4, 4.2, 5, 7, 10, 14], lebenMehr: 1.4,
      schaden: [1.3, 3.3, 3.3, 4.2, 4.4, 5.6, 10, 12.4, 13, 18], schadenMehr: 0.8,
      boss: [3000, 4400, 6200, 8400, 12000, 17600, 23200, 31200, 41600, 56000], bossMehr: 2800,   // ab G 5 rund ein Viertel der Kampagne (dort 60–85 s Kampf), darunter weniger Abzug: Ziel 30–45 s (2.2); am 25.12.2026 um ein Fünftel gesenkt (BALANCE.md 34)
      tempo: { je: 0.02, max: 1.2 }, schuss: { je: 0.08, max: 1.6, pxMax: 340 }, takt: { je: 0.03, max: 1.3 },
      traeger: [[1, 1], [4, 2], [7, 3]]    // END-6: Waffenträger je Etappe ab G
    },
    /* Verschärfungen (3.4): gelten für einen Sektor und stehen auf der Karte. Wie viele zugleich, sagt sturm.stufen (regeln).
       tempo = Faktor auf das Tempo der Gegner · split = jeder so vielte Gegner zerfällt in zwei Scherben · kuehl = Anteil, um den die Waffen langsamer
       kühlen, luft = Hitze, die jeder Abschuss abführt · wall, staffel = zusätzliche Welle des Plans (t je Bauplan, nie in einem Gang) */
    verschaerfungen: [
      { id: 'rueckenwind', name: 'Tailwind', text: 'Enemies are 15% faster', tempo: 1.15 },
      { id: 'splitter', name: 'Shard Shells', text: 'Every 5th enemy bursts into shards', split: 5 },
      { id: 'heiss', name: 'Hot Front', text: 'Weapons cool slower, every kill vents heat', kuehl: 0.2, luft: 1.2 },
      { id: 'wall', name: 'Shield Wall', text: 'Two Bulwarks lead the last wave', welle: { typ: 'bollwerk', n: 2, gap: 0.5, x: 'v', t: { voll: 46, boss: 18 } } },
      { id: 'staffel', name: 'Hunter Wing', text: 'Four Strafers cross mid-stage', welle: { typ: 'querlaeufer', n: 4, gap: 0.5, x: 'v', t: { voll: 27, boss: 10 } } }
    ],

    /* ---------- Gewitter (3.7): ab Etappe ab wird es mit jeder Etappe voller, mit Sprüngen bei 10, 20 und 30 ----------
       Neben den Wellen des Plans fliegen Schwärme aus vielen schwachen Gegnern, auch während des Bosskampfs. Programm: js/game/sturm.js.
       veteran = mit eigenem Schiff und abgeschlossener Kampagne (C = 10) gilt schon die Stufe so vieler Etappen weiter: Schwärme ab Etappe 1.
       stufen: ab = Etappe · n + je je weiterer Etappe = Gegner je Schwarm (höchstens nMax) · takt = Sekunden zwischen zwei Schwärmen · feld = so viele
       Schwarmgegner höchstens zugleich im Bild · elite = Anteil der Wellengegner, die Elite sind (Abstand mindestens eliteAbstand s) · rache = Anteil der
       Abgeschossenen, die racheZahl letzte, langsame Schüsse grob auf das Schiff abgeben (höchstens racheJe Abgeschossene je Sekunde, bis racheStreu daneben) · geschosse = Grenze der Gegnergeschosse · regeln = Zahl der Verschärfungen.
       haerte = [Schaden, Obergrenze] jedes Treffers am Schiff als Faktor: mehr Treffer, dafür leichtere ·
       typen = Zusammensetzung · leben = Anteil am Leben des Typs · groesse = Größe im Bild · ramm = Grundschaden eines Zusammenstoßes (nimmt nicht den ganzen Schild) ·
       lohn = Anteil der Münzen einer Etappe, der bei den Schwärmen liegt (stuecke Münzen); die Summe der Etappe bleibt gleich · luecke = freie Bahn in jeder Formation (px) */
    sturm: {
      ab: 6, veteran: 6, nMax: 34, eliteAbstand: 4, racheTempo: 95, racheSchaden: 4, racheStreu: 0.55,
      stufen: [
        { ab: 6, haerte: [0.95, 0.9], n: 5, je: 0.5, takt: 5, feld: 14, elite: 0.04, rache: 0, racheJe: 0, racheZahl: 0, geschosse: 90, regeln: 0 },
        { ab: 10, haerte: [0.85, 0.75], n: 13, je: 0.4, takt: 3.8, feld: 28, elite: 0.08, rache: 0.25, racheJe: 4, racheZahl: 1, geschosse: 100, regeln: 1 },
        { ab: 20, haerte: [0.75, 0.6], n: 20, je: 0.4, takt: 3.4, feld: 40, elite: 0.12, rache: 0.4, racheJe: 6, racheZahl: 2, geschosse: 120, regeln: 2 },
        { ab: 30, haerte: [0.7, 0.5], n: 26, je: 0.2, takt: 2.9, feld: 50, elite: 0.16, rache: 0.5, racheJe: 8, racheZahl: 3, geschosse: 140, regeln: 3 }
      ],
      typen: ['drone', 'drone', 'jaeger', 'drone', 'kamikaze'], leben: 0.3, groesse: 0.85, ramm: 5, lohn: 0.2, stuecke: 25, luecke: 80,
      /* Kettenknall: Die Veredelung einer Waffe entscheidet, wie ihre Abschüsse platzen. ab = Veredelung, ab der die Stufe 1, 2 … gilt; je Stufe:
         radius des Knalls, glieder = so weit läuft die Kette durch einen Schwarm, funken = Blitze zu weiteren Gegnern, jeSek = höchstens so viele Knalle je Sekunde.
         schaden = Anteil vom Leben des Abgeschossenen, der Nachbarn trifft (Schwarmgegner platzen immer) · boss = Anteil vom Leben des Bosses je Knall ·
         glut = ab dieser Stufe brennen die Nachbarn nach · entladung = ab dieser Stufe zerreißt jeder so vielte Abschuss den ganzen Schwarm im Bild */
      knall: { ab: [3, 8, 16, 28, 45], radius: [44, 54, 64, 74, 86], glieder: [1, 2, 3, 4, 5], funken: [0, 1, 2, 3, 4], jeSek: [6, 9, 12, 16, 20],
        schaden: 0.2, boss: 0.002, glut: 3, entladung: { ab: 4, je: [45, 32], boss: 0.02 }, warten: 24 }
    },
    /* ---------- Bedrohung (3.8): richtet sich nach der Leistung, nicht nach der Ausrüstung. Programm: js/model/endlosplan.js, gebucht in js/model/endlos.js ----------
       Sie steigt um eine Stufe, wenn eine Etappe beim ersten Versuch gelang und Hülle + Schild nie unter leicht fielen, bleibt nach einem knappen Sieg und sinkt mit jeder Niederlage um eine.
       ab = erste Etappe je Art, nach der sie steigt (von null: der erste Sektor bleibt frei) · alt = Lauf aus einer Fassung ohne Bedrohung: eine Stufe je so vieler Etappen ohne Niederlage, höchstens max.
       Je Stufe: leben, boss = Faktor auf das Leben (hoch Stufe), sonst [Zuwachs, Grenze]. Als Faktor 1 + Zuwachs × Stufe: geld (Credits) · schaden · mehr (Gegner je Welle in derselben Zeit) ·
       schwarm (Gegner je Schwarm), dicht (Folge der Schwärme) · tempo · feuer (Schussfolge). kette = Anteil seines Lebens, den ein Kettenknall einem Schwarmgegner nimmt (ohne Bedrohung alles). Als Zahl dazu: gegner, feld, geschosse (Grenzen im Flug) · elite (Anteil), abstand (s zwischen zwei Elitegegnern) */
    bedrohung: {
      ab: { schiff: 1, neu: 6 }, leicht: 0.55, max: 99, alt: { je: 3, max: 10 },
      leben: 1.4, boss: 1.06, kette: [-0.08, 0.3], geld: [0.1, 4], schaden: [0.08, 2.4], mehr: [0.15, 2.5], schwarm: [0.1, 1.8], dicht: [0.06, 1.6], tempo: [0.015, 1.2], feuer: [0.05, 1.6],
      gegner: [1.5, 32], feld: [2, 54], geschosse: [5, 150], elite: [0.015, 0.35], abstand: [-0.25, 1.5]
    },
    /* Zielen (3.9): gilt mit eigenem Schiff immer, von null ab Bedrohung 1. zielt = Anteil der sonst senkrechten Schüsse, die aufs Schiff gehen, höchstens schraeg (Bogenmaß) neben der Senkrechten ·
       vorhalt = Anteil der Gegner, die mit vollem Vorhalt schießen, die übrigen zielen dorthin, wo das Schiff ist · erst = erster Schuss nach diesem Anteil des Schussabstands ·
       schwarm = so viel seltener schießen Schwarmgegner · rache = Streuung des ersten letzten Schusses, die weiteren fliegen im Fächer daneben · feuer = Typen, die sonst nie schießen */
    ziel: {
      zielt: 0.92, schraeg: 1.25, vorhalt: 0.5, erst: [0.15, 0.55], schwarm: 2, rache: 0.07,
      feuer: { drone: { every: 3.4, type: 'aim', speed: 140, dmg: 8 }, spalter: { every: 2.8, type: 'aim', speed: 150, dmg: 11 } }
    },
    schwerpunkte: [],      // END-5: Beute-Schwerpunkte der Karten

    /* ---------- Grenzen (3.5), gelten im Flug ----------
       gegner = lebende Gegner ohne Minen und Scherben (die Wellenuhr wartet) · klein = Minen und Scherben · geschosse = Gegnergeschosse ·
       arten = gleichzeitige Angriffsarten (Rollen je Abschnitt), mit Boss artenBoss · meteore = Brocken zugleich */
    grenzen: { gegner: 24, klein: 14, geschosse: 90, arten: 3, artenBoss: 2, meteore: 10, bahn: 70, warn: 0.55 },
    /* Abschlusskampf gegen Festhängen (2.2): ab so vielen Sekunden verliert der Abschlussgegner je Sekunde diesen Anteil seines Lebens */
    brennt: { ab: 45, je: 0.03 },

    /* ---------- Einnahmen (5.1) ----------
       W(G) = w0 × basis^(G − 1) bis gMax, darüber je G um den Anteil mehr von W(gMax) weiter (gleichmäßig). grund = Anteil von W je Etappe;
       schiff rechnet höchstens mit G = C + vorgriff; sind alle Missionen abgeschlossen, gilt diese Grenze nicht.
       teil = [Münzen, Abschluss, Etappenprämie] · quote = Anteil der Münzen, der eingesammelt wird */
    einnahme: { w0: 20000, basis: 1.65, gMax: 10, mehr: 0.25, grund: { schiff: 0.3, neu: 0.6 }, vorgriff: 1, teil: { welle: [0.6, 0.15, 0.25], gruppe: [0.6, 0.15, 0.25], boss: [0.45, 0.3, 0.25] }, quote: 0.9 },
    /* Zulage (5.5): hebt die Einnahme, sobald die Gegner schneller wachsen als das Geld, damit ein bis drei Wiederholungen immer eine spürbare
       Veredelung bezahlen. Maßstab ist der Bedarf: was vier Waffen und vier Geräte an Veredelung kosten, um mit den Gegnern der Etappe gleichzuziehen.
       Etappe samt Zulage bringt mindestens je = Anteil am Zuwachs des Bedarfs je Etappe (gemittelt von zurueck bis vor) und mindestens spuerbar =
       Anteil am ganzen Bedarf. niederlage = so viel davon bringt ein gescheiterter Versuch höchstens, anteilig nach den eingesammelten Münzen oder der
       Flugzeit gemessen an dauer Sekunden, je nachdem, was mehr ist: Wer noch zu schwach zum Abschießen ist, kommt so auch voran. Unter 1, damit ein Sieg immer mehr bringt. Mit Schiff geht die Zulage in die Veredelungskasse (js/model/veredeln.js), von null in die Laufkasse.
       Die Referenz der Gegner kennt die Zulage nicht: Sie macht den Spieler stärker, nicht die Gegner. */
    zulage: { je: 0.6, spuerbar: 0.06, zurueck: 2, vor: 3, niederlage: 0.9, dauer: 70 },
    /* Verstärkung (5.6): Jede Niederlage an einer Etappe hebt Hülle, Schild und Schaden um je, höchstens max; sie verfällt mit dem Sieg. Drei Niederlagen
       bringen so allein 15 %, dazu kommt, was die Zulage bezahlt. */
    verstaerkung: { je: 0.05, max: 1 },

    /* ---------- Veredelung (10): endlose Aufwertung neben der Stufe ----------
       Schritt n → n + 1 kostet p0 × (n + 1). Wirkung (js/model/veredelung.js): Faktor 1 + je × n auf den Schaden der Waffe, auf die Endwerte
       ganz des Schiffs (Hülle, Schild, Aufladung) und auf x der Geräte für teil (Kühler, Energiegenerator, Reparaturmodul); beim
       Co-Pilot-Sitz auf den Schaden der Co-Waffe. grenze = Geräte mit natürlicher Grenze: x wächst höchstens um den Anteil plus, der
       Waffenkühler höchstens bis kuehlMax; nach halb Schritten ist die Hälfte davon erreicht. max = größter lesbarer Wert.
       referenz = woran die Gegner wachsen: ein Spieler, der den Anteil waffen seiner Einnahmen gleichmäßig in nWaffen Waffen steckt und
       den Anteil geraete in nGeraete Geräte. paar: Zwei Panzerplatten +n heben die Hülle um 2 × n (ebenso Schildgeräte); im Mittel über
       Schiffe mit einer und mit zwei solchen Fassungen zählt ein Gerät der Referenz deshalb als paar × n. */
    veredelung: {
      p0: 5000, je: 0.2, max: 1000000,
      ganz: ['hull', 'shield', 'regen'], teil: ['cool', 'energy', 'repair'],
      grenze: { halb: 10, plus: { speed: 1, agile: 1, reach: 0.4 }, kuehlMax: 0.9 },
      referenz: { waffen: 0.3, nWaffen: 4, geraete: 0.3, nGeraete: 4, paar: 1.5 }
    },

    /* ---------- Ersatzetappe (2.5) ----------
       Fester Plan aus Typen der ersten Mission, falls keine Zuordnung aufgeht. */
    ersatz: {
      thema: 'truemmer', endboss: 'goliath',
      voll: [[2, 'drone', 6, 0.4, 0.3], [6, 'jaeger', 4, 0.7, 's'], [12, 'jaeger', 5, 0.6, 'z'], [18, 'schuetze', 2, 1.4, 'v'], [30, 'drone', 10, 0.25, 's'],
        [36, 'kamikaze', 5, 0.5, 'v'], [42, 'jaeger', 6, 0.5, 's'], [46, 'panzer', 1, 0, 0.5], [50, 'drone', 12, 0.22, 'z']],
      boss: [[2, 'drone', 6, 0.4, 0.3], [6, 'jaeger', 4, 0.7, 's'], [12, 'jaeger', 5, 0.6, 'z'], [18, 'schuetze', 2, 1.4, 'v'], [22, 'kamikaze', 5, 0.5, 'v']]
    }
  };
})();
