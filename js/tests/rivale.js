/* Selbsttest „Nyx“ (?selftest=1): nur Spielerwaffen, höchstens eine suchende; Zielsuche verliert ihn in der Tarnung und findet ihn danach wieder; der Schild lädt nur
   dann; gezielte Treffer verkürzen sie; Fenster, Ausweichen, Rückzug, Beute, Ausweichbarkeit; beide Proben starten aus der Liste. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function rivale(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, P = SP.pruefstand, B = SP.NYX, V = SP.gfx.view, W = V.W, keep = SP.exportSave(), ro = SP.saveReadonly, df = SP.devForce, von = function (id) { return SP.PROBEN.filter(function (s) { return s.id === id; })[0]; };
    const p1 = von('pr-nyx1'), p2 = von('pr-nyx2'), rng = SP.rng, saat = function (a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; };
    const laufe = function (s, fn) { for (let i = 0; i < s * 60 && G.S && !G.S.ended; i++) { G.S.p.inv = 1; G.dev().update(1 / 60); if (fn && fn(G.S) === false) return true; } return false; };
    const bis = function (s, fn) { return laufe(s, function (S) { return !fn(S); }); };
    /* Kampf ohne Wellen und ohne eigene Waffen */
    const kampf = function (pr, saatzahl) {
      G.sonder = Object.assign({}, pr.karte, { waves: [] }); G.start(pr.m); SP.rng = saat(saatzahl || 5); const S = G.S; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9;
      bis(20, function (S) { const e = S.boss || S.guard; return e && e.arr; }); return S.boss || S.guard;
    };
    SP.saveReadonly = true; SP.resetSave();

    /* Waffen */
    const ids = B.waffen.map(function (w) { return w.id; }), schwer = B.waffen.filter(function (w) { return w.vor; }), W1 = ids.map(function (id) { return SP.buildWeapon(id + ':' + B.stufe); });
    ok('N Nyx trägt sechs Waffen, die auch der Spieler haben kann, drei davon laden auf', ids.length === 6 && ids.every(function (id) { return SP.has(SP.MODULES, id) && SP.gegnerTauglich(id); }) && schwer.length === 3 && W1.filter(function (w) { return w.charge; }).length === 3 && B.waffen.every(function (w, i) { return !!w.vor === !!W1[i].charge; }));
    ok('N genau eine ist zielsuchend, so schnell wie der Seeker Plasma Shot, mit dem kleinsten Schaden je Geschoss', W1.filter(function (w) { return w.homing; }).length === 1 && schwer.filter(function (w) { return w.sucht; }).length === 1 && schwer.every(function (w) { return w.sucht || w.dmg > 3 * schwer.filter(function (x) { return x.sucht; })[0].dmg; }));
    ok('N der Zwischengegner trägt zwei bis drei davon, keine Strahlwaffe; keine Liste der Kampagne führt ihn', B.wache.waffen >= 2 && B.wache.waffen <= 3 && W1.slice(0, B.wache.waffen).every(function (w) { return sys.armKind(w) !== 'beam'; }) && !!SP.BOSSES.nyx && Object.keys(SP.BOSSES).indexOf('nyx') < 0 && Object.keys(SP.ENEMIES).indexOf('nyx') < 0 && Object.keys(SP.ARMS.boss).indexOf('nyx') < 0);
    ok('N so klein wie das eigene Schiff', B.r * SP.SIZE.ship < 18 && B.hits.every(function (h) { return Math.abs(h[0]) + h[2] <= 23; }));

    /* Tarnung und Schild */
    let e = kampf(p2), S = G.S; const schuss = function () { const b = { x: 200, y: V.H * 0.7, vx: 0, vy: -300, homing: 4.2, form: 'orb', dmg: 0, r: 3, z: 1, pierce: 0, hit: null, life: 9, max: 9, age: 0, burn: 0, explode: 0, color: '#fff', w: SP.buildWeapon('blase_drohne:1') }; S.pb.push(b); return b; };
    const ziel = function () { return [sys.fireAngle({ aim: true, dirA: -1.23 }, 200, V.H * 0.8), sys.fireAngle({ aimR: 900, dirA: -Math.PI / 2, speed: 900 }, e.x, V.H * 0.8)]; };
    const teil = B.phasen[0]; e.modus = 'jagd'; ok('N vor der Tarnung hat jede Zielsuche ihn im Visier', !e.tarn && sys.zielRang(e, 100) < Infinity && ziel()[0] !== -1.23);
    const getarnt = bis(25, function () { return e.tarn; }); S.pb.length = 0; e.sch = e.schMax * 0.2; const s0 = e.sch, a = ziel(), b = schuss();
    laufe(0.2); ok('N in der Tarnung verlieren ihn Zielwaffen, Scharfschützen und suchende Geschosse', getarnt && e.tarn && a[0] === -1.23 && a[1] === -Math.PI / 2 && Math.abs(b.vx) < 1e-6 && sys.zielRang(e, 100) === Infinity);
    laufe(1); ok('N nur dabei lädt der Schild', e.tarn && e.sch > s0 + 0.1 * e.schMax);
    sys.wo = { x: e.x, y: e.y, homing: 4 }; const rs = e.tarnT; sys.damage(e, e.maxhp * 0.02); sys.wo = null; ok('N verirrte suchende Geschosse verkürzen die Tarnung nicht', e.tarnT === rs);
    const rest = e.tarnT, hp0 = e.hp + e.sch; sys.woher = null; sys.damage(e, e.maxhp * 0.02); ok('N gezielte Treffer kommen an und verkürzen die Tarnung', e.hp + e.sch < hp0 && e.tarnT < rest - 0.3);
    ok('N getarnt feuert er nicht', e.mehr.every(function (m) { return m.k === 0 && !(m.n > 0); }));
    e.tarnT = 0.4; sys.damage(e, e.maxhp * 0.02); laufe(0.05); ok('N Treffer beenden sie vorzeitig: langes Fenster, mehr Schaden', !e.tarn && e.modus === 'auf' && e.mt > 2 && e.wund && e.wund.x > 1);
    S.pb.length = 0; const c = schuss(); c.x = e.x > 200 ? 60 : 340; laufe(0.3); ok('N danach findet ihn die Zielsuche wieder', sys.zielRang(e, 100) < Infinity && Math.abs(c.vx) > 20 && Math.sign(c.vx) === Math.sign(e.x - c.x) && ziel()[0] !== -1.23);
    let lud = false, vor = e.sch = e.schMax * 0.3; laufe(6, function () { if (e.tarn) return false; if (e.sch > vor + 1e-9) lud = true; vor = e.sch; }); ok('N außerhalb der Tarnung lädt der Schild nie', !lud);
    const strahl = SP.buildWeapon('strahl_licht_drohne:1'), sm = { homing: 4, kreist: false, sturz: e, w: SP.buildWeapon('blase_drohne:7') }; strahl.aim = true; strahl.ziel = e; e.tarn = true; ok('N auch ein gemerktes Ziel gibt die Zielsuche auf', sys.schwarm(sm, null, 0.016) !== e); e.tarn = false;

    e = kampf(p2, 7); S = G.S; e.tarnRuhe = 0; bis(9, function () { return e.tarn; }); const nt = bis(5, function () { return !e.tarn; }), jaeh = e.modus === 'laden' && e.jaeh === B.tarn.hiebe; let leicht = false; laufe(6, function () { if (e.modus !== 'laden') return false; leicht = leicht || e.leicht.some(function (m) { return m.k > 0 || m.n > 0; }); });
    ok('N läuft die Tarnung ungestört ab, folgt ein Überfall mit leichten und schweren Waffen, danach das Fenster', nt && jaeh && leicht && e.modus === 'offen' && !e.jaeh);

    /* Ansagen und Fenster */
    e = kampf(p2, 9); S = G.S; e.tarnRuhe = 99; const T = { min: 9, steht: 0, offen: 0, fest: true }; let x0 = 0;
    laufe(20, function () { e.tarnRuhe = 99; e.hp = e.maxhp * 0.9; if (e.modus === 'laden') { if (e.schwer.k < 0.05) { T.min = Math.min(T.min, e.schwer.dauer); T.steht++; } if (e.schwer.k > 0.4) { if (x0 && Math.abs(e.x - x0) > 1.5) T.fest = false; x0 = e.x; } } else { x0 = 0; if (e.modus === 'offen' && e.wund.x > 1) T.offen++; } });
    ok('N aufladbare Waffen sind mindestens 0,9 s angesagt, er steht dabei still und danach offen (' + T.min.toFixed(2) + ' s)', T.steht > 2 && T.min >= 0.9 && T.fest && T.offen > 60);

    /* Ausweichen, aber nicht perfekt */
    const satz = function (m) { e.modus = m; e.mt = 9; e.ruheT = 0; e.dash = 0; e.vx = e.vy = 0; e.x = e.zx = 200; e.y = e.zy = 140; e.wegT = 9; S.pb.length = 0; S.eb.length = 0; e.spur.forEach(function (s) { s.m = null; s.gap = 9; }); S.pb.push({ x: 200, y: 400, vx: 0, vy: -560, form: 'bullet', dmg: 0, r: 3, z: 1, pierce: 9, hit: [e], life: 9, max: 9, age: 0, burn: 0, explode: 0, color: '#fff' }); let d = false; laufe(0.5, function () { d = d || e.dash > 0; }); return d; };
    const jagd = satz('jagd'), offen = satz('offen'); e.modus = 'jagd'; ok('N er weicht im Flug aus, im offenen Fenster nicht', jagd && !offen);

    /* Phasen */
    e = kampf(p2, 3); S = G.S; const n1 = e.mehr.length; e.hp = e.maxhp * 0.6; laufe(0.1); const n2 = e.mehr.length, t2 = e.tarn; e.tarnT = 0; laufe(0.1); e.hp = e.maxhp * 0.3; laufe(0.1);
    ok('N drei, fünf, sechs Waffen; jede neue Phase beginnt getarnt', n1 === 3 && n2 === 5 && t2 && e.mehr.length === 6 && e.tarn);
    /* Die suchende Waffe: schnell und wendig, aber höchstens drei Geschosse und nur kurz */
    e.gestoert = true; e.tarnT = 0; laufe(0.1); e.modus = 'jagd'; e.mt = 0; e.tarnRuhe = 99; e.schwerI = 2; S.eb.length = 0; bis(6, function () { return S.eb.some(function (q) { return q.homing > 4; }); }); const su = S.eb.filter(function (q) { return q.homing > 0; });
    ok('N die suchende Salve: höchstens drei Geschosse, Tempo und Drehung des Seeker Plasma Shot, ohne Stoß', su.length > 0 && su.length <= 3 && su.every(function (q) { return Math.abs(Math.hypot(q.vx, q.vy) - SP.buildWeapon('blase_streu_drohne:' + B.stufe, S.st).speed) < 1 && q.homing === 4.2 && !q.hit; }));

    /* Beute des Endgegners */
    const waffen = function () { return S.pickups.filter(function (u) { return u.type === 'weapon'; }); }, darf = function (nr) { return waffen().every(function (u) { return ids.indexOf(u.w.id) >= 0 && u.w.lvl <= B.stufe && SP.dropLevels(nr)[u.w.lvl - 1] > 0; }); };
    S.pickups.length = 0; sys.kill(e); const sechs = waffen().map(function (u) { return u.w.id; }).sort().join(); ok('N erster Sieg: alle sechs Waffen, in Stufen, die in der Mission fallen dürfen', S.over === 'win' && sechs === ids.slice().sort().join() && darf(6));
    const wert = B.waffen.reduce(function (n, q) { let g = 0, s = 0; SP.dropLevels(6).forEach(function (v, i) { if (v > 0 && i < B.stufe) { const k = SP.ARMS.lvl[Math.min(3, B.stufe - 1 - i)]; g += k; s += k * SP.sellWert(q.id + ':' + (i + 1)); } }); return n + s / g; }, 0);
    ok('N alle sechs verkauft bringen im Mittel höchstens die halbe Prämie (' + Math.round(wert) + ')', wert <= 0.5 * (p2.karte.reward + p2.karte.first));
    e = kampf(p2, 4); S = G.S; S.pickups.length = 0; sys.kill(e); ok('N danach zwei verschiedene; der Spielstand merkt sich den ersten Sieg', waffen().length === 2 && waffen()[0].w.id !== waffen()[1].w.id && darf(6) && SP.normBossw({ nyx: 2 }, {}).nyx === 2);

    /* Zwischengegner: Rückzug statt Tod */
    e = kampf(p1, 6); S = G.S; S.pickups.length = 0; ok('N als Zwischengegner ist er der Wächter der Etappe', S.guard === e && !S.boss && e.mehr.length === B.wache.waffen);
    e.tarnRuhe = 9; sys.wo = { x: e.x, y: e.y, homing: 0 }; sys.damage(e, e.maxhp * 0.01); const gz = e.tarnRuhe; sys.wo.homing = 4; sys.damage(e, e.maxhp * 0.01); sys.wo = null; ok('N Treffer suchender Geschosse treiben ihn früher in die Tarnung, gezielte nicht', gz === 9 && e.tarnRuhe < 8.9);
    sys.damage(e, 1e9); ok('N auch ein riesiger Treffer tötet ihn nicht', !e.dead && e.hp > 0); e.hp = e.maxhp * 0.1; laufe(0.1); const flucht = e.modus === 'flucht', q1 = waffen().length, h = e.hp; sys.damage(e, 1e9); const y0 = e.y; e.x = SP.gfx.view.W - 30; e.vx = 2000;   // mitten im Ausweichen am Rand: Er darf nicht seitlich hinausrutschen
   
    ok('N er flieht unverwundbar und lässt genau eine seiner Waffen fallen', flucht && q1 === 1 && darf(4) && e.hp === h); laufe(3, function () { return !e.gone; }); ok('N er zieht nach oben ab, die Etappe ist geschafft', e.gone && e.y < y0 && S.over === 'win' && /RETREATS/.test(S.banner.txt));

    /* In der Kampagne: Mission 6 am Ende der zweiten Etappe; der Schalter für Mission 8 */
    const M6 = SP.missionIdx('guertel'), M8 = SP.missionIdx('schlund'), L8 = SP.LEVELS[M8], da = function () { return JSON.stringify([L8.boss, L8.bossVon, L8.bossHp, L8.bossDmg, L8.nyxStufe, L8.desc]); }, grund = da();
    const los = function (i, st) { G.start(i, st); SP.rng = saat(11); const S = G.S; S.queue.length = 0; S.terQ = []; S.ter.length = 0; S.enemies.length = 0; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.L = Object.assign({}, S.L, { druck: null }); S.t = 60; bis(20, function (S) { const e = S.boss || S.guard; return e && e.arr; }); return S.boss || S.guard; };
    e = los(M6, 1); S = G.S; const w6 = !!e && e.nyx && S.guard === e && e.alle[0].w.lvl === S.L.guard.stufe; if (e) { e.hp = e.maxhp * 0.1; laufe(0.1); } const q6 = waffen(); if (e) laufe(3, function () { return !e.gone; });
    ok('N Mission 6: Am Ende der zweiten Etappe jagt er, flieht und lässt eine Waffe ihrer Beutestufe fallen', w6 && q6.length === 1 && SP.dropLevels(SP.fundZeile(S.stufe))[q6[0].w.lvl - 1] > 0 && S.over === 'win'); G.stop();
    const vorgabe = SP.KAMPAGNE.schlundBoss === 'erebos' && L8.boss === 'erebos'; SP.schlundBoss('nyx'); e = los(M8, SP.stagesOf(L8).length - 1); S = G.S; const n8 = !!e && S.boss === e && e.type === 'nyx' && e.alle.length === 6 && e.alle[0].w.lvl === L8.nyxStufe && L8.bossVon === 'erebos' && e.maxhp > SP.BOSSES.nyx.hp; G.stop(); SP.schlundBoss('erebos');
    ok('N Endgegner der Mission 8 ist Erebos; ein Schalter setzt Nyx an seine Stelle und nimmt ihn zurück', vorgabe && n8 && da() === grund);

    /* Zeichnen in jeder Lage, ohne den Zufall des Spiels zu berühren */
    let griff = 0; const male = function () { const r = SP.rng; SP.rng = function () { griff++; return 0.5; }; SP.gfx.render(); SP.rng = r; };
    e = kampf(p2, 8); male(); bis(20, function () { return e.modus === 'laden' && e.schwer.k > 0.8; }); male(); bis(5, function () { return e.modus === 'offen'; }); male(); bis(25, function () { return e.tarn; }); male(); ok('N alle Zustände lassen sich zeichnen', !griff && e.tarn);
    G.stop(); SP.rng = rng;

    /* Ausweichbar: alles außer der suchenden Waffe (Ausnahme des Auftraggebers) */
    const zu = []; let n = 0; const alt = B.phasen[2].waffen; B.phasen[2].waffen = 5;
    [1, 0.6, 0.2].forEach(function (f, i) { [640, 844, 560].forEach(function (hoch, j) { const R = SP.ausweichProbe({ mission: 5, x: [200, 70, 320][(i + j) % 3], y: 0.86, sek: 24, saat: 5 * i + j + 2, hoch: hoch, f: f, name: 'Nyx ' + f, auf: function (sys, S) { S.L = Object.assign({}, S.L, p2.karte, { druck: null }); S.stufe = 6; sys.spawnBoss(); } }); n += R.n; R.zu.forEach(function (z) { zu.push(z); }); }); });
    B.phasen[2].waffen = alt; ok('N jedem Treffer entkommt auch das langsamste Schiff (' + n + ' geprüft)' + (zu.length ? ': ' + zu.length + ' – ' + zu.slice(0, 5).join(' | ') : ''), n > 25 && !zu.length);

    /* Proben in der Liste */
    SP.saveReadonly = false; SP.resetSave(); SP.saveReadonly = true; SP.ui.show('szenarien');
    ['pr-nyx1', 'pr-nyx2'].forEach(function (id) { const da = t.tap('[data-act="prStart"][data-arg="' + id + '"]') && G.S; ok('N ' + id + ' startet aus der Liste mit geliehener Ausrüstung', !!da && G.S.shipId === von(id).schiff && G.S.L.id === id && G.S.stufe === von(id).karte.stufe && G.S.weapons.length >= 3); if (G.S) G.stop(); SP.ui.show('szenarien'); });
    SP.ui.show('menu'); P.verlassen(); SP.importSave(keep); SP.saveReadonly = ro; SP.devForce = df; SP.rng = rng;
  });
})();
