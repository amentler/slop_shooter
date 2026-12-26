/* Selbsttest des Gerüsts der Spielbausteine (js/game/mech.js) und der Mauer (js/game/mech-mauer.js): jede Waffenform wirkt, freie Bahn auf allen
   Feldhöhen auch mit dem langsamsten Schiff und ohne Waffe, Rammen kostet je Mauer einmal, Schüsse der Gegner enden an Platten. */
(function () {
  'use strict';
  const SP = window.SP;
  /* Hilfen für alle Bausteine: start(text, o) = Probeflug mit hoch = Feldhöhe, tempo = Tempo des Schiffs, waffen (sonst keine) */
  SP.mechProbe = {
    HOCH: [600, 700, 860], langsam: function () { return Math.min.apply(null, Object.keys(SP.SHIPS).map(function (k) { return SP.SHIPS[k].speed; })); },
    start: function (text, o) {
      const G = SP.game, V = SP.gfx.view; o = o || {}; G.mech(text, { idx: SP.missionIdx('zitadelle') }); const D = G.dev(), S = D.S, p = S.p; if (o.hoch) V.H = o.hoch;
      if (!o.waffen) S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; if (o.tempo) S.st = Object.assign({}, S.st, { speed: o.tempo });
      p.keyMode = false; p.x = p.tx = o.x || 200; p.y = p.ty = o.y || V.H - V.bot - 82; return D;
    },
    /* Testgelände mit einer Waffe, ohne andere Ziele; f(D, S, sys, Waffe) */
    waffe: function (id, f, lvl) {
      const G = SP.game; SP.save.ship = 'vanguard'; G.setTestMods([].concat(id)); G.testLvl(lvl || 3); G.start('test'); const D = G.dev(), S = D.S; S.enemies.length = 0; S.spT = 1e9; S.ter = []; S.weapons.forEach(function (w) { w.crit = 0; });
      try { return f(D, S, G.sys, S.weapons[0]); } finally { G.stop(); G.setTestMods([]); G.testLvl(1); }
    },
    FORMEN: ['laser', 'blase_kanone', 'blase', 'blase_gewehr', 'strahl', 'flammenwerfer', 'rail', 'stoss', 'strahl_gewehr', 'blase_drohne', 'elektroschuss', 'stoss_streu', 'stoss_drohne', 'blase_drohne', 'blase_gummi', 'blase_gummi_kanone', 'stoss_lader', 'blase_lader'],
    feuer: function (S) { S.weapons.forEach(function (w) { if (w.charge) { w.ready = true; w.fireT = 0; w.trig = true; } }); },
    /* tippt im Prüfstand jede Probe dieses Bausteins an; Zahl derer, die in der Liste stehen und wirklich ihn fliegen */
    liste: function (t, art) {
      const G = SP.game, zeig = function () { if (G.S) G.stop(); SP.ui.show('menu'); SP.save.dev = true; SP.ui.show('szenarien'); }; zeig();
      const n = SP.PROBEN.filter(function (s) { return s.karte.mech && s.karte.mech.indexOf(art + ':') === 0; }).filter(function (s) { const da = t.tap('[data-act="prStart"][data-arg="' + s.id + '"]') && !!G.S && G.S.L.mech === s.karte.mech; zeig(); return da; }).length;
      SP.ui.show('menu'); return n;
    },
    /* zählt Aufrufe von sys.hurt mit diesem Urheber, während f läuft */
    zaehl: function (wer, f) { const sys = SP.game.sys, hurt = sys.hurt; let n = 0, d = 0; sys.hurt = function (x, o) { if ((o && o.wer || SP.game.S.wer) === wer) { n++; d += x; } hurt.apply(null, arguments); }; try { f(); } finally { sys.hurt = hurt; } return { n: n, d: d }; }
  };

  (SP.selftests = SP.selftests || []).push(function mechmauer(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, Q = SP.mechProbe, M = SP.MECH.mauer, V = SP.gfx.view, keep = SP.exportSave(), ro = SP.saveReadonly, hv = V.H; SP.saveReadonly = true; SP.resetSave();
    const lauf = function (D, s, je) { for (let i = 0; i < s * 60 && !D.S.ended; i++) { if (je && je(D.S, i / 60)) return; D.update(1 / 60); } };
    const mauer = function (S) { return S.ter.filter(function (b) { return b.kind === 'mauer' && b.pl; })[0]; }, stop = function () { G.stop(); V.H = hv; };

    /* ---------- Gerüst ---------- */
    ok('M Bausteine: Kennung mit Stufe, unbekannte Stufe wird 1, unbekannte Art nichts', SP.mechAus('mauer:2').stufe === 2 && SP.mechAus('mauer:9').stufe === 1 && SP.mechAus('mauer').stufe === 1 && SP.mechAus('nix:1') === null && SP.mechAus('toString') === null && SP.mechLevel('nix') === null);
    const stand = SP.exportSave(); let D = Q.start('mauer:1', { hoch: 700 }), S = D.S; const leer = S.queue.length === 0 && S.L.terrain.length === 1 && !S.L.boss; lauf(D, 60);
    ok('M der Probeflug besteht genau aus dem Baustein, endet als Sieg und bucht keine Prämie (' + S.t.toFixed(0) + ' s)', leer && S.over === 'win' && S.t < 45 && S.stages === 1 && S.L.reward === 0 && S.L.first === 0); stop(); SP.importSave(stand);
    D = Q.start('mauer:1'); S = D.S; S.L = Object.assign({}, S.L, { terrain: [{ kind: 'mauer', boss: 2, wieder: 5 }], boss: 'goliath' }); sys.initTerrain(); const frei = !sys.terrainBusy(); let vor = 0, nach = 0, war = 0;
    lauf(D, 14, function (S, z) { S.p.inv = 1; S.p.hull = S.st.hull; const n = S.ter.filter(function (b) { return b.kind === 'mauer'; }).length; if (!S.boss) { vor += n; if (z > 1 && !S.bossSpawned) { S.bossSpawned = true; sys.spawnBoss(); } } else { if (n > war) nach++; war = n; } });
    ok('M im Bosskampf: Zeile mit boss: hält den Boss nicht auf, beginnt erst mit ihm und kommt wieder (' + nach + ')', frei && vor === 0 && nach >= 2); stop();

    /* ---------- Freie Bahn (ohne das Geschütz: sein Schuss stößt und betäubt, hier zählt nur die Mauer) ---------- */
    const v = Q.langsam(), schlecht = [], riss = {}; let fluege = 0, ruhe = 0, spaet = 0;
    Q.HOCH.forEach(function (h) {
      for (let i = 0; i < 13; i++) {
        const x0 = 14 + 31 * i;
        [true, false].forEach(function (lenkt) {
          const D = Q.start('mauer:' + (i % 2 + 1), { hoch: h, tempo: v, x: x0 }), S = D.S; let seit = -1; fluege++;
          const z = Q.zaehl('Wall', function () {
            lauf(D, 50, function (S) {
              S.eb.length = 0; S.enemies.forEach(function (e) { if (e.type === 'geschuetz') e.dead = e.gone = true; }); if (S.over) return true; const b = S.ter.filter(function (b) { return b.pl && b.y < S.p.y + 20; }).sort(function (a, c) { return c.y - a.y; })[0]; if (!b) { seit = -1; return; }
              if (seit < 0) { seit = S.t; riss[Math.abs(b.riss - Math.min(4, Math.floor(S.p.x / 80)))] = 1; } if (lenkt && S.t - seit > 0.4) S.p.tx = (b.riss + 0.5) * 80;
              if (!lenkt && !b.pl[b.riss].dead && b.y > S.p.y - 40) spaet++;
            });
          });
          if (S.over !== 'win') schlecht.push('fest ' + h + ' x' + x0); if (lenkt && z.n) schlecht.push('Treffer ' + h + ' x' + x0); if (!lenkt) { ruhe = Math.max(ruhe, z.n / S.L.terrain.length); if (z.n > i % 2 + 1) schlecht.push('mehrfach ' + h + ' x' + x0); }
          stop();
        });
      }
    });
    ok('M ohne Waffe und mit dem langsamsten Schiff kommt jeder schadlos durch, auf 600, 700 und 860 hoch; wer stillsteht, zahlt je Mauer höchstens einmal (' + fluege + ' Flüge)' + (schlecht.length ? ': ' + schlecht.slice(0, 5).join(', ') : ''), !schlecht.length && ruhe > 0);
    ok('M Rissplatte höchstens eine Spalte neben dem Schiff, von selbst weg, bevor die Mauer es erreicht; Lücke ' + V.W / M.n, !riss[2] && !riss[3] && !riss[4] && spaet === 0 && V.W / M.n >= 70);
    ok('M Ansage ' + M.warn + ' s bis zum Eintritt', M.warn >= 0.8);

    /* ---------- Rammen ---------- */
    const ramme = function (vorher) {
      const D = Q.start('mauer:1', { hoch: 700, x: 200, y: 400 }), S = D.S; let b = null;
      lauf(D, 20, function (S) { b = mauer(S); if (b) { b.riss = 0; if (b.y > 300) return true; } }); const p = S.p; vorher && vorher(S);
      const z = Q.zaehl('Wall', function () { lauf(D, 5, function (S) { if (S.p.skill) S.p.skillT = 1; S.p.tx = 200 + 60 * Math.sin(S.t * 5); }); }), r = { n: z.n, d: z.d, weg: b.pl.filter(function (e) { return e.dead; }).length, soll: M.ram * S.L.dmgMul, kills: S.kills }; stop(); return r;
    };
    const r1 = ramme(), r2 = ramme(function (S) { S.p.skill = 'phase'; }), r3 = ramme(function (S) { S.p.skill = 'schild'; });
    ok('M Rammen zerbricht die Platte und kostet je Mauer einmal ' + r1.soll.toFixed(0) + ' ' + JSON.stringify([r1, r2, r3]), r1.n === 1 && Math.abs(r1.d - r1.soll) < 1e-6 && r1.weg >= 1 && r1.kills === 0 && r2.n === 0 && r2.weg <= 1 && r3.n === 0 && r3.weg >= 1);

    /* ---------- Waffen ---------- */
    let info = '';
    const taub = Q.FORMEN.filter(function (id) {
      return !Q.waffe(id, function (D, S) { sys.baustein({ kind: 'mauer', stufe: 1, tempo: 0 }); const b = S.ter[0]; b.t = 9; b.y = -20; D.update(1 / 60); if (!b.pl) return false; b.y = V.H - V.bot - 260; S.p.x = S.p.tx = 120; let wirkt = false;
        S.enemies.forEach(function (e) { if (e.host === b) e.y = b.y; }); lauf(D, 8, function (S) { Q.feuer(S); wirkt = b.pl.some(function (e) { return e.dead || e.hp < e.maxhp; }); return wirkt; }); if (!wirkt) info += ' ' + id + ':' + S.weapons.map(function (w) { return w.id + '/' + w.form + '/' + w.charge + '/' + w.on; }) + ' pb' + S.pb.length; return wirkt; });
    });
    ok('M jede Waffenform schadet den Platten' + (taub.length ? ': nicht ' + taub.join(', ') + info : ''), !taub.length);
    const gummi = Q.waffe('blase_gummi', function (D, S, sys, w) {
      sys.baustein({ kind: 'mauer', stufe: 1, tempo: 0, dick: 1e5, riss: 1e5 }); const b = S.ter[0]; b.t = 9; b.y = -20; D.update(1 / 60); b.y = 300; b.pl.forEach(function (e) { e.y = 300; });
      S.pb.length = 0; D.shoot(w); S.weapons = []; S.pb.length = 1; const q = Object.assign(S.pb[0], { x: 65, y: 380, vx: 60, vy: -400 }), dmg = q.dmg; lauf(D, 0.25); const e = b.pl[0]; return [q.vy > 0, Math.abs(e.maxhp - e.hp - dmg) < 1e-6 || e.acc > 0, S.pb.length === 1];
    });
    ok('M Gummigeschosse prallen flach an der Platte ab und schaden ihr dabei ' + gummi, gummi.every(Boolean));

    /* ---------- Schüsse der Gegner, Beute, Stufe 2 ---------- */
    D = Q.start('mauer:1', { hoch: 700 }); S = D.S; lauf(D, 20, function (S) { S.p.inv = 1; const b = mauer(S); return b && b.y > 150; }); let b = mauer(S); const dicht = (b.riss + 2) % 5, sx = (dicht + 0.5) * 80, rx = (b.riss + 0.5) * 80;
    b.pl[b.riss].dead = true; S.eb.length = 0; S.p.x = S.p.tx = 14; sys.eShot(sx, b.y - 40, Math.PI / 2, 200, {}); sys.eShot(rx, b.y - 40, Math.PI / 2, 200, {}); lauf(D, 0.6); const e1 = S.eb.length === 1 && Math.abs(S.eb[0].x - rx) < 1;
    let l1 = 0, l2 = 0; const fern = function (x) { let l = 0; const q = sys.eBeam({ style: 'beam', color: '#ffffff', half: 4, warn: 0, fire: 1, dmg: 0, len: 900, x: x, y: b.y - 60, a: Math.PI / 2 }); sys.updateBeams(1 / 60); l = (S.ebeams.filter(function (o) { return Math.abs(o.x - x) < 1; })[0] || q || {}).len; S.ebeams.length = 0; return l; };
    l1 = fern(sx); l2 = fern(rx);
    ok('M Schüsse und Strahlen der Gegner enden an stehenden Platten und gehen durch die Lücke ' + [e1, Math.round(l1), Math.round(l2)], e1 && l1 < 120 && l2 > 300);
    const k = b.pl[b.kiste], pick = S.pickups.length, geld = S.coins.length, kills = S.kills; sys.kill(k); ok('M die Beuteplatte lässt eine Kiste fallen, Platten zählen nicht als Abschuss', k.def.rest === 'kiste' && b.kiste !== b.riss && S.pickups.length === pick + 1 && S.coins.length > geld && S.kills === kills); stop();
    D = Q.start('mauer:2', { hoch: 700 }); S = D.S; let zwei = 0, rohr = false, schuss = false; lauf(D, 30, function (S) { S.p.inv = 1; zwei = Math.max(zwei, S.ter.filter(function (b) { return b.kind === 'mauer'; }).length); S.enemies.forEach(function (e) { if (e.type === 'geschuetz') rohr = e.host.platte !== 'riss'; }); if (S.eb.length || S.ebeams.length) schuss = true; });
    ok('M Stufe 2: zwei Mauern nacheinander, die zweite mit Geschütz auf einer dicken Platte ' + [zwei, rohr, schuss, S.over, S.t.toFixed(1)], zwei === 2 && rohr && schuss && S.over === 'win'); stop();

    /* ---------- Zeichnen, Pilot, Proben ---------- */
    D = Q.start('mauer:2', { hoch: 700 }); S = D.S; const rng = SP.rng; let griff = 0;
    lauf(D, 14, function (S, z) { S.p.inv = 1; if (Math.round(z * 60) % 60) return; const b = mauer(S); if (b) b.pl.forEach(function (e, i) { e.hp = e.maxhp * [1, 0.6, 0.3][(i + Math.round(z)) % 3]; }); SP.rng = function () { griff++; return 0.5; }; SP.gfx.render(); SP.rng = rng; });
    ok('M alle Zustände lassen sich zeichnen, ohne den Zufall des Spiels zu berühren', griff === 0); stop();
    const pr = SP.PROBEN.filter(function (s) { return s.karte.mech && s.karte.mech.indexOf('mauer') === 0; });
    ok('M im Prüfstand steht je Stufe eine Probe', pr.length === 2 && pr.every(function (s) { return s.eigen && s.karte.terrain.length === SP.MECH_PROBE.mauer.mal && s.karte.waves.every(function (w) { return SP.ENEMIES[w[1]]; }) && SP.WELTEN[s.karte.kulisse]; }));
    SP.save.dev = true; SP.ui.show('szenarien'); ok('M beide Proben stehen in der Liste und starten beim Antippen', pr.every(function (s) { const da = t.tap('[data-act="prStart"][data-arg="' + s.id + '"]'), an = da && !!G.S && G.S.L.mech === s.karte.mech; if (G.S) G.stop(); SP.ui.show('menu'); SP.save.dev = true; SP.ui.show('szenarien'); return an; }));
    SP.ui.show('menu'); SP.importSave(keep); SP.saveReadonly = ro;
  });
})();
