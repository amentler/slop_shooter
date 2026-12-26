/* Selbsttest der Achievements (?selftest=1): Daten, jede Bedingung auf beiden Seiten ihrer Grenze, einmalige Auszahlung, Rückgutschrift, alte und fremde
   Stände, Kopie gegen ältere Fassungen, Medaillen, echter Flug, wo nichts zählt, Einblendung, Seite, Lackierungen. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function achievements(t) {
    const ok = t.ok, tap = t.tap, E = SP.erfolge, L = SP.ERFOLGE, G = SP.game, UI = SP.ui, LV = SP.LEVELS, P = SP.pruefstand, keep = SP.exportSave(), ro = SP.saveReadonly, rng = SP.rng, q = function (x) { return document.querySelector(x); }, all = function (x) { return document.querySelectorAll(x).length; };
    const KEY = SP.META.saveKey, kept = localStorage.getItem(KEY), nach = E.nach, da = function (id) { return E.hat(id); };
    const neu = function () { SP.saveReadonly = true; E.zwang = true; SP.resetSave(); UI.erfolgTakt(true); return SP.save; };
    let meldungen = []; SP.on('erfolg', function (d) { meldungen.push(d); });

    /* ---------- Daten ---------- */
    const ids = L.map(function (a) { return a.id; }), arten = L.filter(function (a) { return (a.stand ? 1 : 0) + (a.flug ? 1 : 0) + (a.live ? 1 : 0) !== 1 || (a.flug ? !a.wo.length : a.ziel !== 'alle' && !(a.ziel >= 1)); });
    ok('A Kennungen eindeutig und wohlgeformt, Namen eindeutig (' + L.length + ')', new Set(ids).size === L.length && new Set(L.map(function (a) { return a.n; })).size === L.length && ids.every(function (id) { return /^[a-z][a-z0-9_]*$/.test(id); }));
    ok('A jedes hat Gruppe, Zeichen, Text und genau eine Bedingung', !arten.length && L.every(function (a) { return SP.ERFOLG_GRUPPEN.some(function (g) { return g.id === a.g; }) && SP.gfx.abzeichenDa(a.z) && a.n && a.d; }));
    ok('A kein Geld als Belohnung, nur der eine Credit im Scherz', L.filter(function (a) { return 'cr' in a; }).map(function (a) { return a.id + a.cr; }).join() === 's_hoard1');
    ok('A Titel: jeder genau einmal als Belohnung', Object.keys(SP.TITEL).every(function (x) { return L.filter(function (a) { return a.titel === x; }).length === 1; }) && L.every(function (a) { return !a.titel || SP.TITEL[a.titel] && !a.lack; }));
    const farbton = function (h) { const c = [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16) / 255; }), a = Math.max.apply(null, c), b = Math.min.apply(null, c), d = a - b; return [d < 0.001 ? 0 : (60 * (a === c[0] ? (c[1] - c[2]) / d : a === c[1] ? 2 + (c[2] - c[0]) / d : 4 + (c[0] - c[1]) / d) + 360) % 360, a ? d / a : 0]; };
    ok('A Lackierungen: jede genau einmal als Belohnung, kein Rot und kein Magenta', Object.keys(SP.LACKE).every(function (l) { return L.filter(function (a) { return a.lack === l; }).length === 1 && [SP.LACKE[l].c, SP.LACKE[l].g].every(function (c) { const f = farbton(c); return f[1] < 0.15 || (f[0] > 35 && f[0] < 275); }); }) && L.every(function (a) { return !a.lack || SP.LACKE[a.lack]; }));
    const spaeter = L.filter(function (a) { return !E.gilt(a); });
    ok('A Konzepte gibt es erst mit ihrer Mission in der Kampagne', spaeter.every(function (a) { return a.g === 'concepts'; }) && L.filter(function (a) { return a.g === 'concepts'; }).every(function (a) { return E.gilt(a) === SP.missionen().some(function (l) { return l.id === a.m; }); }));

    /* ---------- Stand: jede Bedingung knapp darunter und genau erreicht ---------- */
    const zutat = SP.weaponIds().filter(function (id) { return id.indexOf('_') > 0 && SP.START_GEAR.indexOf(id + ':1') < 0; }), basis = Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from && SP.MODULES[id].price > 0; }), schiffe = Object.keys(SP.SHIPS);
    const setze = {
      etappe: function (s, n) { if (n) s.run.at[LV[0].id] = { st: 1, pz: 1, fails: 0, hier: 0 }; }, mission: function (s, n, a) { if (n) s.completed[a.m] = true; },
      gold: function (s, n) { LV.slice(0, n).forEach(function (l) { s.erfolge.med[l.id] = 3; }); if (LV[n]) s.erfolge.med[LV[n].id] = 2; },
      waffen: function (s, n) { zutat.slice(0, n).forEach(function (id) { s.had[id] = 1; }); }, basis: function (s, n) { s.had = {}; basis.slice(0, n).forEach(function (id) { s.had[id] = 1; }); },
      teile: function (s, n) { zutat.filter(function (id) { return SP.MODULES[id].from.length === n; }).slice(0, 1).forEach(function (id) { s.had[id] = 1; }); },
      stufe: function (s, n) { if (n > 1) SP.invAdd(SP.START_WEAPON, n, 1); }, beute: function (s, n) { Object.keys(SP.SIGNATUR).forEach(function (b, i) { s.bossw[b] = i < n ? 2 : 1; }); },
      schiffe: function (s, n) { schiffe.slice(0, n).forEach(function (id) { if (!s.ships[id]) SP.newShip(id); }); }, siegschiffe: function (s, n) { schiffe.slice(0, n).forEach(function (id) { s.erfolge.flotte[id] = 1; }); },
      staffel: function (s, n) { s.wing = n; }, endlosSchiff: function (s, n) { s.endlos.best.schiff.et = n; }, endlosNeu: function (s, n) { s.endlos.best.neu.et = n; }, endlosWeit: function (s, n) { s.endlos.best.neu.et = n; }, endlosRein: function (s, n) { s.endlos.best.schiff.rein = n; }, endlosTrotz: function (s, n) { s.endlos.best.neu.trotz = n; }, credits: function (s, n) { s.credits = n; }
    };
    const falsch = [], S0 = L.filter(function (a) { return a.stand && E.gilt(a); });
    S0.forEach(function (a) {
      let s = neu(); const ziel = E.fortschritt(a)[1];
      setze[a.stand](s, ziel - 1, a); E.pruefen(); const vor = da(a.id), f = E.fortschritt(a);
      s = neu(); setze[a.stand](s, ziel, a); const c0 = s.credits, r = E.pruefen(), sum = r.reduce(function (n, x) { return n + (x.cr || 0); }, 0), c1 = s.credits; E.pruefen(); E.pruefen();
      if (vor || f[0] >= f[1] || !da(a.id) || c1 !== c0 + sum || s.credits !== c1 && a.stand !== 'credits') falsch.push(a.id);
    });
    ok('A jede Bedingung am Spielstand: darunter nicht, genau am Ziel ja, ausgezahlt genau einmal (' + S0.length + ') ' + falsch.join(), !falsch.length);

    /* ---------- Flug: jede Bedingung aus den Daten selbst, an jeder Grenze ---------- */
    const mission = LV[0], leer = function (o) { return Object.assign({ aus: 'abbruch', L: mission, etappe: 0, etappen: 1, stufe: 10, schiff: 'vanguard', startschiff: 0, t: 100, kills: 0, treffer: 99, heiss: 1, endeHeiss: 0, skill: 1, hatSkill: 1, leer: 0, entkommen: 1, niederlagen: 0, ohneWaffen: 0, nurStart: 0, eine: 0, bossTreffer: 1, bossTief: 50, bossRest: 50, geweckt: 1, hitzewellen: 1, wiederholt: 1 }, o); };
    const treff = function (w, drin) { const v = w[2]; if (w[1] === '=') return drin ? v : 'anders'; const rein = { '<=': v, '>=': v, '<': v - 0.01, '>': v + 0.01 }[w[1]], raus = { '<=': v + 1, '>=': v - 1, '<': v, '>': v }[w[1]]; return drin ? rein : raus; };
    const flieg = function (f) { E.flugStart(f.L, f.etappe); return E.flugEnde(f); }, fehlt = [];
    const F = L.filter(function (a) { return a.flug && E.gilt(a); });
    F.forEach(function (a) {
      const f = leer({ aus: a.flug === 'mission' ? 'sieg' : a.flug }); a.wo.forEach(function (w) { f[w[0]] = treff(w, true); }); if (a.m) f.L = { id: a.m, name: a.m };
      neu(); flieg(f); if (!da(a.id)) fehlt.push(a.id + ' fehlt');
      a.wo.forEach(function (w) { if (w[0] === 'm' || a.wo.filter(function (x) { return x[0] === w[0]; }).length > 1 && w[1] === '>') return; const g = Object.assign({}, f); g[w[0]] = treff(w, false); neu(); flieg(g); if (da(a.id)) fehlt.push(a.id + ' ohne ' + w[0]); });
      ['abbruch', a.flug === 'verloren' ? 'sieg' : 'verloren'].forEach(function (aus) { neu(); flieg(Object.assign({}, f, { aus: aus })); if (da(a.id)) fehlt.push(a.id + ' bei ' + aus); });
      if (a.flug === 'etappe') { neu(); flieg(Object.assign({}, f, { aus: 'sieg' })); if (!da(a.id)) fehlt.push(a.id + ' beim Sieg'); }
    });
    ok('A jede Bedingung am Flug: nur wenn alles zutrifft, nie nach Abbruch oder verkehrtem Ende (' + F.length + ') ' + fehlt.join(', '), !fehlt.length);
    const lf = [], LI = L.filter(function (a) { return a.live; });
    LI.forEach(function (a) { neu(); E.flugStart(mission, 0); E.live(a.live, a.ziel - 0.01); const vor = da(a.id); E.live(a.live, a.ziel); const c = SP.save.credits; E.live(a.live, a.ziel + 5); if (vor || !da(a.id) || SP.save.credits !== c && !L.some(function (b) { return b.live === a.live && b.ziel > a.ziel && b.ziel <= a.ziel + 5; })) lf.push(a.id); });
    ok('A jede Bedingung im Flug löst genau am Ziel aus, einmal (' + LI.length + ') ' + lf.join(), !lf.length);
    ok('A Texte ohne Platzhalter; „ab Mission“ nennt eine Nummer, ab der jede reicht', L.every(function (a) { return !/[{}]/.test(E.text(a)); }) && L.filter(function (a) { return /\{ab\}/.test(a.d); }).every(function (a) { const n = +/mission (\d+)/.exec(E.text(a))[1], z = a.wo.filter(function (w) { return w[0] === 'stufe'; })[0][2]; return LV.slice(n - 1).every(function (l) { return l.stufe >= z; }); }));
    { neu(); flieg(leer({ aus: 'sieg', schiff: 'corsair', leih: 1 })); const l = !SP.save.erfolge.flotte.corsair; flieg(leer({ aus: 'sieg', schiff: 'corsair' })); ok('A ein Leihflugzeug zählt nicht als eigenes Schiff', l && SP.save.erfolge.flotte.corsair === 1); }
    ok('A jedes Achievement ist geprüft', S0.length + F.length + LI.length + spaeter.length === L.length);
    /* Konzepte mit eingeschalteter Mission */
    { const alt = SP.missionen, K = L.filter(function (a) { return a.g === 'concepts' && a.flug; }); SP.missionen = function () { return alt().concat(K.map(function (a) { return { id: a.m, name: a.m, boss: 'goliath', stufe: 5 }; })); };
      const r = []; try { K.forEach(function (a) { const f = leer({ aus: 'sieg', L: { id: a.m, name: a.m } }); a.wo.forEach(function (w) { f[w[0]] = treff(w, true); }); neu(); flieg(f); const gut = da(a.id); neu(); const g = Object.assign({}, f), w = a.wo[1]; g[w[0]] = treff(w, false); flieg(g); if (!gut || da(a.id)) r.push(a.id); }); } finally { SP.missionen = alt; }
      const f = leer({ aus: 'sieg', L: { id: K[0].m, name: 'x' }, geweckt: 0 }); neu(); flieg(f); ok('A Konzepte zählen mit ihrer Mission, heute nicht ' + r.join(), !r.length && (E.gilt(K[0]) || !da(K[0].id))); }

    /* ---------- Medaillen ---------- */
    { const M = SP.MEDAILLEN, runde = function (tr, o) { const s = neu(); s.completed[mission.id] = true; E.flugStart(mission, 0); E.flugEnde(leer(Object.assign({ aus: 'sieg', t: 60, treffer: tr, stufe: 7 }, o))); return E.medaille(mission.id); };
      ok('A Medaillen: Gold und Silber genau bis zur Grenze, sonst Bronze', runde(2) === 3 && runde(3) === 2 && runde(5) === 2 && runde(6) === 1 && M.gold.length === 10 && M.silber.every(function (x, i) { return x > M.gold[i]; }) && M.gold[6] < 4.5 / 1.5);
      neu(); E.flugStart(mission, 0); E.flugEnde(leer({ aus: 'etappe', etappen: 3, treffer: 1, t: 60 })); E.flugStart(mission, 1); E.flugEnde(leer({ aus: 'verloren', etappe: 1, etappen: 3, treffer: 3, t: 60 })); E.flugStart(mission, 1); E.flugEnde(leer({ aus: 'etappe', etappe: 1, etappen: 3, treffer: 0, t: 120 }));
      E.flugStart(mission, 2); E.flugEnde(leer({ aus: 'sieg', etappe: 2, etappen: 3, treffer: 0, t: 60 }));
      const m1 = E.medaille(mission.id) === 2 && E.rate(mission.id) === 0.8; E.flugStart(mission, 0); E.flugEnde(leer({ aus: 'sieg', treffer: 50 })); const m2 = E.medaille(mission.id) === 2 && E.letzterFlug().medaille.art === 1 && !E.letzterFlug().medaille.neu;
      neu(); E.flugStart(mission, 2); E.flugEnde(leer({ aus: 'sieg', etappe: 2, etappen: 3, treffer: 0 })); const m3 = E.medaille(mission.id) === 1 && E.rate(mission.id) === null;
      ok('A Medaille über alle Etappen: nach einer Zerstörung kein Gold, die beste bleibt, ohne bekannten Anfang Bronze', m1 && m2 && m3);
      neu(); E.flugStart(mission, 0); E.flugEnde(leer({ aus: 'etappe', etappen: 2, nurStart: 1, eine: 1 })); E.flugStart(mission, 1); E.flugEnde(leer({ aus: 'sieg', etappe: 1, etappen: 2, nurStart: 0, eine: 1 })); ok('A Bedingungen einer Mission gelten über alle Etappen', da('one_weapon') && !da('start_weapon')); }

    /* ---------- Rückgutschrift, alte und fremde Stände ---------- */
    { let s = neu(); E.zwang = false; ['truemmer', 'nebel', 'zitadelle', 'guertel'].forEach(function (id) { s.completed[id] = true; }); zutat.slice(0, 12).forEach(function (id) { s.had[id] = 1; }); const o = JSON.parse(SP.exportSave()); delete o.erfolge; const alt = JSON.stringify(o), c = s.credits;
      SP.importSave(alt); E.zwang = true; meldungen = []; UI.erfolgTakt(true); const r = E.pruefen(), n = r.length; s = SP.save;
      ok('A alter Stand: Belegbares wird einmal gutgeschrieben, in einer Meldung (' + n + ')', n >= 7 && meldungen.length === 1 && da('first_stage') && da('m_guertel') && !da('m_traeger') && da('craft_10') && !da('clean_stage') && s.credits === c && E.pruefen().length === 0 && E.medaille('guertel') === 1);
      UI.erfolgTakt(); const el = q('#erfolg'); ok('A Rückgutschrift erscheint als eine gesammelte Einblendung', el.classList.contains('on') && el.textContent.indexOf(n + ' unlocked') >= 0 && !UI.erfolgWarte().length);
      const exp = SP.exportSave(), c2 = s.credits; SP.importSave(exp); ok('A Export und Import nehmen alles mit, nichts wird doppelt bezahlt', SP.exportSave() === exp && E.pruefen().length === 0 && SP.save.credits === c2 && da('craft_10'));
      const kaputt = JSON.parse(exp); kaputt.erfolge = { da: { craft_1: 1, zukunft_x: 1, 'böse kennung': 1 }, neu: 'x', med: { schleich: 3, a: 'x' }, lauf: { b: 5, truemmer: { tr: -4, t: 'x' } }, lack: { vanguard: 7, aegis: 'gibtsnicht' }, rate: [] };
      const g = SP.importSave(JSON.stringify(kaputt)), e = SP.save.erfolge; ok('A fremde Daten: Unbekannte Kennungen und Missionen bleiben, Unsinn fällt weg', g && e.da.zukunft_x === 1 && !e.da['böse kennung'] && e.med.schleich === 3 && !('a' in e.med) && e.lauf.truemmer.tr === 0 && !e.lauf.b && !e.lack.vanguard && E.lack('aegis') === null && Array.isArray(e.neu));
      SP.resetSave(); ok('A Zurücksetzen löscht Achievements, Medaillen und Lackierungen', !Object.keys(SP.save.erfolge.da).length && !Object.keys(SP.save.erfolge.med).length); }
    /* Ältere Spielfassung: schreibt den Stand ohne das Feld */
    try { neu(); SP.saveReadonly = false; localStorage.removeItem(KEY); let s = SP.save; s.completed[LV[0].id] = true; s.bilanz.fluege = 5; s.erfolge.med[LV[0].id] = 3; E.pruefen(); SP.persist(); const c = s.credits;
      const o = JSON.parse(localStorage.getItem(KEY)); delete o.erfolge; o.bilanz.fluege = 9; localStorage.setItem(KEY, JSON.stringify(o)); SP.load(); const a = da('m_truemmer') && E.medaille(LV[0].id) === 3 && !E.pruefen().length && SP.save.credits === c;
      o.bilanz.fluege = 1; o.completed = {}; o.unlocked = 1; localStorage.setItem(KEY, JSON.stringify(o)); SP.load(); const b = !da('m_truemmer');
      ok('A eine ältere Spielfassung zerstört nichts; hat sie zurückgesetzt, bleibt auch die Kopie weg', a && b);
      SP.resetSave(); SP.load(); ok('A nach dem Zurücksetzen holt die Kopie nichts zurück', !da('m_truemmer'));
    } finally { SP.saveReadonly = true; E.kopie.schreiben(null); if (kept === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, kept); }

    /* ---------- Echter Flug und wo nichts zählt ---------- */
    const laufe = function (s) { for (let i = 0; i < s * 60 && G.S && !G.S.ended; i++) { if (G.S) G.S.p.inv = 1e9; G.dev().update(1 / 60); } };
    const echt = function () { neu(); SP.saveReadonly = false; };
    const persist = SP.persist; SP.persist = function () { return true; };
    try {
      echt(); G.start(0, 0); const S = G.S, an = !!S.erf; laufe(8);
      const D = G.dev(), b = { dmg: 1e9 }; S.enemies.length = 0; S.eb.length = 0; for (let i = 0; i < 6; i++) D.spawnEnemy('drone', 60 + i * 50, 200); const w = S.weapons[0];
      S.enemies.slice().forEach(function (e, i) { G.sys.wo = b; G.sys.woher = w; e.hp = 0; G.sys.kill(e); if (i === 3) b.vier = da('volley_5'); }); G.sys.wo = G.sys.woher = null;
      ok('A Flug: fünf Gegner mit einem Geschoss zählen beim fünften, sechs bringen keine zehn', an && b.vier === false && da('volley_5') && !da('volley_10') && E.letzterFlug().neu.length === 1);
      S.queue.length = S.enemies.length = S.pickups.length = 0; S.qi = 0; S.terQ = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; const e1 = E.live, ruf = []; E.live = function (n, v) { ruf.push(n); }; laufe(1); E.live = e1; const kosten = new Set(ruf).size === 4 && ruf.length === 240;
      S.weapons.forEach(function (x) { x.on = false; }); S.erf.friede = 0; S.queue.length = 0; S.qi = 0; S.enemies.length = 0; S.bossSpawned = true; const e = D.spawnEnemy('drone', 200, 200); for (let i = 0; i < 16 * 60; i++) { S.p.inv = 1; e.hp = 1e9; e.x = 200; e.y = 200; e.dead = false; S.eb.length = 0; if (S.enemies.indexOf(e) < 0) S.enemies.push(e); D.update(1 / 60); }
      ok('A Flug: Feuerpause vor dem Gegner und Stillstand werden erkannt, vier Vergleiche je Schritt', kosten && da('s_peace') && da('s_statue'));
      S.p.inv = 0; G.sys.hurt(3, { wer: 'x' }, 0, 1); D.update(1 / 60); ok('A Flug: ein Treffer setzt die Zähler zurück', S.erf.ruhe < 0.1 && S.erf.starr < 0.1);
      S.enemies.length = 0; S.over = 'lose'; S.overT = 0; D.update(1 / 60); const r = E.letzterFlug(); ok('A letzterFlug nennt, was der Flug brachte', r.m === LV[0].id && r.neu.map(function (a) { return a.id; }).sort().join() === 's_oops,s_peace,s_statue,volley_5' && r.cr === 0 && r.medaille === null && SP.save.erfolge.lauf[LV[0].id].tot === 1);
      G.stop(); q('#overlay').className = ''; q('#overlay').innerHTML = '';
      echt(); SP.save.slots = SP.save.slots.map(function () { return null; }); G.start(0, 0); laufe(2); const T = G.S, von = T.stages; T.queue.length = T.enemies.length = 0; T.stage = von - 1; T.erf.fertig = false; T.over = 'win'; T.overT = 0.01; laufe(1);
      ok('A Flug: Sieg ohne Waffen in den Fassungen bringt Mission, Etappe und das Geheime', da('m_truemmer') && da('first_stage') && da('s_naked') && E.medaille(LV[0].id) === (von > 1 ? 1 : 3)); G.stop(); UI.show('menu'); q('#overlay').className = ''; q('#overlay').innerHTML = '';
      /* nichts zählt */
      const still = []; echt(); SP.saveReadonly = true; E.zwang = false; G.start(0, 0); if (G.S.erf) still.push('Entwicklerlauf'); SP.save.completed[LV[0].id] = true; if (E.pruefen().length) still.push('Stand'); G.stop();
      echt(); SP.saveReadonly = false; SP.save.dev = true; P.betreten(); G.start(0, 0); if (G.S.erf || E.aktiv()) still.push('Prüfstand'); G.stop(); { SP.szenario.laden(SP.SZENARIEN[0]); G.start(0, 0); if (G.S.erf) still.push('Szenario'); G.stop(); } P.verlassen();
      echt(); G.start('test'); if (G.S.erf) still.push('Testgelände'); G.stop(); echt(); G.sonder = Object.assign({}, LV[0], { id: 'probe-x' }); G.start(0, 0); if (G.S.erf) still.push('Probe'); G.stop(); echt(); SP.runForce = 0; G.start(0, 0); if (G.S.erf) still.push('?etappe'); G.stop(); SP.runForce = null;
      echt(); G.start(0, 0); G.stop(); G.start('test'); if (E.letzterFlug()) still.push('alter Flug'); G.stop();
      ok('A nichts zählt in Entwicklerläufen, Prüfstand, Szenarien, Testgelände und Proben ' + still.join(), !still.length);
      echt(); SP.save.dev = true; const wg = zutat[0]; SP.act.devGive(wg); const v1 = E.fortschritt(nach('craft_1'))[0]; ok('A vom Entwicklermodus geschenkte Waffen zählen nicht', v1 === 0 && SP.save.had[wg]);
      /* gleicher Zufall mit und ohne Mitschrift: der Flug bleibt gleich */
      const lauf = function (mit) { let a = 5; SP.rng = function () { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; }; echt(); E.zwang = mit; G.start(3, 0); const S = G.S, d = !!S.erf; for (let i = 0; i < 1200; i++) G.dev().update(1 / 60); const r = [S.t, S.kills, S.credits, S.p.hull, S.p.heat, S.enemies.length, S.eb.length, a].join(); G.stop(); SP.rng = rng; return [d, r]; };
      const l1 = lauf(true), l2 = lauf(false); ok('A Mitschreiben ändert weder den Flug noch den Zufall', l1[0] && !l2[0] && l1[1] === l2[1]);
    } finally { SP.persist = persist; SP.rng = rng; SP.runForce = null; SP.saveReadonly = true; E.zwang = true; }

    /* ---------- Oberfläche ---------- */
    { neu(); G.start(0, 0); G.S.boss = { def: { name: 'x' }, hp: 1, maxhp: 1 }; E.pruefen(); SP.emit('erfolg', { neu: [nach('volley_5')], cr: 0, medaille: null }); UI.erfolgTakt(); const zu = !q('#erfolg').classList.contains('on') && UI.erfolgWarte().length === 1;
      G.S.boss = null; UI.erfolgTakt(); ok('A Einblendung wartet den Bosskampf ab', zu && q('#erfolg').classList.contains('on') && /Bowling Night/.test(q('#erfolg').textContent)); G.stop(); UI.erfolgTakt(true); }
    { const s = neu(); s.completed[LV[0].id] = true; s.erfolge.med[LV[0].id] = 2; s.unlocked = 2; E.pruefen(); UI.show('menu'); const b = q('#menu-erfolge'), m = /new/.test(b.textContent); b.click(); const v = UI.view() === 'erfolge', neuM = all('.erf-k.neu') > 0;
      let zeilen = 0, eng = 0; const tabs = [].map.call(document.querySelectorAll('.erf-g button'), function (x) { return x.dataset.arg; }); tabs.forEach(function (g) { tap('.erf-g [data-arg="' + g + '"]'); zeilen += all('.erf-k'); [].forEach.call(document.querySelectorAll('.erf-g button'), function (x) { if (x.offsetHeight < 44) eng++; }); });
      tap('.erf-g [data-arg="secret"]'); const geheim = q('.erf-l1').textContent, sec = L.filter(function (a) { return a.g === 'secret'; }).every(function (a) { return geheim.indexOf(a.n) < 0 && geheim.indexOf(a.d) < 0; });
      UI.show('menu'); ok('A Seite: Knopf mit Marke, alle Einträge, Geheimes verdeckt, danach gesehen', m && v && neuM && zeilen === E.liste().length && !eng && sec && !/new/.test(q('#menu-erfolge').textContent));
      UI.show('kampagne'); ok('A Medaille steht auf der Tafel der Mission', all('.ka-med') === 1 && /Silver medal/.test(q('.ka-t').getAttribute('aria-label'))); }
    { const s = neu(); UI.show('erfolge'); const ohne = !all('.erf-t') && SP.act.setzeTitel('ghost').why === 'locked'; s.erfolge.da.near_25 = 1; s.credits = 5000; UI.render(); const hoch = q('.erf-t').offsetHeight >= 44; tap('.erf-t'); const an = E.titel() === 'shave' && /Close Shave/.test(q('.erf-t').textContent), exp = SP.exportSave(); tap('.erf-t'); const ab = E.titel() === ''; SP.importSave(exp);
      ok('A Titel: erst frei, dann wählbar, gespeichert, wieder abnehmbar; schon gutgeschriebenes Geld bleibt', ohne && hoch && an && ab && E.titel() === 'shave' && SP.save.credits === 5000 && !E.pruefen().length && SP.save.credits === 5000); }
    { const s = neu(); UI.show('hangar'); UI.actions.hgLook('vanguard'); const f0 = SP.gfx.schiffFarbe('vanguard').c, zu = all('.lk.zu') === Object.keys(SP.LACKE).length && SP.act.lackieren('vanguard', 'gold').why === 'locked'; s.erfolge.da[E.lackVon('gold').id] = 1; UI.render();
      const an = tap('.lk[data-arg="vanguard|gold"]') && SP.gfx.schiffFarbe('vanguard').c === SP.LACKE.gold.c && all('.lk.on') === 1; SP.gfx.werksfarbe = true; const gegner = SP.gfx.schiffFarbe('vanguard').c === f0; SP.gfx.werksfarbe = false; const gr = [].every.call(document.querySelectorAll('.lk'), function (x) { return x.offsetHeight >= 44 && x.offsetWidth >= 44; });
      const exp = JSON.parse(SP.exportSave()).erfolge.lack.vanguard === 'gold'; tap('.lk[data-arg="vanguard|"]'); ok('A Lackierung: gesperrt, dann wählbar, gespeichert, Werksfarbe zurück; Nachbilder behalten die Werksfarbe', zu && an && gegner && gr && exp && SP.gfx.schiffFarbe('vanguard').c === f0); }

    E.zwang = false; UI.erfolgTakt(true); UI.show('menu'); SP.importSave(keep); SP.saveReadonly = ro;
  });
})();
