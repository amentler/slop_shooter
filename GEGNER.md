# Gegnerkonzept

Stand: 23.12.2026. Verfasst vom Gegnerdesign-Agenten nach Lektüre von `js/data.js` (`SP.ENEMIES`, `SP.BOSSES`, `SP.TERRAIN`, `SP.LEVELS`), `js/game.js` (`G.start`, `spawnEnemy`, `update`, `enemyAI`, `bossAI`, `kill`, `hurt`, `enemyDraw`), `ARCHITEKTUR.md`, `VFX.md` und `QM.md`. Nichts davon wurde gespielt oder im Bild gesehen; alle Zahlen sind Startwerte **[V]** für Balancing und Auftraggeber.

**Was gebaut ist, steht in Abschnitt 8**; die Abschnitte 1 bis 7 sind der Entwurf davor. Der Entwurf legt fest: 15 normale Gegnertypen, Gruppen und Formationen als Daten, 5 Zwischengegner, ihre Verteilung auf die sechs Missionen und sechs Aufgaben für Umsetzer.

Inhalt: 1 Bestandsaufnahme · 2 Die 15 normalen Typen · 3 Gruppen und Formationen · 4 Zwischengegner · 5 Verteilung auf die Missionen · 6 Aufgaben · 7 Offene Entscheidungen · 8 Gebaut

---

## 1. Bestandsaufnahme

| Bereich | Heute | Lücke |
|---|---|---|
| Typen | 15 Einträge in `SP.ENEMIES`. Davon 11 eigenständige Gegner, 2 Ableger (Mine, Scherbe), 2 Gelände-Objekte (Meteorit, Geschütz). | Kein Anhefter, kein Unterstützer, nichts, was auf Drops oder auf andere Gegner wirkt. |
| Waffen | Einzelschuss nach unten (Jäger), Zielschuss (Schütze), Dreierfächer (Panzer, Bollwerk), Fallgeschosse (Querläufer), Minen mit Geschosskreis, Sturzflug (Stachel), Rammen (Drohne, Kamikaze). | Panzer und Bollwerk feuern dasselbe. Keine Sperre, keine Granate, keine Sprengladung; der Kamikaze rammt nur. |
| Wellen | `[Zeit, Typ, Anzahl, Abstand, Position]`; `G.start` macht daraus eine Liste einzelner Gegner. Position: feste Spalte, `r`, `s`, `z`, `v`. | Jede Welle ist eine Folge **eines** Typs. Es gibt keine Gruppe, keine Formation, keinen Zusammenhalt; Mischung entsteht nur durch überlappende Zeiten. |
| Bewegung | `straight`, `sine`, `hover`, `home` in `update`; `cross`, `layer`, `mine`, `bulwark`, `shard`, `carrier`, `lance`, `rock`, `turret` in `enemyAI`. | Jeder Gegner fliegt für sich nach festem Muster. Niemand reagiert auf Schüsse oder hält Abstand. |
| Zwischenstufe | Keine. Zwischen Brutschiff (15 Drohnenleben) und Boss (90–900 Drohnenleben) liegt nichts. | Genau hier setzen die Zwischengegner an. |
| Rammregel | Überholt, heute gilt `js/game/rammen.js` mit `SP.RAMM`. Damals in `update`: Berührung kostet 18 × `dmgMul` (Boss 25) und zerstört den Gegner (Boss nicht). Ein Wingman, der einen Gegner berührt, wird zerstört, der Gegner ebenfalls. Im Schutzimpuls zerstört Berührung jeden Nicht-Boss. | Für Zwischengegner und Anhefter braucht die Regel je eine Ausnahme (4.5, 2.2). |
| Bosse | Sechs, Leben 900 / 1900 / 3400 / 4800 / 5400 / 9000, **nicht** mit `hpMul` skaliert. Sie erzeugen Kamikaze, Drohnen, Querläufer, Scherben, Stacheln, Minen. | Wer Kamikaze überarbeitet, ändert den Hydra-Kampf mit (2.1, Nr. 4). |
| Testgelände | Endlose Drohnen/Jäger/Schütze/Panzer, die nicht feuern (`canFire`), `hurt` ist dort abgeschaltet. | Neue Typen lassen sich dort nicht scharf erproben (Dev-Parameter in Abschnitt 6). |

**Welche vorhandenen Typen zählen zu den „15 normalen"?** Die 11 eigenständigen. Mine und Scherbe sind Ableger (entstehen nur aus einem anderen Gegner) und zählen nicht eigens; Meteorit und Geschütz sind Gelände. Von den 11 bleiben 8 unverändert, 3 werden überarbeitet (Kamikaze, Panzer, Brutschiff), 4 kommen neu dazu (Klette, Koppler, Elster, Hüter).

---

## 2. Die 15 normalen Typen

Leben ist relativ zur Drohne angegeben (Drohne = 1 = 10 Punkte × `hpMul` der Mission; ein Pistolenschuss Stufe 1 macht 10). Aussehen nach `VFX.md` Abschnitt 3: dunkler Körper mit Textur `plate`, Einfärbung 0,22, Neonkante, Kernpunkt. Farben sind Vorschläge; der VFX-Agent gleicht sie gegen Geschoss- und Drop-Farben ab.

### 2.1 Übersicht

| Nr. | Name | Status | Rolle | Form und Farbe | Bewegung | Waffe | Ankündigung → Gegenmittel | Leben | ab Mission |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **Drohne** | bleibt | Masse, Formationsfüller | Pfeilspitze, rot `#ff5566` | gerade abwärts; formationsfähig | keine, rammt | kommt in Formation → abräumen oder Lücke suchen | 1 | 1 |
| 2 | **Jäger** | bleibt | Grundschütze | Doppelflügel, orange `#ff9a3d` | Schlangenlinie; formationsfähig | Einzelschuss senkrecht | fliegt über einem → nicht unter ihm stehen | 2 | 1 |
| 3 | **Schütze** | bleibt | Fernkämpfer | Sechseck mit Ring-„Auge", magenta `#ff4dc4` | fliegt ein, pendelt oben, zieht nach 9 s ab; formationsfähig | Zielschuss | Auge → in Bewegung bleiben | 3,6 | 1 |
| 4 | **Kamikaze** | **überarbeitet** | Selbstmord-Gegner | schmaler Keil, gelb `#ffe14d`; neu: Sprengkopf als weißer Punkt am Bug | lenkt begrenzt (1,8 rad/s) auf den Spieler | **Sprengladung**: unter 70 px Abstand zündet er – 0,45 s weißes Blinken, lenkt nicht mehr – und detoniert mit Radius 50 (22 × `dmgMul`). Die Explosion trifft auch Gegner (30 × `hpMul`). | Blinken + wachsender Ring → wegfliegen oder vorher abschießen (dann keine Explosion); in andere Gegner locken | 1 | 1 |
| 5 | **Panzer** | **überarbeitet** | Bollwerk der Front | Achteck mit Ring, violett `#a97dff`; neu: kurzes Rohr | langsam gerade abwärts; formationsfähig (Spitze) | **Sprenggranate** statt Dreierfächer: große, langsame Kugel (95 px/s, r 7) auf den Punkt, an dem der Spieler beim Abschuss stand; platzt dort in 8 Splitter (120 px/s) | Zielkreis am Einschlagpunkt, Granate blinkt schneller → Punkt verlassen, nicht am Rand der Splitter stehen | 11 | 1 |
| 6 | **Querläufer** | nicht mehr in der Kampagne (26.12.2026), nur noch in Zusatzeinsätzen und im Endlosmodus | Flankendruck | flacher Flügel, lachsrot `#ff7a5a` | kreuzt das Feld von der Seite | Fallgeschosse senkrecht | kommt sichtbar von der Seite → Spur meiden | 1,4 | 2 |
| 7 | **Minenleger** | bleibt | Raumsperre | Rumpf mit Minenring, bernstein `#ffb84d` | pendelt langsam abwärts | Minen (Ableger **Mine**, 0,8): 4,5 s Zündzeit, dann 8 Geschosse im Kreis | Mine blinkt, Ring zieht sich zusammen → Mine abschießen oder Abstand | 5,5 | 4 |
| 8 | **Bollwerk** | bleibt | Schildträger | gedrungener Schild, hellblau `#8fb4ff` | hält oben, pendelt; formationsfähig (Ring, Spitze) | Dreierfächer beim Öffnen des Schilds | Schildkreis zu = unverwundbar; weißer Ring beim Öffnen → dann schießen | 4,4 | 4 |
| 9 | **Spalter** | bleibt | Zielteiler | Doppelkeil mit Naht, grün `#9dff5a` | Schlangenlinie | keine; zerfällt in 2 **Scherben** (Ableger, 0,8), die seitlich wegstieben | Naht sichtbar → nicht direkt davor abschießen | 4 | 3 |
| 10 | **Brutschiff** | **überarbeitet** | Träger, Kern einer Eskorte | breiter Rumpf mit zwei Schächten, purpur `#e05aff` | hält oben, treibt seitlich | stößt Paare aus; neu: **Ladung je Gruppe wählbar** (`bay.type`: Drohne, Scherbe oder Klette) und formationsfähig als Kern | Schächte leuchten 0,7 s → Träger zuerst abschießen | 15 | 5 |
| 11 | **Stachel** | bleibt | zweiter Selbstmord-Gegner (Sturz) | Nadel, tiefrot `#ff3d3d` | richtet sich 1 s aus, rastet ein, stürzt senkrecht | Sturzflug | Ziellinie gestrichelt → weiß → aus der Spalte gehen | 1 | 5 |
| 12 | **Klette** | **neu** | Anhefter (siehe 2.2) | stachelige Kugel (Achtzack, r 8), giftgelbgrün `#d4ff3d`, drei Krallen | treibt im lockeren Schwarm; duckt sich 0,5 s und springt (260 px/s) | keine; heftet sich an und schwächt | zieht sich vor dem Sprung zusammen und blinkt → ausweichen, abschießen, sonst abschütteln | 0,6 | 3 |
| 13 | **Koppler** | **neu** | bewegliche Sperre | zwei Kugelknoten mit Antennenring, tiefblau `#4d7dff`; dazwischen weißblauer Lichtbogen | immer als Paar (Formation `paar`, 110–160 px Abstand), sinkt pendelnd, das Paar dreht sich langsam | **Lichtbogen** zwischen beiden: Berührung 14 × `dmgMul` je 0,5 s; 2,2 s an, 1,0 s aus. Eigene Schüsse gehen hindurch. | Bogen gestrichelt = aus, erste 1,2 s immer aus → einen Knoten abschießen (der andere wird „ledig" und stürzt harmlos ab) oder in der Pause durchfliegen | 3 je Knoten | 4 |
| 14 | **Elster** | **neu** | Dieb – Ziel statt Bedrohung | Bumerang mit zwei Greifern, silbern `#cfd6ff`, glitzernder Schweif | kommt von der Seite, fliegt zum nächsten Drop, greift ihn, flieht im Zickzack nach oben. Liegt kein Drop da, bringt sie selbst einen mit. | keine | Der getragene Drop ist sichtbar → abschießen: Drop fällt zurück, dazu 3-fache Credits. Entkommt sie, ist der Drop weg. | 2,5 | 2 |
| 15 | **Hüter** | **neu** | Unterstützer | Ring mit drei Speichen, türkis `#3dffc8` | bleibt in der hinteren Reihe (y 70–110), pendelt, zieht nach 14 s ab | keine; verbindet sich mit den 3 nächsten normalen Gegnern im Umkreis von 140 px – diese nehmen 70 % weniger Schaden | dünne türkise Linien zu den Geschützten, Schutz flackert bei Treffern → Hüter zuerst abschießen (er selbst ist ungeschützt); durchschlagende Waffen helfen | 3 | 5 |

Rammregel für alle: Berührung kostet Hülle und zerstört den Gegner; trifft er einen Wingman, ist der Wingman verloren. Ausnahmen: Klette (2.2); beim Koppler zählt nur der Knoten, nicht der Bogen (Wingmen sind gegen den Bogen wie gegen Geschosse unempfindlich).

Waffenarten der normalen Typen damit: Einzelschuss, Zielschuss, Fächer, Fallgeschosse, Minen, Sprenggranate, Sprengladung, Sturzflug, Lichtbogen, Brut, Schwächung, Diebstahl, Schutz. Strahl, Lenkraketen und Sog bekommen die Zwischengegner (Abschnitt 4).

### 2.2 Klette – der Anhefter im Einzelnen

**Anflug.** Kletten kommen zu 3–5 (Gruppe `klettenschwarm`), höchstens 5 gleichzeitig im Bild. Tempo 70. Unter 150 px Abstand: 0,5 s ducken (schrumpft auf 80 %, blinkt weiß), dann Sprung in gerader Linie auf die Position des Spielers zum Zeitpunkt des Duckens. Verfehlt sie, treibt sie 1,5 s aus und versucht es einmal neu.

**Anheften statt Rammen.** Trifft sie das Schiff, macht sie keinen Schaden und stirbt nicht, sondern sitzt fest. Am Schiff ist sie nicht abschießbar.

| Regel | Wert **[V]** |
|---|---|
| Obergrenze | 3 am Schiff, 1 je Wingman. Jede weitere Klette prallt nach der normalen Rammregel ab (Schaden, zerstört). |
| Schwächung je Klette | Tempo −12 % (wirkt auf `vmax` in `update`), Kühlung −15 % (wirkt auf `st.cool`). Mit 3 Kletten also Tempo 64 %, Kühlung 55 %. |
| Mit 3 Kletten zusätzlich | Der Schild lädt nicht nach. |
| Wingman mit Klette | feuert nicht; wird nicht zerstört (Abweichung von der Rammregel, siehe 7). |
| Kein direkter Schaden | Kletten allein können das Schiff nicht zerstören – sie machen es langsam und heiß. |

**Abschütteln.** Gezählt werden **Rucke**: ein Ruck ist ein Richtungswechsel auf einer Achse (links↔rechts oder hoch↔runter), bei dem das Schiff in der neuen Richtung mindestens 45 % seines aktuellen Höchsttempos erreicht. Ein Ruck zählt nur, wenn der vorige höchstens 0,6 s zurückliegt; sonst beginnt die Zählung neu.

- Die erste Klette fällt nach 3 Rucken, jede weitere nach je einem Ruck mehr (3 Kletten = 5 Rucke, etwa 1,5–2 s).
- Machbar mit allen Eingaben, weil nur die Schiffsgeschwindigkeit `p.vx`/`p.vy` ausgewertet wird: Tasten = A/D oder ←/→ im Wechsel tippen; Maus und Touch = Zeiger bzw. Finger um etwa ±25 Feldeinheiten (6 % der Feldbreite) hin und her bewegen. Die Schwelle hängt am **aktuellen** Höchsttempo, wird also durch die Schwächung nicht schwerer. In der engsten Gangstelle (144 Einheiten frei) bleibt genug Platz; senkrechtes Rütteln zählt ebenfalls.
- Normales Ausweichen löst nichts aus (drei Wechsel in je 0,6 s kommen im Flug kaum vor).
- Eine abgeschüttelte Klette wird in Ruckrichtung weggeschleudert, ist 1,5 s betäubt (dreht sich, harmlos, abschießbar) und springt dann genau einmal erneut. Beim zweiten Abschütteln zerplatzt sie.
- Jeder Skill wirft alle Kletten sofort ab (Notausgang mit Abklingzeit). Missionsende und Bosstod ebenfalls.

**Anzeige am Schiff.**
- Kletten sitzen sichtbar an festen Stellen (linker Flügel, rechter Flügel, Heck), pulsieren giftgelbgrün und haben je drei Krallen. Jeder zählende Ruck lässt sie weiß aufblitzen und eine Kralle verschwinden – der Fortschritt ist ohne Balken ablesbar.
- Über dem Schiff blinkt ein Doppelpfeil ↔, solange eine Klette sitzt. Beim ersten Anheften je Mission zusätzlich der Text „KLETTE – RÜTTELN!".
- Das Triebwerk wird kürzer (Tempoverlust sichtbar); die Hitzeanzeige aus `VFX.md` (Effekt M) zeigt die Kühlschwäche von selbst.
- Klänge (Zuarbeit Sound): Anheften, Ruck, Abfallen.

### 2.3 Reserve (nicht Teil der 15, für später)

| Idee | Kern |
|---|---|
| Echo | spiegelt die Seitwärtsbewegung des Spielers und feuert nur, wenn beide in einer Spalte stehen – man „führt" es in eigene Schüsse oder in Kamikaze-Explosionen. |
| Schläfer | tarnt sich als zerstörbarer Meteorit und erwacht, wenn man vorbeifliegt (glimmt vorher rot durch die Risse). |
| Blähling | wird bei jedem Treffer größer und langsamer und platzt beim Tod in einen Geschossring – besser früh oder aus der Ferne erledigen. |
| Lotse | harmlos; markiert den Spieler, alle Schützen feuern 5 s lang schneller. |

---

## 3. Gruppen und Formationen

### 3.1 Datenformat

`waves: [...]` nimmt künftig vier Schreibweisen; die alte bleibt gültig, damit der Umbau schrittweise geht.

```js
[14, 'drone', 8, 0.3, 'r']                             // wie bisher: lose Folge eines Typs
{ t: 9,  form: 'keil', of: 'jaeger', n: 5, x: 0.3 }    // Formation aus einem Typ
{ t: 31, group: 'geleit', x: 0.5 }                     // benannte, gemischte Gruppe
{ t: 40, elite: 'sichel', x: 0.5, win: 14 }            // Zwischengegner (Abschnitt 4)
```

Formationen und Gruppen stehen als eigene Tabellen bei den Gegnerdaten (`js/data/world.js`, heute `js/data.js`):

```js
SP.FORMATIONS = {
  keil:    { slots: [[0,0],[-1,-1],[1,-1],[-2,-2],[2,-2],[-3,-3],[3,-3]], gap: 30, path: 'sink',     loss: 'aufruecken', breakAt: 1 },
  kette:   { delay: 0.35,                                              path: 'schlange', loss: 'aufruecken', breakAt: 0 },
  zange:   { wings: 2, slots: [[0,0],[0,-1],[0,-2]], gap: 34,         path: 'zange',    loss: 'halten',     breakAt: 0 },
  kreis:   { ring: 46, spin: 0.9,                                     path: 'halt',     loss: 'halten',     breakAt: 2 },
  wand:    { row: 44, hole: 1,                                        path: 'sink',     loss: 'halten',     breakAt: 0 },
  eskorte: { kern: 1, ring: 52, spin: 0.5,                            path: 'halt',     loss: 'aufruecken', kernLoss: 'rache' },
  paar:    { slots: [[-1,0],[1,0]], gap: 65, spin: 0.3,               path: 'pendel',   loss: 'ledig' }
};
SP.GROUPS = {
  sturmkeil:      { form: 'keil',    slots: ['panzer', 'jaeger', 'jaeger', 'drone', 'drone'] },
  geleit:         { form: 'eskorte', kern: 'brutschiff', ring: ['bollwerk', 'bollwerk', 'jaeger', 'jaeger'] },
  schirmzug:      { form: 'wand',    slots: ['schuetze', 'schuetze', 'schuetze'], back: ['hueter'] },
  klettenschwarm: { form: 'kreis',   of: 'klette', n: 4, release: 150 },
  zangenjagd:     { form: 'zange',   of: 'jaeger', n: 6, plus: [{ t: 1.5, type: 'kamikaze', n: 2, x: 'v' }] },
  beutezug:       { form: 'keil',    slots: ['elster', 'drone', 'drone'] },
  sperrriegel:    { form: 'paar',    of: 'koppler', n: 2, plus: [{ t: 0.8, type: 'stachel', n: 2, x: 'v' }] }
};
```

| Feld | Bedeutung |
|---|---|
| `slots` | Plätze relativ zum Leitpunkt in Einheiten von `gap` (x nach rechts, negatives y = weiter hinten). Platz 0 ist die Spitze. |
| `ring`, `spin` | Plätze gleichmäßig auf einem Kreis mit diesem Radius; `spin` = Drehung in rad/s. |
| `delay` | Kette: alle folgen derselben Bahn, jeder um `delay` Sekunden versetzt. |
| `row`, `hole` | Wand: eine Reihe über die Feldbreite im Abstand `row`, mit `hole` zufällig freigelassenen Plätzen (die Lücke zum Durchfliegen). |
| `path` | Bahn des Leitpunkts: `sink` (gerade abwärts), `pendel` (abwärts mit Seitenschwung), `schlange` (weite Schlangenlinie), `halt` (einfliegen, 8 s oben halten, abziehen), `zange` (zwei Flügel von links und rechts oben, treffen sich in der Mitte), `bogen` (von der Seite im Bogen). Jede Bahn ist eine reine Funktion der Zeit: Platz eines Mitglieds = Bahn(t − Versatz) + gedrehter Platzabstand. |
| `loss` | Was geschieht, wenn Mitglieder fallen (3.2). |
| `breakAt` | Bleiben so viele oder weniger Mitglieder übrig, löst sich die Formation auf. |
| `kern`, `kernLoss` | Eskorte: Platz in der Mitte für den Träger; was beim Verlust des Kerns geschieht. |
| `release` | Abstand zum Spieler, bei dem gebundene Mitglieder ausbrechen und ihr eigenes Verhalten beginnen (Klette, Kamikaze, Stachel). |
| `plus` | Zusatzwellen in alter Schreibweise, zeitlich relativ zur Gruppe. |
| `back` | Typen in der hinteren Reihe (ein Platz je Eintrag, 60 px hinter dem Leitpunkt). |

Tempo einer Formation = Tempo ihres langsamsten Mitglieds. Formationsfähig („hält den Platz") sind Drohne, Jäger, Schütze, Panzer, Bollwerk, Koppler, Hüter, Brutschiff (als Kern), Elster (bis sie einen Drop wittert). Alle anderen nutzen die Formation nur zur Aufstellung und brechen bei `release` aus. Gebundene Mitglieder feuern wie sonst auch.

### 3.2 Verhalten, wenn Mitglieder fallen

| `loss` | Wirkung | passt zu |
|---|---|---|
| `aufruecken` | Überlebende rücken auf die vorderen Plätze nach; die Form bleibt, wird kleiner. | Keil, Kette, Eskortenring |
| `halten` | Plätze bleiben leer – die geschossene Lücke ist der Lohn. | Wand, Kreis, Zange |
| `ledig` | Der Übriggebliebene verliert seine Waffe und stürzt ab. | Koppler-Paar |
| Auflösen (`breakAt`) | Die Reste fliegen mit ihrem eigenen Verhalten weiter (Drohne gerade, Jäger Schlangenlinie …). | alle |
| `kernLoss: 'rache'` | Fällt der Träger, stürzen sich die Begleiter 0,6 s später wie Kamikaze (ohne Sprengladung) auf den Spieler. Alternative `'flucht'`: sie ziehen nach oben ab. | Eskorte |

**Gruppenbonus [V]:** Wird eine Gruppe vollständig zerstört, bevor ein Mitglied das Bild verlässt, gibt es 25 % der Credits ihrer Mitglieder extra und den Text „GRUPPE ZERSCHLAGEN".

### 3.3 Rollen in gemischten Gruppen

| Rolle | Platz | typische Besetzung | Aufgabe |
|---|---|---|---|
| Spitze | Platz 0 | Panzer, Bollwerk | fängt Schüsse ab, zwingt zum Umgehen |
| Flanke | äußere Plätze | Jäger, Drohne, Koppler | macht die Formation breit |
| Kern | Mitte (`kern`) | Brutschiff | das eigentliche Ziel |
| Nachhut | `back` | Hüter, Schütze | schützt bzw. schießt über die anderen hinweg |
| Ausbrecher | beliebig, mit `release` | Kamikaze, Klette, Stachel | löst sich, wenn der Spieler nah ist |

Beispiele: `geleit` = Brutschiff in der Mitte, zwei Bollwerke und zwei Jäger kreisen darum; fällt das Brutschiff, greifen die Begleiter an. `schirmzug` = drei Schützen in einer Reihe, dahinter ein Hüter, der sie schützt – erst der Hüter, dann die Reihe. `sperrriegel` = ein Koppler-Paar spannt den Bogen, zwei Stacheln zwingen zum Spaltenwechsel.

### 3.4 Einflüge von oben, von der Seite und von hinten (gebaut für Mission 1 bis 6)

Zusätzliche Gruppen neben den Wellen. Jede Zeile ist ein Baustein und steht im Feld `einfluege` ihrer Etappe (`js/data/levels.js`, Mission 1 ohne Etappen: an der Mission). Sie hängt an nichts
anderem und wandert mit der Etappe oder einzeln in jede andere: `[Zeit ab Etappenbeginn, Bahn, Gegnertyp, Anzahl, Ort, Höhe]`. Erklärung der Felder: Kopf von `js/data/einfluege.js`.

| Bahn | Von | Verlauf |
|---|---|---|
| `keil`, `kette` | oben | Keil oder Reihe, gerade herab |
| `quer`, `welle` | Seite | Keil gerade oder Kette in Schlangenlinie quer durchs Bild |
| `schraeg` | Seite | Keil schräg nach unten |
| `bogen` | Seite | herein, Kehre nach oben, auf derselben Seite hinaus |
| `schleife` | Seite | Überschlag in der Feldmitte, dann weiter |
| `sturz`, `zange` | eine Seite, beide Seiten | fächert oben auf, dann stürzt einer nach dem anderen |
| `schwenk` | Seite | reiht sich oben ein und verhält sich dort wie sein Typ |
| `aufstieg` | schräg unten, neben dem Feld | steigt am Rand hoch, dreht oben um; feuert auf der Bahn nicht |
| `heck` | hinten | markierte Bahn, hält nach dem Wenden 2,6 s vor dem Schiff, dann wie sein Typ |

- Eine Gruppe wartet, solange mehr als 24 Gegner oder 70 Geschosse im Bild sind, höchstens 6 s, und so lange, bis ihre Bahn frei von Gelände ist (vorausgerechnet; notfalls etwas höher oder tiefer).
- Verfolger warten, solange ein Sturm, ein Biss oder ein Tor läuft. Der Druck (Jagd, Seitengeschütze) wartet umgekehrt, solange eine Bahn von hinten markiert ist.
- Die Gruppen halten in Mission 1 und 2 80 %, in Mission 3 90 % des üblichen Lebens (`SP.EINFLUG.leben`), weil sie zu den Wellen dazukommen.
- Im Endlosmodus gibt es sie noch nicht. Ein fertiger Plan kann das Feld `einfluege` tragen, die Engine liest es wie bei einer Mission.
- Prüfung: `js/tests/einfluege.js` (Plan, Bahnen, Gelände, Verfolger), `js/tests/ansage.js` (Ausweichen).

### 3.5 Jede Mission hat ihre eigenen Gegner

Vorgabe des Auftraggebers (26.12.2026): Es ist langweilig, wenn immer die gleichen Gegner kommen. Darum gilt für umgestellte Missionen:

- Vier bis sechs Typen tragen die Mission, dazu einzelne Begleiter. Ab Mission 6 stellen Drone, Fighter und Kamikaze nicht mehr die Masse; der Strafer fliegt dort nicht mit.
- Gruppen kommen überwiegend von oben, höchstens ein Drittel von der Seite (`js/tests/einfluege.js`, Liste `EIGEN`).
- Gesamtleben und Credits je Mission bleiben ungefähr gleich; die Einnahmen gleicht `creditMul` aus.
- Anteile und Geschosse je Minute misst `tools/balance/gegner.js` (`?m=gegner`).

| Mission | trägt die Mission | Begleiter | Platz für neue Typen |
|---|---|---|---|
| 2 Ion Nebula | Fighter, Kamikaze, Gunner, Drone | Splitter, Tank, Magpie | – |
| 4 Citadel | Stinger, Drone, Emberling, Kamikaze | Toothling (nur nach dem letzten Tor, er hüpft sonst hinein), Tank, Bulwark, Guardian; alle fliegen durch das offene Tor | – |
| 5 (Fenris) | Fighter, Gunner, Splitter, Kamikaze | Brood Ship | – |
| 6 Mine Belt | Puffer, Gunner, Stinger, Dangler | Mine, Minelayer, Coupler, Magpie, wenige Drones von hinten | besetzt |
| 8 The Maw | Emberling, Switchback, Kamikaze, Tank, Angler | Guardian, Brood Ship, wenige Drones von hinten | besetzt |
| 9 Mirror Image | Likeness, Drone, Stinger | Kamikaze, Gunner, Coupler, Guardian | *Parasol* |
| 10 Echo | Splitter, Fighter, Parrot | Brood Ship | – |
| 11 Heartworks | Toothling, Stinger, Cuckoo | Coupler, Bulwark | `WINDUP` |

Die freien Plätze sind Konstanten über `SP.UMBAU` in `js/data/umbau.js`; bis der neue Typ da ist, steht dort ein vorhandener.

Ein Dangler hängt rund zehn Sekunden an seinem Faden und kennt kein Gelände: Er kommt nur, wenn in dieser Zeit keine Mauer und keine Plattform durch die obere Bildhälfte fährt. Puffer stehen gern neben Minen, denn ihre Stacheln zünden sie.

**Keine gezeichneten Linien** (`ohneLinie: true` an der Mission: 4, ab 6 alle, Zusatzeinsätze, Endlosmodus): Man sieht den Schuss am Gegner. Bei Zielschuss, Strahl und aufgeladenem Schuss bleiben Träger und Rohr ab dem Laden stehen, und die Mündung glüht auf (`sys.ohneLinie`, `js/game/enemy-weapons.js`). Der Stinger glüht an der Spitze, steht zuletzt weiß glühend still und stürzt. Die Ansage ist so lang wie zuvor. Bosse, Nyx und das Ebenbild behalten ihre Linien vorerst; Prüfung: `js/tests/zielschuss.js`.

---

## 4. Die fünf Zwischengegner

### 4.1 Gemeinsame Regeln

| Punkt | Regel **[V]** |
|---|---|
| Größe und Tempo | Radius 26–32 (normale Gegner 8–24, Bosse 36–56); Höchsttempo 110–160 (Vanguard 300). Träge: Zeitkonstante 0,35 s statt 0,10 s beim Spieler. |
| Körper | Textur `hull` wie Bosse, Innenkontur bei 0,7, Neonkante 2,4 px. |
| Lebensanzeige | keine – kein Balken, kein Name im HUD. Schadenszahlen an Treffern bleiben wie bei allen Gegnern. |
| Zerstörungsstufen | drei, an Bruchstellen bei 66 % und 33 % Leben, je Auftritt um ±6 Prozentpunkte zufällig verschoben – so lässt sich nicht mitzählen. |
| Rammen | wie beim Boss: Berührung kostet 25 × `dmgMul`, zerstört ihn nicht. Wingmen werden bei Berührung zerstört. Schutzimpuls: Berührung zieht einmalig 15 % seines Lebens ab statt ihn zu zerstören. |
| Kletten, Hüter | wirken nicht auf Zwischengegner. |

**Leben.**

```
Leben = max( Leben des Missionsbosses × ELITE.frac × hpK ,  ELITE.minDrone × 10 × hpMul )
ELITE.frac = 0,20   ELITE.minDrone = 14   hpK je Typ 0,9–1,15
```

| Mission | Boss | Leben bei hpK 1 | = Drohnen der Mission | = Panzer der Mission | Pistolenschüsse St. 1 |
|---|---|---|---|---|---|
| 1 | 900 | 180 | 18 | 1,6 | 18 |
| 2 | 1900 | 380 | 27 | 2,5 | 38 |
| 3 | 3400 | 680 | 34 | 3,1 | 68 |
| 4 | 4800 | 960 | 36 | 3,2 | 96 |
| 5 | 5400 | 1080 | 31 | 2,8 | 108 |
| 6 | 9000 | 1800 | 40 | 3,6 | 180 |

Einordnung nach `QM.md`: Die Pistole macht 31,5 Schaden je Sekunde, der Goliath braucht damit rund 29 s Dauerfeuer, ein Zwischengegner in Mission 1 rund 6 s. Weil er ausweicht, ist mit 10–15 s Kampf zu rechnen. Da das Leben am Boss hängt, bleibt das Verhältnis „ein Fünftel des Bosskampfs" in jeder Mission gleich. Zielwert für das Balancing: 10–20 s Kampf mit missionsüblicher Bewaffnung. Zielsuchende Waffen sind laut `QM.md` schon heute im Vorteil und hebeln das Ausweichen aus – beim Balancing mitprüfen.

### 4.2 Bewegungsmodell (frei wie der Spieler)

Dasselbe Prinzip wie der Flug des Spielers beim Ziehen: Es gibt einen Zielpunkt, die Geschwindigkeit nähert sich träge der Wunschgeschwindigkeit dorthin an.

```
eliteMove(e, dt):
  1. Ziel wählen – alle 0,8–1,6 s oder wenn das Ziel erreicht ist:
     6 zufällige Punkte in der Zone des Typs (y zwischen 70 und 55 % der Feldhöhe, x mit Randabstand r + 10)
     Note je Punkt = |Abstand zum Spieler − Wunschabstand| + k × |x − Wunsch-x| + Strafe für zu kurzen Weg
     der beste Punkt wird Ziel (e.tx, e.ty)
  2. Ausweichen – alle 0,15 s, wenn die Ausweich-Abklingzeit abgelaufen ist:
     gibt es ein Spielergeschoss, das von unten kommt, in höchstens 0,45 s eintrifft und seitlich näher als r + 12 liegt?
     dann Ziel = 70 px zur freieren Seite, 0,3 s lang Tempo × 1,8, Abklingzeit neu setzen
  3. Fliegen:
     Wunschgeschwindigkeit = (Ziel − Position) / 0,25, gekappt auf Höchsttempo der Stufe
     e.v += (Wunsch − e.v) × min(1, dt / tau);   Position += e.v × dt
```

| Stellgröße | Stufe 1 | Stufe 2 | Stufe 3 |
|---|---|---|---|
| Höchsttempo | 100 % | 80 % | 62 % |
| Trägheit `tau` | 0,35 s | 0,45 s | 0,60 s |
| Ausweich-Abklingzeit | 1,4 s | 2,4 s | weicht nicht mehr aus |

Wunsch-x je Typ: `gegenueber` (stellt sich in die Spalte des Spielers – und damit in dessen Schüsse), `versetzt` (90 px daneben), `mitte`. Gegen Strahlwaffen zählt als „Geschoss im Anflug", wenn der Strahl ihn 0,5 s am Stück trifft. Die Waffen laufen über eigene Zeitgeber, unabhängig von der Bewegung. Rechenaufwand: eine Schleife über die Spielergeschosse alle 0,15 s je Zwischengegner; es gibt nie mehr als einen gleichzeitig.

Gelände: Zwischengegner überfliegen es wie alle Gegner, und Schüsse enden am Gelände. Deshalb erscheinen sie **nie während eines Gangs oder einer Plattform** (er wäre über einer Wand unangreifbar). Meteoritenfelder sind erlaubt.

### 4.3 Die fünf Typen

| | **Sichel** | **Rottenführer** | **Köcher** | **Brennglas** | **Strudel** |
|---|---|---|---|---|---|
| Idee | Duellant, der einem gegenübertritt | Spiegelbild des Spielers: Anführer mit eigenen Wingmen | Raketenträger | Strahlwerfer | zieht alles zu sich |
| Form | Halbmond, Spitzen nach unten, Bugkanone in der Mitte | Pfeil mit breitem Heck, zwei kleine Begleiter schräg dahinter | gedrungener Block mit zwei Raketenkästen an den Seiten | Linse mit zwei Kühlrippen | Scheibe mit fünf gebogenen Schaufeln, dreht sich |
| Farbe | Messing `#e8c46a` | Lachsrot `#ff6f7d` | Rostbraun `#c9773d` | Weißgold `#ffe9a8` | Azur `#1fa3ff` |
| Radius / Tempo / hpK | 28 / 150 / 0,9 | 26 / 160 / 1,0 | 32 / 110 / 1,15 | 28 / 130 / 1,0 | 30 / 120 / 1,1 |
| Wunschabstand, Wunsch-x | 200–300, `gegenueber` | 220–320, `versetzt` | 300–380, `mitte` | 240–340, `versetzt` | 180–260, `mitte` |
| Waffen | zwei Sichelkanonen (Zielschuss-Paar alle 1,6 s), Bugkanone (Fünferfächer alle 3 s) | Anführer: Dreiersalve gezielt alle 2 s. Zwei Begleiter (je 3 Drohnenleben, einzeln abschießbar) folgen ihm wie Wingmen dem Spieler und feuern senkrecht. | je Kasten eine **Lenkrakete** alle 3,2 s (Ableger „Spürer": 0,5 Drohnenleben, abschießbar, lenkt 1,6 rad/s, brennt nach 4 s aus); dazu Sprenggranate alle 4 s | **Schwenkstrahl**: 0,9 s Warnlinie, dann 1,2 s Strahl, der 35° überstreicht (20 × `dmgMul`); dazwischen Dreierfächer aus den Rippen | **Sog**: 1,2 s Ankündigung, dann 2,5 s Zug auf Spieler und Drops (90 px/s); währenddessen Geschossring mit Lücke, alle 7 s. Dazwischen Zielschüsse. |
| Ankündigung der Hauptwaffe | Kanonenmündung leuchtet 0,4 s | Begleiter blinken vor ihrer Salve | Kastenklappe öffnet sich 0,5 s, Rakete zieht eine Spur | Warnlinie zeigt Start und Schwenkrichtung (Pfeil) | Ringe laufen von außen auf ihn zu, Schaufeln drehen schneller |
| Gegenmittel | seitlich versetzt bleiben, dann steht er in den Schüssen | Begleiter zuerst – oder den Anführer, dann fliehen sie | Raketen abschießen oder ausbrennen lassen (enge Kurven) | gegen die Schwenkrichtung hinter den Strahl fliegen | gegen den Sog anfliegen und die Lücke im Ring suchen; nicht unter ihm stehen |
| **Stufe 2** (unter ~66 %) – man sieht | linke Sichelspitze abgebrochen, Bruchkante glüht, Funken | ein Begleiter explodiert mit, Riss über das Heck | linker Raketenkasten abgesprengt, offene Halterung, Funken | Linse gesprungen (zwei Risslinien), eine Rippe fehlt | zwei Schaufeln fehlen, Drehung eiert |
| Stufe 2 – schwächer | nur noch eine Sichelkanone | nur noch 1 Begleiter, keiner wird ersetzt | halbe Raketenzahl | Strahl schwenkt nicht mehr (steht), kein Fächer | Sog 60 px/s und 1,8 s |
| **Stufe 3** (unter ~33 %) – man sieht | zweite Spitze weg, nur noch Mittelstück; Rumpf dunkel mit Glutrissen, Rauchfahne | kein Begleiter, ein Triebwerk aus, Schieflage | zweiter Kasten weg, Rumpf aufgerissen, Rauch | Linse flackert, zweite Rippe weg, Rauch | nur noch zwei Schaufeln, Kern blinkt unregelmäßig |
| Stufe 3 – schwächer | nur Bugkanone, Dreier- statt Fünferfächer | allein; statt Salven alle 5 s ein **Rammanflug** mit 0,8 s Ziellinie (ausweichbar) | nur noch Granaten | Strahl nur 0,5 s und halb so breit | kein Sog mehr, nur Zielschüsse |

Gemeinsame Zeichen der Stufen (zusätzlich zu den fehlenden Teilen):

| | Stufe 1 | Stufe 2 | Stufe 3 |
|---|---|---|---|
| Körper | vollständig | ein Teil fehlt, 2–3 dunkle Risslinien mit glühendem Rand | zwei Teile fehlen, Einfärbung halbiert, Glutrisse `#ff8a3d` |
| Kernlicht | ruhig | flackert | blinkt unregelmäßig |
| Funken / Rauch | – | 3 Funken/s an der Bruchstelle | 8 Funken/s, dünne dunkle Rauchfahne (höchstens 8 Punkte, nicht additiv) |
| Triebwerk | alle an | eines aus | eines aus, Schieflage 0,15 rad, leichtes Trudeln |
| Neonkante | 100 % | 80 % | 60 %, flackernd |

Stufenwechsel: 0,8 s Taumeln (feuert nicht, driftet zurück), das abgebrochene Teil fliegt als harmloses Trümmerstück weg, Ring, Erschütterung 5, eigener Klang. Die drei Zustände werden wie alle Körper vorab als Sprites gezeichnet (`buildSprites`).

### 4.4 Auftritt, Ablauf, Belohnung

| Punkt | Regel **[V]** |
|---|---|
| Häufigkeit | 1 je Mission in Mission 1, sonst 2 (Abschnitt 5). Nie zwei gleichzeitig, nie im Gang, nie über Plattformen, nie zusammen mit dem Boss. |
| Ankündigung | 1,8 s vorher: Banner „KONTAKT · SICHEL" (eigene Farbe; „WARNUNG" bleibt dem Boss), eigener Klang, Pfeil am oberen Rand an der Einflugstelle. Er gleitet mit Lichtkranz herein und feuert erst nach der Ankunft. |
| Laufende Wellen | Die Missionsuhr läuft weiter (Wellen und Gelände bleiben im Takt). Im Wellenplan steht nach jedem Auftritt ein **Fenster** (`win`, 12–16 s), in dem nur leichte Wellen liegen dürfen: höchstens 6 Drohnen/Jäger, keine Gruppe, kein Träger. Eine Startprüfung meldet Verstöße. |
| Verweildauer | Nach `stay` Sekunden (28 in Mission 1, sonst 35) oder wenn Gelände naht, zieht er nach oben ab: Banner „… ZIEHT AB", keine Belohnung. Hat die Mission einen zweiten Auftritt desselben Typs, kommt er **mit seinem Restleben und seiner Stufe** zurück. |
| Boss | Der Boss erscheint nicht, solange ein Zwischengegner lebt (Bedingung neben `terrainBusy` in `update`). |
| Tod | Explosion Stufe 3 aus `VFX.md`, dazu zwei Nachexplosionen; eigene Geschosse verschwinden, Begleiter und Spürer sterben mit. |
| Belohnung | 80 Credits × `creditMul` (Panzer 40, Brutschiff 60, Goliath 150) und ein **sicherer Drop** an der Absturzstelle, mit 60 % statt 30 % Chance auf eine Waffe. |

### 4.5 Was im Programm dafür eine Ausnahme braucht

- `update`, Zusammenstoß: neues Merkmal `e.elite` wird wie `e.boss` behandelt (nicht zerstört, 25 statt 18, `p.inv = 0.7`); der Schutzimpuls-Zweig zerstört ihn nicht.
- `update`, Boss-Bedingung: wartet auf `S.elite == null`.
- `kill`: Zweig für Zwischengegner (Belohnung, sicherer Drop, Aufräumen); der Boss-Zweig tötet Zwischengegner mit, falls doch einer lebt.
- `hud`: unverändert – gerade kein Balken.

---

## 5. Verteilung auf die sechs Missionen

Zeiten sind Vorschläge und richten sich nach dem heutigen Wellen- und Geländeplan (freie Abschnitte ohne Gang und Plattform). Grundsatz für die heutigen Wellen: **Sie bleiben in Art und Menge erhalten und werden in Gruppen umgeschrieben** – die Gegnerzahl je Mission ändert sich um höchstens ±10 %; für jedes Zwischengegner-Fenster entfällt oder verschiebt sich eine schwere Welle.

| Mission | neue Typen (zuerst allein) | Formationen und Gruppen | Zwischengegner (Zeit) | was aus den heutigen Wellen wird |
|---|---|---|---|---|
| 1 Trümmerfeld | keine neuen. Kamikaze mit Sprengladung, Panzer mit Granate. | Drohnen als `kette` (t 1, 5) und `zange` (t 29); Jäger als `keil` (t 9, 19) | **Sichel** bei t ≈ 40, einmal | Alle 14 Wellen bleiben; die Schützen von t 44 rücken auf t 54 (Fenster 40–54), der Panzer auf t 58. |
| 2 Ionen-Nebel | **Elster** (t ≈ 11, allein, bringt einen Drop mit) | `sturmkeil` statt des einzelnen Panzers (t 17); `zangenjagd` (t 43); `beutezug` (t 62) | **Sichel** t ≈ 28, **Rottenführer** t ≈ 55 | Querläufer-Paare bleiben; Kamikaze-Welle t 25 entfällt für das erste Fenster, Panzer-Paar t 58 rückt auf t 70. |
| 3 Zitadelle | **Klette** (t ≈ 7: zwei allein, mit Hinweis; t ≈ 38: `klettenschwarm`) | `wand` aus Drohnen mit Lücke (t 17, 50); `sturmkeil` (t 26, 45); Spalter bleiben lose | **Rottenführer** t ≈ 31, **Köcher** t ≈ 62 | Kamikaze-Wellen t 31 und t 54 werden kleiner (je 6), Panzer t 64 rückt auf t 76. |
| 4 Minengürtel | **Koppler** (t ≈ 28: ein Paar allein; t ≈ 60: `sperrriegel`) | Bollwerke als Spitze eines `keil` (t 56); Minenleger bleiben lose | **Köcher** t ≈ 53 (zwischen Plattformen und zweitem Feld), **Strudel** t ≈ 96 (nach dem Feld, vor Arachne) | Bollwerk-Einführung t 48 bleibt allein; Querläufer t 53 entfallen für das Fenster; Schlusswellen t 79–86 bleiben. |
| 5 Schwarmträger | **Hüter** (t ≈ 6: ein Hüter hinter vier Drohnen; t ≈ 60: `schirmzug`) | `geleit` statt der zwei Brutschiffe (t 56); in den Gängen nur lose Wellen in Spalte 0,5 wie heute | **Brennglas** t ≈ 51 (Atempause zwischen den Gängen), **Rottenführer** t ≈ 98 (nach dem zweiten Gang) | Gangwellen unverändert; Spalter t 62 rücken hinter das Fenster. |
| 6 Schlund | keine neuen; alles im Verbund. Brutschiff mit Kletten als Ladung (t ≈ 101). | `geleit`, `schirmzug`, `sperrriegel`, `klettenschwarm`, `zangenjagd` im Wechsel | **Brennglas** t ≈ 74 (letzte Atempause), **Strudel** t ≈ 116 (nach dem Schlussansturm, vor Erebos) | Gang- und Geröllwellen bleiben; Jäger t 82 werden zur `zangenjagd`; Schlussansturm t 97–114 bleibt, Bollwerke mit Hüter. |

**Mission 1 bleibt mit der Startpistole schaffbar:**
- Keine neuen Typen, keine Kletten, kein Hüter; nur ein Zwischengegner, und zwar der einfachste (zwei gut angekündigte Waffen, stellt sich selbst in die Schusslinie).
- Sichel in Mission 1: 900 × 0,20 × 0,9 = 162 Leben = 17 Pistolenschüsse; `stay` 28 s – wer ihn nicht schafft, wird nicht aufgehalten.
- Formationen aus Drohnen und Jägern sind für die Pistole günstiger als lose Folgen: Die Ziele stehen dichter, und es gibt den Gruppenbonus.
- Der überarbeitete Kamikaze ist früher erkennbar (Blinken) und explodiert nur, wenn man ihn nah heranlässt; die Granate des Panzers ersetzt drei schnelle Geschosse durch ein langsames mit Zielkreis.
- Abnahme: Der Zeitraffer-Lauf mit Pistole und ohne Unverwundbarkeit (`?test=0&sim=300&god=2`) muss weiter gewinnen, mit höchstens 15 s mehr als heute (laut `QM.md` 121 s).

---

## 6. Aufgaben für Umsetzer

Gemeinsames:
- **Zielstruktur** nach `ARCHITEKTUR.md` 2.2 und 2.8. Daten: `js/data/world.js` (Typen, Formationen, Gruppen, Zwischengegner), `js/data/levels.js` (Wellen). Verhalten: `js/game/enemies.js` (Tabellen `game.AI`, `game.FIRE`). Zeichnung: `js/gfx/enemies.js`, Silhouetten in `js/gfx/shapes.js`, Sprites in `js/gfx/textures.js` (`buildSprites`). Spielerseite (Rammen, Schwächung): `js/game/combat.js`. Dev-Parameter: `js/dev.js`.
- **Voraussetzung:** mindestens R2 (Engine aufgeteilt), besser R5 (`game.AI`/`game.FIRE` als Tabellen – die Formationen brauchen Feuern getrennt von Bewegung). Auf dem heutigen `main` liegt alles noch in `js/game.js` und `js/data.js`; die genannten Funktionsnamen gelten dort ebenso.
- **Neue Datei:** Die Zwischengegner passen nicht mehr in `js/game/enemies.js` (Grenze 400 Zeilen). Vorschlag `js/game/elites.js` mit Tabelle `game.ELITE_AI`; das ändert `index.html` und braucht die Zustimmung des Architekten.
- **Zufall:** Simulation nur über `SP.rng`. Wer Daten ändert, erneuert `tools/soll.txt` im selben Commit; der Fingerabdruck wird um `FORMATIONS`, `GROUPS`, `ELITE`, `ELITES` erweitert.
- **Abnahme** immer per Zeitraffer und Standbild; `&seed=1` anhängen, sobald R0 es bietet. Keine Aufgabe ändert `js/ui/*` oder `js/audio.js`; fehlende Klänge werden im Bericht für den Sound-Agenten gelistet (Anheften, Ruck, Abfallen, Kontakt-Ansage, Stufenbruch, Abzug, Sog, Lichtbogen).

**Neue Dev-Parameter** (alle in Aufgabe G1, Kopfkommentar ergänzen):

| Parameter | Wirkung |
|---|---|
| `?live=1` | Testgelände scharf: Gegner feuern, Schaden zählt (heute sind `canFire` und `hurt` dort abgeschaltet). |
| `?as=<idx>` | Testgelände übernimmt `hpMul`, `dmgMul` und Boss der Mission `idx` (für die Lebensformel). |
| `?spawn=klette:4` | setzt bei t = 1 s den Typ in der Anzahl ins Testgelände; mehrere mit Komma. Ersetzt die endlosen Übungsziele. |
| `?form=keil:jaeger:5` | eine Formation aus einem Typ. |
| `?group=geleit` | eine benannte Gruppe. |
| `?elite=sichel:2` | ein Zwischengegner, wahlweise direkt in Stufe 2 oder 3. |
| `?shake=1` | Der Zeitraffer-Pilot rüttelt, sobald eine Klette sitzt (sonst blieben sie im Zeitraffer ewig haften). |

### G1 – Gruppen und Formationen als Daten, Dev-Parameter

- **Ziel:** Wellen können Formationen und Gruppen sein; das Testgelände kann gezielt Gegner zeigen. Noch keine neuen Typen, kein Level geändert.
- **Dateien und Funktionen:** `js/data/world.js` (`SP.FORMATIONS`, `SP.GROUPS` nach 3.1). `js/game/enemies.js`: Wellenaufbau aus `G.start` als `buildQueue(L)` (nimmt alle vier Schreibweisen), neu `spawnGroup(q)`, `formPos(F, i)` (Bahn + Platz), `updateForms(dt)` (Leitpunkt, Aufrücken, Auflösen, `kernLoss`, Gruppenbonus), Bewegungsart `game.AI.slot`; in der Gegner-Schleife von `update` gilt: gebunden → `slot`, sonst eigenes Verhalten. `js/dev.js`: die Parameter der Tabelle oben; `SP.game.test.spawn(...)`.
- **Abgrenzung:** `SP.LEVELS` bleibt unverändert, alte Schreibweise läuft bildgleich weiter (Zeitraffer-Titel der Standardprüfung ohne Abweichung). Keine Änderung an `kill`, `hurt`, Bossen, Gelände.
- **Abnahme:** `?test=test&form=keil:jaeger:5&sim=3&god=1` zeigt im Standbild ein V aus fünf Jägern; `…&form=kreis:drone:6&sim=4` einen Ring; `…&form=wand:drone:8&sim=3` eine Reihe mit Lücke; `…&group=sturmkeil&mods=gewehr&sim=8` zeigt nach Abschüssen einen aufgerückten Keil; `?test=0&sim=300&god=2` gewinnt wie zuvor.

### G2 – Überarbeitete und neue normale Typen (ohne Klette)

- **Ziel:** Kamikaze mit Sprengladung, Panzer mit Sprenggranate, Brutschiff mit wählbarer Ladung; neu Koppler, Elster, Hüter – jeweils mit Ankündigung nach 2.1.
- **Dateien und Funktionen:** `js/data/world.js` (Einträge in `SP.ENEMIES`, alle Zahlen dort). `js/game/enemies.js`: `game.AI.home` (Zündung), neue Feuerart `game.FIRE.granate` (Granate als Gegnergeschoss mit Zielpunkt und Zerplatzen), `game.AI.carrier` (liest `bay.type` der Gruppe), neu `game.AI.coupler` samt Bogenprüfung gegen den Spieler, `game.AI.thief` (greift in `S.pickups`), `game.AI.warden` (setzt `e.ward` an Geschützten); `damage` in `js/game/combat.js` wertet `e.ward` aus (eine Zeile). `js/gfx/shapes.js` (drei Silhouetten), `js/gfx/enemies.js` (`enemyDraw.kamikaze`, `.panzer`, `.koppler`, `.elster`, `.hueter`: Blinken, Zielkreis, Lichtbogen, getragener Drop, Verbindungslinien).
- **Abgrenzung:** keine Leveländerung; Hydra erzeugt weiter Kamikaze – ihr Kampf wird im Bericht mit einem Zeitraffer-Lauf belegt. Keine Änderung an Bossen.
- **Abnahme:** `?test=test&live=1&spawn=kamikaze:3&sim=4&god=1` zeigt mindestens einen blinkenden Kamikaze mit Ring oder eine Explosion; `…&spawn=panzer:1&sim=6` Granate mit Zielkreis; `…&form=paar:koppler:2&sim=5` zwei Knoten mit Bogen; `…&spawn=elster:1&sim=5` eine Elster mit getragenem Drop; `…&group=schirmzug&sim=5` Linien vom Hüter zu drei Schützen; `?test=1&sim=400&god=1` gewinnt (Hydra).

### G3 – Klette: Anheften, Schwächen, Abschütteln

- **Ziel:** Der Anhefter nach 2.2, vollständig und mit Tasten, Maus und Touch abschüttelbar.
- **Dateien und Funktionen:** `js/data/world.js` (`SP.ENEMIES.klette` mit allen Zahlen aus 2.2: Obergrenze, Schwächung, Ruckschwelle, Zeitfenster). `js/game/enemies.js`: `game.AI.cling` (Treiben, Ducken, Sprung, Betäubung, zweiter Versuch). `js/game/combat.js`: im Zusammenstoß-Zweig von `update` die Ausnahme „anheften statt rammen" (Schiff und Wingmen), neu `shakeTick(dt)` (Ruckzählung aus `p.vx`/`p.vy`), Schwächung beim Berechnen von `vmax`, Kühlung und Schildaufladung, Abwurf in `useSkill`, Wingman-Feuer aussetzen; `S.p.cling` als Liste. `js/gfx/render.js` (Ebene `player`: Kletten am Schiff, Doppelpfeil), `js/gfx/shapes.js`, `js/gfx/enemies.js`. `js/game/core.js`: `G.simulate` rüttelt bei `shake=1`.
- **Abgrenzung:** keine Leveländerung; keine neuen HUD-Elemente; Schiffswerte in `SP.shipStats` bleiben unberührt (die Schwächung wirkt nur im Flug).
- **Abnahme:** `?test=test&live=1&spawn=klette:4&sim=6&god=1` – Standbild zeigt Kletten am Schiff und den Doppelpfeil, der Titel meldet die Zahl (`simulate` gibt `cling` mit aus); dasselbe mit `&shake=1` meldet `"cling":0`; mit `&grant=wing,wing` trägt ein Wingman eine Klette und ist nicht zerstört; `?selftest=1` unverändert. Von Hand zu prüfen und im Bericht zu nennen: Abschütteln mit Tasten, Maus und Finger.

### G4 – Zwischengegner: Grundlage, Sichel, Rottenführer

- **Ziel:** Frei fliegende Zwischengegner mit Lebensformel, drei Zerstörungsstufen, Auftritt, Abzug und Belohnung; die ersten zwei Typen.
- **Dateien und Funktionen:** `js/data/world.js` (`SP.ELITE` mit allen Regeln aus 4.1/4.4, `SP.ELITES.sichel`, `.rotte`). Neu `js/game/elites.js`: `spawnElite(id, x)`, `eliteHp(id)`, `eliteMove(e, dt)` (4.2), `eliteStage(e)` (Bruchstellen mit Streuung, Taumeln), `eliteLeave(e)`, `game.ELITE_AI.sichel`, `.rotte` (Begleiter als eigene kleine Gegner mit Folgeverhalten). `js/game/enemies.js`: `buildQueue` kennt `elite`, Startprüfung der Fenster (`win`). `js/game/combat.js`: Zusammenstoß und Schutzimpuls nach 4.5, Zweig in `kill`. `js/game/core.js`: Boss-Bedingung in `update`. `js/gfx/textures.js` (`buildSprites`: drei Zustände je Typ), `js/gfx/enemies.js` (Zustandswahl, Risse, Funken, Rauch, Einflugpfeil), `js/gfx/fx.js` (Banner „KONTAKT", je Effekt eine Zeile in `game/*`).
- **Abgrenzung:** keine Lebensanzeige, `js/ui/hud.js` bleibt unberührt; keine Leveländerung; Bosse unverändert.
- **Abnahme:** `?test=test&live=1&as=0&elite=sichel&sim=4&god=1` zeigt die Sichel vollständig, `…elite=sichel:2…` mit einer fehlenden Spitze, `…elite=sichel:3…` als Mittelstück mit Rauch – drei auf den ersten Blick verschiedene Standbilder, in keinem ein Balken; `…&elite=rotte&mods=gewehr,streu&sim=40` endet mit einem Drop im Bild oder in `loot`; `…&elite=sichel&sim=45` mit abgeschalteten Waffen (dafür `SP.game.toggleWeapon` vor dem Zeitraffer aufrufen) meldet keinen Zwischengegner mehr (abgezogen); Titel enthält das Startleben (162 bei `as=0`).

### G5 – Köcher, Brennglas, Strudel

- **Ziel:** Die drei übrigen Zwischengegner mit Lenkraketen, Schwenkstrahl und Sog.
- **Dateien und Funktionen:** `js/data/world.js` (`SP.ELITES.koecher`, `.brennglas`, `.strudel`; Ableger `SP.ENEMIES.spuerer`). `js/game/elites.js` (`game.ELITE_AI.*`). `js/game/enemies.js` (`game.AI.seeker` für den Spürer). `js/game/combat.js` (Sog als Zusatzgeschwindigkeit auf Spieler und Drops, eine klar benannte Stelle im Flugblock). `js/gfx/shapes.js`, `js/gfx/textures.js`, `js/gfx/enemies.js` (Warnlinie mit Schwenkpfeil, Sogringe, Raketenspur).
- **Abgrenzung:** nutzt die Grundlage aus G4 unverändert; der Schwenkstrahl ist eine eigene Regel, nicht die Lanze des Erebos.
- **Abnahme:** je Typ drei Standbilder der Stufen wie in G4; `…elite=brennglas&sim=6` zeigt Warnlinie oder Strahl; `…elite=strudel&sim=9` zeigt Sogringe, und die Position des Schiffs im Titel weicht vom Lauf ohne Strudel ab; `…elite=koecher&sim=6` zeigt mindestens einen Spürer mit Spur.

### G6 – Missionen 1–6 umschreiben

- **Ziel:** Die Verteilung aus Abschnitt 5 steht im Wellenplan; alle Missionen bleiben gewinnbar.
- **Dateien und Funktionen:** `js/data/levels.js` (nur `waves`; `terrain` unverändert), `tools/soll.txt`. Meldung an den Anforderungen-Agenten für `SPIELDEFINITION.md` Abschnitt 4.
- **Abgrenzung:** keine Programmänderung. Reicht ein Datenfeld nicht, im Bericht melden statt selbst ergänzen. Werte der Typen bleiben; Feinabstimmung macht das Balancing danach.
- **Abnahme:** Startprüfung meldet kein verletztes Fenster und keinen Zwischengegner während Gang oder Plattform; `?test=0&sim=300&god=2` gewinnt in höchstens 15 s mehr als vor der Aufgabe; Läufe Nr. 3–7 der Standardprüfung gewinnen; je Mission ein Standbild mit Zwischengegner (`?test=<idx>&sim=<Zeit aus Abschnitt 5 + 4>&god=1`) und eines mit einer Formation; Gegnerzahl je Mission im Bericht vorher/nachher.

**Reihenfolge:** G1 → (G2 ‖ G4) → G3 → G5 → G6. G2 und G3 ändern beide den Zusammenstoß-Zweig und laufen nacheinander; G4 und G3 ebenfalls. Danach: Balancing (Leben, Schaden, Credits, Gruppenbonus), Sound (Klangliste), VFX (Farben, Stufenbilder), QM.

---

## 7. Offene Entscheidungen und was nur ein Mensch beurteilen kann

**Für den Auftraggeber**

1. **Klette und Wingmen:** Vorschlag: Die Klette setzt sich auf einen Wingman und legt ihn lahm, zerstört ihn aber nicht. Das weicht von „ein Wingman wird durch so einen Treffer zerstört" ab. Alternative: normale Rammregel – dann vernichtet ein Schwarm leicht alle Wingmen.
2. **Skills werfen Kletten ab:** Vorschlag ja. Wörtlich gewünscht war „nur durch Hin-und-her-Fliegen".
3. **Womit schwächt die Klette?** Vorschlag Tempo und Kühlung, bei drei Stück zusätzlich kein Schildaufladen; kein direkter Schaden. Alternativen: Energieabzug oder Schildabbau.
4. **Laufen die Wellen während eines Zwischengegners weiter?** Vorschlag ja, mit leichtem Fenster im Plan (einfach, Gelände bleibt im Takt). Alternative: Missionsuhr anhalten – ruhigeres Duell, aber Gelände und Wellen müssten gemeinsam stehen bleiben.
5. **Abzug nach Zeit und Rückkehr mit Restleben** – oder bleibt er, bis er zerstört ist?
6. **Schadenszahlen** an Zwischengegnern verraten den zugefügten Schaden, nicht das Restleben. Lassen oder dort abschalten?
7. **Überarbeitung von Kamikaze und Panzer** ändert Mission 1 und den Hydra-Kampf. Einverstanden?
8. **Zählweise:** Mine, Scherbe und Spürer als Ableger, Meteorit und Geschütz als Gelände zählen nicht zu den 15. In Ordnung?
9. **Gruppenbonus** (25 % Credits für vollständig zerstörte Gruppen) und die Belohnung der Zwischengegner (80 Credits, sicherer Drop) – gewünscht?
10. **Schutzimpuls gegen Zwischengegner:** 15 % Leben statt Zerstörung.
11. **Namen** (Klette, Koppler, Elster, Hüter; Sichel, Rottenführer, Köcher, Brennglas, Strudel) und Farben.
12. **Neue Datei `js/game/elites.js`** – Entscheidung des Architekten.

**Nur ein Mensch kann beurteilen**

- ob sich das Abschütteln mit dem Finger gut anfühlt und ob Rucke zuverlässig erkannt werden (Schwelle 45 %, Fenster 0,6 s sind geschätzt);
- ob Kletten Spaß machen oder nerven – vor allem zusammen mit Geschosshagel und im Gang;
- ob das Ausweichen der Zwischengegner fair wirkt oder wie Schummeln, und ob sie mit langsamen Waffen (Raketen, Energieblasen) noch gut zu treffen sind;
- ob die drei Zerstörungsstufen im Getümmel und mit Bloom auf einen Blick erkennbar sind;
- ob der Sog des Strudels im Meteoritenfeld beherrschbar bleibt;
- ob Formationen lesbar bleiben, wenn mehrere zugleich im Bild sind, und ob das Tempo der Missionen mit zwei Zwischengegnern stimmt;
- die Leistung auf einem echten Handy mit Formation, Zwischengegner und vielen Geschossen.

Nicht geprüft: Alles in diesem Dokument ist aus dem Code abgeleitet. Kein Wert wurde simuliert, kein Bild gesehen.

---

## 8. Gebaut: neue Gestalten, Bosse, Waffenträger und Beute

Stand 23.12.2026. Vorgabe des Auftraggebers: Gegner und Endgegner sollen sich deutlich unterscheiden, coole Waffen benutzen, die auch der Spieler hat, und genau diese fallen lassen. Dieser Abschnitt beschreibt, was im Spiel ist; die Abschnitte 1 bis 7 sind der ältere Entwurf.

### 8.1 Dateien

| Datei | Inhalt |
|---|---|
| `js/gfx/enemy-art.js` | Gestalt der normalen Gegner aus vorgerenderten Teilen, Schräglage, Malhilfen |
| `js/gfx/boss-art.js` | Gestalt der sechs Bosse mit Schäden je Phase |
| `js/gfx/enemy-shots.js` | Geschossformen, Strahlen, Fäden, montierte Waffen, Zeichen für Wirkungen |
| `js/game/hits.js` | Trefferflächen aus mehreren Kreisen (`sys.setHits`, `near`, `ray`) |
| `js/game/enemy-weapons.js` | Waffen laden, ankündigen, abfeuern; Strahlen (`S.ebeams`); Beute; Elite |
| `js/data/arms.js` | alle Werte: wer trägt was, Schaden, Ankündigung, Quoten, Wirkungen |
| `js/data/encounters.js` | zusätzliche Wellen mit neuen Typen und Elitegegnern |
| `js/model/foes.js` | `SP.gegnerTauglich`, `SP.gegnerDrop` (Namen wie in `WAFFEN.md` 5.6) |
| `tools/gegner/` | Gegnerschau: Farbblatt, Schattenrisse, Flugbilder, Bildzeit |

### 8.2 Bosse

Signaturwaffen (`js/data/signatur.js`, Angriff `js/game/signatur.js`, Beute `js/model/signatur.js`). Sie stehen in `SP.ARMS.boss` an erster Stelle; `e.arms` der Boss-KI enthält nur die übrigen, `e.sig` die Signaturwaffe.

| Boss | Waffe | Bausteine | Angriff ab Phase 2 (Vorform in Phase 1) |
|---|---|---|---|
| Goliath | Schmiedeschlag | Schnellfeuer, Streulauf, Feuer, Stoßwelle | neun Feuerwellen auf drei Bahnen: hin, her, wieder hin (Phase 1: sechs in eine Richtung). Jede Welle zeigt ihre Bahn 0,55 s vorher, an den Wendepunkten kommt eine Pause dazu (`SP.SIG.schmiede`) |
| Hydra | Hydrabiss | Energieblase, Pendellauf, Suchdrohnen, Elektro | drei suchende Kugeln, durch Blitze verbunden (zwei ohne Blitz) |
| Leviathan | Tiefenecho | Pendellauf, Energiestrahl, Elektro, Stoßwelle | schwenkender Strahl, unter dem zwei Ringwellen aufbrechen (eine Ringwelle) |
| Arachne | Spinnennetz | Scharfschützengewehr, Streulauf, Laser, Elektro | drei Bahnen zugleich, danach Blitzfäden dazwischen (eine Bahn) |
| Matriarchin | Glutbrut | Energieblase, Feuer, Suchdrohnen, Stoßwelle | vier suchende Samen, die als Ringe platzen (zwei) |
| Erebos | Schwarze Sonne | Laser, Energieblase, Feuer, Kanone, Stoßwelle | eine große Kugel, platzt als Druckwelle mit fünf Splittern (kleiner, ohne Splitter) |
| Narziss | Kaleidoskop | Streulauf, Laser, Pendellauf, Eis, Elektro | drei gemeinsam schwingende Eisstrahlen, halten fest (einer) |
| Janus | Zwillingsgestirn | Energieblase, Pendellauf, Eis, Elektro, Stoßwelle | zwei umeinander kreisende Kugeln mit Blitz dazwischen, platzen als Ringe (ohne Blitz und Ringe) |
| Fenris | Fenrisrudel | Schnellfeuer, Scharfschützengewehr, Feuer, Pendellauf, Suchdrohnen, Elektro | fünf Bolzen abwechselnd von links und rechts, Funken zwischen nahen (drei) |
| Kronos | Stundenschlag | Streulauf, Laser, Pendellauf, Eis, Elektro, Stoßwelle | Wellen im Pendelschlag: Seite, Mitte, Seite und wieder zurück; 5 in Phase 2 und 3, 7 in Phase 4, 9 in Phase 5, die mittleren halten fest (drei) |

| Boss | Gestalt und Farbe | Bewegung | Angriffe | Schäden | Waffen |
|---|---|---|---|---|---|
| Goliath | breiter Panzerkreuzer mit zwei Drehtürmen, orange | träge | Turmsalven; Breitseite, deren Lücke an dunklen Stückpforten vorher zu sehen ist; Kanone im Bug | Platte reißt ab, linker Turm brennt aus | Flak-Batterie 2, Kanone 2 |
| Hydra | drei Schlangenhälse mit Köpfen, giftgrün | pendelt, Köpfe einzeln | jeder Kopf feuert seine Waffe; Biss auf markierter Bahn | je Phase platzt ein Kopf | Thermallanze 2, zwei Blasen-Fusionen 2 |
| Leviathan | gegliederter Wal, tiefblau | schwimmt Bögen, der Leib versperrt den Raum | Sonarring mit Lücke, schwenkender Maulstrahl, Plasmakugeln; Licht läuft vorher zum Maul | Glieder brechen auf | Breitbandstrahl 3, Plasma-Repetierer 3 |
| Arachne | kleiner gestreifter Leib auf acht Beinen, gelb | huscht ruckweise | Netz aus Knoten und Fäden (Knoten zerschießen löst den Faden), Scharfschuss mit Ziellinie | verliert Beine | Präzisionsschuss 4, Hitzestrahl 4 |
| Matriarchin | Blütenkelch, magenta | dreht sich, öffnet und schließt | zu: unverwundbar, Brut und Vorhang; offen: Spiralarme, Feuerstoß, Suchschwarm | 6, 4, 2 Blätter; schließt am Ende nicht mehr | Feuersturm 5, Drohnenschwarm 5 |
| Erebos | schwarzer Kern in drei gegenläufigen Ringen, rot | langsam | Lücken richten sich aus, dann Sonnenlanze; Geschossarme, Wände, Nova; jede dritte Nova ist eine angekündigte Schockwelle | Ringbögen brechen weg; die Korona (Schild, unten) kehrt in Phase 2 und 4 zurück | Sonnenlanze 6, Nova-Salve 6, Schockwelle 6 |

- Bewegung: Bosse folgen ihrer Bahn mit `enter` und `glide` (`js/game/bosses.js`). Die Bahnzeit `e.w` beginnt am Ende des Einflugs. Nie `e.x` direkt aus einer Zeitformel setzen; der Selbsttest K (`js/tests/bossbahn.js`) meldet jeden Sprung von Rumpf und Bauteilen.
- **Fässer des Goliath** (`SP.ZUGABE.goliath`, nur in der Kampagne): Alle 7,5 s hängt an einem Turm ein Treibstofffass, abwechselnd links und rechts. Vier Sekunden lang lässt es sich dort abschießen: 330 Schaden an Goliath, und der Turm steht 6 s still. In der letzten Sekunde blinkt es, dann fällt es auf die Stelle zu, an der das Schiff gerade ist. Im Fall lässt es sich weiter abschießen, schadet Goliath dann aber nur noch wie ein gewöhnlicher Tank.
- **Schwäche** (Feld `schwach` am Boss, `js/game/resistenz.js`): Ein Boss kann von Waffen mit einem bestimmten Baustein mehr Schaden nehmen; die Missionsvorschau nennt es dann. Zurzeit hat keiner eine (Kronos hat eine feste Resistenz, siehe unten), die von Goliath gegen die Kanone ist seit dem 26.12.2026 wieder weg.
- **Ansagen** (`SP.ANSAGE`, `js/data/ansage.js`): Im Programm steht je Angriff eine Grundzeit, `sys.ansage(e, sek, art)` macht daraus die gezeigte: mal 0,65 (Goliath 0,8), je Phase über der ersten weitere 5 % weniger, nie unter 0,35 s (`ziel`) oder 0,55 s (`voll`: bildfüllend, Wellen, Ringe, Dauerstrahlen) und nie über der Grundzeit. Strich, Aufladen, Ton und Logik lesen dieselbe Zahl. Läuft die Ansage im Abstand zweier Angriffe mit, kürzt `sys.abstand` ihn um denselben Betrag, damit die Pause nicht wächst; Kronos' Takt schlägt aus demselben Grund schneller. Alle übrigen Angriffe (Gegner, Druck, Gelände; `e` ohne Boss oder `null`) nehmen den Faktor `alle`: 0,85 in Mission 1 und 2, 0,7 ab Mission 3. Railguns zeigen sich mindestens 0,48 s (`rail`), weil sie sofort auf ganzer Länge treffen. Getragene Waffen, auch die der Wächter, lesen `sys.ansageArm`.
- **Feste Resistenz** (Feld `stoffe` am Boss): ersetzt die, die sich nach den Waffen richtet, und gilt überall. Zurzeit hat sie nur Kronos: Elektro −75 %, Licht −35 %, Feuer und Brand +25 %; eine Waffe aus mehreren Rohstoffen bekommt den Mittelwert. Vorschau, Ansage und Lebensleiste nennen beides.
- **Rücklauf des Kronos** (`ruecklauf` in `js/data/levels-end.js`, `js/game/bosses-end.js`): Beim Wechsel in Phase 3, 4 und 5 bricht er alles ab und schießt fünf versetzte Fächer. Sind genug davon am Schiff vorbei, steht die Zeit 0,8 s, dann fliegen seine Schüsse mit 0,7-fachem Tempo ihren Weg zurück, auch die, die seit höchstens 1,3 s unten hinaus sind. Dabei gewinnt er stetig Leben zurück: was er in den letzten 6 s verlor, höchstens 7 %. Eine Phase zurück fällt er nie, also gibt es höchstens drei Rückläufe.
- **Sanduhr** (Gegner `sanduhr`): Sie klappt beim Halt vor ihm auf und fängt Schüsse ab; ihr Leben ist 5,5 % von seinem, seine Resistenzen gelten für sie nicht. Zerschossen beendet sie Rücklauf und Heilung sofort, seine Schüsse lösen sich auf und er steht 1,3 s still. Zielsuchende Waffen nehmen sie zuerst. Der Flugbericht zählt den Schaden an ihr getrennt und nennt, was Kronos zurückgewonnen hat.
- **Zartere Ansagen** (Feld `zart` am Boss, `js/gfx/enemy-shots.js`): Kronos zeigt Strahlen, Wellen und Bahnen nur mit 40 % der üblichen Deckkraft, aber so lange wie sonst.
- **Korona des Erebos** (`js/game/korona.js`, Werte `SP.KORONA` und `schild` in `js/data/world.js`): Schild von 16 % des Lebens zu Beginn, 12 % mit Phase 2, 10 % mit Phase 4, lädt nie nach. Steht er bei der Rückkehr noch, wird er nur auf den neuen Wert gefüllt; überspringt ein Treffer Phasen, zählt der jüngste. Beim Bruch: 5 s lang 1,4-facher Schaden und 1,2 s kein neuer Angriff. `mitSchild` 0,8 senkt sein Leben (52 000 auf 41 600), auch im Endlosmodus. Flammenzungen um die Hülle zeigen den Vorrat, der aufgerissene Kern glüht, solange er angeschlagen ist. Selbsttest K rechnet den ganzen Kampf: Kanone 68 s, Laser 58 s, Railgun 54 s, bisher 67 s.
- **Ausweichbar**: Selbsttest Z (`js/tests/ansage.js`) schreibt alle Bosse in fünf Lebensständen mit, auch mit den Geschosswerten der höchsten Stufe des Endlosmodus, und rechnet für jeden Treffer auf ein stehendes Schiff nach, ob das langsamste Schiff nach 0,25 s Reaktion noch entkommen wäre. Dasselbe rechnet er für jeden Waffenträger jeder Mission, Stachel, Mine, Koppler, Hetzer, Zahnling, Welpe, die vier Druckarten, Verfolger, Biss und jeden Sonnensturm, jeweils auch mit 15 % schnelleren Geschossen. Beides läuft über fünf Feldhöhen (600, 622, 711, 780, 860 bei Breite 400: quer, 360 × 560 bis 412 × 915), unabhängig vom Fenster. Die Schwarze Sonne zündet deshalb auf niedrigen Feldern höher, mindestens 175 über dem untersten Platz des Schiffs.
- Strahlen: je Bossangriff ein Strahl aus dem Boss, an der angekündigten Stelle; mehrere nur als Fächer aus einer Mündung (Leviathan, Phase 3). Solange ein Strahl brennt, der nicht schwenkt, springt der Boss nicht. Selbsttest S (`js/tests/strahlen.js`), Mitschrift: Gegnerschau `m=strahl`.

**Fenris in Mission 5, der Kettenhund** (`js/game/fenris.js`, Werte `SP.FENRIS`, nur mit `kette: true` in der Mission; in „The Hunt“ und im Endlosmodus fliegt der freie Fenris):

| Phase | bis Leben | Bewegung | Angriffe | offen (Schaden × 1,5) |
|---|---|---|---|---|
| 1 angekettet | 60 % | fast auf der Stelle, zerrt | Dreiersalven; Satz in die Ketten, Splitter mit einer Lücke | nach dem Ruck |
| 2 eine Kette | 24 % | pendelt, reicht tiefer | Kettenschlag von der Seite des Schiffs her (Ausweg: zur anderen Seite), Schwung am letzten Pfeiler, Fächer | nach dem Schwung |
| 3 frei | 0 % | jagt durchs Feld | Rumpf und zwei nachgezogene Ketten; Satz nach vorn, den er selbst abbremst (er hängt nie wieder fest) | nach dem Satz |

Gespannte Ketten sind Ziele: Ein Treffer dort zählt 1,35-fach für den Boss, zusammen mit dem Rumpf im selben Bild nicht doppelt. Welche reißt, entscheidet der
Schaden an ihr; wann, das Leben des Bosses. Lose Ketten lassen Schüsse durch und treffen das Schiff.

### 8.3 Normale Gegner

- Alle Typen sind neu gezeichnet: Drohne (Greifklauen), Jäger (Sichel), Schütze (Auge in drei Klingen), Kamikaze (Torpedo), Panzer (Rammbock mit Seitenplatten), Querläufer (Schwinge), Minenleger (Käfer), Bollwerk (Muschel), Spalter (zwei Hälften mit Plasmanaht), Brutschiff (Qualle), Stachel (Nadel), Geschütz.
- Neu im Spiel: **Elster** (ab Mission 2) stiehlt kleine Upgrades, die noch im Flug liegen, nie Waffen oder Besitz. Beim Abschuss lässt sie die Beute fallen; entkommt sie, fällt die Beute von oben wieder ins Bild. **Hüter** (ab 3) schützt die drei nächsten Gegner, sie nehmen nur 35 % Schaden. **Koppler** (ab 4) ist ein Paar mit Lichtbogen.
- **Elitegegner**: 1,3-fach groß, 2,4-faches Leben, goldene Klammern, immer bewaffnet. Ein bis drei je Mission.
- Schmuckteile (Beine, Fäden, Halsdornen, Wurzeln) sind dünn und dunkel und haben keine Trefferfläche.

### 8.4 Waffen und Beute

- Wer trägt: `SP.ARMS.carry` je Mission und Typ mit Anteil. Die Waffe sitzt sichtbar am Körper, ihr Geschoss sieht aus wie beim Spieler und hat zusätzlich einen roten Rand.
- Ankündigung: Mündung lädt in Waffenfarbe auf (0,5 bis 1,3 s); Gewehr, Strahl, Flamme und Aufladung zeigen auch die Richtung. Nach 62 % der Zeit rastet die Richtung ein.
- Der Schaden hängt nicht vom Waffenschaden des Spielers ab, sondern steht je Art in `SP.ARMS.dmg`.
- Beute: Bosse lassen immer zwei ihrer Waffen fallen, Elitegegner zu 80 %, größere Träger zu 22 %, kleine zu 8 %. Ein Träger lässt nie eine fremde Waffe fallen. Freie Waffendrops sind dafür seltener (15 statt 50 %).
- Stufe: nur, was in der Mission fallen darf, und nie über der getragenen. Laser 3 in Mission 4 fällt als Stufe 2 (50 %), 1 (38 %) oder 3 (12 %).
- Abweichung von `WAFFEN.md` 5.6: Dort lässt jeder Träger sicher fallen und Träger sind selten. Hier tragen mehr Gegner eine Waffe, dafür fällt sie bei kleinen selten. Der erste Zwischengegner ist Nyx (8.7).

### 8.5 Wirkung von Treffern

Das Feld `hit: { push, stun, root, wk }` steht an Geschossen, Strahlen und Gegnern und wird mit dem Schaden weitergereicht (`sys.hurt(schaden, quelle)`). push = Stärke (1 = kräftig), stun und root in Sekunden. Was es bewirkt, legt `js/game/impact.js` fest: push 1 = `SP.IMPACT.push` Einheiten Weg.

Bossteile schleudern das Schiff (`bodyHit`): 43 bis 58 % der Feldbreite je nach Tempo und Masse des Teils, 0,38 bis 0,5 s ohne Steuerung, danach 0,9 s Berührungsschutz (Blinken), in dem Teile das Schiff nur beiseiteschieben. Normale Gegner stoßen nach ihrem Radius, jedes übrige Geschoss gibt einen kurzen Ruck ohne Steuerverlust. Bilder: Gegnerschau `m=wucht`; Selbsttest W (`js/tests/wucht.js`).

| Angriff | Wirkung | Zeichen |
|---|---|---|
| Breitseite des Goliath, Kanonenschüsse, Rammen normaler Gegner | Stoß 0,5 bis 1,8 | weiße Doppelwinkel vor dem Geschoss |
| Fäden der Arachne | Festhalten 0,6 s | hellblaue Kristalle auf der Warnlinie |

**Angriffe mit eigener Wirkung** (`wk`, seit 25.12.2026). Werte und Zuordnung: `js/data/wirkung.js`, Regeln: `js/game/wirkung.js`, Selbsttest `js/tests/wirkung.js`, Messung: `BALANCE.md` 27. Das Zeichen läuft in der Farbe der Wirkung an Warnlinie und Geschoss mit.

| Wirkung | Was sie tut | Zeichen am Angriff |
|---|---|---|
| Stunned | Steuerung und Waffen aus, so lange auch kein Schaden | violette Blitzzacken |
| Slowed | Schiff fliegt 60 % seines Tempos, neue Ansagen dauern 1,6-mal so lang | hellblaue Eiskristalle |
| Weapons offline | alle Waffen schweigen, die Fähigkeit bleibt | grünes Kreuz im Ring |
| Shield shorted | 30 % des vorhandenen Schilds verpuffen, er lädt so lange nicht nach | blauer zerbrochener Ring |
| Hooked | reißt das Schiff bis zu 95 Einheiten zum Angreifer, nie näher als 150 an ihn heran | weißer Widerhaken |

| Wer | Angriff | Wirkung | Dauer |
|---|---|---|---|
| Goliath | Bugkanone ab Phase 2 (einzige Wirkung in Mission 1) | Stunned | 0,35 s |
| Hydra | Atem des Kopfs mit der Thermal Lance, ab Phase 2 | Slowed | 1,8 s |
| Leviathan | Strahl aus dem Maul | Weapons offline | 1,8 s |
| Arachne | gezielter Einzelschuss | Hooked | 0,5 s |
| Matriarchin | Suchschwarm | Shield shorted | 4 s |
| Erebos | Sonnenlanze; Nova | Stunned; Shield shorted | 0,5 s; 4 s |
| Narziss | Strahl | Weapons offline | 1,8 s |
| Janus | Waffen mit Kälte | Slowed | 1,4 s |
| Fenris (Mission 5) | Schlag mit der losen Kette | Stunned | 0,5 s |
| Fenris (The Hunt), Kronos Phase 3 | Biss von unten | Stunned | 0,6 s |
| Kronos | Zeiger | Slowed | 2 s |
| Nyx | Precision Shot; Plasma Cannon | Weapons offline; Slowed | 1,6 s; 1,8 s |
| Mine | Druckwelle | Stunned | 0,4 s |
| Koppler | Lichtbogen | Weapons offline | 1,4 s |
| Panzer ab Mission 2 | Energieblase | Slowed | 1,2 s |
| jeder Träger einer Waffe mit Ionen | Treffer | Shield shorted | 3 s |
| jeder Träger einer Waffe mit Kälte | Treffer | Slowed | 1,4 s |
| Zwischengegner | jede zweite Salve, die Mündung zeigt es beim Laden | je nach Name, `waechter` in der Tabelle | 0,4 bis 3,5 s |

Regeln: Es läuft höchstens eine Wirkung. Nach ihrem Ende greift 5 s lang keine weitere, der Treffer zählt dann wie jeder andere. Nach jedem solchen Treffer ist das Schiff mindestens 0,6 s unverwundbar, nach einer Betäubung 0,6 s ab ihrem Ende. Schutzimpuls und Phasenmodus verhindern sie und beenden eine laufende (nicht die Betäubung, in der sich keine Fähigkeit auslösen lässt), Reflexion wirft das Geschoss zurück. Der Totalausfall (Energie 0) beendet eine laufende Wirkung und den großen Moment; in ihm und in den 0,8 s Schutz danach greift keine. Nach einer Betäubung beginnt er frühestens nach 1 s, und solange die Waffen lahmliegen, gar nicht.

### 8.6 Offen

- Klette, Gruppen und Formationen (Abschnitt 3) und die fünf Zwischengegner (Abschnitt 4).
- Nyx (8.7) in die Kampagne einbauen.

### 8.7 Nyx, der Rivale

Stand 25.12.2026, als zwei Proben unter „Scenarios“ zu fliegen (`pr-nyx1` Zwischengegner, `pr-nyx2` Endgegner), noch nicht in der Kampagne. Vorgabe: `SPIELDEFINITION.md`, „Rivale“. Werte `js/data/rivale.js`, Regeln `js/game/rivale.js`, Gestalt `js/gfx/rivale.js`, Selbsttest N `js/tests/rivale.js`, Bilder: Gegnerschau `m=nyx`.

- **Gestalt:** schwarzer Jäger mit nach vorn gepfeilten Schwingen und giftgrünen Kanten, so groß und so schnell wie das eigene Schiff. Alle Waffen sitzen sichtbar am Rumpf; die gerade lädt oder feuert, ist doppelt so groß.
- **Waffen,** alle auch für den Spieler:

| Waffe | Rolle | ab |
|---|---|---|
| Gauss Repeater | gezielte Dreiersalve mit Ziellinie | Zwischengegner, Phase 1 |
| Plasma Shot | langsamer Fächer, sperrt Raum | Zwischengegner, Phase 1 |
| Precision Shot (lädt auf) | ein schneller, schwerer Schuss, Ziellinie über das ganze Feld | Zwischengegner, Phase 1 |
| Railgun | angesagte Linie, trifft im selben Augenblick | Phase 2 |
| Plasma Cannon (lädt auf) | eine große, langsame Kugel | Phase 2 |
| Super Seeker Plasma Shot (lädt auf) | drei suchende Kugeln, so schnell und wendig wie der Seeker Plasma Shot des Spielers, wenig Schaden | Phase 3 |

- **Ablauf:** Er fliegt neben der Bahn des Spielers, feuert die leichten Waffen nacheinander in Salven und weicht Geschossen mit einem kurzen Satz aus, dann erst nach einer Pause wieder. Zum Aufladen steht er still, ein Ring in Waffenfarbe läuft voll. Danach ist er kurz offen: glühender Kern, weiße Klammern, mehr Schaden, kein Ausweichen.
- **Tarnung:** Er flimmert, bleibt aber zu sehen. Zielsuchende Geschosse, Zielwaffen, Wingmen, Entladung und Fernbeben verlieren ihn (`e.tarn`, `sys.zielRang`; Code, der sich ein Ziel merkt, prüft `tarn` selbst). Nur jetzt lädt sein Schild. Er feuert nicht. Jeder gezielte Treffer verkürzt die Tarnung (verirrte suchende Geschosse nicht); haben Treffer sie spürbar verkürzt (`tarn.stoer`), ist er danach 2,4 s lang offen. Läuft sie ungestört ab, folgt ein Überfall: Er lädt sofort nacheinander zwei schwere Waffen und feuert dabei die leichten. Treffer suchender Geschosse bringen die nächste Tarnung näher (`tarn.peil`): Mit Zielsuche allein verschwindet er öfter und kommt jedes Mal mit einem Überfall zurück. Er tarnt sich regelmäßig, bald nach dem Bruch des Schilds und beim Endgegner zu Beginn jeder Phase. Mit „Bewegung reduzieren“ steht das Flimmern still.
- **Zwischengegner:** `guard: { type: 'nyx', name, hp, zeit, cr }` an einer Etappe genügt. Mit dem letzten Rest Leben flieht er nach oben und lässt eine seiner drei Waffen fallen; kein Treffer kann ihn vorher töten.
- **Endgegner:** `boss: 'nyx'`. Beim ersten Sieg fallen alle sechs Waffen, danach zwei. Getragen werden sie auf Stufe 4, damit alle zusammen beim Verkauf höchstens die halbe Prämie bringen; der Selbsttest rechnet es nach.
- **Ausnahme:** Der Seeker lenkt anders als alle Gegnergeschosse bis zuletzt (`b.nah = 0`), so verlangt vom Auftraggeber für höchstens eine Waffe. Jedem anderen Angriff entkommt das langsamste Schiff (nachgerechnet wie in Selbsttest Z).
- **Messung** (`tools\balance\szenarien.ps1`, `nur=pr-nyx1,pr-nyx2`, Pilot 6): Zwischengegner 18 s, 1 Versuch; Endgegner mit der Ausrüstung „Mission 6 passend“ (gezielte Waffen) 71 s, 2,2 Versuche. Nur mit suchenden Waffen (`&waffen=…`) dauert der Endkampf rund 140 s, der Rumpf sinkt noch tiefer; der Messpilot gewinnt trotzdem in 1,6 Versuchen, weil er ohne Zielen freier ausweicht. Die Zahl der Versuche hängt steil am Schaden (`bossDmg` 1,25 bis 1,45 heißt 1 bis 4).

### 8.8 Gegner mit Charakter

Stand 26.12.2026. Vorgabe des Auftraggebers: lustige Typen ab Stufe 6, die man wiedererkennt wie die Hydra. Der Witz liegt allein im Verhalten. Aussehen nach Rückmeldung des Auftraggebers („Das Gesicht sollte nur sehr abstrakt sein. Und nicht niedlich.“, „Kein Kinderspiel.“): gefährlich und kantig, höchstens ein Sehschlitz, keine Augen, Brauen oder Münder. Puffer, Angler und Cuckoo sind zuerst feindliche Raumschiffe (Rumpf, Bug unten, Triebwerk, Cockpitschlitz, Plattenfugen) in der Formensprache von Gunner, Fighter, Stinger und Coupler; ihr Thema zeigt sich nur in Bauteilen und Verhalten („Die sehen alle zu wenig nach Schiffen aus.“). Dangler (Spinne) und Parrot (Fledermaus) hat er so freigegeben. Vergleich: Gegnerschau `m=tafel`. Was kommt, zeigen Form, Farbe und Licht am Gegner selbst, nie gezeichnete Linien. Werte `js/data/typen-neu.js`, Verhalten `js/game/typen-neu.js`, Bild `js/gfx/typen-neu.js`, Selbsttest T `js/tests/typen-neu.js`. Zu fliegen als Probe „New Foes“ (`pr-typen`) unter „Scenarios“; in die Missionen setzt sie die Kampagne ein. Bildfolgen: Gegnerschau `m=folge`, z. B. `?m=folge&was=puffer&schlag=0.9-1.5:0.8`.

| Kennung | Name | gedacht ab | Leben, Radius, Credits | ersetzt am ehesten |
|---|---|---|---|---|
| `puffer` | Puffer | Stufe 6 | 24, 14 (prall 30), 12 | Kamikaze, Jäger |
| `dangler` | Dangler | Stufe 6 | 16, 13, 13 | Drohne, Schütze |
| `angler` | Angler | Stufe 8 | 76, 24, 38 | Panzer, Minenleger |
| `parrot` | Parrot | Stufe 10 | 46, 18, 30 | Schütze, Bollwerk |
| `cuckoo` | Cuckoo | Stufe 11 | 52, 20, 34 | Bollwerk, Zahnling |
| `switchback` | Switchback | Stufe 8 | je Glied 13, 11, 7 (fünf Glieder) | Glutling |

- **Puffer** (Kugelfisch): bläst sich nach dem erlittenen Schaden auf, nicht nach der Zahl der Treffer. Schnellfeuer und Einzelschuss wirken damit gleich. Je praller, desto größer, röter und langsamer: Seine vier Panzerplatten fahren auseinander, dazwischen glüht der Reaktor und acht Stachelrohre kommen heraus. Eine Sekunde ohne Treffer, und er lässt den Druck in vier Strahlen ab und weicht im Zickzack zurück. Beim Abschuss zerplatzt er in 4 bis 12 langsame Stacheln, senkrecht unter ihm bleibt eine Lücke. Die Stacheln verletzen auch andere Gegner und zünden Minen. Wer ihn mit einem Schlag oder eingefroren erledigt, bekommt nur vier. Er schießt nie.
- **Dangler** (Spinne am Faden): seilt sich ruckweise vom oberen Rand ab, pendelt und klettert nach neun Sekunden wieder hoch. Vor dem Umkehrpunkt zieht sie die Beine an und ihr Warnzeichen glüht (immer mit voller Ansage, sonst lässt sie ihn aus), dann spuckt sie ein langsames Netz schräg zur Mitte (Slowed, 1,4 s). Der Faden ist ein eigenes Ziel (`danglerfaden`, nicht aufzählbar, für Zielsuche unsichtbar): Jeder Treffer trennt ihn. Dann erlischt ihr Licht und sie fällt mit schlagenden Beinen harmlos durchs Bild, reißt kleine Gegner mit und zerschellt an großen; bei einer anderen Spinne reißt dabei auch deren Faden. Der Absturz zählt als Abschuss, ihre Münzen liegen dann unten.
- **Angler** (Anglerfisch): treibt langsam herab und ist im Dunkeln kaum zu sehen. Vor ihm hängt eine falsche Münze. Sie sieht aus wie die Münzen der Mission, flackert aber, hängt an einer Leine und folgt keinem Magneten. Kommt das Schiff näher, spreizen sich die beiden Bugzangen und ihre Spitzen glühen. Wer die Münze berührt, den packen die Zangen (Schaden, Hooked). Danach bleiben sie eine Weile zu, und er hält das Schiff nicht fest. Sonst greift er nicht an. Beim Abschuss fallen echte Münzen und ein kleines Upgrade.
- **Parrot** (Papagei): flattert im oberen Drittel. Zwei Sekunden lang ist der Schnabel offen und er schluckt jeden Schuss, ohne Schaden zu nehmen; im Magazin darunter sieht man jeden einzelnen. Dann lädt er 0,8 s und spuckt genau so viele als langsamen Fächer nach unten, höchstens neun. Wer das Feuer einstellt, bekommt nichts zurück. Mit geschlossenem Schnabel und beim Spucken ist er verwundbar. Strahl, Flamme und Schnellfeuer zählen höchstens neunmal je Sekunde.
- **Cuckoo** (Kuckucksuhr): rückt je Schlag ein Stück vor, einmal je Sekunde; gibt es in der Etappe einen Takt (`takt`), folgt sie ihm mit vier Schlägen je Takt. Der Rumpf ist gepanzert wie das Bollwerk (`e.block`). Vor jedem vierten Schlag zittert es und das Schwungrad im Rumpf glüht rot; vier Lichtbögen am Rad zählen die Schläge herunter. Dann schnellt aus dem Bug eine Lanze 165 Einheiten gerade nach unten und bleibt 1,5 s draußen. Nur solange sie draußen ist, nimmt er Schaden, an der Lanze wie am Rumpf.
- **Switchback** (Gliederschiff, statt des Wyrmlings aus dem Entwurf): fünf Rumpfglieder an Kugelkupplungen, die in Schlingen von 400 Einheiten Weg durchs Feld ziehen. Jedes Glied ist ein eigener Gegner mit eigenem Leben und zählt einzeln als Abschuss. Nur das vorderste feuert, alle 2,2 s ein Schuss dorthin, wohin der Bug zeigt, höchstens 0,8 Bogenmaß neben der Senkrechten; das Rohr glüht 0,6 s vorher. Fällt ein Glied in der Mitte, öffnet das nächste seinen Bug, dreht zur anderen Seite ab und feuert nach 1,3 s selbst: aus einem Schiff werden zwei. Wer von vorn oder hinten kürzt, behält eines. Eis und Elektro an einem Glied bremsen den ganzen Zug.
