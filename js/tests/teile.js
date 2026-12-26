/* Selbsttest „Volle Waffen": Zahl der Teile (js/model/catalog.js) und was die Werkbank dazu zeigt. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function teile(t) {
    const ok = t.ok, M = SP.MODULES, UI = SP.ui, bench = UI.bench, keep = SP.exportSave(), ids = SP.weaponIds();
    const VOLL = 'kanone_gewehr_streu_stoss', FROST = 'kanone_laser_blase_eis', z = function (id) { return SP.teileZahl(id) + '/' + SP.teileMax(id) + (SP.voll(id) ? ' voll' : ''); };
    const q = function (x) { return document.querySelector(x); }, all = function (x) { return document.querySelectorAll(x).length; };
    const tile = function (id) { const r = t.tap('.b-grid [data-arg="' + id + '"]'); UI.halle.stop(); return r; };
    SP.resetSave();

    const falsch = ids.filter(function (id) { return SP.teileZahl(id) !== (M[id].from || [id]).length && id !== 'laser' && id !== 'flammenwerfer'; });
    ok('TE Teile = Bausteine; Laser und Flammenwerfer zählen beim Weiterbauen als eines' + (falsch.length ? ': ' + falsch.slice(0, 4).join(', ') : ''), !falsch.length && SP.teileZahl('laser') === 1 && SP.teileZahl('flammenwerfer') === 1);
    const probe = ids.filter(function (id, i) { return i % 23 === 0 || M[id].einzel; }), luege = probe.filter(function (id) { return SP.voll(id) === ids.some(function (x) { return !!SP.fusionOf(id, x); }); });
    ok('TE voll heißt genau: Keine Waffe verbindet sich mehr mit ihr' + (luege.length ? ': ' + luege.join(', ') : ''), !luege.length && probe.some(SP.voll) && !probe.every(SP.voll));
    const w1 = [VOLL, FROST, 'schwarzesonne', 'fenrisrudel', 'kaleidoskop', 'blase'].map(z).join(); SP.learn('stundenschlag');
    ok('TE Obergrenze: vier, mit Suchdrohnen fünf, Endboss-Beute fünf oder sechs; ein unbekanntes Signaturrezept bleibt unverraten [' + w1 + ']', w1 === '4/4 voll,4/5,5/5 voll,6/6 voll,5/5,1/4' && z('kaleidoskop') === '5/6');
    const summe = function (a, b) { const x = SP.zuViele(a, b); return x ? x.n + '/' + x.max + (x.drohne ? 'd' : '') : ''; };
    const s1 = [summe('kugelhagel', 'eis_stoss'), summe(FROST, 'streu'), summe(FROST, 'drohne'), summe('kanone', 'gewehr'), summe('flamme', 'eis'), summe('kugelhagel', 'eis')].join();
    ok('TE Grund „zu viele Teile" nur, wenn es an der Summe liegt [' + s1 + ']', s1 === '5/4,5/5d,,,,');

    /* Werkbank */
    const s = SP.save; s.recipes = {}; s.inv = {}; ['blase:1', VOLL + ':1', 'kugelhagel:1', 'eis_stoss:1'].forEach(function (k) { s.inv[k] = 1; }); s.slots = s.slots.map(function (x, i) { return i ? null : 'blase:1'; }); SP.fixSlots();
    bench.set(null, null); UI.ws.select(null); UI.show('menu'); UI.show('werkstatt'); UI.wsTab('werkbank');
    const feld = function (id) { return q('.b-grid [data-arg="' + id + '"] .t-teile'); };
    ok('TE jede Kachel nennt ihre Teile, die volle ist schon vor der Wahl zu erkennen', all('.b-grid .tile') === all('.b-grid .t-teile') && all('.b-grid .t-teile.voll') === 1 && !!q('.b-grid [data-arg="' + VOLL + '"] .voll') && /4\/4/.test(feld(VOLL).textContent) && /3\/4/.test(feld('kugelhagel').textContent) && all('.b-grid .nix') === 0);
    tile(VOLL); const was = JSON.stringify([s.tried, s.used, s.inv, s.credits]), a1 = all('.b-grid .tile.nix') === all('.b-grid .tile') - 1 && all('.b-out.s-bad') === 1 && /4\/4/.test(q('.b-msg').textContent);
    const a2 = tile('blase') && tile('eis') && all('.b-out.s-bad') === 1 && /4\/4/.test(q('.b-msg').textContent) && JSON.stringify([s.tried, s.used, s.inv, s.credits]) === was;
    ok('TE volle Waffe gewählt: alle Partner sind gesperrt, Antippen zählt nicht als Versuch', a1 && a2 && SP.act.research('blase', VOLL).why === 'voll' && JSON.stringify([s.tried, s.used, s.inv, s.credits]) === was);
    bench.set(null, null); UI.render(); tile('blase'); const a3 = all('.b-grid .tile.nix') === 1; tile(VOLL);
    ok('TE auch umgekehrt; zweimal dieselbe volle Waffe bleibt die nächste Stufe', a3 && all('.b-out.s-bad') === 1 && !Object.keys(s.tried).length && (bench.set(VOLL, null), UI.render(), tile(VOLL)) && bench.state().lvl === 2 && all('.b-out.s-known') === 1);
    bench.set('kugelhagel', null); UI.render(); const vor = all('.b-grid .tile.nix'); tile('eis_stoss');
    ok('TE 3 + 2: vorher kein Hinweis außer an der vollen, danach zählt es als Versuch und nennt die Summe', vor === 1 && /5\D+4/.test(q('.b-msg').textContent) && SP.pairState('eis_stoss', 'kugelhagel') === 'nix' && Object.keys(s.tried).length === 1);

    bench.set(null, null); bench.shop('waffen'); UI.ws.select(null); UI.wsTab('lager'); SP.importSave(keep); UI.show('menu');
  });
})();
