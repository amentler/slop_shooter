# Starfall Protocol – Entwicklungsplan

## Ziel
Ein vertikaler Scroll-Shooter als responsive Website für Smartphone, Tablet und PC. Eine fortlaufende Kampagne mit dauerhaftem Fortschritt, wiederholbaren Missionen und einem eigenen Endboss pro Level.

## Erste spielbare Version
- [x] Responsive Oberfläche mit Kampagnenauswahl, Hangar und Werkstatt
- [x] Vertikal scrollendes Spielfeld mit Canvas, Gegnerwellen, Projektilen, Kollisionen, Schadensanzeige und Explosionen
- [x] Touch-Steuerung durch Ziehen, PC-Steuerung per WASD/Pfeiltasten; automatisches Feuer
- [x] Hüllen- und Schildanzeige, Spezialfähigkeit mit Abklingzeit, Pause und Neustart
- [x] Drei fest konzipierte Level mit ansteigender Schwierigkeit, jeweils eigenen Gegnerwellen und Endbossen:
  1. Trümmerfeld – Goliath (schwerer Kreuzer mit Streufeuer)
  2. Ionen-Nebel – Hydra (schneller Kommandant mit Zielprojektilen)
  3. Zitadelle – Leviathan (mehrphasiger Boss mit Sperrfeuer)
- [x] Drei unterscheidbare Schiffe:
  - Vanguard – ausgewogener Jäger, Nova-Salve
  - Aegis – gepanzerter Kreuzer, Schutzimpuls
  - Phantom – schneller Abfangjäger, Phasenmodus
- [x] Acht aufwertbare Attribute pro Schiff: Schaden, Feuerrate, Hülle, Schild, Geschwindigkeit, kritische Trefferchance, Schildregeneration und Skill-Abklingzeit
- [x] Mehrstufige permanente Upgrades mit Credits; zusätzliche Schiffe kaufbar
- [x] Credits für besiegte Gegner und erfolgreiche Missionen
- [x] Lineare Kampagnenfreischaltung, absolvierte Level erneut spielbar
- [x] Automatisches Speichern zwischen Leveln und nach Käufen; Verlust einer Mission setzt permanenten Fortschritt nicht zurück
- [x] Lokaler Spielstand im Browser (localStorage), zusätzlich JSON-Export/Import zum Gerätewechsel
- [x] Originale Sci-Fi-Grafik im Neon-Vektor-Stil mit Bloom, Raumschiff-Silhouetten, Parallax-Sternfelder und Effekte

## Waffensystem (umgesetzt, Werte vorläufig)
- [x] Waffenplätze: jeder Platz trägt eine eigenständig feuernde Waffe; Platzzahl je Schiff (Phantom 2, Vanguard 3, Aegis 5; Maximum 5, SP.MAX_SLOTS)
- [x] Basiswaffen, einzeln nutzbar: Pistole (Standard), Schnellfeuer-Kanone, Gewehrlauf, Streulauf, Laser-Fokus, Energieblase, Flammen-Munition
- [x] Fusion (Crafting) für alle 15 Zweierkombinationen:
  - Kanone + Gewehr = Sturmgewehr · Kanone + Streulauf = Flak-Batterie · Kanone + Laser = Pulslaser
  - Kanone + Flammen = Brandgeschosse · Kanone + Energieblase = Plasma-Repetierer
  - Gewehr + Streulauf = Splitterlauf · Gewehr + Laser = Railgun · Gewehr + Flammen = Thermallanze · Gewehr + Energieblase = Ionenlanze
  - Streulauf + Laser = Breitbandstrahl · Streulauf + Flammen = Feuersturm · Streulauf + Energieblase = Plasmaschrot
  - Laser + Flammen = Hitzestrahl · Laser + Energieblase = Photonengeschoss · Flammen + Energieblase = Explosivgeschosse
- [x] Dreifach-Fusion für alle 20 Dreierkombinationen: eine Zweier-Fusion + das fehlende dritte Basismodul, jeder Weg führt zum selben Ergebnis (z. B. Photonengeschoss + Streulauf = Photonenfächer, Photonengeschoss + Kanone = Photonenbombe)
- [x] Waffen in 3 Stufen aufwertbar
- [x] Hitze: jede aktive Waffe heizt auf (Pistole 5, Basis 9, Fusion 12, Dreifach 15 pro s), Schiff kühlt (Vanguard 14, Aegis 22, Phantom 11 pro s); bei 100 % gesperrt bis 40 %
- [x] Waffen im Flug einzeln ein-/ausschaltbar (Schaltflächen unten links, Tasten 1–5)
- [x] Testgelände im Hauptmenü: alle Waffen frei wählbar, Drops auslösbar, nichts wird gespeichert

## Upgrades im Flug (umgesetzt, Werte vorläufig)
- [x] Drops alle 10–20 s (SP.DROP_EVERY): Feuerrate, Krit, Tempo, Skill-Abklingzeit, Schild, Kühlung, Wingman, Reflexionsschild
- [x] Attribut-Drops erhöhen das Attribut des geflogenen Schiffs dauerhaft um 1 Punkt (10 Stufen zu je 3 Punkten); im Hangar ist je eine ganze Stufe kaufbar
- [x] Wingman (max. 4) und Reflexionsschild (8 s) gelten nur für die laufende Mission
- [x] Neues Attribut Kühlung; leicht träges Flugverhalten mit Schräglage; Gegner und Bosse entschärft (Drohnen fallen mit einem Schuss)
- [ ] Offen: Drops auch für Schaden, Hülle und Schildregeneration? Sollen Wingmen dauerhaft werden?
- [ ] Kombinationen, Namen und Wirkungen gemeinsam festlegen (Daten in js/data.js, SP.MODULES)
- [ ] Offen: Sollen Fusionen die Ausgangsmodule verbrauchen? Eigene Crafting-Materialien statt nur Credits?

## Technische Umsetzung
- [x] HTML, CSS und JavaScript ohne externe Laufzeitabhängigkeiten
- [x] Logik und Daten für Level, Bosse, Schiffe, Fähigkeiten und Upgrades so strukturieren, dass weitere Inhalte einfach ergänzt werden können (js/data.js)
- [ ] Browser- und Mobilansicht prüfen, Leistung und Touch-Bedienung testen (bisher nur Headless-Edge am PC; echtes Smartphone fehlt)
- [ ] Speichern/Laden, Upgradekäufe, Sonderfähigkeiten, Missionsausgänge und Freischaltungen prüfen (Missionen und Nova-Salve simuliert; Käufe, Export/Import, Aegis-/Phantom-Skill noch von Hand testen)
- [ ] Private Website bereitstellen und Link teilen

## Späterer Ausbau
- [ ] Weitere Level, Bosse und Gegnertypen
- [ ] Weitere Schiffe und individuelle Skills, zusätzliche Attribute und Upgrade-Pfade
- [ ] Balancing der Wirtschaft, Schwierigkeit und Fortschrittskurve
- [ ] Optional geräteübergreifende Cloud-Spielstände und Sound
- [ ] Falls die Leistung auf Handys nicht reicht: Rendering auf WebGL (z. B. PixiJS) umstellen

## Aktueller Stand
- [x] Projektordner C:\Users\ament\Starfall-Protocol angelegt
- [x] Private Sites-Registrierung "Starfall Protocol" angelegt (noch zu veröffentlichen)
- [x] Erste spielbare Version implementiert: index.html, css/style.css, js/ (data, save, game, ui, main)
- [x] Alle drei Missionen per Zeitraffer-Simulation in Edge fehlerfrei bis zum Sieg durchgelaufen
- [ ] Hosting-Werkzeug prüfen (Node.js war im PATH nicht verfügbar)

Entwicklerhilfe: index.html?test=0&mods=laser,streu startet Mission 1 mit Testmodulen (ohne zu speichern); zusätzlich &sim=60&god=1 für Zeitraffer.

Die Schiffsnamen, Bossnamen, Attribute, Modulwerte und Preise sind vorläufige Umsetzungsvorschläge.
