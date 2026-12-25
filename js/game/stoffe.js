/* Was die Stoffe im Feld zurücklassen (Werte: SP.STOFF in js/data/stoffe.js): Feuer Brandflecken, Eis Kristalle, Elektro Drähte, Licht ein Prisma.
   Ein Treffer meldet sich über sys.stoffTreffer; w.stoff trägt nur das Profil einer Spielerwaffe. S.felder = alles, was gerade liegt:
     { k: Stoff, w: Waffe, x, y, t0, t1 (Ende) } dazu Brandfleck r · Kristall a (Drehung) · Draht a, b (Gegner), x, y, x2, y2 · Prisma a, lang.
   Obergrenzen je Stoff und je Waffe; nichts davon trifft das eigene Schiff, und alles liegt im Bild unter den Gegnern. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, Q = SP.STOFF, TAU = Math.PI * 2;
  const teil = function (e) { return e.boss || e.guard ? Q.boss : 1; };
  const stufe = function (w, r) { return r[0] + (r[1] - r[0]) * (w.lvl - 1) / (SP.WEAPON_MAX_LVL - 1); };
  const zahl = function (S, k, w) { let n = 0; for (const f of S.felder) if (f.k === k && (!w || f.w === w)) n++; return n; };

  /* Vorrat je Waffe und Stoff: Er füllt sich mit der Zeit, darum zählt nicht, wie oft eine Waffe trifft */
  function frei(w, k) {
    const S = G.S, q = Q[k], v = w.stoffV || (w.stoffV = {}), max = w.charge ? q.lade : q.vorrat, a = v[k] || (v[k] = { n: max, t: S.t });
    a.n = Math.min(max, a.n + Math.max(0, S.t - a.t) / q.takt); a.t = S.t;
    return a.n >= 1 && zahl(S, k) < q.max && zahl(S, k, w) < q.je;
  }
  const nimm = function (w, k) { w.stoffV[k].n--; };

  /* Die Waffe w hat e bei (x, y) getroffen; (ux, uy) = Flugrichtung */
  function treffer(w, e, x, y, ux, uy) {
    if (!w || !w.stoff) return;
    const S = G.S; if (!S.felder) S.felder = [];
    for (const k of w.stoff) {
      if (k === 'flamme' && auffrischen(w, x, y)) continue;
      if (!frei(w, k)) continue;
      ANLEGEN[k](S, w, e, x, y, ux, uy);
    }
  }
  function auffrischen(w, x, y) {   // ein eigener Fleck brennt hier schon
    const S = G.S;
    for (const f of S.felder) if (f.k === 'flamme' && f.w === w && (f.x - x) * (f.x - x) + (f.y - y) * (f.y - y) < f.r * f.r * 1.7) {
      f.t1 = Math.max(f.t1, S.t + Q.flamme.t * 0.75); f.x += (x - f.x) * 0.04; f.y += (y - f.y) * 0.04; return true;
    }
    return false;
  }
  const ANLEGEN = {
    flamme: function (S, w, e, x, y) { nimm(w, 'flamme'); S.felder.push({ k: 'flamme', w: w, x: x, y: y, r: stufe(w, Q.flamme.r), t0: S.t, t1: S.t + Q.flamme.t, ph: SP.rng() * TAU }); },
    eis: function (S, w, e, x, y) { nimm(w, 'eis'); S.felder.push({ k: 'eis', w: w, x: x, y: Math.max(8, y), von: e, a: SP.rng() * TAU, t0: S.t, t1: S.t + Q.eis.reif }); },
    blitz: function (S, w, e, x, y) {
      let best = null, bd = Q.blitz.weite * Q.blitz.weite;
      for (const o of S.enemies) {
        if (o === e || o.dead || o.y < 0 || o.tarn || o.zu) continue;
        const dx = o.x - e.x, dy = o.y - e.y, d = dx * dx + dy * dy;
        if (d < bd && !S.felder.some(function (f) { return f.k === 'blitz' && ((f.a === e && f.b === o) || (f.a === o && f.b === e)); })) { bd = d; best = o; }
      }
      if (!best) return;
      nimm(w, 'blitz');
      S.felder.push({ k: 'blitz', w: w, a: e, b: best, x: e.x, y: e.y, x2: best.x, y2: best.y, t0: S.t, t1: S.t + Q.blitz.t, puls: S.t, ph: SP.rng() * TAU });
    },
    licht: function (S, w, e, x, y, ux, uy) {
      nimm(w, 'licht');
      const P = Q.licht, a = Math.atan2(uy, ux), lang = stufe(w, P.weit), d = w.dps * P.anteil, da = [e];
      if (!e.boss) e.blind = Math.max(e.blind || 0, S.t + P.blind);
      S.felder.push({ k: 'licht', w: w, x: x, y: y, a: a, lang: lang, t0: S.t, t1: S.t + P.t });
      for (const o of S.enemies.slice()) {
        if (o.dead || o.y < -o.r || da.indexOf(o) >= 0) continue;
        for (let i = 0; i < P.n; i++) {
          const q = a + (i - (P.n - 1) / 2) * P.winkel, h = sys.ray(o, x, y, Math.cos(q), Math.sin(q), 6);
          if (!h || h.d - h.r > lang) continue;
          sys.damage(o, d * teil(o), false); if (!o.boss && !o.dead) o.blind = Math.max(o.blind || 0, S.t + P.blind);
          break;
        }
      }
    }
  };

  /* Kristall zerspringt: Splitter in alle Richtungen, nicht in die, die schon in ihm stecken */
  function bersten(S, f) {
    const P = Q.eis, w = f.w, drin = S.enemies.filter(function (e) { return !e.dead && sys.near(e, f.x, f.y, P.nah); }), K = SP.SIZE.shot;
    for (let i = 0; i < P.n; i++) {
      const a = f.a + i * TAU / P.n;
      S.pb.push({ x: f.x, y: f.y, vx: Math.cos(a) * P.tempo, vy: Math.sin(a) * P.tempo, form: 'bullet', dmg: w.dps * P.anteil, n: 1, r: 2.6 * K, z: K, pierce: 0, hit: drin.slice(), life: P.leben, max: P.leben, burn: 0, explode: 0,
        color: '#a6f6ff', c2: '#ffffff', c3: '#5ab8ff', ph: i, crit: 0, frost: P.kalt, splitter: 1, zerlegt: true, scherbe: true, von: w });
    }
    FX.ring(f.x, f.y, 24, '#a6f6ff', 0.22, { lw: 2 });
  }
  /* Abstand des Gegners vom Draht */
  function amDraht(e, f) {
    const dx = f.x2 - f.x, dy = f.y2 - f.y, l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((e.x - f.x) * dx + (e.y - f.y) * dy) / l));
    return sys.near(e, f.x + dx * k, f.y + dy * k, Q.blitz.breit);
  }
  const LAUF = {
    flamme: function (S, f, dt) {
      f.y += Q.flamme.sinkt * dt;
      const d = f.w.dps * Q.flamme.anteil * dt;
      for (const e of S.enemies) {
        if (e.dead || !sys.near(e, f.x, f.y, f.r)) continue;
        sys.dot(e, d * teil(e)); if (!e.dead) { FX.touch(e, '#ff7a2e', S.t); if (f.w.burn) { e.burn = Math.max(e.burn, f.w.burn); e.burnT = Math.max(e.burnT, 1); } }
      }
      return S.t >= f.t1 || f.y > V.H + f.r;
    },
    eis: function (S, f) {
      const auf = S.t >= f.t1 || (S.t - f.t0 > Q.eis.scharf && S.enemies.some(function (e) { return e !== f.von && !e.dead && sys.near(e, f.x, f.y, Q.eis.nah); }));
      if (auf) bersten(S, f);
      return auf;
    },
    blitz: function (S, f) {
      if (!f.a.dead) { f.x = f.a.x; f.y = f.a.y; } if (!f.b.dead) { f.x2 = f.b.x; f.y2 = f.b.y; }
      const dx = f.x2 - f.x, dy = f.y2 - f.y;
      if (S.t >= f.t1 || dx * dx + dy * dy > Q.blitz.reisst * Q.blitz.reisst) return true;
      if (S.t < f.puls) return false;
      f.puls = S.t + Q.blitz.puls; const d = f.w.dps * Q.blitz.anteil * Q.blitz.puls;
      for (const e of S.enemies) if (!e.dead && amDraht(e, f)) { sys.dot(e, d * teil(e)); if (!e.dead) FX.touch(e, '#b98aff', S.t); }
      return false;
    },
    licht: function (S, f) { return S.t >= f.t1; }
  };
  function updateFelder(dt) {
    const S = G.S; if (!S.felder || !S.felder.length) return;
    for (const f of S.felder) { sys.mVon = f.w; if (LAUF[f.k](S, f, dt)) f.dead = true; }
    sys.mVon = null; S.felder = S.felder.filter(sys.alive);
  }
  Object.assign(sys, { stoffTreffer: treffer, updateFelder: updateFelder });
})();
