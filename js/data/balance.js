/* Spielwerte: Attribute, Zusatzgeräte, Energie, Waffenkühler, Waffenstufen, Hitze, Waffen-Upgrades und Drops.
   Nur Werte und Texte; die einzigen Funktionen sind die Preisformeln zu den Werten daneben. */
(function () {
  'use strict';
  const SP = window.SP;

  /* ---------- Schiffsattribute ---------- */
  /* Jedes Attribut hat 10 Stufen zu je 3 Punkten. Ein eingesammeltes Upgrade gibt dauerhaft DROP_PTS Punkte,
     ein Kauf im Hangar eine ganze Stufe. Die Wirkung steigt mit jedem Punkt (per = Wirkung je Stufe).
     Schaden ist kein Attribut: er steigt nur über die Stufe der Waffe.                                 */
  SP.ATTR_MAX = 10;
  SP.ATTR_PTS = 3;
  SP.MAX_SLOTS = 5;   // höchste Zahl an Waffenplätzen; jedes Schiff legt seine eigene Zahl fest (slots)
  SP.CO_SLOT = SP.MAX_SLOTS;   // Index des Co-Pilot-Waffenplatzes in save.slots (hinter den Waffenplätzen)
  SP.ATTRS = [
    { id: 'hull',   name: 'Hülle',              per: 0.08, unit: '+8 % Hüllenpunkte' },
    { id: 'shield', name: 'Schild',             per: 0.08, unit: '+8 % Schildpunkte' },
    { id: 'speed',  name: 'Geschwindigkeit',    per: 0.04, unit: '+4 % Tempo' },
    { id: 'agile',  name: 'Wendigkeit',         per: 0.15, unit: '+15 % Wendigkeit', note: 'das Schiff beschleunigt und bremst schneller' },
    { id: 'regen', name: 'Schildregeneration', per: 0.10, unit: '+10 % Regeneration' },
    { id: 'cd',     name: 'Skill-Abklingzeit',  per: 0.04, unit: '−4 % Abklingzeit' },
    { id: 'cool',   name: 'Kühlung',            per: 0.10, unit: '+10 % Wärmeabfuhr' },
    { id: 'energy', name: 'Energie',            per: 0.08, unit: '+8 % Energieerzeugung' }
  ];
  /* Wendigkeit teilt die Beschleunigungs- und Bremszeit des Schiffs (Tasten und Ziehen): Faktor = (1 + Manöverdüse) ×
     (1 + Attribut), höchstens AGILE_MAX. Das Schiff nähert sich seiner Sollgeschwindigkeit nur an, es schießt nie darüber hinaus. */
  SP.AGILE_MAX = 4;
  SP.attrCost = function (lvl) { return [100, 160, 240, 340, 460, 600, 760, 940, 1140, 1360][lvl]; };

  /* ---------- Ausrüstung ----------
     Jedes Schiff hat Booster, Schildgenerator und Energiegenerator als Basisgerät fest eingebaut. Zusätzlich hat es
     0–2 freie Plätze pro Art (xBoost, xShield, … in SHIPS), die durch Kauf gefüllt werden.
     Jedes eingebaute Zusatzgerät hat eine eigene Stufe 1..EQ_MAX_LVL und wird einzeln aufgewertet.
       mul   – fester Zuwachs des Grundwerts durch das Gerät (unabhängig von seiner Stufe)
       scale – Geräte mit scale verstärken das passende Attribut (attr): je Gerätestufe wirkt jeder Attributpunkt
               um EQ_STEP der Grundwirkung stärker (Stufe 1 = +50 %, Stufe 2 = +100 %, …)
       attrs – statt attr: das verstärkte Attribut je Zusatzplatz (Booster: die Schubdüse verstärkt das Tempo,
               die Manöverdüse die Wendigkeit)
       per   – Geräte ohne Attribut: Zuwachs der eigenen Wirkung je weiterer Stufe
       price – Preis des 1. und 2. Zusatzgeräts; Aufwertung von Stufe n auf n+1 kostet price × EQ_UP × n */
  SP.EQ_MAX_LVL = 4;
  SP.EQ_STEP = 0.5;
  SP.EQ_UP = 0.5;
  SP.EQUIP = {
    /* names/descs: Gerät im 1. und im 2. Zusatzplatz – der erste bringt die Grundwirkung, der zweite die Spezialisierung */
    boost:  { name: 'Booster',          attrs: ['speed', 'agile'], mul: 0.15, scale: 1, price: [900, 1800], agile: 0.45,
      names: ['Schubdüse', 'Manöverdüse'],
      descs: ['+15 % Grundtempo.', '+45 % Wendigkeit: das Schiff beschleunigt und bremst schneller.'] },
    shield: { name: 'Schildgenerator',  attr: 'shield', mul: 0.5,  scale: 1, price: [1000, 2000], fast: 0.8, delay: 0.9,
      names: ['Kapazitätsgenerator', 'Schnelllader'],
      descs: ['+50 % Schildpunkte.', 'Schild lädt 80 % schneller und setzt nach Treffern früher wieder ein.'] },
    gen:    { name: 'Energiegenerator', attr: 'energy', mul: 1,    scale: 1, price: [800, 1600],
      desc: 'Jeder Zusatzgenerator erzeugt so viel wie der Basisgenerator und vergrößert den Speicher.' },
    armor:  { name: 'Panzerplatte',     attr: 'hull',   mul: 0.4,  scale: 1, price: [800, 1600],
      desc: '+40 % Hüllenpunkte je Platte.' },
    cooler: { name: 'Kühler',           attr: 'cool',   mul: 0.4,  scale: 1, price: [700, 1400],
      desc: '+40 % Wärmeabfuhr für alle Waffen je Kühler.' },
    repair: { name: 'Reparaturmodul',   mul: 0, scale: 0, price: [1500], rate: 2, per: 0.5, unit: 'Hülle/s',
      desc: 'Repariert die Hülle im Flug. Braucht Energie.' },
    tractor: { name: 'Traktorstrahl',   mul: 0, scale: 0, price: [600], reach: 3, per: 1, unit: '-fache Einsammelweite',
      desc: 'Zieht Drops aus größerer Entfernung an.' },
    copilot: { name: 'Co-Pilot-Sitz',   mul: 0, scale: 0, price: [2500], per: 0.1, unit: '% Schaden der Co-Pilot-Waffe',
      desc: 'Der Co-Pilot bedient einen eigenen Waffenplatz und zielt selbstständig auf den nächsten Gegner.' }
  };
  /* Arten von Zusatzgeräten in fester Reihenfolge und das Feld in SHIPS, das die Zahl der Plätze je Art nennt. */
  SP.EQ_KINDS = ['boost', 'shield', 'gen', 'armor', 'cooler', 'repair', 'tractor', 'copilot'];
  SP.EQ_SLOT = { boost: 'xBoost', shield: 'xShield', gen: 'xGen', armor: 'xArmor', cooler: 'xCooler', repair: 'xRepair', tractor: 'xTractor', copilot: 'xCopilot' };
  SP.eqUpCost = function (kind, slot, lvl) { return Math.round(SP.EQUIP[kind].price[slot] * SP.EQ_UP * lvl); };
  SP.SHIELD_DELAY = 2.6;   // Sekunden nach einem Treffer, bis der Schild wieder lädt (der Schnelllader verkürzt sie um EQUIP.shield.delay)
  /* Energie: Generatoren erzeugen gen pro Sekunde in einen Speicher (cap, + capPerGen je Zusatzgenerator).
     Booster ziehen Energie beim Schub, Schildgeneratoren beim Aufladen. Ist der Speicher leer,
     arbeiten beide nur noch im Verhältnis Erzeugung/Bedarf; ohne Strom bleibt BOOST_MIN des Tempos. */
  SP.ENERGY = { cap: 100, capPerGen: 50, gen: 10, boostBase: 4, boostExtra: 6, shieldBase: 5, shieldExtra: 5, repair: 4, BOOST_MIN: 0.55 };
  /* Waffenkühler: jeder Waffenplatz (auch der des Co-Piloten) hat einen eigenen Kühlplatz. Ein eingebauter Kühler
     senkt die Hitze dieser Waffe um cut, zieht aber draw Energie pro Sekunde, solange die Waffe feuert. */
  SP.WCOOL = { price: 600, cut: 0.4, cutPer: 0.1, draw: 3 };   // cut bei Stufe 1, +cutPer je weiterer Stufe (bis EQ_MAX_LVL)
  SP.wcoolCut = function (lvl) { return lvl > 0 ? SP.WCOOL.cut + SP.WCOOL.cutPer * (lvl - 1) : 0; };
  SP.wcoolUpCost = function (lvl) { return Math.round(SP.WCOOL.price * SP.EQ_UP * lvl); };
  SP.PICKUP_REACH = 110;   // Entfernung, ab der Drops zum Schiff gezogen werden
  /* Tempofaktor für die Bewegung aller normalen Gegner (jede Bewegungsart, auch Seitwärts- und Sturzflug). Gilt nicht für
     Bosse, Gegnergeschosse und Gelände (Meteoriten, Geschütze); Schussfolgen und Zündzeiten bleiben unverändert. */
  SP.ENEMY_SPEED = 1.05;

  /* ---------- Waffenstufen, Hitze, Waffen-Upgrades ----------
     Stufen: zwei gleiche Waffen gleicher Stufe ergeben eine der nächsten Stufe (bis WEAPON_MAX_LVL),
     also 2 für Stufe 2, 4 für Stufe 3, 8 für Stufe 4 usw. Jede Stufe erhöht den Schaden um LVL_DMG.
     Fusionen brauchen zwei Zutaten gleicher Stufe, verbrauchen sie und haben dann diese Stufe.
     Alles lässt sich wieder zerlegen.                                                             */
  SP.WEAPON_MAX_LVL = 10;
  SP.LVL_DMG = 1.2;
  /* Fusion, Stufen-Verschmelzen und Zerlegen kosten nichts: Geld kosten nur die Basiswaffen. */
  /* Streulauf und jede Fusion, in der er steckt: je Waffenstufe perLvl Geschosse (oder Strahlen) mehr je Salve, höchstens max.
     Schaden und Hitze je Salve bleiben wie bei anderen Waffen (sie verteilen sich auf mehr Geschosse); über der Grenze wächst
     nur noch der Schaden je Geschoss. Der Fächer öffnet sich mit der Wurzel der Geschosszahl bis arcMax (Bogenmaß) –
     arc ist der Fächer bei drei Geschossen für Waffen ohne eigenen Wert (breite Strahlen). */
  SP.STREU = { perLvl: 2, max: 15, arc: 0.3, arcMax: 1.1 };
  /* Hitze entsteht pro Schuss: Hitze je Sekunde = Hitze je Geschoss (nach Geschossart) × Hitzefaktor der Waffe (m.heat, sonst 1) × Fusionsfaktor
     × Schüsse pro Sekunde × Geschosse pro Schuss. Mehr Feuerrate und Mehrfachschuss heizen also entsprechend stärker.
     Das Schiff führt cool pro Sekunde ab. Bei 100 überhitzt es und feuert erst unter HEAT_RESUME wieder. */
  SP.HEAT = { bullet: 1.7, orb: 2.8, flame: 0.6, beam: 3, fusion: 1, dreifach: 1 };
  /* Waffen-Upgrades: werden im Flug eingesammelt, liegen im Inventar und werden auf EINE Waffe angewendet
     (höchstens WUP_MAX je Art und Waffe). Sie lassen sich wieder ausbauen. */
  SP.WUP_MAX = 10;
  SP.WUP = {
    rate: { name: 'Feuerrate-Upgrade', short: 'Feuerrate', per: 0.15, color: '#ffe066', sym: 'F', desc: '+15 % Schussfrequenz für eine Waffe – und entsprechend mehr Hitze.' },
    crit: { name: 'Krit-Upgrade', short: 'Krit', per: 0.04, color: '#ff6ad5', sym: 'K', desc: '+4 % Chance auf kritische Treffer (doppelter Schaden) für eine Waffe.' }
  };
  SP.HEAT_RESUME = 70;

  /* ---------- Drops während einer Mission ----------
     attr:  erhöht dauerhaft das Attribut des geflogenen Schiffs um DROP_PTS Punkte (und wirkt sofort).
     wing:  dauerhafter Wingman (bis WING_MAX, gilt für alle Schiffe).
     reflekt: Reflexionsschild, nur für per Sekunden.  w = Häufigkeit.                          */
  SP.DROP_EVERY = [10, 15];   // Sekunden zwischen zwei Drops
  SP.DROP_PTS = 2;            // Attributpunkte je eingesammeltem Attribut-Drop
  SP.WING_MAX = 4;
  SP.PICKUPS = {
    rate:    { name: 'Feuerrate-Upgrade',  sym: 'F', color: '#ffe066', item: 'rate',   w: 3 },
    crit:    { name: 'Krit-Upgrade',       sym: 'K', color: '#ff6ad5', item: 'crit',   w: 2 },
    speed:   { name: 'Tempo +',            sym: 'T', color: '#7dffb0', attr: 'speed',  w: 2 },
    agile:   { name: 'Wendigkeit +',       sym: 'A', color: '#c8ff4d', attr: 'agile',  w: 2 },
    cd:      { name: 'Skill-Abklingzeit −', sym: 'C', color: '#c9a6ff', attr: 'cd',     w: 2 },
    shield:  { name: 'Schild +',           sym: 'S', color: '#4dd8ff', attr: 'shield', w: 3 },
    hull:    { name: 'Hülle +',            sym: 'P', color: '#ffd27a', attr: 'hull',   w: 2 },
    cool:    { name: 'Kühlung +',          sym: 'H', color: '#7df9ff', attr: 'cool',   w: 2 },
    energy:  { name: 'Energie +',          sym: 'E', color: '#b98cff', attr: 'energy', w: 2 },
    wing:    { name: 'Wingman',            sym: 'W', color: '#ffb03d', w: 1 },
    reflekt: { name: 'Reflexionsschild',   sym: 'R', color: '#9dffea', w: 2, per: 8 }
  };
  /* Waffen-Drops: chance = Anteil an allen Drops. lvl = Stufenverteilung je Mission (Zeile 1 = Mission 1): Gewichte für
     Stufe 1, 2, 3, … Die Tabelle reicht bis Mission 10; spätere Missionen nutzen die letzte Zeile. Stufe 10 droppt nie –
     sie entsteht nur durch Verschmelzen. Rechnung dazu: BALANCE.md, Abschnitt „Waffenkurve". */
  SP.WEAPON_DROP = { chance: 0.5, lvl: [
    [1],                              //  1: nur Stufe 1
    [1],                              //  2: nur Stufe 1
    [6, 4],                           //  3: Stufe 1–2
    [2, 5, 3],                        //  4: Stufe 1–3
    [0, 2, 5, 3],                     //  5: Stufe 2–4
    [0, 0, 2, 5, 3],                  //  6: Stufe 3–5
    [0, 0, 0, 2, 5, 3],               //  7: Stufe 4–6
    [0, 0, 0, 0, 2, 5, 3],            //  8: Stufe 5–7
    [0, 0, 0, 0, 0, 0, 8, 9, 3],      //  9: Stufe 7–9
    [0, 0, 0, 0, 0, 0, 0, 5, 5]       // 10: Stufe 8–9
  ] };
})();
