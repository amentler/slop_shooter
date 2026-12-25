/* Spielerwaffen in Gegnerhand: was ein Gegner tragen darf und was davon fällt (WAFFEN.md 5.6; Werte: SP.ARMS). */
(function () {
  'use strict';
  const SP = window.SP;
  /* Darf ein Gegner die Waffe id tragen? Heute jede vorhandene Trägerform; Felder und Auren wären ausgeschlossen. */
  SP.gegnerTauglich = function (id) { return SP.has(SP.MODULES, id) && ['bullet', 'orb', 'beam', 'flame', 'front'].indexOf(SP.MODULES[id].m.form || 'bullet') >= 0; };
  /* Beute zur getragenen Waffe key in Mission nr (1-basiert): dieselbe Waffe, Stufe aus dem Band der Mission, nie über der
     getragenen, nie die höchste. Liefert { id, lvl } oder null, wenn in der Mission keine passende Stufe fallen darf. */
  SP.gegnerDrop = function (key, nr) {
    const p = SP.parseKey(key), row = SP.dropLevels(nr), G = SP.ARMS.lvl, ls = [], ws = [];
    let sum = 0;
    if (nr > SP.WEAPON_DROP.ZEILE) while (p.lvl < row.length && !(row[p.lvl - 1] > 0)) p.lvl++;   // Kampagne ab Fassung 2: trägt er weniger, als hier fällt, gilt die kleinste Stufe der Mission
    for (let l = Math.min(p.lvl, row.length, SP.WEAPON_MAX_LVL - 1); l >= 1; l--) if (row[l - 1] > 0) { const g = G[Math.min(G.length - 1, p.lvl - l)]; ls.push(l); ws.push(g); sum += g; }
    if (!ls.length) return null;
    let r = SP.rng() * sum, i = 0;
    while (i < ls.length - 1 && (r -= ws[i]) >= 0) i++;
    return { id: p.id, lvl: ls[i] };
  };
})();
