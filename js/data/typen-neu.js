/* Gegner mit Charakter für die Missionen ab Stufe 6: Man merkt sie sich an Gestalt und Mienenspiel. Nur Werte; Verhalten: js/game/typen-neu.js,
   Bild: js/gfx/typen-neu.js. Eigene Feldnamen statt fire, gun und blast: Keiner von ihnen schießt nach dem gewöhnlichen Takt.
   Die Probe „New Foes“ im Prüfstand zeigt sie nacheinander (SP.PROBEN). Muss vor js/data/aufstellung.js laden. */
(function () {
  'use strict';
  const SP = window.SP;
  Object.assign(SP.ENEMIES, {
    /* Kugelfisch. luft: je = Anteil Luft je Anteil verlorenen Lebens (nach Schaden, nicht nach Treffern) · voll = so viel größer ist er ganz aufgeblasen ·
         halt = Sekunden ohne Schaden, bis er die Luft ablässt · ab = Sekunden dafür · zaeh = um diesen Anteil treibt er aufgeblasen langsamer · duese = Schub beim Ablassen
       stacheln: von bis = Zahl im Ring, leer und voll aufgeblasen · wucht = Schaden an anderen Gegnern (mal hpMul); Minen zündet ein Stachel */
    puffer: { name: 'Puffer', hp: 24, r: 14, speed: 62, ai: 'puffer', credits: 12, color: '#b6dc52', rest: 'puffer',
      luft: { je: 1.35, voll: 2.14, halt: 1, ab: 0.9, zaeh: 0.5, duese: 95 }, stacheln: { von: 4, bis: 12, speed: 88, dmg: 11, wucht: 9 } }
  });

  const PROBE = { id: 'typen', probe: true, name: 'New Foes', desc: 'Meet the oddballs, one kind after another.', tint: '#8fd8a0', kulisse: 'guertel', boss: null, stages: undefined, stufe: 6,
    hpMul: 4.2, dmgMul: 5.6, creditMul: 42, reward: 0, first: 0, druck: null, terrain: [], einfluege: [],
    waves: [[1, 'puffer', 1, 0, 0.5], [6, 'puffer', 3, 0.9, 's'], [13, 'mine', 5, 0.3, 's'], [13.6, 'puffer', 3, 0.7, 'z']] };
  SP.PROBEN.push({ id: 'pr-typen', art: 'probe', name: 'New Foes', eigen: true, sonder: true, m: 3, karte: PROBE });
})();
