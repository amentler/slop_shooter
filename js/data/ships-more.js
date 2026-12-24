/* Weitere Schiffe (SCHIFFE.md): Stilett, Elster, Igel – Einstieg; Falke, Tandem, Salamander, Dynamo, Bollwerk – Mittelklasse.
   Felder wie in ships.js, dazu:
     unlock  = so viele Missionen müssen geschafft sein, bevor es das Schiff zu kaufen gibt (fehlt: von Anfang an)
     satz    = die Rolle in einem Satz (Hangar, nach „role: “)
     plus    = Besonderheit in einem Satz (Hangar)
     reach   = Faktor auf die Sammelreichweite       coDmg = Faktor auf den Schaden der Co-Pilot-Waffe
     treff   = Halbmesser des Trefferkreises um die Schiffsmitte (fehlt: 5) – schmale Schiffe sind schwerer zu treffen
     gen     = Faktor auf die Energieerzeugung samt Generatoren   strom   = fester Zuschlag auf die Erzeugung (Aegis: fünf Plätze ab Werk)   speicher = Faktor auf den Energiespeicher – alle wirken in js/model/ship-traits.js
     mounts[].art 'turm' = drehbare Waffe: zielt selbst rundum, auch dafür ist ship-traits.js zuständig.
   Die Kennungen „sammler" (Elster) und „schildwall" (Bollwerk) weichen vom Namen ab, weil Gegner schon elster und
   bollwerk heißen und sich Schiffe und Gegner die Formentabelle gfx.SHAPES teilen.
   Gestalt: js/gfx/ship-art.js, Fähigkeiten: js/game/skills.js. */
(function () {
  'use strict';
  const SP = window.SP;
  const skill = function (id, name, cd, desc) { return { id: id, name: name, cd: cd, desc: desc }; };
  const fokus = 'Vier Sekunden lang ist jeder Treffer ein kritischer Treffer mit doppeltem Schaden.';
  const schild = 'Kurzzeitig unverwundbar, Schild voll, Druckwelle gegen Projektile und Gegner.';

  Object.assign(SP.SHIPS, {
    /* ---------- Einstieg: Alternativen zur Phantom ---------- */
    stilett: {
      name: 'Stilett', role: 'Scharfschütze', satz: 'eine einzige Waffe, die doppelt so hart trifft', plus: 'Wenig Hitze je Schaden – schon eine gute Waffe reicht',
      price: 12000, color: '#eef4ff', slots: 1, xBoost: 2, xShield: 1, xGen: 1, xArmor: 0, xCopilot: 0, xCooler: 0, xRepair: 0, xTractor: 1,
      attrMax: 6, hull: 65, shield: 50, speed: 370, agile: 1.25, regen: 10, cool: 12, dmg: 2, rate: 1.1, crit: 0.10,
      mounts: [{ x: 0, y: -24, dir: 0, art: 'bug', haupt: true, name: 'Langrohr' }],
      treff: 4, duesen: [[0, 13]],
      skill: skill('fokus', 'Ziel\u00ADerfassung', 16, fokus)
    },
    sammler: {
      name: 'Elster', role: 'Sammler', satz: 'zieht Münzen und Upgrades von weit her an', plus: 'Sammelreichweite ×1,6, mit Traktorstrahl noch mehr',
      price: 20000, color: '#ffe14d', slots: 2, xBoost: 1, xShield: 1, xGen: 1, xArmor: 0, xCopilot: 0, xCooler: 1, xRepair: 0, xTractor: 1,
      attrMax: 6, hull: 80, shield: 60, speed: 340, agile: 1.25, regen: 10, cool: 15, dmg: 1.2, rate: 1.05, crit: 0.05, reach: 1.6,
      mounts: [{ x: -9, y: -20, dir: 0, art: 'bug', haupt: true, name: 'Linker Zinken' }, { x: 9, y: -20, dir: 0, art: 'bug', name: 'Rechter Zinken' }],
      treff: 5.5, duesen: [[-6, 11], [6, 11]],
      skill: skill('magnet', 'Magnet\u00ADpuls', 20, 'Stößt nahe Geschosse zurück und holt drei Sekunden lang alle Münzen und Upgrades im Bild heran.')
    },
    igel: {
      name: 'Igel', role: 'Kleiner Panzer', satz: 'langsam, hält sehr viel aus', plus: 'Der Geschützturm zielt von selbst rundum',
      price: 24000, color: '#8aa4d6', slots: 2, xBoost: 0, xShield: 1, xGen: 1, xArmor: 2, xCopilot: 0, xCooler: 1, xRepair: 1, xTractor: 0,
      attrMax: 6, hull: 105, shield: 40, speed: 255, agile: 1, regen: 8, cool: 16, dmg: 1.1, rate: 1, crit: 0.05,
      mounts: [{ x: 0, y: -13, dir: 0, art: 'bug', haupt: true }, { x: 0, y: 5, dir: 0, art: 'turm', dmg: 0.8, name: 'Geschützturm' }],
      treff: 7, duesen: [[-6, 12], [6, 12]],
      skill: skill('schild', 'Schutz\u00ADimpuls', 18, schild)
    },
    /* ---------- Mittelklasse: nach drei Missionen ---------- */
    falke: {
      name: 'Falke', role: 'Krit-Jäger', satz: 'jeder vierte Schuss trifft doppelt', plus: 'Die Flügelwaffen laufen vor dem Bug zusammen',
      price: 56000, unlock: 3, color: '#ff5d5d', slots: 3, xBoost: 2, xShield: 1, xGen: 1, xArmor: 0, xCopilot: 0, xCooler: 1, xRepair: 0, xTractor: 1,
      attrMax: 7, hull: 105, shield: 65, speed: 365, agile: 1.2, regen: 9, cool: 14, dmg: 1.35, rate: 1.1, crit: 0.25,
      mounts: [{ x: -16, y: -13, dir: 3, art: 'fluegel' }, { x: 0, y: -20, dir: 0, art: 'bug', haupt: true }, { x: 16, y: -13, dir: -3, art: 'fluegel' }],
      treff: 5, duesen: [[-3.5, 11], [3.5, 11]],
      skill: skill('fokus', 'Ziel\u00ADerfassung', 16, fokus)
    },
    tandem: {
      name: 'Tandem', role: 'Zweisitzer', satz: 'der Co-Pilot schießt mit doppeltem Schaden', plus: 'Waffe des Co-Piloten ×2, dazu ein Heckgeschütz',
      price: 66000, unlock: 3, color: '#2fe0c0', slots: 2, xBoost: 1, xShield: 1, xGen: 1, xArmor: 1, xCopilot: 1, xCooler: 1, xRepair: 0, xTractor: 1,
      attrMax: 7, hull: 105, shield: 65, speed: 325, agile: 1.2, regen: 10, cool: 17, dmg: 1.3, rate: 1.05, crit: 0.06, coDmg: 2,
      mounts: [{ x: 0, y: -21, dir: 0, art: 'bug', haupt: true }, { x: 0, y: 12, dir: 180, art: 'heck', name: 'Heckgeschütz' }],
      co: { x: 0, y: -2 }, treff: 5, duesen: [[-6, 14], [6, 14]],
      skill: skill('doppel', 'Doppel\u00ADschlag', 14, 'Drei Sekunden lang feuert der Co-Pilot aus beiden Bordkanonen Paare von Suchgeschossen auf die nächsten Gegner, vorn wie hinten. Klappt auch ohne eingebauten Co-Pilot-Sitz.')
    },
    salamander: {
      name: 'Salamander', role: 'Hitzespezialist', satz: 'kühlt fast doppelt so schnell', plus: 'Für heiße Waffen im Dauerfeuer, die Flanken decken die Seiten ab',
      price: 74000, unlock: 3, color: '#ff6a2a', slots: 3, xBoost: 1, xShield: 1, xGen: 0, xArmor: 1, xCopilot: 0, xCooler: 2, xRepair: 0, xTractor: 0,
      attrMax: 7, hull: 115, shield: 60, speed: 300, agile: 1.15, regen: 9, cool: 26, dmg: 1.2, rate: 1.25, crit: 0.05, gen: 3.2, speicher: 2,
      mounts: [{ x: -13, y: -9, dir: -8, art: 'fluegel' }, { x: 0, y: -17, dir: 0, art: 'bug', haupt: true }, { x: 13, y: -9, dir: 8, art: 'fluegel' }],
      treff: 6, duesen: [[-4, 13], [4, 13]],
      skill: skill('overcharge', 'Über\u00ADladung', 16, 'Fünf Sekunden lang entsteht keine Hitze, die Waffen kühlen sofort ab und feuern schneller.')
    },
    dynamo: {
      name: 'Dynamo', role: 'Kraftwerk', satz: 'Strom für Schild, Schub und Kühler zugleich', plus: 'Energieerzeugung ×1,6, zwei Generatorplätze',
      price: 88000, unlock: 3, color: '#b8ff3d', slots: 3, xBoost: 2, xShield: 1, xGen: 2, xArmor: 1, xCopilot: 0, xCooler: 1, xRepair: 1, xTractor: 1,
      attrMax: 7, hull: 100, shield: 65, speed: 325, agile: 1.2, regen: 11, cool: 16, dmg: 1.35, rate: 1.1, crit: 0.06, gen: 1.6,
      mounts: [{ x: -18, y: -9, dir: 0, art: 'fluegel' }, { x: 0, y: -16, dir: 0, art: 'bug', haupt: true }, { x: 18, y: -9, dir: 0, art: 'fluegel' }],
      treff: 6, duesen: [[-4, 10], [4, 10]],
      skill: skill('entladung', 'Ent\u00ADladung', 12, 'Blitze springen auf die acht nächsten Gegner über und löschen Geschosse auf ihrem Weg. Je voller der Energiespeicher, desto stärker.')
    },
    schildwall: {
      name: 'Bollwerk', role: 'Schildschiff', satz: 'riesiger Schild, dahinter wenig Hülle', plus: 'Schild lädt sehr schnell, Breitseiten nach links und rechts',
      price: 98000, unlock: 3, color: '#4d7dff', slots: 3, xBoost: 1, xShield: 2, xGen: 2, xArmor: 0, xCopilot: 1, xCooler: 1, xRepair: 0, xTractor: 0,
      attrMax: 7, hull: 80, shield: 140, speed: 280, agile: 1.05, regen: 14, cool: 18, dmg: 1.35, rate: 1.1, crit: 0.05,
      mounts: [{ x: -19, y: -5, dir: -90, art: 'seite', name: 'Breitseite links' }, { x: 0, y: -13, dir: 0, art: 'bug', haupt: true }, { x: 19, y: -5, dir: 90, art: 'seite', name: 'Breitseite rechts' }],
      co: { x: 0, y: -2 }, treff: 6, duesen: [[-5, 12], [5, 12]],
      skill: skill('schild', 'Schutz\u00ADimpuls', 14, schild)
    }
  });
})();
