# Architekturkonzept

Stand: 23.12.2026 · gilt für den Code unter `index.html`, `css/`, `js/`.
Was das Spiel können soll, steht in `SPIELDEFINITION.md`; was umgesetzt und geprüft ist, in `TODO.md`.
Diese Datei beschreibt, **wie der Code gebaut ist und gebaut werden soll**, und enthält die Aufgabenliste für das Refactoring.
Der Spielname kommt hier absichtlich nicht vor (er wird geändert, siehe Abschnitt 2.8).

Inhalt: 1 Ist-Analyse · 2 Zielstruktur und Regeln · 3 Aufgabenliste · 4 Prüfregeln · 5 Risiken und offene Punkte

---

## 1. Ist-Analyse

### 1.1 Dateien und Verantwortlichkeiten

| Datei | Zeilen | tatsächlicher Inhalt |
|---|---|---|
| `index.html` | 64 | Drei Bildschirme (`scr-menu`, `scr-panel`, `scr-game`), HUD-Gerüst, fünf `<script>`-Tags. Spielname fest in `<title>`, `<h1>` und Suchbeschreibung. |
| `css/style.css` | 213 | Alle Stile. In fünf Schüben angehängt; spätere Blöcke überschreiben frühere. |
| `js/data.js` | 436 | Drei getrennte Funktionsblöcke: (1) Spieldaten und einige Hilfsfunktionen, (2) Farbtabelle, die `MODULES` nachträglich überschreibt, (3) drei neue Basiswaffen samt Programm, das 85 Fusionen nach Regeln erzeugt. |
| `js/save.js` | 394 | Spielstand (laden, umrechnen, speichern, Export/Import), Waffenschlüssel, Inventar und Waffenplätze, Verschmelzen/Teilen/Fusion/Zerlegen, Waffen-Upgrades, Waffen-Drop-Würfel, Schiffswerte, Waffenprofil, Hitzebilanz, Bewaffnung. |
| `js/game.js` | 1141 | Eine einzige Funktion mit allem: Silhouetten, Eingabe, Canvas-Größe, Zustand des Testgeländes, Missionsstart/-ende, Drops, Schaden, Geschoss- und Strahlzeichnung, Inventar-Icons, Flugbahnen, Skills, Boss- und Gegnerverhalten, Simulation, Szene, Bloom, HUD (DOM), Zeitraffer. |
| `js/ui.js` | 577 | Bildschirmwechsel, alle Ansichten als HTML-Zeichenketten, Ziehen-und-Ablegen, alle Aktionen (inkl. Preisprüfung und direktem Schreiben in den Spielstand), Testgelände-Leiste, Pause- und Missionsende-Fenster. |
| `js/main.js` | 121 | Start, Fehlerleiste, Entwicklerparameter, Selbsttest. |
| `serve.ps1` | 40 | Lokaler Server (liefert den ganzen Projektordner aus). |

Es gibt 130 Waffen: Pistole, 9 Basiswaffen, 36 Zweier-Fusionen (15 von Hand, 21 erzeugt), 84 Dreifach-Fusionen (20 von Hand, 64 erzeugt).

### 1.2 Tatsächliche Schnittstellen über `window.SP`

**Daten (`data.js`)** – Konstanten: `ATTR_MAX, ATTR_PTS, MAX_SLOTS, ATTRS, EQ_MAX_LVL, EQ_STEP, EQ_UP, EQUIP, ENERGY, WCOOL, PICKUP_REACH, SHIPS, WEAPON_MAX_LVL, LVL_DMG, FUSE_FEE, HEAT, HEAT_RESUME, WUP_MAX, WUP, MODULES, DROP_EVERY, WING_MAX, PICKUPS, WEAPON_DROP, ENEMIES, BOSSES, LEVELS`. Funktionen: `attrCost(stufe)`, `eqUpCost(art, platz, stufe)`, `wcoolCut(stufe)`, `wcoolUpCost(stufe)`, `fusionRoutes(id)`.

**Spielstand und Regeln (`save.js`)**
- Zustand: `SP.save` (das Spielstand-Objekt, von überall les- und schreibbar), `EQ_KINDS`, `EQ_SLOT`, `CO_SLOT`.
- Speichern: `load()`, `persist()`, `exportSave()`, `importSave(text)`, `resetSave()`, `completedCount()`.
- Schlüssel: `key(id, stufe, rate, crit)`, `parseKey(k)`.
- Inventar/Plätze: `invCount, invAdd, findKey, fixSlots, activeSlots, freeCount, hasCopilot, coSlot, equip, equipCo, clearCo`.
- Herstellen: `mergePartner, canMerge, merge, split, fuseRoute, fuseLevel, fusionOf, fuse, unfuse`.
- Upgrades: `canUp, applyUp, removeUp`. Drops: `rollWeaponDrop(missionNr)`.
- Schiff: `attrPoints, addAttrPoints, newShip, attrAmp, shipStats(id, extra)`.
- Waffen: `buildWeapon(k, st)`, `heatInfo(waffen, st)`, `loadout(keys, st, coKey, wcool)`, `shipLoadout(st)`.

**Engine (`game.js`)**
- `SP.game`: `init, start(idx|'test'), stop, setPaused, isPaused, skill, toggleWeapon, grant, weapons, stats, simulate(sek, god)`; Testgelände: `isTest, getTestMods, setTestMods, testLvl, testCo, testUp`.
- Direkt an `SP`: `drawShip(ctx, id, x, y, s, t, bank)`, `drawWeaponIcon(ctx, k, größe)`, `drawUpIcon(ctx, art, größe)`.

**Oberfläche (`ui.js`)** – `SP.ui`: `init, show(ansicht), render`, dazu drei Rückrufe, die die Engine aufruft: `onPause(v)`, `onMissionEnd(ergebnis)`, `onWeapons()`.

**Wer ruft wen**
- UI → Engine: Befehle auf `SP.game`, die drei Zeichenfunktionen.
- Engine → UI: `SP.ui.onPause` (game.js:214), `SP.ui.onMissionEnd` (229), `SP.ui.onWeapons` (166). Die Engine schreibt außerdem selbst ins DOM: Waffenschalter als HTML mit `data-act` (161–167), HUD-Balken (1099–1117).
- Engine → Spielstand: schreibt direkt (`finish` 220–228, `applyPickup` 322, 330, 336, 344) und liest `SP.save.bloom` in jedem Bild (1083).
- UI → Spielstand: schreibt direkt an neun Stellen (siehe 1.4, S3).
- `main.js` → alles: ersetzt `SP.persist` durch eine leere Funktion (25), schreibt in den Spielstand, startet Missionen über einen versteckten Knopf (57–60).

### 1.3 Datenmodell

**Spielstand, Version 3** (`save.js:20–30`), abgelegt in `localStorage` unter `starfall-protocol-save-v1` (der Schlüssel trägt trotz Format v3 die Endung `-v1`):

```
{ v: 3,
  credits, unlocked (1..Anzahl Level), completed: { levelId: true },
  ship: aktive Schiff-ID,
  ships: { schiffId: { attrs: { attributId: Punkte 0..30 },
                       eq:    { art: Anzahl gekaufter Zusatzgeräte },
                       eqLvl: { art: [Stufe Platz 1, Stufe Platz 2] },      // 1..4
                       wcool: [Stufe je Waffenplatz 0..4, …, Co-Pilot] } }, // Länge MAX_SLOTS+1
  inv:   { waffenschlüssel: Anzahl },      // ausgerüstete Exemplare zählen mit
  ups:   { rate: n, crit: n },             // Upgrades, die auf keiner Waffe sitzen
  slots: [schlüssel|null × MAX_SLOTS, Co-Pilot],   // EINE Liste für alle Schiffe
  wing: 0..4, bloom: true|false }
```

Besonderheiten, die man kennen muss:
- `slots` gilt für **alle** Schiffe gemeinsam; ein Schiff nutzt die ersten `SHIPS[id].slots` Einträge, Index `MAX_SLOTS` ist der Co-Pilot. `wcool` dagegen gehört zum Schiff. Ob Waffenplätze je Schiff getrennt sein sollen, ist eine Spielregel-Frage (siehe 5.2), kein Refactoring.
- `normalize` (`save.js:34–86`) ist die einzige Stelle, die fremde Daten annimmt. Es rechnet v1 (Attribute als Stufen ×6, verschmolzene Module) und v2 (`modules {id: Stufe}`) um und macht aus früheren Schiffsattributen `rate`/`crit` Upgrades.
- **Waffenschlüssel:** `"id:stufe"` oder `"id:stufe:feuerrate:krit"` (z. B. `gewehr:2:3:1`). Die Langform entsteht nur, wenn ein Upgrade eingebaut ist; gleiche Schlüssel stapeln sich. `parseKey` begrenzt Stufe (1..10) und Upgrades (0..10) und liefert `null` für unbekannte IDs.
- **IDs erzeugter Fusionen** sind die Basis-IDs in fester Reihenfolge, mit `_` verbunden (`kanone_welle`, `gewehr_laser_rakete`; Reihenfolge: kanone, gewehr, streu, laser, blase, flamme, welle, rakete, drohne – `data.js:394, 427`). Diese IDs stehen in Spielständen. **Die Reihenfolge darf nie geändert, nur hinten ergänzt werden.**
- **Reihenfolge von `MODULES`** ist bedeutungstragend: Sortierung im Inventar (`ui.js:176`), Wahl des Kerns (`data.js:403`), `fusionOf` (erster Treffer, `save.js:214`), Zerlegen (erster Weg, `save.js:235`).

**Abgeleitete Werte** (nie gespeichert):
- `shipStats(id, extra)` → Endwerte eines Schiffs aus Grundwerten × Zusatzgeräten × Attributpunkten (`save.js:306–330`).
- `buildWeapon(k, st)` → Waffenprofil aus Pistolen-Grundwerten × `MODULES[id].m` × Stufe × Upgrades × Schiff (`save.js:333–354`). Das Objekt trägt zugleich Laufzeitzustand (`fireT`, `on`, `flip`).
- `loadout(...)` → Liste der Waffenprofile samt Waffenkühler (`heatBase`, `cut`, `draw`) und Co-Pilot.

### 1.4 Schwächen

**Struktur**
- S1 `game.js` ist eine einzige Funktion mit 1141 Zeilen und einem gemeinsamen Zustand `S`; Simulation, Zeichnen, Eingabe, HUD und Testhilfen lassen sich nicht getrennt bearbeiten. Ein VFX-Agent und ein Engine-Agent würden zwangsläufig dieselbe Datei ändern.
- S2 Engine und Oberfläche hängen gegenseitig aneinander: Engine ruft `SP.ui.*` (game.js:166, 214, 229), baut HUD-HTML mit `data-act` (161–167), schreibt HUD-Stile in **jedem** Bild (1106–1116) und kennt Breite und Umbruch der Testleiste (`330`/`760`, game.js:118, doppelt in style.css:117, 130).
- S3 Der Spielstand wird von überall geschrieben. UI: `pay` (ui.js:25), Plätze tauschen/leeren (280, 284, 433), `selectShip` (391), `buyEq` (405), `upEq` (417), `upWcool` (422), `buyWcool` (427), `bloom` (483). Engine: game.js:223–228, 322, 330, 336, 344. Preis- und Freischaltregeln stehen in der UI (ui.js:392–428, 409–412, 454–466).
- S4 Bezahlen und Herstellen sind nicht eine Handlung: `fusePair` und `fuse` ziehen erst Credits ab und rufen dann `SP.fuse`, ohne dessen Ergebnis zu prüfen (ui.js:458–460, 464–465). Schlägt die Fusion fehl, sind die Credits weg und die Auswahl lautet `"w|false"`.
- S5 Daten und Programm sind vermischt: `data.js` nennt sich „reine Konfiguration" (Zeile 1), enthält aber `fusionRoutes` (262–273) und das Erzeugerprogramm (392–436). Umgekehrt stehen Daten in `save.js` (`EQ_KINDS`, `EQ_SLOT`, Zeilen 7–8).
- S6 Zeichenfunktionen, die die UI braucht (`drawShip`, `drawWeaponIcon`, `drawUpIcon`), liegen in der Engine (game.js:55, 511, 535) und hängen direkt an `SP`.
- S7 Entwicklerhilfen greifen in Interna: `SP.persist` wird überschrieben (main.js:25); Missionsstart über einen erzeugten, versteckten Knopf (main.js:57–60), Auswahl über `querySelector(...).click()` (main.js:32); Testgelände-Zustand und `simulate` leben in der Engine (game.js:137–152, 1120–1130).

**Spielwerte außerhalb der Daten** (`SPIELDEFINITION.md` Zeile 11 behauptet das Gegenteil)
- W1 Pistolen-Grundwerte in `buildWeapon`: Schaden 10, Frequenz 3, Tempo 560, Streuung 0,012, Krit 0,05 (save.js:339–341); Schildverzögerung 2,6 (save.js:313).
- W2 In der Engine: Skills (game.js:650–668, 778, 835), Wingmen (824–826), Kollisionsschaden 18/25 (914), Reflexion (929), Krit ×2 (601), Explosions-Nebenschaden 0,5 (609), Branddauer 3 s (603, 634), Zielsuche 4,2 rad/s, Raketenbeschleunigung 2,4 und Höchsttempo ×3,2, Wellenfrequenz 11 und -weite 24/12 (566–576, 595), Drop-Anziehung 260/65 und Einsammelradius 26 (943–945), Flugverhalten (794–804), Energieanteil Schub (781), Gegner-Schusstempo je Mission (894), alle Boss-Zahlen (683–738), Testgelände-Gegner (750–755).
- W3 Verhalten ist an IDs im Code gebunden statt an Daten: Skill-IDs in `useSkill`, `hurt`, `update`, `render` (game.js:363, 645–669, 771, 835, 910–936, 1007–1017); Gegner-`ai` und Schussart als Zeichenketten in `update` (875–897); Boss-Verhalten (683–738) und Silhouetten (23–36) nach ID; Drop-Sonderfälle (338–344); Geschossaussehen als 90 Zeilen `if`-Kette über Basiswaffen-IDs (393–482, 483–507). Eine neue Basiswaffe braucht Eingriffe an vier Stellen in zwei Dateien.

**Totes und Überholtes**
- T1 `MODULES[*].cat` (data.js:126–148, 395–399), `craft` (151–258) und `m.prio` (141–258) liest niemand. `gen: true` (430) ebenfalls nicht.
- T2 Die `color`-Werte in data.js:126–258 werden vom Farbblock überschrieben (379) und sind wirkungslos; die drei neuen Basiswaffen tragen ihre Farben dagegen direkt (395–399) – zwei Verfahren nebeneinander.
- T3 `buildWeapon`: `ox: 0` und `upCrit` ungenutzt, `fireT: 0.3` wird in `loadout` überschrieben (save.js:337, 343, 377); `w.cooled` (367) ungenutzt.
- T4 Engine: `p.fireT` (game.js:197), `e.gone` (900), `G.isPaused` (216), `G.isTest` (146) ungenutzt.
- T5 Veraltete Kommentare: save.js:23–24, 27 (`eq: {boost, shield, gen}`, `"id:stufe"`), data.js:70 (nur drei Zusatzplatz-Arten genannt), game.js:375 („Waffe" über `refreshStats`).
- T6 CSS: `.mod`, `.mod .acts`, `.stats`, `.or`, `.slot em` ohne Verwendung (style.css:26, 49, 59, 61–64, 69, 108–110, 172, 175); `--c` nur einmal benutzt (9, 16). Mehrfach definierte Regeln: `.bar` (81, 160), `.slots` (65, 149), `.slot` (66, 150, 203), `.ships` (55, 161), `.pips` (52, 152–154), `#hud-test` (114, 155). Die Hauptfarbe `#4dd8ff` steht 23-mal fest im CSS.
- T7 Der Selbsttest meldet „25 Prüfungen", enthält aber 24 (main.js:119).
- T8 Leerer Ordner `dist/`.

**Leistung (Handy)**
- L1 Pro Bild: sieben `filter`-Aufrufe erzeugen neue Listen (game.js:948, 955–956); je Strahl eine Trefferliste samt `sort` (623–630) und neue Strahl-Objekte (642); zwei Farbverläufe (978); Zielsuche durchsucht je Geschoss alle Gegner (555–560); HUD schreibt jedes Bild sechs Stile (1106–1116).
- L2 Die Werkstatt baut bei **jedem** Klick die ganze Ansicht neu (`UI.render`, ui.js:39–45) und zeichnet dabei mindestens 130 Icons neu, jedes mit eigenem `buildWeapon` (260–263). `fuseLevel` läuft für 120 Rezepte × bis zu 10 Stufen, und `fusionRoutes`/`fusionOf` durchsuchen jedes Mal alle 130 Waffen (data.js:262–273, save.js:209–218).
- L3 Bloom kopiert die volle Leinwand siebenmal pro Bild (game.js:1086–1096); einzige Stellschraube ist an/aus.

**Kleinere Befunde** (für QM, nicht Teil des Refactorings)
- K1 `ui.js:88` überdeckt die Modulvariable `sel` (Zeile 6) durch eine lokale gleichen Namens.
- K2 `weaponLine` erkennt die Co-Pilot-Waffe am Anzeigenamen (`/^Co: /`, ui.js:55; gesetzt in save.js:384).
- K3 `ui.js:160` rechnet die gekühlte Hitze ein zweites Mal aus statt `loadout` zu nutzen.
- K4 `usedAll` zählt alle Plätze, `freeCount` nur die des aktiven Schiffs (save.js:126, 152–154, 245) – nach einem Schiffswechsel können beide voneinander abweichen.
- K5 HTML entsteht durch Verketten ohne Maskierung (z. B. `title="…desc…"`, ui.js:229, 238). Solange Daten keine `"` oder `<` enthalten, geht das gut.
- K6 `TODO.md` nennt 17 Prüfungen und 15/20 Fusionen; überholt.

### 1.5 Versionskontrolle

Im Projektordner liegt ein `.git`-Verzeichnis mit genau einem Commit („Initial commit", heute 15:32, Autor „Codex") und einer `.gitignore`. Es gehört einem anderen Windows-Benutzer; Git verweigert deshalb jeden Befehl („dubious ownership"). Praktisch gibt es also keine nutzbare Versionskontrolle. Freischalten ließe sie sich nur durch einen Eintrag in der globalen Git-Konfiguration des Auftraggebers – das ist seine Entscheidung (siehe 5.2). Bis dahin gilt die Sicherungsregel in 4.1.

---

## 2. Zielstruktur und Regeln

### 2.1 Randbedingungen

- Kein Build-Schritt, keine Module, keine Fremdbibliotheken. Klassische `<script src>`-Tags, ein Namensraum `window.SP`.
- Läuft von `file://` und vom Server. Deshalb: kein `fetch`, kein dynamisches Nachladen, keine Web Worker aus Dateien, alle Skripte stehen als zusammenhängender Block am Ende von `index.html`.
- Für die gehostete Einzelseite müssen sich alle Dateien rein mechanisch in eine HTML-Datei einsetzen lassen (CSS in `<style>`, jedes Skript in `<script>`, gleiche Reihenfolge). Deshalb darf kein Skript `</script>` als Text enthalten und keines seinen eigenen Dateipfad kennen.
- Vorhandene Spielstände (v1–v3, jetziger `localStorage`-Schlüssel) bleiben ladbar. Dieses Refactoring ändert das Format nicht.
- Handy-Leistung hat Vorrang vor Eleganz: in der Bildschleife keine neuen Objekte, keine DOM-Schreibzugriffe ohne Änderung.

### 2.2 Dateien

Reihenfolge = Ladereihenfolge in `index.html`. Eine Datei darf **beim Laden** nur benutzen, was über ihr steht; **zur Laufzeit** (in Funktionen) darf sie nach den Regeln in 2.3 auch später Geladenes aufrufen.

| Datei | Verantwortung | hängt an `SP` |
|---|---|---|
| `js/core.js` | Namensraum, Ereignisse, Zufall, kleine Helfer. Kein Spielwissen. | `on, emit, rng, util` |
| `js/data/meta.js` | Name des Spiels, Speicherschlüssel (aktuell und frühere), Name der Exportdatei. | `META` |
| `js/data/balance.js` | Attribute, Zusatzgeräte, Energie, Hitze, Waffenkühler, Waffen-Upgrades, Drops, Preise, dazu alle Spielwerte der Engine. | `ATTRS, EQUIP, EQ_KINDS, EQ_SLOT, ENERGY, HEAT, WCOOL, WUP, PICKUPS, WEAPON_DROP, TUNING, …` |
| `js/data/ships.js` | Schiffe samt Skill-Parametern. | `SHIPS` |
| `js/data/weapons.js` | Pistolen-Grundwerte, Basiswaffen, von Hand definierte Fusionen (Farben direkt am Eintrag), Eigenschaften-Tabelle für regelbasierte Fusionen. | `WEAPON_BASE, MODULES, TRAITS, BASE_ORDER` |
| `js/data/world.js` | Gegner, Bosse (mit Verhaltensparametern), Level. | `ENEMIES, BOSSES, LEVELS` |
| `js/model/catalog.js` | Waffenschlüssel; erzeugt die regelbasierten Fusionen; Verzeichnis aller Fusionswege (einmal berechnet); prüft die Daten beim Start. | `key, parseKey, fusionRoutes, fusionOf, rollWeaponDrop` |
| `js/model/stats.js` | Abgeleitete Werte, ohne Seiteneffekte: Schiffswerte, Waffenprofil, Bewaffnung, Hitzebilanz. | `attrPoints, attrAmp, shipStats, buildWeapon, loadout, shipLoadout, heatInfo` |
| `js/model/save.js` | Spielstand: neu, umrechnen, laden, speichern, Export/Import. Einzige Stelle mit `localStorage`. | `save, load, persist, exportSave, importSave, resetSave, completedCount` |
| `js/model/inventory.js` | Inventar, Waffenplätze, Verschmelzen, Teilen, Fusion, Zerlegen, Upgrades ein-/ausbauen – ohne Credits, ohne Speichern. | `invCount … removeUp` (Namen wie bisher) |
| `js/model/actions.js` | Alle Vorgänge, die den Spielstand ändern, als abgeschlossene Handlungen: prüfen, ändern, speichern, melden. | `act.*`, `commit` |
| `js/gfx/shapes.js` | Zeichen-Grundlagen: Silhouetten, `poly`, `neon`, Schiff, Upgrade-Icon. Nutzbar von Engine und UI. | `gfx.SHAPES, gfx.poly, gfx.neon, gfx.drawShip, gfx.drawUpIcon` |
| `js/gfx/shots.js` | Aussehen von Geschossen und Strahlen, Waffen-Icon. | `gfx.drawShot, gfx.drawBeam, gfx.drawWeaponIcon` |
| `js/gfx/fx.js` | Effekte ohne Einfluss auf das Spiel: Partikel, Ringe, Texte, Erschütterung, Banner; eigene Obergrenzen. | `fx.*` |
| `js/gfx/render.js` | Leinwand und Größe, Hintergrund, Szene in fester Ebenenfolge, Bloom, Qualitätsstufe. | `gfx.init, gfx.resize, gfx.render, gfx.view` |
| `js/game/core.js` | Missionszustand, Start/Stopp/Pause, Bildschleife, Eingabe, Zeitraffer, Einstellungen des Testgeländes. | `game.*` (öffentliche Befehle) |
| `js/game/combat.js` | Spieler, Energie, Hitze, Feuern, Geschosse, Treffer, Schaden, Drops, Skills. | `game.sys.*`, `game.SKILLS` |
| `js/game/enemies.js` | Wellen, Gegner- und Boss-Verhalten, Gegnergeschosse. | `game.sys.*`, `game.AI, game.FIRE, game.BOSS_AI` |
| `js/ui/shell.js` | Bildschirmwechsel, Hinweis-Einblendung, Aktionsverteiler (`data-act`), Pause- und Missionsende-Fenster, HTML-Helfer. | `ui.init, ui.show, ui.render, ui.start, ui.toast, ui.actions, ui.views` |
| `js/ui/hud.js` | HUD im Flug: Balken, Waffenschalter, Bossbalken, Skill-Knopf. | – (hört auf Ereignisse) |
| `js/ui/views.js` | Ansichten Kampagne, Hangar, Spielstand und ihre Aktionen. | trägt sich in `ui.views`/`ui.actions` ein |
| `js/ui/workshop.js` | Werkstatt: Waffenplätze, Inventar, Details, Kauf, Rezepte, Ziehen-und-Ablegen. | ebenso |
| `js/ui/testpanel.js` | Seitenleiste des Testgeländes. | ebenso |
| `js/dev.js` | Entwicklerparameter der Adresszeile, Selbsttest, Fingerabdruck. | `dev.run` |
| `js/main.js` | Start: Fehlerleiste, `load`, `init`, `dev.run`. | – |
| `css/style.css` | Alle Stile, eine Datei, gegliedert: Farb- und Maßvariablen, Grundelemente, Menü, Panels, Hangar, Werkstatt/Inventar, Spiel/HUD, Testgelände. | |
| `tools/` | Prüfskripte (siehe 4). Gehört nicht zur gehosteten Seite. | |

26 Skriptdateien sind für `file://` und einen Server unkritisch; für die Einzelseite werden sie ohnehin eingesetzt.

### 2.3 Schichten und Abhängigkeiten

```
data  →  model  →  gfx  →  game  →  ui  →  dev/main
```

- `data/*`: nur Werte und Texte. Keine Funktionen außer reinen Formeln zu den Werten daneben (`attrCost`, `eqUpCost`, `wcoolCut`, `wcoolUpCost`). Kein Zugriff auf `SP.save`, DOM oder Canvas.
- `model/*`: kein DOM, kein Canvas, kein `SP.game`, kein `SP.ui`. Muss ohne Bildschirm prüfbar sein (Selbsttest).
- `gfx/*`: zeichnet, entscheidet nichts. `shapes.js` und `shots.js` kennen weder Engine noch DOM-Elemente der Seite (sie bekommen einen Zeichenkontext übergeben). `render.js` und `fx.js` lesen den Missionszustand, ändern ihn aber nie.
- `game/*`: darf `model` lesen, `SP.act` aufrufen, `gfx`/`fx` benutzen. Kein `document`, außer der Eingabe an der Leinwand in `core.js`. Kennt `SP.ui` nicht.
- `ui/*`: darf `model` lesen, `SP.act` und die Befehle von `SP.game` aufrufen, `gfx.draw*` für Vorschauen benutzen. Liest nie `SP.game.S`.
- `dev.js`: darf alles, steht aber allein; kein anderer Code hängt von ihm ab.

### 2.4 Wo Spielwerte stehen

- Jede Zahl, die den Spielverlauf beeinflusst, steht in `js/data/*`. Die Engine liest sie von dort (`SP.TUNING.flug`, `SP.TUNING.wing`, `SP.SHIPS[id].skill`, `SP.BOSSES[id]` …). Die Zahlen aus W1 und W2 wandern dorthin.
- Rein optische Zahlen (Partikelzahl, Linienbreite, Farben von Effekten) stehen in der jeweiligen `gfx`-Datei oben in einem benannten Block (`const LOOK = { … }`), nicht verstreut im Code.
- Farben der Waffen stehen am Waffeneintrag: `color: ['#Haupt', '#Kern', '#Glut']` (Kern und Glut optional).
- Texte, die der Spieler liest, stehen bei den Daten (Namen, Beschreibungen) oder in `ui/*` (Beschriftungen, Hinweise). `model` und `game` erzeugen keine fertigen Sätze für Menüs; sie melden Schlüsselwörter (siehe 2.5). Ausnahme: Einblendungen im Spielfeld (Banner, „ÜBERHITZT").
- Der Spielname steht nur in `SP.META` und im statischen Teil von `index.html`.

### 2.5 Wer den Spielstand ändern darf

- **Nur `js/model/*` schreibt in `SP.save`.** UI, Engine und HUD lesen ihn höchstens.
- Jede Änderung von außen läuft über eine Handlung in `SP.act`. Eine Handlung prüft alle Voraussetzungen (Credits, Freischaltung, Platz, Bestand), ändert erst dann, speichert und meldet. Bezahlen und Herstellen sind **eine** Handlung.
- Rückgabe immer `{ ok: true, … }` oder `{ ok: false, why: 'credits' | 'locked' | 'full' | 'none' | 'level' | 'nofusion' | 'max' }`. Den deutschen Hinweis dazu wählt die UI.
- `SP.commit()` = speichern + Ereignis `save`. Nur `actions.js` ruft es auf.
- Die Funktionen in `inventory.js` (`merge`, `fuse`, …) bleiben als Bausteine ohne Credits und ohne Speichern erhalten; Selbsttest und `actions.js` benutzen sie.
- Entwicklermodus: `SP.saveReadonly = true` verhindert das Speichern (statt `SP.persist` zu überschreiben).

Handlungen (Mindestumfang): `selectShip, buyShip, buyAttr, buyEq, upEq, buyWcool, upWcool, buyWeapon, equip(k, platz), unequip(platz), swapSlots(a, b), merge(a, b), split(k), fuse(id) , fusePair(ka, kb), unfuse(k), applyUp(k, art, platz), removeUp(k, art, platz), setBloom(v), importSave(text), resetSave()`; aus der Engine: `collectWeapon(id, stufe), collectUp(art), collectAttr(schiff, attr), collectWing(), missionEnd({ idx, win, credits })`.

### 2.6 Wie UI und Engine miteinander reden

- **UI → Engine:** ausschließlich Befehle auf `SP.game`: `start(idx)`, `stop()`, `setPaused(v)`, `skill()`, `toggleWeapon(i)`, `grant(typ)`, `simulate(sek, god)`, Lesefunktionen `weapons()`, `stats()`; Testgelände gebündelt unter `SP.game.test` (`mods, lvl, co, up` als Werte, `set(…)` zum Ändern).
- **Engine → UI:** ausschließlich Ereignisse über `SP.emit`. Die Engine kennt keinen Empfänger.

| Ereignis | Daten | wann |
|---|---|---|
| `start` | `{ idx, test, ship }` | Mission beginnt |
| `pause` | `true/false` | Pause wechselt |
| `weapons` | Liste der Waffenprofile | Bewaffnung oder Schalterstellung geändert |
| `hud` | ein wiederverwendetes Objekt `{ hull, shield, heat, overheat, energy, lowPower, credits, cd, boss }` (Anteile 0..1) | höchstens 10-mal je Sekunde und nach `start` |
| `end` | `{ win, earned, bonus, kills, idx, loot }` | Mission vorbei |
| `save` | – | Spielstand geändert (aus `SP.commit`) |

- `ui/hud.js` schreibt nur ins DOM, wenn sich ein Wert sichtbar geändert hat.
- Die Größe des Spielfelds bestimmt `gfx/render.js` aus dem Platz, den das Element `#stage` bzw. sein Elternteil tatsächlich hat – nicht aus Kenntnis der Testleiste.
- Die Bildschleife: `game/core.js` ruft je Bild `update(dt)` (Simulation, dann `fx.update(dt)`), danach `gfx.render()`. Im Zeitraffer wird nur `update` gerechnet.

### 2.7 Zufall und Effekte

- Die Simulation benutzt `SP.rng()`, Effekte und Zeichnen benutzen `Math.random()`. Mit dem Entwicklerparameter `seed` ist `SP.rng` festgelegt; so bleibt ein Zeitraffer-Lauf wiederholbar, auch wenn Effekte hinzukommen oder sich ändern.
- Effekte beeinflussen nie die Simulation. `fx` hat feste Obergrenzen (Partikel, Ringe, Texte) und wiederverwendet seine Objekte.
- In der Bildschleife: keine `filter`/`map`/`sort`-Aufrufe, die Listen erzeugen; tote Einträge werden an Ort und Stelle entfernt. Kein `shadowBlur`, kein `ctx.filter` – das Leuchten kommt aus additivem Zeichnen und Bloom. Farbverläufe werden einmal erzeugt.
- Qualitätsstufe: `gfx.quality` (vorerst aus `save.bloom`: an = hoch, aus = niedrig). Jeder neue Effekt nennt seine Kosten und hält sich an Obergrenze und Stufe.

### 2.8 Erweitern

**Neue Basiswaffe:** ein Eintrag in `data/weapons.js` (`m`, Farben, Preis, `unlock`) und die ID **hinten** an `BASE_ORDER`. Bringt sie eine kombinierbare Eigenschaft mit, ein Eintrag in `TRAITS` (Wirkung auf den Kern, Namensvorsatz). Fusionen entstehen von selbst. Aussehen: `look: { body: '…', deco: ['…'] }` am Eintrag; nur wenn es die Form noch nicht gibt, ein neuer Maler in `gfx/shots.js`. Neues Flugverhalten: eine Funktion in `game/combat.js`.

**Neue von Hand definierte Fusion:** ein Eintrag in `data/weapons.js` mit `from`. Er hat Vorrang vor der Regel.

**Neuer Effekt:** eine Funktion in `gfx/fx.js` (z. B. `fx.funken(x, y, farbe)`), aufgerufen aus der Simulation an der passenden Stelle. Keine Spielwirkung, Obergrenze beachten.

**Neues Schiff:** Eintrag in `data/ships.js`, Silhouette in `gfx/shapes.js`. Neuer Skill: Parameter am Schiff, Verhalten als Eintrag in `game.SKILLS` (`use`, optional `tick`, Schalter wie `invulnerable`).

**Neuer Gegner / Boss / Level:** Eintrag in `data/world.js`, Silhouette in `gfx/shapes.js`; neues Verhalten als Eintrag in `game.AI`, `game.FIRE` oder `game.BOSS_AI`.

**Neues Waffen-Upgrade:** Eintrag in `SP.WUP`; der Waffenschlüssel wird dann um ein weiteres `:n` verlängert (heutige Schlüssel bleiben gültig, fehlende Stellen zählen als 0). Das ist vorbereitet, aber nicht Teil dieses Refactorings.

**Spielstand erweitern:** neues Feld mit Vorgabewert in `fresh()` und Übernahme in `normalize()`; `v` nur erhöhen, wenn alte Daten umgerechnet werden müssen. IDs, die in Spielständen stehen (Waffen, Schiffe, Level, Attribute), werden nie umbenannt; falls doch nötig, über eine Ersatztabelle in `normalize`.

**Umbenennung des Spiels** (nach R1, besser nach R4): `SP.META` (Name, neuer Speicherschlüssel; der alte kommt in die Liste der früheren Schlüssel und wird weiter gelesen, geschrieben wird nur der neue), `index.html` (`<title>`, `<h1>`, Suchbeschreibung), `serve.ps1`, die `.md`-Dateien, `.claude/agents/*.md`. Dateiköpfe im Code nennen den Spielnamen nicht mehr. Den Projektordner erst umbenennen, wenn kein anderer Agent läuft.

### 2.9 Stil

Strikter Modus, je Datei eine umschließende Funktion, Kommentare deutsch. Kopfkommentar je Datei: ein Satz zur Verantwortung, ohne Spielnamen. HTML aus Daten wird über einen Helfer `esc()` maskiert.

---

## 3. Aufgabenliste

### 3.1 Reihenfolge

```
R0  →  R1  →  ┌ R2 (Engine/Grafik) ┐  →  R4  →  ┌ R5 (Engine-Werte) ┐
              └ R3 (Oberfläche)    ┘            └ R6 (Grafik)       ┘
R7 (CSS) – jederzeit nach R0, allein in css/style.css
```

| Nr. | Titel | schreibt in | gleichzeitig erlaubt mit |
|---|---|---|---|
| R0 | Prüfwerkzeug und Vergleichswerte | `tools/*` (neu), `js/main.js`, `.gitignore` | – |
| R1 | Daten und Modell aufteilen, Gerüst anlegen | `js/data.js`→`js/data/*`, `js/save.js`→`js/model/*`, `js/core.js`, alle Zieldateien als Gerüst, `index.html`, `js/main.js` | R7 |
| R2 | Engine und Grafik aufteilen | `js/game/*`, `js/gfx/*`, `js/ui/hud.js`, eine Stelle in `js/main.js` | R3, R7 |
| R3 | Oberfläche aufteilen, Handlungen benutzen | `js/ui/shell.js`, `views.js`, `workshop.js`, `testpanel.js` | R2, R7 |
| R4 | Schnittstelle Engine–Oberfläche umstellen | `js/game/core.js`, `js/ui/*`, `js/gfx/render.js`, `js/dev.js`, `js/main.js`, `index.html` (nur `#hud`-Bereich, falls nötig) | R7 |
| R5 | Spielwerte und Verhalten der Engine in Daten und Tabellen | `js/game/*`, `js/data/balance.js`, `ships.js`, `world.js` | R6, R7 |
| R6 | Grafik: Geschossmaler, Effektsystem, Leistung | `js/gfx/*`, `js/data/weapons.js`, `js/model/catalog.js` (nur Prüfung von `look`) | R5, R7 |
| R7 | CSS ordnen | `css/style.css` | allen |

Hinweise zur Gleichzeitigkeit:
- „Gleichzeitig erlaubt" heißt: keine gemeinsame Datei. Es gibt aber nur einen Arbeitsstand, und die Prüfläufe laden immer alles. Ein halbfertiger Zustand des einen Agenten lässt die Prüfung des anderen scheitern. Wer parallel arbeitet, hält sich an 4.4. Wenn Zeit keine Rolle spielt: R2 vor R3, R5 vor R6.
- Zwischen R1 und R4 ändert niemand `index.html`.
- VFX-Arbeit am Code beginnt frühestens nach R2, besser nach R6. UI/UX-Arbeit am Code beginnt nach R4 und R7. Die Umbenennung nach R4. Konzeptarbeit (nur lesen) ist jederzeit möglich.
- QM erweitert den Selbsttest; der liegt bis R4 in `js/main.js`, danach in `js/dev.js`. Während R0, R1 und R4 schreibt QM nicht in diese Dateien.

Für alle Aufgaben gilt: Das Verhalten des Spiels ändert sich nicht (Ausnahmen sind genannt). Nach jedem Teilschritt läuft die Standardprüfung (4.2); vor Beginn wird gesichert (4.1). Spielregeln, Zahlenwerte und Texte bleiben, wie sie sind. `SPIELDEFINITION.md`, `TODO.md` und `.claude/` werden nicht angefasst.

---

### R0 – Prüfwerkzeug und Vergleichswerte

**Ziel:** Jeder spätere Schritt lässt sich mit einem Befehl prüfen, und zwar auf Gleichheit, nicht nur auf Fehlerfreiheit.

**Dateien:** neu `tools/shot.ps1`, `tools/pruefen.ps1`; `js/main.js`; `.gitignore` (Zeile `tools/out/`).

**Inhalt**
1. `tools/shot.ps1`: Übernahme von `C:\Users\ament\AppData\Local\Temp\claude\s\642439638591\scratchpad\shot.ps1`, mit diesen Änderungen: Ausgabeordner als Parameter `-out` (Vorgabe `tools/out`), Adresse als Parameter `-base` (Vorgabe `http://localhost:8080/`; auch `file:///…/index.html` muss gehen), **ein** gemeinsames Edge-Profil statt eines je Name (jedes belegt 13 MB) und Löschen des Profils am Ende, Pfad zu Edge oben als Variable.
2. `tools/pruefen.ps1`: führt die Standardprüfung aus 4.2 aus, gibt je Prüfung eine Zeile `OK`/`FEHLER` mit Seitentitel aus, am Ende eine Gesamtzeile, Rückgabewert 0 oder 1. Schalter `-file` prüft zusätzlich Selbsttest und eine Ansicht über `file://`. Schalter `-merken <name>` legt Titel und Bilder unter `tools/out/<name>/` ab, `-vergleichen <name>` meldet abweichende Titel.
3. `js/main.js`:
   - Entwicklerparameter `seed=<zahl>`: ersetzt `Math.random` durch einen festen Zufallsgenerator (mulberry32). Mit `seed` dürfen zwischen Missionsstart und `simulate` keine Bilder in Echtzeit gerechnet werden (heute laufen rund 0,3 s echte Bilder vorweg, main.js:62–64); der Zeitraffer muss mit demselben `seed` und derselben Fenstergröße zweimal denselben Titel liefern.
   - Selbsttest: Zahl der Prüfungen mitzählen statt fest hinschreiben (heute falsch: 25 statt 24).
   - Fingerabdruck: Der Selbsttest hängt ` · FP <8 Hex-Zeichen>` an den Titel. Er ist eine Prüfsumme (FNV-1a) über: die Liste der Waffen-IDs in Reihenfolge; je Waffe `name, desc, from, price, unlock, fusionRoutes(id)`; je Waffe die Profile `buildWeapon(id:1)` und `buildWeapon(id:3:2:1, shipStats('corsair'))`, jeweils nur die Felder `key, name, form, color, c2, c3, rb, dmg, rate, count, crit, arc, jitter, speed, pierce, size, burn, explode, range, width, wave, rocket, homing, aim, heatShot, heat, dps` und die Schlüssel von `tg`; `shipStats` aller vier Schiffe einmal ohne und einmal mit je einem Zusatzgerät jeder vorhandenen Art, Gerätestufe 2 und 4 Punkten je Attribut; `attrCost(0..9)`. Zahlen vor dem Prüfen auf 9 Nachkommastellen runden. Der Fingerabdruck wird an einem frischen Spielstand berechnet und ändert den Ablauf der bestehenden 24 Prüfungen nicht.
   - Kopfkommentar um `seed` ergänzen.

**Nicht anfassen:** alle anderen Dateien; der Ablauf ohne Entwicklerparameter.

**Abnahme:** `tools/pruefen.ps1` meldet alles `OK`; zweimal `?test=0&sim=300&god=2&seed=1` liefert denselben Titel; `?selftest=1` meldet `SELFTEST OK (24 Prüfungen) · FP …`; der Bericht nennt den Fingerabdruck und die Titel aller Zeitraffer-Läufe als Ausgangswerte.

**Abhängigkeiten:** keine. Muss vor allem anderen fertig sein.

---

### R1 – Daten und Modell aufteilen, Gerüst anlegen

**Ziel:** `data.js` und `save.js` sind nach 2.2 aufgeteilt, Totes ist entfernt, alle Schreibvorgänge gibt es als Handlungen, und alle Zieldateien existieren, sodass R2 und R3 `index.html` nicht mehr anfassen müssen.

**Dateien:** `js/data.js` (entfällt), `js/save.js` (entfällt), neu `js/core.js`, `js/data/*`, `js/model/*`; `js/game.js` wird nach `js/game/core.js` und `js/ui.js` nach `js/ui/shell.js` **verschoben, inhaltlich unverändert**; neu als Gerüst (Kopfkommentar und leere umschließende Funktion): `js/gfx/shapes.js, shots.js, fx.js, render.js`, `js/game/combat.js, enemies.js`, `js/ui/hud.js, views.js, workshop.js, testpanel.js`, `js/dev.js`; `index.html` (Skriptblock in Endform nach 2.2); `js/main.js` (nur: `SP.saveReadonly = true` statt Überschreiben von `SP.persist`).

**Teilschritte** (nach jedem prüfen)
1. Gerüst und Verschieben, `index.html` anpassen. Leeren Ordner `dist/` entfernen.
2. `data.js` aufteilen. Farbtabelle auflösen: Farben stehen am Eintrag als `color: [Haupt, Kern, Glut]`; `catalog.js` setzt daraus `color`, `c2`, `c3` mit den bisherigen Vorgaben (`#ffffff`, `#ff3d2e`), sodass alle Leser unverändert bleiben. `prisma` bekommt `rainbow: true` am Eintrag. Entfernen: `cat`, `craft`, `m.prio`, `gen`. `EQ_KINDS` und `EQ_SLOT` nach `balance.js`. Pistolen-Grundwerte (10, 3, 560, 0,012, 0,05) als `SP.WEAPON_BASE` und Schildverzögerung 2,6 nach `data`. `META` mit Name, Speicherschlüssel `starfall-protocol-save-v1` (als aktueller Schlüssel, Liste früherer Schlüssel leer) und Exportdateiname anlegen; `save.js` liest den Schlüssel von dort.
3. Erzeugerprogramm nach `catalog.js`; seine Daten (`BASE_ORDER`, Namen `SOLO`, je Eigenschaft Faktoren und Namensvorsatz) als `SP.TRAITS` nach `data/weapons.js`. `catalog.js` berechnet einmal beim Laden: Wege je Fusion, Verzeichnis „Zutatenpaar → Fusion". `fusionRoutes` und `fusionOf` lesen nur noch dort. Die Prüfungen „Waffe ohne Farbe"/„unbekannte Waffe" bleiben als Startprüfung erhalten.
4. `save.js` aufteilen in `model/save.js`, `inventory.js`, `stats.js`. Entfernen: `ox`, `upCrit`, `cooled`, das wirkungslose `fireT: 0.3`. Veraltete Kommentare berichtigen (T5).
5. `core.js`: `SP.on(name, fn)`, `SP.emit(name, daten)`, `SP.rng` (Vorgabe `Math.random`), `SP.util` (`clamp`, `rand`). `actions.js`: alle Handlungen aus 2.5 samt `SP.commit`. Noch ruft sie niemand außer dem Selbsttest auf.
6. Selbsttest in `main.js` um je eine Prüfung pro Handlungsgruppe erweitern: Kauf ohne Credits ändert nichts und meldet `why: 'credits'`; `fusePair` ohne Credits lässt Inventar und Credits unverändert; erfolgreicher Kauf zieht genau den Preis ab; `missionEnd` schaltet frei.

**Nicht anfassen:** Inhalt von `js/game/core.js` und `js/ui/shell.js` (nur verschieben); `css/`; Namen und Signaturen aller bestehenden `SP.*`-Funktionen; Reihenfolge der Einträge in `MODULES`; Format und Schlüssel des Spielstands.

**Abnahme:** Standardprüfung `OK`; Fingerabdruck identisch zu R0; Zeitraffer-Titel mit `seed` identisch zu R0; in `js/data/*` steht außer den vier Preisformeln keine Funktion; in `js/model/*` kommen `document`, `window.` (außer `window.SP` und `localStorage`), `SP.game` und `SP.ui` nicht vor; die Wörter `craft`, `prio`, `cat:` kommen in `js/` nicht mehr vor; ein von Hand in `localStorage` gelegter v2-Stand (`{"v":2,"credits":500,"modules":{"laser":2},"slots":["laser"],"ships":{"vanguard":{"attrs":{"rate":3}}}}`) lädt wie vorher (als Prüfung im Selbsttest über `importSave`).

**Abhängigkeiten:** R0.

---

### R2 – Engine und Grafik aufteilen

**Ziel:** Der Inhalt von `js/game/core.js` ist nach 2.2 auf `game/*`, `gfx/*` und `ui/hud.js` verteilt; Simulation, Zeichnen und Effekte sind getrennt bearbeitbar; die Engine schreibt den Spielstand nur noch über `SP.act`.

**Dateien:** `js/game/core.js, combat.js, enemies.js`, `js/gfx/shapes.js, shots.js, fx.js, render.js`, `js/ui/hud.js`; in `js/main.js` nur die Zeile, die mit `seed` den Zufall festlegt.

**Teilschritte** (nach jedem prüfen)
1. Gemeinsamer Zustand: Der Missionszustand liegt als `SP.game.S`, die Maße als `SP.game.view` (`W`, `H`, `scale`, `cssScale`). Jede Funktion holt `S` beim Aufruf, keine Datei merkt ihn sich beim Laden. Interne Funktionen, die dateiübergreifend gebraucht werden, hängen an `SP.game.sys`.
2. Verteilen nach 2.2, zunächst wortgleich: Silhouetten, `poly`, `neon`, `drawShip`, `drawUpIcon` → `shapes.js`; `drawShot`, `drawBeam`, `rainbow`, `drawWeaponIcon` → `shots.js`; `explosion`, `ring`, `text`, Partikel/Ringe/Texte/Erschütterung/Banner samt Fortschreiben und Zeichnen → `fx.js`; `resize`, Hintergrund, `render`, `bloom` → `render.js`; `hud`, `weaponButtons` → `ui/hud.js`; Gegner, Bosse, Gegnergeschosse → `enemies.js`; Spieler, Waffen, Treffer, Drops, Skills → `combat.js`. Die Zeichenfunktionen hängen an `SP.gfx`; `SP.drawShip`, `SP.drawWeaponIcon`, `SP.drawUpIcon` bleiben bis R4 als Verweise bestehen.
3. Spielstand: `finish` und `applyPickup` rufen `SP.act.missionEnd`, `collectWeapon`, `collectUp`, `collectAttr`, `collectWing`. In `js/game/*` und `js/gfx/*` gibt es danach keinen Schreibzugriff auf `SP.save` und kein `SP.persist`.
4. Zufall trennen: Simulation (`game/*`) benutzt `SP.rng`, `gfx/*` benutzt `Math.random`. `seed` in `main.js` setzt `SP.rng` statt `Math.random`. **Hier ändern sich die Zeitraffer-Titel einmalig**; neue Ausgangswerte im Bericht nennen.
5. Totes entfernen: `p.fireT`, `e.gone`, `G.isPaused`, `G.isTest`.

**Eingefrorene Schnittstelle** (nicht ändern, R3 läuft womöglich gleichzeitig): die Aufrufe `SP.ui.onPause(v)`, `SP.ui.onMissionEnd(r)`, `SP.ui.onWeapons()`; alle `SP.game.*`-Befehle samt Testgelände-Funktionen mit heutigen Namen und Rückgaben; `SP.drawShip/drawWeaponIcon/drawUpIcon`; die DOM-IDs `hud-*` und `data-act="toggleWeapon"`; die Rückgabe von `simulate`.

**Nicht anfassen:** `js/ui/shell.js`, `views.js`, `workshop.js`, `testpanel.js`, `js/data/*`, `js/model/*`, `css/`, `index.html`. Keine Zahl ändern, kein Effekt hinzufügen, keine Leistungsverbesserung (kommt in R5/R6).

**Abnahme:** Standardprüfung `OK`; Fingerabdruck identisch; nach Teilschritt 2 und 3 Zeitraffer-Titel identisch zu R1, nach Teilschritt 4 zweimal hintereinander identisch; Bilder von Mission 1 (Zeitraffer 20 s), Testgelände und Werkstatt ohne sichtbaren Unterschied zu vorher; `js/game/core.js` unter 350 Zeilen; `document.` kommt in `js/game/*` nur in `core.js` vor (Leinwand, Tastatur, Sichtbarkeit); `SP.save` wird in `js/game/*` und `js/gfx/*` nur gelesen.

**Abhängigkeiten:** R1.

---

### R3 – Oberfläche aufteilen, Handlungen benutzen

**Ziel:** `js/ui/shell.js` ist nach 2.2 auf vier Dateien verteilt; die Oberfläche schreibt den Spielstand nur noch über `SP.act`; die Werkstatt bleibt auf dem Handy flüssig.

**Dateien:** `js/ui/shell.js, views.js, workshop.js, testpanel.js`.

**Teilschritte** (nach jedem prüfen)
1. Verteilen: `shell.js` behält Bildschirmwechsel, `toast`, `btn`, `cr`, `plural`, `pct`, den Klick-Verteiler, Pause- und Missionsende-Fenster, `start/retry/next/quit`. Ansichten und Aktionen tragen sich ein: `SP.ui.views.<name> = function () { return html; }`, `SP.ui.actions.<name> = function (arg, el) { … }`. `views.js`: Kampagne, Hangar (mit Schiffsvorschau), Spielstand. `workshop.js`: Werkstatt, `weaponLine`, `heatText`, `energyText`, Icons, Ziehen-und-Ablegen. `testpanel.js`: `renderTest` und die `test*`-Aktionen.
2. Handlungen: jede Aktion, die heute `SP.save` ändert oder `pay` benutzt, ruft die passende `SP.act`-Handlung und zeigt je nach `why` den bisherigen Hinweistext. `pay` und `changed` entfallen; neu gezeichnet wird auf das Ereignis `save` hin. Plätze tauschen und leeren (heute direkte Zuweisungen in `onDrop` und `clearSlot`) laufen über `SP.act.swapSlots`/`unequip`.
3. Aufräumen: die überdeckte Variable `sel` im Hangar umbenennen (K1); Aktionen mit drittem Sonderparameter (`merge(a, el, b)`, `upAdd(arg, el, slot)`) bekommen eine klare innere Funktion; Helfer `esc()` einführen und für alles benutzen, was aus Daten in Attribute geschrieben wird (K5); Exportdateiname aus `SP.META`.
4. Leistung der Werkstatt: Icons je Waffenschlüssel und Größe einmal auf eine unsichtbare Leinwand zeichnen und von dort kopieren; beim Auswählen (`selW`, `selU`) nur Markierung und Detailfeld erneuern statt der ganzen Ansicht; die Scrollposition bleibt bei jeder Aktion erhalten.

**Eingefrorene Schnittstelle** (nicht ändern, R2 läuft womöglich gleichzeitig): `SP.ui.onPause`, `onMissionEnd`, `onWeapons` bleiben mit heutiger Wirkung bestehen; die Oberfläche benutzt `SP.game.*` und `SP.drawShip/drawWeaponIcon/drawUpIcon` mit heutigen Namen.

**Nicht anfassen:** `js/ui/hud.js`, `js/game/*`, `js/gfx/*`, `js/data/*`, `js/model/*` (fehlt dort eine Handlung, im Bericht melden statt selbst ergänzen – außer R2 läuft nachweislich nicht), `css/`, `index.html`, `js/main.js`. Keine Änderung an Aussehen, Texten oder Bedienung.

**Abnahme:** Standardprüfung `OK`; Fingerabdruck und Zeitraffer-Titel identisch; Bilder von Menü, Kampagne, Hangar, Werkstatt (mit Auswahl einer Waffe und eines Upgrades, Parameter `sel`), Spielstand, Testgelände ohne sichtbaren Unterschied; in `js/ui/*` kein Schreibzugriff auf `SP.save` und kein `SP.persist`; keine Datei in `js/ui/` über 300 Zeilen; die im Bericht dokumentierte Handprobe: Kaufen, Ausrüsten per Ziehen, Verschmelzen, Fusion per Ziehen, Upgrade einbauen und ausbauen, Zerlegen, Schiff kaufen und wählen, Bloom umschalten, Export und Import – jeweils über Entwicklerparameter oder im sichtbaren Browser.

**Abhängigkeiten:** R1.

---

### R4 – Schnittstelle Engine–Oberfläche umstellen

**Ziel:** Engine und Oberfläche reden nur noch nach 2.6 miteinander; Entwicklerhilfen liegen in `dev.js`; die Übergangsverweise sind weg.

**Dateien:** `js/game/core.js`, `js/gfx/render.js`, `js/ui/shell.js, hud.js, testpanel.js, views.js, workshop.js` (nur Aufrufstellen), `js/dev.js`, `js/main.js`.

**Inhalt**
1. Engine sendet `start, pause, weapons, hud, end` über `SP.emit`; `SP.ui.onPause/onMissionEnd/onWeapons` entfallen, `shell.js`, `hud.js` und `testpanel.js` melden sich mit `SP.on` an. `hud`-Ereignis höchstens 10-mal je Sekunde mit einem wiederverwendeten Objekt; `hud.js` schreibt nur bei Änderung.
2. Größe: `render.js` richtet sich nach dem tatsächlich verfügbaren Platz des Spielfelds; die Zahlen 330 und 760 verschwinden aus dem Skript.
3. Testgelände: Zustand und Funktionen gebündelt unter `SP.game.test`.
4. `SP.ui.start(idx)` wird öffentlich. `dev.js` übernimmt Entwicklerparameter, Selbsttest und Fingerabdruck aus `main.js` und benutzt `SP.ui.start` und `SP.ui.select(…)` statt versteckter Knöpfe und `querySelector(...).click()`. `main.js` enthält nur noch Fehlerleiste, `SP.load()`, `init`-Aufrufe und `SP.dev.run()`.
5. Verweise `SP.drawShip`, `SP.drawWeaponIcon`, `SP.drawUpIcon` entfernen; alle Aufrufer benutzen `SP.gfx.*`.

**Nicht anfassen:** `js/data/*`, `js/model/*`, `js/game/combat.js`, `enemies.js`, `js/gfx/shapes.js, shots.js, fx.js`, `css/`. Kein sichtbarer Unterschied, keine neuen Entwicklerparameter.

**Abnahme:** Standardprüfung `OK`; Fingerabdruck und Zeitraffer-Titel identisch zu R2; `SP.ui` kommt in `js/game/*` und `js/gfx/*` nicht vor; `SP.game.S` kommt in `js/ui/*` nicht vor; `js/main.js` unter 30 Zeilen; Testgelände auf breitem (900×900) und schmalem (420×900) Fenster wie vorher; Pause, Fortsetzen, Neustart, Missionsende mit „Nächste Mission" funktionieren (Handprobe oder Entwicklerparameter).

**Abhängigkeiten:** R2 und R3.

---

### R5 – Spielwerte und Verhalten der Engine in Daten und Tabellen

**Ziel:** Regel 2.4 gilt für die Engine; neue Skills, Gegner und Bosse brauchen keinen Eingriff in `update`.

**Dateien:** `js/game/core.js, combat.js, enemies.js`, `js/data/balance.js, ships.js, world.js`.

**Inhalt**
1. Alle Zahlen aus W2 nach `data` (`SP.TUNING` mit Gruppen wie `flug`, `wing`, `treffer`, `drop`, `bahn`; Skill-Parameter an `SHIPS[id].skill`; Boss-Parameter an `BOSSES[id]`; Schusstempo-Zuwachs je Mission, Testgelände-Gegner). Werte unverändert.
2. Tabellen statt ID-Abfragen: `SP.game.SKILLS[id] = { use(S), tick?(S, dt), invulnerable?, phased?, noHeat?, fireBoost?, speedBoost? }`; `SP.game.AI[name](e, dt, S)`; `SP.game.FIRE[typ](e, tempo, S)`; `SP.game.BOSS_AI[id](e, dt, S)`. `update`, `hurt` und das Zeichnen fragen nur noch die Schalter ab.
3. Leistung der Simulation: tote Einträge an Ort und Stelle entfernen statt `filter`; Trefferliste der Strahlen wiederverwenden; Zielsuche erneuert ihr Ziel höchstens alle 0,1 s je Geschoss **nur wenn** die Zeitraffer-Titel dabei gleich bleiben – sonst weglassen und im Bericht nennen.
4. `rollWeaponDrop` benutzt `SP.rng`.

**Nicht anfassen:** `js/gfx/*`, `js/ui/*`, `js/model/*` (außer Punkt 4 in `catalog.js`), `js/data/weapons.js`, `css/`.

**Abnahme:** Standardprüfung `OK`; Fingerabdruck identisch; Zeitraffer-Titel identisch zu R4 (ändert Punkt 4 die Reihenfolge der Zufallszahlen, die Abweichung im Bericht begründen und neue Ausgangswerte nennen); in `js/game/*` stehen keine Skill-, Gegner- oder Boss-IDs mehr außerhalb der Tabellen; Stichprobe: eine Zahl in `TUNING` ändern (z. B. Wingman-Schaden ×100) wirkt im Zeitraffer und wird zurückgenommen.

**Abhängigkeiten:** R4.

---

### R6 – Grafik: Geschossmaler, Effektsystem, Leistung

**Ziel:** Neue Waffen und Effekte lassen sich ergänzen, ohne `if`-Ketten zu verlängern; das Zeichnen hält sich an 2.7. Danach kann der VFX-Agent bauen.

**Dateien:** `js/gfx/shapes.js, shots.js, fx.js, render.js`, `js/data/weapons.js` (Feld `look`), `js/model/catalog.js` (nur: `look` für Fusionen aus den Zutaten zusammensetzen und prüfen).

**Inhalt**
1. Geschossaussehen aus Daten: Jede Basiswaffe nennt `look: { body, deco }`. `shots.js` hält benannte Maler für Körper (heute: Rakete, Dreiecksdrohne, Nadel, Raute, Kapsel, Kugel; bei Energieblasen Ring, Bolzen, volle Kugel) und Zusätze (Glutschweif, Wellenspur, Rotorpunkte, Außenring, Funkelkreuz, Zackenkranz, Seitenlinien, Halo) sowie die entsprechenden Strahl-Zusätze. Die heutige Rangfolge der Körper wird als Reihenfolge in den Daten festgehalten. Das Ergebnis ist bildgleich zu vorher.
2. `fx.js`: feste Vorräte wiederverwendeter Objekte mit Obergrenzen je Art; eine öffentliche Funktion je Effekt (`fx.explosion`, `fx.ring`, `fx.text`, `fx.funken`, `fx.shake`, `fx.banner`); optische Zahlen in einem `LOOK`-Block.
3. `render.js`: feste, benannte Ebenenfolge (Hintergrund, Gegner, Spieler, Drops, Leuchtebene, Texte, Bloom); Farbverläufe des Nebels einmal je Mission erzeugen; `gfx.quality` aus `save.bloom`; Obergrenzen der Effekte hängen an der Stufe.

**Nicht anfassen:** `js/game/*` (die Aufrufe von `fx.*` bleiben, wie R2 sie hinterlassen hat), `js/ui/*`, `js/data/balance.js, ships.js, world.js`, `css/`. Keine neuen Effekte, keine Änderung an Farben oder Formen.

**Abnahme:** Standardprüfung `OK`; Fingerabdruck und Zeitraffer-Titel identisch (Grafik darf die Simulation nicht berühren); Werkstatt-Bild mit allen 130 Icons ohne sichtbaren Unterschied zu vorher (Icons sind bis auf das Flackern der Strahlenden gleich); Testgelände-Bilder mit `mods=prisma,flamme,blase_drohne`, `mods=welle_rakete_drohne,gewehr_laser_rakete,kanone_welle` und `mods=supernova,photonenfaecher,napalm,kugelhagel,breit` ohne sichtbaren Unterschied; in `shots.js` kommt keine Basiswaffen-ID mehr in einer Bedingung vor.

**Abhängigkeiten:** R4.

---

### R7 – CSS ordnen

**Ziel:** Eine gegliederte Stildatei ohne doppelte und tote Regeln, Farben und Maße als Variablen – Grundlage für die UI-Überarbeitung.

**Dateien:** `css/style.css`.

**Inhalt:** Gliederung nach 2.2; mehrfach definierte Regeln (T6) zu je einer zusammenführen, wobei der heute wirksame Wert gilt; tote Regeln entfernen (`.mod`, `.stats`, `.or`, `.slot em`); Variablen in `:root` für die Farben (Hauptfarbe, Akzent, Gefahr, Erfolg, Credits, Text, gedämpfter Text, Flächen), Radien und die Breite der Testleiste; die Umbruchbreiten 480/759/760 oben in einem Kommentar erklären.

**Nicht anfassen:** alles außer `css/style.css`. Keine Klasse umbenennen, kein sichtbarer Unterschied.

**Abnahme:** Standardprüfung `OK`; Bilder aller Ansichten (Menü, Kampagne, Hangar, Werkstatt mit Auswahl, Spielstand, Mission im Zeitraffer, Testgelände) bei 420×900 und 1200×900 ohne sichtbaren Unterschied zu vorher; jede Regel steht genau einmal; `#4dd8ff` steht nur noch in `:root`.

**Abhängigkeiten:** R0. Läuft R3 gleichzeitig, vorher eigene Vergleichsbilder machen und Abweichungen in den von R3 bearbeiteten Ansichten gegenprüfen.

---

## 4. Prüfregeln

### 4.1 Sicherung vor jedem Schritt

Solange Git nicht nutzbar ist: Vor Beginn jeder Aufgabe `index.html`, `css/`, `js/`, `tools/` nach `C:\Users\ament\Starfall-Protocol-sicherung\<Aufgabe>-vorher\` kopieren (außerhalb des Projekts, damit der Server sie nicht ausliefert). Laufen zwei Aufgaben gleichzeitig, sichert jede nur ihre eigenen Dateien. Zurückgespielt werden nur die eigenen Dateien. Sobald Git nutzbar ist: je Teilschritt ein Commit, die Kopien entfallen.

### 4.2 Standardprüfung (nach jedem Teilschritt)

Aufruf: `powershell -ExecutionPolicy Bypass -File tools\pruefen.ps1` (ab R0; bis dahin die Einzelaufrufe mit dem Skript im Zwischenordner). Der Server muss laufen; antwortet er nicht, melden statt selbst dauerhaft starten.

| Nr. | Adresse (hinter `http://localhost:8080/`) | Fenster | erwartet |
|---|---|---|---|
| 1 | `?selftest=1` | 900×900 | Titel beginnt `SELFTEST OK`; Fingerabdruck wie Ausgangswert |
| 2 | `?test=0&sim=300&god=2&seed=1` | 520×900 | `"over":"win"`; Titel wie Ausgangswert |
| 3 | `?test=2&ship=aegis&mods=supernova,photonenfaecher,napalm,kugelhagel,breit&sim=400&god=1&seed=1` | 520×900 | ebenso |
| 4 | `?test=1&ship=corsair&mods=welle_rakete_drohne,gewehr_laser_rakete,kanone_welle,drohne&co=rail&eq=boost:2,gen:2,cooler:1&wcool=2&sim=400&god=1&seed=1` | 520×900 | ebenso |
| 5 | `?test=test&mods=prisma,flamme,blase_drohne&sim=20&seed=1` | 900×900 | Titel beginnt `SIM`, `"ended":false` |
| 6 | `?view=hangar&credits=9999` | 900×1400 | Titel unverändert (Spielname), keine Fehlerleiste |
| 7 | `?view=werkstatt&mods=laser,streu:2,welle_rakete&ups=3&credits=5000&sel=w\|laser:1` | 900×1400 | ebenso |
| 8 | `?view=kampagne`, `?view=spielstand`, ohne Parameter | 420×900 | ebenso |
| 9 | `file:///C:/Users/ament/Starfall-Protocol/index.html?selftest=1` | 900×900 | wie Nr. 1 |

Bei jeder Prüfung gilt zusätzlich: Fehlerleiste `#err` leer, keine Zeile mit `Uncaught` oder `SyntaxError` in der Konsole.

Ausgangslage vor R0 (ohne `seed`, deshalb nur dem Sinn nach vergleichbar): Nr. 1 `SELFTEST OK (25 Prüfungen)`; Nr. 2 Sieg nach 151,8 s, 62 Abschüsse; Nr. 3 Sieg nach 206,1 s, 82 Abschüsse; Nr. 4 Sieg nach 88,7 s, 103 Abschüsse; Nr. 5 läuft, 15 Abschüsse in 20 s; Nr. 6 und 7 ohne Fehler.

### 4.3 Was „identisch" heißt

- **Fingerabdruck** gleich = Waffenliste, Reihenfolge, Fusionswege, alle Waffenprofile und Schiffswerte sind unverändert. Er darf sich in keiner Aufgabe dieser Liste ändern.
- **Zeitraffer-Titel** gleich = die Simulation verläuft Bild für Bild gleich. Er darf sich nur in R2 Teilschritt 4 ändern (und in R5 Punkt 4, falls begründet).
- **Bilder** werden mit bloßem Auge verglichen (vorher/nachher nebeneinander); zufällige Effekte (Sterne, Partikel, Strahlende) zählen nicht.
- Was nicht automatisch prüfbar ist (Ziehen-und-Ablegen, Touch, Spielgefühl), wird im Bericht ausdrücklich als „von Hand geprüft" oder „nicht geprüft" genannt.

### 4.4 Gleichzeitige Arbeit

- Jeder Agent schreibt nur in die Dateien seiner Aufgabe. Braucht er eine Änderung außerhalb, meldet er sie im Bericht.
- Dateien werden in einem Zug in einen lauffähigen Zustand gebracht (erst die neue Datei füllen, dann die alte Stelle entfernen), nicht über viele Minuten halbfertig liegen gelassen.
- Zeigt eine Prüfung einen Fehler in einer fremden Datei (die Fehlerleiste nennt Datei und Zeile), zwei Minuten warten und wiederholen; besteht er weiter, melden, nicht selbst beheben.
- Nach dem Ende **beider** parallelen Aufgaben läuft die Standardprüfung noch einmal vollständig, bevor die nächste Aufgabe startet.

### 4.5 Übernahme des Prüfskripts

Ja, ins Projekt übernehmen – als `tools/shot.ps1` (ein Aufruf, ein Bild) und `tools/pruefen.ps1` (ganze Standardprüfung), siehe R0. Gründe: Das Skript liegt heute in einem Zwischenordner, der beim Neustart verschwinden kann; es enthält einen festen Pfad dorthin; und jeder Agent braucht dieselbe Prüfung. Ausgaben nach `tools/out/` (in `.gitignore`). Beim Veröffentlichen der Seite gehört `tools/` nicht dazu. Die Rollenbeschreibungen von QM und Refactoring sollten danach auf `tools\pruefen.ps1` verweisen.

---

## 5. Risiken und offene Punkte

### 5.1 Risiken

1. **Ein Arbeitsstand ohne Rücksprung.** Ein missglückter großer Schritt lässt sich nur aus der Kopie zurückholen. Gegenmittel: 4.1, Teilschritte, Fingerabdruck.
2. **Parallele Agenten stören einander die Prüfung** (R2/R3, R5/R6). Gegenmittel: 4.4; im Zweifel nacheinander.
3. **Wiederholbarer Zeitraffer gelingt nicht vollständig** (R0), etwa weil die Feldhöhe von der Fenstergröße abhängt. Dann fällt der stärkste Gleichheitsnachweis für R2 und R5 weg; es bleiben Fingerabdruck, Sieg/Niederlage und Bildvergleich. R0 muss das im Bericht klar sagen.
4. **Reihenfolge von `MODULES` und IDs erzeugter Fusionen** tragen Bedeutung und stehen in Spielständen. Ein unbedachtes Umsortieren in R1 ändert Zerlegen, Fusionsergebnis und Inventarreihenfolge. Der Fingerabdruck deckt das auf.
5. **Bildgleichheit in R6 und R7** wird nur mit dem Auge geprüft. Kleine Abweichungen können durchrutschen. Für R6 ist das Werkstatt-Bild mit allen Icons der beste Nachweis.
6. **Die Handlungen ändern ein Fehlverhalten mit Absicht** (S4: Credits weg bei fehlgeschlagener Fusion). Das ist die einzige beabsichtigte Verhaltensänderung des Refactorings.
7. **Rollenbeschreibungen veralten.** `.claude/agents/*.md` nennen die alten Dateinamen und „Spielwerte bleiben in `js/data.js`". Nach R1 müssen sie angepasst werden, sonst arbeiten neue Agenten gegen die Struktur. Ebenso `SPIELDEFINITION.md` Zeile 11.
8. **Einzelseite:** Wie die gehostete Fassung heute entsteht, geht aus dem Projekt nicht hervor (`dist/` ist leer). Die Struktur ist so angelegt, dass mechanisches Einsetzen genügt; ein Skript dafür (`tools/buendeln.ps1`) ist eine kleine Zusatzaufgabe, sobald der Weg feststeht.

### 5.2 Offene Entscheidungen (nicht Teil des Refactorings)

- **Git freischalten?** Ein Befehl des Auftraggebers (`git config --global --add safe.directory C:/Users/ament/Starfall-Protocol`) macht das vorhandene Repository nutzbar. Der vorhandene Commit ist älter als der jetzige Stand; als Erstes wäre der aktuelle Stand einzuchecken.
- **Waffenplätze je Schiff oder gemeinsam?** Heute gemeinsam (`save.slots`), Waffenkühler aber je Schiff. Falls getrennt gewünscht: neue Spielstand-Version mit Umrechnung – eigene Aufgabe nach R1.
- **Weitere Waffen-Upgrades** verlängern den Waffenschlüssel (2.8). Erst umsetzen, wenn ein drittes Upgrade beschlossen ist.
- **Qualitätsstufen** über „Bloom an/aus" hinaus brauchen ein neues Feld im Spielstand und eine Einstellung in der Oberfläche – gemeinsam mit VFX und UI/UX festlegen.
