/* Selbsttest des Endlosmodus „Von null" im Ablauf (?selftest=1; ENDLOS.md 8.2, Zeile END-4): Karte, Laufkasse in den Ansichten,
   Käufe, Rezepte, Sold und Meilenstein in der Station, Drop-Takt, beide Läufe nebeneinander, Andenken – und dass keine Ansicht die
   Stände von Kampagne und Lauf vermischt (Rücknahme, Export, Import, Flugbericht, Prüfstand). Bedient wird über die Aktionen der
   Oberfläche. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, act = SP.act, G = SP.game, UI = SP.ui, A = UI.actions, LV = SP.LEVELS, Z = SP.ENDLOS_LAUF;
    const $ = function (id) { return document.getElementById(id); }, O = $('overlay'), body = $('panel-body'), app = $('app');
    const keepRo = SP.saveReadonly, keepPersist = SP.persist;
    const frei = function (n) { SP.resetSave(); for (let i = 0; i < n; i++) SP.save.completed[LV[i].id] = true; SP.save.unlocked = n + 1; SP.importSave(SP.exportSave()); return SP.save; };
    const D = function () { return G.dev().S; }, L = function () { return SP.endlosLauf('neu'); };
    const tu = function (name, arg, el) { return UI.run(A[name], arg, el); };
    const schritt = function () { G.dev().update(1 / 60); };
    const ende = function (over, cr) { const S = D(); S.credits = cr || 0; S.over = over; S.overT = 0; schritt(); G.stop(); };   // Etappe geschafft ('win') oder Schiff zerstört ('lose')
    const knopf = function (akt, arg) { return body.querySelector('[data-act="' + akt + '"]' + (arg === undefined ? '' : '[data-arg="' + arg + '"]')); };
    const hat = function (x) { return body.textContent.replace(/\u00a0/g, ' ').indexOf(x) >= 0; };
    const kopf = function () { return $('panel-credits').textContent.replace(/\u00a0/g, ' '); };
    const etappe = function (x) { const l = SP.endlosLauf(SP.endlosAktiv()); return act.endlosEtappe(Object.assign({ id: l.id, nr: l.nr, cr: 0, praemie: 0 }, x || {})); };
    const ohne = function () { const o = JSON.parse(SP.exportSave()); delete o.endlos; delete o.recipes; return o; };
    const basis = Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from && !SP.MODULES[id].unlock && SP.MODULES[id].price; })[0];

    SP.persist = function () { return true; };   // der echte Speicher bleibt unberührt
    try {
      SP.saveReadonly = false;

      /* Karte: sagt vor dem Start, was endet und was bleibt; ein Kampagnen-Einsatz sperrt nicht */
      let w = frei(4); w.credits = 60000; w.run.at[LV[1].id] = { st: 1, pz: 1, fails: 0, hier: 0 }; w.run.live = LV[1].id;
      UI.show('endlos'); const k = body.querySelector('[data-art="neu"]'), kt = k.textContent;
      const a1 = !!k.querySelector('[data-act="endlosNeu"]') && kt.indexOf('Ship, weapons and run fund belong to the run and end when you end it') >= 0 && kt.indexOf('recipes, pay per stage, milestones') >= 0 && kt.indexOf('keepsake') >= 0 && kt.indexOf('No best yet') >= 0;
      ok('EN Karte „Von null": Los, dazu vor dem Start, was mit dem Lauf endet und was der Kampagne bleibt; Kopfzeile nennt die Kasse der Kampagne', a1 && kopf() === 'Campaign◈ ' + SP.util.fmt(60000) && !app.classList.contains('laufkasse'));
      w.run.live = null; w.run.at = {}; SP.commit();

      /* Etappe fliegen: eigener Stand, eigener Drop-Takt, Kopfzeile */
      const vor = ohne();
      tu('endlosNeu', 'neu', knopf('endlosNeu', 'neu'));
      let S = D(); const l0 = L();
      const f1 = !!l0 && SP.endlosAktiv() === 'neu' && SP.save === l0.stand && SP.root === w && S.endlos.id === l0.id && S.shipId === 'vanguard' && $('hud-endlos').textContent === 'Stage 1 · Danger 1' && app.classList.contains('laufkasse');
      const takt = function () { let lo = 99, hi = 0; for (let i = 0; i < 400; i++) { const v = G.sys.dropTakt(); lo = Math.min(lo, v); hi = Math.max(hi, v); } return [lo, hi]; }, d1 = takt();
      ende('win', 700);
      const e1 = SP.endlosPlan(Object.assign({ art: 'neu' }, l0, { weg: [] }), 1, 0).endlos.einnahme, sold = SP.endlosSold(l0.c);
      ok('EN Flug von null: Vanguard aus dem Stand des Laufs, Kopfzeile und Kennzeichen der Laufkasse', f1);
      ok('EN Drops von null alle 8 bis 12 s, sonst wie in der Kampagne 10 bis 15 s', d1[0] >= 8 && d1[0] < 8.3 && d1[1] <= 12 && d1[1] > 11.7 && (function () {
        G.start(0); const c = takt(); G.stop(); return c[0] >= 10 && c[0] < 10.4 && c[1] > 14.6 && c[1] <= 15; })());
      ok('EN Etappe geschafft: Münzen und Prämie in die Laufkasse, der Sold in die Kampagne; die Station nennt beides',
        SP.save.credits === Z.startkasse + 700 + e1.praemie + e1.abschluss && w.credits === 60000 + sold && L().nr === 2 && hat('For the campaign: ◈ ' + SP.util.fmt(sold) + ' pay') && kopf().indexOf('Run fund') === 0 && !!body.querySelector('.el-kamp'));

      /* Käufe ändern nur die Laufkasse; alle Ansichten im Lauf zeigen sie */
      SP.save.credits = 90000; const c0 = w.credits, inv0 = JSON.stringify(w.inv), sicht = [];
      ['werkstatt', 'hangar'].forEach(function (v) { tu('nav', v); sicht.push(SP.endlosAktiv() === 'neu' && kopf().indexOf('Run fund') === 0 && app.classList.contains('laufkasse')); });
      const texte = body.textContent; tu('buyShip', 'phantom'); tu('nav', 'werkstatt'); tu('buyW', basis); tu('upAttr', 'hull'); 
      const preis = SP.SHIPS.phantom.price + SP.MODULES[basis].price;
      ok('EN Käufe im Lauf: Schiff, Waffe und Attribut kosten nur die Laufkasse; Werkstatt und Hangar zeigen „Laufkasse"', sicht[0] && sicht[1] && SP.save.credits < 90000 - preis + 1 && SP.save.ships.phantom && !w.ships.phantom && w.credits === c0 && JSON.stringify(w.inv) === inv0);
      ok('EN Freischaltung im Lauf nach Etappen, auch im Text („ab Etappe 3" statt „ab Mission 2")', UI.h.wann(2) === 'stage 3' && texte.indexOf('from mission') < 0 && (function () {
        const v = SP.dealerCap(); L().sum.et = 1; const x = SP.completedCount(); L().sum.et = 2; const y = SP.completedCount(); L().sum.et = 1; return x === 0 && y === 1 && v >= 1; })());

      /* Rezept im Lauf gelernt: steht sofort in der Kampagne; Einstellung ebenso */
      const rid = SP.recipeList().filter(function (id) { return !w.recipes[id]; })[0];
      act.learn(rid); act.setShake(false); SP.exportSave();   // wie das Schreiben in den Browser: dabei gleicht das Modell ab
      ok('EN im Lauf gelerntes Rezept und geänderte Einstellung stehen in der Kampagne; die Auswertung zählt das Rezept', w.recipes[rid] === 1 && w.shake === false && L().sum.rez === 1);
      act.setShake(true);

      /* Rücknahme: nie über die Grenze der Stände. Beide Stände tragen denselben Inhalt, damit nur die Zugehörigkeit unterscheidet */
      SP.invAdd(basis, 1, 2); act.sellAll({ ['w|' + SP.key(basis, 1)]: 1 });
      const z1 = SP.undoKind() === 'sell', teile = ['ship', 'ships', 'inv', 'ups', 'slots', 'gear'], merk = teile.map(function (x) { const alt = w[x]; w[x] = JSON.parse(JSON.stringify(SP.save[x])); return alt; });
      UI.show('menu'); const cw = w.credits, z2 = SP.save === w && SP.undoKind() === '' && !act.undo().ok && w.credits === cw;
      teile.forEach(function (x, i) { w[x] = merk[i]; });
      ok('EN Rücknahme: ein Verkauf im Lauf lässt sich in der Kampagne nicht zurücknehmen', z1 && z2);

      /* Verlassen über jede Ansicht: danach gilt die Kampagne */
      const weg = ['menu', 'kampagne', 'spielstand'].every(function (v) { act.endlosBetreten('neu'); UI.show('endlos'); const drin = SP.save !== w; UI.show(v); return drin && SP.save === w && SP.endlosAktiv() === null && !app.classList.contains('laufkasse'); });
      act.endlosBetreten('neu'); tu('start', 0); const kf = D().endlos === null && SP.save === w; G.stop();
      ok('EN Hauptmenü, Kampagne, Optionen und ein Kampagnenflug schalten in die Kampagne zurück', weg && kf);

      /* Export aus dem Lauf heraus: immer der Kampagnenstand mit dem Lauf darin */
      act.endlosBetreten('neu');
      const ex = JSON.parse(SP.exportText()); const x1 = ex.credits === w.credits && !!ex.endlos && ex.endlos.lauf.neu.stand.credits === SP.save.credits && !!ex.bericht;
      ok('EN Export aus dem Lauf: Kampagnenstand mit beiden Kassen an ihrem Platz', x1);
      act.endlosVerlassen();

      /* Beide Läufe ruhen nebeneinander, auch nach dem Neuladen */
      act.endlosStart('schiff'); etappe({ gef: 3 }); etappe({ gef: 3.5 }); UI.show('menu');
      SP.importSave(SP.exportSave()); w = SP.save; UI.show('menu');
      const m1 = $('menu-endlos').textContent === 'EndlessTwo runs to continue'; tu('endlosMenu');
      const m2 = knopf('endlosFort', 'schiff').textContent === 'Continue: stage 3' && knopf('endlosFort', 'neu').textContent === 'Continue: stage 2';
      tu('endlosFort', 'schiff'); const m3 = SP.endlosAktiv() === 'schiff' && SP.save === w && hat('With my ship'); tu('endlosStop');
      tu('endlosMenu'); tu('endlosFort', 'neu'); const m4 = SP.endlosAktiv() === 'neu' && SP.save === L().stand && hat('From scratch') && SP.save.ships.phantom;
      ok('EN beide Läufe ruhen nebeneinander und setzen nach dem Neuladen je für sich fort', m1 && m2 && m3 && m4);

      /* Import: sagt vorher, welcher Lauf verloren geht; derselbe Stand gilt nicht als Verlust */
      UI.show('spielstand');
      const leer = JSON.stringify({ v: 4, credits: 1 }); $('save-text').value = leer; tu('importText');
      const i1 = $('save-frage').textContent.indexOf('stage 3 with your ship and stage 2 from scratch will be lost') >= 0 && !!$('save-frage').querySelector('[data-act="export"]') && !!L();
      tu('importNein'); const i2 = $('save-frage').innerHTML === '' && !!L() && UI.importVerlust(SP.exportText()) === '';
      ok('EN Import: Rückfrage nennt die offenen Läufe, bietet den Export an und ändert bis zur Bestätigung nichts', i1 && i2);

      /* Prüfstand: der Laufstand wird nie zur Kampagne */
      act.setDev(true); act.endlosBetreten('neu'); const P = SP.pruefstand;
      const p0 = P && P.betreten ? (P.betreten(), P.verlassen(), SP.save === SP.root && SP.save === w && SP.endlosAktiv() === null) : false; act.setDev(false); act.endlosVerlassen();
      ok('EN Prüfstand aus dem Lauf heraus: danach gilt wieder die Kampagne', p0);

      /* Meilenstein, Niederlage, Ende mit Andenken */
      act.endlosBetreten('neu'); etappe({ gef: 2 }); etappe({ gef: 2 }); etappe({ gef: 2 }); SP.invAdd('laser', SP.WEAPON_MAX_LVL, 1, 1); SP.invAdd(basis, 1, 1);
      /* Veredelung und Überlauf der Kasse (js/model/veredeln.js) gehören dem Lauf */
      const roh = SP.key('laser', SP.WEAPON_MAX_LVL, 1), v0 = w.credits; SP.save.credits = SP.ECO.cap;
      let hoch = roh, v1 = true; for (let i = 0; i < 3; i++) { const r = act.veredelWaffe(hoch); v1 = v1 && r.ok; hoch = r.key || hoch; }
      const v2 = SP.save.credits < SP.ECO.cap && w.credits === v0; SP.save.credits = SP.ECO.cap; SP.geldAendern(70000); SP.commit();
      ok('EN Veredeln im Lauf kostet nur die Laufkasse; ihr Überlauf steht im Lauf, nicht in der Kampagne, auch im Export', v1 && v2 && SP.parseKey(hoch).v === 3 && SP.save.ueber === 70000 && !('ueber' in w) && w.credits === v0 && (function () {
        const o = JSON.parse(SP.exportSave()); return !('ueber' in o) && o.endlos.lauf.neu.stand.ueber === 70000; })());
      UI.show('endlos'); tu('endlosLos'); const cm = w.credits; ende('win', 0);
      const mp = w.credits - cm - sold;
      ok('EN Meilenstein nach Etappe 5: Prämie und Rezept gehen an die Kampagne und stehen in der Station', mp > 0 && L().sum.meil === mp && hat('Milestone stage 5 for the campaign: ◈ ' + SP.util.fmt(mp)));
      tu('endlosLos'); ende('lose', 5); const kap = hat('in the run fund') && L().sum.tode === 1;
      tu('endlosLos'); ende('lose', 5); const kap2 = L().sum.tode === 2 && !L().zu && SP.save !== w, be = knopf('endlosEnde'); be.dataset.sure = 1; tu('endlosEnde', '', be);
      const cap = SP.dropMaxLvl(L().c + 1), and = SP.endlosAndenken();
      const s1 = kap && kap2 && hat('Yours to keep') && hat('Choose keepsake') && hat('becomes level ' + cap) && L().zu && SP.save === w && !knopf('endlosNeu') && body.querySelector('[data-act="endlosMit"]').disabled && !app.classList.contains('laufkasse');
      SP.importSave(SP.exportSave()); w = SP.save; UI.show('menu'); const s2 = $('menu-endlos').textContent === 'EndlessKeepsake waiting';
      tu('endlosMenu'); const s3 = hat('Run ended') && hat('Choose keepsake');
      tu('endlosSpaeter'); UI.show('endlos'); const s4 = !!knopf('endlosAuf') && !knopf('endlosNeu', 'neu') && !!knopf('endlosFort', 'schiff'); tu('endlosAuf');
      ok('EN Auswertung: „Das bleibt dir" und die Wahl des Andenkens; sie wartet über Neuladen und „Später" hinweg', s1 && s2 && s3 && s4 && hat('Choose keepsake'));
      tu('endlosWunsch', hoch); const h1 = hat('arrives only at level ' + cap + ' and without refinement'), cr0 = w.credits, davor = Object.keys(w.inv).length;
      tu('endlosMit');
      ok('EN Andenken: höchstens in der erlaubten Stufe, vor der Wahl angesagt, Upgrades bleiben; danach ist der Lauf fort und ein neuer möglich', and.every(function (x) { const p = SP.parseKey(x.als); return p.lvl <= cap && !p.v; }) && h1 &&
        w.inv[SP.key('laser', cap, 1)] === 1 && !w.inv[hoch] && Object.keys(w.inv).length === davor + 1 && L() === null && hat('is in campaign storage') && !!knopf('endlosNeu', 'neu') && !act.endlosAndenken(hoch).ok);
      ok('EN Andenken ohne Veredelung und ohne Erstattung; der Überlauf der Laufkasse endet mit dem Lauf', SP.save === w && w.credits === cr0 && !('ueber' in w) && Object.keys(w.inv).every(function (x) { return !SP.parseKey(x).v; }) &&
        (SP.importSave(SP.exportSave()), !('ueber' in SP.save) && SP.save.credits === cr0)); w = SP.save; UI.show('endlos');

      /* Die Kampagne nach allem: gleich bis auf Sold, Meilenstein, Andenken (Rezepte und endlos sind ausgenommen) */
      const nach = ohne(), ka = SP.key('laser', cap, 1); act.endlosEnde('schiff');
      const inv = Object.assign({}, nach.inv); delete inv[ka];
      ok('EN Kampagne nach dem ganzen Lauf: Schiffe, Lager, Fassungen, Fortschritt und Kasse gleich bis auf Sold, Meilenstein und Andenken', nach.credits === vor.credits + 5 * sold + mp && JSON.stringify(inv) === JSON.stringify(vor.inv) &&
        ['ships', 'slots', 'ship', 'ups', 'completed', 'unlocked', 'gear', 'run', 'stats'].every(function (x) { return JSON.stringify(nach[x]) === JSON.stringify(vor[x]); }));

      /* Neuer Lauf über einen offenen mit Anspruch: erst das Andenken */
      act.endlosStart('neu'); for (let i = 0; i < 5; i++) etappe({ gef: 1 }); UI.show('menu'); UI.show('endlos');
      const kn = knopf('endlosNeu', 'neu'); tu('endlosNeu', 'neu', kn); const r1 = kn.textContent.indexOf('Tap again') > 0 && !L().zu; kn.dataset.sure = 1; tu('endlosNeu', 'neu', kn);
      const r2 = L().zu && hat('Choose keepsake') && !G.dev().S, oh = knopf('endlosOhne'); tu('endlosOhne', '', oh); const r3 = !!L(); oh.dataset.sure = 1; tu('endlosOhne', '', oh);
      ok('EN Neuer Lauf über einen offenen: Rückfrage, dann erst dessen Andenken; Verzichten fragt nach und gibt den Weg frei', r1 && r2 && r3 && L() === null && !!knopf('endlosNeu', 'neu'));

      /* Flugbericht: Einkäufe aus der Laufkasse zählen nicht zu den Ausgaben der Kampagne */
      SP.bericht.kaeufe(true); act.endlosStart('neu'); const b1 = act.buyWeapon(basis).ok && SP.bericht.kaeufe() === null;
      act.endlosVerlassen(); SP.save.credits += 5000; const b2 = act.buyWeapon(basis).ok && (SP.bericht.kaeufe(true) || [])[0] === SP.MODULES[basis].price;
      ok('EN Flugbericht: ein Einkauf im Lauf steht nicht darin, einer in der Kampagne schon', b1 && b2);
    } finally {
      if (G.dev().S) G.stop();
      SP.saveReadonly = keepRo; SP.persist = keepPersist; O.className = ''; O.innerHTML = ''; $('stage').classList.remove('endlos');
      SP.resetSave(); UI.show('menu');
    }
  });
})();
