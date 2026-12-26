/* Selbsttest des Laufstands im Endlosmodus (?selftest=1; ENDLOS.md 8.2, Zeile END-1): Trennung von Kampagne und Lauf, Buchung
   genau einmal, Neuladen an jeder Stelle, alte und beschädigte Stände, Sold, Meilensteine, Niederlage ohne Ende, Bestwerte, Andenken. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, act = SP.act, LV = SP.LEVELS, Z = SP.ENDLOS_LAUF, L = SP.endlosLauf;
    const frei = function (n) { SP.resetSave(); for (let i = 0; i < n; i++) SP.save.completed[LV[i].id] = true; SP.save.unlocked = n + 1; SP.importSave(SP.exportSave()); return SP.save; };   // neu geladen: der Stand ist in seiner gültigen Form
    const reload = function () { return SP.importSave(SP.exportSave()); };   // wie Schließen und Öffnen der Seite
    const ohne = function () { const o = JSON.parse(SP.exportSave()); delete o.endlos; delete o.recipes; return o; };   // Kampagne ohne endlos und recipes
    const etappe = function (x) { const l = L(SP.endlosAktiv()); return act.endlosEtappe(Object.assign({ id: l.id, nr: l.nr, cr: 0, praemie: 0 }, x || {})); };
    const fort = function (art) { const l = L(art); return { id: l.id, nr: l.nr }; };
    const basis = Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from && !SP.MODULES[id].unlock; })[0];
    const W3 = SP.endlosW(3), sold3 = SP.endlosSold(3), rund = function (n) { return Math.round(n / SP.COINS.round) * SP.COINS.round; };

    /* Freischaltung und Zahlen */
    frei(2); const a1 = !SP.endlosFrei() && act.endlosStart('neu').why === 'locked' && act.endlosStart('schiff').why === 'locked';
    frei(3);
    ok('EL Freischaltung nach Mission 3; unbekannte Art scheitert', a1 && SP.endlosFrei() && act.endlosStart('quer').why === 'none' && act.endlosBetreten('neu').why === 'none' && SP.endlosAktiv() === null);
    ok('EL Zahlen: W(G) = 20 000 × 1,65^(G−1) bis G 10, Sold 1,5 % davon, Meilenstein 10 % bzw. 12 %', SP.endlosW(1) === 20000 && W3 === rund(20000 * 1.65 * 1.65) && SP.endlosW(14) === SP.endlosW(10) && SP.endlosW(4.5) > SP.endlosW(4) &&
      sold3 === rund(0.015 * W3) && SP.endlosMeilPraemie(3) === rund(0.1 * W3) && SP.endlosMeilPraemie(3, true) === rund(0.12 * W3) && Z.startkasse === 5000 && Z.soldMax === 25 && Z.meil.join() === '5,10,15,20,25,30');
    ok('EL Sold: fünf Etappen von null samt Meilenstein bringen der Kampagne weniger als die Siegprämie der zuletzt geschafften Mission', SP.LEVELS.every(function (l, i) {
      const c = i + 1; return c < Z.ab || 5 * SP.endlosSold(c) + SP.endlosMeilPraemie(c, true) < l.reward; }));

    /* normalize gibt einen Stand zurück, ohne den aktiven zu setzen */
    { const vor = SP.save, m = SP.moved, x = SP.normSave({ v: 4, eco: 1, credits: 9, fass: 1, arch: 1 }), y = SP.normSave(null);
      ok('EL SP.normSave liefert einen Stand, ohne SP.save, SP.root oder die Hinweise des Ladens zu ändern', SP.save === vor && SP.root === vor && SP.moved === m && x !== vor && x.credits === 9 && !x.endlos && y.credits === SP.START_CREDITS && !!vor.endlos); }

    /* Start von null */
    { const w = frei(3); w.credits = 77777; SP.invAdd('laser', 2, 1);
      const r = act.endlosStart('neu'), s = SP.save, l = L('neu');
      ok('EL von null: eigener Stand mit Vanguard ohne Attribute, der Startausrüstung und 5 000 Credits; die Kampagne bleibt SP.root', r.ok && r.nr === 1 && SP.root === w && s !== w && s === l.stand && SP.endlosAktiv() === 'neu' &&
        s.credits === 5000 && s.ship === 'vanguard' && Object.keys(s.ships).join() === 'vanguard' && SP.ATTRS.every(function (a) { return s.ships.vanguard.attrs[a.id] === 0; }) &&
        JSON.stringify(s.inv) === JSON.stringify(SP.START_GEAR.reduce(function (o, k) { o[k] = 1; return o; }, {})) && !s.endlos && !('kapsel' in l) && l.c === 3 && l.seed >= 0 && w.credits === 77777 && w.inv['laser:2'] === 1);
      ok('EL von null: abgeschlossene Missionen zählen als geschaffte Etappen ÷ 2', SP.completedCount() === 0 && etappe().ok && SP.completedCount() === 0 && etappe().ok && SP.completedCount() === 1 && act.endlosVerlassen().ok && SP.completedCount() === 3 && SP.save === w); }

    /* Ein ganzer Lauf von null lässt die Kampagne unberührt */
    { const w = frei(3); w.credits = 50000; SP.invAdd('gewehr', 3, 2); SP.newShip('phantom'); act.collectUp('crit');
      const vor = ohne(); let plus = 0, alle = true;
      act.endlosStart('neu');
      act.collectWeapon('laser', 2); act.collectUp('rate'); act.collectAttr('vanguard', 'hull'); act.collectWing();
      SP.save.credits = 900000; const kauf = act.buyWeapon(basis), schiff = act.buyShip('phantom'), kasse = SP.save.credits;
      for (let i = 1; i <= 6; i++) {
        if (i === 3) alle = alle && act.endlosNiederlage(Object.assign({ cr: 40 }, fort('neu'))).hier === 1;
        const r = etappe({ cr: 1000, praemie: 500, gef: 1 + i * 0.35, kills: 30, pkt: 3000, t: 70, funde: 2, boss: i === 5 });
        alle = alle && r.ok && r.et === i && r.sold === sold3 && r.meil.length === (i === 5 ? 1 : 0);
        plus += r.sold + r.meil.reduce(function (a, m) { return a + m.cr; }, 0);
      }
      const lauf = L('neu'), k1 = SP.save.credits === kasse + 40 + 6 * 1500 && lauf.sum.et === 6 && lauf.sum.sold === 6 * sold3 && lauf.sum.bosse === 1 && lauf.sum.kills === 180 && lauf.sum.tode === 1;
      const ende = act.endlosEnde(), k2 = ende.ok && ende.andenken && ende.et === 6 && SP.save === w && L('neu').zu && act.endlosAndenken(null).ok && L('neu') === null;
      const nach = ohne(); vor.credits += plus;
      ok('EL ganzer Lauf von null: die Kampagne ohne endlos und recipes ist Zeichen für Zeichen gleich, abgesehen von Sold und Meilenstein', alle && kauf.ok && schiff.ok && k1 && k2 && plus === 6 * sold3 + SP.endlosMeilPraemie(3) && JSON.stringify(nach) === JSON.stringify(vor)); }

    /* Buchung genau einmal */
    { const w = frei(3); act.endlosStart('neu');
      const m = Object.assign({ cr: 700, praemie: 300, gef: 1 }, fort('neu')), r1 = act.endlosEtappe(m), s1 = SP.exportSave(), r2 = act.endlosEtappe(m), s2 = SP.exportSave();
      const fremd = act.endlosEtappe({ id: 'fremd', nr: 2, cr: 9 }), frueh = act.endlosEtappe({ id: m.id, nr: 3, cr: 9 }), bank = act.endlosBank({ id: m.id, nr: 1, cr: 9 }), tod = act.endlosNiederlage({ id: m.id, nr: 1, cr: 9 });
      act.endlosVerlassen(); const aus = act.endlosEtappe({ id: m.id, nr: 2, cr: 9 });
      ok('EL zweimaliges Buchen derselben Etappe ändert nichts; fremde id, falsche nr und ein nicht betretener Lauf buchen nicht', r1.ok && r1.kasse === 1000 && r1.nr === 2 && !r2.ok && r2.why === 'nr' && s1 === s2 &&
        [fremd, frueh, bank, tod].every(function (r) { return !r.ok && r.why === 'nr'; }) && aus.why === 'aus' && SP.exportSave() === s1 && L('neu').nr === 2 && L('neu').stand.credits === 6000 && w.credits === SP.START_CREDITS + sold3); }

    /* Neuladen an jeder Stelle der Schleife */
    { const w = frei(3), c0 = w.credits; act.endlosStart('neu');
      const n1 = reload() && SP.save === SP.root && SP.endlosAktiv() === null && L('neu').nr === 1 && L('neu').stand.credits === 5000 && act.endlosBetreten('neu').ok && SP.save === L('neu').stand;   // Start
      act.collectWeapon('laser', 2); act.collectUp('rate'); const b1 = act.endlosBank(Object.assign({ cr: 300 }, fort('neu')));
      const n2 = b1.total === 300 && reload() && act.endlosBetreten('neu').ok && SP.invCount('laser:2') === 1 && SP.save.ups.rate === 1 && SP.save.credits === 5300 && L('neu').paid === 300 &&   // Flug
        act.endlosBank(Object.assign({ cr: 200 }, fort('neu'))).total === 0 && act.endlosBank(Object.assign({ cr: 450 }, fort('neu'))).total === 150 && SP.save.credits === 5450;
      const e1 = etappe({ cr: 500, praemie: 100 }), w1 = act.endlosWahl(1);
      const n3 = e1.kasse === 150 && w1.ok && reload() && L('neu').nr === 2 && L('neu').wahl === 1 && L('neu').paid === 0 && act.endlosBetreten('neu').ok && SP.save.credits === 5600 && SP.invCount('laser:2') === 1;   // Station
      SP.save.credits = 500000; const kauf = act.buyWeapon(basis), rest = SP.save.credits, mitte = SP.root.credits;
      const n4 = kauf.ok && rest < 500000 && reload() && SP.root.credits === mitte && mitte === c0 + sold3 && act.endlosBetreten('neu').ok && SP.save.credits === rest && SP.invCount(kauf.key) >= 1;   // Werkstatt
      for (let i = 0; i < 4; i++) etappe();
      const ende = act.endlosEnde('neu');
      const n5 = ende.andenken && reload() && L('neu').zu === true && SP.endlosAktiv() === null && SP.endlosAndenken().some(function (x) { return x.key === 'laser:2'; }) &&   // Auswertung
        act.endlosBetreten('neu').why === 'none' && act.endlosStart('neu').why === 'andenken' && act.endlosAndenken('laser:2').ok && SP.save.inv['laser:2'] === 1 && L('neu') === null && reload() && SP.save.inv['laser:2'] === 1;
      ok('EL Neuladen behält alle Funde: Start ' + n1 + ', Flug ' + n2 + ', Station ' + n3 + ', Werkstatt ' + n4 + ', Auswertung ' + n5, n1 && n2 && n3 && n4 && n5); }
    { const w = frei(3), c0 = w.credits; const r = act.endlosStart('schiff');
      act.collectWeapon('laser', 2); const e1 = etappe({ cr: 100, praemie: 50, gef: 2.5 });
      ok('EL mit meinem Schiff: Funde und Credits gehören sofort der Kampagne, kein Sold; Neuladen und Fortsetzen', r.ok && SP.save === SP.root && SP.endlosAktiv() === 'schiff' && e1.ok && e1.sold === 0 && w.inv['laser:2'] === 1 && w.credits === c0 + 150 &&
        reload() && SP.endlosAktiv() === null && SP.save.inv['laser:2'] === 1 && SP.save.credits === c0 + 150 && L('schiff').nr === 2 && !L('schiff').stand && act.endlosBetreten('schiff').ok && etappe().et === 2); }

    /* Alte Stände, Export und Import */
    { frei(3); const o = JSON.parse(SP.exportSave()); delete o.endlos; const a = SP.importSave(JSON.stringify(o)), e = SP.save.endlos;
      const alt = SP.importSave(JSON.stringify({ v: 3, eco: 1, credits: 77, completed: { [LV[0].id]: true, [LV[1].id]: true, [LV[2].id]: true } }));
      ok('EL alter Stand ohne endlos lädt mit Vorgabewerten; nach Mission 3 ist der Modus sofort offen', a && e && e.v === 1 && e.lauf.schiff === null && e.lauf.neu === null && e.meil.neu === 0 && e.best.schiff.n === 0 && alt && SP.save.credits === 77 && SP.endlosFrei() && SP.endlosOffen().length === 0 && act.endlosStart('neu').ok); }
    { frei(3); act.endlosStart('neu'); act.collectWeapon('laser', 2); etappe({ cr: 250 }); act.endlosStart('schiff'); etappe(); etappe();
      const ids = [L('neu').id, L('schiff').id], text = SP.exportSave();
      SP.resetSave(); const leer = SP.endlosOffen().length === 0 && SP.endlosAktiv() === null;
      ok('EL Export und Import erhalten beide Läufe; sie ruhen nebeneinander', leer && SP.importSave(text) && L('neu').id === ids[0] && L('neu').nr === 2 && L('neu').stand.credits === 5250 && L('neu').stand.inv['laser:2'] === 1 && L('schiff').id === ids[1] && L('schiff').nr === 3 &&
        SP.endlosOffen().length === 2 && act.endlosBetreten('neu').ok && act.endlosBetreten('schiff').ok && SP.save === SP.root && act.endlosBetreten('neu').ok && SP.endlosAktiv() === 'neu'); }
    { frei(3); act.endlosStart('neu'); const o = JSON.parse(SP.exportSave());
      o.endlos.lauf.neu.stand.inv = { 'gibtsnicht:1': 2, 'laser:2': 1 }; o.endlos.lauf.neu.stand.slots = ['gibtsnicht:1']; o.endlos.lauf.neu.stand.ship = 'geisterschiff'; o.endlos.lauf.neu.weg = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; o.endlos.meil.neu = 12; o.endlos.best.neu = { et: -4, schiff: 'x', slots: ['laser:2', 'quatsch'] };
      const a = SP.importSave(JSON.stringify(o)), s = L('neu') && L('neu').stand, b = SP.endlosBest('neu');
      ok('EL unbekannte Waffe oder unbekanntes Schiff im Lauf: umgerechnet wie beim Hauptstand, Zahlen begrenzt', a && s && s.ship === 'vanguard' && !s.inv['gibtsnicht:1'] && s.inv['laser:2'] === 1 && s.slots.indexOf('gibtsnicht:1') < 0 && L('neu').weg.length === Z.wegMax && SP.save.endlos.meil.neu === 10 &&
        b.et === 0 && b.schiff === '' && b.slots[0] === 'laser:2' && b.slots[1] === null); }

    /* Im echten Speicher: geschrieben wird immer die Kampagne; ein beschädigter Lauf entfällt allein. Der Speicher wird zurückgestellt. */
    { const ro = SP.saveReadonly, KEY = SP.META.saveKey, KL = KEY + SP.META.brokenSuffix + '-lauf', kept = [localStorage.getItem(KEY), localStorage.getItem(KL)];
      let p = false, d = false, d2 = false, d3 = false;
      try {
        SP.saveReadonly = false; localStorage.removeItem(KL);
        const w = frei(3); w.credits = 4321; act.endlosStart('neu'); act.collectUp('rate');
        const g = JSON.parse(localStorage.getItem(KEY));
        p = g.credits === 4321 && g.ups.rate === 0 && g.endlos.lauf.neu.stand.ups.rate === 1 && g.endlos.lauf.neu.stand.credits === 5000 && !g.endlos.lauf.neu.stand.endlos;
        act.endlosStart('schiff'); etappe({ gef: 2.5 });
        const vor = JSON.stringify(ohne()), o = JSON.parse(SP.exportSave());
        o.endlos.lauf.neu = { id: 'x', seed: 1, nr: 2, stand: 'kaputt' };
        localStorage.setItem(KEY, JSON.stringify(o)); SP.load();
        d = SP.endlosDefekt() !== null && SP.endlosDefekt().indexOf('kaputt') > 0 && L('neu') === null && L('schiff') && L('schiff').nr === 2 && SP.endlosBest('schiff').et === 1 && SP.endlosBest('neu').n === 1 && JSON.stringify(ohne()) === vor && SP.save.credits === 4321;
        o.endlos.lauf = 'weg'; localStorage.setItem(KEY, JSON.stringify(o)); SP.load();
        d2 = SP.endlosDefekt().indexOf('weg') > 0 && L('schiff') === null && SP.endlosBest('schiff').et === 1 && JSON.stringify(ohne()) === vor;
        o.endlos = 17; localStorage.setItem(KEY, JSON.stringify(o)); SP.load();
        d3 = SP.endlosDefekt().indexOf('17') > 0 && SP.endlosBest('schiff').et === 0 && JSON.stringify(ohne()) === vor && act.endlosDefektWeg().ok && SP.endlosDefekt() === null && act.endlosStart('neu').ok;
      } finally {
        SP.saveReadonly = ro;
        [KEY, KL].forEach(function (k, i) { if (kept[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, kept[i]); });
      }
      ok('EL im Lauf von null schreibt SP.persist die Kampagne samt Lauf', p);
      ok('EL absichtlich zerstörter Lauf: nur er entfällt, sein Rohtext ist aufgehoben, die Kampagne und der andere Lauf laden unverändert (' + [d, d2, d3].join() + ')', d && d2 && d3); }

    /* Offener Einsatz der Kampagne */
    { frei(3); act.stageEnd({ idx: 1, st: 0, credits: 0 });
      const s1 = act.endlosStart('schiff'), n1 = act.endlosStart('neu'); act.endlosVerlassen(); act.runQuit(LV[1].id);
      const s2 = act.endlosStart('schiff'); act.endlosVerlassen(); act.stageEnd({ idx: 1, st: 0, credits: 0 });
      ok('EL bei offenem Einsatz scheitert schiff mit einsatz (Start und Fortsetzen), neu ist immer erlaubt', !s1.ok && s1.why === 'einsatz' && n1.ok && s2.ok && act.endlosBetreten('schiff').why === 'einsatz' && SP.endlosAktiv() === null && act.endlosBetreten('neu').ok); }

    /* Sold und Meilensteine */
    { const w = frei(3), c0 = w.credits; act.endlosStart('neu'); let n = 0, sum = 0, m = [];
      for (let i = 1; i <= 27; i++) { const r = etappe(); if (r.sold) n++; sum += r.sold; r.meil.forEach(function (x) { sum += x.cr; m.push(x); }); }
      const rez = m.every(function (x) { return x.rezept && w.recipes[x.rezept] === 1 && SP.save.recipes[x.rezept] === 1 && x.cr === SP.endlosMeilPraemie(3); }), versch = m.map(function (x) { return x.rezept; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).length;
      ok('EL Sold je geschaffter Etappe, höchstens 25 je Lauf; Meilensteine 5 bis 25 mit je einem unbekannten Rezept für beide Stände', n === 25 && m.map(function (x) { return x.m; }).join() === '5,10,15,20,25' && rez && versch === 5 && w.credits === c0 + sum && sum === 25 * sold3 + 5 * SP.endlosMeilPraemie(3) && w.endlos.meil.neu === 25 && SP.endlosMeilNaechster('neu') === 30);
      act.endlosEnde(); act.endlosAndenken(null); act.endlosStart('neu'); let noch = 0;
      for (let i = 1; i <= 10; i++) noch += etappe().meil.length;
      act.endlosEnde(); act.endlosAndenken(null); act.endlosStart('schiff'); let eigen = [];
      for (let i = 1; i <= 5; i++) eigen = eigen.concat(etappe().meil);
      SP.recipeList().forEach(function (id) { w.recipes[id] = 1; }); L('schiff').nr = 16; const c1 = w.credits, tief = etappe();
      ok('EL Meilensteine je Art einmalig; sind alle Rezepte bekannt, 75 % von W(C); übersprungene zählen mit der Etappe darüber', noch === 0 && eigen.length === 1 && eigen[0].m === 5 && tief.meil.map(function (x) { return x.m; }).join() === '10,15' &&
        tief.meil.every(function (x) { return x.rezept === null && x.cr === SP.endlosMeilPraemie(3, true); }) && w.credits === c1 + 2 * SP.endlosMeilPraemie(3, true) && w.endlos.meil.schiff === 15 && w.endlos.meil.neu === 25); }

    /* Niederlage: Der Lauf geht immer weiter, die Münzen der erneut geflogenen Etappe zählen wieder voll */
    { frei(3); act.endlosStart('neu'); act.endlosBank(Object.assign({ cr: 300 }, fort('neu')));
      const t1 = act.endlosNiederlage(Object.assign({ cr: 500, kills: 7 }, fort('neu'))), l = L('neu');
      const k1 = t1.ok && t1.hier === 1 && t1.total === 200 && l.nr === 1 && l.sum.tode === 1 && l.paid === 0 && SP.save.credits === 5500 && SP.endlosAktiv() === 'neu';
      const b2 = act.endlosBank(Object.assign({ cr: 100 }, fort('neu'))), e1 = etappe({ cr: 400 }), k2 = b2.total === 100 && e1.kasse === 300 && l.hier === 0 && SP.save.credits === 5900;
      const cN = SP.save.credits, cW = SP.root.credits, best = SP.endlosBest('neu').et; let k3 = true;
      for (let i = 1; i <= 25; i++) { const t2 = act.endlosNiederlage(Object.assign({ cr: 40, zulage: 60, t: 10 }, fort('neu'))); k3 = k3 && t2.ok && t2.nr === 2 && t2.hier === i && t2.zulage === 60; }
      k3 = k3 && L('neu').nr === 2 && !L('neu').zu && SP.endlosAktiv() === 'neu' && SP.save.credits === cN + 25 * 100 && SP.root.credits === cW && SP.endlosBest('neu').et === best && L('neu').sum.tode === 26 && reload() && act.endlosBetreten('neu').ok && L('neu').hier === 25;
      const e2 = etappe(), k4 = e2.ok && e2.et === 2 && L('neu').nr === 3 && SP.endlosBest('neu').trotz === 25;
      ok('EL Niederlage: Dieselbe Etappe steht wieder an, so oft es sein muss; das Eingesammelte bleibt, Sold, Meilensteine und Bestwert gibt es nur für die geschaffte Etappe (' + [k1, k2, k3, k4].join() + ')', k1 && k2 && k3 && k4 && act.endlosEnde().ok && L('neu') === null); }

    /* Mit eigenem Schiff: die Zulage liegt in der Veredelungskasse und wird nie zu Credits */
    { const w = frei(3); w.credits = 1000; act.endlosStart('schiff');
      act.endlosNiederlage(Object.assign({ cr: 200, zulage: 30000 }, fort('schiff'))); const f1 = SP.fonds() === 30000 && w.credits === 1200; etappe({ cr: 100, praemie: 100, zulage: 5000 });
      const f2 = SP.fonds() === 35000 && w.credits === 1400 && L('schiff').sum.zul === 35000; SP.invAdd('laser', 2, 1);
      const r1 = act.veredelWaffe('laser:2'), r2 = act.veredelWaffe(r1.key), f3 = r2.ok && SP.fonds() === 20000 && SP.fondsDrin() === 15000 && w.credits === 1400;
      reload(); const text = SP.exportSave(), f4 = reload() && SP.exportSave() === text && SP.fonds() === 20000 && SP.fondsDrin() === 15000 && act.endlosBetreten('schiff').ok;
      const c0 = SP.save.credits, wert = SP.sellWert('laser:2'), v = act.sellAll({ ['w|' + r2.key]: 1 }), f5 = v.ok && v.gain === wert && v.fonds === 15000 && SP.save.credits === c0 + wert && SP.fonds() === 35000 && SP.fondsDrin() === 0;
      const f6 = SP.act.undo().ok && SP.save.credits === c0 && SP.fonds() === 20000 && SP.fondsDrin() === 15000;
      act.endlosEnde(); const f7 = SP.fonds() === 20000; act.endlosStart('neu'); const f8 = SP.fonds() === 0 && !('fonds' in SP.save); act.endlosEnde(); act.endlosStart('schiff');
      SP.save.credits = 0; const f9 = SP.fonds() === 20000 && act.buyWeapon(basis).why === 'credits';
      ok('EL Veredelungskasse: Zulage nach Sieg und Niederlage, bezahlt nur Veredelungen, Erstattung geht zurück, auch beim Zurücknehmen; Credits werden nie daraus, und sie überdauert den Lauf (' + [f1, f2, f3, f4, f5, f6, f7, f8, f9].join() + ')', f1 && f2 && f3 && f4 && f5 && f6 && f7 && f8 && f9); }

    /* Alte Läufe mit Rettungskapsel */
    { const altText = function (art, aendern) { const o = JSON.parse(SP.exportSave()), l = o.endlos.lauf[art]; ['tf', 'hier'].forEach(function (k) { delete l[k]; }); ['tode', 'zul'].forEach(function (k) { delete l.sum[k]; }); ['ziel', 'rein', 'trotz'].forEach(function (k) { delete o.endlos.best[art][k]; }); aendern(l); return JSON.stringify(o); };
      frei(3); act.endlosStart('schiff'); for (let i = 0; i < 6; i++) etappe({ t: 70 }); act.endlosVerlassen(); const c0 = SP.save.credits;
      const mit = altText('schiff', function (l) { l.kapsel = 1; }), leer = altText('schiff', function (l) { l.kapsel = 0; });
      const p1 = SP.importSave(mit), wert = SP.save.credits - c0, l1 = L('schiff'), a1 = p1 && wert > 0 && wert < SP.endlosW(4) * 0.1 && l1.nr === 7 && l1.pod === wert && l1.teil === true && !('kapsel' in l1);
      const c1 = SP.save.credits, a2 = reload() && reload() && SP.save.credits === c1 && L('schiff').pod === wert && act.endlosBetreten('schiff').ok && act.endlosAbflug(fort('schiff')).ok && !('pod' in L('schiff')) && L('schiff').teil === true;
      for (let i = 0; i < 4; i++) etappe({ t: 70 }); const b = SP.endlosBest('schiff'), a3 = b.et === 10 && SP.endlosZiel('schiff', 10) === null && b.rein === 0;
      const a4 = SP.importSave(leer) && SP.save.credits === c0 && !('pod' in L('schiff')) && L('schiff').teil === true;
      frei(3); act.endlosStart('neu'); act.endlosVerlassen(); const w0 = SP.save.credits; SP.importSave(altText('neu', function (l) { l.kapsel = 1; }));
      const a5 = SP.save.credits === w0 && L('neu').stand.credits === 5000 + L('neu').pod && L('neu').pod > 0 && !L('neu').teil;
      ok('EL alter Lauf mit Rettungskapsel: lädt weiter und bekommt sie genau einmal in Credits, in die Kasse des Laufs; ohne Kapsel nichts; Bestzeiten nur, wo sicher keine Niederlage fehlt (' + [a1, a2, a3, a4, a5].join() + ')', a1 && a2 && a3 && a4 && a5); }

    /* Bestzeiten und Wiederholungen bis Etappe 10, 20, 30 … */
    { frei(3); act.endlosStart('schiff'); let r;
      for (let i = 1; i <= 10; i++) r = etappe({ t: 60 });
      const z1 = r.ziel && r.ziel.et === 10 && r.ziel.t === 600 && r.ziel.w === 0 && r.ziel.vor === null && SP.endlosBest('schiff').rein === 10;
      act.endlosStart('schiff', { ersetzen: true }); act.endlosAbflug(fort('schiff')); act.endlosBank(Object.assign({ cr: 0, t: 25 }, fort('schiff')));   // abgebrochener Versuch: 25 s
      const z2 = L('schiff').tf === 25 && reload() && act.endlosBetreten('schiff').ok && act.endlosAbflug(fort('schiff')).ok && L('schiff').sum.t === 25 && L('schiff').tf === 0;
      act.endlosBank(Object.assign({ cr: 0, t: 30 }, fort('schiff'))); act.endlosNiederlage(Object.assign({ t: 35 }, fort('schiff')));   // 30 s davon waren gesichert, gezählt wird der Versuch einmal
      for (let i = 1; i <= 10; i++) r = etappe({ t: 40 });
      const z = SP.endlosZiel('schiff', 10), z3 = r.ziel.t === 460 && r.ziel.w === 1 && r.ziel.vor.t === 600 && r.ziel.vor.w === 0 && z.t === 460 && z.w === 0 && SP.endlosBest('schiff').rein === 10 && SP.endlosZiel('neu', 10) === null;
      for (let i = 11; i <= 20; i++) { r = etappe({ t: 50 }); if (i === 11 && r.ziel) r = { ziel: null }; }
      const z4 = r.ziel && r.ziel.et === 20 && r.ziel.t === 960 && r.ziel.vor === null && reload() && SP.endlosZiel('schiff', 20).t === 960 && SP.endlosZiel('schiff', 10).t === 460;
      const o = JSON.parse(SP.exportSave()); o.endlos.best.schiff.ziel = { 10: { t: 'x' }, 15: { t: 5, w: 1 }, 20: { t: 7, w: -3 }, 900: { t: 1, w: 0 }, a: 1 }; o.endlos.best.schiff.rein = 99;
      const z5 = SP.importSave(JSON.stringify(o)) && Object.keys(SP.endlosBest('schiff').ziel).join() === '20' && SP.endlosZiel('schiff', 20).w === 0 && SP.endlosBest('schiff').rein === 20;
      ok('EL Bestwerte bis Etappe 10, 20 …: reine Flugzeit samt gescheiterter und abgebrochener Versuche, wenigste Wiederholungen, jeder Wert für sich, je Art; Unsinn im Spielstand fällt weg (' + [z1, z2, z3, z4, z5].join() + ')', z1 && z2 && z3 && z4 && z5); }

    /* Andenken */
    { const w = frei(3); act.endlosStart('neu'); for (let i = 0; i < 4; i++) etappe();
      const frueh = SP.endlosAndenken().length === 0 && act.endlosEnde().andenken === false && L('neu') === null && act.endlosAndenken(null).why === 'none';
      act.endlosStart('neu'); SP.save.inv['laser:9:2:1'] = 1; for (let i = 0; i < 5; i++) etappe();
      const offen = act.endlosAndenken('laser:9:2:1').why === 'none', ende = act.endlosEnde(), c1 = w.credits, wahl = SP.endlosAndenken().filter(function (x) { return x.key === 'laser:9:2:1'; })[0], cap = SP.dropMaxLvl(4);
      const falsch = act.endlosAndenken('gibtsnicht:1').why === 'none', r = act.endlosAndenken('laser:9:2:1');
      ok('EL Andenken: ab fünf Etappen eine Waffe aus dem Lager des Laufs, Stufe begrenzt auf die höchste Drop-Stufe von Mission C + 1, Upgrades kommen mit, genau einmal', frueh && offen && ende.andenken && wahl && wahl.als === SP.key('laser', cap, 2, 1) && cap < 9 && falsch &&
        r.ok && r.key === wahl.als && w.inv[wahl.als] === 1 && !w.inv['laser:9:2:1'] && w.credits === c1 && L('neu') === null && act.endlosAndenken('laser:9:2:1').why === 'none' && SP.save === w); }

    /* Was in beide Stände gehört */
    { const w = frei(3), ids = SP.recipeList().filter(function (id) { return !SP.nurBeute(id); }); act.endlosStart('neu');
      act.setBloom(false); act.setVolume('music', 0); const l1 = act.learn(ids[0]);
      const e1 = SP.save.bloom === false && w.bloom === false && w.volMu === 0 && l1.ok && w.recipes[ids[0]] === 1 && SP.knows(ids[0]);
      act.endlosVerlassen(); act.learn(ids[1]); act.setHand('links'); act.endlosBetreten('neu');
      ok('EL Einstellungen und Rezepte gelten in beiden Ständen, in beide Richtungen; Credits und Lager nie', e1 && SP.save !== w && SP.knows(ids[1]) && SP.save.hand === 'links' && SP.save.bloom === false && w.credits === SP.START_CREDITS && SP.save.credits === 5000 && reload() && SP.save.recipes[ids[0]] === 1 && SP.save.bloom === false); }

    /* Bestwerte, neuer Lauf über einem offenen */
    { const w = frei(3); act.endlosStart('schiff'); etappe({ gef: 2.5, pkt: 100, t: 60 }); const e2 = etappe({ gef: 2.75, pkt: 200, t: 70 }), b = SP.endlosBest('schiff');
      const b1 = e2.best && e2.vorher.et === 1 && b.et === 2 && b.gef === 2.75 && b.pkt === 300 && b.t === 130 && b.n === 1 && b.schiff === w.ship && b.slots.join() === w.slots.join();
      const doppelt = act.endlosStart('schiff'), neu = act.endlosStart('schiff', { ersetzen: true }), e3 = etappe({ gef: 2.5, pkt: 9999 });
      ok('EL Bestwert je Art: weiteste Etappe, höchste Gefahr, Punkte, Flugzeit, Schiff und Waffen, Zahl der Läufe; ein neuer Lauf ersetzt den offenen nur auf Wunsch und wertet ihn vorher aus', b1 && doppelt.why === 'offen' && neu.ok && neu.vorher.et === 2 && neu.nr === 1 && L('schiff').nr === 2 &&
        !e3.best && b.n === 2 && SP.endlosBest('schiff').pkt === 300 && SP.endlosBest('schiff').et === 2 && SP.endlosBest('neu').n === 0 && act.endlosEnde().ok && L('schiff') === null && act.endlosEnde().why === 'none'); }

    /* Zurücksetzen und Import schalten zurück */
    { frei(3); act.endlosStart('neu'); const text = SP.exportSave(), s = SP.save; SP.resetSave();
      const r1 = SP.save === SP.root && SP.save !== s && SP.endlosAktiv() === null && SP.endlosOffen().length === 0;
      frei(3); act.endlosStart('neu'); const s2 = SP.save;
      ok('EL Zurücksetzen und Import verlassen den Lauf zuerst: danach ist die Kampagne der aktive Stand', r1 && act.importSave(text).ok && SP.save === SP.root && SP.save !== s2 && SP.endlosAktiv() === null && L('neu').nr === 1 && SP.completedCount() === 3); }
    SP.resetSave();
  });
})();
