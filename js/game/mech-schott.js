/* Schließtor (MECHANIKEN.md 3.2, Werte: SP.MECH.schott). Kein Schaden am Tor; feste Teile halten Schüsse beider Seiten auf, Öffnung und Gasse lassen sie durch.
     Einmaltor  Gasse am Rand (immer offen), feste Wand, Öffnung. Ab streifen × Feldhöhe blinken Streifen, dann schiebt sich vom anderen Rand der Flügel zu.
     Takttor    Öffnung in der Mitte, zwei Flügel im festen Takt; der Takt ist so gelegt, dass das Tor auf Höhe des Startplatzes offen ankommt.
   Wer ein festes Teil berührt, zahlt einmal ram × dmgMul und rutscht hindurch: Das Tor schiebt nie, also sitzt auch niemand fest.
   b = { y, seite 1 (Gasse links) | -1 (rechts), takt, fl: Kante des Flügels bzw. halbe Öffnung, warnt: Streifen blinken, zu, frei: Schiff hat bezahlt, geld: Münzen dahinter } */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, V = SP.gfx.view, W = V.W, M = SP.MECH.schott, T = M.takt;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  function tor(S, w, y, seite) {
    const b = { kind: 'schott', w: w, y: y, h: M.h, seite: seite, takt: !!w.takt, fl: w.takt ? M.mitte / 2 : W, t0: 0, warnt: false, zu: false, frei: false, geld: M.muenzen, geldT: 0, ton: false };
    if (b.takt) { const an = (V.H - V.bot - 82 - 20 - y) / w.tempo; b.ph = -(an - T.vor); }   // offen ab T.vor Sekunden, bevor die Unterkante am Startplatz ist
    S.ter.push(b);
  }
  G.TER.schott = {
    start: function (d) {
      const w = sys.mechWerte(d), S = G.S, s = w.x !== undefined ? (w.x < 0.5 ? 1 : -1) : SP.rng() < 0.5 ? 1 : -1;
      for (let i = 0; i < w.tore; i++) tor(S, w, -20 - i * w.abstand, i % 2 ? -s : s);
    },
    step: function (b, dt) {
      const w = b.w; b.y += w.tempo * dt; if (b.geldT > 0) b.geldT -= dt; const warnte = b.warnt;
      if (b.takt) {
        b.ph += dt; const per = T.offen + T.fahrt * 2 + T.zu, u = ((b.ph % per) + per) % per;
        const o = u < T.offen ? 1 : u < T.offen + T.fahrt ? 1 - (u - T.offen) / T.fahrt : u < T.offen + T.fahrt + T.zu ? 0 : (u - T.offen - T.fahrt - T.zu) / T.fahrt;
        b.fl = o * M.mitte / 2; b.zu = o === 0; b.warnt = u < T.offen + T.fahrt && u > T.offen - M.vor;
      } else {
        if (b.y > V.H * M.streifen) b.t0 += dt;
        b.fl = W - (W - M.kante) * cap((b.t0 - M.vor) / w.fahrt, 0, 1); b.zu = b.fl <= M.kante; b.warnt = b.t0 > 0 && !b.zu;
        if (b.zu && b.geld) { b.geld = 0; b.geldT = 0.5; }   // zu spät: die Münzen sind weg
      }
      if (b.warnt && !warnte && b.y > 0) SP.audio.play('ansage', { d: M.vor, vol: 0.35 });
      muenzen(b);
      if (b.y > V.H + 60) b.dead = true;
    },
    hit: function (b, x, y, r) { return Math.abs(y - b.y) < b.h / 2 + r && fest(b, x, r); },
    push: function (b, p) {   // schiebt nicht: bezahlt wird einmal, danach ist dieses Tor für das Schiff durchlässig
      const S = G.S, r = 9 * SP.SIZE.ship;
      if (b.frei || p.dead || S.over || p.skill === 'phase' || Math.abs(p.y - b.y) >= b.h / 2 + r || !fest(b, p.x, r)) return false;
      b.frei = true; if (p.skill !== 'schild' && p.inv <= 0) sys.hurt(M.ram * S.L.dmgMul, { wer: 'Closing Gate', hit: { push: 0.4 } }, 0, 1);
      return false;
    }
  };
  /* Liegt x (mit Rand r) in einem festen Teil? */
  function fest(b, x, r) {
    if (b.takt) return Math.abs(x - W / 2) > b.fl - r;
    const u = b.seite > 0 ? x : W - x; return (u > M.gasse - r && u < M.kante + r) || u > b.fl - r;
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

  /* ---------- Simulations-Pilot: durch die Öffnung, solange sie beim Durchflug noch weit genug ist, sonst in die Gasse; vor dem Takttor warten ---------- */
  const kosten = sys.umfeldCost, ziel = sys.umfeldZiel;
  function wegX(b, y) {
    if (b.takt) return W / 2;
    const s = Math.max(0, (y - b.y) / (b.w.tempo + 60)), fl = b.t0 > 0 ? b.fl - s * (W - M.kante) / b.w.fahrt : b.fl, u = fl - M.kante > 90 ? (M.kante + fl) / 2 : M.gasse / 2;
    return b.seite > 0 ? u : W - u;
  }
  G.huelle('umfeldCost', function (x, y, wach) {
    let c = kosten(x, y, wach);
    for (const b of G.S.ter) if (b.kind === 'schott' && !b.frei && y > b.y - 24) {
      const nah = y - b.y < (wach ? 230 : 130), d = Math.abs(x - wegX(b, G.S.p.y)); c += d * (nah ? 0.5 : 0.06); if (nah && d > 24) c += 25;
      if (b.takt && (b.zu || b.warnt) && y - b.y < 80) c += 80 - (y - b.y);
    }
    return c;
  });
  G.huelle('umfeldZiel', function (b, p, probe) { if (b.kind !== 'schott') { ziel(b, p, probe); return; } probe(wegX(b, p.y), p.y); if (b.takt && b.zu) probe(W / 2, p.y + 60); });
})();
