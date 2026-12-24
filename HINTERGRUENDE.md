# Hintergründe – Ideen, Auswahl, Umsetzungsauftrag

Stand: 24.12.2026. Ideensammlung, im Spiel ist davon **nichts gebaut**. Anlass, wörtlich: „der hintergrund ist immer der gleiche. mach das hübscher. jedes level eine etwas andere farbe z.b. vllt auch mal eine art nebel im hintergrund oder ein planet." und „lass einen agent erstmal ideen sammeln für hintergründe, bevor ein anderer die umsetzt".

Heute: eine dunkle Fläche, zwei weiche Scheiben in der Missionsfarbe, 110 Sterne (`js/gfx/background.js`). Nur der Farbstich unterscheidet die Missionen.

Inhalt: 1 Sammlung · 2 Bewertung · 3 Auswahl je Mission, Menü, Werkstatt, Endlosmodus · 4 Skizzen und Urteil · 5 Umsetzungsauftrag · 6 Annahmen und Offenes

---

## 1. Sammlung

### Orte und Himmelskörper

| Nr. | Idee | Farbstimmung | Was sich bewegt | Was sie besonders macht |
|---|---|---|---|---|
| 1 | **Ringfriedhof** – Ein Planet, dessen Ring aus den Wracks einer ganzen Flotte besteht. | Nachtblau, Stahl | Ring dreht sich langsam, man steigt zu ihm auf | Der schöne Ring entpuppt sich beim Näherkommen als Schrott |
| 2 | **Geknackter Planet** – Eine Welt ist senkrecht aufgerissen, im Spalt glüht der Kern. | Umbra, Glutrot | Der Spalt öffnet sich im Lauf der Mission | Erklärt den Asteroidengürtel: Das ist, was fehlt |
| 3 | **Das Loch** – Ein schwarzes Loch mit gebogener Leuchtscheibe; das Licht der Rückseite steht als Bogen darüber. | Schwarz, blasses Kupfer | Scheibe fließt, Loch wächst | Das einzige fast farblose Bild; in der Mitte wirkliches Schwarz |
| 4 | **Dämmerungsgrenze** – Halb Glut, halb Nacht, dazwischen ein schmaler Lichtsaum. | Orange gegen Tiefblau | Die Grenze wandert | Zwei Welten in einem Bild |
| 5 | **Schwefelschlucht** – Tiefflug über einen gelben Mond, unten rast ein gewundener Canyon vorbei. | Schwefel, Oliv | Boden, schnell | Blick senkrecht nach unten, spürbares Tempo |
| 6 | **Tanzende Sonnen** – Zwei Sterne umkreisen sich, ein Glutfaden fließt vom einen zum anderen. | Weinrot, Rosé | Umlauf in etwa 60 s | Eine Uhr am Himmel |
| 7 | **Mondparade** – Sieben Monde in einer Reihe, jeder mit anderem Gesicht. | Silbergrau, Pflaume | Monde ziehen verschieden schnell | Jede Etappe zählt einen Mond weiter |
| 8 | **Sonnenbogen** – Der Rand einer nahen Sonne füllt eine Bildseite, Feuerbögen steigen auf. | Dunkelorange | Bögen wachsen und fallen über 20 s | Man spürt die Hitze ohne einen hellen Fleck |

### Wetter und Naturgewalten

| Nr. | Idee | Farbstimmung | Was sich bewegt | Was sie besonders macht |
|---|---|---|---|---|
| 9 | **Gewitterdom** – Wolkentürme, hoch wie Planeten. Blitze leuchten sie von innen aus, und in manchem Blitz steht ein riesiger Schatten. | Violett, türkises Licht | Wolken quellen, Blitz alle 5–10 s | Man weiß nicht, ob man das Wesen wirklich gesehen hat |
| 10 | **Auge des Sturms** – Der Nebel dreht sich um eine stille, sternklare Mitte. | Indigo, Türkis | Spirale | Ruhe in der Gefahr: eine Bühne für einen Boss |
| 11 | **Kometenritt** – Flug im Schweif eines Kometen, Eis und Gas strömen vorbei. | Blassmint auf Schwarz | alles von oben nach unten, schnell | Gegenwind als Bild |
| 12 | **Sonnenwindsegel** – Lange, seidige Lichtbahnen wehen quer. | Kupfer, Rosa | Falten wie in Stoff | weich, fast lautlos |
| 13 | **Diamantregen** – Auf einem Eisriesen regnet es Kristalle; ferne Schlieren glitzern. | Stahlblau, Weiß | feine Schrägfäden | wirkliches Naturphänomen, kaum gezeigt |
| 14 | **Polarlichtsee** – Lichtvorhänge über einem gefrorenen Meer, das sie gespiegelt zeigt. | Eismint, Schwarzgrün | Vorhänge wehen, das Spiegelbild zittert | Oben und unten zeigen dasselbe – fast |

### Lebewesen

| Nr. | Idee | Farbstimmung | Was sich bewegt | Was sie besonders macht |
|---|---|---|---|---|
| 15 | **Im Leib** – Flug durch das Innere eines Wesens: Rippen, Häute, Eikammern mit schwachem Licht. | Moos, Schwarzgrün | Wände atmen, Eier pulsieren | Enge und Ekel statt Weite |
| 16 | **Walzug** – Eine Herde riesiger, sanfter Tiere zieht unter dem Schiff durch. | Tiefblau, Perlmutt | langsamer Flossenschlag | ein friedlicher Moment |
| 17 | **Der Schläfer** – Was wie ein Planet aussieht, öffnet beim Boss ein Auge. | Dunkelgrau, Bernstein | ein Lid, einmal je Mission | ein Schreck, den man weitererzählt |
| 18 | **Leuchtpilzwald** – Fadenwesen wie Wälder, deren Licht in Wellen weiterwandert. | Blaugrün, Magenta | Lichtwellen | der Hintergrund wirkt neugierig |

### Bauwerke und Orte im Inneren

| Nr. | Idee | Farbstimmung | Was sich bewegt | Was sie besonders macht |
|---|---|---|---|---|
| 19 | **Stadt der Zitadelle** – Nachtflug über eine endlose Stadt, Straßen als Glutlinien, in der Mitte ein Schacht. | Karmin | Lichterfeld zieht, Viertel erlöschen | Blick von oben, streng gerade Linien |
| 20 | **Weltenuhr** – Zahnräder, so groß wie Monde; auf Messingbahnen kreisen kleine Modelle der besuchten Welten. | Petrol, Messing | alles im Takt | Die Reise steht als Spielzeug am Himmel |
| 21 | **Versunkene Kathedrale** – Säulenreihen einer toten Kultur, Lichtbalken fallen schräg ein. | Schiefer, Altgold | Säulen ziehen in zwei Tiefen | Stille und Alter |
| 22 | **Fahrstuhl zum Himmel** – Man folgt einem Seil, an dem Gondeln hängen, vom Boden bis ins All. | von Dunst zu Schwarz | die Farbe steigt mit | Fortschritt als Höhe |
| 23 | **Werft** – Halbfertige Kreuzer in Gerüsten, ferne Schweißfunken. | Stahl, Rost | Kräne, Funkenpunkte | Man sieht, was als Nächstes kommt |
| 24 | **Archiv** – Schwebende Tafeln mit fremder Schrift, die sich umschreibt. | Dunkelcyan | Zeilen wandern | ein Rätsel in jeder Etappe |

### Schlachten und Licht

| Nr. | Idee | Farbstimmung | Was sich bewegt | Was sie besonders macht |
|---|---|---|---|---|
| 25 | **Ferne Front** – Zwei Flotten beschießen sich lautlos am Horizont. | Dunkelblau, Rauchrot | matte Lichtflecken, kippende Rümpfe | Man ist Teil eines Kriegs |
| 26 | **Treck** – Hunderte Flüchtlingsschiffe ziehen in dieselbe Richtung. | Graublau | langsames Lichterband | gibt der Mission einen Grund |
| 27 | **Linsenhimmel** – Eine unsichtbare Masse wandert vorbei und verzerrt die Sterne. | Schwarz, Farbsäume | die Verzerrung | Man sieht nur, was sie verbiegt |
| 28 | **Schattenwurf** – Etwas Riesiges fliegt über einem; man sieht nur seinen Schatten im Nebel. | je nach Welt | der Schatten | Ankündigung ohne Text |

### Hintergründe, die mitspielen

| Nr. | Idee | Farbstimmung | Was sich bewegt | Was sie besonders macht |
|---|---|---|---|---|
| 29 | **Boss löscht das Licht** – Beim Auftritt wird die Welt dunkel, dann kehrt sie verändert zurück. | Bossfarbe am Rand | 2,5 s Wechsel | der Boss bekommt eine Bühne |
| 30 | **Echo der Superwaffe** – Der Einschlag beleuchtet die Wolken von unten oder reißt ein Loch in den Nebel, das sich schließt. | Waffenfarbe, gedämpft | 1,5 s | Die eigene Kraft reicht bis zum Horizont |
| 31 | **Serie in Flammen** – Mit der Trefferserie wird die Welt satter und schneller, reißt sie ab, wird sie fahl. | bis +20 % Sättigung | Sättigung, Tempo | Können färbt die Welt |
| 32 | **Pulsschlag** – Große Trommelschläge der Musik heben die Tiefen um wenige Prozent. | je Welt | Helligkeit, höchstens 6 % | Ton und Bild gehören zusammen |
| 33 | **Gedächtnis des Himmels** – Besiegte Bosse stehen später als Wrack oder Sternbild am Himmel. | matt | – | die eigene Geschichte im Bild |
| 34 | **Kopfüber** – Eine Etappe lang ist der Planet oben statt unten. | je Welt | einmaliges Kippen, ohne die Steuerung zu ändern | Blickwechsel ohne neue Welt |
| 35 | **Echte Tageszeit** – Das Menü zeigt morgens, mittags und nachts anderes Licht. | nach Uhr des Geräts | über Stunden | Das Spiel weiß, wann man spielt |

## 2. Bewertung

1 = schwach, 5 = stark. **Lesbar** = wie gut Geschosse, Gegner und Beute darüber erkennbar bleiben. **Leicht** = wenig Aufwand. **Schnell** = wenig Rechenzeit am Handy (geschätzt, nicht gemessen). Wirkung zählt in der Summe doppelt.

| Nr. | Idee | Wirkung | Eigen | Lesbar | Leicht | Schnell | Summe | Bemerkung |
|---|---|---|---|---|---|---|---|---|
| 3 | Das Loch | 5 | 5 | 5 | 3 | 5 | **28** | dunkle Mitte ist die beste Bühne |
| 4 | Dämmerungsgrenze | 4 | 5 | 4 | 4 | 5 | **26** | trägt die Regel der Mission 8 |
| 10 | Auge des Sturms | 5 | 4 | 4 | 3 | 5 | **26** | als Bossbild von 9 |
| 1 | Ringfriedhof | 4 | 4 | 5 | 4 | 5 | **26** | einfachster schöner Einstieg |
| 2 | Geknackter Planet | 5 | 5 | 3 | 3 | 5 | **26** | Orange der Minen auf Orange des Spalts |
| 29 | Boss löscht das Licht | 5 | 3 | 5 | 4 | 5 | **27** | gilt für alle Welten |
| 20 | Weltenuhr | 5 | 5 | 4 | 2 | 4 | **25** | krönt die Reise |
| 9 | Gewitterdom | 5 | 4 | 3 | 3 | 4 | **24** | Violett trifft violette Geschosse |
| 19 | Stadt der Zitadelle | 4 | 5 | 3 | 3 | 5 | **24** | Fensterpunkte nie wie Geschosse |
| 14 | Polarlichtsee | 4 | 5 | 4 | 3 | 4 | **24** | |
| 5 | Schwefelschlucht | 4 | 5 | 4 | 3 | 4 | **24** | |
| 17 | Der Schläfer | 5 | 5 | 4 | 2 | 5 | **26** | nur einmal wirksam; als Überraschung aufheben |
| 30 | Echo der Superwaffe | 4 | 4 | 4 | 4 | 4 | **24** | |
| 33 | Gedächtnis des Himmels | 4 | 5 | 5 | 2 | 5 | **25** | braucht einen Eintrag im Spielstand |
| 15 | Im Leib | 4 | 5 | 3 | 3 | 4 | **23** | darf nicht wie eine Gangwand wirken |
| 28 | Schattenwurf | 4 | 4 | 3 | 5 | 5 | **25** | |
| 16 | Walzug | 4 | 5 | 3 | 3 | 4 | **23** | könnte für Gegner gehalten werden |
| 34 | Kopfüber | 3 | 3 | 5 | 5 | 5 | **24** | billige Abwandlung für Etappen |
| 7 | Mondparade | 3 | 4 | 5 | 4 | 5 | **24** | |
| 6 | Tanzende Sonnen | 4 | 4 | 4 | 3 | 5 | **24** | |
| 8 | Sonnenbogen | 4 | 3 | 3 | 3 | 4 | **21** | zu nah an 2 und 4 |
| 22 | Fahrstuhl zum Himmel | 4 | 5 | 4 | 2 | 4 | **23** | braucht eine eigene Mission |
| 21 | Versunkene Kathedrale | 4 | 4 | 3 | 3 | 4 | **22** | Säulen wirken wie Gelände |
| 23 | Werft | 3 | 4 | 3 | 2 | 4 | **19** | |
| 18 | Leuchtpilzwald | 4 | 4 | 3 | 3 | 4 | **22** | |
| 31 | Serie in Flammen | 3 | 4 | 3 | 4 | 5 | **22** | es gibt im Spiel noch keine Trefferserie |
| 32 | Pulsschlag | 3 | 3 | 4 | 4 | 5 | **22** | |
| 27 | Linsenhimmel | 3 | 5 | 5 | 2 | 3 | **21** | nur mit WebGL |
| 12 | Sonnenwindsegel | 3 | 3 | 4 | 4 | 4 | **21** | |
| 35 | Echte Tageszeit | 2 | 4 | 5 | 4 | 5 | **22** | nur im Menü |
| 11 | Kometenritt | 3 | 3 | 3 | 4 | 4 | **20** | Fäden wie Geschosse |
| 26 | Treck | 3 | 4 | 3 | 3 | 4 | **20** | |
| 24 | Archiv | 3 | 4 | 3 | 3 | 4 | **20** | Schrift lenkt ab |
| 13 | Diamantregen | 3 | 3 | 2 | 4 | 4 | **19** | |
| 25 | Ferne Front | 4 | 4 | 1 | 3 | 3 | **19** | Leuchtspuren im Hintergrund täuschen Beschuss vor |

## 3. Auswahl

### 3.1 Die Reise

Drei Akte. **Ankunft** (1–3): draußen, im Sturm, über der Festung – Weite wird enger. **Abstieg** (4–6): Zerstörung, Eingeweide, Nichts – es wird körperlich, dann bleibt die Farbe weg. **Die andere Seite** (7–10): Stille, zwei Hälften, rasende Flucht, das Werk hinter allem. In der Weltenuhr der Mission 10 kreisen die neun besuchten Welten als kleine Modelle; das erste ist der Ringplanet, mit dem alles begann.

Damit die zehn sofort unterscheidbar sind, hat jede nicht nur eine Farbe, sondern auch einen **eigenen Bildaufbau** und eine **eigene Bewegung**:

| Mission | Welt | Farbe | Bildaufbau | Bewegung | Ersatz |
|---|---|---|---|---|---|
| 1 Trümmerfeld | **Ringfriedhof** (1) | Blau | große Kugel rechts unten, Bogen schräg | Aufstieg zum Ring | Werft (23) |
| 2 Ionen-Nebel | **Gewitterdom** (9), Boss im **Auge des Sturms** (10) | Violett mit Türkis | flächige Wolken, dann Spirale | Quellen, Blitzlicht | Leuchtpilzwald (18) |
| 3 Zitadelle | **Rostland** | Rost, Braunrot | Planetenoberfläche von oben | Boden zieht, Staub und Wolkenschatten schneller | Stadt der Zitadelle (19), vom Auftraggeber abgelehnt |
| 4 Minengürtel | **Geknackter Planet** (2) | Umbra mit Glut | ganze Kugel mit senkrechtem Riss | der Riss öffnet sich | Sonnenbogen (8) |
| 5 Schwarmträger | **Im Leib** (15) | tiefes Blaugrün, Grün nur als Hauch | matte Ränder, dunkle freie Mitte | langsames Atmen | Walzug (16) |
| 6 Schlund | **Das Loch** (3) | fast farblos, Kupferhauch | schwarzer Kreis, schräge Scheibe | Loch wächst | Tanzende Sonnen (6) |
| 7 Spiegelmeer | **Polarlichtsee** (14) | blasses Eismint | waagerechter Horizont, Spiegelung | Vorhänge wehen | Diamantregen (13) |
| 8 Zwielicht | **Dämmerungsgrenze** (4) | Orange gegen Blau | senkrecht geteilt | Grenze wandert | Mondparade (7) |
| 9 Treibjagd | **Schwefelschlucht** (5) | stumpfes Schwefelgelb | gewundene, abgestufte Schlucht mit dunklem Grund, Dampf darüber | sehr schnell | Kometenritt (11) |
| 10 Herzwerk | **Weltenuhr** (20) | Petrol mit blassem Kupfer | Staubscheibe um eine junge Sonne, Monde in den Rillen | sanftes Rücken alle zwei Sekunden | Archiv (24) |

**Maßstab (Rückmeldung des Auftraggebers):** Mission 1 ist das Vorbild – ruhig, natürlich, räumlich, große weiche Formen. Für alle Welten gilt:

- Was zu sehen ist, erkennt man ohne Erklärung. Eine Oberfläche hat Gelände, einheitliches Licht von einer Seite und Schatten; darüber ziehen Dunst oder Wolken in anderer Geschwindigkeit.
- Keine Raster, Kacheln, Zielscheibenringe oder flächigen Vielecke.
- Weiche Übergänge statt harter Flecken, abgestufte statt knallige Farben; satte Töne nur als Akzent.
- In der Mitte Ruhe, Einzelheiten eher am Rand.
- Kein grauer Schleier: dunkle Stellen sind wirklich schwarz (`tiefe` je Welt in welten.js). Eine Lichtquelle darf im oberen Bildteil über den Helligkeitsdeckel (`ueber`), höchstens 15 % der Fläche und nie in der unteren Hälfte; dort trägt der dunkle Saum die Geschosse.

### 3.2 Verlauf und Palette je Mission

Farben sind die **ungedämpften** Grundtöne; auf dem Bildschirm sinken sie unter den Helligkeitsdeckel aus 5.3. Reihenfolge: Tiefe · Fläche · Licht · Bosskampf.

| Mission | Etappen | Bosskampf | Palette |
|---|---|---|---|
| **1 Ringfriedhof** (eine Etappe) | Planet und Ring liegen klein rechts unten. Bis zum Ende wächst der Planet auf das 1,6-Fache; man erkennt, dass der Ring aus Rümpfen besteht. | Der Planetenschatten zieht über den Ring, nur seine Kante glimmt. Goliath (orange) steht als einzige warme Farbe im Bild. | `#0a1430` · `#3f7be0` · `#7fa6e8` · `#050a1c` |
| **2 Gewitterdom** | 1 Nebelbank: helle Oberseite der Wolken, fernes Leuchten ohne Schatten. 2 Gewitterkern: dunkler und dichter, zwei- bis dreimal stehen die Hälse im Blitz. | Die Wolken drehen sich zum Auge des Sturms. Hydra (grün) hängt vor der schwarzen Mitte; das Wesen im Nebel war sie. | `#0b0820` · `#4a2f8c` · `#7a5ad0`, Blitz `#4fd8d0` · `#060412` |
| **3 Rostland** | 1 Vorwerk: hoch über Gebirge, Schluchten und Kratern. 2 Innenhof: tiefer, das Gelände wird größer. Wenige kleine Siedlungen auf den Ebenen. | Die Sonne sinkt, die Schatten gewinnen, ein Staubsturm zieht auf. | `#1a0c0a` · `#7a3428` · `#a8605a` · `#0e0606` |
| **4 Geknackter Planet** | 1 Geröllfeld: Spalt schmal, Splitter klein. 2 Das Netz: Kugel größer, Spalt breiter, erste Fäden. | Spinnfäden spannen sich zwischen den Hälften, als hielte Arachne die Welt zusammen. Bei jedem Phasenwechsel reißt einer, und der Spalt klafft weiter. | `#0d0908` · `#6b5244` · Glut `#b83a14` · Faden `#ffd696` |
| **5 Im Leib** | 1 bis 3: aus stillen blaugrünen Schwaden rücken die Ränder näher; Hautfalten, Adern und Kammern schimmern nur durch. | Feine Adern ziehen zum Kern, die Ränder pulsieren gemeinsam. | `#03141a` · `#1c6a62` · `#5fae8a` · `#020b0e` |
| **6 Das Loch** | 1 Vorfeld: kleines Loch hoch am Himmel. 2 Torgang: doppelt so groß, Sterne biegen sich am Rand. 3 Schlussansturm: füllt die Breite. | Das Loch rückt hinter Erebos. Der rote Boss steht vor vollkommenem Schwarz; unter ihm kippt die Scheibe. | `#07060a` · `#c98a5a` · `#fff1d6` · `#000000` |
| **7 Polarlichtsee** | 1 Treibeis: tiefer Horizont, viel Himmel. 2 Spiegelgasse: Horizont in der Mitte. 3 Kabinett: fast nur noch Spiegelbild. | Das Spiegelbild macht nicht mehr mit: Die Vorhänge oben stehen, die unten wehen weiter. In Phase 3 läuft ein Sprung durch das Eis. | `#081418` · `#2b6a66` · `#c9f5ea` · `#04090c` |
| **8 Dämmerungsgrenze** | 1 Tagseite: ganz Glut, flirrende Bahnen. 2 Nachtseite: ganz Blau, Lichter und Wolkenlücken. 3 Dämmerung: geteilt; die Kulisse folgt der echten Spielgrenze. | Die Grenze läuft durch Janus hindurch. Zerbricht er, dreht sich der Lichtsaum um 20° schräg. | `#1a0903` / `#030718` · `#ff7a2a` / `#1e3f9a` · Saum `#ffc9a0` |
| **9 Schwefelschlucht** | 1 Aufbruch: Hochebene, Schlucht weit unten. 2 Konvoi: Schlucht füllt die Mitte. 3 Durchbruch: Wände ganz nah, Staubfahnen. | Man taucht in die Schlucht: Dunkelheit in der Mitte, gelbe Kanten rasen außen. Vor jedem Satz des Fenris huscht ein weicher Schatten über den Grund. | `#141304` · `#5a5215` · `#b7a62a` · `#0a0a02` |
| **10 Weltenuhr** | 1 Ringwerft: einzelne Räder am Rand. 2 Taktwerk: Räder greifen ineinander. 3 Kern: die ganze Uhr mit neun Welten. | Je Phase bleibt eine Bahn stehen und wird dunkel. Beim letzten Schlag stehen alle; nach dem Sieg läuft die Uhr rückwärts, und das Ringmodell leuchtet auf. | `#020f10` · `#123a3a` · `#d9a33a` · `#010707` |

`tint` in `js/data/levels.js` färbt weiterhin die Missionskarte und bleibt unverändert (er steckt im Fingerabdruck). Weltfarben stehen in der eigenen Tabelle (5.2).

### 3.3 Mitspielen (für alle Welten)

| Was | Wirkung | Grenze |
|---|---|---|
| Boss tritt auf (29) | Licht in 1 s auf 45 %, dann in 1,5 s zum Bossbild | kein Bildblitz |
| Phasenwechsel | ein Ereignis der Welt (Faden reißt, Bahn stoppt, Viertel erlischt) | höchstens 1 s |
| Superwaffe (30) | kurzes Aufhellen der nächsten Ebene an der Stelle des Einschlags | höchstens bis zum Deckel aus 5.3 |
| Schlag der Musik (32) | Tiefen +6 % | bei `prefers-reduced-motion` aus |

Alles liest den Spielzustand nur; nichts wirkt zurück.

### 3.4 Menü, Werkstatt, Endlosmodus

- **Menü:** die Welt der nächsten offenen Mission als ruhendes Bild, dunkler als im Flug. So sieht man, wohin es geht. Wer alles geschafft hat, sieht die Weltenuhr. Beim Betrachten des Menüs wird die Welt zugleich für den Start vorgerechnet.
- **Hangar:** Halle in Schiefer (`#0a0f1a`, `#24324a`) mit einem großen Tor; durch den Spalt sieht man dieselbe Welt.
- **Werkstatt:** keine Kulisse hinter den Bauteilen, die Ansicht ist dicht genug. Höchstens ein stehender Verlauf mit feinem Lochblech, dunkler als jede Kachel. Farbe der aktuellen Welt nur als schmaler Schein am oberen Rand.
- **Endlosmodus:** nur Welten abgeschlossener Missionen. Jede kann abgewandelt werden: gespiegelt, kopfüber (34), Farbton um höchstens ±15° verschoben, zufälliger Reiseabschnitt. Mit der Tiefe des Laufs sinkt die Sättigung, bis alle zehn Etappen das Loch wartet. Besiegte Bosse können als mattes Sternbild auftauchen (33). Größere Farbdrehungen verbieten sich, sonst verschwimmen die Welten.

## 4. Skizzen und Urteil

Eigenständige Probeseite `tools/out/hintergruende/probe.html` (nicht eingecheckt, `tools/out` steht in `.gitignore`). Der Hintergrund ist im Browser gerechnet, Gegner, Bosse, Geschosse und Schiff zeichnet das echte Spiel darüber. Aufnahme mit `tools/out/hintergruende/bilder.ps1`.

| Bild | Inhalt |
|---|---|
| `tools/out/hintergruende/skizzen.png` | die sechs Skizzen nebeneinander (je Welt erst Boss, dann Mitte) |
| `welt2-mitte.png`, `welt2-boss.png` | Gewitterdom, Auge des Sturms mit Hydra |
| `welt4-mitte.png`, `welt4-boss.png` | Geknackter Planet, mit Arachne und Fäden |
| `welt6-mitte.png`, `welt6-boss.png` | Das Loch, mit Erebos |
| `zehn.png` | alle zehn Welten als grobe Farb- und Aufbauprobe |

Ausgewählt wurden Welten, die zusammen Nebel, Planet und das stärkste Einzelbild abdecken. Weltenuhr und Stadt sind nur in der groben Übersicht zu sehen.

**Gemessen** (nur Kulisse, ohne Sterne und Figuren; Leuchtdichte 0 = Schwarz, 1 = Weiß): In allen sechs Bildern liegen die hellsten Flächen am Deckel von 0,052. Dort haben die rosa Kugeln `#ff3d6e` einen Kontrast von 3,0 : 1, das schwächste geprüfte Rot `#ff3d3d` 2,9 : 1. Der dunkle Hof und der weiße Kern der Geschosse kommen hinzu. Ein erster Versuch mit Deckel 0,075 kam nur auf 2,5 : 1 und wurde verworfen.

**Urteil:**
- **Bossbilder tragen am besten.** Hydra im Auge des Sturms und Erebos vor dem schwarzen Kreis wirken wie eigens beleuchtet. Regel daraus: *Bosse stehen vor der dunkelsten Stelle der Welt.*
- **Gewitterdom:** Die Hälse sind als Dauerbild zu grob und könnten für Hindernisse gehalten werden. Sie dürfen nur kurz im Blitz erscheinen und brauchen schönere Köpfe. Violette Kristallgeschosse und Panzer sind über violetten Wolken am schwächsten; die Wolken dort eher ins Blaue und dunkler halten.
- **Geknackter Planet:** stimmungsvoll, aber **orange Minen vor dem orangen Spalt sind schlecht zu sehen**. Deshalb steht in der Palette ein dunkleres Rot (`#b83a14`) als in der Skizze; der Spalt soll dort höchstens Leuchtdichte 0,03 erreichen. Die Oberfläche zeigt noch ein Raster vom einfachen Rauschen.
- **Das Loch:** die beste Lesbarkeit, weil fast alles schwarz ist. Unter dem Deckel wird Elfenbein aber zu mattem Grau. Der Scheibe mehr Kupfer geben und nur den hauchdünnen Lichtring heller lassen.
- **Alle zehn nebeneinander:** auf den ersten Blick verschieden. Am nächsten liegen sich 7 und 10 (beide blaugrün); die Paletten in 3.2 sind deshalb gegenüber der Probe auseinandergezogen: 7 blasser, 10 dunkler mit mehr Messing. Das ist noch nicht nachgeprüft.
- **Im Leib** darf nicht nach den echten Gangwänden aussehen: weiche Ränder, keine helle Kante, im Gang selbst ausblenden.
- Nicht beurteilt: Bewegung, das Leuchten (Bloom fehlt in der Skizze), Wirkung auf einem echten Handy bei Tageslicht.

## 5. Umsetzungsauftrag

### 5.1 Technik

**Eine eigene ruhende Leinwand unter dem Spielfeld** (`#welt` vor `#cv`), gezeichnet mit WebGL. Gründe: In Firefox kostet jeder Zug über das ganze Bild auf der 2D-Leinwand 15–20 ms (`ARCHITEKTUR.md` 2.12). In die vorhandene Leuchtschicht gehört die Kulisse nicht, denn die liegt **über** den Gegnern.

| Punkt | Vorgabe |
|---|---|
| `#cv` wird durchsichtig | in `render.js` `alpha: true`, statt der Fläche `clearRect`; ohne diese Änderung sieht man die Welt nicht |
| Bloom | mit WebGL unverändert, die Kulisse nimmt nicht teil. Der Ersatz-Bloom in `render.js` geht von deckenden Bildern aus und deckt die Kulisse sonst zu: dort Deckung mitskalieren (`destination-in` statt schwarzer Fläche) |
| Ohne WebGL | dieselben Zwischenbilder auf eine kleine 2D-Leinwand (etwa 200 × 430), höchstens 15-mal je Sekunde |
| Zwischenbilder | einmal je Welt gerechnet, in Portionen von höchstens 4 ms je Bild (im Menü 8 ms); bis sie fertig sind, weich einblenden |
| Kontextverlust | wie in `leucht.js` behandeln: Zwischenbilder behalten und neu hochladen |
| Zufall | eigener Generator mit festem Startwert je Welt; weder `SP.rng` noch `Math.random` (mit `?seed=` ist beides dasselbe) |

**Ebenen, von hinten nach vorn:**

| Ebene | Bild | Tempo (Einheiten/s) | Seitliches Mitgehen | Stufe „Sparsam" |
|---|---|---|---|---|
| Himmel | 128 × 256, deckend | 2–4 | 1 % | ja |
| Sterne | höchstens 90 Punkte, höchstens 1,6 groß, keine langen Striche | 6–18 | 2 % | 40 |
| Blickfang | 512 × 512 (Welt 6: 384 × 384), wächst oder zieht mit dem Reiseweg | nach Reiseweg | 3 % | ja |
| Schleier (Wolken, Zellen, Schlucht) | 256 × 512, senkrecht nahtlos | 9–20, Mission 9: 90 | 6 % | nein, außer in 2, 5 und 9 |
| Nahes (Splitter, Staub) | 256 × 256 | 25–45 | 10 % | nein |

Bei Wackeln folgt die Kulisse zur Hälfte; alle Ebenen ragen 30 Einheiten über den Rand.

### 5.2 Daten

Neue Datei `js/data/welten.js`, Schlüssel ist die Missionskennung (`truemmer`, `nebel`, … `herzwerk`), damit `levels.js` unberührt bleibt und 7 bis 10 ohne weiteres Zutun greifen. Vorschlag:

```js
SP.WELTEN.guertel = { name: 'Geknackter Planet', maler: 'riss', farben: ['#0d0908', '#6b5244', '#b83a14', '#ffd696'], deckel: 0.05,
  etappen: [{ weg: [0, 0.45] }, { weg: [0.45, 0.85], faeden: 2 }], boss: { weg: 1, faeden: 7 } };
```

- `weg` = Reiseweg 0 bis 1; jede Etappe setzt dort an, wo die vorige endete. Der Stand innerhalb der Etappe folgt der Zeit.
- Der Etappenzweig führt `S.stage` und `S.stages` ein (noch nicht in `main`); fehlen sie, gilt eine Etappe.
- Endlosmodus: `gfx.welt.setz(id, { etappe, spiegel, kopf, ton, saettigung })`.
- Neue Dateien `js/gfx/welt.js` (Leinwand, Ebenen, Verlauf) und `js/gfx/welt-maler.js` (die Bilder). Aufrufe in fremden Dateien als eigener kleiner Commit (`ARCHITEKTUR.md` 5.6). `background.js` entfällt oder wird zum dünnen Aufruf.

### 5.3 Lesbarkeit (Pflicht)

1. Leuchtdichte der fertigen Kulisse höchstens **0,052**, im Median höchstens 0,03. Durchgesetzt beim Rechnen der Bilder (weicher Deckel wie in der Probeseite), nicht nach Augenmaß. Das gilt für die **Summe** der Ebenen.
2. Ausnahme: Linien unter 2 Einheiten Breite und höchstens 1 % der Fläche bis 0,12.
3. Blitz und Echo der Superwaffe bleiben unter dem Deckel; sie leuchten nur vorher dunkle Stellen aus.
4. Keine runden hellen Punkte von 3 bis 8 Einheiten, keine hellen geschlossenen Kanten, keine Leuchtspuren, keine Umrisse in Gegnergröße (20–60 Einheiten).
5. Der Bereich hinter dem Boss (Höhe 80–280) ist im Bosskampf die dunkelste Stelle.
6. Heikle Paare: M2 violette Geschosse und Panzer · M4 Minen und Minenleger vor dem Spalt · M5 Spalter und Scherben vor Grün · M8 Glut-Drohnen auf der heißen Hälfte · M9 Kamikaze (gelb) vor Schwefel · M10 Kronos vor Messing.

### 5.4 Leistungsgrenzen

| Größe | Grenze |
|---|---|
| Rechenzeit je Bild | höchstens 0,3 ms Vorbereitung, höchstens 8 Zeichenaufrufe |
| Bildzeit insgesamt | nicht langsamer als `main`, gemessen im selben Lauf in Edge (gedrosselt) **und** Firefox |
| Auflösung von `#welt` | höchstens 1,6 Bildpunkte je Einheit; „Sparsam" 1,0 und nur jedes zweite Bild |
| Speicher | höchstens 8 MB je Welt samt Grafikspeicher, nur eine Welt zugleich (beim Wechsel zwei) |
| Rechnen einer Welt | zusammen höchstens 1,5 s in Portionen am gedrosselten Handy; längstes Bild beim Missionsstart nicht länger als heute |

Anhaltspunkt aus der Skizze: 346 000 Bildpunkte dauerten auf dem stark belasteten PC 265–380 ms (Welten 2 und 4) und rund 900 ms (Welt 6, verfolgte Lichtwege). Die Zwischenbilder sind kleiner; am Handy ist das ungemessen. Welt 6 daher zuerst prüfen und notfalls auf 256 × 256 rechnen.

`tools/leistung/messung.js` setzt Standbilder aus `#cv` und `#leucht` zusammen; `#welt` muss dort ergänzt werden, sonst fehlt die Kulisse im Bild. `tools/shot.ps1` läuft ohne Grafikkarte und zeigt vermutlich den Ersatzweg.

### 5.5 Reihenfolge

| Schritt | Inhalt | Fertig, wenn |
|---|---|---|
| 1 | Leinwand, Ebenen, Ersatzweg, durchsichtiges `#cv`, mit **Welt 1** | Messung vorher/nachher hält 5.4, Zeitraffer unverändert |
| 2 | Welten 2, 4, 6 nach den Skizzen, mit den Änderungen aus Abschnitt 4 | Bilder am Anfang, in der Mitte, beim Boss |
| 3 | Bossstimmung und Phasenereignisse | Übergang ohne Sprung |
| 4 | Welten 3 und 5 | alle sechs gebauten Missionen verschieden |
| 5 | Welten 7 bis 10 | über die Kennung zugeordnet, auch wenn die Mission noch fehlt |
| 6 | Menü und Hangar, danach Endlosmodus und Echo der Superwaffe | Leerlauf im Menü ohne Bildschleife |

Nach Schritt 2 dem Auftraggeber zeigen.

### 5.6 Prüfkriterien

- `tools/pruefen.ps1`: alles OK, **keine ABWEICHUNG** (Fingerabdruck und Zeitraffer bleiben gleich).
- Je Welt drei Bilder bei 390 × 844 und eines am PC, dazu alle zehn nebeneinander: Eine Person ohne Vorwissen ordnet jedes Bild richtig der Missionsliste zu.
- Verkleinert auf Daumengröße und in Graustufen bleiben mindestens acht der zehn am Bildaufbau unterscheidbar.
- Kontrastmessung je Welt (Regeln 5.3) als Tabelle; die heiklen Paare einzeln im Bild ansehen.
- In Edge, in Firefox (eigenes Profil) und einmal ohne WebGL; Stufe „Sparsam"; `prefers-reduced-motion`; Wechsel von Hoch- zu Querformat; Pause und Neustart.
- Zehn Missionsstarts nacheinander: Speicher wächst nicht.

## 6. Annahmen und Offenes

- Angenommen: Die Welten dürfen eigene Farben haben, auch wo die Missionskarte eine andere trägt (deutlich bei Mission 5: Karte violett, Welt grün).
- Angenommen: Die Bestellungen in `MISSIONEN.md` 3.7 gelten als Anregung. Abweichend empfohlen sind für Mission 9 die Schlucht statt vorbeiziehender Frachter – die Frachter gibt es dort schon als Gelände.
- Der Schläfer (17) eignet sich als einmalige Überraschung, etwa im Endlosmodus; er ist keiner Mission zugeteilt.
- Gedächtnis des Himmels (33) braucht im Endlosmodus einen Merker für besiegte Bosse, Serie in Flammen (31) eine Trefferserie. Beides ist nicht Teil dieses Auftrags.
- Nur am Gerät zu klären: Wirkung in Bewegung, Lesbarkeit bei Sonnenlicht, Wärme und Akku mit einer zweiten WebGL-Leinwand.
