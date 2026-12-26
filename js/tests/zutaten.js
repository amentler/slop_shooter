/* Selbsttest „Zutaten" (?selftest=1): Grundzutaten vom ersten Tag an, Bausteine jeder erhaltenen Waffe, Preise für nie Besessenes,
   kein Gewinn durch Bauen und Verkaufen, die Marke „New" an der Werkbank. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function zutaten(t) {
    const ok = t.ok, tap = t.tap, act = SP.act, UI = SP.ui, M = SP.MODULES, keep = SP.exportSave(), LOHN = SP.FIND_LOHN;
    const q = function (x) { return document.querySelector(x); }, all = function (x) { return document.querySelectorAll(x).length; }, gleich = function (a, b) { return a.slice().sort().join() === b.slice().sort().join(); };
    const roh = Object.keys(M).filter(function (id) { return !M[id].from; }), G = SP.grundzutaten(), GS = G.concat(SP.START_GEAR.map(function (k) { return SP.parseKey(k).id; })), spaet = roh.filter(function (id) { return G.indexOf(id) < 0; });
    const neu = function (cr) { SP.resetSave(); SP.save.credits = cr || 0; UI.show('menu'); return SP.save; }, bank = function () { UI.wsTab('lager'); UI.show('werkstatt'); UI.wsTab('werkbank'); UI.bench.set(null, null); UI.render(); };
    /* eine Fusion aus drei Bausteinen, von denen der Händler mindestens einen noch nicht führt */
    const drei = SP.recipeList().filter(function (id) { const b = SP.bausteine(id); return M[id].from.length === 3 && b.length === 3 && b.some(function (x) { return spaet.indexOf(x) >= 0; }); })[0], T3 = SP.bausteine(drei), fremd = T3.filter(function (x) { return spaet.indexOf(x) >= 0; });
    try {
      let s = neu(), n = 0; G.forEach(function (a, i) { G.slice(i + 1).forEach(function (b) { if (SP.fusionOf(a, b)) n++; }); });
      ok('ZU Neuer Spielstand: alle Bausteine der ersten Mission und die Startwaffen liegen auf der Werkbank, die Energiekugel geht mit jedem (' + G.length + ' Zutaten, ' + n + ' Paare)', gleich(SP.parts(), GS) && G.length === 9 && n === G.length - 1 && ['traeger', 'roh', 'form'].every(function (a) { return G.some(function (id) { return M[id].art === a; }); }) && Object.keys(s.had).join() === SP.START_GEAR.map(function (k) { return SP.parseKey(k).id; }).join());
      const w0 = JSON.stringify([s.inv, s.slots, s.credits, s.bought]), r = act.research('blase', 'flamme');
      ok('ZU Probieren nie besessener Grundzutaten kostet und bringt nichts, das Rezept ist danach bekannt', r.ok && r.fresh && SP.knows(r.id) && JSON.stringify([s.inv, s.slots, s.credits, s.bought]) === w0);
      ok('ZU Unbekannte spätere Zutaten sind nicht dabei', spaet.length > 0 && !spaet.some(SP.isPart) && act.research('blase', spaet[0]).why === 'none' && SP.quote({ make: spaet[0] + ':1' }).why === 'locked');
      SP.save.completed[SP.LEVELS[0].id] = true; const ab1 = spaet.filter(function (id) { return M[id].unlock <= 1; }); ok('ZU Nach der ersten Mission liegt auf der Werkbank, was der Händler dann führt, auch nie Besessenes (Suchdrohnen, Gummi)', ab1.indexOf('drohne') >= 0 && ab1.indexOf('gummi') >= 0 && ab1.every(SP.isPart)); delete SP.save.completed[SP.LEVELS[0].id];

      SP.learn(drei); ok('ZU Ein bloß bekanntes Rezept gibt keine späteren Grundwaffen her', SP.isPart(drei) && !fremd.some(SP.isPart) && SP.quote({ make: drei + ':1' }).why === 'locked');

      /* Fund */
      s = neu(); UI.actions.start(0); act.collectWeapon(drei, 1); const im = T3.every(SP.isPart) && SP.knows(drei) && SP.isPart(drei); SP.game.stop();
      act.missionEnd({ idx: 0, win: false, credits: 0 }); const nach = SP.importSave(SP.exportSave()) && T3.every(SP.isPart) && SP.knows(drei) && !SP.save.had[fremd[0]];
      ok('ZU Fund einer Dreier-Fusion: alle drei Bausteine und ihr Rezept stehen sofort bereit, auch nach Niederlage und Neuladen', im && nach);
      s = SP.save; const k3 = drei + ':1'; s.inv = { 'blase:1': 1 }; SP.fixSlots(); ok('ZU Bausteine bleiben, wenn die Waffe weg ist', T3.every(SP.isPart) && SP.invCount(k3) === 0);
      const boss = Object.keys(SP.SIGNATUR).every(function (b) { neu(); const id = SP.SIGNATUR[b].key.split(':')[0]; act.collectWeapon(id, 1); return SP.bausteine(id).length >= 4 && SP.bausteine(id).every(function (x) { return !M[x].from && SP.isPart(x); }); });
      ok('ZU Auch die Waffen der Bosse geben alle ihre Grundwaffen und Rohstoffe her', boss);

      let fehlt = ''; Object.keys(M).forEach(function (id) { if (!M[id].from || M[id].einzel) return; SP.save.had = {}; SP.save.had[id] = 1; SP.save.recipes = {}; SP.save.inv = {}; SP.save.credits = 1e9; SP.learn(id); if (!SP.quote({ make: id + ':1' }).ok) fehlt += ' ' + id; });
      ok('ZU Jede Waffe außer der Beute der Bosse lässt sich allein aus ihren Bausteinen nachbauen, schon vor der ersten Mission' + fehlt, !fehlt && Object.keys(SP.save.completed).length === 0);

      /* alte Stände, Endlosmodus */
      s = neu(); const o = JSON.parse(SP.exportSave()); delete o.teile; delete o.recipes; o.inv = { 'blase:1': 1 }; o.inv[k3] = 1; const a1 = SP.importSave(JSON.stringify(o)) && gleich(SP.parts(), GS.concat(T3, [drei]).filter(function (x, i, l) { return l.indexOf(x) === i; })) && gleich(SP.neueTeile(), fremd);
      o.teile = { nix: 1, laser: 1, blase: 1 }; const a2 = SP.importSave(JSON.stringify(o)) && Object.keys(SP.save.teile).join() === 'blase'; o.teile = 5; const a3 = SP.importSave(JSON.stringify(o)) && T3.every(SP.isPart);
      ok('ZU Alte Spielstände: Bausteine folgen beim Laden aus dem Besitz, fremde Werte werden geprüft', a1 && a2 && a3);
      neu(); SP.LEVELS.forEach(function (L) { SP.save.completed[L.id] = true; }); const e0 = act.endlosStart('neu').ok && SP.save !== SP.root && gleich(SP.parts(), GS); act.collectWeapon(drei, 1); const e1 = T3.every(SP.isPart) && SP.neueTeile().length === fremd.length; neu();
      ok('ZU Endlosmodus: der Lauf von null hat dieselben Grundzutaten und bekommt die Bausteine seiner Funde', e0 && e1 && SP.save === SP.root);

      /* Preise */
      s = neu(1e6); SP.learn(SP.fusionOf('blase', 'flamme')); const id2 = SP.fusionOf('blase', 'flamme'), q2 = SP.labQuote('blase', 'flamme', 1), soll = SP.unitPrice('blase', 1) + SP.unitPrice('flamme', 1), b2 = act.labBuild('blase', 'flamme', 1);
      ok('ZU Bauen aus nie besessenen Teilen kostet den Händlerpreis beider Teile, eigene Exemplare gehen zuerst', q2.ok && soll > 0 && q2.price === soll && b2.ok && s.credits === 1e6 - soll && SP.invCount(id2 + ':1') === 1 && (SP.invAdd('gewehr', 1, 1), SP.learn(SP.fusionOf('gewehr', 'blase')), SP.labQuote('gewehr', 'blase', 1).price === SP.unitPrice('blase', 1)));
      s = neu(0); SP.learn(id2); ok('ZU Ohne Geld entsteht nichts', act.labBuild('blase', 'flamme', 1).why === 'credits' && SP.invCount(id2 + ':1') === 0);
      s = neu(1e6); act.collectWeapon(drei, 1); s.inv = { 'blase:1': 1 }; s.slots[0] = 'blase:1'; SP.fixSlots(); const q3 = SP.quote({ make: k3 }), summe = T3.reduce(function (m, b) { return m + SP.unitPrice(b, 1); }, 0);
      ok('ZU Teile, die der Händler noch nicht führt, haben beim Bauen ihren Preis; im Regal bleiben sie gesperrt', q3.ok && q3.price === summe && q3.buys.some(function (b) { return b.id === fremd[0] && b.price > 0; }) && act.buyWeapon(fremd[0]).why === 'locked' && act.build({ make: k3 }).ok && s.credits === 1e6 - summe);
      let gewinn = '', zahl = 0; s = neu(1e7); s.inv = { 'blase:1': 1 }; SP.recipeList().forEach(function (id) { s.recipes = {}; SP.learn(id); s.had = {}; s.had[id] = 1; const x = SP.quote({ make: id + ':1' }); if (!x.ok) return; zahl++; if (!(x.price > 0) || SP.sellValue(id + ':1') >= x.price + x.uses.reduce(function (m, u) { return m + u.n * SP.sellValue(u.key); }, 0)) gewinn = id; });
      ok('ZU Bauen und Verkaufen bringt bei keinem Rezept Gewinn (' + zahl + (gewinn ? ', ' + gewinn : '') + ')', !gewinn && zahl === SP.recipeList().length);
      SP.FIND_LOHN = 100; s = neu(0); s.had = {}; s.inv = { 'blase:1': 1 }; SP.fixSlots(); G.forEach(function (a) { G.forEach(function (b) { if (a !== b) act.research(a, b); }); }); SP.knownRecipes().slice().forEach(function (a) { G.forEach(function (b) { act.research(a, b); }); }); const l0 = s.credits, viele = SP.knownRecipes().length; s = neu(0); SP.invAdd('gewehr', 1, 1); s.had = { gewehr: 1, blase: 1 }; act.research('blase', 'gewehr'); const l1 = s.credits; act.research('blase', 'flamme');
      ok('ZU Entdeckerlohn nur für Rezepte, deren Bausteine man schon besaß: Durchprobieren der Grundzutaten (' + viele + ' Rezepte) bringt kein Geld', viele > 25 && l0 === 0 && l1 === 100 && s.credits === 100);

      /* Oberfläche */
      s = neu(0); bank(); const u1 = all('.b-grid .tile') === GS.length && all('.b-grid .t-neu') === 0 && !q('.b-fil') && !q('.b-grid .t-n:not(.t-ein)'), msg = q('#toast').textContent;
      tap('.b-grid [data-arg="blase"]'); const u2 = !q('.b-grid [data-arg="flamme"] .t-weiss') && !!q('.b-out.s-idle'); UI.bench.set(null, null); UI.show('menu');
      act.collectWeapon(drei, 1); bank(); const mk = [].map.call(document.querySelectorAll('.b-grid .t-neu'), function (e) { return e.parentNode.dataset.arg; }), u3 = gleich(mk, fremd) && fremd.indexOf(q('.b-grid .tile').dataset.arg) >= 0; UI.render(); const u4 = all('.b-grid .t-neu') === fremd.length;
      UI.wsTab('lager'); UI.wsTab('werkbank'); ok('ZU Neue Bausteine stehen einmal vorn mit der Marke „New“, ohne Meldung; Unprobiertes verrät nichts', u1 && u2 && u3 && u4 && all('.b-grid .t-neu') === 0 && q('#toast').textContent === msg);
    } finally {
      SP.FIND_LOHN = LOHN; if (SP.game.S) SP.game.stop(); UI.bench.set(null, null); UI.wsTab('lager'); if (SP.save !== SP.root) SP.standAktiv(null); SP.importSave(keep); UI.show('menu');
    }
  });
})();
