/* Selbsttest vom Bauen zum Einbauen (?selftest=1): Ergebnis in freier, voller und schon belegter Fassung, Schiff mit einem Platz,
   leichte Fassung, Kanzel, Rücknahme, Marke „Neu", Kombinieren in zwei Tipps und Abbruch mittendrin. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function einbau(t) {
    const ok = t.ok, tap = t.tap, act = SP.act, UI = SP.ui, CO = SP.CO_SLOT, n = SP.invCount;
    const all = function (q) { return document.querySelectorAll(q).length; }, txt = function (q) { const e = document.querySelector(q); return e ? e.textContent : ''; };
    const set = function (inv, slots, ship) {
      SP.resetSave(); const s = SP.save;
      if (ship) { SP.newShip(ship); s.ship = ship; }
      s.inv = inv; s.neu = []; s.recipes = {}; s.slots = []; for (let i = 0; i <= CO; i++) s.slots.push(slots[i] || null);
      UI.ws.select(null); UI.show('werkstatt'); UI.wsTab('lager');
      return s;
    };
    const slots = function () { return SP.save.slots.map(function (x) { return x || '-'; }).join(); };
    const tile = function (k) { return tap('.p-lager .tile[data-arg="' + k + '"]'); };
    const total = function () { let a = 0; Object.keys(SP.save.inv).forEach(function (k) { a += SP.save.inv[k] * SP.MODULES[SP.parseKey(k).id].price || 0; }); return a; };

    /* freie Fassung: Waffe, „Kombinieren", zweite Waffe, „Einbauen" */
    set({ 'blase:1': 1, 'laser:1': 1, 'gewehr:1': 1 }, ['blase:1']);
    const a1 = tile('laser:1') && tap('[data-act="combine"]') && all('.detail.kombi') === 1 && n('laser:1') === 1 && tile('gewehr:1');
    const a2 = all('.fit.fresh') === 1 && n('rail:1') === 1 && SP.freeCount('rail:1') === 1 && all('.fit .btn.pri[data-act="fitInto"]') === 1;
    ok('B freie Fassung: vier Tipps vom Lager bis eingebaut, danach ist die Waffe am Schiff gewählt', a1 && a2 && tap('.fit .btn.pri') && slots().indexOf('blase:1,rail:1,-') === 0 && all('.fit') === 0 && all('.sock.sel[data-arg="1"]') === 1 && all('[data-act="raiseW"]') === 1);
    ok('B Rücknahme: erst der Einbau, dann das Kombinieren', tap('.fit-u [data-act="fitUndo"]') && slots().indexOf('blase:1,-,-') === 0 && n('rail:1') === 1 && all('.fit') === 1 &&
      tap('.fit [data-act="fitUndo"]') && n('rail:1') === 0 && n('laser:1') === 1 && n('gewehr:1') === 1 && SP.knows('rail') && all('.fit') === 0 && !act.undo().ok);

    /* alles belegt: Tausch mit einem Tipp, die alte Waffe bleibt */
    set({ 'blase:1': 1, 'streu:1': 1, 'blase_kanone:1': 1, 'laser:1': 1, 'gewehr:1': 1 }, ['blase:1', 'blase_kanone:1']);
    tile('laser:1'); tap('[data-act="combine"]'); tile('gewehr:1');
    const b1 = all('.fit-s') === 2 && all('.fit .btn.pri') === 0 && all('.fit-s .arrs') === 2;
    ok('B alles belegt: jede Fassung zeigt den Unterschied als Pfeile, ein Tipp tauscht, die alte Waffe liegt im Lager', b1 && tap('.fit-s[data-arg="1"]') && slots().indexOf('blase:1,rail:1,-') === 0 && n('blase_kanone:1') === 1 && SP.freeCount('blase_kanone:1') === 1 &&
      txt('.fit-u').indexOf(SP.MODULES.blase_kanone.name + ' 1 is in storage') > 0 && tap('.fit-u [data-act="fitUndo"]') && slots().indexOf('blase:1,blase_kanone:1,-') === 0);

    /* eine Zutat war ausgerüstet */
    set({ 'blase:1': 1, 'laser:1': 2, 'gewehr:1': 1 }, ['blase:1', 'laser:1']);
    const c1 = tap('.sock[data-arg="1"]') && tap('[data-act="combine"]') && tile('gewehr:1');
    ok('B ausgerüstete Waffe kombiniert: das Ergebnis bleibt an ihrem Platz, auch wenn ein freies Exemplar da war', c1 && slots().indexOf('blase:1,rail:1,-') === 0 && n('laser:1') === 1 && SP.freeCount('laser:1') === 1 && all('.fit [data-act="fitDone"]') === 1 &&
      tap('[data-act="fitDone"]') && all('.sock.sel[data-arg="1"]') === 1);
    set({ 'blase:1': 1, 'laser:1': 1, 'gewehr:1': 1 }, ['blase:1', 'laser:1']);
    ok('B zweite Zutat am Schiff angetippt: das Ergebnis übernimmt deren Fassung', tile('gewehr:1') && tap('[data-act="combine"]') && tap('.sock[data-arg="1"]') && slots().indexOf('blase:1,rail:1,-') === 0 && n('laser:1') === 0);
    set({ 'laser:1': 1, 'strahl_gewehr:1': 1, 'blase:1': 1 }, ['laser:1', 'strahl_gewehr:1', 'blase:1']);
    let r = act.craft('laser:1', 'strahl_gewehr:1', 1);
    ok('B beide Zutaten ausgerüstet: Ergebnis in der gewählten Fassung, die andere wird gemeldet', r.ok && r.slot === 1 && r.was === 'strahl_gewehr:1' && r.leer.join() === '0' && slots().indexOf('-,rail:1,blase:1') === 0 && act.undo().ok && slots().indexOf('laser:1,strahl_gewehr:1,blase:1') === 0);

    /* ein geparktes Schiff benutzt die Zutat mit: Hinweis im Ergebnisblatt, Rücknahme gibt sie ihm zurück */
    let ps = set({ 'blase:1': 1, 'laser:1': 1, 'gewehr:1': 1 }, ['blase:1']); SP.newShip('phantom'); ps.ships.phantom.slots = ['laser:1', 'blase:1'];
    tile('laser:1'); tap('[data-act="combine"]'); tile('gewehr:1');
    ok('B geparktes Schiff verliert eine Zutat: das Ergebnisblatt nennt Schiff und Fassung', !ps.ships.phantom.slots[0] && ps.ships.phantom.slots[1] === 'blase:1' &&
      txt('.fit').indexOf('Phantom had an ingredient installed: Mount ' + (SP.mountOrder('phantom')[0] + 1) + ' is now empty there') > 0 && tap('.fit [data-act="fitUndo"]') && SP.save.ships.phantom.slots[0] === 'laser:1');

    /* Schiff mit einem Platz */
    const V = SP.SHIPS.vanguard, had = V.slots; V.slots = 1;
    try {
      set({ 'blase:1': 1, 'laser:1': 1, 'gewehr:1': 1 }, ['blase:1']);
      tile('laser:1'); tap('[data-act="combine"]'); tile('gewehr:1');
      const d1 = all('.fit-s') === 1 && tap('.fit-s') && slots().indexOf('rail:1,-') === 0 && n('blase:1') === 1;
      set({ 'laser:1': 1, 'gewehr:1': 1 }, ['laser:1']); r = act.craft('gewehr:1', 'laser:1');
      const d2 = r.slot === 0 && slots().indexOf('rail:1,-') === 0;
      set({ 'blase:1': 1, 'laser:1': 1 }, []); tile('laser:1');
      ok('B Schiff mit einem Platz: tauschen, übernehmen, direkt einbauen', d1 && d2 && tap('[data-act="equipW"]') && slots().indexOf('laser:1,-') === 0);
    } finally { V.slots = had; }

    /* leichte Fassung und Kanzel */
    const lad = Object.keys(SP.MODULES).filter(function (id) { return SP.MODULES[id].from && SP.MODULES[id].from.length === 2 && SP.MODULES[id].m.charge; })[0], w = SP.fusionRoutes(lad)[0].map(function (x) { return x + ':1'; });
    const light = [0, 1, 2, 3, 4].filter(function (i) { const m = SP.mountAt('aegis', i); return m && m.leicht; })[0], inv = { 'blase:1': 1 }; inv[w[0]] = 1; inv[w[1]] = 1;
    const at = []; at[light] = w[0]; set(inv, at, 'aegis'); if (SP.mountWhy('aegis', light, w[0])) { SP.save.slots[light] = w[1]; }
    r = act.craft(w[0], w[1], light);
    ok('B aufladendes Ergebnis passt nicht in die leichte Fassung: es liegt im Lager, die Fassung ist gesperrt', r.ok && r.slot === -1 && r.leer[0] === light && SP.freeCount(lad + ':1') === 1 && act.install(lad + ':1', light).why === 'leicht' && SP.fitDefault(lad + ':1') === 0 && act.install(lad + ':1').slot === 0);
    set({ 'blase:1': 1, 'laser:1': 1 }, ['blase:1'], 'aegis'); SP.devFit('aegis', { copilot: 1 });
    ok('B Kanzel ist ein Ziel wie jede Fassung', SP.fitPlaces('laser:1').length === 6 && act.install('laser:1', CO).ok && SP.coSlot() === 'laser:1' && act.install('laser:1', 1).why === 'none');

    /* Liegenlassen, Abbruch, Ungültiges */
    set({ 'blase:1': 1, 'welle:2': 1, 'laser:1': 1, 'gewehr:1': 1 }, ['blase:1']);
    tile('laser:1'); tap('[data-act="combine"]'); tile('gewehr:1'); const e0 = total(); UI.wsTab('geraete'); UI.show('menu'); UI.show('werkstatt'); UI.wsTab('lager');
    const e1 = n('rail:1') === 1 && all('.fit') === 0 && total() === e0 && (document.querySelector('.p-lager .tile') || { dataset: {} }).dataset.arg === 'rail:1' && all('.p-lager .tile .t-neu') === 1;
    const e2 = SP.importSave(SP.exportSave()) && SP.save.neu.join() === 'rail:1'; UI.render(); tile('rail:1'); UI.render();
    ok('B Ergebnis liegen gelassen: vorn im Lager mit Marke „Neu", auch nach dem Laden; ansehen nimmt sie weg', e1 && e2 && all('.t-neu') === 0);
    tap('[data-act="combine"]'); SP.save.inv['laser:1'] = 1; const before = JSON.stringify(SP.save.inv); UI.wsTab('haendler'); UI.wsTab('lager');
    const f1 = all('.detail.kombi') === 0 && JSON.stringify(SP.save.inv) === before;
    tile('laser:1'); tap('[data-act="combine"]'); tile('rail:1');
    ok('B Reiterwechsel mittendrin und Ungültiges verbrauchen nichts; danach nennt die Werkbank den Grund, und geht es ohne Neuwahl weiter', f1 && JSON.stringify(SP.save.inv) === before && document.getElementById('toast').textContent === UI.bench.grund('nichts') && all('.detail.kombi') === 1 && tap('[data-act="combineOff"]') && all('.p-lager .tile.sel') === 1);
    ok('B Rücknahme nur direkt danach', (set({ 'laser:1': 2 }, ['laser:1']), act.craft('laser:1', 'laser:1').ok) && (SP.save.ups.rate++, act.undo().why === 'none') && n('laser:2') === 1);

    /* Händler und Werkbank führen auf dasselbe Blatt */
    let s = set({ 'blase:1': 1 }, ['blase:1']); s.credits = 90000; s.completed = { 0: 1, 1: 1 }; SP.learn('rail'); UI.wsTab('meine');
    const g1 = tap('[data-act="pickRecipe"][data-arg="rail"]') && tap('[data-act="pickBuild"]') && all('.fit .btn.pri[data-act="fitInto"]') === 1 && tap('.fit .btn.pri') && s.slots[1] === 'rail:1' && UI.ws.tab() === 'haendler' && tap('[data-act="fitDone"]');
    s.offer = []; UI.wsTab('rezepte'); const rid = (document.querySelector('[data-act="buyRecipe"]') || { dataset: {} }).dataset.arg;
    ok('B Händler: gebaute Waffe sofort einbauen; ein gekauftes Rezept bietet „Bauen" an und führt erst dann zum Blatt', g1 && tap('[data-act="buyRecipe"]') && SP.knows(rid) && UI.bench.state().shop === 'rezepte' && tap('[data-act="showRecipe"]') && UI.bench.state().pick.id === rid && all('[data-act="pickBuild"]') === 1);
    set({ 'blase:1': 1, 'laser:1': 1, 'gewehr:1': 1 }, ['blase:1']); SP.learn('rail'); UI.bench.set('laser:1', 'gewehr:1'); UI.wsTab('werkbank');
    ok('B Werkbank: bauen, zurücknehmen legt beide Zutaten wieder auf; „Weiter kombinieren" legt das Ergebnis auf', tap('[data-act="benchGo"]') && all('.fit') === 1 && tap('.fit [data-act="fitUndo"]') && UI.bench.state().a === 'laser' && UI.bench.state().b === 'gewehr' &&
      tap('[data-act="benchGo"]') && tap('[data-act="fitMore"]') && UI.bench.state().a === 'rail' && !UI.bench.state().b);

    /* Entdeckt = für immer beim Händler, das Neueste vorn */
    const first = function () { return (document.querySelector('.recs.built .tile') || { dataset: {} }).dataset.arg; }, has = function (id) { UI.wsTab('meine'); return all('.recs.built .tile[data-arg="' + id + '"]') === 1; };
    s = set({ 'blase:1': 1, 'strahl:1': 1, 'gewehr:1': 1 }, ['blase:1']); SP.learn('strahl_licht_gewehr_streu');
    tile('strahl:1'); tap('[data-act="combine"]'); tile('gewehr:1');
    const h1 = all('.fit-r') === 1 && tap('.fit-r [data-act="fitRecipe"]') && UI.bench.state().shop === 'meine' && UI.bench.state().pick.id === 'strahl_gewehr' && first() === 'strahl_gewehr' && all('.recs.built .t-neu') === 1 && all('.recs.built .tile.sel .t-neu') === 1 && n('strahl_gewehr:1') === 1;
    ok('B Entdeckung: das Ergebnisblatt führt zum Rezept beim Händler, es steht dort vorn mit „Neu"', h1);
    const h2 = act.unfuse('strahl_gewehr:1').ok && n('strahl_gewehr:1') === 0 && has('strahl_gewehr');
    act.craft('strahl:1', 'gewehr:1'); const h3 = act.sell('strahl_gewehr:1', 1).ok && n('strahl_gewehr:1') === 0 && has('strahl_gewehr');
    SP.save.inv['strahl_gewehr:1'] = 2; const h4 = act.craft('strahl_gewehr:1', 'strahl_gewehr:1').ok && n('strahl_gewehr:1') === 0 && act.sell('strahl_gewehr:2', 1).ok && n('strahl_gewehr:2') === 0 && has('strahl_gewehr');
    const h5 = SP.importSave(SP.exportSave()) && Object.keys(SP.save.inv).join() === 'blase:1' && has('strahl_gewehr') && first() === 'strahl_gewehr' && SP.offer().indexOf('strahl_gewehr') < 0;
    ok('B einmal entdeckt bleibt beim Händler: nach Zerlegen, Verkauf, Verbrauch und Neuladen', h2 && h3 && h4 && h5);
    s = SP.save; s.completed = {}; s.credits = 90000; s.had = { blase: 1 }; UI.render();   // nur das Rezept, nie eine Waffe daraus
    const price = function () { return txt('.recs.built .tile[data-arg="strahl_gewehr"] .t-price'); }, i1 = price() === 'from mission ' + (Math.max(SP.MODULES.strahl.unlock, SP.MODULES.gewehr.unlock) + 1) && all('.recs.built .tile.none[data-arg="strahl_gewehr"]') === 1;
    /* Höchststufe und Vorrat des Händlers gelten hier ebenso; die Kachel bleibt sichtbar */
    s.completed = { 0: 1, 1: 1 }; s.bought = {}; UI.bench.showRecipe('strahl_gewehr'); for (let j = 0; j < SP.dealerCap(); j++) tap('[data-act="pickLvl"][data-arg="1"]');
    const c2 = txt('.b-pick').indexOf('Trader sells up to level ' + SP.dealerCap()) > 0 && all('.b-pick [data-act="pickBuild"][disabled]') === 1 && txt('.b-pick [data-act="pickBuild"]') === 'Max level ' + SP.dealerCap();
    s.bought = { strahl: 99 }; UI.render(); const c3 = price() === 'sold out' && all('.recs.built .tile.none[data-arg="strahl_gewehr"]') === 1;
    ok('B Meine Rezepte: Höchststufe und Vorrat des Händlers gelten, die Kachel bleibt sichtbar', c2 && c3); tap('[data-act="pickClose"]'); s.bought = {};
    s.completed = { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }; s.credits = 0; UI.render();
    const i2 = price().indexOf('◈') === 0 && all('.recs.built .tile.none[data-arg="strahl_gewehr"]') === 1, i3 = all('#mit') === 0;
    SP.recipeList().slice(0, 30).forEach(SP.learn); UI.render();
    const pickF = document.getElementById('mit'); if (pickF) { pickF.value = 'licht'; pickF.dispatchEvent(new Event('change', { bubbles: true })); }
    const shown = [].map.call(document.querySelectorAll('.recs.built .tile'), function (e) { return e.dataset.arg; });
    ok('B Meine Rezepte: Gesperrtes mit „ab Mission n", zu Teures grau mit Preis, Filter nach Baustein bei langer Liste', i1 && i2 && i3 && shown.length > 0 && shown.length < SP.knownRecipes().length && shown.every(function (id) { return SP.MODULES[id].from.indexOf('licht') >= 0; }));
    UI.bench.set(null, null); UI.bench.shop('waffen'); UI.wsTab('lager'); UI.show('menu'); SP.resetSave();
  });
})();
