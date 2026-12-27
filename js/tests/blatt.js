/* Selbsttest „Waffenblatt" (?selftest=1): Am Schiff darf das Blatt auf keinem Handy rollen. Gemessen wird in einem Rahmen echter
   Handygröße (die Media-Queries greifen dort) mit den ungünstigsten Waffen: längste Namen, meiste Eigenschaften, gedrosselt, warnend.
   t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function blatt(t) {
    const ok = t.ok, tap = t.tap, UI = SP.ui, A = UI.actions, keep = SP.exportSave(), q = function (x) { return document.querySelector(x); };
    const css = [].map.call(document.styleSheets, function (b) { return [].map.call(b.cssRules, function (r) { return r.cssText; }).join('\n'); }).join('\n');
    const setz = function (key) {
      const s = SP.save, p = SP.parseKey(key); s.inv = { 'blase_flamme_kanone_streu:3:10:7': 1, 'laser:2': 1 }; s.inv[key] = 1;
      s.slots = s.slots.map(function (x, i) { return [key, 'blase_flamme_kanone_streu:3:10:7', 'laser:2'][i] || null; }); s.credits = p.lvl > 1 ? 1 : 9e8;
      UI.ws.select(null); UI.render(); A.selS(0);
    };
    SP.resetSave(); SP.newShip('phantom'); SP.save.ship = 'phantom'; SP.devFit('phantom', { gen: 4, boost: 1, tractor: 1 }, 1, 4); UI.show('werkstatt');
    /* Kandidaten: je acht Waffen mit dem längsten Namen, dem längsten Wort und den meisten Eigenschaften */
    const alle = Object.keys(SP.MODULES).filter(SP.istWaffe), vorn = function (f) { return alle.slice().sort(function (a, b) { return f(b) - f(a); }).slice(0, 8); };
    const wahl = {}; [function (id) { return SP.MODULES[id].name.length; }, function (id) { return Math.max.apply(null, SP.MODULES[id].name.split(/[ -]/).map(function (w) { return w.length; })); },
      function (id) { return SP.traitOrder(id, 10).length; }].forEach(function (f) { vorn(f).forEach(function (id) { wahl[id] = 1; }); });
    const ids = Object.keys(wahl).concat('blase_kanone', 'blase_streu'), w0 = window.innerWidth, h0 = window.innerHeight, groesse = function (w, h) { window.innerWidth = w; window.innerHeight = h; };
    SP.LEVELS.slice(0, 4).forEach(function (l) { SP.save.completed[l.id] = true; }); SP.act.endlosStart('schiff', { ersetzen: true }); let lauf = 0, undo = 0, marken = 0, meist = 0, wild = 0;
    [[360, 640], [378, 676], [390, 844], [640, 360], [844, 390]].forEach(function (g) {
      const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;border:0;visibility:hidden;width:' + g[0] + 'px;height:' + g[1] + 'px'; document.body.appendChild(f);
      const d = f.contentDocument; d.open(); d.write('<!DOCTYPE html><html lang="de"><head><style>' + css + '</style></head><body><div id="app" data-ort="menu"></div></body></html>'); d.close();
      const rollt = [], eng = [], klein = []; groesse(g[0], g[1]);
      ids.forEach(function (id) {
        [':1:9:5:7', ':10:9:5:7', ':1:9:5:7 ', ':10:9:5:7:12', ':10:9:5:7:12 ', ':1:9:5:7:12 '].forEach(function (z, nr) {   // 2: eben eingebaut, „Rückgängig" steht im Blatt; 3: veredelt, 4 und 5: im Lauf mit Knopf „Veredeln"
          if (nr > 3) SP.act.endlosBetreten('schiff'); else SP.act.endlosVerlassen();
          setz(id + z.trim()); if (nr === 2) { SP.save.slots[0] = null; UI.ws.select(null); UI.fit.install(id + z.trim(), 0); UI.render(); undo += q('#ws-detail .fit-u') ? 1 : 0; } if (g[0] === 360) { if (document.querySelectorAll('.dock-top .hz').length > 1) marken++; meist = Math.max(meist, SP.traitOrder(id, 10).length); }
          if (nr > 3) lauf += q('#ws-detail .v-kn') ? 1 : 0;
          d.getElementById('app').innerHTML = q('#scr-panel').outerHTML;
          const b = d.getElementById('ws-detail'), r = function (x) { return b.querySelector(x).getBoundingClientRect(); }, B = b.getBoundingClientRect(), name = r('h3');
          if (b.scrollHeight > b.clientHeight + 1 || r('.btns.top').bottom > B.bottom || r('.rate .rn-h:last-child').bottom > B.bottom || r('.stufe .rn-h:last-child').bottom > B.bottom) rollt.push(id + z + ' ' + b.scrollHeight + '/' + b.clientHeight);
          const wi = b.querySelector('.wild'); if (wi && wi.offsetHeight) { wild++; if (wi.scrollWidth > wi.clientWidth || wi.getBoundingClientRect().bottom > B.bottom + 1) eng.push(id + z + ' Zeile ab Stufe 7'); }
          if (b.querySelector('h3').scrollWidth > name.width + 1 || [].some.call(b.querySelectorAll('.w-eig > *'), function (e) { return e.getBoundingClientRect().right > name.right + 1 || Math.abs(e.getBoundingClientRect().top - r('.w-eig > *').top) > 12; })) eng.push(id + z);
          const v = b.querySelector('.v-kn'); if (v && (v.getBoundingClientRect().bottom > B.bottom || v.scrollWidth > v.clientWidth + 1)) eng.push(id + z + ' Veredeln');
          if (['.raus', '.stufe .rn-h:first-child', '.stufe .rn-h:last-child', '.rate .rn-h:first-child', '.rate .rn-h:last-child', '[data-act="combine"]'].some(function (x) { const e = r(x); return e.width < 44 || e.height < 44; })) klein.push(id + z);
        });
      });
      ok('B Waffenblatt ' + g.join('×') + ': kein Rollen, Name und Eigenschaften passen, Knöpfe ab 44 px (' + ids.length + ' ungünstigste Waffen) ' + [rollt.length, eng.length, klein.length].join('/') + ' ' + rollt.concat(eng, klein).slice(0, 3).join(', '), !rollt.length && !eng.length && !klein.length);
      if (g[0] === 640) {
        const a = d.querySelector('.dock-test').getBoundingClientRect(), z = [].every.call(d.querySelectorAll('.dock-stats .wb-r, .dock-stats .hz'), function (e) { const x = e.getBoundingClientRect(); return x.width > 30 && e.scrollWidth <= e.clientWidth + 1 && (x.right <= a.left || x.left >= a.right || x.bottom <= a.top || x.top >= a.bottom); });
        ok('B Handy quer: „Schießstand" überdeckt weder Balken noch Warnmarken über dem Schiff', a.width > 44 && z);
      }
      f.remove();
    });
    SP.act.endlosVerlassen(); SP.act.endlosEnde('schiff');
    delete window.innerWidth; delete window.innerHeight; if (window.innerWidth !== w0) groesse(w0, h0);
    ok('B Zu den gemessenen Fällen gehören zwei Warnmarken und mindestens acht Eigenschaften [' + marken + ', ' + meist + '], auch „Rückgängig" [' + undo + '] und die Zeile ab Stufe 7 [' + wild + ']', wild > 20 && undo === ids.length * 5 && lauf === ids.length * 10 && marken > 0 && meist >= 8);
    /* Eigenschaften: eine Zeile mit Rest, ein Tipp zeigt alle, noch einer schließt */
    const viel = vorn(function (id) { return SP.traitOrder(id, 10).length; })[0], n = SP.traitOrder(viel, 10).length; setz(viel + ':10');
    const rest = q('#ws-detail .w-eig .mehr'), da = document.querySelectorAll('#ws-detail .w-eig .eig:not(.mehr)').length, offen = function () { return q('#ws-detail .eig-alle').offsetHeight > 0; };
    const vor = offen(), auf = tap('#ws-detail button.w-eig') && offen() && document.querySelectorAll('#ws-detail .eig-alle li').length === n, zu = tap('#ws-detail .eig-alle') && !offen();
    ok('B Eigenschaften: „+' + (n - da) + '" für den Rest, ein Tipp zeigt alle ' + n + ', noch einer schließt', !!rest && rest.textContent === '+' + (n - da) && !vor && auf && zu);
    /* Kühler: nach dem Ausbauen der Waffe steht der Ausbau des Kühlers gleich da */
    const sichtbar = function (x) { const e = q(x), b = q('#ws-detail').getBoundingClientRect(), r = e && e.getBoundingClientRect(); return !!e && r.height >= 44 && r.top >= b.top && r.bottom <= b.bottom; };
    setz('blase_kanone:1'); const k1 = tap('#ws-detail .raus') && !SP.save.slots[0] && !!SP.fitAt('phantom', 'wcool', 0) && !!q('.sock.sel[data-arg="0"]') && sichtbar('#ws-detail [data-act="gearOut"]') && tap('#ws-detail [data-act="gearOut"][data-arg="wcool|0"]') && !SP.fitAt('phantom', 'wcool', 0);
    ok('B Waffe ausgebaut: die leere Fassung bietet den Ausbau des Kühlers an', k1);
    UI.ws.select(null); UI.show('menu'); SP.importSave(keep);
  });
})();
