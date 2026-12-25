/* Gestalt des Spiegelbilds: das eigene Schiff als Spiegelglas, Farben umgekehrt, Bug nach unten; dazu Achse, Eiszapfen und Schimmer (Regeln: js/game/spiegelbild.js) */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, V = gfx.view, W = V.W, TAU = Math.PI * 2, B = SP.SPIEGEL, seen = {};
  gfx.welt.maler.spiegelbild = gfx.welt.maler.spiegelmeer;

  /* Gegenfarbe der Schiffsfarbe; fast graue Schiffe spiegeln sich in der Farbe der Gegner */
  function gegenfarbe(f) {
    const q = [1, 3, 5].map(function (i) { return parseInt(f.substr(i, 2), 16); }), hi = Math.max.apply(null, q), lo = Math.min.apply(null, q); if (!(hi - lo > 60)) return '#ff4d7a';
    return 'rgb(' + q.map(function (v) { return Math.round(40 + 215 * (hi - v) / (hi - lo)); }).join() + ')';
  }
  /* Einmal gerechnet: das eigene Schiff samt Lackierung, Zeichnung und Helligkeit wie im Original, nur in der Gegenfarbe; dazu eine helle Kante. echt = in den eigenen Farben */
  function glas(id, echt) {
    const F = gfx.schiffFarbe(id).c, k = 'sb-glas-' + id + F + (echt ? 'e' : '');
    if (!seen[k]) { seen[k] = 1; art.part(k, 46, 46, function (c) {
      const leer = function () { const n = document.createElement('canvas'); n.width = c.canvas.width; n.height = c.canvas.height; return n; }, a = leer(), b = leer(), x = a.getContext('2d'), y = b.getContext('2d'), s = c.canvas.width / 92;
      x.scale(s, s); x.translate(46, 46); gfx.drawShip(x, id, 0, 0, 1.45, 0, 0);
      y.drawImage(a, 0, 0); if (echt) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(b, 0, 0); c.restore(); return; }
      y.globalCompositeOperation = 'color'; y.fillStyle = gegenfarbe(F); y.fillRect(0, 0, b.width, b.height);
      y.globalCompositeOperation = 'destination-in'; y.drawImage(a, 0, 0);
      y.globalCompositeOperation = 'source-atop'; const g = y.createLinearGradient(0, 0, b.width, b.height); [[0, 0.1], [0.42, 0], [0.48, 0.22], [0.54, 0], [0.62, 0.12], [0.66, 0], [1, 0]].forEach(function (q) { g.addColorStop(q[0], 'rgba(255,255,255,' + q[1] + ')'); }); y.fillStyle = g; y.fillRect(0, 0, b.width, b.height);
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.shadowColor = '#e8fbff'; c.shadowBlur = 1.2 * s; c.drawImage(b, 0, 0); c.restore();
    }); }
    return k;
  }
  function schiff(c, k, e, t, fl, deckt, um) {
    const S = SP.game.S, a = c.globalAlpha; if (!S) return;
    fl *= 0.35; c.globalAlpha = 0.6 * a; c.fillStyle = '#04080f'; c.beginPath(); c.arc(0, 0, 30 * k, 0, TAU); c.fill();   // dunkler Grund: Die Zeichnung des Schiffs bleibt lesbar
    c.globalAlpha = a * deckt; if (um < 1) art.put(c, glas(S.shipId, true), 0, 0, 0, k, -k, fl);
    if (um > 0) { c.globalAlpha = a * deckt * um; art.put(c, glas(S.shipId), 0, 0, 0, k, -k, fl); }
    c.globalAlpha = a * (0.35 + 0.2 * Math.sin(t * 3)); c.strokeStyle = B.farbe; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, 33 * k, t * 0.7, t * 0.7 + 2); c.stroke(); c.beginPath(); c.arc(0, 0, 33 * k, t * 0.7 + Math.PI, t * 0.7 + 5.1); c.stroke(); c.globalAlpha = a;
  }
  art.enemy.spiegelflug = function (c, e, t, fl) { schiff(c, 0.72, e, t, fl, 0.9, 1); };
  art.boss.spiegelbild = function (c, e, t, fl) {
    const S = SP.game.S, starr = S && S.t < e.starr, q = e.kunst, a = c.globalAlpha;
    schiff(c, 1, e, starr ? 0 : t, fl, e.block && e.kunst ? 0.55 : 1, e.um === undefined ? 0 : e.um);
    if (e.phase > 1) { c.strokeStyle = '#ffffff'; c.globalAlpha = 0.7 * a; c.lineWidth = 1; c.beginPath(); c.moveTo(-16, -14); c.lineTo(-5, -4); c.lineTo(-9, 9); c.moveTo(-5, -4); c.lineTo(9, -10); c.stroke(); }
    if (starr) {   // im Eis gefangen
      c.globalAlpha = 0.4 * a; c.fillStyle = '#0b3346'; c.beginPath(); for (let i = 0; i < 8; i++) { const r = 36 + (i % 2) * 7, w = i / 8 * TAU; c.lineTo(Math.cos(w) * r, Math.sin(w) * r); } c.closePath(); c.fill();
      c.globalAlpha = 0.9 * a; c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.stroke();
    }
    if (q && !q.an) { const k = q.t / q.vor; c.globalAlpha = 0.5 + 0.5 * k; c.strokeStyle = S.ship.color; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 70 - 32 * k, 0, TAU); c.stroke(); }
    if (e.block && e.kunst) { c.globalAlpha = 0.8; c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 42, 0, TAU); c.stroke(); }
    c.globalAlpha = a;
  };
  const malen = gfx.drawEnemy;
  gfx.drawEnemy = function (c, e, t) {
    malen(c, e, t);
    if (e.mehr && e.boss && !e.nyx) { for (const m of e.mehr) { e.arm = m; gfx.drawArm(c, e, t); } e.arm = null; }
  };
  /* Die Achse zeigt, worum gespiegelt wird: ein feiner Lichtsaum im Eis */
  gfx.TER.achse = function (c, b, t) {
    const S = SP.game.S, s = S.sb; if (!s || !s.duell) return;
    c.strokeStyle = '#8ff0d0'; c.lineWidth = 1.2; c.globalAlpha = 0.22; c.setLineDash([3, 13]); c.lineDashOffset = -t * 14; c.beginPath(); c.moveTo(s.ax, 0); c.lineTo(s.ax, V.H); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  };
  function nadel(c, x, y, r, hoch) { c.beginPath(); c.moveTo(x - r, y - hoch); c.lineTo(x + r, y - hoch); c.lineTo(x + r * 0.45, y); c.lineTo(x, y + hoch); c.lineTo(x - r * 0.5, y - hoch * 0.1); c.closePath(); }
  gfx.TER.zapfen = function (c, b, t) {
    const S = SP.game.S, k = Math.min(1, b.t), x = 2 * S.sb.ax - b.x, y = V.H - V.bot - 40, puls = 0.5 + 0.5 * Math.sin(t * 5);
    art.glow(c, b.x, b.y, 34, '#8ff0ff', 0.45 + 0.2 * puls);
    c.globalAlpha = k; c.fillStyle = '#123848'; nadel(c, b.x, b.y, b.r, b.r * 2.1); c.fill(); c.strokeStyle = '#eafcff'; c.lineWidth = 2; c.stroke();
    c.globalAlpha = 0.7 * k; c.fillStyle = '#9fe8ff'; c.beginPath(); c.moveTo(b.x - b.r * 0.6, b.y - b.r * 1.8); c.lineTo(b.x, b.y - b.r * 1.8); c.lineTo(b.x, b.y + b.r * 1.5); c.closePath(); c.fill();
    /* Schimmer auf dem Eis: dort steht das Schiff, wenn das Bild den Zapfen trifft */
    c.globalAlpha = (0.16 + 0.16 * puls) * k; c.strokeStyle = '#8ff0ff'; c.lineWidth = 1.4; nadel(c, x, y, b.r, -b.r * 2.1); c.stroke(); c.beginPath(); c.ellipse(x, y + 34, 24, 6, 0, 0, TAU); c.stroke(); c.globalAlpha = 1;
  };
  gfx.spiegelGlas = function (c, id, x, y, k) { c.save(); c.translate(x, y); c.imageSmoothingEnabled = true; art.put(c, glas(id), 0, 0, 0, k, -k, 0); c.restore(); };
})();
