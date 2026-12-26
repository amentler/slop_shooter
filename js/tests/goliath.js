/* Selbsttest Goliath (?selftest=1): Fässer am Turm und im Fall, keine Schwäche, Schmiedeschlag in eine Richtung und in drei Durchgängen und eine Flugbahn ohne Treffer
   durch alles zugleich. SP.flugbahn schreibt einen Kampf mit und sucht auf einem Raster eine Bahn, der vom ersten bis zum letzten Bild nichts in die Quere kommt. */
(function () {
  'use strict';
  const SP = window.SP, HZ = 30, Z = 10;
  const saat = function (n) { n >>>= 0; return function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; }; };
  /* Kampf gegen Goliath in Mission 1 ohne eigene Waffen; f = Anteil des Lebens, der gehalten wird (bestimmt die Phase) */
  function kampf(f, hoch, samen) {
    const G = SP.game, sys = G.sys, V = SP.gfx.view; SP.rng = saat(samen || 3); G.start(SP.missionIdx('truemmer')); V.H = hoch || 760; const D = G.dev(), S = D.S;
    S.queue.length = 0; S.qi = 0; S.terQ = []; S.ter = []; S.L = Object.assign({}, S.L, { terrain: [], druck: null }); S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; S.enemies.length = 0; sys.spawnBoss(); const e = S.boss;
    const zug = function (dt) { S.p.inv = 1; S.p.hull = S.st.hull; e.hp = e.maxhp * f; D.update(dt); };
    for (let i = 0; i < 900 && !e.arr; i++) zug(1 / 60);
    return { S: S, D: D, e: e, zug: zug };
  }
  /* o: { f, hoch, sek, samen, weg(t) = Ort des Schiffs, auf den Goliath zielt }. Ergebnis: Sekunden, bis keine Bahn mehr bleibt (sek = es gibt eine), und was sie versperrt hat */
  SP.flugbahn = function (o) {
    const V = SP.gfx.view, W = V.W, sys = SP.game.sys, K = kampf(o.f, o.hoch, o.samen), S = K.S, R = (S.ship.treff || 5) + 1, pop = sys.einschlag; sys.einschlag = function () { };
    const nx = Math.floor((W - 28) / Z) + 1, y0 = V.H * 0.3, ny = Math.floor((V.H - V.bot - y0) / Z) + 1, schritt = SP.SHIPS.vanguard.speed * SP.ZIEHEN / HZ / Z;
    let an = new Uint8Array(nx * ny).fill(1), rest = 0, zeit = o.sek, was = '';
    try {
      for (let k = 0; k < o.sek * HZ; k++) {
        const q = o.weg(k / HZ); S.p.x = S.p.tx = q; S.p.y = S.p.ty = V.H - V.bot - 60; K.zug(1 / HZ);
        for (rest += schritt; rest >= 1; rest--) {   // Raster: gerade Schritte, jeder zweite auch schräg
          const neu = an.slice(), ecke = Math.floor(rest + k) % 2;
          for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = i + nx * j; if (an[c]) continue; let da = 0; for (let v = -1; v <= 1 && !da; v++) for (let u = -1; u <= 1; u++) { if ((u && v && !ecke) || i + u < 0 || i + u >= nx || j + v < 0 || j + v >= ny) continue; if (an[c + u + nx * v]) { da = 1; break; } } neu[c] = da; }
          an = neu;
        }
        const kreis = function (x, y, r) { for (let j = Math.max(0, Math.ceil((y - r - y0) / Z)); j < ny && y0 + j * Z <= y + r; j++) for (let i = Math.max(0, Math.ceil((x - r - 14) / Z)); i < nx && 14 + i * Z <= x + r; i++) { const dx = 14 + i * Z - x, dy = y0 + j * Z - y; if (dx * dx + dy * dy < r * r) an[i + nx * j] = 0; } };
        S.eb.forEach(function (b) { kreis(b.x, b.y, b.r + R); });
        S.enemies.forEach(function (g) { if (!g.dead) (g.hits || [[0, 0, g.r + 6]]).forEach(function (h) { kreis(g.x + h[0], g.y + h[1], h[2] + R); }); });
        S.efronts.forEach(function (w) {
          if (w.t < w.warn || w.out > 0) return;
          for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = 14 + i * Z, y = y0 + j * Z, d = Math.hypot(x - w.x, y - w.y); if (d - R <= w.r && d + R >= w.r - w.sp / HZ && sys.inFront(w, x, y, R)) an[i + nx * j] = 0; }
        });
        if (an.indexOf(1) < 0) { zeit = k / HZ; was = S.eb.length + ' Geschosse, ' + S.efronts.length + ' Wellen, ' + S.enemies.filter(function (g) { return g.type === 'tank'; }).length + ' Fässer'; break; }
      }
    } finally { SP.game.stop(); sys.einschlag = pop; }
    return { zeit: zeit, was: was };
  };

  (SP.selftests = SP.selftests || []).push(function goliath(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, V = SP.gfx.view, Q = SP.ZUGABE.goliath, C = SP.SIG.schmiede, keep = SP.exportSave(), ro = SP.saveReadonly, aktiv = SP.KAMPAGNE.aktiv, rng = SP.rng, hv = V.H; SP.saveReadonly = true;
    try {
      SP.kampagneAufstellen(2); SP.resetSave(); const mal = SP.LEVELS[0].dmgMul * SP.LEVELS[0].bossDmg;

      /* ---------- Fässer ---------- */
      let K = kampf(1), S = K.S, e = K.e; const faesser = function () { return S.enemies.filter(function (g) { return g.type === 'tank' && !g.dead; }); }, bis = function (sek, f) { for (let i = 0; i < sek * 60; i++) { S.eb.length = 0; S.efronts.length = 0; if (f()) return i / 60; K.zug(1 / 60); } return -1; };
      const t0 = S.t; bis(5, function () { return faesser().length; }); const o = faesser()[0], y1 = o.y; S.p.x = S.p.tx = 330; const hing = bis(6, function () { return o.los; }), fiel = bis(3, function () { return !e.last2.some(function (k) { return k.e === o; }); }), dx = o.seitwaerts; let zwei = 0; bis(9, function () { S.p.x = S.p.tx = 30; if (faesser().some(function (g) { return g !== o; }) && !zwei) zwei = S.t; return o.dead && zwei; });
      ok('GO Fass: hängt ' + (hing + fiel).toFixed(1) + ' s am Turm, blinkt die letzte Sekunde, fällt dann auf das Schiff zu und ist unten weg', y1 < V.H * 0.4 && Math.abs(hing + fiel - Q.halt) < 0.1 && Math.abs(fiel - Q.warn) < 0.1 && dx > 0 && o.dead && o.gone === true);
      ok('GO Fass: alle ' + Q.alle + ' s ein neues, nie mehr als drei zugleich', zwei > 0 && Math.abs(zwei - t0 - Q.ab - Q.alle) < 0.4 && Q.halt + V.H / Q.tempo < 2 * Q.alle);
      bis(9, function () { return e.last2.some(function (k) { return k.e; }); }); const k = e.last2.filter(function (k) { return k.e; })[0], i = e.last2.indexOf(k), h0 = e.maxhp; let schaden = 0; const dm = sys.damage; sys.damage(k.e, 1, false);
      e.hp = h0; for (let n = 0; n < 60 && !e.tur[i].lahm; n++) { e.hp = h0; S.p.inv = 1; e.last = 0; K.D.update(1 / 60); schaden = Math.max(schaden, h0 - e.hp); }
      ok('GO Fass am Turm abgeschossen: ' + Math.round(schaden) + ' Schaden an Goliath, sein Turm steht still', e.tur[i].lahm && dm === sys.damage && schaden > 0.9 * Q.schaden * S.L.hpMul && schaden <= Q.schaden * S.L.hpMul + 1); G.stop();
      const ein = Q.eigen * SP.LEVELS[0].dmgMul, puffer = SP.shipStats('vanguard'); ok('GO Fass am Schiff: kostet ' + ein.toFixed(0) + ' von ' + (puffer.hull + puffer.shield) + '; alle Fässer von 50 s zusammen zerstören die Vanguard nicht', ein >= 0.08 * (puffer.hull + puffer.shield) && ein * Math.ceil(50 / Q.alle) < puffer.hull + puffer.shield);

      /* ---------- Schwäche ---------- */
      K = kampf(1); S = K.S; e = K.e; const def = e.def, ohne = !SP.BOSSES.goliath.schwach; e.def = Object.assign({}, def, { schwach: { waffe: 'lader', plus: 0.2 } }); const treffer = function (id) { e.hp = e.maxhp; e.last = 0; e.accCrit = false; sys.woher = SP.buildWeapon(id); sys.damage(e, 50, false); sys.woher = null; return [e.maxhp - e.hp, !!e.accCrit]; };
      const a1 = treffer('blase_kanone:1'), a2 = treffer('blase_lader:1'), a3 = treffer('blase_kanone_lader:1'); e.def = def; const a4 = treffer('blase_lader:1'); G.stop();
      ok('GO Schwäche: Goliath hat keine mehr; ein Boss mit dem Feld schwach nimmt von der Kanone und jeder Waffe mit ihr mehr Schaden, von anderen nicht ' + JSON.stringify([a1, a2, a3, a4]), ohne && Math.abs(a4[0] - 50) < 1e-6 && !a4[1] && Math.abs(a2[0] - 60) < 1e-6 && a2[1] && Math.abs(a1[0] - 50) < 1e-6 && !a1[1] && Math.abs(a3[0] - 60) < 1e-6 && a3[1]);
      const root = document.createElement('div'); SP.ui.show('menu'); root.innerHTML = SP.ui.views.kampagne(); SP.ui.views.kampagne.after(root); const z = root.querySelector('.ka-res');
      ok('GO Missionsvorschau nennt keine Schwäche [' + (z ? z.textContent : '') + ']', !z || z.textContent.indexOf('WEAK TO') < 0);

      /* ---------- Schmiedeschlag ---------- */
      K = kampf(0.5); S = K.S; e = K.e; const w = [], da = new Set(); let los = 0;
      for (let n = 0; n < 60 * 30 && w.length < 9; n++) { S.p.x = S.p.tx = 200; K.zug(1 / 60); S.efronts.forEach(function (f) { if (!da.has(f)) { da.add(f); if (!los) los = S.t; w.push({ a: f.a, t: S.t + f.warn, warn: f.warn, dmg: f.dmg }); } }); }
      G.stop(); const seite = w.map(function (q) { return Math.round((q.a - w[1].a) / 0.55) * (w[0].a < w[1].a ? 1 : -1); }).join(), abst = w.slice(1).map(function (q, n) { return q.t - w[n].t; });
      ok('GO Schmiedeschlag: neun Wellen hin, her, hin [' + seite + '], jede ' + w[0].warn.toFixed(2) + ' s angesagt, an den Wendepunkten länger Zeit', w.length === 9 && seite === C.bahnen.join() && w.every(function (q) { return q.warn >= SP.ANSAGE.min.voll - 1e-9 && q.warn < 0.65 && q.dmg === C.dmg; }) && abst.every(function (d, n) { return Math.abs(d - C.schritt - (C.bahnen[n] === C.bahnen[n + 1] ? C.wende : 0)) < 0.04; }));
      ok('GO Schmiedeschlag: Wer stehen bleibt, verliert höchstens ein Drittel von Hülle und Schild', 3 * C.dmg * mal < (puffer.hull + puffer.shield) / 3);

      K = kampf(1); S = K.S; const eins = [], sah = new Set();
      for (let n = 0; n < 60 * 12; n++) { S.p.x = S.p.tx = 200 + 100 * Math.sin(n / 40); K.zug(1 / 60); S.efronts.forEach(function (f) { if (!sah.has(f)) { sah.add(f); eins.push({ a: f.a, t: S.t }); } }); }
      G.stop();
      ok('GO Schmiedeschlag in Phase 1: ' + eins.length + ' Wellen nacheinander in dieselbe Richtung', eins.length === C.einzeln && eins.every(function (q, n) { return q.a === eins[0].a && (!n || Math.abs(q.t - eins[n - 1].t - C.schritt) < 0.04); }));

      /* ---------- Bahn durch alles zugleich ---------- */
      const wege = { links: function () { return 70; }, mitte: function () { return 200; }, rechts: function () { return 330; }, pendelt: function (s) { return 200 + 130 * Math.sin(s * 0.9); } }, zu = []; let fluege = 0;
      [1, 0.5, 0.2].forEach(function (f, n) { [600, 780].forEach(function (h, u) { Object.keys(wege).forEach(function (w, v) { const r = SP.flugbahn({ f: f, hoch: h, sek: 40, samen: 7 + 100 * n + 10 * u + v, weg: wege[w] }); fluege++; if (r.zeit < 40) zu.push('Phase ' + (n + 1) + ' H' + h + ' ' + w + ' nach ' + r.zeit.toFixed(1) + ' s (' + r.was + ')'); }); }); });
      ok('GO durch Schmiedeschlag, Türme, Breitseite, Bugkanone und fallende Fässer zugleich führt für die Vanguard immer eine Bahn ohne Treffer (' + fluege + ' Kämpfe je 40 s)' + (zu.length ? ': ' + zu.join('; ') : ''), !zu.length);
    } finally { G.stop(); V.H = hv; SP.rng = rng; SP.kampagneAufstellen(aktiv); SP.importSave(keep); SP.saveReadonly = ro; SP.ui.show('menu'); }
  });
})();