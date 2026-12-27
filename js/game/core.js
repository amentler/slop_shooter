/* Engine-Kern: Missionszustand (SP.game.S), Start/Stopp/Pause, Bildschleife und Abfolge der Simulation, Eingabe,
   Zeitraffer, Einstellungen des Testgeländes, Simulations-Pilot. Funktionen, die mehrere Engine-Dateien brauchen,
   hängen an SP.game.sys. */
(function () {
  'use strict';
  const SP = window.SP, FX = SP.fx, gfx = SP.gfx, V = gfx.view, W = V.W;
  const TAU = Math.PI * 2;
  const rand = SP.util.rand;   // Zufall der Simulation (SP.rng)

  let cv;
  let S = null, raf = 0, last = 0, paused = false, simulating = false;   // S ist zugleich SP.game.S
  const keys = {};
  const fing = [];   // Finger (oder Maus) auf der Leinwand in der Reihenfolge des Aufsetzens: { id, type, x, y }; der erste steuert
  const G = SP.game = { S: null };
  const sys = G.sys = { keys: keys, alive: alive };

  /* ---------- Aufbau / Eingabe ---------- */
  G.init = function () {
    gfx.init();
    cv = document.getElementById('cv');
    window.addEventListener('resize', resize);
    resize();

    /* Es steuert der Finger, der zuerst auf der Leinwand lag, bis er abhebt; dann übernimmt der nächste. Jeder merkt sich
       seine eigene letzte Stelle, auch in der Pause – so springt das Schiff weder beim Wechsel noch beim Weiterspielen.
       Finger, die auf einem Knopf beginnen, kommen hier nie an. Der erste Finger eines Geräts (isPrimary) räumt liegen
       gebliebene Einträge weg, deren Abheben der Browser verschluckt hat. */
    window.addEventListener('pointerdown', function (e) {
      if (e.isPrimary) for (let i = fing.length - 1; i >= 0; i--) if (fing[i].type === e.pointerType) fing.splice(i, 1);
    }, true);
    const finger = function (e) { return fing.findIndex(function (f) { return f.id === e.pointerId; }); };
    cv.addEventListener('pointerdown', function (e) {
      if (finger(e) < 0) fing.push({ id: e.pointerId, type: e.pointerType, x: e.clientX, y: e.clientY });
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
      e.preventDefault();
    });
    cv.addEventListener('pointermove', function (e) {
      const i = finger(e);
      if (i < 0) return;
      const f = fing[i], dx = e.clientX - f.x, dy = e.clientY - f.y;
      f.x = e.clientX; f.y = e.clientY;
      if (i || !S || paused) return;
      const p = S.p;
      p.keyMode = false;
      p.tx += dx / V.cssScale * SP.FINGER;
      p.ty += dy / V.cssScale * SP.FINGER;
      clampTarget(p);
      e.preventDefault();
    });
    const up = function (e) { const i = finger(e); if (i >= 0) fing.splice(i, 1); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { cv.addEventListener(t, up); });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    window.addEventListener('keydown', function (e) {
      if (!S || /^(TEXTAREA|INPUT)$/.test(e.target.tagName)) return;   // Notiz zum Flug
      keys[e.code] = true;
      if (e.repeat) { if (e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault(); return; }   // gehalten: schaltet nicht noch einmal
      if (e.code === 'Space') { G.skill(); e.preventDefault(); }
      else if (e.code === 'Escape' || e.code === 'KeyP') { if (!S.ended) G.setPaused(!paused); }
      else if (/^Digit[1-6]$/.test(e.code)) G.toggleWeapon(e.code === 'Digit6' && S.weapons.length && S.weapons[S.weapons.length - 1].co ? S.weapons.length - 1 : +e.code.slice(5) - 1);   // 6 = Waffe des Co-Piloten (immer der letzte Knopf)
      else if (e.code.indexOf('Arrow') === 0) e.preventDefault();
    });
    window.addEventListener('keyup', function (e) { keys[e.code] = false; });
    window.addEventListener('blur', function () { for (const k in keys) keys[k] = false; });   // das Loslassen kommt dann nicht mehr an
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { fing.length = 0; bank(true); if (S && !S.ended && !paused) G.setPaused(true); }
    });
    window.addEventListener('pagehide', function () { bank(true); });
  };

  /* Schreibt die im laufenden Flug eingesammelten Credits gut, ohne Prämie: bei Abbruch, Neustart und wenn die Seite
     verlassen oder verdeckt wird. S.paid hält fest, was schon auf dem Konto ist – Weiterspielen, wiederholtes Sichern und
     das Missionsende (finish) zählen nichts doppelt. Testgelände und Entwicklerläufe (SP.saveReadonly) bleiben außen vor.
     Ist der Flug schon entschieden (Boss besiegt oder Schiff zerstört), wird er ganz abgerechnet, auch die Niederlage: Wer in den
     Sekunden nach der Zerstörung neu startet, abbricht oder die Seite verlässt, entgeht ihr nicht. zeigen = auch das Ergebnisfenster öffnen. */
  const BANK_EVERY = 5;   // Sekunden: so oft wird auch während des Flugs gesichert, falls der Browser ohne Ankündigung endet
  function bank(zeigen) {
    if (!S || S.test || S.ended || SP.saveReadonly) return;
    if (S.over) { finish(!zeigen); return; }   // gilt auch im Endlosmodus: js/game/endlos.js bucht Sieg wie Niederlage
    if (S.endlos) { sys.endlosBank(); return; }   // Etappe des Endlosmodus: sichert Münzen und Flugzeit im Laufstand (js/game/endlos.js)
    if (S.credits <= S.paid) return;
    const n = S.credits - S.paid;
    S.paid = S.credits;
    SP.act.bankCredits(n);
  }

  /* Größe neu bestimmen; das Ziel des Schiffs bleibt im Feld, ein stehendes Bild wird neu gezeichnet. */
  function resize() {
    gfx.resize();
    if (S) { clampTarget(S.p); if (paused || S.ended) gfx.render(); }
  }
  function clampTarget(p) {
    p.tx = Math.max(14, Math.min(W - 14, p.tx));
    p.ty = Math.max(50, Math.min(V.H - V.bot, p.ty));
  }

  /* ---------- Missionsstart / -ende ---------- */
  const TESTLVL = { id: 'test', name: 'Proving Ground', tint: '#4a5a9a', hpMul: 1, dmgMul: 1, creditMul: 0, reward: 0, tempo: 1, waves: [] };
  let testMods = [], testLvl = 1, testCo = false;
  const testUp = { rate: 0, crit: 0 };   // Waffen-Upgrades im Testgelände: gelten für alle gewählten Waffen
  function tkey(id) { return SP.key(id, testLvl, testUp.rate, testUp.crit); }
  G.testUp = function (kind, v) { if (v !== undefined) { testUp[kind] = Math.max(0, Math.min(SP.WUP_MAX, v)); if (S && S.test) sys.refreshStats(); } return testUp[kind]; };
  function testKeys() { return (testCo ? testMods.slice(0, -1) : testMods).map(tkey); }
  function testCoKey() { return testCo && testMods.length ? tkey(testMods[testMods.length - 1]) : null; }
  G.testLvl = function (v) { if (v) { testLvl = v; if (S && S.test) sys.refreshStats(); } return testLvl; };
  G.testCo = function (v) { if (v !== undefined) { testCo = !!v && testMods.length > 1; if (S && S.test) sys.refreshStats(); } return testCo; };
  G.isTest = function () { return !!(S && S.test); };
  G.getTestMods = function () { return testMods; };
  G.setTestMods = function (ids) {
    testMods = ids.slice(-SP.MAX_SLOTS);
    if (testCo && testMods.length < 2) testCo = false;
    if (S && S.test) sys.refreshStats();
  };
  G.grant = function (type) { if (S && SP.PICKUPS[type]) { sys.applyPickup(type); sys.hud(); if (paused) gfx.render(); } };
  G.weapons = function () { return S ? S.weapons : []; };
  G.stats = function () { return S ? S.st : null; };
  /* Waffenknopf (auch Zifferntaste; die Knöpfe stehen in Platzreihenfolge von links nach rechts): eine normale Waffe ein- oder ausschalten (Hitzemanagement); eine aufladende Waffe
     auslösen – nur wenn sie voll geladen ist. Liefert true, wenn eine aufgeladene Waffe ausgelöst wurde. */
  G.toggleWeapon = function (i) {
    if (!S || !S.weapons[i] || S.ended) return;
    const w = S.weapons[i];
    if (w.charge) { if (w.ready && !S.p.overheat && !S.p.dead && !paused && !sys.ausgefallen(w) && !sys.stumm()) return w.trig = true; return; }
    w.on = !w.on; S.beams.length = 0; sys.weaponButtons();
  };
  sys.testUp = testUp; sys.testKeys = testKeys; sys.testCoKey = testCoKey;
  sys.auto = function () { return simulating || pilot; };   // Zeitraffer oder Simulations-Pilot: aufladende Waffen lösen selbst aus

  /* Frischer Zustand eines Flugs – für Missionen, Testgelände und den Schießstand der Werkstatt (range.js).
     o: idx, stufe (Stärke 1 bis 10, js/data/stufen.js), beute (Stufe der Funde, ohne: stufe), L (Level), st (Schiffswerte), shipId, test, weapons, queue, stage, stages (Etappe ab 0 und ihre Zahl), sum,
        endlos (Zustand einer Etappe des Endlosmodus, sonst null) */
  G.makeState = function (o) {
    const st = o.st;
    return {
      blasts: [],   // geplante Nachexplosionen der Superwaffen: { t, x, y, r, dmg, color, burn }
      idx: o.idx, stufe: o.stufe, beute: o.beute || o.stufe, L: o.L, stage: o.stage || 0, stages: o.stages || 1, guard: null, sum: o.sum || null, st: st, ship: SP.SHIPS[o.shipId], shipId: o.shipId, halter: o.halter || o.shipId,   // halter: das eigene Schiff, das gefundene Attributpunkte bekommt (ein Leihflugzeug behält nichts)
      test: o.test, endlos: o.endlos || null, weapons: o.weapons, extra: {}, loot: [], queue: o.queue, qi: 0, t: 0,
      enemies: [], pb: [], fronts: [], eb: [], ebeams: [], efronts: [], thin: 0, texts: [], beams: [],
      boss: null, bossSpawned: false, credits: 0, paid: 0, bankT: BANK_EVERY, found: {}, kills: 0,   // credits = im Flug eingesammelt, paid = davon schon gutgeschrieben (bank)
      over: null, overT: 0, ended: false, shake: 0, banner: null,
      up: Object.keys(SP.PICKUPS).reduce(function (a, k) { a[k] = 0; return a; }, {}),
      pickups: [], funde: 0, coins: [], wings: [], wingT: 0, dropT: rand(6, 10), smallT: rand(2, 4), maxShield: st.shield, crit: st.crit, spT: 1, spK: 0,
      p: { x: W / 2, y: V.H - V.bot - 82, tx: W / 2, ty: V.H - V.bot - 82, vx: 0, vy: 0, bank: 0, hull: st.hull, shield: st.shield,
           sDelay: 0, inv: 0, hitT: 0, cd: 0, cdMax: st.cd, heat: 0, overheat: false, kuehl: 0, zieht: false, energy: st.energyCap, aus: 0, anlauf: 0, warn: 0, reflectT: 0, kvx: 0, kvy: 0, kt: 0.13, effT: 0, stunT: 0, rootT: 0, flingT: 0, touchT: 0, softT: 0, joltT: 0, ausT: 0, ausRuhe: 0, ausW: -1, ramT: 0, wk: null, wkT: 0, wkMax: 0, wkRuhe: 0, starr: 0, rot: 0, skill: null, skillT: 0, dead: false, flash: 0 }
    };
  };
  /* st = Etappe (0 = erste); sum = was frühere Etappen desselben Zeitraffers ergaben (G.simulate);
     el = { L, id }: eine fertige Etappe des Endlosmodus statt der Mission idx (G.endlosStart in js/game/endlos.js), idx ist dann ihre Stufe */
  G.start = function (idx, st0, sum, el) {
    bank(); sys.berichtEnde('abbruch');   // Neustart aus der Pause: der alte Flug endet hier
    const test = idx === 'test', plan = el ? el.L : null, sonder = G.sonder; G.sonder = null;   // sonder: Level außerhalb von SP.LEVELS (js/game/schleichflug.js)
    const save = SP.save, stage = test || plan || sonder ? 0 : st0 || 0, L = sonder || (test ? TESTLVL : plan || SP.stageLevel(SP.karte(idx), stage)), hilfe = plan ? el.hilfe || 0 : test || sonder || stage !== SP.runStage(idx) ? 0 : SP.hilfe(idx);
    const schiff = SP.mitLeihe(L, function () { return SP.save.ship; }), st = SP.verstaerkt(SP.mitLeihe(L, function () { return SP.shipStats(schiff); }), hilfe, plan ? 'endlos' : idx);
    const saat = !test && !plan && !sonder && SP.szenario.an() ? Math.floor(SP.rng() * 4294967295) + 1 : 0;   // Szenario: Startwert der Aufstellung, steht im Bericht
    const queue = plan ? SP.withRng(plan.endlos.seed, function () { return sys.buildQueue(L); }) : saat ? SP.withRng(saat, function () { return sys.buildQueue(L); }) : sys.buildQueue(L);   // Endlos: auch die Zufallsspalten der Wellen folgen dem Startwert des Plans
    gfx.quality.neu();
    resize();
    S = G.S = G.makeState({ idx: idx, stufe: plan ? idx + 1 : L.kampf || L.stufe || SP.kampfStufe(idx), beute: plan ? 0 : L.stufe || SP.stufe(idx), L: L, st: st, shipId: schiff, halter: save.ship, test: test, queue: queue, stage: stage, stages: test || plan || sonder ? 1 : SP.stagesOf(SP.karte(idx)).length, sum: sum, endlos: plan ? sys.endlosFlug(el) : null,
      weapons: test ? SP.loadout(testKeys(), st, testCoKey(), null, save.ship, true) : sys.leer(L) ? [] : SP.mitLeihe(L, function () { return SP.shipLoadout(st); }) });
    if (saat) S.saat = saat;
    S.hilfe = hilfe;   // Verstärkung: Aufschlag auf Hülle, Schild und bis Mission 6 und im Endlosmodus Schaden (js/model/run.js)
    S.banner = plan ? sys.endlosBanner(L) : sys.stageBanner(L, stage);
    FX.reset(S, W, V.H); gfx.vorrat.mission(S);
    SP.audio.begin(plan ? plan.endlos.mission : S.stufe - 1);
    sys.initTerrain(); SP.mitLeihe(L, sys.berichtStart); sys.schleichStart(S);
    paused = false;
    for (const k in keys) keys[k] = false;
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(frame);
    for (let i = 0; i < (test ? 0 : save.wing); i++) S.wings.push({ x: W / 2, y: V.H - 80 });
    sys.weaponButtons();
    const b = V.block, p = S.p; if (p.x > b[0] - 14 && p.x < b[1] + 14 && p.y > b[2] - 34) p.y = p.ty = Math.max(V.H * 0.5, b[2] - 34);   // Handy quer: nicht unter den Knöpfen beginnen
    sys.hud(true);
  };
  G.stop = function () { bank(); sys.berichtEnde('abbruch'); cancelAnimationFrame(raf); S = G.S = null; paused = false; SP.audio.pause(false); SP.audio.music('menu'); };
  G.setPaused = function (v) {
    if (!S || S.ended || (v && S.over === 'lose')) return;   // nach der Zerstörung gibt es keine Pause mehr: gleich folgt das Ergebnis
    paused = v;
    for (const k in keys) keys[k] = false;
    last = performance.now();
    SP.ui.onPause(v);
    SP.audio.pause(v);
  };
  G.isPaused = function () { return paused; };
  G.skill = function () { if (S && !paused && !S.ended) sys.useSkill(); };

  function finish(still) {   // still: ohne Klang und Ergebnisfenster (Abbruch oder Neustart nach dem Sieg über den Boss)
    const win = S.over === 'win';
    S.ended = true;
    if (S.idx !== 'test') SP.act.bilanz({ t: S.t, kills: S.kills, waffen: S.weapons.map(function (w) { return w.id; }) });
    if (win) {   // nach dem Sieg geht keine Münze und kein Fundstück verloren, das noch im Bild ist
      for (const m of S.coins) S.credits += m.v;
      for (const u of S.pickups) sys.keepPickup(u.type, u.w);
      S.coins.length = S.pickups.length = 0;
    }
    if (S.endlos) { sys.endlosEnde(win, still || simulating); return; }   // Etappe des Endlosmodus: bucht im Laufstand statt in der Mission
    if (win && S.stage + 1 < S.stages) {   // Etappe geschafft: weiter in der Zwischenstation (js/ui/station.js), im Zeitraffer sofort
      const r = SP.act.stageEnd({ idx: S.idx, st: S.stage, credits: S.credits - S.paid });
      sys.berichtEnde('etappe', r);
      if (r.gift) gift(r.gift);
      if (still || simulating) return;
      SP.audio.play('win'); SP.audio.music('menu');
      SP.ui.onStageEnd({ earned: S.credits, reward: r.reward, kills: S.kills, idx: S.idx, found: foundList() });
      return;
    }
    const end = SP.act.missionEnd({ idx: S.idx, win: win, credits: S.credits - S.paid, earned: S.credits });   // Credits (was bank() schon gutgeschrieben hat, zählt nicht noch einmal), Prämie, Erstbonus, Abschluss und Freischaltung
    sys.berichtEnde(win ? 'sieg' : 'verloren', end);
    if (end.gift) gift(end.gift);
    if (end.fund) S.found['fund'] = { name: SP.ITEMS[end.fund.id].name + (end.fund.neu ? ' installed' : ' level ' + end.fund.lvl), n: 1, pts: false };
    if (still) return;
    SP.audio.play(win ? 'win' : 'lose'); SP.audio.music('menu');
    /* earned = im Flug eingesammelt; reward = Prämie, first = Bonus für den ersten Abschluss (0, wenn schon abgeschlossen),
       bonus = beides zusammen (für Anzeigen, die nur eine Zeile kennen) */
    SP.ui.onMissionEnd({ win: win, earned: S.credits, bonus: end.bonus, reward: end.reward, first: end.first, salvage: end.salvage, vorbei: end.vorbei, kills: S.kills, idx: S.idx, found: foundList() });
  }
  function gift(w) { S.found.gift = { name: SP.MODULES[w.id].name.replace(/\u00AD/g, ''), n: 1, pts: false, key: SP.key(w.id, w.lvl), type: 'weapon' }; }   // Partnerwaffe zum Kombinieren (actions.js)
  function foundList() { return Object.keys(S.found).map(function (k) { return S.found[k]; }); }
  /* Ergebnis der bisher geflogenen Etappen eines Zeitraffers; stages = [Sekunden, Abschüsse] je Etappe. */
  function total() {
    const a = S.sum || { t: 0, kills: 0, credits: 0, loot: [], ups: {}, stages: [] }, ups = {};
    Object.keys(S.up).forEach(function (k) { ups[k] = S.up[k] + (a.ups[k] || 0); });
    return { t: a.t + S.t, kills: a.kills + S.kills, credits: a.credits + S.credits, loot: a.loot.concat(S.loot), ups: ups, stages: a.stages.concat([[Math.round(S.t), S.kills]]) };
  }

  /* ---------- Simulation: Abfolge eines Schritts ---------- */
  function update(dt) {
    if (!(dt > 0)) return;   // Das erste Bild nach dem Start kann 0 ms lang sein; mehrere Rechnungen teilen durch die Bilddauer
    const p = S.p;
    S.t += dt;
    if (S.ber) sys.berichtSchritt(dt);
    if (S.shake > 0) S.shake = Math.max(0, S.shake - 22 * dt);
    if (S.banner) { S.banner.life -= dt; if (S.banner.life <= 0) S.banner = null; }

    sys.updateWaves(dt);                    // Wellen, im Testgelände endlose Ziele
    sys.updateTerrain(dt);
    sys.updateDropTimer(dt);
    sys.bossCheck();

    if (pilot && !p.dead) pilotStep(dt);   // Simulations-Pilot (Balancing), nur als Entwicklerhilfe aktiv
    sys.updatePlayer(dt);                   // Flug, Energie, Wingmen, Hitze, Feuern
    sys.stageOut(dt); sys.schleichAus();    // nach einer geschafften Etappe: Ausflug nach oben
    if (S.endlos) sys.endlosSchritt(dt);    // Endlosmodus: Grenzen messen, Boss brennt aus, Ende der Etappe
    sys.updateBlasts();
    sys.updateShots(dt);                    // Spielergeschosse
    sys.updateEnemies(dt);
    sys.updateEnemyShots(dt);
    sys.updateDrops(dt);                    // Münzen und Upgrade-Drops

    /* Effekte: Partikel, Rauch, Ringe, Zeitplan, Bildblitz laufen in FX.update */
    for (const b of S.pb) if (b.dead && b.form === 'orb') FX.orbPop(b);   // Energieblase platzt
    FX.update(dt);
    for (const t of S.texts) { t.y -= 34 * dt; t.life -= dt; }

    if (S.ber) sys.mRaus();
    S.pb = S.pb.filter(alive); S.eb = S.eb.filter(alive); S.enemies = S.enemies.filter(alive);
    S.texts = S.texts.filter(living);

    if ((S.bankT -= dt) <= 0 && !S.over) { S.bankT = BANK_EVERY; bank(); }
    if (S.over) { S.overT -= dt; if (S.overT <= 0) finish(); }
  }
  function alive(o) { return !o.dead; }
  function living(o) { return o.life > 0; }

  /* ====================================================================================================
     Simulations-Pilot (Balancing) – reine Entwicklerhilfe für Zeitraffer-Messungen, kein Teil des Spiels.
     Aktiv nur nach SP.game.pilot(1|2) bzw. mit ?test=…&pilot=1|2 in der Adresszeile; sonst ist pilot = 0 und
     der einzige Aufruf (in update, vor dem Abschnitt „Spieler") tut nichts.
     Der Pilot setzt wie ein ziehender Finger den Zielpunkt des Schiffs: Er weicht Geschossen, Gegnern, Lanzen und
     Gelände aus, stellt sich unter ein Ziel, sammelt Drops und löst den Skill bei Gefahr aus.
       1 = schwacher Spieler: reagiert träge, sieht nur das Nahe, zielt ungenau, nutzt den Skill selten
       2 = guter Spieler: reagiert schnell, plant knapp eine Sekunde voraus, hält Abstand, zielt genau
     acht = Aufmerksamkeit für Hitze und Energie: Wahrscheinlichkeit je Entscheidung, die Waffen danach zu schalten (0 = Dauerfeuer)
     Messverfahren und Kalibrierung: BALANCE.md, Messseite tools/balance/bal.html.
     ==================================================================================================== */
  const PILOTS = {
    1: { react: 0.5, look: 0.3, sight: 90, margin: 0, aimErr: 36, pick: 0.3, lane: false, skill: 0.35, miss: 0.8, emiss: 0, wob: 28, acht: 0.25, steps: [45, 110] },
    2: { react: 0.12, look: 0.85, sight: 300, margin: 6, aimErr: 6, pick: 0.8, lane: true, skill: 1, miss: 0.08, emiss: 0, wob: 5, acht: 1, steps: [30, 75, 150] }
  };
  let pilot = PILOTS[new URLSearchParams(location.search).get('pilot')] && new URLSearchParams(location.search).get('test') !== null ? +new URLSearchParams(location.search).get('pilot') : 0;
  let PS = null;
  G.pilot = function (v) { if (v !== undefined) pilot = PILOTS[v] ? +v : 0; return pilot; };
  G.pilotSet = function (v, o) { if (PILOTS[v]) Object.assign(PILOTS[v], o); return PILOTS[v]; };   // Kalibrierung von der Messseite aus
  /* Messwerte des laufenden Flugs: erlittener Schaden, Zeit und Hülle beim Boss-Auftritt, überhitzte Zeit. */
  G.pilotInfo = function () { return PS && S && PS.S === S ? { dmg: Math.round(PS.dmg), bossT: PS.bossT, bossHull: PS.bossHull, hot: Math.round(PS.hot * 10) / 10, leer: Math.round(PS.leer * 10) / 10, hits: PS.hits, eMin: Math.round(PS.eMin * 100), eTief: Math.round(PS.eTief * 10) / 10, skills: PS.skills, hullMax: Math.round(S.st.hull), shieldMax: Math.round(S.maxShield) } : null; };
  function pilotCost(cx, cy, P, vT, tg) {
    const p = S.p, dx0 = cx - p.x, dy0 = cy - p.y, dist = Math.sqrt(dx0 * dx0 + dy0 * dy0) || 0.001, m = P.margin;
    let cost = dist * 0.006;
    const at = function (tau) { const f = Math.min(1, tau * vT / dist); PX = p.x + dx0 * f; PY = p.y + dy0 * f; };
    for (const b of S.eb) {
      const sx = b.x - p.x, sy = b.y - p.y;
      if (sx * sx + sy * sy > P.sight * P.sight || b.pm === PS.n) continue;   // außer Sicht oder übersehen
      const rr = b.r + (S.ship.treff || 5) + m, soft = rr + 12;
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
      if (e.dead || e.y < -40 || PS.blind || e.def.rand) continue;
      const rr = e.r + 9 + m + (e.boss ? 6 : 2);
      for (let tau = 0.05; tau <= P.look; tau += 0.1) {
        at(tau);
        const sx = (e.pvx || 0) * tau, sy = (e.pvy || 0) * tau;
        if (sys.near(e, PX - sx, PY - sy, rr - e.r)) { cost += 180 * (1.3 - tau / P.look * 0.5); break; }
      }
      if (e.def.ai === 'lance' && !e.mode && e.aimT > (P.lane ? 0.4 : 1.0) && Math.abs(cx - e.x) < 22 + m) cost += 150;
    }
    for (const b of S.ebeams) if (b.fire > 0 && b.t > b.warn - (P.lane ? 1.2 : 0.55) && sys.onBeam(b, cx, cy, 11 + m)) cost += 220;   // angekündigte Strahlen und Fäden
    for (const f of S.efronts) if (!f.done && f.t > f.warn - (P.lane ? 1 : 0.5) && f.out === 0 && sys.inFront(f, cx, cy, 11 + m)) cost += 160;   // angekündigte Stoßwellen
    if (S.ter.length) {
      if (sys.terrainHit(cx, cy, 13 + m)) cost += 90;
      if (sys.terrainHit(p.x + dx0 * 0.5, p.y + dy0 * 0.5, 12)) cost += 60;
      if (sys.terrainHit(cx, cy - 45, 13 + m)) cost += 40;
      if (P.lane && sys.terrainHit(cx, cy - 95, 14)) cost += 18;
    }
    if (S.ter.length) cost += sys.umfeldCost(cx, cy, P.lane);   // Sturm, Glutflecken, Dämmerungsgrenze
    if (tg.e) cost += 12 * Math.min(200, Math.abs(cx - tg.x)) / 100;
    cost += 6 * Math.abs(cy - tg.home) / 100;
    if (tg.u) { const dx = cx - tg.u.x, dy = cy - tg.u.y; cost += P.pick * 14 * Math.sqrt(dx * dx + dy * dy) / 100; }
    if (tg.c) { const dx = cx - tg.c.x, dy = cy - tg.c.y; cost += P.pick * 5 * Math.max(0, Math.sqrt(dx * dx + dy * dy) - 0.35 * S.st.coinReach) / 100; }   // Münzen: nur so nah, dass der Magnet sie holt
    return cost;
  }
  /* Schaltet Waffen wie ein Mensch, der auf die Balken achtet: ab 85 Hitze oder 25 % Energie geht die ungünstigste aus, unter 45 und über
     60 % kommt sie wieder. Mindestens eine bleibt an, außer die Energie ist dringend knapp (dann ruhen auch die Superwaffen: S.spar). */
  function schalten(p) {
    const q = p.energy / S.st.energyCap, l = S.weapons.filter(function (w) { return !w.charge; }), an = l.filter(function (w) { return w.on; });
    S.spar = q <= 0.12 || (S.spar && q < 0.4);
    const heiss = p.heat > 85 && !p.overheat, last = heiss ? 'heat' : 'draw';
    if ((heiss || q <= 0.25) && an.length > (q <= 0.12 ? 0 : 1)) {
      an.sort(function (a, b) { return a.dps / (a[last] || 0.01) - b.dps / (b[last] || 0.01); })[0].on = false; S.beams.length = 0;
    } else if (p.heat < 45 && q > 0.6) { const w = l.filter(function (x) { return !x.on; }).sort(function (a, b) { return b.dps - a.dps; })[0]; if (w) w.on = true; }
  }
  let PX = 0, PY = 0;
  function pilotStep(dt) {
    const p = S.p, P = PILOTS[pilot];
    if (!PS || PS.S !== S) PS = { S: S, t: 0, n: 0, err: 0, dmg: 0, hp: p.hull + p.shield, bossT: null, bossHull: null, hot: 0, leer: 0, eMin: 1, eTief: 0, hits: 0, skills: 0 };
    const hp = p.hull + p.shield;
    if (hp < PS.hp) PS.dmg += PS.hp - hp;
    if (hp < PS.hp - 0.5) PS.hits++;
    PS.hp = hp;
    if (p.overheat) PS.hot += dt;
    if (p.aus > 0) PS.leer += dt;
    { const q = p.energy / S.st.energyCap; if (q < 0.3) PS.eTief += dt; if (q < PS.eMin) PS.eMin = q; }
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
    if (P.acht && !sys.leer(S.L) && !S.L.still && SP.rng() < P.acht) schalten(p);
    PS.blind = SP.rng() < (P.emiss || 0);   // übersieht bei dieser Entscheidung die Gegner als Hindernis
    for (const b of S.eb) if (SP.rng() < P.miss) b.pm = PS.n;   // diese Geschosse übersieht der Pilot bei dieser Entscheidung
    /* Ziel: der Gegner, der am ehesten vor die Mündung passt (nah in x, tief im Bild); geschlossene Schilde zählen nicht */
    const tg = { e: null, x: p.x, home: V.H - V.bot - 92, u: null, c: null };
    let bs = 1e9;
    for (const e of S.enemies) {
      if (e.dead || e.y < 5 || e.y > p.y - 12 || e.block) continue;
      const sc = Math.abs(e.x - p.x) + 0.3 * (p.y - e.y) + (e.type === 'mine' || e.type === 'meteor' || e.def.rand ? 120 : 0);
      if (sc < bs) { bs = sc; tg.e = e; }
    }
    const w0 = S.weapons.filter(function (w) { return w.haupt; })[0] || S.weapons.filter(function (w) { return !w.dir; })[0] || S.weapons[0];   // die Waffe, mit der er zielt: Hauptfassung, sonst eine nach vorn
    if (tg.e) tg.x = tg.e.x + (tg.e.pvx || 0) * (w0 && w0.form !== 'beam' ? Math.min(0.6, (p.y - tg.e.y) / w0.speed) : 0) + PS.err;
    if (tg.e && S.weapons.every(function (w) { return w.form === 'front'; })) tg.home = Math.max(V.H * 0.45, Math.min(V.H - V.bot - 32, tg.e.y + S.weapons[0].reach * 0.6));   // Stoßwelle: nah heran
    if (tg.e && S.weapons.every(function (w) { return w.form === 'flame'; })) tg.home = Math.max(V.H * 0.45, Math.min(V.H - V.bot - 32, tg.e.y + 125));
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
    const vT = S.st.speed * 1.6, top = V.H * 0.42;
    let best = null, bc = 1e9;
    const tryAt = function (x, y) {
      x = Math.max(14, Math.min(W - 14, x)); y = Math.max(top, Math.min(V.H - V.bot, y));
      const c = pilotCost(x, y, P, vT, tg);
      if (c < bc) { bc = c; best = [x, y]; }
    };
    tryAt(p.x, p.y);
    for (const r of P.steps) for (let i = 0; i < 8; i++) tryAt(p.x + Math.cos(i * TAU / 8) * r, p.y + Math.sin(i * TAU / 8) * r);
    tryAt(tg.x, tg.home);
    for (const b of S.ter) if (b.kind === 'schild') tryAt(b.x, p.y); else sys.umfeldZiel(b, p, tryAt);   // Schatten im Sonnensturm
    tryAt(p.x + Math.max(-150, Math.min(150, tg.x - p.x)), p.y);
    if (tg.u) tryAt(tg.u.x, tg.u.y);
    p.tx = best[0] + rand(-P.wob, P.wob); p.ty = best[1] + rand(-P.wob, P.wob); clampTarget(p);
    /* Skill: bei unausweichlicher Gefahr; der gute Pilot auch gegen Überhitzung (Corsair) und dichte Geschossfelder */
    if (p.cd <= 0 && !S.over) {
      let near = 0;
      for (const b of S.eb) { const dx = b.x - p.x, dy = b.y - p.y; if (dx * dx + dy * dy < 100 * 100) near++; }
      const danger = bc >= 90 || near >= (pilot === 2 ? 6 : 9) || (pilot === 2 && S.ship.skill && S.ship.skill.id === 'overcharge' && p.overheat);
      if (danger && SP.rng() < P.skill) { sys.useSkill(); PS.skills++; }
    }
  }

  /* Entwicklerhilfe für den Selbsttest: Zugriff auf den Missionszustand und einzelne Schritte der Simulation. */
  G.dev = function () { return { S: S, update: update, spawnEnemy: sys.spawnEnemy, shoot: sys.shoot, H: function () { return V.H; }, bot: function () { return V.bot; } }; };

  /* Entwicklerhilfe: simuliert Sekunden im Zeitraffer (optional unverwundbar) und zeichnet danach ein Bild. Nach einer Etappe
     geht es ohne Pause mit der nächsten weiter; mit einzeln endet der Lauf an der Etappengrenze. */
  G.simulate = function (sec, god, fxAll, einzeln) {   // fxAll: Effekte den ganzen Lauf über erzeugen (Nachweis, dass sie die Simulation nicht berühren)
    cancelAnimationFrame(raf); resize();
    SP.audio.sim(true);
    simulating = true;
    const fxFrom = sec * 60 - 150;   // Effekte entstehen nur in den letzten 2,5 s (für das Bild danach), davor billig übersprungen
    for (let i = 0; i < sec * 60 && S && !S.ended; i++) {
      FX.mute(!fxAll && i < fxFrom);

      if (god) { S.p.tx = W / 2 + Math.sin(S.t * 0.9) * 150; S.p.ty = V.H - V.bot - 82; }   // auch die Höhe: Stöße schöben das Skriptschiff sonst über den Boss, wo es nichts mehr trifft
      const ort = god && sys.skriptOrt ? sys.skriptOrt() : null; if (ort) { S.p.tx = ort[0]; S.p.ty = ort[1]; }   // Echo: ohne den Knoten endet der Flug nie
      if (god === 1) S.p.inv = 1;
      if (god && i % 600 === 300) sys.useSkill();
      update(1 / 60);
      if (S && S.ended && S.over === 'win' && S.stage + 1 < S.stages && !einzeln) { G.start(S.idx, S.stage + 1, total()); cancelAnimationFrame(raf); }
    }
    simulating = false;
    SP.audio.sim(false); FX.mute(false);
    if (S) { gfx.render(); sys.hud(); paused = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    const T = S && total();
    return S ? Object.assign({ t: T.t, ended: S.ended, over: S.over, kills: T.kills, credits: T.credits, hull: Math.round(S.p.hull), heat: Math.round(S.p.heat), energy: Math.round(S.p.energy), loot: T.loot, wings: S.wings.length, weapons: S.weapons.map(function (w) { return w.key; }), ups: T.ups, enemies: S.enemies.length, boss: S.boss ? S.boss.hp : null }, S.stages > 1 ? { stages: T.stages } : null) : null;
  };

  /* Bildschleife. Die Simulation holt die wirklich vergangene Zeit auf: höchstens 1/60 s je Schritt, bei langsamen Bildern also
     mehrere – so wird das Spiel weder langsamer, noch springen Geschosse durch Ziele. Über 0,1 s (Ruckler, Tabwechsel) bleibt es
     lieber kurz stehen. Schnelle Bildschirme rechnen kürzere Schritte, nicht mehr Zeit. */
  const PAUSENBILD = 500;   // ms: in der Pause steht das Bild; so oft wird es trotzdem aufgefrischt
  function frame(ts) {
    if (!S) return;
    if (!gfx.quality.takt(ts)) { raf = requestAnimationFrame(frame); return; }
    if (paused && ts - last < PAUSENBILD) { raf = requestAnimationFrame(frame); return; }
    const abstand = ts - last, dt = Math.min(0.1, Math.max(0, abstand / 1000));
    last = ts;
    const t0 = performance.now();
    if (!paused && !S.ended) {
      const g = FX.frameDt(dt), k = Math.max(1, Math.ceil(g * 60 - 0.25));   // Treffer-Stopp: die Simulation steht kurz fast still
      if (S.ber) sys.berichtBild(abstand);
      for (let i = 0; i < k && S && !S.ended && !paused; i++) update(g / k);
      sys.zeitK = 1;   // gilt nur für die Schritte dieses Bildes (moment.js)
    }
    if (!S) return;
    gfx.render(); sys.hud();
    const ms = performance.now() - t0;
    if (!paused) { frameMs += (ms - frameMs) * 0.05; gfx.quality.bild(abstand, ms); }
    if (!S.ended) raf = requestAnimationFrame(frame);
  }

  /* ---------- Entwicklerhilfen für Effekte (VFX.md, Aufgabe 1 D) ---------- */
  let frameMs = 0;   // gleitender Mittelwert der Rechenzeit je Bild (Simulation + Zeichnen) in ms
  G.fxQuality = function (v) { gfx.quality.halten(); return FX.quality(v); };
  G.fxStats = function () { const s = FX.stats(); s.ms = Math.round(frameMs * 100) / 100; return s; };
  /* Zeigt einen Effekt bei (W/2, V.H × 0,42) im Alter von age Sekunden auf leerem Feld.
     Arten: 1 2 3 4 stufen boss rock turret mine wing player · burn burnkill hit crit rocket orb beam · muenzen */

  G.fxDemo = function (art, age) {
    if (!S) return;
    const x = W / 2, y = Math.round(V.H * 0.42), col = SP.ENEMIES.panzer.color, wc = '#7df9ff';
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
    else if (art === 'wing') { FX.boom(x, y, S.ship.color, 1, 10, { extra: 6, shake: 5 }); FX.ring(x, y, 40, '#ff5566', 0.25); }
    else if (art === 'player') FX.playerBoom(x, y, S.ship.color);
    else if (art === 'burn' || art === 'burnkill') {
      const e = sys.spawnEnemy('panzer', x, y); e.burn = 10; e.burnT = 3;
      if (art === 'burnkill') { e.dead = true; S.enemies = []; FX.kill(e); }
      else step = function (dt) { e.y += 30 * dt; FX.burn(e, dt); };
    } else if (art === 'hit' || art === 'crit') {
      const e = sys.spawnEnemy('panzer', x, y - 4);
      FX.hit(shot, e, art === 'crit', art === 'crit' ? 48 : 24);
      FX.text(x + 4, y - 30, art === 'crit' ? '48' : '24', art === 'crit' ? '#ffe14d' : '#ffffff', art === 'crit' ? 2 : false);
    } else if (art === 'muenzen') {   // alle sechs Credit-Objekte nebeneinander, darunter ihr Mindestwert
      SP.COINS.kinds.forEach(function (d, i) {
        const cx = 45 + i * 62;
        S.coins.push({ x: cx, y: y, vx: 0, vy: 0, v: Math.max(SP.COINS.round, d.min), k: i, t: (0.35 - cx) / 3 });
        FX.text(cx, y + 34, SP.util.fmt(Math.max(SP.COINS.round, d.min)), d.color, false);
      });
    } else if (art === 'rocket') FX.blast(x, y, 60, { color: '#ff9a3d', c2: '#ffffff', c3: '#ff3d2e' });
    else if (art === 'orb') FX.orbPop({ x: x, y: y, r: 8, color: '#7dffd0', c2: '#eafff8' });
    else if (art === 'beam') {   // Strahl vom Schiff auf einen Panzer
      const p = S.p, e = sys.spawnEnemy('panzer', p.x, y), w = { color: '#ff3d6e', c2: '#ffffff', c3: '#ff8a3d', tg: {} }, len = p.y - 16 - e.y - e.r * 0.4;
      step = function (dt) { FX.beamTouch(e, e.x, e.y, 0, -1, w, dt, S.t); FX.beam(p.x, p.y - 16, 0, -1, len, true, 4.5, w, dt); };
      S.beams.push({ a: -Math.PI / 2, len: len, half: 4.5, x: p.x, y: p.y - 16, color: w.color, c2: w.c2, c3: w.c3, tg: w.tg });
    }

    for (let i = 0, k = Math.round((+age || 0) * 60); i < k; i++) { if (step) step(1 / 60); FX.update(1 / 60); }
    gfx.render();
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
      while (acc >= 1) { acc--; k++; FX.boom(40 + (k * 97) % (W - 80), 80 + (k * 61) % (V.H * 0.5), k % 2 ? '#ff5a8a' : '#7df9ff', 2 + k % 3); }
      const t0 = performance.now(); update(1 / 60);
      const t1 = performance.now(); if (!S) break; gfx.render();
      const t2 = performance.now();
      sum += t2 - t0; upd += t1 - t0; if (t2 - t0 > max) max = t2 - t0;
      peak = Math.max(peak, FX.stats().n);
    }
    const r = function (v) { return Math.round(v * 100) / 100; }, s = FX.stats();
    return { frames: frames, avg: r(sum / frames), max: r(max), update: r(upd / frames), render: r((sum - upd) / frames), peak: peak, dropped: s.dropped, q: s.q, px: cv.width + 'x' + cv.height };
  };
})();
