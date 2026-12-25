/* Trefferwirkungen am Spielerschiff: Stoß (aus der Bahn werfen), Betäubung (Steuerung und Waffen aus), Festhalten (Schiff
   steht, schießt aber weiter). Werte und Regeln: SP.IMPACT in js/data/balance.js.
   Bosse schleudern das Schiff (bodyHit); alles andere stößt gestuft: leichter Ruck, schwerer Stoß.
   Schnittstelle: Geschosse, Strahlen und Gegner tragen hit: { push, stun, root } (push = Stärke, 1 = kräftig = SP.IMPACT.push
   Einheiten Weg; stun, root in Sekunden); sys.hurt(schaden, quelle) ruft hier impact auf. Nach dem Ende einer Wirkung greift immune Sekunden lang keine weitere.
   Dazu wirkt jeder Angriff nach seiner Schwere (SP.IMPACT.treffer), auch wenn ihn der Schild ganz schluckt, und legt manchmal eine Waffe lahm (SP.IMPACT.ausfall).
   Zufall (SP.rng) nur für den Waffenausfall, abhängig allein vom Zustand des Flugs; keine Rückwirkung der Anzeige auf die Simulation: Zeitraffer bleiben wiederholbar. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, I = SP.IMPACT, TAU = Math.PI * 2;
  const COL = { stun: '#9fe8ff', root: '#d8f0ff', aus: '#ffd23d' };

  /* Reduzierte Effekte: „Leuchten" aus oder im System „Bewegung reduzieren" – dann kein Flackern, keine Drehung.
     Wackeln und Vibration haben eigene Schalter (SP.save.shake, SP.save.vibe). */
  const calm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return SP.save.bloom === false || !!(calm && calm.matches); }
  function shakeK() { return SP.save.shake === false ? 0 : calm && calm.matches ? 0.35 : 1; }
  function buzz(ms) { if (SP.save.vibe !== false && !sys.auto() && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* nicht unterstützt */ } } }
  /* Was man von einem Treffer sieht, hört und spürt: k 0 = leicht, 1 = schwer, 2 = geschleudert; (dx, dy) = Stoßrichtung als
     Einheitsvektor, (x, y) = Berührungsstelle. Nur Anzeige (render.js liest S.kick und S.edge). */
  const FEEL = [{ kick: 3, edge: 0.45, buzz: 20 }, { kick: 7, edge: 0.75, buzz: 45, stop: 0.06 }, { kick: 13, edge: 1, buzz: [70, 30, 45], stop: 0.08 }];
  function feel(k, x, y, dx, dy) {
    const S = G.S, q = FEEL[k];
    S.kick = { x: dx, y: dy, a: q.kick, t: S.t }; S.edge = { x: -dx, y: -dy, a: q.edge, t: S.t };
    buzz(q.buzz);
    if (!k) return;
    FX.stop(q.stop); FX.impact(x, y, dx, dy, k);   // kein eigener Ton: Es klingt schon der Treffer selbst (hurt, rammen.js)
  }

  /* Trefferrichtung aus der Quelle: Gegner = von ihm weg, Strahl = quer zu ihm, Geschoss = Flugrichtung. */
  function dirOf(src, p) {
    if (src.def) return [p.x - src.x, p.y - src.y];
    if (src.style) { const ux = Math.cos(src.a), uy = Math.sin(src.a), s = (p.x - src.x) * uy - (p.y - src.y) * ux < 0 ? -1 : 1; return [uy * s, -ux * s]; }
    return [src.vx, src.vy];
  }
  /* Stoß beim Rammen eines normalen Gegners: wächst mit seinem Radius, mindestens sein eigener Wert (def.hit). */
  function ramHit(e) {
    const Q = I.ramHit, h = e.def.hit || {}, k = Math.max(0, Math.min(1, (e.r / (SP.SIZE.foe || 1) - Q.r0) / (Q.r1 - Q.r0)));
    return { push: Math.max(h.push || 0, Q.min + (Q.max - Q.min) * k), stun: h.stun, root: h.root };
  }
  /* Einzige Stelle, die Steuerung und Waffen sperrt: p.stunT = Restzeit bis „wieder frei“. Mehrere Ursachen zugleich (Treffer, Zusammenstoß,
     Energieausfall …) verlängern sich nicht: Es gilt die längste Restzeit, nie die Summe, und eine kürzere hebt eine längere nie auf. Liefert die Restzeit.
     waffen = so lange schweigen Waffen und Fähigkeit, auch wenn das Schiff schon wieder lenkt (p.ramT, nach einem Zusammenstoß). */
  function sperren(sek, waffen) { const p = G.S.p; if (sek > p.stunT) { p.stunT = sek; p.effMax = sek; } if (waffen > p.ramT) p.ramT = waffen; return p.stunT; }
  /* Schweigen gerade alle Waffen und die Fähigkeit? */
  function stumm() { const p = G.S.p; return p.stunT > 0 || p.flingT > 0 || p.ramT > 0; }
  /* Schleudern und Abprall: sek ohne Steuerung (p.flingT), Festhalten endet. Läuft noch eine längere Betäubung, gilt sie weiter. */
  function werfen(sek) { const p = G.S.p; p.rootT = 0; if (p.stunT <= sek) p.stunT = 0; p.flingT = p.flingMax = sek; p.effT = Math.max(p.effT, Math.max(sek, p.stunT) + I.immune); p.vx = p.vy = 0; }
  /* Stößt das Schiff den Weg way in Richtung (ux, uy); tau = Abklingzeit. */
  function shove(ux, uy, way, tau) { const p = G.S.p; p.kvx = ux * way / tau; p.kvy = uy * way / tau; p.kt = tau; p.fling = false; }

  /* ---------- Schwere eines Treffers ---------- */
  const zwischen = function (l, k) { return l[0] + (l[1] - l[0]) * k; }, mild = function () { const m = I.treffer.mild; return m[Math.max(0, Math.min(m.length, G.S.stufe) - 1)]; };
  /* Nur Angriffe zählen; Wände, Glut und anderes Umfeld bringen ihre Wirkung selbst mit (hit) oder haben keine. */
  function angriff(src) { return !!(src.def || src.style || src.vx !== undefined || src.arc !== undefined); }
  /* Weg und Betäubung nach der Schwere s (Anteil an Hülle + Schild), dazu k = 0 … 1 */
  function wucht(src, s) {
    const Q = I.treffer; if (!(s >= Q.ab) || !angriff(src)) return null;
    const k = Math.min(1, (s - Q.ab) / (Q.voll - Q.ab)), m = mild(), stun = s < Q.stunAb ? 0 : zwischen(Q.stun, k) * m;
    return { k: k, push: zwischen(Q.push, k) * m, stun: stun < 0.1 ? 0 : stun };   // kürzer merkt es niemand: in Stufe 1 also keine Betäubung
  }
  /* Richtung eines Stoßes, die nicht an oder unter ein Hindernis führt; null, wenn es keine gibt. Ohne Hindernisse bleibt sie, wie sie ist. */
  function frei(ux, uy, way, tau) {
    const S = G.S, p = S.p; if (!S.ter.length) return [ux, uy];
    for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {
      const x = ux * Math.cos(off) - uy * Math.sin(off), y = ux * Math.sin(off) + uy * Math.cos(off), o = { x: p.x, y: p.y, kvx: x * way / tau, kvy: y * way / tau }; let n = 0;
      for (let i = 0; i < 20 && !n; i++) { const a = o.x, b = o.y; fly(o, 1 / 40, tau, 0); if (sys.terrainHit(o.x, o.y, 18) || (o.x === a && o.y === b && i < 3)) n = 1; }
      if (!n && !sys.terrainHit(o.x, o.y - 30, 18) && !sys.terrainHit(o.x, o.y - 60, 18)) return [x, y];   // das Gelände zieht nach unten: auch dort Platz lassen
    }
    return null;
  }
  /* Waffenausfall: genau eine Waffe schweigt (p.ausW = Platz, p.ausT = Restzeit). Mindestens eine andere muss dabei weiter von selbst feuern. */
  function ausfall(s, k) {
    const S = G.S, p = S.p, Q = I.ausfall, l = []; if (s < Q.ab || p.ausRuhe > 0) return;
    const feuert = function (w) { return w.on && !w.charge && w.form !== 'aura'; };
    S.weapons.forEach(function (w, i) { if ((w.charge || feuert(w)) && S.weapons.some(function (x) { return x !== w && feuert(x); })) l.push(i); });
    if (!l.length || SP.rng() >= zwischen(Q.chance, k) * mild()) return;
    p.ausW = l[Math.floor(SP.rng() * l.length)]; p.ausT = Q.dauer; p.ausRuhe = Q.dauer + Q.ruhe; S.beams.length = 0;
    FX.text(p.x, p.y + 44, 'WEAPON DOWN', COL.aus, true); SP.audio.play('waffeAus', { delay: 0.12 }); if (S.ber) sys.mWirkung(0, Q.dauer);
  }
  function ausgefallen(w) { const S = G.S, p = S.p; return p.ausT > 0 && S.weapons[p.ausW] === w || sys.wirkt('jam'); }

  /* Wendet die Wirkung der Quelle src auf das Schiff an; dx, dy = Trefferrichtung (freiwillig), schwere = Anteil des Schadens an Hülle + Schild. Liefert true, wenn sie griff.
     Jeder andere Treffer mit Richtung gibt nur einen kurzen Ruck ohne Steuerverlust, höchstens alle joltGap Sekunden. */
  function impact(src, dx, dy, schwere) {
    const S = G.S, p = S.p;
    if (!src || p.dead || S.over) return false;
    if (dx === undefined) { const q = dirOf(src, p); dx = q[0]; dy = q[1]; }
    const l = Math.sqrt(dx * dx + dy * dy), hit = src.def ? ramHit(src) : src.hit || {};
    if (hit.wk && sys.wirken(hit.wk, l > 0 ? dx / l : 0, l > 0 ? dy / l : 1)) {   // Angriff mit eigener Wirkung (wirkung.js); in ihrer Schutzzeit trifft er wie jeder andere
      const ux = l > 0 ? dx / l : 0, uy = l > 0 ? dy / l : 0; if (hit.push && p.wk !== 'hook') shove(ux, uy, Math.min(I.pushMax, hit.push * I.push) / Math.sqrt(S.st.agility), I.tau);
      feel(1, p.x - ux * 10, p.y - uy * 10, ux, uy); return true;
    }
    const Z = wucht(src, schwere), root = Math.min(I.rootMax, hit.root || 0); let ux = l > 0 ? dx / l : 0, uy = l > 0 ? dy / l : 0;
    let stun = Math.min(I.stunMax, Math.max(hit.stun || 0, Z ? Z.stun : 0)), push = l > 0 ? Math.min(I.pushMax, Math.max((hit.push || 0) * I.push, Z ? Z.push : 0)) : 0;
    const x = src.def ? src.x + ux * src.r : p.x - ux * 10, y = src.def ? src.y + uy * src.r : p.y - uy * 10;
    if (p.effT > 0 || !(stun || root || push)) {
      if (!(l > 0) || p.joltT > 0 || p.kvx || p.kvy) return false;
      p.joltT = I.joltGap; shove(ux, uy, I.jolt, 0.05); feel(0, x, y, ux, uy);
      return false;
    }
    const rx = ux, ry = uy;
    if (Z && push) { const f = frei(ux, uy, push / Math.sqrt(S.st.agility), I.tau); if (f) { ux = f[0]; uy = f[1]; } else { push = Math.min(push, I.jolt); stun = Math.min(stun, hit.stun || 0); } }   // kein Platz: nur ein Ruck, die Steuerung bleibt
    sperren(stun); p.rootT = Math.max(p.rootT, root); p.effMax = Math.max(p.stunT, p.rootT);
    p.effT = p.effMax + I.immune;
    if (push) {   // Anfangstempo so, dass der Weg push ergibt; ein wendiges Schiff fängt sich schneller
      shove(ux, uy, push / Math.sqrt(S.st.agility), I.tau);
      if (push >= I.push * 0.6) p.softT = p.softMax = I.soft;
    }
    if (stun) { p.inv = Math.max(p.inv, stun + I.treffer.schutz); if (S.ber) sys.mWirkung(stun, 0); }   // kein Folgetreffer, bevor man wieder lenkt
    if (stun || root) {
      p.flash = 0.35;
      FX.text(p.x, p.y - 34, stun ? 'STUNNED' : 'HELD', stun ? COL.stun : COL.root, true);
      FX.ring(p.x, p.y, 40, stun ? COL.stun : COL.root, 0.3);
      if (!stun) SP.audio.play('split');
    }
    feel(stun || root || push >= I.push * 0.6 ? 1 : 0, x, y, rx, ry);
    if (stun) buzz([40, 40, 40]);
    if (Z) ausfall(schwere, Z.k);
    return true;
  }

  /* ---------- Zusammenstoß mit Bosskörpern (Werte: SP.IMPACT.fling) ----------
     Niemand fliegt durch einen Boss: Das berührte Teil schleudert das Schiff von sich weg, um so weiter, je schneller und
     schwerer es ist. Schaden und Schutz danach: rammen.js; Bossteile schieben das Schiff in dieser Zeit nur beiseite. */
  /* Ein Schritt des Flugs, auch zur Vorausschau: o = { x, y, kvx, kvy }. Am Rand und an Gelände prallt es ab. */
  function fly(o, dt, tau, back) {
    const S = G.S, f = Math.exp(-dt / tau), way = tau * (1 - f), B = V.H - V.bot; let x = o.x + o.kvx * way, y = o.y + o.kvy * way, n = 0;   // genau abgeklungener Weg, unabhängig von der Bildrate
    o.kvx *= f; o.kvy *= f;
    if (x < 14 || x > W - 14) { if (back) x = x < 14 ? 28 - x : 2 * (W - 14) - x; o.kvx *= -back; n++; }
    if (y < 50 || y > B) { if (back) y = y < 50 ? 100 - y : 2 * B - y; o.kvy *= -back; n++; }
    x = Math.max(14, Math.min(W - 14, x)); y = Math.max(50, Math.min(B, y));
    if (S.ter.length && sys.terrainHit(x, y, 14)) {   // nie in oder durch eine Wand
      const sx = sys.terrainHit(x, o.y, 14), sy = sys.terrainHit(o.x, y, 14);
      if (sx || !sy) o.kvx *= -back;
      if (sy || !sx) o.kvy *= -back;
      return n + 1;
    }
    o.x = x; o.y = y;
    return n;
  }
  /* Richtung des Schleuderns: möglichst (dx, dy), aber so gedreht, dass Platz ist – nicht zurück in den Boss, nicht gegen Wände. */
  function aimFling(e, dx, dy, way) {
    const p = G.S.p, F = I.fling, a0 = Math.atan2(dy, dx); let best = a0, bc = 1e9;
    for (let i = 0; i < 15; i++) {
      const off = (i % 2 ? 1 : -1) * (i + 1 >> 1) * 0.2, a = a0 + off, o = { x: p.x, y: p.y, kvx: Math.cos(a) * way / F.tau, kvy: Math.sin(a) * way / F.tau };
      let cost = Math.abs(off) * 45, len = 0;
      for (let k = 0; k < 36; k++) {
        const x = o.x, y = o.y; cost += 14 * fly(o, 1 / 40, F.tau, F.back); len += Math.sqrt((o.x - x) * (o.x - x) + (o.y - y) * (o.y - y));
        if (k > 5 && sys.near(e, o.x, o.y, 16)) cost += k > 30 ? 40 : 8;
      }
      const net = Math.sqrt((o.x - p.x) * (o.x - p.x) + (o.y - p.y) * (o.y - p.y));
      cost += 4 * Math.max(0, W * F.min - len) + 0.7 * Math.max(0, W * F.min - net);
      if (cost < bc) { bc = cost; best = a; }
    }
    return best;
  }
  /* Je Schritt und Boss: Tempo der Teile aus ihrem Weg, dann Berührung mit dem Schiff. */
  function bodyHit(e, dt) {
    const S = G.S, p = S.p, H = e.all || e.hits, F = I.fling;   // e.all: samt Gliedern, die nur das Schiff berühren (hits.js)
    if (!H || !(dt > 0)) return;
    if (!p.dead && !S.over && p.skill !== 'phase' && !(p.flingT > 0)) sys.rammWeg(e);   // nicht zwischen zwei Bildern hindurch
    const old = e.partAt, same = old && old.length === H.length * 2, at = same ? old : (e.partAt = new Array(H.length * 2)), r = 9 * SP.SIZE.ship;
    let deep = 0, cx = 0, cy = 0, vx = 0, vy = 0;
    for (let i = 0; i < H.length; i++) {
      const h = H[i], x = e.x + h[0], y = e.y + h[1], d = h[2] + r - Math.sqrt((p.x - x) * (p.x - x) + (p.y - y) * (p.y - y));
      if (d > deep) { deep = d; cx = x; cy = y; vx = same ? (x - at[2 * i]) / dt : 0; vy = same ? (y - at[2 * i + 1]) / dt : 0; }
      at[2 * i] = x; at[2 * i + 1] = y;
    }
    if (!(deep > 0) || p.dead || S.over || p.skill === 'phase') return;
    let nx = p.x - cx, ny = p.y - cy; const l = Math.sqrt(nx * nx + ny * ny);
    if (l > 1) { nx /= l; ny /= l; } else { nx = 0; ny = 1; }
    if (sys.rammSchutz(p)) { sys.rammHalten(e, dt); return; }
    if (!sys.rammSchaden(e, 'boss')) return;
    const sp = Math.sqrt(vx * vx + vy * vy), k = Math.min(1, sp / F.speed), mass = F.mass[e.type] || 1;
    let dx = nx, dy = ny;
    if (sp > 1) { dx += vx / sp * k * F.along; dy += vy / sp * k * F.along; }
    const s = dx * nx + dy * ny; if (s < 0.3) { dx += nx * (0.3 - s); dy += ny * (0.3 - s); }   // immer vom Teil weg
    const way = W * Math.min(F.max, (F.min + (F.max - F.min) * k) * mass), a = aimFling(e, dx, dy, way);
    dx = Math.cos(a); dy = Math.sin(a);
    shove(dx, dy, way, F.tau); p.fling = true;
    werfen(F.hold[0] + (F.hold[1] - F.hold[0]) * k);
    p.softT = p.softMax = F.soft; p.spinTo = (dx < 0 ? -1 : 1) * TAU; p.flash = 0.3;
    feel(2, cx + nx * (l + deep - r), cy + ny * (l + deep - r), dx, dy);
  }

  /* Ein Schritt: Zeiten laufen ab, der Stoß verschiebt Schiff und Zielpunkt gemeinsam (kein Zurückfedern). Ein Stoß endet am
     Rand und an Gelände, ein geschleudertes Schiff prallt ab. Liefert true, solange das Schiff keine Steuerung annimmt. */
  function impactStep(dt) {
    const p = G.S.p, held = p.stunT > 0 || p.rootT > 0 || p.flingT > 0, echt = dt / sys.zeitK;   // in der Zeitlupe laufen Sperren in echter Zeit ab, sonst würden sie zäh
    for (const k of TIMES) if (p[k] > 0) p[k] -= dt;
    for (const k of SPERREN) if (p[k] > 0) p[k] -= echt;
    sys.wirkSchritt(echt, dt);
    if (!held && p.softT > 0) p.softT -= dt;
    p.rot = p.flingT > 0 && !reduced() ? p.spinTo * (1 - (p.flingT / p.flingMax) * (p.flingT / p.flingMax)) : 0;   // eine Drehung, läuft weich aus
    if (p.kvx || p.kvy) {
      const x = p.x, y = p.y, o = { x: x, y: y, kvx: p.kvx, kvy: p.kvy }, n = fly(o, dt, p.kt, p.fling ? I.fling.back : 0);
      p.x = o.x; p.y = o.y; p.kvx = o.kvx; p.kvy = o.kvy;
      p.tx = Math.max(14, Math.min(W - 14, p.tx + p.x - x)); p.ty = Math.max(50, Math.min(V.H - V.bot, p.ty + p.y - y));
      if (n && p.fling) FX.impact(p.x, p.y, Math.sign(p.kvx), Math.sign(p.kvy), 0);
      if (p.kvx * p.kvx + p.kvy * p.kvy < 100) p.kvx = p.kvy = 0;
    }
    return held;
  }
  const TIMES = ['effT', 'flingT', 'touchT', 'joltT', 'ausRuhe'], SPERREN = ['stunT', 'rootT', 'ausT', 'ramT'];
  /* Anteil der Wendigkeit, mit dem das Schiff nach einem schweren Stoß der Steuerung folgt: wächst bis 1 */
  function grip() { const p = G.S.p; return p.softT > 0 ? 1 - 0.8 * p.softT / p.softMax : 1; }

  /* Ausgefallene Waffe: an ihrer Mündung ein gelbes Kreuz auf dunklem Grund, der Ring darum läuft mit der Restzeit ab; Funken nur bei vollen Effekten. */
  function drawAusfall(c, t) {
    const p = G.S.p, w = G.S.weapons[p.ausW]; if (!w) return;
    const x = p.x + (w.mx || 0) * SP.SIZE.ship, y = p.y + (w.my || 0) * SP.SIZE.ship, r = 10;
    c.globalAlpha = 0.9; c.fillStyle = '#0b0d16'; c.beginPath(); c.arc(x, y, r + 2, 0, TAU); c.fill();
    c.globalAlpha = 1; c.strokeStyle = COL.aus; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 4.2, y - 4.2); c.lineTo(x + 4.2, y + 4.2); c.moveTo(x + 4.2, y - 4.2); c.lineTo(x - 4.2, y + 4.2); c.stroke();
    c.lineWidth = 2.6; c.beginPath(); c.arc(x, y, r, -TAU / 4, -TAU / 4 + TAU * Math.min(1, p.ausT / I.ausfall.dauer)); c.stroke();
    if (reduced()) return;
    c.lineWidth = 1.2; c.globalAlpha = 0.8; c.beginPath();
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + Math.floor(t * 12) * 1.7; c.moveTo(x + Math.cos(a) * (r + 1), y + Math.sin(a) * (r + 1)); c.lineTo(x + Math.cos(a + 0.35) * (r + 5), y + Math.sin(a + 0.35) * (r + 5)); c.lineTo(x + Math.cos(a) * (r + 9), y + Math.sin(a) * (r + 9)); }
    c.stroke(); c.globalAlpha = 1;
  }
  /* Zeichen am Schiff: Betäubung = umlaufende Blitze, Festhalten = Klammern; der Bogen darum zeigt die Restzeit. */
  function drawImpact(c, t) {
    const p = G.S.p, stun = p.stunT > 0, left = stun ? p.stunT : p.rootT;
    if (p.ausT > 0 && !p.dead) drawAusfall(c, t);
    sys.drawWirkung(c, t);
    if (!(left > 0) || p.aus > 0) return;   // ohne Strom zeigt das Schiff den Ausfall (render.js, hud.js)
    const q = reduced() ? 0 : t;
    c.strokeStyle = stun ? COL.stun : COL.root; c.lineWidth = 2; c.globalAlpha = 0.95; c.beginPath();
    if (stun) for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4 + q * 9;
      for (let k = 0; k < 4; k++) { const r = k % 2 ? 24 : 16, b = a + k * 0.28; if (k) c.lineTo(p.x + Math.cos(b) * r, p.y + Math.sin(b) * r); else c.moveTo(p.x + Math.cos(b) * r, p.y + Math.sin(b) * r); }
    } else for (let i = 0; i < 4; i++) {
      const sx = i % 2 ? 1 : -1, sy = i > 1 ? 1 : -1;
      c.moveTo(p.x + sx * 20, p.y + sy * 9); c.lineTo(p.x + sx * 20, p.y + sy * 20); c.lineTo(p.x + sx * 9, p.y + sy * 20);
    }
    c.stroke();
    c.lineWidth = 1.5; c.globalAlpha = 0.6; c.beginPath(); c.arc(p.x, p.y, 32, -TAU / 4, -TAU / 4 + TAU * Math.min(1, left / p.effMax)); c.stroke();
    c.globalAlpha = 1;
  }

  Object.assign(sys, { impact: impact, impactStep: impactStep, drawImpact: drawImpact, stossFlug: fly, stossGefuehl: feel, stossen: shove, stossFrei: frei, buzz: buzz, bodyHit: bodyHit, sperren: sperren, stumm: stumm, werfen: werfen, grip: grip, ausgefallen: ausgefallen, shakeK: shakeK, calm: reduced });
})();
