/* Selbsttest der Wucht (?selftest=1): Bosse schleudern das Schiff (js/game/impact.js), alles andere stößt gestuft.
   SP.hydraBiss dient auch der Gegnerschau (tools/gegner, m=wucht). */
(function () {
  'use strict';
  const SP = window.SP;
  function field(idx, seed, fn) {
    const G = SP.game, keep = SP.rng; let n = seed >>> 0;
    SP.rng = function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
    G.start(idx);
    const D = G.dev(), S = D.S; S.queue.length = 0; S.qi = 0; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true;
    const r = fn(D, S, G); G.stop(); SP.rng = keep; return r;
  }
  /* Hydra bis kurz vor dem Zustoßen; danach steht das Schiff mitten in der markierten Bahn. */
  SP.hydraBiss = function (D, seed) {
    const S = D.S, p = S.p, V = SP.gfx.view; SP.game.sys.spawnBoss(); const e = S.boss;
    p.x = p.tx = [200, 60, 340, 130][seed % 4]; p.y = p.ty = V.H * 0.55; p.vx = p.vy = 0;
    for (let i = 0; i < 3000; i++) {
      S.eb.length = 0; e.hp = e.maxhp; p.inv = 1; p.touchT = 1; D.update(1 / 60);
      const h = e.heads && e.heads.filter(function (h) { return h.st === 3 && h.t > SP.game.sys.ansage(e, 0.5) - 0.05; })[0];   // kurz vor dem Zustoßen
      if (h) { const Z = SP.SIZE.boss, d = 230; p.x = p.tx = Math.max(14, Math.min(V.W - 14, e.x + h.x * Z + Math.cos(h.a) * d)); p.y = p.ty = e.y + h.y * Z + Math.sin(h.a) * d; p.inv = 0; p.touchT = 0; return true; }
    }
    return false;
  };
  const inside = function (p) { const V = SP.gfx.view; return p.x >= 14 && p.x <= V.W - 14 && p.y >= 50 && p.y <= V.H - V.bot; };
  /* Ein Treffer von der Berührung bis zur vollen Steuerung; tx = Ziel des Fingers währenddessen */
  function flight(seed, hz) {
    return field(1, seed, function (D, S) {
      const p = S.p, r = { way: 0, out: 0, hits: 0, held: 0, jump: 0, back: false, log: '' }, dt = 1 / hz; if (!SP.hydraBiss(D, seed)) return r;
      const step = function () { S.eb.length = 0; S.enemies.length = 1; const l = p.hull + p.shield, x = p.x, y = p.y; p.sDelay = 9; D.update(dt); if (p.hull + p.shield < l - 0.01) r.hits++; if (!inside(p)) r.out++; return Math.hypot(p.x - x, p.y - y); };
      for (let i = 0; i < 2 * hz && !(p.flingT > 0); i++) step();
      const x0 = p.x, y0 = p.y;
      while (p.flingT > 0) { p.tx = 200; p.ty = 60; r.way += step(); r.held += dt; r.log += p.x.toFixed(3) + ',' + p.y.toFixed(3) + ' '; }
      r.net = Math.hypot(p.x - x0, p.y - y0);
      const left = p.touchT; let v = Math.hypot(p.kvx, p.kvy);
      for (let i = 0; i < 0.1 * hz; i++) { v = Math.max(v, Math.hypot(p.kvx, p.kvy)); r.jump = Math.max(r.jump, step() * hz - v); }   // Tempo beim Übernehmen, über den Rest des Stoßes hinaus
      for (let i = 0; i < (left - 0.15) * hz; i++) step();
      r.touch = r.hits; S.enemies.length = 0; S.boss = null; const goal = p.x < 200 ? p.x + 80 : p.x - 80; p.tx = goal; p.ty = p.y;
      for (let i = 0; i < 1.5 * hz; i++) { p.tx = goal; D.update(dt); }
      r.back = Math.abs(p.x - goal) < 3; r.left = left; return r;
    });
  }
  (SP.selftests = SP.selftests || []).push(function (t) {
    SP.resetSave(); const W = SP.gfx.view.W, I = SP.IMPACT, bad = [];
    for (let s = 1; s <= 8; s++) {
      const hz = s % 3 ? 60 : 30, r = flight(s, hz), a = [];
      if (!(r.way >= 0.4 * W)) a.push('Weg ' + r.way.toFixed(0)); if (r.out) a.push('außerhalb'); if (r.touch !== 1) a.push(r.touch + ' Treffer');
      if (!(r.held >= 0.35 && r.held <= 0.55)) a.push('Kontrollverlust ' + r.held.toFixed(2)); if (!(r.left >= 1.4 && r.left <= 1.7)) a.push('Schutz ' + r.left);
      if (!r.back) a.push('Steuerung kommt nicht zurück'); if (r.jump > 260) a.push('Sprung beim Übernehmen ' + r.jump.toFixed(0));
      if (s < 3 && flight(s, hz).log !== r.log) a.push('nicht wiederholbar');
      if (a.length) bad.push(s + ': ' + a.join(', '));
    }
    t.ok('W Hydrakopf schleudert das Schiff mindestens 40 % der Feldbreite, nie hinaus, ein Treffer, danach Schutz und weiche Steuerung, wiederholbar' + (bad.length ? ': ' + bad.join(' | ') : ''), !bad.length);

    /* Jeder Boss, 25 s lang fliegt das Schiff stur auf ihn zu: kein Durchflug, keine Dauerschleife, kein Festklemmen */
    bad.length = 0;
    SP.LEVELS.forEach(function (l, i) {
      if (!l.boss) return;
      const r = field(i, i + 1, function (D, S, G) {
        G.sys.spawnBoss(); const e = S.boss, p = S.p, dt = i % 2 ? 1 / 30 : 1 / 60, q = { n: 0, held: 0, deep: 0, most: 0, out: 0, near: 9, sec: 0, id: l.boss }; let was = 0, last = -9;
        for (let k = 0; k < 25 / dt; k++) {
          p.hull = S.st.hull; p.shield = S.maxShield; p.tx = e.x; p.ty = Math.max(60, e.y); e.hp = e.maxhp * (k * dt < 12 ? 0.95 : 0.2); S.eb.length = S.ebeams.length = 0; S.enemies.length = 1;
          D.update(dt); q.sec += dt;
          if (p.flingT > was) { q.n++; q.near = Math.min(q.near, S.t - last); last = S.t; } was = p.flingT;
          if (p.flingT > 0) q.held += dt; if (!inside(p)) q.out++;
          q.deep = e.hits.some(function (h) { return Math.hypot(p.x - e.x - h[0], p.y - e.y - h[1]) < h[2] * 0.4; }) ? q.deep + dt : 0; q.most = Math.max(q.most, q.deep);
        }
        return q;
      });
      if (r.n < 3 || r.near < 1.2 || r.held > r.sec * 0.42 || r.out || r.most > 0.3) bad.push(JSON.stringify(r));
    });
    t.ok('W Bosse: niemand fliegt hindurch, zwischen zwei Stößen liegt der Schutz, kein Festklemmen' + (bad.length ? ': ' + bad.join(' | ') : ''), !bad.length);

    /* Stufen: Rammen nach Größe, Geschosse nach Schwere; Dauerbeschuss nimmt die Steuerung nicht */
    const ram = function (type) { return field(0, 3, function (D, S) { const p = S.p, x = p.x, e = D.spawnEnemy(type, 100, 100); p.y = p.ty = 400; e.x = p.x - 12; e.y = 400; p.effT = 0; SP.game.sys.hurt(1, e); S.enemies.length = 0; for (let i = 0; i < 40; i++) D.update(1 / 60); return p.x - x; }); };
    const shot = function (hit) { return field(0, 3, function (D, S) { const p = S.p, x = p.x; SP.game.sys.hurt(1, { vx: 100, vy: 0, hit: hit }); for (let i = 0; i < 40; i++) D.update(1 / 60); return p.x - x; }); };
    const a = ram('drone'), b = ram('panzer'), c = shot(), d = shot({ push: 0.8 });
    const rain = field(0, 3, function (D, S) { const p = S.p; let held = 0, far = 0; for (let i = 0; i < 300; i++) { p.hull = S.st.hull; if (i % 6 === 0) SP.game.sys.hurt(1, { vx: 100, vy: 0 }); p.tx = 200; D.update(1 / 60); if (p.stunT > 0 || p.flingT > 0) held++; far = Math.max(far, Math.abs(p.x - 200)); } return { held: held, far: far }; });
    t.ok('W Ruck und Stoß gestuft: Drohne ' + a.toFixed(0) + ' < Panzer ' + b.toFixed(0) + ', Kugel ' + c.toFixed(0) + ' < schwere Kugel ' + d.toFixed(0) + '; Dauerbeschuss lässt die Steuerung', a > 15 && b > a * 1.6 && b > 60 && c > 4 && c < 14 && d > 30 && rain.held === 0 && rain.far < 25 && I.cap < 1);
    const s = SP.save, on = s.shake === true && s.vibe === true && SP.game.sys.shakeK() > 0;
    SP.act.setShake(false); SP.act.setVibe(false);
    t.ok('W Bildwackeln und Vibration lassen sich abschalten und stehen im Spielstand', on && SP.game.sys.shakeK() === 0 && s.vibe === false && JSON.parse(SP.exportSave()).shake === false && SP.importSave(SP.exportSave()) && SP.save.shake === false && SP.save.vibe === false);
    SP.resetSave();
  });
})();
