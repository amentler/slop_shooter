/* Selbsttest der Bedienung mit zwei Fingern (?selftest=1) mit nachgebildeten PointerEvents: ziehen und auslösen zugleich, genau
   einmal je Berührung, Übergabe zwischen Fingern ohne Sprung, Pause, Seite der Waffenknöpfe. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, near = t.near, UI = SP.ui, G = SP.game, $ = function (id) { return document.getElementById(id); }, cv = $('cv');
    /* id 1 ist der erste Finger des Geräts (isPrimary), alle anderen sind weitere */
    const pe = function (type, el, id, x, y) {
      el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', isPrimary: id === 1, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y }));
    };
    const click = function (el, detail) { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: detail })); };
    const mid = function (el) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const fly = function (mods) { G.setTestMods(mods); UI.actions.start('test'); const D = G.dev(); D.S.enemies.length = 0; return D; };

    SP.resetSave();
    let D = fly(['blase', 'lader']);
    const S = D.S, k = 1.25 / SP.gfx.view.cssScale, wb = $('hud-weapons').children, iw = S.weapons.findIndex(function (w) { return !w.charge; }), il = 1 - iw;
    const w = S.weapons[iw], l = S.weapons[il], b = wb[iw];
    let x0 = S.p.tx;
    pe('pointerdown', cv, 1, 200, 300); pe('pointermove', cv, 1, 220, 300);
    const a1 = near(S.p.tx, x0 + 20 * k);
    pe('pointerdown', b, 2, 30, 600);
    const a2 = !w.on && !b.classList.contains('on') && wb[iw] === b && b.classList.contains('press');
    pe('pointermove', b, 2, 90, 500); const a3 = near(S.p.tx, x0 + 20 * k);   // der Finger vom Knopf steuert nicht
    pe('pointermove', cv, 1, 240, 300); const a4 = near(S.p.tx, x0 + 40 * k);
    pe('pointerup', b, 2, 90, 500); click(b, 1);
    ok('Z zwei Finger: der erste zieht weiter, der zweite schaltet die Waffe genau einmal um', a1 && a2 && a3 && a4 && !w.on && !b.classList.contains('press'));
    click(b, 0); const c1 = w.on; click(b, 1); const c2 = !w.on;
    pe('pointerdown', b, 2, 30, 600); pe('pointercancel', b, 2, 30, 600);
    ok('Z ein click ohne Berührung davor (Tastatur, Bedienhilfe) schaltet; Abbruch der Berührung löst den Knopf', c1 && c2 && w.on && !b.classList.contains('press'));

    /* aufgeladene Waffe: ein Schuss je Berührung, während das Schiff fliegt */
    w.on = false; S.pb.length = 0;
    for (let i = 0; i < 900 && !l.ready; i++) { S.p.heat = 0; D.update(1 / 60); }
    const px = S.p.x, r1 = l.ready; let shots = 0, trig = 0;
    pe('pointerdown', wb[il], 2, 30, 600); if (l.trig) trig++;
    for (let i = 0; i < 30; i++) {
      pe('pointermove', cv, 1, 240 - i * 2, 300);
      const n = S.pb.length; D.update(1 / 60); shots += Math.max(0, S.pb.length - n); if (l.trig) trig++;
    }
    pe('pointerup', wb[il], 2, 30, 600); click(wb[il], 1);
    ok('Z zweiter Finger löst die aufgeladene Waffe genau einmal aus, das Schiff fliegt dabei weiter', r1 && trig === 1 && shots === 1 && !l.ready && !l.trig && S.p.x < px - 5);

    /* Übergabe: der zweite Finger auf der Leinwand stört nicht und übernimmt ohne Sprung */
    S.p.tx = 200; x0 = 200;
    pe('pointerdown', cv, 3, 100, 400); pe('pointermove', cv, 3, 160, 400); const u1 = near(S.p.tx, x0);
    pe('pointermove', cv, 1, 192, 300); const u2 = near(S.p.tx, x0 + 10 * k);
    pe('pointerup', cv, 1, 192, 300); const u3 = near(S.p.tx, x0 + 10 * k);
    pe('pointermove', cv, 3, 170, 400); const u4 = near(S.p.tx, x0 + 20 * k);
    ok('Z weitere Finger stören die Steuerung nicht; nach dem Abheben übernimmt der nächste ohne Sprung', u1 && u2 && u3 && u4);

    /* Pause und Weiter mit dem zweiten Finger, der erste bleibt liegen */
    const pb = document.querySelector('#hud [data-act="pause"]'); let m = mid(pb);
    pe('pointerdown', pb, 4, m[0], m[1]); pe('pointerup', pb, 4, m[0], m[1]); const p1 = G.isPaused();
    pe('pointermove', cv, 3, 300, 400); const p2 = near(S.p.tx, x0 + 20 * k);
    const go = document.querySelector('#overlay [data-act="resume"]'); m = mid(go);
    pe('pointerdown', go, 4, m[0], m[1]); const p3 = G.isPaused();
    pe('pointerup', go, 4, m[0], m[1]); const p4 = !G.isPaused();
    pe('pointermove', cv, 3, 296, 400); const p5 = near(S.p.tx, x0 + 16 * k);
    pe('pointercancel', cv, 3, 296, 400); pe('pointermove', cv, 3, 100, 400); const p6 = near(S.p.tx, x0 + 16 * k);
    ok('Z Pause und Weiter mit dem zweiten Finger, danach steuert der liegende ohne Sprung; pointercancel beendet die Steuerung', p1 && p2 && p3 && p4 && p5 && p6);
    pe('pointerdown', cv, 5, 100, 400);   // Abheben verschluckt: der nächste erste Finger steuert trotzdem
    x0 = S.p.tx; pe('pointerdown', cv, 1, 200, 300); pe('pointermove', cv, 1, 190, 300); const v1 = near(S.p.tx, x0 - 10 * k); pe('pointerup', cv, 1, 190, 300);
    ok('Z ein verschlucktes Abheben sperrt die Steuerung nicht', v1);
    UI.actions.quit();

    /* Seite der Waffenknöpfe */
    const vorgabe = SP.save.wbSide === 'rechts'; UI.show('spielstand'); const s1 = vorgabe && t.tap('[data-act="wbSide"][data-arg="links"]') && SP.save.wbSide === 'links' && SP.importSave(SP.exportSave()) && SP.save.wbSide === 'links';
    SP.save.ship = 'vanguard'; D = fly(['blase', 'lader']);
    const st = $('stage').getBoundingClientRect(), r = $('hud-weapons').getBoundingClientRect(), s2 = r.left - st.left < 12 && r.right < st.left + st.width / 2;
    UI.actions.quit(); SP.act.setWbSide('nix'); const nix = SP.save.wbSide === 'rechts';
    /* Optionen: Name, Reihenfolge, Löschen abseits, aus der Pause erreichbar */
    UI.show('spielstand'); const h = [].map.call(document.querySelectorAll('#panel-body h3'), function (e) { return e.textContent; }), del = document.querySelector('[data-act="reset"]');
    SP.save.credits = 77; del.click(); del.click();
    ok('O Optionen: Name in Menü und Kopf, Reihenfolge, Löschen zugeklappt und ohne Doppeltipp', $('panel-title').textContent === 'Optionen' && document.querySelector('.menu [data-arg="spielstand"]').textContent === 'Optionen' && h.slice(-7).join() === 'Ton,Grafik,Treffer,Verstärkung,Steuerung,Spielstand,Entwickler' && !del.closest('details').open && SP.save.credits === 77);
    D = fly(['blase', 'lader']); UI.actions.pause(); const F = SP.game.S;
    const o1 = t.tap('#overlay [data-act="options"]') && !document.querySelector('#overlay [data-act="reset"], #overlay [data-act="importText"]'), o2 = t.tap('#overlay [data-act="wbSide"][data-arg="links"]') && !$('stage').classList.contains('wb-rechts') && t.tap('#overlay [data-act="vol"][data-arg="fx:1"]') && SP.save.volFx === 1 && !!document.querySelector('#overlay .vol.on[data-arg="fx:1"]');
    const o3 = SP.game.isPaused() && SP.game.S === F && t.tap('#overlay [data-act="optionsBack"]') && t.tap('#overlay [data-act="resume"]') && !SP.game.isPaused() && SP.game.S === F && !$('overlay').className;
    UI.actions.quit(); SP.act.setVolume('fx', 2);
    ok('O Optionen aus der Pause: ohne Spielstand, wirken sofort, der Flug geht danach weiter', o1 && o2 && o3);
    ok('Z Einstellung Waffenknöpfe links: gespeichert, übernommen beim Import, im Flug am linken Rand; ungültig gilt rechts', s1 && s2 && nix);
    G.setTestMods([]); UI.show('menu'); SP.resetSave();
  });
})();
