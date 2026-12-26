/* Selbsttest der Bedienung mit zwei Fingern (?selftest=1) mit nachgebildeten PointerEvents: ziehen und auslösen zugleich, genau
   einmal je Berührung, Übergabe zwischen Fingern ohne Sprung, Pause, Knopfblock und seine Seite. t = { ok, near, tap }. */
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
    let D = fly(['blase', 'blase_lader']);
    const S = D.S, k = SP.FINGER / SP.gfx.view.cssScale, wb = $('hud-weapons').children, iw = S.weapons.findIndex(function (w) { return !w.charge; }), il = 1 - iw;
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

    /* Knopfblock: alles zusammen in einer Ecke, die andere Seite bleibt frei */
    const block = function (rechts) {
      const st = $('stage').getBoundingClientRect(), bl = $('hud-block').getBoundingClientRect(), l = [].slice.call($('hud-weapons').children), sk = $('hud-skill'), r = l.concat(sk.style.display === 'none' ? [] : [sk]).map(function (e) { const x = bl.left + e.offsetLeft, y = bl.top + e.offsetTop, w = e.offsetWidth, h = e.offsetHeight; return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h }; });   // Maße ohne laufende Bewegung
      const L = Math.min.apply(null, r.map(function (x) { return x.left; })), R = Math.max.apply(null, r.map(function (x) { return x.right; })), U = Math.max.apply(null, r.map(function (x) { return x.bottom; }));
      const frei = r.every(function (a, i) { return a.width >= 44 && a.height >= 44 && r.every(function (b, j) { return i === j || a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1; }); });
      const zeilen = {}; r.forEach(function (x) { zeilen[Math.round((x.top + x.height / 2) / 12)] = 1; });
      const folge = l.every(function (e, i) { return r.every(function (b, j) { return j <= i || j >= l.length || Math.abs(b.top + b.height / 2 - r[i].top - r[i].height / 2) > 8 || b.left > r[i].left; }); }), rand = rechts ? st.right - R : L - st.left, ecke = sk.style.display === 'none' || (Math.abs((rechts ? st.right - r[l.length].right : r[l.length].left - st.left) - rand) < 5 && r[l.length].width >= Math.max.apply(null, r.map(function (x) { return x.width; })) - 0.5);
      return frei && folge && ecke && rand < 14 && st.bottom - U < 14 && Object.keys(zeilen).length <= 3 && R - L < st.width / 2;
    };
    const flieg = function (id) { UI.actions.quit(); if (!SP.save.ships[id]) SP.newShip(id); SP.save.ship = id; if (id === 'aegis') SP.devFit(id, { copilot: 1 }, 1); if (id !== 'vanguard') { SP.save.inv = { 'blase:1': 8 }; SP.save.slots = SP.save.slots.map(function (x, i) { return i < SP.SHIPS[id].slots || (id === 'aegis' && i === SP.CO_SLOT) ? 'blase:1' : null; }); SP.fixSlots(); UI.actions.start('0'); D = G.dev(); D.S.enemies.length = 0; } else D = fly(['blase', 'blase_lader']); return D.S.weapons.length; };
    [['vanguard', 2], ['aegis', 6], ['juggernaut', 7]].forEach(function (x) {
      const n = flieg(x[0]), a = block(false); UI.actions.hand('links'); const b = block(true); UI.actions.hand('rechts');
      ok('Z Knopfblock ' + SP.SHIPS[x[0]].name + ': bündig in einer Ecke, höchstens drei Reihen und halbe Breite, Reihenfolge und 44 px bleiben, gespiegelt ebenso [' + n + ']', n === x[1] && a && b && block(false));
    });
    { const S = D.S, wb = $('hud-weapons').children[0], w = mid(wb), an = S.weapons.map(function (x) { return x.on; }).join(); pe('pointerdown', cv, 1, 300, 300); pe('pointermove', cv, 1, w[0], w[1]); pe('pointermove', wb, 1, w[0] + 3, w[1]); pe('pointerup', wb, 1, w[0], w[1]);
      const still = an === S.weapons.map(function (x) { return x.on; }).join(); pe('pointerdown', cv, 1, 300, 300); const x1 = S.p.tx; pe('pointerdown', wb, 2, w[0], w[1]); pe('pointermove', cv, 1, 310, 300); const z2 = S.weapons[0].on !== (an.split(',')[0] === 'true') && S.p.tx > x1; pe('pointerup', wb, 2, w[0], w[1]); pe('pointerup', cv, 1, 310, 300);
      ok('Z Wischen beim Steuern über die Knöpfe löst nichts aus; ein zweiter Finger schaltet, während der erste steuert', still && z2); }
    UI.actions.quit(); SP.resetSave();
    SP.save.wbSide = 'links'; SP.save.wbWahl = 1; const vorgabe = SP.save.hand === 'rechts' && SP.importSave(SP.exportSave()) && SP.save.hand === 'rechts' && !('wbSide' in SP.save); UI.show('spielstand'); const s1 = vorgabe && t.tap('[data-act="hand"][data-arg="links"]') && SP.save.hand === 'links' && SP.importSave(SP.exportSave()) && SP.save.hand === 'links';
    SP.save.ship = 'vanguard'; D = fly(['blase', 'blase_lader']);
    const st = $('stage').getBoundingClientRect(), r = $('hud-block').getBoundingClientRect(), s2 = st.right - r.right < 12 && r.left > st.left + st.width / 2;
    UI.actions.quit(); SP.act.setHand('nix'); const nix = SP.save.hand === 'rechts';
    /* Optionen: Name, Reihenfolge, Löschen abseits, aus der Pause erreichbar */
    UI.show('spielstand'); const h = [].map.call(document.querySelectorAll('#panel-body h3'), function (e) { return e.textContent; }), del = document.querySelector('[data-act="reset"]');
    SP.save.credits = 77; del.click(); del.click();
    ok('O Optionen: Name in Menü und Kopf, Reihenfolge, Löschen zugeklappt und ohne Doppeltipp', $('panel-title').textContent === 'Options' && document.querySelector('.menu [data-arg="spielstand"]').textContent === 'Options' && h.slice(-8).join() === 'Sound,Graphics,Hits,Reinforcement,Tips,Controls,Save data,Developer' && !del.closest('details').open && SP.save.credits === 77);
    D = fly(['blase', 'blase_lader']); UI.actions.pause(); const F = SP.game.S;
    const o1 = t.tap('#overlay [data-act="options"]') && !document.querySelector('#overlay [data-act="reset"], #overlay [data-act="importText"]'), o2 = t.tap('#overlay [data-act="hand"][data-arg="links"]') && $('stage').classList.contains('hand-links') && t.tap('#overlay [data-act="vol"][data-arg="fx:1"]') && SP.save.volFx === 1 && !!document.querySelector('#overlay .vol.on[data-arg="fx:1"]');
    const o3 = SP.game.isPaused() && SP.game.S === F && t.tap('#overlay [data-act="optionsBack"]') && t.tap('#overlay [data-act="resume"]') && !SP.game.isPaused() && SP.game.S === F && !$('overlay').className;
    UI.actions.quit(); SP.act.setVolume('fx', 2);
    ok('O Optionen aus der Pause: ohne Spielstand, wirken sofort, der Flug geht danach weiter', o1 && o2 && o3);
    ok('Z Steuern mit links: gespeichert, übernommen beim Import, Knöpfe im Flug rechts; Vorgabe, alte Einstellung und Ungültiges gelten als rechts', s1 && s2 && nix);
    G.setTestMods([]); UI.show('menu'); SP.resetSave();
  });
})();
