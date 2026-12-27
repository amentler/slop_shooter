/* Szenarien zum Austarieren (Daten: js/data/szenarien.js): Ausrüstung leihen, Urteile und Flugberichte merken.
   Geflogen wird im Wegwerf-Stand des Prüfstands (js/model/pruefstand.js): SP.saveReadonly verbietet solange jedes Schreiben, im Speicher des
   Browsers liegt unverändert der echte Stand. Auch die Zusammenstellung, an der im Prüfstand gebaut wurde, bleibt, wie sie war.
   Wer das Szenario fliegt, startet wie der Messpilot mit gedrosselter Feuerrate (SP.drosselVorschlag), damit sich beide vergleichen lassen.
   Eigener Eintrag im Speicher, ältester zuerst: { sz: Kennung, urteil: 'leicht' | 'richtig' | 'schwer' | null, einzel: { gegner, boss; früher auch geld },
     notiz, teil: 'mission' | 'boss', info: das Szenario, wie es beim Flug war, kopf: Ausrüstung, Preise, Gerät (js/model/flugblatt.js),
     fluege: [Versuch wie in js/model/bericht.js mit welt und mess, ohne Ausrüstung] }. Der Flug steht dort, sobald er endet; Urteil und Notiz
   kommen später dazu und lassen sich ändern. Wird der Text zu lang, verlieren zuerst die älteren Durchgänge desselben Szenarios ihre Messwerte.
   Der Exporttext nimmt Urteile und Eckwerte als Feld szenarien mit (ohne Messwerte, die stehen im Flugbericht), der Import übergeht es. */
(function () {
  'use strict';
  const SP = window.SP, P = SP.pruefstand, B = SP.bericht, lager = SP.ablage('-szenarien'), MAX = 60, FLUEGE = 12, ZEICHEN = 300000, F = SP.flugblatt;
  const Z = SP.szenario = { MAX: MAX, FLUEGE: FLUEGE, ZEICHEN: ZEICHEN, KEY: lager.key, NOTIZ: 1500, URTEILE: { leicht: 'too easy', richtig: 'just right', schwer: 'too hard' } };
  let jetzt = null;   // { s: Szenario, e: Etappe ab 0, teil, boss: ohne Wellen gleich zum Boss, neu: noch kein Eintrag angelegt }

  Z.von = function (id) { return SP.SZENARIEN.concat(SP.EINSAETZE, SP.PROBEN).filter(function (s) { return s.id === id; })[0] || null; };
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
    if (s.eigen) return P.mitnehmen(s.m);   // Probe mit dem eigenen Schiff, wie es in der Werkstatt steht (SP.PROBEN)
    const c = P.setze(Z.bau(s, e, boss), true), r = SP.drosselVorschlag().raten;
    c.waffen = c.waffen.map(function (k, i) { return k && r[i] !== null ? SP.keyOf(Object.assign(SP.parseKey(k), { soll: r[i] })) : k; });
    return P.setze(c, true);
  };
  /* Was die Ausrüstung samt Schiff zum Neupreis kostet: Obergrenze, denn Funde und Attribut-Drops sind umsonst */
  Z.wert = function (s) {
    const stueck = F.preisWaffe, geraet = F.preisGeraet;
    const c = Z.bau(s), o = { schiff: SP.SHIPS[s.schiff].price, waffen: 0, geraete: 0, attr: 0 };
    c.waffen.forEach(function (k) { if (k) o.waffen += stueck(k); });
    SP.EQ_KINDS.forEach(function (a) { c.geraete[a].forEach(function (k) { if (k) o.geraete += geraet(k); }); });
    c.kuehler.forEach(function (l) { if (l) o.geraete += geraet(SP.gearKey('wkuehler', l)); });
    c.punkte.forEach(function (n, i) { o.attr += F.preisAttr(Math.floor(n / SP.ATTR_PTS), s.schiff, SP.ATTRS[i].id); });
    o.summe = o.schiff + o.waffen + o.geraete + o.attr;
    return o;
  };

  /* ---------- Flug ---------- */
  Z.an = function () { return P.an() && !!jetzt; };
  Z.jetzt = function () { return jetzt; };
  /* Das nächste nach id in der Liste, zuerst eines ohne Urteil; hinter dem letzten geht es vorn weiter. */
  Z.naechstes = function (id) {
    const l = Z.von(id).eigen ? SP.PROBEN : Z.von(id).karte ? SP.EINSAETZE : SP.SZENARIEN, i = l.findIndex(function (s) { return s.id === id; }), r = l.slice(i + 1).concat(l.slice(0, i));
    return r.filter(function (s) { return !Z.urteil(s.id); })[0] || r[0] || null;
  };
  /* Neuer Durchgang: teil 'mission' beginnt vorn, 'boss' mit der letzten Etappe; hat die Mission nur eine, geht es ohne Wellen zum Boss. */
  Z.beginne = function (id, teil) {
    const s = Z.von(id), n = s && (s.karte ? 1 : SP.stagesOf(SP.missionVon(s.m)).length);   // karte: Sondereinsatz (js/data/einsaetze.js)
    if (!s || !P.an()) return null;
    jetzt = { s: s, e: teil === 'boss' ? n - 1 : 0, teil: teil === 'boss' ? 'boss' : 'mission', boss: teil === 'boss' && n < 2, neu: true };
    return Z.bereit();
  };
  Z.bereit = function () { return jetzt && Z.laden(jetzt.s, jetzt.e, jetzt.boss); };   // vor jedem Flug: frischer Stand, nichts aus dem letzten bleibt
  Z.weiter = function () { jetzt.e = Math.min(SP.stagesOf(SP.missionVon(jetzt.s.m)).length - 1, jetzt.e + 1); return Z.bereit(); };
  Z.ende = function () { jetzt = null; };

  /* ---------- Einträge ---------- */
  Z.roh = function (t) { lager.schreiben(t); };   // nur für die Prüfung unlesbarer Inhalte
  let merk = { t: null, l: [] };   // zuletzt gelesener Text und seine Einträge: Die Liste fragt je Zeile nach
  Z.alle = function () {
    try {
      const t = lager.lesen();
      if (t !== merk.t) { const l = JSON.parse(t); merk = { t: t, l: Array.isArray(l) ? l.filter(function (x) { return x && typeof x === 'object' && typeof x.sz === 'string' && Array.isArray(x.fluege); }).slice(-MAX) : [] }; }
      return merk.l.slice();
    } catch (e) { return []; }
  };
  function sichern(l) {
    try {
      while (l.length > MAX) l.shift();
      const letzt = {}, ohne = function (x, ganz) { if (ganz) delete x.kopf; x.fluege.forEach(function (v) { if (v.mess) { if (ganz) { delete v.mess; delete v.welt; } else delete v.mess.verlauf; } }); };
      l.forEach(function (x, i) { letzt[x.sz] = i; });
      const alt = l.filter(function (x, i) { return letzt[x.sz] !== i; }), neu = l.slice(0, -1).filter(function (x) { return alt.indexOf(x) < 0; });
      alt.forEach(function (x) { ohne(x); });   // den Verlauf behält nur der letzte Durchgang je Szenario
      let t = JSON.stringify(l);
      const kuerze = function (r, ganz) { for (let i = 0; i < r.length && t.length > ZEICHEN; i++) { ohne(r[i], ganz); t = JSON.stringify(l); } };
      kuerze(alt, true); kuerze(neu, false); kuerze(neu, true);
      while (t.length > ZEICHEN && l.length > 1) { const i = l.findIndex(function (x) { return !x.urteil; }); l.splice(i >= 0 && i < l.length - 1 ? i : 0, 1); t = JSON.stringify(l); }   // zuerst Einträge ohne Urteil
      merk = { t: null, l: [] }; lager.schreiben(t); merk = { t: t, l: l };
    } catch (e) { /* Speicher voll oder gesperrt: der Eintrag fehlt eben */ }
  }
  /* Beendeter Flug (js/game/bericht.js). true: Er gehört hierher und nicht in den Bericht der Versuche. Die Ausrüstung steht im Szenario. */
  Z.flug = function (v) {
    if (!Z.an()) return false;
    v.sz = jetzt.s.id;
    if (!P.schreibt()) return true;
    const l = Z.alle(), f = Object.assign({}, v); ['sz', 'pruefstand', 'schiff', 'waffen', 'kuehler', 'stufen', 'geraete', 'strom', 'wdh', 'kopf'].forEach(function (k) { delete f[k]; });
    if (jetzt.neu || !l.length || l[l.length - 1].sz !== jetzt.s.id) { l.push({ sz: jetzt.s.id, urteil: null, teil: jetzt.teil, info: F.szenario(jetzt.s, jetzt.teil), fluege: [] }); jetzt.neu = false; }
    const x = l[l.length - 1]; x.fluege.forEach(function (q) { if (q.e === f.e && q.mess) delete q.mess.verlauf; }); x.fluege.push(f); if (v.kopf) x.kopf = v.kopf; while (x.fluege.length > FLUEGE) { x.fluege.shift(); x.mehr = (x.mehr || 0) + 1; }
    sichern(l);
    return true;
  };
  /* Eintrag des laufenden Durchgangs ändern; nur, wenn schon ein Flug darin steht */
  function aendern(fn) {
    const l = Z.alle(), x = l[l.length - 1];
    if (!Z.an() || !P.schreibt() || jetzt.neu || !x || x.sz !== jetzt.s.id) return false;
    fn(x); sichern(l);
    return true;
  }
  Z.urteile = function (u) { return SP.has(Z.URTEILE, u) && aendern(function (x) { x.urteil = u; }); };   // Gesamturteil; ein neues ersetzt das alte
  Z.einzeln = function (k, u) { return SP.has(F.FRAGEN, k) && SP.has(F.URTEILE[k], u) && aendern(function (x) { const e = x.einzel || (x.einzel = {}); if (e[k] === u) delete e[k]; else e[k] = u; }); };   // freiwillig; noch einmal dasselbe nimmt es zurück
  Z.notiz = function (t) { return aendern(function (x) { x.notiz = String(t).slice(0, Z.NOTIZ); if (!x.notiz.trim()) delete x.notiz; }); };
  Z.eintrag = function () { const l = Z.alle(), x = l[l.length - 1]; return Z.an() && !jetzt.neu && x && x.sz === jetzt.s.id ? x : null; };
  /* Durchgang für den kopierten Bericht (js/model/flugblatt.js); Einträge älterer Fassungen ohne Messwerte: null */
  Z.blatt = function (x) { return x && x.kopf && x.fluege.some(function (v) { return v.mess; }) ? { v: F.V, sz: x.info, kopf: x.kopf, urteil: x.urteil, einzel: x.einzel, notiz: x.notiz, mehr: x.mehr, fluege: x.fluege } : null; };
  const passt = function (x, id) { const s = x.sz === id && Z.von(id); return !!s && (!x.info || x.info.name === s.name); };   // Kennungen wandern mit dem Umbau der Kampagne: Ein Eintrag gilt nur für das Szenario, das damals so hieß
  Z.letzter = function (id) { const l = Z.alle().filter(function (x) { return passt(x, id) && Z.blatt(x); }); return l.length ? Z.blatt(l[l.length - 1]) : null; };
  Z.blaetter = function () { return SP.SZENARIEN.concat(SP.EINSAETZE, SP.PROBEN).map(function (s) { return Z.letzter(s.id); }).filter(Boolean); };
  Z.urteil = function (id) { const l = Z.alle().filter(function (x) { return passt(x, id) && x.urteil; }); return l.length ? l[l.length - 1].urteil : null; };   // das letzte zu diesem Szenario

  const text = SP.exportText, weg = B.loeschen;
  SP.exportText = function () { const l = Z.alle(), t = text(); return l.length ? JSON.stringify(Object.assign(JSON.parse(t), { szenarien: { v: 1, eintraege: l.map(function (x) { const y = Object.assign({}, x, { fluege: x.fluege.map(function (v) { const f = Object.assign({}, v); delete f.mess; delete f.welt; return f; }) }); delete y.kopf; delete y.info; return y; }) } })) : t; };
  B.loeschen = function () { weg(); try { lager.schreiben(null); } catch (e) { /* nichts zu tun */ } };   // „Spielstand löschen" nimmt sie mit
})();
