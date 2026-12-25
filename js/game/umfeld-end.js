/* Gelände der Missionen 9 und 10 (Werte: SP.TERRAIN, js/data/levels-end.js) in G.TER wie in umfeld.js: Verfolger von hinten,
   der Biss vom unteren Rand, der Takt und was an ihm hängt (Tore, springende Plattformen); dazu die Gegner Hetzer und Zahnling. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, T = SP.TERRAIN, K = G.TER;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const smooth = function (k) { k = cap(k, 0, 1); return k * k * (3 - 2 * k); };
  const toward = function (v, to, m) { return v + cap(to - v, -m, m); };
  const put = function (b) { G.S.ter.push(b); return b; };

  /* ====================== Verfolger ====================== */
  const R = T.renner;
  /* Eine Bahn in Spalte x: erst markiert, dann jagt der Gegner type darin nach oben. von: wessen Nachwuchs (Boss) */
  /* o: { halten: Sekunden vor dem Schiff nach dem Wenden (js/game/einfluege.js), ruhig: der übrige Druck wartet, zahm(e): stellt den Gegner ein } */
  sys.spur = function (x, type, von, o) {
    const b = put({ kind: 'spur', x: x, t: 0, type: type, von: von || null, warn: sys.ansage(von || null, R.warn, 'voll'), o: o || {} });
    if (von) sys.ansageTon(b.warn, 0.25); else SP.audio.play('vorwarnung', { vol: 0.18 });
  };
  function spalte(d, i) {
    const S = G.S; let x = d.x;
    if (x === 'p') x = i % 2 ? 0.12 + 0.76 * SP.rng() : S.p.x / W; else if (x === 'v') x = i % 2 ? 0.88 : 0.12; else x = i % 2 ? 1 - x : x;
    x = cap(x * W, 26, W - 26);
    let best = null;   // nächste Spalte, die zu allen Bahnen Abstand hält und nicht in einer Wand liegt; null = später
    for (let q = 26; q <= W - 26; q += 6) if ((best === null || Math.abs(q - x) < Math.abs(best - x)) && !S.ter.some(function (b) { return b.kind === 'spur' && Math.abs(b.x - q) < R.abstand; }) && Math.abs(sys.freeX(q, V.H - 60, 24) - q) < 1) best = q;
    return best;
  }
  K.renner = {
    start: function (d) { put({ kind: 'renner', d: d, i: 0, nt: 0 }); },
    step: function (b, dt) {
      b.nt -= dt; if (b.nt > 0) return;
      if (b.i >= b.d.n || G.S.over) { b.dead = true; return; }
      if (G.S.ter.filter(function (q) { return q.kind === 'spur'; }).length > 2) { b.nt = 0.1; return; }
      const x = spalte(b.d, b.i); if (x === null) { b.nt = 0.1; return; }
      b.i++; b.nt = b.d.every; sys.spur(x, b.d.type);
    }
  };
  const REN = {};   // Kopie der Gegnerdaten für den Lauf nach oben: feuert nicht, trägt nichts
  K.spur = {
    step: function (b, dt) {
      b.t += dt; if (b.t < b.warn || b.los) { if (b.t > b.warn + 0.5) b.dead = true; return; }
      b.los = true; if (G.S.p.dead || G.S.over) return;
      const e = sys.spawnEnemy(b.type, b.x, V.H + 36), d = e.def;
      e.nach = d; e.def = REN[b.type] || (REN[b.type] = Object.assign({}, d, { ai: 'renner', fire: null })); e.rot = Math.PI; e.angesagt = true; if (b.von) { e.brood = true; } if (b.o.zahm) b.o.zahm(e); e.halten = b.o.halten;
      SP.audio.play('skillReady', { vol: 0.25 });
    }
  };
  G.AI.renner = function (e, dt) {
    if (e.y > V.H * R.wende) { e.y -= R.v * dt; return; }
    e.wz = (e.wz || 0) + dt; e.y -= R.v * Math.max(0, 1 - e.wz * 2.5) * dt; e.rot = Math.PI * (1 - smooth(e.wz / 0.5));   // wendet
    if (e.wz >= 0.5) { e.def = e.nach; e.rot = 0; e.t = 0.02; e.x0 = e.x; e.fireT = 0.8; if (e.halten) sys.vorn(e, e.halten); }
  };

  /* ====================== Biss ====================== */
  sys.biss = function (hoch, von) { return put({ kind: 'biss', t: 0, y: V.H * (1 - hoch), warn: sys.ansage(von || null, T.biss.warn, 'voll'), von: von || null }); };
  K.biss = {
    start: function (d) { sys.biss(d.hoch); },
    step: function (b, dt) {
      const S = G.S; b.t += dt;
      if (b.t < b.warn) return;
      if (!b.zu) { b.zu = true; S.shake = Math.max(S.shake, 8); SP.audio.play('boomBig', { vol: 0.6 }); }
      if (b.t > b.warn + T.biss.dur) { if (b.t > b.warn + T.biss.dur + 0.5) b.dead = true; return; }
      if (!b.traf && S.p.y > b.y + 6) { b.traf = true; S.wer = 'Bite'; sys.hurt(T.biss.dmg * S.L.dmgMul, { wer: 'Bite', hit: { wk: 'fenrisBiss' } }, 0, -1); }
    }
  };

  /* ====================== Takt ====================== */
  const Q = T.takt;
  /* Der Taktgeber dieses Flugs oder null: { t bis zum nächsten Schlag, per, n Zahl der Schläge } */
  sys.takt = function () { for (const b of G.S.ter) if (b.kind === 'takt') return b; return null; };
  K.takt = {
    start: function (d) { put({ kind: 'takt', per: (d && d.per) || Q.per, t: (d && d.per) || Q.per, n: 0, seit: 9, frei: true }); },
    step: function (b, dt) {
      const S = G.S; b.t -= dt; b.seit += dt;
      if (b.t <= 0) { b.t += b.per; b.n++; b.seit = 0; if (!S.over) SP.audio.play('hit', { vol: 0.5, k: 0.5 }); }
      for (const q of S.ter) if (q.hub) {   // Plattform: hin und beim nächsten Schlag zurück
        const s = smooth(b.seit / Q.weg), z = b.n % 2 ? s : 1 - s; if (b.n) q.x = q.x0 + q.hub * z;
      }
    }
  };
  sys.taktTor = function (spalten, speed) { return put({ kind: 'tor', y: -46, spalten: spalten, i: 0, x: spalten[0] * W, von: spalten[0] * W, k: 1, n: null, speed: speed, w: T.tor.luecke, h: T.tor.h }); };
  K.tor = {
    start: function (d) { sys.taktTor(d.spalten, d.speed); },
    step: function (b, dt) {
      const m = sys.takt(); b.y += b.speed * dt;
      if (m) { if (b.n === null) b.n = m.n; if (m.n !== b.n) { b.n = m.n; b.i = (b.i + 1) % b.spalten.length; b.von = b.x; b.k = 0; } b.rest = m.t; }
      b.k = Math.min(1, b.k + dt / Q.weg); b.x = b.von + (b.spalten[b.i] * W - b.von) * smooth(b.k);
      if (b.y > V.H + 40) b.dead = true;
    },
    hit: function (b, x, y, r) { return Math.abs(y - b.y) < b.h / 2 + r && Math.abs(x - b.x) > b.w / 2 - r; },
    push: function (b, p) {   // schiebt vor sich her, am unteren Rand zur Lücke hin
      const hh = b.h / 2 + 11, dy = p.y - b.y, dx = p.x - b.x;
      if (Math.abs(dy) >= hh || Math.abs(dx) <= b.w / 2 - 9) return false;
      if (dy < 0) p.y = b.y - hh; else if (b.y + hh <= V.H - V.bot) p.y = b.y + hh; else p.x -= Math.sign(dx) * 7;
      return true;
    }
  };

  /* ---------- Simulations-Pilot ---------- */
  const kosten = sys.umfeldCost;
  sys.umfeldCost = function (x, y, wach) {
    let c = kosten(x, y, wach);
    for (const b of G.S.ter) {
      if (b.kind === 'spur') { if (b.t > (wach ? 0.35 : 0.8) && Math.abs(x - b.x) < R.halb + 8) c += 130; }
      else if (b.kind === 'biss') { if (b.t > (wach ? 0.3 : 0.7) && b.t < b.warn + T.biss.dur && y > b.y - 4) c += 60 + (y - b.y) * 0.6; }
      else if (b.kind === 'tor') { const d = y - b.y; if (d > -30 && d < (wach ? 230 : 130)) c += Math.max(0, Math.abs(x - (b.rest < 1.2 && d > 90 ? b.spalten[(b.i + 1) % b.spalten.length] * W : b.x)) - b.w / 2 + 16) * 0.8; }
    }
    return c;
  };
  sys.umfeldZiel = function (b, p, probe) { if (b.kind === 'tor') { probe(b.x, p.y); probe(b.spalten[(b.i + 1) % b.spalten.length] * W, p.y); } else if (b.kind === 'biss') probe(p.x, b.y - 22); };

  /* ====================== Gegner: Hetzer ====================== */
  G.AI.hetz = function (e, dt, d) {
    const S = G.S, p = S.p, H = V.H;
    if (!e.init) { e.init = 1; e.seite = e.x0 < W / 2 ? -1 : 1; e.x = W / 2 + e.seite * (W / 2 - 22); e.y = H + 34; e.rot = Math.PI; e.n = d.salven; e.fireT = 1.3; e.ph = 0; e.vy = 0; }
    const rand = sys.freeX(W / 2 + e.seite * (W / 2 - 22), cap(e.y, 40, H - 20), 20); e.x = toward(e.x, rand, 150 * dt);
    if (e.ph === 0) {   // hält auf Höhe des Schiffs mit
      const v = cap((cap(p.y, H * 0.45, H - 60) - e.y) * 2.5, -d.speed * 1.4, d.speed * 0.8); e.vy += cap(v - e.vy, -500 * dt, 500 * dt); e.y += e.vy * dt;
      const an = sys.ansage(e, 0.85); e.fireT -= dt; e.ziel = e.y < H - 20 && e.fireT < an ? 1 - e.fireT / an : 0;
      e.rot = toward(e.rot, e.ziel ? (e.seite < 0 ? 1.5 : -1.5) * Math.PI : Math.PI, 7 * dt);
      if (e.ziel && !e.auf && !S.test) { e.auf = 1; sys.eBeam({ style: 'mark', color: '#ff9ab0', half: 1.3, warn: an, fire: 0, src: e, a: e.seite < 0 ? 0 : Math.PI, at: function (b) { b.x = e.x; b.y = e.y; } }); }
      if (e.fireT <= 0) {
        e.auf = 0; e.fireT = d.gun.every; e.n--; e.ziel = 0;
        if (!e.arm && !p.dead && !S.test && !sys.blind(e)) for (let i = -1; i <= 1; i += 2) sys.eShot(e.x - e.seite * 14, e.y + i * 4, e.seite < 0 ? 0 : Math.PI, d.gun.speed * sys.shotV() * (i < 0 ? 1 : 0.82), { dmg: d.gun.dmg, color: '#ff5a78', look: 'schwer' });
        if (e.n <= 0) e.ph = 1;
      }
    } else if (e.ph === 1) {   // überholt und stellt sich nach vorn
      e.vy = toward(e.vy, -d.speed * 1.5, 500 * dt); e.y += e.vy * dt; e.rot = toward(e.rot, Math.PI, 7 * dt);
      if (e.y < 130) { e.ph = 2; e.gx = 0; e.b = 0; }
    } else { e.b += dt; e.rot = toward(e.rot, 0, 7 * dt); e.vy = toward(e.vy, e.b > 1 ? 70 : 0, 300 * dt); e.y += e.vy * dt; }
  };

  /* ====================== Gegner: Zahnling ====================== */
  G.AI.tick = function (e, dt, d) {
    const S = G.S, m = sys.takt(), n = m ? m.n : Math.floor(e.t / 2.5), rest = m ? m.t : 2.5 - e.t % 2.5;
    if (!e.init) { e.init = 1; e.n = n; e.zy = 80 + 50 * SP.rng(); e.vonx = e.zx = e.x; e.vony = e.y; e.k = 0; e.s = e.x < W / 2 ? 1 : -1; e.schuss = false; }
    if (e.n !== n) {
      e.n = n; e.n0 = true; e.vonx = e.x; e.vony = e.y; e.k = 0;
      let x = e.zx + e.s * d.sprung * 0.8; if (x < 26 || x > W - 26) { e.s = -e.s; x = e.zx + e.s * d.sprung * 0.8; } e.zx = x; e.zy += d.sprung * 0.6; e.schuss = !e.arm;
    }
    e.k = Math.min(1, e.k + dt / (e.n0 ? 0.55 : 1.4)); const k = smooth(e.k); e.x = e.vonx + (e.zx - e.vonx) * k; e.y = e.vony + (e.zy - e.vony) * k; e.rot = (e.n + k) * Math.PI / 4;
    const an = sys.ansage(e, 0.6); e.bereit = rest < an ? 1 - rest / an : 0;
    if (e.schuss && e.k >= 1) { e.schuss = false; if (!S.test && !S.p.dead && !sys.blind(e) && e.y > 20 && e.y < V.H * 0.7) sys.eShot(e.x, e.y, sys.vorhalt(e.x, e.y, d.gun.speed), d.gun.speed * sys.shotV(), { dmg: d.gun.dmg, color: '#ff5a78' }); }
  };
})();
