/* Selbsttest der Missionen 9 und 10 (?selftest=1): Verfolger von hinten, Biss, Takt, Tore, springende Plattformen, Hetzer, Zahnling,
   Fenris, Kronos und das Ende der Kampagne (MISSIONEN.md 3.9, 5.2). */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, sys = G.sys, T = SP.TERRAIN, LV = SP.LEVELS, V = SP.gfx.view, W = V.W;
    const ix = function (id) { return LV.findIndex(function (l) { return l.id === id; }); }, M9 = ix('treibjagd'), M10 = ix('herzwerk');
    const leer = function (idx, st) {
      SP.resetSave(); SP.save.unlocked = LV.length; G.start(idx, st || 0);
      const D = G.dev(), S = D.S; S.queue.length = 0; S.qi = 0; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; S.L = Object.assign({}, S.L, { druck: null }); return D;
    };
    const lauf = function (D, sec, f) { for (let i = 0; i < sec * 60; i++) { if (f) f(D.S, i / 60); D.update(1 / 60); } };
    const boss = function (D, id) { D.S.L = Object.assign({}, D.S.L, { boss: id }); sys.spawnBoss(); return D.S.boss; };
    const alle = [M9, M10].reduce(function (a, i) { return a.concat(SP.stagesOf(LV[i])); }, []);

    /* Dichte und Pausen: rund 10 % mehr Gegner je Minute als Mission 6 (88 je Minute beim Entwurf), Verfolger zählen mit */
    const bad = []; alle.forEach(function (s) {
      let n = 0, z = 0; const at = [];
      s.waves.forEach(function (w) { n += w[2]; z = Math.max(z, w[0] + w[2] * w[3]); at.push(w[0]); }); s.terrain.forEach(function (d) { at.push(d.t); if (d.kind === 'renner') n += d.n; });
      at.sort(function (a, b) { return a - b; }); const m = Math.round(n / z * 60); if (m < 90 || m > 125) bad.push(s.name + ' ' + m); for (let k = 1; k < at.length; k++) if (at[k] - at[k - 1] > 6) bad.push(s.name + ' Pause ' + at[k - 1]);
    });
    ok('V Missionen 9 und 10 sind die letzten, je drei Etappen, 90 bis 125 Gegner je Minute, keine Pause über 6 s' + (bad.length ? ' (' + bad.join(', ') + ')' : ''), M9 < M10 && M10 === LV.length - 1 && !bad.length);
    /* Der Sonnensturm verlangt eine Spalte, das Tor auch: nie beide zugleich */
    const streit = []; alle.forEach(function (s) { s.terrain.forEach(function (a) { if (a.kind === 'sturm') s.terrain.forEach(function (b) { if (b.kind === 'tor' && b.t < a.t + a.warn + a.dur && b.t + (860 + 46) / b.speed > a.t) streit.push(s.name); }); if (a.kind === 'tor') a.spalten.forEach(function (x, i) { if (Math.abs(x - a.spalten[(i + 1) % a.spalten.length]) * W > 126 * 2) streit.push('weit'); }); }); });
    ok('V Tor und Sonnensturm nie zugleich; die Lücke springt höchstens so weit, wie ein Schiff in einem halben Takt fliegt, und ist mindestens 90 breit', !streit.length && T.tor.luecke >= 90);

    /* Verfolger */
    let D = leer(M9), S = D.S, frueh = false, unten = true, e = null;
    sys.spur(200, 'jaeger'); const rw = sys.ansage(null, T.renner.warn, 'voll'); lauf(D, rw - 0.1, function (s) { s.p.inv = 1; if (s.enemies.length) frueh = true; }); lauf(D, 0.3, function (s) { s.p.inv = 1; }); e = S.enemies[0];
    let vmax = 0, schuss = 0, gerade = true, y = e && e.y; if (!e || e.y < V.H * 0.8) unten = false;
    if (e) lauf(D, 4, function (s) { s.p.inv = 1; s.p.x = s.p.tx = 40; if (e.def.ai === 'renner') { vmax = Math.max(vmax, (y - e.y) * 60); schuss += s.eb.length; if (Math.abs(e.x - 200) > 0.01) gerade = false; } y = e.y; });
    ok('V Verfolger: mindestens 0,8 s vorher markiert, kommt von unten, fliegt gerade in seiner Bahn, feuert dabei nicht und kämpft nach dem Wenden wie sein Typ', !frueh && unten && rw >= 0.8 && vmax < 340 && gerade && !schuss && !!e && e.def === SP.ENEMIES.jaeger && e.rot === 0 && e.y < V.H * 0.75);
    let eng = false; for (let s0 = 0; s0 < 6; s0++) { D = leer(M9); S = D.S; G.TER.renner.start({ type: 'drone', n: 6, every: 0.6, x: 'p' }); lauf(D, 7, function (s) { s.p.inv = 1; s.p.x = s.p.tx = 40 + s0 * 64; const q = s.ter.filter(function (b) { return b.kind === 'spur'; }); if (q.length > 3) eng = true; q.forEach(function (a) { q.forEach(function (b) { if (a !== b && Math.abs(a.x - b.x) < 60) eng = true; }); }); }); }
    ok('V Verfolgerbahnen: höchstens drei zugleich, dazwischen immer Platz für das Schiff', !eng);

    /* Biss */
    const biss = function (hoch) { const D = leer(M9), S = D.S; S.st.regen = 0; let t0 = 0; const b = sys.biss(0.32), v = S.p.hull + S.p.shield; lauf(D, 3, function (s, q) { s.p.keyMode = false; s.p.x = s.p.tx = 200; s.p.y = s.p.ty = hoch ? b.y - 12 : V.H - V.bot; if (!t0 && s.p.hull + s.p.shield < v - 1) t0 = q; }); return t0; };
    const b0 = biss(false), b1 = biss(true), bw = T.biss.warn * SP.ANSAGE.alle[1], weg = (V.H * 0.32 - V.bot) / 230;
    ok('V Biss: trifft nur unten und erst nach der Ansage; vom unteren Rand reicht die Zeit für das langsamste Schiff (' + weg.toFixed(1) + ' s)', b0 >= bw - 0.02 && b1 === 0 && weg + 0.25 < bw);

    /* Takt, Tor, springende Plattform */
    D = leer(M10); S = D.S; G.TER.takt.start({}); const tor = sys.taktTor([0.25, 0.5, 0.75], 60), xs = []; let an = 0; const m = sys.takt();
    lauf(D, 12.8, function (s, q) { s.p.inv = 1; s.p.y = s.p.ty = 700; if (Math.abs(q % 4 - 2) < 0.005) xs.push(Math.round(tor.x)); if (tor.x !== tor.von && q % 4 > 0.6 && Math.abs(tor.x - tor.spalten[tor.i] * W) > 0.5) an++; });
    ok('V Takt: ein Schlag alle 4 s; die Lücke des Tors springt nur auf den Schlag', m.n === 3 && xs.join() === '100,200,300' && !an);
    const drin = G.TER.tor.hit(tor, tor.x, tor.y, 14), draussen = G.TER.tor.hit(tor, tor.x + 80, tor.y, 14);
    ok('V Tor: in der Lücke ist Platz, daneben ist Wand', !drin && draussen);
    D = leer(M10); S = D.S; S.terQ = [{ kind: 'takt', t: 0 }, { kind: 'plattform', t: 0, x: 0.3, w: 100, h: 44, speed: 40, hub: 100, guns: [[0, 20]] }]; S.terI = 0; const px = []; lauf(D, 11, function (s, q) { s.p.inv = 1; const b = s.ter.filter(function (k) { return k.hub; })[0]; if (b && Math.abs(q % 4 - 2) < 0.005) px.push(Math.round(b.x)); });
    ok('V springende Plattform: hin beim ersten, zurück beim zweiten Schlag, das Geschütz fährt mit', px.join() === '120,220,120' && S.enemies.some(function (o) { return o.type === 'geschuetz' && Math.abs(o.x - 120) < 1; }));

    /* Hetzer und Zahnling */
    D = leer(M9); S = D.S; e = D.spawnEnemy('hetzer', 40); let quer = 0, vorn = false; lauf(D, 12, function (s) { s.p.inv = 1; s.eb.forEach(function (b) { if (Math.abs(b.vy) < 1) quer++; }); if (e.y < 160 && e.ph === 2) vorn = true; });
    ok('V Hetzer: schießt neben dem Schiff quer und setzt sich danach vor es', quer > 10 && vorn);
    D = leer(M10); S = D.S; G.TER.takt.start({}); e = D.spawnEnemy('zahnling', 100); let still = true, sprung = 0, ex = 0, ey = 0; lauf(D, 11, function (s, q) { s.p.inv = 1; if (q > 4.8 && q < 7.9 && (Math.abs(e.x - ex) > 0.01 || Math.abs(e.y - ey) > 0.01)) still = false; if (q > 4 && q < 4.7) sprung += Math.abs(e.x - ex); ex = e.x; ey = e.y; });
    ok('V Zahnling: springt nur auf den Schlag', still && sprung > 30);

    /* Fenris */
    D = leer(M9); S = D.S; let b = boss(D, 'fenris'), von = 0, fern = 0, lang = 0, bissDa = false; D.update(1 / 60); von = b.y;
    lauf(D, 30, function (s) { s.p.inv = 1; b.hp = b.maxhp; if (b.y > V.H || b.y < 0) { fern += 1 / 60; lang = Math.max(lang, fern); } else fern = 0; if (s.ter.some(function (q) { return q.kind === 'biss'; })) bissDa = true; });
    ok('V Fenris: tritt von unten auf, stürzt durch, schnappt von unten zu und ist nie länger als 6 s am Stück außer Reichweite (' + lang.toFixed(1) + ' s)', von > V.H && bissDa && lang > 1 && lang <= 6);
    b.hp = b.maxhp * 0.5; lauf(D, 7, function (s) { s.p.inv = 1; b.hp = b.maxhp * 0.5; }); const wp = S.enemies.filter(function (o) { return o.type === 'welpe'; }).length; b.hp = b.maxhp * 0.2; lauf(D, 3, function (s) { s.p.inv = 1; });
    ok('V Fenris: zwei Welpen in Phase 2, in Phase 3 kämpft er allein', wp === 2 && !S.enemies.some(function (o) { return o.type === 'welpe' && !o.dead; }));

    /* Kronos */
    D = leer(M10); S = D.S; b = boss(D, 'kronos'); const ph = {}, was = {}; let halt = 0, bewegt = false, alt = null, strahlen = 0;
    [1, 0.7, 0.5, 0.3, 0.1].forEach(function (f) { lauf(D, f === 0.5 ? 46 : 26, function (s) { s.p.inv = 1; b.hp = b.maxhp * f; ph[b.phase] = 1; s.ter.forEach(function (q) { was[q.kind] = 1; }); strahlen = Math.max(strahlen, s.ebeams.filter(function (q) { return q.style === 'beam'; }).length);
      if (s.halt > 0.05 && s.halt < 0.9) { halt++; const o = s.eb[0]; if (o && alt && alt[0] === o && (alt[1] !== o.x || alt[2] !== o.y)) bewegt = true; alt = o ? [o, o.x, o.y] : null; } else alt = null; }); });
    ok('V Kronos: fünf Phasen, im Stillstand steht jedes Geschoss, er holt Spiegel, Sonnensturm, Verfolger und Biss zurück und hat nie mehr als einen Strahl [' + [Object.keys(ph).length, halt, bewegt, Object.keys(was).join('+'), strahlen].join(' ') + ']', Object.keys(ph).length === 5 && halt > 60 && !bewegt && was.spiegel && was.sturm && was.spur && was.biss && strahlen === 1);
    ok('V Kronos: im Überlauf schlägt der Takt schneller, aber nie unter 2,8 s', sys.takt().per <= 3.2 && sys.takt().per >= 2.8);
    /* Er dreht die Zeit zurück: vor ihm die Sanduhr, dabei gewinnt er Leben; zerschossen ist sofort Schluss */
    const K = SP.BOSSES.kronos.ruecklauf, dreht = function (bricht) {
      const D = leer(M10), S = D.S, e = boss(D, 'kronos'), r = { n: 0, plus: [], stetig: 0, heim: 0, neben: 0, faellt: false, nach: 0, offen: 0, still: 9, tot: 0 }; let ph = 0, q = null, h = 0, um = 0, ist = 0; S.p.x = S.p.tx = 200; lauf(D, 4, function (s) { s.p.inv = 1; });
      [0.59, 0.39, 0.19].forEach(function (f) {
        e.hp = h = e.maxhp * f; let bei = 0; um = 0;
        lauf(D, 24, function (s, t) {
          s.p.inv = 1; if (e.phase < ph) r.faellt = true; ph = e.phase; if (s.rueck && s.rueck !== q) { q = s.rueck; r.n++; }
          r.stetig = Math.max(r.stetig, (e.hp - h) / e.maxhp); h = e.hp;
          s.eb.forEach(function (b) { if (!b.rueck) return; const x = b.her.x - b.x, y = b.her.y - b.y; if (bei) r.offen++; else if (x * b.vx + y * b.vy > 0) r.heim++; else r.neben++; });
          if (bricht && q && q.st === 'los' && q.t > 1 && !bei) { sys.damage(q.uhr, 1e9, false); bei = e.hp; um = t; r.tot++; }
          if (bei) { r.nach = Math.max(r.nach, e.hp - bei); if (t > um + 0.05 && s.eb.length && !ist) { ist = 1; r.still = Math.min(r.still, t - um); } } else ist = 0;
        });
        r.plus.push(e.hp / e.maxhp - f); ist = 0;
      });
      r.uhren = S.enemies.filter(function (o) { return o.type === 'sanduhr' && !o.dead; }).length; r.tempo = S.weltTempo; r.rueck = S.rueck; return r;
    };
    const d0 = dreht(false), d1 = dreht(true), pz = function (l) { return l.map(function (x) { return (100 * x).toFixed(1); }).join(' '); };
    ok('V Kronos dreht die Zeit genau einmal je Phase ' + K.phasen.join(', ') + ' zurück und fällt nie in eine frühere; seine Schüsse fliegen zu ihm heim', d0.n === K.phasen.length && !d0.faellt && d0.heim > 500 && d0.neben === 0 && !d0.rueck && !d0.uhren && d0.tempo === 1);
    ok('V Kronos: läuft die Sanduhr durch, gewinnt er stetig bis zum Deckel von ' + Math.round(100 * K.heilt) + ' % zurück [' + pz(d0.plus) + ']', d0.plus.every(function (x) { return Math.abs(x - K.heilt) < 0.001; }) && d0.stetig < K.heilt / 40);
    ok('V Kronos: zerschossene Sanduhr beendet Rücklauf und Heilung sofort, er steht danach still [' + pz(d1.plus) + ', ' + d1.still.toFixed(1) + ' s]', d1.tot === 3 && d1.n === 3 && !d1.nach && d1.offen === 0 && d1.still >= K.benommen - 0.05 && d1.plus.every(function (x) { return x > 0 && x < K.heilt * 0.7; }) && !d1.rueck && !d1.uhren && d1.tempo === 1);
    /* Nur was er in den letzten Sekunden verloren hat, kommt zurück */
    D = leer(M10); S = D.S; b = boss(D, 'kronos'); lauf(D, 4, function (s) { s.p.inv = 1; }); b.hp = b.maxhp * 0.61; lauf(D, K.sek + 1, function (s) { s.p.inv = 1; }); b.hp = b.maxhp * 0.595; lauf(D, 16, function (s) { s.p.inv = 1; });
    ok('V Kronos gewinnt nur zurück, was er in den letzten ' + K.sek + ' s verloren hat [' + pz([b.hp / b.maxhp - 0.595]) + ' von 1.5]', b.phase === 3 && Math.abs(b.hp / b.maxhp - 0.61) < 0.001);
    /* Pendelschlag: jede Bahn hin und zurück, je Phase mindestens so oft; Ansagen zarter nur bei ihm */
    const bn = SP.BOSSES.kronos.pendel.bahnen; ok('V Kronos: die Wellen schwingen ab Phase 2 hin und zurück, später öfter [' + bn.map(function (l) { return l.length; }).join(' ') + ']', bn.length === 5 && bn.every(function (l, i) { return (!i || l.length >= bn[i - 1].length) && l.every(function (k, j) { return !j || Math.abs(k - l[j - 1]) === 1; }); }) && bn[1].length === 5 && bn[4].length === 9);
    ok('V zartere Ansagen hat nur Kronos', Object.keys(SP.BOSSES).filter(function (k) { return SP.BOSSES[k].zart; }).join() === 'kronos' && SP.BOSSES.kronos.zart < 0.6);
    const beute = function (id, i) { const D = leer(i), S = D.S, b = boss(D, id); lauf(D, 1); sys.kill(b); return S.pickups.filter(function (u) { return u.type === 'weapon'; }).map(function (u) { return u.w.id; }).sort().join(); };
    const eigen = function (id, i) { const ks = SP.ARMS.boss[id].map(function (k) { return k.split(':')[0]; }), b = beute(id, i).split(','); return b.length === 2 && b.indexOf(ks[0]) >= 0 && b.every(function (x) { return ks.indexOf(x) >= 0; }); };
    ok('V Fenris und Kronos lassen beim ersten Sieg ihre Signaturwaffe und eine weitere fallen', eigen('fenris', M9) && eigen('kronos', M10));

    /* Grenzen: Ansagen, Mengen, Farben */
    let viel = 0, meng = 0, kurz = 9; const gelb = [];
    [['fenris', M9], ['kronos', M10]].forEach(function (q) { [1, 0.7, 0.5, 0.3, 0.1].forEach(function (f) {
      const D = leer(q[1]), S = D.S, b = boss(D, q[0]); S.L = Object.assign({}, S.L, { druck: LV[q[1]].druck });
      lauf(D, 24, function (s) { s.p.inv = 1; b.hp = b.maxhp * f; s.p.tx = 200 + 150 * Math.sin(s.t); s.ebeams.forEach(function (x) { if (x.style !== 'mark' || x.half > 10) kurz = Math.min(kurz, x.warn); }); viel = Math.max(viel, s.eb.length); meng = Math.max(meng, s.enemies.length); });
    }); });
    ok('V neue Bosse: jeder Strahl und jede Bahn mindestens 0,55 s vorher gezeigt, höchstens 90 Geschosse und 24 Gegner (' + viel + ', ' + meng + ')', kurz >= SP.ANSAGE.min.voll - 1e-9 && viel <= 90 && meng <= 24);

    /* Ende der Kampagne */
    SP.resetSave(); const s = SP.save, A = SP.act; s.unlocked = LV.length; LV.slice(0, M10).forEach(function (l) { s.completed[l.id] = true; }); SP.invAdd('rail', 9, 1); const vor = JSON.stringify(s.inv);
    A.bilanz({ t: 100, kills: 50, waffen: ['blase', 'rail', 'rail'] }); A.bilanz({ t: 60, kills: 5, waffen: ['rail'] }); const nochNicht = SP.kampagneFertig(), r = A.missionEnd({ idx: M10, win: true, credits: 0, earned: 0 }), w = SP.lieblingswaffe();
    const da = SP.invCount(SP.key('rail', 9)) === 1;
    ok('V Ende der Kampagne: Bilanz zählt Zeit, Abschüsse und Lieblingswaffe, der Sieg zahlt den Erstbonus, Besitz und alle Missionen bleiben', !nochNicht && SP.kampagneFertig() && r.first === 450000 && s.unlocked === LV.length && da && vor.length > 0 && s.bilanz.t === 160 && s.bilanz.fluege === 2 && s.bilanz.abschuesse === 55 && w[0] === 'rail' && w[1] === 160);
    const z = SP.normBilanz({ t: -5, abschuesse: 'x', waffen: { rail: 10, unsinn: 3 } }, true), z2 = SP.normBilanz(undefined, true), z3 = SP.normBilanz(undefined, false);
    ok('V Bilanz: unsinnige Werte fallen weg, ältere Stände mit Fortschritt sind als Teilzählung gekennzeichnet', z.t === 0 && z.abschuesse === 0 && Object.keys(z.waffen).join() === 'rail' && z2.teil && !z3.teil);
    ok('V Kampagne zeigt nach dem Ende den Rückblick und alle zehn Missionen', SP.ui.views.kampagne().indexOf('data-act="rueckblick"') > 0 && LV.every(function (l) { return SP.ui.views.kampagne().indexOf(l.name) > 0; }));
    G.stop(); SP.resetSave();
  });
  SP.selftests[SP.selftests.length - 1].fassung = 1;   // rechnet mit den zehn alten Missionen (js/main.js, selftest)
})();
