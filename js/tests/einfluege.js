/* Selbsttest der Einflüge (?selftest=1): Plan (Zahl, Richtungen, Abwechslung), Bahnen in drei Bildformaten, freies Gelände, kein Auftauchen am
   Schiff, von hinten: Marke, kein Feuer im Aufstieg, kämpft vor dem Schiff, abschießbar nach vorn, Heckwaffe trifft früher. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, sys = G.sys, E = SP.EINFLUG, LV = SP.LEVELS, V = SP.gfx.view, W = V.W, R = SP.TERRAIN.renner, H0 = V.H;
    const leer = function (idx, st, terrain) {
      SP.resetSave(); SP.save.unlocked = LV.length; G.start(idx, st || 0); const D = G.dev(), S = D.S;
      S.queue.length = 0; S.qi = 0; S.terQ = terrain || []; S.terI = 0; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; S.L = Object.assign({}, S.L, { druck: null }); return D;
    };
    const lauf = function (D, sek, f) { for (let i = 0; i < sek * 60; i++) { D.S.p.inv = 1; if (f) f(D.S, i / 60); D.update(1 / 60); } };
    const typ = function (d) { return SP.ENEMIES[d.typ]; }, einfl = function (s) { return s.einfluege.map(SP.einflugAus); };

    /* ---------- Plan ---------- */
    const falsch = [];
    LV.forEach(function (L, m) { if (!SP.stagesOf(L).some(function (s) { return s.einfluege.length; })) return;   // Mission 7 bis 10 bekommen sie mit dem Umbau der Kampagne
      let n = 0, x = 0, seite = 0, hinten = 0, hintenVor = false;
      SP.stagesOf(L).forEach(function (s, i) {
        const l = einfl(s), wo = s.name, richtung = {}; let vor = '', a0 = 0, x0 = 0;
        s.waves.forEach(function (w) { a0 += w[2] * SP.ENEMY_MORE; if (w[1] === 'querlaeufer') richtung.links = richtung.rechts = 1; else richtung.oben = 1; });
        s.terrain.forEach(function (d) { if (d.kind === 'renner') { a0 += d.n; richtung.hinten = 1; hintenVor = true; } });
        l.forEach(function (d) {
          const B = E.bahn[d.bahn], k = d.bahn + d.ort; if (!B || !typ(d) || d.n < 1) { falsch.push(wo + ' unbekannt ' + k); return; }
          if (k === vor) falsch.push(wo + ' zweimal ' + k); vor = k; x0 += d.n;
          if (B.von === 'hinten') { richtung.hinten = 1; hinten++; } else if (B.von === 'oben') richtung.oben = 1; else { seite++; if (d.ort !== 'r') richtung.links = 1; if (d.ort !== 'l') richtung.rechts = 1; }
          if (d.hoch === undefined && !B.von && !(B.hoch > 0.06 && B.hoch < 0.6)) falsch.push(wo + ' Höhe ' + k);
        });
        if (m >= 2 && Object.keys(richtung).length < 3) falsch.push(wo + ' nur ' + Object.keys(richtung).join('+'));
        if (!l.length) falsch.push(wo + ' ohne Einflug'); n += a0; x += x0;
      });
      const mehr = x / n, soll = m < 8 ? [0.15, 0.25] : [0.07, 0.13]; if (mehr < soll[0] || mehr > soll[1]) falsch.push(L.name + ' ' + Math.round(100 * mehr) + ' % mehr');
      if (seite < 2 || (m ? !hinten && !hintenVor : hinten)) falsch.push(L.name + ' Seite ' + seite + ', hinten ' + hinten);
    });
    ok('Y Einflüge: jede Mission mit mehr Gegnern (15 bis 25 %, Mission 9 und 10 rund 10 %), mehrmals von der Seite, ab Mission 2 von hinten, ab Mission 3 drei Richtungen je Etappe, nie zweimal derselbe hintereinander' + (falsch.length ? ': ' + falsch.join(', ') : ''), !falsch.length);
    const m1 = einfl(SP.stagesOf(LV[0])[0]).filter(function (d) { return !E.bahn[d.bahn].von; });
    ok('Y Mission 1: die erste Gruppe von der Seite kommt ab der Mitte, ist klein und besteht aus Drohnen', m1.length > 1 && m1[0].t >= 30 && m1[0].n <= 4 && m1.every(function (d) { return d.typ === 'drone'; }));
    ok('Y Tempo der Gegner: Mission 1 rund 5 %, bis Mission 6 dann 8 bis 12 % mehr', SP.foe('flug', 1) === 1.05 && LV.every(function (l, i) { return !i || !SP.stagesOf(l).some(function (s) { return s.einfluege.length; }) || (SP.foe('flug', l.stufe) >= 1.08 && SP.foe('flug', l.stufe) <= 1.12); }));

    /* ---------- Bahnen: kein Sprung, auf dem Weg lange genug sichtbar, verlassen das Bild oder fliegen wie ihr Typ weiter ---------- */
    const bahn = [];
    [600, 860].forEach(function (h) {
      Object.keys(E.bahn).forEach(function (b) {
        if (E.bahn[b].von === 'hinten') return;
        (E.bahn[b].von === 'oben' ? [0.5] : ['l', 'b']).forEach(function (ort) {
          const D = leer(2, 0, [{ kind: 'einflug', t: 0, bahn: b, typ: 'drone', n: 6, ort: ort }]), da = new Map(); V.H = h; let sprung = 0, tief = 0, vor = 0;
          D.S.p.y = D.S.p.ty = h - 120; D.S.p.x = D.S.p.tx = 200;
          lauf(D, 12, function (s, q) {
            s.enemies.forEach(function (e) {
              const a = da.get(e); if (!a) { da.set(e, { t: q, x: e.x, y: e.y, sicht: 0 }); if (e.x > -5 && e.x < W + 5 && e.y > -5) sprung++; return; }
              if (Math.hypot(e.x - a.x, e.y - a.y) > 7) sprung++; if (e.x > 0 && e.x < W && e.y > 0) a.sicht += 1 / 60; a.x = e.x; a.y = e.y; if (e.def.ai === 'flug') { tief = Math.max(tief, e.y); a.min = Math.min(a.min || 999, e.y); if (e.y < 12 && a.sicht > 0.4) vor++; }
            });
          });
          const l = Array.from(da.values());
          if (l.length !== 6 || sprung || vor || (!E.bahn[b].von && tief > h * 0.62) || l.some(function (a) { return a.sicht < 1.6; }) || D.S.ter.length || D.S.enemies.some(function (e) { return e.def.ai === 'flug'; })) bahn.push(b + ' ' + ort + ' ' + h + ' n' + l.length + ' s' + sprung + ' o' + vor + ' t' + Math.round(tief) + ' ' + Math.min.apply(null, l.map(function (a) { return a.sicht; })).toFixed(1));
          G.stop(); V.H = H0;
        });
      });
    });
    ok('Y Bahnen: alle da, ohne Sprung, mindestens 1,6 s im Bild, bleiben oben und enden sauber, auch bei niedrigem und hohem Feld' + (bahn.length ? ': ' + bahn.join(', ') : ''), !bahn.length);
    /* Jede Bahn trifft höchstens das obere Feld; wer von schräg unten kommt, ist am Rand vorher angezeigt */
    const wz = []; [0, 2, 9].forEach(function (i) { G.start(i); wz.push(E.vor, sys.ansage(null, R.warn, 'voll')); G.stop(); });
    ok('Y Marken: am Rand und auf der Bahn von hinten mindestens 0,8 s vorher (' + wz.map(function (w) { return w.toFixed(2); }).join(', ') + ')', wz.every(function (w, i) { return w >= 0.8 && w <= 1.1; }));

    /* ---------- jede Etappe mit ihrem Gelände: nichts fliegt durch Wände, taucht am Schiff auf oder wartet lange ---------- */
    const zu = []; let n = 0;
    const proben = SP.EINSAETZE.map(function (e) { return { m: e.m, st: 0, s: SP.stagesOf(Object.assign({ einfluege: [] }, e.karte))[0], tempo: e.karte.tempo || 1 }; });   // Sondereinsätze (js/data/einsaetze.js)
    LV.reduce(function (l, L, m) { return l.concat(SP.stagesOf(L).map(function (s, st) { return { m: m, st: st, s: s }; })); }, []).concat(proben).forEach(function (q0) { const m = q0.m, st = q0.st, s = q0.s;
      [200, 60].forEach(function (px) {
        if (!s.einfluege.length) return; const ter = s.terrain.filter(function (d) { return d.kind !== 'biss'; }).concat(einfl(s)).sort(function (a, b) { return a.t - b.t; }), ende = ter.reduce(function (a, d) { return Math.max(a, d.t); }, 0) + 9, D = leer(m, st, ter), neu = new Set(), start = new Map(); let wand = 0, nah = 0; if (q0.tempo) D.S.L.tempo = q0.tempo;
        const wer = new Set();
        lauf(D, ende, function (S, q) {
          S.p.x = S.p.tx = px; S.p.y = S.p.ty = V.H - V.bot - 82; S.p.vx = S.p.vy = 0;
          S.ter.forEach(function (b) { if (b.kind === 'einflug' && !start.has(b)) { start.set(b, 1); n++; } if (b.kind === 'einflug' && (b.liste || b.i) && start.get(b) === 1) { start.set(b, 2); if (q - b.d.t > 4) zu.push(s.name + ' ' + b.d.bahn + ' wartet ' + (q - b.d.t).toFixed(1)); } });
          S.enemies.forEach(function (e) {
            if (e.type === 'meteor' || e.def.solid || e.def.rand) return;
            if (!neu.has(e)) { neu.add(e); if (Math.hypot(e.x - px, e.y - S.p.y) < 60 && e.y < V.H) nah++; }
            if ((e.def.ai === 'flug' || (e.def.ai === 'renner' && e.halten)) && e.x > 4 && e.x < W - 4 && e.y > 4) S.ter.forEach(function (b) { if ((b.kind === 'gang' || b.kind === 'plattform') && !wer.has(e) && sys.einflugProbe.belegt(e.x, e.y, 4, 0)) { wer.add(e); wand++; } });
          });
        });
        if (wand || nah) zu.push(s.name + ' Wand ' + wand + ', am Schiff ' + nah); if (D.S.ter.some(function (b) { return b.kind === 'einflug'; })) zu.push(s.name + ' offen');
        G.stop();
      });
    });
    ok('Y alle Etappen und Sondereinsätze geflogen (' + n + ' Einflüge): keiner durch eine Wand, keiner taucht am Schiff auf, keiner wartet länger als 4 s' + (zu.length ? ': ' + zu.slice(0, 8).join(', ') : ''), n > 60 && proben.filter(function (q) { return q.s.einfluege.length; }).length === 3 && !zu.length);

    /* ---------- von hinten ---------- */
    let D = leer(2, 0, [{ kind: 'einflug', t: 0, bahn: 'heck', typ: 'jaeger', n: 3, ort: 'treppe' }]), S = D.S, frueh = 0, feuer = 0, vorn = 0, kampf = 0, bahnen = 0; const gesehen = new Map();
    lauf(D, 9, function (s, q) {
      s.p.x = s.p.tx = 200; const spur = s.ter.filter(function (b) { return b.kind === 'spur'; }); bahnen = Math.max(bahnen, spur.length); spur.forEach(function (b) { if (!gesehen.has(b)) gesehen.set(b, q); });
      s.enemies.forEach(function (e) { if (!e.da) { e.da = 1; const b = spur.filter(function (z) { return z.x === e.x; })[0]; if (!b || q - gesehen.get(b) < 0.8) frueh++; } if (e.def.ai === 'renner') { e.war = 1; if (e.def.fire) feuer++; } if (e.def.ai === 'vorn') { vorn++; if (e.y > V.H * 0.45 || e.y > s.p.y - 100) frueh++; } });
      kampf = Math.max(kampf, s.eb.length);
    });
    ok('Y von hinten: Bahn vorher markiert, höchstens drei, feuert nicht im Aufstieg, setzt sich vor das Schiff und kämpft dort', gesehen.size === 3 && !frueh && !feuer && vorn > 300 && kampf > 0 && bahnen <= 3); G.stop();
    /* Vanguard, nur nach vorn: trifft ihn, sobald er vorn hält · Phantom mit Heckplatz: schon in der Bahn hinter dem Schiff */
    const heckTest = function (schiff, waffen) {
      SP.resetSave(); SP.save.unlocked = LV.length; if (schiff !== 'vanguard') { SP.newShip(schiff); } SP.save.ship = schiff; waffen.forEach(function (k, i) { SP.save.slots[i] = k; }); G.start(1, 0); const D = G.dev(), S = D.S; S.queue.length = 0; S.qi = 0; S.terQ = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; S.L = Object.assign({}, S.L, { druck: null });
      let e = null, r = null, geld = 0; sys.spur(200, 'drone', null, { halten: E.heck.halten, zahm: function (q) { e = q; } }); lauf(D, 8, function (s) { s.p.x = s.p.tx = 200; s.p.y = s.p.ty = V.H * 0.62; s.p.vx = s.p.vy = 0; if (e && e.dead && !r) r = { hinten: e.y > s.p.y, gone: e.gone }; geld = Math.max(geld, s.coins.length + s.credits); }); G.stop(); return Object.assign({ geld: geld }, r);
    };
    const vor = heckTest('vanguard', ['pistole:3']), mitHeck = heckTest('phantom', ['pistole:3', 'pistole:3', 'pistole:3', 'pistole:3']);
    ok('Y Verfolger fallen auch mit Waffen nach vorn und geben Münzen; mit Heckwaffe fallen sie schon hinter dem Schiff', vor.hinten === false && !vor.gone && vor.geld > 0 && mitHeck.hinten === true && mitHeck.geld > 0);
    SP.resetSave();
  });
  SP.selftests[SP.selftests.length - 1].fassung = 1;   // rechnet mit den zehn alten Missionen (js/main.js, selftest)

  /* Eigene Gegner je Mission (GEGNER.md 3.5), geprüft an der gültigen Kampagne: Ab Mission 6 tragen Drone, Fighter und Kamikaze die Mission nicht mehr, der Strafer fehlt, kein Typ stellt
     mehr als soviel, und höchstens ein Drittel der Gruppen kommt von der Seite. Ein Dangler hängt nie im Weg einer Mauer, Plattform oder eines Gangs. */
  const EIGEN = { nebel: 0.45, zitadelle: 0.35, guertel: 0.3, schlund: 0.35, spiegelbild: 0.35, echo: 0.42, herzwerk: 0.4 }, ALT = { nebel: 0.8, zitadelle: 0.35, spiegelbild: 0.4, echo: 0.42 };   // höchster Anteil eines Typs; ALT: Drone, Fighter und Kamikaze zusammen, sonst 0,3
  SP.selftests.push(function (t) {
    const falsch = [], alt = ['drone', 'jaeger', 'kamikaze'];
    Object.keys(EIGEN).forEach(function (id) {
      const L = SP.missionVon(SP.missionIdx(id)), n = {}; let g = 0, gruppen = 0, seite = 0; if (!L || L.id !== id) { falsch.push(id + ' fehlt'); return; }
      const dazu = function (typ, k) { if (!SP.ENEMIES[typ]) falsch.push(id + ' unbekannt ' + typ); if (typ === 'switchback') k *= 5; n[typ] = (n[typ] || 0) + k; g += k;   // ein Switchback sind fünf Glieder
        };
      if (L.echo) L.echo.forEach(function (s) { [s.basis].concat(s.neu.reduce(function (a, d) { return a.concat(d); }, [])).forEach(function (l) { l.forEach(function (w) { dazu(w[1], w[2] * SP.ENEMY_MORE); }); }); });
      else SP.stagesOf(L).forEach(function (s) {
        s.waves.forEach(function (w, i) {
          dazu(w[1], w[2] * SP.ENEMY_MORE); if (i && w[0] < s.waves[i - 1][0]) falsch.push(s.name + ' Reihenfolge bei ' + w[0]);
          if (w[1] === 'dangler' && s.terrain.some(function (d) { return ['mauer', 'plattform', 'gang'].indexOf(d.kind) >= 0 && d.t > w[0] - (d.kind === 'mauer' && d.stufe > 1 ? 11 : 4) && d.t < w[0] + 9; })) falsch.push(s.name + ' Dangler im Weg bei ' + w[0]);
        });
        s.einfluege.map(SP.einflugAus).forEach(function (d) { dazu(d.typ, d.n); gruppen++; if (!SP.EINFLUG.bahn[d.bahn].von) seite++; });
      });
      Object.keys(n).forEach(function (k) { if (n[k] / g > EIGEN[id]) falsch.push(id + ' ' + k + ' ' + Math.round(100 * n[k] / g) + ' %'); });
      const m = alt.reduce(function (a, k) { return a + (n[k] || 0); }, 0) / g; if (m > (ALT[id] || 0.3)) falsch.push(id + ' Drone, Fighter, Kamikaze ' + Math.round(100 * m) + ' %');
      if (n.querlaeufer) falsch.push(id + ' Strafer'); if (seite > gruppen / 3) falsch.push(id + ' ' + seite + ' von ' + gruppen + ' von der Seite');
    });
    t.ok('Y Eigene Gegner je Mission: kein Einheitsgegner, kein Strafer, Gruppen überwiegend von oben, Dangler mit freiem Faden' + (falsch.length ? ': ' + falsch.join(', ') : ''), !falsch.length);
  });
})();
