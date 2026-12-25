/* Selbsttest „Stufe und Nummer" (?selftest=1): Stärke und Platz einer Mission sind getrennt (js/data/stufen.js). Eine elfte Probemission wird
   vor das Herzwerk geschoben: Es behält seine Stärke, die Kampagne zählt elf Missionen, und nur das Herzwerk beendet sie. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, UI = SP.ui, LV = SP.LEVELS, n0 = LV.length, keep = SP.exportSave(), rng = SP.rng, begin = SP.audio.begin;
    const mulde = function (n) { return function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; }; };
    ok('S jede Mission hat eine Stufe von 1 bis ' + SP.STUFE_MAX + ', jede Stufe kommt vor, die Stärke fällt nie von Mission zu Mission, das Finale ist die letzte',
      LV.every(function (l, i) { return l.stufe >= 1 && l.stufe <= SP.STUFE_MAX && l.stufe % 1 === 0 && (!i || l.stufe >= LV[i - 1].stufe); }) && new Set(LV.map(function (l) { return l.stufe; })).size === SP.STUFE_MAX && LV[n0 - 1].id === SP.FINALE);
    ok('S alle Tabellen nach Stärke sind für jede Stufe da', SP.SCHADEN_NORMAL.length === SP.STUFE_MAX && SP.ARMS.carry.length === SP.STUFE_MAX && SP.WEAPON_DROP.lvl.length === SP.STUFE_MAX && SP.songs.play.length === SP.STUFE_MAX);
    ok('S Missionen lassen sich nach Kennung nennen, Index und Testgelände bleiben', SP.missionIdx(SP.FINALE) === n0 - 1 && SP.missionIdx('3') === '3' && SP.missionIdx('test') === 'test');

    /* Alles, was im Flug an der Stärke hängt, als Text */
    const flug = function (id) {
      let lied = null; SP.resetSave(); SP.save.unlocked = LV.length; SP.rng = mulde(5); SP.audio.begin = function (nr) { lied = nr; };
      try { G.start(SP.missionIdx(id)); } finally { SP.audio.begin = begin; }
      const S = G.S, D = G.dev(), waffen = []; S.weapons = [];
      Object.keys(SP.ARMS.carry[SP.STUFE_MAX - 1]).forEach(function (typ) { for (let i = 0; i < 6; i++) { const e = D.spawnEnemy(typ, 200, 100); waffen.push(typ + ' ' + (e && e.arm ? e.arm.w.id + ':' + e.arm.w.lvl : '-')); } });
      const r = JSON.stringify([S.stufe, S.L.id, S.L.boss, S.L.hpMul, S.queue, lied, waffen, SP.game.sys.gegnerTempo(), SP.game.sys.ansage(null, 1), SP.hilfeRegel(S.idx), SP.dropLevels(SP.stufe(S.idx)), ['vorhalt', 'zielt', 'faecher', 'tempo', 'takt', 'flug'].map(function (k) { return SP.foe(k, S.stufe); })]);
      G.stop(); return r;
    };
    const vorher = LV.map(function (l) { return flug(l.id); }), alt = LV.map(function (l) { return l.id; }), szen = SP.SZENARIEN.every(function (s) { return LV[s.m] && (LV[s.m].id === s.mis || LV[s.m].stufe === SP.MISSION[s.mis].stufe); });
    ok('S Szenarien zeigen auf ihre Mission; gibt es sie in dieser Fassung nicht, auf die derselben Stufe', szen);

    const probe = Object.assign({}, LV[n0 - 2], { id: 'probe-elf', name: 'Probe', first: 1000 });
    LV.splice(n0 - 1, 0, probe);
    try {
      ok('S Probemission: jede andere Mission fliegt mit unveränderter Stärke, Beute, Musik und Aufstellung', alt.every(function (id, i) { return flug(id) === vorher[i]; }) && SP.stufe(n0) === SP.STUFE_MAX && SP.stufe(n0 - 1) === probe.stufe);
      SP.rng = rng; SP.resetSave(); const s = SP.save, A = SP.act; LV.slice(0, n0 - 1).forEach(function (l) { s.completed[l.id] = true; }); s.unlocked = n0;
      const a = SP.kampagneFertig(), r1 = A.missionEnd({ idx: n0 - 1, win: true, credits: 0, earned: 0 }), b = SP.kampagneFertig(), offen = s.unlocked;
      UI.show('menu'); UI.show('kampagne'); const tafeln = function () { return [].map.call(document.querySelectorAll('.ka-g > .ka-t'), function (e) { return getComputedStyle(e).gridColumnStart.replace('auto', '') + getComputedStyle(e).gridColumnEnd.replace('auto', ''); }); }, k1 = tafeln();
      const r2 = A.missionEnd({ idx: n0, win: true, credits: 0, earned: 0 }), c = SP.kampagneFertig(); UI.show('menu'); UI.show('kampagne'); const k2 = tafeln();
      ok('S Probemission: zahlt ihren Erstbonus und öffnet das Herzwerk, erst das beendet die Kampagne', !a && r1.first === 1000 && !b && offen === n0 + 1 && r2.first === LV[n0].first && c && s.unlocked === n0 + 1);
      ok('S Kampagnenseite: die letzte Tafel füllt ihre Zeile, nach dem Ende steht der Rückblick daneben (' + k1[n0] + ', ' + k2.length + ')', k1.length === n0 + 1 && k1[n0] === 'span 2' && k2.length === n0 + 2 && k2[n0].indexOf('span 2') < 0 && k2[n0].indexOf('span 3') < 0);
      const p = SP.endlosPlan({ seed: 11, c: n0 + 1, art: 'schiff', weg: [] }, 30, 0); ok('S Endlosmodus: die Gefahr rechnet höchstens mit ' + SP.STUFE_MAX + ' Missionen', p.endlos.c === SP.STUFE_MAX && p.endlos.stufe === SP.STUFE_MAX - 1);
      const text = SP.exportSave(); SP.resetSave(); SP.importSave(text); ok('S Export und Import mit elf Missionen erhalten Fortschritt und Freigabe', SP.save.completed['probe-elf'] === true && SP.save.unlocked === n0 + 1 && SP.kampagneFertig());
    } finally { SP.audio.begin = begin; SP.rng = rng; LV.splice(LV.indexOf(probe), 1); G.stop(); UI.show('menu'); SP.importSave(keep); }
    ok('S danach ist die Kampagne wieder die alte', LV.length === n0 && LV.map(function (l) { return l.id; }).join() === alt.join());
  });
  SP.selftests[SP.selftests.length - 1].fassung = 1;   // rechnet mit den zehn alten Missionen (js/main.js, selftest)
})();
