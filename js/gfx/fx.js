/* Effekte ohne Einfluss auf das Spiel (VFX.md, Aufgaben 1 und 2): Partikelsystem mit festem Vorrat, Rauch, Ringe,
   Zeitplan für Abfolgen, Explosionsstufen, Brand, Treffer- und Waffenwirkung, Bildblitz, Treffer-Stopp.
   Regeln: Zufall nur aus dem eigenen Generator (fxRand), nie aus Math.random oder SP.rng – Effekte nehmen der Simulation
   keine Zufallszahlen weg. Nichts hier ändert Spielzustand; an Spielobjekten werden nur Anzeige-Merker abgelegt
   (wasBurn, fxX/fxY, bt*, bpts, charEnd, beamEnd, beamCol an Gegnern; ct/et/gt/st an Geschossen; mz/mzA an Waffen).
   Im Zeitraffer (fx.mute) entsteht nichts. Öffentlich: SP.fx.* */
(function () {
  'use strict';
  const SP = window.SP, TAU = Math.PI * 2;
  const fx = SP.fx = {};

  /* Obergrenzen und Mengen je Qualitätsstufe 0 / 1 / 2 (VFX.md Abschnitt 4) */
  const LOOK = {
    cap: [300, 800, 1600],     // lebende Partikel
    capS: [0, 60, 120],        // Rauchwolken
    born: [60, 120, 220],      // neue Partikel je Bild (Blitze ausgenommen)
    k: [0.35, 0.6, 1],         // Mengenfaktor
    rings: [32, 48, 64],
    burnShare: 0.35,           // Anteil des Vorrats, den Brand-Partikel höchstens belegen
    smoke: '#4a423c', smokeA: 0.34
  };
  const SPARK = 0, EMBER = 1, SHARD = 2, GLOW = 3, FLAME = 4;
  fx.SPARK = SPARK; fx.EMBER = EMBER; fx.SHARD = SHARD; fx.GLOW = GLOW; fx.FLAME = FLAME;
  fx.q = 2;

  const FIRE = ['#fff6c8', '#ffd24d', '#ff8a3d', '#ff3d2e', '#7a1a0a'];
  const ROCK = ['#ffd0a0', '#b98a66', '#6a4a36'];
  const GOLD = ['#ffffff', '#ffe066', '#ffb01a'];
  const WHITE = ['#ffffff'];
  fx.FIRE = FIRE; fx.ROCK = ROCK; fx.GOLD = GOLD;

  /* Explosionsstufen (VFX.md 2.3). r = Vorgabe-Radius, flash/ft = Lichtblitz (× r, Dauer), sf = Bildblitz,
     fl/f0/f1 = Feuerball (Stück, Größe von–bis), sp/v0/v1/l0/l1 = Funken, sh = Trümmer, em = Glut, sm = Rauch,
     glow = Dauer des Nachglühens. */
  const STAGE = [null,
    { r: 11, flash: 2.6, ft: 0.11, sf: 0,    fl: 8,  f0: 5, f1: 13, fv: 70,  sp: 20, v0: 80,  v1: 300, l0: 0.25, l1: 0.6, sh: 4,  em: 5,  sm: 2,  glow: 0.6, shake: 2.5, stop: 0 },
    { r: 16, flash: 2.8, ft: 0.13, sf: 0,    fl: 13, f0: 6, f1: 17, fv: 90,  sp: 34, v0: 100, v1: 380, l0: 0.25, l1: 0.65, sh: 7,  em: 9,  sm: 4,  glow: 0.9, shake: 4,   stop: 0 },
    { r: 22, flash: 3.1, ft: 0.16, sf: 0,    fl: 20, f0: 7, f1: 21, fv: 115, sp: 56, v0: 120, v1: 460, l0: 0.3,  l1: 0.8, sh: 12, em: 14, sm: 8,  glow: 1.4, shake: 7,   stop: 0.04 },
    { r: 28, flash: 3.4, ft: 0.18, sf: 0,    fl: 28, f0: 8, f1: 27, fv: 140, sp: 80, v0: 140, v1: 520, l0: 0.3,  l1: 0.8, sh: 18, em: 20, sm: 12, glow: 1.8, shake: 10,  stop: 0.06 }];
  const NONE = {};

  /* ---------- Zustand ---------- */
  const P = [], SM = [], R = [];
  let n = 0, ns = 0, rn = 0, nb = 0, born = 0, peak = 0, dropped = 0;
  let seq = [], host = null, W = 400, H = 700, mute = false, clock = 0;
  let flashA = 0, flashD = 1, flashGap = 9, stopT = 0, stopAt = -9;
  let burnSeen = 0, burnScale = 1, starBudget = 6, blastHeat = 0;
  /* Größenfaktor der gerade erzeugten Effekte (SP.SIZE.fx): Partikel, Rauch und Ringe merken ihn sich (z); er verkleinert Bild
     und Flugweg zugleich. at(k, fn) erzeugt alles in fn mit der Größe k. */
  const K = SP.SIZE.fx;
  let Z = 1;
  function at(k, fn) { return function (a, b, c, d, e, f, g, h, i) { const z = Z; Z = k; const v = fn(a, b, c, d, e, f, g, h, i); Z = z; return v; }; }
  let accA = 0, accB = 0, accC = 0, accD = 0;   // Zeitgeber für Strahl-Partikel (Raten über dt)
  for (let i = 0; i < 1600; i++) P.push({ k: 0, x: 0, y: 0, vx: 0, vy: 0, drag: 0, g: 0, life: 0, max: 1, r0: 2, r1: 2, ramp: WHITE, c: null, rot: 0, vr: 0, trail: 0, tt: 0, tk: 0.35, a: 1, sh: 0, d: 0, z: 1, b: false, nr: 0 });
  for (let i = 0; i < 120; i++) SM.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, r0: 4, r1: 14, a: 0.3, d: 0, z: 1, b: false });
  for (let i = 0; i < 64; i++) R.push({ x: 0, y: 0, vx: 0, vy: 0, r: 4, r0: 4, max: 10, life: 0, t: 1, color: '#ffffff', lw: 2.5, delay: 0, star: false, z: 1 });

  /* ---------- Gemeinsames Budget ----------
     Teilchen und leuchtende Fläche des Bildes gegen die Grenze der Qualitätsstufe. Bei Andrang wird nicht alles dünner:
     benachbarte Explosionen verschmelzen zu einer größeren, ältere und kleinere klingen schneller aus, die jüngste große
     behält ihre volle Pracht, und große beginnen um wenige Bilder versetzt. Todesarten (deaths.js) fragen dieselbe Stelle. */
  const BUDGET = { stueck: [240, 420, 620], flaeche: [2, 2.8, 3.6] };   // flaeche in Spielfeldern
  let last = 0, nummer = 0, aktuell = 0, schutz = 0, knapp = 1, grosse = -9;
  const STATT = [];   // Explosionen der letzten Zehntelsekunden: x, y, st, t
  fx.budget = {
    last: function () { return last; },                          // 1 = ausgeschöpft
    voll: function (r) { return last < (r < 14 ? 0.8 : r < 20 ? 1 : 1.25); }   // darf ein Gegner dieser Größe in voller Fassung sterben?
  };

  /* ---------- Eigener Zufall (mulberry32) ---------- */
  let seed = 0x9e3779b9 | 0;
  function fxRand() {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  function fr(a, b) { return a + fxRand() * (b - a); }
  function N(x) { return Math.max(1, Math.round(x * LOOK.k[fx.q] * knapp)); }   // Stückzahl nach Qualität
  fx.rand = fxRand; fx.fr = fr;

  /* ---------- Leuchtsprites und Farbverläufe ---------- */
  const RAMP = {}, LEUCHT = SP.gfx.leucht, glowTex = LEUCHT.bild;   // js/gfx/leucht.js
  function objRamp(col) { return RAMP[col] || (RAMP[col] = ['#ffffff', '#fff2b0', col, col]); }
  function fireRamp(col) { return RAMP['x' + col] || (RAMP['x' + col] = ['#ffffff', '#fff2b0', col, col, '#7a1a0a']); }
  /* Weiche Leuchtscheibe an (x, y): r = sichtbarer Radius. Für Zeichenroutinen außerhalb (Strahl, Flamme, Rakete).
     Zwischen LEUCHT.start und LEUCHT.ende gelten Spielfeld-Koordinaten, sonst die von c. */
  fx.glow = function (c, x, y, r, col, a) {
    const s = r * 1.35;
    if (c.stift) { c.schein(x, y, s, col, a); return; }   // Zeichenstift der WebGL-Schicht
    if (LEUCHT.offen) { LEUCHT.scheibe(x, y, s, col, a); return; }
    c.globalAlpha = a; c.drawImage(glowTex(col), x - s, y - s, s * 2, s * 2);
  };

  /* ---------- Erzeugen ---------- */
  function part(k, x, y, vx, vy, life, must) {
    if (mute) return null;
    if (n >= LOOK.cap[fx.q]) { dropped++; return null; }
    if (!must) { if (born >= LOOK.born[fx.q]) { dropped++; return null; } born++; }
    const p = P[n++];
    p.k = k; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = p.max = life;
    p.drag = 0; p.g = 0; p.r0 = 2; p.r1 = 2; p.ramp = WHITE; p.c = null; p.rot = 0; p.vr = 0; p.trail = 0; p.tt = 0; p.tk = 0.35; p.a = 1; p.sh = 0; p.d = 0; p.z = Z; p.b = false; p.nr = aktuell;
    if (n > peak) peak = n;
    return p;
  }
  /* Öffentliche Fassung mit Optionsobjekt (drag, g, r0, r1, ramp, c, rot, vr, trail, a, must). */
  fx.part = function (k, x, y, vx, vy, life, o) {
    const p = part(k, x, y, vx, vy, life, o && o.must);
    if (p && o) for (const f in o) if (f !== 'must') p[f] = o[f];
    return p;
  };
  function smoke(x, y, vx, vy, life, r0, r1, a) {
    if (mute || ns >= LOOK.capS[fx.q]) return null;
    const s = SM[ns++];
    s.x = x; s.y = y; s.vx = vx; s.vy = vy; s.life = s.max = life; s.r0 = r0; s.r1 = r1; s.a = a || LOOK.smokeA; s.d = 0; s.z = Z;
    return s;
  }
  fx.smoke = smoke;
  function ring(x, y, max, color, life, o) {
    if (mute || rn >= LOOK.rings[fx.q]) return null;
    const r = R[rn++];
    r.x = x; r.y = y; r.vx = 0; r.vy = 0; r.r0 = 4 * Z; r.r = 4 * Z; r.max = max * Z; r.z = Z; r.life = r.t = life || 0.45; r.color = color; r.lw = 2.5; r.delay = 0; r.star = r.eck = false;
    if (o) { if (o.lw) r.lw = o.lw; if (o.delay) r.delay = o.delay; if (o.star) r.star = true; if (o.eck) r.eck = true; if (o.r0) r.r = r.r0 = o.r0 * Z; if (o.vx) r.vx = o.vx * Z; if (o.vy) r.vy = o.vy * Z; }
    return r;
  }
  fx.ring = ring;
  /* Einschlag am eigenen Schiff: Funken in Stoßrichtung und Druckwelle; k 0 = nur Funken (Rand), 1 = schwer, 2 = geschleudert */
  fx.impact = function (x, y, dx, dy, k) {
    sparks(x, y, N([5, 12, 24][k]), 90, [220, 340, 520][k], 0.18, 0.45, '#ffb03d', Math.atan2(dy, dx), 0.9, true);
    if (!k) return;
    ring(x, y, k > 1 ? 95 : 48, '#ffd9a0', k > 1 ? 0.4 : 0.28, { lw: k > 1 ? 5 : 3 });
    if (k > 1) { ring(x, y, 50, '#ffffff', 0.22, { lw: 3 }); glowP(x, y, 34, 6, 0.16, '#ffffff', 0.9, true); }
  };
  function later(t, fn) { if (!mute) seq.push({ t: t, fn: fn }); }
  fx.later = later;
  /* Schadenszahlen und Hinweise im Spielfeld; big: true = groß, 2 = Krit (mit Kontur, springt auf), 'fund' = Fundmeldung (Zeile am unteren Rand, render.js). Die Liste
     liegt am Spielzustand (texts) und entsteht auch im Zeitraffer – wie bisher. */
  fx.text = function (x, y, txt, color, big) {
    const S = host;
    if (S.texts.length > 45) S.texts.shift();
    S.texts.push({ x: x, y: y, txt: txt, color: color, big: big, life: big === 'fund' ? 1.7 : big === 2 ? 0.7 : 0.55, t0: S.t });
  };

  function glowP(x, y, r0, r1, life, col, a, must) {
    const p = part(GLOW, x, y, 0, 0, life, must);
    if (p) { p.r0 = r0; p.r1 = r1; p.ramp = RAMP['1' + col] || (RAMP['1' + col] = [col]); p.a = a; }
    return p;
  }
  function sparks(x, y, cnt, v0, v1, l0, l1, col, dir, spread, white) {
    for (let i = 0; i < cnt; i++) {
      const a = spread >= 3.2 ? fxRand() * TAU : dir + fr(-spread, spread), v = fr(v0, v1);
      const p = part(SPARK, x, y, Math.cos(a) * v, Math.sin(a) * v, fr(l0, l1));
      if (!p) return;
      p.drag = 4; p.c = fxRand() < white ? '#ffffff' : col;
    }
  }
  function flames(x, y, cnt, spreadR, v0, v1, r0, r1, l0, l1, ramp, g, al) {
    for (let i = 0; i < cnt; i++) {
      const a = fxRand() * TAU, d = fxRand() * spreadR * Z, v = fr(v0, v1);
      const p = part(FLAME, x + Math.cos(a) * d, y + Math.sin(a) * d, Math.cos(a) * v, Math.sin(a) * v, fr(l0, l1));
      if (!p) return;
      p.g = g; p.drag = 1.6; p.r0 = r0 * fr(0.8, 1.2); p.r1 = r1 * fr(0.8, 1.2); p.ramp = ramp; p.a = al || 0.22;

    }
  }
  function shards(x, y, cnt, col, v0, v1, l0, l1, burnK, s0, s1, sh) {
    for (let i = 0; i < cnt; i++) {
      const a = fxRand() * TAU, v = fr(v0, v1);
      const p = part(SHARD, x, y, Math.cos(a) * v, Math.sin(a) * v, fr(l0, l1));
      if (!p) return;
      p.drag = 1.2; p.vr = fr(-8, 8); p.rot = fxRand() * TAU; p.r0 = fr(s0, s1); p.c = col; p.sh = sh || 0;
      if (burnK >= 0) { p.trail = 0.05; p.tk = burnK; }
    }
  }
  function embers(x, y, cnt, v0, v1, g, l0, l1, col, up) {
    for (let i = 0; i < cnt; i++) {
      const a = up ? -Math.PI / 2 + fr(-0.9, 0.9) : fxRand() * TAU, v = fr(v0, v1);
      const p = part(EMBER, x, y, Math.cos(a) * v, Math.sin(a) * v, fr(l0, l1));
      if (!p) return;
      p.g = g; p.drag = 0.6; p.c = col; p.r0 = fxRand() < 0.5 ? 2 : 3; p.rot = fxRand() * 6;
    }
  }
  function shake(v) { if (host && !mute && host.shake < v) host.shake = v; }
  /* Reduzierte Blitze (Einstellungen, SP.save.blitze === false): Faktor für alles, was das ganze Bild kurz aufhellt, auch außerhalb dieser Datei */
  fx.blitzK = function () { return SP.save && SP.save.blitze === false ? 0.15 : 1; };
  function screenFlash(a, dur) {
    if (mute || flashGap < 0.35) return;
    a *= fx.blitzK();
    flashA = Math.max(flashA, a); flashD = a / (dur || 0.18); flashGap = 0;
  }
  /* Treffer-Stopp: hält die Simulation für s Sekunden fast an (nur in frame, nie im Zeitraffer). */
  fx.stop = function (s) {
    if (mute || (clock - stopAt < 0.3 && clock !== stopAt)) return;   // im selben Schritt gilt der längere
    stopAt = clock; stopT = Math.max(stopT, s);
  };
  fx.frameDt = function (dt) {
    if (stopT > 0) { stopT -= dt; return dt * 0.05; }
    return dt;
  };

  /* ---------- Explosionen (VFX.md 2.3) ----------
     o: ramp, fire (Feuerexplosion), rock, barrel, ringMax, flash (Bildblitz), extra (zusätzliche Trümmer),
        z (Größenfaktor, sonst nach Stufe), shake, stop, chain:false (keine Kette), quiet (Teil einer Kette: kein Stopp, kein Bildblitz). */
  function boom(x, y, color, st, r, o) {
    const z = Z; Z = o && o.z || (st >= 3 ? K.gross : K.klein); boom0(x, y, color, st, r, o); Z = z;
  }
  function boom0(x, y, color, st, r, o) {
    if (mute) return;
    o = o || NONE;
    st = Math.max(1, Math.min(4, st | 0));
    const frei = !o.ringMax && !o.stop && !o.flash;   // Boss und eigenes Schiff: immer unverändert
    if (frei && st >= 3 && !o.spaeter) {   // große nicht im selben Bild beginnen lassen
      const w = grosse + 0.05 - clock;
      if (w > 0 && w < 0.2) { grosse += 0.05; const q = Object.assign({}, o, { spaeter: true }); later(w, function () { boom(x, y, color, st, r, q); }); return; }
      grosse = clock;
    }
    if (st >= 3) SP.gfx.welt.schein(x, y, st > 3 ? 1.2 : 0.7, color);   // die Kulisse leuchtet mit
    while (STATT.length && (clock - STATT[0].t > 0.16 || clock < STATT[0].t)) STATT.shift();
    if (frei && st < 3 && last > 0.7) for (const s of STATT) {   // Andrang: zwei benachbarte werden eine größere
      const R = STAGE[Math.max(s.st, st)].r * 3.2, dx = s.x - x, dy = s.y - y;
      if (s.eins || dx * dx + dy * dy > R * R) continue;
      s.eins = true; x += dx / 2; y += dy / 2; st = Math.min(3, Math.max(s.st, st) + 1); r = 0; knapp = 0.6; if (st > 2) Z = Math.max(Z, K.gross); break;
    }
    STATT.push({ x: x, y: y, st: st, t: clock, eins: knapp < 1 });
    aktuell = ++nummer; if (st >= 3 || last < 1) schutz = nummer;
    zuenden(x, y, color, st, r, o);
    aktuell = 0; knapp = 1;
  }
  function zuenden(x, y, color, st, r, o) {
    const T = STAGE[st], fire = !!o.fire, rock = !!o.rock;
    r = r || T.r;
    const ramp = o.ramp || objRamp(color), gcol = fire ? '#ff5a1e' : color;
    /* 1 Lichtblitz: weißer Kern, darum ein größerer Hof in Objektfarbe */
    const boss = o.ringMax || o.flash;   // Boss und eigenes Schiff dürfen größer aufleuchten, alles andere bleibt bei Schiffsgröße (kern)
    if (boss) glowP(x, y, r * T.flash * 0.4, r * T.flash * 0.65, T.ft, '#ffffff', 1, true);
    else if (kern(x, y, 50)) glowP(x, y, Math.min(10, r * T.flash * 0.4), Math.min(14, r * T.flash * 0.65), T.ft, '#ffffff', 0.9, true);

    if (fx.q > 0) glowP(x, y, r * T.flash * 0.75, r * T.flash * (st < 3 ? 1.1 : 1.4), T.ft * 1.7, rock ? '#ffb27a' : gcol, 0.4, true);   // großer Hof: bei niedriger Qualität gespart (Füllfläche)

    if (!o.quiet && (o.flash || T.sf)) screenFlash(o.flash || T.sf, o.flash > 0.3 ? 0.35 : 0.18);
    /* 2 Feuerball */
    if (!rock) {
      const m = fire ? 1.5 : 1, big = fire ? Math.max(T.f1, r * 1.6) : T.f1;
      const half = N(T.fl * m) + 1 >> 1;
      const fa = Math.min(0.26, 2.6 / (half * 2));   // je mehr Wolken, desto durchsichtiger: sonst brennt der Feuerball weiß aus
      flames(x, y, half, r * 0.5, 25, T.fv, T.f0 * 1.2, big * 1.25, 0.35, 0.7, FIRE, -30, fa);                                // Feuer: Weißgelb → Orange → Dunkelrot
      flames(x, y, half, r * 0.7, 40, T.fv * 1.4, T.f0 * 1.2, big * 1.25, 0.35, 0.75, fire ? FIRE : fireRamp(color), -30, fa);   // und in Objektfarbe
    }
    /* 3 Funken mit Schweif */
    sparks(x, y, N(T.sp), T.v0 * 1.6, T.v1 * 1.6, T.l0, T.l1, rock ? '#ffd0a0' : fire ? '#ffd24d' : color, 0, 9, 0.3);
    /* 4 Trümmer */
    if (rock) { shards(x, y, N(14), '#c08a62', 50, 240, 0.7, 1.3, -1, 4, 9, 1); flames(x, y, N(6), r * 0.4, 10, 50, 6, 16, 0.3, 0.5, ROCK, -10, 0.2); }   // Felsbrocken und glühender Staub

    else shards(x, y, N(T.sh + (o.extra || 0)), fire ? '#ff8a3d' : color, 50, 230, fire ? 1.4 : 0.6, fire ? 1.9 : 1.4, fire ? 0.15 : 0.35, 4, 8, 0);

    if (o.barrel) { const p = part(SHARD, x, y, fr(-70, 70), fr(-110, -40), 1.2, true); if (p) { p.drag = 0.8; p.vr = 6; p.rot = o.ang || 0; p.c = color; p.sh = 2; p.trail = 0.05; p.tk = 0.3; } }
    /* 5 Glut */
    embers(x, y, N(T.em), 10, 80, 60, 0.8, 1.4, '#ff6a2e', false);
    if (fire) embers(x, y, N(10), 120, 260, 160, 0.9, 1.5, '#ffd24d', true);
    /* 6 Schockwellen */
    const rc = rock ? '#ffb27a' : fire ? '#ff8a3d' : color;
    if (st === 1) { ring(x, y, o.ringMax || r * 3, rc, 0.35, { lw: 2.5 }); ring(x, y, r * 1.8, '#ffffff', 0.2, { lw: 1.5 }); }
    else if (st === 2) { ring(x, y, o.ringMax || r * 3.4, rc, 0.4, { lw: 3 }); ring(x, y, r * 2, '#ffffff', 0.25, { lw: 2 }); }
    else {
      const big = st === 4;
      ring(x, y, o.ringMax || (big ? 130 : 100), rc, o.ringMax ? 0.9 : 0.55, { lw: big ? 5 : 4 });
      ring(x, y, big ? 80 : 62, '#ffffff', 0.3, { lw: 2.5 });
      ring(x, y, big ? 190 : 140, rc, 0.7, { lw: 1.5, delay: 0.08 });
    }
    /* 7 Rauch (kommt 0,1 s später) */
    const nsm = Math.round((rock ? 6 : T.sm) * (fire ? 2 : 1) * LOOK.k[fx.q]);
    for (let i = 0; i < nsm; i++) {
      const a = fxRand() * TAU, v = fr(5, 25), s = smoke(x + Math.cos(a) * r * 0.4 * Z, y + Math.sin(a) * r * 0.4 * Z, Math.cos(a) * v, Math.sin(a) * v - 8, fr(0.9, 1.4), 5 + st, 14 + st * 3);
      if (s) s.d = 0.1;
    }
    /* 8 Nachglühen */
    glowP(x, y, r * 1.5, r * 1.1, fire ? Math.max(1.6, T.glow) : T.glow, gcol, 0.35, true);
    /* 9 Kettenexplosion */
    if (o.chain !== false && !o.quiet) {
      if (st === 3) {
        later(0.10, function () { boom(x - r, y + fr(-r, r) * 0.6, color, 1, 11, { quiet: true, ramp: o.ramp, fire: fire, z: o.z || K.gross }); });
        later(0.22, function () { boom(x + r, y + fr(-r, r) * 0.6, color, 1, 11, { quiet: true, ramp: o.ramp, fire: fire, z: o.z || K.gross }); });
      } else if (st === 4) {
        [0.08, 0.18, 0.30, 0.45].forEach(function (t, i) {
          const a = i * 1.7 + fxRand() * 1.2, d = r * fr(0.7, 1.2);
          later(t, function () { boom(x + Math.cos(a) * d, y + Math.sin(a) * d, color, 2, 15, { quiet: true, ramp: o.ramp, fire: fire, z: o.z || K.gross }); });
        });
      }
    }
    shake(o.shake || (o.quiet ? T.shake * 0.6 : T.shake));
    if (!o.quiet && (o.stop || T.stop)) fx.stop(o.stop || T.stop);
  }
  fx.boom = boom;
  /* Stufe nach dem Grundradius (e.R, vor SP.SIZE) */
  fx.stageOf = function (r) { return r <= 13 ? 1 : r <= 19 ? 2 : r <= 23 ? 3 : 4; };
  /* Abschuss eines Gegners: Stufe nach Radius, Sonderfälle Meteorit, Geschütz, brennender Gegner. */
  fx.kill = function (e) {
    if (mute) return;
    const st = fx.stageOf(e.R || e.r), col = e.def.color;
    if (e.def.solid === 'rock') boom(e.x, e.y, '#ffb27a', 2, e.r, { rock: true, ramp: ROCK });
    else if (e.burnT > 0) boom(e.x, e.y, col, Math.min(4, st + 1), e.r, { fire: true, ramp: FIRE, barrel: e.def.solid === 'turret', ang: e.ang });
    else if (e.def.solid === 'turret') boom(e.x, e.y, col, 2, e.r, { barrel: true, ang: e.ang });
    else boom(e.x, e.y, col, st, e.r);
  };
  /* Vorläufige Boss-Abfolge (bis VFX-Aufgabe 4 das Wrack bringt). */
  fx.bossBoom = function (x, y, color) {
    if (mute) return;
    for (let i = 0; i < 8; i++) later(i * 0.15, function () { boom(x + fr(-60, 60), y + fr(-40, 40), i % 2 ? '#ffb03d' : color, 3, 22,
 { z: K.boss, shake: 6, stop: 0, flash: 0, quiet: i > 0 && i % 3 !== 0 }); });
    later(1.3, function () {
      flashGap = 9;
      boom(x, y, color, 4, 36, { z: K.boss, ringMax: 420, flash: 0.4, shake: 14, stop: 0.12 });
      ring(x, y, 300, '#ffffff', 0.6, { lw: 4 });
      sparks(x, y, N(60), 150, 520, 0.4, 1.0, color, 0, 9, 0.4);
    });
  };
  fx.playerBoom = function (x, y, color) {
    if (mute) return;
    stopAt = -9; flashGap = 9;
    boom(x, y, color, 4, 26, { stop: 0.12 });
    later(0.12, function () { boom(x, y, '#ffffff', 3, 20, { quiet: true, chain: false }); });
  };

  /* ---------- Brand (VFX.md 2.4) ---------- */
  function burnI(e) { return Math.min(3, e.burn / 6) * Math.min(1, e.burnT / 0.5); }
  fx.burnI = burnI;
  function burnSpot(e, out) {   // zufälliger Punkt am Körper; Bosse: einer der 6 festen Brandherde
    if (e.bpts) { const i = (fxRand() * 6 | 0) * 2; out.x = e.x + e.bpts[i] + fr(-6, 6); out.y = e.y + e.bpts[i + 1] + fr(-6, 6); return; }
    const a = fxRand() * TAU, d = Math.sqrt(fxRand()) * e.r * 0.75;
    out.x = e.x + Math.cos(a) * d; out.y = e.y + Math.sin(a) * d;
  }
  const PT = { x: 0, y: 0 };
  /* Je Bild für jeden brennenden Gegner (aus dem Brand-Zweig von update): Flammen, Glut, Rauch; Entzünden, Erlöschen. */
  fx.burn = at(K.burn, function (e, dt) {
    burnSeen++;
    const first = !e.wasBurn;
    let vx = 0, vy = 0;
    if (!first && dt > 0) { vx = Math.max(-300, Math.min(300, (e.x - e.fxX) / dt)); vy = Math.max(-300, Math.min(300, (e.y - e.fxY) / dt)); }
    e.fxX = e.x; e.fxY = e.y;
    if (first) {
      e.wasBurn = true; e.bt = e.bt2 = e.bt3 = 0;
      if (e.boss && !e.bpts) { e.bpts = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + fr(-0.4, 0.4), d = e.r * fr(0.25, 0.7); e.bpts.push(Math.cos(a) * d, Math.sin(a) * d * 0.7); } }
    }
    if (e.burnT <= 0) {   // erlischt
      e.wasBurn = false; if (host) e.charEnd = host.t + 0.5;
      if (mute) return;
      for (let i = 0; i < 5; i++) smoke(e.x + fr(-e.r, e.r) * 0.5, e.y + fr(-e.r, e.r) * 0.5, fr(-12, 12), fr(-34, -12), fr(0.8, 1.2), 4, 13);
      embers(e.x, e.y, N(4), 20, 70, -40, 0.6, 1.1, '#ff6a2e', true);
      return;
    }
    if (mute) return;
    const I = burnI(e), r = e.r, k = LOOK.k[fx.q];
    if (first) {   // entzündet
      for (let i = 0; i < N(8); i++) {
        burnSpot(e, PT);
        const p = part(FLAME, PT.x, PT.y, fr(-40, 40), fr(-80, -20), fr(0.3, 0.5));
        if (p) { p.r0 = r * 0.35; p.r1 = r * 0.8; p.ramp = FIRE; p.a = 0.7; p.b = true; nb++; }
      }
      ring(e.x, e.y, r * 1.6, '#ff8a3d', 0.2);
    }
    if (nb > LOOK.cap[fx.q] * LOOK.burnShare) return;
    /* Flammen: ziehen gegen die Flugrichtung weg */
    e.bt += Math.min(e.boss ? 110 : 80, (18 + 12 * I) * r / 14) * k * burnScale * dt;
    while (e.bt >= 1) {
      e.bt--;
      burnSpot(e, PT);
      const p = part(FLAME, PT.x, PT.y, -0.4 * vx + fr(-18, 18), -0.4 * vy + fr(-120, -50), fr(0.4, 0.75));
      if (!p) break;
      const s = (0.28 + 0.08 * I) * Math.min(r, 30) * fr(0.8, 1.25) * (1.45 - 0.45 * burnScale);
      p.r0 = s; p.r1 = s * 1.9; p.ramp = FIRE; p.a = 0.36; p.g = -70; p.drag = 0.8; p.b = true; nb++;

    }
    /* Glutfunken */
    e.bt2 += (4 + 8 * I) * k * burnScale * dt;
    while (e.bt2 >= 1) {
      e.bt2--;
      burnSpot(e, PT);
      const p = part(EMBER, PT.x, PT.y, fr(-40, 40), fr(-140, -60), fr(0.6, 1.1));
      if (!p) break;
      p.g = -40; p.c = fxRand() < 0.3 ? '#ffd9c8' : '#ff6a2e'; p.r0 = fxRand() < 0.5 ? 2 : 3; p.rot = fxRand() * 6; p.b = true; nb++;
    }
    /* Rauchfahne */
    if (fx.q > 0) {
      e.bt3 += (2 + 4 * I) * burnScale * dt;
      while (e.bt3 >= 1) { e.bt3--; smoke(e.x + fr(-r, r) * 0.4, e.y - r * 0.4, -0.3 * vx + fr(-10, 10), -0.3 * vy + fr(-46, -22), fr(0.8, 1.2), 4, 12, 0.28); }
    }
  });
  /* Wärmeschein hinter dem Körper (vor dem Gegner zeichnen). */
  fx.heat = function (c, e, t) {
    const I = burnI(e);
    fx.glow(c, e.x, e.y, e.r * 1.6, '#ff6a1e', (c.stift ? 0.75 : 1) * (0.16 + 0.09 * I) * (1 + 0.12 * Math.sin(t * 7 + e.x)));
    c.globalAlpha = 1;
  };
  /* Brennen viele zugleich (burnScale), entfallen dunkler Rand und Glutscheibe: der Glutrand genügt.
     Verkohlung, Glutscheibe, Glutrand, Rand in Waffenfarbe (FX.touch). Der Aufrufer hat den Umriss als Pfad angelegt. */
  fx.body = function (c, e, t) {
    const burning = e.burnT > 0, k = burning ? 1 : e.charEnd > t ? (e.charEnd - t) / 0.5 : 0;
    c.lineJoin = 'round';
    if (k > 0) {
      const I = burning ? burnI(e) : 0, rock = e.def.solid === 'rock';
      if (!rock) {
        c.globalAlpha = Math.min(0.4, 0.22 + 0.06 * I) * k; c.fillStyle = '#000000'; c.fill();
        if (burnScale > 0.6) { c.globalAlpha = Math.min(0.8, 0.5 + 0.12 * I) * k; c.strokeStyle = '#120803'; c.lineWidth = 3; c.stroke(); }
      }
      if (burnScale > 0.6) fx.glow(c, e.x, e.y, e.r * 0.7, '#ff5a1e', (rock ? 0.45 : 0.24) * k * (1 + 0.25 * Math.sin(t * 6 + e.y)));
      if (burning) {
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.42 + 0.1 * Math.sin(t * 8 + e.x); c.strokeStyle = '#ffb03d'; c.lineWidth = 2.5; c.stroke();
        c.globalCompositeOperation = 'source-over';
      }
    }
    if (e.beamEnd > t) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = SP.GLANZ.ziel.rand * Math.min(1, (e.beamEnd - t) / 0.2); c.strokeStyle = e.beamCol || '#ffffff'; c.lineWidth = 2.5; c.stroke();
      if (!SP.save.bloom) { c.globalAlpha *= 0.4; c.lineWidth = 7; c.stroke(); }
      c.globalCompositeOperation = 'source-over';
    }
    c.globalAlpha = 1;
  };

  /* ---------- Treffer, Krit, Waffenwirkung (VFX.md 2.5) ---------- */
  /* Treffer eines Geschosses b auf Gegner e mit Schaden d. */
  fx.hit = at(K.hit, function (b, e, crit, d) {
    const x = b.x, y = b.y, col = b.rb ? '#ffffff' : b.color, c2 = b.c2 || '#ffffff', br = b.r || 3, t = host ? host.t : 0;
    fx.touch(e, col, t);
    if (mute || !fx.hitRoom(e, t)) return;
    const hell = 1 - 0.6 * (e.last || 0);   // unter Dauerfeuer weniger Licht je Treffer
    const back = Math.atan2(-b.vy, -b.vx);
    if (b.form === 'flame') {   // Feuer umspült den Gegner: ein bis zwei Flammen schlagen seitlich weg
      if (!b.arm && t - e.umspuelt < 0.12 && t >= e.umspuelt) return;   // unter Dauerfeuer genügt eine alle 0,12 s
      e.umspuelt = t;
      const ramp = RAMP['f' + col] || (RAMP['f' + col] = [c2, col, b.c3 || '#ff3d2e', '#5a1408']);
      for (let i = 0; i < (hell < 0.7 ? 1 : 2); i++) {
        const s = i === 1 ? fr(-0.4, 0.4) : (i ? 1 : -1) * fr(0.9, 1.5), v = fr(50, 120);
        const p = part(FLAME, x, y, Math.cos(back + Math.PI + s) * v, Math.sin(back + Math.PI + s) * v, fr(0.22, 0.38));
        if (!p) break;
        p.drag = 2; p.g = -50; p.r0 = br * 0.9; p.r1 = br * 2.2; p.ramp = ramp; p.a = 0.6 * hell;
      }
      return;
    }
    if (crit && !(t - e.kritAt < 0.3)) {
      e.kritAt = t;
      if (starBudget >= 1) { starBudget--; ring(x, y, 22, '#ffe14d', 0.2, { star: true }); glowP(x, y, 7, 10, 0.10, '#ffffff', 1, true); glowP(x, y, 16, 24, 0.16, '#ffe14d', 0.5, true); }
      ring(x, y, 26, '#ffe14d', 0.2, { lw: 2.5 });
      sparks(x, y, N(12), 160, 420, 0.18, 0.4, '#ffffff', 0, 9, 0.4);
      shake(1.5);
    }
    if (b.form === 'orb') {   // Wellenring und tangentiale Tropfen
      ring(x, y, br * 3, col, 0.2, { r0: br, lw: 2 });
      for (let i = 0; i < N(6); i++) {
        const a = fxRand() * TAU, v = fr(80, 180), p = part(SPARK, x + Math.cos(a) * br, y + Math.sin(a) * br, -Math.sin(a) * v, Math.cos(a) * v, fr(0.14, 0.3));
        if (!p) break;
        p.drag = 2.5; p.c = c2;
      }
      if (kern(x, y, 30)) glowP(x, y, Math.min(9, br * 1.6), Math.min(12, br * 2.4), 0.08, c2, 0.8 * hell, true);
      return;
    }
    sparks(x, y, N(6), 90, 280, 0.10, 0.28, col, back, 0.9, 0.2);
    if (kern(x, y, 30)) glowP(x, y, Math.min(9, br * 2.4), Math.min(12, br * 3.2), 0.07, c2, 0.9 * hell, true);
    if (d >= 20) ring(x, y, 10, col, 0.12, { lw: 2, r0: 2 });
  });
  /* Weißer Kern: höchstens etwa so groß wie das eigene Schiff und nie zwei übereinander. false = in der Nähe leuchtet gerade schon einer;
     dann zeigen Ringe, Bögen und Funken in Farbe den Knall. Nichts davon hellt das ganze Bild auf. */
  const KERNE = [];
  function kern(x, y, R) {
    while (KERNE.length && (clock - KERNE[0].t > 0.14 || clock < KERNE[0].t)) KERNE.shift();
    for (const k of KERNE) if ((k.x - x) * (k.x - x) + (k.y - y) * (k.y - y) < (R + k.r) * (R + k.r) / 4) return false;
    if (KERNE.length >= 8) return false;
    KERNE.push({ x: x, y: y, r: R, t: clock }); return true;
  }
  const BUNT = ['#5fd8ff', '#7dffb0', '#a98cff']; let bunt = 0;
  const farbe = function (b) { return b.rb ? BUNT[bunt++ % 3] : b.color; };
  /* Einschlag und Nachexplosion einer Ladung (R = Wirkradius): gewaltig durch Ringe, Splitter und Funken in Waffenfarbe */
  fx.wucht = at(K.klein, function (x, y, R, b) {
    if (mute) return;
    const col = farbe(b), allein = kern(x, y, 80);
    if (!allein) {   // liegt über einem anderen: nur ein weiter Ring und wenige Funken
      ring(x, y, R * 1.25 / Z, col, 0.4, { lw: 2, r0: R * 0.5 / Z }); sparks(x, y, N(5), 160, 420, 0.2, 0.45, col, 0, 9, 0);
      return;
    }
    glowP(x, y, 7, 10, 0.12, '#ffffff', 0.9, true); glowP(x, y, R * 0.45, R * 0.75, 0.3, col, 0.3, true);
    ring(x, y, R / Z, col, 0.45, { lw: 5 }); ring(x, y, R * 1.5 / Z, col, 0.6, { lw: 1.8, delay: 0.06 }); ring(x, y, R * 0.7 / Z, b.c3 || col, 0.35, { lw: 2.5, delay: 0.03 });
    sparks(x, y, N(22), 160, 560, 0.25, 0.6, col, 0, 9, 0.05); shards(x, y, N(6), col, 80, 260, 0.5, 1, 0.35, 4, 8, 0); embers(x, y, N(6), 20, 90, 60, 0.6, 1.1, b.c3 || col, false);
    shake(5);
  });
  /* Kettenreaktion ab Stufe 7 (js/game/wild.js), von (x0, y0) übergesprungen. Folgeknall: giftgrün, damit man ihn vom Abschuss unterscheidet;
     Eisbruch: eckige türkise Scherben und ein gezackter Frostring. Beide ohne Weiß */
  fx.folge = at(K.klein, function (x, y, R, eis, x0, y0) {
    if (mute) return;
    const col = eis ? '#23e0d0' : '#8dff3c', dx = x - x0, dy = y - y0, l = Math.sqrt(dx * dx + dy * dy);
    if (l > 6) for (let i = 1; i < 5; i++) { const p = part(SPARK, x0 + dx * i / 5, y0 + dy * i / 5, dx * 2.5, dy * 2.5, 0.22, true); if (p) { p.drag = 3; p.c = col; } }
    if (eis) {
      ring(x, y, R / Z, col, 0.55, { lw: 4, eck: true }); ring(x, y, R * 0.55 / Z, '#7af5ea', 0.4, { lw: 2, eck: true });
      for (let i = 0; i < 9; i++) {
        const a = i * TAU / 9 + fr(-0.2, 0.2), v = fr(90, 230), p = part(SHARD, x, y, Math.cos(a) * v, Math.sin(a) * v, fr(0.45, 0.75), true);
        if (p) { p.drag = 2.2; p.vr = fr(-5, 5); p.rot = a; p.r0 = fr(7, 13); p.c = i % 3 ? col : '#7af5ea'; p.sh = 3; }
      }
      return;
    }
    const allein = kern(x, y, 60);   // dicht beieinander: nur Ringe, sonst addiert sich das Grün zu Weiß
    if (allein) { glowP(x, y, R * 0.4, R * 0.7, 0.3, col, 0.3, true); ring(x, y, R * 0.6 / Z, '#c8ff6a', 0.3, { lw: 2.5 }); }
    ring(x, y, R / Z, col, 0.42, { lw: allein ? 5 : 3 });
    sparks(x, y, 9, 120, 340, 0.2, 0.45, col, 0, 9, 0); shards(x, y, 4, col, 60, 200, 0.4, 0.8, -1, 4, 7, 0);
  });
  /* Kettenknall veredelter Waffen im Endlosmodus (js/game/sturm.js): Ring in Waffenfarbe, je Stufe st mehr Funken, ab 2 ein weißer Kernring, ab 3
     Nachglühen, ab 4 Glut; 6 = Entladung. Dicht beieinander bleiben nur Ring und wenige Funken, damit es nicht weiß ausbrennt. */
  fx.sturm = at(K.klein, function (x, y, R, st, col) {
    if (mute) return;
    if (st > 5) {
      const ruhig = SP.game.sys.calm(); screenFlash(0.16, 0.2);
      ring(x, y, R / Z, col, 0.6, { lw: ruhig ? 3 : 7 }); if (!ruhig) { ring(x, y, R * 0.75 / Z, '#ffffff', 0.45, { lw: 3 }); ring(x, y, R * 1.3 / Z, col, 0.8, { lw: 2, delay: 0.08 }); }
      glowP(x, y, 30, 70, 0.4, col, 0.4, true); sparks(x, y, N(26), 200, 620, 0.35, 0.8, col, 0, 9, 0.35);
      return;
    }
    const allein = kern(x, y, 40);
    ring(x, y, R / Z, col, 0.3 + 0.04 * st, { lw: allein ? 2.5 + 0.5 * st : 2 });
    if (allein) {
      glowP(x, y, R * 0.3, R * 0.7, 0.22, col, 0.28, true);
      if (st > 1) ring(x, y, R * 0.6 / Z, '#ffffff', 0.22, { lw: 2 });
      if (st > 2) glowP(x, y, R * 0.6, R * 0.4, 0.45 + 0.2 * st, '#ff5a1e', 0.2, true);
      if (st > 3) embers(x, y, N(5), 20, 110, 50, 0.7, 1.2, col, false);
    }
    sparks(x, y, N(allein ? 5 + 2 * st : 3), 110, 240 + 50 * st, 0.2, 0.5, col, 0, 9, 0.25);
  });
  /* Flächenschaden (Rakete, Sprenggeschoss) mit Explosionsradius E: der Ring zeigt die wahre Reichweite, das Feuer bleibt innen. */
  fx.blast = at(K.klein, function (x, y, E, b) {
    if (mute) return;
    blastHeat++;
    const m = blastHeat > 6 ? 0.5 : 1, col = farbe(b), allein = kern(x, y, Math.max(30, E * 0.9)), g = Math.max(0.2, 1 - 0.2 * (blastHeat - 1));   // g: dichte Folgen zeigen Ringe statt heller Fläche
    if (E < 35) {   // kleine Explosion (geerbt oder Nebenwirkung): Blitz, Ring und wenige Funken
      if (allein) { glowP(x, y, 6, 9, 0.1, '#ffffff', 0.7, true); glowP(x, y, E * 0.6, E * 0.9, 0.14, col, 0.4 * g, true); } ring(x, y, E, col, 0.24, { lw: 2.5 });
      if (m === 1) sparks(x, y, N(5), 90, 240, 0.12, 0.28, col, 0, 9, 0.3);
      return;
    }
    const ramp = [col, col, b.c3 || col, '#1a1430'];
    if (allein) { glowP(x, y, 7, 10, 0.12, '#ffffff', 0.9, true); glowP(x, y, E * 0.8, E * 1.1, 0.2, col, 0.4 * g, true); }
    flames(x, y, N((8 + E / 8) * m), E * 0.6, 10, 60, Math.max(5, E * 0.14), Math.max(12, E * 0.38), 0.25, 0.5, ramp, -30, allein ? 0.16 : 0.06);
    sparks(x, y, N(24 * m), 100, 360, 0.2, 0.5, col, 0, 9, 0.05);
    ring(x, y, E / Z, col, 0.3, { lw: 2.5 }); ring(x, y, E * 0.6, b.c3 || col, 0.22, { lw: 2 });
    shards(x, y, N(4 * m), col, 60, 200, 0.5, 1.0, 0.35, 3, 6, 0);
    if (allein) glowP(x, y, E * 0.7, E * 0.5, 0.8, col, 0.25, true);
    if (fx.q > 0 && m === 1) for (let i = 0; i < 3; i++) { const s = smoke(x + fr(-E, E) * 0.3, y + fr(-E, E) * 0.3, fr(-14, 14), fr(-24, -6), fr(0.8, 1.2), 5, 14); if (s) s.d = 0.1; }
    shake(3);
  });
  /* Spielergeschoss endet am Gelände. */
  fx.wallHit = at(K.hit, function (b) {
    if (mute) return;
    const back = Math.atan2(-b.vy, -b.vx), col = b.rb ? '#ffffff' : b.color;
    if (b.form === 'flame') {
      const ramp = RAMP['f' + col] || (RAMP['f' + col] = [b.c2 || '#ffffff', col, b.c3 || '#ff3d2e', '#5a1408']);
      for (let i = 0; i < 2; i++) {
        const a = back + (i ? 1 : -1) * Math.PI / 2 + fr(-0.3, 0.3), v = fr(40, 100), p = part(FLAME, b.x, b.y, Math.cos(a) * v, Math.sin(a) * v, fr(0.2, 0.35));
        if (!p) break;
        p.drag = 2; p.r0 = b.r * 0.8; p.r1 = b.r * 1.8; p.ramp = ramp; p.a = 0.6;
      }
      return;
    }
    sparks(b.x, b.y, N(4), 70, 220, 0.12, 0.28, col, back, 0.8, 0.3);
    glowP(b.x, b.y, (b.r || 3) * 2, (b.r || 3) * 3, 0.06, b.c2 || '#ffffff', 0.8, true);
  });
  /* Weggeräumtes Gegnergeschoss. */
  fx.pop = function (x, y, col) {
    if (mute) return;
    sparks(x, y, 3, 30, 110, 0.15, 0.3, col, 0, 9, 0.3);
    ring(x, y, 9, col, 0.2, { lw: 1.5, r0: 2 });
  };
  /* Flammengeschoss im Flug: ein wenig Glut stiebt mit (die Zunge selbst zeichnet shots.js). */
  fx.flameShot = at(1, function (b, dt) {
    if (mute) return;
    b.et = (b.et === undefined ? fxRand() * 0.45 : b.et) - dt;
    if (b.et <= 0) {
      b.et = 0.45;
      const p = part(EMBER, b.x, b.y, b.vx * 0.4 + fr(-50, 50), b.vy * 0.4 + fr(-50, 50), fr(0.3, 0.6));
      if (p) { p.g = -30; p.c = b.c2 || '#ffd24d'; p.r0 = 1.6; }
    }
  });
  /* Energieblase platzt (Ende des Geschosses im Bild). */
  fx.orbPop = at(K.hit, function (b) {
    if (mute || b.x < 0 || b.x > W || b.y < 0 || b.y > H) return;
    const col = b.rb ? '#ffffff' : b.color, c2 = b.c2 || '#ffffff', r = b.r;
    glowP(b.x, b.y, r * 2, r * 2.5, 0.1, c2, 1, true);
    glowP(b.x, b.y, r * 2.5, r * 4, 0.28, col, 0.45, true);
    ring(b.x, b.y, r * 4, col, 0.25, { r0: r, lw: 3 });
    for (let i = 0; i < N(12); i++) {
      const a = fxRand() * TAU, v = fr(90, 300), p = part(SPARK, b.x, b.y, Math.cos(a) * v, Math.sin(a) * v, fr(0.22, 0.42));
      if (!p) break;
      p.drag = 2.5; p.c = i % 3 ? c2 : col;
    }
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + fxRand(), v = fr(20, 45); ring(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, 5, c2, 0.4, { r0: 2, lw: 1.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v }); }
  });
  /* Strahl berührt/durchschlägt einen Gegner an (px, py): Kantenglühen in Strahlfarbe, Funken am Eintritt. */
  fx.beamTouch = at(K.hit, function (e, px, py, dx, dy, w, dt, t) {
    fx.touch(e, w.rb ? '#ffffff' : w.color, t);
    if (mute) return;
    accD += 12 * LOOK.k[fx.q] * dt;
    while (accD >= 1) { accD--; sparks(px - dx * e.r * 0.6, py - dy * e.r * 0.6, 1, 100, 260, 0.12, 0.3, e.beamCol, Math.atan2(-dy, -dx), 1.3, 0.3); }
  });
  /* Je Strahl und Bild: Einschlag (wenn der Strahl an Gegner oder Gelände endet) und Lichtpunkte an der Mündung. */
  fx.beam = at(K.hit, function (bx, by, dx, dy, len, ended, half, w, dt) {
    if (mute) return;
    const k = LOOK.k[fx.q], col = w.rb ? '#ffffff' : w.color, c2 = w.c2 || '#ffffff';
    if (ended) {
      const ex = bx + dx * len, ey = by + dy * len, back = Math.atan2(-dy, -dx);
      accA += 60 * k * dt;
      while (accA >= 1) { accA--; sparks(ex, ey, 1, 160, 460, 0.18, 0.42, (accC++ & 1) ? c2 : col, back, 1.2, 0); }

      accB += 8 * k * dt;
      while (accB >= 1) {
        accB--;
        const p = part(EMBER, ex + fr(-half, half), ey, fr(-50, 50), fr(-30, 40), 0.5);
        if (p) { p.g = 120; p.c = c2; p.r0 = 2; }
      }
    }
    if (fxRand() < 6 * k * dt) {   // Lichtpunkte laufen in die Mündung
      const a = Math.atan2(dy, dx) + Math.PI + fr(-1.3, 1.3), p = part(GLOW, bx + Math.cos(a) * 20 * Z, by + Math.sin(a) * 20 * Z, -Math.cos(a) * 100, -Math.sin(a) * 100, 0.2);
      if (p) { p.r0 = 2.2; p.r1 = 1.2; p.ramp = RAMP['1' + c2] || (RAMP['1' + c2] = [c2]); p.a = 0.9; }
    }
  });
  /* Mündungsfeuer: merkt Zeitpunkt, Richtung und Stärke an der Waffe (w.mz, mzA, mg). Die Stärke folgt der Pause seit dem
     vorigen Schuss (SP.GLANZ.takt): Einzelschüsse blitzen kräftig, bei schneller Folge bleibt das Licht je Sekunde begrenzt. */
  const GL = SP.GLANZ;
  fx.muzzle = at(K.hit, function (w, x, y, a, t) {
    w.mg = Math.max(0.15, Math.min(1, w.mt === undefined ? 1 : (t - w.mt) / GL.takt)); w.mt = t;
    w.md = (w.form === 'flame' ? 0.1 : 0.06) * (0.6 + 0.4 * w.mg); w.mz = t + w.md; w.mzA = a;
    if (mute || w.form === 'flame') return;
    const n = w.mg >= 1 ? 2 : fxRand() < 2 * w.mg ? 1 : 0;
    if (n) sparks(x + Math.cos(a) * 4, y + Math.sin(a) * 4, n, 140, 300, 0.08, 0.16, w.rb ? '#ffffff' : w.color, a, 0.35, 0.3);
  });
  const glut = function (w, t) { return w.mz > t ? w.mg * Math.min(1, (w.mz - t) / w.md) : 0; };
  /* Anteil, der jedem Mündungsfeuer bleibt, wenn viele zugleich leuchten */
  fx.muzzleShare = function (ws, t) { let s = 0; for (const w of ws) s += glut(w, t); return s > GL.gesamt ? GL.gesamt / s : 1; };
  /* Das Licht sitzt ganz vor der Mündung und strahlt nach vorn. */
  fx.drawMuzzle = function (c, w, x, y, t, share) {
    c = LEUCHT.stift(c);
    const k = glut(w, t) / (w.mg || 1), s = w.mg * (share || 1) * GL.muendung;
    if (!(k > 0) || !(s > 0)) return;
    const flame = w.form === 'flame', col = w.rb ? '#ffffff' : w.color, c2 = w.c2 || '#ffffff', a = w.mzA == null ? -Math.PI / 2 : w.mzA;
    const ux = Math.cos(a), uy = Math.sin(a), q = K.hit * (0.65 + 0.5 * w.mg), r = (flame ? 7 + 3 * fxRand() : 5 + 6 * k) * q, L = (20 * k + 4) * q, h = 3.5 * q;
    fx.glow(c, x + ux * r, y + uy * r, r, flame ? c2 : col, (flame ? 0.75 : 0.85) * s);
    if (!flame) {
      c.globalAlpha = 0.95 * k * s; c.fillStyle = c2;
      c.beginPath(); c.moveTo(x - uy * h, y + ux * h); c.lineTo(x + ux * L, y + uy * L); c.lineTo(x + uy * h, y - ux * h); c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
  };

  /* ---------- Fortschreiben ---------- */
  fx.update = function (dt) {
    born = 0; clock += dt; flashGap += dt;
    if (flashA > 0) flashA = Math.max(0, flashA - flashD * dt);
    burnScale = burnSeen > 7 ? 7 / burnSeen : 1; burnSeen = 0;
    const eile = last > 1 ? Math.min(2.5, 1 + (last - 1) * 3) : 1; let glut = 0;   // wie viel schneller Altes ausklingt
    starBudget = Math.min(6, starBudget + 12 * dt);
    blastHeat = Math.max(0, blastHeat - 12 * dt);
    for (let i = 0; i < seq.length; i++) {
      const s = seq[i];
      s.t -= dt;
      if (s.t <= 0) { seq.splice(i--, 1); s.fn(); }
    }
    for (let i = 0; i < n;) {
      const p = P[i];
      if (p.d > 0) { p.d -= dt; i++; continue; }
      p.life -= eile > 1 && p.nr !== schutz && p.life < p.max * 0.75 ? dt * eile : dt;
      if (p.k >= GLOW) glut += p.r1 * p.r1;
      if (p.life <= 0) { if (p.b) nb--; n--; P[i] = P[n]; P[n] = p; continue; }
      const f = 1 - p.drag * dt;
      p.vx *= f; p.vy = p.vy * f + p.g * dt; p.x += p.vx * dt * p.z; p.y += p.vy * dt * p.z; p.rot += p.vr * dt;
      if (p.trail > 0 && p.life > p.max * p.tk) {
        p.tt -= dt;
        if (p.tt <= 0) {
          p.tt = p.trail;
          const ch = part(FLAME, p.x, p.y, 0, 0, 0.3);
          if (ch) { ch.r0 = 3; ch.r1 = 1.2; ch.ramp = FIRE; ch.a = 0.7; ch.z = p.z; }
        }
      }
      i++;
    }
    last = Math.max(n / BUDGET.stueck[fx.q], glut * 5.2 / (W * H) / BUDGET.flaeche[fx.q]);
    for (let i = 0; i < ns;) {
      const s = SM[i];
      if (s.d > 0) { s.d -= dt; i++; continue; }
      s.life -= dt * eile;
      if (s.life <= 0) { ns--; SM[i] = SM[ns]; SM[ns] = s; continue; }
      s.vx *= 1 - 0.8 * dt; s.vy *= 1 - 0.8 * dt; s.x += s.vx * dt * s.z; s.y += s.vy * dt * s.z;
      i++;
    }
    for (let i = 0; i < rn;) {
      const r = R[i];
      if (r.delay > 0) { r.delay -= dt; i++; continue; }
      r.life -= dt;
      if (r.life <= 0) { rn--; R[i] = R[rn]; R[rn] = r; continue; }
      const k = r.life / r.t;
      r.r = r.r0 + (r.max - r.r0) * (1 - k * k); r.x += r.vx * dt; r.y += r.vy * dt;
      i++;
    }
  };

  /* ---------- Zeichnen ---------- */
  /* Rauch: nicht additiv, direkt nach Gegnern und Spieler. */
  fx.drawSmoke = function (c) {
    if (!ns) return;
    LEUCHT.start(c, true);
    for (let i = 0; i < ns; i++) {
      const s = SM[i];
      if (s.d > 0) continue;
      const rest = s.life / s.max, age = 1 - rest, r = (s.r0 + (s.r1 - s.r0) * age) * 1.5 * s.z;
      LEUCHT.scheibe(s.x, s.y, r, LOOK.smoke, s.a * Math.min(1, age * 6) * Math.min(1, rest * 1.6));
    }
    LEUCHT.ende(c);
  };
  /* Partikelschicht, additiv. ebN = Zahl der Gegnergeschosse (Dämpfung), (px, py) = Spielerschiff (Regel 6). */
  fx.draw = function (c, ebN, px, py) {
    if (!n) return;
    const damp = ebN > 60 ? 0.5 : ebN > 30 ? 0.7 : 1, wide = !SP.save.bloom;
    let i, p, rest, age;
    if (!LEUCHT.offen) LEUCHT.start(c);
    for (i = 0; i < n; i++) {   // Lichtscheiben und Feuerwolken
      p = P[i];
      if (p.k < GLOW || p.d > 0) continue;
      rest = p.life / p.max; age = 1 - rest;
      const ramp = p.ramp, r = (p.r0 + (p.r1 - p.r0) * age) * 1.35 * p.z;
      let a = p.a * (p.k === FLAME ? Math.min(1, rest * 2.2) : rest) * damp;
      const dx = p.x - px, dy = p.y - py;
      if (dx * dx + dy * dy < 1600) a *= 0.5;
      LEUCHT.scheibe(p.x, p.y, r, ramp[Math.min(ramp.length - 1, Math.sqrt(age) * ramp.length | 0)], a);   // Wurzel: schnell aus dem Weiß in die Farbe
    }
    for (i = 0; i < n; i++) {   // Glut: eckige Punkte, flackern
      p = P[i];
      if (p.k !== EMBER || p.d > 0) continue;
      rest = p.life / p.max;
      const s = Math.max(1.4, p.r0 * p.z);
      LEUCHT.strich(p.x - s * 0.3, p.y, s * 0.6, 0, s, p.c || '#ffb03d', Math.min(1, rest * 3) * (0.7 + 0.3 * Math.sin(clock * 30 + p.rot)) * damp);
    }
    for (i = 0; i < n; i++) {   // Funken mit Schweif
      p = P[i];
      if (p.k !== SPARK || p.d > 0) continue;
      rest = p.life / p.max;
      let tx = p.vx * 0.035 * p.z, ty = p.vy * 0.035 * p.z;
      const l2 = tx * tx + ty * ty;
      if (l2 > 400 * p.z * p.z) { const f = 20 * p.z / Math.sqrt(l2); tx *= f; ty *= f; }
      const b = (0.7 + 1.7 * rest) * (0.4 + 0.6 * p.z), ty1 = -ty - 0.5, col = p.c || '#ffffff';
      if (wide) LEUCHT.strich(p.x, p.y, -tx, ty1, b * 3, col, rest * 0.25 * damp);
      LEUCHT.strich(p.x, p.y, -tx, ty1, b, col, Math.min(1, rest * 1.6) * damp);
    }
    LEUCHT.ende(c);   // alles Weiche und Feine in einem Zug; Trümmer liegen darüber
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (i = 0; i < n; i++) {   // Trümmer
      p = P[i];
      if (p.k !== SHARD || p.d > 0) continue;
      rest = p.life / p.max;
      const s = p.r0 * p.z, cs = Math.cos(p.rot), sn = Math.sin(p.rot);
      c.globalAlpha = Math.min(1, rest * 2.5) * damp;
      if (p.sh === 2) {   // Geschützrohr
        c.globalCompositeOperation = 'source-over';
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(p.z, p.z);
        c.fillStyle = '#232c48'; c.fillRect(-9, -4, 18, 8); c.strokeStyle = p.c; c.lineWidth = 1.5; c.strokeRect(-9, -4, 18, 8);
        c.restore(); c.globalCompositeOperation = 'lighter';
        continue;
      }
      if (p.sh === 3) {   // Eisscherbe: gefüllt, eckig, nicht additiv
        c.globalCompositeOperation = 'source-over'; c.beginPath(); c.moveTo(p.x + cs * s, p.y + sn * s); c.lineTo(p.x - sn * s * 0.42, p.y + cs * s * 0.42); c.lineTo(p.x - cs * s * 0.6, p.y - sn * s * 0.6); c.lineTo(p.x + sn * s * 0.34, p.y - cs * s * 0.34); c.closePath();
        c.fillStyle = p.c; c.fill(); c.strokeStyle = '#0b6f78'; c.lineWidth = 1; c.stroke(); c.globalCompositeOperation = 'lighter';
        continue;
      }
      c.beginPath();
      c.moveTo(p.x + cs * s, p.y + sn * s);
      c.lineTo(p.x + Math.cos(p.rot + 2.3) * s * 0.9, p.y + Math.sin(p.rot + 2.3) * s * 0.9);
      if (p.sh === 1) c.lineTo(p.x - cs * s * 0.7, p.y - sn * s * 0.7);
      c.lineTo(p.x + Math.cos(p.rot + 4.3) * s * 0.8, p.y + Math.sin(p.rot + 4.3) * s * 0.8);
      c.closePath();
      if (p.sh === 1) {   // Felsbrocken: gefüllt, nicht additiv
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = '#40291c'; c.fill(); c.strokeStyle = p.c; c.lineWidth = 1.2; c.stroke();
        c.globalCompositeOperation = 'lighter';
      } else { c.strokeStyle = p.c; c.lineWidth = 1.4; c.stroke(); }
    }
    c.globalAlpha = 1;
  };
  fx.drawRings = function (c) {
    if (!rn) return;
    const wide = !SP.save.bloom;
    for (let i = 0; i < rn; i++) {
      const r = R[i];
      if (r.delay > 0) continue;
      const k = Math.max(0, r.life / r.t), lw = 0.5 + (r.lw * (0.4 + 0.6 * r.z) - 0.5) * k;
      c.strokeStyle = r.color;
      c.beginPath();
      if (r.star) {   // Krit-Stern: 4 lange und 4 kurze Strahlen
        const g = 0.55 + 0.45 * (1 - k);
        for (let j = 0; j < 8; j++) {
          const a = j * TAU / 8, L = (j % 2 ? 16 : 30) * g * r.z, cs = Math.cos(a), sn = Math.sin(a);
          c.moveTo(r.x + cs * 4, r.y + sn * 4); c.lineTo(r.x + cs * L, r.y + sn * L);
        }
        c.globalAlpha = Math.min(1, k * 1.5); c.lineWidth = 2.4; c.stroke();

        if (wide) { c.globalAlpha = k * 0.3; c.lineWidth = 6; c.stroke(); }
        continue;
      }
      if (r.eck) for (let j = 0; j <= 16; j++) { const a = j * TAU / 16, L = r.r * (j % 2 ? 0.8 : 1); if (j) c.lineTo(r.x + Math.cos(a) * L, r.y + Math.sin(a) * L); else c.moveTo(r.x + L, r.y); }   // Frostring: gezackt
      else c.arc(r.x, r.y, r.r, 0, TAU);
      if (wide) { c.globalAlpha = k * 0.25; c.lineWidth = lw * 3; c.stroke(); }
      c.globalAlpha = k; c.lineWidth = lw; c.stroke();
    }
    c.globalAlpha = 1;
  };
  /* Bildblitz: weißes Vollrechteck additiv (Transform und Zustand setzt der Aufrufer zurück). */
  fx.stumm = function () { return mute; };
  fx.bildblitz = function () { return flashA; };   // für den Selbsttest
  fx.drawFlash = function (c, w, h) {
    if (!(flashA > 0.004)) return;
    if (LEUCHT.webgl()) { LEUCHT.blitz(flashA); return; }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = flashA; c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  };

  /* ---------- Verwaltung ---------- */
  /* Missionsstart: leert alle Effekte; s = Spielzustand (für Erschütterung, Zeit), w/h = logische Größe. */
  fx.reset = function (s, w, h) {
    host = s; W = w; H = h;
    n = ns = rn = nb = born = peak = dropped = 0; seq = [];
    flashA = 0; flashGap = 9; stopT = 0; stopAt = -9; clock = 0; mute = false;
    last = 0; schutz = aktuell = 0; knapp = 1; grosse = -9; STATT.length = 0;
    burnSeen = 0; burnScale = 1; starBudget = 6; blastHeat = 0; accA = accB = accC = accD = 0;
    seed = 0x9e3779b9 | 0;
  };
  fx.view = function (w, h) { W = w; H = h; };
  fx.clear = function () { last = 0; STATT.length = 0; n = ns = rn = nb = 0; seq = []; flashA = 0; stopT = 0; };
  fx.mute = function (v) { mute = !!v; };
  fx.quality = function (v) { if (v !== undefined && v !== null && !isNaN(v)) fx.q = Math.max(0, Math.min(2, v | 0)); return fx.q; };
  fx.stats = function () { return { n: n, smoke: ns, rings: rn, peak: peak, dropped: dropped, q: fx.q }; };
})();
