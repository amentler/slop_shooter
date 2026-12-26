/* Selbsttest „Drosseln" (?selftest=1): Feuerrate stellen, Besitz und Spielstände, Hitzewarnung, Vorwarnung am Ausbauknopf,
   Seiten der Knöpfe im Flug. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, near = t.near, tap = t.tap, act = SP.act, UI = SP.ui, keep = SP.exportSave(), q = function (x) { return document.querySelector(x); };
    const setz = function (inv, slots, ship) {
      SP.resetSave(); const s = SP.save; if (ship && !s.ships[ship]) SP.newShip(ship); if (ship) s.ship = ship;
      s.inv = inv; s.slots = s.slots.map(function (x, i) { return slots[i] || null; }); s.credits = 1e6; SP.fixSlots(); UI.ws.select(null); return s;
    };
    const V = 'blase_streu:2:4:1', Z = 'blase_streu:2:4:1:1', b = function (k) { return SP.buildWeapon(k, SP.shipStats('vanguard')); };
    /* Modell */
    let s = setz({ 'blase_streu:2:4:1': 2, 'blase:1': 1 }, [V]);
    const w0 = SP.sellValue(V), r = act.setRate(V, 1, 0), g = b(Z), e = b('blase_streu:2:1:1');
    ok('R Drosseln kostet nichts, trifft nur das gemeinte Exemplar und lässt Besitz und Wert', r.ok && r.key === Z && s.slots[0] === Z && s.inv[Z] === 1 && s.inv[V] === 1 && s.credits === 1e6 && s.ups.rate === 0 && SP.sellValue(Z) === w0);
    ok('R Schuss, Schaden und Hitze folgen der gestellten Stufe', near(g.rate, e.rate) && near(g.heat, e.heat) && near(g.dps, e.dps) && g.upRate === 1 && b(V).heat > g.heat);
    ok('R Zurück geht ebenso, höher als eingebaut nicht', !act.setRate(Z, 5, 0).ok && !act.setRate(Z, -1, 0).ok && !act.setRate('blase:1', 0, -1).ok && act.setRate(Z, 4, 0).key === V && s.inv[V] === 2 && !s.inv[Z]);
    act.setRate(V, 0, 0); const n0 = 'blase_streu:2:4:1:0'; s.ups.rate = 1;
    const up = SP.applyUp(n0, 'rate', 0), run = SP.raise(up, 0), ab = SP.removeUp(run, 'rate', 0);
    ok('R Ausbau und Stufe behalten die Stellung', up === 'blase_streu:2:5:1:1' && run === 'blase_streu:3:5:1:1' && ab === 'blase_streu:3:4:1:1' && s.slots[0] === ab && s.ups.rate === 1);
    const alt = s.ups.rate; SP.split(ab);
    ok('R Teilen, Fusion und Verkauf geben alle eingebauten Upgrades zurück', s.ups.rate === alt + 4 && s.inv['blase_streu:2'] === 2);
    /* Vorschlag zum Drosseln */
    { const H = 'blase_streu:4:9:0', F = 'flamme:3:6:0'; s = setz({ [H]: 2, [F]: 1, 'blase:1': 1 }, [H, F, H], 'vanguard');
      const vor = JSON.stringify(SP.save), D = SP.drosselVorschlag(), gleich = JSON.stringify(SP.save) === vor, L = function () { return SP.shipLoadout(SP.shipStats('vanguard')); }, H1 = function () { return SP.heatInfo(L(), SP.shipStats('vanguard')); }, voll = H1().secs;
      D.raten.forEach(function (r, i) { if (r !== null) act.setRate(s.slots[i], r, i); });
      const nach = H1(), dps = L().reduce(function (n, w) { return n + w.dps; }, 0), noch = SP.drosselVorschlag();
      let knapp = true;   // keine einzelne Waffe ließe sich noch eine Stufe schneller stellen
      D.raten.forEach(function (r, i) { if (r === null || r >= SP.parseKey(s.slots[i]).rate) return; const k = s.slots[i], nk = act.setRate(k, r + 1, i).key; if (H1().secs === Infinity) knapp = false; act.setRate(nk, r, i); });
      ok('R Vorschlag zum Drosseln: ändert nichts von selbst, hält danach Dauerfeuer, so schnell wie möglich', gleich && voll < 60 && D.aendert && D.haelt && nach.secs === Infinity && near(dps, D.dps) && D.dps < D.dpsVoll && knapp && !noch.aendert);
      s = setz({ 'blase:1:2:0:0': 1 }, ['blase:1:2:0:0'], 'vanguard'); const K = SP.drosselVorschlag();
      ok('R Vorschlag stellt unnötig gedrosselte Waffen wieder hoch; ohne Waffe bleibt er leer', K.raten[0] === 2 && K.aendert && K.haelt && (s.slots[0] = null, SP.drosselVorschlag().raten.every(function (r) { return r === null; }))); }
    { const K = ['blase_flamme_kanone_streu:4:10:10', 'blase_kanone_drohne:4:10:10', 'strahl_licht_streu_drohne:4:10:10', 'blase_drohne:7:10:10', 'blase_flamme_kanone:8:10:10'], I = {};
      K.forEach(function (k) { I[k] = 1; }); s = setz(I, [], 'aegis'); s.slots = s.slots.map(function (x, i) { return K[i] || null; }); const st = SP.shipStats('aegis'), ab = function (c, g) { const alt = SP.shipStats; SP.shipStats = function () { return Object.assign({}, alt.apply(this, arguments), { cool: c, energyGen: g }); }; const r = SP.drosselVorschlag(); SP.shipStats = alt; return r; };
      const viel = ab(1e4, 1e5), knapp = ab(290, 125), nie = ab(290, 1), heiss = ab(100, 1e5);
      ok('R Vorschlag beachtet auch den Strom: ist er der Engpass, wird für ihn gedrosselt, aber nie vergeblich', viel.grund === '' && viel.strom && knapp.grund === 'strom' && knapp.strom && knapp.haelt && knapp.dps < ab(290, 1e5).dps && nie.grund === 'hitze' && !nie.strom && nie.dps === ab(290, 1e5).dps && heiss.grund === 'hitze' && st.energyGen > 0); }
    /* Spielstände */
    s = setz({ 'blase_streu:2:4:1': 1, 'blase_streu:2:4:1:1': 2, 'blase:1': 1 }, [Z, V]);
    const x = SP.exportSave(), im = SP.importSave(x) && SP.save.inv[Z] === 2 && SP.save.inv[V] === 1 && SP.save.slots[0] === Z;
    SP.save.inv = { 'blase_streu:2:3:1:9': 1, 'blase_streu:2:3:1:x': 1, 'blase:1': 1 }; SP.save.slots[0] = 'blase_streu:2:3:1:9';
    const kaputt = SP.importSave(SP.exportSave()) && SP.save.inv['blase_streu:2:3:1'] >= 1 && Object.keys(SP.save.inv).reduce(function (n, k) { return n + SP.save.inv[k]; }, 0) === 3;
    ok('R Spielstand hält die Stellung; unsinnige Stellungen verlieren keine Waffe', im && kaputt);
    /* Warnung: Werte des Auftraggebers (Phantom, Attribute 6, Waffenkühler 4) über die Formel, nicht über feste Sekunden */
    ok('R Stufen der Hitzewarnung: keine, gelb über 20 s, rot bis 20 s', SP.heatStufe(Infinity) === 0 && SP.heatStufe(20.1) === 1 && SP.heatStufe(20) === 2 && SP.heatStufe(7.6) === 2);
    const st = { cool: 100 }, h = function (gen) { return SP.heatStufe(SP.heatInfo([{ on: true, heat: gen }], st).secs); };
    ok('R Warnstufe aus Hitze gegen Kühlung', h(100) === 0 && h(103) === 1 && h(106) === 2);
    /* Bedienung: heiße Waffe am Schiff, kein „mehr" */
    s = setz({ 'blase_streu:3:10:0': 1, 'blase:1': 1 }, ['blase_streu:3:10:0']); UI.show('menu'); UI.show('werkstatt'); UI.wsTab('lager');
    const zeile = function () { const el = q('.dock-stats .hz.heat'); return el ? el.textContent + (el.classList.contains('rot') ? ' rot' : '') : ''; };
    const secs = function () { return SP.heatInfo(SP.shipLoadout(SP.shipStats(s.ship)), SP.shipStats(s.ship)).secs; };
    const z0 = zeile(), stufe0 = SP.heatStufe(secs()), passt = function () { const n = SP.heatStufe(secs()), z = zeile(); return n ? /\d+ s/.test(z) && /rot$/.test(z) === (n > 1) && z.indexOf(n > 1 ? '!!' : '!') >= 0 : z === ''; };
    let gut = stufe0 > 0 && passt(), i = 10; tap('.dock-bay .sock[data-arg="0"]');
    while (i > 0 && gut) { gut = tap('.rate .rn-h:last-child') && passt(); i--; }
    const unten = q('.rate .rn-h:last-child').disabled && s.slots[0] === 'blase_streu:3:10:0:0', z1 = zeile();
    ok('R Regler im Waffenblatt: bis 0 und die Hitzewarnung folgt jedem Schritt', gut && unten && z1 !== z0);
    const run0 = s.run, hoch = function (x) { const r = q(x).getBoundingClientRect(); return r.width >= 44 && r.height >= 44; };
    ok('R Knopf Feuerrate: beide Hälften mindestens 44 px, der alte Regler ist weg', hoch('.rate .rn-h:first-child') && hoch('.rate .rn-h:last-child') && !q('.drossel') && document.querySelectorAll('[data-act="rateSet"]').length === 2);
    const offen = SP.shopOpen; SP.shopOpen = function () { return false; }; UI.render(); const zu = tap('.rate .rn-h:first-child') && s.slots[0] === 'blase_streu:3:10:0:1'; SP.shopOpen = offen;
    ok('R Drosseln geht auch, wenn der Händler zu ist (Station)', zu && s.run === run0);
    /* Plus: erst zurücknehmen (kostenlos, ohne Preis), dann kaufen; ein Doppeltipp rutscht nicht hinein */
    { s = setz({ 'blase_streu:1:3:0:1': 1, 'blase:1': 1 }, ['blase_streu:1:3:0:1']); s.credits = 50000; UI.render(); tap('.dock-bay .sock[data-arg="0"]');
      const uhr = Date.now; let jetzt = uhr() + 5000; Date.now = function () { return jetzt; };
      const P = '.rate .rn-h:first-child', f = function (c) { return document.querySelectorAll('.rate .rn-b .' + c).length; }, text = function () { return q(P).textContent; };
      const p1 = f('an') === 1 && f('zu') === 2 && /to 2/.test(text()) && !/◈/.test(text()) && tap(P) && tap(P) && s.slots[0] === 'blase_streu:1:3:0' && s.credits === 50000;
      const p2 = f('an') === 3 && !f('zu') && /◈/.test(text()) && !!q(P + '.kauf.ruht') && tap(P) && s.slots[0] === 'blase_streu:1:3:0' && s.credits === 50000;
      jetzt += 800; const p3 = tap(P) && s.slots[0] === 'blase_streu:1:4:0' && s.credits < 50000; Date.now = uhr;
      ok('R Plus nimmt erst die Drosselung zurück, ohne Preis und ohne Kosten; Kaufen geht erst nach kurzer Ruhe', p1 && p2 && p3);
      SP.shopOpen = function () { return false; }; UI.render(); const p4 = q(P).disabled && /Trader closed/.test(text()) && tap('.rate .rn-h:last-child') && s.slots[0] === 'blase_streu:1:4:0:3' && !q(P).disabled; SP.shopOpen = offen; UI.render();
      ok('R Händler zu: Kaufen nennt den Grund, Drosseln und Zurücknehmen gehen', p4); }
    s = setz({ 'flammenwerfer:3:4:2': 1, 'blase:1': 1 }, ['flammenwerfer:3:4:2', 'blase:1']); UI.render(); tap('.dock-bay .sock[data-arg="0"]'); const bl = q('#ws-detail');
    ok('R Waffe am Schiff: weder „Details" noch „Mehr", Ausbauen als Symbol, nichts zu rollen [' + bl.scrollHeight + '/' + bl.clientHeight + ']', !q('#ws-detail .s-foot') && !q('#ws-detail [data-act="sellW"]') && hoch('.raus') && bl.scrollHeight <= bl.clientHeight + 1);
    /* Vorwarnung: die Stufe suchen, deren Ausbau die Warnung verschlechtert */
    let treffer = 0, falsch = 0;
    for (let n = 0; n < 10; n++) {
      s = setz({ 'blase:1': 1 }, []); const key = SP.key('blase_streu', 3, n, 0); s.inv[key] = 1; s.slots[0] = key; UI.render(); tap('.dock-bay .sock[data-arg="0"]');
      const vor = SP.heatStufe(secs()); s.slots[0] = SP.key('blase_streu', 3, n + 1, 0); const nach = SP.heatStufe(secs()); s.slots[0] = key;
      const m = q('[data-act="upAdd"][data-arg^="rate|"] .ecken .hz.heat');
      if (nach > vor) treffer++; if (!!m !== nach > vor || (m && m.classList.contains('rot') !== nach > 1)) falsch++;
    }
    ok('R Knopf Feuerrate warnt vor dem Kauf genau dann, wenn der Ausbau die Stufe verschlechtert', treffer > 0 && !falsch);
    UI.ws.select(null); UI.show('menu'); SP.importSave(keep);
  });
})();
