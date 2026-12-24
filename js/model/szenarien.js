/* Szenarien zum Austarieren (Daten: js/data/szenarien.js): Ausrüstung leihen, Urteile und Flugberichte merken.
   Geflogen wird im Wegwerf-Stand des Prüfstands (js/model/pruefstand.js): SP.saveReadonly verbietet solange jedes Schreiben, im Speicher des
   Browsers liegt unverändert der echte Stand. Auch die Zusammenstellung, an der im Prüfstand gebaut wurde, bleibt, wie sie war.
   Wer das Szenario fliegt, startet wie der Messpilot mit gedrosselter Feuerrate (SP.drosselVorschlag), damit sich beide vergleichen lassen.
   Eigener Eintrag im Speicher, ältester zuerst: { sz: Kennung, urteil: 'leicht' | 'richtig' | 'schwer' | null, teil: 'mission' | 'boss',
     fluege: [Versuch wie in js/model/bericht.js, ohne Ausrüstung] }. Der Flug steht dort, sobald er endet; das Urteil kommt später dazu und lässt
   sich ändern. Der Exporttext nimmt alles als Feld szenarien mit, der Import übergeht es. */
(function () {
  'use strict';
  const SP = window.SP, P = SP.pruefstand, B = SP.bericht, lager = SP.ablage('-szenarien'), MAX = 60, FLUEGE = 12, ZEICHEN = 24000;
  const Z = SP.szenario = { MAX: MAX, FLUEGE: FLUEGE, ZEICHEN: ZEICHEN, KEY: lager.key, URTEILE: { leicht: 'zu leicht', richtig: 'genau richtig', schwer: 'zu schwer' } };
  let jetzt = null;   // { s: Szenario, e: Etappe ab 0, teil, boss: ohne Wellen gleich zum Boss, neu: noch kein Eintrag angelegt }

  Z.von = function (id) { return SP.SZENARIEN.concat(SP.EINSAETZE).filter(function (s) { return s.id === id; })[0] || null; };
  /* Zusammenstellung des Prüfstands: volle, ungedrosselte Feuerrate */
  Z.bau = function (s, e, boss) {
    const g = {}, w = s.waffen.slice(), d = SP.SHIPS[s.schiff]; SP.EQ_KINDS.forEach(function (k) { g[k] = []; });
    s.geraete.forEach(function (k) { g[SP.parseGear(k).d.art].push(k); });
    while (w.length < SP.CO_SLOT) w.push(null);
    w.push(s.co || null);
    return P.norm({ schiff: s.schiff, waffen: w, geraete: g, kuehler: w.map(function (k, i) { return !k || (i >= d.slots && i !== SP.CO_SLOT) ? 0 : Array.isArray(s.kuehler) ? s.kuehler[i] || 0 : s.kuehler; }),
      punkte: SP.ATTRS.map(function (a, i) { return (Array.isArray(s.attr) ? s.attr[i] : s.attr) * SP.ATTR_PTS; }), wing: s.wing || 0, m: s.m, e: e || 0, boss: !!boss });
  };
  /* Lädt das Szenario in den Wegwerf-Stand und drosselt es. Nur bei offenem Prüfstand. */
  Z.laden = function (s, e, boss) {
    if (!P.an()) return null;
    const c = P.setze(Z.bau(s, e, boss), true), r = SP.drosselVorschlag().raten;
    c.waffen = c.waffen.map(function (k, i) { return k && r[i] !== null ? SP.keyOf(Object.assign(SP.parseKey(k), { soll: r[i] })) : k; });
    return P.setze(c, true);
  };
  /* Was die Ausrüstung samt Schiff zum Neupreis kostet: Obergrenze, denn Funde und Attribut-Drops sind umsonst */
  Z.wert = function (s) {
    const stueck = function (k) { const p = SP.parseKey(k); let n = SP.sellValue(SP.key(p.id, p.lvl)) / SP.SELL; for (let i = 0; i < p.rate; i++) n += SP.upPrice('rate', i); for (let i = 0; i < p.crit; i++) n += SP.upPrice('crit', i); return n; };
    const geraet = function (k) { const p = SP.parseGear(k); let n = SP.ITEMS[p.id].price[0]; for (let l = 1; l < p.lvl; l++) n += SP.itemUpCost(p.id, l); return n; };
    const c = Z.bau(s), o = { schiff: SP.SHIPS[s.schiff].price, waffen: 0, geraete: 0, attr: 0 };
    c.waffen.forEach(function (k) { if (k) o.waffen += stueck(k); });
    SP.EQ_KINDS.forEach(function (a) { c.geraete[a].forEach(function (k) { if (k) o.geraete += geraet(k); }); });
    c.kuehler.forEach(function (l) { if (l) o.geraete += geraet(SP.gearKey('wkuehler', l)); });
    c.punkte.forEach(function (n) { for (let i = 0; i < Math.floor(n / SP.ATTR_PTS); i++) o.attr += SP.attrCost(i); });
    o.summe = o.schiff + o.waffen + o.geraete + o.attr;
    return o;
  };

  /* ---------- Flug ---------- */
  Z.an = function () { return P.an() && !!jetzt; };
  Z.jetzt = function () { return jetzt; };
  /* Das nächste nach id in der Liste, zuerst eines ohne Urteil; hinter dem letzten geht es vorn weiter. */
  Z.naechstes = function (id) {
    const l = Z.von(id).karte ? SP.EINSAETZE : SP.SZENARIEN, i = l.findIndex(function (s) { return s.id === id; }), r = l.slice(i + 1).concat(l.slice(0, i));
    return r.filter(function (s) { return !Z.urteil(s.id); })[0] || r[0] || null;
  };
  /* Neuer Durchgang: teil 'mission' beginnt vorn, 'boss' mit der letzten Etappe; hat die Mission nur eine, geht es ohne Wellen zum Boss. */
  Z.beginne = function (id, teil) {
    const s = Z.von(id), n = s && (s.karte ? 1 : SP.stagesOf(SP.LEVELS[s.m]).length);   // karte: Sondereinsatz (js/data/einsaetze.js)
    if (!s || !P.an()) return null;
    jetzt = { s: s, e: teil === 'boss' ? n - 1 : 0, teil: teil === 'boss' ? 'boss' : 'mission', boss: teil === 'boss' && n < 2, neu: true };
    return Z.bereit();
  };
  Z.bereit = function () { return jetzt && Z.laden(jetzt.s, jetzt.e, jetzt.boss); };   // vor jedem Flug: frischer Stand, nichts aus dem letzten bleibt
  Z.weiter = function () { jetzt.e = Math.min(SP.stagesOf(SP.LEVELS[jetzt.s.m]).length - 1, jetzt.e + 1); return Z.bereit(); };
  Z.ende = function () { jetzt = null; };

  /* ---------- Einträge ---------- */
  Z.roh = function (t) { lager.schreiben(t); };   // nur für die Prüfung unlesbarer Inhalte
  Z.alle = function () {
    try { const l = JSON.parse(lager.lesen()); return Array.isArray(l) ? l.filter(function (x) { return x && typeof x === 'object' && typeof x.sz === 'string' && Array.isArray(x.fluege); }).slice(-MAX) : []; } catch (e) { return []; }
  };
  function sichern(l) {
    try {
      while (l.length > MAX) l.shift();
      let t = JSON.stringify(l);
      while (t.length > ZEICHEN && l.length > 1) { const i = l.findIndex(function (x) { return !x.urteil; }); l.splice(i >= 0 && i < l.length - 1 ? i : 0, 1); t = JSON.stringify(l); }   // zuerst Einträge ohne Urteil
      lager.schreiben(t);
    } catch (e) { /* Speicher voll oder gesperrt: der Eintrag fehlt eben */ }
  }
  /* Beendeter Flug (js/game/bericht.js). true: Er gehört hierher und nicht in den Bericht der Versuche. Die Ausrüstung steht im Szenario. */
  Z.flug = function (v) {
    if (!Z.an()) return false;
    v.sz = jetzt.s.id;
    if (!P.schreibt()) return true;
    const l = Z.alle(), f = Object.assign({}, v); ['sz', 'pruefstand', 'schiff', 'waffen', 'kuehler', 'stufen', 'geraete', 'strom', 'wdh'].forEach(function (k) { delete f[k]; });
    if (jetzt.neu || !l.length || l[l.length - 1].sz !== jetzt.s.id) { l.push({ sz: jetzt.s.id, urteil: null, teil: jetzt.teil, fluege: [] }); jetzt.neu = false; }
    const x = l[l.length - 1]; x.fluege.push(f); while (x.fluege.length > FLUEGE) { x.fluege.shift(); x.mehr = (x.mehr || 0) + 1; }
    sichern(l);
    return true;
  };
  /* Urteil zum laufenden Durchgang; ein neues ersetzt das alte. */
  Z.urteile = function (u) {
    const l = Z.alle(), x = l[l.length - 1];
    if (!Z.an() || !P.schreibt() || !SP.has(Z.URTEILE, u) || jetzt.neu || !x || x.sz !== jetzt.s.id) return false;
    x.urteil = u; sichern(l);
    return true;
  };
  Z.urteil = function (id) { const l = Z.alle().filter(function (x) { return x.sz === id && x.urteil; }); return l.length ? l[l.length - 1].urteil : null; };   // das letzte zu diesem Szenario

  const text = SP.exportText, weg = B.loeschen;
  SP.exportText = function () { const l = Z.alle(), t = text(); return l.length ? JSON.stringify(Object.assign(JSON.parse(t), { szenarien: { v: 1, eintraege: l } })) : t; };
  B.loeschen = function () { weg(); try { lager.schreiben(null); } catch (e) { /* nichts zu tun */ } };   // „Spielstand löschen" nimmt sie mit
})();
