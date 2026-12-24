/* Schilde der Gegner: ein eigener Vorrat (e.sch von e.schMax) vor dem Leben. Bild: js/gfx/schild.js, Waffenregeln: js/model/schild.js.
   Daten am Gegnertyp: def.schild = { teil, nach, rate, pause, farbe, r, bruch }
     teil  – Vorrat als Anteil des Lebens          nach  – Sekunden ohne Treffer, bis er nachlädt
     rate  – Anteil des Vorrats je Sekunde; 0 = lädt nie nach (nach und pause gelten dann nicht), zurück kommt er nur über schildAn
     pause – Sekunden nach dem Bruch ohne Schild   r     – Radius der Hülle      bruch – function (e), genau einmal beim Bruch
   sys.schildAn(e, o) legt den Schild an oder füllt ihn neu (o überschreibt einzelne Werte), sys.schildAus(e) nimmt ihn weg.
   e.schBruch = Spielzeit, bis zu der er nach einem Bruch leer bleibt. e.block (Bollwerk, Matriarchin) ist davon unabhängig. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, B = SP.SCHILD;
  sys.woher = null;   // Waffe, deren Treffer gerade verrechnet wird (combat.js, fronts.js)
  sys.wo = null;      // Ort des Treffers { x, y }, sonst zählt die Richtung zum Schiff

  sys.schildAn = function (e, o) {
    e.schD = Object.assign({}, B, e.schD || e.def.schild, o);
    e.schMax = e.sch = e.maxhp * e.schD.teil; e.schBruch = 0; e.schT = G.S.t; e.schAcc = 0; e.schAuf = G.S.t; e.schTreff = [];
  };
  sys.schildAus = function (e) { e.sch = e.schMax = 0; e.schBruch = 0; };
  function treffer(e, stark) {   // Stelle merken, an der die Hülle aufleuchtet
    const q = sys.wo || G.S.p, L = e.schTreff, a = Math.atan2(q.y - e.y, q.x - e.x), l = L[L.length - 1];
    if (l && G.S.t - l.t < 0.06) { l.a = a; return; }
    if (L.length > 4) L.shift();
    L.push({ a: a, t: G.S.t, s: stark });
  }
  function bruch(e) {
    const S = G.S, D = e.schD, r = sys.schildR(e);
    e.sch = 0; e.schBruch = D.rate > 0 ? S.t + D.pause : Infinity;
    FX.ring(e.x, e.y, r * 1.5, D.farbe, 0.4, { r0: r });
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, v = 60 + i * 37 % 90; FX.part(FX.SHARD, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, Math.cos(a) * v, Math.sin(a) * v, 0.45, { drag: 2, r0: 6, r1: 2, c: D.farbe, rot: a, vr: 7, sh: 3 }); }
    SP.audio.play('schildBruch');
    if (D.bruch) D.bruch(e);
  }
  /* Schild und Verwundbarkeit verrechnen den Schaden d; zurück kommt, was auf das Leben geht. Was beim Bruch übrig ist, verfällt. */
  sys.schildNimmt = function (e, d) {
    const S = G.S;
    e.schT = S.t;
    if (!(e.sch > 0)) return d;
    const A = SP.schildArt(sys.woher && sys.woher.tg);
    treffer(e, A.dring);
    if (A.dring) return d;
    const v = Math.min(e.sch, d * A.brech);
    e.sch -= v; if (S.ber) sys.mSchild(e, v); e.schAcc += v; e.schKraft = A.brech > 1; SP.audio.play('prallSchild');
    if (e.sch <= 1e-6) bruch(e);
    return 0;
  };
  /* Geschlossenes Bollwerk: nur Durchdringendes kommt an, zur Hälfte */
  sys.blockNimmt = function (e, d) {
    e.blockT = G.S.t + 0.15;
    return SP.schildArt(sys.woher && sys.woher.tg).dring ? d * B.block : 0;
  };
  sys.schildR = function (e) { return (e.schD && e.schD.r) || e.r * 1.18 + 7; };
  let zahlT = 0;
  sys.updateSchilde = function (dt) {
    const S = G.S, zahl = S.t < zahlT - 1 || S.t >= zahlT;
    if (zahl) zahlT = S.t + 0.22;
    for (const e of S.enemies) {
      if (e.dead) continue;
      if (e.schMax === undefined) { if (e.def.schild) sys.schildAn(e); else continue; }
      if (!e.schMax) continue;
      if (zahl && e.schAcc >= 0.5) { FX.text(e.x + 14, e.y - e.r - 12, String(Math.round(e.schAcc)), e.schD.farbe, !!e.schKraft); e.schAcc = 0; }
      const D = e.schD;
      if (D.rate > 0 && e.sch < e.schMax && S.t >= e.schBruch && S.t - e.schT >= D.nach) {
        if (e.sch <= 0) { e.schAuf = S.t; e.schTreff.length = 0; }
        e.sch = Math.min(e.schMax, e.sch + e.schMax * D.rate * dt);
      }
    }
  };
  /* Eigener Schild gegen gegnerische Strahlen: { huelle: Anteil am Schild vorbei, schild: Faktor am Schild } */
  const EIGEN = { huelle: 0, schild: 1 };
  sys.eigenSchild = function (src) {
    EIGEN.huelle = src && src.rail ? B.huelle : 0;
    EIGEN.schild = src && src.style && !src.rail && (!src.w || SP.schildArt(src.w.tg).brech === B.brech) ? B.laser : 1;
    if (EIGEN.huelle && G.S.p.shield > 0) FX.text(G.S.p.x, G.S.p.y - 30, 'Schild durchschlagen', '#ff9ad0', false);
    return EIGEN;
  };
})();
