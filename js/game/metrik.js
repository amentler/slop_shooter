/* Messwerte eines Flugs für den Flugbericht: Schaden je Waffe, Gegner je Art, Geld, Treffer je Angriff, Hitze, Energie, Bewegung, Bildrate.
   Hängt an S.ber (js/game/bericht.js) und tut ohne S.ber nichts. Liest nur mit: kein Zufall, nichts am Zustand, was die Simulation liest.
   Gezählt wird je Abschnitt des Flugs (Wellen, danach Wächter oder Boss); Summen und Texte: js/model/flugblatt.js.
   Meldestellen im Spiel: mSchaden, mTot, mTreffer, mSchuss, mStrahl (combat.js, fronts.js), mSchild (schild.js), mResist (resistenz.js), mStreif (einschlag.js),
     mWeg (combat.js: Münze oder Fundstück unten hinaus), mRaus (core.js: vor dem Aussortieren der Gegner).
   sys.mVon = Urheber eines Schadens ohne sys.woher (Waffe oder Name), z. B. bei späten Explosionen.
   Abschnitt im Bericht (Nullen und leere Listen fehlen; Zeiten in s):
     n Name · art wellen|waechter|boss · t Dauer · tr Treffer · hu, sc Hülle und Schild verloren · mx [größter Treffer, Verursacher] · gr Treffer an der
     Obergrenze · wer {"Name|Angriff": [Treffer, Schild, Hülle, größter]} · nah Geschosse knapp vorbei · str Streifschüsse ohne Schaden · so in der Schonzeit abgefangen
     ti [tiefste Hülle %, wann, tiefster Schild %, wann, tiefste Gesundheit %, wann] · u [s unter 50 %, s unter 25 %] · he geheilt · la Schild aufgeladen
     dm Schaden am Leben der Gegner · ds an Schilden · ue über den Tod hinaus · ab am geschlossenen Schild abgeprallt (Anzahl)
     wa {Waffenschlüssel oder Name: [Schaden, Schüsse, davon Treffer, Schaden an Schilden]}, bei Strahlen Sekunden an und davon auf einem Ziel · zi s mit Gegnern im Bild
     hz [Mittel, Spitze, s überhitzt, wie oft] · en [Mittel %, tiefster %, s leer, s unter 30 %] · sk Fähigkeit eingesetzt · we Weg in Spieleinheiten (Feldbreite 400) · ra [s schneller als das Tempo des Schiffs, Spitze je s über 0,1 s gemittelt]
     be s in Bewegung · fe s Dauerfeuer (Anteil der eingeschalteten Waffen) · ort s je Neuntel des Felds, zeilenweise von oben links
     ge, di {Name: [zerstört, entkommen, vergangen, gerammt oder mit dem Boss aufgelöst, am Ende übrig, Geld der Entkommenen]} für Gegner und für Hindernisse, Minen, Randgeschütze
     gl Geld eingesammelt · mv [verpasste Münzen, Wert] · uv {verpasstes Fundstück: Anzahl} · ph [s je Phase des Bosses]
     rs Schaden, den die Resistenz des Bosses abgehalten hat (js/game/resistenz.js)
   Am Flug, nur mit Resistenz: res [Stoff, sein Anteil am möglichen Dauerschaden in %, Abzug in %]. Ältere Berichte haben weder rs noch res.
     wi [betäubt: wie oft, s; Waffe ausgefallen: wie oft, s] durch Treffer (impact.js), in älteren Berichten nicht enthalten
     zl {Name: [Schaden]}: eigene Trefferziele eines Bosses (def.ziel, Sanduhr des Kronos), nicht in dm · hl Leben, das der Boss zurückgewonnen hat
     wk {"Name|stun, slow, jam, short oder hook": [wie oft, s]}: Angriffe mit eigener Wirkung (wirkung.js), zählen nicht in wi
   Am Flug, nur mit Gummiband: band [mittlerer, höchster Faktor auf das Leben normaler Gegner] (js/game/gummiband.js)
   Am Flug, nur im Schleichflug: ko {Koloss: [erschienen, geweckt, getötet]}. Hier nur abgelesen an e.def.koloss, e.def.name, e.wach und e.gast
     (zieht nur im Schlussbild mit und zählt nicht); js/game/schleichflug.js braucht dafür nichts zu melden. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, V = SP.gfx.view, W = V.W, TAKT = 5, NAH = 16;
  let finger = '';   // womit zuletzt gesteuert wurde
  window.addEventListener('pointerdown', function (e) { finger = e.pointerType; }, true);
  sys.mVon = null;

  const teil = function (n, art, S) {
    return { n: n, art: art, t: 0, tr: 0, hu: 0, sc: 0, mx: [0, ''], gr: 0, wer: {}, nah: 0, str: 0, so: 0, ti: [100, 0, 100, 0, 100, 0], u: [0, 0], he: 0, la: 0, dm: 0, zl: {}, hl: 0, ds: 0, ue: 0, ab: 0, wa: {}, zi: 0,
      hz: [0, 0, 0, 0], en: [0, 100, 0, 0], sk: 0, we: 0, ra: [0, 0], be: 0, fe: 0, ort: [0, 0, 0, 0, 0, 0, 0, 0, 0], ge: {}, di: {}, gl: 0, mv: [0, 0], uv: {}, ph: [], wi: [0, 0, 0, 0], wk: {}, g0: S.credits };
  };
  const zeile = function (o, k, n) { return o[k] || (o[k] = new Array(n).fill(0)); };
  const messe = function () { const b = G.S && G.S.ber; return b && b.m; };

  const start = sys.berichtStart;
  sys.berichtStart = function () {
    start();
    const S = G.S, b = S.ber; if (!b) return;
    const p = S.p, a = teil('Waves', 'wellen', S);
    b.bau = SP.flugblatt.bau(S.shipId, S.st, S.weapons); b.welt = SP.flugblatt.welt(S.idx, S.stage, S.L, S.hilfe);
    b.m = { a: a, teile: [a], naechst: 0, verlauf: [[], [], [], [], [], []], x: p.x, y: p.y, hp: p.hull, sh: p.shield, weg: 0, wegS: 0, ko: {}, zugL: 0, zugT: 0, taste: 0, heiss: false, bilder: new Array(102).fill(0), dps: S.weapons.reduce(function (n, w) { return n + w.dps; }, 0) };
  };
  const schritt = sys.berichtSchritt;
  sys.berichtSchritt = function (dt) {
    const S = G.S, p = S.p, M = S.ber.m, boss = S.boss || S.guard; schritt(dt);
    if (S.over || !M) return;
    let a = M.a;
    if (boss && a.art === 'wellen') { a.gl = S.credits - a.g0; a = M.a = teil(boss.def.name, S.boss ? 'boss' : 'waechter', S); M.teile.push(a); }
    a.t += dt;
    const h = 100 * p.hull / S.st.hull, s = 100 * p.shield / (S.maxShield || 1), g = 100 * (p.hull + p.shield) / (S.st.hull + S.maxShield), e = 100 * p.energy / S.st.energyCap;
    if (h < a.ti[0]) { a.ti[0] = h; a.ti[1] = S.t; } if (s < a.ti[2]) { a.ti[2] = s; a.ti[3] = S.t; } if (g < a.ti[4]) { a.ti[4] = g; a.ti[5] = S.t; }
    if (g < 50) { a.u[0] += dt; if (g < 25) a.u[1] += dt; }
    /* Was seit dem letzten Schritt dazukam, zusammen mit dem, was Treffer dazwischen genommen haben */
    const dh = p.hull - M.hp + M.weg, ds = p.shield - M.sh + M.wegS; if (dh > 1e-6) a.he += dh; if (ds > 1e-6) a.la += ds;
    M.hp = p.hull; M.sh = p.shield; M.weg = M.wegS = 0;
    a.hz[0] += p.heat * dt; a.hz[1] = Math.max(a.hz[1], p.heat); if (p.overheat) { a.hz[2] += dt; if (!M.heiss) a.hz[3]++; } M.heiss = p.overheat;
    a.en[0] += e * dt; a.en[1] = Math.min(a.en[1], e); if (p.aus > 0) a.en[2] += dt; if (e < 30) a.en[3] += dt;
    const dx = p.x - M.x, dy = p.y - M.y, l = Math.sqrt(dx * dx + dy * dy); M.x = p.x; M.y = p.y; a.we += l; if (l > S.st.speed * 0.15 * dt) a.be += dt; if (l > S.st.speed * dt * 1.001) a.ra[0] += dt;
    M.zugL += l; M.zugT += dt; if (M.zugT > 0.0999) { a.ra[1] = Math.max(a.ra[1], M.zugL / M.zugT); M.zugL = M.zugT = 0; }
    a.ort[Math.min(2, Math.max(0, Math.floor(3 * p.y / V.H))) * 3 + Math.min(2, Math.max(0, Math.floor(3 * p.x / W)))] += dt;
    if (p.keyMode) M.taste += dt;
    let an = 0, ziel = false; for (const w of S.weapons) if (w.on) an++; if (!p.overheat && !(p.aus > 0)) a.fe += dt * an / (S.weapons.length || 1);
    for (const x of S.enemies) if (!x.dead && x.y > 0 && x.y < V.H) { ziel = true; break; } if (ziel) a.zi += dt;
    const R = (S.ship.treff || 5) + NAH; for (const q of S.eb) if (!q.mN) { const r = R + q.r, x = q.x - p.x, y = q.y - p.y; if (x < r && x > -r && y < r && y > -r && x * x + y * y < r * r) { q.mN = 1; a.nah++; } }
    if (S.schl) for (const x of S.enemies) if (x.def.koloss && !x.gast) koloss(M, x);
    if (S.boss) { const i = Math.max(0, Math.floor(S.boss.phase || 1) - 1); while (a.ph.length <= i) a.ph.push(0); a.ph[i] += dt; }
    if (S.t >= M.naechst) { M.naechst += TAKT; [h, s, p.heat, e, S.enemies.length, S.eb.length].forEach(function (x, i) { M.verlauf[i].push(Math.round(x)); }); }
  };
  /* ---------- Schaden am eigenen Schiff ---------- */
  const angriff = function (q) { return !q ? 'Environment' : q.def ? 'Ramming' : q.style === 'arc' ? 'Arc' : q.style || q.len !== undefined ? 'Beam' : q.vx !== undefined ? 'Shot' : q.arc !== undefined || q.R !== undefined ? 'Wave' : 'Environment'; };
  const treffer = sys.berichtTreffer;
  sys.berichtTreffer = function (src, schild, huelle) {
    treffer(src, schild, huelle);
    const S = G.S, M = messe(); if (!M) return;
    const a = M.a, q = S.ber.durch, d = schild + huelle, w = zeile(a.wer, q + '|' + angriff(src), 4);
    w[0]++; w[1] += schild; w[2] += huelle; w[3] = Math.max(w[3], d); a.tr++; a.sc += schild; a.hu += huelle; M.weg += huelle; M.wegS += schild; S.ber.art = angriff(src);
    if (d > a.mx[0]) a.mx = [d, q]; if (d >= 0.98 * SP.trefferGrenze(S.stufe, src) * (S.st.hull + S.maxShield)) a.gr++;
    if (src && src.mN) { a.nah--; src.mN = 2; }
    if (S.p.hull - huelle <= 0) { a.ti[0] = a.ti[4] = 0; a.ti[1] = a.ti[5] = S.t; }
  };
  sys.mStreif = function (b, kern) { const M = messe(); if (!M) return; M.a[kern ? 'so' : 'str']++; if (b.mN === 1) { M.a.nah--; b.mN = 2; } };

  /* Wirkung eines Treffers (impact.js): Sekunden betäubt, Sekunden Waffenausfall */
  sys.mWirkung = function (stun, aus) { const M = messe(); if (!M) return; const w = M.a.wi; if (stun) { w[0]++; w[1] += stun; } if (aus) { w[2]++; w[3] += aus; } };

  /* Angriff mit eigener Wirkung (wirkung.js) */
  sys.mWirk = function (art, sek) { const M = messe(); if (!M) return; const z = zeile(M.a.wk, (G.S.ber.durch || 'Environment') + '|' + art, 2); z[0]++; z[1] += sek; };

  /* ---------- Schaden an Gegnern ---------- */
  const wer = function (e) {
    const w = sys.woher || sys.mVon; if (w) return w;
    const b = sys.wo; if (b) return b.nocrit ? b.color === '#9dffea' ? 'Reflection' : 'Ability' : 'Wingmen';
    return e.burnT > 0 && e.mB ? e.mB : 'Other';
  };
  const spalte = function (a, w) { return zeile(a.wa, typeof w === 'string' ? w : w.key, 4); };
  sys.mSchaden = function (e, d) {   // d geht gleich vom Leben ab
    const M = messe(); if (!M) return;
    const a = M.a, w = wer(e), echt = Math.min(d, Math.max(0, e.hp)); if (e.def.ziel) zeile(a.zl, e.def.name, 1)[0] += echt; else a.dm += echt; a.ue += d - echt; spalte(a, w)[0] += echt; if (w.burn) e.mB = w;
  };
  sys.mSchild = function (e, d) { const M = messe(); if (M) { M.a.ds += d; spalte(M.a, wer(e))[3] += d; } };
  sys.mHeil = function (d) { const M = messe(); if (M) M.a.hl += d; };   // Leben, das der Boss zurückgewinnt (Kronos)
  sys.mAbprall = function () { const M = messe(); if (M) M.a.ab++; };
  sys.mResist = function (d) { const M = messe(); if (M) M.a.rs = (M.a.rs || 0) + d; };
  sys.mSchuss = function (w, n, treffer) { const M = messe(); if (M) { const z = spalte(M.a, w); z[1] += n; z[2] += treffer || 0; } };
  sys.mTreffer = function (b) { if (b.mT || !b.w || b.splitter) return; b.mT = 1; const M = messe(); if (M) spalte(M.a, b.w)[2]++; };
  sys.mStrahl = function (w, dt, traf) { const M = messe(); if (M) { const z = spalte(M.a, w); z[1] += dt; if (traf) z[2] += dt; } };
  const fk = sys.useSkill;
  sys.useSkill = function () {   // zählt an der Abklingzeit: Nicht jede Fähigkeit meldet sich selbst (skills.js)
    const M = messe(), b = M && G.S.ber, n = M && b.skill, cd = M && G.S.p.cd; sys.mVon = 'Ability';
    const r = fk.apply(this, arguments); sys.mVon = null;
    if (M && G.S.p.cd > cd) { M.a.sk++; b.skill = n + 1; }
    return r;
  };

  /* ---------- Gegner und Geld ---------- */
  const ding = function (e) { return e.def.koloss ? false : e.def.solid || e.def.rand || e.type === 'mine' || e.type === 'knoten'; };
  const art = function (a, e) { return zeile(ding(e) ? a.di : a.ge, (e.elite && !e.guard ? 'Elite ' : '') + e.def.name, 6); };
  /* Mittlerer Wert eines Abschusses (Regeln: kill in combat.js) */
  const wert = function (e) {
    const S = G.S, C = SP.COINS, q = C.round; if (e.def.koloss) return 0; if (e.boss) return e.def.credits;
    const base = (e.brood ? Math.min(C.brood, e.def.credits) : e.def.credits) * (e.elite ? SP.ARMS.elite.credits : 1), c = Math.max(q, Math.round(base * S.L.creditMul / q) * q);
    return !e.elite && !e.brood && base < C.thinMax ? (c * (C.thin - 1) + q) / C.thin : c;
  };
  /* Kolosse: jeder zählt einmal als erschienen und höchstens einmal als geweckt */
  function koloss(M, e) { const z = zeile(M.ko, e.def.name, 3); if (!e.mKo) { e.mKo = 1; z[0]++; } if (e.wach && e.mKo < 2) { e.mKo = 2; z[1]++; } return z; }
  sys.mTot = function (e) { const M = messe(); if (!M || e.gast) return; art(M.a, e)[e.hp > 0 ? 3 : 0]++; if (e.def.koloss) koloss(M, e)[2]++; };
  sys.mRaus = function () {
    const S = G.S, M = messe(); if (!M) return;
    for (const e of S.enemies) if (e.dead && e.gone && !e.gast) { const raus = e.y > V.H - 10 || e.y < -30 || e.x < -50 || e.x > W + 50, z = art(M.a, e); z[raus ? 1 : 2]++; if (raus) z[5] += wert(e); }
  };
  sys.mWeg = function (o) { const M = messe(); if (!M) return; if (o.type) { const n = o.type === 'weapon' ? 'Weapon ' + SP.MODULES[o.w.id].name.replace(/\u00AD/g, '') + ' ' + o.w.lvl : SP.PICKUPS[o.type].name; M.a.uv[n] = (M.a.uv[n] || 0) + 1; } else { M.a.mv[0]++; M.a.mv[1] += o.v; } };

  /* ---------- Bildrate ---------- */
  const bild = sys.berichtBild;
  sys.berichtBild = function (abstand) { bild(abstand); const M = messe(); if (M && abstand <= 1000) M.bilder[Math.min(101, Math.round(abstand))]++; };
  function bildrate(h) {
    const n = h.reduce(function (a, b) { return a + b; }, 0); if (!n) return null;
    let i = 0, k = 0; while (i < 102 && (k += h[i]) < n / 2) i++;
    let rest = Math.max(1, Math.round(n * 0.05)), z = 0, ms = 0; for (let j = 101; j >= 0 && rest > 0; j--) { const x = Math.min(rest, h[j]); ms += x * j; z += x; rest -= x; }
    let r = 0; for (let j = 34; j < 102; j++) r += h[j];
    return [Math.round(1000 / Math.max(1, i)), Math.round(1000 * z / Math.max(1, ms)), r, n];   // Median, Mittel der langsamsten 5 %, Bilder über 33 ms, Bilder
  }

  /* ---------- Ende ---------- */
  const r1 = function (x) { return Math.round(x * 10) / 10; }, leer = function (x) { return !x || (Array.isArray(x) ? x.every(leer) : typeof x === 'object' && !Object.keys(x).length); };
  function knapp(a) {
    const o = {}; a.hz[0] /= a.t || 1; a.en[0] /= a.t || 1;
    const rund = function (x) { return typeof x === 'number' ? (x >= 100 ? Math.round(x) : r1(x)) : Array.isArray(x) ? x.map(rund) : x && typeof x === 'object' ? Object.keys(x).reduce(function (q, k) { q[k] = rund(x[k]); return q; }, {}) : x; };
    Object.keys(a).forEach(function (k) { if (k !== 'g0' && (k === 't' || k === 'ti' || k === 'en' || !leer(a[k]))) o[k] = rund(a[k]); });
    return o;
  }
  /* Messteil des Berichts; lohn = Ergebnis der Abrechnung (reward, first, salvage) */
  sys.mEnde = function (ber, lohn) {
    const S = G.S, M = ber.m, a = M.a; a.gl = S.credits - a.g0;
    S.enemies.forEach(function (e) { if (!e.dead && !e.gast) art(a, e)[4]++; });
    const sieg = S.over === 'win', L = S.schl ? { reward: sieg ? S.L.reward : 0, first: sieg ? S.L.first : 0 } : lohn || {}, dt = S.t || 1, f = [];
    Object.keys(S.found).forEach(function (k) { const x = S.found[k]; f.push([x.name, x.n, x.type === 'weapon' ? 1 : 0]); });
    Object.keys(S.up).forEach(function (k) { const d = SP.PICKUPS[k]; if (S.up[k] && d && !S.found[d.name] && !S.found[d.name.replace(/ [+−]$/, '')]) f.push([d.name, S.up[k], 0]); });
    const v = { v: 2, teile: M.teile.map(knapp), dps: Math.round(M.dps), geld: { gesammelt: S.credits, praemie: L.reward || 0, erst: L.first || 0, bergung: L.salvage || 0 }, funde: f, offen: S.queue.length - S.qi,
      wing: S.wings.length, tasten: M.taste > dt / 2 ? 'Keys' : { touch: 'Touch', mouse: 'Mouse', pen: 'Pen' }[finger] || 'none', verlauf: { alle: TAKT, w: M.verlauf } };
    if (S.schl) v.ko = M.ko;
    if (S.band && S.band.n) v.band = [Math.round(100 * S.band.summe / S.band.n) / 100, Math.round(100 * S.band.hoechst) / 100];
    const res = sys.resStand(); if (res && res.stoff) v.res = [res.stoff, Math.round(100 * res.anteil), Math.round(100 * SP.RESISTENZ.minus)]; if (S.boss || S.over) { const F = SP.resistenz.fest(S.L); if (F) v.res = ['fest', SP.resistenz.festZeichen(F).map(function (q) { return q[0]; }).join(', ')]; }
    const b = bildrate(M.bilder); if (b) v.bild = b; if (SP.gfx.quality) v.grafik = SP.gfx.quality.stufe().name;
    return v;
  };
})();
