/* Selbsttest der Geldkurve (js/data/geldkurve.js, GELDKURVE.md): Die Missionen zahlen, was die Kurve vorsieht, und die Ausrüstungen der Szenarien
   passen zu ihrem Budget. Schlägt hier etwas fehl, haben sich Preise, Prämien, Münzen oder Wellen geändert. Dann:
     1. js/data/geldkurve.js: Soll noch gewollt?   2. creditMul, reward, first der gemeldeten Mission nachstellen
     3. node tools\balance\ausruestung.js -schreiben   4. Tabelle in GELDKURVE.md erneuern */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, K = SP.GELDKURVE, Q = SP.geldkurve, Z = SP.szenario, keep = SP.exportSave(), bis = Math.min(K.bis, SP.LEVELS.length), plaetze = []; for (let i = 0; i < bis; i++) plaetze.push(i);
    const pr = function (a, b) { return Math.round(100 * (a / b - 1)); }, nenne = function (l) { return l.length ? ': ' + l.join(', ') : ''; };

    const weg = plaetze.filter(function (i) { return Math.abs(Q.mission(i).erst / K.sieg[i] - 1) > K.spiel; }).map(function (i) { return SP.LEVELS[i].id + ' ' + pr(Q.mission(i).erst, K.sieg[i]) + ' %'; });
    ok('G jede Mission bis ' + bis + ' zahlt beim ersten Sieg ungefähr das Soll der Geldkurve' + nenne(weg), !weg.length);
    ok('G wiederholen lohnt sich: fast so viel wie beim ersten Mal', plaetze.every(function (i) { const m = Q.mission(i); return m.wieder >= K.wieder * m.erst && m.wieder < m.erst; }));
    ok('G verlieren bringt immer Geld, aber weniger als gewinnen', plaetze.every(function (i) { const m = Q.mission(i); return m.fehl > 0 && m.hand < m.erst; }) && SP.RUN.salvage.every(function (x) { return x > 0; }));
    const X = Q.vorrat(1), M3 = Q.vorrat(2).knapp;
    ok('G vor Mission 2: X, nach einem Scheitern oder einer Wiederholung rund 2 X, danach rund 3 X; mit rund 3 X geht es in Mission 3', SP.START_CREDITS === 0 && X.knapp === Q.mission(0).erst && Math.abs(X.passend / X.knapp - 2) < 0.4 && Math.abs(X.stark / X.knapp - 3) < 0.6 && M3 > 2.5 * X.knapp && M3 < 4 * X.knapp);
    ok('G das Geld wächst von Mission zu Mission, knapp unter passend unter stark', plaetze.every(function (i) { const v = Q.vorrat(i); return v.knapp < v.passend && v.passend < v.stark && (!i || v.knapp > Q.vorrat(i - 1).knapp); }));

    /* Ein gescheiterter Flug in Mission 1 und der erste Sieg, wirklich abgerechnet */
    SP.resetSave(); const n0 = SP.save.credits; SP.act.missionEnd({ idx: 0, win: false, credits: 1000, earned: 1000 }); const n1 = SP.save.credits;
    ok('G ohne Geld los, schon der gescheiterte erste Flug bringt Bergung', n0 === 0 && n1 === 1000 + 1000 * SP.RUN.salvage[0]); SP.importSave(keep);

    /* Szenarien: Budget und Ausrüstung */
    const S = SP.SZENARIEN.filter(function (s) { return s.m < bis && !s.fest; }), eigen = plaetze.filter(function (i) { return !SP.LEVELS[i].leih; });   // fest: von Hand; Missionen mit Leihflugzeug haben keine
    const geld = S.filter(function (s) { return !(s.budget >= 0) || Math.abs(s.budget - Q.vorrat(s.m)[s.art]) > 0.06 * Q.vorrat(s.m)[s.art]; }).map(function (s) { return s.id + ' ' + s.budget + ' statt ' + Q.vorrat(s.m)[s.art]; });
    ok('G das Budget jedes Szenarios ist das der Geldkurve' + nenne(geld), S.length === SP.SZENARIEN.filter(function (s) { return !s.fest; }).length && S.length === 3 * eigen.length - 1 && !geld.length);
    const preis = S.filter(function (s) { return Math.abs(Z.wert(s).summe / s.wert - 1) > 0.08; }).map(function (s) { return s.id + ' ' + pr(Z.wert(s).summe, s.wert) + ' %'; });
    ok('G die Ausrüstungen kosten noch, was sie beim Zusammenstellen gekostet haben' + nenne(preis), !preis.length);
    const frei = S.filter(function (s) {   // nur, was es bis dahin gibt: Händler oder Funde
      const lvl = Math.max(SP.DEALER.cap[Math.min(SP.DEALER.cap.length - 1, s.m)], SP.dropMaxLvl(Math.max(1, s.m)) + 1), d = SP.SHIPS[s.schiff], basis = function (id) { return SP.MODULES[id].from || [id]; };
      return (d.unlock || 0) > s.m || d.price > s.budget || s.waffen.concat(s.co || []).filter(Boolean).some(function (k) { const p = SP.parseKey(k); return p.lvl > lvl || basis(p.id).some(function (b) { return SP.MODULES[b].unlock > s.m; }); });
    }).map(function (s) { return s.id; });
    ok('G kein Szenario hat etwas, das es bis dahin noch nicht gibt oder das Budget übersteigt' + nenne(frei), !frei.length);
    ok('G je Mission ist keine Ausrüstung deutlich mehr wert als die nächstbessere', eigen.every(function (i) { const w = SP.SZENARIEN.filter(function (s) { return s.m === i; }).map(function (s) { return Z.wert(s).summe; }); return w[0] < 1.15 * w[1] && (SP.szenario.von('m' + (i + 1) + '-stark').fest || w[1] < 1.05 * w[2]); }));
  });
})();