/* Selbsttest: Kein Gegnergeschoss fliegt durch das eigene Schiff (js/game/einschlag.js). Geprüft wird jede Waffe des Spiels in Gegnerhand
   und jede Form der einfachen Schüsse, mit Hülle, Schild, in der Schonzeit und unter dem Schutzimpuls. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, sys = G.sys, M = SP.MODULES;
    SP.resetSave(); SP.save.unlocked = SP.LEVELS.length; G.start(6); const D = G.dev(), S = D.S, p = S.p, huelle = S.st.hull;
    S.queue.length = 0; S.qi = 0; S.terQ = []; S.ter = []; S.weapons = []; S.wings = []; S.bossSpawned = true; S.L = Object.assign({}, S.L, { druck: null });
    const lage = { huelle: function () { p.shield = 0; p.inv = 0; }, schild: function () { p.shield = S.maxShield; p.inv = 0; }, schonzeit: function () { p.inv = 1; }, impuls: function () { p.inv = 0; p.skill = 'schild'; p.skillT = 9; } };
    const stelle = function () { p.x = p.tx = 200; p.y = p.ty = 400; p.vx = p.vy = 0; p.dead = false; S.over = null; p.hull = huelle; p.skill = null; S.eb.length = 0; };
    /* fliegt b am Schiff vorbei (true), oder endet es daran? */
    const durch = function (b, was) {
      stelle(); b.x = 200; b.y = 360; const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 150; b.vx = 0; b.vy = v; b.homing = 0; b.wave = 0; if (b.max) b.life = b.max = 9; S.eb.push(b); lage[was]();
      for (let i = 0; i < 90 && !b.dead; i++) { S.t += 1 / 60; sys.updateEnemyShots(1 / 60); if (b.y > p.y + 30) return true; }
      return !b.dead;
    };
    const fehl = [], arten = {}, strahl = {}; let n = 0;
    Object.keys(M).forEach(function (id) {
      const m = sys.armOf(id + ':7'); stelle(); S.efronts.length = 0;
      if (m.kind === 'beam' || m.kind === 'front') { strahl[m.w.rail ? 'Railgun' : m.kind] = 1; return; }
      sys.salvo(m.w, 200, 360, Math.PI / 2, { n: 1 }); const b = S.eb[0]; if (!b) { fehl.push(id + ' ohne Geschoss'); return; }
      n++; arten[SP.fx.einschlagArt(b)] = 1;
      Object.keys(lage).forEach(function (l) { if (durch(Object.assign({}, b, { dead: false }), l)) fehl.push(id + ' ' + l); });
    });
    [undefined, 'pfeil', 'tropfen', 'schwer', 'ring'].forEach(function (look) { Object.keys(lage).forEach(function (l) { stelle(); const b = sys.eShot(200, 360, Math.PI / 2, 170, { look: look }); if (durch(b, l)) fehl.push('einfach ' + look + ' ' + l); }); });
    ok('E keine Gegnerwaffe außer Strahl, Railgun und Welle fliegt durch das Schiff (' + n + ' Waffen)' + (fehl.length ? ': ' + fehl.slice(0, 6).join(', ') : ''), n > 50 && !fehl.length && Object.keys(strahl).sort().join() === 'Railgun,beam,front');
    ok('E Bolzen, Bomben, Eis, Blitz und Flammen schlagen verschieden ein: ' + Object.keys(arten).join(', '), ['bolzen', 'bombe', 'eis', 'blitz', 'flamme'].every(function (a) { return arten[a]; }));

    /* Schaden: genau einmal, in der Schonzeit keiner; auch ein sehr schneller Schuss trifft; Streifschuss endet ohne Schaden; daneben fliegt vorbei */
    const schuss = function (x, v, inv) { stelle(); p.shield = 0; p.inv = inv; sys.einschlagBild(); const b = sys.eShot(x, 340, Math.PI / 2, 100, {}); b.vx = 0; b.vy = v; const h = p.hull; for (let i = 0; i < 60 && !b.dead; i++) { S.t += 1 / 60; sys.updateEnemyShots(1 / 60); } return { weg: b.dead && b.y < 440, y: b.y, d: h - p.hull }; };
    const a = schuss(200, 200, 0), b = schuss(200, 200, 1), c = schuss(200, 4000, 0), r = S.ship.treff || 5, s = schuss(200 + r + 4.5 * SP.SIZE.foeShot + 2, 200, 0), f = schuss(260, 200, 0);
    ok('E Treffer kostet einmal Leben, in der Schonzeit nichts; schnelle Schüsse springen nicht hindurch', a.weg && a.d > 0 && b.weg && b.d === 0 && c.d > 0);
    ok('E Streifschuss am Umriss endet ohne Schaden, ein Schuss daneben fliegt weiter: ' + [s.weg, s.d, Math.round(s.y), f.weg, f.d, Math.round(f.y), S.shipId, r].join(' '), s.weg && s.d === 0 && !f.weg && f.d === 0);
    SP.fx.mute(false); for (let i = 0; i < 40; i++) schuss(200, 200, i % 2);
    const viele = SP.gfx.einschlaege().length;
    ok('E Einschläge sind gedeckelt und hellen das Bild nicht auf', viele > 0 && viele <= 8 && !SP.fx.bildblitz());
    stelle(); p.shield = 0; p.inv = 0; const q = sys.eBeam({ x: 200, y: 300, a: Math.PI / 2, warn: 0, fire: 0.5, dmg: 1 }); for (let i = 0; i < 3; i++) { S.t += 1 / 60; sys.updateBeams(1 / 60); }
    ok('E ein Strahl geht hindurch und zeigt den Einschlag', q.einT > 0 && !q.dead && SP.gfx.einschlaege().some(function (e) { return e.art === 'durch'; }));
    G.stop(); SP.resetSave();
  });
})();
