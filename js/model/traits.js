/* Eigenschaften einer Waffe aus ihrem Profil lesen und vergleichen (Daten: js/data/traits.js). Reine Auskunft: ändert nichts. */
(function () {
  'use strict';
  const SP = window.SP, E = SP.EIGEN, L = E.liste, IDS = Object.keys(L);
  /* Messwerte einer Waffe je Eigenschaft */
  function values(id, lvl) {
    const w = SP.buildWeapon(id + ':' + lvl), d = SP.MODULES[id], m = d.m, sch = SP.schildArt(w.tg), shot = w.form === 'bullet' || w.form === 'orb', aura = w.form === 'aura';
    return { w: w,
      dring: aura || !sch.dring ? 0 : 2, brech: aura || sch.dring || sch.brech === 1 ? 0 : sch.brech,   // was hindurchgeht, muss nicht brechen
      lade: w.charge ? w.tier : 0, streu: w.tg.streu || (w.count > 1 && !(w.charge && w.form === 'flame' && !w.tg.welle && !w.tg.drohne)) ? w.count : 0, such: w.homing || w.fern ? 2 : 0, ziel: w.aim ? 3 : w.aimR ? 2 : 0,
      dauer: w.form === 'beam' && !w.rail ? 1 : 0, prall: w.form === 'front' ? 2 * w.prall : w.prall, kette: w.chain, halt: w.hold, kalt: w.frost, expl: w.form === 'flame' ? 0 : w.explode, brand: aura ? 0 : m.burn || 0, durch: aura ? 0 : (w.form === 'flame' || w.form === 'front') && m.pierce ? 99 : w.pierce,   // Flammen und Fronten gehen immer durch alles; gezeigt wird es, wenn eine Zutat es mitbringt
      pendel: w.wave ? 2 : 0, druck: w.form === 'front' ? 3 : w.ring ? 2 : 0, blend: w.blend,
      gross: aura ? 0 : w.form === 'beam' ? w.width : w.size, takt: w.form === 'front' ? (w.tg.kanone ? (w.charge ? 2.4 : 1.8) : 0) : !shot ? 0 : w.charge ? (w.salvo > 5 ? 3 : w.salvo) : Math.max(m.rate || 1, w.tg.kanone ? (d.gen && w.form === 'orb' ? 1.8 : 1.5) : 0), tempo: w.rail ? 3 : aura || w.form === 'beam' ? 0 : w.form === 'flame' ? m.range || 1 : m.speed || 1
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
  /* Dieselbe Fähigkeit heißt je nach Träger anders: Der Strahl ist sofort da (Tempo) und richtet sich aus, wo ein Geschoss lenkt.
     Wird aus einem Strahl ein Geschoss, bleibt davon das Tempo; eine Flamme brennt so ununterbrochen wie er. */
  function kept(t, x) {
    const v = x.v, f = x.traeger.split(' ')[0];
    return v[t] || (t === 'such' && v.ziel) || (t === 'ziel' && v.such) || (t === 'tempo' && f === 'beam') || (t === 'dauer' && (v.tempo || f === 'flame')) || (t === 'brech' && v.dring);
  }
  /* Eigenschaften der Zutat from, die der Waffe id ganz fehlen */
  SP.traitLost = function (from, id) { const x = SP.traitsOf(id); return Object.keys(SP.traitsOf(from).v).filter(function (t) { return !kept(t, x); }); };
  /* Erbe: Keine Fusion verliert eine Eigenschaft ihrer Zutaten, sie wird höchstens schwächer. Was fehlt, kommt mit den Werten aus
     SP.ERBE ins Profil und wirkt damit im Flug. Von den Zweiern aufwärts, damit auch Geerbtes weitergegeben wird. */
  (function () {
    const M = SP.MODULES, R = SP.ERBE, cut = {};   // cut = Schadensabzug einer Automatik-Waffe; ihre Superwaffe trägt denselben
    const give = function (id, t) {
      const m = M[id].m, form = m.form || 'bullet', r = R[t === 'dauer' ? 'tempo' : t];
      if (!r) throw new Error('No heritage for ' + t + ' in ' + id);
      const least = function (k, d) { m[k] = Math.max(m[k] || d, r[k]); };
      if (r.pierce) least('pierce', 0);
      if (r.explode) least('explode', 0);
      if (r.size) least(form === 'beam' ? 'width' : 'size', 1);
      ['hold', 'frost', 'chain', 'blend', 'prall'].forEach(function (k) { if (r[k]) least(k, 0); });
      if (r.speed) least(form === 'flame' ? 'range' : 'speed', 1);
      if (r.count) { m.count = r.count; m.arc = Math.max(m.arc || 0, r.arc); m.dmg = (m.dmg || 1) / 2; m.heat = (m.heat || 1) / 2; }
      if (r.dmg && form !== 'flame' && form !== 'front' && !m.charge) { m.dmg = (m.dmg || 1) * r.dmg; cut[id] = (cut[id] || 1) * r.dmg; }
      for (let l = 1; l <= SP.WEAPON_MAX_LVL; l++) delete memo[id + ':' + l];
    };
    const done = {}, inherit = function (id) {   // erst die Zutaten, dann die Waffe selbst
      if (done[id]) return;
      done[id] = true;
      const routes = SP.fusionRoutes(id), parts = SP.partsOf(id);
      for (const z of parts) if (!done[z]) inherit(z);
      const own = M[id].m.charge && routes.filter(function (r) { return r.indexOf('lader') >= 0; })[0];
      if (own) M[id].m.dmg *= cut[own[own[0] === 'lader' ? 1 : 0]] || 1;
      fehlt(id, parts); SP.boden(id);
    };
    const fehlt = function (id, parts) {
      const seen = {};   // jede Eigenschaft nur einmal prüfen: Was die Waffe hat oder bekommt, verliert sie nicht wieder
      parts.forEach(function (z) {
        let neu = null;
        const v = SP.traitsOf(z).v;
        for (const t in v) if (!seen[t]) (neu || (neu = [])).push(t);
        if (!neu) return;
        const x = SP.traitsOf(id);
        neu.filter(function (t) { seen[t] = 1; return !kept(t, x); }).forEach(function (t) { give(id, t); });
      });
    };
    Object.keys(M).forEach(inherit);
    SP.erben = function (id) { fehlt(id, SP.partsOf(id)); };   // Waffen, die erst bei Bedarf entstehen (catalog.js)
  })();
  /* Abstand zweier Waffen auf Stufe 1: d = Summe der Unterschiede, n = Zahl der verschiedenen Eigenschaften */
  SP.traitDist = function (a, b) {
    const x = SP.traitsOf(a).v, y = SP.traitsOf(b).v; let d = 0, n = 0;
    IDS.forEach(function (t) { const q = Math.abs((x[t] || 0) - (y[t] || 0)); d += q; if (q) n++; });
    return { d: d, n: n };
  };
  /* Zwillinge: gleicher Träger, und die Eigenschaften unterscheiden sich um weniger als zwei Punkte */
  SP.twins = function (ids, min) {
    const out = [];
    ids = ids.filter(function (id) { return SP.MODULES[id].m.form !== 'aura'; });   // Rohstoffe unterscheiden sich durch ihren Stoff
    ids.forEach(function (a, i) { for (let j = i + 1; j < ids.length; j++) if (SP.traitsOf(a).traeger === SP.traitsOf(ids[j]).traeger && SP.traitDist(a, ids[j]).d < (min || 2)) out.push([a, ids[j], SP.traitDist(a, ids[j]).d]); });
    return out;
  };
})();
