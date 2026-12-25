/* Selbsttest der Bedienhilfen (?selftest=1): Warnung bei wenig Leben (js/ui/hud.js), Steuerhinweis im ersten Flug (js/ui/steuerhinweis.js).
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
    });
    /* R: Rückblick – der stumme Probeflug für die Bossbilder schreibt keinen Flugbericht und lässt den Schreibschutz, wie er war */
    echt(function () {
      let fertig = false; UI.bildnisse([SP.LEVELS[0].boss], function () { fertig = true; }, true);
      ok('R Rückblick: der Probeflug für die Bossbilder steht nicht in den Flugberichten', fertig && !G.S && SP.bericht.alle().length === 0 && SP.saveReadonly === false);
    });
    UI.show('menu'); SP.importSave(keep);
  });
})();
