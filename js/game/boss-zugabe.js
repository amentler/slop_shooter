/* Beigaben der Bosse in den umgebauten Missionen (Werte: SP.ZUGABE in js/data/umbau.js, Bild: js/gfx/boss-zugabe.js). Der Boss selbst bleibt, wie er ist
   (js/game/bosses.js, bosses-more.js); nach seinem Zug kommt hier dazu, was die Mission lehrt. Nur mit L.zugabe, also nie im Endlosmodus.
     Goliath    trägt Treibstofftanks neben den Türmen; explodiert einer dort, schadet das ihm deutlich und der Turm steht still. Sonst lässt er ihn fallen
     Hydra      der mittlere Kopf taucht ab und beißt auf markierter Bahn von unten zu; danach steht er offen da und nimmt mehr Schaden
     Leviathan  die Rippen öffnen und schließen im Takt; durch die Lücke trifft man sein Herz
     Arachne    spinnt Mauern zwischen sich und das Schiff
   Kopf und Herz sind Gegner (Typ bosskopf, bossherz) mit e.von = Boss: Was sie trifft, trifft mit dem Faktor mal den Boss. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, AI = G.BOSS_AI, Z = SP.SIZE.boss, Q = SP.ZUGABE;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  Object.assign(SP.ENEMIES, {
    bosskopf: { name: 'Hydra Head', hp: 60, r: 20, speed: 0, ai: 'bossteil', credits: 1, color: '#3dff8a', solid: 'teil', mech: true, rang: 0.5 },
    bossherz: { name: 'Exposed Heart', hp: 60, r: 20, speed: 0, ai: 'bossteil', credits: 1, color: '#ff6a8a', solid: 'teil', mech: true, rang: 0.5 }
  });
  /* Ohne Boss (Prüfungen, die jeden Gegner einzeln stellen) treibt ein Teil wie jeder andere nach unten */
  G.AI.bossteil = function (e, dt) { const b = e.von; if (b) { if (b.dead) e.dead = e.gone = true; } else { e.y += 50 * dt; if (e.y > V.H + 40) e.dead = e.gone = true; } };
  const treffer = function (e, d) { if (!e.von) return d; if (!e.von.dead) sys.damage(e.von, d * e.mal); return 0; };
  SP.ENEMIES.bosskopf.treffer = SP.ENEMIES.bossherz.treffer = treffer;
  SP.ENEMIES.bossherz.nah = function () { };   // sitzt im Leib: Dort gilt schon die Berührung des Bosses
  SP.ENEMIES.bosskopf.nah = function (e) {   // Kopf und Hals: ein Treffer je Biss
    const S = G.S, p = S.p; if (!e.von || e.traf || p.dead || S.over || p.inv > 0 || p.skill === 'phase' || p.skill === 'schild') return;
    const r = 9 * SP.SIZE.ship; if (!sys.near(e, p.x, p.y, r) && !(p.y > e.y && Math.abs(p.x - e.x) < 11 + r)) return;
    e.traf = true; sys.hurt(Q.hydra.dmg * S.L.dmgMul, { wer: 'Hydra Bite', hit: { push: 1 } }, p.x < e.x ? -1 : 1, -0.4);
  };
  function teil(e, typ, x, y, mal) { const o = sys.spawnBrood(typ, x, y); o.von = e; o.mal = mal; o.z = Z; o.mvx = o.mvy = 0; return o; }

  const ZU = {
    goliath: function (e, dt, S, q) {
      if (!e.last2) { e.last2 = [{}, {}]; e.fassT = q.ab; e.fassI = 0; }
      const ort = function (i) { return [e.x + (i ? 80 : -80) * Z, e.y + 44 * Z]; };
      e.last2.forEach(function (k, i) {
        const T = e.tur[i];
        if (k.lahm > 0) {   // Turm steht still, bis die Mannschaft ihn wieder flott hat
          k.lahm -= dt; T.on = false; T.chg = 0; T.n = 0; k.funk = (k.funk || 0) - dt;
          if (k.funk <= 0) { k.funk = 0.3; FX.part(FX.SPARK === undefined ? FX.SHARD : FX.SPARK, e.x + (i ? 58 : -58) * Z, e.y, (SP.util.rand(-60, 60)), -40, 0.5, { drag: 2, r0: 4, r1: 1, c: '#ffb03d', sh: 3 }); }
        }
        T.lahm = k.lahm > 0;
        const o = k.e; if (!o) return;
        if (o.dead) {   // am Turm explodiert, auch wenn ein anderes Fass es mitgerissen hat
          k.e = null; if (T.dead) return;
          k.lahm = q.lahm; T.a = Math.PI / 2; FX.text(e.x + (i ? 58 : -58) * Z, e.y - 34, 'TURRET DOWN', '#ffe9a8', 2); return;
        }
        const p = ort(i); o.x = p[0]; o.y = p[1]; if (o.lunte > 0) return;
        k.t -= dt; o.los = k.t < q.warn;
        if (k.t <= 0 || T.dead) {   // niemand hat es abgeschossen: Es fällt dorthin, wo das Schiff gerade ist
          const zeit = Math.max(1, (S.p.y - o.y) / q.tempo); o.los = false; o.seitwaerts = cap((S.p.x - o.x) / zeit, -q.quer, q.quer); k.b.w.tempo = q.tempo; o.wucht = { schaden: SP.MECH.tank.schaden, eigen: q.eigen }; o.faellt = true; k.e = null;   // im Fall schadet es Goliath nur noch wie ein gewöhnlicher Tank
        }
      });
      if ((e.fassT -= dt) > 0) return;
      const i = [e.fassI, 1 - e.fassI].filter(function (i) { return !e.tur[i].dead && !e.last2[i].e; })[0]; if (i === undefined) return;
      e.fassT = q.alle; e.fassI = 1 - i;
      const p = ort(i), o = sys.spawnEnemy('tank', p[0], p[1]), k = e.last2[i]; o.z = 1; o.r = o.R = o.def.r; o.lunte = 0; o.brood = true; o.host = { kind: 'tank' }; o.wucht = q; k.e = o; k.t = q.halt;
      k.b = { kind: 'tank', w: { tempo: 0 }, t: 0, liste: [], l: [o], knall: [], traf: false, frei: true }; S.ter.push(k.b); FX.ring(p[0], p[1], 34, '#ffb08a', 0.4);
    },

    hydra: function (e, dt, S, q) {
      const h = e.heads[1]; if (e.bissT === undefined) e.bissT = q.ab;
      const b = e.unten;
      if (!b) {
        if ((e.bissT -= dt) > 0 || h.st || S.p.dead) return;   // erst wenn der mittlere Kopf nichts anderes vorhat
        const x = cap(S.p.x, 40, W - 40), vor = sys.ansage(e, q.vor, 'voll');
        e.unten = { t: 0, x: x, vor: vor, o: null }; h.dead = h.weg = true;
        sys.eBeam({ style: 'mark', color: e.def.color, half: 22 * Z, warn: vor, fire: 0, len: V.H * q.hoch + 30, x: x, y: V.H, a: -Math.PI / 2, src: e }); sys.ansageTon(vor);
        return;
      }
      if (e.phaseB !== e.phase) { if (e.phaseB) b.t = Math.max(b.t, b.vor + 0.35 + q.halt); e.phaseB = e.phase; }   // Phasenwechsel räumt das Feld
      b.t += dt; const u = b.t - b.vor, ziel = V.H * (1 - q.hoch), tief = V.H + 40;
      if (u >= 0 && !b.o) { b.o = teil(e, 'bosskopf', b.x, tief, q.mal); b.o.r = b.o.R = 20; SP.audio.play('boomBig', { vol: 0.5 }); S.shake = Math.max(S.shake, 6); }
      if (b.o) {
        const k = u < 0.28 ? u / 0.28 : u < 0.28 + q.halt ? 1 : 1 - (u - 0.28 - q.halt) / 0.55; b.o.y = tief + (ziel - tief) * cap(k * (2 - k), 0, 1); b.o.maul = u < 0.28 ? 1 : 0.35; b.o.offen = u > 0.28 && u < 0.28 + q.halt;
        if (u > 0.45) b.o.traf = b.o.traf || u > 0.28 + q.halt;
      }
      if (u > 0.28 + q.halt + 0.55) { if (b.o && !b.o.dead) b.o.dead = b.o.gone = true; e.unten = null; e.bissT = q.alle - 1.5 * (e.phase - 1); h.dead = h.weg = false; h.st = 0; h.y = 20; }
    },

    leviathan: function (e, dt, S, q) {
      if (!e.herz) { e.herz = teil(e, 'bossherz', e.x, e.y, q.mal); e.rippe = 0; e.rippT = 1.5; e.offen = false; }
      e.rippT -= dt; if (e.rippT <= 0) { e.offen = !e.offen; e.rippT = e.offen ? q.offen : q.zu; if (e.offen) SP.audio.play('ansage', { d: 0.4, vol: 0.3 }); }
      e.rippe = cap(e.rippe + (e.offen ? dt : -dt) / q.fahrt, 0, 1);
      const s = e.seg[1], o = e.herz; o.x = s.X; o.y = s.Y; o.dreh = s.a; o.offen = e.rippe; o.zu = e.rippe < 0.6; o.r = o.R = s.r * 0.9 * Z + 7;
      if (e.st === 0 && e.w) e.t1 -= dt * q.eile;   // Ausgleich für die selteneren Geschütze am Rand: seine eigenen Angriffe folgen dichter, die Ansagen bleiben gleich lang
    },

    arachne: function (e, dt, S, q) {
      if (e.wandT === undefined) e.wandT = q.ab;
      if ((e.wandT -= dt) > 0 || e.aimK > 0 || e.spin > 0 || S.ter.some(function (b) { return b.kind === 'mauer'; })) return;
      e.wandT = q.alle; const vor = SP.MECH.mauer.warn;
      for (let s = -1; s <= 1; s += 2) sys.eBeam({ style: 'mark', color: e.def.color, half: 1.4, warn: vor, fire: 0, src: e, at: function (b) { const dx = (s < 0 ? 0 : W) - e.x, dy = -e.y; b.x = e.x; b.y = e.y - 30 * Z; b.a = Math.atan2(dy, dx); b.len = Math.sqrt(dx * dx + dy * dy); } });
      FX.ring(e.x, e.y - 30 * Z, 60, e.def.color, 0.5); sys.baustein({ kind: 'mauer', stufe: 1, tempo: 55 }); e.t3 = Math.max(e.t3, 5);   // kein Netz, solange die Mauer im Weg ist
    }
  };
  Object.keys(ZU).forEach(function (id) {
    const alt = AI[id];
    AI[id] = function (e, dt) { alt(e, dt); const S = G.S; if (S.L.zugabe && e.arr && !e.dead && !S.over) ZU[id](e, dt, S, Q[id]); };
  });

  /* Simulations-Pilot: aus der Bahn des Bisses und weg vom Kopf */
  const kosten = G.huelle('umfeldCost', function (x, y, wach) {
    let c = kosten(x, y, wach); const b = G.S.boss && G.S.boss.unten;
    if (b && b.t > (wach ? 0.2 : 0.5) && !(b.o && b.o.traf)) { const d = Math.abs(x - b.x); if (d < 42) c += 40 + (42 - d); }
    return c;
  });
})();
