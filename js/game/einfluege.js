/* Einflüge von oben, von der Seite und von hinten (Werte und Bahnen: js/data/einfluege.js). Eine Gruppe steht als Körper
   { kind: 'einflug' } in S.ter, bis alle Mitglieder da sind: Sie wartet auf Platz und freies Gelände, zeigt am Rand, wo sie kommt, und
   lässt sie dann nacheinander herein. Solange ein Gegner auf der Bahn ist, trägt er eine Kopie seiner Daten (ai 'flug'), danach fliegt er
   wie sein Typ. Die Bahn ist der Winkel als Funktion der geflogenen Strecke: gleichmäßiges Tempo, keine Sprünge, kein Zufall.
   Von hinten: markierte Bahnen (sys.spur in umfeld-end.js), feuert erst, wenn er vor dem Schiff gewendet hat. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, V = SP.gfx.view, W = V.W, E = SP.EINFLUG, K = G.TER, PI = Math.PI;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const VORAB = 34;   // so weit neben dem Rand entsteht ein seitlicher Gegner

  /* Winkel nach der Strecke d, 0 = quer ins Bild, positiv = nach unten; q = Mitglied { L, y0 }. Liefert null am Ende der Bahn. */
  const BAHN = {
    keil: function () { return PI / 2; }, kette: function () { return PI / 2; },
    quer: function () { return 0.05; },
    welle: function (d) { return 0.6 * Math.sin(d / 50); },
    schraeg: function () { return 0.44; },
    bogen: function (d) { return -cap((d - 200) / 72, 0, PI); },
    schleife: function (d) { return -cap((d - 150) / 46, 0, 2 * PI); },
    sturz: function (d, q) { const a = Math.max(0, (d - q.L) / 44); return a >= PI / 2 ? null : a; },
    schwenk: function (d, q) { return d >= q.L ? null : 0; },
    aufstieg: function (d, q) { const a = -1.2 + Math.max(0, d - q.L) / 44; return a >= PI / 2 ? null : a; }
  };
  BAHN.zange = BAHN.sturz;

  /* ---------- Aufstellung ---------- */
  /* Mitglieder der Gruppe d auf der Höhe hoch: [{ nach: Strecke hinter dem ersten, x, y, s: 1 nach rechts | −1 nach links, L }] */
  function mitglieder(d, hoch) {
    const out = [], H = V.H, oben = E.bahn[d.bahn].von === 'oben', beide = d.ort === 'b', keil = d.bahn === 'keil' || d.bahn === 'quer' || d.bahn === 'schraeg';
    for (let i = 0; i < d.n; i++) {
      const s = d.ort === 'r' || (beide && i % 2) ? -1 : 1, k = beide ? i >> 1 : i, m = beide ? Math.ceil(d.n / 2) : d.n, reihe = keil ? Math.ceil(k / 2) : k, quer = keil ? (k % 2 ? 1 : -1) * reihe * E.breit : 0;
      const q = { nach: reihe * E.abstand * (keil ? 0.8 : 1), s: s, L: 0 };
      if (oben) { q.x = cap(d.ort * W + quer, 20, W - 20); q.y = -30; }
      else { q.x = s > 0 ? -VORAB : W + VORAB; q.y = Math.max(36, H * hoch + quer); }
      /* wie weit jeder fliegt, bevor er abbiegt: der erste am weitesten, so stehen sie danach nebeneinander */
      if (d.bahn === 'sturz' || d.bahn === 'schwenk') q.L = VORAB + (d.bahn === 'schwenk' ? 60 : 16) + (m - 1 - k) * Math.min(58, (W - 130) / Math.max(1, m - 1));
      if (d.bahn === 'zange') q.L = VORAB + 8 + (m - 1 - k) * Math.min(46, 100 / Math.max(1, m - 1));
      if (d.bahn === 'aufstieg') q.L = (H * (hoch - 0.2)) / Math.sin(1.2);
      out.push(q);
    }
    return out;
  }
  const tempo = function () { return E.v * sys.gegnerTempo(); };

  /* ---------- Gelände ---------- */
  /* Liegt (x, y) mit Radius r in dt Sekunden im Gelände, das heute im Bild ist? Alles Gelände zieht gerade nach unten. */
  function belegt(x, y, r, dt, ohneTor) {
    for (const b of G.S.ter) {
      if (b.kind === 'schott') { if (!ohneTor && !b.bruch && Math.abs(y - b.y - b.w.tempo * dt) < b.h / 2 + r + 6) { const o = sys.schottOffen(b, r, dt, dt); if (!o || x < o[0] || x > o[1]) return true; } continue; }
      const v = b.speed * dt;
      if (b.kind === 'rock') { const dx = x - b.x, dy = y - b.y - v, z = b.r + r; if (dx * dx + dy * dy < z * z) return true; }
      else if (b.kind === 'plattform') { if (Math.abs(x - b.x) < b.w / 2 + Math.abs(b.hub || 0) + r && Math.abs(y - b.y - v) < b.h / 2 + r) return true; }
      else if (b.kind === 'gang') { const g = sys.gangAt(b, y - v); if (g && (x - r < g[0] || x + r > g[1])) return true; }
      else if (b.kind === 'tor') { if (Math.abs(y - b.y - v) < b.h / 2 + r + 10) return true; }
      else if (b.kind === 'spiegel' && K.spiegel.hit && K.spiegel.hit(b, x, y - v, r)) return true;
    }
    return false;
  }
  /* Ist die ganze Bahn aller Mitglieder frei, wenn sie nach warn Sekunden losfliegen? */
  function frei(d, liste, warn, ohneTor) {
    if (!G.S.ter.some(function (b) { return b.kind === 'schott' || b.kind !== 'einflug' && b.speed; })) return true;
    const v = tempo(), r = SP.ENEMIES[d.typ].r + 4;
    return liste.every(function (q) {
      let x = q.x, y = q.y, t = warn + q.nach / v;
      for (let u = 0; u < 900; u += 14) {
        const a = BAHN[d.bahn](u, q); if (a === null) return true;
        x += Math.cos(a) * q.s * 14; y += Math.sin(a) * 14; t += 14 / v;
        if (y > V.H * 0.62 || x < -40 || x > W + 40) return true;
        if (x > -10 && x < W + 10 && belegt(x, y, r, t, ohneTor)) return false;
      }
      return true;
    });
  }
  /* Spalte nah bei x für eine Bahn von hinten: hält Abstand zu den anderen und führt auf ganzer Länge an keinem Hindernis vorbei; null = später */
  function spalte(x, warn) {
    const R = SP.TERRAIN.renner, v = R.v * sys.gegnerTempo(); let best = null;
    for (let q = 26; q <= W - 26; q += 6) {
      if (best !== null && Math.abs(q - x) >= Math.abs(best - x)) continue;
      if (G.S.ter.some(function (b) { return b.kind === 'spur' && Math.abs(b.x - q) < R.abstand; })) continue;
      let ok = true; for (let y = V.H; ok && y > V.H * R.wende - 20; y -= 16) if (belegt(q, y, 17, warn + (V.H + 36 - y) / v)) ok = false;
      if (ok) best = q;
    }
    return best;
  }
  function heckOrt(d, i) {
    const p = G.S.p.x / W;
    if (d.ort === 'mitte') return 0.5;
    if (d.ort === 'rand') return i % 2 ? 0.9 : 0.1;
    if (d.ort === 'treppe') { const f = d.n > 1 ? 0.14 + 0.72 * i / (d.n - 1) : 0.5; return p > 0.5 ? f : 1 - f; }   // beginnt auf der anderen Seite: man sieht sie auf sich zukommen
    return i % 2 ? (p > 0.5 ? p - 0.34 : p + 0.34) : p;
  }

  /* ---------- Ablauf ---------- */
  K.einflug = {
    start: function (d) { G.S.ter.push({ kind: 'einflug', d: d, t: 0, warte: 0, i: 0, liste: null, heck: d.bahn === 'heck', warn: E.bahn[d.bahn].von === 'oben' ? 0 : E.vor }); },
    step: function (b, dt) {
      const S = G.S, d = b.d;
      if (S.over || S.p.dead) { b.dead = true; return; }
      if (b.heck) { heck(b, dt); return; }
      if (!b.liste) {
        if ((b.warte += dt) < E.warte && voll()) return;
        if (b.probe > S.t) return;
        const ohneTor = b.warte > E.warteTor;   // länger wartet keiner auf ein Tor: Er kommt und hält davor (mech-schott-gegner.js)
        const h0 = d.hoch || E.bahn[d.bahn].hoch || 0;
        for (const h of h0 ? [0, 0.06, -0.06, 0.12, 0.18] : [0]) { const l = h0 + h < 0.06 ? null : mitglieder(d, h0 + h); if (l && frei(d, l, b.warn, ohneTor)) { b.liste = l; break; } }
        if (!h0 && !b.liste) { const l = mitglieder(d, 0); if (frei(d, l, 0, ohneTor)) b.liste = l; }
        if (!b.liste) { b.probe = S.t + 0.25; return; }
      }
      b.t += dt; const weg = (b.t - b.warn) * tempo();
      b.liste.forEach(function (q) { if (!q.da && weg >= q.nach) { q.da = true; b.i++; flieg(d, q); } });
      if (b.i >= b.liste.length) b.dead = true;
    }
  };
  function voll() {
    let n = 0; for (const e of G.S.enemies) if (!e.dead && !e.def.rand && !e.def.solid) n++;
    return n >= E.voll || G.S.eb.length > E.vollGeschosse;
  }
  function zahm(e) { e.hp = e.maxhp = e.hp * E.leben[Math.min(E.leben.length - 1, G.S.stufe - 1)]; return e; }
  const FLUG = {};   // Kopien der Gegnerdaten für den Weg
  function flieg(d, q) {
    const e = zahm(sys.spawnEnemy(d.typ, q.x, q.y)), k = d.typ + (E.bahn[d.bahn].stumm ? ' stumm' : '') + (e.def === SP.ENEMIES[d.typ] ? '' : ' ' + G.S.L.id + G.S.stage);
    e.flug = { bahn: d.bahn, q: q, d: 0 }; e.nach = e.def; e.def = FLUG[k] || (FLUG[k] = Object.assign({}, e.def, { ai: 'flug' }, E.bahn[d.bahn].stumm ? { fire: null } : null));
    e.rot = q.s > 0 ? -PI / 2 : PI / 2; if (E.bahn[d.bahn].von === 'oben') e.rot = 0; else e.angesagt = true;
  }
  G.AI.flug = function (e, dt) {
    const f = e.flug, a = BAHN[f.bahn](f.d, f.q), v = E.v * dt;
    if (a === null) { eigen(e); return; }
    e.x += Math.cos(a) * f.q.s * v; e.y += Math.sin(a) * v; f.d += tempo() * dt;
    let r = f.q.s * (a - PI / 2); if (f.bahn === 'schwenk') r *= cap((f.q.L - f.d) / 60, 0, 1);   // Nase in Flugrichtung; wer sich oben einreiht, dreht sie nach unten
    e.rot = r;
    if (f.d > 200 && (e.x < -40 || e.x > W + 40)) { e.dead = e.gone = true; }
  };
  function eigen(e) { e.def = e.nach; e.rot = 0; e.t = 0.02; e.x0 = e.x; if (e.fireT < 0.4) e.fireT = 0.4; }

  /* ---------- Von hinten ---------- */
  function heck(b, dt) {
    const S = G.S, d = b.d; b.nt = (b.nt || 0) - dt;
    if (b.nt > 0) return;
    if (b.i >= d.n) { b.dead = true; return; }
    if (!b.i && (b.warte += dt) < E.warte && voll()) return;
    /* nie zugleich mit etwas, das selbst eine Stelle im Feld vorschreibt, und höchstens drei Bahnen */
    if (S.ter.some(function (q) { return q.kind === 'sturm' || q.kind === 'biss' || q.kind === 'tor' || q.kind === 'peilung'; }) || S.ter.filter(function (q) { return q.kind === 'spur'; }).length > 2) { b.nt = 0.2; return; }
    const w = sys.ansage(null, SP.TERRAIN.renner.warn, 'voll'), x = spalte(cap(heckOrt(d, b.i) * W, 26, W - 26), w);
    if (x === null) { b.nt = 0.2; return; }
    b.i++; b.nt = E.heck.every; sys.spur(x, d.typ, null, { halten: E.heck.halten, ruhig: true, zahm: zahm });
  }
  /* Nach dem Wenden (umfeld-end.js): hält einige Sekunden vor dem Schiff und kämpft dort, dann fliegt er wie sein Typ */
  const VORN = {};
  sys.vorn = function (e, sek) { e.vorn = sek; e.vx0 = e.x; const k = e.type + (e.nach === SP.ENEMIES[e.type] ? '' : ' ' + G.S.L.id + G.S.stage); e.def = VORN[k] || (VORN[k] = Object.assign({}, e.nach, { ai: 'vorn' })); };
  G.AI.vorn = function (e, dt) {
    if ((e.vorn -= dt) <= 0) { eigen(e); return; }
    const x = cap(G.S.p.x, e.vx0 - E.heck.zieht, e.vx0 + E.heck.zieht), m = 45 * dt; e.x = sys.freeX(e.x + cap(x - e.x, -m, m), e.y, e.r + 4); e.y += 8 * dt;
  };

  sys.einflugProbe = { mitglieder: mitglieder, belegt: belegt, tempo: tempo };   // für den Selbsttest
})();
