/* Aussehen von Geschossen und Strahlen, Waffen-Icon fürs Inventar. Bekommt einen Zeichenkontext übergeben und kennt
   weder Missionszustand noch Seite. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, TAU = Math.PI * 2;

  /* ---------- Aussehen der Geschosse ----------
     Jede Waffe hat eine eigene Farbe (color), eine Kernfarbe (c2) und eine Form, die sich aus ihren Zutaten ergibt
     (tg = enthaltene Basiswaffen): Gewehr = lange Nadel, Streulauf = Raute/Ring, Kanone = kurze Kapsel bzw. Außenring,
     Laser = Funkelkreuz/Seitenlinien, Flammen = Glutschweif/Zackenkranz, Energieblase = Halo. */
  /* Feste Längen und Strichstärken gelten mal b.z (Größenfaktor SP.SIZE.shot; ohne Angabe 1: Icons, Gegner). */
  const NOTAG = {};
  function rainbow(t, ph) { return 'hsl(' + Math.floor((t * 260 + (ph || 0) * 57) % 360) + ',100%,62%)'; }
  /* Bündel des Streulaufs (b.n > 1): ein Geschoss, das für n Schüsse steht, zeigt sie nebeneinander, damit man sie zählen kann.
     Das erste zeichnet drawShot, die übrigen sind kurze Bolzen in einem Zug. */
  function drawBundle(c, b, t) {
    const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp, x = b.x, y = b.y, n = b.n, z = b.z || 1, q = Math.min(b.r, 4 * z), gap = Math.max(b.r * 1.6, q * 2.4) + 2 * z, L = q * 1.4 + 2 * z, o0 = (1 - n) / 2 * gap, col = b.rb ? rainbow(t, b.ph) : b.color;
    const mid = n % 2 ? 0 : o0;
    b.x = x - uy * mid; b.y = y + ux * mid; drawShot(c, b, t); b.x = x; b.y = y;
    c.beginPath();
    for (let i = 0; i < n; i++) { const o = o0 + i * gap; if (o === mid) continue; const px = x - uy * o - ux * Math.abs(o) * 0.35, py = y + ux * o - uy * Math.abs(o) * 0.35; c.moveTo(px + ux * L, py + uy * L); c.lineTo(px - ux * L, py - uy * L); }
    c.globalAlpha = 0.9; c.strokeStyle = col; c.lineWidth = q * 1.3; c.stroke();
    c.globalAlpha = 1; c.strokeStyle = b.c2 || '#ffffff'; c.lineWidth = q * 0.45; c.stroke();
  }
  function drawShot(c, b, t) {
    if (b.n > 1 && b.form !== 'flame' && !b.solo) { b.solo = true; drawBundle(c, b, t); b.solo = false; return; }
    const g = b.tg || NOTAG, col = b.rb ? rainbow(t, b.ph) : b.color, c2 = b.c2 || '#ffffff', c3 = b.c3 || '#ff3d2e', ph = b.ph || 0, z = b.z || 1;
    if (b.form === 'flame') {
      /* weiche Feuerwolke: wächst und dunkelt von der Kernfarbe über die Waffenfarbe nach Dunkelrot ab */
      const k = b.life / b.max, r = b.r * (1.2 + 3 * (1 - k));
      SP.fx.glow(c, b.x, b.y, r, k > 0.72 ? c2 : k > 0.42 ? col : k > 0.18 ? c3 : '#5a1408', 0.6 * Math.pow(k, 0.7));
      if (k > 0.72) SP.fx.glow(c, b.x, b.y, r * 0.5, '#ffffff', 0.5 * k);
      return;
    }
    const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp, r = b.r, x = b.x, y = b.y;
    if (g.eis || g.blitz) gfx.shotElement(c, b, t);
    if (g.lader) drawChargeShot(c, b, t, col, c2, ux, uy);   // Kanone: Leuchtschweif und Stoßring
    if (g.flamme) {   // Glutschweif hinter dem Geschoss
      const L = r * (3.2 + 1.6 * Math.sin(t * 40 + ph)), w = r * 0.9;
      c.globalAlpha = 0.7; c.fillStyle = c3;
      c.beginPath(); c.moveTo(x - uy * w, y + ux * w); c.lineTo(x + uy * w, y - ux * w); c.lineTo(x - ux * L, y - uy * L); c.fill();
    }
    if (b.form === 'orb') {
      if (g.drohne) { const a = t * 14 + ph, R = r * 1.9; c.globalAlpha = 0.9; c.fillStyle = c2; c.beginPath(); c.arc(x + Math.cos(a) * R, y + Math.sin(a) * R, r * 0.3, 0, TAU); c.arc(x - Math.cos(a) * R, y - Math.sin(a) * R, r * 0.3, 0, TAU); c.fill(); }
      if (g.welle) { c.fillStyle = c2; for (let i = 1; i <= 3; i++) { const o = Math.sin(i * 1.9 + ph) * r; c.globalAlpha = 0.6 - i * 0.15; c.beginPath(); c.arc(x - ux * i * r * 1.7 - uy * o, y - uy * i * r * 1.7 + ux * o, r * 0.3, 0, TAU); c.fill(); } }
      const pr = r * (1 + 0.14 * Math.sin(t * 18 + ph));
      if (g.streu) {            // hohler Ring
        c.globalAlpha = 0.95; c.strokeStyle = col; c.lineWidth = r * 0.55; c.beginPath(); c.arc(x, y, pr, 0, TAU); c.stroke();
        c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.32, 0, TAU); c.fill();
      } else if (g.gewehr) {    // gestreckter Bolzen
        const a = Math.atan2(uy, ux);
        c.globalAlpha = 0.8; c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r * 2.3, r * 0.8, a, 0, TAU); c.fill();
        c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.ellipse(x, y, r * 1.3, r * 0.35, a, 0, TAU); c.fill();
      } else {                  // volle Kugel
        c.globalAlpha = 0.75; c.fillStyle = col; c.beginPath(); c.arc(x, y, pr, 0, TAU); c.fill();
        c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.5, 0, TAU); c.fill();
      }
      if (g.kanone) { c.globalAlpha = 0.6; c.strokeStyle = col; c.lineWidth = 1.3 * z; c.beginPath(); c.arc(x, y, r * 1.75, 0, TAU); c.stroke(); }
      if (g.laser) {            // rotierendes Funkelkreuz
        const a = t * 6 + ph, L = r * 2.2;
        c.globalAlpha = 0.9; c.strokeStyle = c2; c.lineWidth = 1.4 * z; c.beginPath();
        c.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L);
        c.moveTo(x + Math.sin(a) * L, y - Math.cos(a) * L); c.lineTo(x - Math.sin(a) * L, y + Math.cos(a) * L); c.stroke();
      }
      if (g.flamme) {           // Zackenkranz
        c.globalAlpha = 0.85; c.strokeStyle = c3; c.lineWidth = 1.5; c.beginPath();
        for (let i = 0; i < 6; i++) { const a = -t * 5 + ph + i * TAU / 6; c.moveTo(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15); c.lineTo(x + Math.cos(a) * r * 1.9, y + Math.sin(a) * r * 1.9); }
        c.stroke();
      }
      return;
    }
    /* Projektile */
    if (g.welle) {              // drei verblassende Punkte in Schlangenlinie hinter dem Geschoss
      c.fillStyle = c2;
      for (let i = 1; i <= 3; i++) { const o = Math.sin(i * 1.9 + ph) * r * 1.3; c.globalAlpha = 0.6 - i * 0.15; c.beginPath(); c.arc(x - ux * i * r * 2.1 - uy * o, y - uy * i * r * 2.1 + ux * o, r * 0.42, 0, TAU); c.fill(); }
    }
    if (g.drohne) {             // zwei kreisende Rotorpunkte
      const a = t * 14 + ph, R = r * 2;
      c.globalAlpha = 0.9; c.fillStyle = c2;
      c.beginPath(); c.arc(x + Math.cos(a) * R, y + Math.sin(a) * R, r * 0.4, 0, TAU); c.arc(x - Math.cos(a) * R, y - Math.sin(a) * R, r * 0.4, 0, TAU); c.fill();
    }
    if (g.drohne && b.form !== 'orb' && !g.gewehr && !g.streu && !g.kanone) {   // kleine Dreiecksdrohne
      const a = r * 2.1, w = r * 1.5;
      c.globalAlpha = 0.95; c.strokeStyle = col; c.lineWidth = 1.8; c.beginPath();
      c.moveTo(x + ux * a, y + uy * a); c.lineTo(x - ux * a - uy * w, y - uy * a + ux * w); c.lineTo(x - ux * a * 0.4, y - uy * a * 0.4); c.lineTo(x - ux * a + uy * w, y - uy * a - ux * w); c.closePath(); c.stroke();
      c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.5, 0, TAU); c.fill();
    } else
    if (g.gewehr) {             // lange Nadel mit heller Spitze
      const L = Math.min(30, sp * 0.03) * z;
      c.globalAlpha = 0.9; c.strokeStyle = col; c.lineWidth = r * 1.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * L, y - uy * L); c.stroke();
      c.globalAlpha = 1; c.strokeStyle = c2; c.lineWidth = r * 0.45; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * L * 0.55, y - uy * L * 0.55); c.stroke();
    } else if (g.streu) {       // Raute
      const a = r * 1.9, w = r * 1.1;
      c.globalAlpha = 0.9; c.fillStyle = col; c.beginPath();
      c.moveTo(x + ux * a, y + uy * a); c.lineTo(x - uy * w, y + ux * w); c.lineTo(x - ux * a, y - uy * a); c.lineTo(x + uy * w, y - ux * w); c.fill();
      c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.45, 0, TAU); c.fill();
    } else if (g.kanone) {      // kurze, dicke Kapsel
      c.globalAlpha = 0.9; c.strokeStyle = col; c.lineWidth = r * 1.9; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * 7 * z, y - uy * 7 * z); c.stroke();
      c.globalAlpha = 1; c.strokeStyle = c2; c.lineWidth = r * 0.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * 3 * z, y - uy * 3 * z); c.stroke();
    } else {                    // einfache Kugel (Wingmen, Skill)
      c.globalAlpha = 0.9; c.fillStyle = col; c.beginPath(); c.arc(x, y, r * 1.2, 0, TAU); c.fill();
      c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.55, 0, TAU); c.fill();
    }
    if (g.laser || g.strahl) {            // zwei Seitenlinien wie ein Energiebolzen
      const L = 12 * z, w = r * 1.5;
      c.globalAlpha = 0.8; c.strokeStyle = c2; c.lineWidth = 1.2 * z; c.beginPath();
      c.moveTo(x - uy * w, y + ux * w); c.lineTo(x - uy * w - ux * L, y + ux * w - uy * L);
      c.moveTo(x + uy * w, y - ux * w); c.lineTo(x + uy * w - ux * L, y - ux * w - uy * L); c.stroke();
    }
    if (g.blase) { c.globalAlpha = 0.55; c.strokeStyle = c2; c.lineWidth = 1.3 * z; c.beginPath(); c.arc(x, y, r * 1.9, 0, TAU); c.stroke(); }
  }
  function drawBeam(c, bm, t) {
    const g = bm.tg || NOTAG, col = bm.rb ? rainbow(t, 0) : bm.color, c2 = bm.c2 || '#ffffff', c3 = bm.c3 || '#ff3d2e';
    const ox = bm.x, oy = bm.y, ux = Math.cos(bm.a), uy = Math.sin(bm.a), ex = ox + ux * bm.len, ey = oy + uy * bm.len, fl = 0.85 + 0.15 * Math.sin(t * 60), z = bm.z || 1;
    const line = function () { c.beginPath(); c.moveTo(ox, oy); c.lineTo(ex, ey); c.stroke(); };
    if (g.flamme) { c.strokeStyle = c3; c.globalAlpha = 0.3; c.lineWidth = bm.half * 3.2 * (0.8 + 0.3 * Math.sin(t * 37)) + 5 * z; line(); }
    if (g.lader) { c.strokeStyle = c3; c.globalAlpha = 0.22; c.lineWidth = bm.half * 4.4 + 8 * fl * z; line(); c.strokeStyle = col; c.globalAlpha = 0.3; c.lineWidth = bm.half * 3; line(); }   // Kanone: breiter Lichthof
    c.strokeStyle = col; c.globalAlpha = 0.55; c.lineWidth = bm.half * 2 * fl + 3 * z; line();
    c.strokeStyle = c2; c.globalAlpha = 0.95; c.lineWidth = Math.max(1.5, bm.half * 0.7 * fl);
    if (g.kanone) { c.setLineDash([12, 9]); c.lineDashOffset = -t * 420; }   // Pulse laufen den Strahl entlang
    line(); c.setLineDash([]);
    if (g.eis || g.blitz) {     // Zackenlinie um den Strahl: Elektro springt, Eis steht fast still
      const w = bm.half + (g.blitz ? 6 : 3), st = g.blitz ? 16 : 11, k = g.blitz ? t * 30 | 0 : 0;
      c.strokeStyle = g.blitz ? col : '#ffffff'; c.globalAlpha = 0.8; c.lineWidth = 1.4; c.beginPath(); c.moveTo(ox, oy);
      for (let d = st, i = k; d < bm.len; d += st, i++) { const o = (i % 2 ? w : -w) * (0.5 + 0.5 * Math.abs(Math.sin(i * 2.7 + k))); c.lineTo(ox + ux * d - uy * o, oy + uy * d + ux * o); }
      c.stroke();
    }
    if (g.streu) {              // helle Randlinien
      const w = bm.half + 1.5 * z;
      c.globalAlpha = 0.7; c.lineWidth = 1.2; c.beginPath();
      c.moveTo(ox - uy * w, oy + ux * w); c.lineTo(ex - uy * w, ey + ux * w); c.moveTo(ox + uy * w, oy - ux * w); c.lineTo(ex + uy * w, ey - ux * w); c.stroke();
    }
    if (bm.n > 1) {             // Bündel des Streulaufs: je Schuss eine Nebenlinie
      c.globalAlpha = 0.9; c.strokeStyle = c2; c.lineWidth = 1.2; c.beginPath();
      for (let i = 1; i < bm.n; i++) { const o = (i % 2 ? 1 : -1) * (bm.half + 2 + 2.6 * (i + 1 >> 1)); c.moveTo(ox - uy * o, oy + ux * o); c.lineTo(ex - uy * o, ey + ux * o); }
      c.stroke();
    }
    if (g.gewehr || g.blase) {  // Ringe (Gewehr: Querstriche, Energieblase: Kugeln) wandern den Strahl entlang
      const step = g.blase ? 46 : 30, off = (t * 380) % step, w = bm.half + 5 * z;
      c.globalAlpha = 0.85; c.strokeStyle = g.blase ? col : c2; c.fillStyle = c2; c.lineWidth = 1.5;
      for (let d = off; d < bm.len; d += step) {
        const px = ox + ux * d, py = oy + uy * d;
        if (g.blase) { c.beginPath(); c.arc(px, py, bm.half * 0.9 + 3 * z, 0, TAU); c.fill(); }
        else { c.beginPath(); c.moveTo(px - uy * w, py + ux * w); c.lineTo(px + uy * w, py - ux * w); c.stroke(); }
      }
    }
    const jit = SP.fx.rand();
    SP.fx.glow(c, ox + ux * 6 * z, oy + uy * 6 * z, (7 + 3 * jit) * z, c2, 0.85 * (bm.mq || 1));   // Mündung; mq = Anteil bei mehreren Strahlen
    SP.fx.glow(c, ex, ey, (3 * bm.half + 8 * z) * z * (0.95 + 0.1 * jit), col, 0.8 * Math.max(0.4, bm.mq || 1));         // Einschlag: farbiger Hof, heller Kern
    SP.fx.glow(c, ex, ey, (1.5 * bm.half + 4 * z) * z * (0.95 + 0.1 * jit), c2, 0.95 * Math.max(0.4, bm.mq || 1));
  }
  /* Geschoss der Kanone: Leuchtschweif und pulsierender Stoßring um das Geschoss (zusätzlich zur Form der übrigen Zutaten). */
  function drawChargeShot(c, b, t, col, c2, ux, uy) {
    const r = b.r, x = b.x, y = b.y, L = r * 4.2, w = r * 1.05, ph = b.ph || 0;
    c.globalAlpha = 0.3; c.fillStyle = col;
    c.beginPath(); c.moveTo(x - uy * w, y + ux * w); c.lineTo(x + uy * w, y - ux * w); c.lineTo(x - ux * L, y - uy * L); c.fill();
    c.globalAlpha = 0.55; c.fillStyle = c2;
    c.beginPath(); c.moveTo(x - uy * w * 0.45, y + ux * w * 0.45); c.lineTo(x + uy * w * 0.45, y - ux * w * 0.45); c.lineTo(x - ux * L * 0.6, y - uy * L * 0.6); c.fill();
    c.globalAlpha = 0.28; c.fillStyle = col; c.beginPath(); c.arc(x, y, r * 2.1, 0, TAU); c.fill();
    c.globalAlpha = 0.8; c.strokeStyle = c2; c.lineWidth = 1.6;
    c.beginPath(); c.arc(x, y, r * (1.55 + 0.2 * Math.sin(t * 22 + ph)), 0, TAU); c.stroke();
  }

  /* ---------- Spuren der Railgun ----------
     Zerfasernde Ionenspur: ein dünner Kern, der in Stücke zerfällt, und zwei Fasern, die auseinandertreiben. k = Alter 0..1,
     step = Länge eines Stücks. Spuren von Gegnern sind blasser. Liegt unter allen Schiffen, nichts davon leuchtet nach. */
  function railLine(c, r, k, step) {
    const q = 1 - k, ux = Math.cos(r.a), uy = Math.sin(r.a), al = (r.bright || (r.foe ? 0.26 : 0.55)) * Math.pow(q, 0.85), amp = 1.6 + (6 + r.half) * k;
    const n = Math.min(60, Math.ceil(r.len / step)), V = gfx.view, out = function (x, y) { return x < -20 || x > V.W + 20 || y < -20 || y > V.H + 20; };
    c.lineCap = 'butt';
    c.globalAlpha = al; c.strokeStyle = r.c2; c.lineWidth = r.foe ? 1 : 0.8 + 0.22 * r.half; c.beginPath();
    let m = 0;
    for (; m < n; m++) {
      const j = Math.sin(m * 2.7 + r.ph), d = Math.max(0, (m + 0.4 * k * j) * step), on = step * (0.95 - 0.75 * k + 0.35 * k * Math.sin(m * 4.3 + r.ph)), x = r.x + ux * d, y = r.y + uy * d, e = Math.min(on, r.len - d);
      if (m && out(x, y)) break;
      if (e <= 0) continue;
      c.moveTo(x, y); c.lineTo(x + ux * e, y + uy * e);
    }
    c.stroke();
    c.globalAlpha = al * 0.8; c.strokeStyle = r.color; c.lineWidth = 1; c.beginPath();
    for (let s = -1; s < 2; s += 2) for (let i = 0; i < m; i++) {
      if ((i * 7 + (s > 0 ? 3 : 0)) % 10 < k * 8) continue;   // immer mehr Faserstücke fehlen
      const o0 = s * amp * (0.6 + 0.4 * Math.sin(i * 1.9 + r.ph)), o1 = s * amp * (0.6 + 0.4 * Math.sin(i * 1.9 + 1.9 + r.ph)), d0 = i * step, d1 = Math.min(r.len, d0 + step);
      c.moveTo(r.x + ux * d0 - uy * o0, r.y + uy * d0 + ux * o0); c.lineTo(r.x + ux * d1 - uy * o1, r.y + uy * d1 + ux * o1);
    }
    c.stroke(); c.globalAlpha = 1;
  }
  gfx.drawRails = function (c, S, t) {
    if (!S.rails) return;
    c.globalCompositeOperation = 'source-over';
    for (const r of S.rails) { const k = (t - r.t0) / r.life; if (k >= 0 && k < 1) railLine(c, r, 0.1 + 0.9 * k, 22); }   // schon im ersten Bild aufgefasert: kein durchgehender Strahl
  };

  /* ---------- Icons fürs Inventar ----------
     Das Icon einer Waffe zeigt ihre echten Geschosse (dieselben Zeichenroutinen wie im Flug), schräg nach rechts oben. */
  gfx.drawWeaponIcon = function (c, k, s) {
    const w = SP.buildWeapon(k), n = Math.min(w.count, 3), A = -Math.PI / 4, ox = 13, oy = 51;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s, s);
    c.save(); c.scale(s / 64, s / 64); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    if (w.form === 'aura') { gfx.element(c, w.id, 32, w.id === 'licht' ? 32 : 26, w.id === 'licht' ? 0.5 : 0.85, 0.2);  c.restore(); return; }
    const base = { color: w.color, c2: w.c2, c3: w.c3, tg: w.tg, rb: false, ph: 0.6, form: w.form };
    for (let i = 0; i < n; i++) {
      const a = A + (n > 1 ? (i / (n - 1) - 0.5) * Math.max(0.6, Math.min(1.1, w.arc * 2)) : 0), ux = Math.cos(a), uy = Math.sin(a);
      if (w.rail) {   // Spur und an ihrem Ende das Geschoss
        railLine(c, Object.assign({}, base, { x: ox, y: oy, a: a, len: 44, half: 5 + w.width, bright: 1.5 }), 0.2, 11);
        const x = ox + ux * 47, y = oy + uy * 47; c.globalAlpha = 1; c.fillStyle = '#ffffff';
        c.beginPath(); c.moveTo(x + ux * 6, y + uy * 6); c.lineTo(x - ux * 4 - uy * 2.6, y - uy * 4 + ux * 2.6); c.lineTo(x - ux * 4 + uy * 2.6, y - uy * 4 - ux * 2.6); c.fill(); c.lineCap = 'round';
      } else if (w.form === 'beam') {
        const bm = Object.assign({}, base, { x: ox, y: oy, a: a, len: 46, half: Math.min(6, 2.2 * w.width) });
        drawBeam(c, bm, 0.31);
      } else if (w.form === 'flame') {
        for (let d = 6; d <= 44; d += 6.5) {
          const k2 = 1 - d / 50;
          drawShot(c, Object.assign({}, base, { x: ox + ux * d, y: oy + uy * d, vx: ux, vy: uy, r: 3.4 * Math.min(1.6, w.range), life: k2, max: 1 }), 0.3);
        }
      } else {
        const r = Math.min(10, (w.form === 'orb' ? 6.5 : 5) * Math.sqrt(w.size)), far = n > 1 ? 32 : 36;
        const shot = function (d) { drawShot(c, Object.assign({}, base, { x: ox + ux * d, y: oy + uy * d, vx: ux * w.speed, vy: uy * w.speed, r: r, life: 1, max: 1 }), 0.3); };
        if (w.rate / (1 + SP.WUP.rate.per * w.upRate) >= 4.5 && n === 1) shot(far - 20);   // Schnellfeuer: zwei Geschosse hintereinander
        shot(far);
      }
    }
    c.restore(); c.globalAlpha = 1;
  };

  gfx.drawShot = drawShot; gfx.drawBeam = drawBeam;
  /* Verweis unter dem bisherigen Namen für die Oberfläche (entfällt mit R4) */
  SP.drawWeaponIcon = gfx.drawWeaponIcon;
})();
