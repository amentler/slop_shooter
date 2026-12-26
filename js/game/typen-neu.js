/* Verhalten der Gegner mit Charakter (Werte: js/data/typen-neu.js, Bild: js/gfx/typen-neu.js).
     Puffer   bläst sich nach dem erlittenen Schaden auf (e.luft), lässt die Luft wieder ab und zerplatzt in einen Stachelring, der alle trifft */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, TAU = Math.PI * 2;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  /* Darf der Gegner gerade etwas gegen das Schiff tun? */
  const darf = function (e) { const S = G.S; return !S.test && !S.over && !S.p.dead && !sys.blind(e) && !(S.endlos && sys.endlosDicht()); };

  /* ---------- Puffer ---------- */
  /* e.luft: k = Luft 0..1 (federt nach), soll = Ziel, ruhe = Sekunden seit dem letzten Schaden, zisch = lässt gerade Luft ab, wut = frisch getroffen 1..0 */
  G.AI.puffer = function (e, dt, d) {
    const Q = d.luft, L = e.luft || (e.luft = { z: e.z, r: e.r, R: e.R, hp: e.maxhp, soll: 0, k: 0, v: 0, ruhe: 9, zisch: false, wut: 0, stufe: 0 });
    const weg = (L.hp - e.hp) / e.maxhp; L.hp = e.hp;
    if (weg > 1e-5) {
      L.soll = Math.min(1, L.soll + weg * Q.je); L.ruhe = 0; L.wut = 1; L.zisch = false;
      const n = Math.floor(L.soll * 3.01); if (n > L.stufe) SP.audio.play('shotOrb', { vol: 0.9, k: 0.8 + 0.25 * n }); L.stufe = n;
    } else {
      L.ruhe += dt; L.wut = Math.max(0, L.wut - dt / 0.5);
      const z = L.ruhe > Q.halt && L.soll > 0; if (z && !L.zisch) SP.audio.play('seufzer', { vol: 0.8 }); L.zisch = z;
      if (z) { L.soll = Math.max(0, L.soll - dt / Q.ab); L.stufe = Math.floor(L.soll * 3.01); }
    }
    L.v += ((L.soll - L.k) * 260 - L.v * 15) * dt; L.k = Math.max(-0.05, L.k + L.v * dt);
    const g = 1 + (Q.voll - 1) * L.k; e.z = L.z * g; e.r = L.r * g; e.R = L.R * g;
    /* gemütlich abwärts; die abgelassene Luft treibt ihn im Zickzack zurück */
    e.x += Math.cos(e.t * 1.3 + e.x0) * 26 * dt; e.y += d.speed * (1 - Q.zaeh * cap(L.k, 0, 1)) * dt;
    if (L.zisch) { e.x += Math.sin(e.t * 11) * Q.duese * dt; e.y -= Q.duese * dt; }
    e.x = cap(e.x, e.r + 4, W - e.r - 4);
  };
  /* Zerplatzt: je praller, desto mehr Stacheln, gleichmäßig verteilt und so langsam, dass zwischen ihnen immer Platz bleibt. Senkrecht unter ihm liegt eine Lücke. */
  function stacheln(e) {
    const S = G.S, q = e.def.stacheln, L = e.luft; if (S.test || S.over || S.p.dead || e.y < -10 || e.y > V.H || (S.endlos && sys.endlosDicht())) return;
    const n = Math.round(q.von + (q.bis - q.von) * cap(L ? L.k : 0, 0, 1));
    for (let i = 0; i < n; i++) { const a = Math.PI / 2 + (i + 0.5) / n * TAU, b = sys.eShot(e.x + Math.cos(a) * e.r * 0.7, e.y + Math.sin(a) * e.r * 0.7, a, q.speed, { dmg: q.dmg }); b.stachel = q.wucht * S.L.hpMul; b.wer = e.def.name; }
    FX.ring(e.x, e.y, e.r * 2.2, '#fff2d0', 0.25);
  }
  const rest = G.huelle('rest', function (e) { if (e.def.rest === 'puffer') stacheln(e); else rest(e); });
  /* Stacheln treffen auch andere Gegner. Eine Mine zünden sie; jeder Stachel steckt nur einmal. */
  const flug = G.huelle('updateEnemyShots', function (dt) {
    flug(dt); const S = G.S;
    for (const b of S.eb) if (b.stachel && !b.dead) for (const e of S.enemies) {
      if (e.dead || e.boss || e.zu || e.def.solid || !sys.near(e, b.x, b.y, b.r)) continue;
      b.dead = true; if (e.def.ai === 'mine') e.t = Math.max(e.t, e.def.fuse); else sys.damage(e, b.stachel, false);
      break;
    }
  });
})();
