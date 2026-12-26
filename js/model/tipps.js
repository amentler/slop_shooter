/* Tipps und geführte erste Fusion, die Regeln dazu: was der Spielstand sich merkt, mit welchem Paar geführt wird und wann die
   Führung für immer endet. Zeichnen und Zeigen stehen in js/ui/tipps.js.
   Kein Tipp verrät ein Rezept: Die Führung nennt ein Ergebnis nur, weil das Spiel dieses eine Rezept beim Start ausdrücklich
   schenkt (SP.learn, ohne Entdeckerlohn, im ganzen Spiel genau einmal) oder der Spieler es an der Werkbank schon entdeckt hat – danach steht es wie jedes bekannte im Rezeptbuch. */
(function () {
  'use strict';
  const SP = window.SP, act = SP.act, M = SP.MODULES, T = SP.tipps = {};
  /* Abschnitt im Kampagnenstand: an = Schalter in den Optionen · da = schon gezeigte Tipps { Kennung: 1 } ·
     f = Führung: 0 noch nicht begonnen, 1 läuft, 2 für immer vorbei · r = das geschenkte Rezept ('' = war schon bekannt) */
  T.IDS = ['einbau', 'hitze', 'stufe', 'geraete', 'bank'];
  const ALLES = { an: true, f: 0, r: '' };
  const frisch = function (s) { s.tipps = Object.assign({ da: {} }, ALLES); };
  /* Ältere Stände ohne Abschnitt: Wer schon eine Fusion kennt (Startwaffen und die Signaturwaffen der Bosse zählen nicht), braucht keine Führung, wer zwei
     Missionen geschafft hat, auch keine Tipps mehr. */
  const erfahren = function (s) { return Object.keys(s.completed).length > 1; };
  const fusioniert = function (s) { return Object.keys(s.recipes || {}).some(function (id) { return SP.has(M, id) && !SP.signaturVon(id) && SP.START_GEAR.indexOf(id + ':1') < 0; }); };
  SP.savePart('tipps', {
    wurzel: true, fresh: frisch,
    read: function (s, roh) {
      const o = roh.tipps, t = s.tipps;
      if (!o || typeof o !== 'object') {
        if (erfahren(s)) T.IDS.forEach(function (id) { t.da[id] = 1; });
        if (erfahren(s) || fusioniert(s)) t.f = 2;
        return;
      }
      t.an = o.an !== false; t.f = [0, 1, 2].indexOf(o.f) < 0 ? 0 : o.f;
      T.IDS.forEach(function (id) { if (o.da && o.da[id]) t.da[id] = 1; });
      if (typeof o.r === 'string' && SP.recipeOf(o.r)) t.r = o.r;
    }
  });
  const stand = function () { return SP.root.tipps; };
  /* Gilt nur im Kampagnenstand; wer im Endlosmodus fliegt, kennt das Spiel. In Entwicklerläufen und Selbsttests (saveReadonly) ist Ruhe. */
  T.aktiv = function () { return !SP.saveReadonly && SP.save === SP.root && !(SP.endlosAktiv && SP.endlosAktiv()) && stand().an; };
  T.offen = function () { return T.aktiv() && stand().f < 2; };
  T.gesehen = function (id) { return !!stand().da[id]; };
  T.merken = function (id) { if (!T.gesehen(id)) { stand().da[id] = 1; SP.persist(); } };

  /* ---------- Womit wird geführt? ---------- */
  const OPFER = 0.2;   // so viel Schaden darf das Schiff verlieren, wenn beide Zutaten eingebaut waren (ihr zweiter Platz wird dafür frei)
  function schaden(k, st) { return SP.buildWeapon(k, st).dps; }   // loser Baustein: 0
  /* Das Paar der Führung: { a, b = Waffenschlüssel, id = Rezept, key = Ergebnis } oder null. Es kostet nichts (gleiche Stufe, beide im Besitz)
     und lohnt sich: Das Ergebnis ist stärker als jede der beiden Zutaten, und das Schiff verliert höchstens den Anteil OPFER. Vorn steht, was
     am meisten bringt; Aufladewaffen und was das Schiff rot heiß macht, kommen nur dran, wenn sonst nichts da ist.
     Läuft die Führung schon, zählen nur bekannte Rezepte, das geschenkte zuerst. */
  T.paar = function () {
    const s = SP.save, t = stand(), st = SP.shipStats(s.ship), keys = Object.keys(s.inv).filter(function (k) { const p = SP.parseKey(k); return p && s.inv[k] > 0 && (!M[p.id].from || SP.START_GEAR.indexOf(SP.key(p.id, 1)) >= 0); });
    let best = null;
    keys.forEach(function (a, i) {
      keys.slice(i + 1).forEach(function (b) {
        const pa = SP.parseKey(a), pb = SP.parseKey(b), id = pa.lvl === pb.lvl ? SP.fusionOf(pa.id, pb.id) : null;
        if (!id || (t.f && !SP.knows(id))) return;
        const key = SP.key(id, pa.lvl), w = SP.buildWeapon(key, st), rest = SP.activeSlots().slice(); let weg = 0;
        [a, b].forEach(function (k) { if (SP.freeCount(k) > 0) return; const j = rest.indexOf(k); if (j >= 0) rest[j] = null; weg += schaden(k, st); });
        if (w.dps <= Math.max(schaden(a, st), schaden(b, st)) || w.dps < weg * (1 - OPFER)) return;
        if (w.charge && !rest.some(function (k) { return k && !SP.buildWeapon(k, st).charge; })) return;   // sonst schösse das Schiff nicht mehr von selbst
        const heiss = SP.heatStufe(SP.heatInfo([w].concat(rest.filter(Boolean).map(function (k) { return SP.buildWeapon(k, st); })), st).secs) > 1;
        const wert = w.dps - weg - (w.charge ? 1e5 : 0) - (heiss ? 1e4 : 0) + (id === t.r ? 1e6 : 0);
        if (!best || wert > best.wert) best = { a: a, b: b, id: id, key: key, wert: wert };
      });
    });
    return best;
  };
  /* Die Werkstatt ist offen und es gibt ein Paar: Die Führung beginnt, das Rezept ist geschenkt. Liefert das Paar oder null. */
  T.fuehren = function () {
    if (!T.offen()) return null;
    const p = T.paar(), t = stand(); if (!p) return null;
    if (!t.f) { t.f = 1; t.r = SP.learn(p.id) ? p.id : ''; SP.persist(); }
    return p;
  };
  T.ende = function () { const t = stand(); if (t.f < 2) { t.f = 2; SP.persist(); } };
  act.setTipps = function (an) { stand().an = !!an; SP.commit(); return { ok: true }; };

  /* Jede eigene Fusion erledigt die Führung, auf welchem Weg sie auch entstand. T.nachFusion meldet das der Oberfläche. */
  T.nachFusion = null;
  ['craft', 'labBuild', 'build'].forEach(function (name) {
    const alt = act[name];
    act[name] = function () {
      const r = alt.apply(this, arguments), id = r.ok && r.key && name !== 'build' ? r.id : r.ok && arguments[0].make ? SP.parseKey(arguments[0].make).id : '';
      if (id && M[id].from && r.kind !== 'level' && SP.save === SP.root && stand().f < 2) { const lief = stand().f === 1; T.ende(); if (T.nachFusion) T.nachFusion(r, lief); }
      return r;
    };
  });
})();
