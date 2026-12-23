/* Starfall Protocol – Spiel-Engine: Simulation, Eingabe, Neon-Rendering mit Bloom. */
(function () {
  'use strict';
  const SP = window.SP;
  const W = 400;          // logische Spielfeldbreite
  let H = 700;            // logische Höhe, passt sich dem Seitenverhältnis an
  const TAU = Math.PI * 2;
  const rand = function (a, b) { return a + Math.random() * (b - a); };

  let stage, cv, ctx, bl = [], scale = 1, cssScale = 1;
  let S = null, raf = 0, last = 0, paused = false;
  const keys = {};
  let drag = null;
  const stars = [];
  const G = SP.game = {};

  /* ---------- Formen (Vektor-Silhouetten) ---------- */
  function sym(h) { // spiegelt eine rechte Hälfte (Start und Ende auf der Mittelachse)
    const out = h.slice();
    for (let i = h.length - 4; i >= 2; i -= 2) out.push(-h[i], h[i + 1]);
    return out;
  }
  const SHAPES = {
    vanguard: sym([0, -19, 5, -5, 16, 8, 7, 6, 4, 12, 0, 9]),
    aegis: sym([0, -15, 9, -10, 15, 1, 19, 12, 9, 9, 5, 14, 0, 11]),
    phantom: sym([0, -21, 4, -6, 12, 11, 3, 5, 0, 13]),
    corsair: sym([0, -18, 6, -9, 9, 2, 19, 3, 15, 12, 7, 8, 4, 14, 0, 10]),
    drone: sym([0, 14, 11, -9, 0, -4]),
    jaeger: sym([0, 15, 7, 2, 15, -10, 5, -6, 0, -12]),
    schuetze: sym([0, 16, 14, 8, 14, -8, 0, -16]),
    kamikaze: sym([0, 14, 5, 0, 11, -10, 0, -5]),
    panzer: sym([0, 22, 16, 16, 22, 0, 16, -16, 0, -22]),
    goliath: sym([0, 46, 30, 30, 62, 22, 70, -8, 44, -34, 18, -26, 0, -40]),
    hydra: sym([0, 40, 12, 14, 40, 26, 30, -6, 46, -30, 14, -18, 0, -34]),
    leviathan: sym([0, 56, 22, 40, 52, 44, 76, 10, 60, -30, 30, -22, 16, -48, 0, -36])
  };
  function poly(c, pts, x, y, s, rot) {
    const cs = Math.cos(rot || 0), sn = Math.sin(rot || 0);
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) {
      const px = pts[i] * s, py = pts[i + 1] * s;
      const X = x + px * cs - py * sn, Y = y + px * sn + py * cs;
      if (i) c.lineTo(X, Y); else c.moveTo(X, Y);
    }
    c.closePath();
  }
  function neon(c, color, lw, fillA) {
    c.lineJoin = 'round';
    c.globalAlpha = fillA == null ? 0.18 : fillA;
    c.fillStyle = color; c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = color; c.lineWidth = lw || 2; c.stroke();
  }
  /* Zeichnet ein Spielerschiff – wird auch vom Hangar für die Vorschau genutzt. */
  SP.drawShip = function (c, id, x, y, s, t, bank) {
    if (bank) { // leichte Schräglage beim Kurvenflug
      c.save(); c.translate(x, y); c.rotate(bank * 0.16); c.scale(1 - 0.2 * Math.abs(bank), 1);
      SP.drawShip(c, id, 0, 0, s, t, 0); c.restore(); return;
    }
    const col = SP.SHIPS[id].color;
    const f = 0.7 + 0.3 * Math.sin((t || 0) * 40);
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = col; c.globalAlpha = 0.55;
    c.beginPath(); c.moveTo(x - 4 * s, y + 10 * s); c.lineTo(x, y + (16 + 10 * f) * s); c.lineTo(x + 4 * s, y + 10 * s); c.fill();
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    poly(c, SHAPES[id], x, y, s, 0); neon(c, col, 2 * Math.max(1, s * 0.8), 0.22);
    c.strokeStyle = '#ffffff'; c.globalAlpha = 0.85; c.lineWidth = 1.4 * Math.max(1, s * 0.7);
    c.beginPath(); c.moveTo(x, y - 9 * s); c.lineTo(x + 3 * s, y + 1 * s); c.lineTo(x - 3 * s, y + 1 * s); c.closePath(); c.stroke();
    c.globalAlpha = 1;
  };

  /* ---------- Aufbau / Größe ---------- */
  G.init = function () {
    stage = document.getElementById('stage');
    cv = document.getElementById('cv');
    ctx = cv.getContext('2d', { alpha: false });
    for (let i = 0; i < 4; i++) { const c = document.createElement('canvas'); bl.push({ c: c, x: c.getContext('2d') }); }
    for (let i = 0; i < 110; i++) stars.push({ x: Math.random() * W, y: Math.random() * 900, z: i % 3, tw: Math.random() * TAU });
    window.addEventListener('resize', resize);
    resize();

    cv.addEventListener('pointerdown', function (e) {
      if (!S || paused) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
      e.preventDefault();
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id || !S || paused) return;
      const p = S.p;
      p.keyMode = false;
      p.tx += (e.clientX - drag.x) / cssScale * 1.25;
      p.ty += (e.clientY - drag.y) / cssScale * 1.25;
      drag.x = e.clientX; drag.y = e.clientY;
      clampTarget(p);
      e.preventDefault();
    });
    const up = function (e) { if (drag && e.pointerId === drag.id) drag = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    window.addEventListener('keydown', function (e) {
      if (!S) return;
      keys[e.code] = true;
      if (e.code === 'Space') { G.skill(); e.preventDefault(); }
      else if (e.code === 'Escape' || e.code === 'KeyP') { if (!S.ended) G.setPaused(!paused); }
      else if (/^Digit[1-6]$/.test(e.code)) G.toggleWeapon(+e.code.slice(5) - 1);
      else if (e.code.indexOf('Arrow') === 0) e.preventDefault();
    });
    window.addEventListener('keyup', function (e) { keys[e.code] = false; });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && S && !S.ended && !paused) G.setPaused(true);
    });
  };

  function resize() {
    const full = window.innerWidth || document.documentElement.clientWidth || 400;
    const vw = full - (document.body.classList.contains('testing') && full >= 760 ? 330 : 0);
    const vh = window.innerHeight || document.documentElement.clientHeight || 700;
    H = Math.max(600, Math.min(860, Math.round(W * vh / vw)));
    cssScale = Math.min(vw / W, vh / H);
    stage.style.width = Math.floor(W * cssScale) + 'px';
    stage.style.height = Math.floor(H * cssScale) + 'px';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * cssScale * dpr); cv.height = Math.round(H * cssScale * dpr);
    scale = cv.width / W;
    let d = 2;
    bl.forEach(function (b) { b.c.width = Math.max(2, cv.width / d | 0); b.c.height = Math.max(2, cv.height / d | 0); d *= 2; });
    if (S) { clampTarget(S.p); if (paused || S.ended) render(); }
  }
  function clampTarget(p) {
    p.tx = Math.max(14, Math.min(W - 14, p.tx));
    p.ty = Math.max(50, Math.min(H - 28, p.ty));
  }

  /* ---------- Missionsstart / -ende ---------- */
  const TESTLVL = { id: 'test', name: 'Testgelände', tint: '#4a5a9a', hpMul: 1, dmgMul: 1, creditMul: 0, reward: 0, waves: [] };
  let testMods = [], testLvl = 1, testCo = false;
  const testUp = { rate: 0, crit: 0 };   // Waffen-Upgrades im Testgelände: gelten für alle gewählten Waffen
  function tkey(id) { return SP.key(id, testLvl, testUp.rate, testUp.crit); }
  G.testUp = function (kind, v) { if (v !== undefined) { testUp[kind] = Math.max(0, Math.min(SP.WUP_MAX, v)); if (S && S.test) refreshStats(); } return testUp[kind]; };
  function testKeys() { return (testCo ? testMods.slice(0, -1) : testMods).map(tkey); }
  function testCoKey() { return testCo && testMods.length ? tkey(testMods[testMods.length - 1]) : null; }
  G.testLvl = function (v) { if (v) { testLvl = v; if (S && S.test) refreshStats(); } return testLvl; };
  G.testCo = function (v) { if (v !== undefined) { testCo = !!v && testMods.length > 1; if (S && S.test) refreshStats(); } return testCo; };
  G.isTest = function () { return !!(S && S.test); };
  G.getTestMods = function () { return testMods; };
  G.setTestMods = function (ids) {
    testMods = ids.slice(-SP.MAX_SLOTS);
    if (testCo && testMods.length < 2) testCo = false;
    if (S && S.test) refreshStats();
  };
  G.grant = function (type) { if (S && SP.PICKUPS[type]) { applyPickup(type); hud(); if (paused) render(); } };
  G.weapons = function () { return S ? S.weapons : []; };
  G.stats = function () { return S ? S.st : null; };
  /* Einzelne Waffe im Flug ein- oder ausschalten (Hitzemanagement). */
  G.toggleWeapon = function (i) {
    if (!S || !S.weapons[i] || S.ended) return;
    S.weapons[i].on = !S.weapons[i].on; S.beams.length = 0; weaponButtons();
  };
  function weaponButtons() {
    const el = document.getElementById('hud-weapons');
    el.innerHTML = S.weapons.map(function (w, i) {
      return '<button class="wbtn' + (w.on ? ' on' : '') + '" style="--tint:' + w.color + '" data-act="toggleWeapon" data-arg="' + i + '"><b>' + (i + 1) + '</b>' + w.name + '</button>';
    }).join('');
    if (SP.ui.onWeapons) SP.ui.onWeapons();
  }

  G.start = function (idx) {
    const test = idx === 'test';
    const save = SP.save, L = test ? TESTLVL : SP.LEVELS[idx], st = SP.shipStats(save.ship);
    const queue = [];
    L.waves.forEach(function (w) {
      const t = w[0], type = w[1], n = w[2], gap = w[3], x = w[4];
      for (let i = 0; i < n; i++) {
        const f = n > 1 ? i / (n - 1) : 0.5;
        let fx;
        if (typeof x === 'number') fx = x;
        else if (x === 'r') fx = rand(0.1, 0.9);
        else if (x === 's') fx = 0.12 + 0.76 * f;
        else if (x === 'z') fx = 0.88 - 0.76 * f;
        else fx = i % 2 ? 0.8 : 0.2;
        queue.push({ t: t + i * gap, type: type, x: fx * W });
      }
    });
    queue.sort(function (a, b) { return a.t - b.t; });
    resize();
    S = {
      idx: idx, L: L, st: st, ship: SP.SHIPS[save.ship], shipId: save.ship,
      test: test, weapons: test ? SP.loadout(testKeys(), st, testCoKey()) : SP.shipLoadout(st), extra: {}, loot: [], aimA: -Math.PI / 2, queue: queue, qi: 0, t: 0,
      enemies: [], pb: [], eb: [], parts: [], rings: [], texts: [], beams: [],
      boss: null, bossSpawned: false, credits: 0, kills: 0,
      over: null, overT: 0, ended: false, shake: 0, banner: null,
      up: Object.keys(SP.PICKUPS).reduce(function (o, k) { o[k] = 0; return o; }, {}),
      pickups: [], wings: [], wingT: 0, dropT: rand(6, 10), maxShield: st.shield, crit: st.crit, spT: 1, spK: 0,
      p: { x: W / 2, y: H - 110, tx: W / 2, ty: H - 110, vx: 0, vy: 0, bank: 0, hull: st.hull, shield: st.shield,
           sDelay: 0, inv: 0, fireT: 0.3, cd: 0, cdMax: st.cd, heat: 0, overheat: false, energy: st.energyCap, pf: 1, reflectT: 0, skill: null, skillT: 0, dead: false, flash: 0 }
    };
    S.banner = { txt: L.name.toUpperCase(), life: 2.2 };
    SP.audio.begin();
    paused = false; drag = null;
    for (const k in keys) keys[k] = false;
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(frame);
    for (let i = 0; i < (test ? 0 : save.wing); i++) S.wings.push({ x: W / 2, y: H - 80 });
    weaponButtons(); hud(true);
  };
  G.stop = function () { cancelAnimationFrame(raf); S = null; paused = false; SP.audio.pause(false); SP.audio.music('menu'); };
  G.setPaused = function (v) {
    if (!S || S.ended) return;
    paused = v; drag = null;
    for (const k in keys) keys[k] = false;
    last = performance.now();
    SP.ui.onPause(v);
    SP.audio.pause(v);
  };
  G.isPaused = function () { return paused; };
  G.skill = function () { if (S && !paused && !S.ended) useSkill(); };

  function finish() {
    const win = S.over === 'win', save = SP.save;
    const bonus = win ? S.L.reward : 0;
    S.ended = true;
    save.credits += S.credits + bonus;
    if (win) {
      save.completed[S.L.id] = true;
      save.unlocked = Math.min(SP.LEVELS.length, Math.max(save.unlocked, S.idx + 2));
    }
    SP.persist();
    SP.audio.play(win ? 'win' : 'lose'); SP.audio.music('menu');
    SP.ui.onMissionEnd({ win: win, earned: S.credits, bonus: bonus, kills: S.kills, idx: S.idx, loot: S.loot });
  }

  /* ---------- Hilfen ---------- */
  function aimFrom(x, y) { return Math.atan2(S.p.y - y, S.p.x - x); }
  function eShot(x, y, a, sp, o) {
    o = o || {};
    S.eb.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: o.r || 4.5,
      dmg: (o.dmg || 10) * S.L.dmgMul, color: o.color || '#ff3d6e' });
  }
  function fan(x, y, center, n, arc, sp, o) {
    for (let i = 0; i < n; i++) eShot(x, y, center + (n > 1 ? (i / (n - 1) - 0.5) * arc : 0), sp, o);
  }
  function explosion(x, y, color, n, power) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = rand(40, 60 + power * 6), l = rand(0.25, 0.7);
      S.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: l, max: l, color: Math.random() < 0.3 ? '#ffffff' : color });
    }
    S.rings.push({ x: x, y: y, r: 4, max: power * 2.6, life: 0.4, t: 0.4, color: color });
  }
  function ring(x, y, max, color, life) { S.rings.push({ x: x, y: y, r: 4, max: max, life: life || 0.45, t: life || 0.45, color: color }); }
  function text(x, y, txt, color, big) {
    if (S.texts.length > 45) S.texts.shift();
    S.texts.push({ x: x, y: y, txt: txt, color: color, big: big, life: 0.65 });
  }

  function spawnEnemy(type, x, y) {
    const d = SP.ENEMIES[type], hp = d.hp * S.L.hpMul;
    const e = { type: type, def: d, x: x, y: y == null ? -30 : y, x0: x, hp: hp, maxhp: hp, r: d.r, t: 0,
      fireT: d.fire ? rand(0.4, 1) * d.fire.every : 0, burn: 0, burnT: 0, flash: 0, acc: 0, accT: 0, accCrit: false,
      ty: rand(90, 240), vx: Math.random() < 0.5 ? 45 : -45, ang: Math.PI / 2, rot: 0 };
    S.enemies.push(e);
    return e;
  }
  function spawnBoss() {
    const id = S.L.boss, d = SP.BOSSES[id];
    const e = { type: id, def: d, boss: true, x: W / 2, y: -80, hp: d.hp, maxhp: d.hp, r: d.r, t: 0,
      burn: 0, burnT: 0, flash: 0, acc: 0, accT: 0, accCrit: false, rot: 0,
      phase: 1, a: 0, t1: 2, t2: 4, t3: 5, burst: 0, bt: 0 };
    S.enemies.push(e); S.boss = e; S.bossSpawned = true;
    S.banner = { txt: 'WARNUNG · ' + d.name.toUpperCase(), life: 2.6, warn: true };
    SP.audio.play('bossWarn'); SP.audio.music('boss');
  }

  /* ---------- Schaden ---------- */
  function flushDmg(e) {
    if (e.acc >= 0.5) text(e.x + rand(-8, 8), e.y - e.r - 2, String(Math.round(e.acc)), e.accCrit ? '#ffe14d' : '#ffffff', e.accCrit);
    e.acc = 0; e.accCrit = false; e.accT = 0.22;
  }
  function damage(e, d, crit) {
    if (e.dead) return;
    e.hp -= d; e.flash = 0.07; e.acc += d; if (crit) e.accCrit = true;
    if (e.hp <= 0) kill(e);
  }
  function kill(e) {
    if (e.dead) return;
    e.dead = true; flushDmg(e);
    SP.audio.play(e.boss ? 'bossBoom' : e.r >= 18 ? 'boomBig' : 'boom');
    const c = Math.round(e.def.credits * S.L.creditMul);
    S.credits += c; S.kills++;
    if (c) text(e.x, e.y + 6, '+' + c, '#7dffb0');
    if (!e.boss && S.dropT <= 0 && e.y > 20 && e.y < H - 120) dropPickup(e.x, e.y);
    if (e.boss) {
      for (let i = 0; i < 6; i++) explosion(e.x + rand(-50, 50), e.y + rand(-35, 35), i % 2 ? '#ffffff' : e.def.color, 26, 40);
      S.shake = 16; S.boss = null; S.eb.length = 0;
      SP.audio.music('none');
      S.enemies.forEach(function (o) { if (!o.dead) kill(o); });
      if (!S.over) { S.over = 'win'; S.overT = 2.6; S.banner = { txt: 'MISSION ERFÜLLT', life: 2.6 }; }
    } else {
      explosion(e.x, e.y, e.def.color, 12, e.r);
      S.shake = Math.max(S.shake, 2);
    }
  }
  /* ---------- Upgrade-Drops ---------- */
  function dropPickup(x, y) {
    x = Math.max(20, Math.min(W - 20, x));
    S.dropT = rand(SP.DROP_EVERY[0], SP.DROP_EVERY[1]);
    if (Math.random() < SP.WEAPON_DROP.chance) { // Waffen-Drop
      S.pickups.push({ type: 'weapon', w: SP.rollWeaponDrop(S.test ? 1 : S.idx + 1), x: x, y: y, t: 0 });
      return;
    }
    const ids = Object.keys(SP.PICKUPS).filter(function (k) {
      const d = SP.PICKUPS[k];
      if (d.attr) return SP.attrPoints(S.shipId, d.attr, S.extra) < SP.ATTR_MAX * SP.ATTR_PTS;
      return k !== 'wing' || S.wings.length < SP.WING_MAX;
    });
    let sum = 0, pick = ids[0];
    ids.forEach(function (k) { sum += SP.PICKUPS[k].w; });
    let r = Math.random() * sum;
    for (const k of ids) { r -= SP.PICKUPS[k].w; if (r <= 0) { pick = k; break; } }
    S.pickups.push({ type: pick, x: x, y: y, t: 0 });
  }
  function applyPickup(type, wpn) {
    const p = S.p, u = S.up;
    SP.audio.play(type === 'weapon' ? 'pickWeapon' : type === 'wing' ? 'pickWing' : 'pickUp');
    if (type === 'weapon') { // gefundene Waffe wandert ins Inventar
      const d = SP.MODULES[wpn.id], label = d.name + (wpn.lvl > 1 ? ' ' + wpn.lvl : '');
      if (!S.test) { SP.invAdd(wpn.id, wpn.lvl, 1); SP.persist(); S.loot.push(label); }
      text(p.x, p.y - 30, 'Waffe: ' + label, d.color, true); ring(p.x, p.y, 60, d.color, 0.4);
      return;
    }
    const d = SP.PICKUPS[type];
    u[type]++;
    if (d.item) { // Waffen-Upgrade: wandert ins Inventar und wird in der Werkstatt auf eine Waffe angewendet
      if (S.test) { testUp[d.item] = Math.min(SP.WUP_MAX, testUp[d.item] + 1); refreshStats(); }
      else { SP.save.ups[d.item]++; SP.persist(); S.loot.push(d.name); }
      text(p.x, p.y - 30, d.name + (S.test ? '' : ' → Inventar'), d.color, true); ring(p.x, p.y, 60, d.color, 0.4);
      return;
    }
    if (d.attr) { // dauerhafte Verbesserung des Schiffs (im Testgelände nur für diesen Durchlauf)
      if (S.test) S.extra[d.attr] = (S.extra[d.attr] || 0) + 1;
      else if (SP.addAttrPoints(S.shipId, d.attr, 1)) SP.persist();
      refreshStats();
      if (type === 'shield') p.shield = S.maxShield;
      if (type === 'cd') p.cd *= 0.5;
      if (type === 'energy') p.energy = S.st.energyCap;
    } else if (type === 'reflekt') p.reflectT = d.per;
    else if (type === 'wing' && S.wings.length < SP.WING_MAX) { // dauerhafter Wingman
      S.wings.push({ x: p.x, y: p.y + 20 });
      if (!S.test) { SP.save.wing = Math.min(SP.WING_MAX, SP.save.wing + 1); SP.persist(); }
    }
    text(p.x, p.y - 30, d.name, d.color, true);
    ring(p.x, p.y, 60, d.color, 0.4);
  }
  /* Winkel zum nächsten Gegner im Bild (für die Waffe des Co-Piloten); ohne Ziel geradeaus. */
  function aimAngle() {
    const p = S.p;
    let best = null, bd = 1e9;
    for (const e of S.enemies) {
      if (e.dead || e.y < 0) continue;
      const dx = e.x - p.x, dy = e.y - p.y, d2 = dx * dx + dy * dy;
      if (d2 < bd) { bd = d2; best = e; }
    }
    return best ? Math.atan2(best.y - (p.y - 16), best.x - p.x) : -Math.PI / 2;
  }

  function hurt(d) {
    const p = S.p;
    if (S.test || p.dead || p.inv > 0 || p.skill === 'schild' || p.skill === 'phase' || S.over) return;
    p.sDelay = S.st.sDelay; p.inv = 0.35; p.flash = 0.25; S.shake = Math.max(S.shake, 7);
    SP.audio.play(p.shield >= d ? 'shieldHit' : 'hullHit');
    if (p.shield > 0) { const a = Math.min(p.shield, d); p.shield -= a; d -= a; }
    p.hull -= d;
    if (p.hull <= 0) {
      p.hull = 0; p.dead = true;
      SP.audio.play('playerBoom'); SP.audio.music('none');
      explosion(p.x, p.y, S.ship.color, 50, 36); explosion(p.x, p.y, '#ffffff', 20, 22);
      S.shake = 18; S.over = 'lose'; S.overT = 1.9;
    }
  }

  /* ---------- Waffe ---------- */
  /* Übernimmt geänderte Schiffswerte (eingesammelte Upgrades, Testwaffen) in die laufende Mission. */
  function refreshStats() {
    const p = S.p, old = S.weapons;
    S.st = SP.shipStats(S.shipId, S.test ? S.extra : null);
    S.weapons = S.test ? SP.loadout(testKeys(), S.st, testCoKey()) : SP.shipLoadout(S.st);
    S.weapons.forEach(function (w) {
      const o = old.filter(function (x) { return x.key === w.key && !x.aim === !w.aim; })[0];
      if (o) { w.fireT = o.fireT; w.on = o.on; }
    });
    S.crit = S.st.crit; S.maxShield = S.st.shield; p.cdMax = S.st.cd; p.cd = Math.min(p.cd, p.cdMax);
    S.beams.length = 0; weaponButtons();
  }
  /* ---------- Aussehen der Geschosse ----------
     Jede Waffe hat eine eigene Farbe (color), eine Kernfarbe (c2) und eine Form, die sich aus ihren Zutaten ergibt
     (tg = enthaltene Basiswaffen): Gewehr = lange Nadel, Streulauf = Raute/Ring, Kanone = kurze Kapsel bzw. Außenring,
     Laser = Funkelkreuz/Seitenlinien, Flammen = Glutschweif/Zackenkranz, Energieblase = Halo. */
  const NOTAG = {};
  function rainbow(t, ph) { return 'hsl(' + Math.floor((t * 260 + (ph || 0) * 57) % 360) + ',100%,62%)'; }
  function drawShot(c, b, t) {
    const g = b.tg || NOTAG, col = b.rb ? rainbow(t, b.ph) : b.color, c2 = b.c2 || '#ffffff', c3 = b.c3 || '#ff3d2e', ph = b.ph || 0;
    if (b.form === 'flame') {
      const k = b.life / b.max, r = b.r * (1 + 2.2 * (1 - k));
      c.globalAlpha = 0.5 * k; c.fillStyle = k > 0.6 ? c2 : k > 0.3 ? col : c3;
      c.beginPath(); c.arc(b.x, b.y, r, 0, TAU); c.fill();
      return;
    }
    const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp, r = b.r, x = b.x, y = b.y;
    if (g.flamme) {   // Glutschweif hinter dem Geschoss
      const L = r * (3.2 + 1.6 * Math.sin(t * 40 + ph)), w = r * 0.9;
      c.globalAlpha = 0.7; c.fillStyle = c3;
      c.beginPath(); c.moveTo(x - uy * w, y + ux * w); c.lineTo(x + uy * w, y - ux * w); c.lineTo(x - ux * L, y - uy * L); c.fill();
    }
    if (b.form === 'orb') {
      if (g.rakete) { const fl = r * (2.6 + Math.sin(t * 50 + ph)); c.globalAlpha = 0.8; c.fillStyle = c3; c.beginPath(); c.moveTo(x - uy * r * 0.8, y + ux * r * 0.8); c.lineTo(x + uy * r * 0.8, y - ux * r * 0.8); c.lineTo(x - ux * fl, y - uy * fl); c.fill(); }
      if (g.drohne) { const a = t * 14 + ph, R = r * 1.9; c.globalAlpha = 0.9; c.fillStyle = c2; c.beginPath(); c.arc(x + Math.cos(a) * R, y + Math.sin(a) * R, r * 0.3, 0, TAU); c.arc(x - Math.cos(a) * R, y - Math.sin(a) * R, r * 0.3, 0, TAU); c.fill(); }
      if (g.welle) { c.fillStyle = c2; for (let i = 1; i <= 3; i++) { const o = Math.sin(i * 1.9 + ph) * r; c.globalAlpha = 0.6 - i * 0.15; c.beginPath(); c.arc(x - ux * i * r * 1.7 - uy * o, y - uy * i * r * 1.7 + ux * o, r * 0.3, 0, TAU); c.fill(); } }
      const pr = r * (1 + 0.14 * Math.sin(t * 18 + ph));
      if (g.streu) {            // hohler Ring
        c.globalAlpha = 0.95; c.strokeStyle = col; c.lineWidth = r * 0.55; c.beginPath(); c.arc(x, y, pr, 0, TAU); c.stroke();
        c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.32, 0, TAU); c.fill();
      } else if (g.gewehr) {    // gestreckter Bolzen
        const a = Math.atan2(uy, ux);
        c.globalAlpha = 0.8; c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r * 2.3, r * 0.8, a, 0, TAU); c.fill();
        c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.ellipse(x, y, r * 1.3, r * 0.35, a, 0, TAU); c.fill();
      } else {                  // volle Kugel
        c.globalAlpha = 0.75; c.fillStyle = col; c.beginPath(); c.arc(x, y, pr, 0, TAU); c.fill();
        c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.5, 0, TAU); c.fill();
      }
      if (g.kanone) { c.globalAlpha = 0.6; c.strokeStyle = col; c.lineWidth = 1.3; c.beginPath(); c.arc(x, y, r * 1.75, 0, TAU); c.stroke(); }
      if (g.laser) {            // rotierendes Funkelkreuz
        const a = t * 6 + ph, L = r * 2.2;
        c.globalAlpha = 0.9; c.strokeStyle = c2; c.lineWidth = 1.4; c.beginPath();
        c.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L);
        c.moveTo(x + Math.sin(a) * L, y - Math.cos(a) * L); c.lineTo(x - Math.sin(a) * L, y + Math.cos(a) * L); c.stroke();
      }
      if (g.flamme) {           // Zackenkranz
        c.globalAlpha = 0.85; c.strokeStyle = c3; c.lineWidth = 1.5; c.beginPath();
        for (let i = 0; i < 6; i++) { const a = -t * 5 + ph + i * TAU / 6; c.moveTo(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15); c.lineTo(x + Math.cos(a) * r * 1.9, y + Math.sin(a) * r * 1.9); }
        c.stroke();
      }
      return;
    }
    /* Projektile */
    if (g.welle) {              // drei verblassende Punkte in Schlangenlinie hinter dem Geschoss
      c.fillStyle = c2;
      for (let i = 1; i <= 3; i++) { const o = Math.sin(i * 1.9 + ph) * r * 1.3; c.globalAlpha = 0.6 - i * 0.15; c.beginPath(); c.arc(x - ux * i * r * 2.1 - uy * o, y - uy * i * r * 2.1 + ux * o, r * 0.42, 0, TAU); c.fill(); }
    }
    if (g.drohne) {             // zwei kreisende Rotorpunkte
      const a = t * 14 + ph, R = r * 2;
      c.globalAlpha = 0.9; c.fillStyle = c2;
      c.beginPath(); c.arc(x + Math.cos(a) * R, y + Math.sin(a) * R, r * 0.4, 0, TAU); c.arc(x - Math.cos(a) * R, y - Math.sin(a) * R, r * 0.4, 0, TAU); c.fill();
    }
    if (g.rakete && b.form !== 'orb') {   // Raketenkörper mit Spitze, Leitwerk und Triebwerksflamme
      const L = r * 3.4, w = r * 0.95, fx = x - ux * L, fy = y - uy * L, fl = r * (2 + Math.sin(t * 50 + ph));
      c.globalAlpha = 0.85; c.fillStyle = c3; c.beginPath(); c.moveTo(fx - uy * w * 0.8, fy + ux * w * 0.8); c.lineTo(fx + uy * w * 0.8, fy - ux * w * 0.8); c.lineTo(fx - ux * fl, fy - uy * fl); c.fill();
      c.globalAlpha = 0.95; c.strokeStyle = col; c.lineWidth = w * 2; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x, y); c.lineTo(fx, fy); c.stroke(); c.lineCap = 'round';
      c.fillStyle = c2; c.globalAlpha = 1; c.beginPath(); c.moveTo(x + ux * r * 1.9, y + uy * r * 1.9); c.lineTo(x - uy * w, y + ux * w); c.lineTo(x + uy * w, y - ux * w); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(fx - uy * w * 2.1, fy + ux * w * 2.1); c.lineTo(fx + uy * w * 2.1, fy - ux * w * 2.1); c.lineTo(fx + ux * r * 1.5, fy + uy * r * 1.5); c.fill();
    } else if (g.drohne && b.form !== 'orb' && !g.gewehr && !g.streu && !g.kanone) {   // kleine Dreiecksdrohne
      const a = r * 2.1, w = r * 1.5;
      c.globalAlpha = 0.95; c.strokeStyle = col; c.lineWidth = 1.8; c.beginPath();
      c.moveTo(x + ux * a, y + uy * a); c.lineTo(x - ux * a - uy * w, y - uy * a + ux * w); c.lineTo(x - ux * a * 0.4, y - uy * a * 0.4); c.lineTo(x - ux * a + uy * w, y - uy * a - ux * w); c.closePath(); c.stroke();
      c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.5, 0, TAU); c.fill();
    } else
    if (g.gewehr) {             // lange Nadel mit heller Spitze
      const L = Math.min(30, sp * 0.03);
      c.globalAlpha = 0.9; c.strokeStyle = col; c.lineWidth = r * 1.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * L, y - uy * L); c.stroke();
      c.globalAlpha = 1; c.strokeStyle = c2; c.lineWidth = r * 0.45; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * L * 0.55, y - uy * L * 0.55); c.stroke();
    } else if (g.streu) {       // Raute
      const a = r * 1.9, w = r * 1.1;
      c.globalAlpha = 0.9; c.fillStyle = col; c.beginPath();
      c.moveTo(x + ux * a, y + uy * a); c.lineTo(x - uy * w, y + ux * w); c.lineTo(x - ux * a, y - uy * a); c.lineTo(x + uy * w, y - ux * w); c.fill();
      c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.45, 0, TAU); c.fill();
    } else if (g.kanone) {      // kurze, dicke Kapsel
      c.globalAlpha = 0.9; c.strokeStyle = col; c.lineWidth = r * 1.9; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * 7, y - uy * 7); c.stroke();
      c.globalAlpha = 1; c.strokeStyle = c2; c.lineWidth = r * 0.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * 3, y - uy * 3); c.stroke();
    } else {                    // einfache Kugel (Pistole, Wingmen, Skill)
      c.globalAlpha = 0.9; c.fillStyle = col; c.beginPath(); c.arc(x, y, r * 1.2, 0, TAU); c.fill();
      c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.55, 0, TAU); c.fill();
    }
    if (g.laser) {              // zwei Seitenlinien wie ein Energiebolzen
      const L = 12, w = r * 1.5;
      c.globalAlpha = 0.8; c.strokeStyle = c2; c.lineWidth = 1.2; c.beginPath();
      c.moveTo(x - uy * w, y + ux * w); c.lineTo(x - uy * w - ux * L, y + ux * w - uy * L);
      c.moveTo(x + uy * w, y - ux * w); c.lineTo(x + uy * w - ux * L, y - ux * w - uy * L); c.stroke();
    }
    if (g.blase) { c.globalAlpha = 0.55; c.strokeStyle = c2; c.lineWidth = 1.3; c.beginPath(); c.arc(x, y, r * 2.1, 0, TAU); c.stroke(); }
  }
  function drawBeam(c, bm, t) {
    const g = bm.tg || NOTAG, col = bm.rb ? rainbow(t, 0) : bm.color, c2 = bm.c2 || '#ffffff', c3 = bm.c3 || '#ff3d2e';
    const ox = bm.x, oy = bm.y, ux = Math.cos(bm.a), uy = Math.sin(bm.a), ex = ox + ux * bm.len, ey = oy + uy * bm.len, fl = 0.85 + 0.15 * Math.sin(t * 60);
    const line = function () { c.beginPath(); c.moveTo(ox, oy); c.lineTo(ex, ey); c.stroke(); };
    if (g.flamme) { c.strokeStyle = c3; c.globalAlpha = 0.3; c.lineWidth = bm.half * 3.2 * (0.8 + 0.3 * Math.sin(t * 37)) + 5; line(); }
    c.strokeStyle = col; c.globalAlpha = 0.55; c.lineWidth = bm.half * 2 * fl + 3; line();
    c.strokeStyle = c2; c.globalAlpha = 0.95; c.lineWidth = Math.max(1.5, bm.half * 0.7 * fl);
    if (g.kanone) { c.setLineDash([12, 9]); c.lineDashOffset = -t * 420; }   // Pulse laufen den Strahl entlang
    line(); c.setLineDash([]);
    if (g.streu) {              // helle Randlinien
      const w = bm.half + 1.5;
      c.globalAlpha = 0.7; c.lineWidth = 1.2; c.beginPath();
      c.moveTo(ox - uy * w, oy + ux * w); c.lineTo(ex - uy * w, ey + ux * w); c.moveTo(ox + uy * w, oy - ux * w); c.lineTo(ex + uy * w, ey - ux * w); c.stroke();
    }
    if (g.gewehr || g.blase) {  // Ringe (Gewehr: Querstriche, Energieblase: Kugeln) wandern den Strahl entlang
      const step = g.blase ? 46 : 30, off = (t * 380) % step, w = bm.half + 5;
      c.globalAlpha = 0.85; c.strokeStyle = g.blase ? col : c2; c.fillStyle = c2; c.lineWidth = 1.5;
      for (let d = off; d < bm.len; d += step) {
        const px = ox + ux * d, py = oy + uy * d;
        if (g.blase) { c.beginPath(); c.arc(px, py, bm.half * 0.9 + 3, 0, TAU); c.fill(); }
        else { c.beginPath(); c.moveTo(px - uy * w, py + ux * w); c.lineTo(px + uy * w, py - ux * w); c.stroke(); }
      }
    }
    c.fillStyle = col; c.globalAlpha = 0.7; c.beginPath(); c.arc(ex, ey, bm.half + 4 + rand(0, 3), 0, TAU); c.fill();
  }

  /* ---------- Icons fürs Inventar ----------
     Das Icon einer Waffe zeigt ihre echten Geschosse (dieselben Zeichenroutinen wie im Flug), schräg nach rechts oben. */
  SP.drawWeaponIcon = function (c, k, s) {
    const w = SP.buildWeapon(k), n = Math.min(w.count, 3), A = -Math.PI / 4, ox = 13, oy = 51;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s, s);
    c.save(); c.scale(s / 64, s / 64); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    const base = { color: w.color, c2: w.c2, c3: w.c3, tg: w.tg, rb: false, ph: 0.6, form: w.form };
    for (let i = 0; i < n; i++) {
      const a = A + (n > 1 ? (i / (n - 1) - 0.5) * Math.max(0.6, Math.min(1.1, w.arc * 2)) : 0), ux = Math.cos(a), uy = Math.sin(a);
      if (w.form === 'beam') {
        const bm = Object.assign({}, base, { x: ox, y: oy, a: a, len: 46, half: Math.min(6, 2.2 * w.width) });
        drawBeam(c, bm, 0.31);
      } else if (w.form === 'flame') {
        for (let d = 6; d <= 44; d += 6.5) {
          const k2 = 1 - d / 50;
          drawShot(c, Object.assign({}, base, { x: ox + ux * d, y: oy + uy * d, vx: ux, vy: uy, r: 3.4 * Math.min(1.6, w.range), life: k2, max: 1 }), 0.3);
        }
      } else {
        const r = Math.min(10, (w.form === 'orb' ? 6.5 : 5) * Math.sqrt(w.size)), far = n > 1 ? 32 : 36;
        const shot = function (d) { drawShot(c, Object.assign({}, base, { x: ox + ux * d, y: oy + uy * d, vx: ux * w.speed, vy: uy * w.speed, r: r, life: 1, max: 1 }), 0.3); };
        if (w.rate / (1 + SP.WUP.rate.per * w.upRate) >= 4.5 && n === 1) shot(far - 20);   // Schnellfeuer: zwei Geschosse hintereinander
        shot(far);
      }
    }
    c.restore(); c.globalAlpha = 1;
  };
  SP.drawUpIcon = function (c, kind, s) {
    const col = SP.WUP[kind].color;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s, s);
    c.save(); c.scale(s / 64, s / 64); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 5;
    if (kind === 'rate') {   // drei Pfeilspitzen nach oben
      for (let i = 0; i < 3; i++) { const y = 20 + i * 13; c.globalAlpha = 1 - i * 0.25; c.beginPath(); c.moveTo(18, y + 10); c.lineTo(32, y - 4); c.lineTo(46, y + 10); c.stroke(); }
    } else {                 // Fadenkreuz mit Stern
      c.lineWidth = 3; c.beginPath(); c.arc(32, 32, 17, 0, TAU); c.stroke();
      c.beginPath(); c.moveTo(32, 8); c.lineTo(32, 20); c.moveTo(32, 44); c.lineTo(32, 56); c.moveTo(8, 32); c.lineTo(20, 32); c.moveTo(44, 32); c.lineTo(56, 32); c.stroke();
      c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, r = i % 2 ? 3.5 : 10; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } c.closePath(); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(32, 32, 2.5, 0, TAU); c.fill();
    }
    c.restore(); c.globalAlpha = 1;
  };

  /* Besondere Flugbahnen: Zielsuche (dreht auf den nächsten Gegner ein), Rakete (beschleunigt), Welle (pendelt seitlich). */
  function steerShot(b, dt) {
    let sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1;
    if (b.homing) {
      let best = null, bd = 1e9;
      for (const e of S.enemies) {
        if (e.dead || e.y < 0 || (b.hit && b.hit.indexOf(e) >= 0)) continue;
        const dx = e.x - b.x, dy = e.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < bd) { bd = d2; best = e; }
      }
      if (best) {
        const cur = Math.atan2(b.vy, b.vx);
        let da = Math.atan2(best.y - b.y, best.x - b.x) - cur;
        while (da > Math.PI) da -= TAU;
        while (da < -Math.PI) da += TAU;
        const a = cur + Math.max(-b.homing * dt, Math.min(b.homing * dt, da));
        b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
      }
    }
    if (b.rocket && sp < b.vmax) {
      const k = 1 + 2.4 * dt;
      b.vx *= k; b.vy *= k; sp *= k;
      if (Math.random() < dt * 40) S.parts.push({ x: b.x, y: b.y, vx: -b.vx * 0.15 + rand(-20, 20), vy: -b.vy * 0.15 + rand(-20, 20), life: 0.25, max: 0.25, color: b.c3 || '#ffb01a' });
    }
    if (b.wave) {   // seitlicher Versatz als Differenz zweier Sinuswerte, damit die Grundrichtung erhalten bleibt
      const f = 11, d = (Math.sin(f * (b.age + dt)) - Math.sin(f * b.age)) * b.wave;
      b.x += -b.vy / sp * d; b.y += b.vx / sp * d;
    }
    b.age += dt;
  }

  function shoot(w) {
    const p = S.p, n = w.count;
    SP.audio.shot(w);
    for (let i = 0; i < n; i++) {
      const a = (w.aim ? S.aimA : -Math.PI / 2) + (n > 1 ? (i / (n - 1) - 0.5) * w.arc : 0) + rand(-w.jitter, w.jitter);
      const flame = w.form === 'flame';
      const sp = w.speed * (flame ? rand(0.8, 1.1) : 1);
      const life = flame ? 0.55 * w.range * rand(0.85, 1.1) : w.homing ? 5 : 4;
      S.pb.push({
        x: p.x + (n > 1 && w.arc < 0.05 ? (i - (n - 1) / 2) * 5 : 0), y: p.y - 16,   // alle Waffen feuern aus der Bugmündung
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, form: w.form, dmg: w.dmg,
        r: (w.form === 'orb' ? 5 : flame ? 5 : 3) * w.size,
        pierce: flame ? 999 : w.pierce, hit: null, life: life, max: life,
        burn: w.burn, explode: flame ? 0 : w.explode, color: w.color, c2: w.c2, c3: w.c3, tg: w.tg, rb: w.rb, ph: rand(0, TAU), crit: w.crit,
        age: 0, wave: w.wave ? (w.form === 'flame' ? 12 : 24) * w.wave * ((w.flip = !w.flip) ? 1 : -1) : 0, rocket: w.rocket, vmax: sp * 3.2, homing: w.homing ? 4.2 : 0
      });
    }
  }
  function hitEnemy(b, e) {
    let d = b.dmg, crit = false;
    if (!b.nocrit && Math.random() < (b.crit === undefined ? S.crit : b.crit)) { d *= 2; crit = true; }
    damage(e, d, crit);
    SP.audio.play('hit');
    if (b.burn && !e.dead) { e.burn = Math.max(e.burn, b.burn); e.burnT = 3; }
    if (b.explode) {
      ring(b.x, b.y, b.explode, b.color, 0.3);
      for (const o of S.enemies) {
        if (o === e || o.dead || o.y < -o.r) continue;
        const dx = o.x - b.x, dy = o.y - b.y, rr = b.explode + o.r;
        if (dx * dx + dy * dy < rr * rr) damage(o, d * 0.5, false);
      }
    }
    if (b.form !== 'flame')
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * TAU, v = rand(40, 130), l = rand(0.12, 0.28);
        S.parts.push({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: l, max: l, color: b.color });
      }
  }
  function updateBeam(dt, boost, w) {
    const p = S.p, n = w.count, oy = p.y - 16, bx = p.x;
    const dps = w.dmg * w.rate * boost * (1 + w.crit);
    SP.audio.beam(w);
    for (let i = 0; i < n; i++) {
      const a = (w.aim ? S.aimA : -Math.PI / 2) + (n > 1 ? (i / (n - 1) - 0.5) * w.arc : 0) + (w.wave ? 0.24 * Math.sin(S.t * 3.4 + i * 1.3) : 0);
      const dx = Math.cos(a), dy = Math.sin(a), half = 3 * w.width, hits = [];
      for (const e of S.enemies) {
        if (e.dead || e.y < -e.r) continue;
        const rx = e.x - bx, ry = e.y - oy, along = rx * dx + ry * dy;
        if (along < 0) continue;
        if (Math.abs(rx * dy - ry * dx) < half + e.r) hits.push({ d: along, e: e });
      }
      hits.sort(function (u, v) { return u.d - v.d; });
      let len = H + 200, cnt = 0;
      for (const h of hits) {
        damage(h.e, dps * dt, false);
        if (w.burn && !h.e.dead) { h.e.burn = Math.max(h.e.burn, w.burn); h.e.burnT = 3; }
        if (Math.random() < 0.5) {
          const l = rand(0.1, 0.25), sa = Math.random() * TAU;
          S.parts.push({ x: h.e.x + rand(-half, half), y: h.e.y + h.e.r * 0.5, vx: Math.cos(sa) * 90, vy: Math.sin(sa) * 90, life: l, max: l, color: w.color });
        }
        cnt++;
        if (cnt > w.pierce) { len = Math.max(10, h.d - h.e.r * 0.4); break; }
      }
      S.beams.push({ a: a, len: len, half: half, x: bx, y: oy, color: w.color, c2: w.c2, c3: w.c3, tg: w.tg, rb: w.rb });
    }
  }
  function useSkill() {
    const p = S.p;
    if (p.cd > 0 || p.dead || S.over) return;
    p.cd = p.cdMax;
    const id = S.ship.skill.id, col = S.ship.color;
    SP.audio.play('skill', { id: id });
    if (id === 'nova') {
      for (let i = 0; i < 32; i++) {
        const a = i / 32 * TAU;
        S.pb.push({ x: p.x, y: p.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, form: 'bullet', dmg: 10 * S.st.dmg * 4 + 20,
          r: 4, pierce: 999, hit: null, life: 2, max: 2, burn: 0, explode: 0, color: col, nocrit: true });
      }
      clearBullets(p.x, p.y, 150); ring(p.x, p.y, 150, col, 0.5); S.shake = 6;
    } else if (id === 'schild') {
      p.skill = 'schild'; p.skillT = 3.5; p.shield = S.maxShield;
      clearBullets(p.x, p.y, 210); ring(p.x, p.y, 210, col, 0.55);
      for (const e of S.enemies) {
        const dx = e.x - p.x, dy = e.y - p.y;
        if (!e.dead && dx * dx + dy * dy < 210 * 210) damage(e, 60 * S.st.dmg, false);
      }
    } else if (id === 'phase') {
      p.skill = 'phase'; p.skillT = 4; ring(p.x, p.y, 90, col, 0.4);
    } else if (id === 'overcharge') {
      p.skill = 'overcharge'; p.skillT = 5; p.heat = 0; p.overheat = false; ring(p.x, p.y, 110, col, 0.5);
    }
  }
  function clearBullets(x, y, r) {
    S.eb = S.eb.filter(function (b) {
      const dx = b.x - x, dy = b.y - y;
      if (dx * dx + dy * dy > r * r) return true;
      S.parts.push({ x: b.x, y: b.y, vx: 0, vy: -30, life: 0.3, max: 0.3, color: b.color });
      return false;
    });
  }

  /* ---------- Boss-Verhalten ---------- */
  function burst(e, dt, gap, fn) {
    if (e.burst > 0) { e.bt -= dt; if (e.bt <= 0) { e.bt = gap; e.burst--; fn(); } }
  }
  const bossAI = {
    goliath: function (e, dt) {
      if (e.y < 120) { e.y += 60 * dt; return; }
      e.x = W / 2 + Math.sin(e.t * 0.5) * 110;
      const rage = e.hp < e.maxhp * 0.4;
      e.t1 -= dt;
      if (e.t1 <= 0) { e.t1 = rage ? 1.6 : 2.2; fan(e.x, e.y + 30, aimFrom(e.x, e.y) * 0.35 + Math.PI / 2 * 0.65, 5, 1.2, 140); }
      e.t2 -= dt;
      if (e.t2 <= 0) { e.t2 = 6; e.burst = rage ? 3 : 2; e.bt = 0; }
      burst(e, dt, 0.22, function () {
        eShot(e.x - 44, e.y + 12, aimFrom(e.x - 44, e.y + 12), 210, { color: '#ffb03d' });
        eShot(e.x + 44, e.y + 12, aimFrom(e.x + 44, e.y + 12), 210, { color: '#ffb03d' });
      });
    },
    hydra: function (e, dt) {
      if (e.y < 110 && e.t < 4) { e.y += 70 * dt; return; }
      e.x = W / 2 + Math.sin(e.t * 1.5) * 145;
      e.y = 110 + Math.sin(e.t * 2.3) * 28;
      const rage = e.hp < e.maxhp * 0.5;
      e.t1 -= dt;
      if (e.t1 <= 0) { e.t1 = rage ? 1.1 : 1.45; e.burst = 3; e.bt = 0; }
      burst(e, dt, 0.11, function () { eShot(e.x, e.y + 26, aimFrom(e.x, e.y + 26), 275, { color: '#7dffd0' }); });
      e.t2 -= dt;
      if (e.t2 <= 0) {
        e.t2 = 4.2;
        fan(e.x - 34, e.y + 10, Math.PI / 2 + 0.25, 5, 0.9, 150);
        fan(e.x + 34, e.y + 10, Math.PI / 2 - 0.25, 5, 0.9, 150);
      }
      if (rage) {
        e.t3 -= dt;
        if (e.t3 <= 0) { e.t3 = 5.5; spawnEnemy('kamikaze', e.x - 30, e.y); spawnEnemy('kamikaze', e.x + 30, e.y); }
      }
    },
    leviathan: function (e, dt) {
      if (e.y < 130) { e.y += 55 * dt; return; }
      e.x = W / 2 + Math.sin(e.t * 0.4) * 90;
      const f = e.hp / e.maxhp, ph = f > 0.66 ? 1 : f > 0.33 ? 2 : 3;
      if (ph !== e.phase) {
        e.phase = ph; S.eb.length = 0; e.t1 = 1.4; e.t2 = 1.8; e.t3 = 2;
        ring(e.x, e.y, 260, e.def.color, 0.7); S.shake = 10;
        S.banner = { txt: 'PHASE ' + ph, life: 1.5, warn: true };
      }
      e.t1 -= dt;
      if (ph === 1) {
        if (e.t1 <= 0) { e.t1 = 0.13; e.a += 0.47; eShot(e.x, e.y, e.a, 150); }
      } else if (ph === 2) {
        if (e.t1 <= 0) { e.t1 = 1.6; fan(e.x, e.y + 30, Math.PI / 2, 9, 1.7, 160); }
        e.t2 -= dt;
        if (e.t2 <= 0) { e.t2 = 0.75; eShot(e.x, e.y + 30, aimFrom(e.x, e.y + 30), 240, { color: '#ffb03d' }); }
      } else {
        if (e.t1 <= 0) { e.t1 = 0.17; e.a += 0.39; eShot(e.x, e.y, e.a, 165); eShot(e.x, e.y, Math.PI - e.a, 165, { color: '#ffb03d' }); }
        e.t3 -= dt;
        if (e.t3 <= 0) { e.t3 = 4.5; for (let i = -1; i <= 1; i++) spawnEnemy('drone', e.x + i * 60, e.y + 20); }
      }
    }
  };

  /* ---------- Simulation ---------- */
  function update(dt) {
    const p = S.p, st = S.st;
    S.t += dt;
    if (S.shake > 0) S.shake = Math.max(0, S.shake - 40 * dt);
    if (S.banner) { S.banner.life -= dt; if (S.banner.life <= 0) S.banner = null; }

    /* Wellen */
    while (S.qi < S.queue.length && S.queue[S.qi].t <= S.t) { const q = S.queue[S.qi++]; spawnEnemy(q.type, q.x); }
    if (S.test) { // Testgelände: endlose, harmlose Ziele
      S.spT -= dt;
      if (S.spT <= 0 && S.enemies.length < 16) {
        S.spT = 0.9;
        const k = S.spK++ % 12, x = W * (0.12 + 0.76 * ((S.spK * 0.37) % 1));
        spawnEnemy(k === 5 ? 'jaeger' : k === 8 ? 'schuetze' : k === 11 ? 'panzer' : 'drone', x);
      }
    }
    /* Upgrade-Drops: beim nächsten Abschuss nach Ablauf, notfalls von oben */
    S.dropT -= dt;
    if (S.dropT < -4 && !S.over) dropPickup(rand(40, W - 40), -20);
    if (!S.test && !S.bossSpawned && S.qi >= S.queue.length) {
      const lastT = S.queue.length ? S.queue[S.queue.length - 1].t : 0;
      if (S.enemies.length === 0 || S.t > lastT + 10) spawnBoss();
    }

    /* Spieler */
    if (!p.dead) {
      if (p.skillT > 0) { p.skillT -= dt; if (p.skillT <= 0) p.skill = null; }
      if (p.cd > 0) p.cd = Math.max(0, p.cd - dt);
      if (p.inv > 0) p.inv -= dt;
      if (p.flash > 0) p.flash -= dt;
      const phase = p.skill === 'phase';
      let kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
      let ky = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
      /* Flug mit leichter Trägheit: die Geschwindigkeit nähert sich dem Sollwert an, statt sofort zu springen. */
      /* Energie: Booster ziehen beim Schub, Schildgeneratoren beim Aufladen. Ist der Speicher leer,
         laufen beide nur noch im Verhältnis Erzeugung/Bedarf (p.pf). */
      const EN = SP.ENERGY, charging = p.sDelay <= 0 && p.shield < S.maxShield;
      const vfull = st.speed * (phase ? 1.4 : 1);
      const thrust = Math.min(1, Math.sqrt(p.vx * p.vx + p.vy * p.vy) / vfull);
      const repairing = st.repair > 0 && p.hull < st.hull;
      let demand = st.drawBoost * (0.15 + 0.85 * thrust) + (charging ? st.drawShield : 0) + (repairing ? st.drawRepair : 0);
      if (!p.overheat && !S.over) for (const w of S.weapons) if (w.on) demand += w.draw;   // Waffenkühler
      p.energy = Math.max(0, Math.min(st.energyCap, p.energy + (st.energyGen - demand) * dt));
      p.pf = p.energy > 0 ? 1 : Math.min(1, st.energyGen / demand);
      const vmax = vfull * (EN.BOOST_MIN + (1 - EN.BOOST_MIN) * p.pf);
      if (repairing) p.hull = Math.min(st.hull, p.hull + st.repair * p.pf * dt);
      /* Flug: leichte Beschleunigung und leichtes Abbremsen, aber kein Zurückfedern.
         Tasten: Schub in Richtung der Tasten; ohne Taste bremst das Schiff aus und bleibt stehen, wo es ausrollt.
         Ziehen: das Schiff fliegt zum Zielpunkt und bremst davor rechtzeitig ab (Bremsen greift schneller als
         Beschleunigen, damit es nicht über das Ziel hinausschießt und zurückkommt). */
      let wx, wy, tau;
      if (kx || ky) {
        const l = Math.sqrt(kx * kx + ky * ky);
        wx = kx / l * vmax * 1.4; wy = ky / l * vmax * 1.4; tau = 0.10 / st.agility;
        p.keyMode = true;
      } else if (p.keyMode) {
        wx = 0; wy = 0; tau = 0.13 / st.agility;
      } else {
        const dx = p.tx - p.x, dy = p.ty - p.y;
        wx = dx / 0.10; wy = dy / 0.10;
        const wl = Math.sqrt(wx * wx + wy * wy), cap = vmax * 3;
        if (wl > cap) { wx *= cap / wl; wy *= cap / wl; }
        const braking = wx * wx + wy * wy < p.vx * p.vx + p.vy * p.vy;
        tau = (braking ? 0.03 : 0.08) / st.agility;
      }
      const k = Math.min(1, dt / tau);
      p.vx += (wx - p.vx) * k; p.vy += (wy - p.vy) * k;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.keyMode) { p.tx = p.x; p.ty = p.y; }
      if (p.x < 14) { p.x = 14; p.vx = 0; } else if (p.x > W - 14) { p.x = W - 14; p.vx = 0; }
      if (p.y < 50) { p.y = 50; p.vy = 0; } else if (p.y > H - 28) { p.y = H - 28; p.vy = 0; }
      p.bank += (Math.max(-1, Math.min(1, p.vx / (vmax * 1.2))) - p.bank) * Math.min(1, dt / 0.12);
      if (p.reflectT > 0) p.reflectT -= dt;
      if (p.sDelay > 0) p.sDelay -= dt; else if (charging) p.shield = Math.min(S.maxShield, p.shield + st.regen * p.pf * dt);

      /* Wingmen folgen versetzt und feuern Standardgeschosse */
      for (let i = 0; i < S.wings.length; i++) {
        const w = S.wings[i], side = i % 2 ? 1 : -1, rank = (i >> 1) + 1, f = Math.min(1, dt / 0.16);
        w.x += (p.x + side * 28 * rank - w.x) * f; w.y += (p.y + 12 * rank - w.y) * f;
      }
      if (S.wings.length && !S.over) {
        S.wingT -= dt;
        if (S.wingT <= 0) {
          S.wingT = 0.45;
          SP.audio.play('wing');
          for (const w of S.wings) S.pb.push({ x: w.x, y: w.y - 8, vx: 0, vy: -560, form: 'bullet', dmg: 6 * st.dmg, r: 2.5,
            pierce: 0, hit: null, life: 3, max: 3, burn: 0, explode: 0, color: S.ship.color });
        }
      }

      /* Hitze: aktive Waffen heizen auf, die Kühlung führt ab; bei 100 ist die Bewaffnung gesperrt. */
      S.beams.length = 0;
      p.heat = Math.max(0, p.heat - st.cool * dt);
      if (p.overheat && p.heat <= SP.HEAT_RESUME) p.overheat = false;
      if (!S.over && !p.overheat) {
        const over = p.skill === 'overcharge', boost = phase ? 1.5 : over ? 1.3 : 1;
        S.aimA = aimAngle();
        for (const w of S.weapons) {
          if (!w.on) continue;
          if (!over) p.heat += w.heatBase * (1 - w.cut * p.pf) * dt;   // ohne Strom kühlt der Waffenkühler nicht
          if (w.form === 'beam') { updateBeam(dt, boost, w); continue; }
          w.fireT -= dt * boost;
          let guard = 0;
          while (w.fireT <= 0 && guard++ < 6) { shoot(w); w.fireT += 1 / w.rate; }
        }
        if (p.heat >= 100) { p.heat = 100; p.overheat = true; S.beams.length = 0; text(p.x, p.y - 34, 'ÜBERHITZT', '#ff5566', true); }
      }
    } else S.beams.length = 0;
    if (!S.over) SP.audio.flags(p.overheat, p.pf < 1 && !p.dead, p.cd <= 0);

    /* Spielergeschosse */
    for (const b of S.pb) {
      if (b.homing || b.rocket || b.wave) steerShot(b, dt);
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.form === 'flame') { b.vx *= 1 - 1.6 * dt; b.vy *= 1 - 1.6 * dt; }
      if (b.life <= 0 || b.y < -30 || b.y > H + 30 || b.x < -30 || b.x > W + 30) { b.dead = true; continue; }
      const br = b.form === 'flame' ? b.r * (1 + 2.2 * (1 - b.life / b.max)) : b.r;
      for (const e of S.enemies) {
        if (e.dead || e.y < -e.r) continue;
        const dx = e.x - b.x, dy = e.y - b.y, rr = e.r + br;
        if (dx * dx + dy * dy > rr * rr) continue;
        if (b.hit && b.hit.indexOf(e) >= 0) continue;
        hitEnemy(b, e);
        if (b.pierce > 0) { b.pierce--; (b.hit || (b.hit = [])).push(e); }
        else { b.dead = true; break; }
      }
    }

    /* Gegner */
    for (const e of S.enemies) {
      if (e.dead) continue;
      e.t += dt;
      if (e.flash > 0) e.flash -= dt;
      if (e.boss) bossAI[e.type](e, dt);
      else {
        const d = e.def, sp = d.speed;
        if (d.ai === 'straight') e.y += sp * dt;
        else if (d.ai === 'sine') { e.y += sp * dt; e.x = Math.max(14, Math.min(W - 14, e.x0 + Math.sin(e.t * 2.2) * 55)); }
        else if (d.ai === 'hover') {
          if (e.t < 9) {
            if (e.y < e.ty) e.y += sp * dt;
            else { e.x += e.vx * dt; if (e.x < 30) e.vx = Math.abs(e.vx); else if (e.x > W - 30) e.vx = -Math.abs(e.vx); }
          } else e.y += sp * 1.5 * dt;
        } else if (d.ai === 'home') {
          if (!p.dead && e.y < p.y - 30) {
            let da = aimFrom(e.x, e.y) - e.ang;
            while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
            e.ang += Math.max(-1.8 * dt, Math.min(1.8 * dt, da));
          }
          e.x += Math.cos(e.ang) * sp * dt; e.y += Math.sin(e.ang) * sp * dt; e.rot = e.ang - Math.PI / 2;
        }
        if (d.fire && !S.test && e.y > 10 && e.y < H * 0.72 && !p.dead) {
          e.fireT -= dt;
          if (e.fireT <= 0) {
            e.fireT = d.fire.every;
            const v = d.fire.speed * (1 + 0.1 * S.idx);
            if (d.fire.type === 'down') eShot(e.x, e.y + e.r, Math.PI / 2, v);
            else if (d.fire.type === 'aim') eShot(e.x, e.y + e.r, aimFrom(e.x, e.y), v, { color: '#ff7ad9' });
            else fan(e.x, e.y + e.r, aimFrom(e.x, e.y), 3, 0.5, v, { color: '#c9a6ff' });
          }
        }
        if (e.y > H + 50 || e.x < -60 || e.x > W + 60) { e.dead = true; e.gone = true; continue; }
      }
      if (e.burnT > 0) {
        e.burnT -= dt; damage(e, e.burn * dt, false);
        if (e.dead) continue;
        if (Math.random() < 0.3) { const l = rand(0.2, 0.4); S.parts.push({ x: e.x + rand(-e.r, e.r) * 0.6, y: e.y, vx: rand(-15, 15), vy: rand(-70, -30), life: l, max: l, color: '#ff8a3d' }); }
        if (e.burnT <= 0) e.burn = 0;
      }
      e.accT -= dt;
      if (e.acc > 0 && e.accT <= 0) flushDmg(e);
      if (!p.dead && p.skill !== 'phase') {
        const dx = e.x - p.x, dy = e.y - p.y, rr = e.r + 9;
        if (dx * dx + dy * dy < rr * rr) {
          if (p.skill === 'schild') { if (!e.boss) kill(e); }
          else if (p.inv <= 0) { hurt((e.boss ? 25 : 18) * S.L.dmgMul); if (!e.boss) kill(e); else p.inv = 0.7; }
        }
      }
    }

    /* Gegnergeschosse */
    for (const b of S.eb) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y > H + 20 || b.y < -40 || b.x < -20 || b.x > W + 20) { b.dead = true; continue; }
      if (p.dead) continue;
      const dx = b.x - p.x, dy = b.y - p.y;
      if (p.skill === 'schild') { if (dx * dx + dy * dy < 32 * 32) b.dead = true; continue; }
      if (p.reflectT > 0 && p.skill !== 'phase') { // Reflexionsschild wirft Geschosse als eigene zurück
        if (dx * dx + dy * dy < 30 * 30) {
          b.dead = true;
          S.pb.push({ x: b.x, y: b.y, vx: -b.vx * 1.6, vy: -b.vy * 1.6, form: 'orb', dmg: b.dmg * 2 + 10, r: 4.5,
            pierce: 0, hit: null, life: 3, max: 3, burn: 0, explode: 0, color: '#9dffea', nocrit: true });
          ring(b.x, b.y, 16, '#9dffea', 0.2);
          SP.audio.play('reflect');
        }
        continue;
      }
      const rr = b.r + 5;
      if (dx * dx + dy * dy < rr * rr && p.skill !== 'phase') { if (p.inv <= 0) { hurt(b.dmg); b.dead = true; } }
    }

    /* Upgrade-Drops einsammeln */
    for (const u of S.pickups) {
      u.t += dt;
      const dx = p.x - u.x, dy = p.y - u.y, d2 = dx * dx + dy * dy;
      if (!p.dead && d2 < st.reach * st.reach) { const d = Math.sqrt(d2) || 1; u.x += dx / d * 260 * dt; u.y += dy / d * 260 * dt; }
      else u.y += 65 * dt;
      if (!p.dead && d2 < 26 * 26) { u.dead = true; applyPickup(u.type, u.w); }
      else if (u.y > H + 30) u.dead = true;
    }
    S.pickups = S.pickups.filter(alive);

    /* Effekte */
    for (const q of S.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - 2 * dt; q.vy *= 1 - 2 * dt; q.life -= dt; }
    for (const r of S.rings) { r.life -= dt; r.r = r.max * (1 - Math.pow(r.life / r.t, 2)); }
    for (const t of S.texts) { t.y -= 34 * dt; t.life -= dt; }

    S.pb = S.pb.filter(alive); S.eb = S.eb.filter(alive); S.enemies = S.enemies.filter(alive);
    S.parts = S.parts.filter(living); S.rings = S.rings.filter(living); S.texts = S.texts.filter(living);
    if (S.parts.length > 500) S.parts.splice(0, S.parts.length - 500);

    if (S.over) { S.overT -= dt; if (S.overT <= 0) finish(); }
  }
  function alive(o) { return !o.dead; }
  function living(o) { return o.life > 0; }

  /* ---------- Rendering ---------- */
  function render() {
    const c = ctx, p = S.p, t = S.t;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    c.fillStyle = '#03040b'; c.fillRect(0, 0, cv.width, cv.height);
    const sx = S.shake ? rand(-S.shake, S.shake) * 0.5 : 0, sy = S.shake ? rand(-S.shake, S.shake) * 0.5 : 0;
    c.setTransform(scale, 0, 0, scale, sx * scale, sy * scale);

    /* Nebel + Sterne (Parallax) */
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 2; i++) {
      const nx = W * (0.25 + 0.5 * i) + Math.sin(t * 0.07 + i * 2) * 60;
      const ny = ((t * (9 + i * 5) + i * 420) % (H + 500)) - 250;
      const g = c.createRadialGradient(nx, ny, 10, nx, ny, 250);
      g.addColorStop(0, S.L.tint); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.13; c.fillStyle = g; c.fillRect(nx - 250, ny - 250, 500, 500);
    }
    for (const s of stars) {
      const sp = 18 + s.z * 34, y = (s.y + t * sp) % (H + 10);
      c.globalAlpha = (0.3 + s.z * 0.25) * (0.75 + 0.25 * Math.sin(t * 2 + s.tw));
      c.fillStyle = s.z === 2 ? '#cfe6ff' : '#8fa6d8';
      c.fillRect(s.x, y, 1 + s.z * 0.5, 1 + s.z * (1 + sp * 0.03));
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';

    /* Gegner */
    for (const e of S.enemies) {
      const col = e.flash > 0 ? '#ffffff' : e.def.color;
      poly(c, SHAPES[e.type], e.x, e.y, 1, e.rot);
      neon(c, col, e.boss ? 2.6 : 2, e.flash > 0 ? 0.5 : 0.18);
      if (e.boss) {
        const pr = 9 + Math.sin(e.t * 4) * 2;
        c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.arc(e.x, e.y, pr, 0, TAU); c.stroke();
        c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(e.x, e.y, pr + 8, e.t * 2, e.t * 2 + 4); c.stroke();
      } else if (e.type === 'schuetze' || e.type === 'panzer') {
        c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(e.x, e.y, e.r * 0.4, 0, TAU); c.stroke();
      }
      if (e.burnT > 0) { c.globalAlpha = 0.35; c.fillStyle = '#ff8a3d'; c.beginPath(); c.arc(e.x, e.y, e.r * 0.8, 0, TAU); c.fill(); c.globalAlpha = 1; }
    }

    /* Spieler */
    if (!p.dead) {
      c.globalAlpha = p.skill === 'phase' ? 0.4 : (p.inv > 0 && (t * 30 | 0) % 2 ? 0.5 : 1);
      SP.drawShip(c, S.shipId, p.x, p.y, 1, t, p.bank);
      for (const w of S.wings) {
        poly(c, SHAPES.phantom, w.x, w.y, 0.5, 0); neon(c, S.ship.color, 1.5, 0.3);
      }
      c.globalAlpha = 1;
      if (p.shield > 0 || p.skill === 'schild') {
        const big = p.skill === 'schild';
        c.strokeStyle = big ? '#ffffff' : '#6fd8ff'; c.lineWidth = big ? 3 : 1.5;
        c.globalAlpha = big ? 0.9 : 0.12 + 0.3 * (p.shield / S.maxShield) * (p.flash > 0 ? 2 : 0.6);
        c.beginPath(); c.arc(p.x, p.y, big ? 30 + Math.sin(t * 20) * 2 : 24, 0, TAU); c.stroke(); c.globalAlpha = 1;
      }
      if (p.reflectT > 0) { // Reflexionsschild: rotierendes Sechseck, blinkt kurz vor Ablauf
        c.globalAlpha = p.reflectT < 2 ? 0.4 + 0.5 * Math.abs(Math.sin(t * 12)) : 0.9;
        c.strokeStyle = '#9dffea'; c.lineWidth = 2; c.beginPath();
        for (let i = 0; i <= 6; i++) { const a = t * 1.5 + i * TAU / 6; c.lineTo(p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 30); }
        c.stroke(); c.globalAlpha = 1;
      }
    }

    /* Upgrade-Drops */
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const u of S.pickups) {
      const wd = u.type === 'weapon', d = wd ? SP.MODULES[u.w.id] : SP.PICKUPS[u.type], pr = 11 + Math.sin(u.t * 6) * 1.5;
      const n = wd ? 4 : 6;   // Waffen als Raute, Upgrades als Sechseck
      c.beginPath();
      for (let i = 0; i < n; i++) { const a = (wd ? 0 : u.t * 1.2) + i * TAU / n; c.lineTo(u.x + Math.cos(a) * pr * (wd ? 1.2 : 1), u.y + Math.sin(a) * pr * (wd ? 1.2 : 1)); }
      c.closePath(); neon(c, d.color, 2, 0.3);
      c.fillStyle = '#ffffff'; c.font = '700 12px system-ui, sans-serif'; c.fillText(wd ? (u.w.lvl > 1 ? '+' + u.w.lvl : '+') : d.sym, u.x, u.y + 0.5);
    }
    c.textBaseline = 'alphabetic';
    /* gesammelte Upgrades unten links */
    let ux = 12;
    c.textAlign = 'left'; c.font = '700 11px system-ui, sans-serif';
    for (const key in S.up) {
      const n = key === 'reflekt' ? (p.reflectT > 0 ? Math.ceil(p.reflectT) + 's' : 0) : S.up[key];
      if (!n) continue;
      const s = SP.PICKUPS[key].sym + n;
      c.fillStyle = SP.PICKUPS[key].color; c.fillText(s, ux, H - 12); ux += c.measureText(s).width + 9;
    }

    /* Leuchtende Elemente additiv */
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const bm of S.beams) drawBeam(c, bm, t);
    for (const b of S.pb) drawShot(c, b, t);
    for (const b of S.eb) {
      c.globalAlpha = 0.85; c.fillStyle = b.color; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill();
      c.globalAlpha = 1; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(b.x, b.y, b.r * 0.45, 0, TAU); c.fill();
    }
    c.lineWidth = 1.6;
    for (const q of S.parts) {
      c.globalAlpha = Math.max(0, q.life / q.max); c.strokeStyle = q.color;
      c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * 0.04, q.y - q.vy * 0.04 - 0.5); c.stroke();
    }
    for (const r of S.rings) {
      c.globalAlpha = Math.max(0, r.life / r.t); c.strokeStyle = r.color; c.lineWidth = 2.5;
      c.beginPath(); c.arc(r.x, r.y, r.r, 0, TAU); c.stroke();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';

    /* Schadenszahlen + Banner */
    c.textAlign = 'center';
    for (const x of S.texts) {
      c.globalAlpha = Math.min(1, x.life * 3); c.fillStyle = x.color;
      c.font = (x.big ? '700 15px' : '600 11px') + ' system-ui, sans-serif';
      c.fillText(x.txt, x.x, x.y);
    }
    if (S.banner) {
      const b = S.banner;
      c.globalAlpha = Math.min(1, b.life * 2) * (b.warn ? 0.6 + 0.4 * Math.sin(t * 14) : 1);
      c.fillStyle = b.warn ? '#ff5566' : '#bfeaff';
      c.font = '700 24px system-ui, sans-serif';
      c.fillText(b.txt, W / 2, H * 0.36);
    }
    c.globalAlpha = 1;

    if (SP.save.bloom) bloom();
  }
  /* Bloom: Szene mehrfach verkleinern und weich additiv zurücklegen. */
  function bloom() {
    let src = cv;
    for (const b of bl) { b.x.drawImage(src, 0, 0, b.c.width, b.c.height); src = b.c; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5; ctx.drawImage(bl[1].c, 0, 0, cv.width, cv.height);
    ctx.globalAlpha = 0.5; ctx.drawImage(bl[2].c, 0, 0, cv.width, cv.height);
    ctx.globalAlpha = 0.45; ctx.drawImage(bl[3].c, 0, 0, cv.width, cv.height);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  /* ---------- HUD ---------- */
  const H_ = {};
  function hud(reset) {
    if (reset || !H_.hull) {
      ['hull', 'shield', 'heat', 'energy', 'credits', 'boss', 'bossbar', 'bossname', 'skill'].forEach(function (k) { H_[k] = document.getElementById('hud-' + k); });
      H_.skill.textContent = S.ship.skill.name;
    }
    const p = S.p;
    H_.hull.style.width = (100 * p.hull / S.st.hull) + '%';
    H_.shield.style.width = (100 * p.shield / S.maxShield) + '%';
    H_.heat.style.width = p.heat + '%'; H_.heat.parentNode.classList.toggle('over', p.overheat);
    H_.energy.style.width = (100 * p.energy / S.st.energyCap) + '%'; H_.energy.parentNode.classList.toggle('over', p.pf < 1);
    H_.credits.textContent = S.credits;
    H_.skill.style.setProperty('--cd', (p.cd / p.cdMax).toFixed(3));
    H_.skill.classList.toggle('ready', p.cd <= 0);
    if (S.boss) {
      H_.boss.style.display = 'block'; H_.bossname.textContent = S.boss.def.name;
      H_.bossbar.style.width = Math.max(0, 100 * S.boss.hp / S.boss.maxhp) + '%';
    } else H_.boss.style.display = 'none';
  }

  /* Entwicklerhilfe: simuliert Sekunden im Zeitraffer (optional unverwundbar) und zeichnet danach ein Bild. */
  G.simulate = function (sec, god) {
    cancelAnimationFrame(raf); resize();
    SP.audio.sim(true);
    for (let i = 0; i < sec * 60 && S && !S.ended; i++) {
      if (god) S.p.tx = W / 2 + Math.sin(S.t * 0.9) * 150;
      if (god === 1) S.p.inv = 1;
      if (god && i % 600 === 300) useSkill();
      update(1 / 60);
    }
    SP.audio.sim(false);
    if (S) { render(); hud(); paused = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    return S ? { t: S.t, ended: S.ended, over: S.over, kills: S.kills, credits: S.credits, hull: Math.round(S.p.hull), heat: Math.round(S.p.heat), energy: Math.round(S.p.energy), loot: S.loot, wings: S.wings.length, weapons: S.weapons.map(function (w) { return w.key; }), ups: S.up, enemies: S.enemies.length, boss: S.boss ? S.boss.hp : null } : null;
  };

  function frame(ts) {
    if (!S) return;
    const dt = Math.min(0.033, Math.max(0, (ts - last) / 1000));
    last = ts;
    if (!paused && !S.ended) update(dt);
    if (!S) return;
    render(); hud();
    if (!S.ended) raf = requestAnimationFrame(frame);
  }
})();
