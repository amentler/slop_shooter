/* Kolosse des Schleichflugs zeichnen (Regeln: js/game/schleichflug.js), dazu Glimmer, Nadeln, Wrack und der Lichthof des Schiffs.
   Drei Zustände, an Form und Farbe zu erkennen: friedlich (kühl, Augen geschlossen, Leuchtpunkte wandern langsam), unruhig (Augen
   einen Spalt offen, Haut zittert, warmes Orange), wach (Augen weit offen, Stacheln, Rot). Über allem liegt Finsternis (gfx.dunkelheit).
   Nur Linien und einfarbige Flächen, keine Verläufe je Bild. Hier ändert sich nichts am Spielzustand. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, V = gfx.view, W = V.W, K = SP.KOLOSS, F = K.farbe, TAU = Math.PI * 2, T = gfx.TER;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const glow = function (c, x, y, r, col, a) { const o = c.globalAlpha; SP.fx.glow(c, x, y, r, col, cap(a * o, 0, 1)); c.globalAlpha = o; };

  /* Zwei Durchgänge: erst alles normal (oben < 0), darüber die Finsternis mit dem Lichtausschnitt, darüber mit der Deckkraft oben noch
     einmal, was auch im Dunkeln zu sehen ist (dunkelheit unten). blick = Deckkraft der Augen im zweiten Durchgang. */
  let oben = -1, blick = 0;
  function hell() { const Q = SP.game.S.schl; return oben >= 0 ? oben : !Q || Q.fin >= 0 ? 1 : 0.55 + 0.45 * Q.schein; }
  /* Farbe des Zustands in groben Stufen (art.mix merkt sie sich) */
  function ton(e) { const u = Math.round(cap(e.reiz / 0.75, 0, 1) * 8) / 8, w = Math.round(e.wut * 8) / 8; return art.mix(art.mix(F.ruhig, F.unruhig, u), F.wach, w); }

  /* geschlossene weiche Linie durch die Punkte [x, y, …] */
  function weich(c, p) {
    const n = p.length; c.moveTo((p[n - 2] + p[0]) / 2, (p[n - 1] + p[1]) / 2);
    for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2); }
    c.closePath();
  }
  function koerper(c, col, a, breit) {   // zum schon gelegten Pfad: dunkle Fläche, weiter Schein, klare Kante
    c.fillStyle = art.mix('#04070f', col, 0.13); c.globalAlpha = oben >= 0 ? a * 0.9 : 0.95; c.fill();
    c.strokeStyle = col; c.lineJoin = 'round'; c.globalAlpha = 0.16 * a; c.lineWidth = 9; c.stroke(); c.globalAlpha = a; c.lineWidth = breit || 2; c.stroke();
  }
  /* Auge: geschlossen ein ruhiger Bogen, dann ein Spalt, wach weit offen mit Blick zum Schiff */
  function auge(c, e, x, y, r, col, a) {
    const auf = SP.game.S.schl && SP.game.S.schl.fin >= 0 ? 0.62 : cap(e.reiz * 0.42 + (e.art === 'alte' ? e.ruhe * 0.55 : 0) + e.wut * 0.7, 0, 1), p = SP.game.S.p;
    if (oben >= 0 && blick > a) { a = blick; glow(c, x, y, r * 2.4, col, 0.4 * a); }
    c.strokeStyle = col; c.globalAlpha = a; c.lineWidth = 2; c.beginPath();
    if (auf < 0.08) { c.moveTo(x - r, y); c.quadraticCurveTo(x, y + r * 0.8, x + r, y); c.stroke(); return; }
    const h = r * 1.5 * auf; c.moveTo(x - r, y); c.quadraticCurveTo(x, y - h, x + r, y); c.quadraticCurveTo(x, y + h, x - r, y); c.closePath(); c.fillStyle = '#04060c'; c.fill(); c.stroke();
    const w = Math.atan2(p.y - e.y, p.x - e.x) - (e.art === 'zieher' ? e.dreh : 0), q = r * 0.3;
    c.fillStyle = e.wut > 0.5 ? '#ffffff' : col; c.beginPath(); c.arc(x + Math.cos(w) * q, y + Math.sin(w) * q * auf, Math.max(1, r * 0.42 * Math.min(1, auf * 1.4)), 0, TAU); c.fill();
    if (e.wut > 0.3) glow(c, x, y, r * 2, col, 0.7 * e.wut);
  }
  /* wandernde Leuchtpunkte entlang einer Reihe */
  function punkte(c, liste, t, col, a, e) {
    const fin = SP.game.S.schl && SP.game.S.schl.fin >= 0, v = e.wach ? 9 : 1.6 + 3 * e.reiz;
    for (let i = 0; i < liste.length; i += 2) {
      const k = fin ? 0.65 + 0.35 * Math.sin(t * 3 - i * 0.5) : Math.pow(0.5 + 0.5 * Math.sin(t * v - i * 0.55 + e.ph), 2);
      c.fillStyle = fin ? '#ffffff' : col; c.globalAlpha = a * (0.25 + 0.75 * k); c.beginPath(); c.arc(liste[i], liste[i + 1], 1.5 + 1.1 * k, 0, TAU); c.fill();
      if (fin || k > 0.8) glow(c, liste[i], liste[i + 1], 8, col, 0.45 * k * a);
    }
  }
  function stacheln(c, e, col, a, reihe) {   // reihe: [x, y, Richtung, Länge] – wachsen mit der Wut
    if (e.wut < 0.05) return;
    c.strokeStyle = col; c.fillStyle = art.mix('#04070f', col, 0.5); c.lineWidth = 1.5; c.globalAlpha = a; c.beginPath();
    for (const q of reihe) { const l = q[3] * e.wut, cs = Math.cos(q[2]), sn = Math.sin(q[2]); c.moveTo(q[0] - sn * 5, q[1] + cs * 5); c.lineTo(q[0] + cs * l, q[1] + sn * l); c.lineTo(q[0] + sn * 5, q[1] - cs * 5); }
    c.fill(); c.stroke();
  }
  const bebt = function (e, t) { return e.reiz > 0.2 && !e.wach ? Math.sin(t * 47 + e.ph) * 1.8 * Math.min(1, e.reiz) : 0; };
  function laden(c, e, x, y, r, col) { if (!e.tell) return; const k = cap(e.tell.t / e.tell.T, 0, 1); glow(c, x, y, r * (0.6 + 0.8 * k), col, 0.35 + 0.6 * k); c.strokeStyle = '#ffffff'; c.globalAlpha = 0.3 + 0.7 * k; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * (1.5 - 0.7 * k), 0, TAU); c.stroke(); }

  /* ---------- Schläfer: eingerollt, atmet ---------- */
  art.enemy.k_schlaefer = function (c, e, t) {
    const a = hell(), col = ton(e), z = 1 + 0.035 * Math.sin(t * 1.1 + e.ph), R = e.r * z, dx = bebt(e, t), p = [], st = [], pk = [];
    for (let i = 0; i < 18; i++) { const w = i / 18 * TAU + t * 0.05, r = R * (1 + (i % 2 ? 0.035 : -0.03)); p.push(dx + Math.cos(w) * r, Math.sin(w) * r); if (i % 2) st.push([dx + Math.cos(w) * R * 0.96, Math.sin(w) * R * 0.96, w, 26]); }
    stacheln(c, e, col, a, st);
    c.beginPath(); weich(c, p); koerper(c, col, a, 2.2);
    c.beginPath();   // der Leib läuft als Schnecke nach innen, der Kopf liegt in der Mitte
    for (let i = 0; i <= 34; i++) { const f = i / 34, w = -0.6 + f * TAU * 1.45 + t * 0.05, r = R * (0.93 - 0.6 * f); if (i) c.lineTo(dx + Math.cos(w) * r, Math.sin(w) * r); else c.moveTo(dx + Math.cos(w) * r, Math.sin(w) * r); if (i % 3 === 1) pk.push(dx + Math.cos(w) * r * 0.86, Math.sin(w) * r * 0.86); }
    c.strokeStyle = col; c.globalAlpha = a * 0.6; c.lineWidth = 1.6; c.stroke();
    c.beginPath(); c.arc(dx, 4, R * 0.27, 0, TAU); c.fillStyle = art.mix('#04070f', col, 0.24); c.globalAlpha = a; c.fill(); c.lineWidth = 1.6; c.stroke();
    auge(c, e, dx - 7, 3, 5, col, a); auge(c, e, dx + 7, 3, 5, col, a);
    punkte(c, pk, t, col, a, e); laden(c, e, dx, 0, R * 0.8, col); c.globalAlpha = 1;
  };

  /* ---------- Zieher: langer Leib mit Schwingen ---------- */
  art.enemy.k_zieher = function (c, e, t) {
    const a = hell(), col = ton(e), o = [], u = [], pk = [], st = [], dy = bebt(e, t), weg = e.jagd > 0 ? 3 : 1.5;
    const mitte = function (x) { return Math.sin(t * weg * 1.4 - x * 0.03 + e.ph) * 6 * cap((70 - x) / 140, 0, 1) + dy; };
    for (let i = 0; i <= 9; i++) { const f = i / 9, x = 92 - f * 172, b = 33 * Math.pow(Math.sin(Math.PI * Math.pow(1 - f, 0.72)), 0.75), m = mitte(x), r = Math.max(4, b); o.push(x, m - r); u.unshift(x, m + r); if (i > 1 && i < 9) { pk.push(x, m - r * 0.55, x, m + r * 0.55); if (i < 8) st.push([x, m - r, -1.75, 20], [x, m + r, 1.75, 20]); } }
    const fl = Math.sin(t * weg * 1.4 + e.ph) * 7;
    c.save(); c.rotate(e.dreh);
    for (let s = -1; s <= 1; s += 2) {   // Schwingen und Fluke
      c.beginPath(); c.moveTo(38, s * 26 + dy); c.quadraticCurveTo(16, s * (58 + fl), -22, s * (64 + fl)); c.quadraticCurveTo(-8, s * 40, -14, s * 26 + dy); c.closePath(); koerper(c, col, a * 0.8, 1.6);
      const m = mitte(-78); c.beginPath(); c.moveTo(-74, m); c.quadraticCurveTo(-96, m + s * 8, -112, m + s * (26 + fl * 0.5)); c.quadraticCurveTo(-98, m + s * 4, -96, m); c.closePath(); koerper(c, col, a * 0.8, 1.6);
    }
    stacheln(c, e, col, a, st);
    c.beginPath(); weich(c, o.concat(u)); koerper(c, col, a, 2.2);
    c.strokeStyle = col; c.globalAlpha = a * 0.4; c.lineWidth = 1.3; c.beginPath(); for (let x = 60; x > -70; x -= 10) { if (x === 60) c.moveTo(x, mitte(x)); else c.lineTo(x, mitte(x)); } c.stroke();
    auge(c, e, 66, -15 + dy, 6, col, a); auge(c, e, 66, 15 + dy, 6, col, a);
    punkte(c, pk, t, col, a, e); laden(c, e, 74, dy, 20, col);
    c.restore(); c.globalAlpha = 1;
  };

  /* ---------- Schleier: Glocke mit langen Fäden, die dem Licht ausweichen ---------- */
  art.enemy.k_schleier = function (c, e, t) {
    const S = SP.game.S, a = hell(), col = ton(e), dx = bebt(e, t), puls = 1 + 0.05 * Math.sin(t * 1.5 + e.ph), B = 62 * puls, pk = [], st = [], licht = S.schl && S.schl.licht;
    c.strokeStyle = col; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 13, l = 120 + 26 * Math.sin(i * 2.3), w = Math.sin(t * 0.9 + i * 0.8 + e.ph) * 12; let q = 0;
      if (licht) { const d = e.x + x - S.p.x, h = S.p.y - e.y; if (h > -10 && h < 230 && Math.abs(d) < 90) q = Math.sign(d || 1) * (90 - Math.abs(d)) * 0.6; }
      c.globalAlpha = a * (0.32 + 0.3 * e.wut); c.lineWidth = i % 2 ? 1.4 : 2.4; c.beginPath(); c.moveTo(dx + x, 14); c.quadraticCurveTo(x + w * 0.4 + q * 0.5, 14 + l * 0.5, x + w + q, 14 + l); c.stroke();
      pk.push(x + w + q, 14 + l);
    }
    for (let i = 0; i < 7; i++) { const w = Math.PI + (i + 0.5) / 7 * Math.PI; st.push([dx + Math.cos(w) * B * 0.95, 10 + Math.sin(w) * 50, w, 22]); }
    stacheln(c, e, col, a, st);
    c.beginPath(); c.moveTo(dx - B, 14); c.quadraticCurveTo(dx - B, -48, dx, -48); c.quadraticCurveTo(dx + B, -48, dx + B, 14);   // Kuppel, unten Wellensaum
    for (let i = 0; i < 5; i++) { const x = dx + B - (i + 1) * B * 0.4; c.quadraticCurveTo(x + B * 0.2, 30 + 3 * Math.sin(t * 2 + i), x, 14); }
    c.closePath(); koerper(c, col, a, 2.2);
    c.globalAlpha = a * 0.45; c.lineWidth = 1.3; c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(dx + i * 9, -44 + Math.abs(i) * 3); c.quadraticCurveTo(dx + i * 24, -20, dx + i * 25, 14); } c.stroke();
    auge(c, e, dx - 17, -4, 6, col, a); auge(c, e, dx + 17, -4, 6, col, a); auge(c, e, dx, -18, 4, col, a);
    punkte(c, pk, t, col, a, e); laden(c, e, dx, 6, 30, col); c.lineCap = 'butt'; c.globalAlpha = 1;
  };

  /* ---------- Die Alte: ein Leib über das ganze Feld ---------- */
  art.enemy.k_alte = function (c, e, t) {
    const S = SP.game.S, fin = S.schl ? S.schl.fin : -1, col = fin >= 0 ? F.ruhig : ton(e), a = hell(), auf = fin >= 0 ? Math.min(1, fin / 2.5) : 0, dx = bebt(e, t), atem = Math.sin(t * 0.8) * 3;
    const y = function (x) { return -30 * Math.abs(x) / 216 - auf * Math.abs(x) * 0.55; }, p = [], pk = [], st = [];
    for (let x = -250; x <= 250; x += 50) p.push(x + dx, y(x) + 44 + atem + (x % 100 ? 9 : 0) + (x ? 0 : 14));
    for (let x = 250; x >= -250; x -= 50) p.push(x + dx, y(x) - 62 + atem * 0.5);
    for (let x = -210; x <= 210; x += 30) { if (Math.abs(x) > 60) st.push([x, y(x) + 50 + atem, Math.PI / 2, 30]); }
    for (let x = -234; x <= 234; x += 18) if (Math.abs(x) > 70) pk.push(x, y(x) + 22 + atem + 8 * Math.sin(x * 0.12), x + 9, y(x) - 8 + atem);
    c.strokeStyle = col; c.lineCap = 'round';   // Barteln
    for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 3; i++) { const x = s * (34 + i * 24), l = 70 - i * 12, w = Math.sin(t * 0.9 + i + s) * 9; c.globalAlpha = a * 0.6; c.lineWidth = 2.6 - i * 0.5; c.beginPath(); c.moveTo(x, 44 + atem); c.quadraticCurveTo(x + w, 44 + l * 0.6, x + s * 10 + w * 1.6, 44 + l * (1 - auf * 0.5)); c.stroke(); pk.push(x + s * 10 + w * 1.6, 44 + l * (1 - auf * 0.5)); }
    c.lineCap = 'butt'; stacheln(c, e, col, a, st);
    c.beginPath(); weich(c, p); koerper(c, col, a, 2.6);
    c.globalAlpha = a * 0.35; c.lineWidth = 1.4; c.strokeStyle = col; c.beginPath();
    for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 4; i++) { const x = s * (84 + i * 40); c.moveTo(x, y(x) - 46 + atem); c.quadraticCurveTo(x + s * 14, y(x), x, y(x) + 40 + atem); } c.stroke();
    auge(c, e, dx - 38, 6 + atem, 17, col, a); auge(c, e, dx + 38, 6 + atem, 17, col, a);
    c.globalAlpha = a * 0.8; c.lineWidth = 2; c.strokeStyle = col; c.beginPath(); c.moveTo(dx - 20, 36 + atem); c.quadraticCurveTo(dx, 36 + atem + (e.wach ? -9 : 6 + 7 * e.ruhe), dx + 20, 36 + atem); c.stroke();
    if (e.ruhe > 0 && fin < 0) glow(c, 0, 8, 90, F.licht, 0.22 * e.ruhe);
    punkte(c, pk, t, e.ruhe > 0.02 || fin >= 0 ? art.mix(col, F.licht, Math.round((fin >= 0 ? 1 : e.ruhe) * 6) / 6) : col, a, e); laden(c, e, 0, 20, 46, col); c.globalAlpha = 1;
  };

  /* ---------- Umgebung ---------- */
  T.schein = function (c) {   // Lichthof des Schiffs
    const S = SP.game.S, Q = S.schl; if (!Q || !Q.licht || S.p.dead || oben >= 0) return;
    c.globalCompositeOperation = 'lighter'; glow(c, S.p.x, S.p.y, 170, F.licht, 0.08); glow(c, S.p.x, S.p.y - 26, 84, F.licht, 0.12); c.globalCompositeOperation = 'source-over';
  };
  T.glimmer = function (c, b, t) {   // Glimmer und Wrack leuchten selbst: nur über der Finsternis
    if (oben < 0) return;
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 13; i++) {
      const w = i * 2.4 + t * (0.7 + 0.09 * (i % 5)), r = (b.treu ? 30 : 15) + 11 * Math.sin(t * 1.3 + i * 1.9), x = b.x + Math.cos(w) * r, y = b.y + Math.sin(w * 1.1) * r * 0.85, k = 0.6 + 0.4 * Math.sin(t * 5 + i * 2.1);
      glow(c, x, y, b.treu ? 6 : 9, F.licht, (b.treu ? 0.24 : 0.5) * k); c.fillStyle = '#ffffff'; c.globalAlpha = 0.5 + 0.5 * k; c.beginPath(); c.arc(x, y, 1.5, 0, TAU); c.fill();
      c.strokeStyle = F.licht; c.lineWidth = 1; c.globalAlpha = 0.35 * k; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(w) * 6, y - Math.cos(w) * 5); c.stroke();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  };
  T.nadel = function (c, b) {   // scharfkantiger Fels
    const a = hell(), p = []; for (let i = 0; i < 9; i++) { const w = i / 9 * TAU + b.v, r = b.r * (i % 2 ? 0.86 : 1.06 - 0.04 * (i % 4)); p.push(b.x + Math.cos(w) * r, b.y + Math.sin(w) * r); }
    art.path(c, p); c.fillStyle = '#0c1220'; c.globalAlpha = oben >= 0 ? a : 1; c.fill(); c.strokeStyle = '#aab6d6'; c.lineJoin = 'round'; c.globalAlpha = a; c.lineWidth = 2; c.stroke();
    c.globalAlpha = a * 0.45; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(p[i * 6], p[i * 6 + 1]); c.lineTo(b.x + (i - 1) * b.r * 0.18, b.y - b.r * 0.1 * i); } c.stroke(); c.globalAlpha = 1;
  };
  T.wrack = function (c, b, t) {   // altes Schiff: Waffenplätze leer, nur die Lampe brennt
    if (oben < 0) return;
    const x = b.x, y = b.y, w = Math.sin(t * 0.7) * 0.16, s = gfx.SHAPES.vanguard;
    c.globalCompositeOperation = 'lighter'; glow(c, x, y - 4, 74, F.licht, 0.22 + 0.04 * Math.sin(t * 7)); c.globalCompositeOperation = 'source-over';
    gfx.poly(c, s, x, y, 0.95, w); c.fillStyle = '#10141f'; c.globalAlpha = 1; c.fill(); c.strokeStyle = '#8b93a8'; c.lineWidth = 1.6; c.stroke();
    c.strokeStyle = '#8b93a8'; c.lineWidth = 1.2; c.setLineDash([2, 2]); c.beginPath(); for (let q = -1; q <= 1; q += 2) { c.moveTo(x + q * 12 + 4, y); c.arc(x + q * 12, y, 4, 0, TAU); } c.stroke(); c.setLineDash([]);
    glow(c, x, y - 8, 16, F.licht, 0.95); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y - 8, 2.4, 0, TAU); c.fill(); c.globalAlpha = 1;
  };

  /* ---------- Finsternis ---------- */
  /* Ein vorgezeichnetes Bild mit weichem Loch um das Schiff, ringsum vier Vierecke aus seiner Ecke: fünf Bilder je Bild, kein Verlauf. */
  const M = 256, LOCH = 0.92; let maske = null;   // LOCH = Halbmesser des Ausschnitts in halben Bildbreiten
  function male() {
    const n = document.createElement('canvas'); n.width = n.height = M; const x = n.getContext('2d'), v = x.createRadialGradient(M / 2, M / 2, 0, M / 2, M / 2, M / 2 * LOCH);
    [[0, 0], [0.5, 0.05], [0.72, 0.3], [0.88, 0.72], [1, 1]].forEach(function (q) { v.addColorStop(q[0], 'rgba(0,1,5,' + q[1] + ')'); });
    x.fillStyle = v; x.fillRect(0, 0, M, M); return n;
  }
  /* Was von einem Riesen auch außerhalb des Lichts zu sehen ist, 0..1: wach ganz, die Alte beim sanften Erwachen, sonst nur im Schein
     von Glimmern und Wrack und als kurzer Schimmer beim Atmen */
  function lampe(S, x, y, r) {
    let k = 0; for (const b of S.ter) if (b.kind === 'wrack' || b.kind === 'glimmer' && !b.treu) { const d = Math.sqrt((b.x - x) * (b.x - x) + (b.y - y) * (b.y - y)) - r; k = Math.max(k, 0.5 * cap(1.2 - d / (b.kind === 'wrack' ? 90 : 60), 0, 1)); }
    return k;
  }
  function sichtbar(S, e, t) { return Math.max(e.wut, 0.85 * e.ruhe, lampe(S, e.x, e.y, e.r), 0.15 * Math.pow(Math.max(0, Math.sin(t * 1.1 + e.ph)), 10)); }
  gfx.dunkelheit = function (c, S, t) {
    const Q = S.schl, p = S.p, rest = Q.fin < 0 ? 1 : 1 - Q.fin / 2.5; if (rest > 0) {
      const R = Math.max(1, Q.weite) / LOCH, g = function (v) { return Math.round(v * V.scale) / V.scale; }, my = p.y - 0.17 * Q.weite, x0 = g(p.x - R), x1 = g(p.x + R), y0 = g(my - R), y1 = g(my + R), l = -30, o = -30, re = W + 30, u = V.H + 30;
      maske = maske || male(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = K.dunkel * rest;
      const zu = function (x, y, X, Y) { if (X > x && Y > y) c.drawImage(maske, 1, 1, 2, 2, x, y, X - x, Y - y); };
      zu(l, o, re, y0); zu(l, y1, re, u); zu(l, Math.max(o, y0), x0, y1); zu(x1, Math.max(o, y0), re, y1);
      c.drawImage(maske, 0, 0, M, M, x0, y0, x1 - x0, y1 - y0);
    }
    for (const b of S.ter) {   // Nadeln blitzen selten auf, Glimmer und Wrack leuchten
      if (b.kind === 'nadel') oben = Math.max(0, rest) * Math.max(lampe(S, b.x, b.y, b.r), 0.2 * Math.pow(Math.max(0, Math.sin(t * 1.4 + b.v)), 14)); else oben = 1;
      if (T[b.kind] && b.kind !== 'schein' && oben > 0.02) T[b.kind](c, b, t);
    }
    if (rest > 0) for (const e of S.enemies) if (e.def.koloss && !e.dead) {
      oben = sichtbar(S, e, t) * rest; blick = e.reiz > 0.12 && !e.wach ? (0.4 + 0.6 * Math.min(1, e.reiz)) * rest : 0;
      if (oben > 0.02 || blick) gfx.drawEnemy(c, e, t);
    }
    oben = -1; blick = 0; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  };
  gfx.dunkelheit.sichtbar = sichtbar; gfx.dunkelheit.maske = male;
})();
