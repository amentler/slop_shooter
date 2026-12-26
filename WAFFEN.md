# Waffen – wie sie sich verhalten

Stand: 26.12.2026, gebaut. Welche Bausteine es gibt und was aus ihnen wird, steht in `CRAFTING.md`; hier steht, wie Kerne, Elemente und Zusätze im Flug wirken. Messwerte: `BALANCE.md` 31 und 38.
Der frühere Entwurf (Bauplan, Vererbung, Verbote, Aufgaben BAU-0 bis BAU-6) ist mit dem neuen Aufbau gegenstandslos und entfernt; er steht in der Versionsgeschichte. Die Abschnittsnummern 2.6.1 und 5.6 sind
geblieben, weil andere Dokumente darauf verweisen.

- **Leitsatz:** Jeder Zusatz wirkt immer gleich, und keine Waffe kann etwas, dessen Baustein sie nicht enthält.
- **Schilde:** Regeln `js/model/schild.js` (`SP.SCHILD`, `SP.schildArt`), Ablauf `js/game/schild.js`, Bild `js/gfx/schild.js`. „Durchdringt Schilde“ (`dring`) und „Schildbrecher“ (`brech`) folgen
  allein aus Kern, Element und Zusätzen. Übungsziel „Panzer mit Schild“ im Schießstand.

---

## 0. Gebauter Stand

**Aus Bausteinen wird ein Profil** (`profil` in `js/model/catalog.js`): Grundlage ist die feste Waffe aus Kern und Element. Jeder Zusatz multipliziert Schaden und Hitze je Sekunde und ändert die Gestalt nach
`SP.FORMER`, je nach Geschossart (Schuss, Strahl, Flamme, Front). Schaden und Hitze des einzelnen Schusses folgen erst am Ende aus Schussfolge und Zahl.

- **Rapid Fire:** Schüsse fliegen 2,4-mal so oft, kleiner und schneller. Aus einem Strahl werden einzelne Pulse aus **einem** Rohr. Kälte und Festhalten je Treffer sinken auf 40 %, weil es viel mehr
  Treffer sind. Mit Sniper auf einem Strahl feuert die Railgun entsprechend öfter; Wellen kommen doppelt so oft.
- **Sniper zielt, lenkt nicht** (`SP.AIM`): Beim Abfeuern dreht der Schuss auf den nächsten Gegner im Bild, höchstens 640 Einheiten weit und 50° beiderseits der Platzrichtung, und hält bei Geschossen vor.
  Danach fliegt er gerade. Der Co-Pilot zielt genauso, nur rundum und ohne Grenze.
- **Railgun** (jeder Strahl mit Sniper, `w.rail`, `SP.RAIL`): Einzelschüsse statt Dauerstrahl, 0,7 je Sekunde bei gleichem Schaden je Sekunde. Der Schuss trifft im selben Augenblick alles auf der Bahn einmal
  und voll, bis zum Bildrand oder Gelände. Sichtbar bleibt 1,7 s eine zerfasernde Spur ohne Wirkung, höchstens 14 zugleich. Mit Weaver schwankt die Bahn nur so weit, dass sie ihr Ziel noch trifft.
- **Scattergun:** Fächer nach 2.6.1; bei Fronten Wellen nebeneinander. Strahlen fächern in ebenso viele Strahlen.
- **Seeker Drones:** Geschosse lenken, Strahlen, Flammen und Wellen drehen sich zum nächsten Gegner.
- **Cannon** (`SP.FORMER.lader`): Die Waffe lädt und feuert von Hand. Schuss: ein großer, mit Rapid Fire zwölf kurz nacheinander, mit Scattergun ein Ring rundum (`w.wende`, knickt nach 0,26 s einmal zum
  nächsten Gegner ein), mit beiden zwei Ringe. Strahl: ein breiter Stoß von einer Sekunde. Flamme: acht große Stöße, mit Rapid Fire vierzehn. Front: bildschirmbreit, mit Rapid Fire vier Wellen
  hintereinander. Ausbaustufen ab Waffenstufe 4 und 7.
- **Miniaturizer:** kleiner, schwächer, viel kühler; Durchschlag halbiert, Fronten schmaler und kürzer.
- **Cluster Bombs** (`SP.BOMBEN`, `js/game/bomben.js`, `js/gfx/bomben.js`): Jede Fire Rocket mit Scattergun zerspringt beim Einschlag genau einmal und wirft vier kleine Bomben aus, die 0,3 bis 0,5 s fliegen und
  selbst explodieren (14 % des Treffers, mindestens 26 px Radius). Höchstens 36 zugleich.
- **Rubber** (`SP.GUMMI`, `js/game/gummi.js`): Geschosse prallen vom seitlichen und oberen Rand, von Gelände und Gegnern ab, nach unten hinaus sind sie weg. Vom Gegner geht es zum nächsten in 260 Einheiten.
  Je Abprall bleiben 75 % Schaden, derselbe Gegner bekommt vom selben Schuss nur noch 30 %. Alle drei Waffenstufen einer mehr, Deckel 5 (Strahl 3, Front 2). Strahlen und Railgun knicken ab, Fronten
  kehren ohne Rückstoß um.
- **Stoßwelle** (Form `front`, `SP.STOSS`, `js/game/fronts.js`, `js/gfx/fronts.js`): Eine Bogenfront läuft von der Mündung aus, trifft jeden Gegner auf ihrem Weg einmal, am Rand der Reichweite (270 von rund 700)
  noch mit 60 %, und wirft kleine Gegner zurück. Gelände hält sie auf, ein geschlossener Schild bricht sie. Der n-te weitere Getroffene bekommt 1 / (1 + `zehrt` · n) des Schadens. Höchstens fünf Wellen
  je Salve, mehr fliegen als Bündel. Fronten zählen als Projektile (Farbregel).
- **Taschenlampe:** Die Flashlight macht kaum Schaden und blendet 1,3 s (Bosse nicht). Im Schleichflug scheint sie dauernd, ohne zu schießen: kein Lärm, keine Hitze, kein Schaden (`sys.leuchtet`).
- **Beute der Bosse** (`js/data/signatur.js`, `einzel: true`): von Hand gebaut, gilt von Anfang an als fertig und behält ihr Verhalten; einen Ring beim Einschlag (`m.ring`) hat nur sie. Sie lässt sich weder
  weiter kombinieren noch zerlegen, nur gleich mit gleich ergibt die nächste Stufe. Verkaufsabschlag: `SP.SIG.verkauf`.
- **Einzelwerte** (`SP.EIGENHEIT`) haben nur die beiden Startwaffen und die Cluster Bombs. `start` hebt die Startwaffen auf Stufe 1 an und läuft bis Stufe 10 aus.
- **Alte Spielstände** (`js/model/altwaffen.js`): Jede frühere Kennung geht beim Laden einmal auf die nächstliegende neue Waffe über, Stufen, Upgrades und Rezepte bleiben. Waffen mit zwei Elementen behalten
  das passendere, lose Bausteine bleiben Bausteine. Wer danach gar keine Waffe hätte, bekommt die Startausrüstung.
- Projektile sind nie gelb, golden, rot oder magenta, auch nicht in Kern und Spur (Münzen und Gegnerschüsse); `SP.PROJEKTIL` und `SP.shotColor` setzen
  das für alle Waffen durch, Strahlen und Flammen sind frei. Laser mit Zusätzen bleiben an der Farbe ihrer Grundwaffe kenntlich (`SP.STOFF.laser`).
- Suche + Welle: Die Zielsuche lenkt die Mittellinie, die Welle liegt mit doppeltem Ausschlag darüber (`SP.FORMER.such`) und läuft vor dem Ziel zusammen.
- Gegner mit Stoßwelle (`sys.eFront`, `S.efronts`): Panzer in Mission 3, Bollwerk in Mission 5, Erebos als dritte Nova im letzten Abschnitt. Der Bogen zeigt
  gut eine halbe Sekunde lang (0,6 s) genau die Fläche, die getroffen wird; ein Treffer je Welle.
- **Wachstum mit der Stufe** (`SP.WUCHS`), neben dem Schaden; das Waffenblatt nennt es vor dem Aufwerten („Nächste Stufe: +1 Sprung“, `SP.levelGain`). Leitlinie: Hohe Stufen
  dürfen übertrieben sein, gedeckelt wird das Gezeichnete, nicht die Wirkung. Mehr Wirkung gegen Gruppen, nicht mehr Schaden am einzelnen Ziel. Gegner bleiben unverändert.
  - Reichweite: Flammen auf Stufe 10 +80 %, Stoßwellen +40 %, gleichmäßig je Stufe, zusammen höchstens 540 Einheiten. Aufladende: der größere Wert aus Stufe und Ausbaustufe.
  - Feuerzungen (`SP.FLAMME`): Jede Flammenwaffe wirft sechs Reihen je Sekunde aus ein bis sieben großen, gestreckten Zungen; ihre Zahl folgt aus Öffnung mal Reichweite. Schaden und
    Hitze je Sekunde sind gleichmäßig darauf verteilt, der Balken „Tempo“ zeigt weiter die Salvenfolge (`w.folge`). Auf Stufe 10 ist auch der einfache Flammenwerfer eine breite Wand.
  - Blitzkette: Stufe 10 macht 8 Sprünge (9 bei zwei Sprüngen auf Stufe 1), jeder Gegner höchstens einmal. Erster Sprung 60 % des Treffers, danach je Sprung × 0,82, der neunte
    rund 12 %. Lähmen springt nicht mit. Die Bögen erscheinen nacheinander, höchstens 40 zugleich.
  - Rückstoß (`SP.STOSS.stoss`): kleine Gegner 80 px weg vom Ursprung der Welle, je Stufe 9 % mehr, Schockwellen das 1,4- bis 1,8-Fache, Ringwellen 60 %; mittlere und Elite die
    Hälfte, große ein Ruck, Bosse zucken nur im Bild. Jeder Stoß macht den nächsten schwächer. Wer gegen Wand oder Nachbarn kracht, nimmt 30 % des Treffers. Schockwellen löschen kleine Gegnergeschosse.
- **Wild ab Stufe 7** (`SP.WILD`, `js/model/wild.js`, `js/game/wild.js`), bis Stufe 10 stärker, im Waffenblatt schon ab Stufe 1 angekündigt. Hängt am fertigen Profil, also hat es jede
  Waffe mit der Eigenschaft; nur Spielerwaffen. Gilt für Geschosse und Blasen, Eis und Aufladen für alle Formen, Explosion auch für Stoßwellen.
  - Durchschlag: das Geschoss wächst je Gegner, bis auf das 2,6-Fache. Explosion: Tote explodieren weiter, 1, 2, 2, 3 Glieder auf Stufe 7 bis 10. Eis: Gefrorene zerspringen und
    kühlen Nachbarn, auf Stufe 10 frieren sie sofort ein. Streuung: Schüsse zersplittern beim ersten Einschlag einmal, ab Stufe 9 die Splitter noch einmal.
  - Zielsuche: ohne Ziel kreisen bis zu 14 Geschosse je Waffe ums Schiff und stürzen gemeinsam auf ein Ziel. Pendeln: kehrt oben um und schwingt breit zurück (60 % Schaden).
    Aufladen: 0,12 bis 0,18 s Sog in einem Kreis von 70 bis 95 px um den vordersten Gegner auf der Schusslinie, der die Gruppe sammelt; die Zeit geht von der nächsten Ladung ab.
  - Folgeknalle je Waffe: 12 auf Vorrat, 4 je Sekunde kommen nach. Gezeichnet giftgrün, von Gegner zu Gegner versetzt; Eisbruch türkis mit Scherben und gezacktem Ring.
  - Deckel: 24 wartende Folgeknalle (3 je Zehntelsekunde gezeichnet), 45 Splitter, 36 Rückkehrer. Bosse bekommen von Folgeknallen und Rückkehrern ein Viertel, insgesamt höchstens +10 %.
- **Stoffe im Feld** (`SP.STOFF`, `js/model/stoffe.js`, `js/game/stoffe.js`, `js/gfx/stoffe.js`): Was Feuer, Eis, Elektro oder Licht enthält, lässt beim Treffer etwas zurück, in jeder Form und jeder
  Verbindung. Das Waffenblatt nennt es (`H.stoffListe`).
  - Feuer: ein Brandfleck, 2,4 s, brennt jeden darin mit 22 % des Schadens je Sekunde der Waffe und sinkt langsam. Flecken einer Waffe stapeln sich nicht, neue Treffer frischen auf.
  - Eis: ein Kristall, der nach 1,3 s oder bei Berührung in sechs kühlende Splitter zerspringt; wer schon in ihm steckt, bekommt keinen ab.
  - Elektro: ein Draht vom Getroffenen zum nächsten Nachbarn in 190 px, 1,6 s, trifft jeden, der ihn berührt. Er folgt beiden Enden und reißt ab 300 px.
  - Licht: hinter dem Ziel brechen drei Strahlen auseinander, treffen, was dort fliegt, und blenden 0,7 s (Bosse nicht).
  - Der Schaden ist ein Anteil des Schadens je Sekunde, nicht des Treffers, und kommt aus einem Vorrat je Waffe: Schnellfeuer hat davon nicht mehr als ein schwerer Schuss. Bosse und
    Wächter bekommen die Hälfte. Obergrenzen über alle Waffen: 10 Flecken, 8 Kristalle, 10 Drähte, 6 Prismen, je Waffe höchstens drei (Licht zwei). Alles liegt im Bild unter den Gegnern,
    also auch unter Gegnerschüssen und Ansagen.
  - Farbe: Jede erzeugte Waffe mit einem Stoff nimmt aus dessen drei Tönen (`SP.STOFF.farbe`) den, der sich von ihren Zutaten und Geschwistern am meisten abhebt.
    Dazu die Spur: Glut, kalter Dunst mit Kristallen, gezackter Funke, drei Farbstreifen.
- **Waffenprüfung** (`tools/waffen.ps1`): schießt mit allen Waffen und meldet neue Doppelgänger, Waffen unter ihrer Zutat und grobe Ausreißer. Nach jeder Änderung an
  `js/data/weapons.js` oder `js/model/catalog.js` laufen lassen; Bekanntes steht in `tools/waffen/bekannt.txt` und soll nur weniger werden.
- **Suchstrahl** (`SP.SCHWENK`): Ein Dauerstrahl, der selbst zielt, bleibt an seinem Ziel, bis es fällt, und schwenkt dann in 0,13 s zum nächsten. Unterwegs trifft er, was er
  überstreicht; die Zeit ohne Treffer holt er am neuen Ziel nach, der Schaden je Sekunde bleibt gleich.
- Je Salve fliegen höchstens `SP.SALVE.draw` Geschosse oder Strahlen; ein Bündel (`b.n`) steht für mehrere Schüsse. Rundum-Salven behalten die Zahl
  von Stufe 1. Nahe Explosionen derselben Waffe werden als eine gezeichnet.
- Eigenschaften: Daten `js/data/traits.js`, Auskunft `js/model/traits.js` (`SP.traitsOf`, `SP.traitDiff`, `SP.twins`), Anzeige
  `js/ui/traits.js`. Gebaut sind 20 Eigenschaften, darunter „Abprallen“, „Lähmen“, „Dauerstrahl“, „Druckwelle“ und „Blenden“; die Schwellen stehen dort.

---

## 2. Scattergun

#### 2.6.1 Streulauf: jede Stufe zwei Schüsse mehr, ohne Ende

Vorgabe: Gleich + gleich bringt mit **jeder** Stufe zwei Schüsse mehr. Es gibt keinen Deckel.

| Regel | Festlegung |
|---|---|
| Schüsse x | **1 + 2 × Stufe** für jede Waffe, in der ein Streulauf steckt, auch bei Strahlen (Photon Rocket 1 → Scatter Photon Rocket 3; auf Stufe 4 neun). |
| Hitze | x Schüsse = **x-fache Hitze je Salve**, ohne Ausnahme für Zusatzschüsse |
| Salvenfolge | × x^−0,65 gegenüber derselben Waffe mit einem Schuss, nie unter 0,5 Salven je s (Strahlen: Trefferfolge, ohne Untergrenze). Hitze je Sekunde wächst dadurch nur mit x^0,35. Ohne diese Bremse käme Stufe 10 auf das Siebenfache der Hitze von Stufe 1 und wäre auf keinem Schiff zu kühlen. |
| Schaden | Dauerschaden wie bei jeder Waffe ×1,2 je Stufe. Der einzelne Schuss wird dabei **nie schwächer**. |
| Aufladend | Schüsse nach derselben Formel; der Faktor der Ausbaustufe auf die Geschosszahl entfällt dort. |
| Fächer | wird mit x breiter, höchstens 1,1 rad; mehr Schüsse machen ihn danach dichter |

| Streulauf, Stufe | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Schüsse | 3 | 5 | 7 | 9 | 11 | 13 | 15 | 17 | 19 | 21 |
| Salvenfolge | 1 | 0,72 | 0,58 | 0,49 | 0,43 | 0,39 | 0,35 | 0,32 | 0,30 | 0,28 |
| Schaden je Schuss | 1 | 1,00 | 1,07 | 1,18 | 1,32 | 1,49 | 1,70 | 1,95 | 2,25 | 2,61 |
| Hitze je s | 1 | 1,20 | 1,35 | 1,47 | 1,58 | 1,67 | 1,76 | 1,84 | 1,91 | 1,98 |

**Flüssig am Handy:** Eine Salve besteht aus höchstens **9 Objekten**. Darüber fliegen Schüsse in Bündeln zu zweit und zu dritt: ein
Objekt, eine Trefferprüfung, Schaden × Zahl, aber ein vorab gezeichnetes Bild, in dem jeder Schuss einzeln zu sehen ist. Bündel
entstehen von der Mitte nach außen und immer symmetrisch (Stufe 5: 11 Schüsse = 7 einzelne und 2 Paare). Explosion, Splitter und Krit
gelten je Bündel. Bei niedriger Grafikstufe oder mehr als 260 eigenen Geschossen sind es 5 Objekte mit bis zu 5 Schüssen; am
Schaden ändert sich nichts. Strahlen zeichnen höchstens 5 entsprechend breitere Linien.

---

## 5. Waffen der Gegner

### 5.6 Waffen der Gegner

Vorgabe: Gegner benutzen Waffen, die auch der Spieler benutzen kann, und lassen genau diese fallen – in derselben oder einer niedrigeren
Stufe. Welcher Gegner was trägt und wie er kämpft, steht in `GEGNER.md` und beim Leveldesign; hier steht, was der **Katalog** liefert.

| Was | Funktion oder Feld | Festlegung |
|---|---|---|
| Darf ein Gegner sie tragen? | `SP.gegnerTauglich(id)` | jede Waffe mit Kern, auch mit Cannon; lose Bausteine nie |
| Was trägt er? | `SP.gegnerWaffe(mission, rolle)` → Schlüssel | nur aus freigeschalteten Bausteinen. Träger der Waffe: Grundwaffe, ab Mission 3 auch Zweier. Zwischengegner: Zweier, ab Mission 5 Dreier. Bosse: zwei bis drei feste Waffen aus den Missionsdaten, darunter ein Zweier oder Dreier. Stufe = oberes Ende der Drop-Tabelle der Missionen, Boss +1, höchstens 10 |
| Wie schießt sie? | `SP.gegnerProfil(key, mission)` | aus demselben Profil: Gestalt, Farbe, Schussbild und Eigenschaften gleich, damit man sie wiedererkennt. **Schaden nicht aus der Waffe**, sondern aus dem Gegnerwert (`dmgMul`); die Waffe verteilt ihn nur auf ihre Schüsse. Die Stufe ändert Aussehen und Stärken, nicht den Schaden |
| Grenzen, damit man ausweichen kann | `SP.EIGEN.gegner` | Geschosstempo × 0,45, höchstens 1,3 × normaler Gegnerschuss; Zielsuche höchstens ●, endet nach 1,5 s; Selbstzielen nur beim Abfeuern; Streulauf höchstens 7 Schüsse mit Lücke von Schiffsbreite; Strahl, Kegel und Aufladung mit 0,6 s Ankündigung; Durchschlag und Kettenblitz wirkungslos, solange nur ein Ziel da ist |
| Zustände am Spieler | ebenda | Brand 2 s, Kälte −20 % Tempo 1,5 s, nie Einfrieren; Blenden, Nässe und Schmelzen wirken nicht |
| Was fällt? | `SP.gegnerDrop(key, mission)` → Schlüssel | **dieselbe Waffe**, Stufe aus dem Band der Mission, nie über der getragenen, nie Stufe 10. Keine Umwandlung in Grundwaffen, keine Upgrades |
| Woran erkennt man es vorher? | `SP.gegnerZeichen(key)` | Mündung und Leuchtfarbe der Waffe am Rumpf, Symbol im Boss-Balken; dasselbe Icon hat der Drop |

- **Wie sicher:** Träger, Zwischengegner und Bosse lassen immer eine Waffe fallen; Bosse alle, die sie tragen. Beispiel aus der Vorgabe:
  Wer Laser 3 trägt, lässt Laser 3, 2 oder 1 fallen, je nach Band der Mission.
- **Menge:** Diese Drops zählen zu den 8–10 je Sieg. Richtwert je Mission: 2–3 Träger, ein bis zwei Zwischengegner, ein Boss mit zwei Waffen;
  der Rest sind freie Drops. Alle übrigen Gegner behalten ihre einfachen Schüsse und lassen wie bisher Credits oder kleine Upgrades fallen.
- **Signaturwaffen:** Jeder Boss trägt dazu eine eigene, von Hand gebaute Waffe (`SP.SIGNATUR`, `GEGNER.md` 8.2); sie fällt beim ersten
  Sieg sicher, danach mit 25 % Wahrscheinlichkeit. Der Händler bietet nie ein Rezept an, das ein Gegner trägt (`SP.nurBeute`).
- **Rezept inklusive:** Eine gefundene Waffe macht ihr Rezept bekannt (Besitz = bekannt).
- **Nur Zugelassenes:** Die Auswahl läuft über `SP.combine`; ein Gegner trägt nie etwas, das der Spieler nicht bauen könnte, auch bei den Signaturwaffen.
- Energy Orb ohne Element mit Rapid Fire, Weaver oder Seeker Drones feuert ein Gegner als kleine Geschosse, nicht als Kugeln (`js/game/enemy-weapons.js`).
