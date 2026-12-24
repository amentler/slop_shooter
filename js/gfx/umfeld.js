/* Gelände der Missionen 7 und 8 zeichnen: gfx.TER[art](c, b, t), Aufruf aus js/gfx/terrain.js; dazu die Positionslichter der
   Nachtseite. Regeln: js/game/umfeld.js. Alles aus Zwischenbildern (art.part) und dünnen Linien – keine Verläufe je Bild und
   keine Fläche über das ganze Feld. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, V = gfx.view, W = V.W, TAU = Math.PI * 2, D = gfx.TER, T = SP.TERRAIN;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const once = {};
  const part = function (key, hw, hh, paint) { if (!once[key]) { once[key] = 1; art.part(key, hw, hh, paint); } return key; };
  function word(c, txt, x, y, col, a) { c.globalAlpha = a; c.font = '700 13px system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = col; c.fillText(txt, x, y); }

  /* ---------- Spiegelplatte: dunkles Glas, helle Kanten auf beiden Seiten, ein Lichtstreif wandert darüber ---------- */
  function platte(w) {
    return part('sp-' + w, w / 2 + 14, 20, function (c) {
      const l = w / 2, h = T.spiegel.h / 2, p = [-l, -h + 3, -l + 5, -h, l - 5, -h, l, -h + 3, l, h - 3, l - 5, h, -l + 5, h, -l, h - 3];
      art.path(c, p); c.strokeStyle = '#7fe3ff'; c.globalAlpha = 0.22; c.lineWidth = 12; c.stroke(); c.globalAlpha = 1;
      const g = c.createLinearGradient(0, -h, 0, h); g.addColorStop(0, '#cdeffa'); g.addColorStop(0.28, '#3d6f86'); g.addColorStop(0.5, '#0f2836'); g.addColorStop(0.72, '#3d6f86'); g.addColorStop(1, '#cdeffa');
      c.fillStyle = g; c.fill(); c.strokeStyle = '#f2fcff'; c.lineWidth = 1.8; c.stroke();
      c.globalAlpha = 0.5; c.lineWidth = 1; c.beginPath(); for (let x = -l + 14; x < l - 8; x += 22) { c.moveTo(x, h - 2); c.lineTo(x + 7, -h + 2); } c.stroke(); c.globalAlpha = 1;
      for (let s = -1; s <= 1; s += 2) { c.fillStyle = '#16384a'; c.beginPath(); c.arc(s * l, 0, 7, 0, TAU); c.fill(); c.strokeStyle = '#bff0ff'; c.lineWidth = 1.5; c.stroke(); }
    });
  }
  D.spiegel = function (c, b, t) {
    art.put(c, platte(b.w), b.x, b.y, b.a, 1, 1, 0);
    const u = ((t * 0.55 + b.w * 0.01) % 1.6 - 0.3) * b.w - b.w / 2;
    if (Math.abs(u) < b.w / 2 - 6) { c.strokeStyle = '#ffffff'; c.globalAlpha = 0.8; c.lineWidth = 2.4; c.beginPath(); const cs = Math.cos(b.a), sn = Math.sin(b.a); c.moveTo(b.x + u * cs + 5 * sn, b.y + u * sn - 5 * cs); c.lineTo(b.x + (u + 7) * cs - 5 * sn, b.y + (u + 7) * sn + 5 * cs); c.stroke(); c.globalAlpha = 1; }
  };
  /* Spiegelgasse: Glanz auf den Wänden und die Bahn samt Knick, bevor ein Geschütz feuert (nach allen Wänden gezeichnet) */
  gfx.spiegelgasse = function (c, S, t) {
    for (const b of S.ter) if (b.kind === 'gang' && b.spiegel) {
      c.strokeStyle = '#f2fcff'; c.lineWidth = 1.6;
      for (let s = 0; s < 2; s++) for (let i = 1; i < b.st.length - 2; i++) {   // je Wandstück wandert ein kurzer Lichtstreif
        const k = (t * 0.45 + i * 0.37 + s * 0.5) % 1, X = function (q) { const f = b.st[i][s] + (b.st[i + 1][s] - b.st[i][s]) * q; return s ? W - f * W : f * W; }, Y = function (q) { return b.y - (i + q) * b.step; };
        if (Y(k) < -20 || Y(k) > V.H + 20) continue;
        c.globalAlpha = 0.9 * Math.sin(k * Math.PI); c.beginPath(); c.moveTo(X(k) + (s ? 3 : -3), Y(k)); c.lineTo(X(Math.min(1, k + 0.22)) + (s ? 3 : -3), Y(Math.min(1, k + 0.22))); c.stroke();
      }
    }
    for (const e of S.enemies) {
      if (e.type !== 'geschuetz' || e.arm || !e.host || !e.host.spiegel || e.fireT > T.spiegel.zeigen || e.y < 20 || e.y > V.H * 0.8 || S.p.dead) continue;
      const k = 1 - e.fireT / T.spiegel.zeigen, L = SP.game.sys.spiegelBahn(e.x + Math.cos(e.ang) * 34, e.y + Math.sin(e.ang) * 34, e.ang, 800);
      c.strokeStyle = k > 0.6 ? '#ffffff' : '#ff9a6a'; c.lineWidth = 1.4; c.globalAlpha = 0.35 + 0.5 * k; c.setLineDash([8, 7]); c.beginPath();
      for (let i = 0; i < L.length; i += 2) c.lineTo(L[i], L[i + 1]);
      c.stroke(); c.setLineDash([]);
    }
    c.globalAlpha = 1;
  };

  /* ---------- Sonnensturm ---------- */
  part('st-strahl', 12, 64, function (c) {   // Glutzunge, läuft senkrecht durch
    const g = c.createLinearGradient(0, -64, 0, 64); g.addColorStop(0, '#ff5a1e00'); g.addColorStop(0.55, '#ff7a2ecc'); g.addColorStop(0.85, '#ffd98a'); g.addColorStop(1, '#ffffff00');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, -64); c.quadraticCurveTo(12, 20, 5, 64); c.lineTo(-5, 64); c.quadraticCurveTo(-12, 20, 0, -64); c.fill();
  });
  part('st-schild', 64, 24, function (c) {
    const l = T.sturm.schild / 2, h = T.sturm.hoch / 2, p = art.mir([0, -h, l - 12, -h, l, 0, l - 8, h, 0, h]);
    art.body(c, p, '#8fa6c8', [[[0, -h, l - 12, -h, l, 0, 0, 0], 0.75], [[0, 0, l, 0, l - 8, h, 0, h], 0.3]], [[16, -h, 16, h], [32, -h, 32, h]], { lw: 1.8 });
    c.strokeStyle = '#ffd98a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-l + 12, -h); c.lineTo(l - 12, -h); c.stroke();
    art.dots(c, '#dff0ff', [[8, 5], [24, 5], [38, 4]], 1.3);
  });
  D.schild = function (c, b) { art.put(c, 'st-schild', b.x, b.y, 0, 1, 1, 0); };
  D.sturm = function (c, b, t) {
    const k = cap(b.t / b.warn, 0, 1), hot = b.t >= b.warn, H = V.H;
    for (const s of b.schild) {   // Schattenbahn: dunkel, mit klaren Rändern – hier ist es sicher
      const x = s.x - s.w / 2, y = s.y + s.h / 2;
      c.globalAlpha = 0.34 + 0.2 * k; c.fillStyle = '#04101f'; c.fillRect(x, y, s.w, H - y);
      c.strokeStyle = '#9fe0ff'; c.lineWidth = 1.6; c.globalAlpha = 0.45 + 0.4 * k; c.setLineDash(hot ? [] : [10, 8]); c.lineDashOffset = -t * 30;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, H); c.moveTo(x + s.w, y); c.lineTo(x + s.w, H); c.stroke(); c.setLineDash([]);
      if (!hot) for (let i = 0; i < 3; i++) {   // Winkel zeigen in die Bahn hinein
        const q = H * 0.62 + i * 16; c.globalAlpha = 0.25 + 0.5 * ((t * 2 + i / 3) % 1); c.beginPath(); c.moveTo(s.x - 9, q + 8); c.lineTo(s.x, q); c.lineTo(s.x + 9, q + 8); c.stroke();
      }
    }
    const n = 26, dicht = hot ? 1 : 0.18 + 0.32 * k * k;   // Glutzungen in allen Spalten außerhalb der Schatten
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * W / n; let frei = false;
      for (const s of b.schild) if (Math.abs(x - s.x) < s.w / 2 + 2) frei = true;
      if (frei) continue;
      const v = hot ? 900 : 260, l = H + 260;
      for (let j = 0; j < (hot ? 5 : 1); j++) { const y = ((t * v + i * 167 + j * l / 5) % l) - 130; c.globalAlpha = dicht * (0.55 + 0.45 * Math.sin(i * 2.1 + t * 5)); art.put(c, 'st-strahl', x, y, 0, hot ? 1.5 : 0.8, hot ? 2 : 1, 0); }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  };

  /* ---------- Nacht ---------- */
  D.nacht = function (c, b) { if (b.t < 4) word(c, 'KÜHLUNG +' + Math.round((b.kuehl - 1) * 100) + ' %', W / 2, V.H * 0.41, '#9fe0ff', Math.min(1, b.t, 4 - b.t)); };
  /* Ferne Gegner: nur ihre Lichter. Liefert true, wenn der Körper nicht gezeichnet werden soll. e.licht (0..1) blendet um, nur Anzeige. */
  gfx.nachtlicht = function (c, e, t) {
    const S = SP.game.S, p = S.p;
    if (e.boss || e.guard || S.nacht < 0.5) return false;
    const dx = e.x - p.x, dy = e.y - p.y, nah = dx * dx + dy * dy < T.nacht.blick * T.nacht.blick;
    e.licht = cap((e.licht === undefined ? (nah ? 1 : 0) : e.licht) + (nah ? 0.08 : -0.08), 0, 1);
    if (e.licht > 0.5 || (e.licht > 0.05 && (t * 24 | 0) % 2)) return false;   // beim Auftauchen flackert der Körper an
    const r = e.r * 0.8, k = 0.65 + 0.35 * Math.sin(t * 6 + e.x0);
    art.glow(c, e.x, e.y, 9, e.def.color, 0.95 * k + 0.05); art.glow(c, e.x - r, e.y, 5, '#ffffff', 0.75); art.glow(c, e.x + r, e.y, 5, '#ffffff', 0.75);
    if (e.arm && e.arm.k > 0) art.glow(c, e.x, e.y + r, 6 + 9 * e.arm.k, e.arm.w.color, 1);   // Ankündigungen bleiben sichtbar
    return !(e.type === 'stachel' && e.aimT);
  };

  /* ---------- Dämmerungsgrenze: heller Saum, links Funken, rechts Eisflocken ---------- */
  part('gr-saum', 26, 64, function (c) {
    const g = c.createLinearGradient(-26, 0, 26, 0); g.addColorStop(0, '#ff7a2e00'); g.addColorStop(0.35, '#ff9a4d66'); g.addColorStop(0.49, '#fff2d8dd'); g.addColorStop(0.52, '#ffffffdd'); g.addColorStop(0.66, '#6fb8ff66'); g.addColorStop(1, '#3d7dff00');
    c.fillStyle = g; c.fillRect(-26, -64, 52, 128);
  });
  D.grenze = function (c, b, t) {
    const H = V.H, a = b.k;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.3 * a; art.put(c, 'gr-saum', b.x, H / 2, 0, 1, H / 128, 0);
    for (let i = 0; i < 18; i++) {
      const y = i % 2 ? H - (t * (40 + i * 5) + i * 97) % H : (t * (30 + i * 4) + i * 83) % H, q = (i * 0.618 + 0.02 * Math.sin(t + i)) % 1;
      if (i % 2) { const x = q * (b.x - 12); c.globalAlpha = 0.75 * a; c.fillStyle = '#ff9a4d'; c.fillRect(x, y, 2.2, 6); }
      else { const x = b.x + 12 + q * (W - b.x - 12); c.globalAlpha = 0.7 * a; c.strokeStyle = '#bfe8ff'; c.lineWidth = 1.1; c.beginPath(); for (let j = 0; j < 3; j++) { const w = j * TAU / 6 + t * 0.7, r = 4; c.moveTo(x - Math.cos(w) * r, y - Math.sin(w) * r); c.lineTo(x + Math.cos(w) * r, y + Math.sin(w) * r); } c.stroke(); }
    }
    c.globalCompositeOperation = 'source-over';
    if (b.ziel) {   // hierhin wandert sie als Nächstes
      c.strokeStyle = '#ffffff'; c.globalAlpha = 0.45 + 0.35 * Math.sin(t * 9); c.lineWidth = 2; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(b.ziel.x, 0); c.lineTo(b.ziel.x, H); c.stroke(); c.setLineDash([]);
      const s = b.ziel.x < b.x ? -1 : 1; for (let y = H * 0.3; y < H; y += H * 0.22) { c.beginPath(); c.moveTo(b.ziel.x - s * 16, y - 7); c.lineTo(b.ziel.x - s * 8, y); c.lineTo(b.ziel.x - s * 16, y + 7); c.stroke(); }
    }
    if (b.t < 5) { const q = Math.min(1, b.t, 5 - b.t); word(c, 'KÜHLUNG −' + Math.round((1 - b.heiss) * 100) + ' %', b.x / 2, H * 0.44, '#ffb070', q); word(c, 'KÜHLUNG +' + Math.round((b.kuehl - 1) * 100) + ' %', (b.x + W) / 2, H * 0.44, '#9fd8ff', q); }
    c.globalAlpha = 1;
  };

  /* ---------- Randgeschütz (druck.js): schiebt sich vom Rand herein, sein Kern glüht bis zum Schuss auf ---------- */
  part('lauer', 24, 24, function (c) {
    c.fillStyle = '#3a1a28'; c.strokeStyle = '#ff7a92'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-18, -13); c.lineTo(4, -13); c.lineTo(12, -5); c.lineTo(20, -4); c.lineTo(20, 4); c.lineTo(12, 5); c.lineTo(4, 13); c.lineTo(-18, 13); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-8, -13); c.lineTo(-8, 13); c.moveTo(4, -5); c.lineTo(17, 0); c.lineTo(4, 5); c.stroke();
  });
  D.lauer = function (c, b, t) {
    const k = Math.min(1, b.t / SP.DRUCK.warn);
    if (!b.von) { c.save(); c.translate(b.x + b.s * 22 * (1 - b.k), b.y); c.rotate(b.a); art.put(c, 'lauer', 0, 0, 0, 1, 1, 0); c.restore(); }
    art.glow(c, b.x + Math.cos(b.a) * 12 * b.k, b.y + Math.sin(b.a) * 12 * b.k, 5 + 9 * k, '#ff5a78', b.k * (0.4 + 0.6 * k));
  };
  D.peilung = function () {};   // zeigt sich nur über seine Strahlen

  /* ---------- Glutfleck ---------- */
  part('glut', 36, 36, function (c) {
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 34); g.addColorStop(0, '#ffcf7a'); g.addColorStop(0.3, '#ff7a2ecc'); g.addColorStop(0.75, '#b8300eaa'); g.addColorStop(1, '#b8300e00');
    c.fillStyle = g; c.fillRect(-36, -36, 72, 72);
    c.strokeStyle = '#ffb060'; c.lineWidth = 1.8; c.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, r = 27 + 2.4 * Math.sin(i * 4.3); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke();
    c.strokeStyle = '#2a0a04'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.4; c.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); c.lineTo(Math.cos(a + 0.3) * 17, Math.sin(a + 0.3) * 17); c.lineTo(Math.cos(a) * 23, Math.sin(a) * 23); } c.stroke();
  });
  D.glut = function (c, b, t) {
    const Q = T.glut, k = Math.min(1, b.t / Q.warn), e = Math.min(1, (Q.life - b.t) / 0.4);
    c.globalAlpha = e * (0.75 + 0.2 * Math.sin(t * 8 + b.x)); art.put(c, 'glut', b.x, b.y, b.x, b.r / 28 * k, b.r / 28 * k, 0); c.globalAlpha = 1;
  };
})();
