/* Stimmung der Werkstatt: die Halle hinter dem Schiff, das Licht beim Betreten, das Einrasten einer Waffe und das
   Verschmelzen zweier Waffen. Ohne Anlass bewegt sich nichts: die Halle ist ein einmal gezeichnetes Bild, jede Bewegung
   endet nach höchstens 1,2 s. Der Spielstand ist hier immer schon geändert; alles ist nur Anzeige und lässt sich überspringen.
     UI.halle.kulisse(c, w, h, boden, farbe)   Hintergrund der Schiffsbucht; boden = Höhe der Plattform unter dem Schiff
     UI.halle.nach(root)                       nach jedem Zeichnen: zeigt, was eben eingebaut oder aufgewertet wurde
     UI.halle.wo([a, b])                       wo die beiden Waffen gerade zu sehen sind (vor dem Bauen fragen)
     UI.halle.fusion({ parts, key, fresh, orte })   Verschmelzen über der ganzen Ansicht
     UI.halle.busy() · UI.halle.stop() */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, gfx = SP.gfx, V = gfx.view, L = gfx.leucht, TAU = Math.PI * 2;
  const Q = UI.halle = {};
  const DAUER = 1.1, TREFF = 0.5;   // Sekunden bis zum Ende, bis zur Berührung
  function calm() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function spar() { return gfx.quality.stufe().fx === 0; }
  const clamp = SP.util.clamp;

  /* ---------- Halle ---------- */
  let bild = null, was = '';
  function malen(w, h, boden, col) {
    const c = document.createElement('canvas'), z = Math.min(1.5, window.devicePixelRatio || 1); c.width = Math.round(w * z); c.height = Math.round(h * z);
    const x = c.getContext('2d'), m = w / 2, hz = h * 0.36; x.scale(z, z);
    let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b1533'); g.addColorStop(0.36, '#0a1029'); g.addColorStop(0.42, '#060a1b'); g.addColorStop(1, '#04060f');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const tor = Math.min(w * 0.3, 190);   // Tor zum All in der Rückwand
    x.save(); x.beginPath(); [[-1, 1], [-1, 0.25], [-0.72, 0], [0.72, 0], [1, 0.25], [1, 1]].forEach(function (p) { x.lineTo(m + p[0] * tor, hz * (0.06 + 0.94 * p[1])); }); x.closePath();
    x.save(); x.clip(); g = x.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#02030a'); g.addColorStop(1, '#152a5e'); x.fillStyle = g; x.fillRect(0, 0, w, hz);
    for (let i = 0; i < 46; i++) { x.fillStyle = 'rgba(210,230,255,' + (0.25 + (i * 37 % 60) / 100) + ')'; const s = i % 7 ? 1 : 1.8; x.fillRect(m - tor + (i * 113 % 200) / 100 * tor, (i * 71 % 100) / 100 * hz, s, s); }
    if (UI.ambiente && UI.ambiente.bild) { const q = UI.ambiente.bild, b = tor * 2.1, e = b * q.height / q.width; x.globalAlpha = 0.95; x.drawImage(q, m - b / 2, Math.min(0, (hz - e) * 0.3), b, e); x.globalAlpha = 1; }   // die Welt der nächsten Mission
    x.restore(); x.strokeStyle = 'rgba(110,170,255,.45)'; x.lineWidth = 2; x.stroke(); x.restore();
    for (let s = -1; s < 2; s += 2) for (let i = 0; i < 4; i++) {   // Pfeiler, nach vorn größer
      const q = 0.36 + i * i * 0.075 + i * 0.04, px = m + s * w * q, b = 5 + i * 5, y1 = hz + (h - hz) * (0.05 + i * i * 0.1);
      x.fillStyle = 'rgba(16,28,64,' + (0.95 - i * 0.05) + ')'; x.fillRect(px - b, 0, b * 2, y1);
      x.fillStyle = 'rgba(120,180,255,.18)'; x.fillRect(px - s * b - (s > 0 ? 0 : 2), 0, 2, y1);
      x.fillStyle = 'rgba(90,216,255,' + (0.35 + i * 0.12) + ')'; x.fillRect(px - 1 - i * 0.4, y1 * 0.12, 2 + i * 0.8, y1 * 0.6);
    }
    x.globalCompositeOperation = 'lighter';
    for (let i = -7; i <= 7; i++) { x.strokeStyle = 'rgba(90,140,255,' + (i % 2 ? 0.08 : 0.16) + ')'; x.lineWidth = 1; x.beginPath(); x.moveTo(m + i * w * 0.05, hz); x.lineTo(m + i * w * 0.26, h); x.stroke(); }   // Boden
    for (let i = 1; i < 8; i++) { const y = hz + (h - hz) * i * i / 49; x.strokeStyle = 'rgba(90,140,255,' + (0.05 + i * 0.014) + ')'; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
    for (let s = -1; s < 2; s++) {   // Scheinwerfer von der Decke
      const lx = m + s * w * 0.27, b = w * (s ? 0.13 : 0.2); g = x.createLinearGradient(0, 0, 0, boden);
      g.addColorStop(0, s ? 'rgba(120,180,255,.16)' : 'rgba(190,220,255,.2)'); g.addColorStop(1, 'rgba(120,180,255,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(lx - 7, 0); x.lineTo(lx + 7, 0); x.lineTo(m + s * w * 0.12 + b, boden); x.lineTo(m + s * w * 0.12 - b, boden); x.fill();
      x.fillStyle = 'rgba(220,240,255,.9)'; x.fillRect(lx - 9, 0, 18, 2.5);
    }
    x.save(); x.translate(m, boden); x.scale(1, 0.26);   // Plattform
    const r = Math.min(w * 0.36, h * 0.62); g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, col + '66'); g.addColorStop(0.7, col + '1c'); g.addColorStop(1, col + '00');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill();
    [[1, 2.5, 'aa'], [0.86, 1, '55'], [0.62, 1.2, '66']].forEach(function (q) { x.strokeStyle = col + q[2]; x.lineWidth = q[1]; x.beginPath(); x.arc(0, 0, r * q[0], 0, TAU); x.stroke(); });
    x.lineWidth = 5; x.strokeStyle = col + 'cc'; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(0, 0, r * 0.93, i * TAU / 8, i * TAU / 8 + 0.16); x.stroke(); }
    x.restore();
    return c;
  }
  Q.kulisse = function (c, w, h, boden, col) {
    const id = [w, h, Math.round(boden), col, UI.ambiente ? UI.ambiente.id : ''].join();
    if (id !== was) { was = id; bild = malen(w, h, boden, col); }
    c.drawImage(bild, 0, 0, w, h);
  };

  /* ---------- Einrasten und Aufwerten ---------- */
  /* Verglichen wird, was vorher in den Fassungen steckte: so zeigt sich jeder Weg (Tippen, Ziehen, Kaufen, Kombinieren). */
  let vor = null;
  function stand() {
    const s = SP.save, o = { ship: s.ship, credits: s.credits };
    document.querySelectorAll('.dock-bay .sock.full').forEach(function (el) { o['s' + el.dataset.arg] = el.querySelector('.wicon').dataset.k; });
    document.querySelectorAll('.dock-bay .gsock.full').forEach(function (el) { o['g' + el.dataset.kind + el.dataset.slot] = SP.fitAt(s.ship, el.dataset.kind, +el.dataset.slot); });
    o.ebene = document.querySelector('.dock-bay.geraete') ? 'g' : 's';
    return o;
  }
  function wert(k) { const p = k.split(':'); return +p[1] + (+p[2] || 0) + (+p[3] || 0) + (+p[5] || 0); }   // Stufe, Upgrades und Veredelung (beim Gerät der dritte Teil)
  function kern(k) { const p = k.split(':'); return [p[0], p[1], p[2] || 0, p[3] || 0, p[5] || 0].join(); }   // alles außer der gestellten Feuerrate
  function klasse(el, name) { if (!el) return; el.classList.remove(name); void el.offsetWidth; el.classList.add(name); setTimeout(function () { el.classList.remove(name); }, 900); }
  Q.nach = function () {
    const bay = document.querySelector('.dock-bay'); if (!bay) return;
    const n = stand(), a = vor; vor = n;
    if (!a) { klasse(bay, 'an'); return; }        // eben betreten: das Licht geht an
    if (a.ship !== n.ship) { klasse(bay, 'an'); return; }
    if (a.ebene !== n.ebene) return;
    bay.querySelectorAll('.sock.full, .gsock.full').forEach(function (el) {
      const id = el.classList.contains('sock') ? 's' + el.dataset.arg : 'g' + el.dataset.kind + el.dataset.slot, x = a[id], y = n[id];
      if (x === y || !y || (x && id.charAt(0) === 's' && kern(x) === kern(y))) return;   // nur die Feuerrate verstellt: dieselbe Waffe
      klasse(el, x && x.split(':')[0] === y.split(':')[0] && wert(y) > wert(x) ? 'besser' : 'rein');
    });
  };
  Q.neu = function () { vor = null; };

  /* ---------- Verschmelzen ---------- */
  let box = null, raf = 0;
  Q.busy = function () { return !!box; };
  Q.wo = function (keys) {
    const taken = [];
    return keys.map(function (k) {
      const l = [].slice.call(document.querySelectorAll('.b-sock .wicon, .dock-bay .sock .wicon, .dock-pane.on .tile .wicon')).filter(function (e) { return e.dataset.k === k && taken.indexOf(e) < 0 && e.getClientRects().length; });
      if (!l.length) return null;
      taken.push(l[0]); const r = l[0].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
  };
  function icon(k) { const c = document.createElement('canvas'); c.width = c.height = 220; const x = c.getContext('2d'); SP.drawWeaponIcon(x, k, 220);
    const g = x.createRadialGradient(110, 110, 78, 110, 110, 110); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');   // Schein läuft zum Rand aus
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(0, 0, 220, 220);
    return c;
  }
  function farbe(k) { return SP.MODULES[SP.parseKey(k).id].color; }
  Q.stop = function () {
    if (!box) return;
    cancelAnimationFrame(raf); raf = 0; gfx.buehne.ab(); box.remove(); box = null;
  };
  function ende() { Q.stop(); if (UI.view() === 'werkstatt') UI.range.scan(); }
  Q.fusion = function (o) {
    Q.stop(); UI.range.quiet();
    const panel = document.getElementById('scr-panel');
    if (calm() || SP.game.S || !panel.classList.contains('on')) return false;
    box = document.createElement('div'); box.id = 'fusion'; box.className = 'fus' + (o.fresh ? ' fresh' : '');
    const name = SP.MODULES[SP.parseKey(o.key).id].name.replace(/\u00ad/g, '');
    box.innerHTML = '<canvas></canvas><div class="fus-t" style="--tint:' + farbe(o.key) + '">' + (o.fresh ? '<small>Newly discovered</small>' : '') + '<b></b></div>';
    box.querySelector('b').textContent = name;
    box.addEventListener('click', function (e) { e.stopPropagation(); ende(); });   // antippen überspringt
    panel.appendChild(box);
    const r = box.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height), cv = box.firstChild, c = cv.getContext('2d');
    if (w < 60 || h < 60) { Q.stop(); return false; }
    const z = Math.max(w / V.W, h / 800), d = Math.min(1.5, gfx.quality.stufe().dichte, window.devicePixelRatio || 1), H = h / z, ox = w / 2 - V.W / 2 * z, mx = V.W / 2, my = H * 0.42, m = Math.min(1, h / 560 / z);   // m: auf breiten Fenstern kleiner, damit alles ins Bild passt
    cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    gfx.buehne.auf(cv, ox, V.W * z, h);
    const ab = o.parts.map(function (k, i) {
      const p = o.orte && o.orte[i], s = i ? 1 : -1;
      return { img: icon(k), col: farbe(k), s: s, x: p ? (p.x - r.left - ox) / z : mx + s * 150, y: p ? (p.y - r.top) / z : H * 0.62 };
    });
    const aus = icon(o.key), col = farbe(o.key), F = [], n = (spar() ? 22 : 70) * (o.fresh ? 1.4 : 1) | 0;
    for (let i = 0; i < n; i++) { const a = i * 2.399, v = 90 + (i * 53 % 100) / 100 * 330; F.push({ a: a, v: v, l: 0.25 + (i * 29 % 100) / 260, b: 1 + i % 3, c: [ab[0].col, ab[1].col, col, '#ffffff'][i % 4] }); }
    let t0 = 0;
    function frame(ts) {
      raf = 0; if (!box) return;
      if (!t0) t0 = ts;
      const t = o.halt || (ts - t0) / 1000;   // halt = Standbild zu dieser Zeit (Prüfbilder)
      if (t >= DAUER || !cv.isConnected) { ende(); return; }
      const alt = V.H, als = V.scale; V.H = H; V.scale = z * d;
      try { male(t); } finally { V.H = alt; V.scale = als; }
      if (!o.halt) raf = requestAnimationFrame(frame);
    }
    function male(t) {
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cv.width, cv.height);
      c.setTransform(z * d, 0, 0, z * d, ox * d, 0);
      const u = clamp(t / TREFF, 0, 1), k = u * u * (1.6 * u - 0.6 * u * u), q = t - TREFF, P = [];
      if (q < 0) ab.forEach(function (p) {   // aufeinander zu, auf einem Bogen umeinander
        const w0 = Math.sin(u * Math.PI) * 58 * m * p.s, x = p.x + (mx - p.x) * k, y = p.y + (my - p.y) * k - w0 * 0.9, s = (78 + 50 * u) * m;
        c.save(); c.translate(x, y); c.rotate(p.s * k * 1.8); c.drawImage(p.img, -s / 2, -s / 2, s, s); c.restore(); P.push([x, y, p.col]);
      }); else {
        const e = clamp(q / 0.32, 0, 1), s = 210 * m * (1 + 0.42 * Math.sin(e * Math.PI) * (1 - e * 0.4)) * (0.35 + 0.65 * Math.sqrt(e));
        c.drawImage(aus, mx - s / 2, my - s / 2, s, s);
      }
      L.start(c); const st = L.stift(c); st.globalCompositeOperation = 'lighter'; st.lineCap = 'round';
      P.forEach(function (p) { L.scheibe(p[0], p[1], (46 + 40 * u) * m, p[2], 0.35 + 0.4 * u); L.strich(p[0], p[1], mx - p[0], my - p[1], (1 + 3 * u) * m, p[2], 0.6 * u); });
      if (q < 0) L.scheibe(mx, my, (20 + 90 * k) * m, '#ffffff', 0.6 * k);
      else {
        const f = 1 - clamp(q / 0.6, 0, 1), g = 1 - Math.pow(1 - clamp(q / 0.5, 0, 1), 3);
        L.scheibe(mx, my, (170 + 60 * g) * m, col, 0.35 + 0.5 * f); L.scheibe(mx, my, 90 * m, '#ffffff', 0.9 * f * f);
        for (let i = 0; i < (o.fresh ? 2 : 1); i++) { st.globalAlpha = f * (0.9 - i * 0.3); st.strokeStyle = i ? '#ffffff' : col; st.lineWidth = (7 * f + 1) * m; st.beginPath(); st.arc(mx, my, (30 + (230 - i * 70) * g) * m, 0, 7); st.stroke(); }
        if (o.fresh) for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + q * 0.5, x = Math.cos(a) * m, y = Math.sin(a) * m; L.strich(mx + x * 105, my + y * 105, x * 130 * g, y * 130 * g, (i % 2 ? 3 : 7) * m, i % 2 ? '#ffffff' : col, 0.38); }
        F.forEach(function (p) { const b = 1 - q / p.l; if (b <= 0) return; const s = p.v * q * (1 - q * 0.6), x = Math.cos(p.a) * m, y = Math.sin(p.a) * m; L.strich(mx + x * s, my + y * s + 90 * m * q * q, -x * 14 * b, -y * 14 * b, p.b * m, p.c, b); });
        const b0 = Math.pow(1 - clamp(q / 0.28, 0, 1), 2); L.scheibe(mx, my, 520, col, 0.9 * b0); L.scheibe(mx, my, 300, '#ffffff', 0.8 * b0);
        box.classList.add('da');
      }
      L.ende(c); L.fertig(cv, false);
    }
    raf = requestAnimationFrame(frame);
    /* Ein verdecktes Fenster zeichnet nicht: dann beendet die Uhr das Bild. */
    const self = box; if (!o.halt) setTimeout(function () { if (box === self) ende(); }, DAUER * 1000 + 500);
    return true;
  };

  document.addEventListener('keydown', function (e) { if (box && (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); ende(); } }, true);
  const show = UI.show;
  UI.show = function (v) { Q.stop(); vor = null; show(v); };
  const start = SP.game.start;
  SP.game.start = function () { Q.stop(); return start.apply(this, arguments); };
})();
