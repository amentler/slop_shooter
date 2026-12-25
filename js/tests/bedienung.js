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
    UI.show('menu'); SP.importSave(keep);
  });
})();
