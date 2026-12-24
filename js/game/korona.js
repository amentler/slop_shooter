/* Korona des Erebos: sein Schild ist Teil des Kampfs (Werte: SP.KORONA und schild in js/data/world.js, Mechanik: js/game/schild.js,
   Bild: js/gfx/korona.js). Sie steht zu Beginn und kehrt mit dem Beginn der Phasen 2 und 4 zurück, nie von selbst. Steht sie dann
   noch (Railguns senken das Leben an ihr vorbei), wird sie nur auf den neuen Wert gefüllt. Bricht sie, ist er angeschlagen: Seine
   nächsten Angriffe kommen später, und er nimmt für kurze Zeit mehr Schaden. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, K = SP.KORONA;
  let gezeigt = false;   // Hinweis je Sitzung einmal, solange die Mission noch nicht geschafft ist

  function auf(e, teil) {
    sys.schildAn(e, { teil: teil });
    FX.ring(e.x, e.y, sys.schildR(e), e.def.schild.farbe, 0.5); SP.audio.play('koronaAuf');
  }
  sys.korona = function (e) {
    const S = G.S;
    if (!e.kor) {   // Auftritt beendet: Sie zündet sichtbar
      e.kor = { ph: e.phase, bruch: 0, tip: 0 };
      auf(e, e.def.schild.teil);
      if (!S.test && !gezeigt && SP.save.unlocked <= K.mission) e.kor.tip = S.t + 0.6;
    }
    const k = e.kor;
    if (k.tip && S.t > k.tip && !(S.banner && S.banner.warn)) { k.tip = 0; gezeigt = true; S.banner = { txt: 'Schild: Laser brechen ihn,', zwei: 'Railguns durchdringen ihn', life: 3.6, px: 19, y: 0.5 }; }   // unter dem Boss, sonst läge die Schrift auf der hellen Korona
    if (e.phase > k.ph) {   // auch wenn ein Treffer zwei Phasen überspringt: höchstens ein Aufbau, der jüngste zählt
      let teil = 0; for (let p = k.ph + 1; p <= e.phase; p++) teil = K.wieder[p] || teil;
      if (teil) auf(e, teil);
    }
    k.ph = e.phase;
  };
  SP.BOSSES.erebos.schild.bruch = function (e) {
    const S = G.S; if (e.kor) e.kor.bruch++;
    e.wund = { bis: S.t + K.wund, x: K.mal, von: S.t };
    ['t1', 't2', 't3', 't4'].forEach(function (t) { if (e[t] !== undefined) e[t] = Math.max(e[t], K.pause); });
    FX.boom(e.x, e.y, e.def.schild.farbe, 3, e.r * 0.6); S.shake = Math.max(S.shake, 7);
    FX.text(e.x, e.y + 14, 'ANGESCHLAGEN', '#ffe9a8', 2); SP.audio.play('koronaBruch');
  };
})();
