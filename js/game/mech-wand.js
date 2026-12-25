/* Geschosswand (Werte: SP.MECH.wand): eine lückenlose Reihe kleiner Geschosse über die ganze Breite, der niemand ausweichen kann. Aufgeladene Wellen (Schockwelle und
   Verwandte) löschen kleine Geschosse schon immer (loeschen in fronts.js) und reißen so eine Lücke, durch die man fliegt; eine eigene Regel gibt es dafür nicht.
     Wer keine Lücke reißt, wird genau einmal getroffen (schaden = Anteil von Hülle und Schild); die übrige Wand löst sich dabei auf.
     Sie kommt nur, wenn eine Waffe an Bord sie öffnen kann (sys.wandOeffner), sonst fällt der Baustein still aus.
     Die Ansage dauert so lange, dass die langsamste dieser Waffen neu laden kann, auch wenn sie gerade abgefeuert wurde (sys.wandAnsage).
   b = { t, warn, y, da: Geschosse stehen, aus: aufgelöst }; am Geschoss: wand = b, neben = rechter Nachbar, daT = zuletzt gesehen (für das Band im Bild) */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, M = SP.MECH.wand;

  /* Waffen, deren Welle nach vorn geht, weit genug reicht und Geschosse löscht (nur aufgeladene tun das: f.tier in fronts.js) */
  sys.wandOeffner = function () {
    return G.S.weapons.filter(function (w) { return w.charge && w.form === 'front' && w.tier > 0 && !w.fern && !w.co && w.reach >= M.reicht && Math.abs(w.dir || 0) < 30; });
  };
  /* Sekunden Ansage: nie unter M.warn; dazu zählt, was die Wand vom Rand bis kurz vor den Startplatz des Schiffs fliegt */
  sys.wandAnsage = function (l, tempo) {
    const kraft = SP.ENERGY.WEAPON_MIN + (1 - SP.ENERGY.WEAPON_MIN) * Math.min(1, G.S.p.pf === undefined ? 1 : G.S.p.pf), lade = l.reduce(function (n, w) { return Math.max(n, 1 / w.rate); }, 0) / kraft;
    return Math.max(M.warn, lade + M.reserve - (V.H - V.bot - 82 - M.vor) / tempo);
  };
  G.TER.wand = {
    start: function (d) {
      const S = G.S, w = sys.mechWerte(d), l = sys.wandOeffner(); if (!l.length) { S.banner = null; return; }
      const warn = sys.wandAnsage(l, w.tempo); S.banner = { txt: SP.TERRAIN.warn.wand, zwei: M.hinweis, life: Math.max(2, Math.min(3, warn)), warn: true };
      S.ter.push({ kind: 'wand', w: w, t: 0, warn: warn, y: -8, da: false, aus: false }); SP.audio.play('bossWarn', { vol: 0.5 });
    },
    step: function (b, dt) {
      const S = G.S; b.t += dt; if (b.t < b.warn) return;
      if (!b.da) { stellen(b); return; }
      let n = 0; for (const q of S.eb) if (q.wand === b && !q.dead) { q.daT = S.t; b.y = q.y; n++; }
      if (!n) { b.dead = true; return; }
      if (sys.auto()) for (const w of sys.wandOeffner()) if (w.ready && S.p.y > b.y && S.p.y - b.y < Math.min(150, w.reach * 0.75)) w.trig = true;   // Messpilot und Zeitraffer lösen selbst aus
    }
  };
  function stellen(b) {
    const S = G.S, n = Math.ceil(W / M.abstand), voll = S.st.hull + S.maxShield; let vor = null; b.da = true; S.wer = M.name;
    for (let i = 0; i <= n; i++) {
      const q = sys.eShot(i * W / n, -8, Math.PI / 2, 60, { r: M.r, color: '#ff4fd8' });
      q.vx = 0; q.vy = b.w.tempo; q.dmg = voll * b.w.schaden; q.wand = b; q.matt = true; q.daT = S.t; if (vor) { vor.neben = q; q.linker = vor; } vor = q;
    }
  }
  /* Der eine Treffer löst den Rest der Wand auf */
  const einschlag = sys.einschlag;
  sys.einschlag = function (q, bx, by) {
    const b = q.wand; if (!b) { einschlag(q, bx, by); return; }
    if (b.aus) { q.dead = true; return; }
    const S = G.S, p = S.p, vor = p.hull + p.shield; einschlag(q, bx, by);
    if (p.hull + p.shield < vor || p.dead) { b.aus = true; let n = 0; for (const o of S.eb) if (o.wand === b && !o.dead) { o.dead = true; if (n++ % 4 === 0) FX.pop(o.x, o.y, o.color); } }
  };
})();
