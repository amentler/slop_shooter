# Schiffe – Konzept für 20 Schiffe

Stand: 23.12.2026, Balancing-Agent. Abschnitt 0 ist gebaut, der Rest Konzept. Grundlage: `SP.SHIPS` und `SHAPES`/`SP.drawShip` im Stand von
main, `BALANCE.md` (Credit-Kurve), `ARCHITEKTUR.md` (Zielstruktur), `UIUX.md` (A5).

Vorgabe des Auftraggebers, wörtlich: „erzeuge mehr schiffe. es sollten 20 sein und mit unterschiedlichen basiswerten bzgl.
der verschiedenen attribute und upgrade plätze."

Weiter gültig: höchstens 5 Waffenplätze, kein Kauf von Plätzen; Basis-Booster, Basis-Schildgenerator und
Basis-Energiegenerator sind fest eingebaut; Zusatzplätze je Art je nach Schiff; am Ende der zehn Missionen fliegt man „das
höchste Schiff mit 5 Waffenplätzen".

**Alle Werte ab Abschnitt 1 sind gerechnet, nicht gemessen.** Die Kampfwerte unten sind eine Überschlagsrechnung; vor der Übernahme gehört
jedes Schiff einmal durch die Kampagnenmessung (`tools/balance`, `m=fix&ship=…`).

## 0. Gebauter Stand (acht Schiffe, 23.12.2026)

Gebaut sind Stilett, Elster, Igel, Falke, Tandem, Salamander, Dynamo und Bollwerk; mit Vanguard, Phantom, Corsair und Aegis
stehen zwölf Schiffe im Hangar. Für die acht gilt **diese Tabelle**, nicht das Konzept darunter: Die Werte sind auf den
heutigen Stand umgerechnet (Vanguard Hülle 70, Tempo 320, Wendigkeit 1,3; Preise nach `WIRTSCHAFT.md`) und nach einer ersten
Messung nachgestellt. Die Zeilen der übrigen Schiffe in Abschnitt 1 sind weiter Konzept in alten Einheiten.

| Schiff (Kennung) | Preis | frei nach | Waffen | attrMax | hull | shield | regen | speed | agile | cool | dmg | rate | crit | Trefferkreis |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Stilett (`stilett`) | 12 000 | Start | 1 | 6 | 65 | 50 | 10 | 370 | 1,25 | 12 | 2,2 | 1,1 | 0,10 | 4 |
| Elster (`sammler`) | 20 000 | Start | 2 | 6 | 80 | 60 | 10 | 340 | 1,25 | 15 | 1,2 | 1,05 | 0,05 | 5,5 |
| Igel (`igel`) | 24 000 | Start | 2 | 6 | 125 | 45 | 8 | 255 | 1 | 16 | 1,2 | 1 | 0,05 | 7 |
| Falke (`falke`) | 56 000 | 3 Missionen | 3 | 7 | 105 | 65 | 9 | 365 | 1,2 | 14 | 1,35 | 1,1 | 0,25 | 5 |
| Tandem (`tandem`) | 66 000 | 3 Missionen | 2 + Co | 7 | 115 | 75 | 10 | 325 | 1,2 | 17 | 1,5 | 1,05 | 0,06 | 5 |
| Salamander (`salamander`) | 74 000 | 3 Missionen | 3 | 7 | 115 | 60 | 9 | 300 | 1,15 | 26 | 1,2 | 1,25 | 0,05 | 6 |
| Dynamo (`dynamo`) | 88 000 | 3 Missionen | 3 | 7 | 100 | 65 | 11 | 325 | 1,2 | 16 | 1,15 | 1,1 | 0,06 | 6 |
| Bollwerk (`schildwall`) | 98 000 | 3 Missionen | 3 + Co | 7 | 80 | 140 | 14 | 280 | 1,05 | 18 | 1,35 | 1,1 | 0,05 | 6 |

| Schiff | Antrieb | Schild | Energie | Panzer | Kühlung | Reparatur | Traktor | Kanzel | Waffen am Rumpf | Fähigkeit | Sekunden |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Stilett | 2 | 1 | 1 | – | – | – | 1 | – | Langrohr im Bug | Zielerfassung (`fokus`) | 16 |
| Elster | 1 | 1 | 1 | – | 1 | – | 1 | – | zwei Zinken nach vorn | Magnetpuls (`magnet`) | 20 |
| Igel | – | 1 | 1 | 2 | 1 | 1 | – | – | Bug, Drehturm (zielt selbst, Schaden ×0,8) | Schutzimpuls (`schild`) | 18 |
| Falke | 2 | 1 | 1 | – | 1 | – | 1 | – | Bug, zwei Flügel 3° nach innen | Zielerfassung (`fokus`) | 16 |
| Tandem | 1 | 1 | 1 | 1 | 1 | – | 1 | 1 | Bug, Heck (×1,5), Kanzel | Doppelschlag (`doppel`) | 14 |
| Salamander | 1 | 1 | – | 1 | 2 | – | – | – | Bug, zwei Flanken 8° nach außen | Überladung (`overcharge`) | 16 |
| Dynamo | 2 | 1 | 2 | 1 | 1 | 1 | 1 | – | Bug, zwei Generatorgondeln | Entladung (`entladung`) | 12 |
| Bollwerk | 1 | 2 | 2 | – | 1 | – | – | 1 | Bug, Breitseiten links und rechts (×1,5), Kanzel | Schutzimpuls (`schild`) | 14 |

- **Kennungen:** Elster heißt im Code `sammler`, Bollwerk `schildwall`, weil Gegner die Namen `elster` und `bollwerk` tragen.
- **Fassungen:** höchstens zwei je Art und eine für Reparatur, Traktor und Kanzel. `WERKSTATT.md` 4.4 sieht für Igel,
  Salamander, Dynamo und Bollwerk je einmal drei und für die Elster zwei Traktoren vor; das ist nicht gebaut.
- **Sonderfelder:** `reach` 1,6 (Elster), `coDmg` 2 (Tandem), `gen` 1,6 (Dynamo) wie in 1.4; dazu `treff` (Trefferkreis),
  `unlock` (Freischaltung) und die Platzart `turm`. Rechnung in `js/model/ship-traits.js`.
- **Zielerfassung:** 4 s ist jeder Treffer kritisch. **Magnetpuls:** 3 s fliegt alles Einsammelbare im Bild heran, nahe
  Geschosse werden einmal weggestoßen. **Doppelschlag** und **Entladung** ersetzen die Nova-Salve: Der Co-Pilot feuert 3 s lang
  Paare von Suchgeschossen (zusammen doppelter Waffenschaden je Sekunde, auch ohne Sitz); Blitze treffen die acht nächsten
  Gegner mit bis zu 1,5 s Waffenschaden, löschen Geschosse auf ihrem Weg und kosten 40 % des Energiespeichers.
- **Dateien:** `js/data/ships-more.js`, `js/gfx/ship-art.js` (Gestalt), `js/game/skills.js`, `js/gfx/skills.js`,
  `js/ui/hangar.js` (Klassen, Vergleich, Kauf), Prüfungen `js/tests/schiffe.js`.
- **Messung** mit den neuen Gegnern (guter Pilot, je 8 Flüge). Einstieg, Waffen Stufe 2 ohne Geräte, Siege in M2 / M3 / M4:
  Vanguard 8 / 3 / 4, Phantom 8 / 6 / 7, Stilett 8 / 7 / 3, Elster 8 / 6 / 6, Igel 8 / 7 / 6. Mittelklasse voll ausgebaut mit Waffen
  Stufe 3: alle Flüge in M5 und M6 gewonnen; mittlere Zeit in M6 Tandem 164 s, Falke 167 s, Dynamo 180 s, Salamander 185 s,
  Bollwerk 195 s, zum Vergleich Corsair 183 s, Aegis 167 s. Der schwache Pilot gewinnt M5 mit der Mittelklasse in 0 bis 1 von
  8 Flügen, mit der Corsair in 2, mit der Aegis in 8. Feinabstimmung nach dem Balancing.

### 0.1 Oberklasse und Überschiff (25.12.2026)

Vier weitere Schiffe füllen die Preisreihe hinter der Corsair; Messung und Begründung in `BALANCE.md` 26. Richtwert für den
Preis sind 40 bis 50 % des Budgets „Passend" der Mission, für die das Schiff gedacht ist (`GELDKURVE.md`). Zugleich geändert:
Corsair 120 000 → 180 000, Aegis 750 000 → 900 000 und schwächer (Hülle 170 → 115, Schild 90 → 55, Aufladung 11 → 9,
Kühlung 28 → 17, Schaden 1,3 → 1,2).

| Schiff (Kennung) | Preis | frei nach | gedacht ab | Waffen | attrMax | hull | shield | regen | speed | agile | cool | dmg | rate | crit | Fähigkeit |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Sentinel (`posten`) | 280 000 | 5 Missionen | M6 | 4: zwei Bug, zwei Drehtürme (×0,85) | 8 | 140 | 60 | 9 | 255 | 1,05 | 20 | 1,25 | 1,05 | 0,06 | Schutzimpuls, 15 s |
| Banshee (`banshee`) | 450 000 | 6 Missionen | M7 | 5 voraus, die äußeren leicht | 8 | 100 | 75 | 10 | 330 | 1,25 | 18 | 1,5 | 1,15 | 0,10 | Phasenmodus, 11 s |
| Seraph (`seraph`) | 1 700 000 | 8 Missionen | M10 | 4 voraus, kein Co-Pilot | 10 | 115 | 80 | 15 | 340 | 1,3 | 22 | 1,75 | 1,1 | 0,15 | Zielerfassung, 13 s |
| Juggernaut (`juggernaut`) | 7 500 000 | Start | Endlosmodus | 7: Bug, vier Flügel (äußere leicht), zwei Drehtürme (×0,9) | 10 | 300 | 180 | 24 | 250 | 1,1 | 38 | 2 | 1,1 | 0,08 | Volle Salve, 16 s |

- **Sentinel:** Die Türme zielen selbst, der Pilot muss nur ausweichen. Zäh, langsam, weniger Schaden als die Corsair.
- **Banshee:** fünf Waffen und der höchste Schaden ihrer Preisklasse, aber kaum mehr Leben als ein Falke und nur mit Drosseln kühl.
- **Seraph:** das Gegenstück zur Aegis – schnell, wendig, härtester Treffer je Waffe, zwei Schildfassungen, aber nur eine Panzerfassung und etwas weniger Leben.
- **Juggernaut:** sieben Waffen (dafür `SP.MAX_SLOTS` 5 → 7, die Kanzel liegt in Eintrag 7 der Belegung; alte Spielstände
  mit sechs Einträgen je Liste werden beim Laden umgerückt, `SP.plaetzeAlt`), mehr Leben, Kühlung und Strom (`strom` 60) als jedes andere Schiff, kein Co-Pilot:
  sieben Waffenknöpfe und die Fähigkeit ergeben zwei Reihen zu vier. **Volle Salve** (`vollsalve`): fünf Sekunden Überladung,
  der Schild ist sofort voll, Geschosse im Umkreis von 150 verglühen. Der Preis liegt über dem, was die Kampagne bis
  Mission 11 an Budget vorsieht (6,1 Mio) – ein Ziel für Wiederholungen der letzten Missionen und den Endlosmodus.
- **Hangar:** Klasse „High" reicht jetzt bis 1 000 000 (Sentinel, Banshee, Aegis), „Endgame" darüber (Seraph, Juggernaut).
- **Dock:** Schiffe mit mehr als fünf Fassungen (Juggernaut) bekommen Fassungen von 44 px statt 54, alle gleich groß; so
  stehen sieben bei 378 und 320 px Breite nebeneinander. Zwillingsrohre dicht an der Mittelachse (Sentinel, Seraph) rücken
  beide gleich weit nach außen, statt dass die rechte nach hinten rutscht.

## 1. Die 20 Schiffe

### 1.1 Felder

`SP.SHIPS` hat heute genau diese Felder: `name, role, price, color, slots, xBoost, xShield, xGen, xArmor, xCopilot, xCooler,
xRepair, xTractor, hull, shield, speed, regen, cool, dmg, rate, crit, skill { id, name, cd, desc }`.

Wendigkeit, Energie und Reichweite sind heute **keine** Schiffswerte: Wendigkeit kommt nur vom zweiten Booster, Energie nur
aus `SP.ENERGY` und den Generatoren, die Einsammelweite aus `SP.PICKUP_REACH` und dem Traktorstrahl. Die Tabellen bleiben
deshalb bei den vorhandenen Feldern. Vier Schiffe brauchen für ihr Profil je ein neues, optionales Feld (1.4); ohne diese
Felder funktionieren sie trotzdem, nur ohne ihre Besonderheit.

### 1.2 Rolle, Preis, Grundwerte

Die Kennungen `vanguard`, `aegis`, `phantom`, `corsair` bleiben. Geänderte Werte dieser vier stehen in 1.5.

| Kennung | Name | Rolle | Preis | frei ab | bezahlbar nach | slots | hull | shield | regen | speed | cool | dmg | rate | crit |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `vanguard` | Vanguard | Ausgewogener Jäger ohne Schwäche und ohne Glanzpunkt. | 0 | Start | – | 3 | 100 | 50 | 9 | 300 | 14 | 1 | 1 | 0.05 |
| `phantom` | Phantom | Schneller Abfangjäger: Glaskanone mit zwei Plätzen. | 4000 | Start | M4 | 2 | 70 | 40 | 9 | 390 | 11 | 1.35 | 1.25 | 0.12 |
| `corsair` | Corsair | Schweres Kanonenboot: vier Plätze und alle Zusatzplätze, in nichts Spitze. | 12000 | 3 | M6 | 4 | 125 | 60 | 9 | 280 | 19 | 0.9 | 1 | 0.07 |
| `orakel` | Orakel | Skill-Schiff: Nova-Salve alle acht Sekunden, aber nur drei Plätze. | 16000 | 5 | M7 | 3 | 110 | 70 | 11 | 300 | 18 | 1.15 | 1 | 0.08 |
| `mantikor` | Mantikor | Glaskanone mit vier Plätzen: hoher Schaden, keine Panzerung. | 18000 | 5 | M7 | 4 | 95 | 45 | 8 | 310 | 19 | 1.2 | 1 | 0.10 |
| `nest` | Nest | Träger: startet mit Wingmen und verstärkt sie, eigene Waffen schwach. | 20000 | 5 | M8 | 3 | 150 | 70 | 10 | 260 | 18 | 0.85 | 1 | 0.05 |
| `koloss` | Koloss | Schlachtschiff: fast unzerstörbar, langsamstes Schiff, schwacher Schadensfaktor. | 22000 | 5 | M8 | 4 | 220 | 70 | 8 | 205 | 22 | 0.85 | 0.95 | 0.04 |
| `sturmvogel` | Sturmvogel | Schnellfeuer-Jäger: vier Plätze mit 30 % höherer Schussfolge, läuft heiß, dünne Hülle. | 24000 | 5 | M8 | 4 | 100 | 50 | 10 | 345 | 22 | 0.9 | 1.3 | 0.06 |
| `seraph` | Seraph | Elite-Jäger: bester Schaden je Platz und schnell, aber nur vier Plätze und kein Co-Pilot. | 30000 | 7 | M9 | 4 | 120 | 80 | 12 | 330 | 21 | 1.3 | 1 | 0.14 |
| `hekate` | Hekate | Glasbatterie: fünf Plätze mit hohem Schaden, überhitzt schnell und hält nichts aus. | 32000 | 7 | M9 | 5 | 85 | 45 | 8 | 290 | 22 | 1.15 | 1 | 0.10 |
| `gletscher` | Gletscher | Dauerfeuer-Plattform: fünf Plätze, höchste Kühlung, niedriger Schadensfaktor, wenig Strom. | 34000 | 7 | M9 | 5 | 140 | 60 | 8 | 240 | 36 | 0.85 | 1 | 0.04 |
| `aegis` | Aegis | Flaggschiff: fünf Plätze, Co-Pilot, stärkste Panzerung – das Ziel der Kampagne. | 40000 | 8 | M9–M10 | 5 | 190 | 100 | 11 | 235 | 30 | 1.05 | 1 | 0.06 |

„frei ab" = Zahl abgeschlossener Missionen, ab der das Schiff im Hangar kaufbar ist (neues Feld `unlock`, wie bei den
Basiswaffen – Vorschlag, siehe 2.3). „bezahlbar nach" = Mission, nach der ein Spieler, der etwa 40 % seiner Einnahmen für
Ausrüstung ausgibt, den Preis zusammenhat (Rechnung in 2.1).

### 1.3 Zusatzplätze und Skill

| Kennung | xBoost | xShield | xGen | xArmor | xCooler | xRepair | xTractor | xCopilot | Summe | Skill (`id`) | `cd` |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `vanguard` | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 8 | Nova-Salve (`nova`) | 14 |
| `phantom` | 2 | 0 | 1 | 0 | 0 | 0 | 1 | 0 | 4 | Phasenmodus (`phase`) | 12 |
| `corsair` | 2 | 1 | 2 | 1 | 2 | 1 | 1 | 1 | 11 | Überladung (`overcharge`) | 18 |
| `orakel` | 1 | 1 | 2 | 1 | 1 | 0 | 1 | 1 | 8 | Nova-Salve (`nova`) | 8 |
| `mantikor` | 2 | 1 | 1 | 0 | 1 | 0 | 1 | 0 | 6 | Phasenmodus (`phase`) | 13 |
| `nest` | 1 | 1 | 2 | 1 | 1 | 1 | 1 | 1 | 9 | Staffelruf (`staffel`, neu) | 22 |
| `koloss` | 0 | 1 | 1 | 2 | 1 | 1 | 0 | 1 | 7 | Schutzimpuls (`schild`) | 18 |
| `sturmvogel` | 2 | 1 | 2 | 0 | 2 | 0 | 1 | 0 | 8 | Phasenmodus (`phase`) | 12 |
| `seraph` | 2 | 2 | 2 | 1 | 2 | 1 | 1 | 0 | 11 | Zielerfassung (`fokus`) | 14 |
| `hekate` | 1 | 1 | 2 | 0 | 1 | 0 | 1 | 0 | 6 | Überladung (`overcharge`) | 16 |
| `gletscher` | 0 | 1 | 1 | 1 | 2 | 1 | 0 | 1 | 7 | Nova-Salve (`nova`) | 14 |
| `aegis` | 0 | 2 | 2 | 2 | 2 | 1 | 0 | 1 | 10 | Schutzimpuls (`schild`) | 16 |

### 1.4 Neue, optionale Felder (vier Schiffe)

| Feld | Schiff | Wert | Wirkung | Wo es greift |
|---|---|---|---|---|
| `reach` | `elster` | 1.6 | Einsammelweite ×1,6, auch ohne Traktorstrahl; mit Traktorstrahl multipliziert | `shipStats.reach` |
| `coDmg` | `tandem` | 2.0 | Schaden der Co-Pilot-Waffe ×2 (zusätzlich zur Stufe des Sitzes) | `shipStats.coDmg` |
| `gen`, `speicher` | `dynamo`, `vanguard`, `salamander` | 1.6; 2 und 1.5; 3.2 und 2 | Faktor auf Energieerzeugung und Speicher samt Zusatzgeneratoren; Vanguard und Salamander haben keine Generatorfassung und gleichen das damit aus | `shipStats.energyGen`, `energyCap` |
| `wing` | `nest` | `{ start: 2, dmg: 2 }` | zwei Wingmen sind bei jedem Start zusätzlich dabei (nicht dauerhaft, zählen nicht gegen `WING_MAX`), Wingman-Schaden ×2 | Start der Mission, Wingman-Schuss |

Fehlt ein Feld, gilt 1 bzw. nichts. Mehr Sonderfelder schlage ich bewusst nicht vor: Jedes weitere macht die Schiffswerte
schwerer vergleichbar.

Hinweis zum Träger: Wingmen schießen heute mit festem Schaden (6 × Schadensfaktor alle 0,45 s, etwa 13 DPS je Wingman) und
wachsen nicht mit den Waffenstufen. Ab Mission 6 sind sie damit fast wirkungslos, auch verdoppelt. Das `nest` trägt sein
Profil nur, wenn Wingman-Schaden mit der mittleren Stufe der ausgerüsteten Waffen wächst (× `LVL_DMG` je Stufe) – das ist
eine Regeländerung (offene Entscheidung 7.4).

### 1.5 Änderungen an den vier vorhandenen Schiffen

| Schiff | Änderung | Grund |
|---|---|---|
| Vanguard | keine | Maßstab für alle anderen |
| Phantom | Preis 5000 → 4000 | teuerstes Einstiegsschiff, soll nach Mission 4 bezahlbar sein |
| Corsair | Preis 14000 → 12000, `dmg` 0.95 → 0.9 | oberes Ende der Mittelklasse; mit Co-Pilot und allen Plätzen sonst stärker als die halbe Oberklasse |
| Aegis | Preis 45000 → 40000, `hull` 170 → 190, `shield` 90 → 100, `cool` 28 → 30, `dmg` 0.9 → 1.05, `crit` 0.05 → 0.06 | muss in jeder Wertung vorn liegen (2.2) und vor Mission 10 bezahlbar sein, damit man sie noch fliegt |

Zusatzplätze der vier bleiben unverändert – ein gestrichener Platz würde in bestehenden Spielständen ein gekauftes Gerät
entfernen.

### 1.6 Überschlag: Stärke und Schwäche in Zahlen

Annahmen: alle Plätze samt Co-Pilot bestückt, Kühlerplätze mit Kühlern der Stufe 1 gefüllt, keine Attributpunkte.
Nennwert = Waffen × `dmg` × `rate` × (1 + `crit`). „kühl" rechnet mit 6 Hitze/s je Waffe (Ionenlanze, Gewehrlauf,
Panzerbrecher), „heiß" mit 14 Hitze/s (Fächer- und Schrotwaffen). Haltbarkeit = Hülle mit Panzerplatten + 1,5 × Schild mit
Kapazitätsgenerator.

| Schiff | Nennwert | Dauer kühl | Dauer heiß | Haltbarkeit | Tempo |
|---|---|---|---|---|---|
| Vanguard | 4,20 | 3,43 | 1,47 | 252 | 300 |
| Stilett | 2,66 | 2,66 | 2,07 | 176 | 350 |
| Elster | 1,89 | 1,89 | 1,23 | 214 | 320 |
| Igel | 1,98 | 1,98 | 1,56 | 378 | 240 |
| Phantom | 3,78 | 2,77 | 1,19 | 130 | 390 |
| Falke | 4,32 | 4,32 | 1,87 | 186 | 340 |
| Tandem | 4,88 | 4,88 | 2,44 | 282 | 290 |
| Salamander | 3,59 | 3,59 | 3,33 | 266 | 280 |
| Dynamo | 3,85 | 2,53 (3,85 mit Waffenkühlern) | 1,08 (1,81) | 275 | 310 |
| Bollwerk | 3,78 | 3,09 | 1,32 | 372 | 270 |
| Corsair | 4,82 | 4,82 | 2,34 | 310 | 280 |
| Orakel | 4,97 | 4,97 | 2,24 | 312 | 300 |
| Mantikor | 5,28 | 5,28 | 2,51 | 196 | 310 |
| Nest | 3,57 (ohne Wingmen) | 3,57 | 1,61 | 368 | 260 |
| Koloss | 4,20 | 4,20 | 1,94 | 553 | 205 |
| Sturmvogel | 4,96 | 4,96 | 2,70 | 212 | 345 |
| Seraph | 5,93 | 5,93 | 4,00 | 348 | 330 |
| Hekate | 6,33 | 6,33 | 2,79 | 186 | 290 |
| Gletscher | 5,30 | 5,30 | 4,09 | 331 | 240 |
| Aegis | 6,68 | 6,68 | 4,29 | 567 | 235 |

Lesehilfe: Der Vanguard wirkt stark, weil er acht Zusatzplätze samt Co-Pilot hat; voll ausgebaut ist er ein brauchbares
Schiff bis in die Mittelklasse. Der Stilett sieht schwach aus, braucht aber nur **eine** gute Waffe – in einem Spiel, in dem
jede Waffenstufe zwei Waffen der vorigen kostet, ist das sein eigentlicher Vorteil. Elster und Igel kaufen kein
Schadensplus, sondern Einnahmen bzw. Überleben.

## 2. Stufen und Preise

### 2.1 Vier Preisklassen entlang der Credit-Kurve

Eingesammelte Credits bei einem Sieg im ersten Versuch (gemessen M1–M6, Zielwerte M7–M10 aus `BALANCE.md`, davon 78 %
eingesammelt), aufsummiert; mit Fehlversuchen (2–3 Flüge je Mission) kommt etwa ein Viertel dazu:

| nach Mission | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Summe, erster Versuch | 720 | 2100 | 4300 | 7700 | 13300 | 20700 | 30000 | 42500 | 59000 | 80000 |
| Summe mit Fehlversuchen | 900 | 2600 | 5400 | 9600 | 16600 | 25900 | 37500 | 53000 | 74000 | 100000 |
| davon frei für ein Schiff (60 %) | 540 | 1560 | 3200 | 5800 | 10000 | 15500 | 22500 | 32000 | 44000 | 60000 |

Die letzte Zeile gilt für den ersten Schiffskauf – wer schon ein Schiff gekauft hat, muss dessen Preis abziehen.

| Klasse | Missionen | Preise | Schiffe |
|---|---|---|---|
| Einstieg | 1–4 | 0–4000 | Vanguard, Stilett, Elster, Igel, Phantom |
| Mittelklasse | 4–6 | 6500–12000 | Falke, Tandem, Salamander, Dynamo, Bollwerk, Corsair |
| Oberklasse | 6–8 | 16000–24000 | Orakel, Mantikor, Nest, Koloss, Sturmvogel |
| Endspiel | 8–10 | 30000–40000 | Seraph, Hekate, Gletscher, Aegis |

Üblicher Weg: Vanguard → ein Schiff der Mittelklasse (etwa 9000) → eines der Oberklasse (etwa 20000) → Aegis (40000),
zusammen rund 69000. Dazu kommt die Ausrüstung. Ob das aufgeht, hängt an Abschnitt 5: Gehört der Ausbau weiter zum Schiff,
reicht das Geld für **zwei** Schiffskäufe; wandert er mit, reicht es für drei.

Niemand kauft alle 20 – alle zusammen kosten 298500. Die Auswahl ist als Entscheidung gedacht, nicht als Sammelliste.

### 2.2 Das höchste Schiff

- **Fünf Waffenplätze haben drei Schiffe**: Hekate, Gletscher, Aegis – alle in der Endspiel-Klasse.
- **Das höchste ist die Aegis.** Sie hat als einziges Schiff fünf Plätze **und** Co-Pilot-Sitz **und** je zwei Plätze für
  Schild, Generator, Panzerung und Kühler. In der Überschlagsrechnung liegt sie in allen vier Wertungen vorn: Nennwert 6,68
  (Hekate 6,33), Dauer kühl 6,68, Dauer heiß 4,29 (Gletscher 4,09), Haltbarkeit 567 (Koloss 553).
- Ihre Schwächen bleiben Tempo (235, nur Koloss ist langsamer), kein Booster-Zusatzplatz und kein Traktorstrahl. Sie ist das
  stärkste, nicht das angenehmste Schiff.
- Hekate und Gletscher sind die billigeren Wege zu fünf Plätzen mit je einem harten Haken: Die Hekate hält ein Drittel aus
  und überhitzt mit heißen Waffen deutlich früher; der Gletscher macht je Waffe ein Fünftel weniger Schaden und hat nur
  einen Zusatzgenerator für sechs Waffenkühler.
- Der Seraph ist das beste Schiff für Spieler, die ausweichen wollen: vier Plätze, aber Tempo 330 und elf Zusatzplätze –
  nur der Co-Pilot fehlt.

### 2.3 Freischaltung

Vorschlag: Schiffe erscheinen im Hangar von Anfang an, sind aber erst nach einer Zahl abgeschlossener Missionen kaufbar
(`unlock`: Mittelklasse 3, Oberklasse 5, Endspiel 7, Aegis 8). Das verhindert, dass jemand durch wiederholtes Fliegen von
Mission 3 die Aegis erspart, und gibt jedem Kampagnenabschnitt neue Ziele. Es ist eine neue Regel (Entscheidung 7.2). Ohne
sie gelten nur die Preise.

## 3. Skills

### 3.1 Die vier vorhandenen und wer sie teilt

| Skill | Wirkung heute | Schiffe (`cd`) |
|---|---|---|
| Nova-Salve | Ring durchschlagender Geschosse, löscht nahe Projektile | Vanguard 14, Tandem 14, Dynamo 12, Orakel 8, Gletscher 14 |
| Schutzimpuls | 3,5 s unverwundbar, Schild voll, Druckwelle | Igel 18, Bollwerk 14, Koloss 18, Aegis 16 |
| Phasenmodus | 4 s unangreifbar, schneller, Feuerrate ×1,5 | Phantom 12, Mantikor 13, Sturmvogel 12 |
| Überladung | 5 s keine Hitze, Waffen kühlen sofort, Feuerrate ×1,3 | Salamander 16, Corsair 18, Hekate 16 |

Die Zuordnung folgt dem Profil: Panzer bekommen den Schutzimpuls, Glaskanonen den Phasenmodus, heiß laufende Schiffe die
Überladung. Der Skill gleicht bei Hekate und Sturmvogel für wenige Sekunden genau die Schwäche aus, die das Schiff sonst hat.

### 3.2 Drei neue Skills

| Skill (`id`) | Wirkung | Dauer | `cd` | Schiffe | Aufwand |
|---|---|---|---|---|---|
| Zielerfassung (`fokus`) | Jeder Treffer ist kritisch (doppelter Schaden). | 4 s | 16 (Seraph 14) | Stilett, Falke, Seraph | klein: während des Skills Krit-Chance 1; ein Ring-Effekt, ein HUD-Zustand |
| Magnetpuls (`magnet`) | Zieht alle Drops und Münzen auf dem Bildschirm zum Schiff und stößt nahe Geschosse einmal weg. | 3 s | 20 | Elster | klein: Einsammelweite während des Skills unbegrenzt; Stoß wie die Druckwelle des Schutzimpulses, aber ohne Schaden |
| Staffelruf (`staffel`) | Zwei zusätzliche Wingmen auf Zeit; alle Wingmen feuern doppelt so schnell. | 8 s | 22 | Nest | mittel: Wingmen mit Ablaufzeit, die nicht gespeichert werden und `WING_MAX` nicht zählen |

Mehr neue Skills lohnen nicht: Mit sieben Skills auf 20 Schiffen hat jeder Skill ein bis fünf Schiffe, und jeder neue Skill
kostet Effekt, Ton, HUD-Zustand und Balancing. Das Orakel zeigt, dass schon die Abklingzeit ein Schiffsprofil trägt.

Die Zielerfassung ist auf dem Stilett am stärksten (ein Platz, alles auf einer Waffe) und muss dort gemessen werden: 4 s
doppelter Schaden alle 16 s sind im Mittel knapp +25 %.

## 4. Aussehen

### 4.1 Format

`SP.drawShip` zeichnet `SHAPES[id]` als geschlossenen Linienzug in der Schiffsfarbe (`SP.SHIPS[id].color`), dazu fest
vorgegeben die Triebwerksflamme (unter y = 10) und das weiße Cockpit-Dreieck (y = −9 bis 1, x = ±3). Eine Form ist die
**rechte Hälfte** als Zahlenliste `x, y, x, y, …`: Start am Bug auf der Mittelachse (x = 0, y negativ = vorn), dann die
rechte Seite entlang bis zum Heck auf der Mittelachse (x = 0); `sym()` spiegelt sie. Alle Formen bleiben innerhalb von
x ≤ 20 und y zwischen −23 und 15.

### 4.2 Farbe und Silhouette

| Kennung | Farbe | Erkennungsmerkmal | Form (rechte Hälfte) |
|---|---|---|---|
| `vanguard` | `#4dd8ff` | Pfeil mit kurzen Flügeln (unverändert) | `sym([0, -19, 5, -5, 16, 8, 7, 6, 4, 12, 0, 9])` |
| `stilett` | `#eef4ff` | Nadel: sehr schmal und lang, winzige Heckflossen | `sym([0, -23, 2, -8, 4, 4, 9, 13, 3, 9, 0, 12])` |
| `elster` | `#ffe14d` | Hufeisenmagnet: zwei Zangen nach vorn, Kerbe im Bug | `sym([0, -11, 4, -13, 9, -20, 12, -6, 9, 4, 14, 11, 5, 9, 0, 12])` |
| `igel` | `#8aa4d6` | Kompaktes Achteck, fast rund | `sym([0, -13, 8, -12, 14, -5, 15, 5, 10, 12, 4, 10, 0, 13])` |
| `phantom` | `#c77dff` | Schlanker Dart (unverändert) | `sym([0, -21, 4, -6, 12, 11, 3, 5, 0, 13])` |
| `falke` | `#ff5d5d` | Nach vorn gepfeilte Flügel | `sym([0, -20, 4, -8, 15, -13, 18, -10, 9, 4, 6, 12, 0, 9])` |
| `tandem` | `#2fe0c0` | Langer Rumpf mit Wulst, breites Leitwerk am Heck | `sym([0, -21, 4, -14, 5, -4, 7, 2, 6, 8, 13, 13, 4, 14, 0, 11])` |
| `salamander` | `#ff6a2a` | Kühlrippen: drei Zacken je Seite | `sym([0, -17, 5, -10, 12, -8, 6, -3, 14, 0, 6, 4, 15, 8, 6, 11, 0, 13])` |
| `dynamo` | `#b8ff3d` | Zwei Generatorgondeln an Auslegern | `sym([0, -16, 6, -8, 17, -6, 19, 4, 13, 6, 8, 2, 6, 12, 0, 9])` |
| `bollwerk` | `#4d7dff` | Breiter Schildbug, schmales Heck (Pilzform) | `sym([0, -12, 12, -14, 19, -6, 16, 2, 7, 3, 5, 13, 0, 10])` |
| `corsair` | `#ff9f43` | Gerade Seitenflügel in der Mitte (unverändert) | `sym([0, -18, 6, -9, 9, 2, 19, 3, 15, 12, 7, 8, 4, 14, 0, 10])` |
| `orakel` | `#ff7de0` | Vierzackiger Stern | `sym([0, -20, 7, -3, 17, 0, 7, 4, 10, 14, 0, 8])` |
| `mantikor` | `#ff2f7a` | Breites Delta mit zwei Heckstacheln | `sym([0, -21, 9, -4, 19, 12, 12, 7, 8, 15, 4, 6, 0, 12])` |
| `nest` | `#d9a441` | Kastenförmiges Flugdeck mit Hangarbuchten | `sym([0, -14, 6, -16, 8, -6, 17, -6, 17, 9, 11, 9, 11, 13, 4, 13, 0, 10])` |
| `koloss` | `#a8b86a` | Größte Fläche, Rammbug mit Kerbe | `sym([0, -12, 5, -17, 12, -14, 20, -3, 20, 9, 12, 15, 6, 11, 0, 14])` |
| `sturmvogel` | `#a79bff` | Möwe: lange, dünne, zurückgepfeilte Flügel | `sym([0, -19, 3, -9, 12, -6, 20, 6, 17, 8, 9, 1, 4, 6, 5, 13, 0, 9])` |
| `seraph` | `#fff0a8` | X-Flügler: vier Klingen | `sym([0, -22, 3, -8, 15, -15, 9, -1, 17, 12, 5, 5, 0, 13])` |
| `hekate` | `#d04dff` | Dreizack: drei Spitzen nach vorn | `sym([0, -21, 3, -6, 8, -6, 12, -19, 15, -4, 11, 8, 5, 6, 0, 12])` |
| `gletscher` | `#b5f3ff` | Kristallrumpf mit breiten Radiatorflächen am Heck | `sym([0, -20, 5, -12, 6, 2, 19, 6, 19, 12, 7, 10, 0, 14])` |
| `aegis` | `#5dff9a` | Schildform mit herabgezogenen Flügelspitzen (unverändert) | `sym([0, -15, 9, -10, 15, 1, 19, 12, 9, 9, 5, 14, 0, 11])` |

Die 16 neuen Formen sind nach Zahlen entworfen und **nicht gezeichnet geprüft**. Der Umsetzer rendert alle 20 nebeneinander
in Spielgröße (Maßstab 1) und Hangargröße (2,2) und bessert nach, wo zwei sich ähneln, eine Linie sich selbst kreuzt oder
das Cockpit-Dreieck über den Umriss ragt (möglich bei Stilett und Elster). Verwechslungsgefahr sehe ich am ehesten bei
Igel/Koloss (beide gedrungen – der Koloss ist deutlich größer und hat die Bugkerbe) und Phantom/Stilett (beide schmal – der
Stilett hat keine Flügel).

Farben: Jede Farbe kommt einmal vor; nahe beieinander liegen Vanguard/Gletscher (Cyan/Eisblau) und Phantom/Hekate
(Violett/Magenta). Da man im Flug immer nur das eigene Schiff sieht, stört das nur in der Hangar-Übersicht; dort
unterscheidet die Silhouette.

## 5. Offene Regelfragen: Wem gehört der Fortschritt?

### 5.1 Heute

Im Spielstand gehören zum **Schiff**: Attributpunkte (`ships[id].attrs`), Zusatzgeräte samt Stufen (`eq`, `eqLvl`) und
Waffenkühler (`wcool`). Für alle Schiffe gemeinsam gelten: Waffen und Waffenplätze (`slots`), Waffen-Upgrades, Credits,
Wingmen.

Bei vier Schiffen war das ein Schönheitsfehler, bei 20 entwertet es den Kern der Vorgabe („damit man den fortschritt auch
spürt"): Wer in Mission 8 auf die Aegis wechselt, startet mit null Attributpunkten, obwohl er in rund 20 Flügen etwa 110
Punkte gesammelt hat, und kauft Panzerplatten, Kühler und Waffenkühler ein drittes Mal. Der Wechsel macht das Schiff zunächst
**schwächer** als das alte. Folge: Niemand probiert Schiffe aus, und die 20 Schiffe bleiben Kulisse.

### 5.2 Vorschlag

1. **Attributpunkte gehören dem Piloten**, nicht dem Schiff. Gefundene und gekaufte Punkte gelten für jedes Schiff. Die
   Grundwerte des Schiffs bleiben der Unterschied (8 % von 190 Hülle sind mehr als 8 % von 70).
2. **Zusatzgeräte sind Inventar** wie Waffen: Ein gekaufter Kühler der Stufe 3 lässt sich aus- und in ein anderes Schiff
   einbauen, soweit dieses einen Platz dafür hat. Die Zahl der Plätze bleibt Eigenschaft des Schiffs – genau das, was die
   Vorgabe „unterschiedliche upgrade plätze" meint. Beim Schiffswechsel werden die Geräte automatisch umgebaut, soweit sie
   passen; der Rest liegt im Lager.
3. **Waffenkühler gehören zum Platz-Index** und gelten für alle Schiffe, so wie die Waffen selbst schon heute. Platz 1–5 und
   der Co-Pilot-Platz haben je einen Kühler; ein Schiff mit drei Plätzen nutzt die ersten drei.
4. Verkauf oder Rücktausch von Schiffen: nein. Schiffe bleiben im Besitz, man kann jederzeit zurückwechseln.

Schwächere Alternative, falls 2 zu aufwendig ist: nur Punkt 1 und 3; Geräte bleiben je Schiff, kosten aber auf jedem weiteren
Schiff die Hälfte.

### 5.3 Folgen für die Fortschrittsrechnung

- **Attribute:** Die rund 140 gefundenen Punkte aus `BALANCE.md` zählen dann voll für das Endschiff (heute nur der Anteil,
  der auf ihm gesammelt wurde – bei Wechsel nach Mission 8 etwa ein Fünftel). „Viele Attribute auf sehr hohem Wert" wird
  damit ohne Nachkaufen erreicht; der Attributkauf (6100 Credits je Attribut) schrumpft auf das Auffüllen der Lücken, grob
  10000 statt 18000 Credits.
- **Geräte:** Die Ausrüstung wird einmal bezahlt (rund 34000 Credits für Geräte und Aufwertungen, 10000 für Waffenkühler)
  statt je Schiff. Heute käme bei drei Schiffskäufen ein Zwischenausbau von 15000–25000 dazu, der beim Wechsel verfällt.
- **Bilanz über zehn Missionen:** Einnahmen etwa 100000 (mit Fehlversuchen). Mit dem Vorschlag: drei Schiffe 69000 +
  Ausrüstung einmal 54000 = 123000 – das geht mit einem ausgelassenen Zwischenschiff oder einigen Wiederholungen auf. Ohne
  den Vorschlag: 69000 + Endausbau 62000 + verfallender Zwischenausbau 20000 = 151000 – dann ist die Aegis samt Ausbau nur
  mit vielen Wiederholungen erreichbar, und die Vorgabe „2–3 Versuche je Mission reichen rechnerisch" ist verfehlt.
- **Schwierigkeit:** Mit wanderndem Fortschritt ist der Spieler nach jedem Schiffskauf sofort stärker. Die Richtwerte für
  die Missionen 7–10 in `BALANCE.md` (hpMul 6/9/14/20) setzen genau das voraus. Bleibt es bei der heutigen Regel, müssten
  sie niedriger angesetzt werden.
- **Spielstand:** neue Version mit Umrechnung in `normalize`. Attribute: je Attribut das Maximum über alle Schiffe (niemand
  verliert etwas). Geräte: alle eingebauten Geräte ins gemeinsame Lager, das aktive Schiff behält seine. Waffenkühler: je
  Platz die höchste Stufe über alle Schiffe.

## 6. Aufgaben für Umsetzer

Nach der Zielstruktur in `ARCHITEKTUR.md` (2.2, 2.8). Voraussetzung: R1 (Daten aufgeteilt) und R2 (`gfx/shapes.js`) sind
abgeschlossen; für S3 zusätzlich R3 und UI-Aufgabe A5. Die Regeländerungen aus Abschnitt 5 und 7 sind **nicht** Teil dieser
Aufgaben – sie brauchen erst eine Entscheidung.

### S1 – Schiffsdaten und Skills

**Dateien:** `js/data/ships.js` (20 Einträge nach 1.2–1.5), `js/model/stats.js` (optionale Felder `reach`, `coDmg`, `gen`),
`js/game/combat.js` (`game.SKILLS`: `fokus`, `magnet`, `staffel`; Feld `wing`), `js/audio.js` nur falls ein Skill einen
eigenen Klang braucht, Selbsttest in `js/dev.js`.

**Ergebnis:** 20 Schiffe mit genau den Werten dieses Dokuments; die vier vorhandenen Kennungen unverändert; Reihenfolge in
`SHIPS` wie in Tabelle 1.2 (Preis aufsteigend). Die drei neuen Skills nach 3.2. Fehlende optionale Felder ändern nichts.

**Nicht anfassen:** Spielstand-Format, `normalize` (neue Schiffe entstehen wie bisher über `newShip` beim Kauf), Hangar.

**Abnahme:**
- `?selftest=1` OK; neue Prüfungen: 20 Schiffe; jedes hat alle Felder aus 1.1; `slots` zwischen 1 und 5; genau drei mit 5;
  jede Skill-Kennung hat einen Eintrag in `game.SKILLS`; `shipStats` liefert für jedes Schiff endliche Zahlen.
- Ein Spielstand von vorher lädt unverändert (Schiff, Geräte, Attribute der vier alten Schiffe).
- `?test=0&ship=<id>&sim=300&god=2&seed=1` endet für jedes der 20 Schiffe ohne Konsolenfehler; im Zeitraffer löst jeder der
  sieben Skills mindestens einmal aus.
- `tools\pruefen.ps1` ohne Fehler; Fingerabdruck und `soll.txt` erneuert (Änderung an Corsair und Aegis begründet).
- Danach Balancing: je Schiff ein Lauf `m=fix&ship=<id>` in der zu seiner Klasse passenden Mission; Ausreißer zurück an
  dieses Dokument.

### S2 – Silhouetten

**Dateien:** `js/gfx/shapes.js` (`gfx.SHAPES`, 16 neue Einträge nach 4.2), `js/data/ships.js` nur das Feld `color`.

**Ergebnis:** Jede Kennung aus `SHIPS` hat eine Form. `drawShip` bleibt unverändert (Flamme, Cockpit, Schräglage).

**Abnahme:**
- Selbsttest: zu jedem Schiff existiert eine Form; jede Form beginnt und endet auf x = 0 und bleibt in x ≤ 20, y −23…15.
- Ein Bild mit allen 20 Schiffen in Maßstab 1 und 2,2 nebeneinander liegt dem Bericht bei; kein Linienzug kreuzt sich; der
  UI/UX-Agent oder ein Mensch kann jedes Schiff ohne Farbe am Umriss benennen.
- Die vier alten Formen sind zahlengleich.

### S3 – Hangar für 20 Schiffe

**Dateien:** `js/ui/views.js` (Hangar, Reiter „Schiff" aus A5), `css/style.css` (Abschnitt Hangar). Abstimmung mit
`UIUX.md` A5: A5 sieht ein Raster mit vier Karten vor – das reicht für 20 nicht und wird durch diese Aufgabe ersetzt; die
Reiter „Ausrüstung" und „Attribute" aus A5 bleiben, wie dort beschrieben.

**Ergebnis:**
- Oben vier Klassen-Schalter (Einstieg, Mittelklasse, Oberklasse, Endspiel) mit Zähler „besessen/gesamt"; Vorauswahl ist
  die Klasse des aktiven Schiffs. Je Klasse höchstens sechs Kacheln, also ohne Scrollen bei 520 px Breite (3 Spalten).
- Kachel: Silhouette, Name, Waffenplätze als Punkte, Preis oder „Aktiv"/„Im Besitz"; gesperrte Schiffe gedimmt mit „ab
  Mission n" (nur falls 2.3 entschieden ist).
- Antippen wählt ein Schiff zur Ansicht, kauft aber nicht. Darunter die Detailkarte: Rolle, Stärke und Schwäche in einem
  Satz, Skill, Zusatzplätze als Pips je Art, und die Kennwerte **im Vergleich zum aktiven Schiff** (Balken mit Differenz,
  grün/rot): Hülle, Schild, Regeneration, Tempo, Kühlung, Schadensfaktor, Schussfolge, Krit, Waffenplätze. Knopf „Kaufen
  ◈ x" bzw. „Fliegen".
- Kauf mit Bestätigung ab 5000 Credits (ein Fehlkauf der Aegis ist nicht rückgängig zu machen).

**Abnahme:**
- `?view=hangar` in 520×900 und 1200×800: jede Klasse passt ohne Scrollen über die Detailkarte; keine Kachel schmaler als
  88 px, Knöpfe mindestens 44 px hoch.
- Mit `?credits=50000`: Schiff ansehen ändert das aktive Schiff nicht; Kaufen zieht den Preis ab, legt das Schiff an und
  macht es aktiv; ein besessenes Schiff lässt sich ohne Kosten wählen.
- Vergleichswerte der Detailkarte stimmen mit `SP.shipStats` überein (Stichprobe: Aegis gegen Vanguard).
- `tools\pruefen.ps1` ohne Fehler; Ansicht `hangar` ohne Konsolenfehler.

## 7. Offene Entscheidungen

1. **Fortschritt beim Schiffswechsel** (Abschnitt 5): Attribute zum Piloten, Geräte als Inventar, Waffenkühler je Platz?
   Ohne diese Entscheidung sind 20 Schiffe mit der Credit-Kurve nicht vereinbar.
2. **Freischaltung nach Missionen** (`unlock`, 2.3) oder nur über den Preis?
3. **Aegis 40000 statt 45000** und stärkere Grundwerte (1.5) – weicht von den gerade erst gesetzten Werten ab.
4. **Wingman-Schaden wächst mit der Waffenstufe** – nötig, damit der Träger ein Profil hat (1.4). Ohne das sollte das `nest`
   durch ein anderes Schiff ersetzt werden.
5. **Vier neue optionale Schiffsfelder** (`reach`, `coDmg`, `gen`, `wing`) und drei neue Skills – Umfang einverstanden?
6. **Ein Schiff mit nur einem Waffenplatz** (Stilett): reizvoll, aber die Werkstatt (leere Plätze 2–5) und das automatische
   Ausrüsten gefundener Waffen müssen damit umgehen.
7. Was nur ein Mensch beurteilen kann: ob sich die Schiffe unterschiedlich **anfühlen** (Tempo 205 gegen 390), ob 20
   Schiffe in der Übersicht zu viel sind, und ob die Silhouetten gefallen.
