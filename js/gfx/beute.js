/* Beute im Flug: Münzen, Kristalle, Sternkern, Upgrades, Waffen. Bildsprache in drei Merkmalen zugleich, damit nichts davon wie
   ein Geschoss aussieht: goldene Fassung um eine eigene Form · weicher goldener Schein ohne harten dunklen Saum · ruhiges Schweben.
   Gegenstück ist die Gefahr (enemy-shots.js): Pink bis Magenta, spitz oder pulsierend, weißer Kern, dunkler Saum, klare Richtung.
   Alles sind vorab gerechnete Bilder (gfx.art), im Flug ohne Verläufe. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, TAU = Math.PI * 2, HELL = '#fff3c4', TIEF = '#7a4c08';
  const GOLD = gfx.BEUTE = '#ffd23d';
  const seen = {};
  const eck = function (c, n, r, a, sx) { c.beginPath(); for (let i = 0; i < n; i++) c.lineTo(Math.cos(a + i * TAU / n) * r * (sx || 1), Math.sin(a + i * TAU / n) * r); c.closePath(); };

  /* Münzen und Kristalle: Grundradius 10, k = Index in SP.COINS.kinds */
  function coin(k) {
    const key = 'beute-c' + k;
    if (seen[key]) return key;
    seen[key] = 1;
    art.part(key, 14, 14, function (c) {
      const col = SP.COINS.kinds[k].color;
      if (k <= 2) {   // Münze: goldene Scheibe mit Rand, geprägte Raute, Glanzbogen
        c.beginPath(); c.arc(0, 0, 9.2, 0, TAU); c.fillStyle = k ? '#d9960f' : '#b9770f'; c.fill(); c.strokeStyle = GOLD; c.lineWidth = 2.6; c.stroke();
        c.beginPath(); c.moveTo(0, -5); c.lineTo(3.6, 0); c.lineTo(0, 5); c.lineTo(-3.6, 0); c.closePath(); c.fillStyle = k === 2 ? HELL : TIEF; c.fill();
        if (k === 2) { c.strokeStyle = HELL; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 6.6, 0, TAU); c.stroke(); }
        c.strokeStyle = '#ffffff'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, 9.2, 3.5, 4.6); c.stroke();
      } else if (k < 5) {   // Kristall in goldener Fassung
        const P = k === 3 ? [0, -11, 6.6, 0, 0, 11, -6.6, 0] : [0, -11, 7.6, -5, 7.6, 5, 0, 11, -7.6, 5, -7.6, -5];
        c.beginPath(); for (let i = 0; i < P.length; i += 2) c.lineTo(P[i], P[i + 1]); c.closePath();
        c.fillStyle = art.mix('#0b0a18', col, 0.5); c.fill(); c.save(); c.clip(); c.fillStyle = '#ffffff'; c.globalAlpha = 0.18; c.fillRect(-9, -12, 9, 12); c.restore();
        c.strokeStyle = GOLD; c.lineWidth = 2.2; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 0.9; c.globalAlpha = 0.45; c.beginPath(); c.moveTo(0, -11); c.lineTo(0, 11); c.moveTo(-6.6, 0); c.lineTo(6.6, 0); c.stroke();
      } else {   // Sternkern: achtzackiger Stern
        c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, q = i % 2 ? 4.8 : i % 4 ? 9 : 12.5; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
        c.closePath(); c.fillStyle = '#e0a01a'; c.fill(); c.strokeStyle = GOLD; c.lineWidth = 1.6; c.stroke(); c.fillStyle = HELL; c.beginPath(); c.arc(0, 0, 4.4, 0, TAU); c.fill();
      }
    });
    return key;
  }
  /* Credit-Objekt des Flugs: ph = Phase der Drehung, s = Größenfaktor. Münzen drehen sich um die Hochachse, Kristalle wiegen sich. */
  gfx.drawCoin = function (c, x, y, k, ph, s) {
    const r = SP.COINS.kinds[k].r * (s || 1), z = r / 10; y += Math.sin(ph * 0.7) * r * 0.18;
    art.glow(c, x, y, r * 2.1, GOLD, 0.2 + 0.05 * Math.sin(ph * 0.8)); c.globalCompositeOperation = 'source-over';
    if (k <= 2) art.put(c, coin(k), x, y, 0, z * Math.max(0.24, Math.abs(Math.cos(ph * 0.5))), z, 0);
    else art.put(c, coin(k), x, y, k === 5 ? ph * 0.15 : Math.sin(ph * 0.4) * 0.22, z, z, 0);
  };

  /* Upgrade (Sechseck) oder Waffe (Raute): dunkle Scheibe in doppelter Fassung, außen Gold, innen die Farbe des Fundes; Grundradius 12 */
  function frame(waffe, col) {
    const key = 'beute-' + (waffe ? 'w' : 'u') + col;
    if (seen[key]) return key;
    seen[key] = 1;
    art.part(key, 18, 18, function (c) {
      const n = waffe ? 4 : 6, r = waffe ? 15 : 12.5;
      eck(c, n, r, 0); c.fillStyle = art.mix('#070a16', col, 0.08); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 2.1; c.stroke();
      eck(c, n, r - 3.2, 0); c.strokeStyle = art.mix('#070a16', col, 0.7); c.lineWidth = 1.2; c.stroke();
    });
    return key;
  }
  /* Signaturwaffe eines Bosses: langsam drehender Strahlenkranz in ihrer Farbe */
  function strahlen(c, u, col, k) {
    art.glow(c, u.x, u.y, 58 * k, col, 0.55);
    c.strokeStyle = col; c.lineWidth = 2; c.globalAlpha = 0.75; c.beginPath();
    for (let i = 0; i < 8; i++) { const a = u.t * 0.9 + i * Math.PI / 4, r = (i % 2 ? 34 : 46) * k; c.moveTo(u.x + Math.cos(a) * 21 * k, u.y + Math.sin(a) * 21 * k); c.lineTo(u.x + Math.cos(a) * r, u.y + Math.sin(a) * r); }
    c.stroke(); c.globalAlpha = 1;
  }
  /* u = Eintrag in S.pickups, k = Größenfaktor; das Zeichen darauf setzt render.js. */
  gfx.drawPickup = function (c, u, k) {
    const wd = u.type === 'weapon', d = wd ? SP.MODULES[u.w.id] : SP.PICKUPS[u.type], z = k * (1 + 0.04 * Math.sin(u.t * 2.6));
    if (u.sig) strahlen(c, u, d.color, k);
    art.glow(c, u.x, u.y, 23 * k, GOLD, 0.2 + 0.06 * Math.sin(u.t * 2.6)); c.globalCompositeOperation = 'source-over';
    art.put(c, frame(wd, d.color), u.x, u.y, wd ? 0 : Math.sin(u.t * 1.3) * 0.2, z, z, 0);
  };
  /* sofort anmelden: gfx.vorrat zeichnet sie vor dem Flug */
  SP.COINS.kinds.forEach(function (d, k) { coin(k); }); Object.keys(SP.PICKUPS).forEach(function (k) { frame(false, SP.PICKUPS[k].color); });
})();
