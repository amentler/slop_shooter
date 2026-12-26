# Crafting-Baum – Stoffe, Formgeber, Wirkungen

Stand: 23.12.2026. Konzept, kein Code. Legt fest, **welche Grundbausteine es gibt und was mit was was ergibt**. Eigenschaften mit
Stärken, Fusionsregeln, Schlüssel, Spielstand, Formeln, Rezeptbuch und Händler-Mechanik stehen in `WAFFEN.md`. Alle Zahlen sind
Startwerte **(V)** für das Balancing; Stärken ●/●●/●●● und ihre Werte gelten nach `WAFFEN.md` 2.6. Nennt eine Tafel hier eine
Zahl, die davon abweicht, gilt `WAFFEN.md`.

**Drei Regeln stehen über allem:** (1) Keine zwei Waffen haben dieselben Eigenschaften. (2) Das Ergebnis hängt nur von den Zutaten
ab, nicht von der Reihenfolge. (3) Nicht alles geht; dann meldet das Spiel nur „Kombination nicht möglich".

Inhalt: 1 Leitidee · 2 Grundbausteine · 3 Kombinationstafeln (3.10 Prüftabelle aller Rezepte) · 4 Tiefe · 5 Elemente und Gegner ·
6 Entdecken und Händler · 7 Abgleich mit dem Bestand · 8 Risiken, Annahmen · 9 Aufgaben

---

## 0. Gebauter Stand

Gebaut ist eine vereinfachte erste Fassung; sie gilt, wo sie von den Abschnitten unten abweicht. Daten: `js/data/weapons.js`,
Regeln: `js/model/catalog.js`, Zustände: `js/game/states.js` mit `SP.ZUSTAND`.

- **Träger** (`art: 'traeger'`): `blase`, `kanone` (Schnellfeuer), `strahl`, `stoss` (Stoßwelle). **Rohstoffe** (`roh`): `flamme` (Feuer), `eis`, `blitz`,
  `licht`; sie wirken nur bei Berührung des eigenen Schiffs. **Formgeber** (`form`): `gewehr`, `streu`, `welle`, `drohne`, `lader`.
- Ein Rohstoff braucht einen Träger:

| | Energieblase | Schnellfeuer | Energiestrahl | Stoßwelle |
|---|---|---|---|---|
| Feuer | Brandrakete | Brandgeschosse | Flammenwerfer | Feuerwalze |
| Licht | Photonengeschoss | Pulslaser | Laser | Blendwelle |
| Eis | Frostkugel | Frosthagel | Froststrahl | Frostwelle |
| Elektro | Elektroschuss | Funkenhagel | Lichtbogen | Impulswelle |

- Stoßwelle mit den übrigen: Streulauf = Brandung · Scharfschützengewehr = Druckspeer · Pendellauf = Dünung · Suchdrohnen = Fernbeben · Kanone = Schockwelle ·
  Schnellfeuer = Trommelwelle · Energieblase = Bebenkugel · Energiestrahl = Resonanzstrahl. Regeln: `WAFFEN.md`, Abschnitt 0.

- `flammenwerfer` und `laser` sind selbst Zutaten. In Kennungen stehen sie als `flamme` und `laser`, damit alte Kennungen gültig bleiben.
- Eine Waffe hat höchstens einen Rohstoff; nur Licht und Feuer kommen auch gemeinsam vor. Nicht möglich sind Rohstoff + Rohstoff und
  Rohstoff + Formgeber ohne Träger.
- Höchstens vier Zutaten. Suchdrohnen dürfen bei Waffen mit Geschossen als fünfte dazu (Frost-Photonenbombe + Suchdrohnen = Such-Frost-Photonenbombe).
- Nicht gebaut: Mischstoffe, Reaktionen am Gegner, Anfälligkeiten, Marker, Nutzlast, mehrfache Zutaten.

---

## 1. Leitidee


Jede Waffe beantwortet drei Fragen: **Woraus** besteht sie (Stoff), **wie** verlässt sie das Schiff (Formgeber) und **wie
fliegt oder zielt** sie (Wirkung). Ein Stoff allein ist roh: Er wirkt in die Fläche, trifft ohne Zielen und ist schwach.
Erst ein Formgeber bündelt ihn zu etwas Gerichtetem – Kugel, Strahl oder Geschosshagel –, und erst Gerichtetes lässt sich
streuen, lenken und zielen. Zwei Stoffe verbinden sich zu einem dritten, und dieselbe Verbindung geschieht auch am Gegner,
wenn zwei Waffen dasselbe Ziel treffen. Wer drei Bausteine kennt, kann deshalb die nächsten dreißig Ergebnisse vorhersagen –
und stößt trotzdem auf ein Dutzend, die erst im Nachhinein einleuchten.

**Die Muster, die sich durchziehen:**

| Nr. | Muster | Merksatz für den Spieler |
|---|---|---|
| M1 | Stoff + Formgeber = Waffe | „Licht in der Blase fliegt, Licht im Strahl schneidet." Jede Zeile × jede Spalte geht. |
| M2 | Fläche oder Richtung | „Roh trifft alles ein wenig, gebündelt trifft eines richtig." Wirkungen brauchen etwas Gerichtetes. |
| M3 | Jeder Stoff hat eine Handschrift | Licht durchdringt, Feuer brennt und sprengt, Eis bremst, Blitz springt – in jeder Form dieselbe. |
| M4 | Stoff + Stoff = neuer Stoff | Feuer + Eis = Wasser. Das Mischungsverhältnis zählt: mehr Feuer als Eis = Dampf. |
| M5 | Was in der Werkstatt gilt, gilt am Gegner | Brennender Gegner + Eistreffer = nass. Reaktionen verraten Rezepte und umgekehrt. |
| M6 | Jede Zutat bringt ihre Eigenart mit | Jede Fusion kann etwas, das keine der beiden Zutaten konnte. Nie einfach „mehr Schaden". Doppelte Zutaten gibt es nur in Meisterrezepten. |
| M7 | Kanone lädt auf, was da ist | Jede Waffe + Kanone = dieselbe Waffe als von Hand ausgelöste Entladung. |
| M8 | Selbst treffen lohnt | Geschick 1,0 · markersuchend 0,85 · zielt selbst 0,7 · zielsuchend 0,55 · roh ≤ 0,25 je Ziel (`WAFFEN.md` 7.1). |

---

## 2. Die Grundbausteine

13 Grundbausteine: 4 Stoffe, 3 Formgeber, 6 Wirkungen. Jeder ist kaufbar, droppt und funktioniert allein im Waffenplatz.
Kachelform im Inventar zeigt die Art: **Stoff = Kreis, Formgeber = Quadrat, Wirkung = Raute, Kanone = Ring.**

### 2.1 Stoffe (`art: 'stoff'`) – allein roh und flächig

| Stoff | Kennung | Allein heißt er … und tut | Träger roh | Profil St. 1 (V) | Handschrift in jeder Form | Preis | ab | Farbe |
|---|---|---|---|---|---|---|---|---|
| **Licht** | `licht` (neu) | **Streulicht**: Alle Gegner im Bild nehmen dauernd minimalen Schaden. Räumt nichts allein ab, aber nichts entkommt unversehrt. | Feld | 1,5/s je Gegner, Hitze 4/s | sofort bzw. sehr schnell, **durchdringt** alles, dafür schwächer je Treffer; stark gebündelt **blendet** es | 1 000 | Start | Weißgelb `#fff6c0` |
| **Feuer** | `flamme` (bleibt) | **Flammenwerfer**: kurzer Kegel, trifft alles darin, setzt in Brand. | Kegel | wie heute (3 × 15 + Brand 6/s, Hitze 9) | **brennt** (Schaden über Zeit); eingeschlossen **sprengt** es | 1 500 | nach M1 | Orange `#ff7a1a` |
| **Eis** | `eis` (neu) | **Frosthauch**: Kältering um das Schiff (Radius 90). Gegner darin werden langsam und frieren nach 2,5 s ein. | Aura | 4/s je Ziel, Kälteaufbau 40/s, Hitze 3,5/s | **bremst**, friert ein; Gefrorenes zerspringt unter Wucht | 1 500 | nach M2 | Eisblau `#a8f0ff` |
| **Blitz** | `blitz` (neu) | **Funkenschlag**: Alle 0,5 s springt ein Funke auf den nächsten Gegner im Umkreis 120 und einmal weiter. | Aura (Einzelziel) | 7 je Funke = 14/s, Hitze 3,5/s | **springt über** (Kettenblitz), jeder Sprung 60 % | 1 500 | nach M3 | Violettweiß `#d9b3ff` |

Rohe Stoffe verlangen Position statt Zielen: Streulicht gar nichts (dafür fast kein Schaden), Flammenwerfer und Frosthauch
Nähe, Funkenschlag mittlere Nähe. Sie feuern dauernd und heizen dauernd – abschalten, wenn nichts im Bild ist.

### 2.2 Formgeber (`art: 'form'`) – allein eine vollwertige, neutrale Waffe (Schadensart Energie)

| Formgeber | Kennung | Macht aus einem Stoff | Allein heißt er … und tut | Profil St. 1 (V) | Zielart | Preis | ab | Farbe |
|---|---|---|---|---|---|---|---|---|
| **Energieblase** | `blase` (bleibt) | eine **Kugel**: groß, langsam, platzt beim Treffer (Radius 24), kann Nutzlast tragen | **Energieblase** – bis zum 26.12.2026 die Startwaffe; seither beginnt man mit Schnellfeuer und Kanone (`SP.START_GEAR`, BALANCE.md 35). Ein Treffer zerstört in Mission 1 fast alles, die Dicken brauchen 2–3. | 37 × 1,11/s = 41 DPS, Tempo ×0,65, Hitze 5,1 (Profil der bisherigen Pistole) | Geschick | 500 | Start | Goldgelb `#ffe066` (übernimmt die Pistolenfarbe; Blau wird frei für Wasser) |
| **Energiestrahl** | `strahl` (neu) | einen **Strahl**: trifft sofort, solange man in der Spalte steht | **Energiestrahl**: Dauerstrahl bis 60 % der Feldhöhe, endet am ersten Ziel. | 12,5 × 3 = 38 DPS, Hitze 9,0 (Profil des bisherigen Lasers) | Geschick | 1 500 | nach M1 | Türkis `#3de0ff` |
| **Schnellfeuer** | `kanone` (bleibt) | einen **Geschosshagel**: klein, schnell, viele Treffer – trägt Zustände am schnellsten auf | **Schnellfeuer**: wie heute. | 6,2 × 5,7 = 35 DPS, Hitze 9,7 | Geschick | 1 200 | Start | Bernstein `#ffa126` |

Projektilgröße und -tempo sind damit keine eigenen Bausteine, sondern die Wahl des Formgebers (groß/langsam – sofort –
klein/schnell) plus Stoff (Licht ×2 Tempo) plus Aufladung.

### 2.3 Wirkungen (`art: 'wirkung'`) – allein verschießen sie einfache Energiegeschosse

| Wirkung | Kennung | Allein | In einer Waffe | Zielart | Spielerhandlung | Preis | ab | Farbe |
|---|---|---|---|---|---|---|---|---|
| **Streulauf** | `streu` | Fächer aus 3 Geschossen (wie heute); **jede Stufe zwei Schüsse mehr**, ohne Grenze (Stufe 10: 21) | dieselbe Zahl Kugeln, Geschosse oder Strahlen: 1 + 2 × Stufe (`WAFFEN.md` 2.6.1) | Geschick | Abstand wählen: nah = alles trifft ein Ziel, fern = Breite | 1 200 | Start | Pink `#ff5ad9` |
| **Scharfschützengewehr** | `gewehr` | zielt beim Abfeuern selbst (Umkreis 200), schnell, Durchschlag 1 | richtet Geschoss/Strahl beim Abfeuern aufs nächste Ziel | zielt selbst 0,7 | in Reichweite bleiben | 1 200 | nach M2 | Grün `#66ff5a` |
| **Pendellauf** | `welle` | Geschosse pendeln in Schlangenlinie | Geschoss pendelt, Strahl schwenkt: bestreicht eine breite Bahn | Geschick | Bahn über die Gruppe legen | 1 500 | nach M3 | Minze `#3dffd0` |
| **Suchdrohnen** | `drohne` | kleine Drohnen suchen ihr Ziel | Geschosse lenken nach; Strahlen richten sich aus | zielsuchend 0,55 (Strahl 0,7) | keine – dafür am schwächsten | 2 000 | nach M4 | Flieder `#b08cff` |
| **Marker** | `marker` (neu) | Markiergeschoss: Ziel nimmt 6 s lang +20 % von allem | Treffer markieren; mit Suchdrohnen **markersuchend** (0,85) | Geschick | erst markieren, dann wirkt der Rest | 1 500 | nach M4 | Signalrot `#ff3d5a` |
| **Kanone** | `lader` | lädt sichtbar, feuert von Hand ein großes Geschoss (120 je Ladung, 2,6 s) | macht aus jeder Waffe ihre Entladung (`WAFFEN.md` 6) | Geschick, von Hand | Zeitpunkt und Position des Auslösens | 2 000 | nach M1 | Stahlblau `#9fd0ff` |

**Fingerabdruck der Grundbausteine:**

| Baustein | Eigenschaften auf Stufe 1 | beste Lage | Baustein | Eigenschaften auf Stufe 1 | beste Lage |
|---|---|---|---|---|---|
| Streulicht | Durchschlag 2 · Blenden 1 · Reichweite 1 | Gänge | Streulauf | Streuung 2 · Splitter 1 | Schwarm |
| Flammenwerfer | Brand 2 · Explosion 1 | Panzer | Scharfschützengewehr | Selbstzielen 2 · Durchschlag 1 · Tempo 1 | Flanken |
| Frosthauch | Kälte 2 · Splitter 1 | Flanken | Pendellauf | Pendeln 2 · Durchschlag 1 | Schildträger |
| Funkenschlag | Kettenblitz 2 · Selbstzielen 1 | Schwarm | Suchdrohnen | Zielsuche 2 · Explosion 1 | Schildträger |
| Energieblase | Größe 2 · Explosion 1 | Schwarm | Marker | Markieren 2 · Tempo 1 | Boss |
| Energiestrahl | Bohren 2 · Reichweite 1 | Panzer | Kanone | Größe 2 · Aufladen 1 | Panzer |
| Schnellfeuer | Takt 2 · Tempo 1 | Boss | | | |

Jede dieser Eigenschaften bleibt in jeder Fusion erhalten, höchstens schwächer. Einzige Ausnahme: Feuer und Eis löschen Brand und
Kälte aus (`WAFFEN.md` 2.7). Roh heißt das: Im Flammenwerfer Zerstörtes verpufft, Gefrorenes im Frosthauch zerspringt, Streulicht
dringt durch Schilde.

### 2.4 Was aus den heutigen Grundwaffen wird

| Heute | Künftig |
|---|---|
| Pistole | **entfällt**; die Energieblase übernimmt Rolle, Profil und Farbe. Alte Pistolen werden Energieblasen gleicher Stufe. |
| Energieblase | Formgeber, bis 26.12.2026 **Startwaffe** (1 Stück Stufe 1 im ersten Waffenplatz). Ist jetzt Fusionszutat. |
| Schnellfeuer | Formgeber „Geschosshagel" – macht aus einem Stoff kleine, schnelle Geschosse (bisher Wirkung). |
| Laser | wird **Ergebnis**: Licht + Energiestrahl. Die Kennung `laser` bleibt als Rezeptkennung gültig. |
| Flammenwerfer | ist der rohe Stoff Feuer; Name und Verhalten bleiben. |
| Scharfschützengewehr, Streulauf, Pendellauf, Suchdrohnen, Kanone | bleiben Wirkungen. |
| Marker | neu, Wirkung, bewusst eng kombinierbar (3.5). |
| Raketen | gibt es nicht (bereits umgewandelt). |
| abprallend (`prall`), Kettenblitz als eigene Wirkungen | Abprallen ist seit 24.12.2026 ein **eigener Formgeber** (`gummi`, Gummigeschoss, gebaut; Regeln in `WAFFEN.md`). Überspringen bringt der Stoff Blitz, kein eigener Baustein. Der Mischstoff Kristall ist nicht gebaut; käme er, brächte er das Abprallen zusätzlich mit. |

Freischaltung gestaffelt gegen Überforderung: Start 4 Bausteine (Energieblase, Schnellfeuer, Streulauf, Licht), nach
M1 +3, nach M2 +2, nach M3 +2, nach M4 +2. Was ein alter Spielstand schon besitzt, bleibt nutzbar.

---

## 3. Kombinationstafeln

### 3.1 Die Grundregel „Fläche oder Richtung" (M2)

Jeder Bauplan ist entweder **flächig** (Stoff ohne Formgeber: Feld, Kegel, Aura) oder **gerichtet** (hat einen Formgeber
oder besteht nur aus Wirkungen, die ihre eigenen Geschosse verschießen).

| Auf einen flächigen Bauplan passt | passt nicht |
|---|---|
| ein Stoff, der sich mit ihm mischt; jeder Formgeber (bündelt ihn); Kanone (Entladung) | Streulauf, Scharfschützengewehr, Pendellauf, Suchdrohnen, Marker; ein Stoff, der sich nicht mischt |

Der Grund: Was schon überall hinwirkt, lässt sich nicht streuen, lenken oder zielen. Er steht hier für Umsetzer; der Spieler sieht
nur „Kombination nicht möglich". Beim Zerlegen kommen mit dem Formgeber auch die Richtwirkungen heraus (als eigene
Grundwaffen, nichts geht verloren); der Rest bleibt gültig.

Die Reihenfolge ist trotzdem egal: Licht + Streulauf + Energieblase ist der Photonenfächer. Nur der Weg über Licht + Streulauf ist
gesperrt, die beiden anderen führen hin.

### 3.2 Stoffe mischen (Stoff × Stoff)

Gemischt wird im Bauplan: Die Zutaten bleiben `flamme`, `eis` …, Schadensart und Eigenschaften ergeben sich aus der Tabelle
(Reihenfolge = Vorrang). Ein Mischstoff ohne Formgeber ist wieder eine rohe, flächige Waffe.

| Paar | Ergebnis | Handschrift | Roh heißt er … und tut | Warum logisch | Farbe |
|---|---|---|---|---|---|
| Feuer + Eis (gleich viel) | **Wasser** | **stößt zurück**, macht nass, löscht; wenig Schaden (×0,6) | **Schwall**: kurzer breiter Kegel, schiebt kleine Gegner weg | Eis schmilzt | Tiefblau `#2e6bff` |
| Feuer + Eis, **mehr Feuer** (`flamme2_eis`) **Ü** | **Dampf** | **verweilt** als Wolke (2,5 s, 30 % Schaden/s), **blendet** | **Dampfschleier**: Wolke ums Schiff (Radius 70); gezielte Gegnerschüsse streuen | Wasser, weiter erhitzt | Weißgrau `#dfe8ee` |
| Feuer + Eis, **mehr Eis** (`flamme_eis2`) | bleibt **Wasser** | durchnässt und bremst | **Graupelguss** (Meisterrezept): Kegel aus Schneeregen | kaltes Wasser ist Wasser | Tiefblau |
| Feuer + Blitz | **Plasma** | **schmilzt** Schilde und Panzerung (Zustand „angeschmolzen"), halbe Reichweite, voller Schaden | **Bugglut** **Ü**: glühender Kranz direkt am Bug (Radius 40), sehr hoher Schaden – eine Rammwaffe | Blitz ionisiert die Flamme | Magenta `#ff4dd8` |
| Eis + Licht **Ü** | **Kristall** | **prallt ab** und **bricht**: Kugeln/Geschosse 2 Abpraller (je −25 %), Strahlen fächern hinter dem ersten Ziel in 3 Teilstrahlen (je 40 %) | **Splitterkranz**: 6 Kristalle kreisen ums Schiff, schneiden bei Berührung; jeder fängt ein Gegnergeschoss ab und wächst in 4 s nach | Licht bricht sich im Eis | schillernd (`rainbow`) |
| Licht + Feuer, Licht + Blitz, Eis + Blitz | mischen **nicht**. Mit einem Formgeber bleiben beide nebeneinander, Schaden hälftig (Hitzestrahl). **Roh nicht möglich:** Das wäre nur eine Fläche mit zwei schwachen Wirkungen, ohne neue Eigenart. | – | – | – | zweifarbig |

- **Mischstoffe behalten die Eigenarten ihrer Stoffe** in schwächerer Form (`WAFFEN.md` 2.2): Wasser und Dampf platzen und splittern noch,
  Plasma springt noch über, Kristall bremst und durchdringt noch. Nur Brand und Kälte vergehen, wenn Feuer auf Eis trifft.
- Höchstens **zwei Stoffe nach dem Mischen**. Drei Stoffe gehen mit Formgeber, wenn zwei davon mischen (Feuer + Eis + Licht = Wasser +
  Licht); roh nicht, weil dann zwei unvermischte übrig bleiben. Alle vier gehen nie: Es blieben immer drei übrig.
- Wasser + Blitz und Wasser + Eis sind absichtlich **keine** Mischstoffe, sondern Reaktionen am Gegner (5.3).

### 3.3 Stoff × Formgeber (M1) – die Haupttafel

Jede Zelle: **Name** – Wirkung. Die Logik ist immer dieselbe: Handschrift des Stoffs (Zeile) in der Form des Formgebers
(Spalte). Spalte „geladen" = roher Stoff + Kanone (M7). **Ü** = Überraschung.

| Stoff | roh | + Energieblase (Kugel) | + Energiestrahl | + Schnellfeuer (Hagel) | roh + Kanone (Entladung) |
|---|---|---|---|---|---|
| *Energie* (kein Stoff) | – | **Energieblase** | **Energiestrahl** – kurz, endet am ersten Ziel | **Schnellfeuer** – Startwaffe | **Kanone** – ein großes Geschoss, zweite Startwaffe: schießt als einziger Formgeber auch allein brauchbar |
| **Licht** | Streulicht – alle im Bild, minimal | **Photonengeschoss** – doppelt so schnell, durchdringt alle, Treffer ×0,75 | **Laser** – volle Feldhöhe, durchdringt alle, ×0,8 | **Lichtnadeln** – sehr schnelle Nadeln, Durchschlag 2 | **Blendblitz Ü** – alle Gegner im Bild: kräftiger Schaden und 2,5 s geblendet. Die schwächste Waffe wird zur bildweiten Entladung. |
| **Feuer** | Flammenwerfer | **Sprengkopf** – explodiert (Radius 70) und zündet | **Feuerstrahl** – mittlere Reichweite, Brand stapelt sich schnell auf allem Berührten | **Brandgeschosse** – jeder Treffer zündet nach | **Feuerstoß** – Flammenwalze vom Schiff nach vorn |
| **Eis** | Frosthauch | **Frostkugel** – zweiter Treffer friert ein; Gefrorenes nimmt von Kugeln ×1,5 | **Eisstrahl** – friert sein Ziel nach 1 s ein | **Eisnadeln** – schnellster Kälteaufbau, wenig Schaden | **Kältestoß** – Ring vom Schiff: friert alles im Radius 2 s ein, bremst Gegnergeschosse darin um die Hälfte |
| **Blitz** | Funkenschlag | **Kugelblitz Ü** – langsame Kugel, die nicht treffen muss: Sie schlägt im Vorbeiflug auf alles im Umkreis 70 | **Lichtbogen** – kurzer Bogen, rastet im Kegel vor dem Schiff ein, springt auf 2 weitere (zielt selbst, 0,7) | **Funkenhagel** – jeder Treffer springt einmal | **Donnerschlag** – trifft den stärksten Gegner im Bild und springt durch bis zu 8 |
| **Wasser** | Schwall | **Wasserbombe** – platzt, durchnässt die Umgebung (Radius 60), stößt weg | **Wasserwerfer Ü** – kaum Schaden, schiebt sein Ziel stetig nach oben: hält Kamikaze und Stachel auf Abstand | **Sprühfeuer** – macht nass, bremst den Vormarsch | **Flutwelle** – Wand über die ganze Breite: schiebt alle normalen Gegner zurück und durchnässt sie |
| **Plasma** | Bugglut | **Plasmakugel** – halbe Reichweite, schmilzt: 50 % Schaden durch geschlossene Schilde | **Schneidstrahl** – sehr kurz, sehr stark, schmilzt | **Plasmanadeln** – kurze Reichweite, schmelzen schnell an | **Kernschmelze** – Kugel bleibt am Einschlag 3 s als Glutzone liegen |
| **Dampf** | Dampfschleier | **Dampfkugel** – hinterlässt am Einschlag eine Wolke, die blendet und verbrüht | **Dampfstrahl** – kurzer breiter Strahl, zieht eine Wolkenspur | **Dampfstöße** – viele kleine Wolken | **Kesselstoß** – Wolke über das halbe Feld, 4 s |
| **Kristall** | Splitterkranz | **Prallkugel** – springt von Rändern, Gelände und Gegnern ab (wie das gebaute Gummigeschoss) | **Prismenstrahl** – bricht hinter dem ersten Ziel in drei Farben auf | **Querschläger** – kleine Abpraller, füllen enge Gänge | **Splittersturm** – Kranz aus 12 Splittern, die 3 s durchs Feld prallen |

Zwei nicht mischende Stoffe in einer Form (z. B. Licht + Feuer + Strahl = **Hitzestrahl**) haben keine eigene Zelle: Sie
verhalten sich wie die Zelle des ersten Stoffs und tragen zusätzlich den Zustand des zweiten, Schaden hälftig.

### 3.4 Formgeber × Formgeber

| Paar | Ergebnis | Wirkung | Warum logisch |
|---|---|---|---|
| Energieblase + Energiestrahl | **Energieleine Ü** | Die Kugel fliegt langsam voraus und bleibt über einen Strahl mit dem Schiff verbunden. Die Kugel trifft wie gewohnt; die **Leine schneidet**, was sie überstreicht (40 % des Strahlschadens). Seitwärts fliegen zieht die Leine durch die Reihe. | Kugel am Strahl – beides bleibt sichtbar |
| Energieblase + Schnellfeuer | **Repetierer** | Blasen in schneller Folge, kleiner, Radius 18 | viele kleine statt einer großen |
| Energiestrahl + Schnellfeuer | **Impulslauf** | Strahl wird in kurze, sehr schnelle Impulse zerhackt (Durchschlag 1); mit Licht = **Pulslaser** | der Takt zerhackt den Strahl |
| alle drei | – | „Kombination nicht möglich" (höchstens 2 Formgeber) | Lesbarkeit |

Jede dieser Formen nimmt Stoffe wie in 3.3 (Feuerleine: die Leine zündet; Frostrepetierer; Brandimpulse …) – Namen nach
Regel „Stoffname + Formname". Die **Leine** nimmt nur Stoffe und die Kanone: Streuen, Zielen, Pendeln oder Suchen kann sie nicht, weil
sie am Schiff hängt. Diese vier Verbindungen unterschieden sich nur im Namen und sind gestrichen.

### 3.5 Wirkungen: auf Geschoss/Kugel, auf Strahl, untereinander

| Wirkung | auf Geschoss und Kugel | auf Strahl |
|---|---|---|
| Streulauf | Fächer aus 1 + 2 × Stufe Schüssen, dazu Splitter | ebenso viele Strahlen (gezeichnet höchstens 5 breitere), die sich nur nah bündeln |
| Scharfschützengewehr | richtet sich beim Abfeuern aus, Durchschlag, schnell | Strahl **schwenkt** aufs nächste Ziel im Umkreis |
| Pendellauf | pendelt; mit Zielsuche **umkreist** es das Ziel | schwenkt hin und her |
| Suchdrohnen | lenkt nach und platzt | Strahl **biegt sich** zum Ziel |
| Marker | Treffer markieren; mit Suchdrohnen markersuchend | nicht möglich |
| Kanone | Entladung der Waffe, von Hand | breiter Strahlstoß |

Wirkung × Wirkung (ohne Stoff und Formgeber verschießen sie Energiegeschosse; mit Formgeber gilt dasselbe für dessen Form):

| | Streulauf | Scharfschützeng. | Pendellauf | Suchdrohnen | Marker | Kanone |
|---|---|---|---|---|---|---|
| **Streulauf** | (Stufe) | Splitterlauf | Wellenfächer | Drohnenrudel | ✗ | **Nova-Salve** |
| **Scharfschützeng.** | | (Stufe) | Pendelschuss | **Spürgeschoss** – durchschlägt, sucht dann das nächste Ziel | **Spähergewehr** | Präzisionsschuss |
| **Pendellauf** | | | (Stufe) | **Umkreiser** – trifft von hinten, am Schild vorbei | ✗ | Natternfächer |
| **Suchdrohnen** | | | | (Stufe) | **Spürdrohnen Ü** – lenken **nur** auf Markiertes, dafür 0,85 statt 0,55 | Jagdrudel (heute „Drohnenschwarm") |
| **Marker** | | | | | (Stufe) | ✗ |

Marker laut Auftraggeber vorerst nur mit Energieblase (**Markierkugel**), Scharfschützengewehr und Suchdrohnen; auch
Dreier daraus (Markierkugel + Suchdrohnen = markersuchende, markierende Kugel).

### 3.6 Dieselbe Zutat noch einmal

Zwei gleiche Waffen gleicher Stufe ergeben immer die nächste Stufe. Bringt eine **andere** Waffe denselben Baustein noch einmal mit,
geht das nur, wenn daraus ein **benanntes Meisterrezept** wird (3.10, 13 Stück): Schrapnellkopf, Brandkopf, Breitlaser, Fernlanze …
Alles andere ist nicht möglich. Grund: Freie Doppelungen sind auf Stufe 1 zwar verschieden, laufen auf hohen Stufen aber mit der
einfachen Waffe zusammen (`WAFFEN.md` 2.8). Höhere Stapel (drei und vier gleiche) entfallen ganz; an ihre Stelle treten Stufen.

### 3.7 Nutzlast und Aufladung

- **Nutzlast** (Regeln und Schaden: `WAFFEN.md` 2.3): Eine schwächere Waffe steckt in einer stärkeren, die **explodiert** –
  also in allem mit Energieblase. Die Nutzlast bestimmt, was die Splitter sind:

| Nutzlast | Splitter … | Beispiel |
|---|---|---|
| Energieblase | einfache Splitter | billigste Nutzlast |
| Sprengkopf | explodieren und zünden selbst | Sprengkopf 3 ◂ Sprengkopf 2 = **Splittersprengkopf** (Vorgabe des Auftraggebers) |
| Kugel/Geschoss eines Stoffs | tragen dessen Handschrift (durchdringen, frieren, springen einmal, prallen einmal ab) | Frostkugel ◂ Funkenhagel |
| Strahlwaffe | kurze Strahlstiche vom Einschlag aus (Reichweite 80) | Sprengkopf ◂ Laser = **Strahlenkranz** |
| roher Stoff **Ü** | kein Splitter, sondern ein kleines **Feld des Stoffs am Einschlag** (Radius 50, 1,5 s): Kältefeld, Glutfeld, Lichtblitz | Frostkugel ◂ Streulicht = **Prismenbombe**: friert ein, das Licht bricht sich im Gefrorenen (5.3) – die Waffe reagiert mit sich selbst |
| Wirkungen (Streu, Welle, Such, Marker) | mehr Splitter / Spiralen / suchen / markieren 3 s | wie `WAFFEN.md` 2.2 |
| Kanone; Waffe mit eigener Nutzlast oder mehr als vier Bausteinen | – | nicht möglich |

- **Aufladung:** Kanone + beliebige Waffe = deren Entladung, von Hand ausgelöst; Form nach Träger (`WAFFEN.md` 6),
  Stoff-Entladungen nach 3.3, rechte Spalte. Gerichtete Stoffwaffen heißen nach Regel „Kernname + -kanone": **Laserkanone**
  (die vom Auftraggeber genannte: alle paar Sekunden ein sehr kräftiger Laserstrahl), **Sprengkanone**, Frostkanone,
  Kugelblitzkanone. Energieblase + Kanone = **Bombarde** (heute „Plasmakanone" – Plasma ist jetzt ein Stoff).

### 3.8 Was nicht geht

Die vollständige Liste steht als Regel mit Rang 1 in `WAFFEN.md` 2.5 (`SP.PLAN.bann`). Der Spieler sieht in **jedem** Fall nur
**„Kombination nicht möglich"**, vorerst ohne Begründung und ohne Tipp.

| nicht möglich | Beispiel | interner Grund |
|---|---|---|
| Stoff ohne Formgeber + Richtwirkung oder Marker | Streulicht + Streulauf | `form` |
| zwei nicht mischende Stoffe ohne Formgeber | Streulicht + Funkenschlag | `verbinden` |
| Energieleine + Streulauf, Scharfschützengewehr, Pendellauf, Suchdrohnen, Marker | | `leine` |
| Marker + alles außer Energieblase, Scharfschützengewehr, Suchdrohnen | Marker + Kanone | `marker` |
| dritter Formgeber, dritter Stoff nach dem Mischen, vierte Wirkung | | `formen`, `stoffe`, `wirkungen` |
| doppelter Baustein ohne Meisterrezept | Laser + Breitbandstrahl | `doppelt` |
| verschiedene Stufen, und die stärkere Waffe explodiert nicht | Laser 2 + Streulauf 1 | Rang 6 |
| aufladende Waffe als Nutzlast | Sprengkopf 3 + Nova-Salve 2 | `nutzlast` |

### 3.9 Die zwölf Überraschungen

| Nr. | Überraschung | Warum sie im Nachhinein einleuchtet |
|---|---|---|
| Ü1 | Blitz + Energieblase = Kugelblitz, der nicht treffen muss | Ein Kugelblitz schlägt auf die Umgebung über |
| Ü2 | Energieblase + Energiestrahl = Energieleine | Zwei Formen zugleich: Kugel am Strahl |
| Ü3 | Eis + Licht = Kristall (prallt, bricht) | Licht bricht sich im Eis |
| Ü4 | Wasser mit mehr Feuer = Dampf | Mischungsverhältnis statt neuer Zutat |
| Ü5 | Wasserwerfer macht kaum Schaden und ist trotzdem stark | Er hält Selbstmord-Gegner auf Abstand und bereitet Blitz und Eis vor |
| Ü6 | Plasma roh = Bugglut, eine Rammwaffe | Plasma ist zu heiß für Reichweite |
| Ü7 | Streulicht + Kanone = Blendblitz | Aus „überall ein wenig" wird „überall auf einmal" |
| Ü8 | Spürdrohnen suchen nur Markiertes | Wunsch des Auftraggebers; belohnt den eigenen Treffer |
| Ü9 | Roher Stoff als Nutzlast = Feld am Einschlag | Roh bleibt roh, auch im Sprengkopf |
| Ü10 | Reaktionen am Gegner folgen den Rezepten (5.3) | brennend + Eis = nass, gefroren + Licht = Brechung |
| Ü11 | Gefrorener Spalter zerspringt ohne Scherben; gefrorene Mine ist ein Blindgänger; brennender Kamikaze zündet verfrüht | Zustände greifen in das Verhalten der Gegner ein (5.4) |
| Ü12 | Spiegel-Gegner „beschlagen" durch Wasser und Dampf und verlieren ihre Lichtresistenz | Ein beschlagener Spiegel spiegelt nicht |

### 3.10 Prüftabelle: Was jede Fusion Neues bringt

Fingerabdrücke auf Stufe 1, gerechnet nach `WAFFEN.md` 2.7. „Beste Lage" = Platz im Vergleich aller Zweier (`WAFFEN.md` 2.10).

Der Verlust ist klein: Von 6540 durchgerechneten Fusionen verlieren 433 eine Eigenschaft ganz, immer Brand oder Kälte beim Mischen von
Feuer und Eis. In dieser Tabelle sind das nur Schwall, Graupelguss und die Dampfwaffen; alle anderen tragen jede Eigenschaft beider Zutaten.

**Gestrichen**, weil nur im Namen verschieden: Streulicht + Flammenwerfer, Streulicht + Funkenschlag, Frosthauch + Funkenschlag (alle
roh); elf Dreier: die rohen aus nicht mischenden Stoffen und die Energieleine mit Streulauf, Scharfschützengewehr, Pendellauf oder
Suchdrohnen. **Geändert:** Scharfschützengewehr + Suchdrohnen war „ohne Gewinn" und ist jetzt das Spürgeschoss; Knickstrahl und
Zielstrahl unterscheiden sich durch Biegen gegen Schwenken.

#### Die 50 Zweier

| Name | Kennung | Träger | Eigenschaften | beste Lage | fühlt sich anders an, weil … |
|---|---|---|---|---|---|
| Sturmgewehr | `kanone_gewehr` | Geschoss | Selbstzielen 2 · Tempo 2 · Takt 2 · Durchschlag 1 | Flanken | eine Garbe, die sich selbst ausrichtet: in Reichweite bleiben genügt |
| Flak-Batterie | `kanone_streu` | Geschoss | Streuung 2 · Takt 2 · Splitter 1 · Tempo 1 | Schwarm | füllt die Breite mit vielen kleinen Splittern, trifft aus der Ferne wenig Einzelnes |
| Repetierer | `kanone_blase` | Kugel | Größe 2 · Takt 2 · Explosion 1 · Tempo 1 | Boss | viele mittelgroße Kugeln statt einer großen: verzeiht Fehlschüsse |
| Brandgeschosse | `kanone_flamme` | Geschoss | Brand 2 · Takt 2 · Explosion 1 · Tempo 1 | Boss | hält mehrere Ziele gleichzeitig am Brennen, indem man über sie hinwegzieht |
| Pendel-Schnellfeuer | `kanone_welle` | Geschoss | Pendeln 2 · Takt 2 · Durchschlag 1 · Tempo 1 | Schildträger | webt einen dichten Vorhang, der seitlich neben dem Schiff wirkt |
| Drohnenschwarm | `kanone_drohne` | Geschoss | Zielsuche 2 · Takt 2 · Explosion 1 · Tempo 1 | Flanken | ein steter Strom kleiner Sucher, die am Ziel platzen |
| Geschosshagel | `kanone_lader` | Geschoss | Größe 2 · Takt 2 · Aufladen 1 · Tempo 1 | Boss | sammelt die Garbe an und entlädt sie im gewählten Augenblick |
| Impulslauf | `kanone_strahl` | Geschoss | Bohren 2 · Tempo 2 · Takt 2 | Boss | bohrt wie der Strahl, aber als schnelle Impulse, die auch bewegte Ziele halten |
| Lichtnadeln | `kanone_licht` | Geschoss | Durchschlag 2 · Tempo 2 · Takt 2 · Blenden 1 | Gänge | sehr schnelle Nadeln durch die ganze Reihe: hintereinander aufstellen lassen |
| Eisnadeln | `kanone_eis` | Geschoss | Kälte 2 · Takt 2 · Splitter 1 · Tempo 1 | Flanken | friert am schnellsten ein, macht selbst wenig Schaden |
| Funkenhagel | `kanone_blitz` | Geschoss | Kettenblitz 2 · Takt 2 · Selbstzielen 1 · Tempo 1 | Schwarm | jeder kleine Treffer springt weiter, lebt von dichten Gruppen |
| Splitterlauf | `gewehr_streu` | Geschoss | Selbstzielen 2 · Streuung 2 · Durchschlag 1 · Tempo 1 · Splitter 1 | Flanken | ein Fächer, der sich aufs Ziel dreht: nah dran trifft er ganz |
| Ionenlanze | `gewehr_blase` | Kugel | Selbstzielen 2 · Größe 2 · Durchschlag 1 · Tempo 1 · Explosion 1 | Gänge | eine schwere Kugel, die selbst zielt und ein Ziel durchschlägt |
| Pendelschuss | `gewehr_welle` | Geschoss | Selbstzielen 2 · Durchschlag 2 · Pendeln 2 · Tempo 1 | Gänge | zielt auf den Nächsten und bestreicht dabei dessen Nachbarn |
| Spürgeschoss | `gewehr_drohne` | Geschoss | Zielsuche 2 · Selbstzielen 2 · Explosion 1 · Durchschlag 1 · Tempo 1 | Flanken | durchschlägt sein Ziel und sucht sich danach das nächste |
| Präzisionsschuss | `gewehr_lader` | Geschoss | Größe 2 · Selbstzielen 2 · Aufladen 1 · Durchschlag 1 · Tempo 1 | Gänge | der geladene Schuss findet den stärksten Gegner im Umkreis |
| Zielstrahl | `gewehr_strahl` | Strahl | Selbstzielen 2 · Reichweite 2 · Bohren 2 · Durchschlag 1 | Gänge | der Strahl schwenkt selbst und bleibt zum Bohren auf dem Ziel |
| Spähergewehr | `gewehr_marker` | Geschoss | Markieren 2 · Tempo 2 · Selbstzielen 2 · Durchschlag 1 | Boss | markiert von selbst, die anderen Plätze machen den Schaden |
| Blasenschrot | `streu_blase` | Kugel | Streuung 2 · Größe 2 · Splitter 1 · Explosion 1 | Schwarm | drei Kugeln nebeneinander, die in Splitter zerfallen: Schwarmräumer |
| Wellenfächer | `streu_welle` | Geschoss | Streuung 2 · Pendeln 2 · Splitter 1 · Durchschlag 1 | Schwarm | Fächer, dessen Bahnen sich kreuzen: keine sichere Lücke |
| Drohnenrudel | `streu_drohne` | Geschoss | Zielsuche 2 · Streuung 2 · Explosion 1 · Splitter 1 | Flanken | jede Drohne nimmt sich ein eigenes Ziel |
| Nova-Salve | `streu_lader` | Geschoss | Größe 2 · Streuung 2 · Aufladen 1 · Splitter 1 | Schwarm | einmal rundum auf Knopfdruck: Befreiungsschlag aus dem Gedränge |
| Strahlenfächer | `streu_strahl` | Strahl | Streuung 2 · Bohren 2 · Splitter 1 · Reichweite 1 | Panzer | mehrere Strahlen, die sich nur nah auf ein Ziel bündeln lassen |
| Sprengkopf | `blase_flamme` | Kugel | Brand 2 · Explosion 2 · Größe 2 | Schwarm | große Explosion, die alles darin anzündet |
| Wellenblase | `blase_welle` | Kugel | Pendeln 2 · Größe 2 · Durchschlag 1 · Explosion 1 | Schildträger | schwere Kugel auf Schlangenbahn, kommt um Schilde herum |
| Suchblase | `blase_drohne` | Kugel | Zielsuche 2 · Explosion 2 · Größe 2 | Schildträger | langsam, findet ihr Ziel aber immer und platzt dort groß |
| Bombarde | `blase_lader` | Kugel | Größe 3 · Aufladen 1 · Explosion 1 | Panzer | ein einziges riesiges Geschoss: Zeitpunkt und Ort zählen |
| Energieleine | `blase_strahl` | Leine | Bohren 2 · Größe 2 · Reichweite 1 · Explosion 1 | Panzer | seitwärts fliegen zieht den Strahl zwischen Schiff und Kugel durch die Reihe |
| Photonengeschoss | `blase_licht` | Kugel | Durchschlag 2 · Größe 2 · Blenden 1 · Tempo 1 · Explosion 1 | Gänge | große Kugel, die durch alles hindurchfliegt und in jedem Ziel klein platzt |
| Frostkugel | `blase_eis` | Kugel | Kälte 2 · Größe 2 · Splitter 1 · Explosion 1 | Schwarm | zwei Treffer frieren ein, danach zerspringt das Ziel |
| Kugelblitz | `blase_blitz` | Kugel | Kettenblitz 2 · Größe 2 · Selbstzielen 1 · Explosion 1 | Schwarm | muss nicht treffen, vorbeifliegen genügt |
| Markierkugel | `blase_marker` | Kugel | Markieren 2 · Größe 2 · Tempo 1 · Explosion 1 | Boss | ein sicherer großer Treffer macht das Ziel für alle Waffen weich |
| Feuerstoß | `flamme_lader` | Kegel | Größe 2 · Brand 2 · Aufladen 1 · Explosion 1 | Panzer | Flammenwalze auf Knopfdruck, wenn die Gruppe nah genug ist |
| Feuerstrahl | `flamme_strahl` | Strahl | Brand 2 · Bohren 2 · Explosion 1 · Reichweite 1 | Panzer | bohrt und brennt zugleich, stärkste Zweierwaffe gegen ein dickes Ziel |
| Schwall | `flamme_eis` | Kegel | Nässe 2 · Größe 1 · Explosion 1 · Splitter 1 | Schwarm | schiebt weg statt zu zerstören, löscht und durchnässt |
| Bugglut | `flamme_blitz` | Aura | Schmelzen 2 · Brand 1 · Kettenblitz 1 · Explosion 1 · Selbstzielen 1 | Schildträger | Rammwaffe direkt am Bug, schmilzt Schilde |
| Umkreiser (bisher Pendeldrohne) | `welle_drohne` | Geschoss | Zielsuche 2 · Pendeln 2 · Explosion 1 · Durchschlag 1 | Schildträger | umkreist das Ziel und trifft es von hinten, am Schild vorbei |
| Natternfächer | `welle_lader` | Geschoss | Größe 2 · Pendeln 2 · Aufladen 1 · Durchschlag 1 | Schildträger | geladene Wand, die über die ganze Bahn schwingt |
| Schwenkstrahl | `welle_strahl` | Strahl | Pendeln 2 · Bohren 2 · Durchschlag 1 · Reichweite 1 | Gänge | wischt ohne Zutun hin und her, bohrt nur kurz |
| Jagdrudel | `drohne_lader` | Geschoss | Größe 2 · Zielsuche 2 · Aufladen 1 · Explosion 1 | Schildträger | geladener Schwarm, den man auslösen kann, ohne zu zielen |
| Knickstrahl | `drohne_strahl` | Strahl | Zielsuche 2 · Bohren 2 · Explosion 1 · Reichweite 1 | Flanken | der Strahl biegt sich zum Ziel, auch schräg am Schiff vorbei |
| Spürdrohnen | `drohne_marker` | Geschoss | Markieren 2 · Zielsuche 2 · Tempo 1 · Explosion 1 | Boss | folgen nur Markiertem, dort aber fast ohne Schadensabzug |
| Strahlkanone | `lader_strahl` | Strahl | Größe 2 · Bohren 2 · Aufladen 1 · Reichweite 1 | Panzer | ein kurzer, breiter Strahlstoß statt Dauerfeuer |
| Blendblitz | `lader_licht` | Feld | Blenden 3 · Größe 2 · Durchschlag 2 · Aufladen 1 · Reichweite 1 | Gänge | trifft und blendet auf einmal alles im Bild |
| Kältestoß | `lader_eis` | Aura | Größe 2 · Kälte 2 · Aufladen 1 · Splitter 1 | Panzer | friert die Umgebung ein, wenn es eng wird |
| Donnerschlag | `lader_blitz` | Aura | Größe 2 · Kettenblitz 2 · Aufladen 1 · Selbstzielen 1 | Schwarm | ein Schlag, der durch die ganze Gruppe springt |
| Laser | `strahl_licht` | Strahl | Durchschlag 2 · Reichweite 2 · Bohren 2 · Blenden 1 | Gänge | schneidet auf voller Höhe durch die ganze Spalte |
| Eisstrahl | `strahl_eis` | Strahl | Kälte 2 · Bohren 2 · Splitter 1 · Reichweite 1 | Panzer | hält ein einzelnes dickes Ziel fest und bohrt dabei |
| Lichtbogen | `strahl_blitz` | Strahl | Kettenblitz 2 · Bohren 2 · Selbstzielen 1 · Reichweite 1 | Panzer | rastet am Ziel ein und springt auf dessen Nachbarn |
| Splitterkranz | `licht_eis` | Aura | Abprallen 2 · Splitter 1 · Kälte 1 · Durchschlag 1 · Blenden 1 · Reichweite 1 | Gänge | Kristalle kreisen ums Schiff, Berührung schneidet und Geschosse prallen ab |

#### Die 20 Meisterrezepte

13 mit Doppelung. ◆ = Sondereintrag (`SP.EIGEN.sonder`), der etwas anhebt oder hinzufügt, weil die Regel allein auf hohen Stufen zu nah an der einfachen Waffe läge:

| Name | Kennung | Eigenschaften auf Stufe 1 | fühlt sich anders an, weil … |
|---|---|---|---|
| Dampfschleier | `flamme2_eis` | Wolke 2 · Blenden 1 · Nässe 1 · Größe 1 · Explosion 1 · Splitter 1 | die Wolke fliegt mit dem Schiff: Gegner schießen daneben |
| Dampfkugel | `blase_flamme2_eis` | Größe 3 · Wolke 2 · Explosion 2 · Blenden 1 · Nässe 1 · Splitter 1 | legt Wolken dorthin, wo gleich jemand durchfliegt |
| Dampfstrahl | `flamme2_strahl_eis` | Wolke 2 · Bohren 2 · Blenden 1 · Nässe 1 · Größe 1 · Explosion 1 · Splitter 1 · Reichweite 1 | zieht eine Wolkenspur hinter der Strahlbahn her |
| Dampfstöße (neu) | `kanone_flamme2_eis` | Wolke 2 · Takt 2 · Blenden 1 · Nässe 1 · Größe 1 · Explosion 1 · Splitter 1 · Tempo 1 | viele kleine Wolken füllen einen Gang |
| Graupelguss (neu) | `flamme_eis2` | Nässe 2 · Splitter 2 · Größe 1 · Explosion 1 · Kälte 1 | schiebt weg **und** bremst; bereitet das Einfrieren vor |
| Schrapnellkopf | `blase2_flamme` | Brand 2 · Explosion 2 · Größe 2 · Splitter 2 | wirft nach der Explosion Splitter in die Umgebung |
| Brandkopf ◆ | `blase_flamme2` | Brand 3 · Explosion 3 · Größe 2 · Blenden 2 | größter Feuerball; alles darin brennt aus, der Blitz blendet den Rest |
| Breitlaser | `strahl2_licht` | Bohren 3 · Durchschlag 2 · Reichweite 2 · Blenden 1 · Größe 1 | breit genug, um am Boss immer zu treffen |
| Nova-Kranz ◆ | `streu2_lader` | Splitter 3 · Größe 2 · Streuung 2 · Explosion 2 · Aufladen 1 | voller Kreis, zwei Schüsse mehr als die Nova-Salve, jeder zerplatzt in Splitter |
| Fernlanze ◆ (neu) | `gewehr2_strahl_licht` | Selbstzielen 3 · Durchschlag 3 · Reichweite 3 · Bohren 2 · Markieren 2 · Blenden 1 | trifft den Gegner, sobald er oben ins Bild kommt, und zeichnet ihn für die anderen Waffen |
| Gewitterkugel ◆ (neu) | `blase_blitz2` | Kettenblitz 3 · Selbstzielen 2 · Größe 2 · Blenden 2 · Explosion 1 | springt durch die ganze Gruppe und blendet sie |
| Feuerregen (neu) | `kanone2_flamme` | Takt 3 · Brand 2 · Tempo 2 · Explosion 1 | dichtester Hagel, zündet alles in der Spalte |
| Jagdrotte ◆ (neu) | `gewehr_drohne2` | Zielsuche 3 · Explosion 2 · Selbstzielen 2 · Splitter 2 · Durchschlag 1 · Tempo 1 | wechselt nach jedem Treffer das Ziel und zersplittert dort |

7 mit Nutzlast (Träger ◂ Nutzlast, die Nutzlast eine Stufe oder mehr darunter); alle sind Sondereinträge:

| Name | Aufbau | Eigenschaften auf Stufe 1 des Trägers | fühlt sich anders an, weil … |
|---|---|---|---|
| Splittersprengkopf | Sprengkopf ◂ Sprengkopf | Explosion 3 · Splitter 3 · Brand 2 · Größe 2 · Tempo 1 | die Splitter fliegen weit und explodieren selbst |
| Strahlenkranz | Sprengkopf ◂ Laser | Brand 2 · Explosion 2 · Größe 2 · Splitter 2 · Durchschlag 2 | vom Einschlag gehen Strahlstiche nach allen Seiten |
| Prismenbombe | Frostkugel ◂ Streulicht | Kälte 2 · Größe 2 · Wolke 2 · Splitter 1 · Explosion 1 · Blenden 1 | friert ein, dann bricht sich das Licht im Gefrorenen |
| Gewitterbombe | Wasserbombe ◂ Funkenhagel | Größe 3 · Nässe 2 · Explosion 2 · Splitter 2 · Kettenblitz 2 | durchnässt, dann springt der Blitz verlustfrei |
| Glutfeldkopf | Sprengkopf ◂ Flammenwerfer | Brand 3 · Explosion 2 · Größe 2 · Wolke 2 | hinterlässt brennenden Boden |
| Eisbrecher | Frostkugel ◂ Sprengkopf | Explosion 3 · Kälte 2 · Größe 2 · Splitter 2 | sprengt, was er eben eingefroren hat |
| Markiersprengkopf | Sprengkopf ◂ Marker | Brand 2 · Explosion 2 · Größe 2 · Splitter 2 · Markieren 2 | ein Treffer macht die ganze Gruppe für alle Waffen weich |

#### Die Muster der 147 Dreier

Ein Dreier hat die drei Leiteigenschaften seiner Bausteine auf ●● und dazu alle Nebeneigenschaften, meist auf ●. Weil jeder Baustein eine eigene
Leiteigenschaft hat, unterscheiden sich zwei Dreier mit einem verschiedenen Baustein schon um mindestens zwei Punkte. Geprüft
wurden alle 147 (0 Verstöße); hier die Muster:

| Muster | Beispiel | Eigenschaften | neu gegenüber dem Zweier |
|---|---|---|---|
| Stoff in Kugel + Streulauf | Photonenfächer | Streuung 2 · Durchschlag 2 · Größe 2 · Splitter 1 · Blenden 1 · Tempo 1 · Explosion 1 | Streuung (drei Kugeln statt einer), Splitter |
| Stoff im Strahl + Scharfschützengewehr | Railgun | Reichweite 3 · Selbstzielen 2 · Durchschlag 2 · Bohren 2 · Blenden 1 | Selbstzielen, Reichweite ●●● |
| Stoff in Kugel + Suchdrohnen | Suchsprengkopf | Explosion 3 · Zielsuche 2 · Brand 2 · Größe 2 | Zielsuche, Explosion ●●● |
| Stoff in Kugel + Pendellauf | Frost-Wellenblase | Pendeln 2 · Kälte 2 · Größe 2 · Durchschlag 1 · Splitter 1 · Explosion 1 | Pendeln, Durchschlag |
| Stoff in Kugel + Schnellfeuer | Photonenbombe | Durchschlag 2 · Tempo 2 · Größe 2 · Takt 2 · Blenden 1 · Explosion 1 | Takt, Tempo ●● |
| Stoff im Strahl + Schnellfeuer | Pulslaser | Tempo 3 · Durchschlag 2 · Bohren 2 · Takt 2 · Blenden 1 | Takt, Tempo ●●● |
| Kanone + Stoffkugel | Sprengkanone | Größe 3 · Brand 2 · Explosion 2 · Aufladen 1 | Aufladen, Größe ●●● |
| Kanone + Stoffstrahl | Laserkanone | Größe 2 · Durchschlag 2 · Reichweite 2 · Bohren 2 · Aufladen 1 · Blenden 1 | Aufladen, Größe |
| zwei Stoffe, die nicht mischen | Supernova | Brand 2 · Explosion 2 · Durchschlag 2 · Größe 2 · Blenden 1 · Tempo 1 | die zweite Handschrift |
| Wasser in Form | Wasserbombe · Wasserwerfer · Sprühfeuer | Nässe 2 mit Größe 3, Explosion 2 · Bohren 2 · Takt 2; je Splitter 1 | Nässe ersetzt Brand und Kälte |
| Plasma in Form | Plasmakugel · Schneidstrahl · Plasmanadeln | Schmelzen 2 mit Größe 2 · Bohren 2 · Takt 2; je Brand 1, Kettenblitz 1, Selbstzielen 1 | Schmelzen |
| Kristall in Form | Prallkugel · Prismenstrahl · Querschläger | Abprallen 2 mit Größe 2 · Bohren 2 · Takt 2; je Splitter 1, Kälte 1, Durchschlag 1, Blenden 1 | Abprallen |
| Leine mit Stoff | Feuerleine | Brand 2 · Explosion 2 · Bohren 2 · Größe 2 · Reichweite 1 | die Leine zündet |
| drei Wirkungen | Such-Wellenfächer | Zielsuche 2 · Streuung 2 · Pendeln 2 · Explosion 1 · Splitter 1 · Durchschlag 1 | jede umkreist ihr eigenes Ziel |

Ein Dreier kann alles, was sein Zweier kann. Der Zweier bleibt nützlich, weil er halb so breit gefächert ist: Er kostet zwei statt drei
Grundwaffen je Stufe und ist in seiner besten Lage je Baustein stärker (`WAFFEN.md` 2.10).

#### Drei Ketten zum Mitlesen

In keiner dieser Ketten verschwindet etwas:

| Schritt | Waffe | neu oder stärker |
|---|---|---|
| Start | Energieblase: Größe 2 · Explosion 1 | |
| + Streulicht | **Photonengeschoss** | + Durchschlag ●● · + Blenden ● · + Tempo ● (Explosion ● bleibt) |
| + Streulauf | **Photonenfächer** | + Streuung ●● (3 Kugeln) · + Splitter ● |
| Stufe 4 / 7 / 10 | 9 / 15 / 21 Kugeln | Streuung ●●●, Durchschlag ●●● / Größe ●●● / Splitter ●● |
| Start | Energiestrahl: Bohren 2 · Reichweite 1 | |
| + Streulicht | **Laser** | + Durchschlag ●● · + Blenden ● · ▲ Reichweite ●● |
| + Scharfschützengewehr | **Railgun** | + Selbstzielen ●● · ▲ Reichweite ●●● |
| Stufe 4 / 7 / 10 | | Selbstzielen ●●● / Durchschlag ●●● / Bohren ●●● |
| Start | Energieblase: Größe 2 · Explosion 1 | |
| + Flammenwerfer | **Sprengkopf** | + Brand ●● · ▲ Explosion ●● |
| + Kanone | **Sprengkanone** | + Aufladen ● · ▲ Größe ●●● |
| Stufe 4 / 7 / 10 | | Aufladen ●● / Aufladen ●●● / Brand ●●● |

---

## 4. Tiefe

| Ebene | Inhalt | Zahl |
|---|---|---|
| 0 | Grundbausteine | 13 |
| 1 | Zweier: Stoff × Formgeber (12), Mischstoffe roh (3), Formgeber-Paare (3), Wirkungs-Paare, Entladungen | 50 gültige Paare |
| 2 | Dreier: Mischstoff in Form, Stoff + Form + Wirkung | 147 gültige Mengen |
| Meister | 13 mit Doppelung, 7 mit Nutzlast | 20 |
| 3 | Vier verschiedene Bausteine („Eigene Funde") | 335; darüber weitere |
| quer | Nutzlast (eine Ebene), Stufe 1–10 mit drei Meisterungen | vervielfacht, ohne neue Regeln |

- **Rezeptliste:** 50 + 147 + 20 = **217** (vorher 53 + 158 + 14 = 225, geplant rund 240). Mit den Vierern sind es über **550 Waffen,
  keine zwei mit denselben Eigenschaften** – das ist der große Baum.
- **Sinnvolle Tiefe: drei Ebenen.** Ein vierter Baustein bringt noch eine Leiteigenschaft; danach überlappt fast alles, und die Kosten wachsen schneller als der Gewinn.
- **Was den Baum begrenzt:** (1) Kosten – jeder Baustein muss die Stufe der Waffe haben, k Bausteine kosten k · 2^(n−1);
  „breit oder hoch" ist die eigentliche Entscheidung. (2) Punktebudget und Grenzen aus `WAFFEN.md` 1.5. (3) Fläche/Richtung.
  (4) Marker-Beschränkung. (5) Waffenplätze 1–5 und Hitze: Mehr als zwei Dauerfeld-Waffen (roh) sind auf keinem Schiff
  dauerhaft kühlbar.

---

## 5. Elemente und Gegner

### 5.1 Schadensarten (`SP.SCHADEN`)

Neun: `energie` (alles ohne Stoff – nie resistiert, nie anfällig: **Energie ist nie falsch**), `licht`, `feuer`, `eis`,
`blitz`, `wasser`, `plasma`, `dampf`, `kristall`. Faktoren: **anfällig ×1,5, resistent ×0,6, nie immun.** Bosse sind nie
resistent und höchstens ×1,25 anfällig.

### 5.2 Zustände (`SP.ZUSTAND`, Werte (V))

| Zustand | kommt von | Dauer | Wirkung | Aufbau | Bosse/Zwischengegner |
|---|---|---|---|---|---|
| **brennend** | Feuer | 3 s | 6/s × 1,2^(Stufe−1) | sofort | voll |
| **kalt → gefroren** | Eis | kalt 3 s; gefroren 1,5 s, danach 4 s unempfindlich | kalt: −30 % Tempo; gefroren: steht, feuert nicht, nimmt von Kugel- und Explosionstreffern ×1,5 und taut dabei auf | 4 Treffer bzw. 1 s Strahl | nie gefroren, halb so stark gebremst |
| **nass** | Wasser, Dampf | 5 s | kein Schaden; verändert Blitz, Eis, Feuer (5.3) | sofort | voll |
| **geblendet** | Licht, Dampf (Stärke nach `WAFFEN.md` 2.6), Blendblitz | 2,5 s | gezielte Schüsse streuen ±30°, Lenkende (Kamikaze, Stachel, Klette, Spürer) fliegen geradeaus | sofort bzw. 3 Treffer | halbe Dauer |
| **angeschmolzen** | Plasma | 3 s | Resistenzen zählen als 1; Schilde und Hüter-Schutz lassen 50 % mehr durch | sofort | Schildphasen lassen 25 % durch |
| **markiert** | Marker | 6 s | +20 % von allem; Zielsuchendes bevorzugt es | sofort | voll |
| *zurückgestoßen* | Wasser | – | kein Zustand: Versatz 40 px je Treffer, Strahl 60 px/s; nur normale Gegner | – | wirkt nicht |

Gleiche Zustände addieren sich nicht; Gesamtfaktor am Gegner 0,25–3 (`WAFFEN.md` 2.4).

### 5.3 Reaktionen (`SP.REAKTION`) – dieselben Verbindungen wie in der Werkstatt (M5)

| Zustand am Gegner | + Treffer mit | Ergebnis | entspricht Rezept |
|---|---|---|---|
| brennend | Eis | beide weg, Gegner wird **nass** | Feuer + Eis = Wasser |
| brennend | Wasser | **gelöscht**, kleine **Dampfwolke** (Radius 40, blendet 1,5 s) | Wasser + Feuer = Dampf |
| nass | Feuer | kein Brand (Feuer ×0,6), „nass" verdampft zur Dampfwolke | ebenso |
| brennend | Blitz | **Verpuffung**: kleine Plasma-Explosion (Radius 35, 50 % des Treffers), Brand endet | Feuer + Blitz = Plasma |
| gefroren | Licht (Strahl oder Geschoss) | **Brechung**: drei Teilstrahlen/-geschosse fächern hinter dem Ziel aus (je 40 %) | Eis + Licht = Kristall |
| nass | Eis | **sofort gefroren** (kein Aufbau) | – (reine Feldreaktion) |
| nass | Blitz | Blitz ×1,5 und springt **ohne Verlust** auf alle nassen Gegner im Umkreis 110 | – |
| gefroren | Kugel, Explosion | ×1,5, taut auf; stirbt der Gegner dabei, **zerspringt** er (keine Ableger) | – |
| markiert | beliebig | +20 % | – |

Beim ersten Auftreten blendet jede Reaktion ihren Namen am Gegner ein („DAMPF", „VERPUFFUNG"). Mehr nicht
(keine Tipps, 6.1). Alle Waffen feuern gleichzeitig aus dem Bug – Reaktionen entstehen also durch die **Zusammenstellung
der Plätze**, nicht durch Fingerfertigkeit: Wasserwerfer neben Lichtbogen ist eine Entscheidung in der Werkstatt.

### 5.4 Die Gegner aus `GEGNER.md`

Fast alle Typen bleiben neutral; besonders ist vor allem, **wie Zustände ihr Verhalten brechen**. Faktor steht nur, wo
genannt.

| Gegner | anfällig ×1,5 | resistent ×0,6 | Besondere Reaktion |
|---|---|---|---|
| Drohne, Jäger, Elster | – | – | – (Mission 1 und 2 bleiben elementfrei lesbar) |
| Schütze | Licht | – | „Auge": bleibt doppelt so lange geblendet |
| Kamikaze | – | – | **brennend → zündet nach 1 s von selbst** (trifft Nachbarn); gefroren → Sprengladung zündet nicht |
| Panzer | Plasma | Feuer | gefroren: Granate bleibt im Rohr |
| Querläufer | Blitz | – | zurückgestoßen: verliert seine Bahn und zieht ab |
| Minenleger / Mine | Feuer | – | Mine + Blitz: zündet sofort; Mine gefroren: **Blindgänger** |
| Bollwerk | Plasma | Licht (Schild spiegelt) | angeschmolzen: Schild lässt 50 % durch |
| Spalter / Scherbe | Eis | – | gefroren zerstört: **keine Scherben** |
| Brutschiff | Feuer | Eis | brennend: Schächte öffnen 1 s später |
| Stachel | Eis | – | geblendet oder gefroren: rastet nicht ein |
| Klette | Feuer | Wasser | gefroren oder nass: kann nicht anheften, prallt ab |
| Koppler | Wasser | Blitz | nass: **Kurzschluss** – Lichtbogen 3 s aus |
| Hüter | Blitz | – | Blitz auf einen Geschützten springt **über die Schutzlinie auf den Hüter** |
| Sichel, Rottenführer | – | – | – |
| Köcher | Feuer | – | Spürer-Raketen: geblendet fliegen sie geradeaus |
| Brennglas | Dampf | Licht | nass/in Dampf: Linse beschlägt, Strahl halb so lang |
| Strudel | Eis | Wasser | kalt: Sog halb so stark |
| Bosse (Vorschlag, ×1,25) | Hydra: Eis · Arachne: Feuer · Matriarchin: Plasma · übrige: keine | nie | Zustände nach 5.2, rechte Spalte |

### 5.5 Elementgegner als Prägung

Statt neuer Typen (die Vorgabe sind 15) bekommt jeder normale Typ optional eine **Prägung** – ein Datenfeld an der Welle
(`praeg: 'glut'`), ein farbiger Schein und ein Namensvorsatz. Kein neues Verhalten nötig.

| Prägung | Aussehen | anfällig ×1,5 | resistent ×0,6 | unempfindlich gegen | Reaktion |
|---|---|---|---|---|---|
| **Glut-** (der Feuergegner) | orange Glutrisse, Funken | Wasser | Feuer, Dampf | brennend | Wasser- oder Eistreffer: 3 s „abgekühlt" – Resistenz weg, Dampfwolke |
| **Frost-** | Reif, eisblauer Schein | Feuer, Plasma | Eis, Kristall | kalt/gefroren | brennend: taut zu **nass** |
| **Nebel-** | feuchter Schleier, tropft | Blitz, Eis | Wasser, Feuer | – | gilt dauernd als **nass** (friert sofort, leitet Blitz) |
| **Spiegel-** | verspiegelte Hülle | Plasma | Licht, Kristall | geblendet | nass oder in Dampf: **beschlagen** – 4 s keine Resistenz |

Verteilung („Klima" der Mission, steht im Briefing; Missionen 7–10 sind noch nicht entworfen – Vorschlag):

| Mission | Klima | Anteil geprägter Gegner | Einführung |
|---|---|---|---|
| 1 Trümmerfeld | keines | 0 % | – |
| 2 Ionen-Nebel | Nebel | 10 % | zwei Nebel-Jäger allein, mit Hinweis |
| 3 Zitadelle | Spiegel | 15 % | Spiegel-Schützen |
| 4 Minengürtel | Frost | 20 % | Frost-Drohnen im Meteoritenfeld |
| 5 Schwarmträger | Glut | 25 % | Glut-Drohnen aus dem Brutschiff |
| 6 Schlund | Glut + Nebel | 30 % (je 15) | gemischt |
| 7 | Frost + Spiegel | 30 % | – |
| 8 | Etappe 1 Glut, Etappe 2 Frost, Etappe 3 beide | 35 % (je Etappe höchstens 25 % einer Prägung) | Umrüsten zwischen Etappen lohnt |
| 9 | alle vier | 35 % | – |
| 10 | je Etappe zwei Prägungen, zuletzt alle | 40 % | – |

**Warum nichts unschaffbar wird:** Energie ist immer ×1; höchstens 25 % der Gegner einer Mission (oder Etappe) tragen
dieselbe Prägung, also verliert die „falsche" Schadensart im Mittel höchstens 10 % (0,25 × 0,4), die richtige gewinnt
höchstens 12,5 % – innerhalb der Auflage 0,9–1,15 aus `WAFFEN.md` 2.4. Bosse sind nie resistent. Der spürbare Gewinn liegt
in den Reaktionen (Kurzschluss, Blindgänger, Zerspringen), nicht im Faktor.

---

## 6. Entdecken und Händler

> Geändert: Die Werkbank ist ein Forschungslabor (`SPIELDEFINITION.md`, „Rezepte"). Probiert wird kostenlos mit allem, was man je besaß
> oder kennt, ohne Vorschau, ob es geht; gebaut und bezahlt wird erst danach. Die Zeilen „Farbe" und „?-Vorschau" unten gelten nicht mehr.

### 6.1 Wie der Baum das Probieren belohnt

| Hilfe | Wie |
|---|---|
| Kachelform | Kreis, Quadrat, Raute: „Kreis + Quadrat geht immer" ist nach zwei Versuchen gelernt. |
| Farbe | Ergebnis = Farbe des Stoffs, Kern in der Farbe von Form/Wirkung. Die „?"-Vorschau zeigt schon die Ergebnisfarbe. |
| „?"-Vorschau | Gültig, aber unbekannt: Umriss des Trägers in Ergebnisfarbe (`WAFFEN.md` 4.2). Man sieht *dass* und *welche Art*, nicht *was*. |
| Eigenschaften | Jede Zutat zeigt ihre Symbole mit Punkten. Wer weiß, was hineingeht, ahnt, was herauskommt. |
| Kein Risiko | Probieren kostet und verbraucht nichts, Herauslösen gibt alles zurück; Unmögliches verbraucht nichts. |
| Lohn | Erstes Herstellen: Einblendung mit den neuen Eigenschaften und Credits (`WIRTSCHAFT.md` 2.3: 100). |

Tipps gibt es vorerst keine: Unmögliches meldet nur „Kombination nicht möglich". Mustertafel und Spuren im Rezeptbuch entfallen.

### 6.2 Händler (10 unbekannte Rezepte zum gleichen Preis – `WAFFEN.md` 4.4)

| Staffel | ab | bietet |
|---|---|---|
| 1 | Start | Zweier aus freigeschalteten Bausteinen; bevorzugt Stoff × Formgeber |
| 2 | nach M3 | Mischstoffe (Wasser, Plasma, Kristall), Dreier, Entladungen |
| 3 | nach M5 | Meisterrezepte (3.10) |

Nie beim Händler, nur zu entdecken (Streichliste `SP.REZEPTE.ohne`): Energieleine, Kugelblitz, Bugglut, Blendblitz, Prismenbombe,
Spürdrohnen – die Überraschungen sollen Funde bleiben.

### 6.3 Startausrüstung und Beispiel-Laufbahn

Start: eine Energieblase Stufe 1 im ersten Platz, 0 Rezepte, Händler zeigt 10 Zweier der Staffel 1.

| Mission | Was der Spieler tut | Was er bekommt |
|---|---|---|
| 1 | Fliegt mit der Energieblase, findet ein Streulicht und einen Streulauf. In der Werkstatt: Streulauf auf Streulicht → „Kombination nicht möglich". Streulicht auf die zweite Energieblase: „?" in Weißgelb → **Photonengeschoss**. Darauf den Streulauf → **Photonenfächer**. | „+ Durchschlag ●●", dann „+ Streuung ●●" |
| 2 | Neu kaufbar: Energiestrahl, Flammenwerfer, Kanone. Streulicht + Strahl → **Laser**; Energieblase + Flammenwerfer → **Sprengkopf**. Zwei gleiche Waffen → Stufe 2. | Bohren, Brand, die erste Stufe |
| 3 | Neu: Eis, Scharfschützengewehr. Flammenwerfer + Eis → „?" in Blau → **Schwall**. Laser + Gewehr → **Railgun**. Spiegel-Schützen schlucken den Laser, bis der Schwall sie beschlägt. | Nässe, Selbstzielen, die erste Reaktion |
| 4 | Neu: Blitz, Pendellauf. **Kugelblitz** neben der **Wasserbombe** springt durch die ganze nasse Gruppe. Sprengkopf + Kanone → **Sprengkanone**; die erste Waffe erreicht Stufe 4. | die erste Meisterung: eine Eigenschaft auf ●●● |

---

## 7. Abgleich mit dem Bestand

Grundsatz: **Keine Kennung wird umbenannt.** Alte Grundwaffen-Kennungen, die keine Grundbausteine mehr sind, bleiben als
Rezeptkennungen (Handkennungen) gültig. Ersatzregeln für `SP.PLAN.ersatz` (gleiche Stufe, Zahl der Bausteine nie kleiner):

| Regel | Alt | Neu |
|---|---|---|
| E1 | `pistole` | `blase` |
| E2 | `laser` allein | Handkennung für {`strahl`, `licht`} – „Laser" (der Spieler erhält damit den Wert zweier Bausteine) |
| E3 | Baustein `laser` in einem Schlüssel **ohne** `blase` | `strahl` + `licht` |
| E4 | Baustein `laser` in einem Schlüssel **mit** `blase` | `licht` (sonst entstünde ungewollt eine Leine; Zahl der Bausteine bleibt gleich) |
| E5 | Schlüssel mit `flamme` und `streu`/`gewehr`/`welle`/`drohne`, aber ohne `blase`, `laser`, `kanone` | zusätzlich `kanone` – der Stoff bekommt die fehlende Form geschenkt |
| E6 | `rakete` | erledigt (`SP.migrateId`) |

Heutige Grundwaffen und die 15 Zweier-Fusionen:

| Kennung | heutiger Name | heute aus | neuer Bauplan | Name künftig | Bemerkung |
|---|---|---|---|---|---|
| `pistole` | Pistole | – | `blase` | Energieblase | E1 |
| `kanone` | Schnellfeuer | – | `kanone` | Schnellfeuer | jetzt Formgeber |
| `gewehr` | Scharfschützengewehr | – | `gewehr` | bleibt | |
| `streu` | Streulauf | – | `streu` | bleibt | |
| `laser` | Laser | – | `strahl` + `licht` | Laser | E2 |
| `blase` | Energieblase | – | `blase` | bleibt | Startwaffe, Pistolenprofil |
| `flamme` | Flammenwerfer | – | `flamme` | bleibt | Stoff Feuer, roh |
| `welle`, `drohne`, `lader` | Pendellauf, Suchdrohnen, Kanone | – | unverändert | bleiben | |
| `sturm` | Sturmgewehr | kanone + gewehr | unverändert | Sturmgewehr | |
| `flak` | Flak-Batterie | kanone + streu | unverändert | Flak-Batterie | |
| `puls` | Pulslaser | kanone + laser | `kanone` + `strahl` + `licht` | Pulslaser | E3; = Impulslauf mit Licht |
| `brand` | Brandgeschosse | kanone + flamme | unverändert | Brandgeschosse | Feuer × Schnellfeuer, Vorgabe [A] bleibt |
| `repet` | Plasma-Repetierer | kanone + blase | unverändert | **Repetierer** | „Plasma" ist jetzt ein Stoff |
| `splitter` | Splitterlauf | gewehr + streu | unverändert | Splitterlauf | |
| `rail` | Railgun | gewehr + laser | `gewehr` + `strahl` + `licht` | Railgun | E3; selbst ausrichtender Laser |
| `lanze` | Thermallanze | gewehr + flamme | `kanone` + `gewehr` + `flamme` (= `drachen`) | Drachenatem-Gewehr | E5; „Thermallanze" entfällt als Name |
| `ion` | Ionenlanze | gewehr + blase | unverändert | Ionenlanze | |
| `breit` | Breitbandstrahl | streu + laser | `streu` + `strahl` + `licht` | Breitbandstrahl | E3; Laserfächer |
| `feuersturm` | Feuersturm | streu + flamme | `kanone` + `streu` + `flamme` (= `brandhagel`) | Brandhagel | E5; Streuung auf rohem Feuer ist nicht mehr erlaubt |
| `schrot` | Plasmaschrot | streu + blase | unverändert | **Blasenschrot** | Name |
| `hitze` | Hitzestrahl | laser + flamme | `strahl` + `licht` + `flamme` | Hitzestrahl | E3; zwei Stoffe, nicht mischend. Neu daneben: Feuerstrahl (`strahl` + `flamme`) |
| `photon` | Photonengeschoss | laser + blase | `blase` + `licht` | Photonengeschoss | E4; Vorgabe [A] bleibt |
| `explosiv` | Explosivgeschosse | flamme + blase | unverändert | **Sprengkopf** | wie `WAFFEN.md` 3 |

Die 20 Dreier und alle erzeugten Kennungen folgen E3–E5 mechanisch (Photonenbombe = `kanone` + `blase` + `licht`,
Supernova = `blase` + `licht` + `flamme`, Drachenfächer = +`kanone`). Umbenannt werden nur Namen mit „Plasma" ohne
Plasma-Stoff: Plasmasturm → Blasensturm, `blase_lader` Plasmakanone → Bombarde. `blase_flamme_lader` heißt Sprengkanone,
`drohne_lader` Jagdrudel (der Name Drohnenschwarm ist für Streulauf + Suchdrohnen verständlicher – oder umgekehrt; eines
von beiden). `BASE_ORDER` wird hinten ergänzt um `strahl`, `licht`, `eis`, `blitz`, `marker`.

Alle 129 heutigen Kennungen (ohne Pistole) ergeben so gültige Baupläne. Vier Paare fallen zusammen (Thermallanze = Drachenatem-Gewehr,
Feuersturm = Brandhagel, Wellen-Flammenwerfer = Wellen-Brandgeschosse, Such-Flammenwerfer = Such-Brandgeschosse); niemand verliert
dabei Waffen, Stufen oder Upgrades. Die übrigen 125 sind auf jeder Stufe verschieden.

---

## 8. Risiken, Annahmen

### 8.1 Risiken und Begrenzung

| Risiko | Begrenzung |
|---|---|
| Zu viele Bausteine am Anfang | 4 zum Start, gestaffelte Freischaltung bis 13 nach Mission 4; Drops nur Freigeschaltetes |
| 21 Eigenschaften überfordern, ein Dreier hat bis zu acht | auf der Kachel nur die drei stärksten; vorhersagbar, weil keine Zutat etwas verliert |
| „Kombination nicht möglich" ohne Grund frustriert | Vorgabe; Ungültiges ist beim Ziehen schon abgedunkelt, nichts wird verbraucht |
| Balance: 9 Schadensarten, 6 Zustände, Reaktionen | Energie neutral; Faktoren 0,6/1,5; je Prägung höchstens 25 %; Gesamtfaktor 0,25–3; Reaktionen bringen Verhalten, kaum Zahlen |
| Streulicht skaliert mit der Gegnerzahl | 1,5/s je Ziel (4 % der Startwaffe); Vorschlag Deckel: höchstens 20 Ziele |
| Rückstoß und Einfrieren hebeln Selbstmord-Gegner aus | nur normale Gegner; Unempfindlichkeit nach dem Auftauen; Rückstoß endet am oberen Rand (Gegner zieht dann ab, ohne Credits) |
| Rechenlast | Feld = eine Schleife über Gegner alle 0,25 s; höchstens 6 Wolken/Zonen gleichzeitig; Sprünge 4, Abpraller 6, Splitter nach `WAFFEN.md` 1.5; Leine = ein Strahltest je Bild |
| Kosten tiefer Baupläne | gewollt („breit oder hoch"); 8–10 Waffen je Sieg und die leichte Lenkung aus `WAFFEN.md` 5.3 gleichen es aus |
| Bestand: zwei alte Fusionen ändern ihr Verhalten (Feuersturm, Thermallanze) | Ersatz E5 schenkt einen Baustein; betrifft nur Stände aus der Entwicklungszeit |

### 8.2 Annahmen (selbst entschieden)

1. Drei Arten: Stoff, Formgeber, Wirkung. Schnellfeuer ist der dritte Formgeber; das erhält „Schnellfeuer + Flammen =
   Brandgeschosse" trotz der neuen Streu-Regel.
2. Der Flammenwerfer zählt als flächig; Streulauf, Scharfschützengewehr, Pendellauf und Suchdrohnen gehen auf rohem Feuer
   nicht mehr.
3. Vier rohe Stoffe; Wasser, Plasma, Kristall und Dampf sind Mischungen, keine Kaufbausteine. Licht + Feuer, Licht + Blitz
   und Eis + Blitz mischen nicht; sie brauchen einen Formgeber.
4. „Abprallend" ist ein eigener Formgeber (Gummigeschoss, `gummi`), „Kettenblitz" die Handschrift von Blitz und kein eigener Baustein; „betäubend" geht in
   „gefroren" auf.
5. Elementgegner sind Prägungen der 15 Typen, keine neuen Typen.
6. Marker nur mit Energieblase, Scharfschützengewehr, Suchdrohnen.
7. Die Energieblase übernimmt das Profil der Pistole (37 × 1,11); neutrale Energie wird goldgelb.
8. Freischaltstufen und Preise wie in Abschnitt 2 (Scharfschützengewehr, Pendellauf und Suchdrohnen kommen später als heute).
9. Die Missionen 7–10 bekommen ein Klima, obwohl sie noch nicht entworfen sind.
10. Doppelte Zutaten nur in 13 Meisterrezepten; Dampf nur bei doppeltem Feuer mit einfachem Eis. Nutzlast vorerst nur in Waffen mit Energieblase.
11. Die Energieleine nimmt keine Richtwirkung.

### 8.3 Datenvorgaben

Trägertabelle für `SP.PLAN.traeger` (erste passende Zeile gilt, `WAFFEN.md` 2.7 E2):

| Bausteine | Träger |
|---|---|
| `blase` + `strahl` | Leine |
| `blase` | Blase |
| `strahl` + `kanone` | Geschoss (Impulse) |
| `strahl` | Strahl |
| `kanone` | Geschoss |
| kein Formgeber, mit Stoff | roh nach Stoff: Licht → Feld · Feuer, Wasser → Kegel · Eis, Blitz, Plasma, Dampf, Kristall → Aura – **flächig** |
| nur Wirkungen | Geschoss |

Hitze der neuen Träger (V): Feld 4/s, Aura 3,5/s, Leine wie Blase + halber Strahl. `misch`-Einträge haben ein optionales Verhältnis
(Dampf: doppeltes `flamme` + einfaches `eis`), `bann`-Einträge das Feld „außer mit Formgeber". Ein roher Stoff als Nutzlast ist ein Feld am
Einschlag statt Splittern.

### 8.4 Was nur ein Mensch beurteilen kann

- Ob „Streulicht" (trifft alles, fast kein Schaden) als erste Lichtwaffe reizvoll oder enttäuschend ist.
- Ob „Kombination nicht möglich" genügt – und ob Feuersturm/Thermallanze fehlen.
- Ob man die Sätze aus 3.10 im Flug wirklich spürt, vor allem Zielstrahl gegen Knickstrahl.
- Ob vier Mischstoffe und sechs Zustände im Bild auseinanderzuhalten sind (Farben gegen Gegner- und Drop-Farben).
- Ob Rückstoß (Wasserwerfer) und Bugglut (Rammen) Spaß machen oder das Spiel aushebeln.
- Ob das Klima einer Mission als Anreiz zum Umrüsten oder als Zwang empfunden wird.
- Ob die Energieleine am Handy steuerbar ist.
- Namen: Streulicht, Schwall, Bugglut, Kugelblitz, Bombarde, Jagdrudel, Umkreiser, Knickstrahl, Fernlanze, Prägungen.

---

## 9. Aufgaben für Umsetzer

Eingereiht nach `ARCHITEKTUR.md` 3.4: **BAU-0 → BAU-1 → C1 → BAU-2 → BAU-3 → C2 → C3 → C4 → C5 → BAU-6 → C6** (BAU-n: `WAFFEN.md` 8). C2 und C3
sind der Inhalt von BAU-4, C3 enthält BAU-5. Für alle: `powershell -ExecutionPolicy Bypass -File tools\pruefen.ps1`, `?selftest=1` ohne
Fehler, Werte nur in `js/data/*`, geänderte Sollwerte im Bericht nennen. Nach jeder Aufgabe laufen Eindeutigkeit, Zugewinn und
Wegunabhängigkeit aus BAU-1 über alle dann vorhandenen Bausteine.

### C1 – Bausteine, Arten, Fläche/Richtung, Umwandlung (ohne Zustände)

- **Ziel:** Abschnitte 2, 3.1, 3.4, 3.8, 7 als Daten. Neue Bausteine `strahl` und `licht`; Träger **Feld**; Pistole entfällt.
- **Dateien:** `js/data/weapons.js` (`art`, `eig`, neue Einträge, `SP.PLAN.traeger`/`bann`/`ersatz` E1–E5, `BASE_ORDER`, Namen aus 7,
  `unlock`/`price`), `js/model/plan.js`, `js/model/inventory.js` (`extract` nimmt Richtwirkungen mit), `js/model/save.js` (`fresh()`:
  Energieblase im ersten Platz; `normalize` wendet `ersatz` an), `js/model/stats.js`, `js/game/combat.js` (Feld: alle Gegner im Bild,
  Takt 0,25 s; Licht in Kugel/Strahl/Hagel mit vorhandenen Feldern Tempo/Durchschlag), `js/gfx/shots.js` (Feld als Schimmer,
  Kachelformen im Icon).
- **Abgrenzung:** kein Eis, kein Blitz, keine Zustände, keine Leine, kein Marker.
- **Abnahme:** Selbsttest: (1) jede der 130 alten Kennungen auf Stufe 1 und 10 → gültiger Bauplan, Bausteine ≥ vorher, Upgrades
  gleich; `pistole:3` → `blase:3`; `feuersturm:2` → `brandhagel:2`; `photon:1` enthält kein `strahl`. (2) `streu`+`licht`,
  `gewehr`+`flamme`, `drohne`+`licht`, `welle`+`flamme`, `licht`+`flamme` → „Kombination nicht möglich", interner Grund `form` bzw.
  `verbinden`; `streu`+`photon` erlaubt. (3) `extract(photonenfaecher, 'blase')` liefert Streulicht, Energieblase **und**
  Streulauf einzeln. (4) Neuer Stand: Platz 0 = `blase:1`. (5) Streulicht 1: 1,5/s je Gegner ±5 %. Zeitraffer Mission 1 nur mit der
  Startwaffe gewonnen, höchstens 15 s über dem bisherigen Pistolenlauf. Standbilder `?test=1&mods=licht`, `…mods=laser,photon`.

### C2 – Schadensarten, Zustände, Reaktionen; Eis und Blitz; Träger Aura

- **Ziel:** Abschnitte 5.1–5.3; Bausteine `eis`, `blitz` mit Zeilen der Haupttafel (roh, Kugel, Strahl, Hagel).
- **Dateien:** `js/data/weapons.js` (`SP.SCHADEN`, Bausteine), `js/data/balance.js` (`SP.ZUSTAND`, `SP.REAKTION`),
  `js/game/combat.js` (Schadensformel, Zustände, Reaktionen, Aura, Kettensprung als Soforttreffer, Kugelblitz-Umkreis),
  `js/game/enemies.js`/`bosses.js` (Tempo und Feuer achten auf kalt/gefroren/geblendet), `js/gfx/enemies.js` und
  `js/gfx/fx.js` (Zustandszeichen, Reaktionsname am Gegner), `js/audio.js`.
- **Abgrenzung:** noch keine Mischstoffe, keine Anfälligkeiten der Gegner.
- **Abnahme:** Selbsttest: jede Zeile aus 5.3 mit zwei Treffern in Folge → erwarteter Zustand; Boss friert nie ein; nach
  dem Auftauen 4 s unempfindlich; Sprünge 2 zu je 60 %; gleiche Zustände addieren nicht. Zeitraffer Mission 2 und 3 mit
  Startwaffe + Frostkugel bzw. Lichtbogen gewonnen. Standbilder: je Zustand ein Gegner; Kugelblitz neben drei Drohnen.

### C3 – Mischstoffe, Energieleine, rohe Entladungen, Marker, Nutzlast roher Stoffe

- **Ziel:** 3.2 (Wasser, Plasma, Kristall, Dampf), übrige Zeilen der Haupttafel, 3.5 Marker, Spalte „geladen" aus 3.3, 3.7 (roher
  Stoff als Nutzlast), die 20 Meisterrezepte aus 3.10, Sondernamen aus 7.
- **Dateien:** `js/data/weapons.js` (`SP.PLAN.misch` mit Verhältnis, `nutz`, `TRAITS.names`, `SP.REZEPTE.meister`/`ohne`),
  `js/data/traits.js` (`SP.EIGEN.sonder`), `js/model/plan.js`, `js/game/combat.js` (Rückstoß, Wolken/Zonen mit Obergrenze 6,
  Abprallen, Brechung, Leine, Entladungsformen), `js/game/terrain.js` (Abprallwinkel), `js/gfx/shots.js`, `js/gfx/fx.js`.
- **Abgrenzung:** Superwaffen-Formeln und Ausbaustufen bleiben BAU-6.
- **Abnahme:** Selbsttest: die Rezeptliste hat genau 217 Einträge, jeder mit dem Fingerabdruck aus 3.10 (50 Zweier, 20 Meister);
  `flamme`+`eis` → Schadensart wasser; `flamme2_eis` → dampf; `flamme_eis2` → wasser; `strahl2_eis` und vier rohe Stoffe nicht möglich;
  Marker-Verbote; Abpraller-Schaden 100/75/56 %; markersuchendes Geschoss lenkt ohne Markierung nicht; nie mehr als 6 Wolken.
  Zeitraffer Testgelände 60 s mit fünf Dampfkugeln Stufe 5: Bildzeit im Bericht. Standbilder: Wasserwerfer schiebt einen Kamikaze;
  Prismenstrahl hinter dem ersten Ziel; Energieleine beim Seitwärtsflug; Blendblitz.

### C4 – Gegner: Anfälligkeiten, Verhaltensbrüche, Prägungen, Klima

- **Ziel:** Abschnitte 5.4 und 5.5.
- **Dateien:** `js/data/world.js` (`anf`, `immun`, Sonderreaktionen je Typ, `SP.PRAEGUNG`), `js/data/levels.js` (Feld
  `praeg` an Wellen, `klima` je Mission), `js/game/enemies.js` (Prägung beim Erzeugen; Kamikaze, Mine, Spalter, Koppler,
  Hüter, Klette, Stachel nach 5.4), `js/gfx/enemies.js` (Schein und Zeichen je Prägung), `js/ui/views.js` (Klima im
  Missionsblatt), `js/dev.js` (Startprüfung).
- **Abgrenzung:** keine neuen Gegnertypen, keine Änderung an Wellenmengen; Missionen 7–10 nur als Daten-Vorgabe.
- **Abnahme:** Startprüfung meldet jede Mission, in der mehr als 25 % der Gegner dieselbe Prägung tragen oder das
  Missionsmittel einer Schadensart außerhalb 0,9–1,15 liegt. Selbsttest: gefrorener Spalter stirbt ohne Scherben; nasser
  Koppler 3 s ohne Bogen; Glut-Drohne nimmt Wasser ×1,5, Feuer ×0,6. Zeitraffer aller Missionen **nur mit Energieblasen**
  gewonnen. Standbilder: je Prägung ein Jäger; Missionsblatt mit Klima.

### C5 – Händlerstaffel, Ergebnisfarbe, Entdeckerlohn (Ergänzung zu BAU-2)

- **Ziel:** Abschnitt 6: Ergebnisfarbe in der „?"-Vorschau, Händlerstaffeln, Streichliste, Entdeckerlohn. Keine Hinweistexte.
- **Dateien:** `js/data/weapons.js` (`SP.REZEPTE.staffel`, `lohn`, `ohne`), `js/model/recipes.js` (`rollOffer` beachtet Staffel und
  Streichliste), `js/model/actions.js` (Lohn beim ersten Herstellen), `js/ui/bench.js`, `css/style.css`.
- **Abnahme:** Selbsttest: Angebot vor Mission 3 enthält keinen Mischstoff; Streichliste nie im Angebot; Lohn wird je Rezept einmal
  gezahlt; jede Ablehnung hat genau den Text „Kombination nicht möglich". Standbilder 390×844: Werkbank mit Streulauf +
  Streulicht; „?" in Blau bei Flammenwerfer + Eis.

### C6 – Nachmessung und Soll-Zustand

- **Ziel:** Auftrag an Balancing (Startwaffe mit Pistolenprofil, rohe Stoffe ≤ 0,25 je Ziel, Mischfaktoren, Hitze der
  neuen Träger, Drop-Lenkung bei 13 Bausteinen, Kosten „breit oder hoch") und an den Anforderungs-Agenten
  (`SPIELDEFINITION.md` 4 und 8, `GEGNER.md` um 5.4/5.5).
- **Abnahme:** `BALANCE.md` enthält die Tabelle der 36 Kernwaffen (DPS Einzelziel/Schwarm, Hitze); Kampagnenmessung zeigt
  für jede Mission Siege mit einer „falschen" und einer „richtigen" Bewaffnung, Unterschied der Flugdauer höchstens 20 %.
