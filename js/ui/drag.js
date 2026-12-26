/* Werkstatt: Ziehen und Ablegen – eine Abkürzung neben dem Antippen (Tipp-Tipp, workshop.js). Was ein Ablegen bewirkt,
   machen dieselben Handlungen (SP.act); Auswahl und Fassungen über UI.ws. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, W = UI.ws;

  /* ---------- Ziehen und Ablegen ----------
     Quelle (data-drag) und Ziel (data-drop) tragen "w|<Waffe>", "u|<Upgrade>", "s|<Eintrag>" (Fassung) oder "inv" (Lager);
     Geräte "g|<Gerät>" und ihre Fassungen "f|<Art>|<Platz>" gehen an gear.js.
     Maus: ziehen. Touch im Lager: kurz gedrückt halten, dann ziehen (sonst würde das Rollen blockiert); die Schiffsbucht
     rollt nicht, dort beginnt das Ziehen sofort.
     Am Zeiger hängt ein rundes Zeichen des Gezogenen (.ghost). Beim Finger schwebt es HUB px über der Berührung, damit der Daumen es
     nicht verdeckt. Getroffen wird, worauf die Mitte des Zeichens liegt – nicht, was unter dem Finger ist. */
  const HUB = 64, HALB = 36;   // HALB = halbe Größe des Zeichens (css: .ghost)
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
      if (r.why === 'leicht' || r.why === 'teil') W.refuse(r.why);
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
    document.querySelectorAll('.dock-bay .sock.passt').forEach(function (el) { el.classList.remove('passt'); });
    document.body.classList.remove('dragging');
    dg = null;
    W.mark();
  }
  function dragStart() {
    /* Ein eigenes Element statt einer Kopie der Kachel: deren Stil (.tile in kacheln.css) hob position: fixed auf, das Bild lag unter dem Bildrand */
    const g = document.createElement('div'), bild = dg.el.querySelector('canvas'), art = dg.src.charAt(0);
    g.className = 'ghost'; g.setAttribute('aria-hidden', 'true'); g.style.setProperty('--tint', getComputedStyle(dg.el).getPropertyValue('--tint'));
    if (bild) { const c = document.createElement('canvas'); c.width = bild.width; c.height = bild.height; c.getContext('2d').drawImage(bild, 0, 0); g.appendChild(c); }
    document.body.appendChild(g); document.body.classList.add('dragging');
    dg.ghost = g; dg.on = true;
    if (art !== 'z') W.mark(dg.src);   // Fassungen, in die das Gezogene nicht passt, dunkeln ab; die übrigen leuchten (Geräte: gear.js)
    if (art === 'w' || art === 's' || art === 'u') document.querySelectorAll('.dock-bay .sock[data-drop]:not(.nofit)').forEach(function (el) { if (el !== dg.el && (art !== 'u' || el.classList.contains('full'))) el.classList.add('passt'); });
    dragMove(dg.x, dg.y);
  }
  const mitteY = function (y) { return dg.hub ? Math.max(HALB + 4, y - dg.hub) : y; };   // Mitte des Zeichens, oben nie aus dem Bild
  function dropAt(x, y) {
    if (!dg.weit) return null;   // gehalten, aber nicht bewegt: kein Ablegen
    const el = document.elementFromPoint(x, mitteY(y)), t = el && el.closest('[data-drop]');
    if (!t || (dg.src.charAt(0) === 'z' && t.dataset.drop.charAt(0) !== 'b')) return null;
    if (dg.hub && t.dataset.drop.charAt(0) === 'w' && dg.el.contains(document.elementFromPoint(x, y))) return null;   // der Finger liegt noch auf der eigenen Kachel: nicht mit der darüber verschmelzen
    if (t !== dg.el || t.dataset.drop === 'inv') return t;
    /* die eigene Kachel ist nur dann ein Ziel, wenn der Stapel mindestens zwei Exemplare hält: verschmelzen */
    return dg.src.charAt(0) === 'w' && t.dataset.drop === dg.src && SP.invCount(dg.src.slice(2)) >= 2 ? t : null;
  }
  function dragMove(x, y) {
    if (Math.abs(x - dg.x) + Math.abs(y - dg.y) >= dg.far) dg.weit = true;
    dg.ghost.style.left = x + 'px'; dg.ghost.style.top = mitteY(y) + 'px';
    const t = dropAt(x, y), zu = !!t && t.classList.contains('nofit');
    dg.ghost.classList.toggle('sperrt', zu); dg.ghost.classList.toggle('trifft', !!t && !zu && t.dataset.drop !== 'inv');
    document.querySelectorAll('.droptarget').forEach(function (el) { if (el !== t) el.classList.remove('droptarget'); });
    if (t && t.dataset.drop !== 'inv') t.classList.add('droptarget');
    W.showWhy(zu && t.dataset.why ? t : null);   // gesperrtes Ziel: der Grund steht in der Bucht (Gerätefassungen nennen keinen)
  }
  function initDrag() {
    document.addEventListener('pointerdown', function (e) {
      const el = e.target.closest('[data-drag]');
      if (!el || e.button > 0 || UI.view() !== 'werkstatt') return;
      dragEnd();
      const bay = !!el.closest('.dock-bay');
      dg = { el: el, src: el.dataset.drag, x: e.clientX, y: e.clientY, id: e.pointerId, on: false, hold: e.pointerType === 'touch' && !bay, far: e.pointerType === 'touch' ? 12 : 7, hub: e.pointerType === 'touch' ? HUB : 0, weit: false };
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
  UI.dragHub = HUB;        // für Prüfungen
  UI.dragStop = dragEnd;   // langes Drücken im Verkauf zeigt das Blatt statt zu ziehen
})();
