/* Eigenschaften der Waffen (SP.EIGEN): Name, Satz je Stärke, Symbol und die Schwellen, ab denen ein Wert des Waffenprofils
   als ●, ●● oder ●●● zählt. Gerechnet wird in js/model/traits.js, gezeichnet in js/ui/traits.js.
     ab    – Schwellen für Stärke 1, 2, 3
     text  – was die Eigenschaft im Flug tut, je Stärke
     sym   – Strichzeichnung auf 16 × 16 (SVG-Pfad); Formen, keine Buchstaben
   Die Reihenfolge ist die Rangfolge: Auf einer Kachel stehen höchstens drei – bei gleicher Stärke die vordersten. */
(function () {
  'use strict';
  const SP = window.SP;
  SP.EIGEN = {
    kachel: 3,   // so viele Symbole trägt eine Kachel höchstens
    liste: {
      lade: { name: 'Charging', ab: [1, 2, 3], text: ['one press releases the charge', 'bigger charge', 'biggest charge with aftershocks'], sym: 'M13.5 8a5.5 5.5 0 1 1-2-4.2M11.8 1.2v2.9H8.9M8 5.5v3l2 1.5' },
      streu: { name: 'Spread', ab: [2, 3, 9], text: ['two shots at once', 'a fan', 'a wide, dense fan'], sym: 'M8 14V2M8 14 3 4M8 14l5-10M1.6 6 3 3.6l2.4 1.2M10.6 4.8 13 3.6 14.4 6' },
      such: { name: 'Homing', ab: [1, 2, 3], text: ['steers sluggishly', 'steers in flight', 'chases every target'], sym: 'M2.5 14C2.5 7 5 4 11.5 4M9 1.2 12 4 9 6.8M13.2 9.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0' },
      ziel: { name: 'Auto-aim', ab: [1, 2, 3], text: ['aims itself at short range', 'aims itself close by', 'always lines itself up'], sym: 'M12.5 8a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0M8 1v4M8 11v4M1 8h4M11 8h4' },
      prall: { name: 'Bounce', ab: [1, 2, 4], text: ['bounces once, a little weaker afterwards', 'bounces off enemies, walls and the screen edge, more often with levels', 'bounces again and again and hits many in a row'], sym: 'M1.5 3.5 7 13l4.5-9M8.6 5.6 11.6 4l1.6 3M3 14.5h8' },
      kette: { name: 'Chain lightning', ab: [1, 1, 2], text: ['sometimes jumps over', 'jumps to another enemy, farther with each level', 'jumps to several enemies, farther with each level'], sym: 'M9.5 1 4 8.5h4L6.5 15 12 7.5H8z' },
      halt: { name: 'Stun', ab: [0.05, 0.5, 1], text: ['holds the target briefly', 'holds the target', 'holds the target for a long time'], sym: 'M4.5 7V4.8a3.5 3.5 0 0 1 7 0V7M3 7h10v7H3zM8 9.5v2' },
      kalt: { name: 'Cold', ab: [0.05, 0.4, 2], text: ['slows', 'slows and freezes after several hits', 'freezes quickly'], sym: 'M8 1v14M2 4.5l12 7M14 4.5l-12 7M6 2.2 8 4l2-1.8M6 13.8 8 12l2 1.8' },
      expl: { name: 'Explosion', ab: [1, 35, 65], text: ['small explosion on impact', 'explosion on impact', 'big explosion, hits the whole group'], sym: 'M8 1.2l1.6 4 4-1.6-1.6 4 3 2-3.6.8.4 4L8 12l-3.8 2.4.4-4L1 9.6l3-2-1.6-4 4 1.6z' },
      brand: { name: 'Burn', ab: [2, 8, 14], text: ['sets on fire', 'keeps burning strongly', 'burns fiercely'], sym: 'M8 1.2c.5 3 4.5 4.6 4.5 8.6a4.5 4.5 0 0 1-9 0c0-2 1-3 1.8-4.2.4 1.2 1 1.7 1.7 2C6.5 5.2 6.8 3 8 1.2' },
      durch: { name: 'Pierce', ab: [1, 2, 5], text: ['also hits the next target behind', 'goes through several targets', 'goes through everything'], sym: 'M1 8h13M10.5 4.5 14.2 8l-3.7 3.5M6.5 2.5v3.2M6.5 10.3v3.2' },
      pendel: { name: 'Weaving', ab: [1, 1, 3], text: ['weaves slightly', 'flies in winding lines', 'swings out wide'], sym: 'M8 15c-5-2.3-5-4.6 0-7s5-4.7 0-7' },
      gross: { name: 'Size', ab: [1.3, 1.8, 3], text: ['bigger than usual', 'big, hits easily', 'gigantic'], sym: 'M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0M9.5 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0' },
      takt: { name: 'Rapid fire', ab: [1.5, 1.8, 2.4], text: ['quick succession', 'double rate', 'furious rate'], sym: 'M3 13V6M6.3 13V3M9.7 13V6M13 13V3' },
      tempo: { name: 'Speed', ab: [1.35, 1.8, 2.4], text: ['fast shot', 'very fast shot', 'reaches the target instantly'], sym: 'M2.5 8.5 8 3l5.5 5.5M2.5 13.5 8 8l5.5 5.5' },
      druck: { name: 'Knockback', ab: [1, 2, 3], text: ['small ring wave on hit, pushes away', 'every hit sets off a ring wave and pushes neighbors away', 'a wide front hits everything in its area and hurls it away'], sym: 'M2 6.5a9 9 0 0 1 12 0M4 10a6 6 0 0 1 8 0M6.4 13.2a2.6 2.6 0 0 1 3.2 0' },
      blend: { name: 'Blind', ab: [0.1, 1, 2], text: ['targets briefly stop firing', 'targets stop firing for a while', 'targets stop firing for a long time'], sym: 'M1.5 8S4 3.8 8 3.8 14.5 8 14.5 8 12 12.2 8 12.2 1.5 8 1.5 8M3 14 13 2' },
      dauer: { name: 'Continuous beam', ab: [1, 2, 3], text: ['hits instantly and without pause', '', ''], sym: 'M8 15V3M5 5l3-3 3 3M4.5 15v-5M11.5 15v-5' },
      dring: { name: 'Pierces shields', ab: [1, 2, 3], text: ['', 'bypasses the shield straight to the hull; half against a closed Bulwark', ''], sym: 'M3 8a7 7 0 0 1 3.6-6M13 8a7 7 0 0 0-3.6-6M8 15V1M5.5 3.8 8 1l2.5 2.8M3 8v2M13 8v2' },
      brech: { name: 'Shieldbreaker', ab: [1.3, 2, 9], text: ['slightly more damage to shields', 'double damage to shields', ''], sym: 'M8 1.5 13.5 4v4c0 3.5-2.5 5.5-5.5 6.8C5 13.5 2.5 11.5 2.5 8V4zM9 1.9 6.5 7l3 1.5L7.5 14' }
    }
  };
})();
