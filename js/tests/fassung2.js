/* Selbsttest „Fassung 2 der Kampagne" (?selftest=1): Start aller Missionen über ihren Platz, Leihflugzeug, Marke „New" und Vorauswahl, Überspringen,
   Tafel der Zusatzeinsätze, Bosse im Endlosmodus und das Zurückholen der Sicherung. Fassung 2 gilt nur für die Dauer der Prüfung. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function fassung2(t) {
    const ok = t.ok, tap = t.tap, K = SP.KAMPAGNE, A = SP.act, G = SP.game, UI = SP.ui, LV = SP.LEVELS, q = function (x) { return document.querySelector(x); }, alle = function (x) { return [].slice.call(document.querySelectorAll(x)); }, j = JSON.stringify;
    const keep = SP.exportSave(), aktiv = K.aktiv, rng = SP.rng, ro = SP.saveReadonly, KEYS = [SP.META.saveKey].concat(SP.KAMPAGNE_KEYS), kept = KEYS.map(function (k) { return localStorage.getItem(k); });
    const stand = function (v, n, mehr) { SP.kampagneAufstellen(v); SP.resetSave(); const s = SP.save; LV.slice(0, n).forEach(function (l) { s.completed[l.id] = true; if (l.boss) s.bossw[l.boss] = 2; }); s.unlocked = Math.min(LV.length, n + 1); if (mehr) mehr(s); return s; };
    const um = function (n, mehr) { stand(1, n, mehr); const x = SP.exportSave(); SP.kampagneAufstellen(2); SP.importSave(x); return SP.save; };
    const zeig = function () { UI.show('menu'); UI.show('kampagne'); }, wahl = function () { const e = q('.ka-t.sel'); return e ? +e.dataset.arg : -1; }, neu = function () { return alle('.ka-neu').map(function (e) { return +e.closest('.ka-t').dataset.arg; }).join(); };
    let seed = 1; SP.rng = function () { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    try {
      SP.saveReadonly = true;
      /* Alle Missionen starten */
      const bad = []; stand(2, 0);
      SP.missionen().forEach(function (L, i) {
        try {
          G.start(i, 0); const D = G.dev(), S = D.S; S.p.inv = 1e9; for (let k = 0; k < 240; k++) D.update(1 / 30);
          if (S.L.id !== L.id || S.stufe !== (L.kampf || L.stufe) || S.beute !== L.stufe || !(L.stufe >= 1) || S.stages !== SP.stagesOf(L).length || SP.missionIdx(L.id) !== i || (L.boss && !SP.BOSSES[L.boss])) bad.push(L.id);
        } catch (e) { bad.push(L.id + ' ' + e.message); } G.stop();
      });
      ok('F alle 15 Missionen der Fassung 2 starten über ihren Platz, Zusatzeinsätze hinter der Kampagne ' + bad.join(', '), !bad.length && LV.length === 11 && SP.missionen().length === 15);

      /* Leihflugzeug: der eigene Stand bleibt der aktive */
      { const s = stand(2, 4), i = SP.missionIdx('ez-morgenstern'), e = SP.EINSAETZE.filter(function (x) { return x.id === 'ez-morgenstern'; })[0], vor = j(s), pkt = s.ships.vanguard.attrs.hull;
        G.start(i, 0); const S = G.S, a1 = S.shipId === 'morgenstern' && S.halter === 'vanguard' && S.weapons.length === e.waffen.length && S.weapons.every(function (w, k) { return e.waffen.some(function (x) { return x.split(':')[0] === w.id; }); }) && j(SP.save) === vor && SP.save === s;
        const h = S.st.hull; G.sys.applyPickup('hull'); const a2 = s.ships.vanguard.attrs.hull > pkt && !s.ships.morgenstern && G.S.st.hull === h && G.S.weapons.length === e.waffen.length;
        G.stop(); const geld = s.credits, r = A.missionEnd({ idx: i, win: true, credits: 7, earned: 7 }), a3 = s.credits === geld + 7 + r.reward + r.first && s.completed['ez-morgenstern'] && s.unlocked === i + 2 && !Object.keys(s.inv).some(function (k) { return e.waffen.indexOf(k) >= 0; });
        const x = lies(SP.exportSave()); ok('F Leihflugzeug: fremdes Schiff und Waffen im Flug, eigener Spielstand unberührt; Geld und Attributpunkte gehen an das eigene Schiff', a1 && a2 && a3 && x.ship === 'vanguard' && !x.ships.morgenstern); }

      /* Marke, Vorauswahl, Überspringen */
      um(2); zeig(); const m1 = wahl() === 2 && neu() === '2' && !!q('.ka-t.dran[data-arg="3"]') && UI.goButton().indexOf('data-arg="2"') > 0;
      for (let k = 0; k < 2; k++) A.missionEnd({ idx: 2, win: false, credits: 0, earned: 0 }); zeig(); const m2 = wahl() === 2 && neu() === '';
      A.missionEnd({ idx: 2, win: false, credits: 0, earned: 0 }); zeig(); const m3 = wahl() === 3 && tap('.ka-t[data-arg="2"]') && /Optional now/.test(q('.ka-daten').textContent);
      stand(2, 2); let r3 = null; for (let k = 0; k < 3; k++) { if (SP.save.unlocked !== 3) r3 = 'früh'; r3 = r3 || (k === 2 ? A.missionEnd({ idx: 2, win: false, credits: 0, earned: 0 }) : (A.missionEnd({ idx: 2, win: false, credits: 0, earned: 0 }), null)); }
      const m4 = r3.vorbei === true && SP.save.unlocked === 4 && SP.naechste() === 3 && A.missionEnd({ idx: 2, win: false, credits: 0, earned: 0 }).vorbei === false && SP.save.unlocked === 4;
      stand(2, 3); for (let k = 0; k < 5; k++) A.missionEnd({ idx: 3, win: false, credits: 0, earned: 0 }); const m5 = SP.save.unlocked === 4;
      stand(2, 2); zeig(); const m6 = neu() === '' && wahl() === 2 && !/undefined/.test(q('.ka').textContent) && !/Boss/.test(q('.ka-daten').textContent);
      ok('F Marke „New" nur für Dazugekommenes, Vorauswahl ist die niedrigste offene; nur der Schleichflug lässt sich nach drei Niederlagen überspringen ' + [m1, m2, m3, m4, m5, m6].map(Number).join(''), m1 && m2 && m3 && m4 && m5 && m6);

      /* Zusatzeinsätze */
      stand(2, 5); zeig(); const z0 = !q('[data-act="kaExtra"]') && alle('.ka-t').length === 11;
      um(6); zeig(); const z1 = alle('.ka-t').length === 12 && tap('[data-act="kaExtra"]') && alle('.ka-g.zus .ka-t[data-arg]').length === 4 && !q('[data-act="rueckblick"]') && alle('.ka-g.zus .ka-t.zu').length === 3 - (SP.zusatzOffen('spiegelmeer') ? 1 : 0);
      const z2 = tap('.ka-t[data-arg="11"]') && !!q('.ka-b [data-act="start"][data-arg="11"]') && /Extra mission 1/.test(q('.ka-vor').textContent), z3 = tap('.ka-t[data-arg="14"]') && !q('.ka-b [data-act="start"]') && /Finish the campaign/.test(q('.ka-b').textContent);
      const z4 = tap('[data-act="kaKampagne"]') && wahl() === SP.naechste() && wahl() < 11, frei0 = SP.save.unlocked; A.stageEnd({ idx: 11, st: 0, credits: 1 }); zeig(); const z5 = wahl() === 11 && !!q('.ka-g.zus') && tap('[data-act="kaKampagne"]') && wahl() < 11 && SP.runLive() === 11;
      UI.show('station'); const z6 = /Extra mission 1/.test(q('.st-mission').textContent); const r11 = A.missionEnd({ idx: 11, win: true, credits: 0, earned: 0 }), z7 = SP.save.unlocked === frei0 && r11.first === 0 && SP.save.run.live === null;
      um(10); zeig(); const z9 = !SP.kampagneFertig() && SP.save.unlocked === 11 && wahl() === 2; SP.save.completed.echo = true; zeig(); const z8 = z9 && SP.kampagneFertig() && tap('[data-act="kaExtra"]') && !!q('.ka-g.zus [data-act="rueckblick"]') && !q('.ka-g.zus .zu') && alle('.ka-g.zus .ka-t').length === 6;
      ok('F Zusatzeinsätze: eigene Tafel, sobald einer offen ist; Start, Etappe und Abschluss laufen hinter der Kampagne und schalten dort nichts frei ' + [z0, z1, z2, z3, z4, z5, z6, z7, z8].map(Number).join(''), z0 && z1 && z2 && z3 && z4 && z5 && z6 && z7 && z8);

      /* Maße in Handygrößen */
      { const css = [].map.call(document.styleSheets, function (b) { return [].map.call(b.cssRules, function (r) { return r.cssText; }).join('\n'); }).join('\n'), weg = [];
        [[360, 560], [360, 640], [390, 844], [640, 300], [640, 360], [844, 390]].forEach(function (g) {
          const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;border:0;visibility:hidden;width:' + g[0] + 'px;height:' + g[1] + 'px'; document.body.appendChild(f);
          const d = f.contentDocument; d.open(); d.write('<!DOCTYPE html><html lang="de"><head><style>' + css + '</style></head><body><div id="app" data-ort="kampagne"></div></body></html>'); d.close();
          [function () { stand(2, 2); }, function () { um(7); }, function () { um(10); }].forEach(function (neuer, st) {
            neuer(); zeig();
            SP.missionen().forEach(function (l, i) {
              if (i >= LV.length && !st) return;
              UI.actions.kaWahl(i); d.getElementById('app').innerHTML = q('#scr-panel').outerHTML;
              const p = d.getElementById('panel-body'), b = d.querySelector('.ka-b'), B = b.getBoundingClientRect(), sag = function (x) { weg.push(g.join('×') + ' ' + st + '/' + (i + 1) + ' ' + x); };
              if (p.scrollHeight > p.clientHeight + 1 || p.getBoundingClientRect().bottom > g[1] + 1) sag('rollt');
              if (B.bottom > g[1] || B.right > g[0] || b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1) sag('Blatt ' + b.scrollHeight + '/' + b.clientHeight);
              [].forEach.call(d.querySelectorAll('.ka-t, .ka-start .btn'), function (e) { const r = e.getBoundingClientRect(), k = e.querySelector('.ka-n');
                if (r.width < 44 || r.height < 44 || r.bottom > g[1] || r.right > g[0]) sag('Fläche ' + e.textContent); if (k ? k.scrollWidth > k.clientWidth + 1 : e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) sag('Text ' + e.textContent); });
            });
          }); f.remove();
        });
        ok('F Kampagnenseite und Zusatztafel passen in alle Handygrößen ' + weg.length + ' ' + weg.slice(0, 4).join(', '), !weg.length); }

      /* Endlosmodus: nur bekannte Bosse */
      { const plaene = function (l) { const o = {}; for (let n = 1; n <= 40; n++) for (let k = 0; k < 2; k++) { const L = SP.endlosPlan(Object.assign({ art: 'schiff' }, l), n, k); if (L.boss) o[L.boss] = 1; } return Object.keys(o).sort().join(); };
        const s = stand(2, 3); delete s.bossw.leviathan; s.completed.guertel = true; const start = A.endlosStart('schiff', { ersetzen: true }), l = SP.endlosLauf('schiff');
        const e1 = start.ok && j(l.bosse) === j(['goliath', 'hydra', 'arachne']) && plaene(l) === 'arachne,goliath,hydra', alt = Object.assign({}, l); delete alt.bosse; const e2 = plaene(alt).split(',').length > 3;
        s.bossw.leviathan = 1; const e3 = l.bosse.length === 3; A.endlosEtappe({ id: l.id, nr: l.nr, cr: 0, praemie: 0, gef: 1, kills: 0, pkt: 0, t: 1, funde: 0 }); const e4 = SP.endlosLauf('schiff').bosse.indexOf('leviathan') > 0;
        SP.importSave(SP.exportSave()); const e5 = SP.endlosLauf('schiff').bosse.length === 4; SP.kampagneAufstellen(1); SP.resetSave(); LV.slice(0, 3).forEach(function (x) { SP.save.completed[x.id] = true; }); A.endlosStart('schiff'); const e6 = !('bosse' in SP.endlosLauf('schiff'));
        A.endlosEnde('schiff'); ok('F Endlosmodus: neue Läufe zeigen nur Bosse, denen man begegnet ist, laufende bleiben, wie sie sind ' + [e1, e2, e3, e4, e5, e6].map(Number).join(''), e1 && e2 && e3 && e4 && e5 && e6); }

      /* Bosse zählen überall zu zehnt */
      um(10); ok('F Bosswaffen und Rückblick kennen weiter genau zehn Bosse', SP.bossWaffen().length === 10 && SP.bossWaffen().every(function (x) { return x.stand > 0 && SP.bossBesiegt(x.boss); }));

      /* Sicherung zurückholen */
      SP.saveReadonly = false; KEYS.forEach(function (k) { localStorage.removeItem(k); });
      stand(1, 4, function (s) { s.credits = 777; }); const a = SP.exportSave(), S = SP.kampagneSicherung; UI.show('spielstand'); const s1 = !q('#save-backup') && SP.kampagneZurueck('erste').why === 'none';
      SP.kampagneAufstellen(2); SP.importSave(a); SP.save.credits = 999; SP.commit(); const b = SP.exportSave(); UI.show('menu'); UI.show('spielstand');
      const s2 = !!q('#save-backup') && alle('#save-backup .btn').length === 2 && tap('[data-act="backupBack"]') && SP.save.credits === 999 && tap('[data-act="backupBack"]') && SP.save.credits === 777 && S().erste === a && S().letzte === b;
      const s3 = SP.kampagneZurueck('letzte').ok && SP.save.credits === 999 && lies(S().letzte).credits === 777 && S().erste === a && lies(localStorage.getItem(KEYS[0])).credits === 999;
      localStorage.setItem(KEYS[2], 'kaputt'); const s4 = SP.kampagneZurueck('letzte').why === 'kaputt' && S().letzte === 'kaputt' && SP.save.credits === 999;
      const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/-platz$/.test(k)) throw new Error('voll'); return set.call(this, k, v); }; let s5 = false; try { s5 = SP.kampagneZurueck('erste').why === 'voll' && SP.save.credits === 999 && S().letzte === 'kaputt'; } finally { Storage.prototype.setItem = set; }
      ok('F Sicherung zurückholen tauscht mit dem jetzigen Stand; ohne Platz oder unlesbar ändert sich nichts ' + [s1, s2, s3, s4, s5].map(Number).join(''), s1 && s2 && s3 && s4 && s5);
    } finally {
      SP.rng = rng; SP.saveReadonly = ro; KEYS.forEach(function (k, i) { if (kept[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, kept[i]); });
      SP.kampagneAufstellen(aktiv); UI.show('menu'); SP.importSave(keep);
    }
    function lies(x) { return JSON.parse(x); }
  });
})();
