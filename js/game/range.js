/* Schießstand der Werkstatt (SP.range): das Schiff feuert mit der echten Spiellogik auf Übungsziele – dieselben Schritte
   (sys.updatePlayer, updateShots, updateEnemies …) und dieselben Zeichenroutinen wie im Flug, nur mit eigenem Zustand und
   eigener Leinwand. Bedienung und Aussehen drumherum: js/ui/range.js.
   Abschottung: Zustand (SP.game.S), Spielfeldhöhe und Zufall (SP.rng) sind nur während eines Schritts bzw. eines Bildes
   ausgetauscht (inside). Der Zustand trägt test = true und wird nie abgerechnet: Spielstand, Beute, Statistik und Zeitraffer
   bleiben unberührt. Startet eine Mission, endet der Schießstand. Es läuft höchstens einer. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, gfx = SP.gfx, V = gfx.view, W = V.W, TAU = Math.PI * 2, KS = SP.SIZE.ship;   // Schiffsgröße wie im Flug (js/data/size.js)
  const R = SP.range = {};
  let S = null, O = null, cv = null, raf = 0, last = 0, seed = 1, bl = null, bg = null, oldQ = 2;

  function rng() { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function inside(fn) {
    const o = [G.S, V.H, V.bot, V.scale, SP.rng];
    G.S = S; V.H = O.H; V.bot = O.bot; V.scale = O.px; SP.rng = rng;
    try { return fn(); } finally { G.S = o[0]; V.H = o[1]; V.bot = o[2]; V.scale = o[3]; SP.rng = o[4]; }
  }

  /* ---------- Übungsziele ----------
     Echte Gegner mit ihren echten Lebenspunkten (Stärke der nächsten Mission), aber ohne eigenen Antrieb und ohne Feuer.
     Je Eintrag: Typ, Ort quer (Abstand zur Mitte) und Höhe (Anteil der Feldhöhe). */
  const TARGETS = {
    ziel: [['schuetze', 0, 0.26]],
    schwarm: [['drone', 0, 0.45], ['drone', -34, 0.38], ['drone', 34, 0.38], ['drone', -68, 0.31], ['drone', 68, 0.31], ['drone', 0, 0.31], ['drone', -34, 0.24], ['drone', 34, 0.24]],
    panzer: [['panzer', 0, 0.27]],
    schild: [['panzer', 0, 0.27, { teil: 2.5, nach: 1.5, rate: 0.6, pause: 2 }]],
    probe: [['drone', 0, 0.3], ['drone', -40, 0.2], ['drone', 40, 0.2]],   // für den kurzen Probeschuss
    nah: [['drone', 0, 0.34], ['drone', -44, 0.4], ['drone', 44, 0.4], ['drone', -24, 0.18], ['drone', 24, 0.18]]   // derselbe mit einer Stoßwelle: ein Schwarm
  };
  R.TARGETS = ['ziel', 'schwarm', 'panzer', 'schild'];
  /* Stoßwellen reichen nicht weit: Trägt das Schiff nur solche, stehen die Ziele so nah, dass die Front über sie hinwegrollt. */
  function setTargets() {
    const l = S.weapons, nah = l.length && l.every(function (w) { return w.form === 'front'; });
    const list = nah && O.target === 'probe' ? TARGETS.nah : TARGETS[O.target], tief = Math.min.apply(null, list.map(function (q) { return q[2]; }));
    const ab = nah ? Math.max(0, O.H - O.bot - l[0].reach * 0.72 - tief * O.H) : 0;
    list.map(function (q) { return [q[0], q[1], q[2] + ab / O.H, q[3]]; }).forEach(function (q, i) {
      const e = sys.spawnEnemy(q[0], W / 2 + q[1], O.still ? q[2] * O.H : -20 - 12 * i);
      e.def = Object.assign(Object.create(e.def), { ai: '', speed: 0, fire: null, split: null, schild: q[3] });
      e.homeX = W / 2 + q[1]; e.homeY = q[2] * O.H; e.fireT = 1e9;
    });
    O.wait = 0.8;
  }

  /* ---------- Öffnen und Schließen ----------
     o: canvas · w, h (Größe in CSS-Pixeln) · zoom (CSS-Pixel je Spieleinheit) · grow (Größe des Schiffs gegenüber dem Flug)
        foot = so viele CSS-Pixel bleiben unter dem Schiff frei (Waffenknöpfe)
        weapon = eine Waffe ("id:stufe…") oder weglassen für die ganze Bewaffnung des Schiffs · target · auto = Sekunden, nach
        denen es von selbst endet (Superwaffen lösen dann auch von selbst aus) · done = Rückruf danach · quality = Effektmenge 0–2
     Liefert false, wenn gerade ein Flug läuft. */
  R.open = function (o) {
    R.close();
    if (G.S || !o.canvas) return false;
    const lauf = SP.endlosMissionen(),   // im Lauf von null zählen seine Etappen
      id = SP.save.ship, st = SP.shipStats(id), next = (lauf === null ? SP.LEVELS[Math.min(SP.save.unlocked, SP.LEVELS.length) - 1] : SP.ENDLOS_REIHE[Math.min(lauf + 1, SP.ENDLOS_REIHE.length) - 1]) || {}, dpr = Math.min(gfx.quality.stufe().dichte, window.devicePixelRatio || 1);   // Qualitätsstufe „Sparsam": weniger Bildpunkte und Teilchen
    O = { w: o.w, h: o.h, zoom: o.zoom, grow: o.grow || 1, auto: o.auto || 0, done: o.done, target: o.target || 'ziel', weapon: o.weapon || null, wait: 0, still: true,
      H: o.h / o.zoom, bot: 24 * (o.grow || 1) + (o.foot || 0) / o.zoom, px: o.zoom * dpr };
    cv = o.canvas; cv.width = Math.round(o.w * dpr); cv.height = Math.round(o.h * dpr);
    seed = 20261; bg = null; oldQ = FX.q; FX.quality(Math.min(oldQ, o.quality === undefined ? 1 : o.quality));
    S = {};
    inside(function () {
      const L = { id: 'range', name: '', tint: '#4a5a9a', hpMul: next.hpMul || 1, dmgMul: 0, creditMul: 0, reward: 0, tempo: 1, waves: [] };
      S = G.S = G.makeState({ idx: 0, stufe: 1, L: L, st: st, shipId: id, test: true, queue: [], weapons: arms(st, id) });
      S.dropT = S.smallT = 1e9;
      S.wuchs = O.grow;
      const p = S.p; p.x = p.tx = W / 2; p.y = p.ty = O.H - O.bot;
      sys.initTerrain(); FX.reset(S, W, O.H);
      setTargets();
    });
    O.still = false;
    draw(true);
    return true;
  };
  /* Bewaffnung: eine einzelne Waffe sitzt in der Hauptfassung und feuert nach vorn, sonst alle in ihren Fassungen. Superwaffen beginnen geladen. */
  function arms(st, id) {
    const l = O.weapon ? SP.loadout([O.weapon], st, null, null, id, true) : SP.shipLoadout(st);
    l.forEach(function (w) { w.mx *= O.grow; w.my *= O.grow; if (w.charge) w.fireT = 0.25; });
    return l;
  }
  R.close = function () {
    cancelAnimationFrame(raf); raf = 0; gfx.buehne.ab();
    if (!S) return;
    S = O = null; cv = null; bg = null;
    if (!G.S) FX.clear();   // sonst gehört das Effektsystem schon dem neuen Flug
    FX.quality(oldQ);
    SP.audio.flags(false, true);
  };
  R.active = function () { return !!S; };
  R.state = function () { return S; };
  R.info = function () { return O && { weapon: O.weapon, target: O.target, auto: O.auto }; };

  /* ---------- Bedienung ---------- */
  R.run = function () { if (!S || raf) return; gfx.buehne.auf(cv, O.w / 2 - W / 2 * O.zoom, W * O.zoom, O.h); draw(); last = performance.now(); raf = requestAnimationFrame(frame); };
  R.setTarget = function (t) {
    if (!S || !TARGETS[t]) return;
    O.target = t; S.enemies = []; S.blasts = [];
    inside(setTargets);
  };
  /* andere Waffe (null = ganze Bewaffnung), ohne den Stand neu aufzubauen */
  R.setWeapon = function (k) {
    if (!S) return;
    O.weapon = k || null;
    inside(function () { S.weapons = arms(S.st, S.shipId); S.pb = []; S.beams = []; S.fronts = []; S.felder = []; S.bomben = []; S.rails = []; S.blasts = []; S.p.heat = 0; S.p.overheat = false; S.enemies = []; setTargets(); });
  };
  /* Knopf einer Waffe: Superwaffe auslösen, andere an- und ausschalten – wie im Flug */
  R.press = function (i) {
    const w = S && S.weapons[i];
    if (!w) return;
    if (w.charge) { if (w.ready && !S.p.overheat) w.trig = true; } else { w.on = !w.on; S.beams.length = 0; }
  };
  /* Schiff mit dem Finger verschieben (Weg in CSS-Pixeln) */
  R.drag = function (dx, dy) {
    if (!S) return;
    const p = S.p, half = Math.min(W / 2 - 14, O.w / O.zoom / 2 - 20);
    p.tx = SP.util.clamp(p.tx + dx / O.zoom * SP.FINGER, W / 2 - half, W / 2 + half);
    p.ty = SP.util.clamp(p.ty + dy / O.zoom * SP.FINGER, O.H * 0.5, O.H - O.bot);
  };

  /* ---------- Ablauf ---------- */
  R.step = function (dt) {
    if (!S || !(dt > 0)) return;
    inside(function () {
      S.t += dt;
      const over = O.auto && S.t > O.auto;
      S.enemies.forEach(function (e, i) {   // Ziele gleiten an ihren Platz und pendeln dort leicht
        if (e.haltT > 0) return;   // festgehalten oder gefroren
        const k = Math.min(1, 7 * dt);
        e.y += (e.homeY - e.y) * k; e.x += (e.homeX + Math.sin(S.t * 0.9 + i * 0.4) * (O.auto ? 5 : 16) - e.x) * k;
      });
      if (O.auto) S.weapons.forEach(function (w) { if (w.charge && w.ready && !over) w.trig = true; if (over) w.on = false; });
      if (!over || S.weapons.some(function (w) { return w.burstT > 0 || w.salvoN > 0; })) sys.updatePlayer(dt); else S.beams.length = 0;
      sys.updateBlasts(); sys.updateShots(dt); sys.updateEnemies(dt);
      for (const b of S.pb) if (b.dead && b.form === 'orb') FX.orbPop(b);
      FX.update(dt);
      for (const t of S.texts) { t.y -= 34 * dt; t.life -= dt; }
      S.pb = S.pb.filter(sys.alive); S.enemies = S.enemies.filter(sys.alive); S.texts = S.texts.filter(function (t) { return t.life > 0; });
      S.shake = 0; S.pickups.length = S.coins.length = 0;
      if (!S.enemies.length && !O.auto && (O.wait -= dt) <= 0) setTargets();
    });
  };
  function frame(ts) {
    raf = 0;
    if (!S) return;
    if (G.S || !cv.isConnected) { R.close(); return; }   // ein Flug hat begonnen oder die Ansicht wurde neu gebaut
    const dt = Math.min(0.033, Math.max(0, (ts - last) / 1000)); last = ts;
    R.step(FX.frameDt(dt));
    draw(O.auto && S.t > O.auto + 0.55);
    if (O.auto && S.t > O.auto + 0.55) { const f = O.done; R.close(); if (f) f(); return; }   // das letzte Bild bleibt stehen
    if (O.tick) O.tick(S);
    raf = requestAnimationFrame(frame);
  }
  R.onTick = function (fn) { if (O) O.tick = fn; };

  /* ---------- Zeichnen ---------- */
  /* Kulisse einmal vorgezeichnet: Schacht mit Leuchtstreifen, die zum Fluchtpunkt laufen */
  function backdrop() {
    const c = document.createElement('canvas'), w = c.width = cv.width, h = c.height = cv.height, x = c.getContext('2d'), col = SP.SHIPS[S.shipId].color;
    let g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0a1230'); g.addColorStop(0.45, '#050817'); g.addColorStop(1, '#03040b');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'lighter';
    const vy = -h * 0.25;
    for (let i = -6; i <= 6; i++) {   // Bodenlinien
      x.strokeStyle = 'rgba(90,130,255,' + (i % 3 ? 0.07 : 0.16) + ')'; x.lineWidth = Math.max(1, w / 400);
      x.beginPath(); x.moveTo(w / 2 + i * w * 0.02, vy); x.lineTo(w / 2 + i * w * 0.16, h); x.stroke();
    }
    for (let i = 0; i < 9; i++) { const q = i / 9, y = h * q * q; x.strokeStyle = 'rgba(90,130,255,' + (0.03 + 0.1 * q) + ')'; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
    [-1, 1].forEach(function (s) {   // Lichtleisten an den Wänden
      const x0 = w / 2 + s * w * 0.3, x1 = w / 2 + s * w * 0.56;
      g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(77,216,255,.02)'); g.addColorStop(1, 'rgba(77,216,255,.3)');
      x.strokeStyle = g; x.lineWidth = w / 60; x.beginPath(); x.moveTo(x0, 0); x.lineTo(x1, h); x.stroke();
      x.strokeStyle = 'rgba(200,240,255,.4)'; x.lineWidth = Math.max(1, w / 300); x.beginPath(); x.moveTo(x0, 0); x.lineTo(x1, h); x.stroke();
    });
    g = x.createRadialGradient(w / 2, h * 0.92, 0, w / 2, h * 0.92, w * 0.42);
    g.addColorStop(0, col + '55'); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    return c;
  }
  /* steht = das Bild bleibt ohne die Leuchtschicht stehen (Probefenster): sie wird eingebrannt */
  function draw(steht) {
    if (!S || !cv) return;
    const L = gfx.leucht, alt = L.feld; L.feld = cv;   // auch ein Standbild ohne Ausleihe zeichnet über die Schicht
    try { inside(function () { paint(steht); }); } finally { L.feld = alt; }
  }
  function paint(steht) {
    const u = cv.getContext('2d'), p = S.p, t = S.t, z = O.px, ox = cv.width / 2 - W / 2 * z;
    u.setTransform(1, 0, 0, 1, 0, 0); u.globalAlpha = 1; u.globalCompositeOperation = 'source-over';
    u.drawImage(bg || (bg = backdrop()), 0, 0);
    u.setTransform(z, 0, 0, z, ox, 0);
    const c = gfx.leucht.stift(u);   // Zeichenstift der WebGL-Schicht, sonst u selbst
    FX.drawBodies(c);
    gfx.drawRails(c, S, t); gfx.drawFelder(c, S, t);
    gfx.drawEnemies(c, t);
    gfx.drawAim(c); gfx.drawCharge(c, t);
    gfx.drawBomben(c, S);
    gfx.drawShip(c, S.shipId, p.x, p.y, O.grow * KS, t, p.bank);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    FX.drawSmoke(c);
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    gfx.leucht.deckeln(true); gfx.leucht.start(c);
    const mq = FX.muzzleShare(S.weapons, t);
    gfx.drawBeams(c, S, t);
    for (const w of S.weapons) if (w.mz > t) FX.drawMuzzle(c, w, p.x + w.mx * KS, p.y + w.my * KS, t, mq);
    gfx.drawFronts(c, S, t);
    for (const b of S.pb) gfx.drawShot(c, b, t);
    FX.draw(c, 0, p.x, p.y);
    gfx.leucht.ende(c); FX.drawRings(c); gfx.leucht.deckeln(false);
    gfx.clearTargets(c, t);
    gfx.drawElements(c, S, t);   // Eis und Elektro an den Zielen
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    gfx.clearHull(c, t, O.grow * KS);   // das Schiff bleibt vor dem Abschusslicht
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.textAlign = 'center';
    if (!O.auto) for (const x of S.texts) {
      c.globalAlpha = Math.min(1, x.life * 3); c.fillStyle = x.color; c.font = (x.big ? '700 15px' : '600 11px') + ' system-ui, sans-serif'; c.fillText(x.txt, x.x, x.y);
    }
    c.globalAlpha = 1;
    if (!gfx.leucht.fertig(SP.save.bloom ? gfx.buehne.feld(cv, ox, W * z, O.H * z) : cv, SP.save.bloom)) { if (SP.save.bloom) glow(u); }
    else if (steht) gfx.buehne.einbrennen(u, ox, W * z, O.H * z);
  }
  /* Leuchten: einmal stark verkleinert und weich zurückgelegt – die sparsame Fassung des Bloom aus render.js */
  function glow(c) {
    if (!bl) bl = [0, 1].map(function () { return document.createElement('canvas'); });
    let src = cv;
    bl.forEach(function (b, i) {
      const w = Math.max(2, cv.width >> (2 + i)), h = Math.max(2, cv.height >> (2 + i));
      if (b.width !== w || b.height !== h) { b.width = w; b.height = h; }
      b.getContext('2d').drawImage(src, 0, 0, w, h); src = b;
    });
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5;
    bl.forEach(function (b) { c.drawImage(b, 0, 0, cv.width, cv.height); });
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }

  /* Ein Flug beginnt: der Schießstand gibt Effektsystem und Ton vorher frei. */
  const start = G.start;
  G.start = function () { R.close(); return start.apply(this, arguments); };
})();
