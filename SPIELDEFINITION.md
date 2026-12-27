# Blastageddon – Spieldefinition

Diese Datei hält alle Anforderungen und Entscheidungen fest, damit das Spiel eindeutig definiert ist.
Sie beschreibt den Soll-Zustand. Was geprüft, in Arbeit und noch zu tun ist, steht in `TODO.md`; dort steht auch die Sammelliste der offenen Punkte.

Kennzeichnung:
- **[A]** Anforderung des Auftraggebers
- **[V]** Vorschlag oder Annahme der Umsetzung – gilt, bis der Auftraggeber sie ändert (vor allem Zahlenwerte und Namen)
- **[O]** offen, noch zu entscheiden

Umsetzungsstand: **Gebaut** heißt, dass es im Code steht (geprüft am 23.12.2026). **Entworfen** heißt, dass es nur in einer Konzeptdatei steht. Aussagen ohne diesen Hinweis sind gebaut oder reine Vorgaben; wo der Code von einer Anforderung abweicht, steht es dabei.

Konzeptdateien vertiefen einzelne Bereiche. Diese Datei verweist auf sie, statt ihren Inhalt zu wiederholen. Alles, was dort steht, ist [V], solange es hier nicht als [A] geführt wird. Widerspricht ein Konzept dieser Datei, gilt diese Datei.

| Datei | Inhalt | Aufgabenliste |
|---|---|---|
| `WAFFEN.md` | Mechanik der Waffen: Bauplan, Kombinieren, Zerlegen, Rezepte, Superwaffen | W1–W6 |
| `CRAFTING.md` | Inhalt des Crafting-Baums: Grundbausteine, Kombinationstafeln, Zustände, Reaktionen, Anfälligkeiten | C1–C6 |
| `WERKSTATT.md` | Werkstatt als Dock, Waffenlayouts und Fassungen der 20 Schiffe, Ausrüstung als Gegenstände | W1–W7 |
| `WIRTSCHAFT.md` | Einnahmen, Preise, Kaufkraft, Gegnerstärke je Mission | W1–W5 |
| `SCHIFFE.md` | Grundwerte, Skills, Freischaltung und Silhouetten der 20 Schiffe | S1–S3 |
| `GEGNER.md` | Gestalt, Waffen und Beute der Gegner und Bosse (gebaut, Abschnitt 8); 15 normale Gegnertypen, Gruppen und Formationen, 5 Zwischengegner | G1–G6 |
| `BALANCE.md` | Messverfahren, Messwerte und Begründung der gebauten Spielwerte | – |
| `VFX.md` | Effekte, Flächen und Texturen, Leistungsregeln | 1–10 |
| `UIUX.md` | Befunde und Zielbild der Oberfläche; für die Werkstatt durch `WERKSTATT.md`, Abschnitt 7.3, ersetzt | A1–A6 |
| `ENDLOS.md` | Endlosmodus: Lauf, Etappengenerator, Steigerung, Wirtschaft, Laufstand | END-1–END-8 |
| `ARCHITEKTUR.md` | Aufbau des Codes, Regeln, Prüfregeln, Arbeit in Arbeitskopien | R0–R7 |

Die Kürzel W1 bis W6 kommen in drei Dateien vor. Deshalb wird immer die Datei mitgenannt, zum Beispiel „WERKSTATT W4".

`QM.md` ist kein Konzept, sondern der Bericht der Qualitätssicherung (Runde 1).

[V] Alle Zahlenwerte sollen als Daten vorliegen und ohne Eingriff in die Spiellogik änderbar sein. Die meisten stehen in `js/data/`; einige stehen noch im Programmcode (Skills, Wingmen, Abläufe der Bosse, Flugverhalten – siehe `ARCHITEKTUR.md`, Aufgabe R5).

---

## 1. Grundkonzept

- [A] Vertikaler Scroll-Shooter als responsive Website für Smartphone, Tablet und PC.
- [A] Es ist ein Handyspiel: Oberflächen werden zuerst für das Hochformat am Handy entworfen.
- [A] Fortlaufende Kampagne mit dauerhaftem Fortschritt, wiederholbaren Missionen und einem eigenen Endboss je Mission.
- [A] Alles Gefundene bleibt immer erhalten: Waffen, Upgrades, Attributpunkte, Wingmen und Credits, auch nach Niederlage, Abbruch, Neustart und Schließen der Seite. Nach einem Sieg wird auch gutgeschrieben, was noch im Bild ist. Die Abrechnung nennt nach Sieg und Niederlage alles Gefundene.
- [A] Der Tech- und Crafting-Baum ist groß.
- [A] Das ganze Spiel in etwa 1–2 Stunden durchzuspielen ist völlig in Ordnung. Der Spieler hat ständig das Gefühl voranzukommen; langsame Schinderei gibt es nicht. Ältere Richtwerte, die dem widersprechen, sind überholt und werden vom Balancing angepasst.
- [A] Läuft lokal (`localhost`) und als private gehostete Seite.
- [A] Das Spiel heißt vorerst **Blastageddon**. Der Name kann sich wieder ändern (frühere Namen: Starfall Protocol, Vektorglut).
- [V] Der Name steht in `js/data/meta.js` und gleichlautend im festen Seitentitel von `index.html`; Schriftzug und Name der Exportdatei leiten sich davon ab. Projektordner und Speicherschlüssel behalten frühere Namen. Jeder alte Spielstand, Exporttext und jede alte Exportdatei lädt weiter.
- [V] Der Schriftzug auf dem Startbildschirm steht in zwei Zeilen (BLASTA / GEDDON) aus Neonbuchstaben, die eine Explosion in Splitter reißt: ein kurzer Auftritt beim Laden der Seite, danach ein ruhiges Bild.
- [O] Verfügbarkeit des Namens (Websuche, Läden, Markenregister) ist nicht geprüft.

## 2. Technik

- [A] HTML, CSS und JavaScript ohne externe Laufzeitabhängigkeiten.
- [A] Level, Bosse, Schiffe, Fähigkeiten, Waffen und Upgrades sind als Daten strukturiert, damit Inhalte leicht ergänzt werden können.
- [V] Eigene Canvas-2D-Engine. Falls die Leistung auf Handys nicht reicht, wird das Zeichnen auf WebGL (z. B. PixiJS) umgestellt.
- [V] Kein Build-Schritt. Das Spiel läuft vom Server und direkt aus der Datei (`file://`).
- [V] Lokaler Webserver `serve.ps1` (reines PowerShell), weil weder Node.js noch Python installiert sind.
- [A] Spielstand im Browser (`localStorage`), automatisch gespeichert; zusätzlich Export und Import als Text oder Datei für den Gerätewechsel. Beide Fassungen enthalten zusätzlich die letzten Versuche (höchstens 20 und 60 000 Zeichen), damit wir das Austarieren am echten Spiel prüfen können.
- [V] Das Spiel schreibt jeden Versuch still mit: Mission, Etappe, Ausgang, Dauer, Schiff und Ausrüstung, Treffer mit Verursachern, Überhitzung, Energie, Bosskampf, Geld. Nur örtlich, getrennt vom Spielstand, ohne Uhrzeit und Angaben zur Person; gesendet wird nichts.
- [V] Spielstände älterer Fassungen werden beim Laden und beim Import umgerechnet. Der Speicherort aus der Zeit vor der Umbenennung wird weiter gelesen.
- [V] Ein unlesbarer Spielstand wird aufgehoben, bevor ein neuer entsteht; das Menü „Optionen" weist darauf hin.
- [V] Kennungen, die in Spielständen stehen (Waffen, Schiffe, Missionen, Attribute), werden nie umbenannt. Entfällt etwas, wird es beim Laden umgewandelt.

## 3. Grafik, Ton und Bedienung

### Grafik

- [A] Neon-Vektor-Look mit Bloom-Effekt, angelehnt an die Anmutung von „Radiant", aber glatter. Eigene Formen, kein Nachbau.
- [A] Die Grafik besteht nicht nur aus Strichen, sondern auch aus Flächen mit einfachen Texturen, etwa bei Meteoriten und größeren Raumschiffen.
- [A] Effekte sind deutlich spektakulärer, mit Partikeln und Explosionen.
- [V] Gebaut sind VFX-Aufgaben 1 und 2: Partikelsystem, Rauch, Ringe, gestufte Explosionen, Brand, Treffer- und Waffenwirkung, Mündungsfeuer, Bildblitz und Treffer-Stopp, dazu texturiertes Gelände.
- [V] Entworfen sind die Aufgaben 3 bis 10, darunter gefüllte Schiffe, Gegner und Bosse, Kulissen je Mission, Boss-Auftritt und Boss-Ende sowie der sichtbare Schiffszustand (`VFX.md`, Abschnitt 5).
- [A] Jede Mission hat einen eigenen Hintergrund mit eigener Farbe und eigener Kulisse, etwa Nebel oder ein Planet.
- [A] Maßstab ist der Hintergrund von Mission 1: ruhig, natürlich, räumlich. Mission 3 zeigt eine glaubhafte Planetenoberfläche, Mission 5 einen stillen, gedämpften Nebel. Dunkles ist wirklich schwarz und Lichtquellen leuchten; über keinem Hintergrund liegt ein grauer Schleier.
- [A] Hinter Menü, Kampagne und Hangar steht die Welt der nächsten offenen Mission als ruhiges, dunkles Bild; im Dock sieht man sie durch das Hallentor. Text bleibt überall gut lesbar.
- [V] Die zehn Welten, ihr Verlauf über Mission und Etappe und das Umschlagen beim Boss stehen in `HINTERGRUENDE.md`. Gebaut sind die Welten der Missionen 1 bis 8 (Ringfriedhof, Gewitterdom, Rostland, Geknackter Planet, Im Leib, Das Loch, Polarlichtsee, Dämmerungsgrenze).
- [V] Jedes Gegnergeschoss trägt einen schmalen dunklen Saum. Seine Farbe hat gegen den Saum mindestens 4,5 : 1 Kontrast, gegen die Kulisse mindestens 3 : 1 in der Spielfeldmitte und 2 : 1 am Rand und oben (ausgenommen Sterne und feine Linien unter 2 Einheiten).
- [V] Die Welten zeigen sich deutlich: helle, satte Nebel mit klaren Kanten, Schleier in mehreren Tiefen, Blitze ohne Flackern, Wolken leuchten bei großen Explosionen mit, beim Boss schlägt die Stimmung um. Der Vordergrund bleibt immer davor.
- [V] Jede Welt hat eine eigene Grundfarbe, die auch verkleinert sofort zu erkennen ist: 1 Eisblau, 2 Violett mit Türkis, 3 dunkles Karmin mit Lichtflächen in Rubin. Gold ist der Beute vorbehalten und kommt in keiner Welt vor.
- [A] Jedes Gegnergeschoss, das das eigene Schiff berührt, zerplatzt sichtbar dort, auch in der Schonzeit nach einem Treffer, am Schild und als Streifschuss (dann ohne Schaden). Kleine Waffen der Gegner durchdringen das Schiff nie. Nur schwere dürfen das: Railgun, Strahlen und Stoßwellen, mit deutlichem Einschlag. [A] Eigene Waffen durchschlagen Gegner unverändert.
- [V] Was Schaden macht oder blockiert, hat eine helle Kante auf der Kollisionsgrenze. Kulisse hat keine helle Kante. Gegnergeschosse liegen zuoberst und bleiben immer lesbar.
- [V] Alles wird im Browser gezeichnet; es gibt keine Bilddateien.
- [V] Bloom ist abschaltbar. Kein Effekt hängt vom Bloom ab. Es gibt drei Qualitätsstufen der Effekte; die selbsttätige Wahl der Stufe ist entworfen (`VFX.md`, Aufgabe 6).

Das Aussehen der Waffen steht in Abschnitt 8.

### Ton und Musik

[V] Ton und Musik sind gebaut (`js/audio.js`, `js/audio/`). Die Musik soll rockig und mitreißend sein [A].

- [V] Alle Klänge und die Musik entstehen im Browser; es gibt keine Audiodateien.
- [V] Es gibt Klänge für Schüsse (je Waffenart verschieden), Treffer, Explosionen, Schild und Hülle, Überhitzung, Energiemangel, Skill und geladene Waffe, Einsammeln, Boss-Warnung, Sieg und Niederlage sowie für Menü und Werkstatt.
- [V] Die Musik besteht aus eigenen Stücken: „Nachtschicht“ in Menü, Hangar, Werkstatt und Schießstand, „Zündung“, „Schwerkraft“ und „Überschall“ in den Missionen, „Kernschmelze“ im Bosskampf, dazu eine Fanfare bei Sieg und eine bei Niederlage. Welche Mission welches Stück hat, steht als Liste in `js/audio/stuecke.js` (M7 bis M10 vorgemerkt).
- [A] Im Menü ist die Musik ruhig: clean gespielte Gitarre, Fläche, viel Raum, kaum Schlagzeug, deutlich leiser als in der Mission.
- [A] In der Mission wird die Musik aggressiver, je mehr los ist, besonders beim Endgegner.
- [V] Mission, vier Stufen nach Zahl und Gewicht der sichtbaren Gegner, Geschossen und Strahlen: Bass, Fläche und wenig Schlagzeug; dazu gedämpfte Gitarren; volle Riffs und Lead; harte Riffs mit Doppelbassdrum. Ein Wächter am Etappenende hält mindestens die dritte Stufe, angeschlagen die vierte.
- [V] Hinauf geht es schnell, mit kurzem Fill am nächsten Takt; hinunter langsam und je Mal eine Stufe. Schwankende Gegnerzahlen lassen die Stufe stehen.
- [V] Boss: ein Takt Spannung mit Stille, dann ein Einschlag. Mit jeder Phase wird das Stück härter, im letzten Lebensviertel schneller und höher; zurück geht es nie. Der Sieg endet mit Schlussakkord und Fanfare.
- [V] In der Station zwischen zwei Etappen spielt die ruhige Fassung des Missionsstücks.
- [V] Die Lautstärke steigt von Stufe zu Stufe nur mäßig. Große Explosionen, Treffer am eigenen Schiff und Warnungen senken die Musik kurz ab.
- [V] Die Stücke werden beim Spielen in kleinen Schritten vorausgerechnet. Das darf das Spiel nicht stocken lassen; bis ein Stück bereit ist, läuft das Spiel ohne Musik.
- [V] Effekte und Musik sind getrennt in den Stufen aus, leise, mittel und laut einstellbar (Menü „Optionen").
- [V] Der Ton startet mit der ersten Eingabe. In der Pause hält die Musik an. Ohne Web Audio läuft das Spiel stumm weiter.
- [O] Der Auftraggeber muss Effekte und Musik anhören und bestätigen (Vorhörlauf mit `?audiotest=1`).

### Steuerung

- [A] Ziehen per Touch, WASD oder Pfeiltasten am PC, automatisches Feuer. Aufladende Waffen werden von Hand ausgelöst (Abschnitt 8, „Superwaffen").
- [A] Steuern und Auslösen gehen gleichzeitig mit zwei Händen: Ein Finger zieht das Schiff, ein anderer bedient Waffenknöpfe, Skill und Pause, ohne dass der erste loslassen muss.
- [V] Es steuert der Finger, der zuerst auf dem Spielfeld lag. Hebt er ab, übernimmt ein anderer dort liegender Finger ohne Sprung. Ein Finger, der auf einem Knopf beginnt, steuert nie.
- [V] Knöpfe im Flug lösen beim Aufsetzen aus, genau einmal je Berührung, und leuchten dabei auf. Das Auslösen einer aufgeladenen Waffe vibriert kurz, wo das Gerät es kann.
- [A] Alle Knöpfe im Flug (Waffen, Co-Pilot, Skill) liegen zusammen als ein bündiger Block in einer unteren Ecke, üblich links; die andere Hand steuert. Unter Optionen, auch in der Pause, tauscht „Ich steuere mit: rechts / links“ die Seite. Keine Einstellung teilt den Block. [V] Der Skill ist der größte Knopf und sitzt in der Ecke. Bis vier Knöpfe stehen in einer Reihe, mehr in zwei; die Zahlen laufen immer von links nach rechts. [A] Die Waffenknöpfe ändern ihr Aussehen nicht einfach so: Kann man eine Waffe benutzen, ist ihr Knopf ganz normal zu 80 % sichtbar, auch mit dem Schiff darunter; voll geladen leuchtet er nur. Durchsichtiger wird er nur, wenn die Waffe gerade nicht geht: Sie lädt noch, ist überhitzt, durch einen Treffer oder eine Gegnerfähigkeit lahmgelegt oder sonst abgeschaltet (26.12.2026, gebaut). Fundmeldungen stehen über dem Block. Bestehende Spielstände beginnen einmalig mit „rechts“, danach gilt die eigene Wahl.
- [A] Flugverhalten leicht träge, „minimal wie ein echtes Flugzeug": leichte Beschleunigung, leichtes Abbremsen, dezente Schräglage in der Kurve.
- [A] Treffer am eigenen Schiff sollen spürbar sein: wegstoßen, kurz betäuben, ab und zu eine Waffe 2 s ausfallen lassen, dazu ein wuchtiger Ton statt „Piep“. [V] Gebaut, gestaffelt nach Schwere: Stoß ab 2,5 %, Betäubung 0,15 bis 0,42 s ab 5 %, Waffenausfall frühestens alle 7 s; Stufe 1 ohne Betäubung, Stufe 2 milder. Mehrere Sperren zählen nie zusammen, es gilt die längere (`SP.IMPACT`, `BALANCE.md` 23).
- [A] Das Schiff bewegt sich etwas weiter als der Daumen, rund 1,7-mal (`SP.FINGER` 1,72, am 26.12.2026 in zwei Schritten von 1,3 angehoben), damit man den Daumen nicht über den ganzen Bildschirm ziehen muss. Schneller als sonst erlaubt wird das Schiff dadurch nicht (25.12.2026).
- [A] Rückmeldung nach fünf Flügen in Mission 1 bis 3 (25.12.2026): „Fühlte sich aber gut an, auch wenn ich durchmarschiert bin.“ Das Schiff fliegt noch etwas zu schnell (gesenkt, siehe unten).
- [A] Manche Bossangriffe und Gegner sollen deutlich mehr Wirkung haben als bloßen Schaden: Betäubung, Waffen fallen kurz aus, das Schiff wird langsamer und Ähnliches (25.12.2026, gebaut, Liste in `GEGNER.md` 8.5). Der Bildschirm wackelt bei Treffern leicht, das darf häufiger vorkommen, bei harten stärker. Ein harter Treffer klingt nacheinander nach: „Bumm“, 2 Sekunden fast still, dann 4 bis 5 Sekunden ein Piepen wie bei einem Tinnitus (Dauer vom 27.12.2026). Danach läuft alles 1 bis 2 Sekunden etwas langsamer, wie in Zeitlupe, höchstens alle 30 Sekunden und höchstens zweimal je Bosskampf.
- [V] Bestimmte Angriffe betäuben, verlangsamen, legen alle Waffen lahm, schließen den Schild kurz oder ziehen das Schiff heran, immer mit eigenem Zeichen vorher. Nie zwei Wirkungen zugleich, danach 5 s Schutz. Ein Energieausfall beendet jede Wirkung.
- [A] Mit dem Daumen fliegt das Schiff nie schneller als mit der Tastatur (26.12.2026). [V] Beide lesen dieselbe Grenze, das 1,4-Fache des Schiffstempos (`SP.ZIEHEN`, vorher 1,5 beim Ziehen). Kleine Bewegungen folgen dem Finger unverändert direkt, nur weite, schnelle Sprünge dauern etwas länger.
- [A] Kein Gummiband: Beim Abbremsen wird das Schiff nie zurückgezogen. Es rollt aus und bleibt stehen, wo es zum Stillstand kommt.
- [V] Tasten: Leertaste = Skill, 1–5 = Waffenknöpfe von links nach rechts, 6 = Waffe des Co-Piloten, P oder Esc = Pause.

### Anzeigen im Flug

- [A] Der Bereich mit den Einstellungen heißt „Optionen". [V] Reihenfolge: Ton, Grafik, Steuerung, danach der Abschnitt „Spielstand" (Kopieren, Importieren, Löschen), ganz unten der Entwicklermodus. Löschen ist zugeklappt und fragt nach. In der Pause sind Ton, Grafik und Steuerung ebenfalls erreichbar.
- [A] Anzeige von Hülle und Schild, Skill mit Abklingzeit, Pause und Neustart.
- [A] Unten liegen bis zu fünf große runde Waffenknöpfe.
- [V] Ein Knopf schaltet eine normale Waffe ein oder aus und löst eine geladene Superwaffe aus. Er zeigt Icon, Ladestand und Schussrichtung; die Knöpfe stehen in der Reihenfolge der Waffenplätze. Schiffe ohne Skill haben keinen Skill-Knopf.
- [V] Weitere Anzeigen: Hitze, Energie, Credits, Bossleben, Schadenszahlen.
- [A] Vor jedem der vier Balken oben links steht ein eindeutiges Zeichen in Balkenfarbe: Herz (Leben), Schild, Flamme (Hitze), Blitz (Energie). Dieselben Zeichen und Farben gelten in Werkstatt, Hangar und an den Geräten. Leben und Schild sind kräftiger als Hitze und Energie.
- [A] Energie ist zurückgenommen, solange reichlich da ist, und wird unter 60 % deutlich. Hitze ab 80 % („Heiß“) und Energie ab 20 % („Energie knapp“) pulsieren ruhig mit Wort am Balken; danach „Überhitzt“ und „Energie leer“. Farbe ist nie das einzige Merkmal.
- [A] Überhitzt zeigen die Knöpfe der pausierenden Waffen eine Flamme.
- [A] Beim ersten Flug stehen kurz die Namen neben den Balken ([V] 9 Sekunden, einmal je Spielstand); die Pause erklärt alle vier.
- [O] Ein Schiff mit fünf Waffenplätzen und Co-Pilot (heute die Aegis) hat sechs Waffen und damit sechs Knöpfe. Das widerspricht der Höchstzahl von fünf. Zu entscheiden: Bekommt die Waffe des Co-Piloten keinen Knopf, oder gilt die Höchstzahl nur für die eigenen Waffen?

## 4. Kampagne und Gegner

- [A] Die Kampagne hat elf Missionen mit steigender Schwierigkeit (gebaut am 25.12.2026). Sie werden der Reihe nach freigeschaltet und sind wiederholbar.
- [A] In Mission 1 muss es möglich sein, alle Gegner beim ersten Vorbeiflug abzuschießen. Mit den neuen Startwaffen passen Menge und Leben der Gegner. Die Gegner in Mission 1 und in der ersten Etappe von Mission 2 sollen aber deutlich häufiger feuern, alle außer den Kamikazefliegern, statt nur zu fliegen und auf den Abschuss zu warten. Auch der Endgegner feuert etwas häufiger (26.12.2026, gebaut).
- [A] Die Gegner sollen insgesamt mehr schießen, und die Startwaffe („Blaster“) soll schon in der ersten Ausbaustufe deutlich schneller feuern. Die Startausrüstung darf dafür auch eine andere und stärker sein, denn der Kampf gegen Goliath dauerte ohnehin zu lange (26.12.2026, gebaut). Bleibt es bei der Energieblase, steigt nur der Startwert der Feuerrate, die Höchststufe bleibt. Rund 50 s für Goliath sind in Ordnung, über eine Minute ist zu lang. Er selbst braucht am 26.12.2026 zwei Minuten (132 s laut Flugbericht, 79 % Treffer, nur 1,1 Schüsse/s). [V] Die Kampfzeit in Mission 1 wird mit der reinen Startausrüstung und dieser Trefferquote gemessen, nicht mit passender Ausrüstung.
- [A] Entscheidung vom 26.12.2026: Das erste Level schafft man immer. Die Startausrüstung macht schon Spaß: ein Dauerfeuer und ein Skillshot zum Aufladen, zum Beispiel Schnellschuss und Kanone. Mission 1 wird darauf ausgerichtet und immer mit genau dieser Ausrüstung getestet (gebaut; ersetzt den Start mit der Energieblase und die Angaben zu ihrer Feuerrate).
- [A] Die Kanone bekommt keine neue Bedienung: Sie wird über ihren vorhandenen Waffenknopf angezeigt und ausgelöst, kein Tippen aufs Spielfeld (26.12.2026, gebaut). [V] Startwaffen sind Rapid Fire und Cannon; die Kanone lädt von selbst.
- [A] Goliath bringt häufiger Treibstofffässer hervor. Man hat 4 Sekunden, sie an ihm abzuschießen, was ihm schadet und den Kampf verkürzt. Sonst lässt er sie auf den Spieler fallen (26.12.2026, gebaut).
- [A] Der Dreifachschuss in Wellen soll nicht so lange angekündigt werden (26.12.2026, gebaut). Gemeint ist Goliaths Wellenkanone (Forge Blow). Sie soll dreimal schießen: links Mitte rechts, rechts Mitte links, links Mitte rechts.
- [A] Goliath hat keine Schwäche gegen die Kanone mehr, damit war er zu leicht (26.12.2026, gebaut).
- [A] Schießt Goliath seine Wellenkanone nur in eine Richtung (Phase 1), kommen sechs Wellen hintereinander statt einer. Seine dicke Kanone macht 35 % mehr Schaden (26.12.2026, gebaut).
- [A] Mission 1: Die Gegner schießen ein klein wenig öfter (rund 10 %), ihre Treffer schaden etwas mehr (rund 12 %), ein Zusammenstoß kostet insgesamt 35 % mehr (26.12.2026, gebaut).
- [A] In Mission 1 nur einen Rohstoff wie Licht zu finden, fühlt sich nutzlos an (26.12.2026). [V] Vor Goliath findet man sicher mindestens eine sofort nutzbare Waffe, und Rohstoffe sagen beim Einsammeln, wofür sie gut sind. Automatisch eingebaut wird nur, was allein brauchbar ist, nie ein Rohstoff (gebaut).
- [V] Reihenfolge und Endgegner: 1 Trümmerfeld (Goliath), 2 Ionennebel (Hydra), 3 Schlafende Riesen (Schleichflug, ohne Boss), 4 Zitadelle (Leviathan), 5 Leihflug „Five Shots“ (Fenris), 6 Minengürtel (Nyx als Zwischengegner, Arachne), 7 Kernschmelze (Janus), 8 Schlund (Erebos, umschaltbar auf Nyx), 9 Spiegelbild (Narziss), 10 Echo (Matriarchin), 11 Herzwerk (Kronos). Trägerschiff, Spiegelmeer, Zwielicht und Treibjagd sind Zusatzeinsätze.
- [A] Seit dem 27.12.2026 sind die letzten beiden Level getauscht: Mission 10 ist das Herzwerk (Kronos), Mission 11 Echo (Matriarch). Echo ist das Finale, danach kommen Rückblick und Zusatzeinsätze. [V] Lohn und Beutestufe gehören zum Platz in der Kampagne, die Stärke der Gegner zur Mission. Ältere Punkte nennen noch die frühere Reihenfolge.
- [A] Die Gegner zwischendurch im Herzwerk sollen keine Opfer mehr sein (27.12.2026). [V] Sie haben mehr Leben statt mehr Schaden, die Wächter halten auch gegen starke Schiffe rund 10 bis 12 s.
- [V] Sentinel gibt es ab Mission 5, Banshee ab 6, Seraph ab 8. Alte Spielstände werden umgerechnet: Besitz und Geld bleiben, übersprungene neue Missionen sind offen und als „New“ markiert.
- [V] Im Auftritt des Spiegelbilds schweigen die eigenen Waffen.
- [A] Entscheidung vom 25.12.2026: Die neue Kampagne ersetzt die alte einfach, ohne Rücksicht auf deren Balancing. Alte Zöpfe dürfen weg.
- [A] Umbau der Kampagne, 24.12.2026: „Es muss auch nicht bei insgesamt 10 Missionen bleiben, aber es sollte schon so sein, dass die Missionen sich ernsthaft auch voneinander unterscheiden. Dass es nicht nur darum geht, dass jede Mission nochmal bombastischer wird. Ich glaube, da reichen 5 oder sagen wir mal 7 Stufen auch aus. Und der Rest der Missionen sollte dann andere coole Konzepte haben, die das Ganze nochmal interessanter machen. Also 10 Level reichen. Und dann eben 6 Missionen, die cool sind, weil man da immer bombastischere Waffen bekommt und weiter aufrüsten kann und so. Und eben dann ein paar mit coolen Konzepten. Aber auch diese 6, wo man immer bombastischere Waffen bekommt, sollten schon auch so sein, dass es da coole neue Spielmechaniken gibt. Wie zum Beispiel das Tor, das, was man zerschießen muss, ein enger Gang oder vielleicht auch ein Labyrinth.“ [V] Entwurf mit Reihenfolge, Spielständen und Bauplan: `KAMPAGNE.md`.
- [A] Urteil zu sechs Konzeptideen, 24.12.2026 (1 Spiegelbild, 2 Billard, 3 Glaslabyrinth, 4 Kernschmelze, 5 Schleppfahrt, 6 Stromausfall): „1 ist cool, 2 verstehe ich noch nicht, ist evtl. etwas doof. 3 verstehe das nicht ganz. 4 coole Idee. Und die Gegner sind alle statisch und stehen auf einer großen Struktur, wo man durchfliegen muss. Man kann nicht alle abschießen. An manchen muss man ohne Schießen vorbeifliegen. 5 bin unsicher. 6 Stromausfall verstehe ich. 4 Level reichen auch völlig, müssen nicht so viele sein. Falls wir keine 4 Konzepte finden, dann eben nur 2 oder 3.“ [V] Konzeptmissionen sind damit Schleichflug, Leihflug, Kernschmelze und Spiegelbild (`KAMPAGNE.md`, Abschnitt 2), dazu das Echo.
- [A] Ergänzung vom 24.12.2026: „Echo ist auch eine coole Idee. Die sollten wir in ein Level zwischen 9 und 10 packen.“ [V] Echo wird Mission 10, das Herzwerk Mission 11: sechs Ausbau- und fünf Konzeptmissionen. Das Herzwerk bleibt das stärkste Level. [A] Elf statt zehn Missionen sind bestätigt.
- [A] Kernschmelze, Ergänzung vom 24.12.2026: „Kann schon jeder Schuss sehr aufheizen. Ich meinte, dass es dadurch nicht sinnvoll ist, alle Geschütze zu killen, sondern nur wenige. Z. B. gibt's welche, die Projektile schießen, und andere zielsuchende Raketen. Die muss man abschießen, die anderen kann man ignorieren und ausweichen.“ [V] Die Hitze richtet sich nach dem möglichen Schaden eines Schusses, damit alle Waffenarten vergleichbar heizen (`KAMPAGNE.md`, Abschnitt 2).
- [A] Die Kampagne passt am Handy auf eine Seite, ohne zu rollen. [V] Eine Tafel je Mission (heute zehn, nach dem Umbau elf) mit Nummer, Name und Bild der Welt, dazu nach dem Ende eine für den Rückblick. Zeichen: Haken = geschafft, Schloss = gesperrt, Balken = Etappen eines laufenden Einsatzes, Waffe = Bosswaffe erbeutet. Ein Tipp zeigt im Blatt daneben oder darunter Beschreibung, Boss, Prämie, Etappen und den Startknopf. Gewählt ist beim Öffnen der laufende Einsatz, sonst die nächste offene Mission. Im Blatt stehen auch eine wartende Verstärkung und ein bezahlbares stärkeres Schiff.
- Gebaut sind zehn Missionen in der alten Reihenfolge; auch die Nummern in den folgenden Punkten sind die alten: Trümmerfeld, Ionen-Nebel und Zitadelle sind [A], Minengürtel, Schwarmträger, Schlund, Spiegelmeer, Zwielicht, Treibjagd und Herzwerk hat das Leveldesign ergänzt [V].
- [A] Neuer Gegner „Rivale“, 25.12.2026, gebaut als „Nyx“ (`GEGNER.md` 8.7), bisher in zwei Szenarien („Nyx: First Contact“, „Nyx: Showdown“), noch nicht in der Kampagne: in einer Mission Zwischengegner, in einer späteren Endgegner. So klein und so wendig wie das eigene Schiff, dadurch schwer zu treffen. Er hat einen Schild und einen Tarnmodus: Währenddessen verlieren zielsuchende Waffen ihn für eine Weile, und sein Schild lädt nach.
- [A] Der Rivale benutzt ausschließlich Waffen, die es auch für den Spieler gibt, und lässt sie fallen: sechs Waffen, davon zwei oder drei zum Aufladen, der Rest dauerhaft feuernd. Die dauerhaft feuernden schießen bei ihm in Salven oder machen nur sehr wenig Schaden. Fast alle sind Waffen, bei denen man zielen muss; höchstens eine der aufladbaren sucht ihr Ziel. Sie ist so schnell und agil wie Suchplasma-Schrot, man kann ihr kaum ausweichen, dafür macht sie weniger Schaden.
- [V] Abgrenzung zum Spiegelbild: Das Spiegelbild trägt die Ausrüstung des Spielers, der Rivale hat ein eigenes Schiff und eine eigene, feste Ausrüstung. Zuerst wird er als Szenario fliegbar, danach kommt er in die Kampagne.
- [V] Nyx trägt Gauss Repeater, Plasma Shot und Railgun in Salven, dazu aufladend Precision Shot, Plasma Cannon und als einzige suchende Waffe Super Seeker Plasma Shot. Getarnt flimmert er, nur dann lädt sein Schild. Gezielte Treffer brechen die Tarnung und lassen ihn 2,4 s offen; sonst folgt ein Überfall mit zwei schweren Schüssen. Als Zwischengegner flieht er bei 15 % Leben und lässt eine Waffe fallen. Der erste Sieg bringt sechs Waffen, jeder weitere zwei.
- [V] Mission 7 Spiegelmeer: Spiegelplatten und die Wände der Spiegelgasse werfen Geschosse beider Seiten genau einmal zurück; abgeprallte Gegnergeschosse sind langsamer, hell umrandet und fliegen nie nach oben. Neuer Gegner Ebenbild (fliegt spiegelbildlich zum Schiff). Boss Narziss mit Photonenfächer und Prismen-Railgun.
- [V] Mission 8 Zwielicht: Das Umfeld wirkt aufs Schiff – Sonnenstürme, vor denen nur der Schatten einer Schildplatte schützt, eine Nachtseite mit besserer Kühlung und schlechter Sicht, eine wandernde Grenze zwischen heiß und kalt. Neuer Gegner Glutling (hinterlässt einen Glutfleck). Boss Janus mit Supernova und Frosthagel.
- [A] Ab Mission 7 braucht der Auftraggeber 2,5 bis 3,5 Versuche; man muss sich ständig bewegen. [V] Dafür laufen neben den Wellen angekündigte Schüsse mit Vorhalt (`MISSIONEN.md`, Abschnitt 3.8).
- [V] Das Tempo der Gegnergeschosse steigt nur bis Mission 6.
- [V] Mission 9 Treibjagd: Gegner überholen von hinten auf vorher markierten Bahnen, ein Biss schnappt vom unteren Rand zu und treibt das Schiff nach oben. Münzen haben hier einen dunklen Rand mit weißem Ring, damit sie vor dem gelben Grund auffallen. Neuer Gegner Hetzer (hält neben dem Schiff mit und schießt quer). Boss Fenris mit Panzerbrecher und Drachenfächer: tritt von unten auf und stürzt immer wieder durchs Feld.
- [V] Mission 10 Herzwerk: Alles folgt einem Taktschlag, den der Bildrand anzeigt – Wände mit springender Lücke, springende Plattformen, der neue Gegner Zahnling. Spiegel, Sonnensturm, Grenze, Verfolger und Biss kehren wieder. Boss Kronos, ein Uhrwerk mit fünf Phasen, mit Sonnenlanze und Plasmasturm.
- [A] Kronos war zu leicht (27.12.2026): Er dreht die Zeit zurück und bekommt dabei etwas Leben wieder, seine Schüsse fliegen zu ihm zurück. Wer die Sanduhr (Hourglass) vor ihm zerschießt, unterbricht das. [V] Beim Wechsel in Phase 3, 4 und 5, je höchstens 7 % und nie mehr als in den letzten 6 s verloren; nach dem Zerschießen steht er 1,3 s still.
- [A] Seine Fächerwellen kommen mehrfach hintereinander, Warnungen sind zarter, er ist fest gegen Elektro (70 bis 80 %) und Licht (30 bis 40 %) gewappnet und anfällig für Feuer. [V] 3 bis 9 Wellen je Phase, Electro −75 %, Light −35 %, Fire +25 %; Ziel 60 bis 80 s Kampf mit dem Schiff, mit dem man in Level 10 ankommt.
- [V] Nach dem ersten Sieg über Kronos erscheint ein Rückblick: die zehn besiegten Bosse, Flugzeit, Abschüsse, Flüge und die Lieblingswaffe (am längsten geflogen), dazu ein Hinweis auf den Endlosmodus. Danach geht das Spiel weiter: Besitz bleibt, alle Missionen sind wiederholbar, der Rückblick ist über die Kampagne wieder zu öffnen. Bei älteren Spielständen zählen Zeit und Abschüsse erst ab dieser Fassung; das steht dort.
- [A] Ein guter Spieler schafft eine Mission im ersten Versuch, ein schwacher braucht zwei bis drei Versuche. Verbesserungen sind deshalb substanziell oder droppen oft. Mission 2 darf auch einem guten Spieler im ersten Versuch misslingen (in Arbeit).
- [A] Mission 1 ist etwas schwieriger als in der ersten Fassung. Gebaut: mehr und stärkere Gegner, darunter Panzer, und Schaden ×1,05.
- [A] Der Skill soll nicht ständig nötig sein. Manche Gegner fallen mit einem einzigen Schuss.

### Spielspaß und Lesbarkeit im Flug (entworfen)

- [A] Abschussserien bringen Spielpunkte. Die Combo hat keinen Einfluss auf Credits, Beute oder Attributpunkte. Die Missionsauswertung wird erweitert.
- [A] Pro Runde erscheint genau ein Schatzträger. Elitegegner, eigene Spielmechaniken je Mission und zusätzliche Ereignisse bringen Abwechslung ins Casual-Spiel.
- [A] Neue Gegnerformen und sichtbare Schräglage beim seitlichen Flug erzeugen räumliche Tiefe. Gegnergeschosse bekommen unterschiedliche Formen. Jeder Endgegner braucht eine unverwechselbare Gestalt. Gebaut für alle Gegner und die sechs Bosse (`GEGNER.md`, Abschnitt 8).
- [V] Die konkreten Regeln, Motive und Testwerte stehen in `SPIELSPASS.md`.

### Etappen

Gebaut für die Missionen 1 bis 6: Mission 1 hat eine Etappe, die Missionen 2 bis 4 zwei, 5 und 6 drei.

- [A] Eine Mission hat bis zu drei Etappen.
- [A] Zwischen den Etappen kann man craften. Kaufen kann man nur zwischen Missionen.
- [A] Während des Flugs gibt es weder Werkstatt noch Crafting. Dort wirkt nur, was sich von selbst anwendet: Attribut-Drops und gefundene Waffen, die in einen freien Waffenplatz kommen.
- [V] Zwischen Etappen offen: Lager, Werkbank, Rezeptbuch, Ein- und Ausbau von Waffen und Ausrüstung. Geschlossen: Händler, Kauf von Attributstufen und Schiffswechsel (`WERKSTATT.md`, Abschnitt 9).
- [V] Die ersten Etappen einer Mission enden mit einem Wächter, die letzte mit dem Endboss. Der Wächter ist ein vergrößerter bekannter Gegner mit eigenem Namen, eigener Flugbahn und einer Spielerwaffe, die er immer fallen lässt; er bleibt, bis er fällt, und brennt nach 60 s von selbst aus. In Mission 2 bis 6 nimmt er sehr hohen Schaden nur zum kleinen Teil und hält deshalb rund 11 bis 19 s stand.
- [V] Nach einer geschafften Etappe folgt die Zwischenstation: Sie zeigt den Weg, das Gesicherte und die nächste Etappe und führt weiter, in die Werkstatt oder ins Menü. Solange der Einsatz dort steht, ist der Händler zu; auch nach dem Schließen der Seite geht es von dort weiter („Weiterspielen“ im Hauptmenü).
- [V] Jede Etappe beginnt mit voller Hülle, vollem Schild, voller Energie, ohne Hitze, mit bereitem Skill und allen Wingmen. Dafür haben normale Gegner in der zweiten und dritten Etappe mehr Leben (Vorgabe ×1,15 und ×1,3).
- [V] Verstärkung: In Mission 1 bis 6 hat das Schiff ab der zweiten Niederlage in derselben Mission +35 % Hülle, Schild und Schaden, je weitere Niederlage noch einmal +35 %, höchstens +140 %, bis die Mission geschafft ist. In Mission 1 beginnt sie schon nach der ersten Niederlage, gleich mit +70 %. [A] Goliaths gelbe Lichtbahnen als Warnung vor der Breitseite waren unnötig und sind wieder weg (26.12.2026). Ab Mission 7 sind es ab der zweiten Niederlage in derselben Etappe +20 % Hülle, Schild und Schaden, je weitere +20 %, höchstens +100 %. Das Ergebnisfenster und der Etappenstart zeigen sie an. Dort endet sie mit der geschafften Etappe. Sie lässt sich in den Optionen abschalten.
- [V] Nach einer Niederlage weist das Ergebnisfenster auf ein stärkeres Schiff hin, wenn das Geld dafür reicht, mit Knopf zum Hangar.
- [V] Nach einer Zerstörung beginnt man an derselben Etappe neu, und der Händler ist offen. Dazu gibt es die Bergung: 40 % des in dieser Etappe Eingesammelten zusätzlich, höchstens dreimal je Mission bis zum Sieg.
- [V] „Von vorn“ bzw. „Mission aufgeben“ (mit Rückfrage) setzt auf Etappe 1 zurück und öffnet den Händler; ausgezahlte Etappenprämien gibt es bis zum Sieg nicht noch einmal. Auch der Flug einer anderen Mission beendet den laufenden Einsatz; der Wegpunkt bleibt.
- [V] Mitten im Flug wird kein Zwischenstand gespeichert: Wer dort abbricht oder schließt, behält Credits und Funde und beginnt die Etappe neu.
- [V] Die Missionsprämie wird anteilig je Etappe sofort gutgeschrieben: 25 / 25 / 50 % bei drei Etappen, 40 / 60 % bei zwei. Abgeschlossene Etappen zählen auch bei einer Niederlage (`WIRTSCHAFT.md`, Abschnitt 1.1).
- [O] Noch nirgends festgelegt, vor dem Bau durch Leveldesign und Balancing zu bestimmen: Zahl der Etappen je Mission; ob Hülle, Schild, Hitze, Energie, Abklingzeiten und verlorene Wingmen zur nächsten Etappe zurückkehren; ob man nach einer Niederlage an der Etappe oder am Missionsanfang neu beginnt; ob man zwischen Etappen speichern und abbrechen kann.

### Missionen

- [A] Gegner und ihre Geschosse sind 10 % schneller als bisher (Tempofaktoren 1,485 und 1,595), und es kommen 10 % mehr Gegner je Welle. Die Erträge je Mission bleiben gleich.
- [A] Gegner sollen das Schiff treffen: Vorbereitungszeiten sind kurz. [V] Normale Schüsse 0,22–0,32 s, schwere 0,35–0,55 s. [A] Auch alle übrigen Angriffe (Gegner, Randgeschütze, Gelände) sind kürzer angekündigt als zuvor, [V] ab Mission 3 rund 30 %, in Mission 1 und 2 höchstens 15 %. [A] Bossangriffe sind rund 35 % kürzer angekündigt als zuvor, [V] der Signaturangriff etwa 0,7 s, bei Goliath 0,9 s, in jeder späteren Phase noch etwas kürzer, nie unter 0,35 s (gezielt) oder 0,55 s (bildfüllend, Dauerstrahl). Zeichen, Aufladen und Ton laufen dabei schneller, brechen aber nicht ab; die Pausen dazwischen werden nicht länger. Das langsamste Schiff entkommt jedem angesagten Angriff mit 0,25 s Reaktionszeit, auch im Endlosmodus. Gezielte Geschosse sind ab Mission 2 weitere 7–14 % schneller.
- [V] Ab Mission 2 zielen Gegner mit Vorhalt, ihre Fächer sind enger, und angekündigte Angriffe vom Rand und aus dem Feld (Druck, rund 0,4 bis 0,7 s Ansage) verhindern Stillstehen. [A] Geräte, die von links und rechts kommen, lassen sich abschießen. [V] Wer ein Randgeschütz vor dem Feuern zerstört, dem bleibt der Angriff erspart; Wandgeschütze stehen nur dort, wo man sie treffen kann. Ein Schütze bleibt stehen, solange sein Strahl eingerastet ist. [A] In Engen sitzen sie von Anfang an an der Wand, fahren an ihr entlang und schießen die ganze Enge über, bis man sie zerstört; sie halten einiges aus. [A] Sie tauchen nirgends plötzlich auf oder verschwinden, sondern fahren sichtbar aus und ein.
- [V] Ein einzelner Treffer kostet höchstens 30 % von Hülle und Schild. Bosse halten bei passender Ausrüstung 45 bis 100 s; sehr hoher Schaden wirkt an ihnen abgeschwächt.
- [A] Gegner kommen nicht nur von oben, sondern auch in Gruppen von der Seite und von hinten, und es sind mehr als bisher. [V] In Mission 1 bis 6 je rund 20 % mehr Gegner bei gleicher Etappendauer und gleichen Einnahmen je Mission. Die Gruppen sind normale, abschießbare Gegner mit Beute.
- [V] Von der Seite: Querflüge, Schlangenlinien, Bögen, Überschläge, Zangen und schräge Keile, ab der Mitte von Mission 1 mit einer kleinen Gruppe, die nicht schießt. Ein Zeichen am Rand zeigt rund 0,55 bis 0,7 s vorher, wo die Gruppe kommt.
- [V] Von hinten: ab Mission 2. Die Bahn ist rund 0,85 bis 1 s vorher markiert, mit einem Pfeil auf halber Höhe über dem Finger, höchstens drei zugleich. Auf dem Weg nach oben feuern sie nicht, danach setzen sie sich vor das Schiff und kämpfen dort. Waffen nach vorn genügen; Heckwaffen erwischen sie früher.
- [V] Abwechslung: nie zweimal hintereinander derselbe Einflug, ab Mission 3 in jeder Etappe mindestens drei Richtungen. Niemand fliegt durch Wände oder erscheint am Schiff. Die Gruppen stehen als einzelne Bausteine an der Etappe und wandern mit ihr mit.
- [A] Normale Gegner fliegen schneller: [V] Mission 1 rund 5 %, Mission 2 bis 6 8 bis 12 %, die übrigen mit dem Umbau der Kampagne. Bosse, Wächter und Geschosse bleiben gleich; im Endlosmodus gilt dessen eigenes Tempo.

[V] Alle Werte sind Vorschläge. Die Faktoren gelten für das Leben der normalen Gegner, für den Schaden am eigenen Schiff und für die Credits je Abschuss normaler Gegner.

| Nr. | Mission | Boss | Leben | Schaden | Credit-Faktor | Prämie je Sieg | Erstbonus | Gelände |
|---|---|---|---|---|---|---|---|---|
| 1 | Trümmerfeld | Goliath | ×1,0 | ×1,3 | ×16,5 | 4 000 | 5 000 | keines |
| 2 | Ionen-Nebel | Hydra | ×1,4 | ×3,7 | ×12,2 | 6 600 | 8 300 | keines |
| 3 | Zitadelle | Leviathan | ×1,7 | ×3,1 | ×10,4 | 10 800 | 13 500 | keines |
| 4 | Minengürtel | Arachne | ×3,0 | ×3,6 | ×30,5 | 18 000 | 22 500 | zwei Meteoritenfelder, zwei Waffenplattformen |
| 5 | Schwarmträger | Matriarchin | ×4,0 | ×4,0 | ×37 | 30 000 | 37 500 | zwei Gänge durch den Rumpf eines Brutträgers |
| 6 | Schlund | Erebos | ×4,2 | ×5,6 | ×35 | 49 000 | 61 000 | zwei Meteoritenfelder, drei Waffenplattformen, ein Gang |

- [V] Neue Gegnertypen werden schrittweise eingeführt: Querläufer ab Mission 2, Spalter ab Mission 3, Minenleger und Bollwerk ab Mission 4, Brutschiff und Stachel ab Mission 5.
- [V] Die Wellenpläne stehen in `js/data/levels.js`.

### Gegner

- [A] Es gibt 15 normale Gegnertypen mit unterschiedlichen Waffen, dazu Gegnergruppen und Formationen.
- [A] Es gibt Selbstmord-Gegner und weitere ungewöhnliche Typen.
- [A] Es gibt Gegner, die sich an das Schiff heften und es schwächen. Sie gehen nur durch Hin-und-her-Fliegen wieder ab.
- [A] Gegner sind 5 % schneller als in der ersten Fassung. Gebaut für alle normalen Gegner, nicht für Bosse, Geschosse und Gelände.
- [A] In Arbeit: Gegner und ihre Geschosse werden noch etwas schneller, weil das Spiel zu leicht ist.
- [A] Rückmeldung vom 24.12.2026: Das Spiel ist weiterhin zu leicht. Ein Mitspieler kam mit voll ausgebautem Schiff ohne Niederlage durch die Missionen 7 bis 9. Kugeln und Raketen der Gegner werden etwa 5 % schneller; lenkende Geschosse werden etwas wendiger.
- [A] Rückmeldung zu Mission 10 vom 24.12.2026: „Level 10 war mit diesem Setup zu leicht. Dabei war nicht einmal alles ausgebaut. Ich bekam zu wenig Schaden bei Treffern. Entweder muss das Ausweichen schwieriger sein durch schnellere Kugeln oder jeder Schaden muss deutlich mehr reinhauen.“ Das ersetzt die ältere Angabe, Mission 10 solle mit voll ausgebautem Schiff recht einfach sein.
- [A] Ergänzung vom 24.12.2026: „Also 2–3 mal so hart, oder man hat nicht so schnell so viel Schild und Hülle. Oder man muss vielleicht erstmal was freischalten, bevor man Schild und so so hochleveln kann. Bin mir unsicher. Ich tendiere einfach zu mehr Schaden.“ Treffer in Mission 8 bis 10 werden deshalb 2- bis 3-mal so hart wie bisher (in Arbeit). Schild und Hülle hinter Freischaltungen zu legen, ist nur eine zurückgestellte Idee.
- [A] Mission 4, 26.12.2026 (gebaut): Sind die Tore zu, sind sie zu; einen zweiten Weg gibt es nicht, man muss frühzeitig hinfliegen. Der Gegner am Ende zeigt seinen Zielschuss nicht mit einer Linie an. Es genügt, dass das Geschütz vor dem Schuss kurz stehen bleibt. Tore und Geschütze in Etappe 2 gefallen ihm. Gegner dürfen aber nicht gegen ein Tor fliegen: Sie kommen erst, wenn es offen ist, und fliegen hindurch.
- [A] Fenris, 26.12.2026 (gebaut): Er hängt an zwei Ketten. Phase 1: angekettet, kaum beweglich, noch nicht sehr aggressiv; man schießt eine Kette los. Phase 2: beweglicher, mit weiteren Angriffen, er schlägt mit der losgerissenen Kette zu. Phase 3: beide Ketten sind los, er rast wild umher und zieht sie hinter sich her; hineingeraten darf man nicht. Einmal losgerissen, hängt er nie wieder fest (Rückmeldung 26.12.2026: „plötzlich wieder angekettet. Das war komisch“; der Boss selbst ist „richtig gut“). Er darf dabei für einen Moment schwerer werden. [V] Er ist ein Kriegsschiff mit Wolfskopf-Bug, kein Tier. Im Zusatzeinsatz „The Hunt“ bleibt der bisherige Fenris.
- [A] Gummiband, 26.12.2026 (gebaut): Normale Gegner halten ein bisschen mehr aus, wenn der angerichtete Schaden hoch ist, damit sie nicht platt sind, bevor man sie sieht. Nur mehr Leben, nicht mehr Schaden und nicht häufigeres Feuer; auch nur ein bisschen, damit man den Endgegner noch schafft. Anlass war Level 6. Dessen Boss Arachne ist deutlich schwerer als der Weg dorthin und „genauso, wie ich mir das vorstelle“: nicht ändern. [V] Höchstens doppeltes Leben, bei angeschlagenem Schiff und nach Niederlagen kein Aufschlag, Bosse nie; Werte `SP.BAND`.
- [A] Leviathan, 26.12.2026 (gebaut): Die Geschütze an der Seite sind nervig. Sie bekommen mehr Leben, sind erst beim zweiten oder dritten Auftauchen zu zerstören und bleiben dann weg, damit man im Kampf Fortschritt sieht. [V] Man sieht immer, wodurch das Schiff betäubt oder lahmgelegt ist; er war eingefroren, ohne einen Treffer zu erkennen.
- [A] Vor einem Energieausfall und vor dem Überhitzen erscheint rechtzeitig ein blinkendes, halbdurchsichtiges Zeichen, etwa „LOW ENERGY“ und „OVERHEATING“ (26.12.2026, gebaut). [V] Kauf und Einbau warnen, wenn ein Teil die Energie im Kampf leerlaufen lässt.
- [A] Die Knöpfe im Flug werden größer, damit der linke Daumen sie „im Eifer des Gefechts“ trifft; der rechte Daumen fliegt (26.12.2026, gebaut). [V] Waffen zum Auslösen und der Skill sind am größten, knapp daneben zählt der nächste Knopf.
- [A] Mission 5 (Fenris) macht Spaß, wirkt aber „etwas generisch“. Bester Gegner bisher ist Hydra, „der Drache mit den drei Köpfen“, weil er Wiedererkennungswert hat (26.12.2026). [V] Hydra ist der Maßstab für alle Endgegner: eine Gestalt, die man sofort erkennt, ein Angriff, der nur zu ihm passt, und eine sichtbare Veränderung im Kampf. Fenris als Erster (gebaut), weitere nur nach Freigabe eines Vorschlags.
- [A] Immer dieselben Gegner sind langweilig (26.12.2026): Im Idealfall hat jedes Level ganz andere Gegner. Je Level wird deshalb etwa die Hälfte der Typen ausgetauscht; Typen dürfen auch gestrichen und für später aufgehoben werden. Für Level 6 und aufwärts kommen lustige neue Gegnertypen dazu (Mission 2, 4, 5, 6, 8, 9, 10 und 11 gebaut; Puffer, Angler und Cuckoo als Raumschiffe, das Kettenschiff Switchback in Mission 8). [V] Je Level vier bis sechs Typen, davon ein bis zwei als Masse, die nur dort vorkommt. Der Strafer kommt in der Kampagne nicht mehr vor. Kein normaler Gegner sagt seinen Schuss ab Mission 6 mit einer Linie an: Er glüht auf und steht kurz still.
- [A] Gesichter von Gegnern sind höchstens sehr abstrakt und nicht niedlich (26.12.2026, zum Puffer). Es ist kein Kinderspiel. Gegner sehen zuerst wie Raumschiffe aus, ohne comichafte Mäuler; die Spinne (Dangler) und die Fledermaus (Parrot) gefallen ihm so. [V] Das gilt für alle Gegner: Lustig ist ihr Verhalten; Stimmung und Ansagen zeigen Form, Farbe und Licht, keine Mimik.
- [A] Die Geschütze von der Seite und die Laser von oben sind langweilig, kommen viel zu oft und stören nur noch (26.12.2026). [A] Die Geschütze von der Seite bleiben, aber nicht mehr so oft und nicht mehr ab Level 6. [V] In Mission 2, 4 und 5 kommen sie höchstens halb so oft wie früher, ab Mission 6 keine mehr, auch nicht im Bosskampf (gebaut). Die Strahlen von oben sind überall weg (gebaut). Geschütze, die zum Level gehören, etwa an den Wänden der Zitadelle, bleiben.
- [V] Werkstatt und Kauf rechnen mit dem Bosskampf und nennen die Zeit bis zum Energieausfall vorher und nachher. Im Ausfall steht im Flug NO ENERGY.
- [A] Aufbau jeder Waffe, freigegeben am 26.12.2026 (gebaut; geht allen älteren Angaben zu Zutaten und Fusionen vor): ein Kern (Energy Orb, Energy Beam, Shockwave), höchstens ein Element (Light, Fire, Electro, Ice, Rubber) und höchstens vier Zusätze (Rapid Fire, Scattergun, Sniper, Weaver, Cannon, Seeker Drones, Miniaturizer), zusammen höchstens sechs Teile. Kern und Element ergeben immer eine feste, sinnvolle Waffe. Zusätze brauchen eine Waffe mit Kern. Ein neuer Kern ersetzt den alten, die Zusätze bleiben. [V] Ebenso ersetzt ein neues Element das alte, und lose Elemente und Zusätze sind keine Waffen.
- [A] Rapid Fire ist kein Kern, sondern eine schnelle Schussfolge; die Startwaffe ist Energy Orb mit Rapid Fire. Light und Shockwave ergeben eine Taschenlampe, die kaum Schaden macht. [V] Sie blendet Gegner (gebaut).
- [A] Leichte Schiffe brauchen einen kleinen, leichten Laser: weniger Schaden, viel weniger Hitze je Schuss. [V] Das leistet der Zusatz Miniaturizer, Richtwert 60 % Schaden bei 35 % Hitze (gebaut).
- [A] Eine fertig entwickelte Waffe ist als solche gekennzeichnet; die Höchstzahl der Teile springt nicht um und liegt nicht bei vier (gebaut). [V] Mit sechs Teilen ist eine Waffe voll entwickelt (Fully developed) und verbindet sich nur noch gleich mit gleich. Cannon und Miniaturizer schließen sich aus.
- [V] Auf der Workbench liegt jeder Grundbaustein, den der Händler schon führt, auch wenn man ihn nie besessen hat (gebaut). Suchdrohnen, Gummi, Eis, Energiestrahl und Stoßwelle kommen nach der ersten Mission dazu.
- [V] Jede Kachel der Workbench nennt die Zahl ihrer Teile. Mit einer vollen Waffe lässt sich nichts kombinieren, und das zählt nicht als Versuch. Scheitert eine Paarung nur an der Summe der Teile, steht dieser Grund da.
- [A] Schwierigkeitsgrade, 26.12.2026: Der heutige Stand ist eher „Medium“. Im schwierigen Modus schnellt Hydras Kopf mit noch kürzerer Ankündigung heraus. Hydra selbst ist gut und macht Spaß, sie bleibt auf Medium unverändert. [V] Geplant sind Easy, Medium und Hard, je Mission wählbar; auf Hard kürzere Ankündigungen und dichtere Angriffe statt nur mehr Leben, und auch dort gibt es eine Flugbahn durch das Feuer. Noch nicht gebaut, Vorüberlegung in `IDEEN.md`.
- [A] Rückmeldung vom 24.12.2026: „Und natürlich kürzere Warnung vor Bossangriffen oder Angriffen allgemein. Und etwas schnellere Kugeln der Gegner. Lass uns 30 feste Aufgaben designen. Vordefinierte Szenarien, bestehend aus Schiff, Waffen und Level etc. Und anhand derer bestimmen wir die Schwierigkeitsstufen, die wir brauchen.“ [V] Vorwarnzeiten: umgesetzt, siehe Gegnerregeln. In Arbeit: Gegnergeschosse in Mission 1 und 2 rund 5 %, in Mission 3 bis 7 rund 10 % und in Mission 8 bis 10 rund 15 % schneller. 30 Prüfszenarien, je Mission eines mit knapper, eines mit passender und eines mit starker Ausrüstung, als Maßstab für die Schwierigkeit.
- [A] Rückmeldung vom 24.12.2026: „Gerne mehr Gegner, auch mal von hinten, von der Seite.“ [V] Umgesetzt in Mission 1 bis 6, siehe oben in diesem Abschnitt; Mission 7 bis 10 folgen mit dem Umbau der Kampagne.
- [A] Erstes Urteil zu einem Prüfszenario, 24.12.2026 (Mission 1 knapp, Vanguard): Die Gegner unterwegs waren richtig, der Boss zu leicht: Er hat „quasi nicht verletzt“, tiefster Stand 65 %. Das Schiff überhitzte ab und zu. „Oder das Flugzeug ist zu schnell, dann könnte ich nicht so schnell ausweichen.“ [V] In Arbeit: Tempo der Schiffe, Goliath gefährlicher.
- [A] Bosse können gegen den stärksten Waffentyp des Spielers widerstandsfähig sein, zum Beispiel gegen Blitz, Feuer oder Licht. [V] Betroffen ist nur der Stoff mit dem größten Anteil am Schaden der eingebauten Waffen, er richtet 40 % weniger an; alle anderen wirken voll, und das Spiel zeigt die Resistenz offen an: in der Missionsvorschau, beim Auftritt, unter der Lebensleiste und an den Treffern. Gebaut am 25.12.2026. Sie greift, wenn ein Stoff mindestens 35 % des möglichen Schadens der eingebauten Waffen stellt; wer gemischt rüstet, trifft auf keine. Sie gilt in Zitadelle, Minengürtel, Schlund und Herzwerk, in den Zusatzeinsätzen und im Endlosmodus, nicht in Mission 1 und 2 und nicht in den Konzeptmissionen. Stoffflächen und Boss-Schilde bleiben frei.
- [A] Das Spiel ist komplett auf Englisch, ohne Sprachumschalter. Kommentare und Dokumente bleiben deutsch.
- [A] Das Spiel soll als Android-App im Play Store erscheinen.
- [A] Es gibt Achievements.
- [V] 65 Stück in sieben Gruppen (Campaign, Skill, Discovery, Endless, Crazy, Secret, Special Ops). Kein Schinden, nichts dauerhaft Verpassbares, keine Rezepttipps, keine Bedingung mit einer bestimmten Fusion. Geheime zeigen bis dahin nur „???“. Die der Konzepte erscheinen erst, wenn deren Mission in der Kampagne ist.
- [V] Gezählt wird nur im echten Spiel, nie in Szenarien, Proben, Testgelände, Messläufen oder mit Entwicklerhilfen. Was ein älterer Spielstand belegt, wird beim ersten Laden gutgeschrieben, mit einer gesammelten Meldung.
- [A] Kein Geld als Belohnung für Achievements oder Medaillen. Bereits Gutgeschriebenes bleibt. [V] Einzige Ausnahme als Scherz: 1 Credit bei „Dragon’s Hoard“.
- [V] Belohnung ohne Wirkung im Spiel: neun Lackierungen für alle Schiffe, im Hangar wählbar, nie Rot oder Magenta, und fünf Titel, wählbar auf der Achievements-Seite. Nachbilder und Spiegelgegner behalten die Werksfarbe.
- [V] Medaillen je Mission: Bronze für den Sieg, Silber und Gold nach Treffern je Minute über alle Etappen (`SP.MEDAILLEN`), Gold nur ohne Zerstörung in diesem Durchgang. Die beste bleibt; sie steht auf der Tafel der Mission.
- [V] Einblendung klein oben in der Mitte, im Kampf gegen Boss oder Wächter erst danach.
- [A] Mission 3 ist ein schönes Level, darf aber länger sein (26.12.2026, gebaut): Am Anfang zeigt eine Animation einen Fighter, der ballernd hineinfliegt und zerfetzt wird. Danach startet man mit ausgeschalteten Waffen. Unterwegs muss man eine Mauer umfliegen.
- [A] Schleichflug „Schlafende Riesen“: so dunkel, dass man ohne Licht fast nichts sieht; mit Licht sieht man nur einen Teil des Bildschirms. Der Flug ist recht kurz, und man muss wirklich hoffen, die Riesen nicht zu wecken. Ein für diese Stelle viel zu starkes Schiff wie die Aegis darf sie töten. Umgebaut am 24.12.2026.
- [A] Durch die Waffen der Gegner soll es meist eine Flugbahn geben, die funktioniert. Ausnahmen sind erlaubt, etwa wenn man eine Konterwaffe braucht (26.12.2026). [V] Das gilt auch für Angriffe, die sich überlagern; in Mission 1 ohne Ausnahme. Ein Prüfer dafür ist in Arbeit.
- [A] Bosse dürfen einen Angriff haben, dem man nicht ausweichen kann und für den man die Schockwelle braucht, um ohne Schaden vorbeizukommen. Gebaut als Baustein „Geschosswand“ (Probe „Bullet Wall“, `MECHANIKEN.md` Abschnitt 8): [A] Die Schockwelle öffnet nur aus der Nähe und nur eine schmale Lücke, ein Treffer tut richtig weh, dazu gibt es eine Wand aus Asteroiden und einen Endgegner. [V] Lücke 106 bis 119 bei Feldbreite 400, Schaden 40 % (Fels 36 %) einmal je Wand, Wand und Lücke treiben seitlich; in der Asteroidenwand schießt man den rissigen Brocken frei. Leviathan setzt am Ende der Probe beide Wände ein.
- [A] Der Flugbericht misst die zurückgelegte Strecke, getrennt nach Fläche und Boss. Mit dem Daumen am Handy ist das Schiff vermutlich noch zu schnell; das wird nach den Messwerten entschieden.
- [A] Gegner haben Anfälligkeiten gegen bestimmte Stoffe (Abschnitt 8, „Baukasten"). Entworfen in `CRAFTING.md`, Abschnitt 5.
- [V] Entworfen in `GEGNER.md`: Die 15 Typen sind die elf eigenständigen von heute (Kamikaze, Panzer und Brutschiff überarbeitet) und die vier neuen Klette, Koppler, Elster und Hüter. Mine und Scherbe zählen als Ableger, Meteorit und Geschütz als Gelände.
- [V] Zwei Vorschläge aus `GEGNER.md` gelten nicht, weil sie Anforderungen widersprechen: Skills werfen Kletten nicht ab, und eine Klette legt einen Wingman nicht nur lahm, sondern zerstört ihn wie jeder andere Gegner.

- [A] Gegner benutzen Waffen, die auch der Spieler benutzen kann, und lassen genau diese fallen, nicht immer in der getragenen Stufe, aber nie darüber. Gebaut: alle Bosse, Elitegegner und ein Teil der übrigen Gegner tragen eine sichtbare Spielerwaffe. [V] Bosse lassen immer zwei Waffen fallen, Elitegegner meistens, kleine Gegner selten; die Stufe hält sich an die Drop-Tabelle der Mission.
- [A] Jeder Endboss trägt eine eigene Fusionswaffe aus mindestens vier Waffen und lässt sie nach dem Kampf fallen. [V] Bis Mission 5 aus vier, ab Mission 6 aus fünf, bei Fenris und Kronos aus sechs Bausteinen; die Namen stehen bei den Bossen. Alle zehn lassen sich auch in der Werkbank entdecken und bauen, wenn beide Zutaten zusammen genau ihre Bausteine ergeben; nur der Händler verkauft ihr Rezept nicht.
- [V] Der Angriff damit ist selten und angekündigt, in Phase 1 als einfache Vorform, danach ganz; es gelten die Schadenswerte der Gegner, höchstens fünf Geschosse je Salve, nur ein Teil des Angriffs betäubt oder hält fest.
- [V] Beim ersten Sieg fällt die Waffe sicher, in der höchsten Stufe der Mission und ohne Ausbau, danach mit 25 % Wahrscheinlichkeit; dazu eine weitere Bosswaffe, sonst zwei. Wer den Boss schon vor dieser Neuerung besiegt hat, bekommt sie beim nächsten Sieg. Sie ist 10–25 % stärker als die beste andere Waffe gleicher Art und heißer. Ihr Verkauf bringt höchstens etwa die Hälfte der Missionsprämie; die mit Abschlag lassen sich teilen, aber nicht zerlegen, damit ihre Teile nicht mehr einbringen.
- [V] Jeder Angriff mit einer Spielerwaffe kündigt sich an (Zeiten oben in diesem Abschnitt); Strahlen zeigen vorher ihre Bahn.
- [V] Elitegegner sind größer, zäher, golden umrandet und immer bewaffnet; ein bis drei je Mission.

Gebaut sind heute diese Typen. [V] Das Leben ist der Grundwert vor dem Faktor der Mission, die Credits sind der Grundwert vor dem Credit-Faktor.

| Gegner | Leben | Credits | Verhalten |
|---|---|---|---|
| Drohne | 7 | 5 | fliegt geradeaus |
| Kamikaze | 10 | 9 | verfolgt das Schiff |
| Jäger | 20 | 10 | fliegt in Schlangenlinie, schießt nach unten |
| Schütze | 36 | 16 | hält oben an, schießt gezielt |
| Panzer | 110 | 40 | langsam, schießt einen Dreierfächer |
| Querläufer | 14 | 12 | kreuzt das Feld von der Seite und lässt Geschosse fallen |
| Minenleger | 55 | 26 | pendelt langsam abwärts und setzt bis zu 5 Minen ab |
| Mine | 6 | 1 | blinkt vor der Zündung und zerplatzt nach 4,5 s in 8 Geschosse; lässt sich vorher abschießen |
| Bollwerk | 44 | 28 | Schild hält 2,6 s lang alles ab und ist dann 2,4 s offen; feuert nur bei offenem Schild |
| Spalter | 40 | 18 | zerbricht beim Abschuss in zwei Scherben |
| Scherbe | 5 | 4 | stiebt seitlich weg und fällt schnell |
| Brutschiff | 150 | 60 | hält oben an und stößt viermal ein Drohnenpaar aus |
| Stachel | 10 | 12 | richtet sich oben aus, rastet ein und stürzt senkrecht herab |
| Meteorit (zerstörbar) | 26 | 2 | Teil eines Meteoritenfelds; Leben hängt von der Größe ab |
| Geschütz | 60 | 22 | sitzt auf Gangwand oder Waffenplattform und dreht das Rohr zum Schiff |
| Elster | 26 | 24 | stiehlt kleine Upgrades und flieht nach oben; nimmt nie Besitz und lässt die Beute immer zurück: beim Abschuss sofort, beim Entkommen fällt sie von oben wieder ins Bild |
| Hüter | 34 | 26 | hält sich hinten und schützt die drei nächsten Gegner |
| Koppler | 32 | 18 | Paar mit Lichtbogen dazwischen; fällt einer, stürzt der andere ab |
| Netzknoten | 9 | 1 | nur bei Arachne: hält die Fäden des Netzes |

### Zusammenstoß

- [A] Gegner sind in jedem Fall zu vermeiden: Jeder Zusammenstoß, auch mit einem kleinen, leichten Gegner, leert mindestens den ganzen Schild.
- [A] Durch Gegner kann man nicht hindurchfliegen. Kleine, leichte Gegner gehen dabei kaputt, das Schiff fliegt weiter. Mittelschwere (etwa mit eigenem Schild), Zwischengegner und Bosse gehen nicht kaputt: Das Schiff stößt an und prallt zurück.
- [A] Nach dem Anstoßen blinkt das Schiff rund 2 Sekunden, schießt nicht und ist unverwundbar, damit man seinen Weg korrigieren kann. Der Gegner darf beiseitegestoßen werden.
- [A] Ein getroffener Wingman wird zerstört.
- [V] Einzelheiten:

| Thema | Regel [V] |
|---|---|
| Schaden am Schiff | Schild leer, dazu Hülle in Anteilen der höchsten Hülle: klein 0 %, mittel 15 %, Zwischengegner 30 %, Boss 40 %; war der Schild leer (höchstens 10 % gefüllt) oder aus, mindestens 25 %. Unabhängig von Mission, Ausbau und dem Höchstschaden je Treffer |
| Anfang | in Stufe 2 nur der halbe Hüllenschaden, in Stufe 1 zwei Drittel (`SP.RAMM.mild`) und dazu bis zu 25 % der Hülle, wenn der volle Schild bricht (`SP.RAMM.durch`): zusammen 35 % mehr Verlust als mit den Werten aus Stufe 2 |
| Klassen | mittel: Radius ab 17, Leben ab 55 (Grundwerte) oder eigener Schild; alles darunter ist klein. Meteoriten, Wände und Tanks sind Gelände, Randgeschütze rammen nicht |
| Abprall | rund 80 Einheiten in 0,25 s vom Gegner weg, dorthin, wo Platz ist, solange ohne Steuerung; Bosse schleudern weiter. Mittlere Gegner weichen bis zu 52 Einheiten und kehren weich auf ihre Bahn zurück, Zwischengegner zucken, Bosse und ortsfeste stehen |
| Schutz danach | 2 s unverwundbar ohne Waffen und Fähigkeit, bei kleinen Gegnern 0,8 s ohne Feuerstopp. Wer weiter drückt, bleibt am Rand des Gegners stehen; hält die Berührung danach an, zählt ein neuer Zusammenstoß |
| Blinken | höchstens 5 Wechsel je Sekunde; bei „Bewegung reduzieren“ gleichmäßig durchscheinend |
| Beute | ein gerammter Gegner hinterlässt höchstens eine kleine Münze |
| Wingman | Der Zusammenstoß mit einem Gegner zerstört Wingman und Gegner. Gegnerische Geschosse und Gelände treffen Wingmen nicht. |
| Skills | Im Schutzimpuls zerstört die Berührung kleine Gegner und stößt mittlere ab, ohne Schaden am Schiff. Im Phasenmodus gibt es keinen Zusammenstoß. |

- Gebaut: Die 0,35 s Unverwundbarkeit nach einem Geschoss schützen nicht vor einem Zusammenstoß.

### Trefferwirkungen

- [A] Ein Treffer muss spürbar sein: Er kann das Schiff aus der Bahn werfen, kurz betäuben oder stillstehen lassen.
- [V] Ein schwerer Treffer kostet etwa ein Viertel bis ein Drittel von Hülle und Schild eines zeitgemäßen Schiffs. Kein einzelner Treffer nimmt mehr als 34 % der vollen Werte; aus voller Gesundheit stirbt man nie an einem Treffer.
- Gebaut [V] (`js/game/impact.js`, Werte in `SP.IMPACT`):

| Wirkung | Regel | Auslöser |
|---|---|---|
| Stoß | verschiebt das Schiff je nach Stärke um bis zu 80 Einheiten; nie durch Gelände oder aus dem Bild; ein wendiges Schiff fängt sich früher | Panzer, Geschütze, schwere Bossschüsse, aufladende Gegnerwaffen, Zusammenstoß |
| Betäubung | 0,35–0,5 s ohne Steuerung, Waffen und Skill | Minen, Lichtbogen des Kopplers, Ionenwaffen, Lanze des Erebos |
| Festhalten | 0,6 s ohne Steuerung, Waffen feuern weiter | Fäden der Arachne |
| Unempfindlichkeit | 2 s nach dem Ende einer Wirkung greift keine weitere; Schaden bleibt | |

- [V] Rückmeldung: Zeichen am Schiff mit Restzeit, Wort, Wackeln, Klang, Vibration am Handy; kein Vollbildblitz. Ohne „Leuchten“ oder bei „Bewegung reduzieren“ ohne Wackeln und Vibration.

### Zwischengegner

Zwischengegner sind nicht gebaut.

- [A] Es gibt fünf Zwischengegner, ein bis zwei je Mission.
- [A] Sie sind etwas größer und etwas langsamer, fliegen frei wie der Spieler selbst und müssen bekämpft werden.
- [A] Ihr Leben ist ein Bruchteil des Lebens eines Endgegners, aber deutlich mehr als das normaler Gegner (Größenordnung 20 gegenüber 100 Schuss, nicht bindend).
- [A] Man sieht nicht genau, wie viel Leben sie haben. Ihr Aussehen zeigt drei Stufen der Zerstörung, und mit jeder Stufe werden sie schwächer.
- [V] Entworfen sind Sichel, Rottenführer, Köcher, Brennglas und Strudel samt Verhalten und Verteilung (`GEGNER.md`, Abschnitte 4 und 5). Ihre Belohnung beträgt 10 % der Einnahmen der Mission (`WIRTSCHAFT.md`, Abschnitt 1.1).

### Bosse

[V] Das Leben der Bosse wird nicht mit dem Faktor der Mission multipliziert; ihre Credits sind feste Beträge. Bei jedem Phasenwechsel werden die gegnerischen Geschosse vom Feld geräumt.

| Boss | Mission | Leben | Credits | Ablauf |
|---|---|---|---|---|
| Goliath | 1 | 4 700 | 2 700 | [A] schwerer Kreuzer mit Streufeuer; [V] drei Phasen; zwei Drehtürme, die mit Vorhalt zielen, Breitseite mit angezeigter Lücke, Kanone im Bug. Mit passender Ausrüstung kostet er rund 60 % von Hülle und Schild |
| Hydra | 2 | 6 800 | 4 500 | [A] schneller Kommandant mit Zielprojektilen; [V] drei Köpfe mit eigenen Waffen und Biss auf markierter Bahn; je Phase platzt ein Kopf |
| Leviathan | 3 | 11 000 | 7 200 | [A] mehrphasig, Sperrfeuer; [V] gegliederter Wal, dessen Leib den Raum versperrt; Sonarringe mit Lücke und Maulstrahl |
| Arachne | 4 | 12 000 | 12 150 | [V] huschende Spinne; spannt heiße Fäden zwischen zerstörbaren Knoten, zielt mit dem Scharfschützengewehr |
| Matriarchin | 5 | 29 000 | 20 250 | [V] Blütenkelch, geschlossen unverwundbar; verliert je Phase zwei Blätter und kann in Phase 3 nicht mehr schließen |
| Erebos | 6 | 41 600 | 33 300 | [V] Kern in drei drehenden Ringen; vier Phasen mit angekündigten Lanzen durch die Ringlücken, Spiralen, Geschosswänden und Nova. [A] Er hat einen Schild. [V] Eine Korona steht zu Beginn und kehrt zu Beginn der Phasen 2 und 4 zurück, nie von selbst. Bricht sie, ist er 5 s angeschlagen: Er nimmt 40 % mehr Schaden und beginnt 1,2 s lang keinen neuen Angriff. Dafür hat er 20 % weniger Leben, der Kampf dauert mit normalen Waffen gleich lang, mit Laser und Railgun kürzer. Bis die Mission geschafft ist, erscheint einmal je Sitzung der Hinweis „Schild: Laser brechen ihn, Railguns durchdringen ihn“ |

### Gelände

- [A] Im Spielfeld gibt es Gelände, zum Beispiel Meteoriten und größere Raumschiffe, durch deren Gänge man fliegt und in denen man weniger Platz hat.
- [A] Stationäre Kanonen auf Waffenplattformen können als weitere Gegner dazukommen.
- [V] Gebaut sind Meteoritenfelder, Gänge durch ein Großschiff und Waffenplattformen:

| Thema | Regel [V] |
|---|---|
| Berührung | kostet 8 × Schadensfaktor der Mission und schiebt das Schiff heraus; kein sofortiger Tod |
| Geschosse und Strahlen | enden am Gelände, auch die eigenen |
| Gegner | überfliegen das Gelände |
| Gänge | lassen mindestens 36 % der Feldbreite frei |
| Meteoriten | unzerstörbare sind kalt grau, zerstörbare warm mit glühenden Rissen |
| Ankündigung | Warnbanner vor jedem Abschnitt |
| Boss | erscheint erst, wenn das Gelände durchgezogen ist |

- [V] Selbst zielende und zielsuchende Waffen zielen auch auf zerstörbare Meteoriten und Geschütze.

### Endlosmodus

- [A] Es gibt einen Endlosmodus. Man spielt ihn mit seinem erspielten Schiff oder beginnt von null.
- [A] Entscheidung vom 25.12.2026: Der Endlosmodus ist wirklich endlos und kein Roguelike. Eine Niederlage beendet ihn nie. Man wiederholt die Etappe, bis das Geld für eine Aufrüstung reicht, mit der man sie schafft; niemand muss von vorn beginnen. Das gilt für das ganze Spiel.
- [A] Er soll vor allem Spaß machen und am Ende ein krasses Effektgewitter werden, das die Spieler auch wirklich erreichen.
- [A] Anspruch entsteht über Auszeichnungen und den eigenen Vergleich: Achievements etwa für „bis Etappe 10, ohne zu sterben“. Idee: reine Flugzeit bis Etappe 10, 20, 30, dazu möglichst wenige Wiederholungen, damit man den eigenen Versuch verbessern kann.
- [A] Der Endlosmodus steht im Hauptmenü, nicht in der Kampagne. [V] Vor Mission 3 ist der Knopf gesperrt und sagt es, ein ruhender Lauf heißt dort „Lauf fortsetzen“ mit der Etappe. Zurück und das Ende eines Laufs führen ins Hauptmenü. Das Hauptmenü passt am Handy ohne Rollen, auch im Querformat.
- [A] Er besteht immer aus Etappen; dazwischen kann man das Schiff in der Werkstatt pflegen.
- [A] Waffen und Geräte lassen sich im Endlosmodus endlos aufwerten. Die Gegner werden im gleichen Maße immer stärker.
- [A] Der Endlosmodus war zu leicht und öde: mehr oder stärkere Gegner, die man spürt, und Gegner, die wirklich zielen; stehen bleiben darf nicht gehen (27.12.2026). [V] Die Bedrohung (Threat) folgt der Leistung, nie der Ausrüstung: mühelos geschafft +1, knapp gleich, Niederlage −1. Jede Stufe bringt mehr und zähere Gegner, mehr Schaden und 10 % mehr Credits.
- [V] Nach abgeschlossener Kampagne kommen mit dem eigenen Schiff Schwärme ab Etappe 1. „Von null“ bleibt anfangs unverändert, die Bedrohung steigt dort frühestens nach Etappe 6.
- [V] Im Endlosmodus zählt ein stärkerer Treffer im kurzen Schutz nach einem Treffer mit dem Unterschied, zusammen nie mehr als der stärkste allein. Jeder Treffer, der etwas kostet, zeigt seine Zahl.
- [A] Je weiter man kommt, desto krasser das Effektgewitter (25.12.2026, gebaut). [V] Ab Etappe 6 kommen Schwärme, mehr Elitegegner und Verschärfungen; Abschüsse lösen Kettenexplosionen in fünf Stufen aus, je nach Veredelung, mit Sprüngen bei Etappe 10, 20 und 30. Einzelne Treffer sind dafür leichter.
- [V] Verstärkung: Jede Niederlage gibt +5 % Hülle, Schild und Schaden, bis die Etappe geschafft ist. Mit dem erspielten Geld ist man nach drei Niederlagen rund 20 % stärker, damit wenige Wiederholungen genügen.
- [V] Veredeln geht einzeln, „+10“ oder „Max“, jeweils mit Preis am Knopf. [A] Es lässt sich wieder herunterschrauben (27.12.2026): [V] „−10“ gibt den vollen Preis zurück. Ein Satz am Knopf sagt, dass Veredeln Schaden bringt, nie Hitze, und nur im Endlosmodus zählt.
- [V] Das geschieht durch Veredelung (+1, +2 …) neben der Stufe, bezahlt mit Credits in der Werkstatt eines Laufs. Sie bleibt am Gegenstand, wirkt aber nur im Endlosmodus, damit die Kampagne ausgewogen bleibt. Gegner folgen der Etappe, nicht der tatsächlichen Ausrüstung: Aufrüsten lohnt sich immer (`ENDLOS.md`, Abschnitt 10).
- [V] Er öffnet nach dem Abschluss von Mission 3. Die Etappen dauern 60–90 s und entstehen aus Wellen, Gegnern, Gelände und Bossen der abgeschlossenen Missionen; jede fünfte endet mit einem Boss.
- [V] „Mit meinem Schiff" nutzt Schiff, Waffen, Lager und Kasse der Kampagne. Alles Gefundene und Verdiente bleibt dauerhaft.
- [V] „Von null" beginnt mit Startschiff und Energieblase und hat Lager und Kasse nur für diesen Lauf; vom Besitz der Kampagne fließt nichts hinein. Die Kampagne bekommt davon entdeckte Rezepte, einen Sold je Etappe, einmalige Meilensteine und eine Waffe als Andenken. Der übrige Besitz endet mit dem Lauf.
- [V] Nach jeder Etappe sind Werkstatt und Händler offen, abweichend von den Etappen der Kampagne. Man wählt zwischen zwei nächsten Etappen mit unterschiedlicher Gefahr und Beute.
- [V] Gebaut: Nach einer Niederlage steht man mit allem Besitz in der Station und fliegt dieselbe Etappe noch einmal. Rettungskapseln gibt es nicht mehr, alte werden einmalig zu Credits. Bestwerte je Art sind reine Flugzeit und Wiederholungen bis Etappe 10, 20, 30 und so weiter. „Mit meinem Schiff“ geht der Zuschlag für hohe Etappen in eine Veredelungskasse, aus der nie Credits werden; das schützt die Kampagne.
- [V] Ein Lauf lässt sich unterbrechen und später fortsetzen, auch nach dem Schließen der Seite.
- [V] Bosskämpfe sind kurz und dicht: Bosse haben hier 20 % weniger Leben, greifen 1,2-mal so schnell an und brennen ab 45 s von selbst aus (Ziel 30 bis 45 s, `ENDLOS.md`).
- [V] Die Steigerung kommt aus Dichte, Tempo, Elitegegnern, Waffenstufen und Verschärfungen, nicht nur aus Lebenspunkten. Regeln, Zahlen und Zielwerte stehen in `ENDLOS.md`.

## 5. Schiffe

- [A] Es gibt 20 Schiffe mit verschiedenen Basiswerten, Fassungen und Waffenlayouts.
- [A] Ein Schiff hat höchstens fünf Waffenplätze. Die Zahl gehört zum Schiff; Plätze werden nicht hinzugekauft.
- [A] Nicht alle Waffen feuern aus der Mitte; eine Waffe kann auch am Heck sitzen und nach hinten feuern.
- [A] Das Startschiff ist klein und wendig und hat wenig Hülle. Es hat zwei Waffenplätze (beide nach vorn) und je eine Fassung für Schild und Antrieb. Einstiegsschiffe haben ein oder zwei Plätze; nur der Phantom hat drei, sein dritter sitzt am Heck und feuert nach hinten. Antrieb und leichte Panzerung sind vorinstalliert. Seine Panzerung lässt sich nur über das Attribut Hülle verbessern, nicht über eine Fassung.

### Gebaute Schiffe

Gebaut sind sechzehn Schiffe. [V] Alle Werte sind Vorschläge. „Frei nach“ nennt, wie viele Missionen geschafft sein müssen, bevor es das Schiff zu kaufen gibt.

| Schiff | Rolle | Preis | Frei nach | Waffenplätze | Hülle | Schild | Tempo | Wendigkeit | Kühlung | Schaden | Feuerrate | Krit | Skill (Abklingzeit) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Vanguard | kleiner, wendiger Jäger | Start | – | 2 | 70 | 50 | 295 | ×1,3 | 15 | ×1,0 | ×1,0 | 5 % | keiner |
| Stilett | Scharfschütze | 12 000 | – | 1 | 65 | 50 | 340 | ×1,25 | 12 | ×2,0 | ×1,1 | 10 % | Zielerfassung (16 s) |
| Elster | Sammler | 20 000 | – | 2 | 80 | 60 | 315 | ×1,25 | 15 | ×1,2 | ×1,05 | 5 % | Magnetpuls (20 s) |
| Igel | kleiner Panzer | 24 000 | – | 2 | 105 | 40 | 245 | ×1,0 | 16 | ×1,1 | ×1,0 | 5 % | Schutzimpuls (18 s) |
| Phantom | schneller Abfangjäger | 25 000 | – | 3 (1 hinten) | 100 | 75 | 360 | ×1,15 | 20 | ×1,35 | ×1,25 | 12 % | Phasenmodus (12 s) |
| Falke | Krit-Jäger | 56 000 | 3 | 3 | 105 | 65 | 335 | ×1,2 | 14 | ×1,35 | ×1,1 | 25 % | Zielerfassung (16 s) |
| Tandem | Zweisitzer | 66 000 | 3 | 2 | 105 | 65 | 300 | ×1,2 | 17 | ×1,3 | ×1,05 | 6 % | Doppelschlag (14 s) |
| Salamander | Hitzespezialist | 74 000 | 3 | 3 | 115 | 60 | 280 | ×1,15 | 26 | ×1,2 | ×1,25 | 5 % | Überladung (16 s) |
| Dynamo | Kraftwerk | 88 000 | 3 | 3 | 100 | 65 | 300 | ×1,2 | 16 | ×1,35 | ×1,1 | 6 % | Entladung (12 s) |
| Bollwerk | Schildschiff | 98 000 | 3 | 3 | 80 | 140 | 265 | ×1,05 | 18 | ×1,35 | ×1,1 | 5 % | Schutzimpuls (14 s) |
| Corsair | schweres Kanonenboot | 180 000 | – | 4 | 130 | 60 | 265 | ×1,0 | 19 | ×1,4 | ×1,0 | 7 % | Überladung (18 s) |
| Sentinel | Geschützplattform | 280 000 | 5 | 4 (2 Drehtürme) | 140 | 60 | 255 | ×1,05 | 20 | ×1,25 | ×1,05 | 6 % | Schutzimpuls (15 s) |
| Banshee | Glasbatterie | 450 000 | 6 | 5 | 100 | 75 | 330 | ×1,25 | 18 | ×1,5 | ×1,15 | 10 % | Phasenmodus (11 s) |
| Aegis | gepanzerter Kreuzer | 900 000 | – | 5 | 115 | 55 | 230 | ×1,0 | 17 | ×1,2 | ×1,0 | 5 % | Schutzimpuls (16 s) |
| Seraph | Elitejäger | 1 700 000 | 8 | 4 | 115 | 80 | 340 | ×1,3 | 22 | ×1,75 | ×1,1 | 15 % | Zielerfassung (13 s) |
| Juggernaut | Überschiff für den Endlosmodus | 7 500 000 | – | 7 (2 Drehtürme) | 300 | 180 | 250 | ×1,1 | 38 | ×2,0 | ×1,1 | 8 % | Full Salvo (16 s) |

- [V] Besonderheiten: Die Elster sammelt 1,6-mal so weit; beim Tandem trifft die Waffe des Co-Piloten doppelt; der Dynamo erzeugt 1,6-mal so viel Energie, Vanguard (2-mal, Speicher 150) und Salamander (3,2-mal, Speicher 200) gleichen damit ihre fehlende Generatorfassung aus; der Drehturm des Igels zielt selbst. Schmale Schiffe haben einen kleineren Trefferkreis (4 bis 7 statt einheitlich 5).
- [A] Mittlere Schiffe sind rund 30 % billiger als zuerst, damit das dritte Schiff früher kommt. Der große Sprung vom zweiten zum dritten Schiff ist gewollt.
- [V] Das Phantom hat eine kleine Kühlerfassung: Ein Kühler wirkt dort nur zu 25 %. Damit lohnen sich der zweite und dritte Waffenplatz, Hitze bleibt aber seine Schwäche.
- [V] Fassungen je Schiff stehen in `SCHIFFE.md`, Abschnitt 0.
- [V] Die Schiffe Elster und Bollwerk heißen wie zwei Gegner; im Code tragen sie eigene Kennungen.
- [A] Die Aegis war zu stark und ist entschärft, dazu gibt es neue Schiffe und ein Überschiff mit sechs bis sieben Waffen als Fernziel für den Endlosmodus (25.12.2026, gebaut, `BALANCE.md` 26).
- [V] Die Aegis kostet 900 000: Mission 8 fliegt man noch mit einem mittleren Schiff, zu Mission 9 kommt die Aegis, voll ausgebaut ist sie zu Mission 10. Leicht wird Mission 10 dadurch nicht (Abschnitt „Gegner“, Rückmeldung zu Mission 10).
- [A] Der Seraph bekommt bei Hülle, Schild und Energie je zwei weitere, deutlich teurere Stufen (27.12.2026). [V] 250 000 und 500 000, nur gegen Credits; Beute füllt nur bis zur alten Grenze.
- [V] Die leichte Panzerung der Vanguard steckt heute nur in ihrem Hüllenwert, nicht in einem sichtbaren Gerät.
- [A] Das erste kaufbare Schiff kostet rund 25 000 Credits, damit man es sich spätestens nach der zweiten Mission samt einigen Upgrades leisten kann (Vorgabe des Auftraggebers). Heute sind das Phantom, Igel, Elster und das günstigere Stilett.

Skills [V]:
- Schutzimpuls: kurz unverwundbar, Schild voll, Druckwelle gegen Projektile und Gegner.
- Phasenmodus: 4 s unangreifbar, schneller, Feuerrate ×1,5; die Hitze steigt entsprechend mit (Abschnitt 8, „Hitze").
- Überladung: 5 s keine Hitze, Waffen kühlen sofort ab, Feuerrate ×1,3.
- Zielerfassung: 4 s ist jeder Treffer kritisch.
- Magnetpuls: stößt nahe Geschosse weg und holt 3 s lang alle Münzen und Upgrades im Bild heran.
- Doppelschlag: 3 s feuert der Co-Pilot Paare von Suchgeschossen, auch ohne eingebauten Sitz.
- Entladung: Blitze treffen die acht nächsten Gegner und löschen Geschosse auf ihrem Weg; stärker bei vollem Energiespeicher.

### Waffenlayout

[V] Jede Waffe feuert von der Mündung ihres Platzes in dessen Richtung. Gebaut:

| Schiff | Plätze von links nach rechts |
|---|---|
| Vanguard | Flügel, Bug, Flügel |
| Phantom | Rumpf links, Bug, Rumpf rechts; eng beieinander |
| Stilett | ein Langrohr im Bug |
| Elster | zwei Zinken nach vorn |
| Igel | Bug, Drehturm (zielt rundum, Schaden ×0,8) |
| Falke | Flügel, Bug, Flügel; die Flügel sind 3° nach innen gedreht |
| Tandem | Bug, Heck (feuert nach hinten) |
| Salamander | Flanke, Bug, Flanke; die Flanken sind 8° nach außen gedreht |
| Dynamo | Gondel, Bug, Gondel |
| Bollwerk | Breitseite links, Bug, Breitseite rechts |
| Corsair | Flügel, Bug, Heck (feuert nach hinten), Flügel |
| Aegis | leichter Ausleger, Flügel, Bug, Flügel, leichter Ausleger; die Ausleger sind 4° nach innen gedreht |

| Platzregel | Wert [V] |
|---|---|
| Heck- und Seitenplätze | Schaden ×1,5, außer bei Rundum-Salven |
| Leichte Fassungen | tragen keine aufladende Waffe |
| Hauptfassung | eine je Schiff; nimmt die erste Waffe auf |

- [V] Jedes Schiff merkt sich seine Belegung. Dieselbe Waffe darf in mehreren Schiffen eingetragen sein.

### Entworfene Schiffe

- [V] Grundwerte, Freischaltung und Silhouetten der acht noch nicht gebauten Schiffe stehen in `SCHIFFE.md`, Waffenlayouts und Fassungen in `WERKSTATT.md`, Abschnitte 4.2 und 4.4, Preise in `WIRTSCHAFT.md`, Abschnitt 2.1. Für die Vanguard gilt statt dieser Angaben die Anforderung oben.
- [O] `SCHIFFE.md` gibt zwei noch nicht gebauten Schiffen die Nova-Salve als Skill (Orakel, Gletscher). Sie ist kein Skill mehr (Abschnitt 8, „Superwaffen"); die Schiffe brauchen einen anderen Skill oder keinen.

## 6. Ausrüstung

- [A] Jedes Schiff hat fest eingebaut einen Basis-Booster, einen Basis-Schildgenerator und einen Basis-Energiegenerator.
- [A] Alle Ausrüstung läuft über die Werkstatt, nicht über den Hangar.
- [A] Module wie Schildgeneratoren sind kaufbare Gegenstände, die in Fassungen am Schiff sitzen.
- [A] Jeder Gegenstand hat einen festen Zuschlag +x und einen Multiplikator ×y, später auch Zusatzeffekte. Mit besseren Geräten wirken die passenden Attribut-Upgrades stärker.
- [A] Die Zahl der Fassungen je Kategorie ist von Schiff zu Schiff verschieden und kann null sein.
- [A] Es gibt Geräte für Antrieb (Tempo, Wendigkeit), Schild (Kapazität, Aufladen), Energie, Panzerung, Kühlung, Reparatur, Traktorstrahl und Co-Pilot-Sitz.
- [A] Jede Waffe hat einen eigenen Kühlplatz für einen Waffenkühler, der Energie braucht.

### Entworfen: Ausbau der Geräte

[V] Maßgeblich ist `WERKSTATT.md`, Abschnitt 5 (Formel, Varianten, Besitz, Umwandlung alter Spielstände), mit diesen Festlegungen:

| Thema | Festlegung [V] |
|---|---|
| Stufen | acht Stufen; zwei gleiche Gegenstände gleicher Stufe verschmelzen zur nächsten (`WIRTSCHAFT.md`, Abschnitt 2.6, statt vier Stufen in `WERKSTATT.md`) |
| Aufwerten gegen Credits | entfällt; der Händler führt stattdessen auch höhere Stufen |
| Waffenkühler | ist ein Gegenstand in der Kühlerfassung des Waffenplatzes |
| Varianten | jede Fassung nimmt jede Variante ihrer Kategorie auf, zum Beispiel Kapazitätsgenerator oder Schnelllader |

### Gebaut: Geräte als Gegenstände im Dock

Geräte liegen als Gegenstände im Lager und stecken in Fassungen am Schiff. Eine leere Fassung antippen heißt: passendes Gerät aus dem Lager einbauen oder gleich kaufen. Ausbauen und Umstecken kosten nichts.

- [V] Rechnung: (Grundwert + Summe der x) × (1 + Attributbonus × (1 + Summe der y)). Jede Stufe eines Geräts bringt y = 0,5 für das passende Attribut.
- [V] Mehrere gleiche Geräte sind möglich; das erste Exemplar kostet den ersten Preis, jedes weitere den zweiten.
- [A] Der Energieausbau reicht weiter als bisher, damit ein Schiff länger brauchbar bleibt: Das Attribut Energie geht je Schiff eine Stufe höher, den Energiegenerator gibt es auch in Stufe 5 und 6, und die sind relativ teuer (25.12.2026, gebaut). [V] Stufe 5 kostet 16 000, Stufe 6 36 000, nur gegen Credits; Funde heben den Generator höchstens auf Stufe 4. Alle anderen Geräte enden bei Stufe 4. Vanguard und Salamander haben keine Generatorfassung und gewinnen nur über das Attribut.
- [V] Aufwerten gegen Credits bis Stufe 4 bleibt vorerst: Stufe n auf n+1 kostet erster Preis × 1,7^(n−1). Freie Geräte lassen sich für 50 % verkaufen.
- [V] Ein Gerät darf in mehreren Schiffen eingetragen sein, weil immer nur eines fliegt. Beim ersten Flug mit einem neuen Schiff ziehen die passenden Geräte mit um.
- [V] Die festen Zuschläge sind so bemessen, dass kein Schiff mit denselben Geräten mehr als 2 % schwächer dasteht als vor der Umstellung.

| Gerät (Fassung) | +x | Preis [V] |
|---|---|---|
| Schubdüse (Antrieb) | +50 Tempo | 2 500 / 5 000 |
| Manöverdüse (Antrieb) | +0,45 Wendigkeit | 5 000 |
| Kapazitätsgenerator (Schild) | +43 Schild | 3 000 / 6 000 |
| Schnelllader (Schild) | +8,5 Schild/s, lädt 0,9 s früher | 6 000 |
| Energiegenerator (Energie) | +10 Energie/s, +50 Speicher | 2 500 / 5 000 |
| Panzerplatte (Panzerung) | +45 Hülle | 3 000 / 6 000 |
| Kühler (Kühlung) | +10,8 Wärmeabfuhr | 3 000 / 6 000 |
| Reparaturmodul (Reparatur) | 2 Hülle/s, je Stufe +0,5 | 4 000 |
| Traktorstrahl (Traktor) | dreifache Einsammelweite für Fundstücke, Münzmagnet 55 → 132 px (Stufe 4: 248) | 2 000 |
| Co-Pilot-Sitz (Kanzel) | eigener Waffenplatz | 15 000 |
| Waffenkühler (je Waffenplatz) | −40 % Hitze der Waffe, bis −70 % | 2 000 |

| Fassungen | Antrieb | Schild | Energie | Panzerung | Kühlung | Reparatur | Traktor | Kanzel |
|---|---|---|---|---|---|---|---|---|
| Vanguard | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| Phantom | 2 | 0 | 1 | 0 | 1 | 0 | 1 | 0 |
| Corsair | 2 | 1 | 2 | 1 | 2 | 1 | 1 | 1 |
| Aegis | 0 | 2 | 2 | 2 | 2 | 1 | 0 | 1 |

- [V] Alte Spielstände werden beim Laden einmalig umgewandelt; jedes Gerät behält Stufe und Platz, auch in geparkten Schiffen. Waffenkühler ohne nutzbaren Platz liegen im Lager.

### Energie

- [A] Jede Komponente braucht Strom, je nachdem, wie stark sie gerade gebraucht wird: Antrieb beim Bewegen, Schild beim Laden, Kühlung nach Auslastung, Magnet beim Anziehen, Reparatur beim Reparieren, Waffen beim Feuern. Der Höchstverbrauch wächst mit der Stufe.
- [A] Energie begrenzt Zahl und Ausbau der Komponenten, Hitze begrenzt die Waffen. Waffen selbst ziehen deshalb wenig, die Kühlung unter Volllast viel.
- [A] Ist die Energie leer, ist das ganze Schiff 2 s aus: ohne Antrieb, Schild und Waffen. Das ist schlimmer als überhitzte Waffen, damit man auf die Energie achtet und etwas abschaltet (25.12.2026, gebaut). [V] Der Balken warnt bei 25 % („Low energy“) und 10 % („Energy critical“). Danach startet das Schiff mit 30 % Energie und ist 0,8 s geschützt; im Ausfall treffen höchstens drei Geschosse. Nur feuernde Waffen lösen ihn aus. Unter 12 % bekommen Schild, Reparatur und Magnet nur, was der Generator übrig hat.
- [A] Reicht der Generator nicht für den Maximalbetrieb aller Komponenten, warnt die Werkstatt. [V] Die Marke steht neben der Hitzewarnung und hat dieselben Stufen: keine, gelb über 20 s bis zum leeren Speicher, rot bis 20 s. Knöpfe und Angebote zeigen sie vor Kauf, Ausbau und Einbau, wenn sich die Stufe dadurch verschlechtert. Ein Tipp auf die Anzeige zeigt den Verbrauch je Komponente als kurze Balken und sagt, dass es um den Maximalbetrieb geht.
- [V] Speicher 100 (+50 je Energiegenerator), Erzeugung 10/s, je Energiegenerator +10. Höchstverbrauch je Sekunde: eingebauter Antrieb 1,2, eingebauter Schild 1,5, Kühlung 0,42 je abgeführter Hitzeeinheit, jede Waffe 0,9 (+0,3 je Stufe). Je Gerät auf Stufe 1 und je weiterer Stufe: Antrieb 8,8 (+1,2), Schild 4,8 (+1), Reparatur 4 (+1), Traktorstrahl 2 (+1), Co-Pilot 2 (+0,5), Waffenkühler 3,2 (+0,9). Ohne Gegner im Feld ziehen Waffen nur ein Viertel. Ein Skill kostet 20 Energie.
- [V] Das Startschiff läuft mit zwei Startwaffen ohne Mangel. Auch jedes andere Schiff ist frisch gekauft und ohne Geräte spielbar: Der Speicher ist höchstens etwa 10 % der Zeit leer.
- [V] Ist der Speicher leer, arbeiten Antrieb, Schild, Reparatur und Waffen nur noch im Verhältnis Erzeugung zu Bedarf. Mindestens 55 % des Tempos und der Feuerrate bleiben; die Kühlung fällt nie aus.

### Co-Pilot

- [A] Ein Schiff kann einen Co-Pilot-Sitz bekommen. Der Co-Pilot feuert eine einzelne Waffe an seinem eigenen Platz gezielt ab.
- [V] Der Platz heißt Kanzel. Die Waffe zielt selbst rundum auf den nächsten Gegner, löst sich geladen von selbst aus und zählt für die Hitze mit.

## 7. Attribute und Drops

- [A] Attribute lassen sich durch Einsammeln oder durch Kauf verbessern, beides dauerhaft.
- [A] Schaden ist kein Attribut. Mehr Schaden gibt es nur über die Waffen.
- [A] Wendigkeit ist ein Attribut.
- [V] Tempo und Wendigkeit wachsen abgeflacht: Die ersten Stufen bleiben spürbar, voll ausgebaut mit Schubdüsen ist ein Schiff rund 20 bis 50 % schneller als frisch. Hangar und Werkstatt nennen den echten Wert vor und nach dem Kauf.
- [A] Verbesserungen an Waffen wirken immer nur auf eine Waffe; Feuerrate ist deshalb ein Waffen-Upgrade (Abschnitt 8).
- [V] Jedes Attribut hat 10 Stufen zu je 3 Punkten. Ein Drop gibt 2 Punkte (alle 3 bis 4,5 Sekunden einer), ein Kauf eine ganze Stufe. Die Stufen kosten 500 / 900 / 1 500 / 2 500 / 4 200 / 7 000 / 12 000 / 20 000 / 35 000 / 60 000, zusammen 143 600.

| Attribut | Wirkung je Stufe [V] | als Drop |
|---|---|---|
| Hülle | +8 % | ja |
| Schild | +8 % | ja |
| Geschwindigkeit | anfangs +4 %, danach immer weniger | ja |
| Wendigkeit | anfangs +15 %, danach immer weniger | ja |
| Schildregeneration | +10 % | nein |
| Skill-Abklingzeit | −4 % | ja |
| Kühlung | +10 % | ja |
| Energie | +8 % Erzeugung | ja |

- [V] Ein neu gekauftes Schiff startet je Attribut mit der Hälfte der Stufen des besten eigenen Schiffs, aufgerundet und höchstens bis zu seiner Obergrenze; das alte behält alles. Der Hangar zeigt es vor dem Kauf. Vorhandene Schiffe ändern sich nie.
- [A] Attribute gehören zum einzelnen Schiff. In Arbeit: Jedes Schiff hat seine eigene Obergrenze. Der ältere Entwurf mit Attributen des Piloten (`WERKSTATT.md`, Abschnitt 5.7) ist überholt. Gekauft werden sie im Hangar.

### Drops im Flug

- [A] Upgrades droppen regelmäßig, etwa alle 10–20 Sekunden. [V] Gebaut: alle 10–15 Sekunden, beim nächsten Abschuss; fällt 4 s lang kein Gegner, kommt der Drop von oben.
- [A] In Arbeit: Jeder Gegner lässt etwas fallen, mindestens ein wenig Geld.
- [A] In Arbeit: Die kleinen Upgrades (Tempo, Hülle und so weiter) droppen häufiger. Spätestens am Ende von Mission 2 sind die Attribute der Vanguard ausgereizt.
- [A] Geforderte Arten: Tempo, kritische Treffer, Schussgeschwindigkeit, Schild, Reflexionsschild, Wingmen, Skill-Abklingzeit. [V] Dazu Hülle, Wendigkeit, Kühlung und Energie.
- [A] Attribut-Drops wirken im Flug sofort und dauerhaft.
- [V] „Schussgeschwindigkeit" und „kritische Treffer" droppen als Waffen-Upgrades und wandern ins Lager.
- [V] Der Reflexionsschild wirft 8 s lang gegnerische Geschosse zurück.
- Waffen als Drops: siehe Abschnitt 8, „Waffen finden".

### Wingmen

- [A] Wingmen sind dauerhaft, vorerst rudimentär.
- [V] Ein zerstörter Wingman fehlt nur für den Rest der Mission; danach sind wieder alle dauerhaft gesammelten da. So gelten beide Anforderungen, „dauerhaft" und „wird zerstört".
- [V] Gebaut: Beim Einsammeln meldet das Spiel „Neuer Wingman, bleibt dauerhaft"; im Dock stehen die Wingmen neben dem Schiff.
- [V] Höchstens vier Wingmen für alle Schiffe. Sie kommen als seltener Drop.
- [V] Entworfen: Wingmen sind auch kaufbar, für 10 000 / 25 000 / 60 000 / 150 000 (`WIRTSCHAFT.md`, Abschnitt 2.7).

## 8. Waffen

### Grundsatz

- [A] Wenige Grundwaffen, die sich durch Kombinieren und Upgrades individualisieren lassen.
- [A] Jeder Waffenplatz trägt eine eigene Waffe. Crafting ergibt immer genau eine Waffe.
- [A] Man startet mit Rapid Fire und Cannon (seit 26.12.2026, vorher mit der Energieblase). Gebaut: Die Pistole gibt es nicht mehr. [V] Die Energieblase hat ihr Trefferprofil und ihre Hitze übernommen (37 Schaden, 1,11 Schüsse/s, Hitze 5,1/s) und ist Zutat wie jede andere Waffe. Pistolen aus alten Spielständen werden Energieblasen derselben Stufe samt Feuerrate und Krit, überall, wo sie stecken.
- [A] Raketen gibt es nicht mehr. Gebaut für Spielerwaffen; Raketen aus alten Spielständen werden umgewandelt. [V] Auch die Gegner in `GEGNER.md` bekommen statt Raketen andere Geschosse. [A] Ausnahme: Raketenwerfer in der Kernschmelze schicken zielsuchende Raketen; [V] man kann sie abschießen, und sie lenken nur kurz.
- [A] Einzelne Waffen lassen sich im Flug ein- und ausschalten.
- [A] Je mehr eine Waffe selbst zielt, desto schwächer ist sie: Skillshots sind stärker als zielende Waffen, zielende stärker als zielsuchende.
- [V] Gebaute Faktoren: selbst ausrichtende Strahlen und Flammen ×0,7, zielsuchende Geschosse ×0,55. Entworfen kommt markersuchend mit ×0,85 dazu (`WAFFEN.md`, Abschnitt 7).

### Aussehen

- [A] Die Waffen sind farbenfroh und unterscheiden sich im Aussehen deutlich.
- [A] Normale Munition sieht wie Munition aus, nicht wie ein Laser.
- [V] Jede Basiswaffe und jede von Hand festgelegte Fusion hat eine eigene Farbe; die Geschossform folgt aus den Zutaten.

### Gebaute Basiswaffen

[V] Preise und Werte sind Vorschläge; Hitze bei Stufe 1 auf der Vanguard.

- [A] In Stufe 1 gibt es nur wenige sinnvolle Waffen; die meisten werden erst durch Kombinieren nützlich. Rohstoffe bilden eine Eigenschaft ab und sind allein nutzlos.
- [V] Gebaut sind drei Arten, die auf jeder Kachel stehen. **Träger** schießen allein brauchbar. **Rohstoffe** wirken nur am eigenen Schiff; ihr Wert steckt in der Fusion mit einem Träger, einem Formgeber oder einer gebauten Waffe. **Formgeber** sind allein schwach, höchstens ein gutes Drittel eines Trägers, und formen andere Waffen. Stecken im Schiff nur Rohstoffe, warnt das Lager.

| Waffe | Art | Wirkung | Preis | verfügbar |
|---|---|---|---|---|
| Energieblase | Träger | Startwaffe: eine große, kräftige Kugel pro Sekunde, geradeaus | 500 | Start |
| Schnellfeuer | Träger | fast doppelte Frequenz, schwächere Treffer | 1 200 | Start |
| Energiestrahl | Träger | Dauerstrahl, endet am ersten Gegner | 1 500 | nach Mission 1 |
| Stoßwelle | Träger | breite Druckfront, trifft alles davor einmal, stark, aber kurze Reichweite | 1 500 | nach Mission 1 |
| Feuer | Rohstoff | macht Schüsse brennend und explosiv | 500 | Start |
| Elektro | Rohstoff | springt auf weitere Gegner über, hält kurz fest | 500 | Start |
| Licht | Rohstoff | lässt Schüsse durchdringen | 500 | Start |
| Eis | Rohstoff | bremst und friert ein | 500 | nach Mission 1 |
| Scharfschützengewehr | Formgeber | zielt selbst, durchschlägt | 1 200 | Start |
| Streulauf | Formgeber | Fächer | 1 200 | Start |
| Pendellauf | Formgeber | Schlangenlinien | 1 500 | Start |
| Gummigeschoss | Formgeber | prallt von Gegnern, Gelände und Rand ab | 1 500 | nach Mission 1 |
| Kanone | Formgeber | lädt auf, wird von Hand ausgelöst | 2 000 | Start |
| Suchdrohnen | Formgeber | Geschosse suchen ihr Ziel selbst | 2 000 | nach Mission 1 |

- [A] Waffen dürfen am Ende lächerlich wild sein. Flammenwaffen (Drachenfächer, Feuersturm, Flammenwerfer) reichen mit jeder Stufe weiter; Blitzwaffen springen auf mehr Gegner über, auf Stufe 10 auf acht bis zehn, der letzte bekommt nur noch wenig Schaden. Wellenwaffen stoßen Gegner sichtbar zurück. [V] Flammen auf Stufe 10 +80 % Reichweite, Stoßwellen +40 %; Schockwellen löschen kleine Gegnergeschosse; Bosse weichen nicht. Das Waffenblatt zeigt, was die nächste Stufe bringt.
- [A] Ab Stufe 7 schlagen Eigenschaften über und werden bis Stufe 10 stärker; das Waffenblatt kündigt es vorher an („Ab Stufe 7: …“). Durchschlag lässt das Geschoss wachsen, Explosionen lösen Folgeexplosionen aus (höchstens drei Glieder), Gefrorene zerspringen und frieren Nachbarn ein, Schüsse zersplittern, Schwärme kreisen ohne Ziel ums Schiff und stürzen sich gemeinsam auf eines, Pendelschüsse kehren zurück, Ladungen ziehen Gegner an. Fusionen erben das. Es wirkt gegen Gruppen, ein einzelner Boss nimmt höchstens etwa 10 % mehr Schaden. Gegner und Bosse bekommen es nicht.
- [A] Flammen auf Stufe 10 sind eine geschlossene, breite Feuerwand; Gegnergeschosse bleiben davor sichtbar.
- [A] Selbst zielende Strahlen wechseln das Ziel mit einer ganz kurzen Übergangszeit. [V] 0,13 s; am Ziel bleiben sie, bis es fällt.
- [A] Die Stoßwelle deckt einen ganzen Bereich ab, ist recht stark und reicht nur begrenzt weit. [V] Reichweite gut ein Drittel des Bildes, jeder Gegner wird je Welle einmal getroffen, kleine werden zurückgeworfen. Mit Feuer, Eis, Elektro und Licht entstehen Feuerwalze, Frost-, Impuls- und Blendwelle; mit der Kanone eine bildschirmbreite Schockwelle; mit Energieblase und Energiestrahl lösen Treffer Ringwellen aus.
- [V] Eine Stoßwelle verliert mit jedem weiteren Getroffenen Kraft, die Beute der Bosse nicht. Aufladende Wellen rollen nacheinander (Schnellfeuer) oder brechen nebeneinander (Streulauf).
- [V] Jeder Stoff verhält sich eigen: Feuer hinterlässt Brandflecken, Eis zerspringt in kühlende Splitter, Elektro spannt Drähte zwischen Gegnern, Licht setzt blendende Prismen. Auf Bosse wirken diese Flächen halb. Ringsalven (Nova) öffnen sich und stürzen auf den nächsten Gegner.
- [V] Eine Fusion ist nie deutlich schwächer als ihre stärkste Zutat; suchende dürfen etwas darunter liegen. `tools/waffen.ps1` prüft das und findet Doppelgänger.
- [V] Der Pendellauf hieß früher Wellenlauf; so ist er nicht mit der Stoßwelle zu verwechseln.
- [A] Elektro + Energieblase ergibt einen Elektroschuss, der sofort auf einen weiteren Gegner überspringt und sein Ziel kurz festhält. [V] 0,6 s; Bosse bremst er nur 0,25 s, dann 5 s nicht wieder.
- [A] Feuer + Energiestrahl ergibt den Flammenwerfer, Feuer + Energieblase eine ungesteuerte Rakete (Brandrakete) mit Explosion und Brand. [V] Raketen sind keine Basiswaffe.
- [V] Licht + Energiestrahl ergibt den Laser. Eis friert Gegner ein (beim zweiten Treffer der Frostkugel), Bosse nie.
- [V] Nach jedem Flug, auch einem gescheiterten, liegt ein Partner bei, wenn sich im Lager nichts kombinieren lässt.
- [V] Alte Spielstände: Der frühere Flammenwerfer bleibt Flammenwerfer samt Stufe, Upgrades und Rezept, der Laser bleibt Laser. Für jeden ausgerüsteten einzelnen Formgeber liegt einmalig eine Energieblase gleicher Stufe im Lager.

- [A] Einteilung der Bausteine, 26.12.2026 (gebaut): Gummi gehört zu den Elementen (Elements). Das Schnellfeuer ist im Grunde eine Energieblase mit hoher Frequenz. Das Scharfschützengewehr zielt beim Abfeuern, sein Geschoss fliegt danach ungesteuert, so wie beim Copiloten. Zielsuchend macht eine Waffe nur die Suchdrohne.
- [A] Schnellfeuer mit einer fertigen Waffe ergibt dieselbe Waffe, nur schneller: Tank Buster und Rapid Fire ergeben einen schnell schießenden Tank Buster, keinen gezielten Napalmwerfer mit zwei Rohren (26.12.2026, gebaut).
- [A] Es gibt eine Rakete, die beim Einschlag zerspringt und dabei weitere Bomben freilässt (26.12.2026). [V] Das werden die Cluster Bombs aus Scattergun, Fire und Energy Orb, ab Stufe 1 (gebaut).
- [V] Eine neue Fassung lädt sich von selbst, ohne dass man den Cache des Browsers löschen muss, und nie mitten im Flug, sondern nur im Hauptmenü (gebaut).
- [A] Das Scharfschützengewehr zielt in einem Umkreis selbst. [V] Umkreis 200, Zielkegel ±35° um die Richtung des Waffenplatzes; das Geschoss lenkt danach nicht.
- [A] Der Streulauf bekommt mit jeder Kombination zwei weitere Schüsse, ohne Grenze: Jede Stufe bringt zwei mehr. [V] Das gilt für jede Waffe mit Streulauf darin: 1 + 2 × Stufe, auf Stufe 10 also 21. Die zusätzlichen Schüsse der Stufen heizen kaum mehr (Abschnitt „Hitze“); dafür sinkt die Salvenfolge (`WAFFEN.md`, Abschnitt 2.6.1). Im Bild fliegen je Salve höchstens neun Geschosse; bei mehr Schüssen steht eines für ein Bündel und zeigt sie nebeneinander.
- [V] Eigenschaften der Waffen stehen als Symbole mit ein bis drei Punkten auf der Kachel (höchstens drei) und im Waffenblatt (alle). Nach dem Bauen nennt das Ergebnisblatt, was dazukam („+ Durchschlag ●●“, „+ mehr Schüsse“). Vor dem Bauen verrät die Werkbank bei Unbekanntem nichts.
- [V] Der erste große Drop jedes Flugs ist eine Waffe. Wer nichts kauft, kommt mit Funden und kostenlosem Fusionieren weiter.
- [A] Der Streulauf lässt sich nicht mit Waffen kombinieren, die ohnehin in die Fläche wirken. Abweichung im Code: Streulauf und Flammenwerfer ergeben noch den Feuersturm; behoben wird das mit CRAFTING C1.

### Stufen

- [A] Zwei gleiche Waffen gleicher Stufe ergeben eine der nächsten Stufe mit höherem Schaden, bis Stufe 10 (512 Stück). Jede Waffe lässt sich wieder teilen.
- [V] Jede Stufe erhöht den Schaden um 20 %.
- [A] Hohe Stufen zu kaufen ist teuer: Stufe 2 ist günstig, danach steigt der Preis steil. Verschmelzen aus Vorhandenem bleibt kostenlos, Besitz wird nie abgewertet.

### Fusion

- [A] Verschiedene Waffen lassen sich kombinieren, auch drei. Fusionen verbrauchen die Ausgangswaffen und lassen sich wieder zerlegen.
- [A] Das Ergebnis eines Kombinierens wird direkt eingebaut, ohne es im Lager zu suchen: Nach dem Bauen erscheint ein Ergebnisblatt mit „Einbauen“ für die nächste freie Fassung. Sind alle belegt, zeigt es je Fassung Schaden und Hitze alt → neu, ein Tipp tauscht; die alte Waffe kommt ins Lager.
- [V] War eine Zutat ausgerüstet, übernimmt das Ergebnis ihre Fassung. Leer gewordene Fassungen nennt das Blatt, auch bei geparkten Schiffen. Kombinieren und Einbauen lassen sich direkt danach zurücknehmen. Bleibt das Ergebnis liegen, steht es vorn im Lager mit der Marke „Neu“.
- [A] Eine Fusion bringt zusätzliche Eigenschaften, und keine zwei Waffen haben dieselben Eigenschaften in ähnlicher Stärke. Das Ergebnis hängt nur von den Zutaten ab, nicht von der Reihenfolge. [V] Eigenschaften der Zutaten werden höchstens schwächer; nur Brand und Kälte verschwinden, wenn Feuer auf Eis trifft (`WAFFEN.md`, Abschnitt 2.7).
- [V] Jede Paarung bis vier verschiedene Zutaten geht, auch wenn beide Waffen etwas gemeinsam haben. Nicht möglich sind nur: Feuer mit Eis, zwei Rohstoffe allein und Paarungen, die nichts Neues ergeben.
- [A] Schilde der Gegner sind ein eigener Vorrat vor dem Leben. Railgun und Verwandte gehen am Schild vorbei auf das Leben; Laser nicht, sie schaden dem Schild dafür mehr. [V] Durchdringend ist das Scharfschützengewehr zusammen mit Laser, Licht, Aufladen oder mit Feuer und Energieblase, beim geschlossenen Bollwerk mit halbem Schaden. Schildbrecher sind Laser und Licht (doppelt) und Elektro (1,3-fach). Beides vererbt sich bei jeder Fusion; jede andere Waffe schadet Schilden einfach. Ein Schild lädt nach einigen Sekunden ohne Treffer nach und bleibt nach dem Bruch kurz weg.
- [A] Umgekehrt gilt es auch: [V] Eine gegnerische Railgun trifft zu 40 % an deinem Schild vorbei die Hülle, gegnerische Strahlen zehren 1,5-fach am Schild. Aus voller Gesundheit ist nichts davon tödlich.
- [A] Die Railgun und alles, was auf ihr beruht, schießt einzeln und unsichtbar schnell: Der Schuss geht einmalig und ungeschwächt durch alle Gegner auf seiner Bahn. Danach bleibt die Spur 1–2 Sekunden sichtbar und macht keinen Schaden. [V] 0,7 Schüsse je Sekunde; Gelände hält den Schuss auf.
- [A] Die Fusionsregeln sind eine Rangfolge. Was keinen Sinn ergibt, geht nicht.
- [A] Fusion kostet nichts. [V] Auch Verschmelzen, Teilen und Zerlegen sind kostenlos.
- [A] Vorgegebene Fusionen, die auch im Baukasten erhalten bleiben:

| Zutaten | Ergebnis |
|---|---|
| Feuer + Energieblase | Brandrakete (früher Explosivgeschosse) |
| Laser oder Licht + Energieblase | Photonengeschoss |
| Schnellfeuer + Feuer | Brandgeschosse |
| Photonengeschoss + Streulauf | Photonenfächer |
| Photonengeschoss + Schnellfeuer | Photonenbombe |

- [A] Verschiedene Stufen verhindern das Kombinieren nicht. [V] Das Ergebnis hat die höhere Stufe; was der niedrigeren Zutat fehlt, kauft man zum Händlerpreis dazu, der Preis steht vorher am Knopf. Wahlweise entsteht die niedrigere Stufe, dann bleibt die höhere Waffe unberührt. Entdeckt ist das Rezept auch ohne Geld. Zwei gleiche Waffen verschiedener Stufe folgen derselben Regel. Die Rücknahme erstattet das Dazugekaufte.
- [V] Haben beide Zutaten dieselbe Stufe, hat das Ergebnis sie auch und kostet nichts. Die Startwaffe lässt sich mit jeder anderen Grundwaffe fusionieren.
- [A] Eine Waffe aus drei Zutaten lässt sich mit einer vierten kombinieren; Such-Explosivgeschosse + Streulauf ergeben mehrere suchende Raketen im Fächer. [A] Dass jeder Weg zu denselben Zutaten dieselbe Waffe ergibt, gilt nicht mehr (26.12.2026, gebaut): Die Grundwaffe behält ihre Form, jeder weitere Baustein wird darauf auf immer gleiche, vorhersagbare Weise angewendet. Lanze und Scattergun ergeben eine gestreute Lanze, Lanze und Rapid Fire ein kräftiges Schnellfeuer, ein bloßes Element und Rapid Fire ein deutlich schwächeres. Rapid Fire und Light ergeben einen schnellen, kleinen Laser, Energy Orb und Light eine langsame Photonenkugel; gefächert wird erst mit Scattergun. [A] Craften lohnt sich: Das Ergebnis ist stärker als die Summe seiner Teile und braucht nicht deutlich mehr Energie; das Spiel darf dadurch einfacher werden. [A] Suchdrohnen lassen sich mit jeder Waffe kombinieren, die Einzelgeschosse verschießt. [V] Deshalb dürfen sie dort als fünfte Zutat dazu; sonst gehen mehr als vier nur bei den Signaturwaffen der Bosse (genau ihr Satz), zwei Rohstoffe in einer Waffe auch nicht (Ausnahme: Licht und Feuer, etwa im Hitzestrahl). Vierer sind „Eigene Funde": nie im Rezeptangebot, getrennt gezählt, einmal entdeckt dauerhaft beim Händler baubar.
- [V] Von einer Salve fliegen höchstens neun Geschosse, bei mehr trägt jedes entsprechend mehr Schaden. Eine einzelne Ladung einer Superwaffe überhitzt das Schiff nie.
- [A] Am Ende soll es 1000 Waffenkombinationen geben, aber nur sinnvolle. Fehlt dafür eine Grundart, darf sie dazukommen. Ideen: `IDEEN.md`.
- [V] Gebaut sind 1258 Waffen: 14 Basiswaffen, der Rest Fusionen aus zwei bis vier davon; dazu 304 suchende Waffen aus fünf. Die häufigsten Zweier und Dreier sind von Hand festgelegt, die übrigen entstehen nach Regeln. Namen und Werte stehen in `js/data/weapons.js`.

### Superwaffen

- [A] Die aufladende Kanone macht jede Waffenart zur Superwaffe, die von Hand ausgelöst wird und mit Stufe und Kombination stark wächst.
- [A] Die Nova-Salve ist eine solche Kombination (Kanone + Streulauf) und kein Schiffs-Skill mehr.
- [V] Gebaut: Eine Ladung enthält das 1,25-Fache des Schadens, den die normale Waffe in der Ladezeit macht. Die Ladezeit beträgt 2,4 bis 6 s, vor den Ausbaustufen. Ab Waffenstufe 4 und 7 folgen Ausbaustufen mit größerer Wirkung, zuletzt mit Nachexplosionen und Brand.
- [V] Die Form der Entladung folgt der Waffe, zum Beispiel Laserkanone (Strahl), Geschosshagel (Schnellfeuer), Plasmakanone (Energieblase), Feuerstoß (Flammen) oder Drohnenschwarm (Suchdrohnen).

### Baukasten aus Stoffen und Formgebern

Gebaut ist eine erste Fassung mit Rohstoffen, Trägern und Formgebern (oben). Mischstoffe, Nutzlast, mehrfache Zutaten und Reaktionen sind nicht gebaut.

- [A] Der Crafting-Baum besteht aus Stoffen und Formgebern (Licht, Feuer, Eis und weitere), die zusammen Waffen ergeben. Stoffe mischen sich; Eis und Feuer ergeben Wasser.
- [A] Dieselbe Zutat kann mehrfach in einer Waffe stecken.
- [A] Eine schwächere Waffe kann als Nutzlast in eine andere eingesetzt werden. [V] Vorerst nur in Waffen, die explodieren.
- [A] Gewünschte Eigenschaften: Projektilgeschwindigkeit, abprallend, Kettenblitz, einfrierend oder betäubend, markierend samt einer Waffe Marker.
- [A] Mehr Kombinationen für Waffen. Dazu ein Gummigeschoss, das von Gegnern und vom Rand abprallt. Mit Elektro kombiniert wirken beide Effekte: Getroffene werden geschockt, der Blitz springt weiter, und das Geschoss prallt ab. (24.12.2026)
- [V] Gebaut als eigener Formgeber: Das Gummigeschoss prallt vom seitlichen und oberen Rand, vom Gelände und von Gegnern ab, 2-mal auf Stufe 1, höchstens 5-mal, je Abprall mit 25 % weniger Schaden. Wer schon getroffen wurde, bekommt beim nächsten Treffer desselben Schusses nur 30 % davon. Strahlen knicken ab, Stoßwellen laufen als Echo zurück. Mit Elektro lähmt jeder Treffer, der Blitz springt über, und das Geschoss prallt weiter. 19 Kombinationen sind von Hand festgelegt.
- [V] `WAFFEN.md` legt die Mechanik fest (Bauplan aus gestapelten Bausteinen, höchstens einer Nutzlast und einer Stufe), `CRAFTING.md` den Inhalt. Bei Widersprüchen im Inhalt gilt `CRAFTING.md`; so ist Kettenblitz eine Eigenschaft von Blitz, kein eigener Baustein. Abprallen ist seit dem Gummigeschoss ein eigener Formgeber.

| Art | Grundbausteine [V] |
|---|---|
| Stoffe | Licht, Feuer, Eis, Blitz |
| Formgeber | Energieblase, Energiestrahl, Schnellfeuer |
| Wirkungen | Streulauf, Scharfschützengewehr, Pendellauf, Suchdrohnen, Marker, Kanone |

### Rezepte

- [A] Die Werkbank ist Teil des Händlers. Ein entdecktes Rezept steht dort mit seinem Preis und lässt sich direkt bauen.
- [A] Rezepte sind unsichtbar, bis man sie von Hand gefunden oder gekauft hat.
- [A] Der Händler führt immer zehn unbekannte Rezepte, alle zum gleichen niedrigen Preis.
- [A] Die Rezeptliste lässt sich pro Runde zweimal neu würfeln, und die Werte eines Rezepts (Basisschaden und so weiter) sieht man vor dem Kauf. [V] Gebaut: Würfeln ist kostenlos, zweimal je Flug, und übersteht das Neuladen. Das Rezeptblatt nennt Schaden, Schussfolge, Hitze, Strom und Verhalten; die Zutaten bleiben bis zum Kauf verdeckt.
- [A] Rezepte von Waffen, die ein Gegner oder Boss trägt, führt er nie: Man findet sie im Kampf oder entdeckt sie an der Werkbank. Grundwaffen bleiben kaufbar.
- [V] Unter „Meine Rezepte“ stehen die Signaturwaffen der Bosse, denen man begegnet ist, unbekannte als Schattenriss mit „trägt: Hydra“.
- [A] Alle Rezepte sind nur in einem abschaltbaren Entwicklermodus sichtbar.
- [V] Das Rezeptbuch zeigt nur Bekanntes, dazu die Zahl der gefundenen Rezepte. Eine Mustertafel mit „?"-Feldern (`CRAFTING.md`, Abschnitt 6.1) gibt es deshalb nicht.
- [V] Bekannte Rezepte lassen sich aus dem Buch in einem Zug bauen, auch über mehrere Stufen (`WERKSTATT.md`, Abschnitt 6.2). Ausgerüstete Waffen werden dabei nicht verbraucht.
- [V] Festpreis 400 für jedes Rezept. Wer ein Rezept der Händlerliste selbst findet, bekommt einmalig 100 Credits Entdeckerlohn, wenn er alle Bestandteile schon besaß; gekaufte Rezepte und Eigene Funde bringen nichts (`WIRTSCHAFT.md`, Abschnitt 2.3). Entworfen sind 217 Rezepte (`CRAFTING.md`, Abschnitt 3.10); Meisterrezepte führt der Händler nach Mission 5.
- [A] Die Werkbank ist ein Forschungslabor: Zutaten sind alle Waffen, die der Spieler je besaß, und alle bekannten Rezepte, auch nie gebaute – je Waffe eine Kachel ohne Stufe, unabhängig vom Lager und dauerhaft. Vorhandenes trägt die Anzahl.
- [A] Wer eine Waffe findet, hat damit immer auch alle Bestandteile, aus denen sie besteht, und kann sie an der Werkbank verwenden. Die Basisbestandteile vom Spielanfang stehen dort immer zur Verfügung, auch ganz am Anfang und ohne sie je besessen zu haben (25.12.2026, gebaut). [V] Forschen damit ist kostenlos; beim Bauen kommt Fehlendes weiter zum Händlerpreis dazu. Grundzutaten sind die neun Waffen und Rohstoffe der ersten Mission. Neue Bestandteile tragen an der Werkbank einmal „New“. Ein bloß bekanntes Rezept gibt keine Bestandteile her.
- [A] Es gibt Hilfen und Tipps für die erste Fusion (25.12.2026, gebaut). [V] Die erste Fusion wird einmal in drei Schritten geführt, jederzeit abbrechbar; das Rezept ist geschenkt. Fünf kurze Tipps erscheinen je einmal, nie im Flug, abschaltbar in den Optionen.
- [A] Kombinieren kostet dort nichts, verbraucht nichts und fragt nicht nach der Stufe. [V] Zwei aufgelegte Zutaten sind sofort probiert. Geht es, ist das Rezept für immer entdeckt, der Probeschuss läuft, und das Ergebnis steht selbst als Zutat bereit. [A] Ein Tipp auf das bekannte Ergebnis legt es links auf, rechts wird frei: so forscht man damit weiter, ohne etwas zu bauen. [V] „Zurück“ holt die vorigen Kombinationen Schritt für Schritt wieder; eine von Hand gewählte Stufe gilt weiter, solange sie dort baubar ist.
- [V] Gebaut wird danach mit einem Tipp auf wählbarer Stufe; vorgeschlagen ist die höchste, die ganz aus eigenen Zutaten entsteht. Freie eigene Waffen gehen zuerst, Fehlendes kommt zum Händlerpreis dazu, Verbrauch und Preis stehen vorher da. Eine höhere eigene Waffe wird nie für eine niedrigere Stufe verbraucht, eine ausgerüstete nur nach ausdrücklicher Wahl („Vom Schiff"). Eingebaute Upgrades bleiben erhalten. Bauen und Verkaufen bringt nie Gewinn.
- [V] Kacheln tragen bei aufgelegter erster Zutat einen Haken, wenn das Ergebnis bekannt ist, und ein Kreuz, wenn die Paarung schon vergeblich probiert wurde; Unprobiertes trägt nichts. Zuletzt Benutztes steht beim Öffnen vorn, dazu Suche und Filter nach Art.
- [V] Regeln an der Werkbank, wo die Konzepte sich widersprechen:

| Frage | Festlegung [V] |
|---|---|
| unbekannte Kombination | Vor dem Probieren steht nur „?" da, ohne Hinweis, ob es geht. |
| ungültige Kombination | [A] Das Spiel meldet nur „Kombination nicht möglich", ohne Begründung und ohne Tipp; nichts wird verbraucht. Auch die Kacheln verraten vorher nichts. |
| Rezept beim Händler | Die Kachel zeigt das Ergebnis; die Zutaten bleiben bis zum Kauf verdeckt (`WERKSTATT.md`). |
| Rückfrage vor einer Fusion | entfällt, weil Fusion kostenlos und umkehrbar ist (`WERKSTATT.md`). |

### Waffen-Upgrades

- [A] Ein Waffen-Upgrade wird im Flug eingesammelt, liegt im Lager und wird auf genau eine Waffe angewendet.
- [A] In Arbeit: Eine Waffe lässt sich direkt an der Waffe aufwerten, ohne vorher alles zu kaufen. Was fehlt, wird aus dem Lager und vom Händler zusammengesucht; der Preis steht dabei.
- [V] Zwei Arten, je Waffe höchstens zehn: Feuerrate (+15 % Frequenz und noch deutlich mehr Hitze) und Krit (+4 Prozentpunkte Chance auf doppelten Schaden).
- [V] Upgrades lassen sich kostenlos ausbauen. Gebaut: Beim Verschmelzen, Teilen, Fusionieren und Zerlegen wandern sie zurück ins Lager. Entworfen: Beim Verschmelzen und Fusionieren gehen sie in die neue Waffe mit; was über zehn hinausgeht, kommt ins Lager (`WAFFEN.md`, Abschnitt 1.3).
- [V] Gebaut: Waffen-Upgrades sind auch kaufbar, ab 3 000 (Feuerrate) und 1 600 (Krit), jedes weitere derselben Art 30 % teurer (`WIRTSCHAFT.md`, Abschnitt 2.4).

### Waffen finden

- [A] Waffen droppen häufig, und ihre Stufe steigt mit der Mission. In den Missionen 9 und 10 droppen Waffen der Stufe 9.
- [A] Stufe 10 entsteht nur durch Crafting.
- [A] Eine gefundene Waffe wird im Flug sofort ausgerüstet, falls ein passender Waffenplatz frei ist; sonst kommt sie ins Lager.
- [A] Gegner tragen Waffen, die auch der Spieler benutzen kann, und lassen genau diese fallen, in gleicher oder niedrigerer Stufe. [V] Was der Katalog dafür liefert, steht in `WAFFEN.md`, Abschnitt 5.6.
- [V] Gebaut: Die Hälfte aller Drops sind Waffen. Es droppen nur freigeschaltete Basiswaffen. Sie bleiben auch nach einer Niederlage erhalten.
- [V] Entworfen: 8 bis 10 Waffen je Sieg, die Waffen der Gegner eingeschlossen. Bausteine der ausgerüsteten Waffen fallen etwas häufiger (`WAFFEN.md`, Abschnitt 5.3).

| Mission | 1–2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|
| Stufe der Waffen-Drops, gebaut [V] | 1 | 1–2 | 1–3 | 2–4 | 3–5 | 4–6 | 5–7 | 7–9 | 8–9 |
| Stufe der Waffen-Drops, entworfen [V] | 1 | 1–2 | 2–3 | 3–4 | 4–6 | 5–7 | 6–8 | 8–9 | 9 |

### Hitze

- [A] Jeder Schuss erzeugt Hitze, die abtransportiert werden muss. Mit vielen Waffen überhitzt das Schiff schnell, mit wenigen langsam oder gar nicht.
- [A] Eine höhere Feuerrate erzeugt mehr Hitze. Mehrfachschuss erzeugt so viel mal mehr Hitze, wie Geschosse gleichzeitig abgefeuert werden. [V] Gemeint ist die Hitze je Salve auf Stufe 1.
- [A] Die Feuerrate erhöht die Hitze stärker als die Waffenstufe: Bei der Feuerrate begrenzt die Überhitzung, bei der Stufe der Preis. [V] Jeder Schuss wird durch s Stufen Feuerrate 1 + 0,05 s + 0,0034 s³ mal so heiß (3: 1,24; 7: 2,5; 10: 4,9). Mit der Waffenstufe steigt die Hitze je Sekunde höchstens um 3,5 % je Stufe, auf Stufe 10 also um knapp ein Drittel; das gilt für alle Waffenarten. Ein voll ausgebautes Schiff überhitzt bei voller Feuerrate überall und hält Dauerfeuer aus, wenn man wenige Stufen drosselt. `SP.drosselVorschlag` nennt je Waffe die höchste Feuerrate, die das Schiff durchhält.
- [A] Auch für die Kühlung gibt es Upgrades.
- [V] Hitze je Geschoss: Geschoss 2,1, Energieblase 3,5, Flamme 0,75, Strahl 3,75, jeweils mal dem Hitzefaktor der Waffe.
- [A] Die eingebaute Feuerrate lässt sich je Waffe in der Werkstatt drosseln, auch an der Zwischenstation. [V] Kostenlos und jederzeit, von 0 bis zur eingebauten Stufe und zurück. Schaden, Hitze und Schussfolge folgen der gestellten Stufe; eingebaut, Besitz und Verkaufswert bleiben. [A] Der Knopf Feuerrate ist geteilt: oben Plus, unten Minus, einen eigenen Regler gibt es nicht. [V] Dazwischen zehn Felder: genutzte Stufen gefüllt, gedrosselte umrandet. Plus nimmt zuerst die Drosselung zurück („auf 5“, kostenlos) und kauft erst danach; ein Preis steht nur da, wenn der Tipp Geld kostet. Nach einem kostenlosen Tipp ruht das Kaufen 0,7 s, damit ein Doppeltipp nichts kauft.
- [A] Auch die Waffenstufe lässt sich sehr einfach senken und wieder anheben, genau wie die Feuerrate (25.12.2026, gebaut). Grund: Auf kleinen Schiffen begrenzt oft die Energiezufuhr, nicht der Preis. Das ist gewollt und soll so bleiben. [V] Kostenlos und jederzeit, auch an der Zwischenstation; Besitz und Verkaufswert bleiben.
- [A] Die Phantom (25.000) soll ihre Hitze etwas besser abführen, sodass man mit drei Waffen einigermaßen klarkommt (25.12.2026, gebaut: Kühlung 17 → 20, `BALANCE.md` 24).
- [A] Die Werkstatt warnt, wenn die Bewaffnung kein Dauerfeuer erlaubt, und rot, wenn sie zu schnell überhitzt. [V] Kein Hinweis bei Dauerfeuer, gelb mit einem Ausrufezeichen über 20 s, rot mit zwei bis 20 s, immer mit Sekunden und ohne Aufklappen. Der Knopf Feuerrate zeigt die Marke schon vor dem Kauf, wenn der Ausbau die Stufe verschlechtert. Ein Tipp auf die Marke erklärt sie und bietet „Passend drosseln“: Alle Waffen werden kostenlos so gestellt, dass Dauerfeuer durchhält, danach geht „Rückgängig“. Reicht das nicht, heißt der Knopf „So weit wie möglich drosseln“ und nennt Kühler als Ausweg. Spielstände von vor der stärkeren Hitze bekommen in Werkstatt oder Zwischenstation einmal einen Hinweis mit demselben Knopf, wenn das Schiff rot warnt.
- [A] Bei 100 ist die gesamte Bewaffnung gesperrt, bis die Hitze auf die Hälfte (50) gefallen ist (25.12.2026, gebaut). [V] Ein Strich am Balken zeigt die Stelle. Die Kühlung arbeitet kalt mit 60 %, ab Hitze 40 voll. Superwaffen heizen erst beim Auslösen.

## 9. Werkstatt, Hangar und Testgelände

### Werkstatt

- [A] Die Werkstatt ist grafisch: Das Schiff liegt groß in der Mitte, die Fassungen sitzen am Rumpf.
- [A] Es gibt ein echtes Inventar statt Listen; jede Waffe hat ein eigenes Icon. Upgrades lassen sich auf Waffen ziehen.
- [A] Die Werkstatt soll sich wie ein Spiel anfühlen, nicht wie eine Verwaltung: Viele Werte stehen nicht oder nicht auf den ersten Blick da.
- [V] Auf den ersten Blick stehen an einer Waffe nur Aussehen, Name, Stufe und drei Balken (Wucht, Tempo, Hitze), dazu Preise dort, wo man kauft. Vergleiche sind Pfeile. Schaden je Sekunde, Geschosszahl und ähnliche Werte stehen in keinem Waffenblatt; Beschreibungen stehen unter „Details“, seltene Handlungen (Zerlegen, Teilen, Verkaufen, Ausbauen) unter „Mehr“.
- [A] Der Kühler einer eingebauten Waffe steht im Waffenblatt offen neben Stufe, Feuerrate und Krit, als gleichartiger Knopf mit Preis, nicht unter „Mehr“. [V] Unter jedem Knopf zeigt ein kleiner Balken, was er ändert; berührt man ihn, zeigen es auch die drei großen Balken. Sinkende Hitze ist als wegfallender Abschnitt zu sehen.
- [A] Gesperrte Knöpfe nennen den Grund kurz und überall gleich: „Händler zu“, „zu wenig Geld“ (der Preis bleibt stehen), „erst einbauen“, „ausverkauft“, „bis Stufe n“.
- [A] An der Station zwischen zwei Etappen kann man an der Werkbank forschen; bauen geht dort nur mit dem, was im Lager liegt.
- [A] Waffenkombinationen lassen sich in der Werkstatt ausprobieren. [V] Dafür gibt es den Schießstand: Das große Schiff feuert mit der Spiellogik des Flugs auf ein einzelnes Ziel, einen Schwarm oder einen Panzer; Superwaffen löst man von Hand aus. Er kostet nichts, verbraucht nichts und ändert keinen Spielstand. Ausprobieren lassen sich eigene Waffen, entdeckte Rezepte, Rezepte im Angebot und freigeschaltete Basiswaffen, auch vor dem Kauf. Unbekannte Kombinationen werden erst nach dem Bauen gezeigt.
- [V] Kombinieren ist ein Ereignis: Die beiden Waffen fliegen aufeinander zu und verschmelzen mit Licht und Klang, das Ergebnis erscheint groß und feuert sofort. Eine neue Entdeckung wird eigens gefeiert. Das Bild dauert höchstens 1,2 s, Antippen überspringt es; gebaut ist die Waffe schon vorher.
- [V] Die Werkstatt ist eine Halle: Beim Betreten geht das Licht an, eine eingebaute Waffe rastet sichtbar ein, jede Stufe schließt ein Segment des Rings um die Fassung. Ohne Anlass bewegt sich nichts.
- [A] Keine Aktion wechselt von selbst Reiter, Bereich, Filter oder Rollhöhe: Kaufen, Verkaufen, Aufrüsten, Einbauen, Zerlegen, Schließen und die Rückkehr vom Schießstand lassen alles stehen. Ein gekauftes Rezept bleibt mit Haken unter „Neue Rezepte“ an seinem Platz. [V] Ausnahme ist das Ergebnisblatt nach dem Kombinieren.
- [A] Kacheln sind niedrig, damit viele auf den Schirm passen; kein Zeichen deckt ein anderes, das Bild oder den Namen. [V] Höhe 80 px, vier je Zeile ab 360 px Breite.
- [A] Das Blatt einer eingebauten Waffe hat weder „Details“ noch „Mehr“ und passt am Handy ohne Rollen ins Bild. [V] Ausbauen steht als Symbol oben im Blatt; Teilen, Zerlegen, Upgrades herausnehmen und Verkaufen gibt es danach im Lager. Einen Waffenkühler baut man an der leeren Fassung aus; steckt einer, zeigt das Blatt nach dem Ausbauen der Waffe gleich „Kühler ausbauen“. Die Eigenschaften stehen in einer Zeile, bei mehr als sechs mit „+3“ für den Rest; ein Tipp zeigt alle mit Namen und Erklärung. Am Handy im Querformat liegt das Blatt neben dem Schiff über die volle Höhe.
- [V] Beim Auswählen einer Waffe läuft im Blatt ein kurzer Probeschuss, der danach stehen bleibt.
- [A] Gefundene Waffen lassen sich verkaufen. [V] Erlös: 50 % des Händlerpreises der jeweiligen Stufe.
- [A] Was im aktuellen Schiff eingebaut ist, erscheint nicht im Lager, weder Waffen noch Geräte; mehrfach Vorhandenes steht mit der übrigen Anzahl da. Was nur in einem anderen Schiff steckt, bleibt sichtbar und einbaubar. [V] Ein Streifen an der Kachel und das Blatt nennen das andere Schiff. An der Werkbank bleibt alles wählbar, ganz Eingebautes trägt „eingebaut“.
- [A] Liegt keine Waffe frei im Lager, zeigt der Reiter „Waffen“ statt Leere Vorschläge: bis zu vier Kacheln mit Basiswaffen des Händlers für freie Plätze und dem Ausbau eingebauter Waffen, darunter „Neue Waffe erforschen“ mit einer noch nicht versuchten Kombination aus vorhandenen Zutaten. Der Tipp legt sie nur auf; ob sie geht, bleibt offen. Bei geschlossenem Händler bleibt allein dieser Weg. [V] Ein Vorschlag lässt sich im Blatt ansehen, kaufen und in einem Zug einbauen.
- [A] Eingebaute Geräte wählt, wertet und baut man nur am Schiff aus; unten stehen allein freie. [V] Ein freies Gerät bietet dort Einbauen, Aufwerten und Verkaufen offen an. Ist keines frei, stehen ein kurzer Satz und die Angebote des Händlers für leere Fassungen da. Eine leere Fassung antippen öffnet die passenden Geräte.
- [A] Beim Schiffswechsel sind die Waffen des vorigen Schiffs sofort wieder ausgerüstet, soweit Plätze da sind.
- [A] Verkauft wird über einen Korb: Ein Tipp auf eine Kachel legt ein Exemplar hinein, ein Tipp im Korb legt es zurück, ein Knopf verkauft alles zusammen und nennt den Erlös. Der Korb bleibt beim Rollen sichtbar. Das gilt für Waffen, Geräte und lose Upgrades. Ziehen geht weiterhin, gedrückt halten zeigt das Blatt.
- [A] Was im aktuellen Schiff eingebaut ist, steht nicht zum Verkauf. Steckt etwas in einem anderen Schiff, ist es verkäuflich, und der Verkauf warnt vorher mit dem Namen des Schiffs. Letztes Exemplar, hohe Stufe ([V] ab 4) und eingebaute Upgrades sind im Korb gezeichnet; nur dann oder bei fremd Eingebautem folgt eine einzige Rückfrage. Danach lässt sich der ganze Verkauf zurücknehmen, [V] solange der Erlös noch da ist und sich am Lager nichts geändert hat.
- [V] „Doppelte Stufe 1“ legt von jeder Waffe und jedem Gerät der Stufe 1 alles bis auf ein Exemplar in den Korb. Wer den Verkauf verlässt, leert den Korb, ohne etwas zu verlieren; Verkauftes bleibt Zutat an der Werkbank.

| Bereich | Gebaut [V] | Entworfen [V] |
|---|---|---|
| Schiffsbucht | großes Schiff, Waffenfassungen, Kanzel, Feuerkegel in Schussrichtung, Anzeigen für Wucht, Hitze und Energie, Schießstand, Schiffswechsel, Gerätefassungen, Wingmen | Schussbahnen |
| Lager | je ein Raster für Waffen mit Upgrades und für Geräte | ein Raster für allen Besitz mit Filtern |
| Werkbank | Liste aller Fusionen | zwei Zutaten und Ergebnis, Rezeptbuch |
| Händler | Basiswaffen der Stufe 1, Geräte | höhere Stufen, zehn Rezepte, Verkauf mit Rücknahme |
| Pilotenleiste | – | Attribute kaufen |

[V] Ziehen und Ablegen; alles geht auch durch Antippen:

| Gezogen | Abgelegt auf | Ergebnis |
|---|---|---|
| Waffe aus dem Lager | Fassung | ausrüsten |
| Waffe aus dem Lager | gleiche Waffe gleicher Stufe | Waffe der nächsten Stufe |
| Waffe aus dem Lager | andere Waffe gleicher Stufe | Fusion |
| Waffe aus dem Lager | passende Waffe anderer Stufe | Wahl der Stufe mit Preis |
| Upgrade | Waffe im Lager oder in einer Fassung | einbauen |
| Waffe aus einer Fassung | andere Fassung | tauschen |
| Waffe aus einer Fassung | Lager, auch auf eine Kachel | ablegen, nie verschmelzen |

Aufteilung für Handy, Tablet und PC sowie die weitere Bedienung: `WERKSTATT.md`, Abschnitte 1 und 2.

### Hangar

- [A] Schiffe kauft man in der Phase zwischen den Runden, direkt aus der Werkstatt heraus, ohne Umweg über das Hauptmenü. Der Schiffskauf ist ein fester Bestandteil des Spiels und muss von Anfang an sichtbar sein, nicht erst mit dem zweiten Schiff (25.12.2026, gebaut). [V] Beim Händler gibt es dafür eine Abteilung „Schiffe“, die Schiffsleiste der Werkstatt ist immer da; nach Kauf oder Zurück landet man wieder in der Werkstatt.

- [V] Entworfen: Der Hangar dient nur noch dem Vergleichen, Kaufen und Wählen von Schiffen. Gebaut: Reiter „Schiffe“ mit Klassen, Vergleich zum aktiven Schiff, Kauf (mit Rückfrage bei mehr als der Hälfte der Credits) und Wechsel; Reiter „Ausbau“ mit den Attributen. Gesperrte Schiffe nennen die Mission, ab der es sie gibt. Die Ausrüstung liegt in der Werkstatt.

### Prüfstand (Entwicklermodus)

- [A] Ein Schiff frei zusammenstellen und damit in eine beliebige Mission starten. [V] Wählbar sind Schiff, Waffen je Platz mit Stufe, Feuerrate, Krit und Kühler, Geräte, Ausbau, Wingmen; Schnellwahl „Alles leer", „Mittel", „Voll" und „Mein Schiff". Hitze gegen Kühlung und Energie stehen immer im Bild.
- [V] Start in jeder Etappe jeder Mission oder direkt beim Wächter bzw. Boss. Danach zurück in den Prüfstand; die letzten acht Zusammenstellungen bleiben, jede lässt sich als Text weitergeben.
- [V] Streng getrennt vom Spielstand: kein Geld, keine Beute, kein Fortschritt, auch nicht bei Absturz oder Neuladen. Im Bericht sind solche Flüge als Prüfstand vermerkt.
- [A] Szenarien stehen für alle im Hauptmenü, nach Leveln geordnet, mit je drei Ausrüstungen. [A] Was sie kosten dürfen, folgt aus dem Geld, das man bis dahin verdient hat: „Tight“ hat die Vormission gerade geschafft, „Fitting“ hat dazu einmal wiederholt, „Strong“ noch einmal. [V] Beträge und Herleitung stehen in `GELDKURVE.md`; Mission 7 bis 11 sind bisher Sollwerte. [A] Die Frage nach dem Geld im Fragebogen entfällt. Der Weg über den Prüfstand in der nächsten Zeile ist überholt.
- [V] Szenarien: Über den Prüfstand sind die 30 Prüfszenarien erreichbar, als ganze Mission oder nur die Bossetappe. Nach jedem Flug stehen oben zehn Kennzahlen, darunter ein Gesamturteil („zu leicht“, „genau richtig“, „zu schwer“), freiwillig einzelne Urteile zu Gegnern, Boss und Geld, ein Notizfeld und aufklappbar alle Messwerte; ein Tipp führt zum nächsten Szenario. Die Liste zeigt die eigenen Urteile; sie stehen auch im Exporttext.
- [V] Spiegelbild (Probe im Prüfstand, Vorstufe von Mission 9 in `KAMPAGNE.md`): Der Gegner ist das eigene Schiff mit genau den eingebauten Waffen, spiegelverkehrt gesteuert. Zuerst erscheinen Ebenbilder mit je einer dieser Waffen, dann das Duell: Phase 1 mit zwei Waffen, Phase 2 mit allen und der nachgeahmten Schiffsfähigkeit, zuletzt zerbricht das Bild in zwei Teilbilder und Narziss. Wer das Bild in einen Eiszapfen lenkt, zerschlägt seinen Schild und lähmt es kurz. Sein Leben folgt dem eigenen Schaden, seine Angriffe den Regeln für Gegnerwaffen (angekündigt, begrenzt). Umrüsten geht nach jedem Versuch mit einem Tipp; der Spielstand bleibt unberührt.
- [A] Flugbericht, 24.12.2026: „Da müssten mehr Metriken drinstehen. Es fehlt eine Möglichkeit, dir die Metriken rüberzukopieren. Dauer, gesamter verursachter Schaden, gesammeltes Geld, gesammelte Upgrades, zerstörte Gegner, Dauer für Endgegner. Und weitere Metriken. Werde kreativ. Lieber zu viele Daten sammeln. Alles dokumentieren, auch Waffen, Schiff. Falls das Szenario mal geändert wird. Parameter des Szenarios, der Welt und Ausstattung, Preis der Ausstattung.“ [V] „Bericht kopieren“ (und „Teilen“, wo das Gerät es kann) nach jedem Szenario, „Alle Berichte kopieren“ in der Liste, je Szenario der letzte Flug. Der Text enthält Szenario mit Prüfsumme, Welt, Ausrüstung samt heutigen Neupreisen, Gerät, Messwerte je Abschnitt (Wellen, Wächter, Boss), Urteile und Notiz, sonst nichts über die Person. Nach Flügen der Kampagne gibt es den Knopf nur im Entwicklermodus. Gespeichert werden dort die letzten 20 Flüge, Verlauf und Ausrüstung im Einzelnen nur beim letzten. Das Mitschreiben ändert am Flug nichts.
- [A] Rückmeldung vom 24.12.2026: „Auch mal ein Level ohne das eigene Schiff, mit 5 Waffen und nur aufzuladende Schüsse und davon 3 Skillshots …“, dazu die Klarstellung: „… dass existierende Waffen (nicht zwingend schon entdeckt) vordefiniert in einem Flugzeug stecken (muss kein kaufbares sein) und dann muss man da fliegen.“ Keine neue Mechanik, keine neuen Waffen.
- [V] Sondereinsätze (unter „Proben“ über den Szenarien): drei Flüge mit einem festen Leihflugzeug, das es nirgends zu kaufen gibt, je eine eigene Etappe von zwei bis drei Minuten mit Boss. Bedienung, Hitze und Energie wie im normalen Flug. „Fünf Schuss“ (Morgenstern): Donnerkeil, Sprengkopf, Schockwelle, Geschosshagel, Blitzwespen, alle nur aufgeladen. „Der Schwarm“ (Hornisse): nur Suchendes. „Auf Armlänge“ (Glutfaust): nur Flammen und Wellen. Vor dem Start sieht man Flugzeug und Waffen; der eigene Spielstand bleibt unberührt, und keine Waffe gilt danach als entdeckt. Offen: wohin die Einsätze endgültig kommen und was sie einbringen (Vorschlag: freiwillig in der Kampagne, mit eigener Belohnung).
- [A] Rückmeldung vom 24.12.2026: „Der Schwarm“ und „Auf Armlänge“ sind zu leicht, die Gegner im Schwarm „eher öde“. [V] Umgesetzt: weniger Drohnen und Kamikaze, dafür Schützen, Jäger, Fächer und Stürze, dazu Gruppen von der Seite und von hinten. Im Schwarm geht es ums Ausweichen; auf Armlänge halten viele Gegner oben und müssen geholt werden. Goliath hat dort 1,9-mal, Hydra 1,75-mal so viel Leben wie sonst. „Fünf Schuss“: Boss „genau richtig“ und unverändert, der Weg dorthin war „zu leicht“ und ist jetzt fordernder: Linien für den Donnerkeil, dichte Gruppen für den Sprengkopf, Ansturm für die Schockwelle, dazu Gruppen von der Seite und von hinten.

### Kernschmelze

- [V] Probe mit dem eigenen Schiff unter „Proben“, Stärke wie Mission 7, etwa 3:30 lang. Entwurf: `KAMPAGNE.md`, Mission 7. Werte: `SP.KERN` und `SP.KERNWERK` in `js/data/kern.js`.
- [A] Jeder eigene Schuss heizt den Reaktor, auch von Co-Pilot und Wingmen. [V] Gezählt wird möglicher Schaden je Zeit, nicht die Geschosszahl. Dauerfeuer mit der Ausrüstung von Mission 7 füllt den Balken in knapp 9 s, auch die stärkste nicht unter 5 s. Feuer heizt anderthalbmal, Eis halb so stark, rohes Eis kühlt.
- [A] Raketenwerfer muss man ausschalten, Geschützen mit geraden Projektilen weicht man aus. [V] Werfer sind breite, schwankende Kästen mit Klappe, Rohre schmale Läufe mit sichtbarer Schussbahn. Raketen lassen sich abschießen, zerschellen an Wänden und verglühen mit ihrem Werfer. Selbstzielende Waffen lassen Rohre aus.
- [V] Zwei Tore versperren den Weg: aufschießen oder mit Schaden hindurch. Blaue Ventile nehmen 25 % Hitze weg. Ohne Schuss kühlt der Reaktor in 10 s ganz ab.
- [V] Voller Balken: 1,8 s Ansage, dann kostet eine Hitzewelle ein Viertel von Hülle und Schild und der Balken fällt auf die Hälfte. Wer sofort schweigt, wendet sie ab. Sie tötet nie.
- [V] Man startet mit stummen Waffen; Schrift im Bild, Reaktoranzeige und pulsierende Knöpfe sagen es.
- [V] Boss Janus: das heiße Gesicht ist unverwundbar und hat zwei Schulterwerfer, das kalte ist verwundbar, und Treffer darauf heizen nicht. Ab 35 % Leben heizt nichts mehr. Danach flieht man rund 15 bis 20 s durch die einstürzende Anlage; erst draußen ist die Mission geschafft.
- [V] In jeder Mission: Langer Druck auf einen Waffenknopf schaltet alle Waffen stumm oder wieder an (Tastatur: 0), einmal mit Hinweis im Bild. [A] Aufladewaffen mit Handauslösung lösen dabei nur aus. [V] Ist das Schiff stumm, schaltet langer Druck auch auf ihnen alles wieder an, ohne sie auszulösen.

### Echo

- [V] Probe mit dem eigenen Schiff unter „Proben“, Stärke zwischen Mission 9 und 10, etwa 3:40 lang. Entwurf: `KAMPAGNE.md`, Mission 10. Werte: `SP.ECHO` und `SP.ECHO_LEVEL` in `js/data/echo.js`.
- [A] Eingezahlte Zeit bleibt im Knoten und summiert sich über die Runden (27.12.2026). [V] Eine neue Etappe beginnt bei null, auf dem letzten Knoten muss man selbst stehen.
- [V] Derselbe Abschnitt wird mehrmals geflogen, jeder frühere Durchgang fliegt als blasses Lichtschiff mit denselben Schüssen mit. Am Ende muss in jedem Nervenknoten ein Schiff stehen, das eigene oder ein Echo. Offen sind die Knoten 2,4 s, 1,5 s darin genügen; zwei schafft niemand allein.
- [V] Erklärt wird es im Bild: Das Schiff fliegt seinen Weg rückwärts, ein Lichtschiff löst sich, eilt denselben Weg zu seinem Knoten voraus, und der trägt danach seine Nummer. In freien Knoten blinkt der Umriss des eigenen Schiffs. Der einzige Satz: „Sei diesmal woanders.“
- [V] Echos spielen Weg und Schüsse nach der Zeit im Durchgang ab, gleich bei jeder Bildrate, jedem Zufall und jeder Bildschirmgröße. Sie werden nicht getroffen, feuern halb so viele Geschosse mit doppeltem Schaden und sind in der Zahl begrenzt. Der Skill wird nicht aufgezeichnet.
- [V] In jedem Durchgang dieselben Gegner, dazu eine neue Gruppe. Der Leib selbst wirft Reihen von Samen mit einer Lücke und spuckt aus Drüsen am Rand, die vorher anschwellen.
- [V] Wer keinen freien Knoten hält, fliegt nur diesen Durchgang noch einmal, mit einer anderen neuen Gruppe und etwas länger offenem Knoten. Das ist nie eine Niederlage; Beute gibt es dabei nicht. „Noch einmal“ nach einer Zerstörung beginnt in der erreichten Etappe.
- [V] Boss Matriarchin: zu unverwundbar, offen nur, solange alle drei Knospen besetzt sind. Überlebt sie, wiederholt sich nur der letzte Durchgang. Keine Explosion: Der Leib wird hell, die Echos verschmelzen mit dem Schiff.
- [V] Belohnung der späteren Mission: ein zweites Exemplar der eigenen Hauptwaffe, höchstens Stufe 8. Die Probe nennt sie nur.

### Schleichflug „Schlafende Riesen“

- [A] „Wie wäre es auch mit einem Schleichlevel, wo man mit Waffen auf keinen Fall weiterkommt, weil da übermächtige Gegner sind, die einen aber nicht angreifen.“ Man fliegt einfach hindurch, etwa mit Licht am Schiff und ohne Waffen; darauf muss man erst kommen, dann ist es einfach. Durchballern ist ziemlich schwierig.
- [V] Vier Riesen: Schläfer, Zieher, Schleier und am Ende die Alte. Sie greifen nie von sich aus an. Friedlich, unruhig und wach unterscheiden sich in Farbe und Form (Augen geschlossen, Spalt, weit offen mit Stacheln).
- [V] Eigene Schüsse machen unruhig, ebenso Rempler und Hast: wer dicht neben einem Riesen schnell fliegt. Auge, zitternde Haut und ein steigender Ton kündigen es an; wer ruhig bleibt, hört ihn weiterschlafen. Zufall entscheidet nie. Ein Treffer weckt sofort und schreckt Nachbarn auf. Nach 4 s Stille beruhigen sie sich. Wer aufwacht, ist übermächtig.
- [V] Es ist finster. Licht am Schiff zeigt einen Ausschnitt um das Schiff, die Riesen weichen ihm träge aus, Rempler und Hast stören weniger. Ohne jede Waffe geht es auch, nur sieht man fast nichts. Ruhige Riesen richten nie Schaden an, Felsen schon. Wache Riesen und ihre Angriffe sind immer voll zu sehen.
- [V] Dauer rund 1 Minute. Friedlich lohnt sich am meisten: Bleibt bis zum Schluss alles still, gibt es 9 000 Credits dazu, mehr als für alle Abschüsse zusammen.
- [V] Waffen ausbauen und Waffen im Flug ausschalten gelten gleich. Ein leeres Schiff bleibt hier leer (sonst feuert die Startwaffe). Wingmen schießen nur, wenn das Schiff schießt.
- [V] Kein Text verrät die Lösung. Hinweise geben Glimmer, denen die Riesen Platz machen, und nach zwei Niederlagen ein Wrack mit brennender Lampe und leeren Waffenplätzen. Kein Boss: Die Alte wacht sanft auf und gibt den Weg frei.
- [V] Als erste der „Proben“ über den Szenarien (Entwicklermodus), mit dem eigenen Schiff; ein Tipp führt in die Werkstatt und einer zurück. Der Flug ändert den Spielstand nicht, das Umrüsten in der Werkstatt schon. Danach lässt sich der Flugbericht kopieren; als Versuch einer Mission zählt der Flug nicht. Später Mission 3 (`KAMPAGNE.md`).

### Testgelände

- [A] Ein Testmodus, in dem sich alle Waffen prüfen lassen; am PC steht dafür der Platz neben dem Spielfeld zur Verfügung.
- [V] Endlose, harmlose Ziele, bis zu fünf beliebige Waffen, Stufe und Upgrades wählbar, alle Drops per Knopf. Nichts wird gespeichert.

## 10. Wirtschaft und Fortschritt

- [A] Credits sind die einzige Währung. [V] Eigene Crafting-Materialien gibt es nicht.
- [A] Im Flug droppen Münzen. Eingesammeltes bleibt auch nach einem Scheitern erhalten.
- [A] Im Flug gibt es vorerst 10 % weniger Münzgeld. Gebaut [V]: Jeder sechste Abschuss eines kleinen oder mittleren Gegners lässt nur eine kleine Münze fallen, Bosse bringen 10 % weniger.
- [A] Nach jedem Flug gibt es viel Geld. Richtwerte: rund 10 000 auch im gescheiterten ersten Flug, rund 5 Mio für die Maximalausstattung, 7 bis 10 Mio über die ganze Kampagne. [V] Mit 1,5 Versuchen je Mission sind es entworfen 6 bis 7 Mio.
- [A] Rückmeldung vom 24.12.2026: Die Aegis war zu schnell voll ausgebaut. Ab Mission 5 gibt es rund 20 % weniger Credits; die Summe über die Kampagne sinkt entsprechend.
- [A] Die meisten Waffen sind viel billiger als in der ersten Preisliste. Nach der ersten Runde sind eine Superwaffe und einige Upgrades bezahlbar.
- Gebaut: Die Kanone, ohne die es keine Superwaffe gibt, ist von Anfang an kaufbar.
- [V] Geräte, für die ein Schiff keine Fassung mehr hat, werden beim Laden einmalig zum heutigen Preis samt Aufwertungen erstattet; das Menü weist darauf hin.

Gebaut [V]:

| Thema | Regel |
|---|---|
| Startkapital | 0 (`GELDKURVE.md`) |
| Einnahmen je Sieg, ohne Erstbonus | rund 17 000 / 34 000 / 52 000 / 95 000 / 138 000 / 202 000 / 317 000 / 560 000 / 765 000 / 1 160 000 in Mission 1 bis 10, samt Prämie (`BALANCE.md` 17.7) |
| Münzen | sechs Aussehen nach Wert, von der kleinen Münze bis zum Sternkern; zählen erst beim Einsammeln, nach einem Sieg automatisch |
| Prämie und Erstbonus | nur bei einem Sieg; der Erstbonus einmal je Mission |
| Ausgaben | Schiffe, Zusatzgeräte und Aufwertung, Waffenkühler, Attributstufen, Basiswaffen |

Entworfen [V]:

- Eine bereits abgeschlossene Mission bringt beim Wiederholen die Hälfte (`WIRTSCHAFT.md`, Abschnitt 1.3).
- Der Händler verkauft Bausteine auch in höheren Stufen (`WIRTSCHAFT.md`, Abschnitt 2.2). Sie kosten auf Stufe 1 zwischen 500 und 2 000; der Händler führt Stufen bis eine unter der höchsten freigeschalteten Mission. Gebaut bis zur Umstellung auf die 13 Bausteine: Jedes weitere Stück derselben Basiswaffe wird teurer; nach 0/1/2/3/4/5/6 abgeschlossenen Missionen reicht der Vorrat bis Stufe 2/3/3/4/4/5/6. Höhere Stufen entstehen nur mit Funden.
- Die Summen für Maximalausstattung und Kampagne stehen in `WIRTSCHAFT.md`, Abschnitt 2.9; gerechnet sind sie mit 1,5 Versuchen je Mission, Bausteinpreisen von 500 bis 2 000 und dem Verkaufserlös von 50 %.

### Fortschrittsziel

- [A] Am Ende der Kampagne soll man das höchste Schiff mit fünf Waffenplätzen haben, die meisten Waffen darauf auf Stufe 9 oder 10 und viele Attribute auf einem sehr hohen Wert.
- [A] Das soll in 1–2 Stunden aufgehen; der frühere Richtwert von zwei bis drei Durchgängen je Mission ist damit überholt. [V] Gerechnet wird mit 1,5 Versuchen je Mission, zusammen rund 80 Minuten (`WIRTSCHAFT.md`, Abschnitt 1.4).
- [V] Das höchste Schiff der Kampagne ist der Seraph, das teuerste überhaupt der Juggernaut. Gerechnet ist mit der Aegis: Ein guter Spieler, der jede Mission im ersten Versuch schafft, erreicht rund 90 % der Maximalausstattung und den Rest durch freiwilliges Wiederholen (`WIRTSCHAFT.md`, Abschnitt 2.9).

## 11. Später

- [A] Wingmen mit eigenen, aufrüstbaren Schiffen.
- [A] Schiffe, die sich auch durch ihre Basisausstattung unterscheiden.
- [O] Cloud-Spielstände über Geräte hinweg.

## 12. Arbeitsweise

Dieser Abschnitt beschreibt, wie am Spiel gearbeitet wird. Die Rollenbeschreibungen liegen in `.claude/agents/`.

- [A] Gestaltung wird ohne Rückfrage entschieden: Die Umsetzung trifft eine Wahl, nennt die Annahme, und der Auftraggeber korrigiert am Ergebnis.
- [A] Die Hauptsitzung orchestriert nur und setzt nichts selbst um.
- [A] Zwei bis drei Umsetzer arbeiten parallel in getrennten Git-Arbeitskopien, die regelmäßig zusammengeführt werden. Regeln dazu: `ARCHITEKTUR.md`, Abschnitt 5.4.
- [V] Nach jedem Schritt läuft die Standardprüfung `tools\pruefen.ps1` (`ARCHITEKTUR.md`, Abschnitt 5.2).

Feste Agenten-Rollen [A]:

| Rolle | Aufgabe |
|---|---|
| Anforderungen | hält diese Datei und `TODO.md` aktuell und widerspruchsfrei |
| Architekt (Modell Fable) | verantwortet `ARCHITEKTUR.md` und definiert Aufgaben für andere Agenten |
| Refactoring | räumt den Code auf |
| UI/UX | entwirft Bedienung und Oberfläche (`UIUX.md`, `WERKSTATT.md`) |
| VFX | entwirft Effekte (`VFX.md`) |
| QM | sichert dauerhaft die Qualität |
| Balancing | tariert die Spielwerte und die Wirtschaft aus (`BALANCE.md`, `WIRTSCHAFT.md`) |
| Leveldesign | entwirft und baut Missionen, Bosse und Gelände |
| Gegnerdesign | entwirft Gegner, Formationen und Zwischengegner (`GEGNER.md`) |
| Waffendesign | entwirft Waffen und Crafting |
| Sound | verantwortet Ton und Musik |
