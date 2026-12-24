/* Wilde Eigenschaften ab Stufe 7 im Flug (Werte und Texte: js/model/wild.js). w.wild trägt nur das Profil einer Spielerwaffe.
   Kettenreaktionen laufen über S.blasts (glied = wievieltes Glied) und enden spätestens nach w.wild.glieder Gliedern. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, Q = SP.WILD, K = SP.SIZE, TAU = Math.PI * 2;
  const rand = function (a, b) { return a + SP.rng() * (b - a); };
  const hat = function (w, t) { return w && w.wild && w.wild[t] ? w.wild : null; };

  /* Durchschlag: das Geschoss wächst mit jedem durchschlagenen Gegner, höchstens auf das 2,6-Fache */
  function wachsen(b) {
    const q = hat(b.w, 'durch'); if (!q) return;
    if (!b.r0) b.r0 = b.r;
    b.r = Math.min(b.r0 * 2.6, b.r + b.r0 * (0.15 + 0.35 * q.k));
  }

  /* Explosion: o ist in einer Explosion der Waffe w mit Schaden d gestorben und explodiert als Glied glied */
  function nachknall(w, o, d, glied) {
    const S = G.S, q = hat(w, 'expl');
    if (!q || glied > q.glieder || o.boss || voll(S)) return;
    S.blasts.push({ t: S.t + 0.1, x: o.x, y: o.y, r: Math.max(Q.knallMin, w.explode) * (0.8 + 0.4 * q.k), dmg: d * (0.7 + 0.5 * q.k), color: w.color, burn: w.burn, w: w, glied: glied });
  }
  /* Eis: ein Gefrorener ist gestorben; die Scherben frieren die Nachbarn an */
  function zerspringen(e) {
    const S = G.S, w = e.eisW, q = hat(w, 'kalt'), n = (e.eisG || 0) + 1;
    if (!q || n > q.glieder || e.haltBy !== 'eis' || !(e.haltT > 0) || voll(S)) return;
    S.blasts.push({ t: S.t + 0.08, x: e.x, y: e.y, r: 55 + 45 * q.k, dmg: w.dps * (0.05 + 0.1 * q.k), color: '#bff3ff', burn: 0, w: w, glied: n, eis: SP.ZUSTAND.kalt.voll * (0.45 + 0.6 * q.k) });
  }
  function voll(S) { let n = 0; for (const q of S.blasts) if (q.glied) n++; return n >= Q.knall; }
  /* Ein Glied bricht los (aufgerufen aus updateBlasts) */
  function glied(q) {
    const S = G.S, t = Math.floor(S.t * 10);
    if (S.wildT !== t) { S.wildT = t; S.wildN = 0; }
    if (S.wildN++ < Q.zeigen) {
      if (q.eis) { FX.ring(q.x, q.y, q.r, q.color, 0.3, { lw: 3 }); FX.pop(q.x, q.y, q.color); }
      else FX.blast(q.x, q.y, q.r, { color: q.color, rb: q.w.rb });
      SP.audio.play('boom');
    }
    for (const o of S.enemies) {
      if (o.dead || o.y < -o.r || !sys.near(o, q.x, q.y, q.r)) continue;
      if (q.eis && !o.boss) { sys.chill(o, q.eis, q.w); o.eisG = q.glied; }   // vor dem Schaden: wer dabei einfriert und stirbt, zerspringt auch
      sys.damage(o, q.dmg * (o.boss ? Q.boss : 1), false);
      if (o.dead) { if (!q.eis) nachknall(q.w, o, q.dmg, q.glied + 1); }
      else if (q.burn) { o.burn = Math.max(o.burn, q.burn); o.burnT = 3; }
    }
  }

  /* Splitter: jeder Schuss zerspringt beim ersten Einschlag einmal in zwei bis drei kleine; ab Stufe 9 zerspringen die noch einmal */
  function splittern(b, e) {
    const S = G.S, q = hat(b.w, 'streu');
    if (b.zerlegt || (!q && !b.splitter)) return;
    b.zerlegt = true;
    if (b.splitter === 1) return;
    let da = 0; for (const x of S.pb) if (x.splitter && !x.dead) da++;
    const n = b.splitter ? 2 : q.k > 0.6 ? 3 : 2, a0 = Math.atan2(b.vy, b.vx), d = b.dmg * (b.splitter ? 0.35 : (0.3 + 0.4 * q.k) / n);
    for (let i = 0; i < n && da < Q.splitter; i++, da++) {
      const a = a0 + ((i + 0.5) / n - 0.5) * 2.4 + rand(-0.2, 0.2), sp = rand(330, 430), l = b.splitter ? 0.28 : 0.3 + 0.2 * q.k;
      S.pb.push({ x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, form: 'bullet', dmg: d, n: 1, r: 2.2 * K.shot, z: K.shot, pierce: 0, hit: [e], life: l, max: l, burn: b.burn, explode: 0,
        color: b.color, c2: b.c2, c3: b.c3, rb: b.rb, ph: rand(0, TAU), crit: b.crit, splitter: b.splitter ? 1 : q.k > 0.6 ? 2 : 1 });
    }
  }

  /* Schwarm: ohne Ziel kreist das Geschoss ums Schiff; taucht eines auf, stürzen alle Kreisenden auf dasselbe. ziel = nächster Gegner oder null.
     Liefert das Ziel, das gilt, oder false, solange das Geschoss kreist */
  function schwarm(b, ziel, dt) {
    const S = G.S, w = b.w, q = hat(w, 'such'), p = S.p;
    if (!q || b.splitter) return ziel;
    if (!ziel) {
      if (S.over || p.dead) return null;
      if (w.kreisT !== S.t) { w.kreisT = S.t; w.kreisN = w.kreisI || 0; w.kreisI = 0; }
      const max = Math.min(Q.kreis, Math.max(3, Math.round(w.rate * w.shown * (1 + 2.5 * q.k))));
      if (!b.kreist && (w.kreisN >= max || w.kreisI >= max)) return null;
      if (!b.kreist) { b.kreist = true; b.tempo = Math.sqrt(b.vx * b.vx + b.vy * b.vy); }
      const i = w.kreisI++, a = S.t * 2.6 + i * TAU / Math.max(1, w.kreisN), R = (46 + 9 * (i % 2)) * K.ship;
      const dx = Math.max(6, Math.min(W - 6, p.x + Math.cos(a) * R)) - b.x, dy = p.y + Math.sin(a) * R - b.y, l = Math.sqrt(dx * dx + dy * dy) || 1, v = Math.min(620, l * 9);
      b.vx = dx / l * v; b.vy = dy / l * v; b.life += dt; b.age += dt;
      return false;
    }
    if (b.kreist) {   // Sturz
      if (!w.sturz || w.sturz.dead || w.sturz.y < 0) w.sturz = ziel;
      const dx = w.sturz.x - b.x, dy = w.sturz.y - b.y, l = Math.sqrt(dx * dx + dy * dy) || 1;
      b.kreist = false; b.sturz = w.sturz; b.homing = 9; b.vx = dx / l * b.tempo; b.vy = dy / l * b.tempo;
    }
    return b.sturz && !b.sturz.dead ? b.sturz : ziel;
  }

  /* Pendel: kehrt oben um und schwingt weit zurück; trifft dabei jeden noch einmal */
  function umkehren(b) {
    const S = G.S, q = hat(b.w, 'pendel');
    if (!q || b.rueck || b.vy >= 0 || b.y > 4 || b.x < 0 || b.x > W) return;
    let da = 0; for (const x of S.pb) if (x.rueck && !x.dead) da++;
    if (da >= Q.rueck) return;
    const A = W / 2 * (0.45 + 0.55 * q.k), m = Math.max(A, Math.min(W - A, b.x));
    b.rueck = { A: A, m: m, ph: Math.asin(Math.max(-1, Math.min(1, (b.x - m) / A))) }; b.vy = Math.min(330, -b.vy * 0.8); b.vx = 0; b.hit = null; b.dmg *= 0.6; b.life = b.max = 4;
  }
  function zurueck(b, dt) { const q = b.rueck, x = b.x; q.ph += 3.4 * dt; b.vx = dt > 0 ? (q.m + Math.sin(q.ph) * q.A - x) / dt : 0; }

  /* Aufladen: vor dem Schuss zieht die Ladung kleine Gegner auf ihre Schusslinie; die Zeit dafür fehlt der nächsten Ladung nicht */
  function sog(w, dt) {
    const S = G.S, q = w.wild, x0 = S.p.x + w.mx * K.ship, y0 = S.p.y + w.my * K.ship, X = SP.STOSS.stoss;
    if (!(w.sogT > 0)) {
      w.sogD = w.sogT = 0.18 + 0.12 * q.k; w.sogA = sys.fireAngle(w, x0, y0);
      const f = 210; FX.ring(x0 + Math.cos(w.sogA) * f, y0 + Math.sin(w.sogA) * f, 14, w.color, w.sogD, { r0: 90 + 80 * q.k, lw: 3 }); FX.ring(x0, y0, 8, w.color, w.sogD, { r0: 46, lw: 2 });
    }
    const cs = Math.cos(w.sogA), sn = Math.sin(w.sogA), d = Math.min(dt, w.sogT), v = (200 + 380 * q.k) * d;
    for (const e of S.enemies) {
      if (e.dead || e.boss || e.y < 0 || e.def.solid || e.def.rand || e.def.r > X.mitte || e.def.guard || e.hold > S.t) continue;
      const dx = e.x - x0, dy = e.y - y0, t = dx * cs + dy * sn; if (t < 60) continue;
      const qx = -(dx - cs * t), qy = -(dy - sn * t), l = Math.sqrt(qx * qx + qy * qy); if (l < 3 || l > 130 + 90 * q.k) continue;
      const m = Math.min(l, v * (e.elite || e.def.r > X.klein ? 0.5 : 1)), nx = Math.max(e.r, Math.min(W - e.r, e.x + qx / l * m)), ny = e.y + qy / l * m;
      if (S.ter.length && sys.terrainHit(nx, ny, e.r * 0.7)) continue;
      if (e.x0 !== undefined) e.x0 += nx - e.x;
      if (e.cy !== undefined) e.cy += ny - e.y;
      e.x = nx; e.y = ny;
    }
    w.sogT -= dt;
    return w.sogT <= 0;
  }
  Object.assign(sys, { wildHat: hat, wachsen: wachsen, nachknall: nachknall, zerspringen: zerspringen, glied: glied, splittern: splittern, schwarm: schwarm, umkehren: umkehren, zurueck: zurueck, sog: sog });
})();
