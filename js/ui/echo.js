/* Echo in der Oberfläche: Leiste mit dem Durchgang und seiner Zeit (S.echo, js/game/echo.js). Der helle Teil am Ende ist die Zeit, in der die Knoten offen sind. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, Q = SP.ECHO, A = SP.ui.actions, el = document.createElement('div'); let alt = '', breit = -1;
  el.id = 'hud-echo'; el.hidden = true; el.innerHTML = '<span></span><div class="bar"><b></b><i></i></div>'; document.getElementById('hud').appendChild(el);
  const wort = el.firstChild, balken = el.querySelector('i'), fenster = el.querySelector('b'), hud = sys.hud;
  sys.hud = function (neu) {
    hud(neu); const S = G.S, b = S && S.echo, da = !!b && b.modus !== 'schluss' && b.modus !== 'offen' && !S.over, sig = !da ? '' : [b.et, b.lauf, b.modus === 'spul', b.wdh, !!S.boss].join();
    if (sig !== alt) {
      alt = sig; el.hidden = !da;
      if (da) { el.className = (b.modus === 'spul' ? 'spul' : '') + (S.boss ? ' boss' : ''); wort.textContent = b.modus === 'spul' ? 'Zurück' : 'Durchgang ' + (b.lauf + 1) + ' von ' + b.E.knoten.length + (b.wdh ? ' · noch einmal' : ''); const a = sys.echoAuf(b) / b.E.dauer, z = b.E.auf[1] / b.E.dauer; fenster.style.left = 100 * a + '%'; fenster.style.width = 100 * (z - a) + '%'; }
    }
    if (da) { const w = Math.round(b.z / b.E.dauer * 200) / 2; if (w !== breit) { breit = w; balken.style.width = w + '%'; } }
  };
  const start = A.prStart; A.prStart = function (id) { sys.echoMerk(0); start(id); };   // aus der Liste beginnt es vorn, „Noch einmal“ in der erreichten Etappe
})();
