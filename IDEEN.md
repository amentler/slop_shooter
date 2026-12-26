# Ideen (Stand 26.12.2026)

## Eigene Ideen des Auftraggebers (Sammlung ab 26.12.2026)

Er sammelt hier; gebaut wird erst, wenn er es sagt.

**Rezepte**
- **Miniaturizer an Raketen:** Rakete + Miniaturizer ergibt immer dieselbe Rakete, nur kleiner und leichter. Beispiel: Photon Rocket + Miniaturizer = Mini-Photonenraketen.
  Stand im Code (nur gelesen): Das Rezept gibt es, Name „Mini Photon Rocket“, 60 % Schaden, 35 % Hitze, 60 % Größe. Nicht „das Gleiche“ ist der Durchschlag: Die Photon Rocket geht durch alles, die kleine nur durch drei Ziele; ein kleiner Tank Buster verliert seinen Durchschlag ganz (`js/model/catalog.js`, Zeile mit `z === 'mini'`; `durch` in `SP.FORMER.mini`). Für die Idee müsste die Eigenschaft bei Raketen voll erhalten bleiben.

## Vorschläge vom 24.12.2026

Gesammelt am Abend des 24.12.2026: Vorschläge von 14 Prüfern und zehn Waffendesignern. Sie haben nur gelesen und gerechnet, nichts gespielt oder gemessen; alle Zahlen sind Startwerte.
Vom Auftraggeber ausdrücklich gewünscht sind nur Achievements und die 1000 sinnvollen Waffenkombinationen. Alles andere sind Vorschläge, noch nicht entschieden. Verbindlich bleibt `SPIELDEFINITION.md`.

## Balancing, Spaß, Effekte, Bedienung

Der Auftraggeber fragte am 24.12.2026 abends: „Wie könnten wir das Balancing besser hinbekommen? Wie bekommen wir mehr Spielspaß rein? Wie können wir noch VFX verbessern? Wie könnten unterschiedliche Schwierigkeitsgrade aussehen?“ Vier Prüfer haben gelesen (nichts gemessen).

**Schwierigkeitsgrade (mein Vorschlag an ihn, Zahlen geschätzt):** Entspannt / Normal / Hart / Wahnsinn (nach dem Durchspielen). Schaden je Treffer 0,6 / 1 / 1,7 / 2,5; Geschosstempo −10 % / 0 / +10 % / +20 %; weniger Schild und Reparatur, mehr Schützen, kürzere Warnung; Geld 1 / 1 / 1,25 / 1,5. Je Mission wählbar, Auszeichnung je Grad, nichts wird ausgesperrt, alles bleibt ausweichbar. „Hart“ nach seinen Flugberichten eichen, „Normal“ nach dem Piloten.

**Spaß im Kampf:** Aufgabenwellen statt Drohnenmassen (Mission 1 bis 3), je Etappe 5 s Pause vor einem Höhepunkt; Knapp vorbei lädt Aufladewaffen und Fähigkeit (3 % je Geschoss, höchstens 15 %/s); **Volltreffer** (aufgeladener Schuss trifft ab 4 Gegnern: 0,15 s Zeitlupe, große Zahl, 30 % Ladung zurück; vom Prüfer als Erstes empfohlen); Boss-Blöße 1,5 s nach dem schwersten Angriff, Auszeichnung für Boss ohne Treffer (nicht bei Leviathan in „Fünf Schuss“); Mauer vor dem Wächter.

**Effekte (Reihenfolge):** 1. Bei Phasenwechsel und Boss-Tod läuft ein Ring vom Boss aus, Gegnergeschosse zerspringen in Wellen (0,5 s, `js/gfx/fx.js`, statt nur `S.eb.length = 0`); 2. Zeitlupe 0,6 s beim Boss-Tod; 3. Farbe statt Weiß bei Strahlen, Blitzen, Suchgeschossen (weißer Kern höchstens ein Viertel, `SP.GLANZ.kern`); 4. eigene Form je Waffenstufe ab 4, 7, 10; 5. Goldring beim Münzsammeln. Boss-Explosionskette, Risse, Todesarten, Weltenreaktionen gibt es schon.

**Balancing (Prüfer):** Ursachen: Schild lädt zwischen zwei Treffern (rund 13 s) mehr nach, als ein Treffer kostet (rund 11 %); Zielwerte gelten für den Piloten, nicht für ihn; Feuerkraft wächst M2 bis M10 24-fach, Leben nur 5-fach. Vorschläge: härtere Treffer M8 bis 10 (`dmgMul` ×2, `cap` 0,40); Mindestdauer der Bosse (`BOSS_PANZER.over` 0,3 → 0,1, `zeit` ×1,5 in M1 bis 6); Grad „Hart“ mit Schildpause 2,6 → 4 s; freiwillige Verträge (z. B. ohne Schildaufladung, +40 % Geld). Leitgröße Flugbericht, Pilot nur Schranke. Lassen: Gefahr an Ausrüstung koppeln, heimlich anpassen, pauschal mehr Druck. Laptop A arbeitet am Schaden M7 bis 10, vorher abstimmen.

**Ausbau (Prüfer):** Aegis klar bestes Schiff (5 Waffenplätze), Mitte lohnt kaum, Ausbau ist Abhaken (rund 2 Flüge bis voll). Vorschläge: Bosse schalten Höchststufen von Hülle und Schild frei (3, nach M3 4, M6 5, M8 6, M10 10; Erreichtes bleibt; `SP.attrMax` in `js/model/stats.js`; entspricht seiner eigenen Idee vom 24.12.); Erprobungsprämie (+20 % erster Sieg je Schiff, +5 % je neue Fusionswaffe); Rollenattribut bis 10; Entweder-oder auf Stufe 5; Aufträge je Schiff. In den Daten stehen zwölf Schiffe, gefordert waren 20 (prüfen).

**Bosse (Prüfer):** Goliath und Hydra am schwächsten, nur Leben wegschießen. Goliath: nach jeder Breitseite 2 s offene Stückpforten, Schaden ×1,4 über `e.wund`, sonst ×0,7 (zuerst bauen). Hydra: nach Fehlbiss Kopf 1,2 s verwundbar, der meistgetroffene Kopf platzt. Geschosswand erst ab Leviathan, nur mit bereiter Schockwelle lückenlos.

**Könner:** mehr Druck trifft nur Schwache. Medaillen je Mission (Bronze Sieg, Silber höchstens 4 Treffer/min, Gold höchstens 2 ohne Tod; +10/+20 % Geld; Messwerte in `metrik.js`; zuerst bauen); „Zange“ ab M7 (zwei Sperrstrahlen verengen 4 s auf 45 %, darin 3 Salven); Grad „Meister“ mit anderen Gegnern statt mehr Schaden.

**Wiederspielwert:** Tagesflug mit Startwert aus dem Datum und gestelltem Schiff, ohne Serie und Druck, alte Tage bleiben wählbar (zuerst); Bestwerte je Mission und Schiff; Sammelbuch der Waffen. Im Endlosmodus sind Verschärfungen und Themenmechaniken noch leer (END-5, END-6).

**Kampagne:** Schlund (M8) schwächste: Brocken stürzen ins Loch und zerschlagen Schilde; 20 s stiller Anflug; Stromausfall nicht dort. Herzwerk: Finale mit Spiegelbild, Echo, gemeinsamem Feuer.

**Ton:** Fehler: Münze und Upgrade teilen `pickUp` samt 120-ms-Sperre (Upgrade kann verschluckt werden); leiser `bossWarn` aus `druck.js` senkt die Musik und sperrt echte Warnungen 1,5 s. Signale trennen (zuerst), Krit-Klang, Waffenstufe hörbar ab 4 und 7.

**Bedienung (wichtig für „Schiff zu schnell“):** `js/game/core.js` (`pointermove`) verstärkt jeden Fingerweg mal 1,25; `SP.ZIEHEN` wirkt nur bei weiten Sprüngen. Zuerst Fingerfaktor als Wert, Start 1,0. Dazu Ladebogen am Schiff, Knopfabstand 9 → 16 %. Fehler: `shell.js:197` und `langdruck.js:39` vibrieren trotz `save.vibe` aus.

**Zugänglichkeit:** Blitze nicht abschaltbar (`screenFlash` in `fx.js:184` prüft nichts, `gfx/kern.js:49` umgeht die Begrenzung): Schalter „reduziert“, vor dem Play Store wichtig. „Weiterfliegen“ größter Knopf mit Dauer der nächsten Etappe.

**Waffen:** nur 1 von 14 Basiswaffen von Hand ausgelöst; Strahlen, Railgun, Flammen bekommen von „wild“ ab Stufe 7 wenig (`js/model/wild.js`). Brennpunkt (Strahl wird am selben Ziel breiter, Entladung beim Tod; zuerst), Entfesseln auf Stufe 10 per Knopf.

**Erste zehn Minuten:** fester erster Fund (Streulauf bei 6 s, rastet ein, 0,4 s Zeitlupe, dann zehn Drohnen; zuerst); geführte erste Fusion nach dem ersten Flug (Vorsicht: „erstmal ohne Tipps“ gilt für Rezepte); Wrackplatte bei 20 s.

**Vorgeschlagene Reihenfolge für den 25.12. (dem Auftraggeber so genannt):** 1. Fingerfaktor 1,0, Ton- und Vibrationsfehler, Schalter gegen Blitze; 2. Schild und Hülle über Bosse, Goliaths Stückpforten, Schwierigkeitsgrade mit Medaillen; 3. Volltreffer, zerplatzende Kugeln und Zeitlupe beim Boss-Tod; 4. erster Fund, Tagesflug, Schlund.

**Schwache Handys:** Qualitätsstufe wird nicht gemerkt (`js/gfx/quality.js`), jede Sitzung startet auf „voll“ und ruckelt 2 bis 3 s: speichern, nur zwischen Wellen wechseln. Flugbericht um Rechen- und Zeichenzeit, Stufenwechsel, Hertz, Auflösung ergänzen (zuerst). 238 Skripte einzeln geladen, Ladezeit am Handy messen.

**Waffenkombinationen: Vorgabe des Auftraggebers (24.12.2026):** „Ich möchte am Ende 1000 Waffenkombinationen haben, aber nur sinnvolle. Wenn evtl. dafür ein Archetype fehlt, dann gern ergänzen.“ Der Katalog hatte am 24.12. schon über 1 000 Einträge (laut Laptop A 1258), also vor allem prüfen, welche sich im Flug wirklich unterscheiden, Doppelgänger ersetzen und fehlende Grundarten ergänzen.

**Achievements: ausdrücklicher Wunsch des Auftraggebers (24.12.2026, „Achievements! Das wäre cool“), also bauen.** Ihm vorgeschlagen: Können, Entdecken, Verrücktes, geheime; Belohnung Lackierungen und Geld, nie Waffen oder Rezepttipps; Einblendung im Flug klein, eigene Seite mit Fortschritt; Texte englisch; bereits Erreichtes aus dem Spielstand nachträglich gutschreiben; Medaillen je Mission und Aufträge je Schiff darin zusammenführen; für die spätere Play-Store-App Kennungen stabil halten.

## Waffen

Ziel des Auftraggebers: mindestens 1000 sinnvolle Kombinationen, fehlende Grundarten gern ergänzen. Die Zutaten ergeben meist schon eine nach Regeln erzeugte Waffe; neu ist das Sonderverhalten, Kennungen und Eigenschaften bleiben. Nichts davon geprüft oder gebaut. ★ = Favorit des Designers.

**Blitz**
- Live Wire (Suchdrohnen + Energiestrahl + Elektro): Stromdrähte zwischen Schiff und nachhängenden Drohnen, durch Gegner ziehen; St. 10 sechs Drohnen, Netz. groß. Gleiche Idee wie Tripwire Choir.
- ★ Chain Letter (Energieblase + Feuer + Elektro): verbindet bis zu 3 Gegner, stirbt einer, explodieren die anderen; St. 10 zehn Glieder. mittel
- Static Surfer (Pendellauf + Kanone + Elektro): seitliches Fliegen lädt schneller, Schuss zeichnet die letzte Flugbahn als Blitz; St. 10 drei Bahnen. mittel
- Frozen Grid (Eis + Elektro + Streulauf): Eingefrorene werden Strommasten mit Drähten; mittel

**Verrückt**
- Hot Potato (Gummi + Kanone + Feuer): zurückprallende Kartoffel fangen verdoppelt Schaden, heizt; St. 10 drei jonglieren. mittel
- ★ Snowball Effect (Eis + Energieblase + Pendellauf): rollender Schneeball sammelt kleine Gegner ein und wächst; St. 10 halbe Bildbreite, zerplatzt am Boss. mittel
- Duck Season (Suchdrohnen + Energieblase + Gummi): Neon-Enten im Gänsemarsch; St. 10 Mutterente, höchstens 24 Küken. klein
- Shield Yeet (Stoßwelle + Kanone + Elektro): eigenen Schild als Scheibe werfen und fangen. groß

**Drohnen**
- ★ Tripwire Choir (Energiestrahl + Elektro + Suchdrohnen): Blitzdraht hinter dem Schiff, Kurven werden zur Sense; St. 10 acht Drohnen, bildbreites Netz. mittel
- Igloo Works (Energieblase + Eis + Suchdrohnen): Drohnen bauen Eismauer, Durchfliegen schießt Splitter. groß
- Magpie Mob (Schnellfeuer + Licht + Suchdrohnen): Drohnen klauen nahe Gegnerschüsse und werfen sie zurück. mittel
- Stunt Double (Energieblase + Feuer + Suchdrohnen + Kanone): brennendes Double lockt Gegner und explodiert. mittel

**Strahlen**
- Afterglow (Laser + Pendellauf): Strahl brennt Lichtspur, die 1 s schadet; St. 10 3 s, Kreuzungen werden Lichtsäulen. mittel
- Ice Lens (Laser + Energieblase + Eis): Frostkugel bricht den Strahl in fünf. groß
- ★ Eclipse (Laser + Stoßwelle + Kanone): beim Laden verschluckt ein Ring knapp vorbeifliegende Geschosse, jedes stärkt den Lichtring; St. 10 Korona fegt das Feld. mittel
- Live Rail (Railgun + Elektro): Stromschiene bleibt, Durchfliegen lädt den nächsten Schuss. mittel

**Feuer**
- Ring of Fire (Flammenwerfer + Pendellauf): Brennspur zur Schleife schließen, Inneres brennt. groß
- ★ Hot Potato (Hüpfbombe + Kanone): fast gleich wie oben bei „Verrückt“, zwei Designer unabhängig. mittel
- Long Fuse (Brandrakete + Scharfschütze + Elektro): angeklebte Sprengköpfe, Weg nach der Seite macht den Knall stärker. mittel
- Backdraft (Feuerwalze + Kanone): Laden saugt Brände ab, Auslösen wirft Feuerwand. mittel

**Gummi**
- ★ Return to Sender (Gummi + Scharfschütze + Stoßwelle): Ball kehrt zurück, Anfliegen schlägt ihn stärker weg. mittel. Name doppelt, siehe Aufladen
- Wrecking Yo-Yo (Gummi + Kanone + Pendellauf): Abrisskugel am Gummiseil. groß
- Slingshot Alley (Gummi + Energiestrahl + Streulauf): Seile zwischen den Rändern. groß
- Big Bounce Theory (Gummi + Energieblase + Pendellauf): Ball wächst je Randabprall. klein bis mittel

**Schwerkraft und Stoß**
- ★ Wrecking Leash (Energiestrahl + Gummi + Stoßwelle): kleiner Gegner als Abrissbirne am Seil. groß
- Cosmic Curling (Eis + Stoßwelle + Gummi): Getroffene werden rutschende Eissteine. mittel. Gleiche Idee wie Frozen Freight
- Polar Panic (Elektro + Stoßwelle + Streulauf): Plus und Minus krachen zusammen. mittel
- Pocket Singularity (Energieblase + Kanone + Stoßwelle): Schwerkraftloch zieht Gegner und Geschosse an, dann Ringwelle. groß

**Aufladen**
- Now! Now! NOW! (Kanone + Energieblase + Feuer): Kugel wächst, zweiter Druck sprengt. mittel
- ★ Return to Sender (Kanone + Stoßwelle + Gummi): Welle wirft gegnerische Geschosse zurück, je näher, desto härter; St. 10 ganzer Hagel, höchstens 24 große. mittel
- Ice Breaker (Kanone + Energiestrahl + Eis): einfrieren, zweiter Druck kurz vor dem Auftauen zersprengt. mittel
- Bowling Night (Kanone + Scharfschütze + Elektro + Energiestrahl): Hilfslinie, ab drei Durchbohrten halbe Ladung, ab fünf „STRIKE!“. klein bis mittel

**Eis**
- Frozen Freight (Eis + Stoßwelle + Gummi): Gefrorene anrempeln, sie fliegen als Eisblock los. mittel
- Slow Orbit (Eis + Energieblase + Pendellauf): Kältezone bremst Gegnerkugeln, wandernde Gassen. mittel. Gleiche Zutaten wie Snowball Effect, also eine davon anders mischen
- Glacier Gate (Eis + Energiestrahl + Streulauf): Eisbrücken fangen Kugeln ab. groß
- ★ Comet Debt (Eis + Kanone + Suchdrohnen): Eisspur beim Laden fängt Kugeln, Auslösen schickt sie los. groß

**Bosswaffen** (heute kaum fusionierbar, brauchen handgebaute Einträge und erweiterte Fusionswege; Feuer- nie mit Eis-Bosswaffen)
- Eclipse Hunt (Schwarze Sonne + Fenrisrudel): Kugel mit brennenden Wölfen. groß. Name ähnlich Eclipse
- Binary Prism (Zwillingsgestirn + Kaleidoskop): Sterne mit Eisstrahlen, Kreuzungen blitzen. groß
- ★ Endless Midnight (Stundenschlag + Gummi): Zeitwellen prallen zurück; St. 10 beim zwölften Treffer gesammelter Schaden. mittel
- Hydra Nursery (Glutbrut + Hydrabiss): Samen brüten suchende Köpfe. mittel

Vorgeschlagene erste fünf: Return to Sender (Aufladen), Bowling Night, Snowball Effect, Hot Potato, Chain Letter; danach Tripwire Choir und Eclipse.
