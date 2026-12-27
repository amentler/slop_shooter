/* Schiffe samt Skill: Grundwerte, Waffen- und Zusatzgeräteplätze, Preis. */
(function () {
  'use strict';
  const SP = window.SP;

  /* ---------- Schiffe ----------
     slots = Waffenplätze; xBoost, xShield, xGen, xArmor, xCooler, xRepair, xTractor, xCopilot = Plätze für Zusatzgeräte je Art (0–2).
     Später können Schiffe sich auch durch ihre Basisgeräte unterscheiden.
     klein = { Geräteart: Anteil }: kleine Fassung, ein Gerät wirkt darin nur zu diesem Anteil (SP.fitScale).
     attrMax = Obergrenze jedes Attributs in Stufen (Abfrage: SP.attrMax; ohne Feld gilt SP.ATTR_MAX): das Startschiff ist
     nach Mission 2 ausgereizt, jedes weitere trägt mehr. attrPlus = { Attribut: weitere Stufen }, nur zu kaufen (SP.ATTR_EXTRA). */
  /* Waffenlayout (WERKSTATT.md 3.1):
     mounts = Waffenplätze am Rumpf von links nach rechts (bei gleichem x von vorn nach hinten); ihre Anzahl ist slots.
       x, y in den Einheiten der Silhouette (gfx.SHAPES: x nach rechts, y negativ = vorn), dir = Feuerrichtung in Grad
       (0 voraus, 180 achteraus), art = bug | fluegel | heck | seite | turm, haupt = die eine Hauptfassung (nimmt die erste
       Waffe auf), leicht = leichte Fassung, name = Eigenname.
       Im Flug ist (x, y) die Mündung der Waffe (1 Einheit = 1 px) und dir ihre Schussrichtung. Regeln dazu (Bonus für
       Heck und Seite, leichte Fassung ohne aufladende Waffe, Zielkegel): SP.MOUNT in balance.js.
     co = Ort der Kanzel (Waffe des Co-Piloten, zielt rundum); duesen = Triebwerksdüsen [x, y], fehlt das Feld: [[0, 10]]. */
  SP.SHIPS = {
    vanguard: {
      name: 'Vanguard', role: 'Small, nimble fighter', price: 0, color: '#4dd8ff', slots: 2, xBoost: 1, xShield: 1, xGen: 0, xArmor: 0, xCopilot: 0, xCooler: 0, xRepair: 0, xTractor: 0,
      attrMax: 5, hull: 70, shield: 50, speed: 295, agile: 1.3, regen: 9, cool: 15, dmg: 1, rate: 1, crit: 0.05, gen: 2, speicher: 1.5,
      mounts: [{ x: -9, y: -1, dir: 0, art: 'fluegel', haupt: true }, { x: 9, y: -1, dir: 0, art: 'fluegel' }],
      co: { x: 0, y: -4 },
      skill: null   // keine Fähigkeit mehr: die Nova-Salve ist jetzt die Superwaffe aus Kanone und Streulauf
    },
    aegis: {
      name: 'Aegis', role: 'Armored cruiser', price: 900000, color: '#5dff9a', slots: 5, xBoost: 0, xShield: 2, xGen: 2, xArmor: 2, xCopilot: 1, xCooler: 2, xRepair: 1, xTractor: 0,
      attrMax: 10, hull: 115, shield: 55, speed: 230, regen: 9, cool: 17, dmg: 1.2, rate: 1, crit: 0.05, strom: 4,
      mounts: [{ x: -26, y: 6, dir: 4, art: 'fluegel', leicht: true }, { x: -12, y: -4, dir: 0, art: 'fluegel' }, { x: 0, y: -15, dir: 0, art: 'bug', haupt: true },
        { x: 12, y: -4, dir: 0, art: 'fluegel' }, { x: 26, y: 6, dir: -4, art: 'fluegel', leicht: true }],
      co: { x: 0, y: -3 },
      skill: { id: 'schild', name: 'Protective Pulse', cd: 16, desc: 'Briefly invulnerable, shield full, shock front against projectiles and enemies.' }
    },
    phantom: {
      name: 'Phantom', role: 'Fast interceptor', price: 25000, color: '#c77dff', slots: 3, xBoost: 2, xShield: 0, xGen: 1, xArmor: 0, xCopilot: 0, xCooler: 1, klein: { cooler: 0.25 }, xRepair: 0, xTractor: 1,
      attrMax: 6, hull: 100, shield: 75, speed: 360, agile: 1.15, regen: 13, cool: 20, dmg: 1.35, rate: 1.25, crit: 0.12,
      mounts: [{ x: -8, y: 0, dir: 0, art: 'fluegel', haupt: true }, { x: 0, y: 12, dir: 180, art: 'heck', name: 'Tail Gun' }, { x: 8, y: 0, dir: 0, art: 'fluegel' }],
      skill: { id: 'phase', name: 'Phase Mode', cd: 12, desc: 'Untouchable for four seconds, faster and with a higher rate of fire – weapons heat up accordingly.' }
    },
    corsair: {
      name: 'Corsair', role: 'Heavy gunboat', price: 180000, color: '#ff9f43', slots: 4, xBoost: 2, xShield: 1, xGen: 2, xArmor: 1, xCopilot: 1, xCooler: 2, xRepair: 1, xTractor: 1,
      attrMax: 8, hull: 130, shield: 60, speed: 265, regen: 9, cool: 19, dmg: 1.4, rate: 1, crit: 0.07,
      mounts: [{ x: -17, y: 2, dir: 0, art: 'fluegel' }, { x: 0, y: -18, dir: 0, art: 'bug', haupt: true }, { x: 0, y: 11, dir: 180, art: 'heck' }, { x: 17, y: 2, dir: 0, art: 'fluegel' }],
      co: { x: 0, y: -3 }, duesen: [[-4, 14], [4, 14]],
      skill: { id: 'overcharge', name: 'Over\u00ADcharge', cd: 18, desc: 'For five seconds no heat builds up; weapons cool instantly and fire faster.' }
    }
  };
})();
