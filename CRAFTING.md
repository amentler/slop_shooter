# Crafting – Kern, Element, Zusätze

Stand: 26.12.2026, gebaut. Legt fest, welche Bausteine es gibt und was aus ihnen wird. Freigegeben vom Auftraggeber; ersetzt den früheren Baum aus Stoffen, Formgebern und
Wirkungen samt der Regel „jeder Weg führt zum selben Ergebnis“. Wie sich die Waffen im Flug verhalten, steht in `WAFFEN.md`, Messwerte in `BALANCE.md` 38.

Daten: `js/data/weapons.js` (`SP.BAU`, `SP.MODULES`, `SP.WAFFEN`, `SP.FORMER`, `SP.EIGENHEIT`), Regeln: `js/model/catalog.js`, alte Kennungen: `js/model/altwaffen.js`.

---

## 1. Aufbau jeder Waffe

**Ein Kern, höchstens ein Element, höchstens vier Zusätze**, zusammen höchstens sechs Teile. Jeder Zusatz kommt je Waffe höchstens einmal vor. Das gilt für alle gleich.

| Art | im Spiel | Bausteine |
|---|---|---|
| Kern (`traeger`) | Core | Energy Orb, Energy Beam, Shockwave |
| Element (`roh`) | Element | Light, Fire, Electro, Ice, Rubber |
| Zusatz (`form`) | Shaper | Rapid Fire, Scattergun, Sniper, Weaver, Cannon, Seeker Drones, Miniaturizer |

- Nur was einen Kern hat, ist eine Waffe. Lose Elemente und Zusätze lassen sich nicht einbauen, nur kombinieren, und nichts davon rüstet sich von selbst aus.
- Kern und Element geben die **Gestalt**, jeder Zusatz genau **eine Eigenschaft**. Keine Eigenschaft ohne ihren Baustein (geprüft für alle Waffen, `js/tests/aufbau.js`).
- Die **Kennung** folgt aus Kern, Element und der Menge der Zusätze (`blase_flamme_kanone`); Waffen mit Eigennamen behalten ihre alte (`laser`, `puls`, `rail`). Die Reihenfolge zählt nur beim Ersetzen.
- Alle 1500 Waffen entstehen beim Laden aus den Regeln; dazu kommt die Beute der Bosse (`js/data/signatur.js`), von Hand gebaut und von Anfang an fertig.

## 2. Kern und Element

Jede dieser Verbindungen ist eine feste Waffe mit eigenem Profil.

| | Energy Orb | Energy Beam | Shockwave |
|---|---|---|---|
| – | Energy Orb | Energy Beam | Shockwave |
| **Light** | Photon Rocket: langsam, durchschlägt alles | Laser: durchdringt zwei | Flashlight: blendet, kaum Schaden |
| **Fire** | Fire Rocket: große Explosion, Brand | Flamethrower: kurzer Kegel, Brand | Fire Roller: Brand, der Weg glüht nach |
| **Electro** | Electro Shot: hält fest, springt | Arc Light: springt zweimal | Pulse Wave: hält fest, springt am Rand |
| **Ice** | Frost Orb: zweiter Treffer friert ein | Frost Beam: friert nach zwei Sekunden ein | Frost Wave: zweite Welle friert ein |
| **Rubber** | Giant Bouncer: prallt ab | Bent Beam: knickt zum nächsten ab | Echo Wave: kehrt um |

## 3. Zusätze

Jeder wirkt immer gleich, egal worauf (`SP.FORMER`). Schaden und Hitze sind Faktoren je Sekunde.

| Zusatz | Vorsatz | Schaden | Hitze | Wirkung |
|---|---|---|---|---|
| Rapid Fire | Rapid | ×1,6 | ×1,7 | viele kleine, schnelle Schüsse; aus einem Strahl werden einzelne Pulse aus einem Rohr |
| Sniper | Sniper | ×1,3 | ×1,08 | zielt beim Abfeuern (`SP.AIM`: 640 weit, 50° zu jeder Seite), danach fliegt der Schuss gerade; schneller, ein Durchschlag mehr. Strahlen werden zu Einzelschüssen, Flammen zu einer schmalen Lanze |
| Scattergun | Scatter | ×1,6 | ×1,1 | Fächer aus drei, je Stufe zwei mehr. Mehr Schaden auf dem Papier, weil selten der ganze Fächer dasselbe Ziel trifft |
| Weaver | Weaving | ×1,27 | ×1,08 | Schlangenlinie; Strahlen, Flammen und Wellen schwenken |
| Seeker Drones | Seeker | ×1,25 | ×1,08 | lenkt im Flug; Strahlen, Flammen und Wellen drehen sich zum nächsten Gegner |
| Cannon | Super | ×1,27 | ×0,75 | lädt auf, ein großer Schuss auf Knopfdruck; braucht eine schwere Fassung |
| Miniaturizer | Mini | ×0,6 | ×0,35 | kleine, leichte Schüsse, halber Durchschlag: für leichte Schiffe, deren Feuerrate man dann billig hochstuft |

- Die Hitze eines Lasers (100 Schaden, 100 Hitze) damit: Rapid Fire 160/170, Miniaturizer 60/35, beide 96/60.
- Miniaturizer und Cannon schließen einander aus (`SP.BAU.nie`): Ein kleiner, leichter Riesenschuss ergibt keinen Sinn.
- Die Cannon ist je Hitze nicht günstiger als der Miniaturizer, sie macht nur Stöße daraus. Einzige Ausnahme ist die Kugel ohne Element: Sie bleibt so kühl wie die Startkanone (`pur`).

**Namen.** Vorsätze stehen vor dem Namen der Grundwaffe, immer in derselben Folge (`SP.FORMER.vor`): Mini, Super, Rapid, Seeker, Weaving, Sniper, Scatter. Eigennamen gibt es nur, wo die Waffe
erkennbar Grundwaffe plus Zusatz ist; steckt eine davon in einer größeren, gibt sie ihr den Namen (Scatter Railgun):

| Name | ist |
|---|---|
| Rapid Orb | Energy Orb + Rapid Fire (Startwaffe) |
| Orb Cannon | Energy Orb + Cannon (Startkanone) |
| Pulse Laser | Laser + Rapid Fire |
| Railgun | Laser + Sniper |
| Thermal Lance | Flamethrower + Sniper: schmale, gerichtete Lanze |
| Tank Buster | Fire Rocket + Sniper |
| Cluster Bombs | Fire Rocket + Scattergun: Die Raketen zerspringen beim Einschlag und werfen je vier kleine Bomben aus, die selbst explodieren (`SP.BOMBEN`, höchstens 36 im Bild) |

## 4. Kombinieren

`SP.verbinde(a, b)` liefert die Waffe oder den Grund, warum es nicht geht. Gründe zählen nicht als Versuch.

| Fall | Ergebnis |
|---|---|
| Waffe + Zusatz | der Zusatz kommt dazu |
| Waffe + Element | das Element kommt dazu oder ersetzt das vorhandene, die Zusätze bleiben |
| Waffe + anderer Kern | der Kern wird ersetzt, Element und Zusätze bleiben: Scatter Laser + Energy Orb = Scatter Photon Rocket |
| zwei fertige Waffen | die zuerst gelegte ist die Grundwaffe; fehlt ihr ein Element oder ein Zusatz und ist Platz, kommt er aus der zweiten |
| gleiche Waffe, gleiche Stufe | die nächste Stufe |

| Grund (`why`) | wann | Text |
|---|---|---|
| `kern` | Element oder Zusatz ohne Kern | This needs a core first: Energy Orb, Energy Beam or Shockwave. |
| `voll` | sechs Teile | … is fully developed. |
| `platz` | vier Zusätze | Four shapers are the most a weapon can hold. |
| `nie` | Cannon und Miniaturizer | Cannon and Miniaturizer cancel each other out. |
| `nichts` | bringt nichts Neues | That adds nothing new to the weapon. |

- **Fully developed:** Mit sechs Teilen verbindet sich eine Waffe mit nichts mehr, nur gleich mit gleich ergibt weiter die nächste Stufe. Kachel und Karte zeigen das, bevor man es versucht; alle anderen
  nennen ihre Teile („3/6 parts“). Die Höchstzahl springt nie.
- **Crafting lohnt sich:** Jede Anwendung bringt rund ein Viertel mehr Schaden am Ziel und ihre Eigenschaft (Messung: `BALANCE.md` 38).
- Ersetzte Kerne und Elemente sind verbraucht.

## 5. Elemente und Gegner

Entwurf, nicht gebaut: Mischstoffe, Reaktionen und Prägungen aus dem früheren Baum. Gebaut sind die Zustände Brand, Kälte, Festhalten, Blenden (SP.ZUSTAND) und die Resistenz der Bosse (BALANCE.md 33).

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
