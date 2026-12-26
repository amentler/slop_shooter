/* Selbsttest: Schilde der Gegner, Durchdringen und Brechen, eigener Schild gegen Railgun und Laser (js/game/schild.js, js/model/schild.js) */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, sys = G.sys, M = SP.MODULES, nah = function (a, b) { return Math.abs(a - b) < 1e-3 * Math.max(1, Math.abs(b)); };
    const art = function (id) { return SP.schildArt(SP.buildWeapon(id + ':1').tg); }, v = function (id) { return SP.traitsOf(id).v; };
    ok('D Durchdringt: Railgun, Präzisionsschuss, Panzerbrecher; Laser, Energiestrahl, Kanone und Gewehr allein nicht', ['rail', 'blase_gewehr_lader', 'panzerbrecher', 'strahl_licht_kanone_gewehr', 'strahl_licht_gewehr_streu'].every(function (id) { return art(id).dring && v(id).dring; }) && ['laser', 'strahl', 'blase_kanone', 'blase_gewehr', 'strahl_gewehr'].every(function (id) { return !art(id).dring && !v(id).dring; }));
    ok('D Schildbrecher: Laser doppelt, Elektro etwas, Kanone gar nicht; keine Waffe liegt unter dem einfachen Schaden', art('laser').brech === 2 && v('laser').brech === 2 && art('blase_blitz_kanone').brech === 1.3 && v('blase_blitz_kanone').brech === 1 && art('blase_kanone').brech === 1 && !v('blase_kanone').brech && Object.keys(M).every(function (id) { return art(id).brech >= 1; }));

    SP.resetSave(); SP.save.unlocked = SP.LEVELS.length; G.start(6); const D = G.dev(), S = D.S, p = S.p;
    S.queue.length = 0; S.qi = 0; S.terQ = []; S.ter = []; S.weapons = []; S.wings = []; S.L = Object.assign({}, S.L, { druck: null }); p.inv = 1e9;
    const ziel = function (typ, sch) { S.enemies.length = 0; const e = sys.spawnEnemy(typ, 200, 200); e.def = Object.assign(Object.create(e.def), { ai: '', speed: 0, fire: null, guard: null, split: null, schild: sch }); e.hp = e.maxhp = 1000; sys.updateSchilde(0); return e; };
    const hau = function (e, id, d) { sys.woher = id ? SP.buildWeapon(id + ':1') : null; sys.damage(e, d, false); sys.woher = null; };
    const lauf = function (s) { for (let i = 0; i < s * 60; i++) { S.t += 1 / 60; sys.updateSchilde(1 / 60); } };
    let n = 0; const Q = { teil: 0.3, nach: 2, rate: 0.5, pause: 3, bruch: function () { n++; } };
    let e = ziel('panzer', Q); const a = e.sch; hau(e, 'blase_kanone', 50); const b = e.sch; hau(e, 'laser', 50); const c = e.sch; hau(e, 'blase_blitz_kanone', 50); const d = e.sch; hau(e, 'rail', 50);
    ok('D Schild fängt ab: einfach, Laser doppelt, Elektro 1,3-fach; die Railgun trifft voll das Leben: ' + [a, b, c, d, e.hp].join(' '), a === 300 && b === 250 && c === 150 && nah(d, 85) && e.sch === d && e.hp === 950);
    hau(e, 'blase_kanone', 500); const bricht = e.sch === 0 && e.hp === 950 && n === 1 && e.schBruch > S.t; hau(e, 'blase_kanone', 10); const offen = e.hp;
    lauf(2.5); const leer = e.sch; lauf(1.5); const wieder = e.sch; hau(e, 'blase_kanone', 1); const vor = e.sch; lauf(1.5); const wart = e.sch === vor; lauf(3);
    ok('D Bruch: Überschuss verfällt, der Haken meldet sich einmal, danach trifft alles; nach der Pause lädt er, ein Treffer hält das Laden an', bricht && offen === 940 && leer === 0 && wieder > 0 && wart && e.sch === 300 && n === 1);
    n = 0; e = ziel('panzer', { teil: 0.3, rate: 0, bruch: Q.bruch }); hau(e, null, 100); lauf(30); const nie = e.sch === 200; hau(e, null, 400); lauf(30); const weg = e.sch === 0 && n === 1; sys.schildAn(e, { teil: 0.5 }); const neu = e.sch === 500 && e.schBruch === 0; sys.schildAus(e);
    ok('D rate 0 lädt nie nach; schildAn füllt mit eigenem Anteil, schildAus nimmt ihn ohne Bruch weg', nie && weg && neu && !e.sch && n === 1);
    e.wund = { bis: S.t + 5, x: 1.4 }; let h = e.hp; hau(e, null, 10); const mehr = h - e.hp; S.t += 6; h = e.hp; hau(e, null, 10);
    ok('D angeschlagen (e.wund): mehr Schaden auf Zeit', nah(mehr, 14) && nah(h - e.hp, 10));
    e = ziel('panzer', null); e.block = true; hau(e, 'blase_kanone', 100); hau(e, 'laser', 100); h = e.hp; hau(e, 'rail', 100);
    ok('D geschlossenes Bollwerk: nur Durchdringendes kommt an, zur Hälfte', h === 1000 && e.hp === 950);
    /* echte Treffer: Strahl, Railgun, Geschoss und Stoßwelle melden ihre Waffe */
    const feuer = function (id) { const q = ziel('panzer', { teil: 10, rate: 0 }); S.weapons = SP.loadout([id + ':1'], S.st, null, null, S.shipId, true); p.x = p.tx = 200; p.y = p.ty = 420; p.heat = 0; const w = S.weapons[0]; w.crit = 0; const s0 = q.sch; for (let i = 0; i < 150; i++) { S.t += 1 / 60; q.x = 200; q.y = 200; p.heat = 0; p.energy = S.st.energyCap; sys.updatePlayer(1 / 60); sys.updateShots(1 / 60); } S.weapons = []; S.pb.length = 0; return [s0 - q.sch > 1, 1000 - q.hp > 1].join(); };
    const f = ['rail', 'strahl_licht_kanone_gewehr', 'laser', 'blase_kanone', 'stoss'].map(feuer).join(' ');
    ok('D im Flug: Railgun trifft hinter dem Schild, Laser, Kanone und Stoßwelle den Schild: ' + f, /^false,true (false,true|true,true) true,false true,false true,false$/.test(f) && sys.woher === null);
    /* Boss: Panzerung gilt auch am Schild, Phasen laufen über das Leben, er stirbt auch mit stehendem Schild */
    S.over = null; e = ziel('panzer', { teil: 5, rate: 0 }); let tot = 0; for (let i = 0; i < 40 && !e.dead; i++) { hau(e, 'rail', 60); tot++; }
    ok('D Durchdringendes tötet auch hinter stehendem Schild', e.dead && e.sch === e.schMax && tot === 17);

    /* Boss mit der Panzerung von Erebos (SP.BOSS_PANZER): sie bremst auch den Schaden am Schild; Durchdringendes löst Phasenwechsel und Schildaufbau aus */
    S.over = null; const boss = function () { const q = ziel('panzer', { teil: 0.3, rate: 0, bruch: Q.bruch }); q.boss = true; q.type = 'erebos'; q.def = Object.assign(Object.create(SP.BOSSES.erebos), { schild: q.def.schild }); q.hp = q.maxhp = 20000; sys.schildAn(q); return q; };
    e = boss(); const Z = SP.BOSS_PANZER, rr = e.maxhp / e.def.zeit; hau(e, 'blase_kanone', 5000); const soll = rr * Z.buf + (5000 - rr * Z.buf) * Z.over;
    ok('D Panzerung des Bosses gilt auch am Schild', e.def.zeit > 0 && soll < 5000 && nah(e.schMax - e.sch, soll) && e.hp === e.maxhp);
    e = boss(); n = 0; let ph = 0, voll = 0, i = 0;
    for (; i < 4000 && !e.dead; i++) { S.t += 0.1; hau(e, 'rail', rr * 0.09); if (!e.dead && ph < 2 && e.hp < e.maxhp * (ph ? 0.33 : 0.66)) { ph++; sys.schildAn(e, { teil: 0.2 }); if (e.sch === e.maxhp * 0.2) voll++; } }
    ok('D Boss unter Railgun: beide Phasenwechsel bauen den Schild neu auf, er stirbt mit stehendem Schild und ohne Bruch', e.dead && ph === 2 && voll === 2 && e.sch === e.schMax && n === 0);

    /* eigener Schild */
    const treff = function (src) { p.dead = false; S.over = null; p.inv = 0; p.skill = null; p.hull = S.st.hull; p.shield = S.maxShield; const m = p.hull, s = p.shield; sys.hurt(10, src); p.inv = 1e9; return [Math.round(10 * (m - p.hull)), Math.round(10 * (s - p.shield))].join(); };
    const railW = SP.buildWeapon('rail:1'), lasW = SP.buildWeapon('laser:1');
    const r = [treff({ x: 0, y: 0 }), treff({ style: 'beam', rail: true, w: railW, a: 0, x: 0, y: 0 }), treff({ style: 'beam', w: lasW, a: 0, x: 0, y: 0 })];
    ok('D am eigenen Schiff: Geschoss 10 am Schild, Railgun 40 % auf die Hülle, Laser 1,5-fach am Schild: ' + r.join(' | '), r.join('|') === '0,100|40,60|0,150');
    p.inv = 0; p.hull = S.st.hull; p.shield = S.maxShield; sys.hurt(1e6, { style: 'beam', rail: true, w: railW, a: 0, x: 0, y: 0 });
    ok('D auch die stärkste Railgun tötet nicht aus voller Gesundheit', !p.dead && p.hull > 0);
    G.stop(); SP.resetSave();
    /* Ladepause und Aufladung (SP.SHIELD_DELAY, SP.SHIELD_RATE): der Schild verzeiht, macht einen Treffer aber nicht folgenlos. Eigener Flug ohne Gegner. */
    {
      G.start(0); const D = G.dev(), S = D.S, p = S.p, st = S.st; S.queue.length = 0; S.queue.push({ t: 1e9, type: 'drone', x: 0 }); S.qi = 0; S.terQ = []; S.ter = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.L = Object.assign({}, S.L, { druck: null });
      const warte = function (s) { for (let i = 0; i < Math.round(s * 60); i++) { S.eb.length = 0; S.enemies.length = 0; p.inv = 1e9; D.update(1 / 60); } }, treffer = function (d) { p.inv = 0; sys.hurt(d, { x: 0, y: 0 }); p.inv = 1e9; return p.shield; };
      warte(0.5); const s0 = treffer(0.2 * S.maxShield); warte(st.sDelay - 0.2); const s1 = p.shield; warte(1.2); const s2 = p.shield;
      const s3 = treffer(0.1 * S.maxShield); warte(st.sDelay - 0.2); const s4 = p.shield; warte(0.7); const s5 = p.shield;
      ok('D eigener Schild: lädt nach einem Treffer die ganze Ladepause nicht, danach mit der Aufladung des Schiffs; jeder weitere Treffer beginnt die Pause neu: ' + [s0, s1, s2, s3, s4, s5].map(function (x) { return x.toFixed(1); }).join(' '), s0 < S.maxShield && nah(s1, s0) && s2 > s0 && Math.abs(s2 - s0 - st.regen) < 0.1 * st.regen && s3 < s2 && nah(s4, s3) && s5 > s3);
      G.stop(); SP.resetSave();
    }
    const flink = Object.keys(SP.SHIPS).filter(function (id) { const d = SP.SHIPS[id]; return SP.SHIELD_DELAY + 0.3 * d.shield / (d.regen * SP.SHIELD_RATE) < 5.5 || SP.SHIELD_DELAY + d.shield / (d.regen * SP.SHIELD_RATE) < 10; });
    ok('D kein Schiff gleicht ohne Geräte einen Treffer von 30 % des Schilds in unter 5,5 s aus oder lädt den leeren Schild in unter 10 s; auch mit zwei Schnellladern bleibt eine Pause von 2 s' + (flink.length ? ': ' + flink.join(', ') : ''), !flink.length && SP.SHIELD_DELAY_MIN >= 2 && SP.SHIELD_DELAY > SP.SHIELD_DELAY_MIN);
  });
})();
