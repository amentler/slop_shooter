/* Auswerter für Spielstände (tools\bericht.ps1): rechnet mit den Daten und Regeln des Spiels, zeichnet und speichert nichts.
   Eingabe window.STAND = Text des Spielstands oder kopierte Flugberichte (js/model/flugblatt.js) als Base64 (UTF-8). Ausgabe: lesbarer Text in #out.
   Versuche stehen im Feld bericht.versuche (Aufbau: js/model/bericht.js); ohne das Feld entfällt dieser Teil, ebenso bei
   szenarien.eintraege (geflogene Szenarien mit Urteil, js/model/szenarien.js). */
(function () {
  'use strict';
  const SP = window.SP, out = [];
  const zeile = function (s) { out.push(s || ''); };
  const kopf = function (s) { zeile(); zeile(s); zeile(new Array(s.length + 1).join('-')); };
  const z = function (n, k) { return isFinite(n) ? (+n).toFixed(k || 0).replace('.', ',') : '∞'; };
  const geld = function (n) { return String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  const zeit = function (s) { s = Math.round(+s || 0); return s >= 3600 ? Math.floor(s / 3600) + ' h ' + Math.floor(s % 3600 / 60) + ' min' : Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
  const pct = function (a, b) { return b > 0 ? Math.round(100 * a / b) + ' %' : '–'; };
  const L = function (v) { return Array.isArray(v) ? v : []; };
  const satz = function (n, eins, viele) { return n + ' ' + (n === 1 ? eins : viele); };

  /* Der Text kommt aus der Zwischenablage oder einer Nachricht: alles vor der ersten und nach der letzten Klammer fällt weg. */
  function lesen(t) {
    t = t.replace(/[\u200b\u200e\u200f\ufeff]/g, '').replace(/\u00a0/g, ' ');
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0) throw new Error('Kein Spielstand gefunden: Der Text enthält keine geschweifte Klammer.');
    const k = t.slice(a, b + 1);
    try { return JSON.parse(k); } catch (e) { /* zweiter Versuch unten */ }
    try { return JSON.parse(k.replace(/[\u201c\u201d\u201e]/g, '"').replace(/[\r\n]+/g, '')); } catch (e) { throw new Error('Der Text ist unvollständig oder verändert (' + e.message + '). Länge ' + t.length + ' Zeichen, Ende: ' + JSON.stringify(t.slice(-60))); }
  }
  const waffe = function (k) {
    const p = SP.parseKey(k); if (!p) return String(k);
    return SP.MODULES[p.id].name + ' ' + p.lvl + (p.rate ? ' +' + p.rate + ' Feuerrate' + (p.soll < p.rate ? ' (gestellt ' + p.soll + ')' : '') : '') + (p.crit ? ' +' + p.crit + ' Krit' : '') + (p.v ? ' veredelt' + SP.vName(p.v) : '');
  };
  const geraet = function (k) { const p = SP.parseGear(k); return p ? SP.ITEMS[p.id].name + ' ' + p.lvl + SP.vName(p.v) : String(k); };
  const mission = function (nr) { const l = SP.LEVELS[nr - 1]; return l ? nr + ' ' + l.name : String(nr); };

  /* Werte einer Ausrüstung. keys: Belegung samt Kanzel im letzten Eintrag; die Schiffsdaten stehen in SP.save.ships[id]. */
  function werte(id, keys) {
    const st = SP.shipStats(id), co = SP.fitCount(id, 'copilot') > 0 ? keys[SP.CO_SLOT] : null;
    const w = SP.loadout(keys.slice(0, SP.SHIPS[id].slots), st, co, SP.wcoolOf(id), id), sum = function (f) { return w.reduce(function (n, x) { return n + x[f]; }, 0); };
    const h = SP.heatInfo(w, st), e = SP.energieBilanz(st, w), netto = e.differenz + st.drawShield;   // netto: ohne ladenden Schild
    const anteil = h.gen > 0 ? Math.min(1, st.cool / h.gen) : 1;   // so viel der Zeit kann gefeuert werden, wenn Hitze und Kühlung sich auf Dauer ausgleichen
    return { st: st, w: w, dps: sum('dps'), heiss: h.gen, secs: h.secs, anteil: anteil, echt: sum('dps') * anteil, waffen: sum('draw'), energie: e, netto: netto, leer: netto < 0 ? st.energyCap / -netto : Infinity,
      leerSchild: e.leerNach };
  }
  function ausbau(id) { return SP.ATTRS.map(function (a) { return a.name + ' ' + Math.floor(SP.attrPoints(id, a.id) / SP.ATTR_PTS); }).join(', ') + ' (von ' + SP.attrMax(id, 'hull') + ')'; }
  function einbauten(id) {
    const f = SP.save.ships[id].fit, l = [];
    Object.keys(f).forEach(function (k) {
      if (k === 'wcool') return;
      const da = f[k].filter(Boolean), frei = f[k].length - da.length;
      if (f[k].length) l.push(SP.GEAR_KINDS[k].kurz + ': ' + (da.map(geraet).join(', ') || 'leer') + (da.length && frei ? ' (' + frei + ' frei)' : ''));
    });
    return l.join(' | ');
  }
  /* Hitze gegen Kühlung für jeden Teil der Bewaffnung: bis drei Waffen alle Kombinationen, darüber einzeln, alle bis auf eine und alle. */
  function saetze(id, keys) {
    const da = []; keys.forEach(function (k, i) { if (k && SP.parseKey(k) && (i < SP.SHIPS[id].slots || (i === SP.CO_SLOT && SP.fitCount(id, 'copilot') > 0))) da.push(i); });
    if (!da.length) return;
    const l = [];
    for (let m = 1; m < 1 << da.length; m++) { const t = da.filter(function (x, j) { return m >> j & 1; }); if (da.length < 4 || t.length === 1 || t.length >= da.length - 1) l.push(t); }
    l.sort(function (a, b) { return a.length - b.length; });
    zeile('Bei Dauerfeuer:');
    tabelle(['  Waffensatz', 'Schaden/s', 'Hitze/s', 'Kühlung/s', 'überhitzt nach', 'Feueranteil', 'Schaden/s mit Hitze', 'Energie/s'], l.map(function (t) {
      const r = werte(id, keys.map(function (k, i) { return t.indexOf(i) < 0 ? null : k; }));
      return ['  ' + (t.length === da.length && t.length > 1 ? 'alle' : t.map(function (i) { return SP.MODULES[SP.parseKey(keys[i]).id].name; }).join(' + ')), z(r.dps), z(r.heiss, 1), z(r.st.cool, 1),
        isFinite(r.secs) ? z(r.secs, 1) + ' s' : 'nie', z(r.anteil * 100) + ' %', z(r.echt), z(r.waffen, 1)];
    }));
  }
  function schiff(id, keys) {
    const r = werte(id, keys), st = r.st, dauer = function (s) { return isFinite(s) ? 'nach ' + z(s, 1) + ' s' : 'nie'; };
    zeile('Geräte:   ' + einbauten(id));
    zeile('Ausbau:   ' + ausbau(id));
    r.w.forEach(function (w) {
      zeile('  ' + (w.co ? 'Kanzel' : w.art) + ': ' + waffe(w.key) + '  Schaden/s ' + z(w.dps) + '  Hitze/s ' + z(w.heat, 1) + '  Energie/s ' + z(w.draw, 1) + (w.cut ? '  (Waffenkühler −' + z(w.cut * 100) + ' % Hitze)' : ''));
    });
    zeile('Hülle ' + z(st.hull) + '  Schild ' + z(st.shield) + ' (+' + z(st.regen, 1) + '/s nach ' + z(st.sDelay, 1) + ' s)  Tempo ' + z(st.speed) + (st.repair ? '  Reparatur ' + z(st.repair, 1) + '/s' : ''));
    zeile('Energie:  Ertrag ' + z(st.energyGen, 1) + '/s gegen Höchstverbrauch ' + z(r.energie.hoechst, 1) + '/s (' + SP.STROM.filter(function (k) { return r.energie.teile[k] > 0; }).map(function (k) { return TEILE[k] + ' ' + z(r.energie.teile[k], 1); }).join(', ') + ')');
    zeile('          Speicher ' + z(st.energyCap) + ' leer bei Dauerfeuer und vollem Schub: ' + dauer(r.leer) + ', wenn dazu der Schild lädt: ' + dauer(r.leerSchild));
    saetze(id, keys);
  }

  /* ---------- Versuche ---------- */
  const AUS = { sieg: 'Sieg', etappe: 'Etappe', verloren: 'verloren', abbruch: 'Abbruch' };
  /* Ausrüstung eines Versuchs nachrechnen: das Schiff im geladenen Stand (nur im Speicher) für die Rechnung ersetzen. */
  function werteVersuch(v) {
    if (!SP.has(SP.SHIPS, v.schiff)) return null;
    const alt = SP.save.ships[v.schiff];
    try {
      SP.newShip(v.schiff);
      const s = SP.save.ships[v.schiff], n = {};
      SP.ATTRS.forEach(function (a, i) { s.attrs[a.id] = (+L(v.stufen)[i] || 0) * SP.ATTR_PTS; });
      L(v.geraete).forEach(function (k) { const p = SP.parseGear(k); if (!p) return; const a = p.d.art; n[a] = (n[a] || 0) + 1; if (n[a] <= s.fit[a].length) s.fit[a][n[a] - 1] = k; });
      L(v.kuehler).forEach(function (l, i) { if (l > 0 && i < s.fit.wcool.length) s.fit.wcool[i] = SP.gearKey('wkuehler', l); });
      return werte(v.schiff, L(v.waffen));
    } catch (e) { return null; } finally { if (alt) SP.save.ships[v.schiff] = alt; else delete SP.save.ships[v.schiff]; }
  }
  /* Fassungen vom 24.12.2026 hatten einen Fehler: War das erste Bild 0 ms lang, schossen Geschosswaffen den ganzen Flug nicht. Solche Flüge
     melden keine Hitze und einen immer vollen Speicher. Das kann auch ein schwach bewaffnetes Startschiff, deshalb zählt zusätzlich, dass kaum
     ein erschienener Gegner fiel (unter einem Fünftel) und der Boss fast unversehrt blieb. */
  const ausfall = function (v) {
    const h = L(v.heiss), e = L(v.energie), da = +L(v.welle)[0] || 0, b = L(v.boss);
    return v.aus !== 'sieg' && v.aus !== 'etappe' && h[0] === 0 && h[1] === 0 && e[0] === 0 && e[1] === 0 && e[2] === 100 && (+v.kills || 0) < Math.max(1, da * 0.2) && !(b.length && b[2] < 90);
  };
  const proMin = function (n, t) { return t > 0 ? n * 60 / t : 0; };
  function tabelle(kopfz, zeilen) {
    const b = kopfz.map(function (k, i) { return Math.max.apply(null, [k.length].concat(zeilen.map(function (r) { return String(r[i]).length; }))); });
    [kopfz].concat(zeilen).forEach(function (r) { zeile(r.map(function (c, i) { return String(c).padEnd(b[i]); }).join('  ').replace(/\s+$/, '')); });
  }
  function versuche(l) {
    const letzte = {};
    kopf('Verlauf (ältester zuerst)');
    tabelle(['Nr', 'Mission.Etappe', 'Ausgang', 'Zeit', 'Schiff', 'Geld vorher > nachher', 'Schaden/s mit Hitze', 'überhitzt', 'Energie <30 %', 'leer', 'Treffer/min', 'Verlust/min'], l.map(function (v, i) {
      const r = werteVersuch(v), S = SP.SHIPS[v.schiff], P = v.pruefstand, g = L(v.geld), h = L(v.heiss), e = L(v.energie);
      return [i + 1, v.m + '.' + v.e + (v.von > 1 ? '/' + v.von : '') + (P ? ' Prüfstand' : ''), ausfall(v) ? 'UNGÜLTIG' : AUS[v.aus] || v.aus, zeit(v.t), S ? S.name : v.schiff, P ? '–' : geld(g[0]) + ' > ' + geld(g[1]), r ? z(r.echt) : '–',
        pct(h[0], v.t) + ' (' + (h[1] || 0) + '×)', pct(e[0], v.t), pct(e[1], v.t), z(proMin(v.treffer, v.t), 1), z(proMin((+v.huelle || 0) + (+v.schild || 0), v.t)) + (r ? ' (' + pct(proMin((+v.huelle || 0) + (+v.schild || 0), v.t), r.st.hull + r.st.shield) + ')' : '')];
    }));
    zeile('Verlust = Hülle und Schild zusammen, in Klammern gemessen an Hülle + Schild des Schiffs.');

    const nichts = l.filter(ausfall).length; if (nichts) zeile('UNGÜLTIG = Schussausfall durch einen behobenen Fehler (nicht mitgerechnet): ' + satz(nichts, 'Flug', 'Flüge') + '.');

    kopf('Je Mission (ohne Prüfstand)');
    const M = {}; l.forEach(function (v) { if (v.pruefstand || ausfall(v)) return; const m = M[v.m] || (M[v.m] = { n: 0, sieg: 0, etappe: 0, verloren: 0, abbruch: 0, t: 0, h: 0, e: 0, wer: {} }); m.n++; if (v.aus in m) m[v.aus]++; m.t += +v.t || 0; m.h += +L(v.heiss)[0] || 0; m.e += +L(v.energie)[1] || 0;
      if (v.aus === 'verloren' && v.durch) m.wer[v.durch] = (m.wer[v.durch] || 0) + 1; });
    tabelle(['Mission', 'Flüge', 'Siege', 'Etappen', 'verloren', 'Abbrüche', 'Zeit', 'überhitzt', 'Energie leer', 'gescheitert an'], Object.keys(M).sort(function (a, b) { return a - b; }).map(function (k) {
      const m = M[k]; return [mission(+k), m.n, m.sieg, m.etappe, m.verloren, m.abbruch, zeit(m.t), pct(m.h, m.t), pct(m.e, m.t), Object.keys(m.wer).sort(function (a, b) { return m.wer[b] - m.wer[a]; }).map(function (w) { return w + (m.wer[w] > 1 ? ' ' + m.wer[w] + '×' : ''); }).join(', ') || '–'];
    }));

    kopf('Versuche einzeln');
    l.forEach(function (v, i) {
      const r = werteVersuch(v), b = v.boss, wo = v.aus === 'verloren' || v.aus === 'abbruch' ? (b && b[2] > 0 ? ' bei ' + b[0] : ' in den Wellen' + (L(v.welle)[1] ? ' (' + pct(v.welle[0], v.welle[1]) + ' der Gegner erschienen)' : '')) + ' nach ' + zeit(v.t) : ' in ' + zeit(v.t);
      zeile((i + 1) + '. ' + (ausfall(v) ? 'UNGÜLTIG (Schussausfall) ' : '') + (v.pruefstand ? 'PRÜFSTAND' + (v.direkt ? ' (direkt zum Boss)' : '') + ' ' : '') + 'Mission ' + mission(v.m) + ', Etappe ' + v.e + ' von ' + v.von + ': ' + (AUS[v.aus] || v.aus) + wo + (v.durch ? ', letzter Treffer: ' + v.durch : '') + ', ' + satz(+v.kills || 0, 'Abschuss', 'Abschüsse') + (v.spiel ? '  [Spiel vom ' + v.spiel + ']' : ''));
      if (b) zeile('   ' + (v.e < v.von ? 'Wächter ' : 'Boss ') + b[0] + ': ' + zeit(b[1]) + (b[2] > 0 ? ', hatte noch ' + b[2] + ' % Leben' : ', besiegt'));
      const aus = JSON.stringify([v.schiff, v.waffen, v.kuehler, v.stufen, v.geraete]);
      if (letzte.aus !== aus) {
        zeile('   ' + (SP.SHIPS[v.schiff] || {}).name + ': ' + (L(v.waffen).map(function (k, j) { return k ? waffe(k) + (L(v.kuehler)[j] ? ' (Kühler ' + v.kuehler[j] + ')' : '') : null; }).filter(Boolean).join(', ') || 'ohne Waffen') + '; Geräte: ' + (L(v.geraete).map(geraet).join(', ') || 'keine'));
        zeile('   Ausbau: ' + (SP.ATTRS.map(function (a, j) { return L(v.stufen)[j] ? a.name + ' ' + v.stufen[j] : null; }).filter(Boolean).join(', ') || 'keiner') + (r ? '; überhitzt bei Dauerfeuer ' + (isFinite(r.secs) ? 'nach ' + z(r.secs, 1) + ' s' : 'nie') + ', Energie leer ' + (isFinite(r.leer) ? 'nach ' + z(r.leer) + ' s' : 'nie') : ''));
      } else zeile('   Ausrüstung wie zuvor');
      letzte.aus = aus;
      zeile('   ' + satz(+v.treffer || 0, 'Treffer', 'Treffer') + ', Hülle −' + z(v.huelle) + ', Schild −' + z(v.schild) + (L(v.wer).length ? '; durch ' + v.wer.map(function (w) { return w[0] + ' ' + z(w[2]) + ' (' + w[1] + '×' + (L(v.max)[0] ? ', ' + pct(w[2], v.max[0]) + ' der Hülle' : '') + ')'; }).join(', ') : ''));
      if (L(v.minuten).length) zeile('   Verlust je Flugminute: ' + v.minuten.map(function (n) { return z(n); }).join(' | '));
      zeile('   überhitzt ' + z(L(v.heiss)[0]) + ' s (' + pct(L(v.heiss)[0], v.t) + ' der Zeit, ' + (L(v.heiss)[1] || 0) + '×), Energie unter 30 %: ' + z(L(v.energie)[0]) + ' s, leer: ' + z(L(v.energie)[1]) + ' s (' + pct(L(v.energie)[1], v.t) + ')' + (L(v.energie).length > 2 ? ', tiefster Stand ' + v.energie[2] + ' %' : '') + (v.pruefstand ? '' : ', Geld ' + geld(L(v.geld)[0]) + ' > ' + geld(L(v.geld)[1])));
      if (L(v.strom).length) zeile('   Strom: Ertrag ' + z(v.strom[0], 1) + '/s, Höchstverbrauch ' + z(v.strom.slice(1).reduce(function (n, x) { return n + (+x || 0); }, 0), 1) + '/s (' + SP.STROM.map(function (k, j) { return v.strom[j + 1] > 0 ? TEILE[k] + ' ' + z(v.strom[j + 1], 1) : null; }).filter(Boolean).join(', ') + ')');
      if (L(v.tun).length) zeile('   in Bewegung ' + v.tun[0] + ' % der Zeit, Dauerfeuer ' + v.tun[1] + ' %, Fähigkeit ' + (v.skill || 0) + '×' + (v.wdh ? ', Wiederholung einer geschafften Mission (Ertrag ' + geld(L(v.geld)[1] - L(v.geld)[0]) + ')' : ''));
      if (L(v.kauf).length) zeile('   davor gekauft für ' + geld(v.kauf[0]) + ': ' + v.kauf[1]);
      if (L(v.bild).length) zeile('   Bilder/s ' + v.bild[0] + ', schlechteste Sekunde ' + v.bild[1] + ', Bild ' + v.bild[2] + ' × ' + v.bild[3]);
    });
  }

  /* Selbst geflogene Szenarien mit Urteil (js/model/szenarien.js), gegen die Zielwerte des Messpiloten */
  function szenarien(l) {
    kopf('Szenarien (Entwicklermodus)');
    const letzt = {}; l.forEach(function (x) { if (x.urteil) letzt[x.sz] = x.urteil; });
    const n = function (u) { return Object.keys(letzt).filter(function (k) { return letzt[k] === u; }).length; }, U = SP.szenario.URTEILE;
    zeile('Beurteilt: ' + Object.keys(letzt).length + ' von ' + SP.SZENARIEN.length + ' (' + Object.keys(U).map(function (u) { return U[u] + ' ' + n(u); }).join(', ') + '; bei mehreren zählt das letzte)');
    tabelle(['Szenario', 'Name', 'geflogen', 'Urteil', 'Ausgang', 'Niederlagen', 'Ziel Versuche', 'Treffer/min', 'Ziel', 'tiefster Einbruch', 'Ziel', 'Boss', 'Ziel', 'überhitzt'], l.map(function (x) {
      const s = SP.szenario.von(x.sz), F = x.fluege, sum = function (f) { return F.reduce(function (a, v) { return a + (+f(v) || 0); }, 0); }, t = sum(function (v) { return v.t; }), Z = s ? s.ziel : {}, ziel = function (a) { return a ? z(a[0], a[0] % 1 ? 1 : 0) + '–' + z(a[1], a[1] % 1 ? 1 : 0) : '–'; };
      const gut = F.filter(function (v) { return v.aus === 'sieg' || v.aus === 'etappe'; }), boss = F.filter(function (v) { return v.e === v.von && L(v.boss).length; }).pop(), ende = F[F.length - 1] || {};
      return [x.sz, s ? s.name : 'unbekannt', x.teil === 'boss' ? 'Bossetappe' : 'Mission', U[x.urteil] || 'offen', (AUS[ende.aus] || ende.aus || '–') + (ende.aus !== 'sieg' && ende.e ? ' in Etappe ' + ende.e : ''), F.filter(function (v) { return v.aus === 'verloren'; }).length + (x.mehr ? ' (' + x.mehr + ' ältere Flüge fehlen)' : ''), x.teil === 'boss' ? '–' : ziel(Z.versuche),
        z(proMin(sum(function (v) { return v.treffer; }), t), 1), ziel(Z.treffer), gut.length ? z(Math.max.apply(null, gut.map(function (v) { return 100 - (+v.rest || 0); }))) + ' %' : '–', ziel(Z.verlust), boss ? boss.boss[1] + ' s' + (boss.boss[2] ? ', noch ' + boss.boss[2] + ' %' : '') : '–', ziel(Z.boss), pct(sum(function (v) { return L(v.heiss)[0]; }), t)];
    }));
    zeile();
    l.forEach(function (x, i) {
      zeile((i + 1) + '. ' + x.sz + ': ' + (U[x.urteil] || 'ohne Urteil'));
      x.fluege.forEach(function (v) {
        const hp = L(v.max)[0] + L(v.max)[1];
        zeile('   Etappe ' + v.e + ' von ' + v.von + (v.direkt ? ' (direkt zum Boss)' : '') + ': ' + (AUS[v.aus] || v.aus) + ' in ' + zeit(v.t) + ', ' + satz(+v.treffer || 0, 'Treffer', 'Treffer') + ', Hülle −' + z(v.huelle) + ', Schild −' + z(v.schild) + ' (' + pct((+v.huelle || 0) + (+v.schild || 0), hp) + '), tiefster Stand ' + z(v.rest) + ' %' +
          (L(v.boss).length ? ', ' + v.boss[0] + ' ' + v.boss[1] + ' s' + (v.boss[2] ? ' (noch ' + v.boss[2] + ' %)' : '') : '') + (L(v.wer).length ? '; durch ' + v.wer.map(function (w) { return w[0] + ' ' + z(w[2]) + ' (' + w[1] + '×)'; }).join(', ') : '') + '; überhitzt ' + z(L(v.heiss)[0]) + ' s, Energie leer ' + z(L(v.energie)[1]) + ' s');
      });
    });
  }

  const TEILE = { antrieb: 'Antrieb', schild: 'Schild beim Laden', kuehlung: 'Kühlung samt Waffenkühlern', magnet: 'Magnet', reparatur: 'Reparatur', copilot: 'Co-Pilot', waffen: 'Waffen' };

  /* ---------- Kopierte Flugberichte (js/model/flugblatt.js), Vergleich mit dem Messpiloten (window.PILOT = szenarien-pilot.json) ---------- */
  const FB = SP.flugblatt, WERTE = [   // Name, Feld, Nachkommastellen, Zielwert des Szenarios
    ['Versuche', 'versuche', 1, 'versuche'], ['Dauer s', 't'], ['bis zum Boss s', 'bis'], ['Boss s', 'boss', 0, 'boss'], ['Wächter s', 'waechter', 0], ['Gegner zerstört %', 'zerstoertProzent'], ['entkommen', 'raus'], ['Geld gesammelt', 'geld'], ['Geld verpasst', 'verpasst'], ['  davon Entkommene', 'rausGeld'], ['  davon liegen gelassen', 'liegen'],
    ['Geld gesammelt %', 'geldProzent'], ['Funde', 'funde'], ['Schaden verursacht', 'schaden'], ['  am Boss', 'bossSchaden'], ['Schaden/s mit Ziel', 'dps'], ['Trefferquote %', 'quote'], ['Dauerfeuer %', 'feuer'], ['Treffer', 'treffer'], ['Treffer je Minute', 'trefferMin', 1, 'treffer'], ['Schaden erlitten % Gesundheit', 'verlust'],
    ['Hülle verloren', 'huelle'], ['Schild verloren', 'schild'], ['größter Treffer', 'groesster'], ['tiefster Stand %', 'tief', 0, 'verlust'], ['  beim Boss %', 'tiefBoss'], ['unter 50 % s', 'unter50', 1], ['unter 25 % s', 'unter25', 1], ['Streifschüsse', 'streif'], ['knapp vorbei', 'nah'], ['überhitzt s', 'heiss', 1], ['Hitze im Mittel %', 'hitze'], ['Energie im Mittel %', 'energie'], ['Energie leer s', 'leer', 1], ['Fähigkeit', 'skill'], ['in Bewegung %', 'bewegt']];
  /* Jeder Bericht beginnt mit seiner Titelzeile. Chats machen aus geraden Anführungszeichen gern typografische und brechen Zeilen um. */
  function berichte(t) {
    return t.split(/BLASTAGEDDON (?:FLUGBERICHT|FLIGHT REPORT)/).slice(1).map(function (s) {
      let D = FB.lesen(s)[0]; const i = s.indexOf('DATEN {'), n = s.match(/\n(?:Notiz|Note): (.*)/), k = i < 0 ? '' : s.slice(i + 6, s.lastIndexOf('}') + 1);
      if (!D && k) try { D = JSON.parse(k.replace(/[\u201c\u201d\u201e]/g, '"').replace(/[\r\n]+/g, '')); } catch (e) { D = null; }
      if (D && n) D.notiz = n[1];
      return D && Array.isArray(D.fluege) && D.fluege.length ? D : { kaputt: s.trim().split('\n')[0] };
    });
  }
  function vergleich(D) {
    const pilot = window.PILOT && window.PILOT.szenarien || {}, p = D.sz && pilot[D.sz.id], w = FB.werte(D), Z = D.sz && D.sz.ziel || {}, l = D.fluege[D.fluege.length - 1], ganz = D.sz && D.sz.teil !== 'boss' && l.aus === 'sieg' && FB.zuletzt(D).length === l.von;
    if (p) {
      zeile(); zeile('Vergleich mit dem Messpiloten (' + window.PILOT.stand + ', Mittel aus ' + window.PILOT.reihen + ' Reihen, ' + p.siege + ' geschafft)' + (ganz ? '' : ' – nicht die ganze Mission geflogen: Summen sind nicht vergleichbar'));
      if (p.summe !== D.sz.summe) zeile('ACHTUNG: Der Pilot flog eine andere Fassung dieses Szenarios.');
      if (window.PILOT.daten !== (D.kopf || {}).daten) zeile('ACHTUNG: Der Pilot flog mit anderen Spielwerten.');
    }
    tabelle(['Wert', 'Flug'].concat(p ? ['Pilot', 'Unterschied'] : [], D.sz ? ['Ziel'] : []), WERTE.map(function (x) {
      const a = w[x[1]], b = p && p.werte[x[1]], q = x[3] && Z[x[3]], ziel = !q ? '' : x[1] === 'tief' ? z(100 - q[1]) + '–' + z(100 - q[0]) : z(q[0], q[0] % 1 ? 1 : 0) + '–' + z(q[1], q[1] % 1 ? 1 : 0);
      return [x[0], z(a, x[2])].concat(p ? [z(b, x[2]), b ? (a >= b ? '+' : '−') + z(Math.abs(100 * a / b - 100)) + ' %' : '–'] : [], D.sz ? [ziel] : []);
    }));
  }
  function bericht(D) {
    if (D.kaputt !== undefined) { zeile(); zeile('BESCHÄDIGT: Datenzeile nicht lesbar (' + D.kaputt + ')'); return; }
    const l = D.fluege[D.fluege.length - 1], K = D.kopf || {}, s = D.sz && SP.szenario.von(D.sz.id), E = D.einzel || {};
    kopf((D.sz ? 'Szenario ' + D.sz.id + ' ' + D.sz.name + (D.sz.teil === 'boss' ? ' (nur Boss)' : '') : 'Kampagne Mission ' + mission(l.m)) + ', geflogen ' + (K.zeit || '–') + (K.stand ? ', veröffentlicht ' + K.stand : ''));
    if (D.sz && (!s || FB.summe(s) !== D.sz.summe)) zeile('Das Szenario wurde seitdem ' + (s ? 'geändert' : 'entfernt') + ': Es gelten die Angaben im Bericht.');
    if ((K.daten && K.daten !== FB.daten()) || (K.alles && K.alles !== FB.alles())) zeile('Die Spielwerte wurden seitdem geändert (damals ' + K.daten + (K.alles ? '-' + K.alles : '') + ', hier ' + FB.daten() + '-' + FB.alles() + ').');
    zeile('Urteil: ' + (D.urteil ? FB.URTEILE.boss[D.urteil] : 'keins') + Object.keys(FB.EINZEL).map(function (k) { return E[k] ? ' | ' + FB.EINZEL[k] + ': ' + FB.URTEILE[k][E[k]] : ''; }).join('')); if (D.notiz) zeile('Notiz: ' + D.notiz);
    FB.zeilen(D).forEach(function (x) { zeile(x[0] + ': ' + x[1]); });
    vergleich(D);
    zeile(); zeile('Je Abschnitt:');
    const r = []; FB.zuletzt(D).forEach(function (v) { L(v.mess && v.mess.teile).forEach(function (a) { const g = a.ge || {}, S = function (i) { return Object.keys(g).reduce(function (n, k) { return n + g[k][i]; }, 0); }; r.push([v.e + ' ' + a.n, z(a.t, 1), S(0), S(1), geld(a.gl || 0), geld(L(a.mv)[1] + S(5) || S(5)), geld(a.dm + (a.ds || 0)), a.tr || 0, z(a.hu || 0), z(a.sc || 0), z(a.ti[4]), z(a.hz ? a.hz[0] : 0), z(a.en[0]), a.nah || 0]); }); });
    tabelle(['Abschnitt', 'Dauer s', 'zerstört', 'entkommen', 'Geld', 'verpasst', 'Schaden', 'Treffer', 'Hülle −', 'Schild −', 'tiefster Stand %', 'Hitze %', 'Energie %', 'knapp vorbei'], r);
    FB.zuletzt(D).forEach(function (v) {
      const V = v.mess && v.mess.verlauf; if (!V) return; zeile(); zeile('Verlauf Etappe ' + v.e + ' alle ' + V.alle + ' s:');
      ['Hülle %', 'Schild %', 'Hitze %', 'Energie %', 'Gegner', 'Geschosse'].forEach(function (n, i) { zeile('  ' + n.padEnd(10) + L(V.w[i]).map(function (x) { return String(x).padStart(4); }).join('')); });
    });
    const kurz = D.fluege.filter(function (v) { return v.kurz; }); if (kurz.length) { zeile(); zeile('Frühere Versuche: ' + kurz.map(function (v) { return 'Etappe ' + v.e + ' ' + (AUS[v.aus] || v.aus) + ' nach ' + zeit(v.t) + (v.durch ? ' durch ' + v.durch : ''); }).join('; ')); }
  }

  function haupt() {
    const bytes = Uint8Array.from(atob(window.STAND), function (c) { return c.charCodeAt(0); }), roh = new TextDecoder('utf-8').decode(bytes);
    if (/BLASTAGEDDON (?:FLUGBERICHT|FLIGHT REPORT)/.test(roh)) {   // kopierter Bericht statt Spielstand
      const l = berichte(roh); zeile('FLUGBERICHTE ' + SP.META.name + ': ' + l.length);
      l.forEach(bericht); if (l.every(function (D) { return D.kaputt !== undefined; })) throw new Error('Keine Datenzeile lesbar: ' + l.map(function (D) { return D.kaputt; }).join('; '));
      return;
    }
    const o = lesen(roh);
    SP.saveReadonly = true; SP.persist = function () { return true; };
    if (!SP.importSave(JSON.stringify(o))) throw new Error('Das ist kein Spielstand dieses Spiels (Fassung v = ' + JSON.stringify(o.v) + ').');
    const s = SP.save, B = s.bilanz, run = s.run.at, nr = function (id) { return SP.LEVELS.findIndex(function (x) { return String(x.id) === String(id); }) + 1; };

    zeile('SPIELSTAND ' + SP.META.name);
    kopf('Fortschritt');
    zeile('Geld ' + geld(s.credits) + (SP.refunded ? ' (nach Erstattungen beim Laden)' : '') + ', Missionen geschafft: ' + SP.completedCount() + ' von ' + SP.LEVELS.length + ', offen bis Mission ' + s.unlocked + (s.dev ? ', ENTWICKLERMODUS an' : ''));
    zeile('Flugzeit ' + zeit(B.t) + ' in ' + satz(B.fluege, 'Flug', 'Flügen') + ', ' + geld(B.abschuesse) + ' Abschüsse' + (B.teil ? ' (erst später mitgezählt, also zu wenig)' : ''));
    const we = Object.keys(B.waffen).sort(function (a, b) { return B.waffen[b] - B.waffen[a]; }).slice(0, 6);
    if (we.length) zeile('Meistgeflogen: ' + we.map(function (id) { return SP.MODULES[id].name + ' ' + zeit(B.waffen[id]); }).join(', '));
    Object.keys(run).forEach(function (id) { const e = run[id]; if (e.fails || e.st) zeile('Offen: Mission ' + mission(nr(id)) + ', weiter ab Etappe ' + (e.st + 1) + ', ' + satz(e.fails, 'Fehlversuch', 'Fehlversuche') + (String(s.run.live) === id ? ' (Einsatz läuft)' : '')); });
    zeile('Rezepte bekannt: ' + SP.knownRecipes().length);

    kopf('Aktives Schiff: ' + SP.SHIPS[s.ship].name);
    schiff(s.ship, s.slots);
    Object.keys(s.ships).forEach(function (id) {
      if (id === s.ship) return;
      kopf('Weiteres Schiff: ' + SP.SHIPS[id].name);
      schiff(id, L(s.ships[id].slots));
    });

    kopf('Lager');
    const n = function (l, f) { return l.map(function (k) { return f(k) + (typeof this[k] === 'number' && this[k] > 1 ? ' ×' + this[k] : ''); }, this).join(', '); };
    zeile('Waffen (mit eingebauten): ' + (n.call(s.inv, Object.keys(s.inv), waffe) || 'keine'));
    zeile('Geräte (mit eingebauten): ' + (n.call(s.gear, Object.keys(s.gear), geraet) || 'keine'));
    zeile('Freie Aufrüstungen: Feuerrate ' + s.ups.rate + ', Krit ' + s.ups.crit);

    const v = o.bericht && Array.isArray(o.bericht.versuche) ? o.bericht.versuche.filter(function (x) { return x && typeof x === 'object'; }) : [];
    if (v.length) versuche(v);
    else { kopf('Versuche'); zeile('Dieser Spielstand enthält keine aufgezeichneten Versuche (ältere Fassung oder noch nicht geflogen).'); }
    const sz = o.szenarien && Array.isArray(o.szenarien.eintraege) ? o.szenarien.eintraege.filter(function (x) { return x && typeof x.sz === 'string' && Array.isArray(x.fluege); }) : [];
    if (sz.length) szenarien(sz);
  }

  try { haupt(); document.title = 'OK'; } catch (e) { out.length = 0; zeile(e.message); document.title = 'FEHLER'; }
  document.getElementById('out').textContent = out.join('\n');
})();
