/* Selbsttest der Randgeschütze (js/game/druck.js): echte Ziele für jede Waffenart, zerstört fällt der Angriff aus, sie zählen nicht als
   Abschuss, rammen nicht, drängen sich der Zielsuche nicht auf; Wandgeschütze stehen nicht hinter einem Vorsprung. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, sys = G.sys, LV = SP.LEVELS, V = SP.gfx.view, W = V.W, R = SP.ENEMIES.randgeschuetz.rand;
    const flug = function (idx, f) {   // Mission ohne Wellen, Gelände, Waffen und Drops
      SP.resetSave(); SP.save.unlocked = LV.length; G.start(idx); const D = G.dev(), S = D.S;
      S.queue.length = 0; S.qi = 0; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; S.L = Object.assign({}, S.L, { druck: null });
      try { return f(D, S, S.p); } finally { G.stop(); }
    };
    const setz = function (S, x, y) { S.p.keyMode = false; S.p.x = S.p.tx = x; S.p.y = S.p.ty = y; };
    const lauf = function (D, sec, f) { for (let i = 0; i < sec * 60; i++) { if (f) f(D.S, i / 60); D.update(1 / 60); } };
    const kanone = function (S) { return S.enemies.filter(function (e) { return e.type === 'randgeschuetz' && !e.dead; }); };

    /* Jede Waffenart trifft es, wenn das Schiff am Rand darunter steht; auch auf der rechten Seite */
    const fehl = [];
    ['blase', 'blase_kanone', 'strahl', 'flammenwerfer', 'laser', 'rail', 'stoss', 'strahl_gewehr', 'blase_drohne', 'elektroschuss', 'stoss_streu', 'stoss_drohne'].forEach(function (id) {
      [16, W - 16].forEach(function (x) {
        SP.resetSave(); SP.save.ship = 'vanguard'; G.setTestMods([id]); G.testLvl(3); G.start('test');
        const D = G.dev(), S = D.S; S.enemies.length = 0; S.spT = 1e9;
        const e = D.spawnEnemy('randgeschuetz', x, S.p.y - 105); e.hp = e.maxhp = 1e6; D.update(1 / 60); e.ein = 1e6;
        lauf(D, 2.5, function (s) { setz(s, x, e.y0 + 105); s.p.inv = 1; s.p.heat = 0; });
        if (!(e.hp < e.maxhp)) fehl.push(id + ' x ' + Math.round(x));
        G.stop(); G.setTestMods([]);
      });
    });
    ok('X Randgeschütz: jede Waffenart trifft es von unten, links wie rechts' + (fehl.length ? ': ' + fehl.join(', ') : ''), !fehl.length);

    /* Angriff läuft ab oder fällt aus */
    const ab = function (was) { return flug(5, function (D, S, p) {
      setz(S, 60, 600); sys.druckStart.flanke(p); const e = kanone(S)[0], k0 = S.kills, seen = []; let linie = 0, erst = 0, h = p.hull + p.shield;
      lauf(D, 4.5, function (s, z) {
        setz(s, 60, 600); s.p.inv = 1; s.eb.forEach(function (b) { if (seen.indexOf(b) < 0) { seen.push(b); erst = erst || z; } });
        if (!linie && s.ebeams.length) linie = z;
        if (was === 'weg' && z > 1.1 && !e.dead) sys.damage(e, 1e6, false);
        if (was === 'eis' && z > 1 && z < 1.05) sys.chill(e, 1e6);
        if (was === 'blind' && z > 1 && z < 1.05) e.blind = s.t + 1.3;
      });
      return { e: e, n: seen.length, linie: linie, erst: erst, kills: S.kills - k0, geld: S.coins.length + S.credits, weg: kanone(S).length === 0, strahl: S.ebeams.length, ganz: p.hull + p.shield >= h };
    }); };
    const a = ab(''), w = ab('weg'), eis = ab('eis'), bl = ab('blind');
    ok('X Randgeschütz: erst sichtbar, dann Linie, dann Kette, danach zieht es ab', a.n === SP.DRUCK.kette && a.linie >= R.ein - 0.05 && a.erst - a.linie >= SP.ANSAGE.min.ziel - 0.03 && a.weg && a.kills === 0 && !a.geld);
    ok('X zerstört vor dem Feuern: kein Schuss, keine Linie, kleine Beute, kein Abschuss in der Bilanz', w.n === 0 && w.strahl === 0 && w.e.dead && w.geld > 0 && w.kills === 0);
    ok('X Eis und Blendung halten es auf, danach feuert es', eis.erst - a.erst > 0.4 && bl.erst - a.erst > 1 && eis.n > 0 && bl.n > 0);
    ok('X es rammt nicht: das Schiff darf dicht darunter und darüber', flug(3, function (D, S, p) {
      const e = D.spawnEnemy('randgeschuetz', 0, 500); D.update(1 / 60); e.ein = 1e6; const h = p.hull + p.shield; lauf(D, 1, function (s) { setz(s, 16, 500); }); return !e.dead && p.hull + p.shield >= h;
    }));
    /* drei Bahnen: jede hat ihr eigenes, zerstörbares Gerät */
    ok('X Zange: jede Bahn hat ihr eigenes Geschütz', flug(6, function (D, S, p) {
      setz(S, 200, 520); sys.druckStart.zange(p); const l = kanone(S); lauf(D, R.zange + 0.3, function (s) { s.p.inv = 1; }); const n = S.ebeams.length; sys.kill(l[0]); lauf(D, 0.1); return l.length >= 2 && n === l.length && S.ebeams.length === n - 1;
    }));
    /* Wer flanke und zange hat: nur Missionen 2, 4 und 5, höchstens halb so oft wie bis zum 26.12.2026 (alle 4,3 s und mehr), auch in Zusatzeinsätzen, Sondereinsätzen und im Endlosmodus (Platz im alten Zehnerplan) */
    const seite = function (d) { return !!d && d.art.some(function (a) { return a === 'flanke' || a === 'zange'; }); }, falsch = [], mit = [], stoer = []; let gejagt = 0;
    const pruef = function (L, nr, wo) { SP.stagesOf(L).concat(L).forEach(function (s) { const d = s.druck; if (!d) return; if (d.art.some(function (a) { return !sys.druckStart[a]; }) || (seite(d) && (nr > 5 || d.every < 8.6 || (d.boss && d.boss < 8.6)))) falsch.push(wo + ' ' + L.id); else if (seite(d) && mit.indexOf(wo + nr) < 0) mit.push(wo + nr); }); };
    LV.forEach(function (L, i) { pruef(L, i + 1, 'M'); }); SP.ZUSATZ.forEach(function (L) { pruef(L, 99, 'Z'); }); SP.ENDLOS_REIHE.forEach(function (L, i) { pruef(L, i + 1, 'E'); }); SP.EINSAETZE.forEach(function (z) { pruef(z.karte, z.m + 1, 'S'); });
    ok('X Geschütze vom Bildrand nur in den Missionen 2 bis 5 und selten, ab Mission 6 nirgends (' + mit.join() + ')' + (falsch.length ? ': ' + falsch.join(', ') : ''), !falsch.length && mit.join() === 'M2,M4,M5,E2,E3,S4');
    SP.missionen().forEach(function (L, idx) { SP.stagesOf(L).forEach(function (s, st) {
      if (!s.druck || seite(s.druck)) return;
      flug(idx, function (D, S, p) {
        S.L.druck = Object.assign({}, s.druck, { every: 1.5 }); S.t = 5; D.spawnEnemy('panzer', 200, 60);
        lauf(D, 20, function (s) { s.p.inv = 1; s.enemies.forEach(function (e) { e.hp = e.maxhp; if (!e.def.rand) { e.x = 200; e.y = 90; } }); if (s.ter.some(function (b) { return b.kind === 'lauer'; })) gejagt++; if (kanone(s).length || s.ebeams.some(function (b) { return b.style === 'thread'; })) stoer.push(L.id + ' ' + st); });
      });
    }); });
    ok('X ab Mission 6 kommt im Flug nur noch die Jagd, kein Geschütz vom Bildrand und kein Strahl von oben' + (stoer.length ? ': ' + stoer.slice(0, 5).join(', ') : ''), !stoer.length && gejagt > 0 && Object.keys(sys.druckStart).sort().join() === 'flanke,jagd,zange');
    /* Jagd ohne gezeichnete Linie: Der Gegner steht spätestens ab dem Einrasten still, dann kommt die ganze Kette; ein Boss bleibt nicht stehen */
    const kette = function (idx, boss) { return flug(idx, function (D, S, p) {
      const e = D.spawnEnemy('drone', 200, 90), r = { linie: 0, weg: 0, steht: 0, n: 0, erst: 0 }; setz(S, 90, 560); D.update(1 / 60); if (boss) e.boss = true; sys.druckStart.jagd(p); const b = S.ter[S.ter.length - 1]; let x = e.x, y = e.y; if (boss) return { b: b, halt: (b.t = b.warn, SP.game.TER.lauer.step(b, 0), e.boss = false, e.hold > S.t) };
      lauf(D, b.warn + 1.2, function (s) {
        p.inv = 1; e.hp = e.maxhp; if (s.ebeams.some(function (q) { return !q.stumm; })) r.linie++;
        if (!b.dead && b.t > b.warn - b.fest + 0.05) { r.steht++; r.weg += Math.abs(e.x - x) + Math.abs(e.y - y); } x = e.x; y = e.y;
        const n = s.eb.filter(function (q) { return q.look === 'schwer'; }).length; if (n && !r.erst) r.erst = b.t; r.n = Math.max(r.n, n);
      }); r.gut = !r.linie && r.steht > 15 && r.weg < 0.01 && r.n === SP.DRUCK.kette && r.erst >= b.warn; return r;
    }); }, jg = [1, 5, 10].map(function (i) { return kette(i); });
    ok('X Jagd zeichnet keine Linie: Der Gegner steht vor dem Schuss still und feuert dann die ganze Kette, ein Boss bleibt in Bewegung' + (jg.every(function (r) { return r.gut; }) ? '' : ': ' + JSON.stringify(jg)), jg.every(function (r) { return r.gut; }) && !kette(5, true).halt);
    ok('X Zielsuche nimmt nahe Gegner und Bosse vor dem Randgeschütz', flug(5, function (D, S) {
      const e = D.spawnEnemy('randgeschuetz', 0, 400), d = D.spawnEnemy('drone', 200, 300), r = sys.zielRang; const ohne = r(e, 100) === 400 && r(d, 100) === 100; S.boss = d; const mit = r(e, 100) === 1600; S.boss = null; return ohne && mit;
    }));
    ok('X ein Randgeschütz hält weder Boss noch Etappenende auf', flug(0, function (D, S) {
      S.bossSpawned = false; S.L.boss = 'goliath'; const e = D.spawnEnemy('randgeschuetz', 0, 300); D.update(1 / 60); e.ein = 1e6; lauf(D, 0.2); return !!S.boss;
    }));
    /* Engen: je Gang zwei Geschütze, die mit der Wand kommen, an ihr entlangfahren, abwechselnd schießen und am Ende einfahren */
    const enge = function (idx, d, was) { return flug(idx, function (D, S, p) {
      S.L.druck = { every: 1, boss: 1, art: ['flanke', 'zange'] }; S.terQ = [Object.assign({}, d, { t: 0, guns: [] })]; S.terI = 0; S.t = 5;
      const r = { paar: 0, oben: true, wand: true, sprung: false, zugleich: false, weich: true, max: 0, spaet: 0, prall: false, lagen: 0 }; let vor = {}, tot = 0;
      lauf(D, 60, function (s, z) {
        s.p.inv = 1; if (s.ter.some(function (b) { return b.kind === 'gang'; }) && s.enemies.some(function (e) { return e.def.rand && !e.enge && !e.dead; })) r.fremd = true;
        const l = s.enemies.filter(function (e) { return e.enge; }), leb = l.filter(function (e) { return !e.dead; }); r.max = Math.max(r.max, leb.length);
        if (z < 0.1) r.paar = Math.max(r.paar, leb.length);
        leb.forEach(function (e) {
          const v = vor[e.s]; if (v === undefined && e.y > 0) r.oben = false; if (v !== undefined && Math.abs(e.y - v) > 4) r.sprung = true;
          if (Math.abs(e.wand - e.x) > R.ragt + 21) r.wand = false; vor[e.s] = e.y;
        });
        Object.keys(vor).forEach(function (k) { if (!leb.some(function (e) { return e.s === +k; })) { const e = l0[k]; if (!tot && e.auf > 0.1) r.weich = false; delete vor[k]; } });
        const l0n = {}; leb.forEach(function (e) { l0n[e.s] = e; }); l0 = l0n;
        const an = leb.filter(function (e) { return e.linie && e.n > 0 && e.q < e.ein + e.warn + 0.5; }).length; if (an > 1) r.zugleich = true; r.lagen = Math.max(r.lagen, an);
        s.eb.forEach(function (b) { if (b.prall) r.prall = true; });
        if (was === 'eis' && z > 9 && z < 12) leb.forEach(function (e) { e.haltT = 1; sys.chill(e, 1e6); });
        if (was === 'tot' && !tot && leb.length === 2 && leb.every(function (e) { return !e.zu; }) && z > 8) { leb.forEach(function (e) { sys.damage(e, 1e7); }); tot = z; }
        if (tot && z > tot + 3 && s.ter.some(function (b) { return b.wache && !b.ruhe; })) r.spaet = Math.max(r.spaet, s.eb.length);
      });
      r.leer = !S.enemies.some(function (e) { return e.def.rand && !e.dead && e.enge; }); return r;
    }); };
    let l0 = {}; const schlecht = []; let gaenge = 0;
    SP.missionen().forEach(function (L, idx) { SP.stagesOf(L).forEach(function (s) { (s.terrain || []).forEach(function (d) {
      if (d.kind !== 'gang') return; if (R.enge.missionen.indexOf(L.id) < 0) { const n = enge(idx, d, ''); if (n.max) schlecht.push(L.id + ' hat Randgeschütze'); return; } gaenge++; const r = enge(idx, d, ''), q = enge(idx, d, 'tot'), x = enge(idx, d, 'eis');
      if (r.paar !== 2 || r.max !== 2 || !r.oben || !r.wand || r.sprung || r.zugleich || !r.lagen || !r.weich || r.prall || r.fremd || !r.leer) schlecht.push(L.id + ' ' + JSON.stringify(r));
      if (q.spaet) schlecht.push(L.id + ' schießt nach dem Abschuss'); if (!x.wand || !x.leer) schlecht.push(L.id + ' eingefroren');
    }); }); });
    ok('X Engen: zwei Geschütze kommen mit der Wand, schießen nie zugleich, keins springt oder verschwindet; zerstört herrscht Ruhe' + (schlecht.length ? ': ' + schlecht.join(' | ') : ''), gaenge >= 1 && !schlecht.length);
    ok('X in der Enge so zäh wie ein Elitegegner, in der Wand nicht angreifbar, Sog und Rückstoß bewegen es nicht', flug(6, function (D, S, p) {
      setz(S, 60, 600); sys.druckStart.flanke(p); const e = kanone(S)[0]; lauf(D, 0.2); sys.damage(e, 1e6); const zu = !e.dead && sys.zielRang(e, 1) === Infinity; lauf(D, 0.7); const x = e.x, h = e.hp; sys.damage(e, 1); const auf = e.hp < h && !e.zu;
      const elite = SP.ENEMIES.schuetze.hp * SP.ARMS.elite.hp, z = e.def.hp * R.enge.leben; return zu && auf && Math.abs(e.x - x) < 0.5 && z > elite * 0.8 && z < elite * 1.3;
    }));
    ok('X Bild ohne Dauer: Randgeschütze und wilde Waffen bleiben heil', flug(6, function (D, S, p) {
      setz(S, 60, 600); sys.druckStart.flanke(p); const e = kanone(S)[0]; D.update(0); D.update(1 / 60); D.update(0); return isFinite(e.x + e.y + e.ang + e.auf + e.hp);
    }));
    /* Wandgeschütze: die Wand darunter ragt nicht weiter in den Gang als ihr Sockel (Spiegelgassen: dort treffen Abpraller) */
    const zu = [];
    SP.missionen().forEach(function (L) { SP.stagesOf(L).forEach(function (s) { (s.terrain || []).forEach(function (d) {
      if (d.kind === 'gang' && !d.spiegel) (d.guns || []).forEach(function (g) { const k = g[1] === 'l' ? 0 : 1; if (g[0] > 0 && d.walls[g[0] - 1][k] > d.walls[g[0]][k] + 0.03) zu.push(L.id + ' ' + g.join('')); });
    }); }); });
    ok('X kein Wandgeschütz steht in einer Nische, in die kein Schuss von unten kommt' + (zu.length ? ': ' + zu.join(', ') : ''), !zu.length);
    /* Lenkende Gegnergeschosse (SP.ARMS.lenk): Wer stehen bleibt, wird getroffen; wer rechtzeitig zur Seite fliegt, schüttelt sie ab –
       auch das trägste Schiff ohne Ausbau. start = Versatz des Schusses, weg = Sekunden vor dem Einschlag, in denen das Schiff losfliegt */
    const A = SP.ARMS, traeg = Object.keys(SP.SHIPS).reduce(function (a, b) { return SP.SHIPS[b].speed < SP.SHIPS[a].speed ? b : a; });
    const schuss = function (idx, id, weg, lenkt, versatz) {
      SP.resetSave(); SP.save.unlocked = LV.length; SP.newShip(traeg); SP.save.ship = traeg; G.start(idx); const D = G.dev(), S = D.S, p = S.p;
      S.queue.length = 0; S.qi = 0; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; S.L = Object.assign({}, S.L, { druck: null });
      setz(S, W / 2, 560); D.update(1 / 60); S.eb.length = 0; S.enemies.length = 0; p.inv = 0;
      const x0 = p.x, w = SP.buildWeapon(id + ':' + Math.min(9, idx)), h = p.hull + p.shield; sys.salvo(w, x0 + versatz, 60, Math.PI / 2, { n: 1, lenkt: lenkt });
      let los = false, voll = true;
      for (let i = 0; i < 240 && S.eb.length; i++) { const b = S.eb[0], v = Math.sqrt(b.vx * b.vx + b.vy * b.vy); if (weg && Math.abs(p.y - b.y) / v < weg) los = true; p.keyMode = false; p.tx = los ? x0 + 130 : x0; p.ty = 560; D.update(1 / 60); if (p.hull + p.shield < h - 0.01) { voll = false; break; } }
      G.stop(); return voll;
    };
    const zaeh = [], lasch = [];
    [['blase_drohne', 1]].concat(A.lenk.waffen.map(function (id) { return [id, A.lenk.ab - 1]; })).forEach(function (q) { for (let idx = q[1]; idx < LV.length; idx++) {
      if (!schuss(idx, q[0], 0.65, true, 0)) zaeh.push(q[0] + ' M' + (idx + 1));
      if (schuss(idx, q[0], 0, true, 60)) lasch.push(q[0] + ' M' + (idx + 1));
    } });
    ok('X lenkende Gegnergeschosse: rechtzeitiges Ausweichen schüttelt sie ab, auch mit dem trägsten Schiff' + (zaeh.length ? ': ' + zaeh.join(', ') : ''), !zaeh.length);
    ok('X lenkende Gegnergeschosse treffen, wer stehen bleibt; ohne Lenken ginge der Schuss vorbei' + (lasch.length ? ': ' + lasch.join(', ') : ''), !lasch.length && schuss(6, 'frostkugel', 0, false, 60));
    /* Treffergrenze (SP.trefferGrenze): gilt für den ganzen Verlust, auch wenn ein Strahl den Schild stärker zehrt oder die Railgun an ihm vorbeigeht */
    const ueber = [], traege = [];
    LV.forEach(function (L, i) { [null, { style: 'laser' }, { rail: true, style: 'rail' }].forEach(function (src, k) {
      SP.resetSave(); SP.save.unlocked = LV.length; G.start(i); const D = G.dev(), S = D.S, p = S.p; D.update(1 / 60); p.inv = 0; const voll = p.hull + p.shield; sys.hurt(1e6, src, 0, 1);
      const weg = (voll - p.hull - p.shield) / (S.st.hull + S.maxShield); if (weg > SP.trefferGrenze(S.stufe) + 0.001 || weg < 0.9 * SP.trefferGrenze(S.stufe) || p.dead) ueber.push(L.id + ' ' + k + ' ' + weg.toFixed(2));
      if (!k) [150, 200, 260, 320].forEach(function (v) { const b = sys.eShot(100, 100, 0, sys.grundTempo(v), {}); if (b.vx > v + 0.5 || b.vx < v * 0.75) traege.push(L.id + ' ' + v + ' ' + b.vx.toFixed(0)); }); G.stop();
    }); });
    ok('X kein Treffer nimmt mehr als die Treffergrenze seiner Stufe, auch Strahl und Railgun nicht; sie liegt höchstens bei 45 %' + (ueber.length ? ': ' + ueber.join(', ') : ''), !ueber.length && SP.LEVELS.every(function (L) { return SP.trefferGrenze(L.stufe) <= 0.45; }));
    ok('X Geschossreihen der Bosse kommen nie früher an als angegeben' + (traege.length ? ': ' + traege.join(', ') : ''), !traege.length);
    const vorher = [1, 1.07, 1.09, 1.1, 1.12, 1.14, 1.14, 1.14, 1.14, 1.14], mehr = [1.05, 1.05, 1.1, 1.1, 1.1, 1.1, 1.1, 1.15, 1.15, 1.15];
    ok('X Geschosstempo gegenüber früher: +5 % in M1 und M2, +10 % in M3 bis M7, +15 % ab M8', mehr.every(function (m, i) { return Math.abs(SP.ENEMY_SHOT_SPEED * SP.foe('tempo', i + 1) / (1.595 * vorher[i]) - m) < 0.005; }));
    ok('X lenkende Waffen feuern höchstens zwei Geschosse je Salve und werden im Lauf der Kampagne getragen', A.lenk.waffen.every(function (id) { return SP.buildWeapon(id + ':9').count <= 2; }) && [4, 5, 6, 7, 8, 9].every(function (i) { return Object.keys(A.carry[i]).some(function (t) { return A.carry[i][t].slice(1).some(function (k) { return A.lenk.waffen.indexOf(k.split(':')[0]) >= 0; }); }); }));
    SP.resetSave();
  });
})();
