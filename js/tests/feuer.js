/* Selbsttest Gegnerfeuer (?selftest=1): Feld feuer der Mission oder Etappe (js/data/umbau.js), Schussdichte von Mission 1 und 2, fester erster Fund, kein Einbau loser Bausteine.
   SP.feuerProbe fliegt eine Etappe ohne eigene Waffen bis zum Wächter oder Boss und zählt mit. t = { ok }. */
(function () {
  'use strict';
  const SP = window.SP;
  const saat = function (n) { n >>>= 0; return function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; }; };
  /* Ergebnis je Minute: { gegner, schuesse, stumm: Anteil ohne Kamikaze, der nie feuert, zugleich: im Mittel im Bild } */
  SP.feuerProbe = function (idx, st, samen) {
    const G = SP.game, V = SP.gfx.view, rng = SP.rng, hv = V.H, da = new Map(), eb = new WeakSet(); let n = 0, k = 0, bild = 0; SP.rng = saat(samen);
    try {
      G.start(idx, st); V.H = 760; const D = G.dev(), S = D.S; S.weapons = []; S.wings = []; S.druck = null;
      for (; k < 60 * 75 && !S.boss && !S.guard && !S.ended; k++) {
        S.p.inv = 1; S.p.hull = S.st.hull; S.p.x = S.p.tx = 200 + 120 * Math.sin(k / 90); S.p.y = S.p.ty = V.H - V.bot - 60;
        const vor = new Map(); S.enemies.forEach(function (e) { vor.set(e, [e.fireT, e.arm ? e.arm.t : 0]); }); D.update(1 / 60);
        S.enemies.forEach(function (e) {
          if (e.boss || e.guard || e.def.mech || e.def.solid || e.def.rand) return; if (!da.has(e)) da.set(e, 0); if (!e.dead && e.y > 0 && e.y < V.H) bild++;
          const q = vor.get(e); if (q && (e.fireT > q[0] + 0.05 || (e.arm && e.arm.t > q[1] + 0.05))) da.set(e, da.get(e) + 1);
        });
        S.eb.forEach(function (b) { if (!eb.has(b)) { eb.add(b); n++; } });
      }
    } finally { G.stop(); SP.rng = rng; V.H = hv; }
    let kann = 0, nie = 0; da.forEach(function (z, e) { if (e.type === 'kamikaze') return; kann++; if (!z) nie++; });
    return { gegner: 3600 * da.size / k, schuesse: 3600 * n / k, stumm: nie / kann, zugleich: bild / k };
  };
  (SP.selftests = SP.selftests || []).push(function feuer(t) {
    const ok = t.ok, merk = SP.exportSave(), ro = SP.saveReadonly, aktiv = SP.KAMPAGNE.aktiv; SP.saveReadonly = true;
    try {
      SP.kampagneAufstellen(2); SP.resetSave(); SP.save.unlocked = 11; const M1 = SP.missionIdx('truemmer'), M2 = SP.missionIdx('nebel'), pr = function (r) { return Math.round(r.schuesse) + '/min, stumm ' + Math.round(100 * r.stumm) + ' %'; };
      const mittel = function (idx, st) { const l = [82, 159, 236].map(function (n) { return SP.feuerProbe(idx, st, n); }), r = {}; Object.keys(l[0]).forEach(function (k) { r[k] = l.reduce(function (a, x) { return a + x[k]; }, 0) / l.length; }); return r; };   // eine Reihe allein schwankt um 15 %
      const a = mittel(M1, 0), b = mittel(M2, 0), c = mittel(M2, 1), e2 = SP.stageLevel(SP.LEVELS[M2], 1);
      ok('FE Mission 1: fast jeder Gegner außer den Kamikaze feuert (' + pr(a) + ')', a.stumm < 0.25 && a.schuesse > 120);
      ok('FE Mission 2: die erste Etappe (' + pr(b) + ') liegt ungefähr bei der zweiten (' + pr(c) + ')', b.stumm < 0.25 && b.schuesse > 0.72 * c.schuesse && b.schuesse < 1.15 * c.schuesse && !e2.feuer);
      ok('FE Kamikaze feuern nie, und das Feuer gilt nur in seiner Etappe', [SP.LEVELS[M1].feuer, SP.stageLevel(SP.LEVELS[M2], 0).feuer].every(function (f) { return f && !f.kamikaze && f.drone; }) && !SP.ENEMIES.drone.fire);

      /* ---------- Funde ---------- */
      const frei = function () { SP.resetSave(); SP.save.slots[1] = null; };   // die Startwaffen belegen sonst beide Plätze
      frei(); const liste = SP.LEVELS[M1].funde[0], f1 = SP.festerFund(liste); SP.act.collectWeapon(f1.id, f1.lvl);
      ok('FE Erster Fund in Mission 1 ist eine Waffe, die allein schießt und keine Startwaffe ist (' + liste.join(', ') + '), solange man keine solche hat', liste.every(function (id) { return SP.istWaffe(id) && SP.START_GEAR.indexOf(id + ':1') < 0 && !SP.MODULES[id].m.charge && SP.buildWeapon(id + ':1').dps > 0; }) && SP.save.slots.indexOf(f1.id + ':1') >= 0 && SP.festerFund(liste) === null);
      frei(); const roh = SP.act.collectWeapon('licht', 1), voll = SP.save.slots.indexOf('licht:1') < 0 && SP.save.inv['licht:1'] === 1, hand = SP.act.equip('licht:1');
      ok('FE Lose Bausteine landen im Lager; einbauen lassen sie sich nicht, auch nicht von Hand', roh.ok && !roh.equipped && voll && !hand.ok && hand.why === 'teil' && SP.save.slots.indexOf('licht:1') < 0);
    } finally { SP.kampagneAufstellen(aktiv); SP.importSave(merk); SP.saveReadonly = ro; }
  });
})();