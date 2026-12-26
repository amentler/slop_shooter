/* Selbsttest „nichts springt" (?selftest=1): Kaufen, Verkaufen, Aufrüsten, Einbauen, Zerlegen, Schließen und die Rückkehr vom
   Schießstand lassen Reiter, Bereich, Filter und Rollhöhe der Werkstatt stehen. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const UI = SP.ui, tap = t.tap, keep = SP.exportSave(), n = SP.invCount;
    const q = function (x) { return document.querySelector(x); }, all = function (x) { return document.querySelectorAll(x).length; };
    const css = document.createElement('style'); css.textContent = '.dock-pane.on .b-scroll, .dock-pane.p-lager.on { flex: none !important; height: 130px !important; }'; document.head.appendChild(css);   // damit es überall etwas zu rollen gibt
    const roll = function () { return q('.dock-pane.on .b-scroll') || q('.dock-pane.on'); };
    const wo = function () { const b = UI.bench.state(); return [UI.ws.tab(), UI.ws.layer(), b.shop, b.mit, all('.regal.zu') && q('.regal').className, Math.round(roll().scrollTop)].join('/'); };
    const start = function (tab) {
      SP.resetSave(); const s = SP.save;
      s.credits = 500000; s.completed = { 0: 1, 1: 1, 2: 1 }; s.ups = { rate: 3, crit: 3 };
      s.inv = {}; Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from; }).forEach(function (id) { s.inv[id + ':1'] = 3; }); s.inv['blase_streu:1'] = 1; s.inv['blase_kanone:1'] = 1;
      s.recipes = {}; SP.recipeList().slice(0, 24).forEach(function (id) { s.recipes[id] = 1; });
      s.slots = s.slots.map(function () { return null; }); s.slots[0] = 'blase:1'; SP.fixSlots();
      UI.ws.select(null); UI.show('menu'); UI.show('werkstatt'); UI.wsTab(tab); return s;
    };
    /* pre = Schritte bis zur Aktion (danach wird gerollt), act = die Aktion, geprüft = ihre Wirkung */
    const steht = function (name, tab, pre, act, wirkt) {
      const s = start(tab), a0 = pre(s), r = roll(); r.scrollTop = 37; const vor = wo(), a1 = act(s), ok = a0 !== false && a1 !== false && wirkt(s), nach = wo();
      t.ok('N ' + name + ': Reiter, Bereich, Filter und Rollhöhe bleiben' + (vor === nach ? '' : ' (' + vor + ' → ' + nach + ')'), ok && vor === nach && /37$/.test(vor));
    };
    let id = '', at = -1;
    const platz = function (x) { return [].slice.call(document.querySelectorAll('.recs .tile')).findIndex(function (e) { return e.dataset.arg === x; }); };
    steht('Neues Rezept kaufen', 'rezepte', function () { const l = document.querySelectorAll('.recs .tile'); id = l[2].dataset.arg; at = 2; return tap('.recs .tile[data-arg="' + id + '"]'); },
      function () { return tap('[data-act="buyRecipe"]'); }, function () { return SP.knows(id) && platz(id) === at && all('.tile.da.sel') === 1 && all('.b-da') === 1 && all('[data-act="showRecipe"]') === 1; });
    t.ok('N Vom gekauften Rezept führt nur der Knopf zu „Meine Rezepte"', tap('[data-act="showRecipe"]') && UI.bench.state().shop === 'meine' && UI.bench.state().pick.id === id && (UI.wsTab('rezepte'), platz(id) < 0));
    steht('Rezept im Schießstand kaufen', 'rezepte', function () { id = q('.recs .tile').dataset.arg; return UI.range.show(id + ':1'); }, function () { return tap('[data-act="rangeRecipe"]'); }, function () { return SP.knows(id) && !UI.range.open(); });
    steht('Rückkehr vom Schießstand', 'meine', function () { return tap('.recs .tile') && UI.range.show(UI.bench.state().pick.id + ':1'); }, function () { return tap('[data-act="rangeClose"]'); }, function () { return !UI.range.open() && !!UI.bench.state().pick; });
    steht('Waffe kaufen', 'waffen', function () { return tap('[data-act="pickBase"][data-arg="kanone"]'); }, function () { return tap('.b-pick [data-act="buyW"]'); }, function () { return n('kanone:1') === 4; });
    steht('Blatt schließen', 'waffen', function () { return tap('[data-act="pickBase"][data-arg="kanone"]'); }, function () { return tap('.b-pick .x'); }, function () { return !q('.b-pick'); });
    steht('Gerät kaufen', 'geraete', function () { UI.wsTab('haendler'); UI.bench.shop('geraete'); UI.render(); return tap('.gears .tile:not(.none)'); }, function () { return tap('[data-act="gearBuy"]'); }, function (s) { return Object.keys(s.gear).length > 0; });
    steht('Verkaufen', 'verkauf', function () { return tap('[data-act="sellTile"][data-arg="w|kanone:1"]'); }, function () { return tap('[data-act="sellGo"]'); }, function () { return n('kanone:1') === 2; });
    steht('Rezept bauen und Ergebnis schließen, Filter gesetzt', 'meine', function () {
      const m = q('#mit'); m.value = m.options[1].value; m.dispatchEvent(new Event('change', { bubbles: true })); return !!UI.bench.state().mit && tap('.recs .tile:not(.none)');
    }, function () { const a = tap('[data-act="pickBuild"]'); UI.halle.stop(); return a && tap('.fit [data-act="fitStore"]'); }, function () { return !q('.fit') && SP.save.neu.length > 0; });
    steht('Gebautes vom Händler aus einbauen', 'meine', function () { return tap('.recs .tile:not(.none)'); }, function () {
      const a = tap('[data-act="pickBuild"]'); UI.halle.stop(); const b = tap('.fit .btn.pri[data-act="fitInto"]') && /Installed/.test(q('.fit').textContent) && all('.fit [data-act="fitUndo"]') === 1; return a && b && tap('[data-act="fitDone"]');
    }, function (s) { return !q('.fit') && s.slots.filter(Boolean).length === 2; });
    steht('An der Werkbank kombinieren und einbauen', 'werkbank', function () { UI.bench.set('blase_kanone:1', 'blase_kanone:1'); UI.render(); return true; }, function () {
      const a = tap('[data-act="benchGo"]'); UI.halle.stop(); return a && tap('.fit .btn.pri[data-act="fitInto"]') && tap('[data-act="fitDone"]');
    }, function (s) { return s.slots.indexOf('blase_kanone:2') >= 0; });
    steht('An der Werkbank probieren', 'werkbank', function () { UI.bench.set('blase', null); UI.render(); return true; }, function () { const r = tap('.b-grid [data-arg="streu"]'); UI.halle.stop(); return r; }, function () { return UI.bench.state().b === 'streu'; });
    steht('Im Lager aufrüsten', 'lager', function () { return tap('.p-lager .tile[data-arg="blase_kanone:1"]'); }, function () { return tap('#ws-detail [data-act="raiseW"]'); }, function () { return n('blase_kanone:2') === 1; });
    steht('Im Lager Feuerrate einbauen', 'lager', function () { return tap('.p-lager .tile[data-arg="blase_kanone:1"]'); }, function () { return tap('#ws-detail [data-act="upAdd"][data-arg^="rate|"]'); }, function () { return n('blase_kanone:1') === 0; });
    steht('Im Lager zerlegen', 'lager', function () { return tap('.p-lager .tile[data-arg="blase_streu:1"]'); }, function () { return tap('#ws-detail [data-act="unfuse"]'); }, function () { return n('blase_streu:1') === 0; });
    steht('Aus dem Lager einbauen', 'lager', function () { return tap('.p-lager .tile[data-arg="blase_kanone:1"]'); }, function () { return tap('#ws-detail [data-act="equipW"]'); }, function (s) { return s.slots.indexOf('blase_kanone:1') >= 0; });
    css.remove(); UI.bench.set(null, null); UI.bench.shop('waffen'); UI.ws.select(null); UI.wsTab('lager'); SP.importSave(keep); UI.show('menu');
  });
})();
