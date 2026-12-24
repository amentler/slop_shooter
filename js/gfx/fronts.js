/* Stoßwellen zeichnen (Regeln: js/game/fronts.js): eine helle Druckkante mit zwei nachlaufenden Bögen, zum Ende der Reichweite dünner
   und blasser. Die Zutaten zeichnen mit: Feuer flackert und lässt Glut zurück, Eis trägt Kristalle, Elektro zuckt, Licht wirft Strahlen,
   die Dünung wogt. Nur Linien und Flächen (Stift, ARCHITEKTUR.md 2.12). Dieselbe Zeichnung nutzen Symbol und Gegner. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, TAU = Math.PI * 2, KS = SP.SIZE.shot;
  /* Bogen im Abstand r: anteil = Teil der Öffnung (die Kante läuft an den Enden aus), wog = Ausschlag, art = Form des Randes */
  function bogen(c, f, a, r, anteil, wog, t) {
    if (r < 2) return;
    const s = f.arc * anteil / 2, n = Math.max(6, Math.ceil(s * 8), Math.min(40, Math.ceil(r * s / 6))), voll = f.arc > 6.2 && anteil >= 1;
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const u = i / n * 2 - 1, w = a + u * s, q = r + (wog ? wog(i, u, t) : 0);
      const x = f.x + Math.cos(w) * q, y = f.y + Math.sin(w) * q;
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    if (voll) c.closePath();
    c.stroke();
  }
  /* f = { x, y, a, r, R, arc, color, c2, c3, tg, out, ph }, k0 = Deckkraft */
  function drawFront(c, f, t, a, k0) {
    const g = f.tg, k = f.r / f.R, z = f.z || KS, ring = f.ring, bunt = f.symbol, ende = f.out ? Math.max(0, 1 - f.out / 0.16) : 1;
    const al = k0 * ende * (k < 0.55 ? 1 : 1 - 0.62 * (k - 0.55) / 0.45), dick = (ring ? 0.6 : 1) * z * (1.15 - 0.45 * k) * (g.kanone && !ring ? 0.75 : 1) * (f.tier ? 1.35 : 1), v = f.arc > 6.2 ? 1 : 0.94;
    const amp = z * (1.5 + 2.5 * k) * (bunt === undefined ? 1 : 0.55), ph = f.ph || 0;
    const wog = ring ? null : g.flamme ? function (i) { return amp * 1.5 * Math.sin(i * 2.3 + t * 26 + ph); } : g.blitz ? function (i) { return amp * 1.4 * (i % 2 ? 1 : -1) * Math.abs(Math.sin(i * 12.9 + (t * 22 | 0) * 7.7)); } : g.welle ? function (i, u) { return amp * 2 * Math.sin(u * 9 + t * 14); } : null;
    if (al > 0.01) {
      const ganz = f.arc > 6.2;
      c.lineCap = 'butt'; c.lineJoin = 'round'; c.strokeStyle = f.color;
      if (!ring) { c.globalAlpha = al * 0.13; c.lineWidth = 26 * dick; bogen(c, f, a, f.r - 13 * z, ganz ? 1 : v * 0.92, null, t); }   // Druckkörper hinter der Kante
      c.globalAlpha = al * 0.2; c.lineWidth = 15 * dick; bogen(c, f, a, f.r - 5 * z, v, null, t); c.lineCap = 'round';
      c.globalAlpha = al * 0.8; c.lineWidth = 6.5 * dick; bogen(c, f, a, f.r, v, wog, t);
      if (!ring) { c.globalAlpha = al * 0.42; c.lineWidth = 2.4 * dick; bogen(c, f, a, f.r - 11 * z, ganz ? 1 : v * 0.86, wog, t + 0.1); }
      if (!ring && !g.kanone) { c.globalAlpha = al * 0.24; c.lineWidth = 1.6 * dick; bogen(c, f, a, f.r - 21 * z, ganz ? 1 : v * 0.7, null, t); }
      c.strokeStyle = f.c2; c.globalAlpha = al * 0.95; c.lineWidth = 2.1 * dick; bogen(c, f, a, f.r + 0.8 * z, ganz ? 1 : 0.8, wog, t);
    }
    if (ring && !bunt) { c.globalAlpha = 1; return; }
    const s = f.arc / 2, r = f.r;
    const an = function (u, d) { const w = a + u * s; return [f.x + Math.cos(w) * d, f.y + Math.sin(w) * d, Math.cos(w), Math.sin(w)]; };
    if (g.laser && al > 0.01) {   // Lichtstrahlen, die der Front vorauseilen
      c.strokeStyle = '#ffffff'; c.globalAlpha = al * 0.55; c.lineWidth = 1.2 * z; c.beginPath();
      for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 4.5 - 1, p = an(u * 0.9, r + 2 * z), L = (7 + 9 * Math.abs(Math.sin(i * 3.1 + ph + t * 30))) * z; c.moveTo(p[0], p[1]); c.lineTo(p[0] + p[2] * L, p[1] + p[3] * L); }
      c.stroke();
    }
    if (g.eis && al > 0.01) {   // Eiskristalle auf der Kante
      c.fillStyle = '#dff8ff'; c.globalAlpha = al * 0.9; c.beginPath();
      const n = f.arc > 6.2 ? 12 : 9;
      for (let i = 0; i < n; i++) { const p = an(((i + 0.5) / n * 2 - 1) * 0.92, r - 1), h = (i % 2 ? 11 : 7) * z, b = 2.6 * z; c.moveTo(p[0] + p[2] * h, p[1] + p[3] * h); c.lineTo(p[0] - p[3] * b, p[1] + p[2] * b); c.lineTo(p[0] - p[2] * h * 0.4, p[1] - p[3] * h * 0.4); c.lineTo(p[0] + p[3] * b, p[1] - p[2] * b); c.closePath(); }
      c.fill();
    }
    if (g.blitz && al > 0.01) {   // Entladungen quer zur Front
      c.strokeStyle = '#efdcff'; c.globalAlpha = al * 0.85; c.lineWidth = 1.3 * z; c.beginPath();
      const j = t * 20 | 0;
      for (let i = 0; i < 5; i++) { const u = Math.sin(i * 2.4 + j * 1.7 + ph) * 0.9, p = an(u, r + 4 * z), q = an(u + 0.05, r - 9 * z), e = an(u - 0.04, r - 20 * z); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.lineTo(e[0], e[1]); }
      c.stroke();
    }
    if (g.flamme) {   // Glut auf dem Weg der Walze
      const nach = f.out ? Math.max(0, 1 - f.out / SP.STOSS.glut) : 1, n = 16;
      for (let q = 0; q < 2; q++) {
        c.fillStyle = q ? f.c3 : f.color; c.globalAlpha = k0 * nach * (q ? 0.75 : 0.55); c.beginPath();
        for (let i = q; i < n; i += 2) {
          const u = Math.sin(i * 7.3 + ph) * 0.9, d = r * (0.25 + 0.72 * Math.abs(Math.sin(i * 3.7 + ph * 2))), p = an(u, d), h = (4 + 5 * Math.abs(Math.sin(t * 11 + i))) * z * (0.5 + 0.5 * nach), b = 2.3 * z;
          c.moveTo(p[0], p[1] - h); c.lineTo(p[0] - b, p[1] + b); c.lineTo(p[0] + b, p[1] + b); c.closePath();
        }
        c.fill();
      }
    }
    if (f.symbol !== 1 && g.streu === undefined && !f.ring && al > 0.01) {   // Luft, die hinter der Kante mitgerissen wird
      c.strokeStyle = f.color; c.globalAlpha = al * 0.3; c.lineWidth = 1.2 * z; c.beginPath();
      for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 3.5 - 1, p = an(u * 0.75, Math.max(3, r - 26 * z)), L = Math.min(14 * z, r * 0.3); c.moveTo(p[0], p[1]); c.lineTo(p[0] - p[2] * L, p[1] - p[3] * L); }
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  gfx.drawFront = drawFront;
  gfx.drawFronts = function (c, S, t) {
    const l = S.fronts;
    if (!l.length) return;
    let n = 0;
    for (const f of l) if (f.on) n++;
    const k0 = Math.min(1, 1.6 * SP.GLANZ.gesamt / Math.max(1, n));   // viele Wellen teilen sich das Licht
    for (const f of l) if (f.on) drawFront(c, f, t, SP.game.sys.frontDir(f), Math.max(0.45, k0));
  };
  /* geblendete Gegner: drei flirrende Striche vor der Mündung */
  gfx.drawBlind = function (c, e, t) {
    const k = Math.min(1, (e.blind - t) * 3); if (k <= 0) return;
    c.strokeStyle = '#ffffff'; c.globalAlpha = 0.8 * k; c.lineWidth = 1.6; c.beginPath();
    for (let i = -1; i <= 1; i++) { const x = e.x + i * e.r * 0.55, y = e.y + e.r + 4 + 1.5 * Math.sin(t * 25 + i * 2); c.moveTo(x - 3, y - 3); c.lineTo(x + 3, y + 3); c.moveTo(x + 3, y - 3); c.lineTo(x - 3, y + 3); }
    c.stroke(); c.globalAlpha = 1;
  };
})();
