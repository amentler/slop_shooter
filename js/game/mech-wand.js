/* Geschosswand (Werte: SP.MECH.wand): eine lückenlose Wand über die ganze Breite, der niemand ausweichen kann. Zwei Arten:
     Stufe 1, Geschosse: Nur eine aufgeladene Welle (Schockwelle und Verwandte) öffnet sie, und nur aus der Nähe: Sie reißt dort, wo das Schiff beim Auslösen fliegt, eine Lücke der
       Breite luecke. Zu früh ausgelöst verpufft sie. Die Wand treibt zur Seite, die Lücke mit ihr: Wer früh auslöst, muss mitsteuern.
     Stufe 2, Felsbrocken: langsamer, mehrere Reihen. In jeder hat ein großer Brocken Risse und zerbricht unter Beschuss; der nächste liegt auf der anderen Seite.
     Wer sie geschlossen trifft, verliert einmal je Wand schaden (Anteil von Hülle und Schild, eigene Treffergrenze) und wird gestoßen; der Rest der Wand löst sich dabei auf.
     Sie kommt nur, wenn eine Waffe an Bord sie öffnen kann (sys.wandOeffner, sys.wandBrecher), sonst fällt der Baustein still aus.
     Die Ansage der Geschosse dauert so lange, dass die langsamste dieser Waffen neu laden kann, auch wenn sie gerade abgefeuert wurde (sys.wandAnsage).
     Im Bosskampf (Zeile mit boss:) breitet sich die Geschosswand vom Boss her aus, und er beginnt keinen anderen Angriff, bis sie vorbei ist.
   b = { w, t, warn, y, da: steht, aus: aufgelöst, vom: Boss oder null, y0: Höhe beim Entstehen, tr: Drift, bau: Rest des Ausbreitens in s, luecke: { x, b: Breite, t } oder null,
     felder: Reihen aus Fels [{ y, cx: Mitte des Risses, l: [{ x, dy, r, v }], e: der große Brocken }] }; am Geschoss: wand = b, neben, linker = Nachbarn, daT = zuletzt gesehen */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, M = SP.MECH.wand, K = SP.SIZE.ship, N = Math.ceil(W / M.abstand) + 2, SCHRITT = W / (N - 2), RING = N * SCHRITT, GRUEN = '#8dffc0';
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- Waffen, die sie öffnen ---------- */
  /* Wellen nach vorn, die weit genug reichen und Geschosse löschen (nur aufgeladene tun das: f.tier in fronts.js) */
  const oeffnet = function (w) { return w.charge && w.form === 'front' && w.tier > 0 && !w.fern && !w.co && w.reach >= M.reicht && Math.abs(w.dir || 0) < 30; };
  sys.wandOeffner = function () { return G.S.weapons.filter(oeffnet); };
  /* Für die Felswand genügt alles, was nach vorn Schaden macht */
  sys.wandBrecher = function () { return G.S.weapons.filter(function (w) { return w.dmg > 0 && w.form !== 'aura' && !w.co && Math.abs(w.dir || 0) < 30; }); };
  /* Sekunden Ansage: nie unter warn; dazu zählt, was die Wand von der Höhe y0 bis kurz vor den Startplatz des Schiffs fliegt */
  sys.wandAnsage = function (l, tempo, y0) {
    const kraft = SP.ENERGY.WEAPON_MIN + (1 - SP.ENERGY.WEAPON_MIN) * Math.min(1, G.S.p.pf === undefined ? 1 : G.S.p.pf), lade = l.reduce(function (n, w) { return Math.max(n, 1 / w.rate); }, 0) / kraft;
    return Math.max(M.stufen[1].warn, lade + M.reserve - (V.H - V.bot - 82 - M.vor - (y0 || 0)) / tempo);
  };

  G.TER.wand = {
    start: function (d) {
      const S = G.S, w = sys.mechWerte(d), fels = !!w.reihen, l = fels ? sys.wandBrecher() : sys.wandOeffner(), vom = d.boss !== undefined && !fels ? S.boss : null; if (!l.length) { S.banner = null; return; }
      const warn = fels ? w.warn : sys.wandAnsage(l, w.tempo, vom ? 263 : 0); S.banner = { txt: w.txt, zwei: w.hinweis, life: cap(warn, 2, 3), warn: true };
      S.ter.push({ kind: 'wand', w: w, t: 0, warn: warn, y: -8, da: false, aus: false, vom: vom, y0: -8, tr: 0, bau: 0, luecke: null, felder: fels ? reihen(w) : null }); SP.audio.play('bossWarn', { vol: 0.5 });
    },
    step: function (b, dt) {
      const S = G.S; b.t += dt; if (b.vom && b.vom.dead || S.over === 'win') { b.dead = true; aufloesen(b); return; }
      if (b.vom && b.t > b.warn - 1) ruhe(b.vom);
      if (b.t < b.warn || (b.vom && !b.da && b.t < b.warn + 3 && beschaeftigt(b.vom))) return;
      if (b.felder) { fels(b, dt); return; }
      if (!b.da) { stellen(b); return; }
      let n = 0; if (b.bau > 0) ausbreiten(b, dt); if (S.halt > 0) dt = 0;
      for (const q of S.eb) if (q.wand === b && !q.dead) { q.daT = S.t; if (!(b.bau > 0)) b.y = q.y; if (q.x > W + SCHRITT) q.x -= RING; else if (q.x < -SCHRITT) q.x += RING; n++; }
      if (!n) { b.dead = true; return; }
      if (b.luecke) { b.luecke.t += dt; b.luecke.x += b.tr * dt; }
      if (sys.auto() && !b.luecke) for (const w of sys.wandOeffner()) if (w.ready && sys.wandNah(b, w) && S.p.y - b.y < 90) w.trig = true;   // Messpilot und Zeitraffer lösen selbst aus
    },
    hit: function (b, x, y, r) {   // Fels hält Schüsse und Strahlen auf, der rissige Brocken ist ein Gegner und nimmt sie selbst
      if (!b.felder || b.aus) return false;
      for (const f of b.felder) if (Math.abs(y - f.y) < 45 + r) for (const q of f.l) { const dx = x - q.x, dy = y - f.y - q.dy, rr = q.r * G.ROCK_HIT + r; if (dx * dx + dy * dy < rr * rr) return true; }
      return false;
    }
  };

  /* ---------- Boss ---------- */
  const beschaeftigt = function (e) { return !e.arr || e.st > 0 || (e.sg && e.sg.los > 0) || G.S.ebeams.some(function (q) { return q.fire > 0; }); };
  function ruhe(e) { ['t1', 't2', 't3', 't4'].forEach(function (t) { if (e[t] !== undefined) e[t] = Math.max(e[t], 0.7); }); if (e.sg) e.sg.t = Math.max(e.sg.t, 1.5); }

  /* ---------- Geschosse ---------- */
  function stellen(b) {
    const S = G.S, voll = S.st.hull + S.maxShield, l = []; b.da = true; S.wer = b.w.wer; b.tr = S.p.x < W / 2 ? b.w.drift : -b.w.drift;   // treibt zur Mitte: Die Lücke bleibt im Feld
    if (b.vom) { b.von = [b.vom.x, b.vom.y]; b.y0 = b.y = cap(b.vom.y + 40, -8, Math.max(-8, S.p.y - M.platz)); b.bau = M.form; FX.ring(b.vom.x, b.vom.y, 110, '#ff4fd8', 0.5); SP.audio.play('boom', { vol: 0.5, k: 0.7 }); }
    for (let i = 0; i < N; i++) {
      const q = sys.eShot((i - 1) * SCHRITT, b.y0, Math.PI / 2, 60, { r: M.r, color: '#ff4fd8' });
      q.vx = b.bau ? 0 : b.tr; q.vy = b.bau ? 0 : b.w.tempo; q.dmg = voll * b.w.schaden; q.grenze = M.grenze; q.wand = b; q.matt = true; q.daT = S.t; q.ziel = q.x; l.push(q);
    }
    l.forEach(function (q, i) { q.neben = l[(i + 1) % N]; q.neben.linker = q; });
    if (b.bau) ausbreiten(b, 0);
  }
  /* Vom Boss zu beiden Seiten: Bis alle an ihrem Platz sind, steht die Reihe */
  function ausbreiten(b, dt) {
    b.bau = Math.max(0, b.bau - dt); const u = 1 - b.bau / M.form, k = 1 - (1 - u) * (1 - u);
    for (const q of G.S.eb) if (q.wand === b) { q.x = b.von[0] + (q.ziel - b.von[0]) * k; q.y = b.von[1] + (b.y0 - b.von[1]) * k; if (!b.bau) { q.vx = b.tr; q.vy = b.w.tempo; } }
  }
  const mitteVor = function (x) { return cap(x, M.luecke / 2, W - M.luecke / 2); };   // am Rand liegt die Lücke ganz im Feld
  /* Öffnete die Waffe w die Wand, wenn man jetzt auslöst? (Anzeige und Messpilot) */
  sys.wandNah = function (b, w) { const p = G.S.p, d = p.y + (w.my || 0) * K - b.y, t = Math.max(0, d) / (w.speed * 1.2 + b.w.tempo); return b.y < p.y && d - b.w.tempo * t <= M.weit; };
  /* Die Welle f erreicht die Wand (Aufruf aus updateFronts): nah genug reißt sie eine Lücke, sonst verpufft sie. Entschieden wird je Welle und Wand einmal. */
  sys.wandRiss = function (f) {
    const S = G.S, p = S.p; if (f.echo !== undefined || !oeffnet(f.w)) return;
    for (const b of S.ter) {
      if (b.kind !== 'wand' || b.felder || !b.da || b.aus || b.bau > 0 || b.y > p.y + 4 || f.wandB === b) continue;
      const d = f.y - b.y; if (f.r < d) continue;
      f.wandB = b; if (b.luecke && b.luecke.t < 1) continue;   // Folgewellen derselben Salve
      if (d > M.weit) { if (!b.luecke) { FX.text(p.x, p.y - 44, 'TOO EARLY', '#ffd23d', true); SP.audio.play('error', { vol: 0.5 }); } continue; }
      const x = mitteVor(f.x - (f.w.mx || 0) * K), halb = M.luecke / 2 + M.r * SP.SIZE.foeShot; let n = 0; b.luecke = { x: x, b: M.luecke, t: 0 };
      S.eb = S.eb.filter(function (q) { if (q.wand !== b || Math.abs(q.x - x) >= halb) return true; if (n++ % 2 === 0) FX.pop(q.x, q.y, q.color); q.dead = true; return false; });
      SP.audio.play('reflect', { vol: 0.7 });
    }
  };

  /* ---------- Fels ---------- */
  /* Reihen aus Brocken: der große mit den Rissen nahe der Spalte des Schiffs, in der nächsten Reihe auf der anderen Seite. Links und rechts davon dicht an dicht die festen. */
  function reihen(w) {
    const S = G.S, halb = w.riss / 2, l = [], fern = function () { return w.versatz[0] + (w.versatz[1] - w.versatz[0]) * SP.rng(); }; let x = S.p.x + (SP.rng() < 0.5 ? -1 : 1) * (30 + 50 * SP.rng());
    for (let i = 0; i < w.reihen; i++) {
      x = cap(x, halb + 14, W - halb - 14); const f = { y: -60 - i * w.weg, cx: x, l: [], e: null };
      [[0, x - halb], [x + halb, W]].forEach(function (s) {
        const n = Math.ceil((s[1] - s[0]) / w.stein), br = (s[1] - s[0]) / n;
        for (let k = 0; k < n; k++) f.l.push({ x: s[0] + (k + 0.5) * br, dy: (k % 2 ? 1 : -1) * Math.min(5, br * 0.1), r: Math.max(12, br * 0.56), v: Math.floor(SP.rng() * 4) });
      });
      l.push(f); x += x < W / 2 ? fern() : -fern();
    }
    return l;
  }
  function fels(b, dt) {
    const S = G.S, p = S.p, w = b.w; b.da = true;
    for (const f of b.felder) {
      f.y += w.tempo * dt;
      if (!f.e && f.y > -50) {
        const e = f.e = sys.spawnEnemy('meteor', f.cx, f.y); e.def = Object.assign({}, e.def, { name: 'Cracked Asteroid', ai: 'wandfels', mech: true, credits: 14, nah: function () { /* Berührung: beruehrt() */ } });
        e.hp = e.maxhp = w.hp * S.L.hpMul; e.r = e.R = w.riss / 2 - 2; e.z = 1; e.v = 1; e.spin = 0; e.zu = true; e.fels = b;
      }
      if (f.e && !f.e.dead) { f.e.x = f.cx; f.e.y = f.y; f.e.mvx = 0; f.e.mvy = w.tempo; f.e.zu = f.y < 10; if (f.y > V.H + 60) f.e.dead = f.e.gone = true; }
      if (!b.aus) beruehrt(b, f, p);
    }
    b.y = b.felder[0].y; b.felder = b.felder.filter(function (f) { return f.y < V.H + 60; });
    if (!b.felder.length || b.aus) b.dead = true;
  }
  G.AI.wandfels = function () { /* bewegt wird er in fels() */ };
  /* Liegt das Schiff an einem Brocken dieser Reihe? */
  function beruehrt(b, f, p) {
    const S = G.S; if (Math.abs(p.y - f.y) > 70 || p.dead || S.over || p.skill === 'phase') return;
    const am = function (x, y, r) { const dx = p.x - x, dy = p.y - y, rr = r * G.ROCK_HIT + 8; return dx * dx + dy * dy < rr * rr; }, offen = !f.e || f.e.dead;
    if (p.skill === 'schild') {   // der Schutzimpuls zertrümmert, was er berührt
      f.l = f.l.filter(function (q) { if (!am(q.x, f.y + q.dy, q.r + 14)) return true; FX.boom(q.x, f.y + q.dy, '#9fb0cf', 1, 14, { rock: true, quiet: true }); return false; });
      if (!offen && am(f.cx, f.y, f.e.r + 14)) sys.kill(f.e); return;
    }
    if (geschuetzt(p) || !(f.l.some(function (q) { return am(q.x, f.y + q.dy, q.r); }) || (!offen && am(f.cx, f.y, f.e.r)))) return;
    aufloesen(b); S.wer = b.w.wer; wirkung(p, function () { sys.hurt((S.st.hull + S.maxShield) * b.w.schaden, { vx: 0, vy: 1, wer: b.w.wer, grenze: M.grenze }, 0, 1); });
  }

  /* ---------- Der eine Treffer ---------- */
  /* Schutz nach einem Zusammenstoß oder einer Betäubung gilt, die kurze Schonzeit nach einem gewöhnlichen Treffer (hitT) nicht: Mit ihr käme man umsonst hindurch */
  const geschuetzt = function (p) { return p.inv > Math.max(0, p.hitT) + 1e-6; };
  /* f teilt den Schaden aus. War er echt: voller Stoß samt Sperre, auch kurz nach einem anderen, danach schutz Sekunden Ruhe */
  function wirkung(p, f) {
    const vor = p.hull + p.shield, inv = p.inv, eff = p.effT; if (!geschuetzt(p)) p.inv = 0; p.effT = 0; f();
    if (p.hull + p.shield >= vor && !p.dead) { p.inv = Math.max(p.inv, inv); p.effT = Math.max(p.effT, eff); return false; }
    if (!p.dead) { p.inv = Math.max(p.inv, M.schutz); sys.stossGefuehl(2, p.x, p.y - 10, 0, 1); SP.audio.play('boomBig', { vol: 0.8 }); } G.S.shake = Math.max(G.S.shake, 14);
    return true;
  }
  /* Was von der Wand noch steht, zerfällt */
  function aufloesen(b) {
    if (b.aus) return; b.aus = true; let n = 0;
    for (const o of G.S.eb) if (o.wand === b && !o.dead) { o.dead = true; if (n++ % 4 === 0) FX.pop(o.x, o.y, o.color); }
    if (b.felder) for (const f of b.felder) { f.l.forEach(function (q, i) { if (i % 2 === 0) FX.boom(q.x, f.y + q.dy, '#9fb0cf', 1, 14, { rock: true, quiet: true }); }); if (f.e && !f.e.dead) { f.e.dead = f.e.gone = true; FX.boom(f.cx, f.y, '#ffb27a', 2, 30, { rock: true, quiet: true }); } }
  }
  const einschlag = sys.einschlag;
  sys.einschlag = function (q, bx, by) {
    const b = q.wand, p = G.S.p; if (!b) { einschlag(q, bx, by); return; }
    if (b.aus) { q.dead = true; return; }
    const dx = q.x - p.x, dy = q.y - p.y; if (dx * dx + dy * dy > 3600) return;
    if (wirkung(p, function () { einschlag(q, bx, by); })) aufloesen(b);
  };

  /* ---------- Simulations-Pilot: vor den Riss, mit der Lücke ---------- */
  const kosten = sys.umfeldCost, ziel = sys.umfeldZiel;
  const wegX = function (b, y) { if (b.kind !== 'wand' || b.aus) return null; if (!b.felder) return b.luecke && b.y < y + 10 ? b.luecke.x : null; for (const f of b.felder) if (f.y < y + 40) return f.cx; return null; };
  sys.umfeldCost = function (x, y, wach) { let c = kosten(x, y, wach); for (const b of G.S.ter) { const m = wegX(b, G.S.p.y); if (m !== null) { const d = Math.abs(x - m), nah = G.S.p.y - b.y < (wach ? 260 : 140); c += d * (nah ? 0.5 : 0.08) + (nah && d > 30 ? 25 : 0); } } return c; };
  sys.umfeldZiel = function (b, p, probe) { if (b.kind !== 'wand') { ziel(b, p, probe); return; } const m = wegX(b, p.y); if (m !== null) probe(m, p.y); };
})();
