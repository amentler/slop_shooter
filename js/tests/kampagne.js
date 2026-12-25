/* Selbsttest „Kampagne" (?selftest=1): Alles auf einer Seite in Handygrößen (auch mit Browserleiste), gemessen in einem Rahmen echter
   Größe; Auswahl, Start, laufender Einsatz, Verstärkung, stärkeres Schiff, Rückblick; dazu die Höhe des Hauptmenüs. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, tap = t.tap, UI = SP.ui, LV = SP.LEVELS, keep = SP.exportSave(), q = function (x) { return document.querySelector(x); };
    const css = [].map.call(document.styleSheets, function (b) { return [].map.call(b.cssRules, function (r) { return r.cssText; }).join('\n'); }).join('\n');
    const stand = function (n, einsatz) {
      SP.resetSave(); const s = SP.save; LV.slice(0, n).forEach(function (l) { s.completed[l.id] = true; s.bossw[l.boss] = 2; }); s.unlocked = Math.min(LV.length, n + 1);
      if (einsatz) { const id = LV[n].id; s.run.at[id] = { st: 1, pz: 0, fails: 4, hier: 4 }; s.run.live = id; s.credits = 340000; }
      SP.commit(); UI.show('menu'); UI.show('kampagne');
    };
    const an = function () { const e = q('.ka-t.sel'); return e ? +e.dataset.arg : -1; };
    [[360, 560], [360, 640], [390, 844], [640, 300], [640, 360], [844, 390]].forEach(function (g) {
      const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;border:0;visibility:hidden;width:' + g[0] + 'px;height:' + g[1] + 'px'; document.body.appendChild(f);
      const d = f.contentDocument; d.open(); d.write('<!DOCTYPE html><html lang="de"><head><style>' + css + '</style></head><body><div id="app" data-ort="kampagne"></div></body></html>'); d.close();
      const weg = []; let n = 0;
      [[0], [4], [5, true], [8, true], [LV.length]].forEach(function (st) {
        stand(st[0], st[1]);
        LV.forEach(function (l, i) {
          UI.actions.kaWahl(i); d.getElementById('app').innerHTML = q('#scr-panel').outerHTML; n++;
          const p = d.getElementById('panel-body'), b = d.querySelector('.ka-b'), B = b.getBoundingClientRect(), sag = function (x) { weg.push(st[0] + '/' + (i + 1) + ' ' + x); };
          if (p.scrollHeight > p.clientHeight + 1 || p.getBoundingClientRect().bottom > g[1] + 1) sag('rollt ' + p.scrollHeight + '/' + p.clientHeight);
          if (B.bottom > g[1] || B.right > g[0] || b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1) sag('Blatt ' + b.scrollHeight + '/' + b.clientHeight);
          [].forEach.call(d.querySelectorAll('.ka-t, .ka-start .btn'), function (e) {
            const r = e.getBoundingClientRect(), k = e.querySelector('.ka-n');
            if (r.width < 44 || r.height < 44 || r.bottom > g[1] || r.right > g[0]) sag('Fläche ' + Math.round(r.width) + '×' + Math.round(r.height) + ' ' + e.textContent);
            if (k ? k.scrollWidth > k.clientWidth + 1 : e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) sag('Text ' + e.textContent);
          });
        });
      });
      f.remove();
      ok('K Kampagne ' + g.join('×') + ': nichts rollt, jede Fläche ab 44 px, Texte passen (' + n + ' Bilder) ' + weg.length + ' ' + weg.slice(0, 3).join(', '), !weg.length);
    });
    /* Hauptmenü mit laufendem Einsatz und ruhendem Lauf: nichts rollt */
    { stand(5, true); SP.act.endlosStart('neu', { ersetzen: true }); SP.act.endlosVerlassen(); UI.show('menu'); const e = q('#menu-endlos'), weg = [];
      [[360, 560], [360, 640], [390, 844], [640, 300], [640, 360], [844, 390]].forEach(function (g) {
        const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;border:0;visibility:hidden;width:' + g[0] + 'px;height:' + g[1] + 'px'; document.body.appendChild(f);
        const d = f.contentDocument; d.open(); d.write('<!DOCTYPE html><html lang="de"><head><style>' + css + '</style></head><body><div id="app" data-ort="menu">' + q('#scr-menu').outerHTML + '</div></body></html>'); d.close();
        const m = d.getElementById('scr-menu'); if (m.scrollHeight > m.clientHeight + 1 || m.scrollWidth > m.clientWidth + 1) weg.push(g.join('×') + ' ' + m.scrollHeight + '/' + m.clientHeight);
        [].forEach.call(d.querySelectorAll('.menu .btn'), function (b) { const r = b.getBoundingClientRect(); if (r.height && (r.height < 44 || r.top < 0 || r.bottom > g[1] || b.scrollWidth > b.clientWidth + 1)) weg.push(g.join('×') + ' ' + b.textContent); }); f.remove();
      });
      ok('K Hauptmenü rollt in keiner Handygröße, ein ruhender Lauf heißt „Lauf fortsetzen" ' + weg.slice(0, 4).join(', '), !weg.length && !q('#menu-run').hidden && !e.disabled && /Continue run · stage 1/.test(e.textContent));
      SP.act.endlosEnde('neu'); if (SP.endlosWartet()) SP.act.endlosAndenken(null); }
    /* Auswahl und Start */
    stand(3); const a1 = an() === 3 && !!q('.ka-t.dran.sel') && !!q('.ka-b [data-act="start"][data-arg="3"]') && document.querySelectorAll('.ka-b [data-act="start"]').length === 1;
    const a2 = tap('.ka-t[data-arg="0"]') && an() === 0 && !!q('.ka-b [data-act="start"][data-arg="0"]') && q('.ka-b h3').textContent === LV[0].name, a3 = tap('.ka-t[data-arg="7"]') && an() === 7 && !q('.ka-b [data-act="start"]') && /Clear mission 7 first/.test(q('.ka-start').textContent);
    UI.show('menu'); UI.show('kampagne'); const a4 = an() === 3;
    ok('K Die nächste offene Mission ist gewählt, ein Tipp auf Start genügt; Antippen wechselt, Gesperrtes startet nicht', a1 && a2 && a3 && a4);
    const start = UI.actions.start; let flog = ''; UI.actions.start = function (i) { flog = i; }; tap('.ka-b [data-act="start"]'); UI.actions.start = start;
    ok('K Startknopf fliegt die gewählte Mission; Zeichen für geschafft, gesperrt und Bosswaffe stimmen', flog === '3' && document.querySelectorAll('.ka-t .ka-ok').length === 3 && document.querySelectorAll('.ka-t[data-arg] .ka-zu').length === LV.length - 4 && document.querySelectorAll('.ka-t .wicon').length === LV.slice(0, 3).filter(function (l) { return l.boss; }).length);
    stand(5, true); const h = q('.ka-b').textContent, e1 = an() === 5 && /stage 2/i.test(q('.st-btns .pri').textContent) && !!q('[data-act="runQuit"]') && /Reinforcement/.test(h) === SP.hilfe(5) > 0 && SP.hilfe(5) > 0 && !!q('.ka-t.dran .ka-et');
    const schiff = SP.bessereWahl(), e2 = !!schiff && tap('[data-act="zumSchiff"]') && UI.view() === 'hangar';
    ok('K Laufender Einsatz: gewählt, Weiter und Von vorn, Verstärkung; der Hinweis auf ein stärkeres Schiff führt in den Hangar', e1 && e2);
    stand(LV.length); tap('[data-act="kaExtra"]'); const f1 = tap('[data-act="rueckblick"]'); if (UI.actions.abEnde) UI.actions.abEnde('kampagne'); stand(1);
    ok('K Rückblick nur nach dem Ende; kein Eintrag für den Endlosmodus', f1 && !q('[data-act="rueckblick"]') && !q('.ka [data-act="endlosMenu"]') && document.querySelectorAll('.ka-t').length === LV.length);
    UI.show('menu'); SP.importSave(keep);
  });
})();
