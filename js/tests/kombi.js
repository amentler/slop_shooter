/* Selbsttest „Zutaten verschiedener Stufe" (?selftest=1): die beiden Paare, die der Auftraggeber gemeldet hat, in den Stufen
   1/1, 1/2 und 2/1, dazu Preis, Verbrauch, Rücknahme, zu wenig Geld, gleiche Waffen und kein Gewinn. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function kombi(t) {
    const ok = t.ok, tap = t.tap, act = SP.act, UI = SP.ui, n = SP.invCount, keep = SP.exportSave(), M = SP.MODULES;
    const all = function (q) { return document.querySelectorAll(q).length; };
    const id = function (name) { return Object.keys(M).filter(function (x) { return M[x].name.replace(/\u00ad/g, '') === name; })[0]; };
    const set = function (inv, slot, cr) {
      SP.resetSave(); const s = SP.save; s.inv = inv; s.slots = s.slots.map(function () { return null; }); s.slots[0] = slot || null; s.credits = cr === undefined ? 90000 : cr;
      s.completed = { 0: 1, 1: 1, 2: 1 }; s.recipes = {}; SP.fixSlots(); UI.ws.select(null); UI.show('menu'); UI.show('werkstatt'); UI.wsTab('lager'); return s;
    };
    const snap = function () { return JSON.stringify([SP.save.inv, SP.save.ups, SP.save.slots, SP.save.credits, SP.save.bought]); };
    [['Seeker Fire Rocket', 'Weaver'], ['Orb Cannon', 'Weaver']].forEach(function (names) {
      const a = id(names[0]), b = id(names[1]), f = a && b && SP.fusionOf(a, b);
      [[1, 1], [1, 2], [2, 1]].forEach(function (l) {
        const ka = a + ':' + l[0], kb = b + ':' + l[1], inv = function () { const o = { 'blase:1': 1 }; o[ka] = 1; o[kb] = 1; return o; }, hi = Math.max(l[0], l[1]), oben = l[0] > l[1] ? ka : kb, unten = l[0] > l[1] ? kb : ka;
        let s = set(inv(), 'blase:1'); const w = snap(), o = SP.mixOptions(ka, kb), c0 = s.credits;
        let r = act.craft(ka, kb), gut = !!f && r.ok && r.key === f + ':' + hi && r.fresh && SP.knows(f) && n(ka) === 0 && n(kb) === 0 && s.credits === c0 - o[0].q.price && (hi === 1 ? o[0].q.price === 0 : o[0].q.price > 0);
        gut = gut && act.undo().ok && snap() === w;   // die Rücknahme erstattet auch, was dazugekauft wurde
        if (hi > 1) {
          s = set(inv(), 'blase:1'); r = act.craft(ka, kb, -1, 1);
          gut = gut && r.ok && r.key === f + ':1' && n(oben) === 1 && n(unten) === 0 && r.price > 0 && o.length === 2;
          s = set(inv(), 'blase:1', 0); r = act.craft(ka, kb);
          gut = gut && !r.ok && r.why === 'credits' && r.price > 0 && SP.knows(f) && n(ka) === 1 && n(kb) === 1 && s.credits === 0;
        }
        /* über die Oberfläche: im Lager und an der Werkbank */
        set(inv(), 'blase:1');
        const u1 = tap('.p-lager .tile[data-arg="' + ka + '"]') && tap('#ws-detail [data-act="combine"]') && tap('.p-lager .tile[data-arg="' + kb + '"]'); UI.halle.stop();
        const u2 = hi === 1 || (all('.detail.kombi.wahl [data-act="mixGo"]') === 2 && SP.knows(f) && tap('.detail.kombi.wahl .btn.pri')); UI.halle.stop();
        const u3 = n(f + ':' + hi) === 1 && all('.fit.gross') === 1;
        set(inv(), ka); UI.bench.set(ka, kb); UI.wsTab('werkbank');   // eine Zutat steckt im Schiff
        const v1 = tap('[data-act="benchTry"]') && SP.knows(f); UI.halle.stop(); const v2 = tap('[data-act="benchAuch"]') && UI.bench.state().lvl === hi && tap('[data-act="benchGo"]'); UI.halle.stop();
        ok('U ' + names.join(' + ') + ', Stufe ' + l.join(' und ') + ': geht, mit Preis, Rücknahme und Entdeckung ohne Geld, im Lager und an der Werkbank', gut && u1 && u2 && u3 && v1 && v2 && n(f + ':' + hi) === 1 && SP.save.slots[0] === f + ':' + hi);
      });
    });
    let s = set({ 'blase:1': 1, 'laser:1': 1, 'laser:3': 1 }, 'blase:1');
    let o = SP.mixOptions('laser:1', 'laser:3'), r = act.craft('laser:1', 'laser:3');
    const g1 = o.length === 2 && r.ok && r.key === 'laser:4' && r.price > 0 && !n('laser:1') && !n('laser:3');
    s = set({ 'blase:1': 1, 'laser:1': 1, 'laser:3': 1 }, 'blase:1'); r = act.craft('laser:3', 'laser:1', -1, 2);
    ok('U zwei gleiche Waffen verschiedener Stufe: höher ergänzen oder die niedrige verdoppeln, die höhere bleibt', g1 && r.ok && r.key === 'laser:2' && n('laser:3') === 1 && !n('laser:1'));
    s = set({ 'blase:1': 1, 'blase_lader:1:1:1': 1, 'welle:2:0:2': 1, 'welle:1': 1 }, 'blase_lader:1:1:1'); o = SP.mixOptions('blase_lader:1:1:1', 'welle:2:0:2'); r = act.craft('blase_lader:1:1:1', 'welle:2:0:2');
    ok('U Upgrades beider Zutaten kommen ins Lager, das Ergebnis sitzt in der Fassung, freie Zutaten ersetzen den Kauf', r.ok && s.ups.rate === 1 && s.ups.crit === 3 && s.slots[0] === 'blase_welle_lader:2' && n('welle:1') === 1 && o[1].q.price === 0 && o[1].q.uses.length === 2);
    let gewinn = '';
    [['blase_lader', 'welle'], ['laser', 'gewehr'], ['strahl', 'gewehr'], ['blase', 'streu'], ['laser', 'laser']].forEach(function (p) {
      [[1, 2], [2, 1], [1, 3], [3, 2]].forEach(function (l) {
        const a = p[0] + ':' + l[0], b = p[1] + ':' + l[1], inv = { 'blase:1': 9 }; inv[a] = 1; inv[b] = 1; set(inv, null, 1e6); const vor = {}; Object.keys(SP.save.inv).forEach(function (k) { vor[k] = SP.save.inv[k]; });
        SP.mixOptions(a, b).forEach(function (x) { if (!x.q.ok) return; const weg = x.q.uses.reduce(function (m, u) { return m + u.n * SP.sellValue(u.key); }, 0); if (SP.sellValue(x.key) > weg + x.q.price) gewinn = a + '+' + b; });
      });
    });
    ok('U Bauen und Verkaufen bringt nie Gewinn' + (gewinn ? ' (' + gewinn + ')' : ''), !gewinn);
    UI.bench.set(null, null); UI.bench.shop('waffen'); UI.ws.select(null); UI.wsTab('lager'); SP.importSave(keep); UI.show('menu');
  });
})();
