/* Bilanz der Kampagne für den Rückblick (js/ui/abschluss.js): Flugzeit, Flüge, Abschüsse und wie lange jede Waffe geflogen ist.
   Steht im Spielstand unter bilanz. Fehlt sie dort, obwohl schon Missionen geschafft sind (älterer Stand), hält teil fest, dass erst
   ab dann gezählt wurde. Reihenfolge der besiegten Bosse und Besitz stehen nicht hier, sondern wie immer in completed und inv. */
(function () {
  'use strict';
  const SP = window.SP, has = SP.has, MAX = 1e8;
  const zahl = function (v) { return Math.min(MAX, Math.max(0, +v || 0)); };
  SP.freshBilanz = function () { return { t: 0, fluege: 0, abschuesse: 0, waffen: {}, teil: false }; };
  SP.normBilanz = function (o, begonnen) {
    const b = SP.freshBilanz();
    if (!o || typeof o !== 'object') { b.teil = !!begonnen; return b; }
    b.t = Math.round(zahl(o.t)); b.fluege = Math.floor(zahl(o.fluege)); b.abschuesse = Math.floor(zahl(o.abschuesse)); b.teil = o.teil === true;
    if (o.waffen && typeof o.waffen === 'object') Object.keys(o.waffen).forEach(function (id) { const n = Math.round(zahl(o.waffen[id])); if (has(SP.MODULES, id) && n > 0) b.waffen[id] = n; });
    return b;
  };
  /* Ende eines Flugs (auch einer Etappe): t Sekunden, Abschüsse, Kennungen der Waffen an Bord. Gespeichert wird mit der Gutschrift danach. */
  SP.act.bilanz = function (r) {
    const b = SP.save.bilanz, t = Math.round(zahl(r.t)), da = {}; b.t += t; b.fluege++; b.abschuesse += Math.floor(zahl(r.kills));
    (r.waffen || []).forEach(function (id) { if (!da[id] && has(SP.MODULES, id)) { da[id] = 1; b.waffen[id] = (b.waffen[id] || 0) + t; } });
  };
  /* Meistgeflogene Waffe [Kennung, Sekunden] oder null; bei Gleichstand die aus mehr Zutaten */
  SP.lieblingswaffe = function () {
    const w = SP.save.bilanz.waffen, tief = function (id) { return (SP.MODULES[id].from || []).length; };
    const l = Object.keys(w).sort(function (a, b) { return w[b] - w[a] || tief(b) - tief(a) || (a < b ? -1 : 1); });
    return l.length ? [l[0], w[l[0]]] : null;
  };
  SP.kampagneFertig = function () { return SP.LEVELS.every(function (l) { return SP.save.completed[l.id]; }); };
})();
