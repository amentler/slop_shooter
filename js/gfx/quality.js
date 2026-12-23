/* Qualitätsstufe der Darstellung und Bildtakt. Einstellung (Spielstand, grafik): auto · hoch · spar.
   Automatisch: sinkt die Bildrate dauerhaft, wird zuerst die Bildpunktzahl und die Teilchenmenge gesenkt, nie die
   Lesbarkeit der Gegnergeschosse (sie hängen von keiner Stufe ab). Träge: eine Sekunde schlechte Werte senken,
   erst viele gute heben wieder an, und nach einem Rückfall dauert der nächste Versuch doppelt so lange.
   Die Stufe ändert nur Bilder, nie das Spiel. gfx.quality.level() · set(v) · takt(ts) · bild(abstand, arbeit) */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, FX = SP.fx;
  /* dichte = Bildpunkte je CSS-Pixel höchstens · punkte = Bildpunkte je Spieleinheit höchstens · fx = Teilchenstufe
     (LOOK in fx.js) · schicht = Auflösung der Leuchtschicht */
  /* Untergrenze: darunter werden kleine Schüsse und Schrift sichtbar pixelig (geprüft bei 390 und 866 Bildpunkten Breite). */
  const STUFEN = [
    { name: 'sparsam', dichte: 1.3, punkte: 1.9, fx: 0, schicht: 0.6 },
    { name: 'mittel', dichte: 1.5, punkte: 2.1, fx: 1, schicht: 0.75 },
    { name: 'gut', dichte: 1.75, punkte: 2.4, fx: 2, schicht: 0.8 },
    { name: 'voll', dichte: 2, punkte: 3.6, fx: 2, schicht: 1 }];
  const T = { fenster: 0.5, schlecht: 2, gut: 24, arbeit: 13, abstand: 19.5, leicht: 7, halb: 5.5, voll: 3.5 };   // Fenster in s, Zahl der Fenster, Zeiten in ms
  let fest = null, stufe = 3, n = 0, zeit = 0, lang = 0, arbeit = 0, boese = 0, gute = 0, warten = T.gut, halb = false, letzte = 0, hertz = 16.7, anzeige = null;
  const A = { fps: 0, ms: 0, max: 0, naechst: 0 };
  function wahl() { return fest !== null ? 'fest' : (SP.save && SP.save.grafik) || 'auto'; }
  function anwenden(v) {
    stufe = Math.max(0, Math.min(3, v));
    FX.quality(STUFEN[stufe].fx); gfx.leucht.aufloesung = STUFEN[stufe].schicht;
    if (SP.game && SP.game.S) gfx.resize();
  }
  const Q = gfx.quality = {
    level: function () { return stufe; },
    stufe: function () { return STUFEN[stufe]; },
    /* Einstellung übernehmen: beim Laden, beim Start eines Flugs und nach dem Umschalten im Menü. */
    neu: function () {
      const w = wahl();
      if (w === 'fest') return;
      boese = gute = n = zeit = lang = arbeit = 0;
      anwenden(w === 'hoch' ? 3 : w === 'spar' ? 0 : stufe);
    },
    /* Für Prüfläufe und ?fx=: Teilchenstufe festhalten, volle Auflösung, keine Automatik. */
    halten: function () { fest = true; stufe = 3; gfx.leucht.aufloesung = 1; },
    /* Soll zu diesem Zeitpunkt gezeichnet werden? Auf schnellen Bildschirmen (90/120 Hz) wird auf gleichmäßig 60 (45)
       Bilder gewechselt, wenn ein Bild sonst zu viel vom Takt frisst – oder wenn sparsam gewählt ist. */
    takt: function (ts) {
      const d = ts - letzte;
      if (d > 0 && d < 50) hertz += (d - hertz) * 0.05;
      const erst = !letzte; letzte = ts;
      if (erst || hertz > 13 || !(halb || wahl() === 'spar')) { Q.auslassen = false; return true; }
      Q.auslassen = !Q.auslassen;
      return !Q.auslassen;
    },
    /* Nach jedem gezeichneten Bild: Abstand zum vorigen und Rechenzeit in ms. */
    bild: function (d, ms) {
      if (d <= 0 || d > 400) return;   // Tabwechsel, Pause
      n++; zeit += d; arbeit += ms; if (d > T.abstand || ms > T.arbeit) lang++;
      A.max = Math.max(A.max, d);
      if (zeit < T.fenster * 1000 || n < 5) return;
      const m = arbeit / n, quote = lang / n;
      A.fps = Math.round(1000 * n / zeit); A.ms = m; A.lang = A.max; A.max = 0;
      halb = hertz < 13 && (halb ? m > T.voll : m > T.halb);
      if (wahl() === 'auto') {
        if (quote > 0.3) { gute = 0; if (++boese >= T.schlecht && stufe > 0) { boese = 0; warten = Math.min(480, warten * 2); anwenden(m > 30 ? stufe - 2 : stufe - 1); } }
        else { boese = 0; if (quote < 0.05 && m < T.leicht && ++gute >= warten && stufe < 3) { gute = 0; anwenden(stufe + 1); } }
      }
      n = zeit = lang = arbeit = 0;
      zeigen();
    }
  };
  /* Kleine Anzeige im Entwicklermodus, auch am Handy ablesbar. */
  function zeigen() {
    const an = SP.dev && SP.dev();
    if (!an) { if (anzeige) anzeige.style.display = 'none'; return; }
    if (!anzeige) { anzeige = document.createElement('div'); anzeige.id = 'leistung'; document.getElementById('stage').appendChild(anzeige); }
    const s = FX.stats(), c = document.getElementById('cv');
    anzeige.style.display = '';
    anzeige.textContent = A.fps + ' B/s · ' + A.ms.toFixed(1) + ' ms · längstes ' + Math.round(A.lang) + ' ms · ' + STUFEN[stufe].name + (halb ? ' (halber Takt)' : '') +
      ' · Teilchen ' + s.n + '/' + s.smoke + '/' + s.rings + ' · Schicht ' + gfx.leucht.letzte + (gfx.leucht.webgl() ? '' : ' ohne WebGL') + ' · ' + c.width + '×' + c.height;
  }
})();
