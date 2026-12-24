/* Messszenen der Leistungsprüfung (ARCHITEKTUR.md 2.12). Wird von tools/leistung/messen.ps1 vor dem Laden in die Seite gesetzt, gehört
   nicht zum Spiel und benutzt nur dessen öffentliche Entwicklerhilfen – so laufen dieselben Szenen in jedem Stand des
   Codes. Alles mit festem Startwert: gleiche Szene, gleicher Ablauf, Bild für Bild. */
(function () {
  'use strict';
  if (window.top !== window || window.MESS) return;
  const M = window.MESS = {};
  let gate = true, held = null;
  const raf = window.__raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
  /* Solange das Tor zu ist, laufen Bilder nur auf Befehl der Messung. */
  window.requestAnimationFrame = function (fn) { if (!gate) return raf(fn); held = fn; return -1; };
  window.cancelAnimationFrame = function (id) { if (id === -1) held = null; else caf(id); };
  let sd = 12345;
  Math.random = function () { sd = (sd * 1103515245 + 12345) % 2147483648; return sd / 2147483648; };   // Sterne und Ton: in jedem Lauf gleich

  function pct(a) {
    const s = Array.from(a).sort(function (x, y) { return x - y; }), q = function (p) { return Math.round(s[Math.min(s.length - 1, Math.floor(p * s.length))] * 100) / 100; };
    return s.length ? [q(0.5), q(0.95), q(0.99)] : [0, 0, 0];
  }

  /* ---------- Lastunabhängige Zähler: nur im Zähllauf eingehängt, verfälschen also keine Zeit ---------- */
  let N = null;
  function zaehlen() {
    N = { rufe: 0, verlauf: 0, schatten: 0, zustand: 0, flaeche: 0, text: 0, bilder: 0, leucht: 0, voll: 0, dom: 0, leinwand: 0 };
    const P = CanvasRenderingContext2D.prototype;
    const px = function (c, w, h) { const t = c.getTransform(); return Math.abs(w * h * (t.a * t.d - t.b * t.c)); };
    const cvSize = function (c) { return c.canvas.width * c.canvas.height; };
    const wrap = function (n, fn) { const o = P[n]; P[n] = function () { fn.apply(this, arguments); return o.apply(this, arguments); }; };
    ['fill', 'stroke', 'strokeRect', 'clearRect'].forEach(function (n) { wrap(n, function () { N.rufe++; }); });
    ['fillText', 'strokeText'].forEach(function (n) { wrap(n, function () { N.rufe++; N.text++; }); });
    wrap('fillRect', function (x, y, w, h) { N.rufe++; if (this.canvas.id === 'cv') N.flaeche += Math.min(cvSize(this), px(this, w, h)); });
    wrap('drawImage', function (i, a, b, w, h) { N.rufe++; N.bilder++; const l = arguments.length; if (l === 9) { w = arguments[7]; h = arguments[8]; } else if (l === 3) { w = i.width; h = i.height; } const f = Math.min(cvSize(this), px(this, w, h)); N.flaeche += f; if (this.canvas.id === 'cv') { if (i.width === 48 && i.height === 48) N.leucht += f; else if (f > cvSize(this) * 0.9) N.voll += f; } });
    ['createRadialGradient', 'createLinearGradient', 'createConicGradient'].forEach(function (n) { wrap(n, function () { N.verlauf++; }); });
    ['save', 'restore', 'setTransform', 'setLineDash'].forEach(function (n) { wrap(n, function () { N.zustand++; }); });
    ['fillStyle', 'strokeStyle', 'globalAlpha', 'lineWidth', 'globalCompositeOperation', 'font', 'lineCap', 'lineJoin', 'textAlign', 'textBaseline', 'shadowBlur', 'shadowColor', 'filter'].forEach(function (n) {
      const d = Object.getOwnPropertyDescriptor(P, n);
      if (d) Object.defineProperty(P, n, { configurable: true, get: d.get, set: function (v) { N.zustand++; if (n === 'shadowBlur' && v > 0) N.schatten++; d.set.call(this, v); } });
    });
    const ce = document.createElement;
    document.createElement = function (t) { if (String(t).toLowerCase() === 'canvas') N.leinwand++; return ce.apply(document, arguments); };
  }

  /* ---------- Szenen im Flug ---------- */
  const G = function () { return SP.game; };
  let S, upd, flush = false, dom = null;
  function start(idx, etappe) {   // etappe ab 0; ohne Angabe die letzte (Boss), true = von vorn
    SP.runForce = null;
    const mi = new URLSearchParams(location.search).get('mission'); if (mi !== null) idx = +mi;   // Szene in einer anderen Mission (Hintergrundwelten)
    if (SP.audio.sim) SP.audio.sim(true);
    gate = true; document.querySelector('[data-act="nav"]').blur();
    const a = document.createElement('button'); a.dataset.act = 'start'; a.dataset.arg = idx; a.hidden = true; document.body.appendChild(a);
    let s = 7; SP.rng = function () { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    a.click(); a.remove();
    const n = SP.stagesOf && SP.LEVELS[idx] ? SP.stagesOf(SP.LEVELS[idx]).length : 1; if (n > 1 && etappe !== true) { s = 7; G().start(+idx, etappe === undefined ? n - 1 : etappe); }
    nimm();
  }
  function nimm() { const d = G().dev(); S = d.S; upd = d.update; }
  function lenken() {   // unverwundbar, pendelt; aufladende Waffen lösen über den Knopf aus; Hitze sperrt nie
    const p = S.p;
    p.tx = 200 + Math.sin(S.t * 0.9) * 150; p.inv = 1; p.heat = Math.min(p.heat, 60);
    S.weapons.forEach(function (w) { if (w.charge && w.ready) w.trig = true; });
  }
  function vor(n, bis) {   // stumm vorspulen
    SP.fx.mute(true);
    for (let i = 0; i < n && !(bis && bis()); i++) { lenken(); upd(1 / 60); }
    SP.fx.mute(false);
  }
  function feld(typen) {   // 20 Gegner im Raster
    typen.forEach(function (t, i) { const e = G().dev().spawnEnemy(t, 50 + (i % 5) * 75, 90 + (i / 5 | 0) * 75); e.t = 1; });
  }
  const BUNT = ['drone', 'jaeger', 'panzer', 'schuetze', 'kamikaze', 'drone', 'spalter', 'panzer', 'jaeger', 'brutschiff', 'drone', 'schuetze', 'bollwerk', 'jaeger', 'drone', 'panzer', 'querlaeufer', 'drone', 'schuetze', 'jaeger'];
  M.szenen = {
    'welle-m6': { flug: 5, vor: function () { vor(60 * 200, function () { return S.enemies.length >= 9 && S.t > 40; }); vor(30); }, je: function () { S.over = null; } },
    'boss-5waffen': { flug: 5, vor: function () { vor(60 * 400, function () { return !!S.boss; }); vor(260); }, je: function () { if (S.boss) { S.boss.hp = S.boss.maxhp * 0.35; } } },
    '20-tode': { flug: 5, vor: function () { vor(1); S.queue.length = 0; S.qi = 0; S.terQ = []; S.bossSpawned = true; S.weapons.forEach(function (w) { w.on = false; }); },
      je: function (i) { if (i % 90 === 0) feld(BUNT); if (i % 90 === 10) S.enemies.slice().forEach(function (e) { if (!e.dead) { e.block = false; G().sys.kill(e); } }); S.over = null; S.boss = null; } },
    'gelaende-m5': { flug: 4, vor: function () { vor(60 * 60, function () { return S.ter.some(function (b) { return b.kind === 'gang' && b.y > 350; }); }); }, je: function () { S.over = null; } },
    /* Missionen 7 und 8 (gibt es erst mit js/data/levels-more.js: mit -vorher "" messen) */
    'gasse-m7': { flug: 6, etappe: 1, vor: function () { vor(60 * 60, function () { return S.ter.some(function (b) { return b.kind === 'gang' && b.y > 350; }); }); }, je: function () { S.over = null; } },
    'boss-m7': { flug: 6, etappe: 2, vor: function () { vor(60 * 200, function () { return !!S.boss; }); vor(260); }, je: function () { if (S.boss) S.boss.hp = S.boss.maxhp * 0.5; } },
    'sturm-m8': { flug: 7, vor: function () { vor(60 * 60, function () { return S.ter.some(function (b) { return b.kind === 'sturm' && b.t > 1; }); }); }, je: function () { S.over = null; } },
    'boss-m8': { flug: 7, etappe: 2, vor: function () { vor(60 * 200, function () { return !!S.boss; }); vor(260); }, je: function () { if (S.boss) S.boss.hp = S.boss.maxhp * 0.5; } },
    'jagd-m9': { flug: 8, etappe: 0, vor: function () { vor(60 * 60, function () { return S.ter.some(function (b) { return b.kind === 'biss' && b.t > 0.6; }); }); }, je: function () { S.over = null; } },
    'boss-m9': { flug: 8, etappe: 2, vor: function () { vor(60 * 200, function () { return !!S.boss; }); vor(300); }, je: function () { if (S.boss) S.boss.hp = S.boss.maxhp * 0.5; } },
    'takt-m10': { flug: 9, etappe: 1, vor: function () { vor(60 * 36); }, je: function () { S.over = null; } },
    'boss-m10': { flug: 9, etappe: 2, vor: function () { vor(60 * 200, function () { return !!S.boss; }); vor(300); }, je: function () { if (S.boss) S.boss.hp = S.boss.maxhp * 0.5; } }
  };
  /* n Abschüsse binnen einer halben Sekunde, alle 90 Bilder von neuem; dazu fünf brennende, unzerstörbare Ziele unter voller Bewaffnung. */
  function explosionen(n) {
    return { flug: 5, vor: function () { vor(1); S.queue.length = 0; S.qi = 0; S.terQ = []; S.bossSpawned = true;
        for (let i = 0; i < 5; i++) { const e = G().dev().spawnEnemy('panzer', 60 + i * 70, 150 + (i % 2) * 90); e.ziel = true; } vor(20); },
      je: function (i) {
        const k = i % 90; S.over = null; S.eb.length = 0;
        S.enemies.forEach(function (e, j) { if (!e.ziel) return; e.hp = e.maxhp = 1e9; e.x = 60 + j % 5 * 70; e.y = 150 + (j % 2) * 90; e.t = 2; e.burn = 14; e.burnT = 3; });
        if (k < 30) for (let a = Math.ceil(k * n / 30); a < (k + 1) * n / 30; a++) {
          const e = G().dev().spawnEnemy(BUNT[a % BUNT.length], 30 + (a * 137) % 340, 60 + (a * 89) % 380); e.block = false; G().sys.kill(e);
        }
        S.coins.length = Math.min(S.coins.length, 20); S.pickups.length = 0;
      } };
  }
  Object.assign(M.szenen, { 'explosionen-10': explosionen(10), 'explosionen-20': explosionen(20), 'explosionen-40': explosionen(40) });
  /* Eine Schicht des Bildes abschalten: der Zeitunterschied ist ihr Preis. */
  function weglassen(was) {
    const leer = function () {}, P = CanvasRenderingContext2D.prototype, di = P.drawImage;
    if (was === 'teilchen') SP.fx.draw = leer;
    else if (was === 'ringe') SP.fx.drawRings = leer;
    else if (was === 'rauch') SP.fx.drawSmoke = leer;
    else if (was === 'bloom') SP.save.bloom = false;
    else if (was === 'leuchtscheiben') { P.drawImage = function (i) { if (this.canvas.id !== 'cv' || i.width !== 48) di.apply(this, arguments); }; }
    else if (was === 'zahlen') SP.fx.text = leer;
  }
  M.laufend = function () { return !!S; };
  /* Rechnet n Bilder; Logik, Zeichnen und Anzeige getrennt in ms. schwach: nach jedem Bild ein Bildpunkt ausgelesen – ohne
     Grafikkarte zählt so auch das Füllen der Flächen zur Zeichenzeit. */
  M.flug = function (name, n, zahl, schwach, ohne) {
    const z = M.szenen[name], klein = document.createElement('canvas').getContext('2d');
    if (ohne) weglassen(ohne);
    if (zahl) zaehlen();
    start(z.flug, z.etappe); z.vor(); flush = !!schwach;
    const ctx = document.getElementById('cv').getContext('2d');
    const tu = new Float64Array(n), tr = new Float64Array(n), th = new Float64Array(n), tg = new Float64Array(n);
    let peak = 0, ms = null, sum = 0;
    if (zahl) { for (const k in N) N[k] = 0; ms = new MutationObserver(function () {}); ms.observe(document.getElementById('hud'), { subtree: true, attributes: true, childList: true, characterData: true }); }
    for (let i = 0; i < n; i++) {
      lenken(); z.je(i);
      const a = performance.now(); upd(1 / 60);
      const b = performance.now(); SP.gfx.render(); if (flush) ctx.getImageData(0, 0, 1, 1); else klein.drawImage(ctx.canvas, 0, 0, 8, 8);   // schiebt alle Befehle hinaus, auch ohne Bloom
      const c = performance.now(); SP.game.sys.hud();
      const d = performance.now();
      tu[i] = b - a; tr[i] = c - b; th[i] = d - c; tg[i] = d - a; peak = Math.max(peak, SP.fx.stats().n);
      if (ms) sum += ms.takeRecords().length;
    }
    const r = { logik: pct(tu), zeichnen: pct(tr), anzeige: pct(th), bild: pct(tg), px: document.getElementById('cv').width + 'x' + document.getElementById('cv').height, teilchen: peak, ende: [S.t.toFixed(3), S.kills, S.eb.length, S.pb.length, S.enemies.length].join('/') };
    if (zahl) { const flaeche = document.getElementById('cv').width * document.getElementById('cv').height; r.zahl = {}; for (const k in N) r.zahl[k] = Math.round((k === 'flaeche' || k === 'leucht' || k === 'voll' ? N[k] / flaeche : k === 'dom' ? sum : N[k]) / n * 10) / 10; }
    return r;
  };
  /* Bilder in Echtzeit: Abstand der Bilder und Rechenzeit je Bild, das Spiel läuft über seine eigene Bildschleife. */
  M.live = function (name, ms) {
    const z = M.szenen[name];
    start(z.flug, z.etappe); z.vor();
    return new Promise(function (ok) {
      const ab = [], js = [], cb = held; let l = 0, t0 = 0, i = 0, f = cb;
      let T0 = S.t;
      window.requestAnimationFrame = function (fn) { f = fn; return -1; };
      let anlauf = 30;   // erst einlaufen: der erste Zeitstempel nach dem Vorspulen stammt noch aus der Zeit davor und ergäbe eine Lücke von Sekunden
      const step = function (ts) {
        if (anlauf > 0) { anlauf--; lenken(); z.je(i++); const g = f; f = null; if (g) g(ts); if (f) raf(step); else ok({ fehler: 'Flug zu Ende' }); return; }
        if (!t0) { t0 = l = ts; T0 = S.t; }
        if (ts > l && ts - t0 > 300) ab.push(ts - l);
        l = ts; lenken(); z.je(i++);
        const a = performance.now(), g = f; f = null; if (g) g(ts); js.push(performance.now() - a);
        if (ts - t0 < ms && f) raf(step); else ok({ abstand: pct(ab), js: pct(js), fps: Math.round(10000 / (ab.reduce(function (x, y) { return x + y; }, 0) / ab.length)) / 10, bilder: ab.length, spielzeit: Math.round((S.t - T0) / ((l - t0) / 1000) * 100) / 100, stufe: SP.gfx.quality ? SP.gfx.quality.level() : null });
      };
      raf(step);
    });
  };
  /* Aussetzer beim ersten Gebrauch: ganze Mission Bild für Bild, gemeldet werden Bilder über grenze ms mit dem, was dabei neu war. */
  M.stocken = function (idx, grenze, bilder) {
    start(idx, true); const lahm = [], neu = {}, ce = document.createElement; let lw = 0, tot = 0;
    document.createElement = function (t) { if (t === 'canvas') lw++; return ce.apply(document, arguments); };
    for (let i = 0; i < bilder && S && !S.ended; i++) {
      lenken(); if (S.boss && S.boss.t > 12) S.boss.hp = Math.min(S.boss.hp, 1);
      const a = performance.now(); upd(1 / 60); const b = performance.now();
      if (i % 2 && !S.boss && tot === 0 && i > 5) { const u = b - a; if (u > grenze) lahm.push([S.t.toFixed(1), Math.round(u), 'nur Logik']); continue; }
      const l0 = SP.gfx.leucht.geladen || 0; lw = 0; SP.gfx.render(); SP.game.sys.hud(); const c = performance.now(), typ = [];
      S.enemies.forEach(function (e) { if (!neu[e.type]) { neu[e.type] = 1; typ.push(e.type); } });
      if (c - a > grenze) lahm.push([S.t.toFixed(1), Math.round(b - a), Math.round(c - b), lw, (SP.gfx.leucht.geladen || 0) - l0, typ.join('+')]);
    }
    return { ende: S && S.t.toFixed(1), boss: !!(S && S.boss), lahm: lahm };
  };
  /* Menü: Aufbau der Ansicht (mit Layout) und Leerlauf in Echtzeit. */
  M.menue = function (view, n, zahl) {
    gate = false;
    if (zahl) zaehlen();
    SP.ui.show(view);
    const body = document.getElementById('panel-body'), t = [];
    void body.offsetHeight;
    if (zahl) for (const k in N) N[k] = 0;
    for (let i = 0; i < n; i++) { const a = performance.now(); SP.ui.render(); void body.offsetHeight; t.push(performance.now() - a); }
    const r = { aufbau: pct(t) };
    if (zahl) { r.zahl = {}; for (const k in N) r.zahl[k] = Math.round((k === 'flaeche' ? 0 : N[k]) / n * 10) / 10; r.zahl.knoten = body.querySelectorAll('*').length; }
    return r;
  };
  M.leer = function (view, ms) {
    gate = false; window.requestAnimationFrame = raf;
    SP.ui.show(view);
    const b = document.getElementById('panel-body');
    return new Promise(function (ok) {
      const ab = []; let l = 0, t0 = 0;
      raf(function step(ts) { if (!t0) t0 = l = ts; else { if (ts - t0 > 300) ab.push(ts - l); l = ts; } b.scrollTop = (ts - t0) * 0.2 % Math.max(1, b.scrollHeight - b.clientHeight); if (ts - t0 < ms) raf(step); else ok({ abstand: pct(ab), fps: Math.round(10000 / (ab.reduce(function (x, y) { return x + y; }, 0) / ab.length)) / 10, bilder: ab.length }); });
    });
  };
  /* Standbild zum Vergleichen: Zustand der Szene nach n Bildern mit Effekten. */
  M.bild = function (name, n) {
    const z = M.szenen[name]; start(z.flug, z.etappe); z.vor();
    for (let i = 0; i < n; i++) { lenken(); z.je(i); upd(1 / 60); if (i > n - 3) { SP.gfx.render(); SP.game.sys.hud(); } }
    const c = document.getElementById('cv');
    const o = document.createElement('canvas'), x = o.getContext('2d'), l = document.getElementById('leucht'); o.width = c.width; o.height = c.height; const w = document.getElementById('welt'); if (w && w.style.display !== 'none') x.drawImage(w, 0, 0, o.width, o.height);
    x.drawImage(c, 0, 0); if (l && l.style.display !== 'none') x.drawImage(l, 0, 0, o.width, o.height);
    return { ende: [S.t.toFixed(3), S.kills, S.eb.length, S.pb.length, SP.fx.stats().n].join('/'), bild: o.toDataURL('image/png') };
  };
})();
