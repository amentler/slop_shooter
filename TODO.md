# Starfall Protocol – Entwicklungsplan

Was das Spiel sein soll, steht in `SPIELDEFINITION.md` (Anforderungen, Entscheidungen, Werte, offene Punkte).
Diese Datei hält nur fest, was umgesetzt, geprüft und noch zu tun ist.

## Umgesetzt
- [x] Responsive Oberfläche: Hauptmenü, Kampagne, Hangar, Werkstatt, Spielstand, Testgelände
- [x] Spielfeld mit Canvas, Neon-Look und Bloom, Gegnerwellen, Kollisionen, Schadenszahlen, Explosionen
- [x] Steuerung per Ziehen und WASD/Pfeiltasten, leicht träges Flugverhalten mit Schräglage
- [x] Drei Missionen mit Bossen Goliath, Hydra, Leviathan; lineare Freischaltung, wiederholbar
- [x] Vier Schiffe (Vanguard, Aegis, Phantom, Corsair) mit eigener Zahl an Waffen- und Zusatzplätzen und eigenem Skill
- [x] Ausrüstung: Basis-Booster, -Schildgenerator, -Energiegenerator fest; kaufbare Zusatzplätze für Booster, Schild, Energie, Panzerplatte, Kühler, Reparaturmodul, Traktorstrahl, Co-Pilot-Sitz
- [x] Jedes Zusatzgerät und jeder Waffenkühler einzeln bis Stufe 4 aufwertbar; Gerätestufe verstärkt die Wirkung der Attributpunkte
- [x] Energie: Erzeugung, Speicher, Verbrauch durch Booster, Schild, Reparatur und Waffenkühler
- [x] Sieben Schiffsattribute mit 10 Stufen zu je 3 Punkten, dauerhaft durch Drops oder Kauf; Schaden nur über Waffenstufe
- [x] Drops alle 10–20 s: Attribut-Upgrades, Waffen-Upgrades, Reflexionsschild, dauerhafte Wingmen, Waffen
- [x] Waffen: Stufen 1–10 durch Verschmelzen zweier gleicher, Teilen, Fusion, Dreifach-Fusion, Zerlegen
- [x] Zehn Basiswaffen einschließlich Wellenlauf, Raketenwerfer und Suchdrohnen; 36 Zweier- und 84 Dreifach-Fusionen (35 von Hand festgelegt, 85 nach Regeln erzeugt)
- [x] Waffen-Upgrades Feuerrate und Krit: einsammeln, in ein einzelnes Waffenexemplar einbauen (höchstens 10 je Art), wieder ausbauen
- [x] Inventar als Raster mit Waffen-Icons; Ziehen und Ablegen für Ausrüsten, Verschmelzen, Fusion, Upgrade-Einbau, Tauschen und Ablegen; Detailfeld mit Knöpfen; am Touchscreen gedrückt halten
- [x] Jeder Waffenplatz feuert eigenständig; alle Waffen feuern aus der Bugmündung; Co-Pilot-Waffe zielt selbst; Waffen im Flug einzeln schaltbar
- [x] Eigene Farbe je Basiswaffe und handdefinierter Fusion, Geschossform nach enthaltenen Basiswaffen
- [x] Hitze je Schuss (Geschossart × Fusionsfaktor × Schussfrequenz × Geschosse pro Schuss) mit Überhitzung, Waffenkühler je Platz
- [x] Flugverhalten ohne Zurückfedern
- [x] Spielstand in localStorage mit Export/Import; alte Spielstände (v1, v2) und alte Feuerrate-/Krit-Attributpunkte werden umgerechnet
- [x] Lokaler Server `serve.ps1`, private gehostete Seite

## Geprüft
- [x] Selbsttest der Inventar-Regeln (`?selftest=1`): 17 Prüfungen bestanden
- [x] Alle drei Missionen laufen in der Zeitraffer-Simulation fehlerfrei bis zum Sieg, auch mit Zusatzgeräten, Waffenkühlern, Co-Pilot und Corsair
- [x] Mission 1 mit der Standardpistole ohne Unverwundbarkeit bestanden (Simulation weicht nicht aus)
- [x] Werkstatt, Hangar, Testgelände und Missionsende als Bild geprüft

## Noch zu prüfen (von Hand)
- [ ] Auf echtem Smartphone: Touch, Leistung mit Bloom, Lesbarkeit der Waffenschalter
- [ ] Käufe und Knöpfe in Hangar und Werkstatt durchklicken (Zusatzgeräte, Waffenkühler, Verschmelzen, Teilen, Fusion, Zerlegen)
- [ ] Skills von Aegis, Phantom und Corsair im Spiel
- [ ] Export/Import zwischen zwei Geräten
- [ ] Umrechnung eines echten alten Spielstands
- [ ] Spielgefühl: Trägheit, Schwierigkeit, Hitze- und Energiebilanz – alle Zahlen sind ungespielte Schätzungen

## Offen (Entscheidungen, siehe SPIELDEFINITION.md)
- [ ] Neuer, noch nicht vergebener Name für das Spiel; danach alles umbenennen
- [ ] Grafik beeindruckender machen: Umfang und Auswahl der Effekte (Entwurf durch den VFX-Agenten)
- [ ] Waffen-Upgrades auch kaufbar? Weitere Arten neben Feuerrate und Krit?
- [ ] Namen und Wirkungen der vorgeschlagenen Fusionen festlegen
- [ ] Zusatzplätze fest (Grundwirkung, dann Spezialisierung) oder je Platz frei wählbar?
- [ ] Weitere Plätze: Energiespeicher, Zielcomputer, Skill-Modul, Frachtraum
- [ ] Eigene Crafting-Materialien statt nur Credits
- [ ] Balancing von Wirtschaft und Schwierigkeit

## Später
- [ ] Wingmen mit eigenen, aufrüstbaren Schiffen
- [ ] Mehr Schiffe mit unterschiedlicher Basisausstattung
- [ ] Weitere Level, Bosse, Gegnertypen
- [ ] Sound, Cloud-Spielstände
- [ ] Bei Leistungsproblemen auf Handys: Rendering auf WebGL (z. B. PixiJS) umstellen

## Entwicklerhilfe
Parameter in der Adresszeile (nur lokal; sobald einer gesetzt ist, wird nicht gespeichert):
`?test=0` Mission 1 starten · `?test=test` Testgelände · `?ship=aegis` · `?mods=laser,streu:2` ·
`?co=photon` · `?eq=boost:2,gen:1` · `?wcool=1` · `?credits=9999` · `?view=werkstatt` ·
`?grant=wing,cool` · `?sim=60&god=1` Zeitraffer · `?selftest=1`
