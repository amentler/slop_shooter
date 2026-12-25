/* Spiegelbild: Ebenbilder mit je einer eigenen Waffe, dann das Duell gegen das eigene Schiff, zuletzt Narziss (Werte: js/data/spiegelbild.js).
   Das Bild fliegt spiegelverkehrt zum Schiff um eine Achse (S.sb.ax); so lässt es sich gegen Eiszapfen lenken. Seine Waffen laden, zielen und feuern
   über sys.updateArm wie bei jedem Gegner: angekündigt, höchstens fünf Geschosse je Salve, Schaden der Mission statt des eigenen.
   S.sb = { waffen: [Schlüssel], platz: [Sitz je Waffe am Rumpf], kraft, plan: [{ t, key, slot }], i, ax, duell } · e.mehr = Waffen, die das Bild gerade trägt (enemy-shots.js zeigt ihre Ansagen) */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, Q = G.bossKit, B = SP.SPIEGEL, Z = SP.SIZE.boss, DOWN = Math.PI / 2;
  const cap = Q.cap, glatt = function (s) { return String(s).replace(/\u00AD/g, ''); };

  /* Dauerschaden, der ankommt: alle Waffen zusammen, gebremst durch die Kühlung, mal Zähigkeit des Schiffs; hilfe = Verstärkung, die nicht mitzählt */
  sys.spiegelKraft = function (ws, st, hilfe) {
    const T = B.trifft, m = 1 + (hilfe || 0), z = cap((st.hull + st.shield) / m / B.zaeh.ref, B.zaeh.min, B.zaeh.max); let d = 0, h = 0;
    ws.forEach(function (w) { h += w.heat; d += w.dps * (w.homing ? T.sucht : w.form === 'beam' ? T.strahl : w.form === 'front' || w.form === 'flame' || w.count > 2 ? T.breit : T.gerade); });
    return Math.max(B.boden, B.ref * Math.pow(d / m * Math.min(1, st.cool / Math.max(0.01, h)) / B.ref, B.hoch) * z);
  };
  /* Richtet den Flug ein; ws = Waffen, die gespiegelt werden (Vorgabe: die des Schiffs) */
  sys.spiegelStart = function (S, ws) {
    ws = ws || S.weapons;   // platz: ihr echter Sitz am Rumpf (SP.loadout), nur nach unten gewendet, im Maßstab der Gestalt (1,45, js/gfx/spiegelbild.js)
    const an = ws.filter(function (x) { return x.form !== 'aura'; }), w = an.map(function (x) { return x.key; }), kraft = sys.spiegelKraft(ws, S.st, S.hilfe), n = w.length && Math.max(B.bilderMin, w.length), b = S.L.bilder || [0, 0], plan = [], P = B.paare, runden = 1 + Math.ceil((n - P[0]) / P[1]);
    for (let i = 0; i < n; i++) { const r = i < P[0] ? 0 : 1 + Math.floor((i - P[0]) / P[1]), k = r ? (i - P[0]) % P[1] : 0; plan.push({ t: b[0] + r * (b[1] - b[0]) / runden, key: w[i % w.length], slot: r ? (k ? B.seite : -B.seite) : 0 }); }
    S.L = Object.assign({}, S.L, { hpMul: kraft * B.welle });
    S.sb = { waffen: w, platz: an.map(function (x) { return [(x.mx || 0) * 1.45, -(x.my || 0) * 1.45]; }), kraft: kraft, plan: plan, i: 0, ax: W / 2, duell: false };
    S.ter.push({ kind: 'achse', frei: true, x: 0, y: 0 });
  };
  const terrain0 = sys.initTerrain, wellen0 = sys.updateWaves;
  sys.initTerrain = function () { terrain0(); if (G.S.L.spiegel) sys.spiegelStart(G.S); };
  sys.updateWaves = function (dt) {
    wellen0(dt); const S = G.S, s = S.sb; if (!s) return;
    while (s.i < s.plan.length && s.plan[s.i].t <= S.t) { const q = s.plan[s.i]; bild(q.key, q.slot, B.bild); s.i++; }
  };
  /* Ein Ebenbild mit der Waffe key; sek = Leben in Sekunden Kraft, von = Boss, an dessen Seite es bleibt */
  function bild(key, slot, sek, von) {
    const S = G.S, w = SP.buildWeapon(key), e = sys.spawnEnemy('spiegelflug', W / 2 + slot, von ? von.y : -40);
    e.hp = e.maxhp = S.sb.kraft * sek; e.slot = slot; e.von = von || null; sys.arm(e, key); e.arm.t = 1.1;
    S.texts.push({ x: W / 2, y: slot > 0 ? 278 : 250, txt: 'YOUR WEAPON: ' + glatt(w.name).toUpperCase(), color: B.farbe, big: true, life: 2.2, t0: S.t });
    return e;
  }
  const gegen = function (x) { return 2 * G.S.sb.ax - x; };

  G.AI.spiegelflug = function (e, dt, d) {
    const S = G.S, p = S.p, geht = !e.von && e.t > B.stehen;
    if (e.gx === undefined) { e.gvx = 0; e.gvy = 0; e.gx = 1; }
    if (geht) { e.y -= d.speed * dt; if (e.y < -45) { e.dead = true; e.gone = true; } return; }
    const x = p.dead ? e.x : cap(gegen(p.x), 26 + (e.von ? 0 : Math.abs(e.slot)), W - 26 - (e.von ? 0 : Math.abs(e.slot))) + e.slot, z = e.x + cap((cap(x, 26, W - 26) - e.x) * 3, -190, 190) * dt;
    e.x = z; e.y += cap((e.von ? 118 : 104 + Math.abs(e.slot) * 0.6) - e.y, -d.speed * dt, d.speed * dt);
  };

  /* ---------- Das Duell ---------- */
  function zeile(e, txt, farbe) { G.S.texts.push({ x: cap(e.x, 90, W - 90), y: e.y + 104, txt: txt, color: farbe || B.farbe, big: true, life: 1.5, t0: G.S.t }); }
  function schild(e) {
    const st = G.S.st, teil = Math.min(B.schild.max, B.schild.mal * st.shield / Math.max(1, st.shield + st.hull));
    if (teil > 0.01) sys.schildAn(e, { teil: teil, rate: 0, nach: 99, pause: 99, farbe: B.farbe, r: e.r * 1.35 });
  }
  /* zielt = eine Strahlwaffe ist eingerastet oder brennt: solange steht das Bild, sonst schwenkte der Strahl mit */
  function zielt(e) {
    const L = SP.ARMS.lock;
    return e.mehr.some(function (m) { return (m.kind === 'beam' || m.kind === 'front') && m.k > L; }) || G.S.ebeams.some(function (b) { return b.src === e && b.fire > 0 && b.t > b.warn * L; });
  }
  /* Die Waffen laden reihum, in Phase 1 einzeln: So ist an Rumpf, Knopf und Reihe zu sehen, welche dran ist. Auf eine Ansage folgt ein Feuerstoß in derselben Richtung. */
  function feuer(e, dt, eile) {
    const S = G.S, A = e.mehr, takt = eile * B.takt[Math.min(B.takt.length, Math.max(1, A.length)) - 1], zugleich = B.zugleich[(e.phase || 1) - 1]; let laden = 0;
    A.forEach(function (m) { if (m.k > 0 || m.n > 0) laden++; });
    if (laden < zugleich) e.gap -= dt * eile;
    for (let i = 0; i < A.length; i++) {
      const m = A[(i + e.dran) % A.length], frei = m.k === 0 && !(m.n > 0), lud = m.k > 0;
      if (frei) { m.t -= dt * (takt - 1); if (m.t <= dt && (laden >= zugleich || e.gap > 0 || S.eb.length > B.voll)) m.t = dt + 0.001; }
      e.arm = m; sys.updateArm(e, dt); e.arm = null;
      if (lud && m.k === 0 && m.n > 0 && B.stoss[m.kind]) { m.n = Math.max(m.n, 1 + B.stoss[m.kind]); m.gap = B.stoss.takt; }
      if (frei && m.k > 0) { laden++; e.gap = B.abstand; e.dran = (e.dran + i + 1) % A.length; }
    }
    const q = B.splitter;
    if (!A.length && (e.t2 -= dt) <= 0 && !S.p.dead && S.eb.length <= B.voll) { e.t2 = q.alle; sys.fan(e.x, e.y + 18, sys.leadFrom(e.x, e.y, q.sp, 0.6), q.n, q.arc, q.sp * sys.shotV(), { dmg: q.dmg, color: B.farbe }); }
  }
  function skill(e, dt) {
    const S = G.S, K = B.skill, s = S.ship.skill, art = s && K.art[s.id]; if (!art) return;
    if (e.kunst) {
      const q = e.kunst; q.t += dt;
      if (q.t < q.vor) return;
      if (!q.an) {
        q.an = 1; q.n = 0; FX.ring(e.x, e.y, 80, S.ship.color, 0.4); SP.audio.play('skillReady');
        if (art === 'blitz') return;
      }
      const u = q.t - q.vor;
      e.block = art === 'schutz' && u < K.schutz;
      if (art === 'paar' && u < K.paar && u >= q.n * 0.6) { q.n++; for (let k = -1; k <= 1; k += 2) sys.eShot(e.x + k * 20, e.y + 8, sys.leadFrom(e.x, e.y, 170, 0.5) + k * 0.16, 170 * sys.shotV(), { dmg: 8, color: B.farbe }); }
      if (u > (art === 'schutz' ? K.schutz : art === 'sturm' ? K.sturm : art === 'paar' ? K.paar : 0.4)) { e.kunst = null; e.block = false; e.t3 = K.alle; }
      return;
    }
    if ((e.t3 -= dt) > 0 || S.p.dead) return;
    const vor = sys.ansage(e, K.vor, 'voll'); e.kunst = { t: 0, vor: vor, art: art }; zeile(e, glatt(s.name).toUpperCase(), S.ship.color); sys.ansageTon(vor);
    if (art === 'blitz') for (let k = -1; k <= 1; k++) { const a = Q.toP(e.x, e.y) + k * 0.42; sys.eBeam({ style: 'arc', color: S.ship.color, half: 6, warn: vor, fire: 0.35, dmg: K.blitz, src: e, a: a, len: 760, at: function (b) { b.x = e.x; b.y = e.y + 14; } }); }
  }
  /* Eiszapfen in der Bahn des Bilds; b.g = Spiegelstelle, an der das Schiff dafür stehen muss (Schimmer auf dem Eis) */
  G.TER.achse = { step: function () {} };
  G.TER.zapfen = { step: function (b, dt) {
    const S = G.S, e = S.boss; b.t += dt; b.y += B.zapfen.v * (b.y < 40 ? 3 : 1) * dt;
    if (!S.sb || !e || !e.mehr || b.y > B.zapfen.bis) { b.dead = true; FX.boom(b.x, b.y, B.farbe, 0, 12); return; }
    if (S.t < e.starr || Math.abs(e.x - b.x) > e.r * 0.8 + b.r || Math.abs(e.y - b.y) > e.r * 0.8 + b.r * 2) return;
    b.dead = true; treffer(e, b);
  } };
  function treffer(e, b) {
    const S = G.S, K = B.zapfen; e.starr = S.t + K.starr; e.wund = { bis: e.starr, x: K.wund }; e.kunst = null; e.block = false; e.t3 = Math.max(e.t3, K.starr + 1);
    sys.schildAus(e); e.mehr.forEach(function (m) { m.k = 0; m.n = 0; m.t = K.starr + 0.4 + 0.3 * SP.rng(); }); S.ebeams.forEach(function (q) { if (q.src === e) q.dead = true; }); S.efronts.forEach(function (q) { if (q.src === e) q.dead = true; });
    FX.boom(b.x, b.y, '#e8fbff', 2, 26, { extra: 14 }); FX.ring(e.x, e.y, 90, '#ffffff', 0.45); SP.audio.play('schildBruch'); S.shake = Math.max(S.shake, 7); zeile(e, 'HIT', '#ffffff');
    sys.damage(e, e.maxhp * K.schaden, false);
  }
  const achse = function (aw) { return W / 2 + Math.sin(aw * B.achse.tempo) * B.achse.weit; };
  /* Die Achse wandert, während der Zapfen fällt. Er hängt deshalb so, dass das Schiff die Spiegelstelle die ganze Zeit erreicht, in der er am Bild vorbeikommt (B.zapfen.nah). */
  function erreichbar(e, x) {
    let lo = 40, hi = W - 40; const N = B.zapfen.nah, P = B.zapfen.platz;
    for (let t = N[0]; t <= N[1]; t += 0.5) { const a = e.phase >= B.achse.ab ? achse((e.aw || 0) + t) : G.S.sb.ax; lo = Math.max(lo, 2 * a - W + P); hi = Math.min(hi, 2 * a - P); }
    return cap(x, lo, hi);
  }
  function zapfen(e, dt) {
    const S = G.S, K = B.zapfen;
    if (S.ter.some(function (b) { return b.kind === 'zapfen'; }) || (e.zt -= dt) > 0) return;
    e.zt = K.alle; e.zs = -e.zs;
    S.ter.push({ kind: 'zapfen', frei: true, t: 0, r: K.r, x: erreichbar(e, S.sb.ax + e.zs * (K.weg[0] + (K.weg[1] - K.weg[0]) * SP.rng())), y: -30 });
  }

  G.BOSS_AI.spiegelbild = function (e, dt) {
    const S = G.S, p = S.p, s = S.sb;
    if (!e.sb) {
      e.sb = s; e.hp = e.maxhp = s.kraft * B.duell; e.made = e.type; e.arms = []; e.gap = 0; e.dran = 0; e.starr = 0; e.zs = SP.rng() < 0.5 ? -1 : 1; e.zt = B.zapfen.erst; e.t2 = 2.5; e.t3 = B.skill.erst;
      e.alle = s.waffen.map(function (k, i) { const m = sys.armOf(k), q = s.platz[i]; m.mx = q[0] * Z; m.my = q[1] * Z; m.nr = i; m.t = 0.8 + 0.5 * i; return m; });
      e.mehr = e.alle; s.duell = true; schild(e);
    }
    sys.setHits(e, [[0, 0, 26], [0, 12, 18]]);
    if (Q.enter(e, dt, 90, B.oben)) { e.x = Q.toward(e.x, cap(gegen(p.x), B.rand, W - B.rand), B.tempo * dt); return; }
    if (!e.spiel) e.spiel = { t: 0 };
    if (e.spiel.t < B.auftritt.dauer) { auftritt(e, dt); return; }
    if (Q.phase(e, B.phasen, 0, 0)) {
      e.kunst = null; e.block = false;
      if (e.phase === 2) { schild(e); e.t3 = B.skill.erst; }
      else { zerspringen(e); return; }
    }
    if (e.phase >= B.achse.ab) { e.aw = (e.aw || 0) + dt; s.ax = achse(e.aw); }
    if (S.t < e.starr) { e.gvx = e.gvy = 0; return; }
    const tief = 1 - cap((p.y - 50) / (V.H - V.bot - 50), 0, 1), fest = p.dead || zielt(e);
    if (e.zx === undefined) { e.zx = e.x; e.zy = e.y; }
    if (!fest) { e.zx = Q.toward(e.zx, cap(gegen(p.x), B.rand, W - B.rand), B.tempo * dt); e.zy = Q.toward(e.zy, B.oben + B.tief * tief, 120 * dt); }
    Q.glide(e, e.zx, e.zy, dt);
    zapfen(e, dt); if (e.phase > 1) skill(e, dt);
    if (!e.dead) feuer(e, dt, e.kunst && e.kunst.an && e.kunst.art === 'sturm' ? B.skill.eile : 1);
  };
  const stumm = sys.stumm;   // im Auftritt schweigen auch die eigenen Waffen: Sonst verdeckt ihr Feuer das Bild, bevor man sein Schiff darin erkennt
  sys.stumm = function () { const e = G.S.boss; return stumm() || !!(e && e.sb && !e.dead && (!e.spiel || e.spiel.t < B.auftritt.dauer) && e.type === 'spiegelbild'); };
  /* Auftritt: Das Bild steht dem Schiff gegenüber, erst in dessen Farben, und macht jede Bewegung nach, auch vor und zurück. Bis das Duell beginnt, schießt es nicht und ist unverwundbar. */
  function auftritt(e, dt) {
    const S = G.S, p = S.p, q = e.spiel, K = B.auftritt, vor = q.t; q.t += dt; e.block = q.t < K.dauer; e.um = cap((q.t - K.um) / 0.5, 0, 1);
    const tief = 1 - cap((p.y - 50) / (V.H - V.bot - 50), 0, 1); e.gvx = e.gvy = 0;
    if (!p.dead) { e.x = Q.toward(e.x, cap(gegen(p.x), B.rand, W - B.rand), 420 * dt); e.y = Q.toward(e.y, B.oben + K.tief * tief, 300 * dt); }
    if (!vor) { S.banner = { txt: 'YOUR OWN SHIP', life: 1.9, warn: true }; FX.ring(e.x, e.y, 70, '#ffffff', 0.5); FX.ring(p.x, p.y, 70, '#ffffff', 0.5); }
    if (vor < K.um && q.t >= K.um) { FX.ring(e.x, e.y, 90, B.farbe, 0.5); FX.boom(e.x, e.y, B.farbe, 1, 14, { quiet: true }); SP.audio.play('reflect'); zeile(e, 'SAME SHIP, SAME WEAPONS'); }
    if (!e.block) { e.zx = e.x; e.zy = e.y; schild(e); }
  }
  /* Phase 3: Das Bild zerbricht. Dahinter steht Narziss (js/game/bosses-more.js) in seiner letzten Phase, dazu zwei Teilbilder mit je einer Waffe. */
  function zerspringen(e) {
    const S = G.S, s = S.sb, a = e.sb.waffen;
    FX.boom(e.x, e.y, '#c8f4ff', 3, 40, { extra: 22 }); sys.schildAus(e); S.ter.forEach(function (b) { if (b.kind === 'zapfen') b.dead = true; });
    e.type = 'narziss'; e.def = Object.assign({}, SP.BOSSES.narziss, { zeit: SP.BOSSES.spiegelbild.zeit, credits: e.def.credits }); e.r = e.def.r * Z; e.R = e.def.r; e.mehr = null; e.arm = null; e.wund = null; e.starr = 0; s.duell = false; s.ax = W / 2; e.zx = undefined;
    e.made = ''; S.banner = { txt: 'NARCISSUS', life: 1.8, warn: true };
    for (let i = 0; i < Math.min(2, a.length); i++) bild(a[a.length - 1 - i], i ? 105 : -105, B.teil, e).brood = true;
  }
})();
