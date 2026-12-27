/* Gewitter des Endlosmodus im Flug (ENDLOS.md 3.7, Werte: SP.ENDLOS.sturm und verschaerfungen): Schwärme aus vielen schwachen Gegnern, Elitegegner,
   letzte Schüsse, Verschärfungen des Sektors und der Kettenknall veredelter Waffen. Alles hängt an S.endlos.sturm; bis Etappe 5 und in der
   Kampagne ist es null, dann tut keine Funktion hier etwas. Schwarmgegner tragen e.schwarm: Sie zählen nicht zur Gegnergrenze der Wellenuhr.
   Jede Menge ist gedeckelt: Schwarm im Bild (feld), Knalle je Sekunde (jeSek) und wartende Knalle (warten), letzte Schüsse je Sekunde (racheJe). */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, Q = SP.ENDLOS.sturm, N = Q.knall;
  const RAND = 24, REIHE = 30;   // Abstand der Schwärme vom Rand, Abstand der Reihen
  const rand = SP.util.rand;

  /* Zustand des Gewitters für den Etappenflug o.L (js/game/endlos.js), null = keines. erwartet = Schwarmgegner bis zum Ende der Wellen, danach richtet sich ihr Wert. */
  sys.sturmNeu = function (L) {
    const z = L.endlos.sturm;
    if (!z) return null;
    const an = {}; L.endlos.regeln.forEach(function (id) { SP.ENDLOS.verschaerfungen.forEach(function (v) { if (v.id === id) Object.assign(an, v); }); });
    const topf = L.endlos.einnahme.schwarm, erwartet = Math.max(1, z.n * L.endlos.letzte / z.takt * 0.7);
    return { z: z, an: an, t: Q.stufen[0].takt * 0.8, form: 0, bis: L.endlos.letzte, gang: L.endlos.gang, topf: topf, je: topf / erwartet, teil: Math.max(SP.COINS.round, topf / Q.stuecke), acc: 0,
      knalle: [], vorrat: 6, rache: z.racheJe, zerfall: 0, voll: 0, geflogen: 0, elite: 0, ketten: 0 };
  };

  /* ---------- Elite ---------- */
  /* Macht einzelne Gegner der Wellenliste zu Elitegegnern; Auswahl aus dem Startwert des Plans, damit jeder Versuch derselbe ist. */
  sys.sturmElite = function (S) {
    const X = S.endlos.sturm;
    if (!X) return;
    SP.withRng((S.L.endlos.seed ^ 0x5bd1e995) >>> 0, function () {
      let vorher = -99;
      for (const q of S.queue) {
        const w = SP.rng();
        if (w >= X.z.elite || q.t - vorher < X.z.abstand || !SP.has(SP.ARMS.mount, q.type)) continue;
        q.elite = true; vorher = q.t; X.elite++;
      }
    });
  };
  /* Nur der erste Elitegegner einer Etappe lässt seine Waffe wie in der Kampagne fallen, die übrigen wie gewöhnliche Träger */
  sys.sturmBeute = function () { const X = G.S.endlos && G.S.endlos.sturm; if (!X) return true; if (X.beute) return false; return X.beute = true; };

  /* ---------- Schwärme ---------- */
  /* Formationen: Plätze [x 0…1, y in Reihen nach oben] für n Gegner */
  const FORM = [
    function (i, n) { const r = Math.ceil(n / 2); return [(i % r + 0.5 * (i >= r)) / Math.max(1, r - 0.5), i < r ? 0 : 1]; },                             // zwei versetzte Reihen
    function (i, n) { const f = n > 1 ? i / (n - 1) : 0.5; return [f, 4 * Math.abs(f - 0.5)]; },                                                    // Keil
    function (i, n) { const s = i % 4, x = [0.06, 0.18, 0.82, 0.94][s]; return [x, i >> 2]; },                                                        // zwei Säulen am Rand
    function (i, n) { const f = n > 1 ? i / (n - 1) : 0.5; return [f, 2 + 2 * Math.sin(f * 9)]; },                                                   // Welle
    function (i, n) { const a = i * 2.4, r = 0.32 * Math.sqrt((i + 0.5) / n); return [0.5 + r * Math.cos(a), 2.5 + 7 * r * Math.sin(a)]; }                 // Pulk
  ];
  function leicht(e) {
    e.schwarm = true; e.brood = true; e.r *= Q.groesse; e.R *= Q.groesse; e.z *= Q.groesse; e.hp = e.maxhp = e.hp * Q.leben; if (e.feuerT) { e.feuerT *= SP.ENDLOS.ziel.schwarm; e.fireT *= SP.ENDLOS.ziel.schwarm; }
    return e;
  }
  function imFeld() { let n = 0; for (const e of G.S.enemies) if (e.schwarm && !e.dead) n++; return n; }
  function schwarm() {
    const S = G.S, X = S.endlos.sturm, eng = X.gang && S.t > X.gang[0] - 1 && S.t < X.gang[1], n = Math.min(X.z.n, X.z.feld - imFeld());
    if (n < 3) return;
    const f = eng ? null : FORM[X.form++ % FORM.length], frei = rand(0.15, 0.85) * W;   // im Gang nur eine Säule in der Mitte
    for (let i = 0; i < n; i++) {
      const q = f ? f(i, n) : [0.5 + (i % 2 ? 0.03 : -0.03), i >> 1], typ = Q.typen[Math.floor(SP.rng() * Q.typen.length)];
      let x = RAND + q[0] * (W - 2 * RAND);
      if (f && Math.abs(x - frei) < Q.luecke / 2) x = frei + (x < frei ? -1 : 1) * Q.luecke / 2;   // immer eine freie Bahn
      const e = leicht(sys.spawnEnemy(eng ? 'drone' : typ, Math.max(RAND, Math.min(W - RAND, x)), -30 - q[1] * REIHE - (n > 16 ? 10 * (i % 3) : 0)));
      if (e.def.ai === 'home') e.y -= 40;   // Kamikaze sind schneller: sie holen den Schwarm ein
      X.geflogen++;
    }
  }
  /* Wert eines abgeschossenen Schwarmgegners: Der Topf der Etappe fällt in wenigen Münzen statt in hundert kleinen */
  sys.schwarmMuenze = function () {
    const X = G.S.endlos.sturm, q = SP.COINS.round;
    X.acc += X.je;
    if (X.acc < X.teil || X.topf <= 0) return 0;
    const v = Math.min(X.topf, Math.floor(X.acc / q) * q); X.acc -= v; X.topf -= v;
    return v;
  };
  /* Zusammenstoß: Ein Schwarmgegner zerplatzt am Schiff und schadet wie ein Geschoss, statt den ganzen Schild zu nehmen */
  sys.schwarmRamm = function (e) { sys.hurt(Q.ramm * G.S.L.dmgMul, e); e.gerammt = true; sys.kill(e); };

  /* ---------- Kettenknall ---------- */
  function stufeVon(w) {   // Waffe, die getroffen hat; Brand und Flügelmänner zählen wie die beste Waffe
    const S = G.S;
    if (w && w.key) { if (w.knallS === undefined) { const p = SP.parseKey(w.key); w.knallS = p ? SP.vKnall(p.v) : 0; } return w.knallS; }
    let n = 0; for (const x of S.weapons) if (x.key) n = Math.max(n, stufeVon(x));
    return n;
  }
  sys.sturmStufe = function () { return stufeVon(null); };
  function platzt(e, st, glied, w) {
    const S = G.S, X = S.endlos.sturm;
    if (X.vorrat < 1 || X.knalle.length >= N.warten) return;
    X.vorrat--;
    X.knalle.push({ t: S.t + 0.07, x: e.x, y: e.y, st: st, glied: glied, r: N.radius[st - 1], dmg: e.schwarm ? 0 : e.maxhp * N.schaden, color: w && w.color || S.ship.color, w: w });
  }
  /* Aufruf aus kill (combat.js) für jeden Abschuss */
  sys.sturmTod = function (e) {
    const S = G.S, X = S.endlos.sturm;
    if (!X || e.boss || e.def.solid || e.def.rand || e.gerammt || S.over || (S.bossSpawned && !S.boss)) return;
    if (X.an.luft) S.p.heat = Math.max(0, S.p.heat - X.an.luft);
    if (X.an.split && !e.brood && ++X.zerfall % X.an.split === 0 && !e.def.split && !sys.endlosVoll('scherbe')) for (let i = -1; i <= 1; i += 2) { const o = sys.spawnBrood('scherbe', e.x + 9 * i, e.y); o.vx = 105 * i; }
    /* letzter Schuss: langsam, auf das Schiff, nie aus der Nähe */
    if (X.z.rache && X.rache >= 1 && e.y > 8 && e.y < V.H * 0.5 && !S.p.dead && S.p.y - e.y > 160 && !sys.endlosDicht() && SP.rng() < X.z.rache) {
      const scharf = S.endlos.scharf, streu = scharf ? SP.ENDLOS.ziel.rache : Q.racheStreu, z = X.z.racheZahl; X.rache--; S.wer = e.def.name;
      const a = sys.aimFrom(e.x, e.y) + rand(-streu, streu), seite = SP.rng() < 0.5 ? -1 : 1;
      for (let i = 0; i < z; i++) sys.eShot(e.x, e.y, a + (scharf ? seite * (i % 2 ? 1 : -1) * (i + 1 >> 1) : i - (z - 1) / 2) * 0.42, Q.racheTempo, { dmg: Q.racheSchaden, r: 4, color: '#ff7ad9' });
    }
    const w = e.knallW || sys.woher || sys.mVon || null, st = e.knallS || stufeVon(w), glied = (e.glied || 0) + 1;
    if (!st || e.y < -e.r) return;
    if (glied <= N.glieder[st - 1]) platzt(e, st, glied, w);
    if (st >= N.entladung.ab && ++X.voll >= N.entladung.je[Math.min(N.entladung.je.length - 1, st - N.entladung.ab)]) { X.voll = 0; entladung(e, st, w); }
  };
  const zerreisst = function (o) { const k = G.S.endlos.sturm.z.kette; return k < 1 ? o.maxhp * k : o.hp + 1; };   // Schaden eines Kettenknalls an einem Schwarmgegner: mit der Bedrohung überstehen sie erst einen, dann mehrere
  function treffen(o, q) {   // o vom Knall q getroffen
    if (o.schwarm) { o.glied = q.glied; o.knallS = q.st; o.knallW = q.w; sys.damage(o, zerreisst(o), false, true); return; }
    if (q.dmg) sys.damage(o, q.dmg, false);
    if (q.st >= N.glut && !o.dead && q.w) { o.burn = Math.max(o.burn, q.w.dps ? q.w.dps * 0.1 : 0); o.burnT = 2; }
  }
  function knall(q) {
    const S = G.S, X = S.endlos.sturm; X.ketten++;
    sys.mVon = q.w;
    if (q.nur) { if (!q.nur.dead) { q.nur.glied = 9; q.nur.knallS = q.st; sys.damage(q.nur, q.nur.hp + 1, false, true); FX.ring(q.x, q.y, 34, q.color, 0.3); } sys.mVon = null; return; }   // Teil einer Entladung
    FX.sturm(q.x, q.y, q.r, q.st, q.color);
    for (const o of S.enemies) if (!o.dead && !o.boss && !o.def.solid && !o.def.rand && o.y > -o.r && sys.near(o, q.x, q.y, q.r)) treffen(o, q);
    /* Funken springen weiter: auf Schwarmgegner außerhalb des Knalls, sonst auf den nächsten Gegner */
    let n = q.glied === 1 ? N.funken[q.st - 1] : 0;
    if (n) for (const o of S.enemies) {
      if (!n) break;
      if (o.dead || !o.schwarm || o.y < 0) continue;
      const dx = o.x - q.x, dy = o.y - q.y; if (dx * dx + dy * dy > 170 * 170) continue;
      n--; sys.bogen(q.x, q.y, o.x, o.y, q.color, 0); o.glied = 9; o.knallS = q.st; o.knallW = q.w; sys.damage(o, zerreisst(o), false, true);
    }
    const b = S.boss;
    if (b && !b.dead && b.y > 0) { if (S.t >= (X.bogenT || 0)) { X.bogenT = S.t + 0.12; sys.bogen(q.x, q.y, b.x, b.y, q.color, 0); } sys.damage(b, b.maxhp * N.boss, false, true); }
    sys.mVon = null;
  }
  /* Entladung: zerreißt den ganzen Schwarm im Bild, von innen nach außen */
  function entladung(e, st, w) {
    const S = G.S, X = S.endlos.sturm, col = w && w.color || S.ship.color;
    FX.sturm(e.x, e.y, 260, 6, col); SP.audio.play('boomBig');
    for (const o of S.enemies) if (o.schwarm && !o.dead && o !== e && o.y > -o.r) { const dx = o.x - e.x, dy = o.y - e.y; X.knalle.push({ t: S.t + 0.05 + Math.sqrt(dx * dx + dy * dy) / 700, x: o.x, y: o.y, st: st, nur: o, color: col, w: w }); }
    if (S.boss && !S.boss.dead) sys.damage(S.boss, S.boss.maxhp * N.entladung.boss, false, true);
  }

  /* ---------- Schritt (aus sys.endlosSchritt) ---------- */
  sys.sturmSchritt = function (dt) {
    const S = G.S, X = S.endlos.sturm;
    if (!X) return;
    const st = stufeVon(null);
    X.vorrat = Math.min(N.warten, X.vorrat + (st ? N.jeSek[st - 1] : 0) * dt); X.rache = Math.min(X.z.racheJe, X.rache + X.z.racheJe * dt);
    if (X.an.kuehl && !S.p.dead) S.p.heat += Math.min(S.p.heat, S.st.cool * X.an.kuehl * dt);
    for (let i = X.knalle.length - 1; i >= 0; i--) if (S.t >= X.knalle[i].t && !S.over) knall(X.knalle.splice(i, 1)[0]);
    if (S.over || S.p.dead) return;
    X.t -= dt;
    if (X.t > 0 || !(S.t < X.bis || S.boss)) return;
    X.t = X.z.takt; schwarm();
  };
  /* Prüfung und Entwicklung */
  sys.sturmDev = { schwarm: schwarm, knall: knall, stufeVon: stufeVon };
})();
