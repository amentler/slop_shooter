/* Selbsttest der Seitengeschütze im Bosskampf (js/game/druck-boss.js): beim ersten Auftauchen nicht zu zerstören, Schaden bleibt, spätestens beim dritten Mal erledigt und dann für den Rest
   des Kampfes fort; sind alle fort, kommt nichts mehr von der Seite. Gilt für jeden Boss, dessen Mission sie einsetzt. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function druckboss(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, B = SP.DRUCK_BOSS, V = SP.gfx.view, W = V.W, keep = SP.exportSave(), ro = SP.saveReadonly; SP.saveReadonly = true; SP.resetSave(); SP.save.unlocked = SP.LEVELS.length;
    const flug = function (idx, druck, f) {
      return SP.withRng(11, function () {
        const L = SP.missionen()[idx]; G.start(idx, SP.stagesOf(L).length - 1); const D = G.dev(), S = D.S; S.queue.length = 0; S.qi = 0; S.terQ = []; S.terI = 0; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; const art = S.L.druck; S.L = Object.assign({}, S.L, { druck: druck ? art : null }); S.mechB = null; S.bossSpawned = true; sys.spawnBoss();
        try { return f(D, S, S.p); } finally { G.stop(); }
      });
    };
    const lauf = function (D, sek, je) { for (let i = 0; i < sek * 60; i++) { const S = D.S, p = S.p; p.inv = 1; p.touchT = 0; p.hull = S.st.hull; if (S.boss) S.boss.hp = S.boss.maxhp; if (je) je(S, i / 60); D.update(1 / 60); } };
    const da = function (S) { return S.enemies.filter(function (e) { return e.platz && !e.dead; }); }, idx = SP.missionIdx('zitadelle');

    /* ein Platz, von Hand gerufen: Auftritt für Auftritt */
    const r = flug(idx, false, function (D, S, p) {
      lauf(D, 3); const l = [], ziel = function () { p.x = p.tx = 60; p.y = p.ty = V.H - V.bot - 90; };
      const auftritt = function (schlag) { ziel(); const an = sys.druckStart.flanke(p) !== false, e = da(S)[0], q = e && e.platz, a = { an: an, vor: q ? q.hp : -1, eb: 0, bild: e ? e.hp / e.maxhp : 0 }; S.eb.length = 0; const n0 = new Set();
        lauf(D, 4.6, function (s) { ziel(); if (schlag && e && !e.dead && !e.zu) for (let i = 0; i < 6; i++) sys.damage(e, e.maxhp * 0.2, false); s.eb.forEach(function (b) { if (b.look === 'schwer') n0.add(b); }); }); a.eb = n0.size; a.nach = q ? q.hp : -1; a.tot = !!(q && q.tot); a.s = q && q.s; a.weg = !da(S).length; return a; };
      l.push(auftritt(false)); l.push(auftritt(true)); l.push(auftritt(true)); const wrack = S.ter.filter(function (b) { return b.kind === 'randwrack'; }), w = wrack.length === 1 && Math.abs(wrack[0].x - (l[2].s < 0 ? 0 : W)) < 1 && !sys.terrainHit(l[2].s < 0 ? 6 : W - 6, wrack[0].y, 8); SP.gfx.render();
      const mehr = []; for (let i = 0; i < 2 * (B.plaetze.length - 1); i++) mehr.push(auftritt(true)); S.L.druck = { every: 1e9, boss: 1e9, art: ['flanke'] }; const leer = [sys.druckStart.flanke(p), sys.druckStart.zange(p), sys.druckStart.jagd(p)], pause = sys.druckPause(); const alt = S.raender; S.boss = Object.assign({}, S.boss); sys.druckPause(); const neu = S.raender !== alt && S.raender.l.every(function (q) { return !q.tot && q.hp === 1; }) && S.ter.every(function (b) { return b.kind !== 'randwrack' || b.dead; });
      return { l: l, w: w, mehr: mehr, leer: leer, pause: pause, neu: neu, n: B.plaetze.length };
    });
    const l = r.l; ok('X Seitengeschütz: unbeschossen feuert es seine Kette und behält das Leben; ' + JSON.stringify(l), l[0].an && l[0].eb === B.kette && l[0].nach === 1 && l[0].weg);
    ok('X beim ersten Beschuss nicht zu zerstören: es zieht sich angeschlagen zurück, sein Angriff fällt aus', l[1].an && !l[1].tot && Math.abs(l[1].nach - (1 - B.auftritt)) < 0.01 && !l[1].eb && l[1].weg);
    ok('X es kommt mit demselben Schaden wieder und fällt dann; an seiner Stelle bleibt eine ausgebrannte Luke, die nichts aufhält', l[2].an && Math.abs(l[2].bild - l[1].nach) < 0.01 && l[2].tot && r.w);
    ok('X nach zwei Auftritten unter Beschuss ist jeder Platz erledigt; dann kommt nichts mehr von der Seite, der Boss selbst schießt weiter', r.mehr.every(function (a) { return a.an; }) && r.leer[0] === false && r.leer[1] === false && r.leer[2] !== false && r.pause === B.allein);
    ok('X ein neuer Boss bringt neue Plätze', r.neu);
    ok('X ohne Seitengeschütze (ab Mission 6) bleibt der Abstand der Jagd im Bosskampf unverändert', flug(SP.missionIdx('guertel'), true, function (D, S) { return sys.druckPause() === 1 && !S.raender; }));

    /* echter Ablauf in jeder Mission, deren Boss sie hat: 60 s, jedes Geschütz wird mäßig beschossen */
    const liste = [], schlecht = [], selten = [];
    SP.missionen().forEach(function (L, i) {
      const st = SP.stagesOf(L), d = st[st.length - 1].druck; if (!L.boss || !d || !d.boss || !d.art.some(function (a) { return a === 'flanke' || a === 'zange'; })) return; liste.push(L.id + ':' + L.boss);
      const q = flug(i, true, function (D, S, p) {
        const g = new Map(); let auf = 0, fremd = 0; lauf(D, 75, function (s, z) { p.x = p.tx = 200 + 150 * Math.sin(z / 3); p.y = p.ty = V.H - V.bot - 90; s.enemies.forEach(function (e) { if (e.def.rand && !e.platz && !e.enge) fremd++; }); da(s).forEach(function (e) { if (!g.has(e)) { g.set(e, 1); auf++; } if (!e.zu) sys.damage(e, e.maxhp * 0.012, false); }); });
        return { auf: auf, fremd: fremd, oft: S.raender ? Math.max.apply(null, S.raender.l.map(function (q) { return q.n; })) : 0, rest: S.raender ? S.raender.l.filter(function (q) { return !q.tot; }).length : 9 };
      });
      if (q.auf < 3) selten.push(L.boss + ' ' + q.auf);   // Hydra steht dafür zu hoch im Feld, Fenris ist meist aus dem Bild: dort setzt der Druck seit jeher aus (sys.druck)
      if (q.fremd || q.oft > 3 || (q.auf >= 3 && q.rest)) schlecht.push(L.id + ' ' + JSON.stringify(q));
    });
    ok('X in jeder Mission mit Seitengeschützen (' + liste.join(', ') + ') sind sie nach 75 s unter Beschuss alle fort, jedes nach zwei bis drei Auftritten; selten: ' + selten.join(', ') + (schlecht.length ? ': ' + schlecht.join(' | ') : ''), liste.length - selten.length >= 1 && !schlecht.length);
    SP.importSave(keep); SP.saveReadonly = ro;
  });
})();
