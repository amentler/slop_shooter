/* Rückfall des Zeichenstifts (js/gfx/leucht.js): Was WebGL dort nicht kann – Verläufe, Schnittflächen, Schatten, Filter,
   seltene Mischarten, Flächen mit Loch –, wird mit Canvas in ein Hilfsbild gezeichnet und an derselben Stelle der
   Reihenfolge eingefügt. Das Bild stimmt, kostet aber je Aufruf so viel wie Hunderte gewöhnlicher Stücke; deshalb meldet der
   Entwicklermodus jede Fundstelle einmal in der Konsole. Abhilfe: ARCHITEKTUR.md 2.12.
     gfx.stiftErsatz(S, I)   rüstet den Stift S nach; I = Zugriff auf sein Inneres. Liefert { fremd(stil), male(…), neu() }
     gfx.stiftErsatz.probe() Prüfstift ohne Ausgabe: .fehlt = Liste der Aufrufe, die im Flug den Rückfall brauchten */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, TAU = Math.PI * 2;
  const ZUSATZ = { shadowBlur: 0, shadowColor: 'rgba(0, 0, 0, 0)', shadowOffsetX: 0, shadowOffsetY: 0, filter: 'none', miterLimit: 10 };
  const GEHT = { 'source-over': 1, lighter: 1 }, VERLAUF = ['createLinearGradient', 'createRadialGradient', 'createConicGradient', 'createPattern'];
  const gemeldet = {};
  function stelle() { return (String(new Error().stack).split('\n').filter(function (z) { return /\.js/.test(z) && !/leucht\.js|stift-ersatz\.js/.test(z); })[0] || '').trim(); }
  function meld(was) {
    if (!SP.dev()) return;
    const wo = stelle(), k = was + wo;
    if (gemeldet[k]) return;
    gemeldet[k] = 1; console.warn('Zeichenstift: ' + was + ' läuft über den langsamen Rückfall – ' + wo);
  }

  gfx.stiftErsatz = function (S, I) {
    const h = document.createElement('canvas').getContext('2d');
    let schnitt = null;   // Kette der Schnittflächen: { vor, zug, regel, k: [x0, y0, x1, y1] }
    Object.assign(S, ZUSATZ);
    function zug(p) {   // Kopie des Pfads, Punkte in Feldeinheiten
      const X = p.X.slice(0, p.xn), Z = [];
      for (let i = 0; i < p.sn; i++) Z.push([p.ST[i], i + 1 < p.sn ? p.ST[i + 1] : p.xn]);
      return { X: X, Z: Z, R: p.RU.slice(0, p.rn * 7), rn: p.rn };
    }
    function pfad(c, q) {
      c.beginPath();
      q.Z.forEach(function (z) {
        const a = z[0], e = z[1], zu = e - a > 4 && q.X[a] === q.X[e - 2] && q.X[a + 1] === q.X[e - 1];
        for (let i = a; i < (zu ? e - 2 : e); i += 2) if (i === a) c.moveTo(q.X[i], q.X[i + 1]); else c.lineTo(q.X[i], q.X[i + 1]);
        if (zu) c.closePath();
      });
      for (let i = 0; i < q.rn; i++) { const r = q.R.subarray(i * 7, i * 7 + 7); c.moveTo(r[0] + Math.cos(r[4]) * r[2], r[1] + Math.sin(r[4]) * r[2]); c.ellipse(r[0], r[1], r[2], r[3], r[4], 0, TAU, !!r[6]); c.closePath(); }
    }
    function kasten(q, rand) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      q.Z.forEach(function (z) { for (let i = z[0]; i < z[1]; i += 2) { x0 = Math.min(x0, q.X[i]); x1 = Math.max(x1, q.X[i]); y0 = Math.min(y0, q.X[i + 1]); y1 = Math.max(y1, q.X[i + 1]); } });
      for (let i = 0; i < q.rn; i++) { const o = i * 7, r = Math.max(q.R[o + 2], q.R[o + 3]); x0 = Math.min(x0, q.R[o] - r); x1 = Math.max(x1, q.R[o] + r); y0 = Math.min(y0, q.R[o + 1] - r); y1 = Math.max(y1, q.R[o + 1] + r); }
      return [x0 - rand, y0 - rand, x1 + rand, y1 + rand];
    }
    function stil(p) { return p && p.bild && !(p instanceof window.CanvasPattern) ? h.createPattern(p.bild, 'repeat') : p; }
    /* fn(c, umformen) zeichnet in das Hilfsbild; umformen() schaltet auf die Verschiebung und Drehung des Stifts. k = Kasten in Feldeinheiten */
    function male(was, k, fn) {
      meld(was);
      const s = I.mass(), sch = S.shadowBlur * 1.5 + Math.abs(S.shadowOffsetX) + Math.abs(S.shadowOffsetY), feld = I.feld(), f = s / feld[2];   // Schatten zählen wie im 2D-Kontext in Bildpunkten der Leinwand
      let x0 = Math.max(-8, k[0] - sch), y0 = Math.max(-8, k[1] - sch), x1 = Math.min(feld[0] + 8, k[2] + sch), y1 = Math.min(feld[1] + 8, k[3] + sch);
      for (let q = schnitt; q; q = q.vor) { x0 = Math.max(x0, q.k[0]); y0 = Math.max(y0, q.k[1]); x1 = Math.min(x1, q.k[2]); y1 = Math.min(y1, q.k[3]); }
      if (!(x1 > x0) || !(y1 > y0) || !(S.globalAlpha > 0)) return;
      const w = Math.ceil((x1 - x0) * s) + 1, b = Math.ceil((y1 - y0) * s) + 1;
      h.canvas.width = w; h.canvas.height = b;   // leert und setzt alles zurück
      h.setTransform(s, 0, 0, s, -x0 * s, -y0 * s);
      for (let q = schnitt; q; q = q.vor) { pfad(h, q.zug); h.clip(q.regel); }
      ['globalAlpha', 'lineCap', 'lineJoin', 'lineWidth', 'miterLimit', 'lineDashOffset', 'font', 'textAlign', 'textBaseline', 'shadowColor', 'filter'].forEach(function (n) { h[n] = S[n]; });
      h.fillStyle = stil(S.fillStyle); h.strokeStyle = stil(S.strokeStyle); h.setLineDash(S.getLineDash());
      h.shadowBlur = S.shadowBlur * f; h.shadowOffsetX = S.shadowOffsetX * f; h.shadowOffsetY = S.shadowOffsetY * f;
      const m = I.lage();
      fn(h, function () { h.transform(m[0], m[1], m[2], m[3], m[4], m[5]); });
      I.einfuegen(h.canvas, x0, y0, w / s, b / s, S.globalCompositeOperation);
    }
    function rechteck(x, y, w, b) {   // Kasten eines verschobenen Rechtecks
      const m = I.lage(), X = [x, x + w, x, x + w].map(function (u, i) { return m[0] * u + m[2] * (y + (i > 1 ? b : 0)) + m[4]; }), Y = [x, x + w, x, x + w].map(function (u, i) { return m[1] * u + m[3] * (y + (i > 1 ? b : 0)) + m[5]; });
      return [Math.min.apply(0, X) - 1, Math.min.apply(0, Y) - 1, Math.max.apply(0, X) + 1, Math.max.apply(0, Y) + 1];
    }
    VERLAUF.forEach(function (n) { S[n] = function () { return h[n].apply(h, arguments); }; });
    S.clip = function (a) { const q = zug(I.pfad()); meld('clip'); schnitt = { vor: schnitt, zug: q, regel: a === 'evenodd' ? a : 'nonzero', k: kasten(q, 1) }; };
    S.clearRect = function () { meld('clearRect (ohne Wirkung)'); };
    /* Alles Übrige des 2D-Kontexts: stürzt nicht ab, wirkt aber nur auf das Hilfsbild */
    Object.getOwnPropertyNames(CanvasRenderingContext2D.prototype).forEach(function (n) {
      if (n in S || n === 'constructor' || n === 'canvas') return;
      const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, n);
      if (typeof d.value === 'function') { S[n] = function () { meld(n + ' (ohne Wirkung)'); return h[n].apply(h, arguments); }; S[n].rueckfall = true; }
    });
    return {
      /* Braucht der nächste Aufruf mit diesem Füll- oder Strichstil den Rückfall? Nennt den Grund. */
      fremd: function (p) {
        if (schnitt !== null) return 'clip';
        if (S.shadowBlur > 0) return 'shadowBlur';
        if (S.filter !== 'none') return 'filter';
        const o = S.globalCompositeOperation;
        if (o !== 'lighter' && o !== 'source-over') return o;
        return p === undefined || typeof p === 'string' || p && p.bild ? '' : 'Verlauf';
      },
      schnitt: function (v) { if (v !== undefined) schnitt = v; return schnitt; },
      neu: function () { schnitt = null; S.shadowBlur = 0; S.filter = 'none'; },
      flaeche: function (was, regel) { const q = zug(I.pfad()); male(was, kasten(q, 1), function (c, um) { pfad(c, q); um(); c.fill(regel === 'evenodd' ? regel : 'nonzero'); }); },
      strich: function (was) { const q = zug(I.pfad()), m = I.lage(); male(was, kasten(q, S.lineWidth * Math.max(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])) * 2 + 1), function (c, um) { pfad(c, q); um(); c.stroke(); }); },
      bild: function (was, a, k) { male(was, rechteck(k[0], k[1], k[2], k[3]), function (c, um) { um(); c.drawImage.apply(c, a); }); },
      teil: function (was, s, x, y, rot, sx, sy) { const r = Math.hypot(s.hw * sx, s.hh * sy); male(was, rechteck(x - r, y - r, 2 * r, 2 * r), function (c, um) { um(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx, sy); c.drawImage(s.n, -s.hw, -s.hh, 2 * s.hw, 2 * s.hh); }); },
      text: function (was, t, x, y, rand) { const w = S.measureText(t).width + 40; male(was, rechteck(x - w, y - 60, 2 * w, 120), function (c, um) { um(); c[rand ? 'strokeText' : 'fillText'](t, x, y); }); },
      schein: function (was, x, y, r, col, a) { male(was, rechteck(x - r, y - r, 2 * r, 2 * r), function (c, um) { um(); c.globalAlpha = Math.min(1, a); c.drawImage(I.scheibe(col), x - r, y - r, 2 * r, 2 * r); }); }
    };
  };

  /* Prüfstift: nimmt alles an, zeichnet nichts und merkt sich, was im Flug den Rückfall brauchte (js/tests/stift.js). */
  gfx.stiftErsatz.probe = function (S) {
    const fehlt = {}, V = { stift: true, globalAlpha: 1, globalCompositeOperation: 'source-over', fillStyle: '#ffffff', strokeStyle: '#ffffff', lineWidth: 1 }, F = {}, tu = function () { };
    const merk = function (was) { const wo = stelle().replace(/^.*\/(js\/)/, '$1').replace(/[)\s]+$/, ''); fehlt[was + ' (' + wo + ')'] = 1; };
    const EIGEN = { measureText: function (t) { return { width: String(t).length * 6 }; }, getLineDash: function () { return []; }, fill: function (a) { if (a !== undefined) merk('fill mit Angabe'); } };
    const kann = {}; Object.keys(S).forEach(function (n) { if (typeof S[n] === 'function') kann[n] = 1; });
    VERLAUF.concat('clip', 'clearRect').forEach(function (n) { delete kann[n]; });
    Object.getOwnPropertyNames(CanvasRenderingContext2D.prototype).forEach(function (n) { if (kann[n] && S[n].rueckfall) delete kann[n]; });
    return {
      fehlt: fehlt,
      stift: new Proxy(V, {
        get: function (o, n) {
          if (EIGEN[n]) return EIGEN[n];
          if (kann[n]) return tu;
          if (n in o) return o[n];
          if (typeof n !== 'string' || n in ZUSATZ) return ZUSATZ[n];
          if (typeof S[n] !== 'function' && !(n in CanvasRenderingContext2D.prototype)) return undefined;
          return F[n] || (F[n] = function () { merk(n); return { addColorStop: tu, setTransform: tu }; });
        },
        set: function (o, n, v) {
          o[n] = v;
          if ((n === 'fillStyle' || n === 'strokeStyle') && typeof v !== 'string' && !(v && v.bild)) merk(n + ' = Verlauf');
          else if (n === 'shadowBlur' && v > 0 || n === 'filter' && v !== 'none') merk(n);
          else if (n === 'globalCompositeOperation' && !GEHT[v]) merk(n + ' = ' + v);
          return true;
        }
      })
    };
  };
})();
