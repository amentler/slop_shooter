# VFX-Konzept

Stand: 23.12.2026, zweite Fassung. Verfasst vom VFX-Agenten nach Lektüre von `js/game.js` (Stand mit Münzen, Gelände, sechs neuen Gegnertypen, drei neuen Bossen), `js/main.js`, den Tabellen in `js/data.js`, `GEGNER.md` (Zwischengegner) und `ARCHITEKTUR.md` (R6, Abschnitt 4 und 5). Bewegung wurde nicht gesehen, nur aus dem Code erschlossen.

**Anlass der zweiten Fassung:** Rückmeldung des Auftraggebers – „Die Effekte sind mir viel zu wenig spektakulär. Es sollte coole Partikeleffekte geben, deutlich stärker als aktuell, cool mit Explosionen. Das Brennen von Gegnern ist aktuell sehr billig mit diesem einfachen weißen Effekt." Leitlinie seither: **lieber zu viel als zu wenig**, solange Gegnergeschosse lesbar bleiben und schwache Geräte selbst herunterregeln.

Rahmen: nur Canvas 2D, keine Bilddateien, keine externen Bibliotheken, kein Nachbau fremder Spiele. Keine Aufgabe ändert Spielregeln oder Werte in `js/data.js`.

Die Abschnittsnummern 1–6 und die Aufgabennummern 1–8 sind gegenüber der ersten Fassung unverändert, weil `ARCHITEKTUR.md`, `GEGNER.md`, `TODO.md` und `SPIELDEFINITION.md` darauf verweisen. Neu sind die Unterabschnitte 2.2–2.6 und die Aufgaben 9 und 10.

Hintergründe: Ideen, Auswahl je Mission und Umsetzungsauftrag stehen in `HINTERGRUENDE.md`; der Auftrag dort ersetzt Aufgabe 3 in Abschnitt 5.

Inhalt:
1. Bestandsaufnahme
2. Effektkatalog (2.1 Übersicht · 2.2 Partikelsystem · 2.3 Explosionen · 2.4 Brand · 2.5 Waffenwirkung · 2.6 Neue Spielelemente · 2.7 Todesarten)
3. Flächen und Texturen
4. Leistungsregeln
5. Aufgabenliste für Umsetzer
6. Offene Punkte

---

## 1. Bestandsaufnahme

| Bereich | Heute (Funktion) | Wo es flach wirkt |
|---|---|---|
| Hintergrund | `render`: Fläche `#03040b`, 2 Radialverläufe in `S.L.tint` (Alpha 0,13), 110 Sterne als senkrechte Striche in 3 Tempi | Kaum Tiefe; die Level unterscheiden sich nur im Farbstich. Die hellen Striche der schnellsten Ebene (bis 8 px) sehen aus wie Geschosse. |
| Schiff | `SP.drawShip`: Umriss, weißes Cockpit-Dreieck, ein flackerndes Flammendreieck, Schräglage | Triebwerk reagiert nicht auf Schub; kein Mündungsfeuer; Hitze und Energie sind am Schiff unsichtbar. |
| Schild | `render`: dünner Kreis r 24; Skill-Schild weißer Kreis r 30; Reflexion als Sechseck | Kein Aufprall, kein Brechen, kein Wiederaufladen sichtbar. |
| Gegner | `render`: `poly` + `neon` (Füllung 0,18, Linie 2 px), Zusätze in `enemyDraw`; Treffer = 0,07 s komplett weiß | Reine Umrisse, keine Triebwerke, kein Schadenszustand; Bosse sind einfarbige Flächen. |
| **Brand** | `update`: ruft je Bild `damage(e, e.burn * dt)` auf und erzeugt mit 30 % Chance einen orangen Strich. `render` und `drawSolid`: orange Scheibe Alpha 0,35 | **`damage` setzt bei jedem Aufruf `e.flash = 0.07`. Ein brennender Gegner ist deshalb dauerhaft komplett weiß.** Das ist der „einfache weiße Effekt". Dasselbe passiert bei jeder Strahlwaffe (`updateBeam` ruft `damage` je Bild auf). |
| Geschosse | `drawShot`/`drawBeam`, je Waffe eigene Form – gut unterscheidbar | Kein Mündungsblitz. Flammenwerfer = flache Kreise in drei Farbstufen. Rakete nur Zufallsfunken, Drohne und Welle nur 2–3 Punkte. |
| Gegnergeschosse | `render`: Kreis + weißer Kern, additiv, mitten in der Effektschicht | Durch Bloom fast weiß und Pistolenkugel/Photon ähnlich. Mehr Effekte würden sie verdecken. |
| Treffer | `hitEnemy`: 3 Strichpartikel in Zufallsrichtung; Flächenschaden = ein Ring; Strahl: mit 50 % Chance ein Strich (`updateBeam`); Gelände: ein Strich (`pbTerrain`) | Keine Richtung, kein Aufblitzen; Krit nur an der gelben Zahl erkennbar; Raketen- und Blasentreffer sehen aus wie Pistolentreffer. |
| Explosionen | `explosion`: n Strichpartikel + 1 Ring; alle Gegner gleich (12 Partikel), auch Meteorit und Geschütz; Mine 14, Wingman 14, Spielertod 70 | Kein Lichtblitz, kein Feuerball, keine Trümmer, keine Stufen. |
| Boss-Tod | `kill`: 6 Explosionen im selben Bild, Wackeln 16 | Nach höchstens 0,7 s ist alles weg, danach rund 2 s leerer Bildschirm. Der Boss verschwindet sofort. |
| Wackeln | `S.shake`, Zufallsversatz je Bild in `render`, Abbau 40/s in `update` | Abschuss (Wert 2) dauert 0,05 s, praktisch unsichtbar. Kein Treffer-Stopp. |
| Münzen | `dropCoins`, Münz-Schleife in `update`, `render`: kippende Ellipse mit `neon` | Kein Glitzern, kein Einsammel-Effekt außer dem Ton. |
| Drops | `render`: Sechseck/Raute mit Buchstabe | Das Krit-Sechseck ist vom Gegner „Schütze" kaum zu unterscheiden. Einsammeln = Ring + Text. |
| Gelände | `drawGang`, `drawSlab`, `drawRock`, `drawSolid` mit `hullPattern`, `rockSprite` (Vorrat `TEX`) | Flächen und Texturen sind da. Zerstörung von Meteorit und Geschütz = dieselbe 12-Partikel-Explosion. |
| Skills | `useSkill`: je ein Ring | Phase und Überladung haben keine Daueranzeige außer Transparenz. |
| Partikel | Liste `S.parts` aus frisch erzeugten Objekten, je Bild zweimal gefiltert, Obergrenze 500, eine einzige Art (Strich) | Jede Partikelwelle erzeugt Müll für die Speicherbereinigung; nur eine Form. |
| Bloom | `bloom`: 4 Verkleinerungen, 3 additive Rücklagen (0,5/0,5/0,45) über das ganze Bild | Trägt den Look. Kostet 3 Vollbild-Zeichnungen je Bild. |

---

## 2. Effektkatalog

### 2.1 Übersicht

Geordnet nach Wirkung pro Aufwand, beste zuerst. „Ohne Bloom" heißt: Linien bekommen einen zweiten, dreimal breiten Strich mit Alpha 0,25 darunter; weiche Scheiben und Blitze wirken ohnehin.

| # | Effekt | Kurz | Einzelheiten | Aufgabe |
|---|---|---|---|---|
| A | Explosionen in 4 Stufen + Boss | Blitz, Feuerball, Funken mit Schweif, brennende Trümmer, Glut, Rauch, Schockwellen, Nachglühen, Kettenexplosionen | 2.3 | 1, 4 |
| B | Wackeln neu | weiche Schwingung statt Zittern, länger | Aufgabe 1 | 1 |
| C | Treffer-Stopp | Bild steht 40–60 ms bei großem Abschuss und Eigentreffer; Zeitlupe beim Boss-Ende | Aufgabe 1 | 1, 4 |
| D | Lesbarkeit Gegnergeschosse | dunkler Hof, farbiger Ring, weißer Kern, immer zuoberst | Abschnitt 4 | 1 |
| T | Brand | Flammen am Körper, Glut, Rauchfahne, Verkohlen, Kantenflackern, Feuerexplosion beim Tod | 2.4 | 2 |
| E | Treffer und Krit | gerichtete Funken, Lichtpunkt; Krit mit Stern, Ring, Funkenstoß und großer Zahl | 2.5 | 2 |
| U | Waffenwirkung | Flammenwerfer als Partikelstrahl, Strahl-Einschlag, Raketenrauch und große Explosion, Blasen platzen | 2.5 | 2 |
| F | Mündungsfeuer | Lichtkeil in Waffenfarbe am Bug, 0,06 s | Aufgabe 2 | 2 |
| V | Münzen | Glitzern, Leuchtspur beim Anziehen, Funken beim Einsammeln | 2.6 | 9 |
| W | Neue Gegner und Bosse | Minenzünder, Schildabpraller, Spalten, Brutstart, Sturzflug-Spur | 2.6 | 9, 4 |
| S | Flächen und Texturen | Schiffe, Gegner, Bosse als gefüllte Körper mit Platten und Neonkante | Abschnitt 3 | 7, 8 |
| I–K | Boss: Auftritt, Phasenwechsel, Tod als Abfolge | Warnstreifen und Randabdunklung; Weißblitz, Geschosse zerplatzen; Wrack, Kettenexplosionen, Endknall | Aufgabe 4 | 4 |
| X | Zwischengegner: drei Zerstörungsstufen | Teile brechen ab, Risse glühen, Funkenstöße, Rauchfahne | 2.6 | 10 |
| H | Hintergrund mit Tiefe | 2 Nebelschichten, Sterne als Punkte, je Level eigene Kulisse | Aufgabe 3 | 3 |
| G | Triebwerk | zweilagige Flamme nach Schub, Leuchtspur | Aufgabe 5 | 5 |
| L–N | Schild, Hitze, Energiemangel am Schiff | Aufprallbogen, Zerbrechen; Hitzebogen, Funken, Dampf; violettes Flackern | Aufgabe 5 | 5 |
| O | Drops | Lichtsäule, Strichring, Spur, Einsammel-Funken | Aufgabe 5 | 5 |
| P | Skills | Nova-Strahlenkranz, Sechseckwelle, Nachbilder, kreisende Funken | Aufgabe 5 | 5 |
| Q | Bahnspuren | Leuchtband für Rakete, Drohne, Welle | Aufgabe 6 | 6 |
| R | Gegnertriebwerke, Schadenszustand | Heckflamme; unter 35 % Leben Funken und Flackern | Aufgabe 6 | 6 |

Nicht empfohlen: Farbsäume oder Verzerrung (in Canvas 2D nur mit Vollbildkopien); Verläufe, die je Partikel und Bild neu erzeugt werden (weiche Scheiben kommen aus vorab gezeichneten Sprites).

Blitzschutz: Bildblitz höchstens Alpha 0,12 (Boss-Phasenwechsel 0,25, Boss-Ende 0,55), mindestens 0,35 s Abstand. Bei `prefers-reduced-motion`: Wackeln × 0,3, kein Bildblitz, kein Treffer-Stopp.

### 2.2 Partikelsystem

Das System trägt alle Effekte aus 2.3–2.6. Es ersetzt die Liste `S.parts`.

**Vorrat (Objekt-Pool).** Ein festes Feld `FX.P` mit 1600 vorab angelegten Objekten und ein Zähler `FX.n` der lebenden. Erzeugen nimmt das Objekt an Stelle `FX.n` und überschreibt alle Felder; Sterben tauscht das Objekt mit dem letzten lebenden und senkt `FX.n`. Im Spiel wird kein Partikelobjekt neu angelegt und keine Liste gefiltert. Die Reihenfolge ist egal, weil die Partikel additiv gezeichnet werden. Rauch hat einen eigenen, kleinen Vorrat `FX.S` (120), weil er nicht additiv ist.

**Felder je Partikel:** `k` (Art), `x, y, vx, vy`, `drag` (Bremsen je Sekunde), `g` (Beschleunigung in y: positiv = fällt, negativ = steigt), `life, max`, `r0, r1` (Größe am Anfang und Ende), `ramp` (Farbverlauf als Feld fertiger Farbwerte), `rot, vr`, `trail` (Abstand in Sekunden, in dem es Kinder ausstößt; 0 = keine), `tt` (Zeitgeber dafür).

**Sechs Arten:**

| Art | Aussehen | Zeichnung | Typische Werte |
|---|---|---|---|
| `SPARK` Funke mit Schweif | heller Strich, Länge nach Tempo | Linie von (x, y) nach (x − vx·0,035, y − vy·0,035), höchstens 16 px; Breite 0,5 + 1,5 × Rest-Leben | Tempo 80–480 px/s, `drag` 2,5, Leben 0,2–0,8 s |
| `EMBER` Glut | winziger Punkt, flackert, fällt oder steigt | gefülltes Quadrat 2×2 bis 3×3, Alpha × (0,7 + 0,3·sin) | Tempo 10–140, `g` +60 (Explosion) oder −40 (Brand), Leben 0,6–1,4 s |
| `SHARD` Trümmer | drehendes Dreieck mit Leuchtspur, brennt nach | Dreiecksumriss Kante 3–7 px, Linie 1,4, in Objektfarbe; stößt über `trail` 0,05 s kleine `FLAME`-Kinder aus, solange Rest-Leben > 35 % | Tempo 40–200, `drag` 1,2, `vr` ±8 rad/s, Leben 0,6–1,4 s |
| `GLOW` Lichtscheibe | weiche runde Scheibe: Blitz, Nachglühen, Leuchtperle | `drawImage` eines vorab gezeichneten Leuchtsprites (siehe unten), Größe 2r, Alpha = Start-Alpha × Rest-Leben | Blitz: r bis 3 × Gegnerradius, 0,10–0,16 s. Nachglühen: Alpha 0,35, 0,6–1,6 s |
| `FLAME` Feuerwolke | weiche Scheibe, die wächst und dabei von Weißgelb über Orange nach Rot abdunkelt | wie `GLOW`, Farbe aus `ramp` nach Alter, Größe von `r0` nach `r1` | r 4→14, `g` −60, Leben 0,25–0,6 s, Start-Alpha 0,7 |
| `SMOKE` Rauch | dunkle, wachsende Wolke, **nicht additiv** | Sprite in `#0c0d14`, `source-over`, Alpha höchstens 0,3; eigener Durchgang direkt nach Gegnern und Spieler | r 4→14, Leben 0,8–1,4 s |

**Leuchtsprites.** Eine Funktion `glowTex(farbe)` zeichnet einmal je Farbe ein 32×32-Canvas mit Radialverlauf (Mitte Farbe Alpha 1, bei 40 % Alpha 0,45, Rand 0) und legt es im vorhandenen Vorrat `TEX` unter `'glow' + farbe` ab. Höchstens 48 Farben; Regenbogen-Waffen (`rb`) nehmen Weiß.

**Farbverläufe (`ramp`)** als feste Felder:
- `FIRE` = `['#fff6c8', '#ffd24d', '#ff8a3d', '#ff3d2e', '#7a1a0a']`
- je Objektfarbe: `[ '#ffffff', '#fff2b0', farbe, farbe ]` – so behalten Explosionen die Farbe des Gegners.
- `ROCK` = `['#ffd0a0', '#b98a66', '#6a4a36']`, `GOLD` = `['#ffffff', '#ffe066', '#ffb01a']`.

**Eigener Zufall.** Alle Effekte ziehen ihre Zufallszahlen aus `fxRand()` (ein eigener kleiner Generator, z. B. der vorhandene `seeded`), **nie aus `Math.random` oder `rand`**. Grund: Mit `?seed=` muss der Zeitraffer-Titel gleich bleiben (`ARCHITEKTUR.md` 5); Effekte dürfen der Simulation keine Zufallszahlen wegnehmen.

**Geburtenbremse.** Je Bild entstehen höchstens 220 / 120 / 60 neue Partikel (Qualität 2 / 1 / 0). Blitze und Ringe sind ausgenommen. So erzeugt auch eine Kettenexplosion keinen Ruckler. Ist der Vorrat voll oder die Bremse erreicht, wird der neue Partikel verworfen.

**Mengenfaktor.** Jede Stückzahl in diesem Dokument gilt für Qualität 2 und wird mit `FX.k` = 1 / 0,6 / 0,35 multipliziert.

**Zeitplan.** `S.seq` ist eine Liste aus `{ t, fn }`; `updateFx` zählt herunter und ruft `fn` bei 0 auf. Darüber laufen Kettenexplosionen. Die Funktionen darin dürfen nur Effekte erzeugen, nie Spielzustand ändern.

### 2.3 Explosionen

Bausteine jeder Explosion, in dieser zeitlichen Folge:
1. **Lichtblitz** (0–0,16 s): weiße `GLOW`-Scheibe, bei großen zusätzlich Bildblitz.
2. **Feuerball** (0–0,5 s): `FLAME`-Wolken, die aus der Mitte quellen (Tempo 20–90 px/s nach außen), Verlauf Weiß → Gelb → Objektfarbe → Dunkelrot.
3. **Funken mit Schweif**: schnell, radial, 30 % weiß.
4. **Brennende Trümmer**: `SHARD` mit Leuchtspur aus kleinen Flammen.
5. **Glut**: `EMBER`, langsam, fällt.
6. **Schockwellen**: Ringe, einer dick und schnell, einer weiß und klein, bei großen ein dritter verzögert.
7. **Rauch**: `SMOKE`, bleibt am längsten.
8. **Nachglühen**: eine `GLOW`-Scheibe in Objektfarbe am Ort, Alpha 0,35, klingt langsam ab.
9. **Kettenexplosion** (ab Stufe 3): kleinere Explosionen versetzt und verzögert.

| | Stufe 1 | Stufe 2 | Stufe 3 | Stufe 4 |
|---|---|---|---|---|
| Wer | Radius ≤ 13: Drohne, Kamikaze, Querläufer, Mine, Scherbe, Stachel, Wingman | 14–19: Jäger, Schütze, Minenleger, Bollwerk, Spalter, Geschütz | 20–23: Panzer | ≥ 24: Brutschiff, Zwischengegner, Spielertod |
| Lichtblitz | r × 2,2, 0,10 s | r × 2,6, 0,12 s | r × 3,0, 0,16 s, Bildblitz 0,10 | r × 3,4, 0,18 s, Bildblitz 0,12 |
| Feuerball (`FLAME`) | 6, r 5→12 | 10, r 6→16 | 16, r 7→20 | 24, r 8→26 |
| Funken | 18, 80–300 px/s, 0,25–0,6 s | 32, 100–380 | 56, 120–460, 0,3–0,8 s | 80, 140–520 |
| Trümmer, brennend | 4 | 7 | 12 | 18 |
| Glut | 4 | 8 | 14 | 20 |
| Rauch | 0 | 4 | 8 | 12 |
| Schockwellen | 1: bis r × 3, 0,35 s, Breite 2,5 | 2: Farbe bis r × 3,4 (0,4 s, Breite 3); weiß bis r × 2 (0,25 s) | 3: Farbe bis 100 (0,55 s, Breite 4); weiß bis 62 (0,3 s); Farbe bis 140 (0,7 s, Breite 1,5, 0,08 s verzögert) | wie 3, aber 130 / 80 / 190, Breite 5 |
| Nachglühen | 0,6 s | 0,9 s | 1,4 s | 1,8 s |
| Kette | – | – | 2 × Stufe 1 bei ±r, nach 0,10 und 0,22 s | 4 × Stufe 2 im Umkreis 1,2 r, nach 0,08 / 0,18 / 0,30 / 0,45 s |
| Wackeln (`S.shake` mindestens) | 2,5 | 4 | 7 | 10 |
| Treffer-Stopp | – | – | 0,04 s | 0,06 s |
| Partikel gesamt (Qualität 2) | ≈ 35 | ≈ 65 | ≈ 150 mit Kette | ≈ 350 mit Kette, verteilt auf 0,5 s |

Sonderfälle:
- **Meteorit** (`e.def.solid === 'rock'`): Stufe 2 nach Stückzahl, aber Verlauf `ROCK`, kein Feuerball; stattdessen 10 Felsbrocken (`SHARD`, gefüllt, Kante 4–9 px, ohne Leuchtspur), 6 `SMOKE` als Staub, Ring in `#ffb27a`.
- **Geschütz** (`solid === 'turret'`): Stufe 2, dazu das Rohr als ein großes Trümmerteil (Rechteck 18×8, dreht mit 6 rad/s, 1,2 s).
- **Mine** (`enemyAI.mine`): Stufe 1 in `#ff7a2e`, Ring bis 40 – deckt sich mit dem Kranz der 8 Geschosse.
- **Wingman**: Stufe 1 in Schiffsfarbe, dazu 6 Trümmer.
- **Spielertod**: Stufe 4 in Schiffsfarbe plus Stufe 3 in Weiß nach 0,12 s; Treffer-Stopp 0,12 s.
- **Boss**: siehe 2.7 (Kette, großer Knall, eigener Ausklang je Boss).
- **Todesart je Typ:** Die Stufen gelten seit 2.7 als Baustein; wie ein Gegner stirbt, legt 2.7 fest.
- **Brennender Gegner**: Feuerexplosion, siehe 2.4.

### 2.4 Brand

Ziel: Ein brennender Gegner sieht aus wie ein Wrack im Feuer, nicht wie eine weiße Fläche.

**Erster Schritt (behebt den „weißen Effekt"):** Schaden durch Brand und durch Strahlen darf das weiße Aufblitzen nicht auslösen. Im Brand-Zweig von `update` und in `updateBeam` den Wert `e.flash` vor dem Aufruf von `damage` merken und danach zurückschreiben. `damage` selbst bleibt unverändert.

**Brandstärke.** Eine Funktion `burnI(e)` liefert 0…3: `Math.min(3, e.burn / 6) * Math.min(1, e.burnT / 0.5)` (Flammen-Munition mit Brand 6/s = 1, Supernova mit 14/s = 2,3; in den letzten 0,5 s klingt das Feuer ab). Führt das Spiel später Brandstapel ein, wird nur diese Funktion angepasst (Stapelzahl statt `e.burn / 6`); alle Zahlen unten hängen an `I = burnI(e)`.

**Was man sieht**, solange `e.burnT > 0`:

| Schicht | Aussehen | Zahlen |
|---|---|---|
| Wärmeschein | weiche orange Scheibe hinter dem Gegner | 1 Leuchtsprite `#ff6a1e`, Radius 1,8 r, Alpha 0,14 + 0,08 × I, flackert mit ±20 % |
| Verkohlen | der Körper wird dunkel, die Einfärbung verschwindet | Form mit `#000000` füllen, Alpha 0,2 + 0,1 × I (höchstens 0,5); darüber in der Mitte eine Glutscheibe `#ff5a1e`, Radius 0,7 r, Alpha 0,2 + 0,1·sin(t × 9) |
| Kantenflackern | die Neonkante glüht unruhig orange | Form zusätzlich additiv in `#ffb03d` nachziehen, Breite 2,5, Alpha 0,25 + 0,45 × Zufall je Bild (aus `fxRand`) |
| Flammen | züngelnde Feuerwolken am Körper, die **gegen die Flugrichtung** wegziehen | `FLAME`, (10 + 8 × I) × r/14 Stück je Sekunde, höchstens 60/s je Gegner (Boss 90/s). Start an zufälligem Punkt im Umkreis 0,75 r. Tempo: −0,4 × Gegnergeschwindigkeit + (±18, −40…−90). Größe (0,22 + 0,06 × I) × r → × 1,6, Leben 0,35–0,6 s, Verlauf `FIRE`, Start-Alpha 0,7 |
| Glutfunken | einzelne helle Punkte steigen auf und trudeln | `EMBER`, 3 × I je Sekunde, Tempo 60–140 nach oben, seitlich ±40, `g` −40, Leben 0,6–1,1 s, `#ffb03d` |
| Rauchfahne | dunkle Wolken hinter dem Gegner | `SMOKE`, 4 × I je Sekunde, r 4→12, Leben 0,8–1,2 s, Alpha 0,28; nicht bei Qualität 0 |

Die Gegnergeschwindigkeit wird nur für die Optik bestimmt: letzte Position in `e.lx, e.ly` merken und durch `dt` teilen.

**Momente:**
- **Entzünden** (`burnT` springt von 0 auf > 0): 8 `FLAME` auf einmal, Ring `#ff8a3d` bis 1,6 r in 0,2 s.
- **Erlöschen** (`burnT` läuft ab, Gegner lebt): 5 `SMOKE`, 4 Glutpunkte; die Verkohlung klingt in 0,5 s ab.
- **Tod eines brennenden Gegners = Feuerexplosion:** Explosion eine Stufe höher als nach Radius (höchstens 4), Verlauf `FIRE` statt Objektfarbe, Feuerball-Stückzahl × 1,5 und bis 1,6 r groß, alle Trümmer brennen 1,6 s nach, 10 zusätzliche Glutpunkte in hohem Bogen (Tempo 120–260, `g` +160), Rauch × 2, Nachglühen 1,6 s in `#ff5a1e`. Erkennung in `kill`: `e.burnT > 0`.

**Bosse und Zwischengegner:** Flammen sitzen an 6 festen Brandherden (beim Entzünden einmal zufällig im Körper gewählt, in `e.bpts` gemerkt) statt überall – so bleibt der Körper lesbar.

**Meteorit und Geschütz** (`drawSolid`): dieselben Schichten; die Verkohlung beim Meteoriten entfällt (er ist schon dunkel), dafür glühen seine Risse heller.

**Deckel:** Brennen mehr als 7 Gegner zugleich, wird die Flammenrate aller mit 7 / Anzahl multipliziert und jede Flamme bis 45 % größer; ab 12 entfallen dunkler Rand und Glutscheibe. Brand-Partikel dürfen höchstens 35 % des Vorrats belegen.

### 2.5 Waffenwirkung

**Normaler Treffer** (`hitEnemy`): 6 Funken im Kegel ±0,9 rad zurück zum Schützen (90–280 px/s, 0,10–0,28 s, Geschossfarbe), `GLOW` in `b.c2`, Radius 2,4 × Geschossradius, 0,07 s. Ab 20 Schaden zusätzlich Ring bis 10 in 0,12 s.

**Krit** – muss auf den ersten Blick anders aussehen:
- Stern: 4 Strahlen der Länge 22 (Breite 2) plus 4 diagonale der Länge 12, 0,18 s, `#ffe14d`; in der Mitte `GLOW` weiß, Radius 10, 0,10 s.
- 12 Funken gelb-weiß, 160–420 px/s, rundum.
- Ring `#ffe14d` bis 26 in 0,2 s.
- Schadenszahl: Schrift 700 18 px (statt 15), startet mit 1,6-facher Größe und schrumpft in 0,12 s auf 1; dunkle Kontur 3 px `#201400`.
- `S.shake` mindestens 1,5.
- Bremse: höchstens 12 Sterne je Sekunde; darüber nur Funken.

**Flammenwerfer** (`form === 'flame'`) als Partikelstrahl:
- Jedes Flammengeschoss der eigenen Waffen ist eine Feuerzunge (`drawZunge`): zwei vorab gezeichnete Bilder je Waffenfarbe, heiß und ausbrennend, in Flugrichtung gestreckt, mit der Entfernung wachsend, an der Mündung blasser. Gegnerflammen bleiben weiche Scheiben.
- Alle 0,45 s ein Glutpunkt; keine weiteren Kinder, die Zungen überlappen sich selbst.
- Kein Treffer und keine Explosion der eigenen Waffen hellt das ganze Bild auf. Der weiße Kern (`kern`) ist höchstens etwa schiffsgroß, nie liegen zwei übereinander; überlagerte Knalle zeigen nur Ringe und Funken in Farbe (`fx.wucht`, `fx.blast`, `fx.folge`).
- An der Mündung, solange gefeuert wird: `GLOW` in `b.c2`, Radius 7–10 flackernd.
- Trifft eine Flamme einen Gegner: 1 bis 2 `FLAME` am Trefferpunkt, je Gegner höchstens alle 0,12 s, die seitlich wegschlagen (Feuer „umspült" den Gegner).
- Menge: bei 15 Schuss/s und 0,5 s Flugzeit rund 8 Geschosse und 40 Kinder zugleich.

**Strahlwaffen** (`updateBeam`, `drawBeam`):
- Einschlagpunkt (Strahl endet an Gegner oder Gelände): `GLOW` in `c2`, Radius 3 × halbe Breite + 8, flackernd; 40 Funken/s im Kegel ±1,1 rad zurück zur Quelle (120–320 px/s, 0,15–0,35 s, abwechselnd `c2` und Strahlfarbe); 8 Schmelztropfen/s (`EMBER`, `g` +120, 0,5 s).
- Durchschlagene Gegner: am Eintrittspunkt 12 Funken/s.
- Getroffener Gegner: statt Dauerweiß (siehe 2.4, erster Schritt) glüht seine Kante in der Strahlfarbe (Form additiv nachziehen, Breite 2,5, Alpha 0,5).
- Mündung: `GLOW` Radius 7–10, dazu 6 Lichtpunkte/s, die aus 20 px Entfernung in die Mündung laufen.
- Menge: je Strahl höchstens 50 Partikel/s; Breitbandstrahl mit 3 Strahlen rund 40 lebende Partikel. Zutaten sieht man regelhaft: Eis zieht Kristalle nach (Strahl, Spur: Kristalle am Rand), Elektro eine Zackenlinie, Welle ein Band entlang der geflogenen Bahn, Suche kreisende Punkte, Gewehr helle Stiche; dazu mischt `tint` in `catalog.js` die Farbe der Zutat ein. Railguns haben keinen Strahl, sondern eine Spur (`gfx.drawRails`: zwei Linienzüge je Spur, unter allen Schiffen, höchstens 14).

**Stoßwellen** (`js/gfx/fronts.js`): eine Druckkante (Farbe breit, Weiß schmal) mit breitem blassem Körper und zwei Bögen dahinter, ab 55 % der Reichweite blasser; nur Linienzüge und kleine Flächen, höchstens sechs Züge je Front. Feuer flackert und lässt Glut zurück, Eis trägt Kristalle, Elektro zackt, Licht wirft Strahlen voraus, die Dünung wogt. Ringwellen sind dünne Vollkreise in Waffenfarbe. Viele Fronten teilen sich das Licht. Gegner: ganze Fläche als gestrichelter Bogen, zuletzt weiß blinkend, dann die Front mit feindlichem Rand.

**Raketen** (`b.rocket`):
- Im Flug: alle 0,025 s eine Abgasperle (`GLOW` in `b.c3`, r 2,5→6, 0,45 s, Start-Alpha 0,5), alle 0,06 s ein `SMOKE` (r 3→9, 0,8 s; nicht bei Qualität 0). Am Heck ein Leuchtsprite, Radius 2,5 × Geschossradius.
- Einschlag (`b.explode`), skaliert mit dem Explosionsradius E: Lichtblitz Radius 1,1 E für 0,12 s; 8 + E/8 `FLAME` im Umkreis 0,6 E; 24 Funken; Ring bis E (0,3 s, Breite 4) und weißer Ring bis 0,6 E; 4 brennende Trümmer; Nachglühen 0,8 s; `S.shake` mindestens 3.
- Bremse für schnell feuernde Sprenggeschosse: mehr als 6 Einschläge in 0,5 s → halbe Stückzahlen.

**Energieblasen** (`form === 'orb'`):
- Jeder Treffer: Wellenring in Geschossfarbe von r auf 3 r in 0,2 s, 6 Tropfen (`SPARK` in `c2`, tangential, 80–180 px/s).
- **Platzen**, wenn die Blase endet (letzter Treffer, Gelände, Lebensende im Bild): `GLOW` Radius 2,5 r für 0,08 s, Ring bis 4 r in 0,25 s, 10 Tropfen radial (60–200 px/s), 3 kleine Bläschenringe (r 2→5, treiben 0,4 s auseinander).

**Gelände-Treffer** (`pbTerrain`): 4 Funken als Abpraller von der Wand weg, `GLOW` 0,06 s; Flammen: 2 `FLAME`, die an der Wand entlang züngeln.

**Mündungsfeuer** (alle Projektilwaffen): je Schuss 0,06 s Kreis in Waffenfarbe (Radius 4 + 5k) und Keil in `c2` (Länge 16k, Breite 7) in Schussrichtung, dazu 2 Funken nach vorn.

### 2.6 Neue Spielelemente

**Münzen** (`dropCoins`, Münz-Schleife in `update`, Münzblock in `render`):
- Ruhe: unter jeder Münze ein Leuchtsprite `#ffd84d`, Radius 9, Alpha 0,22. Alle 0,6 s (Phase aus `m.t` und `m.x`) ein Glitzerstern: 4 Strahlen der Länge 6, weiß, 0,12 s, an der Münzkante. Münzen ab Wert 25 bekommen einen zweiten, dünnen Ring.
- Geburt: 4 goldene Funken je Münze (Verlauf `GOLD`), beim Boss 2.
- Angezogen: alle 0,04 s eine Leuchtperle (`GLOW`, r 2, 0,2 s). Höchstens 60 Perlen zugleich für alle Münzen – beim Sieg, wenn alle Münzen einfliegen, ergibt das einen goldenen Wirbel.
- Eingesammelt: 5 goldene Funken zum Schiff hin, Ring `#ffd84d` bis 12 in 0,15 s am Schiff. Die Werte werden 0,25 s lang gesammelt und als eine Zahl „+n" in Gold über dem Schiff gezeigt (wie `flushDmg` bei Schadenszahlen), damit kein Textteppich entsteht.
- Lesbarkeit: Münzen bleiben kippende Ellipsen mit Kante und liegen unter den Gegnergeschossen; diese haben nach Aufgabe 1 Hof und Ring.

**Wingman-Zerstörung** (Wingman-Zweig in `update`): Explosion Stufe 1 in Schiffsfarbe plus 6 Trümmer, `S.shake` mindestens 5, kurzer roter Ring bis 40; der Text „WINGMAN VERLOREN" bleibt.

**Gelände:** Meteorit und Geschütz siehe Sonderfälle in 2.3. Zerstörte Geschütze bleiben als Wrack stehen (Aufgabe 8). Unzerstörbare Meteoriten (`drawRock` mit `solid`) geben bei Treffern Felsstaub ab (3 `SMOKE`, 4 Funken in `#aebcd6`).

**Neue Gegnertypen** (Zusätze in `enemyDraw` und `enemyAI`, nur Optik):

| Typ | Effekt |
|---|---|
| Querläufer | Triebwerksstreifen quer zur Flugrichtung (Linie 14 px, Alpha 0,5) |
| Minenleger | beim Ablegen einer Mine 5 `SMOKE` und 4 Funken nach hinten |
| Mine | Zünder blinkt immer schneller (Frequenz 2 → 12 Hz über die Zündzeit), in der letzten 0,5 s wachsender roter Ring bis 40 als Vorwarnung |
| Bollwerk | Treffer auf den geschlossenen Schild (`e.block`): 5 weiße Funken als Abpraller und Aufblitzen des Schildbogens an der Trefferstelle |
| Spalter | beim Zerteilen (`splitEnemy`) grüner Rissblitz (Linie über den Körper, 0,1 s) und 8 Funken in `#c8ff7a` |
| Brutschiff | beim Ausstoß je Seite 4 `FLAME` in `#e05aff` und ein Lichtblitz an der Luke |
| Stachel | im Sturzflug 3 Nachbilder (Alpha 0,3/0,18/0,08) und eine dünne rote Spur |

**Neue Bosse** (Arachne, Matriarchin, Erebos): Auftritt, Phasenwechsel und Tod wie bei allen Bossen (Aufgabe 4). Der Phasenwechsel hängt an der gemeinsamen Funktion `bossPhase` und am gleichartigen Zweig in `bossAI.leviathan`. Der Schildbogen der Matriarchin (`shieldArc`) bekommt dieselben Abpraller wie das Bollwerk.

**Zwischengegner mit drei Zerstörungsstufen** (kommend, `GEGNER.md` Abschnitt 4 und Aufgabe G4):

| | Übergang in die Stufe | Dauerzustand |
|---|---|---|
| Stufe 2 (unter ~66 %) | An der Bruchstelle Explosion Stufe 2. Das abbrechende Teil fliegt als großes Trümmerstück weg: eigene Form (das Teilstück des Körpers), Tempo 60–120 px/s vom Körper weg, dreht mit 3 rad/s, brennt mit Leuchtspur, verblasst nach 1,6 s. Bildblitz 0,08, Treffer-Stopp 0,05 s, `S.shake` 6, Ring bis 120. | 2–3 dunkle Risslinien mit glühendem Rand (`#ff8a3d`, Breite 1,2, flackernd). An der Bruchstelle pulsierender Leuchtsprite `#ff6a1e` (Radius 10, Alpha 0,3–0,6) und **Funkenstöße**: alle 0,3–0,6 s ein Stoß aus 3–5 Funken (im Mittel 3 Funken/s wie in `GEGNER.md`, aber stoßweise – das liest sich als Kurzschluss). Kernlicht flackert, Neonkante 80 %, ein Triebwerk aus. |
| Stufe 3 (unter ~33 %) | wie oben am zweiten Teil; zusätzlich 2 Nachexplosionen Stufe 1 entlang der Risse nach 0,15 und 0,3 s. | Einfärbung halbiert, Glutrisse heller. Funkenstöße alle 0,15–0,3 s mit 4–6 Funken (≈ 8/s). Rauchfahne: höchstens 8 `SMOKE` zugleich, nicht additiv. 2 Glutpunkte/s. Kernlicht blinkt unregelmäßig, Neonkante 60 % und flackernd, Schieflage 0,15 rad. |
| Tod | Explosion Stufe 4, dazu zwei Nachexplosionen Stufe 2 nach 0,2 und 0,4 s; die restlichen Körperteile fliegen als 2–3 große brennende Trümmerstücke auseinander. | – |

Brennt ein Zwischengegner zusätzlich, gilt 2.4 mit 6 Brandherden; die Bruchstellen zählen als Brandherde.

### 2.7 Todesarten (umgesetzt in `js/gfx/deaths.js`)

Der Gegner ist beim Abschuss sofort tot und harmlos; nur sein Abbild läuft nach. Es wird unter lebenden Gegnern, Spieler und Geschossen gezeichnet, zieht seinen Zufall aus `FX.rand` und verändert kein Spielobjekt außer der Erschütterung.

| Art | Was man sieht | Dauer | Mittel |
|---|---|---|---|
| `verpuffen` | Körper bläht sich auf, blasse Wolke in Gegnerfarbe mit gebogenen Kanten; kein Feuer, kein Blitz | 0,6 s | Bildfolge |
| `dematerialisieren` | Lichtlinie läuft über den Körper, er zerfällt in ein Raster; die Felder steigen auf und erlöschen | 0,85 s | Bildfolge |
| `zersplittern` | springt in glasige Flächen, die sich drehen und aufblitzen; kein Feuer | 0,85 s | rund 15–25 Splitterbildchen |
| `implodieren` | Licht strömt nach innen, Körper stürzt drehend in einen schwarzen Punkt, dann dünner Ring | 0,72 s | Bildfolge, 1 Ring |
| `ausbrennen` | verkohlt, trudelt mit Restschwung brennend weiter, Rauchfahne | 1,05 s | Bildfolge, Flammen und Rauch aus dem Vorrat |
| `knall` | gefüllter Zackenblitz und Explosion nach 2.3 | 0,2 s + 2.3 | Vorrat |
| `broeckeln` | Fels bricht in gefüllte Brocken mit Staub | 1,0 s | Splitterbildchen, Rauch |
| `mehrfach` | dunkler Rumpf mit wachsenden Glutrissen, Kette kleiner Explosionen in zunehmender Folge, großer Knall, Rumpfplatten | Kette 0,5–1,0 s nach Radius (3–8 Explosionen), Boss 1,3 s (11); Platten 1 s | Bildfolge, Vorrat, Splitterbildchen |

`mehrfach` kann mit `fin` in eine zweite Art übergehen und mit `weg` die Reihenfolge der Kette festlegen (`laengs` von der Schwanzflosse zum Bug, `seiten` außen im Wechsel nach innen, `innen` zur Mitte).

| Gegner | Todesart | Warum |
|---|---|---|
| Drohne | verpuffen | leichte Massenware, häufigster Tod: kurz und billig |
| Jäger, Querläufer | ausbrennen | Flieger stürzen ab |
| Schütze | dematerialisieren | Auge, Energiewesen |
| Kamikaze, Mine, Geschütz | knall | Sprengladung, Munition (Geschütz verliert sein Rohr) |
| Panzer, Minenleger, Brutschiff | mehrfach | groß bzw. voller Minen; Brutschiff am längsten |
| Bollwerk | implodieren | Schildfeld bricht zusammen |
| Spalter, Scherbe, Stachel | zersplittern | kristallin |
| Netzknoten | zersplittern | Stern im Netz der Arachne |
| Koppler | implodieren | Lichtbogen fällt in sich zusammen |
| Elster, Hüter | dematerialisieren | Trickser, Energiefeld |
| Elitegegner (jeder Typ) | mehrfach → Todesart des Typs | Kette in ihrer Größe, dazu goldene Ringe |
| Meteorit | broeckeln | Fels |
| Goliath | mehrfach (`seiten`) | klassischer Knall mit Rumpfplatten |
| Hydra | mehrfach → ausbrennen | sinkt brennend weg |
| Leviathan | mehrfach (`laengs`) → dematerialisieren | löst sich in Licht auf |
| Arachne | mehrfach (`innen`) → zersplittern | Beine zerspringen |
| Matriarchin | mehrfach (`innen`) → verpuffen | Blütenstaub |
| Erebos | mehrfach (`innen`) → implodieren, dann Knall | dunkler Kern |
| *geplant:* Klette | verpuffen | Sporen |
| Spürer | knall | Rakete |
| Sichel, Brennglas | mehrfach → zersplittern | Klingen, Linse |
| Rottenführer | mehrfach → ausbrennen | Flieger |
| Köcher | mehrfach | Raketenvorrat geht hoch |
| Strudel | mehrfach → implodieren | Sog |

- **Unbekannter Typ:** Radius ≤ 11 `verpuffen`, < 20 `knall`, sonst `mehrfach`. Der Selbsttest verlangt für jeden Eintrag in `SP.ENEMIES` und `SP.BOSSES` eine Zeile in `FX.deaths.MAP`. Die Tabelle steht nicht in `js/data/world.js`, weil dort jedes Feld in den Fingerabdruck eingeht.
- **Todesursache:** Wer brennend stirbt, brennt aus statt zu verpuffen oder zu dematerialisieren; `knall` und `mehrfach` werden zur Feuerexplosion. Eis gibt es im Spiel noch nicht; kommt ein Zustand dazu, genügt eine Zeile in `die` (Kälte → `zersplittern`).
- **Leistung:** Die Hüllen sind vorgerenderte Bildfolgen (`book`, je Typ einmal, beim Missionsstart gezeichnet), die Splitter vorgerenderte Bildchen (`atlas`); je Bild fallen nur `drawImage`-Aufrufe an. Nur der Boss wird direkt gezeichnet, aus einem Abbild seiner Gestalt im Augenblick des Todes (`snapshot`): Köpfe, Glieder, Beine, Blätter und Ringe bleiben während der Kette als dunkles Wrack stehen, Lichtfelder und Splitter kommen aus derselben Form.
- **Voll oder knapp:** Jede Art hat zwei Fassungen, entschieden wird allein in `full(src)`. Kleine Gegner (Radius < 14) sind ab 5 laufenden Hüllen knapp, mittlere (< 20) ab 7, große, sobald 3 große (bei mehr als 7 Hüllen: eine) in voller Fassung laufen, der Boss nie; die Kette prüft vor jeder Explosion neu; bei niedriger Qualität früher. Knapp heißt: halb so viele Splitter, keine Rauchfahne, Flammen auf ein Drittel, Kette halbiert und aus Blitz, Ring und sechs Funken statt Explosion nach 2.3. Ein gemeinsames Effektbudget gehört genau an diese Stelle.
- **Obergrenze:** 48 / 28 / 14 Hüllen je Qualitätsstufe, darüber nur ein Ring.
- **Schonung:** Einzelne Gegner lösen keinen Bildblitz mehr aus, der Boss einen schwachen (0,08 statt 0,4). Verlangt das System „weniger Bewegung", entfallen Bildblitz, Zittern und Erschütterung der Todesarten.
- **Ansehen:** Testgelände (Entwicklermodus), Abschnitt „Todesarten ansehen"; oder `?test=test&sim=1&god=1&boom=tod-arten:0.3` (weitere Formen im Kopf von `js/ui/deathtest.js`).

---

## 3. Flächen und Texturen

Anforderung des Auftraggebers: Die Grafik soll nicht nur aus Strichen bestehen, sondern auch aus Flächen mit einfachen Texturen – Meteoriten, größere Raumschiffe mit Gängen, durch die man fliegt, Waffenplattformen mit stationären Geschützen.

Stand: Das Gelände ist im Spiel und bereits texturiert (`hullPattern`, `rockSprite`, `drawGang`, `drawSlab`, `drawRock`, `drawSolid`, Vorrat `TEX`). Schiffe, Gegner und Bosse sind noch reine Umrisse.

### Grundsatz: vier Lagen je Objekt
Von unten nach oben:
1. **Dunkle Füllung** mit Textur (Platten, Fels), deckend (`source-over`).
2. **Einfärbung**: die Objektfarbe mit Alpha 0,20–0,28 darüber, damit die Farbkodierung der Gegner bleibt.
3. **Formschattierung**: ein Verlauf von hell (oben links, Weiß Alpha 0,10) nach dunkel (unten rechts, Schwarz Alpha 0,35), dazu 1–2 nach innen versetzte Konturen als Panzerplatten.
4. **Neonkante** wie heute (2 px, volle Farbe) plus wenige leuchtende Details (Kern, Cockpit, Geschützmündungen), additiv.

### Zusammenspiel mit additiven Geschossen und Bloom
- **Füllungen bleiben dunkel**: höchstens etwa 15 % Helligkeit (Richtwert `#0b1020` bis `#1a2030`), Texturkontrast höchstens ±8 %. Dann leuchten additive Geschosse und Partikel über einer Fläche genauso wie über dem Hintergrund, und der Bloom hebt die Flächen nicht zu grauem Dunst an.
- **Bloom-Schwelle**: Heute wird das ganze Bild weichgezeichnet zurückgelegt, also auch jede Fläche. Die erste Verkleinerung wird einmal mit `multiply` auf sich selbst gezeichnet. Das quadriert die Helligkeit; dunkle Flächen fallen fast heraus, Neonkanten und Feuer bleiben. Zum Ausgleich die Rücklagen von 0,5/0,5/0,45 auf etwa 0,65/0,6/0,5 anheben. Kosten: eine Zeichnung in halber Auflösung. Startwerte; per Screenshot abgleichen.
- **Kollision lesbar**: Die helle Kante liegt exakt auf der Kollisionsgrenze. Regel für das ganze Spiel: Was Schaden macht oder blockiert, hat eine helle Kante; Kulisse hat keine.
- **Größen:** Alle Maße in diesem Dokument sind Grundmaße. Im Flug gelten sie mal `SP.SIZE` (`js/data/size.js`): Schiff und Gegner 0,84, Bosse 0,9, eigene Schüsse 0,78, Gegnergeschosse 0,9, Effekte je Gruppe. Eigene Schüsse treffen so breit wie in Grundmaßen (`slack` in `js/game/combat.js`), damit die Schwierigkeit bleibt. Ringe mit Regelwirkung (Nova, Schild, Sprengradius) zeigen die wahre Reichweite. Schadenszahlen liegen unter den Schüssen, Fundmeldungen am linken unteren Rand. Überdeckung messen: `tools/groesse/mess.html`.
- **Reihenfolge in `render`**: Hintergrund → Kulisse → Gelände → Gegner → Spieler → Rauch → Münzen und Drops → eigene Geschosse und Partikel (additiv) → Gegnergeschosse mit dunklem Hof zuoberst → Texte.
- **Ohne Bloom** gewinnt das Bild durch die Flächen, weil sie nicht vom Leuchten abhängen.

### Texturvorrat
Einmal vorab gezeichnet, im vorhandenen `TEX` abgelegt (nicht neu anlegen). Kacheln 128×128 Pixel für 64×64 logische Einheiten, in dunklen Graustufen, nahtlos wiederholbar, als `createPattern(…, 'repeat')` mit Verkleinerung 0,5 über `pattern.setTransform`.

| Kachel | Inhalt | Verwendung |
|---|---|---|
| vorhanden: `hullPattern(c, farbe)` | Plattenreihen mit Fugen, Nieten, Warnstreifen in der Objektfarbe | Großschiff-Wände, Plattformen; künftig auch Bosse |
| neu: `plate` | Grund `#0b1020`; Fugen im 16-px-Raster (1 px `#05070f`, daneben 1 px Weiß Alpha 0,05), 3 Lüftungsschlitze, keine Nieten | Gegner, Spielerschiffe |
| vorhanden: `rockSprite(solid, v)` | Fels mit Lichtkante, Schraffur, Kratern, bei zerstörbaren glühende Risse | Meteoriten |
| neu: `stripe` | transparente Kachel mit Schrägstreifen 8 px, `#ffb03d` Alpha 0,22 | Warnkanten an Engstellen, Plattformränder |
| neu: `glowTex(farbe)` | weiche Leuchtscheibe 32×32 (siehe 2.2) | alle weichen Partikel |

### Sprites
Jeder Gegnertyp, jeder Boss und jedes Spielerschiff wird einmal mit allen vier Lagen in ein eigenes Offscreen-Canvas gezeichnet (Größe = Durchmesser + 8 Rand, mal Pixelmaßstab), zusätzlich je eine weiße Treffer-Variante. Im Spiel ist ein Objekt dann ein einziges `drawImage` (mit Drehung) – billiger als heute Pfad + Füllung + Strich. Neu gebaut wird nur in `resize`. Leuchtdetails, die sich bewegen (Kernring des Bosses, Triebwerk, Brand), bleiben live gezeichnet.

### Aussehen je Objekt
- **Spielerschiffe**: `plate`, Einfärbung in Schiffsfarbe 0,28, Verlauf Bug hell → Heck dunkel, zwei Flügelstreifen in Schiffsfarbe (Alpha 0,5), Cockpit als gefüllte Kanzel (`#bfeaff` Alpha 0,85 mit weißem Glanzpunkt), Neonkante wie heute.
- **Kleine Gegner**: `plate`, Einfärbung 0,22, eine Innenkontur (Form × 0,6, Linie 1 px, Alpha 0,35), Kernpunkt in Gegnerfarbe additiv (r 2,5). Die Zusätze aus `enemyDraw` bleiben live darüber.
- **Bosse**: Plattenmuster aus `hullPattern` in Bossfarbe, Einfärbung 0,20, Innenkonturen bei × 0,75 und × 0,5, Warnstreifen an zwei Außenplatten, leuchtende Geschützöffnungen an den Stellen, aus denen sie feuern (Koordinaten aus `bossAI`).
- **Meteoriten**: vorhanden. Ergänzen: Kante im aufgehellten Level-Farbton statt fester Farbe bei unzerstörbaren, damit sie zur Mission passen.
- **Großschiff-Wände und Gänge**: vorhanden (Muster, Kante, Positionslichter). Ergänzen: 12 px Schattenverlauf zur Gangseite, `stripe` an Engstellen, blinkende Fenster.
- **Waffenplattformen und Geschütze**: vorhanden (Platte, Sockel, Rohr, glühende Mündung vor dem Schuss). Ergänzen: `stripe`-Rand, Bolzen, Verlauf auf dem Sockel, wachsendes Mündungsleuchten statt festem Punkt, Wrack nach Zerstörung.

### Kosten
Füllung mit Muster ist eine normale Flächenfüllung. Sprites sparen gegenüber heute Zeichenbefehle. Speicher: unter 40 kleine Canvas plus höchstens 48 Leuchtsprites, zusammen deutlich unter einem Vollbild.

---

## 4. Leistungsregeln

### Qualitätsstufe
`FX.q` = 2 (hoch), 1 (mittel), 0 (niedrig). Steuerung: Adressparameter `?fx=0|1|2`; Automatik in `frame`: gleitender Mittelwert der echten Bildzeit, über 24 ms für 2 s (frühestens 3 s nach Start) senkt um eine Stufe, nie wieder hoch in derselben Mission. Später eine Auswahl „Effekte: Auto/Hoch/Mittel/Niedrig" im Menü (UI/UX-Agent, braucht ein Feld im Spielstand).

### Obergrenzen

| | Qualität 2 | Qualität 1 | Qualität 0 | bisher |
|---|---|---|---|---|
| Partikel (Vorrat `FX.P`) | 1600 | 800 | 300 | 500 |
| Rauch (Vorrat `FX.S`) | 120 | 60 | 0 | – |
| neue Partikel je Bild | 220 | 120 | 60 | unbegrenzt |
| Mengenfaktor `FX.k` | 1 | 0,6 | 0,35 | – |
| Ringe | 64 | 48 | 32 | unbegrenzt |
| Bahnspuren (Aufgabe 6) | 40 | 24 | 0 | – |
| Texte | 45 | 45 | 45 | 45 |
| Anteil Brand-Partikel | 35 % | 35 % | 35 % | – |

Ist eine Grenze erreicht, wird der neue Schmuckeffekt verworfen; alte werden nie vorzeitig gelöscht.

### Warum die höheren Zahlen tragbar sind
- **Der Vorrat nimmt die Last von der Speicherbereinigung.** Heute erzeugt jeder Partikel ein Objekt, und zwei Filter je Bild erzeugen zwei neue Listen. Mit dem Pool entsteht im Spiel kein Objekt mehr; die Kosten sind nur noch Rechnen und Zeichnen.
- **Zeichnen:** Ein Partikel ist ein kurzer Strich, ein 2-px-Quadrat oder ein `drawImage` eines 32-px-Sprites. 1600 davon liegen auf einem Rechner im niedrigen einstelligen Millisekundenbereich. Der teuerste Posten bleibt der Bloom mit 3 Vollbildzeichnungen; daran ändert sich nichts.
- **Die Geburtenbremse** verhindert Spitzen: Auch die größte Kettenexplosion verteilt sich über mehrere Bilder.
- **Die volle Zahl wird selten erreicht.** Rechnung für eine dichte Szene: 2 Explosionen Stufe 2 je Sekunde (je 65 Partikel, mittlere Lebensdauer 0,5 s) ≈ 65 lebend; 6 brennende Gegner ≈ 6 × 25 = 150; Flammenwerfer ≈ 50; zwei Strahlen ≈ 30; Treffer ≈ 40; Münzen ≈ 30. Zusammen rund 370. Die 1600 sind Reserve für Boss-Tod und Feuersturm.
- **Schwache Geräte** fallen über die Automatik auf 800 und 300; das ist bei 300 immer noch mehr sichtbare Wirkung als heute, weil die Arten (Blitz, Feuerball, Ring) erhalten bleiben und nur die Stückzahlen sinken.

Das ist eine Abschätzung aus dem Code, keine Messung. Ob 1600 auf einem Handy halten, zeigt erst ein Gerät; die Automatik ist die Absicherung.

### Einschläge am eigenen Schiff

`js/gfx/einschlag.js`: Kugeln platzen, Bolzen zersprühen, Bomben explodieren klein, Eis zersplittert, Blitz läuft um die Hülle, Flammen teilen sich; Railgun, Strahl und Welle zeigen Ein- und Austritt. Am Schild leuchtet zusätzlich die Stelle auf. 0,22 bis 0,34 s, höchstens acht zugleich, nur Linien und kleine Flächen in der Farbe des Geschosses, kein Weiß, unter den Gegnergeschossen gezeichnet.

### Lesbarkeit der Gegnergeschosse (Pflicht)
Mehr Spektakel ist nur zulässig, weil diese Regeln gelten:
1. **Gegnergeschosse zuletzt** und mit eigenem Aussehen: dunkler Hof (`#03040b`, Alpha 0,55, Radius + 3, nicht additiv), Farbring, weißer Kern. Der Hof schneidet jedes Geschoss aus Feuer und Blitz heraus.
2. **Dämpfung bei Geschossdichte:** Sind mehr als 30 Gegnergeschosse im Bild, wird die gesamte Partikelschicht mit Alpha 0,7 gezeichnet, ab 60 mit 0,5.
3. **Helle Flächen sind kurz:** Lichtblitze höchstens 0,18 s; alles Langlebige (Nachglühen, Rauch, Glut) hat höchstens Alpha 0,35.
4. **Formverbot:** Kein Effekt ist eine runde, gefüllte Scheibe von 4–6 px in den Geschossfarben `#ff3d6e`, `#ff7ad9`, `#c9a6ff`, `#ffb03d`, `#7dffd0`, `#f0c8ff`. Glutpunkte sind höchstens 3 px groß und eckig; Funken sind Striche.
5. **Feuer gehört den Gegnern:** Flammen und Rauch entstehen an Gegnern und in der oberen Bildhälfte; am Spielerschiff gibt es keine großflächigen Dauereffekte.
6. **Kein Effekt am Schiff verdeckt die Trefferfläche:** Lichtblitze im Umkreis von 40 px um das Spielerschiff werden mit halber Alpha gezeichnet.

### Weitere Regeln
- **Qualität 1:** Stückzahlen × 0,6, kein Hecktriebwerk der Gegner.
- **Qualität 0:** Stückzahlen × 0,35, kein Rauch, keine Bahnspuren, eine Nebelschicht, keine Level-Kulisse, Bloom nur 2 statt 3 Rücklagen, Gerätepixel-Faktor höchstens 1,5 (heute 2 in `resize`).
- **Bloom aus:** nichts entfällt; Ringe und Strahlen bekommen den breiten Unterstrich. Weiße Flächen kleiner halten als mit Bloom gedacht, weil Bloom sie rund 1,5-fach aufbläst.
- **Nichts Neues braucht Vollbildkopien.** Pro Bild keine neuen Verläufe, außer 2–3 für Vignette und Lichtsäulen.
- **Effekte berühren die Simulation nicht:** eigener Zufall (`fxRand`), `S.seq` nur für Optik, Treffer-Stopp nur in `frame` und nie in `G.simulate`. Der Zeitraffer-Titel mit `?seed=` bleibt gleich (siehe Abschnitt 6 zur einmaligen Ausnahme in Aufgabe 1).

---

## 5. Aufgabenliste für Umsetzer

### Für alle Aufgaben
- Nur Darstellung. Keine Werte in `js/data.js`, keine Schadens-, Zeit- oder Trefferlogik ändern.
- Stellen werden über Funktionsnamen benannt; Zeilen verschieben sich. **Aufgaben 1 und 2 nennen die Namen im heutigen `js/game.js` und sind ohne die Umbauschritte R1–R6 ausführbar.** Für alle späteren Aufgaben gilt die Zuordnung in `ARCHITEKTUR.md` Abschnitt 4.1 (dort stehen dieselben Funktionen unter `js/gfx/*` und `js/game/*`).
- Zufall in Effekten nur aus `fxRand`.
- Nach jeder Aufgabe: Prüfskript mit `?test=test&mods=gewehr,streu,rakete&sim=1.6&god=1&seed=1` ohne Fehlerleiste und ohne Konsolenfehler; `?selftest=1` mit unverändertem Ergebnis; Zeitraffer-Titel mit `&seed=1` unverändert (Ausnahme: Aufgabe 1, siehe Abschnitt 6).
- Kurzlebige Effekte werden über die Prüfhilfe `&boom=<art>:<alter>` aus Aufgabe 1 abgenommen.

### Reihenfolge

**1 → 2 → (Umbau R1–R6) → 9 → 7 → 4 → 3 → 8 → 10 → 5 → 6**

Begründung: Den größten sichtbaren Sprung bringen Explosionen (jeder Abschuss, alle paar Sekunden) und Brand/Treffer (jeder Schuss). Beide werden vorgezogen und noch auf dem heutigen Aufbau gebaut. Danach folgen die billigen, häufig sichtbaren Dinge (Münzen, neue Gegner), dann die Körper (7) und der Boss (4, braucht die Sprites aus 7). Hintergrund, Gelände, Zwischengegner, Schiffszustand und Spuren schließen ab. Aufgabe 10 kann erst nach Aufgabe G4 aus `GEGNER.md` laufen. Wenn gekürzt werden muss: 6 zuletzt, und aus 5 nur Schild und Hitze.

| Aufgabe | Fasst an (bestehend) | Legt neu an | Setzt voraus |
|---|---|---|---|
| 1 Partikelsystem, Explosionen | `G.init`, `G.start`, `update` (Effekt-Abschnitt, Wingman-Zweig), `render` (Wackeln, Effektschicht, Gegnergeschosse), `frame`, `explosion`, `ring`, `kill`, `hurt`, `enemyAI.mine`, alle Stellen mit `S.parts.push` (`hitEnemy`, `updateBeam`, `steerShot`, `clearBullets`, `pbTerrain`, Brand-Zweig in `update`); `js/main.js` (Dev-Parameter) | `FX`, `fxRand`, `glowTex`, `part`, `smoke`, `updateFx`, `drawFx`, `boom`, `S.seq`, `G.fxQuality`, `G.fxDemo`, `G.fxStats` | – |
| 2 Brand, Treffer, Waffenwirkung | Brand-Zweig in `update`, `render` (Gegnerblock: Brandzeile), `drawSolid` (zwei Brandzeilen), `kill`, `hitEnemy`, `updateBeam`, `drawBeam`, `drawShot` (nur Flammen-Zweig), `steerShot` (Raketen-Zweig), `shoot`, `pbTerrain`, Geschoss-Schleife in `update`, `text`/Textblock in `render`, `G.fxDemo` | `burnI`, `drawBurn`, `S.star`-Einträge oder Ring-Feld `star` | 1 |
| 9 Münzen, neue Gegner | `dropCoins`, Münz-Schleife in `update`, Münzblock in `render`, `enemyDraw.*`, `enemyAI.layer`/`mine`/`bulwark`/`carrier`/`lance`, `splitEnemy`, `shieldArc` | – | 1 |
| 7 Flächen für Schiffe und Gegner | `SP.drawShip`, `G.init`, `resize`, `render` (Gegner- und Spielerblock), `bloom`, `G.fxDemo`, `TEX` (erweitern) | `buildTextures`, `drawBody`, `buildSprites` | 1, 2 |
| 4 Boss | `spawnBoss`, `kill` (Boss-Zweig), `bossPhase`, `bossAI.leviathan` (Phasen-Zweig), `bossAI.goliath`/`hydra` (nur Optik-Merker), `updateFx`, `render`, `G.fxDemo` | `S.wrecks`, `S.bossIn` | 1, 7 |
| 3 Hintergrund | `G.start`, `render` (Hintergrundblock) | `buildBg` | 1 |
| 8 Gelände veredeln | `drawGang`, `drawSlab`, `drawRock`, `rockSprite`, `drawSolid`, `drawTerrain`, `hullPattern` | `S.decals` | 1, 7 |
| 10 Zwischengegner | Zeichnung und Stufenwechsel der Zwischengegner (`eliteStage` und Zeichenroutinen aus Aufgabe G4) | `breakOff` | 1, 2, G4 |
| 5 Schiffszustand, Triebwerk, Drops, Skills | `hurt` und Aufrufer, `applyPickup`, `useSkill`, `render` (Spieler- und Drop-Block), `SP.drawShip`, `G.fxDemo` | – | 1, 7 |
| 6 Spuren, Gegnerdetails, Automatik | `shoot`, `steerShot`, Geschoss-Schleife in `update`, `drawShot` (Wellen-Zweige), `render` (Geschosse, Gegnerblock), `frame`, `resize`, `bloom` | – | 1, 7 |

Fast jede Aufgabe ändert `render`. Parallel in getrennten Arbeitskopien vertragen sich nur Aufgaben, die verschiedene Blöcke anfassen (zum Beispiel 3 neben 9). Aufgabe 1 läuft allein, Aufgabe 2 direkt danach allein.

---

### Aufgabe 1 – Partikelsystem, Explosionsstufen, Wackeln, Treffer-Stopp, Gegnergeschosse lesbar

Ziel: Jeder Abschuss ist eine echte Explosion mit Blitz, Feuerball, Funken, brennenden Trümmern, Glut, Rauch und Schockwellen. Dazu entstehen Partikelsystem und Prüfhilfen für alle folgenden Aufgaben.

Auf dem heutigen Aufbau von `js/game.js` umsetzbar. Fasst an: siehe Tabelle.

**A. Partikelsystem (nach 2.2)**
1. Oben anlegen: `const FX = { q: 2, cap: [300, 800, 1600], capS: [0, 60, 120], born: [60, 120, 220], k: [0.35, 0.6, 1], P: [], S: [], n: 0, ns: 0, b: 0, peak: 0, dropped: 0 };` und in `G.init` `FX.P` mit 1600 und `FX.S` mit 120 leeren Objekten füllen. `fxRand` als eigener Generator (der vorhandene `seeded(…)` genügt), dazu `fr(a, b)` als Gegenstück zu `rand`.
2. `glowTex(farbe)` nach 2.2 (32×32, Ablage in `TEX`).
3. `part(k, x, y, vx, vy, life, o)`: nimmt `FX.P[FX.n]`, setzt alle Felder aus `o` (`drag`, `g`, `r0`, `r1`, `ramp`, `rot`, `vr`, `trail`, `a` = Start-Alpha) mit Standardwerten und erhöht `FX.n`; gibt nichts zurück, wenn `FX.n >= FX.cap[FX.q]` oder `FX.b >= FX.born[FX.q]` (dann `FX.dropped++`). `o.must` umgeht die Geburtenbremse (für Blitze). `smoke(x, y, vx, vy, life, r0, r1)` entsprechend für `FX.S`.
4. `updateFx(dt)`: setzt `FX.b = 0`; bewegt alle lebenden Partikel (`v *= 1 − drag·dt`, `vy += g·dt`, `rot += vr·dt`, `life −= dt`); Partikel mit `trail > 0` und Rest-Leben > 35 % stoßen im Abstand `trail` eine `FLAME` aus (r 2,5→1, 0,3 s, Verlauf `FIRE`, ohne Eigenbewegung); tote per Tausch mit dem letzten lebenden entfernen. Dazu die bisherige Bewegung von `S.rings` und `S.texts` samt Filtern, und `S.seq` herunterzählen. `update` ruft `updateFx(dt)` anstelle des bisherigen Abschnitts „Effekte" auf.
5. `S.parts` entfällt. Jede Stelle mit `S.parts.push({…})` ruft stattdessen `part('SPARK', …)` mit denselben Werten auf: in `hitEnemy`, `updateBeam`, `steerShot`, `clearBullets`, `pbTerrain` und im Brand-Zweig von `update`. An diesen Stellen `rand`/`Math.random` durch `fr`/`fxRand` ersetzen. In `G.start`: `FX.n = FX.ns = 0`, `S.seq = []`, `S.stop = 0`, `S.flashA = 0`.
6. `drawFx(c)` zeichnet in dieser Folge, additiv: alle `GLOW` und `FLAME` (Leuchtsprite, Größe von `r0` nach `r1`, Farbe aus `ramp` nach Alter), dann `EMBER`, dann `SHARD`, dann `SPARK` (Zeichnung je Art nach der Tabelle in 2.2). Vor der Schleife die Dämpfung nach Abschnitt 4 bestimmen (`S.eb.length > 60 ? 0.5 : > 30 ? 0.7 : 1`) und in jede Alpha einrechnen. Rauch (`FX.S`) wird in `render` in einem eigenen, nicht additiven Durchgang direkt nach dem Spielerblock gezeichnet.
7. Ringe: `ring(x, y, max, farbe, life, o)` mit optionalen Feldern `delay`, `lw` (Startbreite, schrumpft linear auf 0,5; Standard 2,5). Bei `!SP.save.bloom` zusätzlich Unterstrich mit dreifacher Breite, Alpha × 0,25. Höchstens 64 / 48 / 32 Ringe.

**B. Explosionen (nach 2.3)**
8. `boom(x, y, farbe, stufe, r, o)` erzeugt die Bausteine nach der Tabelle in 2.3, alle Stückzahlen × `FX.k[FX.q]`. Verlauf `[ '#ffffff', '#fff2b0', farbe, farbe ]`, außer `o.ramp` ist gesetzt. Kettenexplosionen über `S.seq`. Richtwerte je Baustein:
   - Lichtblitz: `GLOW` weiß, `must`, ohne Bewegung.
   - Feuerball: `FLAME`, Start im Umkreis 0,3 r, Tempo 20–90 nach außen, `g` −30, Leben 0,25–0,5 s, Start-Alpha 0,7.
   - Funken: `SPARK`, `drag` 2,5, 30 % weiß.
   - Trümmer: `SHARD`, `drag` 1,2, `vr` ±8, `trail` 0,05, Leben 0,6–1,4 s, Tempo 40–200.
   - Glut: `EMBER`, Tempo 10–80, `g` +60, Leben 0,8–1,4 s, `#ffb03d`.
   - Rauch: `smoke`, Tempo 5–25, r 5→16, Leben 0,9–1,4 s; startet 0,1 s verzögert.
   - Nachglühen: `GLOW` in `farbe`, Radius 1,2 r, Start-Alpha 0,35.
   - Wackeln, Treffer-Stopp, Bildblitz nach Tabelle.
9. `explosion(x, y, color, n, power)` behält die Signatur und ruft nur noch `boom` auf (Stufe aus `power`: ≤ 13 → 1, ≤ 19 → 2, ≤ 23 → 3, sonst 4). So profitieren alle heutigen Aufrufer.
10. `kill`: Zweig für normale Gegner ruft `boom(e.x, e.y, e.def.color, stufe nach e.r, e.r)`; Meteorit und Geschütz nach den Sonderfällen in 2.3. Boss-Zweig: die 6 `explosion`-Aufrufe durch die vorläufige Boss-Abfolge aus 2.3 ersetzen (über `S.seq`); alles andere im Boss-Zweig bleibt.
11. `hurt` (Spielertod), `enemyAI.mine`, Wingman-Zweig in `update`: nach den Sonderfällen in 2.3.

**C. Bild**
12. Wackeln in `render` (dort, wo `sx`/`sy` aus `S.shake` berechnet werden): `a = Math.min(S.shake, 14) * 0.5`, `sx = Math.sin(S.t*61)*a`, `sy = Math.cos(S.t*53)*a`. In `update` Abbau 22/s statt 40/s.
13. Treffer-Stopp in `frame`, vor `update(dt)`: `if (S.stop > 0) { S.stop -= dt; dt *= 0.05; }`. `S.stop` nur setzen, wenn der letzte Stopp mindestens 0,3 s her ist. Zusätzlich 0,06 s in `hurt`. `G.simulate` bleibt unberührt.
14. Bildblitz: `S.flashA` klingt in `updateFx` ab; am Ende von `render` vor `bloom` ein weißes Vollrechteck additiv mit dieser Alpha.
15. `render`, Effektschicht: Reihenfolge Strahlen → eigene Geschosse → `drawFx` → Ringe → **Gegnergeschosse** (aus der bisherigen Stelle hierher verschieben): je Geschoss erst `source-over` Kreis `#03040b` Alpha 0,55 mit r + 3, dann additiv Ring in `b.color` (Linie 2, Radius r), dann weißer Kern r × 0,45.

**D. Prüfhilfen**
16. `G.fxQuality(v)` setzt und liefert 0–2. `G.fxStats()` liefert `{ n, peak, dropped }`.
17. `G.fxDemo(art, alter)` erzeugt den Effekt bei (W/2, H × 0,42), ruft `updateFx(1/60)` für `alter` Sekunden auf und zeichnet mit `render`. Arten: `1`, `2`, `3`, `4`, `boss`, `rock`, `player`.
18. `js/main.js`, im Zweig `q.get('test') !== null`: vor dem Start `&fx=0|1|2` → `fxQuality`, `&bloom=0` → `SP.save.bloom = false` (gespeichert wird in diesem Modus nicht). Nach der Zeile, die den `SIM`-Titel setzt: `&boom=3:0.12` → `fxDemo('3', 0.12)` und `document.title += ' FX ' + JSON.stringify(SP.game.fxStats())`. Ohne `&boom=` bleibt der Titel unverändert. Kopfkommentar ergänzen.

Abnahme:
- `?test=test&sim=1&god=1&seed=1&boom=3:0.12` zeigt Lichtblitz, Feuerball, Funken mit Schweif, Trümmer und mindestens 2 Ringe; der Titel meldet `"n"` über 100.
- `boom=3:0.6` zeigt Rauch, Glut, Nachglühen und brennende Trümmer mit Leuchtspur – die Explosion ist nach 0,6 s noch sichtbar.
- `boom=1:0.12` ist sichtbar kleiner als `boom=2:0.12`, dieses kleiner als `boom=4:0.2`.
- `boom=boss:0.8` zeigt mehrere Explosionen gleichzeitig in verschiedenen Stadien.
- `boom=3:0.12&bloom=0` bleibt wuchtig; `boom=3:0.12&fx=0` zeigt weniger Partikel und keinen Rauch, aber Blitz, Feuerball und Ringe.
- `?test=2&sim=30&god=1&seed=1`: Gegnergeschosse haben dunklen Hof und Farbring und sind vor jeder Explosion erkennbar.
- `?test=0&sim=60&god=1&seed=1` zweimal: gleicher Titel; `"dropped"` bleibt 0 in `?test=0&sim=60&god=1&seed=1&boom=1:0`.

---

### Aufgabe 2 – Brand, Treffer, Krit, Waffenwirkung, Mündungsfeuer

Ziel: Brennende Gegner stehen sichtbar in Flammen; jede Waffe hat einen eigenen, kräftigen Einschlag; Krits fallen auf.

Auf dem heutigen Aufbau von `js/game.js` umsetzbar, direkt nach Aufgabe 1. Fasst an: siehe Tabelle.

**A. Brand (nach 2.4)**
1. Dauerweiß beheben: im Brand-Zweig von `update` (dort, wo `damage(e, e.burn * dt, false)` steht) und in `updateBeam` (dort, wo `damage(h.e, dps * dt, false)` steht) `e.flash` vor dem Aufruf merken und danach zurückschreiben.
2. `burnI(e)` nach 2.4.
3. Im Brand-Zweig von `update` die bisherige Zeile mit dem einzelnen orangen Partikel ersetzen durch die Erzeugung nach der Tabelle in 2.4: Flammen, Glutfunken, Rauch, mit Raten je Sekunde (über einen Zeitgeber `e.bt`, nicht über Zufall je Bild). Gegnergeschwindigkeit aus `e.lx, e.ly`. Entzünden und Erlöschen über einen Merker `e.wasBurn`. Deckel bei mehr als 12 brennenden Gegnern und 35 % Vorratsanteil.
4. `drawBurn(c, e, I)` zeichnet Wärmeschein (vor dem Körper aufrufen), Verkohlung, Glutscheibe und Kantenflackern (nach dem Körper). Für die Form `poly(c, SHAPES[e.type], e.x, e.y, 1, e.rot)` verwenden; bei `e.def.solid` einen Kreis mit Radius `e.r`.
5. Die drei heutigen Brandzeilen entfernen und durch `drawBurn` ersetzen: im Gegnerblock von `render` (`if (e.burnT > 0) { … '#ff8a3d' … }`) und zweimal in `drawSolid`.
6. `kill`: bei `e.burnT > 0` Feuerexplosion nach 2.4 (über `boom` mit `o.ramp = FIRE`, `o.fire = true`).
7. Bosse: 6 Brandherde in `e.bpts`.

**B. Treffer und Krit (nach 2.5)**
8. `hitEnemy`, Funkenschleife am Ende: normaler Treffer nach 2.5. Flammen bleiben von den Funken ausgenommen, bekommen aber die 3 seitlichen `FLAME`.
9. Krit nach 2.5: Stern als Ring-Eintrag mit `star: true` (in der Ring-Zeichnung als Linien statt Kreis), Funken, Ring, `S.shake`. Schadenszahl: `text` bekommt für Krits ein Feld `pop` (Startzeit); der Textblock in `render` skaliert danach und zeichnet die Kontur mit `strokeText`.
10. Flächenschaden (`b.explode`) in `hitEnemy` und in `pbTerrain`: Raketen-Einschlag nach 2.5, einschließlich Bremse.

**C. Waffen (nach 2.5)**
11. Flammenwerfer: Flammen-Zweig in `drawShot` (`b.form === 'flame'`) auf Leuchtsprite und Verlauf umstellen. In der Geschoss-Schleife von `update` stoßen Flammengeschosse Kinder aus (Zeitgeber `b.ct`). Mündungsglühen in `render`, solange eine Flammenwaffe feuert (`w.mz`, siehe 14).
12. Strahlwaffen: `updateBeam` merkt je Strahl, ob er an Gegner oder Gelände endet (`hitEnd`), und erzeugt dort und an durchschlagenen Gegnern die Partikel nach 2.5 (Raten über `dt`). Getroffene Gegner bekommen `e.beamT = 0.1` und `e.beamCol`; der Gegnerblock in `render` zieht die Kante in dieser Farbe nach, solange `e.beamT > 0`. `drawBeam`: Einschlag-Leuchtsprite statt des heutigen Endkreises, Mündungs-Leuchtsprite am Ursprung.
13. Raketen: im Raketen-Zweig von `steerShot` Abgasperlen und Rauch nach 2.5 (Zeitgeber statt Zufall). Energieblasen: Wellenring und Tropfen in `hitEnemy`; Platzen dort, wo ein `orb`-Geschoss in der Geschoss-Schleife von `update` oder in `pbTerrain` stirbt.
14. Mündungsfeuer: in `shoot(w)` `w.mz = 0.06`; in `updateFx` für alle `S.weapons` herunterzählen. In `render` nach den Strahlen je Waffe mit `w.mz > 0` Kreis und Keil nach 2.5, Richtung `w.aim ? S.aimA : -π/2`.
15. `fxDemo`-Arten: `burn` (setzt einen brennenden Panzer in die Bildmitte), `burnkill`, `hit`, `crit`, `rocket`, `orb`.

Abnahme:
- `?test=test&mods=flamme&sim=3&god=1&seed=1`: Der Flammenwerfer ist ein geschlossener Feuerstrahl mit hellem Kern. Getroffene Gegner sind **nicht weiß**, sondern dunkel verkohlt mit Flammen, die nach oben wegziehen, Glutpunkten und Rauch.
- `&boom=burn:1.5` zeigt den brennenden Panzer mit allen Schichten; `&boom=burnkill:0.2` eine sichtbar größere, feuerfarbene Explosion als `boom=3:0.2`.
- `?test=test&mods=laser&sim=2&god=1&seed=1`: getroffener Gegner mit farbig glühender Kante statt weiß, Funkenregen und Leuchtpunkt am Einschlag.
- `?test=test&mods=rakete&sim=2.5&god=1&seed=1`: Rauchspur hinter der Rakete; `&boom=rocket:0.1` zeigt Feuerball und Doppelring.
- `&boom=crit:0.06` zeigt Stern, Ring und Funkenstoß, deutlich größer als `boom=hit:0.06`.
- `?test=test&mods=blase&sim=2&god=1&seed=1&boom=orb:0.1` zeigt das Platzen.
- `?test=test&mods=gewehr,streu,rakete,photon,welle&sim=1.6&god=1&seed=1`: am Bug mindestens ein Mündungsfeuer.
- Alle Bilder auch mit `&bloom=0` und `&fx=0` fehlerfrei; Zeitraffer-Titel mit `&seed=1` wie nach Aufgabe 1.

---

### Aufgabe 9 – Münzen und neue Gegnertypen

Ziel: Münzen glitzern und fliegen sichtbar ein; die sechs neuen Gegnertypen bekommen je einen kennzeichnenden Effekt.

Fasst an: `dropCoins`, Münz-Schleife in `update`, Münzblock in `render`, `enemyDraw.*`, `enemyAI.layer`, `enemyAI.mine`, `enemyAI.bulwark`, `enemyAI.carrier`, `enemyAI.lance`, `splitEnemy`, `shieldArc`.

1. Münzen nach 2.6: Leuchtsprite und Glitzerstern im Münzblock von `render`; Geburtsfunken in `dropCoins`; Leuchtperlen (Zeitgeber `m.gt`, Deckel 60) und Einsammel-Effekt in der Münz-Schleife von `update`. Sammelzahl: `S.coinAcc` und `S.coinT` (0,25 s), Ausgabe über `text` in `#ffd84d` über dem Schiff.
2. Neue Gegnertypen nach der Tabelle in 2.6. Jeder Effekt hängt an der genannten Stelle in `enemyAI` (Auslöser) oder `enemyDraw` (Dauerzeichnung) und ändert keine Zeitgeber oder Werte.
3. Schildabpraller: In `damage` darf nichts geändert werden; der Effekt hängt an `e.blockT` (wird dort bereits gesetzt): Solange `e.blockT > S.t`, erzeugt die Zeichenroutine (`enemyDraw.bollwerk`, `enemyDraw.matriarchin`) je 0,05 s einen Funkenstoß aus 3 weißen Funken am Schildbogen.
4. `fxDemo`-Arten `coin` (10 Münzen, werden angezogen) und `coinget`.

Abnahme:
- `?test=0&sim=20&god=1&seed=1`: Münzen im Bild haben einen goldenen Schein; `&boom=coin:0.4` zeigt Leuchtspuren zum Schiff, `&boom=coinget:0.05` Funken und Ring am Schiff.
- Je ein Standbild aus einer Mission mit Mine, Bollwerk, Brutschiff und Stachel (Zeiten aus den Wellen in `SP.LEVELS`) zeigt den jeweiligen Effekt; keines davon verdeckt ein Gegnergeschoss.
- Zeitraffer-Titel mit `&seed=1` unverändert.

---

### Aufgabe 7 – Texturvorrat, gefüllte Schiffe, Gegner und Bosse, Bloom-Schwelle

Ziel: Schiffe, Gegner und Bosse sind gefüllte, texturierte Körper mit Neonkante statt reiner Umrisse.

Fasst an: `SP.drawShip`, `G.init`, `resize`, `render` (Gegner- und Spielerblock), `bloom`, `G.fxDemo`, Vorrat `TEX` (erweitern, nicht neu anlegen). Neu: `buildTextures`, `drawBody`, `buildSprites`. `poly`, `neon`, `enemyDraw` und `drawBurn` bleiben bestehen.

1. `buildTextures()` (Aufruf in `G.init`): erzeugt die neuen Kacheln `plate` und `stripe` nach der Tabelle in Abschnitt 3 mit festem Zufallsstartwert (`seeded`) und legt sie in `TEX` ab (`pattern.setTransform(new DOMMatrix().scale(0.5))`, wenn vorhanden).
2. `drawBody(c, pts, s, farbe, opt)` zeichnet um den Ursprung die vier Lagen: Pfad füllen mit `opt.tex`; Farbfüllung Alpha `opt.tint` (Standard 0,22); mit `clip()` den Verlauf (oben links Weiß 0,10 → unten rechts Schwarz 0,35); Innenkonturen für jeden Faktor in `opt.inset` (Linie 1 px, Farbe, Alpha 0,35); Neonkante 2 px (Boss 2,6). `opt.white` zeichnet die Treffer-Variante (Füllung Weiß Alpha 0,55, Kante weiß).
3. `buildSprites()` (Aufruf am Ende von `resize`): für jeden Schlüssel in `SP.ENEMIES` ohne `solid` und in `SP.BOSSES` je ein Canvas normal und weiß, Größe `(2 × größter Formradius + 8) × scale`. Gegner mit `plate` und `inset: [0.6]`. Bosse mit `hullPattern` in Bossfarbe, `tint` 0,20, `inset: [0.75, 0.5]`, zwei `stripe`-Flächen und den Geschützöffnungen als Kreise r 4 in `#05070f` mit 1-px-Rand (Koordinaten aus `bossAI`).
4. `render`, Gegnerblock: statt `poly` + `neon` ein `drawImage` des Sprites (bei `e.flash > 0` die weiße Variante), mit `translate`/`rotate(e.rot)`. Danach live: Kernpunkt r 2,5 in Gegnerfarbe additiv; bei Bossen der vorhandene Kernring und je Geschützöffnung ein Leuchtpunkt r 3, Alpha 0,5 + 0,3·sin(t·5); `enemyDraw[e.type]`; `drawBurn`; Strahl-Kantenglühen.
5. `SP.drawShip`: Signatur unverändert (der Hangar ruft sie mit anderem `s` auf). Rumpf über `drawBody` mit `plate`, `tint` 0,28; zwei Flügelstreifen (2 px, Schiffsfarbe, Alpha 0,5); Cockpit als gefüllte Kanzel (`#bfeaff` Alpha 0,85, weißer Glanzpunkt). Wingmen ebenso bei `s` 0,5.
6. `bloom`: nach der ersten Verkleinerung `bl[0].x.globalCompositeOperation = 'multiply'; bl[0].x.drawImage(bl[0].c, 0, 0)`, danach zurück auf `source-over`; Rücklagen auf 0,65/0,6/0,5. Per Vergleich mit einem Bild vor der Änderung so abstimmen, dass Geschosse und Feuer gleich hell leuchten wie vorher.
7. `fxDemo`-Art `tex`: zeichnet die Kacheln (je 64×64), darunter alle Gegner- und Boss-Sprites und die Spielerschiffe nebeneinander.

Abnahme:
- `?test=test&sim=1&god=1&boom=tex:0` zeigt Kacheln und alle Körper gefüllt, mit erkennbaren Plattenfugen und heller Kante.
- `?test=2&sim=30&god=1&seed=1`: Gegner sind dunkle, eingefärbte Körper, ihre Farben bleiben unterscheidbar, Gegnergeschosse davor klar lesbar.
- Ein Boss-Standbild (Zeit aus `SP.LEVELS`) zeigt Platten, Innenkonturen und leuchtende Geschützöffnungen.
- `?test=test&mods=flamme&sim=3&god=1&seed=1`: Brand sieht mit Sprites mindestens so gut aus wie nach Aufgabe 2.
- `&bloom=0` bleibt plastisch. `?view=hangar` ohne Fehler.

---

### Aufgabe 4 – Boss: Auftritt, Phasenwechsel, Tod

Ziel: Der Höhepunkt jeder Mission sieht auch so aus – für alle sechs Bosse.

Fasst an: `spawnBoss`, `kill` (nur Boss-Zweig), `bossPhase`, `bossAI.leviathan` (Phasen-Zweig), `bossAI.goliath` und `bossAI.hydra` (nur ein Optik-Merker), `updateFx`, `render`, `G.fxDemo`. Neu: `S.wrecks`, `S.bossIn`.

1. Auftritt (`spawnBoss`): `S.bossIn = 2.6`, in `updateFx` herunterzählen. Solange es läuft, in `render`: zwei rote Balken (`#ff5566`, Alpha 0,18, Höhe 18) bei H × 0,30 und H × 0,42 mit Schrägschraffur, die 120 px/s seitlich läuft; Randabdunklung aus 2 Verläufen (transparent → `#200008`, Alpha 0,5, Breite 70) links und rechts. Der Boss zieht beim Einflug zwei Feuerschweife aus `FLAME` in Bossfarbe (30/s) und hat einen Ring (Radius 1,5 r, Linie 2, Alpha 0,4 pulsierend). Bei Ankunft einmal (Merker `e.arrived`): Ring bis 180 in 0,6 s, 40 Funken, `S.shake` 6.
2. Phasenwechsel in `bossPhase` und im gleichartigen Zweig von `bossAI.leviathan`: weißer Lichtblitz Radius 90 für 0,15 s, zweiter Ring weiß bis 160 in 0,4 s, Bildblitz 0,25, Treffer-Stopp 0,12 s, 60 Funken, 12 Trümmer (Panzerplatten platzen ab). Vor dem Leeren von `S.eb`: für jedes Gegnergeschoss 2 Funken in dessen Farbe (höchstens 80). Goliath und Hydra: beim ersten Unterschreiten ihrer Wut-Schwelle (Variable `rage`, Merker `e.raged`, reine Optik) Ring bis 200 in 0,6 s, 30 Funken; danach Neonkante 3,2 statt 2,6, Kernring doppelt so schnell, 2 Funkenstöße je Sekunde am Körper.
3. Tod: umgesetzt mit 2.7 (`js/gfx/deaths.js`); der folgende Entwurf ist damit überholt. `S.wrecks.push({ type, x, y, color, life: 1.3 })`; das Wrack wird in `render` mit dem Boss-Sprite gezeichnet (normal und weiß im 0,08-s-Wechsel), zittert ±3 px, sinkt mit 12 px/s, brennt mit 6 Brandherden. Über `S.seq`: bei 0, 0,13 … 1,17 s je eine Explosion (abwechselnd Stufe 2 und 3, Ort ±60/±40, abwechselnd weiß und Bossfarbe, `S.shake` 5). Bei 1,3 s Endknall: Wrack weg, Bildblitz 0,55 mit 0,35 s Abklingen, Stufe 4 in Bossfarbe und Stufe 3 in Weiß, Ring Bossfarbe bis 420 in 0,9 s (Breite 6), Ring weiß bis 300 in 0,6 s, zusätzlich 120 Funken (150–520 px/s), 24 brennende Trümmer, 20 Glutpunkte, Nachglühen 2,5 s, `S.shake` 18, Treffer-Stopp 0,25 s. Danach regnen 2 s lang Glutpunkte durch das Bild (15/s von oben). Unverändert sofort bleiben: `S.boss = null`, `S.eb.length = 0`, das Töten der übrigen Gegner, `S.over`, `S.overT`, Banner, Münzen.
4. `fxDemo`-Arten: `bossin`, `phase`, `boss` (legt ein Goliath-Wrack an und startet die Abfolge; ersetzt die Art aus Aufgabe 1).

Abnahme:
- `?test=test&sim=1&god=1&boom=boss:0.5` zeigt brennendes Wrack und laufende Explosionen; `boom=boss:1.4` Endblitz, Riesenring und Trümmer.
- `boom=bossin:1` zeigt Warnbalken und dunkle Ränder; `boom=phase:0.1` Weißblitz und abplatzende Platten.
- Ein Standbild je Boss ohne Fehler; ein Siegeslauf (`?test=0&sim=200&god=1&mods=gewehr,streu&seed=1`) endet mit `"over":"win"` und demselben Titel wie vorher.

---

### Aufgabe 3 – Hintergrund mit Tiefe und Level-Stimmung

**Ersetzt durch die Hintergrundwelten** (`HINTERGRUENDE.md`; Technik `js/gfx/welt.js`, Bilder `js/gfx/welt-maler.js` bis `welt-maler-3.js`, Daten `js/data/welten.js`). Stand: Technik und Welten 1 bis 8; Missionen ohne Welt zeigen die alte Kulisse aus `background.js`.
- Gezeichnet im WebGL-Kontext der Leuchtschicht (`gfx.leucht.kontext()`) in eine eigene Textur, 30 Bilder je Sekunde (Sparsam 20); `leucht.fertig` legt sie im letzten Zug unter alles (`leucht.kulisse`). Ebenen: Kachel, Einzelbild, Ring oder Strudel, drehende Kugel. Ohne WebGL rechnet derselbe Ablauf ein grobes Bild in JavaScript auf eine eigene Leinwand unter `#cv`.
- Zwischenbilder (rund 2 MB je Welt, höchstens zwei Welten im Speicher: die laufende und die nächste offene Mission) entstehen im Menü in Portionen von 6 ms. Wer vorher oder eine andere Mission losfliegt, sieht sofort grobe Fassungen (ein Viertel der Kantenlänge); die feinen folgen nur in ruhigen Augenblicken (kein Boss, wenige Gegner und Geschosse) und blenden darüber.
- Lesbarkeit: Jedes Gegnergeschoss trägt einen dunklen Saum (vorgerechnet in `enemy-shots.js`), Kontrast der Farbe dagegen mindestens 4,5 : 1. Gegen den Hintergrund mindestens 3 : 1 in der Spielfeldmitte (Ellipse von halber Breite und Höhe), 2 : 1 am Rand und oben. Dafür begrenzt `SP.WELT_DECKEL` die Leuchtdichte je Ebene, zur Mitte um `SP.WELT_RUHE` tiefer; Ebenen decken einander ab, also hält ihn auch die Summe. Ausgenommen sind Lichter und Linien unter 2 Einheiten (Sterne, Planetenrand).
- Farbregel: kein Gold (Beute); rötliche Welten bleiben stumpf und dunkler als das leuchtende Rot bis Magenta der Gefahr. Keine kleinen hellen Punkte in Mengen.
- Lebendig: ziehende Schleier in mehreren Tiefen, Blitze (mindestens 2,5 s Abstand), Suchscheinwerfer; große Explosionen und Superwaffen erhellen die Wolken (`gfx.welt.schein`, Aufruf in `fx.boom`); beim Boss kippt Licht und Aufbau. Echte Gangwände blenden Kulissenwände aus.
- Boss: Licht sinkt in 1 s, dann erscheint das Bossbild; hinter dem Boss liegt die dunkelste Stelle. Superwaffen beleuchten die Ebenen an Mündung und Einschlag.
- Prüfen: `tools/welten/bilder.ps1` (Bilder, Leuchtdichte, Kontrast), `js/tests/welten.js`.

Ursprünglicher Entwurf:

Ziel: Jede Mission hat eine eigene Kulisse; Sterne werden nicht mehr mit Geschossen verwechselt; Kulisse sieht nie wie ein Hindernis aus.

Fasst an: `G.start`, `render` (nur der Hintergrundblock „Nebel + Sterne"). Neu: `buildBg`.

1. Sterne: Ebenen 0 und 1 als Punkte 1×1 und 1,5×1,5, Alpha 0,25/0,4; Ebene 2 als Strich höchstens 4 px, Alpha höchstens 0,45. Tempo unverändert.
2. Nebel: in `G.start` einmal `buildBg(S.L)`. Zwei Canvas 256×512; je 14 Radialverläufe, Radius 40–140, Alpha 0,05–0,12, Farben: `tint`, `tint` um +40° im Farbton gedreht, und `#ffffff` mit Alpha 0,03; fester Zufall je Level. In `render` statt der 2 Verläufe: Schicht A mit 6 px/s, Schicht B mit 14 px/s und Alpha 0,6, jeweils zweimal untereinander auf (W × 2W) gestreckt, endlos scrollend. Bei Qualität 0 nur Schicht A.
3. Level-Kulisse über `S.L.id`, gezeichnet vor `drawTerrain`, nie additiv, ohne helle Kante, nicht bei Qualität 0. Je Mission ein eigenes Element aus diesem Vorrat, passend zu Name und Farbton der Mission:
   - Trümmerbrocken: 7 unregelmäßige Vielecke (Größe 8–20), dunkel (`rockSprite` mit Schwarz Alpha 0,5 darüber), kein Umriss, Drehung 0,1–0,4 rad/s, Sinkflug 26–40 px/s.
   - Wetterleuchten: alle 4–9 s für 0,18 s Nebel-Alpha × 2,2 und ein Zickzack aus 6 Strecken in aufgehelltem `tint`, Alpha 0,25.
   - Gitterlinien: waagerechte Linien alle 80 px mit 50 px/s, Alpha 0,10 in `tint`.
   - Ferne Schiffe: 3 dunkle Silhouetten (Rechteck mit Aufbauten, 40–90 px), 12 px/s, mit 2–4 winzigen Fenstern Alpha 0,2.
   - Testgelände: Raster 40 px, Alpha 0,06, stehend.
   Die Zuordnung steht als Tabelle `BG` in der Hintergrund-Datei; Missionen ohne Eintrag bekommen nur Nebel und Sterne.
4. Beim Wackeln bleibt der Hintergrund vollständig gefüllt (Nebel 20 px über den Rand hinaus).

Abnahme:
- Je ein Standbild der Missionen (`?test=0…5&sim=20&god=1&seed=1`) zeigt auf den ersten Blick verschiedene Kulissen.
- In keinem Bild ist ein Hintergrundelement heller als ein Gegnerumriss; keine Striche über 4 px; keine Kulisse mit heller Kante.
- Mit `&fx=0` nur Nebel und Sterne.

---

### Aufgabe 8 – Gelände veredeln

Ziel: Das vorhandene Gelände bekommt Tiefe und Zustände. Kollision, Positionen, Lebenspunkte und Feuerverhalten bleiben unangetastet.

Fasst an: `drawGang`, `drawSlab`, `drawRock`, `rockSprite`, `drawSolid`, `drawTerrain`, `hullPattern`. Neu: `S.decals`.

1. `drawGang`: zur Gangseite ein Schattenverlauf 12 px nach innen (Schwarz 0,45 → 0). Wo der Gang schmaler als 140 logische Einheiten ist, `stripe` 6 px breit entlang der Kante. Zusätzlich zu den Positionslichtern Fenster 4×8 px alle 60–90 px (fester Zufall je Wandstück), Wandfarbe, Alpha 0,35, jedes fünfte blinkt mit 1 Hz. Die Kante bleibt exakt auf der Kollisionslinie (`gangEdge`).
2. `drawSlab`: Rand 5 px `stripe`, 4 Bolzen (Kreis r 2, Weiß Alpha 0,15).
3. `rockSprite`/`drawRock`: bei unzerstörbaren Meteoriten die Kante im aufgehellten Level-Farbton. Zerstörbare Meteoriten unter 50 % Leben: 3 zusätzliche, hell glühende Risslinien (zweite Sprite-Variante), und alle 0,4 s ein Staubwölkchen.
4. `drawSolid`, Geschütz: Sockel mit Verlauf (`#1a2030` → `#05070f`); Mündungsleuchten wächst in den letzten 0,45 s vor dem Schuss (Radius 2 → 7, Alpha 0,3 → 0,9, in Geschossfarbe) statt des festen weißen Punkts; Treffer weiß wie heute.
5. Wrack: Stirbt ein Geschütz, legt `kill` einen Anzeige-Eintrag in `S.decals` ab (Sockel ohne Kante und ohne Auge, dunkel, mit kleinem Dauerbrand aus 6 `FLAME`/s für 3 s, danach Rauch 2/s). Der Eintrag scrollt mit der Plattform (deren Geschwindigkeit übernehmen) und verschwindet am unteren Rand.
6. Reihenfolge in `render` prüfen: Gelände nach Kulisse und vor Gegnern; Gegnergeschosse bleiben zuoberst.

Abnahme (Gelände-Zeiten aus `SP.LEVELS[…].terrain`):
- Ein Standbild in einem Gang zeigt Schattenkante, Warnstreifen an der Engstelle und Fenster.
- Ein Standbild einer Plattform nach Zerstörung eines Geschützes zeigt das brennende Wrack.
- Eigene Geschosse sind vor Wandflächen genauso hell wie vor dem freien Raum.
- `&bloom=0` und `&fx=0` fehlerfrei; Zeitraffer-Titel mit `&seed=1` unverändert.

---

### Aufgabe 10 – Zwischengegner: drei Zerstörungsstufen

Ziel: Man sieht einem Zwischengegner auf einen Blick an, wie kaputt er ist: Teile brechen ab, Risse glühen, es sprüht Funken, zuletzt zieht er eine Rauchfahne.

Erst ausführbar nach Aufgabe G4 aus `GEGNER.md` (sie legt `spawnElite`, `eliteStage`, die Stufen und eine einfache Zeichnung an). Fasst an: die Zeichenroutinen der Zwischengegner und die Stelle in `eliteStage`, an der die Stufe wechselt (dort genau eine Zeile: Aufruf von `breakOff`). Neu: `breakOff`.

1. Vor Beginn `GEGNER.md` Abschnitt 4 lesen: welches Teil je Typ in Stufe 2 und 3 fehlt, und wo die Bruchstelle liegt. Die Formen der Teilstücke als eigene Punktlisten anlegen (Körper = Mittelstück + Teil A + Teil B), sodass das fehlende Teil einfach nicht mehr gezeichnet wird.
2. `breakOff(e, teil)` nach 2.6, Spalte „Übergang": Explosion an der Bruchstelle, das Teil als großes Trümmerstück (eigener Eintrag in `S.wrecks` mit Form, Tempo, Drehung 3 rad/s, Leuchtspur, 1,6 s), Bildblitz 0,08, Treffer-Stopp 0,05 s, `S.shake` 6, Ring bis 120. In Stufe 3 zusätzlich die 2 Nachexplosionen.
3. Dauerzustand nach 2.6: Risslinien (je Typ feste Punktlisten, in Stufe 3 heller), Leuchtsprite und Funkenstöße an jeder Bruchstelle (Zeitgeber je Bruchstelle, Abstände aus `fxRand`), Rauchfahne in Stufe 3 (höchstens 8 `SMOKE` zugleich je Zwischengegner), Kernlicht, Kantenhelligkeit 100/80/60 %, Schieflage 0,15 rad in Stufe 3 (nur gezeichnet).
4. Tod: Todesart aus 2.7 (die fünf Typen stehen schon in `FX.deaths.MAP`); `kill` ruft dafür nur `FX.kill(e)` auf.
5. Brand nach 2.4 mit den Bruchstellen als Brandherden.

Abnahme (Parameter aus `GEGNER.md`):
- `?test=test&live=1&as=0&elite=sichel&sim=4&god=1`, `…elite=sichel:2…` und `…elite=sichel:3…` ergeben drei auf den ersten Blick verschiedene Bilder: vollständig; ein Teil fehlt, Bruchstelle glüht, Funken; nur Mittelstück, Glutrisse, Rauchfahne.
- Dasselbe für jeden weiteren Zwischengegner-Typ.
- Die Gegnergeschosse des Zwischengegners bleiben vor Funken und Rauch lesbar; Zeitraffer-Titel mit `&seed=1` unverändert gegenüber dem Stand nach G4.

---

### Aufgabe 5 – Schiffszustand, Triebwerk, Drops, Skills

Ziel: Schild, Hitze, Energie und Skills sind am Schiff ablesbar; das Triebwerk lebt; Drops sehen nicht mehr wie Gegner aus.

Fasst an: `hurt` und seine Aufrufer in `update` (Gegner-Kollision, Gegnergeschoss-Treffer, Gelände), `update` (nur Partikel-Erzeugung für Hitze), `applyPickup`, `useSkill`, `render` (Spielerblock, Drop-Block), `SP.drawShip`, `G.fxDemo`.

1. Triebwerk: `SP.drawShip(c, id, x, y, s, t, bank, thr)` mit `thr` Standard 1 (der Hangar-Aufruf bleibt gültig; `thr` auch im `bank`-Zweig durchreichen). Im Spiel `thr = 0.7 + 0.6 × clamp(−p.vy / S.st.speed, −0.5, 1)`. Außenflamme in Schiffsfarbe, Alpha 0,45, Länge (16 + 10f) × thr, Breite 4; Innenflamme weiß, Alpha 0,8, Länge 60 %, Breite 2. Dazu 30 Leuchtperlen/s (`GLOW`, r 2,5→1, 0,25 s, vy +120, Schiffsfarbe) und bei vollem Schub 10 Funken/s.
2. Schild: `hurt(d, x, y)` – Aufrufer übergeben den Ort. Fängt der Schild etwas ab: Bogen 70° um den Treffwinkel, Radius 24→30, Linie 3, `#bfeaff`, 0,25 s, dazu 8 Funken in `#6fd8ff` entlang des Bogens. Fällt der Schild auf 0: Ring `#6fd8ff` bis 70 in 0,35 s, 16 Splitter (`SHARD` in `#6fd8ff`, ohne Leuchtspur), Lichtblitz Radius 30. Wird er wieder voll: Ring von 40 nach innen auf 24 in 0,3 s. Hüllentreffer: 10 Funken in Schiffsfarbe und 3 Trümmer; unter 30 % Hülle 4 Funken/s und 2 `SMOKE`/s am Schiff (klein, Alpha 0,2 – Regel 5 in Abschnitt 4).
3. Hitze: ab `p.heat > 30` Bogen unter dem Schiff (Mittelpunkt p, Radius 30, von 40° bis 140°), Hintergrundbogen Alpha 0,15, gefüllter Anteil `p.heat/100`, Farbe bis 60 `#ffb03d`, darüber `#ff5566`, Linie 2,5. Ab 75: 6 Funken/s seitlich aus den Flanken (`#ff8a3d`, 60–120 px/s, 0,3 s). Bei `p.overheat`: Schiffsumriss zusätzlich `#ff5566` mit Alpha 0,5 × |sin(t × 6)|, 14 helle Dampfpartikel/s (`GLOW` in `#ffd9d0`, vy +40…+90, 0,5 s), Bogen blinkt.
4. Energiemangel (`p.pf < 1`): `thr` × `p.pf`, Flammenfarbe `#b98cff`, Schildkreis mit `setLineDash([4,4])`.
5. Drops (`render`, Drop-Block): vor dem Symbol eine Lichtsäule (Rechteck 6×60 nach oben, Verlauf Farbe → transparent, Alpha 0,35) und ein gestrichelter Ring (Radius 17, `setLineDash([3,5])`, Drehung 2 rad/s, Alpha 0,6). Angezogen: je 0,04 s eine Leuchtperle in Drop-Farbe. In `applyPickup`: 16 Funken, die auf das Schiff zulaufen (Start auf Kreis r 40, 160 px/s nach innen, 0,25 s), zweiter Ring weiß bis 30 in 0,25 s, Lichtblitz Radius 20 in Drop-Farbe.
6. Skills (`useSkill` und `render`): `nova` zusätzlich Lichtblitz r 60 für 0,12 s, zweiter Ring weiß bis 100 in 0,3 s, 16 radiale Linien der Länge 40 für 0,15 s, 40 Funken. `schild`: Sechseck-Ring statt Kreis (wächst bis 210), während der Wirkzeit Sechseckumriss r 32 mit umlaufendem hellem Segment. `phase`: 3 Nachbilder aus den Positionen vor 0,05/0,10/0,15 s, Alpha 0,25/0,15/0,08. `overcharge`: 2 gegenläufig kreisende Funken (Radius 26, 8 rad/s), Umriss-Puls in `#ffe14d`, 8 Funken/s vom Schiff weg.
7. `fxDemo`-Arten `pickup`, `shieldhit`, `shieldbreak`.

Abnahme:
- `?test=test&mods=gewehr,streu,rakete,photon,welle&sim=3.5&god=1&seed=1` zeigt Hitzebogen und zweilagige Triebwerksflamme mit Leuchtspur; mit `sim=6` den Überhitzungszustand.
- `&boom=pickup:0.1`, `&boom=shieldhit:0.1`, `&boom=shieldbreak:0.1` zeigen die Effekte; ein Standbild mit Drop zeigt Lichtsäule und Strichring.
- `?test=test&ship=phantom&sim=6&god=1&seed=1` zeigt Nachbilder; `ship=aegis` das Sechseck. `?view=hangar` ohne Fehler.

---

### Aufgabe 6 – Bahnspuren, Gegnerdetails, Qualitätsautomatik

Ziel: Raketen, Drohnen und Wellengeschosse sind an ihrer Bahn zu erkennen; schwache Geräte regeln selbst herunter.

Fasst an: `shoot`, `steerShot`, `update` (Geschoss-Schleife), `drawShot` (nur die beiden Wellen-Zweige), `render` (vor dem Zeichnen der Geschosse; Gegnerblock), `frame`, `resize`, `bloom`.

1. Spuren: Geschosse mit `rocket`, `homing` oder `wave` erhalten in `shoot` `tr: []`. In der Geschoss-Schleife alle 0,03 s die Position anhängen, höchstens 8 Punkte (Welle 10). Zeichnen in `render` vor `drawShot`: Linienzug in zwei Hälften – ältere Hälfte Alpha 0,15, jüngere 0,45. Rakete: Breite 0,9 × Geschossradius, Farbe `b.c3`. Drohne: Breite 1, Farbe `b.color`. Welle: Breite 1,6, Farbe `b.c2`. Bei Kombinationen gewinnt Rakete vor Welle vor Drohne. Höchstens 40 Spuren (Qualität 1: 24; 0: keine).
2. In `drawShot` die 3 Wellenpunkte (`g.welle`, beide Zweige) nur noch zeichnen, wenn das Geschoss keine Spur hat.
3. Gegner (`render`, Gegnerblock, über dem Sprite): kleine Heckflamme in Gegnerfarbe (Alpha 0,5, Länge 6–9 flackernd) gegen die Flugrichtung; unter 35 % Leben Funkenstöße (alle 0,4 s 3 Funken) und Kanten-Alpha 0,7–1 flackernd. Heckflamme nur bei Qualität 2, Funken nicht bei 0, nicht für Bosse.
4. Automatik in `frame`: `ema = ema × 0,95 + echteBildzeit × 0,05`; liegt `ema > 0,024` für 2 s und `S.t > 3`, dann `FX.q = Math.max(0, FX.q − 1)` und Zähler zurück; nicht während Pause; ohne `?fx=` startet jede Mission auf 2. Bei Qualität 0 in `resize` den Pixel-Faktor auf 1,5 begrenzen und in `bloom` die dritte Rücklage weglassen.
5. `matchMedia('(prefers-reduced-motion: reduce)')`: Wackeln × 0,3, kein Bildblitz, kein Treffer-Stopp.

Abnahme:
- `?test=test&mods=welle_rakete_drohne,welle,drohne&sim=2&god=1&seed=1` zeigt bei jedem Geschoss ein Band, beim Wellengeschoss als Kurve.
- Dasselbe mit `&fx=0` ohne Bänder; `&bloom=0` bleibt lesbar.

---

## 6. Offene Punkte

Nicht beurteilbar gewesen:
- **Bewegung und Zeitgefühl**: Alle Dauern, Stückzahlen, die Wackelstärke und der Treffer-Stopp sind aus dem Code abgeleitet, nicht gesehen. Die Zahlen sind Startwerte; ein Mensch sollte nach Aufgabe 1 und 2 spielen und sagen, ob es reicht oder zu viel ist.
- **Leistung**: Die Partikelgrenzen (1600 / 800 / 300) sind geschätzt, nicht gemessen – weder am Rechner noch am Handy. Die Automatik und `G.fxStats` (Spitze, verworfene Partikel) sind die Absicherung.
- **Aussehen ohne Bloom**: Dafür gibt es bis Aufgabe 1 keinen Adressparameter.
- **Neue Gegner, neue Bosse, Münzen, Gelände im Spiel**: nur im Code gelesen, nicht im Bild gesehen. Die Effekte der neuen Gegnertypen in 2.6 nennen Auslöser dem Namen nach; die genauen Stellen in `enemyAI` muss der Umsetzer nachsehen.
- **Zwischengegner**: gibt es noch nicht; Aufgabe 10 stützt sich auf `GEGNER.md`.
- **Bloom-Schwelle**: Ob `multiply` den heutigen Look trifft, lässt sich nur am Bild abstimmen. Feuer und Funken sind hell genug, dunkler Rauch fällt aus dem Bloom heraus (gewollt).

Zu entscheiden:
- **Zeitraffer-Titel in Aufgabe 1.** Heute ziehen Partikel ihre Zufallszahlen aus demselben Generator wie die Simulation. Aufgabe 1 stellt alle Effekte auf einen eigenen Zufall um. Dadurch ändert sich der Zeitraffer-Titel mit `?seed=` **einmal**, danach beeinflusst kein Effekt mehr die Simulation. `ARCHITEKTUR.md` 5 verbietet VFX-Aufgaben eine Titeländerung; diese eine Ausnahme braucht die Zustimmung von Architekt und QM, und die Sollwerte der Standardprüfung müssen nach Aufgabe 1 erneuert werden.
- **Treffer-Stopp**: Er hält die ganze Simulation gleichmäßig an und ändert keine Werte, ist aber spürbar. Wenn nicht gewünscht, entfallen alle `S.stop`-Zeilen; sonst hängt nichts davon ab.
- **Brandstapel**: Heute gibt es nur eine Brandstärke je Gegner (`e.burn`, der höchste Wert gewinnt). „Stärker mit mehr Stapeln" ist über `burnI` vorbereitet; ob Stapel als Spielregel kommen, entscheidet nicht dieses Dokument.
- **Dämpfung bei Geschossdichte** (Partikelschicht auf 70 % oder 50 %): schützt die Lesbarkeit, nimmt aber in den dichtesten Momenten etwas Spektakel. Alternative: nur den Hof der Gegnergeschosse vergrößern.
- **Einstellung „Effekte"** im Menü (Auto/Hoch/Mittel/Niedrig) gehört zum UI/UX-Agenten; bis dahin gibt es nur Automatik und `?fx=`.

Nebenbefunde für andere Rollen:
- Brand- und Strahlschaden lösen heute je Bild das weiße Aufblitzen aus (`damage` setzt `e.flash`); das behebt Aufgabe 2, Punkt 1.
- Die Skill-Schaltfläche schneidet „SCHUTZIMPULS" ab (Schiff Aegis).
- Gegner am oberen Rand überdecken die Credits-Anzeige.
- `ARCHITEKTUR.md` 4.1 und `TODO.md` nennen die alte Reihenfolge und kennen die Aufgaben 9 und 10 noch nicht; Mündungsfeuer bleibt in Aufgabe 2, das Triebwerk ist von Aufgabe 2 nach Aufgabe 5 gewandert, die Abgasperlen der Rakete von Aufgabe 6 nach Aufgabe 2.
