/* Selbsttest der Gegnerstrahlen (?selftest=1): Zu jedem gefährlichen Strahl gehört genau eine Ankündigung an derselben Stelle,
   und ein Bossangriff ist ein Strahl aus dem Boss oder ein Fächer aus einer Mündung – nie ein zweiter von anderswo.
   SP.strahlProbe schreibt einen Kampf mit und dient auch der Gegnerschau (tools/gegner, m=strahl). */
(function () {
  'use strict';
  const SP = window.SP;
  /* Schreibt sec Sekunden mit. make(D) stellt die Gegner auf, each(k) läuft vor jedem Schritt. Je Strahl der Art 'beam' eine Zeile:
     g Angriff (im selben Schritt entstanden) · t Beginn der Ankündigung, end letztes Bild · ph Bossphase · from Abstand der Mündung vom Träger ·
     x, y, a Lage · tele Sekunden angekündigt · hot Sekunden gefährlich · start Versatz im ersten gefährlichen Bild gegen das
     letzte der Ankündigung · move, turn größte Abweichung davon, solange er gefährlich ist · trail Spuren der Railgun an dieser Stelle. alien = Spuren ohne Strahl,
     ende = Zeit des letzten Bilds: Eine Ansage, die dort noch läuft, hatte ihren Strahl noch vor sich. */
  function watch(idx, seed, hz, sec, make, each) {
    const G = SP.game, keep = SP.rng, dt = 1 / hz, rows = [], seen = new Map(), trails = new Set(); let n = seed >>> 0, alien = 0;
    SP.rng = function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
    G.start(idx);
    const D = G.dev(), S = D.S; S.queue.length = 0; S.qi = 0; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true;
    make(D);
    for (let k = 0; k < sec * hz; k++) {
      S.p.inv = 1; S.p.tx = 200 + 150 * Math.sin(k * dt * 1.3 + seed); each(k * dt, S);
      D.update(dt);
      for (const b of S.ebeams) {
        if (b.style !== 'beam') continue;
        let r = seen.get(b);
        if (!r) { r = { g: k, t: S.t, ph: b.src.phase, src: b.src, from: Math.hypot(b.x - b.src.x, b.y - b.src.y), tele: 0, hot: 0, start: 0, move: 0, turn: 0, trail: 0, sweep: !!b.sweep, warn: b.warn, half: b.half, w: b.w.id }; seen.set(b, r); rows.push(r); }
        r.end = S.t;
        if (G.sys.beamHot(b)) {
          if (!r.hot) { r.at = S.t; r.start = Math.hypot(b.x - r.x, b.y - r.y); }
          r.hot += dt; r.move = Math.max(r.move, Math.hypot(b.x - r.x, b.y - r.y)); r.turn = Math.max(r.turn, Math.abs(G.sys.wrapA(b.a - r.a)));
        } else { r.tele += dt; r.x = b.x; r.y = b.y; r.a = b.a; }
      }
      (S.rails || []).forEach(function (q) {
        if (trails.has(q)) return; trails.add(q);
        const r = rows.find(function (r) { return r.at === q.t0 && !r.trail && Math.hypot(r.x - q.x, r.y - q.y) < 3 && Math.abs(r.a - q.a) < 0.02; });
        if (r) r.trail = 1; else alien++;
      });
    }
    const ende = S.t; G.stop(); SP.rng = keep; return { rows: rows, alien: alien, ende: ende };
  }
  /* Ganzer Bosskampf: 14 s je Phase, um seed versetzt; am Ende die letzte Zerstörungsstufe */
  SP.strahlProbe = function (id, seed, hz) {
    let e; const at = [1, 0.62, 0.45, 0.2], long = 14 + seed * 0.37;
    return watch(SP.missionen().findIndex(function (l) { return l.boss === id; }), seed, hz, 4 * long + 4, function () { SP.game.sys.spawnBoss(); e = SP.game.S.boss; },
      function (t) { e.hp = e.maxhp * at[Math.min(3, Math.floor(t / long))]; });
  };
  /* Ein normaler Gegner type mit der Strahlwaffe key: 20 s in Mission idx */
  SP.strahlTraeger = function (idx, type, key, seed, hz) {
    let e;
    return watch(idx, seed, hz, 20, function (D) { e = SP.game.sys.arm(D.spawnEnemy(type, 200, 120), key); }, function () { e.hp = e.maxhp; if (!e.def.solid) e.y = Math.min(e.y, 200); });
  };
  /* Alle [Mission, Gegner, Waffe] mit Strahlwaffe aus SP.ARMS.carry */
  SP.strahlKeys = function () {
    const L = [];
    SP.missionen().forEach(function (l, i) { if (l.konzept) return; const row = SP.ARMS.carry[(l.kampf || l.stufe) - 1]; Object.keys(row).forEach(function (type) { row[type].slice(1).forEach(function (key) { if (SP.game.sys.armKind(SP.buildWeapon(key)) === 'beam') L.push([i, type, key]); }); }); });
    return L;
  };
  /* Fehler einer Mitschrift. most(Zeile) = erlaubte Strahlen je Angriff, reach = größter Abstand der Mündung vom Träger,
     still = so weit darf sich ein gefährlicher Strahl bewegen, der nicht schwenkt. */
  function check(name, r, most, reach, still) {
    const bad = [], say = function (b, what) { bad.push(name + ' ' + b.w + ' bei ' + b.t.toFixed(1) + ' s: ' + what); };
    if (r.alien) bad.push(name + ': ' + r.alien + ' Spuren ohne Strahl');
    r.rows.forEach(function (b, i) {
      if (b.from > reach) say(b, 'kommt nicht aus dem Träger');
      if (b.hot && b.tele < 0.45) say(b, 'nicht angekündigt');
      if (!b.hot && b.end < r.ende && b.end - b.t > b.warn - 0.05) say(b, 'angekündigt, aber kein Strahl');
      if (b.hot && (b.start > 8 || (!b.sweep && (b.turn > 0.001 || b.move > still)))) say(b, 'nicht an der angekündigten Stelle (' + Math.max(b.start, b.move).toFixed(0) + ' px)');
      if (b.hot && b.trail !== (SP.buildWeapon(b.w + ':1').rail && !b.sweep ? 1 : 0)) say(b, b.trail + ' Spuren');
      const twin = r.rows.filter(function (o) { return o.g === b.g; });
      if (twin.length > most(b)) say(b, twin.length + ' Strahlen in einem Angriff');
      if (twin.some(function (o) { return Math.hypot(o.x - b.x, o.y - b.y) > 1; })) say(b, 'Strahlen aus zwei Mündungen');
      if (r.rows.some(function (o, j) { return j > i && o.g > b.g && o.t <= b.end; })) say(b, 'zwei Angriffe zugleich');
    });
    return bad;
  }
  (SP.selftests = SP.selftests || []).push(function (t) {
    let bad = [], n = 0; const count = {};
    SP.resetSave();
    Object.keys(SP.BOSSES).forEach(function (id) {
      for (let s = 1; s <= 3; s++) {
        const r = SP.strahlProbe(id, s, s === 3 ? 30 : 60);
        count[id] = (count[id] || 0) + r.rows.length;
        bad = bad.concat(check(id, r, function (b) { return (id === 'leviathan' && b.ph === 3) || (b.w === SP.ARMS.boss[id][0].split(':')[0] && (id === 'arachne' || id === 'narziss')) ? 3 : 1; }, 45, 6));   // Leviathan am Ende: Fächer aus einem Maul
      }
    });
    t.ok('S Bosse: je Angriff ein Strahl aus dem Boss (Leviathan am Ende ein Fächer aus dem Maul), jeder einzeln und an derselben Stelle angekündigt' + (bad.length ? ': ' + bad.length + ' – ' + bad.slice(0, 4).join(', ') : ''),
      !bad.length && count.erebos > 20 && count.leviathan > 5 && count.arachne > 5);
    bad = [];
    SP.strahlKeys().forEach(function (k, i) {   // Der Strahl hängt am Träger und wandert mit ihm, dreht sich aber nicht mehr
      const r = SP.strahlTraeger(k[0], k[1], k[2], i + 1, i % 2 ? 30 : 60), w = SP.buildWeapon(k[2]); n += r.rows.length;
      bad = bad.concat(check(k[1], r, function () { return Math.min(3, w.count); }, 40, 120));
    });
    t.ok('S Träger mit Strahlwaffe: jeder Strahl einzeln angekündigt, aus einer Mündung, höchstens eine Spur' + (bad.length ? ': ' + bad.length + ' – ' + bad.slice(0, 4).join(', ') : ''), !bad.length && n > 20);
    SP.resetSave();
  });
})();

