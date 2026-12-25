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
  /* Zeichen der Upgrades statt eines Buchstabens: Umrisse im Feld 64 × 64 wie in js/ui/zeichen.js. Leben, Schild und Energie
     tragen dasselbe Zeichen wie ihr Balken im Flug; die übrigen: Feuerrate = zwei Geschosse, Krit = Einschlag, Tempo = Doppelpfeil
     nach vorn, Wendigkeit = Pfeil nach beiden Seiten, Abklingzeit = Uhr, Schildaufladung = Schild mit Plus, Kühlung = Eiskristall,
     Flügelmann = Begleitschiff, Reflexschild = umkehrender Pfeil. Im Flug als fertige Bilder (weiß auf dem Fund, farbig in der Zeile
     der gesammelten Upgrades), in Fenstern als SVG. */
  const ZEICHEN = {
    rate: 'M9 55V27Q9 15 19 6Q29 15 29 27V55ZM35 55V27Q35 15 45 6Q55 15 55 27V55Z',
    crit: 'M32 3L37 22L50 14L42 27L61 32L42 37L50 50L37 42L32 61L27 42L14 50L22 37L3 32L22 27L14 14L27 22Z',
    speed: 'M32 6L56 30H42L32 20L22 30H8ZM32 30L56 54H42L32 44L22 54H8Z',
    agile: 'M4 32L20 16V26H44V16L60 32L44 48V38H20V48Z',
    cd: 'M32 6A26 26 0 1 1 31.99 6ZM32 14A18 18 0 1 0 32.01 14ZM29 18H35V30L44 39L40 43L29 33Z',
    regen: 'M32 8L53 15V32C53 43 43 51 32 57C21 51 11 43 11 32V15ZM28 19V27H20V35H28V43H36V35H44V27H36V19Z',
    cool: 'M29 4H35V60H29ZM54.7 48.6L6.3 20.6L9.3 15.4L57.7 43.4ZM9.3 48.6L6.3 43.4L54.7 15.4L57.7 20.6Z',
    wing: 'M32 6L40 30L58 46V52L38 46L36 56H28L26 46L6 52V46L24 30Z',
    reflekt: 'M12 8H22V34A10 10 0 0 0 42 34V26H32L47 8L62 26H52V34A20 20 0 0 1 12 34Z'
  };
  const umriss = function (type) { return ZEICHEN[type] || SP.ui.zeichen.pfad[type] || ''; };   // hull, shield, energy: die Zeichen der Balken
  gfx.beuteZeichen = umriss;
  gfx.beuteSvg = function (type) { const d = SP.PICKUPS[type]; return d ? '<svg class="bz" viewBox="0 0 64 64" aria-hidden="true" style="--tint:' + d.color + '"><path d="' + umriss(type) + '"/></svg>' : ''; };
  /* Bild des Zeichens: Halbmaß 8; bunt = in der Farbe des Upgrades statt weiß */
  gfx.beuteBild = function (type, bunt) { return 'beute-' + (bunt ? 'y' : 'z') + '-' + type; };
  Object.keys(SP.PICKUPS).forEach(function (type) {
    [false, true].forEach(function (bunt) {
      art.part(gfx.beuteBild(type, bunt), 8, 8, function (c) { c.scale(0.25, 0.25); c.translate(-32, -32); c.fillStyle = bunt ? SP.PICKUPS[type].color : '#ffffff'; c.fill(new Path2D(umriss(type))); });
    });
  });

  /* Signaturwaffe eines Bosses: langsam drehender Strahlenkranz in ihrer Farbe */
  function strahlen(c, u, col, k) {
    art.glow(c, u.x, u.y, 58 * k, col, 0.55);
    c.strokeStyle = col; c.lineWidth = 2; c.globalAlpha = 0.75; c.beginPath();
    for (let i = 0; i < 8; i++) { const a = u.t * 0.9 + i * Math.PI / 4, r = (i % 2 ? 34 : 46) * k; c.moveTo(u.x + Math.cos(a) * 21 * k, u.y + Math.sin(a) * 21 * k); c.lineTo(u.x + Math.cos(a) * r, u.y + Math.sin(a) * r); }
    c.stroke(); c.globalAlpha = 1;
  }
  /* u = Eintrag in S.pickups, k = Größenfaktor. Ein Upgrade trägt sein Zeichen; die Stufe einer Waffe setzt render.js. */
  gfx.drawPickup = function (c, u, k) {
    const wd = u.type === 'weapon', d = wd ? SP.MODULES[u.w.id] : SP.PICKUPS[u.type], z = k * (1 + 0.04 * Math.sin(u.t * 2.6));
    if (u.sig) strahlen(c, u, d.color, k);
    art.glow(c, u.x, u.y, 23 * k, GOLD, 0.2 + 0.06 * Math.sin(u.t * 2.6)); c.globalCompositeOperation = 'source-over';
    art.put(c, frame(wd, d.color), u.x, u.y, wd ? 0 : Math.sin(u.t * 1.3) * 0.2, z, z, 0);
    if (!wd) art.put(c, gfx.beuteBild(u.type), u.x, u.y, 0, k, k, 0);
  };
  /* sofort anmelden: gfx.vorrat zeichnet sie vor dem Flug */
  SP.COINS.kinds.forEach(function (d, k) { coin(k); }); Object.keys(SP.PICKUPS).forEach(function (k) { frame(false, SP.PICKUPS[k].color); });
})();
