/* Stimmung hinter den Menüs (HINTERGRUENDE.md 3.4): die Welt der nächsten offenen Mission als Standbild. Es wird ein einziges Mal
   gezeichnet, sobald die Welt vorgerechnet ist; danach kostet es nichts. Wie hell es in welcher Ansicht ist, steht in css/ambiente.css.
     UI.ambiente.bild   Leinwand des Standbilds (null, solange keins da ist oder ohne WebGL: dann bleibt der einfache Verlauf)
     UI.ambiente.id     Kennung der gezeigten Welt
     UI.ambiente.WEG    gezeigter Stand der Reise */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, welt = SP.gfx.welt, Q = UI.ambiente = { bild: null, id: '', WEG: 0.62 };
  welt.ruhe = function (id) {   // ruft js/gfx/welt.js, wenn die Welt fertig gerechnet ist
    if (id === Q.id || document.getElementById('app').dataset.ort === 'game') return;
    const b = welt.standbild(id, Q.WEG); if (!b) return;
    Q.bild = b; Q.id = id;
    const c = document.getElementById('ambiente'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); c.classList.add('da');
    document.getElementById('app').style.setProperty('--welt', SP.WELTEN[id].farben[1]);
  };
})();
