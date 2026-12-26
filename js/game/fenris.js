/* Fenris in Mission 5: der Kettenhund (Werte: SP.FENRIS, Bild: js/gfx/fenris.js, Ton: kette… in js/audio.js). Nur mit L.kette, sonst gilt AI.fenris aus bosses-end.js.
     1 Angekettet  steht zwischen zwei Pfeilern, zerrt, schießt mäßig. Der Satz: Er wirft sich nach vorn, die Ketten reißen ihn zurück; danach hängt er offen in ihnen
     2 Eine Kette  schwingt am letzten Pfeiler durchs Feld (danach wieder offen) und schlägt mit der losgerissenen Kette zu; das Ausholen ist die Ansage
     3 Frei        jagt durchs Feld und zieht beide Ketten hinter sich her; bleiben sie am Pfeiler hängen, ist er noch einmal offen
   Ketten sind Punktreihen mit fester Gliedlänge (Verlet), gerechnet in der Simulation und ohne Zufall. Eine gespannte Kette ist ein Ziel (Gegner fenriskette): Treffer
   auf ihr zählen mal F.kette.mal für den Boss. Gerissen wird nach dem Leben des Bosses; so bleibt niemand hängen, der nur den Rumpf trifft. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, AI = G.BOSS_AI, Z = SP.SIZE.boss, F = SP.FENRIS, K = F.kette;
  const DOWN = Math.PI / 2, TAU = Math.PI * 2, Q = G.bossKit, cap = Q.cap, toward = Q.toward, an = sys.ansage, ab = sys.abstand;
  const wurzel = function (x, y) { return Math.sqrt(x * x + y * y); }, weich = function (u) { u = cap(u, 0, 1); return u * u * (3 - 2 * u); }, wrap = function (a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

  SP.ENEMIES.fenriskette = { name: 'Fenris Chain', hp: 60, r: 14, speed: 0, ai: 'bossteil', credits: 1, color: '#ffb27a', solid: 'teil', mech: true, rang: 0.8,
    treffer: function (o, d) { if (!o.von) return d; if (!o.von.dead) { const k = o.kette; k.treff += d; k.blitz = G.S.t; o.von.kh.teil = k; sys.damage(o.von, d * K.mal); o.von.kh.teil = null; } return 0; },
    nah: function () { } };   // die Berührung rechnet beruehrt()

  /* ---------- Ketten ---------- */
  const pfeiler = function (k) { return [k.s < 0 ? F.pfeiler.x : W - F.pfeiler.x, F.pfeiler.y]; };
  function schelle(e, k) { const c = Math.cos(e.dreh), s = Math.sin(e.dreh), x = k.s * 36 * Z, y = -30 * Z; return [e.x + x * c - y * s, e.y + x * s + y * c]; }
  function kette(e, s) {
    const k = { s: s, fest: true, haken: 0, X: [], Y: [], A: [], B: [], L: 0, glut: 0, treff: 0, blitz: -9, straff: 0, ruhe: 0, o: null, geist: [] }, p = pfeiler(k), q = schelle(e, k);
    for (let i = 0; i < K.n; i++) { const u = i / (K.n - 1); k.X.push(q[0] + (p[0] - q[0]) * u); k.Y.push(q[1] + (p[1] - q[1]) * u); k.A.push(k.X[i]); k.B.push(k.Y[i]); }
    k.o = sys.spawnBrood('fenriskette', p[0], p[1] + 20); Object.assign(k.o, { von: e, kette: k, z: 1, mvx: 0, mvy: 0 });
    return k;
  }
  /* Ein Schritt: Punkte laufen aus, dann ziehen die Glieder sie auf Länge. Punkt 0 hängt am Schiff, der letzte am Pfeiler (fest oder eingehakt). */
  function seil(k, dt, bx, by, zx, zy) {
    const n = K.n, l = k.L / (n - 1), f = Math.exp(-(zx ? 2.2 : 1.1) * dt);
    for (let i = 1; i < n; i++) { const x = k.X[i], y = k.Y[i]; k.X[i] += (x - k.A[i]) * f + (zx || 0) * dt * dt; k.Y[i] += (y - k.B[i]) * f + zy * dt * dt; k.A[i] = x; k.B[i] = y; }
    const p = k.fest || k.haken ? pfeiler(k) : null, h = k.fest ? 1 : k.haken;
    for (let r = 0; r < 16; r++) {
      k.X[0] = bx; k.Y[0] = by; if (p) { k.X[n - 1] += (p[0] - k.X[n - 1]) * h; k.Y[n - 1] += (p[1] - k.Y[n - 1]) * h; }
      for (let i = 1; i < n; i++) {
        const dx = k.X[i] - k.X[i - 1], dy = k.Y[i] - k.Y[i - 1], d = wurzel(dx, dy) || 1, m = (d - l) / d, a = i === 1 ? 0 : 0.5, b = i === 1 ? 1 : 0.5;
        k.X[i - 1] += dx * m * a; k.Y[i - 1] += dy * m * a; k.X[i] -= dx * m * b; k.Y[i] -= dy * m * b;
      }
    }
    if (p && h >= 1) { k.X[n - 1] = p[0]; k.Y[n - 1] = p[1]; }
  }
  /* Haltung im Kettenschlag: t Sekunden nach dem Ausholen. Die Spitze läuft hinterher und holt am Ende auf. */
  function haltung(k, q, bx, by, z) {
    const n = K.n, L = k.L0 + (q.L - k.L0) * weich(z * 1.7), l = L / (n - 1); k.L = L; k.X[0] = bx; k.Y[0] = by;
    for (let i = 1; i < n; i++) {
      const u = i / (n - 1), g = weich((z - u * F.schlag.folge) / (1 - F.schlag.folge)), a = q.a0 - q.s * 0.9 * u * (1 - g) + (q.a1 - q.a0) * g;
      k.X[i] = k.X[i - 1] + Math.cos(a) * l; k.Y[i] = k.Y[i - 1] + Math.sin(a) * l;
    }
  }
  const funken = function (x, y, n, v, col) { for (let i = 0; i < n; i++) { const a = i * 2.4 + x; FX.part(FX.SPARK, x, y, Math.cos(a) * v * (0.4 + (i % 5) / 6), Math.sin(a) * v * (0.4 + (i % 4) / 5), 0.3 + (i % 3) * 0.12, { drag: 3, c: i % 3 ? col : '#ffffff' }); } };
  const laut = function (name, vol) { SP.audio.play(name, { vol: vol || 1 }); };

  /* Berührt die Kette das Schiff? Ein Treffer je Pause; ab = erster Punkt, der zählt (am Rumpf gilt der Rumpf). */
  function beruehrt(e, k, ab, dmg, hit, wer) {
    const S = G.S, p = S.p; if (k.ruhe > S.t || p.dead || S.over || p.inv > 0 || p.skill === 'phase' || p.skill === 'schild') return false;
    const r = K.dick + 8 * SP.SIZE.ship;
    for (let i = ab; i < K.n; i++) {
      const x = k.X[i - 1], y = k.Y[i - 1], dx = k.X[i] - x, dy = k.Y[i] - y, u = cap(((p.x - x) * dx + (p.y - y) * dy) / (dx * dx + dy * dy || 1), 0, 1), ex = p.x - x - dx * u, ey = p.y - y - dy * u;
      if (ex * ex + ey * ey > r * r) continue;
      k.ruhe = S.t + K.pause; const vx = k.X[i] - k.A[i], l = wurzel(ex, ey) || 1; funken(p.x, p.y, 14, 260, '#ffb27a'); laut('kette', 0.8);
      sys.hurt(dmg * S.L.dmgMul, { wer: wer, hit: hit }, ex / l + cap(vx / 4, -1, 1), ey / l); return true;
    }
    return false;
  }
  function reiss(e, k) {
    if (!k.fest) return;
    k.fest = false; k.stumpf = true; k.L *= 0.8; if (k.o) k.o.dead = k.o.gone = true;
    const p = pfeiler(k), m = K.n - 4; for (let i = 1; i < K.n; i++) { const u = i / K.n; k.A[i] = k.X[i] + k.s * 7 * u; k.B[i] = k.Y[i] - 5 * u * Math.sin(i); }   // das Ende peitscht los
    FX.boom(k.X[m], k.Y[m], '#ffb27a', 2, 18); FX.ring(k.X[m], k.Y[m], 120, '#ffe0b8', 0.5); funken(k.X[m], k.Y[m], 26, 420, '#ff9a4a'); funken(p[0], p[1], 14, 300, '#ff9a4a');
    G.S.shake = Math.max(G.S.shake, 14); laut('ketteReisst'); k.glut = 0;
  }

  /* ---------- Bewegung ---------- */
  function fahr(e, tx, ty, v, acc, dt) {
    const dx = tx - e.x, dy = ty - e.y, l = wurzel(dx, dy) || 1, w = Math.min(v, l * 4.5); zieh(e, dx / l * w, dy / l * w, acc, dt);
  }
  /* Nähert sein Tempo dem Ziel (vx, vy) mit höchstens acc je Sekunde und bewegt ihn */
  function zieh(e, vx, vy, acc, dt) {
    let ux = vx - e.gvx, uy = vy - e.gvy; const m = wurzel(ux, uy), c = acc * dt;
    if (m > c) { ux *= c / m; uy *= c / m; } e.gvx += ux; e.gvy += uy; e.x += e.gvx * dt; e.y += e.gvy * dt;
  }
  /* Hält den Boss in der Reichweite seiner Ketten; liefert, wie hart er hineinfällt (Pixel je Sekunde) */
  function halt(e) {
    let hart = 0;
    e.kh.k.forEach(function (k) {
      if (!k.fest && !k.haken) return; const p = pfeiler(k), q = schelle(e, k), dx = q[0] - p[0], dy = q[1] - p[1], d = wurzel(dx, dy); if (d <= k.L) return;
      const nx = dx / d, ny = dy / d, v = e.gvx * nx + e.gvy * ny; e.x -= nx * (d - k.L); e.y -= ny * (d - k.L); if (v > 0) { e.gvx -= nx * v; e.gvy -= ny * v; if (v > hart) hart = v; k.zug = v; }
    });
    if (hart > 20) e.ruckT = G.S.t;   // hier hält ihn die Kette (js/tests/bossbahn.js)
    return hart;
  }
  const bug = function (e, w) { const d = (w || 46) * Z; return [e.x - Math.sin(e.dreh) * d, e.y + Math.cos(e.dreh) * d]; };
  const blick = function (e, dt, tempo) { const p = G.S.p; e.dreh = toward(e.dreh, cap((e.x - p.x) / 420, -0.32, 0.32), (tempo || 1.6) * dt); };
  /* Der Ruck: Ketten straff, Splitter aus der Bugklappe, danach offen */
  function ruck(e, q) {
    const S = G.S, m = bug(e, 30), a = sys.vorhalt(m[0], m[1], F.vor.v), g = SP.rng() < 0.5 ? -1 : 1, h = (F.vor.splitter - 1) / 2;
    S.shake = Math.max(S.shake, 13); e.ruckT = S.t; laut('ketteRuck'); FX.ring(e.x, e.y, 90, '#ffd9b0', 0.35);
    e.kh.k.forEach(function (k) { if ((k.fest || k.haken) && k.zug > 60) { k.straff = 1; for (let i = 2; i < K.n; i += 3) funken(k.X[i], k.Y[i], 4, 170, '#ffb27a'); } k.zug = 0; });
    if (e.arr && !S.p.dead) for (let i = -h; i <= h; i++) if (i !== g) sys.salvo(e.arms[1].w, m[0], m[1], a + i * F.vor.schritt, { n: 1, sp: F.vor.v, r: 5, hit: null });
    e.gvx *= -0.25; e.gvy = -60; q.st = 2; q.t = 0; q.ruhe = F.wund.sek[e.phase - 1]; if (e.arr) e.wund = { bis: S.t + q.ruhe, x: F.wund.x };
  }

  /* ---------- Angriffe: e.satz = { art, st 0 Ansage · 1 läuft · 2 offen, t } ---------- */
  const ART = {
    /* Satz in die Kette; in Phase 3 haken die losen Ketten vorher ein */
    vor: function (e, q, dt) {
      const p = G.S.p, H = V.H;
      if (!q.sek) { q.sek = an(e, F.vor.warn, 'voll'); sys.ansageTon(q.sek, 0.4); laut('kette', 0.4); }
      if (q.st === 0) {
        q.a = cap(Math.atan2(p.y - e.y, p.x - e.x), DOWN - 0.45, DOWN + 0.45); e.dreh = toward(e.dreh, q.a - DOWN, 4 * dt); e.glut = cap(q.t / q.sek, 0, 1);
        fahr(e, W / 2 - Math.cos(q.a) * 20, H * F.ort - 42, 260, 1200, dt); if (q.haken) e.kh.k.forEach(function (k) { k.haken = Math.min(1, k.haken + dt * 4); k.L = toward(k.L, e.kh.fest, 500 * dt); });
        if (q.t >= q.sek) { q.st = 1; q.t = 0; laut('ketteSatz', 0.8); }
      } else if (q.st === 1) {
        zieh(e, Math.cos(q.a) * F.vor.tempo, Math.sin(q.a) * F.vor.tempo, 4200, dt);
        if (halt(e) > 150 || q.t > 1.1) ruck(e, q);
      } else return offen(e, q, dt);
    },
    /* Pendel um den letzten Pfeiler */
    schwung: function (e, q, dt) {
      const k = e.kh.k.filter(function (k) { return k.fest; })[0]; if (!k) { e.satz = null; return; }
      const p = pfeiler(k), R = k.L; if (!q.sek) { q.sek = an(e, F.schwung.warn, 'voll'); q.b = F.schwung.von; q.w = 0; sys.ansageTon(q.sek, 0.4); laut('kette', 0.4); }
      const wo = function (b) { return [p[0] - k.s * Math.sin(b) * R, p[1] + Math.cos(b) * R + 20]; };
      if (q.st === 0) {
        const z = wo(q.b); fahr(e, z[0], z[1], 420, 1800, dt); halt(e); e.dreh = toward(e.dreh, -k.s * 0.75, 3 * dt); q.da = q.da || wurzel(z[0] - e.x, z[1] - e.y) < 26 || q.t > 1.3; e.glut = cap(q.t / q.sek, 0, 1);
        if (q.da && q.t >= q.sek) { q.st = 1; q.t = 0; laut('ketteSatz', 0.8); }
      } else if (q.st === 1) {
        q.w = Math.min(F.schwung.tempo / R, q.w + 5 * dt); q.b -= q.w * dt; const z = wo(q.b); zieh(e, (z[0] - e.x) * 12, (z[1] - e.y) * 12, 4200, dt);
        e.dreh = toward(e.dreh, k.s * 0.35, 2 * dt); k.straff = Math.max(k.straff, 0.6);
        if (q.b <= F.schwung.bis) { k.zug = 400; ruck(e, q); }
      } else return offen(e, q, dt);
    },
    /* Schlag mit der losen Kette: heben (Ansage), dann von der Seite des Schiffs quer über das Feld */
    schlag: function (e, q, dt) {
      const p = G.S.p, H = V.H, k = e.kh.k.filter(function (k) { return !k.fest; })[0], S = G.S;
      if (!q.sek) { q.sek = an(e, F.schlag.warn, 'voll'); q.s = p.x < W / 2 ? -1 : 1; k.L0 = H * K.ruhe * 0.95; k.V = k.X.map(function (x, i) { return [x - k.X[0], k.Y[i] - k.Y[0]]; }); k.geist.length = 0; sys.ansageTon(q.sek, 0.5); laut('kette', 0.7); }
      if (q.st === 0) {
        fahr(e, W / 2 - q.s * 26, H * F.schlag.y, 260, 900, dt); halt(e); const b = schelle(e, k);
        if (q.t < q.sek * 0.55) { const a = Math.atan2(p.y - b[1], p.x - b[0]); q.a1 = a + q.s * F.schlag.ueber; q.L = Math.min(H * F.schlag.max, wurzel(p.x - b[0], p.y - b[1]) + F.schlag.mehr); q.a0 = DOWN - q.s * (DOWN + F.schlag.hoch); }
        e.dreh = toward(e.dreh, q.s * 0.3, 1.4 * dt); e.glut = cap(q.t / q.sek, 0, 1); const u = weich(q.t / (q.sek * 0.75));
        haltung(k, q, b[0], b[1], 0); for (let i = 1; i < K.n; i++) { k.X[i] = b[0] + k.V[i][0] * (1 - u) + (k.X[i] - b[0]) * u; k.Y[i] = b[1] + k.V[i][1] * (1 - u) + (k.Y[i] - b[1]) * u; k.A[i] = k.X[i]; k.B[i] = k.Y[i]; }
        k.glut = u; if (q.t >= q.sek) { q.st = 1; q.t = 0; laut('kettePeitsche'); }
      } else if (q.st === 1) {
        const b = schelle(e, k), z = q.t / F.schlag.dauer, z0 = (q.t - dt) / F.schlag.dauer; fahr(e, W / 2 + q.s * 30, H * F.schlag.y, 260, 900, dt); halt(e); e.dreh = toward(e.dreh, -q.s * 0.3, 3 * dt);
        k.geist.unshift([k.X.slice(), k.Y.slice()]); if (k.geist.length > 5) k.geist.pop();
        for (let i = 1; i < K.n; i++) { k.A[i] = k.X[i]; k.B[i] = k.Y[i]; }
        for (let j = 1; j <= 4; j++) { haltung(k, q, b[0], b[1], z0 + (z - z0) * j / 4); if (!q.traf && z < 1.05) q.traf = beruehrt(e, k, 3, F.schlag.dmg, { wk: 'fenrisKette', push: 1 }, 'Fenris Chain'); }
        if (z >= 1 && !q.knall) { q.knall = 1; const x = k.X[K.n - 1], y = k.Y[K.n - 1]; funken(x, y, 18, 320, '#ffb27a'); FX.ring(x, y, 70, '#ffe0b8', 0.3); S.shake = Math.max(S.shake, 9); laut('ketteRuck', 0.6); k.ruhe = S.t + 0.5; }
        if (z >= 1.1) { q.st = 2; q.t = 0; k.geist.length = 0; }
      } else { k.L = toward(k.L, H * K.ruhe, 420 * dt); steht(e, dt); if (q.t > 0.7) e.satz = null; }
    },
    /* Jagd durchs Feld: Er dreht den Bug in Fahrtrichtung, die Ketten folgen seiner Bahn */
    jagd: function (e, q, dt) {
      const p = G.S.p, H = V.H;
      if (!q.sek) {
        q.sek = an(e, F.jagd.warn, 'voll'); sys.ansageTon(q.sek, 0.5); const s = p.x < W / 2 ? -1 : 1, i = e.kh.runde % 2;   // s = Seite des Schiffs
        q.wp = i ? [[W / 2 - s * 120, H * 0.3], [W / 2 - s * 110, H * 0.58], [W / 2 + s * 120, H * 0.6], [W / 2 + s * 110, H * 0.2], [W / 2 - s * 60, H * 0.42], [W / 2, H * F.ort]]
          : [[null, H * 0.69], [W / 2 - s * 130, H * 0.5], [W / 2 - s * 60, H * 0.16], [W / 2 + s * 130, H * 0.32], [null, H * 0.64], [W / 2, H * F.ort]];
        q.i = 0; q.h = e.dreh + DOWN; q.u = 0; q.v = 0;
      }
      if (q.st === 0) { fahr(e, e.x, H * F.ort - 40, 200, 900, dt); blick(e, dt, 4); q.h = e.dreh + DOWN; e.glut = cap(q.t / q.sek, 0, 1); if (q.t >= q.sek) { q.st = 1; q.t = 0; laut('ketteSatz'); } return; }
      const z = q.wp[q.i]; if (z[0] === null) z[0] = cap(p.x, 70, W - 70);
      const dx = z[0] - e.x, dy = z[1] - e.y; q.v = Math.min(F.jagd.tempo, q.v + 1500 * dt); q.h += cap(wrap(Math.atan2(dy, dx) - q.h), -F.jagd.dreh * dt, F.jagd.dreh * dt); q.u += dt;
      zieh(e, Math.cos(q.h) * q.v + Math.max(0, 60 - e.x) * 14 - Math.max(0, e.x - W + 60) * 14, Math.sin(q.h) * q.v, 4200, dt); e.dreh = wrap(q.h - DOWN);
      if (dx * dx + dy * dy < 62 * 62 || q.u > 1.5) { q.i++; q.u = 0; laut('kette', 0.5); if (q.i >= q.wp.length) { e.satz = null; e.t2 = 0.7; } }
    }
  };
  /* Offen in den Ketten hängen; danach zurück an den Platz */
  function offen(e, q, dt) {
    e.offen = Math.min(1, e.offen + dt * 6); e.dreh = toward(e.dreh, Math.sin(q.t * 5) * 0.08, 1.2 * dt); fahr(e, e.x + (W / 2 - e.x) * 0.5, e.y - 30, 70, 700, dt); halt(e);
    if (q.t < q.ruhe) return;
    if (q.haken) e.kh.k.forEach(function (k) { k.haken = 0; k.straff = 1; funken(k.X[K.n - 1], k.Y[K.n - 1], 8, 240, '#ffb27a'); });
    e.satz = null;
  }
  /* An seinem Platz: zerrt an den Ketten */
  function steht(e, dt) {
    const H = V.H, ph = e.phase, w = e.w; blick(e, dt);
    fahr(e, W / 2 + Math.sin(w * (ph === 1 ? 1.5 : 0.9)) * [18, 84, 60][ph - 1], H * F.ort + (ph === 1 ? Math.max(0, Math.sin(w * 2.3)) * 16 : Math.sin(w * 1.7) * 14), 240, 900, dt); halt(e);
    if (ph === 1 && Math.sin(w * 2.3) > 0.97 && e.zerr !== Math.floor(w * 2.3 / TAU)) { e.zerr = Math.floor(w * 2.3 / TAU); laut('kette', 0.25); }
  }
  const FOLGE = ['schlag', 'schwung', 'schlag'];

  function bereit(e) {
    const H = V.H, p = pfeiler({ s: 1 }), y = H * K.fest - 30 * Z - p[1], x = p[0] - W / 2 - 36 * Z;
    e.dreh = 0; e.x = W / 2; e.y = -80; e.gvx = 0; e.gvy = 0; e.w = 0; e.arr = 0; e.satz = null; e.glut = e.offen = 0; e.kh = { k: [], fest: wurzel(x, y), runde: 0, folge: 0, teil: null, t: -1, sum: [0, 0, 0] };
    e.kh.k = [kette(e, -1), kette(e, 1)]; e.kh.k.forEach(function (k) { k.L = e.kh.fest; });
    e.def = Object.assign({}, e.def, { treffer: einmal }); G.S.ter.push({ kind: 'fenpfeiler', e: e, t: 0, frei: true });
  }
  /* Ein Angriff, der im selben Bild Rumpf und Kette trifft, zählt nur mit dem größeren von beiden */
  function einmal(e, d) {
    const q = e.kh, i = q.teil ? q.k.indexOf(q.teil) + 1 : 0, s = q.sum; if (q.t !== G.S.t || q.woher !== sys.woher) { q.t = G.S.t; q.woher = sys.woher; s[0] = s[1] = s[2] = 0; }
    const alt = Math.max(s[0], s[1], s[2]); s[i] += d; return Math.max(0, s[i] - alt);
  }
  function hund(e, dt) {
    const S = G.S, H = V.H;
    Q.ready(e, function () { bereit(e); });
    const kh = e.kh; if (!(dt > 0)) return; e.w += dt; e.glut = Math.max(0, e.glut - dt * 2.5); if (!e.satz || e.satz.st !== 2) e.offen = Math.max(0, e.offen - dt * 4);
    if (!e.arr) {   // Auftritt: Er stürzt herein, bis die Ketten ihn halten
      const q = kh.auf || (kh.auf = { t: 0, st: 1 }); q.t += dt;
      if (q.st === 1) { e.gvy = 620; e.y += e.gvy * dt; if (halt(e) > 150) ruck(e, q); } else { fahr(e, W / 2, H * F.ort, 130, 700, dt); if (q.t > 1) { e.arr = 1; e.w = 0; e.t1 = 0.6; e.t2 = 3.2; } }
    } else {
      if (Q.phase(e, F.phasen, 0, -20)) {
        if (e.satz) { e.satz = null; kh.k.forEach(function (k) { k.haken = 0; k.geist.length = 0; }); } e.wund = null;
        const l = kh.k.slice().sort(function (a, b) { return b.treff - a.treff; }); let n = 0; kh.k.forEach(function (k) { if (!k.fest) n++; });
        l.forEach(function (k) { if (k.fest && n < e.phase - 1) { n++; reiss(e, k); } }); if (e.phase === 2) { e.t2 = 1.7; kh.k.forEach(function (k) { if (k.fest) k.L = H * K.lang; }); } else e.t2 = 1.3;
      }
      const ph = e.phase, q = e.satz; e.t1 -= dt; e.t2 -= dt;
      if (q) { q.t += dt; ART[q.art](e, q, dt); if (!e.satz) { e.t2 = Math.max(e.t2, ph === 1 ? F.takt.vor - 1.5 : ph === 2 ? F.takt.gross - 1.3 : 0.7); e.t1 = Math.max(e.t1, 0.5); } }
      else {
        steht(e, dt);
        if (ph === 1) {
          if (e.t1 <= 0 && !(e.burst > 0)) { e.t1 = ab(e, F.takt.salve, 0.7); const m = bug(e); e.ziel = sys.vorhalt(m[0], m[1], 190); e.burst = 3; e.bt = 0; }
          Q.burst(e, dt, 0.14, function () { const m = bug(e); for (let s = -1; s <= 1; s += 2) sys.salvo(e.arms[0].w, m[0], m[1], e.ziel + s * 0.07, { n: 1, sp: 190, r: 5 }); });
        } else if (e.t1 <= 0) { e.t1 = F.takt.faecher; const m = bug(e); sys.salvo(e.arms[1].w, m[0], m[1], sys.vorhalt(m[0], m[1], 170) + (SP.rng() < 0.5 ? 0.14 : -0.14), { n: 5, arc: 1.15, sp: 165, r: 5.5 }); }
        if (e.t2 <= 0 && !(e.burst > 0) && !S.p.dead) {
          if (ph === 1) e.satz = { art: 'vor', st: 0, t: 0 };
          else if (ph === 2) e.satz = { art: FOLGE[kh.folge++ % FOLGE.length], st: 0, t: 0 };
          else { const jagd = kh.folge3 !== 'jagd'; kh.folge3 = jagd ? 'jagd' : 'vor'; if (jagd) kh.runde++; e.satz = { art: kh.folge3, st: 0, t: 0, haken: !jagd }; }
        }
      }
    }
    ketten(e, dt);
    const c = Math.cos(e.dreh), s = Math.sin(e.dreh); sys.setHits(e, [[0, 6], [0, 42], [-30, -34], [30, -34]].map(function (h, i) { return [h[0] * c - h[1] * s, h[0] * s + h[1] * c, [34, 20, 20, 20][i]]; }));
  }
  function ketten(e, dt) {
    const S = G.S, kh = e.kh, f = e.hp / e.maxhp, a = e.phase === 1 ? 1 : F.phasen[e.phase - 2], b = F.phasen[e.phase - 1] || 0, leid = kh.k.slice().sort(function (x, y) { return y.treff - x.treff; });
    kh.k.forEach(function (k) {
      const q = schelle(e, k); k.straff = Math.max(0, k.straff - dt * 1.6);
      if (k.fest || k.haken) seil(k, dt, q[0], q[1], 0, 520);
      else if (!(e.satz && e.satz.art === 'schlag' && e.satz.st < 2)) { if (e.phase > 2) k.L = toward(k.L, V.H * K.schlepp, 400 * dt); else if (!e.satz) k.L = toward(k.L, V.H * K.ruhe, 400 * dt); seil(k, dt, q[0], q[1], k.s * 60 * Math.sin(e.w * 2.1) + 0.01, 90); }
      if (k.fest) {   // die Kette, die als nächste reißt, glüht mit dem Schaden dieser Phase
        const dran = leid.filter(function (x) { return x.fest; })[0] === k; k.glut = toward(k.glut, dran ? cap((a - f) / (a - b), 0, 1) : 0.1, dt * 0.8);
        if (dran && k.glut > 0.45) { k.fk = (k.fk || 0) - dt; if (k.fk <= 0) { k.fk = 0.5 - 0.35 * k.glut; const i = 3 + Math.floor(S.t * 7) % (K.n - 5); funken(k.X[i], k.Y[i], 3, 120, '#ff9a4a'); } }
        const o = k.o, m = K.n >> 1; o.x = k.X[m]; o.y = k.Y[m]; o.mvx = o.mvy = 0; const l = []; for (let i = 2; i < K.n - 1; i++) l.push([k.X[i] - o.x, k.Y[i] - o.y, K.ziel]); sys.setHits(o, l);
      } else if (!k.haken) { if (!(e.satz && e.satz.art === 'schlag')) k.glut = toward(k.glut, 0, dt); if (!e.dead && !(e.satz && e.satz.art === 'schlag' && e.satz.st < 2)) beruehrt(e, k, 3, K.dmg, { push: 1 }, 'Fenris Chain'); }
    });
  }

  /* Pfeiler und Ketten bleiben nach seinem Ende im Feld: Die Ketten fallen, solange der Kampf noch zu sehen ist */
  G.TER.fenpfeiler = { step: function (b, dt) {
    if (!b.e.dead || !(dt > 0)) return; b.t += dt;
    b.e.kh.k.forEach(function (k) { k.geist.length = 0; k.haken = 0; seil(k, dt, k.X[0], Math.min(V.H + 200, k.Y[0] + 220 * dt * Math.min(1, b.t)), 0.01, 260); });
  } };

  /* Für die Ausweichprobe (js/tests/ansage.js): alles, woran das Schiff hängen bleibt, als Kreise; angesagt seit dem Beginn des laufenden Angriffs */
  G.TER.fenpfeiler.gefahr = function (b, sieh, R) {
    const e = b.e, q = e.satz, l = []; if (e.dead || !e.hits) return l;
    if (q) { sieh(q); if (q.st === 1) e.hits.forEach(function (h) { l.push({ k: 'g', q: q, x: e.x + h[0], y: e.y + h[1], r: h[2] + R, a: sieh(q) }); }); }
    e.kh.k.forEach(function (k) { if (k.fest || k.haken || (q && q.art === 'schlag' && q.st !== 1)) return; for (let i = 3; i < K.n; i++) for (let j = 0; j < 2; j++) l.push({ k: 'g', q: q || k, x: k.X[i] - (k.X[i] - k.X[i - 1]) * j / 2, y: k.Y[i] - (k.Y[i] - k.Y[i - 1]) * j / 2, r: K.dick + R, a: q ? sieh(q) : undefined }); });
    return l;
  };

  const frei = AI.fenris;
  AI.fenris = function (e, dt) { if (G.S.L.kette) hund(e, dt); else frei(e, dt); };

  /* Simulations-Pilot: aus dem Bogen des Schlags, weg von schleifenden Ketten und aus dem Weg, den der Bug zeigt (die nächsten 0,8 s) */
  const weg = [];
  function voraus(e, kh) {
    const q = e.satz, p = G.S.p; if (kh.vt === G.S.t) return weg; kh.vt = G.S.t; weg.length = 0; if (!q || q.st > 1 || !q.sek) return weg;
    if (q.art === 'vor') { if (q.st || q.t > q.sek * 0.4) for (let i = 1; i < 6; i++) { const y = Math.min(V.H * K.fest, e.y + i * 50); weg.push([e.x + (y - e.y) / Math.tan(q.a || DOWN), y]); } }
    else if (q.art === 'schwung') { const k = kh.k.filter(function (k) { return k.fest; })[0], z = pfeiler(k); if (q.st) for (let i = 1; i < 6; i++) { const b = Math.max(F.schwung.bis, q.b - i * 0.2); weg.push([z[0] - k.s * Math.sin(b) * k.L, z[1] + Math.cos(b) * k.L + 20]); } }
    else if (q.art === 'jagd' && q.wp) {
      let x = e.x, y = e.y, h = q.h, i = q.i; for (let n = 1; n < 9 && i < q.wp.length; n++) { const z = q.wp[i], dx = (z[0] === null ? cap(p.x, 70, W - 70) : z[0]) - x, dy = z[1] - y; if (dx * dx + dy * dy < 62 * 62) { i++; continue; } h += cap(wrap(Math.atan2(dy, dx) - h), -F.jagd.dreh * 0.1, F.jagd.dreh * 0.1); x += Math.cos(h) * F.jagd.tempo * 0.1; y += Math.sin(h) * F.jagd.tempo * 0.1; weg.push([x, y]); }
    }
    return weg;
  }
  const kosten = G.huelle('umfeldCost', function (x, y, wach) {
    let c = kosten(x, y, wach); const e = G.S.boss, kh = e && !e.dead && e.kh; if (!kh) return c;
    for (const z of voraus(e, kh)) { const dx = x - z[0], dy = y - z[1], d = dx * dx + dy * dy; if (d < 78 * 78) { c += 170 - Math.sqrt(d) * 0.8; break; } }
    const q = e.satz && e.satz.art === 'schlag' && e.satz.st < 2 ? e.satz : null;
    kh.k.forEach(function (k) {
      if (k.fest || k.haken) return;
      if (q && q.a1 !== undefined) {
        if (q.st === 0 && q.t < (wach ? 0.3 : 0.55) * q.sek) return; const dx = x - k.X[0], dy = y - k.Y[0], a = Math.atan2(dy, dx), l = wurzel(dx, dy), o = q.s * wrap(q.a1 - a);   // o > 0: noch im Bogen
        if (o > -0.09 && l < q.L + 22) c += 90 + 40 * Math.min(1.5, o + 0.1) + Math.min(20, q.L + 22 - l) * 0.5; return;
      }
      let am = 0; for (let i = 3; i < K.n; i++) for (let j = 0; j < 5; j++) { const n = j * 8, r = 26 + j * 5, dx = x - k.X[i] - (k.X[i] - k.A[i]) * n, dy = y - k.Y[i] - (k.Y[i] - k.B[i]) * n; if (dx * dx + dy * dy < r * r) { am = Math.max(am, 120 - j * 18); break; } } c += am;
    });
    return c;
  });
})();
