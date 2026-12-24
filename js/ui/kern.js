/* Kernschmelze in der Oberfläche: Reaktorbalken im Flug (S.kern, js/game/kern.js) und die Probe in der Liste der Szenarien (SP.PROBEN, js/data/kern.js).
   Die Probe fliegt mit dem eigenen Schiff; Urteil und Bericht sind die der Szenarien. Muss vor schleichflug.js laden: hängt sich an dieselbe Stelle. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, K = SP.KERN, UI = SP.ui, A = UI.actions, P = SP.pruefstand, Z = SP.szenario, H = UI.h, el = document.createElement('div'); let alt = '', breit = -1;
  el.id = 'hud-kern'; el.hidden = true; el.innerHTML = '<span></span><div class="bar"><i></i></div>'; document.getElementById('hud').appendChild(el);
  const wort = el.firstChild, balken = el.querySelector('i'), waffen = document.getElementById('hud-weapons'), hud = sys.hud;
  sys.hud = function (neu) {
    hud(neu); const S = G.S, b = S && S.kern, k = b ? b.hitze : 0, stumm = !!b && !S.weapons.some(function (w) { return w.on && !w.charge && w.form !== 'aura'; });
    const st = !b ? '' : b.flucht >= 0 ? 'flucht' : b.verloren ? 'frei' : b.alarm > 0 ? 'alarm' : k >= K.hoch ? 'heiss' : k >= K.mitte ? 'warm' : 'kuehl', sig = st + (S && S.boss ? '|b' : '') + (stumm ? '|s' : '');
    if (sig !== alt) {
      alt = sig; el.hidden = !b; el.className = st + (S && S.boss ? ' boss' : ''); waffen.classList.toggle('stumm', stumm && st !== 'flucht');
      wort.textContent = ({ flucht: 'Reaktor birst', frei: 'Feuer frei', alarm: 'Hitzewelle!', heiss: 'Reaktor heiß', warm: 'Reaktor warm', kuehl: 'Reaktor kühl' }[st] || '') + (stumm && st !== 'flucht' && st !== 'alarm' ? ' · Waffen stumm' : '');
    }
    const w = Math.round(k * 200) / 2; if (b && w !== breit) { breit = w; balken.style.width = w + '%'; }
  };

  const sz = UI.views.szenarien, nach = sz.after, KURZ = { leicht: 'leicht', richtig: 'richtig', schwer: 'schwer' }, an = function () { return Z.an() && Z.jetzt().s.sonder; };
  UI.views.szenarien = function () {
    return sz().replace('<!--schleichflug-->', '<!--schleichflug-->' + SP.PROBEN.filter(function (s) { return s.sonder || s.karte.mech; }).map(function (s) { const u = Z.urteil(s.id); return '<div class="sz-s"><button class="sz-z" data-act="prStart" data-arg="' + s.id + '"><span><b>' + s.name + '</b><small>' + (s.eigen ? 'mit deinem Schiff aus der Werkstatt' : SP.SHIPS[s.schiff].name) + '</small></span>' + (u ? '<i class="' + u + '">' + KURZ[u] + '</i>' : '') + '<i class="los">Starten ▸</i></button></div>'; }).join(''));
  };
  UI.views.szenarien.after = nach;
  A.prStart = function (id) { if (G.S) G.stop(); if (P.betreten()) A.szStart(id + '|mission'); };
  A.prWerkstatt = function () { G.stop(); UI.show('werkstatt'); };
  const pause = UI.onPause, ende = UI.onMissionEnd;
  const einfuegen = function () { const q = an() && document.querySelector('#overlay [data-act="quit"]'); if (q) q.insertAdjacentHTML('beforebegin', H.btn('prWerkstatt', '', 'Werkstatt')); };
  UI.onPause = function (v) { pause(v); if (v) einfuegen(); };
  UI.onMissionEnd = function (r) { ende(r); einfuegen(); };
})();
