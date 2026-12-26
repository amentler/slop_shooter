/* Selbsttest: wilde Eigenschaften ab Stufe 7 (js/model/wild.js, js/game/wild.js) – Wirkung, Deckel, Ende der Ketten, Boss, Gegnerwaffen. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, M = SP.MODULES, G = SP.game, sys = G.sys, Q = SP.WILD, STILL = { speed: 0, ai: '', fire: null }, ZEUG = Object.keys(Q.text);
    const w = function (id, l) { return SP.buildWeapon(id + ':' + (l || 1)); };
    const start = function (mods, lvl) { SP.resetSave(); SP.save.ship = 'vanguard'; G.setTestMods(mods); G.testLvl(lvl || 1); G.start('test'); const D = G.dev(); D.S.enemies.length = 0; D.S.spT = 1e9; return D; };
    const ziel = function (D, x, y, o) { const e = D.spawnEnemy((o && o.typ) || 'drone', x, y); e.hp = e.maxhp = (o && o.hp) || 1e6; e.def = Object.assign({}, e.def, STILL); return e; };
    const lauf = function (D, s, f) { for (let i = 0; i < Math.round(s * 60); i++) { D.S.p.heat = 0; D.S.p.overheat = false; D.S.spT = 1e9; D.update(1 / 60); if (f) f(D.S); } };
    const stumm = function (D) { D.S.weapons.forEach(function (x) { x.on = false; }); };
    const erste = function (t, nicht) { return Object.keys(M).filter(function (id) { const x = w(id, 10).wild; return x && x[t] && !M[id].einzel && !(nicht || []).some(function (n) { return x[n]; }); })[0]; };
    const mit = {}; ZEUG.forEach(function (t) { mit[t] = erste(t, ZEUG.filter(function (x) { return x !== t; })) || erste(t); });

    /* ---------- Profil, Erbe, Ankündigung ---------- */
    ok('Z jede der sieben Eigenschaften hat eine Waffe (' + ZEUG.map(function (t) { return t + ': ' + mit[t]; }).join(', ') + ')', ZEUG.length === 7 && ZEUG.every(function (t) { return mit[t]; }));
    ok('Z erst ab Stufe 7, bis Stufe 10 stärker, Ketten höchstens drei Glieder', ZEUG.every(function (t) { return !w(mit[t], 6).wild && [7, 8, 9, 10].every(function (l) { const x = w(mit[t], l).wild; return x[t] && x.k === (l - 6) / 4 && x.glieder <= 3; }); }));
    const erb = SP.recipeList().filter(function (id) { const x = w(id, 7), a = x.wild || {}, s = (x.form === 'bullet' || x.form === 'orb') && !x.rail; const g = SP.waffeAus([M[id].kern].concat(M[id].element || [])), y = w(g, 7).wild || {}; return s && g !== id && !M[id].zusatz.some(function (z) { return z === 'mini' || z === 'kanone'; }) && ((y.durch && !a.durch) || (y.expl && !a.expl) || (y.kalt && !a.kalt)); });
    ok('Z jeder Zusatz lässt der Grundwaffe Durchschlag, Explosion und Eis; nur kleine Schüsse (Rapid Fire, Miniaturizer) explodieren zu klein für eine Kette' + (erb.length ? ': ' + erb.slice(0, 4).join(', ') : ''), !erb.length);
    ok('Z das Waffenblatt kündigt es schon auf Stufe 1 an', /From level 7:/.test(SP.ui.h.wild(mit.durch + ':1')) && SP.ui.h.wild(mit.durch + ':1').indexOf(Q.kurz.durch) > 0 && SP.ui.h.wildListe(mit.durch + ':1').indexOf(Q.text.durch) > 0 && Object.keys(M).every(function (id) { return SP.ui.h.wild(id + ':10').replace(/<[^>]+>/g, '').length <= 50; }) && /Fully unleashed/.test(SP.ui.h.wild(mit.durch + ':10')));

    /* ---------- Wirkung ---------- */
    const D1 = start([mit.durch], 10), S1 = D1.S; let r1 = 0, r0 = 0; for (let i = 0; i < 4; i++) ziel(D1, S1.p.x, S1.p.y - 90 - i * 50);
    lauf(D1, 1.5, function (S) { S.pb.forEach(function (b) { if (b.r0 && b.r / b.r0 > r1) { r1 = b.r / b.r0; r0 = b.r0; } }); }); G.stop();
    ok('Z Durchschlag: das Geschoss wächst, höchstens auf das 2,6-Fache (' + r1.toFixed(2) + ')', r1 > 1.4 && r1 <= 2.6001);

    const kette = function (l, setz) { const D = start([mit.expl], l), S = D.S, g = S.weapons[0]; stumm(D); const E = []; for (let i = 0; i < 8; i++) E.push(ziel(D, 40, 380 - i * 28, { hp: 1 })); S.p.x = 350; let n = 0;
      E[0].dead = true; sys.nachknall(g, E[0], 50, 1); lauf(D, 1.5); E.forEach(function (e, i) { if (i && e.dead) n++; }); const r = { n: n, rest: S.blasts.length }; G.stop(); return r; };
    const k7 = kette(7), k10 = kette(10);
    ok('Z Explosion: Tote explodieren weiter, auf Stufe 10 weiter als auf 7, dann ist Schluss (' + (0, mit.expl) + ': ' + k7.n + ', ' + k10.n + ')', k7.n >= 1 && k10.n > k7.n && k10.n < 7 && !k10.rest);

    const eis = function (l) { const D = start([mit.kalt], l), S = D.S, g = S.weapons[0]; stumm(D); const a = ziel(D, 200, 300, { hp: 1 }), b = ziel(D, 235, 300), c = ziel(D, 380, 300); sys.chill(a, 99, g); const gef = a.haltBy === 'eis' && a.haltT > 0; sys.damage(a, 5, false); lauf(D, 0.3); const r = { gef: gef, nah: b.hp < 1e6 && (b.chill > 0 || b.haltT > 0), eis: b.haltBy === 'eis', fern: c.hp < 1e6 }; G.stop(); return r; };
    const e6 = eis(6), e7 = eis(7), e10 = eis(10);
    ok('Z Eis: Gefrorene zerspringen, auf Stufe 10 friert der Nachbar sofort ein, auf Stufe 6 geschieht nichts', e6.gef && !e6.nah && e7.nah && !e7.eis && e10.eis && !e10.fern);

    const split = function (l) { const D = start([mit.streu], l); ziel(D, D.S.p.x, D.S.p.y - 130); let da = 0, zwei = 0; lauf(D, 3, function (S) { const x = S.pb.filter(function (b) { return b.splitter; }); da = Math.max(da, x.length); zwei = Math.max(zwei, x.filter(function (b) { return b.splitter === 1; }).length); }); G.stop(); return [da, zwei]; };
    const s6 = split(6), s7 = split(7), s10 = split(10);
    ok('Z Splitter: ab Stufe 7, höchstens ' + Q.splitter + ' zugleich (' + [s6[0], s7[0], s10[0]].join(', ') + ')', s6[0] === 0 && s7[0] > 0 && s10[0] > s7[0] && s10[0] <= Q.splitter);

    const D5 = start([mit.such], 10), S5 = D5.S; lauf(D5, 6); const kr = S5.pb.filter(function (b) { return b.kreist; }), weit = kr.every(function (b) { return Math.abs(b.x - S5.p.x) < 110 && Math.abs(b.y - S5.p.y) < 110; });
    const Z5 = [ziel(D5, 90, 150), ziel(D5, 300, 150)]; stumm(D5); lauf(D5, 1 / 60); const auf = kr.map(function (b) { return b.sturz; }); lauf(D5, 3);
    ok('Z Schwarm: ' + kr.length + ' kreisen ums Schiff und stürzen sich auf denselben Gegner', kr.length >= 3 && kr.length <= Q.kreis && weit && auf.every(function (z) { return z && z === auf[0]; }) && Z5[0].hp + Z5[1].hp < 2e6); G.stop();

    const D6 = start([mit.pendel], 10); let li = 999, re = 0, ru = 0; lauf(D6, 7, function (S) { let n = 0; S.pb.forEach(function (b) { if (b.rueck) { n++; li = Math.min(li, b.x); re = Math.max(re, b.x); } }); ru = Math.max(ru, n); }); G.stop();
    ok('Z Pendel: kehrt oben um und schwingt über fast die ganze Breite (' + Math.round(li) + ' bis ' + Math.round(re) + ', höchstens ' + ru + ')', li < 40 && re > SP.gfx.view.W - 40 && ru <= Q.rueck);

    const zug = function (l) { const D = start([mit.lade], l), S = D.S, g = S.weapons[0]; g.fireT = 0; g.ready = true; const a = sys.fireAngle(g, S.p.x, S.p.y), e = ziel(D, S.p.x + Math.cos(a) * 220 + 70, S.p.y + Math.sin(a) * 220), x0 = e.x, b = ziel(D, S.p.x + Math.cos(a) * 300 - 70, S.p.y + Math.sin(a) * 300); const bx = b.x; b.boss = true; if (g.wild) sys.sog(g, 0.1); const boss = Math.abs(b.x - bx); b.boss = false; g.sogT = 0; g.trig = true; lauf(D, 0.6); const r = [x0 - e.x, boss]; G.stop(); return r; };
    const z6 = zug(6), z10 = zug(10);
    ok('Z Aufladen: zieht kleine Gegner zur Schusslinie (' + Math.round(z10[0]) + ' px), Bosse nicht', Math.abs(z6[0]) < 1 && z10[0] > 30 && z10[1] === 0);

    /* ---------- Boss: gegen ein einzelnes Ziel kaum mehr Schaden ---------- */
    const rn = SP.rng, allein = function (id, wild) {
      let sd = 77; SP.rng = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      const D = start([id], 10), S = D.S, e = ziel(D, S.p.x, 150, { typ: 'panzer' }); S.weapons[0].crit = 0; if (!wild && S.weapons[0].wild) S.weapons[0].wild = null;
      lauf(D, 24, function (S) { S.weapons.forEach(function (g) { if (g.charge && g.ready) g.trig = true; }); }); const d = 1e6 - e.hp; G.stop(); SP.rng = rn; return d;
    };
    const boss = ZEUG.map(function (t) { const a = allein(mit[t], false), b = allein(mit[t], true); return [t, a ? b / a : 1]; });
    ok('Z ein einzelner Boss bekommt höchstens 10 % mehr (' + boss.map(function (x) { return x[0] + ' ' + x[1].toFixed(2); }).join(', ') + ')', boss.every(function (x) { return x[1] <= 1.1 && x[1] >= 0.9; }));

    /* ---------- Deckel und Gegner ---------- */
    const viele = Object.keys(M).filter(function (id) { return !M[id].einzel; }).map(function (id) { const x = w(id, 10).wild; return [id, x ? ZEUG.filter(function (t) { return x[t]; }).length : 0]; }).sort(function (a, b) { return b[1] - a[1]; })[0];
    const D8 = start([viele[0], viele[0], viele[0]], 10); let pb = 0, bl = 0; lauf(D8, 12, function (S) { S.weapons.forEach(function (g) { if (g.charge && g.ready) g.trig = true; }); while (S.enemies.filter(function (e) { return !e.dead; }).length < 24) ziel(D8, 30 + SP.rng() * 330, 60 + SP.rng() * 380, { hp: 30 }); pb = Math.max(pb, S.pb.length); bl = Math.max(bl, S.blasts.filter(function (q) { return q.glied; }).length); }); G.stop();
    ok('Z Deckel halten bei der Waffe mit den meisten Eigenschaften (' + viele.join(': ') + '; ' + pb + ' Geschosse, ' + bl + ' Folgeknalle)', viele[1] >= 3 && pb < 320 && bl <= Q.knall);
    const D9 = start(['blase'], 1), S9 = D9.S; stumm(D9); const feind = ziel(D9, 200, 200); let fremd = 0; [mit.streu, mit.expl, mit.pendel].forEach(function (id) { sys.salvo(w(id, 10), feind.x, feind.y, Math.PI / 2); }); lauf(D9, 2, function (S) { fremd += S.pb.length + S.blasts.length; });
    ok('Z Gegner mit denselben Waffen bekommen nichts davon', fremd === 0); G.stop();

    /* ---------- Kein Bildblitz ---------- */
    const FX = SP.fx, hell = Object.keys(M).filter(function (id) {
      const g = w(id, 10); FX.clear(); FX.mute(false); let max = 0; const b = { x: 200, y: 300, vx: 0, vy: -300, r: 6, form: g.form, color: g.color, c2: g.c2, c3: g.c3, rb: g.rb };
      FX.wucht(200, 300, Math.max(50, g.explode), b); FX.blast(200, 300, Math.max(40, g.explode), b); FX.folge(200, 300, 60, false, 150, 300); FX.folge(200, 300, 60, true, 200, 300); [1, 2, 3, 4].forEach(function (s) { FX.boom(200, 300, g.color, s); }); max = FX.bildblitz(); FX.clear(); return max > 0;
    });
    ok('Z keine Waffe hellt mit Treffern oder Explosionen das ganze Bild auf' + (hell.length ? ': ' + hell.slice(0, 3).join(', ') : ''), !hell.length);
    G.setTestMods([]); G.testLvl(1); SP.resetSave();
  });
})();
