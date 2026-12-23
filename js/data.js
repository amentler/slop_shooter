/* Starfall Protocol – Spieldaten. Alles hier ist reine Konfiguration und kann erweitert werden. */
(function () {
  'use strict';
  const SP = window.SP = window.SP || {};

  /* ---------- Schiffsattribute ---------- */
  /* Jedes Attribut hat 10 Stufen zu je 3 Punkten. Ein eingesammeltes Upgrade gibt dauerhaft DROP_PTS Punkte,
     ein Kauf im Hangar eine ganze Stufe. Die Wirkung steigt mit jedem Punkt (per = Wirkung je Stufe).
     Schaden ist kein Attribut: er steigt nur über die Stufe der Waffe.                                 */
  SP.ATTR_MAX = 10;
  SP.ATTR_PTS = 3;
  SP.MAX_SLOTS = 5;   // höchste Zahl an Waffenplätzen; jedes Schiff legt seine eigene Zahl fest (slots)
  SP.ATTRS = [
    { id: 'hull',   name: 'Hülle',              per: 0.08, unit: '+8 % Hüllenpunkte' },
    { id: 'shield', name: 'Schild',             per: 0.08, unit: '+8 % Schildpunkte' },
    { id: 'speed',  name: 'Geschwindigkeit',    per: 0.04, unit: '+4 % Tempo' },
    { id: 'regen',  name: 'Schildregeneration', per: 0.10, unit: '+10 % Regeneration' },
    { id: 'cd',     name: 'Skill-Abklingzeit',  per: 0.04, unit: '−4 % Abklingzeit' },
    { id: 'cool',   name: 'Kühlung',            per: 0.10, unit: '+10 % Wärmeabfuhr' },
    { id: 'energy', name: 'Energie',            per: 0.08, unit: '+8 % Energieerzeugung' }
  ];
  SP.attrCost = function (lvl) { return [100, 160, 240, 340, 460, 600, 760, 940, 1140, 1360][lvl]; };

  /* ---------- Ausrüstung ----------
     Jedes Schiff hat Booster, Schildgenerator und Energiegenerator als Basisgerät fest eingebaut. Zusätzlich hat es
     0–2 freie Plätze pro Art (xBoost, xShield, … in SHIPS), die durch Kauf gefüllt werden.
     Jedes eingebaute Zusatzgerät hat eine eigene Stufe 1..EQ_MAX_LVL und wird einzeln aufgewertet.
       mul   – fester Zuwachs des Grundwerts durch das Gerät (unabhängig von seiner Stufe)
       scale – Geräte mit scale verstärken das passende Attribut: je Gerätestufe wirkt jeder Attributpunkt
               um EQ_STEP der Grundwirkung stärker (Stufe 1 = +50 %, Stufe 2 = +100 %, …)
       per   – Geräte ohne Attribut: Zuwachs der eigenen Wirkung je weiterer Stufe
       price – Preis des 1. und 2. Zusatzgeräts; Aufwertung von Stufe n auf n+1 kostet price × EQ_UP × n */
  SP.EQ_MAX_LVL = 4;
  SP.EQ_STEP = 0.5;
  SP.EQ_UP = 0.5;
  SP.EQUIP = {
    /* names/descs: Gerät im 1. und im 2. Zusatzplatz – der erste bringt die Grundwirkung, der zweite die Spezialisierung */
    boost:  { name: 'Booster',          attr: 'speed',  mul: 0.15, scale: 1, price: [900, 1800], agile: 0.45,
      names: ['Schubdüse', 'Manöverdüse'],
      descs: ['+15 % Grundtempo.', 'Deutlich wendiger: das Schiff reagiert direkter.'] },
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
  SP.eqUpCost = function (kind, slot, lvl) { return Math.round(SP.EQUIP[kind].price[slot] * SP.EQ_UP * lvl); };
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

  /* ---------- Schiffe ----------
     slots = Waffenplätze; xBoost/xShield/xGen = zusätzliche Ausrüstungsplätze (0–2).
     Später können Schiffe sich auch durch ihre Basisgeräte unterscheiden.               */
  SP.SHIPS = {
    vanguard: {
      name: 'Vanguard', role: 'Ausgewogener Jäger', price: 0, color: '#4dd8ff', slots: 3, xBoost: 1, xShield: 1, xGen: 1, xArmor: 1, xCopilot: 1, xCooler: 1, xRepair: 1, xTractor: 1,
      hull: 100, shield: 50, speed: 300, regen: 9, cool: 14, dmg: 1, rate: 1, crit: 0.05,
      skill: { id: 'nova', name: 'Nova-Salve', cd: 14, desc: 'Ringförmige Salve durchschlagender Geschosse, löscht nahe Projektile.' }
    },
    aegis: {
      name: 'Aegis', role: 'Gepanzerter Kreuzer', price: 45000, color: '#5dff9a', slots: 5, xBoost: 0, xShield: 2, xGen: 2, xArmor: 2, xCopilot: 1, xCooler: 2, xRepair: 1, xTractor: 0,
      hull: 170, shield: 90, speed: 230, regen: 11, cool: 28, dmg: 0.9, rate: 1, crit: 0.05,
      skill: { id: 'schild', name: 'Schutzimpuls', cd: 16, desc: 'Kurzzeitig unverwundbar, Schild voll, Druckwelle gegen Projektile und Gegner.' }
    },
    phantom: {
      name: 'Phantom', role: 'Schneller Abfangjäger', price: 5000, color: '#c77dff', slots: 2, xBoost: 2, xShield: 0, xGen: 1, xArmor: 0, xCopilot: 0, xCooler: 0, xRepair: 0, xTractor: 1,
      hull: 70, shield: 40, speed: 390, regen: 9, cool: 11, dmg: 1.35, rate: 1.25, crit: 0.12,
      skill: { id: 'phase', name: 'Phasenmodus', cd: 12, desc: 'Vier Sekunden unangreifbar, schneller und mit erhöhter Feuerrate.' }
    },
    corsair: {
      name: 'Corsair', role: 'Schweres Kanonenboot', price: 14000, color: '#ff9f43', slots: 4, xBoost: 2, xShield: 1, xGen: 2, xArmor: 1, xCopilot: 1, xCooler: 2, xRepair: 1, xTractor: 1,
      hull: 125, shield: 60, speed: 280, regen: 9, cool: 19, dmg: 0.95, rate: 1, crit: 0.07,
      skill: { id: 'overcharge', name: 'Überladung', cd: 18, desc: 'Fünf Sekunden lang entsteht keine Hitze, die Waffen kühlen sofort ab und feuern schneller.' }
    }
  };

  /* ---------- Waffen ----------
     Alle Waffen leiten sich von der Pistole ab; m verändert ihr Profil:
       form   – Geschossart: bullet | orb | flame | beam
       dmg, rate, speed, size, range, width – Multiplikatoren
       count, arc, jitter, pierce, burn     – Zuschläge
       explode – Explosionsradius
     unlock = Anzahl abgeschlossener Missionen, ab der die Basiswaffe kaufbar ist und droppt.
     from   = Fusionsrezept (Basiswaffen).

     Stufen: zwei gleiche Waffen gleicher Stufe ergeben eine der nächsten Stufe (bis WEAPON_MAX_LVL),
     also 2 für Stufe 2, 4 für Stufe 3, 8 für Stufe 4 usw. Jede Stufe erhöht den Schaden um LVL_DMG.
     Fusionen brauchen zwei Zutaten gleicher Stufe, verbrauchen sie und haben dann diese Stufe.
     Alles lässt sich wieder zerlegen.                                                             */
  SP.WEAPON_MAX_LVL = 10;
  SP.LVL_DMG = 1.2;
  SP.FUSE_FEE = { 2: 300, 3: 600 };   // Credits je Fusion (Zweier-/Dreifach-Fusion); Stufen-Verschmelzen und Zerlegen sind gratis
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

  SP.MODULES = {
    /* Standardwaffe – keine Fusionszutat, aber stufbar */
    pistole: { name: 'Pistole', cat: 'Standard', price: 150, unlock: 0, color: '#ffe066',
      desc: 'Standardwaffe mit normaler Munition. Solide, ohne Besonderheiten.',
      m: {} },
    /* Basis – Läufe */
    kanone: { name: 'Schnellfeuer-Kanone', cat: 'Lauf', price: 350, unlock: 0, color: '#ffe066',
      desc: 'Fast doppelte Schussfrequenz, dafür schwächere Einzeltreffer.',
      m: { rate: 1.9, dmg: 0.62, jitter: 0.04 } },
    gewehr: { name: 'Gewehrlauf', cat: 'Lauf', price: 400, unlock: 0, color: '#fff2b0',
      desc: 'Sehr schnelle, präzise Geschosse mit hohem Schaden, durchschlägt ein Ziel.',
      m: { speed: 1.9, dmg: 1.55, rate: 0.8, pierce: 1, heat: 1.3 } },
    streu: { name: 'Streulauf', cat: 'Lauf', price: 350, unlock: 0, color: '#ffe066',
      desc: 'Zwei zusätzliche Geschosse im Fächer, jedes etwas schwächer.',
      m: { count: 2, arc: 0.34, dmg: 0.6 } },
    laser: { name: 'Laser-Fokus', cat: 'Lauf', price: 600, unlock: 1, color: '#ff4d6d',
      desc: 'Gezielter Dauerstrahl, trifft sofort und ohne Streuung.',
      m: { form: 'beam', prio: 3, dmg: 1.25 } },
    /* Basis – Munition */
    blase: { name: 'Energieblase', cat: 'Munition', price: 400, unlock: 0, color: '#4dd8ff',
      desc: 'Große, langsamere Energieprojektile mit viel Schaden und kleinem Flächeneffekt.',
      m: { form: 'orb', prio: 1, dmg: 1.6, speed: 0.65, size: 2, rate: 0.8, explode: 24 } },
    flamme: { name: 'Flammen-Munition', cat: 'Munition', price: 500, unlock: 1, color: '#ff8a3d',
      desc: 'Flammenwerfer: kurze Reichweite, trifft alles im Kegel und setzt Gegner in Brand.',
      m: { form: 'flame', prio: 2, dmg: 0.3, rate: 5, speed: 0.6, jitter: 0.2, burn: 6 } },

    /* Fusionen */
    sturm: { name: 'Sturmgewehr', from: ['kanone', 'gewehr'], craft: 600, color: '#fff2b0',
      desc: 'Superschnelles Gewehr: hohe Frequenz, schnelle durchschlagende Geschosse.',
      m: { form: 'bullet', prio: 5, rate: 1.8, dmg: 1.05, speed: 1.9, pierce: 1, jitter: 0.03 } },
    flak: { name: 'Flak-Batterie', from: ['kanone', 'streu'], craft: 600, color: '#ffc24d',
      desc: 'Schneller Splitterfächer, dessen Geschosse beim Einschlag detonieren.',
      m: { form: 'bullet', prio: 5, rate: 1.7, count: 2, arc: 0.38, dmg: 0.5, explode: 22, heat: 0.77 } },
    puls: { name: 'Pulslaser', from: ['kanone', 'laser'], craft: 700, color: '#ff4d6d',
      desc: 'Rasend schnelle Laserimpulse, durchschlagen ein Ziel.',
      m: { form: 'bullet', prio: 5, rate: 2.4, dmg: 0.75, speed: 2.4, pierce: 1 } },
    brand: { name: 'Brandgeschosse', from: ['kanone', 'flamme'], craft: 700, color: '#ff8a3d',
      desc: 'Schnellfeuer mit brennenden Geschossen – starker Schaden über Zeit.',
      m: { form: 'bullet', prio: 5, rate: 1.8, dmg: 0.9, burn: 14 } },
    repet: { name: 'Plasma-Repetierer', from: ['kanone', 'blase'], craft: 700, color: '#4dd8ff',
      desc: 'Energieblasen in schneller Folge.',
      m: { form: 'orb', prio: 5, rate: 1.6, dmg: 1.15, size: 1.3, speed: 0.9, explode: 18 } },
    splitter: { name: 'Splitterlauf', from: ['gewehr', 'streu'], craft: 600, color: '#fff2b0',
      desc: 'Enger Fächer aus drei schnellen, durchschlagenden Geschossen.',
      m: { form: 'bullet', prio: 5, count: 2, arc: 0.22, dmg: 0.75, speed: 1.8, pierce: 1 } },
    rail: { name: 'Railgun', from: ['gewehr', 'laser'], craft: 800, color: '#b8a6ff',
      desc: 'Dauerstrahl, der sämtliche Ziele in seiner Linie durchdringt.',
      m: { form: 'beam', prio: 5, dmg: 1.7, pierce: 99, width: 1.3 } },
    lanze: { name: 'Thermallanze', from: ['gewehr', 'flamme'], craft: 700, color: '#ffb03d',
      desc: 'Gebündelter Flammenstrahl mit mehr als doppelter Reichweite.',
      m: { form: 'flame', prio: 5, dmg: 0.42, rate: 5, speed: 0.75, range: 1.7, jitter: 0.05, burn: 8 } },
    ion: { name: 'Ionenlanze', from: ['gewehr', 'blase'], craft: 700, color: '#7df9ff',
      desc: 'Schnelle, schwere Energieladung, die mehrere Ziele durchschlägt.',
      m: { form: 'orb', prio: 5, speed: 1.5, dmg: 2.2, pierce: 3, rate: 0.8, size: 1.5 } },
    breit: { name: 'Breitbandstrahl', from: ['streu', 'laser'], craft: 800, color: '#ff6ad5',
      desc: 'Breiter Strahl, der alles in seiner Bahn gleichzeitig trifft.',
      m: { form: 'beam', prio: 5, dmg: 1.75, width: 5, pierce: 99 } },
    feuersturm: { name: 'Feuersturm', from: ['streu', 'flamme'], craft: 700, color: '#ff8a3d',
      desc: 'Weiter Flammenkegel, ideal gegen Schwärme auf kurze Distanz.',
      m: { form: 'flame', prio: 5, count: 2, arc: 0.7, dmg: 0.2, rate: 5, speed: 0.6, jitter: 0.12, burn: 6, heat: 0.87 } },
    schrot: { name: 'Plasmaschrot', from: ['streu', 'blase'], craft: 700, color: '#4dd8ff',
      desc: 'Fächer aus drei Energieblasen.',
      m: { form: 'orb', prio: 5, count: 2, arc: 0.4, dmg: 0.85, rate: 0.85, speed: 0.85, size: 1.6, explode: 20, heat: 0.75 } },
    hitze: { name: 'Hitzestrahl', from: ['laser', 'flamme'], craft: 800, color: '#ff8a3d',
      desc: 'Laserstrahl, der sein Ziel dauerhaft in Brand setzt.',
      m: { form: 'beam', prio: 5, dmg: 1.6, burn: 16 } },
    photon: { name: 'Photonengeschoss', from: ['laser', 'blase'], craft: 800, color: '#e8f4ff',
      desc: 'Gleißende Lichtkugel, sehr schnell, durchdringt alle Ziele.',
      m: { form: 'orb', prio: 5, speed: 2, dmg: 2, pierce: 99, size: 1.4, rate: 0.9 } },
    explosiv: { name: 'Explosivgeschosse', from: ['flamme', 'blase'], craft: 800, color: '#ff6a3d',
      desc: 'Geschosse mit großem Explosionsradius und Brandwirkung.',
      m: { form: 'bullet', prio: 5, dmg: 1.9, rate: 0.85, size: 1.4, explode: 70, burn: 5, heat: 1.45 } },

    /* Dreifach-Fusionen: from nennt die drei Basismodule. Herstellbar aus einer beliebigen
       Zweier-Fusion dieser Module plus dem fehlenden dritten Basismodul.                    */
    kugelhagel: { name: 'Kugelhagel', from: ['kanone', 'gewehr', 'streu'], craft: 1500, color: '#fff2b0',
      desc: 'Sturmgewehr im Dreierfächer: schnell, präzise, durchschlagend.',
      m: { form: 'bullet', prio: 6, rate: 1.8, count: 2, arc: 0.22, dmg: 0.6, speed: 1.8, pierce: 1, heat: 0.75 } },
    gauss: { name: 'Gauss-Repetierer', from: ['kanone', 'gewehr', 'laser'], craft: 1500, color: '#ff4d6d',
      desc: 'Extrem schnelle Laserimpulse, die mehrere Ziele durchschlagen.',
      m: { form: 'bullet', prio: 6, rate: 2.6, dmg: 1.0, speed: 2.6, pierce: 3 } },
    drachen: { name: 'Drachenatem-Gewehr', from: ['kanone', 'gewehr', 'flamme'], craft: 1500, color: '#ff8a3d',
      desc: 'Schnelle, durchschlagende Brandgeschosse mit starkem Feuerschaden.',
      m: { form: 'bullet', prio: 6, rate: 1.8, dmg: 1.25, speed: 1.9, pierce: 1, burn: 18 } },
    ionensturm: { name: 'Ionensturm', from: ['kanone', 'gewehr', 'blase'], craft: 1500, color: '#7df9ff',
      desc: 'Ionenlanzen in schneller Folge.',
      m: { form: 'orb', prio: 6, rate: 1.6, dmg: 1.6, speed: 1.5, pierce: 3, size: 1.3 } },
    pulsfaecher: { name: 'Pulsfächer', from: ['kanone', 'streu', 'laser'], craft: 1500, color: '#ff4d6d',
      desc: 'Dreierfächer aus rasenden Laserimpulsen.',
      m: { form: 'bullet', prio: 6, rate: 2.2, count: 2, arc: 0.3, dmg: 0.5, speed: 2.4, pierce: 1, heat: 0.67 } },
    brandhagel: { name: 'Brandhagel', from: ['kanone', 'streu', 'flamme'], craft: 1500, color: '#ffb03d',
      desc: 'Flak-Fächer, dessen Splitter detonieren und Gegner in Brand setzen.',
      m: { form: 'bullet', prio: 6, rate: 1.7, count: 2, arc: 0.38, dmg: 0.5, burn: 12, explode: 24, heat: 0.67 } },
    plasmasturm: { name: 'Plasmasturm', from: ['kanone', 'streu', 'blase'], craft: 1500, color: '#4dd8ff',
      desc: 'Schneller Fächer aus Energieblasen.',
      m: { form: 'orb', prio: 6, rate: 1.5, count: 2, arc: 0.4, dmg: 0.7, size: 1.3, speed: 0.9, explode: 20, heat: 0.57 } },
    thermopuls: { name: 'Thermopuls', from: ['kanone', 'laser', 'flamme'], craft: 1500, color: '#ff6a3d',
      desc: 'Laserimpulse im Schnellfeuer, die ihr Ziel entzünden.',
      m: { form: 'bullet', prio: 6, rate: 2.4, dmg: 0.8, speed: 2.4, pierce: 1, burn: 18 } },
    photonenbombe: { name: 'Photonenbombe', from: ['kanone', 'laser', 'blase'], craft: 1500, color: '#e8f4ff',
      desc: 'Photonenladungen in rascher Folge, die mit großem Radius detonieren.',
      m: { form: 'orb', prio: 6, rate: 1.3, dmg: 2.0, speed: 1.6, size: 1.7, explode: 80 } },
    napalm: { name: 'Napalmwerfer', from: ['kanone', 'flamme', 'blase'], craft: 1500, color: '#ff6a3d',
      desc: 'Explosivgeschosse im Schnellfeuer mit kräftiger Brandwirkung.',
      m: { form: 'bullet', prio: 6, rate: 1.5, dmg: 1.35, size: 1.3, explode: 65, burn: 10 } },
    prisma: { name: 'Prismen-Railgun', from: ['gewehr', 'streu', 'laser'], craft: 1500, color: '#b8a6ff',
      desc: 'Drei Railgun-Strahlen im Fächer, jeder durchdringt alles.',
      m: { form: 'beam', prio: 6, count: 2, arc: 0.3, dmg: 0.85, pierce: 99, heat: 0.6 } },
    drachenfaecher: { name: 'Drachenfächer', from: ['gewehr', 'streu', 'flamme'], craft: 1500, color: '#ffb03d',
      desc: 'Drei weitreichende Flammenlanzen im Fächer.',
      m: { form: 'flame', prio: 6, count: 2, arc: 0.5, dmg: 0.22, rate: 5, speed: 0.75, range: 1.6, jitter: 0.06, burn: 8, heat: 0.76 } },
    ionenfaecher: { name: 'Ionenfächer', from: ['gewehr', 'streu', 'blase'], craft: 1500, color: '#7df9ff',
      desc: 'Drei schnelle Ionenladungen, die mehrere Ziele durchschlagen.',
      m: { form: 'orb', prio: 6, count: 2, arc: 0.3, dmg: 1.2, rate: 0.85, speed: 1.4, pierce: 3, size: 1.4, heat: 0.9 } },
    sonnenlanze: { name: 'Sonnenlanze', from: ['gewehr', 'laser', 'flamme'], craft: 1500, color: '#ffc24d',
      desc: 'Alles durchdringender Strahl, der jedes getroffene Ziel entzündet.',
      m: { form: 'beam', prio: 6, dmg: 2.25, pierce: 99, width: 1.5, burn: 18 } },
    photonenlanze: { name: 'Photonenlanze', from: ['gewehr', 'laser', 'blase'], craft: 1500, color: '#e8f4ff',
      desc: 'Gewaltige Lichtladung mit extremem Tempo, durchdringt alle Ziele.',
      m: { form: 'orb', prio: 6, speed: 2.4, dmg: 2.9, pierce: 99, size: 1.8, rate: 0.9, heat: 1.4 } },
    panzerbrecher: { name: 'Panzerbrecher', from: ['gewehr', 'flamme', 'blase'], craft: 1500, color: '#ff6a3d',
      desc: 'Schweres Hochgeschwindigkeitsgeschoss, das durchschlägt und explodiert.',
      m: { form: 'bullet', prio: 6, speed: 1.8, dmg: 2.8, rate: 0.8, pierce: 1, explode: 60, burn: 8, size: 1.4, heat: 2.15 } },
    glutvorhang: { name: 'Glutvorhang', from: ['streu', 'laser', 'flamme'], craft: 1500, color: '#ff8a3d',
      desc: 'Sehr breiter Strahl, der alles in seiner Bahn trifft und in Brand setzt.',
      m: { form: 'beam', prio: 6, width: 5.5, dmg: 1.9, pierce: 99, burn: 14 } },
    photonenfaecher: { name: 'Photonenfächer', from: ['streu', 'laser', 'blase'], craft: 1500, color: '#e8f4ff',
      desc: 'Drei Photonengeschosse gleichzeitig, jedes durchdringt alle Ziele.',
      m: { form: 'orb', prio: 6, count: 2, arc: 0.32, speed: 2, dmg: 1.15, pierce: 99, size: 1.3, rate: 0.9, heat: 0.92 } },
    streubomben: { name: 'Streubomben', from: ['streu', 'flamme', 'blase'], craft: 1500, color: '#ff6a3d',
      desc: 'Fächer aus drei Explosivgeschossen.',
      m: { form: 'bullet', prio: 6, count: 2, arc: 0.4, dmg: 0.85, rate: 0.85, explode: 55, burn: 5, size: 1.3 } },
    supernova: { name: 'Supernova', from: ['laser', 'flamme', 'blase'], craft: 1500, color: '#fff0c8',
      desc: 'Weißglühende Lichtkugel: durchdringt alles, detoniert bei jedem Treffer und verbrennt.',
      m: { form: 'orb', prio: 6, speed: 1.6, dmg: 2.2, rate: 0.9, pierce: 99, size: 1.6, explode: 50, burn: 14 } }
  };

  /* Herstellungswege einer Fusion: Liste von Zutaten-Paaren [Modul, Modul]. */
  SP.fusionRoutes = function (id) {
    const d = SP.MODULES[id];
    if (!d.from) return [];
    if (d.from.length === 2) return [d.from.slice()];
    const out = [];
    Object.keys(SP.MODULES).forEach(function (t) {
      const f = SP.MODULES[t].from;
      if (!f || f.length !== 2 || d.from.indexOf(f[0]) < 0 || d.from.indexOf(f[1]) < 0) return;
      out.push([t, d.from.filter(function (b) { return f.indexOf(b) < 0; })[0]]);
    });
    return out;
  };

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

  /* ---------- Gegner ----------
     ai = Bewegungsart (straight | sine | hover | home in game.js, alle weiteren in enemyAI in game.js).
     Zusatzfelder der neuen Typen:
       gun   – eigene Schussfolge der KI (every s, speed)        lay  – legt Gegner des Typs type ab (every s, höchstens max)
       guard – Schild: up s undurchdringlich, dann down s offen   split – zerfällt beim Abschuss in n Gegner des Typs type
       bay   – stößt je Start zwei Gegner des Typs type aus       fuse/blast – Mine: Zündzeit s, dann n Geschosse im Kreis
       solid – wird als gefüllte Fläche gezeichnet (Meteorit, Geschütz) statt als Vektorlinie                       */
  SP.ENEMIES = {
    drone:    { name: 'Drohne',   hp: 7,   r: 13, speed: 105, ai: 'straight', credits: 5,  color: '#ff5566' },
    jaeger:   { name: 'Jäger',    hp: 20,  r: 14, speed: 85,  ai: 'sine',     credits: 10, color: '#ff9a3d', fire: { every: 2.9, type: 'down', speed: 160 } },
    schuetze: { name: 'Schütze',  hp: 36,  r: 16, speed: 100, ai: 'hover',    credits: 16, color: '#ff4dc4', fire: { every: 2.5, type: 'aim',  speed: 170 } },
    kamikaze: { name: 'Kamikaze', hp: 10,  r: 12, speed: 175, ai: 'home',     credits: 9,  color: '#ffe14d' },
    panzer:   { name: 'Panzer',   hp: 110, r: 22, speed: 45,  ai: 'straight', credits: 40, color: '#a97dff', fire: { every: 3.3, type: 'fan3', speed: 145 } },
    /* Querläufer: fliegt seitlich ein, kreuzt das Feld und lässt dabei Geschosse senkrecht fallen. Spalte < 0,5 = von links;
       je näher die Spalte an der Mitte, desto tiefer die Bahn. */
    querlaeufer: { name: 'Querläufer', hp: 14, r: 13, speed: 150, ai: 'cross',   credits: 12, color: '#ff7a5a', gun: { every: 0.9, speed: 150 } },
    /* Minenleger: pendelt langsam abwärts und setzt Minen ab. Minen treiben, blinken vor der Zündung und lassen sich abschießen. */
    minenleger:  { name: 'Minenleger', hp: 55, r: 17, speed: 48,  ai: 'layer',   credits: 26, color: '#ffb84d', lay: { type: 'mine', every: 2.3, max: 5 } },
    mine:        { name: 'Mine',       hp: 6,  r: 9,  speed: 26,  ai: 'mine',    credits: 1,  color: '#ff7a2e', fuse: 4.5, blast: { n: 8, speed: 110 } },
    /* Bollwerk: Schild hält alles ab; öffnet ihn zum Feuern (Dreierfächer) und ist dann verwundbar. */
    bollwerk:    { name: 'Bollwerk',   hp: 44, r: 17, speed: 90,  ai: 'bulwark', credits: 28, color: '#8fb4ff', guard: { up: 2.6, down: 2.4 }, gun: { speed: 150 } },
    /* Spalter: zerbricht beim Abschuss in zwei schnelle Scherben, die auseinanderstieben. */
    spalter:     { name: 'Spalter',    hp: 40, r: 18, speed: 62,  ai: 'sine',    credits: 18, color: '#9dff5a', split: { type: 'scherbe', n: 2 } },
    scherbe:     { name: 'Scherbe',    hp: 5,  r: 9,  speed: 125, ai: 'shard',   credits: 4,  color: '#c8ff7a' },
    /* Brutschiff: hält oben an und stößt in festen Abständen Drohnenpaare aus; die Schächte leuchten vorher auf. */
    brutschiff:  { name: 'Brutschiff', hp: 150, r: 24, speed: 55, ai: 'carrier', credits: 60, color: '#e05aff', bay: { type: 'drone', every: 3.2, max: 4 } },
    /* Stachel: richtet sich oben auf den Spieler aus (Ziellinie), rastet ein und stürzt dann senkrecht herab. */
    stachel:     { name: 'Stachel',    hp: 10, r: 11, speed: 140, ai: 'lance',   credits: 12, color: '#ff3d3d' },
    /* Gelände-Gegner: zerstörbarer Meteorit (Größe und Leben setzt das Meteoritenfeld) und stationäres Geschütz
       (sitzt auf einer Gangwand oder Waffenplattform, dreht das Rohr zum Spieler und feuert in Rohrrichtung). */
    meteor:      { name: 'Meteorit',   hp: 26, r: 20, speed: 70,  ai: 'rock',    credits: 2,  color: '#ffa45a', solid: 'rock' },
    geschuetz:   { name: 'Geschütz',   hp: 60, r: 12, speed: 0,   ai: 'turret',  credits: 22, color: '#ff5a4d', solid: 'turret', gun: { every: 2.4, speed: 165, turn: 2.2 } }
  };

  SP.BOSSES = {
    goliath:     { name: 'Goliath',     hp: 900,   r: 46, credits: 150,  color: '#ff7a3d' },
    hydra:       { name: 'Hydra',       hp: 1900,  r: 36, credits: 300,  color: '#4dffb8' },
    leviathan:   { name: 'Leviathan',   hp: 3400,  r: 52, credits: 500,  color: '#ff4d8a' },
    arachne:     { name: 'Arachne',     hp: 4800,  r: 46, credits: 750,  color: '#ffb03d' },
    matriarchin: { name: 'Matriarchin', hp: 5400,  r: 50, credits: 1100, color: '#c77dff' },
    erebos:      { name: 'Erebos',      hp: 9000,  r: 56, credits: 1600, color: '#ff4d4d' }
  };

  /* ---------- Gelände ----------
     Feste, gefüllte Flächen, die nach unten durchs Bild ziehen und den Flugraum einengen. Je Mission als Liste
     terrain: [...] in den Level-Daten; t = Zeitpunkt in Sekunden, zu dem der Abschnitt angekündigt wird.
       { kind: 'meteore', t, dur, every, size: [min, max], fest, speed: [min, max] }
           Meteoritenfeld: dur Sekunden lang alle every Sekunden ein Brocken; Anteil fest ist unzerstörbar
           (kalt, grau), der Rest zerstörbar (warm, glühende Risse; Gegnertyp meteor).
       { kind: 'gang', t, speed, step, color, walls: [[links, rechts], ...], guns: [[Station, 'l'|'r'], ...] }
           Flug durch ein Großschiff: Wandbreite links/rechts als Anteil der Feldbreite an Stationen im Abstand
           step; dazwischen verlaufen die Wände gerade. Anfang und Ende laufen von selbst aus dem Bild.
           Die Engine hält die freie Breite bei mindestens (1 − GANG_MAX) der Feldbreite.
       { kind: 'plattform', t, x, w, h, speed, color, guns: [[dx, dy], ...] }
           Waffenplattform: Platte um die Spalte x (0..1) mit Geschützen relativ zur Mitte (an der Unterkante, damit sie treffbar sind).
     Regeln: Berührung kostet touch × dmgMul Hülle/Schild und schiebt das Schiff heraus (kein Soforttod);
     Geschosse beider Seiten und Strahlen enden am Gelände; Gegner überfliegen es. Der Boss kommt erst,
     wenn das Gelände durchgezogen ist.                                                                   */
  SP.TERRAIN = { touch: 8, GANG_MAX: 0.64, lead: 180, warn: { meteore: 'METEORITENFELD', gang: 'ENGSTELLE VORAUS', plattform: 'WAFFENPLATTFORM' } };

  /* ---------- Level ----------
     Welle: [Zeit s, Gegnertyp, Anzahl, Abstand s, Position]
     Position: Zahl 0..1 = feste Spalte, 'r' zufällig, 's' Fächer links→rechts,
               'z' rechts→links, 'v' abwechselnd links/rechts                     */
  SP.LEVELS = [
    {
      id: 'truemmer', name: 'Trümmerfeld', boss: 'goliath', tint: '#2a6cff',
      desc: 'Wrackteile einer alten Flotte. Der schwere Kreuzer Goliath bewacht den Durchgang.',
      hpMul: 1, dmgMul: 1, creditMul: 1, reward: 200,
      waves: [
        [1, 'drone', 5, 0.45, 0.3], [5, 'drone', 5, 0.45, 0.7], [9, 'jaeger', 3, 0.8, 's'],
        [14, 'drone', 8, 0.3, 'r'], [19, 'jaeger', 4, 0.7, 'z'], [24, 'schuetze', 2, 1.5, 'v'],
        [29, 'drone', 10, 0.25, 's'], [34, 'kamikaze', 4, 0.6, 'r'], [39, 'jaeger', 5, 0.6, 'r'],
        [44, 'schuetze', 3, 1.2, 'r'], [50, 'drone', 12, 0.22, 'z'], [55, 'panzer', 1, 0, 0.5],
        [58, 'kamikaze', 5, 0.5, 'r'], [63, 'jaeger', 6, 0.5, 's']
      ]
    },
    {
      id: 'nebel', name: 'Ionen-Nebel', boss: 'hydra', tint: '#19c9a0',
      desc: 'Elektrisch geladene Wolken stören die Sensoren. Kommandant Hydra jagt hier.',
      hpMul: 1.4, dmgMul: 1.1, creditMul: 1, reward: 400,
      waves: [
        [1, 'jaeger', 5, 0.5, 's'], [5, 'kamikaze', 5, 0.45, 'r'], [9, 'schuetze', 3, 1, 'v'],
        [13, 'drone', 12, 0.2, 'z'], [17, 'panzer', 1, 0, 0.3], [20, 'jaeger', 6, 0.45, 'r'],
        [25, 'kamikaze', 6, 0.4, 'v'], [29, 'schuetze', 4, 0.9, 'r'], [34, 'panzer', 2, 2, 'v'],
        [39, 'drone', 14, 0.18, 's'], [43, 'jaeger', 6, 0.45, 'z'], [48, 'kamikaze', 8, 0.35, 'r'],
        [53, 'schuetze', 4, 0.8, 's'], [58, 'panzer', 2, 1.5, 'v'], [62, 'jaeger', 8, 0.4, 'r'],
        [67, 'drone', 14, 0.16, 'z'],
        /* neu: Querläufer als erste Bedrohung von der Seite – erst ein Paar, später vier */
        [22.5, 'querlaeufer', 2, 1.4, 'v'], [50.5, 'querlaeufer', 4, 0.9, 'v']
      ]
    },
    {
      id: 'zitadelle', name: 'Zitadelle', boss: 'leviathan', tint: '#d0348a',
      desc: 'Die Festung des Feindes. Im Kern wartet der Leviathan.',
      hpMul: 1.7, dmgMul: 1.15, creditMul: 1, reward: 700,
      waves: [
        [1, 'schuetze', 4, 0.7, 's'], [5, 'kamikaze', 8, 0.35, 'r'], [9, 'panzer', 2, 1.5, 'v'],
        [13, 'jaeger', 8, 0.35, 'z'], [17, 'drone', 16, 0.15, 'r'], [21, 'schuetze', 5, 0.7, 'r'],
        [26, 'panzer', 3, 1.2, 's'], [31, 'kamikaze', 10, 0.3, 'v'], [35, 'jaeger', 8, 0.35, 's'],
        [40, 'schuetze', 5, 0.6, 'z'], [45, 'panzer', 3, 1, 'r'], [50, 'drone', 18, 0.14, 's'],
        [54, 'kamikaze', 10, 0.28, 'r'], [59, 'jaeger', 10, 0.3, 'z'], [64, 'panzer', 4, 1, 'v'],
        [70, 'schuetze', 6, 0.5, 'r'], [75, 'kamikaze', 12, 0.25, 'r'],
        /* neu: Spalter eingeführt (erst zwei allein), Querläufer als Flankendruck */
        [15, 'spalter', 2, 1.6, 'v'], [47.5, 'querlaeufer', 4, 0.8, 'v'], [67, 'spalter', 3, 1.1, 's']
      ]
    },
    {
      /* Bogen: ruhiger Einstieg im ersten Geröll – Minenleger allein – Minen + Kamikaze – Waffenplattformen –
         Bollwerk allein, dann im Verbund – dichtes Meteoritenfeld mit Minen – Arachne. */
      id: 'guertel', name: 'Minengürtel', boss: 'arachne', tint: '#e08a1a',
      desc: 'Ein vermintes Meteoritenfeld mit Waffenplattformen. Die Minenweberin Arachne spinnt hier ihr Netz.',
      hpMul: 3, dmgMul: 1.3, creditMul: 2, reward: 1100,
      terrain: [
        { kind: 'meteore', t: 10, dur: 14, every: 1.1, size: [14, 28], fest: 0.25, speed: [55, 85] },
        { kind: 'plattform', t: 36, x: 0.24, w: 100, h: 44, speed: 62, color: '#ffb84d', guns: [[-27, 20], [27, 20]] },
        { kind: 'plattform', t: 41, x: 0.76, w: 70, h: 44, speed: 62, color: '#ffb84d', guns: [[0, 20]] },
        { kind: 'meteore', t: 64, dur: 20, every: 0.8, size: [16, 40], fest: 0.4, speed: [55, 90] }
      ],
      waves: [
        [1, 'jaeger', 6, 0.45, 's'], [5, 'querlaeufer', 3, 0.9, 'v'],
        [13, 'minenleger', 1, 0, 0.5], [18, 'drone', 10, 0.22, 'r'],
        [24, 'minenleger', 2, 2.5, 'v'], [26, 'kamikaze', 6, 0.4, 'r'],
        [32, 'schuetze', 3, 0.9, 's'],
        [44, 'drone', 10, 0.2, 'z'], [48, 'bollwerk', 1, 0, 0.5],
        [53, 'querlaeufer', 4, 0.7, 'v'], [56, 'bollwerk', 2, 1.5, 'v'], [58, 'jaeger', 6, 0.4, 'r'],
        [63, 'spalter', 3, 1.2, 's'],
        [69, 'minenleger', 2, 2, 'v'], [73, 'kamikaze', 6, 0.4, 'r'],
        [79, 'panzer', 2, 1.5, 'v'], [84, 'bollwerk', 2, 1.2, 'v'], [86, 'drone', 14, 0.16, 'r']
      ]
    },
    {
      /* Bogen: Schwarm im freien Raum – Brutschiff allein – erster Rumpfgang mit Wandgeschützen und Stacheln –
         Atempause im Freien – zweiter, engerer Gang mit Bollwerken – Matriarchin im Kern. */
      id: 'traeger', name: 'Schwarmträger', boss: 'matriarchin', tint: '#7a4dff',
      desc: 'Mitten durch den Rumpf eines Brutträgers: enge Gänge, Wandgeschütze, Drohnenschwärme. Im Kern wacht die Matriarchin.',
      hpMul: 4, dmgMul: 1.4, creditMul: 2.3, reward: 1600,
      terrain: [
        { kind: 'gang', t: 24, speed: 70, step: 120, color: '#a98cff',
          walls: [[0.10, 0.10], [0.24, 0.10], [0.30, 0.14], [0.14, 0.30], [0.10, 0.34], [0.26, 0.26], [0.32, 0.10], [0.12, 0.12]],
          guns: [[2, 'l'], [4, 'r'], [6, 'l']] },
        { kind: 'gang', t: 66, speed: 70, step: 110, color: '#a98cff',
          walls: [[0.14, 0.14], [0.30, 0.30], [0.12, 0.34], [0.34, 0.12], [0.34, 0.26], [0.16, 0.34], [0.30, 0.30], [0.30, 0.12], [0.14, 0.14]],
          guns: [[1, 'r'], [3, 'l'], [4, 'r'], [6, 'l'], [7, 'r']] }
      ],
      waves: [
        [1, 'drone', 14, 0.18, 's'], [5, 'spalter', 3, 1, 'v'],
        [10, 'brutschiff', 1, 0, 0.5], [16, 'querlaeufer', 4, 0.7, 'v'],
        [21, 'stachel', 2, 1.4, 'v'],
        [30, 'drone', 8, 0.3, 0.5], [35, 'stachel', 3, 1.3, 0.5], [40, 'kamikaze', 6, 0.45, 0.5],
        [45, 'schuetze', 2, 1.5, 0.5], [49, 'drone', 10, 0.25, 0.5],
        [56, 'brutschiff', 2, 3, 'v'], [58, 'querlaeufer', 5, 0.6, 'v'], [62, 'spalter', 3, 1, 's'],
        [72, 'bollwerk', 1, 0, 0.5], [76, 'kamikaze', 8, 0.4, 0.5], [81, 'stachel', 4, 1.1, 0.5],
        [86, 'bollwerk', 2, 2, 0.5], [90, 'drone', 12, 0.2, 0.5], [94, 'spalter', 2, 1.5, 0.5]
      ]
    },
    {
      /* Bogen: alles Gelernte im Wechsel – Geröll, Plattformen, der Torgang mit dichter Geschützreihe,
         letzte Atempause, Schlussansturm im Meteoritenfeld – Erebos mit vier Phasen. */
      id: 'schlund', name: 'Schlund', boss: 'erebos', tint: '#e0302a',
      desc: 'Der letzte Zugang: Geröll, Plattformen und der Torgang der Festung. Dahinter wartet Erebos.',
      hpMul: 4.2, dmgMul: 1.2, creditMul: 2.25, reward: 2400,
      terrain: [
        { kind: 'meteore', t: 6, dur: 14, every: 0.9, size: [14, 34], fest: 0.35, speed: [60, 95] },
        { kind: 'plattform', t: 26, x: 0.5, w: 120, h: 46, speed: 64, color: '#ff7a5a', guns: [[-36, 21], [36, 21]] },
        { kind: 'plattform', t: 33, x: 0.2, w: 76, h: 44, speed: 64, color: '#ff7a5a', guns: [[0, 20]] },
        { kind: 'plattform', t: 33, x: 0.8, w: 76, h: 44, speed: 64, color: '#ff7a5a', guns: [[0, 20]] },
        { kind: 'gang', t: 46, speed: 74, step: 110, color: '#ff7a5a',
          walls: [[0.12, 0.12], [0.30, 0.14], [0.34, 0.28], [0.14, 0.34], [0.30, 0.34], [0.34, 0.14], [0.20, 0.34], [0.32, 0.32], [0.12, 0.30], [0.12, 0.12]],
          guns: [[1, 'l'], [2, 'r'], [3, 'l'], [5, 'r'], [6, 'l'], [7, 'r'], [8, 'l']] },
        { kind: 'meteore', t: 88, dur: 18, every: 0.7, size: [16, 42], fest: 0.45, speed: [60, 100] }
      ],
      waves: [
        [1, 'querlaeufer', 6, 0.5, 'v'], [4, 'stachel', 3, 1, 'r'],
        [11, 'bollwerk', 2, 1.2, 'v'], [14, 'kamikaze', 8, 0.3, 'r'], [19, 'spalter', 3, 1, 's'],
        [24, 'minenleger', 2, 1.5, 'v'], [30, 'schuetze', 4, 0.7, 'r'],
        [37, 'spalter', 3, 1, 's'], [40, 'drone', 14, 0.16, 'r'],
        [52, 'stachel', 3, 1.2, 0.5], [57, 'drone', 10, 0.25, 0.5], [62, 'bollwerk', 1, 0, 0.5],
        [66, 'kamikaze', 8, 0.4, 0.5], [71, 'stachel', 4, 1, 0.5], [75, 'spalter', 2, 1.5, 0.5],
        [82, 'jaeger', 8, 0.35, 's'],
        [90, 'minenleger', 2, 2, 'v'], [93, 'querlaeufer', 6, 0.5, 'v'], [97, 'panzer', 3, 1.2, 's'],
        [101, 'brutschiff', 2, 2, 'v'], [104, 'stachel', 5, 0.8, 'r'], [108, 'spalter', 4, 0.8, 'z'],
        [112, 'bollwerk', 3, 1, 's'], [114, 'kamikaze', 10, 0.28, 'r']
      ]
    }
  ];
})();

/* ---------- Farben der Waffen ----------
   [Hauptfarbe, Kernfarbe, Glutfarbe] – jede Waffe hat eine eigene Hauptfarbe. Die Form der Geschosse ergibt sich
   aus den enthaltenen Basiswaffen (siehe drawShot in game.js). rainbow = Farbe wechselt laufend. */
(function () {
  'use strict';
  const L = {
    pistole: ['#ffe066'], kanone: ['#ffa126', '#fff3c4'], gewehr: ['#66ff5a', '#eaffd0'], streu: ['#ff5ad9', '#ffe0f7'],
    laser: ['#ff2e4d'], blase: ['#2ea8ff', '#d6f0ff'], flamme: ['#ff7a1a', '#ffe14d', '#ff2e1a'],
    sturm: ['#b6ff3d', '#ffffff'], flak: ['#ff8a6a', '#fff0c8'], puls: ['#ff4da6', '#ffe0f0'], brand: ['#ffb01a', '#fff3c4', '#ff3d1a'],
    repet: ['#2ef0ff', '#e0ffff'], splitter: ['#d8ff4d', '#ffffff'], rail: ['#9d6bff', '#e6dcff'], lanze: ['#ffd21a', '#ffffff', '#ff5a1a'],
    ion: ['#2effc0', '#e0fff5'], breit: ['#ff3dd0', '#ffe6fa'], feuersturm: ['#ff8a3d', '#ffe14d', '#ff2e6a'], schrot: ['#5a7dff', '#dce6ff'],
    hitze: ['#ff3d2e', '#ffd23d', '#ff8a1a'], photon: ['#dff0ff', '#6ab8ff'], explosiv: ['#ff4d8a', '#ffe14d', '#ff8a1a'],
    kugelhagel: ['#eaff4d', '#ffffff'], gauss: ['#c04dff', '#f0dcff'], drachen: ['#7dff3d', '#fff3c4', '#ff5a1a'], ionensturm: ['#2effe6', '#ffffff'],
    pulsfaecher: ['#ff4d7a', '#ffe6ee'], brandhagel: ['#ffa31a', '#fff3c4', '#ff2e4d'], plasmasturm: ['#4d6aff', '#e0e6ff'],
    thermopuls: ['#ff2e5a', '#ffd23d', '#ff8a1a'], photonenbombe: ['#ffffff', '#3dc8ff'], napalm: ['#b6ff3d', '#ffe14d', '#ff5a1a'],
    prisma: ['#ff9df0', '#ffffff'], drachenfaecher: ['#ffc21a', '#ffffff', '#ff2e6a'], ionenfaecher: ['#4dffd0', '#ffffff'],
    sonnenlanze: ['#ffe14d', '#ffffff', '#ff5a1a'], photonenlanze: ['#c8dcff', '#9d6bff'], panzerbrecher: ['#ff7a4d', '#3db8ff', '#ffd23d'],
    glutvorhang: ['#ff5a3d', '#ff5ad9', '#ffb01a'], photonenfaecher: ['#f0f8ff', '#ff6ad5'], streubomben: ['#ff8a5a', '#6a8cff', '#ffd23d'],
    supernova: ['#fff0c8', '#ff3d8a', '#ffb01a']
  };
  Object.keys(L).forEach(function (id) {
    const m = window.SP.MODULES[id];
    if (!m) throw new Error('Farbe für unbekannte Waffe: ' + id);
    m.color = L[id][0]; m.c2 = L[id][1] || '#ffffff'; m.c3 = L[id][2] || '#ff3d2e';
  });
  Object.keys(window.SP.MODULES).forEach(function (id) { if (!L[id]) throw new Error('Waffe ohne Farbe: ' + id); });
  window.SP.MODULES.prisma.rainbow = true;
})();

/* ---------- Wellenlauf, Raketenwerfer, Suchdrohnen und ihre Fusionen ----------
   Diese drei Basiswaffen bringen je eine Eigenschaft mit (Wellenbahn, Rakete, Zielsuche), die sich mit jeder anderen
   Waffe kombinieren lässt. Ihre Fusionen werden nach festen Regeln erzeugt: Kern = die übrigen Zutaten
   (Basiswaffe oder deren Zweier-Fusion, ohne Kern die Pistole), darauf kommen die Eigenschaften.
     wave   – Geschosse pendeln seitlich um die Flugbahn; Strahlen schwenken hin und her
     rocket – langsamer Start, beschleunigt, explodiert; Strahl- und Flammenkerne werden zum Gefechtskopf der Rakete
     homing – Geschosse lenken auf das nächste Ziel; Strahlen und Flammen richten sich selbst aus                  */
(function () {
  'use strict';
  const SP = window.SP, M = SP.MODULES, OLD = ['kanone', 'gewehr', 'streu', 'laser', 'blase', 'flamme'], NEW = ['welle', 'rakete', 'drohne'];
  M.welle = { name: 'Wellenlauf', cat: 'Lauf', price: 450, unlock: 0, color: '#3dffd0', c2: '#ffffff', c3: '#ff3d2e',
    desc: 'Geschosse fliegen in Schlangenlinien und bestreichen so eine breite Bahn.', m: { wave: 1, dmg: 0.85, rate: 1.3 } };
  M.rakete = { name: 'Raketenwerfer', cat: 'Lauf', price: 600, unlock: 1, color: '#ff5a3d', c2: '#fff3c4', c3: '#ffb01a',
    desc: 'Langsame Raketen, die beschleunigen und beim Einschlag explodieren.', m: { rocket: 1, dmg: 2.6, rate: 0.45, speed: 0.45, explode: 55, size: 1.3, heat: 2.2 } };
  M.drohne = { name: 'Suchdrohnen', cat: 'Lauf', price: 600, unlock: 1, color: '#b08cff', c2: '#ffffff', c3: '#ff3d2e',
    desc: 'Kleine Drohnen, die sich ihr Ziel selbst suchen.', m: { homing: 1, dmg: 0.85, rate: 0.7, speed: 0.55, size: 1.2 } };
  /* Regelwerte der erzeugten Fusionen: Schadensfaktor der Zielsuche; Raketen aus Strahl- und Flammenkernen
     (Schadensfaktor je Kernart, Hitze je Sekunde im Verhältnis zum Kern). */
  SP.HOMING_DMG = 0.7;
  SP.ROCKET = { beam: 1.0, flame: 0.85, coreHeat: 1.1 };
  const BASES = OLD.concat(NEW);
  const pairOf = function (a, b) {
    return Object.keys(M).filter(function (id) { const f = M[id].from; return f && f.length === 2 && f.indexOf(a) >= 0 && f.indexOf(b) >= 0; })[0];
  };
  const SOLO = { welle_rakete: 'Wellenrakete', welle_drohne: 'Wellendrohne', rakete_drohne: 'Suchrakete', welle_rakete_drohne: 'Schlangenrakete' };
  const make = function (set) {
    const olds = set.filter(function (b) { return OLD.indexOf(b) >= 0; }), has = function (b) { return set.indexOf(b) >= 0; };
    if (olds.length === set.length) return;   // reine Alt-Kombinationen sind von Hand definiert
    const core = olds.length === 2 ? M[pairOf(olds[0], olds[1])] : olds.length === 1 ? M[olds[0]] : null;
    const m = {}, src = core ? core.m : {};
    Object.keys(src).forEach(function (k) { m[k] = src[k]; });
    m.form = m.form || 'bullet';
    const tips = [];
    if (has('rakete')) {
      const power = (m.dmg || 1) * (m.rate || 1);
      if (m.form === 'beam' || m.form === 'flame') {
        /* Gefechtskopf: die Rakete heizt je Sekunde so stark wie ihr Kern (× ROCKET.coreHeat); Flammen geben für die
           gewonnene Reichweite einen Teil ihres Nennschadens ab */
        const R = SP.ROCKET, hs = SP.HEAT[m.form] * (m.heat || 1) * (m.rate || 1);
        m.dmg = power / 0.5 * (m.form === 'flame' ? R.flame : R.beam); m.heat = hs * R.coreHeat / (SP.HEAT.bullet * 0.5);
        m.form = 'bullet'; m.rate = 0.5; delete m.width; delete m.range; delete m.jitter; m.speed = 0.5;
      } else { m.rate = (m.rate || 1) * 0.5; m.dmg = (m.dmg || 1) * 2.3; m.speed = (m.speed || 1) * 0.5; m.heat = (m.heat || 1) * 2.2; }
      m.explode = Math.max(m.explode || 0, 45) + 15; m.size = (m.size || 1) * 1.2; m.rocket = 1;
      tips.push('Raketen mit Explosion');
    }
    if (has('welle')) { m.wave = 1; m.dmg = (m.dmg || 1) * 1.15; tips.push(m.form === 'beam' ? 'der Strahl schwenkt hin und her' : 'fliegt in Schlangenlinien'); }
    if (has('drohne')) {
      m.homing = 1; m.dmg = (m.dmg || 1) * SP.HOMING_DMG;
      if (m.form === 'bullet' || m.form === 'orb') m.speed = (m.speed || 1) * 0.75;
      tips.push(m.form === 'beam' || m.form === 'flame' ? 'richtet sich selbst auf das nächste Ziel' : 'sucht sich das Ziel selbst');
    }
    const id = set.join('_'), first = NEW.filter(has)[0];
    M[id] = {
      name: core ? (has('drohne') ? 'Such-' : '') + (has('welle') ? 'Wellen-' : '') + (has('rakete') ? 'Raketen-' : '') + core.name : SOLO[id],
      from: set.slice(), gen: true, color: core ? core.color : M[first].color, c2: core ? M[first].color : '#ffffff', c3: core ? core.c3 : M[first].c3,
      desc: (core ? core.name + ': ' : '') + tips.join(', ') + '.', m: m
    };
  };
  for (let a = 0; a < BASES.length; a++) for (let b = a + 1; b < BASES.length; b++) make([BASES[a], BASES[b]]);
  for (let a = 0; a < BASES.length; a++) for (let b = a + 1; b < BASES.length; b++) for (let c = b + 1; c < BASES.length; c++) make([BASES[a], BASES[b], BASES[c]]);
})();
