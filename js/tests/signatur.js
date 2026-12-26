/* Selbsttest der Signaturwaffen (?selftest=1): Zusammensetzung, Beute, Händler, alte Stände, Angriffe der Bosse. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function signatur(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, M = SP.MODULES, LV = SP.LEVELS, Q = SP.SIGNATUR, keep = SP.rng;
    const idOf = function (b) { return Q[b].key.split(':')[0]; }, ids = LV.map(function (L) { return idOf(L.boss); });
    const saat = function (n) { SP.rng = function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; }; };

    ok('Y zehn verschiedene Signaturwaffen, jede von Anfang an fertig: Sie verbindet sich mit nichts, zwei gleiche ergeben die nächste Stufe', new Set(ids).size === LV.length && new Set(ids.map(function (i) { return M[i].name; })).size === LV.length && ids.every(function (id, i) {
      const f = M[id].from; return new Set(f).size === f.length && f.length >= 4 && M[id].einzel && SP.voll(id) && SP.weaponIds().every(function (x) { return !SP.fusionOf(id, x) && !SP.fusionOf(x, id); }) && SP.combine(id + ':1', id + ':1').key === id + ':2' && !SP.fusionRoutes(id).length && SP.gegnerTauglich(id) && SP.ARMS.boss[LV[i].boss][0] === Q[LV[i].boss].key;
    }));

    /* Stärke: gegen die beste selbst gebaute Waffe gleicher Art aus so vielen Teilen, wie man zu der Zeit hat (js/data/signatur.js) */
    const art = function (w) { return w.form + (w.charge ? '+' : '') + (w.homing ? '~' : '') + (w.rail ? 'r' : ''); }, bad = [], schuss = function (a) { return a.replace(/^orb|^bullet/, 'schuss'); };
    SP.signaturTabelle = ids.map(function (id, i) {
      const l = SP.dropMaxLvl(i + 1), w = SP.buildWeapon(id + ':' + l), n = i < 2 ? 3 : i < 7 ? 4 : 5; let best = null;
      Object.keys(M).forEach(function (o) { if (!SP.istWaffe(o) || M[o].einzel || SP.teileZahl(o) > n) return; const v = SP.buildWeapon(o + ':' + l); if (schuss(art(v)) === schuss(art(w)) && (!best || v.dps > best.dps)) best = v; });
      const k = w.dps / best.dps; if (k < 1 || k > 1.35) bad.push(id + ' ' + k.toFixed(2));
      return [LV[i].boss, M[id].name, l, art(w), w.dps, w.heat, best.id, best.dps, best.heat];
    });
    ok('Y Signaturwaffen sind 1- bis 1,35-mal so stark wie die beste selbst gebaute gleicher Art aus drei, vier oder fünf Teilen (' + SP.signaturTabelle.map(function (r) { return (r[4] / r[7]).toFixed(2); }).join(', ') + ')', !bad.length);

    /* Beute */
    SP.resetSave(); let gut = true, geld = [], n = 0;
    LV.forEach(function (L, i) {
      saat(i + 3); SP.save.bossw = {}; const a = SP.signaturBeute(L.boss, L.stufe); SP.save.bossw[L.boss] = 1; const b = SP.signaturBeute(L.boss, L.stufe);
      if (!a.sig || !b.sig || a.sig.lvl !== SP.dropMaxLvl(L.stufe) || a.sig.rate || a.sig.crit) gut = false;
      SP.save.bossw[L.boss] = 2; let z = 0, wert = 0, frueher = 0;
      for (let k = 0; k < 2000; k++) {
        const r = SP.signaturBeute(L.boss, L.stufe), ks = r.rest.slice(), w = r.sig ? [r.sig] : [];
        if (r.sig) { z++; if (!(SP.dropLevels(L.stufe)[r.sig.lvl - 1] > 0)) gut = false; }
        while (w.length < 2 && ks.length) w.push(SP.gegnerDrop(ks.splice(Math.floor(SP.rng() * ks.length), 1)[0], L.stufe));
        const vor = r.rest.slice(); for (let q = 0; q < 2; q++) { const x = SP.gegnerDrop(vor.splice(Math.floor(SP.rng() * vor.length), 1)[0], L.stufe); if (x) frueher += SP.sellValue(x.id + ':' + x.lvl); }
        w.forEach(function (x) { if (x) wert += SP.sellValue(x.id + ':' + x.lvl); });
      }
      if (z < 400 || z > 600) gut = false; n += z;
      geld.push([L.boss, Math.round(wert / 2000), L.reward, Math.round(frueher / 2000)]);
    });
    SP.signaturGeld = geld;
    ok('Y Beute: beim ersten Sieg sicher und in der höchsten Stufe der Mission, danach bei etwa einem Viertel, ohne Ausbau, nie über der erlaubten Stufe', gut);
    ok('Y Abfarmen lohnt nicht: Der mittlere Verkaufswert der Bossbeute liegt unter der Prämie der Mission oder unter dem der zwei Bosswaffen von früher (' + geld.map(function (g) { return Math.round(100 * g[1] / g[2]); }).join(', ') + ' %; früher ' + geld.map(function (g) { return Math.round(100 * g[3] / g[2]); }).join(', ') + ' %)', geld.every(function (g) { return g[1] < g[2] || g[1] < g[3]; }));

    /* Verkauf einzeln: [Boss, Signaturwaffe, Prämie, teuerste andere Bosswaffe, die zwei teuersten zusammen], je in höchster Stufe */
    const preis = LV.map(function (L, i) {
      const top = function (k) { const p = SP.parseKey(k); return SP.sellValue(p.id + ':' + Math.min(p.lvl, SP.dropMaxLvl(i + 1))); }, r = SP.ARMS.boss[L.boss].slice(1).map(top).sort(function (a, b) { return b - a; });
      return [L.boss, top(Q[L.boss].key), L.reward, r[0], r[0] + (r[1] || 0)];
    });
    ok('Y Verkauf: jede Signaturwaffe bringt höchstens etwa die Hälfte der Prämie (' + preis.map(function (p) { return p.join('/'); }).join(', ') + ')', preis.every(function (p) { return p[1] > 0 && p[1] <= 0.56 * p[2]; }));
    SP.resetSave(); SP.save.inv[ids[8] + ':9:2:1'] = 1; const u0 = SP.save.ups.rate, k0 = SP.save.ups.crit, c0 = SP.save.credits, v = SP.act.sell(ids[8] + ':9:2:1', 1);
    ok('Y Verkauf erstattet eingebaute Upgrades', v.ok && SP.save.ups.rate === u0 + 2 && SP.save.ups.crit === k0 + 1 && SP.save.credits - c0 === preis[8][1]);

    /* Teilen und Verkaufen; Zerlegen geht nicht; der Händler baut sie nicht */
    const gewinn = []; ids.forEach(function (id) { for (let l = 2; l <= SP.WEAPON_MAX_LVL; l++) if (2 * SP.sellValue(id + ':' + (l - 1)) > SP.sellValue(id + ':' + l) * 1.05) gewinn.push(id + ':' + l); });   // 5 %: Erlöse sind auf zwei Stellen gerundet
    ok('Y Teilen und Verkaufen bringt bei Signaturwaffen nie Gewinn, zerlegen lassen sie sich nicht' + (gewinn.length ? ': ' + gewinn.slice(0, 6).join(', ') : ''), !gewinn.length && ids.every(function (id) { return !SP.breakdown(id + ':3').unfuse; }));
    SP.resetSave(); SP.learn(ids[8]); SP.save.credits = 1e6; LV.forEach(function (L) { SP.save.completed[L.id] = true; });
    ok('Y auch wer sie kennt, kann sie nicht beim Händler bauen lassen', !SP.quote({ make: ids[8] + ':1' }).ok && !SP.act.build({ make: ids[8] + ':1' }).ok && SP.save.credits === 1e6);

    /* Laser und Flammenwerfer: ohne Händlerrezept ab Mission 2 an der Werkbank */
    SP.resetSave(); SP.save.completed[LV[0].id] = true; SP.save.unlocked = 2; SP.save.credits = 2500;
    const la = SP.act.research('strahl', 'licht'), fl = SP.act.research('strahl', 'flamme');
    ok('Y Laser und Flammenwerfer lassen sich nach Mission 1 erforschen, ohne etwas zu kaufen', la.id === 'laser' && la.fresh && fl.id === 'flammenwerfer' && fl.fresh && ['strahl', 'licht', 'flamme'].every(function (b) { return M[b].unlock <= 1 && M[b].price > 0; }));

    /* Spielstand */
    SP.importSave(JSON.stringify({ v: 4, eco: 9, arch: 1, fass: 1, credits: 5, unlocked: 3, completed: { [LV[0].id]: true, [LV[1].id]: true }, inv: { 'blase:1': 1 }, slots: ['blase:1'], offer: ['photon', 'strahl_licht_gewehr_streu', 'schmiedeschlag'] }));
    const alt = SP.bossStand(LV[0].boss) === 1 && SP.bossStand(LV[2].boss) === 0 && SP.signaturBeute(LV[0].boss, 1).sig, ang = SP.save.offer.slice();
    SP.act.collectWeapon(ids[0], 1); SP.act.collectWeapon(ids[5], 5);
    const da = SP.bossStand(LV[0].boss) === 2 && SP.bossStand(LV[5].boss) === 2 && SP.knows(ids[0]) && SP.save.had[ids[5]] && SP.knows(ids[5]); SP.importSave(SP.exportSave());
    ok('Y alte Stände: besiegte Bosse geben ihre Waffe beim nächsten Sieg sicher; Erbeutetes bleibt vermerkt', !!alt && da && SP.bossStand(LV[0].boss) === 2 && SP.bossStand(LV[5].boss) === 2 && SP.invCount(ids[5] + ':5') === 1);
    ok('Y laufende Angebote verlieren beim Laden Rezepte, die Gegner tragen', ang.every(function (id) { return !SP.nurBeute(id); }) && ang.length < 3 && ang.indexOf('photon') >= 0);

    /* Händler */
    const frei = []; let fremd = '';
    for (let k = 0; k < LV.length; k++) {
      SP.resetSave(); saat(k + 1); LV.slice(0, k).forEach(function (l) { SP.save.completed[l.id] = true; }); SP.save.unlocked = Math.min(LV.length, k + 1);
      for (let r = 0; r < 20; r++) SP.rollOffer().forEach(function (id) { if (SP.nurBeute(id)) fremd = id; });
      const offen = SP.recipeList().filter(function (id) { return !SP.nurBeute(id) && M[id].from.every(function (b) { return M[b].unlock <= k; }); }); frei.push(offen.length);
      if (SP.offer().length !== SP.RECIPE_OFFER.size) fremd = 'zu wenig in Mission ' + (k + 1);
    }
    SP.signaturFrei = frei;
    ok('Y Händler bietet nie ein Rezept an, das ein Gegner trägt, und hat in jeder Mission genug andere (' + frei.join(', ') + ')' + (fremd ? ': ' + fremd : ''), !fremd && frei.every(function (x) { return x >= 20; }) && !SP.nurBeute('laser') && !SP.nurBeute('flammenwerfer') && !SP.nurBeute('blase') && ids.every(SP.nurBeute));

    /* Rezeptliste */
    SP.resetSave(); SP.bossMerken('hydra', 1); SP.ui.show('werkstatt'); SP.ui.wsTab('meine');
    const el = document.querySelectorAll('.bossw .tile'), txt = el.length ? el[0].textContent : '';
    ok('Y Rezeptliste zeigt nur begegnete Bosse, unbekannte Waffen als Schattenriss', el.length === 1 && el[0].classList.contains('riss') && txt.indexOf('carried by Hydra') >= 0 && txt.indexOf('Hydra Bite') < 0); SP.ui.show('menu');

    /* Angriffe: jeder Boss, Vorform und volle Form */
    const fehl = [], zahl = [];
    LV.forEach(function (L, i) {
      [0.95, 0.5, 0.1].forEach(function (f, j) {
        SP.resetSave(); saat(i * 7 + j + 1); G.start(i); const D = G.dev(), S = D.S; S.queue.length = 0; S.qi = 0; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; sys.spawnBoss();
        const e = S.boss; let most = 0, kurz = 9; const arten = {};
        for (let k = 0; k < 40 * 60; k++) {
          S.p.inv = 1; S.p.tx = 200 + 150 * Math.sin(k / 47); e.hp = e.maxhp * f; const vor = S.eb.length; D.update(1 / 60);
          const neu = S.eb.filter(function (b) { return b.arm && b.arm.id === ids[i] && b.age < 0.02; }).length; most = Math.max(most, neu); if (neu) arten.s = 1;
          S.efronts.forEach(function (q) { if (q.w.id === ids[i]) { kurz = Math.min(kurz, q.warn); arten.f = 1; } }); S.ebeams.forEach(function (q) { if (q.w && q.w.id === ids[i]) { kurz = Math.min(kurz, q.warn); arten.b = 1; } if (q.style === 'arc') { kurz = Math.min(kurz, q.warn); arten.a = 1; } });
          if (vor > 1e4) break;
        }
        const g = e.sg || { zahl: 0, stark: 0 }; zahl.push(g.zahl);
        if (g.zahl < 1 || (j ? g.stark < 1 : g.stark > 0) || most > 5 || kurz < SP.ANSAGE.min.voll - 1e-9 || !Object.keys(arten).length) fehl.push(L.boss + ' ' + f + ': ' + g.zahl + '/' + g.stark + ' ' + most + ' ' + kurz);
        G.stop();
      });
    });
    ok('Y jeder Boss führt seine Signaturwaffe: Vorform in Phase 1, ab Phase 2 ganz, angekündigt, höchstens fünf Geschosse je Salve (' + zahl.join(' ') + ')' + (fehl.length ? ': ' + fehl.join(', ') : ''), !fehl.length);
    SP.rng = keep; SP.resetSave();
  });
  SP.selftests[SP.selftests.length - 1].fassung = 1;   // rechnet mit den zehn alten Missionen (js/main.js, selftest)
})();
