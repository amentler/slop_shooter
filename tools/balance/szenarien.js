/* Messung der 30 Szenarien (js/data/szenarien.js) mit dem Messpiloten aus bal.js. Läuft als Modus der Messseite, Aufruf: szenarien.ps1.
     ?m=szenarien   misst; &teil=2/6 nur ein Teil (reihum verteilt) · &nur=m11-stark,m9-knapp · &mis=7,10 (ab 1) · &art=stark
                    &nur=pr-nyx2 auch Einsätze und Proben mit geliehener Ausrüstung · &waffen=blase_drohne:4,… ersetzt die Waffen (mit nur)
                    &seeds=1,2,3 Zufallsreihen (Vorgabe, Schnellmodus: je Sechstel rund eine Minute; für Entscheidungen 1 bis 8) · &max=6 höchstens so viele Versuche je Mission · &pilot=4 Güteklasse
                    &voll=1 ohne Drosselung der Feuerrate · &etappen=1 zusätzlich eine Zeile je Etappe · &set=… wie in bal.js (Regler ausprobieren)
     ?m=szpilot    dieselben Flüge, Ausgabe: die Werte des Flugberichts (js/model/flugblatt.js) im Mittel je Szenario als JSON; so entsteht
                    szenarien-pilot.json, der Vergleich für tools\bericht.ps1: szenarien.ps1 -query "?m=szpilot" -ziel tools\balance\szenarien-pilot.json
                    (&text=1: statt der Mittel jeden Durchgang als kopierbaren Bericht)
     ?m=szverlauf   Verbraucher und Vorwarnzeit im Bosskampf (Kopf des Modus)
     ?m=sztempo     Tempo, Wendigkeit und Flugzeit je Schiff
     ?m=wendig      Nutzen gekaufter Wendigkeit bei verschiedenen Grenzen SP.ZIEHEN (&grenzen=2.5,2,1.8)
     ?m=zug         Wischer eines Daumens (ruckfrei beschleunigt) bei verschiedenen Grenzen: Spitze des Schiffs, größter Rückstand auf den Finger, Nachlauf; &grenzen=2.5,2,1.8 (SP.ZIEHEN) &finger=1.25,1 (SP.FINGER)
     ?m=spiegel     Einsatz „Spiegelbild“ mit eigener Ausrüstung: Schiff aus &von=m9-passend (mehrere möglich), davon die ersten 1, 2, 3 … Waffen (&waffen=0,1,3,9; 0 = Startwaffe); mit dem Bericht des Auftraggebers vergleichbar: &von=m11-stark&waffen=9&pilot=6
     ?m=szwerte     nur rechnen: Schaden, Hitze, Leben und Neupreis jeder Ausrüstung
     ?m=endlos      eine Etappe des Endlosmodus mit der Ausrüstung von Szenarien, frei geflogen (nichts wird gebucht): &von=m3-knapp,m3-passend · &nr=3,5 Etappen ·
                    &art=schiff,neu · &c=3 geschaffte Missionen · &seeds · &pilot=6 · &ref=1 mit Schiff: trägt die Veredelung der Referenz (Waffen/Geräte), sonst ohne Veredelung
   Geflogen wird wie in der Kampagne: nach einer Niederlage dieselbe Etappe noch einmal, mit der Verstärkung nach SP.RUN.hilfe. Jeder Flug
   zerstört % und Münzen: Anteil der abgeschossenen Gegner und Eingesammeltes, nur aus gewonnenen Flügen (Münzen ohne Prämie).
   beginnt mit der Ausrüstung des Szenarios (nichts Eingesammeltes bleibt). Der Zufall hängt nur an Szenario, Reihe und Flug: Ein Szenario ergibt
   allein, im Teil und im ganzen Lauf dasselbe. */
(function () {
  'use strict';
  const M = window.BALMODI = window.BALMODI || {};
  const f1 = function (x) { return x === null || isNaN(x) ? '–' : (Math.round(x * 10) / 10).toFixed(1).replace('.', ','); }, f0 = function (x) { return x === null || isNaN(x) ? '–' : String(Math.round(x)); };
  const mittel = function (l) { return l.length ? l.reduce(function (a, b) { return a + b; }, 0) / l.length : null; };
  const wahl = function (T) {
    const ers = T.list('waffen', ''), mit = function (s) { return ers.length ? Object.assign({}, s, { waffen: ers, co: null }) : s; };
    const q = T.q, teil = (q.get('teil') || '').split('/').map(Number), nur = T.list('nur', ''), mis = T.list('mis', '').map(Number), art = T.list('art', '');
    return T.SP.SZENARIEN.concat(nur.length ? T.SP.EINSAETZE.concat(T.SP.PROBEN.filter(function (s) { return !s.eigen; })) : []).map(mit).filter(function (s) { return (!nur.length || nur.indexOf(s.id) >= 0) && (!mis.length || mis.indexOf(s.m + 1) >= 0) && (!art.length || art.indexOf(s.art) >= 0); })
      .filter(function (s, i) { return teil.length < 2 || i % teil[1] === teil[0] - 1; });
  };
  function tabelle(T, z) {
    const b = z[0].map(function (x, i) { return Math.max.apply(null, z.map(function (r) { return String(r[i]).length; })); });
    z.forEach(function (r) { T.log(r.map(function (c, i) { return String(c).padEnd(b[i]); }).join(' | ').replace(/\s+$/, '')); });
  }
  /* Kampfkraft = Wurzel aus Dauerschaden mal (Hülle + Schild). Die Ausrüstungen selbst stammen aus der Geldkurve (ausruestung.js) */
  const oeffnen = function (SP) { SP.devForce = true; if (!SP.pruefstand.betreten()) throw new Error('Prüfstand geht nicht auf'); };
  function werte(SP) {
    const st = SP.shipStats(SP.save.ship), ws = SP.shipLoadout(st), H = SP.heatInfo(ws, st), E = SP.energieBilanz(st, ws);
    return { dps: ws.reduce(function (n, w) { return n + w.dps; }, 0), H: H, E: E, hp: st.hull + st.shield, st: st };
  }

  M.szwerte = function (T) {
    const SP = T.SP, z = [['Szenario', 'Schiff', 'Schaden/s', 'Kampfkraft', 'Hitze : Kühlung', 'Energie', 'Hülle/Schild', 'Neupreis Tsd', 'Feuerraten gestellt']];
    oeffnen(SP);
    wahl(T).forEach(function (s) {
      const c = SP.szenario.laden(s), w = werte(SP), p = SP.szenario.wert(s), k = Math.sqrt(w.dps * w.hp);
      const fehlt = s.waffen.concat(s.co || []).filter(Boolean).length - c.waffen.filter(Boolean).length;
      z.push([s.id, SP.SHIPS[s.schiff].name, f0(w.dps), f0(k), f1(w.H.gen) + ' : ' + f1(w.H.cool), w.E.leerNach === Infinity ? 'reicht' : 'leer ' + f0(w.E.leerNach) + ' s', f0(w.st.hull) + '/' + f0(w.st.shield), f0(p.summe / 1000), c.waffen.filter(Boolean).map(function (k) { const x = SP.parseKey(k); return x.soll + '/' + x.rate; }).join(' ') + (fehlt ? ' FEHLT ' + fehlt : '')]);
    });
    tabelle(T, z);
    return 'szwerte';
  };

  /* ?m=szstrom: Wem droht der Totalausfall? Bedarf im Gefecht (SP.dauerStrom, schon überhitzte Zeit nicht abgezogen) und Höchstbedarf gegen den Ertrag,
     je Szenario gedrosselt und mit voller Feuerrate, danach jedes Schiff voll ausgebaut (Schnellwahl „voll“). */
  M.szstrom = function (T) {
    const SP = T.SP, P = SP.pruefstand, z = [['Ausrüstung', 'Ertrag', 'Bedarf gedrosselt', 'leer nach s', 'Bedarf voll', 'leer nach s', 'Höchstbedarf voll', 'leer nach s', 'Hitze:Kühlung voll']], leer = function (x) { return x === Infinity ? 'nie' : f0(x); };
    oeffnen(SP);
    const zeile = function (name, art) {
      art(false); let w = werte(SP); const g = SP.dauerStrom(w.st, SP.shipLoadout(w.st)); art(true); w = werte(SP); const v = SP.dauerStrom(w.st, SP.shipLoadout(w.st));
      z.push([name, f1(w.st.energyGen), f1(g.bedarf), leer(g.leerNach), f1(v.bedarf), leer(v.leerNach), f1(w.E.hoechst), leer(w.E.leerNach), f1(w.H.gen) + ' : ' + f1(w.H.cool)]);
    };
    wahl(T).forEach(function (s) { zeile(s.id + ' ' + SP.SHIPS[s.schiff].name, function (voll) { if (voll) P.setze(SP.szenario.bau(s), true); else SP.szenario.laden(s); }); });
    Object.keys(SP.SHIPS).forEach(function (id) { zeile('voll ' + SP.SHIPS[id].name, function () { P.setze(P.schnell(P.norm({ schiff: id }), 'voll'), true); }); });
    tabelle(T, z); return 'szstrom';
  };

  /* ?m=szverlauf: Wohin fließt die Energie im Bosskampf? Beginnt beim Endgegner der letzten Etappe von &mis=4 (Hülle endet nie, Etappe höchstens &sek=90) und
     zeigt je Zeile die Mittel des Kampfs (Verbraucher je Sekunde, Anteil der Zeit in Bewegung und mit ladendem Schild), die Ausfälle mit der Zeit davor ab 25 %
     und ab der Warnung im Balken (p.warn 1 und 2) und mit &zeilen=1 die letzten 12 s vor dem ersten Ausfall. Ausrüstung: &nur=m4-knapp,…, dazu eine eigene mit
     &schiff=vanguard&waffe=blase_kanone:3:4:10,…&kuehl=4,4&geraete=schub:4,kapgen:4 (Attribute voll oder &punkte=…). Pilot wie Güteklasse 6, unruhiger Daumen mit &react=0.15&wob=70, &hieb=12: alle 12 s kostet ein Treffer den halben Schild (danach lädt er), sonst trifft nichts, &seeds=1,2 */
  M.szverlauf = function (T) {
    const SP = T.SP, q = T.q, P = SP.pruefstand, sys = SP.game.sys, G = SP.game, mis = +(q.get('mis') || 4) - 1, bis = +(q.get('sek') || 90), dt = 1 / 60, LV = SP.LEVELS[mis];
    oeffnen(SP); const bau = [];
    T.list('nur', '').forEach(function (id) { const s = SP.SZENARIEN.filter(function (x) { return x.id === id; })[0]; bau.push([id, SP.szenario.bau(s), s]); });
    if (q.get('schiff')) {
      const id = q.get('schiff'), g = {}; T.list('geraete', '').forEach(function (k) { const a = SP.ITEMS[k.split(':')[0]].art; (g[a] = g[a] || []).push(k); });
      const pkt = T.list('punkte', ''); bau.push([id, { schiff: id, waffen: T.list('waffe', ''), kuehler: T.list('kuehl', '').map(Number), geraete: g, punkte: SP.ATTRS.map(function (a, i) { return (pkt.length ? +pkt[i] : SP.attrMax(id, a.id)) * SP.ATTR_PTS; }) }]);
    }
    if (q.get('voll')) T.list('voll', '').forEach(function (id) { bau.push(['voll ' + id, P.schnell(P.norm({ schiff: id }), 'voll')]); });
    const z = [['Schiff', 'Reihe', 'Kampf s', 'Ertrag', 'Antrieb', 'Schild', 'Kühlung', 'Waffen', 'Saldo', 'bewegt %', 'lädt %', 'Energie Mittel %', 'unter 25 %', 'Ausfälle', 'erster bei s', 'ab 25 % s', 'ab Warnung s', 'ab dringend s', 'Werkstatt sagt']], ende = [];
    bau.forEach(function (b) {
      T.list('seeds', '1,2').map(Number).forEach(function (seed) {
        if (b[2] && q.get('ungedrosselt') !== '1') SP.szenario.laden(b[2]); else P.setze(b[1], true);
        T.seedRandom(seed * 1000 + 7);
        const set = { react: +(q.get('react') || 0.3), look: 0.7, sight: 240, margin: 5, aimErr: +(q.get('ziel') || 100), pick: 0.8, skill: 0.1, miss: 0.12, emiss: 0.05, wob: +(q.get('wob') || 14), acht: +(q.get('acht') || 0) };
        G.pilotSet(2, set); G.pilot(2); G.start(mis, SP.stagesOf(LV).length - 1); const S = G.dev().S, p = S.p, cap = S.st.energyCap, orig = sys.stromSchritt; P.zumBoss(S);
        const A = { n: 0, an: 0, ne: 0, ku: 0, wa: 0, be: 0, la: 0, e: 0, tief: 0 }, reihe = [], aus = []; const hieb = +(q.get('hieb') || 0); let naechst = hieb, ab25 = -1, w1 = -1, w2 = -1, war = false, sch = 0;
        sys.stromSchritt = function (d, an, ne, ku) {
          const vor = p.energy, k = orig(d, an, ne, ku); if (!S.boss || S.over || !S.enemies.length) return k;
          const w = p.overheat || p.stunT > 0 || sys.wirkt('jam') ? 0 : S.weapons.reduce(function (n, x) { return n + (x.on ? x.draw : 0); }, 0), qe = p.energy / cap;
          A.n++; A.an += an; A.ne += ne; A.ku += ku; A.wa += w; A.e += qe; if (qe < 0.25) A.tief++; if (an > S.st.drawBoost * 0.3) A.be++; if (ne > 0) A.la++;
          if (qe > 0.27) ab25 = -1; else if (ab25 < 0 && qe <= 0.25) ab25 = S.t; if (p.warn < 1) w1 = -1; else if (w1 < 0) w1 = S.t; if (p.warn < 2) w2 = -1; else if (w2 < 0) w2 = S.t;
          reihe.push([S.t, qe, an, ne, ku, w, (p.energy - vor) / d]);
          if (p.aus > 0 && !war) { aus.push([S.t, S.t - ab25, S.t - w1, S.t - w2]); if (aus.length === 1) sch = reihe.length; }
          war = p.aus > 0; if (!war && p.aus <= 0) war = false; return k;
        };
        try { let t = 0; for (; t < 400 && A.n * dt < bis && !S.over && !S.ended; t += dt) { p.hull = Math.max(p.hull, S.st.hull * 0.6); if (!(p.aus > 0)) war = false; if (hieb) p.inv = 1; if (hieb && t > naechst && !(p.aus > 0)) { naechst += hieb; p.shield *= 0.5; p.sDelay = S.st.sDelay; } G.dev().update(dt); } } finally { sys.stromSchritt = orig; }
        const st = S.st, ws = S.weapons, d = SP.kampfStrom(st, ws), n = A.n || 1, e = aus[0];
        z.push([b[0], seed, f0(A.n * dt), f1(st.energyGen), f1(A.an / n), f1(A.ne / n), f1(A.ku / n), f1(A.wa / n), f1(st.energyGen - (A.an + A.ne + A.ku + A.wa) / n), f0(100 * A.be / n), f0(100 * A.la / n), f0(100 * A.e / n), f0(100 * A.tief / n) + ' %', aus.length, e ? f1(e[0] - reihe[0][0]) : '–', aus.map(function (x) { return f1(x[1]); }).join(' '), aus.map(function (x) { return f1(x[2]); }).join(' '), aus.map(function (x) { return f1(x[3]); }).join(' '), d.leerNach === Infinity ? 'reicht' : 'leer ' + f0(d.leerNach) + ' s']);
        if (q.get('zeilen') === '1' && sch) {
          const y = [[b[0] + '/' + seed + ' s vor Ausfall', 'Energie %', 'Antrieb', 'Schild', 'Kühlung', 'Waffen', 'Saldo/s']];
          for (let i = Math.max(0, sch - 720); i < sch; i += 60) { const g = reihe.slice(i, i + 60), m = function (j) { return mittel(g.map(function (r) { return r[j]; })); }; y.push([f0((sch - i) / 60), f0(100 * g[0][1]), f1(m(2)), f1(m(3)), f1(m(4)), f1(m(5)), f1(m(6))]); }
          ende.push(y);
        }
        G.stop();
      });
    });
    tabelle(T, z); ende.forEach(function (y) { T.log(''); tabelle(T, y); });
    return 'szverlauf';
  };

  /* ?m=sztempo: Tempo, Wendigkeit und Zeit für eine halbe Feldbreite je Schiff, frisch, halb und voll ausgebaut (Schnellwahl des Prüfstands), im Flug gemessen;
     &weg=360 anderer Weg in Einheiten; ziehen = der Finger springt um diesen Weg, Taste = gehaltene Pfeiltaste. Dazu das Tempo der Geschosse je Mission (Grundtempo 185). */
  M.sztempo = function (T) {
    const SP = T.SP, P = SP.pruefstand, HALB = SP.gfx.view.W / 2, WEG = +(T.q.get('weg') || HALB), NAH = Math.min(12, WEG * 0.1), z = [['Schiff', 'Tempo frisch', 'halb', 'voll', 'Zuwachs voll %', 'Wendigkeit frisch', 'halb', 'voll', 'ziehen s frisch', 'halb', 'voll', 'Taste s frisch', 'halb', 'voll']];
    oeffnen(SP);
    const zeit = function (taste) {
      SP.game.start('test'); const D = SP.game.dev(), p = D.S.p, keys = SP.game.sys.keys; p.x = p.tx = HALB - WEG / 2; p.keyMode = !!taste; let i = 0;
      for (; i < 240 && p.x < HALB + WEG / 2 - NAH; i++) { p.inv = 9; D.S.enemies.length = 0; if (taste) keys.ArrowRight = true; else { p.keyMode = false; p.tx = HALB + WEG / 2; } D.update(1 / 60); }
      keys.ArrowRight = false; SP.game.stop(); return i / 60;
    };
    Object.keys(SP.SHIPS).forEach(function (id) {
      const v = [[], [], [], []];
      ['leer', 'mittel', 'voll'].forEach(function (art) { P.setze(P.schnell(P.norm({ schiff: id }), art), true); const st = SP.shipStats(SP.save.ship); v[0].push(st.speed); v[1].push(st.agility); v[2].push(zeit()); v[3].push(zeit(true)); });
      const f2 = function (x) { return x.toFixed(2).replace('.', ','); };
      z.push([SP.SHIPS[id].name].concat(v[0].map(f0), [f0(100 * (v[0][2] / v[0][0] - 1))], v[1].map(f2), v[2].map(f2), v[3].map(f2)));
    });
    tabelle(T, z); T.log('Geschosstempo je Mission: ' + SP.LEVELS.map(function (l) { return f0(185 * SP.ENEMY_SHOT_SPEED * SP.foe('tempo', l.stufe)); }).join(' '));
    return 'sztempo';
  };

  /* ?m=wendig: Was bringt gekaufte Wendigkeit bei welcher Grenze? Sprung über 120 Einheiten, Zeit bis 90 % in ms (zwischen den Bildern gemittelt), ohne und mit voller Wendigkeit;
     dazu der Weg eines Sprungs über 50 Einheiten nach 6 Bildern gegen den ohne Grenze. &grenzen=… */
  M.wendig = function (T) {
    const SP = T.SP, P = SP.pruefstand, z = [['Schiff', 'Tempo', 'Grenze ×', 'Höchsttempo', 'ohne ms', 'voll ms', 'spart ms', 'spart %', 'Sprung 50 % vom freien']], alt = SP.ZIEHEN;
    oeffnen(SP);
    ['vanguard', 'aegis', 'phantom'].forEach(function (id) {
      P.setze(P.schnell(P.norm({ schiff: id }), 'leer'), true); const at = SP.save.ships[id].attrs;
      const flug = function (pts, g, weg, n) {
        SP.ZIEHEN = g; at.agile = pts; SP.game.start('test'); const D = SP.game.dev(), p = D.S.p; p.x = 50; p.keyMode = false; let t = 0;
        for (let i = 0; i < n; i++) { p.inv = 9; D.S.enemies.length = 0; const x = p.x; p.tx = 50 + weg; p.ty = p.y; D.update(1 / 60); if (!t && p.x >= 50 + weg * 0.9) t = (i + (50 + weg * 0.9 - x) / (p.x - x)) / 60 * 1000; }
        const r = { t: t, x: p.x - 50, v: D.S.st.speed }; SP.game.stop(); return r;
      };
      T.list('grenzen', '2.5,2.3,2.2,2.1,2,1.8').map(Number).forEach(function (g) {
        const a = flug(0, g, 120, 90), b = flug(SP.ATTR_MAX * SP.ATTR_PTS, g, 120, 90), k = flug(0, g, 50, 6).x / flug(0, 99, 50, 6).x;
        z.push([SP.SHIPS[id].name, f0(a.v), String(g).replace('.', ','), f0(a.v * g), f0(a.t), f0(b.t), f0(a.t - b.t), f0((1 - b.t / a.t) * 100), f0(k * 100)]);
      });
      at.agile = 0;
    });
    SP.ZIEHEN = alt; tabelle(T, z); return 'wendig';
  };
  /* ?m=zug: Der Daumen legt weg CSS-Einheiten in sek Sekunden zurück (Weg u³(10 − 15u + 6u²)); das Schiffsziel wandert SP.FINGER-mal so weit. */
  M.zug = function (T) {
    const SP = T.SP, P = SP.pruefstand, z = [['Schiff', 'Tempo', 'Finger ×', 'Grenze ×', 'Wischer', 'Spitze /s', '× Tempo', 'Rückstand', 'Nachlauf s']], alt = [SP.FINGER, SP.ZIEHEN], f2 = function (x) { return x.toFixed(2).replace('.', ','); };
    oeffnen(SP);
    [['igel', 'leer'], ['aegis', 'leer'], ['aegis', 'voll'], ['phantom', 'voll']].forEach(function (s) { P.setze(P.schnell(P.norm({ schiff: s[0] }), s[1]), true);
      T.list('finger', '1.25,1').map(Number).forEach(function (fi) { T.list('grenzen', '2.5,2,1.8').map(Number).forEach(function (gr) { [[40, 0.16], [100, 0.24], [200, 0.34], [260, 0.42]].forEach(function (w) {
        SP.FINGER = fi; SP.ZIEHEN = gr; SP.game.start('test'); const D = SP.game.dev(), p = D.S.p; p.x = p.tx = 50; p.keyMode = false; let v = 0, r = 0, n = 0;
        for (let i = 1; i < 240; i++) {
          const u = Math.min(1, i / 60 / w[1]), ziel = 50 + w[0] * fi * u * u * u * (10 - 15 * u + 6 * u * u); p.inv = 9; D.S.enemies.length = 0; p.tx = ziel; const x = p.x; D.update(1 / 60);
          v = Math.max(v, (p.x - x) * 60); r = Math.max(r, ziel - p.x); if (Math.abs(50 + w[0] * fi - p.x) > 4) n = i / 60 - w[1];
        }
        const st = D.S.st.speed; SP.game.stop(); z.push([SP.SHIPS[s[0]].name + ' ' + s[1], f0(st), f2(fi), f2(gr), w[0] + ' in ' + f2(w[1]), f0(v), f2(v / st), f0(r), f2(Math.max(0, n))]);
      }); }); });
    });
    SP.FINGER = alt[0]; SP.ZIEHEN = alt[1]; tabelle(T, z); return 'zug';
  };

  /* Zusätzliche Messwerte eines Flugs: Dauer von Wächter und Boss, tiefster Stand von Hülle + Schild. Liest nur mit. */
  function mitlesen(win, SP) {
    const sys = SP.game.sys, alt = sys.bossCheck, X = { boss: 0, wache: 0, tief: 1, tiefB: 1, flug: null, alle: new Set(), voll: 0, eb: 0 };
    const zaehlt = function (e) { return !e.boss && !e.guard && !e.brood && !e.def.rand && !e.def.solid; };   // Nachwuchs, Randgeschütze und Gelände zählen nicht als Gegner
    const ende = sys.berichtEnde; sys.berichtZwang = true;   // der Pilot schreibt denselben Bericht wie ein Spieler
    sys.berichtEnde = function () { const S = SP.game.S, r = ende.apply(this, arguments); if (S && S.letzter) X.flug = S.letzter; return r; };
    sys.bossCheck = function () {
      const S = SP.game.S, p = S.p, r = alt.apply(this, arguments);
      let n = 0; for (const e of S.enemies) if (zaehlt(e)) { X.alle.add(e); if (!e.dead) n++; } if (n > X.voll) X.voll = n; if (S.eb.length > X.eb) X.eb = S.eb.length;
      if (!S.over) { if (S.boss) X.boss += 1 / 60; else if (S.guard) X.wache += 1 / 60; const q = (p.hull + p.shield) / (S.st.hull + S.maxShield); X.tief = Math.min(X.tief, q); if (S.boss) X.tiefB = Math.min(X.tiefB, q); }
      return r;
    };
    return X;
  }
  function messen(T, s, X) {
    const SP = T.SP, q = T.q, seeds = T.list('seeds', '1,2,3').map(Number), max = +(q.get('max') || 6), pilot = +(q.get('pilot') || 4), L = SP.missionVon(s.m), n = s.karte ? 1 : SP.stagesOf(L).length;
    const R = { versuche: [], verlust: [], boss: [], waechter: [], summe: [], bossTief: [], da: 0, weg: 0, geld: [], voll: 0, eb: 0, t: 0, hits: 0, hot: 0, leer: 0, offen: 0, etappen: [], durchgaenge: [] };
    for (let e = 0; e < n; e++) R.etappen.push({ n: 0, tot: 0, t: 0, hits: 0, weg: [], tief: [] });
    seeds.forEach(function (seed) {
      let at = null, tot = 0, sieg = false, weg = 0, tief = 1, geld = 0; const D = { v: 1, fluege: [] };
      for (let flug = 0; !sieg && tot < max; flug++) {
        const e = at ? at.st : 0;
        if (q.get('voll') === '1') SP.pruefstand.setze(SP.szenario.bau(s, e), true); else SP.szenario.laden(s, e);
        if (at && !s.karte) SP.save.run.at[L.id] = at;   // im Sondereinsatz gibt es keine Verstärkung
        const hp = werte(SP).hp * (1 + SP.hilfe(s.m));
        T.seedRandom(seed * 100003 + (s.m + 1) * 1009 + { knapp: 1, passend: 2, stark: 3, einsatz: 4, probe: 5 }[s.art] * 101 + flug);
        X.boss = X.wache = X.voll = X.eb = 0; X.alle.clear(); X.tief = X.tiefB = 1; X.flug = null;
        if (s.sonder) SP.game.sonder = s.karte;   // Probe: eigenes Level (SP.PROBEN)
        const r = T.fly(s.m, pilot, true), E = R.etappen[e], v = 100 * r.dmg / hp;
        if (X.flug) D.fluege.push(X.flug);
        R.voll = Math.max(R.voll, X.voll); R.eb = Math.max(R.eb, X.eb);
        if (r.win) { geld += r.credits; X.alle.forEach(function (e) { R.da++; if (e.dead && !e.gone) R.weg++; }); }
        R.t += r.t; R.hits += r.hits; R.hot += r.hot; R.leer += r.leer; E.n++; E.t += r.t; E.hits += r.hits;
        if (r.win) {
          weg += v; tief = Math.min(tief, X.tief); E.weg.push(v); E.tief.push(100 * X.tief);
          if (e === n - 1) { R.boss.push(X.boss || (s.karte ? X.wache : 0)); R.bossTief.push(100 * X.tiefB); sieg = true; } else R.waechter.push(X.wache);
          at = !s.sonder && SP.save.run.at[L.id] ? JSON.parse(JSON.stringify(SP.save.run.at[L.id])) : null;
        } else { tot++; E.tot++; at = s.sonder ? null : JSON.parse(JSON.stringify(SP.save.run.at[L.id])); }
      }
      D.sieg = sieg; R.durchgaenge.push(D);
      R.versuche.push(tot + 1); if (!sieg) R.offen++; else { R.verlust.push(100 * (1 - tief)); R.geld.push(geld); R.summe.push(weg); }
    });
    return R;
  }
  window.SZTEILE = { mitlesen: mitlesen, messen: messen, tabelle: tabelle, werte: werte, oeffnen: oeffnen, mittel: mittel, f0: f0, f1: f1 };   // für kampagne2.js
  M.spiegel = function (T) {
    const SP = T.SP, P = SP.pruefstand, Q = SP.szenario, q = T.q, seeds = T.list('seeds', '1,2,3').map(Number), max = +(q.get('max') || 5), pilot = +(q.get('pilot') || 5), z = [['Ausrüstung', 'Waffen', 'Schaden/s', 'Gesundheit', 'Versuche', 'Einbruch %', 'Treffer/Flug', 'Boss s', 'Flug s', 'heiß s', 'Treffer/min Wellen', 'Boss', 'tief % Wellen', 'Boss', 'betäubt/min', 'Ausfall/min', 'schneller als Schiff %', 'gestorben bei']];
    const X = mitlesen(T.win, SP); SP.devForce = true;
    T.list('von', 'm9-knapp,m9-passend,m9-stark').forEach(function (id) { T.list('waffen', '0,1,3,9').map(Number).forEach(function (n) {
      const s = Object.assign({}, Q.von(id)); s.waffen = n ? s.waffen.filter(Boolean).slice(0, n) : ['blase:1']; if (n < 9) s.co = null;
      oeffnen(SP); Q.laden(s); const text = JSON.stringify(SP.save); P.verlassen(); SP.importSave(text);
      const w = werte(SP), R = { v: [], tief: [], hits: 0, boss: [], t: 0, hot: 0, n: 0, tot: [], a: { wellen: [0, 0, []], boss: [0, 0, []] }, wi: [0, 0], ra: 0 };
      seeds.forEach(function (seed) {
        let tot = 0, sieg = false;
        while (!sieg && tot < max) {
          oeffnen(SP); Q.beginne('spiegelbild'); T.seedRandom(seed * 100003 + tot * 7 + 11); X.boss = 0; X.tief = X.tiefB = 1;
          const r = T.fly(8, pilot, true); R.n++; R.t += r.t; R.hits += r.hits; R.hot += r.hot;
          ((X.flug && X.flug.mess && X.flug.mess.teile) || []).forEach(function (a) { const q = R.a[a.art]; if (!q) return; q[0] += a.tr || 0; q[1] += a.t; q[2].push(a.ti[4]); if (a.wi) { R.wi[0] += a.wi[0]; R.wi[1] += a.wi[2]; } if (a.ra) R.ra += a.ra[0]; });   // aus dem Flugbericht: Wellen und Boss getrennt
          Q.ende(); P.verlassen();
          if (r.win) { sieg = true; R.boss.push(X.boss); R.tief.push(100 * (1 - X.tief)); } else { tot++; R.tot.push(X.boss ? 'D' + Math.round(X.boss) : 'W' + Math.round(r.t)); }
        }
        R.v.push(tot + (sieg ? 1 : 2));
      });
      z.push([id + ' × ' + n, SP.shipLoadout(w.st).map(function (x) { return x.id + (x.charge ? '*' : x.homing ? '~' : ''); }).join(' '), f0(w.dps), f0(w.hp), f1(mittel(R.v)), f0(mittel(R.tief)), f1(R.hits / R.n), f0(mittel(R.boss)), f0(R.t / R.n), f1(R.hot / R.n), f1(60 * R.a.wellen[0] / R.a.wellen[1]), f1(60 * R.a.boss[0] / R.a.boss[1]), f0(mittel(R.a.wellen[2])), f0(mittel(R.a.boss[2])), f1(60 * R.wi[0] / R.t), f1(60 * R.wi[1] / R.t), f0(100 * R.ra / R.t), R.tot.slice(0, 8).join(' ')]);
    }); });
    tabelle(T, z); return 'spiegel';
  };
  M.endlos = function (T) {
    const SP = T.SP, q = T.q, seeds = T.list('seeds', '1,2,3,4').map(Number), c = +(q.get('c') || 3), pilot = +(q.get('pilot') || 6), z = [['Art', 'Ausrüstung', 'Etappe', 'Gefahr', 'Siege', 'tiefster Stand % (Siege)', 'Treffer/min', 'Flug s', 'Boss s (Siege)', 'Boss-Leben', 'Bosse', 'Resistenz', 'je Reihe']];
    oeffnen(SP); const X = mitlesen(T.win, SP), ref = q.get('ref') === '1';
    /* &ref=1: Das Schiff trägt die Veredelung der Referenz für die Etappe (wie ?endlos=…&ref=1, js/ui/endlos.js); dazu wird ein Lauf betreten, sonst wirkt sie nicht */
    const tragen = function (art, nr) {
      const Rf = SP.endlosReferenz(art, c, nr), N = SP.ENDLOS.veredelung.referenz, sv = SP.save, f = sv.ships[sv.ship].fit, vw = Math.floor(Rf.waffen.n), vg = Math.floor(Rf.geraete.n), l = []; let n = 0;
      sv.slots = sv.slots.map(function (k) { if (!k || n++ >= N.nWaffen) return k; const p = SP.parseKey(k), nk = SP.key(p.id, p.lvl, p.rate, p.crit, p.soll, vw, p.stell); sv.inv[nk] = 9; return nk; });
      ['armor', 'shield', 'cooler', 'gen'].forEach(function (a) { f[a].forEach(function (k, i) { if (k) l.push([a, i]); }); });
      l.slice(0, N.nGeraete).forEach(function (x) { const p = SP.parseGear(f[x[0]][x[1]]), nk = SP.gearKey(p.id, p.lvl, vg); sv.gear[nk] = 9; f[x[0]][x[1]] = nk; });
      return vw + '/' + vg;
    };
    T.list('art', 'schiff').forEach(function (art) { T.list('von', 'm3-knapp,m3-passend').forEach(function (id) { T.list('nr', '3').map(Number).forEach(function (nr) {
      const s = SP.szenario.von(id), R = { sieg: 0, t: 0, hits: 0, tief: [], je: [], g: 0, boss: [], hp: [], wer: {}, res: {} };
      seeds.forEach(function (seed) {
        SP.szenario.laden(s);
        if (ref && art === 'schiff') { if (!SP.act.endlosStart(art, { ersetzen: true }).ok) throw new Error('Lauf beginnt nicht'); R.v = tragen(art, nr); R.dps = werte(SP).dps; }
        const lauf = { art: art, seed: seed, c: c, weg: [] }; for (let k = 1; k < nr; k++) lauf.weg = lauf.weg.concat([SP.endlosWeg(SP.endlosPlan(lauf, k, 0))]).slice(-SP.ENDLOS.wegMax);
        const L = SP.endlosPlan(lauf, nr, 0), start = SP.game.start; R.g = L.endlos.g;
        T.seedRandom(seed * 100003 + nr * 1009); X.tief = X.tiefB = 1; X.boss = 0; let St = null;
        SP.game.start = function () { SP.game.start = start; const a = SP.game.endlosStart(L, null); St = SP.game.S; return a; };   // T.fly startet so die Etappe statt einer Mission
        const r = T.fly(L.endlos.stufe, pilot, true); SP.game.start = start; if (ref && art === 'schiff') SP.act.endlosVerlassen();
        if (L.boss) { R.hp.push(L.endlos.bossHp); R.wer[L.boss] = 1; const st = St && St.res && St.res.stoff; R.res[st || '–'] = (R.res[st || '–'] || 0) + 1; }
        R.t += r.t; R.hits += r.hits; if (r.win) { R.sieg++; R.tief.push(100 * X.tief); if (L.boss) R.boss.push(X.boss); } R.je.push(r.win ? f0(100 * X.tief) + (L.boss ? '/' + f0(X.boss) + ' s' : '') : 'tot ' + f0(r.t) + ' s' + (X.boss ? ' (Boss ' + f0(X.boss) + ' s)' : ''));
      });
      z.push([art, id + (R.v ? ' +' + R.v + ' (' + f0(R.dps) + '/s)' : ''), nr, f1(R.g), R.sieg + ' von ' + seeds.length, f0(mittel(R.tief)), f1(60 * R.hits / R.t), f0(R.t / seeds.length), R.boss.length ? f0(mittel(R.boss)) : '–', R.hp.length ? f0(mittel(R.hp)) : '–', Object.keys(R.wer).join(' ') || '–', Object.keys(R.res).map(function (k) { return k + ' ' + R.res[k]; }).join(' ') || '–', R.je.join(' · ')]);
    }); }); });
    tabelle(T, z); return 'endlos';
  };
  /* Mittel der Berichtswerte über die Reihen, Siege bevorzugt */
  M.szpilot = function (T) {
    const SP = T.SP, F = SP.flugblatt, o = { stand: F.jetzt().slice(0, 10), daten: F.daten(), reihen: T.list('seeds', '1,2,3').length, szenarien: {} };
    oeffnen(SP); const X = mitlesen(T.win, SP);
    wahl(T).forEach(function (s) {
      const R = messen(T, s, X), l = R.durchgaenge.filter(function (D) { return D.sieg; }), W = (l.length ? l : R.durchgaenge).map(function (D) { return F.werte(D); }), w = {};
      if (T.q.get('text') === '1') { R.durchgaenge.forEach(function (D) { T.log(F.text({ v: 1, sz: F.szenario(s, 'mission'), kopf: D.fluege[D.fluege.length - 1].kopf, fluege: D.fluege })); T.log(''); }); o.szenarien[s.id] = 1; return; }
      Object.keys(W[0]).forEach(function (k) { if (k !== 'listen') w[k] = Math.round(10 * mittel(W.map(function (x) { return x[k]; }))) / 10; });
      w.versuche = Math.round(10 * mittel(R.versuche)) / 10;
      o.szenarien[s.id] = { summe: F.summe(s), siege: l.length, werte: w };
    });
    if (T.q.get('text') !== '1') T.log(JSON.stringify(o).replace(/("m\d+-\w+":)/g, '\n$1'));
    return 'szpilot ' + Object.keys(o.szenarien).length;
  };
  /* Ampel: im Ziel grün, bis zu einem Viertel (Versuche: 0,5) daneben gelb, sonst rot; das Vorzeichen sagt, in welche Richtung */
  function ampel(x, z, spiel) {
    if (x === null || isNaN(x)) return { t: '–', k: 0, r: 0 };
    const r = x < z[0] ? -1 : x > z[1] ? 1 : 0, d = r < 0 ? z[0] - x : x - z[1], g = spiel || 0.25 * (r < 0 ? z[0] : z[1]) || 1;
    return { r: r, k: !r ? 0 : d <= g ? 1 : 2, t: !r ? 'grün' : (d <= g ? 'gelb' : 'ROT') + (r < 0 ? ' −' : ' +') };
  }
  /* Schafft mindestens die Hälfte der Reihen die Mission nicht, ist sie zu schwer, auch wenn die abgeschnittene Zahl noch im Ziel läge. */
  M.szenarien = function (T) {
    const SP = T.SP, von = function (z) { return String(z[0]).replace('.', ',') + '–' + String(z[1]).replace('.', ','); };
    const z = [['Szenario', 'Schiff', 'Schaden/s', 'Leben', 'Versuche Soll', 'Ist', 'Ampel', 'Einbruch % Soll', 'Ist', 'Ampel', 'Schaden gesamt %', 'Treffer/min Soll', 'Ist', 'Ampel', 'Boss s Soll', 'Ist', 'Ampel', 'Wächter s Soll', 'Ist', 'Ampel', 'überhitzt %', 'Energie leer %', 'zerstört %', 'Münzen', 'Gegner höchstens', 'Geschosse höchstens', 'Urteil']], et = [];
    oeffnen(SP); const X = mitlesen(T.win, SP); let gut = 0, l = wahl(T);
    l.forEach(function (s) {
      const Z = s.ziel, R = messen(T, s, X); SP.szenario.laden(s); const w = werte(SP);
      const v = mittel(R.versuche), a = 2 * R.offen >= R.versuche.length ? { r: 1, k: 2, t: 'ROT +' } : ampel(v, Z.versuche, 0.5), weg = mittel(R.verlust), b = ampel(weg, Z.verlust), tr = 60 * R.hits / R.t, c = ampel(tr, Z.treffer), bo = mittel(R.boss), d = ampel(bo, Z.boss), wa = mittel(R.waechter), f = ampel(wa, Z.waechter), h = 100 * R.hot / R.t;
      /* Urteil: die Versuche entscheiden; liegen sie im Ziel, meldet ein zu kleiner Verlust „zu wenig spürbar" */
      const u = a.r < 0 ? (a.k > 1 ? 'zu leicht' : 'etwas zu leicht') : a.r > 0 ? (a.k > 1 ? 'zu schwer' : 'etwas zu schwer') : b.r < 0 ? 'passt, aber zu wenig spürbar' : 'passt';
      if (!a.r) gut++;
      z.push([s.id, SP.SHIPS[s.schiff].name, f0(w.dps), f0(w.hp), von(Z.versuche), (R.offen ? '>' : '') + f1(v), a.t, von(Z.verlust), f0(weg), b.t, f0(mittel(R.summe)), von(Z.treffer), f1(tr), c.t, von(Z.boss), f0(bo), d.t, SP.stagesOf(SP.LEVELS[s.m]).length > 1 ? von(Z.waechter) : '–', f0(wa), f.t, f1(h) + (h > Z.heiss[1] ? ' ROT' : ''), f1(100 * R.leer / R.t), f0(100 * R.weg / R.da), f0(mittel(R.geld)), R.voll, R.eb, u]);
      R.etappen.forEach(function (E, i) { et.push([s.id, 'Etappe ' + (i + 1), E.n + ' Flüge', E.tot + ' verloren', f1(60 * E.hits / E.t) + ' Treffer/min', f0(mittel(E.weg)) + ' % Schaden', f0(mittel(E.tief)) + ' % tiefster Stand']); });
      T.log(s.id + ': Versuche je Reihe ' + R.versuche.join(' ') + ' · tiefster Stand im Bosskampf ' + f0(mittel(R.bossTief)) + ' % (' + R.bossTief.map(f0).join(' ') + ')' + (R.offen ? ' (' + R.offen + '× nach ' + (+(T.q.get('max') || 6)) + ' Niederlagen nicht geschafft)' : ''));
      if (s.karte) {   // Sondereinsatz: Wellen getrennt vom Boss
        const F = [].concat.apply([], R.durchgaenge.map(function (D) { return D.fluege; })).map(function (v) { return v.mess.teile; }), an = F.filter(function (l) { return l.length > 1; }), m = function (f) { return an.length ? mittel(an.map(f)) : 0; };
        T.log(s.id + ': vor dem Boss ' + f1(m(function (l) { return l[0].tr || 0; })) + ' Treffer in ' + f0(m(function (l) { return l[0].t; })) + ' s, tiefster Stand ' + f0(m(function (l) { return l[0].ti[4]; })) + ' %; ' + (F.length - an.length) + ' von ' + F.length + ' Flügen enden vor ihm; am Boss ' + f1(m(function (l) { return l[1].tr || 0; })) + ' Treffer');
      }
    });
    T.log(''); tabelle(T, z);
    if (T.q.get('etappen') === '1') { T.log(''); tabelle(T, et); }
    return 'szenarien ' + gut + '/' + l.length + ' im Ziel';
  };
})();
