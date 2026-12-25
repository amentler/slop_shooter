/* Selbsttest: was die Stoffe im Feld zurücklassen (js/data/stoffe.js, js/game/stoffe.js), Ringsalven (wende.js), Kraftverlust der Fronten, Boden der Fusionen. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, M = SP.MODULES, G = SP.game, sys = G.sys, Q = SP.STOFF, STILL = { speed: 0, ai: '', fire: null, split: null };
    const w = function (id, l) { return SP.buildWeapon(id + ':' + (l || 1)); };
    const start = function (mods, lvl) { SP.resetSave(); SP.save.ship = 'vanguard'; G.setTestMods(mods); G.testLvl(lvl || 1); G.start('test'); const D = G.dev(); D.S.enemies.length = 0; D.S.spT = 1e9; return D; };
    const ziel = function (D, x, y, boss) { const e = D.spawnEnemy('drone', x, y); e.hp = e.maxhp = 1e6; e.def = Object.assign({}, e.def, STILL); if (boss) e.boss = true; return e; };
    const lauf = function (D, s, f) { for (let i = 0; i < Math.round(s * 60); i++) { D.S.p.heat = 0; D.S.p.overheat = false; D.S.spT = 1e9; D.update(1 / 60); if (f) f(D.S); } };
    const stumm = function (D) { D.S.weapons.forEach(function (x) { x.on = false; }); D.S.pb = []; }, weg = function (e) { return e.maxhp - e.hp; };
    const felder = function (S, k) { return (S.felder || []).filter(function (f) { return f.k === k; }); };

    /* ---------- Profil und Blatt ---------- */
    const ids = Object.keys(M).filter(function (id) { return M[id].m.form !== 'aura'; }), hat = function (id, s) { const g = w(id).tg; return !!(g[s] || (s === 'licht' && g.laser)); };
    ok('S jede Waffe mit einem Stoff trägt sein Verhalten, keine andere, und das Blatt nennt es', ids.every(function (id) { const l = w(id).stoff || []; return ['flamme', 'eis', 'blitz', 'licht'].every(function (s) { return hat(id, s) === (l.indexOf(s) >= 0); }) && SP.stoffText(id + ':1').length === l.length; }) &&
      ['flamme', 'eis', 'blitz', 'licht'].every(function (s) { return !w(s).stoff; }) && SP.ui.h.stoffListe('frostkugel:1').indexOf(Q.text.eis) > 0 && SP.ui.h.stoffListe('kanone:1') === '');

    /* ---------- Wirkung: ein gemeldeter Treffer, danach schweigt die Waffe ---------- */
    const probe = function (id, l, setz) { const D = start([id], l), S = D.S, g = S.weapons[0]; stumm(D); try { return setz(D, S, g); } finally { G.stop(); } };
    const feuer = probe('explosiv', 1, function (D, S, g) {
      g.burn = 0; const a = ziel(D, 200, 300), b = ziel(D, 208, 306), fern = ziel(D, 330, 300);
      sys.stoffTreffer(g, a, 200, 300, 0, -1); sys.stoffTreffer(g, a, 202, 300, 0, -1);
      const eins = felder(S, 'flamme').length === 1; lauf(D, 1); const m = weg(b), s = weg(fern); lauf(D, 3);
      return eins && Math.abs(m / (g.dps * Q.flamme.anteil) - 1) < 0.15 && !s && !S.felder.length;
    });
    ok('S Feuer: ein Fleck brennt jeden darin mit festem Anteil des Schadens der Waffe, stapelt sich nicht und erlischt', feuer);
    const eis = probe('frostkugel', 1, function (D, S, g) {
      const a = ziel(D, 200, 300), b = ziel(D, 262, 300), c = ziel(D, 200, 520);
      sys.stoffTreffer(g, a, 200, 300, 0, -1); let da = 0; lauf(D, Q.eis.reif + 0.8, function (S) { da = Math.max(da, S.pb.filter(function (x) { return x.scherbe; }).length); });
      return da === Q.eis.n && !weg(a) && !weg(c) && felder(S, 'eis').length === 0;
    });
    ok('S Eis: der Kristall zerspringt in ' + Q.eis.n + ' Splitter, der Getroffene bekommt keinen ab', eis);
    const nah = probe('frostkugel', 1, function (D, S, g) { const a = ziel(D, 200, 300); sys.stoffTreffer(g, a, 200, 300, 0, -1); a.x = a.homeX = 60; lauf(D, 0.4); ziel(D, 204, 302); lauf(D, 0.05); return !felder(S, 'eis').length && S.pb.some(function (x) { return x.scherbe; }); });
    ok('S Eis: wer den Kristall berührt, löst ihn aus', nah);
    const draht = probe('elektroschuss', 1, function (D, S, g) {
      const a = ziel(D, 120, 300), b = ziel(D, 280, 300), mitte = ziel(D, 200, 300), neben = ziel(D, 200, 360); mitte.y = 700; mitte.dead = true; S.enemies = [a, b, neben];
      neben.x = 200; neben.y = 480; sys.stoffTreffer(g, a, 120, 300, 0, -1); const f = felder(S, 'blitz')[0], zu = f && f.b === b; S.enemies.push(mitte); mitte.dead = false; mitte.y = 300;
      lauf(D, 1); const m = weg(mitte), n = weg(neben); lauf(D, 1);
      return zu && m > 0 && !n && Math.abs(m / (g.dps * Q.blitz.anteil) - 1) < 0.3 && !felder(S, 'blitz').length;
    });
    ok('S Elektro: der Draht hängt am nächsten Nachbarn und trifft, wer ihn berührt', draht);
    const licht = probe('photon', 1, function (D, S, g) {
      const a = ziel(D, 200, 400), hinten = ziel(D, 200, 310), vorn = ziel(D, 200, 480), chef = ziel(D, 245, 310, true); chef.boss = true;
      sys.stoffTreffer(g, a, 200, 400, 0, -1); const m = weg(hinten), b = sys.blind(hinten) && sys.blind(a) && !(chef.blind > S.t); S.boss = null;
      return m > 0 && b && !weg(vorn) && Math.abs(weg(chef) / m - Q.boss) < 1e-6;
    });
    ok('S Licht: das Prisma trifft hinter dem Ziel und blendet, Bosse bekommen den Anteil ' + Q.boss + ' und sehen weiter', licht);

    /* ---------- Obergrenzen: sieben Waffen im dichtesten Getümmel ---------- */
    const D7 = start(['brandhagel', 'kanone_eis', 'kanone_blitz', 'puls', 'kanone_streu_eis', 'kanone_streu_blitz', 'pulsfaecher'], 9), S7 = D7.S, hoch = { flamme: 0, eis: 0, blitz: 0, licht: 0 }; let je = 0, scherben = 0;
    for (let i = 0; i < 24; i++) ziel(D7, 30 + i % 8 * 48, 120 + (i / 8 | 0) * 110);
    lauf(D7, 6, function (S) { const z = {}; (S.felder || []).forEach(function (f) { const k = f.k + S.weapons.indexOf(f.w); z[k] = (z[k] || 0) + 1; je = Math.max(je, z[k] - Q[f.k].je); }); for (const k in hoch) hoch[k] = Math.max(hoch[k], felder(S, k).length); scherben = Math.max(scherben, S.pb.filter(function (b) { return b.scherbe; }).length); });
    const heil = !S7.geheilt; G.stop();
    ok('S Obergrenzen mit sieben Waffen: ' + Object.keys(hoch).map(function (k) { return k + ' ' + hoch[k] + '/' + Q[k].max; }).join(', ') + ', Eissplitter ' + scherben, heil && je <= 0 && scherben > 0 && Object.keys(hoch).every(function (k) { return hoch[k] > 0 && hoch[k] <= Q[k].max; }));

    /* ---------- Nova, Pendel, Fronten ---------- */
    const nova = probe('streu_lader', 1, function (D, S, g) { const e = ziel(D, S.p.x + 60, S.p.y - 300); g.fireT = 0; D.shoot(g); const n = S.pb.length; lauf(D, 2.5); return n >= 9 && weg(e) > 0.6 * g.dmg * g.count; });
    ok('S Nova: der Ring stürzt auf den nächsten Gegner, auch ein einzelner bekommt den größten Teil', nova);
    const pendel = ['kanone_welle', 'gewehr_welle', 'welle'].every(function (id) { return [150, 260, 400].every(function (y) { return probe(id, 1, function (D, S, g) { const e = ziel(D, S.p.x + g.mx * SP.SIZE.ship, S.p.y - y); g.jitter = 0; D.shoot(g); lauf(D, 1.6); return weg(e) > 0; }); }); });
    ok('S Pendelschüsse kreuzen ihre Mittellinie am vordersten Gegner darauf und treffen ihn', pendel);
    const front = function (id) { return probe(id, 1, function (D, S, g) { g.crit = 0; const E = [0, 1, 2, 3].map(function (i) { return ziel(D, S.p.x, S.p.y - 60 - i * 40); }); E.forEach(function (e) { e.def.solid = true; }); D.shoot(g); lauf(D, 1.2); return E.map(weg); }); };
    const f1 = front('stoss'), f2 = front('lader_stoss'), z = SP.STOSS;
    ok('S jeder Getroffene nimmt einer Front Kraft, einer aufladenden mehr; der erste bekommt alles, die Beute der Bosse zehrt nicht', f1[0] > 0 && f1[1] < f1[0] && f2[3] / f2[0] < f1[3] / f1[0] && w('stoss').zehrt === z.zehrt && w('lader_stoss').zehrt === z.lade && w('kanone_streu_flamme_stoss').zehrt === 0 && w('stundenschlag').zehrt === 0);

    /* ---------- eigene Züge aufladender Wellen ---------- */
    const wellen = function (id) { return probe(id, 1, function (D, S, g) { g.dirA = -Math.PI / 2; D.shoot(g); lauf(D, 0.6); return S.fronts.map(function (f) { return [f.R, f.x]; }); }); };
    const rollt = wellen('kanone_lader_stoss'), reiht = wellen('streu_lader_stoss');
    ok('S mit Schnellfeuer rollt jede Welle weiter als die vorige, mit Streulauf brechen sie nebeneinander', rollt.length > 2 && rollt.every(function (f, i) { return !i || f[0] > rollt[i - 1][0]; }) && rollt.every(function (f) { return f[1] === rollt[0][1]; }) &&
      reiht.length > 2 && reiht.every(function (f, i) { return !i || (f[1] > reiht[i - 1][1] && f[0] === reiht[0][0]); }) && /rolls farther/.test(M.kanone_lader_stoss.desc));

    /* ---------- Boden ---------- */
    const kraft = function (id) { const m = M[id].m; return (m.dmg || 1) * (m.rate || 1) * (1 + (m.count || 0)) * (m.salvo || 1); }, B = SP.TRAITS.boden, sig = {}; Object.keys(SP.SIGNATUR).forEach(function (b) { sig[SP.SIGNATUR[b].key.split(':')[0]] = 1; });
    const unter = []; let paare = 0;
    ids.forEach(function (id) {
      const d = M[id]; if (!d.gen || sig[id] || d.from.length < 3 || SP.EIGENHEIT[id]) return;
      SP.partsOf(id).forEach(function (z) {
        const q = M[z], f = function (x) { return x.m.form || 'bullet'; }; if (!q.from || q.from.length !== d.from.length - 1 || !q.from.every(function (b) { return d.from.indexOf(b) >= 0; }) || sig[z] || f(q) !== f(d) || !q.m.charge !== !d.m.charge || !q.m.fern !== !d.m.fern || (!q.m.homing && d.m.homing)) return;
        paare++; if (kraft(id) < kraft(z) * B.gummi * 0.999 * (d.m.prall && d.m.form === 'beam' && d.m.count ? SP.TRAITS.gummi.bund : 1))   // mehrere knickende Strahlen: jeder trifft eine Gruppe
           unter.push(id + ' < ' + z);
      });
    });
    ok('S keine erzeugte Fusion macht je Sekunde weniger Schaden als eine Zutat gleicher Art (' + paare + ' Vergleiche)' + (unter.length ? ': ' + unter.length + ', ' + unter.slice(0, 4).join(' | ') : ''), paare > 800 && !unter.length);
    G.setTestMods([]); G.testLvl(1); SP.resetSave();
  });
})();
