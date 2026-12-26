/* Verhalten der Gegner mit Charakter (Werte: js/data/typen-neu.js, Bild: js/gfx/typen-neu.js).
     Puffer   bläst sich nach dem erlittenen Schaden auf (e.luft), lässt die Luft wieder ab und zerplatzt in einen Stachelring, der alle trifft
     Dangler  seilt sich ab, pendelt und spuckt Netze; ist der Faden ab, fällt sie harmlos durchs Bild und reißt andere mit
     Angler   lauert im Dunkeln hinter einer falschen Münze und beißt zu, wenn jemand sie holen will
     Parrot   schluckt mit offenem Schnabel jeden Schuss und spuckt danach genau so viele zurück
     Cuckoo   rückt im Takt vor, gepanzert; bei jedem vierten Schlag schnellt der Kuckuck an seiner Feder nach unten
     Switchback  fünf gekuppelte Rumpfglieder in Schlangenlinien; nur das vorderste feuert. Fehlt eines in der Mitte, fahren zwei Schiffe weiter */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, TAU = Math.PI * 2;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  /* Darf der Gegner gerade etwas gegen das Schiff tun? */
  const darf = function (e) { const S = G.S; return !S.test && !S.over && !S.p.dead && !sys.blind(e) && !(S.endlos && sys.endlosDicht()); };

  /* ---------- Puffer ---------- */
  /* e.luft: k = Luft 0..1 (federt nach), soll = Ziel, ruhe = Sekunden seit dem letzten Schaden, zisch = lässt gerade Luft ab, wut = frisch getroffen 1..0 */
  G.AI.puffer = function (e, dt, d) {
    const Q = d.luft, L = e.luft || (e.luft = { z: e.z, r: e.r, R: e.R, hp: e.maxhp, soll: 0, k: 0, v: 0, ruhe: 9, zisch: false, wut: 0, stufe: 0 });
    const weg = (L.hp - e.hp) / e.maxhp; L.hp = e.hp;
    if (weg > 1e-5) {
      L.soll = Math.min(1, L.soll + weg * Q.je); L.ruhe = 0; L.wut = 1; L.zisch = false;
      const n = Math.floor(L.soll * 3.01); if (n > L.stufe) SP.audio.play('shotOrb', { vol: 0.9, k: 0.8 + 0.25 * n }); L.stufe = n;
    } else {
      L.ruhe += dt; L.wut = Math.max(0, L.wut - dt / 0.5);
      const z = L.ruhe > Q.halt && L.soll > 0; if (z && !L.zisch) SP.audio.play('seufzer', { vol: 0.8 }); L.zisch = z;
      if (z) { L.soll = Math.max(0, L.soll - dt / Q.ab); L.stufe = Math.floor(L.soll * 3.01); }
    }
    L.v += ((L.soll - L.k) * 260 - L.v * 15) * dt; L.k = Math.max(-0.05, L.k + L.v * dt);
    const g = 1 + (Q.voll - 1) * L.k; e.z = L.z * g; e.r = L.r * g; e.R = L.R * g;
    /* gemütlich abwärts; die abgelassene Luft treibt ihn im Zickzack zurück */
    e.x += Math.cos(e.t * 1.3 + e.x0) * 26 * dt; e.y += d.speed * (1 - Q.zaeh * cap(L.k, 0, 1)) * dt;
    if (L.zisch) { e.x += Math.sin(e.t * 11) * Q.duese * dt; e.y -= Q.duese * dt; }
    e.x = cap(e.x, e.r + 4, W - e.r - 4);
  };
  /* Zerplatzt: je praller, desto mehr Stacheln, gleichmäßig verteilt und so langsam, dass zwischen ihnen immer Platz bleibt. Senkrecht unter ihm liegt eine Lücke. */
  function stacheln(e) {
    const S = G.S, q = e.def.stacheln, L = e.luft; if (S.test || S.over || S.p.dead || e.y < -10 || e.y > V.H || (S.endlos && sys.endlosDicht())) return;
    const n = Math.round(q.von + (q.bis - q.von) * cap(L ? L.k : 0, 0, 1));
    for (let i = 0; i < n; i++) { const a = Math.PI / 2 + (i + 0.5) / n * TAU, b = sys.eShot(e.x + Math.cos(a) * e.r * 0.7, e.y + Math.sin(a) * e.r * 0.7, a, q.speed, { dmg: q.dmg }); b.stachel = q.wucht * S.L.hpMul; b.wer = e.def.name; }
    FX.ring(e.x, e.y, e.r * 2.2, '#fff2d0', 0.25);
  }
  const rest = G.huelle('rest', function (e) { if (e.def.rest === 'puffer') stacheln(e); else if (e.def.rest === 'angler') { if (!G.S.test && !G.S.over && e.y > 0) sys.dropSmall(e.x, cap(e.y, 20, V.H - 120)); } else rest(e); });
  /* Stacheln treffen auch andere Gegner. Eine Mine zünden sie; jeder Stachel steckt nur einmal. */
  const flug = G.huelle('updateEnemyShots', function (dt) {
    flug(dt); const S = G.S;
    for (const b of S.eb) if (b.stachel && !b.dead) for (const e of S.enemies) {
      if (e.dead || e.boss || e.zu || e.def.solid || !sys.near(e, b.x, b.y, b.r)) continue;
      b.dead = true; if (e.def.ai === 'mine') e.t = Math.max(e.t, e.def.fuse); else sys.damage(e, b.stachel, false);
      break;
    }
  });

  /* ---------- Dangler ---------- */
  /* e.seil: ax, ay = Aufhängung · l = Länge, soll = Ziel des Rucks, ende = volle Länge · w = Ausschlag, uhr = Zeit des Pendels · hoch = klettert · an = Beine angezogen 0..1 · spuck = kurz nach dem Spucken 1..0
     e.sturz: Der Faden ist ab: v = Falltempo, zeit */
  const FADEN = 9;   // Abstand der Trefferkreise auf dem Faden
  function abseilen(e, d) {
    const q = d.seil, l = V.H * (q.tief[0] + (q.tief[1] - q.tief[0]) * (e.ty - 90) / 150);   // ty: Zufall aus spawnEnemy
    e.x = e.x0 = cap(e.x, 60, W - 60); e.seil = { ax: e.x, ay: -14, l: Math.max(4, e.y + 14), v: 0, soll: 20, ende: l, ruck: 0.2, w: 0, uhr: e.x < W / 2 ? 0 : 0.5, hoch: false, an: 0, spuck: 0, n: 0 };
    const f = sys.spawnBrood('danglerfaden', e.x, 0); f.von = e; f.z = 1; f.r = f.R = 4; f.tarn = true; e.faden = f;
  }
  /* Der Faden liegt als Kette kleiner Kreise zwischen Aufhängung und Spinne */
  G.AI.danglerfaden = function (f) {
    const e = f.von; if (!e || e.dead || !e.seil) { f.dead = f.gone = true; return; }
    const s = e.seil, dx = e.x - s.ax, dy = e.y - s.ay, l = Math.sqrt(dx * dx + dy * dy) - e.r, n = Math.max(1, Math.floor(l / FADEN)), h = []; f.x = s.ax + dx / 2; f.y = s.ay + dy / 2;
    for (let i = 0; i < n; i++) { const k = (i + 0.5) / n * l / (l + e.r) - 0.5; h.push([dx * k, dy * k, 4]); }
    sys.setHits(f, h);
  };
  SP.ENEMIES.danglerfaden.nah = function () { };   // hält niemanden auf
  SP.ENEMIES.danglerfaden.treffer = function (f) { if (f.von && !f.dead && f.y > -200) { f.dead = f.gone = true; reisst(f.von); } return 0; };
  function reisst(e) {
    if (e.dead || !e.seil) return;
    e.sturz = { v: -60, zeit: 0, l: Math.min(46, e.seil.l), s: e.seil.w > 0 ? 1 : -1 }; e.seil = null; if (e.faden) e.faden.dead = e.faden.gone = true;
    SP.audio.play('energyEmpty', { vol: 0.7 }); FX.ring(e.x, e.y - e.r - 6, 14, '#ffffff', 0.2);
  }
  function faellt(e, dt, d) {
    const S = G.S, q = d.sturz, F = e.sturz, tempo = sys.gegnerTempo(); F.zeit += dt; F.v = Math.min(q.v, F.v + q.g * dt); e.y += F.v / tempo * dt; e.x += F.s * 14 * dt; e.rot += F.s * 2.6 * dt;
    for (const o of S.enemies) {   // was im Weg ist, kommt mit
      if (o === e || o.dead || o.boss || o.zu || o.def.solid || o.sturz || !sys.near(o, e.x, e.y, e.r)) continue;
      if (o.seil) { reisst(o); continue; }
      sys.damage(o, q.wucht * S.L.hpMul, false); if (!o.dead) { sys.kill(e); return; }
    }
    if (e.y > V.H - 6) sys.kill(e);   // unten angekommen: Der Abschuss zählt
  }
  G.AI.dangler = function (e, dt, d) {
    if (e.sturz) { faellt(e, dt, d); return; }
    if (!e.seil) abseilen(e, d);
    const s = e.seil, q = d.seil, n = d.netz; s.spuck = Math.max(0, s.spuck - dt / 0.35);
    if (e.t > q.hang) s.hoch = true;
    if (s.hoch) { s.l -= q.hoch * (0.55 + 0.45 * Math.sin(e.t * 16)) * dt; s.w *= 1 - 1.5 * dt; s.an = Math.max(0, s.an - 4 * dt); if (s.l < -10) { e.dead = e.gone = true; return; } }
    else {
      if (s.soll < s.ende && (s.ruck -= dt) <= 0) { s.ruck = q.takt; s.soll = Math.min(s.ende, s.soll + q.ruck); }
      s.v += ((s.soll - s.l) * 70 - s.v * 10) * dt; s.l += s.v * dt;   // federt am Ende jedes Rucks
      const da = s.soll >= s.ende; s.auf = Math.min(1, (s.auf || 0) + dt * (da ? 0.7 : 0.12));
      const alt = s.uhr; s.uhr += dt / q.dauer; s.w = q.schwung * s.auf * Math.sin(s.uhr * TAU);
      /* Umkehrpunkte bei einem und bei drei Vierteln: Vorher zieht sie die Beine an, dort spuckt sie */
      const bis = (0.75 - (s.uhr + 0.25) % 0.5 - 0.25) * q.dauer, vor = Math.min(sys.ansage(e, n.vor), q.dauer * 0.4), will = da && s.auf > 0.6 && !e.arm && darf(e) && e.y > 30;
      if (!will) s.ziel = false; else if (!s.ziel && bis <= vor && bis > vor * 0.85) s.ziel = true;   // nur mit voller Ansage: Wer erst danach bereit ist, lässt diesen Umkehrpunkt aus
      s.an = s.ziel ? cap(1 - bis / vor, 0, 1) : Math.max(0, s.an - dt * 6);
      if (Math.floor((alt + 0.25) * 2) !== Math.floor((s.uhr + 0.25) * 2) && s.ziel) {
        s.ziel = false; s.spuck = 1; s.an = 0; s.v -= 90; const a = Math.PI / 2 + (e.x > s.ax ? 1 : -1) * n.schraeg;
        const b = sys.eShot(e.x, e.y + e.r, a, n.speed, { dmg: n.dmg, r: n.r, hit: n.hit, look: 'ring' }); b.wer = d.name; SP.audio.play('shotOrb', { vol: 0.5, k: 0.7 });
      }
    }
    e.x = cap(s.ax + Math.sin(s.w) * s.l, 14, W - 14); e.y = s.ay + Math.cos(s.w) * s.l;
  };
  SP.ENEMIES.dangler.nah = function (e, dt) { if (!e.sturz) sys.rammen(e, dt); };   // im Fall tut sie niemandem etwas

  /* ---------- Angler ---------- */
  /* e.maul: k = Maul offen 0..1 · wach = 0 kaum zu sehen, 1 ganz da · lx, ly = Köder (Grundmaß) · zu = Sekunden bis zum Biss, −1 = keiner · satt = kaut noch so lange */
  G.AI.angler = function (e, dt, d, p) {
    const q = d.koeder, M = e.maul || (e.maul = { k: 0, wach: 0, lx: 0, ly: q.y, zu: -1, satt: 0, hp: e.hp, schreck: 0 }), S = G.S;
    e.y += d.speed * (M.zu >= 0 || M.satt > 0 ? 0.3 : 1) * dt; e.x = cap(e.x + Math.cos(e.t * 0.7 + e.x0) * 16 * dt, e.r + 4, W - e.r - 4);
    M.lx = 7 * Math.sin(e.t * 1.7 + e.x0); M.ly = q.y + 2.5 * Math.sin(e.t * 2.9);
    if (e.hp < M.hp - 1e-5) M.schreck = 1.2; M.hp = e.hp; M.schreck = Math.max(0, M.schreck - dt);
    const x = p.x - e.x - M.lx * e.z, y = p.y - e.y - M.ly * e.z, l = Math.sqrt(x * x + y * y), da = !p.dead && !S.over && !S.test && !sys.blind(e) && e.y > 0;
    const nah = da && M.satt <= 0 ? cap(1.5 - l / q.seh * 1.5, 0, 1) : 0, ziel = M.satt > 0 || M.zu >= 0 ? 1 : Math.max(nah > 0 ? 0.35 + 0.65 * nah : 0, M.schreck > 0 ? 1 : 0);
    M.wach += (ziel - M.wach) * Math.min(1, dt * (ziel > M.wach ? 7 : 1.6)); M.k += ((M.satt > 0 ? 0 : nah) - M.k) * Math.min(1, dt * 9);
    if (M.satt > 0) { M.satt -= dt; return; }
    const r = q.r * e.z + 9 * SP.SIZE.ship;
    if (M.zu < 0) { if (da && l < r) { M.zu = q.schnapp; SP.audio.play('shotCannon', { vol: 0.9, k: 0.8 }); } return; }
    if ((M.zu -= dt) > 0) return;
    M.zu = -1; M.satt = q.satt; M.k = 0; SP.audio.play('hit', { vol: 1 }); S.shake = Math.max(S.shake, 4); FX.ring(e.x + M.lx * e.z, e.y + M.ly * e.z, 30, '#ffffff', 0.25);
    if (da && l < r + 12) sys.hurt(q.dmg * S.L.dmgMul, { wer: d.name + ' Bite', hit: q.hit }, 0, 1);
  };
  SP.ENEMIES.angler.nah = function (e, dt) {   // Während er kaut, hält er das Schiff nicht auf: Der Haken zieht es an sein Maul, von dort kommt es sofort weg
    if (e.y > V.H + 60) { e.dead = e.gone = true; return; }
    if (!(e.maul && (e.maul.satt > e.def.koeder.satt - 1.4 || e.maul.zu >= 0))) sys.rammen(e, dt);
  };

  /* ---------- Parrot ---------- */
  /* e.kropf: art = zu | offen | kauen | spucken, t = Restzeit · n = verschluckte Schüsse, spei = davon schon ausgespuckt · auf = Schnabel offen 0..1 · frei = so viele darf er noch zählen · leer = ging leer aus */
  G.AI.parrot = function (e, dt, d) {
    const q = d.kropf, K = e.kropf || (e.kropf = { art: 'zu', t: 0.7, n: 0, spei: 0, auf: 0, frei: 3, leer: 0, gulp: 0, ruck: 0 }), S = G.S;
    if (e.t > q.bleibt && K.art === 'zu') { e.y -= d.speed * 1.5 * dt; K.auf = Math.max(0, K.auf - 6 * dt); if (e.y < -40) e.dead = e.gone = true; return; }
    const ty = 50 + e.ty * 0.75; if (e.y < ty) e.y += d.speed * dt; else { const v = K.art === 'zu' ? 1 : 0.35; e.x += e.vx * v * dt; e.y += Math.cos(e.t * 5.5) * 16 * dt; }
    if (e.x < e.r + 16) e.vx = Math.abs(e.vx); else if (e.x > W - e.r - 16) e.vx = -Math.abs(e.vx);
    K.frei = Math.min(4, K.frei + q.rate * dt); K.gulp = Math.max(0, K.gulp - dt / 0.18); K.ruck = Math.max(0, K.ruck - dt / 0.12); K.leer = Math.max(0, K.leer - dt);
    K.auf += ((K.art === 'offen' || K.art === 'spucken' ? 1 : 0) - K.auf) * Math.min(1, dt * 16);
    if (K.art === 'offen') e.burn = e.burnT = 0;   // auch Feuer schluckt er
    if ((K.t -= dt) > 0 || e.y < 24) return;
    if (K.art === 'zu') { if (S.p.dead) return; K.art = 'offen'; K.t = q.offen; K.n = K.spei = 0; }
    else if (K.art === 'offen') { K.art = K.n ? 'kauen' : 'zu'; K.t = K.n ? sys.ansage(e, q.kauen) : q.zu; if (!K.n) K.leer = q.zu; }
    else if (K.art === 'kauen') { K.art = 'spucken'; K.t = 0; }
    else {
      const f = d.spucke; if (K.spei < K.n && darf(e)) {
        const a = Math.PI / 2 - (K.spei - (K.n - 1) / 2) * f.abstand, b = sys.eShot(e.x + Math.cos(a) * e.r * 0.8, e.y + e.r * 0.5 + Math.sin(a) * e.r * 0.5, a, f.speed, { dmg: f.dmg }); b.wer = d.name; K.ruck = 1; if (!(K.spei % 3)) SP.audio.play('shotSpread', { vol: 0.7, k: 1.2 });
        K.spei++; K.t = f.takt; return;
      }
      K.art = 'zu'; K.t = q.zu; K.n = K.spei = 0;
    }
  };
  SP.ENEMIES.parrot.treffer = function (e, d) {
    const K = e.kropf; if (!K || K.art !== 'offen') return d;
    if (K.frei >= 1 && K.n < e.def.kropf.max) { K.frei--; K.n++; K.gulp = 1; if (K.n % 2) SP.audio.play('shotOrb', { vol: 0.6, k: 0.9 + 0.1 * K.n }); }
    return 0;
  };

  /* ---------- Cuckoo ---------- */
  /* e.uhr: n = Schlag, i = der wievielte von vieren, k = Fortschritt des Schritts · lang = Feder ausgefahren 0..1, v = ihr Tempo, raus = noch so lange draußen · bereit = Zittern vorher 0..1 · traf = dieser Stoß hat schon getroffen */
  function schlag(u) {   // Nummer des Schlags und Rest bis zum nächsten
    const m = sys.takt(), z = m ? m.per / 4 : u.takt, v = m ? m.per - m.t : 0; return m ? { n: m.n * 4 + Math.floor(v / z + 1e-6), rest: z - v % z } : { n: Math.floor(G.S.t / z), rest: z - G.S.t % z };
  }
  G.AI.cuckoo = function (e, dt, d) {
    const q = d.uhr, f = d.feder, z = schlag(q), S = G.S, U = e.uhr || (e.uhr = { n: z.n, n0: z.n + (SP.rng() < 0.5 ? 1 : 0), i: 0, k: 1, vx: e.x, vy: e.y, zx: e.x, zy: Math.max(e.y, 34), s: e.x < W / 2 ? 1 : -1, lang: 0, v: 0, raus: 0, bereit: 0, traf: false });
    if (e.t <= dt * 1.5) { U.vy = e.y; U.k = 0; }
    if (U.n !== z.n) {
      U.n = z.n; U.i = (z.n - U.n0 + 8) % 4;
      if (U.i === 3 && darf(e) && e.y > 30 && e.y < V.H * 0.6) { U.raus = f.drin; U.traf = false; SP.audio.play('split', { vol: 1 }); }
      else if (U.raus <= 0) { U.vx = e.x; U.vy = e.y; U.k = 0; U.s = -U.s; U.zx = cap(e.x + U.s * 12, 26, W - 26); U.zy = e.y + q.schritt * (e.t > 18 ? 2 : 1); SP.audio.play('click', { vol: 0.5, k: 0.6 }); }
    }
    if (U.k < 1) { U.k = Math.min(1, U.k + dt / 0.5); const k = U.k * U.k * (3 - 2 * U.k); e.x = U.vx + (U.zx - U.vx) * k; e.y = U.vy + (U.zy - U.vy) * k; }
    const an = sys.ansage(e, f.vor); U.bereit = U.raus <= 0 && U.i === 2 && z.rest < an && e.y > 0 && e.y < V.H * 0.6 ? 1 - z.rest / an : 0;
    /* Feder: schnellt hinaus und wippt, zieht ihn gemächlich zurück */
    if (U.raus > 0) { U.raus -= dt; U.v += ((1 - U.lang) * 700 - U.v * 21) * dt; U.lang += U.v * dt; if (U.raus <= 0) { U.v = 0; SP.audio.play('remove', { vol: 0.5 }); } }
    else U.lang = Math.max(0, U.lang - dt / 0.4);
    const da = U.lang > 0.05, l = [[0, 0, 19]]; e.block = !da;
    if (da) { const w = U.lang * f.weit; l.push([0, 14 + w, f.r]); for (let y = 24; y < w; y += 12) l.push([0, y, 4]); }
    sys.setHits(e, l); e.all = [[0, 0, 19 * e.z]];   // Zusammenstoß gibt es nur mit dem Häuschen; der Kuckuck hat seine eigene Regel
  };
  SP.ENEMIES.cuckoo.nah = function (e, dt) {
    const S = G.S, p = S.p, U = e.uhr, f = e.def.feder; if (e.y > V.H + 50) { e.dead = e.gone = true; return; }
    sys.rammen(e, dt); if (e.dead || !U || U.traf || U.raus <= 0 || p.dead || S.over) return;
    const y = e.y + (14 + U.lang * f.weit) * e.z, r = f.r * e.z + 9 * SP.SIZE.ship, x = p.x - e.x, oben = e.y + 20 * e.z;
    if (Math.abs(x) > r || p.y < oben || p.y > y + r || (p.y > y && x * x + (p.y - y) * (p.y - y) > r * r)) return;
    U.traf = true; sys.hurt(f.dmg * S.L.dmgMul, { wer: e.def.name, hit: f.hit }, x < 0 ? -0.5 : 0.5, 1);
  };

  /* ---------- Switchback ---------- */
  /* Jedes Glied ist ein eigener Gegner: So treffen Strahl, Welle, Flamme und Suchgeschoss ohne Sonderregel. e.glied: vor, nach = Nachbarn an der Kupplung · nr = Platz · w = Fahrtrichtung ·
     s = Stelle in der Schlinge (Bogenmaß) · auf = Bug offen 0..1 · t = Sekunden bis zum Schuss · glut = Rohr 0..1 · ruck = Rückstoß 1..0. Ein Glied ohne vor führt. */
  const kuppel = function (e, d) {
    const Z = d.zug; let v = e; e.glied = { vor: null, nach: null, nr: 0, w: Math.PI / 2, s: e.x0 < W / 2 ? Math.PI : 0, auf: 1, t: d.bug.takt * (0.4 + 0.5 * SP.rng()), glut: 0, ruck: 0 };
    for (let i = 1; i < Z.glieder; i++) {
      const o = sys.spawnEnemy(e.type, e.x, v.y - Z.abstand * e.z); o.hp = o.maxhp = e.maxhp; o.z = e.z; o.r = e.r; o.R = e.R;
      o.glied = { vor: v, nach: null, nr: i, w: Math.PI / 2, s: 0, auf: 0, t: 9, glut: 0, ruck: 0 }; v.glied.nach = o; v = o;
    }
  };
  /* Eis und Elektro an einem Glied bremsen den ganzen Zug: 0 = steht */
  const bremse = function (e) {
    const Q = SP.ZUSTAND.kalt.slow, eigen = e.coldT > 0 ? Q : 1; let k = 1;
    for (let o = e; o && !o.dead; o = o.glied.nach) { if (o.haltT > 0) return 0; if (o.coldT > 0) k = Q; }
    return k / eigen;   // die eigene Kälte steckt schon in dt
  };
  G.AI.switchback = function (e, dt, d) {
    if (!e.glied) kuppel(e, d);
    const S = G.S, Z = d.zug, B = d.bug, g = e.glied, tempo = sys.gegnerTempo(); if (g.nach && g.nach.dead) g.nach = null;
    g.ruck = Math.max(0, g.ruck - dt / 0.18);
    if (g.vor && g.vor.dead) {   // das Glied davor ist weg: dieses führt jetzt und dreht zur anderen Seite ab als der Rest vorn
      let k = g.vor; const weg = k.gone; while (k.glied.vor && !k.glied.vor.dead) k = k.glied.vor;
      const a = Math.asin(cap((g.w - Math.PI / 2) / Z.kurve, -1, 1)), links = k.dead ? e.x > W / 2 : Math.cos(k.glied.s) < 0;   // links: Fahrtrichtung wächst
      g.s = weg ? k.glied.s : links ? a : Math.PI - a; g.vor = null; g.t = B.neu; if (!weg) FX.ring(e.x + Math.cos(g.w) * e.r, e.y + Math.sin(g.w) * e.r, 13, '#ffb066', 0.25);
    }
    if (g.vor) {   // gekuppelt: hängt am Glied davor
      const v = g.vor, x = v.x - e.x, y = v.y - e.y, l = Math.sqrt(x * x + y * y) || 1, zug = Math.min(l - Z.abstand * e.z, 2.2 * d.speed * tempo * Math.max(dt, 1 / 120));
      if (zug > 0) { e.x += x / l * zug / tempo; e.y += y / l * zug / tempo; }
      g.w = Math.atan2(y, x); e.rot = g.w - Math.PI / 2 || 1e-4; return;
    }
    const f = dt * bremse(e); g.auf = Math.min(1, g.auf + f / 0.6); g.s += d.speed * tempo * f / Z.laenge * TAU;
    const soll = Math.PI / 2 + Z.kurve * Math.sin(g.s) - cap((Z.rand - e.x) / Z.rand, 0, 1.3) * 1.5 + cap((e.x - W + Z.rand) / Z.rand, 0, 1.3) * 1.5;
    g.w += cap(cap(soll, 0.15, Math.PI - 0.15) - g.w, -Z.dreh * f, Z.dreh * f);
    e.x += Math.cos(g.w) * d.speed * f; e.y += Math.sin(g.w) * d.speed * f; e.rot = g.w - Math.PI / 2 || 1e-4;
    /* Das Geschütz sitzt starr im Bug: Es feuert dorthin, wohin das Schiff zeigt */
    if (!darf(e) || e.y < 10 || e.y > V.H * 0.72) { g.glut = Math.max(0, g.glut - dt * 3); return; }
    g.t -= f; g.glut = cap(1 - g.t / B.vor, 0, 1);
    if (g.t > 0 || g.auf < 1 || Math.abs(g.w - Math.PI / 2) > B.winkel) return;
    g.t = B.takt * SP.foe('takt', S.stufe); g.glut = 0; g.ruck = 1;
    const m = 21 * e.z, b = sys.eShot(e.x + Math.cos(g.w) * m, e.y + Math.sin(g.w) * m, g.w, B.speed * sys.shotV(), { dmg: B.dmg, r: B.r }); b.wer = d.name;
  };
})();
