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

| Mission | Sieg Soll | gerechnet | Wiederholung | nach Scheitern | Tight | Fitting | Strong |
|---|---|---|---|---|---|---|---|
| 1 | 25 | 24 | 22 | +10 | 0 | 10 | 21 |
| 2 | 41 | 40 | 38 | +26 | 24 | 48 | 72 |
| 3 | 66 | 66 | 60 | +36 | 76 | 113 | 150 |
| 4 | 107 | 106 | 97 | +64 | 178 | 240 | 301 |
| 5 | 172 | 172 | 158 | +69 | – | – | – |
| 6 | 278 | 278 | 256 | +157 | 550 | 707 | 865 |
| 7 | 450 | 449 | 413 | +78 | 856 | 1.023 | 1.189 |
| 8 | 720 | 716 | 658 | +383 | 1.383 | 1.781 | 2.179 |
| 9 | 1.100 | 1.096 | 1.006 | +244 | 2.175 | 2.626 | 3.077 |
| 10 | 1.500 | 1.481 | 1.361 | +734 | 3.431 | 4.290 | 5.149 |
| 11 | 2.000 | 1.971 | 1.811 | +326 | 4.989 | 5.832 | – |

Seit dem 27.12.2026 ist 10 das Herzwerk und 11 Echo (vorher andersherum); jede bringt, was ihr Platz bringen soll. Das Herzwerk hat drei Etappen, deshalb gibt
schon ein gescheiterter Einsatz dort viel.

„Nach Scheitern" = alles seit dem Antritt, wenn man bis zur letzten Etappe kommt und dort verliert, samt Etappenprämien und Bergung.
Die Kurve gilt seit dem Umbau auf elf Missionen durchgehend. Jede Mission zahlt 96 bis 100 % des Solls, eine Wiederholung 90 bis 94 % des
ersten Siegs. Mission 5 fliegt man mit einem Leihflugzeug, deshalb hat sie keine Ausrüstung; ihr Geld zählt mit. In den Missionen mit nur
einer Etappe (1, 3, 5, 7, 9, 11) gibt es keine Etappenprämie, dort bringt ein Scheitern im Verhältnis weniger.

Gegenprobe mit einem echten Durchlauf, noch mit der alten Kampagne und den alten Beträgen: rund 260 vor Mission 5 bei nur einer verlorenen Etappe. Die Kurve ergibt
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
Fusionen und kauft mit den echten Preisen, aber nicht perfekt. Von fünf bis neun Zufallsreihen gilt die mittlere. Das sind auch die Ausrüstungen der
Szenarien. Angegeben sind Schiff, Waffenstufen und Neupreis.

| Mission | Tight | Fitting | Strong |
|---|---|---|---|
| 1 | Vanguard, eine Waffe St. 1 (0,6) | Vanguard, St. 2 (22) | Stiletto, St. 2 (40) |
| 2 | Vanguard, St. 3 (56) | Magpie, St. 2 (88) | Phantom, St. 2–3 (127) |
| 3 | Phantom, St. 3 (211) | Hedgehog, St. 3 (306) | Phantom, St. 3 (320) |
| 4 | Falcon, St. 2–3 (203) | Tandem, St. 3–4 (368) | Dynamo, St. 3–4 (458) |
| 6 | Bulwark, St. 3–5 (795) | Corsair, St. 3–5 (1.254) | Sentinel, St. 3–5 (1.378) |
| 7 | Sentinel, St. 3–5 (1.051) | Sentinel, St. 4–5 (1.224) | Corsair, St. 4–5 (1.837) |
| 8 | Sentinel, St. 4–6 (1.631) | Corsair, St. 5–6 (1.644) | Aegis, St. 4–7 (2.250) |
| 9 | Banshee, St. 4–6 (1.871) | Aegis, St. 4–7 (2.788) | Aegis, St. 4–7 (3.508) |
| 10 | Aegis, St. 5–7 (3.598) | Seraph, St. 5–7 (3.162) | Aegis, St. 6–8 (3.783) |
| 11 | Aegis, St. 6–8 (4.044) | Seraph, St. 6–8 (4.424) | Aegis des Auftraggebers, von Hand gesetzt |

In Klammern der Neupreis. Ab Mission 10 bleibt Geld übrig (Tight 0,6, Strong 1,5 Mio): Dann ist alles bis zur erlaubten Stufe gekauft, der
Rest wartet auf den Seraph oder den Endlosmodus. Die Versuche stehen in `BALANCE.md`, Abschnitt 30.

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
Dann: Soll prüfen, `creditMul`, `reward` und `first` der Mission nachstellen, `node tools\balance\ausruestung.js -schreiben` oder ohne Node im
Browser `szenarien.ps1 -query "?m=ausr&nur=m7-knapp"` (rund eine halbe Stunde für alle), Szenarien neu messen, Tabellen hier erneuern.
