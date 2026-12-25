/* Selbsttest der Etappen (?selftest=1): Aufteilung der Missionen, Gutschrift genau einmal, Abbruch, Zerstörung, Schließen und
   Fortsetzen an jeder Etappengrenze, geschlossener Händler, Wächter, Zwischenstation. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, tap = t.tap, act = SP.act, G = SP.game, UI = SP.ui, LV = SP.LEVELS, R = SP.RUN;
    const n = function (i) { return SP.stagesOf(LV[i]).length; }, wp = function (i) { return SP.save.run.at[LV[i].id]; };
    const each = function (f) { return LV.every(function (l, i) { return f(l, i, n(i)); }); };
    const reload = function () { return SP.importSave(SP.exportSave()); };   // wie Schließen und Öffnen der Seite
    const fly = function (i, st) { SP.resetSave(); SP.save.unlocked = LV.length; G.start(i, st || 0); return G.S; };
    const txt = function (q) { const e = document.querySelector(q); return e ? e.textContent : ''; };

    ok('T Aufteilung: die erste Mission hat eine Etappe und bleibt unverändert, jede andere zwei oder drei', n(0) === 1 && SP.stageLevel(LV[0], 0) === LV[0] && each(function (l, i, k) { return !i || k === 2 || k === 3; }));
    ok('T Schnitt: jede Welle und jedes Gelände liegt in genau einer Etappe, keine Zeit ist negativ', each(function (l) {
      if (!l.stages || l.stages[0].waves) return true;
      const s = SP.stagesOf(l), more = l.stages.reduce(function (a, x) { return a + (x.dazu || []).length; }, 0);
      return s.reduce(function (a, x) { return a + x.waves.length; }, 0) === l.waves.length + more && s.reduce(function (a, x) { return a + x.terrain.length; }, 0) === (l.terrain || []).length &&
        s.every(function (x) { return x.waves.length > 0 && x.waves.concat(x.terrain.map(function (d) { return [d.t]; })).every(function (w) { return w[0] >= 0; }); });
    }));
    ok('T Boss nur in der letzten Etappe, davor ein Wächter mit bekannter Waffe', each(function (l, i, k) {
      for (let s = 0; s < k; s++) { const v = SP.stageLevel(l, s); if (!!v.boss !== (s === k - 1) || (s < k - 1 && !(SP.ENEMIES[v.guard.type] && SP.parseKey(v.guard.arm)))) return false; }
      return true;
    }));
    ok('T Prämien: die Anteile ergeben zusammen genau die Missionsprämie', each(function (l, i, k) { let a = 0; for (let s = 0; s < k; s++) a += R.share[k - 1][s]; return Math.abs(a - 1) < 1e-9; }));

    /* Verstärkung nach der zweiten Niederlage in der Mission, ab Mission 7 nach der dritten in derselben Etappe */
    SP.resetSave(); SP.save.unlocked = LV.length; const tot = function () { return act.missionEnd({ idx: 1, win: false, credits: 0, earned: 0 }); }, H = [], roh = SP.shipStats(SP.save.ship).hull, rohD = SP.shipStats(SP.save.ship).dmg;
    act.stageEnd({ idx: 1, st: 0, credits: 0 }); for (let i = 0; i < 8; i++) { tot(); H.push(Math.round(SP.hilfe(1) * 100)); }
    reload(); const h1 = SP.hilfe(1); G.start(1, 1); const hull = G.S.st.hull, mehrD = G.S.st.dmg / rohD, voll = G.S.p.hull; G.start(1, 0); const andere = G.S.st.hull; G.stop();
    act.setHilfe(false); const aus = SP.hilfe(1); act.setHilfe(true); act.missionEnd({ idx: 1, win: true, credits: 0 });
    ok('T Verstärkung: ab der zweiten Niederlage in der Mission +35 bis +140 % Hülle, Schild und Schaden, abschaltbar, verfällt mit dem Sieg (' + H.join() + ')', H.join() === '0,35,70,105,140,140,140,140' && h1 === 1.4 && Math.abs(mehrD - 2.4) < 1e-9 && hull === Math.round(roh * 2.4) && voll === hull && andere === roh && aus === 0 && SP.hilfe(1) === 0);
    SP.save.unlocked = LV.length; SP.save.run.at[LV[6].id] = { st: 0, pz: 0, fails: 20, hier: 20 }; SP.save.run.at[LV[5].id] = { st: 0, pz: 0, fails: 20, hier: 20 };
    const sp = SP.hilfe(6) === 1 && SP.hilfe(5) === 1.4; SP.save.run.at[LV[6].id].hier = 1; const s2 = SP.hilfe(6); SP.save.run.at[LV[6].id].hier = 2;
    SP.save.run.at[LV[0].id] = { st: 0, pz: 0, fails: 0, hier: 0 }; const f1 = [0, 1, 2, 3, 9].map(function (n) { SP.save.run.at[LV[0].id].fails = n; return Math.round(SP.hilfe(0) * 100); }).join();
    ok('T Verstärkung in Mission 1: schon ab der ersten Niederlage +70 %, je weitere +35 %, bis +140 % (' + f1 + ')', f1 === '0,70,105,140,140');
    ok('T Verstärkung ab Mission 7: ab der zweiten Niederlage in der Etappe, je +15 %, bis +100 %', sp && s2 === 0 && SP.hilfe(6) === 0.15 && SP.verstaerkt({ hull: 100, shield: 10, dmg: 1 }, 1, 6).dmg === 2);
    SP.resetSave(); const w0 = SP.bessereWahl(); SP.save.credits = 1e6; const w1 = SP.bessereWahl();
    ok('T Hinweis auf ein stärkeres Schiff: nur bezahlbar, freigeschaltet, nicht im Besitz und teurer als das geflogene', w0 === null && w1 && !SP.save.ships[w1] && SP.shipLock(w1) <= 0 && SP.SHIPS[w1].price > (SP.SHIPS[SP.save.ship].price || 0));
    { SP.FIND_LOHN = t.lohn; const c0 = SP.save.credits = 1000; SP.save.recipes = {}; SP.invAdd('strahl', 1, 1); SP.invAdd('gewehr', 1, 1); const r = act.research('strahl', 'gewehr');
      const c1 = SP.save.credits, id = r && r.id, von = id && SP.MODULES[id].from; if (von) act.research(von[0], von[1]);
      ok('T Entdeckerlohn: einmal je selbst entdecktem Rezept, kleiner als sein Kaufpreis', r && r.ok && (r.lohn === SP.FIND_LOHN && c1 === c0 + SP.FIND_LOHN && SP.save.credits === c1 && SP.FIND_LOHN > 0 && SP.FIND_LOHN < SP.RECIPE_PRICE)); SP.FIND_LOHN = 0; }

    /* Gutschrift an jeder Grenze, mit Neuladen dazwischen */
    ok('T jede Etappengrenze: Credits und Prämie genau einmal, Neuladen verliert und verdoppelt nichts, am Ende steht die volle Prämie', each(function (l, i, k) {
      SP.resetSave(); const c0 = SP.save.credits;
      for (let s = 0; s < k - 1; s++) {
        act.stageEnd({ idx: i, st: s, credits: 7 });
        const c = SP.save.credits;
        if (!reload() || SP.save.credits !== c || SP.runLive() !== i || SP.runStage(i) !== s + 1 || SP.shopOpen()) return false;
      }
      act.missionEnd({ idx: i, win: true, credits: 7, earned: 7 });
      return SP.save.credits === c0 + 7 * k + l.reward + l.first && SP.shopOpen() && SP.runStage(i) === 0 && !wp(i);
    }));
    ok('T Zerstörung: Wegpunkt bleibt, Händler offen, Etappenprämie nicht doppelt, Bergung höchstens dreimal', each(function (l, i, k) {
      if (k < 2) return true;
      SP.resetSave(); act.stageEnd({ idx: i, st: 0, credits: 0 });
      let c = SP.save.credits;
      for (let d = 1; d <= 5; d++) {
        const r = act.missionEnd({ idx: i, win: false, credits: 100, earned: 1000 }), want = d <= R.salvageMax ? 1000 * R.salvage[k - 1] : 0;
        if (r.salvage !== want || SP.save.credits !== c + 100 + want || SP.runStage(i) !== 1 || !SP.shopOpen()) return false;
        c = SP.save.credits;
      }
      act.runQuit(l.id);
      return SP.runStage(i) === 0 && act.stageEnd({ idx: i, st: 0, credits: 0 }).reward === 0 && SP.save.credits === c;
    }));

    /* im Flug: Abbruch, Wächter, Etappenende. bank() schreibt nur gut, wenn gespeichert werden darf; der Speicher wird zurückgestellt. */
    const ro = SP.saveReadonly, KEY = SP.META.saveKey, kept = localStorage.getItem(KEY);
    SP.saveReadonly = false;
    let S = fly(1, 0); S.credits = 40; G.stop();
    ok('T Abbruch in Etappe 1: Credits bleiben, kein Wegpunkt, Händler offen', SP.save.credits === SP.START_CREDITS + 40 && SP.runStage(1) === 0 && SP.shopOpen());
    act.stageEnd({ idx: 1, st: 0, credits: 0 }); let c = SP.save.credits;
    G.start(1, SP.runStage(1)); G.S.credits = 30; const st2 = G.S.stage; G.stop();
    ok('T Abbruch in Etappe 2: Wegpunkt und Einsatz bleiben, Credits genau einmal', st2 === 1 && SP.save.credits === c + 30 && SP.runStage(1) === 1 && SP.runLive() === 1 && !SP.shopOpen());

    S = fly(1, 0); S.qi = S.queue.length; S.terI = S.terQ.length; S.t = 999;
    G.sys.stageCheck(true); const g = S.guard;
    const g1 = !!g && g.elite && g.arm && g.arm.key === LV[1].stages[0].guard.arm && !S.over;
    let jump = 0, lx = g.x, ly = g.y;
    for (let i = 0; i < 900; i++) { S.p.inv = 1; G.dev().update(1 / 60); if (g.dead) break; jump = Math.max(jump, Math.hypot(g.x - lx, g.y - ly)); lx = g.x; ly = g.y; }
    ok('T Wächter: kommt mit seiner Waffe, bleibt im Bild und bewegt sich ohne Sprung', g1 && g.x > 20 && g.x < SP.gfx.view.W - 20 && g.y > 40 && g.y < 260 && jump < 9);
    S.credits = 50; S.eb.push({}); G.sys.kill(g); c = SP.save.credits;
    const o1 = S.over === 'win' && !S.eb.length && !S.guard && S.banner.txt === 'STAGE 1 CLEARED';
    const paid = S.paid; G.stop();
    ok('T Wächter fällt: die Etappe ist geschafft und auch bei sofortigem Verlassen abgerechnet', o1 && SP.runStage(1) === 1 && SP.save.credits >= c + 50 - paid + SP.stageShare(LV[1], 0) && !SP.save.completed[LV[1].id]);

    SP.saveReadonly = ro;
    if (kept === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, kept);

    /* Händler zu, Werkbank offen */
    SP.save.credits = 1e6; c = SP.save.credits;
    const shut = [act.buyWeapon(Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from && !SP.MODULES[id].unlock; })[0]), act.buyAttr('hull'), act.buyItem('panzer')].every(function (r) { return !r.ok && r.why === 'closed'; }) && (SP.newShip('phantom'), act.selectShip('phantom').why === 'closed');
    SP.save.inv = { 'pistole:1': 1, 'laser:1': 1, 'gewehr:1': 1 };
    ok('T unterwegs: der Händler verkauft nichts, Kombinieren geht', shut && SP.save.credits === c && act.craft('laser:1', 'gewehr:1').ok && SP.invCount('rail:1') === 1);

    /* Oberfläche */
    UI.show('station');
    const u1 = txt('.st-h') === 'Stage 1 cleared' && txt('.st-next h3').indexOf('Stage 2 of 2') === 0 && !document.getElementById('menu-run').hidden;
    const u2 = tap('.st-foot [data-arg="werkstatt"]') && UI.view() === 'werkstatt' && txt('.dock-go').indexOf('Stage 2') > 0 && (UI.wsTab('haendler'), !!document.querySelector('.st-closed'));
    const u3 = tap('#scr-panel [data-act="back"]') && UI.view() === 'station';
    ok('T Zwischenstation: sagt, was geschafft ist und was kommt; Werkstatt und zurück; der Händler erklärt sich', u1 && u2 && u3);
    UI.show('kampagne');
    ok('T Kampagne: Weiter ab Etappe 2, Von vorn fragt nach und setzt zurück', txt('.st-btns .pri').indexOf('Stage 2') > 0 && tap('.st-btns [data-act="runQuit"]') && SP.runStage(1) === 1 && !!(document.querySelector('.st-btns [data-act="runQuit"]').dataset.sure = 1) && tap('.st-btns [data-act="runQuit"]') && SP.runStage(1) === 0 && SP.shopOpen() && !document.querySelector('.st-btns'));

    /* Spielstände */
    const o = JSON.parse(SP.exportSave()); delete o.run;
    ok('T Spielstand ohne Etappen lädt ohne Einsatz, fremde Werte werden begrenzt', SP.importSave(JSON.stringify(o)) && SP.runLive() === -1 && SP.shopOpen() &&
      SP.normRun({ live: 'x', at: { x: 1 } }).live === null && SP.normRun({ live: LV[1].id, at: [] }).live === null && (function () {
        const at = {}; at[LV[1].id] = { st: 99, pz: -4, fails: 'a' }; const r = SP.normRun({ live: LV[1].id, at: at }), e = r.at[LV[1].id];
        return e.st === n(1) - 1 && e.pz === 0 && e.fails === 0 && r.live === LV[1].id;
      })());
    SP.resetSave(); UI.show('menu');
  });
  SP.selftests[SP.selftests.length - 1].fassung = 1;   // rechnet mit den zehn alten Missionen (js/main.js, selftest)
})();
