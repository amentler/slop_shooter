/* Gestalt der normalen Gegner: facettierte Körper mit Panzerplatten, Leuchtkernen und beweglichen Teilen.
   Jedes Teil wird einmal in ein Zwischenbild gezeichnet (art.part) und im Flug nur noch gesetzt (art.put) – auch mit
   Schräglage: dann ist der kurveninnere Flügel verkürzt und eine Lichtkante wandert über den Rumpf (art.bank).
   art.enemy[typ](c, e, t, fl) zeichnet um den Ursprung; „vorn“ ist unten. Nur Anzeige: nichts hier ändert Spielzustand,
   an Gegnern liegt höchstens der Merker bk (geglättete Schräglage). Trefferfläche = Körper mit heller Kante; Schmuck
   (Fäden, Fühler, Streben) ist dünn und dunkel gehalten. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, V = gfx.view, TAU = Math.PI * 2;
  const DARK = '#070a14';
  const art = gfx.art = { enemy: {} };

  /* ---------- Farben ---------- */
  function rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  const MIX = {};
  function mix(a, b, k) {
    const key = a + b + k.toFixed(3);
    if (MIX[key]) return MIX[key];
    const p = rgb(a), q = rgb(b);
    return (MIX[key] = '#' + p.map(function (v, i) { return ('0' + Math.round(v + (q[i] - v) * k).toString(16)).slice(-2); }).join(''));
  }
  /* Helligkeit l (0..1) einer Facette. Die Flächen bleiben dunkel: Der Bloom hellt sie im Spiel auf gut das Doppelte auf; leuchten sollen Kanten und Kerne. */
  function tone(col, l) { return mix(DARK, col, 0.03 + 0.4 * l * (0.55 + 0.45 * l)); }

  /* ---------- Zwischenbilder ---------- */
  const PARTS = {}, CACHE = {};
  let scale = 0;
  art.part = function (key, hw, hh, paint) { PARTS[key] = { hw: hw, hh: hh, paint: paint }; };
  function get(key) {
    const want = Math.min(3, Math.max(1, Math.ceil(V.scale * 4) / 4));
    if (want > scale || want < scale * 0.5) { scale = want; for (const k in CACHE) delete CACHE[k]; }
    let s = CACHE[key];
    if (s) return s;
    const p = PARTS[key], n = document.createElement('canvas');
    n.width = Math.ceil(p.hw * 2 * scale); n.height = Math.ceil(p.hh * 2 * scale);
    const c = n.getContext('2d');
    c.scale(scale, scale); c.translate(p.hw, p.hh); c.lineJoin = 'round'; c.lineCap = 'round';
    p.paint(c);
    let w = null;   // weiße Fassung: Aufblitzen bei Treffern. Nur ohne WebGL gebraucht, darum erst auf Verlangen
    s = CACHE[key] = { n: n, hw: p.hw, hh: p.hh, get w() {
      if (w) return w;
      w = document.createElement('canvas'); w.width = n.width; w.height = n.height;
      const x = w.getContext('2d'); x.drawImage(n, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ffffff'; x.fillRect(0, 0, w.width, w.height);
      return w;
    } };
    return s;
  }
  art.bild = function (key) { return get(key).n; };   // zum Vorbereiten (js/gfx/vorrat.js)
  art.teile = function () { return Object.keys(PARTS); };
  /* Setzt das Teil key an (x, y), gedreht um rot, gestreckt um sx/sy; fl = Stärke des Aufblitzens 0..1. */
  art.put = function (c, key, x, y, rot, sx, sy, fl) {
    if (c.stift) { c.teil(get(key), x, y, rot, sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, fl); return; }
    const s = get(key), plain = !rot && (sx === undefined || (sx === 1 && sy === 1));
    if (!plain) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (sx !== undefined) c.scale(sx, sy); x = y = 0; }
    c.drawImage(s.n, x - s.hw, y - s.hh, s.hw * 2, s.hh * 2);
    if (fl > 0) { const a = c.globalAlpha; c.globalAlpha = a * fl; c.drawImage(s.w, x - s.hw, y - s.hh, s.hw * 2, s.hh * 2); c.globalAlpha = a; }
    if (!plain) c.restore();
  };
  /* Wie put, aber mit Schräglage b (−1..1): die kurveninnere Hälfte ist verkürzt, die äußere leicht gestreckt. */
  art.bank = function (c, key, b, fl) {
    if (Math.abs(b) < 0.04) { art.put(c, key, 0, 0, 0, 1, 1, fl); return; }
    const s = get(key), w = s.n.width / 2, h = s.n.height;
    const l = 1 - 0.46 * Math.max(0, -b) + 0.06 * Math.max(0, b), r = 1 - 0.46 * Math.max(0, b) + 0.06 * Math.max(0, -b);
    const half = function (img) {
      c.drawImage(img, 0, 0, w, h, -s.hw * l, -s.hh, s.hw * l, s.hh * 2);
      c.drawImage(img, w, 0, w, h, 0, -s.hh, s.hw * r, s.hh * 2);
    };
    if (c.stift) { c.hell = fl; half(s.n); c.hell = 0; return; }
    half(s.n);
    if (fl > 0) { const a = c.globalAlpha; c.globalAlpha = a * fl; half(s.w); c.globalAlpha = a; }
  };

  /* ---------- Malhilfen für die Teile ---------- */
  function path(c, p) { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); }
  function mir(h) { const o = h.slice(); for (let i = h.length - 2; i >= 0; i -= 2) if (h[i] !== 0) o.push(-h[i], h[i + 1]); return o; }   // rechte Hälfte → ganzer Umriss
  /* Körper: Umriss p; faces = Facetten [Punkte, Helligkeit] der rechten Seite (mirror: links gespiegelt und heller, Licht von
     links oben); seams = Plattenfugen [x1, y1, x2, y2]; o.lw Kantenstärke, o.edge Kantenfarbe, o.base Grundhelligkeit. */
  function body(c, p, col, faces, seams, o) {
    o = o || {};
    const m = o.mirror !== false;
    c.save(); path(c, p); c.fillStyle = tone(col, o.base === undefined ? 0.2 : o.base); c.fill(); c.clip();
    (faces || []).forEach(function (f) {
      path(c, f[0]); c.fillStyle = tone(f[2] || col, f[1]); c.fill();
      if (m) { c.save(); c.scale(-1, 1); path(c, f[0]); c.fillStyle = tone(f[2] || col, Math.min(1, f[1] + 0.09)); c.fill(); c.restore(); }
    });
    c.lineWidth = o.seam || 0.7; c.strokeStyle = '#02030a'; c.globalAlpha = 0.75; c.beginPath();
    (seams || []).forEach(function (s) { c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); if (m) { c.moveTo(-s[0], s[1]); c.lineTo(-s[2], s[3]); } });
    c.stroke();
    path(c, p); c.globalAlpha = 0.14; c.strokeStyle = col; c.lineWidth = (o.lw || 1.5) * 3.6; c.stroke();   // Leuchten von der Kante nach innen
    c.restore();
    path(c, p); c.globalAlpha = 1; c.strokeStyle = o.edge || mix(DARK, col, 0.88); c.lineWidth = o.lw || 1.5; c.stroke();
  }
  function lamp(c, x, y, r, col) {   // Leuchtkern: weiß → Farbe → aus
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.32, mix(col, '#ffffff', 0.45)); g.addColorStop(0.6, col); g.addColorStop(1, col + '00');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  function dots(c, col, list, r) { c.fillStyle = col; list.forEach(function (d) { c.beginPath(); c.arc(d[0], d[1], r, 0, TAU); c.arc(-d[0], d[1], r, 0, TAU); c.fill(); }); }
  function stripes(c, p, col, step, w) {   // Warnstreifen in der Fläche p
    c.save(); path(c, p); c.clip(); c.strokeStyle = col; c.lineWidth = w; c.beginPath();
    for (let i = -80; i < 80; i += step) { c.moveTo(i, 80); c.lineTo(i + 80, 0); c.moveTo(i, 0); c.lineTo(i + 80, -80); }
    c.stroke(); c.restore();
  }
  function plume(key, col) {   // Triebwerksflamme, Spitze oben
    art.part(key, 6, 12, function (c) {
      const g = c.createLinearGradient(0, 12, 0, -12); g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, mix(col, '#ffffff', 0.3)); g.addColorStop(1, col + '00');
      c.fillStyle = g; c.beginPath(); c.moveTo(-4.4, 12); c.quadraticCurveTo(-4, 0, 0, -12); c.quadraticCurveTo(4, 0, 4.4, 12); c.fill();
    });
  }
  Object.assign(art, { mix: mix, tone: tone, path: path, mir: mir, body: body, lamp: lamp, dots: dots, stripes: stripes, plume: plume });

  /* ---------- Teile ---------- */
  const C = {}; Object.keys(SP.ENEMIES).forEach(function (k) { C[k] = SP.ENEMIES[k].color; plume('fl-' + k, C[k]); });
  const E = art.enemy;
  const flame = function (c, k, x, y, w, l, t) { const a = c.globalAlpha; c.globalAlpha = a * 0.85; art.put(c, 'fl-' + k, x, y - 11 * l, 0, w, l * (0.8 + 0.28 * Math.sin(t * 41 + x * 3 + y)), 0); c.globalAlpha = a; };
  const glow = function (c, x, y, r, col, a) { const o = c.globalAlpha; SP.fx.glow(c, x, y, r, col, a * o); c.globalAlpha = o; };
  const look = function (e, x, y) { const p = SP.game.S.p, a = Math.atan2(p.y - e.y - y, p.x - e.x - x); return a; };   // Blick zum Spieler
  art.glow = glow; art.flame = flame; art.look = look;

  /* Drohne „Greifer“: Auge zwischen zwei Greifklauen, die auf- und zugehen */
  art.part('drohne-k', 9, 16, function (c) {   // rechte Klaue
    body(c, [-2, -12, 5, -9, 7.5, -1, 5, 8, -1, 14, 1.5, 5, 0, -2], C.drone, [[[-2, -12, 5, -9, 7.5, -1, 1, -1], 0.62], [[7.5, -1, 5, 8, -1, 14, 1, 2], 0.34]], [[0, -2, 7, -1]], { mirror: false, lw: 1.4 });
  });
  art.part('drohne-b', 9, 12, function (c) {
    body(c, mir([0, 9, 5.5, 3, 4.5, -7, 0, -9]), C.drone, [[[0, 9, 5.5, 3, 0, 1], 0.7], [[0, 1, 5.5, 3, 4.5, -7, 0, -9], 0.42]], null, { lw: 1.2 });
    lamp(c, 0, 1.5, 4.6, '#ffd0a0');
  });
  E.drone = function (c, e, t, fl, b) {
    const w = 0.16 * Math.sin(e.t * 7 + e.x0), k = 1 - 0.4 * Math.abs(b);
    flame(c, 'drone', 0, -7, 0.7, 0.75, t);
    art.put(c, 'drohne-k', 7.5 * (b > 0 ? k : 1), 0, -w, 1, 1, fl); art.put(c, 'drohne-k', -7.5 * (b < 0 ? k : 1), 0, w, -1, 1, fl);
    art.bank(c, 'drohne-b', b, fl);
  };

  /* Jäger „Sichel“: Flügel weit nach vorn gezogen, Klingen vor dem Bug */
  art.part('jaeger', 21, 21, function (c) {
    const o = mir([0, 11, 3.6, 3, 9, 1.5, 15.5, 17, 19, 5, 14, -8, 5.5, -9, 3, -16, 0, -17]);
    body(c, o, C.jaeger, [[[9, 1.5, 15.5, 17, 19, 5, 14, -8], 0.36], [[9, 1.5, 15.5, 17, 14, -2], 0.62], [[3.6, 3, 9, 1.5, 14, -8, 5.5, -9], 0.27], [[0, 11, 3.6, 3, 3, -16, 0, -17], 0.7]], [[9, 1.5, 14, -8], [5.5, -9, 3.6, 3]], { lw: 1.5 });
    c.fillStyle = '#ffe9c8'; path(c, [0, 5, 2.2, -1, 0, -7, -2.2, -1]); c.fill();
    dots(c, '#ffffff', [[15.5, 13]], 1.1);
  });
  E.jaeger = function (c, e, t, fl, b) { flame(c, 'jaeger', -5, -8, 0.6, 0.8, t); flame(c, 'jaeger', 5, -8, 0.6, 0.8, t); art.bank(c, 'jaeger', b, fl); };

  /* Schütze „Iris“: Augapfel, dem Spieler zugewandt, in drei kreisenden Klingen */
  art.part('schuetze-r', 21, 21, function (c) {
    for (let i = 0; i < 3; i++) {
      c.save(); c.rotate(i * TAU / 3);
      body(c, [13, -3, 19.5, 3, 15, 13, 3, 18, 10, 9], C.schuetze, [[[13, -3, 19.5, 3, 15, 13, 11, 7], 0.52], [[11, 7, 15, 13, 3, 18], 0.3]], null, { mirror: false, lw: 1.3 });
      c.restore();
    }
  });
  art.part('schuetze-b', 14, 14, function (c) {
    const g = c.createRadialGradient(-3, -4, 1, 0, 0, 11.5); g.addColorStop(0, tone(C.schuetze, 0.75)); g.addColorStop(0.6, tone(C.schuetze, 0.35)); g.addColorStop(1, tone(C.schuetze, 0.12));
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill(); c.strokeStyle = mix(C.schuetze, '#ffffff', 0.2); c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = '#02030a'; c.lineWidth = 0.7; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.3; c.beginPath(); c.moveTo(Math.cos(a) * 7, Math.sin(a) * 7); c.lineTo(Math.cos(a) * 11, Math.sin(a) * 11); c.stroke(); }
  });
  art.part('schuetze-i', 7, 7, function (c) { c.fillStyle = '#14020f'; c.beginPath(); c.arc(0, 0, 5.6, 0, TAU); c.fill(); lamp(c, 0, 0, 5, '#ff8adf'); });
  E.schuetze = function (c, e, t, fl, b) {
    const a = look(e, 0, 0), hot = e.arm ? 0 : Math.max(0, 1 - (e.fireT || 0) / 0.5);
    art.put(c, 'schuetze-r', 0, 0, e.t * (1.4 + 3 * hot), 1 - 0.25 * Math.abs(b), 1, fl);
    art.put(c, 'schuetze-b', 0, 0, 0, 1, 1, fl); art.put(c, 'schuetze-i', Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0, 1 + 0.35 * hot, 1 + 0.35 * hot, 0);
  };

  /* Kamikaze „Torpedo“: dicker Sprengkopf, schmale Taille, breite Heckflossen */
  art.part('kamikaze', 15, 21, function (c) {
    body(c, mir([0, 18, 5, 15, 6.5, 8, 3.4, 1, 3.4, -5, 12, -11, 12.5, -17, 3, -13, 0, -14]), C.kamikaze, [[[0, 18, 5, 15, 6.5, 8, 0, 8], 0.35, '#ff5a2e'], [[0, 8, 6.5, 8, 3.4, 1, 0, 1], 0.68], [[3.4, -5, 12, -11, 12.5, -17, 3, -13], 0.36], [[0, 1, 3.4, 1, 3.4, -13, 0, -14], 0.5]], [[0, 8, 6.5, 8], [0, 1, 4, 1]], { lw: 1.4 });
    stripes(c, [-3.4, 1, 3.4, 1, 3.4, -5, -3.4, -5], '#1a1400', 4, 1.4);
  });
  E.kamikaze = function (c, e, t, fl, b) {
    flame(c, 'kamikaze', 0, -11, 1.1, 1.5, t); art.bank(c, 'kamikaze', b, fl);
    glow(c, 0, 12, 6 + 2 * Math.sin(e.t * 16), '#ff5a2e', 0.9);
  };

  /* Panzer „Rammbock“: gezahnter Bug, zwei schwere Seitenplatten, die mit dem Antrieb pumpen, drehbarer Turm */
  art.part('panzer-b', 16, 27, function (c) {
    body(c, mir([0, 25, 5, 20, 9, 24, 12, 14, 9, 4, 10, -14, 6, -21, 0, -21]), C.panzer, [[[0, 25, 5, 20, 9, 24, 12, 14, 0, 12], 0.66], [[0, 12, 12, 14, 9, 4, 0, 2], 0.36], [[0, 2, 9, 4, 10, -14, 6, -21, 0, -21], 0.24]], [[0, 12, 12, 14], [0, 2, 9, 4], [0, -12, 10, -12]], { lw: 1.7 });
    c.fillStyle = '#ffd9ff'; c.fillRect(-4, -18, 3, 1.6); c.fillRect(1, -18, 3, 1.6);
  });
  art.part('panzer-p', 10, 24, function (c) {   // rechte Seitenplatte
    const p = [-5, -17, 3, -20, 7.5, -10, 8, 6, 5, 18, -3, 22, -5, 12, -3, 0];
    body(c, p, C.panzer, [[[-5, -17, 3, -20, 7.5, -10, -3, -4], 0.6], [[-3, -4, 7.5, -10, 8, 6, -4, 6], 0.4], [[-4, 6, 8, 6, 5, 18, -3, 22], 0.28]], [[-3, -4, 7.5, -10], [-4, 6, 8, 6]], { mirror: false, lw: 1.7 });
    c.save(); c.globalAlpha = 0.75; stripes(c, [-4, 7, 7.6, 7, 6.4, 12, -4.2, 12], '#ffce5a', 5, 1.8); c.restore();
    c.fillStyle = '#e9dcff'; [[2, -14], [4.5, -6], [4.5, 2], [1, 17]].forEach(function (d) { c.fillRect(d[0] - 0.8, d[1] - 0.8, 1.6, 1.6); });
  });
  art.part('panzer-t', 9, 16, function (c) {   // Turm, Rohr nach unten
    c.fillStyle = '#1b1430'; c.strokeStyle = mix(C.panzer, '#ffffff', 0.3); c.lineWidth = 1.2; c.fillRect(-2.6, 3, 5.2, 11); c.strokeRect(-2.6, 3, 5.2, 11);
    c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(Math.cos(i * TAU / 8 + 0.39) * 7, Math.sin(i * TAU / 8 + 0.39) * 7); c.closePath(); c.fillStyle = tone(C.panzer, 0.5); c.fill(); c.stroke(); lamp(c, 0, 0, 3.6, C.panzer);
  });
  E.panzer = function (c, e, t, fl, b) {
    const s = 15.5 + 1.2 * Math.sin(e.t * 3.2);
    flame(c, 'panzer', -5, -19, 0.8, 0.8, t); flame(c, 'panzer', 5, -19, 0.8, 0.8, t);
    art.bank(c, 'panzer-b', b, fl); art.put(c, 'panzer-p', s, 0, 0, 1, 1, fl); art.put(c, 'panzer-p', -s, 0, 0, -1, 1, fl);
    if (!e.arm) art.put(c, 'panzer-t', 0, -4, look(e, 0, -4) - Math.PI / 2, 1, 1, fl);
  };

  /* Querläufer „Bomber“: breite flache Schwinge mit langem Schwanz, Abwurfkapseln unter den Flügeln */
  art.part('querlaeufer', 24, 22, function (c) {
    body(c, mir([0, 13, 3.5, 6, 13, 1, 22, -8, 14, -7, 4.5, -5, 2.2, -12, 6, -19, 0, -16]), C.querlaeufer, [[[3.5, 6, 13, 1, 22, -8, 4.5, -5], 0.42], [[3.5, 6, 13, 1, 6, 0], 0.66], [[0, 13, 3.5, 6, 2.2, -12, 0, -16], 0.62], [[2.2, -12, 6, -19, 0, -16], 0.3]], [[13, 1, 14, -7], [3.5, 6, 4.5, -5]], { lw: 1.4 });
    c.fillStyle = '#fff0e0'; path(c, [0, 9, 1.8, 4, 0, 0, -1.8, 4]); c.fill();
  });
  E.querlaeufer = function (c, e, t, fl, b) {
    const hot = !e.arm && e.fireT < 0.3;
    flame(c, 'querlaeufer', 0, -14, 0.7, 1, t); art.bank(c, 'querlaeufer', b, fl);
    glow(c, 9, -2, hot ? 6 : 3.2, hot ? '#ffffff' : C.querlaeufer, 0.9); glow(c, -9, -2, hot ? 6 : 3.2, hot ? '#ffffff' : C.querlaeufer, 0.9);
  };

  /* Minenleger „Käfer“: zwei Flügeldecken, dahinter eine drehende Minentrommel */
  art.part('minenleger-b', 21, 19, function (c) {
    body(c, mir([0, 16, 4, 11, 9, 14.5, 15, 8, 18, -2, 14, -9, 6, -11, 0, -9]), C.minenleger, [[[0, 4, 9, 14.5, 15, 8, 18, -2, 14, -9, 0, -9], 0.36], [[4, 11, 9, 14.5, 15, 8, 9, 3], 0.66], [[1.5, 2, 9, 3, 14, -9, 1.5, -9], 0.5], [[0, 16, 4, 11, 0, 6], 0.75]], [[0, 5, 0, -10], [9, 3, 14, -9], [4, 11, 9, 3], [0, 4, 9, 3]], { lw: 1.6 });
    dots(c, '#2a1600', [[11, 0], [7, -5]], 1.7); dots(c, '#ffffff', [[2.6, 12]], 1);
  });
  art.part('minenleger-t', 11, 11, function (c) {
    c.strokeStyle = tone(C.minenleger, 0.5); c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, 6.4, 0, TAU); c.stroke();
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; lamp(c, Math.cos(a) * 6.4, Math.sin(a) * 6.4, 3.3, C.mine); }
  });
  E.minenleger = function (c, e, t, fl, b) { art.put(c, 'minenleger-t', 0, -13, e.t * 1.6, 1, 1, fl); art.bank(c, 'minenleger-b', b, fl); };

  /* Mine: Stachelkugel mit Zünder */
  art.part('mine', 15, 15, function (c) {
    const p = []; for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = i % 2 ? 7 : 12.5; p.push(Math.cos(a) * r, Math.sin(a) * r); }
    body(c, p, C.mine, [[[0, -13, 13, -13, 13, 0, 0, 0], 0.45], [[0, 0, 13, 0, 13, 13, 0, 13], 0.25]], null, { lw: 1.2 });
    c.fillStyle = '#1a0a02'; c.beginPath(); c.arc(0, 0, 4.6, 0, TAU); c.fill();
  });
  E.mine = function (c, e, t, fl) {
    const left = e.def.fuse - e.t, an = SP.game.sys.ansage(null, 1.1, 'voll'), hot = left < an;
    art.put(c, 'mine', 0, 0, 0, 1, 1, fl); glow(c, 0, 0, hot ? 7 : 4.5, hot && (t * 12 | 0) % 2 ? '#ffffff' : C.mine, 1);
    if (hot) { c.globalAlpha = 0.8; c.strokeStyle = '#ffffff'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, 10 + 14 * Math.max(0, left / an), 0, TAU); c.stroke(); c.globalAlpha = 1; }
  };

  /* Bollwerk „Muschel“: zwei Panzerschalen schließen sich um den Kern (dann unverwundbar) und klappen zum Feuern auf */
  art.part('bollwerk-s', 16, 27, function (c) {   // rechte Schale, Drehpunkt oben Mitte
    const o = [0, -22, 8, -19, 13, -8, 13, 6, 8, 18, 0, 24, 0, 17, 5, 12, 8, 3, 8, -7, 5, -14, 0, -16];
    body(c, o, C.bollwerk, [[[0, -22, 8, -19, 13, -8, 8, -7, 5, -14, 0, -16], 0.66], [[13, -8, 13, 6, 8, 3, 8, -7], 0.5], [[13, 6, 8, 18, 0, 24, 0, 17, 5, 12, 8, 3], 0.32]], [[8, -7, 13, -8], [8, 3, 13, 6]], { mirror: false, lw: 1.7 });
    c.fillStyle = '#ffffff'; [[8.5, -14], [10.6, -1], [8.4, 11]].forEach(function (d) { c.fillRect(d[0] - 0.8, d[1] - 0.8, 1.6, 1.6); });
  });
  art.part('bollwerk-b', 13, 16, function (c) {
    body(c, mir([0, 13, 6, 8, 9, 0, 6, -10, 0, -13]), C.bollwerk, [[[0, 13, 6, 8, 9, 0, 0, 0], 0.4], [[0, 0, 9, 0, 6, -10, 0, -13], 0.24]], [[0, 0, 9, 0]], { lw: 1.3 });
    c.fillStyle = '#0a1020'; c.fillRect(-2.4, 4, 4.8, 10); c.strokeStyle = '#dfeaff'; c.lineWidth = 1; c.strokeRect(-2.4, 4, 4.8, 10);
  });
  E.bollwerk = function (c, e, t, fl) {
    const w = e.block ? 0 : 1, d = Math.max(0, Math.min(0.1, t - (e.opT === undefined ? t : e.opT))); e.opT = t; e.op = e.op === undefined ? w : e.op + (w - e.op) * (1 - Math.pow(0.84, d * 60));   // je Zeit, nicht je Bild
    const o = e.op, S = SP.game.S;
    flame(c, 'bollwerk', 0, -12, 0.8, 0.8, t); art.put(c, 'bollwerk-b', 0, 0, 0, 1, 1, fl);
    glow(c, 0, 0, 4 + 5 * o, o > 0.5 ? '#ffffff' : C.bollwerk, 0.9);
    c.save(); c.translate(2 + 7 * o, 0); c.rotate(-0.5 * o); art.put(c, 'bollwerk-s', 0, 0, 0, 1, 1, fl); c.restore();
    c.save(); c.translate(-2 - 7 * o, 0); c.rotate(0.5 * o); art.put(c, 'bollwerk-s', 0, 0, 0, -1, 1, fl); c.restore();
    if (e.block) {   // geschlossen: Lichtnaht; ein Treffer prallt sichtbar ab
      const hit = e.blockT > S.t; c.strokeStyle = '#eaf4ff'; c.lineWidth = hit ? 3 : 1.3; c.globalAlpha = hit ? 1 : 0.75;
      c.beginPath(); c.moveTo(0, -20); c.lineTo(0, 22); c.stroke(); if (hit) { c.beginPath(); c.arc(0, 0, 25, 0, TAU); c.stroke(); } c.globalAlpha = 1;
    }
  };

  /* Spalter „Zwilling“: zwei gezackte Hälften, zusammengehalten von Plasma */
  const HALF = [1.5, 20, 7, 8, 14, 14, 19, -4, 14, -9, 11, -18, 5, -8, 1.5, -15, 4, -6, 1, 0, 4, 7];
  art.part('spalter-h', 21, 23, function (c) {
    body(c, HALF, C.spalter, [[[7, 8, 14, 14, 19, -4, 10, -1], 0.36], [[10, -1, 19, -4, 14, -9, 11, -18, 5, -8], 0.62], [[1.5, 20, 7, 8, 10, -1, 4, 7], 0.5]], [[10, -1, 19, -4], [10, -1, 7, 8], [10, -1, 5, -8]], { mirror: false, lw: 1.5 });
  });
  E.spalter = function (c, e, t, fl, b) {
    const s = 1.4 + 1.1 * Math.sin(e.t * 5);
    glow(c, 0, -8, 7, '#eaffc8', 0.8); glow(c, 0, 2, 8, C.spalter, 0.9); glow(c, 0, 11, 6, '#eaffc8', 0.8);
    art.put(c, 'spalter-h', s, 0, 0.03 * s, b > 0 ? 1 - 0.35 * b : 1, 1, fl); art.put(c, 'spalter-h', -s, 0, -0.03 * s, b < 0 ? -1 - 0.35 * b : -1, 1, fl);
  };
  art.part('scherbe', 13, 14, function (c) {
    body(c, [0, 12, 7, 1, 9, -6, 2, -10, -3, -5, -7, -8, -5, 2], C.scherbe, [[[0, 12, 7, 1, 0, -1], 0.7], [[7, 1, 9, -6, 2, -10, 0, -1], 0.42], [[-5, 2, 0, 12, 0, -1, -7, -8], 0.28]], null, { mirror: false, lw: 1.3 });
  });
  E.scherbe = function (c, e, t, fl) { art.put(c, 'scherbe', 0, 0, 0, 1, 1, fl); };

  /* Brutschiff „Qualle“: gewölbte Glocke, Brutschächte, nachlaufende Energiefäden (Schmuck, nicht treffbar) */
  art.part('brutschiff', 32, 27, function (c) {
    const p = mir([0, -24, 12, -22, 22, -13, 28, 1, 26, 9, 20, 5, 15, 12, 9, 7, 4, 13, 0, 9]);
    body(c, p, C.brutschiff, [[[0, -24, 12, -22, 9, -8, 0, -9], 0.66], [[12, -22, 22, -13, 28, 1, 17, -1, 9, -8], 0.46], [[0, -9, 9, -8, 17, -1, 28, 1, 26, 9, 20, 5, 15, 12, 9, 7, 4, 13, 0, 9], 0.24]], [[0, -9, 9, -8], [9, -8, 17, -1], [17, -1, 28, 1], [9, -8, 12, -22]], { lw: 1.8 });
    dots(c, '#f8dcff', [[6, -17], [14, -13], [20, -6]], 1.3);
    c.fillStyle = '#12021a'; for (let s = -1; s <= 1; s += 2) { c.beginPath(); c.ellipse(s * 13, 2, 6, 4.4, s * 0.35, 0, TAU); c.fill(); c.strokeStyle = C.brutschiff; c.lineWidth = 1.2; c.stroke(); }
  });
  E.brutschiff = function (c, e, t, fl) {
    c.lineCap = 'round'; c.strokeStyle = C.brutschiff;
    for (let i = 0; i < 6; i++) {
      const x = -20 + i * 8; c.globalAlpha = 0.42; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, 6);
      for (let k = 1; k <= 5; k++) c.lineTo(x * (1 - 0.04 * k) + Math.sin(e.t * 2.6 + i * 0.8 - k * 0.9) * k * 1.3, 6 + k * (5.4 + (i % 2) * 1.6));
      c.stroke();
    }
    c.globalAlpha = 1; const p = 1 + 0.045 * Math.sin(e.t * 2.6);
    art.put(c, 'brutschiff', 0, 0, 0, p, 2 - p, fl);
    for (let s = -1; s <= 1; s += 2) glow(c, s * 13, 2, 5 + 9 * (e.open || 0), e.open > 0 ? '#ffffff' : C.brutschiff, 0.75);
  };

  /* Stachel „Nadel“: Flossen gespreizt beim Zielen, angelegt im Sturz */
  art.part('stachel-b', 7, 25, function (c) {
    body(c, mir([0, 23, 2.8, 8, 4.8, -4, 3.4, -14, 0, -17]), C.stachel, [[[0, 23, 2.8, 8, 0, 8], 0.8], [[0, 8, 2.8, 8, 4.8, -4, 0, -4], 0.5], [[0, -4, 4.8, -4, 3.4, -14, 0, -17], 0.32]], [[0, -4, 4.8, -4]], { lw: 1.3 });
  });
  art.part('stachel-f', 13, 12, function (c) { body(c, [0, 4, 11, -8, 8, 1, 0, 9], C.stachel, [[[0, 4, 11, -8, 6, 1], 0.6]], null, { mirror: false, lw: 1.2, base: 0.25 }); });
  E.stachel = function (c, e, t, fl) {
    const o = e.mode ? 0 : Math.min(1, 0.35 + (e.aimT || 0));
    flame(c, 'stachel', 0, -14, 0.8, e.mode ? 2.2 : 0.8, t);
    art.put(c, 'stachel-f', 3, -6, 0.95 - 0.95 * o, 1, 1, fl); art.put(c, 'stachel-f', -3, -6, -0.95 + 0.95 * o, -1, 1, fl);
    art.put(c, 'stachel-b', 0, 0, 0, 1, 1, fl);
  };

  /* Geschütz: Achteck-Sockel auf Gelände, drehbares Doppelrohr */
  art.part('geschuetz-s', 16, 16, function (c) {
    const p = []; for (let i = 0; i < 8; i++) p.push(Math.cos(i * TAU / 8 + 0.39) * 13, Math.sin(i * TAU / 8 + 0.39) * 13);
    body(c, p, C.geschuetz, [[[0, -14, 14, -14, 14, 0, 0, 0], 0.36], [[0, 0, 14, 0, 14, 14, 0, 14], 0.2]], [[0, 0, 12, 5], [0, 0, 5, 12], [0, 0, 12, -5], [0, 0, 5, -12]], { lw: 1.7 });
  });
  art.part('geschuetz-r', 24, 9, function (c) {   // Rohr nach rechts
    for (let s = -1; s <= 1; s += 2) { c.fillStyle = tone(C.geschuetz, 0.36); c.strokeStyle = mix(C.geschuetz, '#ffffff', 0.25); c.lineWidth = 1.1; c.fillRect(2, s * 3.4 - 1.9, 18, 3.8); c.strokeRect(2, s * 3.4 - 1.9, 18, 3.8); }
    body(c, [-7, 0, -4, -6.5, 5, -6.5, 8, 0, 5, 6.5, -4, 6.5], C.geschuetz, [[[-7, 0, -4, -6.5, 5, -6.5, 8, 0], 0.6]], null, { mirror: false, lw: 1.2, base: 0.35 });
    lamp(c, 0, 0, 3.6, C.geschuetz);
  });
  E.geschuetz = function (c, e, t, fl) {
    art.put(c, 'geschuetz-s', 0, 0, 0, 1, 1, fl); if (!e.arm) art.put(c, 'geschuetz-r', 0, 0, e.ang || 0, 1, 1, fl);
    if (!e.arm && e.fireT < 0.45 && e.y > 20 && e.y < V.H * 0.8) glow(c, Math.cos(e.ang) * 21, Math.sin(e.ang) * 21, 7, '#ffffff', 1);
  };

  /* Randgeschütz: Luke in Wand oder Bildrand, daraus fährt ein gepanzerter Kopf an einem Arm; Teil zeigt nach rechts, am rechten Rand gespiegelt */
  art.part('randgeschuetz-s', 34, 17, function (c) {
    body(c, [-32, -6, -13, -6, -7, -14, 4, -14, 13, -6, 13, 6, 4, 14, -7, 14, -13, 6, -32, 6], C.randgeschuetz, [[[-7, -14, 4, -14, 13, -6, 13, 0, -9, 0], 0.62], [[-9, 0, 13, 0, 13, 6, 4, 14, -7, 14], 0.3], [[-32, -6, -13, -6, -13, 0, -32, 0], 0.4]],
      [[-13, -6, -13, 6], [-19, -6, -19, 6], [-25, -6, -25, 6]], { mirror: false, lw: 1.7 });
  });
  art.part('randgeschuetz-r', 24, 9, function (c) {   // Rohr nach rechts
    body(c, [-8, -5.5, 5, -5.5, 9, -3, 21, -3, 21, 3, 9, 3, 5, 5.5, -8, 5.5], C.randgeschuetz, [[[-8, -5.5, 5, -5.5, 9, -3, 21, -3, 21, 0, -8, 0], 0.8]], [[16, -3, 16, 3]], { mirror: false, lw: 1.3, base: 0.35 });
    lamp(c, 0, 0, 4, C.randgeschuetz);
  });
  art.part('randgeschuetz-l', 9, 24, function (c) {   // Lukenrahmen, sitzt auf Wand oder Bildrand
    body(c, [-7, -22, 1, -22, 6, -17, 6, 17, 1, 22, -7, 22], C.randgeschuetz, [[[-7, -22, 1, -22, 6, -17, 6, 0, -7, 0], 0.5]], null, { mirror: false, lw: 1.5, base: 0.3 });
    c.fillStyle = '#05070d'; c.fillRect(-3, -14, 7, 28);
  });
  art.part('randgeschuetz-k', 6, 9, function (c) { body(c, [-4, -7, 4, -7, 4, 7, -4, 7], C.randgeschuetz, [[[-4, -7, 4, -7, 4, 0, -4, 0], 0.7]], null, { mirror: false, lw: 1.1, base: 0.45 }); });   // Klappe
  for (let n = 1; n <= 2; n++) art.part('randgeschuetz-d' + n, 19, 18, function (c) {   // Schadensstufen: Risse, dann aufgerissene Panzerung
    if (n > 1) { c.fillStyle = '#12060a'; c.strokeStyle = '#ff7a2e'; c.lineWidth = 1.4; [[-8, -14, 5, -15, 2, -7, -4, -5], [1, 15, 12, 9, 6, 4, -1, 7], [-15, -7, -10, -7, -12, 0, -16, 2]].forEach(function (p) { art.path(c, p); c.fill(); c.stroke(); }); }
    [['#05070d', 3.6], [n > 1 ? '#ffd08a' : '#ff9a3d', 1.6]].forEach(function (q) {
      c.strokeStyle = q[0]; c.lineWidth = q[1]; c.beginPath(); c.moveTo(-8, -10); c.lineTo(-4, -5); c.lineTo(-7, 0); c.lineTo(-2, 4); c.moveTo(5, -12); c.lineTo(8, -6); c.lineTo(5, -2);
      if (n > 1) { c.moveTo(-7, 10); c.lineTo(-2, 4); c.lineTo(4, 6); c.lineTo(11, 3); c.moveTo(8, -6); c.lineTo(12, -1); } c.stroke();
    });
  });
  /* Zerstört im Bosskampf (js/game/druck-boss.js): ausgebrannte Luke mit verbogenen Klappen und glühendem Rest */
  art.part('randwrack', 20, 25, function (c) {
    body(c, [-7, -22, 1, -22, 6, -15, 3, -8, 7, 2, 4, 12, 6, 17, 1, 22, -7, 22], '#7a6872', [[[-7, -22, 1, -22, 6, -15, 3, -8, -7, -8], 0.5]], null, { mirror: false, lw: 1.6, base: 0.25 });
    c.fillStyle = '#05070d'; c.beginPath(); c.moveTo(-5, -14); c.lineTo(4, -11); c.lineTo(3, 0); c.lineTo(6, 6); c.lineTo(3, 14); c.lineTo(-5, 13); c.fill();
    c.strokeStyle = '#ff7a2e'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(4, -11); c.lineTo(3, 0); c.lineTo(6, 6); c.lineTo(3, 14); c.stroke();
    c.strokeStyle = '#6d5a62'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -3); c.lineTo(9, 1); c.lineTo(13, 7); c.stroke();
  });
  gfx.TER.randwrack = function (c, b, t) { const k = Math.min(1, b.t / 0.25); glow(c, b.x - b.s * 8, b.y, 20, '#ff7a2e', (0.4 + 0.15 * Math.sin(t * 3 + b.y)) * k); art.put(c, 'randwrack', b.x - b.s * 8, b.y, 0, -b.s * 1.25, 1.15, 0); };
  E.randgeschuetz = function (c, e, t, fl) {
    const k = e.q > e.ein && e.n > 0 ? Math.min(1, (e.q - e.ein) / e.warn) : 0, a = e.ang || 0, m = e.s > 0 ? -1 : 1, auf = e.auf === undefined ? 1 : e.auf, x = e.wand === undefined ? -22 * m : (e.wand - e.x) / (e.z || 1);
    const v = Math.min(1, auf / 0.2), f = Math.max(0, Math.min(1, (auf - 0.15) / 0.3)), u = e.aus === undefined ? 1 : e.aus, hp = e.hp / e.maxhp;
    art.put(c, 'randgeschuetz-l', x, 0, 0, m * v, 1, 0);
    if (u <= 0) { for (let i = -1; i <= 1; i += 2) art.put(c, 'randgeschuetz-k', x, i * (7 + 15 * f), 0, m * v, 1 - 0.4 * f, 0); if (auf > 0.1) glow(c, x + 4 * m, 0, 4 + 6 * f, C.randgeschuetz, 0.4 + 0.6 * f); return; }
    for (let i = -1; i <= 1; i += 2) art.put(c, 'randgeschuetz-k', x, i * 22, 0, m, 0.6, 0);
    /* der Arm schiebt sich aus der Luke: Kopf und Arm wachsen von ihr aus auf volle Größe */
    c.save(); c.translate(x + m * (22 * u - 3 * fl), 0); c.scale(0.25 + 0.75 * u, 0.55 + 0.45 * u);
    art.put(c, 'randgeschuetz-s', 0, 0, 0, m, 1, fl);
    art.put(c, 'randgeschuetz-r', 0, 0, a, 1, 1, fl);
    if (hp < 0.66) art.put(c, 'randgeschuetz-d' + (hp < 0.33 ? 2 : 1), 0, 0, 0, m, 1, 0);
    c.restore();
    if (u < 1) return;
    if (k > 0) glow(c, Math.cos(a) * 21, Math.sin(a) * 21, 5 + 8 * k, C.randgeschuetz, 0.4 + 0.6 * k);
  };
  /* Elster (Diebin): Bumerang mit zwei Greifern, die Beute hängt sichtbar darunter */
  if (C.elster) {
    art.part('elster', 24, 16, function (c) {
      body(c, mir([0, 8, 5, 3, 21, 9, 22, 2, 10, -8, 3, -7, 0, -11]), C.elster, [[[5, 3, 21, 9, 22, 2, 10, -8], 0.4], [[0, 8, 5, 3, 3, -7, 0, -11], 0.72], [[5, 3, 21, 9, 12, 0], 0.62]], [[10, -8, 12, 5]], { lw: 1.4 });
      dots(c, '#ffd84d', [[17, 5], [12, 3]], 1.2);
    });
    art.part('elster-g', 6, 9, function (c) { c.strokeStyle = '#eef2ff'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(0, -7); c.lineTo(4, 0); c.lineTo(1, 7); c.stroke(); });
    E.elster = function (c, e, t, fl, b) {
      const o = e.loot ? 0 : 0.35 + 0.2 * Math.sin(e.t * 6);
      flame(c, 'elster', -8, -5, 0.5, 0.9, t); flame(c, 'elster', 8, -5, 0.5, 0.9, t);
      art.put(c, 'elster-g', 5, 12, -o, 1, 1, fl); art.put(c, 'elster-g', -5, 12, o, -1, 1, fl); art.bank(c, 'elster', b, fl);
      if (e.loot) { const d = SP.PICKUPS[e.loot.type]; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * TAU / 6) * 8, 17 + Math.sin(i * TAU / 6) * 8); c.closePath(); gfx.neon(c, d.color, 1.6, 0.35); art.put(c, gfx.beuteBild(e.loot.type), 0, 17, 0, 0.62, 0.62, 0); }
    };
  }
  /* Hüter: Ring mit drei Speichen um einen ruhigen Kern; Lichtfäden zu den Geschützten zeichnet gfx/enemies.js */
  if (C.hueter) {
    art.part('hueter-r', 20, 20, function (c) {
      c.lineWidth = 5.2; c.strokeStyle = tone(C.hueter, 0.3); c.beginPath(); c.arc(0, 0, 14.5, 0, TAU); c.stroke();
      c.lineWidth = 1.4; c.strokeStyle = mix(C.hueter, '#ffffff', 0.2); c.beginPath(); c.arc(0, 0, 17.2, 0, TAU); c.moveTo(11.8, 0); c.arc(0, 0, 11.8, 0, TAU); c.stroke();
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3 - Math.PI / 2; c.save(); c.rotate(a); body(c, [4, -2, 12, -3.4, 18, 0, 12, 3.4, 4, 2], C.hueter, [[[4, -2, 12, -3.4, 18, 0, 4, 0], 0.7]], null, { mirror: false, lw: 1.1, base: 0.4 }); c.restore(); }
    });
    E.hueter = function (c, e, t, fl) { art.put(c, 'hueter-r', 0, 0, e.t * 0.9, 1, 1, fl); glow(c, 0, 0, 7 + 1.5 * Math.sin(e.t * 4), '#d8fff4', 1); };
  }
  /* Koppler: Spulenknoten mit gegenläufigen Bügeln; den Lichtbogen zeichnet gfx/enemy-shots.js */
  if (C.koppler) {
    art.part('koppler-r', 18, 18, function (c) {
      for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * TAU / 4); body(c, [6, -4, 14, -7, 16, 0, 14, 7, 6, 4, 9, 0], C.koppler, [[[6, -4, 14, -7, 16, 0, 9, 0], 0.62]], null, { mirror: false, lw: 1.3, base: 0.3 }); c.restore(); }
    });
    art.part('koppler-b', 10, 10, function (c) { c.fillStyle = tone(C.koppler, 0.3); c.beginPath(); c.arc(0, 0, 7.4, 0, TAU); c.fill(); c.strokeStyle = mix(C.koppler, '#ffffff', 0.3); c.lineWidth = 1.4; c.stroke(); lamp(c, 0, 0, 5.4, '#b8d0ff'); });
    E.koppler = function (c, e, t, fl) { art.put(c, 'koppler-r', 0, 0, e.solo ? e.t * 9 : e.t * 1.5 * (e.side || 1), 1, 1, fl); art.put(c, 'koppler-b', 0, 0, 0, 1, 1, fl); };
  }
  /* Netzknoten der Arachne */
  if (C.knoten) {
    art.part('knoten', 13, 13, function (c) {
      const p = []; for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + TAU / 24, r = i % 2 ? 6 : 10.5; p.push(Math.cos(a) * r, Math.sin(a) * r); }
      body(c, p, C.knoten, [[[0, -11, 11, -11, 11, 0, 0, 0], 0.5]], null, { lw: 1.3 }); lamp(c, 0, 0, 5, C.knoten);
    });
    E.knoten = function (c, e, t, fl) { art.put(c, 'knoten', 0, 0, e.t * 1.2, 1, 1, fl); };
  }
})();
