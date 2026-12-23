/* Starfall Protocol – Spiel-Engine: Simulation, Eingabe, Neon-Rendering mit Bloom. */
(function () {
  'use strict';
  const SP = window.SP;
  const FX = SP.fx;       // Effekte (js/gfx/fx.js): eigener Zufall, kein Einfluss auf die Simulation
  const W = 400;          // logische Spielfeldbreite
  let H = 700;            // logische Höhe, passt sich dem Seitenverhältnis an
  const TAU = Math.PI * 2;
  const rand = function (a, b) { return a + Math.random() * (b - a); };

  let stage, cv, ctx, bl = [], scale = 1, cssScale = 1;
  let S = null, raf = 0, last = 0, paused = false, simulating = false, bot = 28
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
    /* Waffenknöpfe unten: Größe nach Bühnenbreite; das Schiff bleibt oberhalb (bot = Höhe des Knopfstreifens in Spieleinheiten) */
    const wb = Math.max(38, Math.min(60, Math.floor(W * cssScale * 0.125)));
    stage.style.setProperty('--wb', wb + 'px'); bot = Math.max(28, Math.round((wb + 26) / cssScale));
    stage.style.width = Math.floor(W * cssScale) + 'px';
    stage.style.height = Math.floor(H * cssScale) + 'px';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * cssScale * dpr); cv.height = Math.round(H * cssScale * dpr);
    scale = cv.width / W;
    let d = 2;
    bl.forEach(function (b) { b.c.width = Math.max(2, cv.width / d | 0); b.c.height = Math.max(2, cv.height / d | 0); d *= 2; });
    FX.view(W, H);
    if (S) { clampTarget(S.p); if (paused || S.ended) render(); }
  }
  function clampTarget(p) {
    p.tx = Math.max(14, Math.min(W - 14, p.tx));
    p.ty = Math.max(50, Math.min(H - bot, p.ty));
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
  /* Waffenknopf (auch Zifferntaste): eine normale Waffe ein- oder ausschalten (Hitzemanagement); eine aufladende Waffe
     auslösen – nur wenn sie voll geladen ist. */
  G.toggleWeapon = function (i) {
    if (!S || !S.weapons[i] || S.ended) return;
    const w = S.weapons[i];
    if (w.charge) { if (w.ready && !S.p.overheat && !S.p.dead && !paused) w.trig = true; return; }
    w.on = !w.on; S.beams.length = 0; weaponButtons();
  };
  /* Runde Waffenknöpfe unten am Bildrand: Icon und Ziffer; aufladende Waffen zeigen ihren Ladestand als Ring (hud()). */
  function weaponButtons() {
    const el = document.getElementById('hud-weapons');
    el.innerHTML = S.weapons.map(function (w, i) {
      return '<button class="wb' + (w.on ? ' on' : '') + (w.charge ? ' charge' : '') + (w.co ? ' co' : '') + '" style="--tint:' + w.color + '" data-act="toggleWeapon" data-arg="' + i + '" title="' + w.name + '">' +
        '<canvas width="96" height="96"></canvas><b>' + (i + 1) + '</b></button>';
    }).join('');
    S.weapons.forEach(function (w, i) { SP.drawWeaponIcon(el.children[i].firstChild.getContext('2d'), w.key, 96); });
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
      blasts: [],   // geplante Nachexplosionen der Superwaffen: { t, x, y, r, dmg, color, burn }
      idx: idx, L: L, st: st, ship: SP.SHIPS[save.ship], shipId: save.ship,
      test: test, weapons: test ? SP.loadout(testKeys(), st, testCoKey()) : SP.shipLoadout(st), extra: {}, loot: [], aimA: -Math.PI / 2, queue: queue, qi: 0, t: 0,
      enemies: [], pb: [], eb: [], texts: [], beams: [],
      boss: null, bossSpawned: false, credits: 0, kills: 0,
      over: null, overT: 0, ended: false, shake: 0, banner: null,
      up: Object.keys(SP.PICKUPS).reduce(function (o, k) { o[k] = 0; return o; }, {}),
      pickups: [], coins: [], wings: [], wingT: 0, dropT: rand(6, 10), maxShield: st.shield, crit: st.crit, spT: 1, spK: 0,
      p: { x: W / 2, y: H - bot - 82, tx: W / 2, ty: H - bot - 82, vx: 0, vy: 0, bank: 0, hull: st.hull, shield: st.shield,
           sDelay: 0, inv: 0, fireT: 0.3, cd: 0, cdMax: st.cd, heat: 0, overheat: false, energy: st.energyCap, pf: 1, reflectT: 0, skill: null, skillT: 0, dead: false, flash: 0 }
    };
    S.banner = { txt: L.name.toUpperCase(), life: 2.2 };
    FX.reset(S, W, H);
    SP.audio.begin();
    initTerrain();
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
    if (win) { for (const m of S.coins) S.credits += m.v; S.coins.length = 0; }   // nach dem Sieg geht keine Münze verloren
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
  /* Effekte leben in SP.fx (js/gfx/fx.js). explosion und ring behalten ihre Signatur für alle bisherigen Aufrufer. */
  function explosion(x, y, color, n, power) { FX.boom(x, y, color, FX.stageOf(power), power); }
  function ring(x, y, max, color, life, o) { FX.ring(x, y, max, color, life, o); }
  /* Schaden ohne weißes Aufblitzen (Brand, Strahl): sonst wäre der Gegner dauerhaft weiß. */
  function dot(e, d) { const f = e.flash; damage(e, d, false); e.flash = f; }
  function text(x, y, txt, color, big) {
    if (S.texts.length > 45) S.texts.shift();
    S.texts.push({ x: x, y: y, txt: txt, color: color, big: big, life: big === 2 ? 0.8 : 0.65, t0: S.t });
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
    if (e.acc >= 0.5) text(e.x + rand(-8, 8), e.y - e.r - 2, String(Math.round(e.acc)), e.accCrit ? '#ffe14d' : '#ffffff', e.accCrit ? 2 : false);   // 2 = Krit: groß, mit Kontur, springt auf
    e.acc = 0; e.accCrit = false; e.accT = 0.22;
  }
  function damage(e, d, crit) {
    if (e.dead) return;
    if (e.block) { e.blockT = S.t + 0.15; return; }   // Schild zu (Bollwerk, Matriarchin): kein Schaden
    e.hp -= d; e.flash = 0.07; e.acc += d; if (crit) e.accCrit = true;
    if (e.hp <= 0) kill(e);
  }
  /* Credits fallen als Münzen; der Wert wird auf wenige Münzen verteilt. */
  function dropCoins(x, y, total, boss) {
    if (total <= 0) return;
    const n = boss ? 14 : Math.max(1, Math.min(5, Math.round(total / 12)));
    let rest = total;
    for (let i = 0; i < n; i++) {
      const v = i === n - 1 ? rest : Math.floor(total / n); rest -= v;
      const a = Math.random() * TAU, sp = rand(30, boss ? 220 : 110);
      S.coins.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, v: v, t: 0 });
    }
  }
  function kill(e) {
    if (e.dead) return;
    e.dead = true; flushDmg(e);
    SP.audio.play(e.boss ? 'bossBoom' : e.r >= 18 ? 'boomBig' : 'boom');
    const c = Math.round(e.def.credits * S.L.creditMul);
    dropCoins(e.x, e.y, c, e.boss); S.kills++;
    if (!e.boss && S.dropT <= 0 && e.y > 20 && e.y < H - 120) dropPickup(e.x, e.y);
    if (e.boss) {
      FX.bossBoom(e.x, e.y, e.def.color);
      S.shake = 16; S.boss = null; S.eb.length = 0;
      SP.audio.music('none');
      S.enemies.forEach(function (o) { if (!o.dead) kill(o); });
      if (!S.over) { S.over = 'win'; S.overT = 2.6; S.banner = { txt: 'MISSION ERFÜLLT', life: 2.6 }; }
    } else {
      FX.kill(e);
      if (e.def.split) splitEnemy(e);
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
      const d = SP.MODULES[wpn.id], label = d.name.replace(/\u00AD/g, '') + (wpn.lvl > 1 ? ' ' + wpn.lvl : '');   // ohne weiche Trennzeichen: Text auf der Leinwand und in Listen
      let auto = false;
      if (!S.test) {
        const k = SP.invAdd(wpn.id, wpn.lvl, 1), free = SP.activeSlots().indexOf(null);
        if (free >= 0 && SP.equip(k, free)) { auto = true; refreshStats(); weaponButtons(); } // freier Platz: sofort ausrüsten
        SP.persist(); S.loot.push(label);
      }
      text(p.x, p.y - 30, (auto ? 'Ausgerüstet: ' : 'Waffe: ') + label, d.color, true); ring(p.x, p.y, 60, d.color, 0.4);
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
      if (S.test) S.extra[d.attr] = (S.extra[d.attr] || 0) + SP.DROP_PTS;
      else if (SP.addAttrPoints(S.shipId, d.attr, SP.DROP_PTS)) SP.persist();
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

  /* Scharfschützengewehr (w.aimR): Richtung auf den nächsten Gegner im Umkreis der Mündung, sonst geradeaus. Geschosse
     halten vor (Bewegung des Gegners im letzten Bild), Strahlen zielen direkt. Merkt sich Ziel und Zeitpunkt für die
     Zielanzeige (drawAim). */
  function snipeAngle(w) {
    const p = S.p, mx = p.x, my = p.y - 16, R = w.aimR;
    let best = null, bd = R * R;
    for (const e of S.enemies) {
      if (e.dead || e.y < -e.r) continue;
      const dx = e.x - mx, dy = e.y - my, d2 = dx * dx + dy * dy;
      if (d2 < bd) { bd = d2; best = e; }
    }
    w.aimT = best; w.aimFx = 0.4;
    if (!best) return -Math.PI / 2;
    const lead = w.form === 'beam' ? 0 : Math.sqrt(bd) / w.speed;
    return Math.atan2(best.y + (best.mvy || 0) * lead - my, best.x + (best.mvx || 0) * lead - mx);
  }
  /* Zielanzeige des Scharfschützengewehrs: beim Feuern ein dünner Bogen auf dem Zielradius in Schussrichtung und eine
     kleine Marke am erfassten Gegner; beides verblasst bis zum nächsten Schuss. */
  function drawAim(c) {
    const p = S.p, mx = p.x, my = p.y - 16;
    for (const w of S.weapons) {
      if (!w.aimR || !w.on || !(w.aimFx > 0)) continue;
      const k = w.aimFx / 0.4, e = w.aimT && !w.aimT.dead ? w.aimT : null;
      const a = e ? Math.atan2(e.y - my, e.x - mx) : -Math.PI / 2;
      c.strokeStyle = w.color; c.lineWidth = 1;
      c.globalAlpha = 0.07 + 0.3 * k; c.beginPath(); c.arc(mx, my, w.aimR, a - 0.55, a + 0.55); c.stroke();
      c.globalAlpha = 0.05 * k; c.beginPath(); c.arc(mx, my, w.aimR, 0, TAU); c.stroke();
      if (e) {
        const r = e.r + 5 + 6 * (1 - k);
        c.globalAlpha = 0.75 * k; c.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) { const q = i * TAU / 4 + TAU / 8; c.beginPath(); c.arc(e.x, e.y, r, q - 0.3, q + 0.3); c.stroke(); }
      }
      c.globalAlpha = 1;
    }
  }

  function hurt(d) {
    const p = S.p;
    if (S.test || p.dead || p.inv > 0 || p.skill === 'schild' || p.skill === 'phase' || S.over) return;
    p.sDelay = S.st.sDelay; p.inv = 0.35; p.flash = 0.25; S.shake = Math.max(S.shake, 7); FX.stop(0.06);
    SP.audio.play(p.shield >= d ? 'shieldHit' : 'hullHit');
    if (p.shield > 0) { const a = Math.min(p.shield, d); p.shield -= a; d -= a; }
    p.hull -= d;
    if (p.hull <= 0) {
      p.hull = 0; p.dead = true;
      SP.audio.play('playerBoom'); SP.audio.music('none');
      FX.playerBoom(p.x, p.y, S.ship.color);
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
      /* weiche Feuerwolke: wächst und dunkelt von der Kernfarbe über die Waffenfarbe nach Dunkelrot ab */
      const k = b.life / b.max, r = b.r * (1.2 + 3 * (1 - k));
      FX.glow(c, b.x, b.y, r, k > 0.72 ? c2 : k > 0.42 ? col : k > 0.18 ? c3 : '#5a1408', 0.6 * Math.pow(k, 0.7));
      if (k > 0.72) FX.glow(c, b.x, b.y, r * 0.5, '#ffffff', 0.5 * k);
      return;
    }
    const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp, r = b.r, x = b.x, y = b.y;
    if (g.lader) drawChargeShot(c, b, t, col, c2, ux, uy);   // Kanone: Leuchtschweif und Stoßring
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
      FX.glow(c, fx, fy, r * 2.5, c3, 0.8);   // Leuchten am Heck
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
    if (g.lader) { c.strokeStyle = c3; c.globalAlpha = 0.22; c.lineWidth = bm.half * 4.4 + 8 * fl; line(); c.strokeStyle = col; c.globalAlpha = 0.3; c.lineWidth = bm.half * 3; line(); }   // Kanone: breiter Lichthof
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
    const jit = FX.rand();
    FX.glow(c, ox, oy, 7 + 3 * jit, c2, 0.85);                                   // Mündung
    FX.glow(c, ex, ey, (3 * bm.half + 8) * (0.85 + 0.3 * jit), col, 0.8);         // Einschlag: farbiger Hof, heller Kern
    FX.glow(c, ex, ey, (1.5 * bm.half + 4) * (0.85 + 0.3 * jit), c2, 0.95);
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
    if (b.rocket) FX.rocketTrail(b, dt);
    if (b.rocket && sp < b.vmax) {
      const k = 1 + 2.4 * dt;
      b.vx *= k; b.vy *= k; sp *= k;
    }
    if (b.wave) {   // seitlicher Versatz als Differenz zweier Sinuswerte, damit die Grundrichtung erhalten bleibt
      const f = 11, d = (Math.sin(f * (b.age + dt)) - Math.sin(f * b.age)) * b.wave;
      b.x += -b.vy / sp * d; b.y += b.vx / sp * d;
    }
    b.age += dt;
  }

  function shoot(w) {
    const p = S.p, n = w.count, a0 = w.aim ? S.aimA : w.aimR ? snipeAngle(w) : -Math.PI / 2;
    if (w.charge) { w.flashT = 0.22; w.flashA = a0; S.shake = Math.max(S.shake, 3); }
    SP.audio.shot(w);
    FX.muzzle(w, p.x, p.y - 16, a0, S.t);   // a0 = tatsächlicher Schusswinkel (auch Scharfschützengewehr und Kanone)
    for (let i = 0; i < n; i++) {
      const a = a0 + (n > 1 ? (i / (n - 1) - 0.5) * w.arc : 0) + rand(-w.jitter, w.jitter);
      const flame = w.form === 'flame';
      const sp = w.speed * (flame ? (w.charge ? rand(0.45, 1.15) : rand(0.8, 1.1)) : 1);   // Feuerstoß der Kanone: weit auseinandergezogen
      const life = flame ? 0.55 * w.range * rand(0.85, 1.1) : w.homing ? 5 : 4;
      S.pb.push({
        x: p.x + (n > 1 && w.arc < 0.05 ? (i - (n - 1) / 2) * 5 : 0), y: p.y - 16,   // alle Waffen feuern aus der Bugmündung
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, form: w.form, dmg: w.dmg,
        r: (w.form === 'orb' ? 5 : flame ? 5 : 3) * w.size,
        pierce: flame ? 999 : w.pierce, hit: null, life: life, max: life,
        burn: w.burn, explode: flame ? 0 : w.explode, color: w.color, c2: w.c2, c3: w.c3, tg: w.tg, rb: w.rb, ph: rand(0, TAU), crit: w.crit,
        age: 0, wave: w.wave ? (w.form === 'flame' ? 12 : 24) * w.wave * ((w.flip = !w.flip) ? 1 : -1) : 0, rocket: w.rocket, vmax: sp * 3.2, homing: w.homing ? 4.2 : 0,
        tier: w.charge ? w.tier : 0, after: w.after, afterDmg: w.afterDmg
      });
    }
  }
  /* ---------- Kanone (Ladewaffen, w.charge) ----------
     Die Waffe lädt zwischen zwei Schüssen sichtbar auf: w.fireT läuft von 1/rate auf 0, der Ladestand ist 1 − fireT × rate.
     Geschosse, Blasen und Flammen feuern über shoot() (w.salvo Schüsse je Ladung); ein Strahl entlädt sich w.burst Sekunden
     lang mit dem gesamten Schaden der Ladung. */
  /* Aufladende Waffe: w.fireT läuft von 1/rate auf 0 (Ladestand = 1 − fireT × rate), dann ist sie bereit und wartet auf
     den Knopf (G.toggleWeapon setzt w.trig). Im Zeitraffer, beim Simulations-Piloten und beim Co-Piloten löst sie von
     selbst aus, sobald ein Gegner im Bild ist. Die Hitze der ganzen Ladung fällt beim Auslösen an. */
  function enemyInView() { for (const e of S.enemies) if (!e.dead && e.y > 0 && e.y < H) return true; return false; }
  function fireCharge(w, over) {
    const p = S.p;
    if (!over) p.heat += w.heatBase / w.rate * (1 - w.cut * p.pf);
    w.fireT = 1 / w.rate; w.ready = false; w.flashT = 0.22; S.shake = Math.max(S.shake, 2 + 2 * w.tier);
    if (w.tier > 1) ring(p.x, p.y - 16, 50 + 45 * w.tier, w.color, 0.4);
    if (w.form !== 'beam') { w.salvoN = w.salvo; w.salvoT = 0; return; }
    w.burstT = w.burst; SP.audio.shot(w);
    if (w.after) {   // höchste Ausbaustufe: Explosionen laufen den Strahl entlang
      const a = w.aim ? S.aimA : w.aimR ? snipeAngle(w) : -Math.PI / 2;
      for (let i = 0; i < w.after * 2; i++) S.blasts.push({ t: S.t + 0.14 * (i + 1), x: p.x + Math.cos(a) * (90 + i * 100), y: p.y - 16 + Math.sin(a) * (90 + i * 100), r: 70, dmg: w.dmg * w.afterDmg * 0.3, color: w.color, burn: w.burn });
    }
  }
  function chargeStep(dt, boost, w, over) {
    if (w.fireT > 0) { w.fireT -= dt * boost; if (w.fireT <= 0) { w.fireT = 0; w.ready = true; SP.audio.play('skillReady'); } }
    else w.ready = true;
    if (w.ready && (w.trig || ((simulating || pilot || w.co) && enemyInView()))) fireCharge(w, over);
    w.trig = false;
    if (w.salvoN > 0) { w.salvoT -= dt; while (w.salvoN > 0 && w.salvoT <= 0) { shoot(w); w.salvoN--; w.salvoT += SP.TRAITS.base.lader.gap; } }
    if (w.burstT > 0) {
      const d = Math.min(dt, w.burstT);
      w.burstT -= d;
      updateBeam(d, 1 / (w.rate * w.burst), w);   // Schaden je Sekunde über den ganzen Takt bleibt dmg × rate
    }
  }
  /* Treffer einer Superwaffe ab der zweiten Ausbaustufe: größere Explosion; in der höchsten folgen Nachexplosionen. */
  function superHit(b, d) {
    FX.boom(b.x, b.y, b.color, b.tier >= 3 ? 3 : 2, b.r);
    const R = Math.max(b.explode || 0, 50);
    for (let i = 0; i < (b.after || 0) && S.blasts.length < 40; i++)
      S.blasts.push({ t: S.t + 0.12 * (i + 1), x: b.x + rand(-R, R) * 0.8, y: b.y + rand(-R, R) * 0.8, r: R, dmg: d * b.afterDmg, color: b.color, burn: b.burn });
  }
  function updateBlasts() {
    for (let i = S.blasts.length - 1; i >= 0; i--) {
      const q = S.blasts[i];
      if (S.t < q.t) continue;
      S.blasts.splice(i, 1);
      FX.boom(q.x, q.y, q.color, 3, 22); SP.audio.play('boom');
      for (const o of S.enemies) {
        if (o.dead || o.y < -o.r) continue;
        const dx = o.x - q.x, dy = o.y - q.y, rr = q.r + o.r;
        if (dx * dx + dy * dy < rr * rr) { damage(o, q.dmg, false); if (q.burn && !o.dead) { o.burn = Math.max(o.burn, q.burn); o.burnT = 3; } }
      }
    }
  }
  /* Ladeanzeige am Bug: wachsender Leuchtkern, ein Ring, der sich zusammenzieht, und einströmende Funken; beim Schuss
     ein Mündungsblitz. Eigene kleine Zeichenroutine – unabhängig vom Partikelsystem. */
  function drawCharge(c, t) {
    const p = S.p, x = p.x, y = p.y - 22;
    c.globalCompositeOperation = 'lighter';
    for (const w of S.weapons) {
      if (!w.charge) continue;
      const big = Math.min(1.6, 0.75 + 0.25 * Math.sqrt(w.size * w.width)), col = w.color;
      if (w.flashT > 0) {   // Mündungsblitz: heller Kern, Stoßring, Strahlenkranz
        const k = w.flashT / 0.22, R = 26 * big * (1.25 - 0.6 * k);
        c.globalAlpha = 0.85 * k; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 9 * big * k + 3, 0, TAU); c.fill();
        c.globalAlpha = 0.6 * k; c.fillStyle = col; c.beginPath(); c.arc(x, y, 16 * big * k + 4, 0, TAU); c.fill();
        c.globalAlpha = 0.8 * k; c.strokeStyle = w.c2; c.lineWidth = 2; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke();
        c.lineWidth = 1.5; c.beginPath();
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.4; c.moveTo(x + Math.cos(a) * R * 0.55, y + Math.sin(a) * R * 0.55); c.lineTo(x + Math.cos(a) * R * 1.15, y + Math.sin(a) * R * 1.15); }
        c.stroke();
      }
      if (p.overheat || w.burstT > 0) continue;
      const k = Math.max(0, Math.min(1, 1 - w.fireT * w.rate)), full = k > 0.85 ? (k - 0.85) / 0.15 : 0;
      if (k <= 0.02) continue;
      const r = (1.5 + 6 * k) * big, pulse = 1 + 0.12 * Math.sin(t * (10 + 26 * k));
      c.globalAlpha = 0.25 + 0.3 * k; c.fillStyle = col; c.beginPath(); c.arc(x, y, r * 1.7 * pulse, 0, TAU); c.fill();
      c.globalAlpha = 0.5 + 0.5 * k; c.fillStyle = w.c2; c.beginPath(); c.arc(x, y, r * 0.75 * pulse, 0, TAU); c.fill();
      c.globalAlpha = 0.25 + 0.6 * k; c.strokeStyle = col; c.lineWidth = 1.5;   // Ring zieht sich mit dem Ladestand zusammen
      c.beginPath(); c.arc(x, y, (30 - 17 * k) * big, t * 3, t * 3 + TAU * (0.2 + 0.8 * k)); c.stroke();
      c.fillStyle = w.c2;                                                      // Funken strömen zum Kern
      for (let i = 0; i < 6; i++) {
        const f = (t * (1.1 + 1.6 * k) + i / 6) % 1, a = i * TAU / 6 + t * 1.7, d = (34 - 28 * f) * big;
        c.globalAlpha = 0.75 * f * k; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.1 + 1.1 * f, 0, TAU); c.fill();
      }
      if (full > 0) { c.globalAlpha = 0.5 * full * (0.6 + 0.4 * Math.sin(t * 50)); c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * 2.3, 0, TAU); c.stroke(); }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  /* Geschoss der Kanone: Leuchtschweif und pulsierender Stoßring um das Geschoss (zusätzlich zur Form der übrigen Zutaten). */
  function drawChargeShot(c, b, t, col, c2, ux, uy) {
    const r = b.r, x = b.x, y = b.y, L = r * 4.2, w = r * 1.05, ph = b.ph || 0;
    c.globalAlpha = 0.3; c.fillStyle = col;
    c.beginPath(); c.moveTo(x - uy * w, y + ux * w); c.lineTo(x + uy * w, y - ux * w); c.lineTo(x - ux * L, y - uy * L); c.fill();
    c.globalAlpha = 0.55; c.fillStyle = c2;
    c.beginPath(); c.moveTo(x - uy * w * 0.45, y + ux * w * 0.45); c.lineTo(x + uy * w * 0.45, y - ux * w * 0.45); c.lineTo(x - ux * L * 0.6, y - uy * L * 0.6); c.fill();
    c.globalAlpha = 0.28; c.fillStyle = col; c.beginPath(); c.arc(x, y, r * 2.1, 0, TAU); c.fill();
    c.globalAlpha = 0.8; c.strokeStyle = c2; c.lineWidth = 1.6;
    c.beginPath(); c.arc(x, y, r * (1.55 + 0.2 * Math.sin(t * 22 + ph)), 0, TAU); c.stroke();
  }

  function hitEnemy(b, e) {
    let d = b.dmg, crit = false;
    if (!b.nocrit && Math.random() < (b.crit === undefined ? S.crit : b.crit)) { d *= 2; crit = true; }
    damage(e, d, crit);
    SP.audio.play('hit');
    if (b.burn && !e.dead) { e.burn = Math.max(e.burn, b.burn); e.burnT = 3; }
    if (b.explode) {
      FX.blast(b.x, b.y, b.explode, b);
      for (const o of S.enemies) {
        if (o === e || o.dead || o.y < -o.r) continue;
        const dx = o.x - b.x, dy = o.y - b.y, rr = b.explode + o.r;
        if (dx * dx + dy * dy < rr * rr) damage(o, d * 0.5, false);
      }
    }
    FX.hit(b, e, crit, d);
    if (b.tier > 1 && b.form !== 'flame') superHit(b, d);
  }
  function updateBeam(dt, boost, w) {
    const p = S.p, n = w.count, oy = p.y - 16, bx = p.x, a0 = w.aim ? S.aimA : w.aimR ? snipeAngle(w) : -Math.PI / 2;
    const dps = w.dmg * w.rate * boost * (1 + w.crit);
    SP.audio.beam(w);
    for (let i = 0; i < n; i++) {
      const a = a0 + (n > 1 ? (i / (n - 1) - 0.5) * w.arc : 0) + (w.wave ? 0.24 * Math.sin(S.t * 3.4 + i * 1.3) : 0);
      const dx = Math.cos(a), dy = Math.sin(a), half = 3 * w.width, hits = [];
      for (const e of S.enemies) {
        if (e.dead || e.y < -e.r) continue;
        const rx = e.x - bx, ry = e.y - oy, along = rx * dx + ry * dy;
        if (along < 0) continue;
        if (Math.abs(rx * dy - ry * dx) < half + e.r) hits.push({ d: along, e: e });
      }
      hits.sort(function (u, v) { return u.d - v.d; });
      const tl = terrainRay(bx, oy, dx, dy, H + 200);   // Strahl endet am Gelände
      while (hits.length && hits[hits.length - 1].d - hits[hits.length - 1].e.r > tl) hits.pop();
      let len = H + 200, cnt = 0;
      for (const h of hits) {
        dot(h.e, dps * dt);
        if (w.burn && !h.e.dead) { h.e.burn = Math.max(h.e.burn, w.burn); h.e.burnT = 3; }
        FX.beamTouch(h.e, bx + dx * h.d, oy + dy * h.d, dx, dy, w, dt, S.t);
        cnt++;
        if (cnt > w.pierce) { len = Math.max(10, h.d - h.e.r * 0.4); break; }
      }
      if (len > tl) len = tl;
      FX.beam(bx, oy, dx, dy, len, len < H + 200, half, w, dt);
      S.beams.push({ a: a, len: len, half: half, x: bx, y: oy, color: w.color, c2: w.c2, c3: w.c3, tg: w.tg, rb: w.rb });
    }
  }
  function useSkill() {
    const p = S.p;
    if (!S.ship.skill || p.cd > 0 || p.dead || S.over) return;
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
      FX.pop(b.x, b.y, b.color);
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

  /* ====================================================================================================
     Gegner und Bosse der Missionen 2–6 (Leveldesign) – zusammenhängender Block.
     Formen, KI (enemyAI), Zerfall, Boss-Muster und Zusatzzeichnung (enemyDraw). Daten dazu in js/data.js.
     ==================================================================================================== */
  function star(n, ro, ri) {
    const out = [];
    for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, r = i % 2 ? ri : ro; out.push(Math.cos(a) * r, Math.sin(a) * r); }
    return out;
  }
  Object.assign(SHAPES, {
    querlaeufer: sym([0, 13, 4, 2, 17, -4, 15, -9, 5, -5, 0, -9]),
    minenleger: sym([0, 12, 9, 15, 18, 4, 14, -12, 6, -8, 4, -16, 0, -13]),
    mine: star(6, 10, 5),
    bollwerk: sym([0, 17, 10, 12, 17, -2, 12, -15, 5, -10, 0, -14]),
    spalter: sym([0, 19, 5, 6, 15, 12, 18, -6, 8, -17, 3, -4, 0, -15]),
    scherbe: [0, 10, 7, -6, -2, -3, -7, -8],
    brutschiff: sym([0, 20, 10, 24, 26, 12, 30, -8, 18, -20, 8, -14, 0, -22]),
    stachel: sym([0, 20, 3, 4, 9, -8, 3, -6, 0, -14]),
    arachne: sym([0, 38, 14, 26, 34, 44, 44, 20, 66, 30, 58, -4, 72, -26, 40, -18, 22, -36, 0, -28]),
    matriarchin: sym([0, 50, 20, 44, 28, 26, 56, 34, 74, 4, 62, -26, 34, -40, 14, -30, 0, -44]),
    erebos: sym([0, 62, 14, 34, 40, 52, 50, 18, 82, 28, 70, -16, 46, -30, 34, -56, 12, -38, 0, -52])
  });
  const clampX = function (x, m) { return Math.max(m, Math.min(W - m, x)); };
  const wrapA = function (a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  const lvlV = function () { return 1 + 0.1 * (S.idx | 0); };   // Geschosstempo steigt je Mission wie bei den alten Typen
  const canFire = function (e) { return !S.test && !S.p.dead && e.y > 10 && e.y < H * 0.72; };
  function countType(type) { let n = 0; for (const o of S.enemies) if (!o.dead && o.type === type) n++; return n; }

  /* Zerfall beim Abschuss (def.split). Nicht, wenn der Boss gerade gefallen ist, und nicht direkt am Spieler. */
  function splitEnemy(e) {
    const s = e.def.split, p = S.p;
    if (S.bossSpawned && !S.boss) return;
    if (Math.abs(e.x - p.x) < 46 && Math.abs(e.y - p.y) < 46) return;
    for (let i = 0; i < s.n; i++) {
      const o = spawnEnemy(s.type, e.x + (i % 2 ? 9 : -9), e.y);
      o.vx = (i % 2 ? 1 : -1) * (95 + 30 * (i >> 1)); o.rot = rand(0, TAU);
    }
  }

  /* Bewegung und Feuer der neuen Gegnertypen: enemyAI[def.ai](e, dt, def, spieler). */
  const enemyAI = {
    /* Querläufer: kommt von der Seite, kreuzt und lässt Geschosse senkrecht fallen */
    cross: function (e, dt, d) {
      if (!e.init) {
        const left = e.x0 < W / 2;
        e.init = 1; e.dir = left ? 1 : -1; e.rot = -e.dir * 1.25; e.fireT = 0.45;
        e.y = 70 + 190 * (left ? e.x0 : W - e.x0) / (W / 2); e.x = left ? -25 : W + 25;
      }
      e.x += e.dir * d.speed * dt; e.y += 20 * dt;
      e.fireT -= dt;
      if (e.fireT <= 0 && e.x > 20 && e.x < W - 20 && canFire(e)) { e.fireT = d.gun.every; eShot(e.x, e.y + 8, Math.PI / 2, d.gun.speed * lvlV()); }
    },
    /* Minenleger: pendelt abwärts und setzt Minen ab */
    layer: function (e, dt, d) {
      e.y += d.speed * dt; e.x = clampX(e.x0 + Math.sin(e.t * 1.1) * 80, 18);
      e.n = e.n || 0;
      if (e.y > 40 && e.y < H * 0.6 && e.n < d.lay.max && !S.p.dead) {
        e.fireT -= dt;
        if (e.fireT <= 0) { e.fireT = d.lay.every; e.n++; spawnEnemy(d.lay.type, e.x, e.y - e.r); ring(e.x, e.y - e.r, 16, d.color, 0.25); }
      }
    },
    /* Mine: treibt, blinkt vor Ablauf der Zündzeit und zerplatzt dann in einen Geschosskreis; abschießbar */
    mine: function (e, dt, d) {
      e.y += d.speed * dt; e.rot += 1.2 * dt;
      if (e.t < d.fuse) return;
      e.dead = true; e.gone = true; FX.boom(e.x, e.y, '#ff7a2e', 1, e.r, { ringMax: 40 });
      if (!S.p.dead && e.y < H) for (let i = 0; i < d.blast.n; i++) eShot(e.x, e.y, i / d.blast.n * TAU + 0.39, d.blast.speed, { color: '#ffb03d' });
    },
    /* Bollwerk: Schild zu = unverwundbar; öffnet zum Feuern und ist dann verwundbar */
    bulwark: function (e, dt, d) {
      if (e.t < 15) {
        if (e.y < e.ty) e.y += d.speed * dt;
        else { e.x += e.vx * 0.5 * dt; if (e.x < 30) e.vx = Math.abs(e.vx); else if (e.x > W - 30) e.vx = -Math.abs(e.vx); }
      } else e.y += d.speed * 1.4 * dt;
      const g = d.guard, was = e.block;
      e.block = e.t % (g.up + g.down) < g.up;
      if (was && !e.block) {
        ring(e.x, e.y, e.r + 14, '#ffffff', 0.3);
        if (canFire(e)) fan(e.x, e.y + e.r, aimFrom(e.x, e.y), 3, 0.5, d.gun.speed * lvlV(), { color: '#c9dcff' });
      }
    },
    /* Scherbe: stiebt seitlich weg und fällt schnell */
    shard: function (e, dt, d) {
      e.x += e.vx * dt; e.vx *= 1 - 1.4 * dt; e.y += d.speed * dt; e.rot += 5 * dt;
      if (e.x < 10) e.vx = Math.abs(e.vx); else if (e.x > W - 10) e.vx = -Math.abs(e.vx);
    },
    /* Brutschiff: hält oben, stößt Drohnenpaare aus (Schächte leuchten vorher), zieht danach ab */
    carrier: function (e, dt, d) {
      const b = d.bay;
      e.n = e.n || 0;
      if (e.n >= b.max) { e.y += d.speed * dt; e.open = 0; return; }
      if (e.y < 100) { e.y += d.speed * dt; e.fireT = 1.6; return; }
      e.x += e.vx * 0.4 * dt; if (e.x < 50) e.vx = Math.abs(e.vx); else if (e.x > W - 50) e.vx = -Math.abs(e.vx);
      e.fireT -= dt; e.open = e.fireT < 0.7 ? 1 - Math.max(0, e.fireT) / 0.7 : 0;
      if (e.fireT <= 0) {
        e.fireT = b.every; e.n++;
        if (!S.p.dead) for (let s = -1; s <= 1; s += 2) { spawnEnemy(b.type, e.x + s * 22, e.y + 6); ring(e.x + s * 22, e.y + 6, 14, d.color, 0.25); }
      }
    },
    /* Stachel: richtet sich aus (Ziellinie), rastet ein, stürzt senkrecht */
    lance: function (e, dt, d, p) {
      if (e.mode) { e.vy = Math.min(640, e.vy + 1600 * dt); e.y += e.vy * dt; return; }
      if (e.y < 62) { e.y += d.speed * dt; return; }
      e.aimT = (e.aimT || 0) + dt;
      if (e.aimT < 1.0) { if (!p.dead) e.x += Math.max(-120 * dt, Math.min(120 * dt, p.x - e.x)); }
      else if (e.aimT >= 1.45) { e.mode = 1; e.vy = 120; }
    },
    /* zerstörbarer Meteorit (Gelände): treibt und dreht sich */
    rock: function (e, dt, d) { e.y += (e.vy || d.speed) * dt; e.x += (e.vxr || 0) * dt; e.rot += (e.spin || 0.4) * dt; },
    /* Geschütz: sitzt auf Gelände (e.host), dreht das Rohr begrenzt schnell zum Spieler und feuert in Rohrrichtung */
    turret: function (e, dt, d, p) {
      const h = e.host;
      if (!h || h.dead) { e.dead = true; e.gone = true; return; }
      e.x = h.x + e.ox; e.y = h.y + e.oy;
      if (p.dead || e.y < -20) return;
      e.ang += Math.max(-d.gun.turn * dt, Math.min(d.gun.turn * dt, wrapA(aimFrom(e.x, e.y) - e.ang)));
      if (e.mid != null) e.ang = e.mid + Math.max(-1.35, Math.min(1.35, wrapA(e.ang - e.mid)));   // Wandgeschütz: nur in den Gang
      if (S.test || e.y < 20 || e.y > H * 0.8) return;
      e.fireT -= dt;
      if (e.fireT <= 0) {
        e.fireT = d.gun.every;
        eShot(e.x + Math.cos(e.ang) * 20, e.y + Math.sin(e.ang) * 20, e.ang, d.gun.speed * lvlV(), { color: '#ff9a6a' });
        S.eb[S.eb.length - 1].free = 0.25;   // kurz frei vom eigenen Sockel
      }
    }
  };

  /* ---------- Boss-Verhalten der Missionen 4–6 ---------- */
  function bossPhase(e, ph) {   // Phasenwechsel wie beim Leviathan: Feld räumen, kurze Pause, Ansage
    if (ph === e.phase) return false;
    e.phase = ph; S.eb.length = 0; e.t1 = 1.4; e.t2 = 2; e.t3 = 2.5; e.burst = 0;
    ring(e.x, e.y, 260, e.def.color, 0.7); S.shake = 10;
    S.banner = { txt: 'PHASE ' + ph, life: 1.5, warn: true };
    return true;
  }
  /* Erebos: Lanzen sind senkrechte Strahlbahnen. Erst warn Sekunden Ankündigung (Bahn markiert), dann fire Sekunden Strahl. */
  const LANCE = { warn: 1.0, fire: 0.45, half: 24, dmg: 22, lanes: 5 };
  function lances(e, n) {   // n Bahnen, immer auch die des Spielers
    const k0 = Math.max(0, Math.min(LANCE.lanes - 1, Math.floor(S.p.x / (W / LANCE.lanes)))), ks = [k0];
    while (ks.length < n) { const k = Math.floor(Math.random() * LANCE.lanes); if (ks.indexOf(k) < 0) ks.push(k); }
    e.las = { xs: ks.map(function (k) { return (k + 0.5) * W / LANCE.lanes; }), t: 0 };
  }
  Object.assign(bossAI, {
    /* Arachne (Mission 4): Minenweberin. 1 Minenreihen + Doppelschuss · 2 gekreuzte Fächer („Netz“) · 3 Ringe + Zielschüsse */
    arachne: function (e, dt) {
      if (e.y < 115) { e.y += 60 * dt; return; }
      const f = e.hp / e.maxhp, ph = f > 0.6 ? 1 : f > 0.3 ? 2 : 3;
      bossPhase(e, ph);
      e.x = W / 2 + Math.sin(e.t * (ph === 3 ? 0.7 : 0.5)) * 120;
      e.t1 -= dt; e.t2 -= dt; e.t3 -= dt;
      if (e.t3 <= 0) {
        e.t3 = ph === 1 ? 3.4 : 4.6;
        if (countType('mine') < 7) for (let i = -1; i <= 1; i++) spawnEnemy('mine', clampX(e.x + i * 72, 24), e.y + 34);
      }
      if (ph === 1) {
        if (e.t1 <= 0) { e.t1 = 1.5; for (let s = -1; s <= 1; s += 2) eShot(e.x + s * 44, e.y + 22, aimFrom(e.x + s * 44, e.y + 22), 200, { color: '#ffd27a' }); }
      } else if (ph === 2) {
        if (e.t1 <= 0) { e.t1 = 1.6; e.flip = !e.flip; const s = e.flip ? 1 : -1; fan(e.x + s * 50, e.y + 18, Math.PI / 2 + s * 0.4, 6, 1.1, 135); }
        if (e.t2 <= 0) { e.t2 = 2.6; eShot(e.x, e.y + 30, aimFrom(e.x, e.y + 30), 210, { color: '#ffd27a' }); }
      } else {
        if (e.t1 <= 0) { e.t1 = 1.9; e.a += TAU / 32; for (let i = 0; i < 16; i++) eShot(e.x, e.y, e.a + i / 16 * TAU, 125); }
        if (e.t2 <= 0) { e.t2 = 0.95; eShot(e.x, e.y + 30, aimFrom(e.x, e.y + 30), 220, { color: '#ffd27a' }); }
      }
    },
    /* Matriarchin (Mission 5): Brutträgerin mit Schildzyklus. Schild zu (unverwundbar): Brut + langsamer Vorhang;
       Schild offen: gezielte Dreiersalven, ab Phase 2 dazu Spirale. Phase 3: Schild bricht endgültig, Scherben. */
    matriarchin: function (e, dt) {
      if (e.y < 120) { e.y += 55 * dt; e.block = true; return; }
      if (!e.arr) { e.arr = 1; e.block = false; e.cyc = 0; }
      const f = e.hp / e.maxhp, ph = f > 0.55 ? 1 : f > 0.22 ? 2 : 3;
      bossPhase(e, ph);
      e.x = W / 2 + Math.sin(e.t * 0.45) * 100;
      e.cyc += dt; e.t1 -= dt; e.t2 -= dt; e.t3 -= dt;
      const shut = ph < 3 && e.cyc % 11 < 4;
      if (shut !== e.block) {
        e.block = shut; e.burst = 0; e.t1 = 0.8; e.t2 = 1.2;
        ring(e.x, e.y, 120, shut ? '#ffffff' : e.def.color, 0.5);
        if (shut && countType('drone') < 10) {
          for (let i = -2; i <= 2; i++) if (i) spawnEnemy('drone', e.x + i * 34, e.y + 10);
          if (ph === 2) { spawnEnemy('querlaeufer', W * 0.2); spawnEnemy('querlaeufer', W * 0.8); }
        }
      }
      if (shut) {
        if (e.t1 <= 0) { e.t1 = 1.5; e.flip = !e.flip; fan(e.x, e.y + 30, Math.PI / 2 + (e.flip ? 0.13 : -0.13), 7, 1.9, 115); }
        return;
      }
      if (e.t2 <= 0) { e.t2 = ph === 3 ? 1.9 : 1.6; e.burst = 3; e.bt = 0; }
      burst(e, dt, 0.12, function () { eShot(e.x, e.y + 30, aimFrom(e.x, e.y + 30), 250, { color: '#f0c8ff' }); });
      if (ph >= 2 && e.t1 <= 0) {
        e.t1 = ph === 3 ? 0.17 : 0.21; e.a += 0.45;
        eShot(e.x, e.y, e.a, 140); eShot(e.x, e.y, e.a + Math.PI, 140, { color: '#ffb03d' });
      }
      if (ph === 3 && e.t3 <= 0) {
        e.t3 = 5;
        if (countType('scherbe') < 6) for (let s = -1; s <= 1; s += 2) { const o = spawnEnemy('scherbe', e.x + s * 40, e.y + 10); o.vx = s * 110; }
      }
    },
    /* Erebos (Mission 6): 1 Lanzen (3 Bahnen) + Fächer · 2 Spiralschübe mit Pausen + Stacheln ·
       3 Geschosswände mit wandernder Lücke + Lanze · 4 Lanzen (2 Bahnen) + Ringe + Zielschüsse */
    erebos: function (e, dt) {
      const p = S.p;
      if (e.y < 125) { e.y += 55 * dt; return; }
      const f = e.hp / e.maxhp, ph = f > 0.75 ? 1 : f > 0.5 ? 2 : f > 0.25 ? 3 : 4;
      if (bossPhase(e, ph)) { e.las = null; e.sp = 0; }
      e.x = W / 2 + Math.sin(e.t * 0.35) * 70;
      e.t1 -= dt; e.t2 -= dt; e.t3 -= dt;
      if (e.las) {
        e.las.t += dt;
        if (e.las.t >= LANCE.warn + LANCE.fire) e.las = null;
        else if (e.las.t >= LANCE.warn) {
          if (!e.las.hot) { e.las.hot = true; S.shake = Math.max(S.shake, 5); }
          if (!p.dead) for (const x of e.las.xs) if (Math.abs(p.x - x) < LANCE.half + 5) hurt(LANCE.dmg * S.L.dmgMul);
        }
      }
      if (ph === 1) {
        if (e.t3 <= 0) { e.t3 = 3.3; lances(e, 3); }
        if (e.t1 <= 0) { e.t1 = 2.1; fan(e.x, e.y + 34, Math.PI / 2, 7, 1.6, 130); }
      } else if (ph === 2) {
        e.sp = (e.sp || 0) + dt; if (e.sp > 4) e.sp = 0;
        if (e.sp < 2.6 && e.t1 <= 0) { e.t1 = 0.15; e.a += 0.41; eShot(e.x, e.y, e.a, 150); eShot(e.x, e.y, e.a + Math.PI, 150, { color: '#ffb03d' }); }
        if (e.t3 <= 0) { e.t3 = 6.5; if (countType('stachel') < 3) { spawnEnemy('stachel', W * 0.25); spawnEnemy('stachel', W * 0.75); } }
      } else if (ph === 3) {
        if (e.t1 <= 0) {
          e.t1 = 1.7; e.gx = clampX((e.gx || W / 2) + rand(-110, 110), 56);
          for (let x = 12; x < W; x += 25) if (Math.abs(x - e.gx) > 46) eShot(x, -8, Math.PI / 2, 125, { color: '#ffb03d' });
        }
        if (e.t3 <= 0) { e.t3 = 3.6; lances(e, 1); }
      } else {
        if (e.t3 <= 0) { e.t3 = 2.7; lances(e, 2); }
        if (e.t1 <= 0) { e.t1 = 2.0; e.a += TAU / 28; for (let i = 0; i < 14; i++) eShot(e.x, e.y, e.a + i / 14 * TAU, 135); }
        if (e.t2 <= 0) { e.t2 = 1.15; eShot(e.x, e.y + 34, aimFrom(e.x, e.y + 34), 230, { color: '#ffb03d' }); }
      }
    }
  });

  /* Zusatzzeichnung je Typ (nach der Grundform): Schilde, Ankündigungen, Ziellinien. enemyDraw[typ](c, e, farbe, t). */
  function shieldArc(c, x, y, r, t, hit) {
    c.strokeStyle = hit ? '#ffffff' : '#bfe6ff'; c.lineWidth = hit ? 3.5 : 2.2; c.globalAlpha = 0.9;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    c.globalAlpha = 0.5; c.lineWidth = 1.2; c.setLineDash([6, 7]); c.lineDashOffset = -t * 30;
    c.beginPath(); c.arc(x, y, r + 5, 0, TAU); c.stroke(); c.setLineDash([]);
    c.globalAlpha = 0.1; c.fillStyle = '#bfe6ff'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1;
  }
  const enemyDraw = {
    minenleger: function (c, e, col) { c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(e.x, e.y - 9, 4, 0, TAU); c.stroke(); },
    mine: function (c, e, col, t) {
      const left = e.def.fuse - e.t, hot = left < 1.1;
      c.fillStyle = hot && (t * 12 | 0) % 2 ? '#ffffff' : col; c.beginPath(); c.arc(e.x, e.y, hot ? 3.5 : 2.5, 0, TAU); c.fill();
      if (hot) { c.globalAlpha = 0.7; c.strokeStyle = '#ffffff'; c.lineWidth = 1.2; c.beginPath(); c.arc(e.x, e.y, 10 + 14 * Math.max(0, left / 1.1), 0, TAU); c.stroke(); c.globalAlpha = 1; }
    },
    bollwerk: function (c, e, col, t) {
      if (e.block) shieldArc(c, e.x, e.y, e.r + 7, t, e.blockT > t);
      else { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(e.x, e.y, 3.5, 0, TAU); c.fill(); }
    },
    spalter: function (c, e, col) { c.strokeStyle = col; c.lineWidth = 1.2; c.globalAlpha = 0.7; c.beginPath(); c.moveTo(e.x, e.y - 14); c.lineTo(e.x, e.y + 18); c.stroke(); c.globalAlpha = 1; },
    brutschiff: function (c, e, col) {
      for (let s = -1; s <= 1; s += 2) {
        c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(e.x + s * 14, e.y + 4, 5, 0, TAU); c.stroke();
        if (e.open > 0) { c.globalAlpha = e.open; c.fillStyle = '#ffffff'; c.fill(); c.globalAlpha = 1; }
      }
    },
    stachel: function (c, e, col) {
      if (e.mode || !e.aimT) return;
      const lock = e.aimT >= 1.0;
      c.strokeStyle = lock ? '#ffffff' : col; c.lineWidth = lock ? 2 : 1; c.globalAlpha = lock ? 0.9 : 0.25 + 0.4 * e.aimT;
      if (!lock) c.setLineDash([5, 8]);
      c.beginPath(); c.moveTo(e.x, e.y + 20); c.lineTo(e.x, H); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    },
    matriarchin: function (c, e, col, t) { if (e.block) shieldArc(c, e.x, e.y, e.r + 30, t, e.blockT > t); },
    erebos: function (c, e, col, t) {
      const l = e.las;
      if (!l) return;
      const hot = l.t >= LANCE.warn, k = Math.min(1, l.t / LANCE.warn), h = LANCE.half;
      for (const x of l.xs) {
        if (hot) {
          c.globalAlpha = 0.5; c.fillStyle = e.def.color; c.fillRect(x - h, 0, h * 2, H);
          c.globalAlpha = 0.9; c.fillStyle = '#ffffff'; c.fillRect(x - h * 0.45, 0, h * 0.9, H);
        } else {
          const w = h * (2.2 - 1.2 * k);   // Randlinien laufen auf die Strahlbreite zusammen
          c.globalAlpha = 0.06 + 0.14 * k; c.fillStyle = e.def.color; c.fillRect(x - h, 0, h * 2, H);
          c.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(t * 14)); c.strokeStyle = e.def.color; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(x - w, 0); c.lineTo(x - w, H); c.moveTo(x + w, 0); c.lineTo(x + w, H); c.stroke();
        }
      }
      c.globalAlpha = 1;
    }
  };

  /* ====================================================================================================
     Gelände (Leveldesign) – zusammenhängender Block: Daten einlesen, Scrollen, Kollision, Zeichnen.
     Daten und Regeln: SP.TERRAIN und terrain: [...] je Level in js/data.js.
     S.ter enthält die aktiven Körper:  meteore (Feld, erzeugt Brocken) · rock (unzerstörbarer Meteorit, Kreis) ·
     gang (Wandprofil eines Großschiffs) · plattform (Rechteck). Zerstörbare Meteoriten und Geschütze sind Gegner.
     ==================================================================================================== */
  const ROCK_HIT = 0.88;   // Kollisionsradius im Verhältnis zum gezeichneten Radius
  let GL = 0, GR = 0;      // Ergebnis von gangEdge: freie Spanne links/rechts
  function initTerrain() {
    S.ter = []; S.terI = 0;
    S.terQ = (S.L.terrain || []).slice().sort(function (a, b) { return a.t - b.t; });
  }
  function terrainBusy() { return S.ter.length > 0 || S.terI < S.terQ.length; }
  function addGun(host, ox, oy, mid) {
    const e = spawnEnemy('geschuetz', host.x + ox, host.y + oy);
    e.host = host; e.ox = ox; e.oy = oy; e.mid = mid; e.ang = mid == null ? Math.PI / 2 : mid; e.fireT = rand(0.8, 1.6);
    return e;
  }
  function startTerrain(d) {
    const T = SP.TERRAIN;
    S.banner = { txt: T.warn[d.kind], life: 2, warn: true };
    if (d.kind === 'meteore') { S.ter.push({ kind: 'meteore', d: d, end: S.t + d.dur, next: 1.5 }); return; }
    if (d.kind === 'gang') {
      const st = [[-0.06, -0.06]];
      d.walls.forEach(function (w) {   // freie Breite sichern
        const k = Math.min(1, T.GANG_MAX / Math.max(0.01, w[0] + w[1]));
        st.push([w[0] * k, w[1] * k]);
      });
      st.push([-0.06, -0.06]);
      const b = { kind: 'gang', x: 0, y: -T.lead, st: st, step: d.step, speed: d.speed, color: d.color || '#8fa6d8', len: (st.length - 1) * d.step };
      S.ter.push(b);
      (d.guns || []).forEach(function (g) {
        const i = g[0] + 1, left = g[1] === 'l';
        if (st[i] && i < st.length - 1) addGun(b, left ? st[i][0] * W + 5 : W - st[i][1] * W - 5, -i * d.step, left ? 0 : Math.PI);
      });
      return;
    }
    const b = { kind: 'plattform', x: d.x * W, y: -T.lead * 0.6 - d.h / 2, w: d.w, h: d.h, speed: d.speed, color: d.color || '#8fa6d8' };
    S.ter.push(b);
    (d.guns || []).forEach(function (g) { addGun(b, g[0], g[1]); });
  }
  /* Ein Brocken des Meteoritenfelds. Unzerstörbare fallen alle gleich schnell und halten Abstand zueinander,
     damit immer eine Lücke bleibt; zerstörbare sind Gegner (Typ meteor) und dürfen überall erscheinen. */
  function spawnRock(d) {
    const r = rand(d.size[0], d.size[1]);
    let solid = Math.random() < d.fest, x = 0, ok = false;
    for (let k = 0; k < 6 && !ok; k++) {
      x = rand(r * 0.6, W - r * 0.6); ok = true;
      if (solid) for (const o of S.ter) if (o.kind === 'rock' && o.y < 190 && Math.abs(o.x - x) < o.r + r + 80) ok = false;
    }
    if (solid && !ok) solid = false;
    if (solid) {
      S.ter.push({ kind: 'rock', x: x, y: -r - 4, r: r, speed: (d.speed[0] + d.speed[1]) / 2, rot: rand(0, TAU), spin: rand(-0.5, 0.5), v: Math.random() * 4 | 0 });
      return;
    }
    const e = spawnEnemy('meteor', x, -r - 4), k = r / e.def.r;
    e.r = r; e.hp = e.maxhp = e.hp * k * k; e.vy = rand(d.speed[0], d.speed[1]); e.vxr = rand(-14, 14);
    e.rot = rand(0, TAU); e.spin = rand(-0.9, 0.9); e.v = Math.random() * 4 | 0;
  }
  function updateTerrain(dt) {
    while (S.terI < S.terQ.length && S.terQ[S.terI].t <= S.t) startTerrain(S.terQ[S.terI++]);
    if (!S.ter.length) return;
    for (const b of S.ter) {
      if (b.kind === 'meteore') {
        b.next -= dt;
        if (b.next <= 0) { b.next = b.d.every * rand(0.7, 1.3); spawnRock(b.d); }
        if (S.t > b.end) b.dead = true;
        continue;
      }
      b.y += b.speed * dt;
      if (b.kind === 'rock') { b.rot += b.spin * dt; if (b.y - b.r > H + 20) b.dead = true; }
      else if (b.kind === 'gang') { if (b.y - b.len > H + 30) b.dead = true; }
      else if (b.y - b.h / 2 > H + 30) b.dead = true;
    }
    S.ter = S.ter.filter(alive);
  }
  /* Freie Spanne eines Gangs auf Bildhöhe y: setzt GL/GR und liefert true, wenn dort Wand ist. */
  function gangEdge(b, y) {
    const s = (b.y - y) / b.step, i = Math.floor(s);
    if (s < 0 || i >= b.st.length - 1) return false;
    const f = s - i, a = b.st[i], z = b.st[i + 1];
    GL = (a[0] + (z[0] - a[0]) * f) * W; GR = W - (a[1] + (z[1] - a[1]) * f) * W;
    return true;
  }
  /* Liegt der Kreis (x, y, r) im Gelände? */
  function terrainHit(x, y, r) {
    for (const b of S.ter) {
      if (b.kind === 'rock') { const dx = x - b.x, dy = y - b.y, rr = b.r * ROCK_HIT + r; if (dx * dx + dy * dy < rr * rr) return true; }
      else if (b.kind === 'plattform') { if (Math.abs(x - b.x) < b.w / 2 + r && Math.abs(y - b.y) < b.h / 2 + r) return true; }
      else if (b.kind === 'gang') { if (gangEdge(b, y) && (x - r < GL || x + r > GR)) return true; }
    }
    return false;
  }
  /* Strecke, nach der ein Strahl ab (x, y) in Richtung (dx, dy) auf Gelände trifft (höchstens max). */
  function terrainRay(x, y, dx, dy, max) {
    if (!S.ter.length) return max;
    for (let d = 0; d < max; d += 8) if (terrainHit(x + dx * d, y + dy * d, 0)) return d;
    return max;
  }
  /* Spielergeschoss endet am Gelände (Explosivgeschosse zünden dort). */
  function pbTerrain(b) {
    if (!S.ter.length || !terrainHit(b.x, b.y, 2)) return false;
    if (b.explode) {
      FX.blast(b.x, b.y, b.explode, b);
      for (const o of S.enemies) {
        if (o.dead || o.y < -o.r) continue;
        const dx = o.x - b.x, dy = o.y - b.y, rr = b.explode + o.r;
        if (dx * dx + dy * dy < rr * rr) damage(o, b.dmg * 0.5, false);
      }
    }
    FX.wallHit(b);
    return true;
  }
  /* Gegnergeschoss endet am Gelände (Geschützfeuer ist kurz frei vom eigenen Sockel). */
  function ebTerrain(b, dt) {
    if (b.free > 0) { b.free -= dt; return false; }
    return S.ter.length > 0 && terrainHit(b.x, b.y, 0);
  }
  /* Schiebt das Schiff aus dem Gelände; Berührung kostet Hülle/Schild, tötet aber nicht sofort. */
  function terrainPush(p) {
    if (!S.ter.length) return;
    let hit = false;
    for (const b of S.ter) {
      if (b.kind === 'rock') {
        let dx = p.x - b.x; const dy = p.y - b.y, rr = b.r * ROCK_HIT + 10;
        if (dx * dx + dy * dy >= rr * rr) continue;
        if (p.y >= H - bot - 1 && Math.abs(dx) < 4) dx = dx < 0 ? -4 : 4;   // am unteren Rand zur Seite ausweichen lassen
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        p.x = b.x + dx / d * rr; p.y = b.y + dy / d * rr; hit = true;
      } else if (b.kind === 'plattform') {
        const hw = b.w / 2 + 10, hh = b.h / 2 + 12, dx = p.x - b.x, dy = p.y - b.y;
        if (Math.abs(dx) >= hw || Math.abs(dy) >= hh) continue;
        if (hw - Math.abs(dx) < hh - Math.abs(dy) || (dy > 0 && b.y + hh > H - bot)) p.x = b.x + (dx < 0 ? -hw : hw);
        else p.y = b.y + (dy < 0 ? -hh : hh);
        hit = true;
      } else if (b.kind === 'gang') {
        let l = -99, r = W + 99;
        for (let o = -14; o <= 10; o += 12) if (gangEdge(b, p.y + o)) { l = Math.max(l, GL); r = Math.min(r, GR); }
        if (p.x < l + 10) { p.x = l + 10; hit = true; } else if (p.x > r - 10) { p.x = r - 10; hit = true; }
      }
    }
    if (!hit) return;
    p.x = Math.max(14, Math.min(W - 14, p.x)); p.y = Math.max(50, Math.min(H - bot, p.y));
    p.vx *= 0.5; p.vy *= 0.5;
    if (p.keyMode) { p.tx = p.x; p.ty = p.y; }
    hurt(SP.TERRAIN.touch * S.L.dmgMul);
  }

  /* ---------- Gelände zeichnen ----------
     Gefüllte Flächen mit dunkler Füllung, einfacher Textur und heller Kante; normal (nicht additiv) hinter Schiffen
     und Geschossen. Texturen entstehen einmal in Offscreen-Canvas (TEX) und werden wiederverwendet. */
  const TEX = {};
  function texCanvas(w, h) { const t = document.createElement('canvas'); t.width = w; t.height = h; return t; }
  function seeded(seed) { let s = seed; return function () { s = s * 16807 % 2147483647; return s / 2147483647; }; }
  /* Rumpfplatten: versetzte Plattenreihen mit Fugen, Nieten und einem Warnstreifen */
  function hullPattern(c, color) {
    const key = 'hull' + color;
    if (TEX[key]) return TEX[key];
    const t = texCanvas(96, 96), x = t.getContext('2d'), rnd = seeded(41);
    x.fillStyle = '#090c16'; x.fillRect(0, 0, 96, 96);
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 24 : 0;
      for (let i = -1; i < 2; i++) {
        const px = off + i * 48, py = row * 24;
        x.globalAlpha = 0.02 + 0.07 * rnd(); x.fillStyle = color; x.fillRect(px, py, 48, 24);
        x.globalAlpha = 0.2; x.strokeStyle = color; x.lineWidth = 1; x.strokeRect(px + 0.5, py + 0.5, 48, 24);
        x.globalAlpha = 0.55; x.fillStyle = color;
        x.fillRect(px + 4, py + 4, 2, 2); x.fillRect(px + 42, py + 4, 2, 2); x.fillRect(px + 4, py + 18, 2, 2); x.fillRect(px + 42, py + 18, 2, 2);
      }
    }
    x.globalAlpha = 0.11; x.strokeStyle = color; x.lineWidth = 3;   // Warnstreifen in einer Plattenreihe
    for (let i = -24; i < 96; i += 12) { x.beginPath(); x.moveTo(i, 71); x.lineTo(i + 10, 49); x.stroke(); }
    return (TEX[key] = c.createPattern(t, 'repeat'));
  }
  /* Meteorit: unregelmäßiger Körper mit Lichtkante, Schraffur und Kratern; zerstörbare glühen in Rissen */
  function rockSprite(solid, v) {
    const key = 'rock' + (solid ? 's' : 'd') + v;
    if (TEX[key]) return TEX[key];
    const R = 48, C = 56, t = texCanvas(C * 2, C * 2), x = t.getContext('2d'), rnd = seeded(7 + v * 131 + (solid ? 977 : 0));
    const n = 11, pts = [];
    for (let i = 0; i < n; i++) { const a = (i + rnd() * 0.5) / n * TAU, rr = R * (0.8 + 0.2 * rnd()); pts.push(C + Math.cos(a) * rr, C + Math.sin(a) * rr); }
    const path = function () { x.beginPath(); for (let i = 0; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.closePath(); };
    const g = x.createRadialGradient(C - 16, C - 18, 4, C, C, R);
    if (solid) { g.addColorStop(0, '#6a7890'); g.addColorStop(0.55, '#2a3242'); g.addColorStop(1, '#10141d'); }
    else { g.addColorStop(0, '#8f6648'); g.addColorStop(0.55, '#40291c'); g.addColorStop(1, '#1a100a'); }
    path(); x.fillStyle = g; x.fill();
    x.save(); x.clip();
    x.globalAlpha = 0.16; x.strokeStyle = '#000000'; x.lineWidth = 1.5;   // Schraffur
    for (let i = -C * 2; i < C * 2; i += 7) { x.beginPath(); x.moveTo(i, C * 2); x.lineTo(i + C * 2, 0); x.stroke(); }
    for (let i = 0; i < 6; i++) {   // Krater
      const a = rnd() * TAU, d = rnd() * R * 0.62, cx = C + Math.cos(a) * d, cy = C + Math.sin(a) * d, cr = 4 + rnd() * 8;
      x.globalAlpha = 0.45; x.fillStyle = '#000000'; x.beginPath(); x.arc(cx, cy, cr, 0, TAU); x.fill();
      x.globalAlpha = 0.4; x.strokeStyle = solid ? '#c8d6f0' : '#ffd0a0'; x.lineWidth = 1.5; x.beginPath(); x.arc(cx, cy, cr, 0.1, 1.9); x.stroke();
    }
    if (!solid) {   // glühende Risse
      x.globalAlpha = 0.85; x.strokeStyle = '#ff8a3d'; x.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        let a = rnd() * TAU, px = C + rnd() * 10 - 5, py = C + rnd() * 10 - 5;
        x.beginPath(); x.moveTo(px, py);
        for (let k = 0; k < 4; k++) { a += rnd() * 1.2 - 0.6; px += Math.cos(a) * 13; py += Math.sin(a) * 13; x.lineTo(px, py); }
        x.stroke();
      }
    }
    x.restore();
    path(); x.lineWidth = 2.5; x.lineJoin = 'round'; x.strokeStyle = solid ? '#aebcd6' : '#ffb27a'; x.stroke();
    return (TEX[key] = t);
  }
  function drawRock(c, x, y, r, rot, solid, v) {
    const s = rockSprite(solid, v), k = r / 48 * 56;
    c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(s, -k, -k, k * 2, k * 2); c.restore();
  }
  function drawGang(c, b) {
    const n = b.st.length, pat = hullPattern(c, b.color);
    c.save(); c.translate(0, b.y);   // Muster wandert mit dem Rumpf
    for (let side = 0; side < 2; side++) {
      const ex = function (i) { return side ? W - b.st[i][1] * W : b.st[i][0] * W; }, out = side ? W + 14 : -14;
      c.beginPath(); c.moveTo(out, 0);
      for (let i = 0; i < n; i++) c.lineTo(ex(i), -i * b.step);
      c.lineTo(out, -(n - 1) * b.step); c.closePath();
      c.fillStyle = '#090c16'; c.fill(); c.fillStyle = pat; c.fill();
      c.beginPath();
      for (let i = 0; i < n; i++) c.lineTo(ex(i), -i * b.step);
      c.lineJoin = 'round'; c.strokeStyle = b.color;
      c.globalAlpha = 0.2; c.lineWidth = 9; c.stroke(); c.globalAlpha = 1; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#ffffff';   // Positionslichter an den Stationen
      for (let i = 1; i < n - 1; i++) c.fillRect(ex(i) + (side ? 6 : -9), -i * b.step - 1.5, 3, 3);
    }
    c.restore();
  }
  function drawSlab(c, b) {
    const x = b.x - b.w / 2, y = b.y - b.h / 2;
    c.save(); c.translate(x, y);
    c.fillStyle = '#090c16'; c.fillRect(0, 0, b.w, b.h); c.fillStyle = hullPattern(c, b.color); c.fillRect(0, 0, b.w, b.h);
    c.strokeStyle = b.color; c.lineJoin = 'round';
    c.globalAlpha = 0.2; c.lineWidth = 8; c.strokeRect(0, 0, b.w, b.h); c.globalAlpha = 1; c.lineWidth = 2; c.strokeRect(0, 0, b.w, b.h);
    c.fillStyle = '#ffffff'; c.fillRect(5, 5, 3, 3); c.fillRect(b.w - 8, 5, 3, 3);
    c.restore();
  }
  function drawTerrain(c) {
    if (!S.ter || !S.ter.length) return;
    for (const b of S.ter) {
      if (b.kind === 'gang') drawGang(c, b);
      else if (b.kind === 'plattform') drawSlab(c, b);
      else if (b.kind === 'rock') drawRock(c, b.x, b.y, b.r, b.rot, true, b.v);
    }
    c.globalAlpha = 1;
  }
  /* Gelände-Gegner als Flächen: zerstörbarer Meteorit und Geschütz (Sockel + drehbares Rohr). */
  function drawSolid(c, e, col) {
    if (e.def.solid === 'rock') {
      drawRock(c, e.x, e.y, e.r / ROCK_HIT, e.rot, false, e.v | 0);
      if (e.flash > 0) { c.globalAlpha = 0.35; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(e.x, e.y, e.r * 0.9, 0, TAU); c.fill(); c.globalAlpha = 1; }
      fxBody(c, e);
      return;
    }
    c.save(); c.translate(e.x, e.y);
    c.fillStyle = '#141a2a'; c.beginPath(); c.arc(0, 0, e.r, 0, TAU); c.fill();
    c.strokeStyle = col; c.lineWidth = 2; c.stroke();
    c.rotate(e.ang || 0);
    c.fillStyle = '#232c48'; c.fillRect(2, -4, 18, 8); c.lineWidth = 1.5; c.strokeRect(2, -4, 18, 8);
    if (e.fireT < 0.45 && e.y > 20 && e.y < H * 0.8) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(21, 0, 3.2, 0, TAU); c.fill(); }   // lädt: Mündung glüht
    c.fillStyle = col; c.beginPath(); c.arc(0, 0, 4.5, 0, TAU); c.fill();
    c.restore();
    fxBody(c, e);
  }
  /* Brand- und Strahlzustand über dem Körper: legt den Umriss als Pfad an, FX.body zeichnet Verkohlung und Kantenglühen. */
  function fxBody(c, e) {
    if (!(e.burnT > 0) && !(e.charEnd > S.t) && !(e.beamEnd > S.t)) return;
    if (e.def.solid) { c.beginPath(); c.arc(e.x, e.y, e.r, 0, TAU); } else poly(c, SHAPES[e.type], e.x, e.y, 1, e.rot);
    FX.body(c, e, S.t);
  }

  /* ---------- Simulation ---------- */
  function update(dt) {
    const p = S.p, st = S.st;
    S.t += dt;
    if (S.shake > 0) S.shake = Math.max(0, S.shake - 22 * dt);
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
    updateTerrain(dt);
    /* Upgrade-Drops: beim nächsten Abschuss nach Ablauf, notfalls von oben */
    S.dropT -= dt;
    if (S.dropT < -4 && !S.over) dropPickup(rand(40, W - 40), -20);
    if (!S.test && !S.bossSpawned && S.qi >= S.queue.length && !terrainBusy()) {
      const lastT = S.queue.length ? S.queue[S.queue.length - 1].t : 0;
      if (S.enemies.length === 0 || S.t > lastT + 10) spawnBoss();
    }

    if (pilot && !p.dead) pilotStep(dt);   // Simulations-Pilot (Balancing), nur als Entwicklerhilfe aktiv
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
         Beschleunigen, damit es nicht über das Ziel hinausschießt und zurückkommt).
         Wendigkeit (st.agility: Attribut und Manöverdüse) teilt alle Zeiten – auch die Vorhaltezeit beim Ziehen, das
         Verhältnis von Bremsen zu Vorhalten bleibt also gleich. Die Geschwindigkeit nähert sich dem Sollwert höchstens
         ganz an (k ≤ 1) und der Sollwert reicht je Bild nie über den Zielpunkt hinaus: das Schiff wird nie zurückgezogen. */
      let wx, wy, tau;
      if (kx || ky) {
        const l = Math.sqrt(kx * kx + ky * ky);
        wx = kx / l * vmax * 1.4; wy = ky / l * vmax * 1.4; tau = 0.10 / st.agility;
        p.keyMode = true;
      } else if (p.keyMode) {
        wx = 0; wy = 0; tau = 0.13 / st.agility;
      } else {
        const dx = p.tx - p.x, dy = p.ty - p.y;
        const lead = Math.max(dt, 0.10 / st.agility);
        wx = dx / lead; wy = dy / lead;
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
      if (p.y < 50) { p.y = 50; p.vy = 0; } else if (p.y > H - bot) { p.y = H - bot; p.vy = 0; }
      terrainPush(p);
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
          if (w.charge) { chargeStep(dt, boost, w, over); continue; }   // aufladende Waffen: laden immer, feuern auf Knopfdruck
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
    if (!S.over) SP.audio.flags(p.overheat, p.pf < 1 && !p.dead, !!S.ship.skill && p.cd <= 0);

    for (const w of S.weapons) if (w.aimFx > 0) w.aimFx -= dt;   // Zielanzeige des Scharfschützengewehrs verblasst
    for (const w of S.weapons) if (w.flashT > 0) w.flashT -= dt;   // Mündungsblitz der Kanone
    updateBlasts();
    /* Spielergeschosse */
    for (const b of S.pb) {
      if (b.homing || b.rocket || b.wave) steerShot(b, dt);
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.form === 'flame') { b.vx *= 1 - 1.6 * dt; b.vy *= 1 - 1.6 * dt; FX.flameShot(b, dt); }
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
      if (!b.dead && pbTerrain(b)) b.dead = true;
    }

    /* Gegner */
    for (const e of S.enemies) {
      if (e.dead) continue;
      e.t += dt;
      if (e.flash > 0) e.flash -= dt;
      if (e.boss) bossAI[e.type](e, dt);
      else {
        const d = e.def, sp = d.speed, mx = e.x, my = e.y;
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
        } else if (enemyAI[d.ai]) enemyAI[d.ai](e, dt, d, p);
        /* Tempofaktor (SP.ENEMY_SPEED): der Weg dieses Bildes wird verlängert – so gilt er für jede Bewegungsart, ohne
           Schussfolgen zu ändern. Nicht für Gelände und nicht im ersten Bild (dort setzen manche Typen ihre Startposition). */
        if (!d.solid && e.t > dt * 1.5) { e.x += (e.x - mx) * (SP.ENEMY_SPEED - 1); e.y += (e.y - my) * (SP.ENEMY_SPEED - 1); }
        if (e.t > dt * 1.5) { e.mvx = (e.x - mx) / dt; e.mvy = (e.y - my) / dt; }   // Bewegung dieses Bildes: Vorhalt des Scharfschützengewehrs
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
        e.burnT -= dt; dot(e, e.burn * dt);
        if (e.dead) continue;
        FX.burn(e, dt);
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
      /* Wingmen: ein Zusammenstoß zerstört den Wingman (für den Rest der Mission) und den Gegner */
      if (!e.dead && !S.over) for (let wi = S.wings.length - 1; wi >= 0; wi--) {
        const w = S.wings[wi], dx = e.x - w.x, dy = e.y - w.y, rr = e.r + 6;
        if (dx * dx + dy * dy < rr * rr) {
          S.wings.splice(wi, 1);
          FX.boom(w.x, w.y, S.ship.color, 1, 10, { extra: 6, shake: 5 }); ring(w.x, w.y, 40, '#ff5566', 0.25); SP.audio.play('boom');
          S.texts.push({ x: w.x, y: w.y - 10, txt: 'WINGMAN VERLOREN', color: '#ff5566', big: true, life: 1.2 });
          if (!e.boss) { kill(e); break; }
        }
      }
    }

    /* Gegnergeschosse */
    for (const b of S.eb) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y > H + 20 || b.y < -40 || b.x < -20 || b.x > W + 20 || ebTerrain(b, dt)) { b.dead = true; continue; }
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

    /* Münzen: fallen aus zerstörten Gegnern, werden angezogen und zählen erst beim Einsammeln */
    for (const m of S.coins) {
      m.t += dt;
      const dx = p.x - m.x, dy = p.y - m.y, d2 = dx * dx + dy * dy, reach = st.reach + 60, pull = S.over === 'win' || (!p.dead && d2 < reach * reach);
      if (pull) { const d = Math.sqrt(d2) || 1, v = S.over === 'win' ? 620 : 340; m.x += dx / d * v * dt; m.y += dy / d * v * dt; m.vx = m.vy = 0; }
      else { m.vx *= Math.pow(0.05, dt); m.vy += (60 - m.vy) * Math.min(1, dt * 3); m.x += m.vx * dt; m.y += m.vy * dt; }
      if (m.x < 8) m.x = 8; else if (m.x > W - 8) m.x = W - 8;
      if (!p.dead && d2 < 24 * 24) { m.dead = true; S.credits += m.v; SP.audio.play('pickUp', { vol: 0.35, k: 1.7 }); }
      else if (m.y > H + 20) m.dead = true;
    }
    S.coins = S.coins.filter(alive);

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

    /* Effekte: Partikel, Rauch, Ringe, Zeitplan, Bildblitz laufen in FX.update */
    for (const b of S.pb) if (b.dead && b.form === 'orb') FX.orbPop(b);   // Energieblase platzt
    FX.update(dt);
    for (const t of S.texts) { t.y -= 34 * dt; t.life -= dt; }

    S.pb = S.pb.filter(alive); S.eb = S.eb.filter(alive); S.enemies = S.enemies.filter(alive);
    S.texts = S.texts.filter(living);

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
    const sa = Math.min(S.shake, 14) * 0.5, sx = Math.sin(t * 61) * sa, sy = Math.cos(t * 53) * sa;   // weiche Schwingung statt Zittern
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

    drawTerrain(c);
    /* Gegner */
    for (const e of S.enemies) {
      const col = e.flash > 0 ? '#ffffff' : e.def.color;
      if (e.burnT > 0) FX.heat(c, e, t);
      if (e.def.solid) { drawSolid(c, e, col); continue; }
      poly(c, SHAPES[e.type], e.x, e.y, 1, e.rot);
      neon(c, col, e.boss ? 2.6 : 2, e.flash > 0 ? 0.5 : 0.18);
      if (e.boss) {
        const pr = 9 + Math.sin(e.t * 4) * 2;
        c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.arc(e.x, e.y, pr, 0, TAU); c.stroke();
        c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(e.x, e.y, pr + 8, e.t * 2, e.t * 2 + 4); c.stroke();
      } else if (e.type === 'schuetze' || e.type === 'panzer') {
        c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(e.x, e.y, e.r * 0.4, 0, TAU); c.stroke();
      }
      if (enemyDraw[e.type]) enemyDraw[e.type](c, e, col, t);
      fxBody(c, e);
    }

    /* Spieler */
    if (!p.dead) {
      drawAim(c);
      drawCharge(c, t);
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

    FX.drawSmoke(c);   // Rauch: nicht additiv, über Gegnern und Spieler

    /* Münzen */
    for (const m of S.coins) {
      const sq = Math.abs(Math.cos(m.t * 5 + m.x)), r = m.v >= 25 ? 6 : 4.5;
      c.beginPath(); c.ellipse(m.x, m.y, Math.max(1.2, r * sq), r, 0, 0, TAU); neon(c, '#ffd84d', 1.6, 0.55);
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
      c.fillStyle = SP.PICKUPS[key].color; c.fillText(s, ux, H - bot - 4); ux += c.measureText(s).width + 9;
    }

    /* Leuchtende Elemente additiv */
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const bm of S.beams) drawBeam(c, bm, t);
    if (!p.dead) for (const w of S.weapons) if (w.mz > t) FX.drawMuzzle(c, w, p.x, p.y - 16, t);   // Mündungsfeuer
    for (const b of S.pb) drawShot(c, b, t);
    FX.draw(c, S.eb.length, p.x, p.y);
    FX.drawRings(c);
    /* Gegnergeschosse zuoberst und immer lesbar: dunkler Hof schneidet sie aus Feuer und Blitz, Farbring, weißer Kern */
    c.globalCompositeOperation = 'source-over'; c.fillStyle = '#03040b'; c.globalAlpha = 0.55;
    for (const b of S.eb) { c.beginPath(); c.arc(b.x, b.y, b.r + 3, 0, TAU); c.fill(); }
    c.globalCompositeOperation = 'lighter'; c.lineWidth = 2;
    for (const b of S.eb) {
      c.globalAlpha = 0.45; c.fillStyle = b.color; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill();
      c.globalAlpha = 1; c.strokeStyle = b.color; c.stroke();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(b.x, b.y, b.r * 0.38, 0, TAU); c.fill();

    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';

    /* Schadenszahlen + Banner */
    c.textAlign = 'center';
    for (const x of S.texts) {
      c.globalAlpha = Math.min(1, x.life * 3); c.fillStyle = x.color;
      if (x.big === 2) {   // Krit: springt groß auf und schrumpft, dunkle Kontur
        const k = 1 + 0.6 * Math.max(0, 1 - (t - x.t0) / 0.12);
        c.font = '700 ' + (18 * k).toFixed(1) + 'px system-ui, sans-serif';
        c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = '#201400'; c.strokeText(x.txt, x.x, x.y);
        c.fillText(x.txt, x.x, x.y);
        continue;
      }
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

    FX.drawFlash(c, cv.width, cv.height);   // Bildblitz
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
      H_.skill.textContent = S.ship.skill ? S.ship.skill.name : ''; H_.skill.style.display = S.ship.skill ? '' : 'none';   // Schiffe ohne Fähigkeit haben keinen Knopf
    }
    const p = S.p;
    H_.hull.style.width = (100 * p.hull / S.st.hull) + '%';
    H_.shield.style.width = (100 * p.shield / S.maxShield) + '%';
    H_.heat.style.width = p.heat + '%'; H_.heat.parentNode.classList.toggle('over', p.overheat);
    H_.energy.style.width = (100 * p.energy / S.st.energyCap) + '%'; H_.energy.parentNode.classList.toggle('over', p.pf < 1);
    H_.credits.textContent = S.credits;
    if (S.ship.skill) { H_.skill.style.setProperty('--cd', (p.cd / p.cdMax).toFixed(3)); H_.skill.classList.toggle('ready', p.cd <= 0); }
    const wbs = document.getElementById('hud-weapons').children;
    for (let i = 0; i < S.weapons.length && i < wbs.length; i++) {
      const w = S.weapons[i];
      if (!w.charge) continue;
      wbs[i].style.setProperty('--k', Math.max(0, Math.min(1, 1 - w.fireT * w.rate)).toFixed(3));
      wbs[i].classList.toggle('ready', !!w.ready && !p.overheat);
    }
    if (S.boss) {
      H_.boss.style.display = 'block'; H_.bossname.textContent = S.boss.def.name;
      H_.bossbar.style.width = Math.max(0, 100 * S.boss.hp / S.boss.maxhp) + '%';
    } else H_.boss.style.display = 'none';
  }

  /* ====================================================================================================
     Simulations-Pilot (Balancing) – reine Entwicklerhilfe für Zeitraffer-Messungen, kein Teil des Spiels.
     Aktiv nur nach SP.game.pilot(1|2) bzw. mit ?test=…&pilot=1|2 in der Adresszeile; sonst ist pilot = 0 und
     der einzige Aufruf (in update, vor dem Abschnitt „Spieler") tut nichts.
     Der Pilot setzt wie ein ziehender Finger den Zielpunkt des Schiffs: Er weicht Geschossen, Gegnern, Lanzen und
     Gelände aus, stellt sich unter ein Ziel, sammelt Drops und löst den Skill bei Gefahr aus.
       1 = schwacher Spieler: reagiert träge, sieht nur das Nahe, zielt ungenau, nutzt den Skill selten
       2 = guter Spieler: reagiert schnell, plant knapp eine Sekunde voraus, hält Abstand, zielt genau
     Messverfahren und Kalibrierung: BALANCE.md, Messseite tools/balance/bal.html.
     ==================================================================================================== */
  const PILOTS = {
    1: { react: 0.5, look: 0.3, sight: 90, margin: 0, aimErr: 36, pick: 0.3, lane: false, skill: 0.35, miss: 0.8, emiss: 0, wob: 28, steps: [45, 110] },
    2: { react: 0.12, look: 0.85, sight: 300, margin: 6, aimErr: 6, pick: 0.8, lane: true, skill: 1, miss: 0.08, emiss: 0, wob: 5, steps: [30, 75, 150] }
  };
  let pilot = PILOTS[new URLSearchParams(location.search).get('pilot')] && new URLSearchParams(location.search).get('test') !== null ? +new URLSearchParams(location.search).get('pilot') : 0;
  let PS = null;
  G.pilot = function (v) { if (v !== undefined) pilot = PILOTS[v] ? +v : 0; return pilot; };
  G.pilotSet = function (v, o) { if (PILOTS[v]) Object.assign(PILOTS[v], o); return PILOTS[v]; };   // Kalibrierung von der Messseite aus
  /* Messwerte des laufenden Flugs: erlittener Schaden, Zeit und Hülle beim Boss-Auftritt, überhitzte Zeit. */
  G.pilotInfo = function () { return PS && S && PS.S === S ? { dmg: Math.round(PS.dmg), bossT: PS.bossT, bossHull: PS.bossHull, hot: Math.round(PS.hot * 10) / 10, skills: PS.skills, hullMax: Math.round(S.st.hull), shieldMax: Math.round(S.maxShield) } : null; };
  function pilotCost(cx, cy, P, vT, tg) {
    const p = S.p, dx0 = cx - p.x, dy0 = cy - p.y, dist = Math.sqrt(dx0 * dx0 + dy0 * dy0) || 0.001, m = P.margin;
    let cost = dist * 0.006;
    const at = function (tau) { const f = Math.min(1, tau * vT / dist); PX = p.x + dx0 * f; PY = p.y + dy0 * f; };
    for (const b of S.eb) {
      const sx = b.x - p.x, sy = b.y - p.y;
      if (sx * sx + sy * sy > P.sight * P.sight || b.pm === PS.n) continue;   // außer Sicht oder übersehen
      const rr = b.r + 5 + m, soft = rr + 12;
      let near = 0;
      for (let tau = 0.05; tau <= P.look; tau += 0.1) {
        at(tau);
        const dx = b.x + b.vx * tau - PX, dy = b.y + b.vy * tau - PY, d2 = dx * dx + dy * dy;
        if (d2 < rr * rr) { near = 100 * (1.3 - tau / P.look * 0.5); break; }
        if (d2 < soft * soft) near = Math.max(near, 6);
      }
      cost += near;
    }
    for (const e of S.enemies) {
      if (e.dead || e.y < -40 || PS.blind) continue;
      const rr = e.r + 9 + m + (e.boss ? 6 : 2);
      for (let tau = 0.05; tau <= P.look; tau += 0.1) {
        at(tau);
        const dx = e.x + (e.pvx || 0) * tau - PX, dy = e.y + (e.pvy || 0) * tau - PY;
        if (dx * dx + dy * dy < rr * rr) { cost += 180 * (1.3 - tau / P.look * 0.5); break; }
      }
      if (e.def.ai === 'lance' && !e.mode && e.aimT > (P.lane ? 0.4 : 1.0) && Math.abs(cx - e.x) < 22 + m) cost += 150;
      if (e.las) for (const x of e.las.xs) if (Math.abs(cx - x) < LANCE.half + 6 + m) cost += 220;
    }
    if (S.ter.length) {
      if (terrainHit(cx, cy, 13 + m)) cost += 90;
      if (terrainHit(p.x + dx0 * 0.5, p.y + dy0 * 0.5, 12)) cost += 60;
      if (terrainHit(cx, cy - 45, 13 + m)) cost += 40;
      if (P.lane && terrainHit(cx, cy - 95, 14)) cost += 18;
    }
    if (tg.e) cost += 12 * Math.min(200, Math.abs(cx - tg.x)) / 100;
    cost += 6 * Math.abs(cy - tg.home) / 100;
    if (tg.u) { const dx = cx - tg.u.x, dy = cy - tg.u.y; cost += P.pick * 14 * Math.sqrt(dx * dx + dy * dy) / 100; }
    if (tg.c) { const dx = cx - tg.c.x, dy = cy - tg.c.y; cost += P.pick * 5 * Math.max(0, Math.sqrt(dx * dx + dy * dy) - 60) / 100; }   // Münzen: nur in ihre Nähe
    return cost;
  }
  let PX = 0, PY = 0;
  function pilotStep(dt) {
    const p = S.p, P = PILOTS[pilot];
    if (!PS || PS.S !== S) PS = { S: S, t: 0, n: 0, err: 0, dmg: 0, hp: p.hull + p.shield, bossT: null, bossHull: null, hot: 0, skills: 0 };
    const hp = p.hull + p.shield;
    if (hp < PS.hp) PS.dmg += PS.hp - hp;
    PS.hp = hp;
    if (p.overheat) PS.hot += dt;
    if (S.boss && PS.bossT === null) { PS.bossT = Math.round(S.t); PS.bossHull = Math.round(p.hull); }
    for (const e of S.enemies) {   // Geschwindigkeit der Gegner aus der letzten Bewegung schätzen
      if (e.lx !== undefined) { e.pvx = (e.x - e.lx) / dt; e.pvy = (e.y - e.ly) / dt; }
      e.lx = e.x; e.ly = e.y;
    }
    p.keyMode = false;
    PS.t -= dt;
    if (PS.t > 0) return;
    PS.t = P.react * rand(0.8, 1.2);
    PS.err = rand(-P.aimErr, P.aimErr);
    PS.n++;
    PS.blind = Math.random() < (P.emiss || 0);   // übersieht bei dieser Entscheidung die Gegner als Hindernis
    for (const b of S.eb) if (Math.random() < P.miss) b.pm = PS.n;   // diese Geschosse übersieht der Pilot bei dieser Entscheidung
    /* Ziel: der Gegner, der am ehesten vor die Mündung passt (nah in x, tief im Bild); geschlossene Schilde zählen nicht */
    const tg = { e: null, x: p.x, home: H - bot - 92, u: null, c: null };
    let bs = 1e9;
    for (const e of S.enemies) {
      if (e.dead || e.y < 5 || e.y > p.y - 12 || e.block) continue;
      const sc = Math.abs(e.x - p.x) + 0.3 * (p.y - e.y) + (e.type === 'mine' || e.type === 'meteor' ? 120 : 0);
      if (sc < bs) { bs = sc; tg.e = e; }
    }
    const w0 = S.weapons[0];
    if (tg.e) tg.x = tg.e.x + (tg.e.pvx || 0) * (w0 && w0.form !== 'beam' ? Math.min(0.6, (p.y - tg.e.y) / w0.speed) : 0) + PS.err;
    if (tg.e && S.weapons.every(function (w) { return w.form === 'flame'; })) tg.home = Math.max(H * 0.45, Math.min(H - bot - 32, tg.e.y + 125));
    let ud = 1e9;
    for (const u of S.pickups) {
      if (u.y < 10) continue;
      const dx = u.x - p.x, dy = u.y - p.y, d2 = dx * dx + dy * dy;
      if (d2 < ud) { ud = d2; tg.u = u; }
    }
    let cd = 1e9;
    for (const m of S.coins) {
      if (m.y < 10) continue;
      const dx = m.x - p.x, dy = m.y - p.y, d2 = dx * dx + dy * dy;
      if (d2 < cd) { cd = d2; tg.c = m; }
    }
    const vT = S.st.speed * 1.6, top = H * 0.42;
    let best = null, bc = 1e9;
    const tryAt = function (x, y) {
      x = Math.max(14, Math.min(W - 14, x)); y = Math.max(top, Math.min(H - bot, y));
      const c = pilotCost(x, y, P, vT, tg);
      if (c < bc) { bc = c; best = [x, y]; }
    };
    tryAt(p.x, p.y);
    for (const r of P.steps) for (let i = 0; i < 8; i++) tryAt(p.x + Math.cos(i * TAU / 8) * r, p.y + Math.sin(i * TAU / 8) * r);
    tryAt(tg.x, tg.home);
    tryAt(p.x + Math.max(-150, Math.min(150, tg.x - p.x)), p.y);
    if (tg.u) tryAt(tg.u.x, tg.u.y);
    p.tx = best[0] + rand(-P.wob, P.wob); p.ty = best[1] + rand(-P.wob, P.wob); clampTarget(p);
    /* Skill: bei unausweichlicher Gefahr; der gute Pilot auch gegen Überhitzung (Corsair) und dichte Geschossfelder */
    if (p.cd <= 0 && !S.over) {
      let near = 0;
      for (const b of S.eb) { const dx = b.x - p.x, dy = b.y - p.y; if (dx * dx + dy * dy < 100 * 100) near++; }
      const danger = bc >= 90 || near >= (pilot === 2 ? 6 : 9) || (pilot === 2 && S.ship.skill && S.ship.skill.id === 'overcharge' && p.overheat);
      if (danger && Math.random() < P.skill) { useSkill(); PS.skills++; }
    }
  }

  /* Entwicklerhilfe für den Selbsttest: Zugriff auf den Missionszustand und einzelne Schritte der Simulation. */
  G.dev = function () { return { S: S, update: update, spawnEnemy: spawnEnemy, shoot: shoot, H: function () { return H; }, bot: function () { return bot; } }; };

  /* Entwicklerhilfe: simuliert Sekunden im Zeitraffer (optional unverwundbar) und zeichnet danach ein Bild. */
  G.simulate = function (sec, god, fxAll) {   // fxAll: Effekte den ganzen Lauf über erzeugen (Nachweis, dass sie die Simulation nicht berühren)
    cancelAnimationFrame(raf); resize();
    SP.audio.sim(true);
    simulating = true;
    const fxFrom = sec * 60 - 150;   // Effekte entstehen nur in den letzten 2,5 s (für das Bild danach), davor billig übersprungen
    for (let i = 0; i < sec * 60 && S && !S.ended; i++) {
      FX.mute(!fxAll && i < fxFrom);

      if (god) S.p.tx = W / 2 + Math.sin(S.t * 0.9) * 150;
      if (god === 1) S.p.inv = 1;
      if (god && i % 600 === 300) useSkill();
      update(1 / 60);
    }
    simulating = false;
    SP.audio.sim(false); FX.mute(false);
    if (S) { render(); hud(); paused = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    return S ? { t: S.t, ended: S.ended, over: S.over, kills: S.kills, credits: S.credits, hull: Math.round(S.p.hull), heat: Math.round(S.p.heat), energy: Math.round(S.p.energy), loot: S.loot, wings: S.wings.length, weapons: S.weapons.map(function (w) { return w.key; }), ups: S.up, enemies: S.enemies.length, boss: S.boss ? S.boss.hp : null } : null;
  };

  function frame(ts) {
    if (!S) return;
    const dt = Math.min(0.033, Math.max(0, (ts - last) / 1000));
    last = ts;
    const t0 = performance.now();
    if (!paused && !S.ended) update(FX.frameDt(dt));   // Treffer-Stopp: die Simulation steht kurz fast still
    if (!S) return;
    render(); hud();
    if (!paused) frameMs += (performance.now() - t0 - frameMs) * 0.05;
    if (!S.ended) raf = requestAnimationFrame(frame);
  }

  /* ---------- Entwicklerhilfen für Effekte (VFX.md, Aufgabe 1 D) ---------- */
  let frameMs = 0;   // gleitender Mittelwert der Rechenzeit je Bild (Simulation + Zeichnen) in ms
  G.fxQuality = function (v) { return FX.quality(v); };
  G.fxStats = function () { const s = FX.stats(); s.ms = Math.round(frameMs * 100) / 100; return s; };
  /* Zeigt einen Effekt bei (W/2, H × 0,42) im Alter von age Sekunden auf leerem Feld.
     Arten: 1 2 3 4 stufen boss rock turret mine wing player · burn burnkill hit crit rocket orb beam */
  G.fxDemo = function (art, age) {
    if (!S) return;
    const x = W / 2, y = Math.round(H * 0.42), col = SP.ENEMIES.panzer.color, wc = '#7df9ff';
    const shot = { x: x, y: y + 20, vx: 0, vy: -600, r: 3, form: 'bullet', color: wc, c2: '#ffffff', c3: '#ff8a3d' };
    let step = null;
    S.enemies = []; S.eb = []; S.pb = []; S.coins = []; S.pickups = []; S.beams.length = 0; S.texts = []; S.shake = 0;
    FX.clear(); FX.mute(false);
    if (/^[1-4]$/.test(art)) FX.boom(x, y, col, +art);
    else if (art === 'stufen') for (let i = 1; i <= 4; i++) FX.boom([40, 115, 205, 315][i - 1], y + (i - 2) * 40,

 [SP.ENEMIES.drone.color, SP.ENEMIES.jaeger.color, col, SP.ENEMIES.schuetze.color][i - 1], i, 0, { quiet: i < 4 });
    else if (art === 'boss') FX.bossBoom(x, y, SP.BOSSES.goliath.color);
    else if (art === 'rock') FX.boom(x, y, '#ffb27a', 2, 20, { rock: true, ramp: FX.ROCK });
    else if (art === 'turret') FX.boom(x, y, SP.ENEMIES.geschuetz.color, 2, 16, { barrel: true, ang: 1.2 });
    else if (art === 'mine') FX.boom(x, y, '#ff7a2e', 1, 10, { ringMax: 40 });
    else if (art === 'wing') { FX.boom(x, y, S.ship.color, 1, 10, { extra: 6, shake: 5 }); ring(x, y, 40, '#ff5566', 0.25); }
    else if (art === 'player') FX.playerBoom(x, y, S.ship.color);
    else if (art === 'burn' || art === 'burnkill') {
      const e = spawnEnemy('panzer', x, y); e.burn = 10; e.burnT = 3;
      if (art === 'burnkill') { e.dead = true; S.enemies = []; FX.kill(e); }
      else step = function (dt) { e.y += 30 * dt; FX.burn(e, dt); };
    } else if (art === 'hit' || art === 'crit') {
      const e = spawnEnemy('panzer', x, y - 4);
      FX.hit(shot, e, art === 'crit', art === 'crit' ? 48 : 24);
      text(x + 4, y - 30, art === 'crit' ? '48' : '24', art === 'crit' ? '#ffe14d' : '#ffffff', art === 'crit' ? 2 : false);
    } else if (art === 'rocket') FX.blast(x, y, 60, { color: '#ff9a3d', c2: '#ffffff', c3: '#ff3d2e' });
    else if (art === 'orb') FX.orbPop({ x: x, y: y, r: 8, color: '#7dffd0', c2: '#eafff8' });
    else if (art === 'beam') {   // Strahl vom Schiff auf einen Panzer
      const p = S.p, e = spawnEnemy('panzer', p.x, y), w = { color: '#ff3d6e', c2: '#ffffff', c3: '#ff8a3d', tg: {} }, len = p.y - 16 - e.y - e.r * 0.4;
      step = function (dt) { FX.beamTouch(e, e.x, e.y, 0, -1, w, dt, S.t); FX.beam(p.x, p.y - 16, 0, -1, len, true, 4.5, w, dt); };
      S.beams.push({ a: -Math.PI / 2, len: len, half: 4.5, x: p.x, y: p.y - 16, color: w.color, c2: w.c2, c3: w.c3, tg: w.tg });
    }

    for (let i = 0, k = Math.round((+age || 0) * 60); i < k; i++) { if (step) step(1 / 60); FX.update(1 / 60); }
    render();
  };
  /* Leistungsmessung: rechnet und zeichnet frames Bilder am Stück und misst die Zeit je Bild; storm = zusätzliche
     Explosionen je Sekunde (Stufe 2–4 an wechselnden Orten) als Ansturm. */
  G.fxBench = function (frames, storm) {
    if (!S) return null;
    FX.mute(false);
    let sum = 0, max = 0, upd = 0, acc = 0, peak = 0, k = 0;
    for (let i = 0; i < frames && S && !S.ended; i++) {
      S.p.inv = 1;
      acc += (storm || 0) / 60;
      while (acc >= 1) { acc--; k++; FX.boom(40 + (k * 97) % (W - 80), 80 + (k * 61) % (H * 0.5), k % 2 ? '#ff5a8a' : '#7df9ff', 2 + k % 3); }
      const t0 = performance.now(); update(1 / 60);
      const t1 = performance.now(); if (!S) break; render();
      const t2 = performance.now();
      sum += t2 - t0; upd += t1 - t0; if (t2 - t0 > max) max = t2 - t0;
      peak = Math.max(peak, FX.stats().n);
    }
    const r = function (v) { return Math.round(v * 100) / 100; }, s = FX.stats();
    return { frames: frames, avg: r(sum / frames), max: r(max), update: r(upd / frames), render: r((sum - upd) / frames), peak: peak, dropped: s.dropped, q: s.q, px: cv.width + 'x' + cv.height };
  };
})();
