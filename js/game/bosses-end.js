/* Bosse der Missionen 9 und 10: Fenris und Kronos. Gemeinsames aus js/game/bosses.js (G.bossKit), Werte aus SP.BOSSES
   (js/data/levels-end.js), Gestalt aus js/gfx/boss-art-end.js. Maße der Teile in Grundmaßen, im Feld mal Z. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W;
  const TAU = Math.PI * 2, DOWN = Math.PI / 2, RAD = Math.PI / 180, Z = SP.SIZE.boss, T = SP.TERRAIN;
  const Q = G.bossKit, cap = Q.cap, toP = Q.toP, toward = Q.toward, rand = SP.util.rand, AI = G.BOSS_AI, an = sys.ansage, ab = sys.abstand;   // an, ab: js/game/ansage.js

  /* Fliegt weich zum Bahnpunkt; er selbst wandert höchstens mit Tempo v und springt auch beim Phasenwechsel nicht. */
  function flug(o, tx, ty, v, dt) {
    if (o.zx === undefined) { o.zx = o.x; o.zy = o.y; }
    const dx = tx - o.zx, dy = ty - o.zy, l = Math.sqrt(dx * dx + dy * dy) || 1, m = Math.min(l, v * dt); o.zx += dx / l * m; o.zy += dy / l * m; Q.glide(o, o.zx, o.zy, dt);
  }
  const mark = function (e, o) { sys.eBeam(Object.assign({ style: 'mark', color: '#ff9ab0', half: 1.2, fire: 0, src: e }, o)); };
  /* Geschossreihe aus (x, y), die auf Höhe zy gleichzeitig ankommt, mit einer Gasse der Breite gasse um zx. n Geschosse je Seite höchstens. */
  function reihe(w, x, y, zx, zy, gasse, sek, rb) {
    const step = 34;
    for (let s = -1; s <= 1; s += 2) for (let q = zx + s * gasse / 2; q > -10 && q < W + 10; q += s * step) {
      const dx = q - x, dy = zy - y, l = Math.sqrt(dx * dx + dy * dy); sys.salvo(w, x, y, Math.atan2(dy, dx), { n: 1, sp: sys.grundTempo(l / sek), r: rb || 5 });
    }
  }
  /* Lichtspalt: zwei Linien von der Mündung zu den Rändern der Gasse */
  function spalt(e, von, zx, zy, gasse, sec) {
    for (let s = -1; s <= 1; s += 2) mark(e, { color: '#b8ffd8', warn: sec, at: function (b) { const q = von(), dx = zx + s * (gasse / 2 - 8) - q[0], dy = zy - q[1]; b.x = q[0]; b.y = q[1]; b.a = Math.atan2(dy, dx); b.len = Math.sqrt(dx * dx + dy * dy) + 60; } });
  }

  /* ====================== FENRIS ======================
     Jagdkreuzer mit klaffendem Kiefer; er kommt von unten und überholt. 1 Hetze: Dreiersalven mit Vorhalt; alle 10 s ein Satz:
     Er stürzt auf markierter Bahn nach unten durch, schickt zwei Welpenläufer herauf, schnappt vom unteren Rand zu und überholt am
     Rand. 2 Rudel: zwei Welpen an seinen Seiten, dazu die Querpeitsche – eine Geschossreihe mit einer vorher gezeigten Gasse.
     3 In die Enge: Peitsche schneller, kurze Sätze bis zur Feldmitte, Verfolger in der Spalte des Schiffs. */
  function welpen(e) {
    e.wp = [-1, 1].map(function (s) {
      const o = sys.spawnEnemy('welpe', e.x, e.y); Object.assign(o, { von: e, seite: s, hp: e.maxhp * e.def.welpe, maxhp: e.maxhp * e.def.welpe, brood: true, fireT: s < 0 ? 1.2 : 2.4, satzT: s < 0 ? 4 : 7 }); return o;
    });
  }
  G.AI.welpe = function (o, dt, d) {
    const S = G.S, p = S.p, e = o.von;
    if (e && e.dead) { o.dead = true; o.gone = true; return; }
    if (!o.init) { o.init = 1; o.gvx = o.gvy = 0; o.seite = o.seite || (o.x0 < W / 2 ? -1 : 1); o.satzT = o.satzT || 5; o.fireT = o.fireT || 1.5; }
    const bx = e ? e.x : W / 2, by = e ? e.y : 130; let tx = cap(bx + o.seite * 104, 26, W - 26), ty = by + 26 + Math.sin(o.t * 2 + o.seite) * 14;
    o.fireT -= dt; o.satzT -= dt; o.maul = 0;
    const q = o.satz;
    if (q) { q.t += dt; o.maul = 1; tx = q.x; if (q.t >= q.sek) ty = q.t < q.sek + 1.05 ? V.H * 0.82 : by + 26; if (q.t > q.sek + 2.45) { o.satz = null; o.satzT = 6.5; } }
    else if (o.satzT <= 0 && !p.dead && (!e || !e.wp || !e.wp.some(function (w) { return !w.dead && w.satz; }))) {
      o.satz = { t: 0, x: cap(p.x, 26, W - 26), sek: an(e || null, 0.95) }; mark(o, { half: 18, warn: o.satz.sek, x: o.satz.x, y: by, a: DOWN });
    }
    flug(o, tx, ty, q && q.t < q.sek ? 640 : 430, dt);   // in der Ansage zügig über die Bahn
    if (!q && o.fireT <= 0 && !p.dead && !S.test && !sys.blind(o) && o.y > 20) { o.fireT = d.gun.every; for (let i = 0; i < 2; i++) sys.eShot(o.x, o.y + 12, sys.vorhalt(o.x, o.y, d.gun.speed) + (i - 0.5) * 0.1, d.gun.speed * sys.shotV(), { dmg: d.gun.dmg, color: '#ff5a78' }); }
  };
  AI.fenris = function (e, dt) {
    const S = G.S, D = e.def, p = S.p, H = V.H;
    Q.ready(e, function () { e.dreh = Math.PI; e.maul = 0; e.satz = null; e.wp = null; e.fern = true; e.auf = { t: 0, x: S.p.x < W / 2 ? W - 44 : 44 }; e.x = e.auf.x; e.y = H + 110; e.gvx = e.gvy = 0; e.w = 0; e.arr = 1; e.t2 = 7; e.peitsche = null; e.zx = e.x; e.zy = e.y; });
    const c = Math.cos(e.dreh), s = Math.sin(e.dreh); sys.setHits(e, [[0, 0, 36], [-s * 26, c * 26, 34], [s * 26, -c * 26, 30]]);
    e.w += dt;
    if (e.auf) {   // Auftritt und Rückkehr: überholt auf markierter Bahn am Rand
      const q = e.auf; q.t += dt; e.fern = true; e.dreh = toward(e.dreh, Math.PI, 6 * dt);
      if (!q.an) { q.an = 1; q.sek = an(e, 1.3, 'voll'); mark(e, { half: 34, warn: q.sek, x: q.x, y: H, a: -DOWN }); sys.ansageTon(q.sek); }
      if (q.t > q.sek) flug(e, q.x, 150, 560, dt);
      if (e.y < 230) { e.auf = null; e.fern = false; e.t1 = 1.2; e.w = 0; }
      return;
    }
    if (Q.phase(e, [0.68, 0.34], 30, -40)) {
      e.maul = 0; e.peitsche = null; e.t2 = 6; e.t3 = 4; e.w = 0;
      if (e.satz && e.satz.unten) { e.satz = null; e.auf = { t: 0, x: p.x < W / 2 ? W - 44 : 44 }; } else e.satz = null;
      if (e.phase === 2) { welpen(e); e.neu = 1; } else if (e.wp) e.wp.forEach(function (o) { if (!o.dead) sys.kill(o); });
    }
    const ph = e.phase, q = e.satz;
    e.t1 -= dt; e.t2 -= dt; e.t3 -= dt;
    if (q) { satz(e, q, dt, D); return; }
    e.dreh = toward(e.dreh, cap((p.x - e.x) / 420, -0.32, 0.32) * -1, 1.6 * dt);
    flug(e, W / 2 + Math.sin(e.w * (ph === 1 ? 0.7 : 0.5)) * (ph === 2 ? 44 : 96), 146 + Math.sin(e.w * 1.3) * 16, 300, dt);
    const maul = function () { return [e.x - Math.sin(e.dreh) * 44 * Z, e.y + Math.cos(e.dreh) * 44 * Z]; };
    if (ph === 1) {   // Dreiersalve mit Vorhalt
      e.maul = e.burst > 0 ? 1 : cap(1 - e.t1 / an(e, 0.7), 0, 1);
      if (e.t1 <= 0) { e.t1 = ab(e, 1.75, 0.7); const m = maul(); e.ziel = sys.vorhalt(m[0], m[1], 190); e.burst = 3; e.bt = 0; }
      Q.burst(e, dt, 0.13, function (i) { const m = maul(); for (let k = -1; k <= 1; k += 2) sys.salvo(e.arms[0].w, m[0], m[1], e.ziel + k * (0.05 + 0.04 * i), { n: 1, sp: 190, r: 5 }); });
    } else {
      const sek = an(e, 0.95, 'voll');
      if (!e.peitsche && e.t1 <= 0) { e.peitsche = { t: 0, x: cap(p.x + rand(-1, 1) * 120, 60, W - 60), y: cap(p.y, H * 0.6, H - V.bot) }; spalt(e, maul, e.peitsche.x, e.peitsche.y, D.gasse, sek); }
      if (e.peitsche) {
        e.peitsche.t += dt; e.maul = cap(e.peitsche.t / sek, 0, 1);
        if (e.peitsche.t >= sek) { const m = maul(); reihe(e.arms[1].w, m[0], m[1], e.peitsche.x, e.peitsche.y, D.gasse, 2.8); e.peitsche = null; e.t1 = ph === 2 ? 2.1 : 1.5; }
      } else e.maul = 0;
      if (ph === 2 && e.neu && e.wp.every(function (o) { return o.dead; })) { e.neu -= dt * 0.12; if (e.neu <= 0) { e.neu = 0; welpen(e); } }
      if (ph === 3 && e.t3 <= 0) { e.t3 = 5.2; if (sys.countType('drone') < 6) sys.spur(cap(p.x, 26, W - 26), 'drone', e); }
    }
    if (e.t2 <= 0 && ph !== 2 && !e.burst && !e.peitsche) { e.satz = { t: 0, x: cap(p.x, 50, W - 50), halb: ph === 3, sek: an(e, 1) }; mark(e, { half: D.satz * Z, warn: e.satz.sek, x: e.satz.x, y: 60, a: DOWN }); sys.ansageTon(e.satz.sek); }
  };
  /* Satz: Ansage (q.sek) über der Bahn, dann hinab. halb: nur bis zur Feldmitte und zurück; sonst ganz hinaus, Biss von unten, zurück am Rand */
  function satz(e, q, dt, D) {
    const H = V.H, p = G.S.p; q.t += dt; e.maul = 1;
    if (q.t < q.sek) { e.dreh = toward(e.dreh, 0, 5 * dt); flug(e, q.x, 120, 600, dt); return; }
    if (q.halb) {
      flug(e, q.x, q.t < q.sek + 0.9 ? H * 0.56 : 146, 620, dt); if (q.t > q.sek + 2) { e.satz = null; e.t2 = 7; e.t1 = 0.5; } return;
    }
    if (!q.unten) { flug(e, q.x, H + 130, 620, dt); if (e.y > H + 80) { q.unten = true; q.u = 0; } return; }
    e.fern = true; q.u += dt; e.dreh = toward(e.dreh, Math.PI, 6 * dt);
    if (q.u > 0.1 && !q.lauf) { q.lauf = 1; for (let i = -1; i <= 1; i += 2) sys.spur(i < 0 ? cap(p.x, 26, W - 26) : cap(p.x + (p.x < W / 2 ? 100 : -100), 26, W - 26), 'drone', e); }
    if (q.u > 1.6 && !q.biss) { q.biss = 1; sys.biss(0.25, e); }
    flug(e, W / 2 + Math.sin(q.u * 1.4) * 90, H + 130, 260, dt);
    if (q.u > 3.7) { e.satz = null; e.t2 = 10; e.auf = { t: 0, x: p.x < W / 2 ? W - 44 : 44 }; }
  }

  /* ====================== KRONOS ======================
     Ein Zifferblatt mit Zahnkranz, zwei Zeigern und Pendel; alles hängt am Takt (sys.takt), fünf Phasen.
     1 Zeiger: beim Schlag kündigt sich der Strahl an und wandert über eine Seite; dazwischen Fächer.
     2 Stillstand: Ringe mit gezeigter Lücke; beim Schlag bleiben alle Geschosse 1 s stehen.
     3 Weltenlauf: jeder zweite Schlag holt eine frühere Welt – Spiegel, Sonnensturm, Verfolger mit Biss.
     4 Pendel: je Schlag eine Geschosswand; ihre Gasse pendelt links, Mitte, rechts, Mitte, das Pendel zeigt hin.
     5 Überlauf: der Takt wird schneller, Zeiger und Ring wechseln sich ab, das Herz liegt frei.
     Beim Wechsel in die Phasen def.ruecklauf.phasen dreht er die Zeit zurück: Er bricht jeden Angriff ab, auch Strahlen, Wellen und Sturm, und schießt
     versetzte Fächer. Ist ein Teil davon am Schiff vorbei, wechselt die Phase: Seine Schüsse stehen kurz still (S.halt) und fliegen dann ihren Weg zurück
     zu ihm, auch die eben unten hinausgeflogenen. Bis alle da sind, greift er sonst nicht an und der Takt ruht; er bleibt verwundbar.
     Beim Halt klappt vor ihm die Sanduhr auf (Gegner sanduhr, e.von = Kronos), solange sie läuft, gewinnt er stetig Leben zurück. Zerbricht sie, ist beides vorbei:
     Die Schüsse lösen sich auf, er ist kurz benommen. Eine Phase zurück fällt er nie, also dreht er die Zeit höchstens einmal je Phase zurück.
     Wo die Schüsse vorher eine Bahn ließen, lassen sie sie auch rückwärts.
     Je Schuss von ihm: b.her = { x, y, vor }: Mündung oder Knick an einem Spiegel, vor = der Knick davor. S.fern = eben hinausgeflogene [{ b, a: Sekunden seitdem }].
     S.rueck = { e, st: 'vor' (Fächer) | 'halt' | 'los' (sie fliegen zurück) | 'benommen', t: Sekunden darin, n: Fächer bisher, bis: Ende,
       uhr: Sanduhr, heil: was er insgesamt zurückgewinnt } oder null. */
  const UHR = { y: 122, z: 1.25, schrift: 0.52 };   // Sanduhr: Abstand vor Kronos, Größe; Höhe der Ansagen, damit sie frei bleibt
  const STUFEN = [0.8, 0.6, 0.4, 0.2], PENDEL = [0.22, 0.5, 0.78, 0.5], WELT = ['spiegel', 'sturm', 'meute'];
  function zeiger(e, dauer, seite) {   // ein Strahl aus der Mitte: Ansage am Startwinkel (Grundzeit 1,15 s), dann schwenkt er langsam zur Mitte
    const D = e.def, a0 = DOWN - seite * 0.46, rate = 0.165, sek = an(e, 1.15, 'voll'); e.za = a0;
    e.strahl = { t: 0, sek: sek, a: a0, seite: seite, rate: rate, dauer: dauer };
    sys.beams(e, e.arms[0].w, function (b) { const a = a0 + seite * rate * Math.max(0, (b ? b.t : 0) - sek); e.za = a; return [e.x, e.y, a]; }, { n: 1, sweep: true, beam: { warn: sek, fire: dauer, half: D.strahl, dmg: D.zeiger, hit: { wk: 'kronosZeiger' } } });
    mark(e, { color: '#ffd0da', warn: sek + dauer, at: function (b) { b.x = e.x; b.y = e.y; b.a = a0 + seite * rate * dauer; } });   // bis hierhin läuft er
  }
  function kreis(e, n, sp) {
    e.ring = e.ring || { t: 0, sek: an(e, 0.95, 'voll'), a: cap(toP(e.x, e.y) + rand(-0.5, 0.5), DOWN - 0.9, DOWN + 0.9) };
    if (!e.ring.an) { e.ring.an = 1; for (let s = -1; s <= 1; s += 2) mark(e, { color: '#b8ffd8', warn: e.ring.sek, len: 320, x: e.x, y: e.y, a: e.ring.a + s * e.def.luecke / 2 * RAD, at: function (b) { b.x = e.x; b.y = e.y; } }); }
    e.ring.n = n; e.ring.sp = sp;
  }
  const seiner = function (b) { return !!b.her && !b.dead; }, fremder = function (b) { return !b.her; };
  function ausholen(e, S) {   // schwer getroffen: bricht alles ab, damit nur seine Fächer unterwegs sind
    S.rueck = { e: e, st: 'vor', t: 0, n: 0, bis: 0 }; e.ring = e.wand = e.strahl = null; e.burst = 0; S.halt = 0; S.ebeams.length = S.efronts.length = 0;
    if (e.sg) { e.sg.q.length = 0; e.sg.los = 0; }
    S.ter.forEach(function (b) { if (b.kind === 'sturm' || b.kind === 'schild' || b.kind === 'biss' || b.kind === 'spur') b.dead = true; });
    FX.ring(e.x, e.y, 120, '#ffffff', 0.4); S.shake = Math.max(S.shake, 5);
  }
  function umkehr(e, S) {   // die Zeit steht: Nur seine Schüsse bleiben
    const K = e.def.ruecklauf, s = S.eb.filter(function (b) { return seiner(b) && b.x > 0 && b.x < W; });   // am Rand kommt nichts Unsichtbares herein
    S.eb = S.eb.filter(fremder); Q.phase(e, STUFEN, 40, 20); S.eb = s;
    const q = S.rueck, u = q.uhr = sys.spawnBrood('sanduhr', e.x, e.y + UHR.y); u.von = e; u.hp = u.maxhp = e.maxhp * K.uhr; u.z = UHR.z; u.r = u.R * UHR.z; u.mvx = u.mvy = 0; u.sand = 0; u.auf = 0;
    q.st = 'halt'; q.t = 0; q.heil = cap(e.hpv[0] - e.hp, 0, e.maxhp * K.heilt); S.halt = K.halt; S.weltTempo = 0.001;
    S.banner = { txt: 'TIME REWINDS', zwei: 'PHASE ' + e.phase, life: K.halt + 0.9, warn: true, y: UHR.schrift }; SP.audio.play('reflect', { k: 0.5 }); FX.ring(e.x, e.y, 320, '#ffffff', 0.6);
  }
  function kehre(b, tempo) { const dx = b.her.x - b.x, dy = b.her.y - b.y, l = Math.sqrt(dx * dx + dy * dy) || 1, v = Math.sqrt(b.vx * b.vx + b.vy * b.vy) * tempo; b.vx = dx / l * v; b.vy = dy / l * v; return l / v; }
  function vorbei(S) { S.rueck = null; S.weltTempo = 1; S.fern.length = 0; }
  function zerbrochen(e, S, q) {   // Sanduhr zerschossen: Die Zeit läuft wieder vorwärts
    S.eb.forEach(function (b) { if (b.her) { b.dead = true; FX.pop(b.x, b.y, b.color); } }); S.fern.length = 0; S.halt = 0; S.weltTempo = 1; q.st = 'benommen'; q.t = 0;
    FX.ring(q.uhr.x, q.uhr.y, 220, '#ffd98a', 0.6); FX.ring(q.uhr.x, q.uhr.y, 120, '#ffffff', 0.4); S.shake = Math.max(S.shake, 10); SP.audio.play('glas'); S.banner = { txt: 'REWIND BROKEN', life: 1.3, y: UHR.schrift };
  }
  function zurueck(e, S, m, dt) {
    const q = S.rueck, K = e.def.ruecklauf, u = q.uhr; q.t += dt; m.t = Math.max(m.t, 1.6); e.nr = m.n;
    if (q.st === 'benommen') { e.za = toward(e.za, DOWN + 0.25 * Math.sin(q.t * 14), 9 * dt); e.pa += (0.12 * Math.sin(q.t * 18) - e.pa) * Math.min(1, 5 * dt); if (q.t > K.benommen) vorbei(S); return; }
    if (u) {
      if (u.dead) { zerbrochen(e, S, q); e.za = sys.wrapA(e.za); return; }
      u.x = e.x; u.y = e.y + UHR.y; u.auf = Math.min(1, u.auf + dt / 0.55);
    }
    if (q.st === 'vor') {
      const x = e.x, y = e.y + 62 * Z; e.lade = 1;
      if (q.n < K.salven && q.t >= q.n * K.takt) { const a = q.n ? q.a : q.a = cap(toP(x, y), DOWN - 0.4, DOWN + 0.4); sys.salvo(e.arms[1].w, x, y, a + (q.n % 2 ? 0.5 : 0) * K.arc / (K.n - 1), { n: K.n, arc: K.arc, sp: K.sp, r: 5.5 }); q.n++; }
      if (q.n < K.salven) return;
      let durch = S.fern.length, noch = 0; for (const b of S.eb) if (seiner(b)) { if (b.y > S.p.y + 10) durch++; else noch++; }
      if (durch >= K.mind || !noch) umkehr(e, S);
      return;
    }
    e.lade = Math.max(0, e.lade - 2 * dt);
    if (q.st === 'halt') {
      if (S.halt > 0) return;
      q.st = 'los'; q.t = 0; S.weltTempo = -12; SP.audio.play('reflect', { k: 0.8 });
      S.eb.forEach(function (b) { if (b.her) { q.bis = Math.max(q.bis, kehre(b, K.tempo)); b.rueck = true; b.prall = 1; } });
      S.fern.forEach(function (f) { q.bis = Math.max(q.bis, f.a / K.tempo + kehre(f.b, K.tempo)); f.b.rueck = true; f.b.prall = 1; });
    }
    /* Zeiger, Zahnkranz und Pendel laufen rückwärts */
    const h = Math.min(dt, Math.max(0, q.bis - q.t + dt)) / q.bis * q.heil; e.hp = Math.min(e.maxhp, e.hp + h); u.sand = Math.min(1, q.t / q.bis); if (S.ber) sys.mHeil(h);
    e.za -= 7 * dt; e.zr -= 5 * dt; e.pa += (-0.5 * Math.sin(q.t * 6) - e.pa) * Math.min(1, 5 * dt);
    for (let i = 0; i < S.fern.length; i++) { const f = S.fern[i]; if (q.t < f.a / K.tempo) continue; f.b.y = Math.min(f.b.y, V.H + 19); S.eb.push(f.b); S.fern.splice(i--, 1); }
    if (q.t > q.bis + 0.2 && !S.fern.length) { u.dead = u.gone = true; FX.ring(u.x, u.y, 50, '#ffd98a', 0.3); e.za = sys.wrapA(e.za); e.zahl = 0; vorbei(S); }
  }
  /* Seine Schüsse: was unten hinausfliegt, bleibt def.ruecklauf.fern Sekunden gemerkt; auf dem Rückweg zählt die Mündung als Ziel. Endet der Kampf, endet auch der Rücklauf. */
  const schuesse = G.huelle('updateEnemyShots', function (dt) {
    schuesse(dt); const S = G.S, q = S.rueck, L = S.fern; if (!L) return;
    if (q && q.e !== S.boss) { S.halt = 0; vorbei(S); return; }
    if ((!q || q.st === 'vor') && !(S.halt > 0)) { const e = S.boss, bis = e && e.def.ruecklauf ? e.def.ruecklauf.fern : 0; for (let i = 0; i < L.length; i++) if ((L[i].a += dt) > bis) L.splice(i--, 1); }
    for (const b of S.eb) {
      if (!b.her) continue;
      if (b.dead) { if (!b.rueck && b.y > V.H + 20) { b.dead = false; L.push({ b: Object.assign({}, b), a: 0 }); b.dead = true; } continue; }
      if (!b.rueck || (b.her.x - b.x) * b.vx + (b.her.y - b.y) * b.vy > 0) continue;
      if (b.her.vor) { b.her = b.her.vor; kehre(b, 1); } else { b.dead = true; FX.pop(b.x, b.y, b.color); }
    }
  });
  AI.kronos = function (e, dt) {
    const n = G.S.eb.length, S = G.S; if (!S.fern) S.fern = [];
    kronos(e, dt); if (!S.rueck || S.rueck.st === 'vor') for (let i = n; i < S.eb.length; i++) S.eb[i].her = { x: S.eb[i].x, y: S.eb[i].y, vor: null };
  };
  function kronos(e, dt) {
    const S = G.S, D = e.def, p = S.p;
    Q.ready(e, function () { e.zr = 0; e.hpv = [e.hp]; e.hpT = 0; e.za = -DOWN; e.pa = 0; e.lade = 0; e.nr = -1; e.zahl = 0; e.ring = null; e.wand = null; e.strahl = null; e.volley = 0; });
    sys.setHits(e, [[0, 0, 50], [-30, 0, 36], [30, 0, 36], [0, 40, 34]]);
    let m = sys.takt(); if (!m) { const b = S.banner; G.TER.takt.start(); S.banner = b; m = sys.takt(); }
    if (Q.enter(e, dt, 50, 150)) { e.nr = m.n; return; }
    /* Der Takt schlägt um das schneller, was die Ansagen kürzer sind: Zeiger 1,15 s, Gasse und Ring 0,95 s Grundzeit */
    const an1 = an(e, 1.15, 'voll'), an2 = an(e, 0.95, 'voll'); if (e.phase < 5) m.per = ab(e, T.takt.per, e.phase === 1 ? 1.15 : 0.95, 'voll');
    if ((e.hpT += dt) >= 0.5) { e.hpT = 0; e.hpv.push(e.hp); if (e.hpv.length > D.ruecklauf.sek * 2) e.hpv.shift(); }   // sein Leben der letzten Sekunden
    if (S.rueck) { flug(e, W / 2, 150, 70, dt); zurueck(e, S, m, dt); return; }
    const soll = 1 + STUFEN.filter(function (f) { return e.hp / e.maxhp <= f; }).length;
    if (soll > e.phase && D.ruecklauf.phasen.indexOf(soll) >= 0) { ausholen(e, S); return; }
    if (soll > e.phase && Q.phase(e, STUFEN, 40, 20)) { e.ring = e.wand = e.strahl = null; e.zahl = 0; e.lade = 0; S.halt = 0; m.t = Math.max(m.t, 1.6); e.nr = m.n; S.ter.forEach(function (b) { if (b.kind === 'spiegel' && !b.dead) FX.boom(b.x, b.y, '#c8f4ff', 1, 16, { extra: 8 }); if (b.kind === 'spiegel' || b.kind === 'spur') b.dead = true; }); }
    const ph = e.phase, schlag = m.n !== e.nr; if (schlag) { e.nr = m.n; e.zahl++; FX.ring(e.x, e.y, 80, D.color, 0.35); }
    flug(e, W / 2 + Math.sin(e.w * 0.35) * 26, 150 + Math.sin(e.w * 0.8) * 5, 70, dt);
    e.t1 -= dt; e.t2 -= dt;
    if (e.strahl) { e.strahl.t += dt; if (e.strahl.t > e.strahl.sek + 0.05 + e.strahl.dauer) e.strahl = null; }
    else e.za = e.za + sys.wrapA(-DOWN + e.nr * TAU / 12 - e.za) * Math.min(1, 6 * dt);   // Ruhe: der große Zeiger tickt weiter
    const von = function () { return [e.x, e.y + 62 * Z]; };
    /* Pendel: hängt unten am Blatt; in Phase 4 zeigt es auf die nächste Gasse */
    const pz = ph === 4 ? (PENDEL[(e.zahl + (m.t < 1 ? 1 : 0)) % 4] - 0.5) * -1.5 : 0.5 * Math.cos((m.per - m.t) / m.per * TAU); e.pa = e.pa + (pz - e.pa) * Math.min(1, 4 * dt);
    e.lade = Math.max(0, e.lade - 2 * dt);
    if (ph === 1 || ph === 5) {
      const strahlt = ph === 1 || e.zahl % 2 === 1;
      if (schlag) { if (strahlt) zeiger(e, ph === 1 ? 2.3 : Math.min(1.7, m.per - 0.3 - an1), (ph === 1 ? e.zahl : e.zahl >> 1) % 2 ? 1 : -1); else kreis(e, 26, 116); e.t1 = 1.6; if (ph === 5) m.per = Math.max(2.8, m.per - 0.3); }
      if (e.t1 <= 0) { e.t1 = ph === 1 ? 1.4 : 1.9; const q = von(); sys.salvo(e.arms[1].w, q[0], q[1], toP(q[0], q[1]), { n: ph === 1 ? 5 : 3, arc: ph === 1 ? 1.1 : 0.5, sp: 138, r: 5.5 }); }
    } else if (ph === 2) {
      if (schlag) { S.halt = D.halt; SP.audio.play('reflect', { vol: 0.5, k: 0.6 }); FX.ring(e.x, e.y, 300, '#ffffff', 0.5); }
      if (!(S.halt > 0) && !e.ring && e.t1 <= 0 && m.t > 1) { kreis(e, 24, 118); e.t1 = 1.75; }
      if (!(S.halt > 0) && e.t2 <= 0) { e.t2 = 2.6; const q = von(), a = sys.vorhalt(q[0], q[1], 150); sys.salvo(e.arms[1].w, q[0], q[1], a, { n: 3, arc: 0.32, sp: 140, r: 5.5 }); }
    } else if (ph === 3) {
      if (schlag && e.zahl % 2 === 1) {
        const w = WELT[(e.zahl >> 1) % 3];
        if (w === 'spiegel') for (let s = -1; s <= 1; s += 2) { const b = sys.platte(W / 2 + s * 120, -70, 116, s * 50); b.speed = 95; b.frei = true; }
        else if (w === 'sturm') { const a = SP.rng() < 0.5; G.TER.sturm.start({ von: e, warn: 2.4, dur: 1.2, schilde: a ? [0.2, 0.7] : [0.3, 0.8] }); S.ter.forEach(function (b) { if (b.kind === 'sturm' || b.kind === 'schild') b.frei = true; }); }
        else { sys.spur(cap(p.x, 26, W - 26), 'drone', e); sys.biss(0.27, e).frei = true; }
      }
      if (e.t1 <= 0 && !S.ter.some(function (b) { return b.kind === 'sturm'; })) { e.t1 = 1.7; const q = von(); sys.salvo(e.arms[1].w, q[0], q[1], sys.vorhalt(q[0], q[1], 140), { n: 5, arc: 1.3, sp: 142, r: 5.5 }); }
    } else {
      if (!e.wand && m.t < an2) { e.wand = { x: PENDEL[(e.zahl + 1) % 4] * W, y: cap(p.y, V.H * 0.6, V.H - V.bot) }; spalt(e, von, e.wand.x, e.wand.y, D.gasse, an2); }
      if (e.wand) e.lade = 1 - Math.min(an2, m.t) / an2;
      if (schlag && e.wand) { const q = von(); reihe(e.arms[1].w, q[0], q[1], e.wand.x, e.wand.y, D.gasse, 3.1, 5.5); e.wand = null; e.t1 = 1.4; }
      if (e.t1 <= 0 && m.t > 1.2) { e.t1 = 9; const q = von(); e.ziel = sys.vorhalt(q[0], q[1], 180); e.burst = 3; e.bt = 0; }
      Q.burst(e, dt, 0.14, function () { const q = von(); sys.salvo(e.arms[1].w, q[0], q[1], e.ziel, { n: 1, sp: 170, r: 5.5 }); });
    }
    if (e.ring) {
      if (!(S.halt > 0)) e.ring.t += dt; e.lade = Math.min(1, e.ring.t / e.ring.sek);
      if (e.ring.t >= e.ring.sek) { sys.salvo(e.arms[1].w, e.x, e.y, e.ring.a + Math.PI, { n: e.ring.n, arc: TAU - D.luecke * RAD, sp: e.ring.sp, r: 5.5 }); e.ring = null; }
    }
  }
})();
