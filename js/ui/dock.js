/* Dock: die Schiffsbucht der Werkstatt. Das aktive Schiff liegt groß auf einer Zeichenfläche (gfx.drawShip, derselbe Code
   wie im Flug); darüber sitzen die Waffenplätze als runde Knöpfe („Fassungen") an ihrem Ort am Rumpf, dazu die Kanzel für
   die Waffe des Co-Piloten. Die Fassungen sind Ablageziele (data-drop="s|<Eintrag>") und lösen selS aus; was beim Antippen
   und Ablegen geschieht, steht in workshop.js.
   Zuordnung: Eintrag i der Belegung save.slots sitzt im Platz SP.mountOrder(schiff)[i]; die Nummer an der Fassung ist
   die des Platzes (von links nach rechts). Jede Waffe feuert im Flug von ihrem Platz in dessen Richtung: der Feuerkegel
   zeigt dorthin (Heckstand nach hinten, Ausleger leicht nach innen). Die Art der Fassung ist sichtbar: Hauptfassung mit
   doppeltem Ring, leichte Fassung kleiner mit Kerbe und Etikett „leicht" (trägt keine aufladende Waffe), Plätze mit
   Schadensbonus mit Etikett „×1,5" (Heck) bzw. „×1,2" (Seite). */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, esc = H.esc, num = H.num, TAU = Math.PI * 2;
  const IDLE = -Math.PI / 80;   // Zeitwert für drawShip, bei dem die Flamme am kleinsten ist: Triebwerk im Leerlauf
  const PAD = 8;                // freier Rand der Bucht in px
  const CONE = 26;              // Platz über jeder Fassung für den Feuerkegel in px
  const GAP = 5;                // Mindestabstand zweier Fassungen in px
  const S_MAX = 13, S_MIN = 3;  // größter und kleinster Maßstab des Schiffs (px je Einheit der Silhouette)
  const D = UI.dock = {};

  /* Marken der eingebauten Waffen-Upgrades (F = Feuerrate, gedrosselt „F3/7“, K = Krit) – auch für die Kacheln im Lager. */
  D.upBadge = function (p) { return (p.rate ? '<i class="uf">F' + (p.soll < p.rate ? p.soll + '/' : '') + p.rate + '</i>' : '') + (p.crit ? '<i class="uk">C' + p.crit + '</i>' : ''); };
  /* Warum eine Waffe nicht in eine Fassung passt (Kennungen von SP.mountWhy). */
  D.WHY = { leicht: 'Light mount: no charging weapon', teil: 'Not a weapon yet: combine it with a core' };
  /* Faktor als Text: 1.5 -> „×1,5". */
  D.mul = function (f) { return '×' + String(Math.round(f * 100) / 100); };
  /* Richtung eines Platzes in Worten (dir in Grad: 0 voraus, 180 achteraus). */
  D.dirText = function (dir) {
    const a = ((dir || 0) % 360 + 540) % 360 - 180, b = Math.abs(a);
    return b < 1 ? 'forward' : b > 179 ? 'backward' : b <= 20 ? 'forward, ' + num(b) + '° to the ' + (a > 0 ? 'right' : 'left') :
      b >= 160 ? 'diagonally backward' : b > 70 && b < 110 ? 'sideways to the ' + (a > 0 ? 'right' : 'left') : 'diagonally to the ' + (a > 0 ? 'right' : 'left');
  };
  /* Art, Richtung und Regeln eines Platzes als Textteile – für Blatt und Vorlesetext. */
  D.mountText = function (mount) {
    const f = SP.mountDmg(mount), ART = { bug: 'Bow', fluegel: 'Wing', heck: 'Stern', seite: 'Side', turm: 'Turret' };
    return [mount.name || ART[mount.art] || '', mount.haupt ? 'main mount' : '', mount.leicht ? 'light mount (no charging weapon)' : '',
      'fires ' + D.dirText(mount.dir), f !== 1 ? 'damage ' + D.mul(f) : ''].filter(Boolean);
  };
  /* Nummer der Fassung, in der Eintrag slot der Belegung save.slots sitzt (1 = ganz links); 'Co' für die Kanzel. */
  D.label = function (slot) { return slot === SP.CO_SLOT ? 'Co' : String(SP.mountOrder(SP.save.ship)[slot] + 1); };

  /* ---------- Fassungen als Knöpfe ---------- */
  /* Stufe als Ring aus Segmenten um die Fassung: jede Stufe schließt ein weiteres */
  function ring(l) { let d = ''; for (let i = 0; i < l; i++) d += '7 3 '; return l > 1 ? '<svg class="stufe" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" pathLength="100" stroke-dasharray="' + d + '0 100"/></svg>' : ''; }
  function socket(k, slot, m, mount, st, wk, sel) {   // wk = Waffenkühler des Platzes (Geräteschlüssel oder null)
    const wp = wk && SP.parseGear(wk), wl = wp ? wp.lvl : 0;
    const co = slot === SP.CO_SLOT, w = k && SP.buildWeapon(k, st), p = k && SP.parseKey(k), main = !!(mount && mount.haupt);
    const bonus = mount ? SP.mountDmg(mount) : 1, mf = mount ? SP.mountDmg(mount, w) : 1;   // Bonus des Platzes; mf = was davon für diese Waffe gilt
    const heat = w ? w.heat * (1 - (wp ? SP.vKuehl(wl, wp.v) : 0)) : 0, dps = w ? w.dps * (co ? SP.coFaktor(st, k) : mf) : 0;
    const say = (co ? 'Cockpit, co-pilot weapon, aims all around' : 'Mount ' + (m + 1) + ', ' + D.mountText(mount).join(', ')) + ': ' +
      (w ? w.name + ', DPS ' + num(dps) : 'empty') + (wl ? ', weapon cooler level ' + wl + SP.vName(wp.v) : '');
    const tags = mount ? (mount.leicht ? '<i class="tag l">light</i>' : '') + (bonus !== 1 ? '<i class="tag b' + (mount.leicht ? ' two' : '') + '">' + D.mul(bonus) + '</i>' : '') : '';
    return '<button class="slot sock' + (co ? ' co' : '') + (main ? ' main' : '') + (mount && mount.leicht ? ' leicht' : '') + (mount ? ' a-' + mount.art : '') + (k ? ' full' : '') + (sel ? ' sel' : '') + '" style="--tint:' + esc(w ? w.color : '#4dd8ff') + '"' +
      ' data-m="' + (co ? 'co' : m) + '" data-drop="s|' + slot + '" data-act="selS" data-arg="' + slot + '"' + (k ? ' data-drag="s|' + slot + '"' : '') + ' aria-label="' + esc(say) + '">' +
      '<i class="nr">' + (co ? 'Co' : m + 1) + '</i>' +
      (w ? '<canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas><i class="slv' + (p.lvl > 1 || p.v ? '' : ' eins') + '">' + H.stufe(p) + '</i>' + ring(p.lvl) + '<span class="t-up">' + D.upBadge(p) + '</span>' +
          '<span class="sr">' + w.name + ' · DPS ' + num(dps) + ' · Heat ' + num(heat, 1) + '</span>'
        : '<b class="plus">+</b><span class="sr">empty</span>') +
      (wl ? '<i class="wcb" title="Weapon cooler level ' + wl + SP.vName(wp.v) + '">' + H.stufe(wp) + '</i>' : '') + tags + '</button>';
  }
  /* HTML der Bucht. o.selSlot = gewählter Eintrag (−1 = keiner), o.arm = im Lager ist eine Waffe mit freiem Exemplar
     gewählt: leere Fassungen bieten sich an, o.extra = weiteres HTML in der Bucht (Schiffsleiste der Werkstatt),
     o.layer = 'geraete' zeigt statt der Waffenplätze die Fassungen für Geräte (gear.js). Orte und Größen setzt D.layout nach dem Einsetzen. */
  D.html = function (o) {
    const s = SP.save, id = s.ship, ship = SP.SHIPS[id], st = SP.shipStats(id), order = SP.mountOrder(id), wcool = s.ships[id].fit.wcool, gear = o.layer === 'geraete', slots = SP.activeSlots(), CO = SP.CO_SLOT;
    let h = '<div class="dock-bay' + (o.arm ? ' arm' : '') + (gear ? ' geraete' : '') + '" data-ship="' + esc(id) + '"><canvas class="dock-cv"></canvas>';
    if (gear) h += UI.gear.sockets();
    else (ship.mounts || []).forEach(function (mount, m) {
      const i = order.indexOf(m);
      h += socket(slots[i], i, m, mount, st, wcool[i], o.selSlot === i);
    });
    if (!gear && ship.xCopilot > 0 && ship.co) {
      h += SP.hasCopilot() ? socket(SP.coSlot(), CO, -1, null, st, wcool[CO], o.selSlot === CO)
        : '<button class="slot sock co locked" data-m="co" data-act="coInfo" aria-label="Cockpit: locked, no Co-Pilot Seat installed"><i class="nr">Co</i></button>';
    }
    return h + '<span class="dock-why" role="status"></span><span class="dock-cap sr">' + ship.role + (s.wing ? ' · Wingmen ' + s.wing + '/' + SP.WING_MAX : '') + '</span>' + (o.extra || '') + '</div>';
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
        if (a.ax && Math.abs(a.ax + b.ax) < 0.01 && Math.abs(a.ay - b.ay) < 0.01) {   // Spiegelpaar dicht an der Mittelachse (Zwillingsrohre im Bug): beide gleich weit nach außen
          const halb = Math.sqrt(Math.max(0, need * need - dy * dy)) / 2; a.x = a.ax > 0 ? halb : -halb; b.x = -a.x; moved = true; continue;
        }
        const q = Math.abs(a.ax) > Math.abs(b.ax) || (Math.abs(a.ax) === Math.abs(b.ax) && a.y > b.y) ? a : b, o = q === a ? b : a;   // außen ist, wer am Rumpf weiter außen sitzt: So überholt keine Fassung die andere, links und rechts bleiben gleich
        if (Math.abs(q.ax) > Math.abs(o.ax)) {
          const ddy = q.y - o.y;
          q.x = o.x + (q.ax > o.ax ? 1 : -1) * Math.sqrt(Math.max(0, need * need - ddy * ddy));
        } else q.y = o.y + need;
        moved = true;
      }
      if (!moved) break;
    }
  }
  /* Einheitsvektor der Schussrichtung eines Platzes im Bild (dir in Grad: 0 = nach oben, 90 = nach rechts). */
  function aim(dir) { const a = ((dir || 0) - 90) * Math.PI / 180; return { a: a, x: Math.cos(a), y: Math.sin(a) }; }
  /* Größter Maßstab, bei dem Schiff, Fassungen und Feuerkegel in eine Bucht von w × h px passen.
     Liefert s, Mittelpunkt des Schiffs (cx, cy), die Fassungen je Platz (items) und die der Kanzel (co) mit Ort relativ
     zum Schiff (x, y), Anker (ax, ay) und Radius r, dazu die halbe Breite ex und Ober-/Unterkante t, b des Ganzen. */
  D.plan = function (id, w, h, withCo) {
    const ship = SP.SHIPS[id], pts = SP.gfx.SHAPES[id], dz = ship.duesen || [[0, 10]];
    let sx = 0, top = 0, bot = 0;
    for (let i = 0; i < pts.length; i += 2) { sx = Math.max(sx, Math.abs(pts[i])); top = Math.min(top, pts[i + 1]); bot = Math.max(bot, pts[i + 1]); }
    dz.forEach(function (n) { bot = Math.max(bot, n[1] + 10); });   // Flamme im Leerlauf
    const eng = h < 230, klein = eng || (ship.mounts || []).length > 5, sMin = eng ? 1.5 : S_MIN, dMin = klein ? 44 : 54, cone = eng ? 8 : CONE;   // flache Bucht (über dem Blatt einer Waffe am Handy): kleinere Fassungen, kürzere Kegel; sechs und mehr Fassungen (Juggernaut): ebenfalls 44 px, sonst passen sie am Handy nicht nebeneinander
    for (let s = S_MAX; ; s -= 0.25) {
      const d = Math.max(dMin, Math.min(68, Math.round(s * 6.2)));
      const items = (ship.mounts || []).map(function (m) { return { ax: m.x * s, ay: m.y * s, x: m.x * s, y: m.y * s, r: Math.max(klein ? 44 : 0, d + (m.haupt ? 8 : m.leicht ? -6 : 0)) / 2, m: m }; });
      const co = withCo && ship.co ? { ax: ship.co.x * s, ay: ship.co.y * s, x: ship.co.x * s, y: ship.co.y * s, r: Math.max(eng ? 22 : 24, (d - 8) / 2), co: true } : null;
      relax(co ? items.concat([co]) : items);
      let ex = sx * s, t = top * s, b = bot * s;
      items.concat(co ? [co] : []).forEach(function (q) {
        ex = Math.max(ex, Math.abs(q.x) + q.r); t = Math.min(t, q.y - q.r); b = Math.max(b, q.y + q.r + (q.m && q.m.leicht ? 12 : 0));   // unter leichten Fassungen steht das Etikett
        if (q.co) return;
        const u = aim(q.m.dir), tx = q.x + u.x * (q.r + cone), ty = q.y + u.y * (q.r + cone);   // Spitze des Feuerkegels
        ex = Math.max(ex, Math.abs(tx)); t = Math.min(t, ty); b = Math.max(b, ty);
      });
      if ((2 * ex <= w - 2 * PAD && b - t <= h - 2 * PAD) || s <= sMin) {
        return { s: s, cx: w / 2, cy: PAD - t + Math.max(0, (h - 2 * PAD - (b - t)) / 2), items: items, co: co, ex: ex, t: t, b: b };
      }
    }
  };

  /* Wo am Rumpf eine Art von Gerät sitzt (Anteil der halben Breite bzw. der Länge ab dem Bug); die Führungslinie endet dort. */
  const SITZ = { copilot: [0, 0.3], shield: [0.18, 0.42], armor: [0.55, 0.62], gen: [0.12, 0.6], cooler: [0.32, 0.72], repair: [0, 0.52], tractor: [0, 0.12], boost: [0.2, 0.95] };
  /* Anordnung der Fassungen für Geräte: links und rechts vom Schiff, vom Bug zum Heck; zwei gleiche stehen sich gegenüber.
     Reicht die Höhe, tragen sie ihren Namen (je Seite eine Spalte), sonst sind es Symbole in zwei Spalten. Alle ≥ 44 px. */
  D.planGear = function (id, w, h) {
    const pts = SP.gfx.SHAPES[id], list = UI.gear.places(id), S = [[], []];
    list.forEach(function (q, i) {
      const twin = q.slot > 0 || (list[i + 1] && list[i + 1].kind === q.kind);
      S[twin ? q.slot % 2 : S[0].length <= S[1].length ? 0 : 1].push(q);
    });
    let sx = 0, top = 0, bot = 0;
    for (let i = 0; i < pts.length; i += 2) { sx = Math.max(sx, Math.abs(pts[i])); top = Math.min(top, pts[i + 1]); bot = Math.max(bot, pts[i + 1]); }
    (SP.SHIPS[id].mounts || []).forEach(function (m) { sx = Math.max(sx, Math.abs(m.x) + 3); });   // Ausleger ragen über den Rumpf hinaus
    const most = Math.max(S[0].length, S[1].length), free = h - 38, ch = 44, named = most * 49 - 5 <= free, cw = named ? Math.min(124, Math.max(98, w * 0.29)) : 44, cols = named ? 1 : 2;
    const side = cols * cw + (cols - 1) * 5 + PAD, s = Math.min(S_MAX, (h - 40) / (bot - top + 12), (w - 2 * side - 24) / (2 * sx)), cx = w / 2, cy = (h - 22) / 2 - (top + bot + 6) / 2 * s, out = [];
    S.forEach(function (l, r) {
      const rows = Math.ceil(l.length / cols), y0 = Math.max(4, (h - 34 - rows * ch - (rows - 1) * 5) / 2);
      l.forEach(function (q, i) {
        const col = i % cols, x = PAD + cw / 2 + col * (cw + 5), a = SITZ[q.kind], u = r ? 1 : -1;
        out.push({ kind: q.kind, slot: q.slot, x: r ? w - x : x, y: y0 + ch / 2 + Math.floor(i / cols) * (ch + 5), w: cw, h: ch, r: r, ax: cx + u * a[0] * sx * s, ay: cy + (top + a[1] * (bot - top)) * s });
      });
    });
    return { s: s, cx: cx, cy: cy, items: out, named: named };
  };
  /* Bild und Fassungen der Geräte-Ansicht */
  function layoutGear(bay, c, id, w, h) {
    const P = D.planGear(id, w, h);
    bay.classList.toggle('named', P.named);
    UI.halle.kulisse(c, w, h, h * 0.8, SP.SHIPS[id].color);
    SP.gfx.drawShip(c, id, P.cx, P.cy, P.s, IDLE);
    P.items.forEach(function (q) {
      const el = bay.querySelector('.gsock[data-kind="' + q.kind + '"][data-slot="' + q.slot + '"]');
      if (!el) return;
      el.style.left = q.x + 'px'; el.style.top = q.y + 'px'; el.style.width = q.w + 'px'; el.style.height = q.h + 'px';
      const full = el.classList.contains('full'), col = full ? getComputedStyle(el).getPropertyValue('--tint').trim() : 'rgba(150,175,240,.55)', x0 = q.x + (q.r ? -1 : 1) * (q.w / 2 + 2);
      c.strokeStyle = col; c.fillStyle = col; c.lineWidth = full ? 1.8 : 1.2; c.globalAlpha = full ? 0.9 : 0.7;
      c.beginPath(); c.moveTo(x0, q.y); c.lineTo(x0 + (q.r ? -8 : 8), q.y); c.lineTo(q.ax, q.ay); c.stroke();
      c.beginPath(); c.arc(q.ax, q.ay, full ? 4 : 3, 0, TAU); if (full) c.fill(); else c.stroke();
    });
    c.globalAlpha = 1;
    return P;
  }

  /* ---------- Zeichnen ---------- */
  function draw(c, id, P, w, h, bay) {
    const cx = P.cx, cy = P.cy, line = 'rgba(120,160,255,';
    c.clearRect(0, 0, w, h);
    /* Dockrahmen: Eckwinkel um Schiff und Fassungen, zwei Haltearme von den Rändern der Bucht */
    const l = cx - P.ex - 6, r = cx + P.ex + 6, t = cy + P.t - 2, b = Math.min(h - 3, cy + P.b + 6), k = 16;
    UI.halle.kulisse(c, w, h, Math.min(h - 16, cy + P.b * 0.86), SP.SHIPS[id].color); c.lineCap = 'round'; c.lineJoin = 'round';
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
    /* Feuerkegel: jede Waffe feuert von ihrem Platz in dessen Richtung – der Kegel beginnt am Rand der Fassung und zeigt
       dorthin. Belegt: Kegel in Waffenfarbe; leer: grauer Richtungspfeil. Er endet vor einer Fassung, die in seiner Bahn
       liegt, und am Rand der Bucht. Gezeichnet wird in einem gedrehten Bild: dort zeigt jeder Kegel nach oben. */
    const all = P.items.concat(P.co ? [P.co] : []);
    const cones = function () {
      P.items.forEach(function (q, m) {
        const el = bay.querySelector('.sock[data-m="' + m + '"]'), u = aim(q.m.dir), x0 = cx + q.x + u.x * (q.r + 3), y0 = cy + q.y + u.y * (q.r + 3);
        let len = 9 * P.s;
        if (u.x > 0.001) len = Math.min(len, (w - 2 - x0) / u.x); else if (u.x < -0.001) len = Math.min(len, (2 - x0) / u.x);
        if (u.y > 0.001) len = Math.min(len, (h - 2 - y0) / u.y); else if (u.y < -0.001) len = Math.min(len, (2 - y0) / u.y);
        all.forEach(function (o) {
          if (o === q) return;
          const dx = o.x - q.x, dy = o.y - q.y, along = dx * u.x + dy * u.y;
          if (along > 0 && Math.abs(dx * u.y - dy * u.x) < o.r + 8) len = Math.min(len, along - o.r - q.r - 8);
        });
        c.save(); c.translate(x0, y0); c.rotate(u.a + Math.PI / 2);
        if (el && el.classList.contains('full') && len > 6) {
          const col = getComputedStyle(el).getPropertyValue('--tint').trim() || '#4dd8ff', g = c.createLinearGradient(0, 0, 0, -len), half = Math.max(5, len * 0.16);
          g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
          c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; c.fillStyle = g;
          c.beginPath(); c.moveTo(-2, 0); c.lineTo(-half, -len); c.lineTo(half, -len); c.lineTo(2, 0); c.fill();
          c.globalAlpha = 0.9; c.strokeStyle = g; c.lineWidth = 2;
          c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -len); c.stroke();
        } else if (len > 12) {
          c.strokeStyle = line + '.45)'; c.lineWidth = 2;
          c.beginPath(); c.moveTo(-6, -5); c.lineTo(0, -12); c.lineTo(6, -5); c.stroke();
        }
        c.restore();
      });
    };
    SP.gfx.drawShip(c, id, cx, cy, P.s, IDLE);
    cones();   // über dem Schiff: der Kegel des Heckstands läge sonst unter den Triebwerksflammen
    /* Führungslinie vom Ankerpunkt zu einer nach außen gerückten Fassung */
    all.forEach(function (q) {
      if (Math.abs(q.x - q.ax) + Math.abs(q.y - q.ay) < 1) return;
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(cx + q.ax, cy + q.ay); c.lineTo(cx + q.x, cy + q.y); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(cx + q.ax, cy + q.ay, 3, 0, TAU); c.fill();
    });
  }
  /* Plätze der Wingmen neben dem Schiff: abwechselnd links und rechts, so nah wie möglich, ohne Fassungen (boxes: Mitte, halbe
     Breite und Höhe), Schiff und Beschriftung zu verdecken. Liefert [{ x, y, s }] – höchstens n, bei Platzmangel weniger. */
  D.planWings = function (n, P, id, w, h, boxes) {
    const span = function (pts) { let x = 0, t = 0, b = 0; for (let i = 0; i < pts.length; i += 2) { x = Math.max(x, Math.abs(pts[i])); t = Math.min(t, pts[i + 1]); b = Math.max(b, pts[i + 1]); } return { x: x, t: t, b: b }; };
    const A = span(SP.gfx.SHAPES[id]), W = span(SP.gfx.SHAPES.phantom), s = Math.max(0.9, Math.min(2, P.s * 0.32)), rx = W.x * s + 3, ry = (W.b - W.t) / 2 * s + 4, out = [];
    const taken = boxes.concat([{ x: P.cx, y: P.cy + (A.t + A.b) / 2 * P.s, w: A.x * P.s * 0.8, h: (A.b - A.t) / 2 * P.s }, { x: w - 75, y: h - 18, w: 75, h: 20 }, { x: 95, y: h - 8, w: 95, h: 10 }]);
    for (let i = 0; i < n; i++) {
      let best = null, far = 1e9;
      [i % 2 ? 1 : -1, i % 2 ? -1 : 1].forEach(function (u) {
        if (best) return;
        const tx = P.cx + u * (A.x * P.s + rx + 4), ty = P.cy + A.b * 0.6 * P.s;
        for (let y = ry + 3; y <= h - ry - 3; y += 5) for (let x = rx + 3; x <= w - rx - 3; x += 5) {
          const d = (x - tx) * (x - tx) + (y - ty) * (y - ty);
          if (d < far && (x - P.cx) * u > 0 && taken.every(function (q) { return Math.abs(q.x - x) >= q.w + rx || Math.abs(q.y - y) >= q.h + ry; })) { far = d; best = { x: x, y: y, w: rx, h: ry }; }
        }
      });
      if (!best) break;
      taken.push(best); out.push({ x: best.x, y: best.y, s: s, cy: best.y - (W.t + W.b) / 2 * s, rx: rx, ry: ry });
    }
    return out;
  };
  /* Zeichnet die dauerhaften Wingmen auf ihren Stellplätzen – dieselbe Silhouette wie im Flug. */
  function wingmen(c, P, id, w, h, boxes) {
    const pts = SP.gfx.SHAPES.phantom, col = SP.SHIPS[id].color, list = D.planWings(SP.save.wing, P, id, w, h, boxes);
    list.forEach(function (q) {
      c.globalAlpha = 1; c.lineJoin = 'round'; c.strokeStyle = 'rgba(120,160,255,.45)'; c.lineWidth = 1.5;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (e) { const x = q.x + e[0] * q.rx, y = q.y + e[1] * q.ry; c.beginPath(); c.moveTo(x - e[0] * 6, y); c.lineTo(x, y); c.lineTo(x, y - e[1] * 6); c.stroke(); });
      c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(q.x + pts[i] * q.s, q.cy + pts[i + 1] * q.s); c.closePath();
      c.fillStyle = col; c.globalAlpha = 0.25; c.fill(); c.globalAlpha = 1; c.strokeStyle = col; c.lineWidth = 2; c.stroke();
    });
  }
  /* Setzt nach dem Einsetzen der Ansicht (und bei geänderter Fenstergröße) Maßstab, Orte der Fassungen und das Bild. */
  D.layout = function (root) {
    const bay = (root || document).querySelector('.dock-bay');
    if (!bay) return;
    const w = bay.clientWidth, h = bay.clientHeight, id = bay.dataset.ship, cv = bay.querySelector('.dock-cv');
    if (w < 60 || h < 60) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), gear = bay.classList.contains('geraete'), co = !!bay.querySelector('.sock.co');
    let P = gear ? null : D.plan(id, w, h, co);
    /* Käme eine Fassung samt Etikett unter die Knöpfe am unteren Rand (Schiffsleiste, Hinweis), rückt alles darüber */
    const unten = [].filter.call(bay.querySelectorAll('.dock-neu, .dock-shipbtn'), function (e) { return e.offsetHeight > 0; });
    if (P && P.items.concat(P.co ? [P.co] : []).some(function (q) {
      const x = P.cx + q.x, y = P.cy + q.y + q.r + 3 + (q.m && q.m.leicht ? 16 : 0) + (q.m && SP.mountDmg(q.m) !== 1 ? 16 : 0);
      return unten.some(function (e) { return x + q.r > e.offsetLeft && x - q.r < e.offsetLeft + e.offsetWidth && y > e.offsetTop; });
    })) P = D.plan(id, w, h - 34, co);
    bay.querySelectorAll('.sock').forEach(function (el) {
      const q = el.dataset.m === 'co' ? P.co : P.items[+el.dataset.m];
      if (!q) return;
      el.style.left = (P.cx + q.x) + 'px'; el.style.top = (P.cy + q.y) + 'px'; el.style.width = el.style.height = (2 * q.r) + 'px';
    });
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (gear) { const Q = layoutGear(bay, c, id, w, h); wingmen(c, Q, id, w, h, Q.items.map(function (q) { return { x: q.x, y: q.y, w: q.w / 2 + 4, h: q.h / 2 + 4 }; })); return; }
    draw(c, id, P, w, h, bay);
    wingmen(c, P, id, w, h, P.items.concat(P.co ? [P.co] : []).map(function (q) { return { x: P.cx + q.x, y: P.cy + q.y + (q.m && q.m.leicht ? 7 : 0), w: q.r + 5, h: q.r + (q.m && q.m.leicht ? 14 : 5) }; }));
    bay.dataset.s = P.s;
  };
})();
