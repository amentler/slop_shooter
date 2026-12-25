/* Zusammenstoß des Schiffs mit Gegnern (Werte: SP.RAMM in js/data/balance.js). Durch Gegner fliegt niemand hindurch:
   Kleine zerplatzen, alle anderen bleiben stehen und das Schiff prallt ab (Bosse schleudern es, impact.js). Jeder Zusammenstoß leert
   den Schild ganz, unabhängig von dmgMul und SP.IMPACT.cap; in den ersten beiden Stufen kostet er weniger Hülle (mild) und nur einen Teil des Schilds (schild); danach ist das Schiff eine Weile unverwundbar und stößt nur noch an.
   Aufruf aus updateEnemies (sys.rammen, am Ende sys.rammMerken) und bodyHit. Kein Zufall. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, V = SP.gfx.view, W = V.W, Q = SP.RAMM, I = SP.IMPACT;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, weich = function (k) { k = cap(k, 0, 1); return k * k * (3 - 2 * k); };
  const radius = function () { return 9 * SP.SIZE.ship; }, teile = function (e) { return e.all || e.hits || [[0, 0, e.r]]; };
  const frei = function (x, y) { return x >= 14 && x <= W - 14 && y >= 50 && y <= V.H - V.bot && !(G.S.ter.length && sys.terrainHit(x, y, 10)); };

  /* klein | mittel | waechter | boss */
  function klasse(e) { const d = e.def; return e.boss ? 'boss' : e.guard ? 'waechter' : d.koloss || d.guard || d.r >= Q.mittel.r || d.hp >= Q.mittel.hp ? 'mittel' : 'klein'; }
  /* Ausdrücklicher Schutz: Schutzimpuls, Zeit nach einem Zusammenstoß, sonstige Unverwundbarkeit. Die kurze Schonzeit nach einem Geschoss (hitT) zählt nicht. */
  function schutz(p) { return p.touchT > 0 || p.skill === 'schild' || p.inv > Math.max(0, p.hitT) + 1e-6; }

  /* Tiefste Berührung des Kreises um (x, y) mit den Teilen von e an der Stelle (ex, ey): { d, cx, cy, R } oder null */
  function tiefste(e, ex, ey, x, y) {
    let b = null, r = radius();
    for (const h of teile(e)) {
      const cx = ex + h[0], cy = ey + h[1], R = h[2] + r, dx = x - cx, dy = y - cy; if (dx * dx + dy * dy >= R * R) continue;
      const d = R - Math.sqrt(dx * dx + dy * dy); if (!b || d > b.d) b = { d: d, cx: cx, cy: cy, R: R };
    }
    return b;
  }
  /* Weg seit dem letzten Bild in kleinen Schritten: Berührte das Schiff den Gegner unterwegs, steht es wieder an dieser Stelle. */
  function weg(e) {
    const S = G.S, p = S.p, L = S.rammL, ex = e.rx === undefined ? e.x : e.rx, ey = e.rx === undefined ? e.y : e.ry; if (!L) return;
    const ux = p.x - L[0] - e.x + ex, uy = p.y - L[1] - e.y + ey, l = Math.sqrt(ux * ux + uy * uy); if (l < 4 || l > Q.sprung) return;
    const g = (e.hits ? e.hr || 0 : e.r) + radius() + l; if (!e.boss && (p.x - e.x) * (p.x - e.x) + (p.y - e.y) * (p.y - e.y) > g * g) return;
    const n = Math.ceil(l / 4);
    for (let i = 1; i < n; i++) { const x = p.x - ux * (1 - i / n), y = p.y - uy * (1 - i / n); if (tiefste(e, e.x, e.y, x, y)) { p.x = x; p.y = y; return; } }
  }
  function merken() { const S = G.S, p = S.p; S.rammL = [p.x, p.y]; for (const e of S.enemies) { e.rx = e.x; e.ry = e.y; } }

  /* Lässt dieser Gegner niemanden durch? (schlafende Riesen schieben selbst, Bauteile haben eigene Regeln) */
  function fest(o) { return !o.dead && !(o.neuT > 0) && !o.def.rand && o.def.solid !== 'rock' && (o.def.koloss ? !!o.wach : !o.def.nah) && klasse(o) !== 'klein'; }
  /* Festes Hindernis: Das Schiff bleibt am Rand stehen. Ist dort Bildrand oder Gelände, rutscht es am Gegner entlang ins Freie. */
  function halten(e, dt) {
    const S = G.S, p = S.p; let lim = I.fling.block * dt + 2; if (S.rammL) { const x = p.x - S.rammL[0], y = p.y - S.rammL[1]; lim += Math.min(60, Math.sqrt(x * x + y * y)); }
    if (!tiefste(e, e.x, e.y, p.x, p.y)) return;
    const andere = S.enemies.filter(function (o) { return o !== e && fest(o); }), belegt = function (x, y) { for (const o of andere) { const q = tiefste(o, o.x, o.y, x, y); if (q && q.d > 1) return true; } return false; };
    for (let n = 0; n < 3; n++) {
      const b = tiefste(e, e.x, e.y, p.x, p.y); if (!b) return;
      const a0 = Math.abs(p.x - b.cx) + Math.abs(p.y - b.cy) > 0.5 ? Math.atan2(p.y - b.cy, p.x - b.cx) : Math.PI / 2; let x = p.x, y = p.y, ok = false;
      for (let j = andere.length ? 0 : 32; j < 64 && !ok; j++) {   // zuerst ein Platz, den auch kein anderer Gegner einnimmt, sonst irgendeiner
        const i = j % 32, a = a0 + (i % 2 ? 1 : -1) * (i + 1 >> 1) * 0.2; x = b.cx + Math.cos(a) * (b.R + 0.1); y = b.cy + Math.sin(a) * (b.R + 0.1);
        if (frei(x, y)) { const o = tiefste(e, e.x, e.y, x, y); ok = (!o || o.d < 1 || n < 2 && !i) && (j > 31 || !belegt(x, y)); }
      }
      if (!ok) return;
      let dx = x - p.x, dy = y - p.y; const l = Math.sqrt(dx * dx + dy * dy) || 1, k = Math.min(1, lim / l); lim -= l * k;
      p.x += dx * k; p.y += dy * k; dx = Math.cos(a0); dy = Math.sin(a0);
      const v = p.vx * dx + p.vy * dy, u = p.kvx * dx + p.kvy * dy, z = (p.tx - p.x) * dx + (p.ty - p.y) * dy;
      if (v < 0) { p.vx -= v * dx; p.vy -= v * dy; }
      if (u < 0) { const f = p.flingT > 0 ? 1.6 : 1; p.kvx -= f * u * dx; p.kvy -= f * u * dy; }   // geschleudert prallt es weiter
      if (z < 0) { p.tx = cap(p.tx - z * dx, 14, W - 14); p.ty = cap(p.ty - z * dy, 50, V.H - V.bot); }   // das Ziel wandert nicht in den Gegner hinein: beim Zurückziehen reagiert das Schiff sofort
      if (lim <= 0) return;
    }
  }

  /* Bucht den Zusammenstoß; k = Klasse. Liefert false, wenn das Schiff dabei zerstört wurde. */
  function schaden(e, k) {
    const S = G.S, p = S.p, voll = !(p.aus > 0) && p.shield > Q.rest * S.maxShield, mild = Q.mild[Math.max(0, Math.min(Q.mild.length, S.stufe) - 1)], h = (voll ? Q.huelle[k] : Math.max(Q.huelle[k], Q.leer)) * mild * S.st.hull, a = p.shield;
    const lang = Q.schutz[k];
    SP.audio.play(h > 0 ? 'hullHit' : 'shieldHit', { s: (a + h) / (S.st.hull + S.maxShield) });   // der eine Ton des Zusammenstoßes
    if (!S.test) {
      p.sDelay = S.st.sDelay; p.flash = 0.25; S.shake = Math.max(S.shake, 7); SP.fx.stop(0.03);
      const bleibt = a * Q.schild[Math.max(0, Math.min(Q.schild.length, S.stufe) - 1)];   // Stufe 1 und 2: ein Teil des Schilds bleibt
      p.shield = bleibt; sys.treffer(k === 'klein' ? e : null, a - bleibt, h, undefined, undefined, e.def.name);
      if (p.dead) return false;
    }
    p.touchT = Math.max(p.touchT, lang); p.inv = Math.max(p.inv, lang); p.hitT = 0; if (k !== 'klein') sys.sperren(0, lang);
    return true;
  }
  /* Abprall: kurz und weich vom Gegner weg, dorthin, wo Platz ist */
  function abprall(e) {
    const S = G.S, p = S.p, A = Q.abprall, b = tiefste(e, e.x, e.y, p.x, p.y); if (!b) return;
    let nx = p.x - b.cx, ny = p.y - b.cy; const l = Math.sqrt(nx * nx + ny * ny); if (l > 0.5) { nx /= l; ny /= l; } else { nx = 0; ny = 1; }
    const a0 = Math.atan2(ny, nx), andere = S.enemies.filter(function (o) { return o !== e && fest(o); }); let best = a0, bc = 1e9;
    for (let i = 0; i < 21; i++) {
      const off = (i % 2 ? 1 : -1) * (i + 1 >> 1) * 0.2, a = a0 + off, o = { x: p.x, y: p.y, kvx: Math.cos(a) * A.weg / A.tau, kvy: Math.sin(a) * A.weg / A.tau }; let c = Math.abs(off) * 30;
      for (let q = 0; q < 12; q++) c += 14 * sys.stossFlug(o, A.zeit / 12, A.tau, I.fling.back);
      if (tiefste(e, e.x, e.y, o.x, o.y)) c += 200;
      for (const q of andere) if (tiefste(q, q.x, q.y, o.x, o.y)) c += 150;
      c += Math.max(0, A.weg * 0.9 - Math.sqrt((o.x - p.x) * (o.x - p.x) + (o.y - p.y) * (o.y - p.y)));
      if (c < bc) { bc = c; best = a; }
    }
    const dx = Math.cos(best), dy = Math.sin(best);
    p.kvx = dx * A.weg / A.tau; p.kvy = dy * A.weg / A.tau; p.kt = A.tau; p.fling = true; sys.werfen(A.zeit); p.spinTo = 0; p.softT = p.softMax = I.soft;
    sys.stossGefuehl(1, b.cx + nx * (b.R - radius()), b.cy + ny * (b.R - radius()), dx, dy); kick(e, nx, ny);
  }

  /* Der Gegner weicht: wächst mit kleiner Masse, kehrt weich auf seine Bahn zurück. Ortsfeste und Bosse stehen. */
  function kick(e, nx, ny) {
    const d = e.def, K = Q.kick; if (e.boss || d.solid || d.rand || !(d.speed > 0) || e.stoss && e.stoss.t < 0.4) return;
    const m = e.guard ? K.waechter : K.weg * Math.min(1, Q.mittel.r / d.r), r = Math.min(e.r, 30), x = cap(e.x - nx * m, 14 + r, W - 14 - r) - e.x, y = Math.max(20, e.y - ny * m) - e.y;
    if (G.S.ter.length && sys.terrainHit(e.x + x, e.y + y, e.r)) return;
    e.stoss = { x: x, y: y, t: 0, k: 0 };
  }
  function kickSchritt(e, dt) {
    const q = e.stoss, K = Q.kick; q.t += dt; const k = q.t < K.hin ? weich(q.t / K.hin) : 1 - weich((q.t - K.hin) / K.zurueck), d = k - q.k; q.k = k;
    e.x += q.x * d; e.y += q.y * d; if (isFinite(e.x0)) e.x0 += q.x * d;
    if (q.t >= K.hin + K.zurueck) e.stoss = null;
  }

  /* Neu im Bild: Wer von oben kommt oder als Nachwuchs entsteht, rammt erst nach Q.neu Sekunden Sichtbarkeit. Von der Seite und von unten kündigt ein Pfeil an. */
  function neu(e, dt) {
    if (e.neuT === undefined) e.neuT = (e.brood || e.y < 0 || e.x < 0 || e.x > W || e.y > V.H) && !e.angesagt && (e.brood || !sys.vonAussen(e.type, e.x0)) ? Q.neu : 0;
    if (e.neuT > 0 && e.y > -e.r && e.y < V.H + e.r && e.x > -e.r && e.x < W + e.r) e.neuT -= dt;
    return e.neuT > 0;
  }
  /* Ein Gegner ohne eigene Berührungsregel, je Bild */
  function rammen(e, dt) {
    const S = G.S, p = S.p, d = e.def, frisch = neu(e, dt); if (p.dead || S.over || p.skill === 'phase') return;
    if (d.rand) { if (p.skill === 'schild' && sys.near(e, p.x, p.y, radius())) sys.kill(e); return; }   // Randgeschütze rammen nicht: das Schiff darf dicht heran
    weg(e); if (!tiefste(e, e.x, e.y, p.x, p.y)) return;
    if (d.solid === 'rock') {   // Meteorit: Gelände, kein Gegner
      if (p.skill === 'schild') sys.kill(e); else if (p.inv <= 0 && !(p.touchT > 0)) { sys.hurt(I.ram * S.L.dmgMul, e); sys.kill(e); } else if (p.hitT > 0 || p.touchT > 0) sys.kill(e);
      return;
    }
    if (frisch && p.skill !== 'schild') return;
    const k = klasse(e), sicher = schutz(p);
    if (k === 'klein') {
      if (p.skill === 'schild') { sys.kill(e); return; }
      if (sicher && !(p.touchT > 0 || p.stunT > 0 || p.hitT > 0)) return;   // Unverwundbar aus anderem Grund (Messflug, Rückspulen); wer betäubt ist, kann nicht ausweichen: Kleine zerplatzen ohne Schaden
      if (!sicher) schaden(e, k);
      e.gerammt = true; sys.kill(e); return;   // zerplatzt, hinterlässt nur einen Kleinstbetrag
    }
    if (sicher) {
      if (p.skill === 'schild') { const b = tiefste(e, e.x, e.y, p.x, p.y), l = Math.sqrt((p.x - b.cx) * (p.x - b.cx) + (p.y - b.cy) * (p.y - b.cy)) || 1; kick(e, (p.x - b.cx) / l, (p.y - b.cy) / l); }
      halten(e, dt); return;
    }
    if (schaden(e, k)) abprall(e);
  }
  Object.assign(sys, { rammen: rammen, rammMerken: merken, rammWeg: weg, rammHalten: halten, rammSchutz: schutz, rammSchaden: schaden, rammKlasse: klasse, rammKick: kickSchritt });
})();
