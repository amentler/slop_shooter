# Wirtschaft – Einnahmen, Preise, Kaufkraft

**Einnahmen und Budgets je Mission: überholt durch `GELDKURVE.md` (25.12.2026).** Die Preise hier gelten weiter.

Stand: 23.12.2026, Balancing-Agent. Nur Konzept, kein Code, keine Datei geändert. Grundlage: `BALANCE.md`, `SCHIFFE.md`,
`WAFFEN.md`, `CRAFTING.md`, `GEGNER.md`, `SPIELDEFINITION.md`, `js/data/*` (Stand main `40e58d0`) und eine eigene
Kampagnenmessung (Abschnitt 0). Bausteine nach `CRAFTING.md`, Gegenstandsmodell und Fassungen nach `WERKSTATT.md`; Abweichungen davon sind in 2.6 und 2.8 benannt.

Vorgabe des Auftraggebers (Größenordnungen, die Verhältnisse zählen):

- erster, auch gescheiterter Flug ≈ 10 000;
- Maximalausstattung (bestes Schiff, alle Upgrades) ≈ 5 Mio;
- Gesamtausgaben Mission 1–10 mit Schiffswechseln und Zwischenkäufen 7–10 Mio;
- nach **jedem** Flug mehrere Käufe und Crafting-Schritte, die das Schiff deutlich spürbar besser machen.

**Alle neuen Werte sind gerechnet, nicht gemessen.** Gemessen ist nur der heutige Stand (Abschnitt 0).

**Tempo:** Zehn Missionen in 1–2 Stunden. Gerechnet wird deshalb mit **1,5 Versuchen je Mission** (früher 2,5) und 8–10 Waffen je Sieg;
das ergibt rund 80 Minuten (1.4). Die Gesamtausgaben sinken damit auf rund 6 Mio, unter die 7–10 Mio aus der älteren Vorgabe.

## 0. Messung des heutigen Stands

`tools/balance`, `m=camp`, 6 Zufallsreihen, Pilot 2 (gut, kauft) und Pilot 1 (schwach, kauft nie), eigener Server-Port.

| | M1 | M2 | M3 | M4 | M5 | M6 |
|---|---|---|---|---|---|---|
| Eingesammelt bei Sieg, ohne Prämie (gut / schwach) | 655 / 643 | 1338 / 1345 | 2100 / 1968 | 3252 / 2986 | 5388 / 5244 | 6906 / 7139 |
| Eingesammelt bei Niederlage (schwach) | – | – | 1221 | 1006 | 1789 | 1777 |
| Niederlage in % des Siegs | – | – | 62 % | 34 % | 34 % | 25 % |
| Flugdauer Sieg / Niederlage (s) | 85 / – | 114 / – | 107 / 84 | 130 / 80 | 158 / 88 | 171 / 99 |
| Waffen-Drops je Siegflug (gut) | 4,2 | 5,0 | 5,0 | 6,2 | 6,8 | 6,8 |
| Dauerschaden zu Missionsbeginn (gut / schwach) | 118 / 43 | 156 / 100 | 186 / 120 | 204 / 135 | 231 / 156 | 281 / 202 |
| Hülle + Schild zu Missionsbeginn (gut / schwach) | 150 / 150 | 159 / 154 | 263 / 161 | 382 / 163 | 540 / 166 | 699 / 177 |

Abschüsse laut `levels.js`: M1 73 Gegner. Heutige Münzsumme der Gegner je Mission ohne Faktor (Summe `credits` der Wellen
samt Nachwuchs, aus `BALANCE.md` zurückgerechnet): 581 / 1069 / 1728 / 934 / 1015 / 1550.

Folgerungen: Ein Sieg bringt heute 650–7000, eine Niederlage ein Viertel bis zwei Drittel davon – Faktor 25–35 unter dem
Ziel. Niederlagen enden nach gut der halben Flugzeit.

## 1. Einnahmenkurve

### 1.1 Kenngröße W und Aufteilung

**W(m)** = was ein üblicher Pilot bei einem Sieg in Mission m einsammelt (80 % der Gegner-Münzen, alles vom Boss, die
Prämie), ohne Erstabschluss-Bonus. Wachstum ×1,65 je Mission, Start 20 000.

| Anteil | von W | Regel |
|---|---|---|
| Gegner-Münzen (eingesammelt) | 55 % | fallen im Flug, bleiben bei Niederlage |
| Zwischengegner | 10 % | je Etappenende einer; bis es sie gibt, liegt der Anteil bei den Gegnern |
| Boss | 15 % | beim Sieg wird alles gutgeschrieben, was noch im Bild liegt (wie heute) |
| Missionsprämie | 20 % | anteilig je Etappe 25 / 25 / 50 % (bei zwei Etappen 40 / 60); abgeschlossene Etappen zählen auch bei Niederlage |
| Erstabschluss-Bonus | +25 % | einmal je Mission, zusätzlich zu W |

Möglicher Gegner-Topf einer Mission (alles, was fallen kann) = 0,65 W / 0,8 = **0,8125 W**.

### 1.2 Tabelle (Tausend Credits)

| M | W | Gegner | Zw.-Gegner | Boss | Prämie | Erstbonus | Sieg, erster Abschluss (1,25 W) | Niederlage Ø (0,45 W) | Wiederholung nach Abschluss (0,5 W) |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 20 | 11,0 | 2,0 | 3,0 | 4,0 | 5,0 | 25,0 | 9,0 | 10,0 |
| 2 | 33 | 18,2 | 3,3 | 5,0 | 6,6 | 8,3 | 41,3 | 14,9 | 16,5 |
| 3 | 54 | 29,7 | 5,4 | 8,1 | 10,8 | 13,5 | 67,5 | 24,3 | 27,0 |
| 4 | 90 | 49,5 | 9,0 | 13,5 | 18,0 | 22,5 | 112,5 | 40,5 | 45,0 |
| 5 | 150 | 82,5 | 15,0 | 22,5 | 30,0 | 37,5 | 187,5 | 67,5 | 75,0 |
| 6 | 245 | 134,8 | 24,5 | 36,8 | 49,0 | 61,3 | 306,3 | 110,3 | 122,5 |
| 7 | 400 | 220 | 40 | 60 | 80 | 100 | 500 | 180 | 200 |
| 8 | 660 | 363 | 66 | 99 | 132 | 165 | 825 | 297 | 330 |
| 9 | 1090 | 600 | 109 | 164 | 218 | 273 | 1363 | 491 | 545 |
| 10 | 1800 | 990 | 180 | 270 | 360 | 450 | 2250 | 810 | 900 |
| Summe | 4542 | | | | | | 5678 | | |

Niederlage nach Fortschritt (drei Etappen, Gegner gleichmäßig verteilt): mitten in Etappe 1 ≈ 0,10 W · Etappe 1 geschafft
0,28 W · mitten in Etappe 2 ≈ 0,38 W · Etappe 2 geschafft 0,57 W · am Boss gescheitert 0,75 W. Gewichtet (20 / 30 / 25 / 25 %)
0,49 W; gerechnet wird mit **0,45 W**. Solange es keine Etappen gibt (keine Teilprämie), sind es etwa 0,35 W.

Erster Flug: Niederlage 2 000–15 000, im Mittel 9 000; Sieg 25 000. Das trifft „≈ 10 000 im gescheiterten ersten Flug".

### 1.3 Wiederholung und Farmen

- Fehlversuche in einer **noch nicht abgeschlossenen** Mission: voller Ertrag, unbegrenzt. Das ist die gewollte Aufholhilfe;
  sie begrenzt sich selbst, weil der Spieler dabei stärker wird und gewinnt.
- **Abgeschlossene** Mission erneut: alles ×0,5 (Gegner, Boss, Prämie), kein Erstbonus. Ein sicherer Sieg in der Vormission
  bringt damit 0,5 × W(m−1) = 0,30 W(m) – weniger als eine Niederlage in der aktuellen (0,45 W) und mit schlechteren
  Waffen-Drops. Farmen ist erlaubt, aber nie der beste Weg.

### 1.4 Summe über die Kampagne

Je Mission: Sieg 1,25 W + (Versuche − 1) × 0,45 W.

| Versuche je Mission | Faktor | Summe M1–10 | Summe M1–6 |
|---|---|---|---|
| 1 | 1,25 W | 5,68 Mio | 0,74 Mio |
| **1,5 (Leitfall)** | 1,475 W | **6,70 Mio** | 0,87 Mio |
| 2,5 | 1,925 W | 8,74 Mio | 1,14 Mio |
| 4 | 2,6 W | 11,81 Mio | 1,54 Mio |

Aufsummiert nach Mission (Tausend): 1 Versuch 25 / 66 / 134 / 246 / 434 / 740 / 1240 / 2065 / 3428 / 5678 ·
**1,5 Versuche 30 / 78 / 158 / 291 / 512 / 873 / 1463 / 2437 / 4045 / 6700** ·
2,5 Versuche 39 / 102 / 206 / 379 / 668 / 1140 / 1910 / 3180 / 5278 / 8743.

Spielzeit im Leitfall:

| Anteil | Minuten |
|---|---|
| Flug der zehn Siege (M1–6 gemessen 85–171 s, dazu Etappen; M7–10 geplant 260–290 s) | 34 |
| fünf Niederlagen | 9 |
| Werkstatt, 15 Besuche zu 2–3 min | 35 |
| **zusammen** | **knapp 80** |

Mission 9 und 10 liefern 64 % aller Credits – dasselbe Muster wie bei den Waffen-Äquivalenten (dort 80 %). Folge: Der
Endausbau wird erst mit den Einnahmen aus Mission 10 fertig (Abschnitt 2.9).

### 1.5 Münzen im Flug

Mittlerer Wert je Abschuss: M1 ≈ 220 (16 250 auf 73 Gegner), M10 ≈ 5 800. Die Zahl der Objekte bleibt wie heute klein, nur
ihr Wert und Aussehen wächst.

| Objekt | Wert | fällt von |
|---|---|---|
| kleine Münze | unter 100 | Mine, Scherbe, Meteorit |
| Münze | 100–499 | kleine Gegner |
| Goldmünze | 500–2 499 | mittlere Gegner |
| Kristall | 2 500–9 999 | dicke Gegner, späte Missionen |
| großer Kristall | 10 000–99 999 | Zwischengegner, Boss |
| Sternkern | ab 100 000 | Boss ab Mission 8 |

Regeln: je Abschuss 1 Objekt (klein), 2 (mittel), 3–5 (dick), Zwischengegner 8, Boss 16; der Wert wird gleichmäßig verteilt,
das Aussehen folgt dem Wert des Objekts. Werte auf 5 gerundet. Höchstens etwa 40 Objekte gleichzeitig im Bild.

## 2. Preisliste

### 2.1 Schiffe (20, kein Verkauf, keine Inzahlungnahme)

Schiffe bleiben im Besitz; man kann jederzeit zurückwechseln. Attributpunkte, Ausrüstung und Waffen wandern mit
(`SCHIFFE.md` 5.2 ist Voraussetzung). Leitlinie: Ein Klassenschiff kostet 25–35 % der bis dahin aufsummierten Einnahmen.

| Klasse | frei ab | Schiffe und Preise |
|---|---|---|
| Einstieg | Start | Vanguard 0 · Stilett 12 000 · Elster 20 000 · Igel 28 000 · Phantom 25 000 (Vorgabe des Auftraggebers) |
| Mittelklasse | 3 Missionen | Falke 56 000 · Tandem 66 000 · Salamander 74 000 · Dynamo 88 000 · Bollwerk 98 000 · Corsair 120 000 (Wunsch des Auftraggebers: rund 30 % billiger; die Rechnungen in 2.9 und 3 stehen noch auf den alten Preisen) |
| Oberklasse | 5 | Orakel 280 000 · Mantikor 330 000 · Nest 380 000 · Koloss 430 000 · Sturmvogel 480 000 |
| Endspiel | 7 (Aegis 8) | Seraph 800 000 · Hekate 900 000 · Gletscher 1 000 000 · Aegis 1 200 000 |

Alle 20 zusammen 6,62 Mio – Sammelziel nach der Kampagne, kein Pflichtweg. Üblicher Weg: Vanguard → Mittelklasse (125 000) →
Oberklasse (380 000) → Aegis (1 200 000) = 1,705 Mio. Im Spiel kostet die Aegis 750 000 (`BALANCE.md` 17.7).

### 2.2 Grundbausteine (13, nach `CRAFTING.md` Abschnitt 2)

Neu angesetzt für 1,5 Versuche und nach der Vorgabe „viel billiger" (gebaut sind 500–2 000), rund ein Drittel der früheren Preise:

| Stoffe | Formgeber | Wirkungen |
|---|---|---|
| Licht 1 000 · Feuer 1 500 · Eis 1 500 · Blitz 1 500 | Energieblase 500 · Energiestrahl 1 500 · Schnellfeuer 1 200 | Streulauf 1 200 · Scharfschützengewehr 1 200 · Pendellauf 1 500 · Suchdrohnen 2 000 · Marker 1 500 · Kanone 2 000 |

Mittel 1 400. **Höhere Stufen direkt kaufen** (neu, Vorschlag): Preis(n) = Preis(1) × 1,7^(n−1). Der Händler führt Stufen
bis H = **Mission − 1** (mindestens 1, höchstens 8; Mission = höchste freigeschaltete), damit die fehlende Hälfte eines Paars immer
kaufbar ist. Stufe 9 nur als Drop oder Crafting, Stufe 10 nur Crafting [A].

**Gebaut (gilt, bis die 13 Bausteine kommen; der Faktor 1,7 oben ist nach „zu billig hochzustufen“ [A] überholt):** Bezahlt wird nach der
Zahl der insgesamt gekauften Stücke einer Basiswaffe. Stück 1–2 kostet den Grundpreis, 3–4 das 3-, 5–8 das 8-, 9–16 das 20-, 17–32 das
50-Fache (`SP.DEALER`). Eine Stufe aus dem Nichts kostet so das 1 / 2 / 6 / 23 / 99 / 449-Fache (Stufe 1–6) statt 1 / 2 / 4 / 8 / 16 / 32.
Vorrat bis Stufe 2/3/3/4/4/5/6 nach 0–6 Missionen. Einzelkauf und Stufenkauf rechnen gleich, Verkaufen bringt nie Gewinn.

| Stufe | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Faktor | 1 | 1,7 | 2,9 | 4,9 | 8,4 | 14,2 | 24,1 | 41 |
| Preis im Mittel | 1 400 | 2 400 | 4 000 | 6 900 | 11 700 | 19 900 | 33 800 | 57 400 |
| Credits je Äquivalent | 1 400 | 1 200 | 1 000 | 860 | 730 | 620 | 530 | 450 |

Der Mengenrabatt ist gewollt: Selbst verschmelzen (×2 je Stufe) bleibt teurer als die fertige Stufe, also kauft man spät
gezielt einen fehlenden Baustein, statt Stufe-1-Teile zu stapeln.

### 2.3 Rezepte

400 je Rezept, immer 10 unbekannte (`WAFFEN.md` 4.4). Die Liste hat 217 Rezepte (`CRAFTING.md` 3.10), alle zusammen 86 800; üblich 60 Stück = 24 000. Seit das Probieren an
der Werkbank nichts kostet, ist der Kauf nur eine Abkürzung; die Beispielrechnungen in 3 rechnen noch mit 1 500. Meisterrezepte erscheinen
beim Händler nach Mission 5.
Entdeckerlohn: 100, einmal je selbst gefundenem Rezept der Liste (`SP.FIND_LOHN`), zusammen höchstens 21 700. Er liegt unter dem Kaufpreis, weil Probieren kostenlos ist. Gezahlt wird nur, wenn der Spieler jeden Baustein schon besaß, einzeln oder in einer Waffe: Die Grundzutaten liegen von Anfang an auf der Werkbank, ihr Durchprobieren wäre sonst Startgeld.

### 2.4 Waffen-Upgrades (neu kaufbar)

Preis steigt mit der Zahl der schon gekauften Upgrades derselben Art (n = 0, 1, 2 …): Feuerrate 3 000 × 1,3^n,
Krit 1 600 × 1,3^n (gebaut; auf Wunsch des Auftraggebers verdoppelt; ganz früher + 200 n und + 100 n, die Summen unten sind noch damit gerechnet). Bedarf im Endzustand 60 statt 120, weil Upgrades bei der Fusion mitgehen (`WAFFEN.md` 1.3); aus Drops rund 20; gekauft
je 20: Feuerrate 68 000 + Krit 35 000 = **103 000**.

### 2.5 Attributpunkte

Kauf je Stufe (3 Punkte), Punkte gehören dem Piloten. Preis(Stufe) = 500 × 1,7^(Stufe−1), gerundet:

| Stufe | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Summe |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Preis | 500 | 900 | 1 500 | 2 500 | 4 200 | 7 000 | 12 000 | 20 000 | 35 000 | 60 000 | 143 600 |

Acht Attribute voll: **1 148 800**. Ein Attribut-Drop (2 Punkte) ist damit 300 (früh) bis 40 000 (spät) wert.

Energie hat auf jedem Schiff eine elfte Stufe für 100 000. **Nur die Seraph** hat bei Hülle, Schild und Energie zwei weitere Stufen
(`attrPlus` am Schiff, `SP.ATTR_EXTRA`): **250 000 und 500 000**, Wirkung je Stufe wie bisher (+8 % vom Grundwert). Alle sechs kosten 2 250 000.
Zum Vergleich: Ein erster Sieg in Mission 10 bringt rund 1,5 Mio, in Mission 11 rund 2 Mio (`GELDKURVE.md`; seit dem 27.12.2026 ist 10 das Herzwerk und 11 Echo, jede mit dem Lohn ihres Platzes: Prämie 720 000 und 1 300 000, Erstbonus 120 000 und 160 000). Die Seraph kostet 1 700 000, das nächste
Schiff, die Juggernaut, 7 500 000: Ganz ausgebaut kommt die Seraph auf gut die Hälfte davon und bleibt dahinter zurück. Die zusätzlichen Stufen gibt
es nur gegen Credits; Aufwertungen aus Beute füllen bis Stufe 10 (Energie 11), sonst wären die teuersten Stufen geschenkt. Beim Kauf eines neuen
Schiffs zählen sie wie alle Stufen zur Hälfte mit.

### 2.6 Ausrüstungsgegenstände (Modell aus `WERKSTATT.md` 5)

Übernommen: Gegenstand mit genau einem +x und einem ×(1+y); mehrere addieren x und addieren y; zwei gleiche gleicher Stufe
verschmelzen kostenlos zur nächsten; kein bezahltes Aufwerten; Fassungen je Schiff nach `WERKSTATT.md` 4.4;
Wert = (Schiffsbasis + Σx) × (1 + Attributstufen × Wirkung × (1 + Σy)).

**Abweichung 1 – acht Stufen statt vier.** Mit vier Stufen kostet das beste Stück acht Grundstücke. Die Aegis hat 16
Fassungen (10 + 6 Waffenkühler); für 1,5 Mio Ausrüstung müsste ein Grundstück dann rund 11 000 kosten – nach Mission 1
unbezahlbar – oder die Ausrüstung wäre bei bezahlbaren 3 000 nach Mission 5 fertig (16 × 8 × 3 000 = 384 000). Die
Einnahmen wachsen über die Kampagne um das 90-Fache; vier Stufen überspannen nur das 8-Fache. Acht Stufen (128 Stück)
überspannen genug. Die Wirkung je Stufe wird dafür halbiert, sodass Stufe 8 etwa der bisherigen Stufe 4 entspricht:

| Stufe | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| +x (Anteil des Stufe-1-Werts, +25 % je Stufe wie `WERKSTATT.md`) | 1,00 | 1,25 | 1,50 | 1,75 | 2,00 | 2,25 | 2,50 | 2,75 |
| y bei Geräten mit Attribut (+0,25 je Stufe statt +0,5) | 0,50 | 0,75 | 1,00 | 1,25 | 1,50 | 1,75 | 2,00 | 2,25 |
| Preisfaktor beim Händler (×1,7 je Stufe) | 1 | 1,7 | 2,9 | 4,9 | 8,4 | 14,2 | 24,1 | 41 |
| Preis bei Grundpreis 3 000 | 3 000 | 5 100 | 8 700 | 14 700 | 25 000 | 43 000 | 72 000 | 125 000 |

**Abweichung 2 – der Händler führt höhere Stufen** (wie bei den Bausteinen): Stufe ≤ Zahl der abgeschlossenen Missionen,
mindestens 1, höchstens 8. Eine Stufe anheben heißt: ein zweites Stück derselben Stufe kaufen und verschmelzen. Der Schritt
n → n+1 kostet also den Preis der Stufe n (3 000 / 5 100 / … / 72 000). Schrittweise gekauft kostet Stufe 8 das 58-Fache
des Grundpreises, direkt das 41-Fache – das ist der Aufpreis für früheren Nutzen; weggeworfen wird nichts.

Grundpreise Stufe 1 (Grundvariante; Varianten mit Zusatzeffekt +40 % wie in `WERKSTATT.md`):

| Kategorie | Grundpreis | Stufe 8 |
|---|---|---|
| Waffenkühler, Traktor | 2 000 | 82 000 |
| Antrieb (Schub-, Manöverdüse), Energie (Reaktor) | 2 500 | 105 000 |
| Schild (Kapazitätsgenerator, Schnelllader), Panzer (Verbundplatte), Kühler (Radiator) | 3 000 | 125 000 |
| Reparatur | 4 000 | 165 000 |
| Kanzel (Co-Pilot-Sitz; bleibt bei vier Stufen) | 15 000 | Stufe 4: 74 000 |

Zwei Beispielarten:

| Stufe | Kapazitätsgenerator: +x Schild, ×(1+y) | Vanguard (50, 1 Fassung) ohne / mit 5 Attributstufen | Radiator: +x Abfuhr, ×(1+y) | Corsair (19, 2 Fassungen), 5 Attributstufen |
|---|---|---|---|---|
| ohne | – | 50 / 70 | – | 28,5 |
| 1 | +25, ×1,5 | 75 / 120 | +4, ×1,25 | 47 |
| 2 | +31, ×1,75 | 81 / 138 | +5, ×1,35 | 54 |
| 4 | +44, ×2,25 | 94 / 179 | +7, ×1,55 | 68 |
| 6 | +56, ×2,75 | 106 / 223 | +9, ×1,75 | 83 |
| 8 | +69, ×3,25 | 119 / 274 | +11, ×1,95 | 100 |

- Schild und Panzer (Verbundplatte +40, sonst gleich): Das erste Stück bringt +50 %, jede weitere Stufe 10–15 % des Werts.
  Aegis voll (je zwei Stufe-8-Stücke, 10 Attributstufen): Schild (100 + 138) × 5,4 = 1 285, Hülle (190 + 220) × 5,4 = 2 214,
  zusammen 3 500 = das 23-Fache des Starts.
- **Abweichung 3 – Kühler flacher** (+4 und ×1,25, +0,1 je Stufe statt +6 und ×1,5): Mit den Werten aus `WERKSTATT.md`
  käme die Aegis auf 410 Wärmeabfuhr, der Gletscher mit drei Fassungen auf 750, bei einem Bedarf von 150–180 – Hitze wäre
  bedeutungslos. So sind es 203 (Aegis) und rund 330 (Gletscher).
- **Fester Zuschlag und kleine Schiffe:** +x wächst nur um 25 % je Stufe, y um 50 % des Startwerts – späte Stufen wirken vor
  allem über den Multiplikator und damit auf Schiffen mit hoher Basis und vielen Attributstufen. Früh hilft +x der
  Vanguard am meisten (+50 % Schild für 3 000), genau dort, wo der Kauf spürbar sein soll. Bedenklich bleibt die Summe über
  Dreifach-Fassungen (Bollwerk, Igel, Koloss): drei Stufe-8-Generatoren ergeben ×7,75 auf die Attributwirkung. Vorschlag:
  Σy je Wert bei 5 deckeln.

### 2.7 Wingmen und Sonstiges

Wingmen (höchstens 4, auch als Drop): 10 000 / 25 000 / 60 000 / 150 000 = 245 000. Startkapital 3 000 (heute 300).

### 2.8 Verkaufen

Nur beim Händler, mit Rückkauf zum selben Preis bis zum Verlassen der Werkstatt (`WERKSTATT.md` 5.6).

| Was | Erlös |
|---|---|
| Ausrüstungsgegenstände | 25 % des Händlerpreises ihrer Stufe (wie `WERKSTATT.md`) |
| Waffen und Bausteine | **50 %** des Händlerpreises ihrer Stufe (`SPIELDEFINITION.md` 8, `SP.SELL`; Stufe 9 und 10 nach derselben Formel: Faktor 70 / 119) |
| Schiffe, Rezepte, Attribute, Wingmen, Waffen-Upgrades | nicht verkäuflich |

Alle Drops eines Siegflugs in Mission 10 (9 Stück, Stufe 9) ergeben verkauft rund 440 000 = ein Viertel von W(10). Das ist mehr als
die früher angesetzten 10 %, aber nur gut die Hälfte dessen, was eine Niederlage dort einbringt; wer alles verkauft, dem fehlen die Bausteine.
Kaufen und zurückverkaufen ist nach dem Verlassen der Werkstatt immer ein Verlust.

### 2.9 Summen

**Maximalausstattung** (Listenpreis dessen, was am Ende im und am besten Schiff steckt; Waffen nur der gekaufte Teil):

| Posten | Credits |
|---|---|
| Aegis | 1 200 000 |
| Ausrüstung Stufe 8 in 16 Fassungen: 2 Schild 250 000 + 2 Energie 210 000 + 2 Panzer 250 000 + 2 Kühler 250 000 + 1 Reparatur 165 000 + 6 Waffenkühler 492 000 + Co-Pilot-Sitz Stufe 4 74 000 | 1 691 000 |
| Attribute, 8 × 143 600 | 1 148 800 |
| Gekaufte Bausteine: 3 × Stufe 8 | 172 000 |
| Waffen-Upgrades (40 gekauft) | 103 000 |
| Wingmen (4) | 245 000 |
| Rezepte (60) | 90 000 |
| **Summe** | **4 649 800** |

Probe auf den Hinweis aus `WERKSTATT.md` („Stufe 4 kostet acht Stück"): Mit vier Stufen und Grundpreis 3 000 käme die
Ausrüstung der Aegis auf 16 × 8 × 2 700 ≈ 350 000 – 7 % der Maximalausstattung und nach Mission 5 erledigt. Deshalb acht
Stufen (2.6); dann trägt die Ausrüstung ein Drittel der 5 Mio.

**Typische Kampagne** (1,5 Versuche je Mission):

| Posten | Credits |
|---|---|
| Schiffe: Dynamo 125 000 + Nest 380 000 + Aegis 1 200 000 + Phantom zum Ausprobieren 25 000 | 1 730 000 |
| Ausrüstung: Endstand 1 691 000, schrittweise gekauft × 1,3 = 2 198 000, davon ein Fünftel gefunden (−438 000), dazu Düsen und Traktor für die Schiffe davor 150 000 | 1 910 000 |
| Attribute (gut die Hälfte gekauft, Rest Drops) | 750 000 |
| Bausteine: früh 25 × Stufe 1 (35 000), Mitte 10 × Stufe 3–6 (106 000), spät 7 × Stufe 8 für die zweite Waffenlinie (402 000) | 543 000 |
| Waffen-Upgrades | 103 000 |
| Rezepte | 90 000 |
| Wingmen (1–2 gekauft) | 35 000 |
| **Summe Pflichtweg** | **5 161 000** |
| zweites Endspiel-Schiff (Hekate) nach Mission 10 | 900 000 |
| **Summe mit Kür** | **6 061 000** |

Gegenrechnung: Einnahmen 6 700 000 + Verkauf übriger Ausrüstung rund 50 000 + Verkauf übriger Waffen rund 270 000 + Entdeckerlohn
30 000 + Startkapital 3 000 = 7 053 000. Rest 992 000 (14 %) – er fließt in weitere Stufe-8-Bausteine oder in die Schiffssammlung.
Gespart wird gegenüber der Rechnung mit 2,5 Versuchen fast nur bei Bausteinen und Waffen-Upgrades: Mehr und höhere Funde ersetzen
den Kauf. Schiffe, Ausrüstung und Attribute behalten ihre Preise, damit die Maximalausstattung bei rund 5 Mio bleibt.

Zeitlicher Verlauf: Bis zum Sieg in Mission 10 sind 4,05 Mio + eine halbe Niederlage (0,4 Mio) = 4,45 Mio eingenommen; der Sieg
bringt weitere 2,25 Mio. Der letzte Teil des Ausbaus (Waffenkühler Stufe 8, zweites Schiff) fällt also in die Zeit nach dem ersten
Sieg über Mission 10 – wie bei den Waffen, deren Stufe 10 auch erst dann entsteht.

Guter Spieler (1 Versuch, 5,68 Mio): Der Pflichtweg ist auch ohne Niederlage bezahlt, mit rund 0,5 Mio Reserve.

## 3. Kaufkraft nach jedem Flug

### 3.1 Zielgröße

Kampfkraft K = Dauerschaden × Haltbarkeit (Hülle + Schild). Ziel im Mittel der Kampagne: **Einkauf nach Niederlage +10–20 %,
nach Sieg +25–40 %**, früh mehr. Mehr geht rechnerisch nicht dauerhaft: 15 Niederlagen-Einkäufe zu +13 % und 10
Sieg-Einkäufe zu +32 % ergäben ×100 allein aus Käufen; dieses Konzept liefert aus Käufen ×50–70 (Schaden ×3–4, Haltbarkeit ×17), früh mehr, spät weniger. Die Gegner müssen das mitgehen
(Abschnitt 5). „+20 % je Niederlage" über die ganze Kampagne ergäbe ×445.

### 3.2 Einkaufskörbe

Preise aus Abschnitt 2; Wirkung überschlagen. D = Dauerschaden, H = Haltbarkeit. Bausteine sind in dieser Tafel noch mit den alten,
dreimal so hohen Preisen angesetzt: Jeder Korb wird mit 2.2 billiger, das Übrige reicht je Flug für ein bis zwei Posten mehr.

| M | nach | Kasse | Korb | Summe | Wirkung |
|---|---|---|---|---|---|
| 1 | Niederlage | 9 000 | Schnellfeuer 3 500 · Kapazitätsgenerator 3 000 · Rezept 1 500 · Attribut Hülle 500 | 8 500 | D +15 %, H +22 % |
| 1 | Sieg | 25 000 | Streulauf 3 500 + Licht 2 500 · 2 Rezepte 3 000 · Kapazitätsgenerator 3 000 · Verbundplatte 3 000 · Schubdüse 2 500 · Waffenkühler 2 000 · Feuerrate 1 500 · 4 Attributstufen 2 800 | 23 800 | D +30 %, H +75 % |
| 2 | Niederlage | 14 900 | Energiestrahl 4 500 · Verbundplatte 3 000 · Feuerrate 1 700 · Rezept 1 500 · 2 Attributstufen 4 000 | 14 700 | D +15 %, H +22 % |
| 2 | Sieg | 41 300 | Feuer 5 000 + Kanone 6 000 + Energiestrahl 4 500 · 2 Gerätestufen (1 → 2) 6 000 · Reaktor 2 500 · 2 Feuerrate 3 600 · 3 Attributstufen 8 200 · 2 Rezepte 3 000 | 38 800 | D +35 %, H +30 % |
| 3 | Niederlage | 24 300 | Eis 5 000 (mit Feuer zu Wasser: beschlägt Spiegel-Gegner) · Gerätestufe 2 → 3 5 100 · Waffenkühler 2 000 · 2 Krit 1 700 · 2 Attributstufen 6 700 · Rezept 1 500 | 22 000 | D +15 %, H +12 % |
| 3 | Sieg | 67 500 | 3 Gerätestufen 15 300 · 2 Waffenkühler 4 000 · 3 Bausteine 13 000 · 3 Feuerrate 6 300 · 4 Attributstufen 22 400 · 2 Rezepte 3 000 – oder Phantom 25 000 | 64 000 | D +30 %, H +25 % |
| 4 | Niederlage | 40 500 | Baustein St. 2 7 300 · 2 Gerätestufen (3 → 4) 17 400 · 2 Attributstufen 14 000 · Rezept 1 500 | 40 200 | D +10 %, H +10 % |
| 4 | Sieg | 112 500 | 4 Gerätestufen (bis 5) 46 800 · Blitz und Marker St. 2 18 000 · 3 Attributstufen 31 000 · 4 Upgrades 9 000 · 3 Rezepte 4 500 – oder Falke 80 000 | 109 300 | D +30 %, H +20 % |
| 5 | Niederlage | 67 500 | Baustein St. 3 12 400 · 2 Gerätestufen (4 → 5) 29 400 · Attributstufe 12 000 · 3 Feuerrate 8 000 · 2 Rezepte 3 000 | 64 800 | D +12 %, H +8 % |
| 5 | Sieg | 187 500 | Corsair 170 000 (vierter Waffenplatz, zwei Kühlerfassungen) · Radiator St. 3 8 700 · 2 Rezepte 3 000 | 181 700 | D +30 %, H +20 % |
| 6 | Niederlage | 110 300 | 2 Bausteine St. 4 42 000 · 2 Gerätestufen (5 → 6) 50 000 · Attributstufe 12 000 · 3 Upgrades 6 000 | 110 000 | D +15 %, H +6 % |
| 6 | Sieg | 306 300 | 4 Gerätestufen (5 → 6) 100 000 · 2 Radiatoren St. 5 50 000 · 3 Bausteine St. 4 63 000 · 3 Attributstufen 75 000 · 5 Upgrades 15 000 – oder Orakel 280 000 | 303 000 | D +25 %, H +15 % |
| 7 | Niederlage | 180 000 | 2 Bausteine St. 5 72 000 · 2 Gerätestufen (6 → 7) 86 000 · Attributstufe 20 000 | 178 000 | D +12 %, H +6 % |
| 7 | Sieg | 500 000 | Nest 380 000 · 2 Gerätestufen (6 → 7) 86 000 · Upgrades 20 000 – oder Sturmvogel 480 000 | 486 000 | D +20 %, H +12 % |
| 8 | Niederlage | 297 000 | 2 Bausteine St. 6 122 000 · 3 Gerätestufen (6 → 7) 129 000 · Attributstufe 9 35 000 | 286 000 | D +12 %, H +5 % |
| 8 | Sieg | 825 000 | 5 Gerätestufen (7 → 8) 360 000 · 3 Bausteine St. 6 183 000 · 2 Attributstufen 10 120 000 · Wingman 60 000 · 10 Upgrades 40 000 – oder Seraph 800 000 | 763 000 | D +20 %, H +12 % |
| 9 | Niederlage | 490 500 | 2 Bausteine St. 7 210 000 · 3 Gerätestufen (7 → 8) 216 000 · Attributstufe 10 60 000 | 486 000 | D +12 %, H +5 % |
| 9 | Sieg | 1 362 500 | Aegis 1 200 000 (fünfter Platz, je zwei Fassungen) · Baustein St. 7 105 000 · Upgrades 25 000 | 1 330 000 | D +25 %, H +25 % |
| 10 | Niederlage | 810 000 | 2 Bausteine St. 8 350 000 · 4 Gerätestufen (7 → 8) 288 000 · 2 Attributstufen 10 120 000 · Upgrades 30 000 | 788 000 | D +10 %, H +5 % |
| 10 | Sieg | 2 250 000 | 6 Waffenkühler auf St. 8 288 000 · 4 Bausteine St. 8 700 000 · Hekate 900 000 · Attribute 240 000 | 2 128 000 | Endausbau |

Die Wirkung ist früh groß und nimmt ab: Das erste Gerät bringt +50 % seines Werts, eine späte Gerätestufe 10–15 % eines von
zwei Werten. Spät trägt der Schaden (Bausteine, Upgrades, Schiff) die Spürbarkeit, K wächst je Niederlage um 15–20 %, je
Sieg um 30–55 %. Die Spalte ist ein Überschlag; die Abnahme in W2 misst sie nach.

### 3.3 Nie „nichts Bezahlbares", nie „alles gekauft"

- **Untergrenze:** Rezept 1 500, Attributstufe ab 500, Baustein ab 1 500, Krit-Upgrade ab 800. Selbst der früheste Tod in
  Mission 1 (≈ 2 000) reicht für zwei Posten; ab Mission 2 reicht jede Niederlage für mindestens vier.
- **Obergrenze:** Angebot je Phase gegen aufsummierte Einnahmen (1,5 Versuche): nach Mission 4 sind 291 000 eingenommen;
  kaufbar sind sechs Mittelklasse-Schiffe (715 000), Gerätestufen bis 4 für neun Fassungen (≈ 165 000), Attribute bis
  Stufe 7 (229 000) – zusammen knapp das Vierfache. Nach Mission 8: 2,44 Mio gegen 20 Schiffe (6,62 Mio), Ausrüstung bis Stufe 8 (1,7 Mio),
  Attribute (1,15 Mio), Bausteine.
- **Nach Mission 10** bleibt der Bausteinkauf (Stufe 8 für weitere Stufe-10-Waffen) und die Schiffssammlung (6,62 Mio).
- Jede Gerätestufe und jede Schiffsklasse erscheint dann, wenn eine Niederlage ein bis drei Stück und ein Sieg mehrere bezahlt.

## 4. Drops im Flug neben Münzen

### 4.1 Häufigkeit und Wert je Siegflug

Waffen: **8–10 je Sieg in jeder Mission** (gerechnet mit 9), rund die Hälfte davon Waffen, die Gegner getragen haben (`WAFFEN.md` 5.6); eine
Fusion zählt so viel wie ihre Bausteine. Stufen mit 60 / 40 % bzw. 30 / 50 / 20 % verteilt. Waffenwert = Händlerpreis der Stufe (2.2).

| M | Waffen-Drops | Stufen | Wert der Waffen (Händlerpreis) | zum Vergleich W | Attribut-Drops (je 2 Punkte) | Waffen-Upgrades | Ausrüstung |
|---|---|---|---|---|---|---|---|
| 1 | 9 | 1 | 13 000 | 20 000 | 2,0 | 1,0 | Boss: 1 × Stufe 1 |
| 2 | 9 | 1 | 13 000 | 33 000 | 2,5 | 1,2 | 1 × Stufe 1–2 |
| 3 | 9 | 1–2 | 16 000 | 54 000 | 2,4 | 1,2 | 1–2 × Stufe 2–3 |
| 4 | 9 | 2–3 | 27 000 | 90 000 | 2,9 | 1,3 | 1–2 × Stufe 3–4 |
| 5 | 9 | 3–4 | 46 000 | 150 000 | 3,1 | 1,4 | 2 × Stufe 4–5 |
| 6 | 9 | 4–6 | 107 000 | 245 000 | 3,3 | 1,5 | 2 × Stufe 5–6 |
| 7 | 9 | 5–7 | 182 000 | 400 000 | 3,3 | 1,5 | 2 × Stufe 6–7 |
| 8 | 9 | 6–8 | 309 000 | 660 000 | 3,3 | 1,5 | 2 × Stufe 7–8 |
| 9 | 9 | 8–9 | 663 000 | 1 090 000 | 3,5 | 1,6 | 2 × Stufe 8 |
| 10 | 9 | 9 | 882 000 | 1 800 000 | 3,5 | 1,6 | 2–3 × Stufe 8, selten Variante mit Zusatzeffekt |

Ausrüstung droppt nicht zufällig, sondern fest: Zwischengegner mit 50 %, Boss beim Sieg sicher. Stufe = die beim Händler
gerade höchste (70 %) oder eine darüber (30 %); jedes Fundstück verschmilzt mit einem gleichen, nichts ist Abfall. Wingman-Drop wie heute
(0,26 je Flug). Die Waffen-Drops sind zu Händlerpreisen etwa halb so viel wert wie die Münzen.

### 4.2 Gefunden gegen gekauft

Zuwachs vom Start (eine Energieblase, 43 Schaden/s, Haltbarkeit 150) zum Endzustand (≈ 4 500 Schaden/s, Haltbarkeit 3 500),
logarithmisch aufgeteilt:

| Quelle | gefunden und gecraftet | gekauft |
|---|---|---|
| Schaden ×105 | Plätze 1 → 3 füllen ×3 · Fusionen ×1,9 · Waffenstufe 9–10 ×4,7 · ein Drittel der Upgrades ×1,3 = ×35 | Plätze 3 → 5 ×1,67 · Schiffsfaktor ×1,05 · zwei Drittel der Upgrades und Kühlung ×1,7 = ×3 |
| Haltbarkeit ×23 | halbe Attribute ×1,34 | Schiff ×1,9 · Ausrüstung ×6,7 · halbe Attribute ×1,34 = ×17 |
| Anteil am Gesamtzuwachs | 49 % | 51 % |

Das trifft den Vorschlag „etwa die Hälfte aus Funden, die Hälfte aus Käufen": Schaden kommt überwiegend aus Funden,
Haltbarkeit überwiegend aus Käufen.

### 4.3 Anschluss an die Waffenstufen (Grundwaffen-Äquivalente)

| | Äquivalente |
|---|---|
| Bedarf fünf Plätze (zwei Zweier Stufe 10, drei Dreier Stufe 9; `BALANCE.md` 6) | 4 352 |
| Zweite Waffenlinie für zwei Plätze wegen Klima (zwei Dreier Stufe 9; `CRAFTING.md` 5.5) | 1 536 |
| **Bedarf** | **5 888** |
| Angebot aus Drops, 1,5 Versuche (9 je Sieg = 5 080, dazu Niederlagen mit 45 %) | 6 200 |
| davon nutzbar (13 Bausteine, leichte Lenkung zu ausgerüsteten Bausteinen, `WAFFEN.md` 5.3: ≈ 80 %) | rund 5 000 |
| **Lücke mit zweiter Linie** | **rund 900** |

Eine Waffenlinie (4 352) kommt also ohne Kauf aus. Die Lücke der zweiten wird gekauft, am günstigsten als Stufe 8 (128 Äquivalente
für 57 400): sieben Bausteine = 402 000, der Posten „Bausteine spät" in 2.9. Die zweite Linie bringt im passenden Klima bis +12,5 %.
Fast die Hälfte des Angebots fällt erst in Mission 10; Stufe 10 entsteht deshalb wie bisher am Ende.

## 5. Gegnerstärke passend zur Kaufkraft

### 5.1 Erwartete Kampfkraft zu Missionsbeginn

M1–M6 gemessen (Abschnitt 0, heutige Preise – die sofortige Stufe W1 skaliert Einnahmen und Preise gemeinsam, das Verhältnis
bleibt). M7–M10 gerechnet: Plätze × Grundschaden (70–78) × 1,2^(Stufe−1) × Upgrade-Faktor × Schiffsfaktor.

| M | Schiff, Plätze | übliche Waffenstufe | Dauerschaden 2,5 Versuche | Dauerschaden 1 Versuch | Haltbarkeit (neue Ausrüstung) |
|---|---|---|---|---|---|
| 1 | Vanguard, 1–2 | 1 | 45–85 | 45–85 | 150 |
| 2 | Vanguard, 3 | 1 | 150 | 150 | 220 |
| 3 | 3 | 1–2 | 200 | 190 | 330 |
| 4 | 3 | 2 | 260 | 210 | 480 |
| 5 | 3 | 2–3 | 350 | 240 | 700 |
| 6 | 4 (Corsair) | 3–4 | 480 | 300 | 1 000 |
| 7 | 4 | 5 | 800 | 600 | 1 400 |
| 8 | 4 | 6 | 1 150 | 900 | 1 900 |
| 9 | 4–5 | 7–8 | 1 900 | 1 500 | 2 500 |
| 10 | 5 (Aegis) | 8–9 | 3 300 | 2 600 | 3 100 |
| Ende | 5 | 9–10 | 4 500 | – | 3 500 |

Mit 1,5 Versuchen und den höheren Drop-Stufen (4.1) liegt der Schaden zwischen beiden Spalten oder darüber; das misst W3 nach, bevor
Faktoren aus 5.2 geändert werden.

### 5.2 Faktoren

`hpMul` folgt dem Schaden (Bezug M6: 4,2 bei 480), leicht darunter angesetzt, damit der gute Spieler mit weniger Drops im
ersten Versuch durchkommt. `dmgMul` folgt der Haltbarkeit so, dass die Zahl der verkraftbaren Treffer über die Kampagne
auf das 2,6-Fache wächst (Geschossdichte wächst mit).

| M | hpMul heute / `BALANCE.md` | hpMul neu | dmgMul heute / `BALANCE.md` | dmgMul neu (mit Ausrüstungsgegenständen) | Boss-Leben neu |
|---|---|---|---|---|---|
| 1 | 1 | 1 | 1 | 1 | 900 |
| 2 | 1,4 | 1,4 | 1,1 | 1,1 | 1 900 |
| 3 | 1,7 | 1,7 | 1,15 | 1,4 | 3 400 |
| 4 | 3 | 3 | 1,3 | 1,8 | 4 800 |
| 5 | 4 | 4 | 1,4 | 2,3 | 5 400 |
| 6 | 4,2 | 4,2 | 1,2 | 3 | 9 000 |
| 7 | 6 | **7** | 1,3 | 4 | 25 000 |
| 8 | 9 | **10** | 1,4 | 5,3 | 38 000 |
| 9 | 14 | **16** | 1,5 | 6,7 | 60 000 |
| 10 | 20 | **26** | 1,6 | 8 | 100 000 |

Abweichung von `BALANCE.md` 8 (6 / 9 / 14 / 20, Boss ×1,5 je Mission):

- **hpMul höher**, weil der Spieler mehr kaufen kann als dort angenommen: Feuerrate- und Krit-Upgrades sind kaufbar, das
  Vier-Platz-Schiff kommt schon nach Mission 5, Stufe-7/8-Bausteine schließen Lücken, das passende Klima bringt bis +12,5 %.
  Der Schaden wächst von Mission 6 bis Mission 10 auf das 6,9-Fache (480 → 3 300); der Ausgangswert liegt höher als dort angenommen (480 statt 250–350).
- **Boss-Leben** ≈ 30–35 s × erwarteter Dauerschaden statt ×1,5 je Mission; sonst fällt der Boss von Mission 10 in 14 s.
- **dmgMul viel höher**, aber nur zusammen mit den neuen Ausrüstungsgegenständen (Haltbarkeit ×23 statt ×4–5). Mit der
  heutigen Ausrüstung bleiben die heutigen Werte. In M1–M6 ändert die sofortige Stufe **nichts** an hpMul und dmgMul.
- Innerhalb einer Mission je Etappe ×1,0 / ×1,15 / ×1,3 (`BALANCE.md`) bleibt.
- Heute verkraftet der kaufende Spieler in Mission 6 fast viermal so viele Treffer wie in Mission 1 und wird nie gefordert;
  die neue Kurve setzt 2,2. Das ist die empfindlichste Zahl dieses Konzepts und muss gemessen werden (Mittel aller Spielerklassen 1,5
  Versuche, schwach B höchstens 3).

## 6. Darstellung, Name, Rundung

- **Name:** Die Währung heißt **Credits** (Zeichen ◈) – so steht es als [A] in `SPIELDEFINITION.md`. Die Objekte im Flug
  heißen Münzen und Kristalle; sie sind Credits, keine zweite Währung. In Texten nie „Coins" oder „Geld".
- **Zahlen:** bis 999 999 ausgeschrieben mit schmalem Leerzeichen (`12 450`); ab 1 Mio in HUD, Knöpfen und Kacheln
  `1,23 Mio`, im Detailblatt und in der Abrechnung nach dem Flug ausgeschrieben (`1 234 567`). Preise unter 1 Mio immer
  ausgeschrieben. Eine Funktion `SP.fmtCredits(n, kurz)` für alle Stellen.
- **Rundung der Preise:** unter 10 000 auf 100, unter 100 000 auf 1 000, unter 1 Mio auf 5 000, darüber auf 50 000.
  Münzwerte im Flug auf 5. Formeln liefern Rohwerte, die Rundung macht eine gemeinsame Funktion.
- Abrechnung nach dem Flug getrennt zeigen: Gegner, Zwischengegner, Boss, Prämie, Erstbonus – damit sichtbar ist, was eine
  Niederlage behalten hat.

## 7. Übergang

**Spielstände:** `credits` × 25 (Verhältnis neuer zu alter Einnahme 30–35, neuer zu alten Preisen 5–30; ×25 bevorzugt
niemanden grob), mindestens 3 000. Gekauftes bleibt. Neue Spielstand-Version.

### Aufgaben

**W1 – Einnahmen und Preise im heutigen System (sofort, 6 Missionen, 4 Schiffe)**
- `js/data/levels.js`: `creditMul` 28 / 25 / 25 / 78 / 120 / 128 (Topf 0,8125 W geteilt durch die heutige Gegnersumme);
  `reward` 4 000 / 6 600 / 10 800 / 18 000 / 30 000 / 49 000; neu `first` 5 000 / 8 300 / 13 500 / 22 500 / 37 500 / 61 000.
  Besser: Feld `pot` (16 250 / 26 800 / 43 900 / 73 100 / 121 900 / 199 100), aus dem die Engine den Faktor beim
  Missionsstart selbst bildet – dann verschieben neue Wellen die Wirtschaft nicht.
- `js/data/world.js`: Boss-Credits absolut 3 000 / 5 000 / 8 000 / 13 500 / 22 500 / 37 000, nicht mehr × `creditMul` (seit der Senkung des Münzgelds 10 % weniger, `BALANCE.md` 14).
- `js/data/weapons.js`: Preise × 10. `js/data/balance.js`: `attrCost` nach 2.5; `EQUIP.price` erster Platz = Grundpreis aus 2.6,
  zweiter das Doppelte, Co-Pilot 15 000; `eqUpCost` (Stufe n → n+1) = Preis × 1,7^(n−1), also so viel wie später das zweite Stück; `WCOOL.price` 2 000.
- `js/data/ships.js`: Phantom 25 000 (Vorgabe des Auftraggebers, vorher 45 000), Corsair 120 000, Aegis vorläufig 450 000 (bei sechs Missionen sind 1,14 Mio
  erreichbar; 1 200 000 erst mit zehn).
- `js/model/save.js`: Startkapital 3 000, Umrechnung × 25. `js/game/core.js`: `dropCoins` nach 1.5, Boss ohne Faktor,
  Erstbonus in der Abrechnung. `js/ui/*`: `SP.fmtCredits`.
- Abnahme: `m=camp` (20 Reihen) – Versuche je Mission für alle fünf Spielerklassen höchstens ±0,3 gegenüber vorher;
  eingesammelt je Sieg W ± 15 %; `m=tables` zeigt die neuen Preise; `tools\pruefen.ps1` ohne Fehler.

**W2 – Wiederholungsfaktor, Verkauf, Kaufkraft-Bericht (sofort)**
- `js/model/actions.js`, `js/game/core.js`: abgeschlossene Mission × 0,5; Verkauf von Waffen (50 %).
- `tools/balance/bal.js`: `m=camp` gibt je Mission aus: Einnahme Sieg und Niederlage, Kasse vor dem Einkauf, Zahl der
  bezahlbaren Posten, Schaden und Haltbarkeit vor und nach dem Einkauf.
- Abnahme: nach jeder Niederlage ab Mission 2 mindestens vier bezahlbare Posten; K nach Niederlage +10–20 %, nach Sieg
  +25–40 % im Mittel; ein Lauf, der nur Mission m−1 wiederholt, verdient je Flug weniger als Niederlagen in Mission m.

**W3 – Händler: Stufen-Bausteine, Waffen-Upgrades, Rezeptpreis (wartet auf `WAFFEN.md` W2 und `CRAFTING.md` C1)**
- `js/data/weapons.js` (13 Bausteinpreise, `REZEPTE.price` 1 500, Entdeckerlohn), `js/data/balance.js` (Stufenfaktor 1,7,
  Händlerstufe Mission − 1, Upgrade-Preise, `SP.WEAPON_DROP` mit 8–10 Waffen je Sieg und den Stufen aus 4.1), `js/model/actions.js`.
- Abnahme: Stufe n kostet weniger als zwei der Stufe n−1; Stufe 9 nicht kaufbar; Kaufen und Verkaufen immer Verlust; Meisterrezepte erst nach
  Mission 5 im Angebot; `m=camp`: 8–10 Waffen je Sieg, im Mittel 1,5 Versuche je Mission.

**W4 – Ausrüstung als Gegenstände, acht Stufen (zusammen mit `WERKSTATT.md` W4/W5; braucht `SCHIFFE.md` 5.2 und Zwischengegner)**
- `js/data/items.js` (x, y, Grundpreis), `js/data/balance.js` (Stufenkurve, Preisfaktor 1,7, Händlerstufe, Verkauf 25 %), `js/model/stats.js`, `js/model/inventory.js`, `js/model/save.js`,
  Drops von Zwischengegnern und Bossen; dazu die `dmgMul`-Spalte aus 5.2 für M3–M6.
- Abnahme: `m=camp` schwach B 1,0–2,5 Versuche je Mission, gut 1,0; Aegis voll = Haltbarkeit 3 500 ± 10 %.

**W5 – 20 Schiffe, Missionen 7–10, Etappenprämie (wartet auf `SCHIFFE.md` S1 und das Leveldesign)**
- `js/data/ships.js` (Preise 2.1, `unlock`), `js/data/levels.js` (W, hpMul, dmgMul, Boss-Leben aus 1.2 und 5.2,
  Prämie je Etappe), Aegis auf 1 200 000.
- Abnahme: `m=camp` über zehn Missionen: Summe der Einnahmen bei 1 / 1,5 Versuchen 5,7 / 6,7 Mio ± 10 %; schwach B
  höchstens 3 Versuche je Mission; Endstand nach 1,5 Versuchen: fünf Plätze, Waffen überwiegend Stufe 9–10; Spielzeit 60–120 min.

## 8. Annahmen, Risiken, offene Punkte

**Annahmen (selbst entschieden):**
1. Attributpunkte gehören dem Piloten, Ausrüstung ist Inventar und wandert beim Schiffswechsel mit (`SCHIFFE.md` 5.2).
2. Missionen haben im Mittel drei Etappen, je Etappenende ein Zwischengegner; die Prämie zählt anteilig je Etappe.
3. Fassungen nach `WERKSTATT.md` 4.4: Die Aegis hat 10 und 6 Waffenkühler-Fassungen. Platzfaktoren (Heck und Seite ×1,2, Turm ×0,8) sind im Schaden nicht eingerechnet.
4. Ausrüstung hat acht Stufen statt vier, der Händler führt höhere Stufen, Kühler sind flacher (2.6); Σy-Deckel 5 als Vorschlag.
5. Der Händler verkauft Bausteine höherer Stufe und Waffen-Upgrades – beides neue Regeln.
6. 1,5 Versuche heißt eine halbe Niederlage zu 0,45 W und ein Sieg.
7. Schiffe werden nicht verkauft; Ausrüstung zu 25 % mit Rückkauf, Waffen zu 50 %.
8. Die Währung heißt Credits.

**Risiken:**
- **Inflation:** Zahlen ab Mission 8 sind siebenstellig; ein Feuerrate-Upgrade für 3 000 wirkt dann wie Kleingeld. Dagegen:
  steigende Stückpreise, Gerätestufen, Stufen-Bausteine – in jeder Phase kostet der wichtigste Posten 20–90 % eines Siegs.
- **Endlastigkeit:** 40 % aller Credits kommen aus Mission 10. Wer danach aufhört, gibt nur rund 4,5 Mio aus.
- **Farmen:** Fehlversuche zahlen voll. Wer absichtlich am Boss stirbt, verdient 0,75 W je Flug. Begrenzt sich selbst, ist
  aber der schnellste Weg zu Geld; falls es stört: ab dem vierten Fehlversuch einer Mission × 0,7.
- **Kaufzwang:** Mit `dmgMul` bis 8 ist ein Schiff ohne Ausrüstung in späten Missionen nach zwei Treffern zerstört. Wer nie
  kauft, scheitert sicher; der Hinweis „Du hast … Credits" nach einer Niederlage (`BALANCE.md` 8.2) wird Pflicht.
- **Fassungen entscheiden:** Bei Haltbarkeit ×7 aus Ausrüstung zählt die Zahl der Fassungen mehr als die Grundwerte eines
  Schiffs. Schiffe mit wenigen Fassungen brauchen höhere Grundwerte, sonst sind sie spät unbrauchbar.
- **Zu schneller Durchmarsch:** Kaufbare Stufen-Bausteine können die Drop-Kurve aushebeln. Deshalb Händlerstufe höchstens
  Mission − 1 und höchstens 8; das ist gewollt schneller als früher (Mission − 2).
- **Kühlung:** Schon knapp ausreichend am Ende; mehr Kühler-Fassungen als zwei machen Hitze bedeutungslos.

**Was nur ein Mensch beurteilen kann:**
- Ob sich 25 000 nach Mission 1 wie viel anfühlt, wenn alles 500–6 000 kostet, und ob siebenstellige Preise am Ende
  noch Gewicht haben.
- Ob +10–20 % Kampfkraft nach einer Niederlage im Flug spürbar ist oder ob es die großen Sprünge (neuer Platz, neues Schiff)
  braucht.
- Ob der Einkauf mit sechs bis acht Posten nach jedem Flug Freude oder Arbeit ist.
- Ob die Schwierigkeit hält, wenn ein echter Spieler am Handy ausweichen muss – die neue Trefferkurve (5.2) ist enger als
  die heutige.
- Ob der Verkauf von Funden als Aufräumen oder als Pflicht empfunden wird.
