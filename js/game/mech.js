/* Gerüst der Spielbausteine (Werte: SP.MECH in js/data/mechaniken.js): der Probeflug mit genau einem Baustein und das Setzen im Bosskampf. Nach stages.js laden.
     G.mech('mauer:2', { idx, mal, takt, wellen })   fliegt den Baustein mit dem Schiff des geladenen Spielstands; mehrere mit Komma ('mauer:1,tank:1') kommen nacheinander
     sys.baustein({ kind: 'mauer', stufe: 1 })  setzt ihn jetzt, z. B. aus dem Angriff eines Bosses heraus
   Zeilen mit boss: s statt t in terrain beginnen erst s Sekunden nach dem Auftritt des Bosses (S.mechB) und halten ihn nicht auf. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, M = SP.MECH, Q = SP.MECH_PROBE;

  /* 'mauer:2' → { art, stufe, d: Werte des Bausteins, s: Werte der Stufe }; unbekannt → null */
  SP.mechAus = function (t) {
    const p = String(t || '').split(':'), d = SP.has(M, p[0]) ? M[p[0]] : null, n = d && (SP.has(d.stufen, p[1]) ? +p[1] : 1);
    return d ? { art: p[0], stufe: n, d: d, s: d.stufen[n] } : null;
  };
  /* Werte einer Zeile: die Stufe, überschrieben von dem, was in der Zeile steht */
  sys.mechWerte = function (d) { const k = M[d.kind].stufen; return Object.assign({}, k[SP.has(k, d.stufe) ? d.stufe : 1], d); };
  sys.baustein = function (d) { const S = G.S; if (S.over || !G.TER[d.kind]) return; S.banner = { txt: SP.TERRAIN.warn[d.kind], life: 2, warn: true }; G.TER[d.kind].start(d); };

  /* ---------- Probeflug ---------- */
  /* Level mit dem Baustein aus text. o = { idx: Stärke wie in dieser Mission, mal, takt, wellen }, ohne o genau einmal und ohne Begleitung */
  SP.mechLevel = function (text, o) {
    o = o || {}; const l = String(text).split(',').map(SP.mechAus).filter(Boolean), idx = o.idx === undefined ? Q.idx : o.idx, B = SP.missionVon(idx), ter = []; let t = 1.2;
    if (!l.length || !B) return null;
    for (let i = 0; i < (o.mal || 1); i++) l.forEach(function (m) { ter.push({ kind: m.art, t: t, stufe: m.stufe }); t += o.takt || 16; });
    return { id: 'mech', mech: l.map(function (m) { return m.art + ':' + m.stufe; }).join(), name: l[0].d.name + ' ' + l[0].s.name, idx: idx, kulisse: B.id, tint: B.tint, hpMul: B.hpMul, dmgMul: B.dmgMul, creditMul: B.creditMul, reward: 0, first: 0, boss: null, druck: null, waves: o.wellen || [], terrain: ter };
  };
  G.mech = function (text, o) { const L = SP.mechLevel(text, o); if (!L) return false; G.sonder = L; G.start(L.idx); return true; };   // G.start liest G.sonder genau einmal
  /* Im Prüfstand unter „Proben“ (js/ui/kern.js zeigt die Liste): je Stufe eine Zeile, mit eigenem Schiff (leih: mit dem eines Sondereinsatzes), Urteil und Bericht */
  Object.keys(M).forEach(function (art) {
    const q = Q[art], z = q && q.leih && SP.szenario.von(q.leih); if (!q) return;
    (q.alle ? ['1'] : Object.keys(M[art].stufen)).forEach(function (n, i) {
      const L = SP.mechLevel(q.alle || art + ':' + n, { mal: q.mal, takt: q.takt[i], wellen: q.wellen }); if (q.name) L.name = q.name;
      if (z) Object.assign(L, { hpMul: z.karte.hpMul, dmgMul: z.karte.dmgMul });   // Stärke des Einsatzes, aus dem das Flugzeug kommt
      if (z && q.boss) Object.assign(L, { boss: z.karte.boss, bossHp: z.karte.bossHp, bossDmg: z.karte.bossDmg, terrain: L.terrain.concat(q.boss) });
      SP.PROBEN.push(Object.assign({}, z, { id: 'pr-' + art + n, art: 'probe', name: L.name, eigen: !z, sonder: true, m: z ? z.m : Q.idx, karte: L }));
    });
  });
  const pruefen = sys.stageCheck;
  sys.stageCheck = function (leer) { const S = G.S, war = S.over; pruefen(leer); if (S.L.mech && !war && S.over === 'win') S.banner = { txt: 'CLEARED', life: 2.4 }; };

  /* ---------- Bausteine im Bosskampf ---------- */
  const lade = sys.initTerrain, schritt = sys.updateTerrain;
  sys.initTerrain = function () {
    lade(); const S = G.S, l = (S.L.terrain || []).filter(function (d) { return d.boss !== undefined; });
    if (!l.length) return;
    S.mechB = l.map(function (d) { return { d: d, t: d.boss }; });
    S.terQ = S.L.terrain.filter(function (d) { return d.boss === undefined; }).sort(function (a, b) { return a.t - b.t; });
  };
  sys.updateTerrain = function (dt) {
    const S = G.S;
    if (S.mechB && S.boss && !S.over) for (const q of S.mechB) { if ((q.t -= dt) <= 0) { q.t = q.d.wieder || Infinity; sys.baustein(q.d); } }
    schritt(dt);
  };
})();
