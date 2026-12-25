/* Selbsttest „Tipps" (?selftest=1): geführte erste Fusion (einmal, Abbruch, Zurück-Taste, Neuladen, kein fremdes Rezept) und die
   kurzen Tipps in der Werkstatt (je einmal, abschaltbar, nie im Flug). t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function tipps(t) {
    const ok = t.ok, tap = t.tap, UI = SP.ui, X = UI.tipps, T = SP.tipps, G = SP.game, keep = SP.exportSave(), ro = SP.saveReadonly, persist = SP.persist;
    const q = function (x) { return document.querySelector(x); }, all = function (x) { return document.querySelectorAll(x).length; }, tp = function () { return SP.root.tipps; };
    const text = function () { const e = q('#tipp-blatt') || q('#tipp:not([hidden])'); return e ? e.textContent : ''; };
    const ziel = function () { const e = q('[data-fuehr]'); if (!e) return ''; e.click(); return e.dataset.act; };
    const stand = function (inv, slots, mehr) {   // neuer Spieler mit diesen Waffen
      SP.saveReadonly = true; SP.resetSave(); const s = SP.save; s.inv = inv; s.slots = s.slots.map(function (x, i) { return (slots || [])[i] || null; });
      Object.keys(inv).forEach(function (k) { s.had[k.split(':')[0]] = 1; }); SP.fixSlots(); SP.fixFit(); s.credits = 0; Object.assign(s, mehr); UI.ws.uncombine(); UI.ws.select(null); UI.show('menu'); UI.wsTab('lager'); SP.saveReadonly = false; return s;
    };
    const neuladen = function () { const x = SP.exportSave(); SP.saveReadonly = true; UI.show('menu'); const r = SP.importSave(x); SP.saveReadonly = false; return r; };
    const START = { 'blase:1': 1, 'gewehr:1': 1 }, neu = function (mehr) { return stand(Object.assign({}, START), ['blase:1'], mehr); };
    const lance = SP.fusionOf('blase', 'gewehr');
    let zahl = 0; const ber = JSON.stringify(SP.bericht.alle()), lohn = SP.FIND_LOHN; SP.bericht.roh('[]'); SP.FIND_LOHN = t.lohn; SP.persist = function () { zahl++; return true; };
    try {
      /* ----- Der ganze Weg ----- */
      let s = neu(); const vor = !SP.knows(lance) && tp().f === 0, geld = s.credits;
      UI.show('werkstatt');
      ok('TF Führung: beginnt in der Werkstatt mit dem ersten Paar und schenkt genau dieses eine Rezept, ohne Entdeckerlohn', vor && X.jetzt() === 'erste' && tp().f === 1 && tp().r === lance && Object.keys(s.recipes).join() === lance && s.credits === geld);
      UI.render(); UI.render(); const w0 = /1\/3/.test(text()) && !q('#tipp').hidden && all('[data-fuehr]') === 1;
      const w1 = w0 && /1\/3/.test(text()) && /Sniper Rifle/.test(text()) && ziel() === 'selW' && X.jetzt() === 'knopf', w2 = ziel() === 'combine' && X.jetzt() === 'zweite' && /2\/3/.test(text()) && text().indexOf(SP.MODULES[lance].name.replace(/\u00ad/g, '')) >= 0;
      const w3 = ziel() === 'selS' && X.jetzt() === 'fertig' && /3\/3/.test(text()) && tp().f === 2 && SP.save.slots[0] === lance + ':1', w4 = ziel() === 'fitDone' && X.jetzt() === '' && all('[data-fuehr]') === 0;
      ok('TF Führung: drei Schritte von der Waffe über Combine zum Ergebnis auf dem Schiff, jeder Tipp aufs Markierte führt weiter', w1 && w2 && w3 && w4);
      s.inv['streu:1'] = 1; s.inv['kanone:1'] = 1; UI.show('menu'); UI.show('werkstatt'); const e1 = ['erste', 'reiter', 'knopf'].indexOf(X.jetzt()) < 0 && tp().f === 2;
      ok('TF Führung: danach nie wieder, auch nach dem Neuladen nicht und mit neuen Paaren', e1 && neuladen() && (UI.show('werkstatt'), tp().f === 2 && !/\/3/.test(text())));

      s = neu(); SP.act.research('blase', 'gewehr'); const c0 = s.credits; UI.show('werkstatt');
      ok('TF Führung: wer das Rezept an der Werkbank schon entdeckt hat, wird auch geführt, aber ohne Geschenk', X.jetzt() === 'erste' && tp().f === 1 && tp().r === '' && !/gift/.test(text()) && s.credits === c0 && Object.keys(s.recipes).join() === lance);

      /* ----- Einbau, wenn das Ergebnis im Lager landet ----- */
      stand({ 'blase:1': 1, 'gewehr:1': 1, 'welle:1': 1 }, ['blase:1']); UI.show('werkstatt'); const pl = T.paar(); ziel(); ziel(); ziel(); const l1 = X.jetzt() === 'einbau' && !!q('#tipp-blatt') && q('[data-fuehr]').dataset.act === 'fitInto';
      ok('TF Führung: liegt das Ergebnis im Lager, zeigt der letzte Schritt auf „Install“ und ist mit dem Einbau zu Ende', [pl.a, pl.b].indexOf('blase:1') < 0 && l1 && ziel() === 'fitInto' && SP.save.slots.indexOf(pl.key) >= 0 && X.jetzt() !== 'einbau' && !/\/3/.test(text()));
      stand({ 'blase:1': 1, 'drohne:1': 1 }, ['blase:1']); UI.show('werkstatt');
      ok('TF Führung: ein Paar, das das Schiff schwächer machen würde, wird nicht vorgeschlagen und kein Rezept verschenkt', T.paar() === null && tp().f === 0 && Object.keys(SP.save.recipes).length === 0 && !/\/3/.test(text()));

      stand({ 'blase:1': 1, 'gewehr:1': 1 }, ['blase:1', 'gewehr:1']); UI.show('werkstatt'); ziel(); ziel(); const b1 = X.jetzt() === 'zweite' && ziel() === 'selS' && X.jetzt() === 'fertig' && /mount is free/.test(text()) && SP.save.slots.indexOf(lance + ':1') >= 0;
      ok('TF Führung: geht auch, wenn beide Waffen schon eingebaut sind, und nennt den frei gewordenen Platz', b1);

      stand({ 'blase:1': 1, 'lader:1': 1 }, ['blase:1']); UI.show('werkstatt');
      ok('TF Führung: nimmt einem Schiff mit nur einer Waffe nicht das selbsttätige Feuer (Aufladewaffe)', SP.buildWeapon(SP.fusionOf('blase', 'lader') + ':1', SP.shipStats('vanguard')).charge > 0 && T.paar() === null && tp().f === 0);

      /* ----- Abbruch, Zurück, Neuladen, Umwege ----- */
      neu(); UI.show('werkstatt'); ziel(); const a1 = tap('#tipp [data-act="tippZu"]') && tp().f === 2 && !/\/3/.test(text()); UI.show('menu'); UI.show('werkstatt');
      ok('TF Abbruch: „Skip“ beendet die Führung in jedem Schritt für immer; verbraucht ist nichts', a1 && !/\/3/.test(text()) && SP.invCount('blase:1') === 1 && SP.invCount('gewehr:1') === 1 && neuladen() && tp().f === 2);
      neu(); UI.show('werkstatt'); ziel(); ziel(); const z0 = X.jetzt() === 'zweite', z1 = UI.zurueck.ziel(UI.zurueck.lage()); UI.zurueck.tu('zurueck'); const z2 = UI.view() === 'menu' && X.jetzt() === ''; UI.show('werkstatt'); const z3 = X.jetzt(); UI.ws.uncombine(); UI.ws.select(null); UI.render();
      ok('TF Zurück-Taste: verlässt mitten in der Führung die Werkstatt wie sonst; beim Wiederkommen geht es beim passenden Schritt weiter', z0 && z1 === 'zurueck' && z2 && (z3 === 'zweite' || z3 === 'erste') && X.jetzt() === 'erste');
      ziel(); ziel(); UI.ws.uncombine(); UI.ws.select(null); const n1 = neuladen(); UI.show('werkstatt');
      ok('TF Neuladen: mitten in der Führung beginnt sie wieder beim ersten Schritt, mit demselben Rezept und ohne ein zweites zu schenken', n1 && X.jetzt() === 'erste' && tp().f === 1 && tp().r === lance && Object.keys(SP.save.recipes).join() === lance);
      UI.wsTab('geraete'); const u1 = X.jetzt() === 'reiter', u2 = ziel() === 'wsTab' && X.jetzt() === 'erste'; UI.wsTab('rezepte'); const u3 = X.jetzt() === 'reiter'; UI.wsTab('lager');
      ok('TF Umwege: aus Geräten und Händler zeigt die Führung zurück auf die Waffen', u1 && u2 && u3);
      SP.save.inv['welle:1'] = 1; UI.render(); UI.ws.combine('welle:1'); const u4 = X.jetzt() === 'falsch' && ziel() === 'combineOff'; UI.ws.select(null); UI.render(); UI.run(function () { UI.bench.quick('welle:1', 'blase:1', 0); });
      ok('TF Umwege: eine andere angefangene Kombination wird nicht verboten; jede eigene Fusion beendet die Führung', u4 && tp().f === 2);
      neu(); UI.show('werkstatt'); UI.actions.start(0); const st = tp().f; G.stop(); neu(); UI.actions.start(0); const st0 = tp().f; G.stop();
      ok('TF Wer die Führung gesehen hat und losfliegt, wird nicht noch einmal geführt; ohne sie gesehen zu haben, bleibt sie offen', st === 2 && st0 === 0);

      /* ----- Wer sie nicht bekommt ----- */
      const alt = function (mehr) { neu(); const o = JSON.parse(SP.exportSave()); delete o.tipps; Object.assign(o, mehr); SP.saveReadonly = true; const r = SP.importSave(JSON.stringify(o)); SP.saveReadonly = false; UI.show('werkstatt'); return r; };
      const rez = {}; rez[lance] = 1; const boss = {}; SP.LEVELS.slice(0, 2).forEach(function (l) { boss[l.id] = true; });
      const o1 = alt({ recipes: rez }) && tp().f === 2, o2 = alt({ completed: boss }) && tp().f === 2 && T.IDS.every(T.gesehen) && X.jetzt() === '', o3 = alt({}) && tp().f === 1;
      ok('TF Ältere Spielstände: Wer schon eine Fusion kennt oder zwei Missionen geschafft hat, wird nicht geführt, ein ganz neuer schon', o1 && o2 && o3);
      neu(); const fremd = JSON.parse(SP.exportSave()); fremd.tipps = { an: 'x', da: { nix: 1, bank: 1 }, f: 99, r: 'nix' }; SP.saveReadonly = true; const f1 = SP.importSave(JSON.stringify(fremd)) && tp().f === 0 && tp().r === '' && Object.keys(tp().da).join() === 'bank'; fremd.tipps = 7; const f2 = SP.importSave(JSON.stringify(fremd)) && tp().an === true; SP.saveReadonly = false;
      ok('TF Fremde Werte im Abschnitt werden geprüft', f1 && f2);
      neu(); SP.saveReadonly = true; UI.show('werkstatt'); const e2 = !q('#tipp') && X.jetzt() === '' && tp().f === 0; SP.saveReadonly = false;
      ok('TF In Entwicklerläufen und im Prüfstand bleibt das Dock ohne Zeile, und nichts gilt als gesehen', e2);

      /* ----- Tipps ----- */
      const tipp = function (id, inv, slots, mehr) { const x = stand(inv, slots, mehr); x.tipps.f = 2; T.IDS.forEach(function (i) { if (i !== id) x.tipps.da[i] = 1; }); UI.show('werkstatt'); return x; };
      const einmal = function (id, tun) { if (tun) tun(); const a = X.jetzt() === 't-' + id && !q('#tipp').hidden && T.gesehen(id); UI.show('menu'); UI.show('werkstatt'); if (tun) tun(); return a && X.jetzt() === ''; };
      const heiss = SP.fusionOf('streu', 'flamme') + ':1', hi = { 'blase:1': 1 }; hi[heiss] = 1;
      tipp('einbau', { 'blase:1': 1, 'gewehr:1': 1 }, ['blase:1']); const t1 = einmal('einbau');
      tipp('hitze', hi, [heiss, 'blase:1'], { heiz: 1 }); const t2 = einmal('hitze');
      tipp('stufe', { 'blase:1': 1 }, ['blase:1'], { credits: 9000 }); const t3 = X.jetzt() === '' && einmal('stufe', function () { UI.ws.pickSlot(0); UI.render(); });
      tipp('geraete', { 'blase:1': 1 }, ['blase:1']); const t4 = einmal('geraete', function () { UI.wsTab('geraete'); });
      tipp('bank', { 'blase:1': 1 }, ['blase:1']); const t5 = einmal('bank', function () { UI.wsTab('werkbank'); });
      ok('TT Fünf Tipps, jeder an seinem Ort und genau einmal', T.IDS.length === 5 && t1 && t2 && t3 && t4 && t5);
      s = stand({ 'blase:1': 1, 'gewehr:1': 1 }, ['blase:1']); s.tipps.f = 2; UI.show('werkstatt'); const m1 = X.jetzt() === 't-einbau'; tap('#tipp [data-act="tippZu"]'); UI.wsTab('geraete'); const m2 = X.jetzt() === '' && !T.gesehen('geraete'); UI.show('menu'); UI.show('werkstatt'); UI.wsTab('geraete');
      ok('TT Höchstens ein neuer Tipp je Besuch, ✕ schließt ihn; der nächste kommt beim nächsten Besuch', m1 && m2 && X.jetzt() === 't-geraete');
      const namen = SP.recipeList().map(function (id) { return SP.MODULES[id].name.replace(/\u00ad/g, ''); });
      ok('TT Kein Tipp nennt eine Fusion, und jeder ist ein Satz', T.IDS.every(function (id) { const x = X.liste[id].text; return namen.every(function (n) { return x.indexOf(n) < 0; }) && x.split('. ').length === 1 && x.length < 110; }));

      /* ----- abgeschaltet, im Flug ----- */
      s = neu(); UI.show('spielstand'); const c1 = tap('[data-act="tipps"][data-arg="aus"]') && tp().an === false && q('[data-act="tipps"][data-arg="aus"]').classList.contains('on'); UI.show('werkstatt'); UI.wsTab('geraete'); const c2 = !q('#tipp') && X.jetzt() === '' && all('[data-fuehr]') === 0 && tp().f === 0 && !Object.keys(tp().da).length && Object.keys(s.recipes).length === 0;
      const c3 = neuladen() && tp().an === false; UI.show('spielstand'); tap('[data-act="tipps"][data-arg="an"]'); UI.wsTab('lager'); UI.show('werkstatt');
      ok('TT Abgeschaltet in den Optionen: weder Führung noch Tipp, auch nach dem Neuladen; wieder an, geht es von vorn los', c1 && c2 && c3 && X.jetzt() === 'erste');
      neu(); UI.actions.start(0); let flug = 0; for (let i = 0; i < 60; i++) { if (i === 20) { SP.invAdd('kanone', 1, 1); SP.commit(); } G.sys.hud(); flug += all('#scr-game .tipp') + all('#scr-game [data-fuehr]') + all('.tp-weg'); }
      const g1 = flug === 0 && X.jetzt() === '' && tp().f === 0; G.setPaused(true); UI.run(UI.actions.options); const g2 = all('#overlay [data-act="tipps"]') === 0 && all('#overlay .tipp') === 0; UI.run(UI.actions.optionsBack); G.stop();
      ok('TT Im Flug steht nie ein Tipp, auch nicht in der Pause', g1 && g2);

      /* ----- Hinweis nach dem Flug ----- */
      const r = { idx: 0, win: false, kills: 3, earned: 10, reward: 0, first: 0, bonus: 0, found: [] };
      neu(); UI.onMissionEnd(r); const h1 = all('#overlay .tp-weg') === 1 && q('#overlay [data-fuehr]').dataset.act === 'werkstatt' && q('.tp-weg').textContent.indexOf(SP.MODULES[lance].name.replace(/\u00ad/g, '')) < 0 && !SP.knows(lance);
      tp().f = 2; UI.onMissionEnd(r); const h2 = all('.tp-weg') === 0; tp().f = 0; tp().an = false; UI.onMissionEnd(r);
      ok('TF Nach dem Flug weist das Ergebnisfenster auf die Werkstatt hin, ohne das Rezept zu nennen; nicht, wenn die Führung vorbei oder abgeschaltet ist', h1 && h2 && all('.tp-weg') === 0);
      ok('TF Gemerkt wird über das gewöhnliche Speichern', zahl > 0);
    } finally {
      if (G.S) G.stop(); q('#overlay').className = ''; q('#overlay').innerHTML = '';
      SP.saveReadonly = ro; SP.persist = persist; SP.bericht.roh(ber); SP.FIND_LOHN = lohn; UI.ws.uncombine(); UI.ws.select(null); UI.wsTab('lager'); SP.importSave(keep); UI.show('menu');
    }
  });
})();
