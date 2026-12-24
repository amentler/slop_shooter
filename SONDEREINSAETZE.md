# Sondereinsätze und Konzeptmissionen

Missionen, die man anders gewinnt als durch mehr Feuerkraft. Vermerke wie in `SPIELDEFINITION.md`: [A] = Vorgabe des Auftraggebers, [V] = Vorschlag.

## 1. Schleichflug „Schlafende Riesen“ (gebaut als Probe)

- **Worum es geht.** [A] Eine Welt voller übermächtiger, friedlicher Wesen. Mit Waffen kommt man kaum durch; ohne Schuss und mit Licht am Schiff ist es leicht. Darauf muss man selbst kommen.
- **Die Regel.** [V] Kolosse greifen nie von sich aus an. Unruhe steigt mit eigenen Schüssen in der Luft und mit Remplern im Dunkeln; ein Treffer weckt sofort, ein geweckter schreckt seine Nachbarn auf. Fünf Sekunden Stille beruhigen sie wieder: Man kann also mitten im Flug umdenken.
- **Warum Licht hilft.** [V] Das rohe „Licht“ leuchtet heute schon um das eigene Schiff und schadet fast nichts. Hier macht es Wege und Felsnadeln im Dunkeln sichtbar, die Kolosse weichen ihm aus, Rempler reizen sie nicht mehr, und Glimmer (kleine Leuchtwesen) sammeln sich um das Schiff.
- **Ganz ohne Waffen** geht es auch: Kolosse weichen nicht, man fliegt um sie herum, sieht weniger, und die Alte am Ende braucht länger. Andere Fusionen mit Licht schießen und wecken deshalb. Licht kostet 500 Credits und ist ab Beginn beim Händler; wer es nicht hat, schafft es mit abgeschalteten Waffen.
- **Beide Wege gelten:** Waffen in der Werkstatt ausbauen oder im Flug mit den Knöpfen ausschalten, auch die des Co-Piloten. Wingmen schießen hier nur, wenn das Schiff schießt. Aufladende Waffen schweigen, bis man sie auslöst. Skills: Nova und Schildstoß wecken, Phase und Überladung nicht. Der Beutemagnet stört niemanden.
- **Durchballern.** [A] Mit sehr guter Ausrüstung gerade noch möglich, deutlich schwerer als jede Mission dieser Stufe: Jeder Koloss hat das Leben eines Bosses, und mehrere sind zugleich wach.
- **Hinweise nur durch die Welt.** Glimmer ziehen voraus, und der erste Koloss macht ihnen Platz. Wird einer getroffen, erwacht er groß und sichtbar: Augen, Stacheln, Farbe. Ab dem zweiten Scheitern treibt ein altes Wrack mit brennender Lampe und leeren Waffenplätzen durch die Herde, und die Kolosse weichen ihm aus.
- **Verlauf (rund 105 s):** Glimmer und ein Schläfer · zwei Zieher queren · Felsnadeln im Dunkeln · Schleier hängen quer, Beute dahinter · alle drei Arten zusammen, enge Durchflüge · **die Alte** versperrt das ganze Feld. Sie öffnet die Augen, hebt sich, und die ganze Herde leuchtet auf.
- **Als Mission.** Stärke und Preise nach Mission 3 (Platz 3 im Entwurf der Kampagne). `SP.SCHLEICH` in `js/data/schleichflug.js` ist ein gewöhnliches Level (`reward`, `creditMul`, `waves`, `terrain`) und lässt sich so einhängen. Vorschlag für die eigene Belohnung: ein Glimmer als Begleiter, der im Dunkeln leuchtet und Münzen einsammelt. Eine Niederlage kostet nur Zeit.

## 2. Weitere Ideen

Jede verlangt etwas anderes als mehr Schaden und nutzt Vorhandenes. Nicht doppelt zu `MECHANIKEN.md` (dort: Mauer, Schließtor, Netz, Gabelung, Nachläufer, Strömung, Geleit und weitere).

1. **Spiegelbild** (Ausrüstung). Der Gegner ist eine Kopie des eigenen Schiffs mit genau den eigenen Waffen. Wer schwach bewaffnet, aber wendig oder gut geschützt kommt, hat einen leichten Gegner; wer mit allem anrückt, kämpft gegen alles.
2. **Billard** (Rückstoß). Gepanzerte Kugeln lassen keinen Schaden durch, verschließen aber den Weg. Stoßwelle und andere Waffen mit Rückstoß schieben sie in dunkle Schächte oder gegeneinander, und jede versenkte öffnet ein Stück Tor.
3. **Glaslabyrinth** (Railgun, Laser). Ein Labyrinth aus Glas und Spiegeln: Gewöhnliche Schüsse prallen zurück, der Schalter jeder Kammer liegt hinter der Scheibe. Die Railgun geht hindurch, Laser und Kanone erreichen ihn über einen Spiegel; wer nichts davon hat, findet den längeren offenen Weg.
4. **Kernschmelze** (Eis, Zurückhaltung). Ein überhitzter Reaktor treibt durchs Feld, und jeder Schuss heizt ihn weiter auf, Feuer am stärksten. Eis kühlt ihn, sonst hält man seine Stäbe mit wenigen gezielten Treffern im grünen Bereich und schießt nur die Angreifer ab.
5. **Schleppfahrt** (Traktorstrahl). Leuchtende Schlüsselkerne folgen dem Beutemagneten und müssen durch ein Labyrinth zu ihrem Schloss gezogen werden. Ein starker Magnet zieht sicher, aber auch die Minen mit; mit einem schwachen fliegt man langsamer und ruhiger.
6. **Stromausfall** (Schilde, Energie). Ein Riesenschiff ohne Bewaffnung saugt jede eingeschaltete Waffe leer und lädt damit seinen Schild. Schaltet man alles ab, fällt der Schild von selbst, und man hat wenige Sekunden für einen gut vorbereiteten Schlag.

Für die Reihenfolge: 2, 3 und 5 brauchen nur eine Mechanik und passen früh, 1, 4 und 6 setzen einige Waffen zur Auswahl voraus. Alle sechs sind auch mit falscher Ausrüstung schaffbar, nur mühsamer.
