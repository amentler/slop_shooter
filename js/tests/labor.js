/* Selbsttest „Forschungslabor" (?selftest=1): Zutaten der Werkbank, kostenloses Probieren, Bauen mit und ohne eigene Waffen,
   Schutz höherer und ausgerüsteter Waffen, kein Gewinn, Filter, Suche und mehrere Hundert Zutaten. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, tap = t.tap, act = SP.act, UI = SP.ui, n = SP.invCount, keep = SP.exportSave(), M = SP.MODULES, bench = UI.bench;
    const q = function (x) { return document.querySelector(x); }, all = function (x) { return document.querySelectorAll(x).length; };
    const tile = function (id) { const r = tap('.b-grid [data-arg="' + id + '"]'); UI.halle.stop(); return r; };
    const set = function (inv, slots, had, cr) {
      SP.resetSave(); const s = SP.save; s.inv = inv; s.slots = s.slots.map(function (x, i) { return slots && slots[i] || null; }); s.credits = cr === undefined ? 90000 : cr;
      s.completed = { 0: 1, 1: 1, 2: 1 }; s.recipes = {}; (had || []).forEach(function (id) { s.had[id] = 1; SP.learn(id); }); SP.fixSlots();
      bench.set(null, null); UI.ws.select(null); UI.show('menu'); UI.show('werkstatt'); UI.wsTab('lager'); UI.wsTab('werkbank'); return s;
    };
    const besitz = function () { const s = SP.save; return JSON.stringify([s.inv, s.ups, s.slots, s.credits, s.bought]); };
    const roh = Object.keys(M).filter(function (id) { return !M[id].from; });
    /* zwei Partner für „strahl": einer verbindet sich, einer nicht (aus den Regeln gesucht, damit neue Kombinationen den Test nicht brechen) */
    let nixA = '', nixB = '';
    roh.some(function (a) { return roh.some(function (b) { if (a < b && !SP.fusionOf(a, b)) { nixA = a; nixB = b; return true; } return false; }); });

    /* Zutaten: je Waffe eine Kachel, auch Verkauftes, Verbrauchtes und nie Gebautes */
    let s = set({ 'blase:1': 1, 'gewehr:2': 1, 'gewehr:1': 2 }, ['blase:1'], ['laser']); SP.learn('photon'); UI.render();
    ok('L Zutaten sind alle Bausteine, die der Händler führt, alles je Besessene samt Bausteinen und jedes bekannte Rezept, je Waffe eine Kachel ohne Stufe; Vorhandenes trägt die Anzahl', SP.parts().sort().join() === roh.filter(function (id) { return M[id].unlock <= SP.completedCount(); }).concat(['laser', 'photon']).sort().join() && all('.b-grid .tile') === SP.parts().length && all('.b-grid .t-lv') === 0 && q('.b-grid [data-arg="gewehr"] .t-n').textContent === '×3' && !q('.b-grid [data-arg="laser"] .t-n'));
    SP.invAdd('streu', 1, 1); act.sell('streu:1', 1); const weg = !n('streu:1') && SP.isPart('streu');
    const alt = JSON.parse(SP.exportSave()), innen = alt.save || alt; innen.inv = { 'blase:1': 1, 'puls:3': 1 }; delete innen.had; delete innen.tried; delete innen.used;
    ok('L Verkauftes bleibt Zutat; ein alter Spielstand füllt sich aus Lager und Rezeptbuch', weg && SP.importSave(JSON.stringify(alt)) && ['blase', 'puls', 'photon'].every(SP.isPart));

    /* Probieren: kostenlos, ohne die Waffen zu besitzen */
    s = set({ 'blase:1': 1 }, ['blase:1'], ['laser', 'gewehr'], 0); const w0 = besitz();
    const p1 = tile('laser') && tile('gewehr') && SP.knows('rail') && besitz() === w0 && all('.b-out.s-known') === 1 && all('.bench .peek') === 1 && !!q('.b-grid [data-arg="rail"]');
    const w1 = p1 && tap('[data-act="benchOn"]') && bench.state().wege === 1 && tap('[data-act="benchBack"]') && bench.state().a === 'laser' && bench.state().b === 'gewehr' && !bench.state().wege && !q('[data-act="benchBack"]');
    ok('L Zurück bringt die vorige Kombination, Weiterforschen ändert den Besitz nicht', w1 && besitz() === w0);
    ok('L Probieren kostet und verbraucht nichts, entdeckt das Rezept, zeigt den Probeschuss, und das Ergebnis ist sofort Zutat', p1 && tap('[data-act="benchOn"]') && bench.state().a === 'rail' && !bench.state().b);
    const gut = roh.filter(function (id) { return id !== nixA && id !== nixB && SP.fusionOf(nixA, id); })[0];
    s = set({ 'blase:1': 1 }, ['blase:1'], [nixA, nixB, gut]); tile(nixA);
    const bild = function (id) { const e = q('.b-grid [data-arg="' + id + '"]'); return e.className + '|' + e.title.slice(-12).replace(/^.*?(doesn't work|)$/, '$1') + !!e.querySelector('.t-weiss'); }, vor = bild(nixB) === bild(gut);
    const r1 = tile(nixB) && q('.b-msg').textContent === 'Combination not possible' && all('.b-act .btn:not(:disabled)') === 0 && bench.state().a === nixA && bild(nixB).indexOf('doesn\'t work') > 0;
    const r2 = SP.importSave(SP.exportSave()) && SP.pairState(nixB, nixA) === 'nix' && SP.pairState(nixA, gut) === '';
    ok('L Unprobiertes verrät nichts; vergeblich Probiertes bleibt erkennbar, auch nach dem Laden; der nächste Tipp probiert den nächsten Partner', vor && r1 && r2 && tile(gut) && SP.knows(SP.fusionOf(nixA, gut)) && bench.state().b === gut);

    /* Bauen */
    s = set({ 'blase:1': 1, 'laser:2': 1 }, ['blase:1'], ['gewehr']); tile('laser'); tile('gewehr'); const lvl0 = bench.state().lvl;
    const b1 = lvl0 === 2 && tap('[data-act="benchLow"]') && bench.state().lvl === 1 && !/Uses up/.test(q('.b-msg').textContent) && tap('[data-act="benchGo"]'); UI.halle.stop();
    ok('L Eigene Stufe 2 wird vorgeschlagen; Stufe 1 lässt die höhere Waffe unberührt und kauft beide Zutaten', b1 && n('rail:1') === 1 && n('laser:2') === 1 && s.credits < 90000 && all('.fit.gross') === 1);
    ok('L Rücknahme erstattet den Preis, beide Zutaten liegen wieder auf', tap('.fit [data-act="fitUndo"]') && s.credits === 90000 && n('rail:1') === 0 && bench.state().a === 'laser' && bench.state().b === 'gewehr');
    s = set({ 'blase:1': 1, 'laser:1': 1, 'gewehr:1': 1 }, ['blase:1', 'laser:1'], []); tile('laser'); tile('gewehr');
    const e1 = !/on ship/.test(q('.b-msg').textContent) && SP.labQuote('laser', 'gewehr', 1).price > 0 && tap('[data-act="benchAuch"]') && /on ship/.test(q('.b-msg').textContent) && tap('[data-act="benchGo"]'); UI.halle.stop();
    ok('L Ausgerüstetes wird erst nach ausdrücklicher Wahl verbraucht, das Ergebnis sitzt dann in seiner Fassung', e1 && s.slots[1] === 'rail:1' && s.credits === 90000 && !n('laser:1') && !n('gewehr:1'));
    s = set({ 'blase:1': 1, 'laser:1:2:1': 1, 'laser:1': 1, 'gewehr:1:0:1': 1 }, ['blase:1'], []); tile('laser'); tile('gewehr'); tap('[data-act="benchGo"]'); UI.halle.stop();
    ok('L Exemplare ohne Upgrades gehen zuerst, eingebaute Upgrades bleiben erhalten', n('rail:1') === 1 && n('laser:1:2:1') === 1 && !n('laser:1') && s.ups.crit === 1 && s.credits === 90000);
    s = set({ 'blase:1': 1, 'laser:1': 2 }, ['blase:1'], []); tile('laser'); tile('laser'); const g1 = bench.state().lvl === 2 && tap('[data-act="benchGo"]'); UI.halle.stop();
    ok('L Zweimal dieselbe Zutat ist die nächste Stufe', g1 && n('laser:2') === 1 && !n('laser:1') && s.credits === 90000);
    s = set({ 'blase:1': 1 }, ['blase:1'], ['laser', 'gewehr'], 0); tile('laser'); tile('gewehr');
    ok('L Ohne Geld ist das Rezept entdeckt, der Bauknopf aus und der fehlende Betrag genannt', SP.knows('rail') && !tap('[data-act="benchGo"]') && /short/.test(q('.b-msg').textContent) && act.labBuild('laser', 'gewehr', 1).why === 'credits' && !n('rail:1'));
    ok('L Gebaut und erforscht wird nur mit bekannten Zutaten', !SP.isPart('explosiv') && !!SP.fusionOf('laser', 'explosiv') && act.labBuild('laser', 'explosiv', 1).why === 'none' && act.research('laser', 'explosiv').why === 'none');

    /* Kein Schlupfloch: jede Fusion, mit und ohne eigene Zutaten, auf drei Stufen */
    let gewinn = '', zahl = 0;
    s.completed = {}; SP.LEVELS.forEach(function (m) { s.completed[m.id] = 1; }); s.credits = 1e7;
    Object.keys(M).filter(function (id) { return M[id].from; }).forEach(function (id, i) {
      const r = SP.fusionRoutes(id)[0];
      s.inv = { 'blase:1': 5 }; if (i % 3) s.inv[r[0] + ':1'] = 1; if (i % 3 > 1) s.inv[r[1] + ':2'] = 2;
      [1, 2, 3].forEach(function (l) {
        const x = SP.labQuote(r[0], r[1], l, true); if (!x.ok) return; zahl++;
        if (SP.sellValue(id + ':' + l) > x.price + x.uses.reduce(function (m, y) { return m + y.n * SP.sellValue(y.key); }, 0)) gewinn = id + ':' + l;
      });
    });
    ok('L Bauen und Verkaufen bringt bei keiner Fusion Gewinn (' + zahl + ' Angebote' + (gewinn ? ', ' + gewinn : '') + ')', !gewinn && zahl > 100);

    /* Alles bekannt: Filter, Suche, Nachladen beim Rollen */
    const alles = Object.keys(M); s = set({ 'blase:1': 1 }, ['blase:1'], alles); const erst = all('.b-grid .tile');
    const suche = function (x) { const f = q('#b-such'); f.value = x; f.dispatchEvent(new Event('input', { bubbles: true })); return all('.b-grid .tile'); };
    const z = q('.b-scroll.zutaten'); z.style.cssText = 'flex:none;height:200px'; z.scrollTop = 1e6; z.dispatchEvent(new Event('scroll')); const dann = all('.b-grid .tile');
    ok('L Mehrere Hundert Zutaten: zuerst ein Teil, beim Rollen mehr', SP.parts().length === alles.length && erst < alles.length && dann > erst);
    const wort = M.rail.name.replace(/\u00ad/g, ''), f1 = suche(wort.toUpperCase()); UI.render();
    const f2 = f1 >= 1 && f1 < 40 && all('.b-grid .tile') === f1 && !!q('.b-grid [data-arg="rail"]') && q('#b-such').value.length === wort.length, f3 = suche('gibtsnicht') === 0 && !!q('.b-leer');
    suche(''); tap('[data-act="benchArt"][data-arg="roh"]');
    ok('L Suche und Filter nach Art zeigen nur Passendes und bleiben beim Zeichnen stehen', f2 && f3 && all('.b-grid .tile') === roh.filter(function (id) { return M[id].art === 'roh'; }).length && tap('[data-act="benchArt"][data-arg=""]') && all('.b-grid .tile') === erst);
    tile('streu'); tile('laser'); const reihe = [].map.call(document.querySelectorAll('.b-grid .tile'), function (e) { return e.dataset.arg; }), i0 = reihe.indexOf('laser'); UI.wsTab('lager'); UI.wsTab('werkbank');
    ok('L Beim Probieren rückt nichts; beim nächsten Öffnen stehen die zuletzt benutzten Zutaten vorn', i0 > 1 && q('.b-grid .tile').dataset.arg === SP.save.used[0] && ['laser', 'streu'].indexOf(SP.save.used[0]) >= 0);

    /* Station: Forschen geht, Bauen nur aus dem Lager; gesperrte Knöpfe nennen den Grund überall gleich */
    const offen = SP.shopOpen, gruende = function () { return [].map.call(document.querySelectorAll('#ws-detail .node:disabled small, #ws-detail .rn-h:disabled small'), function (e) { return e.textContent; }).filter(function (x) { return x && !/\d{3}/.test(x); }).join(); };
    s = set({ 'blase:1': 1, 'lader:1': 1, 'welle:1': 1 }, ['blase:1'], ['laser', 'gewehr']); SP.shopOpen = function () { return false; }; UI.render();
    const st1 = tile('laser') && tile('gewehr') && SP.knows('rail') && q('[data-act="benchGo"]').disabled && q('[data-act="benchGo"]').textContent === 'Trader closed';
    bench.set(null, null); UI.render(); const st2 = tile('lader') && tile('welle') && !q('[data-act="benchGo"]').disabled && tap('[data-act="benchGo"]') && n('welle_lader:1') === 1 && s.credits === 90000;
    UI.fit.close(); UI.halle.stop(); UI.wsTab('lager'); tap('.dock-bay .sock[data-arg="0"]'); const st3 = gruende();
    SP.shopOpen = offen; s.credits = 0; UI.render(); const st4 = gruende(); UI.ws.select(null); tap('.p-lager .tile[data-arg="welle_lader:1"]'); const st5 = gruende();
    ok('L Station: Forschen geht, Bauen nur aus dem Lager', st1 && st2);
    ok('L Gesperrte Knöpfe im Waffenblatt: „Händler zu", „zu wenig Geld", „erst einbauen" [' + [st3, st4, st5].join(' | ') + ']', st3 === 'Trader closed,Trader closed,Trader closed,Trader closed' && st4 === 'can\'t afford,can\'t afford,can\'t afford,can\'t afford' && /install first/.test(st5));

    s = set({ 'blase:1': 1 }, ['blase:1'], []); SP.learn('laser'); s.completed = {}; UI.render(); tile('laser'); tile('gewehr');
    ok('L Gesperrtes nennt die Zutat, die fehlt, und ihre Mission', new RegExp(M.strahl.name + ' is sold by the trader from mission ' + (M.strahl.unlock + 1)).test(q('.b-msg').textContent));

    bench.set(null, null); bench.shop('waffen'); UI.ws.select(null); UI.wsTab('lager'); SP.importSave(keep); UI.show('menu');
  });
})();
