# Balancing – Blastageddon

Stand: 23.12.2026, Zweig `worktree-agent-a2719a052ea142dd1`. Dieses Dokument hält Ziele, Messverfahren, Vorher-/Nachher-Werte,
die geänderten Zahlen mit Begründung und die offenen Punkte fest. Alle Messwerte stammen aus der Zeitraffer-Simulation des
echten Spiels; was sie nicht beantworten kann, steht in Abschnitt 9.

## 1. Ziele

Vorgaben des Auftraggebers (wörtlich):

- „man sollte level nicht 5 mal wiederholen müssen, um sie zu schaffen, sondern vllt wenn man gut ist, den direkt schaffen und
  wenn man schlecht ist 2-3 mal. deswegen sollten die updates auch substantiell sein oder oft droppen, damit man den
  fortschritt auch spürt."
- „waffen sollten auf alle fälle häufiger droppen als aktuell. am ende sollte man wirklich auch das höchste schiff mit 5
  waffenplätzen und jeweils die meisten waffen auf stufe 9 oder 10 haben und viele attribute auf einem sehr hohen wert. dazu
  sollte man die level jeweils etwa 2-3 mal probiert haben sollen - rein rechnerisch, damit man das auch schafft. dabei ist es
  durch die exponentielle natur der waffen so, dass level 9 und 10 am meisten dabei helfen die waffen hoch zu leveln, weil dort
  auch level 9 waffen droppen. level 10 waffen soll man nur durch craften herstellen können."
- „und in einer mission müssen auch coins gedroppt werden, die auch nach einem scheitern der etappe oder mission erhalten
  bleiben, damit man sich aufrüsten kann mit den coins."
- Weiter gültig: Drops alle 10–20 s; Gegner eher leicht, manche fallen mit einem Schuss; Start mit Pistole; Schaden steigt nur
  über Waffenstufen; mehr Feuerrate und Mehrfachschuss erzeugen entsprechend mehr Hitze; Attribute wirken je Gerätestufe
  2 %/4 %/….

Annahme (vom Koordinator bestätigt): „level 9 und 10" meint die Missionen 9 und 10, die Kampagne wächst also auf zehn
Missionen. Gebaut sind sechs; die Tabellen in `js/data.js` reichen bereits bis Mission 10.

Daraus abgeleitet:

1. Ein guter Spieler gewinnt jede Mission beim ersten Versuch, ein schwacher nach 2–3 Versuchen. Jeder Fehlversuch bringt
   Fortschritt.
2. Fortschritt ist spürbar: mehr und stärkere Drops, Preise passend zu den Einnahmen.
3. Keine Fusion ist im Dauerfeuer schlechter als ihre stärkste Zutat (QM V1); Krit schlägt Feuerrate nicht mehr pauschal (V2).
4. Nach 2–3 Flügen je Mission (zehn Missionen) reicht das Gesammelte rechnerisch für das 5-Platz-Schiff mit Waffen
   überwiegend auf Stufe 9/10 und viele hohe Attribute.

## 2. Messverfahren

### Werkzeuge (nur Entwicklerhilfe)

- **Simulations-Pilot** in `js/game.js` (abgegrenzter Block vor `G.simulate`, eine Aufrufzeile in `update()`):
  `?test=…&pilot=1|2`. Er steuert das Schiff wie ein Spieler per Zielpunkt, weicht Geschossen, Gegnern, Lanzen und Gelände
  aus, zielt, sammelt Drops und Münzen und nutzt den Skill. Ohne `pilot` ist er wirkungslos.
  - Pilot 2 (gut): Reaktion 0,12 s, Vorausschau 0,85 s, übersieht 8 % der Geschosse, sammelt gezielt.
  - Pilot 1 (schwach): Reaktion 0,5 s, Vorausschau 0,3 s, übersieht 80 % der Geschosse, zielt ungenau, sammelt wenig.
- **Messseite** `tools/balance/bal.html` + `bal.js`, Aufruf über `tools/balance/balrun.ps1 -name X -query "?m=…"`. Sie lädt
  das Spiel in einem Rahmen mit festem Zufall (`seeds=`) und spielt echte Flüge.
  - `m=tables[&gen=1]`: Tabellen aus den Daten (Waffen, Schiffe, Attribute, Missionen, Preise).
  - `m=camp`: Kampagne ab Mission 1 mit dem, was gesammelt wurde, bis zu `max` Versuchen je Mission.
    `shop1/shop2` = Werkstattverhalten (0 nie, 1 nur Gefundenes einbauen und verschmelzen, 2 kauft, 3 kauft erst nach einer
    Niederlage), `spend1/spend2` = Anteil der Kasse, der sinnvoll ausgegeben wird.
  - `m=fix`: feste Bewaffnung in einer Mission (`mis`, `mods=a,b,c|…`, `attr`, `ship`).
  - `m=suggest`: Hitzevorschläge für Handfusionen.
- Kaufstrategie der Messung: jeweils der Kauf mit dem größten Nutzen je Credit; Nutzen = ln(Dauerschaden) +
  0,9·ln(Hülle + 1,5·Schild + 4·Regeneration). Kein Schiffskauf.

### Wichtigste Erkenntnis zur Eichung

Das Ergebnis hängt weit stärker vom Werkstattverhalten ab als vom Ausweichen. Mit den alten Werten gewann **jeder** Pilot,
der kauft, fast alles beim ersten Versuch – sogar einer, der gar nicht ausweicht (1,0/1,4/1,5/1,0/1,0/1,5). Die „5 mal" des
Auftraggebers ließen sich nur mit einem schwachen Spieler nachstellen, der seine Credits nicht ausgibt. Deshalb werden die
Spielerklassen über Flugkönnen **und** Werkstattverhalten beschrieben:

| Klasse | Pilot | Werkstatt |
|---|---|---|
| gut | 2 | kauft sinnvoll (ganze Kasse) |
| gut, ohne Werkstatt | 2 | nie (nur was im Flug automatisch ausgerüstet wird) |
| schwach B (üblich) | 1 | kauft erst nach einer Niederlage, mit halber Wirksamkeit |
| schwach A (ungünstigster Fall) | 1 | baut nur Gefundenes ein, kauft nie |
| schwach, kauft immer | 1 | kauft sinnvoll |

Angabe je Mission: mittlere Zahl der Versuche bis zum Sieg über 20 Zufallsreihen, höchstens 8 Versuche (nicht geschafft
zählt als 9).

### Was bei einer Niederlage bleibt (im Code geprüft)

Eingesammelte Credits, gefundene Waffen und Waffen-Upgrades, Attributpunkte und Wingmen bleiben. Verloren geht nur die
Missionsprämie und die Boss-Belohnung. Das erfüllt die Vorgabe; eine Regeländerung ist dafür nicht nötig.

## 3. Versuche bis zum Sieg – vorher und nachher

Vorher = Stand von `main` (`7e861d4`, mit Münzen und automatischem Ausrüsten), nachher = dieser Zweig. Je 20 Zufallsreihen.

| Klasse | | M1 | M2 | M3 | M4 | M5 | M6 |
|---|---|---|---|---|---|---|---|
| gut | vorher | 1,0 | 1,0 | 1,0 | 1,0 | 1,0 | 1,0 |
| | nachher | 1,0 | 1,0 | 1,0 | 1,0 | 1,0 | 1,0 |
| gut, ohne Werkstatt | vorher | 1,0 | 1,0 | 1,0 | 1,0 | 1,0 | 2,1 |
| | nachher | 1,0 | 1,0 | 1,0 | 1,0 | 1,0 | 1,0 |
| schwach B | vorher | 1,0 | 1,4 | 1,7 | 1,1 | 1,3 | 1,9 |
| | nachher | 1,0 | 1,1 | 1,5 | 1,3 | 1,3 | 1,5 |
| schwach A | vorher | 1,0 | 1,5 | 5,8 | 2,6 | 4,9 | nie (0 von 20) |
| | nachher | 1,0 | 1,1 | 2,1 | 1,7 | 2,2 | 4,3 |
| schwach, kauft immer | vorher | 1,0 | 1,2 | 1,1 | 1,0 | 1,0 | 1,1 |
| | nachher | 1,0 | 1,0 | 1,0 | 1,0 | 1,0 | 1,0 |

Einordnung:

- Gut: unverändert erster Versuch, jetzt auch ohne Werkstattbesuch.
- Schwach B: 1,0–1,5 Versuche; im ungünstigsten Einzelfall zwei.
- Schwach A (kauft nie): Die Wand bei M3 (5,8) und M5 (4,9) ist weg, M6 war vorher unschaffbar und liegt jetzt bei 4,3
  (Median 4; 2 von 20 Reihen schaffen es in 8 Versuchen nicht). Das ist über dem Ziel von 2–3. Wer mit über 10.000
  ungenutzten Credits in Mission 6 antritt, lässt sich über Zahlen kaum weiter retten, ohne die Mission für alle anderen
  belanglos zu machen – siehe Vorschlag 8.2.
- Kehrseite: Wer regelmäßig kauft, wird nie gefordert (auch der schwache Pilot nicht). Ob das zu leicht ist, kann nur ein
  Mensch am Gerät beurteilen (Abschnitt 9).

Je Flug eingesammelt (Klasse gut, Mittel über 20 Reihen):

| | M1 | M2 | M3 | M4 | M5 | M6 |
|---|---|---|---|---|---|---|
| Waffen vorher | 1,7 | 2,8 | 2,0 | 2,5 | 2,5 | 3,0 |
| Waffen nachher | 2,8 | 3,8 | 3,9 | 4,6 | 4,5 | 5,9 |
| Attribut-Drops nachher (je 2 Punkte) | 2,0 | 2,5 | 2,4 | 2,9 | 3,1 | 3,3 |
| Credits vorher | 720 | 2116 | 4654 | 4969 | 9616 | 15895 |
| Credits nachher | 721 | 1385 | 2204 | 3392 | 5629 | ca. 7350 |
| Flugdauer nachher (s) | 85 | 126 | 109 | 133 | 146 | 163 |

## 4. Tabellen in Kurzform

### Waffen (Stufe 1, Vanguard, Kühlung 14)

| | vorher | nachher |
|---|---|---|
| Schaden je Hitze, alle 130 Waffen | 1,6 – 12,4 (Median 4,1) | 2,6 – 9,5 (Median 5,0) |
| Fusionen mit Dauerschaden unter der stärksten Zutat | 76 von 120 (Plasmasturm 0,44, Plasmaschrot 0,56 …) | 40 von 120 |
| davon Handfusionen | 15 | 0 |

Die verbleibenden 40 sind gewollt: 36 Zielsuch-Varianten (Faktor 0,7 – sie tauschen Schaden gegen sicheres Treffen) und vier
Raketen-Flammen-Varianten (0,77–0,85 – sie tauschen Nennschaden gegen Reichweite).

Auszug nachher (DPS / Hitze je s / DPS je Hitze / Dauer-DPS): Pistole 31,5/5,1/6,2/31,5 · Kanone 37,1/9,7/3,8/37,1 ·
Gewehrlauf 39,1/5,3/7,4/39,1 · Streulauf 56,7/15,3/3,7/51,9 · Laser 39,4/9,0/4,4/39,4 · Energieblase 40,3/6,7/6,0/40,3 ·
Flamme 47,3/9,0/5,3/47,3 · Sturmgewehr 59,5/9,2/6,5/59,5 · Flak 80,3/20,0/4,0/56,1 · Plasmaschrot 68,3/16,1/4,3/59,5 ·
Kugelhagel 102,1/20,7/4,9/69,2 · Plasmasturm 99,2/21,5/4,6/64,5 · Gauss 81,9/13,3/6,2/81,9 · Photonenlanze
82,2/10,6/7,8/82,2 · Panzerbrecher 70,6/8,8/8,0/70,6 · Suchdrohnen Dauer 18,7.

Stärkste Dauerleistung: Photonenlanze 82,2, Gauss-Repetierer 81,9, Photonenbombe 81,9, Ionensturm 80,6. Stufe-1-Dreier
liegen damit bei 60–82, Zweier bei 50–66, Basiswaffen bei 31–52.

Im Flug nachgemessen (Mission 1, drei gleiche Waffen, Pilot 2, Flugdauer bis Sieg vorher → nachher): Plasmasturm 281 → 158 s,
Plasmaschrot 262 → 193 s, Flak 209 → 165 s, Kugelhagel 153 → 122 s, Energieblase 180 → 160 s; Pistole 154 → 150 s,
Gewehrlauf 104 s unverändert, Panzerbrecher 92 → 96 s, Raketen-Flamme 111 → 142 s.

### Waffen-Upgrades (Gewehrlauf)

10 Feuerrate-Upgrades: DPS 39 → 98, Hitze 5,3 → 13,3. 10 Krit-Upgrades: DPS 39 → 54, Hitze unverändert. Feuerrate bringt
mehr Schaden und kostet Hitze, Krit bringt weniger und kostet keine – beide haben jetzt einen Platz.

### Schiffe (volle Plätze mit Pistolen)

| Schiff | Preis vorher → nachher | Plätze | Hülle/Schild | Kühlung | DPS | Dauer-DPS |
|---|---|---|---|---|---|---|
| Vanguard | 0 | 3 | 100/50 | 14 | 95 | 86 |
| Phantom | 2000 → 5000 | 2 | 70/40 | 11 | 113 | 98 |
| Corsair | 3500 → 14000 | 4 | 125/60 | 17 → 19 | 122 | 114 |
| Aegis | 1200 → 45000 | 5 | 170/90 | 22 → 28 | 142 | 142 |

Vorher war das Schiff mit den meisten Plätzen das billigste. Jetzt ist die Reihenfolge Vanguard → Phantom (Seitenweg) →
Corsair → Aegis.

### Attribute (Vanguard)

Je Punkt 1,3–3,3 %, je Stufe 4–10 %, voll 40–100 %; alle Stufen eines Attributs kosten 6100 Credits. Ein Attribut-Drop gibt
jetzt 2 Punkte (vorher 1), also zwei Drittel einer Stufe.

### Missionen

| Nr | Gegnerleben ohne Boss vorher → nachher | Boss | schwächster Gegner vorher → nachher | Schüsse Pistole 1 | Credits möglich vorher → nachher |
|---|---|---|---|---|---|
| 1 | 1140 → 1020 | 900 | 10 → 7 | 1 → 1 | 931 → 931 |
| 2 | 2968 → 2800 | 1900 | 14 → 9,8 | 2 → 1 | 2483 → 1769 |
| 3 | 7112 → 5872 | 3400 | 20 → 11,9 | 2 → 2 (1 ab Schaden 12) | 5606 → 2928 |
| 4 | 4701 → 4917 | 4800 | 27 → 21 | 3 → 3 | 6152 → 4468 |
| 5 | 6195 → 6552 | 5400 | 35 → 28 | 4 → 3 | 10008 → 6464 |
| 6 | 12222 → 11105 | 9000 | 45 → 29,4 | 5 → 3 | 18780 → 9487 |

Ein-Schuss-Regel: In Mission 1 und 2 fallen Drohnen, Scherben und Minen mit einem Schuss der Stufe-1-Pistole. Ab Mission 3
gilt das nur mit den dort üblichen Waffenstufen (Stufe 2 droppt ab Mission 3), weil die Lebenspunkte aller Gegner mit
`hpMul` wachsen – siehe Vorschlag 8.3.

## 5. Geänderte Werte und Begründung

Alle in `js/data.js`, sofern nicht anders genannt.

### Hitze und Schaden der Waffen (QM V1)

- `SP.HEAT`: Kugel (orb) 3,5 → 2,8; Fusionsfaktor 1,15 → 1; Dreifachfaktor 1,3 → 1. Die pauschalen Aufschläge machten jede
  heiße Fusion zum Rückschritt. Die Hitze folgt weiter aus Feuerrate × Geschosszahl (Vorgabe); Unterschiede regelt jetzt ein
  Hitzefaktor je Waffe (`m.heat`).
- Hitzefaktoren: Gewehrlauf 1,3 · Flak 0,77 · Feuersturm 0,87 · Plasmaschrot 0,75 · Explosivgeschosse 1,45 · Kugelhagel 0,75 ·
  Pulsfächer 0,67 · Brandhagel 0,67 · Plasmasturm 0,57 · Prismen-Railgun 0,6 · Drachenfächer 0,76 · Ionenfächer 0,9 ·
  Photonenlanze 1,4 · Panzerbrecher 2,15 · Photonenfächer 0,92. Regel dahinter: Dauerschaden bei Kühlung 14 mindestens das
  1,06-Fache der stärksten Zutat, Schaden je Hitze höchstens 8.
- Schaden: Brandgeschosse 0,65 → 0,9 · Breitbandstrahl 1,2 → 1,75 · Hitzestrahl 1,1 → 1,6 · Explosivgeschosse 1,5 → 1,9 ·
  Drachenatem 1,0 → 1,25 · Thermopuls 0,75 → 0,8 · Napalm 1,3 → 1,35 · Sonnenlanze 1,9 → 2,25 · Glutvorhang 1,3 → 1,9 ·
  Plasmaschrot 0,8 → 0,85 (Tempo 0,7 → 0,85) – alle waren schwächer als eine Zutat.
- Zu billig / zu stark: Gewehrlauf Schaden 1,7 → 1,55 und Hitze ×1,3 (war mit 12,4 Schaden je Hitze der Ausreißer) ·
  Panzerbrecher Hitze ×2,15 bei Schaden 2,6 → 2,8 · Photonenlanze 3,2 → 2,9, Hitze ×1,4 · Gauss-Repetierer 1,15 → 1,0.
- Raketen aus Strahl- und Flammenkernen (`SP.ROCKET`): heizen je Sekunde wie ihr Kern ×1,1 (vorher fester, viel zu kleiner
  Wert); Schadensfaktor Strahl 1,0, Flamme 0,85 (vorher beide 1,15). Raketen aus Kugel-Kernen erben den Hitzefaktor des Kerns.
- Zielsuche (`SP.HOMING_DMG`): Schadensfaktor 0,9 → 0,7, Suchdrohnen 1,0 → 0,85. Gemessen (Mission 2, schwacher Pilot):
  3× Suchdrohnen 105 s und 31 Schaden gegen 3× Pistole 226 s und 391 Schaden. Nachher in Mission 4: Suchwaffen brauchen
  10–35 % länger als ihr Kern, der schwache Pilot nimmt mit ihnen aber nur halb so viel Schaden (z. B. Such-Gewehrlauf
  143 gegen Gewehrlauf 311). Sie bleiben die bequemere, nicht mehr die schnellere Wahl.
- `SP.HEAT_RESUME` 40 → 70: Nach einer Überhitzung feuert das Schiff ab 70 statt ab 40 wieder. Die lange Sperre traf vor
  allem schwache Spieler mit heißen Fundwaffen (schwach A in Mission 3: 4,3 → 2,4 Versuche allein dadurch). Der mittlere
  Schaden bei Überhitzung bleibt Kühlung/Hitze; nur die Pausen werden kürzer.

### Krit gegen Feuerrate (QM V2)

- `SP.WUP.crit.per` 0,05 → 0,04 (Text „+4 %"). Zusammen mit der entschärften Hitze lohnt Feuerrate wieder, solange die
  Kühlung reicht.

### Drops

- `SP.DROP_EVERY` [10, 20] → [10, 15] (bleibt in der Vorgabe 10–20 s).
- `SP.WEAPON_DROP.chance` 0,3 → 0,5; neue Stufentabelle `lvl` je Mission (ersetzt `lvl2From`/`lvl2Chance`):
  M1–2 nur Stufe 1 · M3 Stufe 1–2 (6:4) · M4 1–3 (2:5:3) · M5 2–4 · M6 3–5 · M7 4–6 · M8 5–7 (je 2:5:3) · M9 7–9 (8:9:3) ·
  M10 8–9 (5:5). Stufe 10 droppt nie.
- `SP.DROP_PTS` = 2 (neu, vorher fest 1 im Code): Attribut-Drops geben zwei Punkte.
- Neuer Drop „Hülle +" (`SP.PICKUPS.hull`, Gewicht 2) über den vorhandenen Attribut-Mechanismus. **Das ist eine neue
  Drop-Art und braucht die Zustimmung des Auftraggebers**; ohne sie fehlte dem Nichtkäufer jede Möglichkeit, Hülle zu
  gewinnen.

### Schiffe

- Preise: Aegis 1200 → 45000, Corsair 3500 → 14000, Phantom 2000 → 5000 (Rechnung in Abschnitt 7).
- Aegis: Kühlung 22 → 28, Schaden 0,7 → 0,9, Feuerrate 0,9 → 1, Krit 0,04 → 0,05. Corsair: Kühlung 17 → 19, Schaden
  0,85 → 0,95. Das teuerste Schiff soll mit fünf Plätzen auch tatsächlich das stärkste sein; vorher hob der Abzug den
  fünften Platz fast auf.

### Gegner und Missionen

- Leben: Drohne 10 → 7, Scherbe 8 → 5, Mine 8 → 6 (Ein-Schuss-Regel in Mission 1–2).
- `hpMul` / `dmgMul` / `creditMul`:

| Mission | vorher | nachher |
|---|---|---|
| 2 | 1,4 / 1,15 / 1,5 | 1,4 / 1,1 / 1 |
| 3 | 2 / 1,3 / 2,2 | 1,7 / 1,15 / 1 |
| 4 | 2,7 / 1,45 / 3 | 3 / 1,3 / 2 |
| 5 | 3,5 / 1,6 / 4 | 4 / 1,4 / 2,3 |
| 6 | 4,5 / 1,8 / 5,2 | 4,2 / 1,2 / 2,25 |

  Mission 3 war die Wand (viele Gegner, erste Stufe-2-Waffen noch selten) und wurde entschärft. Mission 4 und 5 sind etwas
  zäher, weil dort jetzt Stufe-2/3- bzw. Stufe-2–4-Waffen fallen. In Mission 6 sinkt vor allem der Gegnerschaden: schwache
  Spieler starben dort vor dem Boss an der Menge der Geschosse, nicht an fehlendem Schaden. Die Credits wachsen jetzt
  gleichmäßig (etwa ×1,4 je Mission) statt sprunghaft.
- Boss-Leben und Prämien unverändert. Der Boss von Mission 6 fällt dem guten Käufer in 35–45 s, dem schwachen Käufer in
  30–75 s. Der schwache Nichtkäufer scheitert meist schon vor dem Boss, vereinzelt auch an ihm.

## 6. Waffenkurve in Pistolen-Äquivalenten

Eine Waffe der Stufe n entspricht 2^(n−1) Stufe-1-Waffen. Mittlerer Wert eines Waffen-Drops nach der Stufentabelle:

| Mission | 1–2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|
| Äquivalente je Waffen-Drop | 1 | 1,4 | 2,4 | 4,8 | 9,6 | 19,2 | 38,4 | 121,6 | 192 |

Waffen je Flug: gemessen 2,8 (M1, 85 s) bis 5,9 (M6, 163 s); für M7–M10 mit Flügen von 170–200 s sind 6–7,5 zu erwarten.
Mit 2,5 Flügen je Mission:

| Mission | Waffen in 2,5 Flügen | Äquivalente |
|---|---|---|
| 1–4 | ca. 38 | ca. 50 |
| 5 | 11 | 54 |
| 6 | 15 | 142 |
| 7 | 15–18 | 290–350 |
| 8 | 15–19 | 580–730 |
| 9 | 15–19 | 1820–2310 |
| 10 | 15–19 | 2880–3650 |
| Summe | | ca. 5800–7300 |

Bedarf: fünf Plätze mit zwei Zweier-Fusionen auf Stufe 10 (2 × 2 × 512) und drei Dreier-Fusionen auf Stufe 9 (3 × 3 × 256)
= 4352 Äquivalente; fünf Dreier auf Stufe 9 wären 3840. Die Reserve liegt beim 1,3- bis 1,7-Fachen. Sie wird gebraucht:
Verschmelzen verlangt zwei gleiche Waffen, bei zehn Basiswaffen bleibt je Art und Stufe bis zu eine Waffe übrig.
Die Missionen 9 und 10 liefern rund 80 % aller Äquivalente – wie verlangt. Stufe 10 entsteht nur aus zwei Stufe-9-Waffen.

Fällt die Reserve im echten Spiel zu knapp aus (das zeigt sich erst mit gebauten Missionen 7–10), ist die erste Stellschraube
`SP.WEAPON_DROP.chance` 0,5 → 0,6, die zweite die Zeile für Mission 10 (z. B. 3:7).

## 7. Credits und Attributpunkte

Credits kommen nur noch durch Einsammeln; der gute Pilot holt 75–80 % des Möglichen, der schwache 60–70 %.

Mögliche Einnahmen je Sieg (Abschüsse + Boss + Prämie): M1 931 · M2 1769 · M3 2928 · M4 4468 · M5 6464 · M6 9487.
Zielwerte für die noch zu bauenden Missionen: M7 12000 · M8 16000 · M9 21000 · M10 27000. Summe aller zehn ca. 102.000;
mit Fehlversuchen (2,5 Flüge je Mission, Fehlversuche bringen etwa 40–50 %) ca. 160.000 möglich, eingesammelt ca. 125.000.

Ausgaben bis zum Endzustand:

| Posten | Credits |
|---|---|
| Aegis | 45.000 |
| Corsair (Zwischenschritt) | 14.000 |
| Attribute der Aegis, fünf von sieben auf Stufe 8 (je 3600), abzüglich Drops | ca. 10.000–18.000 |
| Geräte der Aegis und ihre Aufwertungen | ca. 34.000 |
| Waffenkühler für fünf Plätze mit Aufwertungen | ca. 10.000 |
| Ausbau von Vanguard und Corsair unterwegs | ca. 15.000–25.000 |
| Gekaufte Basiswaffen (Fusion kostet seit dem Waffenpaket nichts mehr; vorher mit Gebühren ca. 10.000) | ca. 5.000 (geschätzt) |
| Summe | ca. 133.000–151.000 |

Das geht knapp auf: Wer alles will (auch die Phantom für 5000), muss einzelne Missionen ein weiteres Mal fliegen. Das ist
gewollt – Geld soll bis zum Schluss etwas bedeuten. Vorher blieben dem guten Spieler nach sechs Missionen rund 20.000 Credits
übrig, obwohl er alles Sinnvolle gekauft hatte, und die Aegis kostete weniger als die Einnahmen aus Mission 2.

Attributpunkte: 2,0–3,3 Attribut-Drops je Flug, über 25 Flüge etwa 70 Drops = 140 Punkte bei 180 möglichen Punkten der
sechs droppbaren Attribute (Schildregeneration droppt nicht). Zusammen mit den Käufen sind „viele Attribute auf sehr hohem
Wert" erreichbar – **aber die Punkte gehören zum geflogenen Schiff**. Wer erst spät auf die Aegis wechselt, hat die meisten
Drops auf Vanguard und Corsair gesammelt (siehe 8.4).

## 8. Offene Punkte und Vorschläge (nicht umgesetzt)

1. **Aegis ist mit sechs Missionen praktisch unerreichbar.** Ein Durchgang bringt rund 21.000 Credits, die Aegis kostet
   45.000. Der Preis ist auf zehn Missionen gerechnet. Bis die Missionen 7–10 gebaut sind, entweder so lassen (die Aegis ist
   das Fernziel) oder vorübergehend auf etwa 20.000 senken. Entscheidung des Auftraggebers.
2. **Der Spieler, der nie kauft**, scheitert in Mission 6 weiterhin oft (4,3 Versuche). Zahlen helfen hier nur noch auf
   Kosten aller anderen. Wirksamer wäre ein Hinweis nach einer Niederlage („Du hast 4200 Credits – Werkstatt öffnen") oder
   ein Knopf „Empfohlen kaufen". Aufgabe für UI/UX.
3. **Ein-Schuss-Regel ab Mission 3:** Kleine Gegner (Drohne, Scherbe, Mine) sollten nicht mit `hpMul` wachsen oder einen
   eigenen, flacheren Faktor bekommen. Das ist eine Regeländerung in `js/game.js`.
4. **Attributpunkte beim Schiffswechsel:** Vorschlag, gefundene Punkte für alle Schiffe gelten zu lassen (oder beim Kauf
   eines Schiffs zur Hälfte zu übertragen). Sonst entwertet der Wechsel auf die Aegis den gesammelten Fortschritt.
5. **Neuer Spielstand:** Die Start-Pistole liegt nicht im Platz 0 (alle Plätze leer, das Spiel feuert eine Ersatzpistole).
   Die erste im Flug gefundene Waffe wird automatisch ausgerüstet und ersetzt damit die Pistole, statt neben ihr zu feuern.
   Befund für den Koordinator, kein Balancing-Wert.
6. **Neuer Drop „Hülle +"** braucht Zustimmung (siehe Abschnitt 5).
7. **Voll ausgebaute Kühlung und Energie** (QM V1): Mit Kühler-Geräten auf hoher Stufe wird Hitze weiterhin bedeutungslos;
   die Vorgabe „2 %/4 % je Gerätestufe" lässt keine Deckelung zu. Energie spielt außer beim Schub kaum eine Rolle
   (Bilanz +10 gegen 9 Bedarf auf allen Schiffen). Vorschlag: Waffenkühler und Reparaturmodul deutlich mehr Energie ziehen
   lassen.
8. `SPIELDEFINITION.md` nennt noch die alten Werte (Drop-Abstand, Waffen-Drop-Stufen, Schiffspreise, Krit +5 %,
   Attribut-Drop 1 Punkt). Aufgabe für den Anforderungs-Agenten.

### Richtwerte für die Missionen 7–10 (für das Leveldesign)

Der Spielerschaden wächst von Mission 6 (drei Plätze, Stufe 3–5, 250–350 DPS) bis zum Ende (fünf Plätze, Stufe 9/10,
Upgrades) etwa um das Zehnfache; die Haltbarkeit (Aegis, Panzerung, Attribute) etwa um das Vier- bis Fünffache gegenüber dem
Start.

| Mission | hpMul | dmgMul | mögliche Credits | übliche Waffenstufe | Waffen-Drops |
|---|---|---|---|---|---|
| 7 | 6 | 1,3 | 12.000 | 4–6 | Stufe 4–6 |
| 8 | 9 | 1,4 | 16.000 | 5–7 | Stufe 5–7 |
| 9 | 14 | 1,5 | 21.000 | 7–8 | Stufe 7–9 |
| 10 | 20 | 1,6 | 27.000 | 8–9 | Stufe 8–9 |

Das sind Startwerte; sie müssen mit der Kampagnenmessung (`m=camp`) nachgezogen werden, sobald die Missionen stehen.
Boss-Leben wächst nicht mit `hpMul` und sollte je Mission etwa dem Anderthalbfachen der vorherigen entsprechen (M6: 9000).
Der Gegnerschaden sollte flach bleiben: Schwache Spieler scheitern an der Geschossmenge, nicht an zähen Gegnern.

Etappen (noch nicht gebaut): Zwischen den Etappen darf verschmolzen, aber nicht gekauft werden. Das macht spätere Etappen
leichter als die erste, weil die Drops der ersten Etappe schon wirken. Die Etappen einer Mission sollten deshalb ansteigen
(etwa hpMul ×1,0 / ×1,15 / ×1,3 innerhalb der Mission), und die Drop-Menge je Mission sollte gleich bleiben, also nicht mit
der Zahl der Etappen wachsen.

## 9. Was nur ein Mensch beurteilen kann

- Ob sich die Missionen für einen kaufenden Spieler zu leicht anfühlen. Die Simulation sagt nur, dass er nie verliert.
- Ob der schwache Pilot (übersieht 80 % der Geschosse, 0,5 s Reaktion) einem echten schwachen Spieler am Handy entspricht.
  Fingerbedienung, verdeckte Sicht und Hektik bildet er nicht ab.
- Ob die kürzere Überhitzungssperre (ab 70 statt 40) sich gut anfühlt oder das Überhitzen zu billig macht.
- Ob doppelt so viele Waffen-Drops das Inventar und die Werkstatt unübersichtlich machen.
- Ob Zielsuchwaffen mit 70 % Schaden noch Spaß machen.
- Ob der Weg zur Aegis (45.000) als Ziel oder als Schinderei empfunden wird.

## 10. Prüfungen

- `?selftest=1`: OK (53 Prüfungen). Angepasste Erwartung in `js/main.js`: „Krit je Waffe" prüft jetzt gegen
  `SP.WUP.crit.per` statt gegen die feste Zahl 0,05.
- `tools\pruefen.ps1`: alle 14 Prüfungen ohne Fehler, alle sechs Missionen im Zeitraffer gewonnen. Die acht Abweichungen
  (Fingerabdruck und Zeitraffer-Titel) folgen aus den geänderten Werten; `tools\soll.txt` ist neu geschrieben.

## 11. Waffenpaket: Tempo, Wendigkeit, Scharfschützengewehr, Kanone und Superwaffen, ohne Raketen

Geänderte Werte (alle in `js/data/`):

- `SP.ENEMY_SPEED` 1,05: alle normalen Gegner 5 % schneller (nicht Bosse, Gegnergeschosse, Gelände).
- Attribut Wendigkeit: +15 % je Stufe, Manöverdüse verstärkt es je Gerätestufe; Höchstwert `SP.AGILE_MAX` 4.
- Fusion kostet nichts (`SP.FUSE_FEE` entfällt).
- Streulauf (`SP.STREU`): je Waffenstufe +2 Geschosse, höchstens 15; Schaden und Hitze je Salve unverändert.
- Grundsatz Schaden je Treffer: Geschickwaffe > selbst ausrichtend > zielsuchend.
  - Pistole: 37 Schaden bei 1,11 Schüssen/s (vorher 10 bei 3/s); DPS 31,5 → 43,1, Hitze 5,1/s unverändert. In Mission 1
    reicht ein Treffer für Drohne (7), Jäger (20), Kamikaze (10) und Schütze (36); der Panzer (110) braucht drei.
  - Scharfschützengewehr: 45 Schaden bei 0,6/s, zielt im Umkreis 200 (`SP.AIM.radius`); DPS 39,1 → 28,4, Hitze 5,3 → 4,1/s.
  - Zielsuchende Geschosse `SP.HOMING_DMG` 0,7 → 0,55; selbst ausrichtende Strahlen und Flammen `SP.AIMING_DMG` 0,7;
    Explosionsradius zielsuchender Geschosse × 0,75.
- Kanone (Kennung `lader`): 120 Schaden alle 2,6 s, von Hand ausgelöst; DPS bei perfektem Auslösen 49,1, Hitze 6,6/s.
- Superwaffen (`SP.TRAITS.base.lader`): Ladung = Schaden der Automatik-Waffe über die Ladezeit × 1,25; Ladezeit
  3 s × Wurzel der Stärke (2,4–6 s); Hitze der Ladung = 0,8 × Hitze der Automatik in der Ladezeit, fällt beim Auslösen an.
  Ausbaustufen ab Waffenstufe 4 und 7 (größer, mehr Geschosse, größere Explosion, längerer Strahl, Nachexplosionen, Brand;
  Ladezeit × 1,15 / 1,3, Hitze × 1,15 / 1,3).
- Raketen entfallen; Explosivgeschosse (Energieblase + Flammenwerfer) übernehmen die Rolle des Sprengkopfs.
- Vanguard hat keine Schiffsfähigkeit mehr (Nova-Salve ist die Superwaffe aus Kanone und Streulauf).

Stufe 1, Vanguard (DPS / Hitze je s): Pistole 43,1 / 5,1 · Schnellfeuer 37,1 / 9,7 · Scharfschützengewehr 28,4 / 4,1 ·
Streulauf 56,7 / 15,3 · Laser 39,4 / 9,0 · Energieblase 40,3 / 6,7 · Flammenwerfer 47,3 / 9,0 · Wellenlauf 34,8 / 6,6 ·
Suchdrohnen 18,7 / 3,6 · Kanone 49,1 / 6,6 · Nova-Salve 70,9 / 12,2 · Laserkanone 49,2 / 7,2 · Explosivgeschosse 50,9 / 6,3.
Fusionen unter der stärksten Zutat: 42 von 120 (vorher 40), alles erzeugte Fusionen mit Zielsuche.

Versuche bis zum Sieg (20 Zufallsreihen, höchstens 8 Versuche; Simulations-Pilot löst geladene Waffen selbst aus):

| Spieler | vorher M1–M6 | nachher M1–M6 |
|---|---|---|
| gut | 1,0 / 1,0 / 1,0 / 1,0 / 1,0 / 1,0 | 1,0 / 1,0 / 1,0 / 1,0 / 1,0 / 1,0 |
| gut, kauft nichts | 1,0 / 1,0 / 1,0 / 1,0 / 1,0 / 1,0 | 1,0 / 1,0 / 1,0 / 1,0 / 1,0 / 1,1 |
| schwach B | 1,0 / 1,1 / 1,5 / 1,3 / 1,3 / 1,5 | 1,0 / 1,1 / 1,8 / 1,2 / 1,4 / 1,7 |
| schwach A | 1,0 / 1,1 / 2,1 / 1,7 / 2,2 / 4,3 | 1,0 / 1,1 / 1,8 / 1,3 / 2,2 / 2,7 |
| schwach, kauft | 1,0 / 1,0 / 1,0 / 1,0 / 1,0 / 1,0 | 1,0 / 1,0 / 1,1 / 1,0 / 1,0 / 1,0 |

Nicht durchgehend gleich gut oder besser: „schwach B" braucht in Mission 3 und 6 etwas mehr Versuche (1,5 → 1,8 und
1,5 → 1,7), „schwach A" deutlich weniger (Mission 6: 4,3 → 2,7). Ursachen zusammen: Gegner 5 % schneller, die Vanguard
ohne Nova-Salve, die langsamere Pistole gegen Schwärme. Ein Gegenversuch mit schnellerer Pistole (1,2/s) brachte keine
Verbesserung; die Unterschiede liegen im Rauschen von 20 Zufallsreihen. Die Abschnitte 3 bis 6 oben beschreiben den Stand
vor diesem Paket (dort stehen noch Raketen und die Fusionsgebühr).

## 12. Wirtschaft W1: Einnahmen und Preise in neuer Größenordnung

Umsetzung von `WIRTSCHAFT.md`, Aufgabe W1 (sechs Missionen, vier Schiffe). Gegnerstärke (`hpMul`, `dmgMul`, Boss-Leben),
Drops und Waffenwerte sind unverändert. Die Preis- und Credit-Angaben der Abschnitte 4 und 7 gelten damit nicht mehr.

### Neue Werte

| | M1 | M2 | M3 | M4 | M5 | M6 |
|---|---|---|---|---|---|---|
| Ziel W (Sieg ohne Erstbonus) | 20 000 | 33 000 | 54 000 | 90 000 | 150 000 | 245 000 |
| `creditMul` (vorher 1 / 1 / 1 / 2 / 2,3 / 2,25) | 26 | 22 | 22 | 67 | 77 | 105 |
| Boss, fester Betrag ohne Faktor | 3 000 | 5 000 | 8 000 | 13 500 | 22 500 | 37 000 |
| Prämie `reward` | 4 000 | 6 600 | 10 800 | 18 000 | 30 000 | 49 000 |
| Erstbonus `first` (einmal je Mission) | 5 000 | 8 300 | 13 500 | 22 500 | 37 500 | 61 000 |

- Basiswaffen × 10: Pistole 1 500 · Schnellfeuer 3 500 · Streulauf 3 500 · Scharfschützengewehr 4 000 · Energieblase 4 000 ·
  Wellenlauf 4 500 · Flammenwerfer 5 000 · Laser, Suchdrohnen, Kanone 6 000.
- Schiffe: Phantom 45 000 · Corsair 170 000 · Aegis 450 000 (vorläufig, 1 200 000 erst mit zehn Missionen).
- Attributstufe 1–10: 500 / 900 / 1 500 / 2 500 / 4 200 / 7 000 / 12 000 / 20 000 / 35 000 / 60 000, Summe 143 600.
- Geräte (erster / zweiter Platz): Booster und Energiegenerator 2 500 / 5 000 · Schildgenerator, Panzerplatte, Kühler
  3 000 / 6 000 · Reparaturmodul 4 000 · Traktorstrahl 2 000 · Co-Pilot-Sitz 15 000 · Waffenkühler 2 000.
- Aufwertung Stufe n → n+1: Preis × 1,7^(n−1), gerundet (`SP.roundPrice`): bei 3 000 also 3 000 / 5 100 / 8 700,
  Waffenkühler 2 000 / 3 400 / 5 800. Vorher Preis × 0,5 × n.
- Startkapital 3 000. Alte Spielstände: Credits × 25, mindestens 3 000, einmalig (Feld `eco` im Spielstand).
- Münzen (`SP.COINS`): Wert des Abschusses = `credits` × `creditMul`, auf 5 gerundet. Zahl der Objekte nach dem Grundwert
  des Gegners (je 12 eines, höchstens 5): kleine Gegner 1, mittlere 2 (Minenleger, Bollwerk, Spalter, Geschütz), Panzer 3,
  Brutschiff 5; Boss 16. Aussehen nach dem Wert des Objekts: kleine Münze unter 100, Münze, Goldmünze ab 500, Kristall ab
  2 500, großer Kristall ab 10 000, Sternkern ab 100 000. Mehr als 40 Objekte im Bild: der Abschuss fällt als eines.

### Abweichungen von `WIRTSCHAFT.md`

- **`creditMul` geeicht statt 28 / 25 / 25 / 78 / 120 / 128.** Die dortigen Faktoren nehmen an, dass 80 % der Münzen
  eingesammelt werden und rechnen mit Gegnersummen ohne Nachwuchs (Brutschiff-Drohnen, Minen, Scherben, Geschütze,
  Meteoriten). Gemessen sammeln die Piloten 87–95 %, und Mission 5 wirft gut ein Fünftel mehr ab als angenommen. Mit den
  Faktoren von dort läge Mission 5 bei +34 % über W, die übrigen bei +6 bis +14 %.
- **Hauptstück beim Boss.** Bei gleichmäßiger Verteilung auf 16 Objekte käme kein Boss der sechs Missionen über eine
  Goldmünze hinaus (höchstens 2 312 je Objekt). Deshalb trägt ein Objekt die Hälfte des Werts: M1 Goldmünze 1 500, M2–M4
  Kristall, M5 und M6 großer Kristall. Die Summe ändert sich nicht; der Sieg schreibt ohnehin alles gut.
- **Feld `eco` statt neuer Spielstand-Version**: `v` bleibt 3, damit Export und Import alter Stände unverändert laufen.
- **Abrechnung** zeigt Eingesammelt, Prämie, Erstbonus, Summe und Kontostand; Gegner und Boss werden nicht getrennt
  ausgewiesen (die Engine zählt sie nicht getrennt).
- Das Feld `pot` (Faktor aus einem Topf je Mission) ist nicht umgesetzt; es bleibt bei `creditMul`.

### Messung

`tools/balance`, `m=camp`, höchstens 8 Versuche, vorher = `main` vor W1. Versuche je Mission M1 / M2 / M3 / M4 / M5 / M6:

| Klasse | 20 Reihen vorher | 20 Reihen nachher | 100 Reihen vorher | 100 Reihen nachher |
|---|---|---|---|---|
| gut | 1,0 / 1,0 / 1,0 / 1,0 / 1,0 / 1,0 | 1,0 / 1,0 / 1,0 / 1,0 / 1,0 / 1,0 | 1,0 / 1,0 / 1,0 / 1,0 / 1,0 / 1,0 | 1,0 / 1,0 / 1,0 / 1,0 / 1,0 / 1,0 |
| gut, ohne Werkstatt | 1,0 / 1,0 / 1,0 / 1,0 / 1,0 / 1,1 | 1,0 / 1,0 / 1,0 / 1,0 / 1,0 / 1,0 | 1,0 / 1,0 / 1,0 / 1,0 / 1,0 / 1,0 | 1,0 / 1,0 / 1,0 / 1,0 / 1,0 / 1,0 |
| schwach B | 1,0 / 1,1 / 1,8 / 1,2 / 1,4 / 1,7 | 1,0 / 1,1 / 1,3 / 1,3 / 1,3 / 1,2 | 1,0 / 1,1 / 1,6 / 1,2 / 1,3 / 1,6 | 1,0 / 1,2 / 1,5 / 1,1 / 1,2 / 1,2 |
| schwach A | 1,0 / 1,1 / 1,8 / 1,3 / 2,2 / 2,7 | 1,0 / 1,1 / 2,0 / 1,7 / 2,3 / 3,3 | 1,0 / 1,2 / 2,1 / 1,4 / 1,9 / 3,1 | 1,0 / 1,2 / 2,2 / 1,5 / 1,9 / 2,9 |
| schwach, kauft immer | 1,0 / 1,0 / 1,1 / 1,0 / 1,0 / 1,0 | 1,0 / 1,0 / 1,0 / 1,0 / 1,0 / 1,0 | 1,0 / 1,0 / 1,1 / 1,0 / 1,0 / 1,0 | 1,0 / 1,0 / 1,0 / 1,0 / 1,0 / 1,0 |

- 20 Reihen lösen ± 0,3 bei den schwachen Klassen nicht auf: „schwach A" kauft nie, die Preise können bei ihm nichts
  ändern, und trotzdem weichen M4 und M6 um +0,4 und +0,6 ab. Ursache ist die andere Zufallsfolge (der Boss wirft 16
  statt 14 Objekte, in M4–M6 fallen weniger Münzen je Abschuss). Mit 100 Reihen liegt „schwach A" bei höchstens ± 0,2.
- **Nicht eingehalten: „schwach B" in Mission 6, −0,4** (100 Reihen; mit 20 Reihen −0,5, dazu M3 −0,5, das mit 100 Reihen
  auf −0,1 schrumpft). Das ist echt: Wer erst nach einer Niederlage kauft, bekommt für sein Geld jetzt mehr, weil Geräte
  und ihre Aufwertungen nur auf das 2,5- bis 4-Fache gestiegen sind, die Einnahmen aber auf das 28-Fache. Die Flüge selbst
  sind unverändert (Zeitraffer M1–M3 enden auf denselben Zeitpunkt mit derselben Zahl an Abschüssen wie vorher).
- Alle anderen Klassen und Missionen liegen mit 100 Reihen innerhalb ± 0,2.

Eingesammelt je Sieg samt Prämie, ohne Erstbonus (20 Reihen; in Klammern Abweichung von W):

| Klasse | M1 | M2 | M3 | M4 | M5 | M6 |
|---|---|---|---|---|---|---|
| gut | 20 041 (+0 %) | 34 084 (+3 %) | 54 649 (+1 %) | 94 539 (+5 %) | 150 710 (+0 %) | 246 542 (+1 %) |
| schwach B | 19 966 (−0 %) | 33 519 (+2 %) | 52 348 (−3 %) | 90 302 (+0 %) | 148 097 (−1 %) | 249 060 (+2 %) |
| schwach A | 19 966 (−0 %) | 33 280 (+1 %) | 51 593 (−4 %) | 83 036 (−8 %) | 143 076 (−5 %) | 239 689 (−2 %) |
| schwach, kauft immer | 19 865 (−1 %) | 34 020 (+3 %) | 54 336 (+1 %) | 90 466 (+1 %) | 149 876 (−0 %) | 250 924 (+2 %) |
| gut, ohne Werkstatt | 20 474 (+2 %) | 30 741 (−7 %) | 42 583 (−21 %) | 66 409 (−26 %) | 108 135 (−28 %) | 148 769 (−39 %) |

„Gut, ohne Werkstatt" liegt ab Mission 3 außerhalb von ± 15 %: Mit der schwachen Bewaffnung schießt diese Klasse weniger
ab. Das war vorher im selben Verhältnis so (Mission 6: 4 923 gegen 7 011 der Klasse „gut") und ist kein Fehler der Eichung.

Niederlage (schwach A, 100 Reihen): M2 14 250 · M3 20 500 · M4 37 400 · M5 61 300 · M6 106 200, das sind 38–43 % von W –
etwas über den 35 %, die `WIRTSCHAFT.md` 1.2 ohne Etappenprämie erwartet. In Mission 1 scheitert keine Klasse; der erste
Flug bringt also in der Messung immer den Sieg mit rund 25 000 samt Erstbonus.

### Folgen und Vorschläge (nicht umgesetzt)

- Kaufkraft: Nach dem Sieg in Mission 1 (25 000 + 3 000 Start) reichen die Credits für sechs bis acht Posten. Waffen sind
  gegenüber den Einnahmen rund dreimal, Geräte rund achtmal billiger als vorher; späte Attributstufen sind teurer.
- Die Aegis (450 000) ist mit einem Versuch je Mission erst nach Mission 6 bezahlbar (Summe der Siege mit Erstbonus rund
  750 000, wenn sonst wenig gekauft wird).
- Soll „schwach B" in Mission 6 bei 1,6 bleiben, braucht es die `dmgMul`-Spalte aus `WIRTSCHAFT.md` 5.2 (Aufgabe W4) oder
  Gerätepreise beim Zwei- bis Dreifachen; beides ist nicht Teil von W1.
- Was nur ein Mensch beurteilen kann: ob sich sechs Münzgrößen im Getümmel unterscheiden lassen (die drei Münzen
  unterscheiden sich vor allem in der Größe), ob 25 000 nach Mission 1 viel wirken, ob der schwache Spieler den leichteren
  Wiedereinstieg nach einer Niederlage als angenehm oder als zu leicht empfindet.

## 13. Schnellere Gegner, viele kleine Upgrades, dichtere Missionen 2–6

Stand: `main` nach der Zusammenführung von `archiv/balancing`, samt Händler mit Werkbank und Geräte-Erstattung. Wo die
Abschnitte 4, 7 und 12 andere Werte nennen, gelten diese hier.

### Neue Werte

| | M1 | M2 | M3 | M4 | M5 | M6 |
|---|---|---|---|---|---|---|
| `dmgMul` | unverändert | 1,1 → 2,4 | 1,15 → 2,3 | 1,3 → 3 | 1,4 → 3 | 1,2 → 2,3 |
| `creditMul` | 26 | 22 → 16 | 22 → 13,5 | 67 → 38 | 77 → 54 | 105 → 74 |

- Wellen in M2–M5 mit rund der Hälfte mehr Gegnern, in M6 mit gut einem Drittel mehr, dazu in kürzerem Abstand.
  `hpMul`, Prämien und Boss-Beträge sind unverändert.
- Tempo: Gegner ×1,05 → ×1,2 (`ENEMY_SPEED`), jedes Gegnergeschoss ×1,25 (`ENEMY_SHOT_SPEED`, wirkt in `sys.eShot`).
  Schussfolgen und Vorwarnzeiten bleiben; die Lanzen des Erebos haben keine Flugzeit.
- Jeder Abschuss lässt mindestens eine Münze im Wert von 5 fallen, immer im Bild und zwischen den Gangwänden. Nachwuchs
  (Scherben, Minen, Drohnen, vom Boss Gerufene) zählt nur mit dem Grundwert 1.
- Kleine Upgrades (`SMALL_DROP`): alle 4–6 s ein Attribut-Drop, der eine ganze Stufe gibt (`DROP_PTS` 2 → 3), beim Boss drei.
  Neu ist ein Drop für die Schildregeneration. Volle Attribute fallen nicht mehr; ist alles voll, fällt ein
  Waffen-Upgrade (35 %) oder eine größere Münze.
- Obergrenze der Attribute je Schiff (`attrMax`, in Stufen): Vanguard 5 · Phantom 6 · Corsair 8 · Aegis 10. Punkte aus
  alten Spielständen über der Grenze bleiben und wirken weiter.
- Phantom: Kühlung 11 → 14.

### Messung

`m=camp`, 20 Reihen, höchstens 8 Versuche (nicht geschafft zählt als 9). Mittlere Versuche bis zum Sieg:

| Schiff, Klasse | M1 | M2 | M3 | M4 | M5 | M6 |
|---|---|---|---|---|---|---|
| Vanguard, gut | 1,0 | 1,0 | 1,0 | 1,0 | 1,0 | 1,0 |
| Vanguard, schwach B (üblich) | 1,1 | 1,9 | 1,7 | 2,1 | 1,8 | 1,9 |
| Vanguard, schwach, kauft immer | 1,0 | 1,4 | 1,4 | 1,3 | 1,7 | 2,1 |
| Vanguard, schwach A (kauft nie) | 1,1 | 3,4 | 4,8 | 4,0 | 4,9 | 7,9 |
| Phantom, gut | 1,0 | 1,0 | 1,0 | 1,0 | 1,1 | 1,0 |
| Phantom, schwach B | 1,1 | 2,7 | 2,2 | 1,9 | 2,8 | 4,5 |

Siegquote schwach B mit der Vanguard in % (in Klammern Zahl der zweiten Versuche):

| | M1 | M2 | M3 | M4 | M5 | M6 |
|---|---|---|---|---|---|---|
| 1. Versuch | 90 | 20 | 70 | 50 | 55 | 50 |
| 2. Versuch | 100 (2) | 94 (16) | 83 (6) | 80 (10) | 56 (9) | 70 (10) |

Eingesammelt je Sieg samt Prämie, ohne Erstbonus, Vanguard (in Klammern Abweichung vom Ziel W):

| Klasse | M1 | M2 | M3 | M4 | M5 | M6 |
|---|---|---|---|---|---|---|
| gut | 21 160 (+6 %) | 34 586 (+5 %) | 55 831 (+3 %) | 93 339 (+4 %) | 153 623 (+2 %) | 253 768 (+4 %) |
| schwach B | 20 243 (+1 %) | 36 420 (+10 %) | 55 406 (+3 %) | 92 650 (+3 %) | 155 082 (+3 %) | 261 237 (+7 %) |

- Attribute der Vanguard nach dem Sieg: M1 rund 50 %, ab M2 100 % in allen Klassen; allein durch Drops nach M2 86–100 %.
- Alle 2,4–4,7 s kommt ein Upgrade oder eine größere Münze ins Feld, die längste Pause je Flug liegt im Mittel unter 8 s.

### Bewertung

- **Erreicht:** M1; Obergrenze 3,5 für schwach B mit der Vanguard; Einnahmen ± 15 %; Attribute nach M2 ausgereizt; zweiter
  Versuch in M2, M4 und M6 klar besser als der erste.
- **Verfehlt: gut ab M2** (1,0 statt 1,3–1,7). Der gute Pilot verliert mit der Vanguard im Mittel keine Hülle. Mehr Schaden
  allein trifft vor allem den schwachen Spieler. Der Pilot reagiert in 0,12 s; ein Mensch wird häufiger getroffen.
- **Knapp verfehlt: schwach B** in M2, M3, M5 und M6 (1,7–1,9 statt 2–3).
- **Verfehlt: Phantom.** Schwach B braucht in M3, M5 und M6 mehr Versuche als mit der Vanguard (M6 4,5, drei von 20 Reihen
  nicht geschafft). Die Phantom fliegt in der Messung ab Mission 1, nicht erst nach dem Kauf.
- **Schwach A** scheitert in M6 in 15 von 20 Reihen, mit rund 1,4 Mio ungenutzten Credits. Wer nach einer Niederlage kauft,
  braucht dort 1,9 Versuche; deshalb wurde keine Mission zurückgenommen.
- M3 und M5: Der Unterschied zwischen erstem und zweitem Versuch ist bei 6 und 9 Fällen nicht belastbar.

## 14. Schwerer: teures Hochstufen, spürbare Treffer, Phantom

Anlass: „zu einfach, zu billig hochzustufen, ein Treffer ist nicht schlimm genug“ [A]. Dazu „zu viel Kohle, erst mal 10 % runter“ [A]. Stand mit den neuen Gegnern und Bossen.

### Messverfahren

- **Pilot 3 „mittel“** (neu, `?m=camp&pilot=3`): reagiert in 0,4 s, sieht 0,5 s voraus, zielt ungenau, übersieht manche Geschosse und
  gibt 70 % seines Geldes aus. Pilot 2 „gut“ ist übermenschlich: Er gewinnt immer, auch mit 0,4 s Reaktionszeit, und taugt nur als Obergrenze.
- `kauf=phantom&ab=3` kauft das Schiff erst vor Mission 3. Neue Aktion „Stufe kaufen“, neuer Modus `m=stufen`.
- `shop1=2`: schwach kauft vor jedem Versuch; `shop1=3`: schwach B, kauft nur nach einer Niederlage.

### Ursache Phantom

Nicht Geld und nicht Hitze: Voll ausgebaut hatte sie 163 Punkte aus Hülle und Schild, die Vanguard 263, weil die Phantom keine
Schildfassung hat.

### Neue Werte

| Wert | alt | neu |
|---|---|---|
| Phantom Hülle / Schild / Aufladung / Kühlung / Wendigkeit | 70 / 40 / 9 / 14 / 1,0 | 100 / 75 / 13 / 17 / 1,15 |
| Preis des n-ten Stücks einer Basiswaffe | immer Grundpreis | ×1, 3, 8, 20, 50 je Stufenschritt |
| Vorrat des Händlers bis Stufe (nach 0–6 Missionen) | unbegrenzt | 2/3/3/4/4/5/6 |
| Feuerrate / Krit, n-tes Upgrade | +200 / +100 | ×1,3 |
| Zusammenstoß / mit Boss | 18 / 25 | 24 / 34 |
| Schuss Panzer / Geschütz / Schütze / Mine | 10 | 18 / 16 / 12 / 14 |
| Gegnerwaffen: Strahl / aufladend | 14 / 18 | 18 / 24 |
| Goliath Breitseite, Erebos Lanze / Zielschuss | 10, 20 / 10 | 14, 28 / 26 |
| Stoß Stärke 1 | wirkungslos | 50 Einheiten |
| Manöverdüse, Wendigkeit | +0,45 | +0,5 |
| Münzen: Kleinstbetrag bei jedem n-ten Abschuss unter 40 Credits | nie | 6 |
| Boss-Credits M1–M6 | 3 000 / 5 000 / 8 000 / 13 500 / 22 500 / 37 000 | je −10 % |
| Deckel je Treffer | keiner | 34 % von Hülle + Schild |
| Tempo Gegner / Geschosse | 1,2 / 1,25 | 1,35 / 1,45 |
| Schadensfaktor M1–M6 | 1,05 / 2,4 / 2,3 / 3 / 3 / 2,3 | 1,05 / 4 / 3,6 / 3,1 / 3,6 / 2,2 |

### Messung: Versuche je Mission

Vorher: vor den neuen Gegnern, 80 Reihen. Nachher: 40 Reihen, „gut“ 20 (dessen Lauf noch mit Faktor 3,5 in M4). Phantom ab Mission 3.

| Klasse | M1 | M2 | M3 | M4 | M5 | M6 |
|---|---|---|---|---|---|---|
| vorher: mittel, Vanguard | 1,00 | 1,02 | 1,39 | 1,14 | 1,05 | 1,04 |
| vorher: schwach kauft, Vanguard | 1,01 | 1,41 | 1,65 | 1,74 | 1,86 | 1,98 |
| vorher: schwach B, Vanguard | 1,06 | 2,02 | 2,00 | 1,74 | 1,89 | 2,01 |
| vorher: schwach B, Phantom | 1,06 | 2,02 | 2,27 | 1,81 | 2,84 | 5,20 |
| mittel, Vanguard | 1,00 | 1,52 | 1,40 | 1,57 | 1,20 | 1,10 |
| mittel, Phantom | 1,00 | 1,52 | 1,18 | 1,30 | 1,00 | 1,05 |
| mittel, kauft nur nach Niederlage, Vanguard | 1,02 | 2,25 | 2,23 | 1,27 | 1,07 | 1,20 |
| schwach kauft, Vanguard | 1,05 | 2,15 | 1,77 | 1,80 | 2,90 | 2,25 |
| schwach kauft, Phantom | 1,05 | 2,15 | 1,45 | 1,12 | 2,12 | 1,88 |
| schwach B, Vanguard | 1,48 | 2,45 | 2,73 | 1,93 | 2,42 | 2,65 |
| schwach B, Phantom | 1,48 | 2,45 | 1,18 | 1,15 | 2,25 | 2,25 |
| gut, Vanguard | 1,00 | 1,00 | 1,00 | 1,00 | 1,00 | 1,00 |

Der Mittelwert zählt nur geschaffte Missionen. In höchstens einer von 40 Reihen gelang eine Mission gar nicht.

Teile einzeln, vor den neuen Gegnern gemessen (40 Reihen, damalige Schadensfaktoren):

| Vanguard | M1 | M2 | M3 | M4 | M5 | M6 |
|---|---|---|---|---|---|---|
| nur teures Hochstufen, mittel | 1,00 | 1,05 | 1,07 | 1,05 | 1,00 | 1,00 |
| nur Treffer, mittel | 1,00 | 1,32 | 1,50 | 1,15 | 1,02 | 1,15 |
| beides, mittel | 1,00 | 1,12 | 1,12 | 1,07 | 1,07 | 1,30 |
| nur teures Hochstufen, schwach kauft | 1,00 | 1,20 | 1,25 | 1,20 | 1,40 | 1,45 |
| nur Treffer, schwach kauft | 1,07 | 2,08 | 3,08 | 1,90 | 2,52 | 3,05 |
| beides, schwach kauft | 1,07 | 1,75 | 1,80 | 1,73 | 1,90 | 3,52 |

Siegquote beim 1. / 2. Versuch in % (Vanguard):

| Klasse | M2 | M3 | M4 | M5 | M6 |
|---|---|---|---|---|---|
| mittel | 67 / 61 | 77 / 56 | 65 / 64 | 85 / 84 | 90 / 100 |
| mittel, kauft nur nach Niederlage | 15 / 68 | 15 / 74 | 77 / 78 | 92 / 100 | 80 / 100 |
| schwach B | 10 / 64 | 12 / 57 | 60 / 44 | 32 / 52 | 30 / 36 |
| schwach kauft | 42 / 48 | 55 / 50 | 55 / 50 | 30 / 36 | 37 / 44 |

Eingesammelt je Sieg ohne Prämie (gut, 20 Reihen):

| Stand | M1 | M2 | M3 | M4 | M5 | M6 |
|---|---|---|---|---|---|---|
| main vorher | 18 153 | 31 099 | 48 643 | 87 700 | 135 495 | 246 655 |
| jetzt | 15 785 | 27 203 | 44 084 | 78 213 | 121 451 | 217 861 |
| Änderung | −13 % | −13 % | −9 % | −11 % | −10 % | −12 % |

### Bewertung

- **Erreicht:** mittel mit der Vanguard in M2–M4 1,40–1,57; schwach nie über 3,5; Phantom ab M3 in jeder Klasse besser als die Vanguard; Münzgeld rund −11 %.
- **Verfehlt:** mittel in M5 und M6 (1,20 und 1,10 statt 1,3–1,7), mit der Phantom ab M5 kaum über 1,0. Schwach und einkaufend in M3 und M4 1,8 statt 2–3.
- **Zweiter Versuch:** klar besser nur für Spieler, die erst nach der Niederlage kaufen, und dort vor allem in M2 und M3. Wer schon vorher
  alles ausgibt, hat danach wenig Neues; zudem spielen den zweiten Versuch nur die Reihen, die schon einmal verloren haben.
- Spürbare Treffer machen das Spiel schwerer als das teure Hochstufen allein.
- Die Phantom ist jetzt im Test stärker als die Vanguard, nicht nur gleichauf. Zu prüfen bei der Feinabstimmung aller Schiffe.

## 15. Rohstoffe, Träger, Formgeber und Vierer

Versuche je Mission (Mittel), Vanguard, `?m=camp&bis=3&shop1=2`, je 24 Zufallsreihen; „vorher" ist der Stand mit Vierern ohne Rohstoffe (`f50655d`).

| Klasse | M1 | M2 | M3 |
|---|---|---|---|
| mittel, vorher | 1,0 | 1,3 | 1,1 |
| mittel, jetzt | 1,0 | 1,4 | 1,1 |
| schwach kauft, vorher | 1,0 | 2,3 | 1,3 |
| schwach kauft, jetzt | 1,0 | 2,3 | 1,5 |

Stand `c7304ca` (vor §16), ganze Kampagne, je 20 Zufallsreihen:

| Klasse | M1 | M2 | M3 | M4 | M5 | M6 |
|---|---|---|---|---|---|---|
| mittel | 1,0 | 1,5 | 1,2 | 1,2 | 1,0 | 1,1 |
| schwach kauft (`shop1=2`) | 1,0 | 2,2 | 1,9 | 2,2 | 2,5 | 1,6 |
| schwach B (`shop1=3`) | 1,5 | 2,2 | 1,7 | 1,4 | 2,1 | 1,6 |

- Verfehlt: mittel in M4 bis M6 unter dem Ziel 1,3–1,7; zu leicht. Schwach bleibt unter 3,5, einzelne Reihen schaffen M3 bis M5 in 8 Versuchen nicht (gezählt als 9).
- Unterschiede von 0,1 bis 0,2 liegen im Bereich der Streuung.
- Frostkugel und Elektroschuss halten oder bremsen den Gegner. Dafür haben sie weniger Schaden und mehr Hitze als im ersten Entwurf, mit dem M2 für mittel auf 1,1 fiel.
- Feste Bewaffnung auf Stufe 1 ohne Attribute, mittel: Die besten Vierer gewinnen M2 in 5 bis 6 von 6 Flügen, Zweier in 0 bis 3 von 6, M3 gewinnt keine Waffe. Gemessen vor der Änderung an Eis und Elektro.
- `&bis=n` begrenzt den Modus `camp` auf die ersten n Missionen.

## 16. Streulauf ohne Deckel und der Spieler, der nie einkauft

Schwacher Pilot, der nur Gefundenes einbaut (`&shop1=1`), Versuche je Mission (Mittel, 7 = nach sechs Versuchen nicht geschafft), je 12 Zufallsreihen.
`&fusion=0` verbietet jedes Verschmelzen und Fusionieren.

| Stand | M1 | M2 | M3 | M4 | M2 nicht geschafft |
|---|---|---|---|---|---|
| ohne Kombinieren | 1,4 | 6,8 | 7,0 | 7,0 | 11 von 12 |
| mit Kombinieren | 1,4 | 4,6 | 4,4 | 5,5 | 0 von 12 |
| mit Kombinieren, erster Drop jedes Flugs ist eine Waffe (gebaut) | 1,3 | 3,6 | 5,6 | 4,8 | 1 von 12 |

- Kombinieren trägt diesen Piloten durch M2. In M3 und M4 scheitert er weiter in etwa der Hälfte der Reihen; seine Kasse (über 90 000 Credits) bleibt dabei ungenutzt.
- Höhere Drop-Stufen in M2 und M3 änderten daran nichts (3,7 und 5,7) und wurden verworfen. Was fehlt, sind Kühlung und Leben, nicht Schaden.
- Mit Einkauf auf dem gebauten Stand, je 12 Reihen, M1 bis M6: schwach 1,0 / 1,2 / 1,0 / 1,5 / 1,3 / 1,3, mittel 1,0 / 1,1 / 1,1 / 1,0 / 1,1 / 1,0. Vor den Rohstoffen lag der schwache Käufer in M2 bei 2,3.
- Die Kaufstrategie der Messseite wertet aufladende Waffen mit 0,6 (`&lade=`): Sie starten leer. Vorher rüstete der Pilot manchmal nur solche aus.

## 17. Schwerer nach Rückmeldung: Treffer, Bosse, Hitze, Energie, Waffenplätze (24.12.2026)

Anlass: Der Auftraggeber kam bis Mission 6 fast ohne Wiederholung durch („zu leicht, nicht getroffen zu werden", „zu wenig Schaden").

### 17.1 Messpilot „Auftraggeber" (Klasse 4 in `tools/balance/bal.js`)

Übersieht die Hälfte der Geschosse je Entscheidung, sieht 150 px weit, entscheidet alle 0,45 s, kennt M1 und M2 noch nicht und kauft
Phantom und Corsair. Auf dem Online-Stand 54d7d60 braucht er 1,0 / 2,0 / 1,0 / 1,0 / 1,0 / 1,0 Versuche; der Auftraggeber nannte etwa
1 / 2–3 / 1 / 1 / 1 / 1. 24 Zufallsreihen, höchstens 8 Fehlversuche je Mission.

| | M1 | M2 | M3 | M4 | M5 | M6 |
|---|---|---|---|---|---|---|
| Versuche vorher | 1,0 | 2,0 | 1,0 | 1,0 | 1,0 | 1,0 |
| Versuche nachher (Etappen: Neustart an der Etappe) | 1,0 | 2,3 | 1,6 | 1,5 | 2,1 | 2,8 |
| Treffer je Minute vorher → nachher | 6,2 → 9,7 | 5,3 → 9,0 | 2,2 → 10,8 | 3,6 → 8,8 | 3,0 → 10,1 | 6,3 → 10,0 |
| Schaden je Treffer in % von Hülle + Schild | 16 → 9 | 27 → 18 | 20 → 14 | 16 → 16 | 15 → 14 | 5 → 12 |
| Bossdauer in s | 9 → 46 | 12 → 45 | 12 → 42 | 19 → 69 | 15 → 74 | 20 → 63 |
| Zeit überhitzt in % | 0 → 0 | 3 → 4 | 0 → 10 | 2 → 13 | 5 → 8 | 1 → 3 |
| tiefster Energiestand in %, Mittel der Flüge | 100 → 91 | 86 → 25 | 91 → 25 | 97 → 74 | 91 → 70 | 18 → 18 |
| Zeit unter 30 % Energie in % | 0 → 0 | 0 → 35 | 0 → 41 | 0 → 17 | 1 → 16 | 21 → 40 |

### 17.2 Ursachen

- **Treffer taten nicht weh:** Mit der Corsair springt das Leben von rund 270 (M5) auf 600 (M6), weil Panzerplatte und Attribut Hülle sich
  gegenseitig vervielfachen. Zugleich war der Schadensfaktor von M6 (×2,9) kleiner als der von M5 (×5,6). Panzerplatte +45 statt +65,
  Verstärkung durch Panzer- und Schildgeräte 0,2 + 0,1 je Stufe statt 0,5 + 0,5, Reparatur +0,5 statt +1 je Stufe.
- **Energie sank nie:** Waffen zogen keinen Strom, nur Schub, Ladeschild, Reparatur und Waffenkühler. Zuerst zog jede eingeschaltete Waffe
  2,2 + 0,3 je weiterer Stufe (heute gilt 17.5); ein Skill kostet 20. Leerer Speicher senkt die Feuerrate bis auf 55 %.
- **Kaum Treffer:** Ansagen dauerten 0,5 bis 1,3 s und Schüsse zielten auf die Stelle, an der das Schiff war. Jetzt halbe Ansagen,
  Vorhalt, engere Fächer, Druck (`js/game/druck.js`) ab M2. Alle Zahlen: `SP.FOE`, `SP.DRUCK`, `SP.ARMS.tele`.

### 17.3 Übrige Werte

- Tempo: Gegner 1,35 → 1,485, Geschosse 1,45 → 1,595, gezielte ab M2 weitere +7 bis +14 %. 10 % mehr Gegner je Welle (`SP.ENEMY_MORE`),
  `creditMul` dafür in M1, M2, M4 und M6 um rund 9 % und in M3 um 4 % gesenkt, in M5 unverändert.
- Ein Treffer kostet höchstens 30 % von Hülle + Schild (vorher 34 %).
- Bossleben 4 700 / 6 800 / 11 000 / 12 000 / 36 000 / 70 000; `SP.BOSS_PANZER` schwächt sehr hohen Schaden ab, `bossDmg` senkt den
  Schaden im langen Bosskampf.
- Hitze je Schuss +25 %. Feuerrate-Upgrade 1 500 → 3 000, Krit 800 → 1 600 (je × 1,3^n); Verkauf bleibt 400.
- Münzmagnet: 170 → 55 px ohne Gerät; mit Traktorstrahl Stufe 1 bis 4: 390 / 500 / 610 / 720 → 132 / 171 / 209 / 248 px. Fundstücke unverändert.
- Vanguard zwei statt drei Plätze; der dritte Platz des Phantoms sitzt am Heck. Sein Nutzen ist noch nicht gemessen.
- Bergung 40 % statt 50 und 100 %, damit Verlieren nie mehr einbringt als Gewinnen.

### 17.4 Rückmeldung nach dem Spielen: drittes Schiff früher, Phantom kühler

Geprüft mit der Ausrüstung des Auftraggebers nach M5 (`bal.html?m=hitze`, Prüffälle in `tools/balance/bal.js`):

| Fall | Hitze/s gegen Kühlung | Dauerfeuer (gerechnet) | Schaden/s mit 1 / 2 / 3 Waffen | überhitzt im Flug M4 / M5 |
|---|---|---|---|---|
| Phantom vorher | 40,4 : 27,2 | 67 % | 651 / 693 / 673 | 31 / 29 % |
| Phantom, Kühler Stufe 1 | 40,4 : 33,0 | 82 % | 651 / 799 / 816 | 17 / 18 % |
| Phantom, Kühler Stufe 4 | 40,4 : 37,4 | 93 % | 651 / 799 / 926 | 6 / 7 % |
| Bollwerk, Kühler Stufe 4 | 38,9 : 89,3 | 100 % | – | – / 0 % |

Geschaffte Etappen in M5 (vier Zufallsreihen, je Etappe ein Versuch): Phantom 4 bis 7 von 12, Bollwerk 12 von 12.

- Preise: Falke 56 000, Tandem 66 000, Salamander 74 000, Dynamo 88 000, Bollwerk 98 000, Corsair 120 000 (rund −30 %).
- Zeit bis zum Bollwerk: Ein weiterer Sieg in M4 bringt rund 56 000. Schiff und 20 000 Grundausstattung kosten 118 000 statt 160 000.
  Wer nach dem ersten Sieg in M4 nur dessen Ertrag hat (rund 80 000), braucht einen statt zwei Flüge mehr, mit leerer Kasse drei statt drei.
- Kühler der übrigen Schiffe bleiben unverändert. Vorschlag, nicht umgesetzt: Kühler y 0,5 / +0,5 → 0,4 / +0,25 je Stufe. Das Bollwerk
  käme auf Stufe 4 von 89 auf rund 72, immer noch weit über den 39 dieser Bewaffnung.

### 17.5 Energie: jede Komponente zieht nach Nutzung

Vorgabe des Auftraggebers: Kühlung, Antrieb, Magnet, Waffen und alle übrigen Komponenten ziehen Strom, je nachdem, wie stark sie gebraucht
werden. Energie begrenzt Zahl und Ausbau der Komponenten, Hitze begrenzt die Waffen. Das ersetzt den festen Verbrauch aus 17.2.
Werte: `SP.ENERGY` und `SP.WCOOL`, Rechnung: `SP.energieBilanz(st, waffen)`, Tabelle aller Schiffe: `bal.html?m=energie`.

| Fall | Ertrag/s | Höchstverbrauch/s | Speicher leer nach | davon Kühlung samt Waffenkühlern |
|---|---|---|---|---|
| Vanguard, zwei Startwaffen, keine Geräte | 20,0 | 9,9 | reicht | 5,4 |
| Phantom des Auftraggebers, Generator 4 | 48,8 | 53,5 | 32 s | 27,9 |
| Bollwerk des Auftraggebers, Generator 4 | 53,6 | 57,2 | 41 s | 32,8 |
| Bollwerk mit zweitem Generator Stufe 1 | 88,8 | 57,2 | reicht | 32,8 |
| Salamander, Geräte Stufe 2 | 49,9 | 59,2 | 22 s | 37,1 |

- Im Flug mit dem Piloten „Auftraggeber" sinkt der Speicher von Phantom und Bollwerk in M4 bis M6 nie spürbar (tiefster Stand 100 %): Der Pilot
  fliegt kurze Wege, deshalb laufen Antrieb, Schild und Magnet selten zugleich voll. Spürbar wird Energie mit schwächerem Generator.
- Vanguard und Salamander haben keine Generatorfassung. Ohne Ausgleich war der Speicher mit Geräten in M1 zu 41 % (Vanguard) und in M4 zu 90 %
  der Zeit (Salamander) leer. Ihr eingebauter Generator leistet deshalb das 2- und das 3,2-Fache, ihr Speicher fasst 150 und 200. Das Startschiff
  steht damit mit Geräten und Waffenkühlern der Stufe 1 bis 2 höchstens auf Gelb (über 20 s), erst im Vollausbau auf Rot.
- Kampagne mit dem Piloten „Auftraggeber", 12 Zufallsreihen, Versuche M1 bis M5: nur Phantom 1,0 / 1,6 / 1,1 / 1,7 / 2,1, mit Bollwerk als
  drittem Schiff 1,0 / 1,6 / 1,1 / 1,8 / 1,5. Speicher leer: M2 6 %, M3 4 %, M4 und M5 0 bis 3 % der Zeit; tiefster Stand im Mittel 74 bis 100 %.

### 17.6 Missionen 7 bis 10, Upgrades im Flug

Pilot „Auftraggeber", 12 Zufallsreihen, mit Signaturwaffen, Waffenwachstum und Rückstoß (3c33c5b):

| | M1 | M2 | M3 | M4 | M5 | M6 | M7 | M8 | M9 | M10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Versuche | 1,0 | 1,6 | 1,3 | 1,1 | 1,8 | 2,2 | 2,2 | 3,0 | 2,2 | 2,6 |
| Bossdauer in s | 49 | 64 | 40 | 54 | 63 | 72 | 61 | 70 | 57 | 68 |

Zwölf Reihen streuen um etwa ±0,4 Versuche. Reine Flugzeit bis zum Sieg in M10: rund 41 Minuten, dazu die Werkstatt.

- Narziss 75 000, Janus 120 000, Fenris 95 000, Kronos 200 000 Leben, alle mit `zeit` (Panzerung gegen sehr hohen Schaden). Vorher dauerten die
  Bosse von M7 und M8 rund 15 s, Fenris 37 s. Der Schaden der langen Kämpfe ist dafür über `bossDmg` gesenkt.
- Die Signaturwaffe machte Narziss zum Ausreißer (5,6 Versuche, 45 von 55 Toden beim Boss): `bossDmg` 0,6 → 0,42. In M8 sank `bossDmg` nach der Messung von 0,62 auf 0,6. M9 hat mehr Gegner.
- Bossbeute: Die gewöhnlichen Bosswaffen tragen in M9 Stufe 8, in M10 Sonnenlanze 8 und Plasmasturm 9. Mittlerer Erlös der ganzen Bossbeute je
  Wiederholung: 84 und 95 % der Prämie (vorher 129 und 102 %), sonst 32 bis 71 %. Über den Verkaufswert ging es nicht: Teilen ist kostenlos, aus
  einer Stufe 9 würden sonst 32 teurer verkäufliche Stufe 4. Nachrechnen: `?m=beute`.
- Schiffe frisch gekauft, ohne Geräte (`?m=frisch`): Nur die Aegis stand ohne Strom da, 46 % der Zeit in M7. Mit `strom: 8` sind es 0,2 %.
- Pendellauf und Suchdrohnen allein sind um ein Viertel stärker; ihre Fusionen (`kern`) bleiben gleich.
- Kleine Upgrades geben 2 statt 3 Punkte, fallen aber alle 3 bis 4,5 s statt alle 4 bis 6 s. Das Startschiff ist damit nach M1 zu 47 % und nach
  M2 zu 77 % voll (vorher 65 und 90 %). Münzen und Waffen-Upgrades aus demselben Takt sind im gleichen Verhältnis kleiner.

### 17.7 Hitze der Feuerrate, Münzen, Aegis

**Hitze.** Vorgabe: Bei der Feuerrate begrenzt die Überhitzung, bei der Waffenstufe der Preis. Jeder Schuss wird durch s Stufen Feuerrate
`1 + 0,05 s + 0,0034 s³` mal so heiß (`SP.WUP.rate.heat`, `heat3`), je Waffenstufe höchstens 3,5 % heißer (`SP.HEAT_STUFE`). Prüffälle
(`?m=rate`), Hitze : Kühlung je Sekunde:

| Schiff | volle Feuerrate | gedrosselt |
|---|---|---|
| Phantom, ausgebaut, zwei Waffen | 118 : 27, nach 1,1 s überhitzt | um 5 Stufen 37 : 27, 9,9 s |
| Bollwerk, ausgebaut | 111 : 89, 4,7 s | um 1 Stufe Dauerfeuer |
| Bollwerk, frisch gekauft | 104 : 42, 1,6 s | um 4 Stufen Dauerfeuer, 660 Schaden/s (Phantom höchstens 608) |
| Aegis, voll | 303 : 298, 18 s | um 1 Stufe Dauerfeuer |

`SP.drosselVorschlag` rechnet die Drosselung aus; der Messpilot stellt sie vor jedem Flug ein, wie ein Spieler, der auf die Warnung hört.

**Münzen.** `creditMul` M5 bis M10: 54 / 67,3 / 110 / 155 / 260 / 400 → 42 / 39 / 52 / 81 / 124 / 165; Prämien unverändert. Einnahmen beim ersten
Sieg über alle Etappen, samt Prämie und Erstbonus, in Tausend (Pilot vorher 12, jetzt 6 Reihen):

| | M4 | M5 | M6 | M7 | M8 | M9 | M10 |
|---|---|---|---|---|---|---|---|
| Auftraggeber, vorher | | | | 623 | 987 | 1 364 | 2 303 |
| Pilot, vorher | 115 | 201 | 343 | 615 | 1 040 | 1 523 | 2 293 |
| Pilot, jetzt | 117 | 175 | 263 | 417 | 725 | 1 038 | 1 610 |

Der Pilot verdient also etwa so viel wie der Auftraggeber. Weniger sind es in M5 13 %, M6 23 %, M7 bis M10 30 bis 32 %, beim Wiederholen (ohne
Erstbonus) 36 bis 39 %. Die Aegis kauft er in M8 oder vor M9. M5 ist weniger gesenkt, damit sie klar über M4 bleibt. Eine frühere Fassung dieser Tabelle nannte die Münzen je
Etappe als Einnahmen je Mission und lag ab M2 zu niedrig; `camp` weist jetzt beides getrennt aus.

**Schiffe.** Aegis 750 000 statt 450 000, dazu `strom: 4` statt 8. Ein neues Schiff startet mit der Hälfte der Attributstufen des besten eigenen
(`SP.KAUF_ATTR`). Verstärkung ab M7 bis +100 %.

**Bosse.** Mit der neuen Hitze sinkt der Dauerschaden in M5 bis M7. Matriarchin 36 000 → 29 000, Erebos 76 000 → 52 000 Leben (später mit Korona 41 600, der Kampf bleibt gleich lang: GEGNER.md 8.2), Janus `bossDmg`
0,6 → 0,55.

**Kampagne,** Pilot „Auftraggeber", je 12 Reihen, Versuche (Bossdauer in s):

| Weg | M1 | M2 | M3 | M4 | M5 | M6 | M7 | M8 | M9 | M10 | Flugzeit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Phantom, Corsair, Aegis | 1,0 (49) | 1,8 (58) | 1,1 (40) | 1,0 (65) | 1,3 (63) | 1,5 (63) | 3,2 (71) | 2,3 (74) | 2,3 | 1,5 | 38 min |
| Phantom, Bollwerk, Aegis | 1,0 (49) | 1,8 (58) | 1,1 (40) | 1,0 (65) | 1,2 (94) | 3,4 (107) | 6,8 (120) | 4,2 (69) | 1,9 | 1,7 | 47 min |

Mit Werkstatt sind das rund 1 bis 1,5 Stunden. Das Bollwerk fiel ab M6 zurück (17.8).

### 17.8 Bollwerk, Vergleich der zwölf Schiffe

`?m=schiffe&etappen=1&frei=1&pilot=4`: gleiches Geld neben dem Schiffspreis, gleiche Funde, passend gedrosselt, je Schiff 7 Reihen mal
Etappen, Einzelflüge. Der Anteil schwankt um etwa ±10 Prozentpunkte.

| M3, 12 000 Credits | geschafft | Dauerschaden/s | Leben |
|---|---|---|---|
| Vanguard | 21 % | 197 | 210 |
| Stilett | 64 % | 317 | 206 |
| Elster | 57 % | 235 | 233 |
| Igel | 57 % | 178 | 300 |
| Phantom | 50 % | 414 | 217 |

| M6, 90 000 Credits | geschafft | Dauerschaden/s | Leben |
|---|---|---|---|
| Phantom | 52 % | 803 | 259 |
| Falke, vorher → jetzt | 29 → 48 % | 795 → 859 | 318 → 360 |
| Tandem | 33 % | 708 | 458 |
| Salamander | 33 % | 655 | 480 |
| Dynamo | 48 % | 647 | 454 |
| Bollwerk, vorher → jetzt | 14 → 19 % | 566 → 702 | 552 → 593 |
| Corsair | 52 % | 822 | 530 |

- **Falke:** hatte bei gut doppeltem Preis weniger Erfolg als das Phantom. Hülle 90 → 105, Schild 55 → 65, Schaden 1,25 → 1,35.
- **Bollwerk:** Breitseiten ×1,2 → ×1,5 (`SP.MOUNT.dmg.seite`), Schaden 1,25 → 1,35, Schild 120 → 140, Trefferkreis 7 → 6. Kampagne mit je 8
  Reihen ohne Schiffswechsel, Bollwerk gegen Corsair: M5 1,4 : 1,1, M6 3,0 : 1,3, M7 4,9 : 4,0 Versuche. Vor der Änderung waren es (je 12 Reihen)
  1,2 : 1,3, 3,4 : 1,5 und 6,8 : 3,2. In M7 hält es fast mit, in M6 nicht. Um 30° nach vorn gedrehte Breitseiten änderten M6 nicht (3,0) und
  sind wieder verworfen. Der Auftraggeber kam mit dem alten Bollwerk gut durch M4 bis M7; stärker wird es deshalb erst, wenn er es vermisst.
- **Aegis und Corsair** in M9, frisch gekauft: zu wenige Flüge für ein Urteil (0 und 2 von 9). Die Trefferstärke in M7 bis M10 ändert sich ohnehin.
- **Messpilot:** Er weicht jetzt mit dem Trefferkreis seines Schiffs aus, vorher immer mit 5. Nach einer Niederlage gibt er alles aus, was die Kasse
  hergibt, nach der zweiten kauft er auch ein größeres Schiff (`&auf=0` schaltet das ab). Auf die Aegis gespart hat er vorher nicht: Es war alles
  ausgebaut, nur die nächste Waffenstufe kostete in M7 rund 400 000 Credits, mehr als die Kasse hergab (`&warum=1` zeigt es).

### 17.9 Offen

- Warum der Pilot mit dem Bollwerk in M6 mehr als doppelt so viele Versuche braucht, ist nicht geklärt. Schaden, Schild, Trefferkreis und
  Schussrichtung sind es nicht allein.

- Ein schwacher Pilot, der bei der Vanguard bleibt, kommt nicht durch: Käufer 1,0 / 1,3 / 8,5 / 4,8 / 9 / 9 Versuche, ohne jeden Einkauf
  1,8 / 2,2 / 8,9 / 7,8 / 9 / 9 (9 = nach acht nicht geschafft; gemessen kurz vor den letzten kleinen Senkungen in M5 und M6).
  Vorschlag, eine Regeländerung: je Niederlage an derselben Etappe 8 % weniger Schaden, höchstens 40 %.
  Kauft derselbe schwache Pilot Phantom und Corsair, sind es 1,0 / 1,5 / 3,8 / 1,6 / 3,4 / 7,5 (8 Reihen, Endstand); in M6 scheitern 5 von 8.
- Rezepte: Seit Probieren nichts kostet, ist der Kauf für 1 500 nur eine Abkürzung. Vorschlag: 400 je Rezept, Meisterrezepte 1 500.

## 18. 30 Szenarien als Maßstab für die Schwierigkeit (24.12.2026)

Je Mission drei feste Ausrüstungen (`js/data/szenarien.js`): **knapp** (Minimum bei zügigem Spiel), **passend** (was die Kampagne dann hergibt),
**stark** (gut, nicht voll ausgebaut). Alle zwölf Schiffe kommen vor. „m10-stark" ist die Aegis des Auftraggebers.

### 18.1 Woher die Ausrüstungen kommen

Gemessene Kampagne (`m=camp&pilot=4&kauf=phantom,corsair,aegis`, vier Reihen), Mittel beim ersten Start jeder Mission. Kampfkraft = Wurzel aus
Dauerschaden mal (Hülle + Schild).

| | M2 | M3 | M4 | M5 | M6 | M7 | M8 | M9 | M10 |
|---|---|---|---|---|---|---|---|---|---|
| Schaden/s | 212 | 613 | 990 | 1096 | 1692 | 2687 | 3374 | 3776 | 5066 |
| Hülle + Schild | 229 | 226 | 259 | 325 | 524 | 545 | 545 | 1110 | 1134 |
| Kampfkraft | 220 | 372 | 506 | 597 | 942 | 1210 | 1356 | 2047 | 2397 |

Regel: knapp 55 bis 75 % dieser Kampfkraft, passend 80 bis 100 %, stark 105 bis 130 %. Ab Mission 2 trägt auch „knapp" eine Bosswaffe oder
Vergleichbares, denn sie fällt beim ersten Sieg sicher. Hitze und Energie reichen gedrosselt für Dauerfeuer. Ausnahmen: die Startausrüstung (86 %) und
die Aegis des Auftraggebers (78 %, trotz Vollausbau: Waffen der Stufe 4 mit Feuerrate 10 machen weniger Schaden als Stufe 7 mit Feuerrate 5).

Die ersten Entwürfe von 15 Szenarien verletzten Regel, Hitze oder Energie und wurden nach einem ersten Messlauf ersetzt; die Regel galt dabei für alle
gleich, auch für Szenarien, die schon im Ziel lagen.

### 18.2 Messen

`tools/balance/szenarien.ps1`, Parameter im Kopf von `tools/balance/szenarien.js`. Schnellmodus mit `-query "?m=szenarien&teil=1/6"` (drei Reihen, unter einer
Minute), alle 30 mit acht Reihen rund fünf Minuten. Gleicher Aufruf, gleiches Ergebnis. Geflogen wird mit dem Piloten „Auftraggeber" (Klasse 4), gedrosselt
nach `SP.drosselVorschlag`, nach jeder Niederlage dieselbe Etappe noch einmal, mit Verstärkung. Die Ampel „Versuche" bestimmt das Urteil.

- **Einbruch** = so viel Prozent von Hülle + Schild fehlten im schlimmsten Augenblick des siegreichen Durchgangs. Die Summe aller Treffer taugt nicht als
  Maß für „mindestens 60 % gehen verloren": Der Schild lädt nach, der Flug des Auftraggebers käme auf 189 %, obwohl die Hülle heil blieb.
- `>` heißt: mindestens eine Reihe hat es nach sechs Niederlagen nicht geschafft; sie zählt als 7.
- Acht Reihen streuen stark (m6-passend: 1 bis 7). Unterschiede unter etwa einem Versuch sind Rauschen.

### 18.3 Erste Messung, Stand vom 24.12.2026 (acht Reihen)

Letzte Spalte: Versuche in der Probe aus 18.4.

| Szenario | Schiff | Schaden/s | Leben | Kampfkraft % | Versuche Soll | Ist | Einbruch % Soll | Ist | Treffer/min | Boss s | Wächter s | Urteil | Probe 18.4 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| m1-knapp | Vanguard | 80 | 120 | 86 | 2–3 | 1,3 | 70–100 | 73 | 14,2 | 67 | – | zu leicht | 2,4 |
| m1-passend | Vanguard | 103 | 124 | 99 | 1–2 | 1,0 | 65–95 | 48 | 10,6 | 45 | – | passt, aber zu wenig spürbar | 1,0 |
| m1-stark | Stilett | 141 | 124 | 116 | 1–2 | 1,0 | 60–90 | 41 | 6,3 | 30 | – | passt, aber zu wenig spürbar | 1,0 |
| m2-knapp | Vanguard | 150 | 149 | 68 | 2–3 | >7,0 | 70–100 | – | 11,2 | – | 7 | zu schwer | >6,4 |
| m2-passend | Elster | 208 | 174 | 86 | 1–2 | >2,4 | 65–95 | 70 | 10,4 | 56 | 6 | etwas zu schwer | 2,0 |
| m2-stark | Phantom | 413 | 203 | 132 | 1–2 | 1,4 | 60–90 | 81 | 9,1 | 40 | 5 | passt | 1,4 |
| m3-knapp | Vanguard | 219 | 236 | 61 | 2–3 | >7,0 | 70–100 | – | 13,0 | – | 8 | zu schwer | >7,0 |
| m3-passend | Phantom | 522 | 237 | 95 | 1–2 | 1,1 | 65–95 | 54 | 7,8 | 36 | 3 | passt, aber zu wenig spürbar | 1,1 |
| m3-stark | Igel | 380 | 435 | 109 | 1–2 | 1,0 | 60–90 | 43 | 8,7 | 45 | 4 | passt, aber zu wenig spürbar | 1,0 |
| m4-knapp | Phantom | 454 | 245 | 66 | 3–5 | 2,6 | 70–100 | 83 | 9,6 | 139 | 9 | etwas zu leicht | >5,4 |
| m4-passend | Falke | 645 | 271 | 83 | 2–3 | 1,0 | 65–95 | 72 | 7,6 | 46 | 4 | zu leicht | 1,9 |
| m4-stark | Tandem | 748 | 419 | 111 | 1–2 | 1,0 | 60–90 | 42 | 7,5 | 49 | 4 | passt, aber zu wenig spürbar | 1,0 |
| m5-knapp | Salamander | 608 | 301 | 72 | 3–5 | >7,0 | 70–100 | – | 10,4 | – | 14 | zu schwer | >7,0 |
| m5-passend | Dynamo | 904 | 385 | 99 | 2–3 | 1,0 | 65–95 | 71 | 8,7 | 60 | 3 | zu leicht | 1,5 |
| m5-stark | Corsair | 1171 | 423 | 118 | 1–2 | 1,1 | 60–90 | 64 | 10,4 | 62 | 4 | passt | 1,1 |
| m6-knapp | Bollwerk | 727 | 442 | 60 | 3–5 | >7,0 | 70–100 | – | 11,5 | – | 15 | zu schwer | >7,0 |
| m6-passend | Corsair | 1231 | 496 | 83 | 2–3 | >2,9 | 65–95 | 76 | 11,1 | 70 | 5 | passt | 2,6 |
| m6-stark | Dynamo | 2084 | 466 | 105 | 1–2 | >2,5 | 60–90 | 75 | 9,2 | 55 | 3 | etwas zu schwer | 2,3 |
| m7-knapp | Falke | 1482 | 315 | 56 | 3–5 | >7,0 | 70–100 | – | 7,0 | – | 8 | zu schwer | >7,0 |
| m7-passend | Corsair | 2498 | 512 | 93 | 2,5–3,5 | >4,5 | 65–95 | 77 | 9,3 | 71 | 4 | zu schwer | 2,5 |
| m7-stark | Corsair | 3361 | 545 | 112 | 1–2 | >3,0 | 60–90 | 71 | 8,1 | 70 | 5 | zu schwer | 1,8 |
| m8-knapp | Corsair | 1839 | 502 | 71 | 3–5 | >5,9 | 70–100 | 81 | 7,3 | 123 | 6 | zu schwer | >5,9 |
| m8-passend | Corsair | 3120 | 545 | 96 | 2,5–3,5 | 2,9 | 65–95 | 78 | 6,1 | 75 | 5 | passt | 2,3 |
| m8-stark | Aegis | 3017 | 813 | 115 | 1–2 | 1,1 | 60–90 | 78 | 6,5 | 71 | 5 | passt | 1,0 |
| m9-knapp | Corsair | 2938 | 545 | 62 | 3–5 | 2,3 | 70–100 | 73 | 4,5 | 63 | 5 | zu leicht | >3,4 |
| m9-passend | Aegis | 3155 | 966 | 85 | 2,5–3,5 | 1,8 | 65–95 | 69 | 4,8 | 66 | 6 | zu leicht | >3,0 |
| m9-stark | Aegis | 4925 | 1064 | 112 | 1–2 | 1,3 | 60–90 | 62 | 4,7 | 58 | 6 | passt | 1,6 |
| m10-knapp | Aegis | 2239 | 875 | 58 | 3–5 | 2,6 | 70–100 | 85 | 8,4 | 114 | 9 | etwas zu leicht | >3,3 |
| m10-passend | Aegis | 3772 | 1064 | 84 | 2,5–3,5 | 2,4 | 65–95 | 78 | 8,0 | 69 | 5 | etwas zu leicht | 2,6 |
| m10-stark | Aegis | 3111 | 1134 | 78 | 1–2 | 2,4 | 60–90 | 78 | 6,8 | 102 | 12 | etwas zu schwer | 2,5 |

11 von 30 liegen bei den Versuchen im Ziel.

- **Zu leicht:** Mission 9 (knapp und passend), Mission 4 und 5 mit passender Ausrüstung (1,0 Versuche), Mission 1 mit der Startausrüstung, etwas auch Mission 10.
- **Zu schwer:** Mission 7, auch mit starker Ausrüstung; verloren wird fast nur bei Janus (40 von 53 Flügen der Bossetappe, passend und stark zusammen).
- **Steiler Abfall:** Knappe Ausrüstungen scheitern in Mission 2, 3, 5, 6 und 7 immer, in Mission 8 in jeder zweiten Reihe, während passende dort meist
  nach 1 bis 3 Versuchen gewinnen. In Mission 2 und 3 gewinnt kein einziger von 40 und 44 Flügen gegen den Boss. Ein Drittel weniger Kampfkraft entscheidet zwischen
  „auf Anhieb" und „nie". Kein Regler je Mission behebt das, weil er alle drei Ausrüstungen zugleich trifft.
- **Wächter** fallen fast überall in 3 bis 9 s statt in 8 bis 40 s.
- **m10-stark:** Der Pilot braucht 2,4 Versuche, der Auftraggeber gewann beim ersten vollständigen Durchgang ohne Schaden an der Hülle, allerdings vor der neuen Hitze-Regel. In den späten Missionen ist
  der Pilot vermutlich schwächer als er. „Zu schwer" für Mission 7 und 8 gilt deshalb erst, wenn seine Urteile das bestätigen. In 46 % der Zeit
  ist dort die Energie leer: `SP.drosselVorschlag` beachtet nur die Hitze.

### 18.4 Vorschlag je Mission und Probe (für Mission 1 bis 6 siehe 18.5)

Die Werte wurden mit `&set=…` nur im Speicher ausprobiert, mit denselben Reihen, an denen sie abgeleitet sind: 18 statt 11 von 30 im Ziel.

| Mission | Vorschlag | Versuche knapp / passend / stark vorher → Probe |
|---|---|---|
| 1 | `dmgMul` 1,05 → 1,3 | 1,3 / 1,0 / 1,0 → 2,4 / 1,0 / 1,0 |
| 2 | `bossDmg` 0,40 → 0,34; Wächter 420 → 1 000 | >7 / >2,4 / 1,4 → >6,4 / 2,0 / 1,4 |
| 3 | `bossDmg` 0,42 → 0,40; Wächter 700 → 1 900 | >7 / 1,1 / 1,0 → >7 / 1,1 / 1,0, ohne Wirkung |
| 4 | `dmgMul` 3,6 → 4,2 (geprobt 4,5, für knapp etwas zu viel); Wächter 1 000 → 2 600 | 2,6 / 1,0 / 1,0 → >5,4 / 1,9 / 1,0 |
| 5 | `dmgMul` 4 → 4,4; Wächter 1 150/1 400 → 3 000/3 600 | >7 / 1,0 / 1,1 → >7 / 1,5 / 1,1 |
| 6 | `bossDmg` 0,30 → 0,27; Wächter 1 700/2 000 → 4 400/5 200 | >7 / >2,9 / >2,5 → >7 / 2,6 / 2,3 |
| 7 | `bossDmg` 0,42 → 0,34; Wächter 2 600/2 900 → 7 000/7 800 | >7 / >4,5 / >3,0 → >7 / 2,5 / 1,8 |
| 8 | `bossDmg` 0,55 lassen (geprobt 0,48: etwas zu leicht); Wächter 4 200/4 700 → 10 500/11 800 | >5,9 / 2,9 / 1,1 → >5,9 / 2,3 / 1,0 |
| 9 | `dmgMul` 21 → 26; Wächter 6 500/7 400 → 14 300/16 300 | 2,3 / 1,8 / 1,3 → >3,4 / >3,0 / 1,6 |
| 10 | `bossDmg` 0,25 → 0,30; Wächter 11 000/12 500 → 20 000/23 000 | 2,6 / 2,4 / 2,4 → >3,3 / 2,6 / 2,5 |

- **Regeländerung gegen den steilen Abfall** (nur vorgeschlagen): Die Verstärkung (`SP.RUN.hilfe`) in Mission 2 bis 6 schon nach der ersten Niederlage
  beginnen lassen. Sie hilft nur, wer verliert, und lässt starke Ausrüstungen unberührt. Nicht gemessen.
- **Obergrenze je Treffer** (`SP.IMPACT.cap`), Geschosstempo, Vorwarnzeit und Druck wurden nicht geprobt; daran arbeiten gerade beide Seiten. Danach
  neu messen, denn jede dieser Änderungen macht das Spiel schwerer, und die Zahlen hier gelten nur für den Stand davor.

### 18.5 Übernommen für Mission 1 bis 6 und Gegenprobe

Stand mit den kürzeren Vorwarnzeiten aller Angriffe. Eingestellt an den Reihen 1 bis 8, gegengeprüft an 11 bis 18.

| Mission | Neue Werte |
|---|---|
| 1 | `dmgMul` 1,05 → 1,3 |
| 2 | `bossDmg` 0,40 → 0,30; Wächter 420 → 900 |
| 3 | `bossDmg` 0,42 → 0,38; Wächter 700 → 1 300 |
| 4 | `dmgMul` 3,6 → 4,2; Wächter 1 000 → 1 800 |
| 5 | `dmgMul` 4 → 4,4, `bossDmg` 0,33 → 0,30 (Bossschaden damit gleich); Wächter 1 150/1 400 → 1 500/1 800 |
| 6 | nur die Wächter: 1 700/2 000 → 2 200/2 600 |

**Wächter:** Mehr Leben allein trifft vor allem schwache Schiffe (in Mission 6 41 s gegen 8 s). Deshalb haben die Wächter in Mission 2 bis 6 jetzt
die Panzerung der Bosse (Feld `zeit`: 14 s, in Mission 5 und 6 17 s; Anteil `SP.BOSS_PANZER.wache` 0,1). Ergebnis: 11 bis 19 s mit jeder Ausrüstung.

**Verstärkung:** Verglichen wurden vier Wege, Versuche mit knapper Ausrüstung in Mission 2 / 3 / 5 / 6 („>7" = nie geschafft):

| Weg | Versuche | Bewertung |
|---|---|---|
| ab der zweiten statt dritten Niederlage, sonst wie bisher (Reihen 1–8, alte Vorwarnzeiten) | >6,9 / >7 / >7 / >7 | reicht nicht |
| 20 % weniger Gegnerschaden für alle, alte Verstärkung (Reihen 11–18) | >4,5 / >7 / >7 / >7 | reicht nicht und macht Mission 6 für starke Schiffe leichter (1,6 statt 2,8) |
| ab der zweiten, je Mission gezählt, + 20 % je Stufe, auch auf den Schaden (Reihen 1–8) | >5,3 / >6,6 / >7 / >6,5 | zu wenig |
| **ab der zweiten, je Mission gezählt, + 35 % je Stufe bis + 140 %, auch auf den Schaden** (Reihen 11–18) | **4,0 / 4,3 / 5,0 / 5,0** | übernommen |

Mehr Schaden gehört dazu, weil knappe Schiffe an der Länge des Bosskampfs scheitern. Ab Mission 7 gilt die alte Regel weiter (`SP.RUN.hilfe.spaet`).

Versuche knapp / passend / stark:

| Mission | Reihen 1–8 | Reihen 11–18 | 11–18, alle Geschosse 8 % schneller |
|---|---|---|---|
| 1 | 2,0 / 1,0 / 1,0 | 2,5 / 1,1 / 1,0 | 1,9 / 1,0 / 1,0 |
| 2 | 3,6 / 3,0 / 1,4 | 4,0 / 2,5 / 1,1 | 3,9 / 2,9 / 1,0 |
| 3 | 4,3 / 1,0 / 1,0 | 4,3 / 1,3 / 1,1 | 4,1 / 1,5 / 1,3 |
| 4 | 2,4 / 1,3 / 1,3 | 3,1 / 1,9 / 1,0 | 3,5 / 1,8 / 1,1 |
| 5 | 5,1 / 1,1 / 1,1 | 5,0 / 1,5 / 1,5 | 5,4 / 1,4 / 1,4 |
| 6 | 5,0 / 2,8 / 2,6 | 5,0 / 2,8 / 2,8 | 5,4 / 2,4 / 3,3 |

Noch daneben: Mission 2 passend etwas zu schwer (Ziel 1 bis 2), Mission 4 und 5 passend etwas zu leicht (Ziel 2 bis 3), Mission 6 stark
zu schwer (Ziel 1 bis 2). Mission 6 wartet auf das Urteil des Auftraggebers.

**Strom beim Drosseln:** `SP.drosselVorschlag` hält jetzt auch die Energie bei Dauerfeuer. In „M10 stark" zog die Kühlung bei der alten Drosselung zusammen mit
den Waffen mehr Strom, als der Generator liefert. Gerechnet wird mit üblichen Anteilen der übrigen Verbraucher (`SP.ENERGY.ueblich`: Antrieb 0,4,
Schild 0,3, Reparatur 0,3, Magnet 0,1). Die Energie ist dort noch 8 % statt 46 % der Zeit leer, bei 3 % weniger Schaden (3 026 statt 3 111 je
Sekunde). Reicht der Strom auch gedrosselt nicht, richtet sich der Vorschlag nur nach der Hitze.

## 19. Schiffstempo, Goliath und die erste Eichung am Auftraggeber (24.12.2026)

Anlass: Szenario m1-knapp vom Auftraggeber geflogen (Stand davor, `dmgMul` 1,05): tiefster Stand 65 %, zeitweise überhitzt, Gegner in Ordnung, Boss zu leicht, „oder das Flugzeug ist zu schnell“.

### 19.1 Tempo

Der Zuwachs r aus Schubdüsen und Attribut wird zu r × m / (m + r) (`SP.FLACH`: Tempo 0,85, Wendigkeit 1,8). Das Grundtempo aller Schiffe außer der Aegis sinkt um 4 bis 8 %, die
Grundwendigkeit bleibt. Tabelle vor der Senkung des Grundtempos: `tools/balance/szenarien.ps1 -query "?m=sztempo"`, halbe Feldbreite gezogen. Geschosse des Grundtempos 185 fliegen
in Mission 1 / 2 / 3 / 6 mit 295 / 316 / 322 / 336 Einheiten je Sekunde.

| Schiff | Tempo frisch / halb / voll linear | abgeflacht | Zeit in s linear | abgeflacht |
|---|---|---|---|---|
| Vanguard | 320 / 459 / 592 | 320 / 412 / 456 | 0,30 / 0,20 / 0,17 | 0,30 / 0,23 / 0,20 |
| Phantom | 390 / 546 / 757 | 390 / 496 / 564 | 0,28 / 0,13 / 0,10 | 0,28 / 0,18 / 0,15 |
| Falke | 365 / 548 / 764 | 365 / 480 / 539 | 0,28 / 0,13 / 0,10 | 0,28 / 0,18 / 0,15 |
| Dynamo | 325 / 495 / 690 | 325 / 430 / 482 | 0,30 / 0,15 / 0,10 | 0,30 / 0,18 / 0,17 |
| Corsair | 280 / 436 / 647 | 280 / 374 / 424 | 0,35 / 0,17 / 0,12 | 0,35 / 0,22 / 0,18 |
| Aegis | 230 / 276 / 322 | 230 / 267 / 293 | 0,40 / 0,28 / 0,23 | 0,40 / 0,30 / 0,27 |

Versuche mit Pilot 5, sechs Reihen (gewählt, ohne Abflachung, stärker abgeflacht mit 0,4 und 0,8): m6-stark 2,2 / 2,7 / 2,0, m9-passend 1,7 / 1,5 / 2,7, m10-stark 2,3 / 2,0 / >2,7. Die gewählte
Abflachung macht späte Missionen also nicht messbar schwerer.

**Grundtempo:** 5, 10 und 15 % weniger ändern in Mission 1 bis 3 nichts Messbares (acht Reihen, z. B. m1-knapp 1,0 / 1,0 / 1,1 / 1,0 Versuche). Der Pilot scheitert an der Reaktion, nicht am Tempo. Die Senkung
folgt deshalb dem Eindruck des Auftraggebers, nicht einer Messung. Beim Ziehen fliegt das Schiff bis zum Dreifachen seines Tempos (Tasten 1,4-fach); fühlt es sich weiter zu schnell an, ist
diese 3 der stärkere Regler (seit 19.4: `SP.ZIEHEN`).

### 19.2 Goliath und Kühlung

Goliath (`turm`, `wand` in `js/data/world.js`): Türme zielen mit Vorhalt 0,6, drei statt zwei Geschosse nebeneinander, Salve alle 1,6 statt 2,3 s, Geschosse 16 % und die Breitseite 12 % schneller, Breitseite alle
4,3 statt 6 s. Dichte und Vorhalt allein änderten beim tiefsten Stand fast nichts (passend 75 → 77 %), mit Tempo 66 %. Deshalb dazu `bossDmg` 0,6 → 1,2. Im Endlosmodus gilt 0,5 (`bossEndlos`).

| Szenario | tiefster Stand im Bosskampf vorher (schon mit neuem Tempo und neuer Kühlung) | Reihen 1–8 | Reihen 11–18 | Versuche 11–18 |
|---|---|---|---|---|
| m1-knapp | 66 % | 31 % | 41 % | 1,9 |
| m1-passend | 75 % | 38 % | 40 % | 1,0 |
| m1-stark | 76 % | 58 % | 58 % | 1,0 |

Kühlung der Vanguard 14 → 15: Mit der Startbewaffnung (18,3 Hitze je Sekunde) geht Dauerfeuer damit 82 statt 76 % der Zeit. Im Flug von m1-knapp ist sie noch rund 7 statt 11 % der Zeit überhitzt.

### 19.3 Eichung

Pilot 5 in `tools/balance/bal.js` ist an m1-knapp geeicht (Stand davor, zwölf Reihen: Einbruch 40 %, Auftraggeber 35 %; Pilot 4: 65 %). Es ist ein einziger Flug, also vorläufig. Verfahren für jeden weiteren Flug: dasselbe
Szenario auf demselben Stand mit Pilot 4 und 5 messen, tiefsten Stand vergleichen und Reaktionszeit und übersehene Geschosse (`&p5=react:…,miss:…`) so weit verschieben, dass der Median aller Flüge passt. Pilot 4 bleibt
als schwächerer Spieler: Er braucht für m1-knapp / passend / stark jetzt 4,5 / 3,4 / 1,8 Versuche.

### 19.4 Ziehen mit dem Finger

`SP.ZIEHEN` (js/data/balance.js) 3 → 2,5: Der Auftraggeber spielt mit dem Finger, dort ist das der eigentliche Regler. Zeit in s, frisch / halb / voll ausgebaut:

| Schiff | 30 Einheiten, vorher und nachher | halbe Feldbreite (200) vorher | nachher | ganze (360) vorher | nachher |
|---|---|---|---|---|---|
| Vanguard | 0,18 / 0,13 / 0,12 | 0,30 / 0,23 / 0,22 | 0,35 / 0,27 / 0,23 | 0,48 / 0,38 / 0,33 | 0,57 / 0,43 / 0,38 |
| Phantom | 0,20 / 0,12 / 0,08 | 0,30 / 0,18 / 0,17 | 0,32 / 0,22 / 0,18 | 0,45 / 0,30 / 0,27 | 0,50 / 0,35 / 0,30 |
| Corsair | 0,23 / 0,12 / 0,10 | 0,37 / 0,23 / 0,20 | 0,40 / 0,27 / 0,22 | 0,57 / 0,38 / 0,33 | 0,65 / 0,43 / 0,38 |
| Aegis | 0,23 / 0,15 / 0,13 | 0,40 / 0,30 / 0,27 | 0,43 / 0,35 / 0,32 | 0,63 / 0,50 / 0,45 | 0,72 / 0,58 / 0,53 |

Pilot 5, sechs Reihen (11 bis 16), Versuche und tiefster Stand im Bosskampf vorher → nachher: m1-knapp 2,2 → 2,0 und 50 → 42 %, m1-passend 1,0 → 1,2 und 38 → 29 %, m6-stark 2,2 → 2,0 und 49 → 43 %.
Die Unterschiede liegen in der Streuung.

### 19.5 Schaden an normalen Gegnern

`SP.SCHADEN_NORMAL` (js/data/balance.js): Faktor je Mission auf jeden Schaden an Gegnern, die weder Boss noch Wächter sind; im Endlosmodus und im Testgelände immer 1. Mission 1 steht seit den zusätzlichen Gruppen (Abschnitt 20)
auf 1,2, alle anderen auf 1. Ausprobieren: `&set=SCHADEN_NORMAL.0:1.2`.

## 20. Mehr Gegner, von der Seite und von hinten: Mission 1 bis 6 (24.12.2026)

Anlass: „Gerne mehr Gegner, auch mal von hinten, von der Seite.“ Je Mission 20 bis 22 % mehr Gegner als zusätzliche Gruppen (`GEGNER.md` 3.4), normale Gegner in Mission 1 5 %, in Mission 2 bis 6 8 bis 12 % schneller
(`SP.FOE.flug`). Etappendauer, Leben und Schaden der Missionen sind unverändert, `creditMul` sinkt: 18,2 / 13,7 / 11,4 / 34,5 / 42 / 39 → 16,5 / 12,2 / 10,4 / 30,5 / 37 / 35.

`tools/balance/szenarien.ps1 -query "?m=szenarien&mis=1,2,3,4,5,6&seeds=1,2,3,4,5,6,7,8"`, Pilot 4, acht Reihen, vorher → nachher, beide mit Schiffstempo und Goliath aus Abschnitt 19:

| Szenario | Versuche | zerstört % | Münzen je Sieg | höchstens Gegner | höchstens Geschosse |
|---|---|---|---|---|---|
| m1-knapp | 4,1 → 4,0 | 80 → 76 | 11 731 → 11 253 | 19 → 21 | 51 → 49 |
| m1-passend | 3,0 → 3,4 | 90 → 89 | 12 677 → 13 126 | 18 → 18 | 51 → 51 |
| m1-stark | 1,3 → 2,3 | 90 → 89 | 13 244 → 13 112 | 14 → 14 | 50 → 51 |
| m2-knapp | 3,4 → 3,6 | 93 → 94 | 23 569 → 23 345 | 32 → 27 | 23 → 21 |
| m2-passend | 1,6 → 2,6 | 97 → 97 | 29 779 → 29 768 | 27 → 25 | 23 → 23 |
| m2-stark | 1,1 → 1,3 | 98 → 97 | 24 660 → 24 078 | 27 → 21 | 21 → 20 |
| m3-knapp | 5,1 → 4,8 | 99 → 98 | 39 915 → 39 944 | 25 → 33 | 55 → 55 |
| m3-passend | 1,0 → 1,6 | 100 → 100 | 40 043 → 39 129 | 15 → 25 | 58 → 55 |
| m3-stark | 1,4 → 1,3 | 100 → 100 | 41 085 → 39 725 | 22 → 23 | 60 → 55 |
| m4-knapp | 3,6 → 3,9 | 90 → 89 | 68 318 → 68 012 | 29 → 28 | 25 → 26 |
| m4-passend | 1,6 → 1,9 | 97 → 97 | 63 584 → 64 488 | 22 → 25 | 22 → 18 |
| m4-stark | 1,3 → 1,4 | 99 → 98 | 68 151 → 68 138 | 28 → 24 | 20 → 24 |
| m5-knapp | 5,1 → >5,9 | 92 → 92 | 96 850 → 94 943 | 22 → 23 | 54 → 50 |
| m5-passend | 1,4 → 1,0 | 99 → 99 | 108 706 → 105 917 | 14 → 21 | 52 → 47 |
| m5-stark | 1,4 → 1,4 | 98 → 99 | 108 212 → 105 656 | 11 → 14 | 54 → 54 |
| m6-knapp | >6,3 → >6,0 | 99 → 98 | 141 983 → 139 661 | 20 → 26 | 35 → 33 |
| m6-passend | 3,4 → 2,9 | 100 → 99 | 146 925 → 144 648 | 19 → 23 | 32 → 32 |
| m6-stark | 2,5 → 3,1 | 97 → 95 | 159 921 → 153 497 | 21 → 26 | 34 → 34 |

- „Passend“ steigt um höchstens einen Versuch (Mission 2), die Einnahmen bleiben auf 4 % gleich. Mission 1 ist für Pilot 4 wegen des gefährlicheren Goliath schwer, nicht wegen der Gruppen.
- „Zerstört“ zählt nur gewonnene Etappen, ohne Nachwuchs, Randgeschütze und Gelände. Der Pilot zielt auf alles und lässt nichts liegen; ein Mensch zerstört weniger.

### 20.1 Sondereinsätze

Anlass: beide vom Auftraggeber im ersten Versuch geschafft, Urteil „zu leicht“ (tiefster Stand 70 und 75 %, Goliath in 15 s). Pilot 5 (an ihm geeicht), 20 Reihen; vorher = Commit f2c6c80, nur zehn Reihen:

| Einsatz | Versuche | Verlust % | Treffer je Minute | Boss in s | höchstens Geschosse |
|---|---|---|---|---|---|
| Der Schwarm | 1,4 → >2,2 | 71 → 66 | 4,4 → 5,2 | 35 → 35 | 17 → 51 |
| Auf Armlänge | 1,1 → 2,1 | 69 → 67 | 8,5 → 9,6 | 42 → 45 | 41 → 43 |
| Fünf Schuss (vorher = 9ab05c4, 20 Reihen) | 1,8 → >2,4 | 79 → 77 | 6,3 → 7,2 | 36 → 36 | 51 → 52 |

- Werte: Schwarm `dmgMul` 6,6 → 7; Armlänge 9,6 → 8,6 und `bossHp` 1,5 → 1,9. Die Härte kommt aus den Wellen, nicht aus dem Schaden.
- Fünf Schuss: Der Auftraggeber fand den Boss genau richtig und den Weg dorthin zu leicht. Treffer vor dem Boss 2,3 → 4,7 je Flug, am Boss 11,6 → 10,9. Leviathan, Gegnerleben und Schaden sind unverändert; neu sind Wellen, Einflüge und `druck` ohne `boss` (Randgeschütze und Jagd nur bis zum Boss). `hpMul` nicht anheben: Leviathan ruft Drohnen, die es erben. `szenarien.js` nennt für Sondereinsätze jetzt die Treffer vor dem Boss.
- Pilot 4 braucht bei Schwarm und Armlänge >4,8 und >6,4 Versuche. Für schwächere Spieler sind beide Einsätze damit sehr schwer.
- Die Reihen streuen stark (1 bis 7 Versuche). Geschosstempo von Laptop A und Widerstand der Bosse fehlen noch; danach neu messen. Mit 40 % Widerstand gegen Feuer reicht für Goliath vermutlich weniger Leben.

## 21. Geschosstempo, Lenkgeschosse und der geeichte Pilot (24.12.2026)

Anlass: Mission 7 bis 10 waren mit der voll ausgebauten Aegis zu leicht. Vorgabe: schnellere und wendigere Geschosse der Gegner, Mission 7 entschärfen. Schaden je Treffer und
`SP.IMPACT.cap` folgen in einem eigenen Schritt und sind hier unverändert.

### 21.1 Pilot 6, geeicht an neun echten Flügen

Neun aufgezeichnete Flüge in Mission 7 bis 9 mit voll ausgebautem Schiff, alle gewonnen. `bal.html?m=echt&pilot=6` fliegt sie mit derselben Ausrüstung nach (Daten in `tools/balance/bal.js`, gemessen auf dem
Stand, auf dem sie geflogen wurden):

| | echt | Pilot 6, Reihen 1–6 | Reihen 7–12 |
|---|---|---|---|
| Treffer je Minute | 4,5 | 4,8 | 5,0 |
| Verlust je Minute (Hülle + Schild) | 570 | 569 | 591 |
| geschafft | 9 von 9 | 53 von 54 | 54 von 54 |

Im Mittel passt er, je Flug nicht immer: Janus trifft ihn zu oft (8,9 statt 4,5 je Minute), die Matriarchin zu selten (3,1 statt 7,0), und er bewegt sich weniger. Pilot 4 bleibt als schwächerer, Pilot 5 als am ersten
Szenario geeichter Spieler. `bal.html?m=stand` misst Versuche je Mission mit der aufgezeichneten Ausrüstung ohne Einkauf und drosselt vor dem Flug (`&drossel=0`: nicht).

### 21.2 Geänderte Werte

| Wert | alt → neu | Grund |
|---|---|---|
| `SP.ENEMY_SHOT_SPEED` | 1,595 → 1,675 | + 5 % für alle Geschosse, auch die langsamen Flächenmuster |
| `SP.FOE.tempo` M3 / 4 / 5 / 6 / 7 / ab M8 | 1,09 / 1,10 / 1,12 / 1,14 / 1,14 / 1,14 → 1,142 / 1,152 / 1,173 / 1,194 / 1,194 / 1,249 | zusammen + 10 % in M3 bis M7, + 15 % ab M8 (Selbsttest rechnet nach) |
| `SP.ARMS.lenk` | Drehung 0,75 → 1,1 rad/s, Dauer 1,5 → 1,9 s, Kurs steht ab 170 Einheiten Abstand (neu) | wendiger, aber auch vom trägsten Schiff abzuschütteln |
| lenkende Waffen ab M5 (`SP.ARMS.lenk.waffen`) | neu: explosiv, photon, napalm, supernova, photonenbombe, frostkugel, elektroschuss, funkenhagel, thermopuls | nur Waffen mit ein oder zwei Geschossen je Salve |
| M6 `druck` | 4,5 / 4,8 → 5 / 5,5 s | Ausgleich für das Tempo |
| M7 `bossDmg` | 0,42 → 0,28 (zuerst 0,34) | Mission 7 war zu schwer; mit 0,34 schafft Pilot 4 sie passend ausgerüstet in 6 von 8 Reihen nicht. Werte mit 0,28 am Ende von 21 |
| M10 `druck`, Etappe 1 | 5,5 / 8 → 5 / 7 s, 8 → 7 s | Mission 10 war zu leicht |
| M10 Wächter | 11 000 / 12 500 → 12 500 / 14 000 | fielen zu schnell |

Wieder verworfen: mehr Leben für die Wächter in Mission 7 bis 9, dichterer Druck in Mission 9 und mehr Vorhalt. Mit diesen Werten stieg Mission 8 in der Kampagne von 5,6 auf 7,3 Versuche. Dichter Druck (alle 2,4 bis 3 s)
traf das voll ausgebaute Schiff kaum, Pilot 4 dagegen stark (Mission 8 3,0 → 6,1, vor Paket 3 gemessen).

### 21.3 Messung

Vorher = `main`, nachher = derselbe Stand mit den Werten aus 21.2. Kampagne auf `8afbdee` (vor den zusätzlichen Gegnern aus Abschnitt 20), Szenarien auf `9ab05c4` (mit ihnen). „>" = mindestens eine Reihe nicht geschafft.

Kampagne, höchstens acht Versuche (nicht geschafft zählt als 9), Versuche M1 bis M10:

| Pilot | Reihen | vorher | nachher |
|---|---|---|---|
| 4 | 12 | 2,0 / 1,0 / 1,7 / 1,7 / 1,3 / 3,2 / >7,1 / >6,0 / 2,8 / 1,6 | 2,1 / 1,1 / 1,6 / 1,8 / 1,2 / 3,6 / >5,8 / >6,1 / 2,8 / 2,4 |
| 1 (schwach) | 8 | 2,8 / 1,6 / 2,5 / 1,3 / 3,1 / 6,4 / >4,3 / 4,1 / >5,9 / 2,8 | 2,5 / 1,5 / 2,3 / 2,0 / 3,0 / 5,4 / 3,0 / 2,5 / >6,0 / >3,3 |

In Mission 7 scheitert Pilot 4 noch in 1 von 12 Reihen endgültig, vorher in 6.

Szenarien, acht Reihen, Versuche knapp / passend / stark:

| Mission | Pilot 4 vorher | nachher | Pilot 6 vorher | nachher |
|---|---|---|---|---|
| 1 | 4,5 / 2,9 / 1,5 | 5,1 / 3,6 / 1,9 | | |
| 2 | 3,6 / 2,6 / 1,3 | 3,4 / 2,1 / 1,4 | | |
| 3 | 4,8 / 1,6 / 1,3 | 5,1 / 1,6 / 1,5 | | |
| 4 | 3,9 / 1,9 / 1,4 | 4,6 / 2,0 / 1,4 | | |
| 5 | >5,9 / 1,0 / 1,4 | 5,4 / 1,1 / 1,3 | | |
| 6 | >6,0 / 2,9 / 3,1 | >6,1 / 3,8 / 2,6 | | |
| 7 | >7 / >6,5 / >5,9 | >7 / >6,1 / >6,0 | >7 / >4,4 / >4,4 | >7 / >3,4 / >4,1 |
| 8 | >7 / >5,4 / 2,4 | >7 / >7 / 3,0 | >5,8 / 2,1 / 1,6 | >4,8 / 2,4 / 1,3 |
| 9 | >4,0 / 2,1 / 1,6 | >3,6 / 3,4 / 1,9 | 1,4 / 1,8 / 1,1 | 2,1 / 2,9 / 1,3 |
| 10 | >4,5 / 1,9 / >4,5 | >5,0 / 2,6 / >4,5 | >4,1 / 2,1 / 2,8 | >4,9 / 2,1 / 3,1 |

Acht Reihen streuen um etwa einen Versuch. Mission 1 bis 6 werden im Mittel um 0,1 Versuche schwerer. Mission 8 mit passender Ausrüstung bleibt für Pilot 4 auch mit altem Tempo bei „nie" (>7) und ohne die neuen Lenkgeschosse bei >6,1: Sie war schon vorher zu schwer.

Mission 7 mit weniger Bossschaden, passend / stark: 0,28 → Pilot 4 >5,5 / >4,8, Pilot 6 2,5 / >3,4; 0,22 → Pilot 4 4,1 / >3,8. Knapp bleibt überall „nie".

### 21.4 Vorabmessung zum Schaden (überholt, nur als Richtung)

Vor Paket 3 und den kürzeren Vorwarnzeiten, mit dichterem Druck, acht Reihen, voll ausgebaute Aegis: `dmgMul` M7 10 → 12,5: 1,4 → 2,3 Versuche; M8 12,4 → 20: 1,0 → 1,5, → 24: 2,3; M9 21 → 24: 1,3 → 1,4.

### 21.5 Treffergrenze und Schaden, zweiter Schritt (25.12.2026)

Ausgangswerte aus 21.2, dazu Mission 7 mit `bossDmg` 0,28 statt 0,34. Eingebaut sind nur die allgemeinen Teile. Die Feinabstimmung der damaligen Missionen 7 bis 10 wurde abgebrochen, weil die Kampagne umgebaut wird; die Messreihen stehen hier als Anhalt.

| Wert | alt → neu | Grund |
|---|---|---|
| Treffergrenze | gilt für den ganzen Verlust, auch mit dem Schildfaktor der Strahlen | vorher nahm ein Strahl bis 45 % statt 30 % |
| `SP.IMPACT.capSpaet` (neu), Stufe 7 / 8 / 9 / ab 10 | überall 0,30, Wirkung wie `cap` | Stellschraube für die neue Kampagne; höchstens 0,45 (Selbsttest) |
| `reihe()` in `js/game/bosses-end.js` | fester Faktor 1,65 → wirkliches Tempo (`sys.grundTempo`) | Reihen kamen ab Mission 8 rund 20 % früher an als angegeben |

Schaden und Bosswerte bleiben. Proben, Versuche knapp / passend / stark, acht Reihen:

| Stand | M9 Pilot 4 | M9 Pilot 6 | M10 Pilot 4 | M10 Pilot 6 |
|---|---|---|---|---|
| vorher | >3,6 / 3,4 / 1,9 | 2,1 / 2,9 / 1,3 | >5,0 / 2,6 / >4,5 | >4,9 / 2,1 / 3,1 |
| Grenze nach dem Schildfaktor, überall 0,3 | >2,9 / 2,8 / 1,3 | 1,8 / 2,5 / 1,3 | >4,6 / 2,6 / 3,4 | >4,9 / 2,1 / 3,1 |
| Grenze 0,35 / 0,4 | >5,3 / 3,0 / 2,0 | 2,1 / 2,8 / 1,3 | >5,1 / 2,6 / >4,5 | >4,8 / 2,1 / 3,0 |
| Grenze 0,4 / 0,45 | >5,8 / 3,5 / 2,3 | 3,0 / 3,0 / 1,4 | >5,3 / 2,6 / >4,5 | >5,4 / 2,1 / 3,0 |
| dazu `dmgMul` 24 / 26 | >6,3 / >4,1 / 2,3 | 3,0 / 3,0 / 1,5 | >5,8 / 2,8 / >5,0 | >6,4 / 2,4 / >3,8 |
| dazu `dmgMul` 27 / 26, Kronos `bossDmg` 0,32 | >6,5 / >4,8 / 2,4 | 3,0 / 3,3 / 1,5 | >5,8 / 2,9 / >5,1 | >6,8 / 3,0 / >4,9 |
| Grenze 0,4, Kronos `bossDmg` 0,30 | | | >5,3 / 2,6 / >4,5 | >5,9 / 2,1 / 3,5 |
| Grenze 0,4, Kronos-Strahl 36 statt 24 | | | >5,3 / 2,6 / >4,5 | >6,6 / 2,3 / >3,6 |
| Grenze 0,33 / 0,4, Kronos-Strahl 30 | >3,3 / 2,9 / 1,4 | 2,1 / 2,8 / 1,3 | >5,3 / 2,6 / >4,5 | >5,6 / 2,1 / 3,0 |

Mehr Schaden trifft vor allem schwach ausgerüstete Schiffe, das gut ausgerüstete kaum. Die Umstellung der Reihen allein änderte nichts Messbares (höchstens 0,2 Versuche).
Mission 8, Grenze 0,3: Pilot 4 >7 / >7 / 3,0 → >7 / >6,8 / 2,5, Pilot 6 >4,8 / 2,4 / 1,3 → >4,6 / 2,0 / 1,0. Mit 0,35 wurde sie nicht leichter und nicht nennenswert schwerer; sie bleibt bei 0,30.

### 21.6 Offen

- Mission 8 passend: geeichter Pilot im Ziel, Pilot 4 fast nie. `bossDmg` 0,45 statt 0,55 brachte ihm nur >6,1 (Stand aus 21.3).
- Kernschmelze (Stufe 7, + 10 % Tempo), Prüfpilot über den kühlen Weg, acht Flüge: weiter 8 von 8 Siege, Rest am Kern 52 bis 55 % → 33 bis 42 %; über den heißen Weg unverändert 84 %.
- Endlosmodus: Geschosse des Grundtempos 185 kommen ab Stufe 3 über die Grenze `steig.schuss.pxMax` 340 und werden dort gekappt; das ist so gewollt. Die Treffergrenze richtet sich auch dort nach der Stufe.

## 22. Treffer mit Folgen: Schild, Bossschaden, Wächter (25.12.2026)

Anlass: zwei Flüge des Auftraggebers in den Sondereinsätzen „Auf Armlänge" und „Fünf Schuss", beide im ersten Versuch gewonnen, Urteil „zu leicht", Treffer „nicht wirklich gemerkt". Die Trefferzahl lag im Ziel
(6,3 und 7,4 je Minute), der tiefste Stand nicht (56 und 67 % statt 5 bis 40 %): Der Schild lud im Flug 94 % dessen nach, was er verlor (1 098 von 1 162 und 1 069 von 1 139, später gegen Arachne 379 von 406).
Zwischen zwei Treffern lagen im Mittel 8 bis 9,5 s; ein mittlerer Treffer (54 und 98) war nach 2,6 s Pause in 3,5 bis 4,5 s wieder geladen.

Gemessen mit `tools/balance/szenarien.ps1 -query "?m=szpilot&pilot=6&seeds=1,2,3,4&…"` (Pilot 6, vier Reihen, Stufe 1 bis 6 und die drei Sondereinsätze). Vier Reihen streuen um etwa einen halben Versuch. Der Pilot
wird gebündelter getroffen als der Auftraggeber: Bei ihm ist der Schild fast nie voll, deshalb sinkt sein nachgeladener Anteil weniger, als die Zahlen des Auftraggebers erwarten lassen.

### 22.1 Schild: Ladepause und Aufladung

| Wert | alt → neu |
|---|---|
| `SP.SHIELD_DELAY` (Pause nach jedem Treffer, jeder weitere beginnt sie neu) | 2,6 → 4,2 s |
| `SP.SHIELD_RATE` (neu: Faktor auf die Aufladung aller Schiffe, wirkt in `SP.shipStats`, Anzeige stimmt) | 1 → 0,7 |
| `SP.SHIELD_DELAY_MIN` (kürzeste Pause, auch mit zwei Schnellladern) | 0,8 → 2 s |

Die Regel selbst ist unverändert: Ein Treffer setzt die Pause, danach lädt der Schild gleichmäßig, solange Energie da ist. Schnelllader (− 0,9 s, + 8,5/s vor dem Faktor) und das Attribut wirken wie bisher. Ein Treffer
von 30 % des Schilds ist ohne Geräte jetzt nach 6,3 bis 8,5 s ausgeglichen (vorher 4,1 bis 5,6 s), ein leerer Schild nach 11 bis 19 s (vorher 8 bis 13 s); ein Selbsttest hält beides fest.

Einzeln geprobt am kleinen Satz (zwölf Szenarien: passend 1 bis 6, stark 3 bis 5, drei Einsätze), Mittel der Versuche und des tiefsten Stands: Ausgang 1,36 und 35 % · nur Pause 4,5 s: 1,56 und 31 % · nur Aufladung × 0,6:
1,46 und 32 % · Pause 4 s und × 0,7: 1,60 und 31 %. Am halben Satz: Pause 5 s und × 0,6 1,38 statt 1,00 Versuche, tiefster Stand 31 statt 39 %; Pause 3,5 s, × 0,75 und 3 s Zuschlag, wenn der Schild bricht: 1,22 und 35 %
(kein Vorteil gegenüber der einfachen Regel, verworfen). Gewählt ist die vorsichtige Mitte, weil die neue Zusammenstoß-Regel noch dazukommt.

Vorher → nachher mit den alten Szenario-Ausrüstungen (vor `GELDKURVE.md` und den Trefferwirkungen aus 23; das Bild mit den neuen steht in 22.6), Pilot 6, Reihen 1 bis 4
(tiefster Stand, geladen und Hülle aus dem siegreichen Durchgang):

| Szenario | Versuche | tiefster Stand % | Schild geladen je Flug | davon am verlorenen Schild % | Hülle verloren |
|---|---|---|---|---|---|
| m1-knapp | 1,3 → 1,3 | 71 → 49 | 298 → 261 | 100 → 91 | 0 → 14 |
| m1-passend | 1,0 → 1,5 | 35 → 36 | 238 → 171 | 87 → 87 | 30 → 29 |
| m1-stark | 1,0 → 1,0 | 60 → 53 | 167 → 139 | 92 → 81 | 3 → 13 |
| m2-knapp | 1,3 → 2,0 | 32 → 31 | 443 → 369 | 101 → 94 | 46 → 76 |
| m2-passend | 1,0 → 1,0 | 34 → 17 | 459 → 405 | 94 → 90 | 43 → 79 |
| m2-stark | 1,0 → 1,0 | 71 → 69 | 221 → 202 | 98 → 90 | 0 → 0 |
| m3-knapp | 4,3 → 5,3 | 5 → 22 | 464 → 300 | 66 → 48 | 152 → 102 |
| m3-passend | 1,0 → 1,3 | 34 → 37 | 361 → 308 | 81 → 74 | 62 → 57 |
| m3-stark | 1,0 → 1,0 | 45 → 37 | 338 → 279 | 81 → 76 | 130 → 167 |
| m4-knapp | 2,3 → 4,5 | 8 → 25 | 1 422 → 986 | 94 → 83 | 233 → 236 |
| m4-passend | 1,0 → 1,8 | 25 → 24 | 699 → 611 | 83 → 78 | 77 → 96 |
| m4-stark | 1,0 → 1,0 | 63 → 54 | 620 → 497 | 85 → 71 | 4 → 23 |
| m5-knapp | 3,8 → 4,0 | 25 → 20 | 1 260 → 1 066 | 95 → 93 | 421 → 471 |
| m5-passend | 1,3 → 1,3 | 28 → 22 | 932 → 794 | 86 → 80 | 176 → 254 |
| m5-stark | 1,0 → 1,5 | 36 → 33 | 1 073 → 977 | 96 → 89 | 143 → 190 |
| m6-knapp | 4,8 → 4,8 | 26 → 19 | 3 230 → 2 893 | 84 → 77 | 114 → 173 |
| m6-passend | 3,0 → 3,3 | 21 → 20 | 1 218 → 1 000 | 78 → 67 | 511 → 515 |
| m6-stark | 3,0 → 3,3 | 22 → 21 | 1 034 → 623 | 68 → 53 | 293 → 360 |
| Fünf Schuss | 2,5 → 2,5 | 41 → 32 | 484 → 438 | 81 → 77 | 56 → 80 |
| Der Schwarm | 1,0 → 1,0 | 24 → 13 | 321 → 282 | 92 → 86 | 59 → 79 |
| Auf Armlänge | 1,5 → 2,0 | 41 → 37 | 1 445 → 1 234 | 94 → 88 | 200 → 262 |

- Im Mittel 1,86 → 2,21 Versuche. Passend ausgerüstet liegt der tiefste Stand überall im Ziel (17 bis 37 %), stark ausgerüstet in Mission 1, 2 und 4 noch darüber (53 bis 69 %).
- Mission 1 bis 3 passend: 1,0 / 1,0 / 1,0 → 1,5 / 1,0 / 1,3 Versuche (Ziel 1 bis 2). Am meisten trifft es knappe Ausrüstungen: Mission 4 von 2,3 auf 4,5 (Ziel 3 bis 5), Mission 3 von 4,3 auf 5,3 (Ziel 2 bis 3, schon vorher darüber).
- Mission 4 und 5 passend bleiben mit 1,8 und 1,3 unter dem Ziel von 2 bis 3; Mission 6 liegt mit 3,3 darüber. Das sind Werte der einzelnen Missionen und der Ausrüstungen, kein allgemeiner Regler gleicht beides aus.
- Endlosmodus, Etappe 3 (`?m=endlos`, neu: fliegt eine Etappe frei mit der Ausrüstung eines Szenarios), sechs Reihen, m3-knapp, m3-passend und m4-passend, „mit Schiff" (Gefahr 3,0) und „von null" (Gefahr 1,7): vorher und nachher
  36 von 36 Etappen geschafft, tiefster Stand im Mittel 82 → 80 % (m3-knapp, mit Schiff), sonst gleich. Der Pilot wird dort kaum getroffen (0,3 bis 1,5 je Minute); die Etappe ist für ihn viel leichter als für den Auftraggeber.
- Kernschmelze (Stufe 7): Der Prüfpilot des Selbsttests kommt über den kühlen Weg noch mit 17 % Rest am Kern an (vorher 33 bis 42 %), weil die Hitzewellen jeden treffen und der Schild dazwischen weniger nachlädt. Der Test
  „alles abschießen bringt mehrere Hitzewellen" zählt jetzt wie sein Nachbar auch den Tod vor dem Kern. Die Hitzewellen dort brauchen einen neuen Wert.

### 22.2 Leviathan in Mission 3 schlägt etwas härter zu

Anlass: Mit der Phantom und ausgebauten, aber gewöhnlichen Waffen war der Endgegner von Mission 3 „etwas zu leicht“; mit der Vanguard war die Mission „ganz in Ordnung“. `bossDmg` 0,38 → 0,40 (+ 5 %), Leben und Weg
dorthin unverändert. Der Richtwert war 10 bis 15 %; die Hälfte davon bringt schon der Schild: Die Phantom lädt im Flug 35 bis 40 % weniger nach (562 → 352 und 640 → 412) und braucht allein dadurch einen Versuch mehr.
Pilot 6, Reihen 1 bis 4, neue Ausrüstungen, Versuche und tiefster Stand im Bosskampf:

| Szenario | alter Schild, 0,38 | neuer Schild, 0,38 | dazu 0,40 (gültig) | geprobt: 0,42 |
|---|---|---|---|---|
| m3-knapp (Phantom, Stufe 3) | 2,8 und 39 % | 3,8 und 27 % | 3,8 und 12 % | 3,8 und 30 % |
| m3-passend (Hedgehog) | 1,0 und 39 % | 1,0 und 40 % | 1,3 und 19 % | 1,0 und 12 % |
| m3-stark (Phantom, Feuerrate + 4 bis 5) | 1,5 und 24 % | 2,8 und 25 % | 3,3 und 16 % | 2,5 und 14 % |

Zwischen 0,38 und 0,42 ändern sich die Versuche nicht messbar (vier Reihen streuen um einen halben Versuch), der Kampf wird aber enger. Mit den alten Ausrüstungen brauchte die knappe Vanguard 4,3 Versuche, mit dem neuen
Schild 5,3, mit 0,42 dazu 5,5 und schaffte mit 0,44 eine von vier Reihen nicht mehr. Eine Vanguard gibt es in den neuen Szenarien für Mission 3 nicht; deshalb der kleine Schritt.

### 22.3 Wächter halten länger

Anlass: Im Flug des Auftraggebers durch Mission 5 fielen die Wächter in 5,8 und 3,7 s, in Mission 4 in 10,5 s (Bosse 41 bis 88 s).

Warum die Panzerung (`zeit: 17`) kaum bremste: Ein Wächter nimmt je Sekunde ein Siebzehntel seines Lebens voll (88 und 106 je Sekunde), vom Rest zählte ein Zehntel. Aus den Kampfzeiten gerechnet kamen im Flug rund 1 500
und 3 300 Schaden je Sekunde an. Ein Zehntel davon ist mehr als der voll gezählte Teil; die Panzerung streckte den Kampf nur von unter einer Sekunde auf vier bis sechs. Mission 7 bis 10 hatten gar keine.

| Wert | alt → neu |
|---|---|
| `SP.BOSS_PANZER.wache` (Anteil des überschüssigen Schadens) | 0,1 → 0,02 |
| `SP.BOSS_PANZER.wacheZeit` (neu: gilt für jeden Wächter ohne eigenes `zeit`, also Mission 7 bis 10) | keine Panzerung → 22 s |
| `zeit` der Wächter in Mission 3 bis 6 | 14 und 17 → 22 s |
| Leben: Gate Guard · Mine Master · Lock Keeper · Brood Mother · Outpost · Gatebreaker | 1 300 → 1 500 · 1 800 → 2 200 · 1 500 → 2 600 · 1 800 → 3 000 · 2 200 → 3 000 · 2 600 → 3 400 |

Wer das 3-, 10- oder 30-Fache dessen anrichtet, was der Wächter voll nimmt, braucht 19, 17 oder 13 s (vorher mit `zeit` 17: 12,5 · 7,9 · 3,8 s). Mehr Leben allein hält vor allem schwache Schiffe auf (schon in 18. so
gemessen): Ein erster Versuch mit dem 1,3- bis 2,5-fachen Leben, Anteil 0,03 und 20 s brachte m6-knapp auf 87 s für beide Wächter. Deshalb trägt die Panzerung die Dauer und das Leben wächst nur mäßig.

Dauer je Wächter, Pilot 6 (Mission 5 und 6: Mittel der beiden): Mission 3 passend 11,9 → 20,2 s, knapp 20 → 27,5 s · Mission 4 11,3 → 20,1 s · Mission 5 passend 10,4 → 19,2 s, knapp 12,5 → 20,4 s ·
Mission 6 passend 12,9 → 19,4 s, knapp 21 → 30 s · Mission 7 bis 10 passend (zwei Reihen) 4,8 bis 8,8 → 19 bis 20 s. Für den Flug des Auftraggebers gerechnet: Lock Keeper 5,8 → etwa 16 s, Brood Mother 3,7 → etwa 14 s.
Der Pilot bringt an Wächtern viel weniger Schaden an als der Auftraggeber (rund 160 statt 1 500 je Sekunde), deshalb liegt er am oberen Rand. In der Zeit ruft der Wächter weiter Verstärkung und schießt.
Mission 2 (Fog Warden, 900, `zeit` 14) ist unverändert: Dort dauerte der Kampf im Flug 22 s.

### 22.4 Gegnerschaden in Mission 4 und 5

Mit den Ausrüstungen aus `GELDKURVE.md` und dem neuen Schild blieben Mission 4 und 5 bei 1,0 Versuchen und einem tiefsten Stand von 42 bis 69 %. `dmgMul` Mission 4 4,2 → 4,8, Mission 5 4,4 → 5,1 (je + 15 %);
die Reihe 3,1 · 4,2 · 4,4 · 5,6 hatte dort ohnehin eine Delle. Wirkung allein (Wächter und Schild schon neu): tiefster Stand m4 passend / stark 69 / 56 → 44 / 43 %, m5 knapp / passend / stark 45 / 42 / 56 → 30 / 24 / 53 %,
Versuche nur m4-knapp 1,5 → 2,0. Ein allgemeiner Faktor je Stufe war geplant, passt aber nicht: Mission 3 und 6 liegen im Ziel oder darüber, Mission 1 bis 3 sollen mit passender Ausrüstung kaum schwerer werden.
Kein Einzeltreffer wird unfair: `SP.IMPACT.cap` begrenzt jeden auf 30 % von Hülle und Schild.

### 22.5 Zielsuchende Waffen

Frage: Bringen sie bei gleichem Aufwand schon etwas weniger Schaden ans Ziel als gerade Waffen? Nein. Nennschaden auf Stufe 1 (Mittel aller Waffen ohne Aufladen): zwei Bausteine 20,9 gegen 48,1, drei 25,5 gegen 52,3,
vier 42,4 gegen 64,7. Zielsuchende treffen aber zu 64 bis 73 %, gerade Waffen beim Piloten zu 10 bis 28 %, beim Auftraggeber zu 29 %. Am Ziel kommt damit bei zwei und drei Bausteinen etwa gleich viel an, bei
vieren die Hälfte mehr. Im Szenario m3-passend machte Hydra Bite 3 bei gleichem Nennschaden 83 % des Schadens, Forge Blow 3 daneben 15 %.

Neu: `SP.SUCH_SCHADEN` 0,85, ein Faktor für jede Waffe mit lenkenden Geschossen (490 Waffen, alle genau − 15 %; `SP.HOMING_DMG` hätte 55 von Hand gebaute wie Hydra Bite nicht erreicht). Strahlen und Flammen, die
sich nur ausrichten, sind unverändert. Wirkung, Pilot 6, vier Reihen: m3-passend Schaden je Sekunde am Ziel 197 → 192, Leviathan 56 → 62 s, Versuche 1,3 → 1,0 (Streuung); „Der Schwarm“ 257 → 242, Boss 34 → 40 s,
tiefster Stand 38 → 13 %, Versuche 2,0 → 2,0. Ein kleiner Schritt: Vierer mit Zielsuche bringen weiter mehr ans Ziel als gerade Vierer (ihr Zuschlag `SP.TRAITS.vierer.such` 1,4 wäre der nächste Regler).

### 22.6 Gesamtbild mit den neuen Ausrüstungen

Pilot 6, Reihen 1 bis 4, Ausrüstungen aus `GELDKURVE.md`, mit den Trefferwirkungen aus 23. Drei Stände: alles alt → nur der neue Schild → dazu Leviathan, Wächter und Gegnerschaden (ohne 22.5; das betrifft nur m3-passend
und den Schwarm). Geladen, Anteil und Wächter: alt → Endstand.

| Szenario | Versuche | tiefster Stand % | Schild geladen je Flug | davon am verlorenen Schild % | beide Wächter s |
|---|---|---|---|---|---|
| m1-knapp | 1,3 → 1,8 → 1,8 | 45 → 37 → 37 | 441 → 390 | 97 → 92 | – |
| m1-passend | 1,0 → 1,0 → 1,0 | 83 → 70 → 70 | 90 → 54 | 78 → 47 | – |
| m1-stark | 1,0 → 1,0 → 1,0 | 84 → 80 → 80 | 73 → 60 | 98 → 81 | – |
| m2-knapp | 1,0 → 1,3 → 1,3 | 47 → 34 → 34 | 532 → 457 | 95 → 86 | 19,0 → 19,1 |
| m2-passend | 1,0 → 1,0 → 1,0 | 50 → 50 → 50 | 303 → 263 | 92 → 75 | 15,8 → 16,2 |
| m2-stark | 1,0 → 1,0 → 1,0 | 57 → 56 → 56 | 270 → 241 | 93 → 84 | 12,7 → 13,6 |
| m3-knapp | 2,8 → 3,8 → 3,8 | 39 → 24 → 12 | 562 → 352 | 81 → 68 | 20,0 → 27,5 |
| m3-passend | 1,0 → 1,0 → 1,3 | 39 → 40 → 19 | 348 → 264 | 69 → 63 | 11,9 → 20,2 |
| m3-stark | 1,5 → 2,8 → 3,3 | 21 → 22 → 16 | 640 → 412 | 88 → 71 | 16,1 → 23,6 |
| m4-knapp | 1,0 → 1,0 → 2,0 | 30 → 19 → 27 | 508 → 511 | 75 → 78 | 11,4 → 19,7 |
| m4-passend | 1,0 → 1,0 → 1,0 | 69 → 69 → 44 | 592 → 645 | 99 → 78 | 11,3 → 20,1 |
| m4-stark | 1,0 → 1,0 → 1,0 | 67 → 56 → 43 | 418 → 373 | 75 → 61 | 11,6 → 20,3 |
| m5-knapp | 1,0 → 1,0 → 1,0 | 61 → 54 → 30 | 685 → 639 | 82 → 64 | 25,0 → 40,7 |
| m5-passend | 1,0 → 1,0 → 1,0 | 49 → 42 → 24 | 727 → 779 | 77 → 65 | 20,8 → 38,3 |
| m5-stark | 1,0 → 1,0 → 1,0 | 57 → 57 → 53 | 575 → 578 | 78 → 71 | 22,5 → 38,4 |
| m6-knapp | >5,3 → >6,3 → >6,3 | 13 → 38 → 15 | 2 806 → 2 006 | 70 → 54 | 41,9 → 59,3 |
| m6-passend | 1,5 → 2,0 → 2,5 | 26 → 23 → 12 | 1 090 → 658 | 75 → 51 | 25,7 → 38,8 |
| m6-stark | 1,3 → 1,3 → 1,8 | 29 → 27 → 16 | 687 → 635 | 65 → 58 | 22,8 → 38,1 |

- Im Mittel 1,43 → 1,68 → 1,84 Versuche, tiefster Stand 48 → 44 → 35 %.
- Sondereinsätze, acht Reihen, alter → neuer Schild: „Fünf Schuss“ 1,4 → 2,0 Versuche (Ziel 2 bis 3), tiefster Stand 23 → 23 %. „Auf Armlänge“ 1,5 → >3,6 (eine von acht Reihen scheitert endgültig), tiefster Stand
  20 → 29 %: Die Glutfaust lebt von ihrer Aufladung (16 je Sekunde) und wird acht- bis neunmal je Minute getroffen. Der Pilot fliegt sie schlechter als der Auftraggeber (vorher 1,5 Versuche, im Flug gewonnen mit
  56 % Rest). Die Werte dieses Einsatzes bleiben stehen, bis die Zusammenstoß-Regel da ist; dann neu messen.
- Endlosmodus, Etappe 3, nach dem Einarbeiten (3,5 % weniger Gegner, Trefferwirkungen), sechs Reihen je Ausrüstung: 36 von 36 Etappen geschafft, tiefster Stand im Mittel 62 bis 98 %. Für den Piloten ist die Etappe
  viel leichter als für den Auftraggeber; ob sie für ihn schaffbar bleibt, zeigt nur sein Flug.

### 22.7 Was ein Kauf bringt

Gerechnet aus den Preisen, gemessen mit den alten Ausrüstungen; das Geld selbst steht in `GELDKURVE.md`. An den Preisen ist hier nichts geändert.

- Waffenstufe: + 20 % Schaden dieser Waffe (`SP.LVL_DMG` 1,2, unverändert). Preis in Grundpreisen der Waffe: 1→2 das 1-Fache, 2→3 das 4-Fache, 3→4 das 17-Fache, 4→5 das 76-Fache, 5→6 das 350-Fache.
- Krit-Schritt: + 4 Punkte für 1 600 × 1,3^n. Die ersten fünf kosten zusammen rund 14 500 und bringen etwa 19 % auf einer Waffe, ohne Hitze: der billigste Schaden je Credit.
- Feuerraten-Schritt: + 15 % für 3 000 × 1,3^n, begrenzt durch Hitze und Energie. Attribute: 500 bis 60 000 je Stufe, die frühen fast geschenkt.
- Zwischen „4 bis 5 Versuche“ und „1 bis 2 Versuche“ lagen in Mission 3 bis 5 Ausrüstungen im Wert von 52 000, 58 000 und 105 000, also das 0,7- bis 1,0-Fache der Einnahmen eines gewonnenen Flugs (Mission 6: das 1,4-Fache).
  35 bis 50 % mehr Kampfkraft machen aus etwa vier Versuchen einen. Die These stimmt: Ein bis zwei verlorene Versuche bezahlen den Sprung. Der Hebel liegt bei Krit, Feuerrate und frühen Attributen, nicht bei `SP.LVL_DMG`.

### 22.8 Offen

- Mission 1, 2, 4 und 5 bleiben mit den neuen Ausrüstungen bei 1,0 bis 2,0 Versuchen (Soll passend 1,5 bis 3 und 2 bis 3). Der tiefste Stand liegt jetzt meist im Ziel; mehr Versuche brauchen mehr Gegnerschaden
  oder knappere Ausrüstungen. Mission 1 bis 3 sind mit Absicht kaum angefasst.
- m3-stark (Phantom) liegt mit 3,3 Versuchen über dem Soll von 1 bis 2, m6-knapp wird nicht geschafft; beide waren es schon vor dem Schild (1,5 und >5,3). Die Phantom trifft der Schild am stärksten.
- Mission 7 bis 10: Die Wächter dauern jetzt 19 bis 20 s statt 5 bis 9 s. Diese Missionen schafft der Pilot mit passender Ausrüstung in zwei Reihen ohnehin nicht (>2 bis >5,5 Versuche, vorher wie nachher).
- Die Zusammenstoß-Regel fehlt noch. Danach Stufe 1 bis 6 neu messen, dazu „Auf Armlänge“ und „Der Schwarm“.

## 23. Spürbare Treffer und Daumentempo (25.12.2026)

Anlass: Treffer am eigenen Schiff waren kaum zu bemerken, und das Schiff flog mit dem Finger schneller als sein Tempo. Schaden je Treffer und `SP.IMPACT.cap` sind hier unverändert.

### 23.1 Treffer

Schwere = verlorener Schild und verlorene Hülle, geteilt durch Hülle + voller Schild. Alle Werte in `SP.IMPACT.treffer` und `SP.IMPACT.ausfall` (`js/data/balance.js`), Ablauf in `js/game/impact.js`.

| Wirkung | ab Schwere | Stärke |
|---|---|---|
| Stoß weg vom Geschoss | 2,5 % | 30 bis 115 Einheiten, voll bei 14 %; nie in ein Hindernis |
| Betäubung | 5 % | 0,15 bis 0,42 s, danach 0,2 s Schutz |
| Waffenausfall | 4,5 % | mit 25 bis 65 % Wahrscheinlichkeit fällt eine Waffe 2 s aus, frühestens alle 7 s |

Stufe 1 und 2 sind milder (Faktor 0,2 und 0,7). Eine Betäubung unter 0,1 s entfällt, in Stufe 1 also jede. Betäubung und andere Sperren laufen über `sys.sperren(Sekunden)`: Es gilt die längste Restzeit, nie die Summe.

Ton, gemessen mit `tools\musik.ps1 -query "treffer=1"` über Dauerfeuer von 20 Schüssen je Sekunde, nur der Bereich ab 350 Hz (Handylautsprecher), 180 ms ab dem Treffer, Schwere 2 / 7 / 14 %. Die Absenkung der übrigen Effekte ist nicht eingerechnet:

| Klang | Abstand zum Feuer alt | neu |
|---|---|---|
| Hülle | −1,2 / −0,9 / −1,5 dB | 4,4 / 7,8 / 10,7 dB |
| Schild | 5,3 / 5,3 / 5,5 dB | 4,8 / 8,0 / 9,3 dB |

Der alte Schildtreffer lag zu 98 % zwischen 1 und 3 kHz, der neue zu 55 bis 69 % zwischen 100 und 300 Hz. Angehört hat ihn dabei niemand.

### 23.2 Daumentempo

`SP.FINGER` 1,25 → 1 (vorher fest im Code), `SP.ZIEHEN` 2,5 → 1,8. Wischer über 200 Einheiten in 0,34 s (`tools/balance/szenarien.ps1 -query "?m=zug"`), Aegis:

| FINGER / ZIEHEN | voll ausgebaut: Spitze, Rückstand, Nachlauf | ohne Ausbau |
|---|---|---|
| 1,25 / 2,5 (alt) | 731/s, 108, 0,14 s | 573/s, 158, 0,33 s |
| 1 / 2,5 | 731/s, 70, 0,08 s | |
| 1 / 2,0 | 585/s, 86, 0,13 s | |
| 1 / 1,8 (neu) | 527/s, 94, 0,16 s | 413/s, 131, 0,34 s |

Der Fingerweg allein senkt die Spitze nicht. Ein Wischer über 40 Einheiten in 0,16 s bleibt mit und ohne Grenze gleich.

Preis: Plötzliche Sprünge spüren die Grenze früher. Ein Sprung über 50 Einheiten kommt in 6 Bildern noch 94 % (Vanguard), 91 % (Aegis) und 100 % (Phantom) so weit wie ohne Grenze. Weite Sprünge dauern länger; gekaufte Wendigkeit
behält ihren Nutzen fast ganz (`?m=wendig`, Sprung über 120 Einheiten, Zeit bis 90 % ohne → mit voller Wendigkeit):

| Schiff ohne Ausbau | ZIEHEN 2,5 | ZIEHEN 1,8 |
|---|---|---|
| Vanguard | 224 → 171 ms (spart 53) | 270 → 223 ms (spart 47) |
| Aegis | 291 → 227 ms (spart 64) | 350 → 293 ms (spart 57) |
| Phantom | 221 → 158 ms (spart 62) | 255 → 197 ms (spart 58) |

Zwei Prüfungen im Selbsttest waren auf 2,5 zugeschnitten und sind geändert: kleine Wege ohne Grenze 50 → 35 Einheiten; Wendigkeit mindestens 25 % weniger Bilder → mindestens 40 ms früher am Ziel (ganze Bilder waren zu grob).

### 23.3 Messung

Alt = `&set=IMPACT.treffer.ab:9,ZIEHEN:2.5`. Der Fingerweg wirkt auf den Piloten nicht. Passende Ausrüstung, Pilot 4, acht Reihen, noch mit Faktor 0,45 in Stufe 1:

| Mission | Versuche | Treffer/min | tiefster Stand im Bosskampf |
|---|---|---|---|
| 1 | 3,6 → 3,8 | 11,0 → 11,1 | 36 → 32 % |
| 2 | 2,1 → 2,5 | 10,9 → 11,3 | 35 → 42 % |
| 3 | 1,6 → 1,4 | 9,0 → 9,6 | 26 → 20 % |
| 5 | 1,1 → 1,0 | 8,5 → 8,3 | 43 → 37 % |

Spiegelbild, voll ausgebaute Aegis (`m10-stark`), Pilot 6, zwölf Reihen: Versuche 2,2 → 2,2; Treffer/min in den Wellen 1,5 → 1,2, am Boss 14,5 → 14,1; tiefster Stand 66 → 71 % und 8 → 14 %; dabei 4,6 Betäubungen und
1,7 Waffenausfälle je Minute. Diese Unterschiede liegen in der Streuung.

Mission 1 und 2 deshalb noch einmal mit 24 Reihen, Versuche passend / stark. Hier zeigte sich, dass acht Reihen zu wenige waren: Mit Faktor 0,45 stand ein Anfänger in Mission 1 klar schlechter da.

| | M1 Pilot 1 | M1 Pilot 4 | M2 Pilot 1 | M2 Pilot 4 |
|---|---|---|---|---|
| alt | 2,0 / 1,3 | 3,1 / 1,8 | 3,0 / 1,9 | 2,3 / 1,2 |
| nur ZIEHEN 1,8, keine Wirkungen | 2,5 / 1,2 | 3,1 / 1,7 | 2,8 / 1,8 | 2,2 / 1,3 |
| nur Wirkungen (Stufe 1: 0,45) | 2,7 / 1,1 | 3,6 / 1,5 | 3,7 / 1,7 | 2,3 / 1,3 |
| beides, Stufe 1: 0,45 | 3,0 / 1,3 | 3,8 / 2,5 | 3,2 / 1,9 | 2,2 / 1,2 |
| beides, Stufe 1: 0,2 ohne Betäubung (gültig) | 2,6 / 1,1 | 3,4 / 1,7 | 3,2 / 1,9 | 2,2 / 1,2 |

Mission 1 im Mittel der vier Fälle: 2,05 → 2,65 → jetzt 2,2 Versuche. Ob ein Mensch die Treffer deutlich genug spürt, zeigt erst der Flug am Handy.

### 23.4 Offen

- Mission 1 bleibt mit passender Ausrüstung zu schwer (Soll 1 bis 2 Versuche), Mission 5 zu leicht (Soll 2 bis 3). Beides war schon vorher so.
- Der Pilot flog am Spiegelbild 34 % der Zeit schneller als das Schiffstempo, jetzt 38 %. Gesenkt ist also die Spitze, nicht dieser Anteil.

## 24. Phantom: Kühlung 17 → 20 (25.12.2026)

Vorgabe: Mit drei Waffen soll man „einigermaßen klarkommen", nicht dauerhaft hitzefrei sein. Verglichen mit der Vanguard (Startschiff) und dem
nächstteureren Falken (56 000).

Im Flug: Zeitrafferpilot 2, volle Feuerrate, je zwei Etappen von Mission 2 und 3, sechs Zufallsreihen. Attribute 3, je ein Generator und Kühler
Stufe 1, wo eine Fassung da ist, Waffenkühler 1. Normal = Laser 3, Streulauf 3, Napalmwerfer 2; heiß = Schmiedeschlag 3, Energieblase 3,
Plasmaschrot 2 (je Feuerrate 2, Krit 1). Die Vanguard trägt nur die ersten beiden.

| Schiff, Kühlung | normal: Hitze/s zu Kühlung, heiß nach | überhitzt M2 / M3 | heiß: Hitze/s zu Kühlung, heiß nach | überhitzt M2 / M3 |
|---|---|---|---|---|
| Vanguard 15 | 17,9 : 19,5, nie | 0 / 0 % | 22,4 : 19,5, 35 s | 1 / 0 % |
| Phantom 17 (vorher) | 32,8 : 26,3, 16 s | 13 / 11 % | 50,8 : 26,3, 4 s | 43 / 42 % |
| **Phantom 20 (jetzt)** | 32,8 : 30,4, 42 s | 4 / 3 % | 50,8 : 30,4, 5 s | 35 / 36 % |
| Phantom 22 | 32,8 : 33,0, nie | 1 / 1 % | 50,8 : 33,0, 6 s | 31 / 28 % |
| Falke 14, volle Kühlerfassung | 28,8 : 36,0, nie | 0 / 0 % | 44,7 : 36,0, 11 s | 10 / 10 % |

Gerechnet über 60 zufällige Dreiergruppen aus Zweier-Fusionen der Stufe 2 mit derselben Ausstattung: Anteil Feuerzeit 81 → 88 % (Vanguard 94,
Falke 97), dauerhaft kühl 23 → 45 % der Gruppen (Falke 78), Dauerschaden/s 353 → 387. Ohne jeden Kühler 43 → 51 %.

- Mit 22 hielten die normalen drei Waffen ewig. 20 lässt Abstand dazu: Sie überhitzen selten, aber sie überhitzen.
- Die kleine Kühlerfassung (25 %) bleibt. Hitze ist weiter die Schwäche der Phantom; heiße Fusionen verlangen Waffenkühler, eine gedrosselte
  Feuerrate oder eine gesenkte Waffenstufe.

## 25. Nach der Zusammenstoß-Regel: Schaden je Mission, Kernschmelze (25.12.2026)

Der Zusammenstoß leert jetzt den Schild (`SP.RAMM`, `js/game/rammen.js`), die Phantom kühlt mit 20. Beides zusammen mit Abschnitt 22 neu
gemessen: `tools\balance\szenarien.ps1`, Pilot 6, vier Reihen je Szenario, die beiden Eichflüge acht. Hebel waren nur Schaden und Bosswerte
je Mission; Schildnachladung (4,2 s, × 0,7), Wächter und die Zusammenstoß-Regel selbst sind unverändert.

### 25.1 Werte

| Mission | vorher | jetzt |
|---|---|---|
| 2 Ion Nebula | `dmgMul` 3,5, Etappe 1 `dmg` 1,25 | 3,1 und 1,1 |
| 3 Zitadelle | `bossDmg` 0,40 | 0,29 (Wellen unverändert `dmgMul` 3,1) |
| 4 Gürtel | `dmgMul` 4,8 | 5,3 |
| 5 Träger | `dmgMul` 5,1 | 5,6 |
| 6 Schlund | `dmgMul` 5,6, Etappe 1 `dmg` 1,4 | 5,2 und 1,25 |
| Auf Armlänge | `dmgMul` 8,6 | 7 |
| Kernschmelze | `dmgMul` 8, `bossDmg` 0,42 | 7 und 0,48 (Boss unverändert 3,36) |

### 25.2 Versuche bis zum Sieg (knapp / passend / stark)

| Mission | Abgabe Abschnitt 22 | zusammengeführt, alte Werte | jetzt |
|---|---|---|---|
| 1 | 1,8 / 1,0 / 1,0 | 2,0 / 1,0 / 1,0 | 2,0 / 1,0 / 1,0 |
| 2 | 1,3 / 1,0 / 1,0 | 1,0 / 1,0 / 1,0 | 1,0 / 1,0 / 1,0 |
| 3 | 3,8 / 1,3 / 3,3 | 4,0 / 1,0 / 3,5 | 3,3 / 1,0 / 1,3 (acht Reihen: 3,4 / 1,0 / 1,8) |
| 4 | 2,0 / 1,0 / 1,0 | 1,8 / 1,0 / 1,0 | 1,5 / 1,5 / 1,0 |
| 5 | 1,0 / 1,0 / 1,0 | 1,3 / 1,0 / 1,0 | 1,3 / 1,3 / 1,0 |
| 6 | > 6,3 / 2,5 / 1,8 | > 7,0 / 2,3 / 2,5 | > 7,0 / 2,3 / 2,5 |
| Fünf Schuss | 1,5 | 1,9 | 1,9 |
| Auf Armlänge | > 4,0 | 2,1 | 1,8 |

Mit dem schwächeren Piloten 4: Mission 2 knapp 4,5 → 3,7 Versuche (24 Reihen), Auf Armlänge 0 → 2 Siege in 6 Reihen.

### 25.3 Was die Proben gezeigt haben

- **Mission 3, Phantom (stark).** Über die Phantom entscheidet der Leviathan, nicht die Wellen: Sie hat im Szenario 259 Leben, seine Treffer
  liegen oft am Deckel von 30 %. Wellen milder, Boss gleich (`dmgMul` 2,6 / 2,2 / 1,9) ließ sie bei 3,3 / 3,0 / 2,8 Versuchen; `bossDmg`
  0,34 brachte 2,3, 0,31 brachte 2,5, 0,28 brachte 1,3. Gewählt 0,29. Das ist milder als vor Abschnitt 22 (0,38), weil der Schild jetzt
  später und langsamer lädt.
- **Mission 6 knapp bleibt ungeschafft.** Die Bulwark des Szenarios hat 125 Hülle und 479 Schild: Ein Zusammenstoß nimmt ihr 79 % des
  Lebens, Strahlen treffen am Deckel. Sie fällt in Etappe 1. Probiert: `dmgMul` 4,9 (> 7 / 1,5 / 2,3), 4,6 mit Etappe 1 auf 1,15
  (> 6 / 1,0 / 2,0), 5,0 mit Etappe 2 auf 0,95 (> 6 / 1,3 / 2,3). Jeder Wert, der ihr hilft, macht „passend“ zum Spaziergang. Das ist eine
  Frage der knappen Ausrüstung, nicht des Missionsschadens.
- **Mission 2 knapp, Pilot 4.** Schaden allein wirkt kaum (12 Reihen: 4,0 Versuche, mit `dmgMul` 3,1 / 2,8 / 2,4: 3,9 / 3,4 / 3,4), ein
  Trefferdeckel von 22 % gar nicht (4,0), halber Hüllenschaden beim Zusammenstoß (`SP.RAMM.mild` 0,25) auch nicht (3,8). Die Vanguard hat
  dort 87 Hülle und 120 Schild; es ist der geleerte Schild, der sie umbringt. Wirksam war allein, in Stufe 1 und 2 den halben Schild
  stehen zu lassen: 4,5 → 3,5 Versuche (24 Reihen), mit dem milderen Schaden 3,3. Das ändert die Zusammenstoß-Regel und ist deshalb nicht
  eingebaut; der Commit, der es wieder herausnimmt, lässt sich zurücknehmen.
- **Auf Armlänge.** Mit Pilot 6 lag der Flug schon durch die Schutzzeit nach dem Zusammenstoß im Ziel (2,1). Pilot 4 gewann nie, mit und
  ohne die neue Regel: Er wird 14-mal je Minute getroffen (Pilot 6: 8), Strahlen der Schützen am Deckel. Mit `dmgMul` 7 gewinnt er 2 von 6,
  Pilot 6 bleibt bei 1,8. `SP.RAMM.mild` greift hier nicht, der Flug zählt als Stufe 3.
- **Mission 4 und 5** sind um ein Zehntel härter, „passend“ braucht 1,5 und 1,3 statt 1,0 Versuche.

### 25.4 Kernschmelze, der kühle Weg

Gemessen mit `?selftest=nur:kern&kernflug=m7-passend:werfer:kalt:600:8:ganz` (acht ganze Flüge; ohne `ganz` nur bis zum Kern). Mit der
Zusammenstoß-Regel und der neuen Ausrüstung des Szenarios: 7 von 8 Siegen, Rest 33 bis 38 %. Größte Posten: Raketen 0,69 bis 1,03 des
Lebens, Rohre 0,68, Wand 0,13. Mit `dmgMul` 7 statt 8, Boss über `bossDmg` gleich gehalten: 8 von 8 Siegen, Rest 44 % (fünfmal), 28 %,
21 % (zweimal).

## 26. Schiffsreihe: Aegis entschärft, vier neue Schiffe, Juggernaut mit sieben Waffen (25.12.2026)

Auftrag: Die Aegis ist zu stark und zu schnell voll ausgebaut; die Preisreihe hat Lücken; darüber soll ein völlig
übertriebenes Schiff mit sechs oder sieben Waffen stehen, das nur als Fernziel bezahlbar ist. Gemessen mit dem neuen Modus
`reihe` (`tools/balance/bal.html?m=reihe`): Jedes Schiff fliegt die Mission mit dem geeichten Piloten 6 (Abschnitt 21), bis sie
geschafft ist – wie im Spiel beginnt ein neuer Versuch in der Etappe, in der der letzte endete. `art=voll`: Attribute am
Höchstwert des Schiffs, jede Fassung mit einem Gerät der Stufe 4, je Platz eine Waffe aus einer festen Liste (Stufe 3, 5 oder
8 nach Mission), Feuerrate gedrosselt wie in den Szenarien. `art=geld`: Der Einkäufer aus dem Modus `schiffe` gibt eine feste
Summe aus, der Schiffspreis geht davon ab. Höchstens sechs Versuche, 7,0 = nicht geschafft. Verlust = verlorene Punkte je
Minute in % von Hülle + Schild.

### 26.1 Vorher

Voller Ausbau, Stand vor den Regeln aus Abschnitt 22 bis 25 (6e07c4d), drei Reihen, Versuche:

| Schiff | M3 | M6 | M9 |
|---|---|---|---|
| Vanguard | 3,7 | 6,7 | 7,0 |
| Stiletto | 1,3 | 6,7 | 7,0 |
| Magpie | 1,3 | 5,0 | 2,7 |
| Hedgehog | 1,0 | 2,3 | 6,3 |
| Phantom | 1,0 | 3,0 | 5,3 |
| Falcon | 1,0 | 2,7 | 3,3 |
| Tandem | 1,0 | 3,3 | 7,0 |
| Salamander | 1,0 | 2,0 | 7,0 |
| Dynamo | 1,0 | 2,0 | 3,7 |
| Bulwark | 1,0 | 1,0 | 2,7 |
| Corsair | 1,0 | 2,3 | 2,7 |
| **Aegis** | **1,0** | **1,0** | **1,0** |

Die Aegis gewann jede Mission im ersten Anlauf, mit halb so viel Verlust wie die Corsair (M9: 83 zu 140 % je Minute) bei
doppeltem Leben (1181 zu 545) und als einziges Schiff mit mehr Kühlung als Hitze (298 zu 287). Gleiches Geld, derselbe
Stand: M3 mit 70 000 – Falcon 1,0, Hedgehog und Phantom 1,3, Stiletto 1,7, Magpie 2,7, Tandem 3,3, Vanguard 4,0; M6 mit
300 000 – Corsair 2,7, Salamander 3,0, Hedgehog und Tandem 3,7, Falcon und Stiletto 4,3, Phantom und Dynamo 5,0, Bulwark 5,3,
Vanguard 6,3, Magpie 7,0. Bei gleichem Geld schlägt kein Schiff alle anderen in jeder Mission. In M9 lässt der Einkäufer
den größten Teil des Geldes liegen und fast alle scheitern: Für späte Missionen taugt dieser Vergleich nicht.

Mit den härteren Treffern aus Abschnitt 22 bis 25 (Stand b81740c), voller Ausbau:

| Schiff | M3 | M6 | M9 | M10 |
|---|---|---|---|---|
| Vanguard / Stiletto / Magpie / Hedgehog / Phantom / Falcon | 4,7 / 2,0 / 3,3 / 1,7 / 2,3 / 1,0 | | | |
| Dynamo | | 1,3 | 4,0 | |
| Bulwark | | 2,3 | 5,7 | |
| Corsair | | 2,3 | 3,1 | 7,0 |
| **Aegis** (170 / 90, Kühlung 28, Schaden 1,3) | | 1,0 | 1,7 | 2,4 |

M9 und M10 der Aegis und M9 der Corsair über neun Reihen, sonst drei. Die neuen Schadensregeln haben der Aegis schon viel
von ihrem Vorsprung genommen: In Mission 9 und 10 liegt sie voll ausgebaut im Zielbereich „stark" (1 bis 2 Versuche) oder
knapp darüber. Gleiches Geld in M6 (612 000, Budget „Passend"): Falcon 4,0, Tandem, Salamander und Corsair 4,3, Dynamo 5,3,
Bulwark 5,7, Phantom 6,0.

### 26.2 Änderungen

| | vorher | jetzt |
|---|---|---|
| Aegis | Hülle 170, Schild 90, Aufladung 11, Kühlung 28, Schaden 1,3, Preis 750 000 | Hülle 115, Schild 55, Aufladung 9, Kühlung 17, Schaden 1,2, Preis 900 000 |
| Aegis voll ausgebaut | Leben 1181, Kühlung 298 : Hitze 287, Dauerschaden der Messwaffen 5219 | Leben 905, Kühlung 232 : Hitze 287, Dauerschaden 3883 |
| Corsair | 120 000 | 180 000 |
| Hangar, Klasse „High" | bis 350 000 (leer) | bis 1 000 000: Sentinel, Banshee, Aegis |
| Waffenplätze | höchstens 5, Kanzel in Eintrag 5 der Belegung | höchstens 7, Kanzel in Eintrag 7; alte Listen mit sechs Einträgen rücken beim Laden um |

Fassungen und Attributgrenze der Aegis bleiben (zwei Schild-, Panzer-, Energie- und Kühlfassungen, Attribute bis 10): Die
Szenarien für Mission 8 bis 10 stecken sie voll, und der lange Ausbau ist ihr Reiz. Schwächer wird, was sie ab Werk mitbringt.
Spielstände laden unverändert; eine vorhandene Aegis ist ab sofort schwächer.

Preisreihe nach `GELDKURVE.md` (Richtwert 40 bis 50 % des Budgets „Passend" der Mission, für die das Schiff gedacht ist):

| Schiff | Preis | Rolle | Waffen | gedacht ab | Leben / Dauerschaden voll ausgebaut |
|---|---|---|---|---|---|
| Stiletto | 12 000 | Scharfschütze | 1 | M1 | 256 |
| Magpie, Hedgehog, Phantom | 20 000 bis 25 000 | Sammler, kleiner Panzer, Abfangjäger | 2 / 2 / 3 | M2 | 296 / 525 / 259 |
| Falcon, Tandem, Salamander, Dynamo, Bulwark | 56 000 bis 98 000 | Mittelklasse | 3 oder 2 bis 3 + Co | M4 | 363 bis 666 |
| Corsair | 180 000 | schweres Kanonenboot, alle Fassungen | 4 + Co | M5 | 545 / 3564 |
| **Sentinel** | 280 000 | Turmplattform: zwei Drehtürme zielen selbst | 4 | M6 | 726 / 2888 |
| **Banshee** | 450 000 | Glasbatterie: fünf Waffen voraus, kaum Leben | 5 | M7 | 395 / 3550 |
| Aegis | 900 000 | Panzerkreuzer | 5 + Co | M8 bis M9 | 905 / 3883 |
| **Seraph** | 1 700 000 | Elitejäger: schnell, härtester Treffer je Waffe | 4 | M10 | 819 / 5612 |
| **Juggernaut** | 7 500 000 | Überschiff: sieben Waffen, zwei davon Drehtürme | 7 | Endlosmodus | 1861 / 9447 |

Die Juggernaut kostet mehr als alle anderen Schiffe zusammen (3,97 Mio) und mehr, als die Geldkurve bis vor Mission 11 an
Budget vorsieht (6,1 Mio, davon ist das meiste Ausrüstung). Erreichbar ist sie mit vier bis fünf Wiederholungen der letzten
Missionen (erster Sieg 1,5 bis 2 Mio, Wiederholung mindestens 85 % davon) oder im Endlosmodus: Ab Stufe 10 bringt eine Etappe
mit eigenem Schiff 0,3 × 1,81 Mio, also etwa 14 Etappen. Sieben Waffen trägt sie mit eigener Erzeugung (`strom` 60: Ertrag
210 bei üblichem Bedarf 211 mit sieben Waffenkühlern der Stufe 4) und der höchsten Kühlung (358 zu 348 Hitze).

### 26.3 Nachher

Voller Ausbau, Versuche (Treffer je Minute; Verlust in % je Minute):

| Schiff | M6 (3 Reihen) | M9 | M10 |
|---|---|---|---|
| Corsair | 2,3 (7,2; 119) | 3,1 (9 Reihen) | 7,0 |
| Sentinel | 1,0 (6,8; 85) | 2,5 (6 Reihen; 4,4; 114) | |
| Banshee | 3,7 (5,3; 131) | 2,3 (9 Reihen; 3,9; 110) | |
| Aegis | 1,0 (6,3; 68) | 1,7 (9 Reihen; 3,7; 90) | 2,9 (9 Reihen; 8,7; 172) |
| Seraph | | 1,5 (6 Reihen; 4,0; 104) | 1,8 (6 Reihen; 7,0; 143) |
| Juggernaut | | 1,2 (6 Reihen; 3,9; 76) | 1,0 (6 Reihen; 5,4; 58) |

- **Aegis vorher → nachher:** M6 1,0 → 1,0 (Verlust 59 → 68 %), M9 1,7 → 1,7 (Treffer 4,2 → 3,7 je Minute, Verlust 93 → 90 %),
  M10 2,4 → 2,9 (Treffer 8,8 → 8,7, Verlust 138 → 172 %). Die Entschärfung zeigt sich erst in Mission 10; in Mission 9 trägt
  der Pilot den Unterschied weg. Stärker gekürzt habe ich nicht, weil Mission 7 bis 10 noch härter werden sollen (Sollwerte
  der Geldkurve) und die Aegis sonst für ihre eigenen Missionen nicht mehr reicht.
- **Juggernaut:** Mission 10 in sechs von sechs Flügen im ersten Anlauf, in 240 s statt 356 s (Aegis). Eine Mission 11 gibt es
  im Spiel noch nicht.
- **Seraph** brauchte mit den ersten Werten (eine Schildfassung, Schaden 1,6) vier Versuche in Mission 10 und war nicht besser
  als die Banshee; mit der zweiten Schildfassung 1,8.
- **Gleiches Geld, M6 mit 612 000:** Sentinel 1,7, Corsair 3,3, Banshee 3,7 (vorher lag das beste Schiff bei 4,0). Die Sentinel
  ist das Schiff für Mission 6, dafür ist sie gedacht; ab Mission 9 liegt sie voll ausgebaut hinter Banshee und Aegis.
- Die Reihen streuen stark (dieselbe Aegis: 1 bis 3 Versuche in M9). Unterschiede unter einem halben Versuch sind Rauschen.

### 26.4 Offen

- **Szenarien** (erledigt, siehe Abschnitt 30): Die Corsair-Szenarien m5-stark, m6-passend und m6-stark rechnen noch mit 120 000 (Neupreis 4 bis 5 % höher, der
  Selbsttest meldet erst ab 8 %); beim nächsten Lauf von `tools\balance\ausruestung.js -schreiben` stimmt es wieder. Die Szenarien
  für Mission 8 bis 10 fliegen die Aegis jetzt mit den schwächeren Werten: neu messen. Die vier neuen Schiffe haben noch kein
  Szenario; die Prüfung „alle Schiffe kommen vor" nimmt sie aus.
- **Fingerabdruck** des Selbsttests und Zeitraffer mit der Aegis ändern sich (`tools/soll.txt` nicht angefasst).
- **Dock:** Schiffe mit mehr als fünf Fassungen bekommen 44 px große Fassungen statt 54 (alle gleich groß, auch die leichten),
  sonst passen sieben am Handy nicht nebeneinander; die Prüfung der Platzierung verlangt bei ihnen 44 statt 48 px. Zwillingsrohre dicht an der Mittelachse (Sentinel, Seraph) rücken jetzt beide gleich weit nach außen; vorher
  rutschte die rechte Fassung nach hinten.

## 27. Tempo, Wirkungen und Wucht (25.12.2026)

Anlass: fünf Flüge des Auftraggebers (Mission 1 bis 3, alle im ersten Versuch) und seine Sätze „Ich fliege etwas zu schnell“ und „Manche
Bossangriffe und Gegner sollten mehr Impact machen“. Spitzentempo in seinen Flügen: 553 bis 617/s (Vanguard), 787 bis 815/s (Phantom).

### 27.1 Tempo beim Ziehen

Nachtrag vom 26.12.2026: `SP.FINGER` 1,3 → 1,43, am selben Tag weiter auf 1,72 (nochmals 20 % mehr), und `SP.ZIEHEN` 1,5 → 1,4 auf Wunsch des Auftraggebers. Finger und Tasten haben damit dasselbe Höchsttempo; nicht neu gemessen.

Nachtrag vom selben Tag: `SP.FINGER` 1 → 1,3 auf Wunsch des Auftraggebers (kürzere Daumenwege). Die Tabellen unten sind noch mit 1 gemessen; das Höchsttempo hängt nur an `SP.ZIEHEN` und bleibt gleich.

`SP.ZIEHEN` 1,8 → 1,5; der Fingerweg (`SP.FINGER` 1) und die Schiffswerte bleiben. Gemessen mit `?m=wendig` und `?m=zug`:

| Schiff ohne Ausbau | Spitze | Sprung 120 bis 90 %, ohne → volle Wendigkeit | Sprung 50 in 6 Bildern, Anteil vom freien Weg |
|---|---|---|---|
| Vanguard | 531 → 443/s | 270 → 223 ms, jetzt 305 → 262 ms | 94 → 84 % |
| Aegis | 414 → 345/s | 350 → 293 ms, jetzt 396 → 343 ms | 91 → 78 % |
| Phantom | 648 → 540/s | 255 → 197 ms, jetzt 281 → 227 ms | 100 → 99 % |

| Wischer 200 in 0,34 s | Rückstand | Nachlauf |
|---|---|---|
| Aegis ohne Ausbau | 131 → 139 | 0,34 → 0,43 s |
| Aegis voll ausgebaut | 94 → 107 | 0,16 → 0,23 s |
| Hedgehog ohne Ausbau | 128 → 137 | 0,33 → 0,39 s |
| Phantom voll ausgebaut | 34 → 48 | 0,00 → 0,01 s |

Ein Wischer über 40 Einheiten in 0,16 s ist mit 1,8 und 1,5 gleich. Gerechnet, nicht am Gerät geprüft: Das langsamste Schiff (Aegis)
schafft in 0,15 s nach der Reaktion rund 28 Einheiten, die kürzeste Strahlansage verlangt 19; Geschosswand (Drift 42/s, Lücke 104) und
Felswand (120 bis 190 Einheiten in 2,7 s) liegen weit unter dem Schiffstempo.

Die Prüfung „kleine Wege ohne Grenze“ im Selbsttest war auf 1,8 zugeschnitten und schlug an. Sie prüft jetzt 28 statt 35 Einheiten: Ein
Sprung von 35 Einheiten in einem einzigen Bild spürt die Grenze seitdem.

Mit `SP.FINGER` 1,3 nachgemessen (`?m=zug&grenzen=1.5,0.825&finger=1,1.3`, Wischer 200 in 0,34 s, zu lesen als 1 → 1,3): Die Spitze bleibt
bei 1,5 (Aegis voll ausgebaut 439/s), der Rückstand auf den Daumen wächst: Aegis voll 107 → 162 Einheiten, Nachlauf 0,23 → 0,36 s; Phantom voll
48 → 93, 0,01 → 0,08 s. Der Daumen verlangt jetzt mehr Weg, als das Schiff im selben Augenblick fliegen darf.

### 27.2 Angriffe mit eigener Wirkung

Werte `js/data/wirkung.js`, welcher Angriff welche Wirkung trägt: `GEGNER.md` 8.5. Überlegungen dahinter:

- **Bestimmte statt alle:** Betäubung und Waffenausfall nach Schwere gibt es seit Abschnitt 20 bei jedem harten Treffer. Neu ist, dass einzelne
  Angriffe ihre Wirkung immer haben und vorher zeigen. Sie sitzen fast alle auf vorhandenen Angriffen.
- **Selten genug:** nie zwei zugleich, 5 s Schutz danach, mindestens 0,6 s unverwundbar. Bei Dauerbeschuss mit allen Angriffen reihum ist das
  Schiff im Selbsttest weniger als die Hälfte der Zeit gestört.
- **Verlangsamt heißt nicht wehrlos:** 60 % Tempo, dafür dauern neue Ansagen 1,5-mal so lang. Damit entkommt das Schiff einer neuen Ansage so gut,
  wie es der Selbsttest der Ansagen verlangt (1,4-faches Tempo, 0,25 s Reaktion); mit 55 % und 1,3 wäre es bei kurzen Ansagen knapp geworden.
- **Zwischengegner** laden nur jede zweite Salve auf, damit man den Unterschied sieht.

### 27.3 Der Moment nach einem harten Treffer

Werte `SP.MOMENT` (`js/data/wirkung.js`), Ton `SCHOCK` (`js/audio.js`). Schwere = Anteil des Treffers an Hülle und Schild zusammen.

| Schwere | Bild | Ton |
|---|---|---|
| ab 3 % | leichtes Wackeln, 2,5 bis 5,5 Einheiten, nach 0,4 s vorbei, beliebig oft | nur der Trefferton |
| ab 12 % oder Angriff mit eigener Wirkung | starkes Wackeln, 7 bis 13 Einheiten | tiefer Schlag, 0,25 s dumpf (bei Betäubung so lange wie sie), in 0,5 s zurück |
| ab 20 % oder schwerer Bossangriff, höchstens alle 30 s und zweimal je Bosskampf | dazu 1,5 s Zeitlupe, tiefstes Tempo 50 % | Schlag, 0,5 s fast Stille, Pfeifen bei 4,7 kHz ab 0,4 s, nach 1,9 s aus |

In Mission 1 löst nur die Bugkanone des Goliath den großen Moment aus. Die Zeitlupe sitzt in `FX.frameDt`, also nur in der Bildschleife: Zeitraffer
und Messungen kennen sie nicht. Das Schiff folgt dem Finger auch darin in echter Zeit, und Wirkungen laufen in echter Zeit ab. Einstellung
`shake` aus: weder Wackeln noch Zeitlupe, der Ton bleibt. „Bewegung reduzieren“ im System: schwaches Wackeln, keine Zeitlupe.
Der alte Ausschlag nach Treffern (`S.shake` 7, wirksam 3,5 Einheiten für 0,3 s) ist entfallen; auf dem Handy war er nicht zu sehen.

### 27.4 Schwierigkeit

Pilot 6, passende Ausrüstung, sechs Reihen, `SP.ZIEHEN` 1,5. „Tiefster Stand“ = Hülle und Schild im Bosskampf.

| Mission | `bossDmg` | Versuche | Treffer je Minute | tiefster Stand |
|---|---|---|---|---|
| 1 Trümmerfeld | 1,2 bleibt | 1,0 → 1,0 | 4,7 → 4,7 | 61 → 61 % |
| 2 Ionennebel | 0,30 → 0,50 | 1,0 → 1,0 | 4,1 → 4,6 | 48 → 19 % |
| 3 Zitadelle | 0,29 → 0,38 | 1,0 → 1,8 | 9,3 → 11,7 | 46 → 24 % |
| 4 Minengürtel | 0,48 → 0,72 | 1,2 → 1,7 | 6,4 → 5,7 | 45 → 48 % |
| 5 Schwarmträger | 0,30 → 0,42 | 1,0 → 1,8 | 4,6 → 5,4 | 58 → 47 % |
| 6 Schlund | bleibt | 2,3 → 2,3 | 6,2 → 6,0 | 58 → 59 % |

- Die Wirkungen allein machten es nicht schwerer (Versuche 1,0 in Mission 1 bis 5): Der Messpilot weicht den angesagten Angriffen meist aus, je
  Mission trafen ihn 0 bis 5 (am häufigsten der Strahl des Leviathan). Ein Mensch wird öfter getroffen. Deshalb kommt die Härte aus `bossDmg`.
- Mission 2 bleibt unter dem Ziel von 1,5 Versuchen. Mehr Bossschaden hilft dort nicht (0,56: 1,0 Versuche, tiefster Stand 36 %), und mehr Schaden
  in den Wellen hatte schwächere Spieler zuletzt zu oft gestoppt (Abschnitt 25). Der Kampf ist jetzt aber knapp statt bequem.
- Der Endlosmodus behält den alten Bossschaden (`bossEndlos`); die Wirkungen gelten dort auch.

**Zusammen mit den Energie-Regeln (Abschnitt 28)**, gleiche Messung, Versuche und tiefster Stand im Bosskampf:

| Mission | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Versuche | 1,0 | 1,5 | 1,3 | 1,7 | 1,0 | 2,0 |
| tiefster Stand | 54 % | 59 % | 17 % | 29 % | 43 % | 47 % |

Keine Mission wurde deutlich schwerer, `bossDmg` bleibt deshalb. Sechs Reihen streuen stark: Mission 5 fiel von 1,8 auf 1,0, Mission 2 stieg von 1,0 auf 1,5.

- **Totalausfall und Wirkungen schließen einander aus:** Der Ausfall beendet eine laufende Wirkung und den großen Moment, in ihm und im Schutz danach
  greift keine neue. Nach einer Betäubung beginnt er frühestens nach 1 s, lahmgelegte Waffen ziehen keinen Strom. Längste Sperre am Stück: 2 s.
- **Mission 1 mit schwachem Pilot (2) und Startausrüstung:** `sim-truemmer` (Reihe 1) verliert jetzt knapp. Über 14 Reihen gewinnt er mit und ohne
  Wirkungen je 10-mal; Reihe 1 kippt also zufällig. Die Bugkanone betäubt trotzdem nur noch 0,35 statt 0,45 s, und nach jeder solchen Betäubung
  ist das Schiff 0,6 s ab ihrem Ende geschützt.

## 28. Energie und Hitze werden spürbar (25.12.2026)

Anlass: Überhitzte Waffen schweigen bis Hitze 50 (vorher 70), und bei Energie 0 fällt das ganze Schiff 2 s aus (`SP.AUSFALL`, `js/game/strom.js`).
In fünf Flügen des Auftraggebers durch Mission 1 bis 3 war davon nichts zu merken: Hitze im Mittel 0,3 bis 3,5, Spitze 9,6; Energie nie unter 80 %.

### 28.1 Werte

| Wert | vorher → jetzt | Wirkung |
|---|---|---|
| `SP.HEAT_RESUME` | 70 → 50 | längere Sperre nach dem Überhitzen |
| `SP.KUEHLUNG` | neu: `kalt` 0,6, `voll` 40 | Kühlung arbeitet kalt mit 60 %, ab Hitze 40 voll. Auslastung 80 % pendelt sich bei Hitze 20 ein, bis 60 % bleibt es bei 0. Was auf Dauer überhitzt, ist unverändert |
| `SP.WCOOL.draw`, `drawPer` | 3,1 → 3,2, 0,8 → 0,9 | Waffenkühler kosten etwas mehr Strom |
| `SP.ENERGY.weaponLvl` | 0,15 → 0,3 | Senken der Waffenstufe spart spürbar Strom |
| `SP.AUSFALL.treffer`, `schutz` | neu: 0,7 s, 0,8 s | höchstens drei Treffer zu je 30 % der Hülle im Ausfall, danach kurz unverwundbar |

Verworfen: `draw` 3,6 mit `drawPer` 1,2 (m3-stark lief schon nach 15 s leer, auch gedrosselt) und `draw` 3,4, `drawPer` 1, `weaponLvl` 0,35
(m3-stark 3,5 statt 2,5 Versuche bei vier Reihen).

### 28.2 Bedarf bei Dauerfeuer (`?m=szstrom`)

Zeit, bis der volle Speicher leer ist, mit gesenkter Feuerrate und mit voller:

| Ausrüstung | gesenkt | voll |
|---|---|---|
| m1 (alle), m2-knapp, m2-passend, m3-knapp | nie | nie |
| m2-stark Phantom | 31 s | 31 s |
| m3-passend Hedgehog, m3-stark Phantom | nie | 28 s, 21 s |
| m4-knapp Falcon, m4-passend Tandem | nie | 22 s, 15 s |
| m5-knapp Salamander, m5-stark Corsair | nie | 13 s, 19 s |
| m6-passend, m6-stark Corsair | nie | 9 s, 12 s |

### 28.3 Schwierigkeit (Pilot 6, vier Reihen, Versuche knapp / passend / stark)

| Mission | `main` | jetzt |
|---|---|---|
| 1 | 2,5 / 1,0 / 1,0 | 1,8 / 1,0 / 1,0 |
| 2 | 1,8 / 1,0 / 1,0 | 1,8 / 1,0 / 1,0 |
| 3 | 2,8 / 1,0 / 2,5 | 3,5 / 1,0 / 3,3 |
| 4 | 2,8 / 1,0 / 1,5 | 2,3 / 1,0 / 1,0 |
| 5 | 1,5 / 1,0 / 1,0 | 1,8 / 1,0 / 1,0 |
| 6 | >7,0 / 2,3 / 1,0 | >7,0 / 2,3 / 2,0 |

m3-stark mit acht Reihen: 2,4 → 2,6. Der Pilot schaltet Waffen ab, sobald die Vorwarnung kommt; dann fällt das Schiff in keiner Mission aus.
Mission 6 knapp liegt nicht an Energie oder Hitze (Bulwark: beides 0 % der Zeit) und ist mit diesen Werten nicht zu beheben.

### 28.4 Wer die Warnung missachtet (`&p6=acht:0&voll=1`, zwei Reihen)

Anteil der Zeit ohne Strom und Versuche, daneben mit denselben Waffen, aber beachteter Warnung (`&voll=1`):

| Ausrüstung | missachtet | beachtet |
|---|---|---|
| m3-stark | 12,6 %, 3,5 | 0 %, 4,0 |
| m4-passend | 11,7 %, 2,5 | 0 %, 1,5 |
| m5-knapp | 20,9 %, 4,5 | 0 %, 1,0 |
| m6-passend | 25,3 %, >6,5 | 0 %, 3,0 |

### 28.5 Leihflugzeuge, Nyx, Endlosmodus

Die drei Leihflugzeuge fallen nie aus, auch nicht bei missachteter Warnung (gemessen mit den etwas teureren verworfenen Werten 3,4/1/0,35);
sie überhitzen dann 15 bis 23 % der Zeit. „Der Schwarm“ (Hornet), acht Reihen: `main` >4,5, jetzt >4,8 Versuche, also schon vorher über dem Ziel 2 bis 3.
Nyx, ebenfalls mit den verworfenen Werten: beachtet 0 % ohne Strom; missachtet 2,5 % (erste Begegnung) und 20,7 % (zweite, dann nicht zu schaffen).
Endlosmodus Etappe 8 mit den jetzigen Werten: m3-passend und m4-passend je 3 von 3 Siegen; der Anteil ohne Strom wird dort nicht ausgegeben.

`sim-guertel` (Aegis mit fünf Waffen ohne Kühler, feuert ohne Rücksicht) siegt nach 623 statt 559 s; die Zeitgrenze der Prüfung steht deshalb auf 700 s.

## 29. Höherer Energieausbau (25.12.2026)

Anlass: Der Auftraggeber hatte an der Phantom nach Mission 3 schon alles ausgereizt (Attribut Energie 6 von 6, Energiegenerator 4 von 4). Ein Schiff
soll länger brauchbar bleiben, das weitere Aufrüsten aber relativ teuer sein.

- **Attribut Energie:** auf jedem Schiff eine Stufe mehr als die anderen Attribute (`SP.ATTR_PLUS`), zum Einsammeln und Kaufen. Vanguard 6, Phantom 7,
  Corsair 9, Aegis 11. Die elfte Stufe kostet 100.000 (Reihe × 1,7 fortgesetzt).
- **Energiegenerator:** Stufe 5 und 6 (`teuer` in `SP.ITEMS`, Höchststufe `SP.gearMax`). Alle anderen Geräte und der Waffenkühler enden bei 4.
- **Funde** heben den Generator höchstens auf Stufe 4. Sonst bekäme man die teuren Stufen ab Mission 5 geschenkt.

| Aufwertung | 1 → 2 | 2 → 3 | 3 → 4 | 4 → 5 | 5 → 6 |
|---|---|---|---|---|---|
| Preis | 2.500 | 4.300 | 7.200 | **16.000** | **36.000** |
| mit Faktor 1,7 wären es | | | | 12.300 | 20.900 |

Beide Stufen zusammen kosten 52.000, knapp weniger als das nächste Schiff nach der Phantom (Falcon 56.000), und sind rund 80 % eines ersten Siegs
in Mission 3 (`GELDKURVE.md`: 65.000).

### 29.1 Ertrag und Bedarf

| Schiff voll ausgebaut | Energie/s vorher → jetzt | Speicher leer nach (Dauerfeuer, volle Feuerrate) |
|---|---|---|
| Vanguard (ohne Generatorfassung) | 28,0 → 29,6 | 17 → 21 s |
| Phantom | 48,8 → 64,8 | 16 s → nie |
| Falcon | 53,6 → 71,2 | 7 → 46 s |
| Tandem | 53,6 → 71,2 | 6 → 26 s |
| Salamander (ohne Generatorfassung) | 49,9 → 52,5 | 4 → 4 s |
| Corsair | 126,0 → 181,2 | 8 s → nie |

Wer nicht ausbaut, lernt die Warnung weiter kennen: Die Szenarien aus 28.2 sind unverändert (m3-stark leer nach 21 s, m5-knapp nach 13 s, m6-passend nach 9 s).
Große Schiffe mit zwei Generatorfassungen sind mit zweimal Stufe 6 (104.000) bei Energie auf der sicheren Seite. Das ist der gekaufte Vorteil.

### 29.2 Schwierigkeit (Pilot 6, vier Reihen, vor dem Einarbeiten von `wucht`)

Dieselben Szenarien, nur Energie geändert. Versuche knapp / passend / stark:

| Mission | wie bisher | Generatoren 4, Attribut voll nach alter Grenze | Generatoren 6, Attribut eine Stufe höher |
|---|---|---|---|
| 3 | 3,5 / 1,0 / 3,3 | 2,8 / 1,0 / 1,8 | 3,3 / 1,0 / 2,3 |
| 4 | 2,3 / 1,0 / 1,0 | 1,8 / 1,0 / 1,3 | 1,0 / 1,3 / 1,5 |
| 5 | 1,8 / 1,0 / 1,0 | 1,3 / 1,0 / 1,0 | 1,8 / 1,0 / 1,0 |
| 6 | >7,0 / 2,3 / 2,0 | >7,0 / 2,8 / 2,0 | >7,0 / 2,3 / 1,8 |

Der Unterschied zwischen Stufe 4 und 6 liegt in der Streuung: In diesen Ausrüstungen reicht Stufe 4 schon fast. Stufe 5 und 6 zahlen sich erst aus,
wenn Waffenstufe, Feuerrate und Waffenkühler weiter steigen, also genau dann, wenn man auf dem kleinen Schiff bleibt.
Missachtete Warnung (`&p6=acht:0&voll=1`, zwei Reihen) mit Generatoren 6: m3-stark, m4-passend und m6-passend fallen nicht mehr aus (vorher 12 bis 25 % der Zeit),
m5-knapp (Salamander, ohne Generatorfassung) weiter 17 % der Zeit.

**Versucht und verworfen:** Vanguard `gen` 2 → 2,5. Drei Selbsttests halten fest, dass sie mit Geräten und Waffenkühlern auf Stufe 4 an ihre Energiegrenze stößt; das soll so bleiben.

**Offen, nicht gebaut:** Vanguard und Salamander haben keine Generatorfassung und gewinnen nur 5 bis 6 %. Für die Vanguard wäre `gen` 2 → 2,5 (28 → 37 Energie/s
voll ausgebaut, Bedarf 36,7) die kleinste Lösung.

## 30. Die Kampagne mit elf Missionen (25.12.2026)

Gemessen mit `?m=k2` (`tools/balance/kampagne2.js`), Pilot 6, Ausrüstung der Szenarien, sechs Reihen, höchstens sieben Niederlagen, mit den Regeln
für Energie, Hitze und Wirkungen (Abschnitte 27 und 28). Schleichflug, Kernschmelze und Echo beherrschte der Pilot nicht; jetzt hält er sich
an ihre Regeln: Er schweigt bei den Riesen, macht Feuerpausen, wenn der Reaktor heiß wird, und fliegt im Echo auf seinen Knoten.

| Mission | Boss | passend: Versuche | Boss s | Sieg s | knapp | stark |
|---|---|---|---|---|---|---|
| 1 Trümmerfeld | Goliath | 1,0 | 43 | 115 | 1,0 | 1,0 |
| 2 Ionennebel | Hydra | 1,0 | 37 | 144 | 1,2 | 1,2 |
| 3 Schlafende Riesen | – | 1,0 | – | 66 | – | – |
| 4 Zitadelle | Leviathan | 1,5 | 38 | 198 | 1,5 | 1,0 |
| 5 Leihflug | Fenris (Kettenhund: `bossHp` 0,54, `bossDmg` 0,8; tiefster Stand 67 statt 41 %) | 1,0 | 54 | 149 | – | – |
| 6 Minengürtel | Arachne (Nyx als Zwischengegner) | 2,5 | 60 | 264 | 3,5 | 1,5 |
| 7 Kernschmelze | Janus | 1,7 | 69 | 183 | 1,8 | 2,2 |
| 8 Schlund | Erebos | 1,3 | 55 | 244 | 4,2 | 1,8 |
| 9 Spiegelbild | das eigene Schiff, dann Narziss | 2,2 | 60 | 150 | 3,5 | 3,2 |
| 10 Echo | Matriarchin | 1,8 | 67 | 128 | 2,5 | 2,0 |
| 11 Herzwerk | Kronos | 1,3 | 48 | 233 | 2,8 | 2,0 |

Alle Werte vom selben Stand, nach dem Angleichen der Waffen (Abschnitt 31) und mit den Änderungen aus Abschnitt 32. Mission 8 und 11 sind mit passender
Ausrüstung jetzt eher leicht; vor den neuen Waffen brauchten sie je 2,1 Versuche. Die einzelnen Zahlen in den Punkten unten stammen aus der Zeit davor.

- **Bossschaden:** Die Anhebung aus 27.4 ist in die umgebauten Missionen übernommen: Zitadelle 0,42 → 0,46, Minengürtel 0,42 → 0,68, Schlund
  0,37 → 0,5. Mit dem vollen Faktor 1,31 brauchte die Zitadelle 3,3 Versuche. Der Endlosmodus behält die alten Werte (`bossEndlos`).
- **Leihflug** bleibt bei 1,0, auch mit Bossschaden 1,35 (vorher 0,6) und einem Drittel mehr Schaden (5,6 statt 4,2): Der Pilot trifft mit den
  Aufladewaffen fast perfekt und wird nur zweimal je Minute getroffen. Mit 7,2 änderte sich daran nichts. Ein Mensch wird in der fremden Maschine
  öfter getroffen, deshalb bleibt es bei 5,6 (Schätzung).
- **Verstärkung ab Mission 7:** schon ab der zweiten statt der dritten Niederlage in derselben Etappe, je +20 %, höchstens +100 %, auch auf den
  Schaden (`SP.RUN.hilfe.spaet`). Sie hilft gezielt schwachen Schiffen; wer passend ausgerüstet ist, braucht sie selten.
- **Spiegelbild, Ursache der Niederlagen:** Das Leben des Bilds und aller Wellen folgte dem eigenen Dauerschaden, der erlittene Schaden aber nicht
  der eigenen Hülle. Die Banshee (5673 Schaden/s, 395 Leben) traf also auf zähere Gegner als die Aegis (4689, 900) und verlor 28 von 28 Flügen,
  fast alle schon auf dem Weg. Die Verstärkung hob sich beim Schaden selbst auf, weil auch sie die Gegner zäher machte. Jetzt gilt: Das Bild ist
  so zäh wie das eigene Schiff (`SP.SPIEGEL.zaeh`), und die Verstärkung zählt nicht mit. Gegenprobe mit anderen Schiffen: Sentinel aus Mission 8
  4,5, Corsair 2,5, Seraph 3,3 Versuche.
- **Gelände streifen** kostete spät so viel wie ein Treffer des Bosses und war in Mission 9 und 11 bis zu ein Drittel des Schadens. Dort zählt es
  jetzt zu 60 % (Feld `wand`).
- **Schlund:** Der Sentinel ist langsam und groß und wird fast doppelt so oft getroffen wie die Corsair (5,8 statt 3,6 je Minute). Etappe 2 und 3
  sind milder (0,72 und 0,95 statt 0,82 und 1,1), der Gatebreaker hat 5000 statt 7000 Leben, eine schwächere Waffe und ruft seltener.
- **Echo:** Der Durchgang beim Boss dauert 19 statt 25 s, der Boss hat 52 000 statt 64 000 Leben: 68 statt 84 s. Zwei Durchgänge und die Rückblenden
  sind fest, darunter geht es nur mit noch kürzeren Durchgängen.
- **Eigene Aegis des Auftraggebers** (`m11-stark`): 4,0 Versuche, Bosskampf 87 statt 98 s (Kronos mit Leben 0,78). Ihre Drohnenwaffen kommen auf
  2713 Schaden/s, die passende Ausrüstung auf 9422; mit passender dauert derselbe Kampf 48 s.
- **Nyx in Mission 8** (Schalter `schlundBoss: 'nyx'`): 3,3 Versuche, Bosskampf 63 s, mit Leben 2,6 und Bossschaden 0,6 (vor den milderen Etappen gemessen). Mit den ersten Werten
  (3,2 und 1,2) war er nicht zu schaffen.
- Sechs Reihen streuen um einen halben bis ganzen Versuch. Unterschiede darunter sind Rauschen.
- **Szenarien:** Die Ausrüstungen für alle Missionen sind neu gerechnet, der Corsair-Preis (180 000) ist damit berichtigt. Sentinel, Banshee
  und Seraph kommen vor, der Juggernaut ist in der Kampagne nicht bezahlbar. Der Salamander fehlt, der Rechner kaufte ihn nie. Mission 5 hat
  keine Ausrüstung (Leihflugzeug).

## 31. Waffen angeglichen, Stoffe mit eigenem Verhalten (25.12.2026)

Überholt, was Fusionen und `SP.TRAITS` betrifft: Seit dem 26.12.2026 gilt Abschnitt 38.

Gemessen im Schießstand mit allen 1563 Waffen: Stufe 1 und 7, je 12 s, fünf Aufbauten (Einzelziel fern und nah, Ziel zur Seite, 20 Ziele im Raster, 20 sterbliche
Ziele). „Stärke“ = Einzelziel, Raster und Abschüsse zusammen, bezogen auf die Mitte aller Waffen mit gleich vielen Bausteinen. „Vorher“ = `main` vor diesem
Zweig, beide Male ohne Hitzegrenze. Die Ziele stehen still: Suchende Waffen sehen hier schwächer aus als im Flug.

### 31.1 Vorher und nachher (Stufe 1)

| | vorher | jetzt |
|---|---|---|
| klar schwach (Stärke unter 0,5) | 214 (13,7 %) | 107 (6,8 %) |
| klar zu stark (Stärke über 2) | 158 (10,1 %) | 49 (3,1 %) |
| Fusion schwächer als eine eigene Zutat gleicher Form | 79 | 22, davon 14 suchende gegen die gerade Fassung (gewollt) |
| echte Doppelgänger | 20 | 0 |
| Stoff-Variante mit fast gleicher Farbe | 471 (30,1 %) | 298 (19,1 %) |
| weder schwach noch übermächtig noch einem Zwilling unterlegen | 1114 (71,3 %) | 1300 (83,2 %) |
| einem Flugbild-Zwilling klar unterlegen | 89 | 110 |

Die letzte Zeile ist schlechter geworden: zum Beispiel Eis gegen Feuer (Eis bremst dafür) und Zwillinge, deren Partner angehoben wurde. Das Verhalten der Stoffe zählt die
Auswertung nicht als Unterschied, die 940 Stoff-Varianten verhalten sich im Feld aber jetzt verschieden.

| Mitte der Gruppe | Schaden Einzelziel | Schaden Raster | Abschüsse je s | Stärke |
|---|---|---|---|---|
| aufladende Stoßwellen (55) | 45 → 42 | 806 → 340 | 4,7 → 3,0 | 2,9 → 1,6 |
| übrige Stoßwellen (167) | reichen nicht so weit | 261 → 224 | 2,8 → 2,3 | 1,8 → 1,3 |
| Ringsalven (70) | 10 → 49 | 58 → 120 | 0,3 → 1,1 | 0,3 → 0,8 |
| andere aufladende Geschosse (215) | 32 → 45 | 132 → 165 | 1,0 → 1,2 | 0,9 → 1,0 |
| suchende (489) | 39 → 44 | 95 → 120 | 0,8 → 1,2 | 0,8 → 0,8 |

Beute der Bosse: keine wurde merklich schwächer. Forge Blow Raster 411 → 436, Mirror Beam 177 → 180, Striking Hour 638 → 700, Twin Stars Einzelziel 66 → 88. Black Sun
steht beim fernen Einzelziel mit 185 → 148 in der Messung; sie schießt in 12 s einmal, vorher war das ein kritischer Treffer (nah, beide ohne: 142 → 149).

Stufe 7: Abschüsse je Sekunde in der Mitte 2,0 → 2,2.

### 31.2 Werte

| Wert | vorher → jetzt | Wirkung |
|---|---|---|
| `SP.STOSS.zehrt`, `lade` | neu: 0,17, 0,35 | der n-te weitere Getroffene einer Front bekommt 1 / (1 + zehrt · n); Beute der Bosse 0 |
| `lader.nova.wende`, `raus`, `weite`, `schub` | neu: 0,26 s, 140 px, 620 px, 1,25 | Ringsalven stürzen auf den nächsten Gegner; ebenso Schwärme (0,3 s) und Pendelsalven (0,34 s) |
| `lader.hail.dmg`, `swarm.such` | neu: 1,2, 1,4 | aufladender Hagel und aufladende suchende Salven |
| `SP.TRAITS.boden` | neu: `plus` 1,04, `gummi` 0,93, `ziel` 0,9, `such` 0,75 | Mindestschaden je Sekunde jeder erzeugten Fusion, gemessen an ihrer stärksten vergleichbaren Zutat |
| `SP.TRAITS.gummi.bund` | neu: 0,72 | Waffen aus mehreren knickenden Strahlen |
| `lader.druck.roll`, `naeher`, `beben`, `reihe` | neu: 0,5, 0,88, 1,6, 62 px | aufladende Wellen mit Schnellfeuer rollen, mit Streulauf brechen sie nebeneinander |
| `SP.STOFF` | neu | Brandfleck 22 %, Draht 20 % des Schadens je Sekunde; je Eissplitter 9 %, je Prismenstrahl 16 % davon als einzelner Treffer; Bosse und Wächter die Hälfte |

Dazu zwei Fehler behoben: Aufladende Pendelwellen hatten durch das Erbe des Streulaufs nur 0,16 statt 3,0 Öffnung. Gerade Pendelschüsse flogen je nach Abstand
regelmäßig am Ziel auf ihrer Mittellinie vorbei.

### 31.3 Was bleibt

`tools/waffen/bekannt.txt` nennt neun Befunde. Feuer, Eis oder Elektro nur auf einem Formgeber (`drohne_eis`, `lader_eis_blitz`, `welle_drohne_eis`) sind schwach, weil ihnen der
Träger fehlt. `gewehr_welle_drohne_eis`, `kanone_welle_drohne`, `welle_drohne_strahl_stoss`, `blase_drohne_lader_strahl` zielen selbst und verlieren auf stehende Ziele. `schwarzesonne` ist
Bossbeute. `streu_laser_flamme_gummi` (Bending Ember Curtain) ist mit 3,4 die stärkste Waffe der Messung; ihre Zutat Burning Mirror liegt schon bei 2,5.

### 31.4 Schwierigkeit (`?m=k2`, Pilot 4, sechs Reihen, Versuche knapp / passend / stark)

Der Aufruf lief ohne `&pilot=6`, also mit der Vorgabe Pilot 4, der Mission 1 und 2 als Neuling fliegt. Beide Spalten sind untereinander vergleichbar, aber nicht mit
Abschnitt 30 (Pilot 6). Nacheinander gemessen; `main` ist der Stand mit elf Missionen, Energieausbau und `wucht`.

| Mission | `main` | dieser Zweig |
|---|---|---|
| 1 Trümmerfeld | >5,7 / 2,8 / 1,0 | >6,0 / 2,8 / 1,0 |
| 2 Ionennebel | 4,2 / 2,3 / 1,0 | 3,2 / 1,8 / 1,0 |
| 3 Schlafende Riesen | – / 1,0 / – | – / 1,0 / – |
| 4 Zitadelle | 2,2 / 2,5 / 1,2 | 2,8 / 2,7 / 1,0 |
| 5 Leihflug | – / 1,3 / – | – / 1,3 / – |
| 6 Minengürtel | 5,0 / 2,5 / 2,8 | 5,0 / 2,3 / 1,7 |

Die Waffen kippen die Schwierigkeit nicht; die Unterschiede liegen in der Streuung, stark ausgerüstet wird der Minengürtel etwas leichter. Dass Mission 1
hier so viel schwerer aussieht als in Abschnitt 30, liegt am Piloten (Abschnitt 32).

### 31.5 Kosten je Bild

Sieben Stoffwaffen auf Stufe 9, am Entwicklungsrechner ohne Handy gemessen: Rechnen 0,20 → 0,28 ms je Bild, dazu 0,9 ms für das Zeichnen von 11 Flächen am Ende des
Laufs. Wie flüssig das auf einem Handy läuft, ist nicht gemessen.

## 32. Mission 1 für Neulinge (25.12.2026)

Ein Lauf mit `?m=k2` ergab für Mission 1 knapp über 5,7 und passend 2,8 Versuche statt je 1,0. Ursache war der Pilot, nicht das Spiel: Ohne `&pilot` fliegt Pilot 4,
in Mission 1 und 2 mit den Werten eines Neulings. `k2` schreibt den Piloten jetzt in die Ausgabe. Vor der Kampagne (a3c60d5) hing dieser Neuling noch fester: knapp über 7,0,
passend 3,3 (sechs Reihen, Messwerkzeug von cde9413, andere passende Ausrüstung).

Der Auftraggeber (Pilot 6) soll Goliath nicht leichter finden. Schaden und Leben bleiben deshalb gleich, geholfen wird nur dem, der scheitert:

- **Verstärkung in Mission 1** (`SP.RUN.hilfe.frueh`) schon ab der ersten Niederlage: +70 %, dann +105 %, höchstens +140 %. Ab Mission 2 wie bisher.
- **Ankündigungen Goliaths** in Mission 1 mit voller Grundzeit statt 80 % (`SP.ANSAGE.neuling`), die Breitseite also 1,3 statt 1,04 s. Lichtbahnen unter den geladenen
  Stückpforten zeigen, wo sie fliegt; die Lücke bleibt dunkel. Den Nutzen der Bahnen kann kein Pilot messen.
  **Beides seit dem 26.12.2026 zurückgenommen:** Der Auftraggeber fand die Bahnen unnötig; Goliath kündigt wieder überall gleich an (80 %).

Sechzehn Reihen, Versuche und Einbruch (tiefster Stand von Hülle und Schild, 100 = zerstört):

| Mission 1 | vorher: Versuche | Einbruch | jetzt: Versuche | Einbruch |
|---|---|---|---|---|
| Pilot 4 knapp | >5,1 | 75 % | 3,3 | 74 % |
| Pilot 4 passend | 2,7 | 78 % | 1,9 | 76 % |
| Pilot 6 knapp | 1,0 | 62 % | 1,1 | 64 % |
| Pilot 6 passend | 1,0 | 69 % | 1,0 | 69 % |

Einzeln, acht Reihen, Pilot 4 knapp / passend: vorher >5,6 / 3,1; erste Hilfe mit +35 % >4,3 / 2,9, mit +50 % >4,1 / 2,4, mit +70 % 3,3 / 2,4; nur längere Ankündigungen
4,3 / 2,1. Mission 2 braucht mit Pilot 4 3,1 / 2,0 Versuche und bleibt unverändert.

## 33. Resistenz der Bosse (25.12.2026)

Ein Boss hält den Stoff besser aus, mit dem die eingebauten Waffen zusammen den meisten Schaden je Sekunde anrichten könnten: −40 % (`SP.RESISTENZ.minus`), wenn
dieser Stoff mindestens 35 % des möglichen Schadens stellt (`anteil`). Wer gemischt rüstet, trifft auf keine Resistenz. Regeln: `js/game/resistenz.js`, Werte:
`js/data/resistenz.js`. Stoffe: Feuer, Elektro, Licht, Eis; ohne Rohstoff zählt der Träger (Energie, Stoßwelle), sonst Kugel. Eine Fusion aus zwei Rohstoffen ist je zur
Hälfte betroffen.

- **Wo:** ab Stufe 3 mit Boss. In der Kampagne sind das Zitadelle (4), Minengürtel (6), Schlund (8) und Herzwerk (11), dazu die Zusatzeinsätze und der Endlosmodus.
  Ausgenommen: Mission 1 und 2, Schleichflug (kein Boss), Leihflug (Bewaffnung vorgegeben), Kernschmelze und Echo (eigene Trefferregel, festes Leben), Spiegelbild
  (das Bild trägt schon die eigenen Waffen), Wächter und normale Gegner.
- **Keine doppelte Strafe:** Brandfleck, Draht, Prisma und Eissplitter treffen Bosse schon nur halb (`SP.STOFF.boss`) und bleiben frei. Solange der Schild eines Bosses
  steht (Korona des Erebos), gilt nur dessen Regel für die Stoffe. Die Resistenz rechnet nach der Panzerung gegen sehr hohen Schaden.
- **Gezeigt:** in der Missionsvorschau („BOSS RESISTS FIRE −40% · MIX WEAPONS“ oder „MIXED WEAPONS: NO BOSS RESISTANCE“), beim Auftritt als zweite Zeile der Warnung,
  dauerhaft als Zeichen unter der Lebensleiste, bei jedem abgeschwächten Treffer als Platten am Boss, Wort „RESIST“ und Klang.
- **Flugbericht:** Zeile „Resistance“ mit Stoff, Anteil und abgehaltenem Schaden (Felder `rs` je Abschnitt, `res` am Flug).

### 33.1 Welches Szenario trifft welche Resistenz (`?m=res`)

| Mission | knapp | passend | stark |
|---|---|---|---|
| 4 Zitadelle | Feuer 77 % | Energie 66 % | Feuer 75 % |
| 6 Minengürtel | Elektro 47 % | gemischt (34 %) | Elektro 45 % |
| 8 Schlund | Elektro 43 % | Licht 43 % | Elektro 45 % |
| 11 Herzwerk | Licht 43 % | Licht 55 % | Feuer 50 % |

Vom Schaden, der den Boss erreichen sollte, hält die Resistenz im Flug 7 bis 23 % ab: weniger als 40 % des Anteils, weil Fusionen nur anteilig zählen, Felder und
Schild frei bleiben und nicht jede Waffe den Boss erreicht. Im Minengürtel knapp sind es 0 %: Deep Echo stellt dort 47 % des möglichen Schadens, reicht aber kaum
bis zu Arachne.

### 33.2 Schwierigkeit (`?m=k2`, Pilot 6, sechs Reihen, höchstens sieben Niederlagen; Versuche knapp / passend / stark)

| Mission | ohne Resistenz (Abschnitt 30) | Bosskampf s | mit Resistenz | Bosskampf s | zwölf Reihen |
|---|---|---|---|---|---|
| 4 Zitadelle | 1,5 / 1,5 / 1,0 | – / 38 / – | 2,0 / 1,8 / 1,0 | 35 / 43 / 29 | 1,9 / 2,1 / 1,0 |
| 6 Minengürtel | 3,5 / 2,5 / 1,5 | – / 60 / – | 3,5 / 2,5 / 1,2 | 86 / 60 / 60 | – |
| 8 Schlund | 4,2 / 1,3 / 1,8 | 66 / 55 / 60 | 4,3 / 2,2 / 1,2 | 79 / 59 / 69 | 4,4 / 1,8 / 1,3 |
| 11 Herzwerk | 2,8 / 1,3 / 2,0 | 52 / 48 / 65 | 2,8 / 2,0 / 2,5 | 59 / 57 / 72 | 3,3 / 2,0 / 3,3 |

Die Spalte „ohne“ ist für Schlund und Herzwerk am selben Tag mit `&set=RESISTENZ.minus:0` nachgemessen und stimmt mit Abschnitt 30 überein. Die übrigen sieben
Missionen sind unverändert, dort gilt die Regel nicht.

- **Zitadelle:** Mit der Resistenz allein brauchte die passende Ausrüstung 3,2 Versuche (zwölf Reihen, fast immer genau drei: erst die Verstärkung half). Leviathan hat
  deshalb 1,52 statt 1,6 Leben; mit 1,45 waren es 1,6 / 2,4 / 1,0.
- **Minengürtel:** unverändert. Die passende Ausrüstung ist mit 34 % knapp gemischt, die knappe verliert nichts (siehe 33.1).
- **Schlund:** Werte unverändert, die Resistenz allein hebt die passende Ausrüstung von 1,3 auf etwa 2. Mehr Bossschaden (0,54 und 0,55 statt 0,5, auch mit milderer
  zweiter Etappe) trieb nur die knappe über 4,8 und ließ die passende bei 1,7; weniger Leben (1,85) machte beide leichter (3,5 / 1,5). Der Bosskampf der knappen
  Ausrüstung dauert 79 statt 66 s. Mit Leben 1,85 blieb er bei 78 s (zwölf Reihen); vermutlich bestimmt dort die Panzerung gegen sehr hohen Schaden die Dauer.
- **Herzwerk:** Die Resistenz allein ergab 2,8 / 1,5 / 2,0 bei 61 / 60 / 79 s Bosskampf. Jetzt: Kronos mit Leben 0,7 statt 0,78 und Bossschaden 0,3 statt 0,25,
  Schaden der Mission 23 statt 21,5. Mit Bossschaden 0,34 ohne mehr Schaden der Mission: 3,7 / 2,0 / 3,3 (zwölf Reihen).
- **Aegis des Auftraggebers** (`m11-stark`, zur Hälfte Feuer): 2,5 statt 2,0 Versuche, Bosskampf 72 statt 65 s. Sie ist mit 2939 Schaden/s die schwächste der drei
  Ausrüstungen; mit anderem Stoff statt Feuer entfällt der Abzug.
- Sechs Reihen streuen um einen halben bis ganzen Versuch; die Spalte mit zwölf Reihen zeigt das.

### 33.3 Nicht gemessen

Zusatzeinsätze und Endlosmodus haben die Resistenz; nachgemessen sind sie in Abschnitt 34. Der Messpilot wechselt die Waffen nicht; wie viel ein Spieler mit anderem Stoff
gewinnt, ist geschätzt: Der Bosskampf wird um den abgehaltenen Anteil kürzer (7 bis 23 %). Ob die Zeichen im Gefecht am Handy auffallen, ist nur an Bildern mit 390
und 320 Breite geprüft.

## 34. Endlosmodus: Bosskämpfe gekürzt, Zusatzeinsätze nachgemessen (25.12.2026)

Auftrag: Die Bosskämpfe des Endlosmodus dauerten 53 bis 78 s (`ENDLOS.md` 3.7), Ziel sind 30 bis 45 s; kürzen, ohne dass der Modus leichter wird. Dazu Etappe 3, die
Resistenz bei steigender Veredelung und die vier Zusatzeinsätze.

### 34.1 Bosskampf im Endlosmodus

**Messung:** `?m=endlos` misst jetzt mehrere Etappen (`&nr=5,10`), die Dauer des Bosskampfs, das Boss-Leben und den Stoff der Resistenz; mit `&ref=1` trägt das Schiff die
Veredelung der Referenz für die Etappe (`ENDLOS.md` 10.3). Pilot 6, vier Reihen, je Reihe ein Versuch. Geflogen wird mit den Szenarien, die zur Zahl der geschafften Missionen passen:
C = 3 mit `m3-passend`, `m4-knapp`, `m4-passend`; C = 6 mit `m7-…`; C = 10 mit `m11-…`.

**Stand vorher:** Mit passender Ausrüstung lagen die Kämpfe bei 33 bis 54 s, mit der Aegis des Auftraggebers (`m11-stark`, zur Hälfte Feuer, dagegen ist der Boss resistent) bei
59 bis 69 s, mit C = 3 in Etappe 10 bei 47 bis 89 s. Die beiden Ausrüstungen der früheren Messung (`ENDLOS.md` 3.7 und 10.4, Pilot 2, unverwundbar) brauchten mit der Resistenz
66 bis 101 s statt 53 bis 84 s. Sie nehmen dem Boss nur 0,2 bis 0,4 % je Sekunde, ein Viertel dessen, was das schwächste Szenario ihrer Stufe schafft; ihr Kampf endete
immer durch das Ausbrennen.

**Geändert** (`SP.ENDLOS` in `js/data/endlos.js`):

- Boss-Leben um ein Fünftel gesenkt (`steig.boss`, `bossMehr`): bei G 10 sind es 56 000 statt 70 000, darüber +2 800 je G.
- Dichtere Angriffe: Die Uhr des Bosses läuft 1,2-mal so schnell (`boss.hast`). Bewegung, Ankündigung und Abstand der Angriffe rücken zusammen, seine Geschosse fliegen wie sonst.
- Ausbrennen ab 45 s mit 3 % je Sekunde statt ab 60 s mit 2 % (`brennt`): Länger als 78 s dauert kein Kampf.

Bosskampf in Sekunden (Mittel der Siege), vorher → nachher:

| C | Ausrüstung | Etappe 5 | Etappe 10 | Etappe 20 | Etappe 30 | Siege |
|---|---|---|---|---|---|---|
| 3 | m3-passend | 63 → 50 | 89 → 65 | – | – | 6 → 7 von 8 |
| 3 | m4-knapp | 43 → 38 | 47 → 42 | – | – | 7 → 7 von 8 |
| 3 | m4-passend | 42 → 27 | 63 → 51 | – | – | 6 → 5 von 8 |
| 6 | m7-knapp | 39 → 35 | 42 → 38 | – | – | 7 → 8 von 8 |
| 6 | m7-passend | 36 → 33 | 40 → 36 | – | – | 8 → 8 von 8 |
| 10 | m11-knapp | 54 → 45 | 40 → 35 | 38 → 35 | 39 → 35 | 15 → 13 von 16 |
| 10 | m11-passend | 47 → 41 | 33 → 29 | 35 → 33 | 33 → 29 | 13 → 13 von 16 |
| 10 | m11-stark | 69 → 54 | 61 → 49 | 61 → 50 | 59 → 50 | 13 → 13 von 16 |

- **Nicht leichter:** Siege zusammen 75 → 74 von 88. Tiefster Stand von Hülle und Schild im Mittel der Siege: C = 3 von 50 auf 43 %, C = 6 von 57 auf 47 %, C = 10 von 50 auf 54 %.
  Treffer je Minute über den ganzen Flug: C = 3 von 8,3 auf 9,3, C = 6 von 7,0 auf 9,2, C = 10 unverändert 6,0.
- Ohne Veredelung, sechs Reihen, Etappe 5 bei C = 3 (`m3-knapp`, `m3-passend`, `m4-passend`): mit Schiff 67 / 64 / 42 → 49 / 50 / 32 s, von null 44 / 45 / 24 → 35 / 42 / 22 s;
  Siege zusammen 31 → 29 von 36. Für einen Lauf von null sind diese Ausrüstungen zu stark, die Zahlen zeigen dort nur die Richtung.
- Frühere Vergleichsausrüstungen (Pilot 2, unverwundbar, Etappe 5 / 10 / 15 / 20 / 30): Aegis, C = 10, Waffen der Stufe 8, drei Reihen: 95 / 82 / 82 / 76 / 69 → 71 / 62 / 63 / 59 / 56 s.
  Corsair, C = 3, zwei Reihen: 81 / 95 / 101 / 92 / 94 → 62 / 68 / 73 / 69 / 69 s. Beide bleiben über dem Ziel, weil sie den Boss kaum beschädigen; kürzer ginge es für sie nur
  mit Kämpfen unter 25 s für passend ausgerüstete Schiffe.
- **Über dem Ziel bleiben:** die Feuer-Aegis (rund 50 s, die Resistenz trifft ihre halbe Kampfkraft) und Schiffe mit C = 3 ab Etappe 10 (42 bis 65 s): Dort wachsen die Gegner
  schneller als die Einnahmen (`ENDLOS.md` 10.4), die Zulage gleicht das im Spiel aus, in der Messung nicht.

### 34.2 Etappe 3 und Resistenz

- **Etappe 3** (früher zu schwer): mit `m3-knapp`, `m3-passend`, `m4-passend` 6 von 6 Siegen, mit Schiff (Gefahr 3,0, tiefster Stand im Mittel 69 bis 78 %) wie von null
  (Gefahr 1,7, 84 bis 94 %). C = 6: 4 von 4 (92 bis 95 %). C = 10, Etappen 3, 8 und 13: `m11-knapp` je 3 von 4, `m11-passend` je 4 von 4. Nichts geändert.
- **Resistenz bei steigender Veredelung:** In allen Reihen mit Boss galt die Resistenz (Licht, Feuer, Elektro oder Energie). Von Etappe 5 bis 30 (Veredelung +6 bis +30) wird
  der Kampf nicht länger (Tabelle oben). Das Boss-Leben wächst mit der Referenz, der Abzug bleibt ein fester Anteil.
- Geschätzt, nicht gemessen: Wer die ganze Veredelung in Waffen eines Stoffs steckt, verliert am Boss höchstens 40 %; verteilt er sie so, dass kein Stoff 35 % erreicht, verliert
  er nichts. Der Messpilot wechselt die Waffen nicht.

### 34.3 Zusatzeinsätze (`?m=k2`, Pilot 6, `m11-passend`, höchstens sieben Niederlagen)

`?m=k2` fliegt jetzt auch Zusatzeinsätze (`flug=traeger:m11-passend`); im Prüfstand gelten ihre starken Werte nach dem Finale.

| Einsatz | Versuche, Reihen 1–6 | Reihen 7–12 | zwölf Reihen | Bosskampf s | abgehalten % |
|---|---|---|---|---|---|
| Trägerschiff | 1,8 | 2,5 | 2,2 | 69 / 67 | 22 |
| Spiegelmeer | 3,7 | 3,5 | 3,6 | 65 / 64 | 16 |
| Zwielicht | 2,0 | 2,5 | 2,3 | 76 / 74 | 23 |
| Treibjagd | 4,0 | 2,3 | 3,2 | 81 / 79 | 20 |

Kein Einsatz liegt über 4 Versuchen oder über 90 s Bosskampf, deshalb ist nichts geändert. Am schwersten ist das Spiegelmeer (verloren wird in der ersten Etappe und beim Boss
etwa gleich oft). Die Treibjagd streut am stärksten: 4,0 in den ersten sechs Reihen, 2,3 in den nächsten.

### 34.4 Vergleichswerte des Piloten

`tools/balance/szenarien-pilot.json` ist mit diesem Stand neu gemessen (`?m=szpilot`, drei Reihen, 30 Szenarien): Die Datei enthielt noch Szenarien der alten Mission 5 und keine
für Mission 11.

## 35. Mission 1 mit der Startausrüstung (26.12.2026)

### 35.1 Startwaffen Schnellfeuer und Kanone

(Stand der Einführung. Seit 35.2 sind beide Waffen auf den unteren Stufen stärker und Goliath ist umgebaut; dort stehen die geltenden Werte.)

Entscheidung des Auftraggebers: Man beginnt mit einem Dauerfeuer und einem Schuss zum Aufladen. Beide Waffen, ihre Knöpfe und ihre Bedienung gab es schon; geändert sind nur
die Startausrüstung (`SP.START_GEAR`) und die Werte der Kanone, wenn sie allein schießt.

| Waffe, Stufe 1 | Schüsse/s | Schaden je Schuss | Schaden/s rechnerisch |
|---|---|---|---|
| vorher: Energieblase | 1,11 | 37 | 43 |
| Schnellfeuer (unverändert) | 5,7 | 6,2 | 37 |
| Kanone (vorher 36 Schaden je Schuss) | 0,39 | 100, durchschlägt einen Gegner | 41 |

- **Fusionen bleiben, wie sie waren:** Als Zutat zählen die alten Werte der Kanone (Feld `kern`). Alle Waffen außer der Kanone ergeben auf Stufe 1, 5 und 10 dieselben Prüfsummen.
- **Hitze:** beide zusammen 14,4 bei 15 Kühlung, der Strom reicht (8,8 von 20).
- **Alte Stände:** Wer mit der Vanguard nur die Energieblase der Stufe 1 fliegt (daneben höchstens Rohstoff oder Formgeber), bekommt beide Startwaffen eingebaut; das Alte liegt im Lager.
- **Das erste Paar zum Fusionieren** wird weiter geschenkt: Die beiden Startwaffen miteinander zählen nicht als Paar (`SP.hasPair`).

**Mission 1 wird nur noch mit der echten Startausrüstung gemessen:** `m1-knapp` und `m1-passend` sind beide `SP.START_GEAR`, `?m=k2` nimmt sie für das Trümmerfeld immer, und
`js/tests/startwaffen.js` vergleicht sie mit einem neuen Spielstand. `m1-stark` bleibt für die Rückkehr mit Geld und taugt nicht zum Austarieren.

**Trefferquote eines Menschen:** `&treff=0.65` lässt am Boss nur 65 % des Schadens zählen, zusätzlich zu dem, was der Messpilot selbst verfehlt. Damit braucht Pilot 6 mit der alten
Startwaffe rund 130 s für Goliath; der Auftraggeber brauchte 132 s. `&kanone=0` löst die Kanone nie aus.

Gemessen in Mission 1 mit unveränderten Gegnern und unverändertem Goliath (4700 Leben), sechs Reihen:

| Pilot | Boss s | Versuche | Einbruch % | abgeschossen % |
|---|---|---|---|---|
| 6, trifft wie der Pilot | 62 | 1,0 | 50 | 70 |
| 6, davon 79 % (`&treff=0.79`) | 77 | 1,0 | 48 | 70 |
| 6, davon 79 %, Kanone nie ausgelöst | 147 | 1,0 | 66 | 65 |
| 4 (Neuling) | 37 | 2,0 | 71 | 77 |

Rechnerisch: 4700 Leben bei 78 Schaden/s und 79 % Treffern sind 76 s, ohne Kanone 160 s. Der Messpilot löst die Kanone sofort aus, wenn sie voll ist. Pilot 4 verliert jeden ersten
Versuch und ist im zweiten verstärkt, darum ist sein Bosskampf kürzer.

### 35.2 Goliath mit fallenden Fässern, stärkere Startwaffen

**Startwaffen.** Das Feld `start` in `js/data/weapons.js` hebt nur die einzelne Waffe an: auf Stufe 1 voll, bis Stufe 10 läuft es aus. Fusionen rechnen ohne den Zuschlag.

| Waffe | `start` | Schaden je Schuss Stufe 1 (vorher) | Stufe 10 |
|---|---|---|---|
| Schnellfeuer | 1,62 | 10,0 (6,2) | 32,0, unverändert |
| Kanone | 1,45 | 145 (100) | 671, unverändert |

Folge: Drei Fusionen des Schnellfeuers richten auf Stufe 1 rechnerisch weniger aus als das Schnellfeuer allein (60 Schaden/s): Frosthagel 48, mit Stoßwelle 43, mit Gummigeschoss 40.
Sie können dafür anderes (einfrieren, Welle, abprallen). Als erstes Teil geschenkt wird nur noch, was mit den eigenen Waffen mehr ausrichtet.

**Goliath** (4700 Leben unverändert):

| | vorher | jetzt |
|---|---|---|
| Pause Turmsalve, Phase 1 / später | 1,6 / 1,4 s | 1,35 / 1,18 s |
| Pause Breitseite | 4,3 / 3,6 s | 3,6 / 3,0 s |
| Pause Bugkanone | 6 / 4,6 s | 5 / 3,9 s |
| Schmiedeschlag ab Phase 2 | drei Wellen, 0,84 / 0,79 s angesagt | neun Wellen im Abstand von 0,4 s, an den beiden Wendepunkten 0,8 s, 0,55 s angesagt |
| Schaden je Welle (vor dem Missionsfaktor) | 17,7 | 8 |
| `bossDmg` in Mission 1 | 0,95 | 0,42 |
| Fässer | an jedem Turm eins; es bleibt hängen, bis es getroffen wird, das nächste kommt 9 s später | alle 7,5 s eins, abwechselnd links und rechts, 4 s am Turm, dann fällt es |
| Fass am Turm abgeschossen | Schaden wie ein gewöhnlicher Tank (42) | 330 |
| Kanone gegen Goliath | | +20 % (am 26.12.2026 wieder entfernt) |

**An echten Flügen geeicht.** Der Auftraggeber flog Mission 1 mit beiden Startwaffen (Stand 35.1): 86 % Treffer mit dem Schnellfeuer, die Kanone löste er nur alle 5,8 s aus statt alle
2,6 s, Goliath stand 88 s. `&kanone=0.45` bildet das nach, `&fass=0.5` lässt nur die Hälfte der Fässer am Turm zählen, `&waffen=` setzt außerhalb von Mission 1 eigene Waffen ein.

Gemessen in Mission 1, Pilot 6, je vier Reihen, alle im ersten Versuch gewonnen (noch mit `bossDmg` 0,5; danach auf 0,42 gesenkt, was nur den Schaden am Spieler betrifft):

| Treffer | Kanone | Fässer am Turm | Boss s |
|---|---|---|---|
| 79 % | sofort | alle | 40 |
| 79 % | sofort | jedes zweite | 48 |
| 79 % | nie | wie sie der Pilot zufällig trifft | 63 |
| 95 % | 45 % der möglichen Schüsse | wie sie der Pilot zufällig trifft | 57 |
| 95 % | 45 % der möglichen Schüsse | jedes zweite | 76 |
| 79 % | nie | keines | 130 |

Im letzten Fall sind die Fässer für den Schaden abgeschaltet. Die 95 % sind der Anteil am Schaden des Messpiloten, der selbst schon danebenschießt; dass das zusammen ungefähr den 86 %
des Auftraggebers entspricht, ist geschätzt.

**Der Abstand der Wellen** folgt aus der Ausweichprobe (`SP.ausweichProbe`, `js/tests/ansage.js`): Mit 0,35 s und 0,3 s Zusatzpause blieb dem langsamsten Schiff in 4 von 1305 Treffern kein
Ausweg, mit 0,4 und 0,4 s in keinem von 1289.

**Pilot 4 (Neuling)** gewinnt mit den endgültigen Werten in 15 von 16 Reihen im ersten Versuch, die letzte im zweiten; Goliath steht dabei 38–39 s. Vorher verlor er jeden ersten Versuch.

### 35.3 Gegner feuern häufiger: Mission 1 und Mission 2, Etappe 1

Wunsch des Auftraggebers: Die Gegner „fliegen nur und warten, gekillt zu werden“. Etappe 2 von Mission 2 war ihm recht; sie bleibt unverändert und ist der Maßstab. Leben und Zahl der
Gegner bleiben, nur Etappe 1 von Mission 2 hat vier Schützen mehr. Das Feld `feuer` einer Mission oder Etappe (`js/data/umbau.js`) gibt einem Gegnertyp eigene Schussdaten; so schießen
auch Drohnen. Kamikaze schießen nie. Zum Ausgleich ist der Schaden je Schuss klein.

Geschosse und Gegner ohne Gegenwehr, Mittel aus drei Reihen (`SP.feuerProbe`, `js/tests/feuer.js`):

| | Gegner je Minute | gleichzeitig im Bild | Geschosse je Minute | feuern nie (ohne Kamikaze) |
|---|---|---|---|---|
| Mission 1 vorher | 102 | 6,3 | 55 | 61 % |
| Mission 1 jetzt | 103 | 6,2 | 155 | 13 % |
| Mission 2, Etappe 1 vorher | 116 | 8,1 | 117 | 50 % |
| Mission 2, Etappe 1 jetzt | 120 | 8,5 | 171 | 18 % |
| Mission 2, Etappe 2 (Maßstab) | 156 | 13,3 | 203 | 40 % |

Je Gegner sind das in Mission 1 im Mittel 1,4 (Drohne), 1,6 (Jäger) und 2,3 (Schütze) Salven. Mehr geht bei Drohnen kaum, sie sind nach gut drei Sekunden vorbei.

Treffer am Spieler in den Wellen, je Flug:

| | Pilot 6 vorher | Pilot 6 jetzt | Pilot 4 vorher | Pilot 4 jetzt |
|---|---|---|---|---|
| Mission 1, bis Goliath | 1,8 | 6,3 | 3,3–4,0 | 10,4–11,8 |
| Mission 2, Etappe 1 bis zum Wächter | 0,3 | 1,1 | 2,6 | 0,9 |
| Mission 2, Etappe 2 bis Hydra | 2,4 | 2,4 | 5,2 | 6,3 |

Mission 1 schafft Pilot 4 weiter in 15 von 16 Reihen im ersten Versuch, Pilot 6 immer. Die Versuche in Mission 2 (`m2-knapp`, drei Reihen) ändern sich nicht nennenswert: Pilot 6 vorher
und jetzt 2,3, Pilot 4 vorher 3,3, jetzt 3,0. Die Werte von Pilot 4 in Mission 2 streuen bei so wenigen Reihen stark.

**Flugbahn:** Auch wenn kein einziger Gegner fällt, führt in allen 36 geprüften Durchflügen (Mission 1 und beide Etappen von Mission 2, Feldhöhe 600 und 780) eine Bahn ohne Treffer für die
Vanguard durch Geschosse, Gegner und Tankexplosionen. Strahlen rechnet diese Probe nicht mit.

**Funde:** Die erste gefundene Waffe in Mission 1 ist Energy Orb, Plasma Shot oder Fire Rocket, solange man außer den Startwaffen nichts hat, das allein schießt (Feld `funde`). Rohstoffe und
Formgeber werden nicht mehr von selbst eingebaut (`SP.brauchbar`).

## 36. Energieausfall im Bosskampf: Ursache, Anzeige, Vorwarnung (26.12.2026)

Anlass: Der Auftraggeber fiel im Kampf gegen Leviathan zweimal aus und wusste nicht, warum. Sein Schiff: Vanguard, voll ausgebaut, ohne Generatorfassung.

**Nachgestellt** mit `?m=szverlauf` (`tools/balance/szenarien.js`), Beginn beim Endgegner, 60 bis 65 s, drei Reihen. Angenommen: ein Daumen, der fast dauernd zieht
(`&react=0.15&wob=70`, 92 % in Bewegung, eher viel), und alle 12 s ein Treffer, der den halben Schild kostet (`&hieb=12`).

| Vanguard, Thruster 4, Capacity Generator 4, zwei Waffenkühler 4 | je Sekunde |
|---|---|
| Erzeugung | 29,6 |
| Antrieb beim Ausweichen | 11,2 (höchstens 13,6) |
| Kühlung | 7,8 |
| Waffen samt Waffenkühlern | 14,8 |
| Schild, solange er lädt | 9,3 |

Ohne ladenden Schild fehlen 5 bis 6/s. Gut 4 s nach einem Treffer beginnt er zu laden, dann fehlen rund 15/s und der Speicher (150) fällt in 4 s von rund 50 auf 12 %. Der Treffer ist da
längst vergessen, deshalb wirkt der Ausfall grundlos. Erster Ausfall nach 23 s, 5 bis 6 Ausfälle je Minute, wenn man nichts abschaltet. Der ruhige Messpilot (55 % in Bewegung) fällt mit
demselben Schiff nicht aus.

**Werkstatt.** Bis hier rechnete sie mit `SP.ENERGY.ueblich` (Antrieb 0,4, Schild 0,3) und nannte 60 s. Alle Anzeigen nehmen jetzt `SP.kampfStrom` mit `SP.ENERGY.kampf` (0,75 und 0,6).
Geeicht an zwei Schiffen, beide im Selbsttest: Diese Vanguard ist rot (leer nach 15 s), eine ausgebaute Falcon mit Generator 5 „tight“ (gelb): Erzeugung 64,8/s, Bedarf rund 63/s,
gemessen in Mission 6 ohne Ausfall und nie unter 25 %. `knapp` = weniger als 6 % Reserve. Die Kaufwarnung kam bisher nur, wenn die Farbe wechselte; jetzt auch, wenn der Speicher
merklich früher leer ist, mit der Zeit vorher und nachher. `ueblich` gilt weiter für die Drosselung der Szenarien, ihre Werte ändern sich also nicht.

**Vorwarnung.** Zu den Schwellen 25 und 10 % kommt die Restzeit beim Verbrauch der letzten 1,5 s: knapp ab 6 s, dringend ab 3 s, beides erst unter 60 % Speicher. Wartet der Schild nach
einem Treffer noch aufs Laden, zählt sein Bedarf schon mit. Nachgemessen mit dauernd ziehendem Daumen: vor dem ersten Ausfall 5,5 bis 6,8 s Vorlauf, vor
jedem weiteren mindestens 3,0 s (Vanguard und Falcon aus m4-knapp, 26 Ausfälle). Überhitzen meldet sich ab 3,5 s vorher (`SP.HEAT_WARN`). Beide Zeichen blinken 4 s, dann stehen sie blasser und ruhig.

**Vorschlag, nicht gebaut: Schiffe ohne Generatorfassung.** Nach der Werkstattrechnung, zwei Waffenkühler 4:

| Grunderzeugung (`gen`) der Vanguard | Erzeugung | leer mit Stufe 2/2 | leer mit Stufe 4/4 |
|---|---|---|---|
| 2,0 (heute) | 29,6 | 21 s | 15 s |
| 2,3 | 34,0 | 57 s | 27 s |
| 2,7 | 40,0 | nie | knapp |

Halb so viel Mehrverbrauch je Antriebsstufe (0,6 statt 1,2) brächte bei 4/4 nur 2 s. Empfehlung: `gen` 2,3 und am Gerät ein Satz, dass die Vanguard keine Energiefassung hat und welches
Schiff eine hat.

**Vorschlag, nicht gebaut: Ausfall im Bosskampf weniger tödlich**, ohne die 2 s zu kürzen. Rechnerisch, nicht gemessen:
1. Schild lädt schon unter 35 % Speicher nur mit dem Rest des Generators (heute 12 %). Von 35 % an fehlen dann 5 bis 6 statt 15/s: rund 9 s statt 5 bis 6 s bis zum Ausfall.
2. Hochfahren mit 45 statt 30 % (`SP.AUSFALL.start`): bei 5,5/s Minus und ohne Laden 12 statt 8 s bis zum nächsten Ausfall.
3. Notschub: In den 2 s bleibt ein Viertel des Tempos. Das nimmt dem Ausfall am meisten Schrecken und widerspricht der Vorgabe „ganz aus“, darum nur auf Wunsch.

## 37. Mission 4: Tore ohne zweiten Weg, Geschütze vom Bildrand halb so oft (26.12.2026)

`?m=k2`, Pilot 6, sechs Reihen, höchstens sieben Niederlagen, `SP.ZIEHEN` 1,4. `eile` = `SP.ZUGABE.leviathan.eile`, um so viel schneller laufen die Pausen zwischen Leviathans
Sonarring und Maulstrahl ab; die Ansagen bleiben gleich lang. Vorher = Geschütze alle 4,6 s, Tore mit Gasse.

| Ausrüstung | Versuche vorher | eile 0 | **0,1 (jetzt)** | 0,15 | 0,35 | Boss s vorher / jetzt | Treffer/min im ganzen Flug vorher / jetzt |
|---|---|---|---|---|---|---|---|
| `m4-knapp` | 1,8 | 1,8 | **1,8** | 1,7 | 2,5 | 35 / 34 | 6,1 / 5,4 |
| `m4-passend` | 2,7 | 1,8 | **1,8** | 2,8 | 3,0 | 44 / 40 | 7,3 / 6,4 |
| `m4-stark` | 1,0 | 1,0 | **1,2** | 1,0 | 1,3 | 27 / 28 | 5,5 / 4,4 |

- `flanke`, `jagd` und `zange` wechseln sich alle 9,2 s ab (vorher 4,6 s), in den Etappen und bei Leviathan. Dort gibt es zwei feste Plätze statt vier: Bei halb so vielen Auftritten
  käme sonst kein Geschütz ein zweites Mal, und keines fiele.
- Sechs Reihen streuen um etwa einen halben Versuch; 0,1 und 0,15 sind damit kaum zu trennen, 0,35 ist schwerer als vorher.
- Grenze: Der Pilot fliegt sofort los und trifft in Etappe 1 kein Tor. Wie oft ein Mensch zu spät ist, sagt die Messung nicht.

## 38. Waffen aus Kern, Element und Zusätzen (26.12.2026)

Regeln und Faktoren stehen in `CRAFTING.md` 3, die Werte in `SP.FORMER` (`js/data/weapons.js`). Vorher = `main` mit freier Fusion.

### 38.1 Was ein Zusatz am Ziel bringt

Waffenprüfung im Schießstand, Stufe 1, alle Waffen: dieselbe Waffe mit und ohne den Zusatz, Median des Verhältnisses. Einzelziel / Gruppe; in Klammern die Hitze.

| Zusatz | Energy Orb | Energy Beam | Flammen | Shockwave |
|---|---|---|---|---|
| Rapid Fire (1,70) | 1,52 / 1,42 | 1,56 / 1,52 | 1,60 / 1,62 | 1,59 / 1,45 |
| Sniper (1,08) | 1,39 / 1,52 | 1,62 / 2,40 | 1,35 / 1,75 | 1,24 / 1,12 |
| Scattergun (1,10) | 1,39 / 1,56 | 1,60 / 1,54 | 1,06 / 1,38 | 1,39 / 1,61 |
| Weaver (1,08) | 1,27 / 1,28 | 1,20 / 1,19 | 1,23 / 1,27 | 1,27 / 1,28 |
| Seeker Drones (1,08) | 1,41 / 1,29 | 1,40 / 1,31 | 1,26 / 1,29 | 1,25 / 1,25 |
| Cannon (0,75) | 1,72 / 1,08 | 1,78 / 1,01 | 1,69 / 0,99 | 1,75 / 1,40 |
| Miniaturizer (0,35) | 0,57 / 0,55 | 0,60 / 0,58 | 0,58 / 0,53 | 0,58 / 0,35 |

- Die Cannon trifft ein Ziel hart, räumt kleine Gegner aber langsamer (0,4 bis 0,8). Je Hitze ist sie so ergiebig wie der Miniaturizer (1,27 / 0,75 = 1,69 gegen 0,6 / 0,35 = 1,71); ein
  Weg zu einer kühlen Dauerwaffe ist nur er. Zuerst stand ihre Hitze bei 0,5, damit wäre er überflüssig gewesen.
- Der Sniper ist auf Strahlen stark, weil die Railgun jeden auf der Bahn voll trifft.
- Die Ziele stehen still: Zielen und Lenken sind im Flug mehr wert als hier.

### 38.2 Alle Waffen, vorher und nachher

| | vorher | jetzt |
|---|---|---|
| Waffen | 1563 | 1504 |
| Doppelgänger | 0 | 2 |
| Waffen unter ihrer Zutat | 1 | 0 |
| Ausreißer | 8 | 6 (Frost Beam und Pulse Wave mit Cannon oder Weaver) |

Die beiden Doppelgänger gleichen sich nur im Schießstand: Rapid Orb und Mini Rapid Orb, Forge Blow und Super Scatter Fire Roller. Alte Waffen werden beim Laden übersetzt; je Sekunde macht
die neue im Median 1,47-mal so viel Schaden (mindestens 0,77) bei 1,03-facher Hitze (neun von zehn höchstens 1,63).

### 38.3 Mission 1 mit der Startausrüstung

Rapid Orb und Orb Cannon haben dieselben Werte wie Rapid Fire und Cannon zuvor (119 Schaden je Sekunde).

| Pilot, Reihen | Versuche vorher / jetzt | Boss s | Einbruch % |
|---|---|---|---|
| 6, acht | 1,0 / 1,0 | 35 / 35 | 35 / 47 |
| 4, acht | 1,0 / 1,1 | 35 / 38 | 72 / 63 |
| 6 „menschlich“, vier | 1,0 / 1,0 | 85 / 82 | 46 / 46 |

Bei Pilot 4 ist das eine Niederlage in neun Flügen; das liegt in der Streuung.

## 39. Mission 1 etwas schwerer (26.12.2026)

Auftrag: etwas mehr Beschuss, etwas mehr Schaden, Zusammenstoß 30 bis 40 % teurer, Goliath ohne Schwäche gegen die Kanone, sechs Wellen statt einer, stärkere Bugkanone.

| Wert | vorher | jetzt |
|---|---|---|
| Feuerpause Drohne, Jäger, Schütze, Panzer | 1,7 / 1,6 / 1,7 / 2,4 s | 1,55 / 1,45 / 1,55 / 2,2 s |
| `dmgMul` | 1,3 | 1,45 |
| Zusammenstoß der Vanguard mit vollem Schild: klein, mittel, Boss | 50 / 55 / 64 | 67 / 75 / 86 von 120 |
| Goliath: Bugkanone | 1 | 1,35 (`bug.mal`) |
| Goliath: Wellen in eine Richtung | 1 | 6 (`SP.SIG.schmiede.einzeln`) |

Pilot mit der Startausrüstung, je sechs Reihen: m1-knapp 1,2 → 1,5 Versuche, m1-passend 1,2 → 1,7. Beide unter der Obergrenze des Ziels.

## 40. Eigene Gegner je Mission (26.12.2026)

Vorgabe und Verteilung stehen in GEGNER.md 3.5. Gemessen mit `?m=k2&pilot=6`, passende Ausrüstung, Versuche und Treffer/min vorher → nachher; Missionen 2, 4, 8, 9 und 10 mit sechs Reihen, 6 und 11 mit drei. Mission 4 und 8 sind nach dem Waffenumbau (Abschnitt 38) gemessen, beide Seiten mit den neuen Waffen; bei Mission 8 ist vorher der Stand ohne Switchback.
Geschosse je Minute und Anteile je Typ misst `?m=gegner&flug=<Kennung,…>` (`tools/balance/gegner.js`).

| Mission | Versuche | Treffer/min |
|---|---|---|
| 2 | 1,0 → 1,0 | 3,7 → 3,2 |
| 4 (neue Waffen) | 3,0 → 2,5 | 7,3 → 6,7 |
| 6 | 1,0 → 1,0 | 3,0 → 2,3 |
| 8 (neue Waffen) | 1,2 → 1,7 | 1,6 → 2,1 |
| 8 knapp (neue Waffen) | 2,5 → 1,5 | 4,9 → 4,2 |
| 9 | 1,3 → 1,7 | 8,9 → 9,4 |
| 10 | 1,8 → 1,2 | 4,7 → 4,0 |
| 11 | 1,3 → 1,0 | 3,9 → 4,1 |

- Mission 9 hat nach dieser Messung fünf Likeness weniger bekommen. Mission 10 hat danach zwei Fighter-Reihen gegen Splitter getauscht, auch in späteren Fassungen der Durchgänge.
- Mission 5 ist nicht mit dem Piloten gemessen: Für sie gibt es kein Szenario, und Fenris wird neu gebaut.
- Sechs Reihen streuen um etwa einen halben Versuch, drei um mehr. Kleinere Unterschiede sagen nichts.

## 41. Gummiband: zähere Gegner für starke Schiffe (26.12.2026)

Anlass: In Mission 6 bekam der Auftraggeber vor dem Boss in keiner der drei Etappen einen Treffer. Mit einer Falcon wie seiner (1 518 Schaden/s, zielsuchend und
streuend) lebt ein Gegner im Mittel nur 0,3 s, nachdem er im Bild ist.

Der mögliche Dauerschaden taugt nicht als Maß: Die Szenarien der Mission 6 haben auf dem Papier das Doppelte, treffen aber schlechter. Gemessen wird deshalb im Flug,
was ankommt, je Sekunde mit Gegnern im Bild und je `hpMul`. Flüge des Auftraggebers: M1 27 · M2 68 und 83 · M4 50 und 59 · M6 135, 276 und 181.
Über `SP.BAND.ref` (50) wächst das Leben neuer Gegner mit der Hochzahl 0,7, höchstens auf das Doppelte. Regeln und Ausnahmen: `js/game/gummiband.js`.

Seine Ausrüstung in Mission 6, Pilot 6, sechs Reihen zu drei Etappen, ohne → mit:

| Wert | ohne | mit |
|---|---|---|
| Faktor auf das Leben im Mittel | 1 | 1,3 bis 1,8 |
| Lebenszeit im Bild | 0,29 s | 0,37 s (ohne Treffer am Schiff 0,28 → 0,39 s) |
| Treffer in 18 Etappen | 73 | 79 |
| verlorene Etappen | 6 | 6 |

Versuche der Szenarien, drei Reihen, vorher → nachher: m1-knapp 1,3 → 1,3 · m2-passend 2,0 → 1,7 · m4-passend 3,0 → 3,0 · m6-knapp 3,7 → 3,0 · m6-passend 3,7 → 3,3 ·
m8-knapp >4,7 → >4,7 · m8-passend 1,3 → 2,3 · m11-passend 1,3 → 1,0. Das liegt in der Streuung. Mission 3, 5, 7, 9 und Echo haben eigene Regeln und kein Gummiband.
Der Flugbericht nennt den Faktor als `band` [Mittel, höchster].

## 42. Kronos dreht die Zeit zurück (27.12.2026)

Anlass: Der Auftraggeber fand ihn zu leicht. Neu sind Rücklauf mit Heilung und Sanduhr, Wellen hin und zurück, zartere Ansagen und eine feste Resistenz (GEGNER.md).
Abgestimmt ist er auf A, das Schiff, mit dem man hier ankommt (Sentinel, 4 692 Schaden/s, Hülle 524, Schild 202); B ist deutlich stärker (Seraph, 8 663 Schaden/s, 352 und 467).

`bossHp` 0,7 → 0,8 und `bossDmg` 0,3 → 0,45. Der Zeigerstrahl bleibt so stark wie zuvor (Grundschaden 24 → 16): Er traf schon mit fast 30 % des Vorrats, der Obergrenze je Treffer.

Nur der Bosskampf, Pilot 2 (weicht gut aus) und Pilot 6 (träge), je vier bis sechs Reihen, vorher → nachher:

| Schiff, Pilot | Dauer | Treffer | Schaden am Schiff | verloren |
|---|---|---|---|---|
| A, 2 | 69 → 95 s | 7,0 → 7,5 | 581 → 874 | 0 → 0 |
| A, 6 | 46 → 42 s, meist verloren | 11 → 9 | 992 → 1 036 | 3 von 4 → 6 von 6 |
| B, 2 | 56 → 72 s | 4,0 → 6,8 | 347 → 817 | 0 → 0 |
| B, 6 | 57 → 72 s | 5,7 → 8,5 | 570 → 1 148 | 0 → 0 |
| A mit Feuer statt Licht auf Platz 1, 2 | nachher 71 s | 6,5 | 792 | 1 von 4 |

Der Auftraggeber brauchte mit B 40 s, wo der Pilot 56 braucht. Mit demselben Verhältnis (0,71) sind es jetzt rund 68 s mit A und 51 s mit B. Das `band` der Mission (43) ändert daran nichts, nachgemessen.
Die Sanduhr hält ab dem Halt mit A 1,9 bis 3,8 s, mit B 0,5 bis 2,1 s. Der Pilot zielt immer auf sie und zerbricht sie jedes Mal; wer das nicht tut, gibt Kronos je Rücklauf bis zu 7 % zurück.

## 43. Herzwerk als Mission 10: Gegner und Wächter (27.12.2026)

Das Herzwerk ist jetzt Mission 10 und Echo das Finale. Anlass für neue Werte: Mit der Ausrüstung, mit der der Auftraggeber dort ankommt, waren die Gegner vor dem
Boss nur noch Opfer. Gemessen mit Pilot 6 bis zum Boss: eine Sentinel (`posten`; 4 692 Schaden/s, Attribute 8, 1 Wingman; sechs Reihen, vorher drei) und eine voll
ausgebaute Seraph (8 663 Schaden/s, vier Reihen, vorher drei).

`band` an der Mission (`js/data/umbau.js`): `grund` 2,5 (festes Vielfaches des Lebens gewöhnlicher Gegner), `ref` 50 → 30, `max` 2 → 2,5. Hindernisse und Geschütze
bleiben, wie sie sind. Die Wächter haben festes Leben ohne Band: Doorman 12 500 → 10 000, Nurse bleibt bei 14 000 (vorher kam auf beide
bis zum Doppelten dazu). Ihre Zeit in der Panzerung (`zeit`) sinkt von 22 auf 12,5 s, sonst dauerten sie mit jedem starken Schiff rund 19 s.

| Wert, vorher → nachher | Sentinel | Seraph |
|---|---|---|
| Lebenszeit eines Gegners im Bild | 1,8 → 3,3 s | 1,4 → 2,4 s |
| Gegner, die vor ihrem Ende schießen, alle Arten | 9 → 21 % | 7 → 13 % |
| davon Toothling / Windup | 3 → 40 % / 42 → 71 % | 0 → 12 % / 34 → 63 % |
| Doorman | 19,7 → 12,1 s (11 bis 14) | 18,7 → 10,4 s |
| Nurse | 19,8 → 11,9 s (11 bis 15) | 18,7 → 10,7 s |
| Treffer je Etappe | 5,0 → 3,2 | 3,6 → 2,3 |
| verlorene Etappen | 1 von 9 → 0 von 18 | 0 von 9 → 0 von 12 |
| Gegner zugleich, Mittel / höchstens | 2,1 / 7 → 3,2 / 12 | 1,9 / 5 → 2,3 / 9 |

Koppler, Stachler und Jäger schießen in dieser Zählung nie, sie wirken anders. Der Schaden der Gegner ist unverändert. Die Szenarien auf Platz 10 schafft Pilot 6 weiter im
ersten Anlauf (drei Reihen, tiefster Stand im Bosskampf 15 bis 73 %). Die 3,9 und 3,2 s aus dem Flugbericht des Auftraggebers ließen sich mit diesem Stand nicht nachstellen. Kein anderes Level trägt `band`; Mission 1 bis 9 rechnen wie vorher.
