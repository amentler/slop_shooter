# Starfall Protocol – Spieldefinition

Diese Datei hält alle Anforderungen und Entscheidungen fest, damit das Spiel eindeutig definiert ist.
Sie beschreibt den Soll-Zustand. Was davon umgesetzt und geprüft ist, steht in `TODO.md`; dort steht auch die Sammelliste aller offenen Entscheidungen.

Kennzeichnung:
- **[A]** Anforderung des Auftraggebers
- **[V]** Vorschlag der Umsetzung – gilt, bis er geändert wird (vor allem Zahlenwerte und Namen)
- **[O]** offen, noch zu entscheiden

Konzeptdateien vertiefen einzelne Bereiche. Diese Datei verweist auf sie, statt ihren Inhalt zu wiederholen. Alles, was dort steht, ist [V], solange es hier nicht als [A] geführt wird.

| Datei | Inhalt | Aufgabenliste |
|---|---|---|
| `ARCHITEKTUR.md` | Aufbau des Codes: Ist-Analyse, Zielstruktur, Regeln, Prüfregeln | R0–R7 |
| `UIUX.md` | Bedienung und Oberfläche: Befunde B1–B12, Zielbild | A1–A6 |
| `VFX.md` | Effekte, Flächen und Texturen, Leistungsregeln | 1–8 |
| `GEGNER.md` | Gegnerkonzept: 15 normale Gegnertypen, Gruppen und Formationen, 5 Zwischengegner, Verteilung auf die Missionen | G1–G6 |

Das Balancing-Konzept `BALANCE.md` (Schwierigkeit, Drop-Häufigkeit und Drop-Stufen, Fortschrittskurve) ist in Arbeit und liegt noch nicht vor.

`QM.md` ist kein Konzept, sondern der Bericht der Qualitätssicherung (Runde 1 vom 23.12.2026) mit den Befunden A1–A2, F1–F7, V1–V6 und U1–U7. Die Fehlerbehebung läuft; die Befunde werden hier nicht wiederholt.

Alle Zahlenwerte sollen als Daten vorliegen und ohne Eingriff in die Spiellogik änderbar sein. Die meisten stehen in den Dateien unter `js/data/` (Aufteilung: `ARCHITEKTUR.md`, Abschnitt 2.2); einige stehen noch im Programmcode (Skills, Wingmen, Abläufe der Bosse, Flugverhalten – siehe `ARCHITEKTUR.md`, Abschnitt 1.4, W1–W3; dazu Klänge und Musik in `js/audio.js`).

---

## 1. Grundkonzept

- [A] Vertikaler Scroll-Shooter als responsive Website für Smartphone, Tablet und PC.
- [A] Fortlaufende Kampagne mit dauerhaftem Fortschritt, wiederholbaren Missionen und einem eigenen Endboss pro Level.
- [A] Ein verlorener Einsatz setzt den dauerhaften Fortschritt nicht zurück.
- [A] Läuft lokal (`localhost`) und als private gehostete Seite.
- [A] Der Name „Starfall Protocol" ist bereits an ein anderes Spiel vergeben und gilt nur noch vorläufig. Das Spiel bekommt einen neuen Namen, der noch nicht vergeben ist; danach wird alles umbenannt.
- [O] Der neue Name. Die Namenssuche empfiehlt „Vektorglut", als englische Alternative „Smeltwave". Geprüft wurden Websuche, Steam, App Store und itch.io; die Markenregister wurden nicht geprüft. Der Auftraggeber hat noch nicht entschieden.

## 2. Technik

- [A] HTML, CSS und JavaScript ohne externe Laufzeitabhängigkeiten.
- [A] Level, Bosse, Schiffe, Fähigkeiten, Waffen und Upgrades sind als Daten strukturiert, damit Inhalte leicht ergänzt werden können.
- [V] Eigene Canvas-2D-Engine. WebAssembly bringt hier nichts, weil das Zeichnen der Engpass ist. Falls die Leistung auf Handys nicht reicht, wird das Rendering auf WebGL (z. B. PixiJS) umgestellt.
- [V] Kein Build-Schritt. Das Spiel läuft vom Server und direkt aus der Datei (`file://`); für die gehostete Fassung lassen sich alle Dateien mechanisch in eine einzige HTML-Datei einsetzen.
- [V] Lokaler Webserver `serve.ps1` (reines PowerShell), weil weder Node.js noch Python installiert sind.
- [A] Spielstand im Browser (`localStorage`), automatisch gespeichert; zusätzlich Export/Import als Text oder Datei für den Gerätewechsel.
- [V] Spielstände älterer Fassungen werden beim Laden und beim Import in die aktuelle Form umgerechnet. Das gilt auch nach der Umbenennung des Spiels: Der bisherige Speicherort wird weiter gelesen.
- [V] Kennungen, die in Spielständen stehen (Waffen, Schiffe, Level, Attribute), werden nie umbenannt.
- [V] Zielstruktur des Codes, Schichten und Schnittstellen: siehe `ARCHITEKTUR.md`, Abschnitt 2.

## 3. Grafik, Ton und Bedienung

### Grafik

- [A] Neon-Vektor-Look mit Bloom-Effekt, angelehnt an die Anmutung von „Radiant", aber glatter (weniger pixelig). Eigene Formen, kein Nachbau.
- [A] Die Grafik soll beeindruckender sein als bisher.
- [A] Die Grafik besteht nicht nur aus Strichen, sondern auch aus Flächen mit einfachen Texturen. Als Beispiele nennt der Auftraggeber Meteoriten und größere Raumschiffe (zum Spielinhalt dieser Beispiele siehe „Gelände" in Abschnitt 4).
- [V] Gefüllte Körper für Schiffe, Gegner, Bosse und Gelände: dunkle, texturierte Füllung, Einfärbung in der Objektfarbe, Schattierung und Neonkante. Die Füllungen bleiben dunkel, damit Geschosse davor genauso leuchten wie vor dem Hintergrund. Einzelheiten: `VFX.md`, Abschnitt 3 „Flächen und Texturen".
- [V] Was Schaden macht oder blockiert, hat eine helle Kante, und diese liegt genau auf der Kollisionsgrenze. Kulisse hat keine helle Kante.
- [V] Zeichenfolge von hinten nach vorn: Hintergrund, Kulisse, Gelände, Gegner, Spieler, Drops, eigene Geschosse und Effekte, zuoberst die Gegnergeschosse.
- [V] Alles wird im Browser gezeichnet; es gibt keine Bilddateien.
- [V] Zusätzliche Effekte (unter anderem gestufte Explosionen, Trefferfunken, Mündungsfeuer, Triebwerk, Hintergrund mit Tiefe und eigener Kulisse je Level, Boss-Auftritt und Boss-Ende, Anzeige von Schild, Hitze und Energie am Schiff, Bahnspuren): Katalog und Reihenfolge in `VFX.md`, Abschnitte 2 und 5. Der Auftraggeber hat den Katalog noch nicht bestätigt.
- [O] Treffer-Stopp: Soll das Bild bei großen Abschüssen und eigenen Treffern für 40–60 ms anhalten und beim Boss-Ende in Zeitlupe laufen (`VFX.md`, Abschnitt 6)?
- [V] Bloom ist abschaltbar (Leistung). Kein Effekt hängt vom Bloom ab.
- [V] Drei Qualitätsstufen der Effekte (hoch, mittel, niedrig); bei zu langsamen Bildern regelt das Spiel innerhalb einer Mission selbst herunter (`VFX.md`, Abschnitt 4).
- [O] Eine Einstellung „Effekte: Auto/Hoch/Mittel/Niedrig" im Menü neben dem Bloom-Schalter.
- [V] Wer im Betriebssystem reduzierte Bewegung eingestellt hat, bekommt schwächeres Wackeln, keinen Bildblitz und keinen Treffer-Stopp.

Das Aussehen der Waffen steht in Abschnitt 8.

### Ton und Musik

Ton und Musik sind umgesetzt (`js/audio.js`). Der Auftraggeber hat sie nicht eigens angefordert und noch nicht gehört; alles hier ist deshalb [V].

- [V] Alle Klänge und die Musik entstehen im Browser (Web Audio); es gibt keine Audiodateien.
- [V] Effekte: 38 Klänge und ein Dauerton für Strahlwaffen.

| Gruppe | Klänge [V] |
|---|---|
| Schüsse | je nach Waffe: Geschoss, Gewehr, Kanone, Streulauf, Laserimpuls, Energieblase, Flamme, Rakete, Suchdrohne; dazu Wingman. Jede Waffe ist leicht anders gestimmt. |
| Treffer und Abschüsse | Treffer, zurückgeworfenes Geschoss, kleine und große Explosion, Boss-Ende, Zerstörung des eigenen Schiffs |
| Eigenes Schiff | Schildtreffer (hell), Hüllentreffer (tief), Überhitzung, wieder abgekühlt, Energie leer, Skill ausgelöst, Skill bereit |
| Einsammeln | Upgrade, Waffe, Wingman |
| Ablauf | Boss-Warnung, Sieg, Niederlage |
| Menü und Werkstatt | Klick, Kauf, Fehler, Ausrüsten, Verschmelzen, Teilen, Fusion, Upgrade ein- und ausbauen |

- [V] Musik: drei Stimmungen, die weich ineinander überblenden – Menü (ruhig), Mission (treibend) und Boss (schnell, dunkel). Zwischen Boss-Ende bzw. eigener Zerstörung und dem Missionsende schweigt die Musik.
- [V] Lautstärke: Effekte und Musik getrennt in den Stufen aus, leise, mittel und laut, einstellbar im Menü „Spielstand". Voreinstellung ist mittel. Die Einstellung steht im Spielstand; ältere Spielstände erhalten mittel.
- [V] Der Ton startet mit dem ersten Tippen, Klicken oder Tastendruck, weil Browser ihn vorher sperren.
- [V] In der Pause halten Musik und Strahl-Dauerton an; Menüklänge bleiben hörbar. Ist die Seite verdeckt, schweigt alles. Im Zeitraffer der Entwicklerhilfe entsteht kein Ton.
- [V] Damit Dauerfeuer nicht übersteuert, erklingen höchstens 18 Stimmen gleichzeitig und höchstens 26 Schuss- und Trefferklänge je Sekunde; die Summe läuft über einen Begrenzer.
- [V] Ohne Web Audio oder bei einem Tonfehler läuft das Spiel stumm und fehlerfrei weiter.
- [O] Der Klang ist ungehört: Geprüft ist nur rechnerisch, dass jeder Klang hörbar ist und nichts übersteuert (`?audiotest=1`, zugleich ein Vorhörlauf). Der Auftraggeber muss Effekte und Musik anhören und bestätigen.

### Steuerung

- [A] Steuerung: Ziehen per Touch, WASD/Pfeiltasten am PC, automatisches Feuer.
- [A] Flugverhalten leicht träge, „minimal wie ein echtes Flugzeug": Man spürt eine leichte Beschleunigung und ein leichtes Abbremsen, und das Schiff legt sich dezent in die Kurve.
- [A] Kein Gummiband: Beim Abbremsen wird das Schiff nie dorthin zurückgezogen, wo es vorher war. Es rollt aus und bleibt stehen, wo es zum Stillstand kommt.
- [V] Tasten: Loslassen bremst aus (ca. 0,13 s). Ziehen: Das Schiff fliegt zum Zielpunkt und bremst davor ab, ohne darüber hinauszuschießen.
- [V] Tasten: Leertaste = Skill, 1–6 = Waffe ein/aus, P/Esc = Pause.

### Anzeigen und Menüs

- [A] Anzeige von Hülle und Schild, Skill mit Abklingzeit, Pause und Neustart.
- [V] Weitere Anzeigen: Hitze, Energie, Bossleben, Schadenszahlen, gesammelte Upgrades.
- [V] Zielbild der Oberfläche (`UIUX.md`, Abschnitt 2), vom Auftraggeber noch nicht bestätigt:

| Bereich | Zielbild [V] |
|---|---|
| Anzeigen im Flug | Vier beschriftete Balken (Hülle, Schild, Hitze, Energie); Waffenschalter als schmale Spalte aus Icon-Knöpfen am linken Rand; Skill-Name ohne Überlauf. |
| Hangar | Drei Reiter: Schiff, Ausrüstung, Attribute. |
| Werkstatt | Bewaffnungsleiste, die beim Scrollen sichtbar bleibt; drei Reiter: Inventar, Kaufen, Rezepte; Detailblatt am unteren Rand, ab 900 px Breite als rechte Spalte. |
| Bedienelemente | Mindestens 44 px hoch, Schrift mindestens 11 px. |

Die Regeln für Inventar und Werkstatt stehen in Abschnitt 8.

## 4. Kampagne und Gegner

- [A] Drei fest konzipierte Level mit steigender Schwierigkeit, linear freigeschaltet, absolvierte Level erneut spielbar:
  1. Trümmerfeld – Boss Goliath (schwerer Kreuzer mit Streufeuer)
  2. Ionen-Nebel – Boss Hydra (schneller Kommandant mit Zielprojektilen)
  3. Zitadelle – Boss Leviathan (mehrphasig, Sperrfeuer)
- [A] Die Kampagne hat zehn Missionen. Gebaut sind heute sechs.
- [V] Die Missionen 4 bis 6 (Minengürtel, Schwarmträger, Schlund) hat das Leveldesign ergänzt; sie werden wie die ersten drei linear freigeschaltet und sind wiederholbar.
- [O] Die Missionen 7 bis 10 sind noch nicht entworfen: Namen, Bosse, Gelände, Faktoren und Wellenpläne fehlen. `GEGNER.md` und der heutige Code rechnen mit sechs Missionen.
- [A] Schwierigkeit: Der Skill soll nicht ständig nötig sein. Manche Gegner fallen mit einem einzigen Schuss.
- [A] Schwierigkeit: Man soll ein Level nicht fünfmal wiederholen müssen, um es zu schaffen. Wer gut spielt, schafft es direkt; wer schlecht spielt, braucht zwei bis drei Versuche. Deshalb sollen Verbesserungen substanziell sein oder oft droppen, damit man den Fortschritt spürt. Die Fortschrittsziele dazu stehen in Abschnitt 10.
- [A] Credits für besiegte Gegner und für erfolgreiche Missionen (Münzen: siehe Abschnitt 10).
- [O] Der Auftraggeber hat die Missionen 4 bis 6 sowie die Gegner und Bosse, die das Leveldesign ergänzt hat, noch nicht bestätigt.

### Etappen

- [A] Eine Mission kann bis zu drei Etappen haben.
- [A] In jeder Etappe kann man die Werkstatt aufsuchen und craften.
- [A] Der Wechsel zwischen Missionen erlaubt zusätzlich den Kauf neuer Dinge.
- [A] Während des Flugs gibt es weder Werkstatt noch Crafting. Dort wirkt nur, was sich von selbst anwendet: eingesammelte Attribut-Verbesserungen (Abschnitt 7, „Drops im Flug") und gefundene Waffen, die in einen freien Waffenplatz kommen (Abschnitt 8, „Waffen finden").
- [V] Auslegung: Die Werkstatt öffnet sich zwischen zwei Etappen, nicht mitten im Flug. Zwischen Etappen gibt es dort nur das Inventar und das Crafting (ausrüsten, verschmelzen, teilen, fusionieren, zerlegen, Waffen-Upgrades ein- und ausbauen), aber keinen Kauf. Zwischen Missionen stehen Werkstatt und Hangar vollständig offen.
- [V] Etappen sind noch nicht umgesetzt: Heute besteht jede Mission aus einem Stück, und Werkstatt und Hangar sind nur zwischen Missionen erreichbar.
- [O] Was zählt zwischen Etappen als Kauf? Zu entscheiden für Basiswaffen, Zusatzgeräte und ihre Aufwertung, Waffenkühler und ihre Aufwertung, Attributstufen, Schiffe und die Fusionsgebühr. Die Fusionsgebühr kostet Credits, gehört aber zum Crafting; ohne sie wäre zwischen Etappen nur Verschmelzen, Teilen und Zerlegen möglich.
- [O] Darf man zwischen Etappen das Schiff wechseln?
- [O] Bleiben Hülle, Schild, Hitze, Energie, die Abklingzeit des Skills und ein laufender Reflexionsschild zwischen Etappen erhalten, oder beginnt jede Etappe mit vollen Werten? Kehren verlorene Wingmen zur nächsten Etappe zurück?
- [O] Was geschieht bei einer Niederlage in Etappe 2 oder 3: die ganze Mission neu oder Neustart ab der Etappe? Die eingesammelten Münzen bleiben in jedem Fall erhalten (Abschnitt 10).
- [O] Womit endet eine Etappe: mit einem Boss, einem Zwischengegner oder ohne Kampf? Der Endboss der Mission steht am Ende der letzten Etappe (Abschnitt 1).
- [O] Welche Missionen haben wie viele Etappen, und werden die sechs gebauten Missionen in Etappen geteilt?
- [O] Wann wird gespeichert: nach jeder Etappe, sodass man eine Mission später an der Etappe fortsetzen kann, oder nur am Missionsende? Kann man eine Mission zwischen zwei Etappen abbrechen?
- [O] Zählt die Missionsprämie einmal am Ende oder anteilig je Etappe?

### Missionen

[V] Alle Werte und die Namen der Missionen 4 bis 6 sind Vorschläge. Die Faktoren einer Mission gelten für das Leben der Gegner, für den Schaden an der eigenen Hülle (auch bei Berührung von Gelände) und für die Credits je Abschuss.

| Nr. | Mission | Boss | Leben der Gegner | Schaden | Credits je Abschuss | Prämie | Gelände |
|---|---|---|---|---|---|---|---|
| 1 | Trümmerfeld | Goliath | ×1,0 | ×1,0 | ×1,0 | 200 | keines |
| 2 | Ionen-Nebel | Hydra | ×1,4 | ×1,15 | ×1,5 | 400 | keines |
| 3 | Zitadelle | Leviathan | ×2,0 | ×1,3 | ×2,2 | 700 | keines |
| 4 | Minengürtel | Arachne | ×2,7 | ×1,45 | ×3,0 | 1100 | zwei Meteoritenfelder, zwei Waffenplattformen (zusammen 3 Geschütze) |
| 5 | Schwarmträger | Matriarchin | ×3,5 | ×1,6 | ×4,0 | 1600 | zwei Gänge durch den Rumpf eines Brutträgers (3 und 5 Wandgeschütze) |
| 6 | Schlund | Erebos | ×4,5 | ×1,8 | ×5,2 | 2400 | zwei Meteoritenfelder, drei Waffenplattformen (zusammen 4 Geschütze), ein Gang (7 Wandgeschütze) |

- [V] Neue Gegnertypen werden schrittweise eingeführt: Querläufer ab Mission 2, Spalter ab Mission 3, Minenleger und Bollwerk ab Mission 4, Brutschiff und Stachel ab Mission 5. Ein neuer Typ erscheint zuerst allein oder in kleiner Zahl.
- [V] Der Wellenplan jeder Mission (Zeitpunkt, Gegnertyp, Anzahl, Abstand, Position) steht in `js/data/levels.js` und wird hier nicht wiederholt.

### Gegner

Anforderungen an die Gegner:

- [A] Es gibt Gegnergruppen und Gegnerformationen.
- [A] Gegner haben unterschiedliche Waffen.
- [A] Es gibt Selbstmord-Gegner.
- [A] Es gibt Gegner, die sich an das Schiff heften und es schwächen. Sie gehen nur durch Hin-und-her-Fliegen wieder ab.
- [A] Weitere ungewöhnliche Gegnertypen sind erwünscht.
- [A] Vorerst gibt es 15 normale Gegnertypen.
- [V] Das Gegnerkonzept steht in `GEGNER.md`: die 15 Typen (Abschnitt 2), Gruppen und Formationen (Abschnitt 3), ihre Verteilung auf die Missionen (Abschnitt 5) und die Aufgaben G1 bis G6. Es ist noch nicht umgesetzt und vom Auftraggeber nicht bestätigt. Zu den 15 zählt es die elf eigenständigen Typen von heute – Kamikaze, Panzer und Brutschiff überarbeitet – und vier neue: Klette (Anhefter), Koppler, Elster und Hüter. Mine und Scherbe gelten dort als Ableger, Meteorit und Geschütz als Gelände; sie zählen nicht mit.
- [O] Die Entscheidungen, die `GEGNER.md` in Abschnitt 7 dem Auftraggeber vorlegt, darunter die Zählweise der 15 Typen, die Überarbeitung von Kamikaze und Panzer (ändert Mission 1 und den Kampf gegen Hydra), der Gruppenbonus sowie Namen und Farben.
- [O] Widerspruch zur Anforderung „nur durch Hin-und-her-Fliegen": `GEGNER.md` schlägt vor, dass auch jeder Skill alle Kletten abwirft.

Stand heute, bis `GEGNER.md` umgesetzt ist: [V] Alle Werte und Namen sind Vorschläge. Das Leben ist der Grundwert; er wird mit dem Faktor der Mission multipliziert.

| Gegner | Leben | Credits | Verhalten |
|---|---|---|---|
| Drohne | 10 | 5 | fliegt geradeaus; fällt in Mission 1 mit einem Treffer |
| Kamikaze | 10 | 9 | verfolgt das Schiff; fällt in Mission 1 mit einem Treffer |
| Jäger | 20 | 10 | fliegt in Schlangenlinie, schießt nach unten |
| Schütze | 36 | 16 | hält oben an, schießt gezielt |
| Panzer | 110 | 40 | langsam, schießt einen Dreierfächer |
| Querläufer | 14 | 12 | fliegt von der Seite ein, kreuzt das Feld und lässt Geschosse senkrecht fallen |
| Minenleger | 55 | 26 | pendelt langsam abwärts und setzt bis zu 5 Minen ab |
| Mine | 8 | 1 | treibt, blinkt vor der Zündung und zerplatzt nach 4,5 s in 8 Geschosse im Kreis; lässt sich vorher abschießen |
| Bollwerk | 44 | 28 | Schild hält 2,6 s lang alles ab; dann öffnet es ihn für 2,4 s, feuert einen Dreierfächer und ist verwundbar |
| Spalter | 40 | 18 | zerbricht beim Abschuss in zwei Scherben |
| Scherbe | 8 | 4 | stiebt seitlich weg und fällt schnell |
| Brutschiff | 150 | 60 | hält oben an und stößt viermal ein Drohnenpaar aus; die Schächte leuchten vorher auf |
| Stachel | 10 | 12 | richtet sich oben auf das Schiff aus (Ziellinie), rastet ein und stürzt senkrecht herab |
| Meteorit (zerstörbar) | 26 | 2 | Teil eines Meteoritenfelds; Größe und Leben hängen vom Feld ab (siehe „Gelände") |
| Geschütz | 60 | 22 | sitzt fest auf einer Gangwand oder Waffenplattform, dreht das Rohr zum Schiff und feuert alle 2,4 s in Rohrrichtung |

### Zusammenstoß

- [A] Stößt das Schiff gegen einen Gegner, verursacht der Gegner Schaden und wird zerstört.
- [A] Dasselbe gilt für Wingmen: Ein Wingman, der mit einem Gegner zusammenstößt, wird zerstört.
- [V] Einzelheiten der Umsetzung:

| Thema | Regel [V] |
|---|---|
| Schaden am Schiff | 18 × Schadensfaktor der Mission, bei einem Boss 25 × Schadensfaktor; erst auf den Schild, dann auf die Hülle. |
| Bosse | Ein Boss wird durch den Zusammenstoß nicht zerstört. Nach der Berührung ist das Schiff 0,7 s unverwundbar. |
| Wingman | Der Zusammenstoß zerstört den Wingman und den Gegner; ein Boss überlebt. Der Wingman ist nur für den Rest der Mission verloren (siehe Abschnitt 7, „Wingmen"). |
| Skills | Im Schutzimpuls zerstört die Berührung jeden Gegner außer Bossen, ohne dass das Schiff Schaden nimmt. Im Phasenmodus gibt es keinen Zusammenstoß. |
| Gelände | Für die Berührung von Gelände gilt eine eigene Regel (siehe „Gelände"). |

- [O] Nach jedem Treffer ist das Schiff 0,35 s unverwundbar. Gegner, die es in dieser Zeit berühren, machen heute keinen Schaden und werden auch nicht zerstört; sie fliegen durch das Schiff hindurch. Zu entscheiden: Sollen sie trotzdem zerstört werden?
- [O] Soll der Zusammenstoß auch Zwischengegner nicht zerstören? `GEGNER.md` schlägt vor, sie hier wie Bosse zu behandeln, und sieht für den Anhefter eine Ausnahme vor (anheften statt zerstören).

### Zwischengegner

- [A] Es gibt Zwischengegner: Sie haben mehr Leben als normale Gegner, sind mobil und folgen keiner festen Formation, sondern fliegen frei wie der Spieler selbst; man muss sie bekämpfen.
- [A] Vorerst gibt es fünf Zwischengegner. Sie kommen ein- bis zweimal pro Level vor.
- [A] Sie sind etwas größer und nicht ganz so schnell.
- [A] Ihr Leben ist ein Bruchteil des Lebens eines Endgegners, aber deutlich mehr als das der normalen Gegner. Als Größenordnung nennt der Auftraggeber rund 20 Schuss gegenüber rund 100 beim Endgegner; die Zahl ist ausdrücklich nicht bindend.
- [A] Man sieht nicht genau, wie viel Leben sie haben. Sie haben drei Stufen der Zerstörung, die man an ihrem Aussehen erkennt.
- [A] Mit jeder Stufe werden sie etwas schwächer: anfangs recht stark, dann zum Beispiel langsamer, mit einer Waffe weniger oder einem Wingman weniger.
- [V] Die fünf Zwischengegner Sichel, Rottenführer, Köcher, Brennglas und Strudel, ihre Regeln (Leben als Anteil am Leben des Missionsbosses, freies Flugverhalten, Zerstörungsstufen, Auftritt, Abzug, Belohnung) und ihre Verteilung auf die Missionen stehen in `GEGNER.md`, Abschnitte 4 und 5. Sie sind noch nicht umgesetzt und vom Auftraggeber nicht bestätigt.
- [O] Offen sind nach `GEGNER.md`, Abschnitt 7, unter anderem: Laufen die Wellen während eines Zwischengegners weiter? Zieht er nach einer Zeit ab und kehrt mit Restleben zurück, oder bleibt er bis zur Zerstörung? Bleiben die Schadenszahlen an ihm sichtbar, obwohl sie den zugefügten Schaden verraten?

### Bosse

[V] Alle Werte, die Namen der Bosse 4 bis 6 und die Abläufe sind Vorschläge. Das Leben der Bosse wird nicht mit dem Faktor der Mission multipliziert. Bei jedem Phasenwechsel werden die gegnerischen Geschosse vom Feld geräumt und die Phase wird angesagt.

| Boss | Mission | Leben | Credits | Ablauf |
|---|---|---|---|---|
| Goliath | 1 | 900 | 150 | Fächer und gezielte Doppelsalven; unter 40 % Leben schneller |
| Hydra | 2 | 1900 | 300 | schnell und beweglich, gezielte Dreiersalven und Doppelfächer; unter 50 % Leben schneller und mit Kamikaze-Paaren |
| Leviathan | 3 | 3400 | 500 | drei Phasen: Spirale, Fächer mit Zielschüssen, Doppelspirale mit Drohnen |
| Arachne | 4 | 4800 | 750 | Minenweberin, legt in allen Phasen Minenreihen; drei Phasen: gezielte Doppelschüsse, gekreuzte Fächer („Netz"), Geschossringe mit Zielschüssen |
| Matriarchin | 5 | 5400 | 1100 | Brutträgerin mit Schildzyklus: bei geschlossenem Schild unverwundbar, stößt Drohnen aus und feuert einen langsamen Vorhang; bei offenem Schild gezielte Dreiersalven, ab Phase 2 dazu eine Spirale; in Phase 3 bricht der Schild endgültig und sie wirft Scherben |
| Erebos | 6 | 9000 | 1600 | vier Phasen: Lanzen auf drei Bahnen mit Fächern; Spiralschübe mit Pausen und Stacheln; Geschosswände mit wandernder Lücke und einer Lanze; Lanzen auf zwei Bahnen mit Ringen und Zielschüssen |

- [V] Lanzen des Erebos sind senkrechte Strahlbahnen: Das Feld ist in 5 Bahnen geteilt, die Bahn des Schiffs ist immer dabei. Eine Bahn wird 1 s lang angekündigt und brennt dann 0,45 s.

### Gelände

- [A] Im Spielfeld gibt es Gelände. Als Beispiele nennt der Auftraggeber Meteoriten und größere Raumschiffe, durch die man hindurchfliegt: Sie haben Gänge, sodass man weniger Platz hat.
- [A] Stationäre Kanonen, die an Waffenplattformen befestigt sind, können als weitere Gegner dazukommen.
- [V] Es gibt drei Arten von Gelände: Meteoritenfelder, Gänge durch ein Großschiff und Waffenplattformen. Gelände zieht von oben nach unten durchs Bild. Welche Mission welches Gelände hat, steht in der Tabelle unter „Missionen"; Mission 1 bis 3 haben keines.
- [V] Die Regeln des Geländes, vom Auftraggeber noch nicht bestätigt:

| Thema | Regel [V] |
|---|---|
| Berührung | Sie kostet Schild bzw. Hülle (8 × Schadensfaktor der Mission je Treffer) und schiebt das Schiff aus dem Gelände heraus. Sie zerstört das Schiff nicht sofort. |
| Geschosse und Strahlen | Geschosse beider Seiten und Strahlen enden am Gelände. Explosivgeschosse zünden dort. |
| Gegner | Gegner überfliegen das Gelände. |
| Gänge | Ein Gang lässt an jeder Stelle mindestens 36 % der Feldbreite frei. |
| Meteoriten | Unzerstörbare Meteoriten sind kalt grau-blau, zerstörbare warm braun. Der Anteil der unzerstörbaren liegt je Feld zwischen 25 % und 45 %; sie halten Abstand zueinander, sodass immer eine Lücke bleibt. Zerstörbare Meteoriten sind Gegner; ihr Leben wächst mit ihrer Größe. |
| Geschütze | Geschütze sitzen auf Gangwänden und an der Unterkante von Waffenplattformen und sind zerstörbar. Wandgeschütze schwenken nur in den Gang hinein. Verlässt ihr Gelände das Bild, verschwinden sie mit. |
| Ankündigung | Jeder Geländeabschnitt wird mit einem Warnbanner angekündigt („METEORITENFELD", „ENGSTELLE VORAUS", „WAFFENPLATTFORM"). |
| Boss | Der Boss erscheint erst, wenn alle Wellen gestartet sind und das Gelände durchgezogen ist. |

- [O] Der Co-Pilot und zielsuchende Waffen zielen auch auf zerstörbare Meteoriten und auf Geschütze, weil beide als Gegner gelten. Der Auftraggeber muss entscheiden, ob das gewollt ist.
- [O] Die Fairness von Stachel, Lanzen und Gängen sowie das Leben der Bosse sind ungespielt und Aufgabe des Balancings (Abschnitt 10).
- [V] Aussehen des Geländes (Fels- und Plattentextur, Warnstreifen an Engstellen, Geschütz mit drehendem Rohr und Vorwarnung vor dem Schuss, zerstörte Geschütze bleiben als Wrack stehen): `VFX.md`, Abschnitt 3 und Aufgabe 8. Diese Vorschläge ändern keine Spielregeln.

## 5. Schiffe

- [A] Schiffe unterscheiden sich in Tempo, Attributen, Zahl der Waffenplätze und Zahl der Zusatzplätze. Später auch durch ihre Basisgeräte (z. B. besserer Schild-, Tempo- oder Energie-Booster).
- [A] Es gibt vier Schiffe; später sollen mehr dazukommen.
- [A] Höchstens 5 Waffenplätze pro Schiff. Plätze werden nicht einzeln hinzugekauft; die Zahl gehört zum Schiff.

| Schiff | Rolle | Preis | Waffenplätze | Hülle | Schild | Tempo | Kühlung | Schaden je Waffe | Schussfrequenz | Krit-Chance | Skill (Abklingzeit) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Vanguard | ausgewogener Jäger | Start | 3 | 100 | 50 | 300 | 14 | ×1,0 | ×1,0 | 5 % | Nova-Salve (14 s) |
| Aegis | gepanzerter Kreuzer | 1200 | 5 | 170 | 90 | 230 | 22 | ×0,7 | ×0,9 | 4 % | Schutzimpuls (16 s) |
| Phantom | schneller Abfangjäger | 2000 | 2 | 70 | 40 | 390 | 11 | ×1,35 | ×1,25 | 12 % | Phasenmodus (12 s) |
| Corsair | schweres Kanonenboot | 3500 | 4 | 125 | 60 | 280 | 17 | ×0,85 | ×1,0 | 7 % | Überladung (18 s) |

[V] Alle Werte und die Namen sind Vorschläge. Schiffe mit mehr Waffenplätzen haben weniger Schaden je Waffe. Schussfrequenz und Krit-Chance des Schiffs sind feste Grundwerte für alle seine Waffen; verbessern lassen sie sich nur je Waffe über Waffen-Upgrades (Abschnitt 8).

Skills [V]:
- Nova-Salve: Ring durchschlagender Geschosse, löscht nahe Projektile.
- Schutzimpuls: kurz unverwundbar, Schild voll, Druckwelle.
- Phasenmodus: 4 s unangreifbar, schneller, Schussfrequenz ×1,5.
- Überladung: 5 s keine Hitze, Waffen kühlen sofort ab, Schussfrequenz ×1,3.

- [O] Im Phasenmodus feuert die Phantom 1,5-mal so schnell, ohne dass dadurch mehr Hitze entsteht. Das widerspricht der Anforderung „Eine höhere Feuerrate erzeugt mehr Hitze" (Abschnitt 8, Hitze). Zu entscheiden: Ausnahme für den Skill oder entsprechend mehr Hitze.

## 6. Ausrüstung des Schiffs

- [A] Jedes Schiff hat fest eingebaut: einen Basis-Booster, einen Basis-Schildgenerator und einen Basis-Energiegenerator.
- [A] Zusatzplätze sind ausschließlich **zusätzlich**. Ein gekauftes Zusatzgerät soll einen deutlichen Fortschritt bringen, und man profitiert danach stärker von Upgrades.
- [A] Bis zu 2 Zusatzplätze für Booster, bis zu 2 für Schildgeneratoren, bis zu 2 für Energiegeneratoren. Wie viele ein Schiff hat, gehört zum Schiff.
- [A] Der eine Schildplatz erhöht die Kapazität, der andere das Aufladen; der eine Booster das Tempo, der andere die Wendigkeit.
- [V] Die Reihenfolge ist fest (erst Grundwirkung, dann Spezialisierung). [O] Alternativ könnte man je Platz frei wählen.

| Gerät | Zusatzplatz 1 | Zusatzplatz 2 | Energie | Preis |
|---|---|---|---|---|
| Booster [A] | Schubdüse: +15 % Tempo | Manöverdüse: wendiger | ja | 900 / 1800 |
| Schildgenerator [A] | Kapazitätsgenerator: +50 % Schild | Schnelllader: lädt 80 % schneller, setzt früher ein | ja | 1000 / 2000 |
| Energiegenerator [A] | Erzeugung ×2, Speicher +50 | Erzeugung ×3, Speicher +100 | – | 800 / 1600 |
| Panzerplatte [A] | +40 % Hülle | +80 % Hülle | – | 800 / 1600 |
| Kühler [A] | +40 % Wärmeabfuhr | +80 % Wärmeabfuhr | – | 700 / 1400 |
| Reparaturmodul [A] | repariert 2 Hülle/s | – | ja | 1500 |
| Traktorstrahl [A] | Drops aus 3-facher Entfernung | – | – | 600 |
| Co-Pilot-Sitz [A] | eigener, selbst zielender Waffenplatz | – | – | 2500 |

[V] Die Zahlen und Gerätenamen der Tabelle sind Vorschläge. Welche Zusatzplätze die vier Schiffe haben:

| Schiff | Booster | Schild | Energie | Panzer | Kühler | Reparatur | Traktor | Co-Pilot |
|---|---|---|---|---|---|---|---|---|
| Vanguard | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| Aegis | 0 | 2 | 2 | 2 | 2 | 1 | 0 | 1 |
| Phantom | 2 | 0 | 1 | 0 | 0 | 0 | 1 | 0 |
| Corsair | 2 | 1 | 2 | 1 | 2 | 1 | 1 | 1 |

- [O] Weitere vorgeschlagene, noch nicht entschiedene Plätze: Energiespeicher, Zielcomputer (Krit), Skill-Modul, Frachtraum.

### Aufwerten der Zusatzgeräte

- [A] Jedes eingebaute Zusatzgerät lässt sich einzeln aufwerten. Das gilt für alle Plätze.
- [A] Mit mehr und besseren Geräten wirken die passenden Attribut-Upgrades stärker: Tempo je Booster, Schild je Schildgenerator, [V] ebenso Hülle je Panzerplatte, Kühlung je Kühler und Energie je Energiegenerator. Ein frisch gekauftes Gerät verstärkt sein Attribut erst wenig, nach einer Aufwertung doppelt so stark (Beispiel: erst +2 %, dann +4 % je Attributpunkt).
- [V] Gerätestufen 1 bis 4. Je Gerätestufe wirkt jeder Punkt des passenden Attributs um 50 % seiner Grundwirkung stärker. Beispiel Schild (Grundwirkung +8 % je Attributstufe): ohne Zusatzgerät +8 %, Kapazitätsgenerator Stufe 1 +12 %, Stufe 2 +16 %, Stufe 4 +24 %; ein zweiter Generator zählt genauso dazu.
- [V] Der feste Zuwachs eines Geräts (z. B. +50 % Schild, +15 % Tempo, Wendigkeit, Schnellladen) hängt nicht von seiner Stufe ab.
- [V] Geräte ohne Attribut werden direkt stärker: Reparaturmodul 2 / 3 / 4 / 5 Hülle/s, Traktorstrahl 3- / 4- / 5- / 6-fache Einsammelweite, Co-Pilot-Sitz +0 / 10 / 20 / 30 % Schaden der Co-Pilot-Waffe.
- [V] Aufwertung von Stufe n auf n+1 kostet den halben Kaufpreis des Geräts × n (Schubdüse: 450, 900, 1350).

### Energie

- [A] Booster und Schild brauchen Energie, und die ist endlich. Sie wird vom Energiegenerator erzeugt.
- [V] Speicher 100 (+50 je Zusatzgenerator), Erzeugung 10/s je Generator.
- [V] Verbrauch pro Sekunde: Basis-Booster 4, je Zusatz-Booster 6 (nur beim Schub); Basis-Schildgenerator 5, je Zusatz 5 (nur beim Aufladen); Reparaturmodul 4 (nur beim Reparieren); Waffenkühler 3 je feuernder Waffe.
- [V] Ist der Speicher leer, arbeiten alle Verbraucher nur noch im Verhältnis Erzeugung zu Bedarf. Ganz ohne Strom bleiben 55 % des Tempos.
- [V] Die Basisausstattung allein kommt nie in Energienot.

### Co-Pilot

- [A] Ein Schiff kann einen Co-Pilot-Sitz bekommen. Der Co-Pilot feuert eine einzelne Waffe an seinem eigenen Platz gezielt ab.
- [V] Er zielt selbstständig auf den nächsten Gegner im Bild. Seine Waffe zählt für die Hitze mit.

## 7. Attribute des Schiffs und Drops

- [A] Attribute eines Schiffs lassen sich durch Einsammeln oder durch Kauf verbessern, beides dauerhaft. Wer im Flug „Tempo" einsammelt, hat dauerhaft mehr Tempo.
- [A] Schaden ist kein Attribut. Mehr Schaden gibt es nur über die Stufe der Waffen.
- [A] Verbesserungen an Waffen wirken nie auf alle Waffen zugleich, sondern immer nur auf eine. Feuerrate ist deshalb kein Attribut des Schiffs, sondern ein Waffen-Upgrade (Abschnitt 8). [V] Dasselbe gilt für kritische Treffer.
- [V] Jedes Attribut hat 10 Stufen zu je 3 Punkten. Ein eingesammeltes Upgrade gibt 1 Punkt für das gerade geflogene Schiff, ein Kauf im Hangar eine ganze Stufe (100 bis 1360 Credits).

| Attribut | Wirkung je Stufe [V] | als Drop |
|---|---|---|
| Hülle | +8 % (verstärkt durch Panzerplatten) | nein |
| Schild | +8 % (verstärkt durch Schildgeneratoren) | ja |
| Geschwindigkeit | +4 % (verstärkt durch Booster) | ja |
| Schildregeneration | +10 % | nein |
| Skill-Abklingzeit | −4 % | ja |
| Kühlung | +10 % (verstärkt durch Kühler) | ja |
| Energie | +8 % Erzeugung (verstärkt durch Energiegeneratoren) | ja |

### Drops im Flug

- [A] Upgrades droppen regelmäßig, etwa alle 10–20 Sekunden.
- [A] Geforderte Drop-Arten: Tempo, kritische Treffer, Schussgeschwindigkeit, Schild, Reflexionsschild, Wingmen, Skill-Abklingzeit. [V] Dazu Kühlung und Energie.
- [A] Eingesammelte Attribut-Verbesserungen (z. B. Schildstärke) wirken im Flug sofort und dauerhaft.
- [V] „Schussgeschwindigkeit" und „kritische Treffer" droppen als Waffen-Upgrades Feuerrate und Krit; sie wandern ins Inventar statt sofort zu wirken.
- [V] Der nächste Abschuss nach Ablauf der Zeit lässt den Drop fallen; fällt 4 s lang kein Gegner, kommt er von oben. Drops werden in der Nähe zum Schiff gezogen.
- [V] Reflexionsschild: wirft 8 s lang gegnerische Geschosse als eigene zurück. Gilt nur für die laufende Mission.
- [O] Der Abstand von 10–20 Sekunden stammt aus einer früheren Anforderung. Seither verlangt der Auftraggeber, dass Verbesserungen substanziell sind oder oft droppen und dass Waffen häufiger droppen als heute (Abschnitte 4 und 10). Ob der Abstand bleibt, klärt das Balancing; ändern darf ihn nur der Auftraggeber.
- Waffen als Drops: siehe „Waffen finden" in Abschnitt 8.

### Wingmen

- [A] Wingmen sind dauerhaft, vorerst rudimentär.
- [V] Ein Zusammenstoß mit einem Gegner zerstört einen Wingman (Anforderung in Abschnitt 4, „Zusammenstoß"). Auslegung, die beide Anforderungen verbindet: Der zerstörte Wingman fehlt nur für den Rest der Mission. Zur nächsten Mission sind wieder alle dauerhaft gesammelten Wingmen da.
- [O] Der Auftraggeber muss diese Auslegung bestätigen. Die Alternative ist, dass ein zerstörter Wingman dauerhaft verloren ist; das widerspräche „Wingmen sind dauerhaft".
- [V] Gegnerische Geschosse und Gelände treffen Wingmen nicht.
- [V] Höchstens 4 Wingmen, sie gelten für alle Schiffe, kommen als seltener Drop und feuern einfache Geschosse.
- [V] Solange weniger als 4 Wingmen mitfliegen, kann der Wingman-Drop wieder fallen und einen in der Mission verlorenen ersetzen.

## 8. Waffen

### Grundsatz

- [A] Wenige Standardwaffen, die sich durch Upgrades und Munition individualisieren lassen. Dazu ein System aus Waffen, Upgrades und Crafting.
- [A] Man startet mit der Pistole und normaler Munition.
- [A] Jeder Waffenplatz trägt eine eigene Waffe. Crafting erzeugt ein Ergebnis – eine Waffe –, die in einen Platz gesetzt wird.
- [V] Alle ausgerüsteten Waffen feuern gleichzeitig.
- [A] Einzelne Waffen lassen sich im Flug ein- und ausschalten. So schaltet man auch eine Waffe ab, die man nicht haben will, etwa eine automatisch ausgerüstete (siehe „Waffen finden").
- [V] Die Belegung der Waffenplätze gilt für alle Schiffe gemeinsam: Ein Schiff nutzt so viele der Plätze, wie es hat. Die Waffenkühler gehören dagegen zum einzelnen Schiff (siehe „Hitze").
- [O] Soll jedes Schiff seine eigene Belegung der Waffenplätze haben? Der Architekt hält die heutige Mischung (Plätze gemeinsam, Waffenkühler je Schiff) als Befund fest (`ARCHITEKTUR.md`, Abschnitt 5.2).

### Aussehen

- [A] Alle Waffen feuern aus derselben Quelle (der Bugmündung des Schiffs), auch die des Co-Piloten.
- [A] Die Waffen sollen farbenfroh sein und sich im Aussehen deutlich unterscheiden.
- [A] Normale Munition sieht wie Munition aus, nicht wie ein Laser (kurze Kugel statt Leuchtstrich).
- [V] Jede Basiswaffe und jede von Hand festgelegte Fusion hat eine eigene Farbe; die Prismen-Railgun wechselt laufend die Farbe. Nach Regeln erzeugte Fusionen übernehmen die Hauptfarbe ihres Kerns und als Kernfarbe die Farbe ihrer ersten Eigenschaft (Welle, Rakete oder Zielsuche).
- [O] Sollen auch die nach Regeln erzeugten Fusionen eigene Farben bekommen?
- [V] Die Form der Geschosse ergibt sich aus den enthaltenen Basiswaffen: Gewehr = lange Nadel, Streulauf = Raute bzw. Ring, Kanone = kurze Kapsel bzw. Außenring, Laser = Funkelkreuz bzw. Seitenlinien, Flammen = Glutschweif bzw. Zackenkranz, Energieblase = Halo, Wellenlauf = Punktspur, Raketenwerfer = Triebwerksflamme, Suchdrohnen = umkreisende Punkte. Strahlen zeigen dieselben Merkmale als Pulse, Querstriche, Randlinien oder wandernde Kugeln.

### Basiswaffen

- [A] Jede funktioniert für sich allein.
- [A] Es gibt eine Waffe, die in Kurven feuert (sinusförmig), es gibt Raketen und es gibt zielsuchende Drohnen. Alle drei sind mit den anderen Waffen kombinierbar.

| Waffe | Art | Wirkung [V] | Preis [V] | verfügbar [V] | Hitze/s [V] |
|---|---|---|---|---|---|
| Pistole | Standard | normale Munition | 150 | Start | 5,1 |
| Schnellfeuer-Kanone | Lauf | fast doppelte Frequenz, schwächere Treffer | 350 | Start | 9,7 |
| Gewehrlauf | Lauf | schnelle, starke, durchschlagende Geschosse | 400 | Start | 4,1 |
| Streulauf | Lauf | Fächer aus 3 Geschossen | 350 | Start | 15,3 |
| Laser-Fokus | Lauf | gezielter Dauerstrahl | 600 | nach Mission 1 | 9,0 |
| Energieblase | Munition | große, langsame Energieprojektile | 400 | Start | 8,4 |
| Flammen-Munition | Munition | Flammenwerfer, Brandschaden | 500 | nach Mission 1 | 9,0 |
| Wellenlauf | Lauf | Geschosse fliegen in Schlangenlinie | 450 | Start | 6,6 |
| Raketenwerfer | Lauf | langsame Raketen, die beschleunigen und explodieren | 600 | nach Mission 1 | 5,0 |
| Suchdrohnen | Lauf | Geschosse suchen sich ihr Ziel selbst | 600 | nach Mission 1 | 3,6 |

Die Hitze gilt ohne Waffen-Upgrades bei Schussfrequenz ×1,0 des Schiffs; die Formel steht unter „Hitze".

### Stufen

- [A] Zwei Waffen gleichen Typs und gleicher Stufe ergeben eine Waffe der nächsten Stufe mit höherem Schaden.
- [A] Es braucht immer zwei für die nächste Stufe: 2 für Stufe 2, 4 für Stufe 3, 8 für Stufe 4 und so weiter, bis Stufe 10 (512 Stück).
- [A] Jede Waffe lässt sich wieder teilen: Stufe n ergibt zwei Waffen der Stufe n−1. Das gilt auch für gefundene Waffen.
- [V] Jede Stufe erhöht den Schaden um 20 % (Stufe 10 ≈ ×5,2). Hitze und Frequenz bleiben gleich.
- [V] Verschmelzen und Teilen kosten nichts.

### Fusion (Crafting)

- [A] Verschiedene Waffen lassen sich kombinieren. Vorgegeben: Flammen + Energieblase = Explosivgeschosse, Laser + Energieblase = Photonengeschoss, Kanone + Flammen = Brandgeschosse.
- [A] Auch drei lassen sich kombinieren. Vorgegeben: Photonengeschoss + Streulauf = mehrfaches Photonengeschoss (Photonenfächer), Photonengeschoss + Kanone = Photonenbombe.
- [A] Fusionen verbrauchen die Ausgangswaffen, lassen sich aber wieder zerlegen.
- [V] Die Zutaten müssen dieselbe Stufe haben; die Fusion hat dann diese Stufe.
- [V] Eine Dreifach-Fusion entsteht aus einer Zweier-Fusion plus der fehlenden dritten Basiswaffe. Alle Wege führen zum selben Ergebnis. Beim Zerlegen entsteht der erste in der Liste genannte Weg.
- [V] Fusion kostet 300, Dreifach-Fusion 600 Credits. Zerlegen ist gratis. Die Pistole ist keine Fusionszutat.
- [V] Die Gebühr wird nur fällig, wenn die Fusion gelingt.
- [V] Aus den 9 Basiswaffen (ohne Pistole) ergeben sich 36 Zweier- und 84 Dreifach-Fusionen, mit Pistole und Basiswaffen zusammen 130 Waffen. 15 Zweier- und 20 Dreifach-Fusionen sind von Hand festgelegt (Tabellen unten), die übrigen 21 und 64 entstehen nach Regeln (siehe „Fusionen mit Wellenlauf, Raketenwerfer und Suchdrohnen").

Von Hand festgelegte Zweier-Fusionen (die drei oben vorgegebenen sind [A], der Rest [V]):

| | Gewehr | Streulauf | Laser | Flammen | Energieblase |
|---|---|---|---|---|---|
| **Kanone** | Sturmgewehr | Flak-Batterie | Pulslaser | Brandgeschosse | Plasma-Repetierer |
| **Gewehr** | | Splitterlauf | Railgun | Thermallanze | Ionenlanze |
| **Streulauf** | | | Breitbandstrahl | Feuersturm | Plasmaschrot |
| **Laser** | | | | Hitzestrahl | Photonengeschoss |
| **Flammen** | | | | | Explosivgeschosse |

Von Hand festgelegte Dreifach-Fusionen (Photonenfächer und Photonenbombe sind [A], der Rest [V]):

| Basiswaffen | Ergebnis |
|---|---|
| Kanone + Gewehr + Streulauf | Kugelhagel |
| Kanone + Gewehr + Laser | Gauss-Repetierer |
| Kanone + Gewehr + Flammen | Drachenatem-Gewehr |
| Kanone + Gewehr + Energieblase | Ionensturm |
| Kanone + Streulauf + Laser | Pulsfächer |
| Kanone + Streulauf + Flammen | Brandhagel |
| Kanone + Streulauf + Energieblase | Plasmasturm |
| Kanone + Laser + Flammen | Thermopuls |
| Kanone + Laser + Energieblase | Photonenbombe |
| Kanone + Flammen + Energieblase | Napalmwerfer |
| Gewehr + Streulauf + Laser | Prismen-Railgun |
| Gewehr + Streulauf + Flammen | Drachenfächer |
| Gewehr + Streulauf + Energieblase | Ionenfächer |
| Gewehr + Laser + Flammen | Sonnenlanze |
| Gewehr + Laser + Energieblase | Photonenlanze |
| Gewehr + Flammen + Energieblase | Panzerbrecher |
| Streulauf + Laser + Flammen | Glutvorhang |
| Streulauf + Laser + Energieblase | Photonenfächer |
| Streulauf + Flammen + Energieblase | Streubomben |
| Laser + Flammen + Energieblase | Supernova |

- [O] Namen und Wirkungen der [V]-Kombinationen gemeinsam festlegen.

### Fusionen mit Wellenlauf, Raketenwerfer und Suchdrohnen

[V] Jede dieser drei Basiswaffen bringt eine Eigenschaft mit. Jede Fusion, die mindestens eine von ihnen enthält, wird nach festen Regeln erzeugt: Der **Kern** sind die übrigen Zutaten (eine Basiswaffe oder die Zweier-Fusion zweier Basiswaffen), darauf kommen die Eigenschaften.

| Eigenschaft | Geschosse und Energieblasen | Strahl- und Flammenwaffen | Änderung der Werte |
|---|---|---|---|
| Welle (Wellenlauf) | pendeln seitlich um die Flugbahn | Strahlen schwenken hin und her; Flammen pendeln | Schaden ×1,15 |
| Rakete (Raketenwerfer) | starten langsam, beschleunigen bis auf das 3,2-Fache und explodieren | der Kern wird zum Gefechtskopf einer Rakete, die Waffe verschießt dann Geschosse | Frequenz halbiert, Schaden ×2,3, Explosionsradius mindestens 60, Hitze je Geschoss ×2,2 |
| Zielsuche (Suchdrohnen) | lenken auf das nächste Ziel, fliegen 25 % langsamer | richten sich selbst auf das nächste Ziel aus | Schaden ×0,9 |

- [V] Namen: Vorsilben in der Reihenfolge „Such-", „Wellen-", „Raketen-" vor dem Namen des Kerns, z. B. „Such-Wellen-Railgun".
- [V] Fusionen ohne Kern bauen auf den Werten der Pistole auf und haben eigene Namen:

| Zutaten | Ergebnis |
|---|---|
| Wellenlauf + Raketenwerfer | Wellenrakete |
| Wellenlauf + Suchdrohnen | Wellendrohne |
| Raketenwerfer + Suchdrohnen | Suchrakete |
| Wellenlauf + Raketenwerfer + Suchdrohnen | Schlangenrakete |

### Waffen-Upgrades

- [A] Ein Waffen-Upgrade wird im Flug eingesammelt, liegt danach im Inventar und wird dort auf genau eine Waffe angewendet. Es wirkt nur auf diese eine Waffe.
- [A] Feuerrate ist ein Waffen-Upgrade.
- [V] Krit ist ebenfalls ein Waffen-Upgrade.

| Upgrade | Wirkung je Upgrade [V] | Höchstzahl je Waffe [V] |
|---|---|---|
| Feuerrate | +15 % Schussfrequenz, entsprechend mehr Hitze | 10 (zusammen +150 %) |
| Krit | +5 Prozentpunkte Chance auf kritische Treffer (doppelter Schaden), zusätzlich zur Krit-Chance des Schiffs | 10 (zusammen +50 Prozentpunkte) |

- [V] Ein Upgrade sitzt in einem einzelnen Exemplar einer Waffe und lässt sich jederzeit kostenlos wieder ausbauen.
- [V] Beim Verschmelzen, Teilen, Fusionieren und Zerlegen wandern die eingebauten Upgrades zurück ins Inventar.
- [V] Waffen-Upgrades gelten für alle Schiffe, weil sie an der Waffe hängen. Sie gibt es nur als Drop, nicht zu kaufen.
- [V] Spielstände aus der Zeit, als Feuerrate und Krit Attribute waren: Jeder alte Attributpunkt wird beim Laden zu einem Upgrade im Inventar.
- [O] Sollen Waffen-Upgrades auch kaufbar sein, und soll es weitere Arten geben?

### Inventar und Werkstatt

- [A] Das Inventar ist ein richtiges Inventar und keine Liste. Jede Waffe hat ein eigenes Icon, das im Inventar sichtbar ist.
- [A] Upgrades lassen sich auf Waffen ziehen. Das Inventar funktioniert wie Crafting.
- [V] Raster aus Kacheln. Eine Waffenkachel zeigt das Icon (die echten Geschosse der Waffe), Stufe, Anzahl, Marken für eingebaute Upgrades und ob ein Exemplar ausgerüstet ist. Die Waffen-Upgrades liegen als eigene Kacheln im selben Raster.
- [V] Ziehen und Ablegen:

| Gezogen | Abgelegt auf | Ergebnis |
|---|---|---|
| Waffe aus dem Inventar | Waffenplatz | ausrüsten |
| Waffe aus dem Inventar | gleiche Waffe gleicher Stufe | Waffe der nächsten Stufe |
| Waffe aus dem Inventar | andere Waffe gleicher Stufe | Fusion (kostet die Fusionsgebühr) |
| Upgrade | Waffe im Inventar oder im Platz | einbauen |
| Waffe aus einem Waffenplatz | anderer Waffenplatz | Waffen tauschen |
| Waffe aus einem Waffenplatz | Inventar, gleich an welcher Stelle – auch auf einer Waffenkachel | Waffe ablegen; es wird nie verschmolzen oder fusioniert |

- [V] Antippen einer Kachel zeigt ein Detailfeld mit denselben Aktionen als Knöpfe (ausrüsten, an Co-Pilot, verschmelzen, teilen, zerlegen, Upgrade ein- und ausbauen).
- [V] Am Touchscreen: kurz gedrückt halten, dann ziehen; sonst rollt die Seite.
- [V] Zielbild (`UIUX.md`, Aufgabe A2): Alles geht auch ohne Ziehen – erst die Quelle antippen, dann das Ziel. Gültige Ziele leuchten und zeigen vorab das Ergebnis an, ungültige sind abgedunkelt.
- [O] Soll alles, was Credits kostet oder Waffen verbraucht, vor dem Auslösen einmal bestätigt werden – vor allem die Fusion? `UIUX.md` schlägt das vor; Verschmelzen zur nächsten Stufe bliebe sofort.
- [V] Die Werkstatt zeigt außerdem die kaufbaren Basiswaffen und alle Fusionsrezepte als Kacheln; herstellbare Rezepte leuchten.
- [V] Zielbild (`UIUX.md`, Aufgabe A3): Die Rezepte zeigen zuerst nur, was jetzt herstellbar ist; die übrigen lassen sich nach Zutat filtern. Zutaten sind als Icons sichtbar. Ein Kauf wird erst im Detailblatt ausgelöst.
- [V] Die Werkstatt zeigt für die aktuelle Bewaffnung Schaden pro Sekunde, Hitze je Waffe und ob Dauerfeuer möglich ist oder nach wie vielen Sekunden sie überhitzt.

### Waffen finden

- [A] Waffen droppen im Flug, und zwar häufiger als heute.
- [A] Die Stufe der gefundenen Waffen steigt mit der Mission. In den Missionen 9 und 10 droppen auch Waffen der Stufe 9; diese beiden Missionen helfen deshalb am meisten beim Hochstufen, weil sich der Bedarf mit jeder Stufe verdoppelt.
- [A] Waffen der Stufe 10 droppen nie. Man erhält sie nur durch Crafting.
- [A] Die frühere Regel „in Mission 1 und 2 nur Stufe 1, Stufe 2 erst ab Mission 3" geht in der steigenden Drop-Stufe auf und gilt nicht mehr eigenständig.
- [O] Welche Stufen in welcher Mission mit welcher Häufigkeit droppen und wie hoch der Anteil der Waffen an allen Drops wird, legt das Balancing in `BALANCE.md` fest (liegt noch nicht vor).
- [V] Stand heute, bis das Balancing neue Werte liefert: 30 % aller Drops sind Waffen. Ab Mission 3 sind 30 % der Waffen-Drops Stufe 2, alle übrigen Stufe 1; höhere Stufen droppen nicht.
- [V] Es droppen nur freigeschaltete Basiswaffen.
- [A] Eine gefundene Waffe wird im Flug sofort ausgerüstet, falls ein Waffenplatz frei ist.
- [V] Sie kommt in den ersten freien Waffenplatz des Schiffs und feuert sofort mit. Ist keiner frei, wandert sie ins Inventar.
- [V] Gefundene Waffen und Waffen-Upgrades bleiben auch bei verlorener Mission erhalten.

### Hitze

- [A] Jeder Schuss erzeugt Hitze, die abtransportiert werden muss, damit ein Schiff mit vielen Waffen nicht übermächtig wird. Mit vielen Waffen überhitzt das Schiff schnell, mit wenigen langsam oder gar nicht (Dauerfeuer).
- [A] Eine höhere Feuerrate erzeugt mehr Hitze. Mehrfachschuss erzeugt so viel mal mehr Hitze, wie Geschosse gleichzeitig abgefeuert werden.
- [A] Auch für die Kühlung gibt es Upgrades.
- [A] Jede Waffe hat einen eigenen Kühlplatz für einen Waffenkühler, der Energie braucht.
- [V] Hitze je Sekunde einer Waffe = Hitze je Geschoss × Fusionsfaktor × Schüsse pro Sekunde × Geschosse pro Schuss. Die Schüsse pro Sekunde enthalten die Schussfrequenz des Schiffs und die Feuerrate-Upgrades der Waffe.

| Geschossart | Hitze je Geschoss [V] |
|---|---|
| Geschoss | 1,7 |
| Energieblase | 3,5 |
| Flamme | 0,6 |
| Strahl | 3,0 |

- [V] Fusionsfaktor: Basiswaffe ×1, Zweier-Fusion ×1,15, Dreifach-Fusion ×1,3. Raketen zusätzlich ×2,2.
- [V] Das Schiff führt je Sekunde so viel Hitze ab, wie seine Kühlung angibt. Bei 100 ist die gesamte Bewaffnung gesperrt, bis die Hitze auf 40 gefallen ist.
- [V] Waffenkühler: 600 Credits je Platz, senkt die Hitze dieser Waffe um 40 %, aufwertbar bis Stufe 4 (50 / 60 / 70 %; Aufwertung 300, 600, 900 Credits), zieht 3 Energie/s beim Feuern. Er gehört zum Platz des Schiffs, nicht zur Waffe. Ohne Strom kühlt er nicht.

## 9. Testgelände

- [A] Ein Testmodus, in dem sich alle Waffen prüfen lassen; am PC steht dafür der Platz neben dem Spielfeld zur Verfügung.
- [V] Endlose, harmlose Ziele. Bis zu 5 beliebige Waffen, Waffenstufe 1–10 wählbar, eine Waffe wahlweise als Co-Pilot, alle Drops per Knopf auslösbar. Waffen-Upgrades lassen sich einstellen und gelten dort für alle gewählten Waffen. Nichts wird gespeichert.
- [V] Zielbild (`UIUX.md`, Aufgabe A6): Waffenauswahl als Icon-Kacheln mit Suchfeld; auf schmalen Bildschirmen läuft das Spiel bei geöffneter Auswahl weiter.

## 10. Wirtschaft

- [A] Credits als Währung: für Abschüsse und Missionsprämien.
- [A] In einer Mission droppen Münzen. Sie bleiben auch erhalten, wenn die Etappe oder die Mission scheitert, damit man sich mit ihnen aufrüsten kann.
- [V] Münzen sind Credits, keine zweite Währung. Einzelheiten der Umsetzung:

| Thema | Regel [V] |
|---|---|
| Herkunft | Jeder zerstörte Gegner und jeder Boss lässt seine Credits (Wert × Credit-Faktor der Mission) als wenige Münzen fallen. |
| Einsammeln | Münzen zählen erst, wenn das Schiff sie einsammelt. In der Nähe werden sie zum Schiff gezogen; der Traktorstrahl vergrößert die Reichweite. Münzen, die unten aus dem Bild fallen, sind verloren. |
| Niederlage | Alle bis dahin eingesammelten Credits bleiben erhalten. |
| Sieg | Münzen, die beim Sieg noch im Bild sind, werden gutgeschrieben. |
| Missionsprämie | Die Prämie gibt es nur bei einem Sieg. |

- [O] Bei einer Niederlage kann man die Credits heute erst nach dem Ende der Mission ausgeben. Ob man sich schon nach einer gescheiterten Etappe aufrüsten kann, hängt an den offenen Fragen zu Etappen (Abschnitt 4): Neustart ab der Etappe oder der ganzen Mission, und was zwischen Etappen als Kauf zählt.
- [V] Ausgaben: Schiffe, Zusatzgeräte und ihre Aufwertung, Waffenkühler, Attributstufen, Basiswaffen, Fusionsgebühr.
- Wann gekauft werden darf, steht in Abschnitt 4, „Etappen".
- [O] Eigene Crafting-Materialien statt nur Credits.

### Fortschrittsziel

- [A] Am Ende der Kampagne soll man tatsächlich das höchste Schiff mit 5 Waffenplätzen haben, die meisten Waffen darauf auf Stufe 9 oder 10 und viele Attribute auf einem sehr hohen Wert.
- [A] Das soll rechnerisch aufgehen, wenn man jedes Level etwa zwei- bis dreimal gespielt hat.
- [A] Die Schwierigkeit dazu steht in Abschnitt 4 (direkt schaffbar für gute Spieler, sonst zwei bis drei Versuche), die Regeln der Waffen-Drops in Abschnitt 8, „Waffen finden".
- [O] Welches Schiff ist „das höchste"? Heute hat nur die Aegis 5 Waffenplätze, und sie ist mit 1200 Credits das billigste Kaufschiff; das teuerste, die Corsair (3500), hat 4. Zu entscheiden: Preise und Reihenfolge der Schiffe ändern, ein weiteres Schiff mit 5 Plätzen ergänzen oder die Aegis als Ziel gelten lassen.
- [O] Wer gut spielt, schafft jede Mission beim ersten Versuch und hat nach zehn Missionen nur ein Drittel bis die Hälfte der Durchläufe hinter sich, mit denen das Fortschrittsziel rechnet. Zu entscheiden: Erreicht dieser Spieler das Ziel erst durch freiwilliges Wiederholen, oder soll es schon nach einem Durchlauf erreichbar sein?
- [O] Rechnerische Lücke, vom Balancing zu schließen: Eine Waffe der Stufe 9 entspricht 256 Waffen der Stufe 1, eine der Stufe 10 512. Bei heutiger Drop-Häufigkeit (ein Drop alle 10–20 Sekunden, davon 30 % Waffen) fallen in einer Mission rechnerisch nur etwa zwei bis vier Waffen; das Ziel ist nur erreichbar, wenn hohe Stufen direkt droppen.
- [O] Balancing von Wirtschaft, Schwierigkeit und Fortschrittskurve – alle Zahlen sind bisher ungespielte Schätzungen. Zuständig ist die Rolle Balancing (Abschnitt 12); sie darf nur [V]-Werte zur Disposition stellen und legt ihr Ergebnis in `BALANCE.md` vor. Ausgangsmaterial sind die Anforderungen dieses Abschnitts, die Befunde V1 (Hitzebilanz: Waffen mit viel Hitze sind im Dauereinsatz Rückschritte; voll ausgebaute Schiffe kennen weder Hitze- noch Energienot) und V2 (Krit-Upgrades sind Feuerrate-Upgrades klar überlegen) aus `QM.md`, die ungespielten Punkte des Leveldesigns (Abschnitt 4, „Gelände") und die Startwerte aus `GEGNER.md`.

## 11. Später

- [A] Wingmen mit eigenen, aufrüstbaren Schiffen.
- [A] Mehr Schiffe, die sich auch durch ihre Basisausstattung unterscheiden.
- [O] Cloud-Spielstände über Geräte hinweg.

## 12. Arbeitsweise

Dieser Abschnitt beschreibt, wie am Spiel gearbeitet wird; er gehört nicht zu den Spielregeln. Die Rollenbeschreibungen liegen in `.claude/agents/`.

[A] Feste Agenten-Rollen:

| Rolle | Aufgabe |
|---|---|
| Anforderungen | konsolidiert diese Datei nach jeder neuen Anforderung, vermeidet Doppelungen und Widersprüche |
| Architekt (Modell Fable) | verantwortet das Architekturkonzept (`ARCHITEKTUR.md`), definiert Aufgaben für andere Agenten und lässt sie umsetzen |
| Refactoring | räumt den Code konsequent auf; übernimmt auch das Umbenennen |
| UI/UX | entwirft Bedienung und Oberfläche (`UIUX.md`) und lässt seine Vorgaben von anderen Agenten umsetzen |
| VFX | denkt sich passende Effekte aus (`VFX.md`) und gibt sie in Auftrag |
| QM | ist dauerhaft für die Qualitätssicherung zuständig |
| Balancing | tariert die Spielwerte aus (Schaden, Hitze, Energie, Preise, Gegnerstärke, Drops) |
| Leveldesign | entwirft und baut Missionen, Gegner, Bosse und Gelände |
| Gegnerdesign | denkt sich Gegnertypen, Gruppen, Formationen und Zwischengegner aus (`GEGNER.md`) und definiert Aufgaben für Umsetzer |
| Sound | verantwortet Ton und Musik |

- [A] Nicht alle Agenten setzen gleichzeitig um. Zwei bis drei Umsetzer arbeiten in getrennten Git-Arbeitskopien (worktrees), die regelmäßig zusammengeführt werden.
- [A] Die Versionskontrolle ist nutzbar: Der Auftraggeber hat das vorhandene Git-Verzeichnis freigegeben; die Umsetzer arbeiten in Arbeitskopien unter `.claude/worktrees/`. Die Abschnitte 1.5, 4.1, 4.4 und 5.2 von `ARCHITEKTUR.md` (Sicherungskopien statt Git) sind damit überholt.
- [V] Reihenfolge der Arbeiten, Prüfung nach jedem Schritt und Regeln für gleichzeitige Arbeit: `ARCHITEKTUR.md`, Abschnitte 3 und 4.
- [V] Die Standardprüfung nach jedem Schritt ist `tools\pruefen.ps1`; Aufruf und Schalter stehen im Kopfkommentar des Skripts.
