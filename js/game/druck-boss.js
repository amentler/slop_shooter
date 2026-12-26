/* Seitengeschütze im Bosskampf mit Fortschritt (Werte: js/data/druck-boss.js, Geschütz und Angriffe: js/game/druck.js; nach druck.js laden).
   Im Bosskampf kommen flanke und zange von festen Plätzen. Ein Platz merkt sich den Schaden: Beschossen zieht sich sein Geschütz zurück und bleibt angeschlagen, beim nächsten oder
   übernächsten Auftauchen fällt es und ist für den Rest des Kampfes fort; an seiner Stelle raucht die ausgebrannte Luke ({ kind: 'randwrack' } in S.ter, hält nichts auf).
   Sind alle fort, kommt nichts mehr von der Seite, nur der Boss selbst schießt weiter (jagd). Ein neuer Boss bringt neue Plätze.
   S.raender = { boss, l: [{ s, f, hp Anteil, n Auftritte, e Geschütz im Bild oder null, tot }] } */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, B = SP.DRUCK_BOSS, START = sys.druckStart;
  const kampf = function () { const b = G.S.boss; return !!b && !b.dead; };
  function plaetze() {
    const S = G.S; if (S.raender && S.raender.boss === S.boss) return S.raender.l;
    S.ter.forEach(function (b) { if (b.kind === 'randwrack') b.dead = true; });
    S.raender = { boss: S.boss, l: B.plaetze.map(function (q) { return { s: q[0], f: q[1], hp: 1, n: 0, e: null, tot: false }; }) }; return S.raender.l;
  }
  /* Eigene Daten: je Auftritt höchstens bis e.rest, dann zieht es sich zurück und sein Angriff fällt aus */
  let DEF = null;
  function daten(d) {
    return DEF && DEF.von === d ? DEF : (DEF = Object.assign({}, d, { von: d, treffer: function (e, x) {
      const frei = e.hp - e.rest; if (x < frei || !e.rest) return x;
      if (!e.weg) { const R = e.def.rand; e.weg = true; e.n = 0; e.q = Math.max(e.q, e.ein + e.warn + e.kette * SP.DRUCK.takt + R.bleibt); FX.boom(e.x, e.y, e.def.color, 1, 12); SP.audio.play('boom', { vol: 0.4 }); }
      return Math.max(0, frei);
    } }));
  }
  function komm(q, o) {
    const e = sys.randGeschuetz(q.s, V.H * q.f, Object.assign({ n: B.kette, kette: B.kette, folgt: true }, o)); q.e = e; q.n++;
    e.def = daten(e.def); e.maxhp *= B.leben; e.hp = e.maxhp * q.hp; e.rest = q.hp > B.auftritt ? Math.max(1, e.hp - e.maxhp * B.auftritt) : 0; e.platz = q;
  }
  const bereit = function (q) { return !q.tot && !q.e; };
  const inEnge = function () { return G.S.ter.some(function (b) { return b.kind === 'gang'; }); };
  const einzeln = START.flanke, dreifach = START.zange;
  /* Eins von der näheren Seite, das am schwersten beschädigte zuerst; ist dort keins mehr, von der anderen */
  START.flanke = function (p) {
    if (!kampf()) return einzeln(p); if (inEnge()) return false;
    const nah = p.x < W / 2 ? -1 : 1, l = plaetze().filter(bereit).sort(function (a, b) { return (a.s !== nah) - (b.s !== nah) || a.hp - b.hp || a.n - b.n; }); if (!l.length) return false;
    komm(l[0]);
  };
  /* Je Seite eins, das seltener dran war; beide zielen auf die Stelle, an der das Schiff steht */
  START.zange = function (p) {
    if (!kampf()) return dreifach(p); if (inEnge()) return false;
    const l = plaetze().filter(bereit).sort(function (a, b) { return a.n - b.n || a.hp - b.hp; }), wahl = [-1, 1].map(function (s) { return l.filter(function (q) { return q.s === s; })[0]; }).filter(Boolean); if (!wahl.length) return false;
    wahl.forEach(function (q) { komm(q); });
  };
  sys.druckPause = function () {   // ohne Seitengeschütze (ab Mission 6) bleibt der Abstand, wie er in den Daten steht
    const D = G.S.L.druck; if (!D || !D.art.some(function (a) { return a === 'flanke' || a === 'zange'; })) return 1;
    return plaetze().some(function (q) { return !q.tot; }) ? B.pause : B.allein;
  };

  const orte = G.huelle('randOrt', function (dt) {
    orte(dt); const S = G.S; if (!S.raender) return;
    for (const q of S.raender.l) {
      const e = q.e; if (!e) continue; q.hp = Math.max(0, e.hp / e.maxhp); if (!e.dead) continue; q.e = null;
      if (e.gone) continue; q.tot = true; q.hp = 0; S.ter.push({ kind: 'randwrack', x: e.wand === undefined ? (q.s < 0 ? 0 : W) : e.wand, y: e.y, s: q.s, t: 0, rt: 0, frei: true });
    }
  });
  G.TER.randwrack = {
    step: function (b, dt) { b.t += dt; if ((b.rt -= dt) > 0) return; b.rt = b.t < 2 ? 0.1 : 0.35; FX.part(FX.EMBER, b.x - b.s * 12, b.y + FX.fr(-8, 8), -b.s * FX.fr(4, 26), FX.fr(-46, -18), FX.fr(0.5, 1), { g: -30, c: b.t < 2 ? '#ffb84d' : '#8a7468', r0: 2.8 }); }
  };
})();
