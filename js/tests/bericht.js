/* Selbsttest des Berichts (?selftest=1): Mitschrift je Ausgang, Deckel, unlesbarer Speicher, Exporttext, keine Wirkung auf den Flug.
   Der Bericht liegt im Selbsttest nur im Arbeitsspeicher (js/model/bericht.js). */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, B = SP.bericht, keep = SP.exportSave(), rng = SP.rng, ro = SP.saveReadonly, KEY = SP.META.saveKey, kept = localStorage.getItem(KEY), real = localStorage.getItem(B.KEY);
    const letzter = function () { const l = B.alle(); return l[l.length - 1]; };
    const flug = function (i, st) { SP.resetSave(); SP.save.unlocked = SP.LEVELS.length; G.start(i, st || 0); return G.S; };
    const laufe = function (s) { for (let i = 0; i < s * 60 && G.S && !G.S.ended; i++) G.dev().update(1 / 60); };

    B.loeschen(); SP.saveReadonly = true; flug(0); const aus = !G.S.ber; laufe(6); G.stop();
    ok('R Entwicklerläufe werden nicht mitgeschrieben', aus && B.alle().length === 0);

    /* gleicher Zufall, einmal mit und einmal ohne Mitschrift: der Flug bleibt gleich */
    const lauf = function (mit) {
      let a = 5; SP.rng = function () { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
      SP.saveReadonly = true; SP.resetSave(); SP.saveReadonly = !mit; G.start(3, 0); const da = !!G.S.ber, S = G.S; laufe(25);
      const r = [S.t, S.kills, S.credits, S.p.hull, S.p.shield, S.p.heat, S.p.energy, S.enemies.length, S.eb.length, a].join();
      SP.saveReadonly = true; G.stop(); SP.rng = rng; return [da, r];
    };
    const l1 = lauf(true), l2 = lauf(false);
    ok('R Mitschreiben ändert weder den Flug noch den Zufall', l1[0] && !l2[0] && l1[1] === l2[1]);

    SP.saveReadonly = false; B.loeschen();
    let S = flug(0), p = S.p; const g0 = SP.save.credits, strom = SP.energieBilanz(S.st, S.weapons);
    S.queue.length = 0; S.qi = 0; S.bossSpawned = true; S.t = 61; p.shield = 5; p.inv = 0; G.sys.hurt(8, { def: { name: 'Jäger' } }, 0, 1); p.inv = 0; G.sys.hurt(2, { wer: 'Glut' }, 0, 1);
    p.overheat = true; p.heat = 100; p.energy = 0; p.aus = 1; G.sys.berichtSchritt(0.5); G.sys.berichtSchritt(0.5); p.overheat = false; G.sys.berichtSchritt(0.5);
    S.credits = 40; G.stop(); let v = letzter();
    ok('R Abbruch: Mission, Schaden nach Hülle und Schild, Verursacher, Hitze, Energie und Geld stimmen', v && v.aus === 'abbruch' && v.m === 1 && v.e === 1 && v.von === 1 && v.t === 61 && v.treffer === 2 && v.schild === 5 && v.huelle === 5 &&
      v.wer.join('|') === 'Jäger,1,8|Glut,1,2' && v.minuten.join() === '0,10' && v.heiss.join() === '1,1' && v.energie.join() === '1.5,1.5,0' && v.max.join() === '70,50' && v.strom.length === SP.STROM.length + 1 && Math.abs(v.strom.slice(1).reduce(function (a, x) { return a + x; }, 0) - strom.hoechst) < 0.5 && Math.abs(v.strom[0] - strom.ertrag) < 0.06 && v.tun.join() === '0,0' && v.skill === 0 && !v.wdh && !v.kauf && v.geld.join() === g0 + ',' + (g0 + 40) && !v.durch && v.schiff === 'vanguard' && v.waffen[0] === SP.save.slots[0]);
    flug(0); G.stop();
    ok('R Abbruch in den ersten Sekunden zählt nicht', B.alle().length === 1);

    S = flug(1, 1); S.p.shield = 0; S.p.hull = 1; S.p.inv = 0; G.sys.hurt(50, { src: { def: { name: 'Hydra' } } }, 0, 1); laufe(4); v = letzter();
    const e1 = G.S.ended; G.stop();
    ok('R Zerstörung: Etappe und letzter Treffer, der Flug steht genau einmal im Bericht', e1 && v.aus === 'verloren' && v.m === 2 && v.e === 2 && v.durch === 'Hydra' && v.huelle === 1 && B.alle().length === 2);

    S = flug(1, 0); S.over = 'win'; S.overT = 0.1; laufe(1); G.stop(); const w1 = letzter().aus;
    S = flug(0); const e = G.dev().spawnEnemy('jaeger', 100, 100); S.boss = e; e.maxhp = 100; e.hp = 100; G.sys.berichtSchritt(2); S.boss = null; S.over = 'win'; S.overT = 9; G.stop(); v = letzter();
    ok('R Etappe und Sieg, auch wenn nach dem Boss sofort verlassen wird', w1 === 'etappe' && v.aus === 'sieg' && v.boss.join() === 'Fighter,2,0' && B.alle().length === 4);

    SP.resetSave(); SP.save.credits = 1e6; const k1 = SP.act.buyWeapon('streu'), k2 = SP.act.buyAttr('hull'); SP.act.buyAttr('nix'); SP.save.completed[SP.LEVELS[0].id] = true;
    G.start(0); G.S.ber.treffer = 1; G.stop(); v = B.alle().pop(); G.start(0); G.S.ber.treffer = 1; G.stop();
    ok('R Einkäufe seit dem letzten Flug stehen genau einmal im Bericht, Wiederholungen sind vermerkt', k1.ok && k2.ok && v.kauf[0] === k1.cost + k2.cost && v.kauf[1] === SP.MODULES.streu.name + ', Hull' && v.wdh === 1 && !B.alle().pop().kauf);
    B.loeschen(); for (let i = 0; i < 4; i++) B.neu({ t: i });

    /* Exporttext, Import, Deckel, Unlesbares */
    SP.importSave(SP.exportSave()); const o = JSON.parse(SP.exportText()), vor = SP.exportSave();
    ok('R Exporttext enthält Spielstand und Versuche; der Import nimmt ihn an und lässt den Bericht liegen', o.v === 4 && o.credits === SP.save.credits && o.bericht.versuche.length === 4 && !('bericht' in SP.save) &&
      SP.importSave(SP.exportText()) && SP.exportSave() === vor && !('bericht' in SP.save) && B.alle().length === 4);
    for (let i = 0; i < 60; i++) B.neu(Object.assign({}, v, { t: i }));
    const n1 = B.alle(); const klein = n1.length <= B.MAX && n1[n1.length - 1].t === 59 && SP.exportText().length < B.ZEICHEN + 4000;
    B.neu({ fuell: new Array(B.ZEICHEN).join('x') }); const n2 = B.alle().length;
    ok('R Bericht bleibt klein: höchstens ' + B.MAX + ' Versuche und ' + B.ZEICHEN + ' Zeichen, die ältesten fallen weg', klein && n1.length > 15 && n2 === 1);
    const kaputt = ['{nix', '42', 'null', '[1,null,"x",[2]]'].every(function (x) { B.roh(x); return B.alle().length === 0 && JSON.parse(SP.exportText()).bericht.versuche.length === 0; });
    B.neu(v); ok('R unlesbarer Bericht zählt als leer und wird beim nächsten Flug ersetzt, der Spielstand bleibt', kaputt && B.alle().length === 1 && SP.exportSave() === vor);
    SP.act.resetSave(); ok('R Spielstand löschen löscht auch den Bericht', B.alle().length === 0 && localStorage.getItem(B.KEY) === real);

    SP.saveReadonly = ro; if (kept === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, kept);
    SP.importSave(keep); SP.ui.show('menu');
  });
})();
