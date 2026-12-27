# Kampagne: elf Missionen, sechs davon Ausbau, fünf Konzept

Stand 27.12.2026. Gebaut und **eingeschaltet** sind alle elf Missionen (`SP.KAMPAGNE.aktiv: 2` in `js/data/kampagne.js`); Zahlen in Abschnitt 4 sind Ziele, gemessen wird mit `?m=k2` (`tools/balance/kampagne2.js`). Vorgabe im Wortlaut: `SPIELDEFINITION.md`, Abschnitt 4. Alles hier ist [V].
**Grundsatz:** Die Stärke steckt in einer **Stufe von 1 bis 10**, nicht mehr in der Missionsnummer. Mission 1 bis 9 haben die Stufe ihrer Nummer. Bei den letzten beiden gehört die Beute zum Platz und die Stärke der Gegner zur Mission (`stufe` und `kampf`, `js/data/stufen.js`): Herzwerk Beute 9, Gegner 10; Echo Beute 10, Gegner 9. Jede Stufe behält die erwartete Kampfkraft der heutigen Mission mit dieser Nummer. So bleibt das Austarierte brauchbar, und eine Mission mehr verschiebt keine Tabelle.

## 1. Reihenfolge

| Nr. | Mission | Art | Welt | Boss | Prägende Mechanik | Man lernt | Man bekommt | Dauer |
|---|---|---|---|---|---|---|---|---|
| 1 | Trümmerfeld | Ausbau 1 | Ringfriedhof | Goliath | **Treibstofftanks** sprengen | ausweichen, im richtigen Moment schießen | Schmiedeschlag, Geld fürs zweite Schiff | 1:45 |
| 2 | Ionen-Nebel | Ausbau 2 | Gewitterdom | Hydra | **Verfolger von hinten** | den Rücken im Blick behalten | Hydrabiss, Waffen bis Stufe 2 | 2:30 |
| 3 | Schlafende Riesen | Konzept | neu, dunkel | die Alte (kein Kampf) | **Schleichen** mit Licht, ohne Schuss | die Ausrüstung kann die Lösung sein | Begleiter Glimmer, Endlosmodus, mittlere Schiffe | 1:45 |
| 4 | Zitadelle | Ausbau 3 | Rostland | Leviathan | **enger Gang mit Schließtoren** | vorziehen oder warten | Tiefenecho, Waffen bis Stufe 4 | 3:00 |
| 5 | Leihflug „Fünf Schuss“ | Konzept | Schwefelschlucht | Fenris | **fremdes Flugzeug**, fünf Aufladewaffen | zielen, Zeitpunkt wählen | eine der fünf Waffen, Fenrisrudel | 2:30 |
| 6 | Minengürtel | Ausbau 4 | Geknackter Planet | Arachne | **Mauer** durchschießen | Bresche wählen, Mauer als Deckung | Spinnennetz, Waffen bis Stufe 6 | 3:30 |
| 7 | Kernschmelze | Konzept | Dämmerungsgrenze | Janus | **Labyrinth, in dem jeder eigene Schuss den Reaktor aufheizt** | nur das Wichtige abschießen, dem Rest ausweichen | Zwillingsgestirn, Waffenkühler Stufe 4 | 4:00 |
| 8 | Schlund | Ausbau 5 | Das Loch | Erebos | **Schilde** brechen | Waffen nach Eigenschaft wählen | Schwarze Sonne, Waffen bis Stufe 8, Geld für die Aegis | 4:30 |
| 9 | Spiegelbild | Konzept | Polarlichtsee | Narziss | **Duell gegen das eigene Schiff** | die eigene Ausrüstung von der anderen Seite sehen | Kaleidoskop, ein Wingman in Gestalt des eigenen Schiffs | 3:30 |
| 10 | Herzwerk | Ausbau 6 | Weltenuhr | Kronos | **alles im Takt** | alles Gelernte zusammen | Stundenschlag, Waffen bis Stufe 8 | 5:00 |
| 11 | Echo | Konzept | Im Leib | Matriarchin | **mit den eigenen früheren Durchgängen zusammenarbeiten** | den eigenen Flug planen | Glutbrut, ein zweites Exemplar der eigenen Hauptwaffe, Waffen bis Stufe 10, Rückblick | 3:30 |

Zusammen 35,5 Minuten Flug ohne Niederlage. Mission 7, 9 und 11 folgen den Urteilen des Auftraggebers vom 24.12.2026 (`SPIELDEFINITION.md`, Abschnitt 4). Überzeugt ein Konzept als Probe nicht, rückt auf seinen Platz ein vorhandener Zusatzeinsatz (Abschnitt 3). Seit dem 27.12.2026 ist Echo das Finale und das Herzwerk Mission 10 (vorher andersherum): So hat es der Auftraggeber nach dem Spielen entschieden, Echo war für ihn das bessere letzte Level. Gegen sich selbst (9), alles Gelernte zusammen (10), am Ende mit sich selbst (11).

## 2. Die Missionen

**1 Trümmerfeld.** Alle Gegner außer den Kamikaze schießen. Die erste gefundene Waffe schießt immer allein und ist keine Startwaffe. Angeschossene Tanks blinken 0,6 s und reißen dann Gegner im Umkreis mit. *Boss:* Goliath hängt sich Tanks an die Türme. Vier Sekunden lang kann man sie dort abschießen, das schadet ihm deutlich und legt den Turm lahm; sonst lässt er sie auf den Spieler fallen.

**2 Ionen-Nebel.** Beide Etappen haben etwa gleich dichtes Feuer, die erste etwas weniger (84 %). Gegner überholen auf vorher markierten Bahnen, erst einzeln, dann als Staffel. *Boss:* Ein Kopf der Hydra beißt auf einer solchen Bahn von unten zu und ist danach ungeschützt.

**3 Schlafende Riesen.** Entwurf in `SONDEREINSAETZE.md` 1. Es ist finster: Licht zeigt nur einen Ausschnitt um das Schiff. Kolosse tun nichts, solange man nicht schießt, nicht rempelt und dicht neben ihnen langsam fliegt; Durchballern ist sehr schwer. Ein Vorspann zeigt es: Ein fremder Jäger fliegt feuernd hinein und wird zerrissen. Danach startet man mit ausgeschalteten Waffen, und unterwegs sind Mauern aus Fels zu umfliegen. Nach drei Niederlagen öffnet sich Mission 4 trotzdem, damit niemand am Rätsel hängen bleibt.

**4 Zitadelle.** Erst Schließtore ohne zweiten Weg: Wer gleich losfliegt, kommt durch. Dann der Gang mit Schotten im festen Wechsel (`MECHANIKEN.md` 3.2). *Boss:* Leviathans Rippen schließen und öffnen sich wie Tore; durch die Lücke trifft man sein Herz.

**5 Leihflug.** Das eigene Schiff liegt im Dock. Man fliegt die unverkäufliche Morgenstern mit fünf vorhandenen Aufladewaffen: Donnerkeil, Sprengkopf und Schockwelle verlangen Zielen oder den richtigen Augenblick, Geschosshagel und Blitzwespen sind gutmütig. Als Probe im Prüfstand spielbar, dort gegen Leviathan. *Boss* in der Kampagne ist Fenris, weil Leviathan unmittelbar davor kommt, hier als Kettenhund: ein Kriegsschiff an zwei Ketten. Angekettet wirft er sich nach vorn und wird zurückgerissen; mit einer Kette schwingt er durchs Feld und schlägt mit der losgerissenen zu; frei jagt er umher und schleift beide nach. Nach jedem Ruck hängt er kurz offen da, der Moment für den großen Schuss (GEGNER.md 8.2). „Der Schwarm“ und „Auf Armlänge“ bleiben freiwillige Sondereinsätze.

**6 Minengürtel.** Etappen Geröllfeld, Wall, Netz. Am Ende der zweiten Etappe jagt einen zum ersten Mal **Nyx**, der Rivale (`GEGNER.md` 8.7): Er flieht mit einem Rest Leben und lässt eine seiner Waffen fallen. Fünf Platten sperren das Feld; die mit den Rissen zerfällt notfalls von selbst, dicke verbergen Beute (`MECHANIKEN.md` 3.1). *Boss:* Arachne spinnt Mauern zwischen sich und das Schiff: Bresche schießen oder als Deckung stehen lassen.

**8 Schlund.** Erst einzelne Schildträger, dann Gruppen, dann ein Wächter mit Schild. Laser brechen Schilde, Railguns gehen hindurch, alles andere braucht länger. *Boss:* Erebos trägt die Korona (fertig auf `erebos-schild`), die in Phase 2 und 4 zurückkehrt. Vorbereitet ist Nyx als Endgegner an seiner Stelle, das Wiedersehen nach Mission 6: ein Schalter, `schlundBoss: 'nyx'` in `js/data/kampagne.js`. Voreingestellt bleibt Erebos, bis der Auftraggeber entscheidet; mit Nyx gäbe es die Schwarze Sonne nur noch im Endlosmodus.

**10 Herzwerk.** Bleibt weitgehend, wie es ist. In Etappe 2 kehren statt Spiegel und Sonnensturm Verfolger, Mauer und Schließtor wieder, jede auf den Schlag. *Boss:* Kronos schlägt im selben Takt.

### Mission 7: Kernschmelze

Man fliegt mitten durch ein riesiges, verwinkeltes Kraftwerk. Es füllt das ganze Feld, nichts darin fliegt: Alle Gegner sind Geschütze und stehen fest auf Wänden, Stegen und Rohren. Dies ist auch das gewünschte Labyrinth.

- **Regel.** Jeder eigene Schuss heizt den Reaktor kräftig auf, ob er trifft oder nicht. Alle Geschütze abzuschießen geht also nicht auf. Man sucht sich die wenigen aus, die es wert sind.
- **Zwei Arten von Geschützen.** **Raketenwerfer** schicken alle 2,5 s zwei zielsuchende Raketen, solange sie im Bild sind: Die muss man ausschalten. **Rohrgeschütze** schießen gerade Projektile auf fester, vorher sichtbarer Bahn: Ihnen weicht man aus. Sie halten doppelt so viel aus und lohnen den Schuss nicht. Auf vier Rohrgeschütze kommt etwa ein Werfer.
- **Raketen.** Werte des Spürers aus `MECHANIKEN.md` 3.3: höchstens vier zugleich, lenken 2,2 s, kommen nie von unten zurück. Man kann sie auch ohne Schuss an einer Wand zerschellen lassen.
- **Hitze.** Sie zählt nach dem Schaden, den ein Schuss anrichten könnte, nicht nach der Zahl der Geschosse. So heizen Schnellfeuer, Strahl und ein einzelner Kanonenschlag für dieselbe Wirkung gleich viel. Startwerte: Einen Werfer auszuschalten kostet rund 15 % des Balkens, ein Rohrgeschütz rund 30 %. Dauerfeuer füllt ihn in etwa 8 s, auch mit der stärksten Ausrüstung nie unter 5 s. Co-Pilot und Wingmen zählen mit.
- **Kühlen.** 0,5 s nach dem letzten Schuss sinkt der Balken, von voll auf leer in 12 s. Ein Treffer auf ein blaues Ventil nimmt sofort 25 % weg. Waffen mit Feuer heizen anderthalbmal so stark, Waffen mit Eis halb so stark; das rohe Eis allein richtet kaum Schaden an und kühlt mit jedem Schuss. Mit jeder Ausrüstung zu schaffen, mit Eis leichter.
- **Das Labyrinth.** Die Gänge springen von Seite zu Seite, man muss quer durchs Feld. Fünfmal gabelt sich der Weg. Blaue Rohre führen durch den kühlen Gang: länger, viele Rohrgeschütze, zwei Ventile. Rote führen durch den heißen: kürzer, mehr Beute, mehr Raketenwerfer, kein Ventil. Beide führen weiter; Sackgassen gibt es nicht.
- **Ablauf.** Etappe 1: Rohrgeschütze allein, denen man nur ausweicht, dann ein einzelner Werfer, dann beide gemischt, erste Gabelung. Etappe 2: enge Gänge mit Lücken im Feuer, vier Gabelungen, zwei Werfer zugleich, dann der Kern.
- **Boss.** Auch bei Janus heizt jeder Schuss. Er wendet dem Schiff angekündigt ein Gesicht zu. **Heiß:** Er ist unverwundbar, seine zwei Schulterwerfer schicken Raketen; ausschalten oder ausweichen. **Kalt:** Er schießt gerade Eisbahnen und ist verwundbar, und Treffer führen Wärme ab: Sie heizen gar nicht, Fehlschüsse schon. Man spart also in der heißen Hälfte und feuert in der kalten. In der letzten Phase ist der Reaktor ohnehin verloren: Der Balken verschwindet, beide Gesichter sind verwundbar, jetzt darf alles feuern.
- **Hochformat.** Ein Gang ist mindestens 130 von 400 breit. Werfer sind breite Kästen mit roter Klappe, die sich 0,8 s vor dem Start öffnet, Rohrgeschütze schmale Läufe mit feiner Bahnlinie: an der Form zu unterscheiden, nicht nur an der Farbe. Den Stand zeigen ein Balken oben, das Leuchten der Wände und ein lauter werdendes Brummen.
- **Bedienung.** Man startet mit schweigenden Waffen. Langer Druck auf einen Waffenknopf schaltet alle zugleich ein oder aus, ein kurzer wie immer nur diese eine. Selbstzielende Waffen nehmen Raketen und Werfer vor allem anderen und lassen Rohrgeschütze aus.
- **Fehler.** Ab 80 % warnt ein Alarm. Läuft der Balken voll, kostet eine Hitzewelle ein Viertel von Hülle und Schild, und er fällt auf die Hälfte. Allein daran stirbt man nicht. Eine Wandberührung kostet den üblichen kleinen Treffer.
- **Warum es Spaß macht.** Jeder Schuss ist eine Entscheidung. Man schlängelt sich durch Feuer, das man früher einfach weggeschossen hätte, und darf am Ende alles loslassen.

Vom Schleichflug unterscheidet sie sich klar: Dort ist gar nicht zu schießen die Lösung, hier zu entscheiden, worauf.

### Mission 9: Spiegelbild

- **Regel.** Der Gegner ist das eigene Schiff mit genau den Waffen, die man eingebaut hat. Wer mit allem anrückt, bekommt alles zurück. Wer wenig, aber Passendes mitnimmt, hat es leichter.
- **Ablauf.** Auf dem Weg tragen Ebenbilder je eine der eigenen Waffen, erst eines allein, dann immer zwei zugleich, zwischen Spiegelschollen; dazwischen drängen Wellen mit Druck nach. Danach das Duell. Narziss ist der Spiegel: Das Bild trägt von Anfang an alle eigenen Waffen. In Phase 1 lädt immer nur eine, in Phase 2 laden zwei zugleich, dazu kommt der Skill; in Phase 3 zerbricht das Bild, und er kämpft selbst.
- **Der Kniff.** Das Bild fliegt immer spiegelverkehrt zum eigenen Schiff. Man lenkt es also mit: Wer es gegen einen Eiszapfen führt, zerschlägt seinen Schild und hat einige Sekunden freie Bahn.
- **Gerecht mit jeder Ausrüstung.** Das Leben des Bildes richtet sich nach dem eigenen Dauerschaden, der Kampf dauert also immer etwa gleich lang. Seine Angriffe folgen den Regeln für Gegnerwaffen: angekündigt, höchstens fünf Geschosse je Salve, Schaden der Mission statt des eigenen.
- **Hochformat.** Das Bild steht oben, in der eigenen Form und den **eigenen Farben**; nur ein kalter Rand und ein Glanz sagen „Spiegel“. Beim Auftritt macht es jede Bewegung nach, ist unverwundbar und schießt nicht. Seine Waffen sitzen groß an ihren echten Plätzen. Lädt eine, steht neben dem Schiff ihr runder Knopf mit Symbol und Ziffer wie am eigenen Bildrand, darum ein Ladering; dann folgt ein Feuerstoß. Unter dem Bossbalken stehen alle seine Waffen, die ladende leuchtet („Your …“). Angriffe, die man nicht wiedererkennt (Splittersalven), gibt es vor Phase 3 nur, wenn jemand ohne Waffen kommt. Vor dem Start zeigt das Missionsblatt „Dein Gegner“ mit den eigenen Waffen.
- **Fehler** kosten Treffer wie sonst. Nach einer Niederlage ist die Werkstatt offen: Umbauen ist hier die eigentliche Antwort.
- **Warum es Spaß macht.** Man bekommt vorgeführt, was man gebaut hat, und überlistet sich selbst.

### Mission 11: Echo, das Finale

Im Leib eines riesigen Brutwesens, warm, dunkel und leuchtend. Es merkt sich jede Bewegung und spielt sie als Licht wieder ab. Im Spiegelbild kämpft man **gegen** eine Kopie seiner Ausrüstung; hier hilft einem, was man selbst gerade geflogen ist. Dort splittert am Ende Eis, hier öffnet sich etwas.

- **Regel.** Ein Abschnitt von 20 bis 25 s wird mehrmals geflogen. Jeder frühere Durchgang fliegt als Echo mit, auf demselben Weg und mit denselben Schüssen. Gegen Ende leuchten zwei oder drei **Nervenknoten** gleichzeitig auf. In jedem muss ein Schiff stehen, das eigene oder ein Echo. Dann öffnet sich der Weg.
- **Zeiten.** Die Knoten sind den ganzen Abschnitt über blass zu sehen, 3 s vorher füllt sich ihr Rand, dann sind sie 2,4 s offen; 1,5 s darin genügen. Zwei Knoten schafft deshalb auch das schnellste Schiff in einem Durchgang nicht allein. Gesammelte Zeit bleibt im Knoten stehen, über Durchgänge und Wiederholungen hinweg, bis zur nächsten Etappe; ein weißer Ring zeigt sie. Je Durchgang wird ein Knoten vergeben. Waffen helfen gegen die Gegner, an den Knoten zählt nur der Ort.
- **Gegner.** In jedem Durchgang kommen dieselben Gegner an denselben Stellen, dazu eine neue Gruppe. Was ein Echo trifft, ist wirklich getroffen. Im dritten Durchgang räumt man zu dritt ein Feld, das allein nicht zu schaffen wäre. Es passen Drohnen, Querläufer, Spalter und Brutschiffe.
- **Zurückspulen.** Zwischen zwei Durchgängen läuft das Bild 1,2 s rückwärts. Danach sind Schild und Energie voll und die Hitze weg, die Hülle bleibt, wie sie ist. Beute gibt es in jedem Durchgang, in einem wiederholten nicht noch einmal.
- **Ablauf.** Etappe 1: zwei Knoten, zwei Durchgänge zu 20 s, wenige Gegner. Etappe 2: drei Knoten, drei Durchgänge zu 24 s. Etappe 3: der Boss.
- **Boss.** Die Matriarchin ist geschlossen unverwundbar. Um sie stehen drei Knospen; ihr Kelch bleibt nur offen, solange alle drei besetzt sind. In Durchgang 1 und 2 (je 19 s) hält man eine Knospe und weicht ihren Samen aus. In Durchgang 3 geht der Kelch auf, und alle drei Schiffe feuern 12 s lang hinein. Fällt sie nicht, wiederholt sich nur der dritte. Mit passender Ausrüstung reichen ein oder zwei Öffnungen.
- **Schluss.** Keine Explosion: Der Leib wird hell, die Echos fliegen ins eigene Schiff und verschmelzen mit ihm. Aus zwei gleichen Waffen wird eine stärkere, dazu passt die Belohnung: ein zweites Exemplar der eigenen Hauptwaffe, höchstens Stufe 8, ohne Ausbau, nur beim ersten Sieg.
- **Hochformat.** Knoten sind 124 von 400 breit, liegen links, in der Mitte und rechts in den oberen zwei Dritteln und tragen die Nummer des Echos, das sie schon hält; der freie blinkt. Echos sind blass türkis, werden nicht getroffen und stoßen nirgends an. Einzige Erklärung: „Sei diesmal woanders.“
- **Fehler.** Wer keinen freien Knoten hält, fliegt nur diesen Durchgang neu, die Echos davor bleiben: rund 24 s. Eine Zerstörung kostet wie überall die Etappe.
- **Warum es Spaß macht.** Man baut sich seine eigene Staffel, der letzte Durchgang belohnt die ersten beiden, und der Plan war der eigene.
- **Für den Bau.** Aufgezeichnet werden 20-mal je Sekunde der Ort und dazu jedes Ein- und Ausschalten und Auslösen einer Waffe, kein Skill. Höchstens zwei Echos; ihre Geschosse werden halb so viele mit doppeltem Schaden. Als Probe zuerst Etappe 1 und 2, dann der Boss.

**Vorrat:** Stromausfall versteht der Auftraggeber; er passt am besten als Mechanik eines Bosskampfs, zuerst beim zweiten Wächter in Mission 8 (seinen Schild füllen eingeschaltete Waffen, Schweigen lässt ihn fallen). **Entfallen** sind Glaslabyrinth, Billard und Schleppfahrt.

## 3. Was mit dem Vorhandenen geschieht

| Vorhanden | Künftig |
|---|---|
| Trümmerfeld, Ionen-Nebel, Zitadelle, Minengürtel, Schlund, Herzwerk | die sechs Ausbaumissionen, mit derselben Kennung |
| Schwarmträger, Spiegelmeer, Zwielicht, Treibjagd | unverändert als **Zusatzeinsätze** auf einer eigenen Tafel; für neue Spieler offen nach dem Finale, dann mit Stärke und Beute der Stufe 10 |
| Die zehn Welten | alle in der Kampagne |
| Die zehn Bosse und ihre Waffen | alle in der Kampagne, jeder einmal; dazu wie bisher in Zusatzeinsätzen und im Endlosmodus |
| Alle Gegnertypen | bleiben; Rohrgeschütze und Raketenwerfer tragen Mission 7, Ebenbilder 9, Hetzer 5, Brutschiffe 10, Zahnlinge 11; der Glutling bleibt im Zwielicht und im Endlosmodus |

Bosse tragen ihre Waffe künftig in einer Stufe, die zum Platz passt (Leviathan 4, Arachne 6, Erebos, Narziss und Matriarchin 8, Kronos 10); heute wäre sie dort zu niedrig.

## 4. Ausbau und Geld

| Ausbaustufe | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Mission (samt folgenden Konzeptmissionen) | 1 | 2 und 3 | 4 und 5 | 6 und 7 | 8, 9 und 10 | 11 |
| Waffenfunde, Stufe | 1 | 1–2 | 2–4 | 4–6 | 6–8 | 8–10 |
| Einnahmen beim ersten Sieg, Tausend | 24 | 40 + 66 | 106 + 172 | 278 + 449 | 717 + 1 096 + 1 499 | 1 988 |
| Üblicher Kauf | erste Waffen | Phantom, Elster oder Igel | Falke bis Bollwerk (ab drei geschafften Missionen) | Corsair, Sentinel (ab fünf), Banshee (ab sechs) | **Aegis (900 000)** | Vollausbau |

- **Einnahmen** folgen der Geldkurve (`GELDKURVE.md`): Jede Mission bringt gut anderthalbmal so viel wie die davor, zusammen rund 7,4 Mio. Der Seraph (1,7 Mio, ab acht geschafften Missionen) ist damit in Mission 10 zu haben, der Juggernaut (7,5 Mio) erst im Endlosmodus.
- **Konzeptmissionen** zahlen nach derselben Kurve. Wiederholen bringt überall gut 90 % des ersten Siegs: kleiner Erstbonus, große Prämie. Dazu kommt die eigene Belohnung aus der Tabelle in 1. Auch ein gescheiterter Flug behält Funde und bringt eine Waffe zum Kombinieren, wie heute.
- **Spielzeit.** 35,5 min Siege, rund 22 min Niederlagen, rund 42 min Werkstatt: etwa 100 Minuten.

Zielwerte in den Begriffen der Szenarien. Kampfkraft = passende Ausrüstung, abgeleitet aus `BALANCE.md` 18.1; knapp 55–75 %, stark 105–130 % davon.

| Mission | Kampfkraft | Versuche knapp / passend / stark |
|---|---|---|
| 1 und 2 | 115 und 220 | 2–3 / 1–2 / 1–2 |
| 3 | zählt nicht | mit Licht 1 / still ohne Licht 1–2 / schießend über 5 |
| 4 und 6 | 506 und 942 | 3–5 / 2–3 / 1–2 |
| 5 | Leihmaschine | 2–3 für alle |
| 7 | 1 210 | 2–4 / 1,5–2,5 / 1–2, dazu höchstens drei Hitzewellen je Flug |
| 8 und 11 | 1 356 und rund 2 500 | 3–5 / 2,5–3,5 / 1–2 |
| 9 | gleicht sich aus | 2–3 für alle, mit klug gewählter Ausrüstung 1–2 |
| 10 | 2 200 | 2–4 / 1,5–2,5 / 1–2, dazu ein bis drei wiederholte Durchgänge |

Treffer je Minute 6–14 in Mission 1 und 2, 5–11 in 4 bis 6, 4–10 ab 7; im Schleichflug höchstens 4. Bosse halten 40 bis 90 s, Wächter 10 bis 30 s, jeweils mit passender Ausrüstung, wie in den heutigen Szenarien; der Kampf im Echo dauert mit seinen Durchgängen 75 bis 110 s.

In Mission 7 kosten Hitzewellen schon Gesundheit, in 10 wiederholte Durchgänge Zeit, in 9 zählt die Idee mehr als die Stärke. Deshalb sind es dort etwas weniger Niederlagen als die sonst ab Mission 7 verlangten 2,5 bis 3,5 (offener Punkt 1).

## 5. Spielstände

Fortschritt ist nach Kennung gespeichert (`completed`, `run.at`), nur die Freigabe (`unlocked`) nach Nummer. Kennungen bleiben, neue Missionen bekommen neue. Beim Laden **und beim Import** wird einmal umgerechnet, erkennbar am fehlenden Merker `kampagne: 2`; Exporttexte jeden Alters gehen denselben Weg.

So ist es gebaut und aktiv (`js/data/kampagne.js`, `js/model/kampagne.js`): Statt eines bloßen Merkers trägt jeder Stand die Fassung seiner Freigabe und die Kennungen von allem, was je offen war. Er lässt sich damit in jede Richtung und beliebig oft umrechnen; die Reihenfolge steht nur in einer Liste. Vor der ersten Umrechnung bleibt der alte Stand als Sicherung im Browser. Reicht der Speicher nicht für beides, geht der laufende Spielstand vor.

- **Eine ältere Fassung im Zwischenspeicher** verwirft nichts: Kennt die geladene `index.html` die umgebauten Missionen noch nicht, gilt noch einmal Fassung 1; der nächste Aufruf mit dem neuen Stand rechnet wieder um. Eine zu kleine Freigabezahl wird beim Laden aus den geschafften und je offenen Missionen berichtigt.
- Ebenfalls gebaut (`js/data/aufstellung.js`, `js/ui/sicherung.js`): Konzeptmissionen in der Liste, Leihflugzeug in Mission 5, Start und Tafel der Zusatzeinsätze, Marke „New“, Vorauswahl, Überspringen des Schleichflugs nach drei Niederlagen, nur bekannte Bosse in neuen Endlosläufen, Zurückholen der Sicherung, die umgebauten Missionen 1, 2, 4, 6 und 8 (`js/data/umbau.js`), Fundstufen, Prämien und besondere Belohnungen (`js/model/gaben.js`) und Stärke 10 der Zusatzeinsätze nach dem Ende.
- Die alten Missionen gleicher Kennung bleiben für den Endlosmodus. Die alte Kampagne lässt sich nicht mehr anzeigen; ihre Reihenfolge steht nur noch zum Umrechnen alter Spielstände in der Liste. Stufen der Konzeptmissionen: 3, 5, 7, 9, 9. Glimmer und die Gestalt des Wingman haben kein eigenes Feld im Spielstand, sie folgen aus der geschafften Mission.

**Regel:** Offen ist künftig alles bis zum höchsten dieser Plätze: der Platz nach jeder geschafften alten Mission und der Platz der Mission, die zuletzt offen war. Zusatzeinsätze, die offen oder geschafft waren, bleiben offen, bis zum Ende der Kampagne mit ihren alten Werten.

| Bisher geschafft | 0 | 1 | 2 | 3 | 4 | 5 | 6–8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|
| Künftig offen bis Mission | 1 | 2 | 4 | 6 | 7 | 8 | 9 | 11 | 11 und alle Zusatzeinsätze |

- **Nichts geht verloren.** Geld, Schiffe, Waffen, Geräte, Rezepte, Bosswaffen, Wingmen, Endlosläufe und Bestwerte werden nicht angefasst. Übersprungene Konzeptmissionen sind sofort offen, als „neu“ markiert und zahlen ihren Erstbonus. Vorgewählt ist die niedrigste offene, noch nicht geschaffte Mission.
- **Laufender Einsatz.** Er geht unter seiner Kennung in derselben Etappe weiter. Umgebaute Missionen bekommen nie weniger Etappen als heute.
- **Freischaltungen** (Endlosmodus und mittlere Schiffe ab 3, Vorrat des Händlers) zählen weiter alle geschafften Missionen, auch Zusatzeinsätze. Tabellen nach dieser Zahl (Vorrat des Händlers, Endlosmodus) enden bei zehn und gelten darüber weiter. Die Zahl kann durch die Umstellung nicht sinken.
- **Ende.** Wer das Herzwerk geschafft hat, behält Haken, Rückblick, Abschluss und den schon gezahlten Erstbonus; das Echo erscheint bei ihm als neue, offene Mission. Heute verlangt die Prüfung alle Missionen der Liste. Künftig zählt nur das Herzwerk. *(Seit dem 27.12.2026 zählt nur Echo, die letzte Mission der Liste.)*
- **Kampagnenseite.** Elf Tafeln, Konzeptmissionen mit eigenem Zeichen. Das Raster hat heute 3 × 4 Felder und reicht genau: Das zwölfte führt nach dem Ende zu Zusatzeinsätzen und Rückblick, bei Umsteigern mit offenen Zusatzeinsätzen sofort. Vorher ist die Tafel des Finales zwei Felder breit.
- **Endlosmodus.** Er behält die alten zehn Missionen in alter Reihenfolge als Vorrat und Maßstab, laufende Läufe behalten Stand und Gefahr. Welten können dort vor ihrer Mission auftauchen, Bosse kommen in neuen Läufen nur vor, wenn man ihnen schon begegnet ist.
- **Szenarien.** 30, je drei zu jeder Mission außer der fünften: Dort fliegt man ein geliehenes Flugzeug, die eigene Ausrüstung zählt nicht. Sie heißen nach der Nummer ihrer Mission (`m7-passend` = Mission 7), die Ausrüstung kommt aus der Geldkurve. Urteile zu alten Szenarien gleicher Kennung gelten nicht weiter.
## 6. Bauplan

**Stand:** Schritt 0 bis 7 sind fertig, die neue Kampagne ist eingeschaltet und gemessen (`BALANCE.md`, Abschnitt 30). Bis Schritt 6 blieb die alte Kampagne in Kraft. Neue Missionen erscheinen vorher einzeln als freiwillige „Sondereinsätze“; die Proben aus dem Prüfstand ziehen mit Schritt 1b dorthin um. Jede Mechanik und jede neue Mission bekommt eigene Dateien, damit mehrere Agenten nebeneinander arbeiten können. `index.html`, `world.js` und die Vergleichswerte ändert nur, wer zusammenführt.

| Schritt | Inhalt | Dateien | Gleichzeitig |
|---|---|---|---|
| **0** Laufendes zusammenführen | Einflüge, Schiffstempo, Erebos-Schild, Schleichflug, Leihflug, Flugbericht | wie im Arbeitsstand | läuft |
| **1a** Stufe statt Nummer | Feld `stufe` (1 bis 10) je Mission; Beute, Gegnerwaffen, Vorhalt, Druck, Ansagen, Verstärkung, `SP.SCHADEN_NORMAL` und Musik lesen es. Je Mission eine Datendatei. Alle Zeitraffer bleiben gleich. | `js/data/levels*.js` → `js/data/missionen/`, `js/game/` (`core`, `enemies`, `enemy-weapons`, `druck`, `signatur`, `ansage`, `combat`), `js/audio.js` | mit 1b |
| **1b** Liste und Spielstand | Kampagne, Zusatz- und Sondereinsätze als getrennte Listen; Umrechnung samt Test mit alten Exporttexten, noch nicht aktiv; Endlosmodus mit eigener Reihe | `js/model/` (`save`, `run`, `bilanz`, `signatur`, `endlos`, `endlosplan`), `js/ui/kampagne.js`, `abschluss.js` | mit 1a |
| **2** Mechaniken einzeln | Tanks · Mauer · Schließtor; je ein Agent, prüfbar mit `?mech=` | je `js/game/mech-*.js`, `js/gfx/mech-*.js`, `js/tests/mech-*.js` | drei nebeneinander, auch neben 1 |
| **3** Ausbaumissionen umbauen | 1 Tanks · 2 Hydra von hinten · 4 Tore · 6 Mauer · 8 Schilde, zunächst mit den Werten ihres heutigen Platzes; jede einzeln veröffentlichen | je eine Datei in `js/data/missionen/`; Bossteil je in `js/game/boss-<name>.js`, dafür `bosses.js` vorher aufteilen | je Mission ein Agent, nach 1a und ihrer Mechanik |
| **4** Kernschmelze | feste Struktur mit Gabelungen, Rohrgeschütze, Raketenwerfer mit Raketen, Reaktorhitze nach möglichem Schaden, Ventile, alle Waffen zugleich ein und aus, dann Janus; als Sondereinsatz | `js/game/kern.js`, `js/gfx/kern.js`, `js/data/missionen/kern.js`, Test; eine Zeile in `enemies.js` (Zielwahl), `js/ui/hud.js` (Langdruck) | nach 1b, neben 3 und 5 |
| **5a** Spiegelbild | Abbild aus der eigenen Ausrüstung, Lenken gegen Eiszapfen, dann Narziss; als Sondereinsatz | `js/game/spiegelbild.js`, `js/gfx/spiegelbild.js`, `js/data/missionen/spiegelbild.js`, Test | nach 1b, neben 3 und 4 |
| **5b** Echo | Aufzeichnung, Zurückspulen, Nervenknoten, dann Matriarchin; als Sondereinsatz | `js/game/echo.js`, `js/gfx/echo.js`, `js/data/missionen/echo.js`, Test | nach 1b, neben 3, 4 und 5a |
| **6** Umstellung | neue Reihenfolge, Umrechnung aktiv, Fundstufen, Prämien, Werte nach Stufe, 33 Szenarien, `SPIELDEFINITION.md` | `js/data/` (`kampagne`, `balance`, `arms`, `signatur`, `szenarien`), `save.js` | ein Agent, wenn 3 bis 5 fertig sind |
| **7** Austarieren und Abrunden | Messen nach 4; Zusatzeinsätze mit Stärke 10; Herzwerk Etappe 2; Mauer, Tor und Tanks im Endlosmodus | Zahlen in `js/data/`, `endlosplan.js`, `tools/balance/` | je Paket ein Agent |

**Die Zahl zehn auflösen (gehört zu 1a und 1b).** Zwei Größen, die heute zufällig gleich sind, werden getrennt:

| Größe | Künftig | Betroffen |
|---|---|---|
| **Stufen**, fest 10 | alle Listen nach Stärke; der Zugriff geht über `stufe`, nie über die Nummer | `SP.SCHADEN_NORMAL`, `SP.WEAPON_DROP`, `SP.ARMS.carry`, `SP.FOE`, Schwellen „ab Mission 7“ (`SP.RUN.hilfe`, `SP.DRUCK`, `SP.SIG`), Steigerung des Endlosmodus |
| **Missionen der Kampagne**, aus der Liste gezählt | nirgends eine feste Zahl und kein „letzte Zeile in `SP.LEVELS`“; das Finale ist über seine Kennung bestimmt | Freigabe, Kampagnenseite samt `data-arg="9"` in `css/kampagne.css`, Abschluss, Musik, Zeitraffer in `tools/pruefen.ps1` und `tools/soll.txt`, `tools/balance/`, Selbsttests (`missionen78`, `missionen910`, `musik`, `signatur`, `szenarien`, `kampagne`, `main.js`) |

Zeitraffer und Szenarien nennen Missionen künftig mit Kennung (`sim-herzwerk`), damit eine neue Reihenfolge keine Vergleichswerte vertauscht. Ein Selbsttest rechnet mit einer elften Probemission, noch bevor das Echo gebaut ist.

Vor der Umstellung prüfen: Export mit 0 bis 10 geschafften Missionen, mitten in einem Einsatz, mit Endloslauf, zweimal hintereinander geladen. Der Messpilot muss in Mission 7 nur Raketenwerfer beschießen, das Feuer sonst einstellen und Gänge wählen können; in Mission 10 den freien Knoten anfliegen; Mission 9 fliegt er wie jeden Boss, dort sind alle Ausrüstungen der Szenarien zu messen.

**Austarieren der heutigen Missionen 7 bis 10**

| Weiter nötig | Jetzt lassen |
|---|---|
| Geschosstempo, wendigere Lenkgeschosse, Eichung des Piloten: gelten überall | Feinabstimmung von Spiegelmeer, Zwielicht und Treibjagd (Wellen, Druck, Wächter) |
| Schaden je Treffer und Obergrenze (`SP.IMPACT.cap`) für Stufe 7 bis 10 | Werte von Narziss, Janus und Fenris über die Entschärfung unten hinaus; ihre Kämpfe ändern sich |
| Herzwerk und Kronos ganz (nach der Umstellung mit etwas stärkerer Ausrüstung nachmessen), Leben und Panzerung der Wächter dort | neue Szenarien für die alten Missionen 7 bis 9 |
| Mission 7 einmalig entschärfen, damit bis zur Umstellung niemand feststeckt: `bossDmg` 0,34 (`BALANCE.md` 18.4), danach nachmessen, die Probe war vor den kürzeren Vorwarnzeiten | Mission 3 bis 6 weiter feilen; sie wechseln Platz oder Inhalt |

## 7. Offene Punkte für den Auftraggeber

Alle drei gelten nach der Empfehlung als entschieden, bis der Auftraggeber etwas anderes sagt.

1. **Dürfen Kernschmelze, Spiegelbild und Echo etwas leichter zu schaffen sein als die Ausbaumissionen daneben?** Empfehlung: ja, sie sollen Abwechslung bringen; 8 und 11 bleiben hart.
2. **Zusatzeinsätze erst nach dem Ende oder schon unterwegs?** Empfehlung: nach dem Ende. Unterwegs brächten sie über 2 Mio zusätzlich, und die Aegis wäre wieder zu früh ausgebaut.
3. **Darf man den Schleichflug nach drei Niederlagen überspringen?** Empfehlung: ja. Er bleibt offen, und niemand verliert die Lust an einem Rätsel.
