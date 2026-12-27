/* Selbsttest des Endlosmodus im Ablauf (?selftest=1; ENDLOS.md 8.2, Zeile END-3): Menü, Wahl der Art, Flug einer Etappe, Sichern,
   Buchen, Station, Werkstatt im Lauf, Unterbrechen, Neuladen, Fortsetzen, Niederlage, Auswertung, Grenzen im Flug, Boss –
   und dass ein Kampagnenflug von alledem nichts merkt. Bedient wird über die Aktionen der Oberfläche. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, act = SP.act, G = SP.game, sys = G.sys, UI = SP.ui, A = UI.actions, LV = SP.LEVELS, ART = 'schiff';
    const $ = function (id) { return document.getElementById(id); }, O = $('overlay'), body = $('panel-body');
    const keepRo = SP.saveReadonly, keepPersist = SP.persist;
    const frei = function (n) { SP.resetSave(); for (let i = 0; i < n; i++) SP.save.completed[LV[i].id] = true; SP.save.unlocked = n + 1; SP.importSave(SP.exportSave()); return SP.save; };
    const D = function () { return G.dev().S; }, L = function () { return SP.endlosLauf(ART); };
    const planVon = function (l) { return SP.endlosPlan(Object.assign({ art: ART }, l), l.nr, 0); };
    const tu = function (name, arg, el) { return UI.run(A[name], arg, el); };
    const schritt = function () { G.dev().update(1 / 60); };
    const ende = function (over, cr) { const S = D(); if (cr !== undefined) S.credits = cr; S.over = over; S.overT = 0; schritt(); G.stop(); };   // Etappe geschafft ('win') oder Schiff zerstört ('lose')
    const lager = function () { return Object.keys(SP.save.inv).reduce(function (a, k) { return a + SP.save.inv[k]; }, 0); };
    const knopf = function (akt) { return body.querySelector('[data-act="' + akt + '"]'); };

    SP.persist = function () { return true; };   // der echte Speicher bleibt unberührt
    try {
      SP.saveReadonly = false;

      /* Hauptmenü und Wahl der Art */
      frei(2); UI.show('menu');
      const m0 = $('menu-endlos').disabled && $('menu-endlos').textContent.indexOf('after mission 3') > 0 && $('menu-endlos').previousElementSibling.dataset.arg === 'kampagne';
      frei(3); UI.show('menu');
      ok('EF Hauptmenü: „Endlos" steht unter „Kampagne", vor Mission 3 gesperrt, danach offen', m0 && !$('menu-endlos').disabled && $('menu-endlos').textContent === 'Endless');
      tu('endlosMenu');
      const w1 = UI.view() === 'endlos' && body.textContent.indexOf('With my ship') >= 0 && !!body.querySelector('[data-art="neu"] [data-act="endlosNeu"][data-arg="neu"]') && !!knopf('endlosNeu') && !knopf('endlosFort') && body.querySelectorAll('.el-art').length === 2;
      SP.save.run.at[LV[1].id] = { st: 1, pz: 1, fails: 0, hier: 0 }; SP.save.run.live = LV[1].id; UI.render();
      const w2 = body.textContent.indexOf('Finish the flight in mission 2 first') >= 0 && !body.querySelector('[data-art="schiff"] [data-act="endlosNeu"]') && !!body.querySelector('[data-art="neu"] [data-act="endlosNeu"]') && act.endlosStart(ART).why === 'einsatz';
      ok('EF Wahl der Art: „Mit meinem Schiff" mit „Los", „Von null" als zweite Karte (js/tests/endlosneu.js); ein offener Kampagnen-Einsatz sperrt nur die erste', w1 && w2);

      /* Kampagnenflug: kennt den Modus nicht */
      frei(3); tu('start', 0);
      const k0 = D().endlos === null && D().idx === 0 && !$('stage').classList.contains('endlos'), hp0 = (sys.spawnBoss(), D().boss.hp); G.stop();
      ok('EF Kampagnenflug: S.endlos ist null, der Boss hat sein Leben aus den Daten', k0 && hp0 === SP.BOSSES[LV[0].boss].hp);

      /* Neuer Lauf: Etappe 1 beginnt sofort */
      UI.show('endlos'); tu('endlosNeu', '', knopf('endlosNeu'));
      let l = L(), P = planVon(l), S = D();
      const q0 = JSON.stringify(SP.withRng(P.endlos.seed, function () { return sys.buildQueue(P); }));
      ok('EF Neuer Lauf: Etappe 1 fliegt sofort aus dem Plan; Stufe statt Mission, Wellen aus dem Startwert des Plans, Kopfzeile mit Etappe und Gefahr',
        !!l && l.nr === 1 && SP.endlosAktiv() === ART && !!S && !!S.endlos && S.endlos.id === l.id && S.endlos.nr === 1 && S.idx === P.endlos.stufe && S.stages === 1 && S.L.id === P.id &&
        JSON.stringify(S.queue) === q0 && S.endlos.dropZeile === P.endlos.dropZeile && S.endlos.tempo === P.endlos.tempo && $('scr-game').classList.contains('on') &&
        $('stage').classList.contains('endlos') && $('hud-endlos').textContent === 'Stage 1 · Danger 2.5' && !$('hud-kapsel'));

      /* Sichern im Flug, Etappe geschafft */
      const c0 = SP.save.credits, n0 = lager();
      S.credits = 500; S.bankT = 0; schritt();
      const b1 = L().paid === 500 && SP.save.credits === c0 + 500 && S.paid === 500;
      ende('win', 800); l = L();
      const praemie1 = P.endlos.einnahme.praemie + P.endlos.einnahme.abschluss;
      ok('EF Etappe geschafft: Münzen genau einmal, dazu Abschluss und Prämie; die nächste Etappe steht an; ein Waffen-Drop kommt sicher an',
        b1 && l.nr === 2 && l.paid === 0 && SP.save.credits === c0 + 800 + praemie1 && l.sum.et === 1 && l.sum.cr === 800 + praemie1 && l.sum.gef === P.endlos.g && l.weg.length === 1 && l.weg[0].th === P.id && lager() === n0 + 1);
      ok('EF Zwischenstation: zeigt das Gesicherte, die Vorschau der nächsten Etappe als eine Karte, Werkstatt, Los, Unterbrechen und Beenden',
        UI.view() === 'endlos' && body.textContent.indexOf('Stage 1 cleared') >= 0 && body.querySelectorAll('.el-karte').length === 1 && body.querySelector('.el-karte').textContent.indexOf('Stage 2') >= 0 &&
        body.textContent.indexOf('no retries') >= 0 && !!knopf('endlosLos') && !!knopf('endlosStop') && !!knopf('endlosEnde') && !!body.querySelector('[data-act="nav"][data-arg="werkstatt"]') && !G.dev().S);

      /* Werkstatt im Lauf: Händler offen, zurück zur Station */
      const basis = Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from && !SP.MODULES[id].unlock; })[0];
      tu('nav', 'werkstatt');
      const zur = document.querySelector('#scr-panel [data-act="back"]').textContent, c1 = SP.save.credits, kauf = act.buyWeapon(basis), go = UI.goButton();
      tu('back');
      ok('EF Werkstatt im Lauf: der Lauf bleibt betreten, der Händler ist offen, der Startknopf fliegt die Etappe, „‹ Station" führt zurück',
        zur === '‹ Station' && SP.shopOpen() && kauf.ok && SP.save.credits === c1 - SP.MODULES[basis].price && go.indexOf('endlosLos') > 0 && go.indexOf('Stage 2') > 0 && UI.view() === 'endlos' && SP.endlosAktiv() === ART);

      /* Pause, Unterbrechen, Neuladen, Fortsetzen */
      tu('endlosLos'); S = D(); const P2 = planVon(L()); S.credits = 300; G.setPaused(true);
      const p1 = O.className === 'on' && !!O.querySelector('[data-act="resume"]') && !!O.querySelector('[data-act="endlosStop"]') && !!O.querySelector('[data-act="endlosEnde"]') && !O.querySelector('[data-act="retry"]') && !O.querySelector('[data-act="quit"]');
      const c2 = SP.save.credits;
      tu('endlosStop', '', O.querySelector('[data-act="endlosStop"]'));
      const u1 = !G.dev().S && O.className === '' && SP.endlosAktiv() === null && L().nr === 2 && L().paid === 300 && SP.save.credits === c2 + 300 && UI.view() === 'menu' && $('menu-endlos').textContent === 'EndlessContinue run · stage 2';
      ok('EF Pause im Lauf: Weiter, Unterbrechen, Lauf beenden – kein Neustart; Unterbrechen sichert die Münzen und lässt den Lauf ruhen', p1 && u1);
      const text = SP.exportSave(); SP.importSave(text); UI.show('menu');   // wie Schließen und Öffnen der Seite
      const r1 = SP.endlosAktiv() === null && L().nr === 2 && L().paid === 300 && $('menu-endlos').textContent === 'EndlessContinue run · stage 2';
      tu('endlosMenu'); const r2 = !!knopf('endlosFort') && knopf('endlosFort').textContent === 'Continue: stage 2';
      tu('endlosFort'); const P2b = planVon(L());
      const r3 = SP.endlosAktiv() === ART && !!knopf('endlosLos') && JSON.stringify(P2b.waves) === JSON.stringify(P2.waves) && P2b.endlos.seed === P2.endlos.seed;
      tu('endlosLos'); const c3 = SP.save.credits; ende('win', 200);
      ok('EF Neuladen und Fortsetzen: der Lauf wartet im Menü, dieselbe Etappe steht an, und schon gesicherte Münzen zählen nicht noch einmal',
        r1 && r2 && r3 && L().nr === 3 && SP.save.credits === c3 + P2.endlos.einnahme.praemie + P2.endlos.einnahme.abschluss);

      /* Niederlagen führen immer in die Station; der Lauf endet nur auf Wunsch */
      tu('endlosLos'); ende('lose', 40);
      const t1 = L().nr === 3 && L().sum.tode === 1 && SP.endlosAktiv() === ART && body.textContent.indexOf('fly stage 3 again') >= 0 && body.textContent.indexOf('Ship destroyed') >= 0 && knopf('endlosLos').textContent.indexOf('Once more: stage 3') === 0;
      tu('endlosLos'); ende('lose', 10); tu('endlosLos'); D().credits = 0; D().over = 'lose'; D().overT = 1.5; G.setPaused(true); tu('endlosStop', '', O.querySelector('[data-act="endlosStop"]'));
      const t2 = L().sum.tode === 3 && L().hier === 3 && L().nr === 3 && !G.dev().S;   // Unterbrechen zwischen Zerstörung und Station macht sie nicht ungeschehen
      if (!SP.endlosAktiv()) act.endlosBetreten(ART); UI.show('endlos'); const be = knopf('endlosEnde'); be.dataset.sure = 1; tu('endlosEnde', '', be);
      const best = SP.endlosBest(ART);
      ok('EF Niederlage: jede Zerstörung führt in die Station zurück, dieselbe Etappe steht wieder an; erst „Lauf beenden" zeigt Auswertung und Bestwert (' + [t1, t2].join() + ')',
        t1 && t2 && L() === null && SP.endlosAktiv() === null && UI.view() === 'endlos' && body.textContent.indexOf('Run ended') >= 0 && body.textContent.indexOf('Stage 2 cleared') >= 0 &&
        body.textContent.indexOf('New best') >= 0 && best.et === 2 && best.n === 1 && knopf('endlosNeu').textContent.indexOf('Another run') === 0);

      /* Lauf beenden mit Rückfrage */
      tu('endlosNeu', '', knopf('endlosNeu')); G.stop(); UI.show('endlos');
      const e1 = knopf('endlosEnde'); tu('endlosEnde', '', e1);
      const f1 = !!L() && e1.textContent.indexOf('Tap again') > 0; e1.dataset.sure = 1; tu('endlosEnde', '', e1);
      ok('EF Lauf beenden: erst nach Rückfrage, dann die Auswertung', f1 && L() === null && body.textContent.indexOf('Run ended') >= 0 && SP.endlosBest(ART).n === 2);

      /* Grenzen im Flug (3.5) */
      tu('endlosNeu', '', knopf('endlosNeu')); S = D();
      const welle = function () { S.enemies.length = 0; S.queue = []; for (let i = 0; i < 30; i++) S.queue.push({ t: 0, type: 'drone', x: 20 + i * 12, elite: false }); S.qi = 0; sys.updateWaves(0); return S.enemies.length; };
      const g1 = welle(); for (let i = 0; i < 4; i++) S.enemies[i].dead = true; sys.updateWaves(0); const g2 = S.qi;
      const mine = Object.keys(SP.ENEMIES).filter(function (k) { return SP.ENEMIES[k].ai === 'mine'; })[0];
      S.enemies.length = 0; for (let i = 0; i < 13; i++) G.dev().spawnEnemy(mine, 30 + i * 20, 100); const k1 = !sys.endlosVoll(mine) && !sys.endlosVoll(); G.dev().spawnEnemy(mine, 300, 140); const k2 = sys.endlosVoll(mine) && !sys.endlosVoll();
      const schuss = function (n) { S.enemies.length = 0; S.eb.length = 0; for (let i = 0; i < n; i++) S.eb.push({ x: 10, y: 10, vx: 0, vy: 0, r: 1, dmg: 0 }); const e = G.dev().spawnEnemy('schuetze', 200, 200); e.fireT = 0; e.arm = null; sys.updateEnemies(1 / 60); return S.eb.length - n; };
      const s1 = schuss(90), s2 = schuss(40);
      S.enemies.length = 0; S.eb.length = 0; G.stop(); tu('start', 0); S = D(); const g3 = welle(), s3 = schuss(90); G.stop();
      ok('EF Grenzen im Flug: bei 24 Gegnern wartet die Wellenuhr und holt nach, bei 14 Minen setzen Leger aus, bei 90 Geschossen verschieben Gegner den Schuss – in der Kampagne nichts davon',
        g1 === 24 && g2 === 28 && k1 && k2 && s1 === 0 && s2 > 0 && g3 === 30 && s3 > 0);

      /* Boss der Etappe 5 */
      frei(6); act.endlosStart(ART);
      for (let i = 1; i < 5; i++) { const x = L(); act.endlosEtappe({ id: x.id, nr: x.nr, cr: 0, praemie: 0, gef: SP.endlosGefahr(ART, x.c, x.nr), weg: SP.endlosWeg(planVon(x)) }); }
      const P5 = planVon(L()), roh = SP.BOSSES[P5.boss].hp, rohCr = SP.BOSSES[P5.boss].credits;
      UI.show('endlos'); const v5 = body.querySelector('.el-karte').textContent.indexOf('Boss: ' + SP.BOSSES[P5.boss].name) >= 0;
      tu('endlosLos'); S = D(); S.qi = S.queue.length; S.enemies.length = 0; sys.spawnBoss();
      const B = S.boss, h1 = B.hp === Math.round(P5.endlos.bossHp * (B.def.mitSchild || 1) * (SP.ENDLOS.boss.leben[B.type] || 1)) && B.maxhp === B.hp && B.hast === SP.ENDLOS.boss.hast && B.hast > 1 && B.def.credits === P5.endlos.einnahme.abschluss && SP.BOSSES[P5.boss].hp === roh && SP.BOSSES[P5.boss].credits === rohCr;
      const Br = SP.ENDLOS.brennt; S.endlos.kampf = Br.ab - 1; sys.endlosSchritt(0.5); const h2 = B.hp === B.maxhp; S.endlos.kampf = Br.ab + 1; sys.endlosSchritt(1); const h3 = t.near(B.hp, B.maxhp * (1 - Br.je));
      const c5 = SP.save.credits; sys.kill(B); S.overT = 0; schritt(); G.stop();
      ok('EF Boss-Etappe: Leben nach der Gefahr, seine Uhr läuft schneller, seine Münzen sind der Abschlussanteil, ab ' + Br.ab + ' s Kampf verliert er ' + Math.round(Br.je * 100) + ' % je Sekunde; sein Ende zahlt Prämie und Meilenstein',
        v5 && h1 && h2 && h3 && L().nr === 6 && L().sum.bosse === 1 && SP.save.credits === c5 + S.credits + P5.endlos.einnahme.praemie + SP.endlosMeilPraemie(6));   // dazu der Meilenstein der fünften Etappe (js/model/endlos.js)

      /* Etappe 10: Vergleich mit dem eigenen Besten; Zulage in die Veredelungskasse */
      for (let i = 6; i < 10; i++) { const x = L(); act.endlosEtappe({ id: x.id, nr: x.nr, cr: 0, praemie: 0, t: 60, gef: SP.endlosGefahr(ART, x.c, x.nr), weg: SP.endlosWeg(planVon(x)) }); }
      const P10 = planVon(L()), z10 = P10.endlos.einnahme.zulage, f0 = SP.fonds(); tu('endlosLos'); D().credits = P10.endlos.einnahme.muenzen / 2; ende('lose'); const zn = SP.fonds() - f0, h1b = body.textContent.indexOf('for the refinement fund') > 0;
      tu('endlosLos'); D().t = SP.ENDLOS.zulage.dauer / 4; ende('lose', 0); const zt = SP.fonds() - f0 - zn; tu('endlosLos'); ende('lose', 0); const z0 = SP.fonds() - f0 - zn - zt;   // nichts abgeschossen: Es zählt die Flugzeit, sofortiges Sterben bringt nichts
      tu('endlosLos'); ende('win', 0); const zs = SP.fonds() - f0 - zn - zt - z0, zk = body.querySelector('.el-ziel');
      ok('EF Etappe 10 geschafft: Karte mit Flugzeit und Wiederholungen; die Zulage gibt es ganz für den Sieg, für die Niederlage anteilig nach Münzen oder Flugzeit (' + [z10, zn, zt, z0, zs].join() + ')', z10 > 0 && zs === z10 && Math.abs(zn - z10 * SP.ENDLOS.zulage.niederlage / 2) <= SP.COINS.round && Math.abs(zt - z10 * SP.ENDLOS.zulage.niederlage / 4) <= 0.02 * z10 && z0 < 0.02 * z10 && h1b && !!zk && zk.textContent.indexOf('Stage 10 reached') === 0 && zk.textContent.indexOf('your first mark') > 0 && SP.endlosZiel(ART, 10).w === 3);
      act.endlosVerlassen(); UI.show('endlos'); ok('EF Endlos-Menü: Bestwerte bis Etappe 10 auf der Karte der Art', body.querySelector('[data-art="' + ART + '"] .el-ziele').textContent.indexOf('To stage 10') === 0 && !body.querySelector('[data-art="neu"] .el-ziele')); act.endlosBetreten(ART);

      /* Danach die Kampagne: unverändert spielbar */
      tu('nav', 'kampagne'); const a1 = SP.endlosAktiv() === null && !!L();
      tu('start', 0); S = D();
      const a2 = S.endlos === null && S.idx === 0 && S.L === SP.stageLevel(LV[0], 0) && !$('stage').classList.contains('endlos') && Object.keys(SP.save.completed).length === 6 && SP.runLive() < 0;
      G.setPaused(true); const a3 = !!O.querySelector('[data-act="retry"]') && !O.querySelector('[data-act="endlosStop"]'); G.stop();
      ok('EF Kampagne nach dem Lauf: der Lauf ruht, die Mission fliegt wie zuvor, die Pause ist die der Kampagne', a1 && a2 && a3 && L().nr === 11);
    } finally {
      if (G.dev().S) G.stop();
      SP.saveReadonly = keepRo; SP.persist = keepPersist; O.className = ''; O.innerHTML = ''; $('stage').classList.remove('endlos');
      SP.resetSave(); UI.show('menu');
    }
  });
})();
