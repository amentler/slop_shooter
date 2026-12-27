# Architektur

Stand: 25.12.2026, vierte Fassung, gekürzt auf das, was gilt. Fahrplan, Wellen, Bahnen und die Umbauten U1–U7 der dritten Fassung sind entfallen: Vieles davon wurde nie gebaut. Wer sie nachlesen will: `git show 6e07c4d:ARCHITEKTUR.md`.
Was das Spiel können soll, steht in `SPIELDEFINITION.md`, was gerade läuft und wer woran arbeitet in `ARBEITSSTAND.md`, die Wortwahl der Spielertexte in `GLOSSAR.md`.

Stellen im Code sind über **Funktionsnamen** benannt, nicht über Zeilen.

Inhalt: 0 Vorgaben · 1 Datenmodell · 2 Aufbau und Regeln · 5 Prüfen und Zusammenarbeit · 6 Offene Punkte. Die Nummern 3 und 4 gibt es nicht mehr; die übrigen bleiben, weil Code und Dokumente auf sie verweisen.

Wer einen Auftrag bekommt, liest: 0 (Vorgaben), 2.11 (Anmeldepunkte), 5.2 (Standardprüfung), 5.4 und 5.7 (Abgabe, Sollwerte). Aus 2.2 genügen die Zeilen der eigenen Dateien; 2.12 braucht, wer im Flug zeichnet.

---

## 0. Vorgaben

Sie gelten für jede Aufgabe. Was sich als Textsuche prüfen lässt, prüft `tools/regeln.ps1`: kein Browser, rund zwei Sekunden, erste Prüfung von `tools/pruefen.ps1`. Die Altfälle stehen je Regel und Datei in `tools/regeln-stand.txt`. Mehr Funde als dort sind ein Fehler, eine Datei ohne Zeile darf keinen haben, weniger sind willkommen. In Klammern steht die Kennung der Regel; `tools\regeln.ps1 -zeigen <kennung>` listet ihre Funde mit Datei und Zeile.

**Dateien und Anmeldung**

- **V1** Ein neues Thema bekommt eigene Dateien `js/<schicht>/<thema>.js` und `js/tests/<thema>.js` und kommt über einen Anmeldepunkt ins Spiel (2.11). Engpass-Dateien, die fast jeder Zweig berührt, sind `js/game/combat.js`, `js/game/core.js`, `js/game/enemies.js`, `js/gfx/render.js`, `js/model/save.js`, `js/model/actions.js`, `js/data/balance.js` und `js/main.js`: Dort ändert eine Aufgabe so wenig wie möglich, als eigener Commit „Berührungspunkt: …“. Wie viele Zeilen der eigene Zweig dort ändert, zeigt `tools\regeln.ps1 -zweig`.
- **V2** Jede Datei unter `js/` steht genau einmal in der Skriptliste von `index.html`, an einer Stelle, an der alles schon geladen ist, was sie beim Laden braucht; im Zweifel hinter der letzten Datei ihres Ordners, Tests vor `js/dev.js`. Sonst ändert eine Aufgabe an `index.html` nichts, was ihr Auftrag nicht nennt. (`skriptliste`: fehlende, doppelte und ins Leere zeigende Zeilen)
- **V3** Eine Funktion an `sys`, die eine andere Datei bereitstellt, wird nie neu zugewiesen. Wer sie erweitert, nimmt `G.huelle` (2.11). Neue Funktionen an `sys` tragen den Namen ihres Themas vorn (`sys.endlosSchritt`). (`sys-mehrfach`; Selbsttest `js/tests/huelle.js`)
- **V4** Mehr als zwei Hüllen um dieselbe Funktion sind ein Zeichen, dass eine Tabelle je Art fehlt (Vorbild `G.TER[kind]`). Darüber liegen heute `umfeldCost` (8), `hud` (6) und `umfeldZiel` (5). Den Umbau macht niemand nebenbei; er wird bei der Hauptsitzung bestellt.
- **V5** Wer nur mitzählt oder anzeigt (Achievements, Flugbericht, Bilanz, Töne), ändert den Missionszustand nicht, zieht keinen Zufall der Simulation (`SP.rng`) und erzeugt im Flug keine Gegner, Geschosse oder Beute. Nachweis: Die Zeitraffer-Titel bleiben gleich.
- **V6** Die Schichten aus 2.3 gelten maschinell: kein `document` in `js/data`, `js/model` und `js/game` außer der Eingabe in `js/game/core.js` (`document`); `js/ui` liest `SP.game.S` nicht, Ausnahme `js/ui/hud.js` (`ui-liest-S`); `js/game` kennt `SP.ui` nicht (`game-kennt-ui`); `SP.selftests` kommt nur in `js/tests/` und `js/dev.js` vor (`testcode`).

**Spielstand**

- **V7** `localStorage` fasst nur die Ablage an: `SP.ablage` in `js/model/bericht.js` (2.11). Altfälle sind `js/model/save.js`, `js/model/kampagne.js` und `js/model/endlos.js`. (`ablage`)
- **V8** Ein neues Feld kommt über `SP.savePart` in der Modell-Datei seines Themas; `fresh` und `bauen` in `js/model/save.js` bekommen keine Felder mehr. Wer alte Daten umrechnet, führt in seinem Abschnitt einen eigenen Zähler; `v` wird nicht mehr erhöht.
- **V9** Was im Spielstand steht, wird nie umbenannt oder neu vergeben: Feldnamen, Kennungen von Waffen, Schiffen, Missionen, Geräten und Achievements, die Reihenfolge von `SP.BAU`. Ersatz nur über `SP.migrateKey`. Dafür gibt es noch keine maschinelle Prüfung.
- **V10** Geschrieben wird nur über `SP.persist` (in Handlungen über `SP.commit`); ob es gelang, sagt `SP.gespeichert`. Spielstände von Spielern werden nie eingecheckt, Prüfdaten sind künstlich erzeugt.

**Texte**

- **V11** Texte, die der Spieler liest, sind englisch nach `GLOSSAR.md` und stehen in `js/data/*` oder `js/ui/*`. `js/model` und `js/game` liefern Schlüsselwörter und Zahlen. Kommentare, Bezeichner, Dokumente und Commit-Meldungen bleiben deutsch. (`text-umlaut`, `text-satz`)
- **V12** Tests und Sollwerte vergleichen Kennungen und Zahlen, nicht Sätze. Altlast: Der Fingerabdruck enthält Namen und Beschreibungen der Waffen, die Zeitraffer-Titel nennen die Beute beim Namen. Eine reine Textänderung kippt deshalb Sollwerte (6).

**Werte und Prüfung**

- **V13** Spielwerte stehen nur in `js/data/*`, je Thema in einer eigenen Datei; `js/data/balance.js` bekommt keine neuen Blöcke.
- **V14** `tools/soll.txt` schreibt nur, wer zusammenführt (5.7). Eine Aufgabe ohne beabsichtigte Wertänderung liefert `OK` ohne `ABWEICHUNG`; das ist ihr Beweis, dass sich das Spiel nicht geändert hat.
- **V15** Ein neuer Testblock, der länger als fünf Sekunden rechnet, ist benannt (`function name(t)`) und in `tools/pruefen.ps1` als eigene Prüfung eingetragen.
- **V16** Im Flug gilt 2.12. Effekte und Ton wirken nie auf die Simulation zurück (2.7).

**Zusammenarbeit**

- **V17** Nur die Hauptsitzung ändert `tools/soll.txt`, `tools/regeln-stand.txt`, die Prüfliste in `tools/pruefen.ps1`, `SPIELDEFINITION.md` und diesen Abschnitt.
- **V18** Eine Aufgabe, die Code verschiebt oder eine Engpass-Datei umbaut, läuft allein; die Sperre steht vorher in `ARBEITSSTAND.md`.
- **V19** Diese Datei nennt nur Dateien, die es gibt. (`doku-pfad`)
- **V20** PowerShell-Skripte mit Umlauten beginnen mit der UTF-8-Marke (BOM), sonst liest Windows PowerShell sie falsch. (`bom`)
- **V21** Browserläufe (Prüfung, Bilder, Messung) belasten den Rechner: je Lauf höchstens die Teile, die der Auftrag nennt, und nur über die Platzsperre, die die Hauptsitzung vorgibt.

---

## 1. Datenmodell

**Spielstand** (`fresh` und `bauen` in `js/model/save.js`, Abschnitte anderer Dateien über `SP.savePart`), abgelegt in `localStorage` unter dem Schlüssel aus `SP.META`; ein unlesbarer Inhalt wird unter `…-defekt` aufgehoben. Maßgeblich ist der Code; die Felder des Grundbestands in Kürze:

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
- **Kennungen der Waffen** sind Kern, Element und Zusätze in der Reihenfolge von `SP.BAU`, mit `_` verbunden (`blase_flamme_kanone`); Waffen mit Eigennamen behalten ihre kurze. Sie stehen in Spielständen: **Reihenfolge nie ändern, nur hinten ergänzen.** Frühere Kennungen übersetzt `js/model/altwaffen.js`.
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

Eine Datei darf **beim Laden** nur benutzen, was in der Skriptliste von `index.html` über ihr steht; **zur Laufzeit** darf sie nach 2.3 auch später Geladenes aufrufen. Die Tabelle ist nach Themen gewachsen, nicht nach Ladereihenfolge. Kürzel in Klammern (DOCK-7, U3 …) nennen die Aufgabe, mit der die Datei entstand; die Spalte „Bahn“ nennt nur noch das Thema (5.5).

| Datei | Verantwortung | Bahn |
|---|---|---|
| `js/core.js` | Namensraum, Ereignisse (`SP.on`, `SP.emit`), Zufall, kleine Helfer. Kein Spielwissen. | Kern |
| `js/data/meta.js` | Name des Spiels, Speicherschlüssel, Name der Exportdatei. | Kern |
| `js/ui/titel.js`, `css/titel.css` | Seitentitel und Schriftzug des Startbildschirms aus `SP.META.name`. Steht direkt hinter `meta.js`, damit beides früh da ist; braucht sonst nichts. Geprüft in `js/tests/titel.js`. | Kern |
| `js/data/balance.js` | Attribute, Energie, Hitze, Waffen-Upgrades, Drops, Münzen, Preisformeln, Platzregeln. Bekommt **keine neuen Themenblöcke** mehr (5.5). | Balancing |
| `js/data/ships.js` | Schiffe mit Fassungen, Mündungen, Düsen, Skill-Parametern. | Schiffe |
| `js/data/ships-more.js`, `js/model/ship-traits.js` | Acht weitere Schiffe; ihre Besonderheiten und die Freischaltung nach Missionen. | Schiffe |
| `js/data/items.js` (DOCK-4a) | Ausrüstungsgegenstände und ihre Regeln (`SP.ITEMS`, Kategorien). | Dock |
| `js/data/size.js` | Größen im Flug: ein Faktor je Gruppe (Schiff, Gegner, Boss, Schüsse, Beute, Effekte) und Mindestgrößen am Gerät (`SP.SIZE`). Radien und Mündungen in den übrigen Daten sind Maße vor diesem Faktor. | VFX |
| `js/data/weapons.js` | Bausteine und Aufbau (`SP.BAU`), feste Waffen aus Kern und Element, Wirkung der Zusätze (`SP.FORMER`), Eigennamen (`SP.WAFFEN`), Einzelwerte (`SP.EIGENHEIT`, `SP.BOMBEN`). | Waffen |
| `js/data/world.js` | Gegner, Bosse, Gelände-Regeln. | Gegner |
| `js/data/levels.js` | Missionen: Wellen und Gelände, Testgelände-Level. | Gegner |
| `js/model/catalog.js` | Waffenschlüssel, alle Waffen aus Kern, Element und Zusätzen, Verbinden (`SP.verbinde`), Startprüfung der Daten, Waffen-Drop-Würfel. | Waffen |
| `js/model/recipes.js` (DOCK-7) | Rezepte, Händlerangebot. | Waffen |
| `js/model/stats.js` | Waffenwerte ohne Seiteneffekte: `buildWeapon`, `loadout`, `shipLoadout`, `heatInfo`, `mountOrder`, `drosselVorschlag` (höchste Feuerrate je Waffe für Dauerfeuer, ändert nichts). | Waffen |
| `js/model/save.js` | Spielstand: neu, umrechnen, laden, speichern, Export/Import, Abschnitte über `SP.savePart`. Fasst `localStorage` noch selbst an, ebenso `js/model/kampagne.js` und `js/model/endlos.js` (V7). | Kern |
| `js/model/inventory.js` | Waffeninventar, Waffenplätze, Verschmelzen, Teilen, Fusion, Zerlegen, Upgrades – ohne Credits, ohne Speichern. | Waffen |
| `js/model/items.js` (DOCK-4a) | Ausrüstung: Bestand, Ein- und Ausbau, Verschmelzen, Teilen, Verkauf und die Handlungen dazu. | Dock |
| `js/model/einbau.js` | Vom Bauen zum Einbauen: `act.craft`, `act.install`, Rücknahme `act.undo`, Marke „Neu“. | Waffen |
| `js/model/actions.js` | Handlungen des Grundbestands, `SP.commit`. Neue Handlungsgruppen stehen in der Modell-Datei ihres Themas. | Kern |
| `js/audio.js` | Ton und Musik. Liest die Lautstärke aus dem Spielstand, schreibt nie hinein. | Sound |
| `js/audio/instrumente.js`, `stuecke.js`, `musik.js` | Musik: Instrumente vorab rechnen, Noten, taktgenaues Abspielen. Einziger Aufrufer ist `audio.js`. Zufall nur aus `SP.instr.rnd`. | Sound |
| `js/audio/lage.js` | Stufe der Musik aus dem Missionszustand (`SP.lage`), nur lesend, ohne Zufall. Einziger Aufrufer ist `audio.js`. | Sound |
| `js/gfx/shapes.js` | Silhouetten (`gfx.SHAPES`: Block Schiffe, Block Gegner, Block Bosse), `poly`, `neon`, `drawShip`, Icons. Legt `SP.gfx` und `SP.gfx.view` an. | Block Schiffe: Schiffe; übrige Blöcke: Gegner; `drawShip`: nach Auftrag |
| `js/gfx/textures.js` | Vorgerenderte Kacheln und Sprites. | VFX |
| `js/gfx/shots.js` | Aussehen von Geschossen und Strahlen, Waffen-Icon. | Waffen |
| `js/gfx/leucht.js` | Leuchtschicht (WebGL): zeichnet alles im Flug, mit Zeichenstift und Bildatlas; Regeln in 2.12. | VFX |
| `js/gfx/vorrat.js` | Bereitet Zwischenbilder und Schrift in kleinen Portionen vor (`gfx.vorrat`). | VFX |
| `js/gfx/stift-ersatz.js`, `js/tests/stift.js` | Rückfall des Zeichenstifts auf Canvas mit Warnung; Selbsttest, der jede Waffe, jeden Gegner, Boss und Tod über einen Prüfstift zeichnet. | VFX |
| `js/gfx/quality.js` | Qualitätsstufe, Bildtakt, Messanzeige. | Kern |
| `js/gfx/fx.js` | Effekte: Vorräte, Obergrenzen, Qualitätsstufe, Grundbausteine, Fortschreiben, Zeichnen, dazu Explosionen, Brand und Treffer. | VFX |
| `js/gfx/deaths.js`, `js/ui/deathtest.js` | Todesarten je Gegnertyp (`FX.deaths`, `VFX.md` 2.7); Prüfhilfe dazu im Testgelände. | VFX |
| `js/gfx/background.js`, `terrain.js`, `render.js` | Kulisse; Gelände zeichnen; Leinwand, Ebenenfolge, Spieler, Drops, Bloom. | VFX |
| `js/gfx/ziel.js` | Licht am getroffenen Gegner: Aufblitzen, Rand, Aussparung unter Dauerfeuer (`SP.GLANZ.ziel`); Messung `tools/groesse/ziel.html`. | VFX |
| `js/gfx/bosswelle.js` | Phasenwechsel und Boss-Tod: Ring, an dem Abbilder der Gegnergeschosse zerspringen (0,5 s, nur Anzeige), Zeitlupe beim Tod (0,6 s, aus bei „Bewegung reduzieren“). Stellwerte `FX.WELLE`, Prüfung `js/tests/bosswelle.js`. | VFX |
| `js/gfx/beute.js` | Beute im Flug (Münzen, Kristalle, Upgrades, Waffen): Gold, eigene Form, ruhiger Schein; Gegenstück zum Gefahrenton in `enemy-shots.js`. Prüfung `js/tests/zeichen.js`, Bildtafel `tools/groesse/zeichen.html`. | VFX |
| `js/gfx/welt.js`, `welt-maler.js` (1–3), `welt-maler-2.js` (4–6), `welt-maler-3.js` (7, 8), `js/data/welten.js`, `tools/welten/` | Hintergrundwelten: im WebGL-Kontext der Leuchtschicht, unter allem, Bilder und Szenen, Zuordnung je Mission; Prüfbilder. | VFX |
| `js/gfx/ship-art.js`, `js/gfx/skills.js` | Gestalt der weiteren Schiffe; Darstellung der neuen Fähigkeiten. | Schiffe |
| `js/gfx/enemies.js` | Gegner und Bosse zeichnen. | Gegner |
| `js/game/core.js` | Missionszustand, Start/Stopp/Pause, Bildschleife, Eingabe, Zeitraffer, Simulations-Pilot, Testgelände-Einstellungen. | Kern |
| `js/game/huelle.js`, `js/tests/huelle.js` | `G.huelle(name, neu)`: Hülle um eine Funktion an `sys` mit Buchführung (V3, 2.11); `G.huellen()` für Selbsttest und Fehlersuche. Lädt gleich hinter `js/game/core.js`. | Kern |
| `js/game/fronts.js`, `js/gfx/fronts.js` | Stoßwellen (Form `front`, `S.fronts`) und Ringwellen beim Einschlag: Ablauf und Zeichnung. | Waffen |
| `js/game/states.js` | Zustände der Gegner durch Eis und Elektro, Kettensprung, rohe Stoffe am Schiff. | Waffen |
| `js/game/combat.js` | Schaden, Abschuss, Zielen, Feuern, Geschosse, Strahlen, aufladende Waffen. | Waffen |
| `js/game/skills.js` | Skills: `game.SKILLS`, `useSkill`. | Schiffe |
| `js/game/impact.js` | Trefferwirkungen am Spielerschiff: Stoß, Schleudern durch Bosse, Betäubung, Festhalten; Wackeln, Randschein, Vibration. | Balancing |
| `js/data/wirkung.js`, `js/game/wirkung.js`, `js/tests/wirkung.js` | Angriffe mit eigener Wirkung (`SP.WIRKUNG`, `hit: { wk: Name }`): betäubt, verlangsamt, Waffen aus, Schild kurzgeschlossen, Haken; Schutzzeit, Zwischengegner. | Balancing |
| `js/game/moment.js` | Nach einem harten Treffer (`SP.MOMENT`): Wackeln des Bildes, Zeitlupe in `FX.frameDt`, dumpfer Ton (`A.schock` in `js/audio.js`). Nie im Zeitraffer. | Balancing |
| `js/game/rammen.js`, `js/tests/rammen.js` | Zusammenstoß mit Gegnern (Werte `SP.RAMM`): Klassen klein, mittel, Zwischengegner, Boss; Schaden, Abprall, Schutzzeit, kein Durchfliegen. Steuerung und Waffen sperrt nur `sys.sperren` (die längere Sperre gilt, nie die Summe), `sys.stumm()` sagt, ob gerade alles schweigt. | Gegner |
| `js/game/strom.js`, `js/tests/ausfall.js` | Energieverbrauch je Bild, Vorwarnung, Totalausfall (`p.aus` = Restzeit, `sys.stromReicht`, `sys.stromZahle`); Werte `SP.AUSFALL`. | Balancing |
| `js/game/einschlag.js`, `js/gfx/einschlag.js`, `js/tests/einschlag.js` | Gegnergeschosse enden am eigenen Schiff (Trefferkreis, Umriss, Schonzeit), Einschlag je Art, Durchgang von Strahl und Welle. | Gegner |
| `js/model/schild.js`, `js/game/schild.js`, `js/gfx/schild.js`, `js/tests/schild.js` | Schilde der Gegner: `def.schild = { teil, nach, rate, pause, farbe, r, bruch }`, `sys.schildAn(e, o)`, `sys.schildAus(e)`, `e.sch`, `e.schMax`, `e.schBruch`; `e.wund = { bis, x }` = nimmt auf Zeit mehr Schaden; `sys.woher` = Waffe des laufenden Treffers. Waffeneigenschaften Durchdringen und Brechen. | Gegner |
| `js/game/korona.js`, `js/gfx/korona.js`, `js/tests/korona.js` | Schild des Erebos als Teil des Kampfs: Aufbau je Phase, Bruch, Hinweis; Flammen und offener Kern. | Gegner |
| `js/game/enemies.js` | Wellen, Erzeugen, Bewegung (`game.AI`), Feuer, Gegnergeschosse; Zusammenstoß mit Wingmen. | Gegner |
| `js/game/bosses.js` | Bosse (`game.BOSS_AI`, Bausteine `G.bossKit`). | Gegner |
| `js/game/hits.js`, `js/game/enemy-weapons.js` | Trefferflächen aus Teilen; Spielerwaffen bei Gegnern, Strahlen (`S.ebeams`), Beute der Träger (`GEGNER.md` 8). | Gegner |
| `js/gfx/elements.js` | Aussehen von Feuer, Eis, Elektro und Licht: am Schiff, an Geschossen und an Gegnern; in der Leuchtschicht als Linien, sonst als vorgezeichnete Bilder. | VFX |
| `js/gfx/enemy-art.js`, `boss-art.js`, `enemy-shots.js` | Gestalt der Gegner (`gfx.art`), der Bosse und ihrer Geschosse. | Gegner |
| `js/data/levels-more.js`, `js/game/umfeld.js`, `druck.js`, `bosses-more.js`, `js/gfx/umfeld.js`, `boss-art-more.js`, `js/tests/missionen78.js`, `js/tests/druck.js` (Randgeschütze, auch in Engen: `sys.engeStart`, Ort und Ausfahrt aller Randgeschütze `sys.randOrt`; im Bosskampf feste Plätze mit bleibendem Schaden: `js/data/druck-boss.js`, `js/game/druck-boss.js`) | Missionen 7 und 8: Wellen, Gegner, Bosse und ihre Werte; Gelände über die Tabellen `G.TER` (Regeln) und `gfx.TER` (Bild). | Gegner |
| `js/data/levels-end.js`, `js/game/umfeld-end.js`, `bosses-end.js`, `js/gfx/umfeld-end.js`, `boss-art-end.js`, `js/tests/missionen910.js` | Missionen 9 und 10 nach demselben Muster: Verfolger, Biss, Takt, Tore; Fenris, Kronos. `sys.takt()` liefert den Taktgeber, `S.halt` hält Gegnergeschosse an, `sys.umfeldZiel` nennt dem Simulations-Piloten Zielpunkte. | Gegner |
| `js/data/einfluege.js`, `js/game/einfluege.js`, `js/gfx/einfluege.js`, `js/tests/einfluege.js` | Gruppen von oben, von der Seite und von hinten. Die Zeilen stehen im Feld `einfluege` jeder Etappe; `SP.einflugAus` macht daraus Einträge für `S.terQ`. Bahnen als Winkel nach der Strecke, `sys.gegnerTempo()` ist das Tempo normaler Gegner. | Gegner |
| `js/model/bilanz.js`, `js/ui/abschluss.js`, `css/abschluss.css` | Bilanz im Spielstand (`bilanz`: Flugzeit, Flüge, Abschüsse, Sekunden je Waffe) und Rückblick nach dem Ende der Kampagne. | Kampagne |
| `js/model/bericht.js`, `js/game/bericht.js`, `js/tests/bericht.js` | Mitschrift der Versuche (`S.ber` im Flug, eigener Speichereintrag, `SP.exportText`). Wer Schaden macht, steht in `S.wer` bzw. im Feld `wer` des Geschosses; neue Schadensquellen ohne Gegner setzen `S.wer` vor `sys.hurt`. | Kampagne |
| `js/model/pruefstand.js`, `js/ui/pruefstand.js`, `css/pruefstand.css`, `js/tests/pruefstand.js` | Prüfstand des Entwicklermodus. Solange er offen ist, ist `SP.save` ein Wegwerf-Stand und `SP.saveReadonly` gesetzt; der Speicher hält den echten Stand. Betreten und Verlassen nur über `UI.show`. Eigene Einträge im Speicher über `SP.ablage`. | Kampagne |
| `js/data/schleichflug.js`, `js/game/schleichflug.js`, `js/gfx/koloss.js`, `js/gfx/welt-maler-schleich.js`, `js/ui/schleichflug.js`, `js/tests/schleichflug.js` | Schleichflug: `SP.SCHLEICH` ist ein gewöhnliches Level mit dem Zusatz `herde` (Auftritte nach Zeit) und `still`, `SP.KOLOSS` die Werte der Riesen. Start über `G.schleich(L)`, das `G.sonder` einmalig an `G.start` reicht. Riesen tragen `def.koloss`; an dieser Marke hängen die Ausnahmen in `enemies.js`, `combat.js` und `states.js`. Der Vorspann ist ein Körper `vorspann` in `S.ter`, nur Bild und Ton; `herde` und `terrain` zählen ab seinem Ende (`S.schl.ab`). | Leveldesign |
| `js/data/kern.js`, `js/game/kern.js`, `js/gfx/kern.js`, `js/ui/kern.js`, `js/tests/kern.js` | Kernschmelze: `SP.KERNWERK` ist ein gewöhnliches Level mit dem Zusatz `anlage`; das ganze Kraftwerk ist eine Geländeart (`G.TER.anlage`), Zustand in `S.kern`. Schüsse meldet `combat.js` an `sys.kernHeizt`. `def.treffer(e, d)` und `def.nah(e, dt)` sind die eigene Regel eines Gegners für Treffer und Berührung. `SP.PROBEN`: Proben mit dem eigenen Schiff über `SP.szenario`. Der Prüfpilot steht im Test (drei Spielweisen) |
| `js/data/echo.js`, `js/game/echo.js`, `js/gfx/echo.js`, `js/gfx/welt-maler-echo.js`, `js/ui/echo.js`, `js/tests/echo.js` | Echo: `SP.ECHO_LEVEL` ist ein gewöhnliches Level mit dem Zusatz `echo` (Etappen mit Durchgängen); alles hängt an der Geländeart `G.TER.brut`, Zustand in `S.echo`. Nach dem Flug des Schiffs (`sys.updatePlayer`, umhüllt) wird aufgezeichnet und abgespielt: Ort 20-mal je Sekunde, dazu ein fester Plan aller Schüsse mit eigenem Startwert je Schuss. Zum Feuern steht das Echo kurz an der Stelle des Schiffs (`S.p`), Stoßwellen kennen ihren Träger (`w.traeger`). `S.weltTempo` lässt die Kulisse rückwärts laufen. `L.probe` = Level außerhalb der Kampagne für den Flugbericht |
| `js/data/mechaniken.js`, `js/game/mech.js`, `js/game/mech-*.js`, `js/gfx/mech-*.js`, `js/tests/mech-*.js` | Spielbausteine Mauer, Schließtor, Treibstofftanks, Geschosswand (`SP.MECH`): jeder ist eine Geländeart und wird mit einer Zeile in `terrain` gesetzt; Probeflug `?mech=` (`MECHANIKEN.md` 8). | Gegner |
| `js/ui/langdruck.js`, `js/tests/langdruck.js` | `G.alleWaffen()`: alle Waffen stumm oder wieder an, `sys.stille()` |
| `js/data/szenarien.js`, `js/model/szenarien.js`, `js/ui/szenarien.js`, `css/szenarien.css`, `js/tests/szenarien.js`, `tools/balance/szenarien.*` | 30 feste Aufgaben (`SP.SZENARIEN`, `SP.szenario`): messen mit dem Piloten oder über das Hauptmenü selbst fliegen und beurteilen, je Stufe eine Karte mit drei Ausrüstungen, die Proben darunter. Geliehen wird über den Prüfstand, Urteile und Flüge liegen in einem eigenen Speichereintrag und im Exporttext (Feld `szenarien`). | Balancing |
| `js/data/einsaetze.js`, `js/model/einsatz.js`, `js/ui/einsatz.js`, `css/einsatz.css`, `js/tests/einsatz.js` | Sondereinsätze (`SP.EINSAETZE`): je Eintrag ein Leihflugzeug (nicht aufzählbar in `SP.SHIPS`), seine Waffen und eine eigene Etappe. Leihen, Urteil und Bericht laufen über `SP.szenario`; `SP.karte(idx)` liefert `G.start` die Etappe, `SP.schiffIds` lässt das Flugzeug nur im Wegwerf-Stand zu. Ein weiterer Einsatz = ein Eintrag und eine Gestalt in `js/gfx/ship-art.js`. Messen: `tools/balance/szenarien.ps1 -query "?m=szenarien&nur=<Kennung>"` |
| `js/data/umbau.js`, `js/tests/umbau.js` | Umgebaute Missionen 1, 2, 4, 6, 8 und 11 der Kampagne (`SP.UMBAU`), gehen den alten gleicher Kennung vor (`js/data/aufstellung.js`). Name, Kulisse und Boss erben sie von der alten Mission; diese bleibt im Vorrat des Endlosmodus. `SP.schlundBoss` schaltet den Endgegner der Mission 8 um. | Level |
| `js/data/fenris.js`, `js/game/fenris.js`, `js/gfx/fenris.js`, `js/tests/fenris.js` | Fenris in Mission 5 an zwei Ketten, nur mit `L.kette`. Ketten rechnet die Simulation als Punktreihen; Pfeiler und Ketten sind Gelände (`fenpfeiler`), eine gespannte Kette ist ein Gegner mit `e.von` = Boss. `TER.….gefahr` nennt der Ausweichprobe eigene Körper eines Bosses. | Gegner |
| `js/game/boss-zugabe.js`, `js/gfx/boss-zugabe.js` | Beigaben von Goliath, Hydra, Leviathan und Arachne, nur mit `L.zugabe` (Werte `SP.ZUGABE`). Kopf und Herz sind Gegner mit `e.von` = Boss. | Gegner |
| `js/data/typen-neu.js`, `js/game/typen-neu.js`, `js/gfx/typen-neu.js`, `js/tests/typen-neu.js` | Gegner mit Charakter ab Stufe 6 (`GEGNER.md` 8.8) und ihre Probe „New Foes“ (`pr-typen`). Neue Felder statt `fire`/`gun`/`blast`, weil keiner nach dem gewöhnlichen Takt schießt. | Gegner |
| `js/game/mech-brocken.js`, `js/gfx/mech-brocken.js` | Schlund: Schildträger (`L.schilde`) und Brocken, die ins Loch stürzen (`SP.BROCKEN`). | Level |
| `js/model/gaben.js`, `js/game/begleiter.js`, `js/gfx/begleiter.js` | Besondere Belohnungen der Konzeptmissionen (`SP.GABEN`, Feld `gabe` der Mission), Begleiter Glimmer. | Level |
| `js/tests/feuer.js` | Selbsttest zum Feuer der Gegner in Mission 1 und 2 (`SP.feuerProbe`), zum festen ersten Fund und dazu, dass Rohstoffe nicht von selbst eingebaut werden. | Gegner |
| `js/tests/goliath.js` | Selbsttest zu Goliath: Fässer, Schwäche eines Bosses, Schmiedeschlag und eine Flugbahn ohne Treffer durch alles zugleich (`SP.flugbahn`). | Gegner |
| `js/tests/startwaffen.js` | Selbsttest zur Startausrüstung `SP.START_GEAR`: neuer Stand, alte Stände, Prüfausrüstung von Mission 1. | Waffen |
| `tools/balance/kampagne2.js` | Messmodus `?m=k2&flug=Mission:Szenario`: Versuche, Dauer, Schadensquellen, leere Energie und Münzen je Mission der Kampagne; `?m=geld` rechnet die Einnahmen. | Balancing |
| `js/data/spiegelbild.js`, `js/game/spiegelbild.js`, `js/gfx/spiegelbild.js`, `js/ui/spiegelbild.js`, `js/tests/spiegelbild.js` | Einsatz „Spiegelbild“ (`SP.PROBEN`, Werte `SP.SPIEGEL`): Duell gegen das eigene Schiff mit den eigenen Waffen, geflogen mit einer Kopie des Spielstands (`SP.pruefstand.mitnehmen`). Gegner, Boss und Welt sind nicht aufzählbar. Messen: `tools\balance\szenarien.ps1 -query "?m=spiegel"` |
| `js/game/gummiband.js`, `js/tests/gummiband.js` | Gummiband (`SP.BAND` in `js/data/balance.js`): misst in `S.band`, wie viel Schaden ankommt, und gibt mit `sys.zaeh` normalen Gegnern und Wächtern beim Erscheinen bis zum doppelten Leben. Nie für Bosse, Hindernisse, Randgeschütze. Eine Karte kann mit `band` eigene Werte und ein Grundleben setzen (nur Herzwerk, `js/data/umbau.js`) |
| `js/game/metrik.js`, `js/model/flugblatt.js`, `js/ui/flugblatt.js`, `js/tests/flugblatt.js` | Flugbericht: Messwerte je Abschnitt des Flugs (`S.ber.m`, Meldestellen `sys.m…`, tun ohne `S.ber` nichts), Zusammenfassung und Text (`SP.flugblatt`), Kopieren und Teilen (`UI.flugblatt`). Der Messpilot schreibt denselben Bericht (`sys.berichtZwang`). | Balancing |
| `tools/bericht.ps1`, `tools/bericht/` | Auswerter: Spielstandtext oder kopierter Flugbericht, lesbare Übersicht heraus. Spielstände von Spielern nie einchecken. | Balancing |
| `js/data/ansage.js`, `js/game/ansage.js` | Dauer der Ankündigungen von Bossen, Gegnern, Druck und Gelände: `sys.ansage`, `sys.abstand`, `sys.ansageTon`; Selbsttest Z `js/tests/ansage.js` (`SP.ausweichProbe`). | Gegner |
| `js/data/signatur.js`, `js/model/signatur.js`, `js/game/signatur.js` | Signaturwaffen der Bosse: Werte und Einträge (vor `catalog.js`), Beute, Begegnungen (`save.bossw`) und Händlersperre (`SP.nurBeute`), Angriffe (`sys.signatur`). | Gegner |
| `js/data/stufen.js`, `js/tests/stufen.js` | Stufe (Stärke 1 bis `SP.STUFE_MAX`) getrennt vom Platz der Mission: im Flug `S.stufe`, sonst `SP.stufe(idx)`; mit `kampf` an der Mission gilt `stufe` nur für die Beute (`S.beute`) und `kampf` für die Gegner (`SP.kampfStufe(idx)`); `SP.FINALE` = letzte Mission der gültigen Liste, `SP.missionIdx(kennung)`. Tabellen nach Stärke nie mit dem Index lesen. Der Test schiebt eine elfte Probemission ein. | Gegner |
| `js/data/kampagne.js`, `js/model/kampagne.js`, `js/tests/umstellung.js` | Reihenfolge der Kampagne, Zusatzeinsätze und Vorrat des Endlosmodus als Listen von Kennungen je Fassung (`SP.KAMPAGNE.aktiv`, seit 25.12.2026 die 2 mit elf Missionen; die 1 bleibt nur zum Umrechnen und für Selbsttests); Umrechnung der Spielstände zwischen den Fassungen in jede Richtung, Aufheben unbekannten Fortschritts (`kampRest`), Sicherung davor (`SP.kampagneSicherung()`). `SP.missionen()` = Kampagne und Zusatzeinsätze, `SP.ENDLOS_REIHE` = Vorrat und Maß des Endlosmodus. | Modell |
| `js/data/aufstellung.js`, `js/ui/sicherung.js`, `js/tests/fassung2.js` | Aufstellung der Kampagne (`KAMPAGNE.md`): Konzeptmissionen (3, 5, 7, 9, 10) als `SP.MISSION[kennung]`; `aufstellung.js` lädt als letzte Datendatei und stellt `SP.LEVELS` und `SP.ZUSATZ` auf. Selbsttests der alten Missionen tragen `fassung = 1` und laufen in der alten Reihenfolge. Eine Mission zu einem Index liefert `SP.missionVon(idx)`: Kampagne zuerst, Zusatzeinsätze ab `SP.LEVELS.length`; `SP.LEVELS[idx]` nur, wo wirklich die Kampagne gemeint ist. Feld `leih`: Flug mit geliehenem Flugzeug, `SP.mitLeihe` liest dessen Werte, der eigene Stand bleibt der aktive. | Kampagne |
| `js/ui/version.js`, `js/tests/version.js`, `tools/version.ps1` | Neue Fassung ohne Cache-Löschen: `version.json` trägt die Prüfsumme über `index.html` und alle dort eingebundenen Dateien. Weicht sie von der gemerkten ab (`SP.ablage('-version')`), holt das Spiel im Hauptmenü alles neu und lädt die Seite einmal neu. Die Hauptsitzung ruft `tools/version.ps1` vor jedem Hochladen auf; ein Aufgabenzweig ändert `version.json` nicht. | Kern |
| `tools/missionen-teilen.ps1` | Teilt `levels*.js` und `encounters.js` auf eine Datei je Mission auf (Unterordner `missionen` in `js/data/`) und weist nach, dass die Daten gleich bleiben; ohne `-ausfuehren` nur Probe. Bisher nicht ausgeführt. | Gegner |
| `js/data/arms.js`, `encounters.js`, `js/model/foes.js` | Werte der Gegnerwaffen, zusätzliche Wellen, Beute-Regel. | Gegner |
| `js/game/terrain.js` | Gelände als Spielregel, Kollision. | Gegner |
| `js/ui/shell.js` | Bildschirmwechsel, Hinweis, Aktionsverteiler (`data-act`), Knöpfe im Flug je Finger, Pause- und Missionsende-Fenster, HTML-Helfer `SP.ui.h`. | Kern |
| `js/ui/raster.js` | Kachelraster (`SP.ui.raster`): baut nur Sichtbares, lädt beim Rollen nach, gleicht die Werkstatt an, statt sie neu einzusetzen; Regeln in 2.12. | Kern |
| `js/ui/hud.js` | HUD im Flug; `block` legt Größe und Plätze der Knöpfe fest, die ganze Zelle ist Trefferfläche (Test `js/tests/knoepfe.js`). | Kern (einzelne Aufgaben sperren es) |
| `js/ui/views.js` | Ansichten Hangar, Spielstand. | Hangar: Schiffe; Spielstand: Kern |
| `js/ui/kampagne.js`, `css/kampagne.css` | Kampagne auf einer Seite: Tafeln der Missionen und Blatt der gewählten mit Startknopf. | Kampagne |
| `js/data/achievements.js`, `js/model/achievements.js`, `js/game/achievements.js`, `js/gfx/abzeichen.js`, `js/ui/achievements.js`, `css/achievements.css`, `js/tests/achievements.js` | Achievements, Medaillen, Lackierungen, Titel (kein Geld als Belohnung). Neues Achievement: eine Zeile in `SP.ERFOLGE` (Kennung nie ändern). Spielstand `root.erfolge` über `SP.savePart`, dazu eine Kopie `-erfolge`, weil ältere Fassungen das Feld beim Speichern weglassen. Die Erkennung hüllt `sys.berichtStart/Schritt/Ende`, `mTot` und `endlosEnde` ein und läuft nur, wenn `S.erf` angelegt ist. **Für das Ergebnisfenster:** `SP.erfolge.letzterFlug()` liefert nach dem Flug `{ m, neu: [Achievement], cr, medaille: { m, name, art 1 bis 3, rate Treffer je Minute oder null, neu } oder null }`, ohne gezählten Flug `null`; Zeichnungen dazu `SP.gfx.abzeichen(Zeichen, Farbe, true)` und `SP.gfx.medaille(art)`. Schiffsfarbe immer über `SP.gfx.schiffFarbe(id)`, für Gegner mit `gfx.werksfarbe = true`. | Achievements |
| `js/ui/hangar.js` | Hangar: Klassen, Vergleich, Kauf, Wechsel; Reiter Ausbau. Dieselbe Ansicht ist beim Händler die Abteilung „Ships“ (`SP.ui.schiffe`). | Schiffe |
| `js/ui/dock.js` | Schiffsbucht der Werkstatt: Schiff, Fassungen. | Dock |
| `js/ui/workshop.js` | Werkstatt: Rahmen, Reiter, Auswahl, Detailblatt. | Dock |
| `js/ui/lager.js`, `js/ui/drag.js` | Lager-Raster und Icons; Ziehen-und-Ablegen. Der Händler steht in `js/ui/bench.js`. | Dock |
| `js/ui/zeichen.js` | Zeichen, Namen und Erklärungen der vier Vorräte (Leben, Schild, Hitze, Energie) für Flug, Pause und Menüs. | Dock |
| `js/ui/bench.js` (DOCK-7) | Händler, Rezeptbuch und Werkbank als Forschungslabor: Zutaten sind Kennungen ohne Stufe (`SP.parts`: Grundzutaten, je Besessenes samt `SP.bausteine`, bekannte Rezepte; Tests in `js/tests/labor.js`, `zutaten.js`), Teile und volle Waffen (`SP.teileZahl`, `SP.voll`, `SP.zuViele` in `js/model/catalog.js`; Test `js/tests/teile.js`), Probieren `SP.act.research`, Bauen `SP.labQuote` / `SP.act.labBuild`; Spielstand: `had` (wirklich besessen), `tried`, `used`, `teile` (schon gezeigte Bausteine, Marke „New“). | Waffen |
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
| `js/dev.js` | Entwicklermodus (`SP.syncDev`) und die Entwicklerparameter, die nicht in `js/main.js` stehen; der Kopfkommentar beschreibt sie. Kein anderer Code hängt von ihm ab. | Kern |
| `js/tests/<thema>.js` | Selbsttests eines Themas; melden sich über `SP.selftests` an (2.11). | wie das Thema |
| `js/main.js` | Start: Fehlerleiste, `load`, `init`, Grundparameter der Adresszeile (Kopfkommentar); dazu noch der Läufer der Selbsttests mit dem Grundbestand der Prüfungen, der Fingerabdruck und die Tonprüfung. | Kern |
| `tools/regeln.ps1`, `tools/regeln-stand.txt` | Regelprüfung zu den Vorgaben aus Abschnitt 0 und ihr Stand der Altfälle. | Kern |
| `css/werkstatt.css` | Stile der Werkstatt-Blätter und des Schießstands, nach `style.css` geladen. | Dock |
| `css/kacheln.css` | Kacheln für Waffen, Geräte, Rezepte: fester Platz für jedes Zeichen. Geprüft in `js/tests/kacheln.js`. | Dock |
| `css/style.css` | Alle übrigen Stile in nummerierten Abschnitten (1 Variablen, 2 Grundelemente, 3 Menü, 4 Panels, 5 Hangar, 6 Werkstatt, 7 Spiel/HUD, 8 Testgelände). | je Abschnitt (5.5) |
| `tools/` | Prüfskripte, `tools/qm/`, `tools/balance/`. Gehört nicht zur gehosteten Seite. | Kern; `tools/balance`: Balancing |

Ein neues Thema bekommt von vornherein eine eigene Datei (V1). Große Dateien teilt niemand nebenbei (V18).

### 2.3 Schichten und Abhängigkeiten

```
core → data → model → audio, gfx → game → ui → dev, tests, main
```

- `data/*`: nur Werte und Texte. Keine Funktionen außer reinen Formeln zu den Werten daneben. Kein Zugriff auf `SP.save`, DOM oder Canvas.
- `model/*`: kein DOM, kein Canvas, kein `SP.game`, kein `SP.ui`, kein `SP.audio`. Ohne Bildschirm prüfbar.
- `audio.js`: Ausgabe ohne Rückwirkung. Engine und UI rufen `SP.audio.*` direkt auf.
- `gfx/*`: zeichnet, entscheidet nichts. `shapes.js`, `textures.js` und `shots.js` kennen weder Engine noch DOM-Elemente der Seite. Die übrigen lesen den Missionszustand, ändern aber nur ihre eigenen Effektfelder.
- `game/*`: darf `model` lesen, `SP.act` aufrufen, `gfx`/`fx`/`audio` benutzen. Kein `document`, außer der Eingabe an der Leinwand in `core.js`. Kennt `SP.ui` nicht (Übergangsreste: 2.9).
- `ui/*`: darf `model` lesen, `SP.act` und die Befehle von `SP.game` aufrufen, `gfx.draw*` für Vorschauen und `SP.audio.play` benutzen. Liest nie `SP.game.S` (Ausnahme: `hud.js`; Altfälle siehe V6).
- `dev.js`, `tests/*`: dürfen alles; kein anderer Code hängt von ihnen ab (V6).

### 2.4 Wo Spielwerte stehen

- Jede Zahl, die den Spielverlauf beeinflusst, steht in `js/data/*`. Einzelne Werte stehen noch in der Engine (Boss- und Gegnerparameter); wer eine solche Funktion ohnehin umbaut, zieht ihre Zahlen in die Daten.
- Rein optische Zahlen stehen in der jeweiligen `gfx`-Datei bzw. in `audio.js` oben in einem benannten Block.
- Farben der Waffen stehen am Waffeneintrag: `color: ['#Haupt', '#Kern', '#Glut']`.
- Texte, die der Spieler liest, stehen bei den Daten oder in `ui/*`. `model` und `game` melden Schlüsselwörter (2.5). Ausnahme: Einblendungen im Spielfeld.
- Der Spielname steht nur in `SP.META.name` und gleichlautend im `<title>` von `index.html` (Selbsttest); Schriftzug und Name der Exportdatei folgen daraus. Dateiköpfe nennen ihn nicht.

### 2.5 Wer den Spielstand ändern darf

- **Nur `js/model/*` schreibt in `SP.save`.** UI, Engine, HUD und Ton lesen ihn höchstens.
- Jede Änderung von außen läuft über eine Handlung in `SP.act`. Eine Handlung prüft alle Voraussetzungen, ändert erst dann, speichert und meldet. Bezahlen und Herstellen sind **eine** Handlung.
- Rückgabe immer `{ ok: true, … }` oder `{ ok: false, why: '<schlüsselwort>' }` (`credits`, `locked`, `full`, `none`, `level`, `nofusion`, `max`, …). Den Hinweis für den Spieler und den Klang wählt die UI.
- `SP.commit()` = speichern + Ereignis `save`. Nur Handlungen rufen es auf.
- Bausteine ohne Credits und ohne Speichern (`merge`, `fuse`, …) bleiben in den Modell-Dateien; Selbsttest und Handlungen benutzen sie.
- Entwicklermodus: `SP.saveReadonly = true` verhindert das Speichern.

### 2.6 Wie UI und Engine miteinander reden

- **UI → Engine:** ausschließlich Befehle auf `SP.game` (`start`, `stop`, `setPaused`, `skill`, `toggleWeapon`, `grant`, `simulate`, Lesefunktionen `weapons`, `stats`, Testgelände-Funktionen).
- **Engine → UI:** Die Engine ruft `SP.ui.onPause/onMissionEnd/onWeapons` und `sys.hud`/`sys.weaponButtons` (2.9); Ereignisse der Engine über `SP.emit` gibt es noch nicht (6). Über `SP.emit` laufen heute `save` (nach jedem Speichern), `speicher` (Speichern gescheitert) und `erfolg` (neues Achievement).
- Die Bildschleife: `game/core.js` ruft je Bild `update(dt)` (Simulation, dann `fx.update(dt)`), danach `gfx.render()`. Im Zeitraffer wird nur `update` gerechnet, der Ton ist stumm.
- **Schritte der Simulation** in fester Folge: `updateWaves`, `updateTerrain`, `updateDropTimer`, `bossCheck`, (Pilot), `updatePlayer`, `updateBlasts`, `updateShots`, `updateEnemies`, `updateEnemyShots`, `updateDrops`. Die Reihenfolge bestimmt die Folge der Zufallszahlen. Ein neuer Schritt (z. B. `updateStatus`, `updateElites`) wird in `game/core.js` mit **einer Zeile** eingehängt; der Auftrag nennt die Stelle.

### 2.7 Zufall, Effekte, Ton

- Die Simulation benutzt `SP.rng()` bzw. `SP.util.rand`; Effekte, Zeichnen und Ton benutzen eigenen Zufall. Mit `?seed=` ist ein Zeitraffer-Lauf wiederholbar. (`?seed=` setzt derzeit auch `Math.random`, weil `rollWeaponDrop` es noch benutzt.)
- Effekte und Ton beeinflussen nie die Simulation. Einzige erlaubte Rückwirkung: Treffer-Stopp (`fx.stop`) und Zeitlupe beim Boss-Tod (`fx.zeitlupe`) in der Bildschleife (`fx.frameDt`), nie im Zeitraffer.
- Effekte entstehen nur über Funktionen von `SP.fx`. In `game/*` kommt je Effekt höchstens **eine Zeile** dazu.
- `fx` hat feste Obergrenzen je Art und Qualitätsstufe und wiederverwendet seine Objekte.
- In der Bildschleife: keine `filter`/`map`/`sort`-Aufrufe, die Listen erzeugen; kein `shadowBlur`, kein `ctx.filter`; Farbverläufe und Texturen vorab erzeugen.

### 2.8 Erweitern

Grundsatz: **Ein einzelner neuer Eintrag ist eine Datenzeile am Ende seines Blocks. Eine neue Gruppe von Einträgen ist eine neue Datei, die sich in die Tabellen einträgt (2.11).** Bestehende Zeilen werden dabei nicht umsortiert.

- **Neuer Waffenbaustein:** Eintrag in `data/weapons.js`, Kennung **hinten** in `SP.BAU`; ein Zusatz braucht seine Wirkung in `SP.FORMER`, ein Element je Kern eine feste Waffe. Aussehen in `gfx/shots.js`, Flugverhalten in `game/combat.js`, Schussklang in `audio.shot`.
- **Neuer Effekt:** eine Funktion an `SP.fx` in einer eigenen Datei unter `js/gfx/`, aufgerufen aus der Simulation mit einer Zeile; Obergrenze und Qualitätsstufe beachten.
- **Neuer Klang:** beim Sound-Agenten bestellen (Bericht); Aufruf `SP.audio.play(name)`.
- **Neues Schiff:** Eintrag in `data/ships.js` (Reihenfolge = Preis aufsteigend), Silhouette im Block Schiffe von `gfx/shapes.js`. Neuer Skill: Parameter am Schiff, Verhalten als Eintrag in `game.SKILLS`.
- **Neuer Gegner:** Eintrag in `data/world.js`, Silhouette im Block Gegner, Bewegung als Eintrag in `game.AI`; eigene Regeln für Treffer und Berührung über `def.treffer(e, d)` und `def.nah(e, dt)`. **Neuer Boss:** Eintrag in `data/world.js`, Silhouette, Verhalten in `game.BOSS_AI` in einer eigenen Datei. **Neue Mission:** eigene Datendatei, Aufstellung über `js/data/kampagne.js` und `js/data/aufstellung.js`. **Neues Gelände, neuer Spielbaustein:** Einträge in `G.TER` und `gfx.TER` (Vorbild `js/game/mech-tank.js`).
- **Neue Ansicht:** `SP.ui.views.<name>` und `SP.ui.actions.<name>` in einer eigenen Datei unter `js/ui/`, eigener CSS-Abschnitt.
- **Neue Handlung:** in der Modell-Datei des Themas: `SP.act.<name> = function …` (2.11).
- **Spielstand erweitern:** ein Abschnitt über `SP.savePart` in der Modell-Datei des Themas (V8, 2.11). IDs, die in Spielständen stehen, werden nie umbenannt (V9).
- **Neuer Selbsttest, neuer Entwicklerparameter:** nach 2.11.

### 2.9 Übergangsreste

- `js/ui/hud.js` trägt `hud` und `weaponButtons` in `SP.game.sys` ein und liest `SP.game.S`; die Engine ruft `SP.ui.onPause/onMissionEnd/onWeapons`. `SP.drawShip`, `SP.drawWeaponIcon`, `SP.drawUpIcon` sind Verweise auf `SP.gfx.*`.
- `S.texts`, `S.shake`, `S.banner` liegen am Missionszustand; `game/*` setzt `S.shake` und `S.banner` direkt.
- `G.isPaused` braucht `tools/qm/qm_ui.js`.
- Neuer Code benutzt `SP.gfx.*` und `SP.fx.*`, auch wo die Reste noch stehen.

### 2.10 Stil

Strikter Modus, je Datei eine umschließende Funktion, Kommentare deutsch. Kopfkommentar je Datei: ein Satz zur Verantwortung, ohne Spielnamen. HTML aus Daten wird über `esc()` maskiert. Bestehende Funktionen werden nicht umsortiert oder neu eingerückt; neue Funktionen stehen am Ende ihres Abschnitts.

### 2.11 Anmeldepunkte

Über diese Tabellen und Listen kommt Neues ins Spiel, ohne dass eine gemeinsame Datei geändert wird. Angemeldet wird beim Laden der eigenen Datei.

| Anmeldepunkt | Form | angelegt in |
|---|---|---|
| Ansicht, Oberflächen-Aktion | `SP.ui.views.<name> = function () { return html; }` (optional `.after(wurzel)`), `SP.ui.actions.<name> = function (arg, el) {}` | `js/ui/shell.js` |
| Handlung | `SP.act.<name> = function (…) { …prüfen, ändern…; SP.commit(); return { ok: true, … }; }`, sonst `{ ok: false, why }`. Die Helfer `done`, `no`, `buy` in `js/model/actions.js` sind privat | `js/model/actions.js` |
| Abschnitt des Spielstands | `SP.savePart('<name>', { fresh: function (s) {}, read: function (s, roh) {}, wurzel: true })` – `fresh` setzt die Vorgabewerte, `read` übernimmt und prüft fremde Daten und rechnet alte um; `wurzel` = nur im Kampagnenstand, nicht im eigenen Stand eines Endloslaufs | `js/model/save.js` |
| Eigener Eintrag im Speicher | `const lager = SP.ablage('-<endung>')` liefert `{ key, lesen(), schreiben(text oder null) }` unter dem Schlüssel des Spielstands mit dieser Endung; kann werfen (Speicher voll oder gesperrt), im Selbsttest nur im Arbeitsspeicher | `js/model/bericht.js` |
| Vor jedem Schreiben und Exportieren | `SP.vorSchreiben.push(function () {})` gleicht ab, was in den Spielstand gehört | `js/model/save.js` |
| Ereignis | `SP.on('<name>', fn)`, `SP.emit('<name>', daten)`; Empfänger in der Reihenfolge der Anmeldung. Es gibt `save`, `speicher`, `erfolg` | `js/core.js` |
| Hülle um eine Funktion der Engine | `const alt = G.huelle('<name>', function (…) { … alt(…) … });` setzt die neue Funktion an die Stelle von `sys.<name>` und gibt die bisherige zurück; ein Name, den noch niemand bereitstellt, ist ein Fehler beim Laden (V3). Aus `js/ui` heißt es `SP.game.huelle` | `js/game/huelle.js` |
| Selbsttest | `(SP.selftests = SP.selftests \|\| []).push(function (t) { t.ok('Kürzel Aussage', bedingung); … })` mit `t = { ok, near, tap, lohn }`. Ein benannter Block (`function name(t)`) lässt sich mit `?selftest=nur:name` allein rechnen (V15). Wer den Spielstand ändert, stellt ihn selbst wieder her | Läufer in `js/main.js` |
| Entwicklerparameter | in der eigenen Datei oder in `js/dev.js` über `new URLSearchParams(location.search)`, beschrieben im Kopfkommentar von `js/dev.js`; wer dabei den Spielstand ändert, setzt `SP.saveReadonly = true` | `js/dev.js` |
| Bewegung eines Gegners | `SP.game.AI.<art>` | `js/game/enemies.js` |
| Gelände, Spielbaustein | `G.TER.<kind>` (Regel), `gfx.TER.<kind>` (Bild) | `js/game/terrain.js`, `js/gfx/terrain.js` |
| Boss | `SP.game.BOSS_AI.<id>` | `js/game/bosses.js` |
| Skill | `SP.game.SKILLS.<id>` | `js/game/skills.js` |
| Silhouette | `SP.gfx.SHAPES.<id>` | `js/gfx/shapes.js` |
| Effekt, Todesart | `SP.fx.<name> = function …`; Todesarten je Gegnertyp in `FX.deaths` | `js/gfx/fx.js`, `js/gfx/deaths.js` |
| Datentabellen | `SP.ENEMIES`, `SP.BOSSES`, `SP.SHIPS`, `SP.MODULES`, `SP.ITEMS`, … : neue Gruppe = neue Datei unter `js/data/`, die die Tabelle anlegt oder ergänzt | `js/data/*` |

Reihenfolge-empfindlich sind `MODULES`, `SP.BAU`, `SHIPS` und `LEVELS` (Abschnitt 1): dort nur hinten ergänzen bzw. die Ladereihenfolge der Dateien beachten.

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

## 3. und 4. (entfallen)

Hier standen die Aufgabennamen (DOCK, BAU, C, ECO, G, S, VFX, UI), die Umbauten U1–U7, der Fahrplan in Wellen und die Zuordnung der Aufgaben aus `VFX.md` und `UIUX.md`. Verweise darauf in älteren Konzepten meinen die dritte Fassung (`git show 6e07c4d:ARCHITEKTUR.md`). Von den Umbauten ist gebaut: Selbsttests je Thema in `js/tests/`, `SP.savePart`, die Teilung der Werkstatt. Nicht gebaut und nicht mehr geplant: die Teilung von `js/game/combat.js` und `js/gfx/fx.js`, Tabellen für das Feuern der Gegner, eine eigene Anmeldung für Entwicklerparameter und Fingerabdruck.

---

## 5. Prüfregeln und Parallelarbeit

### 5.1 Grundregel

Jede Aufgabe läuft in einer eigenen Arbeitskopie (`.claude/worktrees/<name>/`) auf einem eigenen Zweig, abgezweigt vom aktuellen `main`. Geprüft wird **in der Arbeitskopie**; der Server liefert sie unter `http://localhost:8080/.claude/worktrees/<name>/` aus, `tools/pruefen.ps1` findet sie selbst. Niemand außer der Hauptsitzung schreibt in `main`.

### 5.2 Standardprüfung (nach jedem Teilschritt und vor jeder Abgabe)

Aufruf in der Arbeitskopie: `powershell -ExecutionPolicy Bypass -File tools\pruefen.ps1`, auf mehrere Prozesse verteilt mit `-teile <n>`, einzelne Prüfungen mit `-nur <name,name>` (V21). Läuft kein Server mit diesem Stand, startet das Skript für die Dauer der Prüfung einen eigenen. **Maßgeblich für Adressen und Fenstergrößen ist die Liste in `tools/pruefen.ps1`**; sie umfasst:

| Prüfung | erwartet |
|---|---|
| `regeln` (`tools/regeln.ps1`, ohne Browser) | Titel beginnt `REGELN OK`: kein neuer Verstoß gegen die Vorgaben aus Abschnitt 0 |
| `selbsttest`, `selbsttest-<block>` (zusammen `?selftest=1`) | Titel beginnt `SELFTEST OK`; Fingerabdruck wie `soll.txt` |
| `echtstart` | Titel beginnt `ECHTSTART OK`: Starts mit echter Bildschleife, läuft nach den anderen Teilen allein |
| `sim-<kennung>`, z. B. `sim-herzwerk` (je Mission ein Zeitraffer mit `seed=1`) | `"over":"win"`; Titel wie `soll.txt` |
| `sim-testgelaende` | Titel beginnt `SIM`, `"ended":false`; Titel wie `soll.txt` |
| `audiotest` | Titel beginnt `AUDIOTEST OK`, `"fehler":0` |
| `hangar`, `werkstatt`, `kampagne`, `spielstand`, `startseite` | Titel = Spielname, keine Fehlerleiste |
| mit `-file`: Selbsttest und Werkstatt über `file://` | wie oben |

Bei jeder Prüfung zusätzlich: Fehlerleiste `#err` leer, keine Zeile mit `Uncaught` oder `SyntaxError` in der Konsole. Schalter: `-merken <name>` und `-vergleichen <name>` legen Titel unter `tools/out/<name>/` ab bzw. vergleichen dagegen; `-sollSchreiben` benutzt **nur die Hauptsitzung** (5.7).

Zusätzlich bei Aufgaben an Modell oder Oberfläche: `tools/qm/qmrun.ps1 … qm_api.html?m=logic` und `tools/qm/qmgame.ps1` mit den Modi aus `QM.md` Abschnitt 6; ihre Ausgabe wird vor und nach der Aufgabe verglichen. Standbilder: `tools/shot.ps1`.

### 5.3 Was „identisch" heißt

- **Fingerabdruck** gleich = Waffenliste, Reihenfolge, Fusionswege, Waffenprofile, Schiffswerte, Gegner, Bosse, Gelände-Regeln, Level sind unverändert, samt Namen und Beschreibungen der Waffen (V12). Umbauten, Effekte, Oberfläche und Ton ändern ihn nicht.
- **Zeitraffer-Titel** gleich = die Simulation verläuft Bild für Bild gleich. Umbauten, Effekte, Oberfläche und Ton ändern ihn nie.
- **Bilder** werden mit bloßem Auge verglichen (vorher/nachher nebeneinander); zufällige Effekte zählen nicht.
- Was nicht automatisch prüfbar ist (Ziehen mit dem Finger, Spielgefühl, Klang), nennt der Bericht ausdrücklich als „von Hand geprüft" oder „nicht geprüft".

### 5.4 Zweige, Abgabe, Zusammenführen

**Umsetzer**
- Zweigt von `main` ab, wenn die Aufgabe startet – nicht früher. Je Teilschritt ein Commit mit bestandener Standardprüfung.
- Ändert nur die Dateien seiner Sperrliste und die genannten Berührungspunkte. Braucht er eine Änderung außerhalb, meldet er sie im Bericht, statt sie zu machen.
- Berührungspunkte in fremden Dateien liefert er als **eigenen, kleinen Commit** („Berührungspunkt: …").
- Vor der Abgabe: aktuellen `main` einarbeiten (`git merge main`), Konflikte in den eigenen Dateien lösen, Standardprüfung wiederholen. Konflikte in fremden Dateien nicht selbst lösen, sondern melden.
- Der Bericht nennt: Zweig, Commits, Prüfergebnisse, Fingerabdruck, jede `ABWEICHUNG` von `soll.txt` mit Begründung (5.7), was von Hand geprüft wurde, bestellte Klänge und Nachmessungen.

**Hauptsitzung**
- Führt Zweige einzeln und nacheinander zusammen; nach jedem Zusammenführen läuft die Standardprüfung in `main`. Schlägt sie fehl, wird das Zusammenführen zurückgenommen und die Aufgabe geht zurück.
- Reihenfolge bei gleichzeitig fertigen Zweigen: Umbauten zuerst; danach Aufgaben, die neue Funktionen anlegen, vor denen, die sie benutzen; Zweige ohne Wertänderung vor Zweigen mit Wertänderung.
- Startet eine Aufgabe erst, wenn kein offener Zweig eine Datei ihrer Sperrliste ändert.
- Schreibt `tools/soll.txt` (5.7) und räumt erledigte Arbeitskopien und Zweige weg.
- `SPIELDEFINITION.md`, `TODO.md` und die Konzeptdateien ändern nur die Hauptsitzung bzw. die zuständige Rolle – nie ein Umsetzer im Aufgabenzweig.

Hinweis: Alle Arbeitskopien teilen sich im sichtbaren Browser denselben `localStorage`. Die Prüfskripte benutzen ein eigenes, leeres Profil; wer von Hand prüft, benutzt Entwicklerparameter (dann wird nicht gespeichert).

### 5.5 Dateibesitz

Feste Bahnen gibt es nicht mehr; die Spalte „Bahn“ in 2.2 nennt nur noch das Thema. Wer gerade woran arbeitet, steht in `ARBEITSSTAND.md`. Es bleibt:

- **Neues Thema, neue Datei** (V1). `js/data/balance.js`, `js/model/actions.js`, `js/model/save.js`, `js/game/core.js`, `js/ui/shell.js` und `js/main.js` bekommen keine neuen Themenblöcke; dafür gibt es die Anmeldepunkte.
- **Dateien mit Blöcken** (`js/gfx/shapes.js`, `js/ui/views.js`, `css/style.css`): Neue Einträge kommen ans Ende des eigenen Blocks; zwischen zwei Blöcken bleibt eine unveränderte Zeile, damit Git Einfügungen getrennt hält.
- **Selbsttests** stehen in der Testdatei des Themas, dessen Regel sie prüfen.

### 5.6 Erlaubte Berührungspunkte

Was eine Aufgabe außerhalb ihrer Sperrliste ändern darf – und nur so:

| Berührungspunkt | Regel |
|---|---|
| Skriptliste in `index.html` | Eine Zeile je neuer Datei nach V2. Sonst nichts an `index.html`. |
| Aufruf in fremder Engine- oder Zeichendatei | Höchstens **eine Zeile je Aufgabe und Datei** (Aufruf einer eigenen Funktion, z. B. `sys.eliteKill(e)` in `kill`, `SP.fx.<name>(…)`, ein neuer Schritt in `update`). Der Auftrag nennt Funktion und Stelle; geliefert als eigener Commit. Braucht es mehr als eine Zeile, fehlt ein Anmeldepunkt: melden. |
| Neue Funktion am Ende einer fremden Datei | Nur wenn der Auftrag sie nennt (z. B. Abprallwinkel in `js/game/terrain.js`). |
| Gemeinsame HTML-Helfer | Über `SP.ui.h` benutzen; ein neuer Helfer steht in der eigenen Datei und trägt sich dort ein. |
| CSS | Nur der eigene Abschnitt; eine neue Ansicht bekommt einen neuen Abschnitt am Dateiende mit nächster Nummer. Variablen in Abschnitt 1 ergänzt nur, wer den Auftrag dazu hat (sonst im Bericht bestellen). |
| Klänge | Nicht selbst bauen: Liste im Bericht, der Sound-Agent ergänzt `js/audio.js`. Bis dahin ein vorhandener Klang. |
| Entwicklerparameter, Selbsttests | In der eigenen Datei (2.11); `js/main.js` bleibt unberührt. |
| Konflikt beim Zusammenführen an einer Liste (zwei Zweige fügen an derselben Stelle Zeilen ein) | Löst die Hauptsitzung: beide Zeilen behalten. |

### 5.7 Sollwerte (`tools/soll.txt`)

- **Kein Aufgabenzweig ändert `tools/soll.txt`.** Damit entsteht an dieser Datei nie ein Konflikt.
- Ändert eine Aufgabe Spielwerte, Gegner, Level oder das Feuern mit Absicht, meldet `tools/pruefen.ps1` im Zweig `ABWEICHUNG`. Das ist dann erwartet. Der Umsetzer hält seine Werte mit `-merken abgabe` fest (nach dem Einarbeiten von `main`), prüft mit einem zweiten Lauf `-vergleichen abgabe`, dass sie sich wiederholen, und nennt im Bericht den neuen Fingerabdruck sowie je abweichendem Lauf Ausgang, Dauer (`t`) und Abschüsse (`kills`) – mit Begründung, warum sich der Lauf ändern musste.
- Die Hauptsitzung führt zusammen, lässt die Standardprüfung laufen, vergleicht Fingerabdruck und die genannten Werte mit dem Bericht, schreibt dann mit `-sollSchreiben` und legt die Datei als eigenen Commit ab („Sollwerte nach <Aufgabe>"). Stimmen die Werte nicht mit dem Bericht überein, geht die Aufgabe zurück.
- Zwei Zweige mit Wertänderung werden nie unmittelbar nacheinander zusammengeführt: Der zweite arbeitet erst den neuen `main` ein und meldet seine Werte neu.
- Aufgaben ohne beabsichtigte Wertänderung (Umbauten, Effekte, Oberfläche, Ton) müssen `OK` ohne `ABWEICHUNG` liefern.

---

## 6. Offene Punkte

Aus der Architekturprüfung vom 25.12.2026. Nichts davon ist begonnen; jeder Punkt ist eine eigene Aufgabe, die allein läuft (V18).

1. **Vor der ersten Veröffentlichung im Play Store**, weil es danach nicht mehr nachzuholen ist: eine Baunummer im Spielstand mit Schreibsperre (lädt eine ältere Fassung des Spiels einen neueren Stand, wirft sie heute Unbekanntes weg und überschreibt ihn beim nächsten Speichern); alle Speicherzugriffe über die Ablage (V7); eine feste Herkunft der Seite in der App (Schema und Host), weil der Browserspeicher daran hängt; ein Bündel ohne Prüfcode (`js/tests/*`, Selbsttest in `js/main.js`, Entwicklerparameter).
2. **Fingerabdruck in Teilen und ohne Texte** (V12): je Tabelle ein Wert, damit eine Abweichung sagt, was sich geändert hat, und eine Textänderung keinen Sollwert kippt. Ändert alle Sollwerte einmal.
3. **Ereignisse der Engine** (Abschuss, Treffer am Schiff, Bossphase, Fund, Flugende) über `SP.on` und `SP.emit`, damit Mitzähler keine weiteren Hüllen brauchen. Heute hüllen `js/game/metrik.js` und `js/game/achievements.js` die Meldestellen `sys.bericht…` ein.
4. **Tabellen statt Ketten** (V4) für `umfeldCost`, `umfeldZiel` und `hud`.
5. **Skriptliste:** Zwei Zweige, die an derselben Stelle eine Zeile einfügen, ergeben einen Konflikt. `merge=union` in `.gitattributes` ist nicht eingeführt: Es gälte für die ganze `index.html` und ließe im Seitenkörper doppelte Zeilen still durch. Die Regel `skriptliste` fängt, was beim Auflösen von Hand schiefgeht.
6. `tools/qm/qm_api.html` führt eine eigene, veraltete Skriptliste (39 von 69 Daten- und Modell-Dateien).
