/* Selbsttest „Volle Waffen": Zahl der Teile (js/model/catalog.js) und was die Werkbank dazu zeigt. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function teile(t) {
    const ok = t.ok, M = SP.MODULES, UI = SP.ui, bench = UI.bench, keep = SP.exportSave(), B = SP.BAU, ids = SP.weaponIds(), waffen = ids.filter(SP.istWaffe);
    const VOLL = 'stoss_flamme_kanone_gewehr_streu_welle', FAST = 'stoss_flamme_kanone_gewehr_streu';
    const q = function (x) { return document.querySelector(x); }, all = function (x) { return document.querySelectorAll(x).length; };
    const tile = function (id) { const r = t.tap('.b-grid [data-arg="' + id + '"]'); UI.halle.stop(); return r; };
    SP.resetSave();

    const falsch = waffen.filter(function (id) { const d = M[id]; return !d.einzel && ((d.from || [id]).filter(function (b) { return B.kerne.indexOf(b) >= 0; }).length !== 1 || (d.from || [id]).filter(function (b) { return B.elemente.indexOf(b) >= 0; }).length > 1 || d.zusatz.length > B.zusaetze || SP.teileZahl(id) > B.teile || SP.teileZahl(id) !== 1 + (d.element ? 1 : 0) + d.zusatz.length); });
    ok('TE jede Waffe hat genau einen Kern, höchstens ein Element und höchstens ' + B.zusaetze + ' Zusätze, also höchstens ' + B.teile + ' Teile' + (falsch.length ? ': ' + falsch.slice(0, 4).join(', ') : ''), !falsch.length && B.teile === 2 + B.zusaetze && waffen.length > 1400);
    const probe = waffen.filter(function (id, i) { return i % 29 === 0 || M[id].einzel || id === VOLL; }), luege = probe.filter(function (id) { return SP.voll(id) === ids.some(function (x) { return !!SP.fusionOf(id, x) || !!SP.fusionOf(x, id); }); });
    ok('TE voll heißt genau: Nichts verbindet sich mehr mit ihr; die Beute der Bosse ist es von Anfang an' + (luege.length ? ': ' + luege.join(', ') : ''), !luege.length && probe.some(SP.voll) && !probe.every(SP.voll) && waffen.every(function (id) { return !M[id].einzel || SP.voll(id); }) && SP.voll(VOLL) && !SP.voll(FAST) && SP.combine(VOLL + ':1', VOLL + ':1').id === VOLL);

    /* Werkbank */
    const s = SP.save; s.recipes = {}; s.inv = {}; ['blase:1', VOLL + ':1', FAST + ':1', 'stoss_eis:1'].forEach(function (k) { s.inv[k] = 1; }); s.slots = s.slots.map(function (x, i) { return i ? null : 'blase:1'; }); SP.fixSlots();
    bench.set(null, null); UI.ws.select(null); UI.show('menu'); UI.show('werkstatt'); UI.wsTab('werkbank');
    const feld = function (id) { return q('.b-grid [data-arg="' + id + '"] .t-teile').textContent; };
    ok('TE jede Kachel nennt ihre Teile oder ihre Art, die fertige ist schon vor der Wahl zu erkennen [' + [all('.b-grid .tile'), all('.b-grid .t-teile'), all('.b-grid .t-teile.voll'), all('.b-grid .nix'), feld(FAST), feld('streu')] + ']', all('.b-grid .tile') === all('.b-grid .t-teile') && all('.b-grid .t-teile.voll') === 1 && feld(VOLL) === 'Fully developed' && feld(FAST) === '5/6 parts' && feld('streu') === 'Shaper' && all('.b-grid .nix') === 0);
    tile(VOLL); const stand = function () { return JSON.stringify([s.recipes, s.used, s.inv, s.credits]); }, was = stand(), a1 = all('.b-grid .tile.nix') === all('.b-grid .tile') - 1 && all('.b-out.s-bad') === 1 && /fully developed/i.test(q('.b-msg').textContent);
    const a2 = tile('blase') && tile('streu') && all('.b-out.s-bad') === 1 && /fully developed/i.test(q('.b-msg').textContent) && stand() === was;
    ok('TE fertige Waffe gewählt: alle Partner sind gesperrt, Antippen ändert nichts [' + [a1, a2, stand() === was, SP.act.research('blase', VOLL).why, SP.parts().length] + ']', a1 && a2 && !SP.act.research('blase', VOLL).ok && stand() === was);
    bench.set(null, null); UI.render(); tile('blase'); const a3 = !!q('.b-grid [data-arg="' + VOLL + '"].nix'); tile(VOLL);
    ok('TE auch umgekehrt; zweimal dieselbe fertige Waffe bleibt die nächste Stufe', a3 && all('.b-out.s-bad') === 1 && (bench.set(VOLL, null), UI.render(), tile(VOLL)) && bench.state().lvl === 2 && all('.b-out.s-known') === 1);
    /* Gründe: ohne Kern, voll besetzt, heben einander auf, nichts Neues */
    const grund = function (a, b) { const v = SP.verbinde(a, b); return v.id || v.why; }, g = [grund('licht', 'kanone'), grund('streu', 'gewehr'), grund('stoss_kanone_gewehr_streu_welle', 'drohne'), grund('blase_lader', 'mini'), grund('blase_streu', 'streu'), grund('laser', 'rail'), grund('schwarzesonne', 'streu')].join();
    const ruhe = stand(); bench.set('licht', null); UI.render(); tile('kanone'); const kern = q('.b-msg').textContent;
    ok('TE jeder Grund ist eindeutig, und die Werkbank sagt, dass ein Kern fehlt [' + [g, kern, all('.b-act .btn:not(:disabled)'), stand() === ruhe] + ']', g === 'kern,kern,platz,nie,nichts,nichts,voll' && /needs a core/.test(kern) && all('.b-act .btn:not(:disabled)') === 0 && stand() === ruhe);

    bench.set(null, null); bench.shop('waffen'); UI.ws.select(null); UI.wsTab('lager'); SP.importSave(keep); UI.show('menu');
  });
})();
