/* Vorgerenderte Kacheln und Sprites mit festem Zufallsstartwert: Rumpfplatten und Meteoriten. Sie entstehen einmal in
   unsichtbaren Leinwänden (TEX) und werden wiederverwendet. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, TAU = Math.PI * 2;

  const TEX = {};
  function texCanvas(w, h) { const t = document.createElement('canvas'); t.width = w; t.height = h; return t; }
  function seeded(seed) { let s = seed; return function () { s = s * 16807 % 2147483647; return s / 2147483647; }; }
  /* Rumpfplatten: versetzte Plattenreihen mit Fugen, Nieten und einem Warnstreifen */
  function hullPattern(c, color) {
    const key = (c.stift ? 'hullw' : 'hull') + color;
    if (TEX[key]) return TEX[key];
    const t = texCanvas(96, 96), x = t.getContext('2d'), rnd = seeded(41);
    x.fillStyle = '#090c16'; x.fillRect(0, 0, 96, 96);
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 24 : 0;
      for (let i = -1; i < 2; i++) {
        const px = off + i * 48, py = row * 24;
        x.globalAlpha = 0.02 + 0.07 * rnd(); x.fillStyle = color; x.fillRect(px, py, 48, 24);
        x.globalAlpha = 0.2; x.strokeStyle = color; x.lineWidth = 1; x.strokeRect(px + 0.5, py + 0.5, 48, 24);
        x.globalAlpha = 0.55; x.fillStyle = color;
        x.fillRect(px + 4, py + 4, 2, 2); x.fillRect(px + 42, py + 4, 2, 2); x.fillRect(px + 4, py + 18, 2, 2); x.fillRect(px + 42, py + 18, 2, 2);
      }
    }
    x.globalAlpha = 0.11; x.strokeStyle = color; x.lineWidth = 3;   // Warnstreifen in einer Plattenreihe
    for (let i = -24; i < 96; i += 12) { x.beginPath(); x.moveTo(i, 71); x.lineTo(i + 10, 49); x.stroke(); }
    const m = c.stift ? {} : c.createPattern(t, 'repeat'); m.bild = t;   // bild: Kachel für den Zeichenstift der WebGL-Schicht
    return (TEX[key] = m);
  }
  /* Meteorit: unregelmäßiger Körper mit Lichtkante, Schraffur und Kratern; zerstörbare glühen in Rissen */
  function rockSprite(solid, v) {
    const key = 'rock' + (solid ? 's' : 'd') + v;
    if (TEX[key]) return TEX[key];
    const R = 48, C = 56, t = texCanvas(C * 2, C * 2), x = t.getContext('2d'), rnd = seeded(7 + v * 131 + (solid ? 977 : 0));
    const n = 11, pts = [];
    for (let i = 0; i < n; i++) { const a = (i + rnd() * 0.5) / n * TAU, rr = R * (0.8 + 0.2 * rnd()); pts.push(C + Math.cos(a) * rr, C + Math.sin(a) * rr); }
    const path = function () { x.beginPath(); for (let i = 0; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.closePath(); };
    const g = x.createRadialGradient(C - 16, C - 18, 4, C, C, R);
    if (solid) { g.addColorStop(0, '#6a7890'); g.addColorStop(0.55, '#2a3242'); g.addColorStop(1, '#10141d'); }
    else { g.addColorStop(0, '#8f6648'); g.addColorStop(0.55, '#40291c'); g.addColorStop(1, '#1a100a'); }
    path(); x.fillStyle = g; x.fill();
    x.save(); x.clip();
    x.globalAlpha = 0.16; x.strokeStyle = '#000000'; x.lineWidth = 1.5;   // Schraffur
    for (let i = -C * 2; i < C * 2; i += 7) { x.beginPath(); x.moveTo(i, C * 2); x.lineTo(i + C * 2, 0); x.stroke(); }
    for (let i = 0; i < 6; i++) {   // Krater
      const a = rnd() * TAU, d = rnd() * R * 0.62, cx = C + Math.cos(a) * d, cy = C + Math.sin(a) * d, cr = 4 + rnd() * 8;
      x.globalAlpha = 0.45; x.fillStyle = '#000000'; x.beginPath(); x.arc(cx, cy, cr, 0, TAU); x.fill();
      x.globalAlpha = 0.4; x.strokeStyle = solid ? '#c8d6f0' : '#ffd0a0'; x.lineWidth = 1.5; x.beginPath(); x.arc(cx, cy, cr, 0.1, 1.9); x.stroke();
    }
    if (!solid) {   // glühende Risse
      x.globalAlpha = 0.85; x.strokeStyle = '#ff8a3d'; x.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        let a = rnd() * TAU, px = C + rnd() * 10 - 5, py = C + rnd() * 10 - 5;
        x.beginPath(); x.moveTo(px, py);
        for (let k = 0; k < 4; k++) { a += rnd() * 1.2 - 0.6; px += Math.cos(a) * 13; py += Math.sin(a) * 13; x.lineTo(px, py); }
        x.stroke();
      }
    }
    x.restore();
    path(); x.lineWidth = 2.5; x.lineJoin = 'round'; x.strokeStyle = solid ? '#aebcd6' : '#ffb27a'; x.stroke();
    return (TEX[key] = t);
  }

  gfx.TEX = TEX; gfx.hullPattern = hullPattern; gfx.rockSprite = rockSprite;
})();
