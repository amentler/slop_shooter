/* Weitere Schiffe (SCHIFFE.md): Stilett, Elster, Igel – Einstieg; Falke, Tandem, Salamander, Dynamo, Bollwerk – Mittelklasse.
   Sentinel (posten), Banshee, Seraph – Oberklasse; Juggernaut – Überschiff mit sieben Waffen.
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
  const fokus = 'For four seconds every hit is a critical hit with double damage.';
  const schild = 'Briefly invulnerable, shield full, shock front against projectiles and enemies.';

  Object.assign(SP.SHIPS, {
    /* ---------- Einstieg: Alternativen zur Phantom ---------- */
    stilett: {
      name: 'Stiletto', role: 'Sharpshooter', satz: 'a single weapon that hits twice as hard', plus: 'Little heat for the damage – one good weapon is enough',
      price: 12000, color: '#eef4ff', slots: 1, xBoost: 2, xShield: 1, xGen: 1, xArmor: 0, xCopilot: 0, xCooler: 0, xRepair: 0, xTractor: 1,
      attrMax: 6, hull: 65, shield: 50, speed: 340, agile: 1.25, regen: 10, cool: 12, dmg: 2, rate: 1.1, crit: 0.10,
      mounts: [{ x: 0, y: -24, dir: 0, art: 'bug', haupt: true, name: 'Long Barrel' }],
      treff: 4, duesen: [[0, 13]],
      skill: skill('fokus', 'Target Lock', 16, fokus)
    },
    sammler: {
      name: 'Magpie', role: 'Collector', satz: 'pulls in coins and upgrades from far away', plus: 'Pickup range ×1.6, even more with a Tractor Beam',
      price: 20000, color: '#ffe14d', slots: 2, xBoost: 1, xShield: 1, xGen: 1, xArmor: 0, xCopilot: 0, xCooler: 1, xRepair: 0, xTractor: 1,
      attrMax: 6, hull: 80, shield: 60, speed: 315, agile: 1.25, regen: 10, cool: 15, dmg: 1.2, rate: 1.05, crit: 0.05, reach: 1.6,
      mounts: [{ x: -9, y: -20, dir: 0, art: 'bug', haupt: true, name: 'Left Prong' }, { x: 9, y: -20, dir: 0, art: 'bug', name: 'Right Prong' }],
      treff: 5.5, duesen: [[-6, 11], [6, 11]],
      skill: skill('magnet', 'Magnet Pulse', 20, 'Repels nearby shots and pulls in every coin and upgrade on screen for three seconds.')
    },
    igel: {
      name: 'Hedgehog', role: 'Small tank', satz: 'slow, takes a lot of punishment', plus: 'The turret aims all around by itself',
      price: 24000, color: '#8aa4d6', slots: 2, xBoost: 0, xShield: 1, xGen: 1, xArmor: 2, xCopilot: 0, xCooler: 1, xRepair: 1, xTractor: 0,
      attrMax: 6, hull: 105, shield: 40, speed: 245, agile: 1, regen: 8, cool: 16, dmg: 1.1, rate: 1, crit: 0.05,
      mounts: [{ x: 0, y: -13, dir: 0, art: 'bug', haupt: true }, { x: 0, y: 5, dir: 0, art: 'turm', dmg: 0.8, name: 'Turret' }],
      treff: 7, duesen: [[-6, 12], [6, 12]],
      skill: skill('schild', 'Protective Pulse', 18, schild)
    },
    /* ---------- Mittelklasse: nach drei Missionen ---------- */
    falke: {
      name: 'Falcon', role: 'Crit hunter', satz: 'every fourth shot hits twice as hard', plus: 'The wing weapons converge ahead of the bow',
      price: 56000, unlock: 3, color: '#ff5d5d', slots: 3, xBoost: 2, xShield: 1, xGen: 1, xArmor: 0, xCopilot: 0, xCooler: 1, xRepair: 0, xTractor: 1,
      attrMax: 7, hull: 105, shield: 65, speed: 335, agile: 1.2, regen: 9, cool: 14, dmg: 1.35, rate: 1.1, crit: 0.25,
      mounts: [{ x: -16, y: -13, dir: 3, art: 'fluegel' }, { x: 0, y: -20, dir: 0, art: 'bug', haupt: true }, { x: 16, y: -13, dir: -3, art: 'fluegel' }],
      treff: 5, duesen: [[-3.5, 11], [3.5, 11]],
      skill: skill('fokus', 'Target Lock', 16, fokus)
    },
    tandem: {
      name: 'Tandem', role: 'Two-seater', satz: 'the co-pilot deals double damage', plus: 'Co-pilot weapon ×2, plus a tail gun',
      price: 66000, unlock: 3, color: '#2fe0c0', slots: 2, xBoost: 1, xShield: 1, xGen: 1, xArmor: 1, xCopilot: 1, xCooler: 1, xRepair: 0, xTractor: 1,
      attrMax: 7, hull: 105, shield: 65, speed: 300, agile: 1.2, regen: 10, cool: 17, dmg: 1.3, rate: 1.05, crit: 0.06, coDmg: 2,
      mounts: [{ x: 0, y: -21, dir: 0, art: 'bug', haupt: true }, { x: 0, y: 12, dir: 180, art: 'heck', name: 'Tail Gun' }],
      co: { x: 0, y: -2 }, treff: 5, duesen: [[-6, 14], [6, 14]],
      skill: skill('doppel', 'Double Strike', 14, 'For three seconds the co-pilot fires pairs of homing shots from both side guns at the nearest enemies, ahead and behind. Works even without a Co-Pilot Seat installed.')
    },
    salamander: {
      name: 'Salamander', role: 'Heat specialist', satz: 'cools almost twice as fast', plus: 'For hot weapons in sustained fire; the flanks cover the sides',
      price: 74000, unlock: 3, color: '#ff6a2a', slots: 3, xBoost: 1, xShield: 1, xGen: 0, xArmor: 1, xCopilot: 0, xCooler: 2, xRepair: 0, xTractor: 0,
      attrMax: 7, hull: 115, shield: 60, speed: 280, agile: 1.15, regen: 9, cool: 26, dmg: 1.2, rate: 1.25, crit: 0.05, gen: 3.2, speicher: 2,
      mounts: [{ x: -13, y: -9, dir: -8, art: 'fluegel' }, { x: 0, y: -17, dir: 0, art: 'bug', haupt: true }, { x: 13, y: -9, dir: 8, art: 'fluegel' }],
      treff: 6, duesen: [[-4, 13], [4, 13]],
      skill: skill('overcharge', 'Over\u00ADcharge', 16, 'For five seconds no heat builds up; weapons cool instantly and fire faster.')
    },
    dynamo: {
      name: 'Dynamo', role: 'Powerhouse', satz: 'Power for shield, thrust and coolers all at once', plus: 'Energy output ×1.6, two generator mounts',
      price: 88000, unlock: 3, color: '#b8ff3d', slots: 3, xBoost: 2, xShield: 1, xGen: 2, xArmor: 1, xCopilot: 0, xCooler: 1, xRepair: 1, xTractor: 1,
      attrMax: 7, hull: 100, shield: 65, speed: 300, agile: 1.2, regen: 11, cool: 16, dmg: 1.35, rate: 1.1, crit: 0.06, gen: 1.6,
      mounts: [{ x: -18, y: -9, dir: 0, art: 'fluegel' }, { x: 0, y: -16, dir: 0, art: 'bug', haupt: true }, { x: 18, y: -9, dir: 0, art: 'fluegel' }],
      treff: 6, duesen: [[-4, 10], [4, 10]],
      skill: skill('entladung', 'Dis\u00ADcharge', 12, 'Lightning jumps to the eight nearest enemies and wipes out shots on the way. The fuller the energy storage, the stronger.')
    },
    schildwall: {
      name: 'Bulwark', role: 'Shield ship', satz: 'huge shield, little hull behind it', plus: 'Shield charges very fast, broadsides to left and right',
      price: 98000, unlock: 3, color: '#4d7dff', slots: 3, xBoost: 1, xShield: 2, xGen: 2, xArmor: 0, xCopilot: 1, xCooler: 1, xRepair: 0, xTractor: 0,
      attrMax: 7, hull: 80, shield: 140, speed: 265, agile: 1.05, regen: 14, cool: 18, dmg: 1.35, rate: 1.1, crit: 0.05,
      mounts: [{ x: -19, y: -5, dir: -90, art: 'seite', name: 'Left Broadside' }, { x: 0, y: -13, dir: 0, art: 'bug', haupt: true }, { x: 19, y: -5, dir: 90, art: 'seite', name: 'Right Broadside' }],
      co: { x: 0, y: -2 }, treff: 6, duesen: [[-5, 12], [5, 12]],
      skill: skill('schild', 'Protective Pulse', 14, schild)
    },
    /* ---------- Oberklasse: füllt die Preisreihe zwischen Corsair und Aegis und darüber (GELDKURVE.md, BALANCE.md 26) ---------- */
    posten: {
      name: 'Sentinel', role: 'Turret platform', satz: 'two turrets that aim by themselves', plus: 'Just fly and dodge – the turrets keep firing at whatever is closest',
      price: 280000, unlock: 5, color: '#d6a15c', slots: 4, xBoost: 1, xShield: 1, xGen: 2, xArmor: 2, xCopilot: 0, xCooler: 2, xRepair: 1, xTractor: 0,
      attrMax: 8, hull: 140, shield: 60, speed: 255, agile: 1.05, regen: 9, cool: 20, dmg: 1.25, rate: 1.05, crit: 0.06,
      mounts: [{ x: -15, y: 3, dir: 0, art: 'turm', dmg: 0.85, name: 'Left Turret' }, { x: -5, y: -15, dir: 0, art: 'bug', haupt: true }, { x: 5, y: -15, dir: 0, art: 'bug' }, { x: 15, y: 3, dir: 0, art: 'turm', dmg: 0.85, name: 'Right Turret' }],
      treff: 7, duesen: [[-5, 13], [5, 13]],
      skill: skill('schild', 'Protective Pulse', 15, schild)
    },
    banshee: {
      name: 'Banshee', role: 'Glass battery', satz: 'five guns ahead, almost nothing behind them', plus: 'Most firepower for the money – runs hot and breaks easily',
      price: 450000, unlock: 6, color: '#ff4fd0', slots: 5, xBoost: 2, xShield: 1, xGen: 2, xArmor: 0, xCopilot: 0, xCooler: 2, xRepair: 0, xTractor: 1,
      attrMax: 8, hull: 100, shield: 75, speed: 330, agile: 1.25, regen: 10, cool: 18, dmg: 1.5, rate: 1.15, crit: 0.10,
      mounts: [{ x: -20, y: -6, dir: 3, art: 'fluegel', leicht: true }, { x: -10, y: -13, dir: 0, art: 'fluegel' }, { x: 0, y: -22, dir: 0, art: 'bug', haupt: true },
        { x: 10, y: -13, dir: 0, art: 'fluegel' }, { x: 20, y: -6, dir: -3, art: 'fluegel', leicht: true }],
      treff: 4.5, duesen: [[-5, 13], [5, 13]],
      skill: skill('phase', 'Phase Mode', 11, 'Untouchable for four seconds, faster and with a higher rate of fire – weapons heat up accordingly.')
    },
    seraph: {
      name: 'Seraph', role: 'Elite fighter', satz: 'the hardest hit per weapon, fast and agile', plus: 'Damage ×1.75 and many crits – four weapons, no co-pilot, less armor than the Aegis',
      price: 1700000, unlock: 8, color: '#fff3b0', slots: 4, xBoost: 2, xShield: 2, xGen: 2, xArmor: 1, xCopilot: 0, xCooler: 2, xRepair: 1, xTractor: 1,
      attrMax: 10, attrPlus: { hull: 2, shield: 2, energy: 2 }, hull: 115, shield: 80, speed: 340, agile: 1.3, regen: 15, cool: 22, dmg: 1.75, rate: 1.1, crit: 0.15,
      mounts: [{ x: -18, y: -7, dir: 2, art: 'fluegel' }, { x: -4, y: -20, dir: 0, art: 'bug', haupt: true }, { x: 4, y: -20, dir: 0, art: 'bug' }, { x: 18, y: -7, dir: -2, art: 'fluegel' }],
      treff: 4, duesen: [[-6, 12], [6, 12]],
      skill: skill('fokus', 'Target Lock', 13, fokus)
    },
    /* ---------- Überschiff: sieben Waffen, Fernziel für den Endlosmodus (BALANCE.md 26) ---------- */
    juggernaut: {
      name: 'Juggernaut', role: 'Dreadnought', satz: 'seven weapons, two of them turrets – completely over the top', plus: 'More guns, armor and cooling than any other ship; no room for a co-pilot',
      price: 7500000, color: '#ff3048', slots: 7, xBoost: 1, xShield: 2, xGen: 2, xArmor: 2, xCopilot: 0, xCooler: 2, xRepair: 1, xTractor: 1,
      attrMax: 10, hull: 300, shield: 180, speed: 250, agile: 1.1, regen: 24, cool: 38, dmg: 2, rate: 1.1, crit: 0.08, strom: 60,
      mounts: [{ x: -27, y: 5, dir: 3, art: 'fluegel', leicht: true }, { x: -19, y: -2, dir: 0, art: 'turm', dmg: 0.9, name: 'Left Turret' }, { x: -8, y: -14, dir: 0, art: 'fluegel' },
        { x: 0, y: -26, dir: 0, art: 'bug', haupt: true, name: 'Main Gun' },
        { x: 8, y: -14, dir: 0, art: 'fluegel' }, { x: 19, y: -2, dir: 0, art: 'turm', dmg: 0.9, name: 'Right Turret' }, { x: 27, y: 5, dir: -3, art: 'fluegel', leicht: true }],
      treff: 6, duesen: [[-9, 19], [0, 21], [9, 19]],
      skill: skill('vollsalve', 'Full Salvo', 16, 'For five seconds no heat builds up and all weapons fire faster; the shield is full at once and nearby shots burn up.')
    }
  });})();
