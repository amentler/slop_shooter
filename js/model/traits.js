/* Eigenschaften einer Waffe aus ihrem Profil lesen und vergleichen (Daten: js/data/traits.js). Reine Auskunft: ändert nichts. */
(function () {
  'use strict';
  const SP = window.SP, E = SP.EIGEN, L = E.liste, IDS = Object.keys(L);
  /* Messwerte einer Waffe je Eigenschaft; lose Elemente und Zusätze haben keine */
  function values(id, lvl) {
    if (!SP.istWaffe(id)) return { w: { form: 'teil' } };
    const w = SP.buildWeapon(id + ':' + lvl), m = SP.MODULES[id].m, sch = SP.schildArt(w.tg);
    return { w: w,
      dring: sch.dring ? 2 : 0, brech: sch.dring || sch.brech === 1 ? 0 : sch.brech,   // was hindurchgeht, muss nicht brechen
      lade: w.charge ? w.tier : 0, streu: w.tg.streu || w.count > 1 ? w.count : 0, such: w.homing ? 2 : 0, ziel: w.aim ? 3 : w.aimR ? 2 : 0,
      dauer: w.form === 'beam' && !w.rail ? 1 : 0, prall: w.form === 'front' ? 2 * w.prall : w.prall, kette: w.chain, halt: w.hold, kalt: w.frost, expl: w.form === 'flame' ? 0 : w.explode, brand: m.burn || 0, durch: w.form === 'flame' || w.form === 'front' ? 0 : w.pierce,   // Flammen und Fronten gehen immer durch alles
      pendel: w.wave ? 2 : 0, druck: w.form === 'front' ? 3 : w.ring ? 2 : 0, blend: w.blend,
      gross: w.form === 'beam' ? w.width : w.size, takt: w.tg.kanone ? Math.max(1.8, w.charge ? 0 : m.rate || 0) : 0, tempo: w.rail ? 3 : w.form === 'beam' ? 0 : w.form === 'flame' ? m.range || 1 : m.speed || 1
    };
  }
  function strength(id, x) { const a = L[id].ab; return x >= a[2] ? 3 : x >= a[1] ? 2 : x >= a[0] ? 1 : 0; }
  const memo = {};
  /* { traeger: Geschossart, aufladend extra; v: { durch: 2, … }, n: Schüsse je Salve }; lvl = Waffenstufe (sonst 1) */
  SP.traitsOf = function (id, lvl) {
    const k = id + ':' + (lvl || 1);
    if (memo[k]) return memo[k];
    const x = values(id, lvl || 1), v = {};
    IDS.forEach(function (t) { const s = strength(t, x[t] || 0); if (s) v[t] = s; });
    return (memo[k] = { traeger: x.w.form + (x.lade ? ' aufladend' : ''), v: v, n: x.streu || 1 });
  };
  /* Rangfolge fürs Anzeigen: stärkste zuerst, bei gleicher Stärke in der Reihenfolge der Liste */
  SP.traitOrder = function (id, lvl) {
    const v = SP.traitsOf(id, lvl).v;
    return IDS.filter(function (t) { return v[t]; }).sort(function (a, b) { return v[b] - v[a] || IDS.indexOf(a) - IDS.indexOf(b); });
  };
  /* Was hat die Waffe key, das from noch nicht hatte? Liste { id, von, zu } der neuen und stärkeren Eigenschaften; from = ein
     Schlüssel oder eine Liste (dann zählt die stärkste Zutat). schuesse = Schüsse je Salve vorher und nachher. */
  SP.traitDiff = function (from, key) {
    const p = SP.parseKey(key), b = SP.traitsOf(p.id, p.stell), olds = [].concat(from).map(SP.parseKey).filter(Boolean).map(function (q) { return SP.traitsOf(q.id, q.lvl); });
    const most = function (f) { return Math.max.apply(null, [0].concat(olds.map(f))); };
    const out = SP.traitOrder(p.id, p.stell).map(function (t) { return { id: t, von: most(function (o) { return o.v[t] || 0; }), zu: b.v[t] }; }).filter(function (d) { return d.zu > d.von; });
    out.schuesse = [Math.max(1, most(function (o) { return o.n; })), b.n];
    return out;
  };
  /* Abstand zweier Waffen auf Stufe 1: d = Summe der Unterschiede, n = Zahl der verschiedenen Eigenschaften */
  SP.traitDist = function (a, b) {
    const x = SP.traitsOf(a).v, y = SP.traitsOf(b).v; let d = 0, n = 0;
    IDS.forEach(function (t) { const q = Math.abs((x[t] || 0) - (y[t] || 0)); d += q; if (q) n++; });
    return { d: d, n: n };
  };
  /* Zwillinge: gleicher Träger, und die Eigenschaften unterscheiden sich um weniger als zwei Punkte */
  SP.twins = function (ids, min) {
    const out = [];
    ids = ids.filter(SP.istWaffe);
    ids.forEach(function (a, i) { for (let j = i + 1; j < ids.length; j++) if (SP.traitsOf(a).traeger === SP.traitsOf(ids[j]).traeger && SP.traitDist(a, ids[j]).d < (min || 2)) out.push([a, ids[j], SP.traitDist(a, ids[j]).d]); });
    return out;
  };
})();
