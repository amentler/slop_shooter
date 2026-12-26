/* Selbsttest: Ziehen in der Werkstatt (js/ui/drag.js) – rundes Zeichen am Zeiger, Ziel unter der Mitte des Zeichens. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, UI = SP.ui, HUB = UI.dragHub, keep = SP.exportSave(), q = function (x) { return document.querySelector(x); };
    const mitte = function (el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    const pe = function (typ, el, x, y, art) { el.dispatchEvent(new PointerEvent(typ, { bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, button: 0, pointerType: art, clientX: x, clientY: y })); };
    /* Aufsetzen; der Finger im Lager hält, bis die Haltezeit um ist */
    const nimm = function (el, art) {
      const m = mitte(el), echt = window.setTimeout; let nun = null;
      window.setTimeout = function (f, ms) { if (ms === 230) { nun = f; return 0; } return echt(f, ms); };
      try { pe('pointerdown', el, m.x, m.y, art); } finally { window.setTimeout = echt; }
      if (nun) nun();
      return m;
    };
    /* Sichtbar heißt: fest am Bildschirm, rund, mit gemaltem Bild, Mitte an der erwarteten Stelle im Fenster */
    const zeichen = function (x, y) {
      const g = q('.ghost'); if (!g) return false;
      const s = getComputedStyle(g), c = g.querySelector('canvas'), d = c && c.getContext('2d').getImageData(0, 0, c.width, c.height).data, mal = !!d && d.some(function (v, i) { return i % 4 === 3 && v > 60; });
      return s.position === 'fixed' && s.borderRadius === '50%' && Math.abs(parseFloat(s.left) - x) < 1 && Math.abs(parseFloat(s.top) - y) < 1 && x > 0 && x < innerWidth && y > 0 && y < innerHeight && g.offsetWidth >= 64 && mal;
    };
    const setz = function () {
      SP.resetSave(); const s = SP.save; s.inv = { 'laser:1': 1, 'blase:1': 1, 'blase_streu:1': 3 }; s.gear = { 'kapgen:2': 1 }; s.slots = s.slots.map(function (x, i) { return i ? null : 'laser:1'; }); SP.fixSlots(); SP.fixFit();
      UI.ws.select(null); UI.show('menu'); UI.show('werkstatt'); UI.wsTab('lager'); UI.lager.icons(q('#panel-body')); return s;
    };
    const kachel = function (v) { return q('.dock-pane.on [data-drag="' + v + '"]'); }, fass = function (i) { return q('.dock-bay .sock[data-drop="s|' + i + '"]'); }, ziel = function () { const z = q('.droptarget'); return z ? z.dataset.drop : ''; };
    const zieh = function (el, nach, art) { const a = nimm(el, art), hub = art === 'touch' ? HUB : 0; pe('pointermove', document, a.x + 14, a.y, art); pe('pointermove', document, nach.x, nach.y + hub, art); return hub; };
    const los = function (nach, hub, art) { pe('pointerup', document, nach.x, nach.y + hub, art); document.body.click(); };   // wie im Browser folgt ein Klick: Ihn verschluckt UI.swallow

    ['touch', 'mouse'].forEach(function (art) {
      const s = setz(), wer = art === 'touch' ? 'Finger' : 'Maus'; let z = mitte(fass(1)), hub = zieh(kachel('w|blase:1'), z, art);
      ok('ZI ' + wer + ', Waffe aus dem Lager: rundes Zeichen ' + (hub ? 'über dem Finger' : 'am Mauszeiger') + ', freie Fassungen leuchten, das Ziel ist markiert', zeichen(z.x, z.y) && ziel() === 's|1' && fass(1).classList.contains('passt') && !q('.dock-bay .sock.nofit.passt'));
      los(z, hub, art); ok('ZI ' + wer + ': eingebaut wird, wo das Zeichen lag; danach ist alles aufgeräumt', s.slots[1] === 'blase:1' && !q('.ghost') && !q('.droptarget') && !q('.sock.passt') && !document.body.classList.contains('dragging'));
      z = mitte(fass(1)); hub = zieh(fass(0), z, art); const a = zeichen(z.x, z.y) && ziel() === 's|1'; los(z, hub, art);
      ok('ZI ' + wer + ', eingebaute Waffe: Zeichen folgt, Fassungen tauschen', a && s.slots[0] === 'blase:1' && s.slots[1] === 'laser:1');
      UI.wsTab('geraete'); UI.lager.icons(q('#panel-body')); const g = q('.gsock[data-kind="shield"]'); z = mitte(g); hub = zieh(kachel('g|kapgen:2'), z, art); const b = zeichen(z.x, z.y) && g.classList.contains('passt') && ziel() === g.dataset.drop; los(z, hub, art);
      ok('ZI ' + wer + ', Gerät: Zeichen folgt, passende Fassung leuchtet, es sitzt danach dort', b && s.ships[s.ship].fit.shield[0] === 'kapgen:2');
    });
    /* Der Finger selbst zählt nicht: Er liegt auf der Fassung, das Zeichen darüber */
    let s = setz(), f = mitte(fass(1)); zieh(kachel('w|blase:1'), { x: f.x, y: f.y - HUB }, 'touch'); const d = ziel(); los({ x: f.x, y: f.y - HUB }, HUB, 'touch');
    ok('ZI Finger: nicht die Fassung unter dem Finger zählt, sondern die unter dem Zeichen', d !== 's|1' && s.slots[1] === null);
    s = setz(); f = nimm(kachel('w|blase_streu:1'), 'touch'); const h = !!q('.ghost'); los(f, 0, 'touch');
    ok('ZI Finger: nur gehalten und losgelassen verschmilzt nichts', h && !q('.ghost') && s.inv['blase_streu:1'] === 3);
    UI.wsTab('geraete'); const zu = q('.gsock:not([data-kind="shield"]):not(.full)'), vor = JSON.stringify(s.ships[s.ship].fit); f = mitte(zu); zieh(kachel('g|kapgen:2'), f, 'touch'); const n = zu.classList.contains('nofit') && q('.ghost').classList.contains('sperrt') && !q('.dock-why.on'); los(f, HUB, 'touch');
    ok('ZI Gerät über einer unpassenden Fassung: Zeichen wird rot, nichts wird eingebaut', n && JSON.stringify(s.ships[s.ship].fit) === vor); UI.wsTab('lager');
    nimm(kachel('w|blase:1'), 'touch'); pe('pointercancel', document, f.x, f.y, 'touch'); ok('ZI Abbruch räumt das Zeichen weg', !q('.ghost') && !document.body.classList.contains('dragging'));
    UI.ws.select(null); SP.importSave(keep); UI.show('menu');
  });
})();
