/* Selbsttest des Schleichflugs (js/game/schleichflug.js, js/ui/schleichflug.js): Wer ruhig fliegt, weckt niemanden, Hast und Rempler stören, ein Schuss
   weckt, Stille besänftigt, ganz ohne Waffe kommt man durch, und die Probe rührt den Spielstand nicht an. Vorspann, Start mit ausgeschalteten Waffen,
   Mauern. Der eigene Block „schleichbahn“ belegt für die ganze Strecke, dass es immer eine fliegbare Bahn gibt. */
(function () {
  'use strict';
  const SP = window.SP;
  /* Vorsichtiger Flieger: plant 2,4 s voraus, kennt aber nur, was näher als weit am Schiff ist (dazu die Glimmer, die durch die Mauern führen, und die Adern, die in der
     Wand zur Öffnung laufen). Höchstens 160 Einheiten/s. fehler = so weit verzieht er sein Ziel. */
  SP.schleichFlieger = function (weit, fehler) {
    const V = SP.gfx.view, W = V.W, DT = 0.3, G0 = 16, NX = 23, NY = 15, K = 8, zug = []; let naechst = 0, n = 0, zx = 200, zy = 0;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j <= 10) zug.push([i, j, Math.sqrt(i * i + j * j)]);
    const zufall = function (k) { const v = Math.sin(k * 12.9898) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
    return function (S) {
      const p = S.p; p.keyMode = false; if (S.t < naechst) { p.tx = zx; p.ty = zy; return; } naechst = S.t + DT; n++;
      const rs = 9 * SP.SIZE.ship, O = [], y0 = V.H - V.bot - 30, nah = function (x, y, r) { const dx = x - p.x, dy = y - p.y; return dx * dx + dy * dy < (weit + r) * (weit + r); }; let lock = null, tor = null;
      for (const b of S.ter) { if (b.kind === 'nadel' && nah(b.x, b.y, b.r)) O.push([b.x, b.y, b.r * 0.9 + rs, 0, 50]); if (b.zug && b.y < p.y + 70 && b.y > p.y - 330) lock = b; }
      for (const e of S.enemies) if (e.hits && !e.dead) for (const h of e.hits) if (nah(e.x + h[0], e.y + h[1], h[2])) {
        O.push([e.x + h[0], e.y + h[1], h[2] + rs, e.host ? 0 : e.art === 'alte' ? 0 : e.vx, e.host ? 45 : e.art === 'alte' ? 0 : e.vy]);
        if (e.host && e.y < p.y) tor = (e.host.w.offen[0] + e.host.w.offen.length / 2) * 80;
      }
      const wert = []; for (let k = 1; k <= K; k++) { const w = new Float32Array(NX * NY); wert.push(w);
        for (let i = 0; i < NX * NY; i++) { const x = 24 + G0 * (i % NX), y = y0 - G0 * Math.floor(i / NX); let c = Math.abs(y - (V.H - V.bot - 90)) * 0.004 + Math.abs(x - 200) * 0.0015 + (lock ? Math.abs(x - lock.x) * 0.012 : 0) + (tor !== null ? Math.abs(x - tor) * 0.02 : 0);
          for (const o of O) { const dx = x - o[0] - o[3] * DT * k, dy = y - o[1] - o[4] * DT * k, d2 = dx * dx + dy * dy, q = o[2] + 24; if (d2 < q * q) { const d = Math.sqrt(d2) - o[2]; c += d < 4 ? 60 + (4 - d) * 2 : (24 - d) * 0.15; } }
          w[i] = c; } }
      let gut = new Float32Array(NX * NY);
      for (let k = K - 1; k >= 1; k--) { const neu = new Float32Array(NX * NY), w = wert[k]; for (let i = 0; i < NX * NY; i++) { const a = i % NX, b = Math.floor(i / NX); let best = 1e9; for (const z of zug) { const u = a + z[0], v = b + z[1]; if (u < 0 || v < 0 || u >= NX || v >= NY) continue; const c = w[v * NX + u] + gut[v * NX + u] + z[2] * 0.12; if (c < best) best = c; } neu[i] = best; } gut = neu; }
      let best = 1e9; for (let i = 0; i < NX * NY; i++) { const x = 24 + G0 * (i % NX), y = y0 - G0 * Math.floor(i / NX), d = Math.sqrt((x - p.x) * (x - p.x) + (y - p.y) * (y - p.y)); if (d > 48) continue; const c = wert[0][i] + gut[i] + d / G0 * 0.12; if (c < best) { best = c; zx = x; zy = y; } }
      if (fehler) { zx += fehler * zufall(n + fehler); zy += fehler * zufall(n * 1.7 + 3 + fehler); }
      const dx = zx - p.x, dy = zy - p.y, l = Math.sqrt(dx * dx + dy * dy) || 1, m = Math.min(1, 48 / l); zx = Math.max(14, Math.min(W - 14, p.x + dx * m)); zy = Math.min(V.H - V.bot, p.y + dy * m);
      p.tx = zx; p.ty = zy;
    };
  };
  (SP.selftests = SP.selftests || []).push(function schleichflug(t) {
    const ok = t.ok, tap = t.tap, G = SP.game, sys = G.sys, K = SP.KOLOSS, V = SP.gfx.view, UI = SP.ui, P = SP.pruefstand, A = UI.actions, L0 = SP.SCHLEICH, keep = SP.exportSave(), ro = SP.saveReadonly, W = V.W;
    const waffen = function (l) { SP.save.slots = SP.save.slots.map(function (x, i) { return l[i] || null; }); };
    const roh = function (l, L) { SP.resetSave(); waffen(l); G.schleich(L); return G.dev(); };
    const start = function (l, L) { const D = roh(l, L); D.S.weapons.forEach(function (w) { w.on = true; }); D.S.stille = false; return D; };   // mit eingeschalteten Waffen
    const leer = function (l) { return start(l, Object.assign({}, L0, { herde: [], terrain: [] })); };
    const lauf = function (D, s, f) { for (let i = 0; i < s * 60 && !D.S.ended; i++) { if (f) f(D.S); D.update(1 / 60); } };

    /* Vorsichtiger Durchflug (SP.schleichFlieger): gemessen wird jeder Verlust, jede Unruhe und jedes gegnerische Geschoss */
    const flug = function (l, weit, hoch) {
      const D = start(l), S = D.S, lenke = SP.schleichFlieger(weit), r = { t: 0, koloss: 0, wach: 0, reiz: 0, win: false, voll: S.st.hull + S.maxShield, rest: 1 }; const alt = sys.hurt, hv = V.H; let rammt = 0; sys.hurt = function (x, o) { if (o && o.wer === 'Wall') rammt++; alt.apply(null, arguments); };
      if (hoch) V.H = hoch;
      lauf(D, 130, function (S) { if (S.over) return; lenke(S); r.t = S.t; r.rest = Math.min(r.rest, (S.p.hull + S.p.shield) / r.voll); S.enemies.forEach(function (e) { if (e.wach) r.wach++; if (e.def.koloss) r.reiz = Math.max(r.reiz, e.reiz); }); if (S.eb.length || S.ebeams.length || S.efronts.length) r.koloss++; });
      r.win = S.over === 'win'; r.waffen = S.weapons.length; r.friede = S.schl.friede || 0; r.rammt = rammt; sys.hurt = alt; G.stop(); V.H = hv; return r;
    };
    const zeig = function (r) { return r.t.toFixed(0) + ' s, Rest ' + r.rest.toFixed(2) + ', Unruhe ' + r.reiz.toFixed(2) + (r.rammt ? ', Mauer ' + r.rammt : ''); };

    let D, S;
    const lw = K.sicht * 0.85, l1 = flug(['stoss_licht:1'], lw), l2 = flug(['stoss_licht:1'], lw, 600), l3 = flug([], 80), l4 = flug([], 80, 600);
    ok('Y mit Licht und ruhiger Hand in 85 bis 100 s hindurch, ohne jemanden zu wecken (' + zeig(l1) + ' / ' + zeig(l2) + ')', [l1, l2].every(function (r) { return r.win && r.t > 85 && r.t < 100 && r.rest > 0.6 && !r.rammt && !r.wach && !r.koloss && r.friede === L0.friede; }));
    ok('Y ganz ohne Waffe und Licht geht es auch, nur langsamer (' + zeig(l3) + ' / ' + zeig(l4) + ')', l3.win && l4.win && l3.waffen === 0 && l3.t > l1.t && l3.t < 105);

    /* Hast und Rempler: Nur die eigene Bewegung entscheidet */
    const neben = function (l, tempo, s) { const D = leer(l), S = D.S, e = sys.kolossRein('schlaefer', 200, 300, 0, 0); let r = 0; S.p.x = S.p.tx = 200; S.p.y = S.p.ty = 395; lauf(D, s, function (S) { const p = S.p; p.keyMode = false; e.aus = 0; e.x = 200; p.tx = p.x + (Math.floor(S.t / 0.6) % 2 ? -1 : 1) * tempo * 0.1; p.ty = 395; r = Math.max(r, e.reiz); }); const w = e.wach; G.stop(); return [r, w]; };
    const h1 = neben(['stoss_licht:1'], 120, 4), h2 = neben(['stoss_licht:1'], 480, 1.2), h3 = neben([], 480, 1.2), h4 = neben([], 480, 6);
    ok('Y langsam neben einem Riesen stört nicht, Hast schon, im Dunkeln mehr, und lange genug weckt sie [' + [h1, h2, h3, h4].map(function (x) { return x[0].toFixed(2); }).join(' / ') + ']', h1[0] === 0 && h2[0] > 0.02 && h3[0] > h2[0] * 1.3 && !h2[1] && h4[1]);
    const druck = function (l) { const D = leer(l), S = D.S, e = sys.kolossRein('schlaefer', 200, 300, 0, 0); let n = 0, vor = 0, w = false; lauf(D, 12, function (S) { const p = S.p; e.aus = 0; e.x = 200; w = w || e.wach; if (w) return; if (e.reiz > vor + 0.2) n++; vor = e.reiz; p.keyMode = false; p.x = p.tx = 200; p.y = p.ty = 345; p.vx = p.vy = 0; }); G.stop(); return w ? n + 1 : 0; };   // die weckende Berührung zählt mit
    const d1 = druck(['stoss_licht:1']), d2 = druck([]);
    ok('Y Rempler wecken nach mehreren Berührungen, im Dunkeln früher (' + d1 + ' gegen ' + d2 + ')', d1 >= 3 && d2 >= 2 && d2 < d1);

    /* Finsternis: außerhalb des Ausschnitts fast nichts, Wache immer */
    D = leer(['stoss_licht:1']); S = D.S; const f0 = S.schl.weite; lauf(D, 2); const f1a = S.schl.weite, mk = SP.gfx.dunkelheit.maske().getContext('2d'), px = function (x, y) { return mk.getImageData(x, y, 1, 1).data[3] / 255; };
    const zu = sys.kolossRein('schlaefer', 80, 80, 0, 0); let hellste = 0; for (let i = 0; i < 200; i++) hellste = Math.max(hellste, SP.gfx.dunkelheit.sichtbar(S, zu, i * 0.05)); zu.wut = 1; const wachH = SP.gfx.dunkelheit.sichtbar(S, zu, 0); G.stop();
    ok('Y Licht öffnet einen Ausschnitt, kleiner als das Feld; außerhalb ist es dunkel, Wache leuchten trotzdem', f0 === K.hof && f1a > K.sicht * 0.95 && K.sicht < W * 0.45 && px(128, 128) < 0.02 && px(2, 2) > 0.98 && K.dunkel > 0.95 && hellste < 0.2 && wachH === 1);

    /* Friedlich lohnt sich mindestens so sehr wie Schießen */
    let mz = 0, ab = 0; L0.herde.forEach(function (q) { if (q[1] === 'beute') mz += q[3] * L0.muenze; else if (K.arten[q[1]]) ab += K.arten[q[1]].credits * L0.creditMul; });
    ok('Y friedlich bringt mehr als alle Abschüsse (' + Math.round(L0.friede) + ' gegen ' + Math.round(ab) + ', Münzen ' + mz + ')', L0.friede > ab && mz + L0.friede > 20000 && mz + ab < 46512);
    /* Ein Treffer weckt, Lärm auch, Stille besänftigt; ausgeschaltete Waffen zählen wie ausgebaute */
    D = leer(['blase_kanone:1']); S = D.S; let e = sys.kolossRein('schlaefer', 200, 160, 0, 0); S.p.x = S.p.tx = 200; S.p.y = S.p.ty = V.H - 160;
    const f1 = !e.wach; lauf(D, 1.6); const f2 = e.wach && S.pb.length > 0; let ang = 0; lauf(D, 4, function (S) { S.p.hull = S.st.hull; ang = Math.max(ang, S.eb.length); });
    G.toggleWeapon(0); lauf(D, 12, function (S) { S.p.hull = S.st.hull; }); const f3 = !e.wach && e.reiz < 0.05 && e.hp < e.maxhp;
    ok('Y ein Treffer weckt einen Koloss, er greift an, und nach dem Ausschalten der Waffen beruhigt er sich', f1 && f2 && ang > 5 && f3);
    e.dead = true; const z = sys.kolossRein('zieher', 60, 120, 0, 0), y = sys.kolossRein('schleier', 260, 200, 0, 0); sys.damage(z, 1, false); ok('Y ein Erwachter schreckt seinen Nachbarn auf', z.wach && y.reiz > 0.3); G.stop();
    const rempel = function (l) { const D = leer(l), S = D.S, e = sys.kolossRein('schlaefer', 200, 300, 0, 0); S.p.hull = S.st.hull; const v = S.p.hull + S.p.shield; S.p.x = 200; S.p.y = 345; lauf(D, 1, function (S) { const p = S.p; p.keyMode = false; p.x = p.tx = 200; p.y = p.ty = 345; p.vx = p.vy = 0; }); const r = [e.reiz, S.p.hull + S.p.shield === v, e.wach]; G.stop(); return r; };
    const r1 = rempel([]), r2 = rempel(['stoss_licht:1']); ok('Y ein einzelner Rempler beunruhigt nur und schadet nicht, mit Licht weniger (' + r1[0].toFixed(2) + ' gegen ' + r2[0].toFixed(2) + ')', r1[0] > 0.1 && r1[1] && !r1[2] && r2[0] > 0.02 && r2[0] < r1[0] && r2[1] && !r2[2]);

    /* Wingmen, aufladende Waffen, Skills */
    D = leer(['stoss_licht:1']); S = D.S; S.wings = [{ x: 180, y: 600 }, { x: 220, y: 600 }]; lauf(D, 2); const w1 = !S.pb.length; G.stop();
    D = leer(['blase_kanone:1']); S = D.S; S.wings = [{ x: 180, y: 600 }]; lauf(D, 1); const w2 = S.pb.some(function (b) { return b.dmg && b.vy === -560; }); G.stop();
    ok('Y Wingmen schweigen mit dem Schiff und schießen mit ihm', w1 && w2);
    SP.resetSave(); waffen([]); G.start(0); const st = G.S.weapons.length; G.stop(); ok('Y außerhalb des Schleichflugs feuert ein leeres Schiff weiter die Startwaffe', st === 1);

    /* Ausweichen: jede Gestalt weicht dem Licht, keine dem dunklen Schiff */
    const weicht = function (l, art) { const D = leer(l), S = D.S, e = sys.kolossRein(art, 200, 260, 0, 0); S.p.x = S.p.tx = 215; S.p.y = S.p.ty = 350; lauf(D, 1.2); const d = Math.abs(e.x - 200); G.stop(); return d; };
    const wd = ['schlaefer', 'zieher', 'schleier'].map(function (a) { return [weicht(['stoss_licht:1'], a), weicht([], a)]; }); ok('Y jede Gestalt weicht dem Licht träge und nur ihm [' + wd.map(function (q) { return q[0].toFixed(0); }).join(' / ') + ']', wd.every(function (q) { return q[0] > 10 && q[0] <= K.weit && q[1] < 1; }));

    /* Hinweis nach zwei Niederlagen */
    const wrack = function (n) { G.schleichFehl(n); const D = start([]); lauf(D, 5); const w = D.S.ter.some(function (b) { return b.kind === 'wrack'; }); G.stop(); return w; };
    ok('Y das Wrack mit der Lampe erscheint erst nach zwei Niederlagen', !wrack(0) && !wrack(1) && wrack(2)); G.schleichFehl(0);

    /* Start mit ausgeschalteten Waffen: nur dieser Flug, geschaltet über die vorhandenen Knöpfe; andere Missionen und der Spielstand merken nichts davon */
    SP.resetSave(); waffen(['laser:1', 'stoss_licht:1']); SP.save.wing = 1; const vorher0 = SP.exportSave(); G.schleich(); S = G.S; D = G.dev(); const aus = S.weapons.length === 2 && S.weapons.every(function (w) { return !w.on; }) && sys.stille() && S.banner.zwei === L0.satz, kn = Array.from(document.querySelectorAll('#hud-weapons .wb')), stumm0 = kn.length === 2 && kn.every(function (b) { return !b.classList.contains('on'); });
    lauf(D, 3, function (S) { S.p.inv = 1; }); const ruhig = !S.pb.length && !S.schl.licht, il = S.weapons.findIndex(function (w) { return w.id === 'stoss_licht'; }), ila = S.weapons.findIndex(function (w) { return w.id === 'laser'; });
    G.toggleWeapon(il); lauf(D, 0.3); const an1 = S.schl.licht && sys.stille() && !S.pb.length; G.toggleWeapon(ila); lauf(D, 0.6); const an2 = S.pb.length > 0 && !sys.stille(), save0 = SP.exportSave() === vorher0; G.stop();
    const andere = ['truemmer', 'nebel', 'zitadelle'].filter(function (id) { G.start(SP.missionIdx(id)); const q = G.S.weapons.length > 0 && G.S.weapons.every(function (w) { return w.on; }) && !G.S.stille; G.stop(); return !q; });
    ok('Y man startet mit ausgeschalteten Waffen, jeder Knopf schaltet seine wieder ein; Spielstand und andere Missionen bleiben unberührt ' + [aus, stumm0, ruhig, an1, an2, save0] + ' ' + andere, aus && stumm0 && ruhig && an1 && an2 && save0 && !andere.length);

    /* Vorspann: einmal je Sitzung und nur ohne Niederlage, spielt nur Bild und Ton, endet von selbst oder mit einem Tipp; danach zählt die Strecke */
    const q0 = L0.vorspann; SP.resetSave(); waffen(['laser:1']); G.schleichGesehen(false); G.schleichFehl(0); D = roh(['laser:1']); S = D.S; const rng0 = SP.rng; let zf = 0, fremd = 0; const da = !!S.schl.vor && !S.banner, hp0 = S.p.hull + S.p.shield;
    SP.rng = function () { zf++; return 0.5; }; let bilder = 0, txt = ''; lauf(D, q0.ende - 0.1, function (S) { fremd = Math.max(fremd, S.enemies.length + S.eb.length + S.pb.length); if (S.banner) txt = S.banner.txt; if (++bilder % 20 === 0) SP.gfx.render(); }); SP.rng = rng0; const b0 = S.ter.filter(function (b) { return b.kind === 'vorspann'; })[0], szene = !!S.schl.vor && b0.tot && b0.n > 10 && !b0.e.wach && b0.e.wut < 0.2;
    lauf(D, 0.3); const nachher = !S.schl.vor && S.enemies.length === 1 && Math.abs(S.enemies[0].y - q0.y) < 20 && Math.abs(S.enemies[0].x - q0.x * W) < 1 && S.banner.zwei === L0.satz && S.p.hull + S.p.shield === hp0 && S.terQ[0].t > L0.terrain[0].t + q0.ende - 0.1 && L0.terrain[0].t === 30; G.stop();
    D = roh(['laser:1']); const einmal = !D.S.schl.vor; G.stop(); G.schleichGesehen(false); G.schleichFehl(1); D = roh([]); const niemals = !D.S.schl.vor; G.stop(); G.schleichFehl(0);
    G.schleichGesehen(false); D = roh([]); lauf(D, 1); const cv = document.getElementById('cv'), tippe = function (weit) { ['pointerdown', 'pointerup'].forEach(function (a, i) { cv.dispatchEvent(new PointerEvent(a, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, clientX: 100 + i * weit, clientY: 100 })); }); };
    tippe(60); lauf(D, 0.1); const zieht = !!D.S.schl.vor; tippe(2); lauf(D, 0.1); const weg0 = !D.S.schl.vor && D.S.t < 1.5 && !G.schleichTipp(); G.stop(); G.schleichGesehen(true);
    ok('Y Vorspann: ' + q0.ende + ' s, nur Bild und Ton, danach liegt derselbe Riese da; ein Tipp überspringt ihn, Steuern nicht; er kommt nur beim ersten Versuch ' + [da, szene, fremd, zf, nachher, einmal, niemals, zieht, weg0, txt], da && szene && fremd === 0 && zf === 0 && nachher && einmal && niemals && zieht && weg0 && txt === q0.text && q0.ende >= 4 && q0.ende <= 6);

    /* Mauer rammen: kostet einmal Hülle, macht den Weg frei und stört die Riesen ringsum, weckt sie aber nicht */
    D = start([], Object.assign({}, L0, { herde: [[1, 'schlaefer', 0.7, 100, 0, 0]], terrain: [{ kind: 'mauer', t: 0, stufe: 1, tempo: 45, look: 'fels', offen: [4] }] })); S = D.S; let mr = 0, ml = 0; const huelle = S.p.hull + S.p.shield;
    lauf(D, 12, function (S) { const b = S.ter.filter(function (b) { return b.pl; })[0]; S.p.keyMode = false; S.p.tx = 120; S.p.ty = 200; if (b) ml = b.pl.filter(Boolean).length; S.enemies.forEach(function (e) { if (e.def.koloss) mr = Math.max(mr, e.reiz); }); if (S.p.y < 300) S.p.sDelay = 9; });
    const verlust = huelle - S.p.hull - S.p.shield, mw = S.schl.geweckt; G.stop(); ok('Y Mauer mit Öffnung: vier Platten; wer sie rammt, zahlt einmal und beunruhigt den Riesen daneben ' + [ml, verlust.toFixed(0), mr.toFixed(2)], ml === 4 && verlust > 5 && verlust < 40 && mr >= K.mauer * 0.9 && !mw);

    /* Zeichnen: alle Zustände ohne Fehler, ohne Zufall des Spiels */
    D = leer(['stoss_licht:1']); S = D.S; const rng = SP.rng; let griff = 0;
    ['schlaefer', 'zieher', 'schleier', 'alte'].forEach(function (a, i) { const e = sys.kolossRein(a, 80 + 70 * i, 100 + 90 * i, 0, 0); e.wut = i / 3; e.reiz = i / 3; if (i) e.tell = { t: 0.2, T: 0.5, fn: function () {} }; });
    G.TER.mauer.start({ kind: 'mauer', stufe: 1, tempo: 45, look: 'fels', offen: [0] }); for (let i = 0; i < 80; i++) sys.updateTerrain(1 / 60);
    S.ter.push({ kind: 'nadel', x: 60, y: 300, r: 30, v: 1, frei: true }, { kind: 'glimmer', x: 90, y: 90, t: 0, frei: true }, { kind: 'wrack', x: 100, y: 400, t: 1, frei: true });
    SP.rng = function () { griff++; return 0.5; }; SP.gfx.render(); S.schl.fin = 1; SP.gfx.render(); SP.rng = rng; ok('Y alle Zustände lassen sich zeichnen, ohne den Zufall des Spiels zu berühren', griff === 0); G.stop();

    /* Probe: eigenes Schiff, Rückweg, unveränderter Spielstand */
    const KEY = SP.META.saveKey, kept = localStorage.getItem(KEY); SP.saveReadonly = false; SP.resetSave(); SP.save.dev = true; SP.save.tipps.an = false /* die Führung vermerkt sich im Stand */; SP.save.credits = 4321; SP.invAdd('stoss_licht', 1, 1); SP.invAdd('blase_kanone', 1, 1); waffen(['blase_kanone:1']); SP.persist();
    const echt = SP.save, stand = SP.exportSave(), disk = localStorage.getItem(KEY), heil = function () { return SP.save === echt && !P.an() && SP.exportSave() === stand && localStorage.getItem(KEY) === disk; };
    UI.show('szenarien'); const p1 = tap('.sz [data-act="sfStart"]') && G.S && G.S.L === L0 && P.an() && G.S.weapons.length === 1 && G.S.weapons[0].id === 'blase_kanone' && G.S.stages === 1 && G.S.over === null && !G.S.weapons[0].on;
    const vorher = SP.bericht.alle().length;
    G.S.credits = 999; G.S.p.shield = 0; G.S.p.hull = 1; sys.hurt(99, null, 0, 1); lauf(G.dev(), 3); const D9 = SP.flugblatt.ausFlug(G.S.letzter), t9 = D9 && SP.flugblatt.text(D9), b9 = !!document.querySelector('#overlay [data-act="sfKopie"]') && !!t9 && t9.indexOf('Trial Sleeping Giants') > 0 && SP.flugblatt.lesen(t9).length === 1 && SP.bericht.alle().length === vorher; const p2 = tap('#overlay [data-act="sfWerkstatt"]') && UI.view() === 'werkstatt' && heil() && !document.getElementById('sf-zurueck').hidden && G.schleichFehl() === 1;
    waffen(['stoss_licht:1']); const p3 = tap('#sf-zurueck') && G.S && G.S.weapons.length === 1 && G.S.weapons[0].id === 'stoss_licht'; G.S.over = 'win'; G.S.overT = 0.05; lauf(G.dev(), 1);
    const p4 = tap('#overlay [data-act="quit"]') && UI.view() === 'szenarien' && document.getElementById('sf-zurueck').hidden; UI.show('menu'); waffen(['blase_kanone:1']);
    ok('Y der Flugbericht lässt sich danach kopieren, zählt aber nicht zu den Versuchen einer Mission', b9);
    ok('Y Probe: eigenes Schiff, ein Tipp in die Werkstatt, einer zurück, Umrüsten wirkt', p1 && p2 && p3 && p4); ok('Y danach ist der Spielstand unverändert: keine Einnahmen, kein Abschluss', heil());
    ok('Y als Mission einhängbar: Prämie, Erstbonus, Welt und Stärke liegen vor; Licht gibt es von Anfang an zu kaufen', L0.reward > 0 && L0.first > 0 && !!SP.WELTEN[L0.id] && SP.MODULES.licht.unlock === 0 && SP.MODULES.licht.price <= 1000);
    G.schleichFehl(0); if (kept === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, kept); SP.importSave(keep); SP.saveReadonly = ro; UI.show('menu');
  });

  /* Freie Bahn auf der ganzen Strecke: Der Flug läuft einmal unberührt ab; alle 0,1 s wird festgehalten, was im Weg liegt. Daraus folgt, wo ein Schiff überall sein kann,
     das höchstens 141 Einheiten/s fliegt (das langsamste Schiff schafft 230, und ab 190 stört man die Riesen), ohne je etwas zu berühren. Dann fliegt ein Schiff mit Licht
     eine dieser Bahnen wirklich. eng = Zahl der erreichbaren Orte an der engsten Stelle; falle = Orte, von denen es nicht mehr weitergeht, obwohl das Hindernis noch nicht zu sehen war. */
  SP.selftests.push(function schleichbahn(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, K = SP.KOLOSS, V = SP.gfx.view, keep = SP.exportSave(), ro = SP.saveReadonly, hv = V.H, G0 = 10, NX = 37, TEMPO = 0.1, rs = 9 * SP.SIZE.ship + 3; SP.saveReadonly = true;
    const start = function (hoch, licht) { SP.resetSave(); SP.save.slots = SP.save.slots.map(function (x, i) { return licht && !i ? 'stoss_licht:1' : null; }); G.schleich(); V.H = hoch; const D = G.dev(), S = D.S, p = S.p; S.weapons.forEach(function (w) { w.on = true; }); p.x = p.tx = 200; p.y = p.ty = V.H - V.bot - 82; S.p.keyMode = false; return D; };
    const nimm = function (hoch) {
      const D = start(hoch, false), S = D.S, l = []; let eck = 1e9;
      for (let i = 0; i < 130 * 60 && !S.over; i++) {
        S.p.skill = 'phase'; S.p.skillT = 9; S.p.inv = 1; S.p.hull = S.st.hull; S.p.x = S.p.tx = 200; S.p.y = S.p.ty = V.H - V.bot; D.update(1 / 60); if (i % 6) continue;
        const o = []; for (const b of S.ter) if (b.kind === 'nadel') o.push([b.x, b.y, b.r * 0.9 + rs]); for (const e of S.enemies) if (!e.dead && e.hits) for (const h of e.hits) o.push([e.x + h[0], e.y + h[1], h[2] + rs]); l.push(o);
        for (const e of S.enemies) if (e.def.koloss && e.art !== 'alte') for (const w of S.enemies) if (w.host) for (const h of e.hits) for (const g of w.hits) { const dx = e.x + h[0] - w.x - g[0], dy = e.y + h[1] - w.y - g[1]; eck = Math.min(eck, Math.sqrt(dx * dx + dy * dy) - h[2] - g[2]); }
      }
      const r = { l: l, t: S.t, eck: eck, wach: S.schl.geweckt, NY: Math.floor((V.H - V.bot - 50) / G0) + 1 }; G.stop(); V.H = hv; return r;
    };
    const rechne = function (R) {
      const N = NX * R.NY, T = R.l.length, frei = [], von = [], x0 = 20, y0 = 50;
      for (let k = 0; k < T; k++) { const f = new Float32Array(N).fill(0); for (const o of R.l[k]) { const q = o[2] + 22, a0 = Math.max(0, Math.ceil((o[0] - q - x0) / G0)), a1 = Math.min(NX - 1, Math.floor((o[0] + q - x0) / G0)), b0 = Math.max(0, Math.ceil((o[1] - q - y0) / G0)), b1 = Math.min(R.NY - 1, Math.floor((o[1] + q - y0) / G0)); for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const dx = x0 + a * G0 - o[0], dy = y0 + b * G0 - o[1], d = Math.sqrt(dx * dx + dy * dy) - o[2], i = b * NX + a; if (d < 0) f[i] = 1e9; else if (d < 22) f[i] += (22 - d) * 0.1; } } frei.push(f); }
      /* vorwärts: billigste Bahn zu jedem Ort */
      let gut = new Float32Array(N).fill(1e9), eng = 1e9, engT = 0; gut[Math.round((R.start - y0) / G0) * NX + 18] = 0;
      for (let k = 1; k < T; k++) { const neu = new Float32Array(N).fill(1e9), v = new Int32Array(N), f = frei[k]; let n = 0; for (let b = 0; b < R.NY; b++) for (let a = 0; a < NX; a++) { const i = b * NX + a; if (f[i] >= 1e9) continue; let best = 1e9, w = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const u = a + x, z = b + y; if (u < 0 || z < 0 || u >= NX || z >= R.NY) continue; const c = gut[z * NX + u] + (x || y ? 0.3 : 0); if (c < best) { best = c; w = z * NX + u; } } if (best < 1e9) { neu[i] = best + f[i] + Math.abs(y0 + b * G0 - R.start) * 0.0005; v[i] = w; n++; } } gut = neu; von.push(v); if (n < eng && k > 40) { eng = n; engT = k * TEMPO; } }
      let i = -1, best = 1e9; for (let j = 0; j < N; j++) if (gut[j] < best) { best = gut[j]; i = j; }
      const bahn = []; if (i >= 0) { for (let k = T - 1; k >= 0; k--) { bahn[k] = [x0 + i % NX * G0, y0 + Math.floor(i / NX) * G0]; if (k) i = von[k - 1][i]; } }
      /* rückwärts: von wo geht es bis zum Ende weiter */
      let geht = new Uint8Array(N); for (let j = 0; j < N; j++) geht[j] = frei[T - 1][j] < 1e9 ? 1 : 0; let falle = 0, weit = 0, wo = '';
      for (let k = T - 2; k >= 0; k--) { const neu = new Uint8Array(N), f = frei[k]; for (let b = 0; b < R.NY; b++) for (let a = 0; a < NX; a++) { const j = b * NX + a; if (f[j] >= 1e9) continue; let g = 0; for (let y = -1; y <= 1 && !g; y++) for (let x = -1; x <= 1 && !g; x++) { const u = a + x, z = b + y; if (u >= 0 && z >= 0 && u < NX && z < R.NY && geht[z * NX + u]) g = 1; } neu[j] = g;
        if (!g && k) { let d = 1e9; for (const o of R.l[k]) { const dx = x0 + a * G0 - o[0], dy = y0 + b * G0 - o[1]; d = Math.min(d, Math.sqrt(dx * dx + dy * dy) - o[2]); } if (d > weit) { weit = d; wo = (k * TEMPO).toFixed(0) + ' s bei ' + (x0 + a * G0) + '/' + (y0 + b * G0); } if (d > K.sicht * 0.85) falle++; } } geht = neu; }
      return { bahn: bahn, eng: eng, engT: engT, falle: falle, weit: weit, wo: wo, da: best < 1e9 };
    };
    const zeilen = []; let gut = true;
    [600, 860].forEach(function (h) {
      const R = nimm(h); R.start = h - V.bot - 82; const E = rechne(R); let tr = 0, wach = false, reiz = 0, win = false, tempo = 0;
      if (E.da) { const D = start(h, true), S = D.S, alt = sys.hurt; sys.hurt = function () { tr++; alt.apply(null, arguments); }; for (let i = 0; i < 130 * 60 && !S.over; i++) { const q = E.bahn[Math.min(E.bahn.length - 1, Math.floor(i / 6) + 2)]; S.p.keyMode = false; S.p.tx = q[0]; S.p.ty = q[1]; D.update(1 / 60); tempo = Math.max(tempo, Math.sqrt(S.p.vx * S.p.vx + S.p.vy * S.p.vy)); S.enemies.forEach(function (e) { if (e.def.koloss) reiz = Math.max(reiz, e.reiz); }); } win = S.over === 'win'; wach = S.schl.geweckt; sys.hurt = alt; G.stop(); V.H = hv; }
      zeilen.push('Höhe ' + h + ': ' + R.t.toFixed(0) + ' s, engste Stelle ' + E.eng + ' Orte bei ' + E.engT.toFixed(0) + ' s, Umkehr spätestens ' + E.weit.toFixed(0) + ' vorher (' + E.wo + '), Riese zu Mauer ' + R.eck.toFixed(0) + ', geflogen: ' + (win ? 'Sieg' : 'nein') + ', Berührungen ' + tr + ', Unruhe ' + reiz.toFixed(2) + ', Tempo ' + tempo.toFixed(0));
      gut = gut && E.da && !E.falle && R.eck > 25 && win && !tr && !wach && reiz < 0.7;
    });
    const langsam = Math.min.apply(null, Object.keys(SP.SHIPS).map(function (k) { return SP.SHIPS[k].speed; }));
    ok('Y freie Bahn auf der ganzen Strecke, langsamer als jedes Schiff (' + langsam + ') und leiser als ' + K.leise + ': ' + zeilen.join(' · '), gut && langsam > 141 && K.leise > 141);
    /* Keine leere Strecke: Vom Beginn bis zur Alten kommt spätestens alle 5 s etwas Neues ins Bild */
    const z = SP.SCHLEICH.herde.map(function (q) { return q[0]; }).concat(SP.SCHLEICH.terrain.map(function (d) { return d.t; })).sort(function (a, b) { return a - b; }); let luecke = 0; z.forEach(function (x, i) { if (i) luecke = Math.max(luecke, x - z[i - 1]); });
    ok('Y keine leere Strecke: höchstens ' + luecke.toFixed(1) + ' s zwischen zwei Auftritten', luecke <= 5);
    SP.importSave(keep); SP.saveReadonly = ro; V.H = hv;
  });
})();
