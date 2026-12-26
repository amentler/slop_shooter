# Mechaniken – was das Fliegen noch verändern kann

Stand: 24.12.2026, Spieldesign. Nur Konzept, kein Code. Grundlage: `SPIELDEFINITION.md`, `SPIELSPASS.md`, `MISSIONEN.md`, `GEGNER.md`, `ENDLOS.md` und der Code auf `main` (`8bba368`, mit END-3).
Zeilenangaben gelten für diesen Stand.

**Nichts davon wurde gespielt oder im Spiel simuliert.** Alle Zahlen sind gerechnete Startwerte [V]; nur für den Spürer gibt es eine kleine Nebenrechnung (3.3). [A] = Vorgabe des Auftraggebers.

Auftrag, wörtlich: „Mach noch einen agent, der sich uberlegt, was man konzeptionell im spiel an mechaniken noch einbauen kann. Z. B. Gegner von hinten, agilere raketen, tore, die wich schließen.
Mauern, die man durchschießen muss."

| Maß | Wert | Woher |
|---|---|---|
| Feld | 400 breit, 600–860 hoch; Schiff x 14–386, y 50 bis H − `bot` | `js/gfx/shapes.js` 9, `terrain.js` 180 |
| Langsamstes Schiff | 126/s (ohne Energie); nach 0,4 s Reaktion schafft es in 0,8 s rund 50, in 1,4 s rund 126 | Selbsttest `missionen910.js` |
| Schwächste Ausrüstung | Energieblase 1 auf der Vanguard: rund 41 Schaden/s; überhitzt rund 2,1 s ohne Schuss | `SPIELDEFINITION.md`, `ships.js` |
| Drohnenleben (DL) | 7 Leben × `hpMul`; Maß für alles Zerstörbare außer der Mauer | `world.js` 16 |
| Berührung | 8 × `dmgMul`, schiebt heraus, nie Soforttod | `SP.TERRAIN.touch`, `world.js` 80 |

Inhalt: 1 Kurzfassung · 2 Was es schon gibt · 3 Die vier gewünschten Mechaniken · 4 Weitere Vorschläge · 5 Verworfen · 6 Bauplan · 7 Offene Entscheidungen

## 1. Kurzfassung

| Nr. | Mechanik | In einem Satz | Nutzen für den Spielspaß | Aufwand | Risiko | Empfehlung |
|---|---|---|---|---|---|---|
| M1 | **Mauer** | Fünf Platten sperren das Feld; man schießt sich eine Bresche und wählt, welche. | Die Waffe öffnet den Weg; stehen lassen heißt Deckung, öffnen heißt Beute und Feuer. | mittel | mittel: Festsitzen | **bauen, zuerst** |
| M2 | **Schließtor** | Ein Tor fährt sichtbar zu: noch durch oder außen herum? | Zeitdruck, den man selbst annimmt | mittel | gering | **bauen** |
| M3 | **Spürer** | Wendige, abschießbare Lenkraketen der Gegner, die man ausfliegt oder in Hindernisse lockt. | Ausweichen wird zum Angriff | mittel | mittel: alte Vorgabe „keine Raketen" | **nur in der Kernschmelze** |
| M4 | **Gegner von hinten** | Gibt es ab Mission 9; neu: früher im Endlosmodus, besser lesbar, dazu das Treibnetz. | Der sichere untere Rand ist nicht mehr sicher. | klein (früher), mittel (Netz) | mittel: Finger verdeckt | **bauen** |
| M5 | **Gabelung** | Ein Keil teilt das Feld: links Fracht mit Geschützen, rechts Ruhe. | Entscheidung mitten im Flug | klein | gering | **bauen** |
| M6 | **Nachläufer** | Ein Jäger fliegt genau die Bahn nach, die man selbst geflogen ist. | Der eigene Weg wird zum Hindernis. | mittel | mittel: Lesbarkeit | bauen, danach |
| M7 | **Bergungskreis** | Drei Sekunden bei einer treibenden Kapsel bleiben, dann gehört sie einem. | Gier gegen Sicherheit | klein | gering | bauen, danach |
| M8 | Treibstofftanks | Angeschossene Tanks sprengen Gegner und Mauern in der Nähe. | Schießen im richtigen Moment | klein | gering | später, mit M1 |
| M9 | Schaltwerk | Ein Kasten am Rand hält Tore offen oder schaltet Geschütze ab. | „Worauf zuerst?" | klein | gering | später, mit M2 |
| M10 | Strömung | Breite Bahnen schieben das Schiff und Geschosse seitwärts. | Fliegen fühlt sich anders an. | mittel | hoch: Steuerung wirkt fremd | erst als Versuch |
| M11 | Frachtzug | Wagen queren das Feld; durch die Lücken fliegen, Frachtwagen aufschießen. | Beweglicher Slalom mit Beute | mittel | gering | später |
| M12 | Trümmerschlag | Schatten kündigen herabstürzende Wrackteile an. | Lesen des ganzen Feldes | klein | gering | später |
| M13 | Wettring | Wer durch den goldenen Ring fliegt, bekommt 12 s mehr Gegner und mehr Münzen. | freiwilliges Risiko | klein | mittel: Wirtschaft | später |
| M14 | Lockboje | Eine Boje zieht nach dem Anschießen Gegnerfeuer auf sich. | Schutz, den man selbst setzt | mittel | gering | später |
| M15 | Geleit | Ein eigener Frachter quert das Feld; heil angekommen lässt er Beute da. | Beschützen statt nur überleben | groß | mittel | später |

**Meine Reihenfolge der besten fünf**

1. **M1 Mauer** – die einzige Mechanik, bei der die Waffe das Gelände verändert; heute hat kein Gelände Lebenspunkte. Sie trägt M3, M8 und M9 mit.
2. **M2 Schließtor** – der stärkste Augenblick für wenig neue Regeln; das Gerüst steht mit `K.tor`.
3. **M4 Gegner von hinten** – das meiste ist gebaut, aber fast niemand sieht es: Es beginnt in Mission 9.
4. **M3 Spürer** – macht aus Mauer, Tor und Fels Werkzeuge; ohne diese wäre er nur ein weiteres Geschoss, deshalb nach M1 und M2.
5. **M5 Gabelung** – kleinster Aufwand je Entscheidung, weil der Keil eine hohe `plattform` ist.

**Warum gerade jetzt der Endlosmodus:** Die Themen Trümmerfeld, Ionen-Nebel und Zitadelle haben dort kein Gelände (`js/data/endlos.js` 87–89). Wer nach Mission 3 einsteigt, bekommt auf dem Platz
„Mechanik" deshalb nie eine. Genau diese Lücke füllen M1 bis M5, ohne eine Mission anzufassen.

## 2. Was es schon gibt

| Wunsch oder Stichwort | Gebaut? | Was es wirklich tut | Fundstelle |
|---|---|---|---|
| **Gegner von hinten** | **ja, ab Mission 9** | `renner`/`spur`: Bahn 1,2 s markiert, dann jagt ein Gegner mit 200/s von unten hoch, feuert dabei nicht, wendet bei 30 % der Höhe und kämpft normal; höchstens drei Bahnen, Abstand 90. | `umfeld-end.js` 11–47; Werte `levels-end.js` 14–20 |
| | ja | Hetzer: kommt am Rand von hinten, hält mit, schießt zweimal quer, setzt sich vor das Schiff. | `umfeld-end.js` 107–126 |
| | ja | `biss`: Kiefer schnappt nach 1,8 s Ansage über die unteren 24–32 % zu, 15 × `dmgMul`. | `umfeld-end.js` 48–60 |
| **Tore, die sich schließen** | **nein** | `tor` heißt so, schließt aber nie: Die 104 breite Lücke springt im Takt zur nächsten Spalte. | `umfeld-end.js` 76–92 |
| | nur Konzept | `schotts` im Gang (2,8 s offen, 1,2 s zu, Warnstreifen 0,8 s) sind entworfen, im Code gibt es sie nicht. | `MISSIONEN.md` 316, 430 |
| **Mauern zum Durchschießen** | **nein** | Wände, Plattformen und graue Felsen sind unzerstörbar; Spielerschüsse enden daran. Zerstörbar sind nur einzelne Meteoriten (26 Leben) und Geschütze. | `terrain.js` 56–72, 129–144; `world.js` 38 |
| | nur Konzept | Wrackplatte zum Zerschießen, Generator, Bruttor, Sog, Minenkette | `SPIELSPASS.md`, Tabelle der Missionsmechaniken |
| **Agile Raketen** | **nein** | Nächstes: Kamikaze (lenkt 1,8 rad/s bis kurz über das Schiff, abschießbar) und Suchgeschosse der Gegner (0,75 rad/s, 1,5 s lang, nicht abschießbar). | `enemies.js` 281–287; `enemy-weapons.js` 43, 145–147 |
| | nur Konzept | Köcher mit Ableger „Spürer": abschießbar, lenkt 1,6 rad/s, brennt nach 4 s aus | `GEGNER.md` 4.3 und G5 |
| Raketen des Spielers | als Fusion | Brandrakete fliegt geradeaus; mit Suchdrohnen lenkt sie (4,2 rad/s). Die Grundwaffe wurde entfernt. | `weapons.js` 107; `combat.js` 256–287, 346 |
| Übriges Gelände | ja | `gang` Engstelle · `plattform` mit Geschützen, mit `hub` springend · `meteore` · `spiegel` lenkt Schüsse einmal um · `sturm` Glutwand, Schutz nur hinter Schilden · `nacht` · `grenze` kühlt oder heizt · `takt` Taktgeber | `terrain.js`, `umfeld.js`, `umfeld-end.js` 63–75 |
| Druck von der Seite | ja | nur in den Missionen 2, 4 und 5, selten: Randgeschütze (flanke, zange), angesagt und vorher zerstörbar; im Bosskampf feste Plätze, die ihren Schaden behalten und zerstört fortbleiben. Überall sonst nur die Jagd (Kette von einem Gegner im Feld). Geschütze an den Gangwänden in Mission 4 | `druck.js`, `druck-boss.js` |

Folge: M4 ist eine **Erweiterung**, M2 greift einen vorhandenen Entwurf auf, M3 baut den Spürer aus `GEGNER.md` und macht ihn wendiger. Neu ist M1.

## 3. Die vier gewünschten Mechaniken

Regeln, die für alle gelten:

- **Freie Bahn ≥ 70, Ansage ≥ 0,8 s.** Beides steht schon als Grenze in `js/data/endlos.js` 123.
- **Niemand sitzt fest.** Jede Sperre hat einen Ausweg ohne Schaden und einen zweiten, der höchstens eine Berührung kostet.
- **Nichts schießt von unten.** Was von unten kommt, kommt als angesagte Bahn oder Linie (`MISSIONEN.md` 3.2).
- **Der Finger** liegt meist unter dem Schiff, die Waffenknöpfe unten in einer Ecke. Eine Ansage, die nur unten steht, gilt als nicht gegeben.
- **Heckwaffen lohnen sich, sind aber nie nötig.** Phantom, Tandem und Corsair haben einen Heckplatz (Schaden × 1,5), dazu wirken Drehturm, Co-Pilot und Suchdrohnen nach hinten. Vanguard hat
  nichts davon und ist der Prüffall.
- **Zufall:** Kein neuer Aufruf von `SP.rng()` außerhalb der neuen Teile, sonst verschieben sich die Zeitraffer der Kampagne.

### 3.1 Mauer (M1)

**Ablauf.** Banner „MAUER VORAUS". Von oben senkt sich eine Wand aus fünf Platten über die ganze Breite. Eine Platte hat glühende Risse. Man fliegt darunter und schießt sie auf – oder nimmt eine
dicke Platte, hinter der eine Kiste schimmert. Bis dahin hält die Mauer das Feuer der Gegner dahinter auf. Fällt eine Platte, ist der Weg frei, für beide Seiten.

| Punkt | Festlegung |
|---|---|
| Ansage | Banner 1,2 s vor dem Eintritt; bis zur Schiffshöhe vergehen bei 50/s rund 12 s. |
| Platten | je 80 breit, 28 hoch; eine fehlende Platte gibt also 80 freie Bahn. |
| Bestehen | Rissplatte aufschießen und hindurch. Die Rissplatte liegt höchstens eine Platte neben der Spalte, in der das Schiff beim Eintritt steht. |
| **Ausweg 1, ohne Schuss** | Die Rissplatte zerbröckelt: Zwischen 30 und 75 % der Feldhöhe verliert sie gleichmäßig ihr Leben und ist weg, bevor sie das untere Viertel erreicht (rund 6 s). Das hilft bei Hitze, leerem Speicher und schwacher oder unpassender Waffe. |
| **Ausweg 2, Rammen** | Jede Platte zerbricht bei Berührung und kostet einmal 8 × `dmgMul`. Das ist die vorhandene Rammregel (`enemies.js` 315–322) mit `ram: 8`. |
| Belohnung | Wer die Rissplatte selbst zerstört, bekommt ihre Münzen; zerbröckelt sie, gibt es nichts. Hinter der Beuteplatte liegt eine Kiste mit kleinem Drop. |

**Mit Öffnung.** `offen: [0, 1]` lässt diese Platten weg (0 links bis 4 rechts): keine Rissplatte, keine Kiste, man umfliegt die Mauer. `look: 'fels'` gibt ihr eine andere Gestalt. So steht sie in den Schlafenden Riesen.

„Durchschießen **muss**" ist damit weich ausgelegt: Schießen ist der schnelle und einträgliche Weg, Warten der langsame. Hart ausgelegt säße ein überhitztes Schiff fest.

| Startwerte [V] | leicht (G 2,5–4) | mittel (G 4–7) | schwer (ab G 7) |
|---|---|---|---|
| Mauern hintereinander | 1 | 2, Abstand 260 | 2, Abstand 220 |
| Rissplatte, Leben × `hpMul` | 45 | 45 | 60 |
| Dicke Platte | 130 | 130 | 170 |
| Tempo | 50 | 55 | 60 |
| Dazu | nichts | ein Geschütz auf einer dicken Platte | Geschütz, Spürer (3.3) |

Rechnung für die schwächste Waffe bei G 3 (`hpMul` 1,7): Rissplatte 77 Leben, rund 1,9 s; dicke Platte 221, rund 5,4 s. Wer weiter oben wartet, weicht vor der Mauer nach unten aus.

- **Waffen.** Energieblase, Laser und Kanone öffnen je eine Platte. Durchschlagende Schüsse fliegen hinter der Platte weiter. Explosionen und Stoßwellen treffen Nachbarplatten mit, Flammen
  brauchen Nähe. Kette, Frost und Festhalten wirken nicht, weil Platten `solid` sind (`states.js` 7). Selbstzielende Waffen bevorzugen echte Gegner: `zielRang` (`enemies.js` 75) zählt Platten
  vierfach so weit. Schüsse auf Gegner hinter der Mauer treffen unterwegs ohnehin die Platte.
- **Schiffe und Heck.** Keine Sonderregel. Eine Heckwaffe trägt nichts zur Bresche bei; Ausweg 1 deckt das.
- **Zusammenspiel.** Gegner fliegen wie bisher über Gelände hinweg; ihre Schüsse enden an stehenden Platten. Keine Mauer im `gang`, bei `sturm`, `tor` oder `biss`. Der Boss wartet, bis die Mauer
  durch ist (`terrainBusy`, `terrain.js` 23).
- **Wo.** Zuerst Endlosmodus ab G 2,5, Plätze „Mechanik" und „Ansturm". Später in der Kampagne passend: Mission 3 Zitadelle; das **ändert `sim-zitadelle`** und braucht neues Balancing.
- **Umsetzung.** Platten sind Gegner wie Meteoriten (`spawnRock`, `terrain.js` 56–72): neuer Typ `platte` in `world.js` mit `solid: 'wand'`, Trefferfläche aus drei Kreisen über `sys.setHits`. So
  wirken alle Waffenformen, Schadenszahlen und Drops ohne neue Trefferregel. Ein Trägerkörper `G.TER.mauer` in `S.ter` bewegt sie, lässt die Rissplatte zerfallen und hält den Boss auf. Er bekommt
  **kein** `hit`, sonst endeten durchschlagende Schüsse an ihm; Gegnerschüsse fragt eine eigene Zeile in `ebTerrain` (`terrain.js` 146) ab, Gegnerstrahlen eine in `terrainRay`. Platten zählen
  nicht als Abschuss (wie Randgeschütze, `combat.js` 56).
- **Aussehen.** Dicke Platten kalt und grau mit heller Kante, Rissplatte warm mit glühenden Rissen; dieselbe Sprache wie bei Meteoriten. Zwei vorgezeichnete Bilder und drei Rissstufen, keine
  Teilchen im Dauerbetrieb.
- **Prüfen.** Selbsttest: Ein Schiff, das nichts tut und nicht schießt, verliert je Mauer höchstens 8 × `dmgMul`; steht es unter der Rissplatte, nichts. Je Waffenform öffnet sich eine Platte.
  Felder 600, 700 und 860 hoch.

### 3.2 Schließtor (M2)

**Ablauf.** Ein Tor mit weiter Öffnung kommt von oben, dahinter liegt eine Reihe Münzen. Gelbe Streifen blinken, dann schiebt sich vom Feldrand ein Flügel in die Öffnung. Wer nach vorn zieht,
schlüpft hindurch und holt die Reihe. Einen zweiten Weg gibt es nicht: Ist das Tor zu, ist es zu.

| Punkt | Festlegung |
|---|---|
| Ansage | Banner „GATE CLOSING“, darunter „Fly through before it shuts“; Streifen am Flügel und eine Linie dort, wo er anschlägt, 1,0 s vor der Bewegung |
| Bestehen | Gleich zur Öffnung und nach vorn hindurch. Mit `gasse: 1` in der Zeile bleibt am anderen Rand eine grün umrandete Gasse (76 breit) offen; keine Mission nutzt das zurzeit. |
| Zu spät | Das Tor ist immer zu, bevor es den Startplatz erreicht. Der Aufprall kostet wie ein Zusammenstoß mit einem mittleren Gegner (`SP.RAMM`: Schild und 15 % der Hülle, ohne Schild 25 %), das Schiff prallt ab, das Tor zerbricht und gibt den Weg frei. Tore mit Gasse und Takttore: **einmal** 8 × `dmgMul`, dann rutscht man hindurch. |
| Gegner | Niemand fliegt gegen ein Tor: Wer auf eines zufliegt, dreht rechtzeitig zur Öffnung oder wartet davor, bis sie aufgeht oder das Tor fort ist (`js/game/mech-schott-gegner.js`). Einflüge warten vorher bis 2 s auf eine freie Bahn, Gruppen von hinten bis etwa 4 s. |
| Finger | Alles spielt sich über dem Schiff ab, nichts wird verdeckt. |

Startwerte [V]: Tempo 60, Höhe 24; von links feste Wand 200 (mit Gasse: Gasse 76, Wand 124), Öffnung 200 (oder gespiegelt). Die Streifen beginnen bei 25 % der Feldhöhe, der Flügel braucht 4 s. Rechnung für das
langsamste Schiff, das nach 0,4 s losfliegt: Am 700 hohen Feld ist die Öffnung beim Durchflug noch rund 110 breit, am 860 hohen rund 76. Kürzer als 4 s darf es deshalb nicht werden.
Der Selbsttest fliegt es mit dem langsamsten Schiff aus allen Spalten und misst, wie lange man höchstens zögern darf: mindestens 2 s auf 600 hohem Feld, 3,5 s auf 700, 2 bis 2,5 s auf 860.

| Variante | Regel | Ab |
|---|---|---|
| **Einmaltor** (leicht) | wie oben | G 2,5 |
| **Takttor** (mittel) | öffnet und schließt: 2,8 s offen, 0,6 s Fahrt, 1,2 s zu, 0,6 s Fahrt; zwei Flügel, Öffnung 120 in der Mitte, keine Gasse, dafür kommt immer eine offene Zeit vor der Schiffshöhe. Ein ruhendes Schiff braucht 0,9 s Durchlass. | G 4 |
| **Doppeltor** (schwer) | zwei Einmaltore, Öffnungen auf verschiedenen Seiten, Abstand 320 | G 6 |
| **Schotts im Gang** (schwer) | wie in `MISSIONEN.md` 3.6; im geschlossenen Zustand hilft nur Warten oder die eine Berührung | G 8, nur wenn das Thema `gang` hat |

- **Waffen.** Geschlossene Flügel halten Schüsse beider Seiten auf, die Öffnung lässt sie durch. Kein Schaden am Tor. Mit M9 hält ein angeschossener Schaltkasten das Tor 4 s offen. Schiffe mit
  Phase fliegen hindurch; nötig ist kein Skill.
- **Zusammenspiel.** Spürer zerschellen am geschlossenen Tor. Nicht zusammen mit `sturm`, `tor`, `biss`, Mauer. Während des Schließens keine Welle vom Typ `kamikaze` oder `stachel`.
- **Wo.** Endlosmodus, Plätze „Mechanik" und „Ansturm"; Schotts zusätzlich im Thema Schwarmträger. In der Kampagne nur auf Wunsch: Mission 10 Etappe 2 war dafür entworfen; das **ändert
  `sim-herzwerk`**.
- **Umsetzung.** `G.TER.schott` neben `K.tor` (`umfeld-end.js` 76–92) mit `step`, `hit`, `push`. `hit` stoppt Schüsse über `pbTerrain`/`ebTerrain` ohne weiteren Eingriff. `push` wie beim Takttor,
  das am unteren Rand schon zur Lücke schiebt; neu ist nur die Durchlässigkeit nach der ersten Berührung. Für den Simulations-Piloten je eine Zeile in `umfeldCost` und `umfeldZiel` (96–105). Name
  `schott`, weil `tor` vergeben ist.
- **Prüfen.** Selbsttest für alle Feldhöhen und Startspalten: langsamstes Schiff, 0,4 s Reaktion, kommt ohne Berührung durch Öffnung oder Gasse; ruhendes Schiff prallt genau einmal auf und fliegt weiter. Mission 4 über mehrere Zufallsreihen: kein Gegner in einem Tor, gleich viele wie ohne Tore.

### 3.3 Spürer: wendige Raketen (M3)

**Vorschlag: Gegnergeschoss ja, neue Spielerwaffe nein.**

- **Gegner:** Der Spürer ist ein kleiner, abschießbarer Flugkörper mit begrenztem Treibstoff. Das fehlt im Spiel: ein Angriff, den man abschießen, ausfliegen oder umlenken kann.
- **Spieler:** Die lenkende Rakete gibt es als Fusion aus Brandrakete und Suchdrohnen. Eine neue Grundwaffe bräche die Vorgabe „wenige Grundwaffen" [A] und die Schadensstaffel [A] und berührte die
  Rezepte. Wer mehr will, bekommt die Fusion lebendiger gezeichnet: seitlicher Ausstoß, 0,1 s später Zündung, engere Kurve im Bild bei gleichem Schaden (MECH-9, freiwillig).

**Entschieden am 24.12.2026.** Zielsuchende Raketen der Gegner gibt es nur in der Kernschmelze [A]: Dort verschießen sie Raketenwerfer, und nur diese Werfer muss man ausschalten (`KAMPAGNE.md`, Mission
„Kernschmelze“). Überall sonst gilt weiter „Raketen gibt es nicht mehr“ (`SPIELDEFINITION.md`, Abschnitt zu den Waffen): kein Spürer in den übrigen Missionen, im Endlosmodus, auf der Mauer oder bei
Bossen. Die Werte unten gelten für die Kernschmelze; was darüber hinausgeht (Köcher, Hakenschläger), bleibt Entwurf und wird nicht gebaut.

**Ablauf.** Am Werfer klappt eine Luke auf und glüht 0,8 s. Zwei Spürer springen seitlich heraus, zünden und ziehen im Bogen auf das Schiff zu, hinter sich eine helle Spur. Man wartet, zieht im
letzten Moment quer – sie kommen nicht mehr herum. Oder man führt sie in einen Fels, ein Tor oder die Mauer.

| Startwerte [V] | Spürer | Hakenschläger (ab G 6) |
|---|---|---|
| Leben | 0,5 DL | 1 DL |
| Tempo, Wendigkeit | 170/s, 2,1 rad/s (Kurvenradius rund 80; Kamikaze rund 145) | gerade Stücke zu 300/s |
| Lenkung | 2,2 s, dann geradeaus, verglüht nach 4 s | hält zweimal 0,5 s an, dreht sichtbar, stürzt weiter; vor dem letzten Sturz 0,8 s Ziellinie |
| Ende der Lenkung | sobald er auf Schiffshöhe ist; er kehrt **nie von unten** zurück | ebenso |
| Schaden | 10 × `dmgMul` | 14 × `dmgMul` |
| Zugleich | höchstens 4 | höchstens 2 |

- **Bestehen.** Quer ziehen, abschießen, umlenken. Trifft ein Spürer Gelände, Platte oder einen anderen Gegner, richtet er dort im Umkreis 40 rund 3 DL Schaden an.
- **Nebenrechnung zum Ausweichen** (vereinfachte Bahnen außerhalb des Spiels, ein Spürer, 54 Startlagen, Schiffe mit 126, 230 und 320/s): Wer bei Abstand 60 bis 90 zur richtigen Seite zieht,
  entkommt immer, wer schon bei 220 zieht, nur in 37 bis 78 % der Fälle. Mit 2,4 rad/s und 3,2 s Lenkzeit hätte das langsamste Schiff bei Abstand 60 nicht immer entkommen können; deshalb die
  milderen Werte. Zwei Spürer zugleich sind nicht gerechnet.
- **Waffen.** Suchdrohnen und Gewehr treffen ihn leicht, Strahlen und Schrot auch. Die Schockwelle, die kleine Schüsse löscht, zerstört ihn. Wirbt also für Vielfalt, verlangt nichts.
- **Heck.** Vorbeigeflogene Spürer sind harmlos; eine Heckwaffe holt noch ihre Münzen.
- **Leicht bis schwer.** Ein Werfer mit zwei Spürern alle 5 s · zwei Werfer versetzt · Hakenschläger · Spürer aus einem Geschütz auf der Mauer.
- **Bosse.** In der ersten Fassung keine. Hydra, Matriarchin und Fenris haben schon suchende Angriffe.
- **Wo.** Nur in der Kernschmelze.
- **Umsetzung.** `SP.ENEMIES.spuerer` und `koecher` in `world.js`, Bewegung als `G.AI.spuerer` nach dem Muster von `home` (`enemies.js` 281–287). Als Gegner statt als Geschoss, damit Treffer,
  Drops und Zielhilfe gelten; er entsteht über `spawnBrood` (Münzwert gedeckelt). Er zählt zur Grenze der Kleinteile (`KLEIN` in `endlos.js` 12), nicht zu den 24 Gegnern.
- **Leistung.** Höchstens vier Spuren aus dem vorhandenen Teilchensystem, je Spürer ein vorgezeichnetes Bild.
- **Prüfen.** Selbsttest: Zieht das langsamste Schiff bei Abstand 60 bis 90 zur günstigeren Seite, trifft aus keiner Startlage ein einzelner Spürer; keiner bewegt sich je nach oben, solange er
  unter dem Schiff ist; er zerschellt an Fels, Schott und Platte.

### 3.4 Gegner von hinten (M4)

**Stand:** Teil B (Pfeil auf Höhe der Feldmitte, ohne Seitenton) ist gebaut, dazu Verfolger als normale Gruppen in Mission 2 bis 6, siehe `GEGNER.md` 3.4. Teil A (Endlosmodus) und Teil C sind offen.

Drei Teile. Teil A ist fast nur Daten, Teil C ist neu.

**A. Verfolger früher.** Heute sieht sie nur, wer Mission 9 erreicht; im Endlosmodus erst, wer sie abgeschlossen hat, weil Gelände nur aus geschafften Missionen kommt. Vorschlag: eigene Vorlagen
im Endlosmodus ab G 3 mit Drohnen, ab G 5 mit Jägern, ab G 8 mit Stacheln.

**B. Verfolger lesbarer.** Winkel und Warnzeichen laufen heute in den untersten 150 Einheiten (`gfx/umfeld-end.js`, `D.spur`), also dort, wo der Finger liegt. Neu: Ein Pfeilkopf steht in der Bahn
auf Höhe der Feldmitte, die Seite ist am Ton zu hören (links tiefer, rechts höher). Im Endlosmodus 1,4 s statt 1,2 s Ansage. Mission 9 behält ihre Zeit; das neue Bild ändert dort nur das Aussehen.

**C. Treibnetz (neu).** Zwei Netzschiffe steigen links und rechts vom unteren Rand auf, zwischen ihnen spannt sich ein leuchtendes Seil über die ganze Breite. Es schiebt die Kampfzone nach oben,
näher an die Gegner, und sinkt nach einigen Sekunden zurück.

| Startwerte [V] | Verfolger (A, B) | Treibnetz (C) |
|---|---|---|
| Ansage | 1,4 s Bahn mit Pfeilkopf | 1,4 s Linie auf Zielhöhe über die ganze Breite, Banner „NETZ VON UNTEN" |
| Bewegung | 200/s, wie gebaut | steigt mit 60/s bis 62 % der Feldhöhe, bleibt 5 s, sinkt |
| Bestehen | 34 zur Seite; dafür braucht das langsamste Schiff 0,3 s | nach oben ausweichen; das Netz ist halb so schnell wie das langsamste Schiff |
| Schaden | Zusammenstoß wie jeder Gegner | Berührung 8 × `dmgMul`, schiebt nach oben |
| Leicht bis schwer | 3 Drohnen einzeln · Paare außen · Staffel zu dritt, danach eine Welle von vorn | Netz allein · mit Fernkämpfern vorn · Seil mit wandernder Lücke von 90, durch die man nach unten entkommt |

- **Ohne Heckwaffe.** Verfolgern weicht man aus und bekämpft sie, sobald sie vorn gewendet haben. Das Netz fällt nach 5 s von selbst. Beides verlangt keinen Schuss nach hinten.
- **Mit Heckwaffe, Drehturm, Co-Pilot oder Suchdrohnen.** Verfolger lassen sich im Anflug abschießen; jedes Netzschiff hat 3 DL, fällt eines, reißt das Netz und lässt einen kleinen Drop fallen.
  Damit bekommt der Heckplatz erstmals eine eigene Aufgabe.
- **Handy.** Die Netzlinie geht über die ganze Breite, der Finger verdeckt nur einen Teil. Netzschiffe bei x 60 und 340. Auf der Seite der Waffenknöpfe steigt das Netz sichtbar darüber hinaus.
  Trotzdem ist die Lesbarkeit unten das größte Risiko dieses Teils und am Gerät zu prüfen.
- **Zusammenspiel.** Nie mit `biss`, `sturm`, Mauer oder Schließtor zugleich: Der Weg nach oben muss frei sein. Nicht beim Boss; Fenris bringt eigene Angriffe von unten mit.
- **Umsetzung.** A: Vorlagen `renner` in den neuen Daten, Zeiten je Vorlage statt nur aus `T.renner` (`umfeld-end.js` 11, 34–42). B: `D.spur` in `gfx/umfeld-end.js`. C: `G.TER.netz` mit `step`,
  `push`; Netzschiffe als `solid`, die am Körper hängen wie Geschütze an der Plattform (`addGun`, `terrain.js` 24). Pilot: Zeile in `umfeldCost`.
- **Prüfen.** Vanguard ohne Schuss übersteht jede Vorlage ohne Schaden, wenn sie 0,4 s nach der Ansage reagiert. Bei Höhe 600 bleiben über dem Netz mindestens 300 frei. Standbilder mit
  eingezeichneter Fingerfläche (Kreis Radius 45, 50 unter dem Schiff).

## 4. Weitere Vorschläge

### 4.1 Gabelung (M5) – Entscheidung im Flug

**Ablauf.** Banner „GABELUNG", darunter zwei Zeichen: Kiste links, Schild rechts. Ein langer Keil senkt sich in die Mitte und teilt das Feld 6 bis 8 s lang. In der Frachtspur stehen Kisten und
zwei Geschütze, in der ruhigen Spur fliegt eine kleine Drohnengruppe. Wer unentschlossen in der Mitte bleibt, wird zur näheren Seite geschoben.

| Punkt | Festlegung [V] |
|---|---|
| Ansage | Zeichen 2,0 s, bevor die Spitze ins Bild kommt; die Spitze blinkt |
| Maße | Keil 60 breit, 520 lang, Tempo 70; je Spur 170 frei |
| Leicht bis schwer | Kisten gegen Ruhe · Frachtspur mit Rissplatte davor · beide Spuren gefährlich, aber verschieden: links Geschütze, rechts Verfolger |
| Waffen, Schiffe | Der Keil hält Schüsse auf: Wer eine Seite wählt, kämpft nur dort. Schwache Schiffe nehmen die ruhige Spur und verlieren nur die Kisten. |
| Ausweg | Keine Spur schließt sich. Berührung des Keils wie jede Wand, einmal 8 × `dmgMul`. |
| Zusammenspiel | Nicht mit `gang`, Schließtor, Netz. Wellen dieser Zeit nur in Spalte 0,2 und 0,8. |
| Wo | Endlosmodus ab G 2,5, Plätze „Auftakt" und „Mechanik". Kampagne: Mission 4 böte sich an, **ändert `sim-guertel`**. |
| Umsetzung | `plattform` mit `x: 0.5, w: 60, h: 520` kann Schub, Treffer und Geschütze schon (`terrain.js` 154–175). Neu: Spitze im Bild, Zeichen im Banner, Kiste `fracht` als `solid`-Gegner mit 5 DL. |
| Prüfen | Aus jeder Startspalte erreicht das langsamste Schiff jede Spur ohne Berührung. Zeitraffer mit Seed: Beide Spuren kommen vor. |

### 4.2 Nachläufer (M6) – der eigene Weg als Hindernis

**Ablauf.** Ein flacher Jäger taucht hinter dem Schiff auf und klebt an dessen Bahn: Er fliegt jede Bewegung 1,6 s später nach. Seine Strecke ist als dünne Leuchtspur zu sehen. Wer stehen bleibt,
wird eingeholt; wer im Kreis fliegt, schneidet die eigene Spur. Nach 8 s verliert er die Fährte, zieht nach oben und stellt sich vorn.

| Punkt | Festlegung [V] |
|---|---|
| Ansage | Die Spur leuchtet 1,2 s lang auf, bevor der Jäger erscheint; er startet am Anfang der Spur. |
| Bestehen | In Bewegung bleiben: 30 Einheiten Weg in 1,6 s genügen. Oder ihn über die eigene Bahn in Fels, Platte oder Schließtor führen; dort zerschellt er und zahlt doppelt. |
| Werte | 4 DL, feuert nicht, Zusammenstoß wie jeder Gegner; höchstens einer, ab G 8 zwei mit 1,2 und 2,4 s Abstand |
| Heck | Er sitzt fast immer hinter dem Schiff: leichte Beute für Heckwaffe, Drehturm, Suchdrohnen. Ohne sie bekämpft man ihn nach 8 s vorn. |
| Handy | Kritisch, wenn er direkt unter dem Finger liegt. Deshalb leuchtet die Spur auch über dem Schiff weiter, und bei Abstand unter 60 blinkt der Rand des Schiffs. |
| Zusammenspiel | Mit Meteoriten und Mauer reizvoll. Nicht im `gang`, nicht mit Netz oder Verfolgern. |
| Wo | Endlosmodus ab G 4, Platz „Duell" oder „Ansturm". Kampagne vorerst nicht. |
| Umsetzung | `G.AI.nach` in neuer Datei; Ringpuffer mit 120 Positionen des Schiffs im Flugzustand; Spur als ein Linienzug. |
| Prüfen | Ruhendes Schiff wird genau einmal gerammt; ein Schiff, das zwischen zwei Punkten im Abstand 100 pendelt, übersteht 8 s; Spur endet nie im Gelände, ohne dass der Jäger zerschellt. |

### 4.3 Bergungskreis (M7) – Gier gegen Sicherheit

**Ablauf.** Eine beschädigte Kapsel treibt schräg durchs Bild, um sie ein gestrichelter Kreis. Solange das Schiff darin ist, füllt sich der Ring; nach zusammen 3 s öffnet sie sich. Verlässt man
den Kreis, bleibt der Fortschritt stehen. Fliegt sie hinaus, ist sie weg.

| Punkt | Festlegung [V] |
|---|---|
| Ansage | Zeichen am Rand 1,5 s vorher, dort, wo sie eintritt |
| Werte | Kreisradius 62, Tempo 45, etwa 9 s erreichbar, höhere Hälfte des Feldes; Inhalt: ein großer Drop |
| Leicht bis schwer | allein · während einer Welle · dicht an einem Geschütz oder einer Mauer entlang |
| Waffen, Schiffe | Schüsse schaden der Kapsel nicht. Schwache Waffen haben denselben Zugang zur Beute wie starke; das ist hier der Reiz. |
| Ausweg | Man darf sie immer ignorieren. |
| Wo | Endlosmodus, höchstens einmal je Etappe, nicht beim Boss. In der Kampagne wäre das zusätzliche Einnahme: **WIRTSCHAFT neu rechnen**. |
| Umsetzung | Objekt in `S.ter` mit `frei: true` (hält den Boss nicht auf), Zeichnung als ein Bogen; Beute über `dropPickup` (`combat.js`). |
| Prüfen | 3 s im Kreis öffnen genau einmal; Drops je Etappe im Bericht des Zeitraffers mit und ohne Kapsel vergleichen. |

### 4.4 Übrige Ideen

- **Treibstofftanks (M8, Gelände).** Einzelne rote Tanks treiben im Feld. Ein Treffer lässt sie 0,6 s blinken, dann explodieren sie im Umkreis 90 mit 6 DL Schaden an Gegnern und Platten; das
  Schiff trifft es mit 10 × `dmgMul`, der Kreis ist vorher zu sehen. Führt die Minenkette aus `SPIELSPASS.md` weiter und gibt schwachen Waffen einen Hebel gegen Mauern.
- **Schaltwerk (M9, „Worauf zuerst?").** Ein leuchtender Kasten am Rand mit sichtbarer Leitung zu Tor oder Geschützen; 6 DL. Zerstört: Tor bleibt 4 s offen oder die Geschütze schweigen 6 s. Baut
  den Generator aus `SPIELSPASS.md`. Nie der einzige Weg.
- **Strömung (M10, Gelände).** Zwei 110 breite Bahnen mit wandernden Strichen schieben alles darin mit 40/s zur Seite, Geschosse eingeschlossen; Ansage 1,5 s. Verwandt mit dem Sog aus
  `SPIELSPASS.md`. Risiko: Bei relativer Fingersteuerung wirkt fremder Schub wie ein Fehler. Erst als Versuch im Testgelände.
- **Frachtzug (M11, Ereignis).** Sechs Wagen queren das Feld auf halber Höhe mit 70/s, dazwischen Lücken von 90. Zwei Wagen sind Fracht (5 DL, Münzen), die übrigen fest. Er ist eine bewegliche
  Mauer, unter der man durchschlüpft; Ansage 1,2 s mit Schienenlinie. Kein Muss, er räumt das Feld von selbst.
- **Trümmerschlag (M12, Ereignis).** Drei bis fünf Schatten wachsen 1,2 s, dann schlägt dort ein Wrackteil ein, Radius 34, 10 × `dmgMul`. Mindestens 70 freie Bahn dazwischen. Trifft auch Gegner,
  man kann sie also hineinlocken. Schatten nie in den untersten 120 Einheiten.
- **Wettring (M13, Risiko gegen Belohnung).** Ein goldener Ring treibt vorbei, Durchmesser 80. Wer hindurchfliegt, löst 12 s mit 1,4-facher Dichte aus und bekommt für diese Zeit 1,6-fache Münzen.
  Wer nicht will, fliegt vorbei. Nur im Endlosmodus, weil er Einnahmen verschiebt; Grenze von 24 Gegnern bleibt.
- **Lockboje (M14, Gegnerverhalten).** Eine Boje wird nach dem ersten Treffer 5 s lang aktiv: Gegner im Umkreis 160 zielen auf sie statt auf das Schiff. Bosse und angesagte Bahnen nicht. Verlangt
  einen Eingriff in `aimFrom`/`leadFrom` (`enemies.js`), deshalb nur mit eigener Prüfung der Kampagne.
- **Geleit (M15, Ereignis).** Ein Frachter mit sichtbarem Lebensbalken fliegt 15 s langsam mit. Kommt er durch, wirft er einen Drop und Münzen ab; geht er verloren, fehlt nur das. Gegner zielen zu
  einem Drittel auf ihn. Der größte Aufwand der Liste, weil er überall als Ziel gelten müsste.

## 5. Verworfen

| Idee | Grund |
|---|---|
| Geschosse von unten oder hinten | unter dem Finger nicht zu sehen; verstößt gegen `MISSIONEN.md` 3.2 |
| Mauer ohne Rissplatte und ohne Zerfall | setzt überhitzte und schwache Schiffe fest |
| Tor, das sofort zerstört | Berührung ist im ganzen Spiel kein Soforttod |
| Raketenwerfer als neue Grundwaffe | gegen [A] „Raketen gibt es nicht mehr" und „wenige Grundwaffen"; lenkende Raketen gibt es als Fusion |
| Spürer, der nach dem Vorbeiflug von unten zurückkommt | käme unter dem Finger hervor |
| Scrollrichtung umkehren oder Bild drehen | verwirrt auf dem Handy, dreht Knöpfe und alle Ansagen mit |
| Umgekehrte oder gestörte Steuerung | fühlt sich nach Fehler an, nicht nach Gegner |
| Mauer, die nur mit einem bestimmten Rohstoff bricht | bestraft die Waffenwahl; ohne passende Waffe kein Weg |
| Neuer Knopf (Greifhaken, Abwehr) | unten ist kein Platz, höchstens fünf Waffenknöpfe sind schon eng |
| Köder, der wie Beute aussieht und schadet | Beute muss immer verlässlich sein |

## 6. Bauplan

Regeln für alle Aufgaben:

- Neue Werte stehen in einer eigenen Tabelle `SP.MECH` (`js/data/mechaniken.js`), der Code in `js/game/mechaniken.js`, die Zeichnung in `js/gfx/mechaniken.js`, Tests in `js/tests/mechaniken.js`.
- `SP.ENEMIES` und `SP.TERRAIN` gehen in den Fingerabdruck ein (`js/main.js` 155). Neue Gegnertypen ändern ihn deshalb einmal zu Recht. **`sim-truemmer` bis `sim-herzwerk` müssen gleich bleiben**; weicht
  einer ab, ist die Aufgabe nicht fertig.
- Nach jeder Aufgabe läuft die Standardprüfung `tools\pruefen.ps1`. Handytauglichkeit und Spielgefühl prüft ein Mensch am Gerät.
- END-4 (`js/ui`, `js/model/endlos.js`) und END-8 (`endlosplan.js`, `js/data/endlos.js`) sind gerade in Arbeit. MECH-1 bis MECH-4 berühren diese Dateien nicht; MECH-5 wartet auf END-8.

| Aufgabe | Inhalt | Dateien | Braucht | Abnahme |
|---|---|---|---|---|
| **MECH-1** Gerüst | `SP.MECH`, neue Dateien, Skriptzeilen, Entwicklerparameter `?mech=<name>:<stufe>` (leerer Flug mit genau einer Vorlage, kombinierbar mit `sim`, `seed`, `pilot`) | neu `js/data/mechaniken.js`, `js/game/mechaniken.js`, `js/gfx/mechaniken.js`, `js/tests/mechaniken.js`; `index.html`, `js/dev.js` | – | `?mech=plattform:1&sim=20&seed=1` läuft zweimal mit gleichem Titel; Standardprüfung ohne `ABWEICHUNG` |
| **MECH-2** Mauer | 3.1 leicht und mittel | die vier neuen; `world.js` (`platte`), je eine Zeile in `terrain.js` (`ebTerrain`, `terrainRay`), `enemies.js` (`zielRang`), `combat.js` (Abschusszahl) | MECH-1 | Prüfungen aus 3.1; durchschlagende Schüsse treffen dahinter; zwei Standbilder (heil, Bresche) |
| **MECH-3** Schließtor | Einmaltor, Takttor, Doppeltor | die vier neuen | MECH-1 | Prüfungen aus 3.2 für H 600, 700, 860 und 13 Startspalten |
| **MECH-4** Verfolger lesbar | 3.4 B, Ansagezeit je Vorlage | `js/gfx/umfeld-end.js`, `js/game/umfeld-end.js` | – | `sim-treibjagd` und `sim-herzwerk` gleich; Standbild mit Fingerfläche zeigt den Pfeilkopf frei |
| **MECH-5** Einbau in den Endlosmodus | Vorlagen `SP.MECH.endlos` mit `ab` (G), Plätzen, Ausschlüssen; der Generator zieht sie, wenn das Thema kein Gelände hat, sonst zu einem Drittel; Faktor 0,85 auf die Dichte dieser Etappe; Verfolger ab G 3 (3.4 A) | `js/model/endlosplan.js` (`gelaendeWahl`), `js/data/endlos.js`, `js/tests/endlosplan.js` | MECH-2 bis -4, **END-8** | Bei C 3 hat jede Etappe auf dem Platz „Mechanik" eine; Prüflauf über 500 Startwerte ohne Verstoß. Die Regel „Gelände ist keine Kopie" (Test, Zeile 100) wird auf Vorlagen erweitert. |
| **MECH-6** Gabelung | 4.1 | die vier neuen; `world.js` (`fracht`) | MECH-1 | Prüfungen aus 4.1; Münzen aus Kisten höchstens 5 % der Etappe, sonst in die Einnahmesumme aufnehmen |
| **MECH-7** Spürer | 3.3, nur Spürer mit Werfer in der Kernschmelze | die vier neuen; `world.js`, `js/game/endlos.js` (`KLEIN`) | MECH-2, MECH-3, **Entscheidung 1** | Prüfungen aus 3.3; nie mehr als vier zugleich |
| **MECH-8** Treibnetz | 3.4 C | die vier neuen | MECH-4 | Prüfungen aus 3.4 |
| **MECH-9** Suchrakete lebendiger (freiwillig) | nur Bild: Ausstoß, Zündung, Spur der Fusion Brandrakete + Suchdrohnen | `js/gfx/` | Entscheidung 1 | Fingerabdruck und alle Zeitraffer gleich |
| **MECH-10** Nachläufer, Bergungskreis | 4.2 und 4.3, zwei getrennte Commits | die vier neuen; `world.js` | MECH-5 | Prüfungen aus 4.2 und 4.3 |
| **MECH-11** Messen | Endlosetappen mit und ohne Mechaniken: Dauer, Treffer, Hülle, Münzen, Anteil der Rissplatten, die von selbst zerfallen | `tools/balance/bal.js`, `BALANCE.md`, Zahlen in `SP.MECH` | MECH-5, möglichst mit END-7 | Dauer der Etappe höchstens 10 % länger; schwacher Pilot stirbt nicht öfter als in Etappen mit altem Gelände |

Kleinste Fassung, die der Auftraggeber beurteilen kann: MECH-1 bis MECH-3 über `?mech=…`, danach MECH-4 und MECH-5. M8 und M9 sind je ein Zusatz zu MECH-2 und MECH-3.

**Kampagne.** Keine Aufgabe oben ändert eine Mission. Erst wenn eine Mechanik im Endlosmodus gefällt, wandert sie in eine Mission. Betroffen wären dann: Mauer → Mission 3, Gabelung → Mission 4,
Spürer → Missionen 3 und 4, Schotts → Mission 10. Jeder Schritt verlangt neue Werte in `tools\soll.txt` und eine Messung.

## 7. Offene Entscheidungen

| Nr. | Frage | Empfehlung |
|---|---|---|
| 1 | Dürfen Gegner wieder Raketen haben, obwohl Raketen früher auf Wunsch gestrichen wurden? | **Entschieden:** nur in der Kernschmelze, abschießbar und mit begrenzter Lenkzeit (3.3). Für den Spieler keine neue Grundwaffe. |
| 2 | „Durchschießen muss": Soll die Rissplatte ohne Schuss zerfallen? | **Ja.** Sonst sitzt ein überhitztes oder schwaches Schiff fest. Wer schießt, ist schneller und bekommt die Beute. |
| 3 | Zuerst nur im Endlosmodus, oder gleich in den Missionen? | **Zuerst Endlosmodus.** Die Missionen sind abgestimmt; jede Änderung dort verlangt neues Messen. |
| 4 | Sollen Verfolger im Endlosmodus schon vor Mission 9 auftauchen? | **Ja**, ab G 3 mit Drohnen. Mission 9 verliert etwas Überraschung, behält aber Hetzer, Biss und Fenris. |
| 5 | Dürfen neue Mechaniken im Endlosmodus auftreten, die in keiner Mission vorkamen? Bisher stammt dort alles aus geschafften Missionen. | **Ja**, jede beim ersten Mal in ihrer leichten Fassung und mit Banner. |

**Unsicher:** ob das Treibnetz und der Nachläufer unter dem Finger lesbar sind; ob die Mauer als Deckung verstanden wird oder nur aufhält; ob der Simulations-Pilot Mauer und Tor gut genug fliegt,
um brauchbare Messwerte zu liefern; ob mehrere Sperren hintereinander den Fluss des Scrollens bremsen.

## 8. Fertige Bausteine

Stand 24.12.2026: Mauer (3.1), Schließtor (3.2), Treibstofftanks und Geschosswand sind gebaut. Keine Mission benutzt sie bisher. Werte in `SP.MECH` (`js/data/mechaniken.js`), je Baustein eigene Dateien
`js/game/mech-*.js`, `js/gfx/mech-*.js`, `js/tests/mech-*.js`; Gerüst in `js/game/mech.js`.

**Setzen.** Eine Zeile in `terrain: [...]` einer Mission, einer Etappe oder eines Sondereinsatzes genügt; Ansage, Schrift, Bilder, Simulations-Pilot und das Warten des Bosses folgen von selbst.

| Zeile | Wirkung |
|---|---|
| `{ kind: 'mauer', t: 20, stufe: 2 }` | ab Sekunde 20 |
| `{ kind: 'schott', boss: 12, wieder: 30 }` | im Bosskampf: 12 s nach seinem Auftritt, danach alle 30 s. Die Zeile hält den Boss nicht auf. |
| `{ kind: 'mauer', t: 20, stufe: 1, x: 0.7, tempo: 40 }` | `x` = Ort als Anteil der Feldbreite (Mauer: Rissplatte, Tor: Seite der Gasse, Tanks: Mitte der Gruppe), jeder Wert der Stufe lässt sich überschreiben |
| `sys.baustein({ kind: 'tank', stufe: 1 })` | sofort, aus dem Code eines Bosses heraus |

| Baustein | Stufen | Kurz | Dauer im Bild (Feld 700) |
|---|---|---|---|
| `mauer` | 1 leicht, 2 mittel | Fünf Platten; Rissplatte 45, dicke 130 Leben (mal `hpMul`). Die Rissplatte fällt von selbst, bevor die Mauer das Schiff erreicht. Rammen kostet je Mauer einmal 8 × `dmgMul`. | 16 s, 20 s |
| `schott` | 1 Einmaltor, 2 Takttor, 3 Doppeltor | Öffnung 200, die zufährt; kein zweiter Weg (mit `gasse: 1` bleibt eine Gasse von 76). Aufprall kostet wie ein Zusammenstoß, das Tor zerbricht. Takttor: Öffnung 120 im Takt, Berührung einmal 8 × `dmgMul`. | 13 s, 13 s, 19 s |
| `tank` | 1 einzelne, 2 Kette | Treffer oder Berührung zündet, nach 0,6 s Explosion im gezeichneten Kreis (Radius 90): 42 × `hpMul` an Gegnern, Platten zerbrechen, höchstens 6 Tanks je Kette. Das Schiff zahlt je Aufstellung höchstens einmal 6 × `dmgMul`. | 19 s, 16 s |
| `wand` | 1 Geschosse, 2 Fels | Lückenlose Wand, siehe unten. Ein Treffer von 40 % (Fels 36 %) der Gesundheit je Wand. Kommt nur, wenn eine Waffe an Bord ist, die sie öffnet. | 8 s, 14 s |

**Geschosswand** (`js/game/mech-wand.js`, Werte in `SP.MECH.wand`):

- **Stufe 1, Geschosse.** Nur eine aufgeladene Welle öffnet sie, und nur, wenn die Wand höchstens `weit` = 85 vor der Mündung ist. Sie reißt eine Lücke von `luecke` = 104 (gemessen 106 bis 119) dort, wo das Schiff beim Auslösen flog. Zu früh ausgelöst verpufft sie („TOO EARLY"). Gegen Gegner und andere Geschosse wirkt die Waffe unverändert.
- **Rahmen auf der Wand.** Er zeigt, wo die Lücke entstünde, und wird grün, sobald die Welle reicht (`sys.wandNah`). Von da an bleiben rund 0,8 s.
- **Drift.** Die Wand treibt mit 42 je Sekunde zur Mitte, die Lücke mit ihr. Wer früh auslöst, muss mitsteuern; wer spät auslöst, kommt gerade hindurch.
- **Stufe 2, Fels.** Zwei Reihen, 165 auseinander, langsamer (62 statt 95 je Sekunde). In jeder hat ein großer Brocken glühende Risse und 60 Leben (mal `hpMul`); zerschossen lässt er eine Lücke von gut 90. Der zweite liegt mindestens 100 weiter auf der anderen Seite. Feste Brocken halten Schüsse beider Seiten auf. Es öffnet jede Waffe, die nach vorn Schaden macht; auch hier wirkt eine Welle nur aus der Nähe.
- **Treffer.** 40 % oder 36 % von Hülle und Schild, einmal je Wand, der Rest löst sich auf. Dafür gilt die eigene Treffergrenze `grenze` = 45 % statt `SP.IMPACT.cap` (Feld `grenze` am Angriff, `SP.trefferGrenze`). Der Stoß wirkt immer voll, danach 1 s Schutz. Die kurze Schonzeit nach einem gewöhnlichen Treffer hilft nicht hindurch, der Schutz nach einem Zusammenstoß schon.
- **Im Bosskampf** (Zeile mit `boss:`) breitet sich Stufe 1 vom Boss nach beiden Seiten aus, mindestens 200 vor dem Schiff. Er wartet dafür, bis sein laufender Angriff vorbei ist, und beginnt keinen neuen, solange sie fliegt. Fels fällt wie sonst von oben.
- **Probe „Bullet Wall".** Eine einzige Probe, in der sich beide abwechseln (`alle` in `SP.MECH_PROBE.wand`), am Ende Leviathan mit den Werten aus „Five Shots" und beiden Wänden (`boss`). `?mech=wand:2` fliegt nur den Fels.
- **Für „Five Shots" vorbereitet, dort nicht eingesetzt:** `{ kind: 'wand', t: 62, stufe: 1 }` in die Lücke von 60 bis 67 s; `druck` wartet, solange eine Wand im Bild ist.

**Nicht zusammen** im selben Zeitraum: Mauer, Schließtor, Geschosswand, `sturm`, `tor`, `biss`. Tanks vertragen sich mit der Mauer (sie reißen sie auf) und mit Wellen.

**Ausprobieren.** `?mech=mauer:2` fliegt genau diesen Baustein, mehrere mit Komma; dazu `sim`, `seed`, `pilot`, `god`, `ship`, `mods`, `stark=<Mission ab 0>`. Im Prüfstand stehen alle Stufen unter „Proben".

**Eigene Regel für Berührung und Treffer** haben Platte und Tank über `def.nah` und `def.treffer`; `def.mech` nimmt sie aus der Abschusszahl. Eigener Schaden setzt `sys.woher` auf den Namen, danach `null`.
