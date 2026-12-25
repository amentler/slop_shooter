# Geldkurve – wie viel Geld man wann hat und was man sich davon leisten kann

Stand: 25.12.2026. Alle Beträge in Tausend Credits. Bandbreiten, keine Punktlandungen: ±15 % sind in Ordnung.
Werte: `js/data/geldkurve.js`, `js/data/levels.js` · Rechnung: `js/model/geldkurve.js` · Prüfung: `js/tests/geldkurve.js`.

## 1. Der Plan

Man startet ohne Geld im Vanguard ohne Ausbau. Mission 1 ist damit gerade so zu schaffen und bringt **X**. Danach gilt vor jeder Mission:

- **Tight:** Die Mission davor eben geschafft. Der erste Anlauf soll meist scheitern.
- **Fitting:** Dazu einmal gescheitert oder die Mission davor wiederholt. In 2 bis 3 Versuchen zu schaffen.
- **Strong:** Dasselbe noch einmal. Deutlich leichter, fordert aber noch.

Jede Zahl ist alles bis dahin Verdiente, ob ausgegeben oder nicht. Angenommen ist der übliche Weg: Mission 1 im ersten Anlauf, jede
weitere im zweiten.

| Mission | Sieg Soll | gerechnet | gemessen | Wiederholung | nach Scheitern | Tight | Fitting | Strong |
|---|---|---|---|---|---|---|---|---|
| 1 | 25 | 25 | 23 | 22 | +11 | 0 | 11 | 22 |
| 2 | 41 | 41 | 40 | 38 | +29 | 25 | 50 | 75 |
| 3 | 66 | 65 | 66 | 60 | +44 | 80 | 121 | 162 |
| 4 | 107 | 103 | 122 | 96 | +67 | 164 | 227 | 291 |
| 5 | 172 | 161 | 168 | 149 | +104 | 287 | 387 | 487 |
| 6 | 278 | 251 | 285 | 230 | +156 | 459 | 612 | 765 |
| 7 | 450 | 384 | – | 284 | +186 | 755 | 990 | 1.230 |
| 8 | 720 | 665 | – | 500 | +339 | 1.250 | 1.650 | 2.050 |
| 9 | 1.100 | 970 | – | 697 | +427 | 2.050 | 2.650 | 3.300 |
| 10 | 1.500 | 1.490 | – | 1.040 | +594 | 3.250 | 4.150 | 5.050 |
| 11 | 2.000 | – | – | – | – | 4.900 | 6.100 | 7.350 |

„Nach Scheitern" = alles seit dem Antritt, wenn man bis zur letzten Etappe kommt und dort verliert, samt Etappenprämien und Bergung.
Bis Mission 6 ist die Kurve eingestellt. **Mission 7 bis 11 sind Vorgaben** für den Umbau der Kampagne; dort zahlt eine Wiederholung heute
nur 70 bis 75 % des ersten Siegs. Ziel wären wie in Mission 1 bis 6 rund 90 %, also ein kleiner Erstbonus und eine größere Prämie.

Gemessen: `camp`, Pilot 6 (auf den Auftraggeber geeicht), vier Reihen, vor dem Einarbeiten der letzten Änderungen aus `main`. Dieser Pilot
kauft und baut fast perfekt. Versuche je Mission: 1,5 / 1,0 / 1,3 / 1,0 / 1,0 / 3,0. Eingesammelt je Niederlage, ohne Bergung: Mission 1 5,4,
Mission 3 20, Mission 6 18.

Gegenprobe mit einem echten Durchlauf, noch mit den alten Beträgen: rund 260 vor Mission 5 bei nur einer verlorenen Etappe. Die Kurve ergibt
für denselben Weg rund 250. „Tight" liegt mit 287 höher, weil dort jede Mission ab der zweiten einmal scheitert. Auch die Käufe passen:
Phantom vor Mission 3, Dynamo vor Mission 5. Das Geld fühlte sich leicht knapp an, aber nicht zu wenig. So ist es gedacht.

## 2. Was vorher nicht passte und was sich geändert hat

| Vorher | Jetzt |
|---|---|
| 3.000 Credits Startgeld | 0 |
| Scheitern in Mission 1 bringt nur die Münzen | dazu 40 % Bergung, wie in den anderen Missionen |
| Großer Erstbonus: Wiederholen brachte nur rund 75 % des ersten Siegs | kleiner Erstbonus, größere Prämie: 90 bis 94 % |
| Budgets der Szenarien geschätzt | aus der Kurve gerechnet, der Selbsttest wacht darüber |

Unverändert blieben die Preise. Sie steigen schon so, dass eine wiederholte frühe Mission eher Feuerrate, Krit und Attribute bezahlt als eine
stärkere Waffe. Unverändert blieb auch, dass Funde Attribute füllen: Der Auftraggeber will die Vanguard nach Mission 2 ausgereizt haben.

**Die Szenarien mit „200.000 bis 240.000 Neupreis" in Mission 3 und 4:** Mit Geld allein war das nicht zu verdienen, mit Funden schon. Der
Neupreis zählt auch, was gratis kommt: Attribute (allein 50 bis 77), Geräte, gefundene Waffen, Bosswaffen. Deshalb liegt er etwa beim
Doppelten des Budgets. Maßstab ist jetzt das Budget, nicht der Neupreis.

## 3. Was man sich davon leistet

Gerechnet mit `tools/balance/ausruestung.js`: Ein durchschnittlicher Spieler bekommt genau dieses Geld, findet das Übliche, baut nur einfache
Fusionen und kauft mit den echten Preisen, aber nicht perfekt. Von neun Zufallsreihen gilt die mittlere. Das sind auch die Ausrüstungen der
Szenarien. Angegeben sind Schiff, Waffenstufen und Neupreis, dahinter die gemessenen Versuche (Pilot 6, vier Reihen).

| Mission | Tight | Fitting | Strong |
|---|---|---|---|
| 1 | Vanguard, eine Waffe St. 1 (0,6) · **1,3** | Vanguard, St. 2 (23) · **1,0** | Stiletto, St. 2 (36) · **1,0** |
| 2 | Vanguard, St. 3 (56) · **1,0** | Magpie, St. 2–3 (99) · **1,0** | Phantom, St. 2–3 (149) · **1,0** |
| 3 | Phantom, St. 3 (205) · **3,0** | Hedgehog, St. 3 (318) · **1,0** | Phantom, St. 3, Feuerrate +4–5 (390) · **2,0** |
| 4 | Falcon, St. 3 (234) · **1,3** | Tandem, St. 3–4 (396) · **1,0** | Dynamo, St. 3–4 (489) · **1,0** |
| 5 | Salamander, St. 3–4 (606) · **1,0** | Dynamo, St. 4 (712) · **1,0** | Corsair, St. 4 (1.105) · **1,0** |
| 6 | Bulwark, St. 4–5 (876) · **5,0** | Corsair, St. 3–5 (1.382) · **1,5** | Corsair, St. 3–5 (1.378) · **1,0** |

**Ehrliches Bild:** Das Geld stimmt, die Schwierigkeit erst zum Teil. In Mission 3 und 6 scheitert Tight wie gewünscht. **Mission 2, 4 und 5
sind mit Tight noch zu leicht**, Mission 1 etwas. Das ist über Geld nicht zu lösen, ohne dem Spieler etwas wegzunehmen: Schon die Funde
machen ihn stark genug. Der Hebel sind Leben und Schaden der Gegner. Ich habe ihn nicht angefasst, weil parallel der Schild umgebaut wird
und das voraussichtlich 0,5 bis 1 Versuch je Mission kostet. Danach mit denselben 18 Szenarien neu messen und erst dann nachstellen.

**Pech und Glück** (halb so viele Waffenfunde und nichts gebaut / doppelte Funde und jede Fusion), Kampfkraft gegenüber der mittleren Reihe:
Pech 89 bis 100 %, Glück 99 bis 117 %. Pech ist also keine Sackgasse, weil Geld den Ausfall ersetzt. Eine Wiederholung bringt in jedem Fall
90 % eines Siegs.

## 4. Annahmen

- Ein durchschnittlicher Spieler sammelt 70 % (Mission 1) bis 90 % der Münzen ein und scheitert nach drei Vierteln der letzten Etappe.
- Achievements bringen bis Mission 6 zusammen 9 bis 24. Das hebt die Kurve um wenige Prozent und ist nicht eingerechnet.
- Zusatzeinsätze sind freiwillig und ebenfalls nicht eingerechnet. Sie wirken wie eine Wiederholung.
- Neue Schiffe: höchstens etwa 40 bis 50 % des Fitting-Budgets der Mission, für die sie gedacht sind. Der Rest geht in Waffen und Geräte.

## 5. Endlosmodus

Vorgabe des Auftraggebers: Eine Niederlage beendet den Lauf nie. Man wiederholt die Etappe, bis das Geld für eine Aufrüstung reicht. So
ist es seit dem 25.12.2026 gebaut (`ENDLOS.md` 1.3 und 5.5). Für das Geld heißt das:

- Eine verlorene Etappe bringt bei gut halbem Weg etwa 35 % eines Siegs: nur die Münzen, keine Prämie. Die Gegner werden durch
  Wiederholen nicht stärker. Jede Niederlage bringt einen also näher heran.
- **Lauf von null:** Die Einnahmen wachsen mit. Drei Niederlagen bringen, in Waffen gesteckt, 5 bis 12 % mehr Schaden. Das reicht.
- **Lauf mit dem eigenen Schiff:** Mit den Credits allein entstünde eine Sackgasse. Nach sechs geschafften Missionen bleibt die Einnahme ab etwa Etappe 10 bei
  rund 180 stehen, die Gefahr steigt weiter. In Etappe 20 bringen drei Niederlagen nur 3 % mehr Schaden, in Etappe 40 noch 1,6 %.
  Deshalb gibt es eine Zulage, die mit dem Bedarf wächst. Sie liegt in einer eigenen Veredelungskasse und wird nie zu Credits, damit weite
  Läufe die Kampagne nicht aushebeln. Drei Niederlagen bezahlen immer mindestens 5 % mehr Schaden; dazu kommt
  je Niederlage 5 % Verstärkung, bis die Etappe geschafft ist (`ENDLOS.md` 5.6). Zusammen sind es nach drei Niederlagen mindestens 20 %.
- Meilensteine und Bestwerte dürfen nicht durch Wiederholen zu verdienen sein. Sonst wird absichtliches Sterben zur Geldquelle.

## 6. Wenn sich etwas ändert

Der Selbsttest meldet, wenn eine Mission mehr als 12 % neben dem Soll zahlt oder eine Ausrüstung mehr als 8 % teurer oder billiger wird.
Dann: Soll prüfen, `creditMul`, `reward` und `first` der Mission nachstellen, `node tools\balance\ausruestung.js -schreiben` (rund eine halbe
Stunde, ohne Browser), Szenarien neu messen, Tabellen hier erneuern.
