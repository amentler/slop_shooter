/* Schreibt jeden Flug still mit (Aufbau und Speicher: js/model/bericht.js). Zählt im Flug nur Zahlen an S.ber hoch, liest den Zustand und
   ändert ihn nicht, benutzt keinen Zufall und speichert genau einmal am Ende. Ohne S.ber (Testgelände, Schießstand, Zeitraffer, Entwicklerläufe) tut es nichts.
   S.wer = Name dessen, was gerade handelt; Geschosse und Strahlen übernehmen ihn beim Entstehen (Feld wer). */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, rund = function (n) { return Math.round(n * 10) / 10; };

  /* Beginn: Ausrüstung und Geld festhalten */
  sys.berichtStart = function () {
    const S = G.S, id = S.shipId, ship = SP.save.ships[id];
    const P = SP.pruefstand;
    if (S.test || S.endlos || (SP.saveReadonly && !P.an()) || (sys.auto() && !sys.berichtZwang)) return;   // Etappen des Endlosmodus werden noch nicht mitgeschrieben
    const geraete = [], e = SP.energieBilanz(S.st, S.weapons);
    SP.EQ_KINDS.forEach(function (k) { (ship.fit[k] || []).forEach(function (x) { if (x) geraete.push(x); }); });
    S.ber = { geld: SP.save.credits, waffen: SP.save.slots.map(function (k, i) { return i < SP.SHIPS[id].slots || (i === SP.CO_SLOT && SP.hasCopilot()) ? k || null : null; }), kuehler: SP.wcoolOf(id),
      stufen: SP.ATTRS.map(function (a) { return Math.floor(SP.attrPoints(id, a.id) / SP.ATTR_PTS); }), geraete: geraete,
      wdh: SP.save.completed[SP.missionVon(S.idx).id] ? 1 : 0, max: [Math.round(S.st.hull), Math.round(S.st.shield)], strom: [e.ertrag].concat(SP.STROM.map(function (k) { return e.teile[k] || 0; })).map(rund),
      treffer: 0, huelle: 0, schild: 0, wer: {}, durch: '', minuten: [], heiss: 0, heissN: 0, warHeiss: false, tief: 0, leer: 0, unten: 1, rest: 1, boss: null, bossT: 0,
      zeit: 0, weg: 0, feuer: 0, skill: 0, bilder: 0, bildMs: 0, fensterN: 0, fensterMs: 0, bildTief: 0 };
  };
  /* Treffer am Schiff: schild und huelle sind schon verloren */
  sys.berichtTreffer = function (src, schild, huelle) {
    const S = G.S, b = S.ber, q = src && (src.wer || (src.def && src.def.name) || (src.src && src.src.def && src.src.def.name)) || S.wer || 'Environment', m = Math.floor(S.t / 60);
    const w = b.wer[q] || (b.wer[q] = [0, 0]);
    w[0]++; w[1] += schild + huelle; b.durch = q; b.treffer++; b.schild += schild; b.huelle += huelle;
    while (b.minuten.length <= m) b.minuten.push(0);
    b.minuten[m] += schild + huelle;
  };
  sys.berichtSchritt = function (dt) {
    const S = G.S, b = S.ber, p = S.p, boss = S.boss || S.guard;
    if (S.over) return;
    if (p.overheat) { b.heiss += dt; if (!b.warHeiss) b.heissN++; }
    b.warHeiss = p.overheat;
    const q = p.energy / S.st.energyCap, v = S.st.speed * 0.15; let an = 0;
    if (q < b.unten) b.unten = q;
    b.rest = Math.min(b.rest, (p.hull + p.shield) / (S.st.hull + S.maxShield));
    b.zeit += dt; if (p.vx * p.vx + p.vy * p.vy > v * v) b.weg += dt;
    if (!p.overheat && !(p.aus > 0)) { for (const w of S.weapons) if (w.on) an++; if (an) b.feuer += dt * an / S.weapons.length; }
    if (q < 0.3) { b.tief += dt; if (p.aus > 0) b.leer += dt; }
    if (boss) { b.boss = boss; b.bossT += dt; }
  };
  /* Bild der Bildschleife: abstand = ms seit dem letzten. Tiefstwert über Fenster von einer Sekunde, damit ein einzelner Ruckler nicht zählt. */
  sys.berichtBild = function (abstand) {
    const b = G.S.ber; if (abstand > 1000) return;   // Tabwechsel
    b.bilder++; b.bildMs += abstand; b.fensterN++; b.fensterMs += abstand;
    if (b.fensterMs >= 1000) { const f = 1000 * b.fensterN / b.fensterMs; if (!b.bildTief || f < b.bildTief) b.bildTief = f; b.fensterN = b.fensterMs = 0; }
  };
  /* Ende: aus = 'sieg' | 'etappe' | 'verloren' | 'abbruch', lohn = Abrechnung der Mission (Prämie). Ein Abbruch in den ersten Sekunden ohne Treffer zählt nicht als Versuch. */
  sys.berichtEnde = function (aus, lohn) {
    const S = G.S, b = S && S.ber;
    if (!b) return;
    S.ber = null;
    if (aus === 'abbruch' && S.over === 'lose') aus = 'verloren';   // schon zerstört, vor dem Ergebnis verlassen
    if (aus === 'abbruch' && S.t < 5 && !b.treffer) return;
    const mess = sys.mEnde(b, lohn);
    const v = { spiel: SP.bericht.stand, m: S.idx + 1, e: S.stage + 1, von: S.stages, aus: aus, t: Math.round(S.t), kills: S.kills, welle: [S.qi, S.queue.length] };
    if (b.boss) v.boss = [b.boss.def.name, Math.round(b.bossT), S.boss || S.guard ? Math.max(1, Math.round(100 * b.boss.hp / b.boss.maxhp)) : 0];
    Object.assign(v, { schiff: S.shipId, waffen: b.waffen, kuehler: b.kuehler, stufen: b.stufen, geraete: b.geraete, max: b.max, strom: b.strom, treffer: b.treffer, huelle: Math.round(b.huelle), schild: Math.round(b.schild),
      wer: Object.keys(b.wer).sort(function (x, y) { return b.wer[y][1] - b.wer[x][1]; }).slice(0, 3).map(function (k) { return [k, b.wer[k][0], Math.round(b.wer[k][1])]; }) });
    if (aus === 'verloren') { v.durch = b.durch; v.art = b.art; }
    Object.assign(v, { minuten: b.minuten.map(Math.round), heiss: [rund(b.heiss), b.heissN], energie: [rund(b.tief), rund(b.leer), Math.round(100 * b.unten)], rest: aus === 'verloren' ? 0 : Math.round(100 * b.rest), tun: [Math.round(100 * b.weg / (b.zeit || 1)), Math.round(100 * b.feuer / (b.zeit || 1))], skill: b.skill, geld: [b.geld, SP.save.credits] });
    if (!v.spiel) delete v.spiel;
    if (b.wdh) v.wdh = 1;
    if (S.saat) v.saat = S.saat;
    v.welt = b.welt; v.mess = mess; v.kopf = SP.flugblatt.kopf(b.bau);
    if (b.bilder) v.bild = [Math.round(1000 * b.bilder / b.bildMs), Math.round(b.bildTief), window.innerWidth, window.innerHeight];
    const P = SP.pruefstand;
    if (P.an()) { v.pruefstand = 1; if (P.jetzt().boss) v.direkt = 1; delete v.geld; }
    else { const k = SP.bericht.kaeufe(true); if (k) v.kauf = k; }
    S.letzter = v;   // für das Ergebnisfenster des Prüfstands
    if (S.schl && !S.L.konzept) { v.sonder = 1; return; }   // Schleichflug als Probe: nur zum Kopieren, zählt nicht zu den Versuchen einer Mission
    if (sys.auto()) return;   // Messpilot: liest S.letzter
    if (SP.szenario.flug(v)) return;   // geliehenes Szenario: eigener Eintrag samt Urteil (js/model/szenarien.js)
    if (!P.an() || P.schreibt()) SP.bericht.neu(v);
  };
})();
