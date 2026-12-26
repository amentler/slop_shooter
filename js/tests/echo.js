/* Selbsttest von Echo (js/data/echo.js, js/game/echo.js): Echos fliegen und schießen gleich bei jeder Bildrate und jeder Bildschirmgröße, zwei Knoten schafft
   niemand allein, niemand bleibt stecken, Beute gibt es nur einmal, und am Ende knallt nichts. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, sys = G.sys, Q = SP.ECHO, V = SP.gfx.view, UI = SP.ui, P = SP.pruefstand, Z = SP.szenario, L0 = SP.ECHO_LEVEL, keep = SP.exportSave(), ro = SP.saveReadonly, H0 = V.H;
    const start = function (wer, L, et) {
      SP.save.dev = true; P.betreten(); if (typeof wer === 'string') Z.laden(Z.von(wer)); else P.setze(P.norm({ schiff: 'titan', waffen: wer }), true);
      sys.echoMerk(et || 0); G.sonder = L || L0; G.start(8); const D = G.dev(); D.update(1 / 60); return D;
    };
    const stop = function () { G.pilot(0); G.stop(); P.verlassen(); V.H = H0; sys.echoMerk(0); };
    const lauf = function (D, s, f, dt) { const n = Math.round(s / (dt || 1 / 60)); for (let i = 0; i < n && !D.S.ended; i++) { if (f && f(D.S, D.S.echo) === false) return; D.update(dt || 1 / 60); } };
    /* steuert in den ersten freien Knoten, sobald er sich füllt; davor und darin weicht der übliche Pilot aus */
    const lenker = function (S, b) {
      const p = S.p; if (b.modus !== 'flug') return; const A = sys.echoAuf(b); if (b.t < A - 2 || b.t > b.E.auf[1]) return; let k = b.ziel;
      if (k === undefined || b.zielL !== b.et + '-' + b.lauf + '-' + b.wdh) { b.zielL = b.et + '-' + b.lauf + '-' + b.wdh; let d = 1e9; for (let i = 0; i < b.voll.length; i++) if (b.voll[i] < 0) { const o = sys.echoKnoten(b, i), q = Math.abs(o[0] - p.x); if (q < d) { d = q; k = i; } } b.ziel = k; }
      const o = sys.echoKnoten(b, k), r = 38; p.keyMode = false; p.tx = Math.max(o[0] - r, Math.min(o[0] + r, p.tx)); p.ty = Math.max(o[1] - r, Math.min(o[1] + r, p.ty));
    };
    /* ganzer Flug; pilot 1 schwach, 2 gut. Liefert je Etappe Zeit, tiefsten Stand, Wiederholungen */
    const flug = function (wer, pilot, h, et, dt) {
      const D = start(wer, null, et), S = D.S, b = S.echo, voll = S.st.hull + S.maxShield, r = { et: [], pb: 0, eb: 0, bossT: 0, kelch: [], weg: {} }; if (h) V.H = h; G.pilot(pilot); b.lenk = lenker; let vor = -1, wdh = '', hurt = sys.hurt;
      sys.hurt = function (d, o) { const p = S.p, a = p.hull + p.shield; hurt.apply(sys, arguments); const x = a - p.hull - p.shield; if (x > 0) { const n = (o && o.wer) || S.wer || '?'; r.weg[n] = (r.weg[n] || 0) + x / voll; r.et[r.et.length - 1].n++; } };
      lauf(D, 600, function (S, b) {
        if (b.et !== vor) { vor = b.et; r.et.push({ t0: S.t, min: 1, n: 0, w: 0, huelle: 1 }); } const q = r.et[r.et.length - 1], p = S.p; q.min = Math.min(q.min, (p.hull + p.shield) / voll); q.huelle = Math.min(q.huelle, p.hull / S.st.hull); q.t = S.t - q.t0;
        const s = b.et + '|' + b.lauf + '|' + b.wdh; if (s !== wdh) { wdh = s; if (b.wdh) q.w++; if (S.boss && b.lauf === 2) r.kelch.push(Math.round(100 * S.boss.hp / S.boss.maxhp)); } if (S.boss) r.auf = b.kelchT;
        r.pb = Math.max(r.pb, S.pb.length); r.eb = Math.max(r.eb, S.eb.length); r.echoPb = Math.max(r.echoPb || 0, S.pb.reduce(function (n, g) { return n + (g.echo ? 1 : 0); }, 0));
      }, dt);
      sys.hurt = hurt; r.win = S.over === 'win'; r.t = S.t; r.kills = S.kills; r.geld = S.credits; r.voll = Math.round(voll); r.dps = Math.round(S.weapons.reduce(function (n, w) { return n + w.dps; }, 0)); r.geheilt = S.geheilt || 0; stop(); return r;
    };
    const zeig = function (r) { return (r.win ? 'SIEG ' : 'tot ') + r.t.toFixed(0) + ' s, ' + r.kills + ' Abschüsse, dps ' + r.dps + ', Leben ' + r.voll + ' | ' + r.et.map(function (e, i) { return 'E' + (i + 1) + ' ' + e.t.toFixed(0) + ' s min ' + Math.round(e.min * 100) + ' % (Hülle ' + Math.round(e.huelle * 100) + ') ' + e.n + ' Treffer, wdh ' + e.w; }).join(' | ') + ' | Kelch ' + r.kelch.join('>') + ' (auf ' + (r.auf || 0).toFixed(1) + ' s) | pb ' + r.pb + '/' + r.echoPb + ' eb ' + r.eb + ' | ' + Object.keys(r.weg).map(function (k) { return k + ' ' + Math.round(r.weg[k] * 100); }).join(' '); };
    if (window.ECHO_NUR) { window.ECHO_NUR.forEach(function (q) { SP.withRng(q[4] || 1, function () { ok(q.join() + ': ' + zeig(flug(q[0], q[1], q[2], q[3]))); }); }); SP.importSave(keep); SP.saveReadonly = ro; return; }

    /* ---------- Daten ---------- */
    ok('E Echo: 124 breite Knoten in den oberen zwei Dritteln, keine zwei berühren sich, auch auf flachen Bildern', L0.echo.every(function (E) { return E.knoten.every(function (k, i) { return k[0] - Q.r >= 0 && k[0] + Q.r <= 400 && k[1] <= 0.667 && E.knoten.every(function (m, j) { return i === j || Math.sqrt((k[0] - m[0]) * (k[0] - m[0]) + (k[1] - m[1]) * (k[1] - m[1]) * 360000) > 2 * Q.r; }); }); }));
    ok('E zwei Knoten schafft niemand allein, auch nicht mit der Zugabe beim Wiederholen', L0.echo.every(function (E) { return E.boss || E.auf[1] - E.auf[0] + Q.mehrMax < 2 * E.halt; }));
    ok('E jeder Durchgang bringt eine neue Gruppe, jede in mindestens zwei Fassungen', L0.echo.every(function (E) { return E.neu.length === E.knoten.length && E.neu.slice(1).every(function (v) { return v.length >= 2 && new Set(v.map(function (x) { return JSON.stringify(x); })).size === v.length; }); }));

    /* ---------- Genau gleich ---------- */
    const leer = Object.assign({}, L0, { echo: [Object.assign({}, L0.echo[0], { basis: [], neu: [[[]], [[]]] })] });
    const strecke = function (S, b) { const p = S.p; if (b.modus !== 'flug') return; p.keyMode = false; p.tx = 200 + 150 * Math.sin(b.t * 1.1); p.ty = V.H * (0.75 + 0.1 * Math.sin(b.t * 0.7)); if (b.t > 14) { p.tx = 86; p.ty = V.H * 0.42; } if (Math.abs(b.t - 6) < 0.009 || Math.abs(b.t - 9) < 0.009) S.weapons[1].on = b.t > 8; };
    let D = start(['blase_kanone:5', 'blase_streu:4', 'blase_gewehr:5'], leer), S = D.S, b = S.echo; b.lenk = strecke; S.weapons.forEach(function (w) { w.heatBase = 0; }); lauf(D, 60, function (S, b) { return b.modus !== 'spul'; });
    ok('E wer im Knoten steht, dessen Durchgang wird zum Echo Nummer 1', b.echos.length === 1 && b.echos[0].knoten === 0 && b.lauf === 1 && !b.wdh);
    const q0 = b.echos[0], aus = q0.schuss.filter(function (s) { return s[1] === 1 && s[0] > 6.05 && s[0] < 8.95; }).length, an = q0.schuss.filter(function (s) { return s[1] === 1 && s[0] > 9.1; }).length;
    ok('E das Echo merkt sich, wann eine Waffe aus war (' + aus + ' / ' + an + ')', !aus && an > 3); const eigen = S.weapons.map(function (w) { return w.dmg * w.rate * w.count; }), licht = q0.w.map(function (w) { return w.dmg * w.count / w.takt; });
    ok('E halb so viele Geschosse, gleicher Schaden', q0.w.every(function (w, i) { return Math.abs(licht[i] / eigen[i] - 1) < 0.01 && w.shown / w.takt <= 0.67 * S.weapons[i].shown * S.weapons[i].rate + 1e-6; })); stop();
    const bild = function (dt, h, saat) {
      return SP.withRng(saat, function () {
        const D = start(['blase_kanone:5', 'blase_streu:4', 'blase_gewehr:5'], leer), S = D.S, b = S.echo; V.H = h; S.weapons.forEach(function (w) { w.on = false; }); q0.i = 0; b.echos = [q0]; b.lauf = 1; b.voll = [0, -1]; b.neuK = -1; b.modus = 'zeigen'; b.m = b.dauer = 1; D.update(dt); let n = 0; const o = [];
        lauf(D, 12, function (S, b) { if (b.t >= 12 - 1e-6) return false; n++; }, dt); const l = S.pb.filter(function (g) { return g.echo; }).map(function (g) { return [Math.round(g.x * 10) / 10, Math.round((g.y - q0.P.y) * 10) / 10]; }).sort(function (u, v) { return u[0] - v[0] || u[1] - v[1]; });
        o.push(b.t.toFixed(4), q0.i, q0.P.x.toFixed(3), (q0.P.y / h).toFixed(5)); stop(); return { o: o.join(), l: l };
      });
    };
    const gleich = function (u, v) { return u.o === v.o && u.l.length === v.l.length && u.l.every(function (a) { return v.l.some(function (c) { return Math.abs(a[0] - c[0]) < 0.6 && Math.abs(a[1] - c[1]) < 0.6; }); }); };
    const b60 = bild(1 / 60, 720, 1), b30 = bild(1 / 30, 720, 2), b144 = bild(1 / 144, 720, 3), h6 = bild(1 / 60, 600, 4), h8 = bild(1 / 60, 860, 5);
    ok('E dasselbe Echo bei 30, 60 und 144 Bildern je Sekunde und bei anderem Zufall: gleicher Ort, gleiche Geschosse (' + b60.o + ' · ' + b60.l.length + ')', b60.l.length > 5 && gleich(b60, b30) && gleich(b60, b144));
    ok('E auf flachen und hohen Bildern derselbe Weg, dieselben Schüsse', h6.o === b60.o && h8.o === b60.o);
    for (const h of [600, 860]) { V.H = h; const o = b.E.knoten[0], x = q0.x[q0.n - 5], y = q0.y[q0.n - 5]; ok('E das Echo steht auch bei Bildhöhe ' + h + ' in seinem Knoten', Math.hypot(x - o[0], (y - o[1]) * h) < Q.r); } V.H = H0;

    /* ---------- Nie stecken bleiben ---------- */
    D = start('m10-passend'); S = D.S; b = S.echo; const faelle = []; let geld = 0, kette = [], huelle = 1; b.lenk = function (S, b) { S.p.keyMode = false; S.p.tx = 200; S.p.ty = V.H - V.bot - 40; S.p.inv = 1; S.p.hull = S.st.hull * 0.5; };
    lauf(D, 130, function (S, b) { const f = b.lauf + '/' + b.wdh; if (b.modus === 'flug' && faelle[faelle.length - 1] !== f) { faelle.push(f); kette.push(b.plan.length); if (b.wdh === 1) geld = S.credits; } if (b.modus === 'zeigen' && b.m < 0.02) huelle = S.p.hull / S.st.hull; });
    ok('E wer nie im Knoten steht, fliegt denselben Durchgang noch einmal, ohne Niederlage (' + faelle.join(' ') + ')', !S.over && faelle.length >= 5 && faelle.every(function (f, i) { return f === '0/' + i; }));
    ok('E Beute gibt es in einem wiederholten Durchgang nicht noch einmal, die Hülle bleibt, wie sie war', S.credits === geld && geld > 0 && Math.abs(huelle - 0.5) < 0.05 && S.p.shield === S.maxShield); stop();

    /* ---------- Ganzer Flug ---------- */
    const r = SP.withRng(4, function () { return flug('m10-stark', 2, 0, 0); });
    ok('E drei Etappen bis zum Ende: ' + zeig(r), r.win && r.et.length === 3 && !r.geheilt);
    /* Schluss: kein Knall, Abrechnung auf dem üblichen Weg */
    D = start('m10-stark', null, 2); S = D.S; b = S.echo; b.lenk = function (S, b) { lenker(S, b); if (b.modus === 'flug' && b.t > 11) { const o = sys.echoKnoten(b, b.lauf); S.p.x = S.p.tx = o[0]; S.p.y = S.p.ty = o[1]; } S.p.hull = S.st.hull; S.p.dead = false; }; let zu = 0, offen = 0, knall = 0, ton = SP.audio.play;
    SP.audio.play = function (n) { if (n === 'bossBoom') knall++; ton.apply(SP.audio, arguments); };
    lauf(D, 200, function (S, b) { const e = S.boss; if (!e) return; if (b.lauf < 2 && e.hp < e.maxhp) zu++; if (b.kelch) offen += 1 / 60; if (b.kelch && e.hp > 9 && offen > 3) { e.hp = 5; } });
    SP.audio.play = ton; ok('E Matriarchin: zu unverwundbar, offen nur mit drei besetzten Knospen, am Ende kein Knall, Echos im Schiff (' + zu + ', ' + offen.toFixed(1) + ' s)', !zu && offen > 3 && !knall && S.over === 'win' && b.eins === 2 && S.ended && sys.echoMerk() === 0); stop();

    /* ---------- Grenzen mit den wildesten Waffen ---------- */
    const mess = function (l) { const D = start(l, null, 1), S = D.S; S.weapons.forEach(function (w) { w.heatBase = 0; }); let m = 0, alle = 0, g = 0; G.pilot(2); S.echo.lenk = function (S, b) { lenker(S, b); if (b.modus === 'flug') S.p.inv = 1; }; lauf(D, 100, function (S, b) { if (b.et > 1) return false; let n = 0; for (const x of S.pb) if (x.echo && !x.dead) n++; m = Math.max(m, n); alle = Math.max(alle, S.pb.length); g = Math.max(g, b.echos.length); }); stop(); return [m, alle, g]; };
    D = start(['blase_kanone:5']); const st = D.S.st, wild = Object.keys(SP.MODULES).map(function (id) { const w = SP.loadout([id + ':10'], st, null, null, 'titan', true)[0]; return w && !w.charge && w.form !== 'beam' && w.form !== 'aura' && w.form !== 'front' && !w.rail ? [id + ':10', w.rate * w.shown * (w.form === 'flame' ? 0.55 * w.range : w.homing ? 1.6 : 700 / w.speed), w.form] : null; }).filter(Boolean).sort(function (u, v) { return v[1] - u[1]; }); stop();
    [wild.filter(function (w) { return w[2] !== 'flame'; }), wild.filter(function (w) { return w[2] === 'flame'; })].forEach(function (l) {
      const k = l.slice(0, 5).map(function (w) { return w[0]; }), m1 = mess(k);
      ok('E Obergrenze: zwei Echos mit den dichtesten Waffen der Stufe 10 haben zusammen höchstens ' + 3 * Q.hoechstens + ' Geschosse im Bild (' + m1.join(' / ') + ', ' + k.join(' ') + ')', m1[2] === 2 && m1[0] <= 3 * Q.hoechstens);
    });

    /* ---------- Probe ---------- */
    const pr = SP.PROBEN.filter(function (q) { return q.id === 'pr-echo'; })[0]; ok('E steht als Probe im Prüfstand, mit eigenem Schiff und Stärke zwischen Mission 9 und 10', !!pr && pr.eigen && pr.m === SP.missionIdx('treibjagd') && L0.hpMul > SP.missionVon(SP.missionIdx('treibjagd')).hpMul && L0.hpMul < SP.LEVELS[SP.missionIdx('herzwerk')].hpMul);
    SP.importSave(keep); SP.save.dev = true; const vor = SP.exportSave(); UI.actions.prStart('pr-echo'); S = G.S; if (S) G.dev().update(1 / 60); const richtig = !!S && !!S.echo && S.echo.et === 0; if (S) { sys.hud(); ok('E die Leiste nennt den Durchgang', /Pass 1 of 2/.test(document.getElementById('hud-echo').textContent)); G.stop(); }
    UI.show('menu'); ok('E die Probe startet und lässt den Spielstand unverändert', richtig && SP.exportSave() === vor);
    ok('E als Mission einhängbar: Prämie, Erstbonus, Welt und Boss liegen vor', L0.reward > 0 && L0.first > 0 && !!SP.WELTEN[L0.id] && !!SP.BOSSES[L0.boss]);
    SP.importSave(keep); SP.saveReadonly = ro; UI.show('menu');
  });
})();
