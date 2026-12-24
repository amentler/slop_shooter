# Kampagne: zehn Missionen, sechs davon Ausbau, vier Konzept

Stand 24.12.2026, Entwurf, nichts davon gebaut oder gemessen, wo es nicht dabeisteht. Vorgabe im Wortlaut: `SPIELDEFINITION.md`, Abschnitt 4. Alles hier ist [V].
**Grundsatz:** Der Platz behält seine Stärke, nur der Inhalt wechselt. Platz 1 bis 10 behalten Einnahmen und erwartete Kampfkraft der heutigen Mission mit derselben Nummer. So bleibt das Austarierte brauchbar.

## 1. Reihenfolge

| Nr. | Mission | Art | Welt | Boss | Prägende Mechanik | Man lernt | Man bekommt | Dauer |
|---|---|---|---|---|---|---|---|---|
| 1 | Trümmerfeld | Ausbau 1 | Ringfriedhof | Goliath | **Treibstofftanks** sprengen | ausweichen, im richtigen Moment schießen | Schmiedeschlag, Geld fürs zweite Schiff | 1:45 |
| 2 | Ionen-Nebel | Ausbau 2 | Gewitterdom | Hydra | **Verfolger von hinten** | den Rücken im Blick behalten | Hydrabiss, Waffen bis Stufe 2 | 2:30 |
| 3 | Schlafende Riesen | Konzept | neu, dunkel | die Alte (kein Kampf) | **Schleichen** mit Licht, ohne Schuss | die Ausrüstung kann die Lösung sein | Begleiter Glimmer, Endlosmodus, mittlere Schiffe | 1:45 |
| 4 | Zitadelle | Ausbau 3 | Rostland | Leviathan | **enger Gang mit Schließtoren** | vorziehen oder warten | Tiefenecho, Waffen bis Stufe 4 | 3:00 |
| 5 | Leihflug | Konzept | Schwefelschlucht | Fenris | **fremdes Flugzeug**, fünf Aufladewaffen | zielen, Zeitpunkt wählen | eine der fünf Waffen, Fenrisrudel | 2:30 |
| 6 | Minengürtel | Ausbau 4 | Geknackter Planet | Arachne | **Mauer** durchschießen | Bresche wählen, Mauer als Deckung | Spinnennetz, Waffen bis Stufe 6 | 3:30 |
| 7 | Glaslabyrinth | Konzept | Polarlichtsee | Narziss | **Labyrinth** | Spuren lesen, Wege merken | Kaleidoskop, Schatzkammern | 4:00 |
| 8 | Schlund | Ausbau 5 | Das Loch | Erebos | **Schilde** brechen | Waffen nach Eigenschaft wählen | Schwarze Sonne, Waffen bis Stufe 8, Geld für die Aegis | 4:30 |
| 9 | Echo | Konzept | Dämmerungsgrenze | Janus | **mit sich selbst fliegen** | den eigenen Flug planen | Zwillingsgestirn, dritter Durchgang zu dritt | 4:00 |
| 10 | Herzwerk | Ausbau 6 | Weltenuhr | Kronos | **alles im Takt** | alles Gelernte zusammen | Stundenschlag, Waffen bis Stufe 10, Rückblick | 5:00 |

Zusammen 32,5 Minuten Flug ohne Niederlage. Die Reihenfolge folgt dem Vorschlag, weil sie Anspannung und Abwechslung gut mischt. Neu festgelegt sind Mission 1 (Tanks), 7 (aus Glas) und 9 (Echo).

## 2. Die Missionen

**1 Trümmerfeld.** Angeschossene Tanks blinken 0,6 s und reißen dann Gegner im Umkreis mit. *Boss:* Goliath schleppt Tanks neben seinen Türmen; ein Treffer legt den Turm einige Sekunden lahm.

**2 Ionen-Nebel.** Gegner überholen auf vorher markierten Bahnen, erst einzeln, dann als Staffel. *Boss:* Ein Kopf der Hydra beißt auf einer solchen Bahn von unten zu und ist danach ungeschützt.

**3 Schlafende Riesen.** Entwurf in `SONDEREINSAETZE.md` 1. Kolosse tun nichts, solange man nicht schießt; Licht am Schiff macht den Flug leicht, Durchballern ist sehr schwer. Nach drei Niederlagen öffnet sich Mission 4 trotzdem, damit niemand am Rätsel hängen bleibt.

**4 Zitadelle.** Erst ein Schließtor mit offener Seitengasse, dann der Gang mit Schotten im festen Wechsel (`MECHANIKEN.md` 3.2). *Boss:* Leviathans Rippen schließen und öffnen sich wie Tore; durch die Lücke trifft man sein Herz.

**5 Leihflug.** Das eigene Schiff liegt im Dock. Man fliegt eine unverkäufliche Maschine mit fünf vorhandenen Aufladewaffen, drei davon verlangen Zielen oder den richtigen Zeitpunkt. Eigene Ausrüstung zählt nicht. *Boss:* Fenris stürzt durchs Feld und bleibt kurz stehen: der Augenblick für den großen Schuss. Gebaut wird auf dem Zweig `sondereinsatz`; dessen Waffenwahl gilt.

**6 Minengürtel.** Etappen Geröllfeld, Wall, Netz. Fünf Platten sperren das Feld; die mit den Rissen zerfällt notfalls von selbst, dicke verbergen Beute (`MECHANIKEN.md` 3.1). *Boss:* Arachne spinnt Mauern zwischen sich und das Schiff: Bresche schießen oder als Deckung stehen lassen.

**8 Schlund.** Erst einzelne Schildträger, dann Gruppen, dann ein Wächter mit Schild. Laser brechen Schilde, Railguns gehen hindurch, alles andere braucht länger. *Boss:* Erebos trägt die Korona (fertig auf `erebos-schild`), die in Phase 2 und 4 zurückkehrt.

**10 Herzwerk.** Bleibt weitgehend, wie es ist. In Etappe 2 kehren statt Spiegel und Sonnensturm Verfolger, Mauer und Schließtor wieder, jede auf den Schlag. *Boss:* Kronos schlägt im selben Takt; in seiner letzten Phase hilft das eigene Echo aus Mission 9.

### Mission 7: Glaslabyrinth

Das „Glaslabyrinth“ aus `SONDEREINSAETZE.md` ist das gewünschte Labyrinth, ergänzt um eine Regel für den Weg. Spiegelplatten und Narziss sind schon gebaut.

- **Regel.** Das Labyrinth ist eine Kette von acht Kammern, je etwa einen Bildschirm hoch, mit zwei oder drei Ausgängen am oberen Rand. Einer führt weiter. Die anderen führen in eine Schatzkammer oder im Bogen in dieselbe Kammer zurück. Sackgassen gibt es nicht, niemand wird eingeklemmt.
- **Den Weg lesen.** Im Eis laufen Lichtpulse zum richtigen Ausgang. Später lügt ein Spiegelbild der Pulse, dann hilft der zweite Hinweis: Gegner kommen immer aus der Richtung, in die es weitergeht. Der Weg ist also zu erschließen, nicht zu erraten.
- **Leuchtfaden.** Jeder benutzte Ausgang behält einen Faden in Schiffsfarbe. Wer wiederkommt, sieht sofort „hier war ich schon“ und wählt neu. Mehr als zwei Umwege je Kammer sind unmöglich.
- **Glas.** Gewöhnliche Schüsse prallen einmal ab. Schalter hinter Glas öffnen Abkürzungen: Die Railgun geht hindurch, Laser und Kanone treffen über einen Spiegel. Nötig ist das nie.
- **Ablauf.** Etappe 1, vier Kammern: ein Hinweis, erste Schatzkammer. Etappe 2, vier Kammern: falsche Pulse, Abkürzungen, dann Narziss. Zwischen seinen Phasen zeigt er sich in drei Ausgängen; das echte Bild fliegt dem Schiff entgegengesetzt, die falschen fliegen mit.
- **Hochformat.** Jeder Ausgang ist mindestens 90 von 400 breit und 4 s zu sehen, bevor er das Schiff erreicht. Alle Hinweise stehen in der oberen Hälfte, nie unter dem Finger. Eine Punktreihe am Rand zeigt, wie weit es noch ist.
- **Fehler** kosten 12 bis 15 s und eine kleine Welle, eine Wandberührung wie überall einen kleinen Treffer. Der Aufbau bleibt bis zum Sieg gleich: Was man sich merkt, hilft beim nächsten Versuch.
- **Warum es Spaß macht.** Der Augenblick, in dem man die Schleife durchschaut, und die Wahl zwischen schnellem Weg und schimmernder Schatzkammer.

### Mission 9: Echo

- **Regel.** Ein Abschnitt von rund 24 s wird mehrmals geflogen. Jeder frühere Durchgang fliegt als durchscheinendes Echo mit, auf demselben Weg und mit denselben Schüssen. Am Ende leuchten zwei oder drei weit entfernte Kreise **gleichzeitig** auf. Erst wenn in jedem ein Schiff steht, öffnet sich der Weg.
- **Ablauf.** Etappe 1: zwei Kreise, zwei Durchgänge, wenige Gegner. Etappe 2: drei Kreise, drei Durchgänge; mit jedem kommen Gegner dazu, am Ende kämpft man zu dritt gegen ein volles Feld. Etappe 3: Janus blickt in Vergangenheit und Zukunft. Seine zwei Hälften öffnen sich nur, wenn sie von beiden Seiten zugleich beschossen werden; eine übernimmt das Echo.
- **Hochformat.** Kreise von 124 Durchmesser in den oberen zwei Dritteln, mit der Nummer des Echos, das sie schon hält; der freie blinkt. Echos sind blass, berühren nichts und zeichnen für das Handy halb so viele Geschosse mit doppeltem Schaden. Einzige Erklärung: „Sei diesmal woanders.“
- **Fehler.** Wer keinen freien Kreis erreicht, fliegt nur diesen Durchgang neu; die Echos davor bleiben. Eine Zerstörung kostet wie überall die Etappe.
- **Warum es Spaß macht.** Man baut sich seine eigene Staffel, der letzte Durchgang belohnt die ersten beiden. Starke Waffen helfen, den Weg öffnet nur der Plan.

**Vorrat** für spätere Sondereinsätze, Billard und Spiegelbild zuerst: Stromausfall und Kernschmelze verlangen wieder Zurückhaltung wie Mission 3, Schleppfahrt ist ein zweites Labyrinth, Spiegelbild im Kern ein Duell nach Feuerkraft, Billard hängt an Waffen mit Rückstoß.

## 3. Was mit dem Vorhandenen geschieht

| Vorhanden | Künftig |
|---|---|
| Trümmerfeld, Ionen-Nebel, Zitadelle, Minengürtel, Schlund, Herzwerk | die sechs Ausbaumissionen, mit derselben Kennung |
| Schwarmträger, Spiegelmeer, Zwielicht, Treibjagd | unverändert als **Zusatzeinsätze** auf einer eigenen Tafel; für neue Spieler offen nach Mission 10, dann mit Stärke und Beute von Platz 10 |
| Die zehn Welten | alle in Gebrauch, „Im Leib“ nur im Zusatzeinsatz und im Endlosmodus |
| Die zehn Bosse und ihre Waffen | neun in der Kampagne, Matriarchin mit Glutbrut im Schwarmträger; alle zehn im Endlosmodus |
| Alle Gegnertypen | bleiben; Spiegel und Ebenbild in Mission 7, Hetzer in 5, Zahnling in 10, Glutling in 9 |

Bosse tragen ihre Waffe künftig in einer Stufe, die zum Platz passt (Leviathan 4, Arachne 6, Erebos 8, Kronos 10); heute wäre sie dort zu niedrig.

## 4. Ausbau und Geld

| Ausbaustufe | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Mission (samt folgender Konzeptmission) | 1 | 2 und 3 | 4 und 5 | 6 und 7 | 8 und 9 | 10 |
| Waffenfunde, Stufe | 1 | 1–2 | 2–4 | 4–6 | 6–8 | 8–10 |
| Einnahmen beim ersten Sieg, Tausend | 22 | 42 + 66 | 117 + 175 | 263 + 417 | 725 + 1 038 | 1 610 |
| Üblicher Kauf | erste Waffen | Phantom, Elster oder Igel | Falke bis Bollwerk (ab drei geschafften Missionen) | Corsair | **Aegis (750 000)** | Vollausbau |

- **Einnahmen** sind die gemessenen von heute (`BALANCE.md` 17.7), zusammen rund 4,5 Mio ohne Niederlagen, 1,8 Mio bis nach Mission 8: Die Aegis fliegt in Mission 9 zum ersten Mal.
- **Konzeptmissionen** zahlen gleich viel. Was an Münzen fehlt, steckt im einmaligen Erstbonus, damit sich Wiederholen nicht übermäßig lohnt. Dazu kommt die eigene Belohnung aus der Tabelle in 1. Auch ein gescheiterter Flug behält Funde und bringt eine Waffe zum Kombinieren, wie heute.
- **Spielzeit.** 32,5 min Siege, rund 20 min Niederlagen, rund 40 min Werkstatt: etwa 95 Minuten.

Zielwerte in den Begriffen der 30 Szenarien. Kampfkraft = passende Ausrüstung, abgeleitet aus `BALANCE.md` 18.1; knapp 55–75 %, stark 105–130 % davon.

| Mission | Kampfkraft | Versuche knapp / passend / stark |
|---|---|---|
| 1 und 2 | 115 und 220 | 2–3 / 1–2 / 1–2 |
| 3 | zählt nicht | mit Licht 1 / still ohne Licht 1–2 / schießend über 5 |
| 4 und 6 | 506 und 942 | 3–5 / 2–3 / 1–2 |
| 5 | Leihmaschine | 2–3 für alle |
| 7 | 1 210 | 2–4 / 1,5–2,5 / 1–2, dazu 2–4 Umwege |
| 8 und 10 | 1 356 und 2 397 | 3–5 / 2,5–3,5 / 1–2 |
| 9 | 2 047 | 3–4 / 2–3 / 1–2, dazu 1–3 wiederholte Durchgänge |

Treffer je Minute 6–14 in Mission 1 und 2, 5–11 in 4 bis 6, 4–10 ab 7; im Schleichflug höchstens 4. Bosse halten 40 bis 90 s, Wächter 10 bis 30 s, jeweils mit passender Ausrüstung, wie in den heutigen Szenarien.

In Mission 7 und 9 sind Umwege und wiederholte Durchgänge schon Fehler, deshalb etwas weniger Niederlagen als die sonst ab Mission 7 verlangten 2,5 bis 3,5 (offener Punkt 1).

## 5. Spielstände

Fortschritt ist nach Kennung gespeichert (`completed`, `run.at`), nur die Freigabe (`unlocked`) nach Nummer. Kennungen bleiben, neue Missionen bekommen neue. Beim Laden **und beim Import** wird einmal umgerechnet, erkennbar am fehlenden Merker `kampagne: 2`; Exporttexte jeden Alters gehen denselben Weg.

**Regel:** Offen ist künftig alles bis zum höchsten dieser Plätze: der Platz nach jeder geschafften alten Mission und der Platz der Mission, die zuletzt offen war. Zusatzeinsätze, die offen oder geschafft waren, bleiben offen, bis zum Ende der Kampagne mit ihren alten Werten.

| Bisher geschafft | 0 | 1 | 2 | 3 | 4 | 5 | 6–8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|
| Künftig offen bis Mission | 1 | 2 | 4 | 6 | 7 | 8 | 9 | 10 | 10 und alle Zusatzeinsätze |

- **Nichts geht verloren.** Geld, Schiffe, Waffen, Geräte, Rezepte, Bosswaffen, Wingmen, Endlosläufe und Bestwerte werden nicht angefasst. Übersprungene Konzeptmissionen sind sofort offen, als „neu“ markiert und zahlen ihren Erstbonus. Vorgewählt ist die niedrigste offene, noch nicht geschaffte Mission.
- **Laufender Einsatz.** Er geht unter seiner Kennung in derselben Etappe weiter. Umgebaute Missionen bekommen nie weniger Etappen als heute.
- **Freischaltungen** (Endlosmodus und mittlere Schiffe ab 3, Vorrat des Händlers) zählen weiter alle geschafften Missionen, auch Zusatzeinsätze, höchstens zehn. Die Zahl kann durch die Umstellung nicht sinken.
- **Ende.** Wer Herzwerk geschafft hat, behält Rückblick und Abschluss. Heute verlangt die Prüfung alle Missionen der Liste; das muss sich ändern.
- **Kampagnenseite.** Weiter zehn Tafeln, Konzeptmissionen mit eigenem Zeichen. Die elfte (heute Rückblick) führt nach dem Ende zu Zusatzeinsätzen und Rückblick; bei Umsteigern mit offenen Zusatzeinsätzen erscheint sie sofort.
- **Endlosmodus.** Er behält die alten zehn Missionen in alter Reihenfolge als Vorrat und Maßstab, laufende Läufe behalten Stand und Gefahr. Welten können dort vor ihrer Mission auftauchen, Bosse kommen in neuen Läufen nur vor, wenn man ihnen schon begegnet ist.
- **Szenarien.** Weiter 30, die Ausrüstung gehört zum Platz. Mission 3 bekommt die drei Spielweisen, Mission 5 die Leihmaschine mit drei verschieden geübten Piloten. Neue Kennungen, damit alte Urteile bei den alten Missionen bleiben.

## 6. Bauplan

Bis Schritt 6 bleibt die heutige Kampagne in Kraft. Neue Missionen erscheinen vorher einzeln als freiwillige „Sondereinsätze“; die Proben aus dem Prüfstand ziehen mit Schritt 1b dorthin um. Jede Mechanik und jede neue Mission bekommt eigene Dateien, damit mehrere Agenten nebeneinander arbeiten können. `index.html`, `world.js` und die Vergleichswerte ändert nur, wer zusammenführt.

| Schritt | Inhalt | Dateien | Gleichzeitig |
|---|---|---|---|
| **0** Laufendes zusammenführen | Einflüge, Schiffstempo, Erebos-Schild, Schleichflug, Leihflug, Flugbericht | wie im Arbeitsstand | läuft |
| **1a** Stärke statt Nummer | Feld `stufe` je Mission; Beute, Gegnerwaffen, Vorhalt, Druck, Ansagen und Musik lesen es. Je Mission eine Datendatei. Alle Zeitraffer bleiben gleich. | `js/data/levels*.js` → `js/data/missionen/`, `js/game/` (`core`, `enemies`, `enemy-weapons`, `druck`, `signatur`, `ansage`, `combat`), `js/audio.js` | mit 1b |
| **1b** Liste und Spielstand | Kampagne, Zusatz- und Sondereinsätze als getrennte Listen; Umrechnung samt Test mit alten Exporttexten, noch nicht aktiv; Endlosmodus mit eigener Reihe | `js/model/` (`save`, `run`, `bilanz`, `signatur`, `endlos`, `endlosplan`), `js/ui/kampagne.js`, `abschluss.js` | mit 1a |
| **2** Mechaniken einzeln | Tanks · Mauer · Schließtor; je ein Agent, prüfbar mit `?mech=` | je `js/game/mech-*.js`, `js/gfx/mech-*.js`, `js/tests/mech-*.js` | drei nebeneinander, auch neben 1 |
| **3** Ausbaumissionen umbauen | 1 Tanks · 2 Hydra von hinten · 4 Tore · 6 Mauer · 8 Schilde, zunächst mit den Werten ihres heutigen Platzes; jede einzeln veröffentlichen | je eine Datei in `js/data/missionen/`; Bossteil je in `js/game/boss-<name>.js`, dafür `bosses.js` vorher aufteilen | je Mission ein Agent, nach 1a und ihrer Mechanik |
| **4** Glaslabyrinth | Kammern, Faden, Hinweise, dann Narziss; als Sondereinsatz | `js/game/kammern.js`, `js/gfx/kammern.js`, `js/data/missionen/glas.js`, Test | nach 1b, neben 3 und 5 |
| **5** Echo | Aufzeichnung, Kreise, dann Janus; als Sondereinsatz | `js/game/echo.js`, `js/gfx/echo.js`, `js/data/missionen/echo.js`, Test | nach 1b, neben 3 und 4 |
| **6** Umstellung | neue Reihenfolge, Umrechnung aktiv, Fundstufen, Prämien, Werte nach Platz, 30 Szenarien, `SPIELDEFINITION.md` | `js/data/` (`kampagne`, `balance`, `arms`, `signatur`, `szenarien`), `save.js` | ein Agent, wenn 3 bis 5 fertig sind |
| **7** Austarieren und Abrunden | Messen nach 4; Zusatzeinsätze mit Stärke 10; Herzwerk Etappe 2; Mauer, Tor und Tanks im Endlosmodus | Zahlen in `js/data/`, `endlosplan.js`, `tools/balance/` | je Paket ein Agent |

Vor der Umstellung prüfen: Export mit 0 bis 10 geschafften Missionen, mitten in einem Einsatz, mit Endloslauf, zweimal hintereinander geladen. Der Messpilot muss Ausgänge wählen und freie Kreise anfliegen können, sonst gibt es für Mission 7 und 9 keine Messwerte.

**Austarieren von Mission 7 bis 10**

| Weiter nötig | Jetzt lassen |
|---|---|
| Geschosstempo, wendigere Lenkgeschosse, Eichung des Piloten: gelten überall | Feinabstimmung von Spiegelmeer, Zwielicht und Treibjagd (Wellen, Druck, Wächter) |
| Schaden je Treffer und Obergrenze (`SP.IMPACT.cap`) für Platz 7 bis 10 | Werte von Narziss, Janus und Fenris über die Entschärfung unten hinaus; ihre Kämpfe ändern sich |
| Herzwerk und Kronos ganz, Leben und Panzerung der Wächter dort | neue Szenarien für die alten Missionen 7 bis 9 |
| Mission 7 einmalig entschärfen, damit bis zur Umstellung niemand feststeckt: `bossDmg` 0,34 (`BALANCE.md` 18.4), danach nachmessen, die Probe war vor den kürzeren Vorwarnzeiten | Mission 3 bis 6 weiter feilen; sie wechseln Platz oder Inhalt |

## 7. Offene Punkte für den Auftraggeber

Alle drei gelten nach der Empfehlung als entschieden, bis der Auftraggeber etwas anderes sagt.

1. **Dürfen Labyrinth und Echo etwas leichter zu schaffen sein als die Ausbaumissionen daneben?** Empfehlung: ja, sie sollen Abwechslung bringen; 8 und 10 bleiben hart.
2. **Zusatzeinsätze erst nach dem Ende oder schon unterwegs?** Empfehlung: nach dem Ende. Unterwegs brächten sie über 2 Mio zusätzlich, und die Aegis wäre wieder zu früh ausgebaut.
3. **Darf man den Schleichflug nach drei Niederlagen überspringen?** Empfehlung: ja. Er bleibt offen, und niemand verliert die Lust an einem Rätsel.
