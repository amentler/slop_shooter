/* Resistenz der Bosse in der Oberfläche (js/game/resistenz.js): dauerhaftes Zeichen unter der Lebensleiste des Bosses und ein Hinweis in der
   Missionsvorschau, damit man es vor dem Flug weiß. Hängt an sys.hud und an der Ansicht der Kampagne; beide bleiben sonst, wie sie sind. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, UI = SP.ui, X = SP.resistenz, el = document.createElement('span'); let alt = '';
  el.id = 'hud-bossres'; el.hidden = true; document.getElementById('hud-boss').appendChild(el);
  const hud = sys.hud;
  sys.hud = function (neu) {
    hud(neu); const S = G.S, r = S && S.boss && !S.boss.def.treffer ? sys.resStand() : null, id = r ? r.stoff : '';
    if (id === alt) return;
    alt = id; el.hidden = !id;
    if (id) { el.textContent = X.zeichen(id); el.style.setProperty('--f', X.von[id].farbe); }
  };
  /* Missionsvorschau: eine Zeile bei den Daten der gewählten Mission */
  const nach = UI.views.kampagne.after;
  UI.views.kampagne.after = function (root) {
    if (nach) nach(root);
    const t = root.querySelector('.ka-t.sel'), p = root.querySelector('.ka-daten'), l = t && p ? X.vorschau(+t.dataset.arg) : null;
    if (!l) return;
    const s = document.createElement('span'); s.className = l.stoff ? 'ka-res' : 'ka-res ok';
    if (l.stoff) { s.style.setProperty('--f', X.von[l.stoff].farbe); s.textContent = 'BOSS ' + X.ansage(l.stoff); } else s.textContent = 'MIXED WEAPONS: NO BOSS RESISTANCE';
    p.appendChild(s);
  };
})();
