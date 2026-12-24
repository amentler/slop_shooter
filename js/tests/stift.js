/* Selbsttest des Zeichenstifts (?selftest=1): Jede Waffe, jeder Gegner, jeder Boss, jede Todesart, jedes Schiff und jede
   Fähigkeit wird einmal über einen Prüfstift gezeichnet. Er meldet alles, was im Flug über den langsamen Rückfall liefe
   (Verläufe, clip, Schatten …, js/gfx/stift-ersatz.js), mit Datei und Zeile. Abhilfe: ARCHITEKTUR.md 2.12.
   SP.stiftProbe(teil) liefert dasselbe in der Konsole; teil = gegner | waechter | bosse | waffen | schiffe. */
(function () {
  'use strict';
  const SP = window.SP;
  const SZENEN = {
    gegner: function (bild, lauf) {
      Object.keys(SP.ENEMIES).forEach(function (id) {
        [false, true].forEach(function (elite) {
          const D = leer(3), S = D.S;
          const e = D.spawnEnemy(id, 200, 200); SP.game.sys.armRoll(e, elite);
          e.fireT = 0.1; e.burnT = elite ? 5 : 0; e.burn = 1; e.hp = e.maxhp = 1e6;
          lauf(S, 50, 6);
          S.eb.length = 0; e.block = false; if (!e.dead) SP.game.sys.kill(e);
          lauf(S, 50, 6);
        });
      });
    },
    waechter: function (bild, lauf) {   // jede Etappe mit Wächter: Banner, Kampf, Ende samt Ausflug des Schiffs
      SP.LEVELS.forEach(function (l, i) {
        SP.stagesOf(l).forEach(function (s, st) {
          if (!s.guard) return;
          const D = leer(i, st), S = D.S; S.weapons = []; lauf(S, 12, 6);
          SP.game.sys.stageCheck(true);
          const e = S.guard; if (!e) { fehl.push('Wächter ' + s.guard.name + ' erscheint nicht'); return; }
          [1, 0.4].forEach(function (h) { e.hp = e.maxhp * h; lauf(S, 240, 12); });
          if (!e.dead) SP.game.sys.kill(e);
          lauf(S, 70, 7);
        });
      });
    },
    bosse: function (bild, lauf) {
      SP.LEVELS.forEach(function (l, i) {
        if (!l.boss) return;
        const D = leer(i, SP.stagesOf(l).length - 1), S = D.S; S.weapons = []; S.bossSpawned = false; S.t = 1e4;
        for (let k = 0; k < 600 && !S.boss; k++) D.update(1 / 60);
        const e = S.boss; if (!e) { fehl.push('Boss ' + (l.boss.type || l.boss) + ' erscheint nicht'); return; }
        [1, 0.6, 0.3].forEach(function (h) { e.hp = e.maxhp * h; lauf(S, 420, 12); });
        e.hp = 1; if (!e.dead) SP.game.sys.kill(e);
        lauf(S, 150, 6);
      });
    },
    waffen: function (bild, lauf) {
      const D = leer(3), S = D.S;
      Object.keys(SP.MODULES).forEach(function (id) {
        S.weapons = SP.loadout([id + ':3'], S.st, null, null, S.shipId, true); S.pb = []; S.beams = []; S.rails = []; S.enemies = []; S.eb = []; S.p.heat = 0; S.p.overheat = false;
        const e = D.spawnEnemy('drone', 200, S.p.y - 90); e.def = Object.assign(Object.create(e.def), { ai: '', speed: 0, fire: null }); e.hp = e.maxhp = 1e6;
        S.weapons.forEach(function (w) { w.fireT = 0; if (w.charge) { w.ready = true; w.trig = true; } });
        lauf(S, 6, 3);
      });
    },
    schiffe: function (bild, lauf) {
      const keep = SP.save.ship;
      Object.keys(SP.SHIPS).forEach(function (id) {
        if (!SP.save.ships[id]) SP.newShip(id);
        SP.save.ship = id; const D = leer(0), S = D.S; S.enemies = []; D.spawnEnemy('drone', 150, 200); S.wings = []; S.p.cd = 0; S.p.reflectT = 1;
        Object.keys(SP.PICKUPS).forEach(function (k, i) { S.pickups.push({ type: k, x: 20 + 30 * i, y: 100, vx: 0, vy: 0, t: 0 }); S.up[k] = 1; });
        SP.game.skill(); lauf(S, 24, 4); if (SP.game.sys.impact) lauf(S, 8, 4);
      });
      SP.save.ship = keep;
    }
  };
  const fehl = [];
  function leer(level, st) {   // Flug ohne Wellen, unverwundbar
    SP.game.start(level, st); const D = SP.game.dev(), S = D.S;
    S.queue.length = 0; S.qi = 0; S.terQ = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; return D;
  }
  SP.stiftProbe = function (teil) {
    const G = SP.game, L = SP.gfx.leucht, P = L.probe(), rng = SP.rng; let n = 7, bilder = 0;
    SP.rng = function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
    const bild = function () { L.pruefstift = P.stift; try { SP.gfx.render(); bilder++; } finally { L.pruefstift = null; } };
    const lauf = function (S, m, je) { const u = G.dev().update; for (let i = 0; i < m && !S.ended; i++) { S.p.inv = 1; S.p.hull = 1e6; S.over = null; u(1 / 60); if (i % je === je - 1) bild(); } };
    fehl.length = 0;
    try { (teil ? [teil] : Object.keys(SZENEN)).forEach(function (k) { SZENEN[k](bild, lauf); }); } finally { L.pruefstift = null; SP.rng = rng; if (G.S) G.stop(); SP.fx.clear(); }
    return { fehlt: Object.keys(P.fehlt).concat(fehl), bilder: bilder };
  };
  (SP.selftests = SP.selftests || []).push(function (t) {
    const L = SP.gfx.leucht, P = L.probe(), c = P.stift;
    c.fillStyle = c.createLinearGradient(0, 0, 1, 1); c.clip(); c.shadowBlur = 3; c.fill(); c.fillStyle = '#fff'; c.shadowBlur = 0; c.translate(1, 1); c.setLineDash([]); c.fillText('a', 0, 0);
    const k = Object.keys(P.fehlt);
    t.ok('Z der Prüfstift erkennt Verlauf, clip und Schatten und lässt Erlaubtes durch', k.length === 4);
    SP.resetSave(); const r = SP.stiftProbe();
    t.ok('Z Waffen, Gegner, Bosse, Todesarten und Schiffe zeichnen nur, was der Zeichenstift kann' + (r.fehlt.length ? ': ' + r.fehlt.slice(0, 6).join(', ') : ''), !r.fehlt.length && r.bilder > 500);
    /* Rückfall am echten Stift: nichts stürzt ab, nichts bleibt unsichtbar */
    if (L.webgl()) {
      SP.game.start(0); SP.gfx.render(); const V = SP.gfx.view, cv = document.getElementById('cv'), gl = L.leinwand().getContext('webgl'), w = console.warn; console.warn = function () { };
      const punkt = function (fn) {   // Farbe in der Mitte nach fn
        const s = L.stift(cv.getContext('2d')), q = new Uint8Array(4); V.sx = V.sy = 0; s.save(); fn(s); s.restore(); L.fertig(null, false);
        gl.readPixels(gl.drawingBufferWidth >> 1, gl.drawingBufferHeight >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, q); return q;
      };
      const X = V.W / 2, Y = V.H / 2, rot = function (q) { return q[0] > 200 && q[1] < 60 && q[3] > 200; }, leer0 = function (q) { return q[3] < 10; }, voll = function (s) { s.fillStyle = '#ff0000'; s.fillRect(X - 50, Y - 50, 100, 100); };
      const a = [
        rot(punkt(function (s) { const v = s.createLinearGradient(-50, 0, 50, 0); v.addColorStop(0, '#ff0000'); v.addColorStop(1, '#ff0000'); s.translate(X, Y); s.fillStyle = v; s.fillRect(-50, -50, 100, 100); })),
        rot(punkt(function (s) { s.beginPath(); s.arc(X, Y, 20, 0, 7); s.clip(); voll(s); })),
        leer0(punkt(function (s) { s.beginPath(); s.arc(X + 60, Y, 20, 0, 7); s.clip(); voll(s); })),
        rot(punkt(function (s) { s.shadowBlur = 8; s.shadowColor = '#00ff00'; voll(s); })),
        leer0(punkt(function (s) { s.fillStyle = '#ff0000'; s.beginPath(); s.arc(X, Y, 60, 0, 7); s.arc(X, Y, 20, 0, 7, true); s.fill(); })),
        rot(punkt(function (s) { s.fillStyle = 'red'; s.beginPath(); s.roundRect(X - 30, Y - 30, 60, 60, 8); s.fill(); })),
        leer0(punkt(function (s) { voll(s); s.globalCompositeOperation = 'destination-out'; voll(s); }))
      ];
      console.warn = w; SP.game.stop();
      t.ok('Z Rückfall des Zeichenstifts: Verlauf, clip, Schatten, Loch und Mischarten erscheinen richtig' + (a.every(Boolean) ? '' : ' (' + a.map(Number).join('') + ')'), a.every(Boolean));
    }
    SP.resetSave();
  });
})();
