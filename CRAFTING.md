# Crafting-Baum – Stoffe, Formgeber, Wirkungen

Stand: 23.12.2026. Konzept, kein Code. Legt fest, **welche Grundbausteine es gibt und was mit was was ergibt**. Kodierung,
Schlüssel, Spielstand, Formeln, Rezeptbuch und Händler-Mechanik stehen in `WAFFEN.md`; dieses Dokument liefert dessen
Tabelleninhalte (dort Abschnitt 9, „Was dieses Modell von `CRAFTING.md` braucht"). Widersprüche zu `WAFFEN.md` stehen
gesammelt in 8.3. Alle Zahlen sind Startwerte **(V)** für das Balancing. Gelesen: `SPIELDEFINITION.md` 4 und 8,
`BALANCE.md`, `GEGNER.md`, `WAFFEN.md`, `ARCHITEKTUR.md` 2.2/2.8, `js/data/weapons.js` (Stand `40e58d0`).

Inhalt: 1 Leitidee · 2 Grundbausteine · 3 Kombinationstafeln · 4 Tiefe · 5 Elemente und Gegner · 6 Entdecken und Händler ·
7 Abgleich mit dem Bestand · 8 Risiken, Annahmen, Widersprüche · 9 Aufgaben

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
| M6 | Mehr vom Selben = mehr von seiner Eigenart | Zweiter Streulauf: zwei Schüsse mehr. Zweite Blase: Schrapnell. Nie einfach „mehr Schaden". |
| M7 | Kanone lädt auf, was da ist | Jede Waffe + Kanone = dieselbe Waffe als von Hand ausgelöste Entladung. |
| M8 | Selbst treffen lohnt | Geschick 1,0 · markersuchend 0,85 · zielt selbst 0,7 · zielsuchend 0,55 · roh ≤ 0,25 je Ziel (`WAFFEN.md` 7.1). |

---

## 2. Die Grundbausteine

13 Grundbausteine: 4 Stoffe, 3 Formgeber, 6 Wirkungen. Jeder ist kaufbar, droppt und funktioniert allein im Waffenplatz.
Kachelform im Inventar zeigt die Art: **Stoff = Kreis, Formgeber = Quadrat, Wirkung = Raute, Kanone = Ring.**

### 2.1 Stoffe (`art: 'stoff'`) – allein roh und flächig

| Stoff | Kennung | Allein heißt er … und tut | Träger roh | Profil St. 1 (V) | Handschrift in jeder Form | Preis | ab | Farbe |
|---|---|---|---|---|---|---|---|---|
| **Licht** | `licht` (neu) | **Streulicht**: Alle Gegner im Bild nehmen dauernd minimalen Schaden. Räumt nichts allein ab, aber nichts entkommt unversehrt. | Feld | 1,5/s je Gegner, Hitze 4/s | sofort bzw. sehr schnell, **durchdringt** alles, dafür schwächer je Treffer; stark gebündelt **blendet** es | 250 | Start | Weißgelb `#fff6c0` |
| **Feuer** | `flamme` (bleibt) | **Flammenwerfer**: kurzer Kegel, trifft alles darin, setzt in Brand. | Kegel | wie heute (3 × 15 + Brand 6/s, Hitze 9) | **brennt** (Schaden über Zeit); eingeschlossen **sprengt** es | 500 | nach M1 | Orange `#ff7a1a` |
| **Eis** | `eis` (neu) | **Frosthauch**: Kältering um das Schiff (Radius 90). Gegner darin werden langsam und frieren nach 2,5 s ein. | Aura | 4/s je Ziel, Kälteaufbau 40/s, Hitze 3,5/s | **bremst**, friert ein; Gefrorenes zerspringt unter Wucht | 500 | nach M2 | Eisblau `#a8f0ff` |
| **Blitz** | `blitz` (neu) | **Funkenschlag**: Alle 0,5 s springt ein Funke auf den nächsten Gegner im Umkreis 120 und einmal weiter. | Aura (Einzelziel) | 7 je Funke = 14/s, Hitze 3,5/s | **springt über** (Kettenblitz), jeder Sprung 60 % | 550 | nach M3 | Violettweiß `#d9b3ff` |

Rohe Stoffe verlangen Position statt Zielen: Streulicht gar nichts (dafür fast kein Schaden), Flammenwerfer und Frosthauch
Nähe, Funkenschlag mittlere Nähe. Sie feuern dauernd und heizen dauernd – abschalten, wenn nichts im Bild ist.

### 2.2 Formgeber (`art: 'form'`) – allein eine vollwertige, neutrale Waffe (Schadensart Energie)

| Formgeber | Kennung | Macht aus einem Stoff | Allein heißt er … und tut | Profil St. 1 (V) | Zielart | Preis | ab | Farbe |
|---|---|---|---|---|---|---|---|---|
| **Energieblase** | `blase` (bleibt) | eine **Kugel**: groß, langsam, platzt beim Treffer (Radius 24), kann Nutzlast tragen | **Energieblase** – die Startwaffe. Ein Treffer zerstört in Mission 1 fast alles, die Dicken brauchen 2–3. | 37 × 1,11/s = 41 DPS, Tempo ×0,65, Hitze 5,1 (Profil der bisherigen Pistole) | Geschick | 150 | Start | Goldgelb `#ffe066` (übernimmt die Pistolenfarbe; Blau wird frei für Wasser) |
| **Energiestrahl** | `strahl` (neu) | einen **Strahl**: trifft sofort, solange man in der Spalte steht | **Energiestrahl**: Dauerstrahl bis 60 % der Feldhöhe, endet am ersten Ziel. | 12,5 × 3 = 38 DPS, Hitze 9,0 (Profil des bisherigen Lasers) | Geschick | 450 | nach M1 | Türkis `#3de0ff` |
| **Schnellfeuer** | `kanone` (bleibt) | einen **Geschosshagel**: klein, schnell, viele Treffer – trägt Zustände am schnellsten auf | **Schnellfeuer**: wie heute. | 6,2 × 5,7 = 35 DPS, Hitze 9,7 | Geschick | 350 | Start | Bernstein `#ffa126` |

Projektilgröße und -tempo sind damit keine eigenen Bausteine, sondern die Wahl des Formgebers (groß/langsam – sofort –
klein/schnell) plus Stoff (Licht ×2 Tempo) plus Aufladung.

### 2.3 Wirkungen (`art: 'wirkung'`) – allein verschießen sie einfache Energiegeschosse

| Wirkung | Kennung | Allein | In einer Waffe | Zielart | Spielerhandlung | Preis | ab | Farbe |
|---|---|---|---|---|---|---|---|---|
| **Streulauf** | `streu` | Fächer aus 3 Geschossen (wie heute, +2 je Stufe, höchstens 15) | Streufeuer: +2 Geschosse bzw. +2 Strahlen im Fächer | Geschick | Abstand wählen: nah = alles trifft ein Ziel, fern = Breite | 350 | Start | Pink `#ff5ad9` |
| **Scharfschützengewehr** | `gewehr` | zielt beim Abfeuern selbst (Umkreis 200), schnell, Durchschlag 1 | richtet Geschoss/Strahl beim Abfeuern aufs nächste Ziel | zielt selbst 0,7 | in Reichweite bleiben | 400 | nach M2 | Grün `#66ff5a` |
| **Wellenlauf** | `welle` | Geschosse pendeln in Schlangenlinie | Geschoss pendelt, Strahl schwenkt: bestreicht eine breite Bahn | Geschick | Bahn über die Gruppe legen | 450 | nach M3 | Minze `#3dffd0` |
| **Suchdrohnen** | `drohne` | kleine Drohnen suchen ihr Ziel | Geschosse lenken nach; Strahlen richten sich aus | zielsuchend 0,55 (Strahl 0,7) | keine – dafür am schwächsten | 600 | nach M4 | Flieder `#b08cff` |
| **Marker** | `marker` (neu) | Markiergeschoss: Ziel nimmt 6 s lang +20 % von allem | Treffer markieren; mit Suchdrohnen **markersuchend** (0,85) | Geschick | erst markieren, dann wirkt der Rest | 500 | nach M4 | Signalrot `#ff3d5a` |
| **Kanone** | `lader` | lädt sichtbar, feuert von Hand ein großes Geschoss (120 je Ladung, 2,6 s) | macht aus jeder Waffe ihre Entladung (`WAFFEN.md` 6) | Geschick, von Hand | Zeitpunkt und Position des Auslösens | 600 | nach M1 | Stahlblau `#9fd0ff` |

### 2.4 Was aus den heutigen Grundwaffen wird

| Heute | Künftig |
|---|---|
| Pistole | **entfällt**; die Energieblase übernimmt Rolle, Profil und Farbe. Alte Pistolen werden Energieblasen gleicher Stufe. |
| Energieblase | Formgeber, **Startwaffe** (1 Stück Stufe 1 im ersten Waffenplatz). Ist jetzt Fusionszutat. |
| Schnellfeuer | Formgeber „Geschosshagel" – macht aus einem Stoff kleine, schnelle Geschosse (bisher Wirkung). |
| Laser | wird **Ergebnis**: Licht + Energiestrahl. Die Kennung `laser` bleibt als Rezeptkennung gültig. |
| Flammenwerfer | ist der rohe Stoff Feuer; Name und Verhalten bleiben. |
| Scharfschützengewehr, Streulauf, Wellenlauf, Suchdrohnen, Kanone | bleiben Wirkungen. |
| Marker | neu, Wirkung, bewusst eng kombinierbar (3.5). |
| Raketen | gibt es nicht (bereits umgewandelt). |
| abprallend (`prall`), Kettenblitz als eigene Wirkungen | **keine eigenen Bausteine**: Abprallen bringt der Mischstoff Kristall, Überspringen der Stoff Blitz. |

Freischaltung gestaffelt gegen Überforderung: Start 4 Bausteine (Energieblase, Schnellfeuer, Streulauf, Licht), nach
M1 +3, nach M2 +2, nach M3 +2, nach M4 +2. Was ein alter Spielstand schon besitzt, bleibt nutzbar.

---

## 3. Kombinationstafeln

### 3.1 Die Grundregel „Fläche oder Richtung" (M2)

Jeder Bauplan ist entweder **flächig** (Stoff ohne Formgeber: Feld, Kegel, Aura) oder **gerichtet** (hat einen Formgeber
oder besteht nur aus Wirkungen, die ihre eigenen Geschosse verschießen).

| Auf einen flächigen Bauplan passt | passt nicht |
|---|---|
| weiterer Stoff (mischen, stapeln), jeder Formgeber (bündelt ihn), Kanone (Entladung) | Streulauf, Scharfschützengewehr, Wellenlauf, Suchdrohnen, Marker |

Begründung, die der Spieler in einem Satz versteht: **„Was schon überall hinwirkt, lässt sich nicht streuen, lenken oder
zielen – gib ihm erst eine Form."** Die Meldungen stehen in 3.8. Dieselbe Regel gilt beim Zerlegen: Wer den Formgeber
herauslöst, bekommt die Richtwirkungen mit heraus (als eigene Grundwaffen, nichts geht verloren); der Rest bleibt gültig.

### 3.2 Stoffe mischen (Stoff × Stoff)

Gemischt wird im Bauplan: Die Zutaten bleiben `flamme`, `eis` …, Schadensart und Handschrift ergeben sich aus der Tabelle
(Reihenfolge = Vorrang). Ein Mischstoff ohne Formgeber ist wieder eine rohe, flächige Waffe.

| Paar | Ergebnis | Handschrift | Roh heißt er … und tut | Warum logisch | Farbe |
|---|---|---|---|---|---|
| Feuer + Eis (gleich viel) | **Wasser** | **stößt zurück**, macht nass, löscht; wenig Schaden (×0,6) | **Schwall**: kurzer breiter Kegel, schiebt kleine Gegner weg | Eis schmilzt | Tiefblau `#2e6bff` |
| Feuer + Eis, **mehr Feuer** (`flamme2_eis`) **Ü** | **Dampf** | **verweilt** als Wolke (2,5 s, 30 % Schaden/s), **blendet** | **Dampfschleier**: Wolke ums Schiff (Radius 70); gezielte Gegnerschüsse streuen | Wasser, weiter erhitzt | Weißgrau `#dfe8ee` |
| Feuer + Eis, mehr Eis | bleibt Wasser | – | – | kaltes Wasser ist Wasser; kein Extra-Stoff | – |
| Feuer + Blitz | **Plasma** | **schmilzt** Schilde und Panzerung (Zustand „angeschmolzen"), halbe Reichweite, voller Schaden | **Bugglut** **Ü**: glühender Kranz direkt am Bug (Radius 40), sehr hoher Schaden – eine Rammwaffe | Blitz ionisiert die Flamme | Magenta `#ff4dd8` |
| Eis + Licht **Ü** | **Kristall** | **prallt ab** und **bricht**: Kugeln/Geschosse 2 Abpraller (je −25 %), Strahlen fächern hinter dem ersten Ziel in 3 Teilstrahlen (je 40 %) | **Splitterkranz**: 6 Kristalle kreisen ums Schiff, schneiden bei Berührung; jeder fängt ein Gegnergeschoss ab und wächst in 4 s nach | Licht bricht sich im Eis | schillernd (`rainbow`) |
| Licht + Feuer | kein Mischstoff – **beide bleiben** | Schaden halb Licht, halb Feuer; beide Handschriften abgeschwächt | – | Feuer leuchtet schon | zweifarbig |
| Licht + Blitz | kein Mischstoff – beide bleiben | wie oben | – | beides reine Energie, kein Träger | zweifarbig |
| Eis + Blitz | kein Mischstoff – beide bleiben | wie oben; **Hinweis** in der Werkbank: „Trockenes Eis leitet nicht. Nasses schon." (führt zu 5.3) | – | Eis isoliert | zweifarbig |

- Höchstens **zwei Stoffe nach dem Mischen** (`WAFFEN.md` 1.5). Drei rohe Stoffe gehen, weil immer ein Paar mischt
  (Feuer + Eis + Licht = Wasser + Licht); alle vier nicht („Mehr passt in diese Waffe nicht.").
- Wasser + Blitz und Wasser + Eis sind absichtlich **keine** Werkstatt-Rezepte, sondern Reaktionen am Gegner (5.3):
  Der Spieler lernt, dass es zwei Orte gibt, an denen sich Stoffe verbinden.

### 3.3 Stoff × Formgeber (M1) – die Haupttafel

Jede Zelle: **Name** – Wirkung. Die Logik ist immer dieselbe: Handschrift des Stoffs (Zeile) in der Form des Formgebers
(Spalte). Spalte „geladen" = roher Stoff + Kanone (M7). **Ü** = Überraschung.

| Stoff | roh | + Energieblase (Kugel) | + Energiestrahl | + Schnellfeuer (Hagel) | roh + Kanone (Entladung) |
|---|---|---|---|---|---|
| *Energie* (kein Stoff) | – | **Energieblase** – Startwaffe | **Energiestrahl** – kurz, endet am ersten Ziel | **Schnellfeuer** | **Kanone** – ein großes Geschoss |
| **Licht** | Streulicht – alle im Bild, minimal | **Photonengeschoss** – doppelt so schnell, durchdringt alle, Treffer ×0,75 | **Laser** – volle Feldhöhe, durchdringt alle, ×0,8 | **Lichtnadeln** – sehr schnelle Nadeln, Durchschlag 2 | **Blendblitz Ü** – alle Gegner im Bild: kräftiger Schaden und 2,5 s geblendet. Die schwächste Waffe wird zur bildweiten Entladung. |
| **Feuer** | Flammenwerfer | **Sprengkopf** – explodiert (Radius 70) und zündet | **Feuerstrahl** – mittlere Reichweite, Brand stapelt sich schnell auf allem Berührten | **Brandgeschosse** – jeder Treffer zündet nach | **Feuerstoß** – Flammenwalze vom Schiff nach vorn |
| **Eis** | Frosthauch | **Frostkugel** – zweiter Treffer friert ein; Gefrorenes nimmt von Kugeln ×1,5 | **Eisstrahl** – friert sein Ziel nach 1 s ein | **Eisnadeln** – schnellster Kälteaufbau, wenig Schaden | **Kältestoß** – Ring vom Schiff: friert alles im Radius 2 s ein, bremst Gegnergeschosse darin um die Hälfte |
| **Blitz** | Funkenschlag | **Kugelblitz Ü** – langsame Kugel, die nicht treffen muss: Sie schlägt im Vorbeiflug auf alles im Umkreis 70 | **Lichtbogen** – kurzer Bogen, rastet im Kegel vor dem Schiff ein, springt auf 2 weitere (zielt selbst, 0,7) | **Funkenhagel** – jeder Treffer springt einmal | **Donnerschlag** – trifft den stärksten Gegner im Bild und springt durch bis zu 8 |
| **Wasser** | Schwall | **Wasserbombe** – platzt, durchnässt die Umgebung (Radius 60), stößt weg | **Wasserwerfer Ü** – kaum Schaden, schiebt sein Ziel stetig nach oben: hält Kamikaze und Stachel auf Abstand | **Sprühfeuer** – macht nass, bremst den Vormarsch | **Flutwelle** – Wand über die ganze Breite: schiebt alle normalen Gegner zurück und durchnässt sie |
| **Plasma** | Bugglut | **Plasmakugel** – halbe Reichweite, schmilzt: 50 % Schaden durch geschlossene Schilde | **Schneidstrahl** – sehr kurz, sehr stark, schmilzt | **Plasmanadeln** – kurze Reichweite, schmelzen schnell an | **Kernschmelze** – Kugel bleibt am Einschlag 3 s als Glutzone liegen |
| **Dampf** | Dampfschleier | **Dampfkugel** – hinterlässt am Einschlag eine Wolke, die blendet und verbrüht | **Dampfstrahl** – kurzer breiter Strahl, zieht eine Wolkenspur | **Dampfstöße** – viele kleine Wolken | **Kesselstoß** – Wolke über das halbe Feld, 4 s |
| **Kristall** | Splitterkranz | **Prallkugel** – springt von Rändern, Gelände und Gegnern ab (die „Gummigeschosse") | **Prismenstrahl** – bricht hinter dem ersten Ziel in drei Farben auf | **Querschläger** – kleine Abpraller, füllen enge Gänge | **Splittersturm** – Kranz aus 12 Splittern, die 3 s durchs Feld prallen |

Zwei nicht mischende Stoffe in einer Form (z. B. Licht + Feuer + Strahl = **Hitzestrahl**) haben keine eigene Zelle: Sie
verhalten sich wie die Zelle des ersten Stoffs und tragen zusätzlich den Zustand des zweiten, Schaden hälftig.

### 3.4 Formgeber × Formgeber

| Paar | Ergebnis | Wirkung | Warum logisch |
|---|---|---|---|
| Energieblase + Energiestrahl | **Energieleine Ü** | Die Kugel fliegt langsam voraus und bleibt über einen Strahl mit dem Schiff verbunden. Die Kugel trifft wie gewohnt; die **Leine schneidet**, was sie überstreicht (40 % des Strahlschadens). Seitwärts fliegen zieht die Leine durch die Reihe. | Kugel am Strahl – beides bleibt sichtbar |
| Energieblase + Schnellfeuer | **Repetierer** | Blasen in schneller Folge, kleiner, Radius 18 | viele kleine statt einer großen |
| Energiestrahl + Schnellfeuer | **Impulslauf** | Strahl wird in kurze, sehr schnelle Impulse zerhackt (Durchschlag 1); mit Licht = **Pulslaser** | der Takt zerhackt den Strahl |
| alle drei | – | „Mehr passt in diese Waffe nicht." (höchstens 2 Formgeber) | Lesbarkeit |

Jede dieser Formen nimmt Stoffe wie in 3.3 (Feuerleine: die Leine zündet; Frostrepetierer; Brandimpulse …) – Namen nach
Regel „Stoffname + Formname".

### 3.5 Wirkungen: auf Geschoss/Kugel, auf Strahl, untereinander

| Wirkung | auf Geschoss, Kugel, Leine | auf Strahl | je weiterem Stapel (M6) |
|---|---|---|---|
| Streulauf | +2 im Fächer, Salvenschaden ×1,08 | +2 Strahlen im Fächer | +2 Geschosse/Strahlen |
| Scharfschützengewehr | zielt beim Abfeuern, Tempo hoch, Durchschlag 1, ×0,7 | schwenkt aufs nächste Ziel im Umkreis, ×0,7 | Umkreis +60, Durchschlag +1 |
| Wellenlauf | pendelt, ×1,15 | schwenkt hin und her | Ausschlag +30 %, abwechselnd links/rechts |
| Suchdrohnen | lenkt nach, ×0,55, Tempo ×0,75 | richtet sich aus, ×0,7 | Wendigkeit +50 % |
| Marker | Treffer markieren (6 s, +20 %), Schaden ×0,85 | nicht erlaubt | Dauer +3 s, Bonus +5 Punkte |
| Kanone | Entladung der Waffe, von Hand | breiter Strahlstoß | Ladung +35 %, Ladezeit ×1,2 |

Wirkung × Wirkung (ohne Stoff und Formgeber verschießen sie Energiegeschosse; mit Formgeber gilt dasselbe für dessen Form):

| | Streulauf | Scharfschützeng. | Wellenlauf | Suchdrohnen | Marker | Kanone |
|---|---|---|---|---|---|---|
| **Streulauf** | (Stufe) | Splitterlauf – Fächer, der sich aufs Ziel dreht | Wellenfächer | Drohnenrudel – jede sucht ein eigenes Ziel | ✗ | **Nova-Salve** – Rundum-Salve |
| **Scharfschützeng.** | | (Stufe) | Pendelschuss – zielt, dann pendelt er | erlaubt, ohne Gewinn: es gilt der kleinere Zielfaktor 0,55 | **Spähergewehr** – markierendes Scharfschützengewehr | Präzisionsschuss – trifft den stärksten Gegner im Umkreis |
| **Wellenlauf** | | | (Stufe) | Wellendrohne | ✗ | Wellenfront |
| **Suchdrohnen** | | | | (Stufe) | **Spürdrohnen Ü** – lenken **nur** auf Markiertes, dafür 0,85 statt 0,55. Allein wirkungslos, mit einem Marker im Nachbarplatz stark. | Jagdrudel (heute „Drohnenschwarm") |
| **Marker** | | | | | (Stufe) | ✗ |

Marker laut Auftraggeber vorerst nur mit Energieblase (**Markierkugel**), Scharfschützengewehr und Suchdrohnen; auch
Dreier daraus (Markierkugel + Suchdrohnen = markersuchende, markierende Kugel). Alles andere: ✗ mit Meldung (3.8).

### 3.6 Stapeln derselben Zutat (M6)

Ein Stapel entsteht nur, wenn eine **andere** Waffe den Baustein noch einmal mitbringt (`WAFFEN.md` 1.3); zwei gleiche
Waffen ergeben immer die nächste Stufe. Stapelhöhe bis 4 (Wirkungen 3), höchstens +10 % Dauerschaden je Stapel.

| Baustein | 2. Stapel | 3./4. Stapel | Meistername |
|---|---|---|---|
| Energieblase | größere Kugel (Radius +35 %) mit **Schrapnell**: 6 Splitter | Radius +20 %, +2 Splitter | Sprengkopf + Blase = **Schrapnellkopf** |
| Energiestrahl | Breite +40 %, neutraler Strahl bekommt volle Reichweite | Breite +40 % | Laser + Strahl = **Breitlaser** |
| Schnellfeuer | Schussfolge ×1,25, Treffer ×0,88 | ebenso | – |
| Licht | Treffer bauen „geblendet" auf (3 Treffer) | Durchschlagsverlust entfällt, Blenden schneller | – |
| Feuer | Brand ×1,5/s, +1 s; Explosion +15 % Radius | ebenso | Sprengkopf + Flammenwerfer = **Brandkopf** |
| Eis | Kälteaufbau ×1,5, Bremsen +10 Punkte | ebenso | – |
| Blitz | +1 Sprung, Umkreis +20 | ebenso (höchstens 4 Sprünge) | – |
| Feuer und Eis ungleich | **Dampf** statt Wasser (3.2) | – | Dampfschleier, Dampfkugel … |
| Streulauf | +2 | +2 (höchstens 15 je Salve); 3 Stapel + Kanone: voller Kreis | Nova-Salve mit 3 Streuläufen = **Nova-Kranz** |
| Kanone | zweite Ausbaustufe früher (+2 Superpunkte) | ebenso | – |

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
| Wirkungen (Streu, Welle, Such, Marker) | +2 Splitter / Spiralen / suchen / markieren 3 s | wie `WAFFEN.md` 2.2 |
| Kanone, eigene Nutzlast | nicht erlaubt | „Zu groß für eine Nutzlast." |

- **Aufladung:** Kanone + beliebige Waffe = deren Entladung, von Hand ausgelöst; Form nach Träger (`WAFFEN.md` 6),
  Stoff-Entladungen nach 3.3, rechte Spalte. Gerichtete Stoffwaffen heißen nach Regel „Kernname + -kanone": **Laserkanone**
  (die vom Auftraggeber genannte: alle paar Sekunden ein sehr kräftiger Laserstrahl), **Sprengkanone**, Frostkanone,
  Kugelblitzkanone. Energieblase + Kanone = **Bombarde** (heute „Plasmakanone" – Plasma ist jetzt ein Stoff).

### 3.8 Ausschlüsse mit Meldung (`SP.PLAN.bann`)

| Paar | gilt | Meldung in der Werkbank |
|---|---|---|
| `streu` × jeder Stoff | solange kein Formgeber im Bauplan ist | „Streuung braucht etwas Gerichtetes. {Stoff} wirkt schon in die Fläche – gib ihm erst eine Form: Energieblase, Energiestrahl oder Schnellfeuer." |
| `gewehr` × jeder Stoff | ebenso | „Zielen braucht etwas, das fliegt. {Stoff} trifft ohnehin alles in seinem Bereich – gib ihm erst eine Form." |
| `drohne` × jeder Stoff | ebenso | „Suchen braucht ein Geschoss. {Stoff} hat keins – gib ihm erst eine Form." |
| `welle` × jeder Stoff | ebenso | „Eine Wolke kann nicht pendeln – gib {Stoff} erst eine Form." |
| `marker` × Stoffe, `strahl`, `kanone`, `streu`, `welle`, `lader` | immer | „Der Marker passt vorerst nur zu Energieblase, Scharfschützengewehr und Suchdrohnen." |
| dritter Formgeber, dritter Stoff nach dem Mischen, vierte Wirkung, Stapelsumme über 8 | immer | „Mehr passt in diese Waffe nicht." |
| Nutzlast in Waffe ohne Energieblase | immer | „Nur was explodiert, kann Splitter werfen – die Waffe braucht eine Energieblase." |
| Formgeber herauslösen, wenn Stoff und Richtwirkung bleiben | – | kein Verbot: „Ohne Form fallen auch Streulauf, … heraus." (3.1) |

Durchschlag auf Flächen: kein eigener Fall – Durchschlag kommt nur von Licht und Scharfschützengewehr; Licht roh trifft
ohnehin alles, das Gewehr ist auf Flächen gebannt. Erlaubt, aber ohne Zusatznutzen und deshalb mit Hinweis in der Vorschau:
Suchdrohnen auf Kugelblitz und Lichtbogen („sucht bereits selbst"), Streulauf auf Blendblitz & Co. entfällt (roh).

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

---

## 4. Tiefe

| Ebene | Inhalt | Zahl |
|---|---|---|
| 0 | Grundbausteine | 13 |
| 1 | Zweier: Stoff × Formgeber (12), Mischstoffe roh (3), Formgeber-Paare (3), Wirkungs-Paare, Entladungen | 53 gültige Paare |
| 2 | Dreier: Mischstoff in Form, Stoff + Form + Wirkung, Dampf | rund 160 gültige Mengen |
| 3 | Vier bis sechs verschiedene Bausteine („Eigene Funde"), Stapel | einige Tausend Baupläne |
| quer | Nutzlast (eine Ebene), Stufe 1–10 | vervielfacht, ohne neue Regeln |

- **Unterscheidbar im Flug** sind rund 45 Kernwaffen (9 Stoffzustände × 5 Formen: roh, Kugel, Strahl, Hagel, Leine), jede
  in bis zu 5 Flugarten (gerade, gestreut, zielend, pendelnd, suchend) und als Entladung: Größenordnung **400** Waffen, die
  sich sichtbar anders verhalten. Zählbare Rezeptliste nach `WAFFEN.md` 4.1: 53 Zweier + rund 160 Dreier + 30
  Meisterrezepte ≈ **240** (dort erwartet: 300–400).
- **Sinnvolle Tiefe: drei Ebenen.** Ab vier verschiedenen Bausteinen kommt selten neues Verhalten, nur Feinschliff.
- **Was den Baum begrenzt:** (1) Kosten – jeder Baustein muss die Stufe der Waffe haben, Stapelsumme k kostet k · 2^(n−1);
  „breit oder hoch" ist die eigentliche Entscheidung. (2) Grenzen aus `WAFFEN.md` 1.5: 2 Formgeber, 2 Stoffe nach dem
  Mischen, 3 Wirkungen, Stapelsumme 8. (3) Die Regel Fläche/Richtung. (4) Marker-Beschränkung. (5) Waffenplätze 1–5 und
  Hitze: Mehr als zwei Dauerfeld-Waffen (roh) sind auf keinem Schiff dauerhaft kühlbar.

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
| **geblendet** | Blendblitz, Licht ab Stapel 2, Dampfwolke | 2,5 s | gezielte Schüsse streuen ±30°, Lenkende (Kamikaze, Stachel, Klette, Spürer) fliegen geradeaus | sofort bzw. 3 Treffer | halbe Dauer |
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

Beim ersten Auftreten blendet jede Reaktion ihren Namen am Gegner ein („DAMPF", „VERPUFFUNG") und trägt eine **Spur** ins
Rezeptbuch ein (6.1). Alle Waffen feuern gleichzeitig aus dem Bug – Reaktionen entstehen also durch die **Zusammenstellung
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

### 6.1 Wie der Baum das Probieren belohnt

| Hilfe | Wie |
|---|---|
| Kachelform | Kreis, Quadrat, Raute: „Kreis + Quadrat geht immer" ist nach zwei Versuchen gelernt. |
| Farbe | Ergebnis = Farbe des Stoffs, Kern in der Farbe von Form/Wirkung. Feuer (orange) + Eis (hellblau) → blau; die „?"-Vorschau zeigt schon die Ergebnisfarbe. |
| „?"-Vorschau | Gültig, aber unbekannt: Umriss des Trägers in Ergebnisfarbe (`WAFFEN.md` 4.2). Man sieht *dass* und *welche Art*, nicht *was*. |
| „Fast richtig" | Ablehnungen sagen, was fehlt, nicht nur dass es nicht geht (3.8: „gib ihm erst eine Form"). Nicht mischende Stoffe: „Diese beiden verbinden sich nicht – sie wirken nebeneinander." Eis + Blitz: „Trockenes Eis leitet nicht. Nasses schon." |
| Spuren | Jede im Flug gesehene Reaktion (5.3) steht als Spur im Rezeptbuch: „Du hast DAMPF gesehen – lässt er sich herstellen?" Vier Spuren führen zu vier Rezepten. |
| Mustertafel | Im Rezeptbuch ein Raster Stoff × Form nur aus Bausteinen, die der Spieler schon **besessen** hat; entdeckte Zellen mit Icon, übrige mit „?". Macht M1 sichtbar und zeigt, was noch fehlt. (Abweichung von `WAFFEN.md` 4.3, siehe 8.3.) |
| Kein Risiko | Fusion kostet nichts, Herauslösen gibt alles zurück. |
| Lohn | Erstes Herstellen: Einblendung „Neues Rezept", 50 Credits (V); Meisterrezept 150. |

### 6.2 Händler (10 unbekannte Rezepte, je 200 Credits – `WAFFEN.md` 4.4)

| Staffel | ab | bietet |
|---|---|---|
| 1 | Start | Zweier aus freigeschalteten Bausteinen; bevorzugt Stoff × Formgeber |
| 2 | nach M3 | Mischstoffe (Wasser, Plasma, Kristall), Dreier, Entladungen |
| 3 | nach M6 | Meisterrezepte: Dampf, Stapel- und Nutzlast-Varianten |

Nie beim Händler, nur zu entdecken (Streichliste `SP.REZEPTE.ohne` für den Verkauf): Energieleine, Kugelblitz, Bugglut,
Blendblitz, Prismenbombe, Spürdrohnen – die Überraschungen sollen Funde bleiben.

Meisterrezepte (Start: 14, Ausbau auf rund 30 nach Spieltest): Dampfschleier `flamme2_eis` · Dampfkugel · Dampfstrahl ·
Schrapnellkopf `blase2_flamme` · Brandkopf `blase_flamme2` · Breitlaser `strahl2_licht` · Nova-Kranz `streu3_lader` ·
Splittersprengkopf `explosiv+explosiv` · Strahlenkranz `explosiv+laser` · Prismenbombe `blase_eis+licht` · Gewitterbombe
(Wasserbombe ◂ Funkenhagel: durchnässt, dann springen die Splitter verlustfrei) · Glutfeldkopf `explosiv+flamme` ·
Eisbrecher (Frostkugel ◂ Sprengkopf: friert ein, Splitter sprengen das Gefrorene) · Markiersprengkopf (Sprengkopf ◂ Marker).

### 6.3 Startausrüstung und Beispiel-Laufbahn

Start: eine Energieblase Stufe 1 im ersten Platz, 0 Rezepte, Händler zeigt 10 Zweier der Staffel 1.

| Mission | Was der Spieler tut | Was er lernt |
|---|---|---|
| 1 | Fliegt mit der Energieblase: ein Treffer je Gegner, Panzer drei. Findet ein Streulicht und einen Streulauf; das Streulicht landet im zweiten Platz und nagt an allem. Danach Werkstatt: Streulauf auf Streulicht → „Streuung braucht etwas Gerichtetes … gib ihm erst eine Form". Er legt Streulicht auf die zweite gefundene Energieblase: „?" in Weißgelb → **Photonengeschoss**. Darauf den Streulauf → Photonenfächer. | M1, M2, die Ablehnung als Wegweiser |
| 2 | Neu kaufbar: Energiestrahl, Flammenwerfer, Kanone. Er kauft den Strahl, probiert Streulicht + Strahl → **Laser**. Im Ionen-Nebel tauchen Nebel-Jäger auf; nichts im Arsenal passt, es geht trotzdem. Kauft beim Händler für 200 „Sprengkopf" und baut ihn. | Zeile × Spalte; Klima |
| 3 | Neu: Eis, Scharfschützengewehr. Flammenwerfer + Eis → „?" in Blau → **Schwall** (Wasser). Im Flug löscht der Schwall einen brennenden Gegner: „DAMPF" – Spur im Buch. Spiegel-Schützen schlucken seinen Laser, bis der Schwall sie beschlägt. | M4, M5, Ü12 |
| 4 | Neu: Blitz, Wellenlauf. Er folgt der Spur: Schwall + Flammenwerfer → **Dampfschleier**. Blitz + Energieblase → **Kugelblitz**; neben der Wasserbombe springt der Blitz durch die ganze nasse Gruppe. Gegen die Frost-Drohnen im Minengürtel rüstet er zwischen den Etappen vom Frosthauch auf den Sprengkopf um und lädt ihn mit der Kanone zur **Sprengkanone**. | Reaktionen als Bauplan für die Platzbelegung, M7 |

---

## 7. Abgleich mit dem Bestand

Grundsatz: **Keine Kennung wird umbenannt.** Alte Grundwaffen-Kennungen, die keine Grundbausteine mehr sind, bleiben als
Rezeptkennungen (Handkennungen) gültig. Ersatzregeln für `SP.PLAN.ersatz` (gleiche Stufe, Stapelsumme nie kleiner):

| Regel | Alt | Neu |
|---|---|---|
| E1 | `pistole` | `blase` |
| E2 | `laser` allein | Handkennung für {`strahl`, `licht`} – „Laser" (der Spieler erhält damit den Wert zweier Bausteine) |
| E3 | Baustein `laser` in einem Schlüssel **ohne** `blase` | `strahl` + `licht` |
| E4 | Baustein `laser` in einem Schlüssel **mit** `blase` | `licht` (sonst entstünde ungewollt eine Leine; Stapelsumme bleibt gleich) |
| E5 | Schlüssel mit `flamme` und `streu`/`gewehr`/`welle`/`drohne`, aber ohne `blase`, `laser`, `kanone` | zusätzlich `kanone` (Stapel 1) – der Stoff bekommt die fehlende Form geschenkt |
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
| `welle`, `drohne`, `lader` | Wellenlauf, Suchdrohnen, Kanone | – | unverändert | bleiben | |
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

---

## 8. Risiken, Annahmen, Widersprüche

### 8.1 Risiken und Begrenzung

| Risiko | Begrenzung |
|---|---|
| Zu viele Bausteine am Anfang | 4 zum Start, gestaffelte Freischaltung bis 13 nach Mission 4; Drops nur Freigeschaltetes |
| Unlesbare Namen | 36 Kernnamen aus der Haupttafel + Vorsilben (`WAFFEN.md` 3); die Bauplanzeile mit Icons ist die Wahrheit |
| Regel Fläche/Richtung wird als Schikane empfunden | Meldung nennt immer den Ausweg; die „?"-Vorschau dunkelt Ungültiges vorher ab |
| Balance: 9 Schadensarten, 6 Zustände, Reaktionen | Energie neutral; Faktoren 0,6/1,5; je Prägung höchstens 25 %; Gesamtfaktor 0,25–3; Reaktionen bringen Verhalten, kaum Zahlen |
| Streulicht skaliert mit der Gegnerzahl | 1,5/s je Ziel (4 % der Startwaffe); Vorschlag Deckel: höchstens 20 Ziele |
| Rückstoß und Einfrieren hebeln Selbstmord-Gegner aus | nur normale Gegner; Unempfindlichkeit nach dem Auftauen; Rückstoß endet am oberen Rand (Gegner zieht dann ab, ohne Credits) |
| Rechenlast | Feld = eine Schleife über Gegner alle 0,25 s; höchstens 6 Wolken/Zonen gleichzeitig; Sprünge 4, Abpraller 6, Splitter nach `WAFFEN.md` 1.5; Leine = ein Strahltest je Bild |
| Kosten tiefer Baupläne | gewollt („breit oder hoch"); Drop-Lenkung aus `WAFFEN.md` 5.3 wird mit 13 Bausteinen wichtiger |
| Bestand: zwei alte Fusionen ändern ihr Verhalten (Feuersturm, Thermallanze) | Ersatz E5 schenkt einen Baustein; betrifft nur Stände aus der Entwicklungszeit |

### 8.2 Annahmen (selbst entschieden)

1. Drei Arten: Stoff, Formgeber, Wirkung. Schnellfeuer ist der dritte Formgeber; das erhält „Schnellfeuer + Flammen =
   Brandgeschosse" trotz der neuen Streu-Regel.
2. Der Flammenwerfer zählt als flächig; Streulauf, Scharfschützengewehr, Wellenlauf und Suchdrohnen gehen auf rohem Feuer
   nicht mehr.
3. Vier rohe Stoffe; Wasser, Plasma, Kristall und Dampf sind Mischungen, keine Kaufbausteine. Licht + Feuer, Licht + Blitz
   und Eis + Blitz mischen nicht, sondern bleiben nebeneinander.
4. „Abprallend" und „Kettenblitz" sind Handschriften von Kristall und Blitz, keine eigenen Bausteine; „betäubend" geht in
   „gefroren" auf.
5. Elementgegner sind Prägungen der 15 Typen, keine neuen Typen.
6. Marker nur mit Energieblase, Scharfschützengewehr, Suchdrohnen.
7. Die Energieblase übernimmt das Profil der Pistole (37 × 1,11); neutrale Energie wird goldgelb.
8. Freischaltstufen und Preise wie in Abschnitt 2 (Scharfschützengewehr, Wellenlauf und Suchdrohnen kommen später als heute).
9. Die Missionen 7–10 bekommen ein Klima, obwohl sie noch nicht entworfen sind.

### 8.3 Widersprüche und Ergänzungen zu `WAFFEN.md`

| Nr. | `WAFFEN.md` | hier | Folge |
|---|---|---|---|
| W-1 | Ausschlüsse sind reine Paar-Regeln (1.4, 2.5) | Richtwirkung × Stoff gilt nur **ohne Formgeber** | `bann`-Eintrag braucht ein Feld „außer mit Formgeber"; `extract` löst beim Formgeber die Richtwirkungen mit heraus (3.1). Der Rest eines gültigen Bauplans bleibt so weiterhin gültig. |
| W-2 | `kanone` ist Wirkung | Formgeber (Träger Geschoss) | Grenze „2 Formgeber" zählt Schnellfeuer mit |
| W-3 | `blitz` und `prall` als Wirkungs-Bausteine vorgeschlagen | `blitz` ist Stoff; `prall` entfällt (Kristall) | W5 schrumpft auf Marker; Abprallen und Sprünge wandern in W4 |
| W-4 | Mischtabelle = Paar → Mischstoff | zusätzlich Bedingung über die Stapelhöhen (Dampf: `flamme` > `eis`) | `misch`-Eintrag mit optionalem Verhältnis |
| W-5 | Ersatztabelle je Baustein | bedingte Regeln E3–E5; `laser` wird Handkennung | `ersatz` als kleine Regelliste statt reiner Zuordnung |
| W-6 | Trägertabelle mit `flamme` als Kegel-Formgeber, `laser` als Strahl | 3 Formgeber + Rohträger je Stoff; neue Träger **Feld**, **Aura**, **Leine**; Kegel bleibt | Trägertabelle unten |
| W-7 | 300–400 Rezepte | rund 240 | Händlerrechnung dort bleibt gültig (kleiner) |
| W-8 | Rezeptbuch zeigt Unbekanntes nie, auch nicht als Platzhalter (4.3) | Mustertafel mit „?" für besessene Bausteine, dazu Spuren | Entscheidung des Auftraggebers; ohne Mustertafel funktioniert der Baum auch |
| W-9 | Marker fusioniert allgemein | nur drei Partner | `bann`-Zeilen aus 3.8 |
| W-10 | Namen Plasmakanone, Plasma-Repetierer, Plasmaschrot, Plasmasturm | umbenannt (7) | `TRAITS.names`, Handeinträge |
| W-11 | `blase` heute 16 × 2,4; Startwaffe = „Formgeber allein" | `blase` bekommt das Pistolenprofil | Handprofile mit `blase` nachmessen |
| W-12 | Nutzlast nur in Explodierendem | übernommen; roher Stoff als Nutzlast = Feld am Einschlag (neues `nutz`-Verhalten) | eine Zeile in W3/W4 |

Trägertabelle für `SP.PLAN.traeger` (erste passende Zeile gilt; Handeinträge behalten Vorrang):

| Bausteine | Träger |
|---|---|
| `blase` + `strahl` | Leine |
| `blase` | Blase |
| `strahl` + `kanone` | Geschoss (Impulse) |
| `strahl` | Strahl |
| `kanone` | Geschoss |
| kein Formgeber, mit Stoff | roh nach Stoff: Licht → Feld · Feuer, Wasser → Kegel · Eis, Blitz, Plasma, Dampf, Kristall → Aura (zwei unvermischte Stoffe: der engere Träger, Kegel vor Aura vor Feld) – **flächig** |
| nur Wirkungen | Geschoss |

Fusion / Stapel / Nutzlast / Zielart je Baustein: `streu`, `gewehr`, `welle`, `drohne`, `marker`, `lader`, `kanone`,
`blase`, `flamme` wie `WAFFEN.md` 2.2; `strahl` übernimmt dort die Zeile `laser` (Stapel: Breite), `blitz` und Eis die
dortigen Vorschlagszeilen. Neu: **`licht`** – Fusion: Geschoss/Kugel Tempo ×2, durchdringt alle, ×0,75; Strahl volle
Reichweite, durchdringt alle, ×0,8 · Stapel: 3.6 · Nutzlast: Splitter doppelt so schnell, Durchschlag 2 · Zielart
Geschick, roh ≤ 0,25. **Mischstoffe** (Faktor auf den Treffer): Wasser ×0,6 · Plasma ×1,0 bei Reichweite ×0,5 · Dampf
×0,7 · Kristall ×0,9; ihr Stapel wächst mit dem niedrigeren Elternstapel. Hitze der neuen Träger (V): Feld 4/s,
Aura 3,5/s, Leine wie Blase + halber Strahl.

### 8.4 Was nur ein Mensch beurteilen kann

- Ob „Streulicht" (trifft alles, fast kein Schaden) als erste Lichtwaffe reizvoll oder enttäuschend ist.
- Ob die Ablehnung „gib ihm erst eine Form" als Hinweis oder als Hürde ankommt – und ob Feuersturm/Thermallanze fehlen.
- Ob vier Mischstoffe und sechs Zustände im Bild auseinanderzuhalten sind (Farben gegen Gegner- und Drop-Farben).
- Ob Rückstoß (Wasserwerfer) und Bugglut (Rammen) Spaß machen oder das Spiel aushebeln.
- Ob das Klima einer Mission als Anreiz zum Umrüsten oder als Zwang empfunden wird.
- Ob die Energieleine am Handy steuerbar ist.
- Ob die Mustertafel (W-8) die Entdeckerfreude stützt oder vorwegnimmt.
- Namen: Streulicht, Schwall, Bugglut, Kugelblitz, Bombarde, Jagdrudel, Prägungen.

---

## 9. Aufgaben für Umsetzer

Eingereiht in `WAFFEN.md` 8: **W1 → C1 → W2 → W3 → C2 → C3 → C4 → C5 → W6 → C6.** C2 und C3 sind der Inhalt von W4, C3
enthält W5. Für alle: `powershell -ExecutionPolicy Bypass -File tools\pruefen.ps1`, `?selftest=1` ohne Fehler, Werte nur
in `js/data/*`, geänderte Sollwerte in `tools\soll.txt` nachziehen und nennen. Zielstruktur nach `ARCHITEKTUR.md` 2.2; wo
die Engine noch in `js/game/core.js` liegt, gilt die entsprechende Stelle dort.

### C1 – Bausteine, Arten, Fläche/Richtung, Umwandlung (ohne Zustände)

- **Ziel:** Abschnitte 2, 3.1, 3.4, 3.8, 7 als Daten. Neue Bausteine `strahl` und `licht`; Träger **Feld**; Pistole entfällt.
- **Dateien:** `js/data/weapons.js` (`art`, neue Einträge, `SP.PLAN.traeger`/`bann` mit „außer mit Formgeber"/`ersatz` E1–E5,
  `BASE_ORDER`, Namen aus 7, `unlock`/`price`), `js/model/plan.js` (`combine` liefert `why` aus 3.8; `extract` nimmt
  Richtwirkungen mit), `js/model/save.js` (`fresh()`: Energieblase im ersten Platz; `normalize` wendet `ersatz` an),
  `js/model/stats.js`, `js/game/combat.js` (Feld: alle Gegner im Bild, Takt 0,25 s; Licht in Kugel/Strahl/Hagel mit
  vorhandenen Feldern Tempo/Durchschlag), `js/gfx/shots.js` (Feld als Schimmer, Kachelformen im Icon).
- **Abgrenzung:** kein Eis, kein Blitz, keine Zustände, keine Leine, kein Marker.
- **Abnahme:** Selbsttest: (1) jede der 130 alten Kennungen auf Stufe 1 und 10 → gültiger Bauplan, Stapelsumme ≥ vorher;
  `pistole:3` → `blase:3`; `feuersturm:2` → `brandhagel:2`; `photon:1` enthält kein `strahl`. (2) `streu`+`licht`,
  `gewehr`+`flamme`, `drohne`+`licht`, `welle`+`flamme` abgelehnt mit dem Text aus 3.8; `streu`+`photon` erlaubt.
  (3) `extract(photonenfaecher, 'blase')` liefert Streulicht, Energieblase **und** Streulauf einzeln. (4) Neuer Stand:
  Platz 0 = `blase:1`. (5) Streulicht 1: 1,5/s je Gegner ±5 %. Zeitraffer Mission 1 nur mit der Startwaffe gewonnen,
  höchstens 15 s über dem bisherigen Pistolenlauf. Standbilder `?test=1&mods=licht`, `…mods=laser,photon`.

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

- **Ziel:** 3.2 (Wasser, Plasma, Kristall, Dampf über Stapelverhältnis), übrige Zeilen der Haupttafel, 3.5 Marker,
  Spalte „geladen" aus 3.3, 3.7 (roher Stoff als Nutzlast), Meisterrezepte und Sondernamen aus 6.2 und 7.
- **Dateien:** `js/data/weapons.js` (`SP.PLAN.misch` mit Verhältnis, `nutz`, `TRAITS.names`, `SP.REZEPTE.meister`/`ohne`),
  `js/model/plan.js`, `js/game/combat.js` (Rückstoß, Wolken/Zonen mit Obergrenze 6, Abprallen, Brechung, Leine,
  Entladungsformen), `js/game/terrain.js` (Abprallwinkel), `js/gfx/shots.js`, `js/gfx/fx.js`.
- **Abgrenzung:** Superwaffen-Formeln und Ausbaustufen bleiben W6.
- **Abnahme:** Selbsttest: `flamme`+`eis` → Schadensart wasser; `flamme2_eis` → dampf; `flamme_eis2` → wasser; vier Stoffe
  abgelehnt; Marker-Banne; Abpraller-Schaden 100/75/56 %; markersuchendes Geschoss lenkt ohne Markierung nicht; nie mehr
  als 6 Wolken. Zeitraffer Testgelände 60 s mit fünf Dampfkugeln Stufe 5: Bildzeit im Bericht. Standbilder: Wasserwerfer
  schiebt einen Kamikaze; Prismenstrahl hinter dem ersten Ziel; Energieleine beim Seitwärtsflug; Blendblitz.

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

### C5 – Entdeckhilfen und Händlerstaffel (Ergänzung zu W2)

- **Ziel:** Abschnitt 6: Ergebnisfarbe in der „?"-Vorschau, Hinweistexte, Spuren, Mustertafel (falls W-8 bestätigt),
  Händlerstaffeln, Entdeckerlohn.
- **Dateien:** `js/data/weapons.js` (`SP.REZEPTE.staffel`, `lohn`, Hinweistexte), `js/model/save.js` (Feld `spuren`),
  `js/model/inventory.js` (`rollOffer` beachtet Staffel und Streichliste), `js/model/actions.js` (Lohn beim ersten
  Herstellen), `js/game/combat.js` (meldet erste Reaktion als Ereignis), `js/ui/workshop.js`, `css/style.css`.
- **Abnahme:** Selbsttest: Angebot vor Mission 3 enthält keinen Mischstoff; Streichliste nie im Angebot; erste Reaktion
  „dampf" legt genau eine Spur an; Lohn wird je Rezept einmal gezahlt. Standbilder 520×900: Werkbank mit Ablehnung
  Streulauf + Streulicht; „?" in Blau bei Flammenwerfer + Eis; Mustertafel mit drei entdeckten Zellen.

### C6 – Nachmessung und Soll-Zustand

- **Ziel:** Auftrag an Balancing (Startwaffe mit Pistolenprofil, rohe Stoffe ≤ 0,25 je Ziel, Mischfaktoren, Hitze der
  neuen Träger, Drop-Lenkung bei 13 Bausteinen, Kosten „breit oder hoch") und an den Anforderungs-Agenten
  (`SPIELDEFINITION.md` 4 und 8, `GEGNER.md` um 5.4/5.5).
- **Abnahme:** `BALANCE.md` enthält die Tabelle der 36 Kernwaffen (DPS Einzelziel/Schwarm, Hitze); Kampagnenmessung zeigt
  für jede Mission Siege mit einer „falschen" und einer „richtigen" Bewaffnung, Unterschied der Flugdauer höchstens 20 %.
