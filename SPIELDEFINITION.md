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
- [A] Der Name „Starfall Protocol" ist bereits an ein anderes Spiel vergeben und gilt nur noch vorläufig. Das Spiel bekommt einen neuen Namen, der noch nicht vergeben ist; danach wird alles umbenannt.
- [O] Der neue Name.

## 2. Technik

- [A] HTML, CSS und JavaScript ohne externe Laufzeitabhängigkeiten.
- [A] Level, Bosse, Schiffe, Fähigkeiten, Waffen und Upgrades sind als Daten strukturiert, damit Inhalte leicht ergänzt werden können.
- [V] Eigene Canvas-2D-Engine. WebAssembly bringt hier nichts, weil das Zeichnen der Engpass ist. Falls die Leistung auf Handys nicht reicht, wird das Rendering auf WebGL (z. B. PixiJS) umgestellt.
- [V] Lokaler Webserver `serve.ps1` (reines PowerShell), weil weder Node.js noch Python installiert sind.
- [A] Spielstand im Browser (`localStorage`), automatisch gespeichert; zusätzlich Export/Import als Text oder Datei für den Gerätewechsel.
- [V] Spielstände älterer Fassungen werden beim Laden und beim Import in die aktuelle Form umgerechnet.

## 3. Grafik und Bedienung

- [A] Neon-Vektor-Look mit Bloom-Effekt, angelehnt an die Anmutung von „Radiant", aber glatter (weniger pixelig). Eigene Formen, kein Nachbau.
- [A] Die Grafik soll beeindruckender sein als bisher.
- [O] Umfang und Auswahl der zusätzlichen Effekte; der VFX-Agent entwirft sie (siehe Abschnitt 12).
- [V] Bloom ist abschaltbar (Leistung).
- [A] Steuerung: Ziehen per Touch, WASD/Pfeiltasten am PC, automatisches Feuer.
- [A] Flugverhalten leicht träge, „minimal wie ein echtes Flugzeug": Man spürt eine leichte Beschleunigung und ein leichtes Abbremsen, und das Schiff legt sich dezent in die Kurve.
- [A] Kein Gummiband: Beim Abbremsen wird das Schiff nie dorthin zurückgezogen, wo es vorher war. Es rollt aus und bleibt stehen, wo es zum Stillstand kommt.
- [V] Tasten: Loslassen bremst aus (ca. 0,13 s). Ziehen: Das Schiff fliegt zum Zielpunkt und bremst davor ab, ohne darüber hinauszuschießen.
- [A] Anzeige von Hülle und Schild, Skill mit Abklingzeit, Pause und Neustart.
- [V] Weitere Anzeigen: Hitze, Energie, Bossleben, Schadenszahlen, gesammelte Upgrades.
- [V] Tasten: Leertaste = Skill, 1–6 = Waffe ein/aus, P/Esc = Pause.

Das Aussehen der Waffen steht in Abschnitt 8.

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
- [V] „Schussgeschwindigkeit" und „kritische Treffer" droppen als Waffen-Upgrades Feuerrate und Krit; sie wandern ins Inventar statt sofort zu wirken. Alle übrigen Attribut-Drops wirken sofort und dauerhaft.
- [V] Der nächste Abschuss nach Ablauf der Zeit lässt den Drop fallen; fällt 4 s lang kein Gegner, kommt er von oben. Drops werden in der Nähe zum Schiff gezogen.
- [V] Reflexionsschild: wirft 8 s lang gegnerische Geschosse als eigene zurück. Gilt nur für die laufende Mission.
- [A] Wingmen sind dauerhaft, vorerst rudimentär.
- [V] Höchstens 4 Wingmen, sie gelten für alle Schiffe, kommen als seltener Drop und feuern einfache Geschosse.
- Waffen als Drops: siehe „Waffen finden" in Abschnitt 8.

## 8. Waffen

### Grundsatz

- [A] Wenige Standardwaffen, die sich durch Upgrades und Munition individualisieren lassen. Dazu ein System aus Waffen, Upgrades und Crafting.
- [A] Man startet mit der Pistole und normaler Munition.
- [A] Jeder Waffenplatz trägt eine eigene Waffe. Crafting erzeugt ein Ergebnis – eine Waffe –, die in einen Platz gesetzt wird.
- [V] Alle ausgerüsteten Waffen feuern gleichzeitig.
- [A] Einzelne Waffen lassen sich im Flug ein- und ausschalten.

### Aussehen

- [A] Alle Waffen feuern aus derselben Quelle (der Bugmündung des Schiffs), auch die des Co-Piloten.
- [A] Die Waffen sollen farbenfroh sein und sich im Aussehen deutlich unterscheiden.
- [A] Normale Munition sieht wie Munition aus, nicht wie ein Laser (kurze Kugel statt Leuchtstrich).
- [V] Jede Basiswaffe und jede von Hand festgelegte Fusion hat eine eigene Farbe; die Prismen-Railgun wechselt laufend die Farbe. Nach Regeln erzeugte Fusionen übernehmen die Hauptfarbe ihres Kerns und als Kernfarbe die Farbe ihrer ersten Eigenschaft (Welle, Rakete oder Zielsuche).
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
| Waffe | Waffenplatz | ausrüsten |
| Waffe | gleiche Waffe gleicher Stufe | Waffe der nächsten Stufe |
| Waffe | andere Waffe gleicher Stufe | Fusion (kostet die Fusionsgebühr) |
| Upgrade | Waffe im Inventar oder im Platz | einbauen |
| Waffenplatz | anderer Waffenplatz | Waffen tauschen |
| Waffenplatz | Inventar | Waffe ablegen |

- [V] Antippen einer Kachel zeigt ein Detailfeld mit denselben Aktionen als Knöpfe (ausrüsten, an Co-Pilot, verschmelzen, teilen, zerlegen, Upgrade ein- und ausbauen).
- [V] Am Touchscreen: kurz gedrückt halten, dann ziehen; sonst rollt die Seite.
- [V] Darunter stehen die kaufbaren Basiswaffen und alle Fusionsrezepte als Kacheln; herstellbare Rezepte leuchten.
- [V] Die Werkstatt zeigt für die aktuelle Bewaffnung Schaden pro Sekunde, Hitze je Waffe und ob Dauerfeuer möglich ist oder nach wie vielen Sekunden sie überhitzt.

### Waffen finden

- [A] Waffen droppen im Flug. In Mission 1 und 2 findet man nur Waffen der Stufe 1, Waffen der Stufe 2 erst ab Mission 3.
- [V] 30 % aller Drops sind Waffen. Es droppen nur freigeschaltete Basiswaffen. Ab Mission 3 sind 30 % der Waffen-Drops Stufe 2.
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

## 10. Wirtschaft

- [A] Credits als Währung: für Abschüsse und Missionsprämien.
- [V] Ausgaben: Schiffe, Zusatzgeräte und ihre Aufwertung, Waffenkühler, Attributstufen, Basiswaffen, Fusionsgebühr.
- [O] Eigene Crafting-Materialien statt nur Credits.
- [O] Balancing von Wirtschaft, Schwierigkeit und Fortschrittskurve – alle Zahlen sind bisher ungespielte Schätzungen.

## 11. Später

- [A] Wingmen mit eigenen, aufrüstbaren Schiffen.
- [A] Mehr Schiffe, die sich auch durch ihre Basisausstattung unterscheiden.
- [O] Sound, Cloud-Spielstände über Geräte hinweg.

## 12. Arbeitsweise

Dieser Abschnitt beschreibt, wie am Spiel gearbeitet wird; er gehört nicht zu den Spielregeln.

[A] Feste Agenten-Rollen:

| Rolle | Aufgabe |
|---|---|
| Anforderungen | konsolidiert diese Datei nach jeder neuen Anforderung, vermeidet Doppelungen und Widersprüche |
| Architekt (Modell Fable) | verantwortet das Architekturkonzept, definiert Aufgaben für andere Agenten und lässt sie umsetzen |
| Refactoring | räumt den Code konsequent auf |
| UI/UX | entwirft Bedienung und Oberfläche und lässt seine Vorgaben von anderen Agenten umsetzen |
| VFX | denkt sich passende Effekte aus und gibt sie in Auftrag |
| QM | ist dauerhaft für die Qualitätssicherung zuständig |
