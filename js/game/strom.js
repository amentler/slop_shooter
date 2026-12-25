/* Energie im Flug: Verbrauch je Bild, Vorwarnung und Totalausfall (Werte: SP.AUSFALL in js/data/balance.js).
   Fällt der Speicher auf 0, ist das Schiff für kurze Zeit ganz aus: Waffen, Schild, Fähigkeit, Wingmen, Magnet und Antrieb (p.aus =
   Restzeit; Steuerung und Waffen sperrt sys.sperren wie bei jeder Betäubung, es gilt die längere Sperre). Danach fährt es mit einem Teil
   der Energie hoch, der Schild steht wieder, wo er war, und kurz trifft es nichts: Was beim Hochfahren schon am Schiff hängt, soll niemanden töten.
   Nur feuernde Waffen (samt der Kühlung ihrer Hitze) können den Speicher leeren, denn nur sie lassen sich abschalten: Unter der Reserve
   müssen alle übrigen Verbraucher mit dem auskommen, was der Generator übrig lässt. Fähigkeiten prüfen vorher mit sys.stromReicht. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, Q = SP.AUSFALL;

  sys.stromReicht = function (kosten) { const p = G.S.p; return !(p.aus > 0) && p.energy - kosten > 0; };
  sys.stromZahle = function (kosten) { const p = G.S.p; p.energy = Math.max(0, p.energy - kosten); };

  /* Verbrauch der Waffen je Sekunde. Eine geladene Superwaffe, die niemand auslöst, zieht nichts; ohne Gegner Sparbetrieb. */
  function waffen(S) {
    if (S.p.overheat || S.p.stunT > 0 || S.p.flingT > 0 || S.p.ramT > 0 || sys.wirkt('jam') || S.over) return 0;   // schweigende Waffen ziehen nichts
    let n = 0;
    for (const w of S.weapons) if (w.on && !(w.charge && w.ready && !(w.sogT > 0 || w.salvoN > 0 || w.burstT > 0))) n += w.draw + (w.co ? S.st.drawCo : 0);
    return S.enemies.length ? n : n * SP.ENERGY.idle;
  }
  /* antrieb, neben (Schild, Reparatur, Magnet) und kuehlung = Bedarf je Sekunde. Liefert den Anteil, mit dem Schild und Reparatur arbeiten. */
  sys.stromSchritt = function (dt, antrieb, neben, kuehlung) {
    const S = G.S, p = S.p, cap = S.st.energyCap, gen = S.st.energyGen, w = waffen(S), unten = Q.reserve * cap; let k = 1;
    if (p.energy <= unten) {
      antrieb = Math.min(antrieb, gen);
      const last = w > 0 ? w + kuehlung : 0, rest = Math.max(0, gen - antrieb - last); k = neben > 0 ? Math.min(1, rest / neben) : 1; neben *= k;
      if (!(w > 0)) kuehlung = Math.min(kuehlung, rest - neben);   // schweigen die Waffen, kühlt das Schiff mit dem Rest; die Hitze ihres Feuers zahlen sie selbst
    }
    let e = Math.min(cap, p.energy + (gen - antrieb - neben - kuehlung - w) * dt);
    const ruhe = !S.enemies.length || S.over || p.anlauf > 0 || p.starr > 0 || S.L.id === 'range';   // leeres Feld, Hochfahren, die Sekunde nach einer Betäubung (wirkung.js), Schießstand: hier fällt nichts aus
    if (ruhe) e = Math.max(e, Math.min(p.energy, unten));
    if (p.anlauf > 0) p.anlauf -= dt;
    p.energy = Math.max(0, e);
    if (e <= 0 && w > 0 && !ruhe) aus(S, p); else warnen(S, p, p.energy / cap);
    return k;
  };

  function aus(S, p) {
    p.aus = Q.dauer; sys.wirkAusfall(Q.dauer + Q.schutz); sys.sperren(Q.dauer); p.energy = 0; p.warn = 2; S.ausfaelle = (S.ausfaelle || 0) + 1;
    p.skill = null; p.skillT = 0; S.beams.length = 0;
    for (const w of S.weapons) { w.salvoN = w.burstT = w.sogT = 0; w.trig = false; }   // Begonnenes bricht ab
    SP.audio.play('powerDown'); FX.ring(p.x, p.y, 60, '#6b7a99', 0.4);
  }
  /* Ein Bild im Ausfall */
  sys.ausfallSchritt = function (dt) {
    const S = G.S, p = S.p;
    p.aus -= S.over ? p.aus : dt; S.beams.length = 0;
    if (p.aus > 0) return;
    p.aus = 0; p.anlauf = Q.anlauf; p.inv = Math.max(p.inv, Q.schutz); p.energy = Math.max(p.energy, Q.start * S.st.energyCap);   // was im Ausfall aufgesammelt wurde, bleibt
    p.warn = p.energy > Q.warnung * S.st.energyCap ? 0 : 1;
    if (!S.over) { S.stromTip = S.t + Q.tipp; SP.audio.play('powerUp'); FX.ring(p.x, p.y, 60, S.ship.color, 0.4); }
  };
  /* p.warn: 0 = genug, 1 = knapp, 2 = dringend; erst mit Abstand über der Schwelle wieder ruhig */
  function warnen(S, p, q) {
    const n = q <= Q.dringend ? 2 : q <= Q.warnung ? 1 : 0;
    if (n > p.warn) {
      p.warn = n; if (S.L.id === 'range') return;
      SP.audio.play(n > 1 ? 'energyEmpty' : 'powerLow');
      if (!S.stromTip) S.stromTip = S.t + Q.tipp;   // einmal je Flug, dazu nach jedem Ausfall
    } else if (p.warn > 1 && q > Q.dringend + Q.abstand) p.warn = 1;
    else if (p.warn === 1 && q > Q.warnung + Q.abstand) p.warn = 0;
  }
})();
