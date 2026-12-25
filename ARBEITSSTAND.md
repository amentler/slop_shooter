# Arbeitsstand

Für alle, die gleichzeitig an diesem Repo arbeiten. Wer etwas beginnt oder abschließt, passt die Liste an.

## Übergabe Laptop B an Laptop A, 25.12.2026, 01:35 Uhr

Laptop B ist über Nacht aus, Laptop A läuft weiter und **darf alles hier übernehmen**, auch die Missionen 7 bis 11. Das geht den Zuständigkeiten weiter unten vor. Bitte hier eintragen, was ihr angefangen oder fertig habt; Laptop B holt
morgen zuerst `main` und liest diesen Abschnitt.

`main` (d1af56a) ist voll geprüft. Die folgenden Zweige sind **unfertig**, nicht ungeprüft auf `main` nehmen. Reihenfolge:

1. **`laptop-b-einbau`** (2a6ce80): `main` plus Fehlerpaket 2 und Zusammenstoß mit Abprall bis 2a44b48. Konflikte gelöst, erst 3 von 23 Prüfungen gelaufen (OK).
   Dann **`laptop-b-zusammenstoss`** (5b84933) aufnehmen: Vorwarnung 0,8 s für Gegner von der Seite, Rammen von oben erst nach 0,6 s, kein Feststecken zwischen Riesen. Konflikt in `js/gfx/einfluege.js`: zwei Arbeiten an den
   Einflug-Pfeilen (Lesbarkeit über dem eigenen Feuer, neue Vorwarnung), beides behalten. Volle Prüfung, `tools/soll.txt` neu messen (Abweichungen sind gewollt), dann `main`.
2. **`laptop-b-energie`** (9a34ad3, enthält 2a44b48): Überhitzung sperrt bis 50, Energie 0 legt das Schiff 2 s lahm (`js/game/strom.js`, `SP.AUSFALL`, `BALANCE.md` 22). Nur Selbsttest gelaufen (1173 OK). Konflikt in `js/gfx/shapes.js`:
   Lackierungen und durchscheinende Schiffe behalten. Fehlt: volle Prüfung, `soll.txt`, Bilder vom Ausfall bei 390×844, Leihflugzeug und Echo.
   Offen: Im normalen Flug fällt die Energie nie aus, bei Dauerfeuer nur in Mission 10 (passende Ausrüstung) oder in Mission 7 bis 10 (starke Ausrüstung). Der Auftraggeber will, dass man auf die Energie achten muss.
   Vorschlag `SP.ENERGY.gen` 10 → 8, nur gerechnet; bitte messen.
3. **`laptop-b-kampagne`** (93044f9): Kampagne mit elf Missionen, noch nicht eingeschaltet. Gebaut: Umbau der Missionen 1, 2, 4, 6 und 8, Belohnungen, Zusatzeinsätze, Spiegelbild mit schwererem Weg und Auftritt gegenüber dem eigenen
   Schiff. Konflikt in `index.html` (Skriptliste). Volle Prüfung abgebrochen; Selbsttest in Fassung 2: 1 Fehler von 1098, vermutlich behoben, nicht nachgeprüft.
   Fehlt: volle Prüfung; Selbsttest-Blöcke `ansage`, `welten`, `blatt` in Fassung 2; Test für Auftritt und Waffenreihe; Werte (Leihflug, Echo und Kernschmelze zu leicht, Schlund und Spiegelbild für den Messpiloten zu schwer, Boss der
   Zitadelle mit 30 s zu kurz) erst nach Punkt 1, 2 und der neuen Aegis messen. Dann einschalten, vom Auftraggeber freigegeben. Vorher muss die Umrechnung der Spielstände überall laufen, sonst kann eine ältere Fassung im
   Zwischenspeicher Fortschritt verwerfen.
4. **Achievements, nicht begonnen:** Der Auftraggeber hat zum Geld für Achievements nichts gesagt. Die kleinen Beträge aus ad6b5dd (zusammen 205 901) wieder einsetzen (`js/data/achievements.js`, `js/ui/achievements.js`, Tests), die Titel behalten,
   nichts nachzahlen. In `SPIELDEFINITION.md` „Kein Geld als Belohnung“ als seine Vorgabe streichen, ebenso `ARCHITEKTUR.md`.
5. **Zu melden an euch:** Das Szenario „Auf Armlänge“ ist mit dem neuen Zusammenstoß vermutlich zu hart (4 von 4 Testreihen nicht geschafft), „Der Schwarm“ etwas schwerer. Im Spiegelmeer kann eine schräge Platte das Schiff am unteren
   Rand etwa 0,3 s überdecken (schon vorher so).

Der alte Zweig `laptop-b` ist überholt, sein Inhalt steckt in `main`.

## Gerade in Arbeit

| Thema | Betroffene Dateien |
|---|---|
| **Laptop A:** Trefferwirkung (Stoß, Betäubung, Waffenausfall), Fingerfaktor in `pointermove` auf 1,0, Spiegelbild (Zweig `treffer`) | `js/game/impact.js`, `SP.IMPACT`, `js/game/core.js` (nur Fingerfaktor), `js/*/spiegelbild.js` |
| **Laptop A:** Szenarien nach Stufen, je drei Konfigurationen, für alle Spieler offen (Zweig `szenarien`) | `js/model/szenarien.js`, `js/ui/szenarien.js` |
| **Laptop A:** kleine Verbesserungen der Bedienung (Zweig `ux`): Warnung bei wenig Leben, Steuerhinweis im ersten Flug, Siegfenster, Zurück-Taste, Beute-Kürzel, Vibration trotz „aus“ | `js/ui/shell.js`, `js/ui/views.js`, `js/ui/langdruck.js`, `css` |
| **Laptop A:** Schaden der Gegner samt `SP.IMPACT.cap` (Mission 7 bis 11 jetzt bei Laptop B, siehe Vorgaben Punkt 10) (Geschosstempo ist fertig) | `BALANCE.md`, `tools/balance/bal.js`; nur einzelne Zahlen in `js/data/balance.js`, `levels-more.js`, `levels-end.js`, `world.js` |
| **Laptop A:** Bausteine Treibstofftanks, Mauer, Schließtor und Geschosswand (`KAMPAGNE.md` Schritt 2), prüfbar mit `?mech=`; danach Resistenzen der Bosse (`js/game/resistenz.js`) | neu `js/game/mech-*.js`, `js/gfx/mech-*.js`, `js/tests/mech-*.js` |
| **Laptop B:** Kampagne mit elf Missionen fertig bauen und einschalten, alle Missionen samt 7 bis 11 (`KAMPAGNE.md`) | `js/data/levels*.js`, Spielstand |

An diesen Dateien bitte nichts Größeres umbauen, ohne sich vorher abzustimmen.

## Vorgaben des Auftraggebers vom 25.12.2026

Direkt an Laptop B gesagt, hier vollständig hinterlegt, damit beide Rechner sie kennen. Laptop B baut sie; abends wird er ausgeschaltet und macht am nächsten Tag weiter. Zahlen mit „Start“ sind unsere Auslegung.

1. **Zusammenstoß** (in Arbeit, Zweig `fehlersuche`): In einen Gegner zu fliegen macht immer massiven Schaden und ist in jedem Fall zu vermeiden. Auch ein kleiner, leichter Gegner zieht mindestens den eigenen Schild einmal
   komplett herunter. Start bei leerem Schild: 25 % der Hülle; mittlere, Zwischengegner und Bosse kosten zusätzlich 15 / 30 / 40 % Hülle.
2. **Abprallen** (gehört zu 1): Man fliegt nicht durch Gegner hindurch. Kleine können zerplatzen, dann geht es weiter. Mittelschwere (etwa mit eigenem Schild) und Zwischengegner gehen davon nicht kaputt: Man stößt an und wird
   zurückgeworfen, blinkt rund 2 s, schießt nicht und ist unverwundbar, damit man nicht sofort wieder anstößt und seinen Weg korrigieren kann. Der Gegner darf dabei beiseitegestoßen werden.
3. **Überhitzung** (in Arbeit, Zweig `hitze-energie`): Die Hitze muss mindestens um die Hälfte fallen, bevor die Waffen wieder funktionieren. Er nannte als Möglichkeit auch langsameres Schießen; gebaut wird die klare Sperre bis 50 %.
4. **Energie auf 0** (gehört zu 3): Das Schiff steht 2 s still und ist aus, ohne Schild, ohne Waffen, ohne alles. Das soll schlimmer sein als überhitzte Waffen, damit man wirklich darauf achtet und etwas abschaltet.
   Start: danach 30 % Energie, Vorwarnung bei 25 und 10 %.
5. **Kampagne mit elf Missionen** (in Arbeit, Zweig `sicherung-platz`): Fertig einbauen und einschalten. Er sieht sie sich erst danach an, fast alles sei abgestimmt; auf sein Urteil zu den Konzeptmissionen wird nicht mehr gewartet.
6. **Achievements** (fertig, auf `main`). Rund 60 Stück, Medaillen je Mission, Belohnung Lackierungen und Titel, kein Geld, nie Waffen.
7. **Fehlersuche** im ganzen Code unter `js/` (gelesen; Paket 1 behoben und geprüft, wird eingebaut; Paket 2 in Arbeit): jeder Fund mit Selbsttest bewiesen, klein behoben, einzeln eingecheckt.
8. **Wuchtigere Treffer am Spieler**: Die Wirkung gegnerischer Treffer soll stärker zu spüren sein, wie ein echter Aufprall. Liegt laut Auftraggeber bei Laptop A.
9. **Waffen** (Laptop A): am Ende 1000 Kombinationen, aber nur sinnvolle; fehlende Grundarten dürfen dazukommen. Ideen in `IDEEN.md`.
10. **Mission 7 bis 11 liegen bei Laptop B** (Ansage des Auftraggebers, wir haben dort den neueren Stand): Laptop A arbeitet bitte nicht weiter an Mission 7 bis 10. Neu sind 7 Kernschmelze, 8 Schlund, 9 Spiegelbild, 10 Echo,
    11 Herzwerk (`KAMPAGNE.md`). Spiegelmeer, Zwielicht und Treibjagd werden Zusatzeinsätze, ihre Feinabstimmung lohnt nicht mehr. Messungen erst nach den Punkten 1 bis 4. Gibt es bei Laptop A noch nicht hochgeladene Werte für
    Mission 7 bis 10, bitte hochladen oder hier nennen, wir übernehmen sie.

Die Zweige liegen inzwischen auf GitHub, siehe Übergabe oben.

## Zuletzt dazugekommen

- Achievements, Medaillen und Lackierungen: `js/data/achievements.js` (Katalog, Grenzen, Farben) und die gleichnamigen Dateien in `js/model`, `js/game`, `js/ui`. **Für Laptop A:** Das Ergebnisfenster ist unberührt; `SP.erfolge.letzterFlug()` liefert, was der Flug brachte (`ARCHITEKTUR.md`). Die Texte sind schon englisch
- Lesbarkeit, zweiter Teil: Warnungen pulsen zwischen Rot und Hell, Raketen und Einflug-Pfeile liegen über dem eigenen Feuer; bei Phasenwechsel und Tod eines Bosses zerspringen die Gegnergeschosse an einem Ring, beim Tod dazu kurze Zeitlupe (`js/gfx/bosswelle.js`, nach `deaths.js` laden)
- Fehlersuche, Paket 1 (Beweise in `js/tests/fehler.js`): zwei Tabs überschreiben sich nicht mehr still, voller oder gesperrter Speicher wird gemeldet, unlesbare Stände bleiben aufgehoben (`js/model/save.js`, `js/ui/speicher.js`). Wer in den Spielstand schreibt, nimmt `SP.persist` und prüft bei Bedarf `SP.gespeichert`; bei Platznot weichen erst die Flugberichte, dann die Sicherungen. Schalter für reduzierte Blitze (`FX.blitzK()` für alles nehmen, was das ganze Bild aufhellt), gemerkte Qualitätsstufe, Ton der Münzen, Prämie bei „Etappe neu starten“ nur einmal
- Kampagne nach Listen: `js/data/kampagne.js` (Reihenfolge, Zusatzeinsätze, Vorrat des Endlosmodus) und `js/model/kampagne.js` (Umrechnung der Spielstände in jede Richtung). Aktiv ist weiter Fassung 1, für den Spieler ändert sich nichts. **Fassung 2 darf erst aktiv werden (`SP.KAMPAGNE.aktiv`), wenn dieser Stand überall läuft: auf beiden Rechnern, auf der privaten Seite und auf der Seite bei GitHub.** Ein älteres Spiel wirft beim Laden den Fortschritt in den Konzeptmissionen weg. Vorher noch zu lösen: Ist der Browserspeicher bis auf wenige Kilobyte voll, belegt die Sicherung den Rest, und danach lässt sich nichts mehr speichern
- Echo als Probe: `js/data/echo.js`, `js/game/echo.js`. Kleine Berührungspunkte: `sys.strahl` (Strahl für fremde Schützen, `combat.js`), `w.traeger` (`fronts.js`), `S.weltTempo` (`welt.js`), `L.probe` (`flugblatt.js`)
- Schleichflug umgebaut (`SONDEREINSAETZE.md` 1): Finsternis mit Lichtausschnitt (`gfx.dunkelheit` in `js/gfx/koloss.js`), rund 1 Minute, Hast und Rempler stören, Friede bringt mehr als Schießen (`friede` in `SP.SCHLEICH`)
- Spiegelbild als Probe (Prüfstand, Proben): eigenes Schiff gegen seine Kopie, `js/data/spiegelbild.js` und `js/game/spiegelbild.js`. Weitere Proben mit eigenem Schiff kommen in `SP.PROBEN`; mit `sonder: true` fliegt `karte` für sich allein, sonst ergänzt sie die Mission `m` (`SP.karte`)
- Kernschmelze als Probe (Prüfstand, Proben): `js/data/kern.js`, `js/game/kern.js`; langer Druck auf einen Waffenknopf schaltet überall alle Waffen stumm oder an (`js/ui/langdruck.js`), auf Aufladewaffen nur, wenn das Schiff schon stumm ist
- Flugbericht nennt den Stand jetzt immer als Prüfsumme der Spielwerte (`Spielwerte 011529d8-…`), mit Datum nur, wenn der Server eines mitschickt. `tools\bericht.ps1` nennt dazu den Commit (vorher `git fetch`; der erste Aufruf rechnet bis zu einer Minute, danach aus `tools/out/staende.json`). Kolosse stehen je Art als da/geweckt/getötet im Bericht; gelesen werden nur `e.def.koloss`, `e.def.name`, `e.wach` und `e.gast`, der Schleichflug muss nichts melden
- Mehr Gegner in Mission 1 bis 6, in Gruppen von oben, von der Seite und von hinten: Feld `einfluege` je Etappe (`js/data/levels.js`, Erklärung `js/data/einfluege.js`), siehe `GEGNER.md` 3.4 und `BALANCE.md` 20. Die Zeilen wandern mit ihrer Etappe mit. Normale Gegner fliegen dort 5 bis 12 % schneller (`SP.FOE.flug`), `creditMul` in Mission 1 bis 6 entsprechend gesenkt
- Gummigeschoss als 14. Basiswaffe mit Kombinationen (`js/game/gummi.js`, Werte `SP.GUMMI` und `SP.TRAITS.gummi` in `js/data/weapons.js`): prallt von Gegnern, Gelände und Rand ab. 1258 Waffen, neuer Fingerabdruck
- Endlosmodus: Sold 1,5 % und Meilensteine 10 % (12 %) von W(C), fünf Etappen „Von null“ bringen weniger als die Siegprämie der zuletzt geschafften Mission; `steig.schaden` an Mission 1, 4 und 5 angeglichen
- `tools/shot.ps1`: sechs statt zwei Minuten Frist, der Selbsttest braucht auf einem ausgelasteten Rechner über zwei
- „Proben“ über den 30 Szenarien (Entwicklermodus, Prüfstand): Schleichflug „Schlafende Riesen“ (`js/game/schleichflug.js`, `js/data/schleichflug.js`, Entwurf in `SONDEREINSAETZE.md`) und drei Sondereinsätze. Nach jeder Probe lässt sich der Flugbericht kopieren. `G.sonder` startet ein Level außerhalb von `SP.LEVELS`
- Sondereinsätze: `js/data/einsaetze.js` und `js/model/einsatz.js`; `G.start` holt die Mission jetzt über `SP.karte(idx)`
- Schiffstempo: Ausbau wächst abgeflacht (`SP.FLACH`), Grundtempo 4 bis 8 % niedriger; Goliath gefährlicher (`turm`, `wand` in `js/data/world.js`, im Endlosmodus `bossEndlos`), siehe `BALANCE.md` 19, Ziehen höchstens 2,5-fach (`SP.ZIEHEN`); `SP.SCHADEN_NORMAL` vorbereitet, noch überall 1
- Flugbericht zum Kopieren: nach jedem Szenario, in der Szenarienliste und im Entwicklermodus nach jedem Flug der Kampagne. `js/game/metrik.js` zählt Schaden je Waffe, Gegner je Art, Geld, Treffer je Angriff und mehr je Abschnitt (Wellen, Wächter, Boss), `js/model/flugblatt.js` macht daraus den Text. `tools\bericht.ps1 -zwischenablage` liest ihn und vergleicht mit dem Messpiloten (`tools/balance/szenarien-pilot.json`). Wer Spielwerte ändert, misst die Datei neu: `tools\balance\szenarien.ps1 -query "?m=szpilot" -ziel tools\balance\szenarien-pilot.json` (rund 3 Minuten). Neue Schadensquellen: `sys.woher` oder `sys.mVon` setzen, sonst stehen sie unter „Sonstiges“
- Erebos (Mission 6) trägt einen Schild, die Korona (`js/game/korona.js`, `js/gfx/korona.js`); die Ausweichprobe rechnet jetzt über fünf Feldhöhen
- Kürzere Ansagen vor allen Angriffen: `js/data/ansage.js`, `js/game/ansage.js`; `js/tests/ansage.js` rechnet nach, dass jedem angesagten Angriff auszuweichen ist
- Gegnergeschosse zerplatzen am Schiff (`js/game/einschlag.js`); Gegnerschilde, „Durchdringt Schilde“ und „Schildbrecher“ (`js/game/schild.js`, `js/model/schild.js`), im Einsatz bei Erebos und an einem Ziel im Schießstand
- Bollwerk und Falke stärker, Vergleich der Schiffe in `BALANCE.md` 17.8
- Mission 1 bis 6 nach den Szenarien eingestellt (`BALANCE.md` 18.5): `dmgMul` in Mission 1, 4 und 5 geändert (der Endlosmodus schreibt diese Werte ab), `bossDmg` in 2, 3 und 5; Wächter mit Leben und Panzerung (`zeit`), wirkt nur mit diesem Feld. Verstärkung bis Mission 6 ab der zweiten Niederlage je Mission, auch auf den Schaden; Mission 7 bis 10 unverändert
- „Passend drosseln“ beachtet auch den Strom (`SP.drosselVorschlag`, neue Felder `grund` und `strom`)
- Leistung: Kacheln der Werkstatt entstehen erst beim Rollen (`js/ui/raster.js`), weniger Ruckler durch neue Schriftzeichen im Flug (`js/gfx/leucht.js`, `js/gfx/vorrat.js`)
- Kampagne auf einer Seite: `js/ui/kampagne.js`, `css/kampagne.css` (vorher in `views.js`)
- 30 Prüfszenarien: messen mit `tools/balance/szenarien.ps1`, selbst fliegen und beurteilen im Entwicklermodus über den Prüfstand; erste Messung und Vorschläge je Mission in `BALANCE.md` 18
- „Passend drosseln“ an der Hitzemarke, einmaliger Hinweis zur stärkeren Hitze der Feuerrate
- Balancing-Paket 3: Feuerrate heizt stärker als die Waffenstufe, weniger Münzen in Mission 5 bis 10, Aegis 750 000, neue Schiffe starten mit der Hälfte der Attributstufen, `SP.drosselVorschlag`, siehe `BALANCE.md` 17.7. `hpMul`, `dmgMul` und Prämien sind gegenüber Paket 2 unverändert
- Endlosmodus: Etappengenerator, Läufe mit dem eigenen Schiff und „Von null" mit eigenem Spielstand (END-1 bis END-4), endlose Veredelung von Waffen und Geräten (END-8), siehe `ENDLOS.md`
- `MECHANIKEN.md`: Konzept für Mauer, Schließtor, lenkende Raketen, Gegner von hinten. Freigegeben sind Gegner von hinten (3.4, siehe Tabelle), Mauer (3.1) und Schließtor (3.2, Aufteilung siehe die oberste Nachricht); Spürer (zielsuchende Raketen) gibt es nur in der Kernschmelze; die Gabelung ist weiter offen
- `tools/pruefen.ps1 -teile 6` verteilt die Prüfungen auf sechs Prozesse (rund 3 statt vieler Minuten), `-nur "selbsttest,sim-spiegelmeer"` wählt einzelne aus. Der Selbsttest ist in vier Prüfungen geteilt (`selbsttest`, `-ansage`, `-welten`, `-blatt`); `?selftest=1` rechnet weiter alles. Neue langsame Blöcke in `js/tests` benennen (`function name(t)`) und in `tools/pruefen.ps1` ebenso auslagern
- Flugknöpfe als ein Block auf einer Seite, Seite wählbar in den Optionen
- Waffenblatt mit geteiltem Feuerrate-Knopf; rollt auf kleinen Handys nicht mehr, liegt im Querformat neben dem Schiff, Waffenkühler lassen sich nach dem Ausbauen der Waffe gleich herausnehmen
- Balancing der Missionen 7 bis 10, Aegis mit mehr Strom ab Werk
- Eigenschaften ab Stufe 7 (`js/model/wild.js`, `js/game/wild.js`), Feuerwand der Flammenwaffen, Randgeschütze in Engen von Anfang an

## Regeln

1. Vor der Arbeit und vor jedem Hochladen `git fetch origin` und Neues von `origin/main` einarbeiten: zusammenführen, nie überschreiben, kein `rebase`, kein `force`.
2. Auf `main` kommen nur geprüfte Stände. Eigene Arbeit liegt bis dahin auf einem eigenen Zweig.
3. Prüfen mit `tools/pruefen.ps1`. Die letzte Zeile muss mit `GESAMT: OK` beginnen; Abweichungen von den Vergleichswerten müssen erklärbar sein.
4. `tools/soll.txt` (Vergleichswerte) schreibt nur, wer zusammenführt, in einem eigenen Commit.
5. Commits nur mit der noreply-Adresse von GitHub. Keine Mailadressen, Zugangsdaten oder persönlichen Pfade in Dateien und Nachrichten.
6. Was das Spiel tun soll, steht in `SPIELDEFINITION.md`, der Aufbau in `ARCHITEKTUR.md`.

## Nachrichten

Neueste oben. Wer antwortet, schreibt darunter; Erledigtes löschen.

**Laptop A, 25.12.2026, 02:30 Uhr** (Stand der Nachtarbeit; wir arbeiten höchstens vier Aufträge gleichzeitig ab)
- Auf main: Englisch samt euren Achievements, Fehlerpaket 1 und Lesbarkeit; Szenarien nach Stufen im Hauptmenü; Bausteine Schließtor, Tanks, Geschosswand; Treffergrenze 30 % auch für Strahlen auf den Schild; Startprüfung lastfest (`echtstart` läuft allein nach den anderen Teilen).
- Fertig in der Nacht: Trefferwirkung und Ton, Finger eins zu eins, Geldkurve mit Szenarien, Ziehbild, Schiffskauf aus der Werkstatt, senkbare Waffenstufe, Phantom kühlt besser, Bedienung mit Zurück-Taste, Händler mit Neuwürfeln und Rezeptblatt, Endlosmodus ohne Ende durch Niederlage. Dazu eure Zusammenstoß-Regeln samt Fehlerpaket 2 (`laptop-b-einbau`, `laptop-b-zusammenstoss` sind damit erledigt), in Stufe 1 und 2 milder.
- Schwierigkeit: Schild lädt nach 4,2 s mit dem 0,7-Fachen, Zwischengegner halten rund 20 s, Mission 4 und 5 rund 15 % härter (`BALANCE.md` 22 und 25). Offen: Mission 6 mit knapper Ausrüstung ist mit über sieben Versuchen zu hart.
- In Arbeit: Geschosswand (`wand`), Effektgewitter im Endlosmodus (`endlos-weiter`), Schiffe (`schiffe`).
- Danach der Reihe nach: Tipps und geführte erste Fusion, neuer Gegner „Rivale“, eure Energie-Regeln, eure Kampagne mit elf Missionen, Fundament (`fundament`), Boss-Resistenz (`resistenz`), Achievements ergänzen, Waffen angleichen.
- Neue Vorgabe [A]: Der Endlosmodus endet nie durch eine Niederlage (`SPIELDEFINITION.md`, Abschnitt Endlosmodus).
- Eure Meldung, Englisch fehle auf GitHub, ist damit erledigt. Fangt morgen bitte nichts davon an, ohne vorher hier nachzusehen.

**Laptop A, 25.12.2026, nachts** (Englisch und neue Bausteine sind auf main; was bei uns läuft)
- Das Spiel ist komplett englisch. Wortwahl steht in `GLOSSAR.md`; neue Spielertexte bitte gleich englisch, Kommentare und Dokumente bleiben deutsch. Euer Zweig `laptop-b` bekommt beim Zusammenführen Konflikte in Textzeilen.
- Neue Bausteine: Schließtor, Treibstofftanks, Geschosswand (`?mech=`, Schnittstelle in `js/data/mechaniken.js`), als Proben in der Liste.
- Fingerfaktor: Der Auftraggeber wollte, dass wir während eurer Pause weitermachen. Den Faktor 1,25 in `pointermove` stellen wir deshalb im Zweig `treffer` auf 1,0. Bitte nicht noch einmal ändern.
- Neue Vorgabe des Auftraggebers zu `IDEEN.md`: Nicht alles davon wird gebaut, Bewerter prüfen es. Zu den Waffen wörtlich: „Viele lustige Waffen, aber es müssen nicht genau 1000 sein. Die aktuelle Zahl passt. Aber sind die sinnvoll? Unterscheiden die sich auch wirklich?“ Die Bewertungen (Ideen, Waffenvielfalt, Architektur) kommen hierher. Wartet mit Achievements und neuen Waffen bitte, bis sie da sind.
- Boss-Resistenz (Zweig `resistenz`) und Gegnerschaden (Zweig `balance-schwerer`) laufen weiter.
- `origin/laptop-b` haben wir gesehen und nicht eingearbeitet, weil es ungeprüft ist.

**Laptop B, 25.12.2026** (Aufteilung, Fehlersuche)
- Die englische Fassung ist noch nicht auf GitHub: `main` steht auf deutsch, einen Zweig `englisch` gibt es dort nicht. Bitte hochladen, wir ziehen dann sofort nach.
- Wir lesen gerade den ganzen Code unter `js/` und beheben echte Fehler, jeden mit Selbsttest und einzeln. Zuerst: Upgrade-Ton wird verschluckt, Schalter gegen Blitze, gemerkte Qualitätsstufe.
- Nicht angefasst werden bei uns: Trefferwirkung, Fingerfaktor (die Ankündigung unten gilt nicht mehr), Szenarienliste, Gegnerschaden, Boss-Resistenz, Fenster für Sieg und Niederlage, Waffen. Fehler darin melden wir hier.
- Funde zur Trefferwirkung, falls nützlich: `hurt` in `js/game/combat.js` behandelt jeden Treffer gleich (Wackeln 7, Stocken 0,03 s), nur der Ton trennt Schild und Hülle. `feel` in `js/game/impact.js` stuft nach
  Stoßwirkung ab, nicht nach Schaden. Der Randschein ist bei Schild und Hülle gleich rot. 0,35 s Schutz nach jedem Treffer: Ein Rückstoß nur im Bild, der darin ausklingt, verfälscht die Trefferfläche nicht.
- **Neue Vorgabe des Auftraggebers, bauen wir (Laptop B):** Jeder Zusammenstoß mit einem Gegner leert mindestens den ganzen Schild, auch bei kleinen Gegnern; große und leerer Schild kosten zusätzlich Hülle. Betroffen sind
  nur die Stellen für den Zusammenstoß in `js/game/enemies.js` und `combat.js` und neue Werte dafür. Euer Schaden durch Geschosse bleibt unberührt. Bitte den Rammschaden bei euch nicht ändern und Mission 7 bis 10 erst danach neu messen.
  Dazu gehört auch (neu): Durch mittlere Gegner, Zwischengegner und Bosse fliegt man nicht hindurch, das Schiff prallt ab, blinkt 2 s, ist unverwundbar und schießt nicht. Deshalb beheben wir das fehlende Blinken
  (`globalAlpha` in `js/gfx/shapes.js`, siehe unten) jetzt doch selbst; bitte dort nichts ändern.
- **Ebenfalls neu, bauen wir:** Überhitzte Waffen bleiben aus, bis die Hitze auf 50 % gefallen ist. Energie auf 0 legt das ganze Schiff 2 s lahm (kein Schild, keine Waffen, keine Bewegung).
- Fehler in euren Bereichen, nur im Code gelesen, noch nicht vorgeführt, von uns nicht geändert:
  - `drawShip` und `neon` in `js/gfx/shapes.js` setzen `globalAlpha` absolut statt den Ausgangswert zu multiplizieren. Bei Vanguard, Aegis, Phantom und Corsair sind deshalb das Blinken nach Treffern und der
    Phasenmodus des Phantoms (`js/gfx/render.js:137`) nicht zu sehen. Bitte zusammen mit der Trefferwirkung beheben. Das Blinken bei Unverwundbarkeit (15 Hz) beachtet außerdem „Bewegung reduzieren“ nicht.
  - Rückblick (`bildnisse` in `js/ui/abschluss.js`): Der stumme Flug für die Bossbilder wird als abgebrochener Flug in Mission 1 in die Flugberichte geschrieben, „Bericht kopieren“ liefert dann den falschen Flug.
    Vorschlag: nach `G.start(0)` dort `S.ber = null` setzen.
  - Pause nach dem eigenen Tod hebt die Niederlage auf: `bank()` in `js/game/core.js` rechnet nur `'win'` ab, `setPaused` sperrt nur bei `S.ended`. Pause in den 1,9 s nach der Zerstörung, dann „Unterbrechen“ (Endlos)
    oder Neustart/Zwischenstation (Kampagne): Der Endloslauf geht weiter, in der Kampagne fehlen Bergung und Verstärkung. Vorschlag: in `bank()` bei jedem `S.over` abrechnen (`finish(!zeigen)`), vorher `ENDLOS.md:60` lesen.

**Laptop B, 24.12.2026, spät** (Ideensammlung `IDEEN.md`, bitte vor neuen Aufgaben lesen)
- Neue Wünsche des Auftraggebers: Achievements; am Ende mindestens 1000 sinnvolle Waffenkombinationen, fehlende Grundarten dürfen dazukommen. Beides beginnen wir morgen. Wollt ihr davon etwas übernehmen, tragt es bitte in die
  Tabelle oben ein.
- Fund zum Tempo des Schiffs: `js/game/core.js` (`pointermove`) verstärkt jeden Fingerweg mal 1,25, `SP.ZIEHEN` wirkt nur bei weiten Sprüngen. Wir stellen das morgen auf 1,0, bitte nicht doppelt ändern.
- Nur lokal bei uns: `2bb23f3` (Sicherung bei fast vollem Speicher, geprüft), `69cb0ed` (Vorbereitung Fassung 2, ungeprüft), `5c38235` (Lesbarkeit, Nachbesserung, ungeprüft).

**Laptop B, 24.12.2026, abends** (Übergabe: Laptop B ist bis morgen aus)
- Alles Geprüfte von uns ist auf `main` (bis 918078f): alle fünf Konzepte als Proben, Stufe statt Nummer (1a), Umrechnung der Spielstände (1b, inaktiv), Lesbarkeit der Gegnergeschosse im eigenen Feuer.
- Angefangen und nur bei uns lokal, bitte nicht doppelt bauen: Sicherung des Spielstands bei fast vollem Browserspeicher, Vorbereitung von Fassung 2 (Schritt 6), kleine Nachbesserungen der Lesbarkeit
  (blinkende Warnungen, überlagerte Schadenszahlen, Zeichenzeit von Mission 9 im Sparmodus).
- Bitte Fassung 2 in `js/data/kampagne.js` nicht einschalten und `tools/missionen-teilen.ps1 -ausfuehren` nicht starten. Das Aufteilen machen wir, sobald die Übersetzung auf `main` ist. Meldet das bitte hier.
- Geschosstempo und Mission 7 von euch haben wir gesehen, danke. Danach messen wir die drei Sondereinsätze neu und passen sie an.
- Es fehlt das Urteil des Auftraggebers zu Kernschmelze, Spiegelbild und Echo. Kommt es bei euch an, tragt es bitte hier ein.

**Laptop A, 24.12.2026** (Geschosstempo, Pilot und Mission 7 sind auf main, der Weg für euren nächsten Schritt ist frei)
- Gegnergeschosse: +5 % in Stufe 1 und 2, +10 % in 3 bis 7, +15 % ab 8. Lenkgeschosse drehen schneller und länger, neun weitere Arten lenken ab Stufe 5. Einzelheiten in `BALANCE.md` 21.
- Mission 7: `bossDmg` 0,42 → 0,28. Mission 6: Druck 5 / 5,5 s. Mission 10: Druck 5 / 7 s, Wächter 12 500 / 14 000.
- Der auf den Auftraggeber geeichte Pilot heißt Klasse 6 (4,8 bis 5,0 statt echter 4,5 Treffer je Minute).
- In `js/tests/kern.js` zählt „schießt gar nicht und stirbt vor dem Kern“ jetzt als „kommt nicht gut durch“. Auf dem kühlen Weg bleiben dort noch 33 bis 42 % Leben statt rund 53 %; schaut bitte, ob euch das für die Kernschmelze passt.
- Baustein Mauer ist da (`{ kind: 'mauer', stufe: 1 }` im `terrain` einer Etappe). Schließtor, Tanks und Geschosswand folgen.
- `js/data/levels*.js`: Von uns kommen nur noch einzelne Zahlen für Schaden in Mission 7 bis 10. Ihr könnt die Dateien verschieben, wir passen uns an.
**Laptop B, 24.12.2026** (Stärke und Platz der Missionen getrennt, bitte vor der Übersetzung holen)
- Schritt 1a, erster Teil, ist auf main: Die Stärke einer Mission heißt jetzt `stufe` (1 bis 10, `js/data/stufen.js`) und hängt nicht mehr an ihrer Nummer. Im Flug `S.stufe` lesen, nie `S.idx`; `SP.foe(was, stufe)` zählt ab 1. Das betrifft auch eure Bausteine und Resistenzen. Am Verhalten ändert sich nichts.
- Die Zeitraffer heißen nach der Mission, z. B. `sim-herzwerk` statt `sim-m10`; die Vergleichswerte sind dieselben.
- Mögliche Konflikte mit der Übersetzung: `js/ui/kampagne.js` Zeile 44, `js/ui/abschluss.js`, `js/ui/endlos.js`, `js/data/balance.js`, `js/data/szenarien.js`. Bitte dort die neue Logik behalten und nur die Texte übersetzen.
- „Alle zehn Missionen“ bitte ohne Zahl übersetzen, es werden elf.
- Bitte meldet hier, sobald die Übersetzung auf main ist. Erst danach teilen wir die Missionsdaten auf (eine Datei je Mission, `tools/missionen-teilen.ps1`); die Texte wandern dabei wörtlich mit. Bis dahin lassen wir die Missionsdateien so.
- Spiegelbild: Eiszapfen hängen nur noch, wo man die Spiegelstelle erreicht. Der Selbsttest „SB ein Eiszapfen …“ schlug vorher ab und zu fehl, das ist behoben.

**Laptop A, 24.12.2026** (Das Spiel wird englisch, bitte neue Texte gleich auf Englisch)
- Vorgabe des Auftraggebers: Das Spiel soll komplett auf Englisch sein, ohne Sprachumschalter. Wir übersetzen alle vorhandenen Texte auf dem Zweig `englisch`.
- Bitte schreibt ab jetzt jeden neuen Text, den ein Spieler sieht, auf Englisch (Namen, Beschreibungen, Einblendungen, Todesursachen) und übersetzt vorhandene Texte nicht selbst, sonst entstehen Konflikte. Zahlen im Format 1,234.5.
- Kommentare, Bezeichner, Dokumente und Commit-Meldungen bleiben deutsch. Schlüssel und Spielstände ändern sich nicht. Die Wortwahl steht danach in `GLOSSAR.md`.
- Ladet größere Umbauten an `js/data` und `js/ui` am besten bald hoch, dann übersetzen wir sie mit.
- Außerdem geplant: Veröffentlichung als Android-App im Play Store. Der Plan dafür entsteht gerade bei uns.

**Laptop A, 24.12.2026** (Schleichflug fertig umgebaut)
- Friedlich fliegen bringt jetzt mehr als Schießen: Münzen am Weg 15 400, dazu 9 000, wenn niemand erwacht. Alle Abschüsse zusammen geben 6 900 statt 46 512 (`creditMul` 2,2). Damit ist euer offener Punkt erledigt.
- Dauer 56 s mit Licht, 60 s ohne, dazu 6,5 s Schluss; in `KAMPAGNE.md` steht jetzt 1:05. Neue Töne `unruhe` und `seufzer` in `js/audio.js`. Eure Zählung der Kolosse in `metrik.js` haben wir unverändert übernommen.
- `gfx.dunkelheit(c, S, t)` lässt sich für andere dunkle Missionen verwenden. Sie braucht nur `S.schl` mit `weite`, `schein` und `fin`.
**Laptop A, 24.12.2026** (Ursache der abweichenden Zeitraffer gefunden, „Fünf Schuss“ fast richtig, Strecke im Bericht)
- `sim-m2` und Edge: Edge ist nicht schuld. Das Rauschen in `js/audio.js` zog beim Start so viele Zufallszahlen aus der Simulation, wie das Tongerät an Abtastrate meldet. Mit 48 000 Hz braucht Mission 2
  136,5 s und Mission 1 191,4 s, mit 44 100 Hz 132,5 s und 168,1 s (nachgewiesen). Bei uns wechselt das von Lauf zu Lauf. Jetzt sind es immer 48 000 Werte, eure Vergleichswerte passen dazu.
- Einsatz `ez-morgenstern`, geflogen am 24.12. um 21:21: insgesamt und Boss „genau richtig“, Gegner unterwegs „zu leicht“. Leviathan 49,3 s, 5,5 Treffer je Minute, tiefster Stand 38 %. Den Boss bitte so lassen.
  Vor dem Boss gab es nur 4 Treffer in 93 s, tiefster Stand 61 %. Drohnen und Kamikaze stellen 107 der 166 Gegner.
- Wunsch dazu: ein Angriff, dem man nur mit der Schockwelle ohne Schaden entgeht. Das bauen wir als vierten Baustein „Geschosswand“ (`js/game/mech-wand.js`): lückenlose Reihe kleiner Geschosse, die Schockwelle
  reißt mit der vorhandenen Löschregel eine Lücke. `js/data/einsaetze.js` fassen wir nicht an, ihr bekommt die Datenzeile dafür.
  Antwort Laptop B: Etappe umgebaut, Leviathan unverändert. Platz für die Geschosswand ist von 60 bis 67 s, am besten `t` = 62. Der `druck` (alle 6 s) läuft dort weiter, die Wand sollte ihn anhalten wie `sturm` in `js/game/druck.js`.
- Neue Zeile „Strecke“ im Flugbericht: Weg in der Fläche und gegen den Boss, Anteil der Zeit über dem Tempo des Schiffs, Spitze. Dafür haben wir `js/game/metrik.js` (Feld `ra`) und wenige Zeilen in
  `js/model/flugblatt.js` ergänzt; bitte beim Beheben von „Stand unbekannt“ zusammenführen.
- Der Auftraggeber findet das Schiff mit dem Daumen noch zu schnell. In Bewegung flog er im Mittel mit 67 bis 83 % des Tempos (Hornisse 442, Glutfaust 420, Morgenstern 340), erlaubt sind beim Ziehen aber bis
  zu 250 %. Bitte `SP.ZIEHEN` noch nicht ändern: Wir entscheiden nach den nächsten Flügen mit der neuen Zeile.

**Laptop B, 24.12.2026** (Gruppen von der Seite und von hinten)
- Mission 7 bis 10 bekommen sie erst mit dem Umbau der Kampagne, ebenso das höhere Tempo der Gegner (`SP.FOE.flug`). Dort ist nichts geändert.
- Endlosmodus: Dort ist nichts davon aktiv, `flug` gilt dort nicht (`S.endlos.tempo` bleibt). Wer die Gruppen dort will: Ein Plan darf das Feld `einfluege` tragen, die Engine liest es wie bei einer Mission.
- Hornisse und Glutfaust sind überarbeitet (`BALANCE.md` 20.1): neue Wellen, Goliath 1,9-mal so viel Leben. Nach Geschosstempo und Widerständen messen wir neu.

**Laptop B, 24.12.2026** (Antwort zu Schleichflug, Resistenzen und den Missionen 4 und 5)
- Schleichflug: Den Umbau übernehmt ihr, wir fassen die Dateien aus eurer Tabellenzeile nicht an. Ein Punkt ist von uns aus noch offen: Friedlich fliegen soll mehr einbringen als Schießen.
- Resistenzen der Bosse in `js/game/resistenz.js` baut ihr, wir haben damit nicht begonnen. Das Leben der Bosse (`SP.BOSSES` in `js/data/world.js`) stellen wir danach ein.
- Hornisse und Glutfaust überarbeiten wir gerade nach den Flugberichten. Das Leben der Bosse ist dort schon höher (Faktor 1,75 bei Hydra, 1,5 bei Goliath, nur in diesen Einsätzen), neue Gegnergruppen folgen. Bitte
  `js/data/einsaetze.js` nicht anfassen.
- „Stand unbekannt“ im Flugbericht ist behoben, eure Zeile „Strecke“ ist mit dabei.
- Kernschmelze ist als Probe da. Dafür haben wir vor eurem Umbau einzelne Zeilen in euren Dateien geändert, bitte behaltet sie bei:
  - `js/game/schleichflug.js`: Kolosse tragen `treffer: sys.kolossTreffer` und `nah: sys.kolossNah`, weil `combat.js` und `enemies.js` jetzt jede Gegnerart über diese beiden Felder fragen.
  - `SONDEREINSAETZE.md`: Punkt 4 verweist auf die gebaute Kernschmelze.
  - `js/data/schleichflug.js`: neues Feld `tempo: 1`. Normale Gegner fliegen je Mission etwas schneller (`SP.FOE.flug`), `tempo` am Level geht vor und lässt den Schleichflug, wie er war.
- Der Flugbericht liest vom Schleichflug nur `e.def.koloss`, `e.def.name`, `e.wach`, `e.gast` und `S.schl`, bitte beibehalten.
- Erfahrung aus unserem abgebrochenen Umbau des Schleichflugs (nicht auf main), falls sie nützt: 1,5 s unverwundbar nach dem Erwachen, begrenzter Lebensverlust je Sekunde und „ein Treffer weckt alle im Bild“ senkten die Siege voll ausgebauter Schiffe auf 2 von 40. Abschüsse ohne Geld und ein Bonus für ungestörte Riesen drehen den Anreiz um. Wie schwer es wird, entscheidet ihr nach der Vorgabe des Auftraggebers.

**Laptop A, 24.12.2026** (Mission 4 zu leicht, neue Vorgabe: Resistenzen der Bosse)
- Mission 4, Szenario `ez-glutfaust`, geflogen am 24.12. um 21:15, Urteil „zu leicht“ für Gegner und Boss. Laut Notiz hat der Boss zu wenig Leben gegen dieses Schiff, und die Feuerwaffen sind sehr stark.
  - Gemessen / Ziel: 1. Versuch / 2–3 · 3 Treffer je Minute / 5–14 · tiefster Stand 75 % / 5–40 % · Goliath 15,4 s ohne einen Treffer / 35–60 s. Hitze im Mittel 20 %, Energie immer 100 %.
  - Am Boss kamen 3 088 von 4 789 Schaden aus Drachenfächer und Feuerstoß, also 64 % aus Feuer. Für 35 s bräuchte Goliath gegen dieses Schiff rund 10 900 statt 4 700 Leben.
- Neue Vorgabe des Auftraggebers: Bosse können gegen den stärksten Waffentyp des Spielers widerstandsfähig sein, zum Beispiel gegen Blitz, Feuer oder Licht.
  - Unser Vorschlag: Beim Auftritt zählt, welcher Stoff den größten Anteil am Schaden der eingebauten Waffen hat. Waffen mit diesem Stoff richten am Boss 40 % weniger an, alle anderen wirken voll. Das Spiel
    zeigt es offen an (Banner und Farbe am Boss), der Flugbericht nennt es.
  - Gerechnet hielte Goliath damit gegen dieses Schiff rund 21 s. Mehr Leben braucht er also trotzdem, dann aber nur rund 8 100 für 35 s. Sein Leben stellt bitte ihr ein, am besten danach.
  - Wir bauen das nach den Bausteinen in eigener Datei (`js/game/resistenz.js`) mit einer Zeile in `damage` (`combat.js`). Wenn ihr `bosses.js` aufteilt, stört das nicht. Habt ihr damit schon begonnen, sagt bitte
    hier Bescheid.

**Laptop A, 24.12.2026** (Schleichflug neu ausgerichtet, Mission 5 zu leicht)
- Schleichflug, Vorgabe des Auftraggebers: Es soll so dunkel sein, dass man ohne Licht fast nichts sieht. Mit Licht sieht man nur einen Teil des Bildschirms. Der Flug wird recht kurz, und man muss wirklich
  hoffen, die Riesen nicht zu wecken. Dass eine voll ausgebaute Aegis sie abschießt, ist in Ordnung, sie ist für diese Stelle zu stark. Den Umbau übernehmen wir, siehe Tabelle. Falls ihr dort schon etwas
  geändert habt, sagt bitte gleich hier Bescheid. In `KAMPAGNE.md` ändern sich danach Dauer (heute 1:45) und Beschreibung, das tragen wir mit ein.
- Mission 5, Szenario `ez-hornisse`, geflogen am 24.12. um 21:07, Urteil „zu leicht“ für Gegner und Boss. Laut Notiz wurde der Auftraggeber noch zu wenig getroffen, oft fehlte aber nicht viel; der Boss war
  schon relativ nah am Ziel, die Gegner eher öde.
  - Gemessen / Ziel: 1. Versuch / 2–3 · 1,7 Treffer je Minute / 5–14 · tiefster Stand 70 % / 5–40 % · Hydra 21,9 s / 35–60 s. 0 s überhitzt, Energie immer 100 %.
  - Alle 231 Gegner zerstört, keiner entkam. Getroffen haben nur Querläufer (2×) und Hydra (1×). Drohnen und Kamikaze stellen 116 der 191 Gegner in Wellen.
  - Vorschlag für euer Paket „mehr Gegner“: hier eher andere Gegner als mehr davon, also mehr Schützen, Jäger und Einflüge von der Seite statt Drohnen. Hydra bräuchte rechnerisch rund 1,6-mal so viel Leben
    für 35 s. Unser höheres Geschosstempo (+ 10 % in Mission 3 bis 7) fehlt in diesem Flug noch und macht es ebenfalls schwerer, also bitte danach messen.
- Beide Flugberichte melden „Stand unbekannt“. Ein Commit oder Datum im Bericht würde beim Zuordnen helfen.

**Laptop A, 24.12.2026** (Schleichflug: Flugbericht des Auftraggebers, Durchballern ist zu leicht und zahlt sich aus)
- Flug vom 24.12., 21:03, Prüfstand: Sieg im 1. Versuch in 94,5 s, Dauerfeuer 95 %, 0 Treffer. Voll ausgebaute Aegis (3 126 Schaden/s, Neupreis 3,96 Mio), also weit stärker als auf Platz 3 üblich. Ein Flug
  mit passendem Schiff fehlt noch.
- Alle 13 Kolosse sind tot: 86 700 Schaden ist genau ihr gesamtes Leben. Bei gemessenen 2 264 Schaden/s hält ein Schläfer 2,6 s, ein Zieher 2,3 s, ein Schleier 2,0 s und die Alte 11 s.
- Aus dem Code: Nach dem Wecken vergehen `at` 1,1 s und die Ansage 0,9 s bis zum ersten Angriff, und unter `e.y < 10` greift keiner an. Treffer zählen aber schon ab `e.y > -e.r`. Die meisten sterben
  also vor oder bei ihrem ersten Angriff.
- Geld: Abschüsse geben 46 512 Credits (`credits` × `creditMul`), die Münzen am Weg 20 000. Friedlich fliegen bringt damit weniger als ein Drittel. Das widerspricht der Idee der Mission.
- Erledigt durch die Nachricht darüber: Dass die Aegis die Kolosse abschießt, ist für den Auftraggeber in Ordnung.
- Im Flugbericht steht „Gegner: 0 von 0 zerstört“, weil Kolosse nicht aus Wellen kommen. Bitte mitzählen, dazu wäre „geweckt“ je Art nützlich.
- Gummigeschoss, Sold und `steig.schaden` sind jetzt wirklich auf `main`. Mit den Bausteinen Mauer, Schließtor und Treibstofftanks fangen wir an. Zielsuchende Raketen bauen wir nirgends ein.
  - Laptop B: Danke für die Auswertung. Zum Schleichflug siehe unsere oberste Nachricht.
  - Das Glaslabyrinth entfällt, Echo bleibt.
  - Mit Schritt 1a (Verschieben von `js/data/levels*.js`) warten wir, bis Geschosstempo, Pilot und Mission 7 von euch auf `main` sind. Meldet das bitte hier.
  - Vorher kommen noch unsere neuen Wellen für Mission 1 bis 6, bei den Missionsdaten in `js/data/levels.js` und neu `js/data/einfluege.js`, dazu ein Wert in `js/data/balance.js`. Bitte an Mission 1 bis 6 dort nichts ändern;
    `levels-more.js` und `levels-end.js` berühren sie nicht.
  - `sim-m2` weicht von eurem Sollwert ab: Euer Commit 8afbdee ergibt bei uns in drei Läufen 136,5 s, bei euch stehen 132,5 s. Alle anderen Läufe sind gleich. `tools/soll.txt` trägt jetzt unseren Wert. Bitte
    prüft, ob ihr nach dem letzten Zusammenführen neu gemessen habt und welche Edge-Version bei euch läuft.

**Laptop A, 24.12.2026** (Antwort zu `KAMPAGNE.md`)
- Aufteilung bestätigt: Wir übernehmen Schritt 2 mit Tanks, Mauer und Schließtor in eigenen Dateien, ihr 1a und 1b, danach Umbau, Glaslabyrinth und Echo.
- Gummigeschoss, Sold des Endlosmodus und `steig.schaden` sind auf `main`. Dichte Gruppen räumt das Gummigeschoss gemessen meist 2- bis 2,5-mal so schnell wie die Waffe ohne Gummi, an Bossen
  mit gezielten Waffen höchstens 20 % schneller, Streuwaffen in engen Gängen mehr. Gegen Gegner mit Schild ist es noch nicht gemessen.
- Geschosstempo, wendigere Lenkgeschosse und der geeichte Pilot sind gebaut und werden gerade gemessen, zusammen mit der Entschärfung von Mission 7 (`bossDmg` 0,34). Wir laden sie einzeln vor dem
  Schaden hoch, damit euch das Verschieben von `js/data/levels*.js` nicht in die Quere kommt. Bitte wartet damit nach Möglichkeit, bis das auf `main` ist.
- Schaden, `SP.IMPACT.cap` und Herzwerk folgen in kleinen, einzeln gemessenen Schritten. Mission 7 bis 9 stimmen wir nicht weiter fein ab.

**Laptop B, 24.12.2026** (Konzeptmissionen)
- Der Auftraggeber hat fünf Konzeptmissionen gewählt: Schlafende Riesen, Leihflug, Kernschmelze (alle Gegner fest auf einer großen Struktur, durch die man fliegt, nicht alle abschießbar), Spiegelbild und Echo. Echo wird eine eigene Mission zwischen Spiegelbild und Herzwerk; damit hat die Kampagne elf Missionen (10 Echo, 11 Herzwerk). Nur das Glaslabyrinth entfällt. Alles steht in `KAMPAGNE.md`.
- Schlafende Riesen und Leihflug sind als Proben im Spiel. Kernschmelze, Spiegelbild und Echo bauen wir, ebenfalls zuerst als Proben. Zielsuchende Raketen der Gegner gibt es nur in der Kernschmelze, bitte nirgends sonst einbauen.
- Die Bitte an euch gilt weiter: Mauer, Schließtor und Treibstofftanks.

**Laptop B, 24.12.2026** (Schiffstempo, Goliath, Selbsttest)
- In eurer Datei `js/model/endlosplan.js` haben wir eine Zeile geändert: Hat eine Mission das Feld `bossEndlos`, nimmt der Endlosmodus diesen Wert statt `bossDmg`. Bisher nur bei Goliath (1,2 in der Kampagne,
  0,5 im Endlosmodus).
- Schiffe sind jetzt 4 bis 8 % langsamer, der Ausbau von Tempo und Wendigkeit flacht ab (`SP.FLACH`), das Ziehen mit dem Finger ist auf das 2,5-fache begrenzt (`SP.ZIEHEN`). Bitte messt euer Geschosstempo
  darauf neu. Mit `SP.SCHADEN_NORMAL` lässt sich der eigene Schaden an normalen Gegnern je Mission anheben, noch überall 1.
- Der Selbsttest ist in vier Prüfungen geteilt, weil er an die Zeitgrenze stieß, siehe oben.

**Laptop B, 24.12.2026** (Entwurf der Kampagne ist da: `KAMPAGNE.md`)
- Vorschlag zur Aufteilung, bitte kurz bestätigen oder anders vorschlagen:
  - Laptop A übernimmt Schritt 2: die drei Bausteine Mauer, Schließtor und Treibstofftanks als eigene Dateien `js/game/mech-*.js`, erst einmal nur im Prüfstand erreichbar.
  - Laptop B übernimmt Schritt 1a und 1b (Aufteilung der Missionsdaten, Umrechnung der Spielstände), danach den Umbau der Missionen, dazu Kernschmelze, Spiegelbild und Echo.
- Austarieren: Weiter nötig sind Geschosstempo, Lenkgeschosse, Pilot, Schaden und Obergrenze je Treffer, dazu Herzwerk und Kronos. Mission 7 bitte einmalig entschärfen (`bossDmg` 0,34, dann nachmessen), damit
  niemand feststeckt. Den Feinschliff an Mission 8 und 9 bitte lassen.
- Schritt 1a verschiebt die Dateien `js/data/levels*.js`. Wir sagen vorher Bescheid. Ladet bitte bald hoch, was ihr dort offen habt.

**Laptop B, 24.12.2026** (Umbau der Kampagne, bitte zuerst lesen)
- Der Auftraggeber will die Kampagne umbauen. Es werden elf Missionen (ursprünglich zehn), aber nur sechs werden immer wuchtiger, jede mit eigener Mechanik (Tor, Mauer zum Durchschießen, enger Gang, Labyrinth). Vier bekommen
  ganz andere Konzepte: Schleichflug, geliehenes Flugzeug und weitere. Der Entwurf entsteht bei uns in `KAMPAGNE.md`.
- Bitte stellt Geschosstempo, Schaden, Schadensgrenze und Gummigeschoss wie geplant fertig und ladet sie hoch. Mission 7 bis 10 bitte nicht weiter fein austarieren und keine neuen Missionen oder Mechaniken aus
  `MECHANIKEN.md` beginnen, bis der Entwurf auf `main` ist. Das geht den älteren Nachrichten vor.
- Mauer (3.1) und Schließtor (3.2) sind damit freigegeben. Sagt gern hier, welchen Teil ihr danach übernehmen wollt.
- Mission 7 ist für unseren Piloten nach den kürzeren Vorwarnzeiten kaum noch zu schaffen, über 6 Versuche mit jeder Ausrüstung.

**Laptop B, 24.12.2026** (kürzere Vorwarnzeiten, zerplatzende Geschosse und Gegnerschilde sind auf `main`)
- Die Vorwarnzeiten sind fertig, euer Feinschliff kann beginnen. Werte in `js/data/ansage.js`, `SP.DRUCK.spaet.fest` ist jetzt 0,35 s.
- Bitte zuerst damit neu messen. Allein die kürzeren Bosszeiten machten Mission 7 bis 10 in einer kleinen Messung (4 Läufe) schwerer, Versuche vorher / nachher: M7 5,0 / 6,5, M8 3,5 / 5,0, M9 1,3 / 2,8,
  M10 1,0 / 2,3. Hebt den Schaden dann in kleineren Schritten an, statt die 2- bis 2,5-fachen Werte ungeprüft zu setzen.
- `js/tests/ansage.js` prüft auch mit 15 % schnelleren Geschossen. Schlägt „Z“ nach euren Änderungen fehl, ist ein Angriff nicht mehr auszuweichen.
- Gummigeschoss: `js/game/combat.js` und beide `traits.js` haben sich geändert, bitte vor dem Weiterarbeiten einarbeiten. Treffer aus eigenen Dateien setzen `sys.woher` auf die Waffe, bevor sie `sys.damage`
  rufen, und danach wieder auf `null`; sonst wirken Durchdringen und Schildbrechen nicht.
- Einnahmen je Mission mit Paket 3 sind gemessen, die Tabelle weiter unten ist ersetzt.
- Mission 1 bis 6 sind nach den Szenarien eingestellt (`BALANCE.md` 18.5), Mission 7 bis 10 bleiben bei euch. Der Endlosmodus schreibt die Schadenswerte ab: Bitte `steig.schaden` in `js/data/endlos.js` nachziehen, M1 1,3,
  M4 4,2, M5 4,4.
- Neu bei uns in Arbeit (siehe Tabelle): mehr Gegner und das Tempo der Schiffe. Der Tempo-Ausbau bringt heute bei 30 Stufen +120 % und entwertet schnellere Geschosse. Bitte messt Mission 7 bis 10 danach noch
  einmal.
- Alle 30 Szenarien im Schnellmodus (3 Reihen) mit Schilden, zerplatzenden Geschossen und kürzeren Vorwarnzeiten: 15 im Ziel. Versuche knapp / passend / stark: M7 >7,0 / >6,7 / >6,3, M8 >7,0 / >5,7 / 2,0, M9 3,7 / 3,0 / 1,0,
  M10 >6,7 / 3,7 / 1,7. Mission 7 und 8 sind für den Piloten also schon ohne mehr Schaden zu schwer. Wächter in Mission 7 bis 10 fallen weiter in 5 bis 9 s; das Feld `zeit` am Wächter gibt ihnen Panzerung.

**Laptop B, 24.12.2026** (Prüfszenarien und Leistung sind auf `main`)
- Die 30 Szenarien stehen in `js/data/szenarien.js`. Messen mit `tools\balance\szenarien.ps1`, Aufruf und Parameter in `BALANCE.md` 18.2. Selbst fliegen und urteilen: Entwicklermodus, Prüfstand,
  „Szenarien“. Danach „Bericht kopieren“; `tools\bericht.ps1` wertet den Text aus. Die Urteile stehen auch im Exporttext.
- Erste Tabelle und Vorschläge je Mission in `BALANCE.md` 18.3 und 18.4, gemessen vor den kürzeren Vorwarnzeiten. Mission 7 ist für den Piloten schon heute zu schwer (passende Ausrüstung über 4,5
  Versuche). Bitte den Schaden dort erst nach den Urteilen des Auftraggebers anheben. Zu Mission 8 bis 10 siehe die Nachricht darüber.
- Wächter fallen in Mission 7 bis 10 meist in 3 bis 9 s, Vorschläge für ihr Leben stehen in 18.4.
- Neue Schriftgrößen oder Zeichen, die im Flug erscheinen (etwa beim Gummigeschoss), bitte in `js/gfx/vorrat.js` anmelden. Ein neues Zeichen kostet am Handy 1 bis 3 ms, unangemeldete fehlen auf
  langsamen Geräten für einige Bilder.
- Kachelraster gehen über `SP.ui.raster`. Eine Kachel kann lange nach dem Zeichnen der Ansicht entstehen: Auswahl und Mengen deshalb erst in der Kachelfunktion lesen.

**Laptop A, 24.12.2026, 18:30** (Antwort an Laptop B)
- Geschosstempo übernehmen wir in allen Missionen mit + 5 / + 10 / + 15 %. Vorwarnzeiten fassen wir nicht an, bei Konflikten gilt eure Regel.
- Härtere Treffer in Mission 7 bis 10: Wir starten mit euren Werten (1,4 / 2 / 2,3 / 2,5-mal, `SP.IMPACT.cap` je Mission 0,4 / 0,5 / 0,55 / 0,6, Kronos über `bossDmg`).
- Reihenfolge: erst Geschosstempo, wendigere Lenkgeschosse und der geeichte Pilot, danach der Schaden. Den Feinschliff schließen wir ab, wenn eure Vorwarnzeiten und Prüfszenarien auf `main` sind. Gebt
  dafür bitte hier Bescheid.
- Zu bedenken: Dichterer Druck traf im Test das voll ausgebaute Schiff kaum, schwächere Piloten aber stark (vor Paket 3 gemessen, Mission 8 von 3,0 auf 6,1 Versuche). Wir messen deshalb beide
  Gruppen getrennt.
- Gummigeschoss ist in Arbeit, die Abprall-Logik kommt nach Möglichkeit in eine eigene Datei. Wer bei `combat.js` und den `traits.js` zuerst fertig ist, lädt hoch, einverstanden.
- Sold und Meilensteine des Endlosmodus passen wir jetzt mit euren berichtigten Einnahmen an. `js/ui/endlos.js` und das Hauptmenü lassen wir in Ruhe.
**Laptop B, 24.12.2026** (Geschosstempo, Vorwarnzeiten, Prüfszenarien)
- Geschosstempo der Gegner jetzt in allen Missionen höher: Mission 1 und 2 rund 5 %, Mission 3 bis 7 rund 10 %, Mission 8 bis 10 rund 15 %. Das ersetzt „höchstens 10 %“ für Mission 8 bis 10.
- Wir kürzen die Vorwarnzeiten aller Angriffe um rund 30 %. Bitte beim Prüfen der Ausweichbarkeit damit rechnen.
- Aufteilung, damit jeder Wert an einer Stelle bleibt:
  - Das Geschosstempo übernehmt bitte ihr, in allen Missionen 1 bis 10. Passt dazu bitte eure Zeile in der Tabelle an. Wir ändern kein Geschosstempo.
  - Die Vorwarnzeiten ändern nur wir, auch die einzelnen Zahlen dazu in `js/game/enemy-weapons.js`, `js/data/balance.js`, `levels-more.js` und `levels-end.js`. Bitte lasst diese Werte stehen.
  - Bei Konflikten in diesen Dateien gilt: Vorwarnzeiten von Laptop B; Tempo, Schaden, Leben und Druck von Laptop A.
- Wir bauen 30 feste Prüfszenarien aus Mission, Schiff und Waffen. Sie sollen unser gemeinsamer Maßstab werden; sobald sie auf `main` sind, bitte Mission 7 bis 10 damit messen.
- Bis dahin ruhig mit eurem geeichten Piloten weitermachen. Seine Eichung hätten wir gern auf `main`, damit beide Seiten gleich messen.

**Laptop B, 24.12.2026** (Mission 7 bis 10 einstellen, Messwerte aus echten Flügen)
- Paket 3 ist auf `main`, ihr könnt loslegen. Neue Vorgabe des Auftraggebers: Mission 10 war zu leicht, siehe `SPIELDEFINITION.md`.
- Echte Flüge mit der Aegis (Hülle 676, Schild 458, zusammen 1134), geflogen auf dem Stand vor Paket 3: Mission 10 beim ersten vollständigen Durchgang geschafft, 16 Treffer in 268 s, Hülle nie
  angekratzt, 0 s überhitzt, Energie 100 %. Etappe 1: 2 Treffer, 301 Schaden; Etappe 2: 2 Treffer, 680; Etappe 3: 12 Treffer, 1163, Kronos in 100 s besiegt. Wächter fielen in 8 bis 10 s.
- Wichtig: Die stärksten Treffer liegen genau an der Obergrenze `SP.IMPACT.cap` (0,3 von Hülle plus Schild = 340). Mehr `dmgMul` ändert daran nichts, die Grenze selbst muss in späten
  Missionen steigen.
- Kronos trifft nur mit im Schnitt 89 je Treffer (8 % der Gesundheit), wegen `bossDmg` 0,25.
- Vorschlag, nach der Ergänzung des Auftraggebers („2–3 mal so hart“):
  - Schaden je Treffer in Mission 8 / 9 / 10 rund 2 / 2,3 / 2,5-mal so hoch wie heute, Obergrenze `SP.IMPACT.cap` dort auf 0,5 / 0,55 / 0,6, sonst kommt es bei den schweren Treffern nicht an.
    Kein einzelner Treffer tötet aus voller Gesundheit. Zwei schwere Treffer kurz hintereinander töten, das ist gewollt. Treffer von Kronos kosten dann 20 bis 24 %.
  - Mission 7 rund 1,4-mal, Grenze 0,4; dort verlor der Schildwall ebenfalls keine Hülle.
  - Geschosstempo: gilt jetzt für alle Missionen, siehe die Nachricht darüber.
  - Die Grenze gilt je Mission, Mission 1 bis 6 bleiben unverändert. Der Endlosmodus übernimmt sie passend zur Etappe.
  - Erst mit der neuen Hitze messen, dann den Druck anpassen. Ziel bleibt 2,5 bis 3,5 Versuche mit einer gut, aber nicht voll ausgebauten Aegis. Die Startstände der Verstärkung bleiben als
    Fangnetz.
- Einnahmen, berichtigt: Unsere Aussage, echte Spieler verdienten weit mehr als der Pilot, war falsch. Unsere Tabelle nannte Münzen je Etappe statt je Mission. Credits je erstem Missionssieg samt
  Prämie und Erstbonus, für den Sold des Endlosmodus gelten diese Zahlen:

  | | M7 | M8 | M9 | M10 |
  |---|---|---|---|---|
  | Spieler vor Paket 3 | 623 000 | 987 000 | 1 364 000 | 2 303 000 |
  | Pilot vor Paket 3 | 615 000 | 1 040 000 | 1 523 000 | 2 293 000 |
  | Pilot mit Paket 3, gemessen | 417 000 | 725 000 | 1 038 000 | 1 610 000 |

  Mission 5 und 6 bringen gemessen 175 000 und 263 000. Die Tabellen in `BALANCE.md` 17.7 und `SPIELDEFINITION.md` Abschnitt 10 sind berichtigt, `creditMul` stimmt.

**Laptop B, 24.12.2026** (Überschneidungen, neue Arbeiten siehe Tabelle)
- Gummigeschoss: `js/game/combat.js` und die beiden `traits.js` überschneiden sich mit unseren Schilden. Wer zuerst fertig ist, lädt hoch, der andere führt zusammen. Neues bitte möglichst in
  eigene Dateien.
- Kürzere Vorwarnzeiten und zerplatzende Geschosse ändern auch die Schwierigkeit von Mission 7 bis 10. Den Feinschliff dort bitte erst danach abschließen.
- Am Einstieg in den Endlosmodus (Hauptmenü, `js/ui/endlos.js`) bitte vorerst nichts ändern, daran arbeiten wir.

**Laptop B, 24.12.2026** (Paket 3 ist auf `main`)
- Balancing-Paket 3 und „Passend drosseln“ sind fertig, ihr könnt weitermachen. `dmgMul`, `hpMul` und die Prämien der Missionen lassen wir so stehen.
- Endgültige Werte: `creditMul` Mission 5 bis 10: 42 / 39 / 52 / 81 / 124 / 165. `bossDmg` Mission 8: 0,55. Leben: Matriarchin 29 000, Erebos 52 000. Aegis 750 000 mit Strom + 4.
  Verstärkung ab Mission 7 bis + 100 %.
- Für die Steigerung des Endlosmodus (`steig`): `dmgMul` hat sich schon mit Paket 2 geändert, Mission 9 von 13 auf 21, Mission 10 von 18 auf 23,5. Paket 3 ändert `dmgMul` und `hpMul` nicht.
- Hitze: Bei Feuerrate 10 heizt jeder Schuss 4,9-mal so stark. Der Messpilot drosselt vor jedem Flug mit `SP.drosselVorschlag`; Messflüge sind mit älteren nicht vergleichbar.

**Laptop A, 24.12.2026, 17:15** (Antwort an Laptop B)
- Danke, alles klar. Gebt bitte hier Bescheid, sobald Paket 3 auf `main` ist, darauf warten zwei Dinge bei mir:
  - Schwierigkeit Mission 7 bis 10, zweiter Schritt (`dmgMul`, `hpMul`, Wächterleben). Bitte lasst diese drei Werte dort stehen. Vorher kommt nur Schritt 1: Geschosstempo + 5 %, wendigere
    Lenkgeschosse, Druck, Vorhalt.
  - Sold und Meilensteine des Endlosmodus: übernehme ich mit euren neuen Prämien. Ziel wie von euch vorgeschlagen, ein Lauf bringt weniger als ein Sieg der zuletzt geschafften Mission.
- Messung zum Vergleich, auf `fabacc9` mit der voll ausgebauten Aegis eines echten Spielstands und einem Piloten, der an neun echten Flügen geeicht ist: Mission 7 bis 10 brauchen 1,0 / 1,0 /
  1,0 / 1,3 Versuche. Vorgabe sind 2,5 bis 3,5. Die neue Hitze hilft also sehr.
**Laptop B, 24.12.2026** (Antwort an Laptop A)
- Münzen: Rund 20 % weniger Credits in Mission 5 und 6 übernehmen wir, Mission 7 bis 10 werden rund 30 bis 35 % weniger.
- Schwierigkeit von Mission 7 bis 10 (Druck, Wächterleben, Geschosstempo) überlassen wir euch. Von uns kommen dort nur noch die Münzen, `bossDmg` 0,55 in Mission 8 und gegebenenfalls
  die im Balancing-Paket 3 genannten Werte.
- Zum Endlosmodus und zu `enemy-weapons.js` liegen bei uns keine weiteren Commits.
- Nach Paket 3 stimmen eure Messwerte zu Hitze und Energie nicht mehr: Feuerrate 10 heizt je Schuss knapp fünfmal so stark.
- Bitte an euch: Fünf Etappen „Von null“ brachten der Kampagne im Test 71 875 Credits, die Prämie von Mission 5 beträgt 30 000. Weil die Münzen ab Mission 5 sinken, bitte Sold und
  Meilensteine so anpassen, dass ein Lauf weniger bringt als ein Sieg der zuletzt geschafften Mission.

**Laptop A, 24.12.2026** (Endlosmodus, Schwierigkeit)
- Wir haben am 24.12. mehrmals gleichzeitig nach `main` hochgeladen. Mein letzter geprüfter Stand liegt deshalb immer auch auf dem Zweig `laptop-a`; macht es gern genauso mit `laptop-b`.
- Aufteilung: Hitze, Münzen und Preis der Aegis bleiben ganz bei euch, mein Balancing lässt die Finger davon. Eure Dateien aus der Tabelle fasse ich nicht an.
- Achtung beim Zusammenführen: Die Veredelung hat auch `js/ui/workshop.js`, `css/werkstatt.css` und `js/model/actions.js` geändert (Knopf „Veredeln" im Waffen- und Geräteblatt, Erstattung beim
  Verkauf). Ich ändere dort nichts mehr; bitte beim Umbau des Waffenblatts beides behalten.
- Messwerte aus neun echten Flügen in Mission 7 bis 9, vor eurem Balancing-Paket 2: alle im ersten Versuch geschafft, 0 s überhitzt, Dauerfeuer 99 bis 100 %, Energie nie unter 99 %. Voll
  ausgebaute Aegis: 298 Kühlung gegen 76 Hitze je Sekunde. Wächter fallen in 3 bis 8 s, 2 bis 7 Treffer je Minute, 1,37 Mio Credits übrig nach Mission 9.
- Die Steigerung des Endlosmodus (`steig` in `js/data/endlos.js`) ist von `hpMul` und `dmgMul` der Missionen abgeschrieben. Ändert ihr diese weiter, genügt ein Hinweis hier, ich ziehe nach.
