/* Achievements im Flug: hängt an der Mitschrift des Flugberichts (S.ber, js/game/bericht.js und metrik.js) und liest nur mit: kein Zufall, nichts am
   Zustand, was die Simulation liest. Eigener Zustand S.erf nur in echten Flügen der Kampagne; sonst kostet und zählt es nichts. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, E = SP.erfolge, V = SP.gfx.view, KURZ = 2, WELLE = 0.25;

  const start = sys.berichtStart;
  sys.berichtStart = function () {
    start(); const S = G.S; E.flugStart(S.endlos && E.aktiv() ? 'endlos' : null);
    if (!S.ber || !E.aktiv() || sys.auto() && !sys.berichtZwang || SP.save !== SP.root || SP.runForce !== null || !SP.missionen().some(function (l) { return l.id === S.L.id; })) return;
    const e = SP.save.run.at[S.L.id];
    S.erf = { tr: 0, nahAb: 0, ruhe: 0, friede: 0, starr: 0, x: S.p.x, y: S.p.y, woher: null, bis: 0, salve: 0, tode: [], heiss: 0, fertig: false, fehl: e ? e.fails : 0, wdh: 0, wdhAlt: 0, ohne: SP.save.slots.slice(0, S.ship.slots).every(function (k) { return !k; }) ? 1 : 0 };
    E.flugStart(S.L, S.stage);
  };
  const nah = function (M) { let n = 0; for (const a of M.teile) n += a.nah; return n; };

  const schritt = sys.berichtSchritt;
  sys.berichtSchritt = function (dt) {
    schritt(dt); const S = G.S, q = S.erf; if (!q || !S.ber) return;
    if (S.over) { if (!q.fertig) { q.fertig = true; q.heiss = S.p.overheat ? 1 : 0; } return; }
    const p = S.p, n = nah(S.ber.m); let da = false, an = false;
    if (!S.schl) for (const e of S.enemies) if (!e.dead && !e.def.solid && !e.def.rand && !e.def.koloss && e.y > 0 && e.y < V.H) { da = true; break; }
    for (const w of S.weapons) if (w.on) { an = true; break; }
    if (S.ber.treffer !== q.tr) { q.tr = S.ber.treffer; q.nahAb = n; q.ruhe = q.friede = q.starr = 0; }
    if (S.echo) { if (S.echo.wdh > q.wdhAlt) q.wdh++; q.wdhAlt = S.echo.wdh; }
    if (da) q.ruhe += dt;
    if (an) q.friede = 0; else if (da) q.friede += dt;
    if (Math.abs(p.x - q.x) + Math.abs(p.y - q.y) > 0.5) { q.starr = 0; q.x = p.x; q.y = p.y; } else if (da) q.starr += dt;
    E.live('nah', n - q.nahAb); E.live('ruhe', q.ruhe); E.live('friede', q.friede); E.live('starr', q.starr);
  };

  /* Abschüsse: ein Schuss = ein Geschoss samt seiner Explosion; bei Strahlen und Wellen dieselbe Waffe innerhalb einer Viertelsekunde */
  const tot = sys.mTot;
  sys.mTot = function (e) {
    tot(e); const S = G.S, q = S.erf; if (!q || !S.ber || S.over || e.hp > 0 || e.def.solid || e.def.rand || e.def.mech || e.type === 'mine' || e.type === 'knoten') return;
    const w = sys.wo || sys.woher || sys.mVon;
    if (w && w === q.woher && (sys.wo || S.t <= q.bis)) q.salve++; else { q.woher = w; q.salve = 1; q.bis = S.t + WELLE; }
    q.tode.push(S.t); while (q.tode[0] < S.t - KURZ) q.tode.shift();
    if (w) E.live('salve', q.salve); E.live('schnell', q.tode.length);
  };

  function sammeln(aus) {
    const S = G.S, b = S.ber, q = S.erf, st = S.st; let boss = null, flucht = 0;
    b.m.teile.forEach(function (a) { if (a.art === 'boss') boss = a; Object.keys(a.ge).forEach(function (k) { flucht += a.ge[k][1]; }); });
    const B = S.boss, leih = S.shipId !== S.halter;   // Leihflugzeug: Schiff und Waffen sind nicht die eigenen
    return { leih: leih ? 1 : 0, aus: aus, L: S.L, etappe: S.stage, etappen: S.stages, stufe: S.stufe, schiff: S.shipId, startschiff: leih || S.ship.price ? 0 : 1, t: S.t, kills: S.kills, treffer: b.treffer, heiss: b.heissN, endeHeiss: q.heiss, skill: b.skill, hatSkill: S.ship.skill ? 1 : 0,
      leer: b.leer, entkommen: flucht, niederlagen: q.fehl, ohneWaffen: leih ? 0 : q.ohne, nurStart: !leih && S.weapons.length && S.weapons.every(function (w) { return SP.START_GEAR.indexOf(w.id + ':1') >= 0; }) ? 1 : 0, eine: !leih && S.weapons.length === 1 ? 1 : 0,
      bossTreffer: boss ? boss.tr : null, bossTief: boss ? boss.ti[4] : null, bossRest: B && st ? 100 * B.hp / B.maxhp : null,
      geweckt: S.schl ? +S.schl.geweckt : Object.keys(b.m.ko).reduce(function (n, k) { return n + b.m.ko[k][1]; }, 0), hitzewellen: S.kern ? S.kern.wellen : null, wiederholt: S.echo ? q.wdh : null };
  }
  const ende = sys.berichtEnde;
  sys.berichtEnde = function (aus) {
    const S = G.S, f = S && S.ber && S.erf ? sammeln(aus === 'abbruch' && S.over === 'lose' ? 'verloren' : aus) : null;
    ende.apply(this, arguments);
    if (f) { S.erf = null; E.flugEnde(f); }
  };
  const endlos = sys.endlosEnde;   // dort gibt es keine Mitschrift: nur, was danach im Spielstand steht
  sys.endlosEnde = function () { endlos.apply(this, arguments); E.pruefen(); E.flugZu(); };
})();
