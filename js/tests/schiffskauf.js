/* Selbsttest „Schiffskauf" (?selftest=1): Schiffe aus der Werkstatt heraus vergleichen und kaufen (js/ui/hangar.js, workshop.js, bench.js),
   der Weg zurück ins Dock, der ruhige Hinweis auf ein bezahlbares Schiff, Zwischenstation und Endlosmodus. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, tap = t.tap, act = SP.act, UI = SP.ui, keep = SP.exportSave(), q = function (x) { return document.querySelector(x); };
    const zurueck = function () { return q('#scr-panel [data-act="back"]').textContent; }, ZU = '#scr-panel [data-act="back"]';
    const ort = function () { return UI.view() + ' ' + UI.ws.tab() + ' ' + UI.bench.state().shop; }, dock = function () { return UI.view() === 'werkstatt' && UI.ws.tab() === 'lager' && !UI.schiffe.offen(); };
    const meldung = function () { return q('#toast').classList.contains('on') ? q('#toast').textContent : ''; }, stumm = function () { q('#toast').classList.remove('on'); };
    const neu = function (geld, n) { SP.resetSave(); const s = SP.save; s.slots[1] = null; s.credits = geld; for (let i = 0; i < (n || 0); i++) s.completed[SP.LEVELS[i].id] = true; UI.show('menu'); UI.wsTab('lager'); UI.wsShips(false); UI.show('werkstatt'); return s; };
    const spaeter = function () { return !!(q('.hg-go').dataset.sure = 1); };   // die Rückfrage liegt schon länger zurück: ein Doppeltipp kauft nicht
    const breit = window.innerWidth >= 1100;   // am PC ist der Händler immer offen: dort zeigt „Zurück" nur wieder sein erstes Regal

    let s = neu(0);
    const a1 = !!q('.dock-shipbtn') && !q('.dock-neu') && !q('.punkt') && tap('.dock-shipbtn') && document.querySelectorAll('.dock-ship').length === 2 && !!q('.dock-ship.on[data-arg="vanguard"]');
    const a2 = tap('.dock-ship.kauf') && ort() === 'werkstatt haendler schiffe' && !!q('.b-scroll .hg-tile.on[data-arg="stilett"]') && q('.hg-go').disabled && zurueck() === '‹ Workshop';
    ok('SK Schiffsleiste auch mit nur einem Schiff; „New ship" zeigt beim Händler das nächste Schiff, auf das man spart [' + ort() + ']', a1 && a2);
    const b1 = tap(ZU) && (breit || dock()) && !UI.schiffe.offen() && zurueck() === '‹ Menu' && !q('.dock-ships') && tap(ZU) && UI.view() === 'menu';
    ok('SK Zurück führt aus den Schiffen ins Dock und erst von dort ins Menü', b1);

    s = neu(12000); stumm();
    const h = q('.dock-neu'), c1 = !!h && h.textContent.indexOf('Stiletto') >= 0 && h.scrollWidth <= h.clientWidth && !!q('.dock-shipbtn.punkt') && !meldung();
    UI.show('menu'); UI.show('werkstatt'); const c2 = !!q('.dock-neu') && !meldung(); UI.wsTab('waffen'); const c3 = !!q('.b-seg.punkt[data-arg="schiffe"]');
    ok('SK Reicht das Geld, nennt die Werkstatt das Schiff dauerhaft und ohne Meldung; der Händler trägt den Punkt', c1 && c2 && c3);
    UI.wsTab('lager'); const d1 = tap('.dock-neu') && !!q('.hg-tile.on[data-arg="stilett"]') && tap('.hg-go') && s.ship === 'vanguard' && ort() === 'werkstatt haendler schiffe' && spaeter() && tap('.hg-go');
    ok('SK Kauf in der Werkstatt: einmal nachgefragt, danach steht man mit dem neuen Schiff im Dock, ohne Meldung und ohne Hinweis', d1 && s.ship === 'stilett' && s.credits === 0 && !UI.schiffe.offen() && (breit || dock()) && q('.dock-bay').dataset.ship === 'stilett' && !q('.dock-neu') && !q('.punkt') && !meldung());
    UI.wsTab('schiffe'); const e1 = tap('.hg-tile[data-arg="vanguard"]') && tap('.hg-go[data-act="selectShip"]') && s.ship === 'vanguard' && !UI.schiffe.offen();
    UI.wsTab('schiffe'); const e2 = tap('.hg-tile[data-arg="vanguard"]') && tap('.hg-go') && !UI.schiffe.offen() && UI.view() === 'werkstatt';
    ok('SK Wechseln und „Active ship" führen ebenso ins Dock; bezahlbar heißt auch freigeschaltet', e1 && e2 && (s.credits = 60000, UI.render(), q('.dock-neu').dataset.arg === 'phantom'));

    /* Hangar im Hauptmenü */
    s = neu(60000); UI.show('menu'); UI.show('hangar'); const f1 = zurueck() === '‹ Menu' && tap('.hg-tile[data-arg="phantom"]') && tap('.hg-go') && s.ship === 'phantom' && UI.view() === 'hangar' && zurueck() === '‹ Menu' && tap(ZU) && UI.view() === 'menu';
    ok('SK Der Hangar im Hauptmenü bleibt, wie er war', f1);

    /* Zwischenstation: Händler zu */
    s = neu(1e6, 3); act.stageEnd({ idx: 1, st: 0, credits: 0 }); UI.render(); const g1 = !q('.dock-shipbtn') && !q('.dock-neu') && zurueck() === '‹ Station';
    SP.newShip('phantom'); UI.render(); const g2 = tap('.dock-shipbtn') && !q('.dock-ship.kauf') && !q('.dock-neu') && tap('.dock-ship.more') && UI.view() === 'hangar' && zurueck() === '‹ Workshop' && tap(ZU) && UI.view() === 'werkstatt' && zurueck() === '‹ Station';
    UI.wsTab('schiffe'); const g3 = !q('.b-seg[data-arg="schiffe"]') && !q('.hg-go'), schiff = s.ship; act.buyShip('falke');
    ok('SK An der Zwischenstation bleibt alles beim Alten: kein Hinweis, kein Kauf; aus dem Hangar geht es zurück in die Werkstatt', g1 && g2 && g3 && s.ship === schiff);

    /* Endlosmodus: Laufkasse, zurück ins Dock und dann zur Station */
    const persist = SP.persist; SP.persist = function () { return true; };
    try {
      s = neu(0, 4); SP.importSave(SP.exportSave()); act.endlosStart('neu', { ersetzen: true }); UI.wsTab('lager'); UI.show('werkstatt');
      const l = SP.save, i0 = zurueck() === '‹ Station'; l.credits = 12000; UI.render();
      const i1 = !!q('.dock-neu') && tap('.dock-neu') && zurueck() === '‹ Workshop' && tap(ZU) && UI.view() === 'werkstatt' && zurueck() === '‹ Station' && SP.endlosAktiv() === 'neu';
      const i2 = tap('.dock-neu') && tap('.hg-go') && spaeter() && tap('.hg-go') && l.ship === 'stilett' && l.credits === 0 && UI.view() === 'werkstatt' && !UI.schiffe.offen() && tap(ZU) && UI.view() === 'endlos';
      ok('SK Endlosmodus: Hinweis, Kauf aus der Laufkasse und Rückweg über das Dock zur Station', i0 && i1 && i2 && !SP.has(SP.root.ships, 'stilett'));
      act.endlosEnde();
    } finally { SP.persist = persist; }

    /* Keine Fassung unter den Knöpfen am unteren Rand der Bucht, auf keinem Schiff */
    s = neu(0, SP.LEVELS.length); const alt = SP.bessereWahl, eng = []; SP.bessereWahl = function () { return 'schildwall'; };
    Object.keys(SP.SHIPS).forEach(function (id) {
      if (!SP.has(s.ships, id)) SP.newShip(id); act.selectShip(id); UI.wsTab('lager'); UI.render();
      const r = function (x) { return [].slice.call(document.querySelectorAll(x)).filter(function (e) { return e.offsetHeight; }).map(function (e) { return e.getBoundingClientRect(); }); };
      if (r('.dock-neu, .dock-shipbtn').some(function (a) { return r('.dock-bay .sock, .dock-bay .tag').some(function (b) { return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2; }); })) eng.push(id);
    });
    SP.bessereWahl = alt; ok('SK Schiffsleiste und Hinweis verdecken auf keinem Schiff eine Fassung' + (eng.length ? ': ' + eng.join() : ''), !eng.length);
    UI.wsTab('lager'); UI.show('menu'); SP.importSave(keep);
  });
})();
