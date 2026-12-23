/* Aussehen von Geschossen und Strahlen, Waffen-Icon fürs Inventar. Bekommt einen Zeichenkontext übergeben und kennt
   weder Missionszustand noch Seite. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, TAU = Math.PI * 2;

  /* ---------- Aussehen der Geschosse ----------
     Jede Waffe hat eine eigene Farbe (color), eine Kernfarbe (c2) und eine Form, die sich aus ihren Zutaten ergibt
     (tg = enthaltene Basiswaffen): Gewehr = lange Nadel, Streulauf = Raute/Ring, Kanone = kurze Kapsel bzw. Außenring,
     Laser = Funkelkreuz/Seitenlinien, Flammen = Glutschweif/Zackenkranz, Energieblase = Halo. */
  const NOTAG = {};
  function rainbow(t, ph) { return 'hsl(' + Math.floor((t * 260 + (ph || 0) * 57) % 360) + ',100%,62%)'; }
  function drawShot(c, b, t) {
    const g = b.tg || NOTAG, col = b.rb ? rainbow(t, b.ph) : b.color, c2 = b.c2 || '#ffffff', c3 = b.c3 || '#ff3d2e', ph = b.ph || 0;
    if (b.form === 'flame') {
      /* weiche Feuerwolke: wächst und dunkelt von der Kernfarbe über die Waffenfarbe nach Dunkelrot ab */
      const k = b.life / b.max, r = b.r * (1.2 + 3 * (1 - k));
      SP.fx.glow(c, b.x, b.y, r, k > 0.72 ? c2 : k > 0.42 ? col : k > 0.18 ? c3 : '#5a1408', 0.6 * Math.pow(k, 0.7));
      if (k > 0.72) SP.fx.glow(c, b.x, b.y, r * 0.5, '#ffffff', 0.5 * k);
      return;
    }
    const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp, r = b.r, x = b.x, y = b.y;
    if (g.lader) drawChargeShot(c, b, t, col, c2, ux, uy);   // Kanone: Leuchtschweif und Stoßring
    if (g.flamme) {   // Glutschweif hinter dem Geschoss
      const L = r * (3.2 + 1.6 * Math.sin(t * 40 + ph)), w = r * 0.9;
      c.globalAlpha = 0.7; c.fillStyle = c3;
      c.beginPath(); c.moveTo(x - uy * w, y + ux * w); c.lineTo(x + uy * w, y - ux * w); c.lineTo(x - ux * L, y - uy * L); c.fill();
    }
    if (b.form === 'orb') {
      if (g.rakete) { const fl = r * (2.6 + Math.sin(t * 50 + ph)); c.globalAlpha = 0.8; c.fillStyle = c3; c.beginPath(); c.moveTo(x - uy * r * 0.8, y + ux * r * 0.8); c.lineTo(x + uy * r * 0.8, y - ux * r * 0.8); c.lineTo(x - ux * fl, y - uy * fl); c.fill(); }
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
      if (g.kanone) { c.globalAlpha = 0.6; c.strokeStyle = col; c.lineWidth = 1.3; c.beginPath(); c.arc(x, y, r * 1.75, 0, TAU); c.stroke(); }
      if (g.laser) {            // rotierendes Funkelkreuz
        const a = t * 6 + ph, L = r * 2.2;
        c.globalAlpha = 0.9; c.strokeStyle = c2; c.lineWidth = 1.4; c.beginPath();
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
    if (g.rakete && b.form !== 'orb') {   // Raketenkörper mit Spitze, Leitwerk und Triebwerksflamme
      const L = r * 3.4, w = r * 0.95, fx = x - ux * L, fy = y - uy * L, fl = r * (2 + Math.sin(t * 50 + ph));
      SP.fx.glow(c, fx, fy, r * 2.5, c3, 0.8);   // Leuchten am Heck
      c.globalAlpha = 0.85; c.fillStyle = c3; c.beginPath(); c.moveTo(fx - uy * w * 0.8, fy + ux * w * 0.8); c.lineTo(fx + uy * w * 0.8, fy - ux * w * 0.8); c.lineTo(fx - ux * fl, fy - uy * fl); c.fill();
      c.globalAlpha = 0.95; c.strokeStyle = col; c.lineWidth = w * 2; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x, y); c.lineTo(fx, fy); c.stroke(); c.lineCap = 'round';
      c.fillStyle = c2; c.globalAlpha = 1; c.beginPath(); c.moveTo(x + ux * r * 1.9, y + uy * r * 1.9); c.lineTo(x - uy * w, y + ux * w); c.lineTo(x + uy * w, y - ux * w); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(fx - uy * w * 2.1, fy + ux * w * 2.1); c.lineTo(fx + uy * w * 2.1, fy - ux * w * 2.1); c.lineTo(fx + ux * r * 1.5, fy + uy * r * 1.5); c.fill();
    } else if (g.drohne && b.form !== 'orb' && !g.gewehr && !g.streu && !g.kanone) {   // kleine Dreiecksdrohne
      const a = r * 2.1, w = r * 1.5;
      c.globalAlpha = 0.95; c.strokeStyle = col; c.lineWidth = 1.8; c.beginPath();
      c.moveTo(x + ux * a, y + uy * a); c.lineTo(x - ux * a - uy * w, y - uy * a + ux * w); c.lineTo(x - ux * a * 0.4, y - uy * a * 0.4); c.lineTo(x - ux * a + uy * w, y - uy * a - ux * w); c.closePath(); c.stroke();
      c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.5, 0, TAU); c.fill();
    } else
    if (g.gewehr) {             // lange Nadel mit heller Spitze
      const L = Math.min(30, sp * 0.03);
      c.globalAlpha = 0.9; c.strokeStyle = col; c.lineWidth = r * 1.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * L, y - uy * L); c.stroke();
      c.globalAlpha = 1; c.strokeStyle = c2; c.lineWidth = r * 0.45; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * L * 0.55, y - uy * L * 0.55); c.stroke();
    } else if (g.streu) {       // Raute
      const a = r * 1.9, w = r * 1.1;
      c.globalAlpha = 0.9; c.fillStyle = col; c.beginPath();
      c.moveTo(x + ux * a, y + uy * a); c.lineTo(x - uy * w, y + ux * w); c.lineTo(x - ux * a, y - uy * a); c.lineTo(x + uy * w, y - ux * w); c.fill();
      c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.45, 0, TAU); c.fill();
    } else if (g.kanone) {      // kurze, dicke Kapsel
      c.globalAlpha = 0.9; c.strokeStyle = col; c.lineWidth = r * 1.9; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * 7, y - uy * 7); c.stroke();
      c.globalAlpha = 1; c.strokeStyle = c2; c.lineWidth = r * 0.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * 3, y - uy * 3); c.stroke();
    } else {                    // einfache Kugel (Pistole, Wingmen, Skill)
      c.globalAlpha = 0.9; c.fillStyle = col; c.beginPath(); c.arc(x, y, r * 1.2, 0, TAU); c.fill();
      c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.55, 0, TAU); c.fill();
    }
    if (g.laser) {              // zwei Seitenlinien wie ein Energiebolzen
      const L = 12, w = r * 1.5;
      c.globalAlpha = 0.8; c.strokeStyle = c2; c.lineWidth = 1.2; c.beginPath();
      c.moveTo(x - uy * w, y + ux * w); c.lineTo(x - uy * w - ux * L, y + ux * w - uy * L);
      c.moveTo(x + uy * w, y - ux * w); c.lineTo(x + uy * w - ux * L, y - ux * w - uy * L); c.stroke();
    }
    if (g.blase) { c.globalAlpha = 0.55; c.strokeStyle = c2; c.lineWidth = 1.3; c.beginPath(); c.arc(x, y, r * 2.1, 0, TAU); c.stroke(); }
  }
  function drawBeam(c, bm, t) {
    const g = bm.tg || NOTAG, col = bm.rb ? rainbow(t, 0) : bm.color, c2 = bm.c2 || '#ffffff', c3 = bm.c3 || '#ff3d2e';
    const ox = bm.x, oy = bm.y, ux = Math.cos(bm.a), uy = Math.sin(bm.a), ex = ox + ux * bm.len, ey = oy + uy * bm.len, fl = 0.85 + 0.15 * Math.sin(t * 60);
    const line = function () { c.beginPath(); c.moveTo(ox, oy); c.lineTo(ex, ey); c.stroke(); };
    if (g.flamme) { c.strokeStyle = c3; c.globalAlpha = 0.3; c.lineWidth = bm.half * 3.2 * (0.8 + 0.3 * Math.sin(t * 37)) + 5; line(); }
    if (g.lader) { c.strokeStyle = c3; c.globalAlpha = 0.22; c.lineWidth = bm.half * 4.4 + 8 * fl; line(); c.strokeStyle = col; c.globalAlpha = 0.3; c.lineWidth = bm.half * 3; line(); }   // Kanone: breiter Lichthof
    c.strokeStyle = col; c.globalAlpha = 0.55; c.lineWidth = bm.half * 2 * fl + 3; line();
    c.strokeStyle = c2; c.globalAlpha = 0.95; c.lineWidth = Math.max(1.5, bm.half * 0.7 * fl);
    if (g.kanone) { c.setLineDash([12, 9]); c.lineDashOffset = -t * 420; }   // Pulse laufen den Strahl entlang
    line(); c.setLineDash([]);
    if (g.streu) {              // helle Randlinien
      const w = bm.half + 1.5;
      c.globalAlpha = 0.7; c.lineWidth = 1.2; c.beginPath();
      c.moveTo(ox - uy * w, oy + ux * w); c.lineTo(ex - uy * w, ey + ux * w); c.moveTo(ox + uy * w, oy - ux * w); c.lineTo(ex + uy * w, ey - ux * w); c.stroke();
    }
    if (g.gewehr || g.blase) {  // Ringe (Gewehr: Querstriche, Energieblase: Kugeln) wandern den Strahl entlang
      const step = g.blase ? 46 : 30, off = (t * 380) % step, w = bm.half + 5;
      c.globalAlpha = 0.85; c.strokeStyle = g.blase ? col : c2; c.fillStyle = c2; c.lineWidth = 1.5;
      for (let d = off; d < bm.len; d += step) {
        const px = ox + ux * d, py = oy + uy * d;
        if (g.blase) { c.beginPath(); c.arc(px, py, bm.half * 0.9 + 3, 0, TAU); c.fill(); }
        else { c.beginPath(); c.moveTo(px - uy * w, py + ux * w); c.lineTo(px + uy * w, py - ux * w); c.stroke(); }
      }
    }
    const jit = SP.fx.rand();
    SP.fx.glow(c, ox, oy, 7 + 3 * jit, c2, 0.85);                                   // Mündung
    SP.fx.glow(c, ex, ey, (3 * bm.half + 8) * (0.85 + 0.3 * jit), col, 0.8);         // Einschlag: farbiger Hof, heller Kern
    SP.fx.glow(c, ex, ey, (1.5 * bm.half + 4) * (0.85 + 0.3 * jit), c2, 0.95);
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

  /* ---------- Icons fürs Inventar ----------
     Das Icon einer Waffe zeigt ihre echten Geschosse (dieselben Zeichenroutinen wie im Flug), schräg nach rechts oben. */
  gfx.drawWeaponIcon = function (c, k, s) {
    const w = SP.buildWeapon(k), n = Math.min(w.count, 3), A = -Math.PI / 4, ox = 13, oy = 51;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s, s);
    c.save(); c.scale(s / 64, s / 64); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    const base = { color: w.color, c2: w.c2, c3: w.c3, tg: w.tg, rb: false, ph: 0.6, form: w.form };
    for (let i = 0; i < n; i++) {
      const a = A + (n > 1 ? (i / (n - 1) - 0.5) * Math.max(0.6, Math.min(1.1, w.arc * 2)) : 0), ux = Math.cos(a), uy = Math.sin(a);
      if (w.form === 'beam') {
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
