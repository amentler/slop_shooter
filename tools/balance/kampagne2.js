/* Messung der Kampagne mit der Ausrüstung der Szenarien. Läuft als Modus der Messseite; ?m=geld rechnet nur die Einnahmen aller Missionen aus:
     szenarien.ps1 -query "?m=k2&flug=zitadelle:m4-knapp,zitadelle:m4-passend"
   flug = Kennung der Mission : Szenario, dessen Ausrüstung gilt (m4-… = Stufe 4 usw.). Dazu &seeds=1,2,3 · &max=6 · &pilot=4 wie in szenarien.js (das sind die Vorgaben).
   Pilot 6 ist geeicht am Auftraggeber (BALANCE.md 21) und gilt für die Richtwerte; Pilot 4 fliegt Mission 1 und 2 als Neuling (Feld lern in bal.js). Einbruch = tiefster Stand von Hülle und Schild, 100 = zerstört.
   &treff=0.8: Am Boss zählt nur dieser Anteil des Schadens, wie bei einem Menschen, der öfter danebenschießt (geeicht in BALANCE.md 35).
   &fass=0.5: Diesen Anteil von Goliaths Fässern schießt der Pilot am Turm ab (gleichmäßig verteilt, 1 bis 3 s nach dem Erscheinen), die übrigen trifft er dort nicht.
   Ohne die Angabe entscheidet, was seine Schüsse zufällig treffen. &treff gilt nicht für Fässer.
   &waffen=kanone_streu_flamme_stoss:1,kanone:1: diese Waffen statt derer des Szenarios (nicht in Mission 1), z. B. was ein Erstspieler nach Mission 1 wirklich hat.
   &kanone=0.45: löst die Kanone nur so oft aus, wie es diesem Anteil der möglichen Schüsse entspricht (der Auftraggeber: 15 Schüsse in 88 s, BALANCE.md 35).
   &kanone=0: Wer die Aufladewaffe nie auslöst. Mission 1 fliegt immer mit der Startausrüstung (SP.START_GEAR), gleich welches Szenario angegeben ist.
   abgeschossen % = Anteil der Gegner in den Siegen, der nicht entkommt. Versuche = Flüge bis zum Sieg, mit der Verstärkung nach Niederlagen wie im Spiel. Etappen = Niederlagen je Etappe. ez-morgenstern fliegt immer die Leihmaschine (Szenario beliebig).
   Die Regel des Echos kennt der Messpilot selbst (js/game/echo.js), die von Schleichflug und Kernschmelze lernt er hier. */
(function () {
  'use strict';
  window.BALMODI.k2 = function (T) {
    const SP = T.SP, Z = window.SZTEILE, f0 = Z.f0, f1 = Z.f1, z = [['Mission', 'Ausrüstung', 'Kraft', 'Schaden/s', 'Leben', 'Versuche', 'je Reihe', 'verloren je Etappe', 'Einbruch %', 'Treffer/min', 'Boss s', 'Wächter s', 'Sieg s', 'Münzen Tsd', 'heiß %', 'leer %', 'Resistenz', 'abgehalten %', 'abgeschossen %']];
    const treff = +(T.q.get('treff') || 1); if (treff < 1) Object.keys(SP.BOSSES).forEach(function (b) { const d = SP.BOSSES[b]; if (!d.treffer) d.treffer = function (e, x) { return SP.game.sys.woher === 'Fuel Tank' ? x : x * treff; }; });
    { const q = +(T.q.get('kanone') || 1), vor = new WeakMap(), upd = SP.game.sys.bossCheck; if (q > 0 && q < 1) SP.game.sys.bossCheck = function () { SP.game.S.weapons.forEach(function (w) { if (!w.charge) return; if (w.fireT > (vor.get(w) || 0) + 0.2) w.fireT /= q; vor.set(w, w.fireT); }); return upd.apply(this, arguments); }; }
    if (T.q.get('fass')) {
      const teil = +T.q.get('fass'), Y = SP.ENEMIES.tank, tr = Y.treffer, sys = SP.game.sys, chk = sys.bossCheck; let n = 0;
      Y.treffer = function (e, d) { return e.wucht && !e.faellt && !e.frei ? 0 : tr(e, d); };
      sys.bossCheck = function () {
        const b = SP.game.S.boss; if (b && b.last2) b.last2.forEach(function (k) { const o = k.e; if (!o || o.dead) return; if (o.ab === undefined) { n += teil; o.ab = n >= 1 - 1e-9 ? 1 + (o.x * 7 % 2) : 1e9; if (n >= 1 - 1e-9) n--; o.seit = SP.game.S.t; } if (!(o.lunte > 0) && SP.game.S.t - o.seit > o.ab) { o.frei = true; sys.damage(o, 1, false); } });
        return chk.apply(this, arguments);
      };
    }
    if (T.q.get('kanone') === '0') { const upd = SP.game.sys.bossCheck; SP.game.sys.bossCheck = function () { SP.game.S.weapons.forEach(function (w) { if (w.charge) { w.ready = false; w.fireT = 9; } }); return upd.apply(this, arguments); }; }
    Z.oeffnen(SP); const X = Z.mitlesen(T.win, SP);
    const res = { stoff: '', ab: 0, dm: 0 }, mEnde = SP.game.sys.mEnde;   // Resistenz des Bosses: Stoff und Anteil des abgehaltenen Schadens am Schaden, der den Boss erreichen sollte
    SP.game.sys.mEnde = function () { const v = mEnde.apply(this, arguments); if (v && v.res) { res.stoff = v.res[0]; v.teile.forEach(function (a) { if (a.art === 'boss') { res.ab += a.rs || 0; res.dm += (a.dm || 0) + (a.ds || 0); } }); } return v; };
    const wer = {}, zahl = {}, hurt = SP.game.sys.hurt;   // Schaden je Quelle und Etappe
    SP.game.sys.hurt = function (d, o) { const S = SP.game.S, p = S.p, a = p.hull + p.shield; hurt.apply(this, arguments); const x = a - p.hull - p.shield, k = S.stage + (S.boss ? 'B' : S.guard ? 'W' : '') + ' ' + (o && o.wer || S.wer || '?'); if (x > 0) { wer[k] = (wer[k] || 0) + x; const a = k.split(' ')[0]; zahl[a] = (zahl[a] || 0) + 1; } };
    const fall = SP.EINSAETZE.filter(function (e) { return e.id === 'ez-morgenstern'; })[0]; fall.karte = Object.assign({}, SP.MISSION['ez-morgenstern'], { leih: undefined, stages: undefined });
    T.list('flug', 'zitadelle:m4-passend').forEach(function (q) {
      const p = q.split(':'), s = p[0] === 'ez-morgenstern' ? Object.assign({}, fall, { m: SP.missionIdx(p[0]) }) : Object.assign({}, SP.szenario.von(p[0] === 'truemmer' ? 'm1-knapp' : p[1]), { m: SP.missionIdx(p[0]) });
      if (T.q.get('waffen') && p[0] !== 'truemmer') s.waffen = T.list('waffen', '');
      regeln(SP);
      Object.keys(wer).forEach(function (k) { delete wer[k]; }); Object.keys(zahl).forEach(function (k) { delete zahl[k]; }); res.stoff = ''; res.ab = res.dm = 0;
      const R = Z.messen(T, s, X); SP.szenario.laden(s); const w = Z.werte(SP), sieg = R.etappen.map(function (E) { return E.t / Math.max(1, E.n); }).reduce(function (a, b) { return a + b; }, 0);
      { const l = Object.keys(wer).sort(function (a, b) { return wer[b] - wer[a]; }), g = l.reduce(function (a, k) { return a + wer[k]; }, 0); T.log(q + ': ' + l.slice(0, 9).map(function (k) { return k + ' ' + f0(100 * wer[k] / g); }).join(' · '));
        const v = R.versuche.reduce(function (a, b) { return a + b; }, 0); T.log('  je Flug (' + v + '), Etappe ab 0, B = Boss, W = Wächter: ' + Object.keys(zahl).sort().map(function (a) { return a + ' ' + f1(zahl[a] / v) + ' Treffer, ' + f0(l.filter(function (k) { return k.split(' ')[0] === a; }).reduce(function (n, k) { return n + wer[k]; }, 0) / v) + ' Schaden'; }).join(' · ')); }
      z.push([p[0], p[1], f0(Math.sqrt(w.dps * w.hp)), f0(w.dps), f0(w.hp), (R.offen ? '>' : '') + f1(Z.mittel(R.versuche)), R.versuche.join(' '), R.etappen.map(function (E) { return E.tot + '/' + E.n; }).join(' '), f0(Z.mittel(R.verlust)), f1(60 * R.hits / R.t), f0(Z.mittel(R.boss)), f0(Z.mittel(R.waechter)), f0(sieg), f1(Z.mittel(R.geld) / 1000), f0(100 * R.hot / R.t), f0(100 * R.leer / R.t), res.stoff || '–', res.dm + res.ab > 0 ? f0(100 * res.ab / (res.dm + res.ab)) : '–', R.da ? f0(100 * R.weg / R.da) : '–']);
    });
    T.log(''); T.log('Pilot ' + (+(T.q.get('pilot') || 4)) + (T.q.get('pilot') ? '' : ' (Vorgabe, weil &pilot fehlt; die Tabellen in BALANCE.md 30 gelten für Pilot 6)') + ' · Reihen ' + T.list('seeds', '1,2,3').join(' ') + ' · höchstens ' + (+(T.q.get('max') || 6)) + ' Niederlagen'); Z.tabelle(T, z); return 'k2';
  };
  /* ?m=geld: Einnahmen je Mission nach der Geldkurve (js/model/geldkurve.js), nur gerechnet, in Tsd */
  window.BALMODI.geld = function (T) {
    const SP = T.SP, Q = SP.geldkurve, K = SP.GELDKURVE, t = function (n) { return (Math.round(n / 100) / 10).toFixed(1).replace('.', ','); }, z = [['Mission', 'Soll', 'gerechnet', '%', 'Wiederholung', '%', 'nach Scheitern', 'Wellen je Etappe', 'Wächter', 'Boss', 'Prämie', 'Erstbonus', 'creditMul', 'knapp', 'passend', 'stark']];
    SP.LEVELS.forEach(function (L, i) { const m = Q.mission(i), v = Q.vorrat(i), E = Q.etappen(L); z.push([L.id, t(K.sieg[i]), t(m.erst), Math.round(100 * m.erst / K.sieg[i]), t(m.wieder), Math.round(100 * m.wieder / m.erst), t(m.hand), E.map(function (e) { return t(e.gegner); }).join(' '), E.map(function (e) { return t(e.wache); }).join(' '), t(L.bossGeld || (L.boss ? SP.BOSSES[L.boss].credits : 0)), t(L.reward), t(L.first || 0), L.creditMul, t(v.knapp), t(v.passend), t(v.stark)]); });
    window.SZTEILE.tabelle(T, z); return 'geld';
  };
  /* Der Messpilot kennt die Regeln von Schleichflug und Kernschmelze nicht. Hier hält er sich daran wie ein Mensch: Bei den schlafenden Riesen schweigen die
     Waffen; im Kraftwerk feuert er nur auf Werfer, Raketen, Tore und Ventile, macht ab Hitze 0,75 bis 0,4 Pause und schont das heiße Gesicht des Janus. */
  function regeln(SP) {
    const G = SP.game, sys = G.sys, ziel = sys.umfeldZiel; if (sys.k2regel) return; sys.k2regel = true;
    const lohnt = /^w_(werfer|ventil|tor|rakete)$/, an = function (v) { const S = G.S; S.weapons.forEach(function (w) { if (w.form !== 'aura') w.on = v; }); if (!v) S.beams.length = 0; };
    sys.umfeldZiel = function (b, p, probe) {
      ziel(b, p, probe); const S = G.S, J = S.boss;
      if (b.kind === 'schein') an(false);
      else if (b.kind === 'anlage') {
        b.pause = b.hitze > (b.pause ? 0.4 : 0.75);
        an(!!(b.verloren || (J ? J.phase > 2 || (!b.pause && b.gesicht(J) < 0) : !b.pause && S.enemies.some(function (e) { return !e.dead && e.y > 0 && lohnt.test(e.type); }))));
      }
    };
  }
})();
