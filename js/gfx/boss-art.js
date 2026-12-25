/* Gestalt der sechs Bosse. Jeder hat eine eigene Bauart, eigene Farbwelt und bewegliche Teile; Schäden erscheinen mit den
   Phasen (e.phase). Die Teile sind Zwischenbilder (gfx.art.part); art.boss[typ](c, e, t, fl) setzt sie um den Ursprung.
   Die Stellung der Teile (Türme, Köpfe, Glieder, Beine, Blätter, Ringe) kommt aus der Simulation (js/game/bosses.js):
   gezeichnet wird genau das, was getroffen werden kann. Dünne dunkle Teile (Beine, Halsstacheln, Wurzeln) sind Schmuck. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, TAU = Math.PI * 2;
  const mir = art.mir, body = art.body, lamp = art.lamp, dots = art.dots, stripes = art.stripes, mix = art.mix, tone = art.tone, path = art.path, glow = art.glow;
  const B = art.boss = {}, col = function (id) { return SP.BOSSES[id].color; };

  /* Einschlagloch: dunkler Fleck mit glühendem Rand und flackernder Glut */
  function wound(c, x, y, r, t) {
    c.save(); c.translate(x, y); c.fillStyle = '#05060c'; c.beginPath();
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9, q = r * (0.72 + 0.32 * Math.sin(i * 2.7 + x)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.8); }
    c.closePath(); c.fill(); c.strokeStyle = '#ff8a3d'; c.lineWidth = 1.1; c.globalAlpha = 0.6 + 0.35 * Math.sin(t * 9 + x); c.stroke(); c.globalAlpha = 1; c.restore();
    glow(c, x, y, r * 0.8, '#ff6a1e', 0.55 + 0.3 * Math.sin(t * 13 + y));
  }
  function crack(c, p, t) {   // glühender Riss
    c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.strokeStyle = '#04050a'; c.lineWidth = 4; c.stroke(); c.strokeStyle = '#ffb060'; c.lineWidth = 1.3; c.globalAlpha = 0.65 + 0.3 * Math.sin(t * 11 + p[0]); c.stroke(); c.globalAlpha = 1;
  }

  /* ====================== GOLIATH – der breite Kreuzer: Rumpfbalken, zwei schwere Doppeltürme, Stückpforten ====================== */
  const GO = col('goliath');
  art.plume('fl-goliath', GO);
  art.part('gol-rumpf', 112, 52, function (c) {
    const p = mir([0, 38, 15, 36, 21, 27, 56, 29, 64, 36, 92, 29, 106, 12, 106, -10, 94, -24, 66, -26, 58, -36, 26, -37, 19, -46, 0, -46]);
    body(c, p, GO, [
      [[0, 38, 15, 36, 21, 27, 56, 29, 64, 36, 92, 29, 106, 12, 60, 14, 22, 14, 0, 18], 0.44], [[22, 14, 60, 14, 106, 12, 106, -10, 60, -8, 22, -8], 0.2],
      [[22, -8, 60, -8, 106, -10, 94, -24, 66, -26, 58, -36, 26, -37], 0.3], [[0, 18, 22, 14, 22, -8, 14, -30, 0, -32], 0.34], [[0, -32, 14, -30, 19, -46, 0, -46], 0.5], [[64, 36, 92, 29, 106, 12, 78, 13], 0.56]],
    [[22, 14, 22, -8], [40, 14, 40, 29], [60, 14, 60, 32], [78, 13, 82, 32], [40, -8, 40, -36], [84, -10, 80, -25], [22, 14, 106, 12], [22, -8, 106, -10]], { lw: 2.3, seam: 1 });
    c.save(); c.globalAlpha = 0.5; stripes(c, [24, -4, 42, -4, 42, 10, 24, 10], '#ffcf5a', 7, 2.4); stripes(c, [-24, -4, -42, -4, -42, 10, -24, 10], '#ffcf5a', 7, 2.4); c.restore();
    dots(c, '#ffd9b8', [[28, -31], [50, -31], [70, -21], [90, -19], [98, -6], [98, 8], [27, 19], [51, 19]], 1);
    for (let i = 0; i < 5; i++) for (let s = -1; s <= 1; s += 2) { c.fillStyle = '#0a0603'; c.fillRect(s * (29 + i * 14) - 4, 20 - (i > 2 ? 1 : 0), 8, 5); }   // Stückpforten
    body(c, mir([0, 16, 7, 12, 10, 0, 7, -24, 0, -28]), '#ffb27a', [[[0, 16, 7, 12, 10, 0, 0, 0], 0.32], [[0, 0, 10, 0, 7, -24, 0, -28], 0.18]], [[0, -10, 8, -10]], { lw: 1.4 });   // Brücke
    c.fillStyle = '#fff1d6'; c.fillRect(-5, -8, 10, 2.4); c.fillRect(-4, -14, 8, 1.6);
  });
  art.part('gol-platte', 26, 30, function (c) {   // rechte Bugpanzerung (Phase 2: links abgesprengt)
    body(c, [-18, 14, -14, -14, 4, -20, 18, -10, 20, 8, 8, 22, -10, 26], GO, [[[-18, 14, -14, -14, 4, -20, 2, 2], 0.62], [[4, -20, 18, -10, 20, 8, 2, 2], 0.48], [[20, 8, 8, 22, -10, 26, -18, 14, 2, 2], 0.34]], [[2, 2, 4, -20], [2, 2, 20, 8], [2, 2, -18, 14]], { mirror: false, lw: 1.8 });
    c.fillStyle = '#ffe6cf'; [[-12, -9], [3, -15], [14, -7], [15, 6], [6, 17], [-8, 20], [-13, 12]].forEach(function (d) { c.beginPath(); c.arc(d[0], d[1], 1.1, 0, TAU); c.fill(); });
  });
  art.part('gol-sockel', 26, 26, function (c) {
    c.fillStyle = tone(GO, 0.12); c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fill(); c.strokeStyle = mix(GO, '#ffffff', 0.1); c.lineWidth = 1.8; c.stroke();
    c.lineWidth = 0.8; c.strokeStyle = tone(GO, 0.5); c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.stroke(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.beginPath(); c.moveTo(Math.cos(a) * 18, Math.sin(a) * 18); c.lineTo(Math.cos(a) * 22, Math.sin(a) * 22); c.stroke(); }
  });
  art.part('gol-turm', 20, 44, function (c) {   // Doppelrohr nach unten
    for (let s = -1; s <= 1; s += 2) {
      c.fillStyle = tone(GO, 0.24); c.strokeStyle = mix(GO, '#ffffff', 0.25); c.lineWidth = 1.3; c.fillRect(s * 6.5 - 3, 8, 6, 28); c.strokeRect(s * 6.5 - 3, 8, 6, 28);
      c.fillStyle = tone(GO, 0.6); c.fillRect(s * 6.5 - 4.4, 31, 8.8, 6); c.strokeRect(s * 6.5 - 4.4, 31, 8.8, 6);
    }
    body(c, mir([0, 15, 10, 12, 16, 2, 13, -12, 6, -17, 0, -17]), GO, [[[0, 15, 10, 12, 16, 2, 0, 0], 0.66], [[0, 0, 16, 2, 13, -12, 6, -17, 0, -17], 0.38]], [[0, 0, 16, 2], [0, 0, 6, -17]], { lw: 1.8 });
    lamp(c, 0, -3, 5, '#ffb03d');
  });
  B.goliath = function (c, e, t, fl) {
    const T = e.tur || [{ a: Math.PI / 2, chg: 0 }, { a: Math.PI / 2, chg: 0 }], ph = e.phase || 1;
    [-44, -28, 28, 44].forEach(function (x, i) { if (ph < 3 || i !== 3) art.flame(c, 'goliath', x, -36, 1.5, 1.7, t); });
    art.put(c, 'gol-rumpf', 0, 0, 0, 1, 1, fl);
    if (ph < 2) art.put(c, 'gol-platte', -86, 5, 0, -1, 1, fl); else { wound(c, -90, 6, 13, t); wound(c, -78, 20, 7, t); crack(c, [-104, -2, -92, -12, -80, -10, -72, -20], t); }
    if (ph < 3) art.put(c, 'gol-platte', 86, 5, 0, 1, 1, fl); else { wound(c, 92, 2, 12, t); crack(c, [20, 34, 28, 18, 24, 4, 36, -10, 34, -30], t); crack(c, [-30, 26, -40, 10, -34, -4], t); }
    const P = e.ports || 0;
    if (P > 0 && e.bahnen) {   // Mission 1: Lichtbahnen unter den geladenen Pforten, die Lücke bleibt auch darunter dunkel
      c.save(); c.fillStyle = P > 0.85 ? '#fff0d0' : '#ffb03d'; c.globalAlpha = 0.08 + 0.16 * P;
      for (let i = 0; i < 12; i++) {   // 10 und 11 = die beiden Geschosse in der Mitte
        if (e.gap !== undefined && (i < 10 ? i === e.gap || i === e.gap + 1 : e.gap === 4)) continue;
        const k = i < 5 ? i - 5 : i - 4, x = i > 9 ? (i > 10 ? 11 : -11) : (k < 0 ? -1 : 1) * (29 + (Math.abs(k) - 1) * 14), l = 60 + 420 * P;
        c.beginPath(); c.moveTo(x - 3.5, 30); c.lineTo(x + 3.5, 30); c.lineTo(x + x * 0.0022 * l + 5, 30 + l); c.lineTo(x + x * 0.0022 * l - 5, 30 + l); c.fill();
      }
      c.restore();
    }
    if (P > 0) for (let i = 0; i < 10; i++) {   // geladene Pforten leuchten von außen nach innen auf, die Lücke bleibt dunkel
      const k = i < 5 ? i - 5 : i - 4, x = (k < 0 ? -1 : 1) * (29 + (Math.abs(k) - 1) * 14);
      if (e.gap !== undefined && (i === e.gap || i === e.gap + 1)) continue;
      if (P * 5.5 > 5 - Math.abs(k)) glow(c, x, 24, 5 + 5 * P, P > 0.85 ? '#ffffff' : '#ffb03d', 0.95);
    }
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, q = T[i];
      art.put(c, 'gol-sockel', s * 58, 2, 0, 1, 1, fl);
      if (q.dead) { wound(c, s * 58, 2, 15, t); continue; }
      const back = -5 * (q.kick || 0);
      c.save(); c.translate(s * 58, 2); c.rotate(q.a - Math.PI / 2); art.put(c, 'gol-turm', 0, back, 0, 1, 1, fl);
      if (q.chg > 0) for (let z = -1; z <= 1; z += 2) glow(c, z * 6.5, 37 + back, 3 + 8 * q.chg, q.chg > 0.8 ? '#ffffff' : e.arms ? e.arms[0].w.color : GO, 0.95);
      c.restore();
    }
    glow(c, 0, 32, 6 + 13 * (e.main || 0), e.main > 0.8 ? '#ffffff' : '#9fd0ff', 0.9);
  };

  /* ====================== HYDRA – drei Schlangenhälse an einem gedrungenen Panzerleib ====================== */
  const HY = col('hydra');
  art.plume('fl-hydra', HY);
  art.part('hyd-leib', 46, 42, function (c) {
    body(c, mir([0, 26, 12, 30, 26, 22, 36, 6, 44, -10, 32, -14, 38, -32, 20, -24, 10, -38, 0, -28]), HY, [
      [[0, 26, 12, 30, 26, 22, 14, 6, 0, 8], 0.56], [[26, 22, 36, 6, 44, -10, 32, -14, 14, 6], 0.38], [[32, -14, 38, -32, 20, -24, 16, -10], 0.28], [[20, -24, 10, -38, 0, -28, 0, 8, 14, 6, 16, -10], 0.22]],
    [[14, 6, 26, 22], [14, 6, 32, -14], [14, 6, 0, 8], [16, -10, 20, -24], [16, -10, 0, -8]], { lw: 2.1 });
    c.strokeStyle = mix(HY, '#ffffff', 0.2); c.lineWidth = 0.8; c.globalAlpha = 0.5;   // Schuppen
    for (let y = -20; y < 22; y += 7) for (let x = -24; x <= 24; x += 9) { const X = x + (y / 7 & 1 ? 4.5 : 0); if (Math.abs(X) < 30 - Math.abs(y) * 0.45) { c.beginPath(); c.arc(X, y, 4, 0.2, 2.9); c.stroke(); } }
    c.globalAlpha = 1; lamp(c, 0, 2, 11, '#eaff6a');
  });
  art.part('hyd-hals', 17, 14, function (c) {   // Halswirbel mit Seitendornen (Dornen sind Schmuck)
    c.strokeStyle = tone(HY, 0.42); c.lineWidth = 2; c.beginPath(); c.moveTo(8, 2); c.lineTo(16, -8); c.moveTo(-8, 2); c.lineTo(-16, -8); c.stroke();
    body(c, mir([0, 11, 8, 8, 11, 0, 7, -9, 0, -11]), HY, [[[0, 11, 8, 8, 11, 0, 0, 1], 0.6], [[0, 1, 11, 0, 7, -9, 0, -11], 0.32]], [[0, 1, 11, 0]], { lw: 1.5 });
  });
  art.part('hyd-kopf', 22, 26, function (c) {   // Schädel, Maul unten
    body(c, mir([0, 12, 6, 13, 12, 6, 16, -6, 20, -20, 10, -15, 5, -22, 0, -18]), HY, [[[0, 12, 6, 13, 12, 6, 7, -4, 0, -2], 0.72], [[12, 6, 16, -6, 20, -20, 10, -15, 7, -4], 0.46], [[0, -2, 7, -4, 10, -15, 5, -22, 0, -18], 0.34]], [[7, -4, 12, 6], [7, -4, 10, -15]], { lw: 1.9 });
    for (let s = -1; s <= 1; s += 2) { c.fillStyle = '#0a1400'; path(c, [s * 4, -1, s * 11, -5, s * 9, 2]); c.fill(); c.fillStyle = '#f4ff5a'; path(c, [s * 5.2, -0.6, s * 9.6, -3.4, s * 8.2, 1]); c.fill(); }
  });
  art.part('hyd-kiefer', 11, 19, function (c) {   // rechte Kieferzange, Gelenk oben
    body(c, [-3, -10, 5, -8, 8, 2, 4, 13, -1, 17, 0, 8, -3, 2], HY, [[[-3, -10, 5, -8, 8, 2, 0, 2], 0.56], [[8, 2, 4, 13, -1, 17, 0, 8], 0.36]], null, { mirror: false, lw: 1.5 });
    c.fillStyle = '#ffffff'; [[0.4, 3], [0.6, 7.6], [0, 12]].forEach(function (d) { path(c, [d[0], d[1] - 1.6, d[0] - 4, d[1] + 0.8, d[0], d[1] + 1.8]); c.fill(); });
  });
  B.hydra = function (c, e, t, fl) {
    const H = e.heads || [];
    for (let s = -1; s <= 1; s += 2) art.flame(c, 'hydra', s * 14, -26, 1.2, 1.3, t);
    [0, 2, 1].forEach(function (i) {
      const h = H[i]; if (!h) return;
      const n = h.dead ? 3 : 8, bx = (i - 1) * 24, by = 14, mx = (bx + h.x) / 2 + h.bow, my = (by + h.y) / 2;
      for (let k = 0; k < n; k++) {
        const u = (k + 0.4) / 8, v = 1 - u, x = v * v * bx + 2 * u * v * mx + u * u * h.x, y = v * v * by + 2 * u * v * my + u * u * h.y;
        const dx = 2 * v * (mx - bx) + 2 * u * (h.x - mx), dy = 2 * v * (my - by) + 2 * u * (h.y - my), z = 1.15 - 0.4 * u;
        art.put(c, 'hyd-hals', x, y, Math.atan2(dy, dx) - Math.PI / 2, z, z, fl);
        if (h.dead && !h.weg && k === n - 1) { wound(c, x, y + 5, 9, t); }
      }
      if (h.dead) return;
      const o = h.open;
      c.save(); c.translate(h.x, h.y); c.rotate(h.a - Math.PI / 2);
      if (o > 0) glow(c, 0, 14, 5 + 11 * o, o > 0.85 ? '#ffffff' : h.color || HY, 0.95);
      art.put(c, 'hyd-kiefer', 7, 14, -0.1 - 0.65 * o, 1, 1, fl); art.put(c, 'hyd-kiefer', -7, 14, 0.1 + 0.65 * o, -1, 1, fl);
      art.put(c, 'hyd-kopf', 0, 0, 0, 1, 1, fl); c.restore();
    });
    art.put(c, 'hyd-leib', 0, 0, 0, 1, 1, fl);
    if (e.phase > 1) { crack(c, [-30, 12, -18, 4, -20, -10, -8, -18], t); } if (e.phase > 2) { wound(c, 20, -4, 10, t); crack(c, [28, 14, 14, 8, 4, 18], t); }
  };

  /* ====================== LEVIATHAN – langer, gegliederter Weltraumwal mit Leuchtorganen ====================== */
  const LE = col('leviathan'), LI = '#8ffaff';
  art.part('lev-kopf', 46, 50, function (c) {   // Schnauze unten
    body(c, mir([0, 42, 14, 41, 27, 33, 36, 16, 38, -6, 32, -26, 18, -36, 0, -38]), LE, [
      [[0, 42, 14, 41, 27, 33, 20, 20, 0, 24], 0.62], [[27, 33, 36, 16, 38, -6, 22, -2, 20, 20], 0.42], [[0, 24, 20, 20, 22, -2, 12, -14, 0, -12], 0.5], [[22, -2, 38, -6, 32, -26, 18, -36, 0, -38, 0, -12, 12, -14], 0.26]],
    [[20, 20, 27, 33], [20, 20, 22, -2], [22, -2, 38, -6], [12, -14, 18, -36], [0, 24, 0, -12]], { lw: 2.2 });
    for (let s = -1; s <= 1; s += 2) { c.fillStyle = '#020414'; c.beginPath(); c.ellipse(s * 25, 9, 5.4, 7, s * 0.35, 0, TAU); c.fill(); lamp(c, s * 25, 9, 4.6, LI); }
    c.strokeStyle = mix(LE, '#ffffff', 0.35); c.lineWidth = 0.9; c.globalAlpha = 0.6; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(i * 4, 24 - i); c.lineTo(i * 4.4, 39 - i * 0.7); c.moveTo(-i * 4, 24 - i); c.lineTo(-i * 4.4, 39 - i * 0.7); c.stroke(); }   // Kehlfurchen
    c.globalAlpha = 1; dots(c, LI, [[9, -20], [17, -25], [27, -19]], 1.6);
  });
  art.part('lev-kiefer', 30, 16, function (c) { body(c, mir([0, 12, 14, 11, 25, 3, 27, -8, 0, -10]), LE, [[[0, 12, 14, 11, 25, 3, 0, 2], 0.5], [[0, 2, 25, 3, 27, -8, 0, -10], 0.24]], [[8, 11, 8, 2], [16, 10, 15, 2]], { lw: 1.8 }); });
  art.part('lev-glied', 40, 24, function (c) {   // Rückenplatte, Hinterkante gezackt (oben)
    body(c, mir([0, 18, 16, 16, 29, 8, 36, -6, 28, -10, 22, -20, 12, -13, 0, -22]), LE, [[[0, 18, 16, 16, 12, 0, 0, 0], 0.52], [[16, 16, 29, 8, 36, -6, 28, -10, 12, 0], 0.36], [[0, 0, 12, 0, 28, -10, 22, -20, 12, -13, 0, -22], 0.2]], [[12, 0, 16, 16], [12, 0, 28, -10]], { lw: 1.9 });
  });
  art.part('lev-flosse', 40, 34, function (c) {   // rechte Brustflosse, Ansatz links
    body(c, [-36, -10, -18, -16, 8, -8, 34, 18, 20, 16, 14, 26, 2, 16, -8, 22, -18, 8, -34, 8], LE, [[[-36, -10, -18, -16, 8, -8, -2, 2, -34, 2], 0.52], [[8, -8, 34, 18, 20, 16, -2, 2], 0.4], [[-34, 2, -2, 2, 20, 16, 14, 26, 2, 16, -8, 22, -18, 8, -34, 8], 0.24]], [[-34, 0, 20, 14], [-20, -6, 2, 14]], { mirror: false, lw: 1.7 });
  });
  art.part('lev-fluke', 48, 30, function (c) {   // Schwanzflosse, Ansatz unten
    body(c, mir([0, 22, 7, 12, 24, 4, 44, -20, 26, -16, 12, -12, 0, -4]), LE, [[[0, 22, 7, 12, 24, 4, 12, -12, 0, -4], 0.4], [[24, 4, 44, -20, 26, -16, 12, -12], 0.62]], [[7, 12, 26, -16], [4, 8, 12, -12]], { lw: 1.9 });
  });
  B.leviathan = function (c, e, t, fl) {
    const G = e.seg || [], n = G.length, L = e.lit;   // L: Licht wandert 0..1 vom Schwanz zum Maul
    const lite = function (u) { return L === undefined || L < 0 ? 0 : Math.max(0, 1 - Math.abs(L * 1.12 - u) * 5) + (L * 1.12 > u ? 0.45 : 0); };
    for (let i = n - 1; i >= 0; i--) {
      const s = G[i], z = s.r / 32, u = 1 - (i + 1) / (n + 1), k = lite(u);
      c.save(); c.translate(s.x, s.y); c.rotate(s.a - Math.PI / 2);
      if (i === n - 1) { if (e.phase < 3) art.put(c, 'lev-fluke', 0, -22, 0.2 * Math.sin(e.t * 2.6), 1, 1, fl); else wound(c, 0, -12, 9, t); }
      if (i === 0) { const w = 0.22 * Math.sin(e.t * 1.9); art.put(c, 'lev-flosse', 52, 4, w, 1, 1, fl); if (e.phase < 2) art.put(c, 'lev-flosse', -52, 4, -w, -1, 1, fl); else { art.put(c, 'lev-flosse', -36, 4, -w, -0.45, 0.7, fl); wound(c, -34, 2, 9, t); } }
      const bare = (e.phase > 1 && i === 2) || (e.phase > 2 && (i === 4 || i === 1));
      if (bare) {   // Platte fehlt: glühendes Gerippe
        c.fillStyle = '#04071a'; c.beginPath(); c.ellipse(0, 0, 27 * z, 17 * z, 0, 0, TAU); c.fill(); glow(c, 0, 0, 20 * z, '#ff6a8a', 0.55 + 0.25 * Math.sin(t * 8 + i));
        c.strokeStyle = '#ffb0c4'; c.lineWidth = 2.2; for (let q = -2; q <= 2; q++) { c.beginPath(); c.moveTo(q * 9 * z, -14 * z); c.quadraticCurveTo(q * 12 * z, 0, q * 9 * z, 14 * z); c.stroke(); }
      } else art.put(c, 'lev-glied', 0, 0, 0, z, z, fl);
      for (let q = -1; q <= 1; q += 2) glow(c, q * 19 * z, 1, 3 + 8 * k, k > 0.6 ? '#ffffff' : LI, 0.75 + 0.25 * k);
      glow(c, 0, 4 * z, 2 + 9 * k, LI, 0.3 + 0.6 * k); c.restore();
    }
    const o = e.jaw || 0;
    c.save(); c.rotate((e.dir === undefined ? Math.PI / 2 : e.dir) - Math.PI / 2);
    if (o > 0) { c.fillStyle = '#02030e'; c.beginPath(); c.ellipse(0, 40, 22, 7 + 12 * o, 0, 0, TAU); c.fill(); glow(c, 0, 44, 8 + 20 * o, o > 0.85 ? '#ffffff' : e.arms ? e.arms[0].w.color : LI, 0.95); }
    art.put(c, 'lev-kiefer', 0, 36 + 16 * o, 0, 1 - 0.1 * o, 1, fl); art.put(c, 'lev-kopf', 0, -4 * o, 0, 1, 1, fl);
    if (e.phase > 1) crack(c, [-30, -20, -14, -10, -18, 6, -6, 16], t); if (e.phase > 2) { wound(c, 16, -18, 10, t); crack(c, [12, 34, 18, 20, 8, 6], t); }
    c.restore();
  };

  /* ====================== ARACHNE – Webspinne: gestreifter Hinterleib, schmale Taille, Kopfbrust mit Augen und Kieferklauen,
     vier Beine je Seite, spiegelgleich an der Kopfbrust, mit hochgezogenen Knien ====================== */
  const AR = col('arachne');
  art.part('ara-leib', 32, 36, function (c) {   // Hinterleib, Ansatz unten (0, 25)
    const p = mir([0, 25, 7, 24, 18, 17, 26, 4, 27, -8, 20, -23, 9, -32, 0, -34]);
    c.save(); body(c, p, AR, [[[0, 25, 7, 24, 18, 17, 26, 4, 0, 0], 0.32], [[0, 0, 26, 4, 27, -8, 20, -23, 9, -32, 0, -34], 0.15]], null, { lw: 2.1 }); path(c, p); c.clip();
    for (let i = 0; i < 4; i++) { const y = -24 + i * 13; c.fillStyle = tone(AR, 0.66 - i * 0.04); path(c, [-32, y - 8, 0, y, 32, y - 8, 32, y - 2, 0, y + 6, -32, y - 2]); c.fill(); }   // Wespenstreifen
    c.restore(); path(c, p); c.strokeStyle = mix(AR, '#ffffff', 0.2); c.lineWidth = 2; c.stroke();
    c.fillStyle = '#ff3d5a'; path(c, [0, -5, 6, -15, -6, -15]); c.fill(); path(c, [0, -5, 6, 5, -6, 5]); c.fill();   // Stundenglas
  });
  art.part('ara-kopf', 22, 22, function (c) {   // Kopfbrust: Schild mit vier Hüften je Seite, Augen vorn (unten)
    body(c, mir([0, 18, 8, 18, 14, 11, 18, 1, 14, -11, 6, -18, 0, -18]), AR, [[[0, 18, 8, 18, 14, 11, 0, 3], 0.5], [[0, 3, 14, 11, 18, 1, 14, -11], 0.34], [[0, 3, 14, -11, 6, -18, 0, -18], 0.2]], [[0, 3, 14, 11], [0, 3, 14, -11], [0, 3, 0, -18]], { lw: 1.9 });
    const eye = function (x, y, r) { for (let s = -1; s <= 1; s += 2) { c.fillStyle = '#1a0206'; c.beginPath(); c.arc(s * x, y, r + 1.1, 0, TAU); c.fill(); c.fillStyle = '#ff3d5a'; c.beginPath(); c.arc(s * x, y, r, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(s * x - r * 0.3, y - r * 0.35, r * 0.38, 0, TAU); c.fill(); } };
    eye(4.4, 10.5, 3.5); eye(11, 7, 1.9); eye(3, 3.6, 1.4); eye(8, 1.6, 1.3);
  });
  art.part('ara-zange', 9, 15, function (c) {   // rechte Kieferklaue: kräftiges Grundglied, gebogener Giftzahn
    body(c, [-4, -12, 4, -12, 6.5, -4, 4, 2, -3, 1], AR, [[[-4, -12, 4, -12, 6.5, -4, 0, -4], 0.72], [[0, -4, 6.5, -4, 4, 2, -3, 1], 0.45]], null, { mirror: false, lw: 1.5, base: 0.3 });
    c.fillStyle = '#ffe9ec'; c.strokeStyle = '#ff3d5a'; c.lineWidth = 1; path(c, [4, 1, 3.4, 7, -2.6, 13, 0.2, 6.4, -1.4, 1]); c.fill(); c.stroke();
  });
  /* Beinglieder sind einzelne Linien: erst breit die helle Kante, darauf schmaler der dunkle Körper. Das ist billiger als Bilder oder ein gemeinsamer Pfad. */
  function glied(c, g, w, col) { c.strokeStyle = col; c.lineWidth = w * g[4]; c.beginPath(); c.moveTo(g[0], g[1]); c.lineTo(g[2], g[3]); c.stroke(); }
  const KANTE = tone(AR, 0.85), KERN = tone(AR, 0.2);
  B.arachne = function (c, e, t, fl) {
    const LG = e.legs || [], q = e.arms && e.aimK ? e.aimK : 0, heb = e.heb || 0, up = [], low = [], tips = [];
    [3, 2, 1, 0].forEach(function (k) {
      for (const l of LG) {
        if (l.k !== k) continue;
        const hx = l.hx, hy = l.hy, kx = l.kx || 0, ky = l.ky || 0, fx = l.tx || 0, fy = l.ty || 0, z = k ? 1 : 1 + 0.25 * heb;   // Haltung: stride in bosses.js
        if (l.dead) { up.push([hx, hy, hx + (kx - hx) * 0.5, hy + (ky - hy) * 0.5, z, l.s, true]); continue; }   // Stumpf: halber Oberschenkel an der Hüfte
        up.push([hx, hy, kx, ky, z, l.s]); low.push([kx, ky, kx + (fx - kx) * 0.82, ky + (fy - ky) * 0.82, z, l.s]);
        if (k === 0 && heb > 0.3) tips.push(fx, fy);
      }
    });
    c.lineCap = 'butt'; c.lineJoin = 'round'; const dark = fl > 0.3 ? mix(KERN, '#ffffff', fl) : KERN;
    for (const g of up) { glied(c, g, 8.6, KANTE); glied(c, g, 5.6, dark); }
    for (const g of low) {
      glied(c, g, 6, KANTE); glied(c, g, 3, dark); const x = g[2], y = g[3], dx = (x - g[0]) * 0.22, dy = (y - g[1]) * 0.22;
      c.strokeStyle = '#fff6c8'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx, y + dy); c.stroke();   // Kralle
      c.fillStyle = AR; c.beginPath(); c.arc(g[0], g[1], 4.6 * g[4], 0, TAU); c.fill();   // Knie
    }
    for (const g of up) if (g[6]) glow(c, g[2], g[3], 6, '#ff8a3d', 0.65 + 0.3 * Math.sin(t * 12 + g[0]));
    for (let i = 0; i < tips.length; i += 2) glow(c, tips[i], tips[i + 1], 6 * heb, q > 0 ? e.arms[0].w.color : '#ffffff', 0.7 * heb);
    c.globalCompositeOperation = 'source-over';
    const wag = 0.05 * Math.sin(e.t * 2.4);
    c.fillStyle = tone(AR, 0.5); c.strokeStyle = mix(AR, '#ffffff', 0.2); c.lineWidth = 1.6; path(c, [-4, -11, 4, -11, 3, -3, -3, -3]); c.fill(); c.stroke();   // Taille
    art.put(c, 'ara-leib', 0, -33, wag, 1, 1, fl);
    if (e.spin > 0) glow(c, 0, -67, 5 + 9 * e.spin, '#ffffff', 0.9);
    if (e.phase > 1) crack(c, [-16, -50, -6, -42, -14, -30, -4, -20], t); if (e.phase > 2) { wound(c, 11, -40, 10, t); crack(c, [22, -26, 12, -20, 13, -13], t); }
    const z = 0.12 + 0.4 * Math.max(q, 0.6 * heb); art.put(c, 'ara-zange', 7, 35, -z, 1, 1, fl); art.put(c, 'ara-zange', -7, 35, z, -1, 1, fl);
    art.put(c, 'ara-kopf', 0, 13, 0, 1, 1, fl);
    if (q > 0) glow(c, 0, 36, 4 + 11 * q, q > 0.85 ? '#ffffff' : e.arms[0].w.color, 0.95);
  };

  /* ====================== MATRIARCHIN – organischer Blütenkelch aus Panzerblättern, darin Drohnennester ====================== */
  const MA = col('matriarchin'), MI = '#8a3dff';
  art.part('mat-blatt', 26, 46, function (c) {   // äußeres Blatt, Ansatz unten (0, 42), Spitze oben
    body(c, mir([0, -43, 9, -28, 20, -12, 21, 6, 13, 26, 5, 40, 0, 42]), MA, [[[0, -43, 9, -28, 6, -8, 0, -6], 0.74], [[9, -28, 20, -12, 21, 6, 6, -8], 0.52], [[0, -6, 6, -8, 21, 6, 13, 26, 5, 40, 0, 42], 0.26, MI]], [[0, -40, 0, 40], [0, 2, 19, -8], [0, 18, 16, 10], [0, -14, 12, -22], [0, 30, 9, 28]], { lw: 1.9 });
  });
  art.part('mat-innen', 15, 26, function (c) {
    body(c, mir([0, -23, 8, -10, 11, 4, 6, 18, 0, 23]), MI, [[[0, -23, 8, -10, 0, -4], 0.85, MA], [[0, -4, 8, -10, 11, 4, 6, 18, 0, 23], 0.45]], [[0, -20, 0, 22]], { lw: 1.4, edge: mix(MA, '#ffffff', 0.35) });
  });
  art.part('mat-kern', 27, 27, function (c) {
    const g = c.createRadialGradient(0, 0, 3, 0, 0, 24); g.addColorStop(0, tone(MA, 0.7)); g.addColorStop(0.5, tone(MI, 0.4)); g.addColorStop(1, '#0a0414');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 23, 0, TAU); c.fill(); c.strokeStyle = mix(MA, '#ffffff', 0.25); c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5, x = Math.cos(a) * 14, y = Math.sin(a) * 14; c.fillStyle = '#12001e'; c.beginPath(); c.arc(x, y, 5.6, 0, TAU); c.fill(); c.strokeStyle = MA; c.lineWidth = 1; c.stroke(); lamp(c, x, y, 3.8, '#ff5566'); }
  });
  B.matriarchin = function (c, e, t, fl) {
    const o = e.open === undefined ? 0.2 : e.open, rot = e.pr || 0, alive = e.petals || [1, 1, 1, 1, 1, 1];
    c.lineCap = 'round'; for (let i = 0; i < 5; i++) {   // Wurzeln: Schmuck
      c.strokeStyle = tone(MI, 0.4); c.lineWidth = 2.6; c.globalAlpha = 0.8; c.beginPath(); c.moveTo((i - 2) * 6, -10);
      for (let k = 1; k <= 5; k++) c.lineTo((i - 2) * (6 + 5 * k) + Math.sin(e.t * 1.7 + i * 1.3 + k * 0.8) * k, -10 - k * 14); c.stroke(); } c.globalAlpha = 1;
    const L = 0.62 + 0.38 * o, R = 14 + 34 * o;   // geschlossen: Blätter hochgeklappt = verkürzt, dicht am Kern
    for (let i = 0; i < 6; i++) {
      const a = rot + i * TAU / 6;
      c.save(); c.rotate(a + Math.PI / 2);
      if (alive[i]) art.put(c, 'mat-blatt', 0, -R, 0, 1 + 0.12 * (1 - o), L, fl);
      else { c.fillStyle = tone(MI, 0.2); path(c, [-9, -16, -5, -30, 0, -24, 5, -34, 9, -16]); c.fill(); c.strokeStyle = '#ff8a3d'; c.lineWidth = 1.2; c.globalAlpha = 0.6 + 0.35 * Math.sin(t * 10 + i); c.stroke(); c.globalAlpha = 1; glow(c, 0, -26, 6, '#ff6a1e', 0.6); }
      c.restore();
    }
    for (let i = 0; i < 6; i++) { c.save(); c.rotate(rot + (i + 0.5) * TAU / 6 + Math.PI / 2); art.put(c, 'mat-innen', 0, -(12 + 18 * o), 0, 1, 0.55 + 0.45 * o, fl); c.restore(); }
    if (o > 0.12) { c.globalAlpha = Math.min(1, o * 1.6); art.put(c, 'mat-kern', 0, 0, -rot * 0.6, 0.55 + 0.45 * o, 0.55 + 0.45 * o, fl); glow(c, 0, 0, (7 + 2 * Math.sin(e.t * 4)) * o + 10 * (e.main || 0), '#ffffff', 0.9 * o); c.globalAlpha = 1; }
    if (e.block) { const S = SP.game.S, hit = e.blockT > S.t; c.strokeStyle = hit ? '#ffffff' : '#ffd6f0'; c.lineWidth = hit ? 3.4 : 1.6; c.globalAlpha = hit ? 1 : 0.7; c.beginPath(); c.arc(0, 0, 47, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    if (e.phase > 2) { wound(c, -8, 10, 8, t); }
  };

  /* ====================== EREBOS – schwarzer Kern in drei zerbrochenen, gegenläufig drehenden Ringen ====================== */
  const ER = col('erebos'), RR = [42, 61, 81], RW = [10, 11, 13];
  gfx.EREBOS = { r: RR, w: RW, half: 1.08 };   // je Ring zwei Bögen von ± half um 0° und 180°; Lücken bei 90° und 270° (Trefferfläche: js/game/bosses.js)
  RR.forEach(function (R, i) {
    art.part('ere-ring' + i, R + 14, R + 14, function (c) {   // ein Bogen; der zweite ist derselbe um 180° gedreht
      const h = 1.08, w = RW[i], p = [], n = 14;
      for (let k = 0; k <= n; k++) { const a = -h + 2 * h * k / n; p.push(Math.cos(a) * (R + w / 2), Math.sin(a) * (R + w / 2)); }
      p.push(Math.cos(h + 0.1) * (R + 2), Math.sin(h + 0.1) * (R + 2), Math.cos(h - 0.05) * R, Math.sin(h - 0.05) * R, Math.cos(h + 0.05) * (R - w * 0.3), Math.sin(h + 0.05) * (R - w * 0.3));
      for (let k = n; k >= 0; k--) { const a = -h + 2 * h * k / n; p.push(Math.cos(a) * (R - w / 2), Math.sin(a) * (R - w / 2)); }
      p.push(Math.cos(-h + 0.06) * R, Math.sin(-h + 0.06) * R, Math.cos(-h - 0.08) * (R + 1), Math.sin(-h - 0.08) * (R + 1));
      const f = []; for (let k = 0; k < 7; k++) { const a = -h + 2 * h * k / 7, b = a + 2 * h / 7; f.push([[Math.cos(a) * (R + w), Math.sin(a) * (R + w), Math.cos(b) * (R + w), Math.sin(b) * (R + w), Math.cos(b) * R, Math.sin(b) * R, Math.cos(a) * R, Math.sin(a) * R], k % 2 ? 0.34 : 0.55]); }
      const s = []; for (let k = 1; k < 7; k++) { const a = -h + 2 * h * k / 7; s.push([Math.cos(a) * (R - w), Math.sin(a) * (R - w), Math.cos(a) * (R + w), Math.sin(a) * (R + w)]); }
      body(c, p, ER, f, s, { mirror: false, lw: 1.9, base: 0.12 });
      c.fillStyle = '#ffe0d8'; for (let k = -1; k <= 1; k++) { const a = k * 0.62; c.save(); c.rotate(a); path(c, [R - 2.6, 0, R, -3.4, R + 2.6, 0, R, 3.4]); c.fill(); c.restore(); }
      if (i === 2) { c.fillStyle = tone(ER, 0.5); c.strokeStyle = mix(ER, '#ffffff', 0.2); c.lineWidth = 1.3; [-0.8, 0, 0.8].forEach(function (a) { c.save(); c.rotate(a); path(c, [R + w / 2 - 1, -5, R + w / 2 + 6, 0, R + w / 2 - 1, 5]); c.fill(); c.stroke(); c.restore(); }); }
    });
  });
  art.part('ere-truemmer', 7, 6, function (c) { path(c, [-5, -2, 1, -4, 5, 0, 2, 4, -4, 2]); c.fillStyle = tone(ER, 0.5); c.fill(); c.strokeStyle = tone(ER, 0.9); c.lineWidth = 0.8; c.stroke(); });   // dunkel, damit sie nicht wie Geschosse aussehen
  art.part('ere-kern', 34, 34, function (c) {
    let g = c.createRadialGradient(0, 0, 18, 0, 0, 33); g.addColorStop(0, ER + 'ff'); g.addColorStop(0.35, ER + '88'); g.addColorStop(1, ER + '00'); c.fillStyle = g; c.fillRect(-34, -34, 68, 68);
    c.fillStyle = '#000000'; c.beginPath(); c.arc(0, 0, 23, 0, TAU); c.fill(); c.strokeStyle = '#ffe4dc'; c.lineWidth = 2.2; c.stroke();
    g = c.createRadialGradient(-6, -8, 2, 0, 0, 23); g.addColorStop(0, '#3a0a10'); g.addColorStop(1, '#000000'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 21.5, 0, TAU); c.fill();
  });
  B.erebos = function (c, e, t, fl) {
    gfx.korona(c, e, t);   // korona.js
    const ra = e.ra || [0, 0, 0], on = e.rings || [2, 2, 2];   // on[i] = Zahl der Bögen, die noch da sind
    for (let i = 2; i >= 0; i--) for (let k = 0; k < on[i]; k++) art.put(c, 'ere-ring' + i, 0, 0, ra[i] + k * Math.PI, 1, 1, fl);
    for (let i = 0; i < 3; i++) if (on[i] < 2) for (let k = on[i]; k < 2; k++) for (let q = -1; q <= 1; q++) {   // Trümmer der gebrochenen Bögen treiben mit
      const a = ra[i] * 0.6 + k * Math.PI + q * 0.7, R = RR[i] + 5 * Math.sin(e.t + q + i); art.put(c, 'ere-truemmer', Math.cos(a) * R, Math.sin(a) * R, e.t * (1 + q * 0.4), 1, 1, 0); }
    art.put(c, 'ere-kern', 0, 0, 0, 1, 1, fl);
    const k = e.align || 0, p = 1 + 0.12 * Math.sin(e.t * 5);
    c.save(); c.rotate(e.t * 0.7); c.strokeStyle = '#ffffff'; c.globalAlpha = 0.35 + 0.5 * k; c.lineWidth = 1.4; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, 8 + i * 5, i * 2, i * 2 + 2.4); c.stroke(); } c.restore(); c.globalAlpha = 1;
    glow(c, 0, 0, (6 + 13 * k) * p, k > 0.8 ? '#ffffff' : ER, 0.95);
    if (e.phase > 2) { crack(c, [-18, -8, -8, -2, -12, 8, -2, 18], t); } if (e.phase > 3) { crack(c, [18, -10, 8, -4, 10, 8, 16, 14], t); crack(c, [2, -22, 4, -10, -4, -4], t); }
    gfx.koronaWund(c, e, t);
  };
})();
