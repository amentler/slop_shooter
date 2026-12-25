/* Selbsttest des Zusammenstoßes (js/game/rammen.js, Werte SP.RAMM): Schaden je Klasse, Abprall, Schutzzeit, kein Durchfliegen, kein Festklemmen. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, V = SP.gfx.view, W = V.W, Q = SP.RAMM;
  function feld(idx, f) {
    const keep = SP.rng; let n = 7; SP.rng = function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
    SP.resetSave(); G.start(idx); const D = G.dev(), S = D.S; S.queue.length = 0; S.qi = 0; S.terQ = []; S.ter.length = 0; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; S.p.sDelay = 99; S.st.repair = 0;
    try { return f(D, S, S.p); } finally { G.stop(); SP.rng = keep; }
  }
  const setz = function (p, x, y) { p.x = p.tx = x; p.y = p.ty = y; p.vx = p.vy = 0; }, r1 = function (v) { return Math.round(v * 100) / 100; };
  const da = function (D, type, x, y) { const e = D.spawnEnemy(type, x, y); e.def = Object.assign({}, e.def, { ai: 'steht', fire: null }); e.arm = null; e.x = e.x0 = x; e.y = y; return e; };
  /* Eindringtiefe des Schiffs in den Gegner */
  const tief = function (e, p) { return Math.max.apply(null, (e.all || e.hits || [[0, 0, e.r]]).map(function (h) { return h[2] + 9 * SP.SIZE.ship - Math.hypot(p.x - e.x - h[0], p.y - e.y - h[1]); })); };
  const stoss = function (wer, schild, idx, vor) {
    return feld(idx || 0, function (D, S, p) {
      let e; if (wer === 'boss') { sys.spawnBoss(); e = S.boss; for (let i = 0; i < 200; i++) { p.inv = 1; S.eb.length = S.ebeams.length = 0; D.update(1 / 60); } } else { e = da(D, wer === 'waechter' ? 'panzer' : wer, 200, 300); if (wer === 'waechter') e.guard = true; }
      S.maxShield = 5000; p.shield = schild ? 5000 : 0; p.hull = S.st.hull; p.inv = p.hitT = p.touchT = p.flingT = 0; p.aus = 0; if (vor) vor(p, S); S.eb.length = S.ebeams.length = S.efronts.length = 0; S.coins.length = 0;
      if (wer === 'boss') { const h = (e.all || e.hits)[0]; setz(p, e.x + h[0], e.y + h[1] + h[2] * 0.6); } else setz(p, 200, 300 + e.r);
      const hp = e.hp; D.update(1 / 60); return { h: r1(1 - p.hull / S.st.hull), s: p.shield, tot: !!e.dead, hp: e.hp === hp, muenzen: S.credits + S.coins.reduce(function (n, m) { return n + m.v; }, 0), schutz: r1(p.inv), ramT: r1(p.ramT || 0) };
    });
  };
  (SP.selftests = SP.selftests || []).push(function rammen(t) {
    let R = 0; const ok = t.ok, J = JSON.stringify, soll = function (r, h, tot, schutz, ramT, s0) { return Math.abs(r.s - (s0 || 0) * R) < 1e-6 && Math.abs(r.h - h) < 0.011 && r.tot === tot && r.schutz === schutz && r.ramT === ramT && r.muenzen <= (tot ? SP.COINS.round : 0); };
    [0, SP.LEVELS.length - 1].forEach(function (idx) {
      const M = Q.mild[Math.min(Q.mild.length, SP.stufe(idx)) - 1]; R = Q.schild[Math.min(Q.schild.length, SP.stufe(idx)) - 1];
      const a = stoss('drone', true, idx), b = stoss('drone', false, idx), c = stoss('panzer', true, idx), d = stoss('panzer', false, idx), e = stoss('waechter', true, idx), f = stoss('boss', true, idx), g = stoss('panzer', true, idx, function (p) { p.aus = 1; });
      ok('Z Zusammenstoß in Mission ' + (idx + 1) + ': jeder leert auch den größten Schild (hier bleibt der Anteil ' + R + '); Hülle klein 0/25, mittel 15/25, Zwischengegner 30, Boss 40 %, mal ' + M + '; nur Kleine zerplatzen, für höchstens eine kleine Münze ' + J([a, b, c, d, e, f, g]),
        soll(a, 0, true, 0.8, 0, 5000) && soll(b, 0.25 * M, true, 0.8, 0) && soll(c, 0.15 * M, false, 2, 2, 5000) && c.hp && soll(d, 0.25 * M, false, 2, 2) && soll(e, 0.3 * M, false, 2, 2, 5000) && e.hp && soll(f, 0.4 * M, false, 2, 2, 5000) && soll(g, 0.25 * M, false, 2, 2, 5000));
    });
    ok('Z in Stufe 1 und 2 bleibt nach einem Zusammenstoß ein Teil des Schilds, ab Stufe 3 keiner ' + J(Q.schild), Q.schild[0] > 0 && Q.schild[0] <= 0.5 && Q.schild[1] > 0 && Q.schild[1] <= 0.5 && Q.schild[Q.schild.length - 1] === 0);
    const schuss = stoss('drone', true, 0, function (p) { p.inv = p.hitT = 0.35; }), schild = stoss('panzer', true, 0, function (p) { p.skill = 'schild'; p.skillT = 9; }), klein = stoss('drone', true, 0, function (p) { p.skill = 'schild'; p.skillT = 9; }),
      phase = stoss('panzer', true, 0, function (p) { p.skill = 'phase'; p.skillT = 9; }), inv = stoss('panzer', true, 0, function (p) { p.inv = 5; });
    ok('Z auch kurz nach einem Geschoss zählt er; Schutzimpuls, Phase und Unverwundbarkeit schützen ' + J([schuss, schild, klein, phase, inv]), schuss.s === 5000 * Q.schild[0] && [schild, phase, inv].every(function (r) { return r.s === 5000 && !r.h && !r.tot; }) && klein.s === 5000 && klein.tot);

    const schwarm = feld(9, function (D, S, p) { p.shield = S.maxShield; let n = 0, vor = p.hull + p.shield; setz(p, 200, 400); for (let i = 0; i < 14; i++) da(D, 'drone', 194 + i % 4 * 4, 396 + i % 3 * 4); for (let i = 0; i < 40; i++) { D.update(1 / 60); const v = p.hull + p.shield; if (v < vor - 1e-6) n++; vor = v; } return [n, p.hull === S.st.hull, S.enemies.length].join(); });
    ok('Z Schwarm: vierzehn auf einmal kosten nur den Schild ' + schwarm, schwarm === '1,true,0');

    /* Der Gegner bleibt am Schiff, der Finger drückt weiter hinein */
    const dauer = feld(0, function (D, S, p) {
      const e = da(D, 'panzer', 200, 300), z = []; let vor, tiefst = 0, sprung = 0, feuer = 0, weh = 0, px, py; S.weapons = SP.shipLoadout(S.st); setz(p, 200, 420); p.shield = S.maxShield; vor = p.hull + p.shield; px = p.x; py = p.y;
      for (let i = 0; i < 420 && !p.dead; i++) {
        e.hp = e.maxhp; { const l = Math.hypot(p.x - e.x, p.y - e.y) || 1; e.x += (p.x - e.x) / l; e.y += (p.y - e.y) / l; } if (!(p.flingT > 0)) { p.tx = e.x; p.ty = e.y; } S.pb.length = 0; const zu = p.ramT > 0.02; D.update(1 / 60); if (S.enemies.indexOf(e) < 0) return 'weg';
        if (zu && S.pb.length) feuer++; const v = p.hull + p.shield; if (v < vor - 1e-6) z.push(S.t); vor = v; if (zu && !z.length) weh++;
        tiefst = Math.max(tiefst, tief(e, p)); sprung = Math.max(sprung, Math.hypot(p.x - px, p.y - py)); px = p.x; py = p.y;
      }
      const abst = z.slice(1).map(function (q, i) { return q - z[i]; }); return { n: z.length, abst: r1(Math.min.apply(null, abst)), tief: r1(tiefst), sprung: r1(sprung), feuer: feuer, hoch: z.length ? 1 : 0 };
    });
    ok('Z Dauerberührung: ein Schaden je Zusammenstoß, dazwischen 2 s Schutz und kein Schuss, kein Eindringen über einen Schritt von 4 hinaus, keine Sprünge ' + J(dauer), dauer.n >= 2 && dauer.n <= 4 && dauer.abst >= 1.98 && dauer.tief < 4 && dauer.sprung < 20 && !dauer.feuer);

    /* Schneller Finger: das Schiff springt in einem Bild über den Gegner hinweg */
    const durch = ['drone', 'panzer', 'bollwerk'].map(function (type) { return feld(0, function (D, S, p) { const e = da(D, type, 200, 300); p.shield = S.maxShield; setz(p, 200, 350); D.update(1 / 60); const v0 = p.shield; p.y = p.ty = 245; D.update(1 / 60); return [v0 > 0 && p.shield <= v0 * Q.schild[0] + 1e-6, !!e.dead, e.dead || p.y > e.y].join(); }); });
    ok('Z schneller Finger: niemand springt zwischen zwei Bildern durch einen Gegner ' + durch.join(' '), durch.join(' ') === 'true,true,true true,false,true true,false,true');

    /* Zwischen Gegner und Ecke: das Schiff rutscht heraus, statt im Gegner zu stecken */
    const klemme = [[14, 1], [386, 1], [14, 0], [200, 1]].map(function (q) { return feld(0, function (D, S, p) {
      const B = V.H - V.bot, y = q[1] ? B : 50, e = da(D, 'panzer', q[0] < 200 ? 60 : q[0] > 200 ? 340 : 200, q[1] ? B - 45 : 95); setz(p, q[0], y); p.touchT = p.inv = 9; let fest = 0, lang = 0;
      for (let i = 0; i < 180; i++) { e.x += (q[0] - e.x) * 0.03; e.y += (y - e.y) * 0.03; e.x0 = e.x; D.update(1 / 60); fest = tief(e, p) > 2 ? fest + 1 : 0; lang = Math.max(lang, fest); } return lang; }); });
    ok('Z nie zwischen Gegner und Rand eingeklemmt (Bilder im Gegner: ' + klemme.join() + ')', klemme.every(function (n) { return n < 12; }));

    /* Zusammenstoß und Trefferwirkung (impact.js) verdoppeln sich nicht: ein Ton, ein Stoß, die längere Sperre, kein Waffenausfall */
    const einmal = function (wer, vor) {
      return feld(8, function (D, S, p) {
        const spiel = SP.audio.play, w0 = sys.werfen, r = { ton: 0, wurf: 0 }; SP.rng = function () { return 0; }; S.weapons = SP.loadout(['blase:1', 'kanone:1', 'gewehr:1'], S.st);
        let e; if (wer === 'boss') { sys.spawnBoss(); e = S.boss; for (let i = 0; i < 200; i++) { p.inv = 1; S.eb.length = S.ebeams.length = 0; D.update(1 / 60); } } else e = da(D, wer, 200, 300);
        S.eb.length = S.ebeams.length = S.efronts.length = S.pb.length = 0; p.shield = S.maxShield; p.hull = S.st.hull; p.inv = p.hitT = p.touchT = p.flingT = p.ramT = p.effT = p.stunT = 0; if (vor) sys.sperren(vor);
        if (wer === 'boss') { const h = (e.all || e.hits)[0]; setz(p, e.x + h[0], e.y + h[1] + h[2] * 0.6); } else setz(p, 200, 300 + e.r);
        SP.audio.play = function (n) { if (/^(shieldHit|hullHit|slam|waffeAus)$/.test(n)) r.ton++; }; sys.werfen = function (s) { r.wurf++; w0(s); };
        try { D.update(1 / 60); } finally { SP.audio.play = spiel; sys.werfen = w0; }
        r.stun = r1(p.stunT); r.aus = p.ausT; r.ramT = r1(p.ramT); r.weg = r1(Math.hypot(p.kvx, p.kvy) * p.kt); S.enemies.length = 0; S.boss = null; let n = 0; while (sys.stumm() && n < 600) { D.update(1 / 60); n++; } r.stumm = r1(n / 60); return r;
      });
    };
    const x1 = einmal('drone'), x2 = einmal('panzer'), x3 = einmal('boss'), x4 = einmal('panzer', 1), x5 = einmal('panzer', 3);
    ok('Z Zusammenstoß: ein Ton, ein Stoß, kein Waffenausfall, kleine Gegner betäuben nicht; mit einer Betäubung zugleich gilt die längere Sperre, nie die Summe ' + J([x1, x2, x3, x4, x5]),
      [x1, x2, x3, x4, x5].every(function (r) { return r.ton === 1 && !(r.aus > 0); }) && !(x1.stun > 0) && x1.wurf === 0 && x1.weg > 0 && x1.stumm === 0 && [x2, x4, x5].every(function (r) { return r.wurf === 1 && r.weg > 60 && r.weg <= Q.abprall.weg + 1; }) &&
      [x2, x3, x4].every(function (r) { return Math.abs(r.stumm - 2) < 0.06; }) && x4.stun > 0.9 && x5.stun > 2.9 && Math.abs(x5.stumm - 3) < 0.06);

    const weg = feld(0, function (D, S, p) { const e = da(D, 'bollwerk', 200, 300), g = da(D, 'geschuetz', 80, 300); g.host = null; setz(p, 182, 306); let far = 0; for (let i = 0; i < 120; i++) { D.update(1 / 60); if (i === 0) setz(p, 330, 700); far = Math.max(far, e.x - 200); } return [r1(far), r1(e.x - 200), e.hp === e.maxhp, g.x].join(); });
    ok('Z getroffener mittlerer Gegner weicht aus und kehrt auf seine Bahn zurück, unversehrt ' + weg, /^[2-6]\d(\.\d+)?,-?0(\.0\d)?,true,80$/.test(weg));

    /* Jeder Boss: 9 s stur hinein – zwischen zwei Schäden liegen 2 s, kein Durchfliegen */
    const bad = []; SP.LEVELS.forEach(function (l, i) { if (!l.boss) return; const r = feld(i, function (D, S, p) { sys.spawnBoss(); const e = S.boss; let vor = 0, z = [], im = 0, lang = 0; for (let k = 0; k < 900; k++) { p.hull = S.st.hull; p.shield = 0; if (k < 200) p.inv = 1; if (k === 200) p.inv = 0; S.eb.length = S.ebeams.length = S.efronts.length = 0; S.ter.length = 0; S.enemies = [e]; e.hp = e.maxhp * 0.9; p.tx = e.x; p.ty = Math.max(60, e.y); vor = p.hull; D.update(1 / 60); if (p.hull < vor - 1e-6) z.push(S.t); im = tief(e, p) > 6 ? im + 1 : 0; lang = Math.max(lang, im); } return [z.length, Math.min.apply(null, z.slice(1).map(function (q, n) { return q - z[n]; })), lang]; }); if (r[0] < 1 || r[1] < 1.98 || r[2] > 15) bad.push(l.boss + ':' + r); });
    ok('Z jeder Boss: zwischen zwei Zusammenstößen 2 s Schutz, niemand fliegt hindurch ' + bad.join(' '), !bad.length);

    SP.resetSave();
  });

  /* Faire Vorwarnung: wer von der Seite oder von unten kommt, wird mindestens 0,8 s vorher gezeigt; von oben rammt niemand sofort */
  (SP.selftests = SP.selftests || []).push(function vorwarnung(t) {
    const ok = t.ok, oben = ['drone', 'kamikaze', 'panzer', 'stachel'].map(function (type) { return feld(0, function (D, S, p) {
      const e = D.spawnEnemy(type, 200); let seit = -1; for (let i = 0; i < 400; i++) { setz(p, e.x, 50); if (e.y > -e.r && seit < 0) seit = S.t; D.update(1 / 60); if (p.touchT > 0) return r1(S.t - seit); if (e.dead) break; } return 9; }); });
    ok('Z von oben rammt niemand, der noch keine 0,6 s im Bild ist, auch am oberen Rand: ' + oben.join(), oben.every(function (s) { return s >= 0.57; }) && oben.some(function (s) { return s < 9; }));
    const brut = feld(0, function (D, S, p) { setz(p, 200, 400); sys.spawnBrood('scherbe', 200, 395); let n = 0; for (let i = 0; i < 30; i++) { D.update(1 / 60); if (p.touchT > 0) n++; } return n; }); ok('Z Nachwuchs rammt nicht im Augenblick seines Entstehens', brut === 0);
    const seite = ['querlaeufer', 'hetzer'].map(function (type) { return [0.1, 0.9].map(function (fx) { return feld(0, function (D, S) {
      S.queue.push({ t: S.t + 2, type: type, x: fx * W }); let an = -1, o = null; for (let i = 0; i < 200; i++) { const l = SP.gfx.kommende(S); if (l.length && an < 0) { an = S.t; o = l[0]; SP.gfx.render(); } D.update(1 / 60); const e = S.enemies.filter(function (e) { return e.type === type; })[0]; if (e) return an < 0 ? 0 : S.t - an >= 0.79 && Math.abs(e.y - o.y) < 40 && Math.abs(e.x - o.x) < 40 ? 1 : 0; } return -1; }); }).join(''); }).join();
    ok('Z Querläufer und Hetzer zeigen sich 0,8 s vorher mit einem Pfeil an ihrer Stelle ' + seite, seite === '11,11');
    const E = SP.EINFLUG; let vor = 9; [0, 4, 9].forEach(function (i) { feld(i, function (D, S) { Object.keys(E.bahn).forEach(function (k) { if (E.bahn[k].von === 'oben' || k === 'heck') return; S.ter.length = 0; G.TER.einflug.start({ bahn: k, typ: 'drone', n: 1 }); vor = Math.min(vor, S.ter[0].warn); }); S.ter.length = 0; vor = Math.min(vor, sys.ansage(null, SP.TERRAIN.renner.warn, 'voll')); }); });
    ok('Z auch Gruppen von der Seite und Bahnen von hinten warnen in jeder Mission mindestens 0,8 s: ' + r1(vor), vor >= 0.8);
    SP.resetSave();
  });

  /* Dicht stehende Gegner schieben das Schiff nicht einander zu: viele zufällige Gruppen aus drei wachen Riesen, der Finger zeigt irgendwohin */
  (SP.selftests = SP.selftests || []).push(function gedraenge(t) {
    let n = 7; const z = function (a, b) { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return a + (b - a) * n / 4294967296; };
    SP.resetSave(); G.sonder = SP.SCHLEICH; G.start(SP.SCHLEICH.idx); const D = G.dev(), S = D.S, p = S.p; D.update(1 / 60); S.schl.i = 1e9; let schlimm = 0, wo = '', lang = 0;
    for (let k = 0; k < 60; k++) {
      S.enemies.length = 0; const m = [0, 1, 2].map(function () { return [z(130, 270), z(230, 300), z(-40, 40)]; }), es = m.map(function (q) { return sys.kolossRein('schlaefer', q[0], q[1], 0, 0); }), fx = z(20, 380), fy = z(100, 500); let am = 0, max = 0;
      setz(p, z(130, 270), z(230, 340)); p.vx = p.vy = 0; p.ramT = 0;
      for (let i = 0; i < 90; i++) { es.forEach(function (e, j) { e.wach = true; e.reiz = 1; e.x = m[j][0] + m[j][2] * i / 60; e.y = m[j][1]; }); S.enemies = es.slice(); S.eb.length = S.ebeams.length = 0; p.touchT = p.inv = 2; p.hull = S.st.hull; p.tx = fx; p.ty = fy; D.update(1 / 60); am = es.some(function (e) { return tief(e, p) > 4; }) ? am + 1 : 0; max = Math.max(max, am); }
      if (max >= 8) lang++; if (max > schlimm) { schlimm = max; wo = k; }
    }
    G.stop(); t.ok('Z zwischen dicht stehenden Riesen kommt das Schiff gleich heraus (längstens ' + schlimm + ' Bilder in Gruppe ' + wo + ', zu lang: ' + lang + ' von 60)', schlimm < 8);
    SP.resetSave();
  });
})();
