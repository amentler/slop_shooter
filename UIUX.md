# UI/UX – Befunde, Zielbild und Aufgaben

Stand: 23.12.2026, erstellt vom UI/UX-Agenten. Grundlage: Code (`js/ui.js`, `css/style.css`, `index.html`) und 29 Screenshots über headless Edge. Geprüft wurden Hauptmenü, Kampagne, Hangar, Werkstatt (ohne/mit Auswahl, 5 und 28 Waffen), Testgelände, Flug-HUD, Bosskampf und Missionsende – in 520 und 1200 Breite, dazu Querformat 900×520. Keine Aufnahme zeigte eine Fehlerleiste oder Konsolenfehler.

Die Screenshot-Namen (`ux_….png`) beziehen sich auf den Scratchpad-Ordner der Sitzung; er ist flüchtig. Jede Aufnahme lässt sich mit den genannten Adressparametern neu erzeugen.

Die Aussagen zum Ziehen und Ablegen stammen aus dem Code (Abschnitt „Ziehen und Ablegen im Inventar" in `js/ui.js`: `onDrop`, `dropAt`, `dragStart`, `dragMove`, `dragEnd`, `initDrag`), nicht aus Beobachtung in Bewegung.

Verweise nennen Funktionsnamen statt Zeilennummern, weil sich Zeilen verschieben.

## 1. Befunde nach Wichtigkeit

### B1 – Ziehen aus einem Waffenplatz ins Inventar löste eine Fusion aus statt „Ablegen" – BEHOBEN

Ursprünglich griff „Ablegen" in `onDrop` nur, wenn das Ziel `data-drop="inv"` war, also die 8-px-Lücken oder leere Rasterzellen. Landete die Waffe auf einer Kachel, lief `A.merge` oder `A.fusePair`; `fusePair` zog sofort 300 Credits ab und verbrauchte beide Waffen.

**Status:** In der Hauptarbeitskopie behoben. `onDrop` behandelt die Quelle `s|…` auf einer Inventarkachel jetzt als Ablegen (Zweig `b[0] === 'inv' || a[0] === 's'`). Im Code nachgelesen, nicht in Bewegung geprüft.

### B2 – Fusion per Antippen einer Rezeptkachel kostet sofort und ohne Vorschau

`A.fuse` wählt die Exemplare selbst, auch ausgerüstete oder solche mit Upgrades, und bucht die Gebühr. Welche Zutaten ein Rezept braucht, steht nur im `title`-Hinweistext; der Erklärtext in `R.werkstatt` sagt sogar „Maus darüber halten". Am Touchscreen sind die Zutaten damit unsichtbar (`ux_ws_n_p1.png`). Dasselbe gilt für `A.fusePair` beim Ziehen von Waffe auf Waffe: keine Rückfrage.

### B3 – Plätze und Inventar sind auf schmalen Schirmen nicht gleichzeitig sichtbar; Ziehen hat kein Mitscrollen

Bei 5 Plätzen plus Co-Pilot belegt der Bewaffnungsblock 480 px. Auf 520×900 bleiben 1,3 Kachelreihen sichtbar (`ux_ws_many_fold_n.png`), im Querformat keine (`ux_ws_land.png`). Waffen aus unteren Reihen erreichen keinen Platz. `dragMove` scrollt nicht.

### B4 – Das Detailfeld steht unter dem gesamten Inventar

Antippen wirkt deshalb oft wie „nichts passiert". Bei 28 Waffen liegt das Detailfeld rund 800 px unter der angetippten Kachel (`ux_ws_many_n_p0.png` / `_p1.png`), bei Tipp auf einen Platz noch weiter. Die Knöpfe dort sind der einzige fingertaugliche Weg zu den Aktionen und zugleich am schlechtesten auffindbar.

### B5 – Die Werkstatt ist eine einzige, über 5600 px lange Seite (520 breit)

Davon entfallen rund 4200 px auf 120 Rezeptkacheln, fast alle abgedunkelt mit „Zutaten fehlen" (`ux_ws_n_p1.png`, `ux_ws_n_p3.png`). Die Namen sind abgeschnitten und nicht unterscheidbar („Wellen-…", „Raketen-…", „Such-…" mehrfach nebeneinander). Deckkraft 0,38 (`.tile.none`) macht die Schrift unlesbar. Kaufen und Rezepte liegen hinter dem Inventar, ohne Sprungmöglichkeit.

### B6 – Beim Ziehen gibt es keine Vorschau, was passieren wird

Alle Ziele bekommen dieselbe weiße Strichellinie (`.droptarget`), egal ob Ausrüsten, nächste Stufe, kostenpflichtige Fusion oder nichts. Bei gewähltem Upgrade wird nicht markiert, welche Waffen es noch aufnehmen. Die Regeln stehen nur in einem vierzeiligen Fließtext über dem Raster (`ux_ws_fold_n.png`).

### B7 – Langdruck am Touchscreen (aus Code, nicht am Gerät geprüft)

- Ein Tipp über 230 ms ohne Bewegung startet den Ziehmodus und schluckt den Klick (`swallow` im `pointerup`-Handler von `initDrag`). Langsame Tipper bekommen keine Auswahl.
- Bewegt sich der Finger in den ersten 230 ms mehr als 10 px, bricht alles kommentarlos ab.
- Es gibt keine Rückmeldung, dass der Ziehmodus begonnen hat, außer dem Geisterbild unter dem Finger.
- Auf den Kacheln ist kein `touch-action` gesetzt; ob iOS Safari trotzdem scrollt oder `pointercancel` feuert, ist offen.

### B8 – Zielgrößen unter 44 px an heiklen Stellen

- „✕ Ablegen" und „Waffenkühler ◈ 600" (`.wc`) sind etwa 25 px hoch und liegen 4 px übereinander: Fehlgriff zwischen Ablegen und einem 600-Credits-Kauf (`ux_ws_fold_n.png`).
- „+ einbauen" / „− ausbauen" (`.uprow .btn`) sind etwa 30 px hoch; „− ausbauen" bricht bei 520 px allein in eine eigene Zeile um (`ux_ws_sel_n_p0.png`).
- Waffenschalter im Flug (`.wbtn`) etwa 28 px, Pause-Knopf etwa 34 px, Chips im Testgelände etwa 30 px.

### B9 – HUD im Flug

- Die sechs Waffenschalter bilden einen 150×200 px großen Block unten links, genau im Daumen- und Flugbereich. Im Querformat verdecken sie das Schiff vollständig (`ux_hud_land.png`, `ux_hud_w.png`, `ux_hud_n.png`). Namen sind abgeschnitten, obwohl es Waffen-Icons gibt.
- Vier 7 px hohe Balken ohne Beschriftung; Hülle, Schild, Hitze und Energie sind nur über die Farbe zu erraten.
- „SCHUTZIMPULS" läuft aus dem Skill-Knopf und wird abgeschnitten (`ux_hud_n.png`). „Phasenmodus" und „Überladung" sind ähnlich lang, aber nicht geprüft.
- Unter den Schaltern steht eine kryptische Zeile „F1 K1 T2 H1" in den untersten 20 px (`ux_boss_125.png`).

### B10 – Hangar: rund 2450 px bei 520 Breite, Wichtiges weit unten

Belege: `ux_hangar_n_p0.png`, `ux_hangar_n_p1.png`.

- Die Schiffskarten sind durch die Aufzählung „Zusatzplätze: …" 340 px hoch; die vierte Karte bricht allein in eine zweite Reihe.
- Je Ausrüstungsart gibt es zwei getrennte Zeilen (Art plus Gerät) mit doppeltem Namen („Kühler / Kühler").
- Leere Pips (`rgba(120,160,255,.2)`) sind kaum sichtbar; grüner und blauer Pip sind nicht erklärt.
- Zwei Erklärabsätze mit je 4–5 Zeilen. Die Attribute liegen erst nach etwa 1900 px.

### B11 – Lesbarkeit und Konsistenz

- Schrift von 9,5 bis 11 px an vielen Stellen: `.t-up i` 9,5; `.slot small` 10; `.t-name` und `.t-price` 10,5; `.wc`, `.wbtn`, `.slot span` 11; `#hud-skill` 10.
- „Photonengeschoss 3" stößt im Platz an beide Ränder (`ux_ws_fold_n.png`).
- Gleiche Waffen verschiedener Stufe unterscheiden sich nur durch ein 11-px-Abzeichen (zwei „Pistole", zwei „Photonengeschoss" in `ux_ws_many_n_p0.png`).
- Der Punkt für „ausgerüstet" (`.t-eq`) ist 10 px klein und ohne Legende.
- Weiße Standard-Scrollbalken brechen den Neon-Look (`ux_ws_fold_w.png`, `ux_test_w.png`).
- Vier Knopfstile für Ähnliches: `.btn`, `.wc`, `.chip`, `.tile.shop`.
- Bei 1200 Breite bleibt alles in einer 760-px-Spalte. Der Co-Pilot-Platz streckt sich über die volle Breite (`ux_ws_many_w.png`).

### B12 – Testgelände

129 Text-Chips ohne Icons, Suche oder Filter (`ux_test_wtall_p0.png`). Schmal ist die Liste eine Vollbild-Überlagerung, die das Spiel pausiert (`A.testPanel`), sodass man die Wirkung einer Wahl nicht sofort sieht.

### B13 – Nach dem Kombinieren musste man das Ergebnis erst im Lager suchen – BEHOBEN

Auftraggeber: „wenn ich zwei kombiniere, dann will ich das ergebnis direkt einbauen, muss das aber erst im inventar finden." Der Ablauf steht in `WERKSTATT.md`, Abschnitt 6.1a.

Gezählte Tipps von „Werkstatt" nach dem Flug bis zum Start der nächsten Mission, 390×844, mit Skript gegen alten und neuen Stand durchgespielt:

| Ablauf | vorher | nachher |
|---|---|---|
| ausgerüstete Waffe mit einem Fund kombinieren, aufwerten, starten | 12 | 7 |
| zwei Funde kombinieren, bei vollem Schiff einbauen, aufwerten, starten | 14 | 7 |
| davon vom fertigen Ergebnis bis eingebaut (volles Schiff) | 5 | 1 |

Außerdem beseitigt:
- „Ausrüsten" war bei vollem Schiff gesperrt; „Einbauen" fragt jetzt nach dem Platz.
- Raster und Detailblatt sprangen nach jedem Kauf an den Anfang; sie behalten ihre Rollhöhe.
- Ein gekauftes Rezept musste man beim Händler suchen; sein Blatt zum Bauen öffnet sich gleich.
- Die nächste Mission lag drei Tipps entfernt; „Starten" steht jetzt in der Reiterleiste.
- Am niedrigen Handy (360×640) schob sich das Detailblatt 9 px über die Reiter.

### B14 – Entdecktes Rezept beim Händler nicht gefunden – BEHOBEN

Auftraggeber: „es ist einfach nicht zu sehen …", danach „aaah ganz unten". Die Rezepte standen unter „Kaufen" hinter Basiswaffen und Geräten. Sie haben jetzt den eigenen Bereich „Meine Rezepte", das neueste vorn mit „Neu"; das Ergebnisblatt führt mit einem Tipp dorthin (`WERKSTATT.md`, Abschnitt 6.1b). Graue Kacheln waren mit 38 % Deckkraft kaum zu erkennen; hier bleiben Bild, Name und Preis lesbar.

### B15 – Werkstatt wirkte wie eine Verwaltung – BEHOBEN

Auftraggeber: „noch zu viel crud anwendung, zu wenig cooles spiel. viele werte müssen da nicht oder nicht auf anhieb stehen. die spieler sollen auch ihre waffenkombinationen ausprobieren.“ Regeln und Schießstand stehen in `SPIELDEFINITION.md`, Abschnitt „Werkstatt“; Bausteine in `js/ui/blatt.js`, Schießstand in `js/ui/range.js` und `js/game/range.js`, Stile in `css/werkstatt.css`.

Sichtbare Texte / Zahlen je Ansicht bei 390×844, gleicher Spielstand:

| Ansicht | vorher | nachher |
|---|---|---|
| Waffen, nichts gewählt | 58 / 25 | 28 / 7 |
| Waffe aus dem Lager gewählt | 71 / 51 | 41 / 10 |
| Geräte | 57 / 9 | 36 / 3 |
| Gerätefassung gewählt | 79 / 25 | 54 / 5 |
| Händler, Waffen | 55 / 24 | 33 / 12 (Preise) |
| Händler, meine Rezepte | 39 / 13 | 21 / 2 |
| Händler, neue Rezepte | 50 / 15 | 31 / 3 |
| Werkbank mit zwei Zutaten | 53 / 20 | 31 / 4 |
| Ergebnisblatt | 38 / 9 | 22 / 3 (von Hand gezählt) |
| Verkauf | 46 / 19 | 27 / 13 (Preise) |

Neue Ansichten halten sich daran: keine Zahlenwerte von Waffen (Balken und Pfeile), Beschreibungen in Elemente mit der Klasse `d-only`, seltene Handlungen in `m-only`, ein Hauptknopf je Blatt. Halle, Einrasten und Verschmelzen stehen in `js/ui/halle.js`; sie nutzen die Leuchtschicht über `js/gfx/buehne.js` und zeichnen nur, solange etwas geschieht.

### B16 – Kacheln zu hoch, Schrift gestaucht, Zeichen übereinander – BEHOBEN

Rückmeldung vom Handy. Die Stauchung kam aus `scaleX(.86)` samt enger Laufweite für lange Namen; beides ist weg, lange Namen trennen an weichen Trennstellen. Aufbau der Kachel: Kopf von `css/kacheln.css`. Ganz sichtbare Kacheln bei gleichem Bestand (vorher → nachher):

| Fenster | Lager | Werkbank | Verkauf |
|---|---|---|---|
| 360×640 | 4 → 8 | 4 → 12 | 12 → 16 |
| 390×844 | 8 → 16 | 12 → 20 | 16 → 24 |
| 412×915 | 12 → 16 | 12 → 24 | 20 → 27 |

### B17 – Einstellungen hießen „Spielstand" – BEHOBEN

Der Bereich heißt „Optionen" (interne Kennung weiter `spielstand`), Reihenfolge Ton, Grafik, Steuerung, Spielstand, Entwickler. Löschen steckt in einem zugeklappten Abschnitt, braucht eine Bestätigung und nimmt keinen Doppeltipp an. In der Pause öffnet „Optionen" dieselben Einstellungen ohne Spielstand.

### B18 – Kühler der Waffe nur unter „Mehr“ – BEHOBEN

Kühler, Stufe, Feuerrate und Krit sind vier gleiche Knöpfe im Waffenblatt. Weg bis zum Kühlerausbau, Waffe am Schiff:

| Fenster | vorher | nachher |
|---|---|---|
| 360×640 | 2 Tipps und 88 px rollen | 1 Tipp, kein Rollen |
| 390×844 | 2 Tipps | 1 Tipp |

Zahlenwerte sind aus Waffen-, Händler- und Ergebnisblatt entfernt (genaue Werte nur noch im Testgelände).

### B19 – Balken im Flug ohne Bedeutung – BEHOBEN

Vier gleiche Balken waren nur an der Farbe zu unterscheiden. Jetzt: Zeichen vor jedem Balken (`js/ui/zeichen.js`, auch in Werkstatt, Hangar und auf Geräten), Leben und Schild kräftig, Hitze und Energie schmal, Warnwort statt Nachlesen, Flamme auf pausierenden Waffen, Erklärung in der Pause. Höhe des Blocks unverändert 44 px, Notch berücksichtigt. Energie ist überall violett (Gelb gehört den Credits), Panzerung grün wie das Leben. Ersetzt den Balkenteil von Aufgabe A4.

### In Ordnung

Hauptmenü, Kampagne, Missionsende (`ux_menu_n.png`, `ux_kamp_n.png`, `ux_kamp_w.png`, `ux_end_n.png`, `ux_end_w.png`). Die Waffen-Icons sind eigenständig und gut erkennbar; die Kacheln sind mindestens 78 × 80 px groß.

### Hinweis für QM, kein UX-Thema

`?test=0&sim=400&mods=pistole` ohne `god` endete mit „win" – ungesteuert, eine Pistole, Hülle 90.

## 2. Zielbild

**Werkstatt/Inventar.** Oben haftet eine kompakte Bewaffnungsleiste: eine Reihe kleiner Platz-Kacheln mit Icon, Stufe und Upgrade-Marken, darunter eine Statuszeile mit DPS, Überhitzung und Energie. Sie bleibt beim Scrollen sichtbar und ist damit immer Ablageziel. Darunter liegen drei Reiter: **Inventar**, **Kaufen**, **Rezepte**. Das Detailfeld wird ein festes Blatt am unteren Rand (ab 900 px Breite eine rechte Spalte) und ist nach jedem Antippen sofort sichtbar. Dort liegen alle Aktionen, auch Ablegen und Waffenkühler des gewählten Platzes.

Bedient wird auf zwei gleichwertigen Wegen: Ziehen, oder erst die Quelle antippen und dann das Ziel. In beiden Fällen leuchten gültige Ziele und tragen ein Etikett mit dem Ergebnis („Ausrüsten", „→ Stufe 3", „Fusion: Railgun ◈ 300", „Einbauen"); ungültige werden abgedunkelt. Alles, was Credits kostet oder Waffen verbraucht, wird im Blatt einmal bestätigt. Der Rezepte-Reiter zeigt zuerst nur „Jetzt möglich", die übrigen nach Zutat gefiltert, mit Zutaten als Icons.

**Hangar.** Drei Reiter: **Schiff**, **Ausrüstung**, **Attribute**. Schiff zeigt die vier Karten kompakt im 2×2-Raster (schmal) oder 4×1 (breit), nur mit Bild, Name, Rolle, Plätzen und Preis; die Zusatzplätze stehen in der Karte des aktiven Schiffs darunter. Ausrüstung hat eine Zeile je Gerät mit Name, Stufe, Wirkung und Knopf, leere Plätze als gestrichelte Zeile mit Preis. Erklärtexte klappen hinter „Wie funktioniert das?" ein.

**HUD.** Vier beschriftete Balken oben links. Die Waffenschalter werden eine schmale Spalte aus 44-px-Icon-Knöpfen mit Ziffer am linken Rand; abgeschaltete sind abgedunkelt und durchgestrichen. Der Skill-Knopf zeigt den Namen zweizeilig ohne Überlauf. Die Upgrade-Kurzzeile rückt als lesbare Marken nach oben unter die Balken.

## 3. Aufgaben für Umsetzer

Reihenfolge A1 bis A6; jede Aufgabe ist für sich abgeschlossen.

### Gemeinsame Regeln

- Keine Spielregeln und Werte ändern; `js/data.js` und `js/save.js` nur dort, wo ausdrücklich genannt.
- Neon-Look und deutsche Texte bleiben.
- Neue Bedienelemente sind mindestens 44 px hoch, Schrift mindestens 11 px.
- `data-act="selW"` / `"selU"` mit `data-arg` bleiben an Kacheln erhalten, weil der Parameter `?sel=` in `js/main.js` darauf klickt.
- Abnahme per Screenshot über headless Edge mit den genannten Adressparametern; Seitentitel und Fehlerleiste dürfen keine Fehler melden. Fenster mindestens 520 px breit.
- In den Abnahmen steht `<28 Waffen>` für diese Liste:
  `kanone:2:3:1,laser,photon:3,gewehr,streu,pistole,blase,flamme,sturm:2,flak,puls,brand,repet,splitter,rail:4:2:2,lanze,ion,breit,feuersturm,schrot,hitze,explosiv,kugelhagel,gauss,pistole:2,kanone,laser:3,gewehr:2`

### A1 – Werkstatt-Gerüst: haftende Bewaffnungsleiste, Reiter, Detailblatt

**Ziel:** Plätze immer sichtbar, Werkstatt in drei Reiter geteilt, Detailfeld immer im Blick. Behebt B3, B4, B5 (Länge) und den Fehlgriff aus B8.

**Dateien:** `js/ui.js` (`R.werkstatt`, `UI.render`, `UI.show`), `css/style.css`, `index.html`, Kopfkommentar in `js/main.js`.

**Ergebnis:**

- `index.html`: nach `#panel-body` ein `<div id="panel-sheet"></div>` in `#scr-panel` einfügen.
- `R.werkstatt` teilen in (a) Bewaffnungsleiste, (b) Reiterzeile, (c) Inhalt des aktiven Reiters, (d) Detailinhalt, der nach `#panel-sheet` gerendert wird. Andere Ansichten leeren das Blatt.
- Leiste: `position: sticky; top: 0` in `#panel-body`, deckender Hintergrund. Alle Plätze samt Co-Pilot in einer Reihe als quadratische Kacheln (`flex: 1`, höchstens 84 px) mit Icon, Stufe, Upgrade-Marken und kleinem Etikett „1"…"5" / „Co". Leere Plätze gestrichelt mit „+". Der Waffenname entfällt in der Leiste.
- Unter den Anzeigen steht die Hitzewarnung als Marke (`marke()` in `js/ui/workshop.js`: Symbol, ! oder !!, Text, Farbe zuletzt), daneben die Energiewarnung. Zusammen kürzen sich beide auf „Heiß 8 s“ und „Leer 32 s“. Vorwarnungen kommen aus `H.folgeEcke` und `H.folgeZeile`. Sie steht auch beim Händler, wo die Leiste am Handy sonst fehlt.
- Im Waffenblatt ist „Feuerrate“ ein geteilter Knopf rechts außen (`rateNode()` in `js/ui/workshop.js`), oben Plus, unten Minus, je 44 px. Er reicht über beide Zeilen; links stehen Stufe, Krit und Kühler, darunter „Einbauen“ und „Kombinieren“. Gedrosselte Waffen tragen die Marke „F7/10“.
- Darunter eine Statuszeile: Gesamt-DPS, „Dauerfeuer möglich" / „überhitzt nach X s", „Energie reicht" / „leer nach X s". Die Langfassung (`heatText`, `energyText`) erscheint im Blatt, wenn nichts gewählt ist.
- „✕ Ablegen" und die Waffenkühler-Knöpfe verschwinden aus der Leiste. Antippen eines Platzes setzt `sel = 's|<index>'` (auch bei leerem Platz, also nicht mehr `disabled`). Das Blatt zeigt dann die Waffendetails wie bisher plus „Ablegen" und „Waffenkühler kaufen/aufwerten" als normale `.btn`.
- Reiter: Modulvariable `wsTab` (`'inv' | 'shop' | 'rez'`), Aktion `wsTab`, Zeile aus drei gleich breiten Knöpfen „Inventar (n)", „Kaufen", „Rezepte (m möglich)". Startwert aus dem Adressparameter `?tab=`; im Kopfkommentar von `js/main.js` dokumentieren.
- Blatt: schmal `flex: none; max-height: 46vh; overflow-y: auto` mit Oberkante in `--tint`; ohne Auswahl ausgeblendet. Ab 900 px Breite `#scr-panel` als Raster: `#panel-body` links, Blatt rechts 340 px breit und immer sichtbar (ohne Auswahl: Hinweis plus Langfassung Hitze/Energie). `max-width` von `#panel-body` entsprechend anheben.
- Der Erklärabsatz über dem Raster wird eine Zeile: „Antippen für Aktionen · gedrückt halten und ziehen zum Kombinieren".

**Abnahme:**

- `?view=werkstatt&credits=5000&ups=4&ship=aegis&co=photon&mods=<28 Waffen>&sel=w|rail:4:2:2` bei 520×900 zeigt Leiste, Reiter, mindestens zwei Kachelreihen und das Blatt mit allen Aktionsknöpfen ohne Scrollen.
- Dasselbe bei 1200×800 zweispaltig.
- `&tab=shop` zeigt nur die Kaufkacheln.

### A2 – Sichere, sichtbare Interaktion: Zwei-Tipp, Zielvorschau, Bestätigung, Mitscrollen

**Ziel:** Jede Aktion ist vor dem Auslösen erkennbar, kostenpflichtige werden bestätigt, alles geht auch ohne Ziehen. Behebt B2, B6, B7 und den Rest von B3.

**Dateien:** `js/ui.js` (Abschnitt „Ziehen und Ablegen im Inventar": `onDrop`, `dropAt`, `dragStart`, `dragMove`, `initDrag`; Aktionen `A.fuse`, `A.fusePair`, `A.selW`, `A.selU`), `css/style.css`, Kopfkommentar in `js/main.js`.

**Ergebnis:**

- Neue Funktion `dropResult(src, dst)` liefert `{ok, label, cost}` ohne Nebenwirkung. Etiketten: „Ausrüsten", „Tauschen", „Ablegen", „→ Stufe n", „Fusion: <Name> ◈ <Gebühr>", „Einbauen".
- Beim Ziehstart und bei jeder Auswahl bekommen alle `[data-drop]` die Klasse `can` (Leuchten in `--tint`, kleines Etikett am unteren Kachelrand) oder `cant` (Deckkraft 0,35).
- Zwei-Tipp: Ist etwas gewählt und wird ein Ziel mit `can` angetippt, läuft dieselbe Aktion wie beim Ablegen. Tipp auf ein Ziel ohne `can` wechselt wie bisher die Auswahl.
- **Bereits erledigt, nur prüfen:** Quelle `s|…` auf das Inventar ist immer „Ablegen", auch wenn es auf einer Kachel landet (B1). `onDrop` tut das bereits. Zu prüfen: `dropResult` meldet für diesen Fall „Ablegen", und der ganze Inventarbereich wird als Ziel markiert, nicht nur die Lücken.
- Fusionen werden nicht sofort ausgeführt. Im Blatt erscheint „<A> + <B> → <C> Stufe n · ◈ Gebühr" mit Icons, dem Hinweis „Zutaten werden verbraucht, eingebaute Upgrades wandern zurück" und den Knöpfen „Fusionieren" (`.btn.pri`) und „Abbrechen". Gilt für Ziehen, Zwei-Tipp und Rezeptkachel. Verschmelzen zur nächsten Stufe bleibt sofort.
- Touch: Haltezeit 180 ms; beim Start `navigator.vibrate(12)`, falls vorhanden, und die Quellkachel kurz skalieren. Ein Langdruck ohne Bewegung (unter 10 px) zählt beim Loslassen als Tipp; `swallow` nur setzen, wenn wirklich gezogen wurde.
- Mitscrollen: liegt der Zeiger beim Ziehen näher als 60 px am oberen oder unteren Rand von `#panel-body`, scrollt es per `requestAnimationFrame` mit etwa 12 px je Bild.
- Für Standbilder: Adressparameter `?drag=<quelle>` (z. B. `w|laser:1:0:0`) setzt nur die `can`/`cant`-Markierung; in `js/main.js` dokumentieren.

**Abnahme:**

- `?view=werkstatt&credits=5000&ups=4&mods=kanone:2:3:1,laser,photon:3,gewehr,streu&sel=u|rate` bei 520×900 zeigt alle Waffenkacheln und belegten Plätze mit „Einbauen", die übrigen abgedunkelt.
- `&sel=w|gewehr:1:0:0` zeigt auf „Laser-Fokus" das Etikett „Fusion: Railgun ◈ 300".
- `?selftest=1` meldet weiter keine Fehler.

### A3 – Rezepte und Kaufen überschaubar machen

**Ziel:** Keine Wand aus 120 abgedunkelten Kacheln; Zutaten ohne Maus sichtbar; Kauf mit Vorschau. Behebt B5 und den Rest von B2.

**Dateien:** `js/ui.js` (Reiter `shop` und `rez` aus A1, Detailblatt, `A.buyW`), `css/style.css`.

**Ergebnis:**

- Rezepte-Reiter, Abschnitt „Jetzt möglich": nur herstellbare Rezepte. Leer: „Noch nichts möglich – zwei verschiedene Waffen gleicher Stufe besorgen".
- Darunter eine Filterzeile aus den zehn Basiswaffen als 44-px-Icon-Knöpfe (einfach wählbar, erneutes Antippen hebt auf) und ein Schalter „Alle 120 anzeigen". Ohne Filter und ohne Schalter erscheinen keine weiteren Kacheln. Mit Filter erscheinen alle Rezepte mit dieser Basiswaffe als Zutat, direkt oder über die Fusionskette.
- Rezeptkacheln zeigen unter dem Icon die Zutaten als zwei bis drei Mini-Icons von 22 px. Fehlende Zutaten sind rot umrandet statt die ganze Kachel auf 0,38 abzudunkeln (Kachel 0,7). Der Name darf zweizeilig umbrechen statt mit „…" zu enden. Den Satz „Maus darüber halten" streichen.
- Antippen einer Rezeptkachel öffnet das Blatt: Name, Beschreibung, Zutaten mit Icon und „vorhanden"/„fehlt", die Kennzahlenzeile (`weaponLine` auf Stufe 1) und, wenn möglich, die Bestätigung aus A2.
- Im Waffen-Detailblatt eine neue Zeile „Fusioniert mit:" aus Mini-Kacheln (Partner-Icon → Ergebnis-Icon) für alle Rezepte, in denen die gewählte Waffe Zutat ist. Vorhandene Partner gleicher Stufe leuchten und sind antippbar (führt zur Bestätigung).
- Kaufen-Reiter: Antippen wählt die Kachel und zeigt im Blatt Beschreibung, Kennzahlen und den Knopf „Kaufen ◈ Preis", statt sofort zu kaufen. Gesperrte zeigen „nach Mission n" gut lesbar (Deckkraft 0,6).

**Abnahme:**

- `?view=werkstatt&tab=rez&credits=5000&mods=kanone,laser,gewehr,streu` bei 520×900 zeigt die möglichen Rezepte, die Filterzeile und keine „Zutaten fehlen"-Wand; die Seite ist ohne Filter kürzer als ein Bildschirm.
- Ein zweites Bild mit einem per `?sel=` gewählten Rezept zeigt die Zutaten im Blatt.

### A4 – HUD im Flug

**Ziel:** Balken verständlich, Waffenschalter fingertauglich und schmal, kein Textüberlauf. Behebt B9.

**Dateien:** `index.html`, `css/style.css`, `js/ui.js` (`UI.onWeapons`), `js/data.js` (nur weiche Trennzeichen in Skill-Namen). `js/game.js` nur, falls der Weg über `UI.onWeapons` nicht reicht (Funktion `weaponButtons`) und für die Position der Upgrade-Kurzzeile.

**Ergebnis:**

- Balken: jede Zeile wird ein Raster aus Etikett und Balken. Etiketten „HÜLLE", „SCHILD", „HITZE", „ENERGIE": 9 px, Versalien, Laufweite 0,1em, in der Balkenfarbe, 52 px breit. Balkenhöhe 8 px, Blockbreite 46 %. (Die 9 px sind die einzige Ausnahme von der 11-px-Regel.)
- Waffenschalter: `UI.onWeapons` ersetzt nach jedem Aufruf den Inhalt jedes `.wbtn` durch ein 96×96-Canvas (`SP.drawWeaponIcon` mit `w.key` aus `SP.game.weapons()`) und die Ziffer als Eckmarke. Knopf 44×44 px, Spalte am linken Rand mit 6 px Abstand, `aria-label` und `title` tragen den Namen. Aus: Deckkraft 0,4 und roter Diagonalstrich. Der Co-Pilot-Platz bekommt die Eckmarke „Co".
- Im Querformat (`@media (max-height: 560px)`) zwei Spalten zu je drei Knöpfen.
- Skill-Knopf: 84 px, Schrift 10 px, `hyphens: manual`. In `js/data.js` weiche Trennzeichen in die Skill-Namen setzen („Schutz\u00ADimpuls", „Phasen\u00ADmodus", „Über\u00ADladung"); nur Text, keine Werte.
- Pause-Knopf mindestens 44×44 px.
- Die auf den Canvas gezeichnete Zeile „F1 K1 T2 H1" in `js/game.js` suchen. Liegt sie unter der neuen Spalte oder im untersten Bereich, per Koordinate rechts neben die Balken oder direkt darunter versetzen; nur die Position ändern.

**Abnahme:**

- `?test=0&sim=20&god=1&ship=aegis&mods=kanone:2,laser,photon:3,gewehr,streu&co=sturm` bei 520×900 und 900×520 zeigt beschriftete Balken, eine höchstens 50 px breite Schalterspalte (im Querformat zwei Spalten), die das Schiff nicht verdeckt, und einen Skill-Namen ohne Überlauf.
- `?ship=phantom` und `?ship=corsair` ebenso.

### A5 – Hangar straffen

**Ziel:** Jeder Hangar-Bereich passt annähernd auf einen Bildschirm. Behebt B10.

**Dateien:** `js/ui.js` (`R.hangar`), `css/style.css`.

**Ergebnis:**

- Reiterzeile wie in der Werkstatt (`hgTab`: „Schiff", „Ausrüstung", „Attribute"; Startwert aus `?tab=` mit den Werten `schiff`, `ausruestung`, `attribute`).
- Schiff: Raster mit 2 Spalten unter 700 px, sonst 4. Karte mit Vorschau, Name, Rolle, „n Waffenplätze · Tempo x" und Knopf oder „Aktiv"; ohne die Zusatzplatz-Aufzählung. Darunter die Karte des aktiven Schiffs mit Skill, Kennwerten, Energiebilanz, Wingmen und der Zeile „Zusatzplätze: …".
- Ausrüstung: je Art eine Kopfzeile mit Name und Pips. Darunter je Platz genau eine Zeile:
  - eingebaut: Gerätename, „Stufe l/4", Wirkung jetzt → nächste, Knopf „Aufwerten ◈ x";
  - frei: gestrichelte Zeile mit „Freier Platz: <Name> – <Beschreibung>" und Preisknopf;
  - nicht vorhanden: eine gedimmte Zeile „kein Platz auf diesem Schiff".
  - Die doppelte Zeile „Alle Zusatzplätze belegt / Voll" entfällt.
- Leere Pips heller (`rgba(120,160,255,.38)` plus 1-px-Rand); Legende „grün = Basisgerät, blau = Zusatzgerät" einmal unter der Überschrift.
- Die beiden Erklärabsätze in `<details class="help"><summary>Wie funktioniert das?</summary>…</details>`, Text unverändert.
- Attribute: unverändert im Aufbau, Knöpfe mindestens 44 px hoch.

**Abnahme:**

- `?view=hangar&credits=5000&eq=boost:1,gen:1,cooler:1,repair:1` bei 520×900 zeigt alle vier Schiffe und die Karte des aktiven Schiffs ohne Scrollen.
- `&tab=ausruestung` ist bei 520 Breite höchstens etwa 1100 px lang.
- `&tab=attribute` passt auf einen Bildschirm.
- 1200×800 nutzt die Breite.

### A6 – Einheitliche Bedienelemente, Lesbarkeit, Testgelände

**Ziel:** Ein Knopfstil, lesbare Schrift, Scrollbalken im Look, Testgelände mit Icons und Suche. Behebt B8 (Rest), B11, B12.

**Dateien:** `css/style.css`, `js/ui.js` (`renderTest`, `A.testPanel`).

**Ergebnis:**

- Scrollbalken im Neon-Look für `#panel-body`, `#panel-sheet`, `#testpanel`: `scrollbar-width: thin; scrollbar-color: rgba(77,216,255,.45) transparent` plus `::-webkit-scrollbar`-Regeln.
- Mindestmaße: `.btn`, `.chip`, `.wc`, Knöpfe in `.uprow` `min-height: 44px` (auf Geräten mit Maus, `@media (hover: hover) and (pointer: fine)`, 36 px). Der Stil `.wc` geht in `.btn` auf.
- Schrift: nichts unter 11 px. `.t-name`, `.t-price`, `.slot small`, `.t-up i` anheben; Stufenabzeichen `.t-lv` 13 px. Das Abzeichen „ausgerüstet" wird statt des Punkts eine Marke „E" in Cyan mit `title="ausgerüstet"`.
- Lange Namen: `.t-name` zweizeilig mit `hyphens: auto; overflow-wrap: anywhere`. Kein Text stößt an den Kachelrand (seitlich 4 px Innenabstand).
- `.uprow`: zweizeiliges Raster (Zeile 1 Name und Wirkung, Zeile 2 zwei gleich breite Knöpfe), damit „− ausbauen" nicht allein umbricht.
- Testgelände:
  - Waffen als Icon-Kacheln (Stil `.tile`, 64 px, Name darunter) statt Text-Chips.
  - Darüber ein Suchfeld `<input type="search" placeholder="Waffe suchen …">`, das die Kacheln per `hidden` filtert, ohne neu zu rendern.
  - Die Gruppen „Fusion" und „Dreifach-Fusion" als `<details>`, standardmäßig zu.
  - Unter 760 px öffnet das Panel als untere Hälfte (`top: 45%`) statt als Vollbild, und das Spiel läuft weiter: in `A.testPanel` kein `setPaused`.

**Abnahme:**

- `?test=test&mods=kanone,laser,photon&sim=1.6&god=1` bei 1200×800 zeigt Icon-Kacheln, Suchfeld und farbige Scrollbalken.
- `?view=werkstatt&credits=5000&ups=4&mods=kanone:2:3:1,laser,photon:3,gewehr,streu&sel=w|kanone:2:3:1` bei 520×900 zeigt Upgrade-Zeilen ohne Einzelumbruch und alle Knöpfe mindestens 44 px hoch.

## 4. Nicht geprüft

- Echtes Touch-Gerät: Langdruck, Verhältnis von Scrollen und Ziehen, iOS Safari (`pointercancel`, Kontextmenü, Textauswahl), Android-Langdruck-Vibration, Daumenreichweite, Sicherheitsränder (`env(safe-area-inset-*)`).
- Ziehen und Ablegen in Bewegung, mit Maus wie mit Finger: Geisterbild, Zielmarkierung, Ablage. B1 (auch die Behebung), B3, B6 und B7 sind aus dem Code abgeleitet.
- Breiten unter 520 px (headless nicht möglich). Die Aussagen zu 360 px sind aus dem CSS-Raster hochgerechnet.
- Pause-Überlagerung, Toast-Meldungen, geöffnete Testgelände-Überlagerung auf schmalem Schirm, Optionen-Ansicht, „Schiff zerstört"-Dialog: kein Parameter dafür bzw. nicht aufgenommen.
- Skill-Knopf mit „Phasenmodus" und „Überladung", Hover- und Fokuszustände, Tastaturbedienung der Menüs, Leistung beim Rendern der 120 Icon-Canvas auf schwachen Geräten.

## 5. Offene Regelfrage

`SPIELDEFINITION.md` legt nicht fest, was „Waffenplatz auf Waffenkachel ziehen" bewirkt. Code und A2 behandeln es als „Ablegen", passend zur Tabellenzeile „Waffenplatz → Inventar". Bitte vom Anforderungs-Agenten bestätigen und eintragen lassen.
