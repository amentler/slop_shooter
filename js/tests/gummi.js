/* Selbsttest des Gummigeschosses (js/game/gummi.js, SP.GUMMI): Abprallen an Rand, Gelände und Gegner, Schadensabfall, Lebensende, Elektro,
   Strahlen, Fronten, alle Fusionen, alte Kennungen, Dauerpendeln am Boss. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, near = t.near, G = SP.game, M = SP.MODULES, Q = SP.GUMMI, V = SP.gfx.view, W = V.W, fo = SP.fusionOf, bw = function (id, l) { return SP.buildWeapon(id + ':' + (l || 1)); };
    const fly = function (id, f, l) {
      SP.save.ship = 'vanguard'; G.setTestMods([].concat(id)); G.testLvl(l || 1); G.start('test'); const D = G.dev(); D.S.enemies.length = 0; D.S.spT = 1e9; D.S.ter = []; D.S.weapons.forEach(function (w) { w.crit = 0; });
      try { return f(D, D.S, G.sys, D.S.weapons[0]); } finally { G.stop(); G.setTestMods([]); G.testLvl(1); }
    };
    const foe = function (S, sys, x, y, typ) { const e = sys.spawnEnemy(typ || 'panzer', x, y); e.hp = e.maxhp = 1e6; e.def = Object.assign({}, e.def, { speed: 0, ai: '', fire: null }); e.arm = null; return e; };
    const lost = function (e) { return e.maxhp - e.hp; };
    /* ein Schuss der Waffe w ab (x, y) mit Flug (vx, vy); danach schweigt sie */
    const schuss = function (D, w, x, y, vx, vy) { D.S.pb.length = 0; D.shoot(w); w.on = false; D.S.pb.length = 1; const b = D.S.pb[0]; return Object.assign(b, { x: x, y: y, vx: vx, vy: vy }); };
    const lauf = function (D, s, je) { for (let i = 0; i < s * 60; i++) { D.S.weapons.forEach(function (w) { w.fireT = 9; }); D.update(1 / 60); D.S.eb.length = 0; if (je && je(D.S)) return; } };
    SP.resetSave();

    /* ---------- Rand, Schaden, Ende ---------- */
    const g1 = bw('gummi');
    const seite = fly('gummi', function (D, S, sys, w) {
      const b = schuss(D, w, 40, 400, -400, -100), d0 = b.dmg, v0 = Math.hypot(b.vx, b.vy); lauf(D, 0.2);
      const links = b.vx > 0 && b.vy < 0 && b.x > 0 && near(b.dmg, d0 * 0.75) && near(Math.hypot(b.vx, b.vy), v0) && b.fed === 1; b.x = W - 40; lauf(D, 0.2);
      const rechts = b.vx < 0 && near(b.dmg, d0 * 0.75 * 0.75) && b.fed === 0; lauf(D, 2); return links && rechts && S.pb.length === 0;
    });
    const oben = fly('gummi', function (D, S, sys, w) { const b = schuss(D, w, 200, 40, 60, -400); lauf(D, 0.2); const um = b.vy > 0 && b.y > 0; let tief = 0; lauf(D, 4, function (S) { if (S.pb.length) tief = b.y; }); return um && !S.pb.length && tief > V.H - 40; });
    ok('P Gummigeschoss prallt links, rechts und oben ab, je Abprall 25 % schwächer, gleich schnell; nach ' + g1.prall + ' Abprallern und nach unten fliegt es hinaus', g1.prall === 2 && Q.schaden === 0.75 && seite && oben);
    const ewig = Object.keys(M).filter(function (id) { const w = bw(id, 10); return w.prall && w.prall > Q.max[w.form]; });
    ok('P Zahl der Abpraller wächst mit der Stufe und hat einen Deckel (' + [1, 4, 7, 10].map(function (l) { return bw('gummi', l).prall; }).join(', ') + ')', !ewig.length && bw('gummi', 4).prall === 3 && bw('gummi', 10).prall === 5 && bw('blase_gummi', 10).prall === Q.max.orb && !bw('blase', 10).prall);
    const zeit = fly(['kanone_streu_gummi', 'drohne_gummi', 'laser_blase_gummi'], function (D, S) { lauf(D, 0.1); S.weapons.forEach(function (w) { w.fireT = 9; D.shoot(w); }); const n = S.pb.length; lauf(D, 5.2); return n > 5 && !S.pb.length; }, 6);   // Stufe 7 bringt wilde Eigenschaften mit, eine davon parkt Suchgeschosse ums Schiff
    ok('P kein Schuss lebt länger als fünf Sekunden, auch im leeren Feld', zeit);
    ok('P das eigene Schiff nimmt vom eigenen Schuss keinen Schaden', fly('gummi', function (D, S, sys, w) { S.test = false; S.dropT = S.smallT = 1e9; const p = S.p, h = p.hull + p.shield; p.inv = 0; schuss(D, w, p.x, p.y - 60, 0, 300); lauf(D, 0.5); S.test = true; return p.hull + p.shield >= h; }));

    /* ---------- Gelände ---------- */
    const ter = function (b, x, y, vx, vy, s) { return fly('gummi', function (D, S, sys, w) { S.ter = [b]; const q = schuss(D, w, x, y, vx, vy); lauf(D, s); return { vx: q.vx, vy: q.vy, x: q.x, y: q.y, fed: q.fed, da: S.pb.length, frei: !sys.terrainHit(q.x, q.y, 1) }; }); };
    const fels = ter({ kind: 'rock', x: 200, y: 200, r: 50, speed: 0, rot: 0, spin: 0, v: 0 }, 200, 320, 0, -400, 0.35), platte = ter({ kind: 'plattform', x: 200, y: 200, w: 160, h: 40, x0: 200, speed: 0, color: '#888888', hub: 0 }, 170, 320, 200, -400, 0.35);
    const gang = ter({ kind: 'gang', x: 0, y: 900, st: [[0.25, 0.25], [0.25, 0.25], [0.25, 0.25]], step: 600, speed: 0, color: '#888888', len: 1200 }, 200, 400, 400, -100, 0.4);
    ok('P prallt von Fels, Plattform und Gangwand ab und steckt nie darin', [fels, platte, gang].every(function (q) { return q.da === 1 && q.fed === 1 && q.frei; }) && fels.vy > 300 && platte.vy > 0 && platte.vx > 0 && gang.vx < 0 && gang.vy < 0);
    const spiegel = fly('gummi', function (D, S, sys, w) { const p = sys.platte(200, 200, 160, 0); p.speed = 0; const b = schuss(D, w, 200, 320, 0, -400); lauf(D, 0.35); return b.vy > 0 && b.fed === 2 && S.pb.length === 1; });
    ok('P ein Spiegel wirft es umsonst zurück', spiegel);

    /* ---------- Gegner ---------- */
    const kette = fly('gummi', function (D, S, sys, w) {
      const a = foe(S, sys, 200, 300), b = foe(S, sys, 320, 330), c = foe(S, sys, 240, 460), q = schuss(D, w, 200, 420, 0, -500), d = q.dmg; lauf(D, 1.2);
      return near(lost(a), d) && near(lost(b), d * 0.75) && near(lost(c), d * 0.5625);
    });
    ok('P springt von Gegner zu Gegner, der nächste bekommt 75 %, der übernächste 56 %', kette);
    const allein = fly('gummi', function (D, S, sys, w) { const a = foe(S, sys, 200, 300), q = schuss(D, w, 200, 420, 0, -500), d = q.dmg; lauf(D, 0.4); return near(lost(a), d) && q.vy > 0; });
    ok('P ohne zweites Ziel springt es zurück und trifft denselben Gegner nicht sofort wieder', allein);
    const durch = fly('gewehr_gummi', function (D, S, sys, w) { const a = foe(S, sys, 200, 300), b = foe(S, sys, 200, 200), q = schuss(D, w, 200, 420, 0, -600), n = q.fed; lauf(D, 0.2); const erst = lost(a) > 0 && q.fed === n && q.vy < 0; lauf(D, 0.25); return erst && lost(b) > 0 && q.fed < n; });
    ok('P Durchschlag geht vor: erst durch den Gegner, vom nächsten prallt es ab', durch);

    /* ---------- Gummi + Elektro: alle drei Wirkungen ---------- */
    const el = fly('blitz_gummi', function (D, S, sys, w) {
      const a = foe(S, sys, 200, 300), b = foe(S, sys, 270, 250), c = foe(S, sys, 60, 330), q = schuss(D, w, 200, 420, 0, -500), n = q.fed; let lahm = false, sprung = false, ab = false;
      lauf(D, 0.6, function () { if (lost(a) > 0 && a.haltT > 0) { lahm = true; if (lost(b) + lost(c) > 0) sprung = true; } if (q.fed < n && S.pb.length) ab = true; }); return [lahm, sprung, ab, b.haltT > 0 || c.haltT > 0];
    });
    ok('P Blitzball: der Getroffene ist gelähmt, der Blitz springt über, der Ball prallt ab und lähmt auch den nächsten (' + el.join(', ') + ')', el.every(Boolean));
    const alle = SP.weaponIds().filter(function (id) { return (M[id].from || []).indexOf('gummi') >= 0; }), mit = alle.filter(function (id) { return M[id].from.indexOf('blitz') >= 0; });
    const taub = mit.filter(function (id) { const w = bw(id); return !(w.chain >= 1 && w.hold > 0 && w.prall >= 1); });
    ok('P in allen ' + mit.length + ' Fusionen mit Gummi und Elektro stecken Lähmen, Überspringen und Abprallen' + (taub.length ? ': ' + taub.slice(0, 4).join(', ') : ''), mit.length > 50 && !taub.length);
    /* und sie wirken im Flug: je Geschossart eine */
    const wirkt = function (id) {
      return fly(id, function (D, S, sys, w) {
        const l = [[0, 170], [70, 190], [-90, 210], [120, 260], [-150, 250]].map(function (q) { return foe(S, sys, S.p.x + q[0], S.p.y - q[1]); }); let lahm = 0, prall = false, funken = false;
        for (let i = 0; i < 480; i++) { S.p.heat = 0; if (w.charge && w.ready) w.trig = true; D.update(1 / 60); S.eb.length = 0; if (S.pb.some(function (b) { return b.fed < w.prall; }) || S.beams.length > w.shown || (S.rails && S.rails.length > w.shown) || S.fronts.some(function (f) { return f.echo >= 0; })) prall = true; l.forEach(function (e) { if (e.haltBy === 'blitz') lahm |= 1; }); if (S.funken && S.funken.length) funken = true; }
        return lahm && prall && funken && l.filter(function (e) { return lost(e) > 0; }).length > 1;
      });
    };
    const arten = ['blitz_gummi', 'blase_blitz_gummi', 'strahl_blitz_gummi', 'gewehr_laser_blitz_gummi', 'gewehr_flamme_blitz_gummi', 'blitz_stoss_gummi', 'lader_blitz_gummi', 'kanone_eis_blitz_gummi', 'streu_blase_blitz_gummi', 'welle_drohne_blitz_gummi'], stumm = arten.filter(function (id) { return !SP.has(M, id) || !wirkt(id); });
    ok('P Gummi und Elektro wirken zusammen in jeder Geschossart, auch in Dreiern und Vierern' + (stumm.length ? ': ' + stumm.join(', ') : ''), !stumm.length);

    /* ---------- Strahl, Railgun, Flamme, Front ---------- */
    const strahl = fly('strahl_gummi', function (D, S, sys, w) {
      const x = S.p.x + w.mx * SP.SIZE.ship, a = foe(S, sys, x, S.p.y - 200), b = foe(S, sys, x + 120, S.p.y - 260), c = foe(S, sys, x + 20, S.p.y - 420); D.update(1 / 60); const n = S.beams.length, la = lost(a), lb = lost(b), lc = lost(c);
      return n === 3 && la > 0 && near(lb, la * 0.75) && near(lc, la * 0.5625);
    });
    const schiene = fly('gewehr_laser_gummi', function (D, S, sys, w) { w.aimR = 0; const x = S.p.x + w.mx * SP.SIZE.ship, a = foe(S, sys, x, 300), b = foe(S, sys, x + 130, 120); D.shoot(w); return S.rails.length >= 2 && lost(a) > 0 && near(lost(b), lost(a) * 0.75); });
    ok('P Strahl knickt am Gegner zum nächsten ab, die Railgun am Bildrand; jeder wird je Bild einmal getroffen', strahl && schiene);
    const flamme = fly('gewehr_flamme_gummi', function (D, S, sys, w) { S.ter = [{ kind: 'plattform', x: S.p.x, y: S.p.y - 120, w: 300, h: 30, x0: S.p.x, speed: 0, color: '#888888', hub: 0 }]; let um = false; for (let i = 0; i < 60; i++) { D.update(1 / 60); if (S.pb.some(function (b) { return b.form === 'flame' && b.vy > 0; })) um = true; } return um; });
    const front = fly('stoss_gummi', function (D, S, sys, w) { const a = foe(S, sys, S.p.x, S.p.y - 150), y = a.y; D.shoot(w); lauf(D, 0.3); const eins = lost(a); lauf(D, 1.6); return eins > 0 && lost(a) > eins * 1.3 && lost(a) < eins * 1.9 && a.y <= y + 1 && !S.fronts.length; });
    ok('P Flammen schlagen von der Wand zurück, die Echowelle trifft auf dem Rückweg noch einmal und zieht niemanden heran', flamme && front);

    /* ---------- Fusionen ---------- */
    const B = SP.BASE_ORDER, OHNE = B.filter(function (b) { return b !== 'gummi' && b !== 'laser'; });
    ok('P jede Basiswaffe geht mit dem Gummigeschoss zusammen, in beiden Reihenfolgen, Licht wie Laser', OHNE.every(function (b) { const id = fo(b, 'gummi'); return id && id === fo('gummi', b) && bw(id).prall > 0; }) && fo('licht', 'gummi') === 'laser_gummi' && fo('flammenwerfer', 'gummi') === 'flamme_gummi');
    const namen = {}, faul = alle.filter(function (id) {
      const d = M[id], w = bw(id), n = d.name && d.name.replace(/\u00ad/g, ''), doppelt = namen[n]; namen[n] = 1;
      return !n || doppelt || /undefined/.test(n + d.desc) || !d.desc || d.desc.length < 20 || !(w.prall >= 1) || !(w.dps > 0) || !isFinite(w.dps + w.heat) || !SP.fusionRoutes(id).length || !SP.fusionRoutes(id).every(function (r) { return fo(r[0], r[1]) === id; }) || SP.weaponIds().some(function (z) { return z !== id && z !== 'gummi' && M[z].name === d.name; });
    });
    ok('P alle ' + alle.length + ' Fusionen mit Gummigeschoss haben Namen, Beschreibung, Herstellungsweg und prallen ab' + (faul.length ? ': ' + faul.slice(0, 5).join(', ') : ''), alle.length > 100 && !faul.length);
    const e = SP.EIGEN.liste.prall;
    ok('P Eigenschaft Abprallen steht auf Blatt, Kachel und in „Nächste Stufe“', !!e && SP.traitsOf('gummi').v.prall === 2 && alle.every(function (id) { return SP.traitsOf(id).v.prall >= 2; }) && !SP.traitsOf('blase').v.prall && SP.levelGain('gummi:3').some(function (x) { return x[0] === 'Abpraller' && x[1] === '+1'; }) && SP.traitDiff(['blase:1'], 'blase_gummi:1').some(function (d) { return d.id === 'prall'; }));
    /* Kennungen: hinten angehängt, die alten in alter Folge */
    const alt = Object.keys(M).filter(function (id) { return id !== 'gummi' && (M[id].from || []).indexOf('gummi') < 0; });
    ok('P alte Kennungen und ihre Reihenfolge sind unverändert (' + alt.length + ', ' + pruefsumme(alt.join('|')) + ')', alt.length === ALT.n && ALT.summe === pruefsumme(alt.join('|')) && B[B.length - 1] === 'gummi' && Object.keys(M).indexOf('gummi') === Object.keys(M).indexOf('stoss') + 1);
    SP.importSave(JSON.stringify({ v: 4, eco: 1, refunded: 1, arch: 1, ship: 'vanguard', inv: { 'gewehr_laser_drohne:3': 1, 'gummi:2': 2, 'blase_gummi:4:1:1': 1 }, slots: ['gewehr_laser_drohne:3', 'blase_gummi:4:1:1'] }));
    const s1 = SP.exportSave(); SP.importSave(s1);
    ok('P Spielstand mit alten und neuen Waffen übersteht zweimaliges Laden', SP.exportSave() === s1 && SP.save.inv['gummi:2'] === 2 && SP.save.inv['gewehr_laser_drohne:3'] === 1 && SP.save.slots[1] === 'blase_gummi:4:1:1');
    SP.resetSave();

    /* ---------- Dauerpendeln: Boss am oberen Rand und enger Gang ---------- */
    const rn = SP.rng, dauer = function (id, l, eng) {
      let sd = 77; SP.rng = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      try { return fly(id, function (D, S, sys) {
        const e = foe(S, sys, S.p.x, 120, 'panzer'); e.r = e.R = 46; const x = e.x;
        if (eng) S.ter = [{ kind: 'gang', x: 0, y: 5000, st: [[0.3, 0.3], [0.3, 0.3]], step: 9000, speed: 0, color: '#888888', len: 9000 }];
        for (let i = 0; i < 60 * 12; i++) { S.p.heat = 0; S.p.x = S.p.tx = x; e.x = x; e.y = 120; S.weapons.forEach(function (w) { if (w.charge && w.ready) w.trig = true; }); D.update(1 / 60); S.eb.length = 0; }
        const w = S.weapons[0]; return [lost(e) / 12, w.dps * (1 + 1 / (12 * w.rate))];   // in 12 s passt ein Schuss mehr als rate × 12: bei langsamen Waffen sind das schon 14 %
      }, l); } finally { SP.rng = rn; }
    };
    const paar = [['blase', 'blase_gummi'], ['kanone', 'kanone_gummi'], ['schrot', 'streu_blase_gummi'], ['photon', 'laser_blase_gummi'], ['laser', 'laser_gummi'], ['gewehr', 'gewehr_gummi'], ['blase_drohne', 'blase_drohne_gummi'], ['elektroschuss', 'blase_blitz_gummi']], mal = [];
    paar.forEach(function (p) { [1, 10].forEach(function (l) { [false, true].forEach(function (eng) { const g = dauer(p[1], l, eng), o = dauer(p[0], l, eng); mal.push([p[1] + ':' + l + (eng ? ' Gang' : ''), g[0] / o[0], g[0] / g[1], eng]); }); }); });
    /* Gezielte Waffen gewinnen am Boss höchstens ein Fünftel. Streuwaffen treffen ihn sonst nur mit einem Teil ihrer Kugeln und holen verirrte
       zurück; Scharfschütze allein ist ein schwacher Formgeber. Für beide gilt: am Boss höchstens ihr eigener Nennschaden + 25 %. */
    const frei = /^(streu|gewehr)_/, wild = mal.filter(function (x) { return !(x[1] >= 0.6 && x[2] <= 1.25 && (frei.test(x[0]) || x[1] <= 1.2)); });
    ok('P gegen einen Boss, frei und im engen Gang, bleibt der Schaden im Rahmen (Verhältnis zur Waffe ohne Gummi, zum Nennschaden: ' + mal.map(function (x) { return x[0] + ' ' + x[1].toFixed(2) + ' ' + x[2].toFixed(2); }).join(', ') + ')', !wild.length);

    /* ---------- Last ---------- */
    let most = 0; fly(['kanone_streu_gummi', 'kanone_streu_gummi', 'kanone_streu_gummi', 'kanone_streu_blase_gummi', 'kanone_streu_drohne_gummi'], function (D, S) { for (let i = 0; i < 60 * 8; i++) { S.p.heat = 0; S.p.overheat = false; D.update(1 / 60); most = Math.max(most, S.pb.length); } }, 10);
    ok('P volle Bewaffnung aus Flippern bleibt bei höchstens 320 Geschossen (' + most + ')', most > 40 && most <= 320);
    SP.resetSave();
  });
  function pruefsumme(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(16); }
  /* Kennungen vor dem Gummigeschoss in der Folge von SP.MODULES (sie stehen in Spielständen): Zahl und Prüfsumme. Kommt später eine andere
     Basiswaffe dazu, ändern sich beide zu Recht. */
  const ALT = { n: 919, summe: '999c4fd6' };
})();
