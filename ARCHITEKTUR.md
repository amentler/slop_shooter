# Architekturkonzept

Stand: 23.12.2026, zweite Fassung – gilt für den zusammengeführten Stand `main` (Commit `50e9ab1`) mit Ton, Missionen 4–6, Gelände und den QM-Korrekturen. R0, R1 und R2 sind umgesetzt; Abschnitt 1 beschreibt den Stand davor, der Stand nach R2 steht am Ende der Aufgabe R2.
Was das Spiel können soll, steht in `SPIELDEFINITION.md`; was umgesetzt und geprüft ist, in `TODO.md`; Effekte in `VFX.md`, Bedienung in `UIUX.md`, Befunde in `QM.md`.
Diese Datei beschreibt, **wie der Code gebaut ist und gebaut werden soll**, enthält die Aufgabenliste für das Refactoring (R0–R7) und legt fest, wann die Aufgaben aus `VFX.md` und `UIUX.md` laufen dürfen und in welchen Dateien ihre Funktionen dann liegen.
Der Spielname kommt hier absichtlich nicht vor (er wird geändert, siehe 2.9).

Stellen im Code sind über **Funktionsnamen** benannt, nicht über Zeilen – mehrere Agenten ändern die Dateien laufend.

Inhalt: 1 Ist-Analyse · 2 Zielstruktur und Regeln · 3 Aufgabenliste R0–R7 · 4 Zuordnung VFX/UI · 5 Prüfregeln und Arbeit in Worktrees · 6 Risiken und offene Punkte

---

## 1. Ist-Analyse

### 1.1 Dateien und Verantwortlichkeiten

| Datei | Zeilen | tatsächlicher Inhalt |
|---|---|---|
| `index.html` | 65 | Drei Bildschirme (`scr-menu`, `scr-panel`, `scr-game`), HUD-Gerüst, sechs `<script>`-Tags. Spielname fest in `<title>`, `<h1>` und Suchbeschreibung. |
| `css/style.css` | 213 | Alle Stile. In fünf Schüben angehängt; spätere Blöcke überschreiben frühere. |
| `js/data.js` | 563 | Drei getrennte Funktionsblöcke: (1) Spieldaten – Attribute, Ausrüstung, Schiffe, Waffen, Drops, 15 Gegner, 6 Bosse, Gelände-Regeln, 6 Level mit Wellen und Gelände – und einige Hilfsfunktionen; (2) Farbtabelle, die `MODULES` nachträglich überschreibt; (3) drei neue Basiswaffen samt Programm, das 85 Fusionen nach Regeln erzeugt. |
| `js/save.js` | 440 | Spielstand (laden, umrechnen, speichern, Export/Import, Ablage unlesbarer Stände), Waffenschlüssel, Inventar und Waffenplätze, Verschmelzen/Teilen/Fusion/Zerlegen, Waffen-Upgrades, Waffen-Drop-Würfel, Schiffswerte, Waffenprofil, Hitzebilanz, Bewaffnung. |
| `js/audio.js` | 456 | Ton und Musik, im Browser erzeugt. In sich geschlossen, eigene Begrenzung der Stimmen. |
| `js/game.js` | 1724 | Eine einzige Funktion mit allem: Silhouetten, Eingabe, Leinwandgröße, Zustand des Testgeländes, Missionsstart/-ende, Drops, Schaden, Geschoss- und Strahlzeichnung, Inventar-Icons, Flugbahnen, Skills, Verhalten von 6 Bossen und 15 Gegnern, Zusatzzeichnung der Gegner, Gelände (Simulation, Kollision, Texturen, Zeichnen), Simulation, Szene, Bloom, HUD (DOM), Zeitraffer. |
| `js/ui.js` | 637 | Bildschirmwechsel, alle Ansichten als HTML-Zeichenketten, Ziehen-und-Ablegen, alle Aktionen (inkl. Preisprüfung und direktem Schreiben in den Spielstand), Lautstärke, Testgelände-Leiste, Pause- und Missionsende-Fenster. |
| `js/main.js` | 283 | Start, Fehlerleiste, Entwicklerparameter, Tonprüfung, Selbsttest (53 Prüfungen, zählt selbst). |
| `tools/qm/` | 4 Dateien | Prüfwerkzeuge der QM (`qmrun.ps1`, `qmgame.ps1`, `qm_api.html`, `qm_ui.js`); beide Skripte enthalten noch den festen Pfad eines Zwischenordners. |
| `serve.ps1` | 40 | Lokaler Server; liefert den ganzen Projektordner aus, also auch jede Arbeitskopie unter `.claude/worktrees/`. |

Es gibt 130 Waffen: Pistole, 9 Basiswaffen, 36 Zweier-Fusionen (15 von Hand, 21 erzeugt), 84 Dreifach-Fusionen (20 von Hand, 64 erzeugt).

### 1.2 Tatsächliche Schnittstellen über `window.SP`

**Daten (`data.js`)** – Konstanten: `ATTR_MAX, ATTR_PTS, MAX_SLOTS, ATTRS, EQ_MAX_LVL, EQ_STEP, EQ_UP, EQUIP, ENERGY, WCOOL, PICKUP_REACH, SHIPS, WEAPON_MAX_LVL, LVL_DMG, HEAT, HEAT_RESUME, WUP_MAX, WUP, MODULES, DROP_EVERY, WING_MAX, PICKUPS, WEAPON_DROP, ENEMIES, BOSSES, TERRAIN, LEVELS`. Funktionen: `attrCost`, `eqUpCost`, `wcoolCut`, `wcoolUpCost`, `fusionRoutes`.

**Spielstand und Regeln (`save.js`)**
- Zustand: `SP.save` (von überall les- und schreibbar), `EQ_KINDS`, `EQ_SLOT`, `CO_SLOT`; Helfer `has(objekt, schlüssel)`.
- Speichern: `load`, `persist`, `exportSave`, `importSave`, `resetSave`, `completedCount`, `brokenSave`, `dropBrokenSave`.
- Schlüssel: `key(id, stufe, rate, crit)`, `parseKey(k)`.
- Inventar/Plätze: `invCount, invAdd, findKey, fixSlots, activeSlots, freeCount, hasCopilot, coSlot, equip, equipCo, clearCo`.
- Herstellen: `mergePartner, canMerge, merge, split, fuseRoute, fuseLevel, fusionOf, fuse, unfuse`.
- Upgrades: `canUp, applyUp, removeUp`. Drops: `rollWeaponDrop`.
- Schiff: `attrPoints, addAttrPoints, newShip, attrAmp, shipStats`.
- Waffen: `buildWeapon`, `heatInfo`, `loadout`, `shipLoadout`.

**Ton (`audio.js`)** – `SP.audio`: `play(name, opt)`, `shot(waffe)`, `beam(waffe)`, `flags(überhitzt, energieLeer, skillBereit)`, `music(stimmung)`, `begin`, `pause(an)`, `sim(an)`, `setVolume(art, 0..3)`, `getVolume(art)`, `LEVELS`, `unlock`, `stats`, `selftest`. Jeder Aufruf ist gefahrlos, auch ohne Web Audio und im Zeitraffer. `setVolume` schreibt selbst in `SP.save.volFx`/`volMu`.

**Engine (`game.js`)**
- `SP.game`: `init, start(idx|'test'), stop, setPaused, isPaused, skill, toggleWeapon, grant, weapons, stats, simulate(sek, god)`; Testgelände: `isTest, getTestMods, setTestMods, testLvl, testCo, testUp`.
- Direkt an `SP`: `drawShip`, `drawWeaponIcon`, `drawUpIcon`.

**Oberfläche (`ui.js`)** – `SP.ui`: `init, show, render`, dazu drei Rückrufe für die Engine: `onPause`, `onMissionEnd`, `onWeapons`.

**Wer ruft wen**
- UI → Engine: Befehle auf `SP.game`, die drei Zeichenfunktionen.
- Engine → UI: `SP.ui.onPause` (in `G.setPaused`), `SP.ui.onMissionEnd` (in `finish`), `SP.ui.onWeapons` (in `weaponButtons`). Die Engine schreibt außerdem selbst ins DOM (`weaponButtons`, `hud`).
- Engine → Ton: rund 20 direkte Aufrufe von `SP.audio.*` (in `G.start`, `G.stop`, `G.setPaused`, `finish`, `spawnBoss`, `kill`, `applyPickup`, `hurt`, `shoot`, `hitEnemy`, `updateBeam`, `useSkill`, `update`, `G.simulate`). UI → Ton: `SP.audio.play` in den Aktionen und im Klick-Verteiler.
- Engine → Spielstand: schreibt direkt in `finish` und `applyPickup`; liest `SP.save.bloom` in jedem Bild.
- UI → Spielstand: schreibt direkt in `pay`, `onDrop`, `selectShip`, `buyEq`, `upEq`, `upWcool`, `buyWcool`, `clearSlot`, `bloom`; über `SP.audio.setVolume` in `vol`.
- `main.js` → alles: ersetzt `SP.persist` durch eine leere Funktion, schreibt in den Spielstand, startet Missionen und löst Aktionen über erzeugte, versteckte Knöpfe aus.

### 1.3 Datenmodell

**Spielstand, Version 3** (`fresh` in `save.js`), abgelegt in `localStorage` unter `starfall-protocol-save-v1` (der Schlüssel trägt trotz Format v3 die Endung `-v1`); ein unlesbarer Inhalt wird unter `…-defekt` aufgehoben:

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
  wing: 0..4, bloom: true|false,
  volFx: 0..3, volMu: 0..3 }               // fehlt in alten Ständen: 2
```

Besonderheiten, die man kennen muss:
- `slots` gilt für **alle** Schiffe gemeinsam; ein Schiff nutzt die ersten `SHIPS[id].slots` Einträge, Index `MAX_SLOTS` ist der Co-Pilot. `wcool` dagegen gehört zum Schiff. Ob Waffenplätze je Schiff getrennt sein sollen, ist eine Spielregel-Frage (6.2), kein Refactoring.
- `normalize` ist die einzige Stelle, die fremde Daten annimmt. Es rechnet v1 und v2 um, macht aus früheren Schiffsattributen `rate`/`crit` Upgrades und verwirft Schlüssel, die keine eigenen Einträge der Datentabellen sind (`SP.has`).
- **Waffenschlüssel:** `"id:stufe"` oder `"id:stufe:feuerrate:krit"` (z. B. `gewehr:2:3:1`). Die Langform entsteht nur, wenn ein Upgrade eingebaut ist; gleiche Schlüssel stapeln sich. `parseKey` begrenzt Stufe (1..10) und Upgrades (0..10) und liefert `null` für unbekannte IDs.
- **IDs erzeugter Fusionen** sind die Basis-IDs in fester Reihenfolge, mit `_` verbunden (`kanone_welle`, `gewehr_laser_drohne`; Reihenfolge: kanone, gewehr, streu, laser, blase, flamme, welle, drohne, lader – `SP.BASE_ORDER`). Diese IDs stehen in Spielständen. **Die Reihenfolge darf nie geändert, nur hinten ergänzt werden.** Raketen gibt es nicht mehr; ihre Kennungen aus alten Spielständen wandelt `SP.migrateKey` beim Laden um.
- **Reihenfolge von `MODULES`** ist bedeutungstragend: Sortierung im Inventar, Wahl des Kerns beim Erzeugen, `fusionOf` (erster Treffer), Zerlegen (erster Weg).
- **Level** tragen neben `waves` optional `terrain: [...]` (Meteoritenfelder, Gänge, Plattformen); die Regeln dazu stehen in `SP.TERRAIN`. Gegner tragen Zusatzfelder (`gun, lay, guard, split, bay, fuse, blast, solid`), die das jeweilige Verhalten in `enemyAI` auswertet.

**Abgeleitete Werte** (nie gespeichert): `shipStats(id, extra)`, `buildWeapon(k, st)` (trägt zugleich Laufzeitzustand `fireT`, `on`, `flip`), `loadout(...)`.

### 1.4 Schwächen

**Struktur**
- S1 `game.js` ist eine einzige Funktion mit 1724 Zeilen und einem gemeinsamen Zustand `S`. Fast jede Aufgabe aus `VFX.md` ändert `render`, dazu `update`, `kill`, `hurt`; Leveldesign, Ton und Balancing arbeiten in derselben Datei. Jede parallele Arbeit endet beim Zusammenführen in derselben Funktion.
- S2 Engine und Oberfläche hängen gegenseitig aneinander: Engine ruft `SP.ui.*`, baut HUD-HTML mit `data-act` (`weaponButtons`), schreibt HUD-Stile in **jedem** Bild (`hud`) und kennt Breite und Umbruch der Testleiste (`330`/`760` in `resize`, doppelt im CSS).
- S3 Der Spielstand wird von überall geschrieben (Liste in 1.2). Preis- und Freischaltregeln stehen in der UI. Auch `SP.audio.setVolume` schreibt in den Spielstand.
- S4 Daten und Programm sind vermischt: `data.js` nennt sich „reine Konfiguration", enthält aber `fusionRoutes` und das Erzeugerprogramm. Umgekehrt stehen Daten in `save.js` (`EQ_KINDS`, `EQ_SLOT`) und in `game.js` (`LANCE`, `TESTLVL`, Silhouetten).
- S5 Zeichenfunktionen, die die UI braucht (`drawShip`, `drawWeaponIcon`, `drawUpIcon`), liegen in der Engine und hängen direkt an `SP`.
- S6 Entwicklerhilfen greifen in Interna: `SP.persist` wird überschrieben; Missionsstart, Auswahl und Tonprüfung laufen über erzeugte Knöpfe und `querySelector(...).click()`; Testgelände-Zustand und `simulate` leben in der Engine.
- S7 Zwei Namen sind doppelt vergeben oder kollidieren demnächst: `TEX` gibt es im Gelände-Zeichenblock bereits, `VFX.md` Aufgabe 7 will `TEX` neu anlegen. `explosion`, `ring`, `text` werden von Simulation, Bossen und Gelände direkt in `S.parts`/`S.rings` geschrieben; `VFX.md` Aufgabe 1 baut daneben `part`/`boom`.

**Spielwerte außerhalb der Daten** (`SPIELDEFINITION.md` behauptet das Gegenteil)
- W1 Pistolen-Grundwerte in `buildWeapon` (Schaden 10, Frequenz 3, Tempo 560, Streuung 0,012, Krit 0,05); Schildverzögerung 2,6 in `shipStats`.
- W2 In der Engine: Skills (`useSkill`, Tempo- und Feuerfaktoren in `update`), Wingmen, Kollisionsschaden, Reflexion, Krit ×2, Explosions-Nebenschaden, Branddauer, Zielsuche, Raketenbeschleunigung, Wellenbahn (`steerShot`, `shoot`), Drop-Anziehung und Einsammelradius, Flugverhalten, Energieanteil Schub, Gegner-Schusstempo je Mission (`lvlV`), alle Zahlen in `bossAI` und `enemyAI`, `LANCE`, Testgelände-Gegner.
- W3 Verhalten ist an IDs im Code gebunden: Skill-IDs in `useSkill`, `hurt`, `update`, `render`; die vier alten Bewegungsarten als Zeichenketten in `update`, die neuen in `enemyAI`; Bosse in `bossAI`; Drop-Sonderfälle in `applyPickup`; Geschossaussehen als lange `if`-Kette über Basiswaffen-IDs in `drawShot` und `drawBeam`.

**Totes und Überholtes**
- T1 `MODULES[*].cat`, `craft` und `m.prio` liest niemand; `gen: true` ebenfalls nicht.
- T2 Die `color`-Werte der von Hand definierten Waffen werden vom Farbblock überschrieben und sind wirkungslos; die drei neuen Basiswaffen tragen ihre Farben dagegen direkt – zwei Verfahren nebeneinander.
- T3 `buildWeapon`: `ox: 0` und `upCrit` ungenutzt, `fireT: 0.3` wird in `loadout` überschrieben; `w.cooled` ungenutzt.
- T4 Engine: `p.fireT`, `G.isPaused`, `G.isTest` ungenutzt.
- T5 Veraltete Kommentare in `fresh` (`eq: {boost, shield, gen}`, `"id:stufe"`), über `SHIPS` (nur drei Zusatzplatz-Arten) und über `refreshStats`.
- T6 CSS: `.mod`, `.mod .acts`, `.stats`, `.or`, `.slot em` ohne Verwendung; `--c` nur einmal benutzt. Mehrfach definierte Regeln: `.bar`, `.slots`, `.slot`, `.ships`, `.pips`, `#hud-test`. Die Hauptfarbe `#4dd8ff` steht 23-mal fest im CSS.
- T7 Leerer Ordner `dist/`.

**Leistung (Handy)**
- L1 Pro Bild: mehrere `filter`-Aufrufe erzeugen neue Listen (`update`); je Strahl eine Trefferliste samt `sort` und neue Strahl-Objekte (`updateBeam`); zwei Farbverläufe (`render`); Zielsuche durchsucht je Geschoss alle Gegner (`steerShot`); `hud` schreibt jedes Bild sechs Stile.
- L2 Die Werkstatt baut bei **jedem** Klick die ganze Ansicht neu (`UI.render`) und zeichnet dabei mindestens 130 Icons neu, jedes mit eigenem `buildWeapon`. `fuseLevel` läuft für 120 Rezepte × bis zu 10 Stufen, und `fusionRoutes`/`fusionOf` durchsuchen jedes Mal alle 130 Waffen.
- L3 Bloom kopiert die volle Leinwand siebenmal pro Bild; einzige Stellschraube ist an/aus.

Erledigt seit der ersten Fassung: Fusion bucht erst nach Erfolg ab (`fused`); der Selbsttest zählt selbst; doppelt ausgerüstete Waffen nach Schiffswechsel; Erkennung der Co-Pilot-Waffe am Namen.

### 1.5 Versionskontrolle

Git ist nutzbar. Stand ist `main`; Umsetzer arbeiten in Arbeitskopien unter `.claude/worktrees/<name>/` auf eigenen Zweigen, die Hauptsitzung führt zusammen. Die Regeln dazu stehen in 5.4.

---

## 2. Zielstruktur und Regeln

### 2.1 Randbedingungen

- Kein Build-Schritt, keine Module, keine Fremdbibliotheken. Klassische `<script src>`-Tags, ein Namensraum `window.SP`.
- Läuft von `file://` und vom Server. Deshalb: kein dynamisches Nachladen, keine Web Worker aus Dateien, alle Skripte stehen als zusammenhängender Block am Ende von `index.html`. `fetch` kommt nur in Prüfhilfen vor (`dev.js`), nie im Spiel.
- Für die gehostete Einzelseite müssen sich alle Dateien rein mechanisch in eine HTML-Datei einsetzen lassen (CSS in `<style>`, jedes Skript in `<script>`, gleiche Reihenfolge). Deshalb darf kein Skript `</script>` als Text enthalten und keines seinen eigenen Dateipfad kennen.
- Vorhandene Spielstände (v1–v3, jetziger `localStorage`-Schlüssel) bleiben ladbar. Dieses Refactoring ändert das Format nicht.
- Handy-Leistung hat Vorrang vor Eleganz: in der Bildschleife keine neuen Objekte, keine DOM-Schreibzugriffe ohne Änderung.

### 2.2 Dateien

Reihenfolge = Ladereihenfolge in `index.html`. Eine Datei darf **beim Laden** nur benutzen, was über ihr steht; **zur Laufzeit** (in Funktionen) darf sie nach den Regeln in 2.3 auch später Geladenes aufrufen.

| Datei | Verantwortung | hängt an `SP` |
|---|---|---|
| `js/core.js` | Namensraum, Ereignisse, Zufall, kleine Helfer (`has`, `clamp`, `rand`). Kein Spielwissen. | `on, emit, rng, has, util` |
| `js/data/meta.js` | Name des Spiels, Speicherschlüssel (aktuell und frühere), Name der Exportdatei. | `META` |
| `js/data/balance.js` | Attribute, Zusatzgeräte, Energie, Hitze, Waffenkühler, Waffen-Upgrades, Drops, Preise, dazu alle Spielwerte der Engine. | `ATTRS, EQUIP, EQ_KINDS, EQ_SLOT, ENERGY, HEAT, WCOOL, WUP, PICKUPS, WEAPON_DROP, TUNING, …` |
| `js/data/ships.js` | Schiffe samt Skill-Parametern. | `SHIPS` |
| `js/data/weapons.js` | Pistolen-Grundwerte, Basiswaffen, von Hand definierte Fusionen (Farben direkt am Eintrag), Eigenschaften-Tabelle für regelbasierte Fusionen. | `WEAPON_BASE, MODULES, TRAITS, BASE_ORDER` |
| `js/data/world.js` | Gegner, Bosse (mit Verhaltensparametern), Gelände-Regeln. | `ENEMIES, BOSSES, TERRAIN` |
| `js/data/levels.js` | Die Missionen: Wellen und Gelände je Level, Testgelände-Level. | `LEVELS, TESTLVL` |
| `js/model/catalog.js` | Waffenschlüssel; erzeugt die regelbasierten Fusionen; Verzeichnis aller Fusionswege (einmal berechnet); prüft die Daten beim Start. | `key, parseKey, fusionRoutes, fusionOf, rollWeaponDrop` |
| `js/model/stats.js` | Abgeleitete Werte, ohne Seiteneffekte: Schiffswerte, Waffenprofil, Bewaffnung, Hitzebilanz. | `attrPoints, attrAmp, shipStats, buildWeapon, loadout, shipLoadout, heatInfo` |
| `js/model/save.js` | Spielstand: neu, umrechnen, laden, speichern, Export/Import, unlesbare Stände. Einzige Stelle mit `localStorage`. | `save, load, persist, exportSave, importSave, resetSave, completedCount, brokenSave, dropBrokenSave` |
| `js/model/inventory.js` | Inventar, Waffenplätze, Verschmelzen, Teilen, Fusion, Zerlegen, Upgrades ein-/ausbauen – ohne Credits, ohne Speichern. | `invCount … removeUp` (Namen wie bisher) |
| `js/model/actions.js` | Alle Vorgänge, die den Spielstand ändern, als abgeschlossene Handlungen: prüfen, ändern, speichern, melden. | `act.*`, `commit` |
| `js/audio.js` | Ton und Musik. Bleibt eine Datei und bleibt, wo sie ist. Liest die Lautstärke aus dem Spielstand, schreibt nie hinein. | `audio.*` |
| `js/gfx/shapes.js` | Zeichen-Grundlagen: Silhouetten aller Schiffe, Gegner und Bosse, `sym`, `star`, `poly`, `neon`, Körper mit Füllung, Schiff, Upgrade-Icon. Nutzbar von Engine und UI. Legt als erste Grafikdatei `SP.gfx` und `SP.gfx.view` an. | `gfx.view, gfx.SHAPES, gfx.poly, gfx.neon, gfx.drawBody, gfx.drawShip, gfx.drawUpIcon` |
| `js/gfx/textures.js` | Vorgerenderte Kacheln und Sprites mit festem Zufallsstartwert: `texCanvas`, `seeded`, `hullPattern`, `rockSprite`; später Texturvorrat und Gegner-Sprites. | `gfx.TEX, gfx.buildTextures, gfx.buildSprites` |
| `js/gfx/shots.js` | Aussehen von Geschossen und Strahlen, Waffen-Icon. | `gfx.drawShot, gfx.drawBeam, gfx.drawWeaponIcon` |
| `js/gfx/fx.js` | Effekte ohne Einfluss auf das Spiel: Partikel, Ringe, Texte, Erschütterung, Banner, Explosionsstufen, Zeitplan für Abfolgen; Qualitätsstufe und Obergrenzen; Prüfhilfe `demo`. | `fx.*` |
| `js/gfx/background.js` | Kulisse: Sterne, Nebel, Level-Stimmung. | `gfx.buildBg, gfx.drawBg` |
| `js/gfx/terrain.js` | Gelände zeichnen: `drawRock`, `drawGang`, `drawSlab`, `drawTerrain`, `drawSolid`. | `gfx.drawTerrain, gfx.drawSolid` |
| `js/gfx/enemies.js` | Gegner und Bosse zeichnen: Grundkörper, Zusatzzeichnung je Typ (`enemyDraw`, `shieldArc`), Warnlinien der Bosse. | `gfx.drawEnemies` |
| `js/gfx/render.js` | Leinwand und Größe, Szene in fester, benannter Ebenenfolge, Spieler, Drops, Bloom. | `gfx.init, gfx.resize, gfx.render, gfx.view, gfx.layers` |
| `js/game/core.js` | Missionszustand, Start/Stopp/Pause, Bildschleife, Eingabe, Zeitraffer, Einstellungen des Testgeländes; bis R4 auch Simulations-Pilot und Effekt-Prüfhilfen. | `game.*` (öffentliche Befehle), `game.S`, `game.sys` |
| `js/game/combat.js` | Spieler, Energie, Hitze, Feuern, Geschosse, Flugbahnen, Treffer, Schaden, Drops, Skills, Wingmen. | `game.sys.*`, `game.SKILLS` |
| `js/game/enemies.js` | Wellen, Erzeugen, Bewegung und Feuer aller Gegnertypen (`enemyAI`, `splitEnemy`), Gegnergeschosse (`eShot`, `fan`). | `game.sys.*`, `game.AI, game.FIRE` |
| `js/game/bosses.js` | Bosse: `spawnBoss`, `burst`, `bossAI` aller sechs, `bossPhase`, `lances`. | `game.BOSS_AI` |
| `js/game/terrain.js` | Gelände als Spielregel: `initTerrain`, `startTerrain`, `spawnRock`, `updateTerrain`, `addGun`, Kollision (`terrainHit`, `terrainRay`, `pbTerrain`, `ebTerrain`, `terrainPush`, `gangEdge`, `terrainBusy`). | `game.sys.*` |
| `js/ui/shell.js` | Bildschirmwechsel, Hinweis-Einblendung, Aktionsverteiler (`data-act`), Pause- und Missionsende-Fenster, HTML-Helfer. | `ui.init, ui.show, ui.render, ui.start, ui.select, ui.toast, ui.actions, ui.views` |
| `js/ui/hud.js` | HUD im Flug: Balken, Waffenschalter, Bossbalken, Skill-Knopf. | – (hört auf Ereignisse; bis R4 über `game.sys.hud`, `game.sys.weaponButtons`) |
| `js/ui/views.js` | Ansichten Kampagne, Hangar, Spielstand (mit Lautstärke und Bloom) und ihre Aktionen. | trägt sich in `ui.views`/`ui.actions` ein |
| `js/ui/workshop.js` | Werkstatt: Waffenplätze, Inventar, Details, Kauf, Rezepte, Ziehen-und-Ablegen. | ebenso |
| `js/ui/testpanel.js` | Seitenleiste des Testgeländes. | ebenso |
| `js/dev.js` | Entwicklerparameter der Adresszeile, Selbsttest, Tonprüfung, Fingerabdruck. | `dev.run` |
| `js/main.js` | Start: Fehlerleiste, `load`, `init`, `dev.run`. | – |
| `css/style.css` | Alle Stile, eine Datei, gegliedert in benannte Abschnitte: Variablen, Grundelemente, Menü, Panels, Hangar, Werkstatt/Inventar, Spiel/HUD, Testgelände. | |
| `tools/` | Prüfskripte (siehe 5), `tools/qm/` die Werkzeuge der QM. Gehört nicht zur gehosteten Seite. | |

33 Skriptdateien sind für `file://` und einen Server unkritisch; für die Einzelseite werden sie ohnehin eingesetzt. Keine Datei soll über etwa 400 Zeilen wachsen; wird eine größer, ist das ein Zeichen für eine fehlende Trennung (Rückfrage an den Architekten).

### 2.3 Schichten und Abhängigkeiten

```
core → data → model → audio, gfx → game → ui → dev/main
```

- `data/*`: nur Werte und Texte. Keine Funktionen außer reinen Formeln zu den Werten daneben (`attrCost`, `eqUpCost`, `wcoolCut`, `wcoolUpCost`). Kein Zugriff auf `SP.save`, DOM oder Canvas.
- `model/*`: kein DOM, kein Canvas, kein `SP.game`, kein `SP.ui`, kein `SP.audio`. Muss ohne Bildschirm prüfbar sein (Selbsttest).
- `audio.js`: Ausgabe ohne Rückwirkung. Kennt weder Engine noch UI; liest `SP.save.volFx/volMu`. Engine und UI rufen `SP.audio.*` direkt auf (kein Umweg über Ereignisse – Schüsse und Treffer sind zu häufig dafür).
- `gfx/*`: zeichnet, entscheidet nichts. `shapes.js`, `textures.js` und `shots.js` kennen weder Engine noch DOM-Elemente der Seite (sie bekommen einen Zeichenkontext übergeben). Die übrigen lesen den Missionszustand, ändern aber nur ihre eigenen Effektfelder.
- `game/*`: darf `model` lesen, `SP.act` aufrufen, `gfx`/`fx`/`audio` benutzen. Kein `document`, außer der Eingabe an der Leinwand in `core.js`. Kennt `SP.ui` nicht.
- `ui/*`: darf `model` lesen, `SP.act` und die Befehle von `SP.game` aufrufen, `gfx.draw*` für Vorschauen und `SP.audio.play` für Bedienklänge benutzen. Liest nie `SP.game.S`.
- `dev.js`: darf alles, steht aber allein; kein anderer Code hängt von ihm ab.

### 2.4 Wo Spielwerte stehen

- Jede Zahl, die den Spielverlauf beeinflusst, steht in `js/data/*`. Die Engine liest sie von dort (`SP.TUNING.flug`, `SP.TUNING.wing`, `SP.SHIPS[id].skill`, `SP.BOSSES[id]`, `SP.ENEMIES[id]`, `SP.TERRAIN` …). Die Zahlen aus W1 und W2 wandern dorthin.
- Rein optische Zahlen (Partikelzahl, Linienbreite, Dauer und Farben von Effekten, Lautstärken einzelner Klänge) stehen in der jeweiligen `gfx`-Datei bzw. in `audio.js` oben in einem benannten Block, nicht verstreut im Code.
- Farben der Waffen stehen am Waffeneintrag: `color: ['#Haupt', '#Kern', '#Glut']` (Kern und Glut optional).
- Texte, die der Spieler liest, stehen bei den Daten (Namen, Beschreibungen, Ansagen wie `TERRAIN.warn`) oder in `ui/*` (Beschriftungen, Hinweise). `model` und `game` erzeugen keine fertigen Sätze für Menüs; sie melden Schlüsselwörter (2.5). Ausnahme: Einblendungen im Spielfeld (Banner, „ÜBERHITZT").
- Der Spielname steht nur in `SP.META` und im statischen Teil von `index.html`.

### 2.5 Wer den Spielstand ändern darf

- **Nur `js/model/*` schreibt in `SP.save`.** UI, Engine, HUD und Ton lesen ihn höchstens.
- Jede Änderung von außen läuft über eine Handlung in `SP.act`. Eine Handlung prüft alle Voraussetzungen (Credits, Freischaltung, Platz, Bestand), ändert erst dann, speichert und meldet. Bezahlen und Herstellen sind **eine** Handlung.
- Rückgabe immer `{ ok: true, … }` oder `{ ok: false, why: 'credits' | 'locked' | 'full' | 'none' | 'level' | 'nofusion' | 'max' }`. Den deutschen Hinweis und den Klang dazu wählt die UI.
- `SP.commit()` = speichern + Ereignis `save`. Nur `actions.js` ruft es auf.
- Die Funktionen in `inventory.js` (`merge`, `fuse`, …) bleiben als Bausteine ohne Credits und ohne Speichern erhalten; Selbsttest und `actions.js` benutzen sie.
- Entwicklermodus: `SP.saveReadonly = true` verhindert das Speichern (statt `SP.persist` zu überschreiben).

Handlungen (Mindestumfang): `selectShip, buyShip, buyAttr, buyEq, upEq, buyWcool, upWcool, buyWeapon, equip(k, platz), unequip(platz), swapSlots(a, b), merge(a, b), split(k), fuse(id), fusePair(ka, kb), unfuse(k), applyUp(k, art, platz), removeUp(k, art, platz), setBloom(v), setVolume(art, v), importSave(text), resetSave(), dropBrokenSave()`; aus der Engine: `collectWeapon(id, stufe), collectUp(art), collectAttr(schiff, attr), collectWing(), missionEnd({ idx, win, credits })`.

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
- Die Bildschleife: `game/core.js` ruft je Bild `update(dt)` (Simulation, dann `fx.update(dt)`), danach `gfx.render()`. Im Zeitraffer wird nur `update` gerechnet, der Ton ist dabei stumm (`audio.sim`).

### 2.7 Zufall, Effekte, Ton

- Die Simulation benutzt `SP.rng()`, Effekte, Zeichnen und Ton benutzen `Math.random()` oder eigene feste Startwerte (Texturen). Mit dem Entwicklerparameter `seed` ist `SP.rng` festgelegt; so bleibt ein Zeitraffer-Lauf wiederholbar, auch wenn Effekte oder Klänge hinzukommen.
- Effekte und Ton beeinflussen nie die Simulation. Einzige erlaubte Rückwirkung: der Treffer-Stopp (`fx.stop`), der in der Bildschleife die Zeit staucht – nie im Zeitraffer.
- Effekte entstehen nur über Funktionen von `SP.fx` (`fx.boom`, `fx.ring`, `fx.text`, `fx.part` …). Niemand außer `fx.js` schreibt in die Effektlisten. Ihre Zustandsfelder legt `fx.reset()` beim Missionsstart an, nicht `G.start`.
- `fx` hat feste Obergrenzen je Art und Qualitätsstufe und wiederverwendet seine Objekte. Qualitätsstufe `fx.q` (2 hoch, 1 mittel, 0 niedrig) mit `fx.quality(v)`; Bloom an/aus bleibt die Einstellung im Spielstand.
- In der Bildschleife: keine `filter`/`map`/`sort`-Aufrufe, die Listen erzeugen; tote Einträge werden an Ort und Stelle entfernt. Kein `shadowBlur`, kein `ctx.filter`. Farbverläufe und Texturen werden vorab erzeugt (`textures.js`, `background.js`).
- `gfx/render.js` zeichnet in benannten Ebenen, jede eine eigene Funktion in `gfx.layers`: `bg` (Kulisse) → `terrain` → `enemies` → `player` → `pickups` → `glow` (Strahlen, eigene Geschosse, Partikel, Ringe) → `enemyShots` → `texts` → `post` (Bildblitz, Bloom). Wer eine Ebene ändert, ändert nur deren Funktion bzw. Datei.

### 2.8 Erweitern

**Neue Basiswaffe:** ein Eintrag in `data/weapons.js` (`m`, Farben, Preis, `unlock`) und die ID **hinten** an `BASE_ORDER`. Bringt sie eine kombinierbare Eigenschaft mit, ein Eintrag in `TRAITS`. Fusionen entstehen von selbst. Aussehen: `look: { body: '…', deco: ['…'] }` am Eintrag; nur wenn es die Form noch nicht gibt, ein neuer Maler in `gfx/shots.js`. Neues Flugverhalten: eine Funktion in `game/combat.js`. Schussklang: Zuordnung in `audio.shot`.

**Neue von Hand definierte Fusion:** ein Eintrag in `data/weapons.js` mit `from`. Er hat Vorrang vor der Regel.

**Neuer Effekt:** eine Funktion in `gfx/fx.js`, aufgerufen aus der Simulation mit **einer** Zeile an der passenden Stelle. Keine Spielwirkung, Obergrenze und Qualitätsstufe beachten, Prüfart in `fx.demo`.

**Neuer Klang:** Eintrag in der Klangtabelle von `audio.js`, Aufruf `SP.audio.play(name)` an der passenden Stelle.

**Neues Schiff:** Eintrag in `data/ships.js`, Silhouette in `gfx/shapes.js`. Neuer Skill: Parameter am Schiff, Verhalten als Eintrag in `game.SKILLS`.

**Neuer Gegner:** Eintrag in `data/world.js`, Silhouette in `gfx/shapes.js`; neues Verhalten als Eintrag in `game.AI` (`game/enemies.js`); besondere Zeichnung als Eintrag in `gfx/enemies.js`. **Neuer Boss:** Eintrag in `data/world.js`, Silhouette, Verhalten in `game.BOSS_AI` (`game/bosses.js`). **Neues Level:** Eintrag in `data/levels.js`. **Neue Geländeart:** Regel in `game/terrain.js`, Zeichnung in `gfx/terrain.js`, Beschreibung des Datenformats in `data/world.js`.

**Neues Waffen-Upgrade:** Eintrag in `SP.WUP`; der Waffenschlüssel wird dann um ein weiteres `:n` verlängert (heutige Schlüssel bleiben gültig, fehlende Stellen zählen als 0). Vorbereitet, nicht Teil dieses Refactorings.

**Spielstand erweitern:** neues Feld mit Vorgabewert in `fresh()` und Übernahme in `normalize()` (wie `volFx`/`volMu`); `v` nur erhöhen, wenn alte Daten umgerechnet werden müssen. IDs, die in Spielständen stehen (Waffen, Schiffe, Level, Attribute), werden nie umbenannt; falls doch nötig, über eine Ersatztabelle in `normalize`.

### 2.9 Umbenennung des Spiels

Frühestens nach R1, am besten nach R4, in einer eigenen Arbeitskopie, während keine andere Aufgabe `index.html` ändert: `SP.META` (Name, neuer Speicherschlüssel; der alte kommt in die Liste der früheren Schlüssel und wird weiter gelesen, geschrieben wird nur der neue; dasselbe für den `-defekt`-Schlüssel), `index.html` (`<title>`, `<h1>`, Suchbeschreibung), `serve.ps1`, die `.md`-Dateien, `.claude/agents/*.md`. Dateiköpfe im Code nennen den Spielnamen nicht mehr. Den Projektordner erst umbenennen, wenn kein Agent läuft und keine Arbeitskopie mehr besteht.

### 2.10 Stil

Strikter Modus, je Datei eine umschließende Funktion, Kommentare deutsch. Kopfkommentar je Datei: ein Satz zur Verantwortung, ohne Spielnamen. HTML aus Daten wird über einen Helfer `esc()` maskiert.

---

## 3. Aufgabenliste

### 3.1 Reihenfolge

```
R0 ─┬─ R1 ─┬─ R2 ─┬─ R6 ─┐
    │      │      │      ├─ VFX 1 → 7 → …        (siehe 4.1)
    └─ R7  └─ R3 ─┴─ R4 ─┼─ UI A1 → …            (siehe 4.2)
                         └─ R5
```

| Nr. | Titel | schreibt in | darf gleichzeitig laufen mit |
|---|---|---|---|
| R0 | Prüfwerkzeug und Vergleichswerte (läuft) | `tools/*`, `js/main.js`, `.gitignore` | R7 |
| R1 | Daten und Modell aufteilen, Gerüst anlegen | `js/data.js`→`js/data/*`, `js/save.js`→`js/model/*`, `js/core.js`, alle Zieldateien als Gerüst, `index.html`, `js/main.js`; verschiebt `game.js` und `ui.js` | R7, Arbeit nur in `js/audio.js` |
| R3 | Oberfläche aufteilen, Handlungen benutzen (erledigt) | `js/ui/shell.js`, `views.js`, `workshop.js`, `testpanel.js`, eine Funktion in `js/audio.js` | R2, R7 |
| R2 | Engine und Grafik aufteilen (erledigt) | `js/game/*`, `js/gfx/*`, `js/ui/hud.js`, eine Stelle in `js/main.js` | R3, R7 |
| R4 | Schnittstelle Engine–Oberfläche umstellen | `js/game/core.js`, `js/ui/*`, `js/dev.js`, `js/main.js` | R6, R7 |
| R5 | Spielwerte und Verhalten der Engine in Daten und Tabellen | `js/game/*`, `js/data/balance.js`, `ships.js`, `world.js`, `levels.js` | VFX 7, 3, 8; UI A1–A3, A5, A6; nicht mit VFX 1, 2, 4, 5, 6 |
| R6 | Grafik: Effektsystem, Ebenen, Geschossmaler, Leistung | `js/gfx/*`, `js/data/weapons.js`, `js/model/catalog.js` (nur `look`) | R4, R7 |
| R7 | CSS ordnen | `css/style.css` | R0–R4, R6; muss vor UI A1 zusammengeführt sein |

Grundsätze:
- **Strukturschritte brauchen ihre Quelldateien für sich.** R1 (teilt `data.js`, `save.js`; verschiebt `game.js`, `ui.js`; ändert `index.html`, `main.js`), R2 (teilt die Engine) und R3 (teilt die Oberfläche) verschieben Code zwischen Dateien. Vom Abzweigen bis zum Zusammenführen eines solchen Schritts darf kein anderer Zweig die betroffenen Dateien ändern – Git kann verschobenen und zugleich geänderten Code nicht zusammenführen. Was vorher fertig werden soll, muss **vor dem Abzweigen** in `main` sein.
- Nach R1 ändert bis R4 niemand `index.html` (Ausnahme: gar keine; UI A1 und A4 laufen erst danach).
- Ab R2 gilt für alle übrigen Aufgaben: parallel ist erlaubt, was verschiedene Dateien oder – in derselben Datei – verschiedene Funktionen ändert (5.4).
- Aufgaben aus `VFX.md` beginnen nach R4 und R6, Aufgaben aus `UIUX.md` nach R4 und R7 (Einzelheiten und eine Vorzieh-Ausnahme in Abschnitt 4).
- Leveldesign, Balancing und Ton: Arbeit an `js/audio.js` ist jederzeit möglich (außer der einen Funktion in R3). Arbeit an Daten und Engine entweder vor R1 abschließen oder nach R2 in den Zieldateien fortsetzen; Balancing am besten nach R5, weil dann alle Werte in `js/data/*` stehen.
- QM erweitert den Selbsttest; der liegt bis R4 in `js/main.js`, danach in `js/dev.js`. Während R0, R1 und R4 läuft keine andere Arbeit an diesen Dateien.

Für alle R-Aufgaben gilt: Das Verhalten des Spiels ändert sich nicht (Ausnahmen sind genannt). Je Teilschritt ein Commit, nach jedem Teilschritt die Standardprüfung (5.2). Spielregeln, Zahlenwerte und Texte bleiben, wie sie sind. `SPIELDEFINITION.md`, `TODO.md`, `VFX.md`, `UIUX.md`, `QM.md` und `.claude/` werden nicht angefasst.

---

### R0 – Prüfwerkzeug und Vergleichswerte (läuft bereits)

**Ziel:** Jeder spätere Schritt lässt sich mit einem Befehl prüfen, und zwar auf Gleichheit, nicht nur auf Fehlerfreiheit – auch in einer Arbeitskopie.

**Dateien:** neu `tools/shot.ps1`, `tools/pruefen.ps1`, `tools/soll.txt`; `tools/qm/qmrun.ps1`, `tools/qm/qmgame.ps1`; `js/main.js`; `.gitignore` (Zeile `tools/out/`).

**Inhalt** (Zuschnitt unverändert; neu sind nur die Punkte 3 und 5 sowie die erweiterte Prüfliste)
1. `tools/shot.ps1`: ein Aufruf, ein Bild; gibt Seitentitel, Fehlerleiste und Konsolenfehler aus. Parameter `-out` (Vorgabe `tools/out`), `-base` (Vorgabe `http://localhost:8080/`; auch `http://localhost:8080/.claude/worktrees/<name>/` und `file:///…/index.html` müssen gehen), ein gemeinsames Edge-Profil, das am Ende gelöscht wird, Pfad zu Edge oben als Variable.
2. `tools/pruefen.ps1`: führt die Standardprüfung aus 5.2 aus, je Prüfung eine Zeile `OK`/`FEHLER` mit Seitentitel, Gesamtzeile, Rückgabewert 0 oder 1. Vorgabe für `-base` ist die Arbeitskopie, in der das Skript selbst liegt (über den Server, sonst `file://`). Schalter `-file` prüft zusätzlich über `file://`; `-merken <name>`/`-vergleichen <name>` legen Titel und Bilder unter `tools/out/<name>/` ab bzw. melden abweichende Titel.
3. `tools/soll.txt` (eingecheckt): der Fingerabdruck und die Titel der Zeitraffer-Läufe mit `seed`. `pruefen.ps1` vergleicht dagegen und meldet Abweichungen als `ABWEICHUNG` (kein Fehler, aber im Bericht zu begründen). Wer Spielwerte, Gegner oder Level ändert, erneuert die Datei im selben Commit.
4. `js/main.js`: Entwicklerparameter `seed=<zahl>` (fester Zufallsgenerator; zwischen Missionsstart und `simulate` laufen keine Bilder in Echtzeit, der Zeitraffer startet synchron); Fingerabdruck ` · FP <8 Hex-Zeichen>` am Titel des Selbsttests über Waffenliste, Fusionswege, Waffenprofile, Schiffswerte und Attributkosten (Felder wie in der ersten Fassung dieser Datei festgelegt, Commit `771ff87`, Aufgabe R0), zusätzlich über `ENEMIES`, `BOSSES`, `TERRAIN` und `LEVELS` als Ganzes; Kopfkommentar ergänzen.
5. `tools/qm/qmrun.ps1`, `qmgame.ps1`: fester Zwischenordner-Pfad raus – Ausgabeordner `tools/out/qm`, `qm_ui.js` wird aus `tools/qm/` geladen, Serveradresse und Edge-Pfad als Parameter bzw. Variable wie in `shot.ps1`.

**Nicht anfassen:** alle anderen Dateien; der Ablauf ohne Entwicklerparameter; Inhalt der 53 Prüfungen.

**Abnahme:** `tools/pruefen.ps1` meldet alles `OK`, in `main` und aus einer Arbeitskopie heraus; zwei Läufe mit gleichem `seed` liefern denselben Titel; `?selftest=1` meldet `SELFTEST OK (53 Prüfungen) · FP …`; `qmrun.ps1 … qm_api.html?m=logic` und `qmgame.ps1 … ?m=werk…` laufen ohne den Zwischenordner; `tools/soll.txt` ist eingecheckt.

**Abhängigkeiten:** keine.

---

### R1 – Daten und Modell aufteilen, Gerüst anlegen

**Ziel:** `data.js` und `save.js` sind nach 2.2 aufgeteilt, Totes ist entfernt, alle Schreibvorgänge gibt es als Handlungen, und alle Zieldateien existieren, sodass R2 und R3 `index.html` nicht mehr anfassen müssen.

**Dateien:** `js/data.js` (entfällt), `js/save.js` (entfällt), neu `js/core.js`, `js/data/*` (sechs Dateien), `js/model/*` (fünf Dateien); `js/game.js` wird mit `git mv` nach `js/game/core.js` und `js/ui.js` nach `js/ui/shell.js` **verschoben, inhaltlich unverändert**; neu als Gerüst (Kopfkommentar und leere umschließende Funktion): `js/gfx/shapes.js, textures.js, shots.js, fx.js, background.js, terrain.js, enemies.js, render.js`, `js/game/combat.js, enemies.js, bosses.js, terrain.js`, `js/ui/hud.js, views.js, workshop.js, testpanel.js`, `js/dev.js`; `index.html` (Skriptblock in Endform nach 2.2, `js/audio.js` bleibt an seinem Pfad); `js/main.js` (nur: `SP.saveReadonly = true` statt Überschreiben von `SP.persist`, neue Prüfungen im Selbsttest); `tools/qm/qm_api.html` (nur die `<script>`-Pfade).

**Teilschritte** (je ein Commit, nach jedem prüfen)
1. Gerüst und Verschieben, `index.html` anpassen. Leeren Ordner `dist/` entfernen.
2. `data.js` aufteilen. Farbtabelle auflösen: Farben stehen am Eintrag als `color: [Haupt, Kern, Glut]`; `catalog.js` setzt daraus `color`, `c2`, `c3` mit den bisherigen Vorgaben (`#ffffff`, `#ff3d2e`), sodass alle Leser unverändert bleiben. `prisma` bekommt `rainbow: true` am Eintrag. Entfernen: `cat`, `craft`, `m.prio`, `gen`. `EQ_KINDS` und `EQ_SLOT` nach `balance.js`. Pistolen-Grundwerte als `SP.WEAPON_BASE` und die Schildverzögerung nach `data`. `ENEMIES`, `BOSSES`, `TERRAIN` nach `world.js`, `LEVELS` nach `levels.js` – unverändert. `META` mit Name, Speicherschlüssel `starfall-protocol-save-v1` (als aktueller Schlüssel, Liste früherer Schlüssel leer) und Exportdateiname; `save.js` liest die Schlüssel von dort.
3. Erzeugerprogramm nach `catalog.js`; seine Daten (`BASE_ORDER`, Namen `SOLO`, je Eigenschaft Faktoren und Namensvorsatz) als `SP.TRAITS` nach `data/weapons.js`. `catalog.js` berechnet einmal beim Laden: Wege je Fusion, Verzeichnis „Zutatenpaar → Fusion". `fusionRoutes` und `fusionOf` lesen nur noch dort. Die Prüfungen „Waffe ohne Farbe"/„unbekannte Waffe" bleiben als Startprüfung erhalten.
4. `save.js` aufteilen in `model/save.js`, `inventory.js`, `stats.js`; `SP.has` nach `core.js`. Entfernen: `ox`, `upCrit`, `cooled`, das wirkungslose `fireT: 0.3`. Veraltete Kommentare berichtigen (T5).
5. `core.js`: `SP.on(name, fn)`, `SP.emit(name, daten)`, `SP.rng` (Vorgabe `Math.random`; `seed` aus R0 setzt weiterhin `Math.random`, bis R2 das umstellt), `SP.util`. `actions.js`: alle Handlungen aus 2.5 samt `SP.commit`. Noch ruft sie niemand außer dem Selbsttest auf.
6. Selbsttest um je eine Prüfung pro Handlungsgruppe erweitern: Kauf ohne Credits ändert nichts und meldet `why: 'credits'`; `fusePair` ohne Credits lässt Inventar und Credits unverändert; erfolgreicher Kauf zieht genau den Preis ab; `missionEnd` schaltet frei; `setVolume` landet im Spielstand.

**Nicht anfassen:** Inhalt von `js/game/core.js` und `js/ui/shell.js` (nur verschieben); `js/audio.js`; `css/`; Namen und Signaturen aller bestehenden `SP.*`-Funktionen; Reihenfolge der Einträge in `MODULES`, `ENEMIES`, `BOSSES`, `LEVELS`; Format und Schlüssel des Spielstands.

**Abnahme:** Standardprüfung `OK` ohne `ABWEICHUNG`; in `js/data/*` steht außer den vier Preisformeln keine Funktion; in `js/model/*` kommen `document`, `SP.game`, `SP.ui`, `SP.audio` nicht vor und `window.` nur als `window.SP`; die Wörter `craft`, `prio`, `cat:` kommen in `js/` nicht mehr vor; die vorhandenen Selbsttest-Prüfungen zum Laden alter und fremder Stände bestehen unverändert; `tools/qm/qmrun.ps1 … qm_api.html?m=logic` läuft.

**Abhängigkeiten:** R0. Vor dem Abzweigen muss alles in `main` sein, was andere Agenten an `data.js`, `save.js`, `game.js`, `ui.js`, `main.js`, `index.html` gerade ändern.

---

### R2 – Engine und Grafik aufteilen (erledigt)

**Ziel:** Der Inhalt von `js/game/core.js` ist nach 2.2 auf `game/*`, `gfx/*` und `ui/hud.js` verteilt; Simulation, Zeichnen, Effekte, Gelände, Gegner und Bosse sind getrennt bearbeitbar; die Engine schreibt den Spielstand nur noch über `SP.act`.

**Dateien:** `js/game/core.js, combat.js, enemies.js, bosses.js, terrain.js`, `js/gfx/shapes.js, textures.js, shots.js, fx.js, background.js, terrain.js, enemies.js, render.js`, `js/ui/hud.js`; in `js/main.js` nur die Zeile, die mit `seed` den Zufall festlegt.

**Teilschritte** (je ein Commit, nach jedem prüfen)
1. Gemeinsamer Zustand: Der Missionszustand liegt als `SP.game.S`, die Maße als `SP.gfx.view` (`W`, `H`, `scale`, `cssScale`). Jede Funktion holt `S` beim Aufruf, keine Datei merkt ihn sich beim Laden. Interne Funktionen, die dateiübergreifend gebraucht werden, hängen an `SP.game.sys`.
2. Verteilen, zunächst wortgleich:
   - `gfx/shapes.js`: `sym`, `star`, `SHAPES` (alle Schiffe, Gegner, Bosse in einer Tabelle), `poly`, `neon`, `drawShip`, `drawUpIcon`.
   - `gfx/textures.js`: `TEX`, `texCanvas`, `seeded`, `hullPattern`, `rockSprite`.
   - `gfx/shots.js`: `drawShot`, `drawBeam`, `rainbow`, `drawWeaponIcon`.
   - `gfx/fx.js`: `explosion`, `ring`, `text`; Fortschreiben und Zeichnen von Partikeln, Ringen, Texten, Erschütterung, Banner; `fx.reset()` legt diese Felder an, `fx.update(dt)` schreibt sie fort.
   - `gfx/background.js`: der Block „Nebel + Sterne" aus `render` samt Sternenliste.
   - `gfx/terrain.js`: `drawRock`, `drawGang`, `drawSlab`, `drawTerrain`, `drawSolid`.
   - `gfx/enemies.js`: der Gegnerblock aus `render`, `enemyDraw`, `shieldArc`.
   - `gfx/render.js`: Leinwand-Teil von `G.init`, `resize`, `clampTarget` bleibt bei der Eingabe; `render` mit Spieler-, Drop- und Leuchtblock, `bloom`.
   - `ui/hud.js`: `hud`, `weaponButtons`.
   - `game/enemies.js`: Wellenliste aus `G.start`, `spawnEnemy`, `eShot`, `fan`, `aimFrom`, die vier alten Bewegungsarten aus `update`, `enemyAI`, `splitEnemy`, `countType`, `canFire`, `lvlV`.
   - `game/bosses.js`: `spawnBoss`, `burst`, `bossAI` (alle sechs), `bossPhase`, `LANCE`, `lances`.
   - `game/terrain.js`: `initTerrain`, `terrainBusy`, `addGun`, `startTerrain`, `spawnRock`, `updateTerrain`, `gangEdge`, `terrainHit`, `terrainRay`, `pbTerrain`, `ebTerrain`, `terrainPush`.
   - `game/combat.js`: Spielerblock aus `update`, `refreshStats`, `shoot`, `steerShot`, `hitEnemy`, `updateBeam`, `damage`, `flushDmg`, `kill`, `hurt`, `aimAngle`, `dropPickup`, `applyPickup`, `useSkill`, `clearBullets`.
   - `game/core.js` behält: Zustand, `G.start` (ruft die Aufbau-Funktionen der anderen Dateien), `G.stop`, `G.setPaused`, `finish`, `update` als Abfolge von Aufrufen, `frame`, Eingabe, `G.simulate`, Testgelände-Funktionen.
   - Die Zeichenfunktionen hängen an `SP.gfx`; `SP.drawShip`, `SP.drawWeaponIcon`, `SP.drawUpIcon` bleiben bis R4 als Verweise bestehen. Aufrufe von `SP.audio.*` wandern mit ihrer Funktion mit.
3. Spielstand: `finish` und `applyPickup` rufen `SP.act.missionEnd`, `collectWeapon`, `collectUp`, `collectAttr`, `collectWing`. In `js/game/*` und `js/gfx/*` gibt es danach keinen Schreibzugriff auf `SP.save` und kein `SP.persist`.
4. Zufall trennen: `game/*` benutzt `SP.rng`, `gfx/*` benutzt `Math.random`. `seed` in `main.js` setzt `SP.rng` statt `Math.random`. **Hier ändern sich die Zeitraffer-Titel einmalig**; `tools/soll.txt` in diesem Commit erneuern.
5. Totes entfernen: `p.fireT`, `G.isPaused`, `G.isTest`. `TESTLVL` und `LANCE` bleiben vorerst, wo sie sind (R5).

**Eingefrorene Schnittstelle** (nicht ändern, R3 läuft womöglich gleichzeitig): die Aufrufe `SP.ui.onPause(v)`, `SP.ui.onMissionEnd(r)`, `SP.ui.onWeapons()`; alle `SP.game.*`-Befehle samt Testgelände-Funktionen mit heutigen Namen und Rückgaben; `SP.drawShip/drawWeaponIcon/drawUpIcon`; die DOM-IDs `hud-*` und `data-act="toggleWeapon"`; die Rückgabe von `simulate`; alle Namen von `SP.audio`.

**Nicht anfassen:** `js/ui/shell.js`, `views.js`, `workshop.js`, `testpanel.js`, `js/data/*`, `js/model/*`, `js/audio.js`, `css/`, `index.html`. Keine Zahl ändern, kein Effekt hinzufügen, keine Leistungsverbesserung (kommt in R5/R6).

**Abnahme:** Standardprüfung `OK`; Fingerabdruck unverändert; nach den Teilschritten 2 und 3 Zeitraffer-Titel ohne `ABWEICHUNG`, nach Teilschritt 4 gegen die erneuerte `soll.txt`; Bilder von Mission 1 (Zeitraffer 20 s), einer Gelände-Mission (Gang, Meteoriten, Plattform je ein Bild), Testgelände und Werkstatt ohne sichtbaren Unterschied zu vorher; `?audiotest=1` meldet `AUDIOTEST OK`; keine Datei in `js/game/` und `js/gfx/` über 400 Zeilen; `document.` kommt in `js/game/*` nur in `core.js` vor (Leinwand, Tastatur, Sichtbarkeit) – das Erzeugen von Textur-Leinwänden liegt in `gfx/textures.js`; `SP.save` wird in `js/game/*` und `js/gfx/*` nur gelesen.

**Abhängigkeiten:** R1. Vor dem Abzweigen muss alles in `main` sein, was andere an der Engine ändern.

**Stand nach der Umsetzung (R2 erledigt)** – Abweichungen vom Plan oben, die spätere Aufgaben kennen müssen:
- **Namensraum und Maße:** `js/gfx/shapes.js` legt als erste Grafikdatei `SP.gfx` und `SP.gfx.view` (`W`, `H`, `scale`, `cssScale`, `bot` = Höhe des Knopfstreifens) an; `gfx.resize` (`render.js`) hält die Werte aktuell. `js/game/core.js` legt `SP.game`, `SP.game.S` und `SP.game.sys` an.
- **Brücke Engine → HUD:** `js/ui/hud.js` trägt `hud` und `weaponButtons` in `SP.game.sys` ein; die Engine ruft sie dort auf. R4 ersetzt das durch die Ereignisse `hud` und `weapons`. `hud.js` liest dafür noch `SP.game.S`.
- **Tabellen der Engine:** `SP.game.AI` (neue Bewegungsarten), `SP.game.BOSS_AI`, `SP.game.LANCE`, `SP.game.ROCK_HIT` (die beiden letzten liest auch `gfx/*`). Die vier alten Bewegungsarten stehen als `if`-Kette in `updateEnemies` (`game/enemies.js`) – R5.
- **Schritte der Simulation:** `update` in `core.js` ruft der Reihe nach `sys.updateWaves`, `updateTerrain`, `updateDropTimer`, `bossCheck`, (Pilot), `updatePlayer`, `updateBlasts`, `updateShots`, `updateEnemies`, `updateEnemyShots`, `updateDrops`. Die Reihenfolge bestimmt die Folge der Zufallszahlen und darf nicht geändert werden.
- **Effekte:** `js/gfx/fx.js` war schon gefüllt (Partikelsystem). Neu ist dort nur `fx.text`. Die Listen `texts`, `shake` und `banner` liegen weiter am Missionszustand, werden in `core.js` (`update`) fortgeschrieben und in `render.js` gezeichnet; `game/*` setzt `S.shake` und `S.banner` noch direkt (R6: `fx.shake`, `fx.banner`).
- **Zufall (Teilschritt 4):** `game/*` benutzt `SP.rng` bzw. `SP.util.rand`. `?seed=` setzt weiterhin `SP.rng` **und** `Math.random` auf denselben Generator, weil `rollWeaponDrop` (`model/catalog.js`) bis R5 Punkt 4 `Math.random` benutzt. Die Zeitraffer-Titel haben sich deshalb **nicht** geändert, `tools/soll.txt` wurde nicht erneuert. Sobald R5 Punkt 4 erledigt ist, kann `seed` nur noch `SP.rng` setzen (dann ändern sich die Titel nicht, solange `gfx/*` im Zeitraffer keinen Zufall zieht).
- **Nicht entfernt:** `G.isPaused` (benutzt von `tools/qm/qm_ui.js`) und `G.isTest` (eingefrorene Schnittstelle während R3) – R4.
- **Dateigrößen:** `js/game/combat.js` (rund 520 Zeilen) und `js/game/core.js` (rund 410) liegen über der Grenze von 400, weil seit dem Plan aufladende Waffen, Scharfschützengewehr, Simulations-Pilot (`pilotStep`, `pilotCost`) und die Effekt-Prüfhilfen (`G.fxDemo`, `G.fxBench`) dazugekommen sind. Vorschlag für R4 (dort darf `index.html`/`dev.js` geändert werden): Pilot und Effekt-Prüfhilfen nach `js/dev.js` oder in eine eigene Datei `js/game/pilot.js`, Drops (`dropCoins`, `dropPickup`, `applyPickup`, `updateDropTimer`, `updateDrops`) in eine eigene Datei `js/game/drops.js`. `js/gfx/fx.js` hat rund 700 Zeilen (Aufteilung: R6).
- **Raketen:** Die Reste (`b.rocket`, `vmax`, `g.rakete`-Zweige in `drawShot`, `fx.rocketTrail`) sind aus `game/*` und `gfx/*` entfernt. `w.rocket` wird noch in `js/model/stats.js` gesetzt und in `js/audio.js` (`shotKind`) gelesen – ohne Wirkung, außerhalb von R2.
- **Selbsttest:** Die Prüfung „K Flug: Laserkanone entlädt sich als kurzer Strahl, Nova-Salve rundum, Geschosshagel als Salve" (`js/main.js`) schlägt ohne festen Zufall gelegentlich fehl – auch auf dem Stand vor R2 (4 von 10 Läufen). Sie zählt Geschosse je Bild, während zufällig gestreute Schüsse im selben Bild treffen können. Zu beheben von der QM (fester Zufall im Selbsttest oder leeres Feld).

---

### R3 – Oberfläche aufteilen, Handlungen benutzen (erledigt)

**Stand nach der Umsetzung** (was der Code jetzt tut, wo es über den Auftrag unten hinaus festgelegt werden musste):
- `shell.js` legt `SP.ui.views` und `SP.ui.actions` an. Eine Ansicht darf `.after(wurzel)` tragen; `UI.render` ruft es nach dem Einsetzen auf (Hangar: Schiffsvorschau, Werkstatt: Icons).
- Gemeinsame Helfer der Oberfläche hängen an `SP.ui.h`: `$, btn, cr, plural, pct, num, esc, bought` aus `shell.js`, dazu `weaponLine, heatText, energyText` aus `workshop.js` (Hangar und Testgelände benutzen sie). `SP.ui.toast(text)`, `SP.ui.view()` (Name der gezeigten Ansicht) und `SP.ui.swallow()` (nächsten Klick verschlucken, nach dem Ablegen) sind ebenfalls öffentlich.
- Neu gezeichnet wird auf das Ereignis `save` hin. Aktionen laufen über `SP.ui.run(fn, …)` (Klick-Verteiler und Ablegen beim Ziehen): währenddessen wird das Zeichnen aufgeschoben und am Ende einmal nachgeholt – dann steht die neue Auswahl fest. Ist der Panel-Bildschirm nicht zu sehen (im Flug), wird nicht gezeichnet.
- `h.bought(ergebnis)` ersetzt `pay`/`afford`: Kaufklang bei Erfolg, Fehlerklang und „Nicht genug Credits" bei `why: 'credits'`, sonst nichts.
- Zwei Aktionen prüfen vor der Handlung selbst (nur lesend), weil `why: 'none'` mehrere Fälle zusammenfasst, die bisher verschieden gemeldet wurden: `fuse` (fehlende Zutaten: still; gescheiterte Fusion: Hinweis) und das Einbauen eines Upgrades (kein Upgrade im Inventar: eigener Hinweis).
- `SP.audio.setVolume()` hat keine Parameter mehr: geschrieben wird über `SP.act.setVolume(art, wert)`, danach wendet `SP.audio.setVolume()` den gespeicherten Wert an.
- Werkstatt: das Detailfeld trägt die Kennung `ws-detail`; `selW`, `selS`, `selU` erneuern nur dieses Feld und die Markierungen (`reselect`). Der Icon-Vorrat hält je Schlüssel und Größe eine Leinwand; Strahl-Icons, deren Zeichnung einen Zufallsanteil hat, sehen dadurch innerhalb einer Sitzung immer gleich aus.
- Testgelände: `SP.ui.onWeapons` liegt in `testpanel.js`; der Skill-Knopf (`hud-skill`) wird bis R4 weiter in `shell.js` angebunden.

**Ziel:** `js/ui/shell.js` ist nach 2.2 auf vier Dateien verteilt; die Oberfläche schreibt den Spielstand nur noch über `SP.act`; die Werkstatt bleibt auf dem Handy flüssig.

**Dateien:** `js/ui/shell.js, views.js, workshop.js, testpanel.js`; in `js/audio.js` nur die Funktion `setVolume`.

**Teilschritte** (je ein Commit, nach jedem prüfen)
1. Verteilen: `shell.js` behält `screen`, `toast`, `btn`, `cr`, `plural`, `pct`, `num`, den Klick-Verteiler mit Klickklang, Pause- und Missionsende-Fenster, `start/retry/next/quit`, `leave`. Ansichten und Aktionen tragen sich ein: `SP.ui.views.<name> = function () { return html; }`, `SP.ui.actions.<name> = function (arg, el) { … }`. `views.js`: Kampagne, Hangar (mit `drawPreviews`), Spielstand (mit `volRow`, `doImport`, Anzeige unlesbarer Stände). `workshop.js`: Werkstatt, `weaponLine`, `heatText`, `energyText`, `drawIcons`, Ziehen-und-Ablegen (`onDrop`, `dragStart`, `dragMove`, `dropAt`, `dragEnd`, `initDrag`), `fused`, `filled`, `emptied`, `wname`. `testpanel.js`: `renderTest` und die `test*`-Aktionen.
2. Handlungen: jede Aktion, die heute `SP.save` ändert oder `pay`/`afford` benutzt, ruft die passende `SP.act`-Handlung und zeigt je nach `why` den bisherigen Hinweistext und spielt den bisherigen Klang. `pay`, `afford` und `changed` entfallen; neu gezeichnet wird auf das Ereignis `save` hin. Plätze tauschen und leeren laufen über `SP.act.swapSlots`/`unequip`. Lautstärke: `SP.act.setVolume` schreibt, `SP.audio.setVolume` wendet nur noch an (liest den Wert aus dem Spielstand).
3. Aufräumen: die überdeckte Variable `sel` im Hangar umbenennen; Aktionen mit drittem Sonderparameter (`merge(a, el, b)`, `upAdd(arg, el, slot)`) bekommen eine klare innere Funktion; Helfer `esc()` einführen und für alles benutzen, was aus Daten in Attribute geschrieben wird; Exportdateiname aus `SP.META`.
4. Leistung der Werkstatt: Icons je Waffenschlüssel und Größe einmal auf eine unsichtbare Leinwand zeichnen und von dort kopieren; beim Auswählen (`selW`, `selS`, `selU`) nur Markierung und Detailfeld erneuern statt der ganzen Ansicht; die Scrollposition bleibt bei jeder Aktion erhalten.

**Eingefrorene Schnittstelle** (nicht ändern, R2 läuft womöglich gleichzeitig): `SP.ui.onPause`, `onMissionEnd`, `onWeapons` bleiben mit heutiger Wirkung bestehen; die Oberfläche benutzt `SP.game.*` und `SP.drawShip/drawWeaponIcon/drawUpIcon` mit heutigen Namen; `data-act`-Namen und `data-arg`-Formate bleiben (Selbsttest, Tonprüfung und `tools/qm/qm_ui.js` klicken darauf).

**Nicht anfassen:** `js/ui/hud.js`, `js/game/*`, `js/gfx/*`, `js/data/*`, `js/model/*` (fehlt dort eine Handlung, im Bericht melden statt selbst ergänzen), `css/`, `index.html`, `js/main.js`. Keine Änderung an Aussehen, Texten oder Bedienung.

**Abnahme:** Standardprüfung `OK` ohne `ABWEICHUNG`; `?audiotest=1` meldet `AUDIOTEST OK` (prüft Kauf-, Fehler-, Klick- und Verschmelzklang sowie die Lautstärke im Spielstand); `tools/qm/qmgame.ps1` mit den Modi `werk`, `werk2`, `hangar`, `save` (Aufrufe in `QM.md` Abschnitt 6) liefert dieselben Ausgaben wie vor der Aufgabe; Bilder von Menü, Kampagne, Hangar, Werkstatt (mit `sel=w|…`, `sel=s|0`, `sel=u|rate`), Spielstand, Testgelände ohne sichtbaren Unterschied; in `js/ui/*` kein Schreibzugriff auf `SP.save` und kein `SP.persist`; keine Datei in `js/ui/` über 350 Zeilen.

**Abhängigkeiten:** R1. Vor dem Abzweigen muss alles in `main` sein, was andere an der Oberfläche ändern.

---

### R4 – Schnittstelle Engine–Oberfläche umstellen

**Ziel:** Engine und Oberfläche reden nur noch nach 2.6 miteinander; Entwicklerhilfen liegen in `dev.js`; die Übergangsverweise sind weg.

**Dateien:** `js/game/core.js`, `js/ui/shell.js, hud.js, testpanel.js, views.js, workshop.js` (in den beiden letzten nur Aufrufstellen), `js/dev.js`, `js/main.js`.

**Inhalt**
1. Engine sendet `start, pause, weapons, hud, end` über `SP.emit`; `SP.ui.onPause/onMissionEnd/onWeapons` entfallen, `shell.js`, `hud.js` und `testpanel.js` melden sich mit `SP.on` an. `hud`-Ereignis höchstens 10-mal je Sekunde mit einem wiederverwendeten Objekt; `hud.js` schreibt nur bei Änderung.
2. Testgelände: Zustand und Funktionen gebündelt unter `SP.game.test`.
3. `SP.ui.start(idx)` und `SP.ui.select(was)` werden öffentlich. `dev.js` übernimmt Entwicklerparameter, Selbsttest, Tonprüfung und Fingerabdruck aus `main.js` und benutzt diese beiden Funktionen statt versteckter Knöpfe für Start und Auswahl. (Die Prüfungen, die absichtlich über `data-act` klicken, um die Oberfläche mitzuprüfen, bleiben so.) `main.js` enthält nur noch Fehlerleiste, `SP.load()`, `init`-Aufrufe und `SP.dev.run()`.
4. Verweise `SP.drawShip`, `SP.drawWeaponIcon`, `SP.drawUpIcon` entfernen; alle Aufrufer benutzen `SP.gfx.*`.

**Nicht anfassen:** `js/data/*`, `js/model/*`, `js/audio.js`, `js/game/combat.js, enemies.js, bosses.js, terrain.js`, `js/gfx/*` (die drei Verweise stehen in `shapes.js`/`shots.js` als je eine Zeile am Dateiende und werden nach dem Zusammenführen von R6 in einem Nachtrags-Commit entfernt, falls R6 gleichzeitig läuft), `css/`, `index.html`. Kein sichtbarer Unterschied, keine neuen Entwicklerparameter.

**Abnahme:** Standardprüfung `OK` ohne `ABWEICHUNG`; `SP.ui` kommt in `js/game/*` und `js/gfx/*` nicht vor; `SP.game.S` kommt in `js/ui/*` nicht vor; `js/main.js` unter 30 Zeilen; Testgelände auf breitem (900×900) und schmalem (520×900) Fenster wie vorher; `tools/qm/qmgame.ps1` Modus `game` wie vorher; Pause, Fortsetzen, Neustart, Missionsende mit „Nächste Mission" funktionieren.

**Abhängigkeiten:** R2 und R3.

---

### R5 – Spielwerte und Verhalten der Engine in Daten und Tabellen

**Ziel:** Regel 2.4 gilt für die Engine; neue Skills, Gegner und Bosse brauchen keinen Eingriff in `update`.

**Dateien:** `js/game/core.js, combat.js, enemies.js, bosses.js, terrain.js`, `js/data/balance.js, ships.js, world.js, levels.js`.

**Inhalt**
1. Alle Zahlen aus W2 nach `data` (`SP.TUNING` mit Gruppen wie `flug`, `wing`, `treffer`, `drop`, `bahn`; Skill-Parameter an `SHIPS[id].skill`; Boss-Parameter – Schussfolgen, Schwellen, `LANCE` – an `BOSSES[id]`; Parameter der Bewegungsarten an `ENEMIES[id]`; Schusstempo-Zuwachs je Mission; `TESTLVL` und die Testgelände-Gegner nach `levels.js`). Werte unverändert.
2. Tabellen statt ID-Abfragen: `SP.game.SKILLS[id] = { use(S), tick?(S, dt), invulnerable?, phased?, noHeat?, fireBoost?, speedBoost? }`; die vier alten Bewegungsarten ziehen in dieselbe Tabelle wie die neuen (`SP.game.AI[name]`); `SP.game.FIRE[typ]`; `SP.game.BOSS_AI[id]`. `update`, `hurt` und das Zeichnen fragen nur noch die Schalter ab.
3. Leistung der Simulation: tote Einträge an Ort und Stelle entfernen statt `filter`; Trefferliste der Strahlen wiederverwenden.
4. `rollWeaponDrop` benutzt `SP.rng` (eine Zeile in `js/model/catalog.js`).

**Nicht anfassen:** `js/gfx/*`, `js/ui/*`, `js/audio.js`, `js/model/*` (außer Punkt 4), `js/data/weapons.js`, `css/`.

**Abnahme:** Standardprüfung `OK`; Fingerabdruck unverändert (er deckt `ENEMIES`, `BOSSES`, `TERRAIN`, `LEVELS` ab – wandern Werte dorthin, ändert er sich; dann die neuen Felder im Bericht auflisten und `soll.txt` erneuern); Zeitraffer-Titel ohne `ABWEICHUNG` (ändert Punkt 4 die Reihenfolge der Zufallszahlen, begründen und erneuern); in `js/game/*` stehen keine Skill-, Gegner- oder Boss-IDs mehr außerhalb der Tabellen; Stichprobe: eine Zahl in `TUNING` ändern (z. B. Wingman-Schaden ×100) wirkt im Zeitraffer und wird zurückgenommen.

**Abhängigkeiten:** R4. Nicht gleichzeitig mit VFX 1, 2, 4, 5, 6 (dieselben Funktionen in `combat.js` und `bosses.js`).

---

### R6 – Grafik: Effektsystem, Ebenen, Geschossmaler, Leistung

**Ziel:** Die Grundlage, auf der `VFX.md` aufsetzt: ein Effektsystem mit Obergrenzen und Qualitätsstufe, benannte Ebenen, Geschossaussehen aus Daten. Keine neuen Effekte.

**Dateien:** `js/gfx/*`, `js/data/weapons.js` (Feld `look`), `js/model/catalog.js` (nur: `look` für Fusionen aus den Zutaten zusammensetzen und prüfen).

**Inhalt**
1. `fx.js`: feste Vorräte wiederverwendeter Objekte mit Obergrenzen je Art und Qualitätsstufe; `fx.q` und `fx.quality(v)`; eine öffentliche Funktion je Effekt (`fx.part`, `fx.explosion`, `fx.ring`, `fx.text`, `fx.shake`, `fx.banner`); `fx.demo(art, alter)` als leere Prüfhilfe mit der Art `explosion`; optische Zahlen in einem `LOOK`-Block. Ist eine Obergrenze erreicht, wird der neue Schmuckeffekt verworfen.
2. `render.js`: die Ebenen aus 2.7 als einzelne Funktionen in `gfx.layers`; `gfx.render` ruft sie nur noch der Reihe nach auf. Größe des Spielfelds aus dem tatsächlich verfügbaren Platz von `#stage`; die Zahlen 330 und 760 verschwinden aus dem Skript.
3. `background.js`: Farbverläufe des Nebels einmal je Mission erzeugen (`gfx.buildBg`), nicht je Bild.
4. `textures.js`: ein gemeinsamer Vorrat `gfx.TEX` für Gelände und spätere Körper-Texturen; `gfx.buildTextures()` (Aufruf aus `gfx.init`) und `gfx.buildSprites()` (Aufruf am Ende von `gfx.resize`) als Einstiegspunkte, zunächst nur mit dem heutigen Inhalt.
5. `shots.js`: Geschossaussehen aus Daten. Jede Basiswaffe nennt `look: { body, deco }`. Benannte Maler für Körper (heute: Rakete, Dreiecksdrohne, Nadel, Raute, Kapsel, Kugel; bei Energieblasen Ring, Bolzen, volle Kugel) und Zusätze (Glutschweif, Wellenspur, Rotorpunkte, Außenring, Funkelkreuz, Zackenkranz, Seitenlinien, Halo) sowie die Strahl-Zusätze. Die heutige Rangfolge der Körper wird als Reihenfolge in den Daten festgehalten. Bildgleich zu vorher.

**Nicht anfassen:** `js/game/*` (die Aufrufe von `fx.*` und `gfx.*` bleiben, wie R2 sie hinterlassen hat), `js/ui/*`, `js/audio.js`, `js/data/balance.js, ships.js, world.js, levels.js`, `css/`. Keine neuen Effekte, keine Änderung an Farben oder Formen.

**Abnahme:** Standardprüfung `OK` ohne `ABWEICHUNG` (Grafik darf die Simulation nicht berühren); Werkstatt-Bild mit allen 130 Icons ohne sichtbaren Unterschied zu vorher; Testgelände-Bilder mit `mods=prisma,flamme,blase_drohne`, `mods=welle_rakete_drohne,gewehr_laser_rakete,kanone_welle` und `mods=supernova,photonenfaecher,napalm,kugelhagel,breit` sowie je ein Bild von Gang, Meteoritenfeld und Plattform ohne sichtbaren Unterschied; Testgelände bei 900×900 und 520×900 gleich groß wie vorher; in `shots.js` kommt keine Basiswaffen-ID mehr in einer Bedingung vor; außerhalb von `fx.js` schreibt niemand in die Effektlisten.

**Abhängigkeiten:** R2.

---

### R7 – CSS ordnen

**Ziel:** Eine gegliederte Stildatei ohne doppelte und tote Regeln, Farben und Maße als Variablen – Grundlage für die Aufgaben aus `UIUX.md`.

**Dateien:** `css/style.css`.

**Inhalt:** Gliederung nach 2.2 mit Abschnittskommentaren (jede spätere UI-Aufgabe ändert nur „ihren" Abschnitt); mehrfach definierte Regeln (T6) zu je einer zusammenführen, wobei der heute wirksame Wert gilt; tote Regeln entfernen; Variablen in `:root` für die Farben (Hauptfarbe, Akzent, Gefahr, Erfolg, Credits, Text, gedämpfter Text, Flächen), Radien und die Breite der Testleiste; die Umbruchbreiten 480/759/760 oben in einem Kommentar erklären.

**Nicht anfassen:** alles außer `css/style.css`. Keine Klasse umbenennen, kein sichtbarer Unterschied.

**Abnahme:** Standardprüfung `OK`; Bilder aller Ansichten (Menü, Kampagne, Hangar, Werkstatt mit Auswahl, Spielstand, Mission im Zeitraffer, Testgelände) bei 520×900 und 1200×900 ohne sichtbaren Unterschied zu vorher; jede Regel steht genau einmal; `#4dd8ff` steht nur noch in `:root`.

**Abhängigkeiten:** R0. Muss vor UI A1 in `main` sein.

---

## 4. Zuordnung der Aufgaben aus `VFX.md` und `UIUX.md`

`VFX.md` und `UIUX.md` benennen Funktionen im heutigen `js/game.js` und `js/ui.js`. Die Inhalte der Aufgaben gelten weiter; **Dateien und Namen** richten sich nach den folgenden Tabellen. Wo eine Aufgabe „in `js/main.js` (Dev-Parameter, Kopfkommentar)" sagt, ist nach R4 `js/dev.js` gemeint; wo sie „`js/data.js`" sagt, die genannte Datei unter `js/data/`.

Vorzieh-Ausnahme: Soll sichtbarer Fortschritt früher kommen, dürfen VFX 1 und UI A1 **vor dem Abzweigen von R1** auf dem heutigen Aufbau laufen. Sie müssen dann vor R1 in `main` sein; R2, R3 und R6 verteilen ihren Code nach diesen Tabellen mit. Zwischen dem Abzweigen von R1 und dem Zusammenführen von R2 und R3 läuft keine VFX- oder UI-Aufgabe.

### 4.1 `VFX.md`

| Aufgabe | frühestens nach | arbeitet in | gleichzeitig erlaubt mit |
|---|---|---|---|
| 1 Grundlage, Explosionen | R4, R6 | `gfx/fx.js`, `gfx/render.js` (Ebenen `enemyShots`, `post`), `game/core.js` (`frame`), `game/combat.js` (`kill`, `hurt`), `dev.js` | UI-Aufgaben; nicht mit R5, nicht mit anderen VFX-Aufgaben |
| 7 Flächen für Schiffe und Gegner | VFX 1 | `gfx/textures.js`, `gfx/shapes.js`, `gfx/enemies.js`, `gfx/render.js` (Ebene `player`, `bloom`), `gfx/fx.js` (`demo`) | R5, UI-Aufgaben, VFX 3 |
| 2 Treffer, Mündungsfeuer, Triebwerk | VFX 7, R5 | `game/combat.js` (`hitEnemy`, `shoot`), `gfx/fx.js`, `gfx/render.js` (Ebenen `player`, `glow`), `gfx/shapes.js` (`drawShip`) | VFX 3, VFX 8 |
| 3 Hintergrund | VFX 1 (wegen `TEX.rock` besser nach 7) | `gfx/background.js` | R5, VFX 7, 2, 8, 4 |
| 8 Gelände veredeln | VFX 7 | `gfx/terrain.js`, `gfx/textures.js` (`buildSprites`), `gfx/fx.js` (falls `decals`) | R5, VFX 2, 3 |
| 4 Boss | VFX 7, R5 | `game/bosses.js` (`spawnBoss`, je ein Merker in `BOSS_AI`), `game/combat.js` (`kill`, Boss-Zweig), `gfx/fx.js` (Zeitplan, Wracks), `gfx/render.js` (Ebene `post`), `gfx/enemies.js` | VFX 3 |
| 5 Schiffszustand, Drops, Skills | VFX 2, R5 | `game/combat.js` (`hurt` und Aufrufer, `applyPickup`, `SKILLS`), `gfx/render.js` (Ebenen `player`, `pickups`), `gfx/shapes.js`, `gfx/fx.js` | VFX 3, 8 |
| 6 Spuren, Gegnerdetails, Automatik | VFX 5 | `game/combat.js` (`shoot`, `steerShot`, Geschoss-Schleife), `gfx/shots.js`, `gfx/render.js` (Ebene `glow`, `resize`, `bloom`), `gfx/enemies.js`, `game/core.js` (`frame`) | – |

Empfohlene Abfolge: R4 ‖ R6 → VFX 1 → (R5 ‖ VFX 7 → VFX 3 ‖ VFX 8) → VFX 2 → VFX 4 → VFX 5 → VFX 6.

Wo die in `VFX.md` genannten Funktionen und Namen dann liegen:

| in `VFX.md` | Zielort |
|---|---|
| `FX`, `FX.q`, `FX.cap`, `G.fxQuality` | `gfx/fx.js`: `SP.fx.q`, Obergrenzen im `LOOK`-Block, `SP.fx.quality(v)` |
| `updateFx`, `part`, `boom`, `explosion`, `ring`, `text`, Bildblitz `S.flashA`, Zeitplan `S.seq`, `S.wrecks`, `S.bossIn`, `S.decals` | `gfx/fx.js`: `fx.update`, `fx.part`, `fx.boom`, `fx.explosion`, `fx.ring`, `fx.text`; die Zustandsfelder legt `fx.reset()` an |
| `G.fxDemo` | `gfx/fx.js`: `SP.fx.demo(art, alter)`; die Parameter `boom=`, `fx=`, `bloom=` wertet `dev.js` aus |
| Treffer-Stopp `S.stop` | gesetzt über `fx.stop(sek)`, ausgewertet in `frame` (`game/core.js`); nie in `simulate` |
| `TEX`, `buildTextures`, `buildSprites` | `gfx/textures.js` – der vorhandene Gelände-Vorrat `TEX` wird **erweitert**, nicht neu angelegt (`TEX.hull`, `plate`, `rock`, `stripe` neben den bestehenden Einträgen) |
| `drawBody`, `SP.drawShip`, `poly`, `neon`, `SHAPES` | `gfx/shapes.js` (`SP.gfx.drawBody`, `SP.gfx.drawShip`, …) |
| `render` – Hintergrundblock, `buildBg` | `gfx/background.js` |
| `render` – Gegnerblock, `enemyDraw` | `gfx/enemies.js` |
| `render` – Spielerblock, Drop-Block, Effektschicht, Gegnergeschosse, Wackeln | `gfx/render.js`, Ebenen `player`, `pickups`, `glow`, `enemyShots`; Wackeln in `gfx.render` |
| Gelände-Zeichenblock | `gfx/terrain.js` |
| `bloom`, `resize`, `G.init` (Leinwand) | `gfx/render.js` |
| `drawShot`, `drawBeam` | `gfx/shots.js` |
| `kill`, `hurt`, `hitEnemy`, `shoot`, `steerShot`, `applyPickup`, `useSkill`, Geschoss-Schleife von `update` | `game/combat.js` |
| `spawnBoss`, `bossAI.*`, `bossPhase` | `game/bosses.js` |
| `G.start`, `frame`, `update` (Abfolge) | `game/core.js` |

Regel für alle VFX-Aufgaben: In `game/*` kommt je Effekt höchstens **eine Zeile** dazu (`SP.fx.boom(…)`), alles andere steht in `gfx/*`. So bleiben R5 und VFX beim Zusammenführen auseinander.

### 4.2 `UIUX.md`

| Aufgabe | frühestens nach | arbeitet in | gleichzeitig erlaubt mit |
|---|---|---|---|
| A1 Werkstatt-Gerüst | R4, R7 | `ui/workshop.js`, `ui/shell.js` (`show`, `render`), `css/style.css` (Abschnitt Werkstatt), `index.html` (`#panel-sheet`), `dev.js` (`?tab=`) | A4, A5, VFX-Aufgaben, R5 |
| A2 Zwei-Tipp, Zielvorschau, Bestätigung | A1 | `ui/workshop.js`, `css/style.css` (Werkstatt), `dev.js` (`?drag=`) | A4, A5 |
| A3 Rezepte und Kaufen | A2 | `ui/workshop.js`, `css/style.css` (Werkstatt) | A4, A5 |
| A4 HUD im Flug | R4, R7 | `ui/hud.js`, `css/style.css` (Abschnitt Spiel/HUD), `index.html` (`#hud`), `data/ships.js` (nur weiche Trennzeichen in Skill-Namen), `gfx/render.js` (nur Position der Upgrade-Kurzzeile in Ebene `texts`) | A1–A3, A5; nicht mit VFX-Aufgaben, die Ebene `texts` ändern (keine) |
| A5 Hangar straffen | R4, R7 | `ui/views.js` (Hangar), `css/style.css` (Abschnitt Hangar), `dev.js` (`?tab=`) | A1–A4 |
| A6 Bedienelemente, Lesbarkeit, Testgelände | A1–A5 | `css/style.css` (alle Abschnitte), `ui/testpanel.js`, `ui/workshop.js` | – |

Empfohlene Abfolge: (A1 → A2 → A3) ‖ A4 ‖ A5, dann A6. A1 und A5 ändern beide `dev.js` (`?tab=`) und A1 und A4 beide `index.html`; nacheinander zusammenführen.

| in `UIUX.md` | Zielort |
|---|---|
| `R.werkstatt`, `weaponLine`, `heatText`, `energyText`, `onDrop`, `dropAt`, `dragStart`, `dragMove`, `initDrag`, neu `dropResult`, `wsTab` | `ui/workshop.js` (Ansicht als `SP.ui.views.werkstatt`) |
| `A.fuse`, `A.fusePair`, `A.selW`, `A.selU`, `A.buyW` | `ui/workshop.js` (`SP.ui.actions.*`); Bezahlen und Herstellen über `SP.act.fuse/fusePair/buyWeapon` |
| `UI.render`, `UI.show` | `ui/shell.js` |
| `R.hangar`, neu `hgTab` | `ui/views.js` |
| `UI.onWeapons`, `weaponButtons`, HUD-Balken | `ui/hud.js` (Empfänger der Ereignisse `weapons` und `hud`) |
| „Zeile F1 K1 T2 H1 in `js/game.js`" | `gfx/render.js`, Ebene `texts` |
| `renderTest`, `A.testPanel` | `ui/testpanel.js` |
| Kopfkommentar und Parameter in `js/main.js` (`?tab=`, `?drag=`, `?sel=`) | `js/dev.js`; `?sel=` benutzt `SP.ui.select` |
| Skill-Namen in `js/data.js` | `js/data/ships.js` |
| Einstellung „Effekte: Auto/Hoch/Mittel/Niedrig" (aus `VFX.md`) | Ansicht Spielstand in `ui/views.js`, ruft `SP.fx.quality`; braucht ein neues Feld im Spielstand (6.2) |

---

## 5. Prüfregeln und Arbeit in Worktrees

### 5.1 Grundregel

Jede Aufgabe läuft in einer eigenen Arbeitskopie (`.claude/worktrees/<name>/`) auf einem eigenen Zweig, abgezweigt vom aktuellen `main`. Geprüft wird **in der Arbeitskopie**; der Server liefert sie unter `http://localhost:8080/.claude/worktrees/<name>/` aus, `tools/pruefen.ps1` findet sie selbst. Niemand außer der Hauptsitzung schreibt in `main`.

### 5.2 Standardprüfung (nach jedem Teilschritt und vor jeder Abgabe)

Aufruf in der Arbeitskopie: `powershell -ExecutionPolicy Bypass -File tools\pruefen.ps1`. Der Server muss laufen; antwortet er nicht, melden statt selbst dauerhaft starten.

| Nr. | Adresse | Fenster | erwartet |
|---|---|---|---|
| 1 | `?selftest=1` | 900×900 | Titel beginnt `SELFTEST OK`; Fingerabdruck wie `soll.txt` |
| 2 | `?test=0&sim=300&god=2&seed=1` | 520×900 | `"over":"win"`; Titel wie `soll.txt` |
| 3 | `?test=2&ship=aegis&mods=supernova,photonenfaecher,napalm,kugelhagel,breit&sim=400&god=1&seed=1` | 520×900 | ebenso |
| 4 | `?test=1&ship=corsair&mods=welle_rakete_drohne,gewehr_laser_rakete,kanone_welle,drohne&co=rail&eq=boost:2,gen:2,cooler:1&wcool=2&sim=400&god=1&seed=1` | 520×900 | ebenso |
| 5 | `?test=3&ship=aegis&mods=supernova,photonenfaecher,napalm,kugelhagel,breit&sim=600&god=1&seed=1` | 520×900 | ebenso (Mission 4, Gelände) |
| 6 | `?test=4&…` wie Nr. 5 | 520×900 | ebenso (Mission 5) |
| 7 | `?test=5&ship=aegis&mods=supernova:3,photonenfaecher:3,napalm:3,kugelhagel:3,breit:3&sim=700&god=1&seed=1` | 520×900 | ebenso (Mission 6; mit Waffen der Stufe 1 reicht die Zeit nicht) |
| 8 | `?test=test&mods=prisma,flamme,blase_drohne&sim=20&seed=1` | 900×900 | Titel beginnt `SIM`, `"ended":false` |
| 9 | `?audiotest=1` | 900×900 | Titel beginnt `AUDIOTEST OK`, `"fehler":0` |
| 10 | `?view=hangar&credits=9999` | 900×1400 | Titel unverändert (Spielname), keine Fehlerleiste |
| 11 | `?view=werkstatt&mods=laser,streu:2,welle_drohne&ups=3&credits=5000&sel=w%7Claser:1` | 900×1400 | ebenso |
| 12 | `?view=kampagne`, `?view=spielstand`, ohne Parameter | 520×900 | ebenso |
| 13 | Nr. 1 über `file://` | 900×900 | wie Nr. 1 |

Bei jeder Prüfung gilt zusätzlich: Fehlerleiste `#err` leer, keine Zeile mit `Uncaught` oder `SyntaxError` in der Konsole.

Ausgangslage auf `main` (ohne `seed`, deshalb nur dem Sinn nach vergleichbar): Nr. 1 `SELFTEST OK (53 Prüfungen)`; Nr. 5 Sieg nach 318 s, Nr. 6 Sieg nach 416 s, Nr. 7 Sieg nach 428 s; Nr. 9 `AUDIOTEST OK`, 38 Klänge, 0 Fehler. Die Läufe Nr. 2–4 und 8 liefen vor Ton und Gelände fehlerfrei durch.

Zusätzlich bei Aufgaben an Modell oder Oberfläche: die QM-Werkzeuge `tools/qm/qmrun.ps1 … qm_api.html?m=logic` und `tools/qm/qmgame.ps1` mit den Modi aus `QM.md` Abschnitt 6; ihre Ausgabe wird vor und nach der Aufgabe verglichen.

### 5.3 Was „identisch" heißt

- **Fingerabdruck** gleich = Waffenliste, Reihenfolge, Fusionswege, Waffenprofile, Schiffswerte, Gegner, Bosse, Gelände-Regeln und Level sind unverändert. In R1–R4, R6 und R7 darf er sich nicht ändern; in R5 nur wie dort beschrieben. Balancing und Leveldesign ändern ihn mit Absicht und erneuern `soll.txt`.
- **Zeitraffer-Titel** gleich = die Simulation verläuft Bild für Bild gleich. In den R-Aufgaben darf er sich nur in R2 Teilschritt 4 ändern (und in R5 Punkt 4, falls begründet). VFX-, UI- und Ton-Aufgaben dürfen ihn nie ändern.
- **Bilder** werden mit bloßem Auge verglichen (vorher/nachher nebeneinander); zufällige Effekte zählen nicht.
- Was nicht automatisch prüfbar ist (Ziehen-und-Ablegen mit dem Finger, Spielgefühl, Klang), wird im Bericht ausdrücklich als „von Hand geprüft" oder „nicht geprüft" genannt.

### 5.4 Zweige, Abgabe, Zusammenführen

**Umsetzer**
- Zweigt von `main` ab, wenn die Aufgabe startet – nicht früher. Je Teilschritt ein Commit mit bestandener Standardprüfung.
- Ändert nur die Dateien seiner Aufgabe. Braucht er eine Änderung außerhalb, meldet er sie im Bericht, statt sie zu machen.
- Vor der Abgabe: aktuellen `main` in den eigenen Zweig einarbeiten (`git merge main`), Konflikte in den eigenen Dateien lösen, Standardprüfung wiederholen. Konflikte in fremden Dateien nicht selbst lösen, sondern melden.
- Der Bericht nennt: Zweig, Commits, Prüfergebnisse (Fingerabdruck, Abweichungen von `soll.txt` mit Begründung), was von Hand geprüft wurde.

**Hauptsitzung**
- Führt Zweige einzeln und nacheinander in `main` zusammen, nie zwei auf einmal; nach jedem Zusammenführen läuft die Standardprüfung in `main`. Schlägt sie fehl, wird das Zusammenführen zurückgenommen (`git merge --abort` bzw. `git revert -m 1`) und die Aufgabe geht zurück.
- Reihenfolge bei gleichzeitig fertigen Zweigen: Strukturschritte (R) vor allem anderen; unter den R-Schritten in Nummernfolge; danach Aufgaben, die neue Funktionen anlegen, vor denen, die sie benutzen.
- Startet einen Strukturschritt (R1, R2, R3) erst, wenn alle offenen Zweige, die dessen Quelldateien ändern, zusammengeführt oder verworfen sind – und vergibt bis zu seinem Zusammenführen keine Aufgabe an diesen Dateien.
- Räumt erledigte Arbeitskopien und Zweige weg.

**Was gleichzeitig in getrennten Arbeitskopien laufen darf**
- Aufgaben, die verschiedene Dateien ändern – immer.
- Aufgaben, die in derselben Datei **verschiedene Funktionen** ändern – ja, wenn die Tabellen in 3.1 und 4 es erlauben. Neue Funktionen werden ans Ende des passenden Abschnitts gesetzt, nicht zwischen bestehende, und bestehende Funktionen werden nicht umsortiert oder neu eingerückt.
- Aufgaben, die dieselbe Funktion ändern – nacheinander.
- Strukturschritte, die eine Datei teilen oder verschieben – allein an dieser Datei (3.1).
- `css/style.css`: nach R7 ändert jede Aufgabe nur ihren Abschnitt; neue Regeln ans Abschnittsende.
- `index.html`, `js/dev.js`, `tools/soll.txt`: klein und von vielen berührt – Änderungen daran immer nacheinander zusammenführen.

Hinweis: Alle Arbeitskopien teilen sich im sichtbaren Browser denselben `localStorage` (gleiche Herkunft `localhost:8080`). Die Prüfskripte benutzen ein eigenes, leeres Browser-Profil und sind davon nicht betroffen; wer von Hand im Browser prüft, benutzt Entwicklerparameter (dann wird nicht gespeichert).

---

## 6. Risiken und offene Punkte

### 6.1 Risiken

1. **Verschobener Code lässt sich nicht zusammenführen.** Läuft während R1, R2 oder R3 doch ein Zweig, der die alten Dateien ändert, muss dessen Änderung von Hand in die neuen Dateien übertragen werden. Gegenmittel: die Sperrregel in 3.1 und 5.4; die Schritte zügig durchziehen.
2. **Das Fenster für die Strukturschritte.** Derzeit arbeiten viele Rollen an `game.js`. Je länger R1–R3 warten, desto größer wird die Datei und desto teurer der Schnitt; je früher sie laufen, desto länger müssen VFX, UI, Leveldesign und Balancing pausieren. Empfehlung: R1 → R2 ‖ R3 als nächster Block, währenddessen nur Ton (`audio.js`), CSS (R7), Konzepte und QM.
3. **Wiederholbarer Zeitraffer** (R0). Gelingt er nicht vollständig, fällt der stärkste Gleichheitsnachweis für R2 und R5 weg; es bleiben Fingerabdruck, Sieg/Niederlage und Bildvergleich. R0 muss das im Bericht klar sagen.
4. **Reihenfolge von `MODULES` und IDs erzeugter Fusionen** tragen Bedeutung und stehen in Spielständen. Der Fingerabdruck deckt ein Umsortieren auf.
5. **Bildgleichheit in R2, R6 und R7** wird nur mit dem Auge geprüft. Für R6 ist das Werkstatt-Bild mit allen Icons der beste Nachweis; für das Gelände je ein Bild von Gang, Meteoritenfeld und Plattform.
6. **`VFX.md` und `UIUX.md` nennen alte Orte.** Ohne Abschnitt 4 bauen Umsetzer `FX`, `TEX` und `fxDemo` in `game/core.js` neu und legen `TEX` doppelt an. Abschnitt 4 gehört deshalb in jeden VFX- und UI-Auftrag; besser noch passen die beiden Rollen ihre Dateien nach R6 bzw. R4 an.
7. **Rollenbeschreibungen veralten.** `.claude/agents/*.md` nennen die alten Dateinamen und „Spielwerte bleiben in `js/data.js`"; `SPIELDEFINITION.md` verweist ebenfalls auf `js/data.js`. Nach R1 anpassen und auf `tools\pruefen.ps1` verweisen.
8. **Einzelseite:** Wie die gehostete Fassung entsteht, geht aus dem Projekt nicht hervor (`dist/` ist leer). Die Struktur erlaubt mechanisches Einsetzen; ein Skript dafür (`tools/buendeln.ps1`) ist eine kleine Zusatzaufgabe, sobald der Weg feststeht. Mit 33 Skripten wird es nötig.
9. **Treffer-Stopp** (VFX 1) staucht die Spielzeit und ist die einzige Stelle, an der ein Effekt auf den Ablauf wirkt. Er darf nie im Zeitraffer greifen, sonst ist kein Lauf mehr vergleichbar.

### 6.2 Offene Entscheidungen (nicht Teil des Refactorings)

- **Waffenplätze je Schiff oder gemeinsam?** Heute gemeinsam (`save.slots`), Waffenkühler aber je Schiff. Falls getrennt gewünscht: neue Spielstand-Version mit Umrechnung – eigene Aufgabe nach R1.
- **Weitere Waffen-Upgrades** verlängern den Waffenschlüssel (2.8). Erst umsetzen, wenn ein drittes Upgrade beschlossen ist.
- **Einstellung „Effekte"** (Auto/Hoch/Mittel/Niedrig) braucht ein neues Feld im Spielstand (wie `volFx`) und einen Platz in der Ansicht Spielstand – gemeinsam mit VFX und UI/UX festlegen; bis dahin Automatik und `?fx=`.
- **Vorziehen von VFX 1 und UI A1** vor R1 (Abschnitt 4): Entscheidung der Hauptsitzung, je nachdem, ob sichtbarer Fortschritt oder ein früher Strukturschnitt wichtiger ist.
