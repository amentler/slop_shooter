/* Aussehen von Geschossen und Strahlen, Waffen-Icon fürs Inventar. Bekommt einen Zeichenkontext übergeben und kennt
   weder Missionszustand noch Seite. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, TAU = Math.PI * 2;

  /* ---------- Aussehen der Geschosse ----------
     Jede Waffe hat eine eigene Farbe (color), eine Kernfarbe (c2) und eine Form, die sich aus ihren Zutaten ergibt
     (tg = ihre Bausteine): Sniper = lange Nadel, Scattergun = Raute/Ring, Rapid Fire = kurze Kapsel bzw. Außenring, Energiestrahl als Puls = kurzer
     Lichtbolzen, Licht = Funkelkreuz und Prismenschweif, Feuer = Glutschweif/Zackenkranz, Energiekugel = Halo. */
  /* Feste Längen und Strichstärken gelten mal b.z (Größenfaktor SP.SIZE.shot; ohne Angabe 1: Icons, Gegner). */
  const NOTAG = {};
  function rainbow(t, ph) { return 'hsl(' + Math.floor((t * 260 + (ph || 0) * 57) % 360) + ',100%,62%)'; }
  /* Bündel des Streulaufs (b.n > 1): ein Geschoss, das für n Schüsse steht, zeigt sie nebeneinander, damit man sie zählen kann.
     Das erste zeichnet drawShot, die übrigen sind kurze Bolzen in einem Zug. */
  function drawBundle(c, b, t) {
    const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp, x = b.x, y = b.y, n = b.n, z = b.z || 1, q = Math.min(b.r, 4 * z), gap = Math.max(b.r * 1.6, q * 2.4) + 2 * z, L = q * 1.4 + 2 * z, o0 = (1 - n) / 2 * gap, col = b.rb ? rainbow(t, b.ph) : b.color;
    const mid = n % 2 ? 0 : o0;
    b.x = x - uy * mid; b.y = y + ux * mid; drawShot(c, b, t); b.x = x; b.y = y;
    c.beginPath();
    for (let i = 0; i < n; i++) { const o = o0 + i * gap; if (o === mid) continue; const px = x - uy * o - ux * Math.abs(o) * 0.35, py = y + ux * o - uy * Math.abs(o) * 0.35; c.moveTo(px + ux * L, py + uy * L); c.lineTo(px - ux * L, py - uy * L); }
    c.globalAlpha = 0.9; c.strokeStyle = col; c.lineWidth = q * 1.3; c.stroke();
    c.globalAlpha = 1; c.strokeStyle = b.c2 || '#ffffff'; c.lineWidth = q * 0.45; c.stroke();
  }
  /* Wellenbahn: Schweif entlang des Wegs, den das Geschoss wirklich geflogen ist */
  function drawWave(c, b, ux, uy, sp, c2) {
    const A = b.homing ? b.wave * SP.FORMER.such * (b.amp === undefined ? 1 : b.amp) : b.wave, f = b.takt || 11, o0 = A * Math.sin(f * b.age), n = Math.min(9, b.age / 0.022 | 0);
    if (n < 2) return;
    c.strokeStyle = c2; c.lineCap = 'round';
    for (let s = 0; s < 2; s++) {   // vorn kräftig, hinten dünn
      c.globalAlpha = s ? 0.28 : 0.65; c.lineWidth = Math.max(1.2, b.r * (s ? 0.45 : 0.8)); c.beginPath();
      for (let i = s ? n >> 1 : 0; i <= (s ? n : n >> 1); i++) { const q = i * 0.022, d = q * sp, o = A * Math.sin(f * (b.age - q)) - o0, x = b.x - ux * d - uy * o, y = b.y - uy * d + ux * o; if (i === (s ? n >> 1 : 0)) c.moveTo(x, y); else c.lineTo(x, y); }
      c.stroke();
    }
  }
  /* Eiskristall: Raute mit heller Kante */
  function shard(c, x, y, s, a) { const u = Math.cos(a) * s, v = Math.sin(a) * s; c.moveTo(x + u * 1.7, y + v * 1.7); c.lineTo(x - v, y + u); c.lineTo(x - u * 1.7, y - v * 1.7); c.lineTo(x + v, y - u); c.closePath(); }
  /* Schweif der Stoffe: Eis zieht Kristalle nach, Elektro einen gezackten Funken */
  function drawTail(c, b, g, t, ux, uy) {
    const x = b.x, y = b.y, r = Math.min(6, b.r), z = b.z || 1;
    if (g.eis) {
      c.globalAlpha = 0.3; c.strokeStyle = '#38c8ff'; c.lineWidth = 5 * z; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * (18 * z + r * 3), y - uy * (18 * z + r * 3)); c.stroke();   // kalter Dunst
      c.globalAlpha = 0.85; c.fillStyle = '#bff2ff'; c.beginPath();
      for (let i = 1; i <= 3; i++) { const o = (i % 2 ? 1 : -1) * (2 * z + r * 0.9), d = r + i * (4 * z + r * 0.8); shard(c, x - ux * d - uy * o, y - uy * d + ux * o, (3.8 - i * 0.55) * z, t * 3 + i * 2); }
      c.fill();
    }
    if (g.blitz) {
      const k = (t * 24 | 0) + (b.ph || 0); c.globalAlpha = 0.9; c.strokeStyle = '#d9b3ff'; c.lineWidth = 1.5 * z; c.beginPath(); c.moveTo(x, y);
      for (let i = 1; i <= 5; i++) { const o = (i % 2 ? 1 : -1) * (3 + 4 * Math.abs(Math.sin(i * 2.7 + k))) * z, d = i * (3 * z + r); c.lineTo(x - ux * d - uy * o, y - uy * d + ux * o); }
      c.stroke(); c.globalAlpha = 0.35; c.strokeStyle = '#8f3dff'; c.lineWidth = 4.5 * z; c.stroke();
    }
    if (g.licht && !g.strahl) {   // Licht zerfällt hinter dem Geschoss in seine Farben; ein Laserpuls bleibt ein gerader Strich
      const P = SP.STOFF.prisma, L = 20 * z + r * 3; c.lineWidth = Math.max(1.4 * z, r * 0.45);
      for (let i = 0; i < 3; i++) { const o = (i - 1) * (3.4 * z + r * 0.7); c.globalAlpha = 0.7; c.strokeStyle = P[i]; c.beginPath(); c.moveTo(x - ux * r, y - uy * r); c.lineTo(x - ux * L - uy * o, y - uy * L + ux * o); c.stroke(); }
    }
    if (g.flamme) {   // Glut stiebt nach hinten weg
      c.fillStyle = '#ff8a3a'; c.globalAlpha = 0.8; c.beginPath();
      for (let i = 0; i < 4; i++) { const q = (t * 3.2 + i * 0.25 + (b.ph || 0) * 0.13) % 1, d = r * 2 + q * 24 * z, o = Math.sin(i * 2.4 + (b.ph || 0)) * (2 + 6 * q) * z, s = 1.9 * z * (1 - q) + 0.5; c.moveTo(x - ux * d - uy * o + s, y - uy * d + ux * o); c.arc(x - ux * d - uy * o, y - uy * d + ux * o, s, 0, TAU); }
      c.fill();
    }
  }
  /* Feuerzunge: zwei vorgezeichnete Bilder je Waffenfarbe, heiß (heller Kern) und ausbrennend; die Spitze zeigt nach oben */
  const ZUNGE = {};
  function zungen(c2, col, c3) {
    const key = c2 + col + c3;
    if (ZUNGE[key]) return ZUNGE[key];
    const mal = function (l) {
      const k = document.createElement('canvas'); k.width = 64; k.height = 128; const x = k.getContext('2d'); x.globalCompositeOperation = 'lighter';
      l.forEach(function (q) {   // Farbe, Ort, halbe Breite und Höhe, Neigung, Deckung
        x.save(); x.translate(q[1], q[2]); x.rotate(q[5]); x.scale(q[3], q[4]); const v = x.createRadialGradient(0, 0.25, 0, 0, 0, 1);
        x.globalAlpha = q[6]; v.addColorStop(0, q[0]); v.addColorStop(0.45, q[0] + '99'); v.addColorStop(1, q[0] + '00'); x.fillStyle = v; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore();
      });
      return { n: k, hw: 32, hh: 64 };
    };
    return (ZUNGE[key] = [
      mal([[c3, 32, 70, 30, 56, 0, 0.55], [col, 32, 74, 23, 50, 0, 0.8], [col, 24, 44, 9, 36, -0.14, 0.5], [col, 41, 40, 8, 32, 0.16, 0.45], [c2, 32, 86, 11, 32, 0, 0.75]]),
      mal([[c3, 32, 68, 31, 58, 0, 0.6], [c3, 20, 44, 11, 40, -0.2, 0.5], [c3, 44, 40, 10, 36, 0.22, 0.45], [col, 32, 78, 19, 40, 0, 0.45]])]);
  }
  function malZunge(c, bild, b, a, w, L, mitte, rot, cs, sn) {   // Mitte des Bildes liegt um mitte hinter dem Geschoss
    if (!(a > 0.004)) return;
    const x = b.x - cs * mitte, y = b.y - sn * mitte; c.globalAlpha = a;
    if (c.stift) { c.teil(bild, x, y, rot, w / 64, L / 128, 0); return; }
    c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(bild.n, -w / 2, -L / 2, w, L); c.restore();
  }
  function drawZunge(c, b, col, c2, c3) {
    const k = b.life / b.max, f = 1 - k, v = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1, ph = b.ph || 0;
    const w = b.r * (b.w.dicht || 1) * (3.8 + 9.6 * f) * (0.92 + 0.12 * Math.sin(ph + b.life * 21)), hinten = Math.min(v * 0.15 + w * 0.75, v * f * b.max + 4), L = hinten + v * 0.06 + w * 0.8;
    const Z = b.w.zunge || (b.w.zunge = zungen(c2, col, c3)), heiss = Math.max(0, Math.min(1, (k - 0.42) / 0.2)), rot = Math.atan2(b.vy, b.vx) + Math.PI / 2 + 0.1 * Math.sin(ph * 3 + b.life * 13);
    const a = Math.min(1, k * 3) * Math.min(1, f * 14 + 0.35) * (1 - Math.max(0, 1 - f * 2.5) * Math.min(0.6, 0.09 * (b.w.shown - 1)));   // dicht an der Mündung liegen alle Zungen übereinander: dort blasser
    const m = hinten - L / 2, cs = Math.sin(rot), sn = -Math.cos(rot);
    malZunge(c, Z[0], b, 0.62 * a * heiss, w, L, m, rot, cs, sn);
    malZunge(c, Z[1], b, 0.55 * a * (1 - heiss), w, L, m, rot, cs, sn);
    c.globalAlpha = 1;
  }
  /* Gummigeschoss: runder Ball mit zwei Nähten, die im Flug rollen; beim Abprall (b.platt) kurz eingedrückt. körper = false: nur die Nähte auf
     eine schon gezeichnete Kugel */
  function drawBall(c, b, t, r, col, c2, a, koerper) {
    const x = b.x, y = b.y, q = b.platt > t ? (b.platt - t) * 10 : 0, lang = r * (1 - 0.38 * q), quer = r * (1 + 0.38 * q), roll = (b.ph || 0) + t * 9;
    if (koerper) {
      c.globalAlpha = 0.28; c.fillStyle = col; c.beginPath(); c.ellipse(x, y, lang, quer, a, 0, TAU); c.fill();   // dunkler Bauch: Im Leuchten blieben sonst weder Farbe noch Naht
    }
    c.globalAlpha = 0.95; c.strokeStyle = col; c.lineWidth = Math.max(1.2, r * 0.3); c.beginPath(); c.ellipse(x, y, lang, quer, a, 0, TAU); c.stroke();
    c.beginPath();
    for (let s = -1; s < 2; s += 2) for (let i = 0; i <= 4; i++) {   // Naht: Bogen, der sich zur Mitte wölbt
      const u = (i / 4 - 0.5) * 1.5, v = s * (0.36 + 0.42 * u * u), px = x + (Math.cos(roll) * u - Math.sin(roll) * v) * r, py = y + (Math.sin(roll) * u + Math.cos(roll) * v) * r;
      if (i) c.lineTo(px, py); else c.moveTo(px, py);
    }
    c.lineWidth = Math.max(1, r * 0.2); c.stroke();
    c.globalAlpha = 0.6; c.fillStyle = c2; c.beginPath(); c.arc(x - r * 0.42, y - r * 0.45, r * 0.16, 0, TAU); c.fill();
  }
  function drawShot(c, b, t) {
    if (b.scherbe) {   // Splitter eines Eiskristalls (js/game/stoffe.js)
      c.globalAlpha = 0.95; c.fillStyle = b.color; c.beginPath(); shard(c, b.x, b.y, b.r * 1.5, Math.atan2(b.vy, b.vx)); c.fill(); c.globalAlpha = 0.9; c.fillStyle = '#ffffff'; c.beginPath(); shard(c, b.x, b.y, b.r * 0.7, Math.atan2(b.vy, b.vx)); c.fill(); return;
    }
    if (b.n > 1 && b.form !== 'flame' && !b.solo) { b.solo = true; drawBundle(c, b, t); b.solo = false; return; }
    const g = b.tg || NOTAG, col = b.rb ? rainbow(t, b.ph) : b.color, c2 = b.c2 || '#ffffff', c3 = b.c3 || '#ff3d2e', ph = b.ph || 0, z = b.z || 1;
    if (b.form === 'flame' && b.w && !b.arm) {
      drawZunge(c, b, b.rb ? '#ff9a3d' : b.color, c2, c3);
      if (g.blitz && (ph * 3 | 0) % 3 === 0) {   // Elektro: Funken zucken durch die Flammen
        const a = t * 30 + ph, r = b.r * (2 + 3 * (1 - b.life / b.max)); c.globalAlpha = 0.9 * b.life / b.max; c.strokeStyle = '#e6d0ff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r);
        c.lineTo(b.x + Math.cos(a + 2) * r * 0.3, b.y + Math.sin(a + 2) * r * 0.3); c.lineTo(b.x - Math.cos(a) * r, b.y - Math.sin(a) * r); c.stroke(); c.globalAlpha = 1;
      }
      return;
    }
    if (b.form === 'flame') {
      /* weiche Feuerwolke: wächst und dunkelt von der Kernfarbe über die Waffenfarbe nach Dunkelrot ab */
      const k = b.life / b.max, r = b.r * (1.2 + 3 * (1 - k));
      SP.fx.glow(c, b.x, b.y, r, k > 0.72 ? c2 : k > 0.42 ? col : k > 0.18 ? c3 : '#5a1408', 0.6 * Math.pow(k, 0.7));
      if (k > 0.72) SP.fx.glow(c, b.x, b.y, r * 0.5, '#ffffff', 0.5 * k);
      if (g.gewehr && k > 0.3) {   // Gewehr: heller Stich in Flugrichtung
        const q = 2.2 * r / (Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1), X = b.vx * q, Y = b.vy * q;
        c.globalAlpha = 0.8 * k; c.strokeStyle = c2; c.lineWidth = Math.max(1.4, r * 0.14); c.beginPath(); c.moveTo(b.x - X, b.y - Y); c.lineTo(b.x + X, b.y + Y); c.stroke();
      }
      if (g.blitz && (ph * 3 | 0) % 3 === 0) {   // Elektro: Funken zucken durch die Flammen
        const a = t * 30 + ph; c.globalAlpha = 0.9 * k; c.strokeStyle = '#e6d0ff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r);
        c.lineTo(b.x + Math.cos(a + 2) * r * 0.3, b.y + Math.sin(a + 2) * r * 0.3); c.lineTo(b.x - Math.cos(a) * r, b.y - Math.sin(a) * r); c.stroke();
      }
      return;
    }
    const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp, r = b.r, x = b.x, y = b.y;
    const bahn = b.wave && b.age !== undefined && b.dmg !== undefined;   // im Icon stehen drei Punkte für die Welle
    if (bahn) drawWave(c, b, ux, uy, sp, c2);
    if (g.eis || g.blitz || g.licht || g.flamme) { drawTail(c, b, g, t, ux, uy); if (g.eis || g.blitz) gfx.shotElement(c, b, t); }
    if (g.lader) drawChargeShot(c, b, t, col, c2, ux, uy);   // Kanone: Leuchtschweif und Stoßring
    if (g.flamme) {   // Glutschweif hinter dem Geschoss
      const L = r * (3.2 + 1.6 * Math.sin(t * 40 + ph)), w = r * 0.9;
      c.globalAlpha = 0.7; c.fillStyle = c3;
      c.beginPath(); c.moveTo(x - uy * w, y + ux * w); c.lineTo(x + uy * w, y - ux * w); c.lineTo(x - ux * L, y - uy * L); c.fill();
    }
    if (b.form === 'orb') {
      if (g.drohne) { const a = t * 14 + ph, R = r * 1.9; c.globalAlpha = 0.9; c.fillStyle = c2; c.beginPath(); c.arc(x + Math.cos(a) * R, y + Math.sin(a) * R, r * 0.3, 0, TAU); c.arc(x - Math.cos(a) * R, y - Math.sin(a) * R, r * 0.3, 0, TAU); c.fill(); }
      if (g.welle && !bahn) { c.fillStyle = c2; for (let i = 1; i <= 3; i++) { const o = Math.sin(i * 1.9 + ph) * r; c.globalAlpha = 0.6 - i * 0.15; c.beginPath(); c.arc(x - ux * i * r * 1.7 - uy * o, y - uy * i * r * 1.7 + ux * o, r * 0.3, 0, TAU); c.fill(); } }
      const pr = r * (1 + 0.14 * Math.sin(t * 18 + ph));
      if (g.streu) {            // hohler Ring
        c.globalAlpha = 0.95; c.strokeStyle = col; c.lineWidth = r * 0.55; c.beginPath(); c.arc(x, y, pr, 0, TAU); c.stroke();
        c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.32, 0, TAU); c.fill();
      } else if (g.gewehr) {    // gestreckter Bolzen
        const a = Math.atan2(uy, ux);
        c.globalAlpha = 0.8; c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r * 2.3, r * 0.8, a, 0, TAU); c.fill();
        c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.ellipse(x, y, r * 1.3, r * 0.35, a, 0, TAU); c.fill();
      } else if (g.gummi) drawBall(c, b, t, pr * 1.12, col, c2, Math.atan2(uy, ux), true);
      else {                    // volle Kugel
        c.globalAlpha = 0.75; c.fillStyle = col; c.beginPath(); c.arc(x, y, pr, 0, TAU); c.fill();
        c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.5, 0, TAU); c.fill();
      }
      if (g.kanone) { c.globalAlpha = 0.6; c.strokeStyle = col; c.lineWidth = 1.3 * z; c.beginPath(); c.arc(x, y, r * 1.75, 0, TAU); c.stroke(); }
      if (g.licht) {            // rotierendes Funkelkreuz
        const a = t * 6 + ph, L = r * 2.2;
        c.globalAlpha = 0.9; c.strokeStyle = c2; c.lineWidth = 1.4 * z; c.beginPath();
        c.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L);
        c.moveTo(x + Math.sin(a) * L, y - Math.cos(a) * L); c.lineTo(x - Math.sin(a) * L, y + Math.cos(a) * L); c.stroke();
      }
      if (g.flamme) {           // Zackenkranz
        c.globalAlpha = 0.85; c.strokeStyle = c3; c.lineWidth = 1.5; c.beginPath();
        for (let i = 0; i < 6; i++) { const a = -t * 5 + ph + i * TAU / 6; c.moveTo(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15); c.lineTo(x + Math.cos(a) * r * 1.9, y + Math.sin(a) * r * 1.9); }
        c.stroke();
      }
      if (g.gummi && (g.streu || g.gewehr)) drawBall(c, b, t, pr * 1.12, col, c2, Math.atan2(uy, ux), false);
      return;
    }
    /* Projektile */
    if (g.welle && !bahn) {     // drei verblassende Punkte in Schlangenlinie hinter dem Geschoss
      c.fillStyle = c2;
      for (let i = 1; i <= 3; i++) { const o = Math.sin(i * 1.9 + ph) * r * 1.3; c.globalAlpha = 0.6 - i * 0.15; c.beginPath(); c.arc(x - ux * i * r * 2.1 - uy * o, y - uy * i * r * 2.1 + ux * o, r * 0.42, 0, TAU); c.fill(); }
    }
    if (g.drohne) {             // zwei kreisende Rotorpunkte
      const a = t * 14 + ph, R = r * 2;
      c.globalAlpha = 0.9; c.fillStyle = c2;
      c.beginPath(); c.arc(x + Math.cos(a) * R, y + Math.sin(a) * R, r * 0.4, 0, TAU); c.arc(x - Math.cos(a) * R, y - Math.sin(a) * R, r * 0.4, 0, TAU); c.fill();
    }
    if (g.gummi) {              // Gummiball; mit Gewehr ein Lichtstrich dahinter, mit Schnellfeuer ein kleiner Nachläufer
      if (g.gewehr) { const L = Math.min(30, sp * 0.03) * z; c.globalAlpha = 0.6; c.strokeStyle = col; c.lineWidth = r * 0.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * L, y - uy * L); c.stroke(); }
      if (g.kanone) { c.globalAlpha = 0.5; c.fillStyle = col; c.beginPath(); c.arc(x - ux * r * 2.3, y - uy * r * 2.3, r * 0.6, 0, TAU); c.fill(); }
      drawBall(c, b, t, r * 1.3, col, c2, Math.atan2(uy, ux), true);
    } else if (g.strahl) {      // Puls eines Strahls: ein kurzer gerader Lichtbolzen
      const L = 21 * z + r;
      c.globalAlpha = 0.3; c.strokeStyle = col; c.lineWidth = r * 2.6; c.beginPath(); c.moveTo(x + ux * L * 0.3, y + uy * L * 0.3); c.lineTo(x - ux * L, y - uy * L); c.stroke();
      c.globalAlpha = 0.95; c.lineWidth = r * 1.25; c.stroke();
      c.globalAlpha = 1; c.strokeStyle = c2; c.lineWidth = r * 0.55; c.beginPath(); c.moveTo(x + ux * L * 0.25, y + uy * L * 0.25); c.lineTo(x - ux * L * 0.8, y - uy * L * 0.8); c.stroke();
    } else if (g.drohne && b.form !== 'orb' && !g.gewehr && !g.streu && !g.kanone) {   // kleine Dreiecksdrohne
      const a = r * 2.1, w = r * 1.5;
      c.globalAlpha = 0.95; c.strokeStyle = col; c.lineWidth = 1.8; c.beginPath();
      c.moveTo(x + ux * a, y + uy * a); c.lineTo(x - ux * a - uy * w, y - uy * a + ux * w); c.lineTo(x - ux * a * 0.4, y - uy * a * 0.4); c.lineTo(x - ux * a + uy * w, y - uy * a - ux * w); c.closePath(); c.stroke();
      c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.5, 0, TAU); c.fill();
    } else
    if (g.gewehr) {             // lange Nadel mit heller Spitze
      const L = Math.min(30, sp * 0.03) * z;
      c.globalAlpha = 0.9; c.strokeStyle = col; c.lineWidth = r * 1.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * L, y - uy * L); c.stroke();
      c.globalAlpha = 1; c.strokeStyle = c2; c.lineWidth = r * 0.45; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * L * 0.55, y - uy * L * 0.55); c.stroke();
    } else if (g.streu) {       // Raute
      const a = r * 1.9, w = r * 1.1;
      c.globalAlpha = 0.9; c.fillStyle = col; c.beginPath();
      c.moveTo(x + ux * a, y + uy * a); c.lineTo(x - uy * w, y + ux * w); c.lineTo(x - ux * a, y - uy * a); c.lineTo(x + uy * w, y - ux * w); c.fill();
      c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.45, 0, TAU); c.fill();
    } else if (g.kanone) {      // kurze, dicke Kapsel
      c.globalAlpha = 0.9; c.strokeStyle = col; c.lineWidth = r * 1.9; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * 7 * z, y - uy * 7 * z); c.stroke();
      c.globalAlpha = 1; c.strokeStyle = c2; c.lineWidth = r * 0.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * 3 * z, y - uy * 3 * z); c.stroke();
    } else {                    // einfache Kugel (Wingmen, Skill)
      c.globalAlpha = 0.9; c.fillStyle = col; c.beginPath(); c.arc(x, y, r * 1.2, 0, TAU); c.fill();
      c.globalAlpha = 1; c.fillStyle = c2; c.beginPath(); c.arc(x, y, r * 0.55, 0, TAU); c.fill();
    }
    if (g.blase) { c.globalAlpha = 0.55; c.strokeStyle = c2; c.lineWidth = 1.3 * z; c.beginPath(); c.arc(x, y, r * 1.9, 0, TAU); c.stroke(); }
  }
  function drawBeam(c, bm, t) {
    const g = bm.tg || NOTAG, col = bm.rb ? rainbow(t, 0) : bm.color, c2 = bm.c2 || '#ffffff', c3 = bm.c3 || '#ff3d2e';
    const ox = bm.x, oy = bm.y, ux = Math.cos(bm.a), uy = Math.sin(bm.a), ex = ox + ux * bm.len, ey = oy + uy * bm.len, fl = 0.85 + 0.15 * Math.sin(t * 60), z = bm.z || 1;
    const line = function () { c.beginPath(); c.moveTo(ox, oy); c.lineTo(ex, ey); c.stroke(); };
    if (g.flamme) { c.strokeStyle = c3; c.globalAlpha = 0.3; c.lineWidth = bm.half * 3.2 * (0.8 + 0.3 * Math.sin(t * 37)) + 5 * z; line(); }
    if (g.lader) { c.strokeStyle = c3; c.globalAlpha = 0.22; c.lineWidth = bm.half * 4.4 + 8 * fl * z; line(); c.strokeStyle = col; c.globalAlpha = 0.3; c.lineWidth = bm.half * 3; line(); }   // Kanone: breiter Lichthof
    c.strokeStyle = col; c.globalAlpha = 0.55; c.lineWidth = bm.half * 2 * fl + 3 * z; line();
    c.strokeStyle = c2; c.globalAlpha = 0.95; c.lineWidth = Math.max(1.5, bm.half * 0.7 * fl);
    if (g.kanone) { c.setLineDash([12, 9]); c.lineDashOffset = -t * 420; }   // Pulse laufen den Strahl entlang
    line(); c.setLineDash([]);
    if (g.eis) {                // Eis: Kristalle sitzen beiderseits am Strahl und wandern langsam
      c.globalAlpha = 0.9; c.fillStyle = '#bff2ff'; c.beginPath();
      for (let d = 14 + t * 60 % 26, i = 0; d < bm.len; d += 26, i++) { const o = (i % 2 ? 1 : -1) * (bm.half + 5 * z); shard(c, ox + ux * d - uy * o, oy + uy * d + ux * o, 3.4 * z, bm.a + (i % 2 ? 0.6 : -0.6)); }
      c.fill();
    }
    if (g.blitz) {              // Elektro: eine Zackenlinie springt um den Strahl
      const w = bm.half + 6 * z, st = 16, k = t * 30 | 0;
      c.strokeStyle = '#d9b3ff'; c.globalAlpha = 0.8; c.lineWidth = 1.4; c.beginPath(); c.moveTo(ox, oy);
      for (let d = st, i = k; d < bm.len; d += st, i++) { const o = (i % 2 ? w : -w) * (0.5 + 0.5 * Math.abs(Math.sin(i * 2.7 + k))); c.lineTo(ox + ux * d - uy * o, oy + uy * d + ux * o); }
      c.stroke();
    }
    if (g.streu) {              // helle Randlinien
      const w = bm.half + 1.5 * z;
      c.globalAlpha = 0.7; c.lineWidth = 1.2; c.beginPath();
      c.moveTo(ox - uy * w, oy + ux * w); c.lineTo(ex - uy * w, ey + ux * w); c.moveTo(ox + uy * w, oy - ux * w); c.lineTo(ex + uy * w, ey - ux * w); c.stroke();
    }
    if (bm.n > 1) {             // Bündel des Streulaufs: je Schuss eine Nebenlinie
      c.globalAlpha = 0.9; c.strokeStyle = c2; c.lineWidth = 1.2; c.beginPath();
      for (let i = 1; i < bm.n; i++) { const o = (i % 2 ? 1 : -1) * (bm.half + 2 + 2.6 * (i + 1 >> 1)); c.moveTo(ox - uy * o, oy + ux * o); c.lineTo(ex - uy * o, ey + ux * o); }
      c.stroke();
    }
    if (g.gewehr || g.blase) {  // Ringe (Gewehr: Querstriche, Energieblase: Kugeln) wandern den Strahl entlang
      const step = g.blase ? 46 : 30, off = (t * 380) % step, w = bm.half * 1.4 + 6 * z;
      c.globalAlpha = 0.85; c.strokeStyle = g.blase ? col : c2; c.fillStyle = c2; c.lineWidth = 1.5;
      for (let d = off; d < bm.len; d += step) {
        const px = ox + ux * d, py = oy + uy * d;
        if (g.blase) { c.beginPath(); c.arc(px, py, bm.half * 0.9 + 3 * z, 0, TAU); c.fill(); }
        else { c.beginPath(); c.moveTo(px - uy * w, py + ux * w); c.lineTo(px + uy * w, py - ux * w); c.stroke(); }
      }
    }
    if (g.drohne) {             // zielt selbst: Leuchtpunkte umkreisen den Strahl auf dem Weg nach vorn
      const w = bm.half + 7 * z; c.globalAlpha = 0.9; c.fillStyle = c2; c.beginPath();
      for (let d = t * 260 % 64; d < bm.len; d += 64) { const o = Math.sin(d * 0.07 - t * 9) * w, px = ox + ux * d - uy * o, py = oy + uy * d + ux * o; c.moveTo(px + 2.4 * z, py); c.arc(px, py, 2.4 * z, 0, TAU); }
      c.fill();
    }
    const jit = SP.fx.rand();
    SP.fx.glow(c, ox + ux * 6 * z, oy + uy * 6 * z, (7 + 3 * jit) * z, c2, 0.85 * (bm.mq || 1));   // Mündung; mq = Anteil bei mehreren Strahlen
    SP.fx.glow(c, ex, ey, (3 * bm.half + 8 * z) * z * (0.95 + 0.1 * jit), col, 0.8 * Math.max(0.4, bm.mq || 1));         // Einschlag: farbiger Hof, heller Kern
    SP.fx.glow(c, ex, ey, (1.5 * bm.half + 4 * z) * z * (0.95 + 0.1 * jit), c2, 0.95 * Math.max(0.4, bm.mq || 1));
  }
  /* Geschoss der Kanone: Leuchtschweif und pulsierender Stoßring um das Geschoss (zusätzlich zur Form der übrigen Zutaten). */
  function drawChargeShot(c, b, t, col, c2, ux, uy) {
    const r = b.r, x = b.x, y = b.y, L = r * 4.2, w = r * 1.05, ph = b.ph || 0;
    c.globalAlpha = 0.3; c.fillStyle = col;
    c.beginPath(); c.moveTo(x - uy * w, y + ux * w); c.lineTo(x + uy * w, y - ux * w); c.lineTo(x - ux * L, y - uy * L); c.fill();
    c.globalAlpha = 0.55; c.fillStyle = c2;
    c.beginPath(); c.moveTo(x - uy * w * 0.45, y + ux * w * 0.45); c.lineTo(x + uy * w * 0.45, y - ux * w * 0.45); c.lineTo(x - ux * L * 0.6, y - uy * L * 0.6); c.fill();
    c.globalAlpha = 0.28; c.fillStyle = col; c.beginPath(); c.arc(x, y, r * 2.1, 0, TAU); c.fill();
    c.globalAlpha = 0.8; c.strokeStyle = c2; c.lineWidth = 1.6;
    c.beginPath(); c.arc(x, y, r * (1.55 + 0.2 * Math.sin(t * 22 + ph)), 0, TAU); c.stroke();
  }

  /* ---------- Spuren der Railgun ----------
     Zerfasernde Ionenspur: ein dünner Kern, der in Stücke zerfällt, und zwei Fasern, die auseinandertreiben. k = Alter 0..1,
     step = Länge eines Stücks. Spuren von Gegnern sind blasser. Liegt unter allen Schiffen, nichts davon leuchtet nach. */
  function railLine(c, r, k, step) {
    const q = 1 - k, ux = Math.cos(r.a), uy = Math.sin(r.a), al = (r.bright || (r.foe ? 0.26 : 0.55)) * Math.pow(q, 0.85), amp = 1.6 + (6 + r.half) * k;
    const n = Math.min(60, Math.ceil(r.len / step)), V = gfx.view, out = function (x, y) { return x < -20 || x > V.W + 20 || y < -20 || y > V.H + 20; };
    c.lineCap = 'butt';
    c.globalAlpha = al; c.strokeStyle = r.c2; c.lineWidth = r.foe ? 1 : 0.8 + 0.22 * r.half; c.beginPath();
    let m = 0;
    for (; m < n; m++) {
      const j = Math.sin(m * 2.7 + r.ph), d = Math.max(0, (m + 0.4 * k * j) * step), on = step * (0.95 - 0.75 * k + 0.35 * k * Math.sin(m * 4.3 + r.ph)), x = r.x + ux * d, y = r.y + uy * d, e = Math.min(on, r.len - d);
      if (m && out(x, y)) break;
      if (e <= 0) continue;
      c.moveTo(x, y); c.lineTo(x + ux * e, y + uy * e);
    }
    c.stroke();
    c.globalAlpha = al * 0.8; c.strokeStyle = r.color; c.lineWidth = 1; c.beginPath();
    for (let s = -1; s < 2; s += 2) for (let i = 0; i < m; i++) {
      if ((i * 7 + (s > 0 ? 3 : 0)) % 10 < k * 8) continue;   // immer mehr Faserstücke fehlen
      const o0 = s * amp * (0.6 + 0.4 * Math.sin(i * 1.9 + r.ph)), o1 = s * amp * (0.6 + 0.4 * Math.sin(i * 1.9 + 1.9 + r.ph)), d0 = i * step, d1 = Math.min(r.len, d0 + step);
      c.moveTo(r.x + ux * d0 - uy * o0, r.y + uy * d0 + ux * o0); c.lineTo(r.x + ux * d1 - uy * o1, r.y + uy * d1 + ux * o1);
    }
    c.stroke();
    const g = r.tg;
    if (g && (g.flamme || g.eis || g.blitz)) {   // die Stoffe bleiben auf der Spur zurück
      c.globalAlpha = Math.min(1, al * 1.3); c.beginPath();
      if (g.blitz) { c.strokeStyle = '#d9b3ff'; c.lineWidth = 1.3; for (let i = 0; i < m; i++) { const d = i * step, o = (i % 2 ? 1 : -1) * (4 + 5 * Math.abs(Math.sin(i * 2.7 + r.ph + (k * 14 | 0)))), x = r.x + ux * d - uy * o, y = r.y + uy * d + ux * o; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); c.beginPath(); }
      if (g.eis) { c.fillStyle = '#bff2ff'; for (let i = 1; i < m; i += 2) { const d = i * step, o = (i % 4 === 1 ? 1 : -1) * (5 + 4 * k); shard(c, r.x + ux * d - uy * o, r.y + uy * d + ux * o, 3.2 * q + 0.8, i + k); } c.fill(); c.beginPath(); }
      if (g.flamme) { c.fillStyle = r.c3 || '#ff5a1a'; for (let i = 0; i < m; i++) { const d = i * step + 7, o = 7 * Math.sin(i * 2.3 + r.ph) * (0.4 + k), x = r.x + ux * d - uy * o, y = r.y + uy * d + ux * o - 14 * k, s = 2.4 * q + 0.6; c.rect(x - s / 2, y - s / 2, s, s); } c.fill(); }
    }
    c.globalAlpha = 1;
  }
  gfx.drawRails = function (c, S, t) {
    if (!S.rails) return;
    c.globalCompositeOperation = 'source-over';
    for (const r of S.rails) { const k = (t - r.t0) / r.life; if (k >= 0 && k < 1) railLine(c, r, 0.1 + 0.9 * k, 22); }   // schon im ersten Bild aufgefasert: kein durchgehender Strahl
  };

  /* ---------- Icons fürs Inventar ----------
     Das Icon einer Waffe zeigt ihre echten Geschosse (dieselben Zeichenroutinen wie im Flug), schräg nach rechts oben. */
  /* Lose Bausteine ohne eigenen Schuss: die Stoffe, der Gummiball und der Miniaturizer (großer Kreis, vier Pfeile, kleiner Punkt) */
  const stoff = function (c, w) { gfx.element(c, w.id, 32, w.id === 'licht' ? 32 : 26, w.id === 'licht' ? 0.5 : 0.85, 0.2); };
  const LOSE = {
    licht: stoff, flamme: stoff, blitz: stoff, eis: stoff,
    gummi: function (c, w) { drawBall(c, { x: 32, y: 32, ph: 0.6 }, 0.3, 17, w.color, w.c2, 0, true); },
    mini: function (c, w) {
      c.strokeStyle = w.color; c.lineWidth = 2; c.globalAlpha = 0.45; c.setLineDash([5, 5]); c.beginPath(); c.arc(32, 32, 25, 0, TAU); c.stroke(); c.setLineDash([]);
      c.globalAlpha = 0.95; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath();
      for (let i = 0; i < 4; i++) { const a = TAU / 8 + i * TAU / 4, u = Math.cos(a), v = Math.sin(a), p = function (r, o) { return [32 + u * r - v * o, 32 + v * r + u * o]; }, s = p(26, 0), e = p(12, 0), l = p(18, -5), r = p(18, 5); c.moveTo(s[0], s[1]); c.lineTo(e[0], e[1]); c.moveTo(l[0], l[1]); c.lineTo(e[0], e[1]); c.lineTo(r[0], r[1]); }
      c.stroke();
      c.globalAlpha = 1; c.fillStyle = w.c2; c.beginPath(); c.arc(32, 32, 5, 0, TAU); c.fill();
    }
  };
  gfx.drawWeaponIcon = function (c, k, s) {
    const w = SP.buildWeapon(k), A = -Math.PI / 4, ox = 13, oy = 51;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s, s);
    c.save(); c.scale(s / 64, s / 64); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    if (w.form === 'teil') {
      if (LOSE[w.id]) { LOSE[w.id](c, w); c.restore(); c.globalAlpha = 1; return; }
      Object.assign(w, { form: 'bullet', count: w.id === 'streu' ? 3 : 1, arc: 0.4, rate: w.id === 'kanone' ? 9 : 1, size: w.id === 'lader' ? 1.8 : 1 });   // loser Zusatz: sein Zeichen ist der Schuss, den er macht
    }
    const n = Math.min(w.count, 3), base = { color: w.color, c2: w.c2, c3: w.c3, tg: w.tg, rb: false, ph: 0.6, form: w.form };
    for (let i = 0; i < n; i++) {
      const a = A + (n > 1 ? (i / (n - 1) - 0.5) * Math.max(0.6, Math.min(1.1, w.arc * 2)) : 0), ux = Math.cos(a), uy = Math.sin(a);
      if (w.form === 'front') {   // Druckfront: läuft von unten links nach oben rechts, mehrere hintereinander
        gfx.drawFront(c, Object.assign({}, base, { x: ox - 2, y: oy + 2, a: A, arc: Math.min(1.5, Math.max(0.55, w.arc)), r: 46 - i * 12, R: 90 }, { z: 0.95, symbol: n > 1 ? 1 : 2, out: 0, tier: 0 }), 0.3, A + (w.wave ? 0.22 : 0), 1);
      } else if (w.rail) {   // Spur und an ihrem Ende das Geschoss
        railLine(c, Object.assign({}, base, { x: ox, y: oy, a: a, len: 44, half: 5 + w.width, bright: 1.5 }), 0.2, 11);
        const x = ox + ux * 47, y = oy + uy * 47; c.globalAlpha = 1; c.fillStyle = '#ffffff';
        c.beginPath(); c.moveTo(x + ux * 6, y + uy * 6); c.lineTo(x - ux * 4 - uy * 2.6, y - uy * 4 + ux * 2.6); c.lineTo(x - ux * 4 + uy * 2.6, y - uy * 4 - ux * 2.6); c.fill(); c.lineCap = 'round';
      } else if (w.form === 'beam') {
        const bm = Object.assign({}, base, { x: ox, y: oy, a: a, len: 46, half: Math.min(6, 2.2 * w.width) });
        if (w.prall) { bm.len = n > 1 ? 30 : 38; drawBeam(c, Object.assign({}, bm, { x: ox + ux * bm.len, y: oy + uy * bm.len, a: a + 1.95, len: 21, half: bm.half * 0.75 }), 0.31); }   // knickt ab
        drawBeam(c, bm, 0.31);
      } else if (w.form === 'flame') {
        for (let d = 6; d <= 44; d += 6.5) {
          const k2 = 1 - d / 50;
          drawShot(c, Object.assign({}, base, { x: ox + ux * d, y: oy + uy * d, vx: ux, vy: uy, r: 3.4 * Math.min(1.6, w.range), life: k2, max: 1 }), 0.3);
        }
      } else {
        const r = Math.min(10, (w.form === 'orb' ? 6.5 : 5) * Math.sqrt(w.size)), far = n > 1 ? 32 : 36;
        const shot = function (d) { drawShot(c, Object.assign({}, base, { x: ox + ux * d, y: oy + uy * d, vx: ux * w.speed, vy: uy * w.speed, r: r, life: 1, max: 1 }), 0.3); };
        if (w.rate / (1 + SP.WUP.rate.per * w.upRate) >= 4.5 && n === 1) shot(far - 20);   // Schnellfeuer: zwei Geschosse hintereinander
        shot(far);
      }
    }
    if (w.prall && w.form !== 'beam') {   // Abprallen: geknickte Bahn an einer Wand, in der freien Ecke
      c.globalAlpha = 0.8; c.strokeStyle = SP.MODULES.gummi.color; c.lineWidth = 2.4; c.beginPath(); c.moveTo(4, 8); c.lineTo(15, 19); c.lineTo(26, 8); c.stroke();
      c.globalAlpha = 0.55; c.lineWidth = 1.8; c.beginPath(); c.moveTo(7, 23); c.lineTo(23, 23); c.stroke();
    }
    if (w.ring) gfx.drawFront(c,Object.assign({}, base, { x: 45, y: 19, a: 0, arc: Math.PI * 2, r: 16, R: 26, ring: true, color: SP.MODULES.stoss.color, z: 0.9, symbol: 0, out: 0 }), 0.3, 0, 0.9);   // Ringwelle um den Einschlag
    c.restore(); c.globalAlpha = 1;
  };

  gfx.drawShot = drawShot; gfx.drawBeam = drawBeam;
  /* Verweis unter dem bisherigen Namen für die Oberfläche (entfällt mit R4) */
  SP.drawWeaponIcon = gfx.drawWeaponIcon;
})();
