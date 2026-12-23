# Waffen-Baukasten – mechanisches Modell

Stand: 23.12.2026. Beschreibt den **Zielzustand** der Waffenmechanik: wie Bausteine zu Waffen werden, welche Eigenschaften
eine Waffe hat, wie Fusion entscheidet, dazu Rezeptbuch, Händler, Spielstand, Formeln und Aufgaben.

**Abgrenzung:** `CRAFTING.md` legt fest, *welche* 13 Grundbausteine es gibt und *was mit was* was ergibt, samt Prüftabelle
aller Zweier und Meisterrezepte (dort 3.10). Werte mit „(V)" sind Startwerte für das Balancing. Die Eigenschaftsregeln
(2.6–2.10) sind mit einem Rechenmodell über alle Rezepte durchgerechnet; die Zahlen dazu stehen jeweils dabei. Im Spiel
gemessen ist davon nichts.

**Leitsätze des Auftraggebers:**

1. Alle Waffen unterscheiden sich. Keine zwei haben dieselben Eigenschaften; sind es dieselben, dann in deutlich anderer Stärke.
2. Eine Fusion bringt zusätzliche Eigenschaften, nie nur mehr Schaden.
3. Das Ergebnis hängt von den Zutaten ab, nicht vom Weg: (a + b) + c = a + (b + c).
4. Die Fusionsregeln sind eine Rangfolge. Was keinen Sinn ergibt, geht nicht; das Spiel meldet dann nur
   **„Kombination nicht möglich"**, vorerst ohne Begründung und ohne Tipp.
5. Der Spieler soll ständig vorankommen; zehn Missionen in 1–2 Stunden.

Heutige Kennungen (stehen in Spielständen): `pistole`, `kanone` = Schnellfeuer, `gewehr` = Scharfschützengewehr, `streu`,
`laser`, `blase`, `flamme`, `welle`, `drohne`, `lader` = Kanone (aufladend). Raketen gibt es endgültig nicht mehr – auch
nicht als Aussehen.

---

## 1. Das Modell

### 1.1 Bauplan

Eine Waffe ist ein **Bauplan** mit Stufe:

| Teil | Inhalt |
|---|---|
| Bausteine | Menge verschiedener Grundbausteine. **Doppelt** steckt einer nur in den 13 benannten Meisterrezepten mit Doppelung (4.1). |
| Nutzlast | höchstens eine eingesteckte, schwächere Waffe (eigener Bauplan + Stufe). Sie bestimmt, was die Splitter tun. |
| Stufe | 1–10, Schaden ×1,2 je Stufe; bei Stufe 4, 7 und 10 zusätzlich eine stärkere Eigenschaft (2.9). |
| Upgrades | Feuerrate, Krit je Exemplar (höchstens 10 je Art). |

Aus den Bausteinen **abgeleitet**, nie gewählt: Träger, Eigenschaften mit Stärke, Schadensart, „aufladend", Name, Icon, alle
Werte.

| Art | bestimmt | Bausteine |
|---|---|---|
| **Formgeber** (`form`) | den Träger: wie die Wirkung zum Gegner kommt | Energieblase, Energiestrahl, Schnellfeuer |
| **Stoff** (`stoff`) | Schadensart und Zustand; ohne Formgeber wirkt er **roh**, in die Fläche | Licht, Feuer, Eis, Blitz |
| **Wirkung** (`wirkung`) | Schussbild, Zielen, Folgewirkung | Streulauf, Scharfschützengewehr, Wellenlauf, Suchdrohnen, Marker, Kanone |

### 1.2 Vom Bauplan zum Waffenprofil

1. **Fingerabdruck** (Träger + Eigenschaftsstärken) nach der Regelliste `SP.EIGEN.regeln` (2.7). Er allein entscheidet, *was*
   die Waffe kann.
2. **Werte:** Jede Eigenschaftsstärke hat feste Werte (2.6). Es gibt keine Sonderwerte an einzelnen Waffen vorbei am
   Fingerabdruck.
3. **Schaden** nach 7.1: alle Waffen mit gleich vielen Bausteinen sind über die sechs Einsatzlagen gemittelt gleich viel wert.
4. **Handeinträge** (`SP.MODULES` mit `from`, heute 35) behalten Kennung, Name, Farbe und Aussehen und dürfen den Schaden um
   höchstens ±10 % verschieben. Ihre Eigenschaften kommen aus denselben Regeln wie bei allen anderen.
5. **Schadensart** aus den Stoffen (`SP.PLAN.misch`, `CRAFTING.md` 3.2). Zwei unvermischte Stoffe teilen den Schaden hälftig.

Jede Trägerart hat Hitze je Geschoss (`SP.HEAT`), ein Flugverhalten (`js/game/combat.js`) und einen Maler (`js/gfx/shots.js`).

### 1.3 Fusion: die Rangfolge der Regeln

Eine Bedienhandlung (A und B zusammenlegen). Die Regeln werden **von oben nach unten** geprüft; **die erste zutreffende
entscheidet**. Stehen zwei im Widerspruch, gewinnt die höhere. Im Code ist das eine geordnete Liste (`SP.PLAN.regeln`), die
`SP.combine` durchläuft – keine Sonderfälle an anderer Stelle.

| Rang | Regel | trifft zu, wenn | Ergebnis |
|---|---|---|---|
| **1** | **Ergibt es Sinn?** | der Bauplan, der herauskäme, verstößt gegen ein Verbot aus 2.5: bei gleicher Stufe die Fusionsverbote, bei verschiedener Stufe die Nutzlastverbote | „Kombination nicht möglich" |
| **2** | **Gleiches wird besser** | gleiche Stufe, und in der Summe steckt **jeder** Baustein in gerader Zahl | derselbe (halbierte) Bauplan, **Stufe +1**. Der Normalfall: zwei gleiche Waffen. |
| **3** | **Besonderes Rezept** | gleiche Stufe, und die Summe ist ein Meisterrezept oder enthält ein Paar der Mischtabelle | dessen Eintrag: Eis + Feuer = Wasser, Sprengkopf + Energieblase = Schrapnellkopf |
| **4** | **Verschiedenes verbindet sich** | gleiche Stufe | Fusion: Bausteine werden zusammengezählt (2.7) |
| **5** | **Schwach steckt in stark** | verschiedene Stufen, und die stärkere Waffe explodiert (enthält die Energieblase) | die schwächere wird **Nutzlast** (2.3); eine vorhandene kommt ins Lager zurück |
| **6** | **Sonst nichts** | alles Übrige, z. B. Laser 2 + Streulauf 1 | „Kombination nicht möglich" |

Rang 1 steht oben, damit nichts Unsinniges entsteht, auch wenn eine tiefere Regel es erlauben würde. Rang 2 steht vor 3 und
4, damit zwei gleiche immer eine Stufe geben und nie einen Stapel. Rang 5 kommt erst bei verschiedenen Stufen infrage.

**Der Weg ist egal.** Für die Regeln 2–4 zählen nur die Summe der Bausteine und die Stufe. Deshalb gilt a + b = b + a und
(a + b) + c = a + (b + c) = (a + c) + b, soweit der Weg erlaubt ist. Ein Weg darf gesperrt sein:

| Zutaten (alle Stufe 1) | Wege |
|---|---|
| Licht, Energieblase, Streulauf | (Licht + Energieblase) + Streulauf und (Energieblase + Streulauf) + Licht ergeben beide den Photonenfächer. Licht + Streulauf geht nicht (Rang 1). |
| Laser, Laser, Streulauf | Laser + (Laser + Streulauf) ist **nicht möglich**: Für diese Doppelung gibt es kein Meisterrezept (Rang 1). (Laser + Laser) + Streulauf ist auch nicht möglich: Stufe 2 trifft auf Stufe 1, und ein Laser explodiert nicht (Rang 6). |
| Energieblase, Energieblase, Feuer | Energieblase + (Energieblase + Feuer) = **Schrapnellkopf**. (Energieblase + Energieblase) + Feuer ist Energieblase 2 mit Feuer als Nutzlast (Rang 5): keine Fusion, sondern Einstecken. |
| je zweimal Energieblase und Feuer | jeder erlaubte Weg endet beim **Sprengkopf 2**: Sprengkopf + Sprengkopf; Energieblase 2 + Feuer 2; Schrapnellkopf + Feuer (Rang 2, weil dann alles doppelt ist) |

**Die einzige Ausnahme** ist also die Nutzlast: Einstecken ist nicht Zusammenzählen. Sie ist jederzeit wieder ausbaubar und
für den Spieler am Wort „einstecken" und am Mini-Icon erkennbar.

Durchgerechnet über alle 455 Dreier- und 1820 Vierer-Zusammenstellungen der 13 Grundbausteine gleicher Stufe: keine führt auf
verschiedenen erlaubten Wegen zu verschiedenen Ergebnissen, und jede gültige Zusammenstellung ist auf mindestens einem Weg
erreichbar.

**Kosten, Upgrades, Nutzlast:** Fusion kostet nichts. Eingebaute Feuerrate- und Krit-Upgrades **gehen mit**: Sie werden je Art
zusammengezählt, was über 10 hinausgeht, kommt ins Lager. Das ist auf jedem Weg gleich und nimmt dem Spieler nie etwas weg.
Eine Nutzlast wandert bei jeder Fusion ins Lager zurück. Ein Bauplan mit k Bausteinen (doppelte zählen zweimal) auf Stufe n
enthält k · 2^(n−1) Grundwaffen, eine Nutzlast weitere j · 2^(m−1); nichts geht verloren.

### 1.4 Zerlegen – die Umkehrung

| Handlung | Ergebnis |
|---|---|
| Teilen | Stufe n → zwei Exemplare Stufe n−1 |
| Baustein herauslösen | Der Spieler wählt einen Baustein: Er kommt als Grundwaffe gleicher Stufe heraus, der Rest bleibt eine Waffe. Fällt der Formgeber weg, kommen Richtwirkungen und unverbundene Stoffe einzeln mit heraus – jeder Rest ist gültig. |
| Nutzlast ausbauen | Nutzlast liegt wieder als eigene Waffe im Lager; kostenlos, jederzeit |

Upgrades bleiben am größten Teil; passt etwas nicht, liegt es im Lager.

### 1.5 Obergrenzen (`SP.PLAN`, alle (V))

| Grenze | Wert | Zweck |
|---|---|---|
| verschiedene Formgeber / Stoffe (nach Mischen) / Wirkungen | 2 / 2 / 3 | Lesbarkeit von Name und Verhalten |
| doppelte Bausteine | nur in den 13 Meisterrezepten mit Doppelung, höchstens zweifach | jede Doppelung bleibt eine eigene Waffe mit Namen; sonst liefe sie mit der einfachen zusammen (2.8) |
| Bausteine zusammen | 8 | |
| Eigenschaftspunkte | 4 / 6 / 8 / 10 / 11 / 12 bei 1 / 2 / 3 / 4 / 5 / 6 und mehr Bausteinen, +2 für eine Doppelung, +1 je Meisterung | keine Waffe kann alles (2.7) |
| Nutzlast | 1 Ebene; höchstens 4 Bausteine; nicht aufladend; keine eigene Nutzlast; Stufe < Stufe des Trägers | keine Verschachtelung |
| Geschosse je Salve | 15 (`SP.STREU.max`) | Rechenlast, Lesbarkeit |
| Splitter | je Explosion ≤ 12, je Salve zusammen ≤ 24 (Mindestzahl 2 je Explosion); 0,45 s Lebensdauer; werfen selbst keine Splitter; treffen das auslösende Ziel nicht | keine Kettenreaktion |
| eigene Geschosse gleichzeitig | 260; darüber entstehen keine Splitter, ihr Schaden wird der Explosion als Flächenschaden zugeschlagen | Handy-Leistung |
| Dauerschaden durch Doppelung | ×1,08 | Doppeltes bringt Eigenart, nicht rohen Schaden |
| Anfälligkeit × Zustände am Gegner | Gesamtfaktor 0,25–3 | kein Einschuss-Boss durch Elemente |

---

## 2. Bausteine, Eigenschaften, Zustände

### 2.1 Datenfelder eines Grundbausteins

Ein Eintrag je Grundbaustein in `js/data/weapons.js`; neue Bausteine brauchen keinen Programmcode, solange sie vorhandene
Eigenschaften nutzen.

| Feld | Bedeutung |
|---|---|
| `art` | `form`, `stoff` oder `wirkung` |
| `eig` | Beiträge zu den Eigenschaften: `{ leit: ['brand', 2], neben: { expl: 1 } }` (2.2) |
| `doppel` | welche Eigenschaften der doppelte Baustein hebt (2.2) |
| `rang` | Platz in der festen Rangfolge der Bausteine (2.7) |
| `nutz` | was Splitter tun, wenn der Baustein in der Nutzlast steckt (2.3) |
| `schaden`, `zustand` | nur Stoffe: Schadensart und Zustand (2.4) |
| `price`, `unlock`, `color`, `look`, `pre` | wie heute; `pre` = Vorsilbe im Namen |

### 2.2 Was jeder Baustein mitbringt

**Leiteigenschaft** = seine Handschrift, geht in keiner Fusion verloren. **Nebeneigenschaften** weichen, wenn es eng wird.

| Rang | Baustein | Leiteigenschaft | Neben | doppelt bringt | als Nutzlast: Splitter … |
|---|---|---|---|---|---|
| 1 | Kanone (`lader`) | Aufladen 1 | Größe 2 | nicht erlaubt | nicht erlaubt |
| 2 | Marker (`marker`) | Markieren 2 | Tempo 1 | Markieren, Tempo | markieren 3 s |
| 3 | Suchdrohnen (`drohne`) | Zielsuche 2 | Explosion 1 | Zielsuche, Explosion | suchen ihr Ziel (×0,55) |
| 4 | Scharfschützengewehr (`gewehr`) | Selbstzielen 2 | Durchschlag 1, Tempo 1 | Selbstzielen, Durchschlag | zielen beim Entstehen (Umkreis 120, ×0,7) |
| 5 | Streulauf (`streu`) | Streuung 2 | Splitter 1 | Streuung, Splitter | +4 Splitter, gleicher Gesamtschaden |
| 6 | Wellenlauf (`welle`) | Pendeln 2 | Durchschlag 1 | Pendeln, Durchschlag | fliegen in Spiralen |
| 7 | Blitz (`blitz`) | Kettenblitz 2 | Selbstzielen 1 | Kettenblitz, Selbstzielen | springen einmal über |
| 8 | Eis (`eis`) | Kälte 2 | Splitter 1 | Kälte, Splitter | verlangsamen |
| 9 | Feuer (`flamme`) | Brand 2 | Explosion 1 | Brand, Explosion | setzen in Brand |
| 10 | Licht (`licht`) | Durchschlag 2 | Blenden 1, Tempo 1 | Durchschlag, Blenden | doppelt so schnell, Durchschlag 2 |
| 11 | Energiestrahl (`strahl`) | Bohren 2 | Reichweite 1 | Bohren, Größe (Breite) | kurze Strahlstiche (Reichweite 80) |
| 12 | Energieblase (`blase`) | Größe 2 | Explosion 1 | Splitter +2 (**Schrapnell**); gibt es schon Splitter: Splitter +1, Explosion +1 | einfache Splitter |
| 13 | Schnellfeuer (`kanone`) | Takt 2 | Tempo 1 | Takt, Tempo | kommen in zwei Wellen (0 s, 0,2 s) |

Doppelt kommen heute nur Feuer, Eis, Blitz, Streulauf, Scharfschützengewehr, Suchdrohnen, Energieblase, Energiestrahl und Schnellfeuer vor
(13 Meisterrezepte, 4.1); die übrigen Einträge der Spalte „doppelt bringt" stehen für spätere bereit.

Mischstoffe ersetzen ihre beiden Stoffe und stehen auf dem Rang des höheren:

| Mischstoff | Leiteigenschaft | Neben |
|---|---|---|
| Wasser (Feuer + Eis) | Nässe 2 | Größe 1 |
| Plasma (Feuer + Blitz) | Schmelzen 2 | Brand 1 |
| Kristall (Eis + Licht) | Abprallen 2 | Splitter 1 |
| Dampf (doppeltes Feuer + Eis) | Wolke 2 | Blenden 1 |

Steckt ein gemischter Stoff doppelt darin, bringt der Überschuss seine Doppelungspunkte: doppeltes Eis + Feuer ist kaltes
Wasser (Nässe 2, Kälte 1). Ausnahme Dampf: Das zweite Feuer ist dort verbraucht.

### 2.3 Nutzlast und Splitter

- Jede Explosion eines Trägers mit Nutzlast wirft mindestens 8 Splitter (Splitter 2); ohne Nutzlast entscheidet die
  Eigenschaft Splitter (2.6).
- **Nutzlastanteil** q = 0,5 × 1,2^−(n−1−m) (n = Stufe des Trägers, m = Stufe der Nutzlast): eine Stufe darunter tragen die
  Splitter zusammen 50 % des Trefferschadens, jede Stufe tiefer ÷1,2. Schaden je Splitter = Treffer × q ÷ Splitterzahl.
  Der Schaden hängt am Träger; die Nutzlast bestimmt **Verhalten**, Schadensart und Zustand der Splitter (Feld `nutz`).
- Im Fingerabdruck zählt eine Nutzlast als Splitter 2 und dazu +2 auf die Eigenschaft ihres ranghöchsten Bausteins, höchstens
  3. Diese Punkte gelten nur für die Splitter und werden mit einem kleinen „◂" gezeigt. Meisterrezepte mit Nutzlast haben
  einen eigenen Eintrag (`CRAFTING.md` 3.10).
- Sprengkopf 2 ◂ Sprengkopf 1 = **Splittersprengkopf** mit explosiven Schrapnellen.
- Gegen ein Einzelziel bringt eine Nutzlast nichts; sie ist die Schwarm-Ausbaustufe von Explosivwaffen.

### 2.4 Schadensarten, Zustände, Anfälligkeit (alles Datenfelder)

| Tabelle | Inhalt | Beispiel (austauschbar) |
|---|---|---|
| `SP.SCHADEN` | Schadensarten mit Name, Farbe, Trefferzeichen | energie (Vorgabe), feuer, eis, wasser, licht |
| `SP.ZUSTAND` | je Zustand: Dauer, Wirkung (Schaden je s, Verlangsamung, Schadensbonus, Betäubung), Aufbau (sofort oder über Treffer bis 100), Unempfindlichkeit danach, `hebtAuf` (löscht andere Zustände), `mal` (Faktor je Schadensart, solange der Zustand liegt), `boss` (Abschwächung für Bosse/Zwischengegner) | brennend: 6/s; kalt: −30 % Tempo, 4 Treffer → gefroren 1,5 s, danach 4 s unempfindlich; nass: hebt brennend auf, Eis ×1,5; markiert: +20 % von allem, 6 s |
| `SP.ENEMIES[x].anf` | Anfälligkeit je Schadensart (fehlt = 1) | Feuergegner: wasser 1,6, feuer 0,5 |
| `SP.ENEMIES[x].immun` | Zustände, die nicht wirken | Boss: gefroren |

Schaden am Gegner = Treffer × `anf[Schadensart]` × Produkt der `mal` aller liegenden Zustände × (1 + Markierbonus),
begrenzt auf das 0,25- bis 3-Fache. Gleiche Zustände addieren sich nicht (längere Restdauer gilt); Bosse und
Zwischengegner frieren nie ein und werden halb so stark verlangsamt. Auflage an Leveldesign/`CRAFTING.md`: Über die
Gegnermischung einer Mission gemittelt liegt die Anfälligkeit jeder Schadensart zwischen 0,9 und 1,15 – Elemente belohnen
die passende Wahl, sperren aber keine Waffe aus.

### 2.5 Verbote (`SP.PLAN.bann`: Muster + interner Grund)

Alle Verbote gehören zu Rang 1. **Der Spieler sieht immer nur „Kombination nicht möglich"**, es wird nichts verbraucht. Der
Grund ist eine interne Kennung für Selbsttests und den Entwicklermodus.

| Grund (intern) | verboten ist | gilt für |
|---|---|---|
| `form` | Streulauf, Scharfschützengewehr, Wellenlauf, Suchdrohnen oder Marker zusammen mit einem Stoff **ohne** Formgeber (was schon in die Fläche wirkt, lässt sich nicht streuen, lenken oder zielen) | Fusion |
| `verbinden` | zwei Stoffe, die sich nicht mischen, **ohne** Formgeber | Fusion |
| `leine` | Energieblase + Energiestrahl (Energieleine) mit Streulauf, Scharfschützengewehr, Wellenlauf, Suchdrohnen oder Marker: Die Leine hängt am Schiff | Fusion |
| `marker` | Marker mit etwas anderem als Energieblase, Scharfschützengewehr, Suchdrohnen | Fusion |
| `formen`, `stoffe`, `wirkungen`, `summe` | Grenzen aus 1.5 überschritten | Fusion |
| `doppelt` | ein Baustein mehrfach, ohne dass der Bauplan in `SP.REZEPTE.meister` steht | Fusion |
| `max` | Ergebnis über Stufe 10 | Fusion |
| `nutzlast` | aufladende Nutzlast, Nutzlast mit eigener Nutzlast oder mehr als vier Bausteinen | Nutzlast |

Geprüft wird immer der Bauplan **nach** dem Zusammenfassen: Sprengkopf + Sprengkopf ist Sprengkopf 2, keine verbotene Doppelung.

Verbote sind Eigenschaften der **Summe**, nicht des Wegs. Deshalb bleibt die Fusion wegunabhängig.

### 2.6 Die 21 Eigenschaften und ihre Stärken

Jede Eigenschaft hat Stärke 0–3. Jede Stufe davon muss im Flug sichtbar sein. Werte (V), auf Waffenstufe 1:

| Gruppe | Eigenschaft (Feld) | ● | ●● | ●●● |
|---|---|---|---|---|
| Treffen | **Selbstzielen** (`ziel`): richtet sich beim Abfeuern aus | Umkreis 120 | 200 | 300 |
| | **Zielsuche** (`such`): lenkt im Flug nach; Strahl biegt sich | träge, 2,5 rad/s | 4,2 rad/s | 7 rad/s, wechselt nach dem Treffer das Ziel |
| | **Streuung** (`streu`): Geschosse im Fächer, dazu +2 je Waffenstufe bis 15 | 2 | 3 | 5 |
| | **Pendeln** (`pendel`): Schlangenbahn, Strahl schwenkt | Ausschlag 24 | 45 | 70 |
| Durchdringen und Ausbreiten | **Durchschlag** (`durch`): weitere Ziele | 1 | 3 | alle |
| | **Explosion** (`expl`): Radius | 30 | 50 | 75 |
| | **Splitter** (`split`): beim Einschlag, zusammen Anteil des Treffers | 4 / 20 % | 8 / 30 % | 12 / 40 % |
| | **Kettenblitz** (`kette`): Sprünge zu je 60 %, Umkreis | 1 / 90 | 2 / 110 | 4 / 140 |
| | **Abprallen** (`prall`): an Rand, Gelände, Gegner, je −25 %; Strahlen brechen | 1 | 2 | 4 |
| | **Wolke** (`wolke`): bleibt am Einschlag, Dauer / Radius | 1,5 s / 30 | 2,5 s / 45 | 4 s / 65 |
| Zustand | **Brand** (`brand`): Schaden je s über 3 s | 4 | 8 | 14 |
| | **Kälte** (`kalt`): Tempo, friert ein | −15 %, nie | −30 %, 4. Treffer | −45 %, 2. Treffer |
| | **Nässe** (`nass`): Rückstoß / Dauer des Zustands | 20 px / 3 s | 40 px / 5 s | 80 px / 8 s |
| | **Schmelzen** (`schmelz`): Anteil durch geschlossene Schilde | 25 % | 50 % | 75 % |
| | **Blenden** (`blend`): Schüsse streuen / Dauer | ±15°, 1 s | ±30°, 2,5 s | ±45°, 4 s |
| | **Markieren** (`mark`): Schaden aller Waffen / Dauer | +10 %, 4 s | +20 %, 6 s | +30 %, 9 s |
| Körper | **Bohren** (`bohr`): Zuwachs je s auf demselben Ziel / Deckel | +8 % / +25 % | +15 % / +50 % | +25 % / +80 % |
| | **Takt** (`takt`): Schussfolge bei kleineren Treffern | ×1,5 | ×2 | ×2,8 |
| | **Größe** (`gross`): Geschoss, Strahlbreite, Fläche | ×1,4 | ×2 | ×3 |
| | **Tempo** (`tempo`): Geschoss; bei Strahl, Leine und Fläche heißt sie **Reichweite** | ×1,4 · 75 % des Felds | ×2 · 90 % | ×2,6 · ganz |
| | **Aufladen** (`lade`): Ausbaustufe der Superwaffe (6) | 1 | 2 | 3 |

Ohne Tempo fliegt ein Geschoss 560 (Kugel 360), ohne Reichweite endet ein Strahl bei 60 % der Feldhöhe. Bohren, Takt und
Aufladen ändern die Verteilung des Schadens, nicht die Summe; das rechnet 7.1 ein.

**Fingerabdruck** = Träger + Stärken, z. B. Photonengeschoss: *Kugel · Durchschlag 2 · Größe 2 · Blenden 1 · Tempo 1*.

### 2.7 Vererbung: die Rangfolge der Eigenschaften

Berechnet wird immer aus dem ganzen Bauplan, nie aus den Zwischenwaffen. Haupt- und Nebenzutat nach Reihenfolge gibt es nicht;
wo einer weichen muss, entscheidet der **feste Rang der Bausteine** aus 2.2 (1 = setzt sich durch). Auch diese Liste
(`SP.EIGEN.regeln`) wird von oben nach unten abgearbeitet; was eine höhere Regel festlegt, ändert eine tiefere nicht mehr.

| Rang | Regel | Inhalt |
|---|---|---|
| **E1** | Sondereintrag | Steht der Bauplan in `SP.EIGEN.sonder`, gelten dessen Stärken; Stufen heben sie nach E10. Nur für elf Meisterrezepte (`CRAFTING.md` 3.10), den Blendblitz (Reichweite 3 · Blenden 3 · Aufladen 1) und nötige Trennungen (2.8). |
| **E2** | Träger | Energieblase + Energiestrahl → Leine; Energieblase → Kugel; Schnellfeuer → Geschoss (auch mit Energiestrahl: der Takt zerhackt ihn); Energiestrahl → Strahl; nur Stoff → Fläche (Feld, Kegel, Aura); sonst Geschoss. **Kugel schlägt Geschoss schlägt Strahl.** |
| **E3** | Mischen | Wasser vor Plasma vor Kristall. Der Mischstoff ersetzt die Beiträge seiner Stoffe. |
| **E4** | Was zum Träger passt | Strahl und Fläche schlagen nicht ein: Explosion und Splitter werden dort zu Größe. Auf Flächen wird Durchschlag zu Reichweite. |
| **E5** | Zielsuche schlägt Selbstzielen | Selbstzielen sinkt auf 1, der frei werdende Punkt geht in Durchschlag. |
| **E6** | Zusammenzählen | Gleiche Eigenschaften addieren sich, höchstens 3. |
| **E7** | Gegensätze | Diese Paare haben zusammen höchstens 4: Durchschlag–Explosion, Zielsuche–Durchschlag, Zielsuche–Tempo, Takt–Größe, Streuung–Größe. Es weicht die Nebeneigenschaft, sonst der tiefere Rang. |
| **E8** | Punktebudget | 4 / 6 / 8 / 10 / 11 / 12 Punkte. Gekürzt wird zuerst, was mehrere Bausteine mitbringen (bis auf den höchsten Einzelbeitrag), dann Nebeneigenschaften, dann Leiteigenschaften; jeweils vom tiefsten Rang her. **Eine Leiteigenschaft fällt nie unter 1.** |
| **E9** | Doppelung (Meisterrezepte) | +2 Punkte nach Spalte „doppelt bringt". Ist eine Eigenschaft voll oder durch E7 gesperrt, geht der Punkt an die ranghöchste andere, die Platz hat. |
| **E10** | Meisterung | +1 bei Stufe 4, 7 und 10 (2.9). |

Rechenbeispiel Laser + Scharfschützengewehr = **Railgun** (`gewehr`, `strahl`, `licht`): Träger Strahl. Beiträge:
Selbstzielen 2, Durchschlag 1 + 2 = 3, Tempo 1 + 1 + 1 = 3, Bohren 2, Blenden 1 = 11 Punkte; erlaubt sind 8. Doppelt
Mitgebrachtes zuerst: Reichweite 3 → 1, Durchschlag 3 → 2. Ergebnis: **Selbstzielen 2 · Durchschlag 2 · Bohren 2 ·
Reichweite 1 · Blenden 1.**

**Zusage an den Spieler:** Jede Fusion hat gegenüber **jeder** ihrer beiden Zutaten mindestens eine neue oder stärkere
Eigenschaft. Das folgt daraus, dass jeder Baustein eine andere Leiteigenschaft hat und sie behält (nur Durchschlag kommt auch
als Nebeneigenschaft bei Licht-fremden Bausteinen vor). Durchgerechnet für alle 6540 erlaubten Fusionen zwischen Grundwaffen, Zweiern, Dreiern und doppelten Meisterrezepten: keine ohne Zugewinn. Nebeneigenschaften können dabei schwächer werden –
das ist gewollt, denn dadurch bleibt die Zutat in ihrer Lage nützlich.

### 2.8 Eindeutigkeit

**Regel:** Keine zwei Baupläne haben denselben Fingerabdruck. Der Träger allein reicht nicht als Unterschied.

```
D(A, B) = Σ über alle 21 Eigenschaften |Stärke_A − Stärke_B|
n(A, B) = Zahl der Eigenschaften mit verschiedener Stärke
Verlangt: D ≥ 2,  und haben A und B dieselben Eigenschaften, zusätzlich n ≥ 2
```

Verglichen werden verschiedene **Zutatenmengen auf gleicher Waffenstufe** (1, 4, 7, 10), nicht verschiedene Wege zur selben
Menge.

**Auseinanderziehen** – in dieser Reihenfolge:

1. Von selbst: Jeder Baustein hat eine eigene Leiteigenschaft; dadurch liegen fast alle Rezepte weit auseinander.
2. Doppelungen sind nur als benanntes Meisterrezept erlaubt. Freie Doppelungen wären auf Stufe 1 fast alle verschieden, liefen durch
   die Meisterungen (2.9) aber mit der einfachen Waffe zusammen: Bei 485 Doppelungen gäbe es auf Stufe 10 238 Zwillingspaare.
3. Liegt ein Bauplan trotzdem zu nah, bekommt er einen Sondereintrag (E1): ein Punkt von einer mehrfach mitgebrachten
   Eigenschaft wandert auf die ranghöchste mit Platz.

Die Sondereinträge schlägt der Selbsttest vor; sie stehen dann fest in den Daten. Beim Laden wird nichts verschoben – sonst
änderten sich Waffen in Spielständen, sobald ein Rezept dazukommt.

| Geprüft | Zahl | Verstöße | kleinster Abstand D |
|---|---|---|---|
| Grundwaffen, Zweier, Dreier | 210 | 0 | 2 |
| dazu alle Vierer und die 20 Meisterrezepte | 565 | 0, mit den Sondereinträgen | 2 |
| umgewandelte heutige Waffen | 125 | 0 | 2 |

Jede Zeile auf Stufe 1, 4, 7 und 10. Sondereintrag eines Vierers: `blase_flamme_lader_eis` = Nässe 2 · Größe 2 · Explosion 2 · Aufladen 1 (sonst wie die Flutwelle).

### 2.9 Stufen: jede Stufe Schaden, drei Stufen eine Eigenschaft

| Stufe | bringt |
|---|---|
| jede | Schaden ×1,2; mit Streuung +2 Geschosse |
| **4, 7, 10 (Meisterung)** | zusätzlich **+1 auf eine Eigenschaft**, über das Punktebudget hinaus |

Welche Eigenschaft, steht fest: die ranghöchste Leiteigenschaft unter 3, die kein Gegensatz (E7) sperrt; sind alle voll, die
ranghöchste Nebeneigenschaft. Eine aufladende Waffe hebt deshalb bei 4 und 7 immer das Aufladen – genau dort liegen ihre
Ausbaustufen. Beispiele: Sprengkopf 4 bekommt Brand 3, 7 Größe 3, 10 Explosion 3. Photonengeschoss 4: Durchschlag 3 (alle
Ziele), 7: Größe 3, 10: Blenden 2.

Die Vorschau zeigt schon ab Stufe 1 „ab Stufe 4: Brand ●●●". Eine Meisterung senkt nie den Schaden: Für 7.1 zählen die Stärken
auf Stufe 1. Zwischen den Meisterungen sorgen Upgrades, neue Rezepte und die Nutzlast für spürbare Schritte.

### 2.10 Jede Waffe hat ihre Lage

Sechs Einsatzlagen; je Punkt einer Eigenschaft steigt die Wirkung dort um den genannten Anteil (`SP.EIGEN.lage`, (V)):

| Lage | was hilft (je Punkt) | beste Zweier |
|---|---|---|
| **Schwarm** | Explosion, Kettenblitz 0,30 · Streuung, Wolke 0,25 · Splitter, Pendeln 0,20 · Durchschlag 0,15 · Größe, Nässe, Abprallen 0,10 · Takt 0,05 | Blasenschrot, Wellenfächer, Kugelblitz |
| **Panzer** (viel Leben, allein) | Bohren 0,30 · Schmelzen 0,25 · Brand 0,20 · Aufladen, Kälte, Markieren 0,15 · Größe 0,10 · Takt 0,05 | Feuerstrahl, Strahlkanone, Feuerstoß |
| **Schildträger** | Schmelzen 0,35 · Wolke 0,25 · Kettenblitz, Explosion 0,20 · Pendeln, Durchschlag, Zielsuche 0,15 · Abprallen 0,10 | Bugglut, Umkreiser, Suchblase |
| **Boss** | Markieren 0,30 · Bohren 0,25 · Brand, Aufladen 0,20 · Takt, Schmelzen 0,15 · Größe 0,05 | Feuerstrahl, Feuerstoß, Impulslauf |
| **Gänge** | Abprallen 0,40 · Durchschlag 0,25 · Wolke 0,20 · Explosion 0,15 · Tempo, Splitter 0,10 · Bohren 0,05 | Splitterkranz, Lichtnadeln, Photonengeschoss |
| **Flanken** (Stürmer, Querläufer, Nachzügler) | Zielsuche 0,35 · Nässe, Kälte 0,30 · Selbstzielen, Blenden 0,25 · Pendeln, Streuung, Tempo 0,15 · Kettenblitz 0,10 | Spürgeschoss, Splitterlauf, Pendelschuss |

Lagewert = 1 + Σ Anteil × Stärke. Der Grundschaden wird durch den **Mittelwert der sechs Lagen** geteilt (7.1). Eine Waffe mit
vielen Eigenschaften ist damit vielseitig, trifft aber je Treffer schwächer; eine schmale ist in ihrer Lage besser. Im Modell
ist unter Waffen gleicher Bausteinzahl keine einer anderen in allen sechs Lagen unterlegen, und jeder Zweier und Dreier steht
in mindestens einer Lage im oberen Drittel oder knapp darunter (schlechtester bester Platz: 18 von 50, 57 von 147). Der
Schadensausgleich bleibt mit 0,87–1,15 klein. Ob es im Flug so ist, misst BAU-6.

Mehr Bausteine lohnen sich trotzdem: ein zweiter +30 %, ein dritter weitere +19 % Schaden (7.1) – bei doppelten bzw.
anderthalbfachen Kosten. Deshalb ist „breit oder hoch" eine echte Wahl.

---

## 3. Benennung, Icon, Darstellung der Eigenschaften

**Name** = Vorsilben + Kernname + Zusatz; Stufe und Nutzlast stehen getrennt.

| Teil | Regel |
|---|---|
| Kernname | Name des Handeintrags bzw. aus `CRAFTING.md` 3.3 und 3.10: Railgun, Photonengeschoss … Sonst Stoffname + Trägername („Feuerstrahl"), Felder `nameStoff`, `nameForm`. |
| Vorsilben | je Wirkung ohne Handeintrag eine Vorsilbe (Feld `pre`) nach Rang: Super-, Such-, Ziel-, Streu-, Wellen-. Höchstens drei. |
| Doppelung | hat immer einen eigenen Namen (Meisterrezept); welcher Baustein doppelt ist, zeigt die Bauplanzeile |
| Stufe | hinter dem Namen bzw. als Eckmarke: „Railgun · St. 4" |
| Nutzlast | kurz „◂ Sprengkopf 3", lang „mit Sprengkopf-3-Splittern" |
| Sondernamen | Tabelle `SP.TRAITS.names`, Schlüssel = Bauplan-Kennung, Vorrang vor der Regel (Nova-Salve `streu_lader`, Schrapnellkopf `blase2_flamme` …) |

`explosiv` heißt **Sprengkopf** (Kennung bleibt), die Superwaffe `blase_flamme_lader` **Sprengkanone**.

**Bauplanzeile** (Detailblatt, Werkbank, Testgelände): Mini-Icons der Bausteine nach Art (Formgeber, Stoffe, Wirkungen), ein
Punkt unter dem doppelten, dann „◂" und die Bauplanzeile der Nutzlast.

**Icon** (weiter die echten Geschosse, `gfx.drawWeaponIcon`): Träger = Grundform (Kugel, Geschoss, Strahl, Leine, Kegel, Feld,
Aura) · Stoff = Farbe und Füllung · Wirkungen = Erkennungszeichen (`look`), beim doppelten Baustein kräftiger · Nutzlast =
Mini-Icon unten rechts (40 %) · aufladend = Ring · unbekanntes Rezept = Umriss des Trägers mit „?".

### 3.1 Eigenschaften sichtbar machen

Jede der 21 Eigenschaften hat ein **einfarbiges Symbol** (Strichzeichnung, 16 × 16) und ein bis drei **Punkte**. Symbole sind
Formen, keine Buchstaben: Pfeil durch Strich = Durchschlag, Fadenkreuz = Selbstzielen, gebogener Pfeil = Zielsuche, Fächer =
Streuung, Schlangenlinie = Pendeln, Stern = Explosion, Bruchstück = Splitter, Zickzack = Kettenblitz, Winkel = Abprallen,
Wolke, Flamme, Flocke, Tropfen, schmelzende Kante, Auge, Zielmarke, Bohrer, Doppelstrich = Takt, Kreis = Größe, Doppelpfeil =
Tempo, Ring = Aufladen. Eine Datentabelle (`SP.EIGEN.liste`: Name, Kurzname, Gruppe, Symbol, Werte und Satz je Stärke) speist
alle Stellen.

| Ort | was steht da |
|---|---|
| **Kachel** (Lager, Fassung, Händler; ab 64 px) | die **drei stärksten** Eigenschaften als Symbole (14 px) mit Punkten darunter; bei Gleichstand der höhere Rang. Mehr: kleines „+2" |
| **Detailblatt** | alle, je Zeile Symbol 20 px, Name, Punkte, Satz mit Wert: „Durchschlag ●● – durchdringt 3 Ziele"; grau darunter „ab Stufe 4: ●●●"; dazu die beste Lage: „stark gegen Schwärme" |
| **Händler** | wie Detailblatt vor dem Kauf; bei bekannten Rezepten steht der Gesamtpreis daneben |
| **Fusion, Stufe, Nutzlast** (Vorschau und Einblendung) | nur die Änderung: „**+** Durchschlag ●●" grün, „**▲** Brand ●● → ●●●" grün, „**−** Tempo ●" grau, sortiert nach Gewinn; darunter Schaden vorher → nachher. Verglichen wird mit der Zutat, die man antippt; Vorgabe ist die stärkere. |
| **Unbekanntes Ergebnis** | „?" ohne Eigenschaften; nach dem Herstellen erscheinen die neuen Eigenschaften nacheinander mit Klang |
| **Filter** im Lager und Rezeptbuch | Tippen auf ein Symbol zeigt nur Waffen mit dieser Eigenschaft |

Handy (ab 360 px Breite): Schrift mindestens 13 px, Punkte mindestens 4 px mit 2 px Abstand, Tippflächen 44 px. Gewinn und
Verlust stehen nie nur in der Farbe, sondern immer auch im Zeichen (+, ▲, −). Eine Eigenschaft antippen zeigt ihren Satz.

---

## 4. Rezepte: entdecken, Rezeptbuch, Händler

Vorgabe: Rezepte sind nicht vorab sichtbar. Man kombiniert von Hand; was einmal funktioniert hat, ist sichtbar und lässt sich
automatisch bauen. Der Händler verkauft immer 10 unbekannte Rezepte zum gleichen, niedrigen Preis.

### 4.1 Was ein Rezept ist

- **Rezept = Menge verschiedener Bausteine**, unabhängig von Stufe und Nutzlast. Rezeptkennung = kanonische Bauplan-Kennung
  (`rail`, `explosiv`, `gewehr_blase_drohne`).
- **Meisterrezepte**: 20 Baupläne mit Doppelung oder Nutzlast, die einen eigenen Namen und Bucheintrag haben
  (`SP.REZEPTE.meister`, Inhalt `CRAFTING.md` 3.10): 13 mit Doppelung, 7 mit Nutzlast. Andere Doppelungen gibt es nicht; andere
  Nutzlasten sind Varianten ihres Trägers.
- **Rezeptliste** (zählbar, für Buch und Händler): **50 Zweier + 147 Dreier + 20 Meisterrezepte = 217**. Vorher waren es 53 + 158
  und 14 von geplanten 30 Meisterrezepten (225, geplant rund 240). Weggefallen sind drei rohe Paare und elf Dreier, die sich nur
  im Namen unterschieden; dazugekommen sind sechs Meisterrezepte.
- Vier und mehr verschiedene Bausteine stehen nicht auf der Liste: Man entdeckt sie nur von Hand, sie erscheinen danach im Buch
  unter „Eigene Funde" (335 gültige Vierer, darüber weitere).
- **Grundregeln sind keine Rezepte** und von Anfang an im Buch erklärt: zwei gleiche → nächste Stufe; Teilen; Baustein
  herauslösen; Nutzlast einstecken.

### 4.2 Entdecken an der Werkbank

Zwei Felder A und B, dazwischen das Ergebnisfeld:

| Fall | Vorschau | kostet |
|---|---|---|
| Grundregel oder bekanntes Rezept | volles Ergebnis: Icon, Name, Bauplanzeile, Eigenschaftsänderung (3.1), Schaden vorher → nachher; Knopf „Herstellen" | nichts |
| gültig, Rezept **unbekannt** | Umriss des Trägers mit „?", Text „Das passt zusammen – Ergebnis unbekannt"; Knopf „Ausprobieren" | nichts |
| Rang 1 oder 6 | **„Kombination nicht möglich"**; Felder bleiben belegt | nichts, verbraucht nichts |

- „Ausprobieren" stellt die Waffe her und **deckt das Rezept auf** (Einblendung „Neues Rezept: Railgun", Klang, neue
  Eigenschaften, Eintrag im Buch). Gefällt das Ergebnis nicht, gibt „Baustein herauslösen" alles verlustfrei zurück.
- Beim Ziehen gelten dieselben Etiketten (`UIUX.md` A2): „→ Stufe 3", „Fusion: Railgun", „Fusion: ?", „einstecken";
  Ungültiges ist abgedunkelt.
- Bekannt wird ein Rezept durch Herstellen, durch Kauf oder durch Besitz einer solchen Waffe (**„Besitz = bekannt"**).

### 4.3 Rezeptbuch und automatisches Bauen

- **Rezeptbuch**: nur bekannte Rezepte als Kacheln mit Icon, Name, Zutaten und drei Eigenschaften; Zähler „bekannt n von 217";
  Filter über Baustein- und Eigenschaftssymbole. Abschnitt „Jetzt baubar" oben. Unbekannte erscheinen nicht.
- **Automatisch bauen:** Ein bekanntes Rezept öffnet das Blatt mit Stufenwahl und Gesamtpreis. „Bauen" führt alle Schritte auf
  einem erlaubten Weg aus (die Suche nutzt `SP.combine`, nie eigene Regeln), nimmt Zutaten aus dem Lager und kauft Fehlendes
  dazu, solange der Händler offen ist. Ausgerüstete Waffen werden nie verbraucht. Meisterrezepte bauen ihre Doppelung mit oder
  setzen die höchste passende Nutzlast ein.
- Detailblatt: „Fusioniert mit:" zeigt bekannte Ergebnisse mit Icon, unbekannte als „?".

### 4.4 Händler

- Oben die Grundbausteine, darunter bekannte Rezepte als fertige Waffen mit Gesamtpreis, darunter **genau 10 unbekannte
  Rezepte**. Ergebnis sichtbar, Zutaten bis zum Kauf verdeckt (`SPIELDEFINITION.md` 8).
- Aufwerten geht direkt an der Waffe: Das Spiel sucht Material aus Lager und Händler zusammen und zeigt den Preis; bei Stufe 4, 7
  und 10 steht die neue Eigenschaft im Knopf.
- **Preis:** einheitlich, `SP.RECIPE_OFFER.price` (`WIRTSCHAFT.md` 2.3).
- **Was erscheinen darf:** nur Rezepte der Liste, deren Bausteine alle freigeschaltet sind. Auswahl: 6 von 10 aus Rezepten, deren
  Bausteine der Spieler alle besitzt, 4 beliebige; mindestens 5 Zweier, solange welche unbekannt sind.
- **Wechsel:** Nach jedem beendeten Flug wird neu gezogen; Gekauftes oder Entdecktes wird sofort ersetzt. Gibt es weniger als 10
  unbekannte, werden alle gezeigt; bei null „Du kennst alle Rezepte des Händlers".

---

## 5. Schlüssel, Spielstand, Drops, Testgelände, Werkstatt

### 5.1 Schlüssel

```
schlüssel := bauplan ":" stufe [":" feuerrate ":" krit] ["+" bauplan ":" stufe]
bauplan   := handkennung | teil ("_" teil)*        teil := bausteinkennung [2]
```

- Kanonisch: Bausteine in `BASE_ORDER`, die Doppelung als Ziffer am Baustein (`blase2_flamme`). Gibt es für die Menge ohne
  Doppelung eine Handkennung, gilt diese (`rail`, `explosiv`). Alle heutigen Kennungen bleiben lesbar.
- „aufladend", Träger und **Eigenschaften werden abgeleitet und nie gespeichert**: Eine Wertänderung braucht keine Umwandlung.
- Beispiele: `gewehr:2:3:1` · `blase2_flamme:4` · `explosiv:6+explosiv:3` · `blase_flamme_lader:6:0:2+explosiv:3`.
- Die Nutzlast trägt keine Upgrades (sie wandern beim Einstecken ins Lager).
- `SP.parseKey` → `{ id, lvl, rate, crit, pay: { id, lvl } | null }`, nimmt nicht kanonische Schreibweisen an, `null` bei
  Verstoß gegen 2.5. `SP.key(id, lvl, rate, crit, pay)` schreibt kanonisch.
- `BASE_ORDER` wird nur hinten ergänzt. `SP.MODULES` enthält nur Grundbausteine und Handeinträge; alles andere liefert
  `SP.weaponDef(id)` bei Bedarf (mit Zwischenspeicher).

### 5.2 Spielstand

| Feld | Inhalt | neuer Spieler |
|---|---|---|
| `recipes` | `{ rezeptkennung: 1 }` – bekannte Rezepte und Meisterrezepte | leer |
| `offer` | bis zu 10 Rezeptkennungen des Händlers | beim ersten Öffnen gezogen |

**Umwandlung ohne Verlust** (Vorgabe: gefundene Waffen, Upgrades und Rezepte bleiben erhalten):

| Alt | wird zu |
|---|---|
| Grundwaffen, Handfusionen, erzeugte Fusionen | Regeln `SP.PLAN.ersatz` (`CRAFTING.md` 7, E1–E5): gleiche Stufe, gleiche Upgrades, mindestens gleich viele Bausteine. Alle heutigen Kennungen ergeben gültige Baupläne. |
| vier Paare, die danach gleich sind | Thermallanze = Drachenatem-Gewehr, Feuersturm = Brandhagel, Wellen- und Such-Flammenwerfer = Wellen- und Such-Brandgeschosse. Die erste Waffe jedes Paars bekommt einen Baustein geschenkt; beide liegen danach als ein Stapel im Lager. |
| `rakete` und Fusionen damit | erledigt (`SP.migrateId`) |
| bekannte Rezepte | dieselbe Ersatzregel auf jede Rezeptkennung; dazu die Rezepte aller Waffen in Lager, Fassungen und Nutzlasten. Wächst ein Rezept dabei auf vier Bausteine, steht es unter „Eigene Funde". |
| unbekannte oder ungültige Schlüssel | werden in die enthaltenen Grundwaffen gleicher Stufe zerlegt, nicht gelöscht; nur ganz Unlesbares entfällt |

### 5.3 Drops

Es droppen nur freigeschaltete **Grundwaffen** nach der Stufentabelle, nie Stufe 10. Mit 13 Grundbausteinen finden sich seltener
Paare; Vorschlag (V): 60 % der Waffen-Drops ziehen aus den Bausteinen der ausgerüsteten Waffen. Mengen: 7.3.

### 5.4 Testgelände

Entwicklerhilfe, darf alles, kennt keine Rezepte und speichert nichts. **Baukasten** je Platz: Reihe aller Baustein-Icons mit
Zähler (0, 1, 2), Stufe 1–10, Schalter „Nutzlast". Darunter live: Name, Bauplanzeile, alle Eigenschaften mit Punkten,
Kennzahlen, bei einem Verbot der interne Grund. Dazu „Zuletzt benutzt" (8 Kacheln) und der Adressparameter `mods=`.

### 5.5 Werkstatt (abgestimmt mit `WERKSTATT.md` 5 und 6)

| Bereich | Inhalt |
|---|---|
| Lager | Kacheln mit drei Eigenschaften, Punkt am doppelten Baustein, Nutzlast-Mini-Icon, Ladering |
| Werkbank | Felder A und B, Ergebnisfeld nach 4.2 |
| Rezeptbuch | 4.3 |
| Händler | 4.4 |

Grundlage ist eine Funktion ohne Nebenwirkung, heute in `js/model/recipes.js`: `SP.combine(ka, kb)` →
`{ ok, kind: 'level' | 'fusion' | 'nutzlast', id, lvl, key, known, regel, diff }` bzw. `{ ok: false, why, text }`.
`text` ist immer „Kombination nicht möglich", `why` der interne Grund, `regel` der Rang aus 1.3, `diff` die
Eigenschaftsänderung für 3.1. Oberfläche, Händler und automatisches Bauen fragen nur hier.

---

## 6. Superwaffen

- **aufladend** ist die Leiteigenschaft der Kanone. Jeder Bauplan damit ist die Superwaffe des übrigen Bauplans; die
  Nova-Salve ist `streu` + `lader` und entsteht nur so.
- **Auslösen:** Unten liegen bis zu 5 große runde Knöpfe. Normale Waffe: an/aus. Aufladende Waffe: Ist der Ring voll, löst
  Antippen aus (Tasten 1–5). Eine volle Ladung bleibt stehen; überhitzt löst nichts aus. Die Hitze fällt beim Auslösen an. Der
  Co-Pilot löst von selbst aus.
- **Ladung:** Ladezeit t = 3 s × √(Stärke des übrigen Bauplans relativ zum Grundschuss), begrenzt auf 2,4–6 s. Eine Ladung =
  Dauerfeuer-Schaden des übrigen Bauplans über t × 1,25; Hitze = 0,8 × dessen Hitze über t.
- **Form der Entladung** nach Träger und Wirkungen (`TRAITS.base.lader`): Strahl = breiter Strahlstoß; Kegel = Feuerstoß;
  Streuung = Rundum-Salve; Takt = Geschosshagel; Zielsuche = Schwarm; Pendeln = Front; sonst ein großes Geschoss.
- **Wachstum:** Die Stärke von **Aufladen ist die Ausbaustufe**. Sie steigt durch die Meisterung bei Stufe 4 und 7.

| Aufladen | ab Waffenstufe | Wirkung (Dauerschaden gegen ein Einzelziel bleibt 1,25×) |
|---|---|---|
| ● | 1 | gebündelter Schuss der Waffe, sonst nichts |
| ●● | 4 | größer/breiter ×1,25, Geschosszahl bzw. Salve ×1,5, Explosionsradius ×1,35 (mindestens 40), Ladezeit und Ladung ×1,15 |
| ●●● | 7 | ×1,5 / ×2 / ×1,8 (mindestens 70), Ladezeit ×1,3; 3 Nachexplosionen je Treffer (je 35 %), Zustand des Stoffs auf allem im Radius |
| ●●● und Stufe 10 | 10 | dazu 5 Nachexplosionen und **Kettenreaktion**: Jeder Gegner, der an der Ladung stirbt, explodiert mit 20 % seiner Lebenspunkte als Flächenschaden (einmal, ohne Splitter) |

  Nachexplosionen und Kettenreaktion treffen das auslösende Ziel nicht – sonst verdoppelt Aufladen 3 den Einzelzielschaden.
- **Mit Nutzlast** (nur mit Energieblase): Splitterzahl verdoppelt, höchstens 24 je Ladung; q wie in 2.3.

---

## 7. Balance

### 7.1 Formeln

```
DPS      = 40 × K(k) × B(k) ÷ m × Zielfaktor × 1,08^(Doppelung) × 1,2^(Stufe−1) × Hand × Schiff × (1 + 0,15 × Feuerrate) × (1 + Krit)
           k = Zahl verschiedener Bausteine:   1     2     3     4     5+
           K (Lohn für mehr Bausteine)         1     1,30  1,55  1,75  1,90
           B (mittlerer Lagewert)              1,17  1,33  1,50  1,60  1,70
           m = Mittel der sechs Lagewerte (2.10) aus den Stärken der Stufe 1;  Hand = 0,9–1,1 (Handeintrag, sonst 1)
Treffer  D = DPS ÷ (Schussfolge × Geschosse);  Schussfolge aus Träger und Takt, Geschosse aus Streuung (+2 je Stufe, höchstens 15)
Hitze/s    = H_Träger × h × Schussfolge × Geschosse (Zusatzgeschosse aus Stufen heizen nicht) × (1 + 0,3 × q)
Splitter   = D × q ÷ Zahl;  q ohne Nutzlast 0,20 / 0,30 / 0,40, mit Nutzlast 0,5 × 1,2^−(n−1−m)
Superwaffe:  t = begrenzt(3 × √rel, 2,4, 6) × Ausbaufaktor;  Ladung = DPS_auto × t × 1,25;  Hitze = 0,8 × Hitze_auto × t × Ausbaufaktor²
Am Gegner:   Schaden × anf[Schadensart] × ∏ mal der Zustände × (1 + Markierbonus), begrenzt auf 0,25–3
Kosten     = Bausteine × 2^(n−1) + Nutzlast j × 2^(m−1)   (in Grundwaffen der Stufe 1)
```

**Zielfaktor** (es gilt der kleinste zutreffende, nie das Produkt; Stärke auf Stufe 1):

| Zielart | ● | ●● | ●●● |
|---|---|---|---|
| Geschick (weder Selbstzielen noch Zielsuche) | 1,0 | | |
| Selbstzielen | 0,85 | 0,7 | 0,65 |
| Zielsuche | 0,65 | 0,55 | 0,5 |
| markersuchend (Marker + Suchdrohnen) | 0,85 | 0,85 | 0,85 |
| Fläche ohne Zielen | Feld ≤ 0,25 je Ziel; Kegel und Aura 1,0, weil man nah heran muss | | |

In der Lagenrechnung fehlt der Zielfaktor absichtlich: Er gleicht aus, dass Zielhilfen öfter treffen.

### 7.2 Beispiele (gerechnet, nicht gemessen)

Ohne Schiff, Upgrades und Krit, Anfälligkeit 1:

| Waffe | Rechnung | DPS Einzelziel | Kosten | Vergleich heute |
|---|---|---|---|---|
| Energieblase 1 (Startwaffe) | 40 × 1,17 ÷ 1,20 | 39, von Hand auf 41 | 1 | Pistole 41 |
| Scharfschützengewehr 1 | × 0,96 × 0,7 | 27 | 1 | 27 |
| Suchdrohnen 1 | × 0,92 × 0,55 | 20 | 1 | 18 |
| Sprengkopf 1 | 40 × 1,3 × 0,93 | 48 | 2 | 48 |
| Schrapnellkopf 1 | × 1,08 | 52 | 3 | 48 |
| Sprengkopf 2 ◂ Sprengkopf 1 | Sprengkopf × 1,2, Splitter q = 0,5 | 58, im Schwarm rund 70 | 6 | 58 |
| Photonengeschoss 4 | 40 × 1,3 × 0,99 × 1,73 | 89 | 16 | 95 |
| Suchsprengkopf 1 | 40 × 1,55 × 0,94 × 0,55 | 32 | 3 | 27 |
| Railgun 5 (drei Bausteine) | 40 × 1,55 × 0,97 × 0,7 × 2,07 | 87 | 48 | 106 |
| Sprengkanone 6 | 40 × 1,55 × 0,98 × 2,49 × 1,25 | 189 je s, von Hand | 96 | 151 |

Befund: Die Formel trifft die heutigen Handwerte im Mittel. Abweichungen über 10 % (Railgun nach unten) sind gewollt, wo die
Waffe heute noch als Geschickwaffe gerechnet ist, obwohl sie selbst zielt.

### 7.3 Tempo: Welche Waffen wann (Hinweis an `WIRTSCHAFT.md`)

Zehn Missionen in 1–2 Stunden: Die reine Flugzeit aller Siege beträgt rund 34 min (Missionen 1–6 gemessen 85–171 s, dazu
Etappen und Zwischengegner; 7–10 geplant 260–290 s). Mit **1,5 Versuchen** je Mission kommen etwa 9 min Niederlagen dazu, mit
2–3 min Werkstatt je Besuch (15 Besuche) rund 35 min. Zusammen **knapp 80 min**. Mit den bisher angesetzten 2,5 Versuchen
wären es über zwei Stunden.

Faustregel für den Spieler: **übliche Waffenstufe = Nummer der gewonnenen Mission.**

| nach Mission | Bausteine frei | übliche Waffen | Stufe | neu daran |
|---|---|---|---|---|
| 1 | 7 | erster Zweier, zwei Grundwaffen | 1–2 | erste Fusion im ersten Werkstattbesuch |
| 2 | 9 | zwei bis drei Zweier | 2 | jeder Platz trägt eine Fusion |
| 3 | 11 | drei Zweier, erster Mischstoff | 3 | erste Superwaffe spätestens hier |
| 4 | 13 | Zweier, erster Dreier | **4** | **erste Meisterung** |
| 5–6 | alle | Zweier und Dreier in vier Plätzen | 5–6 | Nutzlast, Meisterrezepte |
| 7 | alle | überwiegend Dreier | **7** | **zweite Meisterung**, Aufladen ●●● |
| 8–9 | alle | vier bis fünf Waffen | 8–9 | zweite Linie fürs Klima |
| 10 | alle | fünf Waffen | 9–**10** | dritte Meisterung |

**Mengen dafür** (Vorschlag, zu messen):

| Größe | heute | nötig | warum |
|---|---|---|---|
| Waffen-Drops je Sieg | 4–7,5 | **8–10** in jeder Mission | sonst reichen 1,5 statt 2,5 Versuche nicht |
| Stufe der Waffen-Drops, M3 … M10 | 1–2 · 1–3 · 2–4 · 3–5 · 4–6 · 5–7 · 7–9 · 8–9 | 1–2 · 2–3 · 3–4 · 4–6 · 5–7 · 6–8 · 8–9 · 9 | Drops liegen eine bis zwei Stufen unter den Waffen im Schiff und lassen sich sofort verwerten |
| nutzbares Angebot bis zum Ende | 5800–7300 × 75 % bei 2,5 Versuchen | rund **5500** Grundwaffen bei 1,5 Versuchen | deckt fünf Zweier auf Stufe 10 (5120) oder zwei davon und drei Dreier auf 9 (4352) |
| Händlerstufe der Bausteine | Mission − 2 | **Mission − 1** | die fehlende Hälfte eines Paars ist immer kaufbar |
| Einnahmen und Preise | auf 2,5 Versuche gerechnet (8,7 Mio) | Preise so senken, dass **1,5 Versuche** (6,7 Mio) für die übliche Ausstattung reichen, also rund ein Viertel | |
| Upgrades | 120 im Endzustand | 60 genügen; sie gehen bei der Fusion mit | weniger Umbauen in der Werkstatt |

Der Bedarf bleibt 2^(n−1) je Baustein – die Regel „zwei gleiche → nächste Stufe" ist Vorgabe. Beschleunigt wird deshalb über
Menge und Stufe der Funde, nicht über die Regel.

---

## 8. Aufgaben für Umsetzer

Namen nach `ARCHITEKTUR.md` 3.1 (BAU-n = früher Wn), Reihenfolge und gesperrte Dateien nach dem Fahrplan dort (3.4). BAU-0 ist
neu und hängt von nichts ab. Für alle: `powershell -ExecutionPolicy Bypass -File tools\pruefen.ps1`; `?selftest=1` ohne Fehler;
geänderte Sollwerte im Bericht nennen, `tools\soll.txt` schreibt die Hauptsitzung. Zahlen und Tabellen nur in `js/data/*`.

### BAU-0 – Eigenschaften der heutigen Waffen zeigen, Zwillinge trennen (sofort, klein)

- **Ziel:** Alle heutigen 130 Waffen zeigen ihre Eigenschaften mit Punkten; keine zwei mit gleichem Träger sind mehr gleich.
  Keine neue Fusion, keine neuen Bausteine, Spielstand unverändert.
- **Stand:** `js/model/recipes.js` (`SP.combine`, `SP.quote`, `SP.recipeList`) und `js/ui/bench.js` gibt es; Ungültiges meldet schon nur
  „Kombination nicht möglich". Die Aufgabe setzt darauf auf und ändert weder Rezepte noch Preise.
- **Daten:** neu `js/data/traits.js` (nach `weapons.js` laden) mit `SP.EIGEN.liste` (21 Einträge nach 2.6 und 3.1) und den Schwellen,
  die aus den heutigen Werten Stärken machen:

| Eigenschaft | aus heutigem Feld | ● / ●● / ●●● ab |
|---|---|---|
| Durchschlag | `pierce` (nicht bei Flammen) | 1 / 2 / 5 |
| Explosion | `explode` | 1 / 35 / 65 |
| Brand | `burn` in den Daten | 4 / 8 / 14 |
| Streuung | Geschosse auf Stufe 1 | 2 / 3 / 5 |
| Zielsuche, Pendeln | `homing` (lenkend), `wave` | ●● |
| Selbstzielen | `aim`, `aimR` | ●● |
| Tempo bzw. Reichweite | `speed`; bei Flammen `range` | 1,35 / 1,8 / 2,4 |
| Größe | `size`; bei Strahlen `width` | 1,3 / 1,8 / 3 |
| Takt | `rate` (Geschoss, Kugel; nicht aufladend) | 1,5 / 1,8 / 2,4 |
| Aufladen | `tier` | 1 / 2 / 3 |

- **Funktionen:** neu `js/model/traits.js`: `SP.traitsOf(id, lvl)` → `{ traeger, v: { durch: 2, … } }`; `SP.traitDiff(vonKey, zuKey)` →
  Liste `{ id, von, zu }`; `SP.traitDist(idA, idB)` nach 2.8. BAU-1 tauscht nur das Innere von `traitsOf` aus, die Oberfläche bleibt.
- **Werte trennen** (Tabelle `SP.EIGEN.heute` = überschriebene Profilfelder je Kennung, in `js/model/catalog.js` nach dem Erzeugen
  angewandt):

| Zwillinge heute | geändert wird |
|---|---|
| Railgun = Such-Railgun; dazu Such-Breitbandstrahl fast gleich | `gewehr_laser_drohne`: `pierce` 3, `width` 1 · `streu_laser_drohne`: `pierce` 3 |
| Thermallanze = Such-Thermallanze | `gewehr_flamme_drohne`: `burn` 14, `size` 1,4 |
| Feuerstoß = Super-Feuersturm | `streu_flamme_lader`: `burn` 14, `size` 2 |
| Super-Railgun = Super-Such-Laser | `laser_drohne_lader`: `width` 1 |
| Ionenlanze ≈ Ionensturm | `ionensturm`: `rate` 1,8, `speed` 1,8 |
| Plasmaschrot ≈ Plasmasturm | `plasmasturm`: `rate` 1,8 |
| Nova-Salve ≈ Super-Flak-Batterie | `kanone_streu_lader`: `explode` 36 |
| Breitbandstrahl ≈ Super-Breitbandstrahl ≈ Laserkanone | `streu_laser_lader`: `count` 2, `arc` 0,3 |
| Such-Sturmgewehr ≈ Such-Pulslaser | `kanone_laser_drohne`: `pierce` 3 |

  Bei `rate` und `count` wird `dmg` so mitgeändert, dass Dauerschaden und Hitze gleich bleiben (±2 %).
- **Oberfläche:** `js/gfx/shapes.js` (`gfx.drawTrait`); `js/ui/workshop.js` (`lagerHtml` Kachel, `detailHtml` Blatt, `raiseHtml` Knopf zum
  Aufwerten); `js/ui/bench.js` (`compare` = Vorschau mit Änderungszeilen, `builtHtml` und `pickHtml` = bekannte Rezepte mit dem Preis aus
  `SP.quote`, `celebrate` = neue Eigenschaften nach der Entdeckung); Rezeptangebot in `B.shopHtml`. Dazu `css/style.css`, `index.html`
  (zwei Skriptzeilen), Selbsttest in `js/main.js` (`selftest`).
- **Abgrenzung:** keine Meisterung, keine neuen Eigenschaften im Flug; Bohren, Kälte usw. stehen in der Liste, kommen aber nicht vor.
- **Abnahme:** Selbsttest: jede der 130 Waffen hat einen Fingerabdruck; kein Paar **mit gleichem Träger** verletzt 2.8 (vorher 12
  Paare, davon 4 völlig gleich); 14 Paare mit verschiedenem Träger bleiben als Liste im Testbericht (Pistole ~ Laser, Wellenlauf ~
  Wellen-Laser, Flammenwerfer-Reihe …) und verschwinden mit BAU-1/C1; Dauerschaden der geänderten Waffen ±2 %. Standbilder 390×844 und
  1200×800: Lager mit Punkten; Blatt von `rail:4`; Vorschau `laser` + `blase` mit „+ Durchschlag ●●●".

### BAU-1 – Bauplan, Regelliste und Eigenschaften im Modell (ohne neues Verhalten im Flug)

- **Ziel:** 1.2–1.5, 2.1, 2.2, 2.5–2.9 als Daten und ein Programm darüber. Kein fester Gesamtkatalog mehr.
- **Dateien:** `js/data/weapons.js` (`art`, `eig`, `doppel`, `rang` an den Bausteinen; `SP.PLAN`: `regeln` (Rang 1–6), `traeger`, `misch`,
  `bann`, `ersatz`, Grenzen), `js/data/traits.js` (`SP.EIGEN`: `regeln` (E1–E10), `gegen`, `budget`, `sonder`, `lage`, `werte`);
  neu `js/model/plan.js`: `SP.planOf(id)`, `SP.planId(plan)`, `SP.planBann(plan)`, `SP.weaponDef(id)`, `SP.planName(id)`;
  `js/model/traits.js` (`traitsOf` nach 2.7); `js/model/recipes.js` (`combine` durchläuft `SP.PLAN.regeln`; der Text
  „Kombination nicht möglich" steht dort schon); `js/model/catalog.js` (Schlüssel nach 5.1, `make`-Schleifen entfallen); `js/model/stats.js`
  (`buildWeapon` aus Fingerabdruck und 7.1); `js/model/inventory.js` (`fuse` über `combine`, Upgrades gehen mit, neu `extract`);
  `js/model/save.js` (`ersatz`).
- **Abgrenzung:** noch die heutigen Bausteine (Laser zählt vorübergehend als Formgeber Strahl mit Durchschlag 2); keine Nutzlast; Oberfläche
  nur über `SP.act.fusePair`.
- **Abnahme – Selbsttest über alle Rezepte** (`js/tests/waffen.js` nach `ARCHITEKTUR.md`, bis dahin `js/main.js`; läuft in unter 2 s):
  1. **Wege:** jede Zusammenstellung aus drei und vier Grundwaffen gleicher Stufe (mit Wiederholung), auf allen Wegen zusammengelegt, ergibt höchstens **ein**
     Ergebnis – gleicher Bauplan, gleiche Stufe, gleiche Upgrades, gleicher Überschuss im Lager; jede gültige hat mindestens einen Weg.
     Eingebaut sind dabei Feuerrate 4, 5, 3 und Krit 1, 0, 6.
  2. **Zugewinn:** jede erlaubte Fusion nach Rang 3 und 4 zwischen Waffen der Rezeptliste hat gegenüber beiden Zutaten mindestens eine höhere Stärke.
  3. **Eindeutigkeit:** 2.8 für alle Grundwaffen, Zweier, Dreier, Vierer und Meisterrezepte auf Stufe 1, 4, 7, 10 (565 Waffen).
     Bei Verstoß nennt der Test beide Waffen und einen Vorschlag für `sonder`.
  4. **Lage:** unter Waffen gleicher Bausteinzahl ist keine einer anderen in allen sechs Lagen unterlegen; jede steht in einer unter den besten 40 %.
  5. **Budget:** Punktsumme und Gegensätze nach 1.5 und E7; jede Leiteigenschaft ≥ 1.
  6. **Rangfolge:** `combine` nennt den Rang – `streu:1`+`streu:1` → 2; `explosiv:1`+`blase:1` → 3; `rail:1`+`blase:1` → 4; `laser:2`+`streu:1` → 6 mit
     Text „Kombination nicht möglich"; `streu:1`+`flamme:1` → 1 mit demselben Text.
  7. `extract` kehrt jede Fusion um; alle 130 alten Kennungen auf Stufe 1 und 10 laden mit mindestens gleich vielen Grundwaffen und gleichen Upgrades.

  Zeitraffer aller Missionen gewonnen.

### BAU-2 – Rezepte: was im Händler mit Werkbank noch fehlt

- **Ziel:** Abschnitte 3 und 4, soweit nicht gebaut: Rezeptliste mit 217 Einträgen, Meisterrezepte, „Eigene Funde", Änderungszeilen, Filter nach
  Eigenschaft, neue Eigenschaften in der Entdeckungs-Einblendung.
- **Dateien:** `js/data/weapons.js` (`SP.REZEPTE.meister`), `js/model/recipes.js` (`recipeList` = gültige Zweier + Dreier + Meister), `js/ui/bench.js`,
  `js/gfx/shots.js` (Punkt am doppelten Baustein), `css/style.css`.
- **Abnahme:** Selbsttest: Liste hat 217 Einträge (vor C3 weniger, Zahl im Test aus den freigeschalteten Bausteinen); `offer` hat 10 unbekannte, mindestens 5
  Zweier; alter Stand mit `rail:2` kennt `rail`; automatisches Bauen findet für jedes Listenrezept einen Weg; `planName` nie länger als 34 Zeichen und
  für alle Listenrezepte verschieden. Standbilder 390×844: Werkbank unbekannt, bekannt mit Änderungszeilen, „Kombination nicht möglich".

### BAU-3 – Nutzlast und Splitter

- **Ziel:** 2.3 und Rang 5: Schlüssel mit „+", Einstecken/Ausbauen, Eigenschaft Splitter im Flug.
- **Dateien:** `js/model/catalog.js`, `recipes.js` (`kind: 'nutzlast'`), `inventory.js` (`load`, `unload`), `actions.js`, `stats.js`
  (`w.split = { n, dmg, … }`), `js/game/combat.js`, `js/gfx/shots.js`, `fx-waffen.js`, `js/ui/bench.js`.
- **Abnahme:** Selbsttest: `explosiv:2`+`explosiv:1` → `explosiv:2+explosiv:1`; `unload` gibt beide zurück; `rail:2`+`rail:1` nicht möglich; Fusion einer
  bestückten Waffe legt die Nutzlast ins Lager; q für (6, 3) = 0,347; Splitter je Salve ≤ 24; alle Nutzlast-Meisterrezepte erfüllen 2.8. Zeitraffer
  Testgelände 60 s mit fünf × `streu_blase_flamme:5+explosiv:4`: nie mehr als 260 eigene Geschosse, Bildzeit im Bericht. Standbild
  `?test=1&mods=explosiv:2+explosiv:1` im Moment der Explosion.

### BAU-4 – Schadensarten, Zustände, Stoffe und Formgeber (= C2, C3)

- **Ziel:** 2.4 und die Eigenschaften Kälte, Nässe, Schmelzen, Blenden, Kettenblitz, Abprallen, Wolke im Flug; Träger Leine, Feld, Aura.
- **Dateien:** `js/data/weapons.js`, `js/data/damage.js`, `js/data/world.js` (`anf`, `immun`), `js/game/status.js`, `combat.js`, `js/gfx/status.js`,
  `fx-status.js`, `shots.js`, `js/audio.js`.
- **Abnahme:** wie `CRAFTING.md` C2 und C3; dazu je Eigenschaft ein Flugtest auf dem Testgelände, der die Werte aus 2.6 für ●, ●●, ●●● misst (getroffene Ziele,
  Radius, Sprünge, Verlangsamung; ±5 %).

### BAU-5 – Bohren, Markieren, Zielsuche für Strahlen, Umkreisen (in C3)

- **Ziel:** die übrigen neuen Verhalten: Bohren (Zähler je Waffe und Ziel, fällt beim Zielwechsel auf 0), Markieren und markersuchend, der sich biegende Strahl
  bei Zielsuche, Umkreisen bei Zielsuche + Pendeln.
- **Dateien:** `js/game/combat.js`, `js/gfx/shots.js`, `fx-waffen.js`, `js/gfx/enemies.js`.
- **Abnahme:** Selbsttest: Bohren +15 % je s bis +50 % bei ●●, Dauerschaden über 10 s gegen ein Ziel = 7.1 ±3 %; Markierbonus 10/20/30 %, zwei Marker addieren
  nicht; markersuchendes Geschoss lenkt ohne Markierung nicht. Standbilder: Zielstrahl neben Knickstrahl auf dasselbe seitliche Ziel – sichtbar verschieden;
  Umkreiser am Bollwerk.

### BAU-6 – Superwaffen im Bauplan, Testgelände-Baukasten, Nachmessung

- **Ziel:** Abschnitt 6 (Ausbaustufe = Aufladen, Stufe 10 mit Kettenreaktion), 5.4; danach Messung.
- **Dateien:** `js/data/weapons.js` (`TRAITS.base.lader.tiers`), `js/model/plan.js`, `stats.js`, `js/game/combat.js`, `js/ui/hud.js`, `js/ui/testpanel.js`,
  `tools/balance/bal.js` (Tabelle der 217 Rezepte: DPS, Hitze, sechs Lagen).
- **Abnahme:** Selbsttest: Dauerschaden jeder Superwaffe = 1,25 × Automatik (±2 %) in allen Ausbaustufen; Aufladen 1/2/3 auf Stufe 1/4/7. **Messung der Lagen:**
  sechs Testaufstellungen auf dem Testgelände (15 Drohnen; ein Panzer; Bollwerk mit Hüter; Boss-Attrappe; Gang mit Geschützen; Querläufer und Kamikaze); je
  Lage gehört die gemessen beste Zweierwaffe zu den ersten fünf der Rechnung, und keine Waffe ist in mehr als zwei Lagen die beste. Danach Auftrag an
  Balancing (Handfaktoren, 7.3) und an den Anforderungs-Agenten (`SPIELDEFINITION.md` 8).

---

## 9. Annahmen, offene Punkte, Menschen-Urteil

**Annahmen (selbst entschieden):**

1. Der Träger zählt beim Vergleich nicht: Zwei Waffen mit gleichen Eigenschaften gelten als gleich, auch wenn eine ein Strahl ist.
2. Doppelte Bausteine nur in 13 Meisterrezepten. Vorher waren bis zu vier gleiche in jeder Waffe möglich; das hätte Zwillinge ergeben.
3. Alles doppelt ist dasselbe wie die nächste Stufe (Rang 2) – nur so ist die Fusion wegunabhängig.
4. Nutzlast ist Einstecken, keine Fusion, und darf deshalb vom Weg abhängen.
5. Upgrades gehen bei der Fusion mit statt ins Lager zurück.
6. Meisterung bei Stufe 4, 7 und 10; welche Eigenschaft, steht fest statt wählbar – sonst stapelten gleiche Waffen im Lager nicht mehr.
7. „Bohren" ist eine neue Eigenschaft: Ohne sie unterschiede sich ein Strahl vom Geschoss nur im Aussehen.
8. Das „?" für gültige, unbekannte Paare bleibt; ohne Tipps sind nur die unmöglichen.
9. Die Drohnen heißen in ihren Fusionen mit Strahlen „Knickstrahl": Der Strahl biegt sich, statt wie beim Gewehr vom Schiff aus zu schwenken.

**Offen (hält die Umsetzung nicht auf):**

- Drop-Lenkung auf ausgerüstete Bausteine (5.3)? · Soll eine Nutzlast auch ohne Explosion möglich werden? · Führt der Händler auch Meisterrezepte?
- `SPIELDEFINITION.md` 8 sagt noch, Ablehnungen kämen mit Begründung und Upgrades wanderten bei Fusion ins Lager; das ist überholt.

**Nur ein Mensch kann beurteilen:**

- Ob man 21 Symbole auseinanderhält und die Punkte am Handy im Vorbeigehen liest.
- Ob ● gegen ●● im Flug wirklich auffällt, vor allem bei Selbstzielen, Bohren und Blenden.
- Ob eine schwächer gewordene Nebeneigenschaft als Preis oder als Verlust empfunden wird.
- Ob „Kombination nicht möglich" ohne Hinweis genügt oder frustriert, und ob „gleiche Stufe = Fusion, verschiedene Stufe = einstecken" von selbst klar wird.
- Ob fünf Laderinge am Handy neben dem Fliegen zu bedienen sind.
- Ob sich 80 Minuten für zehn Missionen nach ständigem Vorankommen oder nach Hetze anfühlen.
