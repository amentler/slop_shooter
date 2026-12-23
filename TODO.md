# Starfall Protocol – Entwicklungsplan

Was das Spiel sein soll, steht in `SPIELDEFINITION.md` (Anforderungen, Entscheidungen, Werte, offene Punkte).
Diese Datei hält nur fest, was umgesetzt, geprüft und noch zu tun ist. Stand: 23.12.2026.

## Umgesetzt
- [x] Responsive Oberfläche: Hauptmenü, Kampagne, Hangar, Werkstatt, Spielstand, Testgelände
- [x] Spielfeld mit Canvas, Neon-Look und Bloom, Gegnerwellen, Kollisionen, Schadenszahlen, Explosionen
- [x] Steuerung per Ziehen und WASD/Pfeiltasten, leicht träges Flugverhalten mit Schräglage, ohne Zurückfedern
- [x] Sechs Missionen mit Bossen Goliath, Hydra, Leviathan, Arachne, Matriarchin, Erebos; 15 Gegnertypen; lineare Freischaltung, wiederholbar
- [x] Gelände: Meteoritenfelder, Gänge durch Großschiffe, Geschütze auf Waffenplattformen (Missionen 4–6)
- [x] Ton und Musik, im Browser erzeugt; Lautstärke im Menü „Spielstand"
- [x] Vier Schiffe (Vanguard, Aegis, Phantom, Corsair) mit eigener Zahl an Waffen- und Zusatzplätzen und eigenem Skill
- [x] Ausrüstung: Basis-Booster, -Schildgenerator, -Energiegenerator fest; kaufbare Zusatzplätze für Booster, Schild, Energie, Panzerplatte, Kühler, Reparaturmodul, Traktorstrahl, Co-Pilot-Sitz
- [x] Jedes Zusatzgerät und jeder Waffenkühler einzeln bis Stufe 4 aufwertbar; Gerätestufe verstärkt die Wirkung der Attributpunkte
- [x] Energie: Erzeugung, Speicher, Verbrauch durch Booster, Schild, Reparatur und Waffenkühler
- [x] Sieben Schiffsattribute mit 10 Stufen zu je 3 Punkten, dauerhaft durch Drops oder Kauf; Schaden nur über Waffenstufe
- [x] Drops alle 10–20 s: Attribut-Upgrades, Waffen-Upgrades, Reflexionsschild, dauerhafte Wingmen, Waffen
- [x] Waffen: Stufen 1–10 durch Verschmelzen zweier gleicher, Teilen, Fusion, Dreifach-Fusion, Zerlegen
- [x] 130 Waffen: Pistole, 9 weitere Basiswaffen (darunter Wellenlauf, Raketenwerfer, Suchdrohnen), 36 Zweier-Fusionen (15 von Hand festgelegt, 21 nach Regeln erzeugt), 84 Dreifach-Fusionen (20 von Hand, 64 erzeugt)
- [x] Waffen-Upgrades Feuerrate und Krit: einsammeln, in ein einzelnes Waffenexemplar einbauen (höchstens 10 je Art), wieder ausbauen
- [x] Inventar als Raster mit Waffen-Icons; Ziehen und Ablegen für Ausrüsten, Verschmelzen, Fusion, Upgrade-Einbau, Tauschen und Ablegen; Detailfeld mit Knöpfen; am Touchscreen gedrückt halten
- [x] Eine Waffe aus einem Waffenplatz ins Inventar ziehen legt sie immer ab, auch auf einer Waffenkachel (keine Verschmelzung, keine Fusion) – im Code geändert, in Bewegung noch nicht geprüft
- [x] Jeder Waffenplatz feuert eigenständig; alle Waffen feuern aus der Bugmündung; Co-Pilot-Waffe zielt selbst; Waffen im Flug einzeln schaltbar
- [x] Eigene Farbe je Basiswaffe und handdefinierter Fusion, Geschossform nach enthaltenen Basiswaffen
- [x] Hitze je Schuss (Geschossart × Fusionsfaktor × Schussfrequenz × Geschosse pro Schuss) mit Überhitzung, Waffenkühler je Platz
- [x] Spielstand in localStorage mit Export/Import; alte Spielstände (v1, v2) und alte Feuerrate-/Krit-Attributpunkte werden umgerechnet
- [x] Lokaler Server `serve.ps1`, private gehostete Seite

- [x] Selbsttest der Inventar-Regeln (`?selftest=1`): 53 Prüfungen bestanden; der Seitentitel nennt die mitgezählte Zahl
- [x] Selbsttest der Inventar-Regeln (`?selftest=1`): 24 Prüfungen bestanden. Der Seitentitel meldet fälschlich „25 Prüfungen" (fest hingeschriebene Zahl in `js/main.js`; Behebung in Aufgabe R0)
- [x] Alle sechs Missionen (4–6 mit Unverwundbarkeit) laufen in der Zeitraffer-Simulation fehlerfrei bis zum Sieg, auch mit Zusatzgeräten, Waffenkühlern, Co-Pilot und Corsair (Ausgangswerte: `ARCHITEKTUR.md`, Abschnitt 4.2)
- [x] Selbsttest der Inventar-Regeln (`?selftest=1`): 53 Prüfungen bestanden; der Seitentitel nennt die mitgezählte Zahl
- [x] Mission 1 mit der Standardpistole ohne Unverwundbarkeit bestanden (Simulation weicht nicht aus)
- [x] Menüs, Werkstatt, Hangar, Testgelände, Anzeigen im Flug, Bosskampf und Missionsende als Bild geprüft, 520 und 1200 px breit sowie Querformat (`UIUX.md`); Befunde B1–B12 dort

## Noch zu prüfen (von Hand)
- [ ] Ton und Musik anhören (`?audiotest=1`)
- [ ] Missionen 4–6 von Hand spielen (Gänge, neue Bosse)
- [ ] Auf echtem Smartphone: Touch, Langdruck und Ziehen, Leistung mit Bloom, Lesbarkeit der Waffenschalter
- [ ] Ziehen und Ablegen in Bewegung, mit Maus und Finger – auch die neue Regel „aus dem Waffenplatz ins Inventar legt immer ab"
- [ ] Käufe und Knöpfe in Hangar und Werkstatt durchklicken (Zusatzgeräte, Waffenkühler, Verschmelzen, Teilen, Fusion, Zerlegen)
- [ ] Skills von Aegis, Phantom und Corsair im Spiel
- [ ] Export/Import zwischen zwei Geräten
- [ ] Umrechnung eines echten alten Spielstands
- [ ] Spielgefühl: Trägheit, Schwierigkeit, Hitze- und Energiebilanz – alle Zahlen sind ungespielte Schätzungen

## Zu tun
Die Aufgaben stehen in den Konzeptdateien und werden hier nicht wiederholt. Keine davon ist begonnen, außer wo vermerkt.

| Bereich | Datei | Aufgaben | Hinweis |
|---|---|---|---|
| Aufbau des Codes | `ARCHITEKTUR.md`, Abschnitt 3 | R0–R7 | R0 zuerst; Reihenfolge und erlaubte Gleichzeitigkeit in Abschnitt 3.1 |
| Bedienung und Oberfläche | `UIUX.md`, Abschnitt 3 | A1–A6 | Befund B1 ist bereits behoben; laut `ARCHITEKTUR.md` Umsetzung erst nach R4 und R7 |
| Effekte, Flächen, Texturen | `VFX.md`, Abschnitt 5 | 1–8 | Reihenfolge 1, 7, 2, 3, 8, 4, 5, 6; Aufgabe 8 erst nach Zusammenführung des Geländes; laut `ARCHITEKTUR.md` Umsetzung frühestens nach R2 |

Weitere Arbeiten:
- [x] Fehler aus `QM.md` behoben (A1, A2, F2–F7, V4); offen daraus: V3 Tempo je Eingabeart, V5, Balance V1/V2
- [ ] Umbenennen des Spiels, sobald der Name entschieden ist (Refactoring-Agent; Ablauf in `ARCHITEKTUR.md`, Abschnitt 2.8)
- [ ] Fusionsgebühr wird heute auch abgezogen, wenn die Fusion fehlschlägt (`ARCHITEKTUR.md`, Befund S4; Behebung in R1/R3)
- [ ] Rollenbeschreibungen in `.claude/agents/` nach R1 an die neuen Dateinamen anpassen

## Offen (Entscheidungen, siehe SPIELDEFINITION.md)
Die Nummer in Klammern nennt den Abschnitt in `SPIELDEFINITION.md`.

Vom Auftraggeber zu entscheiden:
- [ ] Neuer Name für das Spiel. Empfehlung der Namenssuche: „Vektorglut", englische Alternative „Smeltwave"; Markenregister nicht geprüft (1)
- [ ] Effektkatalog aus `VFX.md` bestätigen (3)
- [ ] Treffer-Stopp ja oder nein (3)
- [ ] Einstellung „Effekte: Auto/Hoch/Mittel/Niedrig" im Menü (3)
- [ ] Zielbild der Oberfläche aus `UIUX.md` bestätigen (3, 8, 9)
- [ ] Ton und Musik anhören und bestätigen: Der Klang ist ungehört; Vorhörlauf mit `?audiotest=1` (3)
- [ ] Missionen 4 bis 6 (Minengürtel, Schwarmträger, Schlund), neue Gegner und Bosse Arachne, Matriarchin, Erebos bestätigen (4)
- [ ] Geländeregeln bestätigen: Berührung kostet Schild/Hülle und schiebt heraus, Geschosse und Strahlen enden am Gelände, Gänge lassen mindestens 36 % frei, zerstörbare und unzerstörbare Meteoriten (4)
- [ ] Co-Pilot und zielsuchende Waffen zielen auch auf zerstörbare Meteoriten und Geschütze – gewollt? (4)
- [ ] Phasenmodus der Phantom: schnelleres Feuer ohne Mehrhitze – Ausnahme oder mehr Hitze? (5)
- [ ] Waffenplätze für alle Schiffe gemeinsam oder je Schiff getrennt? Waffenkühler sind heute je Schiff (8)
- [ ] Eigene Farben für die nach Regeln erzeugten Fusionen (8)
- [ ] Waffen-Upgrades auch kaufbar? Weitere Arten neben Feuerrate und Krit? (8)
- [ ] Bestätigung vor kostenpflichtigen Fusionen und anderen Aktionen, die Credits kosten oder Waffen verbrauchen (8)
- [ ] Namen und Wirkungen der vorgeschlagenen Fusionen festlegen (8)
- [ ] Zusatzplätze fest (Grundwirkung, dann Spezialisierung) oder je Platz frei wählbar? (6)
- [ ] Weitere Plätze: Energiespeicher, Zielcomputer, Skill-Modul, Frachtraum (6)
- [ ] Eigene Crafting-Materialien statt nur Credits (10)
- [ ] Weitere Level, Bosse, Gegnertypen über Mission 6 hinaus (4)
- [ ] Cloud-Spielstände (11)

Aufgaben für das Balancing (nur [V]-Werte):
- [ ] Balancing von Wirtschaft, Schwierigkeit und Fortschrittskurve (10)
- [ ] Befund V1 aus `QM.md`: Hitzebilanz – Fächer- und Blasenwaffen sind im Dauereinsatz schlechter als Basiswaffen, voll ausgebaute Schiffe kennen weder Hitze- noch Energienot (10)
- [ ] Befund V2 aus `QM.md`: Krit-Upgrades sind Feuerrate-Upgrades klar überlegen; gemeinsam mit V1 behandeln (10)
- [ ] Fairness von Stachel, Lanzen des Erebos und Gängen sowie Leben der Bosse – ungespielt (4)

## Später
- [ ] Wingmen mit eigenen, aufrüstbaren Schiffen
- [ ] Mehr Schiffe mit unterschiedlicher Basisausstattung
- [ ] Bei Leistungsproblemen auf Handys: Rendering auf WebGL (z. B. PixiJS) umstellen

## Entwicklerhilfe
Parameter in der Adresszeile (nur lokal; sobald einer gesetzt ist, wird nicht gespeichert). Maßgeblich ist der Kopfkommentar von `js/main.js`.
`?test=0` Mission 1 starten · `?test=test` Testgelände · `?ship=aegis` · `?mods=laser,streu:2` ·
`?co=photon` · `?eq=boost:2,gen:1` · `?eqlvl=3` · `?wcool=1` · `?ups=3` · `?credits=9999` · `?view=werkstatt` ·
`?sel=w|laser:1` · `?grant=wing,cool` · `?sim=60&god=1` Zeitraffer · `?selftest=1` · `?audiotest=1`

Die in den Konzeptdateien genannten Parameter `seed`, `fx`, `boom`, `bloom`, `tab` und `drag` gibt es noch nicht; sie entstehen mit den jeweiligen Aufgaben.
