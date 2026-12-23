# Starfall Protocol – Spieldefinition

Diese Datei hält alle Anforderungen und Entscheidungen fest, damit das Spiel eindeutig definiert ist.
Sie beschreibt den Soll-Zustand. Was davon umgesetzt und geprüft ist, steht in `TODO.md`.

Kennzeichnung:
- **[A]** Anforderung des Auftraggebers
- **[V]** Vorschlag der Umsetzung – gilt, bis er geändert wird (vor allem Zahlenwerte und Namen)
- **[O]** offen, noch zu entscheiden

Alle Zahlenwerte stehen als Daten in `js/data.js` und sind ohne Eingriff in die Spiellogik änderbar.

---

## 1. Grundkonzept

- [A] Vertikaler Scroll-Shooter als responsive Website für Smartphone, Tablet und PC.
- [A] Fortlaufende Kampagne mit dauerhaftem Fortschritt, wiederholbaren Missionen und einem eigenen Endboss pro Level.
- [A] Ein verlorener Einsatz setzt den dauerhaften Fortschritt nicht zurück.
- [A] Läuft lokal (`localhost`) und als private gehostete Seite.

## 2. Technik

- [A] HTML, CSS und JavaScript ohne externe Laufzeitabhängigkeiten.
- [A] Level, Bosse, Schiffe, Fähigkeiten, Waffen und Upgrades sind als Daten strukturiert, damit Inhalte leicht ergänzt werden können.
- [V] Eigene Canvas-2D-Engine. WebAssembly bringt hier nichts, weil das Zeichnen der Engpass ist. Falls die Leistung auf Handys nicht reicht, wird das Rendering auf WebGL (z. B. PixiJS) umgestellt.
- [V] Lokaler Webserver `serve.ps1` (reines PowerShell), weil weder Node.js noch Python installiert sind.
- [A] Spielstand im Browser (`localStorage`), automatisch gespeichert; zusätzlich Export/Import als Text oder Datei für den Gerätewechsel.

## 3. Grafik und Bedienung

- [A] Neon-Vektor-Look mit Bloom-Effekt, angelehnt an die Anmutung von „Radiant", aber glatter (weniger pixelig). Eigene Formen, kein Nachbau.
- [V] Bloom ist abschaltbar (Leistung).
- [A] Steuerung: Ziehen per Touch, WASD/Pfeiltasten am PC, automatisches Feuer.
- [A] Flugverhalten leicht träge, „minimal wie ein echtes Flugzeug": Man spürt eine leichte Beschleunigung und ein leichtes Abbremsen, und das Schiff legt sich dezent in die Kurve.
- [A] Kein Gummiband: Beim Abbremsen wird das Schiff nie dorthin zurückgezogen, wo es vorher war. Es rollt aus und bleibt stehen, wo es zum Stillstand kommt.
- [V] Tasten: Loslassen bremst aus (ca. 0,13 s). Ziehen: Das Schiff fliegt zum Zielpunkt und bremst davor ab, ohne darüber hinauszuschießen.
- [A] Normale Munition sieht wie Munition aus, nicht wie ein Laser (kurze Kugel statt Leuchtstrich).
- [A] Anzeige von Hülle und Schild, Skill mit Abklingzeit, Pause und Neustart.
- [V] Weitere Anzeigen: Hitze, Energie, Bossleben, Schadenszahlen, gesammelte Upgrades.
- [V] Tasten: Leertaste = Skill, 1–6 = Waffe ein/aus, P/Esc = Pause.

## 4. Kampagne und Gegner

- [A] Drei fest konzipierte Level mit steigender Schwierigkeit, linear freigeschaltet, absolvierte Level erneut spielbar:
  1. Trümmerfeld – Boss Goliath (schwerer Kreuzer mit Streufeuer)
  2. Ionen-Nebel – Boss Hydra (schneller Kommandant mit Zielprojektilen)
  3. Zitadelle – Boss Leviathan (mehrphasig, Sperrfeuer)
- [A] Schwierigkeit: Der Skill soll nicht ständig nötig sein. Manche Gegner fallen mit einem einzigen Schuss.
- [V] Gegnertypen: Drohne (1 Treffer), Kamikaze (1 Treffer, verfolgt), Jäger, Schütze (zielt), Panzer.
- [A] Credits für besiegte Gegner und für erfolgreiche Missionen.
- [O] Weitere Level, Bosse und Gegnertypen.

## 5. Schiffe

- [A] Schiffe unterscheiden sich in Tempo, Attributen, Zahl der Waffenplätze und Zahl der Zusatzplätze. Später auch durch ihre Basisgeräte (z. B. besserer Schild-, Tempo- oder Energie-Booster).
- [A] Es gibt vier Schiffe; später sollen mehr dazukommen.
- [A] Höchstens 5 Waffenplätze pro Schiff. Plätze werden nicht einzeln hinzugekauft; die Zahl gehört zum Schiff.

| Schiff | Rolle | Preis | Waffenplätze | Hülle | Schild | Tempo | Kühlung | Schaden je Waffe | Skill |
|---|---|---|---|---|---|---|---|---|---|
| Vanguard | ausgewogener Jäger | Start | 3 | 100 | 50 | 300 | 14 | ×1,0 | Nova-Salve |
| Aegis | gepanzerter Kreuzer | 1200 | 5 | 170 | 90 | 230 | 22 | ×0,7 | Schutzimpuls |
| Phantom | schneller Abfangjäger | 2000 | 2 | 70 | 40 | 390 | 11 | ×1,35 | Phasenmodus |
| Corsair | schweres Kanonenboot | 3500 | 4 | 125 | 60 | 280 | 17 | ×0,85 | Überladung |

[V] Alle Werte und die Namen sind Vorschläge. Schiffe mit mehr Waffenplätzen haben weniger Schaden je Waffe.

Skills [V]:
- Nova-Salve: Ring durchschlagender Geschosse, löscht nahe Projektile.
- Schutzimpuls: kurz unverwundbar, Schild voll, Druckwelle.
- Phasenmodus: 4 s unangreifbar, schneller, höhere Feuerrate.
- Überladung: 5 s keine Hitze, Waffen kühlen sofort ab und feuern schneller.

## 6. Ausrüstung des Schiffs

- [A] Jedes Schiff hat fest eingebaut: einen Basis-Booster, einen Basis-Schildgenerator und einen Basis-Energiegenerator.
- [A] Zusatzplätze sind ausschließlich **zusätzlich**. Ein gekauftes Zusatzgerät soll einen deutlichen Fortschritt bringen, und man profitiert danach stärker von Upgrades.
- [A] Bis zu 2 Zusatzplätze für Booster, bis zu 2 für Schildgeneratoren, bis zu 2 für Energiegeneratoren. Wie viele ein Schiff hat, gehört zum Schiff.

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

- [A] Mit mehr Boostern wirken Tempo-Upgrades stärker; dasselbe gilt für Schild-Upgrades je Schildgenerator, Hüllen-Upgrades je Panzerplatte [V], Kühlungs-Upgrades je Kühler [V] und Energie-Upgrades je Energiegenerator [V].
- [A] Jedes eingebaute Zusatzgerät lässt sich einzeln aufwerten. Ein frisch gekauftes Gerät verstärkt sein Attribut erst wenig, nach einer Aufwertung doppelt so stark (Beispiel: erst +2 %, dann +4 % je Attributpunkt). Das gilt für alle Plätze.
- [V] Gerätestufen 1 bis 4. Je Gerätestufe wirkt jeder Punkt des passenden Attributs um 50 % seiner Grundwirkung stärker. Beispiel Schild (Grundwirkung +8 % je Attributstufe): ohne Zusatzgerät +8 %, Kapazitätsgenerator Stufe 1 +12 %, Stufe 2 +16 %, Stufe 4 +24 %; ein zweiter Generator zählt genauso dazu.
- [V] Der feste Zuwachs eines Geräts (z. B. +50 % Schild, +15 % Tempo, Wendigkeit, Schnellladen) hängt nicht von seiner Stufe ab.
- [V] Geräte ohne Attribut werden direkt stärker: Reparaturmodul 2 / 3 / 4 / 5 Hülle/s, Traktorstrahl 3- / 4- / 5- / 6-fache Einsammelweite, Co-Pilot-Sitz +0 / 10 / 20 / 30 % Schaden der Co-Pilot-Waffe, Waffenkühler −40 / 50 / 60 / 70 % Hitze.
- [V] Aufwertung von Stufe n auf n+1 kostet den halben Kaufpreis des Geräts × n (Schubdüse: 450, 900, 1350).
- [A] Der eine Schildplatz erhöht die Kapazität, der andere das Aufladen; der eine Booster das Tempo, der andere die Wendigkeit.
- [V] Die Reihenfolge ist fest (erst Grundwirkung, dann Spezialisierung). [O] Alternativ könnte man je Platz frei wählen.
- [V] Welche Zusatzplätze die vier Schiffe haben:

| Schiff | Booster | Schild | Energie | Panzer | Kühler | Reparatur | Traktor | Co-Pilot |
|---|---|---|---|---|---|---|---|---|
| Vanguard | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| Aegis | 0 | 2 | 2 | 2 | 2 | 1 | 0 | 1 |
| Phantom | 2 | 0 | 1 | 0 | 0 | 0 | 1 | 0 |
| Corsair | 2 | 1 | 2 | 1 | 2 | 1 | 1 | 1 |

- [O] Weitere vorgeschlagene, noch nicht entschiedene Plätze: Energiespeicher, Zielcomputer (Krit), Skill-Modul, Frachtraum.

### Energie

- [A] Booster und Schild brauchen Energie, und die ist endlich. Sie wird vom Energiegenerator erzeugt.
- [V] Speicher 100 (+50 je Zusatzgenerator), Erzeugung 10/s je Generator.
- [V] Verbrauch pro Sekunde: Basis-Booster 4, je Zusatz-Booster 6 (nur beim Schub); Basis-Schildgenerator 5, je Zusatz 5 (nur beim Aufladen); Reparaturmodul 4 (nur beim Reparieren); Waffenkühler 3 je feuernder Waffe.
- [V] Ist der Speicher leer, arbeiten alle Verbraucher nur noch im Verhältnis Erzeugung zu Bedarf. Ganz ohne Strom bleiben 55 % des Tempos.
- [V] Die Basisausstattung allein kommt nie in Energienot.

### Co-Pilot

- [A] Ein Schiff kann einen Co-Pilot-Sitz bekommen. Der Co-Pilot feuert eine einzelne Waffe an seinem eigenen Platz gezielt ab.
- [V] Er zielt selbstständig auf den nächsten Gegner im Bild. Seine Waffe zählt für die Hitze mit.

## 7. Attribute und Upgrades

- [A] Attribute eines Schiffs lassen sich durch Einsammeln oder durch Kauf verbessern, beides dauerhaft. Wer im Flug „Tempo" einsammelt, hat dauerhaft mehr Tempo.
- [A] Schaden ist kein Attribut. Mehr Schaden gibt es nur über die Stufe der Waffen.
- [V] Jedes Attribut hat 10 Stufen zu je 3 Punkten. Ein eingesammeltes Upgrade gibt 1 Punkt für das gerade geflogene Schiff, ein Kauf im Hangar eine ganze Stufe (100 bis 1360 Credits).

| Attribut | Wirkung je Stufe | als Drop |
|---|---|---|
| Feuerrate | +50 % (ein eingesammelter Punkt ≈ +17 %, Maximum +500 %) [A: zehnmal so schnell wie zuvor] | ja |
| Hülle | +8 % (verstärkt durch Panzerplatten) | nein |
| Schild | +8 % (verstärkt durch Schildgeneratoren) | ja |
| Geschwindigkeit | +4 % (verstärkt durch Booster) | ja |
| Kritische Treffer | +2,5 % Chance | ja |
| Schildregeneration | +10 % | nein |
| Skill-Abklingzeit | −4 % | ja |
| Kühlung | +10 % (verstärkt durch Kühler) | ja |
| Energie | +8 % Erzeugung (verstärkt durch Energiegeneratoren) | ja |

### Drops im Flug

- [A] Upgrades droppen regelmäßig, etwa alle 10–20 Sekunden.
- [A] Geforderte Drop-Arten: Tempo, kritische Treffer, Schussgeschwindigkeit, Schild, Reflexionsschild, Wingmen, Skill-Abklingzeit. [V] Dazu Kühlung und Energie.
- [V] „Schussgeschwindigkeit" ist als Feuerrate umgesetzt.
- [V] Der nächste Abschuss nach Ablauf der Zeit lässt den Drop fallen; fällt 4 s lang kein Gegner, kommt er von oben. Drops werden in der Nähe zum Schiff gezogen.
- [V] Reflexionsschild: wirft 8 s lang gegnerische Geschosse als eigene zurück. Gilt nur für die laufende Mission.
- [A] Wingmen sind dauerhaft, vorerst rudimentär. Später bekommen sie eigene Schiffe, die man aufrüsten kann.
- [V] Höchstens 4 Wingmen, sie gelten für alle Schiffe, kommen als seltener Drop und feuern einfache Geschosse.

## 8. Waffen

### Grundsatz

- [A] Wenige Standardwaffen, die sich durch Upgrades und Munition individualisieren lassen. Dazu ein System aus Waffen, Upgrades und Crafting.
- [A] Man startet mit der Pistole und normaler Munition.
- [A] Jeder Waffenplatz trägt eine eigene Waffe. Crafting erzeugt ein Ergebnis – eine Waffe –, die in einen Platz gesetzt wird.
- [V] Alle ausgerüsteten Waffen feuern gleichzeitig.
- [A] Alle Waffen feuern aus derselben Quelle (der Bugmündung des Schiffs), auch die des Co-Piloten.
- [A] Die Waffen sollen farbenfroh sein und sich im Aussehen deutlich unterscheiden.
- [V] Jede der 42 Waffen hat eine eigene Farbe. Die Form der Geschosse ergibt sich aus den enthaltenen Basiswaffen: Gewehr = lange Nadel, Streulauf = Raute bzw. Ring, Kanone = kurze Kapsel bzw. Außenring, Laser = Funkelkreuz bzw. Seitenlinien, Flammen = Glutschweif bzw. Zackenkranz, Energieblase = Halo. Strahlen zeigen dieselben Merkmale als Pulse, Querstriche, Randlinien oder wandernde Kugeln. Die Prismen-Railgun wechselt laufend die Farbe.
- [A] Einzelne Waffen lassen sich im Flug ein- und ausschalten.

### Basiswaffen

[A] Jede funktioniert für sich allein.

| Waffe | Art | Wirkung [V] | Preis | verfügbar |
|---|---|---|---|---|
| Pistole | Standard | normale Munition | 150 | Start |
| Schnellfeuer-Kanone | Lauf | fast doppelte Frequenz, schwächere Treffer | 350 | Start |
| Gewehrlauf | Lauf | schnelle, starke, durchschlagende Geschosse | 400 | Start |
| Streulauf | Lauf | Fächer aus 3 Geschossen | 350 | Start |
| Laser-Fokus | Lauf | gezielter Dauerstrahl | 600 | nach Mission 1 |
| Energieblase | Munition | große, langsame Energieprojektile | 400 | Start |
| Flammen-Munition | Munition | Flammenwerfer, Brandschaden | 500 | nach Mission 1 |

### Stufen

- [A] Zwei Waffen gleichen Typs und gleicher Stufe ergeben eine Waffe der nächsten Stufe mit höherem Schaden.
- [A] Es braucht immer zwei für die nächste Stufe: 2 für Stufe 2, 4 für Stufe 3, 8 für Stufe 4 und so weiter, bis Stufe 10 (512 Stück).
- [A] Jede Waffe lässt sich wieder zerlegen: Stufe n ergibt zwei Waffen der Stufe n−1. Das gilt auch für gefundene Waffen.
- [V] Jede Stufe erhöht den Schaden um 20 % (Stufe 10 ≈ ×5,2). Hitze und Frequenz bleiben gleich.
- [V] Verschmelzen und Teilen kosten nichts.

### Fusion (Crafting)

- [A] Verschiedene Waffen lassen sich kombinieren. Vorgegeben: Flammen + Energieblase = Explosivgeschosse, Laser + Energieblase = Photonengeschoss, Kanone + Flammen = Brandgeschosse.
- [A] Auch drei lassen sich kombinieren. Vorgegeben: Photonengeschoss + Streulauf = mehrfaches Photonengeschoss (Photonenfächer), Photonengeschoss + Kanone = Photonenbombe.
- [A] Fusionen verbrauchen die Ausgangswaffen, lassen sich aber wieder zerlegen.
- [V] Die Zutaten müssen dieselbe Stufe haben; die Fusion hat dann diese Stufe.
- [V] Eine Dreifach-Fusion entsteht aus einer Zweier-Fusion plus der fehlenden dritten Basiswaffe. Alle Wege führen zum selben Ergebnis. Beim Zerlegen entsteht der erste in der Liste genannte Weg.
- [V] Fusion kostet 300, Dreifach-Fusion 600 Credits. Zerlegen ist gratis. Die Pistole ist keine Fusionszutat.

Zweier-Fusionen (alle 15 Kombinationen; die drei oben vorgegebenen sind [A], der Rest [V]):

| | Gewehr | Streulauf | Laser | Flammen | Energieblase |
|---|---|---|---|---|---|
| **Kanone** | Sturmgewehr | Flak-Batterie | Pulslaser | Brandgeschosse | Plasma-Repetierer |
| **Gewehr** | | Splitterlauf | Railgun | Thermallanze | Ionenlanze |
| **Streulauf** | | | Breitbandstrahl | Feuersturm | Plasmaschrot |
| **Laser** | | | | Hitzestrahl | Photonengeschoss |
| **Flammen** | | | | | Explosivgeschosse |

Dreifach-Fusionen (alle 20 Kombinationen; Photonenfächer und Photonenbombe sind [A], der Rest [V]):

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

### Waffen finden

- [A] Waffen droppen im Flug. In Mission 1 und 2 findet man nur Waffen der Stufe 1, Waffen der Stufe 2 erst ab Mission 3.
- [V] 30 % aller Drops sind Waffen. Es droppen nur freigeschaltete Basiswaffen. Ab Mission 3 sind 30 % der Waffen-Drops Stufe 2.
- [V] Gefundene Waffen bleiben auch bei verlorener Mission erhalten.

### Hitze

- [A] Schüsse erzeugen Hitze, die abtransportiert werden muss, damit ein Schiff mit vielen Waffen nicht übermächtig wird. Mit vielen Waffen überhitzt das Schiff schnell, mit wenigen langsam oder gar nicht (Dauerfeuer).
- [A] Auch für die Kühlung gibt es Upgrades.
- [A] Jede Waffe hat einen eigenen Kühlplatz für einen Waffenkühler, der Energie braucht.
- [V] Hitze pro Sekunde je feuernder Waffe: Pistole 5, Basiswaffe 9, Fusion 12, Dreifach-Fusion 15.
- [V] Bei 100 % ist die gesamte Bewaffnung gesperrt, bis die Hitze auf 40 % gefallen ist.
- [V] Waffenkühler: 600 Credits je Platz, senkt die Hitze dieser Waffe um 40 % (aufwertbar bis Stufe 4: 70 %), zieht 3 Energie/s beim Feuern. Er gehört zum Platz des Schiffs, nicht zur Waffe. Ohne Strom kühlt er nicht.
- [V] Die Werkstatt zeigt für die aktuelle Bewaffnung, ob Dauerfeuer möglich ist oder nach wie vielen Sekunden sie überhitzt.

## 9. Testgelände

- [A] Ein Testmodus, in dem sich alle Waffen prüfen lassen; am PC steht dafür der Platz neben dem Spielfeld zur Verfügung.
- [V] Endlose, harmlose Ziele. Bis zu 5 beliebige Waffen, Waffenstufe 1–10 wählbar, eine Waffe wahlweise als Co-Pilot, alle Drops per Knopf auslösbar. Nichts wird gespeichert.

## 10. Wirtschaft

- [A] Credits als Währung: für Abschüsse und Missionsprämien.
- [V] Ausgaben: Schiffe, Zusatzgeräte, Waffenkühler, Attributstufen, Basiswaffen, Fusionsgebühr.
- [O] Eigene Crafting-Materialien statt nur Credits.
- [O] Balancing von Wirtschaft, Schwierigkeit und Fortschrittskurve – alle Zahlen sind bisher ungespielte Schätzungen.

## 11. Später

- [A] Wingmen mit eigenen, aufrüstbaren Schiffen.
- [A] Mehr Schiffe, die sich auch durch ihre Basisausstattung unterscheiden.
- [O] Sound, Cloud-Spielstände über Geräte hinweg.
