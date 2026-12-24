# Sondereinsätze und Konzeptmissionen

Missionen, die man anders gewinnt als durch mehr Feuerkraft. Vermerke wie in `SPIELDEFINITION.md`: [A] = Vorgabe des Auftraggebers, [V] = Vorschlag.

## 1. Schleichflug „Schlafende Riesen“ (gebaut als Probe)

- **Worum es geht.** [A] Eine Welt voller übermächtiger, friedlicher Wesen. Mit Waffen kommt man kaum durch; ohne Schuss und mit Licht am Schiff ist es leicht. Darauf muss man selbst kommen.
- **Vorgabe nach dem ersten Flug.** [A] So dunkel, dass man fast nichts sieht, außer man nutzt Licht; auch mit Licht sieht man nicht den ganzen Bildschirm. Recht kurz, und man muss wirklich hoffen, die Riesen nicht zu wecken. Dass die Aegis sie tötet, ist in Ordnung: Sie ist für diese Stelle viel zu stark.
- **Die Regel.** [V] Kolosse greifen nie von sich aus an. Unruhe steigt mit eigenen Schüssen in der Luft, mit jedem Rempler und wenn man dicht neben ihnen (60 Einheiten) schneller als 190 je Sekunde fliegt. Rempler wecken mit Licht beim vierten, im Dunkeln beim zweiten Mal; ein Treffer weckt sofort, ein geweckter schreckt seine Nachbarn auf. Man sieht und hört es kommen: Das Auge öffnet sich einen Spalt und glimmt auch im Dunkeln orange, die Haut zittert, der Ton steigt. Wer dann ruhig bleibt, hört ihn weiterschlafen. Zufall entscheidet nie. Vier Sekunden Stille beruhigen auch Wache wieder.
- **Warum Licht hilft.** [V] Das rohe „Licht“ öffnet einen Ausschnitt von 150 Einheiten um das Schiff (Feld 400 breit), ohne Licht sind es 58. Die Kolosse weichen ihm träge aus, Rempler und Hast stören weniger (60 %), Glimmer (kleine Leuchtwesen) sammeln sich um das Schiff. Außerhalb bleiben nur Münzen, Glimmer, das Wrack, ein kurzer Schimmer beim Atmen und ein seltenes Blitzen der Nadeln. Wache Kolosse und ihre Angriffe sieht man immer ganz.
- **Ganz ohne Waffen** geht es auch: Kolosse weichen nicht, man fliegt um sie herum, sieht weniger, und die Alte am Ende braucht länger. Andere Fusionen mit Licht schießen und wecken deshalb. Licht kostet 500 Credits und ist ab Beginn beim Händler; wer es nicht hat, schafft es mit abgeschalteten Waffen.
- **Beide Wege gelten:** Waffen in der Werkstatt ausbauen oder im Flug mit den Knöpfen ausschalten, auch die des Co-Piloten. Wingmen schießen hier nur, wenn das Schiff schießt. Aufladende Waffen schweigen, bis man sie auslöst. Skills: Nova und Schildstoß wecken, Phase und Überladung nicht. Der Beutemagnet stört niemanden.
- **Durchballern.** [A] Mit sehr guter Ausrüstung gerade noch möglich, deutlich schwerer als jede Mission dieser Stufe: Jeder Koloss hat das Leben eines Bosses, und mehrere sind zugleich wach.
- **Hinweise nur durch die Welt.** Glimmer ziehen voraus, und der erste Koloss macht ihnen Platz. Wird einer getroffen, erwacht er groß und sichtbar: Augen, Stacheln, Farbe. Ab dem zweiten Scheitern treibt ein altes Wrack mit brennender Lampe und leeren Waffenplätzen durch die Herde, und die Kolosse weichen ihm aus.
- **Verlauf (rund 56 s, ohne Licht 60 s, dazu 6,5 s Schluss):** ein Schläfer allein, die Beute dicht neben ihm · zwei Schläfer mit engem Durchflug · Zieher queren zwischen Felsnadeln · zwei Schleier hängen quer · **die Alte** versperrt das ganze Feld. Sie öffnet die Augen, hebt sich, und die ganze Herde leuchtet auf.
- **Lohn.** [V] Friedlich lohnt sich am meisten: Münzen am Weg 15 400, dazu 9 000, wenn bis zum Schluss niemand erwacht ist. Alle Abschüsse zusammen bringen 6 900 (vorher 46 512).
- **Als Mission.** Stärke und Preise nach Mission 3 (Platz 3 im Entwurf der Kampagne). `SP.SCHLEICH` in `js/data/schleichflug.js` ist ein gewöhnliches Level (`reward`, `creditMul`, `waves`, `terrain`) und lässt sich so einhängen. Vorschlag für die eigene Belohnung: ein Glimmer als Begleiter, der im Dunkeln leuchtet und Münzen einsammelt. Eine Niederlage kostet nur Zeit.

## 2. Weitere Ideen

Jede verlangt etwas anderes als mehr Schaden und nutzt Vorhandenes. Nicht doppelt zu `MECHANIKEN.md` (dort: Mauer, Schließtor, Netz, Gabelung, Nachläufer, Strömung, Geleit und weitere).

1. **Spiegelbild** (Ausrüstung). Der Gegner ist eine Kopie des eigenen Schiffs mit genau den eigenen Waffen. Wer schwach bewaffnet, aber wendig oder gut geschützt kommt, hat einen leichten Gegner; wer mit allem anrückt, kämpft gegen alles.
2. **Billard** (Rückstoß). Gepanzerte Kugeln lassen keinen Schaden durch, verschließen aber den Weg. Stoßwelle und andere Waffen mit Rückstoß schieben sie in dunkle Schächte oder gegeneinander, und jede versenkte öffnet ein Stück Tor.
3. **Glaslabyrinth** (Railgun, Laser). Ein Labyrinth aus Glas und Spiegeln: Gewöhnliche Schüsse prallen zurück, der Schalter jeder Kammer liegt hinter der Scheibe. Die Railgun geht hindurch, Laser und Kanone erreichen ihn über einen Spiegel; wer nichts davon hat, findet den längeren offenen Weg.
4. **Kernschmelze** (Zurückhaltung). Gebaut als Probe: ein Kraftwerk, in dem jeder Schuss den Reaktor heizt. Entwurf in `KAMPAGNE.md`, Regeln in `SPIELDEFINITION.md`.
5. **Schleppfahrt** (Traktorstrahl). Leuchtende Schlüsselkerne folgen dem Beutemagneten und müssen durch ein Labyrinth zu ihrem Schloss gezogen werden. Ein starker Magnet zieht sicher, aber auch die Minen mit; mit einem schwachen fliegt man langsamer und ruhiger.
6. **Stromausfall** (Schilde, Energie). Ein Riesenschiff ohne Bewaffnung saugt jede eingeschaltete Waffe leer und lädt damit seinen Schild. Schaltet man alles ab, fällt der Schild von selbst, und man hat wenige Sekunden für einen gut vorbereiteten Schlag.

Für die Reihenfolge: 2, 3 und 5 brauchen nur eine Mechanik und passen früh, 1, 4 und 6 setzen einige Waffen zur Auswahl voraus. Alle sechs sind auch mit falscher Ausrüstung schaffbar, nur mühsamer.
