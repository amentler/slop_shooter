# Blastageddon – Entwicklungsplan

Was das Spiel sein soll, steht in `SPIELDEFINITION.md`. Diese Datei hält fest, was umgesetzt, geprüft, in Arbeit und noch zu tun ist. Stand: 23.12.2026, am Code im Hauptordner geprüft.

## Arbeitsweise
- Gestaltung wird ohne Rückfrage entschieden; der Auftraggeber korrigiert am Ergebnis.
- Die Hauptsitzung orchestriert nur. Zwei bis drei Umsetzer arbeiten parallel in eigenen Arbeitskopien.
- Aufgabenkürzel werden immer mit ihrer Datei genannt, weil W1 bis W6 in `WAFFEN.md`, `WERKSTATT.md` und `WIRTSCHAFT.md` vorkommen.

## Umgesetzt
- [x] Umbenennung in Blastageddon (zuvor Vektorglut, Starfall Protocol) samt Übernahme alter Spielstände; Name nur noch in `js/data/meta.js` und im `<title>`
- [x] Sechs Missionen mit sechs Bossen, 15 Einträge in der Gegnerliste (davon 11 eigenständige Typen), Gelände; Mission 1 schwieriger
- [x] Gegner 5 % schneller, Attribut Wendigkeit, Zusammenstoß zerstört Gegner und Wingmen
- [x] Vier Schiffe; Startschiff Vanguard klein, wendig, mit drei Waffenplätzen und je einem Platz für Booster und Schild
- [x] Zusatzgeräte, Waffenkühler, Energie und Hitze (alte Lösung mit Kauf im Hangar)
- [x] 130 Waffen mit Stufen 1–10, kostenlose Fusion, Waffen-Upgrades; Raketen entfernt
- [x] Scharfschützengewehr zielt selbst, Streulauf +2 Geschosse je Stufe, Schadensstaffel nach Zielhilfe
- [x] Kanone und Superwaffen (Nova-Salve statt Schiffs-Skill), große runde Waffenknöpfe
- [x] Werkstatt als Dock mit großem Schiff, Fassungen, Lager, Werkbank und Händler in Reitern (WERKSTATT W1)
- [x] Mündungen im Flug (WERKSTATT W2): Waffen feuern von ihrem Platz, Heckwaffe, leichte Fassungen, Belegung je Schiff; das Nachmessen der vier Schiffe durch das Balancing steht aus
- [x] Wirtschaft in neuer Größenordnung (WIRTSCHAFT W1), danach Waffenpreise auf 500–2 000 gesenkt
- [x] Drops alle 10–15 s, Waffen-Drops steigen mit der Mission bis Stufe 9
- [x] Effekte: Partikelsystem, Explosionsstufen, Brand, Treffer- und Waffenwirkung (VFX 1 und 2)
- [x] Ton und Musik
- [x] Code aufgeteilt: Daten, Modell, Engine, Grafik, Oberfläche (ARCHITEKTUR R0–R3)
- [x] Alles im Flug Gefundene bleibt bei jedem Ausgang erhalten; die Abrechnung listet es auf
- [x] Geräte ohne Fassung werden beim Laden einmalig erstattet
- [x] Spielstand mit Export, Import, Umrechnung alter Fassungen und Aufheben unlesbarer Stände

## In Arbeit
- [ ] **Werkbank mit Rezeptbuch, Händler-Regal, Verkauf und Entwicklermodus**. Im Hauptordner ist davon noch nichts; die Werkstatt zeigt weiter alle Fusionen.
- [ ] [A] Werkbank im Händler integriert, Preis direkt am Rezept; Aufwerten direkt an der Waffe aus Lager plus Händler
- [ ] [A] Wingmen
- [ ] [A] Attribute gehören zum Schiff, eigene Obergrenze je Schiff
- [ ] [A] Gegner und ihre Geschosse schneller; Mission 2 darf im ersten Versuch scheitern
- [ ] [A] Mindestdrop je Gegner; kleine Upgrades häufiger, Vanguard nach Mission 2 ausgereizt

## Danach
In dieser Reihenfolge:

| Nr. | Paket | Aufgaben |
|---|---|---|
| 1 | Ausrüstung als Gegenstände im Dock | WERKSTATT W4 und W5, mit acht Stufen nach WIRTSCHAFT 2.6 |
| 2 | Baukasten aus Stoffen und Formgebern | WAFFEN und CRAFTING, Reihenfolge WAFFEN W1 → CRAFTING C1 → WAFFEN W2, W3 → CRAFTING C2–C5 → WAFFEN W6 → CRAFTING C6 |
| 3 | Gegner, Formationen, Zwischengegner | GEGNER G1–G6 |
| 4 | Etappen | noch keine Aufgabe; offene Festlegungen siehe unten |
| 5 | 20 Schiffe | SCHIFFE S1–S3 mit Layouts und Fassungen aus WERKSTATT 4 |
| 6 | Missionen 7–10 | noch zu entwerfen; Richtwerte in WIRTSCHAFT 1.2 und 5.2 |
| 7 | Weitere Effekte | VFX 9 → 7 → 4 → 3 → 8 → 10 → 5 → 6 |
| 8 | Endlosmodus | ENDLOS END-1 bis END-7, erst nach den Etappen (MISSIONEN E1–E4); spielbar ab END-3, beide Arten ab END-4 |

Ohne festen Platz in der Reihenfolge:
- [ ] WERKSTATT W3 (Zielvorschau, Tastatur) und W6 (Schussbahnen, Probefeuer); W7 geht in der Werkbank oben auf
- [ ] ARCHITEKTUR R4–R7
- [ ] UIUX A4 (Beschriftung der Balken) und A6 (Testgelände, Lesbarkeit)

Abweichungen des Codes von Anforderungen, die ein Paket oben nicht von selbst behebt:
- [x] Die Kanone ist von Anfang an kaufbar (Abschnitt 10)
- [x] Phasenmodus der Phantom: schnelleres Feuer erzeugt entsprechend mehr Hitze (Abschnitt 5)
- [x] Auch in den 0,35 s nach einem Treffer zerstört ein Zusammenstoß den Gegner (Abschnitt 4)

Konzepte, die ihre Rolle nachziehen muss:
- [ ] `WERKSTATT.md` 4.4, `SCHIFFE.md` 1.3 und 1.5, `WIRTSCHAFT.md` 3.2: Startschiff hat nur je eine Fassung für Schild und Antrieb, keine für Panzerung
- [ ] `WIRTSCHAFT.md` 2.2, 2.3, 2.8, 2.9 und `BALANCE.md` 12: neue Waffenpreise, Rezeptpreis, Verkauf zu 50 %, Summen neu rechnen
- [ ] `GEGNER.md`: Skills werfen Kletten nicht ab; Klette zerstört Wingmen; zielsuchende Raketen haben nur die Raketenwerfer der Kernschmelze, sonst keine Raketen bei Köcher und Spürer
- [ ] `VFX.md` 2.5 und Aufgabe 6, `ARCHITEKTUR.md` 5.2: Raketen streichen
- [ ] `WIRTSCHAFT.md` 5 und `GEGNER.md` 5: Mission 1 ist schwieriger geworden

## Geprüft
Stützt sich auf abgelegte Ergebnisse, nicht auf einen neuen Lauf.
- [x] Selbsttest: letzter abgelegter Lauf 126 Prüfungen ohne Fehler, Fingerabdruck wie in `tools/soll.txt`
- [x] Alle sechs Missionen enden in den Sollwerten des Zeitraffers mit einem Sieg
- [x] Versuche bis zum Sieg mit Simulations-Pilot gemessen (`BALANCE.md`, Abschnitte 11 und 12), vor den Änderungen an Mission 1, Waffenpreisen und Mündungen

## Noch zu prüfen (von Hand)
- [ ] Ton und Musik anhören (`?audiotest=1`)
- [ ] Auf echtem Smartphone: Ziehen, Langdruck, Lesbarkeit, Größe der Waffenknöpfe, Leistung mit Bloom
- [ ] Dock mit Maus und Finger: ausrüsten, tauschen, ablegen, verschmelzen, fusionieren
- [ ] Superwaffen und Heckwaffe im Spiel
- [ ] Missionen 4–6 von Hand spielen; Fairness von Stachel, Lanzen und Gängen
- [ ] Schwierigkeit von Mission 1 und Spielgefühl der Einnahmen
- [ ] Export und Import zwischen zwei Geräten, Umrechnung eines echten alten Spielstands
- [ ] Endlosmodus, sobald gebaut: Takt aus Flug und Station, Lesbarkeit ab Gefahr 6, Verständlichkeit der Laufkasse (`ENDLOS.md`, Abschnitt 9.4)

## Offen
Die Nummer in Klammern nennt den Abschnitt in `SPIELDEFINITION.md`.

Vom Auftraggeber:
- [ ] Name Blastageddon ist vorläufig; Verfügbarkeit und Markenregister nicht geprüft (1)
- [ ] Ton und Musik bestätigen (3)
- [ ] Höchstens fünf Waffenknöpfe, aber sechs Waffen bei fünf Plätzen und Co-Pilot: kein Knopf für den Co-Piloten oder sechs Knöpfe? (3)

Von der Umsetzung festzulegen:
- [ ] Etappen: Zahl je Mission, was sich dazwischen auffüllt, Neustart nach Niederlage, Speichern und Abbrechen (4) – Leveldesign, Balancing
- [ ] Missionen 7 bis 10 entwerfen (4) – Leveldesign
- [ ] Ersatz für die Nova-Salve als Skill bei Tandem, Dynamo, Orakel und Gletscher (5) – Waffendesign, Balancing
- [ ] Rezeptpreis und Verkaufserlös nach der Preissenkung prüfen (8, 10) – Balancing

## Spielspaß und Lesbarkeit im Flug

Entwürfe und Prüfkriterien in `SPIELSPASS.md`. Noch offen:

- [ ] Combo mit separater Punktzahl, Missionsrekorde und erweiterte Auswertung nach Sieg und Niederlage
- [ ] Genau ein Schatzträger je Runde, unabhängig von zufälligen Ereignissen
- [ ] Elitevarianten und optionale Ereignisse entwerfen und im Flug testen
- [ ] Missionsmechaniken zuerst im Trümmerfeld erproben, dann auf die übrigen Missionen übertragen
- [ ] Neue Gegnersilhouetten, räumliche Schräglage und unterscheidbare Projektilformen auf dem Handy prüfen
- [ ] Sechs eigenständige Bossmodelle mit charakteristischen Bewegungen und Angriffssignalen

## Später
- [ ] Wingmen mit eigenen, aufrüstbaren Schiffen
- [ ] Cloud-Spielstände
- [ ] Bei Leistungsproblemen auf Handys: Zeichnen auf WebGL umstellen

## Entwicklerhilfe
Parameter in der Adresszeile stehen in den Kopfkommentaren von `js/main.js` und `js/dev.js`. Häufig gebraucht:
`?test=0` Mission 1 · `?test=test` Testgelände · `?ship=aegis` · `?mods=laser,streu:2` · `?credits=9999` · `?view=werkstatt` · `?tab=haendler` · `?test=0&sim=300&god=2&seed=1` Zeitraffer · `?selftest=1` · `?audiotest=1`
