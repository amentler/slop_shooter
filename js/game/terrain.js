/* Gelände als Spielregel: Daten einlesen, Scrollen, Meteoritenfelder, Geschütze, Kollision mit Schiff, Geschossen und Strahlen. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W;
  const TAU = Math.PI * 2;
  const rand = SP.util.rand;   // Zufall der Simulation (SP.rng)

  /* ====================================================================================================
     Gelände (Leveldesign) – zusammenhängender Block: Daten einlesen, Scrollen, Kollision, Zeichnen.
     Daten und Regeln: SP.TERRAIN und terrain: [...] je Level in js/data.js.
     S.ter enthält die aktiven Körper:  meteore (Feld, erzeugt Brocken) · rock (unzerstörbarer Meteorit, Kreis) ·
     gang (Wandprofil eines Großschiffs) · plattform (Rechteck). Zerstörbare Meteoriten und Geschütze sind Gegner.
     ==================================================================================================== */
  const ROCK_HIT = 0.88;   // Kollisionsradius im Verhältnis zum gezeichneten Radius
  let GL = 0, GR = 0;      // Ergebnis von gangEdge: freie Spanne links/rechts
  function initTerrain() {
    const S = G.S;
    S.ter = []; S.terI = 0;
    S.terQ = (S.L.terrain || []).concat((S.L.einfluege || []).map(SP.einflugAus)).sort(function (a, b) { return a.t - b.t; });
  }
  /* Weitere Geländearten (js/game/umfeld.js): Art → { start(d), step(b, dt), hit(b, x, y, r), push(b, p) } */
  const TER = G.TER = {};
  function terrainBusy() { return G.S.terI < G.S.terQ.length || G.S.ter.some(function (b) { return !b.frei; }); }   // frei: Umfeld, das bis zum Schluss bleibt
  function addGun(host, ox, oy, mid) {
    const e = sys.spawnEnemy('geschuetz', host.x + ox, host.y + oy);
    e.host = host; e.ox = ox; e.oy = oy; e.mid = mid; e.ang = mid == null ? Math.PI / 2 : mid; e.fireT = rand(0.8, 1.6); sys.armRoll(e);
    return e;
  }
  function startTerrain(d) {
    const S = G.S;
    const T = SP.TERRAIN;
    if (T.warn[d.kind]) S.banner = { txt: T.warn[d.kind], life: 2, warn: true };   // ohne Text (Takt, Einflüge) bleibt das laufende Banner stehen
    if (TER[d.kind]) { TER[d.kind].start(d); return; }
    if (d.kind === 'meteore') { S.ter.push({ kind: 'meteore', d: d, end: S.t + d.dur, next: 1.5 }); return; }
    if (d.kind === 'gang') {
      const st = [[-0.06, -0.06]];
      d.walls.forEach(function (w) {   // freie Breite sichern
        const k = Math.min(1, T.GANG_MAX / Math.max(0.01, w[0] + w[1]));
        st.push([w[0] * k, w[1] * k]);
      });
      st.push([-0.06, -0.06]);
      const b = { kind: 'gang', x: 0, y: -T.lead, st: st, step: d.step, speed: d.speed, color: d.color || '#8fa6d8', len: (st.length - 1) * d.step, spiegel: d.spiegel };
      S.ter.push(b);
      (d.guns || []).forEach(function (g) {
        const i = g[0] + 1, left = g[1] === 'l';
        if (st[i] && i < st.length - 1) addGun(b, left ? st[i][0] * W + 5 : W - st[i][1] * W - 5, -i * d.step, left ? 0 : Math.PI);
      });
      sys.engeStart(b);
      return;
    }
    const b = { kind: 'plattform', x: d.x * W, y: -T.lead * 0.6 - d.h / 2, w: d.w, h: d.h, speed: d.speed, color: d.color || '#8fa6d8', hub: d.hub || 0, x0: d.x * W };   // hub: springt im Takt (umfeld-end.js)
    S.ter.push(b);
    (d.guns || []).forEach(function (g) { addGun(b, g[0], g[1]); });
  }
  /* Ein Brocken des Meteoritenfelds. Unzerstörbare fallen alle gleich schnell und halten Abstand zueinander,
     damit immer eine Lücke bleibt; zerstörbare sind Gegner (Typ meteor) und dürfen überall erscheinen. */
  function spawnRock(d) {
    const S = G.S;
    const z = SP.SIZE.rock, r = rand(d.size[0], d.size[1]) * z;
    let solid = SP.rng() < d.fest, x = 0, ok = false;
    for (let k = 0; k < 6 && !ok; k++) {
      x = rand(r * 0.6, W - r * 0.6); ok = true;
      if (solid) for (const o of S.ter) if (o.kind === 'rock' && o.y < 190 && Math.abs(o.x - x) < o.r + r + 80) ok = false;
    }
    if (solid && !ok) solid = false;
    if (solid) {
      S.ter.push({ kind: 'rock', x: x, y: -r - 4, r: r, speed: (d.speed[0] + d.speed[1]) / 2, rot: rand(0, TAU), spin: rand(-0.5, 0.5), v: SP.rng() * 4 | 0 });
      return;
    }
    const e = sys.spawnEnemy('meteor', x, -r - 4), k = r / z / e.def.r;
    e.r = r; e.R = r / z; e.z = z; e.hp = e.maxhp = e.hp * k * k; e.vy = rand(d.speed[0], d.speed[1]); e.vxr = rand(-14, 14);
    e.rot = rand(0, TAU); e.spin = rand(-0.9, 0.9); e.v = SP.rng() * 4 | 0;
  }
  function updateTerrain(dt) {
    const S = G.S;
    S.kuehl = 1; S.nacht = 0;   // Umfeld dieses Bildes (umfeld.js)
    while (S.terI < S.terQ.length && S.terQ[S.terI].t <= S.t) startTerrain(S.terQ[S.terI++]);
    S.wer = 'Ambush';   // Urheber für den Bericht (bericht.js)
    if (S.L.druck) sys.druck(dt);   // Angriffe, die in Bewegung halten (druck.js)
    if (!S.ter.length) { sys.randOrt(dt); return; }
    for (const b of S.ter) {
      if (b.kind === 'meteore') {
        b.next -= dt;
        if (b.next <= 0) { b.next = b.d.every * rand(0.7, 1.3); spawnRock(b.d); }
        if (S.t > b.end) b.dead = true;
        continue;
      }
      if (TER[b.kind]) { TER[b.kind].step(b, dt); continue; }
      b.y += b.speed * dt;
      if (b.kind === 'rock') { b.rot += b.spin * dt; if (b.y - b.r > V.H + 20) b.dead = true; }
      else if (b.kind === 'gang') { if (b.y - b.len > V.H + 30) b.dead = true; }
      else if (b.y - b.h / 2 > V.H + 30) b.dead = true;
    }
    sys.randOrt(dt);
    S.ter = S.ter.filter(sys.alive);
  }
  /* Freie Spanne eines Gangs auf Bildhöhe y: setzt GL/GR und liefert true, wenn dort Wand ist. */
  function gangEdge(b, y) {
    const s = (b.y - y) / b.step, i = Math.floor(s);
    if (s < 0 || i >= b.st.length - 1) return false;
    const f = s - i, a = b.st[i], z = b.st[i + 1];
    GL = (a[0] + (z[0] - a[0]) * f) * W; GR = W - (a[1] + (z[1] - a[1]) * f) * W;
    return true;
  }
  function gangAt(b, y) { return gangEdge(b, y) ? [GL, GR] : null; }
  /* Nächste Spalte zu x, die auf Höhe y im Feld und zwischen den Gangwänden liegt, m = Abstand zum Rand (Münzen, Drops). */
  function freeX(x, y, m) {
    let l = m, r = W - m;
    for (const b of G.S.ter) if (b.kind === 'gang' && gangEdge(b, y)) { l = Math.max(l, GL + m); r = Math.min(r, GR - m); }
    return Math.max(l, Math.min(r, x));
  }
  /* Liegt der Kreis (x, y, r) im Gelände? */
  function terrainHit(x, y, r) {
    const S = G.S;
    for (const b of S.ter) {
      if (b.kind === 'rock') { const dx = x - b.x, dy = y - b.y, rr = b.r * ROCK_HIT + r; if (dx * dx + dy * dy < rr * rr) return true; }
      else if (b.kind === 'plattform' || b.kind === 'schild') { if (Math.abs(x - b.x) < b.w / 2 + r && Math.abs(y - b.y) < b.h / 2 + r) return true; }
      else if (b.kind === 'gang') { if (gangEdge(b, y) && (x - r < GL || x + r > GR)) return true; }
      else if (TER[b.kind] && TER[b.kind].hit && TER[b.kind].hit(b, x, y, r)) return true;
    }
    return false;
  }
  /* Strecke, nach der ein Strahl ab (x, y) in Richtung (dx, dy) auf Gelände trifft (höchstens max). */
  function terrainRay(x, y, dx, dy, max) {
    const S = G.S;
    if (!S.ter.length) return max;
    for (let d = 0; d < max; d += 8) if (terrainHit(x + dx * d, y + dy * d, 0)) return d;
    return max;
  }
  /* Spielergeschoss endet am Gelände (Explosivgeschosse zünden dort). */
  function pbTerrain(b, dt) {
    const S = G.S;
    if (!S.ter.length) return false;
    if (b.fed > 0 && !sys.prallWand(b, dt)) return false;   // Gummigeschoss: prallt ab (gummi.js)
    const m = sys.bounce(b, false, dt);   // Spiegel: einmal abgeprallt, danach endet das Geschoss am Gelände
    if (m === 1 || (!m && !terrainHit(b.x, b.y, 2))) return false;
    if (b.explode) {
      FX.blast(b.x, b.y, b.explode, b);
      for (const o of S.enemies) {
        if (o.dead || o.y < -o.r) continue;
        const dx = o.x - b.x, dy = o.y - b.y, rr = b.explode + o.r;
        if (dx * dx + dy * dy < rr * rr) sys.damage(o, b.dmg * 0.5, false);
      }
    }
    FX.wallHit(b);
    return true;
  }
  /* Gegnergeschoss endet am Gelände (Geschützfeuer ist kurz frei vom eigenen Sockel). */
  function ebTerrain(b, dt) {
    const S = G.S;
    if (b.free > 0) { b.free -= dt; return false; }
    if (!S.ter.length) return false;
    if (sys.anPlatte(b.x, b.y)) return true;   // Mauer (mech-mauer.js)
    const m = b.matt ? 0 : sys.bounce(b, true, dt);
    return m === 2 || (!m && terrainHit(b.x, b.y, 0));
  }
  /* Schiebt das Schiff aus dem Gelände; Berührung kostet Hülle/Schild, tötet aber nicht sofort. */
  function terrainPush(p) {
    const S = G.S;
    if (!S.ter.length) return;
    let hit = false; const x0 = p.x, y0 = p.y;
    for (const b of S.ter) {
      if (b.kind === 'rock') {
        let dx = p.x - b.x; const dy = p.y - b.y, rr = b.r * ROCK_HIT + 10;
        if (dx * dx + dy * dy >= rr * rr) continue;
        if (p.y >= V.H - V.bot - 1 && Math.abs(dx) < 4) dx = dx < 0 ? -4 : 4;   // am unteren Rand zur Seite ausweichen lassen
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        p.x = b.x + dx / d * rr; p.y = b.y + dy / d * rr; hit = true;
      } else if (b.kind === 'plattform' || b.kind === 'schild') {
        const hw = b.w / 2 + 10, hh = b.h / 2 + 12, dx = p.x - b.x, dy = p.y - b.y;
        if (Math.abs(dx) >= hw || Math.abs(dy) >= hh) continue;
        if (hw - Math.abs(dx) < hh - Math.abs(dy) || (dy > 0 && b.y + hh > V.H - V.bot)) p.x = b.x + (dx < 0 ? -hw : hw);
        else p.y = b.y + (dy < 0 ? -hh : hh);
        hit = true;
      } else if (b.kind === 'gang') {
        let l = -99, r = W + 99;
        for (let o = -14; o <= 10; o += 12) if (gangEdge(b, p.y + o)) { l = Math.max(l, GL); r = Math.min(r, GR); }
        if (p.x < l + 10) { p.x = l + 10; hit = true; } else if (p.x > r - 10) { p.x = r - 10; hit = true; }
      } else if (TER[b.kind] && TER[b.kind].push && TER[b.kind].push(b, p)) hit = true;
    }
    if (!hit) return;
    p.x = Math.max(14, Math.min(W - 14, p.x)); p.y = Math.max(50, Math.min(V.H - V.bot, p.y));
    p.vx *= 0.5; p.vy *= 0.5;
    if (p.keyMode) { p.tx = p.x; p.ty = p.y; }
    sys.hurt(SP.TERRAIN.touch * S.L.dmgMul * (S.L.wand || 1), { hit: { push: SP.IMPACT.wall }, wer: 'Wall or rock' }, p.x - x0, p.y - y0);   // stößt vom Hindernis weg
  }

  G.ROCK_HIT = ROCK_HIT;
  Object.assign(sys, { initTerrain: initTerrain, terrainBusy: terrainBusy, addGun: addGun, gangAt: gangAt, freeX: freeX, updateTerrain: updateTerrain, terrainHit: terrainHit, terrainRay: terrainRay,
    pbTerrain: pbTerrain, ebTerrain: ebTerrain, terrainPush: terrainPush });
})();
