/* Besonderheiten der Schiffe aus js/data/ships-more.js, als Aufsatz auf stats.js und actions.js: Sammelreichweite (reach),
   Co-Pilot-Schaden (coDmg), Energieerzeugung (gen, strom) und -speicher (speicher), drehbare Waffenplätze (art 'turm') und die Freischaltung nach
   Missionen (unlock). Schiffe ohne diese Felder rechnen genau wie zuvor. */
(function () {
  'use strict';
  const SP = window.SP, stats = SP.shipStats, loadout = SP.loadout, buy = SP.act.buyShip;

  SP.shipStats = function (id, extra) {
    const d = SP.SHIPS[id], st = stats(id, extra);
    if (d.reach) { st.reach *= d.reach; st.coinReach *= d.reach; }
    if (d.coDmg) st.coDmg *= d.coDmg;
    if (d.strom) st.energyGen += d.strom;
    if (d.gen) st.energyGen *= d.gen;
    if (d.speicher) st.energyCap *= d.speicher;
    return st;
  };
  SP.loadout = function (keys, st, coKey, wcool, shipId, frei) {
    const list = loadout(keys, st, coKey, wcool, shipId, frei);
    list.forEach(function (w) { if (w.art === 'turm') w.aim = true; });
    return list;
  };

  /* Wie viele Missionen fehlen noch, bis es das Schiff zu kaufen gibt? 0 = kaufbar oder schon im Besitz. */
  SP.shipLock = function (id) {
    return SP.has(SP.save.ships, id) ? 0 : Math.max(0, (SP.SHIPS[id].unlock || 0) - SP.completedCount());
  };
  SP.act.buyShip = function (id) {
    if (SP.has(SP.SHIPS, id) && SP.shipLock(id) > 0) return { ok: false, why: 'locked' };
    return buy(id);
  };
})();
