/* Waffen: Pistolen-Grundwerte, Basiswaffen, von Hand definierte Fusionen und die Regelwerte der erzeugten Fusionen.
   Die erzeugten Fusionen selbst legt js/model/catalog.js beim Laden an. */
(function () {
  'use strict';
  const SP = window.SP;

  /* ---------- Waffen ----------
     Alle Waffen leiten sich von der Pistole ab (WEAPON_BASE); m verändert ihr Profil:
       form   – Geschossart: bullet | orb | flame | beam
       dmg, rate, speed, size, range, width – Multiplikatoren
       count, arc, jitter, pierce, burn     – Zuschläge
       explode – Explosionsradius
       heat   – Hitzefaktor (siehe SP.HEAT)
       wave, rocket, homing – Eigenschaft der Basiswaffen Wellenlauf, Raketenwerfer, Suchdrohnen
     unlock = Anzahl abgeschlossener Missionen, ab der die Basiswaffe kaufbar ist und droppt.
     from   = Fusionsrezept (Basiswaffen).
     color  = [Hauptfarbe, Kernfarbe, Glutfarbe] – jede Waffe hat eine eigene Hauptfarbe; Kern (sonst Weiß) und Glut
              (sonst Rot) sind optional. Die Form der Geschosse ergibt sich aus den enthaltenen Basiswaffen (drawShot).
     rainbow = Farbe wechselt laufend.
     Die Reihenfolge der Einträge trägt Bedeutung (Sortierung im Inventar, Wahl des Fusionswegs) und darf nicht
     geändert werden; Neues kommt ans Ende seiner Gruppe.                                                        */
  SP.WEAPON_BASE = { dmg: 10, rate: 3, speed: 560, jitter: 0.012, crit: 0.05 };   // Pistole: Schaden, Schüsse/s, Geschosstempo, Streuung, Krit-Chance ohne Schiff

  SP.MODULES = {
    /* Standardwaffe – keine Fusionszutat, aber stufbar */
    pistole: { name: 'Pistole', price: 150, unlock: 0, color: ['#ffe066'],
      desc: 'Standardwaffe mit normaler Munition. Solide, ohne Besonderheiten.',
      m: {} },
    /* Basis – Läufe */
    kanone: { name: 'Schnellfeuer', price: 350, unlock: 0, color: ['#ffa126', '#fff3c4'],
      desc: 'Fast doppelte Schussfrequenz, dafür schwächere Einzeltreffer.',
      m: { rate: 1.9, dmg: 0.62, jitter: 0.04 } },
    gewehr: { name: 'Scharfschützen\u00ADgewehr', /* \u00AD = weiches Trennzeichen: bricht nur in schmalen Kacheln um */ price: 400, unlock: 0, color: ['#66ff5a', '#eaffd0'],
      desc: 'Wenige, sehr schnelle und starke Einzelschüsse. Zielt beim Abfeuern selbst auf den nächsten Gegner in der Nähe, sonst geradeaus; durchschlägt ein Ziel.',
      m: { speed: 2.4, dmg: 4.5, rate: 0.2, pierce: 1, heat: 4 } },
    streu: { name: 'Streulauf', price: 350, unlock: 0, color: ['#ff5ad9', '#ffe0f7'],
      desc: 'Zwei zusätzliche Geschosse im Fächer, jedes etwas schwächer.',
      m: { count: 2, arc: 0.34, dmg: 0.6 } },
    laser: { name: 'Laser', price: 600, unlock: 1, color: ['#ff2e4d'],
      desc: 'Gezielter Dauerstrahl, trifft sofort und ohne Streuung.',
      m: { form: 'beam', dmg: 1.25 } },
    /* Basis – Munition */
    blase: { name: 'Energieblase', price: 400, unlock: 0, color: ['#2ea8ff', '#d6f0ff'],
      desc: 'Große, langsamere Energieprojektile mit viel Schaden und kleinem Flächeneffekt.',
      m: { form: 'orb', dmg: 1.6, speed: 0.65, size: 2, rate: 0.8, explode: 24 } },
    flamme: { name: 'Flammenwerfer', price: 500, unlock: 1, color: ['#ff7a1a', '#ffe14d', '#ff2e1a'],
      desc: 'Kurze Reichweite, trifft alles im Kegel und setzt Gegner in Brand.',
      m: { form: 'flame', dmg: 0.3, rate: 5, speed: 0.6, jitter: 0.2, burn: 6 } },

    /* Fusionen */
    sturm: { name: 'Sturmgewehr', from: ['kanone', 'gewehr'], color: ['#b6ff3d', '#ffffff'],
      desc: 'Superschnelles Gewehr: hohe Frequenz, schnelle durchschlagende Geschosse.',
      m: { form: 'bullet', rate: 1.8, dmg: 1.05, speed: 1.9, pierce: 1, jitter: 0.03 } },
    flak: { name: 'Flak-Batterie', from: ['kanone', 'streu'], color: ['#ff8a6a', '#fff0c8'],
      desc: 'Schneller Splitterfächer, dessen Geschosse beim Einschlag detonieren.',
      m: { form: 'bullet', rate: 1.7, count: 2, arc: 0.38, dmg: 0.5, explode: 22, heat: 0.77 } },
    puls: { name: 'Pulslaser', from: ['kanone', 'laser'], color: ['#ff4da6', '#ffe0f0'],
      desc: 'Rasend schnelle Laserimpulse, durchschlagen ein Ziel.',
      m: { form: 'bullet', rate: 2.4, dmg: 0.75, speed: 2.4, pierce: 1 } },
    brand: { name: 'Brandgeschosse', from: ['kanone', 'flamme'], color: ['#ffb01a', '#fff3c4', '#ff3d1a'],
      desc: 'Schnellfeuer mit brennenden Geschossen – starker Schaden über Zeit.',
      m: { form: 'bullet', rate: 1.8, dmg: 0.9, burn: 14 } },
    repet: { name: 'Plasma-Repetierer', from: ['kanone', 'blase'], color: ['#2ef0ff', '#e0ffff'],
      desc: 'Energieblasen in schneller Folge.',
      m: { form: 'orb', rate: 1.6, dmg: 1.15, size: 1.3, speed: 0.9, explode: 18 } },
    splitter: { name: 'Splitterlauf', from: ['gewehr', 'streu'], color: ['#d8ff4d', '#ffffff'],
      desc: 'Enger Fächer aus drei schnellen, durchschlagenden Geschossen.',
      m: { form: 'bullet', count: 2, arc: 0.22, dmg: 0.75, speed: 1.8, pierce: 1 } },
    rail: { name: 'Railgun', from: ['gewehr', 'laser'], color: ['#9d6bff', '#e6dcff'],
      desc: 'Dauerstrahl, der sämtliche Ziele in seiner Linie durchdringt.',
      m: { form: 'beam', dmg: 1.7, pierce: 99, width: 1.3 } },
    lanze: { name: 'Thermallanze', from: ['gewehr', 'flamme'], color: ['#ffd21a', '#ffffff', '#ff5a1a'],
      desc: 'Gebündelter Flammenstrahl mit mehr als doppelter Reichweite.',
      m: { form: 'flame', dmg: 0.42, rate: 5, speed: 0.75, range: 1.7, jitter: 0.05, burn: 8 } },
    ion: { name: 'Ionenlanze', from: ['gewehr', 'blase'], color: ['#2effc0', '#e0fff5'],
      desc: 'Schnelle, schwere Energieladung, die mehrere Ziele durchschlägt.',
      m: { form: 'orb', speed: 1.5, dmg: 2.2, pierce: 3, rate: 0.8, size: 1.5 } },
    breit: { name: 'Breitbandstrahl', from: ['streu', 'laser'], color: ['#ff3dd0', '#ffe6fa'],
      desc: 'Breiter Strahl, der alles in seiner Bahn gleichzeitig trifft.',
      m: { form: 'beam', dmg: 1.75, width: 5, pierce: 99 } },
    feuersturm: { name: 'Feuersturm', from: ['streu', 'flamme'], color: ['#ff8a3d', '#ffe14d', '#ff2e6a'],
      desc: 'Weiter Flammenkegel, ideal gegen Schwärme auf kurze Distanz.',
      m: { form: 'flame', count: 2, arc: 0.7, dmg: 0.2, rate: 5, speed: 0.6, jitter: 0.12, burn: 6, heat: 0.87 } },
    schrot: { name: 'Plasmaschrot', from: ['streu', 'blase'], color: ['#5a7dff', '#dce6ff'],
      desc: 'Fächer aus drei Energieblasen.',
      m: { form: 'orb', count: 2, arc: 0.4, dmg: 0.85, rate: 0.85, speed: 0.85, size: 1.6, explode: 20, heat: 0.75 } },
    hitze: { name: 'Hitzestrahl', from: ['laser', 'flamme'], color: ['#ff3d2e', '#ffd23d', '#ff8a1a'],
      desc: 'Laserstrahl, der sein Ziel dauerhaft in Brand setzt.',
      m: { form: 'beam', dmg: 1.6, burn: 16 } },
    photon: { name: 'Photonengeschoss', from: ['laser', 'blase'], color: ['#dff0ff', '#6ab8ff'],
      desc: 'Gleißende Lichtkugel, sehr schnell, durchdringt alle Ziele.',
      m: { form: 'orb', speed: 2, dmg: 2, pierce: 99, size: 1.4, rate: 0.9 } },
    explosiv: { name: 'Explosivgeschosse', from: ['flamme', 'blase'], color: ['#ff4d8a', '#ffe14d', '#ff8a1a'],
      desc: 'Geschosse mit großem Explosionsradius und Brandwirkung.',
      m: { form: 'bullet', dmg: 1.9, rate: 0.85, size: 1.4, explode: 70, burn: 5, heat: 1.45 } },

    /* Dreifach-Fusionen: from nennt die drei Basismodule. Herstellbar aus einer beliebigen
       Zweier-Fusion dieser Module plus dem fehlenden dritten Basismodul.                    */
    kugelhagel: { name: 'Kugelhagel', from: ['kanone', 'gewehr', 'streu'], color: ['#eaff4d', '#ffffff'],
      desc: 'Sturmgewehr im Dreierfächer: schnell, präzise, durchschlagend.',
      m: { form: 'bullet', rate: 1.8, count: 2, arc: 0.22, dmg: 0.6, speed: 1.8, pierce: 1, heat: 0.75 } },
    gauss: { name: 'Gauss-Repetierer', from: ['kanone', 'gewehr', 'laser'], color: ['#c04dff', '#f0dcff'],
      desc: 'Extrem schnelle Laserimpulse, die mehrere Ziele durchschlagen.',
      m: { form: 'bullet', rate: 2.6, dmg: 1.0, speed: 2.6, pierce: 3 } },
    drachen: { name: 'Drachenatem-Gewehr', from: ['kanone', 'gewehr', 'flamme'], color: ['#7dff3d', '#fff3c4', '#ff5a1a'],
      desc: 'Schnelle, durchschlagende Brandgeschosse mit starkem Feuerschaden.',
      m: { form: 'bullet', rate: 1.8, dmg: 1.25, speed: 1.9, pierce: 1, burn: 18 } },
    ionensturm: { name: 'Ionensturm', from: ['kanone', 'gewehr', 'blase'], color: ['#2effe6', '#ffffff'],
      desc: 'Ionenlanzen in schneller Folge.',
      m: { form: 'orb', rate: 1.6, dmg: 1.6, speed: 1.5, pierce: 3, size: 1.3 } },
    pulsfaecher: { name: 'Pulsfächer', from: ['kanone', 'streu', 'laser'], color: ['#ff4d7a', '#ffe6ee'],
      desc: 'Dreierfächer aus rasenden Laserimpulsen.',
      m: { form: 'bullet', rate: 2.2, count: 2, arc: 0.3, dmg: 0.5, speed: 2.4, pierce: 1, heat: 0.67 } },
    brandhagel: { name: 'Brandhagel', from: ['kanone', 'streu', 'flamme'], color: ['#ffa31a', '#fff3c4', '#ff2e4d'],
      desc: 'Flak-Fächer, dessen Splitter detonieren und Gegner in Brand setzen.',
      m: { form: 'bullet', rate: 1.7, count: 2, arc: 0.38, dmg: 0.5, burn: 12, explode: 24, heat: 0.67 } },
    plasmasturm: { name: 'Plasmasturm', from: ['kanone', 'streu', 'blase'], color: ['#4d6aff', '#e0e6ff'],
      desc: 'Schneller Fächer aus Energieblasen.',
      m: { form: 'orb', rate: 1.5, count: 2, arc: 0.4, dmg: 0.7, size: 1.3, speed: 0.9, explode: 20, heat: 0.57 } },
    thermopuls: { name: 'Thermopuls', from: ['kanone', 'laser', 'flamme'], color: ['#ff2e5a', '#ffd23d', '#ff8a1a'],
      desc: 'Laserimpulse im Schnellfeuer, die ihr Ziel entzünden.',
      m: { form: 'bullet', rate: 2.4, dmg: 0.8, speed: 2.4, pierce: 1, burn: 18 } },
    photonenbombe: { name: 'Photonenbombe', from: ['kanone', 'laser', 'blase'], color: ['#ffffff', '#3dc8ff'],
      desc: 'Photonenladungen in rascher Folge, die mit großem Radius detonieren.',
      m: { form: 'orb', rate: 1.3, dmg: 2.0, speed: 1.6, size: 1.7, explode: 80 } },
    napalm: { name: 'Napalmwerfer', from: ['kanone', 'flamme', 'blase'], color: ['#b6ff3d', '#ffe14d', '#ff5a1a'],
      desc: 'Explosivgeschosse im Schnellfeuer mit kräftiger Brandwirkung.',
      m: { form: 'bullet', rate: 1.5, dmg: 1.35, size: 1.3, explode: 65, burn: 10 } },
    prisma: { name: 'Prismen-Railgun', from: ['gewehr', 'streu', 'laser'], color: ['#ff9df0', '#ffffff'], rainbow: true,
      desc: 'Drei Railgun-Strahlen im Fächer, jeder durchdringt alles.',
      m: { form: 'beam', count: 2, arc: 0.3, dmg: 0.85, pierce: 99, heat: 0.6 } },
    drachenfaecher: { name: 'Drachenfächer', from: ['gewehr', 'streu', 'flamme'], color: ['#ffc21a', '#ffffff', '#ff2e6a'],
      desc: 'Drei weitreichende Flammenlanzen im Fächer.',
      m: { form: 'flame', count: 2, arc: 0.5, dmg: 0.22, rate: 5, speed: 0.75, range: 1.6, jitter: 0.06, burn: 8, heat: 0.76 } },
    ionenfaecher: { name: 'Ionenfächer', from: ['gewehr', 'streu', 'blase'], color: ['#4dffd0', '#ffffff'],
      desc: 'Drei schnelle Ionenladungen, die mehrere Ziele durchschlagen.',
      m: { form: 'orb', count: 2, arc: 0.3, dmg: 1.2, rate: 0.85, speed: 1.4, pierce: 3, size: 1.4, heat: 0.9 } },
    sonnenlanze: { name: 'Sonnenlanze', from: ['gewehr', 'laser', 'flamme'], color: ['#ffe14d', '#ffffff', '#ff5a1a'],
      desc: 'Alles durchdringender Strahl, der jedes getroffene Ziel entzündet.',
      m: { form: 'beam', dmg: 2.25, pierce: 99, width: 1.5, burn: 18 } },
    photonenlanze: { name: 'Photonenlanze', from: ['gewehr', 'laser', 'blase'], color: ['#c8dcff', '#9d6bff'],
      desc: 'Gewaltige Lichtladung mit extremem Tempo, durchdringt alle Ziele.',
      m: { form: 'orb', speed: 2.4, dmg: 2.9, pierce: 99, size: 1.8, rate: 0.9, heat: 1.4 } },
    panzerbrecher: { name: 'Panzerbrecher', from: ['gewehr', 'flamme', 'blase'], color: ['#ff7a4d', '#3db8ff', '#ffd23d'],
      desc: 'Schweres Hochgeschwindigkeitsgeschoss, das durchschlägt und explodiert.',
      m: { form: 'bullet', speed: 1.8, dmg: 2.8, rate: 0.8, pierce: 1, explode: 60, burn: 8, size: 1.4, heat: 2.15 } },
    glutvorhang: { name: 'Glutvorhang', from: ['streu', 'laser', 'flamme'], color: ['#ff5a3d', '#ff5ad9', '#ffb01a'],
      desc: 'Sehr breiter Strahl, der alles in seiner Bahn trifft und in Brand setzt.',
      m: { form: 'beam', width: 5.5, dmg: 1.9, pierce: 99, burn: 14 } },
    photonenfaecher: { name: 'Photonenfächer', from: ['streu', 'laser', 'blase'], color: ['#f0f8ff', '#ff6ad5'],
      desc: 'Drei Photonengeschosse gleichzeitig, jedes durchdringt alle Ziele.',
      m: { form: 'orb', count: 2, arc: 0.32, speed: 2, dmg: 1.15, pierce: 99, size: 1.3, rate: 0.9, heat: 0.92 } },
    streubomben: { name: 'Streubomben', from: ['streu', 'flamme', 'blase'], color: ['#ff8a5a', '#6a8cff', '#ffd23d'],
      desc: 'Fächer aus drei Explosivgeschossen.',
      m: { form: 'bullet', count: 2, arc: 0.4, dmg: 0.85, rate: 0.85, explode: 55, burn: 5, size: 1.3 } },
    supernova: { name: 'Supernova', from: ['laser', 'flamme', 'blase'], color: ['#fff0c8', '#ff3d8a', '#ffb01a'],
      desc: 'Weißglühende Lichtkugel: durchdringt alles, detoniert bei jedem Treffer und verbrennt.',
      m: { form: 'orb', speed: 1.6, dmg: 2.2, rate: 0.9, pierce: 99, size: 1.6, explode: 50, burn: 14 } },

    /* Basiswaffen mit kombinierbarer Eigenschaft (Wellenbahn, Rakete, Zielsuche). Ihre Fusionen mit allen anderen
       Waffen werden nach festen Regeln erzeugt. */
    welle: { name: 'Wellenlauf', price: 450, unlock: 0, color: ['#3dffd0'],
      desc: 'Geschosse fliegen in Schlangenlinien und bestreichen so eine breite Bahn.',
      m: { wave: 1, dmg: 0.85, rate: 1.3 } },
    rakete: { name: 'Raketenwerfer', price: 600, unlock: 1, color: ['#ff5a3d', '#fff3c4', '#ffb01a'],
      desc: 'Langsame Raketen, die beschleunigen und beim Einschlag explodieren.',
      m: { rocket: 1, dmg: 2.6, rate: 0.45, speed: 0.45, explode: 55, size: 1.3, heat: 2.2 } },
    drohne: { name: 'Suchdrohnen', price: 600, unlock: 1, color: ['#b08cff'],
      desc: 'Kleine Drohnen, die sich ihr Ziel selbst suchen.',
      m: { homing: 1, dmg: 0.85, rate: 0.7, speed: 0.55, size: 1.2 } },
    /* Kanone: lädt sich sichtbar auf (charge) und feuert dann ein einzelnes, sehr starkes Geschoss. Reine Geschickwaffe –
       langsam, dafür der stärkste Einzeltreffer. noRule: keine regelbasierten Fusionen; sie fusioniert nur mit Waffen
       ohne Projektil (Laser, Flammenwerfer, Energieblase), die drei Fusionen stehen direkt darunter.
       burst = Dauer des Strahls je Ladung in Sekunden (nur Strahlen). */
    lader: { name: 'Kanone', price: 600, unlock: 1, noRule: true, color: ['#9fd0ff', '#ffffff', '#3d7dff'],
      desc: 'Lädt sich sichtbar auf und feuert dann ein großes, sehr starkes Geschoss, das mehrere Ziele durchschlägt. Sehr langsam. Fusion nur mit Laser, Flammenwerfer und Energieblase.',
      m: { charge: 1, dmg: 12, rate: 0.13, speed: 0.9, size: 3.2, pierce: 3, heat: 10 } },
    laserkanone: { name: 'Laserkanone', from: ['laser', 'lader'], color: ['#ff4d6a', '#ffffff', '#9fd0ff'],
      desc: 'Lädt sich auf und entlädt sich alle paar Sekunden in einem sehr kräftigen, breiten Laserstrahl, der alles durchschlägt.',
      m: { form: 'beam', charge: 1, burst: 0.5, dmg: 17, rate: 0.11, width: 4.5, pierce: 99, heat: 9 } },
    plasmakanone: { name: 'Plasmakanone', from: ['blase', 'lader'], color: ['#4da3ff', '#e6f4ff', '#9fd0ff'],
      desc: 'Lädt sich auf und feuert eine riesige Energieblase, die beim Einschlag in einer großen Explosion zerplatzt.',
      m: { form: 'orb', charge: 1, dmg: 13, rate: 0.12, speed: 0.55, size: 3.2, explode: 90, heat: 7 } },
    feuerkanone: { name: 'Feuerkanone', from: ['flamme', 'lader'], color: ['#ff8a2e', '#ffc04d', '#ff3d1a'],
      desc: 'Lädt sich auf und speit dann einen gewaltigen Feuerstoß, der alles im Kegel trifft und in Brand setzt.',
      m: { form: 'flame', charge: 1, count: 13, arc: 0.55, dmg: 0.9, rate: 0.15, speed: 0.8, range: 1.8, size: 2, jitter: 0.06, burn: 14, heat: 2.4 } }
  };

  /* Reihenfolge der Basiswaffen in den IDs erzeugter Fusionen (kanone_welle, gewehr_laser_rakete, …). Diese IDs stehen in
     Spielständen: die Reihenfolge nie ändern, neue Basiswaffen nur hinten ergänzen. */
  SP.BASE_ORDER = ['kanone', 'gewehr', 'streu', 'laser', 'blase', 'flamme', 'welle', 'rakete', 'drohne', 'lader'];

  /* Regelwerte der erzeugten Fusionen (das Programm dazu steht in js/model/catalog.js).
     base – je Basiswaffe mit kombinierbarer Eigenschaft: pre = Namensvorsatz, tip = Halbsatz der Beschreibung, dazu Faktoren:
       rakete: rate, dmg, speed, heat, size multiplizieren den Kern; der Explosionsradius ist mindestens explodeMin und wächst
               um explodeAdd. kopf = Rakete aus einem Strahl- oder Flammenkern (Gefechtskopf): feste Schussfrequenz und
               festes Tempo (Faktoren zur Pistole), Schadensfaktor je Kernart (beam, flame), Hitze je Sekunde im Verhältnis
               zum Kern (coreHeat).
       welle:  dmg = Schadensfaktor; tipBeam = Beschreibung bei Strahlen.
       drohne: dmg = Schadensfaktor der Zielsuche, speed = Tempofaktor für Geschosse und Blasen; tipAim = Beschreibung bei
               Strahlen und Flammen (sie richten sich selbst aus).
     solo – Namen der Fusionen, die nur aus diesen Basiswaffen bestehen (ohne Kern). */
  /* Scharfschützengewehr und jede Fusion, in der es steckt: zielt beim Abfeuern selbst auf den nächsten Gegner im Umkreis
     radius (logische Einheiten um die Mündung) und hält bei Geschossen vor; ohne Ziel geht der Schuss geradeaus. Das
     Geschoss fliegt danach gerade – es lenkt nicht. */
  SP.AIM = { radius: 200 };
  SP.HOMING_DMG = 0.7;
  SP.ROCKET = { beam: 1.0, flame: 0.85, coreHeat: 1.1 };
  SP.TRAITS = {
    base: {
      welle:  { pre: 'Wellen-', dmg: 1.15, tip: 'fliegt in Schlangenlinien', tipBeam: 'der Strahl schwenkt hin und her' },
      rakete: { pre: 'Raketen-', rate: 0.5, dmg: 2.3, speed: 0.5, heat: 2.2, size: 1.2, explodeMin: 45, explodeAdd: 15, tip: 'Raketen mit Explosion',
        kopf: { rate: 0.5, speed: 0.5, beam: SP.ROCKET.beam, flame: SP.ROCKET.flame, coreHeat: SP.ROCKET.coreHeat } },
      drohne: { pre: 'Such-', dmg: SP.HOMING_DMG, speed: 0.75, tip: 'sucht sich das Ziel selbst', tipAim: 'richtet sich selbst auf das nächste Ziel' }
    },
    solo: { welle_rakete: 'Wellenrakete', welle_drohne: 'Wellendrohne', rakete_drohne: 'Suchrakete', welle_rakete_drohne: 'Schlangenrakete' }
  };
})();
