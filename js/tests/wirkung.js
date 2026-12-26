/* Selbsttest der Angriffe mit eigener Wirkung (js/game/wirkung.js) und des Moments nach einem harten Treffer (js/game/moment.js, A.schock in js/audio.js). */
(function () {
  'use strict';
  const SP = window.SP;
  function feld(idx, fn, waffen) {
    const G = SP.game, keep = SP.rng; let n = 77;
    SP.rng = function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
    G.start(idx); const D = G.dev(), S = D.S; S.queue.length = 0; S.qi = 0; S.terQ = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; if (!waffen) S.weapons = [];
    SP.fx.mute(true); try { return fn(D, S, S.p, G.sys, G); } finally { SP.fx.mute(false); G.stop(); SP.rng = keep; }   // ohne Partikel: spart Zeit
  }
  const lauf = function (D, sek, tun) { for (let i = 0; i < Math.round(sek * 60); i++) { if (tun) tun(i); D.update(1 / 60); } };
  /* Treffer mit wenig Schaden: Es zählt nur die Wirkung */
  const treffer = function (sys, p, id, dmg) { p.inv = p.hitT = 0; sys.hurt(dmg || 1, { vx: 0, vy: 200, hit: { wk: id } }, 0, 1); };
  const frei = function (p) { p.wk = null; p.wkT = p.wkRuhe = p.effT = p.stunT = p.inv = p.hitT = p.kvx = p.kvy = p.softT = p.sDelay = p.ausRuhe = 0; };

  (SP.selftests = SP.selftests || []).push(function wirkung(t) {
    SP.resetSave(); const Q = SP.WIRKUNG, M = SP.MOMENT, V = SP.gfx.view, s = SP.save, offen = SP.missionIdx('zitadelle');   // offen: eine Mission mit freiem Feld

    /* ---------- Tabelle ---------- */
    const wahl = Object.keys(Q.angriffe), schlecht = wahl.filter(function (k) { const z = Q.angriffe[k]; return !Q.arten[z.art] || !(z.sek > 0) || z.art === 'stun' && z.sek > SP.IMPACT.stunMax || z.sek > 4; });
    const namen = {}; SP.LEVELS.forEach(function (l) { SP.stagesOf(l).forEach(function (q) { if (q.guard && q.guard.type !== 'nyx') namen[q.guard.name] = 1; }); });
    const ohne = Object.keys(namen).filter(function (n) { return !Q.angriffe[Q.waechter[n]]; });
    t.ok('WK Tabelle: jede Wirkung hat Art und Dauer, keine Betäubung über der Grenze, jeder Zwischengegner hat eine' + (schlecht.concat(ohne).length ? ': ' + schlecht.concat(ohne).join(', ') : ''), !schlecht.length && !ohne.length && Object.keys(namen).length >= 7);

    /* ---------- Jede Art ---------- */
    const r = feld(offen, function (D, S, p, sys) {
      const o = {}, tempo = function () { p.x = p.tx = 60; p.y = p.ty = 400; p.vx = p.vy = 0; p.keyMode = false; let v = 0; for (let i = 0; i < 20; i++) { p.tx = 380; D.update(1 / 60); v = Math.max(v, p.vx); } return v; };
      o.v0 = tempo(); frei(p); treffer(sys, p, 'hydraAtem'); o.langsam = sys.wirkt('slow'); lauf(D, 0.1); o.v1 = tempo(); const an = sys.ansage(null, 1.4, 'voll'); o.lenkt = !(p.stunT > 0); lauf(D, 2); o.v2 = tempo(); o.an = an / sys.ansage(null, 1.4, 'voll'); o.nach = !sys.wirkt('slow') && p.wk === null;
      frei(p); treffer(sys, p, 'goliathKanone'); o.stun = p.stunT > 0.3 && sys.stumm() && p.inv > p.stunT; lauf(D, 0.5); o.stunAus = !(p.stunT > 0) && !sys.stumm();
      frei(p); p.shield = S.maxShield; treffer(sys, p, 'erebosNova'); const s0 = p.shield; o.kurz = s0 < S.maxShield * (1 - Q.arten.short.verlust) + 0.01; lauf(D, 3.5, function () { p.inv = 1; }); o.kurzHaelt = p.shield === s0; lauf(D, 3, function () { p.inv = 1; }); o.kurzAus = p.shield > s0;
      frei(p); p.x = p.tx = 200; p.y = p.ty = 500; treffer(sys, p, 'arachneSchuss'); lauf(D, 0.6); o.zug = 500 - p.y;
      frei(p); S.boss = { x: 200, y: 380, dead: false, def: { name: 'x' } }; p.x = p.tx = 200; p.y = p.ty = 500; treffer(sys, p, 'arachneSchuss'); for (let i = 0; i < 40; i++) sys.impactStep(1 / 60); o.nah = p.y - 380; S.boss = null;
      return o;
    });
    const eng = [0.4, 0.6, 0.8, 1, 1.2, 1.4].filter(function (T) { return Q.arten.slow.tempo * SP.ZIEHEN * (Q.ansage * T - 0.25) < 1.4 * (T - 0.25); });   // 1,4-faches Tempo und 0,25 s Reaktion verlangt der Selbsttest der Ansagen (js/tests/ansage.js) von jedem Angriff
    t.ok('WK verlangsamt entkommt das Schiff jeder neuen Ansage mindestens so gut, wie es der Selbsttest der Ansagen verlangt' + (eng.length ? ': zu knapp bei ' + eng.join(', ') : ''), !eng.length);
    t.ok('WK verlangsamt: rund 60 % des Tempos, Steuerung bleibt, neue Ansagen dauern länger, danach alles wie vorher (' + (r.v1 / r.v0).toFixed(2) + ')', r.langsam && r.lenkt && Math.abs(r.v1 / r.v0 - Q.arten.slow.tempo) < 0.03 && Math.abs(r.v2 / r.v0 - 1) < 0.02 && Math.abs(r.an - Q.ansage) < 0.01 && r.nach);
    t.ok('WK betäubt: Steuerung und Waffen aus, bis dahin unverwundbar, danach sofort wieder frei', r.stun && r.stunAus);
    t.ok('WK Schild kurzgeschlossen: ein Teil verpufft, lädt nicht nach, danach wieder', r.kurz && r.kurzHaelt && r.kurzAus);
    t.ok('WK Haken: reißt das Schiff zum Angreifer, aber nie in ihn hinein (' + r.zug.toFixed(0) + ', Abstand ' + r.nah.toFixed(0) + ')', r.zug > 50 && r.zug < 110 && r.nah > Q.arten.hook.abstand * 0.75);
    const j = feld(offen, function (D, S, p, sys, G) {
      const o = {}; D.spawnEnemy('panzer', 200, 120); S.enemies[0].hp = S.enemies[0].maxhp = 1e7; lauf(D, 0.6, function () { p.inv = 1; p.heat = 0; S.eb.length = 0; }); o.vorher = S.pb.length;
      treffer(sys, p, 'leviathanStrahl'); o.alle = S.weapons.length > 0 && S.weapons.every(function (w) { return sys.ausgefallen(w); }); o.stumm = sys.stumm(); S.pb.length = 0; let n = 0; lauf(D, 1.6, function () { p.inv = 1; S.eb.length = 0; n = Math.max(n, S.pb.length); }); o.still = n;
      sys.hud(); const b = document.querySelectorAll('#hud-weapons .wb'); o.knopf = b.length > 0 && Array.prototype.every.call(b, function (x) { return x.classList.contains('aus') && +x.style.getPropertyValue('--aus') < 0.5; });
      let m = 0; lauf(D, 1.5, function () { p.inv = 1; p.heat = 0; S.eb.length = 0; m = Math.max(m, S.pb.length); }); o.wieder = m; sys.hud(); o.knopfAus = !document.querySelector('#hud-weapons .wb.aus'); return o;
    }, true);
    t.ok('WK Waffen aus: alle schweigen, die Fähigkeit bleibt, jeder Knopf zeigt die ablaufende Sperre, danach feuern sie wieder', j.vorher > 0 && j.alle && !j.stumm && j.still === 0 && j.knopf && j.wieder > 0 && j.knopfAus);

    /* ---------- Schutzzeit, kein Stapeln, Schutz ---------- */
    const u = feld(offen, function (D, S, p, sys) {
      const o = { doppelt: 0, zeit: 0, folge: 1e9 }; S.maxShield = p.shield = 1e6; let letzte = -99, alt = null, tt = 0;
      for (let i = 0; i < 40 * 60; i++) {   // vierzig Sekunden Dauerbeschuss mit allen Angriffen reihum, dazu schwere Treffer
        if (i % 6 === 0) { p.inv = p.hitT = 0; sys.hurt(1e5, { vx: 0, vy: 200, hit: { wk: wahl[(i / 6) % wahl.length] } }, 0, 1); p.shield = 1e6; }
        if (p.wk && p.wk !== 'stun' && p.stunT > 0) o.doppelt++; if (p.wk && !alt) { o.folge = Math.min(o.folge, tt - letzte); } if (!p.wk && alt) letzte = tt; alt = p.wk; if (p.wk) o.zeit += 1 / 60; tt += 1 / 60; D.update(1 / 60); p.x = p.tx = 200; p.y = p.ty = 500;
      }
      frei(p); p.skill = 'schild'; p.skillT = 1; treffer(sys, p, 'hydraAtem'); o.schutz = !p.wk; p.skill = null; treffer(sys, p, 'hydraAtem'); const an = p.wk === 'slow'; p.skill = 'schild'; p.skillT = 1; D.update(1 / 60); o.bricht = an && !p.wk; p.skill = null; p.skillT = 0;
      frei(p); p.reflectT = 5; S.eb.length = 0; const n = S.pb.length; sys.eShot(p.x, p.y - 60, Math.PI / 2, 200, { hit: { wk: 'mine' } }); lauf(D, 0.6); o.reflex = !p.wk && !(p.stunT > 0); return o;
    });
    t.ok('WK Dauerbeschuss: nie zwei Wirkungen zugleich, mindestens ' + Q.schutz + ' s Schutz dazwischen (' + u.folge.toFixed(1) + '), höchstens die halbe Zeit gestört (' + u.zeit.toFixed(0) + ' von 40 s)', !u.doppelt && u.folge >= Q.schutz - 0.05 && u.zeit < 20);
    t.ok('WK Schutzimpuls verhindert und beendet sie, Reflexion wirft das Geschoss zurück', u.schutz && u.bricht && u.reflex);

    /* ---------- Zusammen mit dem Totalausfall (js/game/strom.js) ---------- */
    const e = feld(offen, function (D, S, p, sys, G) {
      const o = {}, A = SP.AUSFALL, ruhe = function () { p.inv = p.hitT = 0; }; S.weapons = SP.loadout(['blase_kanone:1'], S.st, null, null, S.shipId, true); S.L = Object.assign({}, S.L, { druck: null }); S.st = Object.assign({}, S.st, { hull: 1e6 }); p.hull = 1e6;
      const ziel = D.spawnEnemy('panzer', 60, 120) || S.enemies[0]; ziel.def = Object.assign(Object.create(ziel.def), { ai: '', speed: 0, fire: null }); ziel.hp = ziel.maxhp = 1e9;
      const zieht = function (n) { S.weapons.forEach(function (w) { w.draw = n; }); }; lauf(D, 0.3);
      treffer(sys, p, 'hydraAtem'); const an = p.wk === 'slow'; zieht(300); p.energy = 1; D.update(1 / 60); o.beendet = an && p.aus > 0 && !p.wk && !sys.wirkt('slow'); zieht(1);
      let griff = 0, starr = 0, max = 0, wort = 0; lauf(D, A.dauer + 0.7, function (i) { if (p.aus > 0) { ruhe(); sys.hurt(5, { vx: 0, vy: 200, hit: { wk: wahl[i % wahl.length] } }, 0, 1); sys.hud(); if (!document.getElementById('hud-ausfall').hidden && p.wk) wort++; } if (p.wk) griff++; starr = p.stunT > 0 || p.aus > 0 ? starr + 1 / 60 : 0; max = Math.max(max, starr); });
      o.keine = griff === 0 && wort === 0; o.lang = max; o.frei = !(p.aus > 0) && !(p.stunT > 0) && p.inv > 0 && p.energy > 0;
      /* Betäubung mit fast leerem Speicher: nicht nahtlos in den Ausfall */
      lauf(D, 9, function () { p.inv = 1; p.energy = S.st.energyCap; }); frei(p); p.aus = p.anlauf = p.starr = 0; treffer(sys, p, 'mine'); o.betaeubt = p.stunT > 0; zieht(300); p.energy = 1; let da = 0, los = -1, war = -1; for (let i = 0; i < 180 && los < 0; i++) { D.update(1 / 60); if (!(p.stunT > 0) && war < 0) war = i; if (p.aus > 0) los = i; } o.pause = war >= 0 && los >= 0 ? (los - war) / 60 : -1; void da;
      /* Waffen aus: ziehen nichts */
      lauf(D, 3.5, function () { zieht(1); p.inv = 1; }); lauf(D, 7, function () { p.inv = 1; p.energy = S.st.energyCap; }); frei(p); p.anlauf = p.starr = 0; treffer(sys, p, 'leviathanStrahl'); zieht(300); p.energy = 5; let aus = 0; lauf(D, 1.5, function () { if (p.aus > 0) aus++; }); o.jam = aus === 0; return o;
    });
    t.ok('WK Totalausfall beendet eine laufende Wirkung; in ihm und im Schutz danach greift keine, er wird durch Treffer nicht länger (' + e.lang.toFixed(2) + ' s), danach ist das Schiff frei', e.beendet && e.keine && Math.abs(e.lang - SP.AUSFALL.dauer) < 0.06 && e.frei);
    t.ok('WK nach einer Betäubung beginnt der Ausfall frühestens nach ' + Q.starr + ' s (' + e.pause.toFixed(2) + '), und schweigende Waffen lösen keinen aus', e.betaeubt && e.pause >= Q.starr - 0.05 && e.jam);

    /* ---------- Die Angriffe tragen sie ---------- */
    const soll = { goliath: ['goliathKanone', 0.5], hydra: ['hydraAtem', 0.6], leviathan: ['leviathanStrahl', 0.5], arachne: ['arachneSchuss', 0.99], matriarchin: ['matriarchinSchwarm', 0.4], erebos: ['erebosLanze', 0.99], narziss: ['narzissStrahl', 0.2], janus: ['frost', 0.5], fenris: ['fenrisBiss', 0.99], kronos: ['kronosZeiger', 0.99] }, fehlt = [], kurz = [];
    SP.LEVELS.map(function (l, i) { return [l, i]; }).concat([[{ boss: 'fenris' }, SP.missionIdx('treibjagd')]]).forEach(function (z) {
      const l = z[0], i = z[1], q = l.kette ? ['fenrisKette', 0.5] : soll[l.boss]; if (!q) return; const id = q[0], koerper = id === 'fenrisBiss' || id === 'fenrisKette';   // trifft ohne Geschoss oder Strahl
      const da = feld(i, function (D, S, p, sys) {
        sys.spawnBoss(); const e = S.boss; let vor = 0, seit = null; const alt = sys.hurt; let biss = false; if (koerper) sys.hurt = function (d, src) { if (src && src.hit && src.hit.wk === id) biss = true; };
        try { for (let k = 0; k < 45 * 60; k++) {
          e.hp = Math.min(e.hp, e.maxhp * q[1]); if (e.hp < e.maxhp * (q[1] - 0.02)) e.hp = e.maxhp * q[1]; p.inv = id === 'fenrisKette' ? 0 : 1; p.touchT = 0; if (koerper) p.y = p.ty = V.H - V.bot; D.update(1 / 60);
          const b = S.ebeams.concat(S.efronts).filter(function (b) { return b.hit && b.hit.wk === id && b.fire !== 0; })[0]; if (b) return { an: b.warn };
          if (S.eb.some(function (b) { return b.hit && b.hit.wk === id; }) || biss) return { an: 9 };
        } } finally { sys.hurt = alt; } return null;
      });
      if (!da) fehlt.push(l.boss); else if (da.an < 0.35) kurz.push(l.boss + ' ' + da.an.toFixed(2));
    });
    t.ok('WK jeder Boss setzt seinen Angriff mit Wirkung ein, Strahlen mit Ansage' + (fehlt.length ? ', fehlt: ' + fehlt.join(', ') : '') + (kurz.length ? ', zu kurz: ' + kurz.join(', ') : ''), !fehlt.length && !kurz.length);
    const w = feld(1, function (D, S, p, sys) {
      const o = {}, L = S.L.guard ? S.L : null; const e = sys.arm(Object.assign(D.spawnEnemy('panzer', 200, 100) || S.enemies[S.enemies.length - 1], { guard: true }), 'blase_streu:2'); e.def = Object.assign({}, e.def, { name: 'Fog Warden', fire: null }); e.hp = e.maxhp = 1e6; S.guard = e; let mit = 0, ohne = 0, zeichen = true, vorK = 0;
      for (let k = 0; k < 14 * 60; k++) { p.inv = 1; e.x = 200; e.y = 100; S.eb.length = 0; D.update(1 / 60); const m = e.arm; if (m.k > 0 && !vorK) o.laedt = m.hit && m.hit.wk; vorK = m.k; const q = S.eb.filter(function (b) { return b.arm; })[0]; if (q) { const wk = q.hit && q.hit.wk; if (wk) mit++; else ohne++; if ((wk || null) !== (o.laedt || null)) zeichen = false; } }
      o.mit = mit; o.ohne = ohne; o.zeichen = zeichen; return o;
    });
    t.ok('WK Zwischengegner laden die Wirkung bei jeder zweiten Salve, die Mündung zeigt es vorher (' + w.mit + ' mit, ' + w.ohne + ' ohne)', w.mit > 1 && Math.abs(w.mit - w.ohne) <= 1 && w.zeichen);

    /* ---------- Bericht ---------- */
    const be = feld(offen, function (D, S, p, sys) { const k = {}; S.ber = { durch: 'Leviathan', m: { a: { wk: k } } }; sys.wirken('leviathanStrahl', 0, 1); sys.wirken('leviathanStrahl', 0, 1); S.ber = null; return Object.keys(k).length === 1 && Object.keys(k)[0] === 'Leviathan|jam' && Object.values(k)[0][0] === 1 && Math.abs(Object.values(k)[0][1] - 1.8) < 0.01; });
    t.ok('WK Flugbericht zählt Wirkung und Urheber', be === true);

    /* ---------- Moment: Wackeln, Zeitlupe, Ton ---------- */
    const FX = SP.fx, uhr = function (sek) { let g = 0; for (let i = 0; i < Math.round(sek * 60); i++) g += FX.frameDt(1 / 60); return g; };   // Spielzeit in sek Sekunden echter Zeit
    s.shake = true; const ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const m = feld(3, function (D, S, p, sys, G) {
      const o = {}; uhr(0.1); sys.moment(0.01); o.winzig = sys.momentStand().weit === 0; sys.moment(0.05); o.leicht = sys.momentStand(); sys.moment(0.05); o.auf = sys.momentStand().weit; uhr(0.6); o.weg = sys.momentStand().weit;
      sys.moment(0.15); o.hart = sys.momentStand(); uhr(0.8); sys.moment(0.25); o.gross = sys.momentStand(); o.spiel = uhr(M.lupe.dauer); o.danach = uhr(1); sys.moment(0.3); o.zweite = sys.momentStand().rest; uhr(27); sys.moment(0.3); o.knapp = sys.momentStand().rest; uhr(2); sys.moment(0.3); o.dritte = sys.momentStand().rest;
      S.over = 'win'; S.overT = 9; D.update(1 / 60); o.ende = sys.momentStand().rest; S.over = null;
      S.boss = { x: 0, y: 0, dead: true }; let n = 0; for (let i = 0; i < 5; i++) { uhr(31); sys.moment(0.3); if (sys.momentStand().rest > 0) n++; } o.jeBoss = n; S.boss = null;
      uhr(31); s.shake = false; sys.moment(0.3); o.aus = sys.momentStand().rest === 0 && sys.beben()[0] === 0 && sys.beben()[1] === 0; s.shake = true;
      uhr(31); G.pilot(1); sys.moment(0.3); o.pilot = sys.momentStand().rest; G.pilot(0);
      uhr(31); sys.moment(0.3); uhr(0.2); FX.zeitlupe(); o.bosstod = sys.momentStand().rest; FX.clear(); return o;
    });
    t.ok('WK Wackeln: Streifschüsse nicht, mittlere Treffer leicht, harte deutlich stärker, ohne Aufschaukeln und nach 0,6 s vorbei', m.winzig && m.leicht.weit >= 2.5 && m.leicht.weit < 6 && m.auf <= m.leicht.weit + 1e-9 && m.weg < 0.15 && m.hart.weit >= 7 && m.hart.rest === 0);
    t.ok('WK Zeitlupe: ' + M.lupe.dauer + ' s, kostet rund ' + (M.lupe.dauer - m.spiel).toFixed(2) + ' s Spielzeit, danach volles Tempo, erst nach ' + M.gross.alle + ' s wieder, höchstens ' + M.gross.jeBoss + '-mal je Boss', ruhig || (m.gross.rest > 0 && m.spiel > 0.5 * M.lupe.dauer && m.spiel < 0.8 * M.lupe.dauer && Math.abs(m.danach - 1) < 0.001 && m.zweite === 0 && m.knapp === 0 && m.dritte > 0 && m.jeBoss === M.gross.jeBoss));
    t.ok('WK Zeitlupe endet am Etappenende und beim Bosstod, nie mit Pilot, nicht ohne Wackeln', m.ende === 0 && m.bosstod === 0 && m.pilot === 0 && m.aus);
    const m1 = feld(0, function (D, S, p, sys) { sys.moment(0.3); const a = sys.momentStand().rest; sys.moment(0.1, 'goliathKanone'); return [a, sys.momentStand().rest]; });
    t.ok('WK Mission 1: Zeitlupe nur beim schweren Bossangriff', m1[0] === 0 && (ruhig || m1[1] > 0));
    /* Finger in echter Zeit: In der Zeitlupe kommt das Schiff in derselben echten Zeit so weit wie sonst */
    const f = [1, 0.5].map(function (k) { return feld(3, function (D, S, p, sys) { p.x = p.tx = 60; p.keyMode = false; for (let i = 0; i < 24; i++) { p.tx += 4 * SP.FINGER; sys.zeitK = k; D.update(k / 60); } /* Daumen zieht 240 je Sekunde */ sys.zeitK = 1; return p.x - 60; }); });
    t.ok('WK in der Zeitlupe folgt das Schiff dem Finger in echter Zeit', Math.abs(f[0] - f[1]) < 0.5);

    const A = SP.audio, st = {};
    const pr = A.probe(function () { A.schock(false); st.kurz = A.schockStand(); A.klar(); st.klar = A.schockStand(); A.schock(true); st.voll = A.schockStand(); A.pause(true); st.pause = A.schockStand(); A.pause(false); A.schock(true); A.music('none'); st.tod = A.schockStand(); A.schock(true); A.begin(0); st.neu = A.schockStand(); });
    const aus = function (x) { return x && !x.dumpf && !x.piep; };
    const ae = feld(3, function (D, S, p, sys) { const o = {}; A.probe(function () { sys.moment(0.3); o.vor = A.schockStand(); o.lupe = sys.momentStand().rest; p.aus = 2; sys.wirkAusfall(2.8); o.nach = A.schockStand(); o.rest = sys.momentStand().rest; uhr(31); sys.moment(0.3); o.imAusfall = A.schockStand(); o.rest2 = sys.momentStand().rest; }); return o; });
    t.ok('WK der Totalausfall beendet Stille, Pfeifen und Zeitlupe, sein eigener Ton bleibt klar; in ihm kommt kein großer Moment', !ae.vor || (ae.rest === 0 && ae.rest2 === 0 && aus(ae.nach) && !ae.imAusfall.piep && (ruhig || ae.lupe > 0)));
    t.ok('WK Ton: ein harter Treffer macht kurz dumpf ohne Pfeifen, nur der große Moment pfeift; Pause, Tod und Neustart beenden beides', !pr || (st.kurz.dumpf && !st.kurz.piep && aus(st.klar) && st.voll.dumpf && st.voll.piep && aus(st.pause) && aus(st.tod) && aus(st.neu) && pr.klaenge.indexOf('bumm') >= 0));
    A.music('menu'); SP.resetSave();
  });
})();
