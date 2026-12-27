/* Gelände der Missionen 7 und 8 (Werte: SP.TERRAIN, js/data/levels-more.js): Spiegelplatten und spiegelnde Gänge,
   Sonnensturm mit Schildplatten, Nacht, wandernde Dämmerungsgrenze, Glutflecken. Jede Art steht in G.TER[art] mit
   start(d) aus den Leveldaten, step(b, dt) und – wo nötig – hit und push; terrain.js ruft sie auf. Die Körper liegen wie alles
   Gelände in S.ter; frei = hält das Ende der Etappe nicht auf. S.kuehl = Faktor auf die Kühlung in diesem Bild. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, T = SP.TERRAIN, RAD = Math.PI / 180;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const smooth = function (k) { k = cap(k, 0, 1); return k * k * (3 - 2 * k); };
  const put = function (b) { G.S.ter.push(b); return b; };
  const K = G.TER;

  /* ====================== Spiegel ====================== */
  /* Prallt der Punkt s { x, y, vx, vy } in diesem Schritt an einem Spiegel ab? 0 = nein, 1 = ja (Ort und Flug sind geändert),
     2 = zum zweiten Mal getroffen, er endet. Geprüft wird die Strecke des Schritts, damit schnelle Schüsse nicht hindurchspringen.
     Gegnergeschosse (foe) werden langsamer und fliegen danach immer nach unten. */
  function reflect(s, foe, dt) {
    for (const b of G.S.ter) {
      if (b.kind === 'spiegel') {
        const cs = Math.cos(b.a), sn = Math.sin(b.a), H = b.h / 2 + 2, L = b.w / 2 + 2;
        const dx = s.x - b.x, dy = s.y - b.y, u = dx * cs + dy * sn, v = dy * cs - dx * sn, u0 = u - (s.vx * cs + s.vy * sn) * dt, v0 = v - (s.vy * cs - s.vx * sn) * dt;
        if (Math.abs(v) >= H && v * v0 >= 0) continue;
        const f = v === v0 ? 1 : cap((Math.sign(v0) * H - v0) / (v - v0), 0, 1), q = Math.abs(v0) < H ? u : u0 + (u - u0) * f;
        if (Math.abs(q) > L) continue;
        const side = Math.sign(v0) || 1, nx = -sn * side, ny = cs * side;
        if (s.vx * nx + s.vy * ny >= 0) continue;   // fliegt schon weg
        if (s.prall) return 2;
        turn(s, nx, ny, foe);
        s.x = b.x + cs * q - sn * side * (H + 1); s.y = b.y + sn * q + cs * side * (H + 1);
        return 1;
      }
      if (b.kind === 'gang' && b.spiegel) {
        const g = sys.gangAt(b, s.y);
        if (!g || (s.x > g[0] && s.x < g[1])) continue;
        const left = s.x <= g[0], i = left ? 0 : 1, a = sys.gangAt(b, s.y - 5), z = sys.gangAt(b, s.y + 5), m = a && z ? (z[i] - a[i]) / 10 : 0;
        const l = Math.sqrt(1 + m * m), nx = (left ? 1 : -1) / l, ny = (left ? -m : m) / l;
        if (s.vx * nx + s.vy * ny >= 0) continue;
        if (s.prall) return 2;
        turn(s, nx, ny, foe); s.x = left ? g[0] + 2 : g[1] - 2;
        return 1;
      }
    }
    return 0;
  }
  function turn(s, nx, ny, foe) {
    const d = s.vx * nx + s.vy * ny; s.vx -= 2 * d * nx; s.vy -= 2 * d * ny; s.prall = 1; if (s.her) s.her = { x: s.x, y: s.y, vor: s.her };   // Knick für den Rückweg (Kronos, bosses-end.js)
    if (!foe) return;
    const Q = T.spiegel, v = Math.sqrt(s.vx * s.vx + s.vy * s.vy) * Q.slow, vy = Math.max(Q.steil, s.vy * Q.slow / v), vx = Math.sqrt(1 - vy * vy) * (s.vx < 0 ? -1 : 1);
    s.vx = vx * v; s.vy = vy * v;
  }
  /* Aufruf aus pbTerrain und ebTerrain */
  let ping = -1;
  sys.bounce = function (s, foe, dt) {
    const r = reflect(s, foe, dt), S = G.S;
    if (r === 1) {
      FX.ring(s.x, s.y, 11, '#e8fbff', 0.18);
      if (Math.abs(S.t - ping) > 0.12) { ping = S.t; SP.audio.play('reflect', { vol: 0.3, k: foe ? 0.8 : 1.4 }); }
    }
    return r;
  };
  /* Flugbahn eines Gegnerschusses ab (x, y) in Richtung a samt Knick, für Ankündigungen: [x, y, x, y, …] */
  sys.spiegelBahn = function (x, y, a, max) {
    const s = { x: x, y: y, vx: Math.cos(a) * 600, vy: Math.sin(a) * 600 }, L = [x, y], dt = 0.01, n = (max || 900) / 6;
    for (let i = 0; i < n; i++) {
      s.x += s.vx * dt; s.y += s.vy * dt;
      const r = reflect(s, true, dt);
      if (r === 1) L.push(s.x, s.y);
      if (r === 2 || s.x < -10 || s.x > W + 10 || s.y > V.H + 10 || s.y < -40) break;
    }
    L.push(s.x, s.y); return L;
  };
  /* Legt die Mitte (x, y) eines Kreises r in das Koordinatennetz der Platte: [längs, quer] */
  function local(b, x, y) { const cs = Math.cos(b.a), sn = Math.sin(b.a), dx = x - b.x, dy = y - b.y; return [dx * cs + dy * sn, dy * cs - dx * sn]; }
  sys.platte = function (x, y, w, grad) { return put({ kind: 'spiegel', x: x, y: y, w: w, h: T.spiegel.h, a: grad * RAD, speed: 0 }); };
  K.spiegel = {
    start: function (d) { sys.platte(d.x * W, -70, d.w, d.a).speed = d.speed; },
    step: function (b, dt) { b.y += b.speed * dt; if (b.y > V.H + 80) b.dead = true; },
    hit: function (b, x, y, r) { const q = local(b, x, y); return Math.abs(q[0]) < b.w / 2 + r && Math.abs(q[1]) < b.h / 2 + r; },
    push: function (b, p) {
      const q = local(b, p.x, p.y), hw = b.w / 2 + 8, hh = b.h / 2 + 11;
      const S = G.S; if (Math.abs(q[0]) >= hw || Math.abs(q[1]) >= hh) { b.pT = S.t; return false; }
      if (hw - Math.abs(q[0]) < hh - Math.abs(q[1])) q[0] = q[0] < 0 ? -hw : hw;
      else q[1] = q[1] < 0 ? -hh : hh;
      const cs = Math.cos(b.a), sn = Math.sin(b.a);
      p.x = b.x + q[0] * cs - q[1] * sn; p.y = b.y + q[0] * sn + q[1] * cs;
      if (p.y > V.H - V.bot) { p.y = V.H - V.bot; const d = Math.max(0, Math.min(0.05, S.t - (b.pT || S.t - 1 / 60))); p.x += (p.x < b.x ? -240 : 240) * d; }   // am unteren Rand zur Seite, nie eingeklemmt
      b.pT = S.t;
      return true;
    }
  };

  /* ====================== Sonnensturm ====================== */
  const st = T.sturm;
  K.sturm = {
    start: function (d) {
      const b = put({ kind: 'sturm', t: 0, warn: sys.ansage(d.von || null, d.warn, 'voll'), dur: d.dur, tick: 0, n: 0, schild: [] });
      d.schilde.forEach(function (x, i) { b.schild.push(put({ kind: 'schild', x: x * W, y: -40, w: st.schild, h: st.hoch, vx: i % 2 ? -st.drift : st.drift, sturm: b })); });
      SP.audio.play('bossWarn', { vol: 0.5 });
    },
    step: function (b, dt) {
      const S = G.S, p = S.p; b.t += dt;
      if (b.t < b.warn) return;
      if (!b.hot) { b.hot = true; S.shake = Math.max(S.shake, 7); SP.audio.play('boomBig'); }
      if (b.t > b.warn + b.dur) { b.dead = true; return; }
      b.tick -= dt;
      if (b.tick > 0 || b.n >= st.most) return;
      b.tick = st.takt; b.n++;
      S.wer = 'Solar storm'; if (!sys.imSchatten(b, p.x)) sys.hurt(st.dmg * S.L.dmgMul);
      for (const e of S.enemies) if (!e.dead && !e.boss && !e.guard && e.y > 0 && !(sys.imSchatten(b, e.x) && e.y > st.y)) sys.dot(e, st.foe * S.L.hpMul);
    }
  };
  sys.imSchatten = function (b, x) { for (const s of b.schild) if (Math.abs(x - s.x) <= s.w / 2) return true; return false; };
  /* Schildplatte: gleitet herein, hält über dem Feld, zieht nach dem Sturm wieder nach oben ab */
  K.schild = {
    step: function (b, dt) {
      const q = b.sturm;
      b.x = cap(b.x + b.vx * dt, b.w / 2, W - b.w / 2);
      if (!q.dead) { b.y = -40 + (st.y + 40) * smooth(q.t / 1.1); return; }
      b.weg = (b.weg || 0) + dt; b.y -= 260 * Math.min(1, b.weg * 2) * dt;
      if (b.y < -50) b.dead = true;
    }
  };

  /* ====================== Nacht ====================== */
  K.nacht = {
    start: function (d) { put({ kind: 'nacht', t: 0, k: 0, kuehl: d.kuehl, frei: true }); },
    step: function (b, dt) { b.t += dt; b.k = smooth(b.t / T.nacht.zeit); G.S.kuehl *= 1 + (b.kuehl - 1) * b.k; G.S.nacht = b.k; }
  };

  /* ====================== Dämmerungsgrenze ====================== */
  sys.grenze = function (x, heiss, kuehl, host) { return put({ kind: 'grenze', x: x, tx: x, v: 0, t: 0, k: 0, heiss: heiss, kuehl: kuehl, host: host || null, frei: !!host, ziel: null }); };
  K.grenze = {
    start: function (d) { Object.assign(sys.grenze(d.von * W, d.heiss, d.kuehl), { d: d }); },
    step: function (b, dt) {
      const S = G.S, d = b.d, Q = T.grenze; b.t += dt;
      const off = d ? b.t > d.dur : !b.host || b.host.dead;
      b.k = cap(b.k + (off ? -dt : dt), 0, 1);
      if (off && b.k <= 0) { b.dead = true; return; }
      if (d) b.x = (d.von + (d.bis - d.von) * (0.5 - 0.5 * Math.cos(Math.max(0, b.t - 3) / d.zeit * Math.PI))) * W;
      else {   // vom Boss gesetzt: das Ziel ist erst Q.zeigen Sekunden als Linie zu sehen
        if (b.ziel && (b.ziel.t -= dt) <= 0) { b.tx = b.ziel.x; b.ziel = null; }
        const v = cap((b.tx - b.x) * 2, -Q.max, Q.max); b.v += cap(v - b.v, -80 * dt, 80 * dt); b.x += b.v * dt;
      }
      const m = cap((S.p.x - b.x) / Q.saum, -1, 1) * 0.5 + 0.5;
      S.kuehl *= 1 + (b.heiss + (b.kuehl - b.heiss) * m - 1) * b.k;
    }
  };

  /* ====================== Glutfleck ====================== */
  const gl = T.glut;
  sys.glut = function (x, y, vy) {
    let n = 0; for (const b of G.S.ter) if (b.kind === 'glut') n++;
    if (n < gl.most) put({ kind: 'glut', x: x, y: y, r: gl.r, t: 0, vy: vy || 0 });
  };
  K.glut = {
    step: function (b, dt) {
      const S = G.S, p = S.p; b.t += dt; b.y += b.vy * dt;
      if (b.t > gl.life) { b.dead = true; return; }
      const dx = p.x - b.x, dy = p.y - b.y;
      if (b.t > gl.warn && b.t < gl.life - 0.25 && dx * dx + dy * dy < (b.r + 3) * (b.r + 3)) { S.wer = 'Embers'; sys.hurt(gl.dmg * S.L.dmgMul); }
    }
  };
  /* Rest eines abgeschossenen Gegners (def.rest) */
  sys.rest = function (e) { if (e.def.rest === 'glut' && e.y > 0 && e.y < V.H - 40 && !G.S.over) sys.glut(e.x, e.y, 26); };

  /* ---------- Simulations-Pilot: Kosten des Umfelds an der Stelle (x, y) ---------- */
  sys.umfeldCost = function (x, y, wach) {
    let c = 0;
    for (const b of G.S.ter) {
      if (b.kind === 'sturm') { if (b.t > b.warn - (wach ? 2.2 : 1.1) && !sys.imSchatten(b, x)) { let d = 999; for (const s of b.schild) d = Math.min(d, Math.abs(x - s.x)); c += 120 + d * 0.5; } }
      else if (b.kind === 'glut') { const dx = x - b.x, dy = y - b.y; if (b.t < gl.life - 0.3 && dx * dx + dy * dy < (b.r + 10) * (b.r + 10)) c += 110; }
      else if (b.kind === 'grenze' && wach && x < b.x) c += 5;
    }
    return c;
  };

  /* ====================== Gegner: Ebenbild ====================== */
  G.AI.mimic = function (e, dt, d) {
    const S = G.S, p = S.p, go = e.t > d.stay;
    if (e.slot === undefined) { e.slot = (e.x0 - W / 2) * 0.35; e.hoch = 96 + 60 * SP.rng(); e.vx = 0; e.fireT = 1.6; }
    if (go) e.y += d.speed * 1.2 * dt; else if (e.y < e.hoch) e.y += 110 * dt;
    if (!go && !p.dead) {   // spiegelbildlich zum Schiff, mit begrenztem Tempo
      const v = cap((sys.clampX(W - p.x + e.slot, 24) - e.x) * 5, -d.speed, d.speed);
      e.vx += cap(v - e.vx, -900 * dt, 900 * dt); e.x += e.vx * dt;
    }
    if (e.arm || S.test || p.dead || e.y < 40 || go) return;
    e.fireT -= dt;
    if (e.fireT <= 0) { e.fireT = d.gun.every; for (let s = -1; s <= 1; s += 2) sys.eShot(e.x + s * 8, e.y + 10, Math.PI / 2, d.gun.speed * sys.shotV(), { dmg: d.gun.dmg, color: '#8fe6ff', look: 'schwer' }); }
  };
})();
