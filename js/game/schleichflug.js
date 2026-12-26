/* Schleichflug: Kolosse, Glimmer, Nadeln und Ablauf der Mission SP.SCHLEICH (Werte: js/data/schleichflug.js).
   Kolosse greifen nie von sich aus an. e.reiz 0..1 = Unruhe: steigt, solange eigene Schüsse fliegen, bei jedem Rempler und wenn das Schiff
   dicht an ihnen vorbeirast; ein Treffer weckt sofort (e.wach), ein Erwachter schreckt seine Nachbarn auf. Stille besänftigt sie wieder.
   Zufall entscheidet nie. Es ist stockdunkel: Licht (die Taschenlampe an Bord, eingeschaltet: sys.leuchtet) zeigt einen Ausschnitt um das Schiff, lässt die
   Riesen träge ausweichen und mildert Rempler und Hast. Gezeichnet wird die Finsternis in js/gfx/koloss.js.
   Am Anfang steht beim ersten Versuch der Vorspann (G.TER.vorspann), danach beginnt der Flug mit ausgeschalteten Waffen. Unterwegs versperren Mauern den Weg
   (js/game/mech-mauer.js, L.terrain).
   S.schl = { i: nächster Auftritt, ab: Flugzeit am Ende des Vorspanns, vor: laufender Vorspann oder null, licht, laut, lampen: [{x, y}] (davor weichen sie), fin: Zeit seit dem Ende oder -1,
              weite: Halbmesser des Ausschnitts, schein: 0..1 wie hell das Licht gerade brennt, geweckt: schon einer erwacht } */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, K = SP.KOLOSS, TAU = Math.PI * 2;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  let fehl = 0;   // Niederlagen in dieser Sitzung: danach werden die Hinweise deutlicher
  let gesehen = /[?&]selftest=/.test(location.search);   // Den Vorspann gibt es einmal je Sitzung und nach einer Niederlage gar nicht mehr

  /* ---------- Start ---------- */
  /* Fliegt L (Vorgabe SP.SCHLEICH) mit dem Schiff des geladenen Spielstands. G.start liest G.sonder genau einmal. */
  G.schleich = function (L) { L = L || SP.SCHLEICH; G.sonder = L; G.start(L.idx); };
  G.schleichFehl = function (v) { if (v !== undefined) fehl = v; return fehl; };
  G.schleichGesehen = function (v) { if (v !== undefined) gesehen = v; return gesehen; };
  sys.schleichStart = function (S) {
    if (!S.L.herde) return;
    if (S.L.konzept) { const e = SP.save.run.at[S.L.id]; fehl = e ? e.fails : 0; }   // in der Kampagne zählt der Spielstand
    const Q = S.schl = { i: 0, ab: 0, vor: null, licht: false, laut: false, lampen: [], fin: -1, weite: K.hof, schein: 0, geweckt: false, herde: S.L.herde.slice().sort(function (a, b) { return a[0] - b[0]; }) };
    S.dropT = S.smallT = 1e9; S.bossSpawned = true;   // keine Zufallsbeute, kein Boss
    S.ter.push({ kind: 'schein', x: 0, y: 0, frei: true });
    SP.audio.music('menu');
    /* Man startet mit ausgeschalteten Waffen, auch das Licht ist aus. Geschaltet wird über die Waffenknöpfe wie überall; S.stille lässt Wingmen und die
       aufladende Waffe des Co-Piloten mitschweigen (js/ui/langdruck.js). w.on gilt nur für diesen Flug: Jeder Start baut die Waffen neu. */
    for (const w of S.weapons) w.on = false;
    if (S.weapons.length) { S.stille = true; if (S.L.satz && !S.banner.zwei) S.banner.zwei = S.L.satz; }
    if (S.L.vorspann && !gesehen && !fehl) { gesehen = true; Q.banner = S.banner; S.banner = null; S.ter.push(Q.vor = vorspann(S.L.vorspann)); }
  };
  /* Der Flug beginnt: Auftritte und Mauern zählen ab jetzt */
  function beginn() {
    const S = G.S, Q = S.schl; Q.vor.dead = true; Q.vor = null; Q.ab = S.t; S.banner = Q.banner;
    S.terQ = S.terQ.map(function (d) { return Object.assign({}, d, { t: d.t + Q.ab }); });
  }
  /* Tipp ins Feld während des Vorspanns (js/ui/schleichflug.js): überspringt ihn */
  G.schleichTipp = function () { const Q = G.S && G.S.schl; if (!Q || !Q.vor || G.isPaused()) return false; Q.vor.dead = true; return true; };
  /* Taschenlampe: Shockwave mit Licht, nicht aufladend. In einem stillen Level scheint sie dauernd und schießt nicht: kein Lärm, keine Hitze, kein Schaden. */
  sys.leuchtet = function (w) { return !!G.S.schl && w.form === 'front' && !!w.tg.licht && !w.charge; };
  /* Ohne jede Waffe an Bord bleibt das Schiff in einem stillen Level leer; überall sonst feuert dann die Startwaffe (SP.loadout). */
  sys.leer = function (L) { return !!L.still && !SP.activeSlots().concat([SP.coSlot()]).some(function (k) { return k && SP.parseKey(k); }); };
  /* Wingmen halten sich in einem stillen Level an das Schiff: Schweigt es, schweigen sie. */
  sys.wingStill = function () { const S = G.S; return !!S.L.still && !S.weapons.some(function (w) { return w.on && !sys.leuchtet(w) && !w.charge; }); };

  /* ---------- Auftritte ---------- */
  sys.kolossRein = function (art, x, y, vx, vy) { const e = koloss(art, x, y, vx, vy); G.S.enemies.push(e); return e; };
  function koloss(art, x, y, vx, vy) {
    const S = G.S, d = K.arten[art], hp = d.hp * S.L.hpMul;
    const e = { type: 'k_' + art, art: art, def: Object.assign({ koloss: true, solid: 'koloss', treffer: sys.kolossTreffer, nah: sys.kolossNah, ai: 'koloss', color: K.farbe.ruhig }, d), x: x, y: y, x0: x, hp: hp, maxhp: hp, r: d.r, R: d.r, z: 1, t: 0, fireT: 0, burn: 0, burnT: 0,
      flash: 0, acc: 0, accT: 0, accCrit: false, ty: 0, vx: vx || 0, vy: vy || 0, ang: Math.PI / 2, rot: 0, dreh: vx ? Math.atan2(vy, vx) : 0, ph: S.enemies.length * 1.7,
      reiz: 0, wach: false, wut: 0, ruhe: 0, still: 0, aus: 0, rempT: 0, stufe: 0, at: 1.4, nr: 0, tell: null, jagd: 0 };
    teile(e); return e;
  }
  /* Trefferflächen (Kreise um die Mitte) je Gestalt */
  function teile(e) {
    if (e.art === 'zieher') { const c = Math.cos(e.dreh), s = Math.sin(e.dreh); sys.setHits(e, [[-62, 13], [-24, 24], [22, 31], [62, 22]].map(function (q) { return [q[0] * c, q[0] * s, q[1]]; })); }
    else if (e.art === 'schleier') sys.setHits(e, [[0, -4, 44], [-38, 8, 24], [38, 8, 24]]);
    else if (e.art === 'alte') sys.setHits(e, [-216, -162, -108, -54, 0, 54, 108, 162, 216].map(function (x) { return [x, -30 * Math.abs(x) / 216, x ? 46 : 60]; }));
    else sys.setHits(e, [[0, 0, e.r]]);
  }
  function auftritt(q) {
    const S = G.S, art = q[1];
    if (art === 'nadel') S.ter.push({ kind: 'nadel', x: q[2] * W, y: -q[3] - 10, r: q[3], v: q[2] * 40, frei: true });
    else if (art === 'glimmer') S.ter.push({ kind: 'glimmer', t: 0, weg: q[2], zug: q[3] === 'zug', x: q[2][0][1] * W, y: V.H + 40, treu: false, frei: true });
    else if (art === 'wrack') { if (fehl >= K.wrack) S.ter.push({ kind: 'wrack', t: 0, x: W * 0.3, y: V.H + 30, frei: true }); }
    else if (art === 'beute') for (let i = 0; i < q[3]; i++) { const a = i / q[3] * TAU, x = cap(q[2] * W + Math.cos(a) * 17, 16, W - 16); S.coins.push({ x: x, y: -20 + Math.sin(a) * 17, vx: 0, vy: 50, v: S.L.muenze, k: SP.coinKind(S.L.muenze), t: 0 }); }
    else sys.kolossRein(art, q[2] * W, q[3], q[4], q[5]);
  }

  /* ---------- Ein Schritt (Aufruf aus updateWaves) ---------- */
  sys.schleichSchritt = function (dt) {
    const S = G.S, Q = S.schl, p = S.p;
    if (Q.fin >= 0) { finale(dt); return; }
    if (Q.vor && (Q.vor.dead || sys.auto())) beginn();
    if (!Q.auto && sys.auto()) { Q.auto = true; for (const w of S.weapons) if (sys.leuchtet(w)) w.on = true; }   // Zeitraffer und Simulations-Pilot kennen keine Knöpfe: Sie fliegen mit Licht
    while (!Q.vor && Q.i < Q.herde.length && Q.herde[Q.i][0] <= S.t - Q.ab) auftritt(Q.herde[Q.i++]);
    Q.licht = !p.dead && S.weapons.some(function (w) { return w.on && sys.leuchtet(w); });
    const zu = Math.min(1, dt * 5); Q.weite += ((p.dead ? 0 : Q.licht ? K.sicht : K.hof) - Q.weite) * zu; Q.schein += ((Q.licht ? 1 : 0) - Q.schein) * zu;
    Q.laut = S.pb.length > 0 || S.beams.length > 0 || S.fronts.length > 0;
    Q.lampen.length = 0; if (Q.licht) Q.lampen.push(p);
    for (const b of S.ter) if (b.kind === 'glimmer' || b.kind === 'wrack') Q.lampen.push(b);
    for (const b of S.ter) if (b.gerammt && !b.gehoert) { b.gehoert = true; for (const e of S.enemies) if (e.def.koloss && !e.dead && (e.x - p.x) * (e.x - p.x) + (e.y - p.y) * (e.y - p.y) < K.nachbar * K.nachbar) reizen(e, K.mauer); }   // brechender Fels ist laut
    const wach = S.enemies.some(function (e) { return e.wach; });
    if (wach !== !!Q.wach) { Q.wach = wach; SP.audio.music(wach ? 'boss' : 'menu'); }
    if (Q.alte && Q.alte.dead && !S.over) sieg();
  };
  G.TER.schein = { step: function () {} };   // Lichthof des Schiffs, nur Bild
  G.TER.nadel = {
    step: function (b, dt) { b.y += 50 * dt; if (b.y - b.r > V.H + 20) b.dead = true; },
    hit: function (b, x, y, r) { const dx = x - b.x, dy = y - b.y, q = b.r * 0.9 + r; return dx * dx + dy * dy < q * q; },
    push: function (b, p) {
      let dx = p.x - b.x; const dy = p.y - b.y, q = b.r * 0.9 + 9; if (dx * dx + dy * dy >= q * q) return false;
      if (p.y >= V.H - V.bot - 1 && Math.abs(dx) < 4) dx = b.x > W / 2 ? -4 : 4;   // am unteren Rand zur Mitte
      const d = Math.sqrt(dx * dx + dy * dy) || 1; p.x = b.x + dx / d * q; p.y = b.y + dy / d * q; return true;
    }
  };
  /* ---------- Vorspann ---------- */
  /* Ein fremder Jäger fliegt feuernd ins Dunkel, trifft einen Schläfer, der erwacht und zerreißt ihn; dann ist wieder Stille. Alles nur Bild und Ton: Riese,
     Schüsse und Trümmer liegen hier und nicht bei den Gegnern, das eigene Schiff wartet unten und kann sich bewegen. Gezeichnet in js/gfx/koloss.js. */
  function vorspann(q) {
    const e = koloss('schlaefer', q.x * W, q.y, 0, 0); e.ph = 0;
    return { kind: 'vorspann', frei: true, t: 0, e: e, x: W * 0.2, y: V.H + 60, bank: 0, tot: false, nt: q.feuer, n: 0, schuss: [], teile: [], blitz: 0, krallen: 0, schiff: G.S.shipId === 'falke' ? 'phantom' : 'falke' };
  }
  G.TER.vorspann = {
    step: function (b, dt) {
      const S = G.S, q = S.L.vorspann, e = b.e, t0 = b.t, t = b.t += dt, da = function (k) { return t0 < q[k] && t >= q[k]; };
      S.p.ty = Math.max(S.p.ty, V.H * 0.68); b.blitz = Math.max(0, b.blitz - 2.2 * dt); b.krallen = Math.max(0, b.krallen - dt);
      if (da('feuer') && q.text) S.banner = { txt: q.text, life: q.ende - q.feuer, px: 15, y: (S.p.y - 54) / V.H };
      if (!b.tot && t > q.flug) {
        const u = cap((t - q.flug) / (q.schlag - q.flug), 0, 1), s = 1 - (1 - u) * (1 - u), flieht = cap((t - q.weckt) / (q.schlag - q.weckt), 0, 1), x = W * (0.2 + 0.2 * s + 0.02 * Math.sin(t * 5) + 0.24 * flieht * flieht);
        b.bank += (cap((x - b.x) / dt / 160, -1, 1) - b.bank) * Math.min(1, dt * 10); b.x = x; b.y = V.H + 60 - (V.H * 0.44 + 60) * s;
        while (b.nt <= t) {
          b.nt += 0.085; const seite = b.n++ % 2 ? 7 : -7, a = Math.atan2(e.y - b.y, e.x - b.x) + 0.09 * Math.sin(b.n * 1.9);
          b.schuss.push({ x: b.x + seite, y: b.y - 14, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720 }); SP.audio.play('shotRifle', { vol: 0.7 });
        }
      }
      for (const s of b.schuss) {
        s.x += s.vx * dt; s.y += s.vy * dt; const dx = s.x - e.x, dy = s.y - e.y;
        if (dx * dx + dy * dy < e.r * e.r * 0.8) { s.weg = true; b.blitz = 1; e.reiz = Math.min(0.95, e.reiz + 0.16); FX.ring(s.x, s.y, 14, '#ffd08a', 0.2); if (!b.wund) { b.wund = true; SP.audio.play('unruhe'); } SP.audio.play('hit'); } else if (s.y < -20) s.weg = true;
      }
      b.schuss = b.schuss.filter(function (s) { return !s.weg; });
      if (da('weckt')) { e.wach = true; e.reiz = 1; aufschrei(e); }
      if (da('tell')) e.tell = { t: 0, T: q.schlag - q.tell };
      if (e.tell) e.tell.t += dt;
      if (da('schlag')) {
        b.tot = true; b.krallen = 0.4; e.tell = null; S.shake = Math.max(S.shake, 12); SP.audio.play('playerBoom'); FX.boom(b.x, b.y, '#ffb84d', 3, 18, { fire: true, extra: 14 });
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4, v = 60 + 34 * (i % 3); b.teile.push({ i: i, x: b.x + Math.cos(a) * 6, y: b.y + Math.sin(a) * 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 20, rot: 0, vr: (i % 2 ? 1 : -1) * (2.5 + i * 0.7), t: 0 }); }
      }
      if (da('still')) { e.wach = false; SP.audio.play('seufzer'); }
      e.wut += ((e.wach ? 1 : 0) - e.wut) * Math.min(1, dt * (e.wach ? 7 : 3)); if (t > q.still) e.reiz = Math.max(0, e.reiz - 0.9 * dt);
      for (const s of b.teile) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt; s.vx *= 1 - 0.8 * dt; s.vy += (45 - s.vy) * 0.8 * dt; }
      if (t >= q.ende) b.dead = true;
    }
  };

  /* Glimmer: ziehen ihren Weg; einem Licht, das ihnen nahe kommt, schließen sie sich an. Wer durch Mauern führt (zug), bleibt auf seinem Weg. */
  G.TER.glimmer = {
    step: function (b, dt) {
      const S = G.S, p = S.p, Q = S.schl, w = b.weg; b.t += dt;
      if (!b.zug && !b.treu && Q && Q.licht && (b.x - p.x) * (b.x - p.x) + (b.y - p.y) * (b.y - p.y) < 105 * 105) b.treu = true;
      if (b.treu && Q && !Q.licht && Q.fin < 0) { b.dead = true; return; }
      if (b.treu) { const k = Math.min(1, dt * 3.5); b.x += (p.x - b.x) * k; b.y += (p.y - 8 - b.y) * k; return; }
      let i = 0; while (i < w.length - 2 && b.t > w[i + 1][0]) i++;
      const f = cap((b.t - w[i][0]) / (w[i + 1][0] - w[i][0]), 0, 1), s = f * f * (3 - 2 * f);
      const h = w[i][2] + (w[i + 1][2] - w[i][2]) * (b.zug ? f : s);
      b.x = (w[i][1] + (w[i + 1][1] - w[i][1]) * s) * W; b.y = b.zug ? 45 * (S.t - Q.ab - h) - 70 : h * V.H;
      if (b.t > w[w.length - 1][0]) b.dead = true;
    }
  };
  /* Wrack mit brennender Lampe: treibt ruhig voraus, umgeht die Riesen, die ihm Platz machen, und findet durch die Öffnungen der Mauern */
  G.TER.wrack = {
    step: function (b, dt) {
      b.t += dt; const weg = b.t > K.treibt, y = V.H * (0.5 + 0.05 * Math.sin(b.t * 0.5)); let x = W * (0.5 + 0.22 * Math.sin(b.t * 0.23 - 1.1)), v = 40, hoch = 0, m = null;
      for (const o of G.S.ter) if (o.pl && o.w.offen && o.y < b.y + 20 && o.y > b.y - 230 && (!m || o.y > m.y)) m = o;   // die nächste Mauer voraus
      if (m) { x = (m.w.offen[0] + m.w.offen.length / 2) * W / m.pl.length; v = 90; if (Math.abs(x - b.x) > 30 && b.y - m.y < 60) hoch = 60; }
      for (const e of G.S.enemies) if (e.def.koloss) { const dx = b.x - e.x, dy = b.y - e.y, d = Math.sqrt(dx * dx + dy * dy) || 1, q = e.r + 34 - d; if (q > 0) { b.x += dx / d * Math.min(q, 60 * dt); b.y += dy / d * Math.min(q, 60 * dt); } }
      b.y += hoch ? hoch * dt : weg ? -60 * dt : cap(y - b.y, -48 * dt, 30 * dt); b.x += cap(x - b.x, -v * dt, v * dt); if (b.y < -60) b.dead = true;
    }
  };

  /* ---------- Reizen, wecken, beruhigen ---------- */
  function aufschrei(e) { FX.ring(e.x, e.y, e.r * 2.6, K.farbe.wach, 0.55, { lw: 4 }); FX.ring(e.x, e.y, e.r * 1.5, '#ffffff', 0.3); G.S.shake = Math.max(G.S.shake, 9); SP.audio.play('bossWarn'); }
  function wecken(e) {
    const S = G.S;
    if (e.wach) { e.still = 0; return; }
    e.wach = true; e.still = 0; e.reiz = 1; e.at = 1.1; e.ruhe = 0; e.weckT = S.t; S.schl.geweckt = true;
    aufschrei(e);
    for (const o of S.enemies) if (o !== e && o.def.koloss && !o.dead && !o.wach) { const dx = o.x - e.x, dy = o.y - e.y; if (dx * dx + dy * dy < K.nachbar * K.nachbar) reizen(o, K.schreck); }
  }
  function reizen(e, n) {
    if (e.wach) { e.still = 0; return; }
    e.still = 0; e.reiz += n; if (e.reiz >= 1) { wecken(e); return; }
    const st = Math.floor(e.reiz * 5); if (st > e.stufe) { e.stufe = st; SP.audio.play('unruhe', { k: 0.8 + 0.6 * e.reiz, vol: 0.5 + 0.5 * e.reiz }); }   // der Ton zieht mit der Unruhe an
  }
  /* Jeder Schaden (Aufruf aus damage in combat.js): weckt */
  sys.kolossTreffer = function (e, d) { if (!G.S.over) wecken(e); return d; };

  /* ---------- Verhalten ---------- */
  G.AI.koloss = function (e, dt) {
    const S = G.S, Q = S.schl, p = S.p;
    if (!Q) return;
    if (e.art === 'alte') Q.alte = e;
    const sichtbar = e.y > -e.r;
    if (Q.laut && sichtbar && !S.over) reizen(e, K.laerm * dt);
    else if (!Q.laut) {
      e.still += dt;
      if (e.wach) { if (e.still > K.still) { e.wach = false; e.reiz = 0.75; e.tell = null; e.jagd = 0; } }
      else if (e.still > 0.6) { e.reiz = Math.max(0, e.reiz - K.abklingen * dt); if (e.stufe && e.reiz < (e.stufe - 1) / 5 + 0.02) { e.stufe = Math.floor(e.reiz * 5); if (!e.stufe) SP.audio.play('seufzer'); } }
    }
    if (e.rempT > 0) e.rempT -= dt;
    e.wut += ((e.wach ? 1 : 0) - e.wut) * Math.min(1, dt * 4);
    if (e.wach && !S.over) { toben(e, dt); teile(e); }
    else { ziehen(e, dt, Q); }
    if (Q.fin < 0 && (e.y > V.H + 170 || e.x < -260 || e.x > W + 260 || (e.y < -220 && e.t > 4))) { e.dead = true; e.gone = true; }
  };
  function ziehen(e, dt, Q) {
    if (e.art === 'alte') { alte(e, dt, Q); return; }
    /* Lampen in der Nähe: seitlich ausweichen, danach langsam zurück */
    let s = 0;
    for (const l of Q.lampen) { const dx = e.x - l.x, dy = e.y - l.y, m = K.licht + e.r, d = Math.sqrt(dx * dx + dy * dy); if (d < m) s += (Math.abs(dx) < 6 ? (e.x < W / 2 ? -1 : 1) : Math.sign(dx)) * Math.min(1, (m - d) / 60); }
    const alt = e.aus; if (s) e.aus = cap(e.aus + cap(s, -1, 1) * K.weg * dt, -K.weit, K.weit); else e.aus -= cap(e.aus, -14 * dt, 14 * dt);
    e.x += e.vx * dt + e.aus - alt; e.y += e.vy * dt;
    if (e.art === 'zieher') { const a = Math.atan2(e.vy, e.vx + (e.aus - alt) / Math.max(dt, 1e-4) * 0.35), d = Math.atan2(Math.sin(a - e.dreh), Math.cos(a - e.dreh)); e.dreh += cap(d, -0.9 * dt, 0.9 * dt); teile(e); }
  }
  /* Die Alte sinkt vor das Schiff und bleibt. Ruhe weckt sie sanft: mit Licht schnell, im Dunkeln langsam. */
  function alte(e, dt, Q) {
    const S = G.S, p = S.p, ziel = Math.max(120, V.H * 0.22);
    if (e.y < ziel) { e.y = Math.min(ziel, e.y + e.vy * dt); return; }
    if (S.over || p.dead || Q.laut || e.reiz > 0.35) return;
    e.ruhe = Math.min(1, e.ruhe + dt * (Q.licht && p.y - e.y < V.H * 0.75 ? K.alteLicht : K.alteDunkel));
    if (e.ruhe >= 1) sieg();
  }
  function sieg() {
    const S = G.S, Q = S.schl; if (S.over) return;
    S.over = 'win'; S.overT = K.ende; Q.fin = 0; S.eb.length = 0; S.ebeams.length = S.efronts.length = 0; SP.audio.music('menu'); SP.audio.play('reflect', { vol: 0.5, k: 0.6 });
    if (!Q.geweckt && S.L.friede) { S.credits += S.L.friede; Q.friede = S.L.friede; }   // vor dem Nachspiel: Niemand ist erwacht
    for (const e of S.enemies) { e.wach = false; e.reiz = 0; e.tell = null; e.jagd = 0; }
    [[-0.34, 0.95, 26], [1.34, 1.08, -26], [0.2, 1.3, 0], [0.8, 1.36, 0]].forEach(function (q, i) { const e = sys.kolossRein(i < 2 ? 'zieher' : 'schleier', q[0] * W, q[1] * V.H, q[2], -100); e.gast = true; });
    for (let i = 0; i < 3; i++) S.ter.push({ kind: 'glimmer', t: 0, weg: [[0, 0.2 + 0.3 * i, 1.1], [9, 0.5, 0.5]], x: (0.2 + 0.3 * i) * W, y: V.H * 1.1, treu: true, frei: true });
  }
  /* Schluss: Die Alte hebt sich und gibt den Weg frei, die Herde steigt mit dem Schiff auf. */
  function finale(dt) {
    const S = G.S, Q = S.schl, p = S.p; Q.fin += dt; Q.licht = S.weapons.some(function (w) { return w.on && sys.leuchtet(w); }); Q.lampen.length = 0;
    if (Q.fin > 1.6 && !Q.text) { Q.text = 1; S.banner = { txt: 'YOU MADE IT THROUGH', life: 3, zwei: Q.friede ? 'Nobody woke up · +' + SP.flugblatt.zahl(Q.friede) : '' }; }
    for (const e of S.enemies) if (e.def.koloss && e.art === 'alte') e.y -= 74 * dt * Math.min(1, Q.fin);
    if (S.overT < 1.3 && !p.dead) { Q.v = (Q.v || 40) + 1500 * dt; Q.y = (Q.y === undefined ? p.y : Q.y) - Q.v * dt; p.y = p.ty = Q.y; }   // Ausflug wie nach einer Etappe
  }
  sys.schleichAus = function () { const S = G.S, Q = S.schl; if (Q && Q.y !== undefined) S.p.y = Q.y; };

  /* ---------- Angriffe der Wachen ---------- */
  const A = K.angriff;
  function schuss(e, x, y, a, v) { sys.eShot(x, y, a, v || A.tempo, { dmg: A.schuss, r: 5.5, color: K.farbe.wach, look: 'schwer', hit: { push: 0.7 } }); }
  function ring(e, n, dreh, v) { for (let i = 0; i < n; i++) { const a = dreh + i / n * TAU; schuss(e, e.x + Math.cos(a) * e.r * 0.8, e.y + Math.sin(a) * e.r * 0.8, a, v); } }
  function faeden(e, n) {   // Fäden senkrecht nach unten: einer auf das Schiff, die übrigen daneben
    const p = G.S.p, w = sys.ansage(null, A.vor, 'voll');
    for (let i = 0; i < n; i++) { const x = cap(p.x + (i - (n - 1) / 2) * 92, 12, W - 12); sys.eBeam({ style: 'thread', color: K.farbe.wach, half: 9, warn: w, fire: 0.45, dmg: A.faden, hit: { push: 1.2 }, src: e, x: x, y: Math.max(0, e.y), a: Math.PI / 2, len: V.H + 60 }); }
  }
  function toben(e, dt) {
    const S = G.S, p = S.p;
    if (e.jagd > 0) {   // Zieher stürzt die angesagte Bahn entlang
      e.jagd -= dt; e.x += Math.cos(e.dreh) * A.jagd * dt; e.y += Math.sin(e.dreh) * A.jagd * dt;
      if (e.jagd <= 0) e.at = 1; return;
    }
    if (e.tell) {
      e.tell.t += dt; if (e.tell.folgt && e.tell.t < e.tell.T * 0.6) wende(e, dt, 5);
      if (e.tell.t >= e.tell.T) { const f = e.tell.fn; e.tell = null; f(); }
      return;
    }
    if (e.art === 'zieher') { wende(e, dt, 2.2); const q = 80; e.x += cap(W / 2 - e.x, -q * dt, q * dt); e.y += cap(V.H * 0.24 - e.y, -q * dt, q * dt); }
    else if (e.art === 'alte') { const z = Math.max(120, V.H * 0.22); if (e.y < z) e.y += 60 * dt; }
    else { e.y += cap(V.H * 0.26 - e.y, -60 * dt, 34 * dt); e.x += cap(p.x + 90 * Math.sin(e.t * 0.7 + e.ph) - e.x, -36 * dt, 36 * dt); }   // folgt dem Schiff
    if (p.dead || e.y < 10 || (e.at -= dt) > 0) return;
    e.at = A.alle[e.art]; const nr = e.nr++, T = sys.ansage(null, A.vor), sag = function (fn, folgt, t) { e.tell = { t: 0, T: t || T, fn: fn, folgt: !!folgt }; };
    if (e.art === 'zieher') {
      if (nr % 2) sag(function () { for (let i = -3; i <= 3; i++) schuss(e, e.x + Math.cos(e.dreh) * 60, e.y + Math.sin(e.dreh) * 60, e.dreh + i * 0.17); }, true);
      else {
        const v = sys.ansage(null, A.vor, 'voll'); sag(function () { e.jagd = A.jagdZeit; }, true, v);
        sys.eBeam({ style: 'mark', color: K.farbe.wach, half: 30, warn: v, fire: 0, len: A.jagd * A.jagdZeit + 80, src: e, x: e.x, y: e.y, a: e.dreh, at: function (b) { if (!e.tell) return false; b.x = e.x; b.y = e.y; b.a = e.dreh; } });
      }
    } else if (e.art === 'schlaefer') sag(function () { ring(e, 18, nr * 0.17, 150); e.zwei = 0.45; });
    else if (e.art === 'schleier') { faeden(e, 3); sag(function () { const a = sys.aimFrom(e.x, e.y); for (let i = -1; i <= 1; i++) schuss(e, e.x, e.y + 20, a + i * 0.22, 190); }); }
    else if (nr % 3 === 0) sag(function () { ring(e, 26, nr * 0.11, 165); });
    else if (nr % 3 === 1) { faeden(e, 4); sag(function () {}); }
    else sag(function () { for (let k = -1; k <= 1; k++) { const x = e.x + k * 130, a = Math.atan2(p.y - e.y, p.x - x); for (let i = -2; i <= 2; i++) schuss(e, x, e.y + 20, a + i * 0.2, 185); } });
  }
  function wende(e, dt, v) { const p = G.S.p, a = Math.atan2(p.y - e.y, p.x - e.x), d = Math.atan2(Math.sin(a - e.dreh), Math.cos(a - e.dreh)); e.dreh += cap(d, -v * dt, v * dt); }

  /* ---------- Berührung (Aufruf aus updateEnemies) ---------- */
  sys.kolossNah = function (e, dt) {
    const S = G.S, p = S.p, Q = S.schl; if (p.dead || S.over || !Q || !e.hits) return;
    if (e.zwei > 0 && (e.zwei -= dt) <= 0 && e.wach) ring(e, 18, e.nr * 0.17, 150);
    let tief = 0, rand = -1e9, nx = 0, ny = 1; const r = 9 * SP.SIZE.ship;
    for (const h of e.hits) { const dx = p.x - e.x - h[0], dy = p.y - e.y - h[1], l = Math.sqrt(dx * dx + dy * dy), d = h[2] + r - l; if (d > rand) rand = d; if (d > tief) { tief = d; if (l > 1) { nx = dx / l; ny = dy / l; } } }
    if (p.skill === 'phase') return;
    const mild = Q.licht ? K.mild : 1;
    if (!e.wach && rand > -K.nah) { const v = Math.sqrt(p.vx * p.vx + p.vy * p.vy); if (v > K.leise) reizen(e, K.hektik * mild * dt * Math.min(1.5, v / K.leise - 1) * Math.min(1, 1 + rand / K.nah)); }   // Hast dicht daneben
    if (!(tief > 0)) return;
    if (e.wach) { sys.rammen(e, dt); return; }   // wie jeder mittlere Gegner: Abprall (rammen.js)
    if (e.rempT <= 0) { e.rempT = K.rempelTakt; FX.ring(p.x - nx * 8, p.y - ny * 8, 18, K.farbe.unruhig, 0.3); reizen(e, K.rempler * mild); }
    /* Ruhige schieben sanft beiseite: kein Schaden. Am unteren Rand geht es zur Seite, damit niemand festhängt. */
    if (ny > 0 && p.y >= V.H - V.bot - 1) { ny = 0; nx = nx < 0 ? -1 : 1; if (p.x < 40) nx = 1; else if (p.x > W - 40) nx = -1; }
    const m = Math.min(tief, K.stups * dt), x = cap(p.x + nx * m, 14, W - 14), y = cap(p.y + ny * m, 50, V.H - V.bot);
    if (sys.terrainHit(x, y, 9)) return;
    p.tx = cap(p.tx + x - p.x, 14, W - 14); p.ty = cap(p.ty + y - p.y, 50, V.H - V.bot); p.x = x; p.y = y;
    const v = p.vx * nx + p.vy * ny; if (v < 0) { p.vx -= v * nx; p.vy -= v * ny; }
  };
})();
