/* Der Moment nach einem Treffer (Werte: SP.MOMENT in js/data/wirkung.js): Wackeln, tiefer Schlag mit dumpfem Ton, selten der große Moment
   mit Zeitlupe, Stille und Pfeifen. Alles nur Anzeige, Ton und Bildtakt; die Simulation merkt davon nichts, und im Zeitraffer oder mit Pilot läuft es nie.
     sys.moment(s, id)   nach jedem Treffer: s = Schwere, id = Angriff mit Wirkung, die eben griff (oder null)
     sys.beben()         Versatz des Bildes [x, y] in Einheiten (render.js). Knöpfe und Anzeige sind eigene Elemente der Seite und bleiben stehen
     sys.zeitK           Tempo dieses Bildes, 1 = normal. Der Flug des Schiffs und die Dauer von Wirkungen rechnen es heraus: Der Finger führt in echter Zeit
   Die Zeitlupe sitzt wie die beim Tod eines Bosses (js/gfx/bosswelle.js) in FX.frameDt, also nur in der Bildschleife; läuft jene, ruht diese.
   Einstellung „Wackeln“ aus: weder Wackeln noch Zeitlupe, der Ton bleibt. „Bewegung reduzieren“ im System: Wackeln schwach, keine Zeitlupe. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, Q = SP.MOMENT;
  let uhr = 0, letzte = -1e9, rest = 0, weit = 0, ab = 1, seit = 9;   // echte Zeit dieses Flugs · letzter großer Moment · Restzeit der Zeitlupe · Ausschlag, Abklingzeit und Alter des Wackelns
  sys.zeitK = 1;

  const stand = function () { return weit * Math.exp(-seit / ab); };
  function wackeln(a, tau) { if (a <= stand()) return; weit = a; ab = tau; seit = 0; }   // schaukelt sich nicht auf: Es gilt der stärkere Ausschlag
  const teil = function (l, k) { return l[0] + (l[1] - l[0]) * Math.max(0, Math.min(1, k)); };

  sys.moment = function (s, id) {
    const S = G.S; if (!S || S.over || sys.auto()) return;
    const z = id && SP.WIRKUNG.angriffe[id], hart = s >= Q.hart || !!z;
    if (s < Q.leicht && !z) return;
    if (hart) wackeln(teil(Q.weit.hart, (s - Q.hart) / (Q.voll - Q.hart)), Q.ruhig.hart); else wackeln(teil(Q.weit.leicht, (s - Q.leicht) / (Q.hart - Q.leicht)), Q.ruhig.leicht);
    if (!hart) return;
    const gross = !(S.p.aus > 0) && (z && z.gross || S.stufe > 1 && s >= Q.gross.ab) && uhr - letzte >= Q.gross.alle && !(S.boss && (S.momente || 0) >= Q.gross.jeBoss);
    if (gross) {
      letzte = uhr; if (S.boss) S.momente = (S.momente || 0) + 1;
      if (sys.shakeK() === 1) rest = Q.lupe.dauer;
    }
    SP.audio.schock(gross, z && z.art === 'stun' ? z.sek : 0);
  };
  /* Beendet Zeitlupe und dumpfen Ton: Tod, Etappenende, Bosstod, Neustart */
  sys.momentAus = function () { if (rest > 0) rest = 0; SP.audio.klar(); };
  sys.beben = function () {
    const a = stand() * sys.shakeK(); if (a < 0.15) return [0, 0];
    return [a * Math.sin(seit * 88), a * 0.8 * Math.cos(seit * 71)];
  };
  sys.momentStand = function () { return { rest: rest, weit: stand(), k: sys.zeitK, seit: uhr - letzte }; };

  const alt = { frameDt: FX.frameDt, clear: FX.clear, reset: FX.reset, zeitlupe: FX.zeitlupe };
  function weg() { rest = weit = 0; seit = 9; sys.zeitK = 1; }
  FX.clear = function () { weg(); alt.clear(); };
  FX.reset = function (s, b, h) { weg(); uhr = 0; letzte = -1e9; alt.reset(s, b, h); };
  FX.zeitlupe = function () { rest = 0; alt.zeitlupe(); };
  FX.frameDt = function (dt) {
    let k = 1; uhr += dt; seit += dt;
    if (rest > 0) { rest = Math.max(0, rest - dt); const L = Q.lupe, u = Math.min(1, rest / (L.dauer - L.halt)); k = 1 - (1 - L.tief) * u * u * (3 - 2 * u); }
    sys.zeitK = k; return alt.frameDt(dt * k);
  };
})();
