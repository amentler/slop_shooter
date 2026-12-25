/* Selbsttest der Bedienhilfen (?selftest=1): Warnung bei wenig Leben (js/ui/hud.js), Steuerhinweis im ersten Flug (js/ui/steuerhinweis.js),
   Ergebnisfenster (js/ui/shell.js: Ursache der Niederlage, Funde als Kacheln, Achievements des Flugs, Weg in die Werkstatt), Zeichen der
   Upgrades (js/gfx/beute.js), Ort der Einblendungen (js/ui/achievements.js), Zurück-Taste (js/ui/zurueck.js).
   t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, UI = SP.ui, G = SP.game, $ = function (id) { return document.getElementById(id); }, keep = SP.exportSave();
    const ton = function (n) { return SP.audio.stats().by[n] || 0; };

    /* B: wenig Leben – an bei höchstens 30 %, aus erst über 36 %, ein Ton je Unterschreiten, nichts mehr nach der Zerstörung */
    SP.resetSave(); SP.save.balken = 1; SP.save.ship = 'vanguard'; UI.actions.start(0);
    {
      const S = G.S, p = S.p, hb = document.querySelector('#hud .hb.hull'), w = hb.querySelector('.hb-w'), t0 = ton('hullLow');
      const bei = function (q) { p.hull = S.st.hull * q; G.sys.hud(); return (hb.classList.contains('warn') ? 'W' : '-') + ($('hud').classList.contains('wenig') ? 'R' : '-') + w.textContent; };
      const a = bei(1) + bei(0.31), b = bei(0.3), t1 = ton('hullLow') - t0, c = bei(0.35) + bei(0.12), t2 = ton('hullLow') - t0, d = bei(0.37), e = bei(0.2), t3 = ton('hullLow') - t0;
      p.dead = true; const f = bei(0); p.dead = false; p.hull = S.st.hull;
      ok('B wenig Leben: Warnung ab 30 %, bleibt bis über 36 %, ein Ton je Unterschreiten, aus nach der Zerstörung', a === '----' && b === 'WRLow hull' && t1 === 1 && c === 'WRLow hullWRLow hull' && t2 === 1 && d === '--' && e === 'WRLow hull' && t3 === 2 && f === '--');
      const k = getComputedStyle($('hud'), '::after');
      ok('B wenig Leben: der Schein liegt nur am Rand und fängt keine Berührung ab', k.pointerEvents === 'none' && /inset/.test(k.boxShadow) && k.backgroundColor === 'rgba(0, 0, 0, 0)');
    }
    G.stop();

    /* S: Steuerhinweis – nur im ersten echten Flug, weg nach der ersten Bewegung, kommt danach nicht wieder */
    {
      const H = UI.steuerhinweis, el = $('hud-steuer'), ro = SP.saveReadonly, persist = SP.persist, zeigt = function () { return H.an() && el.classList.contains('an'); };
      SP.persist = function () { return true; };   // der echte Speicher bleibt unberührt
      try {
        SP.resetSave(); H.vergiss(); UI.actions.start(0); const s0 = !zeigt();   // Entwicklerlauf: kein Hinweis
        SP.saveReadonly = false; UI.actions.start(0);
        const s1 = zeigt() && /^Drag anywhere/.test(el.textContent) && getComputedStyle(el).pointerEvents === 'none';
        G.S.p.x += 10; G.sys.hud(); const s2 = zeigt(); G.S.p.x += 30; G.sys.hud(); const s3 = !zeigt() && !el.classList.contains('an');
        UI.actions.start(0); const s4 = !zeigt();
        H.vergiss(); SP.save.completed[SP.LEVELS[0].id] = true; UI.actions.start(0); const s5 = !zeigt(); SP.save.completed = {};
        UI.actions.start('test'); const s6 = !zeigt(); UI.actions.quit();
        UI.actions.start(0); const s7 = zeigt(); G.S.over = 'lose'; G.sys.hud(); const s8 = !zeigt(); G.S.over = null;
        UI.actions.start(0); const s9 = zeigt();   // nie bewegt: der nächste Flug zeigt ihn wieder
        ok('S Steuerhinweis: im ersten echten Flug, nicht im Entwicklerlauf, im Testgelände oder nach einer geschafften Mission', s0 && s1 && s5 && s6 && s7);
        ok('S Steuerhinweis: bleibt bei kleinem Ruck, verschwindet nach der ersten Bewegung und kommt nicht wieder; ohne Bewegung beim nächsten Flug erneut', s2 && s3 && s4 && s8 && s9);
        UI.actions.quit();
      } finally { SP.saveReadonly = ro; SP.persist = persist; H.vergiss(); }
    }
    /* Echter Flug statt Entwicklerlauf: mit Flugbericht und Abrechnung. Der Speicher und die Berichte davor bleiben unberührt. */
    const echt = function (tun) {
      const ro = SP.saveReadonly, persist = SP.persist, ber = JSON.stringify(SP.bericht.alle());
      SP.persist = function () { return true; }; SP.saveReadonly = false; SP.bericht.roh('[]');
      try { tun(); } finally { if (G.S) G.stop(); SP.saveReadonly = ro; SP.persist = persist; SP.bericht.roh(ber); $('overlay').className = ''; $('overlay').innerHTML = ''; }
    };
    const stirb = function (wer) { const S = G.S, p = S.p; for (let i = 0; i < 80 && !p.dead; i++) { p.inv = 0; G.sys.hurt(1e6, wer); } return S.over === 'lose'; };

    /* N: Niederlage – das Fenster nennt den letzten Treffer und wie knapp es war; der Neustart bleibt einen Tipp entfernt */
    {
      const U = UI.ursache, text = function (v) { const d = document.createElement('div'); d.innerHTML = U(v); return d.textContent; }, V = function (o) { return Object.assign({ aus: 'verloren', e: 1, von: 1, welle: [10, 40] }, o); };
      ok('N Ursache: ohne Bericht und nach einem Sieg nichts; letzter Treffer mit Angriffsart, Namen aus den Daten maskiert',
        U(null) === '' && U(V({ aus: 'sieg', durch: 'Drone' })) === '' && text(V({ durch: 'Hunter', art: 'Shot' })) === 'Final hit: Hunter · shot25% of the way to the boss' &&
        text(V({ durch: 'Environment', von: 3 })) === 'Final hit: a hazard in the field25% of the way to the guardian' && U(V({ durch: '<i>', art: 'Ramming' })).indexOf('&lt;i&gt;</b> · collision') > 0);
      ok('N Abstand: Restleben des Bosses, bis 20 % hervorgehoben; ohne Boss der Anteil des Wegs',
        text(V({ durch: 'Goliath', art: 'Beam', boss: ['Goliath', 30, 12] })) === 'Final hit: Goliath · beamSo close: Goliath had only 12% health left' && /class="knapp"/.test(U(V({ durch: 'x', boss: ['Goliath', 30, 20] }))) &&
        text(V({ durch: 'Goliath', art: 'Wave', boss: ['Goliath', 30, 64] })) === 'Final hit: Goliath · shockwaveGoliath had 64% health left' && !/knapp"/.test(U(V({ durch: 'x', boss: ['Goliath', 30, 21] }))) &&
        text(V({ durch: 'Drone', boss: ['Goliath', 30, 0] })) === 'Final hit: Drone' && text(V({ durch: 'Drone', welle: [40, 40] })) === 'Final hit: Drone99% of the way to the boss');
    }
    echt(function () {
      SP.resetSave(); SP.save.balken = 1; UI.actions.start(0);
      const S = G.S, D = G.dev(), L = SP.LEVELS[0], o = $('overlay'), fehl = function () { const e = SP.save.run.at[L.id]; return e ? e.fails : 0; };
      const tot = stirb(D.spawnEnemy('drone', 200, 200) || S.enemies[S.enemies.length - 1]);
      G.setPaused(true); const p1 = tot && !G.isPaused() && !o.classList.contains('on');
      for (let i = 0; i < 200 && !S.ended; i++) D.update(1 / 60);
      const u = o.querySelector('.box.lose .ursache'), n1 = S.ended && !!u && u.textContent.indexOf('Final hit: ' + SP.ENEMIES.drone.name + ' · collision') === 0 && /% of the way to the (boss|guardian)$/.test(u.textContent);
      const f1 = fehl(), n2 = t.tap('#overlay [data-act="retry"]') && !!G.S && G.S !== S && !o.classList.contains('on');
      ok('N Fenster „Ship destroyed": Ursache und Abstand aus dem Flugbericht, ein Tipp bis zum neuen Flug', n1 && n2);
      /* P: Wer in den Sekunden nach der Zerstörung pausieren oder abbrechen will, entgeht der Niederlage nicht */
      const tot2 = stirb(null); G.stop();
      ok('P nach der Zerstörung: keine Pause mehr, und ein Abbruch vor dem Ergebnis zählt als Niederlage', p1 && f1 === 1 && tot2 && fehl() === 2);
      /* W: Die Werkstatt gehört zur Zeit zwischen den Flügen – aus dem Ergebnisfenster ist sie einen Tipp entfernt */
      UI.actions.start(0); stirb(null); for (let i = 0; i < 200 && !G.S.ended; i++) G.dev().update(1 / 60);
      const w1 = !!o.querySelector('.box.lose') && t.tap('#overlay [data-act="werkstatt"]') && UI.view() === 'werkstatt' && !G.S && $('scr-panel').classList.contains('on');
      UI.actions.start(0); const S3 = G.S; G.sys.applyPickup('weapon', { id: 'laser', lvl: 2 }); G.sys.applyPickup('weapon', { id: 'laser', lvl: 1 }); G.sys.applyPickup('rate'); G.sys.applyPickup('hull');
      S3.over = 'win'; S3.overT = 0; G.dev().update(1 / 60);
      const box = o.querySelector('.box.win'), best = box && box.querySelectorAll('.fund.best'), neu = box && box.querySelector('[data-act="werkstatt"] .st-neu'), alle = box ? box.querySelectorAll('.fund').length : 0;
      ok('F Sieg: Funde als Kacheln, der beste vorn und hervorgehoben, Waffen mit Bild, Upgrades mit Zeichen (' + alle + ')', !!box && alle >= 4 && best.length === 1 && best[0] === box.querySelector('.fund') && /^Laser 2Best find$/.test(best[0].textContent) && !!best[0].querySelector('canvas.wicon') &&
        box.querySelectorAll('.fund svg.bz').length >= 2 && box.querySelector('.funde').textContent.indexOf('Hull +' + SP.DROP_PTS + ' points') > 0);
      ok('F Sieg: Der Knopf zur Werkstatt nennt die Zahl der neuen Teile', !!neu && SP.save.neu.length > 0 && neu.textContent === SP.save.neu.length + ' new');
      ok('W Werkstatt: nach Sieg und nach Niederlage mit einem Tipp', w1 && t.tap('#overlay [data-act="werkstatt"]') && UI.view() === 'werkstatt' && !G.S && $('scr-panel').classList.contains('on'));
    });
    /* F: Fundkacheln – Rangfolge des besten Fundes, Namen aus den Daten maskiert, ohne Funde nichts */
    {
      const d = document.createElement('div'), bau = function (l) { d.innerHTML = UI.funde(l); return [].map.call(d.querySelectorAll('.fund'), function (x) { return (x.classList.contains('best') ? '*' : '') + x.textContent; }).join('|'); };
      const hull = { name: 'Hull', n: 4, pts: true, type: 'hull' }, rate = { name: 'Fire Rate Upgrade', n: 1, pts: false, type: 'rate' }, wing = { name: 'Wingman', n: 2, pts: false, type: 'wing' }, l2 = { name: 'Laser 2', n: 1, pts: false, key: SP.key('laser', 2), type: 'weapon' }, l4 = { name: 'Laser 4', n: 2, pts: false, key: SP.key('laser', 4), type: 'weapon' };
      ok('F Kacheln: höchste Waffenstufe vor Flügelmann, Upgrade und Punkten; ein einzelner Fund ohne Schild „Best find"; ohne Funde nichts',
        UI.funde([]) === '' && UI.funde(null) === '' && bau([hull, l2, rate, l4, wing]) === '*Laser 4 ×2Best find|Hull +4 points|Laser 2|Fire Rate Upgrade|Wingman ×2' &&
        bau([hull, rate, wing]) === '*Wingman ×2Best find|Hull +4 points|Fire Rate Upgrade' && bau([hull, rate]) === '*Fire Rate UpgradeBest find|Hull +4 points' && bau([hull]) === '*Hull +4 points' && bau([{ name: '<b>x', n: 1 }]) === '*<b>x');
      ok('F Zeichen: jedes Upgrade hat einen eigenen Umriss, Leben, Schild und Energie den ihres Balkens',
        Object.keys(SP.PICKUPS).every(function (k, i, a) { const p = SP.gfx.beuteZeichen(k); return p.length > 20 && a.every(function (j) { return j === k || SP.gfx.beuteZeichen(j) !== p; }) && SP.gfx.beuteSvg(k).indexOf(p) > 0; }) &&
        ['hull', 'shield', 'energy'].every(function (k) { return SP.gfx.beuteZeichen(k) === UI.zeichen.pfad[k]; }) && SP.gfx.beuteSvg('weapon') === '');
    }
    /* E: Achievements – was ein Flug brachte, steht im Ergebnisfenster; eingeblendet wird nur im Flug, im Hauptmenü und auf ihrer Seite */
    {
      const E = SP.erfolge, lf = E.letzterFlug, el = $('erfolg'), a = E.liste().slice(0, 5), d = document.createElement('div');
      const melde = function (n) { UI.erfolgTakt(true); SP.emit('erfolg', { neu: a.slice(0, n), cr: 0, medaille: null }); UI.erfolgTakt(); return el.classList.contains('on'); };
      try {
        E.letzterFlug = function () { return null; }; const e0 = UI.erfolgFenster() === '';
        E.letzterFlug = function () { return { m: 'x', neu: [], cr: 0, medaille: { m: 'x', name: 'Mission', art: 1, rate: 3, neu: false } }; }; const e1 = UI.erfolgFenster() === '';
        UI.show('menu'); melde(1);
        E.letzterFlug = function () { return { m: 'x', neu: a.slice(0, 1), cr: 0, medaille: { m: 'x', name: 'Mission', art: 2, rate: 3.25, neu: true } }; }; d.innerHTML = UI.erfolgFenster();
        const e2 = d.querySelectorAll('.erf-z').length === 2 && d.textContent.indexOf(a[0].n) >= 0 && d.textContent.indexOf(SP.MEDAILLEN.name[2] + ' · Mission') > 0 && !el.classList.contains('on') && !UI.erfolgWarte().length;
        E.letzterFlug = function () { return { m: 'x', neu: a, cr: 0, medaille: null }; }; d.innerHTML = UI.erfolgFenster();
        ok('E Ergebnisfenster: neue Achievements und Medaille des Flugs als Zeilen, höchstens zwei und der Rest als Zahl; die Einblendung dazu entfällt; ohne Neues nichts', e0 && e1 && e2 && d.querySelectorAll('.erf-z').length === 2 && /and 3 more/.test(d.textContent));
        const orte = ['menu', 'erfolge', 'werkstatt', 'hangar', 'kampagne', 'station'].map(function (v) { UI.show(v); return melde(1) ? v : ''; }).join(',');
        UI.show('werkstatt'); const h1 = !melde(1) && UI.erfolgWarte().length === 1; UI.show('menu'); UI.erfolgTakt(); const h2 = el.classList.contains('on') && !UI.erfolgWarte().length;
        ok('E Einblendung: nie in Werkstatt, Hangar, Kampagne oder Zwischenstation – sie wartet bis zum Hauptmenü (' + orte + ')', orte === 'menu,erfolge,,,,' && h1 && h2 && !el.classList.contains('rand'));
        UI.h.screen('game'); const h3 = !melde(1) && UI.erfolgHalt() === true; UI.show('menu');
        ok('E Einblendung: nie über dem Ergebnisfenster', h3 && UI.erfolgHalt() === false);
      } finally { E.letzterFlug = lf; UI.erfolgTakt(true); UI.show('menu'); }
    }
    /* Z: Zurück-Taste – Zuordnung, Lage und die Wache im Verlauf (hier ein nachgebauter Verlauf) */
    {
      const Z = UI.zurueck, z = function (flug, pause, fenster, view) { return Z.ziel({ flug: flug, pause: pause, fenster: fenster, view: view || 'kampagne' }); };
      ok('Z Zuordnung: Flug -> Pause; Fenster -> schließen; Ansicht -> zurück; Hauptmenü -> System',
        z(true, false, '') === 'pause' && z(true, true, 'pause') === 'weiter' && z(true, true, '') === 'weiter' && z(true, true, 'optionen') === 'optionenZu' && z(true, false, 'ergebnis') === 'verlassen' &&
        z(false, false, '', 'werkstatt') === 'zurueck' && z(false, false, '', 'station') === 'zurueck' && z(false, false, '', 'menu') === 'system' && z(false, false, 'rueckblick', 'menu') === 'rueckblickZu' && z(true, false, 'rueckblick') === 'rueckblickZu');
      /* nachgebauter Verlauf: st = Einträge, i = wo er steht; druck = die Taste (ohne Eintrag davor verlässt sie die Seite: 'raus') */
      const V = { st: [null], i: 0, pushState: function (s) { V.st.length = V.i + 1; V.st.push(s); V.i++; }, go: function (n) { V.i += n; Z.taste(); } }; Object.defineProperty(V, 'state', { get: function () { return V.st[V.i]; } });
      const druck = function () { if (!V.i) return 'raus'; V.i--; return Z.taste(); }, finger = Z.abgleich;   // eine Berührung
      const wo = function () { const l = Z.lage(); return (l.flug ? 'F' : '') + (l.pause ? 'P' : '') + l.fenster + ':' + l.view + ':' + V.i; };
      try {
        UI.show('menu'); Z.verlauf(V); Z.abgleich(); const a0 = wo(), d0 = druck();
        UI.show('kampagne'); const a1 = wo(); UI.show('werkstatt'); const a2 = wo(), d1 = druck(), a3 = wo(), d1b = druck();   // zurück ins Hauptmenü: Die Wache ist wieder weg
        UI.show('kampagne'); UI.actions.start(0); finger(); const b0 = wo(), d2 = druck(), b1 = wo(); UI.actions.options(); const b2 = wo(), d3 = druck(), b3 = wo(), d4 = druck(), b4 = wo();
        V.i = 1; Z.taste(); const v1 = wo();   // „vorwärts“ ist kein Druck auf Zurück
        finger(); const b5 = wo(); G.S.over = 'win'; G.S.overT = 0; G.dev().update(1 / 60); const c0 = wo(), d5 = druck(), c1 = wo(), d6 = druck(), c2 = wo(), d7 = druck();
        ok('Z Ansichten: Im Hauptmenü liegt keine Wache und die Taste gehört dem System; sonst liegt sie in voller Tiefe, zurück führt ins Hauptmenü', a0 === ':menu:0' && d0 === 'raus' && a1 === ':kampagne:3' && a2 === ':werkstatt:3' && d1 === 'zurueck' && a3 === ':menu:0' && d1b === 'raus');
        ok('Z Flug: Pause, aus den Optionen zurück in die Pause, weiter – drei Drucke ohne Berührung; die nächste Berührung füllt die Wache auf',
          b0 === 'F:kampagne:3' && d2 === 'pause' && b1 === 'FPpause:kampagne:2' && b2 === 'FPoptionen:kampagne:2' && d3 === 'optionenZu' && b3 === 'FPpause:kampagne:1' && d4 === 'weiter' && b4 === 'F:kampagne:0' && v1 === 'F:kampagne:1' && b5 === 'F:kampagne:3');
        ok('Z Ergebnisfenster: zurück führt in die Kampagne, von dort ins Hauptmenü, dann aus dem Spiel', c0 === 'Fergebnis:kampagne:3' && d5 === 'verlassen' && /^:(kampagne|station):2$/.test(c1) && !G.S && d6 === 'zurueck' && c2 === ':menu:0' && d7 === 'raus');
      } finally { if (G.S) G.stop(); $('overlay').className = ''; $('overlay').innerHTML = ''; Z.verlauf(null); UI.show('menu'); }
    }
    /* R: Rückblick – der stumme Probeflug für die Bossbilder schreibt keinen Flugbericht und lässt den Schreibschutz, wie er war */
    echt(function () {
      let fertig = false; UI.bildnisse([SP.LEVELS[0].boss], function () { fertig = true; }, true);
      ok('R Rückblick: der Probeflug für die Bossbilder steht nicht in den Flugberichten', fertig && !G.S && SP.bericht.alle().length === 0 && SP.saveReadonly === false);
    });
    UI.show('menu'); SP.importSave(keep);
  });
})();
