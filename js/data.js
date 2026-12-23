/* Starfall Protocol – Spieldaten. Alles hier ist reine Konfiguration und kann erweitert werden. */
(function () {
  'use strict';
  const SP = window.SP = window.SP || {};

  /* ---------- Schiffsattribute ---------- */
  /* Jedes Attribut hat 10 Stufen zu je 3 Punkten. Ein eingesammeltes Upgrade gibt dauerhaft 1 Punkt,
     ein Kauf im Hangar eine ganze Stufe. Die Wirkung steigt mit jedem Punkt (per = Wirkung je Stufe).
     Schaden ist kein Attribut: er steigt nur über die Stufe der Waffe.                                 */
  SP.ATTR_MAX = 10;
  SP.ATTR_PTS = 3;
  SP.MAX_SLOTS = 5;   // höchste Zahl an Waffenplätzen; jedes Schiff legt seine eigene Zahl fest (slots)
  SP.ATTRS = [
    { id: 'rate',   name: 'Feuerrate',          per: 0.05, unit: '+5 % Schussfrequenz' },
    { id: 'hull',   name: 'Hülle',              per: 0.08, unit: '+8 % Hüllenpunkte je Panzerung' },
    { id: 'shield', name: 'Schild',             per: 0.08, unit: '+8 % Schildpunkte je Schildgenerator' },
    { id: 'speed',  name: 'Geschwindigkeit',    per: 0.04, unit: '+4 % Tempo je Booster' },
    { id: 'crit',   name: 'Kritische Treffer',  per: 0.025, unit: '+2,5 % Krit-Chance' },
    { id: 'regen',  name: 'Schildregeneration', per: 0.10, unit: '+10 % Regeneration' },
    { id: 'cd',     name: 'Skill-Abklingzeit',  per: 0.04, unit: '−4 % Abklingzeit' },
    { id: 'cool',   name: 'Kühlung',            per: 0.10, unit: '+10 % Wärmeabfuhr' },
    { id: 'energy', name: 'Energie',            per: 0.08, unit: '+8 % Energieerzeugung' }
  ];
  SP.attrCost = function (lvl) { return [100, 160, 240, 340, 460, 600, 760, 940, 1140, 1360][lvl]; };

  /* ---------- Ausrüstung: Booster, Schildgeneratoren, Energiegeneratoren ----------
     Jedes Schiff hat je ein Basisgerät fest eingebaut. Zusätzlich hat es 0–2 freie Plätze pro Art
     (xBoost, xShield, xGen, xArmor, xCopilot in SHIPS), die durch Kauf gefüllt werden.
       mul   – Zuwachs des Grundwerts je Zusatzgerät
       scale – um so viel stärker wirken die passenden Attribut-Upgrades je Zusatzgerät
       price – Preis des 1. und 2. Zusatzgeräts                                                   */
  SP.EQUIP = {
    /* names/descs: Gerät im 1. und im 2. Zusatzplatz – der erste bringt die Grundwirkung, der zweite die Spezialisierung */
    boost:  { name: 'Booster',          attr: 'Tempo',   mul: 0.15, scale: 1,   price: [900, 1800], agile: 0.45,
      names: ['Schubdüse', 'Manöverdüse'],
      descs: ['+15 % Grundtempo, Tempo-Upgrades wirken doppelt.',
              'Deutlich wendiger: das Schiff reagiert direkter. Tempo-Upgrades wirken dreifach.'] },
    shield: { name: 'Schildgenerator',  attr: 'Schild',  mul: 0.5,  scale: 1,   price: [1000, 2000], fast: 0.8, delay: 0.9,
      names: ['Kapazitätsgenerator', 'Schnelllader'],
      descs: ['+50 % Schildpunkte, Schild-Upgrades wirken doppelt.',
              'Schild lädt 80 % schneller und setzt nach Treffern früher wieder ein. Schild-Upgrades wirken dreifach.'] },
    armor:  { name: 'Panzerplatte',     attr: 'Hülle',   mul: 0.4,  scale: 1,   price: [800, 1600],
      desc: 'Deutlich mehr Hüllenpunkte, Hüllen-Upgrades wirken pro Platte erneut.' },
    copilot: { name: 'Co-Pilot-Sitz',   attr: 'Waffe',   mul: 0,    scale: 0,   price: [2500],
      desc: 'Der Co-Pilot bedient einen eigenen Waffenplatz und zielt selbstständig auf den nächsten Gegner.' },
    cooler: { name: 'Kühler',           attr: 'Kühlung', mul: 0.4,  scale: 1,   price: [700, 1400],
      desc: '+40 % Wärmeabfuhr für alle Waffen, Kühlungs-Upgrades wirken pro Kühler erneut.' },
    repair: { name: 'Reparaturmodul',   attr: 'Hülle',   mul: 0,    scale: 0,   price: [1500], rate: 2,
      desc: 'Repariert die Hülle im Flug langsam (2 pro Sekunde). Braucht Energie.' },
    tractor: { name: 'Traktorstrahl',   attr: 'Drops',   mul: 0,    scale: 0,   price: [600], reach: 3,
      desc: 'Zieht Drops aus dreifacher Entfernung an.' },
    gen:    { name: 'Energiegenerator', attr: 'Energie', mul: 1,    scale: 0,   price: [800, 1600],
      desc: 'Verdoppelt bzw. verdreifacht die Energieerzeugung und vergrößert den Speicher.' }
  };
  /* Energie: Generatoren erzeugen gen pro Sekunde in einen Speicher (cap, + capPerGen je Zusatzgenerator).
     Booster ziehen Energie beim Schub, Schildgeneratoren beim Aufladen. Ist der Speicher leer,
     arbeiten beide nur noch im Verhältnis Erzeugung/Bedarf; ohne Strom bleibt BOOST_MIN des Tempos. */
  SP.ENERGY = { cap: 100, capPerGen: 50, gen: 10, boostBase: 4, boostExtra: 6, shieldBase: 5, shieldExtra: 5, repair: 4, BOOST_MIN: 0.55 };
  /* Waffenkühler: jeder Waffenplatz (auch der des Co-Piloten) hat einen eigenen Kühlplatz. Ein eingebauter Kühler
     senkt die Hitze dieser Waffe um cut, zieht aber draw Energie pro Sekunde, solange die Waffe feuert. */
  SP.WCOOL = { price: 600, cut: 0.5, draw: 3 };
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
      name: 'Aegis', role: 'Gepanzerter Kreuzer', price: 1200, color: '#5dff9a', slots: 5, xBoost: 0, xShield: 2, xGen: 2, xArmor: 2, xCopilot: 1, xCooler: 2, xRepair: 1, xTractor: 0,
      hull: 170, shield: 90, speed: 230, regen: 11, cool: 22, dmg: 0.7, rate: 0.9, crit: 0.04,
      skill: { id: 'schild', name: 'Schutzimpuls', cd: 16, desc: 'Kurzzeitig unverwundbar, Schild voll, Druckwelle gegen Projektile und Gegner.' }
    },
    phantom: {
      name: 'Phantom', role: 'Schneller Abfangjäger', price: 2000, color: '#c77dff', slots: 2, xBoost: 2, xShield: 0, xGen: 1, xArmor: 0, xCopilot: 0, xCooler: 0, xRepair: 0, xTractor: 1,
      hull: 70, shield: 40, speed: 390, regen: 9, cool: 11, dmg: 1.35, rate: 1.25, crit: 0.12,
      skill: { id: 'phase', name: 'Phasenmodus', cd: 12, desc: 'Vier Sekunden unangreifbar, schneller und mit erhöhter Feuerrate.' }
    },
    corsair: {
      name: 'Corsair', role: 'Schweres Kanonenboot', price: 3500, color: '#ff9f43', slots: 4, xBoost: 2, xShield: 1, xGen: 2, xArmor: 1, xCopilot: 1, xCooler: 2, xRepair: 1, xTractor: 1,
      hull: 125, shield: 60, speed: 280, regen: 9, cool: 17, dmg: 0.85, rate: 1, crit: 0.07,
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
  /* Hitze: jede feuernde Waffe erzeugt Hitze pro Sekunde (Feld heat in m, sonst nach Fusionsstufe).
     Das Schiff führt cool pro Sekunde ab. Bei 100 überhitzt es und feuert erst unter HEAT_RESUME wieder. */
  SP.HEAT = { pistole: 5, basis: 9, fusion: 12, dreifach: 15 };
  SP.HEAT_RESUME = 40;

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
      m: { speed: 1.9, dmg: 1.7, rate: 0.8, pierce: 1 } },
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
      m: { form: 'bullet', prio: 5, rate: 1.7, count: 2, arc: 0.38, dmg: 0.5, explode: 22 } },
    puls: { name: 'Pulslaser', from: ['kanone', 'laser'], craft: 700, color: '#ff4d6d',
      desc: 'Rasend schnelle Laserimpulse, durchschlagen ein Ziel.',
      m: { form: 'bullet', prio: 5, rate: 2.4, dmg: 0.75, speed: 2.4, pierce: 1 } },
    brand: { name: 'Brandgeschosse', from: ['kanone', 'flamme'], craft: 700, color: '#ff8a3d',
      desc: 'Schnellfeuer mit brennenden Geschossen – starker Schaden über Zeit.',
      m: { form: 'bullet', prio: 5, rate: 1.8, dmg: 0.65, burn: 14 } },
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
      m: { form: 'beam', prio: 5, dmg: 1.2, width: 5, pierce: 99 } },
    feuersturm: { name: 'Feuersturm', from: ['streu', 'flamme'], craft: 700, color: '#ff8a3d',
      desc: 'Weiter Flammenkegel, ideal gegen Schwärme auf kurze Distanz.',
      m: { form: 'flame', prio: 5, count: 2, arc: 0.7, dmg: 0.2, rate: 5, speed: 0.6, jitter: 0.12, burn: 6 } },
    schrot: { name: 'Plasmaschrot', from: ['streu', 'blase'], craft: 700, color: '#4dd8ff',
      desc: 'Fächer aus drei Energieblasen.',
      m: { form: 'orb', prio: 5, count: 2, arc: 0.4, dmg: 0.8, rate: 0.85, speed: 0.7, size: 1.6, explode: 20 } },
    hitze: { name: 'Hitzestrahl', from: ['laser', 'flamme'], craft: 800, color: '#ff8a3d',
      desc: 'Laserstrahl, der sein Ziel dauerhaft in Brand setzt.',
      m: { form: 'beam', prio: 5, dmg: 1.1, burn: 16 } },
    photon: { name: 'Photonengeschoss', from: ['laser', 'blase'], craft: 800, color: '#e8f4ff',
      desc: 'Gleißende Lichtkugel, sehr schnell, durchdringt alle Ziele.',
      m: { form: 'orb', prio: 5, speed: 2, dmg: 2, pierce: 99, size: 1.4, rate: 0.9 } },
    explosiv: { name: 'Explosivgeschosse', from: ['flamme', 'blase'], craft: 800, color: '#ff6a3d',
      desc: 'Geschosse mit großem Explosionsradius und Brandwirkung.',
      m: { form: 'bullet', prio: 5, dmg: 1.5, rate: 0.85, size: 1.4, explode: 70, burn: 5 } },

    /* Dreifach-Fusionen: from nennt die drei Basismodule. Herstellbar aus einer beliebigen
       Zweier-Fusion dieser Module plus dem fehlenden dritten Basismodul.                    */
    kugelhagel: { name: 'Kugelhagel', from: ['kanone', 'gewehr', 'streu'], craft: 1500, color: '#fff2b0',
      desc: 'Sturmgewehr im Dreierfächer: schnell, präzise, durchschlagend.',
      m: { form: 'bullet', prio: 6, rate: 1.8, count: 2, arc: 0.22, dmg: 0.6, speed: 1.8, pierce: 1 } },
    gauss: { name: 'Gauss-Repetierer', from: ['kanone', 'gewehr', 'laser'], craft: 1500, color: '#ff4d6d',
      desc: 'Extrem schnelle Laserimpulse, die mehrere Ziele durchschlagen.',
      m: { form: 'bullet', prio: 6, rate: 2.6, dmg: 1.15, speed: 2.6, pierce: 3 } },
    drachen: { name: 'Drachenatem-Gewehr', from: ['kanone', 'gewehr', 'flamme'], craft: 1500, color: '#ff8a3d',
      desc: 'Schnelle, durchschlagende Brandgeschosse mit starkem Feuerschaden.',
      m: { form: 'bullet', prio: 6, rate: 1.8, dmg: 1.0, speed: 1.9, pierce: 1, burn: 18 } },
    ionensturm: { name: 'Ionensturm', from: ['kanone', 'gewehr', 'blase'], craft: 1500, color: '#7df9ff',
      desc: 'Ionenlanzen in schneller Folge.',
      m: { form: 'orb', prio: 6, rate: 1.6, dmg: 1.6, speed: 1.5, pierce: 3, size: 1.3 } },
    pulsfaecher: { name: 'Pulsfächer', from: ['kanone', 'streu', 'laser'], craft: 1500, color: '#ff4d6d',
      desc: 'Dreierfächer aus rasenden Laserimpulsen.',
      m: { form: 'bullet', prio: 6, rate: 2.2, count: 2, arc: 0.3, dmg: 0.5, speed: 2.4, pierce: 1 } },
    brandhagel: { name: 'Brandhagel', from: ['kanone', 'streu', 'flamme'], craft: 1500, color: '#ffb03d',
      desc: 'Flak-Fächer, dessen Splitter detonieren und Gegner in Brand setzen.',
      m: { form: 'bullet', prio: 6, rate: 1.7, count: 2, arc: 0.38, dmg: 0.5, burn: 12, explode: 24 } },
    plasmasturm: { name: 'Plasmasturm', from: ['kanone', 'streu', 'blase'], craft: 1500, color: '#4dd8ff',
      desc: 'Schneller Fächer aus Energieblasen.',
      m: { form: 'orb', prio: 6, rate: 1.5, count: 2, arc: 0.4, dmg: 0.7, size: 1.3, speed: 0.9, explode: 20 } },
    thermopuls: { name: 'Thermopuls', from: ['kanone', 'laser', 'flamme'], craft: 1500, color: '#ff6a3d',
      desc: 'Laserimpulse im Schnellfeuer, die ihr Ziel entzünden.',
      m: { form: 'bullet', prio: 6, rate: 2.4, dmg: 0.75, speed: 2.4, pierce: 1, burn: 18 } },
    photonenbombe: { name: 'Photonenbombe', from: ['kanone', 'laser', 'blase'], craft: 1500, color: '#e8f4ff',
      desc: 'Photonenladungen in rascher Folge, die mit großem Radius detonieren.',
      m: { form: 'orb', prio: 6, rate: 1.3, dmg: 2.0, speed: 1.6, size: 1.7, explode: 80 } },
    napalm: { name: 'Napalmwerfer', from: ['kanone', 'flamme', 'blase'], craft: 1500, color: '#ff6a3d',
      desc: 'Explosivgeschosse im Schnellfeuer mit kräftiger Brandwirkung.',
      m: { form: 'bullet', prio: 6, rate: 1.5, dmg: 1.3, size: 1.3, explode: 65, burn: 10 } },
    prisma: { name: 'Prismen-Railgun', from: ['gewehr', 'streu', 'laser'], craft: 1500, color: '#b8a6ff',
      desc: 'Drei Railgun-Strahlen im Fächer, jeder durchdringt alles.',
      m: { form: 'beam', prio: 6, count: 2, arc: 0.3, dmg: 0.85, pierce: 99 } },
    drachenfaecher: { name: 'Drachenfächer', from: ['gewehr', 'streu', 'flamme'], craft: 1500, color: '#ffb03d',
      desc: 'Drei weitreichende Flammenlanzen im Fächer.',
      m: { form: 'flame', prio: 6, count: 2, arc: 0.5, dmg: 0.22, rate: 5, speed: 0.75, range: 1.6, jitter: 0.06, burn: 8 } },
    ionenfaecher: { name: 'Ionenfächer', from: ['gewehr', 'streu', 'blase'], craft: 1500, color: '#7df9ff',
      desc: 'Drei schnelle Ionenladungen, die mehrere Ziele durchschlagen.',
      m: { form: 'orb', prio: 6, count: 2, arc: 0.3, dmg: 1.2, rate: 0.85, speed: 1.4, pierce: 3, size: 1.4 } },
    sonnenlanze: { name: 'Sonnenlanze', from: ['gewehr', 'laser', 'flamme'], craft: 1500, color: '#ffc24d',
      desc: 'Alles durchdringender Strahl, der jedes getroffene Ziel entzündet.',
      m: { form: 'beam', prio: 6, dmg: 1.9, pierce: 99, width: 1.5, burn: 18 } },
    photonenlanze: { name: 'Photonenlanze', from: ['gewehr', 'laser', 'blase'], craft: 1500, color: '#e8f4ff',
      desc: 'Gewaltige Lichtladung mit extremem Tempo, durchdringt alle Ziele.',
      m: { form: 'orb', prio: 6, speed: 2.4, dmg: 3.2, pierce: 99, size: 1.8, rate: 0.9 } },
    panzerbrecher: { name: 'Panzerbrecher', from: ['gewehr', 'flamme', 'blase'], craft: 1500, color: '#ff6a3d',
      desc: 'Schweres Hochgeschwindigkeitsgeschoss, das durchschlägt und explodiert.',
      m: { form: 'bullet', prio: 6, speed: 1.8, dmg: 2.6, rate: 0.8, pierce: 1, explode: 60, burn: 8, size: 1.4 } },
    glutvorhang: { name: 'Glutvorhang', from: ['streu', 'laser', 'flamme'], craft: 1500, color: '#ff8a3d',
      desc: 'Sehr breiter Strahl, der alles in seiner Bahn trifft und in Brand setzt.',
      m: { form: 'beam', prio: 6, width: 5.5, dmg: 1.3, pierce: 99, burn: 14 } },
    photonenfaecher: { name: 'Photonenfächer', from: ['streu', 'laser', 'blase'], craft: 1500, color: '#e8f4ff',
      desc: 'Drei Photonengeschosse gleichzeitig, jedes durchdringt alle Ziele.',
      m: { form: 'orb', prio: 6, count: 2, arc: 0.32, speed: 2, dmg: 1.15, pierce: 99, size: 1.3, rate: 0.9 } },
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
     attr:  erhöht dauerhaft das Attribut des geflogenen Schiffs um 1 Punkt (und wirkt sofort).
     wing:  dauerhafter Wingman (bis WING_MAX, gilt für alle Schiffe).
     reflekt: Reflexionsschild, nur für per Sekunden.  w = Häufigkeit.                          */
  SP.DROP_EVERY = [10, 20];   // Sekunden zwischen zwei Drops
  SP.WING_MAX = 4;
  SP.PICKUPS = {
    rate:    { name: 'Feuerrate +',        sym: 'F', color: '#ffe066', attr: 'rate',   w: 3 },
    crit:    { name: 'Krit-Chance +',      sym: 'K', color: '#ff6ad5', attr: 'crit',   w: 2 },
    speed:   { name: 'Tempo +',            sym: 'T', color: '#7dffb0', attr: 'speed',  w: 2 },
    cd:      { name: 'Skill-Abklingzeit −', sym: 'C', color: '#c9a6ff', attr: 'cd',     w: 2 },
    shield:  { name: 'Schild +',           sym: 'S', color: '#4dd8ff', attr: 'shield', w: 3 },
    cool:    { name: 'Kühlung +',          sym: 'H', color: '#7df9ff', attr: 'cool',   w: 2 },
    energy:  { name: 'Energie +',          sym: 'E', color: '#b98cff', attr: 'energy', w: 2 },
    wing:    { name: 'Wingman',            sym: 'W', color: '#ffb03d', w: 1 },
    reflekt: { name: 'Reflexionsschild',   sym: 'R', color: '#9dffea', w: 2, per: 8 }
  };
  /* Waffen-Drops: Anteil an allen Drops; Stufe 2 erst ab Mission lvl2From (1-basiert) mit lvl2Chance. */
  SP.WEAPON_DROP = { chance: 0.3, lvl2From: 3, lvl2Chance: 0.3 };

  /* ---------- Gegner ---------- */
  SP.ENEMIES = {
    drone:    { name: 'Drohne',   hp: 10,  r: 13, speed: 105, ai: 'straight', credits: 5,  color: '#ff5566' },
    jaeger:   { name: 'Jäger',    hp: 20,  r: 14, speed: 85,  ai: 'sine',     credits: 10, color: '#ff9a3d', fire: { every: 2.9, type: 'down', speed: 160 } },
    schuetze: { name: 'Schütze',  hp: 36,  r: 16, speed: 100, ai: 'hover',    credits: 16, color: '#ff4dc4', fire: { every: 2.5, type: 'aim',  speed: 170 } },
    kamikaze: { name: 'Kamikaze', hp: 10,  r: 12, speed: 175, ai: 'home',     credits: 9,  color: '#ffe14d' },
    panzer:   { name: 'Panzer',   hp: 110, r: 22, speed: 45,  ai: 'straight', credits: 40, color: '#a97dff', fire: { every: 3.3, type: 'fan3', speed: 145 } }
  };

  SP.BOSSES = {
    goliath:   { name: 'Goliath',   hp: 900,  r: 46, credits: 150, color: '#ff7a3d' },
    hydra:     { name: 'Hydra',     hp: 1900, r: 36, credits: 300, color: '#4dffb8' },
    leviathan: { name: 'Leviathan', hp: 3400, r: 52, credits: 500, color: '#ff4d8a' }
  };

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
      hpMul: 1.4, dmgMul: 1.15, creditMul: 1.5, reward: 400,
      waves: [
        [1, 'jaeger', 5, 0.5, 's'], [5, 'kamikaze', 5, 0.45, 'r'], [9, 'schuetze', 3, 1, 'v'],
        [13, 'drone', 12, 0.2, 'z'], [17, 'panzer', 1, 0, 0.3], [20, 'jaeger', 6, 0.45, 'r'],
        [25, 'kamikaze', 6, 0.4, 'v'], [29, 'schuetze', 4, 0.9, 'r'], [34, 'panzer', 2, 2, 'v'],
        [39, 'drone', 14, 0.18, 's'], [43, 'jaeger', 6, 0.45, 'z'], [48, 'kamikaze', 8, 0.35, 'r'],
        [53, 'schuetze', 4, 0.8, 's'], [58, 'panzer', 2, 1.5, 'v'], [62, 'jaeger', 8, 0.4, 'r'],
        [67, 'drone', 14, 0.16, 'z']
      ]
    },
    {
      id: 'zitadelle', name: 'Zitadelle', boss: 'leviathan', tint: '#d0348a',
      desc: 'Die Festung des Feindes. Im Kern wartet der Leviathan.',
      hpMul: 2, dmgMul: 1.3, creditMul: 2.2, reward: 700,
      waves: [
        [1, 'schuetze', 4, 0.7, 's'], [5, 'kamikaze', 8, 0.35, 'r'], [9, 'panzer', 2, 1.5, 'v'],
        [13, 'jaeger', 8, 0.35, 'z'], [17, 'drone', 16, 0.15, 'r'], [21, 'schuetze', 5, 0.7, 'r'],
        [26, 'panzer', 3, 1.2, 's'], [31, 'kamikaze', 10, 0.3, 'v'], [35, 'jaeger', 8, 0.35, 's'],
        [40, 'schuetze', 5, 0.6, 'z'], [45, 'panzer', 3, 1, 'r'], [50, 'drone', 18, 0.14, 's'],
        [54, 'kamikaze', 10, 0.28, 'r'], [59, 'jaeger', 10, 0.3, 'z'], [64, 'panzer', 4, 1, 'v'],
        [70, 'schuetze', 6, 0.5, 'r'], [75, 'kamikaze', 12, 0.25, 'r']
      ]
    }
  ];
})();
