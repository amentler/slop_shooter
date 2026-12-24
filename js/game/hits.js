/* Trefferflächen: ein Gegner ist ein Kreis (e.r) oder – Bosse – mehrere Kreise e.hits = [[dx, dy, r], …] relativ zu (e.x, e.y),
   die seine KI jedes Bild auf die sichtbaren Teile legt (setHits). Alle Trefferprüfungen laufen über near und ray. */
(function () {
  'use strict';
  const SP = window.SP, sys = SP.game.sys;
  function setHits(e, list) {
    const z = e.z || 1;   // Größenfaktor (SP.SIZE): die Liste steht in Grundmaßen
    let m = 0;
    if (z !== 1) for (const h of list) { h[0] *= z; h[1] *= z; h[2] *= z; }
    for (const h of list) { const d = Math.sqrt(h[0] * h[0] + h[1] * h[1]) + h[2]; if (d > m) m = d; }
    e.hits = list; e.hr = m;   // hr = Umkreis für die Vorprüfung
  }
  /* Berührt ein Kreis (x, y, r) den Gegner? */
  function near(e, x, y, r) {
    const dx = x - e.x, dy = y - e.y, R = (e.hits ? e.hr : e.r) + r;
    if (dx * dx + dy * dy >= R * R) return false;
    if (!e.hits) return true;
    for (const h of e.hits) { const u = dx - h[0], v = dy - h[1], q = h[2] + r; if (u * u + v * v < q * q) return true; }
    return false;
  }
  /* Strahl von (x, y) in Richtung (ux, uy) mit halber Breite half: erstes getroffenes Teil als { d: Weg bis zur Mitte, r } oder null. */
  function ray(e, x, y, ux, uy, half) {
    let best = null;
    const test = function (px, py, r) {
      const rx = px - x, ry = py - y, d = rx * ux + ry * uy;
      if (d >= 0 && Math.abs(rx * uy - ry * ux) < half + r && (!best || d - r < best.d - best.r)) best = { d: d, r: r };
    };
    if (e.hits) for (const h of e.hits) test(e.x + h[0], e.y + h[1], h[2]); else test(e.x, e.y, e.r);
    return best;
  }
  Object.assign(sys, { setHits: setHits, near: near, ray: ray });
})();
