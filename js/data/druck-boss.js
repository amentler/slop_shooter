/* Seitengeschütze im Bosskampf (Ablauf: js/game/druck-boss.js). Jeder Boss, dessen Mission druck.boss mit flanke oder zange hat, bekommt feste Plätze am Rand.
     plaetze – [Seite −1 links | 1 rechts, Höhe als Anteil des Felds]; ein Platz steht für dasselbe Geschütz, sein Schaden bleibt
     leben   – mal dem Leben eines gewöhnlichen Randgeschützes; auftritt – so viel davon verliert es je Auftauchen höchstens, danach zieht es sich zurück (0,5: frühestens beim zweiten Mal zerstört)
     kette   – Schüsse je Kette (sonst SP.DRUCK.kette); pause – mal dem Abstand zweier Angriffe, solange noch eins steht; allein – ebenso, wenn alle fort sind und nur noch der Boss selbst schießt */
(function () {
  'use strict';
  window.SP.DRUCK_BOSS = { plaetze: [[-1, 0.46], [1, 0.52], [-1, 0.68], [1, 0.74]], leben: 3, auftritt: 0.5, kette: 3, pause: 1.1, allein: 1.4 };
})();
