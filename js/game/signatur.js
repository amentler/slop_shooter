/* Signaturangriffe der Bosse: der seltene, laut angekündigte Angriff mit ihrer eigenen Waffe (SP.SIGNATUR). In Phase 1 die
   einfache Vorform, ab Phase 2 der ganze Angriff mit allen Eigenschaften. Solange er läuft, ruhen die übrigen Angriffe des Bosses.
   Betäubt oder festgehalten wird je Angriff von höchstens einem Teil; die übrigen Teile tragen keine Wirkung (hit: null).
   Aufruf je Schritt nach der Boss-KI: sys.signatur(e, dt). */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, C = SP.SIG, Z = SP.SIZE.boss;
  const TAU = Math.PI * 2, DOWN = Math.PI / 2, cap = G.bossKit.cap;

  const nach = function (e) { return sys.ansage(e, G.S.stufe > C.spaet.ab ? C.spaet.nach : C.nach, 'voll'); };
  const ziel = function (e) { return cap(sys.leadFrom(e.x, e.y, 200, 0.4), DOWN - 0.8, DOWN + 0.8); };
  /* n Geschosse der Waffe; liefert sie zurück */
  function salve(e, a, o) { const S = G.S, n = S.eb.length; sys.salvo(e.sig.w, e.x + Math.cos(a) * 30 * Z, e.y + Math.sin(a) * 30 * Z, a, Object.assign({ hit: null }, o)); return S.eb.slice(n); }
  function welle(e, a, warn, o) { sys.eFront(Object.assign({ w: e.sig.w, src: e, x: e.x, y: e.y + 20 * Z, a: a, warn: warn, hit: null, at: function (f) { f.x = e.x; f.y = e.y + 20 * Z; } }, o)); }
  /* Ring an einer festen Stelle: Explosion oder Beben */
  function ring(e, x, y, R, o) { sys.eFront(Object.assign({ w: e.sig.w, x: x, y: y, arc: TAU, R: R, warn: nach(e), sp: 300, dmg: C.ring, hit: null }, o)); }
  /* Blitzbogen zwischen zwei Geschossen; weiter auseinander als weit reißt er ab, bis sie sich wieder nahe sind */
  function kette(e, a, b, weit, hit) {
    sys.eBeam({ style: 'arc', color: e.sig.w.color, half: 3.5, warn: nach(e), fire: 3, dmg: C.bogen, hit: hit, at: function (l) {
      if (a.dead || b.dead) return false;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy); l.x = a.x; l.y = a.y; l.a = Math.atan2(dy, dx); l.len = d > weit ? 0 : d;
    } });
  }
  /* Zünder: nach sec Sekunden Flug platzt jedes Geschoss; f(x, y, i) bekommt seine Stelle */
  function zuenden(e, bs, sec, f) { bs.forEach(function (b, i) { e.sg.z.push({ b: b, t: sec, i: i, f: f }); }); }

  /* Je Boss: frei(e) = kein eigener Angriff läuft; los(e, a, stark, spaeter) = Ablauf ab der Ankündigung, spaeter(sek, f) merkt
     vor; w = Dauer der Ankündigung (Grundzeit C.warn, ab Phase 2 die eigene warn); liefert die Dauer. laden = die Mündung lädt sichtbar auf (Strahlen und Wellen zeigen ihre Bahn selbst). */
  const ART = {
    goliath: { warn: C.schmiede.warn, alle: C.schmiede.alle, frei: function (e) { return !e.ports && !e.mainOn; }, los: function (e, a, stark, spaeter, w) {   // Feuerwellen auf drei Bahnen: hin, her, hin (SP.SIG.schmiede)
      const s = SP.rng() < 0.5 ? -1 : 1, Q = C.schmiede; let t = 0;
      if (!stark) {   // Phase 1: alle Wellen in dieselbe Richtung
        const los = function () { welle(e, a, w, { arc: 0.42, R: 640, sp: 330 }); };
        los(); for (let i = 1; i < Q.einzeln; i++) spaeter(t += Q.schritt, los);
        return w + t + Q.ruhe;
      }
      // ab Phase 2: jede Welle zeigt ihre Bahn so lange vorher wie die erste
      Q.bahnen.forEach(function (k, i) {
        const los = function () { welle(e, a + s * k * 0.55, w, { arc: 0.42, R: 640, sp: 360, dmg: Q.dmg, hit: i === 1 ? { push: 0.8 } : null }); };
        if (!i) { los(); return; }
        t += Q.schritt + (k === Q.bahnen[i - 1] ? Q.wende : 0); spaeter(t, los);
      });
      return w + t + Q.ruhe;
    } },
    hydra: { laden: true, frei: function (e) { return e.heads.every(function (h) { return h.dead || h.st !== 3; }); }, los: function (e, a, stark, spaeter, w) {   // drei Köpfe, durch Blitze verbunden
      spaeter(w, function () { const b = salve(e, e.sg.a, { n: stark ? 3 : 2, arc: stark ? 0.5 : 0.6, sp: 125 }); if (stark) { kette(e, b[0], b[1], 130, { stun: 0.35 }); kette(e, b[1], b[2], 130, null); } }); return w + 0.7;
    } },
    leviathan: { frei: function (e) { return e.st === 0; }, los: function (e, a, stark, spaeter, w) {   // schwenkender Strahl, unter ihm brechen Echos auf
      const p = G.S.p;
      if (!stark) { ring(e, p.x, p.y, 84, { warn: w, hit: { push: 0.7 } }); return w + 0.2; }
      const s = SP.rng() < 0.5 ? -1 : 1, a0 = a - s * 0.2;
      sys.beams(e, e.sig.w, function (b) { return [e.x, e.y + 30 * Z, a0 + s * 0.3 * Math.max(0, (b ? b.t : 0) - w)]; }, { n: 1, sweep: true, beam: { warn: w, fire: 1.2, half: 8, hit: null } });
      [0.35, 0.75].forEach(function (t, i) { spaeter(w + t, function () { const q = a0 + s * 0.3 * t, d = 230 + i * 170; ring(e, e.x + Math.cos(q) * d, e.y + 30 * Z + Math.sin(q) * d, 76, { hit: i ? null : { push: 0.7 } }); }); });
      return w + 1.4;
    } },
    arachne: { frei: function (e) { return !e.hop && !(e.aimK > 0) && !(e.spin > 0); }, los: function (e, a, stark, spaeter, w) {   // drei Bahnen, danach Fäden dazwischen
      const n = stark ? 3 : 1, x = e.x, y = e.y + 30 * Z;
      sys.beams(e, e.sig.w, function () { return [x, y, a]; }, { n: n, beam: { warn: w, half: 5, hit: { stun: 0.35 } } });
      if (stark) spaeter(w + 0.05, function () { [250, 400].forEach(function (d) { [-1, 0].forEach(function (k) {
        const w = Math.max(0.5, e.sig.w.arc) / 2, p = a + k * w, q = a + (k + 1) * w, x0 = x + Math.cos(p) * d, y0 = y + Math.sin(p) * d, dx = x + Math.cos(q) * d - x0, dy = y + Math.sin(q) * d - y0;
        sys.eBeam({ style: 'arc', color: e.sig.w.color, half: 3.5, warn: nach(e), fire: 1.3, dmg: C.bogen, hit: null, x: x0, y: y0, a: Math.atan2(dy, dx), len: Math.sqrt(dx * dx + dy * dy) });
      }); }); });
      return w + 0.4;
    } },
    matriarchin: { laden: true, frei: function (e) { return e.open > 0.8 && !e.main && !(e.nFire > 0) && (e.phase > 2 || e.cyc % 10.5 < 4.5); }, los: function (e, a, stark, spaeter, w) {   // Samen suchen, platzen, beben
      spaeter(w, function () { zuenden(e, salve(e, e.sg.a, { n: stark ? 4 : 2, arc: stark ? 1.6 : 0.8, sp: 115, r: 7 }), 1.7, function (x, y, i) { ring(e, x, y, 62, i ? null : { hit: { push: 0.7 } }); }); }); return w + 0.6;
    } },
    erebos: { laden: true, frei: function (e) { return !e.lance; }, los: function (e, a, stark, spaeter, w) {   // eine große Kugel, die als Stern platzt
      spaeter(w, function () { zuenden(e, salve(e, e.sg.a, { n: 1, sp: 105, r: stark ? 17 : 12, hit: { push: 1 } }), 1.5, function (x, y) {
        ring(e, x, y, stark ? 125 : 80, { warn: nach(e) + 0.2, tier: 1, dmg: 24, hit: { push: 1 } });
        if (stark) e.sg.q.push({ t: nach(e) + 0.2, f: function () { sys.salvo(e.sig.w, x, y, DOWN + 0.6, { n: 5, arc: TAU * 0.8, sp: 100, r: 5, hit: null }); } });
      }); }); return w + 0.9;
    } },
    narziss: { frei: function (e) { return !e.winkel && !e.luecke && !e.tausch; }, los: function (e, a, stark, spaeter, w) {   // Fächer aus schwingenden Eisstrahlen
      sys.beams(e, e.sig.w, function (b) { return [e.x, e.y + 20 * Z, a + 0.16 * Math.sin(2.6 * Math.max(0, (b ? b.t : 0) - w))]; }, { n: stark ? 3 : 1, sweep: true, beam: { warn: w, fire: 1.2, half: 7, hit: { root: 0.35 } } });
      return w + 1.4;
    } },
    janus: { laden: true, frei: function (e) { return !e.feuer && !e.gang && !(e.burst > 0); }, los: function (e, a, stark, spaeter, w) {   // zwei Kugeln umkreisen sich
      spaeter(w, function () {
        const b = salve(e, e.sg.a, { n: 2, arc: 0.12, sp: 105, r: 8 }); b[0].wave = 34; b[1].wave = -34;
        if (stark) { kette(e, b[0], b[1], 160, null); zuenden(e, b, 1.7, function (x, y, i) { ring(e, x, y, 66, i ? null : { hit: { root: 0.4 } }); }); }
      }); return w + 0.7;
    } },
    fenris: { laden: true, frei: function (e) { return !e.satz && !e.auf && !e.peitsche && !(e.burst > 0); }, los: function (e, a, stark, spaeter, w) {   // das Rudel bricht abwechselnd links und rechts aus
      const n = stark ? 5 : 3, alt = [], eins = function (i) { return function () {
        const b = salve(e, e.sg.a + (i % 2 ? 1 : -1) * (0.55 - i * 0.07), { n: 1, sp: 150, r: 5.5 })[0]; b.lead = 1.1;
        if (stark && alt[i - 2]) kette(e, alt[i - 2], b, 80, null); alt[i] = b;
      }; };
      for (let i = 0; i < n; i++) spaeter(w + i * 0.18, eins(i));
      return w + n * 0.18 + 0.4;
    } },
    kronos: { frei: function (e) { return !G.S.rueck && !e.strahl && !e.ring && !e.wand && !(e.burst > 0) && !(G.S.halt > 0) && sys.takt() && sys.takt().t > 0.3; }, los: function (e, a, stark, spaeter, w) {   // das Pendel schlägt aus: Seite, Mitte, Seite und wieder zurück, je Phase öfter (pendel in js/data/levels-end.js)
      const s = SP.rng() < 0.5 ? -1 : 1;
      const Q = e.def.pendel, l = Q.bahnen[e.phase - 1];   // jede Welle zeigt ihre Fläche so lange vorher wie die erste
      l.forEach(function (k, i) {
        const los = function () { welle(e, DOWN + s * k * Q.seite, w, { arc: Q.arc, R: 660, sp: 440, dmg: Q.dmg, hit: k || !stark ? null : { root: 0.45 } }); };
        if (i) spaeter(i * Q.schritt, los); else los();
      });
      return w + (l.length - 1) * Q.schritt + 0.6;
    } }
  };

  /* Solange der Signaturangriff läuft, beginnt kein eigener Angriff des Bosses; gilt schon im Bild seines Beginns. */
  function ruhe(e) {
    ['t1', 't2', 't3', 't4'].forEach(function (t) { if (e[t] !== undefined) e[t] = Math.max(e[t], 0.7); });
    if (e.dash !== undefined) e.dash = Math.max(e.dash, 0.3);
    if (e.type === 'janus') e.sp = Math.min(e.sp, 0.6);
    if (e.type === 'kronos') sys.takt().t = Math.max(sys.takt().t, 1);
  }

  sys.signatur = function (e, dt) {
    const S = G.S, D = ART[e.type];
    if (!D || !e.arms) return;
    if (!e.sig || e.sig.fuer !== e.type) { e.sig = sys.armOf(SP.ARMS.boss[e.type][0]); e.sig.fuer = e.type; e.sig.mx = 0; e.sig.my = 26 * Z; e.sg = { t: C.erst, q: [], z: [], ph: e.phase, los: 0, k: 0, a: DOWN, zahl: 0, stark: 0, w: C.warn }; }
    const g = e.sg, m = e.sig;
    if (g.ph !== e.phase) { g.ph = e.phase; g.t = C.erst * 0.7; g.q.length = g.z.length = 0; g.los = 0; m.k = 0; }   // Phasenwechsel räumt das Feld
    for (let i = 0; i < g.z.length; i++) {
      const z = g.z[i];
      if ((z.t -= dt) > 0 && !z.b.dead && z.b.y < Math.min(V.H * 0.7, V.H - V.bot - 175)) continue;   // spätestens über dem Schiff, sonst flöge es ungezündet hinaus; auf niedrigen Feldern so hoch, dass man aus der Ecke noch wegkommt
      g.z.splice(i--, 1);
      if (!z.b.dead && z.b.y > 20) { z.b.dead = true; z.f(z.b.x, z.b.y, z.i); }
    }
    for (let i = 0; i < g.q.length; i++) { const q = g.q[i]; if ((q.t -= dt) <= 0) { g.q.splice(i--, 1); q.f(); } }
    if (g.los > 0) {   // läuft: alles andere wartet
      g.los -= dt; g.k += dt;
      if (D.laden) { m.k = g.k < g.w ? Math.max(0.01, g.k / g.w) : 0; if (m.k > 0 && m.k < SP.ARMS.lock && !S.p.dead) g.a = sys.turn(g.a, ziel(e), 1.5 * dt); m.a = g.a; }
      ruhe(e); return;
    }
    if (!e.arr || e.fern || e.block || e.y < 80 || e.y > V.H * 0.5 || S.p.dead || S.over || S.test) return;
    if ((g.t -= dt) > 0) return;
    if (S.eb.length > 45 || S.ebeams.some(function (b) { return b.fire > 0 && b.style === 'beam'; }) || S.efronts.length || !D.frei(e)) return;
    const stark = e.phase > 1; g.w = sys.ansage(e, stark && D.warn || C.warn, 'voll');
    g.t = stark && D.alle || C.alle; g.zahl++; if (stark) g.stark++; g.k = 0; g.a = ziel(e); g.los = D.los(e, g.a, stark, function (t, f) { g.q.push({ t: t, f: f }); }, g.w);
    if (stark) { if (!S.banner) S.banner = { txt: SP.MODULES[m.w.id].name.replace(/\u00AD/g, '').toUpperCase(), life: 1.2, warn: true, px: 19 }; sys.ansageTon(g.w); }
    ruhe(e); FX.ring(e.x, e.y, 110, m.w.color, 0.6);
  };

  /* Inszenierung der Beute: Ringe in Waffenfarbe, Name statt „Mission erfüllt", etwas mehr Zeit zum Hinsehen */
  sys.signaturBeute = function (u) {
    const S = G.S, d = SP.MODULES[u.w.id];
    S.pickups.forEach(function (q) { if (q !== u && q.type === 'weapon' && q.t === 0) q.warten = true; });
    u.sig = true; S.banner = { txt: 'CAPTURED: ' + d.name.replace(/\u00AD/g, '').toUpperCase(), life: 3.4, px: 20 }; S.overT = Math.max(S.overT, 3.4);
    [60, 110, 170].forEach(function (r, i) { FX.ring(u.x, u.y, r, d.color, 0.6 + i * 0.3); }); SP.audio.play('skillReady');
  };
})();
