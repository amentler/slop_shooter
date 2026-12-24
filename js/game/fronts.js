/* Stoßwellen (form 'front') und Ringwellen beim Einschlag (w.ring). Werte: SP.STOSS (weapons.js), gezeichnet in js/gfx/fronts.js.
   S.fronts: eine Front bleibt am Ort ihres Ursprungs (x, y) stehen, ihr Radius r wächst bis R. Sie trifft jeden Gegner genau einmal,
   sobald sie ihn erreicht (hit = schon getroffen); wer erst danach in die Fläche fliegt, bekommt nichts mehr ab – nur der Weg einer
   Feuerwalze zündet noch eine Weile an. a = Mittelrichtung, arc = Öffnung, wait = Sekunden bis zum Ausbruch, out = Zeit seit dem Ende. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, Q = SP.STOSS, K = SP.SIZE, TAU = Math.PI * 2;
  const FADE = 0.16, TEILE = 14;   // Ausblenden nach dem Ende; so viele Richtungen prüft eine Front auf Gelände
  const wrap = function (a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  const slack = function (e) { return e.boss ? 2 : e.R - e.r; };   // Zielhilfe wie bei jedem Schuss
  const mouth = function (w) { const p = G.S.p; return [p.x + w.mx * K.ship, p.y + w.my * K.ship]; };

  /* Eine Salve der Waffe w: ihre Wellen brechen nacheinander aus, jede dort, wo die Mündung dann ist. */
  function waves(w) {
    const S = G.S, n = w.shown, q = mouth(w), a = sys.fireAngle(w, q[0], q[1]);
    if (w.charge) { w.flashT = 0.22; w.flashA = a; S.shake = Math.max(S.shake, 5); }
    for (let i = 0; i < n; i++) {
      const load = Math.floor((i + 1) * w.count / n + 0.5) - Math.floor(i * w.count / n + 0.5);
      put(w, w.dmg * load, w.fern && w.charge ? i * 0.05 : i * Q.folge, i, load);
      for (let j = 0; j < w.after; j++) put(w, w.dmg * load * w.afterDmg, 0.3 * (j + 1) + i * Q.folge, i, 1);   // höchste Ausbaustufe: Nachbeben
    }
  }
  function put(w, dmg, wait, i, load) {
    if (G.S.fronts.length >= Q.max) return;
    G.S.fronts.push({ w: w, dmg: dmg, wait: wait, i: i, n: load, r: 0, R: w.reach, sp: w.speed, arc: w.arc, hit: [], out: 0, color: w.color, c2: w.c2, c3: w.c3, tg: w.tg, tier: w.charge ? w.tier : 0, ph: SP.rng() * TAU });
  }
  function burst(f) {
    const S = G.S, w = f.w, q = mouth(w);
    f.wait = 0; f.on = true; f.x = q[0]; f.y = q[1]; f.a = sys.fireAngle(w, f.x, f.y);
    if (f.i === 0 || !w.charge) { SP.audio.shot(w); FX.muzzle(w, f.x, f.y, f.a, S.t); }
    if (w.wave) { w.flip = !w.flip; f.sway = w.flip ? 1 : -1; }
    if (w.fern) {   // Fernbeben: am i-t-nächsten Gegner; ohne Ziel ein Stück voraus
      const l = [];
      for (const e of S.enemies) { if (e.dead || e.y < 0) continue; const dx = e.x - f.x, dy = e.y - f.y, d = dx * dx + dy * dy; if (d < Q.fern * Q.fern) l.push([sys.zielRang(e, d), e]); }
      l.sort(function (u, v) { return u[0] - v[0]; });
      const e = l.length ? l[f.i % l.length][1] : null;
      if (e) { S.funken = S.funken || []; f.x = e.x; f.y = e.y; } else { f.x += Math.cos(f.a) * 180; f.y += Math.sin(f.a) * 180; }
    }
    lim(f);
  }
  /* Gelände hält die Front auf: je Richtung die Strecke bis zur Wand */
  function lim(f) {
    if (!G.S.ter.length) return;
    f.lim = [];
    for (let i = 0; i <= TEILE; i++) { const a = f.a + (i / TEILE - 0.5) * f.arc; f.lim.push(sys.terrainRay(f.x, f.y, Math.cos(a), Math.sin(a), f.R) + 6); }
  }
  /* Ringwelle: Treffer sammeln sich je Waffe, höchstens alle takt Sekunden bricht eine aus; skip = der Getroffene selbst */
  function ring(w, x, y, d, skip, strahl) {
    const S = G.S, X = Q.ring;
    w.ringD = Math.min((w.ringD || 0) + d, w.dmg * w.count * 6);
    if (S.t < (w.ringT || 0) || S.fronts.length >= Q.max) return;
    const f = { w: w, dmg: w.ringD * X.dmg, wait: 0, on: true, ring: true, i: 0, n: 1, x: x, y: y, a: 0, arc: TAU, r: 6, R: w.ring, sp: X.speed, hit: skip ? [skip] : [], out: 0, color: w.color, c2: w.c2, c3: w.c3, tg: w.tg, tier: 0, ph: SP.rng() * TAU };
    w.ringT = S.t + (strahl ? X.strahl : X.takt); w.ringD = 0;
    S.fronts.push(f); lim(f);
  }

  /* Mittelrichtung im Augenblick: die Dünung schwappt beim Ausbreiten von einer Seite zur anderen */
  function dir(f) { return f.a + (f.sway ? f.sway * Q.pendel * Math.cos(Math.PI * Math.min(1, f.r / f.R)) : 0); }
  /* Hat die Front den Kreis (x, y, r) in diesem Bild erreicht? r0 = Radius davor. Liefert den Abstand seiner Kante, sonst −1 */
  function reaches(f, a, x, y, r, r0) {
    const dx = x - f.x, dy = y - f.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d - r > f.r || d + r < r0) return -1;
    if (f.arc < 6.2 && d > r) {
      const o = Math.abs(wrap(Math.atan2(dy, dx) - a));
      if (o > f.arc / 2 + Math.asin(Math.min(1, r / d))) return -1;
    }
    if (f.lim) { const i = Math.round((wrap(Math.atan2(dy, dx) - f.a) / f.arc + 0.5) * TEILE); if (d - r > f.lim[Math.max(0, Math.min(TEILE, i))]) return -1; }
    return Math.max(0, d - r);
  }
  function touch(f, a, e, r0) {
    if (e.y < -e.r) return -1;
    const s = slack(e);
    if (!e.hits) return reaches(f, a, e.x, e.y, e.r + s, r0);
    let best = -1;
    for (const h of e.hits) { const d = reaches(f, a, e.x + h[0], e.y + h[1], h[2] + s, r0); if (d >= 0 && (best < 0 || d < best)) best = d; }
    return best;
  }
  function strike(f, e, at) {
    const S = G.S, w = f.w, dx = e.x - f.x, dy = e.y - f.y, l = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / l, uy = dy / l;
    let d = f.dmg * (1 - (1 - Q.rand) * Math.min(1, at / f.R)), crit = false;
    if (SP.rng() < w.crit) { d *= 2; crit = true; }
    if (e.block) { sys.damage(e, d, crit); return; }   // Schild zu: die Welle bricht sich daran
    sys.damage(e, d, crit);
    if (!e.dead) {
      if (w.burn) { e.burn = Math.max(e.burn, w.burn); e.burnT = 3; }
      if (w.blend && !e.boss) e.blind = S.t + w.blend;
      if (w.frost || (w.hold && !f.ring)) sys.strike({ frost: f.ring ? w.frost * 0.5 : w.frost, hold: f.ring ? 0 : w.hold }, e, d);
      if (!e.boss && !e.elite && !e.def.solid && e.R < Q.klein && !S.ter.length) e.kick = Q.push * (f.ring ? 0.6 : 1) * (f.tier ? 1.6 : 1) * uy;
    }
    if (w.explode && !f.ring && f.hit.length <= 4) {   // geerbte Explosion: die ersten Getroffenen reißen ihre Nachbarn mit
      FX.blast(e.x, e.y, w.explode, f);
      for (const o of S.enemies) if (o !== e && !o.dead && o.y > -o.r && sys.near(o, e.x, e.y, w.explode)) sys.damage(o, d * 0.3, false);
    }
    if (f.hit.length <= 6 || crit) FX.hit({ x: e.x - ux * e.r * 0.7, y: e.y - uy * e.r * 0.7, vx: ux * 300, vy: uy * 300, r: 3, form: 'bullet', color: f.color, c2: f.c2, c3: f.c3 }, e, crit, d);
  }
  function updateFronts(dt) {
    const S = G.S;
    for (const e of S.enemies) if (e.kick) {   // Rückstoß läuft weich aus, nie aus dem Bild
      const q = e.kick * Math.min(1, 9 * dt);
      e.kick = Math.abs(e.kick) < 0.5 ? 0 : e.kick - q;
      if (e.y + q > 12) e.y += q;
    }
    if (!S.fronts.length) return;
    for (const f of S.fronts) {
      if (!f.on) { f.wait -= dt; if (f.wait > 0) continue; if (S.p.dead) { f.dead = true; continue; } burst(f); }
      const w = f.w, end = f.r >= f.R, r0 = f.r;
      if (end) f.out += dt; else f.r = Math.min(f.R, f.r + f.sp * (1.3 - 0.6 * f.r / f.R) * dt);   // bricht schnell aus, läuft langsam aus
      const a = dir(f);
      if (!end) {
        const vor = f.hit.length;
        for (const e of S.enemies) {
          if (e.dead || f.hit.indexOf(e) >= 0) continue;
          const at = touch(f, a, e, r0);
          if (at < 0) continue;
          f.hit.push(e); f.last = e; f.lastD = f.dmg; strike(f, e, at);
        }
        if (f.hit.length > vor && !f.ring) SP.audio.play('hit');
      } else if (w.burn && !f.ring && f.out < Q.glut) {
        for (const e of S.enemies) if (!e.dead && f.hit.indexOf(e) < 0 && touch(f, a, e, 0) >= 0) { e.burn = Math.max(e.burn, w.burn); e.burnT = 3; }
      }
      if (f.r >= f.R && !f.sprung) {   // Elektro: vom äußersten Getroffenen springt der Funke weiter
        f.sprung = true;
        if (w.chain && !f.ring && f.last) sys.jump(f.last, f.dmg, w.chain, f.color, f.hit);
      }
      if (f.out > (w.burn && !f.ring ? Q.glut : FADE)) f.dead = true;
    }
    S.fronts = S.fronts.filter(sys.alive);
  }
  /* Geblendet (Blendwelle): der Gegner feuert nicht und lädt nicht auf */
  function blind(e) { return e.blind > G.S.t; }
  Object.assign(sys, { waves: waves, ringWave: ring, updateFronts: updateFronts, frontDir: dir, blind: blind, FRONT_FADE: FADE });
})();
