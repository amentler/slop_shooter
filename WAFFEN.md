# Waffen-Baukasten – mechanisches Modell

Stand: 23.12.2026. Beschreibt den **Zielzustand** der Waffenmechanik nach den laufenden Umbauten (Umbenennungen, Fusion
gratis, Streulauf je Stufe +2 Geschosse, Kanone/Superwaffen, Raketen entfernt – Arbeitskopie `agent-a6756e48442b01bcf`).

**Abgrenzung:** Dieses Dokument legt fest, *wie* Bausteine zu Waffen werden (Kodierung, Regeln, Rezeptbuch, Händler,
Spielstand, Formeln, Grenzen). *Welche* Grundbausteine es gibt und was mit was was ergibt, legt `CRAFTING.md` fest (in
Arbeit). Alle Bausteine, Namen und Zahlen der heutigen Waffen stehen hier nur als **Beispielbelegung** und sind
austauschbar; Werte mit „(V)" sind Startwerte für das Balancing. Übernommene Zahlen aus der laufenden Arbeit: Pistole 37
Schaden bei 1,11 Schuss/s, Scharfschützengewehr 45 bei 0,6/s, `HOMING_DMG` 0,55, `AIMING_DMG` 0,7, Superwaffen-Formel.

Heutige Kennungen (stehen in Spielständen): `pistole`, `kanone` = Schnellfeuer, `gewehr` = Scharfschützengewehr, `streu`,
`laser`, `blase`, `flamme`, `welle`, `drohne`, `lader` = Kanone (aufladend). Raketen gibt es endgültig nicht mehr – auch
nicht als Aussehen.

---

## 1. Das Modell

### 1.1 Bauplan

Eine Waffe ist ein **Bauplan** mit Stufe:

| Teil | Inhalt |
|---|---|
| Bausteine | Jeder Grundbaustein (= kaufbare/droppende Grundwaffe) kann in einem Bauplan stecken, mit **Stapelhöhe** 1–4. |
| Nutzlast | höchstens eine eingesteckte, schwächere Waffe (eigener Bauplan + Stufe). Sie bestimmt, was die Splitter tun. |
| Stufe | 1–10, Schaden ×1,2 je Stufe (wie bisher). |
| Upgrades | Feuerrate, Krit je Exemplar (wie bisher). |

Aus den Bausteinen **abgeleitet**, nie gewählt: Träger, Schadensart, „aufladend", Name, Icon, alle Werte.

Drei Arten von Grundbausteinen (Datenfeld `art`):

| Art | bestimmt | heutige Beispiele (austauschbar) | künftig laut Auftraggeber z. B. |
|---|---|---|---|
| **Formgeber** (`form`) | den Träger: wie die Wirkung zum Gegner kommt | `blase` (Blase/Projektil), `laser` (Strahl), `flamme` (Kegel) – heute mit dem Stoff vermischt | Energieblase → Projektil, Energiestrahl → Strahl |
| **Stoff** (`stoff`) | Schadensart und Zustand am Gegner; ohne Formgeber wirkt er **roh** (unfokussiert) | Feuer in `flamme`, Licht in `laser` | Licht, Feuer, Eis; Eis + Feuer = Wasser |
| **Wirkung** (`wirkung`) | verändert Schussbild, Zielen, Folgewirkung | `kanone`, `gewehr`, `streu`, `welle`, `drohne`, `lader`; Vorschläge: markierend, abprallend, Kettenblitz | – |

Ein Formgeber allein ist eine vollwertige Grundwaffe (die Startwaffe; die Pistole kann dadurch entfallen – Entscheidung
`CRAFTING.md`).

### 1.2 Vom Bauplan zum Waffenprofil

1. **Träger** aus der Tabelle `SP.PLAN.traeger` (geordnete Regeln, erste passende gilt). Trägerarten sind eine offene Liste
   in den Daten; jede hat Hitze je Geschoss (`SP.HEAT`), ein Flugverhalten (eine Funktion in `game/combat.js`) und einen
   Maler (`gfx/shots.js`). Heute: Geschoss, Blase, Strahl, Flamme; neu denkbar: Feld (roher Stoff trifft alles schwach).
2. **Schadensart** aus den Stoffen: Tabelle `SP.PLAN.misch` (Paar von Stoffen → Mischstoff, z. B. Eis + Feuer → Wasser).
   Bleiben danach zwei Stoffe übrig, teilt sich der Schaden hälftig. Ohne Stoff: Schadensart des Formgebers (Energie).
3. **Grundprofil:** Gibt es für die Menge der verschiedenen Bausteine einen Handeintrag (`SP.MODULES` mit `from`), gilt er
   (heute 35 Handfusionen: Railgun, Photonengeschoss …). Sonst: Profil des Formgebers bzw. des rohen Stoffs × Faktoren der
   übrigen Bausteine (Datenfelder, 2.1). Handeinträge sind Feinschliff, nie Voraussetzung.
4. **Stapel, Stufe, Nutzlast, aufladend** als Regeln darauf (2.1, 2.3, 6, 7).

Beispiel-Trägertabelle, die alle 35 heutigen Handfusionen richtig ergibt (ersetzbar durch „Formgeber bestimmt direkt"):

| Bausteine | Träger |
|---|---|
| `blase` + `flamme`, ohne `laser` | Geschoss (Sprengkopf-Familie) |
| `blase` sonst | Blase |
| `laser` ohne `blase`, mit `kanone` | Geschoss (Impulse) |
| `laser` ohne `blase`, ohne `kanone` | Strahl |
| `flamme` ohne `laser`/`blase`, mit `kanone` | Geschoss |
| `flamme` ohne `laser`/`blase`, ohne `kanone` | Flamme |
| alles andere | Geschoss |

### 1.3 Wie zwei Waffen zu einer werden

Eine Bedienhandlung (A und B zusammenlegen); was geschieht, folgt eindeutig aus Bauplan und Stufe. Die Richtung ist egal.

| | gleiche Stufe | verschiedene Stufe |
|---|---|---|
| **gleicher Bauplan** | **Stufe +1** (wie bisher) | **Nutzlast**: die schwächere steckt in der stärkeren |
| **verschiedener Bauplan** | **Fusion**: Bausteine werden zusammengezählt | **Nutzlast**: die schwächere steckt in der stärkeren |

- **Fusion = Zusammenzählen.** Railgun (`gewehr`+`laser`) + Photonengeschoss (`laser`+`blase`) = `gewehr`+`laser`×2+`blase`.
  Kommt ein Baustein auf beiden Seiten vor, **stapelt** er: Sprengkopf (`blase`+`flamme`) + Energieblase =
  `blase`×2+`flamme` („Explosion mit Schrapnell").
- **Eindeutigkeit „zwei gleiche":** Zwei *identische* Baupläne gleicher Stufe ergeben immer die nächste Stufe, nie einen
  Stapel. Streulauf + Streulauf = Streulauf 2. Ein Stapel entsteht nur aus *verschiedenen* Waffen. Wer
  `blase`×2+`flamme`×2 will, legt nacheinander eine Energieblase und einen Flammenwerfer dazu.
- **Nutzlast** geht nur, wenn die stärkere Waffe explodiert (Datenfeld `splitter` am Baustein, heute `blase`) – „nur was
  explodiert, wirft Splitter". Sonst Meldung: „Stufen verschieden – erst angleichen (teilen oder hochstufen)". Eine
  vorhandene Nutzlast wird getauscht.
- Fusion kostet nichts. Fusion und Stapel werden einmal bestätigt (verbraucht Waffen, `UIUX.md` A2); Stufe und Nutzlast
  wirken sofort.

**Kosten bleiben erhalten:** Ein Bauplan mit Stapelsumme k auf Stufe n enthält k · 2^(n−1) Grundwaffen der Stufe 1, eine
Nutzlast mit Summe j auf Stufe m weitere j · 2^(m−1). Nichts geht verloren (Anschluss an `BALANCE.md` 6).

### 1.4 Zerlegen – die Umkehrung

| Handlung | Ergebnis |
|---|---|
| Teilen | Stufe n → zwei Exemplare Stufe n−1 (wie bisher) |
| Baustein herauslösen | Der Spieler wählt einen Baustein: ein Stapel davon kommt als Grundwaffe gleicher Stufe heraus, der Rest bleibt eine Waffe. Ersetzt das heutige „Zerlegen". |
| Nutzlast ausbauen | Nutzlast liegt wieder als eigene Waffe im Inventar; kostenlos, jederzeit |

Wie die Upgrades wandert auch die Nutzlast bei Stufe, Teilen, Fusion und Herauslösen zurück ins Inventar (vorhandenes
Muster `takeStripped`). Alle Ausschlüsse sind **Paar-Regeln** (`SP.PLAN.bann`), damit jeder Rest eines gültigen Bauplans
wieder gültig ist. Das ist eine Auflage an `CRAFTING.md`.

### 1.5 Obergrenzen (`SP.PLAN`, alle (V))

| Grenze | Wert | Zweck |
|---|---|---|
| verschiedene Formgeber / Stoffe (nach Mischen) / Wirkungen | 2 / 2 / 3 | Lesbarkeit von Name und Verhalten |
| Stapelhöhe | 4 (Wirkungen 3) | |
| Stapelsumme des Bauplans | 8 | Kosten 8 · 2^(n−1) bremsen ohnehin |
| Nutzlast | 1 Ebene; Stapelsumme ≤ 4; nicht aufladend; keine eigene Nutzlast; Stufe < Stufe des Trägers | keine Verschachtelung |
| Geschosse je Salve | 15 (laufend, `SP.STREU.max`) | Rechenlast, Lesbarkeit |
| Splitter | je Explosion ≤ 12, je Salve zusammen ≤ 24 (Mindestzahl 2 je Explosion); 0,45 s Lebensdauer; werfen selbst keine Splitter; treffen das auslösende Ziel nicht | keine Kettenreaktion |
| eigene Geschosse gleichzeitig | 260; darüber entstehen keine Splitter, ihr Schaden wird der Explosion als Flächenschaden zugeschlagen | Handy-Leistung |
| Abpraller / Kettensprünge je Geschoss | 6 / 4 | |
| Dauerschaden-Zuwachs durch Stapel | ≤ +10 % je Zusatzstapel, ≤ +60 % gesamt | Stapel bringen Wirkungsart, nicht rohen Schaden |
| Anfälligkeit × Zustände am Gegner | Gesamtfaktor 0,25–3 | kein Einschuss-Boss durch Elemente |

---

## 2. Bausteine, Schadensarten, Zustände

### 2.1 Datenfelder eines Grundbausteins

Jeder Grundbaustein ist ein Eintrag in `js/data/weapons.js`; neue Bausteine brauchen keinen Programmcode, solange sie
vorhandene Verhaltensarten nutzen.

| Feld | Bedeutung |
|---|---|
| `art` | `form`, `stoff` oder `wirkung` |
| `m` | Profil als Grundwaffe allein auf Stufe 1 (Faktoren zum Grundschuss `WEAPON_BASE`, wie heute) |
| `f` | Faktoren in einer Fusion (Stapel 1), wenn kein Handeintrag gilt: Schaden, Schussfolge, Tempo, Hitze, Zuschläge (Geschosse, Durchschlag …) |
| `st` | Wirkung je weiterem Stapel und Höchstzahl; Auflage: Dauerschaden ≤ +10 % |
| `nutz` | was Splitter tun, wenn der Baustein in der Nutzlast steckt |
| `ziel` | Zielart: `geschick`, `markersuchend`, `selbst` (zielt selbst), `such` (zielsuchend) – setzt den Zielfaktor (7.1) |
| `schaden`, `zustand` | nur Stoffe: Schadensart und Zustand, den Treffer auflegen (2.4) |
| `splitter` | Baustein lässt die Waffe explodieren und kann Nutzlast tragen |
| `lade` | Baustein macht die Waffe aufladend (6) |
| `price`, `unlock`, `color`, `look` | wie heute |

### 2.2 Beispielbelegung mit den heutigen Waffen (austauschbar)

Stufe 1, Vanguard, ohne Upgrades und Krit.

| Grundwaffe (id) | Eigenschaft | Treffer × Schuss/s | DPS | Hitze/s | Zielart |
|---|---|---|---|---|---|
| Pistole (keine Zutat) | – | 37 × 1,11 | 41 | 5,1 | Geschick |
| Schnellfeuer (`kanone`) | Schussfolge | 6,2 × 5,7 | 35 | 9,7 | Geschick |
| Scharfschützengewehr (`gewehr`) | zielt selbst (Umkreis 200), Durchschlag 1, schnell | 45 × 0,6 | 27 | 4,1 | selbst |
| Streulauf (`streu`) | Mehrfachschuss (3) | 3 × 6 × 3 | 54 | 15,3 | Geschick |
| Laser (`laser`) | Strahl: trifft sofort | 12,5 × 3 | 38 | 9,0 | Geschick |
| Energieblase (`blase`) | groß, langsam, explodierend (Radius 24) | 16 × 2,4 | 38 | 6,7 | Geschick |
| Flammenwerfer (`flamme`) | setzt in Brand, Kegel, kurz | 3 × 15 + Brand 6/s | 45 | 9,0 | Geschick |
| Wellenlauf (`welle`) | Sinusbahn | 8,5 × 3,9 | 33 | 6,6 | Geschick |
| Suchdrohnen (`drohne`) | zielsuchend | 8,5 × 2,1 | 18 | 3,6 | such |
| Kanone (`lader`) | aufladend, großes Geschoss | 120 je Ladung, 2,6 s | 47 | 6,6 | Geschick, von Hand |
| *Vorschlag* Marker (`marker`) | markierend: Ziel nimmt 6 s lang +20 % Schaden von allem | 22 × 1,2 | 26 | 3,1 | Geschick |
| *Vorschlag* Querschläger (`prall`) | abprallend: 2 Abpraller an Rand, Gelände, Gegnern, je −25 % | 15 × 2,25 | 34 | 4,2 | Geschick |
| *Vorschlag* Blitzspule (`blitz`) | Kettenblitz: springt auf 2 Gegner im Umkreis 110, je 60 % | 14 × 2,1 | 29 | 4,5 | Geschick |
| *Vorschlag* Eis (Stoff) | verlangsamend/einfrierend (Zustand „kalt", 2.4) | 12 × 2,7 | 32 | 5,0 | Geschick |

Pistole 1 (37 Schaden) in Mission 1: ein Treffer für Drohne 7, Scherbe 5, Mine 6, Kamikaze 10, Stachel 10, Querläufer 14,
Jäger 20, Meteorit 26, Schütze 36; zwei für Spalter 40, Bollwerk 44, Minenleger 55, Geschütz 60; drei für Panzer 110; fünf
für das Brutschiff 150 – „fast alles mit einem Treffer, die Dicken 2–3". Entfällt die Pistole, übernimmt die Startwaffe
(Formgeber allein) dieses Profil.

**Projektilgeschwindigkeit** ist ein Wert jedes Bauplans, kein Baustein: Strahl = sofort; Geschosstempo = 560 × Profil ×
Bausteinfaktoren, begrenzt auf 250–1500. Schnell = leicht zu treffen; langsame Träger bekommen dafür Größe und Fläche.

Fusion, Stapel, Nutzlast (Felder `f`, `st`, `nutz`) am Beispiel:

| Baustein | in Fusion (Stapel 1) | je weiterem Stapel | als Nutzlast: Splitter … | Hitze |
|---|---|---|---|---|
| `kanone` | Schussfolge hoch (Handprofil) | Schussfolge ×1,25, Schaden je Schuss ×0,88 | kommen in zwei Wellen (0 s, 0,2 s) | ×1,10 je s |
| `gewehr` | zielt beim Abfeuern selbst | Umkreis +60, Durchschlag +1, Tempo +15 %, Schaden ×1,05 | zielen beim Entstehen (Umkreis 120, ×0,7), Durchschlag 1 | ×1,05 |
| `streu` | 3 Geschosse | +2 Geschosse, Salvenschaden ×1,08; zusätzlich je **Stufe** +2 (laufend); höchstens 15 | +2 Splitter (gleicher Gesamtschaden) | Salve ×1,08 |
| `laser` | Strahl bzw. schnelles Geschoss | Strahl: Breite +40 %, Schaden ×1,08. Geschoss/Blase: Tempo +30 %, Durchschlag +2 | doppelt so schnell, Durchschlag 2 | ×1,10 |
| `blase` | Explosion | Stapel 2: Radius +35 % und **Schrapnell** (6 einfache Splitter, zusammen 25 % des Treffers); danach Radius +20 %, +2 Splitter, +5 Prozentpunkte | explodieren (Radius 40) | ×1,10 |
| `flamme` | Brand | Brand je s ×1,5, Dauer +1 s; Kegel: Reichweite +15 % | setzen in Brand | ×1,10 |
| `welle` | Schaden ×1,15; pendelt/schwenkt | Ausschlag +30 %, abwechselnd links/rechts, Schaden ×1,08 | fliegen in Spiralen | ×1 |
| `drohne` | Geschoss/Blase: zielsuchend ×0,55, Tempo ×0,75. Strahl/Flamme: richtet sich aus ×0,7 | Wendigkeit +50 %, Tempo +15 %, Schaden ×1,05 | suchen ihr Ziel (×0,55) | ×1 |
| `marker` | Schaden ×0,85; direkte Treffer markieren. Mit `drohne`: **markersuchend** – lenkt nur auf Markierte, dafür ×0,85 statt ×0,55 | Dauer +3 s, Bonus +5 Prozentpunkte (20/25/30 %) | markieren 3 s | ×1 |
| `prall` | Schaden ×0,9; 2 Abpraller | +2 Abpraller, Schaden ×1,05 | prallen einmal ab | ×1,10 |
| `blitz` | Schaden ×0,8; 2 Sprünge zu 60 % | +1 Sprung, Umkreis +20 | springen einmal über | ×1,25 |
| Eis | Schaden ×0,85; Zustand „kalt" | Verlangsamung +10 Prozentpunkte, Kälteaufbau ×1,5 | verlangsamen | ×1,10 |
| `lader` | Superwaffe des übrigen Bauplans (6) | Ladung +35 % (Ladezeit ×1,2) | nicht erlaubt | siehe 6 |
| Startwaffe | – | – | einfache Splitter (billigste Nutzlast) | – |

### 2.3 Nutzlast und Splitter

- Jede Explosion des Trägers wirft Splitter: 4 bei Stapel 1 des explodierenden Bausteins, dann 6 / 8 / 10, begrenzt nach
  1.5. Ohne Nutzlast gibt es Splitter erst ab Stapel 2 (einfaches Schrapnell).
- **Nutzlastanteil** q = 0,5 × 1,2^−(n−1−m) (n = Stufe des Trägers, m = Stufe der Nutzlast): eine Stufe darunter tragen die
  Splitter zusammen 50 % des Trefferschadens, jede Stufe tiefer ÷1,2. Schaden je Splitter = Treffer × q ÷ Splitterzahl.
  Der Schaden hängt am Träger; die Nutzlast bestimmt **Verhalten**, Schadensart und Zustand der Splitter (Feld `nutz`).
- Sprengkopf 2 ◂ Sprengkopf 1 = „Explosionskopf mit explosiven Schrapnellen" (4 Splitter, jeder explodiert und zündet).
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

### 2.5 Ausschlüsse (`SP.PLAN.bann`: Paar + Meldungstext)

| Ausschluss (Beispiel) | Meldung |
|---|---|
| Startwaffe/Pistole als Zutat, solange es sie als eigene Waffe gibt | „Die Grundwaffe lässt sich stufen, bestücken und als Nutzlast einstecken." |
| `prall` + Strahl- oder Kegel-Formgeber, `prall` + `drohne` | „Strahlen und Flammen prallen nicht ab." / „Ein suchendes Geschoss prallt nicht ab." |
| Grenzen aus 1.5 überschritten | „Mehr passt in diese Waffe nicht." |
| Nutzlast ohne explodierenden Baustein | „Nur was explodiert, kann Splitter werfen." |
| Nutzlast aufladend, mit eigener Nutzlast oder Stapelsumme > 4 | „Zu groß für eine Nutzlast." |

Gegensätzliche Stoffe werden nicht ausgeschlossen, sondern gemischt (Eis + Feuer = Wasser, 1.2). Aufladend geht mit jeder
Waffe. **Reserve** (nicht eingeplant): abstandsabhängig, verweilend, seitwärts feuernd, speichernd, schildbrechend,
Geschosse abfangend – jede wäre ein weiterer Wirkungs-Baustein mit einer Datenzeile.

---

## 3. Benennung und Icon

**Name** = Vorsilben + Kernname + Stapelzusatz; Stufe und Nutzlast stehen getrennt.

| Teil | Regel |
|---|---|
| Kernname | Name des Handeintrags für Formgeber + Stoffe (+ Wirkungen, soweit der Eintrag sie nennt): Railgun, Photonengeschoss … Ohne Handeintrag: Stoffname + Trägername („Feuerstrahl", „Eisgeschoss"), Felder `nameStoff`, `nameForm`. |
| Vorsilben | je Wirkung ohne Handeintrag eine Vorsilbe (Feld `pre`) in der Reihenfolge von `BASE_ORDER`: Super-, Such-, Wellen-, Prall-, Blitz-, Markier- … Höchstens drei (Grenze 1.5). |
| Stapelzusatz | „+n", n = Zahl aller Zusatzstapel: „Railgun+2". Welche Bausteine gestapelt sind, zeigt die Bauplanzeile. |
| Stufe | hinter dem Namen bzw. als Eckmarke: „Railgun+2 · St. 4" |
| Nutzlast | kurz „◂ Sprengkopf 3", lang „mit Sprengkopf-3-Splittern" |
| Sondernamen | Tabelle `SP.TRAITS.names`, Schlüssel = Bauplan-Kennung, Vorrang vor der Regel. Enthält die laufenden Superwaffen-Namen (Nova-Salve `streu_lader`, Laserkanone, Plasmakanone, Feuerstoß …) und Meisterrezepte (4.1), z. B. `blase2_flamme` Schrapnellkopf. |

Abweichung von der laufenden Arbeit: Dort heißt `blase_flamme_lader` „Sprengkopf". Der Auftraggeber nennt `blase`+`flamme`
selbst Sprengkopf – deshalb heißt `explosiv` künftig **Sprengkopf** (Kennung bleibt), die Superwaffe **Sprengkanone**.

**Bauplanzeile** (Detailblatt, Werkbank, Testgelände): Mini-Icons der Bausteine in fester Reihenfolge (Formgeber, Stoffe,
Wirkungen), je Stapel ein Punkt darunter, dann „◂" und die Bauplanzeile der Nutzlast. Sie ist die vollständige, immer
lesbare Beschreibung; der Name darf kürzen.

**Icon** (weiter die echten Geschosse, `gfx.drawWeaponIcon`):

| Merkmal | Darstellung |
|---|---|
| Träger | Grundform (Kugel, Blase, Strahl, Kegel, Feld) |
| Stoff | Farbe und Füllung (Feld `color`) |
| Wirkungen | je Baustein sein Erkennungszeichen (`look`), wie heute Nadel, Raute, Punktspur, umkreisende Punkte … |
| Stapel | Erkennungszeichen wiederholt/kräftiger (höchstens 3 sichtbar); unter dem Icon je Zusatzstapel ein Punkt (höchstens 5) |
| Nutzlast | Mini-Icon der Nutzlast unten rechts (40 %) |
| aufladend | Ring um das Icon |
| unbekanntes Rezept | Umriss des Trägers mit „?" (4.2) |

---

## 4. Rezepte: entdecken, Rezeptbuch, Händler

Vorgabe: Rezepte sind nicht mehr vorab sichtbar. Man kombiniert von Hand; was einmal funktioniert hat, ist sichtbar und
lässt sich automatisch bauen. Der Händler verkauft immer 10 unbekannte Rezepte zum gleichen, niedrigen Preis.

### 4.1 Was ein Rezept ist

- **Rezept = Menge verschiedener Bausteine**, unabhängig von Stufe, Stapelhöhe und Nutzlast. Rezeptkennung = kanonische
  Bauplan-Kennung mit allen Stapeln 1 – also genau die heutigen Kennungen (`rail`, `explosiv`, `gewehr_laser_drohne`).
  Jeder Bauplan mit mindestens zwei verschiedenen Bausteinen gehört zu genau einem Rezept.
- **Varianten** eines Rezepts: höhere Stapel, andere Stufe, mit Nutzlast. Wer das Rezept kennt, sieht alle Varianten in
  der Vorschau.
- **Meisterrezepte**: einzelne Varianten mit Sondernamen und eigenem Bucheintrag (Kennung mit Stapel bzw. Nutzlast-Art,
  z. B. `blase2_flamme` Schrapnellkopf, `explosiv+explosiv` Sprengkopf mit Sprengsplittern). Liste in den Daten
  (`SP.REZEPTE.meister`), Inhalt von `CRAFTING.md`; Größenordnung 20–40.
- **Rezeptliste** (zählbar, für Buch und Händler): alle gültigen Zweier- und Dreier-Mengen plus Meisterrezepte. Bei 12–14
  Grundbausteinen sind das **300–400** (mit den 13 Beispiel-Bausteinen: 75 Zweier + rund 250 Dreier + Meister).
  `CRAFTING.md` darf Mengen aus der Liste streichen (`SP.REZEPTE.ohne`), sie bleiben baubar, zählen aber nicht mit.
  Rezepte mit vier und mehr verschiedenen Bausteinen stehen nicht auf der Liste: Man entdeckt sie nur von Hand, sie
  erscheinen danach im Buch unter „Eigene Funde".
- **Grundregeln sind keine Rezepte** und von Anfang an im Buch erklärt: zwei gleiche → nächste Stufe; Teilen; Baustein
  herauslösen; Nutzlast einstecken.

### 4.2 Entdecken an der Werkbank

Zwei Felder A und B, dazwischen das Ergebnisfeld. Die Vorschau hängt davon ab, was der Spieler kennt:

| Fall | Vorschau | kostet |
|---|---|---|
| Ergebnis ist Grundregel oder Variante/Rezept, das bekannt ist | volles Ergebnis: Icon, Name, Bauplanzeile, Kennzahlenvergleich vorher → nachher; Knopf „Herstellen" | nichts |
| gültig, Rezept **unbekannt** | Umriss des Trägers mit „?", Text „Das passt zusammen – Ergebnis unbekannt"; kein Name, keine Werte; Knopf „Ausprobieren" | nichts |
| ungültig | „Diese beiden passen nicht zusammen" + Grund aus 2.5; Felder bleiben belegt | nichts, verbraucht nichts |

- „Ausprobieren" stellt die Waffe her und **deckt das Rezept auf** (Einblendung „Neues Rezept: Railgun", Klang, Eintrag im
  Buch). Gefällt das Ergebnis nicht: „Baustein herauslösen" gibt alles verlustfrei zurück – Probieren ist nie eine Falle.
- Beim Ziehen im Inventar gelten dieselben Etiketten (`UIUX.md` A2): „→ Stufe 3", „Fusion: Railgun", „Fusion: ?",
  „Nutzlast"; Ungültiges ist abgedunkelt. Dass zwei Waffen *passen*, darf man also sehen – die Entdeckerfreude liegt im
  *Was*, nicht im Durchprobieren von Sackgassen.
- Bekannt wird ein Rezept durch: selbst herstellen, beim Händler kaufen, oder eine Waffe dieses Rezepts auf irgendeinem
  Weg besitzen (Grundsatz **„Besitz = bekannt"**, gilt auch für künftig droppende Fusionswaffen). Zerlegen verrät deshalb
  nichts Neues.

### 4.3 Rezeptbuch und automatisches Bauen

- Reiter **Rezeptbuch** (ersetzt „Rezepte"): nur bekannte Rezepte als Kacheln mit Icon, Name, Zutaten als Mini-Icons;
  Zähler „bekannt n von N" über die Rezeptliste; Filter über Baustein-Icons (`UIUX.md` A3). Abschnitt „Jetzt baubar" oben.
  Unbekannte erscheinen nicht – auch nicht als Platzhalter.
- **Automatisch bauen:** Antippen eines bekannten Rezepts öffnet das Blatt mit Stufenwahl (alle Stufen, für die von jedem
  Baustein eine freie Grundwaffe dieser Stufe im Inventar liegt; Vorgabe: die höchste) und „Bauen". Ein Tipp führt alle
  nötigen Fusionsschritte aus. Mehrfach bauen = erneut tippen. Meisterrezepte bauen ihre Stapel mit, Nutzlast-Meisterrezepte
  setzen die höchste passende vorhandene Nutzlast ein. Zutaten werden nicht automatisch hochgestuft; ausgerüstete Waffen
  werden nie verbraucht.
- Detailblatt einer Waffe: „Fusioniert mit:" zeigt für Inventarpartner bekannte Ergebnisse mit Icon, unbekannte als „?".

### 4.4 Händler

- Reiter **Händler** (bisher „Kaufen"): oben die Grundwaffen wie bisher, darunter **genau 10 Rezepte**, die der Spieler
  nicht kennt. Kachel zeigt Name, Icon und Zutaten – man sieht, was man kauft.
- **Preis:** einheitlich 200 Credits (V, `SP.REZEPTE.price`) – weniger als die billigste Grundwaffe (350); nach Mission 1
  (rund 720 Credits) sind zwei bis drei Rezepte drin, später ist der Preis Kleingeld. Alle 350 Rezepte zu kaufen kostete
  70.000 – Kaufen ist Abkürzung, Entdecken der Normalweg.
- **Was erscheinen darf:** nur Rezepte der Rezeptliste, deren Bausteine alle freigeschaltet sind. Auswahl: 6 von 10 aus
  Rezepten, deren Bausteine der Spieler alle besitzt (sofort baubar), 4 beliebige; Zweier vor Dreiern vor Meisterrezepten,
  solange Zweier unbekannt sind (mindestens 5 Zweier).
- **Wechsel:** Nach jedem beendeten Flug (Sieg oder Niederlage) wird neu gezogen. Ein gekauftes oder inzwischen selbst
  entdecktes Rezept wird sofort durch ein neues ersetzt – es sind immer 10, solange genug unbekannte da sind.
- **Weniger als 10 unbekannte:** alle verbleibenden zeigen; bei null der Text „Du kennst alle Rezepte des Händlers".
- Ein gekauftes Rezept ist sofort im Buch sichtbar und automatisch baubar; die Waffe selbst kauft man nicht mit.

---

## 5. Schlüssel, Spielstand, Drops, Testgelände, Werkstatt

### 5.1 Schlüssel

```
schlüssel := bauplan ":" stufe [":" feuerrate ":" krit] ["+" bauplan ":" stufe]
bauplan   := handkennung | teil ("_" teil)*        teil := bausteinkennung [2|3|4]
```

- Kanonisch: Bausteine in `BASE_ORDER`, Stapelhöhe als Ziffer am Baustein (`blase2_flamme`). Sind alle Stapel 1 und gibt es
  für die Menge eine Handkennung, gilt diese (`rail`, `explosiv`) – wie heute. Alle heutigen Kennungen (Grundwaffen,
  Handfusionen, erzeugte wie `gewehr_laser_drohne`, laufende wie `streu_lader`) sind damit bereits kanonisch.
- Stoffe, Formgeber und Wirkungen stehen gleichberechtigt in derselben Liste; ihre Art steht in den Daten, nicht im
  Schlüssel. „aufladend" und Träger werden abgeleitet und nicht gespeichert.
- Beispiele: `gewehr:2:3:1` · `gewehr_laser2_blase:4` · `explosiv:6+explosiv:3` · `blase_flamme_lader:6:0:2+explosiv:3`.
- Die Nutzlast trägt keine Upgrades (sie wandern beim Einstecken zurück ins Inventar).
- `SP.parseKey` → `{ id, lvl, rate, crit, pay: { id, lvl } | null }`, nimmt nicht kanonische Schreibweisen an
  (`gewehr_laser` → `rail`), `null` bei Regelverstoß. `SP.key(id, lvl, rate, crit, pay)` schreibt kanonisch.
- Inventar unverändert `save.inv[schlüssel] = Anzahl`: gleiche Waffen stapeln sich von selbst. Sortierung: Zahl der
  Bausteine, Kennung, Stufe.
- `BASE_ORDER` wird nur hinten ergänzt. `SP.MODULES` enthält nur Grundbausteine und Handeinträge; alles andere liefert
  `SP.weaponDef(id)` bei Bedarf (mit Zwischenspeicher). Niemand zählt mehr „alle Waffen" auf.

### 5.2 Spielstand

Neue Felder (Vorgabe in `fresh()`, Übernahme in `normalize()`; `v` bleibt 3, alte Schlüssel sind gültige neue Schlüssel):

| Feld | Inhalt | neuer Spieler |
|---|---|---|
| `recipes` | `{ rezeptkennung: 1 }` – bekannte Rezepte und Meisterrezepte | leer; nur die Grundregeln sind erklärt |
| `offer` | Liste von bis zu 10 Rezeptkennungen des Händlers | beim ersten Öffnen gezogen |

**Umwandlung alter Stände:**

| Alt | wird zu |
|---|---|
| Grundwaffen, Handfusionen, erzeugte Fusionen ohne `rakete` | unverändert |
| `rakete` | `explosiv` (Sprengkopf) gleicher Stufe – laufend, `SP.migrateId` |
| 36 Fusionen mit `rakete` | dieselbe Waffe ohne den Raketen-Baustein, gleiche Stufe und Upgrades – laufend. **Zusatz:** je umgewandelter Waffe eine Energieblase gleicher Stufe ins Inventar, damit kein Wert verloren geht |
| künftig entfallende oder umgedeutete Grundbausteine (Pistole, Laser als Stoff + Formgeber …) | allgemeine **Ersatztabelle** `SP.PLAN.ersatz = { alteKennung: neuerBauplan }`, angewandt auf jeden Baustein eines Schlüssels. Auflage: gleiche Stufe, Stapelsumme mindestens wie vorher. Inhalt liefert `CRAFTING.md`. |
| bekannte Rezepte | alle Rezepte der Waffen in Inventar und Plätzen (samt Nutzlast) nach der Umwandlung. Was der Spieler früher einmal besaß, ist nicht gespeichert und gilt als unbekannt. |
| unbekannte oder ungültige Schlüssel | entfallen wie heute |

Selbsttest: jede der 130 alten Kennungen auf Stufe 1 und 10 ergibt einen gültigen Schlüssel und ein bekanntes Rezept.

### 5.3 Drops

Unverändert droppen nur freigeschaltete **Grundwaffen** nach der Stufentabelle, nie Stufe 10. Sollte später eine
Fusionswaffe droppen, schaltet sie ihr Rezept frei („Besitz = bekannt"). Mit mehr Grundbausteinen finden sich seltener
Paare; Vorschlag (V, Entscheidung Balancing): 60 % der Waffen-Drops ziehen aus den Bausteinen der ausgerüsteten Waffen.

### 5.4 Testgelände

Entwicklerhilfe, darf alles, kennt keine Rezepte und speichert nichts. Statt einer Waffenliste ein **Baukasten** je Platz:
Reihe aller Baustein-Icons mit Stapelzähler (Antippen +1, beim Höchstwert → 0), Stufe 1–10, Schalter „Nutzlast" (derselbe
Baukasten für die Nutzlast). Darunter live: Name, Bauplanzeile, Kennzahlen, bei Regelverstoß der Meldungstext. Dazu
„Zuletzt benutzt" (8 Kacheln) und der Adressparameter `mods=` mit Schlüsseln wie bisher.

### 5.5 Werkstatt (abgestimmt mit `UIUX.md` A1–A3)

| Reiter | Inhalt |
|---|---|
| Inventar | wie A1; Kacheln zeigen zusätzlich Stapelpunkte, Nutzlast-Mini-Icon, Ladering |
| **Werkbank** | Felder A und B, Ergebnisfeld nach 4.2; darunter das Inventar zum Antippen |
| **Rezeptbuch** | 4.3; ersetzt die Rezeptwand und „Alle 120 anzeigen" aus A3 |
| **Händler** | Grundwaffen und 10 Rezepte, 4.4; Kauf erst im Blatt (A3) |

Grundlage ist eine Funktion ohne Nebenwirkung: `SP.combine(ka, kb)` →
`{ ok, op: 'stufe' | 'fusion' | 'stapel' | 'nutzlast', key, recipe, known, why }`. A2s `dropResult(src, dst)` ruft sie
auf. Detailblatt einer Waffe: Bauplanzeile, „Teilen", „Baustein herauslösen" (Antippen in der Bauplanzeile), „Nutzlast
ausbauen", „Fusioniert mit:".

---

## 6. Superwaffen

- **aufladend** ist ein Baustein mit Feld `lade` (heute `lader`, Grundwaffe Kanone). Jeder Bauplan damit ist die Superwaffe
  des übrigen Bauplans; die Nova-Salve ist `streu` + `lader` und entsteht nur so.
- **Auslösen:** Unten liegen bis zu 5 große runde Knöpfe, einer je Waffenplatz. Normale Waffe: an/aus. Aufladende Waffe:
  Der Ring füllt sich sichtbar; ist er voll, löst Antippen aus (Tasten 1–5). Eine volle Ladung bleibt stehen; überhitzt
  löst nichts aus. Die Hitze der Ladung fällt beim Auslösen an. Der Co-Pilot löst von selbst aus, sobald geladen und ein
  Ziel da ist.
- **Ladung** (laufende Formel): Ladezeit t = 3 s × √(Stärke des übrigen Bauplans relativ zum Grundschuss), begrenzt auf
  2,4–6 s. Eine Ladung = Dauerfeuer-Schaden des übrigen Bauplans über t × 1,25; Hitze = 0,8 × dessen Hitze über t.
- **Form der Entladung** nach Träger und Wirkungen (laufend, Tabelle `TRAITS.base.lader`): Strahl = breiter Strahlstoß;
  Kegel = Feuerstoß; mit Mehrfachschuss = Rundum-Salve; mit Schnellfeuer = Geschosshagel; zielsuchend = Schwarm; Welle =
  Front; sonst ein großes Geschoss. Schadensart und Zustände kommen vom Stoff.
- **Wachstum – schlicht → heftig.** Superpunkte P = Stufe + 2 × (Lade-Stapel − 1) + (Zahl verschiedener Bausteine − 2).
  Für eine Zweier-Superwaffe ist P = Stufe (deckt sich mit den laufenden Ausbaustufen ab Stufe 4 und 7).

| Ausbaustufe | ab P | Wirkung (Dauerschaden gegen ein Einzelziel bleibt 1,25×) |
|---|---|---|
| 1 | – | gebündelter Schuss der Waffe, sonst nichts |
| 2 | 4 | größer/breiter ×1,25, Geschosszahl bzw. Salve ×1,5, Explosionsradius ×1,35 (mindestens 40), Ladezeit und Ladung ×1,15 |
| 3 | 7 | ×1,5 / ×2 / ×1,8 (mindestens 70), Ladezeit ×1,3; 3 Nachexplosionen je Treffer (je 35 %), Zustand des Stoffs auf allem im Radius |
| 4 (neu) | 10 | 5 Nachexplosionen; **Kettenreaktion**: jeder Gegner, der an der Ladung stirbt, explodiert mit 20 % seiner Lebenspunkte als Flächenschaden (einmal, ohne Splitter) |

  Auflage an die laufende Umsetzung: Nachexplosionen und Kettenreaktion treffen das auslösende Ziel nicht – sonst verdoppelt
  Ausbaustufe 3 den Einzelzielschaden.
- **Lade-Stapel:** je Stapel Ladung +35 % bei Ladezeit ×1,2 (Dauerschaden +12 %), +2 Superpunkte.
- **Mit Nutzlast** (nur explodierende Baupläne): Splitterzahl verdoppelt, höchstens 24 je Ladung; q wie in 2.3.

---

## 7. Balance

### 7.1 Formeln

```
Treffer     D = 10 × d_Profil × ∏ f_Baustein × ∏ s_Stapel × 1,2^(Stufe−1) × Schiff
Schussfolge R = 3 × r_Profil × ∏ Stapelfaktoren × (1 + 0,15 × Feuerrate-Upgrades) × Schiff
Geschosse   N = N_Profil + Zuschläge aus Stapeln (und je Stufe bei Mehrfachschuss), höchstens 15;
                Salvenschaden und Salvenhitze bleiben dabei gleich (× 1,08 je Zusatzstapel)
DPS         = D × R × N × (1 + Krit)
Hitze/s     = H_Träger × h_Profil × R × N × ∏ h_Baustein × ∏ h_Stapel × (1 + 0,3 × q)
Splitter    = D × q ÷ Zahl,  q = 0,5 × 1,2^−(n−1−m)   (Schrapnell ohne Nutzlast: q = 0,25 + 0,05 je weiterem Stapel)
Superwaffe:   t = begrenzt(3 × √rel, 2,4, 6) × 1,2^(Lade-Stapel−1) × Ausbaufaktor
              Ladung = DPS_auto × t × (1,25 + 0,10 × (Lade-Stapel−1));  Hitze je Ladung = 0,8 × Hitze_auto × t × Ausbaufaktor²
Am Gegner:    Schaden × anf[Schadensart] × ∏ mal der Zustände × (1 + Markierbonus), begrenzt auf 0,25–3
Kosten      K = k × 2^(n−1) + j × 2^(m−1)   (in Grundwaffen der Stufe 1)
```

Profilwerte: Handeintrag, sonst Formgeber/roher Stoff. Bausteinwerte: Felder `f`, `st` (2.1). H je Träger: `SP.HEAT`.

**Zielfaktor** (Feld `ziel`; es gilt der kleinste zutreffende, nie das Produkt):

| Zielart | Faktor | Beispiele |
|---|---|---|
| Geschick | 1,0 | Pistole/Startwaffe, Schnellfeuer, alle Superwaffen |
| markersuchend | 0,85 | zielsuchend + markierend – verlangt erst einen eigenen Treffer |
| zielt selbst | 0,7 | Scharfschützengewehr, Strahl/Kegel mit Zielsuche |
| zielsuchend | 0,55 | Geschosse/Blasen mit Zielsuche |
| roher Stoff (trifft alles ohne Zielen) | ≤ 0,25 je Ziel | unfokussiertes Licht |
| Folgewirkung von selbst | 0,6 je Kettensprung · −25 % je Abpraller · Splitter nach q | |

Nachweis an den Grundwaffen: Pistole 41 DPS > Scharfschützengewehr 27 (0,66) > Suchdrohnen 18 (0,43).

**Stapelregel:** Ein Zusatzstapel kostet bei k Bausteinen das (k+1)/k-Fache; eine Stufe kostet das Doppelte für ×1,2. Stapel
dürfen den Dauerschaden deshalb höchstens um 10 % heben und bringen stattdessen Wirkungsart: Fläche, Durchschlag,
Reichweite, Abpraller, Sprünge, Zustandsstärke. Die Hitze steigt je Stapel mit.

### 7.2 Zehn Beispielbaupläne (heutige Waffen, austauschbar)

Vanguard, ohne Upgrades und Krit, Anfälligkeit 1. „DPS Schwarm" rechnet Splitter mit 40 % Trefferquote; Flächen- und
Brandschaden sind nicht eingerechnet. Kosten in Grundwaffen der Stufe 1.

| # | Bauplan | Treffer × Schuss/s × Geschosse | DPS Einzelziel | DPS Schwarm | Hitze/s | Kosten | Urteil |
|---|---|---|---|---|---|---|---|
| 1 | Pistole 1 | 37 × 1,11 | 41 | 41 | 5,1 | 1 | Maßstab; 1 Treffer für fast alles |
| 2 | Scharfschützengewehr 1 | 45 × 0,6 | 27 | 27 | 4,1 | 1 | zielt selbst → 0,66 der Pistole |
| 3 | Suchdrohnen 1 | 8,5 × 2,1 | 18 | 18 | 3,6 | 1 | sucht selbst → 0,43 |
| 4 | Streulauf 3 | 3,7 × 3 × 7 | 78 | 78 | 15,3 | 4 | = Streulauf 1 × 1,44; mehr Fächer, gleiche Hitze |
| 5 | Railgun 4 (`gewehr`+`laser`) | 29,4 × 3 | 88 | 88 (durchdringt) | 9,0 | 16 | Handprofil × 1,73 |
| 6 | Such-Wellen-Railgun 5 | 28,4 × 3 | 85 | 85 | 9,0 | 64 | 4-facher Preis von #5, weniger Schaden: Bequemlichkeit kostet |
| 7 | Sprengkopf 1 (`blase`+`flamme`) | 19 × 2,55 | 48 | 48 + Fläche 70 | 6,3 | 2 | Handprofil |
| 8 | Schrapnellkopf 1 (`blase2_flamme`) | 19 × 2,55, 6 Splitter zu 0,8 | 48 | 53 | 6,9 | 3 | +50 % Kosten für +10 % und Radius 95: unter dem Wert einer Stufe |
| 9 | Sprengkopf 2 ◂ Sprengkopf 1 | 22,8 × 2,55, 4 Splitter zu 2,85 (explodieren) | 58 | 70 | 7,2 | 6 | Schwarm-DPS wie Sprengkopf 3 (70, Kosten 8), Einzelziel schwächer |
| 10 | Sprengkanone 6 ◂ Sprengkopf 3 (`blase_flamme_lader:6+explosiv:3`) | 747 je Ladung alle 5,0 s, Radius 200, 8 Splitter zu 32 | 151 | 172 | 7,2 (36 je Ladung) | 104 | Ausbaustufe 3 (P = 7). Vergleich Panzerbrecher 6: 167 DPS Dauerfeuer bei Kosten 96 |

Rechnung zu #10: Sprengkopf 6 im Dauerfeuer 48,45 × 1,2⁵ = 120,6 DPS. Ladezeit 3 × √1,615 = 3,81 s, Ausbaustufe 3 ×1,3 =
4,96 s. Ladung 120,6 × 4,96 × 1,25 = 747. Nutzlast: q = 0,5 ÷ 1,2² = 0,35 → 259 Schaden auf 8 Splitter. Hitze je Ladung
6,29 × 3,81 × 0,8 × 1,69 × 1,10 = 36 von 100.

Befund: Nichts entartet. Zielhilfen kosten 30–45 % Schaden; Stapel und Nutzlast liegen unter dem Wert einer Stufe für das
gleiche Material und wirken nur über Fläche; die Superwaffe hält genau das 1,25-Fache ihrer Automatik-Waffe und kostet eine
Hand am Knopf sowie Hitzespitzen (ein Drittel bis die Hälfte des Balkens je Ladung). Elemente verschieben den Schaden je
Gegner um höchstens ×3 bzw. ÷4, im Missionsmittel um höchstens +15 %.

Markierung (Überschlag): Ein Platz mit Marker 1 macht selbst 26 statt 41 DPS, hebt aber auf dem markierten Ziel vier andere
Waffen um 20 % – gegen Bosse etwa 1,4 Plätze wert, gegen Schwärme etwa 0,7.

### 7.3 Anschluss an die Fortschrittsrechnung (`BALANCE.md` 6)

- Stufe n = 2^(n−1) Grundwaffen bleibt; ein Bauplan kostet k × 2^(n−1). Angebot bis Kampagnenende 5800–7300.
- Bisheriges Ziel: zwei Zweier auf Stufe 10 und drei Dreier auf Stufe 9 = 4352.
- Neues übliches Endziel: fünf Baupläne mit vier Bausteinen auf Stufe 9 = 5120, mit drei Nutzlasten (zwei Bausteine,
  Stufe 7) 5504 – am unteren Rand des Angebots. Mehr Grundbausteine heißt mehr übrig bleibende Einzelstücke; deshalb der
  Drop-Vorschlag aus 5.3 oder `WEAPON_DROP.chance` 0,5 → 0,6.
- Der größte denkbare Bauplan (Summe 8, Stufe 10, Nutzlast Summe 4, Stufe 9) kostet 5120 – so viel wie die ganze übliche
  Bewaffnung. Die Kosten sind die eigentliche Bremse; die Grenzen in 1.5 schützen Lesbarkeit und Rechenlast.
- Rezepte belasten die Kasse kaum: 200 je Stück gegen Einnahmen von 720 (M1) bis 7350 (M6) je Flug.
- Die Handprofile mit `gewehr` sind noch auf das alte Gewehr austariert und zielen jetzt selbst; sie müssen mit Zielfaktor
  0,7 nachgezogen werden (Aufgabe Balancing).

---

## 8. Aufgaben für Umsetzer

Reihenfolge W1 → W6, nach der laufenden Arbeit. Jede Aufgabe ist für sich abgeschlossen, danach ist das Spiel spielbar.
W1–W3 und W6 brauchen `CRAFTING.md` nicht (sie laufen mit den heutigen Bausteinen); W4 und W5 setzen dessen Inhalt um.
Für alle: `powershell -ExecutionPolicy Bypass -File tools\pruefen.ps1`; `?selftest=1` ohne Fehler; ändern sich Werte,
`tools\soll.txt` neu schreiben und im Bericht nennen. Zahlen und Tabellen nur in `js/data/*`.

### W1 – Bauplan im Modell, datengetrieben (ohne neues Verhalten im Flug)

- **Ziel:** Kennungen mit Stapeln; Regeln aus 1.2–1.5 als Tabellen; Waffenprofil aus Handeintrag oder Regel. Kein fester
  Gesamtkatalog mehr.
- **Dateien:** `js/data/weapons.js` (`art`, `f`, `st`, `ziel` an den heutigen Bausteinen; `SP.PLAN`: `traeger`, `misch`,
  `bann`, `ersatz`, Grenzen); neue Datei `js/model/plan.js` (mit dem Architekten abstimmen, sonst in `catalog.js`):
  `SP.planOf(id)`, `SP.planId(plan)`, `SP.weaponDef(id)`, `SP.planName(id)`, `SP.combine(ka, kb)`; `js/model/catalog.js`
  (`parseKey`/`key` nach 5.1; die `make`-Schleifen entfallen; `fusionOf`/`fusionRoutes` als dünne Hüllen);
  `js/model/stats.js` (`buildWeapon` über `weaponDef`, Stapelfaktoren); `js/model/inventory.js` (`fuse` über `combine`,
  neu `extract(k, baustein)`; `unfuse` ruft `extract`); `js/model/actions.js` (`act.fusePair`, `act.extract`);
  `js/model/save.js` (Ersatztabelle in `normalize`); `js/ui/workshop.js` nur so weit, dass Ziehen `combine` nutzt.
- **Abgrenzung:** keine Nutzlast, keine Rezepte, keine neuen Bausteine, keine neue Oberfläche.
- **Abnahme:** Selbsttest: (1) alle 130 alten Kennungen ladbar; (2) `rail:1`+`photon:1` → `gewehr_laser2_blase:1`;
  (3) `streu:1`+`streu:1` → `streu:2`, nie `streu2`; (4) `extract` kehrt jede Fusion um, Summe der Grundwaffen bleibt
  gleich; (5) jedes Paar aus `bann` liefert sein `why`; (6) Stapelsumme 9 wird abgelehnt; (7) Dauerschaden mit Zusatzstapel
  ≤ 1,10 × ohne, für alle Handprofile × jeden Baustein; (8) `parseKey('gewehr_laser:1').id === 'rail'`; (9) die
  Trägertabelle ergibt für alle 35 Handfusionen deren `form`. Zeitraffer aller Missionen gewonnen. Standbild
  `?view=werkstatt&mods=rail,photon,gewehr_laser2_blase:2`.

### W2 – Rezepte: Werkbank, Rezeptbuch, Händler, Namen und Icons

- **Ziel:** Abschnitte 3, 4 und 5.5.
- **Dateien:** `js/data/weapons.js` (`SP.REZEPTE`: `price`, `meister`, `ohne`); `js/model/plan.js` (`SP.recipeOf(id)`,
  `SP.recipeList()`, `SP.recipeBuildLevels(rid)`); `js/model/save.js` (`recipes`, `offer`, Umwandlung nach 5.2);
  `js/model/inventory.js` (`invAdd` trägt das Rezept ein – „Besitz = bekannt"; `buildRecipe(rid, lvl)`; `rollOffer()`);
  `js/model/actions.js` (`act.buyRecipe`, `act.buildRecipe`; `missionEnd` zieht das Angebot neu; neue Gründe `known`,
  `nooffer`); `js/ui/workshop.js` (Reiter Werkbank, Rezeptbuch, Händler; `dropResult`; Einblendung „Neues Rezept");
  `js/gfx/shots.js` (`drawWeaponIcon`: Stapelpunkte, „?"-Umriss); `css/style.css`; `js/dev.js` (Adressparameter
  `recipes=alle|keine|a,b`).
- **Abgrenzung:** keine Regel- oder Wertänderung an Waffen. Baut auf `UIUX.md` A1 auf; fehlt A1, in der heutigen Seite.
- **Abnahme:** Selbsttest: neuer Stand kennt kein Rezept; `fuse` deckt auf; `offer` hat 10 unbekannte, freigeschaltete,
  verschiedene Einträge, mindestens 5 Zweier; Kauf kostet 200, rückt nach, bei zu wenig Credits `why: 'credits'`; mit 7
  unbekannten zeigt das Angebot 7; alter Stand mit `rail:2` kennt `rail`; `buildRecipe('kugelhagel', 2)` verbraucht genau
  drei freie Grundwaffen der Stufe 2 und nie ausgerüstete; `planName` für 20 feste Baupläne, nie länger als 34 Zeichen.
  Standbilder 520×900 und 1200×800: Werkbank mit unbekanntem Ergebnis („?"), mit bekanntem (Kennzahlenvergleich), mit
  ungültigem Paar; Rezeptbuch mit drei Einträgen; Händler mit 10 Rezepten.

### W3 – Nutzlast und Splitter

- **Ziel:** Abschnitt 2.3: Schlüssel mit „+", Einstecken/Ausbauen, Schrapnell ab Stapel 2, Splitter im Flug.
- **Dateien:** `js/model/catalog.js` (Schlüssel), `js/model/plan.js` (`combine` → `op: 'nutzlast'`), `js/model/
  inventory.js` (`load`, `unload`; Nutzlast wandert bei `consume` zurück), `js/model/actions.js` (`act.load`,
  `act.unload`), `js/model/stats.js` (`w.split = { n, dmg, … }` aus Feld `nutz`), `js/game/combat.js` (Splitter bei
  Explosion, Grenzen aus 1.5), `js/gfx/shots.js`, `js/gfx/fx.js`, `js/ui/workshop.js` (Etikett, Mini-Icon, Knopf).
- **Abnahme:** Selbsttest: `explosiv:2`+`explosiv:1` → `explosiv:2+explosiv:1`; `unload` gibt beide zurück; Nutzlast in
  `rail:2` abgelehnt; q für (6, 3) = 0,347; Splitter je Salve ≤ 24 bei `streu4_blase_flamme`. Zeitraffer Testgelände 60 s
  mit fünf × `streu_blase_flamme:5+explosiv:4`: nie mehr als 260 eigene Geschosse, Bildzeit im Bericht. Standbild
  `?test=1&mods=explosiv:2+explosiv:1` im Moment der Explosion.

### W4 – Schadensarten, Zustände, Anfälligkeit; Stoffe und Formgeber laut `CRAFTING.md`

- **Ziel:** Abschnitt 2.4 im Flug; die Grundbausteine, Träger- und Mischtabelle aus `CRAFTING.md` als Daten; Ersatztabelle
  für entfallende Kennungen.
- **Dateien:** `js/data/weapons.js` (Bausteine, `SP.SCHADEN`, `SP.PLAN.*`), `js/data/balance.js` (`SP.ZUSTAND`),
  `js/data/world.js` (`anf`, `immun`), `js/game/combat.js` (Schadensformel, Zustände auflegen/ablaufen; „brennend" zieht
  in die Tabelle um), `js/game/enemies.js` und `js/game/bosses.js` (Tempo und Feuer achten auf verlangsamt/gefroren),
  `js/gfx/enemies.js` und `js/gfx/fx.js` (Zustandszeichen), `js/gfx/shots.js` (neue Träger), `js/audio.js`.
- **Abgrenzung:** Wirkungs-Bausteine folgen in W5.
- **Abnahme:** Selbsttest: Gesamtfaktor am Gegner bleibt in 0,25–3; gleiche Zustände addieren nicht; Boss friert nie ein;
  Mischtabelle symmetrisch; jede Kennung der Ersatztabelle ergibt einen gültigen Bauplan gleicher Stufe mit mindestens
  gleicher Stapelsumme; Missionsmittel der Anfälligkeit je Schadensart in 0,9–1,15 für alle Missionen. Zeitraffer aller
  Missionen mit der Startwaffe gewonnen. Standbilder: je Zustand ein Gegner.

### W5 – Neue Wirkungen: markierend/markersuchend, abprallend, Kettenblitz (und was `CRAFTING.md` ergänzt)

- **Ziel:** die Wirkungs-Bausteine mit Fusion, Stapel und Nutzlast-Verhalten.
- **Dateien:** `js/data/weapons.js`, `js/game/combat.js` (Zielwahl bevorzugt Markierte; Abprallen an Rand, Gelände, Gegner;
  Kettensprung als Soforttreffer ohne Geschoss), `js/game/terrain.js` (Abprallwinkel), `js/gfx/shots.js`, `js/gfx/fx.js`
  (Blitzbogen), `js/gfx/enemies.js`, `js/audio.js`.
- **Abnahme:** Selbsttest: Markierbonus 20/25/30 % je Stapel, zwei Marker addieren nicht; markersuchendes Geschoss lenkt
  ohne Markierung nicht; Abpraller-Schaden 100/75/56 %; Sprünge 2/3/4 je Stapel zu je 60 %; gebannte Paare abgelehnt.
  Zeitraffer Mission 2 und 3 mit je einer neuen Waffe plus zwei Startwaffen gewonnen. Standbilder: markierter Gegner,
  Abpraller am Gang-Gelände, Blitzkette über drei Gegner. Kein Raketen-Aussehen.

### W6 – Superwaffen im Bauplan, Testgelände-Baukasten, Nachmessung

- **Ziel:** Abschnitt 6 vollständig (beliebiger Bauplan, Lade-Stapel, Superpunkte, Ausbaustufe 4, Nutzlast); Abschnitt 5.4;
  danach Messung.
- **Dateien:** `js/data/weapons.js` (`TRAITS.base.lader`: `tiers` nach P, Stufe 4), `js/model/plan.js` (`superOf` auf
  `weaponDef` des Bauplans ohne Lade-Baustein), `js/model/stats.js`, `js/game/combat.js` (Nachexplosionen ohne auslösendes
  Ziel, Kettenreaktion), `js/ui/hud.js` (Ladering je Knopf), `js/ui/testpanel.js` (Baukasten), `tools/balance/bal.js`
  (Tabelle für Baupläne).
- **Abnahme:** Selbsttest: Dauerschaden jeder Superwaffe = 1,25 × Automatik (±2 %) in allen Ausbaustufen; P-Schwellen
  4/7/10; die zehn Baupläne aus 7.2 liefern die Tabellenwerte (±3 %). Zeitraffer aller Missionen gewonnen. Standbilder:
  Sprengkanone 6 ◂ Sprengkopf 3 beim Einschlag; HUD mit zwei Laderingen; Testgelände-Baukasten mit `blase2_flamme`.
  Danach Auftrag an Balancing (Handprofile mit `gewehr`, Drop-Vorschlag, Rezeptpreis) und an den Anforderungs-Agenten
  (`SPIELDEFINITION.md` Abschnitte 8–10).

---

## 9. Annahmen, offene Punkte, Menschen-Urteil

**Annahmen (selbst entschieden):**

1. Zwei identische Waffen gleicher Stufe ergeben immer eine Stufe; Stapel entstehen nur aus verschiedenen Waffen.
2. Verschiedene Stufe heißt immer Nutzlast; nur explodierende Waffen tragen eine; eine Ebene.
3. Die Nutzlast bestimmt das Verhalten der Splitter, ihr Schaden hängt am Träger (Anteil q nach Stufenabstand).
4. Ein Rezept ist die Menge verschiedener Bausteine; Stapel, Stufe und Nutzlast sind Varianten. Zählbare Rezeptliste =
   Zweier + Dreier + Meisterrezepte (300–400).
5. Unbekannte, aber gültige Kombinationen zeigen ein „?"; Ungültiges wird gemeldet und verbraucht nichts. Wer eine Waffe
   besitzt, kennt ihr Rezept.
6. Händler: 10 unbekannte Rezepte zu je 200 Credits, neu nach jedem Flug, sofortiges Nachrücken, 6 davon sofort baubar.
7. Neuer Spieler kennt kein Rezept; alte Stände kennen die Rezepte ihrer vorhandenen Waffen.
8. Automatisches Bauen nimmt freie Grundwaffen der gewählten Stufe und stuft nichts von selbst hoch.
9. Gegensätzliche Stoffe werden gemischt, nicht ausgeschlossen; Ausschlüsse sind immer Paar-Regeln.
10. `explosiv` heißt Sprengkopf, `blase_flamme_lader` Sprengkanone; Ausbaustufen nach Superpunkten, neue Ausbaustufe 4.
11. Nutzlast wandert bei jedem Umbau zurück ins Inventar (wie Upgrades). Für entfallene Raketen-Bausteine gibt es eine
    Energieblase gleicher Stufe zurück.

**Was dieses Modell von `CRAFTING.md` braucht:**

- Liste der Grundbausteine mit `art`, Kennung (vorhandene Kennungen weiterverwenden, wo die Bedeutung bleibt), Profil
  allein, Preis, Freischaltung; welcher Baustein die Startwaffe ist und ob die Pistole entfällt.
- Trägertabelle (welcher Formgeber ergibt welchen Träger, was tut ein roher Stoff) und neue Trägerarten.
- Mischtabelle der Stoffe; Schadensarten; Zustände mit Werten; Anfälligkeiten der Gegner (im Missionsmittel 0,9–1,15).
- Je Baustein die drei Zeilen „in Fusion / je Stapel (≤ +10 % Dauerschaden) / als Nutzlast" und die Zielart.
- Ausschlüsse als Paare mit Meldungstext; Sondernamen und Meisterrezepte; ggf. Streichliste für die Rezeptliste.
- Ersatztabelle für jede Kennung, die entfällt oder umgedeutet wird (gleiche Stufe, Stapelsumme nicht kleiner).

**Offen (für den Auftraggeber, hält die Umsetzung nicht auf):**

- Reserve-Eigenschaften aus 2.5 – welche kommen dazu?
- Drop-Lenkung auf ausgerüstete Bausteine oder höhere Drop-Quote?
- Soll eine Nutzlast auch in Waffen ohne Explosion möglich werden (z. B. Splitter beim Durchschlag)?
- Rezeptpreis 200 und ob der Händler auch Meisterrezepte führt.
- Soll automatisches Bauen Zutaten auch hochstufen dürfen („bis Stufe n")?

**Nur ein Mensch kann beurteilen:**

- Ob „gleiche Stufe = Fusion, verschiedene Stufe = Nutzlast" beim Zusammenlegen intuitiv ist.
- Ob das „?" Neugier weckt oder ob man lieber gar keinen Hinweis hätte, dass etwas passt; ob 300–400 Rezepte Lust oder
  Last sind.
- Ob Schrapnell, Splitter und Zustandszeichen im Bild lesbar bleiben und Gegnergeschosse nicht verdecken.
- Ob das Auslösen von bis zu fünf Laderingen am Handy neben dem Fliegen machbar ist.
- Ob 0,55 (zielsuchend) und 0,7 (zielt selbst) sich fair anfühlen und die Einschuss-Startwaffe Spaß macht.
- Ob Elemente (Anfälligkeit bis ×3) als Belohnung oder als Zwang zum Umrüsten empfunden werden.
