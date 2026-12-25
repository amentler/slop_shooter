/* Messung der Kampagne mit der Ausrüstung der Szenarien. Läuft als Modus der Messseite; ?m=geld rechnet nur die Einnahmen aller Missionen aus:
     szenarien.ps1 -query "?m=k2&flug=zitadelle:m4-knapp,zitadelle:m4-passend"
   flug = Kennung der Mission : Szenario, dessen Ausrüstung gilt (m4-… = Stufe 4 usw.). Dazu &seeds=1,2,3 · &max=6 · &pilot=4 wie in szenarien.js.
   Versuche = Flüge bis zum Sieg, mit der Verstärkung nach Niederlagen wie im Spiel. Etappen = Niederlagen je Etappe. ez-morgenstern fliegt immer die Leihmaschine (Szenario beliebig).
   Echo: Der Pilot fliegt wie sonst und hält in der offenen Zeit auf seinen Knoten zu. */
(function () {
  'use strict';
  window.BALMODI.k2 = function (T) {
    const SP = T.SP, Z = window.SZTEILE, f0 = Z.f0, f1 = Z.f1, z = [['Mission', 'Ausrüstung', 'Kraft', 'Versuche', 'je Reihe', 'verloren je Etappe', 'Einbruch %', 'Treffer/min', 'Boss s', 'Wächter s', 'Sieg s', 'Münzen Tsd', 'heiß %']];
    Z.oeffnen(SP); const X = Z.mitlesen(T.win, SP);
    const wer = {}, hurt = SP.game.sys.hurt;   // Schaden je Quelle und Etappe
    SP.game.sys.hurt = function (d, o) { const S = SP.game.S, p = S.p, a = p.hull + p.shield; hurt.apply(this, arguments); const x = a - p.hull - p.shield, k = S.stage + (S.boss ? 'B' : S.guard ? 'W' : '') + ' ' + (o && o.wer || S.wer || '?'); if (x > 0) wer[k] = (wer[k] || 0) + x; };
    const fall = SP.EINSAETZE.filter(function (e) { return e.id === 'ez-morgenstern'; })[0]; fall.karte = Object.assign({}, SP.MISSION['ez-morgenstern'], { leih: undefined, stages: undefined });
    T.list('flug', 'zitadelle:m4-passend').forEach(function (q) {
      const p = q.split(':'), echo = p[0] === 'echo', s = p[0] === 'ez-morgenstern' ? Object.assign({}, fall, { m: SP.missionIdx(p[0]) }) : Object.assign({}, SP.szenario.von(p[1]), { m: SP.missionIdx(p[0]) });
      if (echo) lenkung(SP);
      Object.keys(wer).forEach(function (k) { delete wer[k]; });
      const R = Z.messen(T, s, X); SP.szenario.laden(s); const w = Z.werte(SP), sieg = R.etappen.map(function (E) { return E.t / Math.max(1, E.n); }).reduce(function (a, b) { return a + b; }, 0);
      { const l = Object.keys(wer).sort(function (a, b) { return wer[b] - wer[a]; }), g = l.reduce(function (a, k) { return a + wer[k]; }, 0); T.log(q + ': ' + l.slice(0, 9).map(function (k) { return k + ' ' + f0(100 * wer[k] / g); }).join(' · ')); }
      z.push([p[0], p[1], f0(Math.sqrt(w.dps * w.hp)), (R.offen ? '>' : '') + f1(Z.mittel(R.versuche)), R.versuche.join(' '), R.etappen.map(function (E) { return E.tot + '/' + E.n; }).join(' '), f0(Z.mittel(R.verlust)), f1(60 * R.hits / R.t), f0(Z.mittel(R.boss)), f0(Z.mittel(R.waechter)), f0(sieg), f1(Z.mittel(R.geld) / 1000), f0(100 * R.hot / R.t)]);
    });
    T.log(''); Z.tabelle(T, z); return 'k2';
  };
  /* ?m=geld: Einnahmen je Mission nach der Geldkurve (js/model/geldkurve.js), nur gerechnet, in Tsd */
  window.BALMODI.geld = function (T) {
    const SP = T.SP, Q = SP.geldkurve, K = SP.GELDKURVE, t = function (n) { return (Math.round(n / 100) / 10).toFixed(1).replace('.', ','); }, z = [['Mission', 'Soll', 'gerechnet', '%', 'Wiederholung', '%', 'nach Scheitern', 'Wellen je Etappe', 'Wächter', 'Boss', 'Prämie', 'Erstbonus', 'creditMul', 'knapp', 'passend', 'stark']];
    SP.LEVELS.forEach(function (L, i) { const m = Q.mission(i), v = Q.vorrat(i), E = Q.etappen(L); z.push([L.id, t(K.sieg[i]), t(m.erst), Math.round(100 * m.erst / K.sieg[i]), t(m.wieder), Math.round(100 * m.wieder / m.erst), t(m.hand), E.map(function (e) { return t(e.gegner); }).join(' '), E.map(function (e) { return t(e.wache); }).join(' '), t(L.bossGeld || (L.boss ? SP.BOSSES[L.boss].credits : 0)), t(L.reward), t(L.first || 0), L.creditMul, t(v.knapp), t(v.passend), t(v.stark)]); });
    window.SZTEILE.tabelle(T, z); return 'geld';
  };
  /* Echo: Ist der Knoten offen, zählt für den Piloten nur sein Kreis */
  function lenkung(SP) {
    const sys = SP.game.sys, V = SP.gfx.view, kosten = sys.umfeldCost, ziel = sys.umfeldZiel; if (sys.k2lenkt) return; sys.k2lenkt = true;
    const ort = function () { const b = SP.game.S && SP.game.S.echo; if (!b || b.modus !== 'flug' || b.t < sys.echoAuf(b) - 1.5 || b.t > b.E.auf[1]) return null; const k = b.voll.findIndex(function (v) { return v < 0; }); return sys.echoKnoten(b, Math.max(0, k)); };
    sys.umfeldCost = function (x, y, wach) { const o = ort(); let c = kosten(x, y, wach); if (o) { const d = Math.sqrt((x - o[0]) * (x - o[0]) + (y - o[1]) * (y - o[1])); if (d > 30) c += (d - 30) * 1.1; } return c; };
    sys.umfeldZiel = function (b, p, probe) { ziel(b, p, probe); if (b.kind === 'brut') { const o = ort(); if (o) probe(o[0], o[1]); } };
  }
})();
