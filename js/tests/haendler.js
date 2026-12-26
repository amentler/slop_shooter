/* Selbsttest „Händler" (?selftest=1): Angebot neu würfeln (Zähler, Rundenwechsel, Speichern, fester Zufall) und das Blatt eines
   Rezepts vor dem Kauf (Zahlen, Bausteine ohne Namen, Vergleich). t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function haendler(t) {
    const ok = t.ok, tap = t.tap, act = SP.act, UI = SP.ui, M = SP.MODULES, O = SP.RECIPE_OFFER, keep = SP.exportSave();
    const q = function (x) { return document.querySelector(x); }, all = function (x) { return document.querySelectorAll(x).length; };
    const set = function (inv, slots) {
      SP.resetSave(); const s = SP.save; s.inv = inv; s.slots = s.slots.map(function (x, i) { return (slots || [])[i] || null; }); s.credits = 5000; s.completed = { 0: 1, 1: 1 }; Object.keys(inv).forEach(function (k) { s.had[k.split(':')[0]] = 1; }); SP.fixSlots(); SP.fixFit();
      UI.ws.select(null); UI.show('menu'); return s;
    };
    const fremd = function (a, b) { return a.every(function (id) { return b.indexOf(id) < 0; }); };

    /* ----- Regeln ----- */
    let s = set({ 'blase:1': 1, 'kanone:1': 1, 'streu:1': 1 }, ['blase:1']);
    const o0 = SP.withRng(11, SP.rollOffer), frei0 = SP.wuerfeFrei();
    const r1 = SP.withRng(12, act.rerollOffer), o1 = s.offer.slice(), r2 = SP.withRng(13, act.rerollOffer), o2 = s.offer.slice(), r3 = act.rerollOffer();
    ok('HW Je Runde ' + O.wuerfe + ' Würfe, kostenlos: jeder zeigt zehn andere Rezepte, der dritte geht nicht', O.wuerfe === 2 && frei0 === 2 && r1.ok && r1.left === 1 && r2.ok && r2.left === 0 && r3.why === 'max' && s.credits === 5000 &&
      o0.length === O.size && o1.length === O.size && o2.length === O.size && fremd(o1, o0) && fremd(o2, o0) && fremd(o2, o1) && s.offer.join() === o2.join());
    ok('HW Auch gewürfelt gilt die Mischung des Angebots: genug Zweier, nichts Bekanntes, nichts doppelt', [o1, o2].every(function (o) { return o.filter(function (id) { return M[id].from.length === 2; }).length >= O.pairs && o.every(function (id, i) { return !SP.knows(id) && !SP.nurBeute(id) && o.indexOf(id) === i; }); }));
    const text = SP.exportSave(), geladen = SP.importSave(text) && SP.wuerfeFrei() === 0 && SP.save.offer.join() === o2.join() && act.rerollOffer().why === 'max';
    ok('HW Zähler und Angebot überstehen Speichern und Laden: Neuladen bringt keinen Wurf zurück', geladen);
    s = SP.save; act.missionEnd({ idx: 0, win: false, credits: 0 });
    ok('HW Nach dem nächsten Flug beginnt die Runde neu: frisches Angebot, wieder ' + O.wuerfe + ' Würfe', SP.wuerfeFrei() === O.wuerfe && s.wurf.weg.length === 0 && s.offer.length === O.size && act.rerollOffer().ok && SP.wuerfeFrei() === O.wuerfe - 1);
    act.missionEnd({ idx: 'test', win: true, credits: 0 });
    ok('HW Das Testgelände ist kein Flug: Es bringt weder ein neues Angebot noch neue Würfe', SP.wuerfeFrei() === O.wuerfe - 1);
    const alt = JSON.parse(SP.exportSave()); delete alt.wurf; const a1 = SP.importSave(JSON.stringify(alt)) && SP.wuerfeFrei() === O.wuerfe;
    alt.wurf = { n: 99, weg: ['nix', 7, alt.offer[0], alt.offer[0]] }; const a2 = SP.importSave(JSON.stringify(alt)) && SP.wuerfeFrei() === 0 && SP.save.wurf.weg.length === 1;
    alt.wurf = 'kaputt'; const a3 = SP.importSave(JSON.stringify(alt)) && SP.wuerfeFrei() === O.wuerfe;
    ok('HW Alte Spielstände ohne Zähler laden mit vollen Würfen; fremde Werte werden begrenzt', a1 && a2 && a3);

    /* fester Zufall: gleicher Startwert, gleiche Folge; wer nicht würfelt, verbraucht nichts */
    const lauf = function () { set({ 'blase:1': 1, 'kanone:1': 1 }, ['blase:1']); return SP.withRng(5, function () { const a = SP.rollOffer(); act.rerollOffer(); return a.join() + '|' + SP.save.offer.join(); }); };
    const l1 = lauf(), l2 = lauf();
    set({ 'blase:1': 1, 'kanone:1': 1 }, ['blase:1']); SP.withRng(5, SP.rollOffer);
    let zuege = 0; const rng0 = SP.rng; SP.rng = function () { zuege++; return rng0(); };
    try { SP.wuerfeFrei(); SP.wurfWarum(); SP.offer(); UI.show('werkstatt'); UI.wsTab('rezepte'); UI.wsTab('lager'); UI.wsTab('rezepte'); UI.show('menu'); } finally { SP.rng = rng0; }
    ok('HW Würfeln folgt SP.rng und ist wiederholbar; ohne Wurf bleibt das Angebot dasselbe und kein Zufall wird verbraucht', l1 === l2 && l1.split('|')[0] === SP.save.offer.join() && zuege === 0);

    /* nichts anderes mehr da, Händler zu */
    s = set({ 'blase:1': 1 }, ['blase:1']); SP.recipeList().filter(function (id) { return !SP.nurBeute(id); }).slice(O.size - 2).forEach(function (id) { SP.learn(id); });
    const wenig = SP.offer().length === O.size - 2 && SP.wurfWarum() === 'none' && act.rerollOffer().why === 'none' && SP.wuerfeFrei() === O.wuerfe;
    s = set({ 'blase:1': 1 }, ['blase:1']); const L = SP.LEVELS.filter(function (l) { return SP.stagesOf(l).length > 1; })[0];
    if (L) { s.run.at[L.id] = { st: 1, pz: 1, fails: 0, hier: 0 }; s.run.live = L.id; }
    ok('HW Kein Wurf ohne andere Rezepte und keiner bei geschlossenem Händler; beides kostet keinen Versuch', wenig && (!L || (SP.wurfWarum() === 'closed' && act.rerollOffer().why === 'closed' && SP.wuerfeFrei() === O.wuerfe)));

    /* ----- Oberfläche ----- */
    s = set({ 'blase:1': 1, 'kanone:1': 1, 'streu:1': 1 }, ['blase:1']); SP.withRng(21, SP.rollOffer);
    UI.show('werkstatt'); UI.wsTab('rezepte');
    const knopf = function () { return q('.b-wurf:not(.weg)'); }, vor = s.offer.join();
    const b1 = !!knopf() && /2 left/.test(knopf().textContent) && all('.inv.recs .tile.rcp') === O.size;
    const b2 = tap('.b-wurf:not(.weg)') && s.offer.join() !== vor && /1 left/.test(knopf().textContent) && all('.inv.recs .tile.rcp.sel') === 1 && q('.inv.recs .tile.rcp.sel').dataset.arg === s.offer[0];
    ok('HW Der Knopf „Reroll“ steht beim Angebot, zeigt die übrigen Würfe und tauscht die Liste', b1 && b2);
    const stand = s.offer.join(); UI.wsTab('meine'); const platz = all('.b-wurf.weg') === 1 && !knopf(); UI.wsTab('lager'); UI.wsTab('rezepte'); UI.show('menu'); UI.show('werkstatt'); UI.wsTab('rezepte');
    ok('HW Hin- und Herwechseln der Ansicht würfelt nicht und bringt keinen Wurf zurück', platz && s.offer.join() === stand && SP.wuerfeFrei() === 1 && /1 left/.test(knopf().textContent));
    const b3 = tap('.b-wurf:not(.weg)') && SP.wuerfeFrei() === 0 && knopf().disabled && /0 left/.test(knopf().textContent) && all('.rz-ende') === 1 && !tap('.b-wurf:not(.weg)');
    ok('HW Nach dem letzten Wurf ist der Knopf gesperrt und sagt, wann es Neues gibt', b3);

    /* ----- Blatt eines Rezepts vor dem Kauf ----- */
    const paar = SP.recipeList().filter(function (id) { return M[id].from.length === 2 && !SP.nurBeute(id) && !M[M[id].from[0]].from && !M[M[id].from[1]].from && M[id].from[0] !== M[id].from[1]; })[0], teile = M[paar].from;
    const inv = { 'blase:1': 1 }; teile.forEach(function (b) { inv[b + ':1'] = (inv[b + ':1'] || 0) + 1; });
    s = set(inv, ['blase:1']); s.offer = [paar]; s.completed = {}; SP.LEVELS.forEach(function (l) { s.completed[l.id] = true; }); UI.show('werkstatt'); UI.wsTab('rezepte'); tap('[data-act="pickOffer"][data-arg="' + paar + '"]');
    const z = SP.waffenZahlen(paar + ':1'), w = SP.buildWeapon(paar + ':1', SP.shipStats(s.ship)), zellen = document.querySelectorAll('.b-pick .rz-z b'), blatt = q('.b-pick'), namen = teile.map(function (b) { return M[b].name.replace(/\u00ad/g, ''); });
    const c1 = zellen.length === 5 && t.near(z.dmg, w.dmg) && t.near(z.dps, w.dps) && t.near(z.heat, w.heat) && zellen[0].textContent.indexOf((+w.dmg).toFixed(1)) === 0 && /DPS/.test(blatt.textContent) && /Heat/.test(blatt.textContent) && /Energy/.test(blatt.textContent);
    ok('HR Das Blatt eines Rezepts im Angebot nennt Schaden, Schussfolge, Schaden/s, Hitze und Strom als Zahlen', c1);
    const tl = SP.rezeptTeile(paar), zeile = q('.b-pick .rz-teile').textContent;
    ok('HR Bausteine vor dem Kauf: Zahl, Besitz und Baupreis, aber keine Namen', tl.n === 2 && tl.hat === 2 && tl.q.ok && tl.q.price === 0 && /2 parts/.test(zeile) && /you own both/.test(zeile) && /from storage/.test(zeile) && namen.every(function (n) { return zeile.indexOf(n) < 0; }) && all('.b-pick .rz-teile') === 1);
    const d0 = all('.b-pick.zd') === 0 && all('.b-pick .rz-mehr') === 1 && getComputedStyle(q('.b-pick .rz-mehr')).display === 'none', d1 = tap('.b-pick [data-act="sheetD"]') && getComputedStyle(q('.b-pick .rz-mehr')).display !== 'none' && /Good for:/.test(q('.rz-mehr').textContent);
    ok('HR „Details“ zeigt, was die Waffe tut und wofür sie taugt', d0 && d1);
    const vg = SP.waffenVergleich(paar), e1 = !!vg && vg.mit === 'blase:1' && all('.b-pick .rz-vgl') === 1 && /vs\. your/.test(q('.rz-vgl').textContent) && /DPS/.test(q('.rz-vgl').textContent);
    ok('HR Vergleich mit der eingebauten Waffe auf deren Stufe; mit sich selbst entfällt er', e1 && SP.waffenVergleich('blase') === null && t.near(vg.dps, SP.waffenZahlen(paar + ':1').dps / SP.waffenZahlen('blase:1').dps - 1));
    const f1 = tap('[data-act="buyRecipe"]') && SP.knows(paar) && all('.b-pick .rz-teile') === 1 && namen.every(function (n) { return q('.b-pick .rz-teile').textContent.indexOf(n) >= 0; });
    ok('HR Nach dem Kauf nennt das Blatt die Zutaten', f1);
    const fern = ['blase', 'strahl', 'stoss'].filter(function (b) { return teile.indexOf(b) < 0; })[0] + ':1', nur = {}; nur[fern] = 1;
    s = set(nur, [fern]); const leer = SP.rezeptTeile(paar);
    ok('HR Ohne die Bausteine: Besitz 0, Bauen kostet oder geht noch nicht', leer.hat === 0 && (leer.q.price > 0 || !leer.q.ok));
    const sorten = { schild: 1, gruppe: 1, einzel: 1, flink: 1, bremse: 1 }, ohne = SP.recipeList().filter(function (id) { const l = SP.wofuer(id); return !l.length || l.length > 3 || !l.every(function (x) { return sorten[x]; }); });
    ok('HR Jede Waffe der Rezeptliste hat ein bis drei Angaben, wofür sie taugt; Zahlen sind endlich', ohne.length === 0 && SP.recipeList().every(function (id) { const x = SP.waffenZahlen(id + ':1'); return [x.dmg, x.rate, x.dps, x.heat, x.draw].every(isFinite); }));

    UI.wsTab('lager'); SP.importSave(keep); UI.show('menu');
  });
})();
