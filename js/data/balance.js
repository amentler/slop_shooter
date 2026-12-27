/* Spielwerte: Attribute, Zusatzgeräte, Energie, Waffenkühler, Waffenstufen, Hitze, Waffen-Upgrades und Drops.
   Nur Werte und Texte; die einzigen Funktionen sind die Preisformeln zu den Werten daneben. */
(function () {
  'use strict';
  const SP = window.SP;

  /* ---------- Schiffsattribute ---------- */
  /* Jedes Attribut hat höchstens ATTR_MAX Stufen zu je 3 Punkten; wie viele davon ein Schiff nutzen kann, sagt attrMax in
     SHIPS. Ein eingesammeltes Upgrade gibt dauerhaft DROP_PTS Punkte, ein Kauf im Hangar eine ganze Stufe. Die Wirkung steigt mit jedem Punkt (per = Wirkung je Stufe).
     Schaden ist kein Attribut: er steigt nur über die Stufe der Waffe.                                 */
  SP.ATTR_MAX = 10;
  SP.ATTR_PLUS = { energy: 1 };   // [A] so viele Stufen mehr als attrMax (und ATTR_MAX) hat dieses Attribut auf jedem Schiff: Es bleibt dadurch länger brauchbar
  /* Preise der Stufen, die ein einzelnes Schiff darüber hinaus hat (attrPlus in SHIPS). Nur gegen Credits: Funde füllen das Attribut nur bis zur üblichen Obergrenze (SP.attrBeute). */
  SP.ATTR_EXTRA = [250000, 500000];
  SP.ATTR_PTS = 3;
  SP.MAX_SLOTS = 7;   // höchste Zahl an Waffenplätzen; jedes Schiff legt seine eigene Zahl fest (slots)
  SP.CO_SLOT = SP.MAX_SLOTS;   // Index des Co-Pilot-Waffenplatzes in save.slots (hinter den Waffenplätzen)
  SP.ATTRS = [
    { id: 'hull',   name: 'Hull',              per: 0.08, unit: '+8% hull points' },
    { id: 'shield', name: 'Shield',             per: 0.08, unit: '+8% shield points' },
    { id: 'speed',  name: 'Speed',    per: 0.04, unit: 'up to +4% speed' },
    { id: 'agile',  name: 'Agility',         per: 0.15, unit: 'up to +15% agility', note: 'the ship accelerates and brakes faster' },
    { id: 'regen', name: 'Shield Regen', per: 0.10, unit: '+10% regeneration' },
    { id: 'cd',     name: 'Ability Cooldown',  per: 0.04, unit: '−4% cooldown' },
    { id: 'cool',   name: 'Cooling',            per: 0.10, unit: '+10% heat removal' },
    { id: 'energy', name: 'Energy',            per: 0.08, unit: '+8% energy output' }
  ];
  /* Wendigkeit teilt die Beschleunigungs- und Bremszeit des Schiffs (Tasten und Ziehen): Faktor = (Grundwert + Manöverdüse) ×
     (1 + Attribut), höchstens AGILE_MAX. Das Schiff nähert sich seiner Sollgeschwindigkeit nur an, es schießt nie darüber hinaus. */
  SP.AGILE_MAX = 4;
  /* Tempo und Wendigkeit wachsen immer flacher: Aus dem Zuwachs r von Geräten und Attribut zusammen (0,5 = + 50 %) wird r × m / (m + r).
     Die ersten Stufen bleiben fast voll erhalten, mehr als + m erreicht kein Schiff (BALANCE.md 19). 0 = ohne Abflachung. */
  SP.FLACH = { speed: 0.85, agile: 1.8 };
  /* Ziehen mit dem Finger: Das Schiff fliegt höchstens so viel Mal sein Tempo (Tasten ebenso). Kleine Sprünge, je nach Schiff bis rund 30 bis 40 Einheiten, erreichen diese Grenze nie und
     bleiben gleich direkt; nur weite, schnelle Sprünge dauern bei kleinerem Wert länger. Hier nachstellen, wenn sich das Schiff zu schnell oder zu träge anfühlt. */
  SP.ZIEHEN = 1.4;   // Vorgabe vom 26.12.2026: mit dem Finger genauso schnell wie mit den Tasten, beide lesen diesen Wert (vorher 1,5; BALANCE.md 27.1)
  /* So weit wandert das Schiff je Einheit Fingerweg (js/game/core.js, js/game/range.js): 1 = es bleibt genau unter dem Finger. Über 1 macht ein kurzer Wisch das Schiff schneller als den Daumen. */
  SP.FINGER = 1.72;   // kürzere Daumenwege (Wunsch des Auftraggebers); das Höchsttempo des Schiffs begrenzt weiter allein SP.ZIEHEN
  /* Preis der nächsten Stufe nach lvl Stufen; mit Schiff und Attribut auch der zusätzlichen (ATTR_EXTRA) */
  SP.attrCost = function (lvl, shipId, attr) {
    const x = shipId ? lvl - SP.attrBeute(shipId, attr) : -1;
    return x >= 0 ? SP.ATTR_EXTRA[x] : [500, 900, 1500, 2500, 4200, 7000, 12000, 20000, 35000, 60000, 100000][lvl];   // die elfte nur mit ATTR_PLUS; 500 × 1,7^Stufe, gerundet (WIRTSCHAFT.md 2.5)
  };
  /* Rundung berechneter Preise: unter 10 000 auf 100, unter 100 000 auf 1 000, unter 1 Mio auf 5 000, darüber auf 50 000. */
  SP.roundPrice = function (n) { const s = n < 1e4 ? 100 : n < 1e5 ? 1000 : n < 1e6 ? 5000 : 50000; return Math.round(n / s + 1e-9) * s; };


  /* ---------- Ausrüstung ----------
     Jedes Schiff hat Booster, Schildgenerator und Energiegenerator als Basisgerät fest eingebaut, dazu 0–2 Fassungen je Art
     (xBoost, xShield, … in SHIPS) für Geräte. Die Geräte selbst – Werte, Preise, Texte – stehen in js/data/items.js; jedes
     hat eine Stufe 1..EQ_MAX_LVL, mit dem Feld teuer in ITEMS auch mehr (SP.gearMax). Aufwertung von Stufe n auf n+1: Preis × EQ_UP^(n−1), gerundet mit roundPrice. */
  SP.EQ_MAX_LVL = 4;
  SP.EQ_UP = 1.7;
  /* Namen und Preise der Zusatzgeräte aus der Zeit vor den Fassungen (1. und 2. Platz je Art): nur noch für die Erstattung
     von Geräten, die ein Schiff nicht mehr tragen kann (js/model/refund.js). */
  SP.EQUIP = {
    boost:   { name: 'Booster',          price: [2500, 5000], names: ['Thruster', 'Maneuvering Jet'] },
    shield:  { name: 'Shield Generator',  price: [3000, 6000], names: ['Capacity Generator', 'Fast Charger'] },
    gen:     { name: 'Energy Generator', price: [2500, 5000] },
    armor:   { name: 'Armor Plate',     price: [3000, 6000] },
    cooler:  { name: 'Cooler',           price: [3000, 6000] },
    repair:  { name: 'Repair Module',   price: [4000] },
    tractor: { name: 'Tractor Beam',    price: [2000] },
    copilot: { name: 'Co-Pilot Seat',    price: [15000] }
  };
  /* Arten von Zusatzgeräten in fester Reihenfolge und das Feld in SHIPS, das die Zahl der Plätze je Art nennt. */
  SP.EQ_KINDS = ['boost', 'shield', 'gen', 'armor', 'cooler', 'repair', 'tractor', 'copilot'];
  SP.EQ_SLOT = { boost: 'xBoost', shield: 'xShield', gen: 'xGen', armor: 'xArmor', cooler: 'xCooler', repair: 'xRepair', tractor: 'xTractor', copilot: 'xCopilot' };
  SP.eqUpCost = function (kind, slot, lvl) { return SP.roundPrice(SP.EQUIP[kind].price[slot] * Math.pow(SP.EQ_UP, lvl - 1)); };
  /* Schild des Spielers: ein Polster, das Fehler verzeiht, aber Treffer nicht folgenlos macht (BALANCE.md 22). Nach jedem Treffer lädt er SHIELD_DELAY Sekunden
     nicht (jeder weitere Treffer beginnt die Pause neu; der Schnelllader verkürzt sie, js/data/items.js), danach mit der Aufladung des Schiffs:
     regen aus SHIPS mal SHIELD_RATE (ein Faktor für alle Schiffe; Attribut und Geräte wirken darauf wie bisher). */
  SP.SHIELD_DELAY = 4.2;
  SP.SHIELD_RATE = 0.7;
  /* Energie: Generatoren erzeugen gen pro Sekunde in einen Speicher (cap; Energiegeneratoren vergrößern ihn, js/data/items.js).
     Jede Komponente zieht Strom, je nachdem, wie stark sie gerade gebraucht wird; ihr Höchstverbrauch wächst mit dem Ausbau:
       boostBase, shieldBase – eingebauter Antrieb (beim Bewegen) und eingebauter Schild (beim Laden)
       geraet – je Gerät [Stufe 1, je weiterer Stufe]: Antrieb, Schild, Reparatur (beim Reparieren), Traktorstrahl (beim
                Anziehen), Sitz des Co-Piloten (während seine Waffe feuert)
       cool   – Kühlung: Strom je abgeführter Hitzeeinheit, von 0 bis cool × Kühlung des Schiffs bei voller Auslastung
       weapon, weaponLvl – jede eingeschaltete Waffe und je weitere Stufe; Waffenkühler: SP.WCOOL. Ohne Gegner im Feld nur idle davon
     Ist der Speicher leer, fällt das Schiff ganz aus (SP.AUSFALL, js/game/strom.js); die Kühlung selbst arbeitet weiter.
     ueblich = Anteil der Zeit, in dem diese Komponenten im Mittel laufen (für SP.dauerStrom und die Drosselung der Szenarien, BALANCE.md 18.5).
     kampf = dasselbe im Bosskampf: Ausweichen fast ohne Pause, der Schild lädt nach Treffern (für SP.kampfStrom und damit alle Anzeigen, BALANCE.md 36).
     knapp = Anteil der Erzeugung, der im Bosskampf mindestens übrig bleiben muss; darunter nennt die Werkstatt den Strom knapp.
     skill = Energie je Einsatz der Schiffsfähigkeit. Rechnung für Anzeige und Auswerter: SP.energieBilanz (js/model/stats.js). */
  SP.ENERGY = { cap: 100, gen: 10, boostBase: 1.2, shieldBase: 1.5, cool: 0.42, weapon: 0.9, weaponLvl: 0.3, idle: 0.25, skill: 20, ueblich: { antrieb: 0.4, schild: 0.3, reparatur: 0.3, magnet: 0.1 }, kampf: { antrieb: 0.75, schild: 0.6, reparatur: 0.6, magnet: 0.1 }, knapp: 0.06,
    geraet: { boost: [8.8, 1.2], shield: [4.8, 1], repair: [4, 1], tractor: [2, 1], copilot: [2, 0.5] } };
  /* Totalausfall bei Energie 0: dauer = Sekunden ohne Waffen, Schild, Fähigkeit und Antrieb, start = Anteil des Speichers nach dem
     Hochfahren, anlauf = Sekunden danach, in denen kein neuer Ausfall beginnt, schutz = Sekunden danach, in denen das Schiff nichts trifft.
     treffer = Schonzeit nach einem Treffer im Ausfall (sonst 0,35 s): Höchstens drei Geschosse zu je 30 % treffen das stehende Schiff, aus voller Hülle überlebt es also. warnung und dringend = Anteile, ab denen das Schiff warnt,
     rest = [knapp, dringend] Sekunden: bleibt beim Verbrauch der letzten mittel Sekunden nur noch so viel Zeit, warnt es ebenso, aber erst unter dem Anteil abRest (bei hohem Verbrauch liegen zwischen 25 % und 0 keine 2 s),
     tonRuhe = so lange schweigt derselbe Warnton danach, abstand = so weit muss es darüber steigen, bis die Warnung endet, tipp = Sekunden, die der Hinweis steht. reserve: darunter
     leeren nur noch feuernde Waffen samt ihrer Kühlung den Speicher, Schild, Reparatur und Magnet bekommen, was der Generator übrig hat. */
  SP.AUSFALL = { dauer: 2, start: 0.3, anlauf: 1, schutz: 0.8, treffer: 0.7, warnung: 0.25, dringend: 0.1, rest: [6, 3], mittel: 1.5, abRest: 0.6, tonRuhe: 12, abstand: 0.04, tipp: 3, reserve: 0.12 };
  /* Vorwarnung der Hitze im Flug (p.hWarn, js/game/strom.js): an, wenn die Waffen beim Verlauf der letzten mittel Sekunden in höchstens rest Sekunden
     überhitzen und die Hitze mindestens ab beträgt, oder ab voll; aus unter weg oder wenn wieder mehr als frei Sekunden bleiben. */
  SP.HEAT_WARN = { rest: 3.5, mittel: 1, ab: 50, voll: 92, weg: 44, frei: 7 };
  /* Waffenkühler: jeder Waffenplatz (auch der des Co-Piloten) hat einen eigenen Kühlplatz. Ein eingebauter Kühler
     senkt die Hitze dieser Waffe um cut, zieht aber draw Energie pro Sekunde, solange die Waffe feuert. */
  SP.WCOOL = { price: 2000, cut: 0.4, cutPer: 0.1, draw: 3.2, drawPer: 0.9 };   // cut und draw bei Stufe 1, +cutPer und +drawPer je weiterer Stufe (bis EQ_MAX_LVL)
  SP.wcoolCut = function (lvl) { return lvl > 0 ? SP.WCOOL.cut + SP.WCOOL.cutPer * (lvl - 1) : 0; };
  SP.wcoolUpCost = function (lvl) { return SP.roundPrice(SP.WCOOL.price * Math.pow(SP.EQ_UP, lvl - 1)); };
  SP.PICKUP_REACH = 110;   // Entfernung, ab der Fundstücke (Waffen, Upgrades) zum Schiff gezogen werden
  /* Münzmagnet, getrennt von den Fundstücken und ohne Gerät schwach: base = Reichweite, step = je erreichter Attributstufe
     dazu, gear = so viel vom +x des Traktorstrahls dazu, danach × Schiff (reach); Zug = Reichweite + pull, höchstens max.
     Frisches Schiff 55, Traktorstrahl 1–4: 132/171/209/248, volle Attribute je nach Schiff +45 bis +90. */
  SP.COIN_MAGNET = { base: 55, step: 1, gear: 0.35, pull: 120, max: 340 };
  /* Waffenplätze am Rumpf (WERKSTATT.md 3.2). Jede Waffe feuert von ihrem Platz in dessen Richtung.
       dmg    – Schadensfaktor nach Platzart: Heck- und Seitenplätze treffen härter, weil selten etwas davorsteht
                (ein einzelner Platz kann ihn mit seinem Feld dmg überschreiben)
       rundum – ab diesem Fächer (Bogenmaß) gilt eine Waffe als richtungslos (Rundum-Salve): für sie zählt kein Platzbonus
     Leichte Fassungen (leicht in SHIPS[id].mounts) tragen keine aufladende Waffe. */
  SP.MOUNT = { dmg: { heck: 1.5, seite: 1.5 }, rundum: 5 };
  /* Credits: Startkapital eines neuen Spielstands. ECO: Stand der Wirtschaft (v) und Umrechnung älterer Spielstände –
     ihre Credits × mul, mindestens min (WIRTSCHAFT.md 7); cap = höchster Kontostand, den ein Spielstand führen kann. */
  SP.START_CREDITS = 0;
  SP.ECO = { v: 1, mul: 25, min: 3000, cap: 999999999 };
  /* Rezepte beim Händler: Festpreis je Rezept (WIRTSCHAFT.md 2.3) und das Angebot: size Rezepte; buildable = so viele davon
     sollen, wenn möglich, mit dem aktuellen Besitz baubar sein; pairs = so viele Zweier-Fusionen, solange welche fehlen;
     wuerfe = so oft lässt sich das Angebot zwischen zwei Flügen kostenlos neu würfeln (SP.act.rerollOffer). */
  SP.RECIPE_PRICE = 400;
  SP.FIND_LOHN = 100;   // Entdeckerlohn: einmal je selbst entdecktem Rezept der Händlerliste (gekaufte und Eigene Funde: nichts). Probieren kostet nichts, darum klein
  SP.RECIPE_OFFER = { size: 10, buildable: 6, pairs: 5, wuerfe: 2 };
  /* Ein neu gekauftes Schiff startet je Attribut mit diesem Anteil der Stufen des besten eigenen Schiffs (aufgerundet, bis zur
     eigenen Obergrenze); das alte Schiff behält alles. */
  SP.KAUF_ATTR = 0.5;
  /* Verkaufen: Erlös einer Waffe = SELL × Summe der Kaufpreise ihrer Basiswaffen × 2^(Stufe−1), gerundet mit roundPrice;
     ein loses Waffen-Upgrade bringt fest UP_SELL. */
  SP.SELL = 0.5;
  SP.UP_SELL = 400;
  /* Waffen-Upgrade direkt an der Waffe kaufen (wenn keines im Lager liegt): base × mul^(schon in DIESE Waffe eingebaute
     Upgrades derselben Art), gerundet mit roundPrice (WIRTSCHAFT.md 2.4). */
  SP.WUP_PRICE = { rate: { base: 3000, mul: 1.3 }, crit: { base: 1600, mul: 1.3 } };
  SP.upPrice = function (kind, have) { return SP.roundPrice(SP.WUP_PRICE[kind].base * Math.pow(SP.WUP_PRICE[kind].mul, have || 0)); };
  /* Händler: Basiswaffen sind billig, Masse ist teuer. Gezählt wird je Basiswaffe, wie viele Stück der Spieler schon gekauft
     hat (save.bought) – einzeln oder als Teil einer aufgewerteten oder gebauten Waffe, der Preis ist derselbe.
       cap    – Höchststufe, bis zu der der Händler liefert, nach Zahl der geschafften Missionen (0, 1, 2, …; danach der letzte
                Wert). Er verkauft je Basiswaffe insgesamt höchstens 2^cap − 1 Stück: daraus lässt sich auch durch eigenes
                Verschmelzen nichts über cap bauen. Darüber hinaus zählen Funde.
       factor – Preisfaktor des n-ten Stücks: 1.–3. Stück, 4.–7., 8.–15., 16.–31., 32.–63. (reicht jeweils für eine Stufe mehr) */
  SP.DEALER = { cap: [2, 3, 3, 4, 4, 5, 6, 6, 6, 6, 6], factor: [1, 3, 8, 20, 50] };
  SP.dealerCap = function () { const c = SP.DEALER.cap; return c[Math.min(c.length - 1, SP.completedCount())]; };

  /* Tempofaktor für die Bewegung aller normalen Gegner (jede Bewegungsart, auch Seitwärts- und Sturzflug). Gilt nicht für
     Bosse, Gegnergeschosse und Gelände (Meteoriten, Geschütze); Schussfolgen und Zündzeiten bleiben unverändert. */
  SP.ENEMY_SPEED = 1.485;   // dazu je Mission SP.FOE.flug
  /* Schaden des Spielers an normalen Gegnern, Faktor je Mission: gleicht mehr Gegner aus, ohne dass Bosse und Wächter schneller fallen. Gilt für alle
     Waffen gleich, Feuerrate und Hitze bleiben. Im Endlosmodus und im Testgelände 1. */
  /* Gummiband (js/game/gummiband.js): Wer viel mehr Schaden macht, als die Etappe erwartet, trifft auf zähere normale Gegner und Wächter. Nur mehr Leben, nie mehr
     Schaden oder Feuer; Bosse bleiben, wie sie sind.
     ref = wirklich angerichteter Schaden je Sekunde mit Gegnern im Bild und je hpMul, bis zu dem nichts geschieht · hoch = Hochzahl auf das Verhältnis darüber ·
     max = höchster Faktor auf das Leben · start = Anteil des möglichen Dauerschadens, der vor der ersten Messung gilt, ruhe = sein Gewicht in Sekunden ·
     tau = Gedächtnis der Messung in Sekunden · heil = [von, bis] Anteil von Hülle + Schild: unter von kein Aufschlag, ab bis der volle */
  SP.BAND = { ref: 50, hoch: 0.7, max: 2, start: 0.3, ruhe: 5, tau: 12, heil: [0.5, 0.9] };
  SP.SCHADEN_NORMAL = [1.2, 1, 1, 1, 1, 1, 1, 1, 1, 1];
  /* Gegnerzahl je Welle gegenüber den Wellen in levels.js (creditMul gleicht die Erträge aus) */
  SP.ENEMY_MORE = 1.1;
  /* Tempofaktor für jedes Gegnergeschoss (Gegner, Geschütze, Minen, Bosse); wirkt an einer Stelle, in sys.eShot. Schussfolgen,
     Lücken in den Mustern und Vorwarnzeiten bleiben unverändert; die Lanzen des Erebos sind Strahlen ohne Flugzeit. */
  SP.ENEMY_SHOT_SPEED = 1.675;
  /* Wie gut die Gegner angreifen, je Mission (Zeile 1 = Mission 1; spätere nehmen die letzte):
       vorhalt – Anteil, mit dem gezielte Schüsse die Bewegung des Schiffs vorausnehmen (0 = zielt dorthin, wo es ist)
       zielt   – Anteil der sonst senkrechten Schüsse (Jäger, Querläufer), die auf das Schiff gehen, höchstens schraeg nach außen
       flug    – Faktor auf ENEMY_SPEED: wie schnell normale Gegner fliegen (ab Mission 7 noch 1, bis die Kampagne umgebaut ist; tempo am Level geht vor; nicht Wächter und Bosse; im Endlosmodus gilt stattdessen das Tempo seines Plans)
       faecher – Geschosse im Fächer von Panzer und Bollwerk, Abstand luecke (Bogenmaß): bei gerader Zahl liegt eine Lücke in der Mitte
       tempo   – Faktor auf ENEMY_SHOT_SPEED für Geschosse ab dem Grundtempo langsam (Flächenmuster bleiben langsam). Beides zusammen
                 ergibt gegenüber dem Stand vom 24.12.2026 vormittags +5 % in M1 und M2, +10 % in M3 bis M7, +15 % ab M8; takt – Faktor auf die Schusspausen gewöhnlicher Gegner */
  SP.FOE = { vorhalt: [0, 0.2, 0.45, 0.6, 0.7, 0.8, 0.85], zielt: [0, 0.15, 0.35, 0.45, 0.55, 0.65, 0.7], faecher: [3, 3, 3, 4, 5, 5], luecke: 0.24, langsam: 130, tempo: [1, 1.07, 1.142, 1.152, 1.173, 1.194, 1.194, 1.249], takt: [1, 0.95, 0.9, 0.85, 0.8, 0.78, 0.75], flug: [1.05, 1.08, 1.09, 1.1, 1.1, 1.11, 1],
    schraeg: 0.7, vorhaltMax: 1.1 };
  /* Druck (js/game/druck.js): warn = Ansage (Grundzeit, siehe SP.ANSAGE), fest = so lange vor dem Schuss steht die Linie still, vor = Vorhalt höchstens,
     v = Tempo, kette/takt = Geschosse hintereinander, gasse = Abstand der Bahnen,
     voll = ab so vielen Geschossen im Feld wartet er. spaet = Ansage in den Stufen über ab. Schaden mal dmgMul der Mission. */
  SP.DRUCK = { warn: 0.6, fest: 0.25, spaet: { ab: 6, warn: 0.95, fest: 0.35 }, vor: 0.8, v: 190, kette: 4, takt: 0.1, gasse: 80, dmg: 11, voll: 55 };
  SP.SHOT_IDX_MAX = 5;   // Geschosstempo wächst nur bis Mission 6 (1 + 0,1 je Mission)
  SP.foe = function (was, stufe) { const l = SP.FOE[was]; return l[Math.max(0, Math.min(l.length - 1, (stufe - 1) | 0))]; };   // stufe ab 1 (js/data/stufen.js)

  /* ---------- Trefferwirkungen (js/game/impact.js) ----------
     Geschoss, Strahl oder Gegner trägt ein optionales Feld hit: { push, stun, root }:
       push – Stoß in Trefferrichtung, 1 = SP.IMPACT.push Einheiten Weg (Wendigkeit dämpft ihn), stun – Sekunden Betäubung (Steuerung und Waffen aus),
       root – Sekunden Festhalten (Schiff steht, schießt aber weiter).
     In den Gegnerdaten (world.js): fire/gun/blast.hit für Geschosse, hit und ram für das Rammen; Spielerwaffen der Gegner in arms.js; Bosse in js/game/bosses.js.
       immune – Sekunden nach dem Ende einer Wirkung, in denen keine weitere greift; stunMax, rootMax, pushMax – Obergrenzen
       tau    – Abklingzeit des Stoßes in s
       cap    – ein einzelner Treffer kostet höchstens diesen Anteil von Hülle + Schild (nie tödlich aus voller Gesundheit)
       soft   – Sekunden, in denen die Steuerung nach einem schweren Stoß weich zurückkehrt
       treffer – was jeder Angriff (Geschoss, Strahl, Welle, Meteorit) nach seiner Schwere bewirkt, auch wenn er kein hit trägt. Schwere = verlorener Schild und
                verlorene Hülle, geteilt durch Hülle + Schild. Unter ab bleibt es beim Ruck, ab voll wirkt der höchste Wert: push Weg in Einheiten, stun Sekunden
                (erst ab stunAb); schutz = Sekunden Unverwundbarkeit über die Betäubung hinaus; mild = Faktor in Stufe 1, 2, ab 3 (Stufe 1: BALANCE.md 23.3; eine Betäubung unter 0,1 s entfällt)
       ausfall – ab dieser Schwere fällt mit chance [knapp, schwer] eine Waffe für dauer Sekunden aus, nie die letzte feuernde; danach ruhe Sekunden Pause
       jolt, joltGap – Ruck jedes übrigen Treffers in Einheiten Weg, höchstens alle joltGap Sekunden
       ram    – Schaden (× dmgMul) eines Meteoriten; Gegner: SP.RAMM
       wall   – Stoß von Wand, Felsen oder Plattform weg
       ramHit – Stoß normaler Gegner: min bis Radius r0, max ab r1 (Grundmaße), dazwischen gleitend; def.hit.push gilt mindestens
       fling  – Zusammenstoß mit Bossteilen: Weg min … max (Anteil der Feldbreite, min bei stehendem Teil, max ab Tempo speed),
                mass Faktor je Boss, along Anteil der Bewegungsrichtung des Teils, tau Abklingzeit, hold Kontrollverlust in s
                (stehendes … schnelles Teil), soft weiche Rückkehr der Steuerung in s,
                back Rückprall am Rand, block Tempo, mit dem ein Teil das geschützte Schiff beiseiteschiebt */
  /* cap = so viel Anteil von Hülle + Schild nimmt ein Treffer höchstens, auch mit den Zuschlägen aus sys.eigenSchild (js/game/schild.js);
       capSpaet = dasselbe für Stufe 7, 8, 9 und ab 10 (SP.trefferGrenze). Trägt der Angriff ein eigenes Feld grenze (Geschosswand: SP.MECH.wand), gilt das. */
  SP.trefferGrenze = function (stufe, src) { if (src && src.grenze) return src.grenze; const I = SP.IMPACT; return stufe >= 7 ? I.capSpaet[Math.min(I.capSpaet.length - 1, stufe - 7)] : I.cap; };
  SP.IMPACT = { immune: 2, stunMax: 0.6, rootMax: 0.8, push: 64, pushMax: 115, tau: 0.13, soft: 0.25, jolt: 9, joltGap: 0.6, cap: 0.3, capSpaet: [0.3, 0.3, 0.3, 0.3], ram: 24, wall: 0.7,
    treffer: { ab: 0.025, voll: 0.14, push: [30, 115], stunAb: 0.05, stun: [0.15, 0.42], schutz: 0.2, mild: [0.2, 0.7, 1] },
    ausfall: { ab: 0.045, chance: [0.25, 0.65], dauer: 2, ruhe: 7 },
    ramHit: { min: 0.5, max: 1.8, r0: 10, r1: 26 },
    fling: { min: 0.43, max: 0.58, speed: 500, mass: { goliath: 1.15, leviathan: 1.1 }, along: 0.9, tau: 0.2, hold: [0.38, 0.5], soft: 0.45, back: 0.75, block: 700 } };

  /* ---------- Zusammenstoß mit Gegnern (js/game/rammen.js) ----------
     Anteile gelten für die höchste Hülle des Schiffs, unabhängig vom Deckel.
       huelle  – Hüllenschaden je Klasse, wenn noch Schild da ist; der Schild ist danach immer leer. leer – mindestens so viel ohne Schild
       mild    – Faktor auf den Hüllenschaden in Stufe 1, 2, ab 3; der Schild ist auch dort leer
       durch   – zusätzlicher Hüllenschaden in Stufe 1, 2, ab 3, wenn der volle Schild bricht; ist weniger Schild da, entsprechend weniger. In Stufe 1 kostet
                 ein Zusammenstoß die Vanguard so insgesamt 35 % mehr als mit den Werten aus Stufe 2 (Auftraggeber, 26.12.2026)
       rest    – bis zu diesem Anteil des Schilds gilt er als leer
       schutz  – Sekunden unverwundbar danach (blinkt); außer bei kleinen Gegnern schweigen so lange Waffen und Fähigkeit
                 (neben einer Betäubung gilt die längere Sperre, nie die Summe: sys.sperren)
       mittel  – ab diesem Radius oder diesem Leben (Grunddaten), mit eigenem Schild immer: zerplatzt nicht, das Schiff prallt ab
       abprall – Weg des Schiffs, Dauer ohne Steuerung, Abklingzeit   kick – Weg des Gegners (mittel.r = volle Wucht, größere weniger),
                 Zwischengegner nur waechter; hin und zurueck in s   sprung – weitere Wege in einem Bild sind Versetzungen   blink – Wechsel je Sekunde
       vor     – so lange zeigt ein Pfeil am Rand, wo gleich ein Gegner von der Seite oder von unten kommt
       neu     – Sekunden im Bild, bevor ein Gegner von oben oder Nachwuchs das Schiff rammen kann */
  SP.RAMM = { huelle: { klein: 0, mittel: 0.15, waechter: 0.3, boss: 0.4 }, leer: 0.25, mild: [0.675, 0.5, 1], durch: [0.25, 0, 0], rest: 0.1, schutz: { klein: 0.8, mittel: 2, waechter: 2, boss: 2 }, mittel: { r: 17, hp: 55 },
    abprall: { weg: 80, zeit: 0.25, tau: 0.08 }, kick: { weg: 52, waechter: 8, hin: 0.12, zurueck: 1.3 }, sprung: 120, blink: 5, vor: 0.8, neu: 0.6 };

  /* ---------- Waffenstufen, Hitze, Waffen-Upgrades ----------
     Stufen: zwei gleiche Waffen gleicher Stufe ergeben eine der nächsten Stufe (bis WEAPON_MAX_LVL),
     also 2 für Stufe 2, 4 für Stufe 3, 8 für Stufe 4 usw. Jede Stufe erhöht den Schaden um LVL_DMG.
     Fusionen brauchen zwei Zutaten gleicher Stufe, verbrauchen sie und haben dann diese Stufe.
     Alles lässt sich wieder zerlegen.                                                             */
  SP.WEAPON_MAX_LVL = 10;
  SP.LVL_DMG = 1.2;
  /* Fusion, Stufen-Verschmelzen und Zerlegen kosten nichts: Geld kosten nur die Basiswaffen. */
  /* Streulauf und jede Fusion, in der er steckt: je Waffenstufe perLvl Geschosse (oder Strahlen) mehr je Salve, ohne Grenze.
     x-mal so viele Schüsse machen x-mal so viel Hitze je Salve; dafür sinkt die Salvenfolge mit x^−slow (nie unter minRate je
     Sekunde), sodass die Hitze je Sekunde nur mit x^(1−slow) wächst. Der Dauerschaden wächst wie bei jeder Waffe, der
     einzelne Schuss wird nie schwächer als auf Stufe 1. Aufladende Waffen laden nicht langsamer (ihre Ausbaustufen tun das
     schon). Der Fächer öffnet sich mit der Wurzel der Geschosszahl bis arcMax (Bogenmaß) – arc ist der Fächer bei drei
     Geschossen für Waffen ohne eigenen Wert (breite Strahlen). */
  SP.STREU = { perLvl: 2, slow: 0.65, minRate: 0.5, arc: 0.3, arcMax: 1.1 };
  /* Höchstens so viele Geschosse (Strahlen) einer Salve fliegen wirklich; sind es mehr, fliegen sie als Bündel: ein Geschoss
     steht für n Schüsse, trägt deren Schaden und zeigt sie nebeneinander (b.n). Rundum-Salven der Superwaffen behalten die Zahl
     von Stufe 1, außer sie suchen ihr Ziel und explodieren. knall = Explosionen derselben Waffe
     innerhalb dieser Sekunden werden als eine gezeichnet (der Schaden zählt einzeln). */
  SP.SALVE = { draw: 9, knall: 0.2 };
  /* Hitze entsteht pro Schuss: Hitze je Sekunde = Hitze je Geschoss (nach Geschossart) × Hitzefaktor der Waffe (m.heat, sonst 1) × Fusionsfaktor
     × Schüsse pro Sekunde × Geschosse pro Schuss. Dazu kommt der Aufschlag der Feuerrate:
     bei s gestellten Stufen × (1 + heat × s + heat3 × s³) aus WUP.rate (SP.rateHeat): bei 3 das 1,24-Fache, bei 7 das 2,5-Fache, bei 10 das 4,9-Fache. Denn die Feuerrate begrenzt die Hitze, die Waffenstufe der Preis. Mit der
     Waffenstufe steigt die Hitze je Sekunde höchstens um HEAT_STUFE je Stufe (Streulauf und Superwaffen, alle anderen gar nicht).
     Das Schiff führt cool pro Sekunde ab. Bei 100 überhitzt es und feuert erst unter HEAT_RESUME wieder. */
  SP.HEAT = { bullet: 2.1, orb: 3.5, flame: 0.75, beam: 3.75, front: 13.75 };
  SP.HEAT_STUFE = 0.035;
  /* Panzerung der Bosse gegen sehr hohen Schaden: Ein Boss nimmt je Sekunde höchstens 1/zeit seines Lebens voll (zeit je Boss in
     world.js), buf Sekunden davon auf einmal; was darüber hinausgeht, zählt nur mit dem Anteil over. Passend ausgerüstete
     Schiffe bleiben darunter; wer viel Geld in Waffen steckt, ist schneller fertig, aber nicht in Sekunden.
     Jeder Wächter ist gepanzert: zeit aus seinem Feld, sonst wacheZeit; darüber zählt bei ihm nur der Anteil wache. Mit dem 3- bis 30-Fachen des Schadens,
     den er voll nimmt, fällt er so in 19 bis 13 s statt in Sekunden; mehr Leben hielte vor allem schwache Schiffe auf (BALANCE.md 22.3). */
  SP.BOSS_PANZER = { buf: 2, over: 0.3, wache: 0.02, wacheZeit: 22 };
  /* Zustände der Gegner (js/game/states.js), Zeiten in Sekunden.
     kalt: slow = Tempo und Schussfolge, voll = Kälte bis zum Einfrieren (danach t gefroren, immun = so lange nicht wieder);
     halt: festgehalten durch Elektro. Bosse frieren nie ein; Festhalten bremst sie nur kurz (boss).
     kette: Sprungweite (weiter = je möglichem Sprung mehr), Schadensanteil des ersten Sprungs, danach je Sprung × sanft; folge = so viele
     Sekunden später erscheint jeder weitere Bogen, bild = so oft zeigt sich höchstens eine Kette, max = Bögen zugleich; takt = Abstand der Sprünge (und Explosionen) eines Strahls. */
  SP.ZUSTAND = {
    kalt: { t: 2.5, slow: 0.6, voll: 4, boss: 0.85 }, frost: { t: 1.5, immun: 4 },
    halt: { immun: 2, boss: { t: 0.25, slow: 0.3, immun: 5 } }, kette: { reach: 130, weiter: 3, dmg: 0.6, sanft: 0.82, takt: 0.3, folge: 0.035, bild: 0.08, max: 40 }
  };
  /* Waffen-Upgrades: werden im Flug eingesammelt, liegen im Inventar und werden auf EINE Waffe angewendet
     (höchstens WUP_MAX je Art und Waffe). Sie lassen sich wieder ausbauen. */
  SP.WUP_MAX = 10;
  SP.WUP = {
    rate: { name: 'Fire Rate Upgrade', short: 'Fire Rate', per: 0.15, heat: 0.05, heat3: 0.0034, color: '#ffe066', sym: 'F', desc: '+15% rate of fire for one weapon – and a lot more heat.' },
    crit: { name: 'Crit Upgrade', short: 'Crit', per: 0.04, color: '#ff6ad5', sym: 'C', desc: '+4% chance of critical hits (double damage) for one weapon.' }
  };
  /* Je heißer das Schiff, desto mehr führt seine Kühlung ab: kalt = Anteil bei Hitze 0, ab voll arbeitet sie mit ganzer Kraft. Was dauerhaft geht und was überhitzt,
     entscheidet allein die volle Kühlung; gut gekühlte Schiffe stehen aber nicht mehr bei 0, sondern pendeln sich ein (Auslastung 80 % = Hitze 20, bis 60 % = 0). */
  SP.KUEHLUNG = { kalt: 0.6, voll: 40 };
  SP.HEAT_RESUME = 50;   // [A] nach dem Überhitzen feuern die Waffen erst wieder, wenn die Hitze auf die Hälfte gefallen ist
  SP.HEAT_LADUNG = 90;   // höchste Hitze einer einzelnen Ladung (Superwaffen)

  /* ---------- Drops während einer Mission ----------
     attr:  erhöht dauerhaft das Attribut des geflogenen Schiffs um DROP_PTS Punkte (und wirkt sofort).
     wing:  dauerhafter Wingman (bis WING_MAX, gilt für alle Schiffe).
     reflekt: Reflexionsschild, nur für per Sekunden.  w = Häufigkeit.                          */
  SP.DROP_EVERY = [10, 15];   // Sekunden zwischen zwei Drops
  /* Kleine Upgrades (Attribut-Drops) haben einen eigenen, schnelleren Takt: every = Sekunden zwischen zwei Drops, boss = Zahl
     beim Abschuss eines Bosses. Volle Attribute fallen nicht mehr; ist alles voll, wird daraus mit up ein Waffen-Upgrade,
     sonst eine größere Münze vom Grundwert coin (× creditMul der Mission) – so liegt auch mit vollem Schiff alle paar
     Sekunden etwas Lohnendes im Feld. Fällt after Sekunden nach Ablauf kein Gegner, kommt der Drop von oben. */
  SP.SMALL_DROP = { every: [3, 4.5], after: 2, boss: 4, up: 0.26, coin: 15 };
  /* Credits fallen als Münzen und Kristalle (alles Credits, keine zweite Währung). Ein Abschuss ist
     credits × creditMul der Mission wert, gerundet auf round, und fällt in wenigen Objekten: je per Grundwert (credits des
     Gegners) eines, höchstens most – kleine Gegner 1, mittlere 2, dicke 3–5. Der Wert verteilt sich gleichmäßig.
     Ein Boss lässt boss Objekte fallen; eines davon ist das Hauptstück mit dem Anteil bossCore seines Werts.
     Liegen schon max Objekte im Bild, fällt ein Abschuss als ein einziges Objekt.
     Jeder Abschuss durch den Spieler lässt mindestens ein Objekt im Wert von round fallen. Nachwuchs (Scherben, Minen,
     Drohnen aus Trägern, vom Boss gerufene Gegner) zählt unabhängig vom Typ nur mit dem Grundwert brood: ein Kleinstbetrag,
     damit Warten auf Nachschub keine Geldquelle ist. margin = Mindestabstand der Objekte zum Rand und zu Gangwänden.
     Jeder thin-te Abschuss eines Gegners unter thinMax Grundwert lässt nur eine kleine Münze vom Wert round fallen (weniger
     Geld und weniger Objekte im Bild; der Rest behält seinen Wert).
     kinds: Aussehen nach dem Wert des einzelnen Objekts (min = ab diesem Wert), r = Radius im Flug. */
  SP.COINS = { round: 5, per: 12, most: 5, thin: 6, thinMax: 40, boss: 14, bossCore: 0.5, max: 40, brood: 1, margin: 8, kinds: [
    { id: 'klein',    name: 'Small Coin',   min: 0,      r: 3.6, color: '#e0a868' },
    { id: 'muenze',   name: 'Coin',          min: 100,    r: 4.8, color: '#ffd84d' },
    { id: 'gold',     name: 'Gold Coin',      min: 500,    r: 6.4, color: '#ffb020' },
    { id: 'kristall', name: 'Crystal',       min: 2500,   r: 7.5, color: '#5de8ff' },
    { id: 'gross',    name: 'Large Crystal', min: 10000, r: 10,  color: '#c58cff' },
    { id: 'kern',     name: 'Star Core',      min: 100000, r: 13,  color: '#fff6d8' }
  ] };
  SP.coinKind = function (v) { const k = SP.COINS.kinds; let i = k.length - 1; while (i > 0 && v < k[i].min) i--; return i; };   // Index in COINS.kinds

  SP.DROP_PTS = 2;            // Attributpunkte je eingesammeltem Attribut-Drop (eine Stufe = ATTR_PTS)
  SP.WING_MAX = 4;
  SP.PICKUPS = {
    rate:    { name: 'Fire Rate Upgrade',  sym: 'F', color: '#ffe066', item: 'rate',   w: 3 },
    crit:    { name: 'Crit Upgrade',       sym: 'C', color: '#ff6ad5', item: 'crit',   w: 2 },
    speed:   { name: 'Speed +',            sym: 'V', color: '#7dffb0', attr: 'speed',  w: 2 },
    agile:   { name: 'Agility +',       sym: 'A', color: '#c8ff4d', attr: 'agile',  w: 2 },
    cd:      { name: 'Ability Cooldown −', sym: 'D', color: '#c9a6ff', attr: 'cd',     w: 2 },
    shield:  { name: 'Shield +',           sym: 'S', color: '#4dd8ff', attr: 'shield', w: 3 },
    regen:   { name: 'Shield Regen +', sym: 'G', color: '#8fb8ff', attr: 'regen', w: 2 },
    hull:    { name: 'Hull +',            sym: 'H', color: '#ffd27a', attr: 'hull',   w: 2 },
    cool:    { name: 'Cooling +',          sym: 'T', color: '#7df9ff', attr: 'cool',   w: 2 },
    energy:  { name: 'Energy +',          sym: 'E', color: '#b98cff', attr: 'energy', w: 2 },
    wing:    { name: 'Wingman',            sym: 'W', color: '#ffb03d', w: 1 },
    reflekt: { name: 'Reflect Shield',   sym: 'R', color: '#9dffea', w: 2, per: 8 }
  };
  /* Waffen-Drops: chance = Anteil an allen Drops; der erste Drop jedes Flugs ist immer eine Waffe – auch wer verliert, bringt
     etwas zum Kombinieren mit. lvl = Stufenverteilung je Mission (Zeile 1 = Mission 1): Gewichte für
     Stufe 1, 2, 3, … Die Tabelle reicht bis Mission 10; spätere Missionen nutzen die letzte Zeile. Stufe 10 droppt nie –
     sie entsteht nur durch Verschmelzen. Rechnung dazu: BALANCE.md, Abschnitt „Waffenkurve". */
  SP.WEAPON_DROP = { chance: 0.15, lvl: [
    [1],                              //  1: nur Stufe 1
    [7, 3],                           //  2: Stufe 1–2
    [3, 5, 2],                        //  3: Stufe 1–3
    [2, 5, 3],                        //  4: Stufe 1–3
    [0, 2, 5, 3],                     //  5: Stufe 2–4
    [0, 0, 2, 5, 3],                  //  6: Stufe 3–5
    [0, 0, 0, 2, 5, 3],               //  7: Stufe 4–6
    [0, 0, 0, 0, 2, 5, 3],            //  8: Stufe 5–7
    [0, 0, 0, 0, 0, 0, 8, 9, 3],      //  9: Stufe 7–9
    [0, 0, 0, 0, 0, 0, 0, 5, 5]       // 10: Stufe 8–9
  ],
  /* Dasselbe für die Kampagne ab Fassung 2 (KAMPAGNE.md 4), Zeile = Stufe der Mission: 1 · 1–2 · 1–2 · 2–4 · 2–4 · 4–6 · 4–6 · 6–8 · 6–8 · 8–10. Zusatzeinsätze ebenso;
     der Endlosmodus bleibt bei lvl. Als missionNr heißen sie ZEILE + Stufe (SP.fundZeile). */
  ZEILE: 100, kampagne: [[1], [7, 3], [5, 5], [0, 4, 4, 2], [0, 2, 5, 3], [0, 0, 0, 4, 4, 2], [0, 0, 0, 2, 5, 3], [0, 0, 0, 0, 0, 4, 4, 2], [0, 0, 0, 0, 0, 2, 5, 3], [0, 0, 0, 0, 0, 0, 0, 5, 4, 1]] };
})();
