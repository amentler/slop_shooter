/* Selbsttest der Bedienhilfen (?selftest=1): Warnung bei wenig Leben (js/ui/hud.js). t = { ok, near, tap }. */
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
    G.stop(); UI.show('menu'); SP.importSave(keep);
  });
})();
