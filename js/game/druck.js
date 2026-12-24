/* Druck (MISSIONEN.md 3.8): angekündigte Angriffe neben den Wellen, die den Spieler in Bewegung halten – es gibt keine sichere Ecke.
   Eine Mission bekommt ihn über das Feld druck (SP.LEVELS, je Etappe überschreibbar): { every: Sekunden zwischen zwei Angriffen,
   boss: dasselbe im Bosskampf, art: [Namen] }. Werte aller Arten: SP.DRUCK (js/data/balance.js). Arten:
     flanke   Randgeschütz am näheren Seitenrand, zielt mit Vorhalt, rastet ein und feuert eine Kette
     zange    drei Randgeschütze mit waagerechten Bahnen abwechselnd von links und rechts, eine davon durch das Schiff
     peilung  drei senkrechte Strahlen nacheinander dort, wohin das Schiff gerade fliegt
     jagd     Kette mit Vorhalt vom Boss oder von einem Gegner im oberen Feld
   Randgeschütze sind Gegner (Typ randgeschuetz): Wer eins vor dem Feuern zerstört, dem bleibt der Angriff erspart; Eis, Elektro und
   Blendung halten seine Uhr an. peilung und jagd stehen als Körper in S.ter und haben kein Gerät, das wie ein Ziel aussieht.
   Alles ist mindestens SP.DRUCK.warn Sekunden (ab Mission 7 spaet.warn) vorher zu sehen; danach folgt die Linie dem Schiff nicht mehr. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, V = SP.gfx.view, W = V.W, Q = SP.DRUCK, K = G.TER;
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
  const zeit = function () { return G.S.idx >= Q.spaet.ab ? Q.spaet : Q; };   // Ansage und Stillstand der Linie je Mission
  const put = function (o) { G.S.ter.push(Object.assign({ t: 0, k: 0, frei: true, warn: zeit().warn, fest: zeit().fest }, o)); };
  const linie = function (b) { sys.eBeam({ style: 'mark', color: '#ff9ab0', half: 1.4, warn: b.warn, fire: 0, x: b.x, y: b.y, a: b.a, at: function (m) { m.x = b.x; m.y = b.y; m.a = b.a; return !b.dead; } }); };

  const gerade = function (e) { return !e.dead && e.q < e.ein + e.warn + e.kette * Q.takt + 0.3; };   // greift noch an
  function geschuetz(s, y, o) {
    const e = sys.spawnEnemy('randgeschuetz', s < 0 ? -20 : W + 20, y);
    e.brood = true; return Object.assign(e, { s: s, y0: y, ang: s < 0 ? 0 : Math.PI, q: 0, ein: e.def.rand.ein, warn: zeit().warn, fest: zeit().fest, n: Q.kette, kette: Q.kette, nt: 0 }, o);
  }
  /* Seine Uhr e.q läuft nur, wenn es weder eingefroren, festgehalten (dann ruht die KI ganz) noch geblendet ist; die Schusslinie folgt ihr. */
  G.AI.rand = function (e, dt, d) {
    const S = G.S, p = S.p, R = d.rand;
    if (!e.s) Object.assign(e, { s: e.x < W / 2 ? -1 : 1, y0: cap(e.y, 40, V.H - 12), ang: e.x < W / 2 ? 0 : Math.PI, q: 0, ein: R.ein, warn: zeit().warn, fest: zeit().fest, n: Q.kette, kette: Q.kette, nt: 0, folgt: true });
    if (!sys.blind(e)) e.q += dt;
    const los = e.ein + e.warn, weg = los + e.kette * Q.takt + R.bleibt, g = rand(e.y0), k = cap(Math.min(e.q / R.aus, (weg + R.aus - e.q) / R.aus), 0, 1), u = k * k * (3 - 2 * k);
    e.y = e.y0; e.x = (e.s < 0 ? g[0] : g[1]) - e.s * (R.ragt - (1 - u) * 42);
    if (e.q > weg + R.aus) { e.dead = e.gone = true; return; }
    if (e.folgt && e.q < los - e.fest) { const a = sys.vorhalt(e.x, e.y, tempo() * SP.ENEMY_SHOT_SPEED); e.ang += cap(sys.wrapA(a - e.ang), -7 * dt, 7 * dt); }
    if (e.q >= e.ein && !e.linie) {
      e.linie = true; SP.audio.play('bossWarn', { vol: 0.12 });
      sys.eBeam({ style: 'mark', color: '#ff9ab0', half: 1.4, warn: e.warn, fire: 0, src: e, x: e.x, y: e.y, a: e.ang, at: function (m) { m.x = e.x; m.y = e.y; m.a = e.ang; m.t = e.q - e.ein; } });
    }
    if (e.q < los || e.n <= 0 || p.dead || S.over || sys.blind(e)) return;
    e.nt -= dt;
    if (e.nt <= 0) { e.nt = Q.takt; e.n--; sys.eShot(e.x + Math.cos(e.ang) * 16, e.y + Math.sin(e.ang) * 16, e.ang, tempo(), { dmg: Q.dmg, color: '#ff5a78', look: 'schwer' }).free = 0.25; }
  };

  const START = {
    flanke: function (p) {
      const s = p.x < W / 2 ? -1 : 1, alt = G.S.enemies.filter(function (o) { return !o.dead && o.def.rand && o.s === s; });
      let y = cap(p.y - 60 - 90 * SP.rng(), V.H * 0.38, V.H * 0.8);
      if (alt.some(function (o) { return Math.abs(o.y - y) < 44; })) y = alt[0].y > V.H * 0.55 ? alt[0].y - 48 : alt[0].y + 48;   // nicht auf eins, das noch abzieht
      geschuetz(s, y, { folgt: true });
    },
    zange: function (p) {
      const s = SP.rng() < 0.5 ? -1 : 1, m = p.y > V.H - V.bot - Q.gasse / 2 ? -1 : SP.rng() < 0.5 ? 0 : -1;   // eine Bahn liegt auf der Höhe des Schiffs
      for (let i = 0; i < 3; i++) { const q = (i % 2 ? -s : s), y = p.y + (m + 1 - i) * Q.gasse; if (y > V.H * 0.36 && y < V.H - 12) geschuetz(q, y, { ein: SP.ENEMIES.randgeschuetz.rand.zange, n: Q.kette - 1, kette: Q.kette - 1 }); }
    },
    peilung: function () { put({ kind: 'peilung', n: 3, nt: 0 }); },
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
      if (b.zeigen) { b.zeigen = false; linie(b); SP.audio.play('bossWarn', { vol: 0.12 }); }
      if (b.t < b.warn) return;
      if (b.n > 0 && !p.dead && !S.over) {
        b.nt = (b.nt || 0) - dt;
        if (b.nt <= 0) { b.nt = Q.takt; b.n--; sys.eShot(b.x + Math.cos(b.a) * 14, b.y + Math.sin(b.a) * 14, b.a, tempo(), { dmg: Q.dmg, color: '#ff5a78', look: 'schwer' }).free = 0.25; }
      } else b.dead = true;
    }
  };
  K.peilung = {
    step: function (b, dt) {
      const S = G.S, p = S.p; b.nt -= dt;
      if (b.nt > 0) return;
      if (!b.n-- || p.dead || S.over) { b.dead = true; return; }
      b.nt = Q.folge;
      sys.eBeam({ style: 'thread', color: '#ff5a78', half: Q.strahl, warn: b.warn, fire: 0.22, dmg: Q.dmgStrahl, x: cap(p.x + p.vx * b.warn * 0.5, 14, W - 14), y: 0, a: Math.PI / 2, len: V.H + 60 });
    }
  };
  /* Aufruf je Bild aus updateTerrain */
  sys.druck = function (dt) {
    const S = G.S, D = S.L.druck, boss = S.boss && !S.boss.dead;
    if (S.test || S.over || S.p.dead || S.t < 4 || (boss && (S.boss.y < 120 || S.boss.fern))) return;   // fern: der Boss ist gerade aus dem Bild (Fenris)
    if (S.druckT === undefined) { S.druckT = D.every * 0.6; S.druckI = Math.floor(SP.rng() * D.art.length); }
    S.druckT -= dt;
    if (S.druckT > 0) return;
    /* Im Sonnensturm und bei vollem Feld wartet er: dort ist der Weg schon vorgegeben */
    if (S.eb.length > Q.voll || S.ter.some(function (b) { return b.kind === 'sturm' || b.kind === 'biss' || b.kind === 'lauer' || b.kind === 'peilung'; }) || S.enemies.some(function (o) { return o.def.rand && gerade(o); })) { S.druckT = 0.3; return; }
    const art = D.art[S.druckI++ % D.art.length];
    S.druckT = START[art](S.p) === false ? 0.3 : (boss ? D.boss : D.every) * (0.85 + 0.3 * SP.rng());
  };
  sys.druckStart = START;   // für den Selbsttest
})();
