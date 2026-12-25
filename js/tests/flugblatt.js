/* Selbsttest der Messwerte und des kopierten Berichts (?selftest=1): Summen gehen auf, der Text steht für sich, Kopieren, Urteile, Notiz, Deckel. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, tap = t.tap, G = SP.game, UI = SP.ui, P = SP.pruefstand, Z = SP.szenario, F = SP.flugblatt, B = SP.bericht, keep = SP.exportSave(), ro = SP.saveReadonly, KEY = SP.META.saveKey, kept = localStorage.getItem(KEY), rng = SP.rng;
    const q = function (s) { return document.querySelector(s); }, nah = function (a, b, d) { return Math.abs(a - b) <= d; }, laufe = function (s) { for (let i = 0; i < s * 60 && G.S && !G.S.ended; i++) G.dev().update(1 / 60); };
    const sum = function (o, i) { return Object.keys(o || {}).reduce(function (n, k) { return n + o[k][i]; }, 0); };
    let kopie = null; const clip = Object.getOwnPropertyDescriptor(navigator, 'clipboard'); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: function (x) { kopie = x; return Promise.resolve(); } } });
    let a = 7; SP.rng = function () { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };

    SP.saveReadonly = false; SP.resetSave(); SP.save.dev = true; SP.save.credits = 4321; B.loeschen(); SP.persist(); const sd = B.stand, stand = SP.exportSave(), disk = localStorage.getItem(KEY);
    UI.show('szenarien'); UI.actions.szStart('m2-stark|mission');
    let S = G.S; const saat = S.saat, credits = function () { return S.credits; }; S.p.inv = 1e9; laufe(30);
    S.p.inv = 0; S.p.shield = S.p.shield || 1; const h0 = S.p.hull + S.p.shield; G.sys.hurt(10, { wer: 'Prüfer', vx: 1 }, 0, 1); const weg = h0 - S.p.hull - S.p.shield, tot = S.p.dead; S.p.inv = 1e9;
    laufe(6); G.sys.useSkill(); laufe(4); const T = S.t, K = S.kills; S.over = 'win'; S.overT = 0.05; laufe(1); const C = credits(), v = S.letzter, m = v.mess, w = F.werte({ fluege: [v] });
    ok('F Zeiten, Abschüsse und Geld je Abschnitt ergeben die Werte des Flugs', nah(w.t, T, 1.2) && !tot && nah(w.geld, C, 1) && w.listen && nah(sum(w.listen.ge, 0) + sum(w.listen.di, 0) - (w.listen.di['Wall Gun'] || [0])[0], K, 3) && K > 0);
    ok('F Schaden je Waffe ergibt den gesamten Schaden, Schüsse und Treffer sind gezählt', w.schaden > 100 && nah(sum(w.listen.wa, 0), w.schaden, 3) && w.quote > 0 && w.quote <= 100 && Object.keys(w.listen.wa).some(function (k) { return k.indexOf(':') > 0; }));
    ok('F Treffer: Verursacher mit Angriff, Hülle und Schild getrennt, tiefster Stand', weg > 0 && w.listen.wer['Prüfer|Shot'] && nah(w.listen.wer['Prüfer|Shot'][1] + w.listen.wer['Prüfer|Shot'][2], weg, 0.3) && nah(w.huelle + w.schild, v.huelle + v.schild, 2) && w.tief < 100 && v.mess.teile[0].ti[5] >= 0);
    { const neu = JSON.parse(JSON.stringify(v)), alt = JSON.parse(JSON.stringify(v)); neu.mess.teile[0].wi = [2, 0.6, 1, 2]; alt.mess.teile.forEach(function (a) { delete a.wi; });
      const n = F.werte({ fluege: [neu] }), a = F.werte({ fluege: [alt] }), z = function (x) { return F.zeilen({ fluege: [x] }).filter(function (q) { return q[0] === 'Hit effects'; }).map(function (q) { return q[1]; }).join(); };
      ok('F Betäubung und Waffenausfall stehen im Bericht; ältere Berichte ohne sie bleiben lesbar [' + z(neu) + ']', n.betaeubt === 2 && n.betaeubtS === 0.6 && n.ausfall === 1 && n.ausfallS === 2 && a.betaeubt === 0 && a.ausfall === 0 && a.treffer === n.treffer && z(neu).indexOf('weapon down 1×') > 0 && z(alt) === ''); }
    ok('F Verlauf in Schritten von 5 s mit sechs Reihen gleicher Länge', m.verlauf.w.length === 6 && m.verlauf.w.every(function (r) { return r.length === m.verlauf.w[0].length; }) && nah(m.verlauf.w[0].length, T / 5, 1.5));

    /* Fenster: Kennzahlen, Kopieren ohne Urteil, Urteile, Notiz */
    const kacheln = document.querySelectorAll('#overlay .fb-z > div').length, tipp = Array.from(document.querySelectorAll('#overlay button, #overlay summary')).every(function (b) { return b.offsetHeight >= 44; });
    tap('#overlay [data-act="szKopie"]'); const t1 = kopie, D1 = F.lesen(t1 || '');
    ok('F Fenster nach dem Flug: zehn Kennzahlen, Kopieren ohne Urteil, Tippflächen mindestens 44 px', kacheln === 10 && tipp && !!t1 && D1.length === 1 && t1.indexOf('Verdict: none') > 0);
    { const D = JSON.parse(JSON.stringify(D1[0])), a = D.fluege[0].mess.teile[0]; D.fluege = [D.fluege[0]]; D.fluege[0].mess.teile.forEach(function (x) { x.ge = {}; x.di = {}; }); a.ge = { Drohne: [1, 0, 0, 0, 0, 0] }; a.di = { Rohr: [0, 2, 0, 0, 0, 500] };
      const g = (F.text(D).match(/Credits: .*/) || [''])[0]; ok('F übrig gelassene Geschütze zählen nicht als Entkommene [' + g + ']', g.indexOf('escaped enemies 0, leftover guns and obstacles 500,') > 0); }
    /* Strecke: Fläche und Boss getrennt; ältere Berichte ohne Zeit über dem Tempo zeigen nur den Weg */
    const probe = function (ra) { const D = JSON.parse(JSON.stringify(D1[0])), f = D.fluege[0], a = f.mess.teile[0]; D.fluege = [f]; D.kopf.bau.werte.tempo = 400; f.mess.teile = [Object.assign({}, a, { n: 'Waves', art: 'wellen', t: 50, we: 12000, be: 40, ra: ra }), Object.assign({}, a, { n: 'Hydra', art: 'boss', t: 20, we: 4000, be: 10, ra: ra && [5, 900] })]; return F.zeilen(D).filter(function (z) { return z[0] === 'Distance'; })[0][1]; }, st = probe([10, 1000]), sa = probe();
    ok('F Strecke in der Fläche und gegen den Boss, Anteil über dem Tempo und Spitze [' + st + ']', st === 'Waves 30 field widths (0.6 per second), moving at 300/s = 75% of ship speed, faster than ship speed 20% of the time, peak 1000/s · Hydra 10 field widths (0.5 per second), moving at 400/s = 100% of ship speed, faster than ship speed 25% of the time, peak 900/s' && sa.indexOf('peak') < 0 && sa.indexOf('Waves 30') === 0 && t1.indexOf('\nDistance: Waves ') > 0);
    const oben = function (s) { return q('#overlay ' + s).getBoundingClientRect().top; }, L = q('#leistung') || q('#stage').appendChild(Object.assign(document.createElement('div'), { id: 'leistung' }));
    ok('F Reihenfolge im Fenster: erst Urteil und Notiz, darunter „Bericht kopieren“; die Messanzeige liegt nicht darüber', oben('[data-act="szUrteil"]') < oben('#sz-notiz') && oben('#sz-notiz') < oben('[data-act="szKopie"]') && getComputedStyle(L).display === 'none');
    tap('#overlay [data-act="szUrteil"][data-arg="leicht"]'); tap('#overlay [data-act="szEinzel"][data-arg="boss|leicht"]'); tap('#overlay [data-act="szEinzel"][data-arg="gegner|schwer"]'); tap('#overlay [data-act="szEinzel"][data-arg="gegner|schwer"]');
    const f = q('#sz-notiz'); f.value = 'Boss „hat“ mich\nkaum verletzt'; f.dispatchEvent(new Event('input')); tap('#overlay [data-act="szKopie"]'); const D = F.lesen(kopie)[0], x = Z.eintrag();
    ok('F Einzelurteile sind freiwillig und zurücknehmbar, Notiz und Urteile stehen im Bericht', x.urteil === 'leicht' && JSON.stringify(x.einzel) === '{"boss":"leicht"}' && D.urteil === 'leicht' && D.einzel.boss === 'leicht' && kopie.indexOf('Note: Boss „hat“ mich kaum verletzt') > 0 && kopie.indexOf('overall too easy · Boss too easy') > 0);
    { const alt = JSON.parse(JSON.stringify(D)); alt.einzel.geld = 'wenig'; const g = F.lesen(F.text(alt))[0];
      ok('F nach dem Geld wird nicht mehr gefragt, ältere Berichte mit dieser Antwort bleiben lesbar', !q('#overlay [data-arg^="geld|"]') && !Z.einzeln('geld', 'wenig') && !('geld' in Z.eintrag().einzel) && g.einzel.geld === 'wenig' && F.text(alt).indexOf('Boss too easy · Credits too few') > 0); }
    const b = D.kopf.bau, s = Z.von('m2-stark'), W = D.fluege[0].welt;
    ok('F der Bericht steht für sich: Szenario, Welt, Ausrüstung, Preise, Gerät, Startwert', D.v === 1 && D.sz.id === 'm2-stark' && D.sz.summe === F.summe(s) && D.sz.ziel.boss[0] === s.ziel.boss[0] && /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(D.kopf.zeit) && D.kopf.daten.length === 8 && /^[0-9a-f]{8}$/.test(D.kopf.alles) && kopie.indexOf('game values ' + F.daten() + '-' + F.alles()) > 0 &&
      b.schiff === 'phantom' && b.waffen.length === 3 && b.waffen.every(function (y) { return y[8] > 0 && y[10] >= 0; }) && b.preis.summe === Z.wert(s).summe && b.preis.summe === b.preis.schiff + b.preis.waffen + b.preis.geraete + b.preis.attr && b.werte.huelle > 0 && b.werte.dps > 0 &&
      W.mission === SP.LEVELS[1].name && W.hpMul === 1.4 && W.dmgMul === Math.round(SP.LEVELS[1].dmgMul * SP.LEVELS[1].stages[0].dmg * 100) / 100 && W.dmgMul > SP.LEVELS[1].dmgMul && W.waechter[1] === 900 && W.jeEtappe.length === 2 && W.deckel === SP.IMPACT.cap && D.kopf.geraet.bild.length === 2 && D.fluege[0].saat === saat && saat > 0);
    ok('F der Text ist kurz genug und enthält nichts Persönliches (' + kopie.length + ' Zeichen)', kopie.length < 6000 && kopie.indexOf('@') < 0 && kopie.indexOf(KEY) < 0 && kopie.indexOf('4321') < 0 && !/https?:|Mozilla/.test(kopie));

    /* zweite Etappe: Niederlage, Boss getrennt; Notiz und Urteil bleiben stehen */
    tap('#overlay [data-act="szWeiter"]'); S = G.S; S.queue.length = 0; S.qi = 0; S.terQ = []; laufe(9); const boss = S.boss; S.p.inv = 0; S.p.shield = 0; S.p.hull = 1; G.sys.hurt(99, { def: { name: 'Hydra' } }, 0, 1); laufe(4);
    const e2 = Z.eintrag(), V = e2.fluege[1], w2 = F.werte(Z.blatt(e2)); tap('#overlay [data-act="szKopie"]');
    ok('F Wellen und Boss getrennt, beide Etappen in einem Bericht, die Notiz bleibt', !!boss && V.mess.teile.length === 2 && V.mess.teile[1].art === 'boss' && w2.boss > 1 && w2.tiefBoss === 0 && w2.versuche === 2 && V.art === 'Ramming' && q('#sz-notiz').value.indexOf('kaum') > 0 && !!q('#overlay .leicht.on') && e2.fluege[0].mess && kopie.length < 12000 && F.lesen(kopie)[0].fluege.length === 2 && kopie.indexOf('destroyed by Hydra (Ramming)') > 0);
    UI.show('szenarien'); tap('[data-act="szAlle"]'); const alle = kopie; UI.actions.szOffen('m2-stark'); kopie = null; tap('[data-act="szKopieVon"]');
    ok('F Liste: alle Berichte und der letzte eines Szenarios lassen sich kopieren', F.lesen(alle).length === 1 && !F.lesen(alle)[0].fluege[0].mess.verlauf && !!kopie && F.lesen(kopie)[0].sz.id === 'm2-stark' && F.lesen('{nix\nDATEN {kaputt}\nDATEN 3').length === 0);
    UI.show('menu'); ok('F der eigene Spielstand bleibt dabei unverändert', SP.exportSave() === stand && localStorage.getItem(KEY) === disk);

    /* Schleichflug: Kolosse erscheinen, erwachen und sterben je Art; Gäste des Schlussbilds zählen nicht, Entkommene sind kein verpasstes Geld */
    B.stand = ''; SP.resetSave(); SP.save.dev = true; G.sys.berichtZwang = true; G.schleich(Object.assign({}, SP.SCHLEICH, { herde: [] })); S = G.S; S.p.inv = 1e9; S.weapons.forEach(function (w) { w.on = false; });
    const rein = function (art, x) { return G.sys.kolossRein(art, x, 200, 0, 0); }, k1a = rein('schlaefer', 100), k2a = rein('schlaefer', 300), k3a = rein('zieher', 200); laufe(0.2); k1a.wach = k3a.wach = true; laufe(0.2); G.sys.kill(k1a); k2a.y = 5000; laufe(0.2);
    rein('schleier', 100).gast = true; S.over = 'win'; S.overT = 0.05; laufe(1); const kf = S.letzter, kw = F.werte({ fluege: [kf] }), kt = F.text(F.ausFlug(kf)), n1 = k1a.def.name, n3 = k3a.def.name; G.stop(); G.sys.berichtZwang = false; B.stand = sd;
    ok('F Kolosse: erschienen, geweckt und getötet je Art statt „0 von 0“, ohne Entkommene im verpassten Geld', JSON.stringify(kf.mess.ko[n1]) === '[2,1,1]' && JSON.stringify(kf.mess.ko[n3]) === '[1,1,0]' && kw.riesen === 3 && kw.geweckt === 2 && kw.getoetet === 1 && kw.rausGeld === 0 && kw.raus === 1 && kt.indexOf('Giants: 2 of 3 awakened, 1 killed') > 0 && kt.indexOf('Enemies: ') < 0 && kf.mess.geld.praemie === SP.SCHLEICH.reward);
    ok('F ohne Datum vom Server nennt der Bericht den Stand als Prüfsumme', kt.indexOf('Version checksum only, game values ' + F.daten() + '-' + F.alles()) > 0 && F.lesen(kt)[0].kopf.alles === F.alles());

    /* Deckel: 60 volle Einträge */
    const viel = []; for (let i = 0; i < 60; i++) { const s = SP.SZENARIEN[i % 30], x = Object.assign(JSON.parse(JSON.stringify(e2)), { sz: s.id }); if (x.info) x.info.name = s.name; viel.push(x); } Z.roh(JSON.stringify(viel)); UI.show('szenarien'); UI.actions.szStart('m1-knapp|boss'); laufe(6); G.stop();
    const l = Z.alle(), len = JSON.stringify(l).length; ok('F der Speicher der Szenarien bleibt unter ' + Z.ZEICHEN + ' Zeichen, jedes Szenario behält einen Bericht (' + len + ')', len <= Z.ZEICHEN && l.length === 60 && Z.blaetter().length === 30 && l[59].fluege[0].mess.verlauf); UI.show('menu'); B.loeschen();

    /* Kampagne: gleiche Werte, Verlauf nur beim letzten Flug, Knopf nur im Entwicklermodus */
    const flug = function (dev) { SP.resetSave(); SP.save.dev = dev; G.start(0); G.S.p.inv = 1e9; laufe(12); G.S.p.inv = 0; G.S.p.shield = 0; G.S.p.hull = 1; G.sys.hurt(99, null, 0, 1); laufe(4); };
    UI.show('kampagne'); flug(true); const k1 = tap('#overlay [data-act="fbKopie"]'), k2 = kopie; G.stop(); flug(false); const k3 = !q('#overlay [data-act="fbKopie"]'); G.stop(); const l2 = B.alle();
    ok('F Kampagne: Bericht nur im Entwicklermodus, Verlauf und Ausrüstung nur beim letzten Flug', k1 && k2.indexOf('(Campaign)') > 0 && F.lesen(k2).length === 1 && k3 && l2.length === 2 && l2[0].mess && !l2[0].mess.verlauf && !l2[0].kopf && l2[1].mess.verlauf && !!l2[1].kopf && !('kopf' in JSON.parse(SP.exportText()).bericht.versuche[1]));

    SP.rng = rng; if (clip) Object.defineProperty(navigator, 'clipboard', clip); else delete navigator.clipboard;
    B.loeschen(); SP.saveReadonly = ro; if (kept === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, kept); q('#overlay').className = ''; q('#overlay').innerHTML = ''; SP.importSave(keep); SP.syncDev(); UI.show('menu');
  });
  SP.selftests[SP.selftests.length - 1].fassung = 1;   // rechnet mit den zehn alten Missionen (js/main.js, selftest)
})();
