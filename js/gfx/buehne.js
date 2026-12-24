/* Leiht die Leuchtschicht (js/gfx/leucht.js) an eine andere Leinwand aus: im Schießstand und beim Verschmelzen in der
   Werkstatt liegt sie dort über dem Bild. Es gibt nur diese eine WebGL-Leinwand, also immer nur einen Entleiher.
     gfx.buehne.auf(cv, x, w, h)   Schicht über cv legen; x, w, h = Lage des Felds (V.W × V.H) in CSS-Pixeln
     gfx.buehne.ab()               zurück über das Spielfeld (auch vor jedem Flug)
     gfx.buehne.feld(cv, x, w, h)  Bild für den Bloom von leucht.fertig: cv auf das ganze Feld gerückt (cv zeigt oft nur dessen Mitte)
     gfx.buehne.einbrennen(c, x, w, h)   letztes Bild der Schicht in c malen, damit es ohne sie stehen bleibt; direkt nach leucht.fertig */
(function () {
  'use strict';
  const L = window.SP.gfx.leucht, B = window.SP.gfx.buehne = {};
  let el = null;
  B.auf = function (cv, x, w, h) {
    B.ab();
    if (!L.webgl()) return;
    el = L.leinwand(); L.feld = cv;
    el.style.cssText = 'left:' + x + 'px;top:0;right:auto;bottom:auto;width:' + w + 'px;height:' + h + 'px';
    cv.parentNode.insertBefore(el, cv.nextSibling);
  };
  B.ab = function () {
    L.feld = null;
    if (!el) return;
    const feld = document.getElementById('cv');
    el.style.cssText = ''; feld.parentNode.insertBefore(el, feld.nextSibling); el = null;
  };
  let klein = null;
  B.feld = function (cv, x, w, h) {
    if (!klein) klein = document.createElement('canvas');
    const b = 300, f = b / w, hh = Math.max(2, Math.round(h * f)), k = klein.getContext('2d');
    if (klein.width !== b || klein.height !== hh) { klein.width = b; klein.height = hh; }
    k.globalCompositeOperation = 'copy'; k.drawImage(cv, -x * f, 0, cv.width * f, cv.height * f);
    return klein;
  };
  B.einbrennen = function (c, x, w, h) {
    const q = L.leinwand(); if (!q) return;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(q, x, 0, w, h);
  };
})();
