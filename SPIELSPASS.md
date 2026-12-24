# Blastageddon – Spielspaß im Flug

Entwurf zu Abschnitt 4 der Spieldefinition. Alle Zahlen und konkreten Motive sind Vorschläge für Spieltests.

## Punkte und Auswertung

Jeder Abschuss gibt 100 Spielpunkte. Ab dem 5., 10. und 20. Abschuss in Folge gilt der Faktor ×2, ×3 und ×4. Nach vier Sekunden ohne Abschuss sinkt der Faktor alle zwei Sekunden um eine Stufe. Bei ×1 beginnt die nächste Serie von vorn. In Wellenpausen ohne Ziele steht die Uhr still. Ein Treffer kostet eine Stufe, bereits verdiente Punkte bleiben. Credits, Beute, Attribute und Freischaltungen bleiben unabhängig vom Punktestand.

Im Flug stehen Punktzahl und Faktor klein am oberen Rand. Nach Sieg und Niederlage zeigt die erste Ansicht Punkte, längste Serie, Abschüsse und alle bisherigen Funde und Einnahmen. Aufklappbare Details zeigen Schaden je Waffe und Sekunden in Überhitzung. Persönliche Bestwerte je Mission nur für Siege speichern. Ein neuer Versuch bleibt direkt erreichbar.

## Begegnungen

- **Schatzträger.** Eine Runde ist ein Missionsversuch einschließlich aller Etappen. Ein goldener Frachter erscheint einmal früh in der ersten Etappe, erstmals im Trümmerfeld zwischen den Wellen bei 18 und 24 Sekunden. Ein Pfeil kündigt seine Seite an. Er zieht langsam quer durchs Bild und lässt bei Abschuss einen garantierten Waffenfund fallen. Wer ihn verpasst, fliegt normal weiter. Pause und Etappenwechsel erzeugen keinen zweiten Frachter. Ein Neustart zählt als neuer Versuch. Im Testgelände bleibt er aus.
- **Elitegegner.** Ein bekannter Gegner erhält genau eine sichtbare Besonderheit. Ein Panzer mit zwei leuchtenden Schildplatten ist von vorn geschützt, ein Kommandant verbindet sich durch Lichtlinien mit den Drohnen, die er verstärkt. Diese Varianten können normale Wellenplätze belegen. Die fünf geplanten Zwischengegner aus `GEGNER.md` bleiben eigene Begegnungen.
- **Ereignisse.** Gelegentlich fliegt eine verbündete Staffel für eine Welle mit oder ein Wrack stößt eine Reihe Kühlkapseln aus. Kein Ereignis verdrängt den Schatzträger oder überlagert die erste Erklärung einer Missionsmechanik.

## Was macht jede Mission anders?

Eine Missionsmechanik ist eine wiederkehrende Regel, die verändert, wohin man fliegt oder worauf man zuerst schießt. In einer ruhigen Welle kennenlernen, später unter Beschuss nutzen. Der Boss bleibt das Missionsziel. Wer einen Vorteil verpasst, kann trotzdem gewinnen.

| Mission | Entscheidung im Flug |
|---|---|
| Trümmerfeld | Hinter einer Wrackplatte vor einer Salve Schutz suchen oder sie zerschießen, um freie Schussbahn zu bekommen. |
| Ionen-Nebel | In eine blau markierte Wolke fliegen, um die Waffen schneller zu kühlen, oder auf der eigenen Angriffslinie bleiben. |
| Zitadelle | Erst den seitlichen Generator zerstören, um mehrere Geschütze abzuschalten, oder direkt durch die Mitte angreifen. |
| Minengürtel | Eine Mine im richtigen Moment abschießen, damit die Kettenreaktion eine Formation erwischt. |
| Schwarmträger | Ein Bruttor vor dem Öffnen zerstören oder die austretenden Drohnen für eine lange Combo nutzen. |
| Schlund | Einen angekündigten Sog zum schnellen Spurwechsel nutzen oder in einer geschützten Randzone bleiben. |

## Gegner und Geschosse

Ein Sicheljäger mit nach vorn gezogenen Flügeln, ein kantiger Rammbock mit schweren Seitenplatten und ein Quallenschiff mit nachlaufenden Energiefäden sollen schon im Schattenriss unterscheidbar sein.

Für den räumlichen Eindruck in Canvas 2D die seitliche Geschwindigkeit glätten und daraus die Schräglage ableiten. Bei einer Kurve verkürzt sich ein Flügel, die gegenüberliegende Rumpfseite wird sichtbar und eine Lichtkante wandert über das Cockpit. Beim Geradeausflug richtet sich das Schiff weich auf. Trefferfläche und Flugbahn bleiben stabil.

Gezielte Schüsse werden zu leuchtenden Pfeilspitzen, Fächer zu kurzen Tropfen und schwere Geschosse zu rotierenden Kristallen. Die Spitze zeigt in Flugrichtung. Der helle Kern markiert die Trefferfläche, der kurze Schweif ist ungefährlich. Den dunklen Kontrastrand aus `js/gfx/render.js` auf hellem Explosionsfeuer erhalten.

## Sechs Bossformen

| Boss | Silhouette und sichtbare Angriffsvorbereitung |
|---|---|
| Goliath | Breiter gepanzerter Kreuzer. Zwei schwere Geschütztürme schwenken vor der Salve ein. |
| Hydra | Drei bewegliche Schlangenhälse. Der feuernde Kopf zieht sich kurz zurück. |
| Leviathan | Langer segmentierter Weltraumwal. Licht läuft vor dem Angriff von der Schwanzflosse bis zum Maul. |
| Arachne | Dünne mechanische Spinnenbeine spannen leuchtende Fäden zwischen den Minen. |
| Matriarchin | Ein organischer Blütenkelch öffnet seine Panzerblätter und gibt Drohnennester frei. |
| Erebos | Gebrochene, gegenläufig rotierende Ringe um einen dunklen Kern. Die Lücken richten sich vor dem Lanzenangriff aus. |

Erster Test auf dem Handy mit Goliath und Hydra. Sind beide ohne Farbe und Namen sofort erkennbar? Bleiben die gefährlichen Geschosse bei voller eigener Bewaffnung sichtbar? Lassen sich Flügel und Schmuckteile klar von den tatsächlich treffbaren Flächen unterscheiden?
