/* Dock: die Schiffsbucht der Werkstatt. Das aktive Schiff liegt groß auf einer Zeichenfläche (gfx.drawShip, derselbe Code
   wie im Flug); darüber sitzen die Waffenplätze als runde Knöpfe („Fassungen") an ihrem Ort am Rumpf, dazu die Kanzel für
   die Waffe des Co-Piloten. Die Fassungen sind Ablageziele (data-drop="s|<Eintrag>") und lösen selS aus; was beim Antippen
   und Ablegen geschieht, steht in workshop.js.
   Zuordnung: Eintrag i der gemeinsamen Liste save.slots sitzt im Platz SP.mountOrder(schiff)[i]; die Nummer an der
   Fassung ist die des Platzes (von links nach rechts). Gefeuert wird bisher aus der Schiffsmitte nach vorn – deshalb zeigt
   jeder Kegel nach vorn, und Platzart, Richtung und „leicht" aus den Schiffsdaten werden noch nicht gezeigt. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, esc = H.esc, num = H.num, TAU = Math.PI * 2;
  const IDLE = -Math.PI / 80;   // Zeitwert für drawShip, bei dem die Flamme am kleinsten ist: Triebwerk im Leerlauf
  const PAD = 8;                // freier Rand der Bucht in px
  const CONE = 26;              // Platz über jeder Fassung für den Feuerkegel in px
  const GAP = 5;                // Mindestabstand zweier Fassungen in px
  const S_MAX = 13, S_MIN = 3;  // größter und kleinster Maßstab des Schiffs (px je Einheit der Silhouette)
  const D = UI.dock = {};

  /* Marken der eingebauten Waffen-Upgrades (F = Feuerrate, K = Krit) – auch für die Kacheln im Lager. */
  D.upBadge = function (p) { return (p.rate ? '<i class="uf">F' + p.rate + '</i>' : '') + (p.crit ? '<i class="uk">K' + p.crit + '</i>' : ''); };
  /* Nummer der Fassung, in der Eintrag slot der Liste save.slots sitzt (1 = ganz links); 'Co' für die Kanzel. */
  D.label = function (slot) { return slot === SP.CO_SLOT ? 'Co' : String(SP.mountOrder(SP.save.ship)[slot] + 1); };

  /* ---------- Fassungen als Knöpfe ---------- */
  function socket(k, slot, m, mount, st, wl, sel) {
    const co = slot === SP.CO_SLOT, w = k && SP.buildWeapon(k, st), p = k && SP.parseKey(k), main = !!(mount && mount.haupt);
    const heat = w ? w.heat * (1 - SP.wcoolCut(wl)) : 0, dps = w ? w.dps * (co ? st.coDmg || 1 : 1) : 0;
    const say = (co ? 'Kanzel, Waffe des Co-Piloten' : 'Fassung ' + (m + 1) + (main ? ', Hauptfassung' : '')) + ': ' +
      (w ? w.name + ', DPS ' + num(dps) : 'leer') + (wl ? ', Waffenkühler Stufe ' + wl : '');
    return '<button class="slot sock' + (co ? ' co' : '') + (main ? ' main' : '') + (k ? ' full' : '') + (sel ? ' sel' : '') + '" style="--tint:' + esc(w ? w.color : '#4dd8ff') + '"' +
      ' data-m="' + (co ? 'co' : m) + '" data-drop="s|' + slot + '" data-act="selS" data-arg="' + slot + '"' + (k ? ' data-drag="s|' + slot + '"' : '') + ' aria-label="' + esc(say) + '">' +
      '<i class="nr">' + (co ? 'Co' : m + 1) + '</i>' +
      (w ? '<canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas><i class="slv">' + p.lvl + '</i><span class="t-up">' + D.upBadge(p) + '</span>' +
          '<span class="sr">' + w.name + ' · DPS ' + num(dps) + ' · Hitze ' + num(heat, 1) + '</span>'
        : '<b class="plus">+</b><span class="sr">leer</span>') +
      (wl ? '<i class="wcb" title="Waffenkühler Stufe ' + wl + '">' + wl + '</i>' : '') + '</button>';
  }
  /* HTML der Bucht. o.selSlot = gewählter Eintrag (−1 = keiner), o.arm = im Lager ist eine Waffe mit freiem Exemplar
     gewählt: leere Fassungen bieten sich an. Orte und Größen setzt D.layout nach dem Einsetzen. */
  D.html = function (o) {
    const s = SP.save, id = s.ship, ship = SP.SHIPS[id], st = SP.shipStats(id), order = SP.mountOrder(id), wcool = s.ships[id].wcool, slots = SP.activeSlots(), CO = SP.CO_SLOT;
    let h = '<div class="dock-bay' + (o.arm ? ' arm' : '') + '" data-ship="' + esc(id) + '"><canvas class="dock-cv"></canvas>';
    (ship.mounts || []).forEach(function (mount, m) {
      const i = order.indexOf(m);
      h += socket(slots[i], i, m, mount, st, wcool[i], o.selSlot === i);
    });
    if (ship.xCopilot > 0 && ship.co) {
      h += SP.hasCopilot() ? socket(SP.coSlot(), CO, -1, null, st, wcool[CO], o.selSlot === CO)
        : '<button class="slot sock co locked" data-m="co" data-act="coInfo" aria-label="Kanzel: gesperrt, kein Co-Pilot-Sitz eingebaut"><i class="nr">Co</i></button>';
    }
    return h + '<span class="dock-cap">' + ship.role + (s.wing ? ' · Wingmen ' + s.wing + '/' + SP.WING_MAX : '') + '</span></div>';
  };

  /* ---------- Anordnung ---------- */
  /* Schieben sich zwei Fassungen im gewählten Maßstab übereinander, rückt die äußere nach außen (auf der Mittelachse: die
     hintere nach hinten); ihr Ankerpunkt (ax, ay) bleibt auf dem Rumpf. */
  function relax(it) {
    for (let n = 0; n < 12; n++) {
      let moved = false;
      for (let i = 0; i < it.length; i++) for (let j = i + 1; j < it.length; j++) {
        const a = it[i], b = it[j], need = a.r + b.r + GAP, dx = a.x - b.x, dy = a.y - b.y;
        if (dx * dx + dy * dy >= need * need - 0.01) continue;
        const q = Math.abs(a.x) > Math.abs(b.x) || (Math.abs(a.x) === Math.abs(b.x) && a.y > b.y) ? a : b, o = q === a ? b : a;
        if (Math.abs(q.x) > Math.abs(o.x)) {
          const ddy = q.y - o.y;
          q.x = o.x + (q.x > o.x ? 1 : -1) * Math.sqrt(Math.max(0, need * need - ddy * ddy));
        } else q.y = o.y + need;
        moved = true;
      }
      if (!moved) break;
    }
  }
  /* Größter Maßstab, bei dem Schiff, Fassungen und Feuerkegel in eine Bucht von w × h px passen.
     Liefert s, Mittelpunkt des Schiffs (cx, cy), die Fassungen je Platz (items) und die der Kanzel (co) mit Ort relativ
     zum Schiff (x, y), Anker (ax, ay) und Radius r, dazu die halbe Breite ex und Ober-/Unterkante t, b des Ganzen. */
  D.plan = function (id, w, h, withCo) {
    const ship = SP.SHIPS[id], pts = SP.gfx.SHAPES[id], dz = ship.duesen || [[0, 10]];
    let sx = 0, top = 0, bot = 0;
    for (let i = 0; i < pts.length; i += 2) { sx = Math.max(sx, Math.abs(pts[i])); top = Math.min(top, pts[i + 1]); bot = Math.max(bot, pts[i + 1]); }
    dz.forEach(function (n) { bot = Math.max(bot, n[1] + 10); });   // Flamme im Leerlauf
    for (let s = S_MAX; ; s -= 0.25) {
      const d = Math.max(54, Math.min(68, Math.round(s * 6.2)));
      const items = (ship.mounts || []).map(function (m) { return { ax: m.x * s, ay: m.y * s, x: m.x * s, y: m.y * s, r: (d + (m.haupt ? 8 : 0)) / 2, m: m }; });
      const co = withCo && ship.co ? { ax: ship.co.x * s, ay: ship.co.y * s, x: ship.co.x * s, y: ship.co.y * s, r: Math.max(24, (d - 8) / 2), co: true } : null;
      relax(co ? items.concat([co]) : items);
      let ex = sx * s, t = top * s, b = bot * s;
      items.concat(co ? [co] : []).forEach(function (q) { ex = Math.max(ex, Math.abs(q.x) + q.r); t = Math.min(t, q.y - q.r - (q.co ? 0 : CONE)); b = Math.max(b, q.y + q.r); });
      if ((2 * ex <= w - 2 * PAD && b - t <= h - 2 * PAD) || s <= S_MIN) {
        return { s: s, cx: w / 2, cy: PAD - t + Math.max(0, (h - 2 * PAD - (b - t)) / 2), items: items, co: co, ex: ex, t: t, b: b };
      }
    }
  };

  /* ---------- Zeichnen ---------- */
  function draw(c, id, P, w, h, bay) {
    const cx = P.cx, cy = P.cy, line = 'rgba(120,160,255,';
    c.clearRect(0, 0, w, h);
    /* Dockrahmen: Eckwinkel um Schiff und Fassungen, zwei Haltearme von den Rändern der Bucht */
    const l = cx - P.ex - 6, r = cx + P.ex + 6, t = cy + P.t - 2, b = Math.min(h - 3, cy + P.b + 6), k = 16;
    c.lineWidth = 2; c.strokeStyle = line + '.32)'; c.lineCap = 'round'; c.lineJoin = 'round';
    [[l, t, 1, 1], [r, t, -1, 1], [l, b, 1, -1], [r, b, -1, -1]].forEach(function (q) {
      c.beginPath(); c.moveTo(q[0] + q[2] * k, q[1]); c.lineTo(q[0], q[1]); c.lineTo(q[0], q[1] + q[3] * k); c.stroke();
    });
    const ay = Math.min(b - k - 6, cy + 14 * P.s);
    [[0, l], [w, r]].forEach(function (q) {
      const dir = q[0] < q[1] ? 1 : -1, len = Math.abs(q[1] - q[0]) - 4;
      if (len < 12) return;
      c.strokeStyle = line + '.22)'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(q[0], ay); c.lineTo(q[0] + dir * len, ay); c.stroke();
      c.strokeStyle = line + '.5)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(q[0] + dir * len, ay - 9); c.lineTo(q[0] + dir * len, ay + 9); c.stroke();
      for (let x = 10; x < len - 4; x += 12) { c.beginPath(); c.moveTo(q[0] + dir * x, ay - 3); c.lineTo(q[0] + dir * x, ay + 3); c.stroke(); }
    });
    /* Feuerkegel: bisher feuert jede Waffe nach vorn. Belegt: Kegel in Waffenfarbe; leer: grauer Richtungspfeil.
       Der Kegel endet vor einer Fassung, die über ihm liegt. */
    const all = P.items.concat(P.co ? [P.co] : []);
    P.items.forEach(function (q, m) {
      const el = bay.querySelector('.sock[data-m="' + m + '"]'), x = cx + q.x, y0 = cy + q.y - q.r - 3;
      let len = Math.min(9 * P.s, y0 - 2);
      all.forEach(function (o) { if (o !== q && o.y < q.y && Math.abs(o.x - q.x) < o.r + 8) len = Math.min(len, (q.y - q.r) - (o.y + o.r) - 8); });
      if (el && el.classList.contains('full') && len > 6) {
        const col = getComputedStyle(el).getPropertyValue('--tint').trim() || '#4dd8ff', g = c.createLinearGradient(0, y0, 0, y0 - len), half = Math.max(5, len * 0.16);
        g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; c.fillStyle = g;
        c.beginPath(); c.moveTo(x - 2, y0); c.lineTo(x - half, y0 - len); c.lineTo(x + half, y0 - len); c.lineTo(x + 2, y0); c.fill();
        c.globalAlpha = 0.9; c.strokeStyle = g; c.lineWidth = 2;
        c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 - len); c.stroke();
        c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      } else if (len > 12) {
        c.strokeStyle = line + '.45)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(x - 6, y0 - 5); c.lineTo(x, y0 - 12); c.lineTo(x + 6, y0 - 5); c.stroke();
      }
    });
    SP.gfx.drawShip(c, id, cx, cy, P.s, IDLE);
    /* Führungslinie vom Ankerpunkt zu einer nach außen gerückten Fassung */
    all.forEach(function (q) {
      if (Math.abs(q.x - q.ax) + Math.abs(q.y - q.ay) < 1) return;
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(cx + q.ax, cy + q.ay); c.lineTo(cx + q.x, cy + q.y); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(cx + q.ax, cy + q.ay, 3, 0, TAU); c.fill();
    });
  }
  /* Setzt nach dem Einsetzen der Ansicht (und bei geänderter Fenstergröße) Maßstab, Orte der Fassungen und das Bild. */
  D.layout = function (root) {
    const bay = (root || document).querySelector('.dock-bay');
    if (!bay) return;
    const w = bay.clientWidth, h = bay.clientHeight, id = bay.dataset.ship, cv = bay.querySelector('.dock-cv');
    if (w < 60 || h < 60) return;
    const P = D.plan(id, w, h, !!bay.querySelector('.sock.co')), dpr = Math.min(2, window.devicePixelRatio || 1);
    bay.querySelectorAll('.sock').forEach(function (el) {
      const q = el.dataset.m === 'co' ? P.co : P.items[+el.dataset.m];
      if (!q) return;
      el.style.left = (P.cx + q.x) + 'px'; el.style.top = (P.cy + q.y) + 'px'; el.style.width = el.style.height = (2 * q.r) + 'px';
    });
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(c, id, P, w, h, bay);
    bay.dataset.s = P.s;
  };
})();
