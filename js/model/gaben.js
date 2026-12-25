/* Besondere Belohnungen der Konzeptmissionen (KAMPAGNE.md 1): einmal, beim ersten Sieg. Feld gabe an der Mission (js/data/aufstellung.js) = Name in SP.GABEN.
     zeile   steht im Missionsblatt, solange die Mission offen ist
     gib(L)  legt sie in den Spielstand und liefert den Namen fürs Ergebnisfenster
   Glimmer und die Gestalt des Wingman haben kein eigenes Feld im Spielstand: Sie gehören zu jedem Stand, in dem ihre Mission geschafft ist (SP.gabeDa).
   So kann keine andere Fassung des Spiels sie verlieren. */
(function () {
  'use strict';
  const SP = window.SP, A = SP.act, rein = function (t) { return t.replace(/\u00AD/g, ''); };
  const waffe = function (k, max) { const p = SP.parseKey(k), l = Math.min(max, p.lvl); SP.invAdd(p.id, l, 1); return rein(SP.MODULES[p.id].name); };
  SP.GABEN = {
    glimmer: { mission: 'schleich', zeile: 'Glimmer, a companion that gathers coins', gib: function () { return 'Glimmer, your new companion'; } },
    leihwaffe: { mission: 'ez-morgenstern', zeile: 'One of the five borrowed weapons', gib: function (L) {
      const l = SP.EINSAETZE.filter(function (e) { return e.id === L.leih; })[0].waffen, neu = l.filter(function (k) { return !SP.knows(SP.parseKey(k).id); }), w = neu.length ? neu : l; return waffe(w[Math.floor(SP.rng() * w.length)], 4); } },
    kuehler: { mission: 'kernschmelze', zeile: 'Weapon Cooler, level 4', gib: function () { SP.gearAdd('wkuehler', 4); return 'Weapon Cooler, level 4'; } },
    ebenbild: { mission: 'spiegelbild', zeile: 'A wingman shaped like your ship', gib: function () { SP.save.wing = Math.min(SP.WING_MAX, SP.save.wing + 1); return 'Wingman in the shape of your ship'; } },
    doppel: { mission: 'echo', zeile: 'Your main weapon a second time', gib: function () {
      const s = SP.save, k = s.slots.filter(function (x) { return x && SP.parseKey(x); })[0] || Object.keys(s.inv).filter(function (x) { return SP.parseKey(x); }).sort(function (a, b) { return SP.parseKey(b).lvl - SP.parseKey(a).lvl; })[0];
      return k ? waffe(k, 8) : null; } }
  };
  /* Hat der aktive Spielstand die Gabe n, die mit ihrer Mission kommt? */
  SP.gabeDa = function (n) { return !!(SP.root || SP.save).completed[SP.GABEN[n].mission]; };
  SP.gabeZeile = function (L) { return L.gabe && !SP.save.completed[L.id] ? SP.GABEN[L.gabe].zeile : ''; };
  const ende = A.missionEnd;
  A.missionEnd = function (r) {
    const L = SP.missionVon(r.idx), neu = !!(r.win && L && L.gabe && !SP.save.completed[L.id]), x = ende(r); if (!neu) return x;
    x.gabe = SP.GABEN[L.gabe].gib(L); SP.commit();
    const S = SP.game && SP.game.S; if (x.gabe && S && S.found) S.found.gabe = { name: x.gabe, n: 1, pts: false };
    return x;
  };
})();
