/* Selbsttest „Anzeigen im Flug" (?selftest=1): Zeichen und Wörter der vier Balken, Warnungen, Pause, Zeichen in den Menüs. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, UI = SP.ui, keep = SP.exportSave(), hud = G.sys.hud;
    const q = function (x) { return document.querySelector(x); }, wort = function (k) { return q('#hud .hb.' + k + ' .hb-w').textContent; }, hat = function (k, c) { return q('#hud .hb.' + k).classList.contains(c); };
    const IDS = ['hull', 'shield', 'heat', 'energy'], worte = function () { return IDS.map(wort).join(); };
    SP.resetSave(); UI.actions.start(0); let S = G.S, p = S.p;
    const setz = function (heat, energie, o) { p.heat = heat; p.energy = S.st.energyCap * energie; p.overheat = !!(o && o.over); p.aus = o && o.aus || 0; p.warn = p.aus ? 2 : energie <= 0.1 ? 2 : energie <= 0.25 ? 1 : 0; hud(); };
    setz(0, 1);
    ok('A Vor jedem der vier Balken steht sein eigenes Zeichen; der Block bleibt 44 px hoch', new Set(IDS.map(function (k) { return q('#hud .hb.' + k + ' svg path').getAttribute('d'); })).size === 4 && q('#hud .bars').offsetHeight === 44);
    const w1 = worte(); S.t = 10; hud(); const w2 = worte(); SP.importSave(SP.exportSave()); UI.actions.start(0); S = G.S; p = S.p; setz(0, 1);
    ok('A Der erste Flug zeigt kurz die Namen, danach nie wieder', w1 === 'Leben,Schild,Hitze,Energie' && w2 === ',,,' && worte() === ',,,' && SP.save.balken === 1);
    setz(79, 1); const h1 = wort('heat'); setz(80, 1); const h2 = wort('heat') + hat('heat', 'warn'); setz(76, 1); const h3 = wort('heat'); setz(73, 1);
    ok('A Hitze ab 80 warnt mit „Heiß" und flattert nicht an der Schwelle', h1 === '' && h2 === 'Heißtrue' && h3 === 'Heiß' && wort('heat') === '' && !hat('heat', 'warn'));
    setz(95, 1, { over: true }); const o1 = wort('heat') === 'Überhitzt' && q('#hud-weapons').classList.contains('pause') && getComputedStyle(q('#hud-weapons .wb.on'), '::after').backgroundImage !== 'none'; setz(60, 1);
    ok('A Überhitzt: Wort am Balken und Flamme auf den Waffenknöpfen, bis es abkühlt', o1 && !q('#hud-weapons').classList.contains('pause'));
    const e0 = hat('energy', 'ruhig'); setz(0, 0.55); const e1 = !hat('energy', 'ruhig') && wort('energy') === ''; setz(0, 0.2); const e2 = wort('energy'); setz(0, 0, { aus: 1.5 }); const e3 = wort('energy') + hat('energy', 'over'); setz(0, 0.9);
    ok('A Energie: voll zurückgenommen, unter 60 % deutlich, ab 25 % „Low power", im Ausfall „No power"', e0 && e1 && e2 === 'Low power' && e3 === 'No powertrue' && wort('energy') === '' && hat('energy', 'ruhig'));
    let n = 0; const mo = new MutationObserver(function () {}); mo.observe(q('#hud .bars'), { subtree: true, childList: true, attributes: true, characterData: true }); for (let i = 0; i < 30; i++) hud(); n = mo.takeRecords().length; mo.disconnect();
    ok('A Ohne Änderung bleibt der Seitenbaum unberührt', n === 0);
    S.boss = { def: { name: 'Arachne' }, hp: 50, maxhp: 100 }; const unten = function () { return Math.max.apply(null, Array.from(document.querySelectorAll("#hud .bars, #hud .bars *")).map(function (x) { return x.getBoundingClientRect().bottom; })); };
    setz(0, 1); const a1 = unten(); setz(90, 0.1); const a2 = unten(), b = q('#hud-boss').getBoundingClientRect(); S.boss = null; setz(0, 1);
    ok("A Der Bossbalken steht unter den vier Balken, auch wenn Hitze und Energie zugleich warnen (Luft " + (b.top - a2).toFixed(1) + " px)", b.height > 0 && b.top >= Math.max(a1, a2));
    G.setPaused(true); const l = document.querySelectorAll('#overlay .legende dt'); ok('A Die Pause erklärt alle vier Balken mit Zeichen', l.length === 4 && document.querySelectorAll('#overlay .legende svg').length === 4); G.setPaused(false);
    UI.actions.quit(); UI.show('werkstatt'); const m1 = !!q('.dock-stats .wb-r.hitze .zei.heat') && !!q('.dock-stats .wb-r.energie .zei.energy'); UI.show('hangar');
    ok('A Dieselben Zeichen stehen in Werkstatt und Hangar', m1 && !!q('.hg-stat .zei.hull') && !!q('.hg-stat .zei.shield'));
    SP.importSave(keep); UI.show('menu');
  });
})();
