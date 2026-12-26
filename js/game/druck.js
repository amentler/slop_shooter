/* Druck (MISSIONEN.md 3.8): die Jagd – ab und zu zielt neben den Wellen ein Gegner im oberen Feld oder der Boss mit Vorhalt auf das Schiff und feuert eine Kette.
   Eine Mission bekommt sie über das Feld druck (SP.LEVELS, je Etappe überschreibbar): { every: Sekunden zwischen zwei Angriffen,
   boss: dasselbe im Bosskampf (fehlt er: keiner), art: ['jagd'] }. Werte: SP.DRUCK (js/data/balance.js). Eine Art, die START nicht kennt, bleibt still.
   Geschütze vom Bildrand (flanke, zange) und senkrechte Strahlen von oben (peilung) gibt es seit dem 26.12.2026 nicht mehr.
   Alles ist vorher zu sehen: Grundzeit SP.DRUCK.warn (ab Mission 7 spaet.warn), gekürzt nach SP.ANSAGE; danach folgt die Linie dem Schiff nicht mehr.
   Hier stehen auch die Randgeschütze (Gegnertyp randgeschuetz) an den Wänden der Engen von Mission 4 (sys.engeStart). Eis, Elektro und Blendung halten ihre Uhr an. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, Q = SP.DRUCK, K = G.TER;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* Winkel von (x, y) auf die Stelle, an der das Schiff sein wird, wenn ein Geschoss mit Tempo v ankommt (höchstens Q.vor Sekunden voraus) */
  sys.vorhalt = function (x, y, v) {
    const p = G.S.p, dx = p.x - x, dy = p.y - y, t = Math.min(Q.vor, Math.sqrt(dx * dx + dy * dy) / v);
    return Math.atan2(cap(p.y + p.vy * t, V.H * 0.4, V.H - V.bot) - y, cap(p.x + p.vx * t, 14, W - 14) - x);
  };
  const tempo = function () { return Q.v * sys.shotV(); };
  function rand(y) {   // linker und rechter Rand auf Höhe y, im Gang die Wände
    for (const b of G.S.ter) if (b.kind === 'gang') { const g = sys.gangAt(b, y); if (g) return g; }
    return [0, W];
  }
  const zeit = function (art) { const z = G.S.stufe > Q.spaet.ab ? Q.spaet : Q; return { warn: sys.ansage(null, z.warn, art), fest: z.fest }; };   // Ansage und Stillstand der Linie je Mission
  const put = function (o) { G.S.ter.push(Object.assign({ t: 0, k: 0, frei: true, warn: zeit().warn, fest: zeit().fest }, o)); };
  const linie = function (b) { sys.eBeam({ style: 'mark', color: '#ff9ab0', half: 1.4, warn: b.warn, fire: 0, x: b.x, y: b.y, a: b.a, at: function (m) { m.x = b.x; m.y = b.y; m.a = b.a; return !b.dead; } }); };

  function geschuetz(s, y, o) {
    const e = sys.spawnEnemy('randgeschuetz', s < 0 ? -20 : W + 20, y);
    e.brood = true; return Object.assign(e, { s: s, y0: y, ang: s < 0 ? 0 : Math.PI, q: 0, ein: e.def.rand.ein, warn: zeit().warn, fest: zeit().fest, n: Q.kette, kette: Q.kette, nt: 0, auf: 0, zu: true }, o);
  }
  /* Engen (Gelände gang) der Missionen in enge.missionen: je Seite ein Geschütz, das mit der Wand von oben ins Bild kommt, dann auf seiner Höhe bleibt und an der Wand entlangfährt.
     Beide schießen abwechselnd, nie zusammen; ist eins zerstört, bleibt sein Einsatz still. Endet die Enge, fährt es in die Wand ein.
     Solange sie da sind (oder waren), ruht der übrige Druck: Zerstören macht den Rest der Enge ruhig. */
  sys.engeStart = function (b) {
    const E = SP.ENEMIES.randgeschuetz.rand.enge;
    if (!G.S.L.druck || E.missionen.indexOf(G.S.L.id) < 0) return;
    const s0 = SP.rng() < 0.5 ? -1 : 1;
    b.wache = [0, 1].map(function (i) {
      const e = geschuetz(i ? -s0 : s0, -80, { enge: b, ab: E.ab[i], halt: E.halt[i], auf: 1, q: 1, ein: 1e9, n: 0, kette: E.kette, folgt: true, warn: Math.max(sys.ansage(null, E.warn), zeit().warn) });
      e.brood = false; e.hp = e.maxhp = e.hp * E.leben; e.ang = Math.PI / 2; return e;
    });
    b.wt = E.takt; b.wi = 0;
  };
  function enge(b, dt) {
    const S = G.S, E = SP.ENEMIES.randgeschuetz.rand.enge;
    if (b.ruhe) return;
    if (b.wache.every(function (e) { return e.weg; }) || b.y - b.len > E.halt[1] * V.H) { b.ruhe = true; return; }
    b.wt -= dt; if (b.wt > 0 || S.p.dead || S.over) return;
    const e = b.wache[b.wi++ % 2]; b.wt = E.takt;
    if (!e.dead && !e.weg && !e.zu && e.y > 30) { e.ein = e.q; e.linie = false; e.n = e.kette; e.nt = 0; }
  }
  /* Ort und Ausfahrt aller Randgeschütze, je Bild nach dem Gelände: gilt auch für eingefrorene, sonst blieben sie in der Wand stecken.
     e.auf 0…1 = Luke schiebt sich vor, Klappen auf, Arm fährt aus (gezeichnet in enemy-art.js); e.zu = noch nicht angreifbar. */
  sys.randOrt = function (dt) {
    const S = G.S;
    for (const b of S.ter) if (b.wache) enge(b, dt);
    for (const e of S.enemies) {
      if (!e.def.rand || !e.s || e.dead) continue;
      const R = e.def.rand, b = e.enge;
      if (b) {
        e.y = e.y0 = Math.min(b.y - e.ab * b.step, e.halt * V.H);
        if (b.dead || (b.y - e.y) / b.step > b.st.length - 2 - b.speed * R.aus / b.step) e.weg = true;   // die Wand geht zu Ende
        if (e.weg) { e.auf -= dt / R.aus; e.n = 0; e.ein = 1e9; if (e.auf <= 0) { e.dead = e.gone = true; continue; } }
      } else { const zu = e.ein + e.warn + e.kette * Q.takt + R.bleibt + R.aus; e.auf = cap(Math.min(e.q / R.aus, (zu - e.q) / R.aus), 0, 1); e.y = e.y0; }
      const g = rand(e.y), k = cap((e.auf - 0.4) / 0.6, 0, 1), u = k * k * (3 - 2 * k);
      e.wand = e.s < 0 ? Math.max(0, g[0]) : Math.min(W, g[1]);
      e.x = e.wand - e.s * (R.ragt - (1 - u) * 42); e.aus = u; e.zu = u < 0.95 || e.y < e.r;
    }
  };
  /* Zerstört: kräftiger Knall; in der Enge größer, weil dort danach Ruhe ist */
  sys.randTod = function (e) { FX.boom(e.x, e.y, e.def.color, e.enge ? 3 : 2, e.r, { extra: e.enge ? 14 : 6 }); if (e.enge) { FX.ring(e.x, e.y, 90, '#ffb08a', 0.5); G.S.shake = Math.max(G.S.shake, 6); } };
  /* Seine Uhr e.q läuft nur, wenn es weder eingefroren, festgehalten (dann ruht die KI ganz) noch geblendet ist; die Schusslinie folgt ihr. */
  G.AI.rand = function (e, dt, d) {
    const S = G.S, p = S.p, R = d.rand;
    if (!e.s) Object.assign(e, { s: e.x < W / 2 ? -1 : 1, y0: cap(e.y, 40, V.H - 12), ang: e.x < W / 2 ? 0 : Math.PI, q: 0, ein: R.ein, warn: zeit().warn, fest: zeit().fest, n: Q.kette, kette: Q.kette, nt: 0, folgt: true, auf: 0, zu: true });
    if (!sys.blind(e)) e.q += dt;
    const los = e.ein + e.warn;
    if (!e.enge && e.q > los + e.kette * Q.takt + R.bleibt + R.aus) { e.dead = e.gone = true; return; }
    if (e.enge && (e.n <= 0 || e.q < e.ein)) e.ang += cap(sys.wrapA(sys.vorhalt(e.x, e.y, tempo()) - e.ang), -2.5 * dt, 2.5 * dt);   // folgt dem Schiff ruhig mit dem Blick
    if (e.hp < e.maxhp * 0.66 && !e.zu && (e.funk = (e.funk || 0) - dt) <= 0) { e.funk = e.hp < e.maxhp * 0.33 ? 0.12 : 0.4; for (let i = 0; i < 2; i++) FX.part(FX.EMBER, e.x - e.s * 6, e.y, FX.fr(-70, 70), FX.fr(-80, 30), FX.fr(0.3, 0.7), { g: 160, c: '#ffb84d', r0: 2 }); }
    if (e.folgt && e.q < los - e.fest) { const a = sys.vorhalt(e.x, e.y, tempo() * SP.ENEMY_SHOT_SPEED); e.ang += cap(sys.wrapA(a - e.ang), -7 * dt, 7 * dt); }
    if (e.q >= e.ein && !e.linie) {
      e.linie = true; SP.audio.play('vorwarnung', { vol: 0.12 });
      sys.eBeam({ style: 'mark', color: '#ff9ab0', half: 1.4, warn: e.warn, fire: 0, src: e, x: e.x, y: e.y, a: e.ang, at: function (m) { m.x = e.x; m.y = e.y; m.a = e.ang; m.t = e.q - e.ein; return !e.weg; } });
    }
    if (e.q < los || e.n <= 0 || p.dead || S.over || sys.blind(e)) return;
    e.nt -= dt;
    if (e.nt <= 0) { e.nt = Q.takt; e.n--; sys.eShot(e.x + Math.cos(e.ang) * 16, e.y + Math.sin(e.ang) * 16, e.ang, tempo(), { dmg: Q.dmg, color: '#ff5a78', look: 'schwer' }); const b = S.eb[S.eb.length - 1]; b.free = 0.25; b.matt = !!e.enge; }   // matt: prallt in der Spiegelgasse nicht ab, die gezeigte Linie stimmt
  };

  const START = {
    jagd: function () {
      const S = G.S; let e = S.boss && !S.boss.dead ? S.boss : null;
      if (!e) for (const o of S.enemies) if (!o.dead && !o.def.solid && !o.def.rand && o.y > 30 && o.y < V.H * 0.4 && (!e || o.r > e.r)) e = o;
      if (!e) return false;
      put({ kind: 'lauer', von: e, x: e.x, y: e.y, a: Math.PI / 2, folgt: true, n: Q.kette, zeigen: true });
    }
  };
  /* Kette vom Gegner b.von: zielt, rastet ein, feuert n Geschosse hintereinander; fällt er, fällt sie aus */
  K.lauer = {
    step: function (b, dt) {
      const S = G.S, p = S.p; b.t += dt; b.k = cap(b.t < b.warn + 1 ? b.t / 0.3 : (b.warn + 1.4 - b.t) / 0.3, 0, 1);
      if (b.von.dead) { b.dead = true; return; }
      b.x = b.von.x; b.y = b.von.y + b.von.r * 0.6;
      if (b.folgt && b.t < b.warn - b.fest) b.a = sys.vorhalt(b.x, b.y, tempo() * SP.ENEMY_SHOT_SPEED);
      if (b.zeigen) { b.zeigen = false; linie(b); SP.audio.play('vorwarnung', { vol: 0.12 }); }
      if (b.t < b.warn) return;
      if (b.n > 0 && !p.dead && !S.over) {
        b.nt = (b.nt || 0) - dt;
        if (b.nt <= 0) { b.nt = Q.takt; b.n--; sys.eShot(b.x + Math.cos(b.a) * 14, b.y + Math.sin(b.a) * 14, b.a, tempo(), { dmg: Q.dmg, color: '#ff5a78', look: 'schwer' }).free = 0.25; }
      } else b.dead = true;
    }
  };
  /* Aufruf je Bild aus updateTerrain */
  sys.druck = function (dt) {
    const S = G.S, D = S.L.druck, boss = S.boss && !S.boss.dead;
    if (S.test || (boss && !D.boss) || S.over || S.p.dead || S.t < 4 || (boss && (S.boss.y < 120 || S.boss.fern))) return;   // fern: der Boss ist gerade aus dem Bild (Fenris)
    if (S.druckT === undefined) { S.druckT = D.every * 0.6; S.druckI = Math.floor(SP.rng() * D.art.length); }
    if (S.ter.some(function (b) { return b.wache && !b.ruhe; })) { S.druckT = Math.max(S.druckT, 1.5); return; }
    S.druckT -= dt;
    if (S.druckT > 0) return;
    /* Im Sonnensturm und bei vollem Feld wartet er: dort ist der Weg schon vorgegeben */
    if (S.eb.length > Q.voll || S.ter.some(function (b) { return b.kind === 'sturm' || b.kind === 'wand' || b.kind === 'biss' || b.kind === 'lauer' || (b.kind === 'spur' && b.o.ruhig); })) { S.druckT = 0.3; return; }
    const art = D.art[S.druckI++ % D.art.length];
    S.druckT = START[art] && START[art](S.p) === false ? 0.3 : (boss ? D.boss : D.every) * (0.85 + 0.3 * SP.rng());
  };
  sys.druckStart = START;   // für den Selbsttest
})();
