/* Werkstatt: Ziehen und Ablegen – eine Abkürzung neben dem Antippen (Tipp-Tipp, workshop.js). Was ein Ablegen bewirkt,
   machen dieselben Handlungen (SP.act); Auswahl und Fassungen über UI.ws. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, W = UI.ws;

  /* ---------- Ziehen und Ablegen ----------
     Quelle (data-drag) und Ziel (data-drop) tragen "w|<Waffe>", "u|<Upgrade>", "s|<Eintrag>" (Fassung) oder "inv" (Lager);
     Geräte "g|<Gerät>" und ihre Fassungen "f|<Art>|<Platz>" gehen an gear.js.
     Maus: ziehen. Touch im Lager: kurz gedrückt halten, dann ziehen (sonst würde das Rollen blockiert); die Schiffsbucht
     rollt nicht, dort beginnt das Ziehen sofort. */
  let dg = null;
  function onDrop(src, dst) {
    const s = SP.save, a = src.split('|'), b = dst.split('|');
    const key = function (i) { return s.slots[+i]; };
    if (a[0] === 'g' && b[0] === 'sell') { UI.verkauf.put(src); return; }
    if (a[0] === 'g' || a[0] === 'f') { UI.gear.drop(src, dst); return; }
    if (b[0] === 'f') return;
    if (a[0] === 'u') {                       // Upgrade auf Waffe oder belegte Fassung
      if (b[0] === 'sell') UI.verkauf.put(src);
      else if (b[0] === 'w') W.addUp(a[1], dst.slice(2), -1);
      else if (b[0] === 's' && key(b[1])) W.addUp(a[1], key(b[1]), +b[1]);
      return;
    }
    if (a[0] === 'z') { if (b[0] === 'b') UI.bench.put(a[1], b[1]); return; }   // Zutat der Werkbank: nur dorthin
    const k = a[0] === 's' ? key(a[1]) : src.slice(2);
    if (!k) return;
    if (b[0] === 'b') { UI.bench.put(k, b[1]); return; }          // Waffe auf eine Fassung der Werkbank
    if (b[0] === 'sell') { UI.verkauf.put('w|' + k); return; }   // Waffe in den Verkaufskorb
    if (b[0] === 's') {                       // Waffe auf Fassung: ausrüsten bzw. Fassungen tauschen
      if (a[0] !== 's') { UI.fit.install(k, +b[1]); return; }
      const r = SP.act.swapSlots(+a[1], +b[1]);
      if (r.why === 'leicht') W.refuse(r.why);
    } else if (b[0] === 'inv' || a[0] === 's') {   // aus einer Fassung zurück ins Lager – auch wenn es auf einer Kachel landet
      if (a[0] === 's') SP.act.unequip(+a[1]);
    } else if (b[0] === 'w') {                // Waffe auf Waffe: Abkürzung mit den Regeln der Werkbank
      const k2 = dst.slice(2);
      if (k === k2 && SP.invCount(k) < 2) return;
      UI.bench.quick(k, k2);
    }
  }
  function dragEnd() {
    if (!dg) return;
    clearTimeout(dg.timer);
    if (dg.ghost) dg.ghost.remove();
    document.querySelectorAll('.droptarget').forEach(function (el) { el.classList.remove('droptarget'); });
    document.body.classList.remove('dragging');
    dg = null;
    W.mark();
  }
  function dragStart() {
    const r = dg.el.getBoundingClientRect(), g = dg.el.cloneNode(true), src = dg.el.querySelectorAll('canvas');
    g.querySelectorAll('canvas').forEach(function (c, i) { c.getContext('2d').drawImage(src[i], 0, 0); });
    g.classList.add('ghost'); g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
    document.body.appendChild(g); document.body.classList.add('dragging');
    dg.ghost = g; dg.on = true; dg.dx = dg.x - r.left; dg.dy = dg.y - r.top;
    if (dg.src.charAt(0) !== 'z') W.mark(dg.src);   // Fassungen, in die das Gezogene nicht passt, dunkeln ab
    dragMove(dg.x, dg.y);
  }
  function dropAt(x, y) {
    const el = document.elementFromPoint(x, y), t = el && el.closest('[data-drop]');
    if (!t || (dg.src.charAt(0) === 'z' && t.dataset.drop.charAt(0) !== 'b')) return null;
    if (t !== dg.el || t.dataset.drop === 'inv') return t;
    /* die eigene Kachel ist nur dann ein Ziel, wenn der Stapel mindestens zwei Exemplare hält: verschmelzen */
    return dg.src.charAt(0) === 'w' && t.dataset.drop === dg.src && SP.invCount(dg.src.slice(2)) >= 2 ? t : null;
  }
  function dragMove(x, y) {
    dg.ghost.style.left = (x - dg.dx) + 'px'; dg.ghost.style.top = (y - dg.dy) + 'px';
    const t = dropAt(x, y);
    document.querySelectorAll('.droptarget').forEach(function (el) { if (el !== t) el.classList.remove('droptarget'); });
    if (t && t.dataset.drop !== 'inv') t.classList.add('droptarget');
    W.showWhy(t && t.classList.contains('nofit') ? t : null);   // gesperrtes Ziel: der Grund steht in der Bucht
  }
  function initDrag() {
    document.addEventListener('pointerdown', function (e) {
      const el = e.target.closest('[data-drag]');
      if (!el || e.button > 0 || UI.view() !== 'werkstatt') return;
      dragEnd();
      const bay = !!el.closest('.dock-bay');
      dg = { el: el, src: el.dataset.drag, x: e.clientX, y: e.clientY, id: e.pointerId, on: false, hold: e.pointerType === 'touch' && !bay, far: e.pointerType === 'touch' ? 12 : 7 };
      if (dg.hold) dg.timer = setTimeout(function () { if (dg && !dg.on) dragStart(); }, 230);
    });
    document.addEventListener('pointermove', function (e) {
      if (!dg || e.pointerId !== dg.id) return;
      const far = Math.abs(e.clientX - dg.x) + Math.abs(e.clientY - dg.y);
      if (!dg.on) {
        if (dg.hold) { if (far > 10) dragEnd(); return; }   // Finger bewegt sich vor Ablauf der Haltezeit: das ist Rollen
        if (far < dg.far) return;
        dragStart();
      }
      dragMove(e.clientX, e.clientY);
    });
    document.addEventListener('pointerup', function (e) {
      if (!dg || e.pointerId !== dg.id) return;
      if (dg.on) {
        const t = dropAt(e.clientX, e.clientY), src = dg.src;
        UI.swallow();
        dragEnd();
        if (t) UI.run(onDrop, src, t.dataset.drop);
      } else dragEnd();
    });
    document.addEventListener('pointercancel', dragEnd);
    document.addEventListener('touchmove', function (e) { if (dg && dg.on) e.preventDefault(); }, { passive: false });
    document.addEventListener('contextmenu', function (e) { if (dg || e.target.closest('[data-drag]')) e.preventDefault(); });
  }
  initDrag();
  UI.dragStop = dragEnd;   // langes Drücken im Verkauf zeigt das Blatt statt zu ziehen
})();
