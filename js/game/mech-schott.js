/* Schließtor (MECHANIKEN.md 3.2, Werte: SP.MECH.schott). Kein Schaden durch Schüsse; feste Teile halten sie von beiden Seiten auf, Öffnung und Gasse lassen sie durch.
     Einmaltor  feste Wand, daneben die Öffnung. Ab streifen × Feldhöhe blinken Streifen, dann schiebt sich vom Rand der Flügel zu. Ist es zu, ist es zu: Man muss vorher hindurch.
                Es ist immer geschlossen, bevor es den Startplatz des Schiffs erreicht. Wer dagegenfliegt, zahlt wie bei einem Zusammenstoß (SP.RAMM, Klasse stoss) und prallt ab, das Tor zerbricht.
                Mit gasse: 1 bleibt am anderen Rand eine Gasse offen; dann gilt die mildere Regel des Takttors.
     Takttor    Öffnung in der Mitte, zwei Flügel im festen Takt; der Takt ist so gelegt, dass das Tor auf Höhe des Startplatzes offen ankommt.
                Wer ein festes Teil berührt, zahlt einmal ram × dmgMul und rutscht hindurch.
   Kein Tor schiebt das Schiff, also sitzt niemand fest. Gegner kommen nur durch die Öffnung: js/game/mech-schott-gegner.js.
   b = { y, seite 1 (Wand links) | -1 (rechts), takt, gasse: Breite oder 0, fahrt, fl: Kante des Flügels bzw. halbe Öffnung, warnt: Streifen blinken, zu, frei: Schiff hat bezahlt,
         bruch: Sekunden seit dem Aufprall, geld: Münzen dahinter } */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, M = SP.MECH.schott, T = M.takt;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  function tor(S, w, y, seite) {
    const b = { kind: 'schott', w: w, y: y, h: M.h, seite: seite, takt: !!w.takt, gasse: w.gasse && !w.takt ? M.gasse : 0, fahrt: w.fahrt, bruch: 0, fl: w.takt ? M.mitte / 2 : W, t0: 0, warnt: false, zu: false, frei: false, geld: M.muenzen, geldT: 0, ton: false };
    if (b.takt) { const an = (V.H - V.bot - 82 - 20 - y) / w.tempo; b.ph = -(an - T.vor); }   // offen ab T.vor Sekunden, bevor die Unterkante am Startplatz ist
    else if (!b.gasse) b.fahrt = Math.min(w.fahrt, (V.H - V.bot - 82 - 24 - V.H * M.streifen) / w.tempo - M.vor - 0.2);   // zu, bevor es den Startplatz erreicht, auch auf niedrigen Feldern
    S.ter.push(b);
  }
  /* Stellung nach u Sekunden des Takts: 1 offen, 0 zu */
  const stellung = function (ph) {
    const per = T.offen + T.fahrt * 2 + T.zu, u = ((ph % per) + per) % per;
    return u < T.offen ? 1 : u < T.offen + T.fahrt ? 1 - (u - T.offen) / T.fahrt : u < T.offen + T.fahrt + T.zu ? 0 : (u - T.offen - T.fahrt - T.zu) / T.fahrt;
  };
  const fluegel = function (b, t0) { return W - (W - M.kante) * cap((t0 - M.vor) / b.fahrt, 0, 1); };
  G.TER.schott = {
    start: function (d) {
      const w = sys.mechWerte(d), S = G.S, s = w.x !== undefined ? (w.x < 0.5 ? 1 : -1) : SP.rng() < 0.5 ? 1 : -1;
      if (!w.gasse && !w.takt && S.banner) S.banner.zwei = M.hinweis;
      for (let i = 0; i < w.tore; i++) tor(S, w, -20 - i * w.abstand, i % 2 ? -s : s);
    },
    step: function (b, dt) {
      if (b.bruch) { b.bruch += dt; b.y += b.w.tempo * dt; if (b.bruch > M.bruch) b.dead = true; return; }
      const w = b.w; b.y += w.tempo * dt; if (b.geldT > 0) b.geldT -= dt; const warnte = b.warnt;
      if (b.takt) {
        b.ph += dt; const per = T.offen + T.fahrt * 2 + T.zu, u = ((b.ph % per) + per) % per;
        const o = stellung(b.ph);
        b.fl = o * M.mitte / 2; b.zu = o === 0; b.warnt = u < T.offen + T.fahrt && u > T.offen - M.vor;
      } else {
        if (b.y > V.H * M.streifen) b.t0 += dt;
        b.fl = fluegel(b, b.t0); b.zu = b.fl <= M.kante; b.warnt = b.t0 > 0 && !b.zu;
        if (b.zu && b.geld) { b.geld = 0; b.geldT = 0.5; }   // zu spät: die Münzen sind weg
      }
      if (b.warnt && !warnte && b.y > 0) SP.audio.play('ansage', { d: M.vor, vol: 0.35 });
      muenzen(b);
      if (b.y > V.H + 60) b.dead = true;
    },
    hit: function (b, x, y, r) { return !b.bruch && Math.abs(y - b.y) < b.h / 2 + r && fest(b, x, r); },
    push: function (b, p) {   // schiebt nicht: bezahlt wird einmal, danach ist dieses Tor für das Schiff durchlässig oder zerbrochen
      const S = G.S, r = 9 * SP.SIZE.ship;
      if (b.frei || p.dead || S.over || p.skill === 'phase' || Math.abs(p.y - b.y) >= b.h / 2 + r || !fest(b, p.x, r)) return false;
      if (!b.takt && !b.gasse) { aufprall(b, p); return false; }
      b.frei = true; if (p.skill !== 'schild' && p.inv <= 0) sys.hurt(M.ram * S.L.dmgMul, { wer: 'Closing Gate', hit: { push: 0.4 } }, 0, 1);
      return false;
    }
  };
  /* Gegen das Tor geflogen: Preis eines Zusammenstoßes, das Schiff prallt zurück, das Tor zerbricht und gibt den Weg frei. Schild und Schutzzeit wie bei jedem Zusammenstoß. */
  function aufprall(b, p) {
    const S = G.S, A = SP.RAMM.abprall, oben = p.y < b.y; b.frei = true; b.bruch = 1e-6; b.geld = 0; b.bx = p.x;
    [-70, 0, 70].forEach(function (d) { FX.boom(cap(p.x + d, 12, W - 12), b.y, '#ffd23d', d ? 1 : 2, 16); }); SP.audio.play('boomBig'); S.shake = Math.max(S.shake, 8);
    if (p.skill === 'schild' || sys.rammSchutz(p)) return;
    if (!sys.rammSchaden({ def: { name: 'Closing Gate' } }, M.stoss)) return;
    sys.stossen(0, oben ? -1 : 1, A.weg, A.tau); p.fling = true; p.spinTo = 0; sys.werfen(A.zeit); p.softT = p.softMax = SP.IMPACT.soft; sys.stossGefuehl(1, p.x, b.y, 0, oben ? -1 : 1);
  }
  /* Freie Spanne [von, bis] für die Mitte eines Körpers mit Radius r, die zwischen t0 und t1 Sekunden durchgehend offen ist; null = zu */
  sys.schottOffen = function (b, r, t0, t1) {
    let fl = 1e9;
    if (b.takt) { for (let i = 0; i <= 6; i++) fl = Math.min(fl, stellung(b.ph + t0 + (t1 - t0) * i / 6) * M.mitte / 2); return fl > r ? [W / 2 - fl + r, W / 2 + fl - r] : null; }
    fl = fluegel(b, b.t0 > 0 ? b.t0 + t1 : t1 - (V.H * M.streifen - b.y) / b.w.tempo);
    if (fl - r >= M.kante + r) return b.seite > 0 ? [M.kante + r, fl - r] : [W - fl + r, W - M.kante - r];
    return b.gasse >= 2 * r ? (b.seite > 0 ? [r, b.gasse - r] : [W - b.gasse + r, W - r]) : null;
  };
  /* Liegt x (mit Rand r) in einem festen Teil? */
  function fest(b, x, r) {
    if (b.takt) return Math.abs(x - W / 2) > b.fl - r;
    const u = b.seite > 0 ? x : W - x; return (u > b.gasse - r && u < M.kante + r) || u > b.fl - r;
  }
  /* Die Münzreihe hängt am Tor und wird erst frei, wenn das Schiff durch die Öffnung kommt */
  function muenzen(b) {
    const S = G.S, p = S.p; if (!b.geld || b.y < 0 || p.dead || S.over || p.y > b.y + 14 || p.y < b.y - 90) return;
    const u = b.takt || b.seite > 0 ? p.x : W - p.x; if (b.takt ? Math.abs(p.x - W / 2) > M.mitte / 2 : u < M.kante) return;
    const v = Math.max(SP.COINS.round, Math.round(M.geld * S.L.creditMul / SP.COINS.round) * SP.COINS.round);
    for (let i = 0; i < b.geld; i++) S.coins.push({ x: sys.muenzX(b, i), y: Math.max(8, b.y - 34), vx: 0, vy: b.w.tempo, v: v, k: SP.coinKind(v), t: 0 });
    b.geld = 0;
  }
  sys.muenzX = function (b, i) { const f = i - (M.muenzen - 1) / 2; if (b.takt) return W / 2 + f * 22; const u = (M.kante + W) / 2 + f * 30; return b.seite > 0 ? u : W - u; };

  /* ---------- Simulations-Pilot: durch die Öffnung, solange sie beim Durchflug noch weit genug ist, sonst in die Gasse; ohne Gasse gleich nach vorn hindurch; vor dem Takttor warten ---------- */
  const kosten = sys.umfeldCost, ziel = sys.umfeldZiel;
  function wegX(b, y) {
    if (b.takt) return W / 2;
    const s = Math.max(0, (y - b.y) / (b.w.tempo + 60)), fl = b.t0 > 0 ? b.fl - s * (W - M.kante) / b.fahrt : b.fl, u = fl - M.kante > 90 || !b.gasse ? (M.kante + Math.max(fl, M.kante + 40)) / 2 : b.gasse / 2;
    return b.seite > 0 ? u : W - u;
  }
  G.huelle('umfeldCost', function (x, y, wach) {
    let c = kosten(x, y, wach);
    for (const b of G.S.ter) if (b.kind === 'schott' && !b.frei && y > b.y - 24) {
      if (!b.takt && !b.gasse) { if (b.y > -14) c += Math.abs(x - wegX(b, G.S.p.y)) * 0.25 + (y - b.y) * (b.t0 > 0 ? 0.2 : 0.06); continue; }   // je länger er wartet, desto enger
      const nah = y - b.y < (wach ? 230 : 130), d = Math.abs(x - wegX(b, G.S.p.y)); c += d * (nah ? 0.5 : 0.06); if (nah && d > 24) c += 25;
      if (b.takt && (b.zu || b.warnt) && y - b.y < 80) c += 80 - (y - b.y);
    }
    return c;
  });
  G.huelle('umfeldZiel', function (b, p, probe) { if (b.kind !== 'schott') { ziel(b, p, probe); return; } probe(wegX(b, p.y), p.y); if (!b.takt && !b.gasse && !b.frei && p.y > b.y - 24) { probe(wegX(b, p.y), p.y - 110); probe(wegX(b, p.y), b.y - 50); } if (b.takt && b.zu) probe(W / 2, p.y + 60); });
})();
