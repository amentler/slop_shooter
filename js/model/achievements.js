/* Achievements, Medaillen und Lackierungen im Spielstand (SP.erfolge). Daten: js/data/achievements.js.
   Spielstand root.erfolge (nur im Kampagnenstand, SP.savePart): { v: 1,
     da      { Kennung: 1 } Errungenes; Unbekanntes bleibt stehen (Kennungen aus einer neueren Fassung)
     neu     [Kennung] noch nicht auf der Seite angesehen
     med     { Mission: 1 Bronze | 2 Silber | 3 Gold }, rate { Mission: wenigste Treffer je Minute } nach Kennung der Mission, auch gerade unbekannter
     lauf    { Mission: laufender Durchgang { tr Treffer, t Sekunden, tot Zerstörungen, hz Überhitzungen, e geschaffte Etappen, start, eins: nur Startwaffe, nur eine Waffe } }
     flotte  { Schiff: 1 } Missionen damit gewonnen · lack { Schiff: Lackierung } · titel gewählter Titel oder '' · fremd { Waffe: 1 } vom Entwicklermodus geschenkt, zählt nicht }
   Ältere Spielfassungen kennen das Feld nicht und lassen es beim Speichern weg. Deshalb liegt eine Kopie daneben (SP.ablage('-erfolge')): Fehlt beim Laden
   etwas, kommt es von dort zurück. Nach Zurücksetzen oder Import gehört die Kopie zum neuen Stand; hat eine ältere Fassung zurückgesetzt, verrät es die Zahl der Flüge.
   Gezählt wird nur im echten Spiel: nie mit SP.saveReadonly, im Prüfstand, in Szenarien oder im Selbsttest (dort nur mit E.zwang).
   Belohnt wird genau einmal, in dem Augenblick, in dem eine Kennung in da eingetragen wird. Danach meldet SP.emit('erfolg', { neu: [Achievement], cr, medaille }). */
(function () {
  'use strict';
  const SP = window.SP, has = SP.has, E = SP.erfolge = { zwang: false }, PROBE = /[?&]selftest=/.test(location.search), KENNUNG = /^[a-z][\w-]{0,39}$/i, MAX = 400;
  const objekt = function (o) { return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }, zahl = function (v, max) { return Math.min(max, Math.max(0, +v || 0)); };
  const ganz = function (v, max) { return Math.floor(zahl(v, max)); };
  const NR = {}; SP.ERFOLGE.forEach(function (a) { NR[a.id] = a; });

  /* ---------- Spielstand ---------- */
  const frisch = function () { return { v: 1, da: {}, neu: [], med: {}, rate: {}, lauf: {}, flotte: {}, lack: {}, fremd: {}, titel: '' }; };
  function lesen(o) {
    const r = frisch(); o = objekt(o);
    const karte = function (feld, wert) { const q = objekt(o[feld]); Object.keys(q).filter(function (k) { return KENNUNG.test(k); }).slice(0, MAX).forEach(function (k) { const v = wert(q[k]); if (v !== null) r[feld][k] = v; }); };
    const eins = function (v) { return v ? 1 : null; };
    karte('da', eins); karte('flotte', eins); karte('fremd', eins);
    karte('med', function (v) { return ganz(v, 3) || null; }); karte('rate', function (v) { return typeof v === 'number' ? zahl(v, 999) : null; });
    karte('lack', function (v) { return typeof v === 'string' && KENNUNG.test(v) ? v : null; });
    karte('lauf', function (v) { if (!v || typeof v !== 'object') return null; return { tr: ganz(v.tr, 1e6), t: zahl(v.t, 1e6), tot: ganz(v.tot, 999), hz: ganz(v.hz, 1e6), e: ganz(v.e, 99), start: v.start ? 1 : 0, eins: v.eins ? 1 : 0 }; });
    if (typeof o.titel === 'string' && KENNUNG.test(o.titel)) r.titel = o.titel;
    if (Array.isArray(o.neu)) r.neu = o.neu.filter(function (id, i, l) { return typeof id === 'string' && r.da[id] && l.indexOf(id) === i; }).slice(0, MAX);
    return r;
  }
  SP.savePart('erfolge', { wurzel: true, fresh: function (s) { s.erfolge = frisch(); }, read: function (s, o) { s.erfolge = lesen(o.erfolge); } });
  const stand = function () { return SP.root.erfolge || (SP.root.erfolge = frisch()); };
  E.stand = stand;

  /* Kopie neben dem Spielstand */
  const kopie = SP.ablage('-erfolge'), persist = SP.persist, load = SP.load; let zuletzt = '';
  SP.persist = function () {
    const ok = persist();   // nicht gespeichert: auch keine Kopie, sonst weiß sie mehr als der Stand
    if (ok && !SP.saveReadonly) try { const t = JSON.stringify({ n: SP.root.bilanz.fluege, e: stand() }); if (t !== zuletzt) { kopie.schreiben(t); zuletzt = t; } } catch (e) { /* Speicher voll oder gesperrt: Der Spielstand selbst hat alles */ }
    return ok;
  };
  SP.load = function () {
    load(); zuletzt = '';
    try {
      const o = objekt(JSON.parse(kopie.lesen())); if (+o.n <= SP.root.bilanz.fluege) E.dazu(o.e);
    } catch (e) { /* keine oder unlesbare Kopie */ }
  };
  /* Ergänzt den Stand um das Errungene aus o, ohne etwas auszuzahlen; das Bessere gilt. Auch beim Zurückholen einer Sicherung (js/model/kampagne.js). */
  E.dazu = function (o) {
    const k = lesen(o), s = stand();
    ['da', 'flotte', 'fremd'].forEach(function (f) { Object.assign(s[f], k[f]); });
    ['lack', 'lauf'].forEach(function (f) { s[f] = Object.assign({}, k[f], s[f]); });
    s.titel = s.titel || k.titel;
    Object.keys(k.med).forEach(function (m) { s.med[m] = Math.max(s.med[m] || 0, k.med[m]); });
    Object.keys(k.rate).forEach(function (m) { s.rate[m] = has(s.rate, m) ? Math.min(s.rate[m], k.rate[m]) : k.rate[m]; });
  };
  E.kopie = kopie;   // für den Selbsttest

  /* ---------- Was es gibt ---------- */
  const mission = function (id) { return SP.missionen().filter(function (l) { return l.id === id; })[0]; };
  /* Gilt das Achievement in dieser Fassung der Kampagne? */
  E.gilt = function (a) { return !a.m || !!mission(a.m); };
  E.liste = function () { return SP.ERFOLGE.filter(E.gilt); };
  E.hat = function (id) { return !!stand().da[id]; };
  E.text = function (a) { const L = a.m && mission(a.m), b = L && SP.BOSSES[L.boss]; return a.d.replace('{boss}', b ? b.name.replace(/\u00ad/g, '') : 'the boss').replace('{ab}', function () { return ab(a.wo.filter(function (w) { return w[0] === 'stufe'; })[0][2]); }); };
  /* Nummer, ab der jede Mission der Kampagne mindestens diese Stufe hat */
  const ab = function (stufe) { let n = SP.LEVELS.length; while (n > 1 && SP.LEVELS[n - 2].stufe >= stufe) n--; return n; };
  /* Darf gezählt werden? */
  E.aktiv = function () { return (E.zwang || (!PROBE && !SP.saveReadonly)) && !SP.pruefstand.an() && !SP.szenario.an(); };

  let BASIS = null;
  const basis = function () { return BASIS || (BASIS = Object.keys(SP.MODULES).filter(function (id) { const d = SP.MODULES[id]; return !d.from && d.price > 0; })); };
  const besessen = function (s) { const f = s.erfolge.fremd; return Object.keys(s.had || {}).filter(function (id) { return s.had[id] && !f[id]; }); };
  const best = function (s, art, feld) { return s.endlos && s.endlos.best && s.endlos.best[art] ? s.endlos.best[art][feld || 'et'] || 0 : 0; };
  const beide = function (feld) { return function (s) { return [Math.max(best(s, 'schiff', feld), best(s, 'neu', feld))]; }; };   // das Bessere beider Arten
  /* Werte aus dem Kampagnenstand: [jetzt, alle] */
  const WERT = {
    etappe: function (s) { return [Object.keys(s.completed).length || Object.keys(s.run.at).some(function (id) { return s.run.at[id].pz > 0 || s.run.at[id].st > 0; }) ? 1 : 0]; },
    mission: function (s, a) { return [s.completed[a.m] ? 1 : 0]; },
    gold: function (s, a) { return [(a.ziel === 'alle' ? SP.LEVELS : SP.missionen()).filter(function (l) { return E.medaille(l.id) === 3; }).length, SP.LEVELS.length]; },
    waffen: function (s) { const b = basis(); return [besessen(s).filter(function (id) { return b.indexOf(id) < 0 && SP.START_GEAR.indexOf(id + ':1') < 0; }).length]; },
    basis: function (s) { const b = basis(); return [besessen(s).filter(function (id) { return b.indexOf(id) >= 0; }).length, b.length]; },
    teile: function (s) { return [besessen(s).reduce(function (n, id) { const d = SP.MODULES[id]; return Math.max(n, d && d.from ? d.from.length : 1); }, 0)]; },
    stufe: function (s) { return [Object.keys(s.inv).reduce(function (n, k) { const p = SP.parseKey(k); return p && s.inv[k] > 0 && !s.erfolge.fremd[p.id] ? Math.max(n, p.lvl) : n; }, 0)]; },
    beute: function (s) { const b = Object.keys(SP.SIGNATUR); return [b.filter(function (x) { return s.bossw && s.bossw[x] >= 2; }).length, b.length]; },
    schiffe: function (s) { return [Object.keys(s.ships).filter(function (id) { return has(SP.SHIPS, id); }).length]; },
    siegschiffe: function (s) { return [Object.keys(s.erfolge.flotte).length]; },
    staffel: function (s) { return [s.wing || 0, SP.WING_MAX]; },
    endlosSchiff: function (s) { return [best(s, 'schiff')]; }, endlosNeu: function (s) { return [best(s, 'neu')]; }, endlosWeit: beide('et'),
    endlosRein: beide('rein'), endlosTrotz: beide('trotz'),   // weiteste Etappe ohne Niederlage · meiste Niederlagen an einer dann geschafften Etappe (js/model/endlos.js)
    credits: function (s) { return [s.credits]; }
  };
  /* Fortschritt [jetzt, Ziel]; ohne Zahl im Spielstand [0 oder 1, 1] */
  E.fortschritt = function (a) {
    if (!a.stand) return [E.hat(a.id) ? 1 : 0, 1];
    const w = WERT[a.stand](SP.root, a), ziel = a.ziel === 'alle' ? w[1] : a.ziel;
    return [E.hat(a.id) ? ziel : Math.min(w[0], ziel), ziel];
  };

  /* ---------- Vergeben ---------- */
  let flug = null;   // was der letzte (oder laufende) Flug brachte
  /* Trägt ein, was noch fehlt, zahlt aus und meldet. Liefert die neu errungenen. */
  function gib(l, medaille) {
    const s = stand(), neu = l.filter(function (a) { return !s.da[a.id] && E.gilt(a); });
    if (!neu.length && !medaille) return neu;
    let cr = 0; neu.forEach(function (a) { s.da[a.id] = 1; s.neu.push(a.id); cr += a.cr || 0; });
    SP.root.credits = Math.min(SP.ECO.cap, SP.root.credits + cr);
    if (flug && !flug.zu) { flug.neu = flug.neu.concat(neu); if (medaille) flug.medaille = medaille; }
    SP.persist(); grenzen();
    SP.emit('erfolg', { neu: neu, cr: cr, medaille: medaille || null });
    return neu;
  }
  /* Prüft alles, was sich aus dem Spielstand belegen lässt: nach jeder Änderung und beim ersten Laden rückwirkend. */
  E.pruefen = function () {
    if (!E.aktiv()) return [];
    return gib(offen(function (a) { if (!a.stand) return false; const f = E.fortschritt(a); return f[1] > 0 && f[0] >= f[1]; }));
  };
  function offen(f) { const da = stand().da; return SP.ERFOLGE.filter(function (a) { return !da[a.id] && E.gilt(a) && f(a); }); }
  /* Nach Änderungen am Spielstand: erst wenn die laufende Handlung ganz durch ist, damit Preise und Abrechnungen unberührt bleiben */
  let wartet = false;
  SP.on('save', function () {
    if (wartet || !E.aktiv()) return;
    wartet = true; window.setTimeout(function () { wartet = false; if (!SP.game.S) E.flugZu(); if (E.pruefen().length) SP.emit('save'); }, 0);
  });
  const geschenk = SP.act.devGive;
  SP.act.devGive = function (id) { const alt = SP.has(SP.save.had, id), r = geschenk.apply(this, arguments); if (r.ok && !alt && SP.save === SP.root) stand().fremd[id] = 1; return r; };

  /* ---------- Im Flug ---------- */
  const grenze = {};   // Live-Wert -> kleinstes offenes Ziel
  function grenzen() { Object.keys(grenze).forEach(function (k) { delete grenze[k]; }); offen(function (a) { return a.live; }).forEach(function (a) { grenze[a.live] = Math.min(grenze[a.live] || Infinity, a.ziel); }); }
  E.live = function (was, wert) {
    if (!(wert >= grenze[was])) return;
    gib(offen(function (a) { return a.live === was && wert >= a.ziel; }));
  };
  const ART = { '<=': function (a, b) { return a <= b; }, '>=': function (a, b) { return a >= b; }, '<': function (a, b) { return a < b; }, '>': function (a, b) { return a > b; }, '=': function (a, b) { return a === b; } };
  const trifft = function (a, f) { return a.wo.every(function (w) { return f[w[0]] !== undefined && f[w[0]] !== null && ART[w[1]](f[w[0]], w[2]); }); };
  E.trifft = trifft;

  /* Beginn eines Flugs der Mission L ab Etappe st: Die erste Etappe beginnt den Durchgang neu. Ein Durchgang ohne bekannten Anfang (Stand von früher) bringt höchstens Bronze. */
  E.flugStart = function (L, st) {   // ohne L: ein Flug, der nichts mitschreibt; L = 'endlos': Es zählt nur, was der Spielstand danach belegt
    flug = L ? { m: L.id || null, neu: [], medaille: null, zu: false } : null; if (!L || !L.id) return;
    grenzen();
    if (!st) stand().lauf[L.id] = { tr: 0, t: 0, tot: 0, hz: 0, e: 0, start: 1, eins: 1 };
  };
  /* Ende eines Flugs. f = Messwerte aus js/game/achievements.js mit aus: 'sieg' | 'etappe' | 'verloren' | 'abbruch', L, etappe (ab 0), etappen */
  E.flugEnde = function (f) {
    if (!E.aktiv()) return [];
    const s = stand(), id = f.L.id, q = s.lauf[id]; let medaille = null;
    if (q) {
      q.tr += f.treffer; q.t = Math.round((q.t + f.t) * 10) / 10; q.hz += f.heiss; if (!f.nurStart) q.start = 0; if (!f.eine) q.eins = 0;
      if (f.aus === 'verloren') q.tot++; if (f.aus === 'etappe' || f.aus === 'sieg') q.e = q.e === f.etappe ? q.e + 1 : q.e;
    }
    const ganzer = !!q && q.e === f.etappen, m = Object.assign({}, f, { m: id, nurStart: ganzer && q.start ? 1 : 0, eine: ganzer && q.eins ? 1 : 0, heiss: ganzer ? q.hz : null });
    if (f.aus === 'sieg') {
      if (!f.leih) s.flotte[f.schiff] = 1;
      const rate = ganzer && q.t > 0 ? Math.round(600 * q.tr / q.t) / 10 : null, stufe = Math.min(10, Math.max(1, f.stufe)) - 1, M = SP.MEDAILLEN;
      const art = rate === null ? 1 : rate <= M.gold[stufe] && !q.tot ? 3 : rate <= M.silber[stufe] ? 2 : 1, vor = s.med[id] || 0;
      if (rate !== null) s.rate[id] = has(s.rate, id) ? Math.min(s.rate[id], rate) : rate;
      medaille = { m: id, name: f.L.name, art: art, rate: rate, neu: art > vor }; s.med[id] = Math.max(vor, art); delete s.lauf[id];
    }
    const l = offen(function (a) {
      if (!a.flug) return false;
      if (a.flug === 'mission') return f.aus === 'sieg' && trifft(a, m);
      return (a.flug === 'etappe' ? f.aus === 'etappe' || f.aus === 'sieg' : f.aus === a.flug) && trifft(a, f);
    });
    const r = gib(l, medaille).concat(E.pruefen()); E.flugZu(); SP.persist();
    return r;
  };
  E.flugZu = function () { if (flug) flug.zu = true; };   // was ab jetzt dazukommt, gehört nicht mehr zum Flug
  /* Was der letzte Flug brachte, für das Ergebnisfenster: { m, neu: [Achievement], cr, medaille: { m, name, art 1–3, rate, neu } oder null }; ohne Flug null */
  E.letzterFlug = function () { return flug && { m: flug.m, neu: flug.neu.slice(), cr: flug.neu.reduce(function (n, a) { return n + (a.cr || 0); }, 0), medaille: flug.medaille }; };

  /* ---------- Medaillen, Lackierungen, Marke ---------- */
  /* 0 keine, 1 Bronze, 2 Silber, 3 Gold; jede geschaffte Mission hat mindestens Bronze */
  E.medaille = function (id) { return Math.max(stand().med[id] || 0, SP.root.completed[id] ? 1 : 0); };
  E.rate = function (id) { const r = stand().rate; return has(r, id) ? r[id] : null; };
  /* Achievement, das die Lackierung bringt */
  const VON = {}; SP.ERFOLGE.forEach(function (a) { if (a.lack) VON[a.lack] = a; });
  E.lackVon = function (l) { return VON[l]; };
  E.lackFrei = function (l) { return has(SP.LACKE, l) && E.hat(E.lackVon(l).id); };
  /* Lackierung des Schiffs { n, c, g } oder null = Werksfarbe */
  E.lack = function (schiff) { const r = SP.save && SP.root.erfolge, l = r && r.lack[schiff]; return l && has(SP.LACKE, l) && r.da[E.lackVon(l).id] ? SP.LACKE[l] : null; };
  E.lackId = function (schiff) { return E.lack(schiff) ? stand().lack[schiff] : ''; };
  SP.act.lackieren = function (schiff, l) {
    if (!has(SP.SHIPS, schiff) || !has(SP.root.ships, schiff)) return { ok: false, why: 'none' };
    if (l && !E.lackFrei(l)) return { ok: false, why: 'locked' };
    if (l) stand().lack[schiff] = l; else delete stand().lack[schiff];
    SP.commit(); return { ok: true };
  };
  /* Titel: frei mit seinem Achievement; der gewählte steht auf der Seite. setzeTitel('') nimmt ihn ab */
  E.titelFrei = function () { return Object.keys(SP.TITEL).filter(function (t) { return SP.ERFOLGE.some(function (a) { return a.titel === t && E.hat(a.id); }); }); };
  E.titel = function () { const t = stand().titel; return E.titelFrei().indexOf(t) >= 0 ? t : ''; };
  SP.act.setzeTitel = function (t) { if (t && E.titelFrei().indexOf(t) < 0) return { ok: false, why: 'locked' }; stand().titel = t || ''; SP.commit(); return { ok: true }; };
  E.ungesehen = function () { const s = stand(); return s.neu.filter(function (id) { return has(NR, id); }); };
  E.gesehen = function () { const s = stand(); if (!s.neu.length) return; s.neu = []; SP.persist(); };
  E.nach = function (id) { return NR[id]; };
})();
