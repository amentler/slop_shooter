# Architekturkonzept

Stand: 23.12.2026, dritte Fassung. Schwerpunkt dieser Fassung: **zwei bis drei Umsetzer arbeiten gleichzeitig in eigenen Arbeitskopien, ohne sich in die Quere zu kommen.**
Was das Spiel können soll, steht in `SPIELDEFINITION.md`; was umgesetzt und geprüft ist, in `TODO.md`; die Fachkonzepte in `WERKSTATT.md`, `WAFFEN.md`, `CRAFTING.md`, `GEGNER.md`, `SCHIFFE.md`, `WIRTSCHAFT.md`, `VFX.md`, `UIUX.md`.
Diese Datei beschreibt, **wie der Code gebaut ist und gebaut werden soll**, wem welche Datei gehört, welche Umbauten die Parallelarbeit ermöglichen (U1–U7) und in welchen Wellen alle anstehenden Aufgaben laufen.

Stellen im Code sind über **Funktionsnamen** benannt, nicht über Zeilen.

Inhalt: 1 Stand und Schwächen · 2 Zielstruktur und Regeln · 3 Aufgaben: Namen, Umbauten, Fahrplan · 4 Zuordnung VFX/UI · 5 Prüfregeln und Parallelarbeit · 6 Risiken und offene Punkte

Wer einen Auftrag bekommt, liest mindestens: 2.2 (Dateien), 2.11 (Anmeldepunkte), 5.2 (Standardprüfung), 5.4–5.7 (Zweige, Dateibesitz, Berührungspunkte, Sollwerte).

---

## 1. Stand und Schwächen

### 1.1 Stand

Die Strukturschritte R0 (Prüfwerkzeug), R1 (Daten und Modell geteilt), R2 (Engine und Grafik geteilt), R3 (Oberfläche geteilt, Handlungen über `SP.act`) und R7 (CSS geordnet) sind umgesetzt; das Spiel ist umbenannt (Name und Speicherschlüssel nur in `SP.META`, der alte Schlüssel wird weiter gelesen). `main` ist aufgeteilt in `js/data`, `js/model`, `js/gfx`, `js/game`, `js/ui`. Von R4–R6 ist nur umgesetzt, was 3.3 nennt.

Aus den Fachkonzepten erledigt: Dock-Gerüst (DOCK-1), Einnahmen und Preise (ECO-1), Partikelsystem und Brand/Treffer (VFX-1, VFX-2). In Arbeit bzw. beim Zusammenführen: Mündungen im Flug und Belegung je Schiff (DOCK-2), Werkbank mit Rezeptbuch, Händler-Regal, Verkauf und Entwicklermodus (DOCK-7, mit Teilen von BAU-2 und DOCK-5). Namen der Aufgaben: 3.1.

### 1.2 Engpässe für Parallelarbeit (am Code und an der Git-Historie geprüft)

Änderungen je Datei in den letzten 80 Commits: `js/main.js` 19, `tools/soll.txt` 17, `js/game/core.js` 13, `js/ui/shell.js` 12, `js/model/stats.js` 9, `js/data/weapons.js` 9, `js/ui/workshop.js` 7, `js/data/balance.js` 7, `js/game/combat.js` 6, `css/style.css` 6, `index.html` 5.

| Nr. | Engpass | Abhilfe |
|---|---|---|
| E1 | `js/main.js` (über 700 Zeilen) enthält alle Selbsttests als **eine** Funktion mit gemeinsamem Zustand, dazu Fingerabdruck, Tonprüfung, alle Entwicklerparameter und deren Beschreibung. Jeder Zweig ändert sie. | U1: Prüfungen je Thema in `js/tests/*.js`, Parameter und Fingerabdruck-Teile werden angemeldet |
| E2 | `tools/soll.txt`: jede Regeländerung schreibt alle Zeilen neu; zwei solche Zweige kollidieren immer. | Regel 5.7: nie im Zweig, nur die Hauptsitzung nach dem Zusammenführen |
| E3 | `js/model/save.js`: `fresh` und `normalize` sind je eine Funktion; jedes Thema fügt Felder ein, und jede Umrechnung will die eine Versionsnummer `v` erhöhen. | U2: Spielstand-Abschnitte melden sich an und führen ihren eigenen Stand |
| E4 | `js/model/actions.js`: alle Handlungen in einer Datei, die Helfer (`done`, `no`, `buy`) sind privat. | U2: Helfer öffentlich, neue Handlungsgruppen in der Modell-Datei ihres Themas |
| E5 | `js/model/stats.js` mischt Schiffswerte (Bahn Dock/Schiffe) und Waffenprofil (Bahn Waffen); beide werden demnächst gleichzeitig neu geschrieben. | U2: teilen in `ship.js` und `stats.js` |
| E6 | `js/game/combat.js` (rund 530 Zeilen) trägt Schaden, Feuern, Spielerflug, Skills und Drops; `js/game/core.js` (rund 410) trägt Simulations-Pilot und Effekt-Prüfhilfen. Waffen, Gegner und Schiffe brauchen dieselbe Datei. | U3: teilen; U5: Skills als Tabelle |
| E7 | `js/ui/workshop.js` (über 500 Zeilen, wächst mit jeder Dock-Aufgabe). | U4: teilen |
| E8 | `js/game/enemies.js`: vier alte Bewegungsarten und das Feuern stehen als `if`-Kette in `updateEnemies`; jeder neue Typ ändert dieselbe Schleife. `enemyDraw` in `js/gfx/enemies.js` ist privat. | U6: Tabellen `game.AI`, `game.FIRE`, `gfx.ENEMY_DRAW` |
| E9 | `js/gfx/fx.js` (rund 700 Zeilen): jede Bahn hängt Effekte an dieselbe Datei. | U7: Kern und Themen-Dateien |
| E10 | `index.html` (Skriptliste), `css/style.css`, `js/data/balance.js`, `weapons.js`, `ships.js`, `world.js` sind gemeinsame Dateien. | Regeln 5.5 und 5.6: Besitz je Abschnitt, neue Themen in neue Dateien, Einfügeorte festgelegt |
| E11 | Skill-Kennungen stehen als Abfragen in `combat.js`, `enemies.js`, `render.js`, `core.js` (W3 der alten Liste); Spielwerte der Engine stehen noch im Code. | U5 (Skills); Rest R5 (3.3) |

### 1.3 Datenmodell

**Spielstand** (`fresh` und `normalize` in `js/model/save.js`), abgelegt in `localStorage` unter dem Schlüssel aus `SP.META`; ein unlesbarer Inhalt wird unter `…-defekt` aufgehoben. Maßgeblich ist der Code; die Felder in Kürze:

```
{ v, eco,                                  // Formatstand; Stand der Wirtschaft (eigener Zähler, siehe 2.8)
  credits, unlocked, completed: { levelId: true },
  ship: aktive Schiff-ID,
  ships: { schiffId: { attrs, eq, eqLvl, wcool, slots } },   // slots: Belegung je Schiff (DOCK-2)
  inv:   { waffenschlüssel: Anzahl },      // ausgerüstete Exemplare zählen mit
  ups:   { rate: n, crit: n },             // Upgrades, die auf keiner Waffe sitzen
  slots: [schlüssel|null × MAX_SLOTS, Co-Pilot],   // Belegung des aktiven Schiffs
  wing, bloom, volFx, volMu }
```

- `normalize` ist die einzige Stelle, die fremde Daten annimmt. Sie verwirft Schlüssel, die keine eigenen Einträge der Datentabellen sind (`SP.has`), und rechnet alte Stände um.
- **Waffenschlüssel:** `"id:stufe"` oder `"id:stufe:feuerrate:krit"`, gedrosselt mit einem fünften Teil (`":gestellt"`, kleiner als feuerrate; `parseKey` liefert ihn als `soll`, umgeschrieben wird mit `SP.keyOf`). Der sechste Teil ist die Veredelung, der siebte die gestellte Waffenstufe (`stell`, nur wenn kleiner als stufe: `"laser:3:0:0:::2"`): Schuss, Hitze und Strom rechnen mit ihr, Besitz, Wert, Ausbau und Fusion mit `lvl`. Die Langform entsteht nur mit eingebautem Upgrade; gleiche Schlüssel stapeln sich. `parseKey` liefert `null` für unbekannte IDs. Kennungen aus alten Spielständen, die es nicht mehr gibt, wandelt `SP.migrateKey` beim Laden um.
- **IDs erzeugter Fusionen** sind die Basis-IDs in der Reihenfolge `SP.BASE_ORDER`, mit `_` verbunden. Sie stehen in Spielständen: **Reihenfolge nie ändern, nur hinten ergänzen.**
- **Reihenfolge von `MODULES`** ist bedeutungstragend (Sortierung, Kern beim Erzeugen, `fusionOf`, Zerlegen). Dasselbe gilt für `SHIPS` (Anzeige, Fingerabdruck) und `LEVELS` (Index = Mission).
- **Abgeleitete Werte** (nie gespeichert): `shipStats(id, extra)`, `buildWeapon(k, st)`, `loadout(...)`, `mountOrder(id)`.

---

## 2. Zielstruktur und Regeln

### 2.1 Randbedingungen

- Kein Build-Schritt, keine Module, keine Fremdbibliotheken. Klassische `<script src>`-Tags, ein Namensraum `window.SP`. Keine Query-Strings an Skriptadressen.
- Läuft von `file://` und vom Server. Deshalb: kein dynamisches Nachladen, keine Web Worker aus Dateien, alle Skripte stehen als zusammenhängender Block am Ende von `index.html`. `fetch` kommt nur in Prüfhilfen vor.
- Für die gehostete Einzelseite müssen sich alle Dateien mechanisch in eine HTML-Datei einsetzen lassen. Kein Skript enthält `</script>` als Text, keines kennt seinen eigenen Dateipfad.
- Vorhandene Spielstände bleiben ladbar.
- Handy-Leistung hat Vorrang vor Eleganz: in der Bildschleife keine neuen Objekte, keine DOM-Schreibzugriffe ohne Änderung.

### 2.2 Dateien

Reihenfolge = Ladereihenfolge in `index.html`. Eine Datei darf **beim Laden** nur benutzen, was über ihr steht; **zur Laufzeit** darf sie nach 2.3 auch später Geladenes aufrufen. „(Ux)" = entsteht mit diesem Umbau; „(Aufgabe)" = entsteht mit der genannten Aufgabe. Die Spalte „Bahn" nennt den Besitzer (5.5).

| Datei | Verantwortung | Bahn |
|---|---|---|
| `js/core.js` | Namensraum, Ereignisse, Zufall, kleine Helfer. Kein Spielwissen. Ab U1 auch die leeren Anmeldelisten `SP.dev`. | Kern |
| `js/data/meta.js` | Name des Spiels, Speicherschlüssel, Name der Exportdatei. | Kern |
| `js/ui/titel.js`, `css/titel.css` | Seitentitel und Schriftzug des Startbildschirms aus `SP.META.name`. Steht direkt hinter `meta.js`, damit beides früh da ist; braucht sonst nichts. Geprüft in `js/tests/titel.js`. | Kern |
| `js/data/balance.js` | Attribute, Energie, Hitze, Waffen-Upgrades, Drops, Münzen, Preisformeln, Platzregeln. Bekommt **keine neuen Themenblöcke** mehr (5.5). | Balancing |
| `js/data/ships.js` | Schiffe mit Fassungen, Mündungen, Düsen, Skill-Parametern. | Schiffe |
| `js/data/ships-more.js`, `js/model/ship-traits.js` | Acht weitere Schiffe; ihre Besonderheiten und die Freischaltung nach Missionen. | Schiffe |
| `js/data/items.js` (DOCK-4a) | Ausrüstungsgegenstände und ihre Regeln (`SP.ITEMS`, Kategorien). | Dock |
| `js/data/size.js` | Größen im Flug: ein Faktor je Gruppe (Schiff, Gegner, Boss, Schüsse, Beute, Effekte) und Mindestgrößen am Gerät (`SP.SIZE`). Radien und Mündungen in den übrigen Daten sind Maße vor diesem Faktor. | VFX |
| `js/data/weapons.js` | Grundwerte, Bausteine, Handfusionen, `TRAITS`, `BASE_ORDER`; später `SP.PLAN`, `SP.REZEPTE`. | Waffen |
| `js/data/damage.js` (C2) | Schadensarten, Zustände, Reaktionen. | Waffen |
| `js/data/world.js` | Gegner, Bosse, Gelände-Regeln. | Gegner |
| `js/data/groups.js` (G1), `js/data/elites.js` (G4) | Formationen und Gruppen; Zwischengegner. | Gegner |
| `js/data/levels.js` | Missionen: Wellen und Gelände, Testgelände-Level. | Gegner |
| `js/model/catalog.js` | Waffenschlüssel, Verzeichnis der Fusionswege, Startprüfung der Daten, Waffen-Drop-Würfel. | Waffen |
| `js/model/plan.js` (BAU-1), `js/model/recipes.js` (DOCK-7) | Bauplan-Regeln; Rezepte, Händlerangebot. | Waffen |
| `js/model/ship.js` (U2) | Schiffswerte ohne Seiteneffekte: `attrPoints`, `attrAmp`, `shipStats`, Kühlerstufe je Platz. | Dock, später Schiffe |
| `js/model/stats.js` | Waffenwerte ohne Seiteneffekte: `buildWeapon`, `loadout`, `shipLoadout`, `heatInfo`, `mountOrder`, `drosselVorschlag` (höchste Feuerrate je Waffe für Dauerfeuer, ändert nichts). | Waffen |
| `js/model/paths.js` (DOCK-6) | Schussbahnen für das Dock (`SP.shotPaths`). | Dock |
| `js/model/save.js` | Spielstand: neu, umrechnen, laden, speichern, Export/Import. Einzige Stelle mit `localStorage` außer `js/model/bericht.js`. Ab U2 mit `SP.savePart`. | Kern |
| `js/model/inventory.js` | Waffeninventar, Waffenplätze, Verschmelzen, Teilen, Fusion, Zerlegen, Upgrades – ohne Credits, ohne Speichern. | Waffen |
| `js/model/items.js` (DOCK-4a) | Ausrüstung: Bestand, Ein- und Ausbau, Verschmelzen, Teilen, Verkauf und die Handlungen dazu. | Dock |
| `js/model/einbau.js` | Vom Bauen zum Einbauen: `act.craft`, `act.install`, Rücknahme `act.undo`, Marke „Neu“. | Waffen |
| `js/model/actions.js` | Handlungen des Grundbestands und die Helfer `SP.actHelp` (U2). Neue Handlungsgruppen stehen in der Modell-Datei ihres Themas. | Kern |
| `js/audio.js` | Ton und Musik. Liest die Lautstärke aus dem Spielstand, schreibt nie hinein. | Sound |
| `js/audio/instrumente.js`, `stuecke.js`, `musik.js` | Musik: Instrumente vorab rechnen, Noten, taktgenaues Abspielen. Einziger Aufrufer ist `audio.js`. Zufall nur aus `SP.instr.rnd`. | Sound |
| `js/audio/lage.js` | Stufe der Musik aus dem Missionszustand (`SP.lage`), nur lesend, ohne Zufall. Einziger Aufrufer ist `audio.js`. | Sound |
| `js/gfx/shapes.js` | Silhouetten (`gfx.SHAPES`: Block Schiffe, Block Gegner, Block Bosse), `poly`, `neon`, `drawShip`, Icons. Legt `SP.gfx` und `SP.gfx.view` an. | Block Schiffe: Schiffe; übrige Blöcke: Gegner; `drawShip`: wer es laut Fahrplan sperrt |
| `js/gfx/textures.js` | Vorgerenderte Kacheln und Sprites. | VFX |
| `js/gfx/shots.js` | Aussehen von Geschossen und Strahlen, Waffen-Icon. | Waffen |
| `js/gfx/leucht.js` | Leuchtschicht (WebGL): zeichnet alles im Flug, mit Zeichenstift und Bildatlas; Regeln in 2.12. | VFX |
| `js/gfx/vorrat.js` | Bereitet Zwischenbilder und Schrift in kleinen Portionen vor (`gfx.vorrat`). | VFX |
| `js/gfx/stift-ersatz.js`, `js/tests/stift.js` | Rückfall des Zeichenstifts auf Canvas mit Warnung; Selbsttest, der jede Waffe, jeden Gegner, Boss und Tod über einen Prüfstift zeichnet. | VFX |
| `js/gfx/quality.js` | Qualitätsstufe, Bildtakt, Messanzeige. | Kern |
| `js/gfx/fx.js` | Effekt-Kern: Vorräte, Obergrenzen, Qualitätsstufe, Grundbausteine, Fortschreiben, Zeichnen. Ab U7 ohne die Themen. | VFX |
| `js/gfx/fx-boom.js`, `fx-hit.js` (U7), weitere `fx-<thema>.js` | Effekte eines Themas; jede Bahn legt für ihr Thema eine eigene Datei an. | je Datei |
| `js/gfx/deaths.js`, `js/ui/deathtest.js` | Todesarten je Gegnertyp (`FX.deaths`, `VFX.md` 2.7); Prüfhilfe dazu im Testgelände. | VFX |
| `js/gfx/background.js`, `terrain.js`, `render.js` | Kulisse; Gelände zeichnen; Leinwand, Ebenenfolge, Spieler, Drops, Bloom. | VFX |
| `js/gfx/ziel.js` | Licht am getroffenen Gegner: Aufblitzen, Rand, Aussparung unter Dauerfeuer (`SP.GLANZ.ziel`); Messung `tools/groesse/ziel.html`. | VFX |
| `js/gfx/bosswelle.js` | Phasenwechsel und Boss-Tod: Ring, an dem Abbilder der Gegnergeschosse zerspringen (0,5 s, nur Anzeige), Zeitlupe beim Tod (0,6 s, aus bei „Bewegung reduzieren“). Stellwerte `FX.WELLE`, Prüfung `js/tests/bosswelle.js`. | VFX |
| `js/gfx/beute.js` | Beute im Flug (Münzen, Kristalle, Upgrades, Waffen): Gold, eigene Form, ruhiger Schein; Gegenstück zum Gefahrenton in `enemy-shots.js`. Prüfung `js/tests/zeichen.js`, Bildtafel `tools/groesse/zeichen.html`. | VFX |
| `js/gfx/welt.js`, `welt-maler.js` (1–3), `welt-maler-2.js` (4–6), `welt-maler-3.js` (7, 8), `js/data/welten.js`, `tools/welten/` | Hintergrundwelten: im WebGL-Kontext der Leuchtschicht, unter allem, Bilder und Szenen, Zuordnung je Mission; Prüfbilder. | VFX |
| `js/gfx/ship-art.js`, `js/gfx/skills.js` | Gestalt der weiteren Schiffe; Darstellung der neuen Fähigkeiten. | Schiffe |
| `js/gfx/enemies.js` | Gegner und Bosse zeichnen; Zusatzzeichnung je Typ in `gfx.ENEMY_DRAW` (U6). | Gegner |
| `js/game/core.js` | Missionszustand, Start/Stopp/Pause, Bildschleife, Eingabe, Zeitraffer, Testgelände-Einstellungen. | Kern |
| `js/game/fronts.js`, `js/gfx/fronts.js` | Stoßwellen (Form `front`, `S.fronts`) und Ringwellen beim Einschlag: Ablauf und Zeichnung. | Waffen |
| `js/game/states.js` | Zustände der Gegner durch Eis und Elektro, Kettensprung, rohe Stoffe am Schiff. | Waffen |
| `js/game/combat.js` | Schaden, Abschuss, Zielen, Feuern, Geschosse, Strahlen, aufladende Waffen. | Waffen |
| `js/game/player.js` (U3) | Spieler: Flug, Energie, Hitze, Treffer am Schiff (`hurt`), `refreshStats`. | Schiffe |
| `js/game/skills.js` (U3, Tabelle mit U5) | Skills: `game.SKILLS`, `useSkill`. | Schiffe |
| `js/game/drops.js` (U3) | Münzen, Drops, Einsammeln. | Balancing |
| `js/game/impact.js` | Trefferwirkungen am Spielerschiff: Stoß, Schleudern durch Bosse, Betäubung, Festhalten; Wackeln, Randschein, Vibration. | Balancing |
| `js/data/wirkung.js`, `js/game/wirkung.js`, `js/tests/wirkung.js` | Angriffe mit eigener Wirkung (`SP.WIRKUNG`, `hit: { wk: Name }`): betäubt, verlangsamt, Waffen aus, Schild kurzgeschlossen, Haken; Schutzzeit, Zwischengegner. | Balancing |
| `js/game/moment.js` | Nach einem harten Treffer (`SP.MOMENT`): Wackeln des Bildes, Zeitlupe in `FX.frameDt`, dumpfer Ton (`A.schock` in `js/audio.js`). Nie im Zeitraffer. | Balancing |
| `js/game/status.js` (C2) | Zustände und Reaktionen an Gegnern. | Waffen |
| `js/game/rammen.js`, `js/tests/rammen.js` | Zusammenstoß mit Gegnern (Werte `SP.RAMM`): Klassen klein, mittel, Zwischengegner, Boss; Schaden, Abprall, Schutzzeit, kein Durchfliegen. Steuerung und Waffen sperrt nur `sys.sperren` (die längere Sperre gilt, nie die Summe), `sys.stumm()` sagt, ob gerade alles schweigt. | Gegner |
| `js/game/strom.js`, `js/tests/ausfall.js` | Energieverbrauch je Bild, Vorwarnung, Totalausfall (`p.aus` = Restzeit, `sys.stromReicht`, `sys.stromZahle`); Werte `SP.AUSFALL`. | Balancing |
| `js/game/einschlag.js`, `js/gfx/einschlag.js`, `js/tests/einschlag.js` | Gegnergeschosse enden am eigenen Schiff (Trefferkreis, Umriss, Schonzeit), Einschlag je Art, Durchgang von Strahl und Welle. | Gegner |
| `js/model/schild.js`, `js/game/schild.js`, `js/gfx/schild.js`, `js/tests/schild.js` | Schilde der Gegner: `def.schild = { teil, nach, rate, pause, farbe, r, bruch }`, `sys.schildAn(e, o)`, `sys.schildAus(e)`, `e.sch`, `e.schMax`, `e.schBruch`; `e.wund = { bis, x }` = nimmt auf Zeit mehr Schaden; `sys.woher` = Waffe des laufenden Treffers. Waffeneigenschaften Durchdringen und Brechen. | Gegner |
| `js/game/korona.js`, `js/gfx/korona.js`, `js/tests/korona.js` | Schild des Erebos als Teil des Kampfs: Aufbau je Phase, Bruch, Hinweis; Flammen und offener Kern. | Gegner |
| `js/game/enemies.js` | Wellen, Erzeugen, Bewegung (`game.AI`), Feuer (`game.FIRE`), Gegnergeschosse; Zusammenstoß mit Wingmen. | Gegner |
| `js/game/bosses.js`, `js/game/elites.js` (G4) | Bosse (`game.BOSS_AI`); Zwischengegner (`game.ELITE_AI`). | Gegner |
| `js/game/hits.js`, `js/game/enemy-weapons.js` | Trefferflächen aus Teilen; Spielerwaffen bei Gegnern, Strahlen (`S.ebeams`), Beute der Träger (`GEGNER.md` 8). | Gegner |
| `js/gfx/elements.js` | Aussehen von Feuer, Eis, Elektro und Licht: am Schiff, an Geschossen und an Gegnern; in der Leuchtschicht als Linien, sonst als vorgezeichnete Bilder. | VFX |
| `js/gfx/enemy-art.js`, `boss-art.js`, `enemy-shots.js` | Gestalt der Gegner (`gfx.art`), der Bosse und ihrer Geschosse. | Gegner |
| `js/data/levels-more.js`, `js/game/umfeld.js`, `druck.js`, `bosses-more.js`, `js/gfx/umfeld.js`, `boss-art-more.js`, `js/tests/missionen78.js`, `js/tests/druck.js` (Randgeschütze, auch in Engen: `sys.engeStart`, Ort und Ausfahrt aller Randgeschütze `sys.randOrt`) | Missionen 7 und 8: Wellen, Gegner, Bosse und ihre Werte; Gelände über die Tabellen `G.TER` (Regeln) und `gfx.TER` (Bild). | Gegner |
| `js/data/levels-end.js`, `js/game/umfeld-end.js`, `bosses-end.js`, `js/gfx/umfeld-end.js`, `boss-art-end.js`, `js/tests/missionen910.js` | Missionen 9 und 10 nach demselben Muster: Verfolger, Biss, Takt, Tore; Fenris, Kronos. `sys.takt()` liefert den Taktgeber, `S.halt` hält Gegnergeschosse an, `sys.umfeldZiel` nennt dem Simulations-Piloten Zielpunkte. | Gegner |
| `js/data/einfluege.js`, `js/game/einfluege.js`, `js/gfx/einfluege.js`, `js/tests/einfluege.js` | Gruppen von oben, von der Seite und von hinten. Die Zeilen stehen im Feld `einfluege` jeder Etappe; `SP.einflugAus` macht daraus Einträge für `S.terQ`. Bahnen als Winkel nach der Strecke, `sys.gegnerTempo()` ist das Tempo normaler Gegner. | Gegner |
| `js/model/bilanz.js`, `js/ui/abschluss.js`, `css/abschluss.css` | Bilanz im Spielstand (`bilanz`: Flugzeit, Flüge, Abschüsse, Sekunden je Waffe) und Rückblick nach dem Ende der Kampagne. | Kampagne |
| `js/model/bericht.js`, `js/game/bericht.js`, `js/tests/bericht.js` | Mitschrift der Versuche (`S.ber` im Flug, eigener Speichereintrag, `SP.exportText`). Wer Schaden macht, steht in `S.wer` bzw. im Feld `wer` des Geschosses; neue Schadensquellen ohne Gegner setzen `S.wer` vor `sys.hurt`. | Kampagne |
| `js/model/pruefstand.js`, `js/ui/pruefstand.js`, `css/pruefstand.css`, `js/tests/pruefstand.js` | Prüfstand des Entwicklermodus. Solange er offen ist, ist `SP.save` ein Wegwerf-Stand und `SP.saveReadonly` gesetzt; der Speicher hält den echten Stand. Betreten und Verlassen nur über `UI.show`. Eigene Einträge im Speicher über `SP.ablage`. | Kampagne |
| `js/data/schleichflug.js`, `js/game/schleichflug.js`, `js/gfx/koloss.js`, `js/gfx/welt-maler-schleich.js`, `js/ui/schleichflug.js`, `js/tests/schleichflug.js` | Schleichflug: `SP.SCHLEICH` ist ein gewöhnliches Level mit dem Zusatz `herde` (Auftritte nach Zeit) und `still`, `SP.KOLOSS` die Werte der Riesen. Start über `G.schleich(L)`, das `G.sonder` einmalig an `G.start` reicht. Riesen tragen `def.koloss`; an dieser Marke hängen die Ausnahmen in `enemies.js`, `combat.js` und `states.js`. | Leveldesign |
| `js/data/kern.js`, `js/game/kern.js`, `js/gfx/kern.js`, `js/ui/kern.js`, `js/tests/kern.js` | Kernschmelze: `SP.KERNWERK` ist ein gewöhnliches Level mit dem Zusatz `anlage`; das ganze Kraftwerk ist eine Geländeart (`G.TER.anlage`), Zustand in `S.kern`. Schüsse meldet `combat.js` an `sys.kernHeizt`. `def.treffer(e, d)` und `def.nah(e, dt)` sind die eigene Regel eines Gegners für Treffer und Berührung. `SP.PROBEN`: Proben mit dem eigenen Schiff über `SP.szenario`. Der Prüfpilot steht im Test (drei Spielweisen) |
| `js/data/echo.js`, `js/game/echo.js`, `js/gfx/echo.js`, `js/gfx/welt-maler-echo.js`, `js/ui/echo.js`, `js/tests/echo.js` | Echo: `SP.ECHO_LEVEL` ist ein gewöhnliches Level mit dem Zusatz `echo` (Etappen mit Durchgängen); alles hängt an der Geländeart `G.TER.brut`, Zustand in `S.echo`. Nach dem Flug des Schiffs (`sys.updatePlayer`, umhüllt) wird aufgezeichnet und abgespielt: Ort 20-mal je Sekunde, dazu ein fester Plan aller Schüsse mit eigenem Startwert je Schuss. Zum Feuern steht das Echo kurz an der Stelle des Schiffs (`S.p`), Stoßwellen kennen ihren Träger (`w.traeger`). `S.weltTempo` lässt die Kulisse rückwärts laufen. `L.probe` = Level außerhalb der Kampagne für den Flugbericht |
| `js/data/mechaniken.js`, `js/game/mech.js`, `js/game/mech-*.js`, `js/gfx/mech-*.js`, `js/tests/mech-*.js` | Spielbausteine Mauer, Schließtor, Treibstofftanks, Geschosswand (`SP.MECH`): jeder ist eine Geländeart und wird mit einer Zeile in `terrain` gesetzt; Probeflug `?mech=` (`MECHANIKEN.md` 8). | Gegner |
| `js/ui/langdruck.js`, `js/tests/langdruck.js` | `G.alleWaffen()`: alle Waffen stumm oder wieder an, `sys.stille()` |
| `js/data/szenarien.js`, `js/model/szenarien.js`, `js/ui/szenarien.js`, `css/szenarien.css`, `js/tests/szenarien.js`, `tools/balance/szenarien.*` | 30 feste Aufgaben (`SP.SZENARIEN`, `SP.szenario`): messen mit dem Piloten oder über das Hauptmenü selbst fliegen und beurteilen, je Stufe eine Karte mit drei Ausrüstungen, die Proben darunter. Geliehen wird über den Prüfstand, Urteile und Flüge liegen in einem eigenen Speichereintrag und im Exporttext (Feld `szenarien`). | Balancing |
| `js/data/einsaetze.js`, `js/model/einsatz.js`, `js/ui/einsatz.js`, `css/einsatz.css`, `js/tests/einsatz.js` | Sondereinsätze (`SP.EINSAETZE`): je Eintrag ein Leihflugzeug (nicht aufzählbar in `SP.SHIPS`), seine Waffen und eine eigene Etappe. Leihen, Urteil und Bericht laufen über `SP.szenario`; `SP.karte(idx)` liefert `G.start` die Etappe, `SP.schiffIds` lässt das Flugzeug nur im Wegwerf-Stand zu. Ein weiterer Einsatz = ein Eintrag und eine Gestalt in `js/gfx/ship-art.js`. Messen: `tools/balance/szenarien.ps1 -query "?m=szenarien&nur=<Kennung>"` |
| `js/data/umbau.js`, `js/tests/umbau.js` | Umgebaute Missionen 1, 2, 4, 6, 8 und 11 der Kampagne (`SP.UMBAU`), gehen den alten gleicher Kennung vor (`js/data/aufstellung.js`). Name, Kulisse und Boss erben sie von der alten Mission; diese bleibt im Vorrat des Endlosmodus. `SP.schlundBoss` schaltet den Endgegner der Mission 8 um. | Level |
| `js/game/boss-zugabe.js`, `js/gfx/boss-zugabe.js` | Beigaben von Goliath, Hydra, Leviathan und Arachne, nur mit `L.zugabe` (Werte `SP.ZUGABE`). Kopf und Herz sind Gegner mit `e.von` = Boss. | Gegner |
| `js/game/mech-brocken.js`, `js/gfx/mech-brocken.js` | Schlund: Schildträger (`L.schilde`) und Brocken, die ins Loch stürzen (`SP.BROCKEN`). | Level |
| `js/model/gaben.js`, `js/game/begleiter.js`, `js/gfx/begleiter.js` | Besondere Belohnungen der Konzeptmissionen (`SP.GABEN`, Feld `gabe` der Mission), Begleiter Glimmer. | Level |
| `tools/balance/kampagne2.js` | Messmodus `?m=k2&flug=Mission:Szenario`: Versuche, Dauer, Schadensquellen, leere Energie und Münzen je Mission der Kampagne; `?m=geld` rechnet die Einnahmen. | Balancing |
| `js/data/spiegelbild.js`, `js/game/spiegelbild.js`, `js/gfx/spiegelbild.js`, `js/ui/spiegelbild.js`, `js/tests/spiegelbild.js` | Einsatz „Spiegelbild“ (`SP.PROBEN`, Werte `SP.SPIEGEL`): Duell gegen das eigene Schiff mit den eigenen Waffen, geflogen mit einer Kopie des Spielstands (`SP.pruefstand.mitnehmen`). Gegner, Boss und Welt sind nicht aufzählbar. Messen: `tools\balance\szenarien.ps1 -query "?m=spiegel"` |
| `js/game/metrik.js`, `js/model/flugblatt.js`, `js/ui/flugblatt.js`, `js/tests/flugblatt.js` | Flugbericht: Messwerte je Abschnitt des Flugs (`S.ber.m`, Meldestellen `sys.m…`, tun ohne `S.ber` nichts), Zusammenfassung und Text (`SP.flugblatt`), Kopieren und Teilen (`UI.flugblatt`). Der Messpilot schreibt denselben Bericht (`sys.berichtZwang`). | Balancing |
| `tools/bericht.ps1`, `tools/bericht/` | Auswerter: Spielstandtext oder kopierter Flugbericht, lesbare Übersicht heraus. Spielstände von Spielern nie einchecken. | Balancing |
| `js/data/ansage.js`, `js/game/ansage.js` | Dauer der Ankündigungen von Bossen, Gegnern, Druck und Gelände: `sys.ansage`, `sys.abstand`, `sys.ansageTon`; Selbsttest Z `js/tests/ansage.js` (`SP.ausweichProbe`). | Gegner |
| `js/data/signatur.js`, `js/model/signatur.js`, `js/game/signatur.js` | Signaturwaffen der Bosse: Werte und Einträge (vor `catalog.js`), Beute, Begegnungen (`save.bossw`) und Händlersperre (`SP.nurBeute`), Angriffe (`sys.signatur`). | Gegner |
| `js/data/stufen.js`, `js/tests/stufen.js` | Stufe (Stärke 1 bis `SP.STUFE_MAX`) getrennt vom Platz der Mission: im Flug `S.stufe`, sonst `SP.stufe(idx)`; `SP.FINALE`, `SP.missionIdx(kennung)`. Tabellen nach Stärke nie mit dem Index lesen. Der Test schiebt eine elfte Probemission ein. | Gegner |
| `js/data/kampagne.js`, `js/model/kampagne.js`, `js/tests/umstellung.js` | Reihenfolge der Kampagne, Zusatzeinsätze und Vorrat des Endlosmodus als Listen von Kennungen je Fassung (`SP.KAMPAGNE.aktiv`, seit 25.12.2026 die 2 mit elf Missionen; die 1 bleibt nur zum Umrechnen und für Selbsttests); Umrechnung der Spielstände zwischen den Fassungen in jede Richtung, Aufheben unbekannten Fortschritts (`kampRest`), Sicherung davor (`SP.kampagneSicherung()`). `SP.missionen()` = Kampagne und Zusatzeinsätze, `SP.ENDLOS_REIHE` = Vorrat und Maß des Endlosmodus. | Modell |
| `js/data/aufstellung.js`, `js/ui/sicherung.js`, `js/tests/fassung2.js` | Aufstellung der Kampagne (`KAMPAGNE.md`): Konzeptmissionen (3, 5, 7, 9, 10) als `SP.MISSION[kennung]`; `aufstellung.js` lädt als letzte Datendatei und stellt `SP.LEVELS` und `SP.ZUSATZ` auf. Selbsttests der alten Missionen tragen `fassung = 1` und laufen in der alten Reihenfolge. Eine Mission zu einem Index liefert `SP.missionVon(idx)`: Kampagne zuerst, Zusatzeinsätze ab `SP.LEVELS.length`; `SP.LEVELS[idx]` nur, wo wirklich die Kampagne gemeint ist. Feld `leih`: Flug mit geliehenem Flugzeug, `SP.mitLeihe` liest dessen Werte, der eigene Stand bleibt der aktive. | Kampagne |
| `tools/missionen-teilen.ps1` | Teilt `levels*.js` und `encounters.js` auf eine Datei je Mission auf (`js/data/missionen/`) und weist nach, dass die Daten gleich bleiben; ohne `-ausfuehren` nur Probe. | Gegner |
| `js/data/arms.js`, `encounters.js`, `js/model/foes.js` | Werte der Gegnerwaffen, zusätzliche Wellen, Beute-Regel. | Gegner |
| `js/game/terrain.js` | Gelände als Spielregel, Kollision. | Gegner |
| `js/game/pilot.js`, `js/game/fxdemo.js` (U3) | Simulations-Pilot; Effekt-Prüfhilfen `fxDemo`, `fxBench`, `fxStats`. | Kern |
| `js/ui/shell.js` | Bildschirmwechsel, Hinweis, Aktionsverteiler (`data-act`), Knöpfe im Flug je Finger, Pause- und Missionsende-Fenster, HTML-Helfer `SP.ui.h`. | Kern |
| `js/ui/raster.js` | Kachelraster (`SP.ui.raster`): baut nur Sichtbares, lädt beim Rollen nach, gleicht die Werkstatt an, statt sie neu einzusetzen; Regeln in 2.12. | Kern |
| `js/ui/hud.js` | HUD im Flug. | Kern (einzelne Aufgaben sperren es) |
| `js/ui/views.js` | Ansichten Hangar, Spielstand. | Hangar: Schiffe; Spielstand: Kern |
| `js/ui/kampagne.js`, `css/kampagne.css` | Kampagne auf einer Seite: Tafeln der Missionen und Blatt der gewählten mit Startknopf. | Kampagne |
| `js/data/achievements.js`, `js/model/achievements.js`, `js/game/achievements.js`, `js/gfx/abzeichen.js`, `js/ui/achievements.js`, `css/achievements.css`, `js/tests/achievements.js` | Achievements, Medaillen, Lackierungen, Titel (kein Geld als Belohnung). Neues Achievement: eine Zeile in `SP.ERFOLGE` (Kennung nie ändern). Spielstand `root.erfolge` über `SP.savePart`, dazu eine Kopie `-erfolge`, weil ältere Fassungen das Feld beim Speichern weglassen. Die Erkennung hüllt `sys.berichtStart/Schritt/Ende`, `mTot` und `endlosEnde` ein und läuft nur, wenn `S.erf` angelegt ist. **Für das Ergebnisfenster:** `SP.erfolge.letzterFlug()` liefert nach dem Flug `{ m, neu: [Achievement], cr, medaille: { m, name, art 1 bis 3, rate Treffer je Minute oder null, neu } oder null }`, ohne gezählten Flug `null`; Zeichnungen dazu `SP.gfx.abzeichen(Zeichen, Farbe, true)` und `SP.gfx.medaille(art)`. Schiffsfarbe immer über `SP.gfx.schiffFarbe(id)`, für Gegner mit `gfx.werksfarbe = true`. | Achievements |
| `js/ui/hangar.js` | Hangar: Klassen, Vergleich, Kauf, Wechsel; Reiter Ausbau. Dieselbe Ansicht ist beim Händler die Abteilung „Ships“ (`SP.ui.schiffe`). | Schiffe |
| `js/ui/dock.js` | Schiffsbucht der Werkstatt: Schiff, Fassungen. | Dock |
| `js/ui/workshop.js` | Werkstatt: Rahmen, Reiter, Auswahl, Detailblatt. | Dock |
| `js/ui/lager.js`, `haendler.js`, `drag.js` (U4) | Lager-Raster und Icons; Händler; Ziehen-und-Ablegen. | Dock |
| `js/ui/zeichen.js` | Zeichen, Namen und Erklärungen der vier Vorräte (Leben, Schild, Hitze, Energie) für Flug, Pause und Menüs. | Dock |
| `js/ui/bench.js` (DOCK-7) | Händler, Rezeptbuch und Werkbank als Forschungslabor: Zutaten sind Kennungen ohne Stufe (`SP.parts`: Grundzutaten, je Besessenes samt `SP.bausteine`, bekannte Rezepte; Tests in `js/tests/labor.js`, `zutaten.js`), Probieren `SP.act.research`, Bauen `SP.labQuote` / `SP.act.labBuild`; Spielstand: `had` (wirklich besessen), `tried`, `used`, `teile` (schon gezeigte Bausteine, Marke „New“). | Waffen |
| `js/ui/hitze.js` | „Passend drosseln“ im Blatt der Schiffswerte, einmaliger Hinweis auf die stärkere Hitze in Werkstatt und Zwischenstation; stellt über `SP.act.drosseln`. | Dock |
| `js/ui/verkauf.js` | Verkaufskorb beim Händler: Antippen, Zurücklegen, Rückfrage, Blatt bei langem Drücken; verkauft über `SP.act.sellAll` (Rücknahme in `einbau.js`). | Dock |
| `js/model/rezeptblatt.js`, `js/ui/rezeptblatt.js`, `css/rezeptblatt.css`, `js/tests/haendler.js` | Blatt eines Rezepts vor dem Kauf (Zahlen, Bausteine ohne Namen, Vergleich mit der eingebauten Waffe, `SP.wofuer`) und der Knopf zum Neuwürfeln des Angebots. Die Regeln des Würfelns stehen bei `SP.rollOffer` in `js/model/recipes.js` (`SP.rerollOffer`, `SP.act.rerollOffer`, Spielstand `wurf`). | Dock |
| `js/model/tipps.js`, `js/ui/tipps.js`, `css/tipps.css`, `js/tests/tipps.js` | Geführte erste Fusion und kurze Tipps in der Werkstatt. Spielstand `root.tipps` über `SP.savePart`; Regeln (Wahl des Paars, geschenktes Rezept, Ende) im Modell. Der Schritt folgt allein aus dem, was gewählt ist (`schritt()`), der Rahmen am Ort ist das Attribut `data-fuehr`. Neuer Tipp: Kennung in `SP.tipps.IDS`, Eintrag mit `text`, `wann`, `ziel` in `TIPPS`. Mit `SP.saveReadonly` (Entwicklerläufe, Selbsttest) bleibt alles still. | Dock |
| `js/game/range.js`, `js/ui/range.js` | Schießstand der Werkstatt (`SP.range`): eigener Zustand mit den Schritten des Flugs; Probefenster und Ansicht (`SP.ui.range`). | Dock |
| `js/data/stoffe.js`, `js/model/stoffe.js`, `js/game/stoffe.js`, `js/gfx/stoffe.js`, `js/tests/stoffe.js` | Was Feuer, Eis, Elektro und Licht im Feld zurücklassen (`w.stoff`, `S.felder`): Werte und Farben, Ablauf samt Obergrenzen, Zeichnung unter den Gegnern. | Waffen |
| `js/game/wende.js` | Ringsalven und Schwärme knicken einmal auf den nächsten Gegner ein (`w.wende`). | Waffen |
| `tools/waffen.ps1`, `tools/waffen/` | Waffenprüfung: neue Doppelgänger, Fusionen unter ihrer Zutat, grobe Ausreißer; `bekannt.txt` ist die Liste des Bekannten. | Waffen |
| `js/model/wild.js`, `js/game/wild.js` | Wilde Eigenschaften ab Stufe 7 (`w.wild`, nur Spielerwaffen): Werte und Texte, Ablauf im Flug samt Deckeln. | Waffen |
| `js/data/traits.js`, `js/model/traits.js`, `js/ui/traits.js` | Eigenschaften der Waffen: Schwellen und Symbole, Auskunft und Vergleich, Anzeige. | Waffen |
| `js/ui/halle.js` | Halle hinter dem Schiff, Einrasten, Verschmelzen (`SP.ui.halle`). | Dock |
| `js/gfx/buehne.js` | Leiht die Leuchtschicht an andere Leinwände aus (`gfx.buehne`). | Dock |
| `js/ui/blatt.js` | Balken, Pfeile, Ausbauknoten, „Details“ und „Mehr“ der Werkstatt-Blätter. | Dock |
| `js/ui/ergebnis.js` | Ergebnisblatt nach dem Bauen und Platzwahl beim Einbauen (`SP.ui.fit`). | Dock |
| `js/ui/testpanel.js` | Seitenleiste des Testgeländes. | Kern |
| `js/dev.js` | Selbsttest-Läufer, Fingerabdruck, Tonprüfung (U1). Kein anderer Code hängt von ihm ab. | Kern |
| `js/tests/<thema>.js` (U1) | Selbsttests eines Themas; melden sich an. | wie das Thema |
| `js/main.js` | Start: Fehlerleiste, `load`, `init`, Grundparameter der Adresszeile. | Kern |
| `css/werkstatt.css` | Stile der Werkstatt-Blätter und des Schießstands, nach `style.css` geladen. | Dock |
| `css/kacheln.css` | Kacheln für Waffen, Geräte, Rezepte: fester Platz für jedes Zeichen. Geprüft in `js/tests/kacheln.js`. | Dock |
| `css/style.css` | Alle übrigen Stile in nummerierten Abschnitten (1 Variablen, 2 Grundelemente, 3 Menü, 4 Panels, 5 Hangar, 6 Werkstatt, 7 Spiel/HUD, 8 Testgelände). | je Abschnitt (5.5) |
| `tools/` | Prüfskripte, `tools/qm/`, `tools/balance/`. Gehört nicht zur gehosteten Seite. | Kern; `tools/balance`: Balancing |

Keine Datei soll über etwa 400 Zeilen wachsen. Wird eine größer, teilt der Besitzer sie nicht selbst, sondern meldet es (Rückfrage an den Architekten); ein neues Thema bekommt von vornherein eine eigene Datei.

### 2.3 Schichten und Abhängigkeiten

```
core → data → model → audio, gfx → game → ui → dev, tests, main
```

- `data/*`: nur Werte und Texte. Keine Funktionen außer reinen Formeln zu den Werten daneben. Kein Zugriff auf `SP.save`, DOM oder Canvas.
- `model/*`: kein DOM, kein Canvas, kein `SP.game`, kein `SP.ui`, kein `SP.audio`. Ohne Bildschirm prüfbar.
- `audio.js`: Ausgabe ohne Rückwirkung. Engine und UI rufen `SP.audio.*` direkt auf.
- `gfx/*`: zeichnet, entscheidet nichts. `shapes.js`, `textures.js` und `shots.js` kennen weder Engine noch DOM-Elemente der Seite. Die übrigen lesen den Missionszustand, ändern aber nur ihre eigenen Effektfelder.
- `game/*`: darf `model` lesen, `SP.act` aufrufen, `gfx`/`fx`/`audio` benutzen. Kein `document`, außer der Eingabe an der Leinwand in `core.js`. Kennt `SP.ui` nicht (Übergangsreste: 2.9).
- `ui/*`: darf `model` lesen, `SP.act` und die Befehle von `SP.game` aufrufen, `gfx.draw*` für Vorschauen und `SP.audio.play` benutzen. Liest nie `SP.game.S` (Ausnahme bis R4: `hud.js`).
- `dev.js`, `tests/*`: dürfen alles; kein anderer Code hängt von ihnen ab. Jede Datei darf sich bei `SP.dev` anmelden (2.11), denn die Listen liegen in `core.js`.

### 2.4 Wo Spielwerte stehen

- Jede Zahl, die den Spielverlauf beeinflusst, steht in `js/data/*`. Was davon noch in der Engine steht, nennt 3.3 (R5).
- Rein optische Zahlen stehen in der jeweiligen `gfx`-Datei bzw. in `audio.js` oben in einem benannten Block.
- Farben der Waffen stehen am Waffeneintrag: `color: ['#Haupt', '#Kern', '#Glut']`.
- Texte, die der Spieler liest, stehen bei den Daten oder in `ui/*`. `model` und `game` melden Schlüsselwörter (2.5). Ausnahme: Einblendungen im Spielfeld.
- Der Spielname steht nur in `SP.META.name` und gleichlautend im `<title>` von `index.html` (Selbsttest); Schriftzug und Name der Exportdatei folgen daraus. Dateiköpfe nennen ihn nicht.

### 2.5 Wer den Spielstand ändern darf

- **Nur `js/model/*` schreibt in `SP.save`.** UI, Engine, HUD und Ton lesen ihn höchstens.
- Jede Änderung von außen läuft über eine Handlung in `SP.act`. Eine Handlung prüft alle Voraussetzungen, ändert erst dann, speichert und meldet. Bezahlen und Herstellen sind **eine** Handlung.
- Rückgabe immer `{ ok: true, … }` oder `{ ok: false, why: '<schlüsselwort>' }` (`credits`, `locked`, `full`, `none`, `level`, `nofusion`, `max`, …). Den deutschen Hinweis und den Klang wählt die UI.
- `SP.commit()` = speichern + Ereignis `save`. Nur Handlungen rufen es auf (über `SP.actHelp.done`).
- Bausteine ohne Credits und ohne Speichern (`merge`, `fuse`, …) bleiben in den Modell-Dateien; Selbsttest und Handlungen benutzen sie.
- Entwicklermodus: `SP.saveReadonly = true` verhindert das Speichern.

### 2.6 Wie UI und Engine miteinander reden

- **UI → Engine:** ausschließlich Befehle auf `SP.game` (`start`, `stop`, `setPaused`, `skill`, `toggleWeapon`, `grant`, `simulate`, Lesefunktionen `weapons`, `stats`, Testgelände-Funktionen).
- **Engine → UI (Ziel, R4):** ausschließlich Ereignisse über `SP.emit`: `start`, `pause`, `weapons`, `hud` (höchstens 10-mal je Sekunde, ein wiederverwendetes Objekt), `end`; dazu `save` aus `SP.commit`. Heute ruft die Engine noch `SP.ui.onPause/onMissionEnd/onWeapons` und `sys.hud`/`sys.weaponButtons` (2.9).
- Die Bildschleife: `game/core.js` ruft je Bild `update(dt)` (Simulation, dann `fx.update(dt)`), danach `gfx.render()`. Im Zeitraffer wird nur `update` gerechnet, der Ton ist stumm.
- **Schritte der Simulation** in fester Folge: `updateWaves`, `updateTerrain`, `updateDropTimer`, `bossCheck`, (Pilot), `updatePlayer`, `updateBlasts`, `updateShots`, `updateEnemies`, `updateEnemyShots`, `updateDrops`. Die Reihenfolge bestimmt die Folge der Zufallszahlen. Ein neuer Schritt (z. B. `updateStatus`, `updateElites`) wird in `game/core.js` mit **einer Zeile** eingehängt; der Auftrag nennt die Stelle.

### 2.7 Zufall, Effekte, Ton

- Die Simulation benutzt `SP.rng()` bzw. `SP.util.rand`; Effekte, Zeichnen und Ton benutzen eigenen Zufall. Mit `?seed=` ist ein Zeitraffer-Lauf wiederholbar. (`?seed=` setzt derzeit auch `Math.random`, weil `rollWeaponDrop` es noch benutzt – R5.)
- Effekte und Ton beeinflussen nie die Simulation. Einzige erlaubte Rückwirkung: Treffer-Stopp (`fx.stop`) und Zeitlupe beim Boss-Tod (`fx.zeitlupe`) in der Bildschleife (`fx.frameDt`), nie im Zeitraffer.
- Effekte entstehen nur über Funktionen von `SP.fx`. In `game/*` kommt je Effekt höchstens **eine Zeile** dazu.
- `fx` hat feste Obergrenzen je Art und Qualitätsstufe und wiederverwendet seine Objekte.
- In der Bildschleife: keine `filter`/`map`/`sort`-Aufrufe, die Listen erzeugen; kein `shadowBlur`, kein `ctx.filter`; Farbverläufe und Texturen vorab erzeugen.

### 2.8 Erweitern

Grundsatz: **Ein einzelner neuer Eintrag ist eine Datenzeile am Ende seines Blocks. Eine neue Gruppe von Einträgen ist eine neue Datei, die sich in die Tabellen einträgt (2.11).** Bestehende Zeilen werden dabei nicht umsortiert.

- **Neuer Waffenbaustein:** Eintrag in `data/weapons.js`, ID **hinten** an `BASE_ORDER`, bei kombinierbarer Eigenschaft ein Eintrag in `TRAITS`. Aussehen in `gfx/shots.js`, Flugverhalten in `game/combat.js`, Schussklang in `audio.shot`.
- **Neuer Effekt:** eine Funktion in der `fx-<thema>.js` der eigenen Bahn, aufgerufen aus der Simulation mit einer Zeile; Obergrenze und Qualitätsstufe beachten.
- **Neuer Klang:** beim Sound-Agenten bestellen (Bericht); Aufruf `SP.audio.play(name)`.
- **Neues Schiff:** Eintrag in `data/ships.js` (Reihenfolge = Preis aufsteigend), Silhouette im Block Schiffe von `gfx/shapes.js`. Neuer Skill: Parameter am Schiff, Verhalten als Eintrag in `game.SKILLS`.
- **Neuer Gegner:** Eintrag in `data/world.js`, Silhouette im Block Gegner, Bewegung als Eintrag in `game.AI`, Feuer in `game.FIRE`, besondere Zeichnung in `gfx.ENEMY_DRAW`. **Neuer Boss:** Eintrag in `data/world.js`, Silhouette, Verhalten in `game.BOSS_AI`; die Bosse der Missionen 7–10 kommen als Gruppe in `js/game/bosses2.js`. **Neues Level:** Eintrag am Ende von `data/levels.js`.
- **Neue Ansicht:** `SP.ui.views.<name>` und `SP.ui.actions.<name>` in einer eigenen Datei unter `js/ui/`, eigener CSS-Abschnitt.
- **Neue Handlung:** in der Modell-Datei des Themas: `SP.act.<name> = function …`, Abschluss über `SP.actHelp`.
- **Spielstand erweitern:** ein Abschnitt über `SP.savePart` in der Modell-Datei des Themas (2.11). Die Versionsnummer `v` wird nicht mehr erhöht; wer alte Daten umrechnen muss, erkennt den Fall am Fehlen seines Felds oder führt in seinem Abschnitt einen eigenen Zähler (Vorbild: `eco`). IDs, die in Spielständen stehen, werden nie umbenannt; falls doch nötig, über eine Ersatztabelle.
- **Neuer Selbsttest, Entwicklerparameter, Fingerabdruck-Teil:** Anmeldung nach 2.11.

### 2.9 Übergangsreste (bis R4 bzw. R6)

- `js/ui/hud.js` trägt `hud` und `weaponButtons` in `SP.game.sys` ein und liest `SP.game.S`; die Engine ruft `SP.ui.onPause/onMissionEnd/onWeapons`. `SP.drawShip`, `SP.drawWeaponIcon`, `SP.drawUpIcon` sind Verweise auf `SP.gfx.*`.
- `S.texts`, `S.shake`, `S.banner` liegen am Missionszustand; `game/*` setzt `S.shake` und `S.banner` direkt.
- `G.isPaused` braucht `tools/qm/qm_ui.js`.
- Neuer Code benutzt die Zielform (`SP.gfx.*`, Ereignisse, `fx.*`), auch wo die Reste noch stehen.

### 2.10 Stil

Strikter Modus, je Datei eine umschließende Funktion, Kommentare deutsch. Kopfkommentar je Datei: ein Satz zur Verantwortung, ohne Spielnamen. HTML aus Daten wird über `esc()` maskiert. Bestehende Funktionen werden nicht umsortiert oder neu eingerückt; neue Funktionen stehen am Ende ihres Abschnitts.

### 2.11 Anmeldepunkte

Über diese Tabellen und Listen kommt Neues ins Spiel, ohne dass eine gemeinsame Datei geändert wird. Angemeldet wird beim Laden der eigenen Datei.

| Anmeldepunkt | Form | angelegt in | Stand |
|---|---|---|---|
| Ansicht, Oberflächen-Aktion | `SP.ui.views.<name> = function () { return html; }` (optional `.after(wurzel)`), `SP.ui.actions.<name> = function (arg, el) {}` | `ui/shell.js` | vorhanden |
| Handlung | `SP.act.<name> = function (…) { … return SP.actHelp.done(extra) / .no(why) / .buy(preis, aendern, extra); }` | `model/actions.js` | Helfer mit U2 |
| Abschnitt des Spielstands | `SP.savePart('<name>', { fresh: function (s) {}, read: function (s, roh) {} })` – `fresh` setzt die Vorgabewerte, `read` übernimmt und prüft fremde Daten und rechnet alte um | `model/save.js` | U2 |
| Selbsttest | `SP.dev.test('<datei>', '<gruppe>', function (t) { t.ok(name, bedingung); … })` – jede Gruppe beginnt mit einem frischen Spielstand | `core.js` (Liste), `dev.js` (Läufer) | U1 |
| Entwicklerparameter | `SP.dev.param('<name>', { doc, schreibt, wann: 'vor' \| 'nach', run: function (wert, q) {} })` – `schreibt: true` schaltet das Speichern ab; `vor`/`nach` dem Öffnen der Ansicht bzw. dem Missionsstart | ebenso | U1 |
| Fingerabdruck-Teil | `SP.dev.fp('<name>', function () { return daten; })` – wird nach Namen sortiert hinten angefügt | ebenso | U1 |
| Bewegung, Feuer, Zusatzzeichnung eines Gegners | `SP.game.AI.<art>`, `SP.game.FIRE.<art>`, `SP.gfx.ENEMY_DRAW.<typ>` | `game/enemies.js`, `gfx/enemies.js` | `AI` vorhanden, Rest U6 |
| Boss, Zwischengegner | `SP.game.BOSS_AI.<id>`, `SP.game.ELITE_AI.<id>` | `game/bosses.js`, `game/elites.js` | vorhanden / G4 |
| Skill | `SP.game.SKILLS.<id> = { use(S), tick?(S, dt), invulnerable?, phased?, noHeat?, fireBoost?, speedBoost? }` | `game/skills.js` | U5 |
| Silhouette | `SP.gfx.SHAPES.<id>` | `gfx/shapes.js` | vorhanden |
| Effekt | `SP.fx.<name> = function …`, gebaut aus `SP.fx.core.*` | `gfx/fx.js` | Kern öffentlich mit U7 |
| Datentabellen | `SP.ENEMIES`, `SP.BOSSES`, `SP.SHIPS`, `SP.MODULES`, `SP.ITEMS`, … : neue Gruppe = neue Datei unter `js/data/`, die die Tabelle anlegt oder ergänzt | `js/data/*` | vorhanden |

Reihenfolge-empfindlich sind `MODULES`, `BASE_ORDER`, `SHIPS` und `LEVELS` (1.3): dort nur hinten ergänzen bzw. die Ladereihenfolge der Dateien beachten.

### 2.12 Leistung

Gemessen wird mit `tools/leistung/messen.ps1` (Edge, Handybild, gedrosselt; zwei Stände abwechselnd, `MESS.stocken` sucht Aussetzer) und `tools/leistung/firefox.ps1`. Firefox zeichnet die 2D-Leinwand auch auf dem PC meist mit dem Prozessor: Dort kostet jede große Fläche Zeit, ein einziger Zug über das ganze Bild 15–20 ms. Was dort flüssig läuft, läuft überall.

- **Alles im Flug geht in die Leuchtschicht.** `js/gfx/leucht.js` zeichnet mit WebGL in eine eigene Leinwand über dem Spielfeld; `#cv` darunter bleibt leer. `render.js` holt sich zu Beginn einen Zeichenstift, `c = gfx.leucht.stift(ctx)`, und reicht ihn weiter. Ohne WebGL gibt `stift` einfach `c` zurück: jede Zeichnung muss mit beiden laufen (Prüfung: `firefox.ps1 -prefs "user_pref('webgl.disabled',true);"`). Neue Effekte benutzen `FX.part/ring/smoke/glow`.
- **Erlaubt im Flug:** Pfade (`moveTo` bis `bezierCurveTo`, `arc`, `ellipse`, `rect`, `roundRect`), `fill`, `stroke`, `setLineDash`, `fillRect`, `drawImage`, Text, `save`/`restore`, `translate`/`rotate`/`scale`, `globalAlpha`, die Mischarten `source-over` und `lighter`, einfarbige Stile. Dazu `FX.glow(c, x, y, r, farbe, a)` für weiches Licht.
- **Nicht im Flug:** Verläufe, `clip`, `shadowBlur`, `filter`, andere Mischarten, Flächen mit Loch. Sie erscheinen richtig, laufen aber über einen langsamen Rückfall (`js/gfx/stift-ersatz.js`); mit `?dev=1` nennt die Konsole die Fundstelle, der Selbsttest (Gruppe Z) schlägt fehl. Stattdessen einmal in ein Zwischenbild zeichnen und dieses setzen:

```js
let bild = null;                                   // einmal je Farbe oder Welt, nie je Bild
function sonne() {
  if (bild) return bild;
  bild = document.createElement('canvas'); bild.width = bild.height = 256;
  const x = bild.getContext('2d'), v = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  v.addColorStop(0, '#ffd27a'); v.addColorStop(1, 'rgba(255,120,40,0)');
  x.fillStyle = v; x.fillRect(0, 0, 256, 256);
  return bild;
}
c.globalAlpha = 0.8; c.drawImage(sonne(), px - 90, py - 90, 180, 180);   // im Flug: nur setzen, drehen, strecken, blenden
```

  Das Bild danach nicht mehr verändern (es liegt im Atlas), höchstens etwa 1000 Bildpunkte je Seite. Wandernde Verläufe: das Bild verschieben. Pulsieren: `globalAlpha`. Gegnerteile: `gfx.art.part`. Große neue Bilder in `gfx.vorrat` anmelden.
- Im Flug auf der 2D-Leinwand: kein `shadowBlur`, kein `filter`, kein Verlauf je Bild, kein `drawImage` oder `fillRect` über das ganze Bild, nie `getImageData`.
- Feste Gestalten kommen aus Zwischenbildern (`gfx.art.part` / `art.put`), gezeichnet in der Größe, in der sie erscheinen. In der Leuchtschicht liegen sie in einem gemeinsamen Bildatlas; ein Bild, das sich ändert, muss neu geladen werden und kostet Zeit. Was erst mitten im Flug gebraucht wird, meldet `gfx.vorrat` vorher an, sonst stockt das Spiel beim ersten Auftritt.
- Die Reihenfolge der Aufrufe ist die Reihenfolge im Bild. Eigene Effekte stehen vor `clearHull` (render.js), das Licht über dem eigenen Schiff abdunkelt und es noch einmal zeichnet; danach kommen große Schadenszahlen, Ankündigungen und Gegnergeschosse.
- Lesbarkeit im eigenen Feuer: Alles ab dem Schiff (`gfx.leucht.vorn()`) wird nach dem Bloom noch einmal aus demselben Puffer gezeichnet, ohne WebGL läuft der Bloom schon vorher; Gegnergeschosse kann er so nicht überstrahlen. Eigenes Leuchten ist gedeckelt (`gfx.leucht.deckeln`, `SP.GLANZ.deckel`), Bloom ebenso (`bloomdeckel`), und die weißen Kerne vieler Strahlen nehmen die Waffenfarbe an (`kern`). Neue eigene Effekte gehören zwischen `deckeln(true)` und `deckeln(false)`, reine Ansagen des Geländes in `gfx.drawAnsagen` (`terrain.js`). Messung `tools/groesse/lesbar.html`, Prüfung `js/tests/lesbar.js`. Stellschrauben: `SP.GLANZ` in `js/data/size.js`, Messung: `tools/groesse/glanz.js`. Fremde Leinwände (Schießstand, Verschmelzen) leihen sich die Schicht über `gfx.buehne`.
- Gegner unter Beschuss dunkelt `gfx.clearTargets` (`js/gfx/ziel.js`) nach den eigenen Effekten ab und zeichnet sie noch einmal; Stellschrauben `SP.GLANZ.ziel`, Messung `tools/groesse/ziel.html`.
- Effektmenge: `FX.budget` begrenzt Teilchen und leuchtende Fläche je Bild. Bei Andrang verschmelzen nahe Explosionen zu einer größeren, große starten leicht versetzt, ältere klingen schneller aus; die jüngste große behält ihre volle Pracht. Todesarten fragen `FX.budget.voll(r)`.
- Menüs zeichnen nur bei Änderung, nie in einer Dauerschleife.
- Kachelraster mit vielen Einträgen gehen über `SP.ui.raster` (`js/ui/raster.js`): gebaut wird nur, was in der Nähe des Blicks liegt, und die Werkstatt gleicht beim Neuzeichnen ihre Elemente an, statt sie zu ersetzen. Ein Knopf ist nach dem Antippen also noch derselbe. Viele Angebote hintereinander (`SP.quote`, `SP.labBest`) in `SP.amStueck(fn)` fassen. Bedienzeiten misst `messen.ps1 -skript tools/leistung/werkbank.js`, mit `-teile profil` samt Rechenzeitprofil.
- Seitenbaum im Flug nur bei sichtbarer Änderung anfassen (`setz`, `breite`, `klasse` in `js/ui/hud.js`).
- Mengen hängen an `FX.q`; Stufe, Bildpunktzahl und Bildtakt regelt allein `js/gfx/quality.js`. Die Stufe ändert nie das Spiel und nie die Lesbarkeit der Gegnergeschosse. Im Entwicklermodus steht die Messanzeige unten links im Flug.
- Schrift im Flug: Ein neues Zeichen kostet am Handy 1 bis 3 ms. Je Bild entstehen höchstens etwa 2,5 ms lang neue; fehlende stehen so lange in einer anderen vorhandenen Größe da. Neue Schriftgrößen oder Zeichen deshalb in `js/gfx/vorrat.js` anmelden.
- Start eines Flugs: Große Schrift kommt über `gfx.leucht.schriftBereit` in Portionen, Waffensymbole nacheinander. Der `AudioContext` entsteht in der ersten Ruhe nach dem Laden (das Tongerät öffnen dauert 150 bis 400 ms am Stück), die Berührung lässt ihn nur anlaufen.
- Speicher im Flug (Handybild, Dichte 3): Bildatlas 17 MB (voll 34), Bloom 6, Leinwände 11, Zwischenbilder 14, Musik 35 bis 41, JavaScript 15 bis 35.
- Die Bildschleife rechnet Schritte von höchstens 1/60 s und holt bis 0,1 s auf; `update(dt)` darf sich nie auf eine feste Bildrate verlassen.

---

## 3. Aufgaben

### 3.1 Eindeutige Namen

Die Kürzel W1–W7 sind in drei Konzepten vergeben. Ab sofort gelten in Aufträgen, Zweignamen, Commits und Berichten nur diese Namen:

| Name | Quelle | Inhalt | Stand |
|---|---|---|---|
| DOCK-1 … DOCK-7 | `WERKSTATT.md` W1–W7 | 1 Gerüst · 2 Mündungen im Flug · 3 Bedienung · 4 Ausrüstung als Gegenstände · 5 Lager, Händler-Raster, Pilotenleiste · 6 Schussbahnen, Probefeuer · 7 Werkbank, Rezeptbuch | 1 erledigt, 2 und 7 in Arbeit |
| DOCK-4a / DOCK-4b | `WERKSTATT.md` W4, geteilt | a: Daten, Modell, Umwandlung, Selbsttests · b: Oberfläche im Dock, Zeichnung am Schiff, Hangar | 3.4 |
| BAU-1 … BAU-6 | `WAFFEN.md` W1–W6 | 1 Bauplan im Modell · 2 Rezepte · 3 Nutzlast · 4 Schadensarten (= C2, C3) · 5 Wirkungen (in C3) · 6 Superwaffen | BAU-2 teils mit DOCK-7 |
| C1 … C6 | `CRAFTING.md` | Bausteine · Zustände · Mischstoffe · Gegner-Prägungen · Entdeckhilfen · Nachmessung | offen |
| ECO-1 … ECO-5 | `WIRTSCHAFT.md` W1–W5 | 1 Einnahmen, Preise · 2 Wiederholungsfaktor, Kaufkraft-Bericht · 3 Händlerpreise · 4 Ausrüstungswerte · 5 20 Schiffe, Missionen 7–10 | 1 erledigt |
| G1 … G6 | `GEGNER.md` | Formationen · Typen · Klette · Zwischengegner I · Zwischengegner II · Missionen 1–6 | offen |
| S1 … S3 | `SCHIFFE.md` | Daten und Skills · Silhouetten · Hangar | offen |
| M7–M10 | Leveldesign | Missionen 7 bis 10 | Entwurf fehlt |
| ETAPPEN | `SPIELDEFINITION.md` 4, `MISSIONEN.md` 2.1 | Missionen in Etappen | gebaut: `js/model/run.js`, `js/game/stages.js`, `js/ui/station.js` |
| VFX-1 … VFX-10 | `VFX.md` Aufgaben 1–10 | | 1, 2 erledigt |
| UI-A4, UI-A6 | `UIUX.md` | HUD-Rest · Bedienelemente, Lesbarkeit. A1–A3 und A5 sind durch DOCK-1/3/5/7 und S3 ersetzt (`WERKSTATT.md` 7.3). | offen |
| U1 … U7 | diese Datei, 3.2 | Umbauten für Parallelarbeit | offen |
| R4, R5, R6 | diese Datei, 3.3 | Reste des Refactorings | offen |

### 3.2 Umbauten für Parallelarbeit

Für alle U-Aufgaben gilt: Das Verhalten des Spiels ändert sich nicht. **Fingerabdruck und alle Zeitraffer-Titel bleiben gleich** (Standardprüfung `OK` ohne `ABWEICHUNG`), die Zahl der Selbsttest-Prüfungen bleibt gleich, soweit nichts anderes dasteht. Code wird wortgleich verschoben; keine Zahl, kein Text, keine Reihenfolge von Zufallszahlen ändert sich. Je Teilschritt ein Commit. Neue Skriptzeilen nach 5.6. Jede U-Aufgabe hat ihre Dateien für sich: vom Abzweigen bis zum Zusammenführen ändert sie kein anderer Zweig.

Der Aufwand ist gegen die anstehende Arbeit gerechnet: U1 betrifft jede kommende Aufgabe, U2 mindestens acht (Spielstand-Felder und Handlungen für Ausrüstung, Bauplan, Rezepte, Spuren, Etappen, Verkauf), U3 rund fünfzehn (BAU-3, BAU-6, C1–C3, G2–G5, S1, VFX), U4 alle Dock-Aufgaben, U5 S1 und G3, U6 G1–G5, U7 mindestens acht Effekt-Aufgaben aus drei Bahnen. U5–U7 laufen erst unmittelbar vor ihrem ersten Nutzer.

---

#### U1 – Selbsttests, Fingerabdruck und Entwicklerparameter anmeldbar

**Ziel:** Kein Zweig muss mehr `js/main.js` ändern, um eine Prüfung oder einen Adressparameter zu ergänzen.

**Dateien:** `js/core.js` (nur die Listen und die drei Anmeldefunktionen aus 2.11), `js/dev.js`, `js/main.js`, neu `js/tests/*.js`, `index.html` (Skriptzeilen der Tests zwischen `js/dev.js` und `js/main.js`, alphabetisch).

**Inhalt**
1. `SP.dev.test`, `SP.dev.param`, `SP.dev.fp` in `core.js` (sie sammeln nur). Läufer in `dev.js`: vor jeder Gruppe `SP.resetSave()` bei `SP.saveReadonly = true`, nach jeder Gruppe `SP.game.stop()`; Helfer am Objekt `t`: `ok`, `near`, `n` (Bestand), `clear(inv, schiff)`, `noDup`, `press(act, arg)`, `tap(selektor)` – die heutigen Hilfen der Funktion `selftest`. Ersetzt eine Gruppe vorübergehend eine `SP`-Funktion, stellt sie sie selbst wieder her.
2. Die Prüfungen aus `selftest()` wortgleich auf Dateien verteilen, entlang der vorhandenen Abschnittskommentare: `inventar.js` (Verschmelzen, Teilen, Fusion, Upgrades, F2, F5, F6, V4, R, A1), `waffen.js` (S, Z, K), `handlungen.js` (H), `wirtschaft.js` (E), `spielstand.js` (A2, alte Spielstände, Belegung je Schiff), `flug.js` (W, Flug, Knöpfe, M), `dock.js` (D, Platzregel, F3), dazu je eine Datei für Gruppen, die DOCK-7 mitgebracht hat. Wo eine Gruppe heute auf dem Zustand der vorigen aufbaut, bekommt sie die nötige Vorbereitung an den Anfang.
3. `?selftest=1` läuft alle Gruppen in Ladereihenfolge; `?selftest=<datei>` nur die einer Datei. Titel wie bisher: `SELFTEST OK (n Prüfungen) · FP ……`.
4. `fingerprint()` und `audiotest()` wortgleich nach `dev.js`. Angemeldete Fingerabdruck-Teile werden nach Namen sortiert **hinten** angefügt; ohne Anmeldung ist die geprüfte Zeichenkette dieselbe wie heute.
5. `main.js` wertet nach den Grundparametern die angemeldeten Parameter aus (`vor`, dann Ansicht bzw. Missionsstart, dann `nach`); ein Parameter mit `schreibt: true` zählt zu denen, die das Speichern abschalten. `?tab=` wird als erster angemeldeter Parameter umgestellt. Die Grundparameter (`test, ship, mods, co, eq, eqlvl, wcool, ups, sel, credits, view, grant, sim, god, pilot, seed, fx, bloom, boom, bench, fxsim`) bleiben, wo sie sind; der Kopfkommentar beschreibt nur noch sie und verweist für alle weiteren auf `SP.dev.param` (die Beschreibung steht im Feld `doc`).

**Nicht anfassen:** Inhalt der Prüfungen, `tools/*`, alle übrigen Dateien.

**Abnahme:** Standardprüfung `OK` ohne `ABWEICHUNG`; `?selftest=1` meldet dieselbe Zahl Prüfungen und denselben Fingerabdruck wie vor der Aufgabe; `?selftest=<datei>` meldet für **jede** Testdatei einzeln `OK`, die Summe der Einzelzahlen ist die Gesamtzahl; `?audiotest=1` `AUDIOTEST OK`; `?view=werkstatt&tab=haendler` wie vorher; in `js/main.js` steht keine Prüfung mehr (`ok(` kommt nicht vor), die Datei hat höchstens 130 Zeilen; auch über `file://` (`pruefen.ps1 -file`).

**Abhängigkeiten:** DOCK-2 und DOCK-7 sind in `main`. Gleichzeitig erlaubt: U2, U4.

---

#### U2 – Anmeldepunkte im Modell, Schiffswerte getrennt

**Ziel:** Neue Spielstand-Felder, Handlungen und Schiffsregeln entstehen in der Datei ihres Themas.

**Dateien:** `js/model/save.js`, `js/model/actions.js`, `js/model/stats.js`, neu `js/model/ship.js`, `index.html` (eine Zeile vor `js/model/stats.js`), `tools/qm/qm_api.html` (dieselbe Zeile).

**Inhalt**
1. `SP.savePart(name, { fresh, read })` in `save.js`: `fresh()` ruft nach dem Grundbestand jedes `fresh(s)` auf, `normalize()` nach dem Grundbestand und **vor** `fixSlots`/`fitSlots` jedes `read(s, roh)`, beides in Anmeldereihenfolge. Als Nachweis ziehen `bloom`, `volFx`, `volMu` wortgleich in einen Abschnitt `einstellungen` um (in `save.js` selbst). Kommentar an `v`: wird nicht mehr erhöht (2.8).
2. `SP.actHelp = { done, no, buy }` in `actions.js` (die vorhandenen Helfer, unverändert).
3. `attrPoints`, `attrAmp`, `shipStats` wortgleich nach `ship.js`. Dazu `SP.wcoolOf(shipId)` (liefert die Liste der Kühlerstufen je Platz); `shipLoadout` in `stats.js` benutzt sie statt des direkten Zugriffs auf `ships[id].wcool`. Die Lesestellen in `js/ui/*` bleiben (DOCK-4b ersetzt sie).

**Nicht anfassen:** `js/ui/*`, `js/game/*`, `js/main.js`, Format des Spielstands, Namen und Signaturen bestehender `SP.*`-Funktionen.

**Abnahme:** Standardprüfung `OK` ohne `ABWEICHUNG`, Fingerabdruck gleich; die vorhandenen Prüfungen zu alten und fremden Spielständen, zu `setVolume`/`setBloom` und zu Export/Import bestehen unverändert; `tools/qm/qmrun.ps1 … qm_api.html?m=logic` liefert dieselbe Ausgabe wie vorher; in `js/model/stats.js` kommt `shipStats = ` nicht mehr vor, in `js/model/ship.js` kein `buildWeapon`. Im Bericht: ein Beispielabschnitt mit `SP.savePart` (in der Konsole angemeldet) erscheint in `SP.exportSave()` und übersteht `SP.importSave`.

**Abhängigkeiten:** DOCK-2 und DOCK-7 sind in `main`. Gleichzeitig erlaubt: U1, U4. Neue Selbsttests schreibt diese Aufgabe nicht (U1 hält `js/main.js`).

---

#### U3 – Engine teilen

**Ziel:** Waffen, Schiffe/Skills, Drops und Prüfhilfen liegen in getrennten Dateien.

**Dateien:** `js/game/combat.js`, `js/game/core.js`, neu `js/game/player.js`, `skills.js`, `drops.js`, `pilot.js`, `fxdemo.js`, `index.html` (fünf Zeilen hinter `js/game/combat.js` bzw. am Ende des `game`-Blocks).

**Inhalt** (wortgleich; dateiübergreifend Gebrauchtes hängt wie bisher an `SP.game.sys`)
- `combat.js` behält: `dot`, `flushDmg`, `damage`, `kill`, `aimAngle`, `snipeAngle`, `fireAngle`, `steerShot`, `shoot`, `enemyInView`, `fireCharge`, `chargeStep`, `superHit`, `updateBlasts`, `hitEnemy`, `updateBeam`, `clearBullets`, `updateShots`.
- `player.js`: `hurt`, `refreshStats`, `updatePlayer`.
- `skills.js`: `useSkill` (unverändert als `if`-Kette; die Tabelle kommt mit U5).
- `drops.js`: `dropCoins`, `dropPickup`, `applyPickup`, `updateDropTimer`, `updateDrops`.
- `pilot.js`: `PILOTS`, `G.pilot`, `G.pilotSet`, `G.pilotInfo`, `pilotCost`, `pilotStep`. `fxdemo.js`: `G.fxQuality`, `G.fxStats`, `G.fxDemo`, `G.fxBench`.
- `core.js` behält Zustand, Start/Stopp/Pause, `finish`, `update` (Abfolge unverändert), `frame`, Eingabe, `G.simulate`, `G.dev`, Testgelände.

**Nicht anfassen:** alles außerhalb von `js/game/` und der Skriptliste; keine Funktion ändern, auch nicht „nebenbei".

**Abnahme:** Standardprüfung `OK` ohne `ABWEICHUNG`; `?test=test&mods=gewehr,streu&sim=1.6&god=1&seed=1&boom=3:0.12` und `…&bench=300:8` liefern Titel derselben Form wie vorher; keine Datei in `js/game/` über 400 Zeilen; `git log --stat` zeigt für den Verschiebe-Commit etwa gleich viele entfernte wie hinzugefügte Zeilen.

**Abhängigkeiten:** DOCK-2 ist in `main`; kein offener Zweig ändert `js/game/combat.js` oder `core.js`.

---

#### U4 – Werkstatt teilen

**Ziel:** Rahmen, Lager, Händler und Ziehen-und-Ablegen der Werkstatt sind getrennt bearbeitbar.

**Dateien:** `js/ui/workshop.js`, neu `js/ui/lager.js`, `js/ui/haendler.js`, `js/ui/drag.js`, `index.html` (drei Zeilen hinter `js/ui/workshop.js`).

**Inhalt** (wortgleich)
- `workshop.js` behält: `mode`, Auswahl (`tidySel`, `armed`, `reselect`), `detailHtml`, `statsHtml`, `wcoolRow`, `weaponLine`, `heatText`, `energyNeed`, `energyText`, `SP.ui.views.werkstatt`, Reiter (`SP.ui.wsTab`), die Auswahl-Aktionen.
- `lager.js`: `lagerHtml`, `tname`, `tname0`, `icon`, `drawIcons` und der Icon-Vorrat.
- `haendler.js`: `haendlerHtml` und die Kauf- und Verkaufs-Aktionen.
- `drag.js`: `onDrop`, `dragStart`, `dragMove`, `dropAt`, `dragEnd`, `initDrag`, `mergeKeys`, `addUp`, `fused`.
- Was mehrere dieser Dateien brauchen, hängt an `SP.ui.h` bzw. an einem Objekt `SP.ui.ws` (Auswahlzustand lesen/setzen). `js/ui/bench.js` und `js/ui/dock.js` bleiben, wie sie sind.

**Nicht anfassen:** `css/`, `js/model/*`, `data-act`-Namen und `data-arg`-Formate, Aussehen, Texte.

**Abnahme:** Standardprüfung `OK` ohne `ABWEICHUNG`; `tools/qm/qmgame.ps1` mit den Modi `werk`, `werk2` wie vorher; Bilder von `?view=werkstatt&credits=5000&ups=4&ship=corsair&mods=lader,laser,streu:2,gewehr` mit `&tab=lager`, `&tab=werkbank`, `&tab=haendler`, `&sel=s|0`, `&sel=u|rate` bei 520×900 und 1200×800 ohne sichtbaren Unterschied; keine Datei in `js/ui/` über 300 Zeilen (falls `workshop.js` darüber bleibt: im Bericht begründen).

**Abhängigkeiten:** DOCK-2 und DOCK-7 sind in `main`. Gleichzeitig erlaubt: U1, U2.

---

#### U5 – Skills als Tabelle

**Ziel:** Ein neuer Skill ist ein Eintrag; keine Skill-Kennung steht mehr in einer Bedingung.

**Dateien:** `js/game/skills.js`, `js/game/player.js`, `js/game/enemies.js` (nur die Abfragen `p.skill === …`), `js/game/pilot.js` (eine Abfrage), `js/gfx/render.js` (zwei Abfragen), `js/data/ships.js` (Dauer und Faktoren an `SHIPS[id].skill`).

**Inhalt:** `SP.game.SKILLS[id]` nach 2.11; der laufende Skill trägt Schalter (`invulnerable`, `phased`, `noHeat`, `fireBoost`, `speedBoost`, `bigShield`), und alle Stellen fragen nur noch die Schalter ab. Zahlen unverändert.

**Abnahme:** Standardprüfung `OK` ohne `ABWEICHUNG` (ändert sich der Fingerabdruck, weil Skill-Parameter in die Schiffsdaten wandern: neue Felder im Bericht auflisten); `?test=0&ship=<aegis|phantom|corsair>&sim=120&pilot=2&seed=1` vor und nach der Aufgabe mit gleichem Titel; in `js/game/*` und `js/gfx/*` kommen `'schild'`, `'phase'`, `'overcharge'` nur noch in `skills.js` vor.

**Abhängigkeiten:** U3. Unmittelbar vor S1.

---

#### U6 – Gegnerverhalten vollständig in Tabellen

**Ziel:** Ein neuer Gegnertyp ändert `updateEnemies` nicht.

**Dateien:** `js/game/enemies.js`, `js/gfx/enemies.js` (nur: `enemyDraw` als `SP.gfx.ENEMY_DRAW` veröffentlichen).

**Inhalt:** Die vier alten Bewegungsarten ziehen als Einträge nach `SP.game.AI`; das Feuern wird als `SP.game.FIRE[art]` von der Bewegung getrennt; der Wellenaufbau aus `G.start` steht als `buildQueue(L)` in `enemies.js`. Die Folge der `SP.rng`-Aufrufe bleibt Zug um Zug gleich.

**Abnahme:** Standardprüfung `OK` ohne `ABWEICHUNG` (alle sieben Zeitraffer-Titel gleich); in `updateEnemies` steht keine Bewegungsart und kein Gegnertyp mehr als Zeichenkette.

**Abhängigkeiten:** kein offener Zweig ändert `js/game/enemies.js`. Unmittelbar vor G1.

---

#### U7 – Effekte: Kern und Themen-Dateien

**Ziel:** Jede Bahn fügt Effekte in einer eigenen Datei hinzu.

**Dateien:** `js/gfx/fx.js`, neu `js/gfx/fx-boom.js` (Explosionen, Brand), `js/gfx/fx-hit.js` (Treffer, Krit, Waffenwirkung), `index.html` (zwei Zeilen hinter `js/gfx/fx.js`).

**Inhalt:** `fx.js` behält Zustand, Zufall, Leuchtsprites, die Grundbausteine (`part`, `smoke`, `ring`, `later`, `glowP`, `sparks`, `flames`, `shards`, `embers`, `shake`, `screenFlash`, `N`, `fr`, Farbverläufe), Fortschreiben, Zeichnen, Verwaltung und veröffentlicht die Grundbausteine als `SP.fx.core`. Die Abschnitte „Explosionen", „Brand" und „Treffer, Krit, Waffenwirkung" ziehen wortgleich um und benutzen `SP.fx.core`.

**Abnahme:** Standardprüfung `OK` ohne `ABWEICHUNG`; `?test=test&mods=gewehr,streu&sim=1.6&god=1&seed=1&boom=<art>:0.12` für die Arten `3`, `boss`, `burn`, `hit`, `crit`, `beam`: gleiche `FX {…}`-Zahlen im Titel und Bilder ohne sichtbaren Unterschied; `fx.js` unter 400 Zeilen.

**Abhängigkeiten:** kein offener Zweig ändert `js/gfx/fx.js`. Vor der ersten Welle, in der zwei Bahnen Effekte bauen (Welle 5).

### 3.3 Reste des Refactorings

| Rest | Inhalt | wann |
|---|---|---|
| R4 | Engine sendet `start, pause, weapons, hud, end` über `SP.emit`; `SP.ui.on…` und `sys.hud`/`sys.weaponButtons` entfallen; Testgelände gebündelt unter `SP.game.test`; Verweise `SP.drawShip` usw. entfernen; Grundparameter von `main.js` nach `dev.js`. Dateien: `js/game/core.js`, `js/ui/shell.js`, `hud.js`, `testpanel.js`, `js/dev.js`, `js/main.js`. Abnahme: Standardprüfung ohne `ABWEICHUNG`; `SP.ui` kommt in `js/game/*` und `js/gfx/*` nicht vor, `SP.game.S` nicht in `js/ui/*`. | Welle 11; für die Parallelarbeit nicht nötig |
| R5 | Spielwerte der Engine nach `js/data/*` (`SP.TUNING`, Boss- und Gegnerparameter, `LANCE`, Testgelände-Gegner); tote Einträge an Ort und Stelle entfernen statt `filter`; `rollWeaponDrop` auf `SP.rng`. Skills und Gegner-Tabellen sind als U5 und U6 vorgezogen. | stückweise je Bahn: wer eine Funktion ohnehin umbaut, zieht deren Zahlen in die Daten; kein eigener Durchgang |
| R6 | Ebenen als einzelne Funktionen in `gfx.layers`; Spielfeldgröße aus dem Platz von `#stage`; Nebel-Verläufe einmal je Mission; Geschossaussehen aus Daten (`look`); `fx.shake`/`fx.banner`. Die Teilung von `fx.js` ist als U7 vorgezogen. Dateien: `js/gfx/render.js`, `background.js`, `shots.js`, `textures.js`. Abnahme: Standardprüfung ohne `ABWEICHUNG`, Bilder ohne sichtbaren Unterschied. | Welle 12, vor VFX-6 |

### 3.4 Fahrplan in Wellen

Höchstens drei Aufgaben gleichzeitig. Eine Welle beginnt, wenn die Zweige der vorigen zusammengeführt sind, die dieselben Dateien sperren; wer früher fertig ist, darf die nächste Aufgabe **seiner Bahn** beginnen, sobald deren Sperrliste frei ist. „→" heißt nacheinander im selben Platz. Die Sperrspalte nennt, was vom Abzweigen bis zum Zusammenführen niemand sonst ändert; Tests, Skriptzeilen und Anmeldungen der eigenen Bahn sind immer eingeschlossen. Ab Welle 5 ist der Plan ein Planstand: Die Hauptsitzung prüft vor jedem Start die Sperrspalten gegeneinander.

**Voraussetzung für Welle 0:** DOCK-2 und DOCK-7 sind in `main`, `tools/soll.txt` ist danach von der Hauptsitzung neu geschrieben (5.7).

| Welle | Platz 1 (Dock, dann Schiffe) | Platz 2 (Waffen) | Platz 3 (Gegner, VFX, Sonstiges) |
|---|---|---|---|
| 0 | **U4** Werkstatt teilen – `js/ui/workshop.js`, `lager.js`, `haendler.js`, `drag.js` | **U2** Modell – `js/model/save.js`, `actions.js`, `stats.js`, `ship.js`, `tools/qm/qm_api.html` | **U1** Tests – `js/main.js`, `js/dev.js`, `js/core.js`, `js/tests/*` |
| 1 | **DOCK-3** Bedienung – `js/ui/drag.js`, `workshop.js`, `lager.js`, `dock.js`, CSS Abschnitt 6, `js/tests/dock.js` | **DOCK-4a** Ausrüstung im Modell – `js/data/items.js`, Block Ausrüstung in `js/data/balance.js`, Fassungen in `js/data/ships.js`, `js/model/items.js`, `js/model/ship.js`, `js/tests/ausruestung.js`. **Wird nicht allein zusammengeführt** (siehe unten). | **U3** Engine teilen – `js/game/*` |
| 2 | **DOCK-4b** Ausrüstung im Dock – zweigt vom Zweig DOCK-4a ab, nachdem DOCK-3 in `main` ist: `js/ui/workshop.js`, `lager.js`, `haendler.js`, `drag.js`, `dock.js`, Hangar in `js/ui/views.js`, `js/gfx/shapes.js` (`drawShip`, neu `drawItemIcon`), CSS Abschnitte 5 und 6 | **BAU-1** Bauplan – `js/data/weapons.js`, `js/model/plan.js`, `catalog.js`, `stats.js`, `inventory.js`, `recipes.js`, `js/tests/waffen.js`, `inventar.js` | **U6 → G1** – `js/game/enemies.js`, `js/gfx/enemies.js` (eine Zeile), `js/data/groups.js`, `js/tests/gegner.js` |
| 3 | **DOCK-5** Lager, Händler-Raster, Pilotenleiste – `js/ui/lager.js`, `haendler.js`, `workshop.js`, Hangar in `views.js`, `js/model/items.js`, CSS 5 und 6 | **C1** Bausteine – `js/data/weapons.js`, `js/model/plan.js`, `stats.js`, Grundbestand in `save.js` (Startwaffe), `js/game/combat.js`, `js/gfx/shots.js` | **G2** Typen – `js/data/world.js`, `js/game/enemies.js`, Block Gegner in `js/gfx/shapes.js`, `js/gfx/enemies.js`; Berührungspunkt: eine Zeile in `damage` (`combat.js`) |
| 4 | **DOCK-6** Schussbahnen – `js/model/paths.js`, `js/ui/dock.js`, `workshop.js`, CSS 6 | **BAU-2** (Rest nach DOCK-7) **→ BAU-3** – `js/data/weapons.js`, `js/model/catalog.js`, `plan.js`, `inventory.js`, `recipes.js`, `stats.js`, `js/ui/bench.js`, `js/game/combat.js`, `js/gfx/shots.js`, neu `js/gfx/fx-waffen.js`; Berührungspunkt: Etikett und Knopf im Detailblatt über `SP.ui.h` | **G4** Zwischengegner I – `js/data/elites.js`, `js/game/elites.js`, `js/game/enemies.js`, `js/gfx/textures.js`, `js/gfx/enemies.js`; Berührungspunkte: je eine Zeile in `kill` (`combat.js`) und in `update` (`core.js`) |
| 5 | **U5 → S1** Schiffe und Skills – `js/data/ships.js`, `js/model/ship.js`, `js/game/skills.js`, `player.js`, `js/tests/schiffe.js`; U5 dazu je zwei, drei Zeilen in `js/game/enemies.js`, `pilot.js`, `js/gfx/render.js` | **C2** Zustände – `js/data/damage.js`, `js/data/weapons.js`, `js/game/status.js`, `js/game/combat.js`, neu `js/gfx/status.js`, `js/gfx/fx-status.js`; Berührungspunkte: je eine Zeile in `updateEnemies`, `bossAI`-Aufruf (Tempo-/Feuerfaktor aus `status.js`) und in `gfx.drawEnemies` – **nach** U5 zusammenführen | **U7 → VFX-3** Hintergrund – `js/gfx/fx.js`, `fx-boom.js`, `fx-hit.js`, dann `js/gfx/background.js` |
| 6 | **S2** Silhouetten – Block Schiffe in `js/gfx/shapes.js`, Feld `color` in `js/data/ships.js` | **C3** Mischstoffe, Wirkungen (enthält BAU-5) – `js/data/weapons.js`, `js/model/plan.js`, `js/game/combat.js`, `status.js`, `js/gfx/shots.js`, `fx-waffen.js`; Abprallwinkel als neue Funktion am Ende von `js/game/terrain.js` | **G3** Klette – `js/data/world.js`, `js/game/enemies.js`, `player.js`, `skills.js`, `pilot.js`, Ebene `player` in `js/gfx/render.js`, Block Gegner in `shapes.js`, `js/gfx/enemies.js` |
| 7 | **S3** Hangar für 20 Schiffe – Hangar in `js/ui/views.js`, CSS 5 | **BAU-6** Superwaffen – `js/data/weapons.js`, `js/model/plan.js`, `stats.js`, `js/game/combat.js`, `js/ui/hud.js`, `js/ui/testpanel.js`, `tools/balance/bal.js` | **G5** Zwischengegner II – `js/data/elites.js`, `world.js`, `js/game/elites.js`, `enemies.js`, `player.js` (Sog, eine benannte Stelle), `shapes.js` Block Gegner, `textures.js`, `js/gfx/enemies.js` |
| 8 | **UI-A4** HUD-Rest – `js/ui/hud.js`, CSS 7, `#hud` in `index.html` | **C5** Entdeckhilfen – `js/data/weapons.js`, `js/model/recipes.js`, `inventory.js`, `js/ui/bench.js`, CSS-Abschnitt der Werkbank; Berührungspunkt: eine Zeile in `status.js` (Ereignis „erste Reaktion") | **C4** Prägungen, Klima – `js/data/world.js`, `levels.js`, `js/game/enemies.js`, `js/gfx/enemies.js`, Kampagne in `js/ui/views.js` |
| 9 | **ECO-2 → ECO-3** (Balancing) – `js/model/actions.js` (`missionEnd`), `js/data/balance.js`, Preise in `js/data/weapons.js`, `tools/balance/bal.js` | **VFX-7** Flächen – `js/gfx/textures.js`, `shapes.js` (`drawBody`, `drawShip`), `js/gfx/enemies.js`, `render.js` (Ebene `player`, `bloom`), `fxdemo.js` | **G6** Missionen 1–6 umschreiben – `js/data/levels.js` (nur `waves`) |
| 10 | **ETAPPEN** (erst Konzept, dann Umsetzung) – `js/game/core.js`, `js/data/levels.js` (Struktur), `js/ui/shell.js`, Kampagne in `views.js`, eigener Spielstand-Abschnitt | **VFX-9 → VFX-8** – `js/gfx/enemies.js`, Münzblock in `render.js`, dann `js/gfx/terrain.js`, `textures.js` | **UI-A6** Bedienelemente, Lesbarkeit – CSS alle Abschnitte, `js/ui/testpanel.js`, `workshop.js` |
| 11 | **M7–M10** (Leveldesign) – `js/data/levels.js`, `world.js`, neu `js/game/bosses2.js`, Block Bosse in `shapes.js` | **VFX-10 → VFX-5** – `js/gfx/enemies.js`, `fx-elite.js`, dann `render.js` (Ebenen `player`, `pickups`), `shapes.js` (`drawShip`), `fx-schiff.js`; Berührungspunkte in `player.js`, `drops.js`, `skills.js` | **R4** – `js/game/core.js`, `js/ui/shell.js`, `hud.js`, `testpanel.js`, `js/dev.js`, `js/main.js` |
| 12 | **ECO-5 → C6** (Balancing, Nachmessung) – `js/data/ships.js` (Preise), `levels.js` (Zahlen), `BALANCE.md` | **VFX-4** Boss – `js/gfx/fx-boss.js`, `render.js` (Ebene `post`), `js/gfx/enemies.js`; Berührungspunkte: Merker in `bosses.js`, Boss-Zweig in `kill` | **R6 → VFX-6** – `js/gfx/render.js`, `background.js`, `shots.js`, `textures.js` – erst nach VFX-4 zusammenführen (`render.js`) |

Erläuterungen:
- **Ausrüstung im Dock so früh wie möglich:** DOCK-4 ist geteilt, damit das Modell (4a) schon neben DOCK-3 entsteht. 4a allein ließe den Hangar ohne Zusatzgeräte zurück; deshalb geht 4a nicht nach `main`, sondern DOCK-4b setzt auf dem Zweig von 4a auf, arbeitet `main` (mit DOCK-3) ein und wird als Ganzes zusammengeführt. Frühester Termin: Ende Welle 2. 4a ändert `js/game/*` nicht: Die Engine liest Waffenkühler nur über `SP.shipLoadout`/`SP.wcoolOf` (U2).
- **BAU-1 ändert die Oberfläche nicht:** Ziehen benutzt weiter `SP.act.fusePair`; BAU-1 ändert dessen Inneres.
- **DOCK-6** legt `SP.shotPaths` in `js/model/paths.js` an, nicht in `stats.js` (gehört in Welle 4 der Bahn Waffen).
- **ECO-4** (Werte der Ausrüstung) und das Nachmessen der Schiffe sind Messpunkte, keine Wellenplätze: Das Balancing ändert nach dem Zusammenführen von DOCK-4b bzw. DOCK-5, S1 und BAU-6 nur Zahlen in den Datendateien dieser Aufgaben, **bevor** die nächste Aufgabe derselben Bahn abzweigt.
- **Layouts und Fassungen der 16 neuen Schiffe** übernimmt S1 (`WERKSTATT.md` 4.2, 4.4).
- **Vor dem Start klären** (6.2): G1–G6 brauchen das bestätigte Gegnerkonzept, ETAPPEN die offenen Entscheidungen, M7–M10 einen Entwurf. Fehlt die Bestätigung, rückt in Platz 3 die VFX-Folge vor (U7 → VFX-3 → VFX-9 → VFX-7 → VFX-8).

---

## 4. Zuordnung der Aufgaben aus `VFX.md` und `UIUX.md`

`VFX.md` und `UIUX.md` benennen Funktionen im früheren `js/game.js` und `js/ui.js`. Die Inhalte der Aufgaben gelten weiter; **Dateien und Namen** richten sich nach 2.2 und den folgenden Tabellen. Wo eine Aufgabe „in `js/main.js` (Dev-Parameter, Kopfkommentar)" sagt, ist eine Anmeldung mit `SP.dev.param` gemeint; wo sie „`js/data.js`" sagt, die Datei unter `js/data/`.

### 4.1 `VFX.md`

Reihenfolge und Sperren: 3.4. Für alle VFX-Aufgaben gilt: In `game/*` kommt je Effekt höchstens **eine Zeile** dazu (`SP.fx.<name>(…)`), alles andere steht in `gfx/*`. Die Zeitraffer-Titel ändern sich nie.

| in `VFX.md` | Zielort |
|---|---|
| `FX`, `FX.q`, `FX.cap`, `G.fxQuality`, `updateFx`, `part`, `smoke`, `ring`, `text`, Zeitplan `S.seq` | `gfx/fx.js` (`SP.fx.q`, `SP.fx.quality`, `SP.fx.core.*`, `fx.update`); Zustandsfelder legt `fx.reset()` an |
| `boom`, `explosion`, Brand (`burnI`, `drawBurn`) | `gfx/fx-boom.js` |
| Treffer, Krit, Waffenwirkung, Mündungsfeuer | `gfx/fx-hit.js` |
| Boss-Auftritt, Wracks (`S.wrecks`, `S.bossIn`), Zwischengegner-Stufen (`breakOff`), Schiffszustand, Drops, Skills, `S.decals` | je eine eigene Datei `gfx/fx-boss.js`, `fx-elite.js`, `fx-schiff.js`, `fx-gelaende.js` |
| `G.fxDemo`, `G.fxBench` | `game/fxdemo.js`; die Parameter `boom=`, `fx=`, `bloom=`, `bench=` sind Grundparameter in `main.js` |
| Treffer-Stopp `S.stop` | gesetzt über `fx.stop(sek)`, ausgewertet in `frame` (`game/core.js`); nie in `simulate` |
| `TEX`, `buildTextures`, `buildSprites` | `gfx/textures.js` – der vorhandene Vorrat wird erweitert, nicht neu angelegt |
| `drawBody`, `SP.drawShip`, `poly`, `neon`, `SHAPES` | `gfx/shapes.js` |
| `render` – Hintergrundblock, `buildBg` | `gfx/background.js` |
| `render` – Gegnerblock, `enemyDraw` | `gfx/enemies.js` (`gfx.ENEMY_DRAW`) |
| `render` – Spielerblock, Drop- und Münzblock, Effektschicht, Gegnergeschosse, Wackeln, `bloom`, `resize` | `gfx/render.js` |
| Gelände-Zeichenblock | `gfx/terrain.js` |
| `drawShot`, `drawBeam` | `gfx/shots.js` |
| `kill`, `hitEnemy`, `shoot`, `steerShot`, Geschoss-Schleife | `game/combat.js` |
| `hurt` | `game/player.js`; `applyPickup`, `dropCoins`: `game/drops.js`; `useSkill`: `game/skills.js` |
| `spawnBoss`, `bossAI.*`, `bossPhase` | `game/bosses.js` |
| `G.start`, `frame`, `update` (Abfolge) | `game/core.js` |

### 4.2 `UIUX.md`

A1, A2, A3 und A5 sind durch DOCK-1, DOCK-3, DOCK-5/DOCK-7 und S3 ersetzt (`WERKSTATT.md` 7.3). Es bleiben:

| Aufgabe | arbeitet in |
|---|---|
| UI-A4 HUD-Rest (Balkenbeschriftung, Skill-Name) | `ui/hud.js`, CSS Abschnitt 7, `#hud` in `index.html`, weiche Trennzeichen in Skill-Namen (`data/ships.js`, mit der Bahn Schiffe abstimmen) |
| UI-A6 Bedienelemente, Lesbarkeit, Testgelände | CSS alle Abschnitte, `ui/testpanel.js`, `ui/workshop.js` – läuft allein an der Oberfläche (Welle 10) |
| Einstellung „Effekte: Auto/Hoch/Mittel/Niedrig" (aus `VFX.md`) | Ansicht Spielstand in `ui/views.js`, ruft `SP.fx.quality`; eigenes Feld im Abschnitt `einstellungen` des Spielstands |

---

## 5. Prüfregeln und Parallelarbeit

### 5.1 Grundregel

Jede Aufgabe läuft in einer eigenen Arbeitskopie (`.claude/worktrees/<name>/`) auf einem eigenen Zweig, abgezweigt vom aktuellen `main`. Geprüft wird **in der Arbeitskopie**; der Server liefert sie unter `http://localhost:8080/.claude/worktrees/<name>/` aus, `tools/pruefen.ps1` findet sie selbst. Niemand außer der Hauptsitzung schreibt in `main`.

### 5.2 Standardprüfung (nach jedem Teilschritt und vor jeder Abgabe)

Aufruf in der Arbeitskopie: `powershell -ExecutionPolicy Bypass -File tools\pruefen.ps1`. Der Server muss laufen; antwortet er nicht, melden statt selbst dauerhaft starten. **Maßgeblich für Adressen und Fenstergrößen ist die Liste in `tools/pruefen.ps1`**; sie umfasst:

| Prüfung | erwartet |
|---|---|
| `selbsttest` (`?selftest=1`) | Titel beginnt `SELFTEST OK`; Fingerabdruck wie `soll.txt` |
| `sim-<kennung>`, z. B. `sim-herzwerk` (je Mission ein Zeitraffer mit `seed=1`) | `"over":"win"`; Titel wie `soll.txt` |
| `sim-testgelaende` | Titel beginnt `SIM`, `"ended":false`; Titel wie `soll.txt` |
| `audiotest` | Titel beginnt `AUDIOTEST OK`, `"fehler":0` |
| `hangar`, `werkstatt`, `kampagne`, `spielstand` | Titel = Spielname, keine Fehlerleiste |
| mit `-file`: Selbsttest und Werkstatt über `file://` | wie oben |

Bei jeder Prüfung zusätzlich: Fehlerleiste `#err` leer, keine Zeile mit `Uncaught` oder `SyntaxError` in der Konsole. Schalter: `-merken <name>` und `-vergleichen <name>` legen Titel unter `tools/out/<name>/` ab bzw. vergleichen dagegen; `-sollSchreiben` benutzt **nur die Hauptsitzung** (5.7).

Zusätzlich bei Aufgaben an Modell oder Oberfläche: `tools/qm/qmrun.ps1 … qm_api.html?m=logic` und `tools/qm/qmgame.ps1` mit den Modi aus `QM.md` Abschnitt 6; ihre Ausgabe wird vor und nach der Aufgabe verglichen. Standbilder: `tools/shot.ps1`.

### 5.3 Was „identisch" heißt

- **Fingerabdruck** gleich = Waffenliste, Reihenfolge, Fusionswege, Waffenprofile, Schiffswerte, Gegner, Bosse, Gelände-Regeln, Level und angemeldete Teile sind unverändert. U-Aufgaben, R4, R6, VFX- und UI-Aufgaben ändern ihn nicht.
- **Zeitraffer-Titel** gleich = die Simulation verläuft Bild für Bild gleich. U-, R-, VFX-, UI- und Ton-Aufgaben ändern ihn nie.
- **Bilder** werden mit bloßem Auge verglichen (vorher/nachher nebeneinander); zufällige Effekte zählen nicht.
- Was nicht automatisch prüfbar ist (Ziehen mit dem Finger, Spielgefühl, Klang), nennt der Bericht ausdrücklich als „von Hand geprüft" oder „nicht geprüft".

### 5.4 Zweige, Abgabe, Zusammenführen

**Umsetzer**
- Zweigt von `main` ab, wenn die Aufgabe startet – nicht früher. Zweigname = Aufgabenname aus 3.1. Je Teilschritt ein Commit mit bestandener Standardprüfung.
- Ändert nur die Dateien seiner Sperrliste und die genannten Berührungspunkte. Braucht er eine Änderung außerhalb, meldet er sie im Bericht, statt sie zu machen.
- Berührungspunkte in fremden Dateien liefert er als **eigenen, kleinen Commit** („Berührungspunkt: …").
- Vor der Abgabe: aktuellen `main` einarbeiten (`git merge main`), Konflikte in den eigenen Dateien lösen, Standardprüfung wiederholen. Konflikte in fremden Dateien nicht selbst lösen, sondern melden.
- Der Bericht nennt: Zweig, Commits, Prüfergebnisse, Fingerabdruck, jede `ABWEICHUNG` von `soll.txt` mit Begründung (5.7), was von Hand geprüft wurde, bestellte Klänge und Nachmessungen.

**Hauptsitzung**
- Führt Zweige einzeln und nacheinander zusammen; nach jedem Zusammenführen läuft die Standardprüfung in `main`. Schlägt sie fehl, wird das Zusammenführen zurückgenommen und die Aufgabe geht zurück.
- Reihenfolge bei gleichzeitig fertigen Zweigen: Umbauten (U, R) zuerst; danach Aufgaben, die neue Funktionen anlegen, vor denen, die sie benutzen; Zweige ohne Wertänderung vor Zweigen mit Wertänderung.
- Startet eine Aufgabe erst, wenn kein offener Zweig eine Datei ihrer Sperrliste ändert.
- Schreibt `tools/soll.txt` (5.7) und räumt erledigte Arbeitskopien und Zweige weg.
- `SPIELDEFINITION.md`, `TODO.md` und die Konzeptdateien ändern nur die Hauptsitzung bzw. die zuständige Rolle – nie ein Umsetzer im Aufgabenzweig.

Hinweis: Alle Arbeitskopien teilen sich im sichtbaren Browser denselben `localStorage`. Die Prüfskripte benutzen ein eigenes, leeres Profil; wer von Hand prüft, benutzt Entwicklerparameter (dann wird nicht gespeichert).

### 5.5 Bahnen und Dateibesitz

Jede Datei hat genau einen Besitzer (Spalte „Bahn" in 2.2). In einer Bahn läuft **eine** Aufgabe zur Zeit; verschiedene Bahnen laufen gleichzeitig. Wer eine Datei einer fremden Bahn braucht, benutzt einen Anmeldepunkt (2.11) oder einen Berührungspunkt (5.6) – oder die Aufgabe sperrt die Datei ausdrücklich laut Fahrplan.

| Bahn | besitzt | Aufgaben |
|---|---|---|
| **Dock** | `js/ui/dock.js`, `workshop.js`, `lager.js`, `haendler.js`, `drag.js`; `js/model/items.js`, `paths.js`; `js/data/items.js`; CSS Abschnitt 6; `js/tests/dock.js`, `ausruestung.js`. Bis S1 auch `js/model/ship.js` und die Fassungen in `js/data/ships.js`. | DOCK-3 … DOCK-6 |
| **Waffen** | `js/data/weapons.js`, `damage.js`; `js/model/catalog.js`, `plan.js`, `recipes.js`, `inventory.js`, `stats.js`; `js/game/combat.js`, `status.js`; `js/gfx/shots.js`, `status.js`, `fx-waffen.js`, `fx-status.js`; `js/ui/bench.js` mit eigenem CSS-Abschnitt; `js/tests/waffen.js`, `inventar.js`, `werkbank.js` | BAU-1 … BAU-6, C1–C3, C5 |
| **Gegner** | `js/data/world.js`, `groups.js`, `elites.js`, `levels.js`; `js/game/enemies.js`, `bosses.js`, `bosses2.js`, `elites.js`, `terrain.js`; `js/gfx/enemies.js`; Blöcke Gegner und Bosse in `js/gfx/shapes.js`; Kampagne in `js/ui/views.js`; `js/tests/gegner.js` | U6, G1–G6, C4, M7–M10 |
| **Schiffe** | `js/data/ships.js`; `js/model/ship.js` (ab S1); `js/game/player.js`, `skills.js`; Block Schiffe in `js/gfx/shapes.js`; Hangar in `js/ui/views.js`, CSS Abschnitt 5; `js/tests/schiffe.js`, `flug.js` | U5, S1–S3 |
| **VFX** | `js/gfx/fx.js`, `fx-boom.js`, `fx-hit.js`, `fx-boss.js`, `fx-elite.js`, `fx-schiff.js`, `fx-gelaende.js`, `render.js`, `background.js`, `textures.js`, `terrain.js` | U7, VFX-3 … VFX-10, R6 |
| **Balancing** | Zahlen in allen `js/data/*` (nur an Messpunkten, 3.4), `js/data/balance.js`, `js/game/drops.js`, `tools/balance/*`, `BALANCE.md`, `js/tests/wirtschaft.js` | ECO-2 … ECO-5, C6 |
| **Sound** | `js/audio.js`, `js/audio/*`, `tools/musik*` | Bestellungen aus den Berichten |
| **Kern** | `js/core.js`, `js/main.js`, `js/dev.js`, `js/model/save.js`, `actions.js`, `js/game/core.js`, `pilot.js`, `fxdemo.js`, `js/ui/shell.js`, `hud.js`, `testpanel.js`, Spielstand-Ansicht in `views.js`, CSS Abschnitte 1–4, 7, 8, `index.html` außerhalb der Skriptliste, `tools/*`, `js/tests/handlungen.js`, `spielstand.js` | U1–U4, R4, ETAPPEN, UI-A4, UI-A6; sonst nur auf Auftrag der Hauptsitzung |

Regeln zum Besitz:
- **Neues Thema, neue Datei.** `js/data/balance.js`, `js/model/actions.js`, `js/model/save.js`, `js/game/core.js`, `js/ui/shell.js` und `js/main.js` bekommen keine neuen Themenblöcke; dafür gibt es die Anmeldepunkte.
- **Dateien mit Blöcken** (`js/gfx/shapes.js`, `js/ui/views.js`, `css/style.css`): Jeder Block hat einen Besitzer. Neue Einträge und Regeln kommen ans **Ende des eigenen Blocks**; zwischen zwei Blöcken bleibt mindestens eine unveränderte Zeile (Kommentarzeile), damit Git Einfügungen verschiedener Bahnen getrennt hält.
- **Selbsttests** stehen in der Testdatei der Bahn, deren Regel sie prüfen. Eine neue Testdatei entsteht nur mit einem neuen Thema.
- **Balancing** ändert Zahlen in fremden Datendateien nur an den Messpunkten des Fahrplans, nie während dort ein Zweig offen ist.

### 5.6 Erlaubte Berührungspunkte

Was eine Aufgabe außerhalb ihrer Sperrliste ändern darf – und nur so:

| Berührungspunkt | Regel |
|---|---|
| Skriptliste in `index.html` | Eine Zeile je neuer Datei, **hinter der letzten Datei desselben Ordners** (Tests: alphabetisch zwischen `js/dev.js` und `js/main.js`). Wer eine Datei unter `js/core.js`, `js/data/` oder `js/model/` anlegt, trägt dieselbe Zeile in `tools/qm/qm_api.html` ein. Sonst nichts an `index.html`. |
| Aufruf in fremder Engine- oder Zeichendatei | Höchstens **eine Zeile je Aufgabe und Datei** (Aufruf einer eigenen Funktion, z. B. `sys.eliteKill(e)` in `kill`, `SP.fx.<name>(…)`, ein neuer Schritt in `update`). Der Auftrag nennt Funktion und Stelle; geliefert als eigener Commit. Braucht es mehr als eine Zeile, fehlt ein Anmeldepunkt: melden. |
| Neue Funktion am Ende einer fremden Datei | Nur wenn der Fahrplan sie nennt (z. B. Abprallwinkel in `js/game/terrain.js`). |
| Gemeinsame HTML-Helfer | Über `SP.ui.h` benutzen; ein neuer Helfer steht in der eigenen Datei und trägt sich dort ein. |
| CSS | Nur der eigene Abschnitt; eine neue Ansicht bekommt einen neuen Abschnitt am Dateiende mit nächster Nummer. Variablen in Abschnitt 1 ergänzt nur die Bahn Kern (im Bericht bestellen). |
| Klänge | Nicht selbst bauen: Liste im Bericht, der Sound-Agent ergänzt `js/audio.js`. Bis dahin ein vorhandener Klang. |
| Entwicklerparameter, Selbsttests, Fingerabdruck | Anmeldung in der eigenen Datei (2.11); `js/main.js` und `js/dev.js` bleiben unberührt. |
| Konflikt beim Zusammenführen an einer Liste (zwei Zweige fügen an derselben Stelle Zeilen ein) | Löst die Hauptsitzung: beide Zeilen behalten. |

### 5.7 Sollwerte (`tools/soll.txt`)

- **Kein Aufgabenzweig ändert `tools/soll.txt`.** Damit entsteht an dieser Datei nie ein Konflikt.
- Ändert eine Aufgabe Spielwerte, Gegner, Level oder das Feuern mit Absicht, meldet `pruefen.ps1` im Zweig `ABWEICHUNG`. Das ist dann erwartet. Der Umsetzer hält seine Werte mit `pruefen.ps1 -merken abgabe` fest (nach dem Einarbeiten von `main`), prüft mit einem zweiten Lauf `-vergleichen abgabe`, dass sie sich wiederholen, und nennt im Bericht den neuen Fingerabdruck sowie je abweichendem Lauf Ausgang, Dauer (`t`) und Abschüsse (`kills`) – mit Begründung, warum sich der Lauf ändern musste.
- Die Hauptsitzung führt zusammen, lässt die Standardprüfung laufen, vergleicht Fingerabdruck und die genannten Werte mit dem Bericht, schreibt dann `pruefen.ps1 -sollSchreiben` und legt die Datei als eigenen Commit ab („Sollwerte nach <Aufgabe>"). Stimmen die Werte nicht mit dem Bericht überein, geht die Aufgabe zurück.
- Zwei Zweige mit Wertänderung werden nie unmittelbar nacheinander zusammengeführt: Der zweite arbeitet erst den neuen `main` ein und meldet seine Werte neu.
- Aufgaben ohne beabsichtigte Wertänderung (U, R, VFX, UI, Ton, Dock-Oberfläche) müssen `OK` ohne `ABWEICHUNG` liefern.

---

## 6. Risiken und offene Punkte

### 6.1 Risiken

1. **Verschobener Code lässt sich nicht zusammenführen.** U1–U4, U7 verschieben Code. Läuft dabei ein Zweig, der die Quelldatei ändert, muss dessen Änderung von Hand übertragen werden. Gegenmittel: Welle 0 erst nach dem Zusammenführen von DOCK-2 und DOCK-7; U3 und U7 nur, wenn ihre Sperrliste frei ist; die Umbauten sind klein zu halten und zügig zusammenzuführen.
2. **Selbsttests bauen aufeinander auf** (U1). Die heutige Funktion reicht Zustand von Abschnitt zu Abschnitt weiter. Gelingt die Trennung einer Gruppe nicht ohne inhaltliche Änderung, bleibt sie mit ihrer Vorgängerin in einer Gruppe; der Bericht nennt das. Die Zahl der Prüfungen ist der Nachweis.
3. **DOCK-4a wird nicht allein zusammengeführt.** Der Zweig lebt eine Welle lang neben `main`; je länger, desto teurer das Einarbeiten. DOCK-4b beginnt deshalb sofort nach DOCK-3.
4. **Wertänderungen häufen sich in Welle 2 und 3** (DOCK-4b, BAU-1, C1, G2 ändern Zeitraffer-Titel). Ohne die Reihenfolge aus 5.7 ist nach zwei Zusammenführungen nicht mehr erkennbar, welcher Zweig einen Lauf verändert hat.
5. **Berührungspunkte in `combat.js`.** Gegner- und VFX-Aufgaben brauchen je eine Zeile in `kill`, `damage` oder `update`, während die Bahn Waffen die Datei besitzt. Bleibt es bei einer Zeile, führt Git das zusammen; wird mehr daraus, kollidiert es. Die Hauptsitzung prüft die Berührungs-Commits vor dem Zusammenführen.
6. **Reihenfolge von `MODULES`, `BASE_ORDER`, `SHIPS`** trägt Bedeutung und steht in Spielständen. Der Fingerabdruck deckt ein Umsortieren auf.
7. **Bildgleichheit** wird nur mit dem Auge geprüft (U4, U7, R6).
8. **Konzepte nennen alte Orte und alte Kürzel.** `VFX.md`, `UIUX.md`, `WAFFEN.md`, `CRAFTING.md`, `GEGNER.md`, `WERKSTATT.md` nennen `js/main.js` für Parameter und Selbsttest, `tools/soll.txt` „im selben Commit erneuern" und teils `js/model/stats.js` oder `js/data/balance.js` für neue Blöcke. Es gilt diese Datei; jeder Auftrag nennt Namen aus 3.1, Sperrliste und Berührungspunkte aus 3.4 ausdrücklich.
9. **Einzelseite:** Mit über 45 Skripten braucht die gehostete Fassung ein Skript, das die Dateien einsetzt (`tools/buendeln.ps1`), sobald der Weg feststeht. `js/tests/*` gehören nicht hinein.
10. **Treffer-Stopp** staucht die Spielzeit und ist die einzige Stelle, an der ein Effekt auf den Ablauf wirkt. Er darf nie im Zeitraffer greifen.

### 6.2 Offene Punkte

- **Gegnerkonzept** (`GEGNER.md`) ist vom Auftraggeber noch nicht bestätigt; G1 (Formationen als Daten, ändert kein Level) kann vorher laufen, G2–G6 nicht.
- **Etappen:** Die Entscheidungen aus `TODO.md` fehlen; vor der Umsetzung braucht es ein Konzept mit Aufgabenzuschnitt.
- **Missionen 7–10:** Entwurf des Leveldesigns fehlt.
- **BAU-2 nach DOCK-7:** Was DOCK-7 von den Rezepten bereits umgesetzt hat, gleicht die Rolle Waffendesign ab; der Rest ist BAU-2.
- **Fortschritt je Schiff oder je Pilot** (`SCHIFFE.md` 5, `WERKSTATT.md` 5.7) entscheidet, wie DOCK-4a die Attribute im Spielstand ablegt; ohne Entscheidung gilt `WERKSTATT.md` 5.8.
- **Einstellung „Effekte"** (Auto/Hoch/Mittel/Niedrig): Platz in der Ansicht Spielstand mit VFX und UI/UX festlegen.
