/* Waffen der Gegner: Spielerwaffen an Gegnern und Bossen (Werte: SP.ARMS), angekündigte Strahlen und Linien (S.ebeams),
   Beute der Träger, Elitegegner.
   Jeder Schuss läuft über sys.eShot, jeder Strahl über sys.eBeam – beide werden vorher angekündigt. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, A = SP.ARMS;
  const TAU = Math.PI * 2, rand = SP.util.rand;
  const wrap = function (a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  const turn = function (a, to, max) { return a + Math.max(-max, Math.min(max, wrap(to - a))); };

  /* ---------- Waffe eines Gegners ---------- */
  /* Kleine Kugeln (Kern Energy Orb mit Rapid Fire, Weaver oder Seeker, ohne Element) feuert ein Gegner wie leichte Geschosse: öfter und schneller als die schwere. */
  function klein(w) { const m = SP.MODULES[w.id]; return !m.einzel && !m.element && (w.tg.kanone || w.tg.welle || w.tg.drohne); }
  function kindOf(w) { return w.form === 'front' ? 'front' : w.charge ? 'charge' : w.form === 'beam' ? 'beam' : w.form === 'flame' ? 'flame' : w.tg.gewehr ? 'aim' : w.form === 'orb' && !klein(w) ? 'orb' : 'bullet'; }
  function armOf(key) { const w = SP.buildWeapon(key); return { key: key, w: w, kind: kindOf(w), hit: hitOf(w), a: Math.PI / 2, t: 0, k: 0, n: 0, nt: 0 }; }
  /* Gibt e die Waffe key (id:stufe). Eigenes Feuer des Typs entfällt dann. */
  function arm(e, key) {
    e.arm = armOf(key); e.arm.t = A.every[e.arm.kind] * rand(0.25, 0.7);
    const m = A.mount[e.type] || [0, e.def.r * 0.5]; e.arm.mx = m[0] * e.z; e.arm.my = m[1] * e.z;
    return e;
  }
  /* Bewaffnung nach der Tabelle der Mission (SP.ARMS.carry); ein Elitegegner trägt immer etwas. */
  function armRoll(e, elite) {
    const row = A.carry[G.S.stufe - 1] && A.carry[G.S.stufe - 1][e.type];
    if (elite) makeElite(e);
    if (row && (elite || SP.rng() < row[0])) arm(e, row[1 + Math.floor(SP.rng() * (row.length - 1))]);
    return e;
  }
  function makeElite(e) { const E = A.elite; e.elite = true; e.r *= E.size; e.R *= E.size; e.z *= E.size; e.hp = e.maxhp = e.hp * E.hp; return e; }
  /* Wirkung der Waffe w auf das Schiff (Feld hit: { push, stun, root, wk }), nach Waffe oder Zutat, Kälte immer; ohne Eintrag keine. wk = Angriff mit eigener Wirkung (js/data/wirkung.js) */
  function hitOf(w) { const H = A.hit; if (SP.has(H, w.id)) return H[w.id]; for (const b in w.tg) if (SP.has(H, b)) return H[b]; return w.frost > 0 ? { wk: 'frost' } : undefined; }
  const dmgOf = function (w, kind) { return A.dmg[kind === 'aim' ? 'bullet' : kind] * (1 + A.perLvl * (w.lvl - 1)); };

  /* Eine Salve der Waffe w von (x, y) in Richtung a: Aussehen und Art wie beim Spieler, Zahl, Tempo und Schaden nach SP.ARMS.
     o: n Geschosse, arc Fächer, sp Tempo, r Radius. */
  function salvo(w, x, y, a, o) {
    o = o || {};
    if (w.form === 'front') { eFront({ w: w, x: x, y: y, a: a, hit: o.hit }); return; }
    const kind = kindOf(w), n = o.n || Math.min(A.most, w.count), arc = o.arc !== undefined ? o.arc : n > 1 ? Math.min(1.7, Math.max(w.arc, 0.2 * (n - 1))) : 0;
    const sp = (o.sp || A.speed[kind] || 170) * sys.shotV(), base = { bullet: 4, aim: 4, orb: 6.5, flame: 6, charge: 9, beam: 5 }[kind];
    for (let i = 0; i < n; i++) {
      const b = sys.eShot(x, y, a + (n > 1 ? (i / (n - 1) - 0.5) * arc : 0) + (kind === 'flame' ? rand(-0.07, 0.07) : 0), sp, { r: o.r || (kind === 'charge' && n > 1 ? 5.5 : base), dmg: dmgOf(w, kind) * (o.mal || 1), color: w.color });
      b.arm = w; b.form = kind === 'orb' || (w.form === 'orb') ? 'orb' : kind === 'flame' ? 'flame' : 'bullet'; b.tg = w.tg; b.c2 = w.c2; b.c3 = w.c3; b.rb = w.rb; b.ph = i * 1.7; b.age = 0; b.hit = o.hit === undefined ? hitOf(w) : o.hit || undefined;   // hit: null = ohne Wirkung
      if (w.wave) b.wave = 16;
      if (w.homing || o.lenkt) { b.homing = A.lenk.turn; b.lead = A.lenk.zeit; }   // lenkt schwach und nur kurz
      if (kind === 'flame') b.life = b.max = 0.8;
    }
  }
  /* ---------- Strahlen, Lichtbögen, Fäden und Warnlinien ----------
     Strecke ab (x, y) in Richtung a mit Länge len. warn Sekunden Ankündigung (harmlos), dann fire Sekunden gefährlich
     (Schaden dmg innerhalb half). style: 'beam' (Spielerstrahl w) · 'arc' Lichtbogen · 'thread' Faden · 'mark' nur Warnung.
     at(b, dt) führt Ursprung und Richtung nach; liefert sie false oder ist src tot, endet die Strecke. */
  function eBeam(o) {
    const b = Object.assign({ x: 0, y: 0, a: Math.PI / 2, len: V.H + 200, half: 7, warn: A.tele.beam, fire: A.beamFire, t: 0, dmg: A.dmg.beam, style: 'beam', color: '#ff2e5e', src: null, at: null, wer: G.S.wer }, o);
    if (b.w) { b.color = b.w.color; if (!o.dmg) b.dmg = dmgOf(b.w, 'beam'); if (o.hit === undefined) b.hit = hitOf(b.w); if (!o.half) b.half = Math.min(A.beamMax, 4 * b.w.width + 2); }
    b.rail = !!(b.w && b.w.rail && !b.sweep); if (b.rail) b.fire = A.railFire;   // schwenkende Bossstrahlen bleiben Strahlen
    G.S.ebeams.push(b); return b;
  }
  /* Stoßwelle eines Gegners: warn Sekunden zeigt ein Bogen die ganze Fläche, dann läuft die Front hindurch und trifft das Schiff
     höchstens einmal. at() führt Ursprung und Richtung nach wie bei Strahlen. S.efronts, gezeichnet in enemy-shots.js. */
  function eFront(o) {
    const w = o.w, f = Object.assign({ x: 0, y: 0, a: Math.PI / 2, arc: A.front.arc, R: A.front.reach, r: 0, t: 0, warn: A.tele.front, sp: A.speed.front, src: null, at: null, wer: G.S.wer, out: 0, tg: w.tg, color: w.color, c2: w.c2, c3: w.c3, ph: 1, tier: 0 }, o);
    if (!o.dmg) f.dmg = dmgOf(w, 'front');
    if (o.hit === undefined) f.hit = hitOf(w);
    G.S.efronts.push(f); return f;
  }
  /* Liegt der Punkt (x, y) mit Radius r in der Fläche der Front f? */
  function inFront(f, x, y, r) {
    const dx = x - f.x, dy = y - f.y, d = Math.sqrt(dx * dx + dy * dy);
    return d < f.R + r && (f.arc > 6.2 || d < r || Math.abs(wrap(Math.atan2(dy, dx) - f.a)) < f.arc / 2 + Math.asin(Math.min(1, r / d)));
  }
  function updateFronts(dt) {
    const S = G.S, p = S.p, r = S.ship.treff || 5;
    for (const f of S.efronts) {
      f.t += dt;
      if (f.t < f.warn) { if (f.src && f.src.dead) f.dead = true; else if (f.at) f.at(f, dt); continue; }
      if (!f.on) { f.on = true; S.shake = Math.max(S.shake, 3); SP.audio.shot(f.w); }
      if (f.r >= f.R) { f.out += dt; if (f.out > 0.16) f.dead = true; continue; }
      const r0 = f.r; f.r = Math.min(f.R, f.r + f.sp * dt);
      const dx = p.x - f.x, dy = p.y - f.y, d = Math.sqrt(dx * dx + dy * dy);
      if (!p.dead && !f.done && d - r <= f.r && d + r >= r0 && inFront(f, p.x, p.y, r)) { f.done = true; sys.hurt(f.dmg * S.L.dmgMul, f, dx / (d || 1), dy / (d || 1)); }
    }
    if (S.efronts.length) S.efronts = S.efronts.filter(sys.alive);
  }
  const hot = function (b) { return b.t >= b.warn && b.fire > 0; };
  /* Trifft der Punkt (x, y) mit Radius r die Strecke b? */
  function onBeam(b, x, y, r) {
    const dx = x - b.x, dy = y - b.y, ux = Math.cos(b.a), uy = Math.sin(b.a), al = dx * ux + dy * uy;
    return al > -r && al < b.len + r && Math.abs(dx * uy - dy * ux) < b.half + r;
  }
  function updateBeams(dt) {
    const S = G.S, p = S.p;
    for (const b of S.ebeams) {
      const was = hot(b);
      b.t += dt;
      if (b.t >= b.warn + b.fire || (b.src && b.src.dead) || (b.at && b.at(b, dt) === false)) { b.dead = true; continue; }
      if (b.style === 'beam') b.len = Math.min(V.H + 200, sys.terrainRay(b.x, b.y, Math.cos(b.a), Math.sin(b.a), V.H + 200));
      if (!hot(b)) continue;
      if (!was && b.style === 'beam') { S.shake = Math.max(S.shake, 3); if (b.rail) { sys.railTrail(b.x, b.y, b.a, b.len, b.w, 1, true, 0); SP.audio.shot(b.w); } }
      if (!p.dead && onBeam(b, p.x, p.y, S.ship.treff || 5)) sys.hurt(b.dmg * S.L.dmgMul, b);
    }
    if (S.ebeams.length) S.ebeams = S.ebeams.filter(sys.alive);
    updateFronts(dt);
  }
  /* Strahlfächer der Waffe w: bis zu drei Strahlen; of() liefert [x, y, Winkel] und wird bis zum Einrasten nachgeführt. */
  function beams(src, w, of, o) {
    o = o || {};
    const n = o.n || Math.min(3, w.count), arc = n > 1 ? Math.max(0.5, w.arc) : 0;
    for (let i = 0; i < n; i++) {
      const off = n > 1 ? (i / (n - 1) - 0.5) * arc : 0, q = of();
      const b = eBeam(Object.assign({ w: w, src: src, x: q[0], y: q[1], a: q[2] + off, sweep: o.sweep }, o.beam));
      b.at = function (b) { if (b.t >= b.warn * A.lock && !src.boss) src.hold = G.S.t + 0.05; const q = of(b); b.x = q[0]; b.y = q[1]; if (b.t < b.warn * A.lock || o.sweep) b.a = q[2] + off; };
    }
  }

  /* ---------- Träger: laden, einrasten, feuern ---------- */
  /* Mission mit ohneLinie: Zielschuss, Strahl und aufgeladener Schuss normaler Gegner werden nicht mit einer Linie angesagt. Bosse, Nyx und das Ebenbild (e.mehr) behalten ihre. */
  sys.ohneLinie = function (e, m) { return !!G.S.L.ohneLinie && !e.boss && !e.mehr && (m.kind === 'aim' || m.kind === 'beam' || m.kind === 'charge'); };
  function updateArm(e, dt) {
    const S = G.S, m = e.arm, p = S.p, T = sys.ansageArm(e, m);   // js/game/ansage.js
    m.x = e.x + m.mx; m.y = e.y + m.my;
    const steht = sys.ohneLinie(e, m);   // ohne Linie: Träger und Rohr bleiben ab dem Laden stehen, dazu glüht die Mündung; das ist die ganze Ansage
    const aim = e.type === 'geschuetz' ? e.ang : m.kind === 'beam' ? sys.aimFrom(m.x, m.y) : sys.leadFrom(m.x, m.y, A.speed[m.kind], 0.8);
    if (m.n > 0) {   // laufende Salve
      m.nt -= dt;
      if (m.nt <= 0) { m.n--; m.nt = m.gap; salvo(m.w, m.x + Math.cos(m.a) * 10 * e.z, m.y + Math.sin(m.a) * 10 * e.z, m.a, m.o); free(e); }
      return;
    }
    if (m.k === 0) {
      m.t -= dt; if (!p.dead) m.a = turn(m.a, aim, 3 * dt);
      if (m.t > 0 || e.block || S.test || p.dead || e.y < 14 || e.y > V.H * 0.62 || S.over || (S.endlos && sys.endlosDicht())) return;
      m.k = 0.001; if (steht) e.hold = S.t + 0.05; sys.wirkArm(e, m);   // Zeichen der Wirkung an Mündung und Geschoss (wirkung.js)
      const q = (e.def.solid ? 26 : 14) * e.z;   // Geschütz: Strahl beginnt außerhalb des Sockels
      if (m.kind === 'beam') beams(e, m.w, function () { return [m.x + Math.cos(m.a) * q, m.y + Math.sin(m.a) * q, m.a]; }, { beam: { warn: T, hit: m.hit || null, stumm: steht } });
      if (m.kind === 'front') eFront({ w: m.w, src: e, x: m.x, y: m.y, a: m.a, warn: T, hit: m.hit || null, at: function (f) { f.x = m.x; f.y = m.y; if (f.t < f.warn * A.lock) f.a = m.a; } });
      return;
    }
    m.k = Math.min(1, m.k + dt / T);   // Ankündigung läuft: m.k = 0..1
    if (steht) e.hold = S.t + 0.05;
    if (m.k < A.lock && !p.dead && !steht) m.a = turn(m.a, aim, 2.4 * dt);
    if (m.k < 1) return;
    m.k = 0; m.t = A.every[m.kind] * SP.foe('takt', S.stufe) * rand(0.85, 1.15) * (e.elite ? A.elite.every : 1) * (e.feuerT || 1);
    if (m.kind === 'beam' || m.kind === 'front') return;   // der Strahl selbst läuft in S.ebeams
    m.o = {}; m.gap = 0.1; m.nt = 0;
    m.n = m.kind === 'flame' ? 9 : m.kind === 'charge' && m.w.salvo > 1 ? 4 : m.w.tg.kanone && m.w.count < 3 ? 3 : 1;
    if (m.kind === 'flame') { m.gap = 0.055; m.o = { n: Math.min(3, m.w.count) }; }
    if (m.kind === 'charge') m.o = { n: Math.min(8, m.w.count) };
    m.o.hit = m.hit || null; m.o.lenkt = S.stufe >= A.lenk.ab && A.lenk.waffen.indexOf(m.w.id) >= 0;
  }
  function free(e) { if (e.def.solid) G.S.eb[G.S.eb.length - 1].free = 0.25; }   // Geschütz: kurz frei vom eigenen Sockel
  /* Besondere Flugbahnen der Gegnergeschosse (Wellenbahn, schwache Zielsuche, kurze Flammen) */
  function steer(b, dt) {
    const p = G.S.p, sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1;
    if (b.homing) { const dx = p.x - b.x, dy = p.y - b.y, nah = b.nah === undefined ? A.lenk.nah : b.nah; if (dx * dx + dy * dy < nah * nah || b.vx * dx + b.vy * dy < 0) b.lead = 0; }   // nah dran oder vorbei: Kurs steht
    if (b.homing && b.age < b.lead && !p.dead) { const a = turn(Math.atan2(b.vy, b.vx), Math.atan2(p.y - b.y, p.x - b.x), b.homing * dt); b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; }
    if (b.wave) { const d = (Math.sin(6 * (b.age + dt)) - Math.sin(6 * b.age)) * b.wave; b.x += -b.vy / sp * d; b.y += b.vx / sp * d; }
    b.age += dt;
    if (b.max) { b.life -= dt; if (b.life <= 0) b.dead = true; }
  }

  /* ---------- Beute ---------- */
  function dropArm(key, x, y) {
    const S = G.S, w = SP.gegnerDrop(key, S.endlos ? S.endlos.dropZeile : SP.fundZeile(S.beute));
    if (!w) return false;
    S.pickups.push({ type: 'weapon', w: w, x: Math.max(20, Math.min(W - 20, x)), y: Math.max(20, y), t: 0 });
    return true;
  }
  /* Beim Abschuss eines Trägers (kill in combat.js): lässt er seine Waffe fallen, zählt das als großer Drop (S.dropT läuft neu). */
  function armLoot(e) {
    const S = G.S;
    if (S.test) return false;
    if (e.boss) {
      const q = SP.signaturBeute(e.type, S.endlos ? S.endlos.dropZeile : SP.fundZeile(S.beute)), ks = q.rest, y = Math.max(20, Math.min(V.H - V.bot - 40, e.y + 30)), at = function (i) { return e.x + (i - (A.bossMost - 1) / 2) * 60; };
      const u = q.sig && { type: 'weapon', w: q.sig, x: Math.max(20, Math.min(W - 20, at(0))), y: y, t: 0 };   // Signaturwaffe (js/model/signatur.js)
      if (u) S.pickups.push(u);
      for (let i = u ? 1 : 0; i < A.bossMost && ks.length; i++) dropArm(ks.splice(i ? Math.floor(SP.rng() * ks.length) : 0, 1)[0], at(i), y);
      return u || true;
    }
    if (!e.arm || e.y < 14 || e.y > V.H - 100) return false;
    const elite = e.elite && (e.guard || sys.sturmBeute()), q = e.guard ? 1 : elite ? A.drop.elite : e.def.r >= A.big ? A.drop.gross : A.drop.klein;
    if (S.t - (S.armT === undefined ? -99 : S.armT) < A.gap && !elite) return false;
    if (SP.rng() >= (S.dropT <= 0 ? Math.max(q, 0.35) : q) || !dropArm(e.arm.key, e.x, e.y)) return false;
    S.armT = S.t; S.dropT = sys.dropTakt();
    return true;
  }

  Object.assign(sys, { arm: arm, armOf: armOf, armRoll: armRoll, armKind: kindOf, updateArm: updateArm, salvo: salvo, eBeam: eBeam, eFront: eFront, inFront: inFront, beams: beams, beamHot: hot, onBeam: onBeam,
    updateBeams: updateBeams, steerEnemyShot: steer, armLoot: armLoot, dropArm: dropArm, hitOf: hitOf, turn: turn, wrapA: wrap });
})();
