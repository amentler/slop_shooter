/* Prüfstand (Ansicht nur im Entwicklermodus) und Wegwerf-Stand der Szenarien (für alle): frei zusammengestellte Schiffe in jeder Mission fliegen, streng getrennt vom Spielstand.
   Solange er offen ist, steht in SP.save ein Wegwerf-Stand und SP.saveReadonly verbietet das Schreiben; im Speicher des Browsers
   liegt unverändert der echte Stand. Absturz, Neuladen oder Schließen mitten im Flug können deshalb nichts übertragen. Beim
   Verlassen kommt der echte Stand zurück, übernommen werden nur geänderte Einstellungen (Ton, Grafik, Steuerung).
   Zusammenstellung: { schiff, waffen: [Schlüssel oder null je Platz, zuletzt Kanzel], kuehler: [Stufe je Platz],
     geraete: { Art: [„id:stufe" oder null] }, punkte: [Attributpunkte wie SP.ATTRS], wing, m: Mission ab 0, e: Etappe ab 0, boss } */
(function () {
  'use strict';
  const SP = window.SP, has = SP.has, CO = SP.CO_SLOT, ALT = 8, lager = SP.ablage('-pruefstand');
  const EINSTELLUNGEN = ['shake', 'vibe', 'blitze', 'bloom', 'grafik', 'hand', 'balken', 'volFx', 'volMu'];
  const FUELL = ['blase_kanone', 'laser', 'blase_streu', 'blase', 'blase_gewehr', 'rail', 'puls', 'strahl_licht_streu'];   // für leere Plätze bei „Mittel" und „Voll"
  const P = SP.pruefstand = { ALT: ALT };
  let echt = null, ro = false, jetzt = null, texte = null;

  const ganz = function (v, lo, hi) { return Math.min(hi, Math.max(lo, Math.floor(+v || 0))); }, liste = function (v) { return Array.isArray(v) ? v : []; };
  /* Bringt beliebige Daten in eine gültige Zusammenstellung: nur Fassungen, Waffen, Geräte und Stufen, die das Schiff kennt. */
  P.norm = function (o) {
    o = o && typeof o === 'object' ? o : {};
    o = Object.assign({}, o, { waffen: SP.plaetzeAlt(o.waffen), kuehler: SP.plaetzeAlt(o.kuehler) });   // gemerkt, als die Kanzel noch Eintrag 5 war
    const id = has(SP.SHIPS, o.schiff) ? o.schiff : 'vanguard', d = SP.SHIPS[id], g = o.geraete && typeof o.geraete === 'object' ? o.geraete : {}, c = { schiff: id, waffen: [], kuehler: [], geraete: {} };
    SP.EQ_KINDS.forEach(function (kind) {
      const l = liste(g[kind]); c.geraete[kind] = [];
      for (let i = 0; i < d[SP.EQ_SLOT[kind]]; i++) { const p = typeof l[i] === 'string' ? SP.parseGear(l[i]) : null; c.geraete[kind].push(p && p.d.art === kind ? SP.gearKey(p.id, p.lvl) : null); }
    });
    for (let i = 0; i <= CO; i++) {
      const da = P.platz(c, i), p = da && typeof liste(o.waffen)[i] === 'string' ? SP.waffe(SP.alsWaffe(o.waffen[i])) : null, k = p ? SP.key(p.id, p.lvl, p.rate, p.crit, p.soll, 0, p.stell) : null;   // ohne Veredelung: Sie wirkt hier nicht
      c.waffen.push(k && (i === CO || !SP.mountWhy(id, i, k)) ? k : null); c.kuehler.push(da ? ganz(liste(o.kuehler)[i], 0, SP.EQ_MAX_LVL) : 0);
    }
    c.punkte = SP.ATTRS.map(function (a, i) { return ganz(liste(o.punkte)[i], 0, SP.attrMax(id, a.id) * SP.ATTR_PTS); });
    c.wing = ganz(o.wing, 0, SP.WING_MAX); c.m = ganz(o.m, 0, SP.missionen().length - 1); c.e = ganz(o.e, 0, SP.stagesOf(SP.missionVon(c.m)).length - 1); c.boss = o.boss === true;
    return c;
  };
  /* Gibt es den Waffenplatz i in dieser Zusammenstellung? Die Kanzel nur mit Co-Pilot-Sitz. */
  P.platz = function (c, i) { return i < SP.SHIPS[c.schiff].slots || (i === CO && (c.geraete.copilot || []).some(Boolean)); };
  /* Zusammenstellung aus einem Spielstand: das aktive Schiff */
  P.aus = function (s) {
    const f = s.ships[s.ship].fit, g = {}; SP.EQ_KINDS.forEach(function (k) { g[k] = f[k].slice(); });
    return P.norm({ schiff: s.ship, waffen: s.slots, kuehler: f.wcool.map(function (k) { const p = SP.parseGear(k); return p ? p.lvl : 0; }), geraete: g,
      punkte: SP.ATTRS.map(function (a) { return s.ships[s.ship].attrs[a.id]; }), wing: s.wing });
  };
  /* Schnellwahl: 'leer' | 'mittel' | 'voll' für das gewählte Schiff; Waffen bleiben, wo schon welche sitzen. */
  P.schnell = function (c, art) {
    const v = art === 'voll', d = SP.SHIPS[c.schiff], o = { schiff: c.schiff, m: c.m, e: c.e, boss: c.boss, waffen: [], kuehler: [], geraete: {}, punkte: [], wing: 0 };
    if (art === 'leer') { o.waffen = SP.START_GEAR.slice(); return P.norm(o); }
    const lvl = v ? SP.EQ_MAX_LVL : 2, st = function (id) { return SP.gearKey(id, v ? SP.gearMax(id) : lvl); };
    SP.EQ_KINDS.forEach(function (k) { o.geraete[k] = []; for (let i = 0; i < d[SP.EQ_SLOT[k]]; i++) o.geraete[k].push((c.geraete[k] || [])[i] ? st(SP.parseGear(c.geraete[k][i]).id) : st(SP.ITEM_OF[k][Math.min(i, SP.ITEM_OF[k].length - 1)])); });
    const w = [v ? SP.WEAPON_MAX_LVL : 4, v ? SP.WUP_MAX : 3, v ? SP.WUP_MAX : 3], frei = FUELL.filter(function (id) { return !c.waffen.some(function (k) { return k && SP.parseKey(k).id === id; }); });
    for (let i = 0; i <= CO; i++) { const p = SP.parseKey(c.waffen[i]); o.waffen.push(SP.key(p ? p.id : frei.shift(), w[0], w[1], w[2])); o.kuehler.push(lvl); }
    o.punkte = SP.ATTRS.map(function (a) { const m = SP.attrMax(c.schiff, a.id); return (v ? m : Math.ceil(m / 2)) * SP.ATTR_PTS; }); o.wing = v ? SP.WING_MAX : 1;
    return P.norm(o);
  };

  /* ---------- Betreten und Verlassen ---------- */
  P.an = function () { return !!echt; };
  P.schreibt = function () { return !!echt && !ro; };   // darf der Flug in den Bericht? Nicht bei Entwicklerparametern
  P.betreten = function () {
    if (echt) return true;
    if (SP.save !== SP.root) SP.act.endlosVerlassen();   // sonst käme beim Verlassen der Stand eines Laufs von null als Kampagne zurück
    echt = SP.save; ro = SP.saveReadonly; texte = [SP.refunded, SP.moved]; SP.saveReadonly = true;
    P.zurueck();
    return true;
  };
  P.zurueck = function () { if (echt) P.setze(ablage().jetzt || P.aus(echt)); };   // die zuletzt bearbeitete Zusammenstellung
  P.verlassen = function () {
    if (!echt) return;
    if (SP.game && SP.game.S) SP.game.stop();
    const s = SP.save;
    SP.save = echt; echt = null; SP.saveReadonly = ro; SP.refunded = texte[0]; SP.moved = texte[1];
    if (EINSTELLUNGEN.some(function (k) { return SP.save[k] !== s[k]; })) { EINSTELLUNGEN.forEach(function (k) { SP.save[k] = s[k]; }); SP.persist(); }
  };
  /* Gilt ab jetzt: Zusammenstellung merken und den Wegwerf-Stand daraus neu bauen (auch nach jedem Flug: was er brachte, fällt weg). */
  P.setze = function (o, geliehen) {   // geliehen: Szenario (js/model/szenarien.js) – die eigene Zusammenstellung bleibt gemerkt
    if (!echt) return null;
    const c = jetzt = P.norm(o), s = P.stand(c), alt = SP.save;
    EINSTELLUNGEN.forEach(function (k) { s[k] = alt[k]; });
    SP.importSave(JSON.stringify(s));   // schreibt nichts: SP.saveReadonly
    if (!geliehen) { const d = ablage(); d.jetzt = c; sichern(d); }
    return c;
  };
  /* Roher Spielstand mit genau dieser Zusammenstellung an Bord und im Lager */
  P.stand = function (c) {
    const inv = {}, gear = {}, attrs = {}, fit = {}, zaehl = function (l, k) { if (k) l[k] = (l[k] || 0) + 1; };
    c.waffen.forEach(function (k) { zaehl(inv, k); });
    SP.EQ_KINDS.forEach(function (k) { fit[k] = c.geraete[k]; c.geraete[k].forEach(function (x) { zaehl(gear, x); }); });
    fit.wcool = c.kuehler.map(function (l) { const k = l ? SP.gearKey('wkuehler', l) : null; zaehl(gear, k); return k; });
    SP.ATTRS.forEach(function (a, i) { attrs[a.id] = c.punkte[i]; });
    const s = { v: 4, eco: SP.ECO.v, arch: 1, fass: 1, bau: 1, start: 2, kampagne: SP.KAMPAGNE.aktiv, refunded: 1, credits: 0, unlocked: SP.LEVELS.length, completed: {}, ship: c.schiff, ships: {}, gear: gear, inv: inv, slots: c.waffen, wing: c.wing, dev: (echt || SP.save).dev };   // ohne Prüfstand (SP.mitLeihe) gibt es kein echt
    SP.missionen().forEach(function (l) { s.completed[l.id] = true; });
    s.ships[c.schiff] = { attrs: attrs, fit: fit };
    return s;
  };
  /* Das eigene Schiff, wie es in der Werkstatt steht, als Kopie im Wegwerf-Stand (Schleichflug): samt Veredelung und ganzem Lager. */
  P.eigen = function () { return !!echt && SP.importSave(JSON.stringify(echt)); };
  /* Dasselbe als Zusammenstellung für einen Einsatz mit eigener Ausrüstung in Mission m (SP.PROBEN) */
  P.mitnehmen = function (m) {
    if (!P.eigen()) return null;
    SP.save.run.at = {}; SP.save.unlocked = SP.LEVELS.length;
    return (jetzt = Object.assign(P.aus(SP.save), { m: m, e: 0, boss: false }));
  };
  P.jetzt = function () { return jetzt; };
  P.meins = function () { return echt ? Object.assign(P.aus(echt), { m: jetzt.m, e: jetzt.e, boss: jetzt.boss }) : null; };

  /* ---------- Letzte Zusammenstellungen, eigener Eintrag im Speicher ---------- */
  function ablage() { let o = null; try { o = JSON.parse(lager.lesen()); } catch (e) { /* unlesbar: leer */ } o = o && typeof o === 'object' ? o : {}; return { jetzt: o.jetzt ? P.norm(o.jetzt) : null, letzte: liste(o.letzte).slice(0, ALT).map(P.norm) }; }
  function sichern(d) { try { lager.schreiben(JSON.stringify(d)); } catch (e) { /* Speicher voll oder gesperrt */ } }
  const kern = function (c) { return JSON.stringify([c.schiff, c.waffen, c.kuehler, c.geraete, c.punkte, c.wing]); };
  P.letzte = function () { return ablage().letzte; };
  P.merken = function () { const d = ablage(), k = kern(jetzt); d.letzte = [jetzt].concat(d.letzte.filter(function (c) { return kern(c) !== k; })).slice(0, ALT); sichern(d); };
  P.text = function () { return JSON.stringify(Object.assign({ pruefstand: 1 }, jetzt)); };
  P.ausText = function (t) {
    try { const o = JSON.parse(String(t).slice(String(t).indexOf('{'), String(t).lastIndexOf('}') + 1)); return o && o.pruefstand && has(SP.SHIPS, o.schiff) ? P.norm(o) : null; } catch (e) { return null; }
  };

  /* Nach G.start: direkt zum Endgegner der Etappe. Wellen und Gelände fallen weg, dauerhaftes Umfeld (Nacht, Takt) gilt von Anfang an. */
  P.zumBoss = function (S) {
    const umfeld = {}; S.terQ.forEach(function (d) { if (d.kind === 'nacht' || d.kind === 'takt') umfeld[d.kind] = Object.assign({}, d, { t: 0 }); });
    S.queue.length = 0; S.qi = 0; S.terQ = Object.keys(umfeld).map(function (k) { return umfeld[k]; }); S.terI = 0; S.ter = [];
  };
})();
