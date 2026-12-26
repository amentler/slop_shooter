/* Selbsttest der umgebauten Missionen (js/data/umbau.js): Beigaben der vier Bosse, Schildträger und Brocken, Fundstufen der Kampagne, besondere Belohnungen,
   Zusatzeinsätze vor und nach dem Finale. Fassung 2 gilt nur für die Dauer der Prüfung. t = { ok }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function umbau(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, A = SP.act, V = SP.gfx.view, Z = SP.ZUGABE, keep = SP.exportSave(), ro = SP.saveReadonly, aktiv = SP.KAMPAGNE.aktiv, rng = SP.rng, hv = V.H;
    let seed = 5; SP.rng = function () { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const lauf = function (D, s, je) { for (let i = 0; i < s * 60 && !D.S.ended; i++) { if (je && je(D.S, i / 60)) return true; D.update(1 / 60); } return false; };
    /* Mission ohne Wellen und Waffen; mit Boss, sobald er steht */
    const start = function (id, boss, et) {
      G.start(SP.missionIdx(id), et || 0); const D = G.dev(), S = D.S; V.H = 760; S.queue.length = 0; S.qi = 0; S.terQ = []; S.ter = []; S.L = Object.assign({}, S.L, { terrain: [], druck: null }); S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; S.enemies.length = 0;
      if (boss) { sys.spawnBoss(); lauf(D, 12, function (S) { S.p.inv = 1; return S.boss.arr; }); } return D;
    }, stop = function () { G.stop(); V.H = hv; };
    const heil = function (S) { S.p.inv = 1; S.boss.hp = S.boss.maxhp; };
    try {
      SP.saveReadonly = true; SP.kampagneAufstellen(2); SP.resetSave();

      /* ---------- Goliath ---------- */
      let D = start('truemmer', true), S = D.S, b = S.boss, k = null;
      const g1 = lauf(D, 6, function (S) { heil(S); k = (b.last2 || []).filter(function (q) { return q.e; })[0]; return !!k; }), i = b.last2.indexOf(k); sys.damage(k.e, 1, false);
      const g2 = lauf(D, 3, function (S) { heil(S); return b.tur[i].lahm; }); let feuer = 0; const n0 = S.t; lauf(D, Z.goliath.lahm - 0.3, function (S) { heil(S); if (b.tur[i].on) feuer++; });
      const g3 = b.tur[i].lahm && lauf(D, 2, function (S) { heil(S); return !b.tur[i].lahm; });
      ok('U Goliath: ein Tank am Turm explodiert, der Turm schweigt ' + (S.t - n0).toFixed(1) + ' s und schießt dann wieder ' + [g1, g2, g3, feuer], g1 && g2 && g3 && feuer === 0); stop();

      /* ---------- Hydra ---------- */
      const biss = function (weg) {
        D = start('nebel', true); S = D.S; b = S.boss; let mark = 0, n = 0; const hurt = sys.hurt; sys.hurt = function (d, o) { if (o && o.wer === 'Hydra Bite') n++; hurt.apply(null, arguments); };
        try { S.p.x = S.p.tx = 200; S.p.y = S.p.ty = 560;
          lauf(D, 20, function (S) { b.hp = b.maxhp; S.eb.length = 0; if (!b.unten) { S.p.inv = 1; return; } if (!mark) mark = S.t; S.p.hull = S.st.hull; S.p.inv = 0; S.p.x = S.p.tx = weg ? 60 : 200; return b.unten.o && b.unten.o.offen; });
        } finally { sys.hurt = hurt; }
        return { n: n, vor: S.t - mark, o: b.unten && b.unten.o };
      };
      const h0 = biss(false); stop(); const h1 = biss(true); b.hp = b.maxhp; sys.damage(h1.o, 10, false); const hs = b.maxhp - b.hp, hw = b.heads[1].weg; const h2 = lauf(D, 6, function (S) { heil(S); return !b.unten; }) && !b.heads[1].dead && !b.heads[1].weg;
      ok('U Hydra: Biss erst nach ' + h1.vor.toFixed(1) + ' s Ansage, trifft in der Bahn einmal, daneben nie; der Kopf nimmt mehr Schaden und kehrt zurück ' + [h0.n, h1.n, hs.toFixed(0), h2], h0.n === 1 && h1.n === 0 && h1.vor >= 0.9 && hs > 10 && hw && h2); stop();

      /* ---------- Leviathan ---------- */
      D = start('zitadelle', true, 1); S = D.S; b = S.boss; const mess = function (auf) { lauf(D, 12, function (S) { heil(S); return b.herz && (auf ? b.rippe === 1 : b.rippe === 0); }); b.hp = b.maxhp; const zu = b.herz.zu; sys.damage(b.herz, 10, false); return [zu, b.maxhp - b.hp]; };
      const l1 = mess(true), l0 = mess(false); ok('U Leviathan: Rippen öffnen und schließen; durch die Lücke zählt ein Treffer ' + Z.leviathan.mal + '-fach ' + JSON.stringify([l1, l0]), l1[0] === false && l0[0] === true && l1[1] > 10); stop();

      /* ---------- Arachne ---------- */
      D = start('guertel', true, 2); S = D.S; b = S.boss; const a1 = lauf(D, Z.arachne.ab + 12, function (S) { heil(S); return S.ter.some(function (q) { return q.kind === 'mauer' && q.pl; }); }); const m = S.ter.filter(function (q) { return q.kind === 'mauer'; }).length;
      ok('U Arachne spinnt eine Mauer, nie zwei zugleich', a1 && m === 1); stop();

      /* ---------- Schildträger und Brocken ---------- */
      D = start('schlund', false, 1); S = D.S; const e = sys.spawnEnemy('panzer', 260, 300), f = sys.spawnEnemy('brutschiff', 60, 200), f2 = sys.spawnEnemy('brutschiff', 340, 120); [e, f, f2].forEach(function (x) { x.def = Object.assign({}, x.def, { speed: 0, ai: '', fire: null }); x.arm = null; x.hp = x.maxhp = 1e5; });
      D.update(1 / 60); const s1 = e.sch > 0 && !(f.sch > 0) && f2.sch > 0; sys.baustein({ kind: 'brocken', n: 1, every: 1 }); S.p.x = S.p.tx = 30; S.p.y = S.p.ty = 700; const vor = e.sch;
      let zeit = 0; const t0 = S.t, s2 = lauf(D, 6, function (S) { S.p.inv = 1; zeit = S.t - t0; return !(e.sch > 0); }), s3 = lauf(D, 4, function (S) { S.p.inv = 1; return !S.ter.some(function (q) { return q.kind === 'brocken'; }); });
      ok('U Schlund: jeder n-te trägt einen Schild; der Brocken kommt nach der Ansage (' + zeit.toFixed(1) + ' s), zerschlägt ihn und verschwindet ' + [s1, s2, s3], s1 && vor > 0 && s2 && s3 && zeit > SP.BROCKEN.vor); stop();
      const rempel = function (skill) {
        D = start('schlund', false, 1); S = D.S; sys.baustein({ kind: 'brocken', n: 1, every: 1 }); let n = 0; const hurt = sys.hurt; sys.hurt = function (d, o) { if (o && o.wer === SP.BROCKEN.name) n++; hurt.apply(null, arguments); };
        try { lauf(D, 5, function (S) { const q = S.ter.filter(function (x) { return x.kind === 'brocken'; })[0], c = q && q.l[0]; S.p.inv = 0; S.p.hull = S.st.hull; if (skill) { S.p.skill = skill; S.p.skillT = 1; } if (c && c.x > 0) { S.p.x = S.p.tx = c.x; S.p.y = S.p.ty = c.y; } }); } finally { sys.hurt = hurt; } stop(); return n;
      };
      const r1 = rempel(), r2 = rempel('phase'); ok('U ein Brocken trifft das Schiff höchstens einmal, mit Phase gar nicht ' + [r1, r2], r1 === 1 && r2 === 0);

      /* ---------- Fundstufen ---------- */
      const Q = SP.WEAPON_DROP, summe = Q.kampagne.length === 10 && Q.kampagne.slice(1).every(function (r) { return r.reduce(function (a, b) { return a + b; }, 0) === 10; }); let hoch = 0, falsch = 0;
      for (let st = 1; st <= 10; st++) for (let n = 0; n < 60; n++) { const w = SP.rollWeaponDrop(SP.fundZeile(st)); if (!(Q.kampagne[st - 1][w.lvl - 1] > 0)) falsch++; if (w.lvl === 10) hoch++; }
      SP.kampagneAufstellen(1); const f1 = SP.fundZeile(7) === 7 && SP.dropLevels(7) === Q.lvl[6]; SP.kampagneAufstellen(2);
      ok('U Fundstufen: jede Mission nur ihre Stufen, die zehnte nur in der letzten; Fassung 1 und Endlosmodus wie bisher ' + [falsch, hoch, f1], summe && !falsch && f1 && SP.dropMaxLvl(SP.fundZeile(10)) === 10 && SP.dropMaxLvl(SP.fundZeile(9)) === 8);

      /* ---------- Belohnungen ---------- */
      const schlecht = [];
      Object.keys(SP.GABEN).forEach(function (n) {
        SP.resetSave(); const s = SP.save, g = SP.GABEN[n], idx = SP.missionIdx(g.mission); s.unlocked = idx + 1; const zahl = function () { return JSON.stringify([s.inv, s.gear, s.wing]); }, vor = zahl(), zeile = SP.gabeZeile(SP.missionVon(idx));
        const v = A.missionEnd({ idx: idx, win: false, credits: 0, earned: 0 }), nv = v.gabe, x = A.missionEnd({ idx: idx, win: true, credits: 0, earned: 0 }), nach = zahl(), y = A.missionEnd({ idx: idx, win: true, credits: 0, earned: 0 });
        if (!zeile || nv || !x.gabe || y.gabe || SP.gabeZeile(SP.missionVon(idx)) || (n !== 'glimmer' && nach === vor) || zahl() !== nach || (n in { glimmer: 1, ebenbild: 1 } && !SP.gabeDa(n))) schlecht.push(n);
      });
      ok('U jede Konzeptmission belohnt genau den ersten Sieg ' + schlecht.join(', '), !schlecht.length && Object.keys(SP.GABEN).length === 5);

      /* ---------- Zusatzeinsätze ---------- */
      SP.resetSave(); const z = SP.LEVELS_ZUSATZ || SP.missionen().slice(SP.LEVELS.length), vorher = z.map(function (l) { return [l.stufe, l.hpMul]; }); SP.save.completed[SP.FINALE] = true; const danach = z.map(function (l) { return [l.stufe, l.hpMul, l.boss && SP.BOSSES[l.boss] ? 1 : 0]; });
      ok('U Zusatzeinsätze: nach dem Finale Stärke 10, davor ihre alte ' + JSON.stringify([vorher, danach]), z.length === 4 && danach.every(function (q) { return q[0] === 10 && q[1] === 14 && q[2]; }) && vorher.every(function (q) { return q[0] < 10; }));
    } finally { G.stop(); V.H = hv; SP.rng = rng; SP.kampagneAufstellen(aktiv); SP.saveReadonly = ro; SP.importSave(keep); }
  });
})();
