# VFX-Konzept

Stand: 23.12.2026. Verfasst vom VFX-Agenten nach Lektüre von `js/game.js`, `js/main.js` und den Gegner-/Level-Tabellen in `js/data.js` sowie zehn Standbildern aus Testgelände und Missionen. Bewegung wurde nicht gesehen, nur aus dem Code erschlossen.

Rahmen: nur Canvas 2D, keine Bilddateien, keine externen Bibliotheken, kein Nachbau fremder Spiele. Keine Aufgabe ändert Spielregeln oder Werte in `js/data.js`.

Inhalt:
1. Bestandsaufnahme
2. Effektkatalog
3. Flächen und Texturen
4. Leistungsregeln
5. Aufgabenliste für Umsetzer
6. Offene Punkte

---

## 1. Bestandsaufnahme

| Bereich | Heute (Funktion) | Wo es flach wirkt |
|---|---|---|
| Hintergrund | `render`: Fläche `#03040b`, 2 Radialverläufe in `S.L.tint` (Alpha 0,13), 110 Sterne als senkrechte Striche in 3 Tempi | Kaum Tiefe; die Level unterscheiden sich nur im Farbstich. Die hellen Striche der schnellsten Ebene (bis 8 px) sehen aus wie Geschosse und konkurrieren mit der weißen Gewehrnadel. |
| Schiff | `SP.drawShip`: Umriss, weißes Cockpit-Dreieck, ein flackerndes Flammendreieck, Schräglage | Triebwerk reagiert nicht auf Schub; kein Mündungsfeuer; Hitze und Energie sind am Schiff unsichtbar. |
| Schild | `render`: dünner Kreis r 24, Alpha nach Schildstand; Skill-Schild weißer Kreis r 30; Reflexion als Sechseck | Kein Aufprall, kein Brechen, kein Wiederaufladen sichtbar. |
| Gegner | `poly` + `neon` (Füllung 0,18, Linie 2 px), Treffer = 0,07 s komplett weiß; Boss mit pulsierendem Kernring | Reine Umrisse, keine Triebwerke, kein Schadenszustand; der Boss ist eine einfarbige Fläche. |
| Geschosse | `drawShot`/`drawBeam`, je Waffe eigene Form – gut unterscheidbar | Kein Mündungsblitz. Die Rakete hat nur Zufallsfunken, Drohne und Welle nur 2–3 Punkte, keine Bahnspur. |
| Gegnergeschosse | `render`: Kreis + weißer Kern, additiv, mitten in der Effektschicht | Durch Bloom fast weiß (Fächer `#c9a6ff`) und Pistolenkugel/Photon ähnlich. Mehr Effekte würden sie verdecken. |
| Treffer | `hitEnemy`: 3 Strichpartikel in Zufallsrichtung; Flächenschaden = ein Ring | Keine Richtung, kein Aufblitzen, Krit nur an der gelben Zahl erkennbar. |
| Explosionen | `explosion`: n Strichpartikel + 1 Ring (2,5 px); alle Gegner gleich (12 Partikel) | Kein Lichtblitz, keine Trümmer, keine Stufen. |
| Boss-Tod | `kill`: 6 Explosionen im selben Bild, Wackeln 16 | Nach höchstens 0,7 s ist alles weg, danach rund 2 s leerer Bildschirm mit „MISSION ERFÜLLT". Der Boss verschwindet sofort. |
| Wackeln | `S.shake`, Zufallsversatz je Bild in `render`, Abbau 40/s in `update` | Abschuss (Wert 2) dauert 0,05 s, praktisch unsichtbar. Kein Treffer-Stopp. |
| Drops | `render`: Sechseck/Raute mit Buchstabe | Das Krit-Sechseck (`#ff6ad5`) ist vom Gegner „Schütze" (magenta Sechseck mit Ring) kaum zu unterscheiden. Einsammeln = Ring + Text. |
| Skills | `useSkill`: je ein Ring | Phase und Überladung haben keine Daueranzeige außer Transparenz. |
| Bloom | `bloom`: 4 Verkleinerungen, 3 additive Rücklagen (0,5/0,5/0,45) über das ganze Bild | Trägt den Look. Kostet 3 Vollbild-Zeichnungen je Bild, überstrahlt auch Text. |

---

## 2. Effektkatalog

Geordnet nach Wirkung pro Aufwand, beste zuerst. Alle Effekte additiv (`lighter`) mit Linien, Kreisen und Polygonen. „Ohne Bloom" heißt: Linien bekommen einen zweiten, dreimal breiten Strich mit Alpha 0,25 darunter; gefüllte Blitze wirken ohnehin.

| # | Effekt | Was man sieht | Auslöser | Umsetzung | Kosten und Grenze | Ohne Bloom |
|---|---|---|---|---|---|---|
| A | Explosionsstufen | Klein: Blitzscheibe, Ring, 10 Funken, 3 Trümmer. Mittel: 2 Ringe, 16 Funken, 5 Trümmer. Groß: 3 Ringe (einer verzögert), 28 Funken, 9 Trümmer, 6 Glutpunkte, Bildblitz | `kill` nach Gegnerradius | neue Funktion `boom(x,y,farbe,stufe,r)`; Blitz = gefüllter Kreis 0,10–0,16 s; Trümmer = kleine rotierende Dreiecksumrisse | je Explosion 14–45 Partikel; Partikelgrenze nach Qualität | Blitzscheibe + Doppelring tragen |
| B | Wackeln neu | weiche Schwingung statt Zittern, länger | wie heute | Sinus-Versatz statt `rand`, Abbau 22/s, Deckel 14 | keine | gleich |
| C | Treffer-Stopp | Bild steht 40–60 ms bei großem Abschuss und Eigentreffer; Zeitlupe beim Boss-Ende | `boom` Stufe 3, `hurt`, Boss | nur in `frame`: `dt` × 0,05, solange `S.stop > 0`; Mindestabstand 0,3 s | keine | gleich |
| D | Lesbarkeit Gegnergeschosse | dunkler Hof, farbiger Ring, weißer Kern, immer zuoberst | immer | in `render` nach Partikeln und Ringen zeichnen; zuerst `source-over`-Kreis `#03040b` Alpha 0,55 mit r+3 | 1 zusätzlicher Kreis je Geschoss | Hof wirkt ohne Bloom sogar besser |
| E | Gerichtete Trefferfunken + Krit-Stern | Funken spritzen zurück zum Schützen, kurzer Lichtpunkt; Krit = gelber Vierstrahl | `hitEnemy` | 4 Funken im Kegel ±0,9 rad um die Gegenrichtung; Scheibe r×2,2 für 0,07 s | 5 Partikel je Treffer, bei Qualität 0 nur 2 | gut |
| F | Mündungsfeuer | Lichtkeil in Waffenfarbe am Bug, 0,06 s | `shoot` | Zeitgeber `w.mz` je Waffe; Scheibe + Keil in Schussrichtung | max. 6 Formen je Bild | gut |
| G | Triebwerk | zweilagige Flamme, Länge nach Schub, kurze Leuchtspur | immer | `SP.drawShip` mit optionalem Schubwert; 1 Glühpartikel je 0,03 s | max. 10 Partikel, bei Qualität 0 keine | gut |
| H | Hintergrund mit Tiefe | 2 vorgerenderte Nebelschichten, ferne Sterne als Punkte, je Level eigenes Element: Trümmerfeld = dunkle Brocken, Ionen-Nebel = Wetterleuchten, Zitadelle = Gitterlinien | Missionsstart | Nebel einmal in ein 256×512-Canvas malen, 2× versetzt mit `drawImage` scrollen | 4 `drawImage` + max. 10 Polygone; Qualität 0: eine Schicht, keine Elemente | Nebel bleibt, etwas dunkler |
| I | Boss-Auftritt | Rand rot gedimmt, Warnstreifen, Boss gleitet mit Lichtkranz herein | `spawnBoss` | Vignette als 2 Verläufe, 2 schraffierte Balken 2,6 s | wenige Flächen | gut |
| J | Boss-Phasenwechsel | Weißblitz, Doppelring, Gegnergeschosse zerplatzen zu Funken, Stopp 0,12 s | Leviathan-Phase; Wut-Schwelle bei Goliath/Hydra (nur Optik) | `boom`-Bausteine + Bildblitz Alpha 0,25 | max. 60 Funken | gut |
| K | Boss-Tod als Abfolge | Wrack bleibt 1,3 s flackernd stehen, 8 mittlere Explosionen im Takt 0,15 s, dann Endblitz mit Riesenring und Zeitlupe | `kill` (Boss) | Liste `S.seq` (Zeit, Funktion), Wrack-Geist `S.wrecks` | Spitze etwa 150 Partikel | gut |
| L | Schild | Aufprallbogen an der Trefferseite, Zerbrechen in 12 Splitter, Einrasten beim Volladen | `hurt`, Schild = 0, Schild voll | Bogen 70° um den Treffwinkel 0,25 s; `hurt(d, x, y)` bekommt den Ort | wenige Formen | gut |
| M | Hitze am Schiff | ab 30 % Bogen unter dem Schiff (gelb→rot), ab 75 % Funken aus den Flanken, überhitzt: roter Puls und Dampf | `p.heat`, `p.overheat` | Kreisbogen r 30, 100°; 6–14 Partikel/s | max. 12 Partikel | gut |
| N | Energiemangel | Triebwerk kürzer und violett flackernd, Schildkreis gestrichelt | `p.pf < 1` | Flammenlänge × `p.pf`, `setLineDash` | keine | gut |
| O | Drops | Lichtsäule nach oben, gestrichelter Drehring, beim Anziehen Spur, beim Einsammeln 10 Funken zum Schiff + Doppelring | `S.pickups`, `applyPickup` | Säule = Verlaufsrechteck 6×60; unterscheidet Drops klar vom „Schützen" | 2 Formen je Drop | Säule bleibt |
| P | Skills | Nova: Blitz + 2 Ringe + Strahlenkranz. Schildimpuls: Sechseckwelle. Phase: 3 Nachbilder des Schiffs. Überladung: umlaufende Funken | `useSkill`, `p.skill` | Nachbild = letzte 3 Positionen mit Alpha 0,25/0,15/0,08 | max. 20 Partikel | gut |
| Q | Bahnspuren | Rakete: Leuchtband + verblassende Abgasperlen. Drohne: dünnes Band. Welle: Band zeichnet die Sinuskurve | Geschosse mit `rocket`/`homing`/`wave` | je Geschoss 8 Stützpunkte alle 0,03 s, 2 Linienzüge | max. 40 Spuren (Qualität 1: 24, Qualität 0: keine) | gut |
| R | Gegnertriebwerke und Schadenszustand | kleine Flamme am Heck; unter 35 % Leben Funken und Flackern | laufend | 1 Dreieck je Gegner; 3 Partikel/s | Qualität 0: aus | gut |
| S | Flächen und Texturen | Schiffe, Gegner, Bosse, Meteoriten, Wände, Plattformen als gefüllte Körper mit Platten/Fels und Neonkante | immer | siehe Abschnitt 3 | 1 `drawImage` je Objekt | gewinnt ohne Bloom |

Nicht empfohlen: Rauch mit weichen Verläufen je Partikel (teuer, passt nicht zum Neon-Look), Farbsäume oder Verzerrung (in Canvas 2D nur mit Vollbildkopien).

Blitzschutz: Bildblitz höchstens Alpha 0,12 (nur Boss-Phasenwechsel 0,25 und Boss-Ende 0,55), mindestens 0,35 s Abstand. Bei `prefers-reduced-motion`: Wackeln × 0,3, kein Bildblitz, kein Treffer-Stopp.

---

## 3. Flächen und Texturen

Anforderung des Auftraggebers: Die Grafik soll nicht nur aus Strichen bestehen, sondern auch aus Flächen mit einfachen Texturen – Meteoriten, größere Raumschiffe mit Gängen, durch die man fliegt, Waffenplattformen mit stationären Geschützen.

Abgrenzung: Das Spielelement Gelände (Meteoriten, Gänge, Geschütze, Kollision) baut der Leveldesign-Agent; er zeichnet es zunächst einfach und hält die Zeichenroutinen als eigenen Block. Dieses Konzept veredelt nur das Aussehen.

### Grundsatz: vier Lagen je Objekt
Von unten nach oben:
1. **Dunkle Füllung** mit Textur (Platten, Fels), deckend (`source-over`).
2. **Einfärbung**: die Objektfarbe mit Alpha 0,20–0,28 darüber, damit die Farbkodierung der Gegner bleibt.
3. **Formschattierung**: ein Verlauf von hell (oben links, Weiß Alpha 0,10) nach dunkel (unten rechts, Schwarz Alpha 0,35), dazu 1–2 nach innen versetzte Konturen als Panzerplatten.
4. **Neonkante** wie heute (2 px, volle Farbe) plus wenige leuchtende Details (Kern, Cockpit, Geschützmündungen), additiv.

### Zusammenspiel mit additiven Geschossen und Bloom
- **Füllungen bleiben dunkel**: höchstens etwa 15 % Helligkeit (Richtwert `#0b1020` bis `#1a2030`), Texturkontrast höchstens ±8 %. Dann leuchten additive Geschosse über einer Fläche genauso wie über dem Hintergrund, und der Bloom hebt die Flächen nicht zu grauem Dunst an.
- **Bloom-Schwelle**: Heute wird das ganze Bild weichgezeichnet zurückgelegt, also auch jede Fläche. Die erste Verkleinerung wird einmal mit `multiply` auf sich selbst gezeichnet. Das quadriert die Helligkeit; dunkle Flächen fallen fast heraus, Neonkanten bleiben. Zum Ausgleich die Rücklagen von 0,5/0,5/0,45 auf etwa 0,65/0,6/0,5 anheben. Kosten: eine Zeichnung in halber Auflösung. Die Werte sind Startwerte und müssen per Screenshot gegen den heutigen Look abgeglichen werden.
- **Kollision lesbar**: Die helle Kante liegt exakt auf der Kollisionsgrenze. Regel für das ganze Spiel: Was Schaden macht oder blockiert, hat eine helle Kante; Kulisse hat keine.
- **Reihenfolge in `render`**: Hintergrund → Kulisse → Gelände (Wände, Plattformen, Meteoriten) → Gegner → Spieler → Drops → eigene Geschosse und Effekte (additiv) → Gegnergeschosse mit dunklem Hof zuoberst.
- **Ohne Bloom** gewinnt das Bild durch die Flächen, weil sie nicht vom Leuchten abhängen.

### Texturvorrat
Einmal vorab gezeichnet. Vier Kacheln, 128×128 Pixel für 64×64 logische Einheiten (scharf bei doppelter Pixeldichte), in dunklen Graustufen, nahtlos wiederholbar, als `createPattern(…, 'repeat')` mit Verkleinerung 0,5 über `pattern.setTransform`.

| Kachel | Inhalt | Verwendung |
|---|---|---|
| `hull` | Grund `#0b1020`; Plattenfugen alle 32 px waagerecht und versetzt alle 16/48 px senkrecht (1 px `#05070f`, daneben 1 px Weiß Alpha 0,05); Nieten als 1,5-px-Punkte Alpha 0,12 an den Fugenkreuzungen | Großschiff-Wände, Plattformen, Bosse |
| `plate` | wie `hull`, feinere Teilung (16 px), keine Nieten, 3 Lüftungsschlitze | Gegner, Spielerschiffe |
| `rock` | Grund `#17141c`; 40 Flecken (Kreise r 2–9, abwechselnd Schwarz und Weiß Alpha 0,08); 6 Krater (dunkler Kreis + helle Sichel am unteren Rand) | Meteoriten, Trümmer |
| `stripe` | transparente Kachel mit Schrägstreifen 8 px, `#ffb03d` Alpha 0,22 | Warnkanten an Engstellen, Plattformränder |

### Sprites
Jeder Gegnertyp, jeder Boss, jedes Spielerschiff und jede Meteoritenvariante wird einmal mit allen vier Lagen in ein eigenes Offscreen-Canvas gezeichnet (Größe = Durchmesser + 8 Rand, mal Pixelmaßstab), zusätzlich je eine weiße Treffer-Variante. Im Spiel ist ein Objekt dann ein einziges `drawImage` (mit Drehung) – billiger als heute Pfad + Füllung + Strich. Neu gebaut wird nur in `resize`, weil sich der Maßstab ändert. Leuchtdetails, die sich bewegen (Kernring des Bosses, Triebwerk), bleiben live gezeichnet.

### Aussehen je Objekt
- **Spielerschiffe**: `plate`, Einfärbung in Schiffsfarbe 0,28, Verlauf Bug hell → Heck dunkel, zwei Flügelstreifen in Schiffsfarbe (Alpha 0,5), Cockpit als gefüllte Kanzel (`#bfeaff` Alpha 0,85 mit weißem Glanzpunkt), Neonkante wie heute.
- **Kleine Gegner**: `plate`, Einfärbung 0,22, eine Innenkontur (Form × 0,6, Linie 1 px, Alpha 0,35), Kernpunkt in Gegnerfarbe additiv (r 2,5). Schütze und Panzer behalten ihren Ring als „Auge".
- **Bosse**: `hull`, Einfärbung 0,20, Innenkonturen bei × 0,75 und × 0,5, Warnstreifen an zwei Außenplatten, leuchtende Geschützöffnungen an den Stellen, aus denen sie feuern (Goliath ±44/+12 und 0/+30; Hydra ±34/+10 und 0/+26; Leviathan Mitte und 0/+30; maßgeblich sind die Koordinaten in `bossAI`).
- **Meteoriten**: unregelmäßiges Vieleck (9–12 Ecken, Radius ±25 %), `rock`, warme Einfärbung `#5a4a3a` Alpha 0,25, Licht von oben links, Kante 1,5 px in aufgehelltem Level-Farbton (Alpha 0,7 – heller als Kulisse, weniger gesättigt als Gegner). 4 Varianten × 3 Größen vorab, im Flug langsam gedreht.
- **Großschiff-Wände und Gänge**: Fläche mit `hull`; zur Gangseite 12 px Schattenverlauf nach innen und eine 2-px-Neonkante im Level-Farbton auf der Kollisionsgrenze; an Verengungen 6 px `stripe` entlang der Kante; alle 60–90 px ein Fenster (4×8 px, Level-Farbton, Alpha 0,35, jedes fünfte blinkt). Die Textur ist an die Geländekoordinaten gebunden (Pattern-Versatz = Geländeversatz), sonst „schwimmt" sie.
- **Waffenplattformen und stationäre Geschütze**: Plattform = `hull` mit `stripe`-Rand und 4 Bolzen. Geschütz = runde Basis (Verlaufsscheibe), gefülltes Rohr, das zum Ziel dreht, Auge in Gegnerfarbe additiv. Vor dem Schuss wächst 0,4 s lang ein Mündungsleuchten (nur Anzeige des vorhandenen Feuerzeitgebers, keine Regeländerung). Zerstört: Basis bleibt als dunkles, kantenloses Wrack stehen, damit die Plattform nicht leer wirkt.

### Kosten
Füllung mit Muster ist eine normale Flächenfüllung; die Wände sind wenige große Vielecke je Bild. Sprites sparen gegenüber heute Zeichenbefehle. Speicher: unter 30 kleine Canvas, zusammen deutlich unter einem Vollbild. Gilt auf allen Qualitätsstufen; bei Qualität 0 entfallen nur Fenster-Blinken und Mündungsleuchten.

---

## 4. Leistungsregeln

- **Qualitätsstufe** `FX.q` = 2 (hoch), 1 (mittel), 0 (niedrig), als Konstante oben in `js/game.js`. Steuerung: Adressparameter `?fx=0|1|2`; Automatik in `frame`: gleitender Mittelwert der echten Bildzeit, über 24 ms für 2 s (frühestens 3 s nach Start) senkt um eine Stufe, nie wieder hoch in derselben Mission. Später eine Auswahl „Effekte: Auto/Hoch/Mittel/Niedrig" neben dem Bloom-Knopf (Einstellungsansicht in `js/ui.js`, Feld `bloom` in `js/save.js`) – Sache des UI/UX-Agenten.
- **Obergrenzen**: Partikel 500 / 300 / 140 (heute fest 500 in `update`). Ist die Grenze erreicht, werden neue Schmuckpartikel verworfen statt alter gelöscht. Trümmer höchstens 60, Ringe 40, Spuren 40 / 24 / 0, Texte 45 wie heute.
- **Qualität 1**: halbe Funkenzahl je Explosion, keine Glutpunkte, kein Hecktriebwerk der Gegner.
- **Qualität 0**: zusätzlich keine Trümmer, keine Spuren, eine Nebelschicht, keine Level-Elemente, Bloom nur 2 statt 3 Rücklagen, Gerätepixel-Faktor höchstens 1,5 (heute 2 in `resize`).
- **Bloom aus**: nichts entfällt; Ringe und Strahlen bekommen den breiten Unterstrich. Weiße Flächen kleiner halten als mit Bloom gedacht, weil Bloom sie rund 1,5-fach aufbläst.
- **Größter Posten** ist heute schon der Bloom (3 additive Vollbildzeichnungen), nicht die Partikel. Nichts Neues darf Vollbildkopien brauchen.
- **Pro Bild keine neuen Verläufe**, außer den 2–3 für Vignette und Lichtsäulen; Nebel, Texturen und Sprites werden vorgerendert.
- **Lesbarkeit**: Gegnergeschosse zuletzt und mit dunklem Hof (Effekt D). Explosionsfunken leben höchstens 0,8 s. Kein Effekt nutzt die Farben `#ff3d6e`, `#ff7ad9`, `#c9a6ff`, `#ffb03d`, `#7dffd0` als runde, gefüllte Form in 4–6 px Größe.

---

## 5. Aufgabenliste für Umsetzer

### Für alle Aufgaben
- Nur Darstellung. Keine Werte in `js/data.js`, keine Schadens-, Zeit- oder Trefferlogik ändern.
- Stellen werden über Funktionsnamen in `js/game.js` benannt; Zeilen verschieben sich.
- Nach jeder Aufgabe: Prüfskript mit `?test=test&mods=gewehr,streu,rakete&sim=1.6&god=1` ohne Fehlerleiste und ohne Konsolenfehler, und `?selftest=1` mit unverändertem Ergebnis.
- Screenshots: Der Zeitraffer läuft mit Zufall, und Bild und Seitentitel des Prüfskripts stammen aus zwei getrennten Seitenaufrufen. Kurzlebige Effekte werden deshalb über die Prüfhilfe `&boom=<art>:<alter>` aus Aufgabe 1 abgenommen.

### Reihenfolge und Abgrenzung

Empfohlene Reihenfolge: **1 → 7 → 2 → 3 → 8 → 4 → 5 → 6**. Aufgabe 8 erst, wenn die Arbeit des Leveldesign-Agenten zusammengeführt ist. Wenn gekürzt werden muss: 6 zuletzt, und aus 5 nur Schild und Hitze.

| Aufgabe | Fasst an (bestehend) | Legt neu an | Setzt voraus |
|---|---|---|---|
| 1 Grundlage, Explosionen | `update`, `render`, `frame`, `kill`, `hurt`, `G.start`; `js/main.js` (Dev-Parameter) | `FX`, `G.fxQuality`, `updateFx`, `part`, `boom`, `G.fxDemo` | – |
| 7 Flächen für Schiffe und Gegner | `SP.drawShip`, `G.init`, `resize`, `render` (Gegner- und Spielerblock), `bloom`, `G.fxDemo` | `TEX`, `buildTextures`, `drawBody`, `buildSprites` | 1 |
| 2 Treffer, Mündungsfeuer, Triebwerk | `hitEnemy`, `shoot`, `updateFx`, `render` (Spielerblock, Effektschicht), `SP.drawShip`, `G.fxDemo` | – | 1 (nach 7, wegen `SP.drawShip`) |
| 3 Hintergrund | `G.start`, `render` (Hintergrundblock) | `buildBg` | 1 (nach 7, wegen `TEX.rock`) |
| 8 Gelände veredeln | Gelände-Zeichenblock des Leveldesign-Agenten, `buildSprites`, `render` (Reihenfolge) | ggf. `S.decals` | 1, 7, Zusammenführung Leveldesign |
| 4 Boss | `spawnBoss`, `kill` (Boss-Zweig), `bossAI.goliath`/`hydra`/`leviathan` (nur Optik), `updateFx`, `render`, `G.start`, `G.fxDemo` | `S.seq`, `S.wrecks`, `S.bossIn` | 1 (nach 7, wegen Boss-Sprite) |
| 5 Schiffszustand, Drops, Skills | `hurt` und seine Aufrufer in `update`, `applyPickup`, `useSkill`, `render` (Spieler- und Drop-Block), `SP.drawShip`, `G.fxDemo` | – | 1, 2 |
| 6 Spuren, Gegnerdetails, Automatik | `shoot`, `steerShot`, `update` (Geschoss-Schleife), `drawShot` (nur Wellen-Fall), `render` (Geschosse, Gegnerblock), `frame`, `resize`, `bloom` | – | 1 (nach 7) |

Fast jede Aufgabe ändert `render`. Parallel in getrennten Arbeitskopien vertragen sich nur Aufgaben, die verschiedene Blöcke von `render` anfassen: zum Beispiel 3 (Hintergrundblock) neben 2 (Spielerblock, Effektschicht). Aufgabe 1 muss allein und zuerst laufen. Aufgabe 7 und die Leveldesign-Arbeit ändern beide `render`; entweder vorher zusammenführen oder Aufgabe 7 danach in derselben Arbeitskopie ausführen.

---

### Aufgabe 1 – Grundlage, Explosionsstufen, Wackeln, Treffer-Stopp, Gegnergeschosse lesbar

Ziel: Abschüsse wirken wuchtig und gestuft; dazu entstehen die Prüfhilfen für alle folgenden Aufgaben.

Fasst an: `update`, `render`, `frame`, `kill`, `hurt`, `G.start`; in `js/main.js` den Dev-Parameter-Block (dort, wo `sim` ausgewertet wird) und den Kopfkommentar. Neu: `FX`, `G.fxQuality`, `updateFx`, `part`, `boom`, `G.fxDemo`.

1. Oben `const FX = { q: 2, cap: [140, 300, 500] };` und `G.fxQuality = function (v) {…}` (setzt und liefert 0–2).
2. Den Abschnitt „Effekte" am Ende von `update` (Bewegung von `S.parts`, `S.rings`, `S.texts`, deren Filter und die Partikelgrenze) in `function updateFx(dt)` auslagern; `update` ruft sie auf. Die feste 500 durch `FX.cap[FX.q]` ersetzen.
3. Partikel bekommen ein Feld `k`: fehlt = Strich wie heute; `'shard'` = Dreiecksumriss, Kante 3–6 px, dreht mit `rot += vr*dt` (vr ±6 rad/s), Linie 1,2 px; `'glow'` = gefüllter Kreis, Radius `r`, Alpha = Rest-Leben. Hilfsfunktion `part(o)`, die bei erreichter Grenze nichts einfügt.
4. Ringe bekommen optionale Felder `delay` (Sekunden bis Start), `lw` (Startbreite, schrumpft linear auf 0,5) und `fill` (gefüllte Scheibe statt Linie). Bei `!SP.save.bloom` zusätzlich Unterstrich mit dreifacher Breite, Alpha × 0,25.
5. Neue Funktion `boom(x, y, farbe, stufe, r)`; Funken zu 30 % weiß wie heute in `explosion`:
   - **Stufe 1** (r ≤ 13: Drohne, Kamikaze): Scheibe weiß bis r×1,6 in 0,10 s; Ring bis r×2,6, 0,35 s, `lw` 2,5; 10 Funken 60–220 px/s, 0,25–0,55 s; 3 Trümmer 30–90 px/s, 0,5–0,9 s.
   - **Stufe 2** (r 14–19: Jäger, Schütze): Scheibe r×2,0, 0,12 s; Ring Farbe bis r×3, 0,4 s, `lw` 3; Ring weiß bis r×1,8, 0,25 s; 16 Funken 80–280 px/s; 5 Trümmer; `S.shake` mindestens 3.
   - **Stufe 3** (r ≥ 20: Panzer): Scheibe r×2,4, 0,16 s; Ringe: Farbe bis 95, 0,55 s, `lw` 4; weiß bis 60, 0,3 s; Farbe bis 130, 0,7 s, `lw` 1,5, `delay` 0,08; 28 Funken 100–340 px/s, 0,3–0,8 s; 9 Trümmer; 6 Glutpunkte (`glow`, r 1,5, 10–40 px/s, 0,8–1,4 s, `#ffb03d`); `S.shake` mindestens 6; Bildblitz Alpha 0,10 für 0,08 s (`S.flashA`, weißes Vollrechteck additiv am Ende von `render` vor dem Aufruf von `bloom`); `S.stop = 0.04`.
   - Bei `FX.q` 1: Funken und Trümmer halbieren, keine Glutpunkte. Bei 0: keine Trümmer, Funken ein Drittel.
6. `kill`, Zweig für normale Gegner: `boom(e.x, e.y, e.def.color, stufe, e.r)` statt `explosion(…)`. Der Boss-Zweig bleibt vorerst. `explosion` bleibt für `hurt` bestehen.
7. Wackeln in `render` (dort, wo `sx`/`sy` aus `S.shake` berechnet werden): `a = Math.min(S.shake, 14) * 0.5`, `sx = Math.sin(S.t*61)*a`, `sy = Math.cos(S.t*53)*a`. In `update` Abbau 22/s statt 40/s.
8. Treffer-Stopp in `frame`, vor `update(dt)`: `if (S.stop > 0) { S.stop -= dt; dt *= 0.05; }`. `S.stop` nur setzen, wenn der letzte Stopp mindestens 0,3 s her ist. Zusätzlich `S.stop = 0.06` in `hurt`. `G.simulate` bleibt unberührt. `S.stop`, `S.flashA` in `G.start` anlegen.
9. Gegnergeschosse: in `render` die Schleife über `S.eb` hinter das Zeichnen von Partikeln und Ringen verschieben. Je Geschoss erst `source-over` Kreis `#03040b` Alpha 0,55 mit r+3, dann additiv Ring in `b.color` (Linie 2, Radius r), dann weißer Kern r×0,45.
10. Prüfhilfen: `G.fxDemo = function (art, alter)` erzeugt den Effekt bei (W/2, H×0,42), ruft `updateFx(1/60)` für `alter` Sekunden auf und zeichnet mit `render`. Arten hier: `small`, `mid`, `big`. In `js/main.js` im `sim`-Zweig nach dem Aufruf von `SP.game.simulate`: `&boom=big:0.12` ruft `fxDemo('big', 0.12)`; `&fx=0|1|2` ruft `fxQuality`; `&bloom=0` setzt `SP.save.bloom = false` (gespeichert wird in diesem Modus nicht). Kopfkommentar in `js/main.js` ergänzen.

Abnahme:
- `?test=test&sim=1&god=1&boom=big:0.12` zeigt Scheibe, mindestens 2 Ringe, Funken und Trümmer.
- `boom=small:0.12` ist sichtbar kleiner.
- `boom=big:0.12&bloom=0` bleibt deutlich erkennbar.
- `boom=big:0.12&fx=0` zeigt keine Trümmer.
- `?test=2&sim=30&god=1`: Gegnergeschosse haben dunklen Hof und Farbring.

---

### Aufgabe 7 – Texturvorrat, gefüllte Schiffe, Gegner und Bosse, Bloom-Schwelle

Ziel: Schiffe, Gegner und Bosse sind gefüllte, texturierte Körper mit Neonkante statt reiner Umrisse. Unabhängig vom Gelände.

Fasst an: `SP.drawShip`, `G.init`, `resize`, `render` (nur Gegner- und Spielerblock), `bloom`, `G.fxDemo`. Neu: `TEX`, `buildTextures`, `drawBody`, `buildSprites`. `poly` und `neon` bleiben bestehen (werden von Drops und anderen weiter genutzt).

1. `function buildTextures()` (Aufruf in `G.init`): erzeugt die vier Kacheln nach der Tabelle in Abschnitt 3 mit fest gesetztem Zufallsstartwert und legt sie als `TEX.hull`, `TEX.plate`, `TEX.rock`, `TEX.stripe` ab (jeweils Canvas und Pattern; `pattern.setTransform(new DOMMatrix().scale(0.5))`, wenn vorhanden).
2. `function drawBody(c, pts, s, farbe, opt)` zeichnet um den Ursprung die vier Lagen: Pfad füllen mit `opt.tex`; Farbfüllung Alpha `opt.tint` (Standard 0,22); mit `clip()` auf den Pfad den Verlauf (oben links Weiß 0,10 → unten rechts Schwarz 0,35); Innenkonturen für jeden Faktor in `opt.inset` (Linie 1 px, Farbe, Alpha 0,35); Neonkante 2 px (Boss 2,6). `opt.white` zeichnet die Treffer-Variante (Füllung Weiß Alpha 0,55, Kante weiß).
3. `function buildSprites()` (Aufruf am Ende von `resize`): für jeden Schlüssel in `SP.ENEMIES` und `SP.BOSSES` je ein Canvas normal und weiß, Größe `(2*maxRadius + 8) * scale`. Gegner mit `plate` und `inset: [0.6]`. Bosse mit `hull`, `tint` 0,20, `inset: [0.75, 0.5]`, zwei `stripe`-Flächen und den Geschützöffnungen als Kreise r 4 in `#05070f` mit 1-px-Rand (Koordinaten aus `bossAI`).
4. `render`, Gegnerblock: statt `poly` + `neon` ein `drawImage` des Sprites (bei `e.flash > 0` die weiße Variante), mit `translate`/`rotate(e.rot)`. Danach additiv live: Kernpunkt r 2,5 in Gegnerfarbe; bei Bossen der vorhandene Kernring und je Geschützöffnung ein Leuchtpunkt r 3 in Bossfarbe, Alpha 0,5 + 0,3·sin(t·5). Brand-Schimmer und Ring von Schütze/Panzer bleiben.
5. `SP.drawShip`: Signatur unverändert (der Hangar ruft sie mit anderem `s` auf). Rumpf über `drawBody` mit `plate`, `tint` 0,28; zwei Flügelstreifen (Linien von Rumpfmitte zu den äußeren Flügelpunkten, 2 px, Schiffsfarbe, Alpha 0,5); Cockpit als gefüllte Kanzel (`#bfeaff` Alpha 0,85, weißer Glanzpunkt) statt weißem Dreiecksumriss. Wingmen ebenso bei `s` 0,5.
6. `bloom`: nach der ersten Verkleinerung `bl[0].x.globalCompositeOperation = 'multiply'; bl[0].x.drawImage(bl[0].c, 0, 0)`, danach zurück auf `source-over`; Rücklagen auf 0,65/0,6/0,5 setzen. Per Vergleich mit einem Screenshot vor der Änderung so abstimmen, dass Geschosse gleich hell leuchten wie vorher.
7. `fxDemo`-Art `tex`: zeichnet auf dunklem Grund die vier Kacheln (je 64×64), darunter alle Gegner- und Boss-Sprites und die vier Spielerschiffe nebeneinander.

Abnahme:
- `?test=test&sim=1&god=1&boom=tex:0` zeigt Kacheln und alle Körper gefüllt, mit erkennbaren Plattenfugen und heller Kante.
- `?test=2&sim=30&god=1`: Gegner sind dunkle, eingefärbte Körper, ihre Farben bleiben unterscheidbar, Gegnergeschosse davor klar lesbar.
- `?test=0&sim=104&god=1`: der Goliath zeigt Platten, Innenkonturen und leuchtende Geschützöffnungen.
- `?test=test&mods=gewehr,streu,rakete,photon,welle&sim=1.6&god=1`: Geschosse leuchten nicht schwächer als vor der Änderung (vorher ein Vergleichsbild machen).
- `&bloom=0` bleibt plastisch. `?view=hangar` ohne Fehler.

---

### Aufgabe 2 – Trefferfunken, Krit, Mündungsfeuer, Triebwerk

Ziel: Jeder Schuss und jeder Treffer gibt Rückmeldung.

Fasst an: `hitEnemy`, `shoot`, `updateFx`, `render` (Spielerblock und additive Effektschicht), `SP.drawShip`, `G.fxDemo`.

1. `hitEnemy`, Funkenschleife am Ende: statt 3 Zufallsfunken 4 Funken im Kegel ±0,9 rad um die Richtung `atan2(-b.vy, -b.vx)`, 90–260 px/s, 0,10–0,25 s, Farbe `b.color`; dazu `glow` in `b.c2 || '#ffffff'`, Radius `b.r*2.2`, 0,07 s. Bei `FX.q` 0 nur 2 Funken. Flammen bleiben ausgenommen wie heute.
2. Krit (`crit === true`): Vierstrahl als 2 gekreuzte Linien, Länge 14, Breite 1,5, 0,15 s, `#ffe14d`, plus 6 Funken. Als Ring-Eintrag mit `star: true`.
3. Flächenschaden (`b.explode`): zum vorhandenen Ring eine Scheibe in `b.color`, Radius `b.explode*0.8`, Start-Alpha 0,5, 0,12 s, und 10 Funken.
4. Mündungsfeuer: in `shoot(w)` `w.mz = 0.06`; in `updateFx` für alle `S.weapons` herunterzählen. In `render` nach den Strahlen je Waffe mit `w.mz > 0`, `k = w.mz/0.06`: Kreis in `w.color` Radius 4+5k, Alpha 0,8k, bei (p.x, p.y−16); Keil in `w.c2 || '#fff'`, Länge 16k, Breite 7, in Schussrichtung (`w.aim ? S.aimA : -π/2`). Strahlwaffen: dauerhaft flackernder Kreis Radius 5–7 am Strahlursprung.
5. Triebwerk: `SP.drawShip(c, id, x, y, s, t, bank, thr)` mit `thr` Standard 1 (der Hangar-Aufruf bleibt gültig; `thr` auch im `bank`-Zweig durchreichen). Im Spiel `thr = 0.7 + 0.6 * clamp(-p.vy/S.st.speed, -0.5, 1)`. Außenflamme in Schiffsfarbe, Alpha 0,45, Länge (16+10f)×thr, Breite 4; Innenflamme weiß, Alpha 0,8, Länge 60 %, Breite 2. Dazu alle 0,03 s ein `glow` (r 2, 0,25 s, vy +120, Schiffsfarbe), nicht bei `FX.q` 0.
6. `fxDemo`-Arten `hit` und `crit`.

Abnahme:
- `?test=test&mods=gewehr,streu,rakete,photon,welle&sim=1.6&god=1` zeigt am Bug mindestens ein Mündungsfeuer und eine zweilagige Flamme.
- `&boom=crit:0.05` zeigt den gelben Stern.
- `?view=hangar` zeichnet die Schiffe fehlerfrei.

---

### Aufgabe 3 – Hintergrund mit Tiefe und Level-Stimmung

Ziel: Jede Mission hat eine eigene Kulisse; Sterne werden nicht mehr mit Geschossen verwechselt; Kulisse sieht nie wie ein Hindernis aus.

Fasst an: `G.start`, `render` (nur der Hintergrundblock „Nebel + Sterne"). Neu: `buildBg`.

1. Sterne: Ebenen 0 und 1 als Punkte 1×1 und 1,5×1,5, Alpha 0,25/0,4; Ebene 2 als Strich höchstens 4 px, Alpha höchstens 0,45. Tempo unverändert.
2. Nebel: in `G.start` einmal `buildBg(S.L)` aufrufen. Zwei Canvas 256×512; je 14 Radialverläufe, Radius 40–140, Alpha 0,05–0,12, Farben: `tint`, `tint` um +40° im Farbton gedreht, und `#ffffff` mit Alpha 0,03; Zufall mit festem Startwert je Level. In `render` statt der 2 Verläufe: Schicht A mit 6 px/s, Schicht B mit 14 px/s und Alpha 0,6, jeweils zweimal untereinander auf (W × 2W) gestreckt, endlos scrollend. Bei `FX.q` 0 nur Schicht A.
3. Level-Elemente über `S.L.id`, gezeichnet vor Gelände und Gegnern, nie additiv, ohne helle Kante, nicht bei `FX.q` 0:
   - `truemmer`: 7 unregelmäßige Vielecke (5–7 Ecken, Größe 8–20), Füllung `TEX.rock` mit Schwarz Alpha 0,5 darüber (ohne Aufgabe 7: `#060a18`), kein Umriss, Drehung 0,1–0,4 rad/s, Sinkflug 26–40 px/s, oben neu einsetzen.
   - `nebel`: alle 4–9 s Wetterleuchten: 0,18 s lang Nebel-Alpha × 2,2 und ein Zickzack aus 6 Strecken in `#9dffea`, Alpha 0,25, Breite 1,5.
   - `zitadelle`: waagerechte Linien alle 80 px mit 50 px/s, Alpha 0,10 in `tint`. Keine Randstreifen – diese Rolle übernehmen die Großschiff-Wände des Geländes.
   - `test`: Raster 40 px, Alpha 0,06, stehend.
4. Beim Wackeln bleibt der Hintergrund vollständig gefüllt (Nebel 20 px über den Rand hinaus zeichnen).

Abnahme:
- `?test=0&sim=14&god=1`, `?test=1&sim=40&god=1`, `?test=2&sim=30&god=1` zeigen drei auf den ersten Blick verschiedene Kulissen.
- In keinem Bild ist ein Hintergrundelement heller als ein Gegnerumriss; keine Striche über 4 px; keine Kulisse mit heller Kante.
- Mit `&fx=0` nur Nebel und Sterne.

---

### Aufgabe 8 – Gelände veredeln: Meteoriten, Großschiff-Wände, Plattformen, Geschütze

Ziel: Das einfach gezeichnete Gelände bekommt Flächen, Texturen und Kanten nach Abschnitt 3. Kollision, Positionen, Lebenspunkte und Feuerverhalten bleiben unangetastet.

Erst ausführbar, nachdem die Arbeit des Leveldesign-Agenten zusammengeführt ist; setzt Aufgabe 7 voraus.

Fasst an: ausschließlich die Gelände-Zeichenroutinen (eigener Block des Leveldesign-Agenten in `js/game.js`), `buildSprites` (Meteoriten ergänzen), in `render` nur die Reihenfolge der Aufrufe. Neu bei Bedarf: `S.decals`.

1. Kopfkommentar von `js/main.js` und den Gelände-Zeichenblock lesen. Feststellen: welche Datenstruktur die Kollisionsgrenze der Wände beschreibt, wie Meteoriten und Geschütze gespeichert sind, mit welchem Adressparameter eine Gelände-Mission startet. Nur die Zeichenroutinen dieses Blocks ersetzen.
2. Wände: jede Wandfläche mit `TEX.hull` füllen, Pattern-Versatz an den Scroll-Versatz des Geländes koppeln. Entlang jeder Kante zur Gangseite: Schattenverlauf 12 px nach innen (Schwarz 0,45 → 0), Neonkante 2 px im Level-Farbton (`S.L.tint`, um 30 % aufgehellt) exakt auf der Kollisionslinie. Wo der Gang schmaler als 140 logische Einheiten ist: `TEX.stripe` 6 px breit entlang der Kante. Fenster 4×8 px alle 60–90 px (fester Zufall je Wandstück), Alpha 0,35, jedes fünfte blinkt mit 1 Hz.
3. Meteoriten: in `buildSprites` 4 Varianten × 3 Größen erzeugen (9–12 Ecken, Radius ±25 %, `TEX.rock`, Einfärbung `#5a4a3a` Alpha 0,25, Licht von oben links, Kante 1,5 px aufgehellter Level-Farbton Alpha 0,7). Die Variante aus einem festen Merkmal des Meteoriten wählen (Index oder Startposition), Drehung 0,1–0,5 rad/s nur optisch. Der gezeichnete Umriss darf vom Kollisionsradius höchstens 10 % abweichen. Zerstörbare Meteoriten: unter 50 % Lebenspunkten 3 dunkle Risslinien; beim Zerbrechen `boom` (Stufe nach Radius, Farbe `#b9a48f`).
4. Plattformen: `TEX.hull`, Rand 5 px `TEX.stripe`, 4 Bolzen (Kreis r 2, Weiß Alpha 0,15), Kante 1,5 px Level-Farbton.
5. Stationäre Geschütze: Basisscheibe (Radius = Kollisionsradius, Verlauf `#1a2030` → `#05070f`, Kante 2 px in Gegnerfarbe), Rohr als gefülltes Rechteck (Länge 1,3 × Radius, Breite 0,45 × Radius, `#0b1020` mit Kante), gedreht in die Richtung, in die das Geschütz feuert; Auge r 3 additiv in Gegnerfarbe. In den letzten 0,4 s vor dem Schuss (aus dem vorhandenen Feuerzeitgeber gelesen) an der Mündung ein Kreis in Geschossfarbe, Radius 2 → 7, Alpha 0,3 → 0,9. Treffer: weiße Variante 0,07 s wie bei Gegnern. Zerstört: `boom` Stufe 2, danach Basis als Wrack ohne Kante und ohne Auge (falls das Objekt nach dem Tod nicht mehr gezeichnet wird: einen reinen Anzeige-Eintrag in `S.decals` ablegen, der mit dem Gelände scrollt).
6. Reihenfolge in `render` prüfen: Gelände nach Kulisse und vor Gegnern; Gegnergeschosse bleiben zuoberst.
7. Kulisse aus Aufgabe 3 gegenprüfen: nichts im Hintergrund hat eine helle Kante.

Abnahme (Parameter der Gelände-Mission dem Kopfkommentar von `js/main.js` entnehmen):
- Ein Standbild in einem Gang zeigt Wände mit Plattenfugen, Schattenkante und heller Kollisionskante.
- Ein Standbild mit Meteoriten zeigt mindestens zwei unterscheidbare Varianten mit Kratern.
- Ein Standbild mit Geschütz zeigt Basis, gerichtetes Rohr und Auge.
- Eigene Geschosse sind vor Wandflächen genauso hell wie vor dem freien Raum.
- `&bloom=0` und `&fx=0` laufen fehlerfrei; eine etwaige Gelände-Prüfung des Leveldesign-Agenten besteht unverändert.

---

### Aufgabe 4 – Boss: Auftritt, Phasenwechsel, Tod

Ziel: Der Höhepunkt jeder Mission sieht auch so aus.

Fasst an: `spawnBoss`, `kill` (nur Boss-Zweig), `bossAI.leviathan` (Phasenwechsel-Zweig), `bossAI.goliath` und `bossAI.hydra` (nur ein Optik-Merker), `updateFx`, `render`, `G.start`, `G.fxDemo`. Neu: `S.seq`, `S.wrecks`, `S.bossIn`.

1. Zeitplan: `S.seq = []` in `G.start`; in `updateFx` jeden Eintrag `{t, fn}` herunterzählen und bei `t ≤ 0` ausführen und entfernen.
2. Auftritt (`spawnBoss`): `S.bossIn = 2.6`, in `updateFx` herunterzählen. Solange es läuft, in `render`: zwei rote Balken (`#ff5566`, Alpha 0,18, Höhe 18) bei H×0,30 und H×0,42 mit Schrägschraffur, die 120 px/s seitlich läuft; Randabdunklung aus 2 Verläufen (transparent → `#200008`, Alpha 0,5, Breite 70) links und rechts. Der Boss bekommt, bis er seine Zielhöhe erreicht hat, einen Ring in Bossfarbe (Radius `e.r*1.5`, Linie 2, Alpha 0,4 pulsierend). Bei Ankunft einmal (Merker `e.arrived`): Ring bis 180 in 0,6 s, `S.shake` 6.
3. Phasenwechsel im `bossAI.leviathan` (dort, wo `e.phase` gesetzt wird): zusätzlich weiße Scheibe Radius 90 für 0,15 s, zweiter Ring weiß bis 160 in 0,4 s, Bildblitz 0,25, `S.stop = 0.12`; vor `S.eb.length = 0` für jedes Gegnergeschoss 2 Funken in dessen Farbe (höchstens 60). Goliath und Hydra: beim ersten Unterschreiten ihrer Wut-Schwelle (Variable `rage`, Merker `e.raged`, reine Optik) Ring bis 200 in 0,6 s, 20 Funken; danach Neonkante 3,2 statt 2,6 und Kernring doppelt so schnell.
4. Tod (`kill`, Boss-Zweig): statt der 6 gleichzeitigen `explosion`-Aufrufe `S.wrecks.push({type, x, y, color, life: 1.3})`. Das Wrack wird in `render` wie der Boss gezeichnet (nach Aufgabe 7: Sprite normal und weiß im Wechsel; sonst `poly` + `neon`), Wechsel im 0,08-s-Takt, Zittern ±3 px, Sinken 12 px/s. Über `S.seq`: bei 0, 0,15 … 1,05 s je `boom(x±60, y±40, abwechselnd weiß und Bossfarbe, 2, 20)` mit `S.shake` 5; bei 1,3 s Endknall: Wrack weg, Bildblitz 0,55 mit 0,35 s Abklingen, Ring Bossfarbe bis 420 in 0,9 s (`lw` 6), Ring weiß bis 300 in 0,6 s, 70 Funken 150–480 px/s, 16 Trümmer, 10 Glutpunkte, `S.shake` 18, `S.stop = 0.25`. Unverändert sofort bleiben: `S.boss = null`, `S.eb.length = 0`, das Töten der übrigen Gegner, `S.over`, `S.overT`, Banner – 2,6 s reichen für die Abfolge.
5. `fxDemo`-Arten: `bossin`, `phase`, `boss` (legt ein Goliath-Wrack an und startet die Abfolge).

Abnahme:
- `?test=test&sim=1&god=1&boom=boss:0.5` zeigt Wrack und laufende Explosionen.
- `boom=boss:1.4` zeigt Endblitz und Riesenring.
- `boom=bossin:1` zeigt Warnbalken und dunkle Ränder.
- `?test=0&sim=104&god=1` zeigt den Goliath ohne Fehler.
- `?test=0&sim=112&god=1&mods=gewehr,streu` endet mit Titel `"over":"win"`.

---

### Aufgabe 5 – Schiffszustand, Drops, Skills

Ziel: Schild, Hitze, Energie und Skills sind am Schiff ablesbar; Drops sehen nicht mehr wie Gegner aus.

Fasst an: `hurt` und seine beiden Aufrufer in `update` (Gegner-Kollision, Gegnergeschoss-Treffer), `update` (nur Partikel-Erzeugung für Hitze), `applyPickup`, `useSkill`, `render` (Spielerblock, Drop-Block), `SP.drawShip` (Flammenfarbe), `G.fxDemo`.

1. Schild: `hurt(d, x, y)` – Aufrufer übergeben den Ort (Gegner `e.x, e.y`, Geschoss `b.x, b.y`). Fängt der Schild etwas ab: Bogen 70° um den Treffwinkel, Radius 24→30, Linie 3, `#bfeaff`, 0,25 s. Fällt der Schild auf 0: Ring `#6fd8ff` bis 70 in 0,35 s und 12 Trümmer in `#6fd8ff`. Wird er wieder voll: Ring von 40 nach innen auf 24 in 0,3 s.
2. Hitze: ab `p.heat > 30` Bogen unter dem Schiff (Mittelpunkt p, Radius 30, von 40° bis 140°), Hintergrundbogen Alpha 0,15, gefüllter Anteil `p.heat/100`, Farbe bis 60 `#ffb03d`, darüber `#ff5566`, Linie 2,5. Ab 75: 6 Funken/s seitlich aus den Flanken (`#ff8a3d`, 60–120 px/s, 0,3 s). Bei `p.overheat`: Schiffsumriss zusätzlich `#ff5566` mit Alpha 0,5×|sin(t×6)|, 14 helle Partikel/s (`#ffd9d0`, vy +40…+90, 0,5 s), Bogen blinkt.
3. Energiemangel (`p.pf < 1`): `thr` × `p.pf`, Flammenfarbe `#b98cff`, Schildkreis mit `setLineDash([4,4])`.
4. Drops (`render`, Drop-Block): vor dem Symbol eine Lichtsäule (Rechteck 6×60 nach oben, Verlauf Farbe → transparent, Alpha 0,35) und ein gestrichelter Ring (Radius 17, `setLineDash([3,5])`, Drehung 2 rad/s, Alpha 0,6). Wird der Drop angezogen (Abstand < `st.reach`): je 0,04 s ein `glow` in Drop-Farbe (0,2 s). In `applyPickup`: zum Ring 10 Funken, die auf das Schiff zulaufen (Start auf Kreis r 40, Geschwindigkeit nach innen 160 px/s, 0,25 s), und ein zweiter Ring weiß bis 30 in 0,25 s.
5. Skills (`useSkill` und `render`): `nova` zusätzlich Scheibe r 60 für 0,12 s, zweiter Ring weiß bis 100 in 0,3 s, 16 radiale Linien der Länge 40 für 0,15 s. `schild`: Sechseck-Ring statt Kreis (6 Ecken, wächst bis 210), während der Wirkzeit Sechseckumriss r 32 mit umlaufendem hellem Segment. `phase`: 3 Nachbilder aus den Positionen vor 0,05/0,10/0,15 s, Alpha 0,25/0,15/0,08. `overcharge`: 2 gegenläufig kreisende Funken (Radius 26, 8 rad/s) und Umriss-Puls in `#ffe14d`.
6. `fxDemo`-Arten `pickup`, `shieldhit`, `shieldbreak`.

Abnahme:
- `?test=test&mods=gewehr,streu,rakete,photon,welle&sim=3.5&god=1` zeigt den Hitzebogen; mit `sim=6` den Überhitzungszustand.
- `?test=0&sim=14&god=1` oder `?test=0&sim=104&god=1`: ein Drop mit Lichtsäule und Strichring (Drops fallen zufällig; notfalls `boom=pickup:0.1`).
- `?test=test&ship=phantom&sim=6&god=1` zeigt Nachbilder (der Skill löst im Zeitraffer bei Sekunde 5 aus); `ship=aegis` das Sechseck.

---

### Aufgabe 6 – Bahnspuren, Gegnerdetails, Qualitätsautomatik

Ziel: Raketen, Drohnen und Wellengeschosse sind an ihrer Bahn zu erkennen; schwache Geräte regeln selbst herunter.

Fasst an: `shoot`, `steerShot`, `update` (Schleife „Spielergeschosse"), `drawShot` (nur die beiden Wellen-Zweige), `render` (vor dem Zeichnen der Geschosse; Gegnerblock), `frame`, `resize`, `bloom`.

1. Spuren: Geschosse mit `rocket`, `homing` oder `wave` erhalten in `shoot` `tr: []`. In `update` in der Geschoss-Schleife alle 0,03 s die Position anhängen, höchstens 8 Punkte (Welle 10). Zeichnen in `render` vor `drawShot`: Linienzug in zwei Hälften – ältere Hälfte Alpha 0,15, jüngere 0,45. Rakete: Breite `b.r*0.9`, Farbe `b.c3`. Drohne: Breite 1, Farbe `b.color`. Welle: Breite 1,6, Farbe `b.c2`. Bei Kombinationen gewinnt Rakete vor Welle vor Drohne. Höchstens 40 Spuren (`FX.q` 1: 24; 0: keine) – darüber wie heute.
2. Rakete: die Zufallsfunken in `steerShot` (Zweig `b.rocket`) durch `glow`-Perlen ersetzen: alle 0,04 s, Radius 2,5, 0,35 s, Farbe `b.c3`, kaum Eigenbewegung.
3. In `drawShot` die 3 Wellenpunkte (`g.welle`, beide Zweige) nur noch zeichnen, wenn das Geschoss keine Spur hat.
4. Gegner (`render`, Gegnerblock, über dem Sprite): kleines Heckdreieck in Gegnerfarbe (Alpha 0,5, Länge 6–9 flackernd) gegen die Flugrichtung; unter 35 % Leben 3 Funken/s und Kanten-Alpha 0,7–1 flackernd. Nicht bei `FX.q` < 2 (Triebwerk) bzw. 0 (Funken), nicht für Bosse.
5. Automatik in `frame`: `ema = ema*0.95 + echteBildzeit*0.05`; liegt `ema > 0.024` für 2 s und `S.t > 3`, dann `FX.q = Math.max(0, FX.q-1)` und Zähler zurück; nicht während Pause; ohne `?fx=` startet jede Mission auf 2. Bei `FX.q` 0 in `resize` den Pixel-Faktor auf 1,5 begrenzen und in `bloom` die dritte Rücklage weglassen.
6. `matchMedia('(prefers-reduced-motion: reduce)')`: Wackeln × 0,3, kein Bildblitz, kein Treffer-Stopp.

Abnahme:
- `?test=test&mods=welle_rakete_drohne,welle,drohne&sim=2&god=1` zeigt bei jedem Geschoss ein Band, beim Wellengeschoss als Kurve.
- Dasselbe mit `&fx=0` ohne Bänder; `&bloom=0` bleibt lesbar.

---

## 6. Offene Punkte

Nicht beurteilbar gewesen:
- **Bewegung und Zeitgefühl**: Alle Dauern, die Wackelstärke und der Treffer-Stopp sind aus dem Code abgeleitet, nicht gesehen. Die Zahlen sind Startwerte; ein Mensch sollte nach Aufgabe 1 und 4 einmal spielen.
- **Leistung auf einem echten Handy**: nicht gemessen; die Automatik aus Aufgabe 6 ist die Absicherung.
- **Aussehen ohne Bloom**: Dafür gibt es bis Aufgabe 1 keinen Adressparameter.
- **Hydra, Leviathan, Phasenwechsel, Skills, Reflexionsschild, Überhitzung**: nicht im Bild gehabt; gesehen wurde nur der Goliath.
- **Gelände**: Datenstruktur, Zeichenblock und Startparameter des Leveldesign-Agenten lagen nicht vor; Aufgabe 8 nennt deshalb keine Funktionsnamen.
- **Bloom-Schwelle**: Ob `multiply` den heutigen Look trifft, lässt sich nur am Bild abstimmen.
- **`pattern.setTransform`** fehlt in sehr alten Browsern; dann erscheint die Textur doppelt so grob, sonst passiert nichts.

Zu entscheiden:
- **Treffer-Stopp**: Er hält die ganze Simulation gleichmäßig an und ändert keine Werte, ist aber spürbar. Wenn nicht gewünscht, entfällt Punkt 8 in Aufgabe 1 samt aller `S.stop`-Zeilen in den Aufgaben 1 und 4; sonst hängt nichts davon ab.
- **Einstellung „Effekte"** im Menü (Auto/Hoch/Mittel/Niedrig) gehört zum UI/UX-Agenten; bis dahin gibt es nur Automatik und `?fx=`.

Nebenbefunde für andere Rollen:
- Die Skill-Schaltfläche schneidet „SCHUTZIMPULS" ab (Schiff Aegis).
- Gegner am oberen Rand überdecken die Credits-Anzeige.
