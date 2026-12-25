# Werkstatt als Dock – Konzept

Stand: 23.12.2026, UI/UX-Agent. Nur Konzept, kein Code. Grundlage: Stand main (`js/ui/shell.js` `R.werkstatt` und
`R.hangar`, `SP.drawShip` und `shoot` in `js/game/core.js`, `js/data/ships.js`, `js/data/balance.js`,
`js/model/stats.js`), `UIUX.md`, `SCHIFFE.md`, `SPIELDEFINITION.md`, Standbilder der heutigen Werkstatt in 520×900 und
1200×800, des Hangars und des Flugs.

Vorgaben des Auftraggebers, wörtlich:

- „ich möchte auch gerne in der werkstatt mein schiff in groß haben mit den verschiedenen waffenplätzen, die ich dann
  belegen kann. so ist das aktuell sehr auf das funktionale system ausgelegt und zu wenig grafisch. […] jedes schiff sollte
  ein anderes layout haben. es wäre auch denkbar, dass ein schiff besonders breit ist und doch nicht alle waffen aus dem
  zentrum feuern oder ein anderes schiff hat eine waffe nach hinten"
- „und es fehlt mir noch ein richtiges inventar. das sind alles noch listen über listen über listen. ich möchte den
  schildgenerator kaufen und ausrüsten können. dann kann es später unterschiedliche schildgeneratoren geben, evtl. auch
  welche mit zusatzeffekten."
- „so ein generator könnte einfach immer einen statischen +x sowie einen multiplikator haben für das, was das schiff
  sowieso schon an werten hat. dann geht das ursprüngliche konzept auch nicht verloren." – „das trifft auf alle
  zusätzlichen komponenten zu. alle +x und *y"
- „und ich kann ja auch mehrere davon ausrüsten. ein schiff hat ja mehrere slots für unterschiedliche dinge. ein schiff
  könnte dann auch mehr schildupgrades erhalten können als ein anderes. das startschiff hat evtl. für eine kategorie auch
  gar keinen upgrade slot."

`WAFFEN.md` und `CRAFTING.md` liegen in main noch nicht vor. Abschnitt 6 und Aufgabe W7 bauen auf dem, was der Auftrag dazu
nennt (Baukasten, unsichtbare Rezepte, Rezeptbuch mit „automatisch bauen", Händler mit 10 Rezepten zum Festpreis, Fusion
kostenlos, aufladende Superwaffen) und sind anzupassen, sobald die beiden Dateien da sind.

Alle Zahlen in diesem Dokument sind Vorschläge [V] und nicht gemessen.

---

## 1. Leitbild und Bildschirmaufteilung

**Leitbild.** Die Werkstatt ist eine Dockbucht. Das eigene Schiff liegt groß in der Mitte, Bug nach oben, genau so
gezeichnet wie im Flug. Jeder Waffenplatz ist eine runde Fassung an der Stelle des Rumpfs, von der die Waffe später feuert,
und zeigt mit einem Leuchtkegel, wohin. Auch die Ausrüstung steckt in Fassungen am Schiff: Düsen am Heck, Kern in der
Mitte, Schildring außen. Alles, was man besitzt – Waffen, Upgrades, Ausrüstung –, liegt in **einem** Lager-Raster daneben;
der Händler ist dasselbe Raster gegenüber. Es gibt keine Listen mehr: Was man hat, ist eine Kachel; wo es hingehört, ist
eine Fassung. Man baut nicht eine Tabelle um, sondern ein Schiff.

**Drei Stufen** (eine Ansicht, drei Raster): schmal (unter 700 px Breite, Hochformat), mittel (700–1099 px oder Höhe unter
560 px, also auch Handy quer), breit (ab 1100 px).

### 1.1 Handy hoch, 390×844

```
┌────────────────────────────────────┐
│ ‹ Menü   DOCK · Corsair ▾   ◈ 5000 │  48  Kopf; Schiffsname antippen = Schiff wechseln
├────────────────────────────────────┤
│ DPS 157 │ Hitze 31/14 · 6 s │ ⚡ ok │  40  Kennzahlen; antippen = Langfassung im Blatt
├────────────────────────────────────┤
│ [Waffen|Geräte]            ▶ Probe │
│               ╎                    │
│              (2)                   │
│             ╱ ▲ ╲                  │ 300  Schiffsbucht: Zeichenfläche, darüber die
│    ╎       ╱ ◎Co ╲       ╎         │      Fassungen als echte Knöpfe (Maßstab 7,
│   (1)═════╡       ╞═════(4)        │      Fassung 52 px)
│            ╲ (3) ╱                 │
│             ▼ ╎ ▼       w w · ·    │      Wingmen 2/4 parken neben dem Schiff
├────────────────────────────────────┤
│ Lager 12 │ Werkbank │ Buch │Händler│  44  Reiter
├────────────────────────────────────┤
│ Alle·Waffen·Upgrades·Geräte   ⇅ Art│  36  Filter und Sortierung des Lagers
│ ▣ ▣ ▣ ▣                            │
│ ▣ ▣ ▣ ▣                            │ ~375 ein Raster für alles, rollt für sich
│ ▣ · · ·                            │
│┌──────────────────────────────────┐│
││ Laser 1 · DPS 39 · Hitze 9,0/s   ││      Detailblatt: schiebt sich über den
││ [Ausrüsten] [Auf Werkbank] [ ⋯ ] ││      Reiterinhalt (höchstens 45 % der Höhe),
│└──────────────────────────────────┘│      nie über das Schiff
└────────────────────────────────────┘
```

In den Reitern Werkbank, Buch und Händler schrumpft die Schiffsbucht auf einen 120 px hohen Streifen (Schiff im Maßstab 3,
Fassungen in einer Reihe darunter). Sie bleibt Ablageziel; ein Tipp auf den Streifen klappt sie wieder auf. In der Ebene
„Geräte" steht unter dem Schiff die Pilotenleiste (5.7).

### 1.2 Tablet und Querformat, 1024×768 (Handy quer 844×390: gleiche Aufteilung, kleinerer Maßstab)

```
┌───────────────────────────────────────────────────────────────────┐
│ ‹ Menü   DOCK · Corsair ▾                                  ◈ 5000 │
├────────────────────────────────┬──────────────────────────────────┤
│ DPS 157 │ Hitze · 6 s │ ⚡ ok   │ Lager │ Werkbank │ Buch │ Händler │
│ [Waffen|Geräte]        ▶ Probe ├──────────────────────────────────┤
│                                │ Alle·Waffen·Upgrades·Geräte ⇅ Art│
│         Schiffsbucht           │ ▣ ▣ ▣ ▣ ▣                        │
│         (Maßstab 10)           │ ▣ ▣ ▣ · ·          rollt         │
│                                ├──────────────────────────────────┤
│ Pilot ▮▮▯ ▮▯▯ ▮▮▮ ▯▯▯ …        │ Detail / Vergleich (fest, 220 px;│
│                                │ quer auf dem Handy: Blatt)       │
└────────────────────────────────┴──────────────────────────────────┘
        45 %                                  55 %
```

### 1.3 PC, ab 1200×800

```
┌────────────────────────────────────────────────────────────────────────────┐
│ ‹ Menü   DOCK · Corsair ▾                                           ◈ 5000 │
├───────────────┬───────────────────────────────────┬────────────────────────┤
│ LAGER   ⇅ Art │ DPS 157 │ Hitze 31/14 · 6 s │ ⚡ ok │ DETAIL / VERGLEICH     │
│ Alle·W·U·G    │ Waffen und Geräte zugleich ▶ Probe│ Kapazitätsgenerator 2  │
│ ▣ ▣ ▣         │                                   │ +31 Schild · Upgr. ×2,0│
│ ▣ ▣ ▣         │           Schiffsbucht            │ Schild 84 → 96 ▲       │
│ ▣ ▣ ▣         │           (Maßstab 11)            │ [Einbauen] [Teilen]    │
│ ▣ · ·         │                                   ├────────────────────────┤
│ · · ·         │ Pilot ▮▮▯ ▮▯▯ ▮▮▮ ▯▯▯ ▮▯▯ …       │ Buch │ Händler         │
│               ├───────────────────────────────────┤ ▣ ▣ ▣  (Raster des      │
│               │ WERKBANK  (A) + (B) ═▶ (?) [Komb.]│ ▣ ▣ ·   Händlers)       │
└───────────────┴───────────────────────────────────┴────────────────────────┘
     300                     520                              380
```

Am PC sind Lager, Schiff, Werkbank, Detail und – bei offenem Händler-Reiter – das Händler-Raster gleichzeitig sichtbar:
Lager links, Händler rechts, das Schiff dazwischen. Breiter als 1400 px wächst nur die Schiffsbucht (Maßstab bis 14).

### 1.4 Wo ist was

| Bereich | schmal | mittel | breit |
|---|---|---|---|
| Schiff mit Fassungen | oben, 300 px (Streifen 120 px in Werkbank/Buch/Händler) | linke Spalte | mittlere Spalte oben |
| Kennzahlen (DPS, Hitze, Energie) | Zeile über dem Schiff | Zeile über dem Schiff | Zeile über dem Schiff |
| Pilotenleiste (Attribute) | unter dem Schiff, in der Ebene „Geräte" | unter dem Schiff | unter dem Schiff |
| Lager (ein Raster für alles) | Reiter 1 | Reiter 1 | linke Spalte, immer sichtbar |
| Werkbank | Reiter 2 | Reiter 2 | unter dem Schiff, immer sichtbar |
| Rezeptbuch | Reiter 3 | Reiter 3 | rechte Spalte unten, Reiter |
| Händler (nur zwischen Missionen) | Reiter 4 | Reiter 4 | rechte Spalte unten, Reiter |
| Detail- und Vergleichskarte | Blatt von unten | rechte Spalte unten, fest | rechte Spalte oben, fest |

Zwischen zwei Etappen ist der Händler-Reiter sichtbar, aber geschlossen („Händler nur zwischen Missionen"). So lernt man,
dass es ihn gibt, ohne dass etwas fehlt.

---

## 2. Die Schiffsansicht

### 2.1 Darstellung

- **Ein Zeichencode für Dock und Flug.** `gfx.drawShip` zeichnet beides. Im Flug (Maßstab 1) wie heute Umriss, Fläche,
  Cockpit, Flamme – neu dazu ein heller Punkt je Mündung und eine Flamme je Düse. Ab Maßstab 4 kommen Einzelheiten dazu:
  zweite, dunklere Innenfläche, Plattenfugen, Ausleger mit Gondeln, Kühlrippen, Kern, Kanzel. Dasselbe Schiff, nur näher.
- Die Zeichenfläche zeigt außerdem ein schwaches Dockraster, zwei Haltearme links und rechts und die Schussbahnen (2.5).
  Neon-Look und Bloom wie im Spiel.
- **Fassungen sind echte Knöpfe** (`<button>`), über die Zeichenfläche gelegt und aus denselben Koordinaten berechnet. Damit
  gelten Ziehen-und-Ablegen (`data-drop`), Aktionsverteiler (`data-act`), Fokus und Vorlesetext ohne Sonderweg.

### 2.2 Waffenplätze

```
        ╲   ╱        Feuerkegel in Waffenfarbe (Breite = Streuung der Waffe; Strahl = Linie; Turm = Kreisbogen)
         ╲ ╱
       ┌─────┐
     2 │  ✦  │ 3     Nummer links · Waffen-Icon · Stufe rechts
       └──┬──┘◔      kleine Nebenfassung am Ring = Waffenkühler dieses Platzes
          ·          Ankerpunkt auf dem Rumpf = Mündung im Flug
```

| Zustand | Aussehen |
|---|---|
| leer | gestrichelter Ring, „+", grauer Richtungspfeil statt Kegel |
| belegt | Icon der Waffe, Ring und Kegel in Waffenfarbe, Stufe, Marken F/K für Upgrades |
| Hauptfassung | etwas größer, doppelter Ring |
| leichte Fassung | kleiner Ring mit Kerbe; nimmt keine aufladende Waffe (3.2) |
| Platz mit Bonus | kleines Etikett am Ring, z. B. „+20 %" |
| aufladende Waffe eingebaut | Ladering um das Icon, Etikett „Knopf" (wird im Flug von Hand ausgelöst) |
| passt beim Ziehen | leuchtet, pulsiert, Etikett mit dem Ergebnis („Ausrüsten", „Tauschen") |
| passt nicht beim Ziehen | abgedunkelt, beim Darüberhalten der Grund („Leichte Fassung: keine aufladende Waffe") |

Liegen zwei Fassungen im gewählten Maßstab näher als 52 px beieinander, rückt die äußere an einer kurzen Führungslinie nach
außen; der Ankerpunkt bleibt auf dem Rumpf.

### 2.3 Ausrüstungsfassungen

Ausrüstung ist ein Gegenstand, den man in eine Fassung steckt (Abschnitt 5). Das Schiff gibt nur vor, wie viele Fassungen
es je Kategorie hat (0 bis 3, Tabelle in 4.4).

| Kategorie | Ort am Schiff | Zeichen im Dock | sichtbar im Flug |
|---|---|---|---|
| Antrieb | Heck, neben den Basisdüsen | je Fassung ein Düsenring; belegt brennt die Düse | ja: jede Düse brennt |
| Schild | auf dem Schildring um das Schiff | Basisring fest; je Fassung ein Knoten auf dem Ring, belegt läuft Licht um | Schildblase wie heute |
| Energie | Kern in Rumpfmitte | Basiskern als Sechseck; Fassungen als Satelliten; Kern leuchtet nach Energiebilanz | nein |
| Panzer | Flanken | je Fassung ein Kantenstück; belegt doppelt gezogen | ja: dickere Kante |
| Kühler | hintere Flanken | je Fassung ein Lamellenpaket; glüht nach Hitzebilanz | ja: Lamellen glühen mit der Hitze |
| Reparatur | neben dem Kern | kleines Kreuz | nein |
| Traktor | unter dem Bug | nach vorn offener Bogen | nein |
| Kanzel | hinter dem Cockpit | zweites Cockpit-Dreieck mit Drehkranz; mit eingebautem Sitz zugleich Waffenfassung „Co" | ja: Mündungspunkt dreht mit |
| Waffenkühler | an jeder Waffenfassung | kleine Nebenfassung am Ring | nein |
| Wingmen (keine Fassung) | neben dem Schiff | bis zu vier kleine Schiffe auf Parkmarken, fehlende als leere Marken | wie heute |

- Fassungen der Ausrüstung sind kleiner gezeichnet (32 px), haben aber eine Trefferfläche von 44 px.
- **Basisgeräte** (Booster, Schildgenerator, Energiegenerator) bleiben fest im Rumpf und sind keine Gegenstände: Sie *sind*
  die Grundwerte des Schiffs. Im Dock erscheinen sie ohne Rahmen mit dem Etikett „Basis"; antippen zeigt den Grundwert.
- Zustände einer Fassung: **leer** (gestrichelt, Symbol der Kategorie), **belegt** (Icon des Gegenstands, Stufe als 1–4
  Punkte), **passt** / **passt nicht** beim Ziehen wie bei Waffen.
- **Kategorie ohne Fassung:** Unter dem Schiff steht die Fassungszeile mit einem Symbol je Kategorie und Punkten für die
  Fassungen: `Antrieb ●○ · Schild ● · Energie ○ · Panzer ● · Kühler – · Reparatur – · Traktor ○ · Kanzel ●` (● belegt,
  ○ leer, – keine). Antippen von „–" oder Ziehen eines Kühlers zeigt: „Die Vanguard hat keine Kühlerfassung." Dieselbe
  Zeile steht im Hangar an jedem Schiff.
- Schmal und mittel: Umschalter **Waffen | Geräte**. Die jeweils andere Ebene bleibt blass sichtbar und ist nicht
  antippbar. Breit: beide Ebenen zugleich.
- Antippen einer leeren Fassung filtert das Lager auf das, was hineinpasst; ist nichts da: „Nichts Passendes im Lager –
  beim Händler oder als Fund."

### 2.4 Bedienung

| | Maus | Finger | Tastatur |
|---|---|---|---|
| auswählen | Klick | Tipp | Tab zu Fassungen, Lager, Werkbank; Pfeiltasten innerhalb; Eingabe wählt |
| einbauen | ziehen und ablegen, oder Klick Quelle – Klick Ziel | Tipp Quelle – Tipp Ziel, oder 180 ms halten und ziehen | gewählte Waffe + Ziffer 1–6 = in diese Fassung; sonst Eingabe auf dem Ziel |
| ausbauen | aus der Fassung ins Lager ziehen | Fassung tippen, „Ausbauen" im Blatt, oder ziehen | Entf auf der Fassung |
| abbrechen | Esc oder Klick ins Leere | Tipp ins Leere | Esc |
| schnell | Doppelklick auf Kachel = erste freie passende Fassung | – (Knopf „Einbauen" im Blatt) | Eingabe zweimal |

- Mindestgrößen am Touchscreen: Waffenfassung 52 px (nie unter 48), Ausrüstungsfassung 44 px Trefferfläche, Lagerkachel
  76 px, Werkbankfassung 64 px, Knöpfe 44 px hoch, Schrift mindestens 11 px.
- Die Schiffsbucht rollt nicht (`touch-action: none`); das Lager rollt. Beim Ziehen an den Rand des Lagers rollt es mit.
- Jede Fassung hat einen Vorlesetext: „Platz 3, Heck, feuert nach hinten, plus 20 Prozent Schaden, Laser Stufe 1".
- Fokus ist immer sichtbar (heller Doppelring). Wer Bewegung reduziert haben will (`prefers-reduced-motion`), bekommt
  Probefeuer und Pulsieren als Standbild.

### 2.5 Rückmeldung

- **Beim Ziehen und nach der Auswahl:** passende Fassungen leuchten mit Ergebnis-Etikett, unpassende dunkeln ab. Die
  Kennzahlenzeile zeigt den Vergleich für das Ziel unter dem Zeiger: „DPS 157 → 171 ▲", „überhitzt nach 6 s → 4 s ▼",
  „Schild 84 → 96 ▲". Die Schussbahn der gezogenen Waffe erscheint schon am Ziel, bevor man loslässt.
- **Beim Einbau:** Das Icon rastet ein (kurz größer, dann normal), der Ring blitzt in der Farbe des Gegenstands, eine Waffe
  gibt aus ihrer Fassung einen Probeschuss ab, Klang `equip`. Abgelehnt: Fassung wackelt, Klang `error`, Grund als
  Hinweiszeile. Ausrüstung zeigt ihre Wirkung am Schiff: Düse zündet, Schildring baut sich auf, Kante wird dick.
- **Schussbahnen:** Für jede eingebaute Waffe eine blasse Bahn von der Mündung bis zum Rand der Bucht: Linie für Geschosse,
  Fächer für Streuung, Schlangenlinie für Welle, durchgezogen für Strahl, Kreisbogen für den Turm, gebogener Pfeil für
  Zielsuche. Das ist immer an und kostet fast nichts.
- **Probefeuer (▶ Probe):** Drei Sekunden lang laufen echte Geschosse (`gfx.drawShot`, `gfx.drawBeam`) im Takt der Waffen
  über diese Bahnen. Keine Gegner, kein Schaden, keine Engine – nur Bahnen aus einer reinen Rechenfunktion. Wer mehr will:
  Knopf „Im Testgelände ausprobieren" im Blatt startet das Testgelände mit Schiff und Belegung.
- **Hitze am Schiff:** Die Kühllamellen sind kühl-cyan bei Dauerfeuer und pulsieren orange bis rot, je früher das Schiff
  überhitzt. **Energie am Schiff:** Der Kern leuchtet grün bei gedecktem Bedarf und flackert bernsteinfarben, wenn der
  Speicher leerläuft. Die Zahlen stehen immer zusätzlich in der Kennzahlenzeile – Farbe ist nie die einzige Auskunft.

---

## 3. Datenmodell der Waffenplätze und Wirkung im Flug

### 3.1 Felder in `js/data/ships.js`

```js
corsair: { /* … wie bisher … */
  mounts: [                                        // Waffenplätze von links nach rechts, bei gleichem x von vorn nach hinten
    { x: -17, y: 2,   dir: 0,   art: 'fluegel' },                 // Platz 1
    { x: 0,   y: -18, dir: 0,   art: 'bug', haupt: true },        // Platz 2
    { x: 0,   y: 11,  dir: 180, art: 'heck' },                    // Platz 3
    { x: 17,  y: 2,   dir: 0,   art: 'fluegel' }                  // Platz 4
  ],
  co: { x: 0, y: -3 },                             // Kanzel (nur bei xCopilot > 0); mit Sitz ein Platz der art 'turm'
  duesen: [[-4, 14], [4, 14]]                      // Basis-Triebwerk; fehlt das Feld: [[0, 10]]
}
```

| Feld | Bedeutung |
|---|---|
| `x`, `y` | Ort in den Einheiten der Silhouette (`gfx.SHAPES`: x nach rechts, y negativ = vorn; 1 Einheit = 1 px im Flug). Ist Ankerpunkt im Dock und Mündung im Flug. |
| `dir` | Feuerrichtung in Grad: 0 = voraus, 90 = rechts, 180 = achteraus, −90 = links. Im Flug: Winkel = −90° + `dir`. |
| `art` | `bug`, `fluegel`, `heck`, `seite`, `turm` – steuert Zeichen, Vorlesetext und die Regelwerte aus 3.2. |
| `haupt` | genau eine Fassung je Schiff; hier landet die erste Waffe (Startwaffe, automatisch ausgerüstete Drops). Schiffe ohne Mittelplatz: die linke vordere. |
| `leicht` | optional; leichte Fassung. |
| `arc` | nur `turm`: Schwenkbereich in Grad, mittig um `dir` (360 = rundum). |
| `dmg` | optional; überschreibt den Schadensfaktor der Platzart für diesen einen Platz. |
| `name` | optional; Eigenname im Blatt („Heckstand", „Rammbug links"). |

- `slots` bleibt und muss gleich `mounts.length` sein (Selbsttest).
- Abstand zweier Waffenplätze mindestens 7 Einheiten (Selbsttest), damit die Fassungen im Dock nicht übereinander liegen.
- Ausleger: Plätze dürfen bis x = ±30 außerhalb des Umrisses liegen. Sie werden als Strebe mit Gondel gezeichnet und gehören
  **nicht** zur Trefferfläche des Schiffs.
- Die Zahl der Ausrüstungsfassungen steht weiter in `xBoost`, `xShield`, `xGen`, `xArmor`, `xCooler`, `xRepair`,
  `xTractor`, `xCopilot` (künftig 0–3). Ihre Orte stehen nicht je Schiff in den Daten: Eine Regel in `gfx/shapes.js`
  leitet sie aus Umriss und `duesen` ab (Düsen neben den Basisdüsen, Kern bei y = 4, Lamellen an der hinteren Flanke,
  Panzerkante an der breitesten Stelle). Nur wo das schlecht aussieht, überschreibt ein optionales Feld
  `dock: { boost: [[x, y], …], … }`.

### 3.2 Platzregeln (neu: `SP.MOUNT` in `js/data/balance.js`)

Vier Regeln, mehr nicht:

1. **Ort und Richtung.** Jede Waffe feuert von ihrem Platz in dessen Richtung.
2. **Leichte Fassung.** Nimmt keine aufladende Waffe (Superwaffe). Sitzt an dünnen Flügelspitzen und Auslegern.
3. **Platzbonus.** Heckplätze: Schaden ×1,5, Seitenplätze ×1,2, als Ausgleich dafür, dass selten etwas davorsteht. Gilt nicht für
   Waffen ohne Richtung (Flächenwirkung).
4. **Turm.** Zielt selbst auf den nächsten Gegner im Schwenkbereich, dreht mit begrenztem Tempo, Schaden ×0,8. Die Kanzel
   ist ein Rundum-Turm ohne diesen Abzug; ihr Schaden kommt vom Co-Pilot-Sitz (5.3).

Verworfen: „nur der Mittelplatz trägt Superwaffen" (nimmt der Vorgabe „jede Waffenart zur Superwaffe" zu viel Freiheit) und
Einschränkungen nach Geschossart je Platz (zu viele Sonderfälle, schwer zu zeigen).

### 3.3 Wirkung im Flug

| Waffenverhalten | an einem versetzten oder gedrehten Platz |
|---|---|
| Geschoss, Energieblase | startet an der Mündung, fliegt in Platzrichtung |
| Streuung (Fächer) | Fächer mittig um die Platzrichtung; parallele Mehrfachschüsse quer zur Richtung versetzt |
| Flamme, Kegel | Kegel ab Mündung in Platzrichtung – am Heck ein Schutz gegen Verfolger |
| Strahl | ab Mündung in Platzrichtung bis zum Bildrand oder Gelände; Seitenstrahlen werden beim Fliegen zur Sense |
| Welle | pendelt um die Platzrichtung |
| selbst zielend beim Abfeuern (heute Scharfschützengewehr) | sucht sein Ziel nur in einem Kegel von ±35° um die Platzrichtung; sonst geradeaus in Platzrichtung |
| zielsuchend | startet in Platzrichtung, lenkt dann frei – die natürliche Wahl für Heck und Seite |
| Flächenwirkung ohne Richtung | Platz ohne Bedeutung, kein Platzbonus |
| aufladende Waffe | wie ihre Form, von ihrem Platz; nicht in leichten Fassungen |
| Turm, Co-Pilot | dreht innerhalb `arc` auf das Ziel; Mündung am Drehkranz |

- Die Schräglage im Kurvenflug bleibt Zierde: Mündungen wandern nicht mit.
- Mündungsfeuer, Ladeblitz und Druckring der Superwaffen entstehen an der Mündung des Platzes statt am Bug.
- **Runde Waffenknöpfe:** in Platzreihenfolge von links nach rechts, also in derselben Anordnung wie am Schiff; Tasten 1–5
  in dieser Reihenfolge, der Co-Pilot als letzter Knopf (Taste 6). Jeder Knopf trägt am Rand eine kleine Richtungsmarke
  (oben, unten, seitlich; beim Turm ein Kreispfeil). Aufladende Waffen zeigen den Ladering wie heute.
- **Reihenfolge beim automatischen Ausrüsten** (Drop im Flug, Doppelklick): Hauptfassung, dann die übrigen nach Abstand zur
  Mittelachse von innen nach außen, Heck und Seite zuletzt; Plätze, in die die Waffe nicht passt, werden übersprungen.
- **Belegung je Schiff** statt einer gemeinsamen Liste: Platz 1 ist auf jedem Schiff etwas anderes. Regel für Waffen und
  Ausrüstung gleich, siehe 5.5.

---

## 4. Die 20 Schiffe: Waffenlayout und Fassungen

Zeichen: ↑ voraus · ↓ achteraus · ← → Seite · ↖ ↗ schräg · ⤨ nach innen gedreht · ⟳ Turm · ◎ Kanzel · H Hauptfassung ·
l leichte Fassung. Koordinaten (x, y) in Einheiten der Silhouette, Plätze in Nummernfolge.

### 4.1 Die vier heutigen Schiffe

```
 VANGUARD – enger Dreizack     PHANTOM – eine Linie      CORSAIR – Kreuz mit Heck      AEGIS – Breitwand mit Auslegern

         ↑                           ↑                          ↑                              ↑
        (2)H                        (1)H                       (2)H                           (3)H
      ↑ ╱ ╲ ↑                       ╱ ╲                 ↑     ╱   ╲     ↑           ⤨      ↑ ╱   ╲ ↑      ⤨
     (1) ◎ (3)                     ╱ ↑ ╲               (1)═══╡  ◎  ╞═══(4)         (1)l──(2)  ◎  (4)──(5)l
      ╱     ╲                     ╱ (2) ╲                     ╲ (3) ╱                      ╲       ╱
     ╱___▼___╲                   ╱___▼___╲                     ▼ ↓ ▼                        ╲__▼__╱
```

| Schiff | Plätze (x, y, dir) | Besonderheit |
|---|---|---|
| Vanguard (3 + Kanzel) | 1 (−9, 0, 0) · 2 H (0, −19, 0) · 3 (9, 0, 0) · Co (0, −4) | Drei parallele Spuren, 18 breit: fast alles trifft dasselbe Ziel. Das Lehrbuch-Layout. |
| Phantom (3) | 1 (−8, 3, 0) · 2 H (0, −21, 0) · 3 (8, 3, 0) | Drei enge parallele Spuren, 16 breit. Früher zwei Plätze auf der Mittelachse („Rückenrohr"); damit brauchte sie in der Messung mehr Versuche als die Vanguard. |
| Corsair (4 + Kanzel) | 1 (−17, 2, 0) · 2 H (0, −18, 0) · 3 (0, 11, 180) Heck ×1,5 · 4 (17, 2, 0) · Co (0, −3); `duesen` (±4, 14) | Flügelgeschütze 34 auseinander und ein Heckstand zwischen den zwei Triebwerken. Nach vorn nur drei Waffen, dafür Schutz nach hinten. |
| Aegis (5 + Kanzel) | 1 l (−26, 6, +4) · 2 (−12, −4, 0) · 3 H (0, −15, 0) · 4 (12, −4, 0) · 5 l (26, 6, −4) · Co (0, −3) | Breitestes Schiff: Ausleger 52 auseinander, um 4° nach innen gedreht, kreuzen rund 370 px voraus. Wand gegen Schwärme und Bosse; gegen ein kleines Einzelziel treffen meist nur drei. Ausleger tragen keine Superwaffe. |

### 4.2 Waffenlayouts aller 20

| Schiff | Plätze | Silhouette und Layout-Idee | Schema | Plätze (x, y, dir) | Wirkwert |
|---|---|---|---|---|---|
| Vanguard | 3 + ◎ | Pfeil; enger Dreizack | ↑ ↑H ↑ ◎ | siehe 4.1 | 3,0 + Co |
| Stilett | 1 | Nadel; das Schiff ist das Rohr, eine übergroße Bugfassung | ↑H | 1 H (0, −23, 0) | 1,0 |
| Elster | 2 | Hufeisen; je eine Fassung auf den Zangenspitzen, keine Mitte, Traktor-Emitter in der Kerbe | ↑H ↑ | 1 H (−9, −20, 0) · 2 (9, −20, 0) | 1,9 |
| Igel | 2 | Achteck; Bugrohr und Rundum-Turm auf dem Rücken | ↑H ⟳ | 1 H (0, −13, 0) · 2 Turm (0, 5, arc 360) | 1,8 |
| Phantom | 3 | Dart; enger Dreizack | ↑ ↑H ↑ | siehe 4.1 | 3,0 |
| Falke | 3 | vorgepfeilte Flügel; Brennpunkt: Spitzen 3° nach innen, alle drei Bahnen treffen sich rund 300 px voraus | ⤨ ↑H ⤨ | 1 (−16, −12, +3) · 2 H (0, −20, 0) · 3 (16, −12, −3) | 2,9 |
| Tandem | 2 + ◎ | langer Rumpf; Bugrohr, Heckstand im Leitwerk, große Kanzel mit doppeltem Co-Schaden | ↑H ↓ ◎ | 1 H (0, −21, 0) · 2 (0, 12, 180) Heck ×1,5 · Co (0, −2); `duesen` (±5, 14) | 1,35 + Co |
| Salamander | 3 | Kühlrippen; fester Fächer aus den vorderen Rippen | ↖ ↑H ↗ (12°) | 1 (−12, −8, −12) · 2 H (0, −17, 0) · 3 (12, −8, +12) | 2,7 |
| Dynamo | 3 | Gondeln an Auslegern; je ein Geschütz vorn auf den Gondeln, weit auseinander | ↑ ↑H ↑ (Spur 36) | 1 (−18, −6, 0) · 2 H (0, −16, 0) · 3 (18, −6, 0) | 2,8 |
| Bollwerk | 3 + ◎ | Pilz mit breitem Schildbug; Bugrohr und zwei Seitengeschütze am Schildrand | ← ↑H → ◎ | 1 (−19, −6, −90) ×1,2 · 2 H (0, −12, 0) · 3 (19, −6, +90) ×1,2 · Co (0, −2) | 1,9 + Co |
| Corsair | 4 + ◎ | Seitenflügel; Kreuz mit Heck | ↑ ↑H ↓ ↑ ◎ | siehe 4.1 | 3,15 + Co |
| Orakel | 3 + ◎ | vierzackiger Stern; Y-Stellung aus Bug und den Seitenzacken | ↖ ↑H ↗ (40°) ◎ | 1 (−17, 0, −40) · 2 H (0, −20, 0) · 3 (17, 0, +40) · Co (0, −3) | 2,2 + Co |
| Mantikor | 4 | Delta mit Heckstacheln; drei enge Bugrohre und der Skorpionschwanz als Heckturm | ↑ ↑H ⟳ ↑ | 1 (−10, −3, 0) · 2 H (0, −21, 0) · 3 Turm (0, 9, arc 360) · 4 (10, −3, 0); `duesen` (±8, 15) | 3,8 |
| Nest | 3 + ◎ | Flugdeck; **asymmetrisch**: alle Waffen auf der Insel an Steuerbord, links die Buchten der Wingmen | (leer) ↑H ↑ ⟳ ◎ | 1 H (6, −16, 0) · 2 (15, −6, 0) · 3 Turm (15, 6, arc 360) · Co (0, −2) | 2,6 + Co |
| Koloss | 4 + ◎ | Rammbug mit Kerbe; Zwillingsrohre im Rammbug und eine Breitseite je Flanke | ← ↑H ↑ → ◎ | 1 (−20, 3, −90) ×1,2 · 2 H (−5, −17, 0) · 3 (5, −17, 0) · 4 (20, 3, +90) ×1,2 · Co (0, −2) | 2,9 + Co |
| Sturmvogel | 4 | Möwe; vier Spuren ohne Mitte, außen an den dünnen Flügelspitzen leichte Fassungen | ↑l ↑H ↑ ↑l | 1 l (−20, 6, 0) · 2 H (−11, −6, 0) · 3 (11, −6, 0) · 4 l (20, 6, 0) | 3,6 |
| Seraph | 4 | X-Flügler; vordere Klingen parallel, hintere 5° nach innen (kreuzen rund 200 px voraus) | ⤨ ↑H ↑ ⤨ | 1 (−17, 12, +5) · 2 H (−15, −15, 0) · 3 (15, −15, 0) · 4 (17, 12, −5) | 3,7 |
| Hekate | 5 | Dreizack; drei Zinken voraus (äußere leicht), dazu zwei Flankenrohre schräg nach außen | ↖ ↑l ↑H ↑l ↗ (25°) | 1 (−15, −3, −25) · 2 l (−12, −19, 0) · 3 H (0, −21, 0) · 4 l (12, −19, 0) · 5 (15, −3, +25) | 4,0 |
| Gletscher | 5 | Kristall mit Radiatoren; Vorhang aus fünf dichten parallelen Spuren, vier davon auf den Radiatoren | ↑ ↑ ↑H ↑ ↑ (Spur 34) | 1 (−17, 6, 0) · 2 (−8, 5, 0) · 3 H (0, −20, 0) · 4 (8, 5, 0) · 5 (17, 6, 0) | 4,8 |
| Aegis | 5 + ◎ | Schildform; Breitwand mit Auslegern | ⤨l ↑ ↑H ↑ ⤨l ◎ | siehe 4.1 | 4,7 + Co |

Damit gibt es: ein besonders breites Schiff mit Auslegern (Aegis; dazu Dynamo und Sturmvogel), Heckwaffen (Corsair, Tandem),
Seitenbatterien (Bollwerk, Koloss), Drehtürme (Igel, Mantikor, Nest und jede Kanzel), ein asymmetrisches Schiff (Nest),
gebündelte (Phantom, Falke, Seraph) und gefächerte Layouts (Salamander, Orakel, Hekate). Kein Layout kommt zweimal vor.

### 4.3 Balance-Hinweise zum Waffenlayout

**Wirkwert** = grobe Schätzung, wie viele „volle Bugwaffen" ein Layout gegen ein kleines Ziel voraus wert ist. Gewichte:
Spur bis 10 neben der Mitte 1,0 · weiter außen 0,9 · nach innen gedreht 0,95 · schräg bis 15° 0,85 · schräg 25–45° 0,6 ·
Seite 0,45 und Heck 0,35 (noch mit Bonus ×1,2 gerechnet; Heck hat heute ×1,5) · Turm 0,8. Geschätzt, nicht gemessen; gegen Bosse und Schwärme zählen
breite und schräge Plätze mehr, als die Zahl zeigt.

- **Stärker macht:** enge Spuren (voller Schaden auf ein Ziel), Türme (treffen ohne Zielen), viele schwere Fassungen (mehr
  Superwaffen), Heckplatz in Missionen mit Verfolgern.
- **Schwächer macht:** weite Spuren und Schrägen gegen Einzelziele, leichte Fassungen, Seiten- und Heckplätze im Kampf gegen
  einen Boss voraus.
- **Prüfen gegen Preis und Grundwerte** (Balancing-Agent, `tools/balance`):
  - Tandem (1,35), Bollwerk (1,9) und Orakel (2,2) liegen nach vorn klar unter ihrer Platzzahl. Beim Tandem trägt der
    doppelte Co-Schaden. Bei Bollwerk und Orakel entweder den Schadensfaktor des Schiffs anheben oder den Preis senken.
  - Die Aegis verliert gegenüber heute (fünf Waffen aus einem Punkt) an Wirkung gegen kleine Einzelziele. `SCHIFFE.md` 2.2
    verlangt, dass sie in jeder Wertung vorn liegt: mit dem Gletscher (4,8) nachmessen; Stellschraube ist der Drehwinkel der
    Ausleger.
  - Zielsuchende Waffen heben den Nachteil von Heck, Seite und Auslegern auf und bekommen dort den Bonus. Das ist als
    Belohnung für kluges Bestücken gewollt; ihr eigener Abzug (×0,9, langsamer) muss das decken.
  - Schüsse auf weiten Spuren treffen Gelände am Rand früher. Ausleger gehören nicht zur Trefferfläche – sonst wäre das
    breite Schiff doppelt bestraft.
- `SCHIFFE.md` führt bei fünf Schiffen noch die Nova-Salve als Skill. Die Nova-Salve ist inzwischen eine Superwaffe; die
  Skill-Zuordnung dort ist zu überarbeiten (nicht Teil dieses Konzepts).

### 4.4 Fassungen für Ausrüstung je Schiff

Überarbeitung der Tabelle 1.3 aus `SCHIFFE.md`: Anzahl je Kategorie 0–3, **fett** = geändert. Die Fassungen sind neben dem
Waffenlayout der zweite Teil der Schiffsidentität. Jede Waffenfassung (und die Kanzel) hat zusätzlich eine
Waffenkühler-Fassung.

| Schiff | Antrieb | Schild | Energie | Panzer | Kühler | Reparatur | Traktor | Kanzel | Summe | Profil |
|---|---|---|---|---|---|---|---|---|---|---|
| Vanguard | 1 | 1 | 1 | 1 | **0** | **0** | 1 | 1 | 6 | Startschiff: von fast allem eine, nichts gegen Hitze, keine Reparatur |
| Stilett | 2 | 1 | 1 | 0 | 0 | 0 | 1 | 0 | 5 | schnell und nackt |
| Elster | 1 | 1 | 1 | 0 | 1 | 0 | **2** | 0 | 6 | zwei Traktorfassungen: der Sammler |
| Igel | 0 | 1 | 1 | **3** | 1 | 1 | 0 | 0 | 7 | drei Panzerfassungen |
| Phantom | **3** | 0 | 1 | 0 | 1 | 0 | 1 | 0 | 6 | drei Antriebsfassungen, kein Schild-Ausbau |
| Falke | 2 | 1 | 1 | 0 | 1 | 0 | 1 | 0 | 6 | |
| Tandem | 1 | 1 | 1 | 1 | 1 | 0 | 1 | 1 | 7 | |
| Salamander | 1 | 1 | 0 | 1 | **3** | 0 | 0 | 0 | 6 | drei Kühler, kein Energie-Ausbau |
| Dynamo | 2 | 1 | **3** | 1 | 0 | 1 | 1 | 0 | 9 | drei Energiefassungen, kein Kühler |
| Bollwerk | 1 | **3** | 2 | 0 | 1 | 0 | 0 | 1 | 8 | drei Schildfassungen, kein Panzer |
| Corsair | 2 | 1 | 2 | 1 | 2 | 1 | 1 | 1 | 11 | hat alles, nichts dreifach |
| Orakel | 1 | 1 | 2 | 1 | 1 | 0 | 1 | 1 | 8 | |
| Mantikor | 2 | 1 | 1 | 0 | 1 | 0 | 1 | 0 | 6 | |
| Nest | 1 | 1 | 2 | 1 | 1 | 1 | 1 | 1 | 9 | |
| Koloss | 0 | 1 | 1 | **3** | 1 | **2** | 0 | 1 | 9 | drei Panzer, zwei Reparatur, kein Antrieb |
| Sturmvogel | 2 | 1 | 2 | 0 | 2 | 0 | 1 | 0 | 8 | |
| Seraph | 2 | 2 | 2 | 1 | 2 | 1 | 1 | 0 | 11 | |
| Hekate | 1 | 1 | 2 | 0 | 1 | 0 | 1 | 0 | 6 | |
| Gletscher | 0 | 1 | 1 | 1 | **3** | 1 | 0 | 1 | 8 | drei Kühler |
| Aegis | 0 | 2 | 2 | 2 | 2 | 1 | 0 | 1 | 10 | breit ausgebaut, kein Antrieb, kein Traktor |

Hinweise für das Balancing: Dreifach-Fassungen häufen +x **und** ×y (5.2); die Obergrenze je Wert gehört in die Messung
(Kühlung des Gletschers, Schild des Bollwerks). Die Vanguard verliert gegenüber heute Kühler- und Reparaturplatz; in alten
Spielständen wandern die Geräte ins Lager (5.8).

---

## 5. Ein Inventar, Ausrüstung als Gegenstände

**Stand der Umsetzung (W4, 23.12.2026).** Gebaut sind Katalog (`js/data/items.js`), Modell (`js/model/items.js`), Fassungen
am Schiff und Händlerregal (`js/ui/gear.js`, `js/ui/dock.js`) und Selbsttests (`js/tests/ausruestung.js`). Abweichend von den
folgenden Unterabschnitten gilt vorerst:

- **Werte:** Die +x sind so gewählt, dass die Corsair genau wie vorher fliegt. Weil +x jetzt fest statt prozentual ist, ändern
  sich mit Gerät: Vanguard Tempo −1,6 %, Schild +6,7 %; Phantom Tempo −3,7 %; Aegis Schild −11 %, Aufladung −8 %, Hülle −7,6 %
  (zwei Platten −11,8 %), Kühlung −9 % (zwei Kühler −14 %).
- **Stufen:** Aufwerten gegen Credits bleibt, kein Verschmelzen und Teilen. Verkauf freier Geräte für 50 %, ohne Rückkauf.
- **Varianten:** nur die elf bisherigen Geräte. Zusatzeffekte stehen im Feld `fx`; Schnelllader und Energiegenerator nutzen es.
- **Spielstand:** Version bleibt 4. Neu sind `gear` (Bestand je „Gerät:Stufe", eingebaute mitgezählt) und `ships[id].fit`
  (Fassungen). Fehlt `gear`, wird aus `eq`, `eqLvl` und `wcool` umgewandelt; diese Felder bleiben als Abschrift stehen.
- **Bedienung:** Reiter „Lager Waffen", „Lager Geräte" und „Händler"; der Reiter wechselt zugleich die Ebene am Schiff. Die
  Fassungen sind beschriftete Schilder mit Linie zum Sitz am Rumpf, nicht 32-px-Ringe, damit sie am Handy lesbar bleiben.
- **Offen:** Ausrüstung am Schiff und im Flug sichtbar zeichnen, Attribute aus dem Hangar in die Pilotenleiste (W5).

### 5.1 Grundsatz

- Schildgeneratoren, Booster, Energiegeneratoren, Panzerplatten, Kühler, Reparaturmodule, Traktorstrahlen, Waffenkühler
  und der Co-Pilot-Sitz sind **Gegenstände** mit Icon. Man kauft sie beim Händler (nur zwischen Missionen), findet sie als
  Drop, lagert sie im Inventar und zieht sie in eine passende Fassung am Schiff – und wieder heraus. Ein- und Ausbau
  kosten nichts und gehen auch zwischen Etappen.
- Das Schiff gibt nur die Fassungen vor (4.4). **In einer Fassung ist die Variante frei:** In zwei Schildfassungen dürfen
  zwei Kapazitätsgeneratoren stecken oder einer und ein Schnelllader. Die heutige feste Reihenfolge („erst Kapazität, dann
  Aufladung") entfällt.
- **Basisgeräte bleiben fest** (Entscheidung): Sie sind die Grundwerte des Schiffs und der Ausgangspunkt der Formel. Ein
  Schiff ohne Antrieb oder Kern gibt es dadurch nie, und Schiffe können sich später durch bessere Basisgeräte
  unterscheiden, ohne dass daraus ein zweites System wird.
- Attributpunkte sind Werte des Piloten und keine Gegenstände (5.7).

### 5.2 Ein Format, eine Formel

Jeder Gegenstand trägt genau **einen festen Zuschlag +x** und **einen Multiplikator ×y** auf genau einen Wert, dazu
optional einen Zusatzeffekt.

```
Wert mit Attribut:    Wert = (Schiffsbasis + Summe aller +x) × (1 + Attributstufen × Wirkung je Stufe × (1 + Summe aller y))
Wert ohne Attribut:   Wert = (Schiffsbasis + Summe aller +x) × (1 + Summe aller y)
```

- Angezeigt wird der Multiplikator als „×(1 + y)": y = 0,5 steht auf der Karte als „Schild-Upgrades ×1,5".
- **Mehrere Gegenstände auf denselben Wert:** +x wird addiert, y wird **addiert**, nicht multipliziert. ×1,5 und ×1,5
  ergeben ×2,0 (nicht ×2,25), drei davon ×2,5. So bleibt es auch mit drei Fassungen überschaubar.
- Damit bleibt das ursprüngliche Konzept erhalten: Ein Attributpunkt bringt umso mehr, je besser die eingebaute Ausrüstung
  ist. Schild ohne Gerät: +8 % je Attributstufe; mit einem Generator ×1,5: +12 %; mit ×2,0: +16 % – dieselben Zahlen wie
  heute bei Gerätestufe 1 und 2.
- +x wirkt sofort beim Einbau und hilft kleinen Schiffen am meisten; ×y lohnt sich erst mit vielen Attributpunkten und auf
  Schiffen mit hoher Basis. Daraus entstehen die Varianten.

**Welcher Wert, welcher Fall** (Stufe 1; x und y aus den heutigen Werten an der Vanguard abgeleitet):

| Kategorie | Wert | Attribut | Fall | Schiffsbasis | Grundvariante: +x, ×(1+y) | Energie |
|---|---|---|---|---|---|---|
| Antrieb | Tempo | Geschwindigkeit | mit | `speed` | Schubdüse: +45, ×1,5 | 8,8/s beim Bewegen (+1,2 je Stufe) |
| Antrieb | Wendigkeit | Wendigkeit | mit | 1,0 | Manöverdüse: +0,45, ×1,5 | 8,8/s beim Bewegen (+1,2) |
| Schild | Schildpunkte | Schild | mit | `shield` | Kapazitätsgenerator: +25, ×1,5 | 4,8/s beim Laden (+1) |
| Schild | Aufladung je Sekunde | Schildregeneration | mit | `regen` | Schnelllader: +7, ×1,5 | 4,8/s beim Laden (+1) |
| Energie | Erzeugung je Sekunde | Energie | mit | 10 | Reaktor: +10, ×1,5 | – |
| Panzer | Hüllenpunkte | Hülle | mit | `hull` | Verbundplatte: +40, ×1,5 | – |
| Kühler | Wärmeabfuhr je Sekunde | Kühlung | mit | `cool` | Radiator: +6, ×1,5 | 0,42 je abgeführter Hitzeeinheit |
| Waffenkühler | Hitzeminderung dieser einen Waffe, in Prozentpunkten (höchstens 80) | – | ohne | 0 | Waffenkühler: +40, ×1,0 | 3,1/s beim Feuern (+0,8) |
| Reparatur | Hülle je Sekunde | – | ohne | 0 | Reparaturdrohne: +2, ×1,0 | 4/s beim Reparieren (+1) |
| Traktor | Einsammelweite in px | – | ohne | 110 | Traktorstrahl: +220, ×1,0 | 2/s beim Anziehen (+1) |
| Kanzel | Schaden der Co-Pilot-Waffe | – | ohne | 100 % | Co-Pilot-Sitz: +0, ×1,0 | 2/s, während seine Waffe feuert (+0,5) |

Die Obergrenze der Wendigkeit (`AGILE_MAX`) bleibt. Für die Skill-Abklingzeit gibt es keine Kategorie (später denkbar:
Skill-Modul).

### 5.3 Stufen und Varianten

**Stufe (1 bis 4) gehört zum Gegenstand**, nicht mehr zum Platz. Zwei gleiche Gegenstände gleicher Stufe verschmelzen zur
nächsten Stufe, und jede Stufe lässt sich wieder teilen – dieselbe Regel wie bei Waffen, kostenlos. Das bezahlte
„Aufwerten" entfällt. Damit ist kein gefundener Gegenstand Abfall: Der zweite Radiator macht den ersten besser.

| Stufe hebt | mit Attribut | ohne Attribut |
|---|---|---|
| +x | +25 % des Stufe-1-Werts je Stufe (Kapazitätsgenerator: 25 / 31 / 38 / 44) | Reparatur, Traktor ebenso; Waffenkühler +5 Punkte je Stufe; Sitz bleibt 0 |
| y | +0,5 je Stufe (×1,5 / ×2,0 / ×2,5 / ×3,0 – wie die heutigen Gerätestufen) | Reparatur +0,15 · Traktor, Waffenkühler, Sitz +0,1 je Stufe |

Probe gegen heute: Reparatur 2,0 / 2,9 / 3,9 / 5,1 Hülle/s (heute 2 / 3 / 4 / 5) · Waffenkühler 40 / 50 / 60 / 72 Punkte
(heute 40 / 50 / 60 / 70) · Sitz +0 / 10 / 20 / 30 % (wie heute) · Traktor 330 / 424 / 528 / 644 px (heute 330 / 440 / 550
/ 660).

**Beispielvarianten** (Gerüst; „später" = Zusatzeffekt noch nicht gebaut, das Feld ist vorgesehen):

| Kategorie | Variante | +x | ×(1+y) | Zusatzeffekt |
|---|---|---|---|---|
| Schild | Kapazitätsgenerator | +25 Schild | ×1,5 | – |
| Schild | Schnelllader | +7 Aufladung/s | ×1,5 | Schild setzt 0,9 s früher wieder ein (heutige Wirkung) |
| Schild | Resonanzgenerator | +10 Schild | ×2,5 | später: beim Brechen des Schilds ein Impuls gegen nahe Geschosse |
| Antrieb | Schubdüse | +45 Tempo | ×1,5 | – |
| Antrieb | Manöverdüse | +0,45 Wendigkeit | ×1,5 | – |
| Antrieb | Sprungdüse | +25 Tempo | ×1,25 | später: Ausweichschub bei doppeltem Richtungstipp |
| Energie | Reaktor | +10 Erzeugung/s | ×1,5 | Speicher +50 (heutige Wirkung) |
| Energie | Speicherbank | +5 Erzeugung/s | ×1,25 | Speicher +150 |
| Panzer | Verbundplatte | +40 Hülle | ×1,5 | – |
| Panzer | Reaktivpanzer | +25 Hülle | ×1,25 | später: der erste Treffer alle 10 s zählt halb |
| Kühler | Radiator | +6 Wärmeabfuhr/s | ×1,5 | – |
| Kühler | Wärmespeicher | +3 Wärmeabfuhr/s | ×1,25 | später: Überhitzung erst bei 120 statt 100 |
| Reparatur | Reparaturdrohne | +2 Hülle/s | ×1,0 | – |
| Reparatur | Notreparatur | +1 Hülle/s | ×1,0 | später: dreifache Rate unter 25 % Hülle |
| Traktor | Traktorstrahl | +220 px | ×1,0 | – |
| Traktor | Magnetfeld | +110 px | ×1,0 | später: zieht auch Münzen doppelt so schnell |
| Waffenkühler | Waffenkühler | +40 Punkte | ×1,0 | – |
| Waffenkühler | Kryo-Mantel | +25 Punkte | ×1,0 | später: die Waffe feuert bei Überhitzung noch 1 s weiter |
| Kanzel | Co-Pilot-Sitz | +0 | ×1,0 | macht die Kanzel zur Waffenfassung |

**Datenformat** (neu: `js/data/items.js`, `SP.ITEMS`; die Kategorien mit Fall, Attribut, Energiebedarf und Stufenregel
bleiben in `SP.EQUIP` in `js/data/balance.js`):

```js
kapgen:   { art: 'shield', name: 'Kapazitätsgenerator', wert: 'shield', x: 25, y: 0.5, price: 1000, color: '#4d7dff', desc: '…' },
resonanz: { art: 'shield', name: 'Resonanzgenerator',   wert: 'shield', x: 10, y: 1.5, price: 1400, color: '#9a7dff', desc: '…',
            effekt: { id: 'bruchimpuls', r: 120 } }      // effekt: Kennung und Werte; die Wirkung liegt in game/combat.js
```

Schlüssel wie bei Waffen: `kapgen:2` = Kapazitätsgenerator Stufe 2. Ein Selbsttest prüft: jeder Gegenstand hat genau eine
`art`, einen `wert`, endliches `x` und `y`.

### 5.4 Die Rechnung an zwei Beispielen

Schild der Vanguard: Basis 50, Wirkung 8 % je Attributstufe (eine Stufe = 3 Punkte).

| | ohne Gerät | Kapazitätsgenerator 1 (+25, ×1,5) | Resonanzgenerator 1 (+10, ×2,5) |
|---|---|---|---|
| **früh:** 1 Attributstufe | 50 × (1 + 0,08) = **54** | 75 × (1 + 0,08 × 1,5) = **84** | 60 × (1 + 0,08 × 2,5) = **72** |
| **spät:** 8 Attributstufen | 50 × (1 + 0,64) = **82** | 75 × (1 + 0,64 × 1,5) = **147** | 60 × (1 + 0,64 × 2,5) = **156** |

Früh gewinnt der feste Zuschlag, spät der Multiplikator; die beiden Generatoren tauschen bei etwa fünf Attributstufen den
Platz. Genau diese Entscheidung soll die Vergleichskarte sichtbar machen.

Mehrere Fassungen – Aegis (Basis 100, 8 Attributstufen) mit Kapazitätsgenerator Stufe 2 (+31, y 1,0) und
Resonanzgenerator Stufe 1 (+10, y 1,5): (100 + 31 + 10) × (1 + 0,64 × (1 + 1,0 + 1,5)) = 141 × 3,24 = **457**.

**Vergleichskarte** (gewählter Gegenstand gegen den in der Zielfassung):

```
 ┌───────────────────────────────────────────────┐
 │ ◉ Resonanzgenerator 1          Schild-Fassung │
 │ +10 Schild · Schild-Upgrades ×2,5             │
 │ Zusatz: Impuls, wenn der Schild bricht        │
 ├───────────────────────────────────────────────┤
 │ statt Kapazitätsgenerator 1 (+25, ×1,5)       │
 │ Schild   147 → 156  ▲ 9                       │
 │ davon fest 75 → 60 ▼ · durch 8 Stufen ×1,96 → ×2,60 ▲ │
 │ Energie  reicht → reicht                      │
 │ [ Einbauen ]   [ Teilen ]   [ Verkaufen ◈ 350 ]│
 └───────────────────────────────────────────────┘
```

Oben immer dieselben zwei Angaben in derselben Reihenfolge („+x Wert · Wert-Upgrades ×y"), darunter das Ergebnis für
**dieses** Schiff mit **diesen** Attributpunkten als eine Zahl vorher → nachher. Die Zeile „davon fest … durch Stufen …"
erklärt, woher der Unterschied kommt. Bei mehreren Fassungen steht am Schiff die Summe: „Schild-Upgrades gesamt ×3,5
(1 + 1,0 + 1,5)".

### 5.5 Besitz, Schiffswechsel

- Das Lager zählt jeden Gegenstand und jede Waffe einmal, auch wenn sie eingebaut sind (wie heute bei Waffen).
- **Jedes Schiff merkt sich seine eigene Bestückung** für Waffen und Ausrüstung. Ein Exemplar darf in mehreren Schiffen
  eingetragen sein, weil immer nur eines fliegt. Die Kachel trägt die Marke „E" für „im aktiven Schiff eingebaut".
- Beim ersten Wechsel auf ein neues Schiff wird die Bestückung des alten übernommen, soweit Fassungen und Plätze passen
  (Waffen in der Reihenfolge aus 3.3). Was nicht passt, liegt einfach im Lager; eine Hinweiszeile nennt es: „Radiator 2
  passt nicht – die Vanguard hat keine Kühlerfassung."
- Wird ein Exemplar verbraucht (verschmolzen, fusioniert, verkauft), leert sich die Fassung in jedem Schiff, das es nicht
  mehr decken kann; das Blatt warnt vorher.

### 5.6 Das Lager und der Händler

```
 LAGER  12                     Alle · Waffen · Upgrades · Geräte          ⇅ Art ▾
 ┌────┐ ┌────┐ ┌────┐ ┌────┐   Kachel:  ┌──────────┐
 │ ✦ 2│ │ ● 1│ │ ◆ 1│ │ ≫×4│            │ 2      ×3│  Stufe links oben, Stapel rechts oben
 └────┘ └────┘ └────┘ └────┘            │    ◉     │  Icon; Rahmenfarbe = Art
 ┌────┐ ┌────┐ ┌────┐ ┌────┐            │ E     F2 │  E = eingebaut, Marken für Upgrades
 │ ◉ 1│ │ ◉ 2│ │ ▤ 1│ │ ✚ 1│            │ Kap.-Gen.│  Name, zweizeilig
 └────┘ └────┘ └────┘ └────┘            └──────────┘
```

- **Ein Raster für alles:** Waffen, Bausteine (falls `WAFFEN.md` sie trennt), Waffen-Upgrades, Ausrüstung. Gleiche
  Gegenstände gleicher Stufe stapeln („×3"). Rezepte sind Wissen und stehen im Buch, nicht im Raster.
- **Filter:** Alle · Waffen · Upgrades · Geräte, bei Geräten eine zweite Zeile mit den Kategorie-Symbolen. Antippen einer
  leeren Fassung setzt den Filter „passt hier". **Sortierung:** Art (Vorgabe), Stufe, Neu zuerst, Name. Neu Gefundenes
  trägt bis zum ersten Antippen einen Punkt.
- **Keine Platzbegrenzung** (Vorschlag): Stufen verdoppeln den Bedarf, ein volles Lager würde genau das Sammeln bestrafen,
  von dem das Spiel lebt. Ordnung schaffen Stapel, Filter und Sortierung.
- **Verschmelzen im Raster:** Kachel auf gleiche Kachel ziehen – oder im Blatt „Verschmelzen" – ergibt die nächste Stufe,
  für Ausrüstung wie für Waffen.
- **Händler = dasselbe Raster gegenüber.** Regale: Waffen, Geräte, Rezepte. Am PC liegt das Händler-Raster rechts, das Lager
  links: Kachel hinüberziehen oder antippen, gekauft wird erst im Blatt („Kaufen ◈ x" mit Vergleich zur passenden
  Fassung). Schmal: Reiter „Händler"; der Verkauf läuft dort über das Blatt.
- **Verkaufen: ja** (Vorschlag), nur beim Händler, zu 25 % des Kaufpreises, verdoppelt je Stufe. Der Händler behält das
  Verkaufte bis zum Verlassen der Werkstatt in einem Regal „Rückkauf" zum selben Preis – ein Fehlgriff kostet nichts.
  Waffen-Upgrades und Rezepte sind nicht verkäuflich.

**Durchgang durch die heutigen Listen**

| Heute | wird |
|---|---|
| Hangar: Liste „Ausrüstung" (Art, Platz, Stufe, Kauf- und Aufwertknopf je Zeile) | **Fassungen am Schiff** + **Kacheln** in Lager und Händler; Stufe durch Verschmelzen |
| Werkstatt: „Waffenkühler ◈ 600" unter jedem Platz | **Kachel** „Waffenkühler" + **Nebenfassung** an jeder Waffenfassung |
| Werkstatt: Platzkarten der Waffen | **Fassungen am Schiff** |
| Werkstatt: Inventar-Raster (Waffen, Upgrades) | **bleibt Raster**, jetzt mit Ausrüstung, Filtern, Sortierung |
| Werkstatt: „Basiswaffen kaufen" | **Händler-Raster**, Regal Waffen |
| Werkstatt: Wand aller Fusionsrezepte | **entfällt**; Rezeptbuch (6.2) zeigt nur Entdecktes |
| Hangar: Liste „Attribute" mit Kaufknopf je Zeile | **Pilotenleiste** am Schiff (5.7) |
| Hangar: Kennwertzeilen des aktiven Schiffs | **Kennzahlenzeile** und Blatt des Schiffs im Dock |
| Hangar: Schiffskarten mit Aufzählung „Zusatzplätze: …" | **Schiffsraster** nach `SCHIFFE.md` S3, Fassungen als Symbolzeile |
| Waffen-Upgrades (nur Drop, kein Kauf) | **bleiben Kacheln** im Lager |

### 5.7 Pilotenleiste: Attribute

```
 PILOT   ▣ Hülle 3   ◉ Schild 8   ≫ Tempo 2   ↻ Wendig 0   ⟳ Laden 1   ⏱ Skill 4   ❄ Kühlung 5   ⚡ Energie 2
         ▮▮▮▯▯▯▯▯▯▯  ▮▮▮▮▮▮▮▮▯▯   …                                (10 Segmente; das angefangene füllt sich in Dritteln)
```

- Acht Symbole mit Stufenzahl und Segmentbalken, eine Zeile (schmal: zwei Zeilen zu vier). Keine Liste, kein Rollen.
- Antippen zeigt im Blatt: Wirkung je Stufe auf diesem Schiff **mit** der eingebauten Ausrüstung („je Stufe +8 % × 2,5 =
  +20 % Schild"), den Wert jetzt und nach der nächsten Stufe, und zwischen Missionen den Knopf „Stufe kaufen ◈ x".
- Die Symbole stehen auch an ihrem Ort am Schiff als kleine Zahl (Schild am Ring, Tempo an den Düsen, Kühlung an den
  Lamellen), damit sichtbar wird, welche Fassung welches Attribut verstärkt.
- Annahme: Attributpunkte gelten für den Piloten, also für jedes Schiff (`SCHIFFE.md` 5.2, Punkt 1).

### 5.8 Umwandlung alter Spielstände

| Alt (`ships[id]`) | Neu |
|---|---|
| `eq.boost` ≥ 1 mit `eqLvl.boost[0]` = n | Schubdüse Stufe n, im Lager und in diesem Schiff eingebaut |
| `eq.boost` = 2 mit `eqLvl.boost[1]` = n | Manöverdüse Stufe n |
| `eq.shield` Platz 1 / Platz 2 | Kapazitätsgenerator / Schnelllader, je mit seiner Stufe |
| `eq.gen`, `eq.armor`, `eq.cooler` je Platz | Reaktor, Verbundplatte, Radiator, je mit seiner Stufe |
| `eq.repair`, `eq.tractor`, `eq.copilot` | Reparaturdrohne, Traktorstrahl, Co-Pilot-Sitz mit ihrer Stufe |
| `wcool[i]` = n > 0 | Waffenkühler Stufe n an der Waffenfassung, zu der Platz i nach 3.3 gehört |
| `attrs` je Schiff | je Attribut das Maximum über alle Schiffe, als Pilotenwert |
| gemeinsame Liste `slots` | Belegung des aktiven Schiffs in der Reihenfolge aus 3.3; jedes andere Schiff eine Kopie, gekürzt auf seine Plätze |

- Hat ein Schiff künftig weniger Fassungen als Geräte (Vanguard: Kühler, Reparatur), bleibt der Gegenstand im Lager.
- Niemand verliert einen Gegenstand oder eine Stufe. **Die Werte verschieben sich aber:** Der feste Zuschlag war bisher
  ein Prozentsatz der Schiffsbasis (+50 % Schild), jetzt ist er eine feste Zahl (+25). Schiffe mit kleiner Basis gewinnen,
  Schiffe mit großer Basis verlieren (Aegis, Kapazitätsgenerator: bisher +45, künftig +25). Das Balancing muss die
  Stufe-1-Werte und die Fassungszahl der großen Schiffe daran messen.
- Verschmelzen statt Aufwerten verändert die Kosten: Stufe 4 braucht acht Stück statt einem Kauf plus drei Aufwertungen
  (heute zusammen der vierfache Kaufpreis). Preise entsprechend prüfen; Funde zählen jetzt mit.

---

## 6. Crafting im Dock

Annahmen, bis `CRAFTING.md` vorliegt: Kombiniert werden zwei Teile gleicher Stufe; ein Ergebnis kann selbst wieder Zutat
sein. Fusion, Verschmelzen, Teilen und Zerlegen kosten nichts und sind umkehrbar. Deshalb gibt es **keine Rückfrage** mehr
vor einer Fusion (anders als `UIUX.md` A2 vorschlug).

### 6.1 Die Werkbank

> Ersetzt durch das Forschungslabor (`SPIELDEFINITION.md`, „Rezepte"). Teilen und Zerlegen stehen im Waffenblatt unter „Mehr".

```
 WERKBANK
 ┌─────┐     ┌─────┐           ┌─────┐
 │  A  │  +  │  B  │   ═══▶    │  ?  │    [ Kombinieren ]
 └─────┘     └─────┘           └─────┘
 Zutat        Zutat            Ergebnis
```

Zutaten kommen per Ziehen, per Tipp-Tipp oder – bei offenem Werkbank-Reiter – durch Antippen einer Lagerkachel in die erste
freie Fassung. Auch eine Waffe aus einer Schiffsfassung darf auf die Werkbank; ihr Platz wird dann leer.

| Auf der Werkbank liegt | Ergebnisfassung zeigt | Knopf |
|---|---|---|
| nur A | „Zweites Teil auflegen" | – |
| zweimal dasselbe (Waffe oder Ausrüstung), gleiche Stufe | dasselbe, Stufe n+1, mit Kennzahlen alt → neu | „Verschmelzen" |
| bekanntes Rezept | Icon und Name des Ergebnisses, Kennzahlen | „Bauen" |
| noch nie versuchte Kombination | schimmerndes „?" – kein Hinweis, ob es geht | „Kombinieren" |
| früher gescheiterte Kombination | durchgestrichenes „?", „passt nicht – schon versucht" | – |
| verschiedene Stufen | „Stufen 2 und 1 – erst angleichen" | „Laser auf Stufe 2 bringen", falls das Lager es hergibt |

**Ablauf einer Entdeckung**

```
 (Laser 2) + (Blase 2) ═▶ ( ? )        Kombinieren
        ╲       ╱
         ╲     ╱                        beide Teile gleiten zur Mitte, Lichtblitz
          ▼   ▼
        ( ✦ )  PHOTONENGESCHOSS 2       Name blendet auf · Klang · „Neues Rezept im Buch"
        [Ausrüsten]  [Ins Lager]        oder das Ergebnis direkt auf eine Fassung am Schiff ziehen
```

**Passt nicht**

```
 (Streu 1) + (Licht 1) ═▶ ( ✕ )         Fassungen wackeln, dumpfer Klang, nichts wird verbraucht
 „Passt nicht: Der Streulauf wirkt nicht auf Waffen, die schon in die Fläche gehen."
```

Beide Teile bleiben liegen. Die Begründung kommt aus den Waffendaten, wenn dort eine steht, sonst nur „Passt nicht". Der
Fehlversuch wird gemerkt und im Buch gezählt, damit niemand dasselbe zweimal probiert.

**Rückwärts: Zerlegen und Teilen.** Wer etwas in die **Ergebnisfassung** legt, sieht links die Bestandteile als Schatten:
die beiden Zutaten (Fusion) oder zweimal Stufe n−1 (Stufe). Knopf „Zerlegen" bzw. „Teilen". Die Werkbank liest sich von
links nach rechts als Bauen, von rechts nach links als Zerlegen.

**Upgrades einbauen.** Wie heute: Upgrade-Kachel auf eine Waffe ziehen – im Lager, in einer Fassung am Schiff oder auf der
Werkbank. Im Blatt der Waffe stehen je Upgrade-Art Zähler und die Knöpfe „+" und „−". Beim Verschmelzen, Bauen, Teilen und
Zerlegen wandern eingebaute Upgrades zurück ins Lager; das Blatt sagt es vorher in einer Zeile.

### 6.1a Vom Bauen zum Einbauen (umgesetzt)

Gilt vor 6.1, wo beides sich widerspricht. Code: `js/model/einbau.js` (Handlungen), `js/ui/ergebnis.js` (Ergebnisblatt),
`js/ui/workshop.js` (Kombinieren im Lager), Prüfungen in `js/tests/einbau.js`.

**Kombinieren im Lager, zwei Tipps.** Im Detailblatt jeder Waffe steht „Kombinieren". Danach ist der nächste Tipp auf eine
Waffe – Kachel oder Fassung am Schiff – die zweite Zutat, und es wird gebaut. Die Kacheln nennen dabei nur Bekanntes (nächste
Stufe, entdeckte Rezepte). Ungültiges meldet „Kombination nicht möglich" und lässt die erste Zutat gewählt. Die Werkbank beim
Händler bleibt als Weg mit Vorschau.

**Ergebnisblatt.** Nach jedem Bauen (Lager, Ziehen, Werkbank, Händler) liegt das Ergebnis mit Schaden je Sekunde und Hitze
offen da, die Hauptaktion steht darauf:

| Lage | Blatt |
|---|---|
| eine Zutat war ausgerüstet | Das Ergebnis sitzt schon in deren Fassung, ohne Rückfrage. „Fertig" zeigt es am Schiff. |
| eine Fassung ist frei | „Einbauen · Fassung n" (Hauptfassung zuerst, Kanzel zuletzt); die belegten Fassungen stehen klein darüber |
| alles belegt | je Fassung eine Kachel mit der Waffe darin und Schaden, Hitze alt → neu; ein Tipp tauscht, die alte Waffe kommt ins Lager |
| Fassung nimmt das Ergebnis nicht (aufladend in leichter Fassung) | gesperrte Kachel mit Grund |

Daneben „Weiter kombinieren", „Ins Lager" und „Rückgängig". Dasselbe Blatt fragt nach dem Platz, wenn man eine Waffe aus dem
Lager einbaut und alles belegt ist. Nach dem Einbau ist die Waffe am Schiff gewählt: dort geht es mit dem Aufwerten weiter.

**Wird die Waffe in einer Fassung kombiniert**, bleibt das Ergebnis in genau dieser Fassung, auch wenn im Lager noch ein freies
Exemplar derselben Waffe lag; das freie bleibt dann übrig.

**Rücknahme** (`SP.act.undo`): Einbau und Kombinieren lassen sich zurücknehmen, solange sich an Waffen, Upgrades und Belegungen
seither nichts geändert hat. Ein entdecktes Rezept bleibt bekannt. Käufe werden nie zurückgenommen.

**Nichts geht verloren.** Jeder Schritt ist gespeichert, bevor das Blatt erscheint. Reiterwechsel, Schließen oder Neuladen lassen
das Ergebnis im Lager.

**Marke „Neu"** (`save.neu`): Gefundenes, Gekauftes und Gebautes steht im Lager vorn, bis man es antippt oder einbaut.

**Platz für Eigenschaftssymbole (`WAFFEN.md`, BAU-0):** im Ergebnisblatt die Zeile `.fit-e` (heute Kurztext), auf der Kachel der
Streifen über dem Namen.

### 6.1b Rezepte beim Händler (umgesetzt)

Gilt vor 6.2, wo beides sich widerspricht. Code: `js/ui/bench.js`, Prüfungen in `js/tests/einbau.js`.

Der Händler hat fünf Bereiche: **Waffen** (Basiswaffen, Geräte) · **Meine Rezepte** · **Neue Rezepte** (zehn unbekannte zum
Kaufen) · **Werkbank** · **Verkauf**.

- **Meine Rezepte** zeigt alles Entdeckte und Gekaufte als fertige Waffe, das zuletzt Entdeckte vorn mit „Neu". Die Reihenfolge
  kommt aus `save.recipes`. Entdeckt ist für immer: Verbrauch, Verkauf, Zerlegen und Neuladen ändern nichts daran.
- Zu teuer: graue Kachel mit Preis. Fehlt eine noch gesperrte Basiswaffe: graue Kachel mit „ab Mission n"; das Blatt nennt sie.
- Ab neun Rezepten steht oben die Auswahl „Baustein" (nur Rezepte mit dieser Basiswaffe, mit Anzahl).
- Nach einer Entdeckung steht im Ergebnisblatt „Rezept entdeckt, ab jetzt beim Händler" mit „Zum Rezept".

### 6.1c Neue Rezepte: ansehen und neu würfeln (umgesetzt)

Code: `js/model/recipes.js` (Würfeln), `js/model/rezeptblatt.js`, `js/ui/rezeptblatt.js`, `css/rezeptblatt.css`; Prüfungen in
`js/tests/haendler.js`.

- **Blatt vor dem Kauf.** Unter dem Probefenster und den Balken stehen fünf Zahlen für Stufe 1 im aktuellen Schiff: Schaden je
  Treffer (mit „×n" bei mehreren Geschossen), Schussfolge (bei aufladenden Waffen die Ladezeit, bei Dauerstrahlen „steady"),
  Schaden je Sekunde, Hitze je Sekunde und Strom je Sekunde. Strom meint die Waffe samt dem, was das Abführen ihrer Hitze kostet.
- Darunter eine Zeile zu den Bausteinen: wie viele es sind, wie viele man besitzt und was das Bauen gleich nach dem Kauf kostet
  („ready to build from storage" oder der Preis der fehlenden Basiswaffen). **Welche** Bausteine es sind, steht erst nach dem
  Kauf da („Made from A + B"): Man kauft die Zutatenliste (6.3).
- „Details" steht neben dem Kaufknopf und zeigt: was die Waffe tut, in einem Satz; wofür sie taugt (aus ihren Eigenschaften:
  Schilde brechen, Gruppen, einzelne zähe Ziele, bewegliche Ziele, Gegner aufhalten); den Vergleich mit der Waffe der
  Hauptfassung, beide auf deren Stufe, in Prozent für Schaden je Sekunde, Hitze und Strom; dazu die Eigenschaften mit ihren Sätzen.
- Am Handy bleibt immer eine Reihe Kacheln sichtbar. Reicht der Platz nicht, rollt das Blatt in sich, der Kaufknopf bleibt stehen.
- **Neu würfeln.** Rechts neben „Mine | New" steht „Reroll · 2 left". Ein Tipp ersetzt das ganze Angebot, kostenlos, zweimal je
  Runde (`SP.RECIPE_OFFER.wuerfe`). Eine Runde reicht von einem Flug bis zum nächsten, im Endlosmodus von Etappe zu Etappe; das
  Testgelände zählt nicht. Was in der Runde schon im Angebot stand, kommt erst wieder, wenn nichts anderes übrig ist: Mit zwei
  Würfen sieht man bis zu 30 verschiedene Rezepte. Die Mischung des Angebots (Zweier, Baubares) gilt auch gewürfelt.
- Der Zähler steht im Spielstand (`wurf`), jeder Stand hat seinen eigenen (Kampagne, Lauf von null). Neuladen, Reiterwechsel und
  Verlassen der Werkstatt bringen keinen Wurf zurück und ändern das Angebot nicht. Ist der Händler zu, wird nicht gewürfelt.
- Kostenlos, weil ein Wurf nichts schenkt: Er zeigt nur andere Rezepte zum selben Festpreis. Der Preis eines Rezepts (400) bleibt;
  nach `GELDKURVE.md` sind das unter 2 % der Einnahmen aus Mission 1.

### 6.2 Rezeptbuch

```
 REZEPTBUCH   37 von 120 entdeckt · 9 Fehlversuche        [Jetzt baubar] [Alle]  Zutat: ✦ ◆ ● …
 ┌────────────────────────────────────────────────────┐
 │ ✦ Laser + ● Energieblase  ═▶  Photonengeschoss     │   baubar bis Stufe 2
 │                               [ Bauen ]  Stufe [2▾]│
 ├────────────────────────────────────────────────────┤
 │ ◆ ?  +  ● ?               ═▶  Plasmaschrot         │   gekauft, noch nie gebaut – Zutat fehlt
 └────────────────────────────────────────────────────┘
```

- Enthält nur entdeckte und gekaufte Rezepte. Unentdeckte erscheinen nicht, nur der Zähler „37 von 120".
- Voreinstellung „Jetzt baubar". Filter nach Zutat über eine Icon-Zeile.
- **Automatisch bauen:** „Bauen" nimmt die Zutaten aus dem Lager, zuerst Exemplare ohne Upgrades; Waffen in Fassungen fasst
  es nur an, wenn man es im Blatt ausdrücklich erlaubt. Mit der Stufenwahl baut es alle Zwischenschritte (verschmelzen,
  dann fusionieren) in einem Zug, soweit das Lager reicht, und zeigt vorher, was verbraucht wird.
- Antippen eines Rezepts zeigt im Blatt Beschreibung, Kennzahlen und den Vergleich mit der gewählten Fassung.

### 6.3 Händler-Regal „Rezepte" (nur zwischen Missionen)

- Zehn Angebote, immer Rezepte, die man noch nicht hat, alle zum selben Festpreis.
- Eine Angebotskachel zeigt Icon, Name und Kennzahlen des Ergebnisses; die Zutaten bleiben bis zum Kauf verdeckt. Man kauft
  die Zutatenliste. Ein gekauftes Rezept steht sofort im Buch.

---

## 7. Übergang

### 7.1 Was bleibt, was entfällt

Den Durchgang durch alle Listen zeigt 5.6. Dazu:

| Heute | Künftig |
|---|---|
| Zeilen Gesamt-DPS, Hitze, Energie | **bleibt** als Kennzahlenzeile, Langfassung im Blatt (`heatText`, `energyText`) |
| Ziehen und Ablegen (`onDrop`, `dropAt`, `initDrag`) | **bleibt**, neue Ziele: Fassungen am Schiff, Werkbank, Händler |
| Waffe auf Waffe im Lager ziehen | **bleibt** als Abkürzung für Verschmelzen und bekannte Rezepte; Unbekanntes legt beide auf die Werkbank |
| Detailfeld unter dem Inventar | **bleibt** als Blatt bzw. feste Spalte, mit Vergleich |
| vierzeiliger Erklärtext über dem Raster | **entfällt**; Etiketten an den Zielen erklären es |

### 7.2 Hangar und Dock

- **Hangar** bleibt eine eigene Ansicht nur noch für Schiffe: vergleichen, kaufen, wählen (`SCHIFFE.md` S3). Die
  Detailkarte eines Schiffs zeigt dort zusätzlich sein Waffenlayout als kleines Schema (Silhouette mit Richtungspfeilen) und
  die Fassungszeile aus 2.3 – im Vergleich zum aktiven Schiff („Kühler 0 → 3").
- **Dock** ist für alles am eigenen Schiff: Waffen, Ausrüstung, Attribute, Crafting, Händler.
- **Schiffswechsel im Dock:** Der Schiffsname im Kopf öffnet eine Leiste der besessenen Schiffe als Silhouetten; ein Tipp
  wechselt, das neue Schiff fährt in die Bucht ein. Letzter Eintrag: „Weitere Schiffe im Hangar". Kein Schiffskauf im Dock.
- Im Hauptmenü heißt der Eintrag weiter „Werkstatt"; „Dock" steht nur im Kopf der Ansicht.

### 7.3 Verhältnis zu `UIUX.md`

| `UIUX.md` | Status durch dieses Konzept |
|---|---|
| B1 (Platz → Inventar = Ablegen) | **bestätigt**, gilt unverändert auch für Fassungen am Schiff |
| B2 (Fusion sofort, kostenpflichtig, ohne Vorschau) | **geändert**: Fusion ist kostenlos und umkehrbar; Vorschau leistet die Werkbank; keine Rückfrage |
| B3 (Plätze und Inventar nicht zugleich sichtbar) | **ersetzt**: Das Schiff ist immer sichtbar |
| B4 (Detailfeld weit unten) | **bestätigt**: Blatt bzw. feste Spalte |
| B5 (Rezeptwand) | **ersetzt**: Rezeptbuch nur mit Entdecktem |
| B6 (keine Vorschau beim Ziehen) | **bestätigt und erweitert**: Etikett, Grund, Kennzahlenvergleich, Schussbahn |
| B7 (Langdruck) | **bestätigt**, in W3 |
| B8 (kleine Ziele) | **bestätigt**; „Ablegen" wandert ins Blatt, der Waffenkühler wird Gegenstand |
| B9 (HUD) | **geändert**: Die Waffenschalter sind inzwischen große runde Knöpfe unten; A4 behält nur Balkenbeschriftung und Skill-Name. Neu: Reihenfolge und Richtungsmarke (W2) |
| B10 (Hangar zu lang) | **ersetzt**: Ausrüstung und Attribute ziehen ins Dock, der Hangar zeigt nur noch Schiffe |
| B11, B12 | **bestätigt**, unabhängig |
| A1 (haftende Bewaffnungsleiste, Reiter, Blatt) | **ersetzt** durch W1; Blatt und `?tab=` werden übernommen, die Leiste wird zur Schiffsbucht |
| A2 (Zwei-Tipp, Zielvorschau, Mitscrollen, Bestätigung) | **geändert** zu W3: alles außer der Bestätigung |
| A3 (Rezepte und Kaufen) | **ersetzt** durch W5 (Händler-Raster) und W7 (Buch); übernommen: Zutaten als Icons, „jetzt baubar", Kauf erst im Blatt |
| A4 (HUD) | **geändert**: die Spalte links entfällt; Rest bleibt |
| A5 (Hangar straffen) | **ersetzt** durch W4/W5 und S3 |
| A6 (Bedienelemente, Lesbarkeit, Testgelände) | **bestätigt**; danach ausführen |

---

## 8. Aufgaben für Umsetzer

Reihenfolge W1 bis W7; nach jeder bleibt das Spiel benutzbar. Gemeinsame Regeln wie in `UIUX.md` Abschnitt 3 (keine Werte
ändern außer den genannten, Neon-Look, deutsche Texte, `data-act="selW"`/`"selU"` bleiben). Dateinamen nach der Zielstruktur
in `ARCHITEKTUR.md` 2.2; solange R2 und R3 nicht zusammengeführt sind, liegt der Code noch in `js/ui/shell.js` und
`js/game/core.js` – **nicht gleichzeitig mit R2/R3 beginnen**.

Abnahme immer: `tools\pruefen.ps1` ohne Fehler, `?selftest=1` in Ordnung, und Standbilder mit `tools\shot.ps1` in drei
Größen: `-size "520,900"`, `-size "1024,768"`, `-size "1200,800"`. Grundadresse für die Bilder:
`?view=werkstatt&credits=5000&ups=4&ship=<schiff>&mods=lader,laser,streu:2,gewehr`.

| | Aufgabe | hängt ab von |
|---|---|---|
| W1 | Dock-Gerüst: großes Schiff, Waffenfassungen, drei Aufteilungen | R2, R3 – sonst **sofort**, mit den vier heutigen Schiffen |
| W2 | Mündungen im Flug, Platzregeln, Belegung je Schiff, Schiffswechsel im Dock | W1 – **sofort** |
| W3 | Bedienung: Zwei-Tipp, Zielvorschau, Vergleich, Tastatur, Einbau-Rückmeldung | W1 – **sofort** |
| W4 | Ausrüstung als Gegenstände: Daten, Formel, Umwandlung, Fassungen am Schiff | W1, W3 – **sofort**; Stufe-1-Werte und Preise vom Balancing bestätigen lassen |
| W5 | Ein Lager für alles, Händler-Raster, Verkaufen, Pilotenleiste, Hangar nur noch Schiffe | W4 – **sofort** |
| W6 | Schussbahnen, Probefeuer, Hitze und Energie am Schiff | W2 – **sofort** |
| W7 | Werkbank, Rezeptbuch, Rezept-Regal des Händlers | **`WAFFEN.md`, `CRAFTING.md`** und deren Modell-Aufgaben; W5 |
| – | Layouts und Fassungen der 16 neuen Schiffe | kein eigener Auftrag: **S1** übernimmt `mounts`, `co`, `duesen` aus 4.2 und die Fassungen aus 4.4, **S2** zeichnet Ausleger und prüft die Fassungen im Bild, **S3** zeigt Layout-Schema und Fassungszeile |

### W1 – Dock-Gerüst

**Ziel:** Die Werkstatt zeigt das aktive Schiff groß mit seinen Waffenplätzen als Fassungen; Lager, Kaufen und Rezepte
liegen in Reitern; das Detailfeld ist immer im Blick. Regeln unverändert.

**Dateien:** `js/data/ships.js` (`mounts`, `co`, `duesen` für die vier Schiffe nach 4.1), `js/model/stats.js` (neu
`SP.mountOrder(shipId)`: Reihenfolge des automatischen Ausrüstens nach 3.3), `js/gfx/shapes.js` (`gfx.drawShip` mit
Einzelheiten ab Maßstab 4, Mündungspunkte, Düsen aus `duesen`), `js/ui/workshop.js`, `css/style.css` (Abschnitt Werkstatt),
`index.html` (`#panel-sheet`), `js/dev.js` (`?tab=`), Selbsttest.

**Ergebnis:**
- Aufteilungen nach 1.1–1.3; Reiter vorerst „Lager", „Kaufen", „Rezepte" mit dem heutigen Inhalt.
- Schiffsbucht: Zeichenfläche und Fassungs-Knöpfe nach 2.1 und 2.2 (Zustände leer, belegt, Hauptfassung, leicht; Kanzel
  gesperrt, solange der Sitz nicht gekauft ist). Fassungen sind Ablageziele `data-drop="s|<index>"` und lösen `selS` aus.
- Zuordnung bis W2: Eintrag i der gemeinsamen Liste `save.slots` gehört zu `mountOrder(schiff)[i]`. Die Startpistole sitzt
  damit in der Hauptfassung.
- Kennzahlenzeile über dem Schiff; Blatt bzw. feste Spalte mit dem heutigen Detailinhalt, dazu „Ablegen" und
  „Waffenkühler kaufen/aufwerten" für die gewählte Fassung. Die Platzkarten und der Erklärabsatz entfallen.
- Im Flug ändert sich nur das Aussehen des Schiffs (Mündungspunkte, Düsen), nicht das Feuern.

**Abgrenzung:** keine Platzregeln, kein neues Ziehverhalten, keine Ausrüstung am Schiff, keine Schussbahnen.

**Abnahme:**
- Grundadresse mit `ship=vanguard`, `corsair&co=photon`, `aegis`, `phantom` in den drei Größen: Schiff vollständig
  sichtbar, jede Fassung mindestens 48 px und ohne Überdeckung, Nummern von links nach rechts, bei 520×900 mindestens zwei
  Kachelreihen ohne Rollen.
- `&sel=s|0` zeigt das Blatt mit „Ablegen", ohne das Schiff zu verdecken.
- `?test=0&sim=20&god=1&ship=corsair&mods=kanone,laser`: zwei Düsenflammen, Fingerabdruck der Simulation unverändert.
- Selbsttest neu: jedes Schiff hat `mounts.length === slots`, genau eine Hauptfassung, Abstände ≥ 7, `mountOrder` enthält
  jeden Platz genau einmal.

### W2 – Mündungen im Flug, Platzregeln, Belegung je Schiff

**Ziel:** Jede Waffe feuert von ihrem Platz in dessen Richtung; jedes Schiff merkt sich seine Bestückung.

**Dateien:** `js/data/balance.js` (`SP.MOUNT`: Bonus Heck/Seite, Turm-Faktor, Drehtempo, Zielkegel ±35°),
`js/model/stats.js` (`loadout` gibt jeder Waffe `mx`, `my`, `dirA`, Platzfaktor, Turm-Angaben), `js/model/save.js` (neue
Version, `ships[id].slots`, Umrechnung nach 5.8 letzte Zeile), `js/model/inventory.js` (`equip` lehnt aufladende Waffen in
leichten Fassungen ab, mit Grund; Verbrauch leert Plätze in allen Schiffen), `js/game/combat.js` (`shoot`, `updateBeam`,
`fireCharge`, `snipeAngle`, Mündungseffekte, Turm statt einem gemeinsamen Zielwinkel, automatisches Ausrüsten nach
`mountOrder`), `js/ui/hud.js` (Reihenfolge, Richtungsmarke), `js/ui/workshop.js` (Bonus-Etikett, Ablehnungsgrund, Leiste
der besessenen Schiffe), `js/dev.js` (`?mods=` belegt nach `mountOrder`; `?schiffe=1` öffnet die Leiste), `tools/soll.txt`.

**Ergebnis:** Verhalten nach 3.2 und 3.3. Die feste Mündung „Bug, 16 über der Mitte" entfällt überall.

**Abgrenzung:** Gegner, Waffenwerte und Hitze unverändert. Der Fingerabdruck der Simulation **ändert sich** (Vanguard
feuert in drei Spuren); neue Sollwerte mit Begründung eintragen und den Balancing-Agenten die vier Schiffe nachmessen
lassen.

**Abnahme:**
- `?test=test&ship=corsair&mods=kanone,laser,streu,gewehr&sim=2&god=1` (alle Größen): Laser aus dem Bug, Geschosse aus
  beiden Flügeln, Fächer nach hinten; die Knöpfe unten in Platzreihenfolge mit Richtungsmarke.
- `ship=aegis` mit fünf Lasern: fünf Strahlen, die äußeren sichtbar nach innen geneigt. `ship=phantom`: eine Spur.
- Selbsttest neu: aufladende Waffe in leichter Fassung der Aegis wird abgelehnt; `loadout` liefert für jeden Platz endliche
  `mx`, `my`, `dirA`; alter Spielstand lädt mit der Startpistole in der Hauptfassung; eine Waffe verschmelzen, die in zwei
  Schiffen eingetragen ist, leert beide Plätze; Export und Import ohne Verlust.

### W3 – Bedienung

**Ziel:** Alles geht ohne Ziehen, jedes Ziel sagt vorher, was geschieht.

**Dateien:** `js/ui/workshop.js` (neu `dropResult(src, dst)` → `{ok, label, grund}`, Zwei-Tipp, Mitscrollen, Haltezeit
180 ms, Tastatur nach 2.4, Einbau-Animation), `css/style.css`, `js/dev.js` (`?drag=<quelle>` für Standbilder).

**Ergebnis:** nach 2.4 und 2.5, ohne Schussbahn-Vorschau. Kennzahlenvergleich beim Darüberhalten und bei Auswahl. Klänge
`equip` und `error` aus dem Bestand.

**Abnahme:** Grundadresse mit `&drag=w|lader:1:0:0&ship=aegis`: schwere Fassungen leuchten mit „Ausrüsten" oder „Tauschen",
die Ausleger sind abgedunkelt; `&sel=u|rate`: alle Waffen im Lager und am Schiff tragen „Einbauen". Mit der Tastatur allein
lässt sich eine Waffe einbauen und ablegen (von Hand prüfen, im Bericht bestätigen).

### W4 – Ausrüstung als Gegenstände

**Stand:** gebaut mit den Abweichungen am Anfang von Abschnitt 5; die Abnahmepunkte zu Verschmelzen, Teilen und Düsen im
Flug stehen aus.

**Ziel:** Ausrüstung liegt als Kachel im Lager und steckt in Fassungen am Schiff; die Werte folgen der Formel aus 5.2.

**Dateien:** `js/data/items.js` (neu, `SP.ITEMS` nach 5.3: je Kategorie die Grundvariante und eine weitere ohne
Zusatzeffekt; Feld `effekt` vorgesehen, noch ohne Wirkung), `js/data/balance.js` (`SP.EQUIP`: je Kategorie Fall, Attribut,
Energiebedarf, Stufenregel; `SP.WCOOL` geht darin auf), `js/data/ships.js` (Fassungen der vier Schiffe nach 4.4),
`js/model/stats.js` (`shipStats` nach der Formel; `attrAmp` wird zur Summe der y), `js/model/save.js` (neue Version:
`items`, `ships[id].gear`, Pilotenattribute; Umwandlung nach 5.8), `js/model/inventory.js` und `js/model/actions.js`
(kaufen, einbauen, ausbauen, verschmelzen, teilen; Übernahme beim Schiffswechsel nach 5.5), `js/gfx/shapes.js`
(Ausrüstung am Schiff zeichnen, Orte ableiten; neu `gfx.drawItemIcon`), `js/ui/workshop.js` (Umschalter Waffen | Geräte,
Fassungen als Ablageziele, Fassungszeile, Vergleichskarte nach 5.4, Geräte-Kacheln im Lager, Geräte im Reiter „Kaufen"),
`js/ui/views.js` (Hangar: Abschnitt „Ausrüstung" entfällt, Verweis „Ausrüstung im Dock"), `js/game/combat.js` (liest
Waffenkühler aus der Bestückung), `js/dev.js` (`?eq=` legt Gegenstände an und baut sie ein; `?ebene=geraete`).

**Abgrenzung:** keine Zusatzeffekte, kein Verkauf, keine Drops von Ausrüstung im Flug (eigene Aufgabe für Balancing und
Leveldesign). Die Werte ändern sich gegenüber heute (5.8); neue Sollwerte eintragen, Balancing misst nach.

**Abnahme:**
- `?view=werkstatt&ebene=geraete&credits=9000&ship=corsair&eq=boost:2,gen:1,cooler:1,repair:1&wcool=2` in den drei Größen:
  vier Düsen (zwei Basis, zwei aus Fassungen), leere Fassungen gestrichelt, Trefferflächen ≥ 44 px, Fassungszeile unter dem
  Schiff; mit `ship=vanguard` zeigt sie „Kühler –" und „Reparatur –".
- `&sel=` auf einen Kapazitätsgenerator: Karte mit „+25 Schild · Schild-Upgrades ×1,5" und „Schild a → b".
- Selbsttest neu: die drei Rechnungen aus 5.4 auf die ganze Zahl; zwei Gegenstände addieren x und y; Verschmelzen und
  Teilen sind umkehrbar; alter Spielstand mit Geräten und Waffenkühlern lädt ohne Verlust (Zahl und Stufe der Gegenstände),
  Geräte ohne Fassung liegen im Lager; `shipStats` endlich für jedes Schiff.
- Im Flug brennen dieselben Düsen wie im Dock.

### W5 – Ein Lager, Händler-Raster, Pilotenleiste

**Ziel:** Ein Raster für allen Besitz mit Filtern und Sortierung; der Händler als Raster gegenüber; Attribute als Leiste;
im Hangar nur noch Schiffe.

**Dateien:** `js/ui/workshop.js` (Lager nach 5.6: Filter, „passt hier", Sortierung, Stapel, Neu-Punkt; Händler-Raster mit
Regalen Waffen und Geräte, Kauf im Blatt, Verkauf und Rückkauf; Pilotenleiste nach 5.7), `js/model/actions.js`
(verkaufen, zurückkaufen), `js/data/balance.js` (Verkaufsanteil), `js/ui/views.js` (Hangar: Abschnitt „Attribute"
entfällt, Fassungszeile je Schiff), `css/style.css`, `js/dev.js` (`?tab=haendler`, `?filter=`, `?sort=`).

**Abgrenzung:** Attributpreise und -wirkungen unverändert. Rezepte folgen in W7; der Reiter „Rezepte" aus W1 bleibt bis
dahin.

**Abnahme:**
- Grundadresse mit `&eq=shield:2,cooler:1` und den 28 Waffen aus `UIUX.md`: ein einziges Raster, Filter „Geräte" zeigt nur
  Ausrüstung; `&sel=` auf eine leere Schildfassung filtert auf Schildgeneratoren.
- `&tab=haendler` bei 1200×800: Lager links, Händler rechts, Schiff dazwischen; bei 520×900 der Reiter mit Kaufblatt.
- Verkaufen und Rückkauf lassen die Credits unverändert (Selbsttest).
- Pilotenleiste in einer Zeile (schmal zwei), Blatt eines Attributs zeigt „je Stufe +8 % × 1,5 = +12 %".
- `?view=hangar` enthält keine Ausrüstungs- und keine Attributliste mehr.

### W6 – Schussbahnen, Probefeuer, Hitze und Energie am Schiff

**Dateien:** `js/model/stats.js` (neu `SP.shotPaths(shipId)`: reine Funktion, je Waffe Mündung, Richtung, Form, Fächer,
Takt), `js/ui/workshop.js` (Bahnen, Probefeuer mit `gfx.drawShot`/`gfx.drawBeam`, Lamellen- und Kernfarbe aus `heatInfo`
und Energiebilanz, „Im Testgelände ausprobieren"), `js/dev.js` (`?probe=1.2` friert das Probefeuer nach 1,2 s ein).

**Abgrenzung:** keine Engine im Dock, keine Gegner, höchstens 30 Bilder je Sekunde, nur solange die Ansicht sichtbar ist.

**Abnahme:** Grundadresse mit `ship=corsair` in den drei Größen: vier Bahnen in Waffenfarben, eine nach hinten; `&probe=1.2`
zeigt Geschosse auf den Bahnen. Mit `mods=kanone` kühle Lamellen und „Dauerfeuer", mit fünf Streuläufen auf der Aegis
glühende Lamellen und „überhitzt nach x s".

### W7 – Werkbank, Rezeptbuch, Rezept-Regal

**Voraussetzung:** `WAFFEN.md`, `CRAFTING.md` und das Modell dafür (entdeckte Rezepte, Fehlversuche und Händlerangebot im
Spielstand; Handlungen für Kombinieren, Bauen, Rezeptkauf).

**Dateien:** `js/ui/workshop.js` (bei mehr als etwa 400 Zeilen teilen, z. B. `js/ui/workbench.js`; Rückfrage an den
Architekten – das gilt schon ab W4), `css/style.css`, `js/dev.js` (`?bank=<a>,<b>`, `?tab=buch`), Klänge beim Sound-Agenten
bestellen (Entdeckung, „passt nicht").

**Ergebnis:** Abschnitt 6. Der Reiter „Rezepte" aus W1 wird zu „Buch", „Werkbank" kommt dazu, der Händler bekommt das Regal
„Rezepte".

**Abnahme:** in den drei Größen je ein Bild: unbekannte Kombination (`?bank=`), Entdeckung, „passt nicht" mit Begründung,
Zerlegen rückwärts, Buch mit „Jetzt baubar", Händler mit zehn Rezepten; zwischen Etappen (Parameter aus `CRAFTING.md`)
Händler geschlossen. Selbsttest nach `CRAFTING.md`.

---

## 9. Annahmen, offene Punkte, was nur ein Mensch beurteilen kann

### Annahmen (selbst entschieden)

1. Die Anforderung „Alle Waffen feuern aus derselben Quelle, auch die des Co-Piloten" (`SPIELDEFINITION.md` Abschnitt 8,
   „Aussehen") ist durch den neuen Auftrag ersetzt. Der Anforderungs-Agent trägt das ein, ebenso Abschnitt 6 (Ausrüstung als
   Gegenstände, Formel, freie Variante je Fassung, 0–3 Fassungen) und die Zeile „Werkstatt" im Zielbild der Oberfläche.
2. Bestückung je Schiff für Waffen und Ausrüstung; ein Exemplar darf in mehreren Schiffen eingetragen sein.
3. Platznummern laufen von links nach rechts; die Hauptfassung nimmt die erste Waffe auf.
4. Vier Platzregeln nach 3.2; Bonus ×1,2 und Turm ×0,8 sind Startwerte für das Balancing. Ausleger gehören nicht zur
   Trefferfläche.
5. Basisgeräte bleiben fest und sind die Schiffsbasis der Formel.
6. Mehrere Gegenstände: +x addieren, y addieren. Fall „ohne Attribut" für Waffenkühler, Reparatur, Traktor, Kanzel.
7. Die Stufe gehört zum Gegenstand; Stufen entstehen durch Verschmelzen wie bei Waffen, das bezahlte Aufwerten entfällt.
8. Der Co-Pilot-Sitz ist ein Gegenstand der Kategorie Kanzel; die Kanzel ist ein Rundum-Turm an fester Stelle.
9. Lager unbegrenzt; Verkaufen beim Händler zu 25 % mit Rückkauf bis zum Verlassen.
10. Attributpunkte gehören dem Piloten und gelten auf jedem Schiff; gekauft werden sie über die Pilotenleiste im Dock.
11. Fusion kostenlos und umkehrbar, deshalb keine Rückfrage; Fehlversuche werden gemerkt. Rezeptangebote zeigen das
    Ergebnis, nicht die Zutaten.
12. Zwischen Etappen: Lager, Werkbank, Buch, Ein- und Ausbau offen; Händler, Attributkauf und Schiffswechsel zu.
13. Die Vanguard verliert Kühler- und Reparaturfassung; acht Schiffe bekommen eine Dreifach-Fassung bzw. eine zweite
    Fassung (4.4).

### Offene Punkte

- **Balancing:** alle Stufe-1-Werte und Preise der Gegenstände; Verschiebung zwischen kleinen und großen Schiffen durch den
  festen Zuschlag (5.8); Kosten von Stufe 4 durch Verschmelzen; Dreifach-Fassungen; Wirkwerte der Layouts (4.3).
- **Ausrüstung als Drop:** welche Gegenstände in welcher Mission fallen und wie oft – noch nirgends festgelegt.
- **Zusatzeffekte:** nur das Feld ist vorgesehen; jeder Effekt braucht Regel, Bild und Klang (Waffen-, VFX-, Sound-Agent).
- `WAFFEN.md` und `CRAFTING.md`: Zahl der Werkbank-Fassungen (zwei angenommen), Stufenregel beim Kombinieren, wann das
  Händlerangebot wechselt, ob Fehlversuche eine Begründung haben, ob Bausteine eine eigene Art im Lager sind.
- Skill-Zuordnung in `SCHIFFE.md` (Nova-Salve) ist überholt; Tabelle 1.3 dort wird durch 4.4 ersetzt.
- Sollen Gegner künftig gezielt von hinten und von der Seite kommen, damit Heck- und Seitenplätze sich lohnen? Das
  entscheidet über den Wert von Corsair, Tandem, Bollwerk und Koloss (Frage an Gegner- und Leveldesign).
- Kennzahl „DPS" bei Plätzen, die nicht nach vorn feuern: eine Gesamtzahl oder „voraus / rundum" getrennt? Vorschlag:
  Gesamtzahl in der Zeile, Aufteilung in der Langfassung.
- Wenn ein Exemplar in zwei Schiffen eingetragen ist: Reicht die Marke „E" für das aktive Schiff, oder verwirrt es, dass
  derselbe Generator „in zwei Schiffen steckt"? Die Alternative (Gegenstand steckt in genau einem Schiff) bedeutet Umbauen
  von Hand bei jedem Wechsel.

### Was nur ein Mensch beurteilen kann

- Ob das große Schiff den Platz wert ist, den es dem Lager auf dem Handy nimmt (300 von 844 px), und ob Waffen- und
  Geräte-Ebene auf dem Handy getrennt sein müssen.
- Ob Ziehen vom Lager auf eine Fassung mit dem Daumen angenehm ist, vor allem auf die Ausleger am Bildrand und die kleinen
  Ausrüstungsfassungen; iOS Safari (Langdruck, `pointercancel`), Sicherheitsränder.
- Breiten unter 520 px: headless nicht prüfbar; die Skizze für 390 px ist gerechnet.
- Ob sich die Layouts im Flug unterschiedlich anfühlen, wenn das Schiff nur 40 px breit ist, und ob 4° Innendrehung
  überhaupt auffällt.
- Ob „+x und ×y" auf der Karte auf Anhieb verstanden wird, oder ob die eine Zahl „Schild 147 → 156" reicht.
- Ob Entdecken auf der Werkbank Spaß macht oder nach dem zehnten „passt nicht" nervt (Verhältnis Treffer zu Nieten).
- Ob die 16 neuen Silhouetten die Fassungen an den genannten Stellen überhaupt tragen – sie sind nach Zahlen entworfen.
