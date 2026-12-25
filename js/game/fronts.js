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
  const mouth = function (w) { const p = w.traeger || G.S.p;   // traeger: fliegendes Echo (echo.js)
    return [p.x + w.mx * K.ship, p.y + w.my * K.ship]; };

  /* Eine Salve der Waffe w: ihre Wellen brechen nacheinander aus, jede dort, wo die Mündung dann ist. */
  function waves(w) {
    if (G.S.ber) sys.mSchuss(w, 1);
    const S = G.S, n = w.shown, q = mouth(w), a = sys.fireAngle(w, q[0], q[1]);
    if (w.charge) { w.flashT = 0.22; w.flashA = a; S.shake = Math.max(S.shake, 5); }
    for (let i = 0; i < n; i++) {
      const load = Math.floor((i + 1) * w.count / n + 0.5) - Math.floor(i * w.count / n + 0.5);
      put(w, w.dmg * load, !w.roll && (w.reihe || (w.fern && w.charge)) ? i * 0.05 : i * Q.folge, i, load);
      for (let j = 0; j < w.after; j++) put(w, w.dmg * load * w.afterDmg, 0.3 * (j + 1) + i * Q.folge, i, 1);   // höchste Ausbaustufe: Nachbeben
    }
  }
  function put(w, dmg, wait, i, load) {
    if (G.S.fronts.length >= Q.max) return;
    G.S.fronts.push({ w: w, dmg: dmg, wait: wait, i: i, n: load, r: 0, R: w.reach * (w.roll ? 1 - w.roll * (1 - (i + 1) / w.shown) : 1), sp: w.speed, arc: w.arc, hit: [], out: 0, color: w.color, c2: w.c2, c3: w.c3, tg: w.tg, tier: w.charge ? w.tier : 0, ph: SP.rng() * TAU });
  }
  function burst(f) {
    const S = G.S, w = f.w, q = mouth(w);
    f.wait = 0; f.on = true; f.x = q[0]; f.y = q[1]; f.a = sys.fireAngle(w, f.x, f.y);
    if (f.i === 0 || !w.charge) { SP.audio.shot(w); FX.muzzle(w, f.x, f.y, f.a, S.t); }
    if (w.reihe && w.shown > 1) f.x = Math.max(6, Math.min(W - 6, f.x + (f.i - (w.shown - 1) / 2) * w.reihe));   // nebeneinander statt hintereinander
    if (w.wave) { w.flip = !w.flip; f.sway = w.flip ? 1 : -1; }
    if (w.fern) {   // Fernbeben: am i-t-nächsten Gegner; ohne Ziel ein Stück voraus
      const l = [];
      for (const e of S.enemies) { if (e.dead || e.tarn || e.y < 0) continue; const dx = e.x - f.x, dy = e.y - f.y, d = dx * dx + dy * dy; if (d < Q.fern * Q.fern) l.push([sys.zielRang(e, d), e]); }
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
  /* Rückstoß (Werte: SP.STOSS.stoss). e.kick = { x, y: Weg, der noch zu fliegen ist; d: Schaden, wenn er unterwegs aufprallt }; e.kickN = Müdigkeit:
     Wer gerade geschleudert wurde, fliegt beim nächsten Mal weniger weit, sonst käme gegen schnelle Wellen niemand mehr herunter.
     Bosse bleiben stehen und zucken nur im Bild (e.ruck). */
  const X = Q.stoss;
  function stoss(e, ux, uy, px, d) {
    const S = G.S, D = e.def;
    if (!px || D.solid || D.rand) return;
    if (e.boss) { if (!e.ruck || S.t - e.ruck.t > 0.3) e.ruck = { x: ux, y: uy, t: S.t }; return; }
    if (e.hold > S.t) return;   // sein Strahl ist eingerastet und darf nicht mitwandern
    const gross = D.r > X.mitte || D.guard, k = (gross ? X.gross : e.elite || D.r > X.klein ? X.mittel : 1) / (1 + X.muede * (e.kickN || 0));
    e.kickN = (e.kickN || 0) + 1;
    e.kick = { x: ux * px * k, y: uy * px * k * (uy > 0 ? 0.5 : 1), d: gross ? 0 : d * X.prall };   // nach unten, also aufs Schiff zu, nur halb so weit
  }
  function gleiten(e, dt) {
    const S = G.S, q = e.kick, k = Math.min(1, X.rate * dt), ox = e.x, oy = e.y, seite = e.r + 2;
    let x = ox + q.x * k, y = oy + q.y * k;
    q.x -= q.x * k; q.y -= q.y * k;
    if (q.x + x - ox > 0) x = Math.min(x, Math.max(ox, W - seite)); else x = Math.max(x, Math.min(ox, seite));
    if (y < oy) y = Math.max(y, Math.min(oy, 14));
    if (S.ter.length && sys.terrainHit(x, y, e.r * 0.7) && !sys.terrainHit(ox, oy, e.r * 0.7)) {   // die Wand hält ihn auf
      x = ox; y = oy; q.x = q.y = 0;
      if (q.d) { FX.pop(e.x, e.y, e.def.color); sys.damage(e, q.d, false); q.d = 0; }
    }
    /* Bahnen, die von einem festen Punkt aus rechnen, wandern mit: der Gegner fliegt dort weiter, wo er gelandet ist */
    if (e.x0 !== undefined) e.x0 = Math.max(14, Math.min(W - 14, e.x0 + x - ox));
    if (e.cy !== undefined) e.cy += y - oy;
    e.x = x; e.y = y;
    const rest = Math.abs(q.x) + Math.abs(q.y);
    if (q.d && rest > 14) for (const o of S.enemies) {   // Zusammenstoß: beide nehmen Schaden, der andere bekommt den Rest des Schwungs
      if (o === e || o.dead || e.dead || o.boss || o.def.solid || o.def.rand) continue;
      const dx = o.x - x, dy = o.y - y, r = (o.r + e.r) * 0.8;
      if (dx * dx + dy * dy > r * r || dx * q.x + dy * q.y <= 0) continue;
      const d = q.d; q.d = 0; FX.pop((o.x + x) / 2, (o.y + y) / 2, '#ffffff');
      if (!o.kick && o.def.r <= X.klein) o.kick = { x: q.x * 0.6, y: q.y * 0.6, d: 0 };
      q.x *= 0.4; q.y *= 0.4; sys.damage(o, d, false); if (!e.dead) sys.damage(e, d, false);
      break;
    }
    if (rest < 0.5) e.kick = null;
  }
  function strike(f, e, at) {
    const S = G.S, w = f.w, dx = e.x - f.x, dy = e.y - f.y, l = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / l, uy = dy / l;
    let d = f.dmg * (1 - (1 - Q.rand) * Math.min(1, at / f.R)) / (1 + (f.ring ? 0 : w.zehrt || 0) * (f.hit.length - 1 + (f.satt || 0))), crit = false;   // jeder Getroffene zehrt an der Front
    if (SP.rng() < w.crit) { d *= 2; crit = true; }
    if (e.block) { sys.damage(e, d, crit); return; }   // Schild zu: die Welle bricht sich daran
    sys.damage(e, d, crit);
    if (!e.dead) {
      if (w.burn) { e.burn = Math.max(e.burn, w.burn); e.burnT = 3; }
      if (w.blend && !e.boss) e.blind = S.t + w.blend;
      if (w.frost || (w.hold && !f.ring)) sys.strike({ frost: f.ring ? w.frost * 0.5 : w.frost, hold: f.ring ? 0 : w.hold, w: w }, e, d);
      if (f.echo === undefined) stoss(e, l < 6 ? 0 : ux, l < 6 ? -1 : uy, w.stoss, d);   // ein Echo (gummi.js) triebe die Gegner aufs Schiff zu
    }
    if (!f.ring) sys.stoffTreffer(w, e, e.x - ux * e.r * 0.5, e.y - uy * e.r * 0.5, ux, uy);
    if (w.explode && !f.ring && f.hit.length <= 4) {   // geerbte Explosion: die ersten Getroffenen reißen ihre Nachbarn mit
      FX.blast(e.x, e.y, w.explode, f);
      for (const o of S.enemies) if (o !== e && !o.dead && o.y > -o.r && sys.near(o, e.x, e.y, w.explode)) { sys.damage(o, d * 0.3, false); if (o.dead) sys.nachknall(w, o, d * 0.3, 1); }
      if (e.dead) sys.nachknall(w, e, d * 0.3, 1);
    }
    if (f.hit.length <= 6 || crit) FX.hit({ x: e.x - ux * e.r * 0.7, y: e.y - uy * e.r * 0.7, vx: ux * 300, vy: uy * 300, r: 3, form: 'bullet', color: f.color, c2: f.c2, c3: f.c3 }, e, crit, d);
  }
  function updateFronts(dt) {
    const S = G.S;
    for (const e of S.enemies) {
      if (e.kickN > 0) e.kickN = Math.max(0, e.kickN - X.erholt * e.kickN * dt - 0.05 * dt);
      if (e.kick && !e.dead) gleiten(e, dt);
    }
    if (!S.fronts.length) return;
    let neu = null;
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
          if (at < 0 || (e.fels && at > SP.MECH.wand.weit)) continue;   // Riss der Felswand: auch eine Welle wirkt nur aus der Nähe
          if (S.ber && !f.hit.length && !f.ring && !f.i) sys.mSchuss(w, 0, 1);
          f.hit.push(e); f.last = e; f.lastD = f.dmg; sys.woher = w; strike(f, e, at); sys.woher = null;
        }
        if (f.hit.length > vor && !f.ring) SP.audio.play('hit');
        if (f.tier) { loeschen(f, a, r0); sys.wandRiss(f); }
      } else if (w.burn && !f.ring && f.out < Q.glut) {
        for (const e of S.enemies) if (!e.dead && f.hit.indexOf(e) < 0 && touch(f, a, e, 0) >= 0) { e.burn = Math.max(e.burn, w.burn); e.burnT = 3; }
      }
      if (f.r >= f.R && !f.sprung) {   // Elektro: vom äußersten Getroffenen springt der Funke weiter
        f.sprung = true;
        if (w.chain && !f.ring && f.last) sys.jump(f.last, f.dmg, w.chain, f.color, f.hit);
        if (w.prall) { const q = sys.frontEcho(f); if (q) { lim(q); (neu || (neu = [])).push(q); } }   // Gummigeschoss: die Front kehrt um
      }
      if (f.out > (w.burn && !f.ring ? Q.glut : FADE)) f.dead = true;
    }
    S.fronts = S.fronts.filter(sys.alive);
    if (neu) S.fronts = S.fronts.concat(neu).slice(0, Q.max);
  }
  /* Schockwelle (Superwaffe): ihre Front löscht kleine Gegnergeschosse aus; für die der Geschosswand gilt sys.wandRiss (mech-wand.js) */
  function loeschen(f, a, r0) {
    const S = G.S; let n = 0;
    S.eb = S.eb.filter(function (b) {
      if (b.wand || b.r > X.schuss * K.foeShot || reaches(f, a, b.x, b.y, b.r, r0) < 0) return true;
      if (n++ < 10) FX.pop(b.x, b.y, b.color);
      return false;
    });
  }
  /* Geblendet (Blendwelle): der Gegner feuert nicht und lädt nicht auf */
  function blind(e) { return e.blind > G.S.t; }
  Object.assign(sys, { waves: waves, stoss: stoss, ringWave: ring, updateFronts: updateFronts, frontDir: dir, blind: blind, FRONT_FADE: FADE });
})();
