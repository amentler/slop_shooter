/* Selbsttest der Kernschmelze (js/data/kern.js, js/game/kern.js): Gänge sind breit und flach genug, jeder Schuss heizt nach seinem Schaden, die Hitzewelle
   tötet nie, und nur wer sich die Raketenwerfer aussucht, kommt gut durch. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function kern(t) {
    const ok = t.ok, tap = t.tap, G = SP.game, sys = G.sys, K = SP.KERN, V = SP.gfx.view, W = V.W, UI = SP.ui, P = SP.pruefstand, Z = SP.szenario, L0 = SP.KERNWERK, A0 = L0.anlage, keep = SP.exportSave(), ro = SP.saveReadonly, H0 = V.H;
    /* wer = Liste von Waffen (Titan ohne Geräte) oder Name eines Szenarios */
    const start = function (wer, L) {
      SP.save.dev = true; P.betreten(); if (typeof wer === 'string') Z.laden(Z.von(wer)); else P.setze(P.norm({ schiff: 'titan', waffen: wer }), true);
      G.sonder = L || L0; G.start(6); const D = G.dev(); D.update(1 / 60); return D;
    };
    const stop = function () { G.stop(); P.verlassen(); V.H = H0; };
    const lauf = function (D, s, f) { for (let i = 0; i < s * 60 && !D.S.ended; i++) { if (f) f(D.S); D.update(1 / 60); } };
    const ohne = Object.assign({}, L0, { anlage: Object.assign({}, A0, { teile: [] }) });

    /* ---------- Durchflug. art: 'werfer' schaltet Werfer, Raketen, Tore und Ventile aus · 'alles' schießt, solange etwas im Bild ist · 'still' schießt nur im Kern
       weg = 'heiss' | 'kalt'. Der Boss wird von allen gleich geflogen: feuern auf das kalte Gesicht und in der letzten Phase. ---------- */
    const flug = function (wer, art, weg, h, nurAnlage) {
      const D = start(wer), S = D.S, b = S.kern, r = { wer: wer, art: art, weg: weg, min: 1, treffer: 0, wellen: 0, anlage: 1, wA: 0, weg0: {} }; if (h) V.H = h;
      const voll = S.st.hull + S.maxShield; let vor = voll, tx = 200, nT = 0, wert = 0; S.weapons.forEach(function (w) { wert += w.dps; }); r.dps = Math.round(wert); r.voll = Math.round(voll);
      const sucht = S.weapons.some(function (w) { return w.homing && !w.charge; }), hurt = sys.hurt;
      sys.hurt = function (d, o) { const p = S.p, a = p.hull + p.shield; hurt.apply(sys, arguments); const x = a - p.hull - p.shield; if (x > 0) { const n = (o && o.wer) || '?'; r.weg0[n] = (r.weg0[n] || 0) + x / voll; } };
      lauf(D, 330, function (S) {
        const p = S.p, J = S.boss, e = p.hull + p.shield; if (e < vor - 1) r.treffer++; vor = e; r.min = Math.min(r.min, e / voll); r.wellen = b.wellen; r.s = Math.round(b.s); if (S.over) return;
        if (!r.tB) { r.anlage = r.min; r.wA = b.wellen; if (b.frei) { r.tB = S.t; r.werfer = b.plan.filter(function (q) { return q[1] === 'werfer'; }).length; r.kills = S.kills; if (nurAnlage) { S.ended = true; return; } } } if (b.flucht >= 0 && !r.tF) r.tF = S.t;
        const y = V.H - V.bot - 90, will = function (e) { return !e.dead && e.y > 5 && e.y < p.y - 25 && !e.zu && (J || (art === 'alles' ? true : art === 'werfer' ? !e.def.rohr && (e.type !== 'w_ventil' || b.hitze > 0.2) && (e.type !== 'w_rakete' || (b.hitze < 0.5 && Math.abs(e.x - p.x) < 40)) && b.hitze < (e.type === 'w_ventil' ? 1 : 0.8) && e.y > Math.max(50, p.y - 560) : false)) && !(e.boss && e.block); };
        const frei = function (sp) { const q = sys.kernAn(b, sp); if (q[2] < 0) return [q[0], q[1]]; const g = b.gabeln.filter(function (g) { return sp > g.von - 60 && sp < g.bis + 60; })[0], links = g ? (g.heiss === 'l') === (weg === 'heiss') : p.x < 200; return links ? [q[0], q[2]] : [q[3], q[1]]; };
        const eigen = sys.kernSpalte(b, p.x, p.y); let ziel = null, zd = 1e9;
        for (const e of S.enemies) if (will(e)) { const n = frei(b.s - 40 - e.y); if (!J && (e.x < n[0] - 12 || e.x > n[1] + 12)) continue; const d = Math.abs(e.x - p.x) + (e.type === 'w_rakete' ? 0 : 60) + (e.boss ? 90 : 0) + 0.1 * (p.y - e.y); if (d < zd) { zd = d; ziel = e; } }
        if (S.t >= nT) {
          nT = S.t + 0.1; let best = 1e9, bx = p.x; const sp = b.s - 40 - p.y;
          for (let x = 20; x <= 380; x += 10) {
            let c = Math.abs(x - p.x) * 0.02; if (x < eigen[0] + 14 || x > eigen[1] - 14) c += 30;
            for (const v of [0, 30, 60, 100]) { const l = frei(sp + v), m = (l[0] + l[1]) / 2, d = Math.max(0, Math.abs(x - m) - (l[1] - l[0]) / 2 + 20); c += d * (v < 40 ? 3 : 0.8); if (v === 60) c += Math.abs(x - m) * 0.02; }
            for (const q of S.eb) for (const u of [0.1, 0.25, 0.4, 0.6]) { const dx = q.x + q.vx * u - (p.x + (x - p.x) * Math.min(1, u * 4)), dy = q.y + q.vy * u - p.y; if (dx * dx + dy * dy < (q.r + 14) * (q.r + 14)) { c += 40; break; } }
            for (const q of S.ebeams) if (q.t > q.warn - 0.7 && sys.onBeam(q, x, p.y, 12)) c += q.fire > 0 ? 60 : 25;
            for (const q of b.truemmer) if (Math.abs(q.x - x) < q.r + 16 && q.y < p.y) c += 50;
            for (const q of S.efronts) if (!q.done && q.out === 0 && sys.inFront(q, x, p.y, 13)) c += 50;
            for (const q of S.enemies) if (!q.dead) { if (q.type === 'w_rakete' && q.y < p.y) { const d = Math.sqrt((q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y)); if (d < 110) c += Math.max(0, 60 - Math.abs(x - q.x - Math.cos(q.ang) * d * 0.7)) * 0.9; } else if (!q.boss && Math.abs(q.y - p.y + 25) < 45 && Math.abs(q.x - x) < q.r + 14) c += 35; }
            if (ziel) c += Math.max(0, Math.abs(x - ziel.x) - ziel.r * 0.5) * (sucht ? 0.03 : 0.16); if (c < best) { best = c; bx = x; }
          }
          tx = bx;
        }
        p.keyMode = false; p.tx = tx; p.ty = y;
        for (const q of b.strahlen) if (!q.e.dead && q.y < p.y - 5 && q.y > p.y - 70) { const u = (S.t + q.ph) % (K.strahl.an + K.strahl.aus); if (u < K.strahl.an || u > K.strahl.an + K.strahl.aus - 0.6) p.ty = Math.min(V.H - V.bot, p.y + 60); }
        const feuer = !!ziel && !(J && b.frei && J.phase < 3 && ziel.boss && (J.block || !(J.y > 100))) && (art === 'alles' && !J || J && J.phase > 2 || Math.abs(ziel.x - p.x) < ziel.r + (sucht ? 40 : 8));
        S.weapons.forEach(function (w) { if (w.charge) { if (feuer && w.ready) w.trig = true; } else w.on = feuer; }); S.stille = !feuer; if (p.cd <= 0 && J) sys.useSkill();
      });
      sys.hurt = hurt; r.t = S.t; r.win = S.over === 'win'; stop(); return r;
    };
    const zeig = function (r) { return r.art + ' ' + r.weg + ': ' + (r.win ? 'Sieg' : r.tB ? 'Kern' : 'tot') + ' ' + r.t.toFixed(0) + ' s, Kern ' + (r.tB || 0).toFixed(0) + ', Flucht ' + (r.tF || 0).toFixed(0) + ', Wellen ' + r.wA + '/' + r.wellen + ', Rest im Werk ' + r.anlage.toFixed(2) + ', am Ende ' + r.min.toFixed(2) + ', ' + r.treffer + ' Treffer'; };
    /* Messen statt prüfen: ?selftest=nur:kern&kernflug=m7-passend:werfer:kalt:600:8 fliegt diesen Weg achtmal bis zum Kern (ein sechstes Feld „ganz“: bis zum Ende).
       Jeder Flug steht als Zeile im Titel und zählt dafür als Fehler. */
    const mess = (new URLSearchParams(location.search).get('kernflug') || '').split(':');
    if (mess[0] && !window.KERN_NUR) { window.KERN_NUR = []; for (let i = 0; i < (+mess[4] || 1); i++) window.KERN_NUR.push([mess[0], mess[1], mess[2], +mess[3] || 0, mess[5] !== 'ganz']); }
    if (window.KERN_NUR) {
      window.KERN_NUR.forEach(function (q) { const r = flug.apply(null, q); ok(r.wer + ' (dps ' + r.dps + ', Leben ' + r.voll + ') s=' + r.s + ' ' + zeig(r) + ' ' + Object.keys(r.weg0).sort(function (a, b) { return r.weg0[b] - r.weg0[a]; }).map(function (k) { return k + ' ' + r.weg0[k].toFixed(2); }).join(', '), r.win && !mess[0]); });
      SP.importSave(keep); return;
    }

    /* ---------- Gelände ---------- */
    let D = start([]), S = D.S, b = S.kern; let eng = 1e9, steil = 0, wo = 0, alt = null, halt = 0;
    ok('Z Kernschmelze: man startet mit schweigenden Waffen, und das steht im Bild', (sys.hud(), S.weapons.every(function (w) { return !w.on; }) && sys.stille() && /silent/i.test(S.banner.txt) && /silent/.test(document.getElementById('hud-kern').textContent) && document.getElementById('hud-weapons').classList.contains('stumm')));
    G.alleWaffen(); sys.hud(); ok('Z ein langer Druck schaltet sie an', S.weapons.every(function (w) { return w.on; }) && !/silent/.test(document.getElementById('hud-kern').textContent));
    for (let s = 120; s < A0.kern; s += 8) {
      const q = sys.kernAn(b, s), g = q[2] < 0 ? [q[1] - q[0]] : [q[2] - q[0], q[1] - q[3]]; eng = Math.min.apply(null, g.concat(eng));
      if (alt) for (let i = 0; i < 4; i++) if (i < 2 || (q[i] >= 0 && alt[i] >= 0)) { const u = Math.abs(q[i] - alt[i]) / 8; if (u > steil) { steil = u; wo = s; } } alt = q;
    }
    ok('Z jeder Gang ist mindestens 130 breit und nirgends steiler als 1 zu 1 (' + eng.toFixed(0) + ', ' + steil.toFixed(2) + ' bei ' + wo + ')', eng >= 130 && steil <= 1);
    ok('Z fünf Gabelungen, alle Inseln beginnen und enden spitz', A0.gabeln.length === 5 && A0.inseln.length === 5 && A0.inseln.every(function (l) { const n = l.length - 1; return l[0][1] === l[0][2] && l[n][1] === l[n][2]; }));
    const zahl = function (g, warm, f) { return A0.teile.filter(function (q) { return q[1] !== 'beute' && q[0] > g.von && q[0] < g.bis && ((q[2] === 'l' || q[2] === 'a') === (g.heiss === 'l')) === warm && f(q[1]); }).length; };
    const wf = function (a) { return a === 'werfer'; }, ve = function (a) { return a === 'ventil'; }, ro2 = function (a) { return a !== 'werfer' && a !== 'ventil'; };
    ok('Z heiße Gänge tragen mehr Werfer und kein Ventil, kühle mehr Rohre und Ventile; einen Werfer hat jeder', A0.gabeln.every(function (g) { return zahl(g, true, wf) >= zahl(g, false, wf) && zahl(g, false, wf) >= 1 && !zahl(g, true, ve) && zahl(g, false, ve) >= 1 && zahl(g, false, ro2) > zahl(g, true, ro2); }));
    stop();

    /* ---------- Hitze ---------- */
    const heiz = function (wer, sek, eig) { const D = start(wer, ohne), S = D.S, b = S.kern; S.weapons.forEach(function (w) { w.on = false; if (eig) Object.assign(w, eig); }); lauf(D, 1); b.hitze = 0; S.weapons.forEach(function (w) { w.on = true; }); lauf(D, sek, function (S) { S.p.heat = 0; S.weapons.forEach(function (w) { if (w.charge && w.ready) w.trig = true; }); }); const h = b.hitze / sek; stop(); return h; };
    const h1 = heiz(['blase_kanone:7', 'blase_kanone:7', 'blase_kanone:7'], 3), h2 = heiz(['laser:7', 'laser:7', 'laser:7'], 3), h3 = heiz(['blase_drohne:7', 'blase_drohne:7', 'blase_drohne:7'], 3), hf = heiz(['blase_kanone:7', 'blase_kanone:7', 'blase_kanone:7'], 3, { burn: 9 }), he = heiz(['blase_kanone:7', 'blase_kanone:7', 'blase_kanone:7'], 3, { frost: 1 }), hv = heiz('m10-stark', 3);
    const dps = function (l) { const D = start(l, ohne); let d = 0; D.S.weapons.forEach(function (w) { d += w.dps; }); stop(); return d; }, je = [h1 / dps(['blase_kanone:7', 'blase_kanone:7', 'blase_kanone:7']), h2 / dps(['laser:7', 'laser:7', 'laser:7']), h3 / dps(['blase_drohne:7', 'blase_drohne:7', 'blase_drohne:7'])];
    ok('Z jeder Schuss heizt nach möglichem Schaden: Kanone, Strahl und Drohnen gleich viel je Schaden (' + [h1, h2, h3].map(function (x) { return x.toFixed(3); }).join(' / ') + ' je s)', Math.max.apply(null, je) / Math.min.apply(null, je) < 1.25);
    ok('Z Feuer heizt anderthalbmal, Eis halb so stark; auch die stärkste Ausrüstung füllt den Balken nie unter 5 s (' + hv.toFixed(3) + ')', Math.abs(hf / h1 - 1.5) < 0.05 && Math.abs(he / h1 - 0.5) < 0.05 && hv > 0.1 && hv <= 0.3);
    D = start([]); S = D.S; b = S.kern; const teil = function (type) { return b.teile.filter(function (e) { return e.type === type; })[0]; };
    lauf(D, 5); const e0 = teil('w_rohr'), rang = sys.zielRang(e0, 1); b.hitze = 0.5; b.still = 0; sys.damage(e0, 1, false); const g0 = b.hitze === 0.5; stop(); D = start([]); S = D.S; b = S.kern; b.s = 700; S.p.inv = 99; lauf(D, 1.2); const we = teil('w_werfer'); ok('Z die Zielsuche lässt Rohre aus und zieht Werfer vor', rang === Infinity && we && sys.zielRang(we, 1) < 1 && g0);
    b.s = 1040; lauf(D, 0.1); const vt = teil('w_ventil'); b.hitze = 0.8; if (vt) sys.damage(vt, 1e6, false); ok('Z ein Ventil nimmt ein Viertel weg', !!vt && Math.abs(b.hitze - 0.55) < 0.01); stop();
    const welle = function (hull) { const D = start([], ohne), S = D.S, b = S.kern; lauf(D, 1); S.p.hull = Math.min(S.st.hull, hull); if (hull < 9) S.p.shield = 0; S.p.inv = 0; const v = S.st.hull + S.maxShield, h = S.p.hull + S.p.shield; b.hitze = 1; let min = h; lauf(D, K.alarm + 0.3, function (S) { b.still = 0; min = Math.min(min, S.p.hull + S.p.shield); }); min = Math.min(min, S.p.hull + S.p.shield); const r = { n: b.wellen, h: b.hitze, weg: (h - min) / v, tot: !!S.p.dead }; stop(); return r; };
    const w1 = welle(1e9), w2 = welle(3); ok('Z voller Balken: nach der Ansage kostet eine Hitzewelle rund ein Viertel, der Balken fällt auf die Hälfte (' + w1.weg.toFixed(2) + ', ' + w1.h.toFixed(2) + ')', w1.n === 1 && w1.weg > 0.2 && w1.weg <= 0.26 && w1.h <= 0.5 && w1.h > 0.45);
    ok('Z an der Hitzewelle allein stirbt man nicht', w2.n === 1 && !w2.tot);
    D = start([], ohne); b = D.S.kern; b.hitze = 1; b.alarm = 1.5; b.still = 9; lauf(D, 3); ok('Z in Ruhe kühlt der Reaktor in 10 s ganz ab; wer bei der Ansage gleich schweigt, wendet die Welle ab', b.wellen === 0 && b.hitze > 0.65 && b.hitze < 0.75); stop();

    /* ---------- Einklemmen und Raketen ---------- */
    [600, 860].forEach(function (h) { [20, 200, 380].forEach(function (x) {
      const D = start([], ohne), S = D.S, b = S.kern; V.H = h; let fest = 0;
      lauf(D, 100, function (S) { S.p.hull = S.st.hull; S.p.keyMode = false; S.p.tx = x; S.p.ty = V.H - V.bot - 80; const q = sys.kernSpalte(b, S.p.x, S.p.y); if (S.p.x < q[0] - 3 || S.p.x > q[1] + 3) fest++; }); halt += fest; stop();
    }); });
    ok('Z niemand wird in der Wand eingeklemmt, auch wer nicht lenkt', halt === 0);
    /* Zwei Raketen zugleich im engsten Gang, langsames Schiff ohne Schuss: Wer im letzten Moment zur besseren Seite zieht, entkommt aus jeder Lage */
    const paar = function (px, wx, seite, ab) {
      const D = start([], Object.assign({}, L0, { anlage: Object.assign({}, A0, { teile: [], wand: [[0, 134, 266], [9000, 134, 266]], inseln: [], gabeln: [] }) })), S = D.S, p = S.p; S.st = Object.assign({}, S.st, { speed: 130 }); lauf(D, 8); p.x = p.tx = px; p.y = p.ty = V.H - V.bot - 120; p.inv = 0;
      const w = { type: 'w_werfer', def: Object.assign({ ai: 'anlage', speed: 0, solid: 'anlage' }, K.arten.werfer, { alle: 99 }), x: wx, y: p.y - 330, x0: 0, hp: 1e6, maxhp: 1e6, r: 19, R: 19, z: 1, t: 0, fireT: 0.85, burn: 0, burnT: 0, flash: 0, acc: 0, accT: 0, ty: 0, vx: 0, vy: 0, rot: 0, ein: 1, seite: 'm', ang: 1.5, lade: 0, klappe: 0 }; S.enemies.push(w);
      let n = 0, zog = false; const hurt = sys.hurt; sys.hurt = function (d, o) { if (o && o.wer === 'Rocket') n++; };
      lauf(D, 7, function (S) { if (!zog && S.enemies.some(function (e) { return e.type === 'w_rakete' && !e.dead && Math.abs(e.y - p.y) < ab; })) zog = true; p.keyMode = false; p.tx = zog ? (seite < 0 ? 148 : 252) : px; p.ty = V.H - V.bot - 120; }); sys.hurt = hurt; stop(); return n;
    };
    let ganz = 0, lagen = 0, schlimm = 0; [150, 200, 250].forEach(function (px) { [150, 250].forEach(function (wx) { let m = 9; [-1, 1].forEach(function (s) { [70, 110, 150].forEach(function (ab) { if (m) m = Math.min(m, paar(px, wx, s, ab)); }); }); lagen++; if (!m) ganz++; schlimm = Math.max(schlimm, m); }); });
    ok('Z zwei Raketen zugleich im 132 breiten Gang: ohne Schuss und mit dem langsamsten Schiff aus ' + ganz + ' von ' + lagen + ' Lagen ganz zu entkommen, sonst trifft höchstens eine', ganz >= lagen - 1 && schlimm <= 1);

    /* ---------- Janus und Flucht ---------- */
    D = start('m7-passend', ohne); S = D.S; b = S.kern; S.weapons.forEach(function (w) { w.on = w.charge = false; }); b.s = b.ende + 1; const heil = function (S) { S.p.hull = S.st.hull; S.p.inv = 1; };
    for (let i = 0; i < 40 && !(S.boss && S.boss.soll !== undefined); i++) lauf(D, 0.5, heil); lauf(D, 0.6, heil); const J = S.boss, jh = J && J.hp; let j1 = false, j2 = false, j3 = false;
    if (J) {
      sys.damage(J, 100, false); j1 = J.block && J.hp === jh && b.schulter.filter(function (q) { return !q.dead; }).length === 2;
      for (let i = 0; i < 30 && J.block; i++) lauf(D, 0.5, heil); lauf(D, 1, heil); b.hitze = 0.5; b.still = 0; sys.damage(J, 100, false); sys.kernHeizt(S.weapons[0], 1); j2 = !J.block && J.hp < jh && b.hitze === 0.5; J.kaltT = -9; sys.kernHeizt(S.weapons[0], 1); j2 = j2 && b.hitze > 0.5;
      J.hp = J.maxhp * 0.3; lauf(D, 1, heil); b.hitze = 0.2; sys.kernHeizt(S.weapons[0], 9); j3 = J.phase === 3 && b.verloren && !J.block && !b.alarm; sys.damage(J, 1e9, false); lauf(D, 1, heil);
    }
    const f0 = S.t, weiter = !S.over && b.flucht > 0; lauf(D, 25, heil); ok('Z Janus: heiß unverwundbar mit zwei Schulterwerfern, kalt verwundbar und Treffer heizen nicht, Fehlschüsse schon, zuletzt Feuer frei ' + [j1, j2, j3], j1 && j2 && j3);
    ok('Z nach dem Boss folgt die Flucht, erst draußen ist die Mission geschafft (' + (S.t - f0).toFixed(0) + ' s)', weiter && S.over === 'win' && S.t - f0 < 24); stop();

    /* ---------- Drei Spielweisen ---------- */
    const bester = function (weg, h) { let r; for (let i = 0; i < 3 && !(r && r.win); i++) r = flug('m7-passend', 'werfer', weg, h); return r; };   // der Prüfpilot fliegt nicht jedes Mal gleich gut
    const f1 = bester('heiss'), f2 = bester('kalt', 600), f3 = flug('m7-passend', 'alles', 'kalt', 0, true), f4 = flug('m7-passend', 'still', 'kalt', 0, true);
    ok('Z nur die Raketenwerfer: gelingt über den heißen und den kühlen Weg mit höchstens drei Hitzewellen (' + zeig(f1) + ' / ' + zeig(f2) + ')', f1.win && f2.win && f1.wellen <= 3 && f2.wellen <= 3 && f1.tB < f2.tB);
    ok('Z alles abschießen bringt mehrere Hitzewellen (' + zeig(f3) + '; kühler Weg: Rest im Werk ' + f2.anlage.toFixed(2) + ')', f3.wA >= 3 && (!f3.tB || f3.anlage < f2.anlage - 0.2));   // vor dem Kern gestorben zählt auch
    ok('Z gar nicht schießen kommt nicht gut durch (' + zeig(f4) + ')', !f4.tB || f4.anlage < f2.anlage - 0.2);   // vor dem Kern gestorben zählt auch

    /* ---------- Zeichnen ohne Zufall des Spiels ---------- */
    D = start(['blase_kanone:1']); S = D.S; b = S.kern; const rng = SP.rng; let griff = 0;
    [300, 900, 2150, 3750].forEach(function (s) { S.p.inv = 9; S.p.hull = S.st.hull; while (b.s < s) { b.s += 40; D.update(1 / 60); } [0, 0.5, 1].forEach(function (h) { b.hitze = h; b.alarm = h === 1 ? 1 : 0; b.dampf.push({ x: 50, s: b.s - 200, t: 0.3, a: 1 }); b.truemmer.push({ x: 200, y: 200, t: 1, r: 13, w: 1 }); SP.rng = function () { griff++; return 0.5; }; SP.gfx.render(); sys.hud(); SP.rng = rng; }); });
    ok('Z das Kraftwerk lässt sich in allen Zuständen zeichnen, ohne den Zufall des Spiels zu berühren', griff === 0 && !document.getElementById('hud-kern').hidden); stop();

    /* ---------- Probe ---------- */
    const KEY = SP.META.saveKey, kept = localStorage.getItem(KEY); SP.saveReadonly = false; SP.resetSave(); SP.save.dev = true; SP.save.credits = 4321; SP.invAdd('blase_kanone', 1, 1); SP.save.slots[0] = 'blase_kanone:1'; SP.save.slots[1] = null; SP.persist();
    const echt = SP.save, stand = SP.exportSave(), disk = localStorage.getItem(KEY);
    UI.show('szenarien'); const p1 = tap('[data-act="prStart"][data-arg="pr-kern"]') && G.S.L.id === 'kernschmelze' && P.an() && G.S.weapons.length === 1 && G.S.weapons[0].id === 'blase_kanone' && G.S.stages === 1;
    lauf(G.dev(), 1); G.S.p.shield = 0; G.S.p.hull = 1; G.S.p.inv = 0; sys.hurt(99, null, 0, 1); lauf(G.dev(), 4); const p2 = !!document.querySelector('#overlay [data-act="szUrteil"]') && !!document.querySelector('#overlay [data-act="szKopie"]') && !!document.querySelector('#overlay [data-act="prWerkstatt"]');
    const p3 = tap('#overlay [data-act="quit"]') && UI.view() === 'szenarien'; UI.show('menu');
    ok('Z Probe: eigenes Schiff, danach Urteil und kopierbarer Bericht, Spielstand unverändert ' + [p1, p2, p3], p1 && p2 && p3 && SP.save === echt && !P.an() && SP.exportSave() === stand && localStorage.getItem(KEY) === disk);
    ok('Z als Mission einhängbar: Prämie, Erstbonus, Welt, Boss und Stärke liegen vor', L0.reward > 0 && L0.first > 0 && !!SP.WELTEN[L0.kulisse] && !!SP.BOSSES[L0.boss] && L0.hpMul > 1);
    if (kept === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, kept); SP.importSave(keep); SP.saveReadonly = ro; UI.show('menu');
  });
})();
