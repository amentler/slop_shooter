/* Prüfhilfe der Hintergrundwelten, von bilder.ps1 vor dem Laden in die Seite gesetzt; gehört nicht zum Spiel.
   SCHAU(id, wann): fliegt die Mission im Zeitraffer bis wann (Anteil 0..1 der Mission über alle Etappen oder 'boss') und misst die Kulisse.
   SCHAU.kontrast(): schwächster Kontrast der Gegnergeschosse gegen die hellste Stelle. */
(function () {
  'use strict';
  if (window.top !== window) return;
  let s0 = 12345; Math.random = function () { s0 = (s0 * 1103515245 + 12345) % 2147483648; return s0 / 2147483648; };
  const SCHAU = window.SCHAU = function (id, wann, blitz) {
    const i = SP.LEVELS.findIndex(function (l) { return l.id === id; }), welt = SP.gfx.welt, n0 = SP.stagesOf(SP.LEVELS[i]).length, et = wann === 'boss' ? n0 - 1 : Math.min(n0 - 1, Math.floor(wann * n0)), L = SP.stageLevel(SP.LEVELS[i], et);
    SP.runForce = et; if (wann !== 'boss') wann = wann * n0 - et;   // Anteil über die ganze Mission: Etappe und Anteil darin
    const b = document.createElement('button'); b.dataset.act = 'start'; b.dataset.arg = i; b.hidden = true; document.body.appendChild(b); b.click(); b.remove();
    welt.fertig(id); SP.gfx.quality.halten();
    let S = SP.game.dev().S, ende = 0; L.waves.forEach(function (w) { ende = Math.max(ende, w[0]); });
    const vor = function (n) { SP.game.simulate(n, 2); S.p.inv = 1; S.p.hull = S.st.hull; };
    if (wann === 'boss') { while (S.t < 400 && !S.boss && !S.over) vor(0.1); for (let k = 0; k < 70 && !S.over; k++) { vor(0.1); if (S.boss) S.boss.hp = Math.max(S.boss.hp, S.boss.maxhp * 0.9); } }
    else while (S.t < Math.max(1.5, ende * wann)) vor(0.1);
    if (blitz) { let n = 0; do vor(0.05); while (++n < 1200 && !(welt.stand().blitz > 0.9 && welt.stand().blitzNr % 3 === 1)); }
    const m = welt.messen(S), v = welt.messen(S, true), k = SCHAU.kontrast(m.max), km = SCHAU.kontrast(m.mitte); SP.gfx.render();
    return { etappe: S.stage + 1 + '/' + S.stages, t: Math.round(S.t), kulisse: Math.round(welt.stand().weg * 100) / 100, webgl: welt.webgl(), median: +m.median.toFixed(4), p99: +m.p99.toFixed(4), max: +m.max.toFixed(4), kontrast: k, mitte: km, licht: v.max.toFixed(2) + ' unten ' + v.unten.toFixed(3) + ' Anteil ' + v.ueber.toFixed(3), speicherMB: Math.round(welt.speicher() / 1e5) / 10 };
  };
  SCHAU.farben = function () {
    const f = { '#ff2e5e': 1, '#ff3d6e': 1, '#8ffaff': 1, '#a97dff': 1, '#ffb03d': 1, '#ff2ea6': 1, '#ff3df0': 1 }, z = function (o) { for (const k in o) if (/^#[0-9a-f]{6}$/i.test(o[k].color) && (o[k].fire || o[k].gun || o[k].blast || o[k].arc)) f[o[k].color] = 1; };
    z(SP.ENEMIES); for (const k in SP.BOSSES) f[SP.BOSSES[k].color] = 1;
    for (const k in SP.gfx.GEFAHR) f[SP.gfx.GEFAHR[k]] = 1;
    return Object.keys(f);
  };
  SCHAU.kontrast = function (hell) { let min = 99, wer = ''; SCHAU.farben().forEach(function (c) { const v = (SP.gfx.welt.leuchtdichte(c) + 0.05) / (hell + 0.05); if (v < min) { min = v; wer = c; } }); return min.toFixed(2) + ' ' + wer; };
})();
