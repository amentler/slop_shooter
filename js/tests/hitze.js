/* Selbsttest „Passend drosseln" (?selftest=1): Knopf im Blatt der Schiffswerte, Rücknahme, einmaliger Hinweis in Werkstatt und
   Zwischenstation. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, tap = t.tap, UI = SP.ui, keep = SP.exportSave(), q = function (x) { return document.querySelector(x); };
    const K = 'blase_flamme_kanone_streu:3:10:3', heiss = function () { const st = SP.shipStats(SP.save.ship); return SP.heatInfo(SP.shipLoadout(st), st).secs; };
    const setz = function (keys, heiz) {
      SP.resetSave(); const s = SP.save; s.inv = {}; keys.forEach(function (k) { s.inv[k] = (s.inv[k] || 0) + 1; });
      s.slots = s.slots.map(function (x, i) { return keys[i] || null; }); s.credits = 777; s.heiz = heiz; SP.fixSlots(); UI.ws.select(null); return s;
    };
    const besitz = function (s) { return Object.keys(s.inv).reduce(function (n, k) { const p = SP.parseKey(k); return n + s.inv[k] * (p.lvl * 100 + p.rate * 10 + p.crit); }, 0); };
    /* Knopf: heiß, ein Tipp, kühl, zurück */
    let s = setz([K, K], 1); UI.show('werkstatt'); const b0 = besitz(s), z0 = JSON.stringify(s.slots), h0 = heiss();
    const v = SP.drosselVorschlag(), da = !q('[data-act="drosselAlle"]') && tap('.dock-stats') && !!q('#ws-detail.werte [data-act="drosselAlle"]'), text = da && q('[data-act="drosselAlle"]').textContent, gross = da && q('[data-act="drosselAlle"]').offsetHeight >= 44;
    ok('H Ohne alten Spielstand kein Hinweis; Tipp auf die Hitzemarke zeigt „' + text + '" ab 44 px', h0 < 20 && v.aendert && da && gross && text === (v.haelt ? 'Throttle to fit' : 'Throttle as far as possible'));
    const zu = tap('[data-act="drosselAlle"]') && heiss() > h0 && (!v.haelt || heiss() === Infinity) && s.credits === 777 && besitz(s) === b0 && JSON.stringify(s.slots) !== z0;
    ok('H Ein Tipp drosselt alle Waffen, kostenlos und ohne Verlust; der Knopf ist danach „Rückgängig"', zu && !q('[data-act="drosselAlle"]') && !!q('[data-act="drosselUndo"]'));
    ok('H Rückgängig stellt die Feuerraten wieder her', tap('[data-act="drosselUndo"]') && JSON.stringify(s.slots) === z0 && heiss() === h0 && s.credits === 777 && !!q('[data-act="drosselAlle"]'));
    /* Hinweis: einmal je altem Spielstand */
    s = setz([K, K], 0); UI.show('menu'); UI.show('werkstatt'); const a1 = /now builds more heat/.test(q('#ws-detail').textContent) && s.heiz === 1, a2 = tap('#ws-detail [data-act="drosselAlle"]') && !!q('#ws-detail.heiz [data-act="drosselUndo"]');
    const a3 = tap('#ws-detail [data-act="heizZu"]') && !q('.heiz'); UI.show('menu'); s.slots = JSON.parse(z0); s.inv = {}; s.inv[K] = 2; UI.show('werkstatt');
    ok('H Alter Spielstand, Schiff rot: der Hinweis erscheint einmal mit demselben Knopf und lässt sich schließen', a1 && a2 && a3 && !q('.heiz'));
    s = setz([SP.key(SP.START_WEAPON, 1)], 0); UI.show('menu'); UI.show('werkstatt'); ok('H Alter Spielstand, Schiff kühl: kein Hinweis', !q('.heiz') && s.heiz === 1);
    s = setz([K, K], 0); const L = SP.LEVELS[1]; s.unlocked = 3; s.run.at[L.id] = { st: 1 }; s.run.live = L.id; UI.show('menu'); UI.show('station');
    const c1 = !!q('.st-heiz [data-act="drosselAlle"]') && tap('.st-heiz [data-act="heizZu"]') && !q('.st-heiz') && !!q('.station');
    ok('H Zwischenstation: derselbe Hinweis als Karte', c1 === true);
    s = setz([K, K], 1); SP.LEVELS.slice(0, 4).forEach(function (l) { s.completed[l.id] = true; }); UI.show('menu'); const e0 = SP.act.endlosStart('schiff', { ersetzen: true }).ok; s.heiz = 0; UI.show('endlos'); const e1 = SP.save.credits, sl = JSON.stringify(SP.save.slots);
    ok('H Station des Endlosmodus: derselbe Hinweis, drosseln und rückgängig', e0 && tap('.el-station .st-heiz [data-act="drosselAlle"]') && JSON.stringify(SP.save.slots) !== sl && tap('.el-station .st-heiz [data-act="drosselUndo"]') && JSON.stringify(SP.save.slots) === sl && SP.save.credits === e1);
    SP.act.endlosVerlassen(); SP.act.endlosEnde('schiff');
    UI.show('menu'); const alt = JSON.parse(SP.exportSave()); delete alt.heiz; SP.importSave(JSON.stringify(alt)); const m = SP.save.heiz === 0; SP.resetSave();
    ok('H Merker: fehlt er im Spielstand, steht der Hinweis noch aus; ein neuer Spielstand hat ihn schon', m && SP.save.heiz === 1);
    UI.ws.select(null); UI.show('menu'); SP.importSave(keep);
  });
})();
