/* Selbsttest des Etappengenerators (?selftest=1; ENDLOS.md 8.2, Zeile END-2). Die Regeln aus ENDLOS.md 2.3–2.5 und 3.5 sind hier
   unabhängig vom Generator noch einmal ausgeschrieben. SP.endlosAbnahme(n, ab) rechnet n Startwerte × 40 Etappen × 2 Karten × beide
   Arten und liefert { plaene, verstoesse, ersatz, locker, ms, msMax }; der Selbsttest nimmt eine kleine Stichprobe. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  const ROLLE = { drone: 'masse', jaeger: 'masse', querlaeufer: 'flanke', spalter: 'flanke', kamikaze: 'flanke', hetzer: 'flanke', schuetze: 'fern', bollwerk: 'fern', spiegler: 'fern', zahnling: 'fern',
    minenleger: 'sperre', stachel: 'sperre', panzer: 'sperre', glutling: 'sperre', koppler: 'sperre', brutschiff: 'traeger', hueter: 'stuetze', elster: 'stuetze' };
  const BAU = { voll: [['auftakt', 2, 12, 0.7], ['thema', 12, 26, 0.9], ['pause', 26, 30, 0], ['druck', 30, 46, 1.2], ['schluss', 46, 54, 1.4]], boss: [['auftakt', 2, 12, 0.7], ['druck', 12, 25, 1.2]] };
  const ANTEIL = [0.8, 0.8, 1.1, 0.8, 1.5], DICHTE = [0.8, 1, 1, 1.1, 1];
  const SEITE = ['t', 'x', 'a', 'walls', 'guns', 'hub', 'schilde', 'spalten'];   // was der Generator an einer Geländekopie ändern darf
  const kern = function (d) { const o = {}; Object.keys(d).sort().forEach(function (k) { if (SEITE.indexOf(k) < 0) o[k] = d[k]; }); return JSON.stringify(o); };

  /* Alle Wellen der Missionen als Karten in der Reihenfolge des Generators, dazu der erste Auftritt jedes Typs (Mission ab 1). */
  let KARTEN = null, ERST = null, QUELLE = null;
  function lesen() {
    if (KARTEN) return;
    KARTEN = []; ERST = {}; QUELLE = [];
    SP.ENDLOS_REIHE.forEach(function (L, m) {
      const q = {};
      SP.stagesOf(L).forEach(function (s) {
        s.waves.forEach(function (w) { KARTEN.push({ m: m, typ: w[1], n: w[2], x: w[4], elite: w[5] === 'elite' }); if (!ERST[w[1]]) ERST[w[1]] = m + 1; });
        s.terrain.forEach(function (d) { q[kern(d)] = true; });
      });
      QUELLE.push(q);
    });
  }

  /* Prüft einen Plan gegen die Regeln; liefert die Liste der Verstöße (leer = gültig). vor = Wegeintrag der Vorgängeretappe, boss0 = letzter Boss. */
  function pruefe(L, lauf, nr, karte, vor, boss0) {
    lesen();
    let themaFrei = false;
    const f = [], e = L.endlos, c = lauf.c, platz = (nr - 1) % 5, bau = BAU[platz === 4 ? 'boss' : 'voll'], g = e.g, W = L.waves;
    const no = function (was) { f.push(was); };
    const mi = SP.ENDLOS_REIHE.findIndex(function (l) { return l.id === L.id; });
    /* Form wie SP.stageLevel */
    if (mi < 0 || mi >= c || mi !== e.mission) no('Thema außerhalb von C');
    if (L.name !== SP.ENDLOS_REIHE[mi].name || L.tint !== SP.ENDLOS_REIHE[mi].tint || !(L.hpMul > 0) || !(L.dmgMul > 0) || !(L.creditMul > 0) || !isFinite(L.creditMul) || !(L.reward >= 0) || L.guard !== null) no('Form');
    if (e.nr !== nr || e.karte !== karte || e.platz !== platz + 1 || e.art !== lauf.art || e.c !== c) no('Kopf');
    if (!Array.isArray(W) || !W.length || !W.every(function (w) { return w.length === 5 && w[0] >= 2 && SP.ENEMIES[w[1]] && w[2] >= 1 && w[2] === Math.floor(w[2]) && (w[2] === 1 || w[3] >= 0.1) && (typeof w[4] === 'number' ? w[4] >= 0 && w[4] <= 1 : 'rszv'.indexOf(w[4]) >= 0); })) { no('Wellenformat'); return f; }
    /* Gefahr */
    if (Math.abs(e.g0 - SP.endlosGefahr(lauf.art, c, nr)) > 1e-9 || Math.abs(g - e.g0 - (karte ? 0.35 : 0)) > 1e-9) no('Gefahr');
    /* Typen: Mission in C, frühestens bei G ≥ erster Auftritt − 1 */
    W.forEach(function (w) { if (!(ERST[w[1]] <= c) || g < ERST[w[1]] - 1) no('Typ ' + w[1] + ' zu früh'); });
    /* Abschluss */
    const letzte = Math.max.apply(null, W.map(function (w) { return w[0]; }));
    if (platz === 4) {
      const bm = SP.ENDLOS_REIHE.findIndex(function (l) { return l.boss === L.boss; });
      if (!L.boss || !SP.BOSSES[L.boss] || bm < 0 || bm >= c || e.g0 < bm + 1 - 2) no('Boss');
      /* Zur Wahl stehen die Bosse, die bei dieser Gefahr schon kommen dürfen. Die Themenregel geht vor: Derselbe Boss wie im Sektor davor ist
         nur erlaubt, wenn ohne ihn und ohne das Thema der Etappe davor keine zwei Bosse für die beiden Karten bleiben. */
      let wahl = SP.ENDLOS_REIHE.slice(0, c).filter(function (l, m) { return e.g0 >= m + 1 - 2; });
      if (vor && wahl.length >= 3) wahl = wahl.filter(function (l) { return l.id !== vor.th; }); else if (vor && vor.th === L.id) themaFrei = true;
      if (boss0 && L.boss === boss0 && wahl.filter(function (l) { return l.boss !== boss0; }).length >= 2) no('Boss wie im Sektor davor');
      if (letzte > 25) no('letzte Welle nach 25 s');
      if (L.terrain.length) no('Gelände vor dem Boss');
      if (!(e.bossHp > 0) || !(L.bossDmg > 0)) no('Bosswerte');
    } else {
      if (L.boss) no('Boss außerhalb von Platz 5');
      if (letzte < 40 || letzte > 56) no('letzte Welle bei ' + letzte + ' s');
    }
    const gruppe = W.filter(function (w) { return w[0] >= 54; });
    if ((platz === 2) !== (gruppe.length === 3)) no('Ersatzgruppe');
    /* Abschnitte: jede Welle gehört zu einer Karte; Anzahl 0,6- bis 1,5-fach; Budget; Rollen */
    const seen = {}, fern = []; let brut = 0, stuetze = 0, n = 0;
    if (e.abschnitte.length !== bau.length) no('Abschnitte');
    e.abschnitte.forEach(function (ab, ai) {
      const A = bau[ai], rollen = {}, sperre = {}; let flanke = 0, kosten = 0;
      const budget = Math.round((A[2] - A[1]) * Math.min(34, 12 + 4 * (g - 1)) * A[3] * DICHTE[platz]);
      if (ab.id !== A[0] || ab.budget !== budget || (!e.ersatz && ab.karten.length !== ab.wellen.length) || (A[3] > 0) !== (ab.wellen.length > 0)) no('Abschnitt ' + A[0]);
      ab.wellen.forEach(function (wi, i) {
        const w = W[wi], k = KARTEN[ab.karten[i]], ro = ROLLE[w[1]]; n++;
        if (e.ersatz) { if (!(w[0] >= A[1] && w[0] < A[2])) no('Zeit'); return; }
        if (!k || k.m >= c || k.elite || k.typ !== w[1] || k.x !== w[4] || w[2] < Math.max(1, Math.ceil(k.n * 0.6 - 1e-9)) || w[2] > Math.max(1, Math.floor(k.n * 1.5 + 1e-9))) { no('Karte passt nicht zur Welle'); return; }
        if (seen[ab.karten[i]]) no('Karte zweimal in der Etappe');
        seen[ab.karten[i]] = true;
        if (!e.locker && vor && vor.w[ai] && vor.w[ai].indexOf(ab.karten[i]) >= 0) no('Karte im selben Abschnitt der Vorgängeretappe');
        if (!(w[0] >= A[1] && w[0] < A[2])) no('Welle außerhalb ihres Abschnitts');
        if (!ro) no('Typ ohne Rolle');
        rollen[ro] = true; kosten += w[2] * SP.ENEMIES[w[1]].credits;
        if (ro === 'flanke') flanke++;
        if (ro === 'sperre') sperre[w[1]] = true;
        if (ro === 'fern') fern.push(w);
        if (ro === 'traeger') brut += w[2];
        if (ro === 'stuetze') { stuetze++; if (w[2] !== k.n) no('Stütze mit geänderter Anzahl'); }
      });
      if (e.ersatz) return;
      if (flanke > 2) no('mehr als zwei Flankenwellen');
      if (Object.keys(sperre).length > 1) no('zwei Sperrarten');
      if (Object.keys(rollen).length > (platz === 4 ? 2 : 3)) no('zu viele Angriffsarten');
      if (kosten !== ab.kosten || (kosten > budget * 1.15 + 1e-9 && ab.wellen.length > 1)) no('Budget ' + A[0] + ' ' + kosten + '/' + budget);
    });
    if (n + gruppe.length + e.zusatz !== W.length) no('Welle ohne Abschnitt');
    fern.forEach(function (a) { let s = 0; fern.forEach(function (b) { if (b[0] >= a[0] && b[0] - a[0] < 8) s += b[2]; }); if (s > 6) no('mehr als sechs Fernkämpfer'); });
    if (brut > 2) no('mehr als zwei Brutschiffe');
    if (stuetze > 1) no('mehr als eine Stütze');
    /* Gelände: Kopien, eine Art, im Gang nur Spalte 0,5 und kein Träger, nie zwei Gänge nacheinander */
    const arten = {};
    L.terrain.forEach(function (d) {
      if (!(d.t >= 0) || !SP.has(SP.TERRAIN.warn, d.kind) || !QUELLE[mi][kern(d)]) no('Gelände ist keine Kopie');
      if (d.kind !== 'takt') arten[d.kind] = true;
      if (d.kind === 'gang') {
        const bis = d.t + (SP.TERRAIN.lead + (d.walls.length + 1) * d.step + SP.gfx.view.H + 30) / d.speed;
        if (d.walls.some(function (w) { return w.length !== 2 || !(w[0] > 0) || !(w[1] > 0); }) || d.guns.some(function (q) { return q[1] !== 'l' && q[1] !== 'r'; })) no('Gangform');
        W.forEach(function (w) { if (w[0] >= d.t && w[0] < bis && (w[4] !== 0.5 || w[1] === 'brutschiff')) no('Welle im Gang: ' + w[1] + ' ' + w[4]); });
      }
    });
    const art = Object.keys(arten);
    if (art.length > 1 || (art[0] || null) !== e.gelaende) no('mehr als eine Geländeart');
    if (vor && vor.gel === 'gang' && e.gelaende === 'gang') no('zwei Gänge nacheinander');
    if (platz === 2 && (e.gelaende === 'gang' || e.gelaende === 'plattform')) no('Gang oder Plattform im Duell');
    /* Thema */
    if (vor && vor.th === L.id && !themaFrei) no('Thema wie in der Etappe davor');
    /* Einnahmen (5.1) */
    const wG = lauf.art === 'schiff' && c < 10 ? Math.min(e.g0, c + 1) : e.g0, soll = (lauf.art === 'schiff' ? 0.3 : 0.6) * 20000 * Math.pow(1.65, Math.min(10, wG) - 1) * (1 + 0.25 * Math.max(0, wG - 10)) * ANTEIL[platz] * (karte ? 1.3 : 1);
    const summe = W.reduce(function (a, w) { return a + w[2] * SP.ENEMY_MORE * SP.ENEMIES[w[1]].credits; }, 0), muenz = soll * (platz === 4 ? 0.45 : 0.6);
    if (Math.abs(e.einnahme.gesamt - soll) > 3 || Math.abs(L.creditMul * summe * 0.9 / (muenz - e.einnahme.schwarm) - 1) > 0.01 || (e.einnahme.schwarm > 0) !== (nr > 5 || lauf.art === 'schiff' && c >= SP.STUFE_MAX) || Math.abs(L.reward - soll * 0.25) > 3 || !(e.einnahme.zulage >= 0)) no('Einnahme');
    return f;
  }

  SP.endlosAbnahme = function (anzahl, ab) {
    const out = { plaene: 0, verstoesse: [], ersatz: 0, locker: 0, ms: 0, msMax: 0, gleich: true }, n = SP.STUFE_MAX - 2;
    for (let s = 0; s < anzahl; s++) ['schiff', 'neu'].forEach(function (art, ai) {
      const seed = ((ab || 0) + s) * 2654435761 % 2147483648, lauf = { art: art, seed: seed, c: 3 + (s + ai * 3) % n, nr: 1, weg: [] };
      let boss0 = null;
      for (let nr = 1; nr <= 40; nr++) {
        const vor = lauf.weg.length ? lauf.weg[lauf.weg.length - 1] : null, P = [];
        for (let k = 0; k < 2; k++) {
          const t0 = performance.now(), L = SP.endlosPlan(lauf, nr, k), ms = performance.now() - t0;
          out.plaene++; out.ms += ms; out.msMax = Math.max(out.msMax, ms); if (L.endlos.ersatz) out.ersatz++; if (L.endlos.locker) out.locker++;
          pruefe(L, lauf, nr, k, vor, boss0).forEach(function (w) { if (out.verstoesse.length < 12) out.verstoesse.push(art + ' ' + seed + ' C' + lauf.c + ' Etappe ' + nr + (k ? 'B' : 'A') + ': ' + w); else out.verstoesse.n = (out.verstoesse.n || 12) + 1; });
          P.push(L);
        }
        if (P[0].id === P[1].id) out.verstoesse.push(art + ' ' + seed + ' Etappe ' + nr + ': Karte A und B mit demselben Thema');
        if (nr % 7 === 3 && JSON.stringify(SP.endlosPlan(JSON.parse(JSON.stringify(lauf)), nr, 1)) !== JSON.stringify(P[1])) out.gleich = false;
        const wahl = P[(seed + nr * 5 + (nr >> 2)) % 3 === 0 ? 1 : 0];   // etwa jede dritte Etappe fliegt den Umweg
        if (wahl.boss) boss0 = wahl.boss;
        lauf.weg = lauf.weg.concat([SP.endlosWeg(wahl)]).slice(-SP.ENDLOS.wegMax); lauf.nr = nr + 1;
      }
    });
    return out;
  };

  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, E = SP.ENDLOS, plan = SP.endlosPlan, gef = SP.endlosGefahr, js = JSON.stringify;
    const lauf = function (art, seed, c, weg) { return { art: art, seed: seed, c: c, nr: 1, weg: weg || [] }; };

    /* SP.withRng */
    const alt = SP.rng, a = SP.withRng(5, function () { return [SP.rng(), SP.rng(), SP.util.rand(0, 1)]; }), b = SP.withRng(5, function () { return [SP.rng(), SP.rng(), SP.rng()]; }), c6 = SP.withRng(6, function () { return SP.rng(); });
    let wurf = false; try { SP.withRng(1, function () { throw new Error('x'); }); } catch (x) { wurf = SP.rng === alt; }
    const innen = SP.withRng(5, function () { const x = SP.rng(); SP.withRng(9, function () { SP.rng(); }); return [x, SP.rng()]; });
    ok('EP withRng: gleicher Startwert, gleiche Folge; SP.rng danach das alte, auch nach einem Fehler und geschachtelt', js(a) === js(b) && a[0] !== c6 && a[0] >= 0 && a[0] < 1 && a[0] !== a[1] && SP.rng === alt && wurf && innen[0] === a[0] && innen[1] === a[1]);

    /* Gefahr (3.1) */
    const reihe = [1, 5, 8, 10, 15, 20, 25].map(function (n) { return gef('neu', 10, n); }).join();
    ok('EP Gefahr von null wie die Tabelle in ENDLOS.md 3.1 (' + reihe + ')', reihe === '1,2.4,3.45,4.15,6.3,8.55,11.4');
    ok('EP Gefahr mit Schiff: beginnt bei C − 0,5, steigt um 0,25, ab Etappe 9 um 0,35, ab 17 um 0,5; C unter 3 zählt als 3', gef('schiff', 6, 1) === 5.5 && gef('schiff', 6, 9) === 7.5 && gef('schiff', 6, 17) === 10.3 && gef('schiff', 6, 19) === 11.3 && gef('schiff', 0, 1) === 2.5 && gef('schiff', 99, 1) === SP.STUFE_MAX - 0.5);

    /* Vorrat */
    const V = SP.endlosVorrat(), ohne = Object.keys(V.nachTyp).filter(function (typ) { return !V.rolle[typ]; });
    ok('EP jeder Gegnertyp aus den Wellen der Missionen hat eine Rolle' + (ohne.length ? ' (fehlt: ' + ohne.join() + ')' : ''), !ohne.length && V.karten.length > 300);
    ok('EP jede Mission hat eine Themenzeile, jede Geländeart darin kommt in ihr vor, Leitgegner sind Gegner der Mission', SP.ENDLOS_REIHE.every(function (L, m) {
      const T = E.themen[L.id];
      return T && T.leit.every(function (typ) { return V.nachTyp[typ] && V.nachTyp[typ].some(function (k) { return k.m === m; }); }) && T.gelaende.every(function (g) { return V.gel[m].some(function (v) { return v.art === g; }); });
    }));

    /* Form und Wiederholbarkeit */
    const L1 = lauf('schiff', 12345, 6), p = plan(L1, 4, 0), q = plan(L1, 4, 1), muster = SP.stageLevel(SP.ENDLOS_REIHE[1], 0);
    ok('EP der Plan hat die Form von SP.stageLevel: er trägt die Felder, die die Engine an einer Kampagnen-Etappe liest', ['id', 'name', 'tint', 'hpMul', 'dmgMul', 'creditMul', 'reward', 'first', 'waves', 'terrain', 'guard', 'stageName', 'welt'].every(function (k) { return SP.has(p, k) && SP.has(muster, k); }) && p.endlos.v === 1);
    let n = 0; const zaehl = function () { n++; return 0.5; }; SP.rng = zaehl;
    const p2 = plan(L1, 4, 0), gleich = SP.rng === zaehl && n === 0; SP.rng = alt;
    ok('EP gleicher Startwert = gleicher Plan; der Generator verbraucht keinen Zufall der Simulation und lässt SP.rng, wie es war', js(p) === js(p2) && gleich && SP.rng === alt && js(plan(JSON.parse(js(L1)), 4, 0)) === js(p));
    ok('EP anderer Startwert, andere Etappe oder andere Karte ergeben einen anderen Plan; Karte B: Gefahr + 0,35, Credits × 1,3, anderes Thema', js(plan(lauf('schiff', 12346, 6), 4, 0).waves) !== js(p.waves) && js(plan(L1, 9, 0).waves) !== js(p.waves) && q.id !== p.id && Math.abs(q.endlos.g - p.endlos.g - 0.35) < 1e-9 && Math.abs(q.endlos.einnahme.gesamt / p.endlos.einnahme.gesamt - 1.3) < 0.01);
    const sys = SP.game.sys, q1 = SP.withRng(p.endlos.seed, function () { return sys.buildQueue(p); }), q2 = SP.withRng(p.endlos.seed, function () { return sys.buildQueue(p); });
    ok('EP die Engine baut aus dem Plan ihre Wellenliste; mit withRng sind auch die Zufallsspalten wiederholbar', q1.length > 20 && js(q1) === js(q2) && q1.every(function (o) { return SP.ENEMIES[o.type] && o.x >= 0 && o.x <= SP.gfx.view.W && o.t >= 2; }));

    /* Steigerung (3.2) */
    const hoch = plan(lauf('neu', 7, 10), 40, 0), tief = plan(lauf('neu', 7, 10), 1, 0), ganz = plan(lauf('schiff', 7, 4), 3, 0);
    const ref = SP.endlosReferenz('schiff', 4, 3), rh = SP.endlosReferenz('neu', 10, 40), r3 = function (v) { return Math.round(v * 1000) / 1000; };
    ok('EP Steigerung: Leben und Schaden wachsen mit der Gefahr, auf ganzen Werten stehen die Tabellenzeilen mal Faktor der Referenz, über G 10 geht es gleichmäßig weiter; Tempo-Hebel enden an ihren Obergrenzen', tief.hpMul === 1 && tief.dmgMul === E.steig.schaden[0] && ganz.endlos.g === 4 && ganz.hpMul === r3(E.steig.leben[3] * ref.waffen.f) && ganz.dmgMul === r3(E.steig.schaden[3] * ref.geraete.f) &&
      hoch.hpMul === r3((14 + E.steig.lebenMehr * (hoch.endlos.g - 10)) * rh.waffen.f) && hoch.dmgMul === r3((18 + E.steig.schadenMehr * (hoch.endlos.g - 10)) * rh.geraete.f) && hoch.endlos.tempo === r3(1.2 * (hoch.endlos.regeln.indexOf('rueckenwind') >= 0 ? 1.15 : 1)) && hoch.endlos.schuss === 1.6 && hoch.endlos.takt === 1.3 && tief.endlos.tempo === 1 && plan(lauf('neu', 7, 10), 5, 0).endlos.bossHp < plan(lauf('neu', 7, 10), 10, 0).endlos.bossHp);
    ok('EP Vorgriff: mit Schiff enden Einnahme und Drop-Zeile bei Mission C + 1', (function () { const x = plan(lauf('schiff', 3, 3), 31, 0), y = plan(lauf('schiff', 3, 3), 36, 0); return x.endlos.g > 6 && x.endlos.dropZeile === 4 && Math.abs(y.endlos.einnahme.gesamt / x.endlos.einnahme.gesamt - 1) < 0.01; })());
    /* Zulage (5.5): Drei gescheiterte Versuche bezahlen immer eine spürbare Veredelung. Gerechnet mit 70 % der Münzen je Versuch und dem, was in vier
       Waffen steckt, wenn der Spieler gerade noch 80 % der Kampfkraft der Gegner hat. */
    { const schwach = [], S = E.steig, V = E.veredelung;
      [['schiff', 3], ['schiff', 6], ['schiff', 8], ['schiff', 10], ['neu', 10]].forEach(function (a) { [11, 21, 31, 51, 101].forEach(function (nr) {
        const L = plan(lauf(a[0], 7, a[1]), nr, 0), n = L.endlos.einnahme, k = Math.min(L.endlos.g, 10, a[0] === 'schiff' && a[1] < 10 ? a[1] + 1 : 10), i = Math.floor(k) - 1, basis = S.leben[i] * Math.pow(S.leben[Math.min(9, i + 1)] / S.leben[i], k - 1 - i);
        const drin = SP.vWert(Math.max(0, (0.8 * L.hpMul / basis - 1) / V.je)), geld = 3 * 0.7 * (n.muenzen + n.zulage * E.zulage.niederlage) / 2, plus = SP.vFaktor(SP.vFuer(drin + geld / 4)) / SP.vFaktor(SP.vFuer(drin)) - 1;   // die andere Hälfte geht in Geräte
        const ganz = (1 + plus) * (1 + SP.endlosHilfe({ hier: 3 })) - 1;   // dazu die Verstärkung nach drei Niederlagen
        if (!(plus >= 0.03 && ganz >= 0.18)) schwach.push(a.join(' ') + ' Etappe ' + nr + ': ' + (100 * plus).toFixed(1) + ' %, zusammen ' + (100 * ganz).toFixed(1) + ' %');
      }); });
      ok('EP Zulage: Drei Niederlagen bezahlen auch bei Etappe 10, 20, 30, 50 und 100 mindestens 3 % mehr Schaden und ebenso viel Haltbarkeit, mit der Verstärkung zusammen mindestens 18 %' + (schwach.length ? ' – ' + schwach.join('; ') : ''), !schwach.length);
      ok('EP Zulage: am Anfang keine, sie ändert weder Credits noch Gegner', [3, 10].every(function (c) { return SP.endlosZulage('schiff', c, 3) === 0 && SP.endlosZulage('neu', c, 5) === 0; }) && SP.endlosZulage('schiff', 3, 20) > 0 && E.zulage.niederlage < 1); }

    /* Entlastung der Etappe 3 */
    const X = E.entlasten, voll = X.etappen, zahl = function (P) { return P.waves.reduce(function (n, w) { return n + w[2]; }, 0); };
    let mit = 0, ganzeZahl = 0, nurDort = true, sonstGleich = true, dieselben = true;
    try {
      for (let i = 1; i <= 40; i++) {
        const l = lauf(i % 2 ? 'schiff' : 'neu', i * 7919, 3 + i % 8); X.etappen = voll; const u = plan(l, 3, 0), v = [2, 4, 8].map(function (n) { return js(plan(l, n, 0)); });
        X.etappen = {}; const o = plan(l, 3, 0); mit += zahl(u); ganzeZahl += zahl(o);
        o.waves.forEach(function (w, j) { const x = u.waves[j]; if (x[0] !== w[0] || x[1] !== w[1] || x[2] > w[2]) dieselben = false; if (x[2] !== w[2] && (w[0] < 30 || w[0] >= 54)) nurDort = false; });
        if (js(u.druck) !== js(o.druck) || js(u.terrain) !== js(o.terrain) || u.endlos.einnahme.gesamt !== o.endlos.einnahme.gesamt || js(SP.endlosWeg(u)) !== js(SP.endlosWeg(o))) dieselben = false;
        if (js([2, 4, 8].map(function (n) { return js(plan(l, n, 0)); })) !== js(v)) sonstGleich = false;
      }
    } finally { X.etappen = voll; }
    const we = 100 * (1 - mit / ganzeZahl);
    ok('EP Etappe 3 hat 3 bis 4 % weniger Gegner (' + we.toFixed(1) + ' %), nur zwischen 30 und 54 s; Wellen, Randdruck, Gelände, Einnahme und Verlauf bleiben, ebenso die Etappen 2, 4 und 8', we >= 3 && we <= 4 && nurDort && dieselben && sonstGleich);

    /* Wegeintrag und Ersatzetappe */
    const w = SP.endlosWeg(p), vorher = js(p);
    ok('EP Wegeintrag: reine Funktion; Nummer, Karte, Thema, Boss, Geländeart und die Wellenkarten je Abschnitt', js(p) === vorher && w.nr === 4 && w.karte === 0 && w.th === p.id && w.boss === null && w.gel === p.endlos.gelaende && w.w.length === 5 && w.w[2].length === 0 && w.w[0].length > 0 && js(JSON.parse(js(w))) === js(w) && SP.endlosWeg(plan(L1, 5, 0)).boss === plan(L1, 5, 0).boss);
    ok('EP ein beschädigter Verlauf (kein Feld, fremde Einträge) ergibt trotzdem einen Plan', [undefined, null, 'x', [null, 7, { nr: 'a' }, { nr: 3 }, { nr: 3, w: 'x', th: 5 }]].every(function (weg) { const x = plan({ art: 'neu', seed: 1, c: 5, weg: weg }, 4, 0); return x.waves.length > 5 && !x.endlos.ersatz; }) && plan(null).waves.length > 5);
    const not = [plan(L1, 4, 0, { ersatz: true }), plan(L1, 5, 1, { ersatz: true })], nf = [SP.endlosAbnahme.pruefe(not[0], L1, 4, 0, null, null), SP.endlosAbnahme.pruefe(not[1], L1, 5, 1, null, null)];
    ok('EP Ersatzetappe: fester, gültiger Plan mit den Werten der Gefahr, in Platz 5 mit Goliath' + (nf[0].concat(nf[1]).length ? ' (' + nf[0].concat(nf[1]).join(', ') + ')' : ''), not[0].endlos.ersatz && not[0].id === 'truemmer' && not[0].hpMul === p.hpMul && not[1].boss === 'goliath' && !nf[0].length && !nf[1].length);

    /* Abnahme (8.2): Stichprobe; der volle Lauf mit 500 Startwerten steht im Bericht der Aufgabe */
    const A = SP.endlosAbnahme(10, 1);
    ok('EP Abnahme: ' + A.plaene + ' Pläne (10 Startwerte × 40 Etappen × 2 Karten × 2 Arten) ohne Regelverstoß' + (A.verstoesse.length ? ' – ' + A.verstoesse.join(' | ') : ''), A.plaene === 1600 && !A.verstoesse.length);
    ok('EP Abnahme: nach Neuladen derselbe Plan, keine Ersatzetappe, keine gelockerte Regel (' + A.ersatz + ', ' + A.locker + ')', A.gleich && A.ersatz === 0 && A.locker === 0);
    ok('EP Abnahme: ein Plan entsteht im Mittel weit unter 20 ms (' + (A.ms / A.plaene).toFixed(2) + ' ms)', A.ms / A.plaene < 20);
  });
  SP.endlosAbnahme.pruefe = pruefe;
})();
