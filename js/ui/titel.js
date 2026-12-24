/* Spielname auf der Seite: Seitentitel und Schriftzug des Startbildschirms, beides aus SP.META.name. Umbenennen: siehe
   js/data/meta.js; der Schriftzug teilt und zeichnet jeden Namen aus Buchstaben und Ziffern selbst.
     SP.titel.zeilen(name)   Aufteilung in ein oder zwei Zeilen (am Leerzeichen, sonst ab acht Zeichen in der Mitte)
     SP.titel.svg(name)      Schriftzug als SVG-Text; '' wenn ein Zeichen keine Form hat – dann bleibt der einfache Text sichtbar
   Das Bild: Buchstaben aus geraden Neonbahnen, von einer Explosion zwischen den Zeilen in Keile gesprengt. Beim Laden der Seite
   einmal ein Auftritt von gut einer Sekunde (Klasse auftritt, css/titel.css), danach ein Standbild ohne Rechenzeit. */
(function () {
  'use strict';
  const SP = window.SP;

  /* Buchstaben als Linienzüge auf einem Raster von 4 × 6: je Punkt zwei Ziffern (x, y), | trennt Züge, Leerzeichen nur zum Lesen */
  const FORM = {
    A: '0602 1030 4246|0444', B: '0030 4142 3344 4536 0600|0333', C: '4010 0105 1646', D: '0030 4145 3606 00', E: '4000 0646|0333', F: '4000 06|0333',
    G: '4010 0105 1646 4323', H: '0006|4046|0343', I: '0006', J: '4045 3616 05', K: '0006|4003 46', L: '0006 46', M: '0600 2340 46', N: '0600 4640',
    O: '1030 4145 3616 0501 10', P: '0600 3041 4334 04', Q: '1030 4145 3616 0501 10|2446', R: '0600 3041 4233 03|2346', S: '4010 0102 1333 4445 3606',
    T: '0040|2026', U: '0005 1636 4540', V: '0004 2644 40', W: '0006 2346 40', X: '0046|4006', Y: '0002 2342 40|2326', Z: '0040 0646',
    0: '1030 4145 3616 0501 10', 1: '1000 06', 2: '0030 4142 0406 46', 3: '0040 4606|1343', 4: '0004 44|3036', 5: '4000 0333 4445 3606',
    6: '4010 0105 1636 4543 03', 7: '0040 4216', 8: '0040 4606 00|0343', 9: '0636 4541 3010 0103 43'
  };
  const U = 10, DICK = 14, LUFT = 8, ZEILE = 6 * U + DICK, ABSTAND = 9, RAND = 16;
  /* Bruchlinien: Winkel in Grad und seitlicher Zacken je Linie; Keil i liegt zwischen Linie i und i + 1 und ist um SCHUB[i] nach außen gerückt */
  const RISSE = [[-164, 9], [-128, -7], [-84, 8], [-37, -9], [-9, 6], [31, -8], [77, 9], [118, -8], [157, 7]], SCHUB = [4, 6, 3, 5.5, 3.5, 6, 3.5, 5, 3];
  /* Splitter: Winkel, Abstand als Anteil des Wegs bis zum Bildrand, Größe */
  const SPLITTER = [[-150, 0.93, 9], [-112, 0.9, 7], [-66, 0.93, 9], [-24, 0.95, 8], [14, 0.97, 6], [48, 0.9, 9], [96, 0.94, 7], [139, 0.92, 9], [176, 0.97, 6]];

  const r1 = function (v) { return Math.round(v * 10) / 10; };

  function zeilen(name) {
    const w = String(name).trim().toUpperCase().split(/\s+/);
    if (w.length > 1) return [w[0], w.slice(1).join('')];
    const m = Math.ceil(w[0].length / 2);
    return w[0].length < 8 ? w : [w[0].slice(0, m), w[0].slice(m)];
  }
  function breit(z) { return z === 'I' ? 0 : z === '1' ? U : 4 * U; }

  /* Eine Zeile als Pfad: { d, b } ab (0, 0), b = Breite samt Strichdicke */
  function pfad(wort) {
    let x = DICK / 2, d = '';
    for (const z of wort) {
      if (!SP.has(FORM, z)) return null;
      FORM[z].split('|').forEach(function (zug) {
        const p = zug.replace(/ /g, ''), n = p.length / 2;
        for (let i = 0; i < n; i++) d += (i ? 'L' : 'M') + (x + p[2 * i] * U) + ' ' + (DICK / 2 + p[2 * i + 1] * U);
        if (n > 2 && p.slice(0, 2) === p.slice(-2)) d += 'Z';
      });
      x += breit(z) + DICK + LUFT;
    }
    return { d: d, b: x - DICK / 2 - LUFT };
  }

  function verlauf(i) { return '<linearGradient id="ti-f' + i + '" x2="0" y2="1"><stop class="o"/><stop class="m" offset=".5"/><stop class="u" offset="1"/></linearGradient>'; }

  function svg(name) {
    const zs = zeilen(name).map(pfad);
    if (zs.some(function (z) { return !z; })) return '';
    /* Beide Zeilen gleich breit: die kürzere wächst mit, höchstens auf das Anderthalbfache */
    const B = Math.max.apply(null, zs.map(function (z) { return z.b; })), W = B + 2 * RAND;
    let y = RAND, lagen = '';
    const mitte = [];
    zs.forEach(function (z, i) {
      const k = Math.min(1.5, B / z.b);
      lagen += '<path class="z' + i + '" transform="translate(' + r1((W - z.b * k) / 2) + ' ' + r1(y) + ') scale(' + Math.round(k * 1000) / 1000 + ')" d="' + z.d + '"/>';
      y += ZEILE * k; mitte.push(y + ABSTAND / 2); y += ABSTAND;
    });
    const H = y - ABSTAND + RAND, cx = W * 0.57, cy = zs.length > 1 ? mitte[0] : H / 2;
    const weg = function (g, r, quer) { const a = g * Math.PI / 180; return [r1(cx + Math.cos(a) * r - Math.sin(a) * (quer || 0)), r1(cy + Math.sin(a) * r + Math.cos(a) * (quer || 0))]; };
    const rand = function (g) { const a = g * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return Math.min(c > 0 ? (W - cx) / c : c < 0 ? cx / -c : 1e9, s > 0 ? (H - cy) / s : s < 0 ? cy / -s : 1e9); };
    const linie = function (r) { return [weg(r[0], 26, r[1]), weg(r[0], 58, -r[1]), weg(r[0], 100, r[1] * 0.7), weg(r[0], W * 1.5)]; };
    let clips = '', keile = '', strahlen = '', splitter = '';
    RISSE.forEach(function (r, i) {
      const n = RISSE[(i + 1) % RISSE.length], bis = n[0] < r[0] ? n[0] + 360 : n[0], m = (r[0] + bis) / 2, a = m * Math.PI / 180;
      clips += '<clipPath id="ti-k' + i + '"><path d="M' + [[r1(cx), r1(cy)]].concat(linie(r), [weg(m, W * 1.5)], linie(n).reverse()).join('L') + 'Z"/></clipPath>';
      keile += '<g class="keil" style="--x:' + r1(Math.cos(a) * SCHUB[i]) + 'px;--y:' + r1(Math.sin(a) * SCHUB[i]) + 'px"><g clip-path="url(#ti-k' + i + ')"><g class="rand">' + lagen + '</g><g class="kern">' + lagen.replace(/class="z(\d)"/g, '$& style="stroke:url(#ti-f$1)"') + '</g></g></g>';
      strahlen += 'M' + weg(r[0], 8) + 'L' + weg(r[0], rand(r[0]) * 0.99);
    });
    SPLITTER.forEach(function (s, i) {
      const p = weg(s[0], rand(s[0]) * s[1]), g = s[2], w = s[0] + 40 * (i % 3 - 1), e = function (v, r) { const a = (w + v) * Math.PI / 180; return [r1(p[0] + Math.cos(a) * r), r1(p[1] + Math.sin(a) * r)]; };
      splitter += '<path class="s' + (p[1] < cy ? 0 : 1) + '" d="M' + [e(0, g), e(140, g * 0.6), e(215, g * 0.75)].join('L') + 'Z"/>';
    });
    const kopf = '<svg viewBox="0 0 ' + r1(W) + ' ' + r1(H) + '" aria-hidden="true" focusable="false" class="';
    /* Schein und Buchstaben sind getrennte Bilder: der weiche Schein wird einmal gerechnet und nur ein- und ausgeblendet */
    return kopf + 'ti-schein">' + '<g>' + lagen + '</g></svg>' +
      kopf + 'ti-schrift"><defs>' + verlauf(0) + verlauf(1) + clips + '</defs><path class="strahl" d="' + strahlen + '"/>' + keile + splitter + '</svg>' +
      kopf + 'ti-welle"><ellipse cx="' + r1(cx) + '" cy="' + r1(cy) + '" rx="' + r1(W * 0.42) + '" ry="' + r1(H * 0.42) + '" style="transform-origin:' + r1(cx) + 'px ' + r1(cy) + 'px"/></svg>';
  }

  const fest = document.title;   // <title> aus index.html, bevor er überschrieben wird
  function setzen(name) {
    const h = document.getElementById('titel'), bild = svg(name);
    document.title = name;
    if (!h) return;
    h.innerHTML = '<span></span>' + bild;
    h.firstChild.textContent = name;            // echter Text für Vorlesehilfen; ohne Bild auch sichtbar
    h.classList.toggle('bild', !!bild);
    if (!bild) return;
    h.classList.add('auftritt');
    const aus = function () { h.classList.remove('auftritt'); };
    h.querySelector('.ti-schein').addEventListener('animationend', aus);   // läuft am längsten
    setTimeout(aus, 4000);
  }

  SP.titel = { zeilen: zeilen, svg: svg, setzen: setzen, fest: fest };
  setzen(SP.META.name);
})();
