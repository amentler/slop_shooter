# Endlosmodus

Stand: 25.12.2026. Gebaut sind END-1 bis END-4, END-8, Meilensteine der Umbau „wirklich endlos" (1.3, 1.5, 5.5), das Gewitter mit Elite und Verschärfungen (3.4, 3.7) und die Verstärkung (5.6); offen sind END-5 bis END-7. Grundlage: `MISSIONEN.md`, `WIRTSCHAFT.md`, `GEGNER.md`, `SPIELSPASS.md`,
`BALANCE.md` 13, `ARCHITEKTUR.md`.

Zahlen sind gerechnete Startwerte [V], soweit nichts anderes dabeisteht; END-7 misst sie nach.

Vorgabe, wörtlich: „es soll dann noch einen endlos modus geben, in dem man mit seinem erspielten schiff spielen kann oder auch von
0 beginnen kann. immer mit etappen, in denen man das schiff in der werkstatt pflegen kann."

**Vorgabe vom 25.12.2026, geht allem Älteren vor:** „Der Endlos-Modus soll wirklich endlos sein. Man soll nicht einfach abbrechen. Wenn ich was nicht
schaffe, dann wiederhole ich es eben, bis ich genug Geld habe für eine Aufrüstung, dass ich es dann doch easy schaffe." – „Das soll vor allem Spaß machen und am
Ende ein krasses Effektgewitter werden. Aber da kommen die Leute halt nie hin, wenn sie immer wieder von vorne beginnen müssen. Das soll kein Roguelike sein."

| Zeichen | Bedeutung |
|---|---|
| nr | Nummer der Etappe im Lauf, ab 1 |
| C | Zahl der abgeschlossenen Kampagnenmissionen beim Start des Laufs (3–10); bleibt für den Lauf fest |
| G | Gefahr, eine Kommazahl im Maß der Missionen: G 4,5 liegt zwischen Mission 4 und 5; nach oben offen |
| W(G) | 20 000 × 1,65^(G−1), die Einnahme eines Siegs nach `WIRTSCHAFT.md` 1.1; ab G 10 wächst sie nicht weiter |

Inhalt: 1 Lauf · 2 Etappengenerator · 3 Steigerung · 4 Entscheidungen · 5 Wirtschaft · 6 Spielstand · 7 Oberfläche · 8 Aufgaben · 9 Annahmen und Offenes

---

## 1. Ablauf eines Laufs

### 1.1 Die zwei Arten

| | **Mit meinem Schiff** (`schiff`) | **Von null** (`neu`) |
|---|---|---|
| Start | Schiff, Waffen, Lager, Kasse der Kampagne | Vanguard ohne Attribute, Schnellfeuer und Kanone (Startausrüstung), leeres Lager, 5 000 Credits Laufkasse |
| Gefahr zu Beginn | G = C − 0,5 | G = 1 |
| Funde und Credits | gehören sofort und dauerhaft der Kampagne | gehören dem Lauf |
| Rezeptwissen | das der Kampagne | ebenfalls das der Kampagne; neue Rezepte gelten sofort für beide |
| Schiffswechsel in der Station | unter den eigenen Schiffen, auch Neukauf | Schiffe werden aus der Laufkasse gekauft |
| Bestwert | höchste Gefahr, dazu weiteste Etappe | weiteste Etappe, bei Gleichstand Punkte |

Freigeschaltet, sobald Mission 3 abgeschlossen ist. Je Art gibt es höchstens einen offenen Lauf; beide dürfen nebeneinander ruhen.

### 1.2 Schleife

1. **Start.** Art wählen. Etappe 1 beginnt sofort, ohne Auswahl.
2. **Etappe**, 60–90 s. Übergang, Auffüllen und Einsammeln wie `MISSIONEN.md` 1.2 und 1.3: Jede Etappe beginnt mit voller Hülle,
   vollem Schild und allen Wingmen.
3. **Zwischenstation.** Es ist schon gespeichert. Man sieht die Funde, wählt eine von zwei nächsten Etappen (Abschnitt 4), geht in die
   Werkstatt oder unterbricht.
4. **Werkstatt.** Alles offen: Lager, Werkbank, Rezeptbuch, Hangar, Attribute **und der Händler**. Er zieht nach jeder Etappe neue Rezepte.
   Die Kampagnenregel „kaufen nur zwischen Missionen" bleibt dort unverändert.
5. Zurück zu 2, so lange der Spieler will. Nur er beendet den Lauf (1.3).

Die Station hat keinen Zeitdruck. Wer sie nicht braucht, ist mit zwei Tipps weiter: Karte, „Los".

### 1.3 Niederlage

**[A] Eine Niederlage beendet den Lauf nie.** Man landet in der Station, Schiff, Ausbau, Geld und Funde bleiben, und dieselbe Etappe steht wieder an, so oft es sein muss.

| Fall | Folge |
|---|---|
| zerstört | zurück in die Station, Händler offen, dieselbe Etappe steht an, die Bedrohung sinkt um eine Stufe (3.8). Eingesammelte Münzen und ein Anteil der Zulage (5.5) bleiben. Eine Wiederholung mehr. |
| „Lauf beenden" in Station oder Pause | Lauf endet, Auswertung, gleicher Ertrag; Rückfrage |
| „Neuer Lauf" bei offenem Lauf | der alte endet und wird ausgewertet; Rückfrage |
| „Unterbrechen" | Lauf ruht. Aus der Pause heraus beginnt die Etappe später neu. |
| Seite im Flug geschlossen | wie Unterbrechen: Funde und Münzen sind da, die Etappe beginnt neu, keine Wiederholung |

- **Münzen einer erneut geflogenen Etappe:** Nach einer Zerstörung zählen sie wieder voll. Nach einem Abbruch oder Neuladen zählt nur, was über das schon
  Gutgeschriebene hinausgeht. So lässt sich eine Etappe nicht durch Neuladen melken.
- Abschluss, Etappenprämie, Sold, Meilensteine und Bestwerte gibt es nur für die geschaffte Etappe. Ein Sieg bringt immer mehr als eine Niederlage; absichtliches Sterben lohnt nie.
- Wer den Versuch vor der Zerstörung unterbricht, zählt keine Wiederholung, seine Flugzeit läuft aber mit. Nach der Zerstörung hilft Unterbrechen nicht mehr.
- **Alte Läufe mit Rettungskapsel** (bis 25.12.2026) laden weiter. Eine Kapsel im Vorrat wird einmal in 5 % von W getauscht (höchstens das von Mission C + 1), in die Kasse des Laufs.

### 1.4 Was man danach in der Hand hat

| | Mit meinem Schiff | Von null |
|---|---|---|
| Waffen, Upgrades, Attribute, Wingmen, Schiffe | alles, sofort in der Kampagne | bleiben beim Lauf und enden mit ihm; **eine Waffe** darf als Andenken mit (5.3) |
| Credits | alles | Laufkasse endet; dafür **Sold** in der Kampagne, je Etappe sofort gutgeschrieben |
| Rezepte | alle | alle |
| Meilensteine | einmalig (5.4) | einmalig (5.4) |

„Nichts Gefundenes geht verloren" gilt bei `schiff` ohne Ausnahme. Bei `neu` gehört alles dem Lauf, der so lange dauert, wie der Spieler will;
das steht auf der Startkarte, bevor man losfliegt. Was dauerhaft bleibt, wird sofort gebucht und hängt nicht am Laufende.

### 1.5 Auswertung und Bestwerte

- Oben: „Etappe 9 erreicht · Gefahr 4", bei Bestwert mit Vergleich („vorher 7"). Darunter Punkte, Abschüsse, Flugzeit, Wiederholungen.
- Dann „Das bleibt dir": Credits oder Sold, Rezepte, Funde, Andenken, neuer Meilenstein.
- Zuletzt „Noch 1 Etappe bis zum Meilenstein 10" als Anreiz.
- Je Art gespeichert: weiteste **geschaffte** Etappe, höchste geschaffte Gefahr, Punkte, Flugzeit, Zahl der Läufe, Schiff und Waffen des besten Laufs.
- **Bestwerte bis Etappe 10, 20, 30 und weiter in Zehnerschritten**, je Art: kürzeste reine Flugzeit und wenigste Wiederholungen, jeder Wert für sich. Reine Flugzeit ist die Zeit im
  Flug ohne Werkstatt und Pause; gescheiterte und unterbrochene Versuche zählen mit. Gezählt werden nur Läufe, die seit Etappe 1 mitgezählt haben. Beim Erreichen der Etappe
  steht der Vergleich mit dem eigenen Besten in der Station, im Endlos-Menü stehen die drei weitesten Marken.
- Ton: Es gibt nur Neues zu holen, nie etwas zu verlieren. Verglichen wird mit „your best", eine schlechtere Zeit wird nicht getadelt.
- Auszeichnungen: die ersten zehn Etappen ohne Niederlage; eine Etappe nach drei Niederlagen doch geschafft; 30 Etappen in einem Lauf.
- Punkte nach `SPIELSPASS.md`. Bis es die Combo gibt: 100 je Abschuss. Punkte sind nie Geld.

---

## 2. Etappengenerator

### 2.1 Zufall

- Der Lauf bekommt beim Start `seed = Math.floor(SP.rng() * 2^31)`; er steht im Laufstand.
- Neu in `js/core.js`: `SP.withRng(seed, fn)` ersetzt `SP.rng` für die Dauer von `fn` durch eine feste Folge (mulberry32, heute in `js/main.js`)
  und stellt es danach auch im Fehlerfall wieder her.
- Plan einer Karte = `SP.endlosPlan(lauf, nr, karte)`, gerechnet in `withRng(mische(seed, nr, karte), …)`. Er hängt nur von Startwert,
  Nummer, Karte, C, Art und Verlauf `weg` ab – nie vom Flug, von der Uhr oder vom Lager. Neuladen ergibt dieselben Karten.
- Auch die Zufallsspalten der Wellen (`'r'` in `buildQueue`) entstehen in `withRng`. Der Flug selbst (Drops, Ausweichen, Schusszeiten) benutzt das
  freie `SP.rng`.
- Ändert ein Update den Generator, wird nur die noch nicht geflogene Etappe anders. Pläne werden nicht gespeichert.

### 2.2 Rhythmus: Sektoren zu fünf Etappen

| Platz | Rolle | Abschluss | Länge | Anteil an den Einnahmen |
|---|---|---|---|---|
| 1 | Auftakt: Dichte ×0,8, Schwarm zum Abräumen | Schlusswelle | 60–65 s | ×0,8 |
| 2 | Mechanik einer Mission im Mittelpunkt | Schlusswelle | 65–70 s | ×0,8 |
| 3 | Duell: ein **Zwischengegner** | Zwischengegner | 70–85 s | ×1,1 |
| 4 | Ansturm: Gelände oder Gruppen, dichteste Etappe | Schlusswelle, ab Sektor 3 ein Zwischengegner | 65–85 s | ×0,8 |
| 5 | **Boss** nach kurzem Vorlauf von 25 s | Boss, Ziel 30–45 s | 65–80 s | ×1,5 |

Bis es Zwischengegner gibt (GEGNER G4, G5), steht dort eine **Ersatzgruppe**: zwei Panzer, zwei Bollwerke, sechs Jäger. Kommt G4 später dazu,
ändert sich nur eine Tabellenzeile.

Kampf gegen Festhängen: ab 45 s Abschlusskampf verlieren Zwischengegner **und** Bosse 3 % ihres Lebens je Sekunde (bis 25.12.2026: ab 60 s 2 %).

### 2.3 Bauplan einer Etappe

| Abschnitt | Zeit | Inhalt | Druck |
|---|---|---|---|
| Ruhe | 0–2 s | Banner mit Name und Gefahr | 0 |
| Auftakt | 2–12 s | eine Welle Masse (Drohne, Jäger, Querläufer) | 0,7 |
| Thema | 12–26 s | Leitgegner oder Mechanik der Kulisse, ohne Ablenkung | 0,9 |
| Atempause | 26–30 s | nur Münzen und ein sicherer kleiner Drop | 0 |
| Druck | 30–46 s | zwei Rollen gleichzeitig, z. B. Fernkampf und Flanke | 1,2 |
| Schluss | 46–54 s | Welle mit Ausrufezeichen, eine Gruppe oder viel Masse | 1,4 |
| Abschluss | ab leerem Feld | nach 2.2 | – |

In der Boss-Etappe gibt es nur Ruhe, Auftakt und Druck.

**Wellen:** Der Generator erfindet keine. Er liest alle Wellen aus `SP.LEVELS` als Karten (Typ, Anzahl, Abstand, Lage), zieht nach Rolle und passt die Anzahl
an das Budget an (0,6- bis 1,5-fach, Abstand mindestens 0,1 s). Neue Missionen und die Gruppen aus GEGNER G1 vergrößern den Vorrat von selbst.

**Budget** je Abschnitt = Dauer × B(G) × Druck, bezahlt mit den Grund-Credits der Typen (Drohne 5 … Brutschiff 60).
B(G) = 12 + 4 × (G − 1), höchstens 34 je Sekunde. Zum Vergleich gerechnet aus `levels.js`: Mission 1 hat 12, Mission 2 23, Mission 3 als dichteste 34.

**Entlastung:** Etappe 3 des Laufs hat 3,5 % weniger Gegner, als das Budget ergibt (`SP.ENDLOS.entlasten`). Sie fehlen in Druck und Schluss, Flanken zuerst: Dort trafen
Angriffe von der Seite auf die Strahlen von oben (Randdruck; seit dem 26.12.2026 ohne Strahlen von oben, Geschütze vom Bildrand nur noch selten in Etappen aus Mission 2 und 4), und die Ersatzgruppe folgt ohne Pause. Einnahmen und alle anderen Etappen bleiben unverändert.

| Rolle | Typen | Regel |
|---|---|---|
| Masse | Drohne, Jäger | in jedem Abschnitt erlaubt |
| Flanke | Querläufer, Spalter, Kamikaze | höchstens zwei Wellen je Abschnitt |
| Fernkampf | Schütze, Bollwerk | höchstens sechs gleichzeitig |
| Sperre | Minenleger, Stachel, Panzer | höchstens eine Art je Abschnitt |
| Träger | Brutschiff | höchstens zwei je Etappe, nie im Gang |

### 2.4 Kulisse, Gelände, Mechanik

Ein **Thema** ist eine Zeile in `SP.ENDLOS.themen`: Herkunftsmission, Farbe, Leitgegner, Geländevorlage, Mechanik.

| Thema | Leitgegner | Geländevorlage | Mechanik (sobald gebaut, `SPIELSPASS.md`, `MISSIONEN.md`) |
|---|---|---|---|
| Trümmerfeld | Jäger, Panzer | Meteoriten, dünn | Wrackplatten als Deckung |
| Ionen-Nebel | Querläufer, Schütze | keines | kühlende Wolken |
| Zitadelle | Spalter, Schütze | Waffenplattform | Generator schaltet Geschütze ab |
| Minengürtel | Minenleger, Bollwerk | Meteoriten, dicht | Minen als Kettenreaktion |
| Schwarmträger | Brutschiff, Stachel | Gang | Bruttore |
| Schlund | Stachel, Bollwerk | Meteoriten und Plattform | Sog |
| Missionen 7–10 | nach `MISSIONEN.md` | Spiegel, Sturm, Überholer, Schotts | dieselben |

- Es kommen nur Themen und Bosse vor, deren Mission **abgeschlossen** ist, also mindestens drei. Nichts wird vorweggenommen, und jede neue Mission bereichert den Modus.
- Ein Gegnertyp darf frühestens auftreten, wenn G ≥ Mission seines ersten Auftritts − 1. Fehlt deshalb ein Leitgegner, vertritt ihn der Jäger. Ein Boss kommt frühestens, wenn G ≥ seine Mission − 2.
- Höchstens eine Geländeart je Etappe. Im Gang nur Wellen in Spalte 0,5 mit den Typen, die dort heute vorkommen; kein Zwischengegner im Gang oder an Plattformen.
- Geländedaten sind Kopien vorhandener Einträge; geändert werden nur Startzeit und spiegelverkehrte Seite. Neue Wandverläufe würfelt niemand aus.

### 2.5 Gegen Wiederholung

| Regel | Umsetzung |
|---|---|
| Karte A und B haben nie dasselbe Thema | Ziehen ohne Zurücklegen |
| Das zuletzt geflogene Thema wird nicht angeboten, solange mindestens drei verfügbar sind | `weg` merkt die letzten vier Wahlen |
| Derselbe Boss nicht in zwei Sektoren nacheinander, derselbe Zwischengegner nicht zweimal nacheinander | dito, eigene Liste der letzten zwei |
| Dieselbe Wellenkarte höchstens einmal je Etappe und nicht im selben Abschnitt der Vorgängeretappe | Wellennummern in `weg` |
| Zwei Gänge nie nacheinander | Thema zählt, sonst nächste Geländevorlage |
| Ein wiederkehrender Boss ist nicht derselbe Kampf | er trägt je Sektor eine andere Waffe (3.3); ab dem zweiten Treffen im Lauf beginnen seine Phasen früher (Schwellen +15 Prozentpunkte) |

Geht keine Zuordnung auf, werden die Regeln von unten nach oben gelockert. Der Generator liefert immer einen gültigen Plan, notfalls nach 20 Versuchen
eine feste Ersatzetappe.

---

## 3. Steigerung

### 3.1 Gefahr

| Art | Etappe 1 | Zuwachs je Etappe |
|---|---|---|
| Mit meinem Schiff | C − 0,5 | 0,25 bis Etappe 9, dann 0,35 bis Etappe 17, dann 0,5 |
| Von null | 1 | 0,35 bis Etappe 11, dann 0,45 bis Etappe 21, dann 0,6 |

Die gefährliche Karte (Abschnitt 4) rechnet nur für diese Etappe mit G + 0,35.

| Etappe, von null | 1 | 5 | 8 | 10 | 15 | 20 | 25 |
|---|---|---|---|---|---|---|---|
| G | 1,0 | 2,4 | 3,45 | 4,15 | 6,3 | 8,55 | 11,4 |

### 3.2 Was wächst

Zwischen ganzen Werten wird bei Leben geometrisch, sonst linear gerechnet.

| G | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | darüber je +1 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Leben normaler Gegner × | 1 | 1,4 | 1,7 | 3 | 4 | 4,2 | 5 | 7 | 10 | 14 | +1,4 |
| Schaden × | 1,3 | 3,3 | 3,3 | 4,2 | 4,4 | 5,6 | 10 | 12,4 | 13 | 18 | +0,8 |
| Boss-Leben (Tausend) | 3,0 | 4,4 | 6,2 | 8,4 | 12 | 17,6 | 23,2 | 31,2 | 41,6 | 56 | +2,8 |

| Hebel | Formel | Obergrenze |
|---|---|---|
| Dichte der Wellen (Budget) | 12 + 4 × (G − 1) | 34 je Sekunde, ab G 6,5; darüber wächst sie über die Schwärme (3.7) |
| Tempo der Gegner | × (1 + 0,02 × (G − 1)) auf `ENEMY_SPEED` | ×1,2 |
| Tempo der Geschosse | `shot` = 1 + 0,08 × (G − 1) auf `ENEMY_SHOT_SPEED` | ×1,6; kein Geschoss schneller als 340 px/s |
| Schussabstand | ÷ (1 + 0,03 × (G − 1)) | ÷1,3; Vorwarnzeiten bleiben immer gleich |
| Anteil Elitegegner (`SPIELSPASS.md`) | nach der Etappe (3.7): 4 / 8 / 12 / 16 % ab Etappe 6 / 10 / 20 / 30 | mindestens 4 s Abstand; nur der erste je Etappe lässt seine Waffe so sicher fallen wie in der Kampagne |
| Waffenträger je Etappe | 1, ab G 4 2, ab G 7 3 | 3 und der Abschluss |
| Verschärfungen (3.4) | nach der Etappe: ab 11 eine, ab 21 zwei, ab 31 drei je Sektor | 3 |

Stand nach END-8. Leben und Schaden sind die Spalten der Kampagne vom 24.12.2026 (Schaden geglättet, damit er nie fällt); ändern sie sich dort, werden sie hier nachgezogen.
Auf alle drei Zeilen kommt der Faktor der Veredelung (10.3). Die Boss-Leben zielen auf 30–45 s (2.2). Seit dem 25.12.2026 sind sie
ein Fünftel niedriger als zuvor, dafür läuft die Uhr eines Bosses im Endlosmodus 1,2-mal so schnell (`SP.ENDLOS.boss.hast`): Er bewegt sich, kündigt an und greift dichter an, seine
Geschosse fliegen wie sonst. Mit zur Kampagne passender Ausrüstung dauern die Kämpfe 27 bis 54 s, mit deutlich schwächerer 54 bis 75 s (`BALANCE.md` 34).
### 3.3 Waffen in Gegnerhand

Vorgabe des Auftraggebers: Gegner benutzen Waffen, die auch der Spieler hat, und lassen genau diese fallen, auch in niedrigerer Stufe.

- Waffenstufe des Trägers = häufigste Stufe der Zeile round(G) in `SP.WEAPON_DROP.lvl`, höchstens 9.
- Die Stufe zeigt sich am **Muster**, nicht nur am Schaden: 1–3 einfach, 4–6 verdoppelt, 7–9 mit Zusatzwirkung.
- Er lässt seine Waffe **sicher** fallen: 20 % gleiche Stufe, 50 % eine, 30 % zwei darunter, mindestens Stufe 1.
- Bei `schiff` ist die Stufe von Drops auf die Zeile von Mission C + 1 begrenzt; der Rest ist nur Gefahr, kein Vorgriff.
- Welche Gegner welche Waffe tragen und wie sie damit schießen, legt das Gegnerdesign fest. Der Generator braucht nur `traeger: { typ, waffe, lvl }`. Bis dahin fällt
  am Etappenende stattdessen ein sicherer Waffen-Drop.

### 3.4 Verschärfungen

Mit den Etappen wechselt das Spiel seine Regeln, nicht nur seine Zahlen. Eine Verschärfung gilt für einen Sektor und steht mit einem Satz auf jeder Karte. Die Reihenfolge ist je Lauf gemischt;
jeder Sektor nimmt die nächsten. Gebaut (`SP.ENDLOS.verschaerfungen`, eine Zeile je Verschärfung):

| Name | Wirkung | entfällt |
|---|---|---|
| Rückenwind (Tailwind) | Gegner sind 15 % schneller, das Gelände nicht | – |
| Splitterhülle (Shard Shells) | jeder fünfte Gegner aus den Wellen zerfällt in zwei Scherben | – |
| Heiße Front (Hot Front) | Waffen kühlen 20 % langsamer, dafür führt jeder Abschuss etwas Hitze ab | – |
| Schildwall (Shield Wall) | zwei Bollwerke führen die letzte Welle an | im Gang; solange Bollwerke noch nicht vorkommen |
| Jagdstaffel (Hunter Wing) | mitten in der Etappe kreuzen vier Querläufer | im Gang |

### 3.5 Grenzen für Handy und Lesbarkeit

| Größe | Grenze | Wirkung an der Grenze |
|---|---|---|
| lebende Gegner ohne Minen, Scherben und Schwarm | 24, mit Bedrohung bis 32 | die Wellenuhr wartet, nichts entfällt |
| Schwarmgegner (3.7) | 14 / 28 / 40 / 50 ab Etappe 6 / 10 / 20 / 30, mit Bedrohung bis 54 | der nächste Schwarm wird kleiner oder fällt aus |
| Kettenknalle (3.7) | 6 bis 20 je Sekunde, 24 wartend | weitere Abschüsse platzen gewöhnlich |
| Minen und Scherben | 14 | Leger und Brut setzen aus |
| Gegnergeschosse | 90, ab Etappe 10 / 20 / 30: 100 / 120 / 140, mit Bedrohung bis 150 | normale Gegner verschieben den Schuss, Abschlussgegner nie |
| gleichzeitige Angriffsarten | 3, mit Boss 2 | prüft der Generator |
| freie Bahn | mindestens 70 px, Vorwarnung mindestens 0,55 s | wie `MISSIONEN.md` 3.2 |
| Meteoriten | 10 | Abstand der Brocken wächst |

Rechenzeit: Die schwerste erzeugte Etappe darf höchstens 15 % mehr je Bild kosten als Mission 3, die dichteste der Kampagne.

**Was die Dichte bremste** (Bot-Flüge vom 25.12.2026, Aegis, C = 10: 176 Abschüsse in Etappe 9, 103 in 19, 100 in 29): Das Budget der Wellen endet bei G 6,5, danach wuchsen nur Leben, Schaden und Tempo. Deshalb kommt ab Etappe 6 das Gewitter dazu (3.7).

### 3.6 Zielwerte

Ein Lauf hat kein Ziel, an dem er enden soll. Gemessen wird, wie oft man an einer Etappe scheitert, bis es reicht:

| | schwach | gut |
|---|---|---|
| Wiederholungen je Etappe, Etappe 1–10 | 0–2 | 0–0,5 |
| Wiederholungen je Etappe, ab Etappe 11 | 1–3 | 0–1,5 |
| längste Serie an einer Etappe | höchstens 6 | höchstens 3 |

Bis Etappe 10 dauert ein Lauf rund 12 min reine Flugzeit, bis Etappe 30 mit Wiederholungen etwa eine Stunde.

---

### 3.7 Gewitter

Vorgabe: Am Ende soll es „ein krasses Effektgewitter" werden. Ab Etappe 6 wird es mit jeder Etappe voller, mit deutlichen Sprüngen bei 10, 20 und 30. Etappe 1 bis 5 bleiben unberührt.
**Kampagne abgeschlossen (C = 10), eigenes Schiff:** Es gilt schon die Stufe von sechs Etappen weiter (`veteran`): Schwärme ab Etappe 1, die Stufe von 10 / 20 / 30 ab Etappe 4 / 14 / 24. Die Verschärfungen bleiben bei ihren Etappen.
Viele schwache Gegner, die in Mengen platzen, statt weniger zäher. Zahlen in `SP.ENDLOS.sturm`, Programm in `js/game/sturm.js`.

| ab Etappe | Schwarm | alle | im Bild | Elite | letzte Schüsse | Verschärfungen |
|---|---|---|---|---|---|---|
| 6 | 5 +0,5 je Etappe | 5 s | 14 | 4 % | – | – |
| 10 | 13 +0,4 | 3,8 s | 28 | 8 % | 25 % der Abschüsse je 1 Geschoss | 1 (ab 11) |
| 20 | 20 +0,4 | 3,4 s | 40 | 12 % | 40 % je 2 | 2 (ab 21) |
| 30 | 26 +0,2, höchstens 34 | 2,9 s | 50 | 16 % | 50 % je 3 | 3 (ab 31) |

- **Mehr Treffer, dafür leichtere:** Jeder Treffer am Schiff kostet ab Etappe 6 / 10 / 20 / 30 noch 95 / 85 / 75 / 70 % und höchstens 90 / 75 / 60 / 50 % dessen, was er sonst dürfte. So bleibt das Gedränge zu
  überstehen. Die Werte der Gegner aus 3.2 und 10.3 bleiben unangetastet.
- **Schwärme** fliegen neben den Wellen des Plans und während des ganzen Bosskampfs, in fünf Formationen, jede mit einer freien Bahn von 80 px. Schwarmgegner haben 30 % des Lebens ihres Typs,
  sind kleiner und halten die Wellenuhr nicht auf. Ein Zusammenstoß kostet so viel wie ein Geschoss, nicht den ganzen Schild, und nie einen Flügelmann.
- **Lohn:** 20 % der Münzen einer Etappe liegen bei den Schwärmen, in höchstens rund 25 Stücken. Die Summe der Etappe bleibt gleich.
- **Letzter Schuss:** Ein Teil der Abgeschossenen gibt langsame Schüsse grob in Richtung Schiff ab, nie aus der Nähe und von höchstens 4 / 6 / 8 Abgeschossenen je Sekunde. So wachsen die Geschosse mit den eigenen Abschüssen.
- **Kettenknall:** Die Veredelung einer Waffe entscheidet, wie ihre Abschüsse platzen; das Waffenblatt nennt die nächste Schwelle. Er wirkt erst ab Etappe 6.

| Veredelung ab | +3 | +8 | +16 | +28 | +45 |
|---|---|---|---|---|---|
| Radius (px) | 44 | 54 | 64 | 74 | 86 |
| Glieder der Kette | 1 | 2 | 3 | 4 | 5 |
| Blitze zu weiteren Gegnern | 0 | 1 | 2 | 3 | 4 |
| dazu | – | weißer Kernring | Nachglühen, Nachbarn brennen | Entladung nach 45 Abschüssen | Entladung nach 32 |

  Schwarmgegner im Radius platzen immer, andere verlieren 20 % vom Leben des Abgeschossenen. Jeder Knall kostet den Boss 0,2 % seines Lebens, eine Entladung 2 %: Schwärme zu zerlegen verkürzt den Bosskampf.
  Die Entladung zerreißt den ganzen Schwarm im Bild. Ihr Bildblitz folgt dem Schalter gegen Blitze; bei „Bewegung reduzieren" bleibt von ihr ein dünner Ring.
- **Lesbarkeit:** Schiff und Gegnergeschosse liegen in der Zeichenreihenfolge über allen Effekten. Dicht beieinander liegende Knalle zeigen nur noch Ringe, damit nichts weiß ausbrennt.

Gemessen am 25.12.2026 mit dem Bot (Aegis, C = 10, Referenz-Veredelung, unverwundbar, ein Startwert); vorher → nachher:

| Etappe | 5 | 10 | 11 | 20 | 21 | 30 | 31 |
|---|---|---|---|---|---|---|---|
| Abschüsse | 93 → 93 | 64 → 395 | 116 → 289 | 68 → 585 | 103 → 357 | 97 → 744 | 81 → 508 |
| Abschüsse je Sekunde | 0,8 → 0,8 | 0,5 → 3,6 | 1,8 → 4,6 | 0,6 → 5,4 | 1,5 → 5,6 | 0,8 → 8,8 | 1,5 → 9,2 |
| Gegnergeschosse, höchstens | 51 → 51 | 16 → 19 | 22 → 27 | 51 → 64 | 23 → 41 | 16 → 71 | 18 → 65 |
| Bosskampf (s) | 84 → 84 | 93 → 78 | – | 88 → 72 | – | 97 → 53 | – |

Corsair, C = 3: 19 → 351 Abschüsse in Etappe 10, 15 → 490 in 20, höchstens 2 → 584 in 30.

Bildzeit (Edge ohne Grafikkarte, 378 × 654, 1500 Bilder, Mittel in ms; die Läufe schwanken um rund 3 ms): Etappe 5: 8 → 9, Etappe 10: 10 → 11, Etappe 20: 10 → 11, Etappe 30: 7 → 14. Die
Partikelgrenze wurde nachher nie erreicht. Auf einem echten Handy ist es noch zu prüfen (9.4).

### 3.8 Bedrohung

Anlass (27.12.2026): Mit stark veredelter Ausrüstung starb in Etappe 22 jeder Gegner, bevor er schoss. Die Gefahr G wächst mit der Etappe, nicht mit dem Können. Die **Bedrohung** (`l.bed`, „Threat") gleicht das aus.
Sie misst die Leistung, nie die Ausrüstung: Aufwerten macht jede Stufe leichter und bringt danach die nächste. Zahlen in `SP.ENDLOS.bedrohung`, Programm `SP.endlosBed` in `js/model/endlosplan.js`.

| Ergebnis der Etappe | Bedrohung |
|---|---|
| beim ersten Versuch geschafft, Hülle + Schild nie unter 55 % | +1 |
| knapp oder erst nach einer Niederlage geschafft | gleich |
| Niederlage | −1, nie unter 0 |

- **Von null** beginnt bei 0 und steigt frühestens nach Etappe 6. Bei 0 ist alles wie zuvor, auch das Zielen.
- **Laufender Lauf ohne den Wert:** eine Stufe je drei Etappen seiner Serie, höchstens 10. Serie = Etappen / (Niederlagen + 1); 14 ohne Niederlage ergeben 4, 21 ergeben 7.
- Gewürfelt wird die Etappe ohne die Bedrohung. Nach einer Niederlage kommt deshalb dieselbe Etappe, nur leichter.

| je Stufe | Wirkung | Grenze |
|---|---|---|
| Leben der Gegner | ×1,4 | – |
| Leben des Bosses | ×1,06, sonst würde er zum Schwamm. Kronos hat im Endlosmodus 65 % davon, weil Rücklauf und Heilung den Kampf verlängern | – |
| Schaden | +8 % | ×2,4 |
| Gegner je Welle in derselben Zeit (ohne Träger und Stützen) | +15 % | ×2,5 |
| Gegner je Schwarm / Folge der Schwärme | +10 % / +6 % | ×1,8 / ×1,6 |
| Tempo / Schussfolge | +1,5 % / +5 % | ×1,2 / ×1,6 |
| Elite | +1,5 Prozentpunkte, Abstand −0,25 s | 35 %, 1,5 s |
| Kettenknall nimmt einem Schwarmgegner | ab Stufe 1 nur noch 92 % seines Lebens, je Stufe 8 Punkte weniger | 30 % |
| Credits | +10 % | ×4 |

**Zu sehen:** Station „Threat 7 more and tougher enemies · +70% credits", nach dem Flug, warum sie stieg, blieb oder sank; Ansage, Kopfzeile und Pause nennen sie ab Stufe 1. Bestwert `bed` je Art.
Dev: `?endlos=schiff:22:5:sim&bed=7`.

### 3.9 Zielen

Gilt mit eigenem Schiff immer, von null ab Bedrohung 1 (`endlos.scharf`). Zahlen in `SP.ENDLOS.ziel`.

- 92 % der sonst senkrechten Schüsse gehen aufs Schiff. Die Hälfte der Gegner hält voll vor, die andere zielt dorthin, wo es ist: Wer steht, wird getroffen; wer ausweicht, muss die Richtung wechseln. Flächenmuster bleiben.
- Drohnen und Splitter schießen, die übrigen Typen ohne Schuss (Kamikaze, Stinger, Coupler, Leger, Träger) bleiben, wie sie sind.
- Der erste Schuss kommt nach 15 bis 55 % des Schussabstands, sonst sterben die Gegner vorher. Schwarmgegner schießen halb so oft.
- Letzter Schuss (3.7): Der erste geht genau aufs Schiff, die weiteren im Fächer daneben. Vorher ging ein Paar links und rechts vorbei.

### 3.10 Treffer

- Nach einem Treffer schützt das Schiff 0,35 s. Trifft darin ein **stärkerer**, zählt der Unterschied. Zusammen kosten sie nie mehr als der stärkste allein, die Obergrenze je Treffer bleibt, der Schutz wird nicht länger. Schwächere verpuffen, Fähigkeiten und Berührungsschutz halten alles ab. Gilt wie 3.9.
- Jeder Treffer, der etwas kostet, zeigt im Endlosmodus seine Zahl am Schiff: blau vom Schild, rot auch von der Hülle.

**Gemessen am 27.12.2026** (Juggernaut mit stark veredelter Ausrüstung, Pilot 2, sterblich, ab Etappe 22 mit Bedrohung 7; vorher ein Startwert mit 5 Etappen, nachher drei mit je 5):

| | vorher | nachher |
|---|---|---|
| tiefster Stand von Hülle + Schild je Etappe | 82 bis 94 % | 75, 60, zerstört, 35, 65 · 60, 54, 25, 87, 27 · 81, 44, 54, 67, 16 % |
| Niederlagen | 0 von 5 | 1 von 15, im zweiten Versuch geschafft; ab Etappe 27 mit Bedrohung 9 bis 10: 2 von 4 Flügen |
| Gegner zugleich im Bild, Mittel / höchstens | 0,4 bis 1,5 / 5 bis 10 | 9 bis 40 / 50 bis 87 |
| Zeit im Bild, gewöhnliche Gegner (Mittel) | 0,2 bis 0,9 s | 0,9 bis 4 s |
| Bosskampf | 28 s | 29 bis 39 s, Kronos 40 s |
| stehendes Schiff: erster Treffer / danach alle | 20 s / 6 bis 8 s | 4 bis 5 s / 0,8 s |

Bildzeit (Edge ohne Grafikkarte, 378 × 676, 1200 Bilder, unverwundbar, Etappe 24): 18 ms ohne Bedrohung → 25 ms bei Stufe 9 mit 66 Gegnern im Bild, davon 2 ms Rechnung. Das liegt über dem Ziel aus 3.5; auf einem echten Handy ist es noch zu prüfen.

---

## 4. Abwechslung und Entscheidungen

Nach jeder Etappe liegen **zwei Karten** aus. Ausnahme ist nur Etappe 1.

| | Karte A „Kurs halten" | Karte B „Umweg" |
|---|---|---|
| Gefahr | G | G + 0,35, dazu ein sichtbarer Nachteil: Gelände, ein Waffenträger mehr oder doppelte Elite |
| Credits | ×1 | ×1,3 |
| Beute | ein Schwerpunkt | derselbe Wert wie A **und** ein zweiter Schwerpunkt |

| Schwerpunkt | Inhalt, sicher bei geschaffter Etappe |
|---|---|
| Waffe | der Träger mit der abgebildeten Waffe lässt sie fallen |
| Zwilling | zwei gleiche Waffen gleicher Stufe, fertig zum Verschmelzen |
| Aufrüstung | drei Waffen-Upgrades, Art sichtbar |
| Ausbau | sechs kleine Upgrades in der Etappe; ist das Schiff voll, wird daraus „Aufrüstung" |
| Bauplan | ein unbekanntes Rezept, höchstens eines je Sektor |

- Jede Karte zeigt Thema, Gefahr, Gelände, Abschluss und Beute **vor** der Wahl. Es gibt keine verdeckten Strafen.
- In Platz 5 stehen zwei verschiedene **Bosse** mit ihrer Waffe zur Wahl. So kann man auf eine Waffe hin spielen.
- Eine der beiden Beuten hilft dem aktuellen Schiff erkennbar: Passt eine Waffe zu einem Rezept oder zu einem Exemplar im Lager, zeigt die Station das Zeichen „passt". Der Plan selbst bleibt vom Lager unabhängig (2.1).
- Schatzträger und Ereignisse aus `SPIELSPASS.md`: ein Schatzträger je **Sektor**, in Platz 1 oder 2.

**Tiefer einsteigen:** Wer bei `schiff` mindestens elf Etappen geschafft hat, darf den Lauf an einem Sektoranfang bis fünf Etappen unter seinem Bestwert beginnen. Übersprungenes bringt nichts ein.
Starke Spieler fliegen sonst Minuten durch leere Etappen.

---

## 5. Wirtschaft

### 5.1 Einnahmen je Etappe

| | Mit meinem Schiff | Von null |
|---|---|---|
| Grundbetrag | 0,30 × W(min(G, C + 1)) | 0,60 × W(G) |
| mal Anteil des Platzes | ×0,8 / 0,8 / 1,1 / 0,8 / 1,5 | ebenso |
| mal Karte B | ×1,3 | ×1,3 |
| Aufteilung | 60 % Münzen, 15 % Abschluss, 25 % Etappenprämie; Boss-Etappe 45 / 30 / 25 | ebenso |
| Kasse | Kampagne | Laufkasse |
| Zulage (5.5) | Veredelungskasse | Laufkasse |

`creditMul` der Etappe = Münzanteil ÷ (Summe der Grund-Credits des Plans × 0,9 Sammelquote). Die Einnahme hängt also nicht daran, welche Wellen gezogen wurden.
Nachwuchs zählt wie heute fast nichts.

### 5.2 Mit meinem Schiff: lohnt, hebelt nichts aus

| Weg | je Flugminute |
|---|---|
| neue Mission, guter Spieler (1,25 W(C + 1) in 2,5 min) | 0,82 W(C) |
| **Endlos, Karte A** | **0,17–0,37 W(C)** |
| gewonnene Mission wiederholen (`WIRTSCHAFT.md` 1.3) | 0,20 W(C) |

- Ein schwacher Lauf über sechs Etappen bringt rund 1,9 W(C), ein guter über 14 rund 5,7 W(C). Für C = 3 sind das 105 000 und 313 000, für C = 6 472 000 und 1,4 Mio (ohne Karte B).
- Eine neue Mission bringt je Minute mehr als das Doppelte von Karte A, auch mit lauter Umwegen (Karte B, höchstens 0,48) noch das 1,7-Fache, und schaltet Besseres frei. Endlos schlägt dafür das Wiederholen; wer in der Kampagne feststeckt, hat hier den angenehmeren Weg.
- Sperren gegen Vorgriff: Einnahmen in Credits und Drop-Stufen enden bei Mission C + 1; Erstboni und Missionsfortschritt gibt es nicht. Was ein weiter Lauf darüber hinaus braucht, kommt in die Veredelungskasse (5.5).
- Eine Etappe absichtlich zu verlieren bringt höchstens 60 % ihrer Credits; Weiterfliegen und Missionen bringen je Minute mehr.
- Das Ziel „1–2 Stunden Kampagne" bleibt, weil niemand den Modus braucht. END-7 prüft, dass ein guter Lauf bei C = 3 Mission 5 und 6 nicht entwertet.

### 5.3 Von null: schneller Aufbau

| nach Etappe | 1 | 3 | 5 | 8 | 10 | 15 | 20 |
|---|---|---|---|---|---|---|---|
| eingenommen (Tausend, ohne Karte B) | 10 | 40 | 92 | 188 | 314 | 923 | 2 800 |
| damit erreichbar | drei Waffen und Attribute | Superwaffe, Upgrades | Phantom und zwei Fusionen | Corsair | Corsair voll bestückt | Aegis | Aegis mit hohen Stufen |

- Waffen-Drops alle 8–12 s statt 10–15 s, kleine Upgrades wie heute alle 4–6 s: Die Vanguard ist nach zwei bis drei Etappen ausgereizt.
- Alle Preise wie in der Kampagne, damit man nichts neu lernen muss. Wo die Kampagne abgeschlossene Missionen zählt, zählt der Lauf geschaffte Etappen ÷ 2, abgerundet: Der Laser gibt es ab der dritten Etappe.

**Was die Kampagne davon hat**

| Ertrag | Höhe | wann gebucht |
|---|---|---|
| Rezepte | jedes entdeckte oder gekaufte | sofort |
| Sold | 0,015 × W(C) je geschaffter Etappe, höchstens 25 Etappen je Lauf | mit der Etappe |
| Andenken | eine Waffe aus dem Lager des Laufs, ab fünf geschafften Etappen; Stufe höchstens die höchste Drop-Stufe von Mission C + 1; eingebaute Upgrades kommen mit | in der Auswertung; Schließen der Seite verschiebt nur die Wahl |

Fünf Etappen samt erstem Meilenstein geben rund 0,18 W(C) und damit weniger als die reine Siegprämie der zuletzt geschafften Mission (0,2 W(C)); der Sold für 25 Etappen 0,38 W(C).
Nur ein sehr langer erster Lauf mit mehreren neuen Meilensteinen kann einmalig mehr bringen als ein Sieg. Der Lauf lohnt sich vor allem wegen Rezepten und Andenken. Umgekehrt fließt nie Geld oder Besitz von der Kampagne in den Lauf.

### 5.4 Meilensteine, je Art einmalig

Bei 5, 10, 15, 20, 25, 30 geschafften Etappen: ein unbekanntes Rezept und 0,1 × W(C) für die Kampagne. Sind alle Rezepte bekannt, 0,12 × W(C). Mit dem tieferen Einstieg
übersprungene Meilensteine zählen, sobald die Etappe darüber geschafft ist.

### 5.5 Zulage und Veredelungskasse

Vorgabe: Nach ein bis drei Wiederholungen soll eine spürbare Aufrüstung drin sein, auch bei Etappe 50. Die Einnahmen aus 5.1 reichen dafür nicht: Mit eigenem Schiff enden sie bei
Mission C + 1, der Preis der Veredelung wächst aber mit dem Quadrat der nötigen Wirkung.

- **Bedarf** einer Etappe = was vier Waffen und vier Geräte an Veredelung kosten, um mit ihren Gegnern gleichzuziehen (dieselben Tabellen und Preise wie in 10.3).
- Eine Etappe soll mindestens 60 % des Zuwachses dieses Bedarfs je Etappe und mindestens 6 % des ganzen Bedarfs bringen, mal Anteil des Platzes. Was die Einnahme aus 5.1 davon nicht deckt, ist die **Zulage**
  (`SP.endlosZulage`, Zahlen in `SP.ENDLOS.zulage`). Am Anfang eines Laufs ist sie 0.
- Der Sieg bringt sie ganz, die Niederlage höchstens zu 90 %, anteilig nach den eingesammelten Münzen oder nach der Flugzeit (70 s = alles), je nachdem, was mehr ist. So kommt auch
  voran, wer noch zu schwach zum Abschießen ist; sofort zu sterben bringt nichts. Unterbrechen bringt keine.
- **Von null** geht sie in die Laufkasse. **Mit eigenem Schiff** geht sie in die **Veredelungskasse** (`save.fonds`): Diese bezahlt nur Veredelungen, und die wirken nur im Endlosmodus. Ein Kauf
  nimmt zuerst aus ihr. Eine Erstattung geht zuerst in sie zurück, bis alles, was aus ihr stammt, wieder darin ist. Aus der Kasse werden also nie Credits, und die Kampagne merkt nichts von ihr.
  Sie überdauert den Lauf und gilt auch im nächsten.
- Die Gegner rechnen weiter ohne Zulage (10.3): Sie macht nur den Spieler stärker.

Gerechnet, Einnahme je geschaffter Etappe im Mittel um die genannte Etappe, in Tausend; dahinter, was drei Niederlagen (je 70 % der Münzen) an Schaden **und** Haltbarkeit bezahlen, wenn das Geld
halb in Waffen und halb in Geräte geht und das Schiff vorher 80 % der Gegnerstärke hat:

| | Etappe 10 | 20 | 30 | 50 |
|---|---|---|---|---|
| Schiff, C = 3, vorher | 27 · +4 % | 27 · +0,2 % | 27 · 0 % | 27 · 0 % |
| Schiff, C = 3, jetzt | 64 · +12 % | 1 790 · +23 % | 2 501 · +6 % | 9 871 · +5 % |
| Schiff, C = 6, vorher | 121 · +6 % | 121 · +0,4 % | 121 · +0,1 % | 121 · 0 % |
| Schiff, C = 6, jetzt | 355 · +22 % | 1 318 · +6 % | 2 809 · +5 % | 10 979 · +5 % |
| Schiff, C = 10, vorher | 793 · +12 % | 1 324 · +4 % | 2 004 · +2 % | 3 364 · +0,6 % |
| Schiff, C = 10, jetzt | 793 · +12 % | 1 852 · +7 % | 4 517 · +5 % | 22 159 · +5 % |
| Von null, vorher | 59 · +18 % | 547 · +25 % | 2 265 · +8 % | 5 528 · +1 % |
| Von null, jetzt | 59 · +18 % | 547 · +25 % | 2 497 · +10 % | 18 664 · +6 % |

Dazu kommt seit dem zweiten Schritt die Verstärkung (5.6): Nach drei Niederlagen sind es auf jeder Etappe zusammen mindestens 20 %.

Gerechnet (ohne Verstärkung) als ganzer Lauf bis Etappe 55 mit einem Spieler, der gleich stark wie die Gegner sein muss: höchstens 1,2 Niederlagen je Etappe im Mittel jedes Zehnerblocks, vorher bei C = 3 ab Etappe 21 über 100 je Etappe.

### 5.6 Verstärkung

Das Geld allein bringt spät im Lauf nur 5 bis 6 % nach drei Niederlagen. Mehr Zulage würde Siege genauso erhöhen und den Spieler dauerhaft davonziehen lassen. Deshalb hebt jede Niederlage an
einer Etappe zusätzlich **Hülle, Schild und Schaden um 5 %**, höchstens 100 % (`SP.ENDLOS.verstaerkung`, `SP.endlosHilfe`). Sie gilt bis zum Sieg über diese Etappe und verfällt dann. Name und Anzeige sind
die der Kampagne („Reinforcement +15%"): in der Station nach der Niederlage und beim Start. Sie bringt nichts, was man behält; absichtliches Sterben lohnt sich also nicht.

**Mehrere Schritte auf einmal:** Unter „Refine +n" stehen „−10", „+10" und „Max" mit dem Preis vor dem Tipp; „−10" nimmt bis zu zehn Schritte zum vollen Preis zurück (erst in die Veredelungskasse); „Max" nennt die Zahl der Schritte, die das Geld aus Veredelungskasse und Credits hergibt.

---

## 6. Spielstand

### 6.1 Aufbau

Ein neuer Abschnitt `endlos` im vorhandenen Spielstand (`SP.savePart`, ARCHITEKTUR 2.11). `v` bleibt 4, kein vorhandenes Feld ändert seine Bedeutung.

```js
endlos: {
  v: 1,
  best: { schiff: { et, gef, pkt, t, n, schiff, slots,
                    ziel: { 10: { t, w }, 20: … },   // kürzeste Flugzeit und wenigste Wiederholungen bis dorthin
                    bed, rein, trotz }, neu: { … } },     // weiteste Etappe ohne Niederlage; meiste Niederlagen an einer dann geschafften
  meil: { schiff: 0, neu: 0 },          // höchster schon bezahlter Meilenstein
  lauf: { schiff: null, neu: {          // null = kein offener Lauf
    id, seed, c, nr,                    // nr = nächste Etappe
    wahl: null,                         // 0 | 1 = gewählte Karte
    weg: [ … ],                         // letzte Wahlen für 2.5, höchstens 8 Einträge
    paid: 0, tf: 0,                     // aus dieser Etappe schon gutgeschriebene Münzen, Flugzeit des laufenden Versuchs
    bed: 0,                             // Bedrohung (3.8); fehlt sie, folgt sie der Serie des Laufs
    hier: 0, teil: true, pod: 1650,     // Niederlagen an der anstehenden Etappe; nur bei alten Läufen: ohne Bestzeiten, Gutschrift der Kapsel
    zu: false,                          // true = beendet, Andenken noch offen
    sum: { cr, kills, pkt, t, tode, zul, bosse, funde … },
    stand: { … }                        // nur neu: vollständiger eigener Stand (credits, ships, inv, slots, ups, wing, offer …)
  } }
}
fonds: { f, z }                         // Veredelungskasse (5.5): verfügbar, in Veredelungen gebunden; fehlt, wenn beides 0 ist
```

**Warum ein Speichereintrag statt eines zweiten Schlüssels:** Etappe, Sold, Bestwert und Kasse werden mit *einem* `setItem` geschrieben. Es gibt keinen Zustand, in dem nur die Hälfte
gebucht ist. Export und Import nehmen den Lauf von selbst mit.

### 6.2 Trennung der Kassen und Lager

- `SP.root` ist immer der Kampagnenstand. `SP.save` ist der **aktive** Stand: normalerweise dasselbe Objekt, während eines Laufs von null dessen `stand`. Werkstatt, Händler, Hangar und Engine lesen weiter
  `SP.save` und brauchen keine Fallunterscheidung.
- Nur `SP.act.endlosBetreten(art)` und `SP.act.endlosVerlassen()` schalten um. Menü, Kampagne, Spielstand-Ansicht, Import und Zurücksetzen verlangen `SP.save === SP.root` und schalten sonst zuerst zurück.
- `SP.persist` und `SP.exportSave` schreiben immer `SP.root`.
- Genau vier Vorgänge schreiben während eines Laufs von null in `SP.root`: Rezept gelernt, Etappe gebucht (Sold, Bestwert, Meilenstein), Andenken übernommen, Einstellungen (Ton, Bloom, Entwicklermodus). Sie stehen alle in `js/model/endlos.js`; Einstellungen gehen in beide Stände.
- Läuft ein Kampagnen-Einsatz zwischen zwei Etappen, ist `schiff` gesperrt („Erst den Einsatz in Mission 4 beenden"). Sonst wäre der Händler des Endlosmodus ein Umweg um die Kaufsperre. `neu` ist immer erlaubt.

### 6.3 Schutz vor Verlust und Doppelbuchung

| Gefahr | Schutz |
|---|---|
| Seite schließt im Flug | Credits alle 5 s und bei `pagehide` (wie heute `bank`); Funde sofort |
| Etappe doppelt gebucht | `SP.act.endlosEtappe({ id, nr, … })` bucht nur, wenn id und nr zum Laufstand passen, und erhöht nr im selben Schritt |
| Laufstand beschädigt | nur der Lauf entfällt; sein Rohtext wird unter dem Schlüssel mit Endung `-defekt-lauf` aufgehoben, die Kampagne lädt unverändert |
| Unbekannte Waffe oder unbekanntes Schiff im Lauf | dieselbe Umrechnung wie beim Hauptstand |
| Neuer Lauf überschreibt offenen | Rückfrage; der alte wird erst ausgewertet, der Ertrag bleibt |
| Import ersetzt offenen Lauf | Hinweis „Etappe 7 von null geht dabei verloren" mit Knopf zum vorherigen Export |
| Alter Stand ohne `endlos` | Vorgabewerte; ist Mission 3 abgeschlossen, ist der Modus sofort offen |

Dafür muss `normalize` in `js/model/save.js` einen Stand **zurückgeben** können, ohne `SP.save` zu setzen. Das ist der einzige Umbau am Bestand und gehört in END-1.

---

## 7. Oberfläche am Handy

Entworfen für 390 × 844, alles Wichtige in der unteren Hälfte, Knöpfe mindestens 48 px hoch.

**Hauptmenü:** Knopf „Endlos" direkt unter „Kampagne". Vor Mission 3 gesperrt mit „nach Mission 3". Ruht ein Lauf, steht darunter „Lauf fortsetzen · Etappe 7".

**Wahl der Art:** zwei große Karten untereinander, ohne Rollen sichtbar.

```
┌ ‹ Menü        ENDLOS ┐   ┌ ETAPPE 6 GESCHAFFT ───┐   ┌ LAUF BEENDET ─────────┐
│ MIT MEINEM SCHIFF     │   │ VON NULL  ◈ 48 200    │   │ Etappe 9  · Gefahr 3  │
│ [Corsair]  Gefahr 5   │   │ Sektor 2  ●○○○○       │   │ NEUER BESTWERT (7)    │
│ Alles bleibt für immer│   │ Funde: ▣ ▣ ▲ +3       │   │ Punkte 41 200 · 13 min│
│ Bestwert: Etappe 12   │   ├───────────┬───────────┤   │ DAS BLEIBT DIR        │
│ [ Fortsetzen: Et. 7 ] │   │ Nebel     │ Minen  !! │   │ Sold ◈ 29 200         │
│ Neuer Lauf            │   │ Gefahr 3  │ Gefahr 3+ │   │ 2 Rezepte             │
│───────────────────────│   │ keines    │ Meteoriten│   │ Andenken wählen:      │
│ VON NULL              │   │ ▣ Laser 2 │ ▣▣ Zwill. │   │ ▣  ▣  ▣  ▣            │
│ Startschiff, Blase,   │   │ ◈ ×1      │ ◈ ×1,3    │   │ noch 1 bis Meilenst.10│
│ eigene Kasse. Rezepte │   ├───────────┴───────────┤   │ [ Noch ein Lauf ]     │
│ und Sold bleiben dir. │   │ [ Werkstatt (3 neu) ] │   │ Hauptmenü · Werkstatt │
│ [ Los ]               │   │ [        LOS        ] │   └───────────────────────┘
└───────────────────────┘   │ Unterbrechen · Beenden│
                            └───────────────────────┘
```

- **Zwischenstation:** Karte antippen wählt, „Los" startet. Karte A ist vorgewählt. Die Gefahr steht als Zahl und als Zeichen, nie nur als Farbe. Statt der Skizzenzeichen dienen eigene Icons.
- **Werkstatt im Lauf:** Kopfleiste „‹ Station" statt „‹ Menü". Bei `neu` tragen Kopfleiste und Credits eine eigene Farbe und das Wort **„Laufkasse"**. Damit ist jederzeit klar, welches Geld man ausgibt.
- **Nach einer Niederlage:** dieselbe Station: Schiff, Ausbau und Credits sind sicher, dazu was dieser Versuch brachte und für wie viele Veredelungen es reicht. Der große Knopf heißt „Noch einmal: Etappe 7".
- **An Etappe 10, 20, 30 …:** Karte mit Flugzeit und Wiederholungen neben dem eigenen Besten (1.5).
- **Mit eigenem Schiff** steht im Kopf unter den Credits die Veredelungskasse, sobald etwas darin ist.
- **Im Flug:** oben klein „Etappe 7 · Gefahr 3", ab Bedrohung 1 auch sie. Sonst unverändert.
- **Pause:** Weiter · Unterbrechen · Lauf beenden (Rückfrage).
- **PC und Tablet:** dieselben Blöcke, bei der Wahl der Art und auf der Station nebeneinander, höchstens 720 px breit.

---

## 8. Aufgaben

Regeln nach `ARCHITEKTUR.md` 5.4–5.7. Vorher fertig: **E1–E4** aus `MISSIONEN.md` 5, U1–U3. Technisch nötig sind davon nur E1 und E2; das ist der Ausweg, falls der
Modus vorgezogen werden soll. Alle Aufgaben laufen nacheinander, außer END-1 und END-2, die nebeneinander laufen können. Standardprüfung gilt immer; keine Aufgabe ändert den Verlauf der Kampagne (`soll.txt` ohne `ABWEICHUNG`).

| Aufgabe | Ergebnis | Sperrliste | Berührungspunkte | nach |
|---|---|---|---|---|
| **END-1** Laufstand | Lauf beginnen, buchen, unterbrechen, beenden für beide Arten, ohne Oberfläche | `js/model/save.js`, neu `js/model/endlos.js`, neu `js/tests/endlos.js` | Skriptzeilen; je eine Zeile in `SP.learn`, `SP.completedCount`, den Einstellungen in `actions.js` | E4 |
| **END-2** Generator | gültige Etappen für beide Karten und beliebige Nummern als Level-Objekt wie in `levels.js` | neu `js/data/endlos.js`, neu `js/model/endlosplan.js`, neu `js/tests/endlosplan.js` | `SP.withRng` in `js/core.js`; Skriptzeilen | E2 |
| **END-3** Ablauf „Mit meinem Schiff" | **erste spielbare Fassung** (8.1) | `js/game/core.js`, `bosses.js`, `enemies.js` (Obergrenzen, `shot`), neu `js/ui/endlos.js`, `js/ui/shell.js`, Menü in `index.html`, neuer CSS-Abschnitt | je eine Zeile in `combat.js` (Drop-Zeile der Etappe), `hud.js` | END-1, END-2 |
| **END-4** Von null | zweite Art mit Laufkasse, Sold, Rezepten, Andenken | `js/ui/endlos.js`, `js/ui/shell.js`, `js/model/endlos.js` | Kopfzeile der Werkstatt | END-3 |
| **END-5** Wahl und Beute | zwei Karten, sechs Schwerpunkte, Boss-Wahl, Meilensteine, tiefer Einstieg | `js/data/endlos.js`, `js/model/endlosplan.js`, `endlos.js`, `js/ui/endlos.js` | eine Zeile in `drops.js` bzw. `combat.js` | END-4 |
| **END-6** Vielfalt | Zwischengegner, Gruppen, Elite, Waffenträger, Missionsmechaniken, Verschärfungen | `js/data/endlos.js`, `js/model/endlosplan.js`, `js/game/enemies.js` | je Verschärfung eine Zeile | END-5, GEGNER G1, G4, G5, Gegnerwaffen; Mechaniken nach Fertigstellung |
| **END-8** Veredelung | endlose Aufwertung und mitwachsende Gegner (Abschnitt 10) | `js/model/catalog.js`, `inventory.js`, `items.js`, `stats.js`, `actions.js`, `endlosplan.js`, `js/data/endlos.js`, Werkstattblätter | – | END-2, neben END-3 |
| **END-7** Messen (Balancing) | `m=endlos` in der Messseite; Werte aus 3 und 5 geeicht | `tools/balance/bal.js`, Zahlen in `js/data/endlos.js`, `BALANCE.md` | – | einmal nach END-4, einmal nach END-6 |

END-6 darf in Teilen kommen: Jeder Teil ergänzt Zeilen in `SP.ENDLOS`, der Ablauf ändert sich nicht.

### 8.1 Kleinste spielbare Fassung: END-1 bis END-3

Enthalten: „Mit meinem Schiff", unbegrenzte Etappen aus den vorhandenen sechs Missionen und elf Gegnertypen, Ersatzgruppe in Platz 3, Boss in Platz 5, Werkstatt mit Händler nach jeder Etappe, Wiederholen nach einer Niederlage, Unterbrechen und
Fortsetzen, Auswertung mit Bestwert. Statt zweier Karten gibt es eine Vorschau der nächsten Etappe; Beute ist ein sicherer Waffen-Drop.

Nicht enthalten: Von null, Wahl, Elite, Verschärfungen, Meilensteine. „Von null" steht als gesperrte Karte „kommt bald" da. Ausgeliefert als „Endlosmodus fertig" wird erst mit END-4, weil der Auftrag beide Arten verlangt.

### 8.2 Abnahme

| Aufgabe | Prüfbar |
|---|---|
| END-1 | Kampagnenstand ohne `endlos` und `recipes` ist nach einem ganzen Lauf von null Zeichen für Zeichen gleich, abgesehen von Sold, Meilensteinen, Andenken und Einstellungen. Zweimaliges Buchen derselben Etappe ändert nichts. Neuladen an jeder Stelle der Schleife (Start, Flug, Station, Werkstatt, Auswertung) behält alle Funde. Alter Stand lädt; Export und Import erhalten beide Läufe; ein absichtlich zerstörter Lauf lässt die Kampagne unberührt. Bei offenem Einsatz scheitert `schiff` mit `einsatz`. |
| END-2 | 500 Startwerte × 40 Etappen × 2 Karten × beide Arten ohne Verstoß gegen 2.3–2.5 und 3.5. Gleicher Startwert = gleicher Plan, auch nach Neuladen. Danach ist `SP.rng` das alte. Letzte Welle bei 40–56 s, in Platz 5 bei höchstens 25 s. Keine Mission außerhalb von C im Plan. Ersatzetappe in weniger als 0,1 % der Fälle. Ein Plan entsteht in unter 20 ms. |
| END-3 | Neuer Parameter `?endlos=schiff:<nr>:<seed>` mit `sim`, `god=1`: Etappen 1–15 enden ohne Fehler, zweimal mit gleichem Titel; Dauer je Etappe 60–90 s mit `pilot=2`, Dauer und Abschüsse im Bericht. Nie mehr als 24 lebende Gegner und 90 Geschosse. `fxBench` der dichtesten Etappe höchstens 15 % über Mission 3. Mit `qm_ui.js`: Etappe schaffen, kaufen, unterbrechen, Seite neu laden, fortsetzen; Kampagne danach unverändert spielbar. |
| END-4 | wie END-3 mit `neu`; Käufe ändern nur die Laufkasse; Rezept im Lauf gelernt steht in der Kampagne; Andenken höchstens in erlaubter Stufe; beide Läufe ruhen nebeneinander. Standbilder: Kopfleiste „Laufkasse". |
| END-5 | A und B unterscheiden sich in Thema und Beute; die angezeigte Beute kommt sicher an, auch wenn die Etappe erst nach einer Niederlage geschafft wird, und nur einmal; jeder Meilenstein wird je Art einmal bezahlt. |
| END-6 | Prüfungen aus END-2 mit allen neuen Teilen; jede Verschärfung einzeln im Zeitraffer; kein Zwischengegner im Gang. |
| END-7 | 50 Läufe je Art und Pilot; die Messseite kauft nach jeder Etappe wie in `m=camp`. Jeder Lauf geht bis Etappe 40, die Wiederholungen liegen im Bereich von 3.6, kein Tod des schwachen vor Etappe 3 in mehr als 10 % der Läufe. Einnahmen ± 15 % von 5.1. `schiff` je Flugminute im Mittel über dem Wiederholen und höchstens 60 % einer neuen Mission. |

Standbilder jeder Ansicht mit `tools\shot.ps1 … -size "520,900"`; Station und Wahl der Art ohne Rollen.

Stellschrauben für END-7, in dieser Reihenfolge: Zulage (Zahl der Wiederholungen), Zuwachs der Gefahr, Dichte, Schaden, zuletzt Leben. Der gute Pilot reagiert in 0,12 s und verliert laut `BALANCE.md` 13 kaum Hülle. Seine
Reichweite ist deshalb eine Obergrenze; für echte gute Spieler zählt ein Probelauf.

---

## 9. Annahmen und Offenes

### 9.1 Selbst entschieden

1. Die Zulage für das eigene Schiff liegt in einer eigenen Kasse nur für Veredelungen, damit weite Läufe die Kampagne nicht mit Credits überschwemmen (5.5).
2. Rezeptwissen gilt in beide Richtungen; alles andere ist zwischen Kampagne und „Von null" getrennt.
3. Von null bringt der Kampagne Rezepte, Sold, Meilensteine und eine Waffe als Andenken; der übrige Besitz endet mit dem Lauf.
4. Bosse und Kulissen erscheinen erst, wenn ihre Mission abgeschlossen ist, auch im Lauf von null.
5. Die Gefahr startet bei „Mit meinem Schiff" am Kampagnenstand, nicht an der Stärke des Schiffs. Aufrüsten macht den Lauf also leichter und länger.
6. C bleibt für einen Lauf fest; wer zwischendurch eine Mission gewinnt, profitiert ab dem nächsten.
7. Keine Bestenliste gegen andere Spieler; dafür bräuchte es einen Server.
8. Sprünge und Schwärme hängen an der Etappe, nicht an der Gefahr, damit jeder Lauf bei 10, 20 und 30 denselben Moment hat (3.7).
9. Wiederholen lohnt sich über eine Verstärkung statt über mehr Geld, weil Geld auch die Siege überbezahlen würde (5.6).

### 9.2 Abweichungen von anderen Konzepten

| Stelle | dort | hier |
|---|---|---|
| `MISSIONEN.md` 1.2 | Händler zwischen Etappen zu | im Endlosmodus offen, weil es kein „zwischen Missionen" gibt |
| `MISSIONEN.md` 1.6 | Bergung bei Zerstörung | entfällt; alles Eingesammelte bleibt, dazu ein Anteil der Zulage |
| `MISSIONEN.md` 4.2 | neue Abfrage `SP.canShop` | vorhandenes `SP.shopOpen` für beide benutzen |
| `SPIELSPASS.md` | ein Schatzträger je Runde | einer je Sektor von fünf Etappen |
| `WIRTSCHAFT.md` 1.1 | Münzen 55, Zwischengegner 10, Boss 15, Prämie 20 % | eigene Aufteilung je Etappe (5.1) |

### 9.3 Offen

- Das Konzept „Gegner tragen Spielerwaffen" liegt noch nicht vor; 3.3 beschreibt nur, was der Endlosmodus davon braucht.
- `dmgMul` ab G 7 hängt davon ab, wann Ausrüstung als Gegenstände kommt (3.2).
- `rollWeaponDrop` benutzt noch `Math.random` (ARCHITEKTUR R5). Für den Generator unerheblich, für wiederholbare Messungen reicht `?seed`.

### 9.4 Was nur ein Mensch beurteilen kann

- Ob 60–90 s Flug und die Station danach einen guten Takt ergeben oder die Werkstatt zu oft unterbricht.
- Ob die erzeugten Etappen gestaltet wirken oder beliebig, und ab welcher Etappe man sich wiederholt fühlt.
- Ob Etappen ab Gefahr 6 auf einem echten Handy noch lesbar und ausweichbar sind.
- Ob eine Niederlage wie eine Einladung zum Aufrüsten wirkt oder doch wie eine Strafe, und ob ein bis drei Wiederholungen sich richtig anfühlen.
- Ob man jederzeit weiß, welche Kasse man gerade ausgibt.

---

## 10. Veredelung: endlose Aufwertung (END-8)

Vorgabe des Auftraggebers (24.12.2026), wörtlich: „Der endlosmodus sollte auch endlose aufwertung ermöglichen von waffen und Geräten und die gegner
sollten auch immer stärker werden im gleichen maße." Geht den Obergrenzen in 3.2 (Schaden höchstens 5) vor. Alle Zahlen sind Startwerte [V] für END-7.

### 10.1 Regeln

- Jede Waffe und jedes Gerät hat neben der Stufe eine **Veredelung** +0, +1, +2 … ohne Obergrenze, angezeigt als „Laser 7 +12". Sie geht ab jeder Stufe, nicht erst ab der höchsten.
- Stufen über 10 (Waffen) bzw. 4 (Geräte) gibt es nicht: Jede Waffenstufe verdoppelt die Bausteine und lässt Streuwaffen mehr Geschosse schießen; Kühler kämen über 100 %.
- Bezahlt wird mit Credits, mit eigenem Schiff zuerst aus der Veredelungskasse (5.5). Kaufen kann man nur in der Werkstatt eines Laufs.
- Die Veredelung bleibt am Gegenstand, auch nach dem Lauf, **wirkt aber nur im Endlosmodus**. So bleibt die Kampagne, wie sie abgestimmt ist. Bei `neu` endet sie mit dem Lauf;
  ein Andenken kommt ohne Veredelung und ohne Erstattung.
- Wird die Stufe des Gegenstands erhöht, bleibt seine Veredelung. Beim Verschmelzen bleibt die höhere Veredelung. Geht ein Stück in etwas anderem auf (zweites Stück
  beim Verschmelzen, Fusion, Teilen, Zerlegen, Verkauf), kommt der volle Preis seiner Veredelung zurück. Man kann also nichts falsch machen.
- Passt eine Erstattung nicht mehr in die Kasse, wartet der Rest im Spielstand (`save.ueber`) und rückt nach, sobald Platz ist.

### 10.2 Wirkung und Preis

- Schritt n → n + 1 kostet `p0 × (n + 1)` Credits, p0 = 5 000.
- Wirkung wächst linear: Faktor `1 + 0,2 × n`. Linear statt mit Zins, damit gleichmäßiges Verteilen nie schlechter ist als alles auf eine Waffe und keine Zahl ausufert.
- **Waffen:** Schaden samt Brand, dazu ab +3 der Kettenknall in fünf Stufen (3.7). Hitze, Energie, Geschosszahl und Reichweite bleiben.
- **Geräte ohne Grenze:** Panzerplatte (Hülle), Kapazitätsgenerator (Schild), Schnelllader (Aufladung), Reparaturmodul, Co-Pilot-Sitz, Kühler, Energiegenerator.
  Bei Hülle, Schild und Aufladung wirkt der Faktor auf den ganzen Schiffswert, sonst hielte er mit dem Gegnerschaden nicht Schritt.
- **Kanzel:** Die Veredelung von Co-Pilot-Sitz und Co-Waffe zählt zusammen (`1 + 0,2 × (a + b)`). Malgenommen wüchse der Schaden im Quadrat.
- **Geräte mit natürlicher Grenze:** Düsen, Traktorstrahl (höchstens +40 %), Waffenkühler (höchstens 90 %). Auch sie sind endlos veredelbar, nähern sich aber einem Höchstwert; das Blatt
  zeigt den echten Zuwachs vor dem Kauf.

### 10.3 Gegner im gleichen Maß

- Der Generator rechnet aus denselben Zahlen (Einnahmen je Etappe, Preis, Wirkung) aus, welche Veredelung ein Spieler bis zur Etappe erreicht haben kann, der einen festen Anteil seiner
  Einnahmen gleichmäßig in Waffen und Geräte steckt. Mit dem Faktor dieser Referenz wachsen **Leben** der Gegner und Bosse (Waffen) und ihr **Schaden** (Geräte).
- Referenz: je 30 % der Einnahmen in vier Waffen und in vier Geräte. Ein Gerät zählt dabei 1,5-fach, weil sich zwei gleiche Fassungen addieren.
- Maßstab ist die Etappe im Lauf, nicht die tatsächliche Ausrüstung. Zögen die Gegner mit dem eigenen Schiff mit, wäre Aufrüsten wirkungslos.
- Der Faktor kommt zu den Tabellen aus 3.2 hinzu. Über G 10 wachsen diese nur noch schwach weiter; die Obergrenze des Schadens entfällt.
- Ein kleiner Überschuss der Gegner je Etappe bleibt, damit Aufrüsten immer etwas bedeutet. Aufholen lässt er sich durch Wiederholen: Die Zulage (5.5) zählt in dieser Referenz nicht mit.
- Einnahmen: Bei `neu` und bei `schiff` mit C = 10 wächst W über G 10 linear weiter, damit die Veredelung nicht stockt. Darunter bleibt die Grenze C + 1 (5.2), den Rest trägt die Zulage.

### 10.4 Messung und Offenes (24.12.2026)

Bot-Flüge der Etappen 1 bis 15, `pilot=2`, drei Zufallsreihen je Etappe; „mit" = Ausrüstung trägt die Veredelung der Referenz.

| | Siege Etappe 11–15 ohne | mit | Bosskampf Etappe 5 / 10 / 15 mit |
|---|---|---|---|
| Aegis, C = 10 | 10 von 15 | 14 von 15 | 59 / 56 / 64 s |
| Corsair, C = 3 | 6 von 15 | 10 von 15 | 34 / 47 / 70 s |

- Für END-7: Bosskämpfe liegen über dem Ziel. Weniger Leben half zuletzt kaum, vermutlich bestimmen Phasen und Bewegung der Bosse die Dauer.
  Nachgemessen und gekürzt am 25.12.2026 (`BALANCE.md` 34): Die beiden Ausrüstungen dieser Messung sind viel schwächer als die Szenarien ihrer Stufe, ihre Kämpfe endeten
  durch das Ausbrennen.
- Für END-7: Bei `schiff` mit kleinem C werden die Gegner deutlich schneller stärker als der Spieler, weil die Credits an C + 1 enden, die Tabellen aus 3.2 aber weiterwachsen. Das gleicht seit dem 25.12.2026 die Zulage aus (5.5); die Zahlen hier sind ohne sie.
  Berechnet für C = 3: Kampfkraft der Referenz zu Gegnerleben 0,78 in Etappe 10 und 0,32 in Etappe 20; bei C = 10 sind es 0,84 und 0,63.
- Fähigkeiten mit festem Schaden und Flügelmänner wachsen nicht mit.
