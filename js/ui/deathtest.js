/* Entwicklerhilfe zu den Todesarten (js/gfx/deaths.js): Abschnitt in der Seitenleiste des Testgeländes, Standbilder und
   Messung über die Adresszeile. Ohne Einfluss auf das Spiel.
     ?test=test&boom=tod-panzer:0.3   Gegnertyp (auch Boss, geplanter Typ) 0,3 s nach dem Abschuss
     …&boom=tod-arten:0.2             je ein Vertreter jeder Todesart nebeneinander, beschriftet
     …&boom=tod-alle:0.2              alle heutigen Gegnertypen
     …&boom=tod-elite:0.2             dieselben Waffenträger als Elitegegner
     …&boom=tod-reihe-panzer          ein Typ zu zwölf Zeitpunkten
     …&boom=tod-messung               20 Tode zugleich, bisherige und neue Fassung im Wechsel: „ TODE {…}" im Seitentitel */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, G = SP.game, FX = SP.fx, V = SP.gfx.view, D = FX.deaths;
  const NAMES = { verpuffen: 'Verpuffen', dematerialisieren: 'Dematerialisieren', zersplittern: 'Zersplittern', implodieren: 'Implodieren', ausbrennen: 'Ausbrennen', knall: 'Knall', broeckeln: 'Bröckeln', mehrfach: 'Mehrfachexplosion' };
  const def = function (t) { return SP.ENEMIES[t] || SP.BOSSES[t] || { name: t, r: 28, color: '#e8c46a' }; };
  function kill(t, x, y, elite) {
    const d = def(t), q = elite ? SP.ARMS.elite.size : 1, z = (SP.BOSSES[t] ? SP.SIZE.boss : SP.SIZE.foe) * q;
    const e = { type: t, def: d, elite: !!elite, r: d.r * z, R: d.r * q, z: z, x: x, y: y, rot: 0, ang: 1.2, burnT: 0, mvx: 0, mvy: Math.min(120, d.speed || 0), boss: !!SP.BOSSES[t] };
    if (e.boss) FX.bossBoom(x, y, d.color, e); else FX.kill(e);
  }
  function label(x, y, s) { G.S.texts.push({ x: x, y: y, txt: s, color: '#ffffff', big: false, life: 1, t0: 0 }); }
  function run(sec) { for (let i = 0, k = Math.round(sec * 60); i < k; i++) FX.update(1 / 60); }
  function empty() {
    const S = G.S;
    S.enemies = []; S.eb = []; S.pb = []; S.coins = []; S.pickups = []; S.beams.length = 0; S.texts = []; S.shake = 0; S.banner = null;
    FX.clear(); FX.mute(false);
  }

  /* ---------- Seitenleiste ---------- */
  UI.testExtra = function () {
    if (!SP.dev()) return '';
    return '<h4>Todesarten ansehen</h4><div class="chips">' + Object.keys(SP.ENEMIES).concat(Object.keys(SP.BOSSES)).map(function (t) {
      const d = def(t);
      return '<button class="chip" style="--tint:' + UI.h.esc(d.color) + '" data-act="testDeath" data-arg="' + UI.h.esc(t) + '" title="' + NAMES[D.kindOf(t, d.r)] + '">' + d.name + ' · ' + NAMES[D.kindOf(t, d.r)] + '</button>';
    }).join('') + '</div>';
  };
  UI.actions.testDeath = function (t) {
    if (!G.S) return;
    if (document.getElementById('testpanel').classList.contains('open')) UI.actions.testPanel();   // Handy: Liste schließen, sonst steht das Spiel
    kill(t, V.W / 2, V.H * 0.32);
  };

  /* ---------- Standbilder und Messung ---------- */
  const demo = G.fxDemo;
  G.fxDemo = function (art, age) {
    if (!G.S || art.indexOf('tod-') !== 0) return demo(art, age);
    const what = art.slice(4), S = G.S, W = V.W;
    empty(); S.p.y = V.H - V.bot - 20;
    if (what === 'messung') { document.title += ' TODE ' + JSON.stringify(measure()); return; }
    if (what === 'arten' || what === 'alle' || what === 'elite') {
      const ts = what === 'elite' ? Object.keys(SP.ARMS.mount) : what === 'alle' ? Object.keys(SP.ENEMIES) : D.KINDS.map(function (k) { return { verpuffen: 'drone', mehrfach: 'panzer' }[k] || Object.keys(SP.ENEMIES).filter(function (t) { return D.kindOf(t) === k; })[0]; });
      const cols = what !== 'arten' ? 3 : 2, rows = Math.ceil(ts.length / cols), h = (V.H - 150) / rows;
      ts.forEach(function (t, i) {
        const x = W * (i % cols + 0.5) / cols, y = 90 + h * ((i / cols | 0) + 0.4);
        kill(t, x, y, what === 'elite'); label(x, y + h * 0.5, what !== 'arten' ? def(t).name : NAMES[D.kindOf(t)]);
      });
      run(age);
    } else if (what.indexOf('reihe-') === 0) {   // Zeitpunkte: versetzt gestartet, damit ein Bild alle zeigt
      const t = what.slice(6), N = 12, step = (age || 0.96) / N, h = (V.H - 140) / 4;
      for (let i = N - 1; i >= 0; i--) {
        const x = W * (i % 3 + 0.5) / 3, y = 80 + h * ((i / 3 | 0) + 0.4);
        kill(t, x, y); label(x, y + h * 0.52, ((i + 0.5) * step).toFixed(2) + ' s'); run(i ? step : step / 2);
      }
    } else { kill(what, W / 2, Math.round(V.H * 0.38)); run(age); }
    SP.gfx.render();
  };
  /* 20 Tode im selben Bild, danach 60 Bilder rechnen und zeichnen; abwechselnd alt und neu. Das Auslesen eines Bildpunkts
     erzwingt, dass die Zeichenbefehle wirklich ausgeführt sind. */
  function measure() {
    const c = document.getElementById('cv').getContext('2d'), mixT = ['drone', 'jaeger', 'schuetze', 'panzer', 'bollwerk', 'spalter', 'brutschiff', 'minenleger', 'kamikaze', 'querlaeufer'];
    const res = {}, R = function (v) { return Math.round(v * 100) / 100; };
    const one = function (mode) {
      empty();
      for (let i = 0; i < 20 && mode !== 'leer'; i++) {
        const t = mode === 'neuGross' || mode === 'altGross' ? 'brutschiff' : mixT[i % 10], d = def(t), x = 40 + (i % 5) * 80, y = 90 + (i / 5 | 0) * 110;
        if (mode.indexOf('alt') === 0) FX.killPlain({ type: t, def: d, r: d.r, x: x, y: y, burnT: 0 }); else kill(t, x, y);
      }
      const ts = []; let peak = 0;
      for (let i = 0; i < 60; i++) {
        const t0 = performance.now(); FX.update(1 / 60); SP.gfx.render(); c.getImageData(0, 0, 1, 1); ts.push(performance.now() - t0);
        peak = Math.max(peak, FX.stats().n);
      }
      return { ts: ts, peak: peak };
    };
    const modes = ['leer', 'alt', 'neu', 'altGross', 'neuGross'], all = {}, peaks = {};
    modes.forEach(function (m) { one(m); all[m] = []; });   // Aufwärmen
    for (let k = 0; k < 3; k++) modes.forEach(function (m) { const o = one(m); all[m] = all[m].concat(o.ts); peaks[m] = o.peak; });
    modes.forEach(function (m) { const t = all[m].sort(function (a, b) { return a - b; }); let s = 0; t.forEach(function (v) { s += v; }); res[m] = { avg: R(s / t.length), p95: R(t[t.length * 0.95 | 0]), max: R(t[t.length - 1]), teile: peaks[m] }; });
    empty(); res.q = FX.q; return res;
  }
})();
