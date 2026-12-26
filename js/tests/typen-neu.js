/* Selbsttest der Gegner mit Charakter (js/data/typen-neu.js, js/game/typen-neu.js): Jeder tut, was man ihm ansieht, bei jeder Waffe gleich, und lässt dem Schiff
   einen Ausweg. t = { ok }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function typenNeu(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, V = SP.gfx.view, keep = SP.exportSave(), ro = SP.saveReadonly, rng = SP.rng, hv = V.H, TAU = Math.PI * 2;
    let seed = 7; SP.rng = function () { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const start = function () {
      G.start(SP.missionIdx('guertel')); const D = G.dev(), S = D.S; V.H = 760; S.queue.length = 0; S.qi = 0; S.terQ = []; S.ter = []; S.L = Object.assign({}, S.L, { terrain: [], druck: null, boss: null }); S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9;
      S.bossSpawned = true; S.p.x = S.p.tx = 200; S.p.y = S.p.ty = 680; return D;
    };
    const lauf = function (D, s, je) { for (let i = 0; i < s * 60 && !D.S.ended; i++) { D.S.p.inv = 1; if (je && je(D.S, i / 60)) return true; D.update(1 / 60); } return false; };
    const stell = function (D, typ, x, y) { const e = sys.spawnEnemy(typ, x, y); e.hp = e.maxhp = 1000; return e; };
    try {
      SP.saveReadonly = true; SP.resetSave();

      /* ---------- Puffer ---------- */
      const blase = function (n, anteil) {   // Anteil des Lebens in n Treffern innerhalb einer halben Sekunde
        const D = start(), e = stell(D, 'puffer', 200, 200), r0 = e.r; let k = 0;
        lauf(D, 0.5, function (S, z) { while (k < n && z >= 0.45 * k / n) { sys.damage(e, e.maxhp * anteil / n, false); k++; } }); lauf(D, 0.25); const r = e.r / r0; lauf(D, 3); return [r, e.r / r0, e, D];
      };
      const viele = blase(27, 0.4), wenige = blase(2, 0.4), leicht = blase(5, 0.1);
      ok('T Puffer: gleicher Schaden bläst gleich weit auf, ob in 27 oder 2 Treffern; ohne Treffer schrumpft er wieder ' + [viele[0], wenige[0], leicht[0], viele[1]].map(function (x) { return x.toFixed(2); }), Math.abs(viele[0] - wenige[0]) < 0.08 && viele[0] > 1.4 && leicht[0] < viele[0] - 0.2 && Math.abs(viele[1] - 1) < 0.03);
      const ring = function (anteil) { const b = blase(3, anteil), e = b[2], D = b[3], S = D.S; if (anteil) { e.luft.soll = e.luft.k = anteil; } S.eb.length = 0; e.y = 200; sys.kill(e); const l = S.eb.map(function (q) { return [Math.atan2(q.vy, q.vx), Math.sqrt(q.vx * q.vx + q.vy * q.vy), q.r]; }).sort(function (a, c) { return a[0] - c[0]; });
        let eng = 9; l.forEach(function (q, i) { const n = l[(i + 1) % l.length]; eng = Math.min(eng, (n[0] - q[0] + TAU) % TAU || TAU); }); return { n: l.length, eng: eng, v: l[0][1], r: l[0][2] }; };
      const r0 = ring(0), r1 = ring(1), Q = SP.ENEMIES.puffer.stacheln, weit = 120, luecke = weit * 2 * Math.sin(r1.eng / 2) - 2 * r1.r - 2 * (SP.game.S.ship.treff || 5);
      ok('T Puffer: klein ' + r0.n + ', prall ' + r1.n + ' Stacheln; ' + weit + ' Einheiten weiter bleiben ' + luecke.toFixed(0) + ' frei, Tempo ' + r1.v.toFixed(0), r0.n === Q.von && r1.n === Q.bis && luecke > 30 && r1.v < 160);
      let D = start(), S = D.S; const p = stell(D, 'puffer', 200, 200), mine = sys.spawnEnemy('mine', 200 + Math.cos(Math.PI / 4) * 90, 200 + Math.sin(Math.PI / 4) * 90), nah = stell(D, 'jaeger', 200 - Math.cos(Math.PI / 4) * 80, 200 - Math.sin(Math.PI / 4) * 80); mine.def = Object.assign({}, mine.def, { speed: 0 }); nah.def = Object.assign({}, nah.def, { ai: 'ruht' });
      sys.kill(p); const n0 = S.eb.length; lauf(D, 1.2); ok('T Puffer: seine Stacheln verletzen andere Gegner und zünden Minen ' + [n0, nah.maxhp - nah.hp, mine.dead], n0 === Q.von && nah.hp < nah.maxhp && mine.dead && S.eb.length > n0 - 2);

      /* ---------- Dangler ---------- */
      let e, tief = 0, kurz = 9, netze = 0, weg = true, schief = true, flott = 0;   // zwölf Läufe: Die Ansage darf an keiner Stelle des Pendels kürzer ausfallen
      for (let i = 0; i < 12; i++) {
        D = start(); S = D.S; e = stell(D, 'dangler', 70 + 23 * i, -20); let an = 0; const seen = [];
        weg = lauf(D, 20, function (S) {
          if (e.dead) return true; const spuckt = e.seil && e.seil.spuck === 1;
          if (e.seil) { tief = Math.max(tief, e.y); if (spuckt) { netze++; kurz = Math.min(kurz, an); an = 0; } else an = e.seil.an > 0 ? an + 1 / 60 : 0; }
          S.eb.forEach(function (b) { if (b.hit && b.hit.wk === 'danglerNetz' && seen.indexOf(b) < 0) { seen.push(b); const w = Math.abs(Math.atan2(b.vy, b.vx) - Math.PI / 2); flott = Math.max(flott, Math.sqrt(b.vx * b.vx + b.vy * b.vy)); if (w < 0.2 || w > 0.7) schief = false; } });
        }) && e.gone && weg;
      }
      ok('T Dangler: hängt bis ' + tief.toFixed(0) + ' tief, zieht mindestens ' + kurz.toFixed(2) + ' s vorher die Beine an, spuckt Netze schräg nach unten (' + netze + ' in zwölf Läufen, Tempo ' + flott.toFixed(0) + ') und klettert wieder hoch', netze >= 12 && kurz > 0.3 && flott < 220 && schief && tief > 140 && tief < 380 && weg);
      D = start(); S = D.S; e = stell(D, 'dangler', 150, 100); lauf(D, 1.5); const f = e.faden, mx = (e.seil.ax + e.x) / 2, my = (e.seil.ay + e.y) / 2, trifft = sys.near(f, mx, my, 2) && !sys.near(e, mx, my, 2) && !!sys.ray(f, mx, 700, 0, -1, 1) && sys.zielRang(f, 1) === Infinity;
      const a = sys.spawnEnemy('drone', e.x, e.y + 90), b2 = stell(D, 'dangler', e.x, 100); a.def = Object.assign({}, a.def, { speed: 0 }); b2.def = Object.assign({}, b2.def, { seil: Object.assign({}, b2.def.seil, { schwung: 0 }) }); lauf(D, 0.1); b2.x = b2.seil.ax = e.x; b2.seil.l = b2.seil.soll = b2.seil.ende = e.seil.l + 170; const k0 = S.kills;
      sys.damage(f, 0.1, false); const los = !!e.sturz && f.dead && !e.dead; let heil = true; const voll = S.p.hull + S.p.shield; S.p.x = S.p.tx = e.x; S.p.y = S.p.ty = 560;
      for (let i = 0; i < 240 && !(e.dead && b2.dead); i++) { S.p.inv = S.p.touchT = 0; S.eb.length = 0; S.p.x = S.p.tx = e.x; D.update(1 / 60); if (S.p.hull + S.p.shield < voll - 0.01) heil = false; }
      ok('T Dangler: Der Faden ist ein eigenes Ziel, ohne ihn fällt sie harmlos durchs Bild, reißt Gegner und eine zweite Spinne mit und zählt als Abschuss ' + [trifft, los, heil, a.dead, !!b2.sturz, S.kills - k0], trifft && los && heil && a.dead && !!b2.sturz && S.kills - k0 === 3);

      /* ---------- Switchback ---------- */
      const zugAus = function (nr) {   // nr = Glied, das nach drei Sekunden fällt (0 = Bug), -1 = keines
        const D = start(), S = D.S, e = stell(D, 'switchback', 200, 0), q = { von: 400, bis: 0, eng: 9, weit: 0, sprung: 0, weg: 0 }; lauf(D, 0.1); let l = []; for (let o = e; o; o = o.glied.nach) { l.push(o); o.hp = o.maxhp = 1000; } q.n = l.length;
        lauf(D, 3); if (nr >= 0) { sys.kill(l[nr]); l.splice(nr, 1); } const alt = l.map(function (o) { return [o.x, o.y]; }), seen = []; q.schuss = 0; q.schief = 0;
        lauf(D, 4, function (S) {
          l.forEach(function (o, i) { q.sprung = Math.max(q.sprung, Math.hypot(o.x - alt[i][0], o.y - alt[i][1]) * 60); alt[i] = [o.x, o.y]; q.von = Math.min(q.von, o.x); q.bis = Math.max(q.bis, o.x); const v = o.glied.vor; if (v && !v.dead) { const d = Math.hypot(v.x - o.x, v.y - o.y) / o.z / o.def.zug.abstand; q.eng = Math.min(q.eng, d); q.weit = Math.max(q.weit, d); } });
          S.eb.forEach(function (b) { if (seen.indexOf(b) < 0) { seen.push(b); q.schuss++; q.schief = Math.max(q.schief, Math.abs(Math.atan2(b.vy, b.vx) - Math.PI / 2)); } });
        });
        q.koepfe = l.filter(function (o) { return !o.dead && !o.glied.vor; }); q.weg = q.koepfe.length > 1 ? Math.hypot(q.koepfe[0].x - q.koepfe[1].x, q.koepfe[0].y - q.koepfe[1].y) : 0; q.l = l; q.D = D; return q;
      };
      const z0 = zugAus(-1), zm = zugAus(2), zh = zugAus(4), zb = zugAus(0), kz = function (q) { return q.koepfe.length + ' führen, ' + q.schuss + ' Schüsse'; };
      ok('T Switchback: ' + z0.n + ' Glieder bleiben gekuppelt (' + z0.eng.toFixed(2) + ' bis ' + z0.weit.toFixed(2) + ' des Abstands) und schlängeln sich über ' + (z0.bis - z0.von).toFixed(0) + ' Breite, höchstens ' + z0.sprung.toFixed(0) + ' schnell', z0.n === 5 && z0.eng > 0.75 && z0.weit < 1.2 && z0.bis - z0.von > 90 && z0.von > 10 && z0.bis < 390 && z0.sprung < 240);
      ok('T Switchback: Nur das vorderste Glied feuert, höchstens schräg nach unten; fehlt die Mitte, fahren und feuern zwei, fehlt Bug oder Heck, nur eines ' + [z0, zm, zb, zh].map(kz).join(' · ') + ', Abstand ' + zm.weg.toFixed(0), z0.koepfe.length === 1 && zm.koepfe.length === 2 && zb.koepfe.length === 1 && zh.koepfe.length === 1 && z0.schuss >= 1 && zm.schuss > z0.schuss && zm.schief < 0.85 && zm.weg > 60 && zm.sprung < 240);
      const zs = z0.l[3], ort = z0.l.map(function (o) { return o.y; }); zs.haltT = 0.5; zs.haltBy = 'eis'; lauf(z0.D, 0.4); const steht = z0.l.reduce(function (m, o, i) { return Math.max(m, Math.abs(o.y - ort[i])); }, 0); lauf(z0.D, 1);
      ok('T Switchback: Ein eingefrorenes Glied hält den ganzen Zug an, danach fährt er weiter ' + steht.toFixed(1), steht < 6 && Math.abs(z0.l[0].y - ort[0]) + Math.abs(z0.l[0].x - z0.l[4].x) > 10);

      /* ---------- Alle ---------- */
      const tempo = ['puffer', 'dangler', 'angler', 'parrot', 'cuckoo', 'switchback'].filter(function (k) { return SP.has(SP.ENEMIES, k); }).map(function (k) { return [k, Math.max.apply(null, [1, 2, 3, 4].map(function (n) { return SP.gegnerBahn(k, n, 60)[0]; })), Math.max(160, SP.ENEMIES[k].speed * 4)]; });
      ok('T keiner springt: ' + tempo.map(function (q) { return q[0] + ' ' + q[1].toFixed(0) + ' von ' + q[2]; }).join(', '), tempo.every(function (q) { return q[1] <= q[2]; }));

      /* ---------- Angler ---------- */
      const angeln = function (holt) {
        const D = start(), S = D.S, e = stell(D, 'angler', 200, 260); S.p.shield = S.maxShield; let biss = 0, offen = 0; lauf(D, 1);
        const hurt = sys.hurt; sys.hurt = function (d, o) { if (o && /Bite/.test(o.wer)) biss++; hurt.apply(null, arguments); };
        try { for (let i = 0; i < 150; i++) { const M = e.maul; S.p.inv = biss ? 1 : 0; if (!biss) { S.p.x = S.p.tx = holt ? e.x + M.lx * e.z : e.x + 90; S.p.y = S.p.ty = Math.max(e.y + M.ly * e.z, 700 - i * 8); } offen = Math.max(offen, M.k); D.update(1 / 60); } } finally { sys.hurt = hurt; }
        return { biss: biss, offen: offen, wk: S.p.wkRuhe > 0, e: e, S: S, D: D };
      };
      const a1 = angeln(false), a0 = angeln(true), vorM = a0.S.coins.length + a0.S.pickups.length; a0.S.smallT = 0; a0.S.coins.length = 0; sys.kill(a0.e); let wert = 0; a0.S.coins.forEach(function (m) { wert += m.v; });
      ok('T Angler: Wer die falsche Münze berührt, wird einmal gebissen und hängt am Haken; wer vorbeifliegt, nicht. Vorher reißt er das Maul auf; seine Beute ist mehr wert als der Köder ' + [a0.biss, a0.wk, a1.biss, a0.offen.toFixed(2), wert], a0.biss === 1 && a0.wk && a1.biss === 0 && a0.offen > 0.8 && wert >= 30 * a0.S.L.creditMul && a0.S.pickups.length > 0);

      /* ---------- Parrot ---------- */
      const fuettern = function (schuesse, strahl) {
        const D = start(), S = D.S, e = stell(D, 'parrot', 200, 150); lauf(D, 6, function () { return e.kropf && e.kropf.art === 'offen'; }); const hp = e.hp; let k = 0, takt = 0;
        lauf(D, 2.6, function () { if (e.kropf.art !== 'offen') return true; if (strahl) sys.damage(e, 5, false, true); else if (k < schuesse && ++takt % 12 === 0) { sys.damage(e, 40, false); k++; } });
        const heil = e.hp === hp, n = e.kropf.n; let zahl = 0, eng = 9; const seen = [], winkel = []; const offenWund = e.hp; sys.damage(e, 10, false); const wund = e.hp < offenWund;
        lauf(D, 2.2, function (S) { S.eb.forEach(function (b) { if (seen.indexOf(b) < 0) { seen.push(b); zahl++; winkel.push(Math.atan2(b.vy, b.vx)); } }); }); winkel.sort(function (a, b) { return a - b; }).forEach(function (w, i) { if (i) eng = Math.min(eng, w - winkel[i - 1]); });
        return { heil: heil, n: n, zahl: zahl, wund: wund, eng: eng, unten: winkel.every(function (w) { return w > 0.4 && w < Math.PI - 0.4; }) };
      };
      const p0 = fuettern(0), p5 = fuettern(5), pS = fuettern(0, true);
      ok('T Parrot: schluckt fünf Schüsse und spuckt fünf zurück, ohne Futter keinen, bei einem Strahl höchstens ' + SP.ENEMIES.parrot.kropf.max + '; beim Kauen verwundbar ' + JSON.stringify([p0.zahl, p5.n, p5.zahl, pS.zahl]), p0.zahl === 0 && p5.heil && p5.n === 5 && p5.zahl === 5 && p5.wund && p5.unten && p5.eng > 0.15 && pS.heil && pS.zahl === SP.ENEMIES.parrot.kropf.max);

      /* ---------- Cuckoo ---------- */
      const uhr = function (drunter) {
        const D = start(), S = D.S, e = stell(D, 'cuckoo', 200, 160), hurt = sys.hurt; let n = 0, zitter = 0, vor = 0, zu = 0, offen = 0, weit = 0, wach = true;
        sys.hurt = function (d, o) { if (o && o.wer === 'Cuckoo') n++; hurt.apply(null, arguments); };
        try {
          lauf(D, 5.5, function (S) {
            const U = e.uhr; S.p.x = S.p.tx = drunter ? e.x : e.x + 40; S.p.y = S.p.ty = e.y + 130; if (!U) return; if (U.bereit > 0) zitter += 1 / 60; if (U.raus > 0 && !vor) vor = zitter; weit = Math.max(weit, U.lang * e.def.feder.weit * e.z);
            const hp = e.hp; sys.damage(e, 1, false); if (e.hp < hp) offen++; else zu++; if ((e.hp < hp) !== (U.lang > 0.05)) wach = false; S.p.inv = 0; S.p.hull = S.st.hull;
          });
        } finally { sys.hurt = hurt; }
        return { n: n, vor: vor, offen: offen / 60, zu: zu / 60, weit: weit, wach: wach };
      };
      const u1 = uhr(true), u0 = uhr(false);
      ok('T Cuckoo: zittert ' + u1.vor.toFixed(2) + ' s, dann schnellt der Kuckuck ' + u1.weit.toFixed(0) + ' weit gerade nach unten, trifft je Stoß einmal, daneben nie; verwundbar nur solange er draußen ist (' + u1.offen.toFixed(1) + ' s) ' + [u1.n, u0.n], u1.n >= 1 && u1.n <= 2 && u0.n === 0 && u1.vor > 0.4 && u1.wach && u1.zu > u1.offen && u1.offen > 1);
    } finally { SP.rng = rng; V.H = hv; G.stop(); SP.importSave(keep); SP.saveReadonly = ro; }
  });
})();
