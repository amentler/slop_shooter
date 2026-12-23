/* Zeichen-Grundlagen: Silhouetten von Schiffen, Gegnern und Bossen, Linienzüge, Schiff und Upgrade-Icon – nutzbar von
   Engine und Oberfläche, ohne Kenntnis von Missionszustand oder Seite. Als erste Grafikdatei legt sie den Namensraum
   SP.gfx und die Maße SP.gfx.view an. */
(function () {
  'use strict';
  const SP = window.SP, TAU = Math.PI * 2;
  /* Maße des Spielfelds: W/H logische Größe (H passt sich dem Seitenverhältnis an), scale = Leinwandpixel je Einheit,
     cssScale = CSS-Pixel je Einheit, bot = Höhe des Knopfstreifens unten in Spieleinheiten. gfx.resize hält sie aktuell. */
  const gfx = SP.gfx = { view: { W: 400, H: 700, scale: 1, cssScale: 1, bot: 28 } };

  /* ---------- Formen (Vektor-Silhouetten) ---------- */
  function sym(h) { // spiegelt eine rechte Hälfte (Start und Ende auf der Mittelachse)
    const out = h.slice();
    for (let i = h.length - 4; i >= 2; i -= 2) out.push(-h[i], h[i + 1]);
    return out;
  }
  function star(n, ro, ri) {
    const out = [];
    for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, r = i % 2 ? ri : ro; out.push(Math.cos(a) * r, Math.sin(a) * r); }
    return out;
  }
  const SHAPES = {
    vanguard: sym([0, -19, 5, -5, 16, 8, 7, 6, 4, 12, 0, 9]),
    aegis: sym([0, -15, 9, -10, 15, 1, 19, 12, 9, 9, 5, 14, 0, 11]),
    phantom: sym([0, -21, 4, -6, 12, 11, 3, 5, 0, 13]),
    corsair: sym([0, -18, 6, -9, 9, 2, 19, 3, 15, 12, 7, 8, 4, 14, 0, 10]),
    drone: sym([0, 14, 11, -9, 0, -4]),
    jaeger: sym([0, 15, 7, 2, 15, -10, 5, -6, 0, -12]),
    schuetze: sym([0, 16, 14, 8, 14, -8, 0, -16]),
    kamikaze: sym([0, 14, 5, 0, 11, -10, 0, -5]),
    panzer: sym([0, 22, 16, 16, 22, 0, 16, -16, 0, -22]),
    goliath: sym([0, 46, 30, 30, 62, 22, 70, -8, 44, -34, 18, -26, 0, -40]),
    hydra: sym([0, 40, 12, 14, 40, 26, 30, -6, 46, -30, 14, -18, 0, -34]),
    leviathan: sym([0, 56, 22, 40, 52, 44, 76, 10, 60, -30, 30, -22, 16, -48, 0, -36]),
    querlaeufer: sym([0, 13, 4, 2, 17, -4, 15, -9, 5, -5, 0, -9]),
    minenleger: sym([0, 12, 9, 15, 18, 4, 14, -12, 6, -8, 4, -16, 0, -13]),
    mine: star(6, 10, 5),
    bollwerk: sym([0, 17, 10, 12, 17, -2, 12, -15, 5, -10, 0, -14]),
    spalter: sym([0, 19, 5, 6, 15, 12, 18, -6, 8, -17, 3, -4, 0, -15]),
    scherbe: [0, 10, 7, -6, -2, -3, -7, -8],
    brutschiff: sym([0, 20, 10, 24, 26, 12, 30, -8, 18, -20, 8, -14, 0, -22]),
    stachel: sym([0, 20, 3, 4, 9, -8, 3, -6, 0, -14]),
    arachne: sym([0, 38, 14, 26, 34, 44, 44, 20, 66, 30, 58, -4, 72, -26, 40, -18, 22, -36, 0, -28]),
    matriarchin: sym([0, 50, 20, 44, 28, 26, 56, 34, 74, 4, 62, -26, 34, -40, 14, -30, 0, -44]),
    erebos: sym([0, 62, 14, 34, 40, 52, 50, 18, 82, 28, 70, -16, 46, -30, 34, -56, 12, -38, 0, -52])
  };
  function poly(c, pts, x, y, s, rot) {
    const cs = Math.cos(rot || 0), sn = Math.sin(rot || 0);
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) {
      const px = pts[i] * s, py = pts[i + 1] * s;
      const X = x + px * cs - py * sn, Y = y + px * sn + py * cs;
      if (i) c.lineTo(X, Y); else c.moveTo(X, Y);
    }
    c.closePath();
  }
  function neon(c, color, lw, fillA) {
    c.lineJoin = 'round';
    c.globalAlpha = fillA == null ? 0.18 : fillA;
    c.fillStyle = color; c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = color; c.lineWidth = lw || 2; c.stroke();
  }
  /* Zeichnet ein Spielerschiff – wird auch vom Hangar für die Vorschau genutzt. */
  gfx.drawShip = function (c, id, x, y, s, t, bank) {
    if (bank) { // leichte Schräglage beim Kurvenflug
      c.save(); c.translate(x, y); c.rotate(bank * 0.16); c.scale(1 - 0.2 * Math.abs(bank), 1);
      gfx.drawShip(c, id, 0, 0, s, t, 0); c.restore(); return;
    }
    const col = SP.SHIPS[id].color;
    const f = 0.7 + 0.3 * Math.sin((t || 0) * 40);
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = col; c.globalAlpha = 0.55;
    c.beginPath(); c.moveTo(x - 4 * s, y + 10 * s); c.lineTo(x, y + (16 + 10 * f) * s); c.lineTo(x + 4 * s, y + 10 * s); c.fill();
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    poly(c, SHAPES[id], x, y, s, 0); neon(c, col, 2 * Math.max(1, s * 0.8), 0.22);
    c.strokeStyle = '#ffffff'; c.globalAlpha = 0.85; c.lineWidth = 1.4 * Math.max(1, s * 0.7);
    c.beginPath(); c.moveTo(x, y - 9 * s); c.lineTo(x + 3 * s, y + 1 * s); c.lineTo(x - 3 * s, y + 1 * s); c.closePath(); c.stroke();
    c.globalAlpha = 1;
  };
  gfx.drawUpIcon = function (c, kind, s) {
    const col = SP.WUP[kind].color;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s, s);
    c.save(); c.scale(s / 64, s / 64); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 5;
    if (kind === 'rate') {   // drei Pfeilspitzen nach oben
      for (let i = 0; i < 3; i++) { const y = 20 + i * 13; c.globalAlpha = 1 - i * 0.25; c.beginPath(); c.moveTo(18, y + 10); c.lineTo(32, y - 4); c.lineTo(46, y + 10); c.stroke(); }
    } else {                 // Fadenkreuz mit Stern
      c.lineWidth = 3; c.beginPath(); c.arc(32, 32, 17, 0, TAU); c.stroke();
      c.beginPath(); c.moveTo(32, 8); c.lineTo(32, 20); c.moveTo(32, 44); c.lineTo(32, 56); c.moveTo(8, 32); c.lineTo(20, 32); c.moveTo(44, 32); c.lineTo(56, 32); c.stroke();
      c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, r = i % 2 ? 3.5 : 10; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } c.closePath(); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(32, 32, 2.5, 0, TAU); c.fill();
    }
    c.restore(); c.globalAlpha = 1;
  };
  /* Zeichnet ein Credit-Objekt des Flugs: k = Index in SP.COINS.kinds (kleine Münze, Münze, Goldmünze, Kristall, großer
     Kristall, Sternkern), ph = Phase der Drehung, s = Größenfaktor. Münzen drehen sich um die Hochachse, Kristalle
     wiegen sich, der Sternkern strahlt. Auch außerhalb des Flugs nutzbar (Abrechnung, Menüs). */
  gfx.drawCoin = function (c, x, y, k, ph, s) {
    const d = SP.COINS.kinds[k], r = d.r * (s || 1), col = d.color;
    if (k <= 2) {   // Münzen: Scheibe, von der Seite gesehen schmal
      const sq = Math.abs(Math.cos(ph)), w = Math.max(1.2, r * sq);
      c.beginPath(); c.ellipse(x, y, w, r, 0, 0, TAU); neon(c, col, k === 0 ? 1.2 : k === 1 ? 1.6 : 2, k === 0 ? 0.35 : 0.55);
      if (k === 2 && sq > 0.35) {   // Goldmünze: Prägering und Glanzpunkt
        c.strokeStyle = '#fff3c4'; c.lineWidth = 1; c.globalAlpha = 0.8;
        c.beginPath(); c.ellipse(x, y, w * 0.55, r * 0.55, 0, 0, TAU); c.stroke();
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x - w * 0.35, y - r * 0.4, 1.1, 0, TAU); c.fill();
        c.globalAlpha = 1;
      }
      return;
    }
    if (k === 5) {   // Sternkern: Strahlenkranz, achtzackiger Stern, weißer Kern
      const g = c.createRadialGradient(x, y, 0, x, y, r * 2.2);
      g.addColorStop(0, 'rgba(255,240,190,0.55)'); g.addColorStop(1, 'rgba(255,200,90,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.2, 0, TAU); c.fill();
      c.beginPath();
      for (let i = 0; i < 16; i++) { const a = ph * 0.3 + i * TAU / 16, q = i % 2 ? r * 0.42 : i % 4 ? r * 0.8 : r * 1.25; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
      c.closePath(); neon(c, '#ffd27a', 1.8, 0.45);
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, r * 0.3, 0, TAU); c.fill();
      return;
    }
    /* Kristalle: hohe Raute (k = 3) bzw. Sechseck-Prisma mit Schein (k = 4), mit Facettenlinien */
    const a = Math.sin(ph * 0.5) * 0.3, ca = Math.cos(a), sa = Math.sin(a), w = r * (k === 3 ? 0.62 : 0.7);
    const P = k === 3 ? [0, -r, w, 0, 0, r, -w, 0] : [0, -r, w, -r * 0.45, w, r * 0.45, 0, r, -w, r * 0.45, -w, -r * 0.45];
    const px = function (i) { return x + P[i] * ca - P[i + 1] * sa; }, py = function (i) { return y + P[i] * sa + P[i + 1] * ca; };
    if (k === 4) { c.globalAlpha = 0.22; c.fillStyle = col; c.beginPath(); c.arc(x, y, r * 1.5, 0, TAU); c.fill(); c.globalAlpha = 1; }
    c.beginPath(); for (let i = 0; i < P.length; i += 2) c.lineTo(px(i), py(i)); c.closePath(); neon(c, col, k === 3 ? 1.8 : 2.2, 0.4);
    c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.globalAlpha = 0.7; c.beginPath();
    if (k === 3) { c.moveTo(px(0), py(0)); c.lineTo(px(4), py(4)); c.moveTo(px(6), py(6)); c.lineTo(px(2), py(2)); }
    else { c.moveTo(px(0), py(0)); c.lineTo(px(6), py(6)); c.moveTo(px(10), py(10)); c.lineTo(x, y - r * 0.1); c.lineTo(px(2), py(2)); c.moveTo(x, y - r * 0.1); c.lineTo(px(6), py(6)); }
    c.stroke(); c.globalAlpha = 1;
  };

  gfx.SHAPES = SHAPES; gfx.poly = poly; gfx.neon = neon;

  /* Verweise unter den bisherigen Namen für die Oberfläche (entfallen mit R4) */
  SP.drawShip = gfx.drawShip; SP.drawUpIcon = gfx.drawUpIcon;
})();
