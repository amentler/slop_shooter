/* Mauer (MECHANIKEN.md 3.1, Werte: SP.MECH.mauer): fünf Platten senken sich über die ganze Breite. Eine hat Risse und bricht schnell; sonst zerbröckelt sie
   von selbst, bevor die Mauer das Schiff erreicht. Jede Platte zerbricht auch beim Rammen, das kostet je Mauer höchstens einmal ram × dmgMul.
   Mit offen: [Spalten] fehlen dort Platten; dann hat keine Risse, und man umfliegt die Mauer durch die Öffnung (Schlafende Riesen).
   Die Platten sind Gegner (Typ platte), damit jede Waffenform sie trifft. Der Körper in S.ter bewegt sie und hält die Schüsse der Gegner auf. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, M = SP.MECH.mauer, BREIT = W / M.n;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const steht = function (e) { return e && !e.dead; };

  function platte(b, i) {
    const S = G.S, art = i === b.riss ? 'riss' : i === b.kiste ? 'kiste' : 'dick', e = sys.spawnEnemy('platte', (i + 0.5) * BREIT, b.y);
    e.def = Object.assign({}, e.def, { credits: M.geld[art], rest: art === 'kiste' ? 'kiste' : null }); e.host = b; e.platte = art; if (b.w.look) e.look = 'platte_' + b.w.look; e.nr = i;
    e.hp = e.maxhp = (art === 'riss' ? b.w.riss : b.w.dick) * S.L.hpMul; e.z = 1; e.r = e.R = 15; e.mvx = 0; e.mvy = b.w.tempo; sys.setHits(e, [[-26, 0, 14], [0, 0, 14], [26, 0, 14]]);
    return e;
  }
  G.TER.mauer = {
    start: function (d) {
      const w = sys.mechWerte(d), S = G.S; S.banner.life = Math.max(S.banner.life, M.warn);
      for (let i = 0; i < w.mauern; i++) S.ter.push({ kind: 'mauer', w: w, t: 0, warn: M.warn, nr: i, y: -20 - i * w.abstand, pl: null, riss: -1, kiste: -1, gerammt: false });
      SP.audio.play('bossWarn', { vol: 0.4 });
    },
    step: function (b, dt) {
      const S = G.S, w = b.w; b.t += dt;
      if (b.t < b.warn) return;
      b.y += w.tempo * dt;
      if (!b.pl) {
        if (b.y < -20) return;
        const sp = cap(Math.floor(S.p.x / BREIT), 0, M.n - 1);   // Rissplatte: höchstens eine neben der Spalte des Schiffs
        if (!w.offen) b.riss = w.x !== undefined ? cap(Math.floor(w.x * M.n), 0, M.n - 1) : cap(sp + Math.floor(SP.rng() * 3) - 1, 0, M.n - 1);
        if (!w.offen) b.kiste = (b.riss + 2 + Math.floor(SP.rng() * 2)) % M.n;   // nie direkt daneben
        b.pl = []; for (let i = 0; i < M.n; i++) b.pl.push(w.offen && w.offen.indexOf(i) >= 0 ? null : platte(b, i));
        if (w.geschuetz && b.nr === w.mauern - 1) {
          let i = (b.riss + (b.riss < M.n / 2 ? 1 : -1) + M.n) % M.n; if (i === b.kiste) i = (b.riss + (b.riss < M.n / 2 ? -1 : 1) + M.n) % M.n;
          const g = sys.addGun(b.pl[i], 0, 9); g.def = Object.assign({}, g.def, { nah: nah, mech: true });   // rammt nicht selbst: Es zählt die Platte, auf der es sitzt
        }
      }
      const r = b.pl[b.riss], H = V.H, von = M.zerfall[0] * H, bis = Math.min(M.zerfall[1] * H, H - V.bot - 82 - 45);   // spätestens knapp über dem Startplatz des Schiffs ist der Weg frei
      if (steht(r) && b.y > von) {
        r.hp -= r.maxhp * w.tempo * dt / Math.max(60, bis - von);
        if (r.hp <= 0 || b.y >= bis) { r.dead = r.gone = true; b.zerfallen = true; FX.boom(r.x, r.y, '#c08a62', 1, 12, { rock: true, quiet: true }); SP.audio.play('boom', { vol: 0.5, k: 0.7 }); }
      }
      if (b.y > H + 60) b.dead = true;
    }
  };
  G.AI.platte = function (e, dt) { if (e.host) { e.x = (e.nr + 0.5) * BREIT; e.y = e.host.y; } else e.y += 50 * dt; if (e.y > V.H + 50) e.dead = e.gone = true; };

  /* Berührung (def.nah, Aufruf aus updateEnemies): die Platte zerbricht; bezahlt wird je Mauer nur einmal */
  function nah(e) {
    const S = G.S, p = S.p; if (e.dead || p.dead || S.over || p.skill === 'phase' || !sys.near(e, p.x, p.y, 9 * SP.SIZE.ship)) return;
    const q = e.type === 'platte' ? e : e.host; if (!q || q.dead) return;
    const b = q.host;
    if (p.skill !== 'schild' && !(b && b.gerammt) && p.inv <= 0) { sys.hurt(M.ram * S.L.dmgMul * (S.L.wand || 1), { wer: 'Wall', hit: { push: 0.4 } }, 0, 1); if (b) b.gerammt = true; }
    sys.kill(q);
    if (e !== q) e.dead = e.gone = true;
  }
  SP.ENEMIES.platte.nah = nah;
  const rest = sys.rest;
  sys.rest = function (e) { if (e.def.rest === 'kiste') { if (e.y > 0 && !G.S.over) sys.dropSmall(e.x, Math.max(20, e.y)); } else rest(e); };

  /* ---------- Schüsse der Gegner enden an stehenden Platten ---------- */
  sys.anPlatte = function (x, y) {
    for (const b of G.S.ter) if (b.pl && Math.abs(y - b.y) < M.h / 2 && steht(b.pl[cap(Math.floor(x / BREIT), 0, M.n - 1)])) return true;
    return false;
  };
  const strahlen = sys.updateBeams, ray = sys.terrainRay; let gegner = false;
  sys.updateBeams = function (dt) { gegner = true; strahlen(dt); gegner = false; };
  sys.terrainRay = function (x, y, dx, dy, max) {
    const l = ray(x, y, dx, dy, max); if (!gegner || !G.S.ter.some(function (b) { return b.pl; })) return l;
    for (let d = 24; d < l; d += 8) if (sys.anPlatte(x + dx * d, y + dy * d)) return d;   // ab 24: frei von der eigenen Platte
    return l;
  };

  /* ---------- Simulations-Pilot: unter die Bresche oder die Rissplatte ---------- */
  const kosten = sys.umfeldCost, ziel = sys.umfeldZiel;
  function lueckeX(b, x) {   // Mitte der nächsten offenen Spalte, sonst der Rissplatte
    let best = null; for (let i = 0; i < M.n; i++) if (!steht(b.pl[i])) { const m = (i + 0.5) * BREIT; if (best === null || Math.abs(m - x) < Math.abs(best - x)) best = m; }
    return best === null ? (b.riss + 0.5) * BREIT : best;
  }
  G.huelle('umfeldCost', function (x, y, wach) {
    let c = kosten(x, y, wach);
    for (const b of G.S.ter) if (b.pl && y > b.y - 30) { const nah = y - b.y < (wach ? 230 : 130), d = Math.abs(x - lueckeX(b, G.S.p.x)); c += d * (nah ? 0.5 : 0.06); if (nah && d > 26) c += 25; }
    return c;
  });
  G.huelle('umfeldZiel', function (b, p, probe) { if (b.pl) probe(lueckeX(b, p.x), p.y); else ziel(b, p, probe); });
})();
