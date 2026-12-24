/* Kernschmelze: das Kraftwerk als eine Geländeart (terrain: [{ kind: 'anlage' }], Daten SP.KERNWERK.anlage und SP.KERN in js/data/kern.js).
   Wände, Inseln und alle Geschütze hängen an der Strecke S.kern.s; nichts darin fliegt von selbst. S.kern = {
     s: Strecke am oberen Rand, hitze 0..1, wellen, alarm (Sekunden bis zur Hitzewelle, sonst 0), gang 'heiss' | 'kalt' | '', strahlen, truemmer,
     verloren: Reaktor nicht mehr zu retten (letzte Phase des Bosses), flucht: Strecke seit dem Ende des Bosses oder -1 }
   Hitze entsteht aus jedem eigenen Schuss (kernHeizt, gerufen aus updatePlayer und fireCharge), gezählt nach möglichem Schaden je Zeit statt nach
   Geschossen. Ist der Kern erreicht, gilt das Gelände als durchflogen, und der Boss kommt auf dem üblichen Weg.
   Nur Raketen und Werfer wollen beachtet werden: Raketen sind Gegner (abschießbar), Werfer schicken sie, solange sie stehen. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, K = SP.KERN, OBEN = 40, SCHRITT = 8, cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- Strecke ---------- */
  /* Tabelle alle SCHRITT Einheiten: links, rechts, Insel links, Insel rechts (−1 = keine) */
  function tabelle(b) {
    const n = Math.ceil(b.wand[b.wand.length - 1][0] / SCHRITT) + 1, T = [new Float32Array(n), new Float32Array(n), new Float32Array(n).fill(-1), new Float32Array(n).fill(-1)];
    const fuell = function (l, A, B) { for (let i = 1; i < l.length; i++) { const p = l[i - 1], q = l[i]; for (let k = Math.ceil(p[0] / SCHRITT); k * SCHRITT <= q[0] && k < n; k++) { const f = (k * SCHRITT - p[0]) / (q[0] - p[0]); A[k] = p[1] + (q[1] - p[1]) * f; B[k] = p[2] + (q[2] - p[2]) * f; } } };
    fuell(b.wand, T[0], T[1]); b.inseln.forEach(function (l) { fuell(l, T[2], T[3]); }); b.T = T; b.n = n;
  }
  const A4 = [0, 0, 0, 0];   // Ergebnis von an(): links, rechts, Insel a, b
  function an(b, s) {
    const i = Math.floor(s / SCHRITT), T = b.T; A4[2] = A4[3] = -1;
    if (i < 0 || i + 1 >= b.n) { A4[0] = -10; A4[1] = W + 10; return A4; }
    const f = s / SCHRITT - i; A4[0] = T[0][i] + (T[0][i + 1] - T[0][i]) * f; A4[1] = T[1][i] + (T[1][i + 1] - T[1][i]) * f;
    if (T[2][i] >= 0 && T[2][i + 1] >= 0) { A4[2] = T[2][i] + (T[2][i + 1] - T[2][i]) * f; A4[3] = T[3][i] + (T[3][i + 1] - T[3][i]) * f; }
    return A4;
  }
  const ort = function (b, s) { return b.s - OBEN - s; }, strecke = function (b, y) { return b.s - OBEN - y; };   // Strecke s <-> Bildhöhe y
  sys.kernAn = function (b, s) { return an(b, s).slice(); }; sys.kernOrt = ort;
  function gabelAn(b, s) { for (const g of b.gabeln) if (s > g.von && s < g.bis) return g; return null; }
  /* Freie Spalte [l, r] um x auf Bildhöhe y */
  function spalte(b, x, y) { const q = an(b, strecke(b, y)); return q[2] < 0 ? [q[0], q[1]] : x < (q[2] + q[3]) / 2 ? [q[0], q[2]] : [q[3], q[1]]; }
  sys.kernSpalte = spalte;
  const freeX = sys.freeX;   // Münzen und Beute bleiben im Gang
  sys.freeX = function (x, y, m) { const b = G.S && G.S.kern; x = freeX(x, y, m); if (!b) return x; const q = spalte(b, x, y); return q[1] - q[0] < 2 * m ? (q[0] + q[1]) / 2 : cap(x, q[0] + m, q[1] - m); };

  /* ---------- Hitze ---------- */
  function heizen(b, n) { if (b.verloren || b.flucht >= 0) return; b.hitze = cap(b.hitze + n, 0, 1); if (n > 0) b.still = 0; }
  /* Waffe w feuert sek Sekunden lang (Ladewaffen: die ganze Ladung auf einmal, das ist ihr Takt). ohne w: Wingman mit dps Schaden/s */
  sys.kernHeizt = function (w, sek, dps) {
    const S = G.S, b = S.kern; if (S.over || b.verloren) return;
    if (w && w.form === 'aura') { if (w.frost) heizen(b, K.rohEis * sek); return; }
    const J = S.boss; if (J && b.gesicht(J) < 0 && S.t - (J.kaltT || -9) < 0.6) return;   // das kalte Gesicht nimmt die Wärme auf, solange man es trifft
    let D = 0; for (const q of S.weapons) if (q.form !== 'aura') D += q.dps;
    const f = w ? Math.max(0.25, 1 + (w.burn ? K.feuer : 0) + (w.frost ? K.eis : 0)) : 1;
    heizen(b, K.schuss * f * Math.min(K.deckel, D / K.bezug) * (w ? w.dps : dps) / Math.max(1, D) * sek);
  };
  const wing = sys.wingStill; sys.wingStill = function () { const S = G.S; return wing() || (!!S.kern && !S.weapons.some(function (w) { return w.on && w.form !== 'aura' && !w.charge; })); };   // auch einzeln ausgeschaltet
  function treffer(e, d) {
    const S = G.S, b = S.kern; if (!b || !(d > 0) || e.hp - d > 0) return d;
    if (e.def === K.arten.ventil || e.type === 'w_ventil') { heizen(b, -K.ventil); b.dampf.push({ x: e.x, s: e.sK, t: 0, a: e.ein }); FX.ring(e.x, e.y, 90, e.def.color, 0.5); }
    if (e.type === 'w_werfer') for (const q of S.enemies) if (q.vater === e) q.leben = Math.min(q.leben, 0.25);   // ohne Werfer verglühen seine Raketen
    return d;
  }
  /* Janus: das heiße Gesicht ist unverwundbar (e.block), das kalte nimmt Treffer und Wärme; in der letzten Phase darf alles feuern */
  function gesicht(e, d) {
    const S = G.S, b = S.kern; if (!b || !(d > 0) || b.flucht >= 0) return 0;
    if (e.phase < 3 && b.gesicht(e) < 0) e.kaltT = S.t;
    if (e.hp - d <= 0) { flucht(b, e); return 0; }
    return d;
  }
  function welle(b, dt) {
    const S = G.S, p = S.p, voll = S.st.hull + S.maxShield;
    if (b.verloren || b.flucht >= 0 || S.over) { b.alarm = 0; return; }
    if (b.alarm > 0) {
      if (b.hitze < K.ab) { b.alarm = 0; return; }   // rechtzeitig gekühlt
      if ((b.alarm -= dt) > 0) return;
      b.alarm = 0; b.hitze = K.danach; b.wellen++; b.blitz = 1; S.shake = Math.max(S.shake, 14); SP.audio.play('boomBig');
      FX.ring(W / 2, V.H * 0.4, 330, '#ff8a3d', 0.6, { lw: 6 }); FX.ring(W / 2, V.H * 0.4, 210, '#ffffff', 0.4);
      S.eb.length = 0; const d = Math.min(K.welle * voll, p.hull + p.shield - 1); if (d > 0) sys.hurt(d, { wer: 'Hitzewelle' }, 0, 1);
    } else if (b.hitze >= 1) { b.alarm = sys.ansage(null, K.alarm, 'voll'); sys.ansageTon(b.alarm, 0.8); S.banner = { txt: 'HITZEWELLE', life: b.alarm, warn: true }; }
  }

  /* ---------- Aufbau ---------- */
  G.TER.anlage = {
    start: function () {
      const S = G.S, A = S.L.anlage, b = S.kern = { kind: 'anlage', L: A, s: 0, hitze: 0, wellen: 0, alarm: 0, still: 9, gang: '', ansage: 0, wand: A.wand.slice(), inseln: A.inseln, gabeln: A.gabeln, i: 0, strahlen: [], truemmer: [], dampf: [], teile: [], blitz: 0,
        verloren: false, flucht: -1, tr: 0, brumm: 0, wandT: 0, fahrt: K.tempo, y: 0, ende: A.kern + V.H + 60, plan: A.teile.slice().sort(function (x, y) { return x[0] - y[0]; }) };
      b.wand.push([b.ende + 400, A.wand[A.wand.length - 1][1], A.wand[A.wand.length - 1][2]]); tabelle(b); S.ter.push(b);
      b.gesicht = function (e) { return e.phase > 2 || e.dreh === undefined ? 0 : e.dreh < 0.3 ? 1 : -1; };   // 1 = heiß, -1 = kalt
      S.dropT = S.smallT = 1e9;   // keine Zufallsbeute: sie fiele in die Wand
      if (S.stille === undefined && !S.test && !sys.auto()) G.alleWaffen(S.weapons.map(function () { return true; }));   // man startet mit schweigenden Waffen
      S.banner = { txt: b.L.satz[0], zwei: b.L.satz[1], life: 3.6, px: 22 };
    },
    step: step, hit: hit, push: push
  };
  const RAND = { l: [0, 1], r: [1, -1], a: [2, -1], b: [3, 1] };   // Seite -> [Spalte in an(), Richtung in den Gang]
  function kante(b, s, seite) { return an(b, s)[RAND[seite][0]]; }
  function setzen(b, q) {
    const S = G.S, art = q[1], s = q[0];
    if (art === 'beute') { for (let i = 0; i < q[3]; i++) { const a = i / q[3] * Math.PI * 2; S.coins.push({ x: q[2] + Math.cos(a) * 15, y: ort(b, s) + Math.sin(a) * 15, vx: 0, vy: b.fahrt, v: b.L.muenze, k: SP.coinKind(b.L.muenze), t: 0, fest: true }); } return; }
    const D = K.arten[art === 'schranke' ? 'quelle' : art], hp = D.hp * S.L.hpMul, ein = q[2] === 'm' ? 0 : RAND[q[2]][1];
    const e = { type: 'w_' + (art === 'schranke' ? 'quelle' : art), def: Object.assign({ ai: 'anlage', speed: 0, solid: 'anlage', treffer: treffer, nah: nah }, D), x: 0, y: 0, x0: s, hp: hp, maxhp: hp, r: D.r, R: D.r, z: 1, t: 0, fireT: 0.5 + (s % 97) / 97, burn: 0, burnT: 0, flash: 0, acc: 0, accT: 0, accCrit: false,
      ty: 0, vx: 0, vy: 0, rot: 0, sK: s, seite: q[2], ein: ein, ang: ein >= 0 ? 0 : Math.PI, lade: 0, salve: 0, klappe: 0 };
    if (art === 'werfer') e.fireT = 1.7;   // Zeit, ihn vor der ersten Salve auszuschalten
    stelle(b, e); S.enemies.push(e); b.teile.push(e);
    if (art === 'schranke') b.strahlen.push({ s: s, e: e, ph: (s % 300) / 100, an: 0, l: 0, r: 0 });
  }
  function stelle(b, e) { e.y = ort(b, e.sK); if (e.seite === 'm') { const q = an(b, e.sK); e.x = (q[0] + q[1]) / 2; } else e.x = kante(b, e.sK, e.seite) + 6 * e.ein; }

  /* ---------- Ein Schritt ---------- */
  function step(b, dt) {
    const S = G.S, p = S.p;
    /* Fahrt: im heißen Gang schneller, im kühlen langsamer; am Kern steht sie */
    const sp = strecke(b, p.y), g = gabelAn(b, sp), links = g && p.x < (an(b, sp)[2] + A4[3]) / 2; b.gang = g ? (links === (g.heiss === 'l') ? 'heiss' : 'kalt') : '';
    let v = b.flucht >= 0 ? K.flucht : b.s >= b.ende ? 0 : K.tempo * (b.gang === 'heiss' ? K.heiss : b.gang ? K.kalt : 1); if (S.over === 'win') v = K.flucht;
    b.fahrt += (v - b.fahrt) * Math.min(1, dt * 2.5); const weg = b.flucht < 0 && b.s >= b.ende ? 0 : b.fahrt * dt; b.s += weg; if (b.flucht >= 0) b.flucht += weg;
    while (b.i < b.plan.length && b.plan[b.i][0] <= b.s + 10) setzen(b, b.plan[b.i++]);
    b.teile = b.teile.filter(function (e) { if (!e.dead) { stelle(b, e); if (e.y > V.H + 40) e.dead = e.gone = true; } return !e.dead; });
    for (const m of S.coins) if (m.fest) { m.vy = b.fahrt; if (m.y < 0) m.y = Math.max(m.y, -60); }
    if (b.s >= b.ende && !b.frei) { b.frei = true; b.still = 9; }   // Gelände durchflogen: der Boss darf kommen (bossCheck)
    /* Boss: eigenes Leben, eigene Regel für Treffer */
    const J = S.boss;
    if (J && !J.imKern) { J.imKern = true; J.hp = J.maxhp = S.L.bossHp || J.maxhp; J.def = Object.assign({}, J.def, { treffer: gesicht }); b.schulter = []; }
    if (J && J.phase === 3 && !b.verloren) { b.verloren = true; b.alarm = 0; schultern(b, J, false); S.banner = { txt: 'REAKTOR VERLOREN', zwei: 'Feuer frei', life: 2.4, warn: true }; }
    /* Hitze */
    b.still += dt; if (b.verloren || b.flucht >= 0) b.hitze = Math.min(1, b.hitze + dt * 0.4); else if (b.still > K.ruhe) b.hitze = Math.max(0, b.hitze - K.kuehlen * dt);
    if (b.blitz > 0) b.blitz = Math.max(0, b.blitz - dt * 1.6);
    if ((b.brumm -= dt) <= 0 && b.hitze > K.mitte && !S.over) { b.brumm = 1.5 - b.hitze * 0.7; SP.audio.play('ansage', { d: 0.35, vol: 0.06 + 0.22 * b.hitze }); }
    if (b.hitze > K.hoch && !b.gewarnt) { b.gewarnt = true; SP.audio.play('bossWarn'); } else if (b.hitze < 0.6) b.gewarnt = false;
    welle(b, dt); schranken(b, dt); tore(b);
    b.dampf = b.dampf.filter(function (q) { q.t += dt; return q.t < 2.2; });
    if (b.wandT > 0) b.wandT -= dt;
    if (b.flucht >= 0) fliehen(b, dt);
  }
  /* Tore versperren den Gang: Riegel zu beiden Seiten des Schlosses. Wer es nicht aufschießt, bricht hindurch und zahlt dafür. */
  function tore(b) {
    const S = G.S, p = S.p;
    for (const e of b.teile) if (e.type === 'w_tor' && e.y > p.y - 30 && !p.dead && !S.over) { e.dead = e.gone = true; FX.boom(e.x, e.y, e.def.color, 2, 20); S.shake = Math.max(S.shake, 8); sys.hurt(K.tor.dmg * S.L.dmgMul, { hit: { push: 0.5 }, wer: 'Tor' }, 0, 1); }
  }
  function riegel(b, x, y, r) { for (const e of b.teile) if (e.type === 'w_tor' && !e.dead && Math.abs(y - e.y) < 7 + r && Math.abs(x - e.x) > 15 && Math.abs(x - e.x) < 110) return true; return false; }
  function schranken(b, dt) {
    const S = G.S, p = S.p, Z = K.strahl, per = Z.an + Z.aus; S.wer = 'Schranke';
    b.strahlen = b.strahlen.filter(function (q) { return ort(b, q.s) < V.H + 40; });
    for (const q of b.strahlen) {
      const y = ort(b, q.s), n = spalte(b, q.e.x, y); q.l = n[0]; q.r = n[1]; q.y = y;
      if (q.e.dead) { q.an = 0; continue; }
      const u = (S.t + q.ph) % per; q.an = u < Z.an ? 1 : u > per - Z.vor ? (u - per + Z.vor) / Z.vor * 0.9 : 0;   // unter 1 = kündigt sich an
      if (q.an === 1 && Math.abs(p.y - y) < 9 && p.x > q.l && p.x < q.r && !(q.zuT > S.t)) { q.zuT = S.t + 0.9; sys.hurt(Z.dmg * S.L.dmgMul, { wer: 'Schranke' }, 0, 1); }
    }
  }

  /* ---------- Wände ---------- */
  function hit(b, x, y, r) {
    if (riegel(b, x, y, r)) return true;
    for (let k = r > 5 ? -1 : 0; k <= (r > 5 ? 1 : 0); k++) { const q = an(b, strecke(b, y + k * r * 0.7)), m = k ? r * 0.7 : r; if (x - m < q[0] || x + m > q[1] || (q[2] >= 0 && x + m > q[2] && x - m < q[3])) return true; }
    return false;
  }
  /* Schiebt das Schiff in seinen Gang zurück. Die Schrägen sind flach genug, dass die Fahrt niemanden einklemmt (js/tests/kern.js). */
  function push(b, p) {
    const S = G.S; let l = -99, r = W + 99, ia = 1e9, ib = -1;
    for (let o = -12; o <= 12; o += 12) { const q = an(b, strecke(b, p.y + o)); l = Math.max(l, q[0]); r = Math.min(r, q[1]); if (q[2] >= 0) { ia = Math.min(ia, q[2]); ib = Math.max(ib, q[3]); } }
    if (ib >= 0) { if (p.x < (ia + ib) / 2) r = Math.min(r, ia); else l = Math.max(l, ib); }
    l += 10; r -= 10; if (l > r) l = r = (l + r) / 2;
    if (!p.keyMode) p.tx = cap(p.tx, l - 4, r + 4);   // das Ziel des Fingers bleibt im Gang: Umkehren wirkt sofort
    if (p.x >= l && p.x <= r) return false;
    const nx = p.x < l ? 1 : -1; p.x = p.x < l ? l : r; p.vx *= 0.4; if (p.keyMode) p.tx = p.x;
    if (b.wandT > 0 || S.over || p.dead) return false;
    b.wandT = K.wandTakt; FX.ring(p.x - nx * 10, p.y, 14, '#ffd0a0', 0.2); sys.hurt(K.wand * S.L.dmgMul, { hit: { push: 0.2 }, wer: 'Wand' }, nx, 0);
    return false;   // eigener, kleinerer Schaden statt des üblichen
  }

  /* Berührung eines Geschützes: wie eine Wand, es bleibt stehen (Aufruf aus updateEnemies) */
  function nah(e) {
    const S = G.S, b = S.kern, p = S.p; if (!b || b.wandT > 0 || p.dead || S.over || p.skill === 'phase' || e.type === 'w_tor' || !sys.near(e, p.x, p.y, 7)) return;
    b.wandT = K.wandTakt; sys.hurt(K.wand * S.L.dmgMul, { hit: { push: 0.4 }, wer: e.def.name }, e.ein, 0);
  }
  /* ---------- Raketen: fliegen auf das Schiff zu, hinter Ecken der Gangmitte nach, und kommen nie von unten zurück ---------- */
  const RK = K.rakete, RDEF = { name: 'Rakete', r: RK.r, hp: RK.hp, speed: 0, ai: 'kernrakete', credits: 0, color: '#ff4d4d', rang: 0.04, nah: raketeNah };
  function rakete(b, e, a) {
    const S = G.S; if (S.enemies.filter(function (q) { return q.type === 'w_rakete' && !q.dead; }).length >= RK.max) return;
    const hp = RK.hp * S.L.hpMul; S.enemies.push({ type: 'w_rakete', def: RDEF, x: e.x + Math.cos(a) * 16, y: e.y + Math.sin(a) * 16, x0: 0, hp: hp, maxhp: hp, r: RK.r, R: RK.r, z: 1, t: 0, fireT: 9, burn: 0, burnT: 0, flash: 0, acc: 0, accT: 0, accCrit: false, ty: 0, vx: 0, vy: 0, rot: 0,
      ang: a, tempo: 60, leben: RK.leben, vater: e, spur: [], brood: true });
  }
  function platzen(e) { if (e.dead) return; e.dead = e.gone = true; FX.boom(e.x, e.y, '#ff8a3d', 1, 8); }
  function raketeNah(e) {
    const S = G.S, p = S.p; if (p.dead || S.over || p.skill === 'phase' || !sys.near(e, p.x, p.y, 7)) return;
    platzen(e); sys.hurt(RK.dmg * S.L.dmgMul, { hit: { push: 0.4 }, wer: 'Rakete' }, Math.cos(e.ang), Math.sin(e.ang));
  }
  G.AI.kernrakete = function (e, dt) {
    const S = G.S, b = S.kern, p = S.p; if (!b) return; e.leben -= dt; if (e.leben <= 0) { platzen(e); return; }
    e.tempo = Math.min(RK.tempo, e.tempo + 260 * dt);
    if (e.t < RK.lenkt && e.y < p.y - 6 && !p.dead) {
      let zx = p.x, zy = p.y; const q = spalte(b, e.x, e.y), dy = p.y - e.y;
      for (let k = 1; k < 5; k++) if (hit(b, e.x + (p.x - e.x) * k / 5, e.y + dy * k / 5, 3)) { const y = e.y + Math.min(60, dy), n = spalte(b, e.x, y); zx = (n[0] + n[1]) / 2; zy = y; break; }
      const d = Math.atan2(zy - e.y, zx - e.x) - e.ang; e.ang += cap(Math.atan2(Math.sin(d), Math.cos(d)), -RK.wende * dt, RK.wende * dt);
    }
    e.x += Math.cos(e.ang) * e.tempo * dt; e.y += Math.sin(e.ang) * e.tempo * dt; e.vx = 0;
    if ((e.spurT = (e.spurT || 0) - dt) <= 0) { e.spurT = 0.04; e.spur.push(e.x, e.y); if (e.spur.length > 24) e.spur.splice(0, 2); }
    if (e.t > 0.3 && hit(b, e.x, e.y, 4)) platzen(e); else if (e.y > V.H + 20 || e.y < -40) e.dead = e.gone = true;
  };
  /* ---------- Geschütze ---------- */
  function schuss(e, a, v, r, look) { const D = e.def; sys.eShot(e.x + Math.cos(a) * 15, e.y + Math.sin(a) * 15, a, v, { dmg: D.dmg, r: r, color: D.color, look: look }); const q = G.S.eb[G.S.eb.length - 1]; if (q) q.free = 0.12; }
  G.AI.anlage = function (e, dt) {
    const S = G.S, b = S.kern, p = S.p, D = e.def; if (!b || !D.alle) return;
    if (e.type === 'w_werfer') { werfer(b, e, dt); return; }
    const ziel = Math.atan2(p.y - e.y, p.x - e.x), heran = e.y > Math.max(12, p.y - K.weit) && e.y < p.y - 110 && !p.dead && !S.over;
    if (e.salve > 0) { if ((e.nT -= dt) <= 0) { e.nT = 0.14; e.salve--; schuss(e, e.ang, 175, 5); } return; }
    if (!heran) { e.lade = 0; e.fireT = Math.max(e.fireT, D.vor + 0.1); return; }
    const T = sys.ansage(null, D.vor, 'ziel'); e.fireT -= dt;
    if (e.fireT > T) { const d = Math.atan2(Math.sin(ziel - e.ang), Math.cos(ziel - e.ang)); e.ang += cap(d, -3 * dt, 3 * dt); return; }
    if (!e.lade) {   // feste, vorher sichtbare Bahn
      const len = sys.terrainRay(e.x + Math.cos(e.ang) * 22, e.y + Math.sin(e.ang) * 22, Math.cos(e.ang), Math.sin(e.ang), 700) + 22;
      sys.eBeam({ style: 'mark', color: D.color, half: e.type === 'w_wucht' ? 7 : 3, warn: T, fire: 0, len: len, x: e.x, y: e.y, a: e.ang, src: e, at: function (q) { q.x = e.x; q.y = e.y; } });
    }
    e.lade = Math.max(0.01, 1 - e.fireT / T); if (e.fireT > 0) return;
    e.fireT = D.alle * sys.foeTakt(); e.lade = 0;
    if (e.type === 'w_wucht') schuss(e, e.ang, 230, 8, 'schwer'); else { e.salve = e.type === 'w_doppel' ? 4 : 2; e.nT = 0; }
  };
  sys.foeTakt = function () { return SP.foe('takt', G.S.stufe); };
  function werfer(b, e, dt) {   // Klappe auf, zwei Raketen seitlich heraus
    const S = G.S, p = S.p, D = e.def, bereit = e.y > Math.max(20, p.y - K.weit) && e.y < V.H - 40 && !p.dead && !S.over && (!e.wirt || b.gesicht(e.wirt) > 0);
    if (!bereit) { e.fireT = Math.max(e.fireT, D.vor + 0.3); e.lade = 0; e.klappe = Math.max(0, e.klappe - 3 * dt); return; }
    e.fireT -= dt; const auf = e.fireT < D.vor; e.klappe = cap(e.klappe + (auf ? 4 : -3) * dt, 0, 1);
    if (auf && !e.lade) SP.audio.play('ansage', { d: 0.3, vol: 0.3 }); e.lade = auf ? Math.max(0.01, 1 - e.fireT / D.vor) : 0;
    if (e.fireT > 0) return;
    e.fireT = D.alle; e.lade = 0; S.wer = 'Rakete'; const a = Math.atan2(p.y - e.y, p.x - e.x); rakete(b, e, a - 0.7); rakete(b, e, a + 0.7);
  }
  /* Schulterwerfer des Janus: hängen am Boss, neu mit jeder heißen Hälfte */
  function schultern(b, J, neu) {
    b.schulter.forEach(function (e) { if (!neu && !e.dead) { e.dead = e.gone = true; FX.boom(e.x, e.y, '#ff8a3d', 1, 10); } });
    if (!neu) { b.schulter = []; return; }
    [-1, 1].forEach(function (k, i) {
      if (b.schulter[i] && !b.schulter[i].dead) return; const D = Object.assign({ ai: 'anlage', speed: 0, solid: 'anlage', treffer: treffer }, K.arten.werfer), hp = D.hp * G.S.L.hpMul * K.janus.werfer;
      const e = { type: 'w_werfer', def: D, x: J.x + 74 * k, y: J.y + 26, x0: 0, hp: hp, maxhp: hp, r: 17, R: 17, z: 1, t: 0, fireT: 1.1 + 0.9 * i, burn: 0, burnT: 0, flash: 0, acc: 0, accT: 0, accCrit: false, ty: 0, vx: 0, vy: 0, rot: 0, ein: k, seite: 'm', ang: Math.PI / 2, lade: 0, klappe: 0, wirt: J, k: k };
      b.schulter[i] = e; G.S.enemies.push(e);
    });
  }
  /* Janus im Kern: bleibt bis zur letzten Phase beim Wechsel der Gesichter; nur das kalte ist verwundbar */
  const janus = G.BOSS_AI.janus;
  G.BOSS_AI.janus = function (e, dt, d, p) {
    const b = G.S.kern; if (!b || !e.imKern) { janus(e, dt, d, p); return; }
    const hp = e.hp; if (hp > e.maxhp * 0.35) e.hp = e.maxhp * 0.99;   // überspringt die Phase mit beiden Gesichtern
    janus(e, dt, d, p); e.hp = hp; if (e.phase > 2 || e.soll === undefined) { e.block = false; return; }
    if (e.soll !== e.gesicht) { e.gesicht = e.soll; e.t2 = e.soll < 0 ? K.janus.heiss : K.janus.kalt; if (e.soll < 0) schultern(b, e, true); }
    e.block = b.gesicht(e) > 0; for (const q of b.schulter) if (!q.dead) { q.x = e.x + 74 * q.k; q.y = e.y + 26; }
  };

  /* ---------- Ende: Flucht durch die einstürzende Anlage ---------- */
  function flucht(b, e) {
    const S = G.S, p = S.p; if (b.flucht >= 0) return;
    b.flucht = 0; b.janus = e; b.verloren = true; b.hitze = 1; e.gone = true; S.enemies.forEach(function (o) { if (o !== e && !o.dead) { o.dead = o.gone = true; } }); S.enemies = []; S.boss = null; b.stirbt = e;
    S.eb.length = S.ebeams.length = S.efronts.length = 0; S.ter = S.ter.filter(function (q) { return q === b; }); S.shake = 18; b.blitz = 1;
    FX.boom(e.x, e.y, e.def.color, 3, 40); FX.ring(e.x, e.y, 300, '#ffffff', 0.6); FX.ring(e.x, e.y, 180, e.def.color, 0.8); SP.audio.play('bossBoom');
    p.inv = Math.max(p.inv, 1.6); p.shield = S.maxShield; S.banner = { txt: 'RAUS HIER', life: 2, warn: true };
    const f0 = b.s; b.von = f0; b.wand = b.wand.filter(function (q) { return q[0] < f0; }); b.L.flucht.forEach(function (q) { b.wand.push([f0 + 1 + q[0], q[1], q[2]]); }); b.wand.push([f0 + 6000, -10, W + 10]); tabelle(b);
  }
  function fliehen(b, dt) {
    const S = G.S, p = S.p, Z = K.truemmer, ende = b.L.flucht[b.L.flucht.length - 1][0]; S.wer = 'Trümmer';
    if (S.over) return;
    if ((b.tr -= dt) <= 0 && b.flucht > 160 && b.flucht < ende - 200) {
      b.tr = Z.alle; const y = p.y - 60, q = spalte(b, p.x, y), x = SP.rng() < 0.5 ? cap(p.x, q[0] + 20, q[1] - 20) : q[0] + 20 + (q[1] - q[0] - 40) * SP.rng(), T = sys.ansage(null, Z.vor, 'voll');
      b.truemmer.push({ x: x, y: -30, t: -T, r: Z.r, w: SP.rng() * 6 }); sys.eBeam({ style: 'mark', color: '#ffb03d', half: Z.r, warn: T, fire: 0, x: x, y: 0, a: Math.PI / 2, len: V.H + 40 });
      FX.boom(SP.rng() < 0.5 ? 10 : W - 10, V.H * (0.2 + 0.7 * SP.rng()), '#ff8a3d', 2, 14); S.shake = Math.max(S.shake, 5);
    }
    for (const q of b.truemmer) { q.t += dt; if (q.t < 0) continue; q.y += Z.tempo * dt; const dx = q.x - p.x, dy = q.y - p.y; if (!q.weg && dx * dx + dy * dy < (q.r + 8) * (q.r + 8)) { q.weg = true; FX.boom(q.x, q.y, '#ffb03d', 1, 8); sys.hurt(Z.dmg * S.L.dmgMul, { wer: 'Trümmer' }, -dx, -dy); } }
    b.truemmer = b.truemmer.filter(function (q) { return !q.weg && q.y < V.H + 30; });
    if (!p.dead && b.flucht > ende + V.H * 0.6) {   // draußen: Jetzt erst fällt der Boss, mit Beute und Abrechnung auf dem üblichen Weg
      const e = b.stirbt; b.truemmer.length = 0; e.x = W / 2; e.y = V.H * 0.3; e.hp = 0; S.boss = e; e.gone = false; b.blitz = 1; sys.kill(e); S.banner = { txt: 'ENTKOMMEN', life: 2.6 };
    }
  }
})();
