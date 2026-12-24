/* Vektorglut – wie heftig ist es gerade? (SP.lage) Liest den Missionszustand S, ändert nichts und würfelt nicht.
     weight(S)   Gewicht dessen, was im Bild ist: Gegner nach Größe und Rang, Geschosse, Strahlen
     make()      Beobachter mit step(S) je Simulationsschritt und level: Stufe 0 ruhig … 3 voll; im Bosskampf die Stufe des Bossstücks
   Schnell hinauf (geglättet über UP Sekunden), langsam hinunter: erst nach HOLD Sekunden unter der unteren Schwelle und je Mal nur
   eine Stufe. Zwischen IN und OUT liegt Abstand, deshalb flackert nichts, wenn die Zahl der Gegner schwankt. */
(function () {
  'use strict';
  const SP = window.SP = window.SP || {};
  const L = SP.lage = {};
  const IN = [0, 2.6, 8, 15], OUT = [0, 1.2, 5, 10], UP = 0.5, DOWN = 3, HOLD = 5;
  const SHOT = 0.1, BEAM = 0.7;
  L.HOLD = HOLD;

  L.weight = function (S) {
    let n = 0;
    for (const e of S.enemies) {
      if (e.dead || e.boss || e.y < -e.r) continue;
      const d = e.def || {}, r = e.r / (e.z || 1);   // Grundmaß ohne Größenfaktor (SP.SIZE)
      n += e.elite || e.guard ? 3 : d.solid === 'rock' || d.ai === 'mine' ? 0.35 : r >= 18 ? 2.2 : r < 12 ? 0.6 : 1;
    }
    return n + S.eb.length * SHOT + (S.ebeams ? S.ebeams.length * BEAM : 0);
  };
  /* Boss: je Phase eine Stufe, im letzten Lebensviertel die höchste */
  L.bossLevel = function (b) { return b.hp <= b.maxhp * 0.25 ? 3 : Math.min(2, Math.max(0, (b.phase || 1) - 1)); };

  L.make = function () {
    const A = { level: 0, heat: 0 };
    let last = -1, low = 0, boss = null;
    A.reset = function () { A.level = 0; A.heat = 0; last = -1; low = 0; boss = null; };
    A.step = function (S) {
      const dt = last < 0 || S.t < last ? 0 : Math.min(0.25, S.t - last);
      last = S.t;
      if (S.boss) {   // im Bosskampf geht es nie zurück
        const n = L.bossLevel(S.boss);
        if (boss !== S.boss) { boss = S.boss; A.level = n; } else if (n > A.level) A.level = n;
        return A.level;
      }
      if (boss || S.over) return A.level;
      const x = L.weight(S), g = S.guard && !S.guard.dead ? S.guard.hp <= S.guard.maxhp * 0.5 ? 3 : 2 : 0;   // Wächter: mindestens Stufe 2, angeschlagen die volle
      A.heat += (x - A.heat) * (1 - Math.exp(-dt / (x > A.heat ? UP : DOWN)));
      let to = g;
      for (let i = 1; i < 4; i++) if (A.heat > IN[i]) to = Math.max(to, i);
      if (to > A.level) { A.level = to; low = 0; }
      else if (A.level > g && A.heat < OUT[A.level]) { low += dt; if (low >= HOLD) { A.level--; low = 0; } }
      else low = 0;
      return A.level;
    };
    return A;
  };
})();
