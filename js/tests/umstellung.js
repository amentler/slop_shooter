/* Selbsttest „Umstellung der Kampagne" (?selftest=1): js/model/kampagne.js rechnet Spielstände zwischen den Fassungen um, ohne etwas zu verlieren.
   Beide Fassungen werden hier nur für die Dauer der Prüfung eingeschaltet, mit Platzhaltern für die Konzeptmissionen.
   Alle Stände sind erzeugt. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, K = SP.KAMPAGNE, LV = SP.LEVELS, A = SP.act, rng = SP.rng, ro = SP.saveReadonly, keep = SP.exportSave(), KEY = SP.META.saveKey, KEYS = [KEY].concat(SP.KAMPAGNE_KEYS), kept = KEYS.map(function (k) { return localStorage.getItem(k); });
    const alt = LV.slice(), altZ = SP.ZUSATZ.slice(), altA = K.aktiv, V1 = K.plan[1], V2 = K.plan[2], von = function (id) { return alt.filter(function (l) { return l.id === id; })[0]; };
    const BOSS = { 'ez-morgenstern': 'fenris', kernschmelze: 'janus', spiegelbild: 'narziss', echo: 'matriarchin' };
    const stell = function (l, neu) { l.splice.apply(l, [0, l.length].concat(neu)); };
    const mission = function (id) { return von(id) || Object.assign({}, von('nebel'), { id: id, name: id, boss: BOSS[id] }); };
    const fassung = function (v) { K.aktiv = v; SP.FINALE = K.plan[v].slice(-1)[0]; stell(LV, K.plan[v].map(mission)); stell(SP.ZUSATZ, K.zusatz[v].map(mission)); };
    const saat = function (n) { n = n * 7919 + 1; return function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; }; };
    const holt = function (text) { return SP.importSave(text) ? SP.exportSave() : ''; }, j = JSON.stringify, lies = function (x) { return JSON.parse(x); };
    const ohne = function (o, l) { o = lies(j(o)); l.forEach(function (k) { delete o[k]; }); return o; }, FELDER = ['unlocked', 'kampagne', 'offen', 'kampRest'];
    /* Felder ohne die der Umstellung, auch im eigenen Stand eines Laufs von null */
    const kern = function (o) { o = ohne(o, FELDER); const l = o.endlos && o.endlos.lauf && o.endlos.lauf.neu; if (l && l.stand) l.stand = ohne(l.stand, FELDER); return o; };
    const reihe = function (k, v) { return v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce(function (r, x) { r[x] = v[x]; return r; }, {}) : v; };   // die Reihenfolge der Felder zählt nicht
    const gleich = function (a, b) { a = kern(a); b = kern(b); return Object.keys(a).concat(Object.keys(b)).filter(function (k, i, q) { return q.indexOf(k) === i && JSON.stringify(a[k], reihe) !== JSON.stringify(b[k], reihe); }); };
    /* Alles, was a an Fortschritt hat, muss b auch haben (bekannt oder aufgehoben) */
    const fehlt = function (a, b) {
      const weg = [], r = b.kampRest || { completed: {}, at: {} };
      Object.keys(a.completed).forEach(function (id) { if (!b.completed[id] && !r.completed[id]) weg.push('geschafft ' + id); });
      Object.keys(a.run.at).forEach(function (id) { if (j(b.run.at[id] || r.at[id]) !== j(a.run.at[id])) weg.push('Wegpunkt ' + id); });
      if (a.run.live && b.run.live !== a.run.live && r.live !== a.run.live) weg.push('Einsatz'); return weg;
    };
    /* Erzeugter Stand der Fassung 1 nach n Missionen; art: 0 schlicht, 1 mitten in einem Einsatz, 2 mit beiden Endlosläufen */
    const erzeuge = function (n, art) {
      SP.resetSave(); SP.rng = saat(n * 10 + art); const s = SP.save, z = function (m) { return Math.floor(SP.rng() * m); }, W = Object.keys(SP.MODULES);
      for (let i = 0; i < 3 + 2 * n; i++) SP.invAdd(W[z(W.length)], 1 + z(1 + n), 1 + z(3), z(3), z(3));
      Object.keys(SP.SHIPS).slice(0, 1 + n).forEach(function (id) { if (!s.ships[id]) SP.newShip(id); SP.ATTRS.forEach(function (a) { SP.addAttrPoints(id, a.id, z(2 + n)); }); });
      if (n > 4) { SP.setShip('corsair'); } s.credits = 1000 + z(5e5); s.wing = z(3); s.ups.rate = z(9); s.volMu = z(4); s.hilfe = z(2) > 0;
      for (let i = 0; i < n; i++) { s.completed[LV[i].id] = true; s.bossw[LV[i].boss] = 1 + z(2); } s.unlocked = Math.min(LV.length, n + 1);
      s.bilanz.t = 100 * n; s.bilanz.fluege = 2 * n; s.recipes.laser = 1;
      if (n) s.run.at[LV[0].id] = { st: 0, pz: 0, fails: 2, hier: 1 };
      if (art === 1 && n < LV.length && SP.stagesOf(LV[n]).length > 1) { s.run.at[LV[n].id] = { st: 1, pz: 1, fails: 3, hier: 2 }; s.run.live = LV[n].id; }
      if (art === 2 && n >= 3) { A.endlosStart('schiff'); A.endlosVerlassen(); A.endlosStart('neu'); SP.save.credits = 4711; SP.invAdd('rail', 3, 1); A.endlosVerlassen(); ['schiff', 'neu'].forEach(function (q) { const e = SP.root.endlos; e.best[q].et = 7; e.meil[q] = 5; e.lauf[q].nr = 4; e.lauf[q].sum.et = 3; }); }
      SP.rng = rng; return holt(SP.exportSave());
    };
    try {
      SP.saveReadonly = true; fassung(1);
      ok('U Listen: jede Kennung einmal, jede heutige Mission bleibt in Kampagne oder Zusatz, der Endlosmodus behält die alte Reihe',
        [1, 2].every(function (v) { const l = K.plan[v].concat(K.zusatz[v]); return new Set(l).size === l.length && V1.every(function (id) { return l.indexOf(id) >= 0; }) ; }) && SP.FINALE === 'herzwerk' && j(SP.ENDLOS_REIHE.map(function (l) { return l.id; })) === j(V1) && altA === 1 && j(alt.map(function (l) { return l.id; })) === j(V1));

      /* Jeder Fortschritt × schlicht, mitten im Einsatz, mit Endlosläufen: hin, noch einmal, zurück, wieder hin */
      const bad = [], ziel = []; let faelle = 0, live = 0, laeufe = 0, leer = '', dateien = [];
      for (let n = 0; n <= V1.length; n++) for (let art = 0; art < 3; art++) {
        fassung(1); const a = erzeuge(n, art), A0 = lies(a), sag = function (x) { bad.push(n + '/' + art + ' ' + x); }; faelle++; dateien.push(a);
        if (has(A0, 'kampagne') || has(A0, 'offen') || has(A0, 'kampRest')) sag('Fassung 1 trägt schon neue Felder');
        if (A0.run.live) live++; if (A0.endlos.lauf.neu) laeufe++;
        fassung(2); const b = holt(a), B = lies(b), P = SP.save.unlocked; if (!art) ziel.push(P);
        let d = gleich(A0, B); if (d.length) sag('anders: ' + d.join()); d = fehlt(A0, B); if (d.length) sag('fehlt: ' + d.join());
        V1.slice(0, A0.unlocked).forEach(function (id) { const i = V2.indexOf(id); if (i >= 0 ? i >= P : !SP.zusatzOffen(id)) sag(id + ' wieder zu'); });
        if (SP.completedCount() < Object.keys(A0.completed).length) sag('weniger geschaffte Missionen');
        if (B.kampagne !== 2 || holt(b) !== b || holt(holt(b)) !== b) sag('zweimal umgerechnet ist anders');
        const c0 = holt(a); if (c0 !== b) sag('alter Stand nach neuem anders');
        fassung(1); const c = holt(b), C = lies(c); if (C.unlocked !== A0.unlocked || gleich(A0, C).length || C.kampRest || has(C, 'kampagne')) sag('zurück: ' + A0.unlocked + ' → ' + C.unlocked + ' ' + gleich(A0, C).join());
        fassung(2); const e = holt(c); if (e !== b) sag('hin, zurück, hin ist anders');
      }
      function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
      ok('U ' + faelle + ' erzeugte Stände (' + live + ' mitten im Einsatz, ' + laeufe + ' mit Endlosläufen): umgerechnet, zweimal, zurück und wieder hin – nichts fehlt' + (bad.length ? ': ' + bad.length + ' – ' + bad.slice(0, 5).join(' | ') : ''), !bad.length && live > 5 && laeufe > 5);
      ok('U offen bis Mission ' + ziel.join(', ') + ' nach 0 bis 10 geschafften', ziel.join() === '1,2,4,6,7,8,9,9,9,10,11');

      /* Neuer Fortschritt in Konzeptmissionen, dann versehentlich im älteren Spiel, dort weitergespielt, dann wieder neu */
      fassung(2); SP.importSave(dateien[3 * 3]); let s = SP.save; ['schleich', 'ez-morgenstern'].forEach(function (id) { s.completed[id] = true; }); s.run.at.kernschmelze = { st: 1, pz: 1, fails: 4, hier: 0 }; s.run.live = 'kernschmelze'; s.unlocked = 7;
      const n1 = holt(SP.exportSave()), N1 = lies(n1); fassung(1); const n2 = holt(n1), N2 = lies(n2), z1 = !fehlt(N1, N2).length && !N2.completed.schleich && N2.run.live === null && SP.shopOpen() && !gleich(ohne(N1, ['completed', 'run']), ohne(N2, ['completed', 'run'])).length;
      SP.act.missionEnd({ idx: 3, win: true, credits: 50, earned: 50 }); const kasse = SP.save.credits, n3 = holt(holt(SP.exportSave())); fassung(2); const n4 = lies(holt(n3));
      ok('U neuer Stand im älteren Spiel: Konzeptmissionen, Wegpunkt und Einsatz sind aufgehoben und danach wieder da, samt dem dort Erspielten', z1 && n4.completed.schleich && n4.completed['ez-morgenstern'] && n4.completed.guertel && n4.run.live === 'kernschmelze' && j(n4.run.at.kernschmelze) === j(N1.run.at.kernschmelze) && n4.credits === kasse && n4.unlocked === 7 && !n4.kampRest);
      const f3 = Object.assign(lies(n1), { kampagne: 3, unlocked: 2, offen: { 'truemmer': 1, schlund: 1, traeger: 1, zukunft: 1 } }); f3.completed.zukunft = true; const f4 = lies(holt(holt(j(f3))));
      ok('U Stand einer noch unbekannten Fassung: Freigabe nach Kennung, Unbekanntes bleibt aufgehoben', f4.unlocked === V2.indexOf('schlund') + 1 && SP.zusatzOffen('traeger') && !SP.zusatzOffen('zwielicht') && f4.kampRest.completed.zukunft === true && f4.offen.zukunft === 1);

      /* Fassung stimmt, die Zahl nicht (z. B. nach gemischten Dateien im Zwischenspeicher): Offenes und die Mission nach jeder geschafften bleiben offen */
      const f5 = lies(holt(j(Object.assign(lies(n1), { unlocked: 1 })))), f6 = Object.assign(lies(n1), { unlocked: 'x' }); delete f6.offen; const f7 = lies(holt(j(f6)));
      ok('U eine falsche Zahl im Stand derselben Fassung sperrt nichts', f5.unlocked === N1.unlocked && f7.unlocked === Math.max.apply(null, Object.keys(N1.completed).map(function (id) { return V2.indexOf(id) + 2; })) && !fehlt(N1, f5).length);

      /* Andere Reihenfolge der Konzepte: Es genügt, die Liste zu ändern */
      const P2 = K.plan[2]; K.plan[2] = ['truemmer', 'nebel', 'zitadelle', 'kernschmelze', 'guertel', 'schleich', 'schlund', 'echo', 'herzwerk']; fassung(2); const u = [0, 3, 6, 10].map(function (n) { holt(dateien[3 * n]); return SP.save.unlocked; }); K.plan[2] = P2;
      ok('U eine geänderte Reihenfolge rechnet ohne weitere Tabelle um', u.join() === '1,5,8,9');

      /* Stände aus alten Zeiten und Unsinn */
      fassung(2); const v1 = SP.importSave('{"v":1,"credits":400,"completed":{"truemmer":true},"modules":{"laser":2}}') && SP.save.unlocked === 2 && SP.save.completed.truemmer && Object.keys(SP.save.inv).some(function (k) { return k.indexOf('laser') === 0; });
      const mist = SP.importSave('{"v":4,"eco":1,"credits":9,"kampagne":"x","offen":[1],"unlocked":"viel","completed":{"__proto__":{"a":1},"a b":true},"run":7,"kampRest":"nix"}') && SP.save.unlocked === 1 && SP.save.credits === 9 && !SP.save.kampRest && SP.save.run.live === null;
      SP.resetSave(); ok('U sehr alte Stände, Unsinn und ein neues Spiel', v1 && mist && SP.save.unlocked === 1 && !Object.keys(SP.save.completed).length && SP.save.kampagne === 2);

      /* Laden aus dem Browserspeicher mit Sicherung */
      SP.saveReadonly = false; const ERSTE = KEYS[1], LETZTE = KEYS[2], raeume = function () { KEYS.forEach(function (k) { localStorage.removeItem(k); }); }, S = SP.kampagneSicherung;
      const a = dateien[3 * 5 + 1], b = dateien[3 * 8 + 2]; raeume(); fassung(1); localStorage.setItem(KEY, a); SP.load(); SP.persist(); const s1 = S().erste === null && localStorage.getItem(KEY) !== null;
      raeume(); fassung(2); SP.load(); const s0 = S().erste === null; localStorage.setItem(KEY, a); SP.load(); const s2 = S().erste === a && S().letzte === null && localStorage.getItem(KEY) === a; SP.load(); SP.persist(); SP.load(); SP.persist();
      const s3 = S().erste === a && S().letzte === null && lies(localStorage.getItem(KEY)).kampagne === 2 && !fehlt(lies(a), SP.save).length; SP.importSave(b); SP.importSave(SP.exportSave()); const s4 = S().erste === a && S().letzte === b; SP.resetSave(); const s5 = S().erste === a && S().letzte === b;
      const s6 = SP.importSave(S().erste) && !gleich(lies(a), SP.save).length && SP.save.unlocked === 8; fassung(1); SP.persist(); const neuText = localStorage.getItem(KEY); SP.load(); const s7 = S().erste === a && S().letzte === neuText && SP.save.unlocked === 6;
      ok('U Sicherung: der erste Rohtext bleibt für immer, jeder spätere daneben; ohne Umrechnung keine; sie lässt sich wieder einlesen ' + [s0, s1, s2, s3, s4, s5, s6, s7].map(Number).join(''), s0 && s1 && s2 && s3 && s4 && s5 && s6 && s7);
      raeume(); fassung(2); localStorage.setItem(KEY, a); const set = Storage.prototype.setItem; let voll = false; try { Storage.prototype.setItem = function () { throw new Error('voll'); }; SP.load(); voll = !SP.persist() && !gleich(lies(a), SP.save).length && localStorage.getItem(KEY) === a; } finally { Storage.prototype.setItem = set; }
      ok('U voller Speicher: umgerechnet wird trotzdem ohne Verlust, der alte Text bleibt stehen', voll);

      /* Knapper Speicher: nachgestellte Grenze über alle Schlüssel, wie sie der Browser setzt */
      { const grenze = function (frei) { let summe = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); summe += k.length + localStorage.getItem(k).length; } const max = summe + frei;
          Storage.prototype.setItem = function (k, v) { let n = 0; for (let i = 0; i < this.length; i++) { const x = this.key(i); if (x !== k) n += x.length + this.getItem(x).length; } if (n + k.length + String(v).length > max) throw new Error('voll'); return set.call(this, k, v); }; };
        const da = function () { return [S().erste !== null, S().letzte !== null].map(Number).join(''); }, platz = function () { return localStorage.getItem(ERSTE + '-platz') === null; };
        const start = function (frei) { Storage.prototype.setItem = set; raeume(); fassung(2); localStorage.setItem(KEY, a); grenze(frei); SP.load(); };
        try {
          start(a.length + 200); const k1 = da() === '00' && platz() && SP.persist() && lies(localStorage.getItem(KEY)).kampagne === 2; SP.save.credits = 12345; const k2 = SP.persist() && lies(localStorage.getItem(KEY)).credits === 12345;
          start(4 * a.length + 60000); const k3 = da() === '10' && platz() && SP.persist(); Storage.prototype.setItem = set; localStorage.setItem(LETZTE, b); SP.persist(); grenze(10); SP.save.neu = []; SP.save.offen['x'.repeat(30)] = 1; const k4 = SP.persist() && da() === '10' && S().erste === a;
          grenze(10); for (let i = 0; i < 60; i++) SP.save.offen['y' + i + 'z'.repeat(20)] = 1; const k5 = SP.persist() && da() === '00' && localStorage.getItem(KEY) === JSON.stringify(SP.root);
          start(4 * a.length + 60000); SP.persist(); Storage.prototype.setItem = set; localStorage.setItem(LETZTE, b); const alt1 = localStorage.getItem(KEY); Storage.prototype.setItem = function (k, v) { if (k === KEY) throw new Error('gesperrt'); return set.call(this, k, v); }; const k6 = !SP.persist() && da() === '11' && S().erste === a && S().letzte === b && localStorage.getItem(KEY) === alt1;
          Storage.prototype.setItem = set; grenze(100); SP.importSave(dateien[3 * 2]); const k7 = S().letzte === b && S().erste === a && platz() && lies(localStorage.getItem(KEY)).completed.nebel === true;
          ok('U knapper Speicher: Der Spielstand geht vor – keine Sicherung ohne Reserve, bei Platzmangel weicht erst die letzte, dann die erste, bei gesperrtem Speicher keine ' + [k1, k2, k3, k4, k5, k6, k7].map(Number).join(''), k1 && k2 && k3 && k4 && k5 && k6 && k7);
        } finally { Storage.prototype.setItem = set; localStorage.removeItem(ERSTE + '-platz'); } }
    } finally {
      K.aktiv = altA; stell(LV, alt); stell(SP.ZUSATZ, altZ); SP.rng = rng; KEYS.forEach(function (k, i) { if (kept[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, kept[i]); });
      SP.saveReadonly = true; SP.importSave(keep); SP.saveReadonly = ro;
    }
    ok('U danach gilt wieder Fassung 1', K.aktiv === 1 && LV.length === 10 && !SP.ZUSATZ.length && !SP.save.offen);
  });
  SP.selftests[SP.selftests.length - 1].fassung = 1;   // rechnet mit den zehn alten Missionen (js/main.js, selftest)
})();
