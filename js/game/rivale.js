/* Nyx, der Rivale (Werte: js/data/rivale.js): eine KI für den Zwischengegner (G.AI.nyx, S.guard) und den Endgegner (G.BOSS_AI.nyx, S.boss).
   Ablauf (e.modus):  jagd   fliegt neben der Bahn des Spielers, weicht aus, feuert die leichten Waffen in Salven
                      laden  steht still und lädt eine schwere Waffe (e.schwer), danach
                      offen  Fenster: steht noch, nimmt mehr Schaden (e.wund) und weicht nicht aus
                      tarn   e.tarn = true: Die Zielsuche verliert ihn (sys.zielRang und alles, was sich ein Ziel merkt), nur jetzt lädt sein Schild. Er feuert nicht;
                             gezielte Treffer kommen an und verkürzen die Tarnung
                      auf    Treffer haben die Tarnung beendet: langes Fenster wie offen. Läuft sie ungestört ab, folgt statt dessen ein Überfall: laden mit e.jaeh (Zahl der schweren Schüsse), dabei feuern auch die leichten Waffen
                      flucht nur Zwischengegner: zieht nach oben ab, unverwundbar, die Etappe endet wie nach jedem Wächter
   Leichte Waffen laufen über sys.updateArm wie bei jedem Gegner, schwere hier (lange Ansage, eigener Schaden). e.mehr = Waffen der Phase; enemy-shots.js zeigt ihre Ansagen. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, Q = G.bossKit, B = SP.NYX, Z = SP.SIZE.ship, LOCK = SP.ARMS.lock;
  const cap = Q.cap, rand = SP.util.rand;

  function zeile(e, txt, farbe) { const halb = 12 + txt.length * 5.2; G.S.texts.push({ x: cap(e.x, halb, W - halb), y: e.y + 62, txt: txt, color: farbe || B.farbe, big: true, life: 1.5, t0: G.S.t }); }
  function einrichten(e, stufe) {
    e.made = e.type; e.nyx = true; e.z = Z; e.R = B.r; e.r = B.r * Z;
    sys.setHits(e, B.hits.map(function (h) { return h.slice(); }));
    e.alle = B.waffen.map(function (q) { const m = sys.armOf(q.id + ':' + stufe); m.q = q; m.schwer = !!q.vor; m.linie = !!q.linie; m.mx = q.x * Z; m.my = q.y * Z; if (q.sucht) m.hit = undefined; if (q.wk) m.hit = { wk: q.wk, push: 1 }; return m; });
    e.modus = 'jagd'; e.mt = 2; e.vx = 0; e.vy = 0; e.zx = W / 2; e.zy = 130; e.wegT = 0; e.dash = 0; e.ruheT = 1; e.sieht = 0; e.brennt = 0; e.spur = [{ m: null, gap: 0.6 }, { m: null, gap: 1.1 }]; e.dran = 0; e.schwerI = 0; e.seite = SP.rng() < 0.5 ? -1 : 1;
    sys.schildAn(e, { teil: B.schild, rate: 0, nach: 99, pause: 99, farbe: B.huelle, zart: 0.55, r: 33 * Z, bruch: function (e) { e.tarnRuhe = Math.min(e.tarnRuhe, B.tarn.bruch); } });   // Schild weg: bald sucht er die Tarnung
  }
  /* Verhalten K der neuen Phase */
  function phase(e, K) {
    e.K = K; e.mehr = e.alle.slice(0, K.waffen); e.leicht = e.mehr.filter(function (m) { return !m.schwer; }); e.schwere = e.mehr.filter(function (m) { return m.schwer; });
    if (e.tarnRuhe === undefined) e.tarnRuhe = K.tarn * 0.75;
  }
  function still(e) { e.mehr.forEach(function (m) { m.k = 0; m.n = 0; }); e.schwer = null; e.spur.forEach(function (s) { s.m = null; }); G.S.ebeams.forEach(function (b) { if (b.src === e) b.dead = true; }); }
  function modus(e, m, sek) { e.modus = m; e.mt = sek; }

  /* ---------- Flug ---------- */
  function wegpunkt(e) {
    const F = B.flug, p = G.S.p; e.wegT = rand(F.weg[0], F.weg[1]);
    if (SP.rng() < 0.55) e.seite = -e.seite;
    let x = p.x + e.seite * rand(F.neben[0], F.neben[1]);
    if (x < F.rand || x > W - F.rand) { e.seite = -e.seite; x = p.x + e.seite * rand(F.neben[0], F.neben[1]); }
    e.zx = cap(x, F.rand, W - F.rand); e.zy = rand(F.oben, V.H * F.tief);
  }
  /* Kommt ein Geschoss des Spielers nah vorbei? Liefert die Seite, zu der er ausweicht, sonst 0 */
  function gefahr(e) {
    const S = G.S, A = B.ausweichen, R = e.r * 0.8 + A.breit; let t0 = A.sieht, s = 0;
    for (const b of S.pb) {
      if (b.homing || b.dead) continue;
      const dx = e.x - b.x, dy = e.y - b.y, vx = b.vx - e.vx, vy = b.vy - e.vy, v2 = vx * vx + vy * vy, t = v2 > 1 ? (dx * vx + dy * vy) / v2 : -1;
      if (t <= 0 || t >= t0) continue;
      const qx = dx - vx * t, qy = dy - vy * t;
      if (qx * qx + qy * qy < R * R) { t0 = t; s = qx >= 0 ? 1 : -1; }
    }
    return s;
  }
  function imStrahl(e) {
    for (const b of G.S.beams) { const dx = e.x - b.x, dy = e.y - b.y, u = Math.cos(b.a), v = Math.sin(b.a), l = dx * u + dy * v; if (l > 0 && l < b.len + e.r && Math.abs(dx * v - dy * u) < b.half + e.r) return dx * v - dy * u >= 0 ? 1 : -1; }
    return 0;
  }
  function ausweichen(e, dt) {
    const A = B.ausweichen; e.ruheT -= dt; if (e.dash > 0) { e.dash -= dt; return; }
    const g = gefahr(e), s = imStrahl(e); e.sieht = g ? e.sieht + dt : 0; e.brennt = s ? e.brennt + dt : 0;
    if (e.ruheT > 0 || !(e.sieht > A.reakt || e.brennt > A.strahl)) return;
    let r = g || s; const F = B.flug; if (e.x + r * 80 < F.rand || e.x + r * 80 > W - F.rand) r = -r;
    e.dash = A.dauer; e.dashV = r; e.ruheT = e.K.ruhe; e.sieht = e.brennt = 0; e.wegT = Math.max(e.wegT, A.dauer + 0.1); e.zx = cap(e.x + r * 95, F.rand, W - F.rand); e.zy = e.y;
  }
  /* steht = er hält seinen Platz (Aufladen, Fenster, eingerasteter Strahl) */
  function flug(e, dt, steht) {
    const K = e.K, F = B.flug;
    if (steht) { e.zx = e.x; e.zy = e.y; e.dash = 0; }
    else { ausweichen(e, dt); if ((e.wegT -= dt) <= 0) wegpunkt(e); }
    let wx = (e.zx - e.x) / 0.16, wy = (e.zy - e.y) / 0.16; const v = K.tempo * (e.tarn ? 1.1 : 1), l = Math.sqrt(wx * wx + wy * wy) || 1; if (l > v) { wx *= v / l; wy *= v / l; }
    if (steht) wx = wy = 0;
    if (e.dash > 0) wx = e.dashV * K.tempo * B.ausweichen.mal;
    const k = Math.min(1, dt / (e.dash > 0 ? 0.04 : F.traege)); e.vx += (wx - e.vx) * k; e.vy += (wy - e.vy) * k;
    e.x = cap(e.x + e.vx * dt, 24, W - 24); e.y += e.vy * dt; e.mvx = e.vx; e.mvy = e.vy;
  }

  /* ---------- Waffen ---------- */
  function orte(e) { e.mehr.forEach(function (m) { m.x = e.x + m.mx; m.y = e.y + m.my; }); }
  function blick(e, dt) { if (G.S.p.dead) return; e.mehr.forEach(function (m) { if (m.k === 0 && !(m.n > 0)) m.a = sys.turn(m.a, sys.aimFrom(m.x, m.y), 3 * dt); }); }
  /* Leichte Waffen reihum, höchstens K.zugleich auf einmal; s.m = Waffe, die in dieser Spur gerade dran ist */
  function salven(e, dt, neu) {
    const S = G.S;
    for (let i = 0; i < e.spur.length; i++) {
      const s = e.spur[i]; s.gap -= dt;
      if (!s.m && neu && i < e.K.zugleich && s.gap <= 0 && !S.p.dead && S.eb.length <= B.voll) { const m = e.leicht[e.dran++ % e.leicht.length]; if (!e.spur.some(function (x) { return x.m === m; })) { s.m = m; m.t = 0; } }
      const m = s.m; if (!m) continue;
      e.arm = m; sys.updateArm(e, dt); e.arm = null;
      if (m.k === 0 && !(m.n > 0)) { s.m = null; s.gap = e.K.gap * rand(0.85, 1.15); }   // Salve vorbei (oder gerade nicht erlaubt)
    }
  }
  const frei = function (e) { return e.spur.every(function (s) { return !s.m; }); };
  /* Ein eingerasteter oder brennender Strahl hält ihn fest, sonst schwenkte er mit */
  function zielt(e) { return G.S.ebeams.some(function (b) { return b.src === e && b.t > b.warn * LOCK && b.t < b.warn + b.fire; }); }
  function schwer(e, m) {
    const q = m.q, vor = sys.ansage(null, q.vor * e.K.eile, 'voll');
    e.schwer = m; m.k = 0.001; m.dauer = vor; modus(e, 'laden', vor); sys.ansageTon(vor, 0.7);
    if (!m.gezeigt) { m.gezeigt = true; zeile(e, SP.MODULES[q.id].name.replace(/\u00AD/g, '').toUpperCase(), m.w.color); }   // einmal beim Namen: Das ist seine Beute
  }
  function feuern(e, m) {
    const S = G.S, q = m.q, n0 = S.eb.length;
    sys.salvo(m.w, m.x + Math.cos(m.a) * 14 * Z, m.y + Math.sin(m.a) * 14 * Z, m.a, { n: q.n, arc: q.arc || 0, sp: q.sp, r: q.r, hit: q.sucht ? null : m.hit });
    for (let i = n0; i < S.eb.length; i++) {
      const b = S.eb[i]; b.dmg = q.dmg * S.L.dmgMul;
      if (q.sucht) { const v = SP.buildWeapon(q.sucht.tempo + ':' + m.w.lvl, S.st).speed, a = Math.atan2(b.vy, b.vx); b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.homing = q.sucht.dreh; b.lead = q.sucht.zeit; b.nah = 0; }
      else b.homing = 0;
    }
    e.vx -= Math.cos(m.a) * 130; e.vy -= Math.sin(m.a) * 130;   // Rückstoß
    S.shake = Math.max(S.shake, 3); FX.ring(m.x, m.y, 34, m.w.color, 0.25); SP.audio.shot(m.w);
  }

  /* ---------- Tarnung und Fenster ---------- */
  function fenster(e, art, sek) { modus(e, art, sek); e.wund = { bis: G.S.t + sek, x: B.wund }; }
  function tarnen(e) {
    still(e); e.tarn = true; e.tarnT = B.tarn.dauer; e.gestoert = false; e.stoer = 0; e.jaeh = 0; modus(e, 'tarn', 99); e.wegT = 0; e.wund = null;
    FX.ring(e.x, e.y, 70, B.farbe, 0.4); SP.audio.play('skillReady'); zeile(e, 'CLOAKED');
  }
  function enttarnen(e) {
    const T = B.tarn; e.tarn = false; e.tarnRuhe = e.K.tarn; FX.ring(e.x, e.y, 60, '#ffffff', 0.35, { r0: 18 }); SP.audio.play('schildBruch');
    if (e.gestoert || G.S.p.dead) { zeile(e, 'CLOAK BROKEN', '#ffffff'); fenster(e, 'auf', T.auf); return; }
    zeile(e, 'AMBUSH'); e.jaeh = T.hiebe; e.spur[0].gap = 0.15; e.spur[1].gap = 0.5; schwer(e, e.schwere[e.schwerI++ % e.schwere.length]);
  }
  function laden(e, dt) {   // nur in der Tarnung: der leere Schild füllt sich über ihre volle Dauer
    if (!(e.schMax > 0) || e.sch >= e.schMax) return;
    if (e.sch <= 0) { e.schAuf = G.S.t; e.schTreff.length = 0; e.schBruch = 0; }
    e.sch = Math.min(e.schMax, e.sch + e.schMax * dt / B.tarn.dauer);
  }
  /* Haken aus sys.damage */
  function treffer(e, d) {
    if (e.modus === 'flucht') return 0;
    if (e.guard) d = Math.min(d, e.maxhp * e.K.flucht / 1.6);   // auch ein riesiger Treffer tötet ihn nicht: Er flieht
    const sucht = !!(sys.wo && sys.wo.homing);
    if (e.tarn) { const k = sucht ? 0 : B.tarn.kurz * d / e.maxhp; e.tarnT -= k; e.stoer += k; e.flimmer = G.S.t; if (e.tarnT <= 0 || e.stoer >= B.tarn.stoer) e.gestoert = true; }
    else if (sucht) e.tarnRuhe -= B.tarn.peil * d / e.maxhp;   // angepeilt: Er taucht früher ab
    return d;
  }
  SP.ENEMIES.nyx.treffer = SP.BOSSES.nyx.treffer = treffer;

  function kampf(e, dt) {
    const S = G.S, p = S.p; orte(e); blick(e, dt); e.tarnRuhe -= dt;
    if (e.modus === 'tarn') {
      laden(e, dt); e.tarnT -= dt; if (e.tarnT <= 0) enttarnen(e);
    } else if (e.modus === 'laden') {
      const m = e.schwer; m.k = Math.min(1, m.k + dt / m.dauer);
      if (m.k < m.q.rast && !p.dead) m.a = sys.turn(m.a, m.q.sucht ? sys.aimFrom(m.x, m.y) : sys.leadFrom(m.x, m.y, m.q.sp, 0.7), m.q.dreh * dt);
      if (m.k >= 1) { feuern(e, m); m.k = 0; e.schwer = null; if (e.jaeh > 0) e.jaeh--; if (e.jaeh > 0 && !p.dead) schwer(e, e.schwere[e.schwerI++ % e.schwere.length]); else fenster(e, 'offen', e.K.offen); }
      salven(e, dt, e.jaeh > 0);
    } else if (e.modus !== 'jagd') {   // offen, auf
      salven(e, dt, false);   // Angefangenes aus dem Überfall noch zu Ende
      if ((e.mt -= dt) <= 0) { modus(e, 'jagd', e.K.jagd); e.spur[0].gap = 0.2; e.spur[1].gap = 0.6; e.wegT = 0; }
    } else {
      e.mt -= dt; const reif = e.mt <= 0 || e.tarnRuhe <= 0;
      salven(e, dt, !reif);
      if (reif && frei(e) && !zielt(e) && !S.test) {
        if (e.tarnRuhe <= 0) tarnen(e);
        else if (!p.dead && e.schwere.length) schwer(e, e.schwere[e.schwerI++ % e.schwere.length]);
      }
    }
    flug(e, dt, e.modus === 'laden' || e.modus === 'offen' || e.modus === 'auf' || zielt(e));
  }
  function einflug(e, dt) {
    if (e.arr) return false;
    e.y += 190 * dt; e.mvx = 0; e.mvy = 190; orte(e); if (e.y < 120) return true;
    e.arr = 1; e.vy = 190; return false;
  }

  /* ---------- Endgegner ---------- */
  G.BOSS_AI.nyx = function (e, dt) {
    if (e.made !== e.type) { einrichten(e, G.S.L.nyxStufe || B.stufe); phase(e, B.phasen[0]); }
    if (einflug(e, dt)) return;
    if (Q.phase(e, B.ab, 0, 0)) { phase(e, B.phasen[e.phase - 1]); if (e.tarn) still(e); else tarnen(e); }   // jede neue Phase beginnt er getarnt
    kampf(e, dt);
  };

  /* ---------- Zwischengegner ---------- */
  function kommt(q) {
    const S = G.S, e = sys.spawnEnemy('nyx', W / 2, -50);
    e.guard = true; e.hp = e.maxhp = q.hp; e.def = Object.assign({}, SP.ENEMIES.nyx, { name: q.name, zeit: q.zeit || SP.BOSS_PANZER.wacheZeit, credits: 0 });
    einrichten(e, q.stufe || B.wache.stufe); phase(e, B.wache); S.guard = e;
    S.banner = { txt: 'RIVAL · ' + q.name.toUpperCase(), life: 2.2, warn: true }; SP.audio.play('bossWarn');
  }
  const pruefen = sys.stageCheck;
  sys.stageCheck = function (leer) { const S = G.S, q = S.L.guard; if (q && q.type === 'nyx' && !S.guard && !S.guardDone && !S.over) kommt(q); else pruefen(leer); };
  /* Rückzug: beute = false, wenn ihm nur die Zeit zu lang wurde */
  function flieht(e, beute) {
    const S = G.S, q = S.L.guard; still(e); e.tarn = true; e.modus = 'flucht'; e.mt = 0; e.wund = null; sys.schildAus(e); sys.flushDmg(e); e.burnT = e.burn = 0;
    S.eb.length = 0; S.ebeams.length = S.efronts.length = 0; FX.boom(e.x, e.y, B.farbe, 2, 20, { extra: 12 }); S.shake = Math.max(S.shake, 6); SP.audio.play('boomBig');
    if (beute && !S.test) { sys.dropArm(e.mehr[Math.floor(SP.rng() * e.mehr.length)].key, e.x, e.y); sys.dropCoins(e.x, e.y, q.cr, SP.COINS.per * SP.COINS.most, false); }
    zeile(e, "WE'LL MEET AGAIN");
  }
  G.AI.nyx = function (e, dt) {
    if (einflug(e, dt)) return;
    if (e.modus === 'flucht') {   // erst ein Taumeln, dann mit vollem Schub nach oben
      e.mt += dt; orte(e); e.vy = e.mt < 0.55 ? 26 : e.vy - 1500 * dt; e.vx *= Math.exp(-4 * dt); e.x = cap(e.x + e.vx * dt, 24, W - 24); e.y += e.vy * dt; FX.burn(e, dt);   // im Bild halten: Seitlich hinaus räumte ihn enemies.js ab, und die Etappe endete nie
      if (e.y < -60) { e.dead = e.gone = true; sys.guardKill(); G.S.banner = { txt: 'NYX RETREATS', life: 2.4 }; }
      return;
    }
    if (e.hp <= e.maxhp * e.K.flucht) { flieht(e, true); return; }
    if (e.t > SP.RUN.guardTime) { flieht(e, false); return; }   // damit niemand festhängt
    kampf(e, dt);
  };

  /* ---------- Beute des Endgegners ----------
     Beim ersten Sieg alle sechs Waffen, danach zwei verschiedene, immer in einer Stufe, die in der Mission fallen darf */
  const beute = sys.armLoot;
  sys.armLoot = function (e) {
    if (!e.nyx) return beute(e);
    const S = G.S; if (S.test) return false; if (!e.boss) return true;
    const erst = SP.bossStand('nyx') < 2, l = e.alle.map(function (m) { return m.key; }), y = Math.max(40, Math.min(V.H * 0.5, e.y + 20)), n = erst ? B.beute.erst : B.beute.wieder;
    while (l.length > n) l.splice(Math.floor(SP.rng() * l.length), 1);
    l.forEach(function (k, i) { sys.dropArm(k, W / 2 + (i - (l.length - 1) / 2) * 56, y + (i % 2) * 26); });
    SP.bossMerken('nyx', 2);
    return true;
  };
})();
