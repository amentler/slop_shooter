/* Treibstofftanks (Werte: SP.MECH.tank): treiben durchs Feld, jeder Treffer und jede Berührung zündet die Lunte. Nach lunte Sekunden fliegt der Tank in die Luft:
   (Scharf ist er erst ab scharf × Feldhöhe: Sonst zündete ihn jede Dauerfeuerwaffe schon am Rand, wo er niemanden trifft. Eine Kette zündet ihn auch vorher.)
   Gegner im gezeichneten Kreis nehmen schaden × hpMul, Mauerplatten zerbrechen, andere Tanks zünden (Kettenreaktion, höchstens kette Tanks je Auslösung).
   Das Schiff zahlt eigen × dmgMul, wenn seine Mitte im Kreis steht, und das höchstens einmal je Aufstellung.
   Die Tanks sind Gegner (Typ tank), damit jede Waffenform sie trifft. Der Körper in S.ter stellt und bewegt sie, zählt die Lunten und merkt sich die Explosionen:
   b = { liste: noch ausstehende [Zeit, x], l: Tanks, knall: [{ x, y, t, e }], traf: das Schiff hat bezahlt }; am Tank: lunte = Rest in s, kette = { n }, wucht = { schaden, eigen } statt der
   üblichen Werte, seitwaerts = seitliche Fahrt (nicht vx, das hat jeder Gegner), los = blinkt, weil er gleich fällt (alle drei nur Goliaths Fässer, js/game/boss-zugabe.js) */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, M = SP.MECH.tank;

  G.TER.tank = {
    start: function (d) {
      const w = sys.mechWerte(d), S = G.S, um = w.x === undefined && SP.rng() < 0.5, mitte = w.liste.reduce(function (n, q) { return n + q[1]; }, 0) / w.liste.length;
      const x = function (f) { f = w.x !== undefined ? f + w.x - mitte : um ? 1 - f : f; return Math.max(26, Math.min(W - 26, f * W)); };
      S.ter.push({ kind: 'tank', w: w, t: 0, liste: w.liste.map(function (q) { return [q[0], x(q[1])]; }), l: [], knall: [], traf: false });
    },
    step: function (b, dt) {
      b.t += dt;
      while (b.liste.length && b.liste[0][0] <= b.t) { const e = sys.spawnEnemy('tank', b.liste.shift()[1], -20); e.z = 1; e.r = e.R = 0; e.zu = true; e.host = b; e.lunte = 0; b.l.push(e); }   // zu: noch nicht scharf, Schüsse fliegen vorbei
      for (const q of b.knall) q.t += dt;
      if (b.knall.length && b.knall[0].t > M.nachbild) b.knall.shift();
      for (const e of b.l) {   // eigene Uhr: Kälte hält weder Fahrt noch Lunte auf
        if (e.dead) continue; if (e.seitwaerts) e.x = Math.max(26, Math.min(W - 26, e.x + e.seitwaerts * dt)); e.y += b.w.tempo * dt; e.mvy = b.w.tempo; if (e.zu && e.y >= V.H * M.scharf) { e.zu = false; e.r = e.R = e.def.r; }
        if (e.lunte > 0 && (e.lunte -= dt) <= 0) knallen(b, e); else if (e.y > V.H + 40) e.dead = e.gone = true;
      }
      if (!b.liste.length && !b.knall.length && b.l.every(function (e) { return e.dead; })) b.dead = true;
    }
  };
  G.AI.tank = function (e, dt) { if (!e.host) { e.y += 50 * dt; if (e.y > V.H + 40) e.dead = e.gone = true; } };

  function zuenden(e, kette) {
    if (e.dead || e.lunte > 0 || G.S.over) return;
    kette = kette || { n: 0 }; if (kette.n >= M.kette) return;
    kette.n++; e.kette = kette; e.lunte = M.lunte; SP.audio.play('ansage', { d: M.lunte, vol: 0.3 });
  }
  function knallen(b, e) {
    const S = G.S, p = S.p, x = e.x, y = e.y, R = M.radius, wucht = e.wucht || M; sys.kill(e); b.knall.push({ x: x, y: y, t: 0, e: e });
    FX.boom(x, y, '#ff8a3d', 3, 18, { fire: true }); FX.ring(x, y, R, '#ffd08a', 0.4, { lw: 4 }); SP.audio.play('boomBig', { vol: 0.7 }); S.shake = Math.max(S.shake, 8);
    if (S.over) return;
    sys.woher = M.name;   // Urheber für Schild und Flugbericht
    for (const o of S.enemies.slice()) {
      if (o.dead || o.y < -o.r || !sys.near(o, x, y, R)) continue;
      if (o.type === 'tank') zuenden(o, e.kette); else sys.damage(o, o.type === 'platte' ? o.maxhp * 10 : wucht.schaden * S.L.hpMul, false);
    }
    sys.woher = null;
    const dx = p.x - x, dy = p.y - y;
    if (!b.traf && !p.dead && !S.over && p.inv <= 0 && p.skill !== 'phase' && p.skill !== 'schild' && dx * dx + dy * dy < R * R) { b.traf = true; sys.hurt(wucht.eigen * S.L.dmgMul, { wer: M.name, hit: { push: 0.5 } }, dx, dy); }
  }
  /* Ohne Körper (Prüfungen, die jeden Gegner einzeln stellen) ist ein Tank ein gewöhnlicher Gegner */
  SP.ENEMIES.tank.treffer = function (e, d) { if (!e.host) return d; if (d > 0 && e.y > -e.r) zuenden(e); return 0; };
  SP.ENEMIES.tank.nah = function (e) { const p = G.S.p; if (e.host && !e.zu && !p.dead && p.skill !== 'phase' && sys.near(e, p.x, p.y, 9 * SP.SIZE.ship)) zuenden(e); };

  /* ---------- Simulations-Pilot: nicht anstoßen, aus dem Kreis eines blinkenden Tanks heraus ---------- */
  const kosten = sys.umfeldCost, ziel = sys.umfeldZiel;
  G.huelle('umfeldCost', function (x, y, wach) {
    let c = kosten(x, y, wach);
    for (const b of G.S.ter) if (b.kind === 'tank') for (const e of b.l) {
      if (e.dead) continue; const dx = x - e.x, dy = y - e.y - 20, d = Math.sqrt(dx * dx + dy * dy), r = e.lunte > 0 ? M.radius + 12 : 44; if (d < r) c += 30 + (r - d) * 0.6;
    }
    return c;
  });
  G.huelle('umfeldZiel', function (b, p, probe) { if (b.kind !== 'tank') { ziel(b, p, probe); return; } for (const e of b.l) if (!e.dead && e.lunte > 0) { probe(e.x - M.radius - 20, p.y); probe(e.x + M.radius + 20, p.y); } });
})();
