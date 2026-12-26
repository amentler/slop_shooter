/* Selbsttest: was mit der Waffenstufe wächst und wie es wirkt – Schwenk der Suchstrahlen, Reichweite, Blitzketten, Rückstoß. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, M = SP.MODULES, G = SP.game, sys = G.sys, STILL = { speed: 0, ai: '', fire: null };
    const w = function (id, l) { return SP.buildWeapon(id + ':' + (l || 1)); };
    const start = function (mods, lvl) { SP.resetSave(); SP.save.ship = 'vanguard'; G.setTestMods(mods); G.testLvl(lvl || 1); G.start('test'); const D = G.dev(); D.S.enemies.length = 0; D.S.spT = 1e9; return D; };
    const ziel = function (D, dx, dy, o) { const e = D.spawnEnemy((o && o.typ) || 'drone', D.S.p.x + dx, D.S.p.y + dy); e.hp = e.maxhp = (o && o.hp) || 1e6; e.def = Object.assign({}, e.def, STILL); return e; };
    const lauf = function (D, s, f, hz) { hz = hz || 60; for (let i = 0; i < Math.round(s * hz); i++) { D.S.p.heat = 0; D.S.spT = 1e9; D.update(1 / hz); if (f) f(D.S); } };

    /* ---------- Schwenk ---------- */
    const strahl = Object.keys(M).filter(function (id) { const x = w(id); return x.form === 'beam' && x.aim && !x.rail && !x.charge && !x.wave && x.count === 1; })[0];
    const schwenk = function (hz) {
      const D = start([strahl]), a = ziel(D, -90, -200), b = ziel(D, 120, -260), as = []; lauf(D, 0.5, null, hz);
      const vor = D.S.beams[0].a, erst = Math.abs(vor - Math.atan2(a.y - D.S.beams[0].y, a.x - D.S.beams[0].x)) < 0.02;
      a.dead = true; let da = 0, max = 0, alt = vor, an = true;
      for (let i = 0; i < hz * 0.4; i++) { D.S.p.heat = 0; D.update(1 / hz); const q = D.S.beams[0]; if (!q) { an = false; break; } max = Math.max(max, Math.abs(q.a - alt)); alt = q.a; if (!da && Math.abs(q.a - Math.atan2(b.y - q.y, b.x - q.x)) < 0.01) da = (i + 1) / hz; as.push(q.a); }
      G.stop(); return { erst: erst, da: da, max: max, an: an };
    };
    const s60 = schwenk(60), s30 = schwenk(30);
    ok('W Suchstrahl schwenkt in ' + s60.da.toFixed(2) + ' s zum nächsten Ziel, statt zu springen, und bleibt an', s60.erst && s60.an && s60.da >= 0.1 && s60.da <= 0.17 && s60.max < 0.35);
    ok('W Schwenk dauert bei 30 Bildern je Sekunde gleich lang (' + s30.da.toFixed(2) + ' s)', s30.an && Math.abs(s30.da - s60.da) < 0.05);
    const D0 = start([strahl]), n1 = ziel(D0, -60, -200), n2 = ziel(D0, 60, -201); let wechsel = 0, last = null;
    lauf(D0, 1.5, function (S) { n1.y += Math.sin(S.t * 20) * 3; n2.y -= Math.sin(S.t * 20) * 3; const z = S.weapons[0].ziel; if (last && z !== last) wechsel++; last = z; });
    ok('W Suchstrahl bleibt bei seinem Ziel und flackert nicht zwischen zwei gleich nahen', wechsel === 0 && !!last); G.stop();
    /* Schaden gegen viele kleine Gegner: gleich viel wie ein Strahl, der sofort springt */
    const menge1 = function (T, seed) {
      const keep = SP.SCHWENK; SP.SCHWENK = T; const D = start([strahl], 4); D.S.weapons[0].crit = 0; D.S.crit = 0; let sum = 0; const hp = w(strahl, 4).dps * 0.25;
      lauf(D, 40, function (S) {
        S.enemies.forEach(function (e) { if (!e.zaehlt && e.dead) { e.zaehlt = 1; sum++; } });
        while (S.enemies.filter(function (e) { return !e.dead; }).length < 9) { seed = (seed * 16807) % 2147483647; const u = seed / 2147483647; seed = (seed * 16807) % 2147483647; const e = ziel(D, (u - 0.5) * 300, -120 - 300 * seed / 2147483647, { hp: hp }); e.zaehlt = 0; }
        S.coins && (S.coins.length = 0);
      });
      const n = D.S.kills; G.stop(); SP.SCHWENK = keep; return n;
    };
    const menge = function (T) { return [7, 99, 1234].reduce(function (s, x) { return s + menge1(T, x); }, 0); };
    const m0 = menge(0.0001), m1 = menge(SP.SCHWENK);
    ok('W Schwenken kostet gegen viele kleine Gegner höchstens 5 % (' + m1 + ' statt ' + m0 + ' Abschüsse)', m0 > 60 && m1 >= m0 * 0.95);

    /* ---------- Reichweite ---------- */
    const laenge = SP.flameReach, ids = Object.keys(M).filter(function (id) { return M[id].m.form === 'flame' && !M[id].m.charge; });
    const schlecht = ids.filter(function (id) { for (let l = 2; l <= 10; l++) { const a = w(id, l - 1), b = w(id, l); if (laenge(b) < laenge(a) - 1e-6 || laenge(b) > Math.max(540.01, laenge(w(id, 1))) || b.size < a.size) return true; } return Math.abs(laenge(w(id, 10)) / laenge(w(id, 1)) - 1.8) > 0.01; });
    const D2 = start(['flammenwerfer'], 10); let fern = 0; lauf(D2, 2.5, function (S) { S.pb.forEach(function (b) { if (b.form === 'flame') fern = Math.max(fern, S.p.y - b.y); }); }); G.stop();
    ok('W die Flamme im Flug ist so lang wie im Waffenblatt (' + Math.round(fern) + ' px)', Math.abs(fern / laenge(w('flammenwerfer', 10)) - 1.05) < 0.17);
    ok('W Flammen reichen je Stufe weiter, höchstens drei Viertel des Bilds (' + ids.length + ')' + (schlecht.length ? ': ' + schlecht.slice(0, 4).join(', ') : ''), ids.length > 5 && !schlecht.length);
    const fr = Object.keys(M).filter(function (id) { return M[id].m.form === 'front'; }), fs = fr.filter(function (id) { return w(id, 10).reach < w(id, 1).reach || (M[id].m.charge && w(id, 10).reach > w(id, 1).reach * 1.51); });
    ok('W Stoßwellen wachsen mit, aufladende nicht doppelt' + (fs.length ? ': ' + fs.slice(0, 3).join(', ') : ''), fr.length > 5 && !fs.length && w('stoss', 10).reach > w('stoss', 1).reach * 1.25);
    ok('W mehr Reichweite kostet keine Hitze', Math.abs(w('flammenwerfer', 10).heat - w('flammenwerfer', 1).heat) < 1e-6);

    /* ---------- Feuerzungen ---------- */
    const FL = SP.FLAMME, zu = ids.filter(function (id) { for (let l = 1; l <= 10; l++) { const g = w(id, l); if (g.rate !== (M[id].m.takt || FL.takt) || g.shown > FL.max || g.shown < 1 || (l > 1 && g.shown < w(id, l - 1).shown) || Math.abs(g.dps / (w(id, 1).dps * Math.pow(SP.LVL_DMG, l - 1)) - 1) > 1e-6) return true; } return false; });
    ok('W Flammen: gleichmäßiger Takt, höchstens ' + FL.max + ' Zungen je Reihe, Schaden je Sekunde wächst wie bei jeder Waffe' + (zu.length ? ': ' + zu.slice(0, 4).join(', ') : ''), !zu.length);
    const treffer = function (dt) { const rn = SP.rng; let sd = 5; SP.rng = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; const D = start(['flammenwerfer'], 10), e = ziel(D, 0, -110); D.S.weapons[0].crit = 0; for (let i = 0; i * dt < 6; i++) { D.S.p.heat = 0; D.S.spT = 1e9; D.update(dt); } const d = 1e6 - e.hp; G.stop(); SP.rng = rn; return d; };
    const t60 = treffer(1 / 60), t30 = treffer(1 / 30);
    ok('W Flammen treffen bei 30 und 60 Bildern gleich viel (' + Math.round(t60) + ' / ' + Math.round(t30) + ')', t60 > 0 && Math.abs(t30 / t60 - 1) < 0.1);

    /* ---------- Blitzketten ---------- */
    const kett = Object.keys(M).filter(function (id) { return M[id].m.chain; }), kf = kett.filter(function (id) { const z = w(id, 10).chain; for (let l = 2; l <= 10; l++) if (w(id, l).chain < w(id, l - 1).chain) return true; return w(id, 1).chain !== M[id].m.chain || z < 8 || z > 9; });
    ok('W Kettenblitz erreicht auf Stufe 10 neun bis zehn Gegner (' + kett.length + ' Waffen)' + (kf.length ? ': ' + kf.slice(0, 3).join(', ') : ''), kett.length > 20 && !kf.length);
    const D1 = start(['blase']), E = []; D1.S.weapons.forEach(function (x) { x.on = false; }); for (let i = 0; i < 12; i++) E.push(ziel(D1, -150 + i * 27, -300 + (i % 2) * 40)); D1.S.funken = []; D1.S.funkeT = 0;
    sys.jump(E[0], 100, 9, '#a86aff'); const L = E.slice(1).map(function (e) { return 1e6 - e.hp; }).filter(function (d) { return d > 0; }), F = D1.S.funken.slice();
    ok('W Kette trifft jeden einmal, der letzte bekommt 10 bis 15 % (' + L.map(Math.round).join(', ') + ')', L.length === 9 && E[0].hp === 1e6 && Math.abs(L[0] - 60) < 0.5 && L.every(function (d, i) { return !i || d < L[i - 1]; }) && L[8] >= 10 && L[8] <= 15);
    ok('W Kette springt sichtbar nacheinander, die Zahl der Bögen ist gedeckelt', F.length === 9 && F.every(function (f, i) { return !i || f.t > F[i - 1].t; }) && F[8].t - F[0].t < 0.35 && (function () { for (let i = 0; i < 30; i++) { D1.S.funkeT = 0; sys.jump(E[0], 1, 9, '#a86aff'); } return D1.S.funken.length <= SP.ZUSTAND.kette.max; })()); G.stop();

    /* ---------- Rückstoß ---------- */
    const fliegt = function (typ, x, y, mod, lvl) { const D = start([mod || 'stoss'], lvl), e = ziel(D, x, y, { typ: typ }), x0 = e.x, y0 = e.y; let n = 0; D.S.weapons.forEach(function (g) { g.fireT = 0; }); for (let i = 0; i < 150 && !n; i++) { D.S.p.heat = 0; D.update(1 / 60); if (e.kick) n = 1; } D.S.weapons.forEach(function (g) { g.on = false; }); D.S.fronts.length = 0; lauf(D, 1); const r = { x: e.x - x0, y: e.y - y0, l: Math.hypot(e.x - x0, e.y - y0), e: e }; G.stop(); return r; };
    const kl = fliegt('drone', 40, -170), mi = fliegt('spalter', 40, -170), gr = fliegt('panzer', 40, -170), k10 = fliegt('drone', 40, -170, 'stoss', 10);
    ok('W Rückstoß: klein ' + Math.round(kl.l) + ' px, mittel ' + Math.round(mi.l) + ', groß ' + Math.round(gr.l) + ', Stufe 10 ' + Math.round(k10.l), kl.l >= 60 && kl.l <= 110 && mi.l > kl.l * 0.35 && mi.l < kl.l * 0.65 && gr.l > 3 && gr.l < 20 && k10.l > kl.l * 1.3);
    ok('W Rückstoß zeigt weg vom Ursprung der Welle, nicht nur nach oben', kl.x > 8 && kl.y < -30 && fliegt('drone', -40, -170).x < -8);
    const rand = fliegt('drone', 160, -120, 'stoss', 10).e; ok('W Geschleuderte bleiben im Bild', rand.x <= SP.gfx.view.W - rand.r && rand.y >= 12);
    const muede = function () { const D = start(['stoss_welle']), e = ziel(D, 0, -200), W0 = []; const f = { w: Object.assign({}, D.S.weapons[0], { stoss: 80, crit: 0 }) }; for (let i = 0; i < 6; i++) { W0.push(e.kickN || 0); sys.stoss(e, 0, -1, f.w.stoss, 0); W0[i] = -e.kick.y; lauf(D, 0.15); } G.stop(); return W0; }();
    ok('W dichte Wellen schieben immer weniger (' + muede.map(Math.round).join(', ') + ')', muede[5] < muede[0] * 0.35 && muede.every(function (v, i) { return !i || v < muede[i - 1]; }));
    const Db = start(['stoss']), prall = [ziel(Db, 0, -200), ziel(Db, 0, -245)]; Db.S.weapons.forEach(function (x) { x.on = false; }); sys.stoss(prall[0], 0, -1, 80, 50); lauf(Db, 0.6);
    ok('W wer in einen Nachbarn geschleudert wird, schadet beiden einmal', Math.round(1e6 - prall[0].hp) === 15 && Math.round(1e6 - prall[1].hp) === 15); G.stop();
    const lade = fr.filter(function (id) { return M[id].m.charge && !M[id].m.fern && !M[id].m.homing && !M[id].m.wave; })[0], loesch = function (id) {
      const D = start([id]), S = D.S; let da = 0; lauf(D, 3, function () { S.eb.length = 0; }); S.weapons.forEach(function (x) { x.fireT = 0; x.ready = true; x.trig = true; });
      const b = sys.eShot(S.p.x, S.p.y - 190, -Math.PI / 2, 1, {}); b.vx = b.vy = 0; lauf(D, 1.6); da = S.eb.indexOf(b) >= 0; G.stop(); return !da;
    };
    ok('W die Schockwelle löscht kleine Gegnergeschosse, die Stoßwelle nicht', loesch(lade) && !loesch('stoss'));

    /* ---------- Anzeige ---------- */
    const g = function (id, l) { return SP.levelGain(id + ':' + l).map(function (x) { return x[1] + ' ' + x[0]; }).join(); }, bl = kett.filter(function (id) { return !M[id].m.charge && M[id].m.chain === 1; })[0];
    ok('W beim Aufwerten steht, was wächst (' + g('flammenwerfer', 1) + '; ' + g(bl, 1) + '; ' + g('stoss', 1) + ')', /% Range/.test(g('flammenwerfer', 1)) && /\+1 Jump/.test(g(bl, 1)) && /Range.*Knockback/.test(g('stoss', 1)) && !SP.levelGain('stoss:10').length && /gewinn/.test(SP.ui.h.gewinn('stoss:1')));
    G.setTestMods([]); G.testLvl(1); SP.resetSave();
  });
})();
