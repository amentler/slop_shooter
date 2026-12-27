# Missionen – Etappen und Missionen 7 bis 10

> Die Nummern hier sind die der alten Reihenfolge. Gültig ist `KAMPAGNE.md` 1: Herzwerk ist Mission 10, Echo Mission 11 und das Finale (seit 27.12.2026).

Stand: 24.12.2026, Leveldesign. Gebaut: Etappen der Missionen 1 bis 6 (Aufgaben E1–E4, siehe 2.1) und die Missionen 7 bis 10 (siehe 3.8 und 3.9). Grundlage: `SPIELDEFINITION.md`, `ARCHITEKTUR.md`, `GEGNER.md`,
`WIRTSCHAFT.md`, `BALANCE.md`, `CRAFTING.md`, `VFX.md`, `js/data/levels.js`, `js/data/world.js`, `js/game/*`.

**Vom Konzept wurde nichts gespielt; Gebautes ist nur simuliert (2.1, 3.8, 3.9).** Zeiten, Summen und Anteile sind aus den Daten gerechnet; alle Zahlen sind
Startwerte [V] für das Balancing. W = Einnahme eines Siegs nach `WIRTSCHAFT.md` 1.1. Feldmaße: 400 breit, 600–860 hoch.

Inhalt: 1 Etappenregeln · 2 Missionen 1–6 · 3 Missionen 7–10 · 4 Datenformat · 5 Aufgaben · 6 Annahmen, Widersprüche, offene Fragen · 7 Wellenpläne 7–10

---

## 1. Etappenregeln

### 1.1 Begriffe und Dauer

| Begriff | Bedeutung |
|---|---|
| **Einsatz** | ein zusammenhängender Versuch an einer Mission; endet mit Sieg, Zerstörung oder „Einsatz beenden" |
| **Etappe** | ein Flug am Stück, 60 bis 110 s; M1 hat eine, M2–M4 haben zwei, M5–M10 drei |
| **Abschluss** | der Zwischengegner am Ende einer Etappe, der Boss am Ende der letzten |
| **Wegpunkt** | die Etappe, an der man eine noch nicht gewonnene Mission wieder aufnimmt |

- Jede Etappe beginnt mit 2 s Ruhe, hat einen eigenen Namen und eine Wellenuhr ab 0.
- Der Abschluss erscheint, wenn Wellen und Gelände durch sind (wie heute der Boss). Ein Zwischengegner als Abschluss **zieht
  nicht ab**. Damit niemand festhängt, verliert er ab 60 s Kampf 2 % seines Lebens je Sekunde (er qualmt sichtbar).
  Zwischengegner mitten in der Etappe verhalten sich wie in `GEGNER.md` 4.4.

### 1.2 Übergang

| Schritt | Was der Spieler sieht und tun kann |
|---|---|
| 1. Abschluss fällt | Gegnergeschosse verschwinden, Banner „ETAPPE 1 GESCHAFFT". Alle Münzen und Drops fliegen zum Schiff, nichts geht verloren (1,5 s). |
| 2. Ausflug | Das Schiff zieht nach oben aus dem Bild (1 s). Danach ist gespeichert. |
| 3. Etappenblatt | Punktreihe ●○○, Eingesammeltes, Etappenprämie, Fundstücke als Icons; darunter die nächste Etappe mit Name, Klima, Gelände und Abschluss. Kein Zeitdruck. |
| 4. Knöpfe | **Weiter** (groß, unten, Daumenreichweite) · **Werkstatt** (mit Zahl der neuen Funde) · klein: Einsatz beenden |
| 5. Werkstatt | Lager, Werkbank, Rezeptbuch, Ein- und Ausbau offen. Händler, Attributkauf und Schiffswechsel geschlossen mit Hinweis „Händler nur zwischen Einsätzen". Kopfleiste: „Weiter zu Etappe 2" statt „Menü". |

Im Flug ändert sich nichts: Attribut-Drops wirken sofort, gefundene Waffen gehen in einen freien Platz, sonst ins Lager.

### 1.3 Was erhalten bleibt

| Gut | nächste Etappe | nach Zerstörung oder Ende |
|---|---|---|
| Credits, Waffen, Upgrades, Attributpunkte, Rezepte | bleibt | bleibt |
| Hülle, Schild, Energie | **voll** | voll |
| Hitze, Skill-Abklingzeit, Ladung der Superwaffen | 0 / bereit / leer | ebenso |
| Verlorene Wingmen | **alle wieder da** | alle wieder da |
| Reflexionsschild und andere Kurzzeitwirkungen, Kletten | weg | weg |

Begründung: Wer an der Etappe neu beginnt (1.4), muss volle Hülle haben, sonst sitzt er mit 10 % in einer Sackgasse. Käme er
nach einem *Sieg* mit weniger Hülle an als nach einer *Niederlage*, lohnte sich das Sterben. Also startet jede Etappe gleich.
Der Ausgleich steckt in der Steigerung: normale Gegner haben je Etappe **×1,0 / ×1,15 / ×1,3** Leben (`BALANCE.md` 8);
Schaden und Boss-Leben bleiben unberührt.

### 1.4 Scheitern, Abbrechen, Wiedereinstieg

**Man steigt an der gescheiterten Etappe wieder ein.** Drei Gründe: Am Handy soll ein Neuanfang nicht vier Minuten kosten. Geübt
wird, was nicht geklappt hat. „Zwei bis drei Versuche" des schwachen Spielers heißt dann ein bis zwei Etappen erneut, nicht
die ganze Mission.

| Fall | Einsatz | Wegpunkt | Credits | Händler |
|---|---|---|---|---|
| Schiff zerstört | endet | bleibt an dieser Etappe | Eingesammeltes bleibt, dazu Bergung (1.6) | **offen** |
| Pause → „Etappe neu starten" | läuft weiter, zählt als Fehlversuch | bleibt | Eingesammeltes bleibt, keine Bergung | zu |
| Etappenblatt → „Einsatz beenden" | endet | **zurück auf Etappe 1** (Rückfrage) | alles bleibt | offen |
| Pause → „Einsatz beenden" | wie Zerstörung, aber ohne Bergung und mit Wegpunkt auf Etappe 1 (Rückfrage) | Etappe 1 | Eingesammeltes bleibt | offen |
| Mission gewonnen | endet | gelöscht | siehe 1.6 | offen |

- Eine Zerstörung beendet den Einsatz: Der Spieler steht „zwischen Missionen" und darf kaufen, gerade dafür behält er die
  Münzen. Nach einer *geschafften* Etappe läuft der Einsatz, der Händler ist zu. Wer nur zum Einkaufen aussteigt, verliert
  den Wegpunkt; so bleibt „kaufen nur zwischen Missionen" wirksam.
- Die Kampagne zeigt je Mission den Wegpunkt: Hauptknopf „Weiter ab Etappe 2", klein „Von vorn". Mehrere Missionen dürfen
  gleichzeitig einen Wegpunkt haben, aber nur ein Einsatz läuft.
- Verstärkung (`SP.RUN.hilfe`): ab der dritten Niederlage in derselben Etappe +15 % Hülle und Schild, je weitere +15 %, höchstens +60 %; endet mit der Etappe, abschaltbar.
- Wer eine Mission ohne Fehlversuch gewinnt, bekommt dort einen Stern. Er bringt nichts ein.

### 1.5 Speichern beim Schließen der Seite

| Zeitpunkt | gespeichert wird |
|---|---|
| Fund einer Waffe, eines Upgrades, eines Attributs | sofort (wie heute) |
| Etappe geschafft, vor dem Etappenblatt | Credits, Prämie, neuer Wegpunkt, „Einsatz läuft" |
| Seite verdeckt oder geschlossen (`visibilitychange`, `pagehide`) | die bis dahin eingesammelten Credits; Pause wie heute |
| Mitten in der Etappe | **kein** Zwischenstand des Flugs |

Wird die Seite im Flug geschlossen, beginnt man an derselben Etappe neu; ein Fehlversuch zählt nicht. Das Menü zeigt dann „Einsatz
fortsetzen: Minengürtel, Etappe 2". Gutgeschriebenes wird gemerkt, damit das Etappenende nichts doppelt bucht.

### 1.6 Prämien

| | 1 Etappe | 2 Etappen | 3 Etappen |
|---|---|---|---|
| Missionsprämie (20 % W) | 100 % | 40 / 60 % | 25 / 25 / 50 % |
| Zwischengegner (10 % W je Mission) | gleichmäßig auf alle Zwischengegner der Mission | ebenso | ebenso |
| Boss (15 % W), Erstbonus (25 % W) | nur beim Sieg | ebenso | ebenso |
| **Bergung** bei Zerstörung, Anteil der in dieser Etappe eingesammelten Gegner-Münzen zusätzlich | 0 % | 40 % | 40 % |

Die Bergung lag zuerst bei 50 und 100 %. Damit brachte absichtliches Verlieren in Mission 5 und 6 je Sekunde mehr ein als ein Sieg (1 207 gegen 908 und 1 565 gegen 1 414 Credits).

- **Warum Bergung:** `WIRTSCHAFT.md` rechnet je Niederlage 0,45 W, weil die ganze Mission neu geflogen wird. Beim Einstieg an
  der Etappe blieben etwa 0,13 W, und die Kampagne brächte bei 2,5 Versuchen nur rund 6,6 Mio statt der verlangten 7–10 Mio.
  Mit Bergung sind es rund 0,26 W je Niederlage und **rund 7,5 Mio** (4,54 Mio × (1,25 + 1,5 × 0,26)). Der Pflichtweg kostet
  6,99 Mio (`WIRTSCHAFT.md` 2.9).
- Bergung hängt am Eingesammelten; sofort zu sterben bringt nichts. Ab dem vierten Fehlversuch derselben Mission entfällt sie.
- **Halber Ertrag bei Wiederholung gilt je Etappe:** Eine schon geschaffte Etappe („Von vorn") bringt 50 % der Münzen und keine
  Etappenprämie. Eine gewonnene Mission bringt weiter insgesamt 0,5 W. Etappe 1 zu farmen lohnt damit nie mehr als ein ganzer Einsatz.
- **Drops** bleiben bei 10–15 s. Die Missionen 7–10 dauern 260–290 s statt der angenommenen 170–200 s: 10–11 Waffen je
  Siegflug statt 7,5. Das gleicht die kürzeren Fehlversuche aus (zusammen rund 15 Waffen bei 2,5 Versuchen,
  die Untergrenze der 15–19 aus `BALANCE.md` 6; E4 prüft es, Stellschraube ist `SP.WEAPON_DROP.chance`).

---

## 2. Missionen 1 bis 6 in Etappen

Zeiten in Klammern sind die heutigen `t` der Wellen und Geländeteile. Neue Zeit = alte Zeit minus Versatz. Heutige Wellen
bleiben in Art und Menge; Gruppen und neue Typen nach `GEGNER.md` 5 (Aufgabe G6). Länge = Flugzeit des guten Piloten bis zum
Etappenende; „heute" ist gemessen (`WIRTSCHAFT.md` 0), der Rest geschätzt.

| Mission | Etappe | Inhalt (heutige Zeiten) | Versatz | Zwischengegner | Länge |
|---|---|---|---|---|---|
| **1 Trümmerfeld** (heute 85 s → 100 s) | 1 Wrackfeld | alles, dann Goliath | 0 | Sichel mitten in der Etappe, t ≈ 40 (`GEGNER.md` 5) | 100 |
| **2 Ionen-Nebel** (114 → 145) | 1 Nebelbank | Wellen 1–29 samt Querläufern (22,5) | 0 | Sichel als Abschluss | 60 |
| | 2 Gewitterkern | Wellen 34–67, dann Hydra | 33 | Rottenführer mitten drin bei neu 22; spätere Wellen +10 s | 85 |
| **3 Zitadelle** (107 → 150) | 1 Vorwerk | Wellen 1–35 samt Spaltern (15) | 0 | Rottenführer als Abschluss | 60 |
| | 2 Innenhof | Wellen 40–75, dann Leviathan | 39 | Köcher mitten drin bei neu 23; spätere Wellen +10 s | 90 |
| **4 Minengürtel** (130 → 155) | 1 Geröll und Plattformen | Wellen 1–58, Meteoriten (10), Plattformen (36, 41) | 0 | Köcher als Abschluss | 80 |
| | 2 Das Netz | Wellen 63–86, Meteoriten (64), dann Arachne | 61 | Strudel nach dem Feld, vor Arachne | 75 |
| **5 Schwarmträger** (158 → 205) | 1 Schleusentor | Wellen 1–49, Gang (24) | 0 | Brennglas als Abschluss | 72 |
| | 2 Brutkammern | Wellen 56–86, Gang (66) | 54 | Rottenführer als Abschluss | 58 |
| | 3 Kern | Wellen 90 und 94, davor **neu** 4 Querläufer (t 2), 3 Stacheln (t 7), 1 Brutschiff (t 11), dann Matriarchin | 74 | – | 75 |
| **6 Schlund** (171 → 200) | 1 Vorfeld | Wellen 1–40, Meteoriten (6), Plattformen (26, 33) | 0 | Brennglas als Abschluss | 62 |
| | 2 Torgang | Wellen 52–82, Gang (46) | 42 | Strudel als Abschluss | 58 |
| | 3 Schlussansturm | Wellen 90–114, Meteoriten (88), dann Erebos | 86 | – | 80 |

- Mission 1 bleibt ungeteilt: Der erste Flug soll nicht durch ein Etappenblatt unterbrochen werden, und die Werkstatt lernt
  man danach mit Geld in der Hand kennen. Bergung gibt es dort nicht; eine Niederlage bringt im Mittel 7 000–9 000 (Vorgabe ≈ 10 000).
- Der Zuwachs (12–47 s je Mission) stammt vor allem aus den Zwischengegnern, die ohnehin geplant sind; die Etappen selbst kosten
  je 5–6 s, Mission 5 bekommt dazu rund 15 s neue Wellen.
- Der volle Zustand je Etappe macht M2–M6 leichter, die Lebensfaktoren ×1,15 / ×1,3 machen sie schwerer. Ob das aufgeht, muss
  E4 messen. Stellschraube ist der Etappenfaktor, nicht `hpMul`.
- `creditMul` sinkt mit den Zwischengegnern auf das 0,85-Fache (55 statt 65 % von W fallen von normalen Gegnern). Je
  Zwischengegner in M1–M6: 2 000 / 1 650 / 2 700 / 4 500 / 7 500 / 12 250.

### 2.1 Gebaut (E1–E4) und Abweichungen vom Konzept

Daten: `stages` und `SP.RUN` in `js/data/levels.js`; Regeln: `js/model/run.js`; Wächter und Ausflug: `js/game/stages.js`;
Zwischenstation: `js/ui/station.js`; Prüfungen: `js/tests/etappen.js`; Bilder im Handyformat: `tools/qm/etappen.html`.

| Mission | Etappen und Wächter (Waffe) | Dauer guter Pilot | mittel / schwach einkaufend, Versuche |
|---|---|---|---|
| 1 | eine | 81 s | 1,0 / 1,0 |
| 2 | Nebelbank, Nebelwächter (Streulauf 2) · Gewitterkern | 41 + 53 s | 1,15 / 1,35 |
| 3 | Vorwerk, Torwache (Ionenlanze 2) · Innenhof | 46 + 56 s | 1,45 / 1,9 |
| 4 | Geröllfeld, Minenmeister (Plasmaschrot 3) · Das Netz | 71 + 60 s | 1,8 / 2,05 |
| 5 | Schleusentor, Schleusenwart (Photonengeschoss 4) · Brutkammern, Brutmutter (Plasmaschrot 4) · Kern | 60 + 52 + 48 s | 1,1 / 1,7 |
| 6 | Vorfeld, Vorposten (Gauss-Repetierer 5) · Torgang, Torbrecher (Breitbandstrahl 5) · Schlussansturm | 57 + 56 + 71 s | 1,15 / 2,4 |

- Die fünf Zwischengegner aus `GEGNER.md` gibt es noch nicht; die Etappen enden deshalb mit **Wächtern** (vergrößerte bekannte Gegner).
- `stages` schneidet die vorhandenen Wellen (`von`, `ab`, `dazu`) oder bringt eigene `waves` und `terrain` mit; dazu `guard`, `hp`, `dmg`
  (Faktor auf `dmgMul`) und `welt` (Abwandlung des Hintergrunds, Vorgabe: Nummer der Etappe ab 0; im Flug `S.L.welt`).
- Es gibt keinen eigenen Ausgang `stage`: `S.over` ist `win`, `S.stage` und `S.stages` sagen, ob es weitergeht.
- Verworfen: der Stern und der halbe Ertrag bei Wiederholung. „Etappe neu starten“ zählt nicht als Fehlversuch.
- Schaden (`dmgMul`, `dmg`) neu gemessen, 40 Saaten je Klasse (`balrun.ps1`, `m=camp`, `pilot=3` bzw. `pilot=1&shop1=2`). Mittel liegt in M2, M5 und M6 unter 1,3 (Ziel 1,3–1,7), M4 knapp darüber.

---

## 3. Missionen 7 bis 10

### 3.1 Überblick und Werte

| | 7 Spiegelmeer | 8 Zwielicht | 9 Treibjagd | 10 Herzwerk |
|---|---|---|---|---|
| Kennung, Farbe | `spiegelmeer` `#7fe3ff` | `zwielicht` `#ff8f5a` | `treibjagd` `#ffc46b` | `herzwerk` `#ffd84d` |
| Neue Idee | Schüsse prallen an Spiegelplatten ab | das Umfeld heizt, kühlt und verdunkelt | Gegner überholen von hinten | alles folgt einem Takt |
| Spielgefühl | ruhig, genau, Billard | Platz und Hitze abwägen | gehetzt, kein sicherer Rand | Rhythmus lernen und nutzen |
| Klima | Frost, Spiegel | Glut / Frost / beide | alle vier | je zwei, zuletzt alle |
| geprägte Gegner | 35 % | 29 % | 34 % | 41 % |
| Zwischengegner | Köcher, Brennglas | Strudel, Köcher | Rottenführer, Sichel | Brennglas, Strudel |
| Boss | Narziss | Janus | Fenris | Kronos |
| `hpMul` (Etappe 1 / 2 / 3) | 7 (7 / 8,1 / 9,1) | 10 (10 / 11,5 / 13) | 16 (16 / 18,4 / 20,8) | 26 (26 / 29,9 / 33,8) |
| `dmgMul` mit Ausrüstung als Gegenstände | 4 | 5,3 | 6,7 | 8 |
| `dmgMul`, solange es die nicht gibt | 1,3 | 1,4 | 1,5 | 1,6 |
| Geschosstempo `shot` (4.2) | 1,5 | 1,5 | 1,55 | 1,6 |
| Boss-Leben / Credits | 25 000 / 60 000 | 38 000 / 99 000 | 60 000 / 164 000 | 100 000 / 270 000 |
| Credits je Zwischengegner | 20 000 | 33 000 | 54 500 | 90 000 |
| Prämie `reward` / Erstbonus `first` | 80 000 / 100 000 | 132 000 / 165 000 | 218 000 / 273 000 | 360 000 / 450 000 |
| `creditMul` (Startwert; im Spiel 52 / 81 / 124 / 165, `BALANCE.md` 17.7) | 140 | 200 | 360 | 575 |
| Gegner samt Drohnen der Träger, ohne Gelände | 142 | 177 | 155 | 158 |
| Waffen-Drops, Stufe | 4–6 | 5–7 | 7–9 | 8–9 |
| Ausrüstungs-Drops, Stufe | 2 × 6–7 | 2 × 7–8 | 2 × 8 | 2–3 × 8 |
| Länge der Etappen (s, geschätzt) | 80 / 80 / 85 | 85 / 85 / 85 | 80 / 80 / 80 | 85 / 90 / 95 |

`creditMul` = 0,55 W / 0,9 (gemessene Sammelquote) / Summe der Grund-Credits der Wellenpläne in Abschnitt 7
(1 752 / 2 010 / 1 834 / 1 910, mit angenommenen 8 für Klette, 18 Koppler, 14 Elster, 24 Hüter). E4 eicht nach.

### 3.2 Regeln für alle vier Bosse

| Regel | Grund |
|---|---|
| Mindestens 75 % der Kampfzeit von vorn treffbar; nie länger als 6 s am Stück nicht | Schiffe ohne Heck- oder Turmwaffe |
| Trefferkreis mindestens Radius 34 je Körper; keine Schwachstelle, die man zielgenau treffen muss | Flügelwaffen feuern in getrennten Spuren (Corsair ±17, Aegis ±26): Beide müssen treffen, wenn das Schiff mittig steht |
| Keine Phase *verlangt* die Heckwaffe, jeder Boss *belohnt* sie einmal | Corsair hat ein Viertel der Waffen am Heck |
| Boss-Leben ist auf Dauerschaden aller Plätze gerechnet; E4 misst jede Mission auch mit der Corsair mit Heckwaffe | sonst dauert der Kampf dort zu lange |
| Jeder flächige Angriff wird mindestens 0,55 s vorher am Ort gezeigt; freie Bahn mindestens 70 breit | langsamstes Schiff (Tempo 230, Tasten 322): nach 0,25 s Reaktion bleiben Wege von rund 65 |
| Angriffe von unten nur als angekündigte Bahn, nie als Geschoss | der Spieler steht am unteren Rand |
| Phasenwechsel räumt die Geschosse; höchstens zwei Angriffsarten gleichzeitig | Lesbarkeit am kleinen Bild |
| Ziel für die Kampfdauer: 35–60 s mit üblicher Bewaffnung | jede Phase wird mindestens zweimal gesehen |

### 3.3 Mission 7 – Spiegelmeer

*Hinter dem Schlund liegt ein gefrorenes Meer aus Spiegelschollen. Jeder Schuss findet seinen Weg, auch der eigene.*

**Neue Idee – Spiegelplatte** (Gelände `spiegel`): schräge Platte, 110–120 lang, 12 dick, zieht mit 60 nach unten.

| Punkt | Regel |
|---|---|
| Geschosse beider Seiten | prallen **einmal** ab, dann enden sie am nächsten Gelände. Eigene behalten Schaden, gegnerische fliegen mit 85 % Tempo und hellem Saum weiter. |
| Winkel | Platten stehen 45–60° schräg: Querschläger kommen von der Seite, nie von hinten. |
| Strahlen | enden an der Platte wie an anderem Gelände. |
| Berührung | wie Gelände: 8 × `dmgMul`, schiebt heraus. |
| Ankündigung | Banner „SPIEGELFELD"; Geschütze in der Spiegelgasse zeigen 0,6 s vorher eine dünne Linie **samt Knick**. |

| Etappe | Bogen | Gelände | Abschluss |
|---|---|---|---|
| 1 Treibeis | Jäger zum Ankommen, eine Platte allein, zwei Platten mit Spiegel-Schützen, Schirmzug hinter Platten | 5 Spiegelplatten | Köcher |
| 2 Spiegelgasse | Gang mit spiegelnden Wänden: Schüsse laufen im Zickzack, fünf Wandgeschütze; danach Geleit im Freien | Gang, 8 Stationen, engste Stelle 58 % Wand | Brennglas (sein Strahl prallt nicht ab) |
| 3 Kabinett | Meteoriten, Sperrriegel, letztes Plattenpaar, Sturmkeil | Meteoritenfeld, 2 Platten | Narziss |

**Boss Narziss** (Radius 50): gesichtslose Scheibe mit silbernem Rand, verliebt in sein Ebenbild.

| Phase | Angriffe | Ankündigung → Gegenmittel |
|---|---|---|
| 1 Antlitz (100–65 %) | Zwei Spiegelplatten hängen fest bei ±110 neben ihm, seine Mitte bleibt frei. Fünferfächer alle 1,8 s; alle 4 s Winkelschuss: drei Geschosse über eine Platte. | gestrichelte Linie mit Knick, 0,8 s → aus der Linie gehen |
| 2 Ebenbild (65–30 %) | Ein Spiegelbild fliegt gegengleich (Abstand mindestens 110 zur Mitte), beide feuern dieselben Fächer. Treffer am Bild zählen zu 50 %. Alle 8 s tauschen sie. | Der echte trägt den hellen Kern; Tausch mit 0,8 s weißem Schein → dem Kern folgen, zwischen den Fächern bleiben |
| 3 Zerbrochen (30–0 %) | Bild und Platten zerspringen. Geschossring alle 2,2 s mit Lücke von 60°, dazu alle 1,2 s ein Zielschuss. | Am Rand der Scheibe fehlen die Zacken, wo die Lücke liegt → dort stehen |

Heckwaffe: Phase 2 schickt alle 6 s zwei Drohnen, die hinter dem Spieler wenden. Getrennte Spuren: Zwischen Boss und Bild treffen
beide Flügel je einen Körper.

### 3.4 Mission 8 – Zwielicht

*Ein Planet, der seiner Sonne immer dieselbe Seite zeigt. Der Weg führt vom ewigen Mittag durch die Nacht zur Dämmerung.*

**Neue Idee – das Umfeld wirkt auf das Schiff:**

| Gelände | Regel | Ankündigung → Gegenmittel |
|---|---|---|
| `sturm` Sonnensturm (Etappe 1) | Glutwand über das ganze Feld, 1,4–1,6 s. Außerhalb eines Schattens 8 × `dmgMul` je 0,4 s (höchstens viermal). Trifft auch Gegner: 30 × `hpMul`. Schatten werfen zwei treibende Schildplatten, je 100 breit. | 2–2,4 s vorher Banner „SONNENSTURM", Feld glüht auf, die Schatten sind als dunkle Bahnen eingezeichnet → unter eine Platte |
| `nacht` Nachtseite (Etappe 2) | Kühlung ×1,6. Gegnerkörper außerhalb von 240 um das Schiff nur mit Positionslichtern; **Geschosse, Drops und Gelände bleiben voll sichtbar**. | Übergang in 2 s → alle Waffen einschalten, die Kälte trägt es |
| `grenze` Dämmerung (Etappe 3) | senkrechte Grenze wandert langsam (höchstens 40/s): links heiß, Kühlung ×0,6; rechts kalt, ×1,6 | Farbe beider Hälften, Grenze als breiter Lichtsaum → auf die kalte Seite, wenn es geht |

| Etappe | Bogen | Prägung | Abschluss |
|---|---|---|---|
| 1 Tagseite | erster Sturm mit wenigen Gegnern, zweiter unter Druck, dritter mit weit auseinander stehenden Schatten | Glut | Strudel |
| 2 Nachtseite | Lichter im Dunkeln, drei Waffenplattformen, Kletten, Geleit; am Ende fünf Stacheln | Frost | Köcher |
| 3 Dämmerung | links Glut-, rechts Frost-Drohnen, Sperrriegel, Zangenjagd | beide | Janus |

Etappe 2 kündigt im Etappenblatt Frost an; wer in Etappe 1 Eis geflogen ist, rüstet um. Das ist die Mission, die den Werkstattbesuch lehrt.

**Boss Janus** (Radius 52): zwei Halbmasken, links glühend, rechts vereist; er dreht sich um die eigene Achse.

| Phase | Angriffe | Ankündigung → Gegenmittel |
|---|---|---|
| 1 Zwei Gesichter (100–70 %) | Alle 7 s wechselt das Gesicht. Glut: vier große, langsame Kugeln (95/s), die in der unteren Feldhälfte 3 s lang einen Glutfleck (Radius 28) hinterlassen. Frost: schneller Siebenerfächer (190/s) mit breiter Mitte. | Drehung 1,0 s mit Farbwechsel → Glut: Flecken nicht zubauen lassen; Frost: in der Mitte bleiben |
| 2 Geteilter Himmel (70–35 %) | Beide Gesichter zugleich, jedes nur in seiner Hälfte; die Grenze wandert (Regeln wie Etappe 3). | Zielort der Grenze 2 s vorher als Linie → rechtzeitig wechseln |
| 3 Entzweit (35–0 %) | Er bricht in zwei Hälften (je Radius 34, gemeinsames Leben), die in 130 Abstand umeinander kreisen; abwechselnd Dreiersalve und Ring mit Lücke. | Die feuernde Hälfte leuchtet 0,5 s vorher → auf die andere achten |

Heckwaffe: In Phase 3 zieht alle 10 s eine Hälfte angekündigt am Rand hinter den Spieler und zurück (4 s); die andere bleibt
vorn. Getrennte Spuren: Bei 130 Abstand trifft ein mittiges Schiff keine Hälfte dauernd, seitlich versetzt aber eine voll.

### 3.5 Mission 9 – Treibjagd

*Mit dem Schlüssel zum Herzwerk an Bord bist du die Beute. Die Meute kommt von hinten.*

**Neue Idee – Überholer** (`von: 'u'` an einer Welle): Gegner kommen vom unteren Rand.

| Punkt | Regel |
|---|---|
| Ankündigung | 1,2 s vorher Pfeil und schmale Bahn am unteren Rand, in der Spalte des Gegners |
| Flug | gerade nach oben mit doppeltem Tempo, höchstens 210/s, **feuert dabei nicht**; bei 30 % der Feldhöhe wendet er und verhält sich wie sein Typ |
| Gefahr | nur der Zusammenstoß; von der Ankündigung bis zum Schiff vergehen rund 1,7 s |
| Erlaubte Typen | Drohne, Jäger, Stachel; höchstens zwei Bahnen zugleich, mindestens 90 frei |
| Ohne Heckwaffe | Nach dem Wenden fliegen sie wie immer von vorn an; niemand muss nach hinten schießen |

Das Gelände zieht mit 95–130 statt 60–90 vorbei; die Etappen sind die kürzesten der Kampagne und haben keine Atempause über 3 s.

| Etappe | Bogen | Gelände | Abschluss |
|---|---|---|---|
| 1 Aufbruch | zwei einzelne Überholer zum Lernen, dann sechs, dann Überholer im Geröll | schnelles Meteoritenfeld | Rottenführer |
| 2 Konvoi | mitten durch einen Frachter, Verfolger im Gang; dahinter zwei Plattformen und eine Zangenjagd | Gang (Tempo 100, engste Stelle 50 % Wand), 2 Plattformen | Sichel |
| 3 Durchbruch | dichtes Geröll, Geleit, Stacheln von unten | Meteoritenfeld | Fenris |

**Boss Fenris** (Radius 48): schlanker Jagdkreuzer mit klaffendem Bug und zwei Triebwerksschweifen. Er tritt von **unten** auf: Er
überholt am Rand (Bahn 1,5 s angekündigt) und stellt sich vor den Spieler.

| Phase | Angriffe | Ankündigung → Gegenmittel |
|---|---|---|
| 1 Hetze (100–70 %) | Zielsalve aus drei Schüssen alle 1,6 s. Alle 12 s Satz: Er stürzt in einer 120 breiten Bahn nach unten durch, bleibt 3 s hinter dem Spieler, schickt zwei Bahnen nach oben und überholt am Rand. | Bahn 0,9 s, Bug klafft auf → aus der Bahn; danach auf die Pfeile unten achten |
| 2 Rudel (70–35 %) | Zwei Welpen (je 5 % seines Lebens, einmal ersetzt) fliegen neben ihm. Querpeitsche: eine Reihe Geschosse über das Feld mit 90 breiter Lücke, alle 3 s. | Die Lücke ist 0,8 s vorher als Lichtspalt am Boss zu sehen → dorthin |
| 3 In die Enge (35–0 %) | Ein Triebwerk brennt, er bleibt vorn. Peitsche alle 2,2 s, Sätze nur noch bis zur Feldmitte und zurück. | wie oben |

Heckwaffe: Hinter dem Spieler (rund ein Viertel von Phase 1) nimmt Fenris vollen Schaden von hinten feuernden, rundum zielenden und
suchenden Waffen – der große Auftritt der Corsair. Ohne sie ist es eine kurze Ausweichprüfung.

### 3.6 Mission 10 – Herzwerk

*Das Werk, das alle Flotten baut. Im Inneren schlägt ein Herz, und alles bewegt sich in seinem Takt.*

**Neue Idee – der Takt:** Ein Schlag alle 4 s, die ganze Mission hindurch gleich. Ein Lichtring am Feldrand läuft in 4 s zu und
blitzt beim Schlag; Sound legt einen Herzschlag darunter. Das Bild allein muss genügen.

| Am Takt hängt | Regel |
|---|---|
| Plattformen (`hub`) | springen beim Schlag um `hub` zur Seite und beim nächsten zurück (Weg 0,5 s, 0,8 s vorher Pfeil) |
| Schotts im Gang (`schotts`) | Tore fahren von beiden Seiten zu: 2,8 s offen, 1,2 s geschlossen, Warnstreifen 0,8 s vorher. Geschlossene Tore halten Geschosse auf. Wer davorsteht oder eingeklemmt wird, zahlt einmal 8 × `dmgMul` und rutscht hindurch. |
| Überholer aus Mission 9, Spiegel aus Mission 7 | kommen auf den Schlag wieder |

| Etappe | Bogen | Gelände | Prägung | Abschluss |
|---|---|---|---|---|
| 1 Ringwerft | springende Geschützplattformen, dazu nacheinander alle bekannten Gruppen | 4 Plattformen | Glut, Nebel | Brennglas |
| 2 Taktwerk | Gang mit vier Schotts, Überholer im Gang, danach Geleit | Gang, 9 Stationen, 4 Geschütze | Frost, Spiegel | Strudel |
| 3 Kern | alle Ideen kurz hintereinander: Spiegel, Überholer, Sperrriegel; 4 s Stille | 2 Spiegelplatten | alle vier | Kronos |

**Boss Kronos** (Radius 56): ein stehendes Uhrwerk aus drei Ringen um einen Goldkern; jede Phase verliert er einen Ring.

| Phase | Angriffe | Ankündigung → Gegenmittel |
|---|---|---|
| 1 Zeiger (100–75 %) | Ein Strahlzeiger schwenkt je Schlag 3 s lang mit 12°/s von einer Seite über 60 % der Feldbreite, abwechselnd links und rechts (22 × `dmgMul`). Dazwischen Fünferfächer. | Bogen mit Pfeil 1,2 s vorher → in das freie Drittel auf der Gegenseite |
| 2 Stillstand (75–50 %) | Dichte Ringe und Fächer; beim Schlag **bleiben alle Geschosse 1 s stehen** und fliegen dann unverändert weiter. | Lichtring → die Pause nutzen, um durch die Lücken zu wechseln (berühren schadet weiter) |
| 3 Unruh (50–25 %) | Je Schlag eine Geschosswand, deren 90 breite Lücke wie ein Pendel wandert (links, Mitte, rechts, Mitte); dazu zwei Stacheln je drei Schläge. | Lücke leuchtet 0,8 s vorher, die Folge ist immer gleich → mitpendeln |
| 4 Überlauf (25–0 %) | Der Takt wird schneller (4 → 3 → 2,5 s). Zwei Zeiger von beiden Seiten lassen die Mitte 120 breit frei, abwechselnd mit einem Ring mit Lücke. | wie 1 und 2 → Mitte halten, dann Lücke suchen |

Heckwaffe: Vor jeder dritten Wand in Phase 3 kommen zwei Drohnen als Überholer. Getrennte Spuren: Kronos steht fast still
(±40) und ist breit genug für alle Flügelwaffen.

### 3.8 Gebaut: Missionen 7 und 8, Abweichungen vom Konzept

Daten: `js/data/levels-more.js`; Regeln: `js/game/umfeld.js`, `bosses-more.js`; Bild: `js/gfx/umfeld.js`, `boss-art-more.js`; Prüfung:
`js/tests/missionen78.js`. Hintergrund: `welt` 0/1/2 je Etappe, Kennungen `spiegelmeer` und `zwielicht`.

| Mission | Etappen und Wächter (Waffe) | Boss (Waffen) | Dauer guter Pilot | Versuche gut / mittel |
|---|---|---|---|---|
| 7 Spiegelmeer | Treibeis, Eiswart (Photonenlanze 6) · Spiegelgasse, Schleifer (Gauss-Repetierer 6) · Kabinett | Narziss (Photonenfächer 7, Prismen-Railgun 7) | 190 s | 1,9 / 4,5 |
| 8 Zwielicht | Tagseite, Sonnenknecht (Napalmwerfer 7) · Nachtseite, Nachtmahr (Frostkugel 7) · Dämmerung | Janus (Supernova 8, Frosthagel 8) | 195 s | 1,5 / 3,2 |

- **Druck** (`js/game/druck.js`, Werte `SP.DRUCK`, je Mission das Feld `druck`): Neben den Wellen zielt alle 9 bis 16 s ein Gegner im oberen Feld oder der
  Boss mit Vorhalt auf das Schiff und feuert eine angekündigte Kette (`jagd`), auch im Bosskampf. Ansage 0,95 s (Grundzeit), ohne gezeichnete Linie: Die Mündung glüht
  auf, die letzten 0,35 s weiß; ab da zielt er nicht mehr nach und steht still, bis die Kette heraus ist (ein Boss bleibt in Bewegung).
  Bis zum 26.12.2026 kamen alle 3 bis 7 s auch Geschütze vom Seitenrand (`flanke`, `zange`) und Strahlen von oben (`peilung`). Die Strahlen sind überall gestrichen.
  Seitengeschütze gibt es nur noch in den Missionen 2, 4 und 5, höchstens halb so oft wie früher; ab Mission 6 nirgends, auch nicht in den Zusatzeinsätzen und Etappen des
  Endlosmodus, die von dort stammen (Selbsttest). `flanke` = eins am näheren Rand mit Vorhalt, `zange` = drei Bahnen von links und rechts.
- **Seitengeschütze sind Ziele** (Gegnertyp `randgeschuetz`, 30 Leben mal `hpMul`): Eine Luke schiebt sich vor, der Arm fährt aus (erst dann angreifbar), danach Linie und
  Kette, dann fährt es ein. Zerstört vor dem Feuern fällt der Angriff aus. Im Bosskampf (Leviathan; vor der Hydra ruht der Druck) gibt es zwei feste Plätze: Das Geschütz behält seinen Schaden, fällt
  frühestens beim zweiten Auftauchen und bleibt dann fort (`js/data/druck-boss.js`).
- **Randgeschütze in Engen** gibt es nur noch in Mission 4 (`rand.enge.missionen` in `js/data/world.js`; Gegnertyp `randgeschuetz`): Zwei Geschütze sitzen von
  Anfang an an der Wand, kommen mit ihr von oben ins Bild, bleiben auf 34 und 46 % der Bildhöhe und fahren an der Wand entlang. Sie schießen abwechselnd
  alle 2,8 s eine angekündigte Dreierkette, nie zugleich. Je 78 Leben mal `hpMul` (Elite-Schütze: 86), zwei Schadensstufen, volle Beute. Sie rammen nicht, zählen
  nicht als Abschuss und halten weder Boss noch Etappenende auf. Zerstört bleibt ihr Einsatz still, und die Jagd ruht, bis die Enge vorbei ist. Am Ende der Enge
  fahren sie in die Wand ein.
- **Wandgeschütze** im Gang stehen auf Vorsprüngen, nie in einer Nische dahinter (Selbsttest); Ausnahme Spiegelgasse, dort treffen Abpraller.
- Messlatte seit 24.12.2026: 2,5–3,5 Versuche für den Auftraggeber, der Mission 3 bis 6 beim ersten Mal schafft. Er liegt damit nahe am guten
  Piloten der Messung; der gemessene Wert gut/mittel klammert das Ziel ein. Stellschrauben: `dmgMul` der Mission (einziger Schadensfaktor, keine
  Faktoren je Etappe) und `druck.every`/`boss`.

- Statt der Prägungen, Gruppen und Zwischengegner aus `GEGNER.md` (nicht vorhanden): dichtere flache Wellen, je Mission ein neuer Gegner
  (`spiegler` Ebenbild, `glutling` Glutling) und Wächter (Eiswart, Schleifer, Sonnenknecht, Nachtmahr).
- `hpMul`, Boss-Leben und `dmgMul` liegen unter bzw. über den Startwerten in 3.1, weil sie an den heutigen Waffen gemessen sind.
- Narziss: Die Platten zerspringen schon mit Phase 2, sonst stünden sie dem Ebenbild im Weg. Der Tausch ist ein halber Umlauf (2 s) statt
  eines Sprungs. In Phase 3 kommt der Prismenstrahl (1,1 s angesagt) statt des Zielschusses.
- Janus: In Phase 3 zieht immer die Frosthälfte hinter das Schiff, die Gluthälfte bleibt vorn. Alle Lücken im Geschossring sind mit zwei
  Linien angezeigt.
- Nachts sind Boss und Wächter immer voll zu sehen. Eigene Strahlen enden an Spiegeln wie an anderem Gelände.
- Der Händler verkauft nach Mission 7 und 8 weiterhin bis Stufe 6.

### 3.9 Gebaut: Missionen 9 und 10, Ende der Kampagne, Abweichungen vom Konzept

Daten: `js/data/levels-end.js`; Regeln: `js/game/umfeld-end.js`, `bosses-end.js`; Bild: `js/gfx/umfeld-end.js`, `boss-art-end.js`; Prüfung:
`js/tests/missionen910.js`. Hintergrund: `welt` 0/1/2 je Etappe, Kennungen `treibjagd` und `herzwerk`.

| Mission | Etappen und Wächter (Waffe) | Boss (Waffen) | Versuche Pilot 4 |
|---|---|---|---|
| 9 Treibjagd | Aufbruch, Leithund (Drachenatem-Gewehr 8) · Konvoi, Treiber (Streubomben 8) · Durchbruch | Fenris (Panzerbrecher 9, Drachenfächer 9) | 3,0 |
| 10 Herzwerk | Ringwerft, Türsteher (Photonenfächer 9) · Weltenlauf, Amme (Ionenfächer 9) · Herzkammer | Kronos (Sonnenlanze 9, Plasmasturm 9) | 4,0 |

- Pilot 4 ist der Auftraggeber der Messung (`BALANCE.md` 17); gemessen über sechs Kampagnen, Ziel 2,5–3,5. Mission 10 liegt darüber, die meisten
  Niederlagen fallen in der Herzkammer. Bossdauer: Fenris 33–63 s, Kronos 33–80 s. Zeitraffer (pruefen.ps1): 364 s / 309 und 471 s / 264 Abschüsse.
- **Ansagen**: Alle in diesem Dokument genannten Vorwarnzeiten sind Grundzeiten. Gezeigt werden sie bei Bossen rund 35 bis 45 %, sonst ab Mission 3 rund 30 % und in Mission 1 und 2 15 % kürzer (`GEGNER.md` 8.2).
- **Dichte:** 90–125 Gegner je Minute je Etappe (Mission 6: rund 88), Verfolger zählen mit.
- **Verfolger** (`renner`): Bahn 1,2 s vorher markiert, höchstens drei Bahnen, mindestens 90 auseinander; auf dem Weg nach oben feuern sie
  nicht, wenden im oberen Drittel und kämpfen wie ihr Typ. **Biss**: 1,8 s Ansage, dann Schaden bis zur gezeigten Höhe. **Takt**: Schlag alle
  4 s, vier Randlinien laufen darauf zu; daran hängen Tore, `hub`-Plattformen, Zahnlinge und Kronos. Tor und Sonnensturm nie zugleich.
- Fenris: Hetze (Dreiersalven, Satz durchs Feld, Biss, Rückkehr am Rand) · Rudel (zwei Welpen, Peitsche mit gezeigter Gasse) · In die Enge
  (schnelle Peitsche, kurze Sätze, Verfolger). Höchstens 6 s am Stück außer Reichweite. Hinter dem Schiff treffen ihn Heckwaffen.
- Kronos, statt dreier Ringe ein Zifferblatt mit fünf Phasen: Zeiger (ein wandernder Strahl) · Stillstand (Geschosse stehen 1 s still) ·
  Weltenlauf (Spiegel, Sonnensturm, Verfolger mit Biss) · Pendel (Wand mit Gasse) · Überlauf (Takt bis 2,8 s, Herz frei).
- Ende der Kampagne: `js/ui/abschluss.js`, einmal nach dem ersten Sieg, danach über die Kampagne. Zahlen aus `js/model/bilanz.js`.

### 3.7 Kulissen und Klänge (Bestellungen)

| | Kulisse (`VFX.md`, Aufgabe 3, Tabelle `BG`) | Klänge |
|---|---|---|
| 7 | ferne Schollen, matter Schimmer; nie so hell wie echte Spiegelkanten | Abprall, Tausch des Ebenbilds |
| 8 | Sonnenrand / Sternenhimmel / geteilter Himmel | Sturm-Vorwarnung, Sturm, Gesichtswechsel |
| 9 | vorbeiziehende Frachter, doppeltes Tempo | Überholer-Warnung, Satz des Fenris |
| 10 | Zahnräder und Kolben im Takt, dunkel | Herzschlag, Schott, Stillstand |

---

## 4. Datenformat

### 4.1 Eintrag in `js/data/levels.js`

```js
{ id: 'guertel', name: 'Minengürtel', boss: 'arachne', tint: '#e08a1a', desc: '…',
  hpMul: 3, dmgMul: 1.3, creditMul: 57, reward: 18000, first: 22500, eliteCr: 4500,
  stages: [
    { name: 'Geröll und Plattformen', elite: 'koecher', terrain: [ … ], waves: [ … ] },
    { name: 'Das Netz', terrain: [ … ], waves: [ …, { t: 28, elite: 'strudel', x: 0.5, win: 14 } ] }   // letzte Etappe: Boss
  ] }
```

**Verträglichkeit:** Fehlt `stages`, gilt der Eintrag wie heute als eine Etappe mit seinen `waves` und `terrain`. Missionen
können also einzeln umgestellt werden.

| Feld | wo | Bedeutung | Vorgabe |
|---|---|---|---|
| `stages` | Mission | 1–3 Etappen; dann stehen `waves` und `terrain` nur dort | eine Etappe |
| `name`, `waves`, `terrain` | Etappe | Zeiten zählen ab Etappenbeginn | – |
| `elite` | Etappe | Zwischengegner als Abschluss (nicht in der letzten) | keiner: Etappe endet, wenn das Feld leer ist |
| `hp` | Etappe | Faktor auf `hpMul` | 1 / 1,15 / 1,3 |
| `klima` | Mission oder Etappe | Prägungen für das Etappenblatt | keines |
| `takt` | Etappe | Sekunden je Schlag | keiner |
| `eliteCr` | Mission | Credits je Zwischengegner, fester Betrag wie beim Boss | 80 × `creditMul` |
| `shot` | Mission | Faktor auf das Geschosstempo normaler Gegner | 1 + 0,1 × Index (wie heute) |
| 6. Element einer Welle | Welle | `{ praeg, von: 'u' }` | – |
| `kind: 'spiegel' \| 'sturm' \| 'nacht' \| 'grenze'`, `gang.spiegel`, `gang.schotts`, `plattform.hub` | Gelände | Abschnitte 3.3, 3.4, 3.6 | – |

`SP.RUN` (Prämienanteile, Bergung, Etappenfaktoren, Grenze der Fehlversuche) steht ebenfalls in `levels.js`.

### 4.2 Betroffene Funktionen

| Datei, Funktion | Änderung |
|---|---|
| neu `js/model/run.js` | `SP.stagesOf(L)`; `SP.stageLevel(L, i)` liefert eine **Sicht** auf die Mission (`Object.create(L)`) mit `waves`, `terrain`, `elite`, `hpMul` × Etappenfaktor und `boss` nur in der letzten Etappe. Spielstand-Abschnitt `run` (`SP.savePart`): `{ live: id oder null, at: { <id>: { st, fails } }, star: {} }`. Handlungen `runStart`, `runBank`, `stageEnd`, `runQuit`; `SP.canShop()`. |
| `js/game/core.js`: `G.start(idx, st)`, `finish`, `simulate`, Seitenwechsel | `S.L` wird die Sicht, `S.st0` die Etappe. Dadurch bleiben fast alle Zugriffe (`S.L.hpMul`, `.dmgMul`, `.terrain`, `.tint`) unverändert. `S.over = 'stage'` für die geschaffte Etappe. Der Zeitraffer fliegt ohne Etappenblatt weiter bis zum Missionsende. |
| `js/game/bosses.js`: `bossCheck` | ohne `S.L.boss` erscheint der Abschluss-Zwischengegner bzw. endet die Etappe |
| `js/game/elites.js` | Merkmal `finale`: zieht nicht ab, verliert ab 60 s Leben, beendet die Etappe |
| `js/game/enemies.js`: `buildQueue`, `updateWaves`, `lvlV`, Schusstempo in `updateEnemies` | 6. Element, Überholer; `shot` statt Index an beiden Stellen |
| `js/model/actions.js`: `missionEnd`, `buy`, `buyShip`, `selectShip` | Prämie abzüglich schon gezahlter Etappen; Kauf und Schiffswechsel bei laufendem Einsatz `no('einsatz')` |
| `js/game/terrain.js`: `startTerrain`, `updateTerrain`, `terrainHit`, `pbTerrain`, `ebTerrain`, `terrainPush` | neue Arten. `pbTerrain` und `ebTerrain` ändern beim Abprallen die Flugrichtung und melden `false`; `combat.js` bleibt unberührt. Abprallwinkel aus C3 mitbenutzen. |
| `js/ui/shell.js`, Kampagne in `views.js` | Etappenblatt, Kopfleiste der Werkstatt, Pause, Ende, Wegpunkt, Stern |
| `tools/balance/bal.js` | Etappen, Wegpunkt, Bergung; `m=tables` über `SP.stagesOf` |

**Befunde am heutigen Code, die E2 mit behebt:** „Mission abbrechen", „Neustart" und das Schließen der Seite verwerfen die
eingesammelten Credits (`leave()` → `G.stop()` ohne Gutschrift). Das Geschosstempo wächst je Mission um 10 % des Grundwerts ohne
Grenze und läge in Mission 10 beim 1,9-Fachen; deshalb `shot`.

---

## 5. Aufgaben

Namen und Regeln nach `ARCHITEKTUR.md` 3.1 und 5.4–5.7. ETAPPEN zerfällt in E1–E4 (Welle 10), M7–M10 in vier Aufgaben (Welle 11).
Alle laufen nacheinander. Keine ändert `tools/soll.txt`; Abweichungen meldet der Bericht mit Dauer und Abschüssen. Standardprüfung
gilt immer zusätzlich. Standbilder: `tools\shot.ps1 … -size "520,900"` und einmal hoch `-size "520,1080"` (Breiten unter 520
sind ohne Fenster nicht prüfbar, `WERKSTATT.md`; 390 × 844 prüft ein Mensch am Gerät).

| Aufgabe | Ergebnis (spielbar) | Sperrliste | Berührungspunkte | Abhängig von |
|---|---|---|---|---|
| **E1** Modell | Daten- und Spielstandregeln stehen, das Spiel läuft unverändert | neu `js/model/run.js`, `js/data/levels.js` (nur `SP.RUN`), `js/model/actions.js`, neu `js/tests/etappen.js` | Skriptzeilen | U1, U2 |
| **E2** Ablauf | Eine Mission mit `stages` ist in Etappen spielbar; als Beleg ist Mission 4 geteilt | `js/game/core.js`, `js/game/bosses.js`, `js/data/levels.js`, `js/ui/shell.js`, Kampagne in `js/ui/views.js`, CSS Abschnitt 4 | je eine Zeile in `kill` (`combat.js`), `elites.js`, `haendler.js` | E1, U3 (G4 und G5, falls vorhanden) |
| **E3** Missionen 2, 3, 5, 6 teilen | Aufteilung nach Abschnitt 2 | `js/data/levels.js` | – | E2, G5, G6 |
| **E4** Messen (Balancing) | `m=camp` kennt Etappen; Etappenfaktoren, `creditMul`, Bergung geeicht | `tools/balance/bal.js`, Zahlen in `js/data/levels.js`, `BALANCE.md` | – | E3 |
| **M7** Spiegelmeer | Mission 7 samt Narziss | `js/data/levels.js`, `world.js`, `js/game/terrain.js`, neu `js/game/bosses2.js`, `js/gfx/terrain.js`, neu `js/gfx/bosses2.js`, Block Bosse in `js/gfx/shapes.js`, `js/tests/gegner.js` | – | E3, C3, C4 |
| **M8** Zwielicht | Mission 8 samt Janus | wie M7, neu `js/game/umfeld.js` | je eine Zeile in `updatePlayer` (Kühlfaktor) und `gfx.drawEnemies` (Dunkelheit) | M7 |
| **M9** Treibjagd | Mission 9 samt Fenris | wie M7 ohne beide `terrain.js`, dazu `js/game/enemies.js` | eine Zeile in `gfx/render.js` (Pfeile unten) | M8 |
| **M10** Herzwerk | Mission 10 samt Kronos | wie M7, dazu `js/game/umfeld.js` | eine Zeile in `updateEnemyShots` (Stillstand), eine in `gfx/render.js` (Lichtring) | M9 |

Hinweise zum Zuschnitt:
- E1 und E2 brauchen keine Gegneraufgabe. Fehlen Zwischengegner, endet eine Etappe mit leerem Feld; ETAPPEN kann also
  **vorgezogen** werden, sobald U1–U3 stehen. `UI-A6` sperrt gleichzeitig das CSS: E2 zuerst zusammenführen.
- E2 sperrt mehr als der Fahrplan nennt (`bosses.js`, `run.js` in E1). M7–M10 brauchen `js/gfx/terrain.js`; das ist nach VFX-8
  frei, muss aber gegen Platz 2 der Welle 11 geprüft werden. `js/gfx/enemies.js` bleibt unberührt: Zusatzzeichnungen melden sich über
  `gfx.ENEMY_DRAW` an.
- `js/ui/dock.js` und `workshop.js` bleiben unberührt; der Weiter-Knopf sitzt in der Kopfleiste (`shell.js`).
- Neue Entwicklerparameter über `SP.dev.param`: `?etappe=2` (E2), `?bossjetzt=1` (M7: sofort zum Boss), `?phase=3` (M7).

### 5.1 Abnahme E1–E4

| Aufgabe | Prüfbar |
|---|---|
| E1 | Standardprüfung ohne `ABWEICHUNG`; nur der Fingerabdruck ändert sich, wenn `SP.RUN` als Teil angemeldet wird. Selbsttests: Mission ohne `stages` = eine Etappe mit denselben Wellen; Prämienanteile ergeben genau `reward`; Bergung 0 / 50 / 100 %, ab dem vierten Fehlversuch 0; geschaffte Etappe erneut = 50 % und keine Prämie; `runBank` bucht nichts doppelt; bei laufendem Einsatz scheitern alle Käufe mit `einsatz`; alter Spielstand ohne `run` lädt; Export und Import erhalten den Wegpunkt. |
| E2 | `?test=3&sim=600&god=1&seed=1` meldet `"over":"win"` und zwei Etappen mit Dauer und Abschüssen. Missionen ohne `stages`: Titel unverändert. Standbilder: Etappenblatt, Werkstatt im laufenden Einsatz mit geschlossenem Händler, Kampagne mit Wegpunkt; auf dem Etappenblatt sind alle Knöpfe ohne Scrollen sichtbar. Mit `qm_ui.js`: Seite im Flug neu laden → Credits da, „Einsatz fortsetzen" steht im Menü; zerstört → Händler offen, Wegpunkt richtig. |
| E3 | Alle sechs Missionen gewinnen im Zeitraffer; jede Etappe dauert mit `pilot=2` 45–110 s; Gegnerzahl je Mission ±10 % gegen vorher (M5 darf mehr); kein Zwischengegner während Gang oder Plattform. |
| E4 | `m=camp`, 100 Reihen: gut ≤ 1,1 Versuche; schwach B in M1 1,0–1,5, in M2–M6 1,3–2,5; schwach A höchstens 4; Sieg = W ± 15 %; Niederlage 0,15–0,40 W. Versuche = Fehlversuche + 1. |

### 5.2 Abnahme M7–M10 (je Mission)

1. `?test=<6…9>&ship=aegis&mods=…&sim=700&god=1&seed=1` gewinnt fehlerfrei, zweimal mit gleichem Titel; Dauer und Abschüsse je Etappe im
   Bericht. Der Aufruf kommt als Vorschlag für `tools/pruefen.ps1` in den Bericht (Datei der Bahn Kern).
2. Jede Etappe einzeln mit `?etappe=1…3` und `pilot=2` ohne `god`: 60–110 s, gewonnen.
3. `m=fix` mit üblicher Bewaffnung (`WIRTSCHAFT.md` 5.1), 20 Reihen: gut ≤ 1,2 Versuche, schwacher Pilot 1,5–3,0. Bosskampf im Mittel 35–60 s.
4. Dieselbe Messung mit der Corsair, eine Waffe am Heck: Bosskampf höchstens 35 % länger als mit vier Waffen nach vorn. Probe gegen
   „Heckwaffe nötig": Startschiff mit drei Bugwaffen gleicher Stufe gewinnt.
5. Selbsttest für die Fairness: jede Ankündigung mindestens 0,55 s (gezielt 0,35 s), jede Lücke mindestens 70 breit, Radien mindestens 34 – aus den Daten gelesen.
6. Standbilder im Hochformat: neue Geländeart in Ankündigung und Wirkung, jede Bossphase, ein Bild mit den meisten Geschossen; jede Lücke muss
   ohne Vorwissen zu erkennen sein.
7. Eigene Proben: **M7** kein abgepralltes Geschoss fliegt nach oben ins Schiff (Selbsttest über alle Winkel); **M8** in jedem Sturm erreicht ein
   Schiff mit Tempo 126 von jeder Spalte einen Schatten; **M9** kein Überholer feuert unterhalb des Spielers; **M10** ein stehendes Schiff
   überlebt ein Schott (nur einmal Schaden, nicht festgeklemmt).

Danach: Balancing `m=camp` über zehn Missionen (ECO-5), Sound und VFX nach 3.7, QM. Sind alle zehn da, steigt der Aegis-Preis (gebaut: 750 000).

---

## 6. Annahmen, Widersprüche, offene Fragen

### 6.1 Annahmen (selbst entschieden)

1. Etappen je Mission 1 / 2 / 2 / 2 / 3 / 3 / 3 / 3 / 3 / 3.
2. Jede Etappe beginnt mit vollem Schiff und allen Wingmen; dafür steigt das Gegnerleben je Etappe.
3. Wiedereinstieg an der gescheiterten Etappe; „Von vorn" bleibt möglich.
4. Eine Zerstörung zählt als „zwischen Missionen": Kaufen ist dann erlaubt, der Wegpunkt bleibt.
5. Bergung und halber Ertrag je geschaffter Etappe sind neue Wirtschaftsregeln.
6. Kein Speichern mitten im Flug.
7. Die neuen Ideen sind Gelände und Wellenfelder; es bleiben 15 normale Gegnertypen und fünf Zwischengegner.
8. Namen (Spiegelmeer, Zwielicht, Treibjagd, Herzwerk; Narziss, Janus, Fenris, Kronos) sind frei gewählt; die Bosse folgen den vorhandenen Sagennamen.

### 6.2 Widersprüche zu anderen Konzepten

| Stelle | dort | hier |
|---|---|---|
| `SPIELDEFINITION.md` 7, Wingmen [V] | verlorene Wingmen fehlen für den Rest der Mission | nur für den Rest der Etappe |
| `WIRTSCHAFT.md` 1.2 | Niederlage im Mittel 0,45 W; 2,5 Versuche = 8,7 Mio | 0,26 W mit Bergung; rund 7,5 Mio (noch in der Vorgabe 7–10 Mio) |
| `WIRTSCHAFT.md` 1.1, 8 | im Mittel drei Etappen, je Etappenende ein Zwischengegner | M1 eine, M2–M4 zwei Etappen; ihr zweiter Zwischengegner steht mitten in der Etappe. Der Anteil 10 % W gilt je Mission. |
| `GEGNER.md` 4.4 | Zwischengegner zieht nach 28–35 s ab; Belohnung 80 × `creditMul` | als Abschluss bleibt er; Belohnung 10 % W je Mission |
| `GEGNER.md` 5 | Brennglas in Mission 6 vor dem Schlussansturm, Strudel vor Erebos | Brennglas nach Etappe 1, Strudel nach Etappe 2 |
| `GEGNER.md` 4.3 | Köcher mit Lenkraketen | Raketen gibt es nicht mehr; gebraucht wird nur ein lenkendes, abschießbares Geschoss |
| `BALANCE.md` 8 | Drop-Menge soll nicht mit den Etappen wachsen; `dmgMul` 1,3–1,6 | sie wächst mit der Flugzeit (1.6); `dmgMul` 4–8 aus `WIRTSCHAFT.md`, sobald Ausrüstung Gegenstände sind |
| `CRAFTING.md` 5.5 | Mission 8: 35 % geprägt, höchstens 25 % je Prägung und Etappe | geht rechnerisch nicht auf (zwei Etappen mit nur einer Prägung); hier 29 % |
| `WERKSTATT.md` 1 | „Händler nur zwischen Missionen" | gleiche Regel, Hinweistext „zwischen Einsätzen" |
| `SPIELDEFINITION.md` 5, Heckplätze | Schaden ×1,2 | im Code am Heck ×1,5 (`SP.MOUNT.dmg.heck`); Bosszeiten der Corsair damit messen |

### 6.3 Was nur ein Mensch beurteilen kann

- Ob 60–110 s je Etappe in eine Spielpause passen und ob das Etappenblatt als Verschnaufpause oder als Bremse wirkt.
- Ob der volle Neustart je Etappe die Spannung nimmt und ob Bergung verständlich ist oder wie eine Belohnung fürs Sterben wirkt.
- Ob abprallende Schüsse mit fünf Waffen auf dem Handy noch lesbar sind.
- Ob die Nachtseite stimmungsvoll oder anstrengend ist, vor allem im Freien bei Tageslicht.
- Ob Überholer fair wirken, wenn der Daumen den unteren Rand verdeckt. Das ist das größte Risiko dieses Konzepts; Ausweg: Bahn bis zur
  Feldmitte zeichnen oder die Vorwarnzeit verlängern.
- Ob der Takt spürbar ist, wenn der Ton aus ist, und ob Kronos als Schluss der Kampagne trägt.

---

## 7. Wellenpläne der Missionen 7 bis 10

Schreibweise wie in `levels.js` und `GEGNER.md` 3.1. Anteil je Prägung und Etappe höchstens 25 %. Startwerte; Änderungen des Umsetzers nennt
der Bericht.

| Etappe | 7.1 | 7.2 | 7.3 | 8.1 | 8.2 | 8.3 | 9.1 | 9.2 | 9.3 | 10.1 | 10.2 | 10.3 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Gegner | 50 | 52 | 40 | 65 | 58 | 54 | 56 | 47 | 52 | 64 | 55 | 39 |
| letzte Welle (s) | 48 | 50 | 35 | 52 | 49 | 33 | 47 | 48 | 30 | 48 | 50 | 32 |
| geprägt (%) | 38 | 31 | 35 | 22 | 24 | 44 | 36 | 34 | 33 | 36 | 38 | 54 |

### Mission 7 – Spiegelmeer

```js
// Etappe 1: Treibeis
terrain: [
  { kind: 'spiegel', t: 7,  x: 0.50, w: 110, a: 50,  speed: 60 },
  { kind: 'spiegel', t: 18, x: 0.25, w: 110, a: 50,  speed: 60 }, { kind: 'spiegel', t: 18, x: 0.75, w: 110, a: -50, speed: 60 },
  { kind: 'spiegel', t: 32, x: 0.35, w: 120, a: -55, speed: 60 }, { kind: 'spiegel', t: 36, x: 0.65, w: 120, a: 55, speed: 60 }
],
waves: [
  [2, 'jaeger', 6, 0.45, 's'], [7, 'drone', 8, 0.25, 'r', { praeg: 'frost' }], [12, 'schuetze', 3, 1.2, 's', { praeg: 'spiegel' }],
  [17, 'querlaeufer', 4, 0.8, 'v'], { t: 22, group: 'zangenjagd', x: 0.5 }, [28, 'minenleger', 2, 2, 'v', { praeg: 'frost' }],
  { t: 33, group: 'schirmzug', x: 0.5 }, [38, 'spalter', 3, 1, 's'], [42, 'jaeger', 6, 0.4, 'z', { praeg: 'spiegel' }], [46, 'kamikaze', 6, 0.4, 'r']
], elite: 'koecher'

// Etappe 2: Spiegelgasse
terrain: [
  { kind: 'gang', t: 5, speed: 72, step: 120, color: '#9fe8ff', spiegel: true,
    walls: [[0.12, 0.12], [0.28, 0.14], [0.14, 0.32], [0.30, 0.28], [0.12, 0.30], [0.32, 0.16], [0.24, 0.24], [0.12, 0.12]],
    guns: [[1, 'l'], [2, 'r'], [4, 'l'], [5, 'r'], [6, 'l']] }
],
waves: [
  [2, 'drone', 8, 0.25, 's'], [11, 'schuetze', 2, 1.5, 0.5, { praeg: 'spiegel' }], [16, 'drone', 8, 0.3, 0.5, { praeg: 'frost' }],
  [21, 'stachel', 3, 1.2, 0.5], [26, 'bollwerk', 1, 0, 0.5, { praeg: 'spiegel' }], [30, 'kamikaze', 6, 0.45, 0.5],
  { t: 37, group: 'geleit', x: 0.5 }, [44, 'querlaeufer', 5, 0.6, 'v', { praeg: 'frost' }], [48, 'jaeger', 6, 0.4, 's']
], elite: 'brennglas'

// Etappe 3: Kabinett, dann Narziss
terrain: [
  { kind: 'meteore', t: 3, dur: 14, every: 0.9, size: [14, 36], fest: 0.35, speed: [60, 90] },
  { kind: 'spiegel', t: 20, x: 0.28, w: 120, a: 50, speed: 66 }, { kind: 'spiegel', t: 20, x: 0.72, w: 120, a: -50, speed: 66 }
],
waves: [
  [2, 'spalter', 3, 1, 's'], [6, 'kamikaze', 6, 0.4, 'r'], [10, 'drone', 10, 0.2, 'z', { praeg: 'frost' }], { t: 15, group: 'sperrriegel', x: 0.5 },
  [21, 'schuetze', 4, 0.8, 's', { praeg: 'spiegel' }], { t: 26, group: 'sturmkeil', x: 0.5 }, [30, 'panzer', 2, 1.5, 'v'], [33, 'jaeger', 6, 0.35, 'z']
]
```

### Mission 8 – Zwielicht

```js
// Etappe 1: Tagseite
terrain: [
  { kind: 'sturm', t: 14, warn: 2.4, dur: 1.4, schilde: [0.25, 0.75] },
  { kind: 'sturm', t: 30, warn: 2.0, dur: 1.6, schilde: [0.2, 0.7] },
  { kind: 'sturm', t: 43, warn: 2.0, dur: 1.6, schilde: [0.5, 0.9] }
],
waves: [
  [2, 'querlaeufer', 6, 0.5, 'v'], [6, 'drone', 10, 0.2, 's', { praeg: 'glut' }], [19, 'schuetze', 4, 0.8, 's'],
  { t: 23, group: 'sturmkeil', x: 0.5 }, [27, 'drone', 12, 0.2, 'z'], [35, 'minenleger', 2, 1.5, 'v', { praeg: 'glut' }],
  { t: 37, group: 'zangenjagd', x: 0.5 }, [41, 'drone', 10, 0.2, 'r'], [48, 'panzer', 2, 1.5, 'v', { praeg: 'glut' }], [50, 'kamikaze', 6, 0.4, 'r']
], elite: 'strudel'

// Etappe 2: Nachtseite
terrain: [
  { kind: 'nacht', t: 0, dur: 60, kuehl: 1.6 },
  { kind: 'plattform', t: 9, x: 0.22, w: 100, h: 44, speed: 60, color: '#8fc8ff', guns: [[-27, 20], [27, 20]] },
  { kind: 'plattform', t: 15, x: 0.78, w: 100, h: 44, speed: 60, color: '#8fc8ff', guns: [[-27, 20], [27, 20]] },
  { kind: 'plattform', t: 30, x: 0.5, w: 130, h: 46, speed: 60, color: '#8fc8ff', guns: [[-40, 21], [40, 21]] }
],
waves: [
  [2, 'drone', 12, 0.2, 's', { praeg: 'frost' }], [7, 'stachel', 3, 1, 'r'], [12, 'jaeger', 6, 0.4, 'z'], { t: 18, group: 'klettenschwarm', x: 0.5 },
  { t: 22, group: 'schirmzug', x: 0.5 }, [27, 'bollwerk', 2, 1.5, 'v', { praeg: 'frost' }], [33, 'querlaeufer', 6, 0.5, 'v'],
  { t: 37, group: 'geleit', x: 0.5 }, [44, 'stachel', 5, 0.8, 'r'], [47, 'spalter', 3, 0.9, 's']
], elite: 'koecher'

// Etappe 3: Dämmerung, dann Janus
terrain: [ { kind: 'grenze', t: 2, dur: 34, von: 0.3, bis: 0.7, zeit: 16, heiss: 0.6, kuehl: 1.6 } ],
waves: [
  [2, 'jaeger', 8, 0.35, 's'], [7, 'drone', 11, 0.2, 0.2, { praeg: 'glut' }], [7, 'drone', 11, 0.2, 0.8, { praeg: 'frost' }], { t: 12, group: 'sperrriegel', x: 0.5 },
  [17, 'bollwerk', 1, 0, 0.25, { praeg: 'glut' }], [17, 'bollwerk', 1, 0, 0.75, { praeg: 'frost' }], { t: 22, group: 'zangenjagd', x: 0.5 },
  [27, 'panzer', 2, 1.5, 'v'], [31, 'kamikaze', 8, 0.3, 'r']
]
```

### Mission 9 – Treibjagd

```js
// Etappe 1: Aufbruch
terrain: [ { kind: 'meteore', t: 22, dur: 12, every: 0.9, size: [14, 30], fest: 0.3, speed: [95, 125] } ],
waves: [
  [2, 'jaeger', 6, 0.4, 's'], [8, 'drone', 2, 1.2, 'v', { von: 'u' }], [13, 'drone', 6, 0.5, 's', { von: 'u' }], [17, 'schuetze', 4, 0.6, 's', { praeg: 'spiegel' }],
  [23, 'kamikaze', 8, 0.35, 'r', { praeg: 'glut' }], [28, 'drone', 8, 0.35, 'v', { von: 'u', praeg: 'nebel' }], [33, 'querlaeufer', 6, 0.45, 'v'],
  { t: 37, group: 'sturmkeil', x: 0.5 }, [41, 'stachel', 3, 1.2, 's', { von: 'u' }], [45, 'jaeger', 8, 0.3, 'z']
], elite: 'rotte'

// Etappe 2: Konvoi
terrain: [
  { kind: 'gang', t: 6, speed: 100, step: 130, color: '#ffc46b',
    walls: [[0.10, 0.10], [0.26, 0.10], [0.10, 0.28], [0.26, 0.24], [0.12, 0.32], [0.30, 0.12], [0.24, 0.24], [0.10, 0.10]], guns: [[1, 'l'], [3, 'r'], [5, 'l'], [6, 'r']] },
  { kind: 'plattform', t: 33, x: 0.25, w: 90, h: 44, speed: 95, color: '#ffc46b', guns: [[-22, 20], [22, 20]] },
  { kind: 'plattform', t: 36, x: 0.75, w: 90, h: 44, speed: 95, color: '#ffc46b', guns: [[-22, 20], [22, 20]] }
],
waves: [
  [2, 'drone', 10, 0.2, 'r'], [10, 'drone', 5, 0.5, 0.5, { von: 'u', praeg: 'glut' }], [15, 'stachel', 3, 1, 0.5], [19, 'drone', 5, 0.5, 0.5, { von: 'u', praeg: 'frost' }],
  { t: 29, group: 'schirmzug', x: 0.5 }, [34, 'jaeger', 6, 0.35, 's', { von: 'u' }], [39, 'spalter', 4, 0.7, 's', { praeg: 'nebel' }],
  { t: 43, group: 'zangenjagd', x: 0.5 }, [47, 'bollwerk', 2, 1.2, 'v', { praeg: 'spiegel' }]
], elite: 'sichel'

// Etappe 3: Durchbruch, dann Fenris
terrain: [ { kind: 'meteore', t: 3, dur: 20, every: 0.7, size: [16, 38], fest: 0.35, speed: [100, 130] } ],
waves: [
  [2, 'querlaeufer', 6, 0.4, 'v', { praeg: 'nebel' }], [6, 'drone', 10, 0.3, 's', { von: 'u' }], [11, 'kamikaze', 8, 0.3, 'r', { praeg: 'glut' }],
  { t: 15, group: 'geleit', x: 0.5 }, [21, 'stachel', 4, 0.9, 's', { von: 'u' }], [25, 'panzer', 3, 1, 's', { praeg: 'spiegel' }], [28, 'jaeger', 8, 0.3, 'z']
]
```

### Mission 10 – Herzwerk

```js
// Etappe 1: Ringwerft
takt: 4, terrain: [
  { kind: 'plattform', t: 6,  x: 0.30, w: 100, h: 44, speed: 58, hub: 90,  color: '#ffd84d', guns: [[-27, 20], [27, 20]] },
  { kind: 'plattform', t: 18, x: 0.70, w: 100, h: 44, speed: 58, hub: -90, color: '#ffd84d', guns: [[-27, 20], [27, 20]] },
  { kind: 'plattform', t: 30, x: 0.25, w: 80, h: 44, speed: 58, hub: 60, color: '#ffd84d', guns: [[0, 20]] },
  { kind: 'plattform', t: 30, x: 0.75, w: 80, h: 44, speed: 58, hub: -60, color: '#ffd84d', guns: [[0, 20]] }
],
waves: [
  [2, 'jaeger', 8, 0.35, 's'], [8, 'drone', 14, 0.18, 'r', { praeg: 'glut' }], { t: 13, group: 'schirmzug', x: 0.5 }, [18, 'querlaeufer', 6, 0.5, 'v', { praeg: 'nebel' }],
  { t: 23, group: 'sturmkeil', x: 0.5 }, [28, 'stachel', 4, 0.9, 'r'], { t: 32, group: 'klettenschwarm', x: 0.5 }, { t: 36, group: 'zangenjagd', x: 0.5 },
  [41, 'bollwerk', 3, 1, 's', { praeg: 'nebel' }], [46, 'kamikaze', 8, 0.3, 'r']
], elite: 'brennglas'

// Etappe 2: Taktwerk
takt: 4, terrain: [
  { kind: 'gang', t: 5, speed: 64, step: 128, color: '#ffd84d',
    walls: [[0.10, 0.10], [0.16, 0.16], [0.26, 0.12], [0.14, 0.14], [0.12, 0.28], [0.16, 0.16], [0.24, 0.24], [0.14, 0.14], [0.10, 0.10]],
    guns: [[2, 'l'], [4, 'r'], [6, 'l'], [6, 'r']], schotts: [1, 3, 5, 7] }
],
waves: [
  [2, 'drone', 10, 0.2, 's'], [12, 'drone', 10, 0.25, 0.5, { praeg: 'frost' }], [17, 'stachel', 3, 1.3, 0.5], [22, 'bollwerk', 1, 0, 0.5, { praeg: 'spiegel' }],
  [26, 'drone', 6, 0.5, 0.5, { von: 'u' }], [30, 'spalter', 2, 1.5, 0.5], [34, 'schuetze', 2, 1.5, 0.5, { praeg: 'spiegel' }],
  { t: 41, group: 'geleit', x: 0.5 }, [48, 'drone', 8, 0.3, 'v', { von: 'u', praeg: 'spiegel' }]
], elite: 'strudel'

// Etappe 3: Kern, dann Kronos
takt: 4, terrain: [ { kind: 'spiegel', t: 12, x: 0.28, w: 120, a: 50, speed: 62 }, { kind: 'spiegel', t: 12, x: 0.72, w: 120, a: -50, speed: 62 } ],
waves: [
  [2, 'querlaeufer', 6, 0.4, 'v', { praeg: 'nebel' }], { t: 6, group: 'sperrriegel', x: 0.5 }, [11, 'schuetze', 4, 0.7, 's', { praeg: 'spiegel' }],
  [16, 'drone', 8, 0.3, 's', { von: 'u', praeg: 'glut' }], { t: 20, group: 'schirmzug', x: 0.5 }, [25, 'panzer', 3, 1, 's', { praeg: 'frost' }], [29, 'kamikaze', 10, 0.28, 'r']
]
```
