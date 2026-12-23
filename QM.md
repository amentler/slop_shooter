# Starfall Protocol – QM-Bericht (Runde 1, 23.12.2026)

Dieser Bericht hält fest, was die Qualitätssicherung geprüft und gefunden hat. Der Soll-Zustand steht in `SPIELDEFINITION.md`, der Umsetzungsstand in `TODO.md`.

**Geprüfter Stand:** `data.js` 15:53, `save.js` 15:53, `game.js` 15:54, `main.js` 15:52, `ui.js` 16:05. `ui.js` wurde während der Prüfung an einer Zeile geändert (`onDrop`: eine Waffe aus einem Platz, auf eine Kachel gelegt, wird nur noch abgelegt); die betroffenen Fälle wurden danach neu ausgeführt.

**Zu den Ortsangaben:** Genannt sind Funktion und Zeile. Die Zeilen gelten für den geprüften Stand und verschieben sich; maßgeblich ist der Funktionsname.

**Kennzeichnung der Belege:** „ausgeführt" heißt, der Fall lief im Browser (headless Edge). „gelesen" heißt, es ist eine Schlussfolgerung aus dem Code. „gerechnet" heißt, die Zahl stammt aus `SP.buildWeapon` bzw. `SP.shipStats`.

## Zusammenfassung

Im normalen Spiel gibt es keinen Absturz: Selbsttest, alle drei Missionen, alle Ansichten und alle 130 Waffen laufen fehlerfrei. Gefunden wurden ein Absturz bei manipuliertem Import, sieben Fälle von falschem Verhalten und eine deutlich schiefe Hitzebilanz.

Zu den vier vorab genannten Punkten:

| Punkt | Ergebnis | Befund |
|---|---|---|
| (a) Phantom verliert mit `god=1` Hülle | erklärt: Der Schaden entsteht vor dem Start des Zeitraffers, nicht währenddessen | F1 |
| (b) Co-Pilot-Bonus fehlt in der DPS-Anzeige der Plätze | bestätigt | F3 |
| (c) Feuerrate-/Krit-Drops im Testgelände | Die Werte stimmen; Chip-Markierung und Zähler im Flugbild passen nicht | F7 |
| (d) Balance der Fusionen | nicht ausbalanciert, vor allem bei der Hitze | V1, Abschnitt 3 |

---

## 1. Befunde nach Schwere

### Absturz / Datenverlust

#### A1 – Import mit Kennung „constructor" macht die Werkstatt unbenutzbar (ausgeführt)

- **Eingabe:** Import von `{"v":3,"inv":{"constructor:1":1}}` oder `"ship":"constructor"`. Auch `toString` und `__proto__` werden als Waffe akzeptiert.
- **Erwartet:** Unbekannte Kennungen werden verworfen.
- **Tatsächlich:** Der Import meldet Erfolg und speichert. Danach bleibt die Werkstatt leer, die Fehlerleiste zeigt „Cannot read properties of undefined (reading 'form')". Das bleibt nach dem Neuladen so; nur „Spielstand löschen" hilft.
- **Ort:** `save.js` – `SP.parseKey` (Zeile 16, `SP.MODULES[p[0]]`), `normalize` (Zeile 57, `s.ships[o.ship]`); der Fehler tritt in `SP.buildWeapon` (Zeile 335) auf.
- **Vorschlag:** Kennungen mit `Object.prototype.hasOwnProperty.call(...)` prüfen.

#### A2 – Unlesbarer Speicherinhalt wird stillschweigend ersetzt (ausgeführt)

- **Zustand:** Im `localStorage` steht `{nix` oder `42`.
- **Erwartet:** Ein Hinweis oder eine Sicherung des alten Inhalts.
- **Tatsächlich:** Es startet ein neuer Spielstand ohne Hinweis. Der alte Inhalt wird beim nächsten Speichern überschrieben.
- **Ort:** `save.js` – `SP.load` (Zeilen 88–92), `SP.persist`.
- **Vorschlag:** Den unlesbaren Rohtext unter einem zweiten Schlüssel aufheben und im Menü „Spielstand" melden.

### Falsches Verhalten

#### F1 – (a) `god=1` schützt erst ab Beginn des Zeitraffers (ausgeführt)

- **Zustand:** `?test=1&ship=phantom&sim=…&god=1`.
- **Erwartet:** Die Hülle bleibt voll.
- **Tatsächlich:** Die Mission startet sofort in Echtzeit, der Zeitraffer erst nach `load` plus 300 ms. Dazwischen läuft das Spiel ungeschützt.
  - Mit `sim=1` gemessen: 5 von 6 Läufen t ≈ 1,1–1,2 s, ein Kaltstart t = 5,85 s. Das sind 4,85 s ungeschützte Spielzeit.
  - Im eigenen Prüfrahmen vergingen bis zu 24 s: Phantom danach Hülle 11 von 70, Corsair schon vor Simulationsbeginn zerstört.
  - Innerhalb der Schleife ist kein Schaden möglich (gelesen: `hurt` bricht bei `p.inv > 0` ab, `game.js` Zeile 363).
  - Sieben Läufe über `shot.ps1` endeten mit voller Hülle.
- **Folge:** t und Abschüsse der Simulation sind nicht reproduzierbar.
- **Ort:** `main.js` – `DOMContentLoaded`-Behandlung, Abschnitt `test`/`sim` (Zeilen 57–64); `game.js` – `G.simulate` (Zeilen 1120–1126).
- **Vorschlag:** `G.simulate` direkt nach dem Start synchron aufrufen oder die Unverwundbarkeit schon beim Start setzen.

#### F2 – Dieselbe Waffe doppelt ausgerüstet nach Schiffswechsel (ausgeführt, Logik und Ziehen)

- **Zustand A:** Vanguard mit Co-Pilot-Sitz, einziger Laser im Co-Platz. Wechsel auf Phantom, Laser auf Platz 1 ziehen, zurück zur Vanguard.
- **Zustand B:** Die Waffe steckt in Platz 5 (Aegis). Auf der Corsair „An Co-Pilot" wählen, zurück zur Aegis.
- **Erwartet:** Ein Exemplar steckt in höchstens einem Platz.
- **Tatsächlich:** `slots = ["laser:1",…,"laser:1"]`. Die Waffe feuert doppelt (normal und als Co-Pilot), `SP.freeCount` liefert −1. Erst Neuladen oder Verschmelzen bereinigt das (dann läuft `SP.fixSlots`).
- **Ort:** `save.js` – `SP.freeCount` (sieht nur sichtbare Plätze), `SP.equip` (räumt nur die Plätze n bis 4), `SP.equipCo` (räumt gar nicht), Zeilen 152–175; `ui.js` – Aktion `selectShip` (Zeile 391).
- **Vorschlag:** In `SP.equip` und `SP.equipCo` das Exemplar aus jedem anderen Platz einschließlich Co-Platz nehmen, sobald alle Exemplare vergeben sind.

#### F3 – (b) Co-Pilot-Bonus fehlt in der Platz-Anzeige (ausgeführt)

- **Zustand:** Co-Pilot-Sitz Stufe 4, Pistole im Co-Platz.
- **Erwartet:** DPS 41.
- **Tatsächlich:** Der Platz zeigt „DPS 32". „Gesamt-DPS 166" rechnet richtig, die Plätze summieren sich aber auf 157. Dasselbe gilt für Detailfeld und Testgelände-Zeile (dort gelesen).
- **Ort:** `ui.js` – `slotBox` in `R.werkstatt` (Zeilen 160–163), `weaponLine` (Zeile 49) und `renderTest` (Zeile 519) rechnen mit `SP.buildWeapon`; der Bonus entsteht erst in `SP.loadout` (`save.js` Zeilen 380–385).
- **Vorschlag:** Die Platz-Anzeige aus `SP.shipLoadout` nehmen.

#### F4 – Stapel „×2" lässt sich nicht per Ziehen verschmelzen (ausgeführt)

- **Zustand:** Kachel `kanone:1 ×2`, auf sich selbst gezogen.
- **Erwartet** (Hilfetext der Werkstatt und `SPIELDEFINITION.md`, Abschnitt 8): Waffe der nächsten Stufe.
- **Tatsächlich:** Nichts. Es geht nur über den Knopf oder wenn die Exemplare verschiedene Upgrades haben.
- **Ort:** `ui.js` – `dropAt` (Zeilen 308–311) verwirft das eigene Element, obwohl `onDrop` (Zeile 287) den Fall vorsieht.
- **Vorschlag:** Ablegen auf der eigenen Kachel zulassen, wenn die Anzahl mindestens 2 ist.

#### F5 – Upgrade-Knopf trifft nicht das angetippte Exemplar (Logik ausgeführt, Verknüpfung zur Oberfläche gelesen)

- **Zustand:** `gewehr:1 ×2`, eines im Platz. Platz antippen, „+ einbauen".
- **Erwartet:** Das Upgrade landet in der Waffe im Platz.
- **Tatsächlich:** Es landet im freien Exemplar; der Platz bleibt unverändert. Gleiches gilt für „− ausbauen". Ziehen auf den Platz funktioniert richtig.
- **Ort:** `ui.js` – `slotBox` (Zeile 162, Auswahl `selW` ohne Platz), `upRow` (Zeile 216), Aktionen `upAdd` und `upDel` (Zeilen 442–452); `save.js` – `rekey` (Zeilen 242–248), `SP.applyUp`, `SP.removeUp`.
- **Vorschlag:** Die Auswahl merkt sich den Platz und reicht ihn an `SP.applyUp` und `SP.removeUp` weiter.

#### F6 – Verschmelzen, Teilen und Fusion leeren Waffenplätze ohne Hinweis (ausgeführt)

- **Zustand:** `kanone:1 ×2`, eine davon ausgerüstet, Knopf „2 → Stufe 2".
- **Erwartet:** Der Platz behält eine Waffe, oder es gibt eine Warnung.
- **Tatsächlich:** Der Platz ist danach leer; die neue Waffe liegt nur im Inventar. Die Rezept-Kachel nimmt ebenfalls ausgerüstete Exemplare, wenn kein freies da ist (gelesen, `SP.findKey`, `save.js` Zeilen 129–137).
- **Ort:** `save.js` – `SP.merge` (Zeile 191), `SP.split` (198), `SP.fuse` (228), jeweils mit `SP.fixSlots`; `ui.js` – Aktionen `merge`, `split`, `fusePair`, `fuse` (Zeilen 435–466).
- **Vorschlag:** Das Ergebnis in den frei gewordenen Platz setzen oder vorher warnen.

#### F7 – (c) Testgelände: Chip-Markierung und Zähler passen nicht (ausgeführt)

- **Zustand:** Kanone und Laser, 3× Feuerrate-Drop, 1× Krit-Drop.
- **Richtig:** Beide Waffen werden zu `…:3:1`, die Überschrift zeigt „je Waffe: 3", die Waffenzeilen rechnen korrekt.
- **Falsch:** Kein Chip ist markiert, weil es nur 0/2/4/…/10 gibt. Der Zähler unten links im Flugbild zählt über das Maximum hinaus („F18" bei wirksamen 10).
- **Ort:** `ui.js` – `renderTest` (Zeile 525); `game.js` – `applyPickup` (Zeilen 327–329), Anzeige der gesammelten Upgrades in `render` (Zeilen 1041–1045).
- **Vorschlag:** Chips in Einerschritten und den Zähler aus `testUp` lesen.

### Abweichung von einer Anforderung

#### V1 – Hitzebilanz: Waffen mit viel Hitze sind Rückschritte (gerechnet und per Missionslauf gemessen)

- Dauerleistung bei Überhitzung = Kühlung × (DPS ÷ Hitze). DPS je Hitze streut von 1,6 (Plasmasturm) bis 12,4 (Panzerbrecher).
- Auf der Vanguard (Kühlung 14): 3× Gewehrlauf ergeben 128 DPS dauerhaft, 3× Flak-Batterie nominell 241, dauerhaft 38.
- Gemessen in Mission 1: Flak 150 s, Plasmasturm 163 s, Kugelhagel 139 s – langsamer als Pistole (125–147 s) und Kanone (121–135 s).
- Am anderen Ende: Voll ausgebaut hat die Aegis Kühlung 238/s und Energie 150/s bei Bedarf 23; Hitze und Energie spielen dann keine Rolle mehr. Hülle 1530, Phantom-Tempo 1345.
- **Ort:** `data.js` – `SP.HEAT` (Zeile 114), `SP.SHIPS` (Zeilen 72–93), `SP.EQ_STEP`; `save.js` – `SP.attrAmp` und `SP.shipStats` (Zeilen 295–330).
- **Vorschlag:** Hitze je Geschoss bei Fächer- und Blasenwaffen senken oder deren Schaden heben, und die Verstärkung der Attribute durch Gerätestufen deckeln.

Schiffswerte im Ausbau (gerechnet):

| Schiff | Stand | Hülle | Schild | Tempo | Kühlung | Energie/s | Spitzenbedarf |
|---|---|---|---|---|---|---|---|
| Vanguard | Grundzustand | 100 | 50 | 300 | 14,0 | 10 | 9 |
| Vanguard | alle Geräte Stufe 1 | 140 | 75 | 345 | 19,6 | 20 | 24 |
| Vanguard | dazu alle Attribute voll | 308 | 165 | 552 | 49,0 | 44 | 24 |
| Vanguard | dazu alle Geräte Stufe 4 | 476 | 255 | 759 | 78,4 | 68 | 24 |
| Aegis | Grundzustand | 170 | 90 | 230 | 22,0 | 10 | 9 |
| Aegis | alles voll | 1530 | 675 | 322 | 237,6 | 150 | 23 |
| Phantom | Grundzustand | 70 | 40 | 390 | 11,0 | 10 | 9 |
| Phantom | alles voll | 126 | 72 | 1345 | 22,0 | 68 | 21 |
| Corsair | Grundzustand | 125 | 60 | 280 | 17,0 | 10 | 9 |
| Corsair | alles voll | 595 | 306 | 966 | 183,6 | 150 | 30 |

Der Spitzenbedarf enthält keine Waffenkühler (je feuernder Waffe 3/s).

#### V2 – Krit-Upgrades sind Feuerrate-Upgrades klar überlegen (gerechnet)

- 10 Krit-Upgrades: +48 % Schaden ohne Hitze. 10 Feuerrate-Upgrades: +150 % Schüsse und +150 % Hitze, DPS je Hitze unverändert.
- **Ort:** `data.js` – `SP.WUP` (Zeilen 118–121).
- **Vorschlag:** Beim Balancing gemeinsam mit V1 behandeln.

#### V3 – Tempo hängt von der Eingabeart ab (gelesen)

- Tasten fliegen mit 1,4 × Tempo, Ziehen mit bis zu 3 × Tempo.
- **Ort:** `game.js` – `update`, Abschnitt „Flug" (Zeilen 794 und 801).
- **Vorschlag:** Einen gemeinsamen Faktor verwenden.

#### V4 – Fusionsgebühr wird vor dem Gelingen abgebucht (gelesen)

- Die Aktionen `fusePair` und `fuse` rufen `pay()` vor `SP.fuse()` auf und prüfen das Ergebnis nicht. Derzeit ist das nicht auslösbar, widerspricht aber „Die Gebühr wird nur fällig, wenn die Fusion gelingt" (`SPIELDEFINITION.md`, Abschnitt 8).
- **Ort:** `ui.js` – `fusePair` (Zeilen 458–460), `fuse` (Zeilen 464–465).
- **Vorschlag:** Erst fusionieren, dann abbuchen.

#### V5 – Alte Schadenspunkte aus v1 verfallen ersatzlos (ausgeführt mit angenommenem v1-Format)

- `attrs.dmg: 4` taucht nach der Umrechnung nirgends auf. Feuerrate und Krit werden korrekt zu Upgrades (3 Stufen → 18 Upgrades).
- **Ort:** `save.js` – `normalize` (Zeilen 46–48).
- **Vorschlag:** In Credits oder Upgrades erstatten.

#### V6 – Hitze entsteht fortlaufend, nicht je Schuss (gelesen)

- Im Mittel ist das gleichwertig, außer im Phasenmodus; der steht schon als [O] in `SPIELDEFINITION.md`, Abschnitt 5.
- **Ort:** `game.js` – `update`, Abschnitt „Hitze" (Zeile 839).

### Unschönheit

| Nr. | Befund | Ort | Beleg |
|---|---|---|---|
| U1 | Der Selbsttest meldet „25 Prüfungen", enthält aber 24. `TODO.md` nennt noch 17. | `main.js` – `selftest` (Zeile 119) | ausgeführt |
| U2 | Beim Ziehen aus einem Platz leuchten Waffenkacheln weiter als Ziel, obwohl dort nur abgelegt wird. | `ui.js` – `dragMove` (Zeilen 312–317) gegen `onDrop` (Zeile 283) | ausgeführt |
| U3 | Zahlen mischen Punkt und Komma („Hitze 22.3/s" neben „+12,5 %"). | `ui.js` – `weaponLine`, `heatText`, `energyText` (Zeilen 56–70), `R.hangar` (Zeile 105) | ausgeführt |
| U4 | 58 Kachelbeschriftungen passen nicht in eine Zeile, zum Beispiel „Wellen-Raketen-Schnellfeuer-Kanone" (Kachelbreite 98 px). Bei 520 px sind sie umbrochen und lesbar. | `data.js` – `make` (Namensbildung, Zeile 429) | ausgeführt |
| U5 | Jede Aktion in der Werkstatt zeichnet rund 137 Icons neu. Die Zahl ist gemessen, die Dauer nicht. | `ui.js` – `UI.render` (Zeilen 39–45), `drawIcons` (Zeilen 260–263) | ausgeführt |
| U6 | Eine gehaltene Taste bleibt hängen, wenn das Fenster den Fokus verliert, ohne verdeckt zu sein. | `game.js` – `G.init`, `keyup` und `visibilitychange` (Zeilen 110–113) | gelesen |
| U7 | Die Parameter `ups` und `sel` fehlen im Kopfkommentar; `sel` allein wird ignoriert. | `main.js` – Kopfkommentar und `dev`-Liste (Zeilen 14–24) | gelesen |

---

## 2. Ausgeführte Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `?selftest=1` | OK |
| Mission 1 mit Pistole, `god=2` | Sieg nach 121 s, Hülle 100 |
| Mission 2 und 3 mit Pistole, `god=1` | Sieg nach 289 s und 360 s |
| Phantom in Mission 1–3, `god=1` (4 Läufe) | Sieg, Hülle 70 |
| Corsair (4 Fusionen, Co-Pilot, Waffenkühler 4) und Aegis (5 Waffen), Mission 3 | Sieg, keine Fehler |
| Mission 1 ohne Schutz, Pistole, stehend | verloren nach 64 s; Endbildschirm und Knöpfe richtig |
| Ansichten Werkstatt (900 und 520 px), Hangar, Testgelände als Bild | keine Fehlerleiste |
| Werkstatt-Knöpfe: kaufen, gesperrter Kauf, Detail, Verschmelzen, Teilen, Zerlegen, Rezept, Waffenkühler bis Stufe 4, Ablegen, Ausrüsten, An Co-Pilot | funktionieren; Credits stimmen (Fusion 300, Dreifach 600, Kühler 600+300+600+900) |
| Ziehen mit nachgebildeten Zeigerereignissen: Kachel→Platz, Platz↔Platz, Platz↔Co, Platz→Inventar, Upgrade→Kachel, Upgrade→Platz, Kachel→Kachel (Fusion, Dreifach), nicht fusionierbar, Platz→Kachel | funktionieren, außer F4 |
| Touch: gedrückt halten und ziehen (nachgebildet) | funktioniert |
| Hangar: alle Käufe und Aufwertungen für alle 4 Schiffe, bis nichts mehr geht | 412 Klicks ohne Fehler, alles voll, kostet zusammen 339.100 Credits |
| Spielstand: Kopieren, Datei-Export, Import (Müll, leer, gültig), Bloom, Zurücksetzen in zwei Schritten | funktionieren. Kopieren fällt ohne Zwischenablage auf „bitte manuell kopieren" zurück. Der Download selbst war nicht beobachtbar; das Fenster beendete sich in diesem Lauf nicht von selbst. |
| Echte Speicherung ohne Entwicklerparameter über Neuladen | Kauf bleibt erhalten |
| Alter v2-Stand im Speicher | richtig umgerechnet; Werkstatt und Hangar ohne Fehler |
| Umrechnung v1 und v2, Export→Import, Schlüssel-Normalisierung, Grenzwerte bei Credits | korrekt, außer V5 |
| Inventar-Grenzfälle: Upgrades bis Maximum, Verschmelzen auf Stufe 10, falsches Paar, Eindeutigkeit aller Fusionen, Zerlegen von Dreifach-Fusionen, kein Platz belegt, nur Co-Waffe | korrekt; 130 Waffen (10 + 36 + 84), keine doppelten Namen, kein Rezept ohne Weg |
| Rauchtest: jede der 130 Waffen 3 s feuern und zeichnen; 5 Waffen plus Co-Pilot auf Stufe 10 mit 10/10 Upgrades | keine Fehler |
| Testgelände: Chips, Stufe, Co-Pilot, alle Drops | nichts wird gespeichert; F7 |
| Pause, Weiter, Waffe schalten per Knopf und Taste | funktionieren |
| Skills von Aegis und Phantom im Zeitraffer | keine Fehler |
| Skill der Corsair im Zeitraffer | Auslösung nicht bestätigt: Im eigenen Lauf starb das Schiff vor Simulationsbeginn (F1); der Lauf über `shot.ps1` endete nach 122 s ohne Fehler |

---

## 3. DPS und Hitze

Werte für Stufe 1 auf der Vanguard, ohne Upgrades.

- **Dauer** ist die Dauerleistung einer einzelnen Waffe bei Kühlung 14: die DPS, solange die Hitze höchstens 14 beträgt, sonst 14 × DPS ÷ Hitze.
- **M1** ist die Zeit bis zum Sieg in Mission 1 mit `god=1` und pendelndem Schiff, zwei Läufe. Ein Wingman-Drop verfälscht um einige Sekunden. Die Untergrenze liegt bei etwa 70 s (Wellenplan) plus Bosskampf.

| Waffe | DPS | Hitze/s | DPS je Hitze | Dauer | M1 | Auffällig |
|---|---|---|---|---|---|---|
| Pistole | 31,5 | 5,1 | 6,2 | 31,5 | 125–147 s | |
| Schnellfeuer-Kanone | 37,1 | 9,7 | 3,8 | 37,1 | 121–135 s | |
| Gewehrlauf | 42,8 | 4,1 | 10,5 | 42,8 | 121–134 s | sehr sparsam |
| Streulauf | 56,7 | 15,3 | 3,7 | 51,9 | 128 s | überhitzt allein |
| Laser-Fokus | 39,4 | 9,0 | 4,4 | 39,4 | 128–134 s | |
| Energieblase | 40,3 | 8,4 | 4,8 | 40,3 | 119–134 s | |
| Flammen-Munition | 47,3 | 9,0 | 5,3 | 47,3 | 288 s | Simulation fliegt nicht in Reichweite |
| Wellenlauf | 34,8 | 6,6 | 5,3 | 34,8 | 135–147 s | |
| Raketenwerfer | 36,9 | 5,0 | 7,3 | 36,9 | 138 s | |
| Suchdrohnen | 22,0 | 3,6 | 6,2 | 22,0 | 108 s | niedrigste DPS, aber schneller als fast alle Basiswaffen |
| Sturmgewehr | 59,5 | 10,6 | 5,6 | 59,5 | 118–120 s | |
| Flak-Batterie | 80,3 | 29,9 | 2,7 | 37,6 | 148–152 s | schlechter als Pistole |
| Plasma-Repetierer | 58,0 | 19,3 | 3,0 | 42,0 | – | |
| Plasmaschrot | 64,3 | 30,8 | 2,1 | 29,2 | 128–130 s | Dauer unter Pistole |
| Feuersturm | 94,5 | 31,1 | 3,0 | 42,6 | – | |
| Explosivgeschosse | 40,2 | 5,0 | 8,1 | 40,2 | – | |
| Kugelhagel | 102,1 | 35,8 | 2,9 | 39,9 | 139 s | |
| Pulsfächer | 104,0 | 43,8 | 2,4 | 33,3 | 128–135 s | |
| Plasmasturm | 99,2 | 61,4 | 1,6 | 22,6 | 158–167 s | schlechtester Wert; überhitzt in 2 s |
| Prismen-Railgun | 80,3 | 35,1 | 2,3 | 32,0 | – | |
| Gauss-Repetierer | 94,2 | 17,2 | 5,5 | 76,5 | – | |
| Photonenlanze | 90,7 | 12,3 | 7,4 | 90,7 | 103 s | stärkste Dauerleistung |
| Panzerbrecher | 65,5 | 5,3 | 12,4 | 65,5 | 103–104 s | bester Wert, dazu Explosion 60, Brand, Durchschlag |
| Raketen-Thermallanze | 76,1 | 7,3 | 10,4 | 76,1 | 102–103 s | Ausreißer nach oben |
| Raketen-Feuersturm | 108,7 | 21,9 | 5,0 | 69,6 | 109–110 s | höchste DPS; 3 Raketen mit Explosion 60 |
| Wellen-Feuersturm | 108,7 | 35,1 | 3,1 | 43,4 | – | |
| Raketen-Railgun | 61,6 | 7,3 | 8,4 | 61,6 | 108–111 s | durchdringt alles und explodiert bei jedem Treffer |
| Raketen-Plasmaschrot | 73,9 | 38,3 | 1,9 | 27,0 | – | |
| Such-Plasmaschrot | 57,8 | 34,8 | 1,7 | 23,2 | 106–107 s | |
| Such-Laser-Fokus | 35,4 | 10,4 | 3,4 | 35,4 | 93–94 s | selbst zielender Strahl |
| Such-Railgun | 48,2 | 11,7 | 4,1 | 48,2 | 88 s | |
| Such-Hitzestrahl | 31,2 | 11,7 | 2,7 | 31,2 | 88 s | DPS unter Pistole, aber schnellster Lauf |
| Such-Gewehrlauf | 38,6 | 4,7 | 8,2 | 38,6 | 90–93 s | |
| Schlangenrakete | 37,5 | 7,3 | 5,1 | 37,5 | 92–94 s | |

Weitere Missionsläufe (M1, je zwei Läufe) zum Vergleich von Kern und Variante:

| Kern | Zeit | Wellen-Variante | Such-Variante | Raketen-Variante |
|---|---|---|---|---|
| Laser-Fokus | 134 s | 124–125 s | 93–94 s | – |
| Railgun | 119–121 s | 121 s | 88 s | 108–111 s |
| Breitbandstrahl | 122–128 s | 128–129 s | – | – |
| Hitzestrahl | 107 s | 102–105 s | 88 s | – |
| Gewehrlauf | 133 s | 125–128 s | 90–93 s | 128 s |
| Energieblase | 120–134 s | – | 93–94 s | 120–121 s |

### Auswertung

- **Zu heiß:** Fächer- und Blasenwaffen (Plasmasturm, Plasmaschrot samt Varianten, Pulsfächer, Prismen-Railgun, Flak, Kugelhagel) sind trotz hoher DPS im Dauereinsatz schlechter als Basiswaffen.
- **Zu günstig:** Panzerbrecher, Gewehrlauf und die Raketen-Varianten von Flammen- und Strahlkernen. Die Raketenregel nimmt den Flammen die kurze Reichweite und senkt bei Strahlen die Hitze von 11,7 auf 7,3; Durchschlag, Geschosszahl und Brand bleiben erhalten (`data.js` – `make`, Zweig `has('rakete')`, Zeilen 414–419).
- **Zielsuche:** Der Abzug von 10 % Schaden ist zu klein. Alle Such-Varianten gewinnen 25–40 s schneller als ihr Kern. Die Simulation zielt allerdings nicht; ein Mensch verkleinert den Abstand.
- **Welle:** immer besser als der Kern (+15 % Schaden bei gleicher Hitze je Sekunde). Im Lauf brachte sie 0–10 s.
- **Rangfolge:** DPS und tatsächliche Leistung laufen weit auseinander; die DPS-Anzeige taugt zum Vergleich wenig.
- **Voll belegte Plätze:** Eine zusätzliche Waffe, deren DPS je Hitze unter dem Schnitt der Bewaffnung liegt, senkt die Dauerleistung, sobald das Schiff überhitzt.

Die Tabelle aller 130 Waffen steht im Anhang.

---

## 4. Vorschläge für weitere Selbsttest-Fälle

1. `SP.parseKey('constructor:1')`, `'toString:1'` und `'__proto__:1'` liefern `null`; ein Import mit `ship: 'constructor'` fällt auf die Vanguard zurück.
2. Nach jeder Folge aus Schiffswechsel, `SP.equip` und `SP.equipCo` hält kein Schlüssel mehr Plätze, als Exemplare im Inventar liegen (beide Fälle aus F2).
3. `SP.applyUp` und `SP.removeUp` mit Platzangabe ändern genau diesen Platz, wenn daneben ein freies Exemplar liegt; ohne Platzangabe das freie.
4. Die Co-Waffe in `SP.loadout` hat DPS = `SP.buildWeapon`-DPS × `coDmg`, und die Summe stimmt.
5. Umrechnung: fester v1- und v2-Beispielstand mit erwartetem Ergebnis; Export→Import ergibt denselben Text; ein zweiter Import zählt Upgrades nicht doppelt.
6. Schlüssel-Normalisierung: `gewehr:1:0:0` wird zu `gewehr:1`, Upgrades über 10 werden gekappt, Stufe 0 und 11 verworfen.
7. Alle 130 Waffen: `SP.buildWeapon` liefert endliche Werte größer 0 für DPS, Hitze und Frequenz; jede Fusion hat mindestens einen Weg; `SP.fusionOf` ist für jedes Zutatenpaar eindeutig; `SP.unfuse(SP.fuse(x))` gibt die Zutaten des ersten Wegs zurück.
8. Zählung: 10 Basiswaffen, 36 Zweier- und 84 Dreifach-Fusionen; keine doppelten Namen.
9. Hitzeformel für eine Rakete und eine Dreifach-Fusion; Waffenkühler Stufe 4 ergibt Hitze × 0,3.
10. Upgrade-Rückgabe bei `SP.split`, `SP.unfuse` und der Rezept-Fusion; ein elfter Einbau wird abgelehnt.
11. Leere Bewaffnung ergibt die Pistole; nur eine Co-Waffe ergibt genau eine Waffe.
12. Balance-Wächter als Warnung: keine Fusion mit DPS je Hitze unter einem Grenzwert, keine mit DPS unter ihrer stärksten Zutat.
13. Die gemeldete Prüfzahl automatisch zählen statt fest eintragen.

---

## 5. Nicht prüfbar

- Echtes Touch-Gerät: Scrollen gegen Ziehen, Kontextmenü bei langem Druck, Treffgröße der Knöpfe, Leistung mit Bloom.
- Spielgefühl: Trägheit, das neue Flugverhalten (`keyMode` in `update` ist nur gelesen; kein Fehler gefunden), Schwierigkeit mit menschlichem Ausweichen.
- Ein echter alter Spielstand: Die v1- und v2-Beispiele sind aus dem Kommentar in `save.js` abgeleitet.
- Zwischenablage und Datei-Download im sichtbaren Browser; Datei-Import über den Dateidialog.
- Optik der 85 erzeugten Fusionen im Flug: Sie laufen fehlerfrei, angesehen wurden sie nicht.
- Schwenkende Strahlen der Wellen-Varianten gegen Einzelziele (`game.js` – `updateBeam`, Zeile 622): Der Lauf mit pendelndem Schiff zeigt keinen Nachteil, sagt aber nichts über einen zielenden Spieler.
- Energiemangel im Flug: nur gerechnet. Vanguard mit 3 Waffenkühlern: Bedarf 18 gegen Erzeugung 10, Speicher nach etwa 12 s leer, danach 80 % Tempo und 56 % Kühlerwirkung.

---

## 6. Prüfwerkzeuge

Sie liegen in `tools/qm/`. Der lokale Server muss unter `http://localhost:8080/` laufen.

| Datei | Zweck | Aufruf |
|---|---|---|
| `qmrun.ps1` | lädt eine Seite headless und gibt Titel und `<pre id="out">` aus | `qmrun.ps1 -name qm_logic -url "file:///…/qm_api.html?m=logic"` |
| `qm_api.html` | prüft die Logik aus `data.js` und `save.js` ohne Oberfläche; `m=logic` (Grenzfälle, Umrechnung), `m=table` (alle Waffen), `m=ships` (Schiffswerte) | über `qmrun.ps1` |
| `qmgame.ps1` | baut aus der aktuellen `index.html` eine Testseite mit `qm_ui.js` und führt sie aus | `qmgame.ps1 -name qm_werk -query "?m=werk&credits=20000&ups=5&eqlvl=4&view=werkstatt&mods=gewehr,gewehr,laser&co=pistole"` |
| `qm_ui.js` | bedient die echte Oberfläche (Klicks, Ziehen, Touch); `m=werk`, `werk2`, `hangar`, `save`, `persist`, `game`, `bench` | über `qmgame.ps1` |

**Achtung:** `qmrun.ps1` und `qmgame.ps1` enthalten noch den festen Pfad des Zwischenordners der Sitzung (Variable `$out`: Ablage von Protokollen, Browser-Profilen und der erzeugten Testseite; `qmgame.ps1` lädt `qm_ui.js` von dort) sowie den festen Pfad zu Edge. Vor der nächsten Nutzung `$out` anpassen, zum Beispiel auf `$PSScriptRoot`. `qm_api.html` und `qm_ui.js` enthalten keine festen Pfade, nur die Serveradresse.

Verwendete Aufrufe für `qm_ui.js`:

| Modus | Abfrage |
|---|---|
| `werk` | `?m=werk&credits=20000&ups=5&eqlvl=4&view=werkstatt&mods=gewehr,gewehr,laser&co=pistole` |
| `werk2` | `?m=werk2&credits=5000&ups=5&view=werkstatt&mods=gewehr,gewehr,laser,gewehr,kanone,blase` |
| `hangar` | `?m=hangar&credits=9999999&view=hangar` |
| `save` | `?m=save&credits=1234&view=spielstand` |
| `persist` | `?m=persist` (ohne Entwicklerparameter, lädt sich mehrfach neu) |
| `game` | `?m=game&credits=1` |
| `bench` | `?m=bench&credits=1&mis=0&ids=pistole,kanone,…` |

---

## Anhang: alle 130 Waffen

Stufe 1 auf der Vanguard, ohne Upgrades, erzeugt mit `qm_api.html?m=table` aus `SP.buildWeapon`. Zahlen mit Dezimalpunkt, wie ausgegeben.

- **Zutaten:** 1 = Basiswaffe, 2 = Zweier-Fusion, 3 = Dreifach-Fusion.
- **Art:** `hand` = von Hand festgelegt, `gen` = nach Regeln erzeugt.
- **Form:** `bullet` = Geschoss, `orb` = Energieblase, `flame` = Flamme, `beam` = Strahl.
- **Durchschlag:** 99 = durchdringt alles.
- **Merkmale:** W = Welle, R = Rakete, H = zielsuchende Geschosse, A = richtet sich selbst aus (Strahl oder Flamme).
- **Tempo:** Geschossgeschwindigkeit beim Abschuss; Raketen beschleunigen auf das 3,2-Fache.

| Kennung | Name | Zutaten | Art | Form | Schaden | Schüsse/s | Geschosse | DPS | Hitze je Geschoss | Hitze/s | DPS je Hitze | Brand | Explosion | Durchschlag | Merkmale | Tempo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `pistole` | Pistole | 1 | hand | bullet | 10.0 | 3.00 | 1 | 31.5 | 1.70 | 5.10 | 6.18 | 0 | 0 | 0 |  | 560 |
| `kanone` | Schnellfeuer-Kanone | 1 | hand | bullet | 6.2 | 5.70 | 1 | 37.1 | 1.70 | 9.69 | 3.83 | 0 | 0 | 0 |  | 560 |
| `gewehr` | Gewehrlauf | 1 | hand | bullet | 17.0 | 2.40 | 1 | 42.8 | 1.70 | 4.08 | 10.50 | 0 | 0 | 1 |  | 1064 |
| `streu` | Streulauf | 1 | hand | bullet | 6.0 | 3.00 | 3 | 56.7 | 1.70 | 15.30 | 3.71 | 0 | 0 | 0 |  | 560 |
| `laser` | Laser-Fokus | 1 | hand | beam | 12.5 | 3.00 | 1 | 39.4 | 3.00 | 9.00 | 4.38 | 0 | 0 | 0 |  | 560 |
| `blase` | Energieblase | 1 | hand | orb | 16.0 | 2.40 | 1 | 40.3 | 3.50 | 8.40 | 4.80 | 0 | 24 | 0 |  | 364 |
| `flamme` | Flammen-Munition | 1 | hand | flame | 3.0 | 15.00 | 1 | 47.3 | 0.60 | 9.00 | 5.25 | 6 | 0 | 0 |  | 336 |
| `sturm` | Sturmgewehr | 2 | hand | bullet | 10.5 | 5.40 | 1 | 59.5 | 1.95 | 10.56 | 5.64 | 0 | 0 | 1 |  | 1064 |
| `flak` | Flak-Batterie | 2 | hand | bullet | 5.0 | 5.10 | 3 | 80.3 | 1.95 | 29.91 | 2.69 | 0 | 22 | 0 |  | 560 |
| `puls` | Pulslaser | 2 | hand | bullet | 7.5 | 7.20 | 1 | 56.7 | 1.95 | 14.08 | 4.03 | 0 | 0 | 1 |  | 1344 |
| `brand` | Brandgeschosse | 2 | hand | bullet | 6.5 | 5.40 | 1 | 36.9 | 1.95 | 10.56 | 3.49 | 14 | 0 | 0 |  | 560 |
| `repet` | Plasma-Repetierer | 2 | hand | orb | 11.5 | 4.80 | 1 | 58.0 | 4.02 | 19.32 | 3.00 | 0 | 18 | 0 |  | 504 |
| `splitter` | Splitterlauf | 2 | hand | bullet | 7.5 | 3.00 | 3 | 70.9 | 1.95 | 17.59 | 4.03 | 0 | 0 | 1 |  | 1008 |
| `rail` | Railgun | 2 | hand | beam | 17.0 | 3.00 | 1 | 53.6 | 3.45 | 10.35 | 5.17 | 0 | 0 | 99 |  | 560 |
| `lanze` | Thermallanze | 2 | hand | flame | 4.2 | 15.00 | 1 | 66.2 | 0.69 | 10.35 | 6.39 | 8 | 0 | 0 |  | 420 |
| `ion` | Ionenlanze | 2 | hand | orb | 22.0 | 2.40 | 1 | 55.4 | 4.02 | 9.66 | 5.74 | 0 | 0 | 3 |  | 840 |
| `breit` | Breitbandstrahl | 2 | hand | beam | 12.0 | 3.00 | 1 | 37.8 | 3.45 | 10.35 | 3.65 | 0 | 0 | 99 |  | 560 |
| `feuersturm` | Feuersturm | 2 | hand | flame | 2.0 | 15.00 | 3 | 94.5 | 0.69 | 31.05 | 3.04 | 6 | 0 | 0 |  | 336 |
| `schrot` | Plasmaschrot | 2 | hand | orb | 8.0 | 2.55 | 3 | 64.3 | 4.02 | 30.79 | 2.09 | 0 | 20 | 0 |  | 392 |
| `hitze` | Hitzestrahl | 2 | hand | beam | 11.0 | 3.00 | 1 | 34.6 | 3.45 | 10.35 | 3.35 | 16 | 0 | 0 |  | 560 |
| `photon` | Photonengeschoss | 2 | hand | orb | 20.0 | 2.70 | 1 | 56.7 | 4.02 | 10.87 | 5.22 | 0 | 0 | 99 |  | 1120 |
| `explosiv` | Explosivgeschosse | 2 | hand | bullet | 15.0 | 2.55 | 1 | 40.2 | 1.95 | 4.99 | 8.06 | 5 | 70 | 0 |  | 560 |
| `kugelhagel` | Kugelhagel | 3 | hand | bullet | 6.0 | 5.40 | 3 | 102.1 | 2.21 | 35.80 | 2.85 | 0 | 0 | 1 |  | 1008 |
| `gauss` | Gauss-Repetierer | 3 | hand | bullet | 11.5 | 7.80 | 1 | 94.2 | 2.21 | 17.24 | 5.46 | 0 | 0 | 3 |  | 1456 |
| `drachen` | Drachenatem-Gewehr | 3 | hand | bullet | 10.0 | 5.40 | 1 | 56.7 | 2.21 | 11.93 | 4.75 | 18 | 0 | 1 |  | 1064 |
| `ionensturm` | Ionensturm | 3 | hand | orb | 16.0 | 4.80 | 1 | 80.6 | 4.55 | 21.84 | 3.69 | 0 | 0 | 3 |  | 840 |
| `pulsfaecher` | Pulsfächer | 3 | hand | bullet | 5.0 | 6.60 | 3 | 104.0 | 2.21 | 43.76 | 2.38 | 0 | 0 | 1 |  | 1344 |
| `brandhagel` | Brandhagel | 3 | hand | bullet | 5.0 | 5.10 | 3 | 80.3 | 2.21 | 33.81 | 2.38 | 12 | 24 | 0 |  | 560 |
| `plasmasturm` | Plasmasturm | 3 | hand | orb | 7.0 | 4.50 | 3 | 99.2 | 4.55 | 61.42 | 1.62 | 0 | 20 | 0 |  | 504 |
| `thermopuls` | Thermopuls | 3 | hand | bullet | 7.5 | 7.20 | 1 | 56.7 | 2.21 | 15.91 | 3.56 | 18 | 0 | 1 |  | 1344 |
| `photonenbombe` | Photonenbombe | 3 | hand | orb | 20.0 | 3.90 | 1 | 81.9 | 4.55 | 17.75 | 4.62 | 0 | 80 | 0 |  | 896 |
| `napalm` | Napalmwerfer | 3 | hand | bullet | 13.0 | 4.50 | 1 | 61.4 | 2.21 | 9.95 | 6.18 | 10 | 65 | 0 |  | 560 |
| `prisma` | Prismen-Railgun | 3 | hand | beam | 8.5 | 3.00 | 3 | 80.3 | 3.90 | 35.10 | 2.29 | 0 | 0 | 99 |  | 560 |
| `drachenfaecher` | Drachenfächer | 3 | hand | flame | 2.2 | 15.00 | 3 | 104.0 | 0.78 | 35.10 | 2.96 | 8 | 0 | 0 |  | 420 |
| `ionenfaecher` | Ionenfächer | 3 | hand | orb | 12.0 | 2.55 | 3 | 96.4 | 4.55 | 34.81 | 2.77 | 0 | 0 | 3 |  | 784 |
| `sonnenlanze` | Sonnenlanze | 3 | hand | beam | 19.0 | 3.00 | 1 | 59.9 | 3.90 | 11.70 | 5.12 | 18 | 0 | 99 |  | 560 |
| `photonenlanze` | Photonenlanze | 3 | hand | orb | 32.0 | 2.70 | 1 | 90.7 | 4.55 | 12.29 | 7.38 | 0 | 0 | 99 |  | 1344 |
| `panzerbrecher` | Panzerbrecher | 3 | hand | bullet | 26.0 | 2.40 | 1 | 65.5 | 2.21 | 5.30 | 12.35 | 8 | 60 | 1 |  | 1008 |
| `glutvorhang` | Glutvorhang | 3 | hand | beam | 13.0 | 3.00 | 1 | 41.0 | 3.90 | 11.70 | 3.50 | 14 | 0 | 99 |  | 560 |
| `photonenfaecher` | Photonenfächer | 3 | hand | orb | 11.5 | 2.70 | 3 | 97.8 | 4.55 | 36.86 | 2.65 | 0 | 0 | 99 |  | 1120 |
| `streubomben` | Streubomben | 3 | hand | bullet | 8.5 | 2.55 | 3 | 68.3 | 2.21 | 16.91 | 4.04 | 5 | 55 | 0 |  | 560 |
| `supernova` | Supernova | 3 | hand | orb | 22.0 | 2.70 | 1 | 62.4 | 4.55 | 12.29 | 5.08 | 14 | 50 | 99 |  | 896 |
| `welle` | Wellenlauf | 1 | hand | bullet | 8.5 | 3.90 | 1 | 34.8 | 1.70 | 6.63 | 5.25 | 0 | 0 | 0 | W | 560 |
| `rakete` | Raketenwerfer | 1 | hand | bullet | 26.0 | 1.35 | 1 | 36.9 | 3.74 | 5.05 | 7.30 | 0 | 55 | 0 | R | 252 |
| `drohne` | Suchdrohnen | 1 | hand | bullet | 10.0 | 2.10 | 1 | 22.0 | 1.70 | 3.57 | 6.18 | 0 | 0 | 0 | H | 308 |
| `kanone_welle` | Wellen-Schnellfeuer-Kanone | 2 | gen | bullet | 7.1 | 5.70 | 1 | 42.7 | 1.95 | 11.14 | 3.83 | 0 | 0 | 0 | W | 560 |
| `kanone_rakete` | Raketen-Schnellfeuer-Kanone | 2 | gen | bullet | 14.3 | 2.85 | 1 | 42.7 | 4.30 | 12.26 | 3.48 | 0 | 60 | 0 | R | 280 |
| `kanone_drohne` | Such-Schnellfeuer-Kanone | 2 | gen | bullet | 5.6 | 5.70 | 1 | 33.4 | 1.95 | 11.14 | 3.00 | 0 | 0 | 0 | H | 420 |
| `gewehr_welle` | Wellen-Gewehrlauf | 2 | gen | bullet | 19.5 | 2.40 | 1 | 49.3 | 1.95 | 4.69 | 10.50 | 0 | 0 | 1 | W | 1064 |
| `gewehr_rakete` | Raketen-Gewehrlauf | 2 | gen | bullet | 39.1 | 1.20 | 1 | 49.3 | 4.30 | 5.16 | 9.55 | 0 | 60 | 1 | R | 532 |
| `gewehr_drohne` | Such-Gewehrlauf | 2 | gen | bullet | 15.3 | 2.40 | 1 | 38.6 | 1.95 | 4.69 | 8.22 | 0 | 0 | 1 | H | 798 |
| `streu_welle` | Wellen-Streulauf | 2 | gen | bullet | 6.9 | 3.00 | 3 | 65.2 | 1.95 | 17.59 | 3.71 | 0 | 0 | 0 | W | 560 |
| `streu_rakete` | Raketen-Streulauf | 2 | gen | bullet | 13.8 | 1.50 | 3 | 65.2 | 4.30 | 19.35 | 3.37 | 0 | 60 | 0 | R | 280 |
| `streu_drohne` | Such-Streulauf | 2 | gen | bullet | 5.4 | 3.00 | 3 | 51.0 | 1.95 | 17.59 | 2.90 | 0 | 0 | 0 | H | 420 |
| `laser_welle` | Wellen-Laser-Fokus | 2 | gen | beam | 14.4 | 3.00 | 1 | 45.3 | 3.45 | 10.35 | 4.38 | 0 | 0 | 0 | W | 560 |
| `laser_rakete` | Raketen-Laser-Fokus | 2 | gen | bullet | 28.8 | 1.50 | 1 | 45.3 | 4.30 | 6.45 | 7.02 | 0 | 60 | 0 | R | 280 |
| `laser_drohne` | Such-Laser-Fokus | 2 | gen | beam | 11.3 | 3.00 | 1 | 35.4 | 3.45 | 10.35 | 3.42 | 0 | 0 | 0 | A | 560 |
| `blase_welle` | Wellen-Energieblase | 2 | gen | orb | 18.4 | 2.40 | 1 | 46.4 | 4.02 | 9.66 | 4.80 | 0 | 24 | 0 | W | 364 |
| `blase_rakete` | Raketen-Energieblase | 2 | gen | orb | 36.8 | 1.20 | 1 | 46.4 | 8.86 | 10.63 | 4.36 | 0 | 60 | 0 | R | 182 |
| `blase_drohne` | Such-Energieblase | 2 | gen | orb | 14.4 | 2.40 | 1 | 36.3 | 4.02 | 9.66 | 3.76 | 0 | 24 | 0 | H | 273 |
| `flamme_welle` | Wellen-Flammen-Munition | 2 | gen | flame | 3.4 | 15.00 | 1 | 54.3 | 0.69 | 10.35 | 5.25 | 6 | 0 | 0 | W | 336 |
| `flamme_rakete` | Raketen-Flammen-Munition | 2 | gen | bullet | 34.5 | 1.50 | 1 | 54.3 | 4.30 | 6.45 | 8.42 | 6 | 60 | 0 | R | 280 |
| `flamme_drohne` | Such-Flammen-Munition | 2 | gen | flame | 2.7 | 15.00 | 1 | 42.5 | 0.69 | 10.35 | 4.11 | 6 | 0 | 0 | A | 336 |
| `welle_rakete` | Wellenrakete | 2 | gen | bullet | 26.4 | 1.50 | 1 | 41.7 | 4.30 | 6.45 | 6.46 | 0 | 60 | 0 | WR | 280 |
| `welle_drohne` | Wellendrohne | 2 | gen | bullet | 10.3 | 3.00 | 1 | 32.6 | 1.95 | 5.86 | 5.56 | 0 | 0 | 0 | WH | 420 |
| `rakete_drohne` | Suchrakete | 2 | gen | bullet | 20.7 | 1.50 | 1 | 32.6 | 4.30 | 6.45 | 5.05 | 0 | 60 | 0 | RH | 210 |
| `kanone_gewehr_welle` | Wellen-Sturmgewehr | 3 | gen | bullet | 12.1 | 5.40 | 1 | 68.5 | 2.21 | 11.93 | 5.74 | 0 | 0 | 1 | W | 1064 |
| `kanone_gewehr_rakete` | Raketen-Sturmgewehr | 3 | gen | bullet | 24.1 | 2.70 | 1 | 68.5 | 4.86 | 13.13 | 5.22 | 0 | 60 | 1 | R | 532 |
| `kanone_gewehr_drohne` | Such-Sturmgewehr | 3 | gen | bullet | 9.5 | 5.40 | 1 | 53.6 | 2.21 | 11.93 | 4.49 | 0 | 0 | 1 | H | 798 |
| `kanone_streu_welle` | Wellen-Flak-Batterie | 3 | gen | bullet | 5.8 | 5.10 | 3 | 92.4 | 2.21 | 33.81 | 2.73 | 0 | 22 | 0 | W | 560 |
| `kanone_streu_rakete` | Raketen-Flak-Batterie | 3 | gen | bullet | 11.5 | 2.55 | 3 | 92.4 | 4.86 | 37.19 | 2.48 | 0 | 60 | 0 | R | 280 |
| `kanone_streu_drohne` | Such-Flak-Batterie | 3 | gen | bullet | 4.5 | 5.10 | 3 | 72.3 | 2.21 | 33.81 | 2.14 | 0 | 22 | 0 | H | 420 |
| `kanone_laser_welle` | Wellen-Pulslaser | 3 | gen | bullet | 8.6 | 7.20 | 1 | 65.2 | 2.21 | 15.91 | 4.10 | 0 | 0 | 1 | W | 1344 |
| `kanone_laser_rakete` | Raketen-Pulslaser | 3 | gen | bullet | 17.3 | 3.60 | 1 | 65.2 | 4.86 | 17.50 | 3.73 | 0 | 60 | 1 | R | 672 |
| `kanone_laser_drohne` | Such-Pulslaser | 3 | gen | bullet | 6.8 | 7.20 | 1 | 51.0 | 2.21 | 15.91 | 3.21 | 0 | 0 | 1 | H | 1008 |
| `kanone_blase_welle` | Wellen-Plasma-Repetierer | 3 | gen | orb | 13.2 | 4.80 | 1 | 66.7 | 4.55 | 21.84 | 3.05 | 0 | 18 | 0 | W | 504 |
| `kanone_blase_rakete` | Raketen-Plasma-Repetierer | 3 | gen | orb | 26.4 | 2.40 | 1 | 66.7 | 10.01 | 24.02 | 2.77 | 0 | 60 | 0 | R | 252 |
| `kanone_blase_drohne` | Such-Plasma-Repetierer | 3 | gen | orb | 10.3 | 4.80 | 1 | 52.2 | 4.55 | 21.84 | 2.39 | 0 | 18 | 0 | H | 378 |
| `kanone_flamme_welle` | Wellen-Brandgeschosse | 3 | gen | bullet | 7.5 | 5.40 | 1 | 42.4 | 2.21 | 11.93 | 3.55 | 14 | 0 | 0 | W | 560 |
| `kanone_flamme_rakete` | Raketen-Brandgeschosse | 3 | gen | bullet | 14.9 | 2.70 | 1 | 42.4 | 4.86 | 13.13 | 3.23 | 14 | 60 | 0 | R | 280 |
| `kanone_flamme_drohne` | Such-Brandgeschosse | 3 | gen | bullet | 5.9 | 5.40 | 1 | 33.2 | 2.21 | 11.93 | 2.78 | 14 | 0 | 0 | H | 420 |
| `kanone_welle_rakete` | Wellen-Raketen-Schnellfeuer-Kanone | 3 | gen | bullet | 16.4 | 2.85 | 1 | 49.1 | 4.86 | 13.86 | 3.54 | 0 | 60 | 0 | WR | 280 |
| `kanone_welle_drohne` | Such-Wellen-Schnellfeuer-Kanone | 3 | gen | bullet | 6.4 | 5.70 | 1 | 38.4 | 2.21 | 12.60 | 3.05 | 0 | 0 | 0 | WH | 420 |
| `kanone_rakete_drohne` | Such-Raketen-Schnellfeuer-Kanone | 3 | gen | bullet | 12.8 | 2.85 | 1 | 38.4 | 4.86 | 13.86 | 2.77 | 0 | 60 | 0 | RH | 210 |
| `gewehr_streu_welle` | Wellen-Splitterlauf | 3 | gen | bullet | 8.6 | 3.00 | 3 | 81.5 | 2.21 | 19.89 | 4.10 | 0 | 0 | 1 | W | 1008 |
| `gewehr_streu_rakete` | Raketen-Splitterlauf | 3 | gen | bullet | 17.3 | 1.50 | 3 | 81.5 | 4.86 | 21.88 | 3.73 | 0 | 60 | 1 | R | 504 |
| `gewehr_streu_drohne` | Such-Splitterlauf | 3 | gen | bullet | 6.8 | 3.00 | 3 | 63.8 | 2.21 | 19.89 | 3.21 | 0 | 0 | 1 | H | 756 |
| `gewehr_laser_welle` | Wellen-Railgun | 3 | gen | beam | 19.5 | 3.00 | 1 | 61.6 | 3.90 | 11.70 | 5.26 | 0 | 0 | 99 | W | 560 |
| `gewehr_laser_rakete` | Raketen-Railgun | 3 | gen | bullet | 39.1 | 1.50 | 1 | 61.6 | 4.86 | 7.29 | 8.44 | 0 | 60 | 99 | R | 280 |
| `gewehr_laser_drohne` | Such-Railgun | 3 | gen | beam | 15.3 | 3.00 | 1 | 48.2 | 3.90 | 11.70 | 4.12 | 0 | 0 | 99 | A | 560 |
| `gewehr_blase_welle` | Wellen-Ionenlanze | 3 | gen | orb | 25.3 | 2.40 | 1 | 63.8 | 4.55 | 10.92 | 5.84 | 0 | 0 | 3 | W | 840 |
| `gewehr_blase_rakete` | Raketen-Ionenlanze | 3 | gen | orb | 50.6 | 1.20 | 1 | 63.8 | 10.01 | 12.01 | 5.31 | 0 | 60 | 3 | R | 420 |
| `gewehr_blase_drohne` | Such-Ionenlanze | 3 | gen | orb | 19.8 | 2.40 | 1 | 49.9 | 4.55 | 10.92 | 4.57 | 0 | 0 | 3 | H | 630 |
| `gewehr_flamme_welle` | Wellen-Thermallanze | 3 | gen | flame | 4.8 | 15.00 | 1 | 76.1 | 0.78 | 11.70 | 6.50 | 8 | 0 | 0 | W | 420 |
| `gewehr_flamme_rakete` | Raketen-Thermallanze | 3 | gen | bullet | 48.3 | 1.50 | 1 | 76.1 | 4.86 | 7.29 | 10.43 | 8 | 60 | 0 | R | 280 |
| `gewehr_flamme_drohne` | Such-Thermallanze | 3 | gen | flame | 3.8 | 15.00 | 1 | 59.5 | 0.78 | 11.70 | 5.09 | 8 | 0 | 0 | A | 420 |
| `gewehr_welle_rakete` | Wellen-Raketen-Gewehrlauf | 3 | gen | bullet | 45.0 | 1.20 | 1 | 56.7 | 4.86 | 5.83 | 9.71 | 0 | 60 | 1 | WR | 532 |
| `gewehr_welle_drohne` | Such-Wellen-Gewehrlauf | 3 | gen | bullet | 17.6 | 2.40 | 1 | 44.3 | 2.21 | 5.30 | 8.36 | 0 | 0 | 1 | WH | 798 |
| `gewehr_rakete_drohne` | Such-Raketen-Gewehrlauf | 3 | gen | bullet | 35.2 | 1.20 | 1 | 44.3 | 4.86 | 5.83 | 7.60 | 0 | 60 | 1 | RH | 399 |
| `streu_laser_welle` | Wellen-Breitbandstrahl | 3 | gen | beam | 13.8 | 3.00 | 1 | 43.5 | 3.90 | 11.70 | 3.72 | 0 | 0 | 99 | W | 560 |
| `streu_laser_rakete` | Raketen-Breitbandstrahl | 3 | gen | bullet | 27.6 | 1.50 | 1 | 43.5 | 4.86 | 7.29 | 5.96 | 0 | 60 | 99 | R | 280 |
| `streu_laser_drohne` | Such-Breitbandstrahl | 3 | gen | beam | 10.8 | 3.00 | 1 | 34.0 | 3.90 | 11.70 | 2.91 | 0 | 0 | 99 | A | 560 |
| `streu_blase_welle` | Wellen-Plasmaschrot | 3 | gen | orb | 9.2 | 2.55 | 3 | 73.9 | 4.55 | 34.81 | 2.12 | 0 | 20 | 0 | W | 392 |
| `streu_blase_rakete` | Raketen-Plasmaschrot | 3 | gen | orb | 18.4 | 1.27 | 3 | 73.9 | 10.01 | 38.29 | 1.93 | 0 | 60 | 0 | R | 196 |
| `streu_blase_drohne` | Such-Plasmaschrot | 3 | gen | orb | 7.2 | 2.55 | 3 | 57.8 | 4.55 | 34.81 | 1.66 | 0 | 20 | 0 | H | 294 |
| `streu_flamme_welle` | Wellen-Feuersturm | 3 | gen | flame | 2.3 | 15.00 | 3 | 108.7 | 0.78 | 35.10 | 3.10 | 6 | 0 | 0 | W | 336 |
| `streu_flamme_rakete` | Raketen-Feuersturm | 3 | gen | bullet | 23.0 | 1.50 | 3 | 108.7 | 4.86 | 21.88 | 4.97 | 6 | 60 | 0 | R | 280 |
| `streu_flamme_drohne` | Such-Feuersturm | 3 | gen | flame | 1.8 | 15.00 | 3 | 85.1 | 0.78 | 35.10 | 2.42 | 6 | 0 | 0 | A | 336 |
| `streu_welle_rakete` | Wellen-Raketen-Streulauf | 3 | gen | bullet | 15.9 | 1.50 | 3 | 75.0 | 4.86 | 21.88 | 3.43 | 0 | 60 | 0 | WR | 280 |
| `streu_welle_drohne` | Such-Wellen-Streulauf | 3 | gen | bullet | 6.2 | 3.00 | 3 | 58.7 | 2.21 | 19.89 | 2.95 | 0 | 0 | 0 | WH | 420 |
| `streu_rakete_drohne` | Such-Raketen-Streulauf | 3 | gen | bullet | 12.4 | 1.50 | 3 | 58.7 | 4.86 | 21.88 | 2.68 | 0 | 60 | 0 | RH | 210 |
| `laser_blase_welle` | Wellen-Photonengeschoss | 3 | gen | orb | 23.0 | 2.70 | 1 | 65.2 | 4.55 | 12.29 | 5.31 | 0 | 0 | 99 | W | 1120 |
| `laser_blase_rakete` | Raketen-Photonengeschoss | 3 | gen | orb | 46.0 | 1.35 | 1 | 65.2 | 10.01 | 13.51 | 4.83 | 0 | 60 | 99 | R | 560 |
| `laser_blase_drohne` | Such-Photonengeschoss | 3 | gen | orb | 18.0 | 2.70 | 1 | 51.0 | 4.55 | 12.29 | 4.15 | 0 | 0 | 99 | H | 840 |
| `laser_flamme_welle` | Wellen-Hitzestrahl | 3 | gen | beam | 12.6 | 3.00 | 1 | 39.8 | 3.90 | 11.70 | 3.41 | 16 | 0 | 0 | W | 560 |
| `laser_flamme_rakete` | Raketen-Hitzestrahl | 3 | gen | bullet | 25.3 | 1.50 | 1 | 39.8 | 4.86 | 7.29 | 5.46 | 16 | 60 | 0 | R | 280 |
| `laser_flamme_drohne` | Such-Hitzestrahl | 3 | gen | beam | 9.9 | 3.00 | 1 | 31.2 | 3.90 | 11.70 | 2.67 | 16 | 0 | 0 | A | 560 |
| `laser_welle_rakete` | Wellen-Raketen-Laser-Fokus | 3 | gen | bullet | 33.1 | 1.50 | 1 | 52.1 | 4.86 | 7.29 | 7.14 | 0 | 60 | 0 | WR | 280 |
| `laser_welle_drohne` | Such-Wellen-Laser-Fokus | 3 | gen | beam | 12.9 | 3.00 | 1 | 40.8 | 3.90 | 11.70 | 3.48 | 0 | 0 | 0 | WA | 560 |
| `laser_rakete_drohne` | Such-Raketen-Laser-Fokus | 3 | gen | bullet | 25.9 | 1.50 | 1 | 40.8 | 4.86 | 7.29 | 5.59 | 0 | 60 | 0 | RH | 210 |
| `blase_flamme_welle` | Wellen-Explosivgeschosse | 3 | gen | bullet | 17.3 | 2.55 | 1 | 46.2 | 2.21 | 5.64 | 8.20 | 5 | 70 | 0 | W | 560 |
| `blase_flamme_rakete` | Raketen-Explosivgeschosse | 3 | gen | bullet | 34.5 | 1.27 | 1 | 46.2 | 4.86 | 6.20 | 7.45 | 5 | 85 | 0 | R | 280 |
| `blase_flamme_drohne` | Such-Explosivgeschosse | 3 | gen | bullet | 13.5 | 2.55 | 1 | 36.1 | 2.21 | 5.64 | 6.41 | 5 | 70 | 0 | H | 420 |
| `blase_welle_rakete` | Wellen-Raketen-Energieblase | 3 | gen | orb | 42.3 | 1.20 | 1 | 53.3 | 10.01 | 12.01 | 4.44 | 0 | 60 | 0 | WR | 182 |
| `blase_welle_drohne` | Such-Wellen-Energieblase | 3 | gen | orb | 16.6 | 2.40 | 1 | 41.7 | 4.55 | 10.92 | 3.82 | 0 | 24 | 0 | WH | 273 |
| `blase_rakete_drohne` | Such-Raketen-Energieblase | 3 | gen | orb | 33.1 | 1.20 | 1 | 41.7 | 10.01 | 12.01 | 3.47 | 0 | 60 | 0 | RH | 137 |
| `flamme_welle_rakete` | Wellen-Raketen-Flammen-Munition | 3 | gen | bullet | 39.7 | 1.50 | 1 | 62.5 | 4.86 | 7.29 | 8.57 | 6 | 60 | 0 | WR | 280 |
| `flamme_welle_drohne` | Such-Wellen-Flammen-Munition | 3 | gen | flame | 3.1 | 15.00 | 1 | 48.9 | 0.78 | 11.70 | 4.18 | 6 | 0 | 0 | WA | 336 |
| `flamme_rakete_drohne` | Such-Raketen-Flammen-Munition | 3 | gen | bullet | 31.1 | 1.50 | 1 | 48.9 | 4.86 | 7.29 | 6.71 | 6 | 60 | 0 | RH | 210 |
| `welle_rakete_drohne` | Schlangenrakete | 3 | gen | bullet | 23.8 | 1.50 | 1 | 37.5 | 4.86 | 7.29 | 5.14 | 0 | 60 | 0 | WRH | 210 |
