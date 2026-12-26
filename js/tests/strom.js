/* Selbsttest „Strom" (?selftest=1): Energiemarke neben der Hitze, Vorwarnung an Geräten und Waffen, Verbrauch je Komponente.
   Die Schiffe sind die Prüffälle aus tools/balance/bal.js (Ausrüstung des Auftraggebers). t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, tap = t.tap, UI = SP.ui, H = UI.h, keep = SP.exportSave(), q = function (x) { return document.querySelector(x); };
    const setz = function (id, fit, wk, attrs, waffen) {
      SP.resetSave(); const s = SP.save; if (!s.ships[id]) SP.newShip(id); s.ship = id; s.credits = 1e7;
      SP.ATTRS.forEach(function (a) { s.ships[id].attrs[a.id] = (attrs[a.id] === undefined ? SP.attrMax(id, a.id) : attrs[a.id]) * SP.ATTR_PTS; });
      Object.keys(fit).forEach(function (k) { const e = {}, v = fit[k]; e[k] = Array.isArray(v) ? v[0] : SP.SHIPS[id][SP.EQ_SLOT[k]]; SP.devFit(id, e, Array.isArray(v) ? v[1] : v); });
      SP.devFit(id, {}, 1, wk); s.inv = {}; s.slots = s.slots.map(function (x, i) { const p = waffen[i] && SP.parseKey(waffen[i]); return p ? SP.invAdd(p.id, p.lvl, 1, p.rate, p.crit) : null; });
      UI.ws.select(null); UI.show('menu'); UI.show('werkstatt'); UI.wsTab('lager'); return s;
    };
    const bilanz = function () { const st = SP.shipStats(SP.save.ship); return SP.energieBilanz(st, SP.shipLoadout(st)); }, dauer = function () { const st = SP.shipStats(SP.save.ship); return SP.kampfStrom(st, SP.shipLoadout(st)).leerNach; }, kampf = function () { const st = SP.shipStats(SP.save.ship); return SP.kampfStrom(st, SP.shipLoadout(st)); }, marke = function () { return q('.dock-stats .hz.energy'); };
    const gelb = function () { const m = marke(), b = dauer(); return !!m && m.classList.contains('rot') === SP.heatStufe(b) > 1 && SP.heatStufe(b) > 0 && m.textContent.indexOf(Math.round(b) + ' s') > 0 && /!/.test(m.textContent); };
    const PH = ['phantom', { gen: 1, boost: 1, tractor: 1 }, 4, {}, ['blase_flamme_kanone_streu:3:10:7', 'blase_streu:2:0:10', 'laser:2']];
    const BW = [{ gen: [1, 4], cooler: 4, boost: 1, shield: 1 }, 4, { shield: 3, regen: 3 }, ['blase_flamme_kanone_streu:3:10:7', 'blase_kanone_drohne:2:3:3', 'strahl_licht_streu_drohne:2:3:3']];
    let s = setz.apply(null, PH);
    const a1 = gelb() && !!q('.dock-stats .hz.heat'), box = document.createElement('div');
    ok('E Prüffall Phantom, Generator 1: Energiemarke für Dauerfeuer neben der Hitze', a1);
    box.className = 'dock narrow'; box.style.cssText = 'position:fixed;left:0;top:0;width:360px;height:80px'; box.innerHTML = q('.dock-top').outerHTML; document.getElementById('panel-body').appendChild(box);
    const wo = function (x) { return box.querySelector(x).getBoundingClientRect(); }, r = wo('.hz.energy'), kl = wo('.hz.heat'), k = wo('.dock-test');
    ok('E Beide Marken stehen bei 360 px in einer Zeile neben dem Schießstand', Math.abs(kl.top - r.top) < 1 && kl.right < r.left && r.right <= k.left && k.right <= 360); box.remove();
    /* Tipp: Verbrauch */
    tap('.dock-stats'); const zeilen = document.querySelectorAll('#ws-detail .strom.teile .wb-r'), teile = bilanz().teile, f = [].map.call(zeilen, function (e) { return +e.dataset.f; });
    ok('E Tipp auf die Anzeige: Balken je Komponente, der größte zuerst, und der Satz nennt den Ausfall samt Abhilfe', zeilen.length === Object.keys(teile).filter(function (x) { return teile[x] > 0; }).length && f.every(function (x, i) { return !i || x <= f[i - 1]; }) && /shuts down for 2 s/.test(q('#ws-detail').textContent) && /Switch a weapon off/.test(q('#ws-detail').textContent));
    s = setz.apply(null, ['schildwall'].concat(BW)); const c1 = !!marke(), slot = 1, vor = JSON.stringify(s);
    SP.gearAdd('energie', 1, 1); SP.act.fitItem('energie:1', slot); UI.render();
    ok('E Prüffall Bollwerk bei voller Feuerrate: Generator 4 warnt, mit zweitem Generator Stufe 1 ohne Marke (' + dauer() + ')', c1 && vor !== '' && !marke() && dauer() === Infinity);
    /* Vorwarnung: den zweiten Generator herausnehmen verschlechtert, einsetzen nicht */
    const v0 = JSON.stringify([s.ships, s.slots]), d1 = /Power: (enough|tight|empty in \d+ s) → (tight|(empty in )?\d+ s)/.test(H.folgeZeile({ kind: 'gen', slot: slot, k: null })), d2 = H.folgeZeile({ kind: 'gen', slot: slot, k: 'energie:2' }) === '';
    ok('E Vorwarnung nur, wenn sich die Stufe verschlechtert; der Spielstand bleibt unberührt', d1 && d2 && JSON.stringify([s.ships, s.slots]) === v0);
    s = setz('vanguard', {}, 0, { hull: 0, shield: 0, speed: 0, regen: 0, agile: 0, cool: 0, cd: 0, energy: 0 }, ['blase:1']);
    const st = bilanz().leerNach === Infinity && !marke(); tap('.dock-stats'); const re = /enough power/.test(q('#ws-detail').textContent);
    ok('E Startschiff ohne Marke, das Blatt sagt, dass der Strom reicht', st && re);
    /* Geräte: jede Kombination aus Angebot und leerer Fassung zeigt die Marke genau dann, wenn die Rechnung es sagt */
    let treffer = 0, falsch = 0;
    for (let wk = 1; wk <= 4; wk++) {   // je größer die Waffenkühler, desto näher am Mangel; bei einem davon gibt ein Gerät den Ausschlag
    s = setz('vanguard', { boost: 1 }, wk, { hull: 0, shield: 0, speed: 0, regen: 0, agile: 0, cool: 0, cd: 0, energy: 0 }, ['blase:1', 'blase:1']);
    UI.wsTab('geraete');
    [].forEach.call(document.querySelectorAll('.dock-bay .gsock:not(.full)'), function (e) {
      const kind = e.dataset.kind, i = +e.dataset.slot; UI.ws.select(null); UI.render(); tap('.gsock[data-kind="' + kind + '"][data-slot="' + i + '"]');
      [].forEach.call(document.querySelectorAll('#ws-detail [data-act="gearBuy"]'), function (b) {
        const g = SP.gearKey(b.dataset.arg.split('|')[0], 1), l = s.ships.vanguard.fit[kind], a = kampf(); l[i] = g; const n = kampf(); l[i] = null; const soll = SP.stromStufe(n) > SP.stromStufe(a) || SP.stromFrueher(a.leerNach, n.leerNach);
        const m = b.closest('.gopt').querySelector('.hz.energy'); if (soll) treffer++; if (!!m !== soll) falsch++;
      });
    });
    }
    ok('E Angebote für leere Fassungen warnen vor dem Kauf genau dann, wenn der Strom danach nicht reicht (' + treffer + ', falsch ' + falsch + ')', treffer > 0 && !falsch);
    /* Geeicht an zwei gemessenen Schiffen (BALANCE.md 36): eine voll ausgebaute Vanguard ohne Generator fällt im Bosskampf aus, eine ausgebaute Falcon mit Generator 5 nicht */
    { const P = SP.pruefstand, F = SP.devForce; SP.devForce = true; P.betreten();
    const bau = function (schiff, waffen, kuehler, geraete) { P.setze({ schiff: schiff, waffen: waffen, kuehler: kuehler, geraete: geraete, punkte: SP.ATTRS.map(function (a) { return SP.attrMax(schiff, a.id) * SP.ATTR_PTS; }) }, true); return kampf(); };
    const vw = ['blase_kanone:3:4:10', 'stoss_kanone_gewehr_streu:3:5:10'], v2 = bau('vanguard', vw, [4, 4], { boost: ['schub:2'], shield: ['kapgen:2'] }), v4 = bau('vanguard', vw, [4, 4], { boost: ['schub:4'], shield: ['kapgen:4'] });
    const fo = [H.folgeZeile({ kind: 'boost', slot: 0, k: 'schub:5' }), H.folgeZeile({ kind: 'boost', slot: 0, k: 'schub:3' })]; P.setze(Object.assign(P.jetzt(), { geraete: { boost: ['schub:3'], shield: ['kapgen:3'] } }), true); const rot = SP.stromStufe(kampf()) === 2, gleich = H.folgeZeile({ kind: 'boost', slot: 0, k: 'schub:4' });
    const f4 = bau('falke', ['blase_kanone:4:5:10', 'stoss_kanone_gewehr_streu:3:6:10:4', 'hydrabiss:2:1:0:0'], [4, 4, 2], { gen: ['energie:5'], boost: ['schub:4', 'manoever:2'], shield: ['kapgen:4'], cooler: ['kuehler:4'], tractor: ['traktor:1'] });
    ok('E Geeicht: Vanguard ohne Generator, voll ausgebaut, ist rot und leer nach 12 bis 23 s (' + v4.leerNach.toFixed(1) + ', vor dem Ausbau ' + v2.leerNach.toFixed(1) + ')', SP.stromStufe(v4) === 2 && v4.leerNach >= 12 && v4.leerNach <= 23 && v2.leerNach > v4.leerNach + 3);
    ok('E Geeicht: Falcon mit Generator 5 reicht im Bosskampf, aber nur knapp (' + f4.bedarf.toFixed(1) + ' von ' + SP.shipStats('falke').energyGen.toFixed(1) + ')', f4.reicht && f4.knapp && SP.stromStufe(f4) === 1);
    ok('E Wird es bei gleicher Farbe früher leer, warnt der Kauf trotzdem und nennt die Zeit vorher und nachher (' + gleich.replace(/<[^>]*>/g, '') + ')', rot && /Power: empty in \d+ s → \d+ s/.test(gleich) && fo[1] === '');
    P.verlassen(); SP.devForce = F; }
    /* Bild ohne Dauer und das Rettungsnetz: Hitze, Energie und Schusszeit bleiben gültige Zahlen */
    { const G = SP.game, gut = function (S) { return [S.p.heat, S.p.energy, S.p.kuehl, S.p.hull, S.p.shield, S.p.x, S.p.y].concat(S.weapons.map(function (w) { return w.fireT; })).every(isFinite); };
    SP.resetSave(); G.start(0); let D = G.dev(), S = D.S, schuss = 0; const lauf = function (n) { for (let i = 0; i < n; i++) { D.update(1 / 60); schuss = Math.max(schuss, S.pb.length); } };
    D.update(0); lauf(60);
    ok('E Ein erstes Bild von 0 ms verdirbt weder Hitze noch Energie, die Waffen feuern', gut(S) && S.t > 0.99 && S.t < 1.01 && S.p.heat > 0 && schuss > 0 && !S.geheilt);
    G.start(0); D = G.dev(); S = D.S; G.sys.updatePlayer(0); const c1 = gut(S); schuss = 0;
    ['heat', 'energy', 'shield'].forEach(function (k) { S.p[k] = NaN; }); S.weapons[0].fireT = NaN; const x = D.spawnEnemy('panzer', 200, 200); x.hp = NaN; lauf(60);
    ok('E Rettungsnetz: ungültige Werte werden ersetzt, der Flug geht weiter und schießt', c1 && gut(S) && S.geheilt === 1 && schuss > 0 && isFinite(x.hp)); G.stop(); }
    UI.ws.select(null); UI.show('menu'); SP.importSave(keep);
  });
})();
