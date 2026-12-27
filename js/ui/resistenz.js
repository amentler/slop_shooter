/* Resistenz der Bosse in der Oberfläche (js/game/resistenz.js): dauerhaftes Zeichen unter der Lebensleiste des Bosses und ein Hinweis in der
   Missionsvorschau, damit man es vor dem Flug weiß. Hängt an sys.hud und an der Ansicht der Kampagne; beide bleiben sonst, wie sie sind. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, UI = SP.ui, X = SP.resistenz, el = document.createElement('span'); let alt = '';
  el.id = 'hud-bossres'; el.hidden = true; document.getElementById('hud-boss').appendChild(el);
  const hud = G.huelle('hud', function (neu) {
    hud(neu); const S = G.S, F = S && S.boss && S.boss.def.stoffe, r = S && S.boss && !S.boss.def.treffer ? sys.resStand() : null, id = F ? 'fest ' + S.boss.type : r ? r.stoff : '';
    if (id === alt) return;
    alt = id; el.hidden = !id;
    if (F) { el.innerHTML = X.festZeichen(F).map(function (q) { return '<b style="color:' + q[1] + '">' + q[0] + '</b>'; }).join(' '); el.style.setProperty('--f', X.festZeichen(F)[0][1]); }
    else if (id) { el.textContent = X.zeichen(id); el.style.setProperty('--f', X.von[id].farbe); }
  });
  /* Missionsvorschau: eine Zeile unter den Daten der gewählten Mission, mit dem Rat, was dagegen hilft. Was in <i> steht, fällt weg, wo der Platz knapp ist (css/kampagne.css) */
  const nach = UI.views.kampagne.after;
  UI.views.kampagne.after = function (root) {
    if (nach) nach(root);
    const t = root.querySelector('.ka-t.sel'), p = root.querySelector('.ka-daten'), l = t && p ? X.vorschau(+t.dataset.arg) : null, w = t && p ? X.schwach(+t.dataset.arg) : '';
    const zeile = function () { const s = document.createElement('p'); s.className = 'ka-res'; p.insertAdjacentElement('afterend', s); return s; };
    if (w) zeile().innerHTML = w;
    const F = t && p && X.fest(SP.missionVon(+t.dataset.arg)); if (F) X.festZeilen(F).reverse().forEach(function (q) { const s = zeile(); s.innerHTML = q[0]; s.style.setProperty('--f', q[1]); });   // jede Zeile rückt vor die vorige
    if (!l) return;
    const s = zeile();
    if (l.stoff) { s.style.setProperty('--f', X.von[l.stoff].farbe); s.innerHTML = '<i>BOSS RESISTS </i>' + X.zeichen(l.stoff) + '<i class="rat"> · MIX WEAPONS</i>'; } else s.innerHTML = '<i>MIXED WEAPONS: </i>NO <i>BOSS </i>RESISTANCE';
  };
})();
