/* Eis, Elektro, Feuer und Licht als vorgerenderte Bildchen: Stoffe am eigenen Schiff, Zustände der Gegner, Lichtbögen.
   Jedes Bild entsteht einmal; im Flug wird nur noch kopiert (wenige drawImage je Bild, keine Teilchen). */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, TAU = Math.PI * 2, TEX = gfx.TEX;
  function canvas(key, w, h, draw) {
    if (!TEX[key]) { const t = document.createElement('canvas'); t.width = w; t.height = h; const x = t.getContext('2d'); x.lineCap = x.lineJoin = 'round'; draw(x); TEX[key] = t; }
    return TEX[key];
  }
  /* zwei Lagen Strich: breiter Hof, heller Kern */
  function twice(x, col, w, path) {
    x.strokeStyle = col; x.globalAlpha = 0.4; x.lineWidth = w * 3; x.beginPath(); path(); x.stroke();
    x.strokeStyle = '#ffffff'; x.globalAlpha = 0.95; x.lineWidth = w; x.beginPath(); path(); x.stroke();
  }
  const ZIG = [[0, 0, 5, -4, 9, 3, 15, -2, 20, 5], [0, 0, 4, 4, 10, -3, 14, 4, 20, -1], [0, 0, 6, 3, 9, -4, 16, 1, 20, -5]];
  /* Funkenkranz (3 Bilder) */
  function spark(i) {
    return canvas('elBlitz' + i, 96, 96, function (x) {
      x.translate(48, 48);
      for (let k = 0; k < 4; k++) { const z = ZIG[(i + k) % 3], a = k * TAU / 4 + i * 0.7; x.save(); x.rotate(a); x.translate(20, 0); x.rotate(1.1); twice(x, '#b98aff', 1.4, function () { x.moveTo(z[0], z[1]); for (let j = 2; j < 10; j += 2) x.lineTo(z[j], z[j + 1]); }); x.restore(); }
    });
  }
  /* Eiskristalle: Kranz aus Zacken um eine freie Mitte */
  function ice() {
    return canvas('elEis', 96, 96, function (x) {
      x.translate(48, 48);
      for (let k = 0; k < 9; k++) {
        const a = k * TAU / 9 + 0.2, r = 27 + (k % 3) * 2, L = 44 - (k % 2) * 7, w = 0.17;
        x.beginPath(); x.moveTo(Math.cos(a - w) * r, Math.sin(a - w) * r); x.lineTo(Math.cos(a) * L, Math.sin(a) * L); x.lineTo(Math.cos(a + w) * r, Math.sin(a + w) * r); x.lineTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6)); x.closePath();
        x.globalAlpha = 0.45; x.fillStyle = '#8fdcff'; x.fill(); x.globalAlpha = 0.9; x.strokeStyle = '#e8fbff'; x.lineWidth = 1.2; x.stroke();
      }
      x.globalAlpha = 0.35; x.strokeStyle = '#a8f0ff'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 27, 0, TAU); x.stroke();
    });
  }
  /* Eisblock über einem gefrorenen Gegner */
  function block() {
    return canvas('elBlock', 96, 96, function (x) {
      x.translate(48, 48); x.beginPath();
      for (let k = 0; k < 7; k++) { const a = k * TAU / 7 + 0.3, r = k % 2 ? 44 : 37; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      x.closePath(); x.globalAlpha = 0.42; x.fillStyle = '#6cc8ff'; x.fill(); x.globalAlpha = 0.95; x.strokeStyle = '#e8fbff'; x.lineWidth = 2.5; x.stroke();
      x.globalAlpha = 0.6; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-26, -20); x.lineTo(-4, -4); x.lineTo(-10, 26); x.moveTo(-4, -4); x.lineTo(24, -14); x.stroke();
    });
  }
  /* Flammenzungen, Spitze oben */
  function flame() {
    return canvas('elFeuer', 40, 56, function (x) {
      [['#ff3d1a', 17, 50, 0.55], ['#ff8a1a', 12, 38, 0.75], ['#ffe9a0', 6, 22, 0.95]].forEach(function (f) {
        x.globalAlpha = f[3]; x.fillStyle = f[0]; x.beginPath(); x.moveTo(20, 54 - f[2]);
        x.bezierCurveTo(20 + f[1] * 0.4, 54 - f[2] * 0.6, 20 + f[1] * 1.2, 54 - f[2] * 0.3, 20, 54); x.bezierCurveTo(20 - f[1] * 1.2, 54 - f[2] * 0.3, 20 - f[1] * 0.4, 54 - f[2] * 0.6, 20, 54 - f[2]); x.fill();
      });
    });
  }
  function bolt() {
    return canvas('elBogen', 128, 32, function (x) {
      const p = [0, 16, 14, 8, 26, 21, 42, 10, 55, 24, 70, 9, 86, 20, 100, 8, 114, 22, 128, 16];
      twice(x, '#a86aff', 2.4, function () { x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); });
    });
  }
  /* Dieselben Formen als Linien für den Stift der Leuchtschicht (er kann keine Bilder): [Linienzüge], Maß 1 = Kantenlänge.
     Ohne die Schicht kommen die Bildchen. */
  function drehen(z, w, dx) { const o = [], cs = Math.cos(w), sn = Math.sin(w); for (let j = 0; j < z.length; j += 2) { const u = z[j] + dx, v = z[j + 1]; o.push((u * cs - v * sn) / 96, (u * sn + v * cs) / 96); } return o; }
  const FUNKEN = [0, 1, 2].map(function (i) { return [0, 1, 2, 3].map(function (k) { return drehen(drehen(ZIG[(i + k) % 3], 1.1, 0).map(function (v) { return v * 96; }), k * TAU / 4 + i * 0.7, 20); }); });
  const ZACKEN = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (k) { const r = 27 + (k % 3) * 2, L = 44 - (k % 2) * 7; return drehen([r, -r * 0.17, L, 0, r, r * 0.17], k * TAU / 9 + 0.2, 0); });
  const BOGEN = [0, 0, 0.11, -0.25, 0.2, 0.16, 0.33, -0.19, 0.43, 0.25, 0.55, -0.22, 0.67, 0.13, 0.78, -0.25, 0.89, 0.19, 1, 0];
  function zug(c, z, x, y, ux, uy, vx, vy) { c.moveTo(x + z[0] * ux + z[1] * vx, y + z[0] * uy + z[1] * vy); for (let j = 2; j < z.length; j += 2) c.lineTo(x + z[j] * ux + z[j + 1] * vx, y + z[j] * uy + z[j + 1] * vy); }
  function lagen(c, l, x, y, s, a, col, al, b) {
    const ux = Math.cos(a) * s, uy = Math.sin(a) * s;
    c.beginPath(); for (const z of l) zug(c, z, x, y, ux, uy, -uy, ux);
    c.strokeStyle = col; c.globalAlpha = al * 0.4; c.lineWidth = b * 3; c.stroke(); c.strokeStyle = '#ffffff'; c.globalAlpha = al * 0.95; c.lineWidth = b; c.stroke();
  }
  function funke(c, i, x, y, s, a, al) { if (c.stift) lagen(c, FUNKEN[i], x, y, s, a, '#b98aff', al, Math.max(0.6, s * 0.015)); else { c.globalAlpha = al; turned(c, spark(i), x, y, s, a); } }
  function kranz(c, x, y, s, a, al) { if (c.stift) lagen(c, ZACKEN, x, y, s, a, '#8fdcff', al, Math.max(0.5, s * 0.013)); else { c.globalAlpha = al; turned(c, ice(), x, y, s, a); } }
  const put = function (c, img, x, y, s) { c.drawImage(img, x - s / 2, y - s / 2, s, s); };
  function turned(c, img, x, y, s, a) { c.save(); c.translate(x, y); c.rotate(a); c.drawImage(img, -s / 2, -s / 2, s, s); c.restore(); }
  const FL = [[-13, 10, 0], [13, 10, 2], [-7, -6, 4], [7, -6, 1], [0, 14, 3]];

  /* Stoff el um (x, y), Größe k (1 = Schiff): am eigenen Schiff und als Icon. Erwartet additives Zeichnen. */
  function element(c, el, x, y, k, t) {
    if (el === 'flamme') { const f = flame(); c.globalAlpha = 0.6; for (const q of FL) { const h = (22 + 7 * Math.sin(t * 13 + q[2] * 2)) * k; c.drawImage(f, x + q[0] * k - 7 * k, y + q[1] * k - h, 14 * k, h); } }
    else if (el === 'eis') { c.globalAlpha = 0.6 + 0.1 * Math.sin(t * 2); put(c, ice(), x, y, 62 * k); }
    else if (el === 'blitz') { const i = t * 11 | 0; if (i % 4 !== 3) { c.globalAlpha = 0.9; turned(c, spark(i % 3), x, y, 66 * k, i * 2.4); } }
    else if (el === 'licht') { SP.fx.glow(c, x, y, (34 + 3 * Math.sin(t * 3)) * k, '#fff6c0', 0.35); SP.fx.glow(c, x, y, 14 * k, '#ffffff', 0.3); }
    c.globalAlpha = 1;
  }
  const RAW = ['flamme', 'eis', 'blitz', 'licht'];
  /* Rohe Stoffe am eigenen Schiff: vor dem Schiff aufrufen, damit sie dahinter liegen. S.wuchs = Größe des Schiffs gegenüber dem Flug (Schießstand) */
  gfx.drawStoffe = function (c, S, t) {
    const p = S.p;
    if (p.dead || p.overheat || p.aus > 0) return;
    c.globalCompositeOperation = 'lighter';
    for (const el of RAW) if (S.weapons.some(function (w) { return w.on && w.form === 'aura' && w.id === el; })) element(c, el, p.x, p.y, (S.wuchs || 1) * SP.SIZE.ship, t);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  };
  gfx.drawElements = function (c, S, t) {   // Zustände der Gegner und Lichtbögen
    const licht = gfx.leucht.stift(c);
    for (const e of S.enemies) if (e.blind > S.t && !e.dead) gfx.drawBlind(licht, e, S.t);
    for (const e of S.enemies) {
      if (e.dead || !(e.coldT > 0 || e.haltT > 0) || e.y < -e.r) continue;
      const s = Math.min(110, e.r * 2.9);
      if (e.haltT > 0 && e.haltBy === 'eis') { c.globalAlpha = 0.85; put(c, block(), e.x, e.y, s); }
      else if (e.haltT > 0) funke(licht, (t * 16 | 0) % 3, e.x, e.y, s, (t * 16 | 0) * 1.7, 0.9);
      else { c.globalAlpha = 0.4; put(c, ice(), e.x, e.y, s); }
    }
    if (S.funken) for (const a of S.funken) {
      const k = 1 - (S.t - a.t) / 0.18;
      if (k <= 0 || k > 1.001) continue;   // vorbei oder noch nicht dran
      const dx = a.x2 - a.x1, dy = a.y2 - a.y1;
      if (licht.stift) {
        const l = Math.sqrt(dx * dx + dy * dy) || 1, q = (t * 40 | 0) % 2 ? 18 : -18;
        licht.beginPath(); zug(licht, BOGEN, a.x1, a.y1, dx, dy, -dy / l * q, dx / l * q);
        licht.strokeStyle = '#a86aff'; licht.globalAlpha = 0.5 * k; licht.lineWidth = 5; licht.stroke(); licht.strokeStyle = '#ffffff'; licht.globalAlpha = k; licht.lineWidth = 1.6; licht.stroke();
        continue;
      }
      c.save(); c.translate(a.x1, a.y1); c.rotate(Math.atan2(dy, dx)); c.globalAlpha = k; c.drawImage(bolt(), 0, -9, Math.sqrt(dx * dx + dy * dy), (t * 40 | 0) % 2 ? 18 : -18 + 36); c.restore();
    }
    c.globalAlpha = 1;
  };
  /* Zeichen des Stoffs an einem Geschoss */
  gfx.shotElement = function (c, b, t) {
    const g = b.tg;
    if (g.eis) kranz(c, b.x, b.y, b.r * 5, t * 2 + (b.ph || 0), 0.9);
    if (g.blitz) funke(c, (t * 18 + (b.ph || 0) | 0) % 3, b.x, b.y, b.r * 5.5, (t * 18 | 0) * 1.9, 0.9);
    c.globalAlpha = 1;
  };
  gfx.element = element;
})();
