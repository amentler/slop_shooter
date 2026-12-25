/* Veredelung (ENDLOS.md 10): endlose Aufwertung von Waffen und Geräten neben der Stufe. Zahlen: SP.ENDLOS.veredelung.
   Sie steht als eigenes Feld v im Schlüssel (SP.key, SP.gearKey), bleibt am Gegenstand und wirkt nur, solange ein Lauf des Endlosmodus
   betreten ist (SP.endlosAktiv): überall sonst – Kampagne, Prüfstand, Testgelände – rechnet das Spiel, als gäbe es sie nicht.
   Gekauft wird nur in einem betretenen Lauf bei offenem Händler. Geht der Gegenstand in etwas anderem auf oder wird er verkauft,
   kommt der volle Preis zurück (SP.vErstatten): je Exemplar genau einmal, dort, wo es aus dem Lager genommen wird.
   Hier: Preis, Wirkung und Name; lädt vor stats.js. Kasse, Erstattung und Kauf: js/model/veredeln.js. */
(function () {
  'use strict';
  const SP = window.SP, E = SP.ENDLOS.veredelung;

  /* ---------- Preis und Wirkung ---------- */
  /* Zusatz zum Namen: „Laser 7" + SP.vName(12) = „Laser 7 +12" */
  SP.vName = function (v) { return v > 0 ? ' +' + v : ''; };
  /* Stufe und Veredelung hinter dem Namen einer Waffe oder eines Geräts p; Stufe 1 fehlt, wenn sie nichts sagt (immer = nie weglassen) */
  SP.stufenName = function (p, immer) { return (immer || p.lvl > 1 || p.v ? ' ' + (p.stell < p.lvl ? p.stell + '/' : '') + p.lvl : '') + SP.vName(p.v); };
  /* Preis des Schritts v → v + 1 und Preis aller Schritte bis v */
  SP.vPreis = function (v) { return E.p0 * (v + 1); };
  SP.vWert = function (v) { return v > 0 ? E.p0 * v * (v + 1) / 2 : 0; };
  /* Umkehrung: So viele Schritte (auch gebrochen) sind für den Betrag x zu haben. Die Gegner wachsen damit (js/model/endlosplan.js). */
  SP.vFuer = function (x) { return x > 0 ? (Math.sqrt(1 + 8 * x / E.p0) - 1) / 2 : 0; };
  SP.vFaktor = function (v) { return 1 + E.je * v; };
  /* Kettenknall (SP.ENDLOS.sturm.knall): Stufe 0 bis 5, mit der die Abschüsse einer Waffe mit der Veredelung v platzen */
  SP.vKnall = function (v) { const l = SP.ENDLOS.sturm.knall.ab; let n = 0; while (n < l.length && v >= l[n]) n++; return n; };
  /* Wirkt eine Veredelung v gerade? */
  SP.vWirkt = function (v) { return v > 0 && !!SP.endlosAktiv && !!SP.endlosAktiv(); };
  /* Annäherung an einen Höchstwert: 0 bei v = 0, 0,5 bei halb, nie 1 */
  function nah(v) { return v / (v + E.grenze.halb); }
  /* Faktor auf den Zuwachs x eines Geräts p (SP.parseGear). Hülle, Schild und Aufladung wachsen als Ganzes (SP.vGanz), nicht hier. */
  SP.vMalX = function (p) {
    if (!SP.vWirkt(p.v)) return 1;
    const w = p.d.wert;
    return E.teil.indexOf(w) >= 0 ? SP.vFaktor(p.v) : SP.has(E.grenze.plus, w) ? 1 + E.grenze.plus[w] * nah(p.v) : 1;
  };
  /* Faktor auf den Endwert wert eines Schiffs; g = SP.gearSum(schiff) */
  SP.vGanz = function (g, wert) { return E.ganz.indexOf(wert) >= 0 && g.v[wert] ? SP.vFaktor(g.v[wert]) : 1; };
  /* Anteil der Hitze, den ein Waffenkühler der Stufe lvl mit der Veredelung v abführt */
  SP.vKuehl = function (lvl, v) { const c = SP.wcoolCut(lvl || 0); return lvl > 0 && SP.vWirkt(v) ? c + (E.grenze.kuehlMax - c) * nah(v) : c; };
  /* dasselbe für den Waffenplatz i des Schiffs, wie er bestückt ist */
  SP.kuehlAt = function (ship, i) { const p = SP.parseGear(SP.fitAt(ship, 'wcool', i)); return p ? SP.vKuehl(p.lvl, p.v) : 0; };
  /* Schadensfaktor der Kanzel für die Waffe k (Schlüssel). Sitz und Waffe zählen zusammen (1 + je × (a + b)): Der Faktor der Waffe steckt
     schon in ihr. Malgenommen wüchse der Schaden im Quadrat und die Kanzel hängte jede andere Fassung ab. st = SP.shipStats. */
  SP.coFaktor = function (st, k) {
    const cm = (st && st.coDmg) || 1, p = st && st.coV && SP.parseKey(k);
    return p ? cm * SP.vFaktor(p.v + st.coV) / SP.vFaktor(p.v) : cm;
  };
})();
