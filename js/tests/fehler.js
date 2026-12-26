/* Selbsttests zu behobenen Fehlern, je Thema ein Block: ?selftest=nur:fehlerton und so weiter. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, V = SP.gfx.view, T = SP.selftests = SP.selftests || [];
  /* Leeres Feld der Mission idx ohne Wellen, Gelände, Waffen und Drops */
  const feld = function (idx, f) {
    SP.resetSave(); G.start(idx); const D = G.dev(), S = D.S;
    S.queue.length = 0; S.qi = 0; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true;
    try { return f(D, S, S.p); } finally { G.stop(); }
  };

  T.push(function fehlerton(t) {
    /* Münze und Upgrade im selben Augenblick: beide sind zu hören */
    let namen = null;
    const a = SP.audio.probe(function () {
      feld(0, function (D, S, p) {
        const play = SP.audio.play; namen = []; SP.audio.play = function (n) { namen.push(n); return play.apply(this, arguments); };
        try {
          S.coins.push({ x: p.x, y: p.y, vx: 0, vy: 0, v: 5, k: 0, t: 0 }); S.pickups.push({ type: 'rate', x: p.x, y: p.y, t: 0 }); D.update(1 / 60);
        } finally { SP.audio.play = play; }
      });
    });
    if (!a) return;   // Browser ohne Web Audio
    t.ok('T Münze verschluckt den Klang des Upgrades nicht: ' + namen.join(',') + ' -> ' + a.klaenge.join(','), namen.length === 2 && a.klaenge.length === 2);
    /* Der leise Hinweis der Jagd senkt weder die Musik noch verschluckt er die Bosswarnung danach */
    let nur = null; const jagd = function (D, S) { D.spawnEnemy('panzer', 200, 60); D.update(1 / 60); sys.druckStart.jagd(S.p); };
    const leise = SP.audio.probe(function () { feld(0, function (D, S) { jagd(D, S); for (let i = 0; i < 180; i++) { S.p.inv = 1; D.update(1 / 60); } }); });
    const boss = SP.audio.probe(function () { feld(0, function (D, S) { jagd(D, S); for (let i = 0; i < 180; i++) { S.p.inv = 1; D.update(1 / 60); } nur = SP.audio.stats().dropped; SP.audio.play('bossWarn'); nur = SP.audio.stats().dropped - nur; }); });
    t.ok('T leiser Hinweis der Jagd lässt Musik und Bosswarnung in Ruhe (' + leise.klaenge.join(',') + ')', leise.klaenge.length > 0 && !leise.leiser && nur === 0 && boss.klaenge.indexOf('bossWarn') >= 0 && boss.leiser);
  });

  T.push(function blitze(t) {
    const keep = SP.exportSave(), FX = SP.fx, TER = SP.gfx.TER, W = V.W, cv = document.createElement('canvas'); cv.width = W; cv.height = 860;
    /* Deckkraft der großen Flächen (mindestens so breit wie das Feld oder so hoch) in einem Zeichenaufruf */
    const c = cv.getContext('2d'), fuell = c.fillRect; let flaechen = [];
    c.fillRect = function (x, y, w, h) { if (w >= W || h >= V.H) flaechen.push(c.globalAlpha); return fuell.apply(c, arguments); };
    const zeichne = function (f) { flaechen = []; c.globalAlpha = 1; f(); return flaechen.length ? Math.max.apply(null, flaechen) : 0; };
    const messen = function (an) {
      const r = {};
      feld(0, function () { SP.save.blitze = an; FX.boom(200, 300, '#ffffff', 4, 36, { flash: 0.4 }); r.knall = FX.bildblitz(); });
      SP.save.blitze = an;
      G.sonder = SP.KERNWERK; G.start(6); const D = G.dev(); for (let i = 0; i < 120 && !D.S.kern; i++) D.update(1 / 60); const b = D.S.kern; SP.save.blitze = an; b.hitze = 0;
      b.blitz = 1; r.welle = zeichne(function () { TER.anlage(c, b, 1); }); b.blitz = 0; b.alarm = 1;
      const l = []; for (let i = 0; i < 40; i++) l.push(zeichne(function () { TER.anlage(c, b, i / 60); })); r.alarm = Math.max.apply(null, l) - Math.min.apply(null, l); G.stop();
      r.takt = zeichne(function () { feld(0, function () { SP.save.blitze = an; TER.takt(c, { t: 1.9, per: 2, seit: 0, n: 0 }); }); });
      const q = { L: { id: 'nebel', waves: [[50]] }, stage: 0, t: 0, p: { x: 200, y: 600 }, weapons: [], blasts: [] }; r.gewitter = 0;
      for (let i = 0; i < 1200; i++) { q.t += 1 / 60; r.gewitter = Math.max(r.gewitter, SP.gfx.welt.lauf(q).blitz); }
      return r;
    };
    const voll = messen(true), wenig = messen(false), zuviel = Object.keys(voll).filter(function (k) { return !(wenig[k] <= 0.2 * voll[k]); });
    t.ok('T reduzierte Blitze wirken überall; noch zu hell: ' + zuviel.join(', ') + ' ' + JSON.stringify([voll, wenig]), !zuviel.length && voll.knall > 0.3 && voll.welle > 0.3 && voll.alarm > 0.1 && voll.takt > 0.5);
    /* Schalter in den Einstellungen, bleibt im Spielstand, fehlt er dort: an */
    SP.resetSave(); SP.ui.show('spielstand');
    const an = SP.save.blitze === true, aus = t.tap('[data-act="blitze"][data-arg="aus"]') && SP.save.blitze === false && document.body.classList.contains('blitze-aus');
    const bleibt = SP.importSave(SP.exportSave()) && SP.save.blitze === false, alt = JSON.parse(SP.exportSave()); delete alt.blitze;
    t.ok('T Schalter für reduzierte Blitze steht in den Einstellungen und im Spielstand', an && aus && bleibt && SP.act.importSave(JSON.stringify(alt)).ok && SP.save.blitze === true && !document.body.classList.contains('blitze-aus'));
    SP.resetSave(); SP.save.dev = true; SP.pruefstand.betreten(); SP.act.setBlitze(false); SP.pruefstand.verlassen();
    t.ok('T im Prüfstand geänderte Blitze gelten danach auch im eigenen Spielstand', SP.save.blitze === false);
    SP.importSave(keep); SP.emit('save'); SP.ui.show('menu');
  });

  T.push(function vibration(t) {
    /* Jeder Weg, auf dem eine Waffe im Flug am Knopf bedient wird, achtet auf den Schalter „Vibration“ */
    const keep = SP.exportSave(), eigen = Object.getOwnPropertyDescriptor(navigator, 'vibrate'), warte = window.setTimeout; let n = 0;
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: function () { n++; return true; } });
    const zaehle = function (an) {
      SP.resetSave(); SP.save.vibe = an; SP.save.slots = ['blase_kanone:1', 'blase_kanone_lader:1'].concat(SP.save.slots.slice(2)); G.start(0);
      const S = G.S, r = []; let lang = null;
      const tu = function (i, typ) { document.querySelectorAll('#hud-weapons .wb')[i].dispatchEvent(new PointerEvent(typ, { bubbles: true, cancelable: true, pointerId: 78, button: 0 })); };
      S.weapons[1].ready = true; n = 0; tu(1, 'pointerdown'); tu(1, 'pointerup'); r.push(n);                                    // Aufladewaffe ausgelöst
      window.setTimeout = function (f, ms) { if (ms === 420) { lang = f; return 0; } return warte(f, ms); };
      try { n = 0; tu(0, 'pointerdown'); lang(); tu(0, 'pointerup'); r.push(n); } finally { window.setTimeout = warte; }         // langer Druck: alle Waffen aus
      G.stop(); return r.join();
    };
    try { const an = zaehle(true), aus = zaehle(false); t.ok('T Vibration aus gilt auch für die Waffenknöpfe (an ' + an + ', aus ' + aus + ')', an === '1,1' && aus === '0,0'); }
    finally { if (eigen) Object.defineProperty(navigator, 'vibrate', eigen); else delete navigator.vibrate; SP.importSave(keep); }
  });

  T.push(function guete(t) {
    const Q = SP.gfx.quality, keep = SP.exportSave(), TAG = 864e5; SP.resetSave();
    const sitzung = function () { if (Q.sitzung) Q.sitzung(); }, spiele = function (s, ms) { for (let i = 0; i < s * 1000 / ms; i++) Q.bild(ms, ms > 20 ? 20 : 3); };
    const r = [];
    feld(0, function (D, S) {
      Q.neu(); r.push(Q.level());
      /* mitten im Gefecht wartet der Wechsel, höchstens rund drei Sekunden; in einer Pause zwischen den Wellen kommt er gleich */
      for (let i = 0; i < 6; i++) D.spawnEnemy('drone', 40 + 50 * i, 200);
      spiele(1.6, 40); r.push(Q.level()); S.enemies.length = 0; spiele(0.6, 40); r.push(Q.level());
      for (let i = 0; i < 6; i++) D.spawnEnemy('drone', 40 + 50 * i, 200);
      spiele(5, 40); r.push(Q.level() < r[2]);
    });
    Q.neu(); const tief = Q.level(); t.ok('T Qualität: gesenkt wird in der Ruhe zwischen den Wellen, im Gefecht erst nach rund 3 s: ' + r.join(), r[0] === 3 && r[1] === 3 && r[2] === 2 && r[3] === true);
    sitzung(); const wieder = Q.level(); SP.act.setGrafik('hoch'); Q.neu(); const hoch = Q.level(); SP.act.setGrafik('auto'); Q.neu(); const zurueck = Q.level();
    let morgen = -1; if (Q.lager) { Q.lager.schreiben(JSON.stringify({ v: tief, t: Date.now() - 2 * TAG })); sitzung(); morgen = Q.level(); }
    feld(0, function () { Q.neu(); spiele(200, 16); }); const erholt = Q.level();
    t.ok('T Qualität: die nächste Sitzung beginnt mit der gemerkten Stufe, einen Tag später eine höher, und sie steigt wieder: ' + [tief, wieder, hoch, zurueck, morgen, erholt].join(), !!Q.sitzung && tief < 3 && wieder === tief && hoch === 3 && zurueck === tief && morgen === tief + 1 && erholt === 3);
    if (Q.lager) { ['kaputt', '{"v":99}', '{"v":"1","t":1}', 'null', null].forEach(function (x) { Q.lager.schreiben(x); sitzung(); if (Q.level() !== 3) t.ok('T Qualität: unlesbare Stufe ' + x + ' zählt als voll', false); }); }
    SP.importSave(keep); sitzung();
  });

  T.push(function takt(t) {
    /* Schnelle Bildschirme: gewechselt wird auf jedes zweite Bild; der längere Abstand ist gewollt und kein Ruckeln */
    const Q = SP.gfx.quality, keep = SP.exportSave(); let uhr = 1e6; SP.resetSave(); Q.lager.schreiben(null); Q.sitzung();
    const lauf = function (s, bild, ms) { let vor = uhr; for (const ende = uhr + s * 1000; uhr < ende;) { uhr += bild; if (Q.takt(uhr)) { Q.bild(uhr - vor, ms); vor = uhr; } } return Q.level(); };
    const r = [lauf(3, 16.7, 3), lauf(12, 11.1, 6), lauf(12, 10, 6), lauf(12, 8.33, 6), lauf(6, 40, 20)]; lauf(5, 16.7, 3);
    t.ok('T Qualität bleibt bei 90, 100 und 120 Hz im halben Takt voll und sinkt bei echtem Ruckeln: ' + r.join(), r.slice(0, 4).join() === '3,3,3,3' && r[4] < 3 && !!Q.lager.lesen());
    /* Beim Umstellen der Leinwand bleibt das gezeigte Bild stehen, bis das nächste gezeichnet ist */
    Q.lager.schreiben(null); Q.sitzung(); let da = false, danach = 0;
    feld(0, function (D, S) {
      const cv = document.getElementById('cv'), c = cv.getContext('2d'), hell = function () { return c.getImageData(5, 5, 1, 1).data[3]; }, resize = SP.gfx.resize; S.enemies.length = 0;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#ffffff'; c.fillRect(0, 0, 20, 20);
      SP.gfx.resize = function () { danach++; return resize.apply(this, arguments); };
      try { for (let i = 0; i < 60 && Q.level() === 3; i++) Q.bild(40, 20); da = Q.level() < 3 && hell() > 0 && !danach; SP.gfx.render(); } finally { SP.gfx.resize = resize; }
    });
    t.ok('T Stufenwechsel lässt kein leeres Bild stehen, das nächste Bild kommt in neuer Größe', da && danach === 1);
    Q.lager.schreiben(null); Q.sitzung(); SP.importSave(keep);
  });

  /* Führt f mit einem echten, danach wiederhergestellten Browserspeicher aus */
  const speicher = function (f) {
    const alt = {}, ro = SP.saveReadonly, keep = SP.exportSave(), set = Storage.prototype.setItem;
    for (let i = 0; i < localStorage.length; i++) alt[localStorage.key(i)] = localStorage.getItem(localStorage.key(i));
    try { localStorage.clear(); SP.saveReadonly = false; SP.load(); if (SP.ui.speicherNeu) SP.ui.speicherNeu(); f(SP.META.saveKey, set); } finally { if (SP.ui.speicherNeu) SP.ui.speicherNeu();
      Storage.prototype.setItem = set; SP.saveReadonly = true; if (G.S) G.stop();
      localStorage.clear(); Object.keys(alt).forEach(function (k) { localStorage.setItem(k, alt[k]); });
      SP.importSave(keep); SP.saveReadonly = ro; const o = document.getElementById('overlay'); o.className = ''; o.innerHTML = ''; SP.emit('save'); SP.ui.show('menu');
    }
  };

  T.push(function zweitabs(t) {
    speicher(function (KEY) {
      const da = function () { return JSON.parse(localStorage.getItem(KEY)); }, fremd = function (o) { const v = localStorage.getItem(KEY), n = JSON.stringify(Object.assign(da(), o)); localStorage.setItem(KEY, n); window.dispatchEvent(new StorageEvent('storage', { key: KEY, oldValue: v, newValue: n, storageArea: localStorage })); };
      const frage = function () { return !!document.querySelector('#speicher.on'); };
      SP.resetSave(); SP.save.credits = 100; SP.persist(); SP.ui.show('hangar');
      fremd({ credits: 5000 }); const a = SP.save.credits === 5000 && !frage(); SP.act.setShake(false); const b = da().credits === 5000 && da().shake === false;
      t.ok('T zwei Tabs: ohne laufenden Flug gilt sofort der Stand des anderen, nichts geht verloren', a && b);
      /* ohne die Meldung des Browsers (Tab stand still): nicht überschreiben, nachfragen */
      localStorage.setItem(KEY, JSON.stringify(Object.assign(da(), { credits: 7000 }))); SP.act.setShake(true);
      const c = da().credits === 7000 && frage(), d = t.tap('#speicher [data-act="spFremd"]') && SP.save.credits === 7000 && !frage();
      /* im Flug: der Flug hält an, beide Stände bleiben, der Spieler wählt */
      SP.ui.actions.start(0); G.S.credits = 300; fremd({ credits: 9000 }); const e = !!G.S && G.isPaused() && frage(); window.dispatchEvent(new Event('pagehide')); const f = da().credits === 9000 && SP.save.credits === 7300;
      const g = t.tap('#speicher [data-act="spEigen"]') && da().credits === 7300 && !frage() && !!G.S; SP.ui.actions.quit();
      t.ok('T zwei Tabs: fremder Stand wird nie still überschrieben, der eigene Flug nie still verworfen ' + [c, d, e, f, g].map(Number).join(''), c && d && e && f && g);
      /* Import und Löschen sind ausdrücklich gewollt und fragen nicht */
      localStorage.setItem(KEY, JSON.stringify(Object.assign(da(), { credits: 1 }))); const h = SP.act.importSave(JSON.stringify({ v: 4, eco: 9, credits: 55 })).ok && da().credits === 55 && !frage();
      t.ok('T zwei Tabs: ein Import ersetzt den Stand ohne Rückfrage', h);
    });
  });

  T.push(function speichervoll(t) {
    speicher(function (KEY, set) {
      const frage = function () { return !!document.querySelector('#speicher.on'); }, zu = function () { t.tap('#speicher [data-act="spZu"]'); };
      SP.resetSave(); SP.save.credits = 100; SP.persist();
      /* knapp: Flugberichte weichen dem Spielstand, die Sicherungen bleiben */
      const flug = KEY + '-bericht', sicher = SP.KAMPAGNE_KEYS[0]; localStorage.setItem(flug, 'x'.repeat(900)); localStorage.setItem(sicher, 'alt');
      let max = 0; for (let i = 0; i < localStorage.length; i++) max += localStorage.key(i).length + localStorage.getItem(localStorage.key(i)).length;
      Storage.prototype.setItem = function (k, v) { let n = k.length + String(v).length; for (let i = 0; i < this.length; i++) { const x = this.key(i); if (x !== k) n += x.length + this.getItem(x).length; } if (n > max) throw new Error('voll'); return set.call(this, k, v); };
      for (let i = 0; i < 20; i++) SP.save.offer.push('laser'); SP.save.had['x'.repeat(200)] = 1; SP.save.credits = 101;
      const a = SP.persist() && localStorage.getItem(flug) === null && localStorage.getItem(sicher) === 'alt' && JSON.parse(localStorage.getItem(KEY)).credits === 101 && !frage();
      /* gesperrt: Berichte bleiben, der Spieler erfährt es einmal; ein Import sagt, dass er nicht gespeichert ist */
      Storage.prototype.setItem = set; localStorage.setItem(flug, 'y'); const zuSperre = function (k, v) { if (k === KEY) throw new Error('gesperrt'); return set.call(this, k, v); }; Storage.prototype.setItem = zuSperre;
      const b = SP.act.setShake(false).ok && frage() && !!document.querySelector('#speicher [data-act="spExport"]'); const c = localStorage.getItem(flug) === 'y';
      zu(); SP.act.setShake(true); const d = !frage(), r = SP.act.importSave(JSON.stringify({ v: 4, eco: 9, credits: 55 }));
      t.ok('T voller Speicher: Flugberichte weichen zuerst; gesperrter: einmal gemeldet, Import meldet den Fehlschlag ' + [a, b, c, d, r.ok, r.gespeichert].join(), a && b && c && d && r.ok && r.gespeichert === false && SP.save.credits === 55);
    });
  });

  T.push(function defekt(t) {
    speicher(function (KEY, set) {
      /* Das Aufheben scheitert: der Rohtext bleibt stehen, bis er gesichert ist */
      localStorage.setItem(KEY, '{erster'); Storage.prototype.setItem = function (k, v) { if (k !== KEY) throw new Error('voll'); return set.call(this, k, v); };
      SP.load(); SP.persist(); const a = localStorage.getItem(KEY) === '{erster' && SP.brokenSave() === '{erster';
      Storage.prototype.setItem = set; const b = SP.persist() && SP.brokenSave() === '{erster' && localStorage.getItem(KEY).charAt(1) === '"';
      t.ok('T unlesbarer Spielstand wird nie überschrieben, bevor er aufgehoben ist ' + [a, b].join(), a && b);
      /* ein zweiter verdrängt den ersten nicht */
      localStorage.setItem(KEY, '{zweiter'); SP.load(); const c = SP.brokenSave() === '{zweiter'; SP.load(); SP.dropBrokenSave(); const d = SP.brokenSave() === '{erster'; SP.dropBrokenSave();
      t.ok('T ein zweiter unlesbarer Spielstand verdrängt den ersten nicht ' + [c, d].join(), c && d && SP.brokenSave() === null);
    });
  });

  T.push(function neustart(t) {
    /* „Etappe neu starten“ in den Sekunden nach dem Bosssieg: erst wird der Sieg gebucht, dann beginnt die Mission von vorn; die Prämie gibt es einmal */
    speicher(function () {
      SP.resetSave(); const nr = SP.LEVELS.findIndex(function (l) { return SP.stagesOf(l).length > 1; }), L = SP.LEVELS[nr], n = SP.stagesOf(L).length; SP.save.run.at[L.id] = { st: n - 1, pz: 0, fails: 0, hier: 0 }; SP.save.credits = 0;
      SP.ui.actions.start(nr); const st0 = G.S.stage; G.S.over = 'win'; G.S.overT = 1.9; G.setPaused(true); const ok = t.tap('#overlay [data-act="retry"]');
      const eins = SP.save.credits, st1 = G.S && G.S.stage; G.S.over = 'win'; G.S.credits = 0; SP.ui.actions.quit(); const zwei = SP.save.credits - eins;
      t.ok('T Neustart nach dem Bosssieg: die Mission beginnt bei Etappe 1 und zahlt die Prämie nicht noch einmal ganz ' + [n, st0, ok, st1, eins, zwei, L.reward].join(), n > 1 && st0 === n - 1 && ok && st1 === 0 && eins >= L.reward && zwei < L.reward);
    });
  });

  T.push(function waechter(t) {
    const idx = SP.LEVELS.findIndex(function (L) { return !!SP.stageLevel(L, 0).guard; }), lebt = function (wie) {
      return feld(idx, function (D, S, p) {
        S.enemies.length = 0; sys.stageCheck(false); const e = S.guard; if (!e) return 'kein Wächter';
        S.weapons = []; S.eb.length = 0; e.def = Object.assign({}, e.def, { ai: 'steht' }); e.arm = null; e.x = 200; e.y = 300; const voll = p.hull + p.shield, hp = e.hp; let n = 0, vor = voll;
        p.inv = p.hitT = p.touchT = 0; if (wie === 'schild') { p.skill = 'schild'; p.skillT = 9; } if (wie === 'schonzeit') { p.inv = p.hitT = 0.3; }
        if (wie === 'wingman') { p.x = p.tx = 40; p.y = p.ty = 600; S.wings = [{ x: 200, y: 300 }]; }
        for (let i = 0; i < 90; i++) { if (wie !== 'wingman') { p.x = p.tx = 200; p.y = p.ty = 300; } S.enemies = [e]; S.eb.length = 0; p.sDelay = 9; D.update(1 / 60); if (p.hull + p.shield < vor - 0.01) n++; vor = p.hull + p.shield; if (wie === 'wingman') S.p.x = 40; if (wie === 'schonzeit' && i > 15) break; }
        return [!e.dead && e.hp > hp * 0.5, n, S.wings.length].join();
      });
    };
    const r = ['ramm', 'schild', 'schonzeit', 'wingman'].map(lebt);
    t.ok('T Wächter stirbt nicht durch Berührung (Rammen, Schutzimpuls, Schonzeit, Wingman): ' + r.join(' | '), /^true,[12],0$/.test(r[0]) && r[1] === 'true,0,0' && /^true,/.test(r[2]) && r[3] === 'true,0,0');
    /* Panzerung (SP.BOSS_PANZER.wache, wacheZeit): auch das 30-Fache des Schadens, den er voll nimmt, fällt ihn nicht in Sekunden */
    const Z = SP.BOSS_PANZER, dauer = function (q, mal) { const z = q.zeit || Z.wacheZeit; return (z - Z.buf) / (1 + Z.wache * (mal - 1)); }, kurz = [];
    SP.LEVELS.forEach(function (L) { SP.stagesOf(L).forEach(function (s) { if (s.guard && (dauer(s.guard, 30) < 6 || dauer(s.guard, 3) < 10)) kurz.push(s.guard.name); }); });
    const zaeh = feld(idx, function (D, S) {
      S.enemies.length = 0; sys.stageCheck(false); const e = S.guard; if (!e) return 'kein Wächter'; const r = e.maxhp / e.def.zeit, soll = dauer(S.L.guard, 30); let n = 0;
      while (!e.dead && n < 3600) { S.t += 1 / 60; sys.damage(e, 30 * r / 60); n++; }
      return [e.def.zeit > 0, (n / 60).toFixed(1), soll.toFixed(1), Math.abs(n / 60 - soll) < 0.6].join();
    });
    t.ok('T jeder Wächter ist gepanzert: mit dem 3-Fachen des Schadens, den er voll nimmt, hält er mindestens 10 s, mit dem 30-Fachen mindestens 6 s (gemessen, gerechnet: ' + zaeh + ')' + (kurz.length ? ': ' + kurz.join(', ') : ''), !kurz.length && /^true,.*,true$/.test(zaeh));
  });

  T.push(function ladung(t) {
    const flieg = function (f) { SP.resetSave(); SP.save.ship = 'vanguard'; G.setTestMods(['blase_kanone_lader', 'blase_kanone_lader', 'laser']); G.testLvl(5); G.start('test'); const D = G.dev(), S = D.S; S.enemies.length = 0; S.spT = 1e9; try { return f(D, S, S.p); } finally { G.stop(); G.testLvl(1); G.setTestMods([]); } };
    /* Upgrade während der Entladung: Salve, Strahl und Schalter bleiben */
    const a = flieg(function (D, S) {
      const l = S.weapons.filter(function (w) { return w.charge; }); l[0].salvoN = 3; l[0].salvoT = 0.05; l[1].burstT = 0.4; l[0].on = true; l[1].on = false; l[0].fireT = 0.7; l[1].fireT = 0.2; G.sys.refreshStats();
      return S.weapons.filter(function (w) { return w.charge; }).map(function (w) { return [w.salvoN || 0, w.burstT || 0, w.on, w.fireT].join(':'); }).join(' ');
    });
    t.ok('T Upgrade im Flug: laufende Ladungsschüsse und die Schalter gleicher Waffen bleiben: ' + a, a === '3:0:true:0.7 0:0.4:false:0.2');
    /* Ladung, die überhitzt: sie feuert ganz ab, danach schweigt sie bis zum nächsten Druck */
    const b = flieg(function (D, S, p) {
      const w = S.weapons.filter(function (w) { return w.charge; })[0]; S.weapons = [w]; w.salvo = 4; w.fireT = 0; w.ready = true; p.heat = 99.9; w.trig = true; let n = 0, spaet = 0;
      for (let i = 0; i < 900; i++) { S.enemies.length = 0; const v = S.pb.length; S.pb.length = 0; D.update(1 / 60); if (S.pb.length) { if (i < 60) n++; else spaet++; } if (i === 0) n += p.overheat ? 0 : 100; void v; }
      return [n, spaet].join();
    });
    t.ok('T überhitzende Ladung feuert ganz ab und später nicht von selbst weiter: ' + b, b === '4,0');
  });

  T.push(function sicherungzurueck(t) {
    /* Sicherung zurückholen neben zweitem Tab und gesperrtem Speicher */
    speicher(function (KEY, set) {
      const da = function () { return JSON.parse(localStorage.getItem(KEY)); }, frage = function () { return !!document.querySelector('#speicher.on'); }, ERSTE = SP.KAMPAGNE_KEYS[0], LETZTE = SP.KAMPAGNE_KEYS[1];
      SP.resetSave(); SP.save.credits = 100; SP.persist(); const alt = SP.exportSave(); localStorage.setItem(ERSTE, alt);
      SP.save.credits = 900; SP.persist();
      Storage.prototype.setItem = function (k, v) { if (k === KEY) throw new Error('gesperrt'); return set.call(this, k, v); };
      const r = SP.kampagneZurueck('erste'), a = r.why === 'voll' && SP.save.credits === 900 && da().credits === 900 && localStorage.getItem(ERSTE) === alt && localStorage.getItem(LETZTE) === null;
      Storage.prototype.setItem = set; SP.ui.speicherNeu();
      t.ok('T Sicherung zurückholen: nimmt der Browser den Stand nicht an, bleibt alles beim Alten ' + [r.why, a].join(), a);
      const b = SP.kampagneZurueck('erste').ok && SP.save.credits === 100 && da().credits === 100 && JSON.parse(localStorage.getItem(LETZTE)).credits === 900 && !frage(); SP.act.setShake(false); const c = !frage() && da().credits === 100;
      localStorage.setItem(KEY, JSON.stringify(Object.assign(da(), { credits: 7000 }))); SP.act.setShake(true); const d = frage() && da().credits === 7000;
      t.ok('T Sicherung zurückholen: danach speichert dieser Tab weiter und erkennt einen zweiten ' + [b, c, d].map(Number).join(''), b && c && d);
    });
  });

  T.push(function sicherungerfolge(t) {
    /* Achievements neben zweitem Tab, gesperrtem Speicher, zurückgeholter Sicherung, Aus- und Einlesen */
    speicher(function (KEY, set) {
      const E = SP.erfolge, X = SP.ERFOLGE.filter(function (a) { return a.flug && E.gilt(a); }).slice(0, 2).map(function (a) { return a.id; }), da = function () { return JSON.parse(localStorage.getItem(KEY)); };
      E.kopie.schreiben(null); SP.resetSave(); const alt = JSON.parse(SP.exportSave()); delete alt.erfolge; localStorage.setItem(SP.KAMPAGNE_KEYS[0], JSON.stringify(alt));
      const s = SP.save.erfolge; s.da[X[0]] = 1; s.med.nebel = 3; s.rate.nebel = 1.5; s.flotte.corsair = 1; SP.save.credits = 900; SP.persist();
      const hat = function (e) { return !!e.da[X[0]] && e.med.nebel === 3 && e.rate.nebel === 1.5 && e.flotte.corsair === 1; };
      const a = SP.kampagneZurueck('erste').ok && SP.save.credits === alt.credits && hat(SP.save.erfolge) && hat(da().erfolge), b = SP.kampagneZurueck('letzte').ok && SP.save.credits === 900 && hat(da().erfolge);
      const c = SP.importSave(SP.exportSave()) && hat(SP.save.erfolge); SP.load(); const d = hat(SP.save.erfolge);
      t.ok('T Achievements überstehen Zurückholen einer Sicherung ohne sie, Aus- und Einlesen, Neuladen ' + [a, b, c, d].map(Number).join(''), a && b && c && d);
      /* nicht gespeichert: Die Kopie daneben weiß dann auch nichts, sonst fehlte nach dem Neuladen die Belohnung */
      Storage.prototype.setItem = function (k, v) { if (k === KEY) throw new Error('voll'); return set.call(this, k, v); }; SP.save.erfolge.da[X[1]] = 1; SP.save.credits = 950; const e = !SP.persist();
      Storage.prototype.setItem = set; SP.load(); const f = SP.save.credits === 900 && !SP.save.erfolge.da[X[1]] && hat(SP.save.erfolge);
      localStorage.setItem(KEY, JSON.stringify(Object.assign(da(), { credits: 7000 }))); SP.save.erfolge.da[X[1]] = 1; const g = !SP.persist() && da().credits === 7000; SP.load(); const h = SP.save.credits === 7000 && !SP.save.erfolge.da[X[1]] && hat(SP.save.erfolge);
      t.ok('T Achievements bei gesperrtem Speicher und zweitem Tab: Errungenes und Belohnung bleiben beisammen ' + [e, f, g, h].map(Number).join(''), e && f && g && h);
      E.kopie.schreiben(null);
    });
  });

  T.push(function endlosblitze(t) {
    const keep = SP.exportSave(), ro = SP.saveReadonly; SP.saveReadonly = true;
    SP.resetSave(); ['truemmer', 'nebel', 'zitadelle', 'guertel'].forEach(function (id) { SP.save.completed[id] = true; }); SP.act.setBlitze(false); SP.act.endlosStart('neu');
    const a = SP.save !== SP.root && SP.save.blitze === false; SP.act.setBlitze(true); SP.act.endlosVerlassen(); const b = SP.save === SP.root && SP.save.blitze === true;
    SP.importSave(keep); SP.saveReadonly = ro; t.ok('T reduzierte Blitze gelten auch im Lauf „Von null“ und danach in der Kampagne', a && b);
  });

  T.push(function faehigkeit(t) {
    /* Jede Fähigkeit kostet dieselbe Energie, und betäubt oder geschleudert geht keine */
    const fehl = []; Object.keys(SP.SHIPS).forEach(function (id) {
      if (!SP.SHIPS[id].skill) return; SP.resetSave(); if (!SP.save.ships[id]) SP.newShip(id); SP.save.ship = id; G.start(0); const p = G.S.p; p.energy = 90;
      p.stunT = 1; sys.useSkill(); const a = p.cd > 0; p.stunT = 0; p.flingT = 1; p.cd = 0; sys.useSkill(); const b = p.cd > 0; p.flingT = 0; p.cd = 0; p.energy = 90; p.skill = ''; sys.useSkill();
      const e = p.energy; p.cd = 0; p.energy = SP.ENERGY.skill - 1; sys.useSkill(); const leer = p.cd > 0 || p.energy !== SP.ENERGY.skill - 1; p.energy = SP.ENERGY.skill + 2; sys.useSkill(); const knapp = !(p.cd > 0) || !(p.energy > 0); p.energy = e;
      const kost = SP.SHIPS[id].skill.id === 'entladung' ? G.S.st.energyCap * G.SKILLS.entladung.cost : 0;   // sie lädt sich dazu aus dem Speicher
      if (a || b || leer || knapp || !t.near(p.energy, 90 - SP.ENERGY.skill - kost)) fehl.push(SP.SHIPS[id].skill.id + ':' + [a, b, leer, knapp, p.energy].join('/')); G.stop();
    });
    t.ok('T jede Fähigkeit kostet ' + SP.ENERGY.skill + ' Energie und wartet das Ende einer Betäubung ab: ' + fehl.join(' '), !fehl.length);
  });

  T.push(function tasten(t) {
    SP.resetSave(); SP.save.slots = ['blase_kanone:1', 'laser:1'].concat(SP.save.slots.slice(2)); SP.save.inv = { 'blase_kanone:1': 1, 'laser:1': 1 }; SP.ui.actions.start(0); const S = G.S, w = S.weapons[0];
    const taste = function (code, rep) { window.dispatchEvent(new KeyboardEvent('keydown', { code: code, repeat: !!rep, bubbles: true })); }, los = function (code) { window.dispatchEvent(new KeyboardEvent('keyup', { code: code })); };
    document.body.focus(); const an = w.on; taste('Digit1'); taste('Digit1', true); los('Digit1'); const a = w.on === !an; if (!w.on) G.toggleWeapon(0);
    taste('Digit0'); const st = sys.stille(); taste('Digit0', true); const b = st && sys.stille(); los('Digit0'); if (sys.stille()) G.alleWaffen();
    taste('KeyP'); taste('KeyP', true); los('KeyP'); const c = G.isPaused(); G.setPaused(false);
    /* Fenster verliert den Fokus, das Loslassen kommt nie an: das Schiff bleibt stehen */
    S.queue.length = 0; S.p.x = S.p.tx = 200; taste('KeyA'); G.dev().update(1 / 60); window.dispatchEvent(new Event('blur')); for (let i = 0; i < 60; i++) G.dev().update(1 / 60); const d = S.p.x > 180; los('KeyA'); G.stop(); SP.ui.show('menu');
    t.ok('T gehaltene Tasten schalten nur einmal, nach Fokusverlust fliegt nichts weiter ' + [a, b, c, d].join(), a && b && c && d);
  });

  T.push(function ansagetext(t) {
    const fehl = []; SP.LEVELS.forEach(function (L, i) { SP.resetSave(); G.start(i); G.dev().update(1 / 60); if (!G.S.banner || !G.S.banner.txt) fehl.push(L.id); G.stop(); });
    t.ok('T jede Mission zeigt zu Beginn ihre Ansage: ' + fehl.join(), !fehl.length);
  });

  T.push(function doppeltipp(t) {
    const E = [];
    speicher(function (KEY) {
      const zwei = function (name, sel, fertig) {   // zwei Tipps sofort: noch nichts; danach mit Abstand: ja
        t.tap(sel); t.tap(sel); const zuFrueh = fertig(), el = document.querySelector(sel); if (el && el.dataset.sure) el.dataset.sure = 1; t.tap(sel); if (zuFrueh || !fertig()) E.push(name + (zuFrueh ? ' sofort' : ' nie'));
      };
      localStorage.setItem(KEY + SP.META.brokenSuffix, '{x'); SP.ui.show('spielstand'); zwei('verwerfen', '[data-act="dropBroken"]', function () { return SP.brokenSave() === null; });
      SP.resetSave(); SP.save.inv = { 'laser:1': 2, 'blase:1': 1 }; SP.save.slots[0] = 'blase:1'; SP.emit('save'); SP.ui.show('werkstatt'); SP.ui.ws.select('w|laser:1'); SP.ui.render();
      zwei('Waffe', '[data-act="sellW"]', function () { return SP.invCount('laser:1') < 2; });
      SP.save.gear['panzer:1'] = 2; SP.ui.show('werkstatt'); SP.ui.ws.select('g|panzer:1'); SP.ui.render(); zwei('Gerät', '[data-act="gearSell"]', function () { return SP.save.gear['panzer:1'] !== 2; });
      SP.save.credits = SP.SHIPS.corsair.price; SP.ui.show('hangar'); SP.ui.actions.hgLook('corsair'); zwei('Schiff', '.hg-go[data-act="buyShip"]', function () { return SP.has(SP.save.ships, 'corsair'); });
      const L = SP.LEVELS[1]; SP.save.run = { live: L.id, at: {} }; SP.save.run.at[L.id] = { st: 1, pz: 1, fails: 0, hier: 0 }; SP.save.unlocked = 2; SP.ui.show('kampagne'); zwei('Mission', '#panel-body [data-act="runQuit"]', function () { return SP.runLive() < 0; });
    });
    t.ok('T Rückfragen lassen sich nicht mit einem Doppeltipp bestätigen: ' + E.join(', '), !E.length);
  });

  T.push(function lohn(t) {
    /* Verschiedene Stufen: das Rezept wird entdeckt, ohne zu bauen; den Entdeckerlohn gibt es auch dann, genau einmal */
    const vor = SP.FIND_LOHN, keep = SP.exportSave(); SP.FIND_LOHN = 100; SP.resetSave();
    const a = 'laser', b = 'streu'; SP.save.inv = { 'laser:2': 1, 'streu:1': 1, 'blase:1': 1 }; SP.save.slots[0] = 'blase:1'; SP.save.credits = 0; const c = SP.combine('laser:2', 'streu:1');
    SP.ui.show('werkstatt'); SP.ui.ws.select('w|laser:2'); SP.ui.bench.find(a + ':2', b + ':1'); const eins = SP.save.credits, da = SP.knows(c.id); SP.ui.bench.find(a + ':2', b + ':1');
    t.ok('T Entdeckerlohn auch beim Kombinieren verschiedener Stufen, genau einmal ' + [c.ok, c.known, da, eins, SP.save.credits].join(), c.ok && !c.known && da && eins === 100 && SP.save.credits === 100);
    SP.FIND_LOHN = vor; SP.importSave(keep); SP.ui.show('menu');
  });

  T.push(function dateifeld(t) {
    SP.ui.show('spielstand'); const el = document.getElementById('save-file'), d = new DataTransfer(); d.items.add(new File(['kein Spielstand'], 'a.json')); el.files = d.files; const da = el.files.length === 1;
    const lies = FileReader.prototype.readAsText; let gelesen = 0; FileReader.prototype.readAsText = function (f) { if (f && f.size === 15) gelesen++; };
    try { el.dispatchEvent(new Event('change', { bubbles: true })); } finally { FileReader.prototype.readAsText = lies; }
    t.ok('T dieselbe Datei lässt sich noch einmal importieren: das Feld ist nach dem Lesen leer', da && gelesen === 1 && el.files.length === 0); SP.ui.show('menu');
  });

  T.push(function blinken(t) {
    /* Das Blinken nach einem Treffer und die Phase zeichnen mit Deckkraft: jedes Schiff muss dabei wirklich blasser werden */
    const cv = document.createElement('canvas'); cv.width = cv.height = 120; const c = cv.getContext('2d'), satt = function (id, al) { c.clearRect(0, 0, 120, 120); c.globalAlpha = al; SP.gfx.drawShip(c, id, 60, 60, 1.5, 0, 0); const nach = c.globalAlpha; c.globalAlpha = 1; const d = c.getImageData(0, 0, 120, 120).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i]; return [n, nach]; };
    const fehl = Object.keys(SP.SHIPS).filter(function (id) { const a = satt(id, 1)[0], b = satt(id, 0.3); return !(a > 0 && b[0] < a * 0.45) || Math.abs(b[1] - 0.3) > 0.01; });
    t.ok('T jedes Schiff wird beim Blinken durchscheinend: ' + fehl.join(), !fehl.length);
    const keep = SP.exportSave(), ro = SP.saveReadonly; SP.saveReadonly = true; SP.resetSave(); const lack = Object.keys(SP.LACKE)[0]; SP.save.erfolge.da[SP.erfolge.lackVon(lack).id] = 1;
    const matt = Object.keys(SP.SHIPS).filter(function (id) { SP.save.erfolge.lack[id] = lack; const a = satt(id, 1)[0], b = satt(id, 0.3); return SP.gfx.schiffFarbe(id).c !== SP.LACKE[lack].c || !(a > 0 && b[0] < a * 0.45) || Math.abs(b[1] - 0.3) > 0.01; });
    SP.importSave(keep); SP.saveReadonly = ro; t.ok('T auch lackierte Schiffe werden beim Blinken durchscheinend: ' + matt.join(), !matt.length);
  });

  T.push(function bossmusik(t) {
    const M = SP.music; if (!M || !M.ok || !(window.OfflineAudioContext || window.webkitOfflineAudioContext)) return;
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, ctx = new OC(1, 22050, 22050), p = SP.songs.play[0], A = M.make(ctx, ctx.createGain()), q = SP.songs.play.map(function (x) { return x.boss; }).filter(Boolean);
    const a0 = A.stats().jobs; A.want(p.song, true); const a = A.stats().jobs; A.want(p.song, false, q[0]); const b = A.stats().jobs; A.want(p.song, false, q[0]);
    t.ok('T Bossstück und Fanfaren werden auch vorgemerkt, wenn das Missionsstück schon lief: ' + [a0, a, b, A.stats().jobs].join(), b > a && A.stats().jobs === b);
  });

  T.push(function wandkante(t) {
    /* Lücke in der Geschosswand: beide Kanten leuchten grün; der Rand des Felds nicht */
    const W = V.W, cv = document.createElement('canvas'), c = cv.getContext('2d'), fuell = c.fillRect; let x = []; c.fillRect = function (a, b, w, h) { if (h === 38) x.push(Math.round(a + w / 2)); return fuell.apply(c, arguments); };
    const r = feld(0, function (D, S) {
      S.L = Object.assign({}, S.L); const w = SP.MECH.wand, b = { kind: 'wand', w: sys.mechWerte({ kind: 'wand' }), t: 0, warn: 0, y: -8, da: false, aus: false }; S.ter.push(b); D.update(1 / 60);
      const l = S.eb.filter(function (q) { return q.wand === b; }), mal = function () { x = []; l.forEach(function (q) { if (!q.dead) SP.gfx.wandSchuss(c, q, 0); }); return x.length; }; mal(); const heil = mal();
      l[5].dead = l[6].dead = true; mal(); mal(); return [l.length > 9, heil, x.length, x[0] < l[5].x, x[1] > l[6].x, w ? 1 : 0].join();
    });
    t.ok('T Geschosswand: beide Kanten der Lücke leuchten ' + r, r === 'true,0,2,true,true,1');
  });

  T.push(function farbspeicher(t) {
    const Q = SP.fx.deaths, n0 = Q.farben(); for (let i = 0; i < 2000; i++) Q.farbe('#102030', '#fefefe', i / 2000); const n = Q.farben() - n0;
    t.ok('T Farbmischungen der Todesarten wachsen nicht ohne Grenze: ' + n, n <= 33 && Q.farbe('#000000', '#ffffff', 0) === '#000000' && Q.farbe('#000000', '#ffffff', 1) === '#ffffff');
  });

  T.push(function bildrate(t) {
    /* Übergänge laufen je Zeit: nach 0,1 s ist das Bollwerk bei 30 und bei 120 Bildern gleich weit offen, das Schiff am Spiegel gleich weit gerutscht */
    const c = document.createElement('canvas').getContext('2d'), auf = function (hz) { return feld(3, function (D) { const e = D.spawnEnemy('bollwerk', 200, 200); e.block = true; e.t = 1; let z = 1; const E = SP.gfx.art.enemy.bollwerk; E(c, e, z, 0, 0); e.block = false; for (let i = 0; i < hz / 10; i++) { z += 1 / hz; E(c, e, z, 0, 0); } return e.op; }); };
    const quer = function (hz) { return feld(6, function (D, S, p) { sys.platte(200, V.H - V.bot - 4, 160, 0); const b = S.ter[S.ter.length - 1]; b.speed = 0; p.x = p.tx = 210; p.y = p.ty = V.H - V.bot; for (let i = 0; i < hz / 5; i++) { p.inv = 1; D.update(1 / hz); p.tx = p.x; p.ty = V.H - V.bot; } return p.x; }); };
    const a = [auf(30), auf(120)], q = [quer(30), quer(120)]; t.ok('T Übergänge hängen nicht an der Bildrate ' + a.concat(q).map(function (v) { return v.toFixed(2); }).join(), Math.abs(a[0] - a[1]) < 0.02 && a[0] > 0.3 && q[0] > 215 && Math.abs(q[0] - q[1]) < 10);
  });
})();
