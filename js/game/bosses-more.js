/* Bosse der Missionen 7 und 8. Gemeinsames (Phasen, Einflug, Feder) kommt aus js/game/bosses.js (G.bossKit), Werte aus
   SP.BOSSES (js/data/levels-more.js), die Gestalt aus js/gfx/boss-art-more.js. Maße der Teile in Grundmaßen, im Feld mal Z. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W;
  const TAU = Math.PI * 2, DOWN = Math.PI / 2, RAD = Math.PI / 180, Z = SP.SIZE ? SP.SIZE.boss : 1;
  const Q = G.bossKit, cap = Q.cap, toP = Q.toP, glide = Q.glide, rand = SP.util.rand;
  const AI = G.BOSS_AI, an = sys.ansage, ab = sys.abstand;   // js/game/ansage.js

  /* Fliegt weich zum Bahnpunkt; er selbst wandert höchstens mit Tempo v, springt also auch beim Phasenwechsel nicht. */
  function flug(o, tx, ty, v, dt) {
    if (o.zx === undefined) { o.zx = o.x; o.zy = o.y; }
    o.zx = Q.toward(o.zx, tx, v * dt); o.zy = Q.toward(o.zy, ty, v * dt); glide(o, o.zx, o.zy, dt);
  }
  /* Zeigt eine Lücke im Ring: zwei dünne Linien von (x, y) um den Winkel a ± halb; sie zeigen, wo kein Geschoss fliegt. */
  function lueckeZeigen(e, von, a, grad, sec) {
    for (let s = -1; s <= 1; s += 2) sys.eBeam({ style: 'mark', color: '#b8ffd8', half: 1.2, warn: sec, fire: 0, len: 300, src: e, a: a + s * grad / 2 * RAD, at: function (b) { const q = von(); b.x = q[0]; b.y = q[1]; } });
  }
  /* Geschossring aus der Waffe w mit einer Lücke von grad Grad um den Winkel a */
  function ring(w, x, y, a, grad, n, sp) { sys.salvo(w, x, y, a + Math.PI, { n: n, arc: TAU - grad * RAD, sp: sp, r: 5 }); }

  /* ====================== NARZISS ======================
     Standspiegel, der dem Spieler sein eigenes Bild zeigt. 1 Antlitz: zwei Spiegelplatten neben ihm; Fächer und der
     Winkelschuss über eine Platte (Linie mit Knick). 2 Ebenbild: ein Doppelgänger fliegt gegengleich, beide feuern dasselbe;
     alle 8 s umkreisen sie einander und tauschen die Seiten – der echte trägt den hellen Kern. 3 Zerbrochen: Geschossring,
     dessen Lücke am Rahmen fehlt, dazu der Prismenstrahl. */
  function abbild(e) {
    const o = sys.spawnEnemy('spiegler', W - e.x, e.y);
    Object.assign(o, { type: 'ebenbild', r: e.r, R: e.def.r, z: e.z || 1, hp: 1e9, maxhp: 1e9, arm: null, brood: true, von: e, hit: null, made: 'narziss' });
    o.def = { name: 'Likeness', hp: 1, r: e.def.r, speed: 0, ai: 'abbild', credits: 0, color: e.def.color };
    FX.ring(e.x, e.y, 90, '#ffffff', 0.4); return o;
  }
  /* Der Doppelgänger steht immer gespiegelt zum Boss; was ihn trifft, zählt beim Boss zum Teil (def.bild). */
  G.AI.abbild = function (o) {
    const e = o.von, lost = o.maxhp - o.hp;
    if (!e || e.dead) { o.dead = true; o.gone = true; return; }
    if (lost > 0) { o.hp = o.maxhp; const f = e.flash; sys.damage(e, lost * e.def.bild, false); e.flash = f; }
    o.x = W - e.x; o.y = 2 * e.yo - e.y; o.lade = e.lade; o.tausch = e.tausch;
  };
  AI.narziss = function (e, dt) {
    const S = G.S, D = e.def, P = D.platte;
    Q.ready(e, function () { e.lade = 0; e.seite = SP.rng() < 0.5 ? -1 : 1; e.yo = 152; e.kern = 1; e.platten = []; e.t2 = 3.4; e.luecke = null; });
    sys.setHits(e, [[0, 0, 44], [0, -20, 34]]);
    if (Q.enter(e, dt, 62, 152)) return;
    if (Q.phase(e, [0.65, 0.3], 40, 10)) {
      e.lade = 0; e.winkel = null; e.luecke = null; e.tausch = null; e.t3 = 7;
      const weg = e.phase > 1 ? e.platten : []; weg.forEach(function (b) { b.dead = true; FX.boom(b.x, b.y, '#c8f4ff', 1, 16, { extra: 8 }); }); if (weg.length) e.platten = [];
      if (e.bild && e.phase !== 2) { e.bild.dead = true; FX.boom(e.bild.x, e.bild.y, '#c8f4ff', 2, 30, { extra: 12 }); e.bild = null; }
    }
    const ph = e.phase, x = e.x, y = e.y + 20 * Z;
    e.t1 -= dt; e.t2 -= dt; e.t3 -= dt;
    if (ph === 1) {
      flug(e, W / 2 + Math.sin(e.w * 0.5) * 26, 152, 270, dt);
      if (!e.platten.length) for (let s = -1; s <= 1; s += 2) { const b = sys.platte(x + s * P.x, -40, P.w, s * P.a); b.frei = true; b.fest = s; e.platten.push(b); }
      e.platten.forEach(function (b) { b.x = e.x + b.fest * P.x; b.y += (e.y + P.y - b.y) * Math.min(1, 2.4 * dt); });
      faecher(e, dt, 1.8, [[x, y]]);
      if (e.t2 <= 0 && !e.winkel) e.winkel = zielen(e, P, an(e, 0.95));
      if (e.winkel) {
        const q = e.winkel; q.t += dt;
        if (q.t > q.sek - 0.05) { q.nt -= dt; if (q.nt <= 0) { q.nt = 0.13; q.n--; sys.salvo(e.arms[0].w, x, y, q.a, { n: 1, sp: 165 }); if (!q.n) { e.winkel = null; e.t2 = 4; } } }
      }
    } else if (ph === 2) {
      if (!e.bild || e.bild.dead) { if (!e.bild) e.bild = abbild(e); else if ((e.neu = (e.neu || 2) - dt) <= 0) { e.neu = 0; e.bild = abbild(e); } }
      if (e.t3 <= 0 && !e.tausch) { e.tausch = { t: 0, von: e.seite }; e.t3 = 8; SP.audio.play('skillReady'); }
      let c = e.seite, hoch = 0;
      if (e.tausch) {   // halber Umlauf umeinander; solange sind beide gleich hell
        const u = (e.tausch.t += dt) / 2, s = cap(u, 0, 1), k = s * s * (3 - 2 * s);
        c = e.tausch.von * Math.cos(Math.PI * k); hoch = Math.sin(Math.PI * k) * 40 * e.tausch.von; e.t1 = Math.max(e.t1, 1);
        if (u >= 1.25) { e.seite = -e.tausch.von; e.tausch = null; c = e.seite; }
      }
      e.kern = Q.toward(e.kern, e.tausch ? 0 : 1, 3 * dt);
      flug(e, W / 2 + c * (D.abstand + Math.sin(e.w * 0.6) * 10), e.yo + hoch, 270, dt);
      const b = e.bild && !e.bild.dead ? e.bild : null;
      if (!e.tausch) faecher(e, dt, 2.3, b ? [[x, y], [b.x, b.y + 20 * Z]] : [[x, y]]);
      if (e.t2 <= 0) { e.t2 = 6; if (sys.countType('drone') < 4) for (let s = -1; s <= 1; s += 2) sys.spawnBrood('drone', W / 2 + s * 24, 60); }
    } else {
      e.kern = 1;
      if (e.la !== undefined) e.la = sys.turn(e.la, toP(x, y), 1.4 * dt);
      flug(e, W / 2 + Math.sin(e.w * 0.55) * 78, 150, 270, dt);
      if (e.t1 <= 0) {
        const sek = an(e, 0.95, 'voll');
        if (!e.luecke) { e.luecke = { t: 0, a: cap(toP(e.x, e.y) + rand(-0.55, 0.55), DOWN - 1, DOWN + 1) }; lueckeZeigen(e, function () { return [e.x, e.y]; }, e.luecke.a, D.luecke, sek); }
        e.luecke.t += dt; e.lade = Math.min(1, e.luecke.t / sek);
        if (e.luecke.t >= sek) { ring(e.arms[0].w, e.x, e.y, e.luecke.a, D.luecke, 24, 110); e.luecke = null; e.lade = 0; e.t1 = 1.35; }
      }
      if (e.t2 <= 0) {
        e.t2 = ab(e, 3.6, 1.1, 'voll'); e.la = toP(x, y);
        sys.beams(e, e.arms[1].w, function () { return [e.x, e.y + 20 * Z, e.la]; }, { n: 1, beam: { warn: an(e, 1.1, 'voll'), fire: 0.5, half: 9, dmg: 24, hit: { wk: 'narzissStrahl' } } });
      }
    }
  };
  /* Fünferfächer aus allen Stellen von; die Scheibe glüht vorher auf (e.lade, Grundzeit 0,5 s) */
  function faecher(e, dt, takt, von) {
    if (e.t1 > 0) { e.lade = Math.max(0, 1 - e.t1 / an(e, 0.5)); return; }
    e.t1 = ab(e, takt, 0.5); e.lade = 0;
    const a = DOWN + cap(toP(e.x, e.y) - DOWN, -0.25, 0.25);
    von.forEach(function (q) { sys.salvo(e.arms[0].w, q[0], q[1], q[0] === e.x ? a : Math.PI - a, { n: 5, arc: 1.25, sp: 128 }); });
  }
  /* Winkelschuss: Schusswinkel über die Platte, die das Schiff trifft (Spiegelbild des Schiffs an der Platte), und die Linie samt Knick */
  function zielen(e, P, sek) {
    const p = G.S.p, x = e.x, y = e.y + 20 * Z; let best = null;
    e.platten.forEach(function (b) {
      const nx = -Math.sin(b.a), ny = Math.cos(b.a), d = (p.x - b.x) * nx + (p.y - b.y) * ny, ix = p.x - 2 * d * nx, iy = p.y - 2 * d * ny;
      const m = (x - b.x) * nx + (y - b.y) * ny, k = (ix - b.x) * nx + (iy - b.y) * ny, f = m === k ? 0.5 : m / (m - k);
      const u = (x + (ix - x) * f - b.x) * Math.cos(b.a) + (y + (iy - y) * f - b.y) * Math.sin(b.a), c = cap(u, -P.w / 2 + 14, P.w / 2 - 14);
      if (!best || Math.abs(u - c) < best.fehl) best = { fehl: Math.abs(u - c), a: Math.atan2(b.y + Math.sin(b.a) * c - y, b.x + Math.cos(b.a) * c - x) };
    });
    const q = { t: 0, a: best.a, n: 3, nt: 0, sek: sek };
    for (let i = 0; i < 2; i++) sys.eBeam({ style: 'mark', color: '#e8fbff', half: 1.2, warn: sek, fire: 0, src: e, at: function (b) {
      const L = sys.spiegelBahn(e.x, e.y + 20 * Z, q.a), j = i * 2;
      if (L.length < j + 4) { b.len = 0; return; }
      b.x = L[j]; b.y = L[j + 1]; b.a = Math.atan2(L[j + 3] - b.y, L[j + 2] - b.x); b.len = Math.sqrt((L[j + 2] - b.x) * (L[j + 2] - b.x) + (L[j + 3] - b.y) * (L[j + 3] - b.y));
    } });
    return q;
  }

  /* ====================== JANUS ======================
     Zwei Halbmasken Rücken an Rücken. 1 Zwei Gesichter: er dreht sich alle 7 s – Glut wirft große Kugeln, die als Glutflecken
     liegen bleiben, Frost einen Fächer, dessen Mitte frei ist. 2 Geteilter Himmel: beide zugleich, jede in ihrer Hälfte; die
     Grenze wandert. 3 Entzweit: die Hälften (Glut = e, Frost = e.zwei) kreisen umeinander und feuern im Wechsel; alle 10 s zieht
     die Frosthälfte auf markierter Bahn am Rand hinter das Schiff und zurück. */
  AI.janus = function (e, dt) {
    const S = G.S, D = e.def, p = S.p;
    Q.ready(e, function () { e.dreh = -1; e.soll = -1; e.lade = [0, 0]; e.t2 = 7; e.sp = 0; e.zwei = null; e.gang = null; });
    if (!e.zwei) sys.setHits(e, [[-14, 0, 38], [14, 0, 38], [0, -14, 38]]);
    if (Q.enter(e, dt, 60, 156)) return;
    if (Q.phase(e, [0.7, 0.35], e.hp / e.maxhp > 0.35 ? -30 : 0, -20)) {
      e.lade = [0, 0]; e.burst = 0; S.ter.forEach(function (b) { if (b.kind === 'glut') b.dead = true; });
      if (e.phase === 2) { e.soll = 0; e.grenze = e.grenze || sys.grenze(W / 2, 0.6, 1.6, e); e.t2 = 5; }
      if (e.phase === 3) {
        if (e.grenze) { e.grenze.host = null; e.grenze = null; }
        e.zwei = { x: e.x + 12, y: e.y, gvx: 60, gvy: 0 }; e.dreh = e.soll = 0; e.wer = 0; e.um = Math.PI; e.t2 = 7; e.t1 = 1.8;
      }
    }
    const ph = e.phase, A = e.arms;
    e.t1 -= dt; e.t2 -= dt;
    e.dreh = Q.toward(e.dreh, e.soll, 2 * dt);   // −1 = nur Glut, +1 = nur Frost, 0 = beide
    if (ph < 3) flug(e, W / 2 + Math.sin(e.w * 0.45) * (ph === 1 ? 52 : 26), 156 + Math.sin(e.w * 0.9) * 8, 90, dt);
    if (ph === 1) {
      if (e.t2 <= 0) { e.t2 = 7; e.soll = -e.soll; e.t1 = 1.6; SP.audio.play('skillReady'); }
      const i = e.soll < 0 ? 0 : 1;
      e.lade[1 - i] = 0; e.lade[i] = Math.abs(e.dreh - e.soll) > 0.05 ? 0 : cap(1 - e.t1 / an(e, 0.7), 0, 1);
      if (e.t1 <= 0) { if (i) { e.t1 = ab(e, 1.7, 0.7); frost(e, A[1].w); } else { e.t1 = ab(e, 2.6, 0.7); glut(e, A[0].w, 16, W - 16, 4); } e.lade[i] = 0; }
    } else if (ph === 2) {
      const g = e.grenze, takt = ab(e, 1.5, 0.6);
      if (e.t2 <= 0) { e.t2 = 8; const o = [0.3, 0.5, 0.7].filter(function (f) { return Math.abs(f * W - g.x) > 30; }); g.ziel = { x: o[Math.floor(SP.rng() * o.length)] * W, t: an(e, SP.TERRAIN.grenze.zeigen, 'voll') }; }
      e.sp += dt;
      e.lade = [cap(1 - e.t1 / an(e, 0.7), 0, 1), cap(1 - (takt - e.sp) / an(e, 0.6), 0, 1)];
      if (e.t1 <= 0) { e.t1 = ab(e, 2.6, 0.7); glut(e, A[0].w, 16, g.x - 24, g.x > W * 0.55 ? 3 : 2); }
      if (e.sp >= takt) {   // Frost: Bahnen im Abstand von mindestens 78 in der rechten Hälfte, jede zweite Salve versetzt
        e.sp = 0; e.vers = !e.vers; const b = W - g.x - 10, n = Math.max(2, Math.floor(b / 78));
        for (let i = 0; i < n; i++) { const x = g.x + 14 + b * (i + (e.vers ? 0.25 : 0.75)) / n; sys.salvo(A[1].w, e.x + 24 * Z, e.y + 24 * Z, Math.atan2(p.y - e.y, x - e.x - 24 * Z), { n: 1, sp: 138 }); }
      }
    } else entzweit(e, dt, D, A);
  };
  /* n Glutkugeln auf Spalten zwischen x0 und x1; nie zwei nebeneinander auf gleicher Höhe, mindestens eine Spalte bleibt frei */
  function glut(e, w, x0, x1, n) {
    const S = G.S, m = Math.max(n + 1, Math.floor((x1 - x0) / 60)), ks = [];
    while (ks.length < Math.min(n, m - 1)) { const k = Math.floor(SP.rng() * m); if (ks.indexOf(k) < 0) ks.push(k); }
    ks.forEach(function (k, i) {
      const x = x0 + (x1 - x0) * (k + 0.5) / m, y = V.H * (0.58 + 0.09 * ((k + i) % 4)), ox = e.x - 22 * Z, oy = e.y + 18 * Z;
      sys.salvo(w, ox, oy, Math.atan2(y - oy, x - ox), { n: 1, sp: 62, r: 10 }); S.eb[S.eb.length - 1].glut = y;
    });
  }
  /* Siebenerfächer ohne Mitte: links und rechts drei Geschosse, dazwischen eine Gasse zum Schiff */
  function frost(e, w) {
    const x = e.x + 10 * Z, y = e.y + 24 * Z, a = cap(toP(x, y), DOWN - 0.8, DOWN + 0.8);
    for (let s = -1; s <= 1; s += 2) sys.salvo(w, x, y, a + s * 0.42, { n: 3, arc: 0.44, sp: 138 });
  }
  function entzweit(e, dt, D, A) {
    const S = G.S, z = e.zwei, R = D.kreis * Z, cx = W / 2 + Math.sin(e.w * 0.4) * 40, cy = 178;
    e.um += 0.75 * dt;
    flug(e, cx + Math.cos(e.um) * R, cy + Math.sin(e.um) * R * 0.75, 90, dt);
    const g = e.gang; let tx = cx - Math.cos(e.um) * R, ty = cy - Math.sin(e.um) * R * 0.75;
    if (g) {
      g.t += dt; const u = V.H - V.bot + 4, q = g.t - g.sek;   // während der Ansage zur Kante, dann hinab, kurz halten, wieder hinauf
      if (q < 0 && g.t > g.sek - 0.9) { tx = g.x; ty = cy; } else if (q >= 0 && q < 3.8) { tx = g.x; ty = q < 1.2 ? cy + (u - cy) * q / 1.2 : q < 2.2 ? u : u + (cy - u) * Math.min(1, (q - 2.2) / 1.2); }
      if (q > 3.8) { e.gang = null; e.t2 = 6; }
    } else if (e.t2 <= 0) {
      e.gang = { t: 0, x: S.p.x < W / 2 ? W - D.gang : D.gang, sek: an(e, 1.6, 'voll') }; sys.ansageTon(e.gang.sek);
      sys.eBeam({ style: 'mark', color: A[1].w.color, half: D.haelfte * Z, warn: e.gang.sek, fire: 0, x: e.gang.x, y: cy, a: DOWN, src: e });
    }
    flug(z, tx, ty, 480, dt);
    sys.setHits(e, [[0, 0, D.haelfte], [(z.x - e.x) / Z, (z.y - e.y) / Z, D.haelfte]]);
    /* Angriffe im Wechsel; die unterwegs fliegende Frosthälfte setzt aus */
    const sek = an(e, 0.95, 'voll');
    if (e.t1 <= sek && !e.feuer) {
      if (e.wer && g) e.wer = 0;
      e.feuer = { a: e.wer ? cap(toP(z.x, z.y) + rand(-0.5, 0.5), DOWN - 1, DOWN + 1) : 0 };
      if (e.wer) lueckeZeigen(e, function () { return [z.x, z.y]; }, e.feuer.a, D.luecke, sek);
    }
    e.lade[e.wer] = e.feuer ? cap(1 - e.t1 / sek, 0, 1) : 0; e.lade[1 - e.wer] = 0;
    if (e.t1 <= 0) {
      if (e.wer) { ring(A[1].w, z.x, z.y, e.feuer.a, D.luecke, 20, 106); e.t1 = ab(e, 1.9, 0.95, 'voll'); } else { e.burst = 3; e.bt = 0; e.t1 = ab(e, 1.9, 0.95, 'voll'); }
      e.lade = [0, 0]; e.feuer = null; e.wer = 1 - e.wer;
    }
    Q.burst(e, dt, 0.24, function () { sys.salvo(A[0].w, e.x, e.y + 10 * Z, toP(e.x, e.y), { n: 1, sp: 130, r: 8 }); });
  }
  /* Glutkugeln (b.glut = Zielhöhe) platzen am Ziel zu einem Glutfleck; Aufruf je Schritt aus updateEnemyShots */
  sys.glutball = function (b) { if (b.y >= b.glut) { b.dead = true; sys.glut(b.x, b.y, 0); FX.ring(b.x, b.y, 26, '#ff8a3d', 0.25); } };
})();
