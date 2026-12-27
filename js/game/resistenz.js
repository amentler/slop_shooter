/* Resistenz der Bosse (Werte und Ausnahmen: js/data/resistenz.js): Der Boss hält den Stoff besser aus, mit dem die eingebauten Waffen zusammen den
   meisten Dauerschaden anrichten könnten. Wer gemischt rüstet, sodass kein Stoff klar vorn liegt, trifft auf keine Resistenz.
   Immer offen: Ansage beim Auftritt (zweite Zeile der Warnung), Zeichen an der Lebensleiste (js/ui/resistenz.js), Platten und Wort am Boss bei jedem
   abgeschwächten Treffer (js/gfx/resistenz.js), Hinweis in der Missionsvorschau.
   S.res = { stoff: Kennung oder '' (keine Resistenz), anteil: Anteil dieses Stoffs am möglichen Dauerschaden, je: { Stoff: Dauerschaden }, ab: abgehaltener Schaden }
     entsteht beim ersten Bedarf aus S.weapons und bleibt für den Flug. Am Boss: e.resT = Spielzeit des letzten abgeschwächten Treffers.
   Was ein Stoff im Feld zurücklässt (js/game/stoffe.js), trifft Bosse schon nur halb (SP.STOFF.boss) und bleibt hier frei: keine doppelte Strafe.
   Feste Resistenz (Feld stoffe am Boss, z. B. Kronos: Stoff → Änderung seines Schadens, über 0 = anfällig): Sie ersetzt die dynamische und gilt auf jeder Karte;
   eine Waffe aus mehreren Rohstoffen bekommt den Mittelwert. Alles Übrige (Feld, Splitter, Schild, Brand) gilt wie bei der dynamischen.
   Einziger Eingriff in den Schaden: sys.resistenz in damage (combat.js). Kein Zufall, nichts am Zustand, was die Wellen lesen: Zeitraffer bleiben wiederholbar. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, R = SP.RESISTENZ, Z = R.zeigen, VON = {}, MERK = new WeakMap();
  R.stoffe.forEach(function (s) { VON[s.id] = s; });
  const kennung = function (s) { return s.id; };

  /* Stoffe einer Waffe nach ihren Bausteinen tg: ihr Element, sonst ihr Kern */
  function stoffe(tg) {
    const hat = function (s) { return s.aus.some(function (b) { return tg && tg[b]; }); };
    const roh = R.stoffe.filter(function (s) { return s.roh && hat(s); });
    if (roh.length) return roh.map(kennung);
    return R.stoffe.filter(function (s) { return !s.roh && hat(s); }).slice(0, 1).map(kennung);
  }
  const derWaffe = function (w) { let s = MERK.get(w); if (!s) MERK.set(w, s = stoffe(w.tg)); return s; };
  /* Lage einer Bewaffnung (Liste wie S.weapons): möglicher Dauerschaden je Stoff, auch der ausgeschalteten Waffen. Der stärkste Brand zählt dazu.
     stoff = der resistente Stoff oder '', vorn = der stärkste, auch wenn er unter der Schwelle bleibt */
  function lage(ws) {
    const je = {}; let summe = 0, brand = 0, vorn = '';
    (ws || []).forEach(function (w) {
      if (!(w.dps > 0)) return;
      const s = derWaffe(w); s.forEach(function (k) { je[k] = (je[k] || 0) + w.dps / s.length; });
      summe += w.dps; brand = Math.max(brand, w.burn || 0);
    });
    if (brand > 0) { je[R.brand] = (je[R.brand] || 0) + brand; summe += brand; }
    R.stoffe.forEach(function (s) { if (je[s.id] > (vorn ? je[vorn] : 0)) vorn = s.id; });
    const anteil = vorn ? je[vorn] / summe : 0;
    return { stoff: anteil >= R.anteil ? vorn : '', vorn: vorn, anteil: anteil, je: je, summe: summe };
  }
  /* Feste Resistenz des Bosses dieser Karte oder undefined */
  const fest = function (L) { return L && L.boss && SP.BOSSES[L.boss] && SP.BOSSES[L.boss].stoffe; };
  const teil = function (F, plus) { return R.stoffe.filter(function (s) { return plus ? F[s.id] > 0 : F[s.id] < 0; }).map(kennung).sort(function (a, b) { return Math.abs(F[b]) - Math.abs(F[a]); }); };   // die stärkste zuerst
  const mit = function (F, k) { return VON[k].name + ' ' + (F[k] < 0 ? '−' : '+') + Math.round(100 * Math.abs(F[k])) + '%'; };
  /* Gilt die dynamische Regel auf dieser Karte, auf dieser Stufe, mit diesem Schiff? */
  function gilt(L, stufe, schiff) { return stufe >= R.abStufe && !!L && !!L.boss && !fest(L) && !R.ohne.some(function (k) { return L[k]; }) && !(schiff && schiff.leih); }
  function einrichten(S) {
    const l = !S.test && gilt(S.L, S.stufe, S.ship) ? lage(S.weapons) : { stoff: '', anteil: 0, je: {} };
    return S.res = { stoff: l.stoff, anteil: l.anteil, je: l.je, ab: 0 };
  }
  const stand = function (S) { return S.res || einrichten(S); };
  const prozent = function () { return '−' + Math.round(100 * R.minus) + '%'; };

  const X = SP.resistenz = {
    stoffe: stoffe, lage: lage, gilt: gilt, von: VON,
    /* Texte im Spiel: Ansage, Zeichen an der Lebensleiste, Missionsvorschau */
    ansage: function (id) { return 'RESISTS ' + VON[id].name + ' ' + prozent(); },
    zeichen: function (id) { return VON[id].name + ' ' + prozent(); },
    fest: fest,
    /* Texte zur festen Resistenz F: Ansage (erst die Resistenzen, dann die Schwächen), Zeichen an der Lebensleiste [[Text, Farbe], …], Zeilen der Missionsvorschau */
    festAnsage: function (F, plus) { const l = teil(F, plus); return l.length ? (plus ? 'WEAK TO ' : 'RESISTS ') + l.map(function (k) { return VON[k].name; }).join(' & ') : ''; },
    festZeichen: function (F) { return teil(F, false).concat(teil(F, true)).map(function (k) { return [mit(F, k), VON[k].farbe]; }); },
    festZeilen: function (F) { return [false, true].map(function (plus) { const l = teil(F, plus); return l.length ? [(plus ? '<i>BOSS </i>WEAK TO ' : '<i>BOSS </i>RESISTS ') + l.map(function (k) { return mit(F, k); }).join(' · '), VON[l[0]].farbe] : null; }).filter(Boolean); },
    /* Zeile der Missionsvorschau für einen Boss mit Schwäche, sonst '' */
    schwach: function (idx) { const L = SP.missionVon(idx), q = L && L.boss && SP.BOSSES[L.boss].schwach; return q ? '<i>BOSS </i>WEAK TO ' + SP.MODULES[q.waffe].name.toUpperCase() + ' +' + Math.round(100 * q.plus) + '%' : ''; },
    /* Vor dem Flug: Lage für Mission idx mit dem Schiff, wie es in der Werkstatt steht; null = dort gilt die Regel nicht */
    vorschau: function (idx) {
      const L = SP.missionVon(idx), id = SP.save.ship;
      return L && gilt(L, SP.stufe(idx), SP.SHIPS[id]) ? lage(SP.shipLoadout(SP.shipStats(id))) : null;
    }
  };

  /* Stand des laufenden Flugs (für Anzeige und Flugbericht) */
  sys.resStand = function () { return G.S ? stand(G.S) : null; };
  /* Gegenstück zur Resistenz, auf jeder Stufe: Eine Waffe mit dem Baustein aus def.schwach trifft diesen Boss härter; die Schadenszahl erscheint groß wie bei einem kritischen Treffer */
  function schwaeche(e, d) { const q = e.def.schwach, w = q && (sys.woher || sys.mVon); if (!w || !w.tg || !w.tg[q.waffe]) return d; e.accCrit = true; return d * (1 + q.plus); }
  /* Aus damage: Schaden d am Boss e; zurück kommt, was nach der Resistenz bleibt. Die Waffe steht in sys.woher (späte Explosionen: sys.mVon);
     Brand kommt ohne Urheber. Eine Fusion aus mehreren Rohstoffen ist nur mit ihrem Anteil betroffen. Bosse mit eigener Trefferregel bleiben frei,
     ebenso alles, was aus dem Feld kommt: Brandfleck, Draht und Prisma (feld) und die Splitter eines Eiskristalls (scherbe).
     Solange der Schild des Bosses steht, gilt dessen eigene Regel für die Stoffe (js/model/schild.js): Die Resistenz trifft nur, was auf das Leben geht. */
  let feld = 0;
  ['stoffTreffer', 'updateFelder'].forEach(function (k) { const alt = sys[k]; sys[k] = function () { feld++; try { return alt.apply(this, arguments); } finally { feld--; } }; });
  sys.resistenz = function (e, d) {
    d = schwaeche(e, d); const S = G.S, r = stand(S), F = e.def.stoffe;
    if ((!r.stoff && !F) || e.def.treffer || feld || (sys.wo && sys.wo.scherbe)) return d;
    const w = sys.woher || sys.mVon; let n = 0;
    if (e.sch > 0 && !(w && w.tg && SP.schildArt(w.tg).dring)) return d;
    if (F) {   // fest: Mittel über die Stoffe der Waffe
      const s = w && w.tg ? derWaffe(w) : !w && !sys.wo && e.burnT > 0 ? [R.brand] : null; if (!s || !s.length) return d;
      const k = s.reduce(function (n, x) { return n + (F[x] || 0); }, 0) / s.length;
      if (k > 0) { if (w) e.accCrit = true; return d * (1 + k); }   // große Zahl wie bei einem kritischen Treffer; Brand tickt ohne
      if (k < 0) { r.ab -= d * k; e.resT = S.t; e.resS = s.reduce(function (a, x) { return (F[x] || 0) < (F[a] || 0) ? x : a; }, s[0]); if (S.ber) sys.mResist(-d * k); }
      return d * (1 + k);
    }
    if (w && w.tg) { const s = derWaffe(w); if (s.indexOf(r.stoff) >= 0) n = s.length; }
    else if (!w && !sys.wo && e.burnT > 0 && r.stoff === R.brand) n = 1;
    if (!n) return d;
    const ab = d * R.minus / n;
    r.ab += ab; e.resT = S.t; if (S.ber) sys.mResist(ab);
    return d - ab;
  };

  /* Je Bild, gleich nach dem Auftritt des Bosses (bossCheck): Ansage einmal, danach Wort und Klang zu abgeschwächten Treffern, beides mit Abstand */
  const check = sys.bossCheck;
  sys.bossCheck = function () {
    check();
    const S = G.S, e = S.boss; if (!e) return;
    const r = stand(S), F = e.def.stoffe; if ((!r.stoff && !F) || e.def.treffer) return;
    if (F) {   // erst wogegen er fest ist, in der zweiten Hälfte der Ansage wogegen anfällig
      const b = S.banner;
      if (!e.resAn && b && b.warn) { e.resAn = b; b.zwei = X.festAnsage(F, false); b.zweiF = VON[teil(F, false)[0]].farbe; b.life = Z.ansage * 1.4; }
      if (b && b === e.resAn && b.life < Z.ansage * 0.7 && X.festAnsage(F, true)) { b.zwei = X.festAnsage(F, true); b.zweiF = VON[teil(F, true)[0]].farbe; }
    }
    const farbe = VON[F ? e.resS || R.brand : r.stoff].farbe;
    if (!F && !e.resAn) {
      e.resAn = true;
      if (S.banner && S.banner.warn) { S.banner.zwei = SP.resistenz.ansage(r.stoff); S.banner.zweiF = farbe; S.banner.life = Math.max(S.banner.life, Z.ansage); }
      else S.banner = { txt: SP.resistenz.ansage(r.stoff), life: Z.ansage };
    }
    if (e.resT === undefined || e.resT === e.resAlt) return;
    e.resAlt = e.resT;
    if (S.t >= (e.resW || 0)) { e.resW = S.t + Z.wort; FX.text(e.x, e.y - e.r - 20, 'RESIST', farbe, true); }
    if (S.t >= (e.resK || 0)) { e.resK = S.t + Z.klang; SP.audio.play('prallSchild'); }
  };
})();
