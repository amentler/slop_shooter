/* Selbsttest „Aufbau der Waffen" (?selftest=1): über alle Kombinationen aus Kern, Element und Zusätzen (js/data/weapons.js, js/model/catalog.js) – keine
   Eigenschaft ohne ihren Baustein, jeder Zusatz wirkt immer gleich, die Regeln des Verbindens, Namen und der Umbau alter Spielstände. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function aufbau(t) {
    const ok = t.ok, M = SP.MODULES, B = SP.BAU, F = SP.FORMER, keep = SP.exportSave(), W = function (id) { return SP.buildWeapon(id + ':1'); };
    SP.resetSave();
    const ids = Object.keys(M).filter(function (id) { return SP.istWaffe(id) && !M[id].einzel; }), st = SP.shipStats('vanguard'), hitze = function (w) { w.on = true; return SP.heatInfo([w], st).gen; };
    const profil = {}; ids.forEach(function (id) { const w = W(id); profil[id] = { w: w, h: hitze(w), k: w.dps / (M[id].start || 1) }; });
    const kurz = function (l) { return l.length ? ': ' + l.length + ', ' + l.slice(0, 5).join(', ') : ''; };

    /* ---------- Keine Eigenschaft ohne Baustein – und keine fehlt ---------- */
    const fremd = [], pruef = [
      ['Fächer', function (w) { return w.count > 1 || w.shown > 1 && w.form !== 'flame'; }, function (d, h) { return h('streu'); }], ['Zielen', function (w) { return w.aimR > 0; }, function (d, h) { return h('gewehr'); }],
      ['Lenken', function (w) { return w.homing || w.aim; }, function (d, h) { return h('drohne'); }], ['Schlangenlinie', function (w) { return w.wave; }, function (d, h) { return h('welle'); }],
      ['Aufladen', function (w) { return w.charge; }, function (d, h) { return h('lader'); }], ['Abprallen', function (w) { return w.prall; }, function (d) { return d.element === 'gummi'; }],
      ['Kälte', function (w) { return w.frost; }, function (d) { return d.element === 'eis'; }], ['Blitz', function (w) { return w.chain || w.hold; }, function (d) { return d.element === 'blitz'; }],
      ['Brand', function (w) { return w.burn; }, function (d) { return d.element === 'flamme'; }], ['Blenden', function (w) { return w.blend; }, function (d) { return d.element === 'licht' && d.kern === 'stoss'; }],
      ['Bomben', function (w) { return w.bomben; }, function (d, h) { return d.element === 'flamme' && d.kern === 'blase' && h('streu'); }], ['Ringwelle', function (w) { return w.ring; }, function () { return false; }]
    ];
    ids.forEach(function (id) { const d = M[id], w = profil[id].w, h = function (z) { return d.zusatz.indexOf(z) >= 0; }; pruef.forEach(function (p) { if (!!p[1](w) !== !!p[2](d, h)) fremd.push(p[0] + ' ' + id); }); });
    ok('AU keine der ' + ids.length + ' Waffen hat eine Eigenschaft ohne ihren Baustein, und keinem Baustein fehlt seine' + kurz(fremd), ids.length > 1400 && !fremd.length);
    const gestalt = ids.filter(function (id) { const d = M[id], a = W(SP.waffeAus([d.kern].concat(d.element || []))).form, b = profil[id].w.form; return a !== b && !(a === 'beam' && b === 'bullet' && d.zusatz.indexOf('kanone') >= 0 && d.zusatz.indexOf('gewehr') < 0); });
    ok('AU die Gestalt der Grundwaffe bleibt; nur Rapid Fire macht aus einem Dauerstrahl einzelne Pulse, aus einem Rohr' + kurz(gestalt), !gestalt.length && W('puls').count === 1 && W('puls').form === 'bullet' && W('lanze').form === 'flame' && W('lanze').arc < W('flammenwerfer').arc && SP.flameReach(W('lanze')) > SP.flameReach(W('flammenwerfer')));
    const takt = ids.filter(function (id) { const d = M[id]; if (d.zusatz.indexOf('kanone') < 0 || d.zusatz.indexOf('lader') >= 0) return false; const o = profil[SP.waffeAus(d.from.filter(function (b) { return b !== 'kanone'; }))].w, w = profil[id].w; return !(w.rate >= o.rate * 1.45) && !(o.form === 'beam' && w.form === 'bullet' && w.rate >= 5); });
    ok('AU Rapid Fire schießt immer in viel höherer Folge' + kurz(takt), !takt.length);

    /* ---------- Jeder Zusatz wirkt immer gleich ---------- */
    const schief = [], heiss = [];
    ids.forEach(function (id) { M[id].zusatz.forEach(function (z) {
      const a = profil[SP.waffeAus(M[id].from.filter(function (b) { return b !== z; }))], b = profil[id];
      if (Math.abs(b.k / a.k / F[z].dps - 1) > 0.02) schief.push(z + ' in ' + id + ' ' + (b.k / a.k).toFixed(2));
      if (z !== 'kanone' && b.h > a.h * 1.115) heiss.push(z + ' in ' + id + ' ' + (b.h / a.h).toFixed(2));
    }); });
    ok('AU jeder Zusatz bringt in jeder Waffe denselben Faktor an Schaden je Sekunde' + kurz(schief), !schief.length && B.zusatz.every(function (z) { return z === 'mini' || F[z].dps >= 1.25; }));
    ok('AU außer Rapid Fire kostet kein Zusatz mehr als ein Zehntel Hitze' + kurz(heiss), !heiss.length);
    const L = profil.laser, vgl = ['puls', 'strahl_licht_mini', 'strahl_licht_kanone_mini'].map(function (id) { return Math.round(100 * profil[id].w.dps / L.w.dps) + '/' + Math.round(100 * profil[id].h / L.h); }), nah = function (s, a, b) { const p = s.split('/'); return Math.abs(p[0] - a) <= 5 && Math.abs(p[1] - b) <= 5; };
    ok('AU Laser 100/100, mit Rapid Fire, Miniaturizer und beiden ' + vgl.join(', ') + ' (Schaden/Hitze); der kleine durchschlägt weniger', nah(vgl[0], 160, 170) && nah(vgl[1], 60, 35) && nah(vgl[2], 100, 60) && profil.strahl_licht_mini.w.pierce < L.w.pierce);

    /* ---------- Verbinden ---------- */
    const v = function (a, b) { const r = SP.verbinde(a, b); return r.id || r.why; }, soll = [
      ['blase', 'licht', 'photon'], ['strahl', 'licht', 'laser'], ['stoss', 'licht', 'stoss_licht'], ['blase', 'flamme', 'explosiv'], ['strahl', 'flamme', 'flammenwerfer'], ['stoss', 'flamme', 'stoss_flamme'],
      ['blase', 'blitz', 'elektroschuss'], ['strahl', 'blitz', 'lichtbogen'], ['stoss', 'blitz', 'stoss_blitz'], ['blase', 'eis', 'frostkugel'], ['strahl', 'eis', 'froststrahl'], ['stoss', 'eis', 'stoss_eis'],
      ['blase', 'gummi', 'blase_gummi'], ['strahl', 'gummi', 'strahl_gummi'], ['stoss', 'gummi', 'stoss_gummi'],
      ['laser', 'kanone', 'puls'], ['explosiv', 'gewehr', 'panzerbrecher'], ['flammenwerfer', 'gewehr', 'lanze'], ['explosiv', 'streu', 'streubomben'], ['laser', 'gewehr', 'rail'],
      ['strahl_licht_streu', 'blase', 'blase_licht_streu'], ['blase', 'strahl_licht_streu', 'blase_licht_streu'], ['strahl_licht_streu', 'flamme', 'strahl_flamme_streu'],   // Kern und Element werden ersetzt, Zusätze bleiben
      ['laser', 'blase_streu', 'strahl_licht_streu'], ['blase_streu', 'laser', 'blase_licht_streu'],   // zwei fertige Waffen: die erste bleibt die Grundwaffe
      ['licht', 'kanone', 'kern'], ['kanone', 'streu', 'kern'], ['licht', 'flamme', 'kern'], ['laser', 'licht', 'nichts'], ['puls', 'kanone', 'nichts'], ['blase', 'strahl', 'nichts']
    ], irrt = soll.filter(function (s) { return v(s[0], s[1]) !== s[2]; }).map(function (s) { return s[0] + '+' + s[1] + '=' + v(s[0], s[1]); });
    ok('AU Verbinden: feste Waffen, Ersetzen von Kern und Element, Grundwaffe und Gründe' + kurz(irrt), !irrt.length);
    const folge = ids.filter(function (id) { const z = M[id].zusatz; if (z.length < 2) return false; let a = SP.waffeAus([M[id].kern].concat(M[id].element || [])), b = M[id].kern; z.forEach(function (x) { a = SP.fusionOf(a, x); }); z.slice().reverse().forEach(function (x) { b = SP.fusionOf(b, x); }); if (M[id].element) b = SP.fusionOf(b, M[id].element); return a !== id || b !== id; });
    ok('AU die Reihenfolge der Bausteine spielt keine Rolle: vorwärts wie rückwärts entsteht dieselbe Waffe' + kurz(folge), !folge.length);
    const namen = {}, stumm = ids.filter(function (id) { const d = M[id], n = d.name.replace(/\u00ad/g, ''), da = namen[n]; namen[n] = 1; return !!da || /undefined/.test(n + d.desc) || !d.desc || d.desc.length < 20; });
    ok('AU jede Waffe hat einen eigenen Namen und eine Beschreibung' + kurz(stumm), !stumm.length && M.strahl_licht_streu.name === 'Scatter Laser' && M.strahl_licht_mini.name === 'Mini Laser');
    /* Lose Bausteine: verbinden ja, einbauen nein */
    SP.resetSave(); ['licht', 'kanone'].forEach(function (b) { SP.invAdd(b, 1, 1); }); SP.save.slots[2] = null; const e1 = SP.act.equip('licht:1', 2), e2 = SP.act.equip('kanone:1', 2);
    ok('AU lose Elemente und Zusätze lassen sich nicht einbauen', !e1.ok && e1.why === 'teil' && !e2.ok && SP.save.slots.indexOf('licht:1') < 0 && SP.save.slots.indexOf('kanone:1') < 0);

    /* ---------- Alte Spielstände ---------- */
    const alt = function (inv, slots, mehr) { return SP.importSave(JSON.stringify(Object.assign({ v: 4, eco: 9, arch: 1, fass: 1, start: 1, credits: 5, ship: 'vanguard', completed: {}, inv: inv, slots: slots }, mehr))) ? SP.save : null; };
    let s = alt({ 'kanone:3:2:1': 1, 'lader:2': 1, 'impuls:4': 1, 'hitze:2': 1, 'streu:1': 2, 'gummi:1': 1 }, ['kanone:3:2:1', 'lader:2', 'impuls:4', 'streu:1'], { recipes: { impuls: 1, prisma: 1 } });
    const slots = s.slots.slice(0, 4).join(), einmal = SP.exportSave(), zwei = SP.importSave(einmal) && SP.exportSave() === einmal; s = SP.save;
    ok('AU alter Stand: Stufen und Upgrades bleiben, Rezepte ziehen mit, lose Bausteine bleiben im Lager; zweites Laden ändert nichts [' + slots + ']', slots === 'blase_kanone:3:2:1,blase_lader:2,strahl_kanone:4,blase_streu:1' && s.inv['streu:1'] === 1 && s.inv['gummi:1'] === 1 && SP.knows('strahl_kanone') && SP.knows('strahl_licht_gewehr_streu') && zwei && Object.keys(s.inv).every(function (k) { return !!SP.parseKey(k); }));
    const leer = [{ 'licht:1': 1 }, { 'gewehr:2': 1 }, { 'eis:1': 1, 'flamme:1': 1 }].filter(function (inv) { const k = Object.keys(inv), q = alt(inv, [k[0]]); return !q || !SP.shipLoadout(SP.shipStats(q.ship)).length || !q.slots.some(function (x) { return x && SP.waffe(x); }); });
    ok('AU kein alter Stand steht danach ohne einbaubare Waffe da', !leer.length);

    SP.importSave(keep); SP.ui.show('menu');
  });
})();
