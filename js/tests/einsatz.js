/* Selbsttest der Sondereinsätze (?selftest=1): Daten, Flugzeuge nur geliehen, Etappe und Waffen im Flug, gewöhnliche Bedienung, Spielstand unberührt. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, tap = t.tap, G = SP.game, UI = SP.ui, P = SP.pruefstand, Z = SP.szenario, A = UI.actions, E = SP.EINSAETZE, keep = SP.exportSave(), ro = SP.saveReadonly, KEY = SP.META.saveKey, kept = localStorage.getItem(KEY);
    const q = function (s) { return document.querySelector(s); }, laufe = function (s) { for (let i = 0; i < s * 60 && G.S && !G.S.ended; i++) G.dev().update(1 / 60); };

    /* Daten */
    const frei = {}; E.forEach(function (e) { frei[e.schiff] = 1; });
    ok('SE jeder Einsatz hat ein eigenes Flugzeug, das nur geliehen ist: weder im Hangar noch in einer Liste', E.length === 3 && Object.keys(frei).length === 3 && E.every(function (e) { return SP.SHIPS[e.schiff] === e.flugzeug && Object.keys(SP.SHIPS).indexOf(e.schiff) < 0 && SP.gfx.SHAPES[e.schiff]; }));
    const fehlt = E.filter(function (e) {
      const c = Z.bau(e), g = []; SP.EQ_KINDS.forEach(function (k) { c.geraete[k].forEach(function (x) { if (x) g.push(x); }); });
      return c.schiff !== e.schiff || e.waffen.length !== e.flugzeug.slots || c.waffen.filter(Boolean).join() !== e.waffen.join() || g.slice().sort().join() !== e.geraete.slice().sort().join() || e.waffen.some(function (k) { return !SP.has(SP.MODULES, k.split(':')[0]); }) ||
        !SP.BOSSES[e.karte.boss] || e.karte.waves.some(function (w, i) { return !SP.ENEMIES[w[1]] || (i && w[0] < e.karte.waves[i - 1][0]); }) || (e.karte.einfluege || []).some(function (q, i, l) { return !SP.ENEMIES[q[2]] || !SP.EINFLUG.bahn[q[1]] || (i && (q[0] < l[i - 1][0] || q[1] + q[4] === l[i - 1][1] + l[i - 1][4])); });
    }).map(function (e) { return e.id; });
    ok('SE Waffen, Geräte, Gegner und Bosse gibt es alle schon' + (fehlt.length ? ': ' + fehlt.join(', ') : ''), !fehlt.length);
    const st = SP.shipStats('vanguard'), bau = function (k) { return SP.buildWeapon(k, st); };
    ok('SE Morgenstern: fünf aufladende Waffen; Hornisse: alle suchen; Glutfaust: nur Flammen und Wellen', E[0].waffen.length === 5 && E[0].waffen.every(function (k) { return bau(k).charge; }) && E[1].waffen.every(function (k) { return bau(k).homing; }) && E[2].waffen.every(function (k) { const f = bau(k).form; return f === 'flame' || f === 'front'; }));

    /* Start aus der Liste, gewöhnliche Knöpfe, eigene Etappe mit Boss */
    SP.saveReadonly = false; SP.resetSave(); SP.save.credits = 777; SP.save.dev = true; SP.persist(); const echt = SP.save, stand = SP.exportSave(), disk = localStorage.getItem(KEY);
    const heil = function () { return SP.save === echt && !SP.saveReadonly && !P.an() && SP.exportSave() === stand && localStorage.getItem(KEY) === disk; };
    UI.show('pruefstand'); P.setze(P.norm({ schiff: 'igel', waffen: ['blase_streu:2'] })); const eigen = JSON.stringify(P.jetzt()); UI.show('szenarien');
    if (!q('.ez-w')) tap('[data-act="ezOffen"]');
    ok('SE vor dem Start sind Flugzeug und fünf Waffen mit Namen zu sehen', document.querySelectorAll('.ez-w canvas').length === 5 && !!q('.ez-f') && Array.from(document.querySelectorAll('.ez .sz-z, .ez .btn')).every(function (b) { return b.offsetHeight >= 44; }));
    tap('.ez [data-act="szStart"]'); let S = G.S;
    ok('SE der Einsatz startet mit Flugzeug, Waffen und eigener Etappe', !!S && S.shipId === 'morgenstern' && S.weapons.length === 5 && S.weapons.every(function (w) { return w.charge; }) && S.stages === 1 && S.L.name === E[0].karte.name && S.L.boss === E[0].karte.boss && S.queue[S.queue.length - 1].t < 110);
    S.p.inv = 1e9; S.enemies.length = 0; S.qi = S.queue.length; S.bossSpawned = true; laufe(7); const voll = S.weapons.every(function (w) { return w.ready; }); tap('.wb'); laufe(0.1);
    ok('SE Bedienung wie im normalen Flug: fünf gewöhnliche Knöpfe, geladen wartet, Tippen löst aus', document.querySelectorAll('.wb.charge').length === 5 && voll && S.weapons.filter(function (w) { return !w.ready; }).length === 1 && S.p.heat > 0);
    S.enemies.length = S.ter.length = 0; S.terI = S.terQ.length; S.bossSpawned = false; laufe(2);   // auch die Einflüge gelten als geflogen
    ok('SE nach den Wellen kommt der Boss', !!S.boss && S.boss.type === E[0].karte.boss);
    S.over = 'win'; S.overT = 0.05; laufe(1);
    ok('SE Sieg: Urteil und „Noch einmal“ wie bei den Szenarien, der nächste Einsatz steht bereit', tap('#overlay [data-act="szUrteil"][data-arg="richtig"]') && Z.urteil(E[0].id) === 'richtig' && !!q('#overlay [data-act="retry"]') && Z.alle().pop().fluege[0].aus === 'sieg' && SP.flugblatt.text(Z.blatt(Z.alle().pop())).indexOf('Five Shots') >= 0 && q('#sz-next').textContent.indexOf(E[1].name) >= 0 && SP.bericht.alle().length === 0);
    tap('#sz-next'); const n = G.S && G.S.shipId === 'hornisse'; A.quit(); A.szStart(E[2].id + '|boss'); const b = G.S.shipId === 'glutfaust' && !G.S.queue.length; A.quit();
    A.szStart('m2-knapp|mission'); const normal = G.S.L.id === 'nebel' && G.S.stages === 2 && G.S.shipId === 'vanguard'; A.quit();
    ok('SE die anderen Einsätze starten ebenso, ein Szenario danach fliegt wieder seine Mission', n && b && normal);
    UI.show('pruefstand'); const e1 = JSON.stringify(P.jetzt()) === eigen; UI.show('menu');
    ok('SE Spielstand, Entdeckungen und eigene Zusammenstellung bleiben unberührt', e1 && heil());
    const o = JSON.parse(stand); o.ship = 'morgenstern'; o.ships.morgenstern = { attrs: {} }; SP.saveReadonly = false; SP.importSave(JSON.stringify(o));
    ok('SE ein Spielstand kann kein Leihflugzeug enthalten', !SP.has(SP.save.ships, 'morgenstern') && SP.save.ship === 'vanguard');

    SP.bericht.loeschen(); SP.saveReadonly = ro; if (kept === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, kept); q('#overlay').className = ''; q('#overlay').innerHTML = ''; SP.importSave(keep); SP.syncDev(); UI.show('menu');
  });
})();
