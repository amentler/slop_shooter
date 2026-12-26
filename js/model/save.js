/* Spielstand: neu anlegen, fremde und ältere Daten umrechnen, laden, speichern, Export und Import, unlesbare Stände.
   Einzige Stelle mit localStorage, bis auf den davon getrennten Bericht (bericht.js). */
(function () {
  'use strict';
  const SP = window.SP, has = SP.has;
  const KEY = SP.META.saveKey;
  const KEY_BROKEN = KEY + SP.META.brokenSuffix;   // hier wird ein unlesbarer Speicherinhalt aufgehoben
  const EQ = SP.EQ_KINDS, XSLOT = SP.EQ_SLOT, CO = SP.CO_SLOT;

  function norm(k) { const p = SP.parseKey(k); return p ? SP.keyOf(p) : null; }

  const START = SP.START_GEAR, zahl = function (l, f) { return l.reduce(function (o, k) { o[f ? SP.parseKey(k).id : k] = 1; return o; }, {}); };   // Startausrüstung

  /* Abschnitte des Spielstands aus anderen Modell-Dateien (ARCHITEKTUR 2.11): SP.savePart(name, { fresh(s), read(s, roh), wurzel }).
     fresh setzt die Vorgabewerte, read übernimmt und prüft fremde Daten. wurzel: true = nur im Kampagnenstand, nicht im
     eigenen Stand eines Laufs (SP.normSave). Scheitert read, bleibt es für diesen Abschnitt bei den Vorgabewerten. */
  const PARTS = [];
  SP.savePart = function (name, def) { PARTS.push({ name: name, fresh: def.fresh, read: def.read, wurzel: !!def.wurzel }); };

  /* SP.root ist immer der Kampagnenstand, SP.save der aktive Stand: gewöhnlich dasselbe Objekt, während eines Laufs von
     null dessen eigener Stand (js/model/endlos.js). kampagne steht nur, solange ein anderer Stand aktiv ist. */
  let kampagne = null;
  Object.defineProperty(SP, 'root', { get: function () { return kampagne || SP.save; } });
  /* Schaltet den aktiven Stand um: stand = eigener Stand eines Laufs, null = zurück zur Kampagne. Nur SP.act.endlosBetreten
     und SP.act.endlosVerlassen (und was sie selbst aufrufen) benutzen das. */
  SP.standAktiv = function (stand) { const w = SP.root; kampagne = stand && stand !== w ? w : null; SP.save = stand || w; };
  /* Wird vor jedem Schreiben und Exportieren aufgerufen: gleicht ab, was in beide Stände gehört. */
  SP.vorSchreiben = [];
  function abgleich() { SP.vorSchreiben.forEach(function (f) { f(); }); }

  function fresh() {
    return {
      v: 4, credits: SP.START_CREDITS, unlocked: 1, completed: {}, ship: 'vanguard',
      eco: SP.ECO.v,             // Wirtschaftsstand, in dem die Credits zählen (fehlt in Spielständen vor der Umstellung: dort werden sie einmal umgerechnet)
      ships: {},                 // Schiff-ID -> { attrs: {Attribut: Punkte}, fit: {Art: [Gerät "id:stufe" oder null je Fassung]} (js/model/items.js),
                                 //   eq, eqLvl, wcool: Abschrift der Geräte aus der Zeit vor den Fassungen (nur Umwandlung und Erstattung lesen sie),
                                 //   slots: Belegung dieses Schiffs, solange es nicht fliegt (aufgebaut wie slots unten; fehlt beim aktiven Schiff und bei einem, das noch nie geflogen ist) }
      gear: {},                  // Geräte: "id:stufe" -> Anzahl (eingebaute zählen mit); fehlt das Feld, wird aus eq/eqLvl/wcool umgewandelt
      inv: zahl(START),       // Waffeninventar: Waffenschlüssel ("id:stufe" oder "id:stufe:feuerrate:krit", gedrosselt mit ":gestellt" dahinter, alle Teile: SP.key) -> Anzahl (ausgerüstete zählen mit)
      ups: { rate: 0, crit: 0 }, // Waffen-Upgrades, die noch auf keiner Waffe sitzen
      slots: START.slice(),            // Belegung des aktiven Schiffs (Waffenschlüssel oder null): Eintrag i sitzt im Platz SP.mountOrder(ship)[i] – Eintrag 0 ist die Hauptfassung –, der letzte Eintrag (CO_SLOT) gehört dem Co-Piloten.
                                 // Jedes Schiff merkt sich seine eigene Belegung (ships[id].slots, SP.setShip); ein Exemplar darf in mehreren Schiffen eingetragen sein.
      wing: 0,                   // dauerhafte Wingmen
      arch: 1,                   // Merker: Umwandlung auf Träger, Rohstoffe und Formgeber ist geschehen (fehlt in älteren Ständen, siehe normalize)
      fass: 1,                   // Merker: Waffen aus dem weggefallenen dritten Platz der Vanguard liegen im Lager (siehe normalize)
      start: 2,                  // Merker: hat die Startausrüstung aus zwei Waffen (fehlt in Ständen, die nur mit der Energieblase begannen, siehe normalize)
      refunded: 1,               // Merker: Geräte aus dem Stand unter dem früheren Schlüssel sind abgerechnet (refund.js)
      recipes: {},               // bekannte Rezepte: Rezeptkennung (= Kennung der Fusionswaffe) -> 1; neuer Spieler: keines
      had: zahl(START, true),   // je besessene Waffen (Kennungen): auf der Werkbank Zutaten für immer (SP.parts)
      tried: {},                 // probierte Paarungen, die nichts ergeben: "id+id" (alphabetisch) -> 1
      used: [],                  // zuletzt auf der Werkbank benutzte Zutaten, neueste zuerst
      bought: {},                // beim Händler gekaufte Stück je Basiswaffe: bestimmt Preis und Vorrat (SP.DEALER)
      offer: [],                 // Rezept-Angebot des Händlers: bis zu SP.RECIPE_OFFER.size unbekannte Rezeptkennungen (js/model/recipes.js)
      bilanz: SP.freshBilanz(),  // Flugzeit, Flüge, Abschüsse, Flugzeit je Waffe für den Rückblick (js/model/bilanz.js)
      bossw: {},                 // Signaturwaffen der Bosse: Boss -> 1 begegnet, 2 erbeutet (js/model/signatur.js)
      run: SP.freshRun(),        // Einsatz in Etappen: Wegpunkte je Mission (js/model/run.js)
      neu: [],                   // Marke „Neu" im Lager: Waffenschlüssel, neueste zuerst (js/model/einbau.js)
      dev: false,                // Entwicklermodus (SP.dev): zeigt alle Rezepte und das Testgelände
      hilfe: true,               // Verstärkung nach mehreren Niederlagen (js/model/run.js)
      shake: true, vibe: true,   // Bildwackeln, Vibration am Handy (js/game/impact.js)
      blitze: true,              // false = Blitze über das ganze Bild stark gedämpft (fx.blitzK, js/gfx/fx.js)
      bloom: true, grafik: 'auto',   // Grafik: auto | hoch | spar (js/gfx/quality.js)
      hand: 'rechts',            // mit welcher Hand man steuert; die Knöpfe im Flug liegen zusammen auf der anderen Seite. Das frühere wbSide wird nicht übernommen
      heiz: 1,                   // Merker: Hinweis auf die stärkere Hitze der Feuerrate ist erledigt (fehlt in älteren Ständen: dann erscheint er einmal, js/ui/hitze.js)
      balken: 0,                 // 1 = der erste Flug hat die Namen der Balken schon gezeigt (js/ui/hud.js)
      volFx: 2, volMu: 2         // Lautstärke Effekte / Musik: 0 aus, 1 leise, 2 mittel, 3 laut
    };
  }

  /* Bringt beliebige (auch ältere oder importierte) Daten in eine gültige Form.
     v1: Attribute als Stufen 0..5, Module verschmolzen zu einer Waffe.  v2: Waffen als modules {id: Stufe 1..3}.
     Bis v3 gab es eine gemeinsame Belegung für alle Schiffe: sie gilt für das aktive, jedes andere Schiff bekommt eine
     Kopie, gekürzt auf seine Plätze. Aufladende Waffen in leichten Fassungen ziehen um oder bleiben im Lager (SP.fitSlots). */
  function normalize(o, old, innen) {   // old: Stand unter einem früheren Schlüssel, nur für die Erstattung (SP.refundLost)
    /* innen: der Stand wird nur zurückgegeben (eigener Stand eines Laufs); SP.save und die Hinweise des Ladens bleiben, wie sie sind. */
    if (!innen) SP.standAktiv(null);   // Laden, Import und Zurücksetzen ersetzen die Kampagne: ein Lauf ist danach nicht mehr betreten
    const vorher = SP.save, hinweise = [SP.moved, SP.gifted, SP.refunded];
    try { return bauen(o, old, innen); } finally {
      if (innen) { SP.save = vorher; SP.moved = hinweise[0]; SP.gifted = hinweise[1]; SP.refunded = hinweise[2]; } else kampagne = null;
    }
  }
  /* Früher gab es höchstens fünf Waffenplätze, die Waffe des Co-Piloten lag in Eintrag 5 und jede Liste hatte sechs Einträge. Heute liegt sie in
     CO_SLOT (SP.MAX_SLOTS = 7), die Listen haben acht. SP.plaetzeAlt erkennt eine alte Liste an ihrer Länge und rückt sie zurecht: Belegung,
     Waffenkühler, gemerkte Zusammenstellungen (Prüfstand, Bestwerte). Kürzere Listen hatten nie einen Eintrag für die Kanzel. */
  const ALT_CO = 5;
  SP.plaetzeAlt = function (a) { if (!Array.isArray(a) || a.length !== ALT_CO + 1 || CO === ALT_CO) return a; const b = a.slice(0, ALT_CO); while (b.length < CO) b.push(null); b.push(a[ALT_CO]); return b; };
  function plaetze(o) {
    if (!o || typeof o !== 'object') return o;
    const n = Object.assign({}, o, { slots: SP.plaetzeAlt(o.slots) });
    if (o.ships && typeof o.ships === 'object') {
      n.ships = {};
      Object.keys(o.ships).forEach(function (id) {
        const x = o.ships[id];
        n.ships[id] = x && typeof x === 'object' ? Object.assign({}, x, { slots: SP.plaetzeAlt(x.slots), wcool: SP.plaetzeAlt(x.wcool) }, x.fit && typeof x.fit === 'object' ? { fit: Object.assign({}, x.fit, { wcool: SP.plaetzeAlt(x.fit.wcool) }) } : null) : x;
      });
    }
    return n;
  }
  function bauen(o, old, innen) {
    o = plaetze(o); old = plaetze(old);    const s = fresh(), lists = {};
    if (!o || typeof o !== 'object') o = { v: 4, arch: 1, fass: 1, heiz: 1, eco: s.eco, credits: s.credits, inv: s.inv, slots: START, start: 2 };
    s.credits = Math.max(0, Math.floor(+o.credits || 0));
    /* Spielstände aus der Zeit vor den neuen Einnahmen und Preisen: Credits einmal umrechnen. Das Feld eco hält fest,
       dass es geschehen ist – ein zweites Laden oder ein Export und Import rechnet nicht noch einmal. */
    if (!(+o.eco >= SP.ECO.v)) s.credits = Math.max(SP.ECO.min, Math.floor(s.credits * SP.ECO.mul));
    s.credits = Math.min(SP.ECO.cap, s.credits);

    SP.kampagneLesen(s, o);   // completed, unlocked, run und die Umrechnung zwischen den Fassungen der Kampagne (js/model/kampagne.js)

    SP.schiffIds(o.ship).forEach(function (id) {
      const src = o.ships && o.ships[id];
      if (!src && id !== 'vanguard') return;
      const ship = s.ships[id] = { attrs: {}, eq: {}, eqLvl: {} }, a = (src && src.attrs) || {}, e = (src && src.eq) || {};
      SP.ATTRS.forEach(function (at) {
        ship.attrs[at.id] = Math.min(SP.attrCap(at.id), Math.max(0, Math.floor(+a[at.id] || 0) * (o.v === 1 ? 6 : 1)));
      });
      EQ.forEach(function (k) { ship.eq[k] = Math.min(SP.SHIPS[id][XSLOT[k]], Math.max(0, Math.floor(+e[k] || 0))); });
      EQ.forEach(function (k) {   // Stufe jedes Zusatzgeräts (1..EQ_MAX_LVL), je Platz einzeln
        const l = (src && src.eqLvl && src.eqLvl[k]) || [];
        ship.eqLvl[k] = [0, 1].map(function (i) { return Math.min(SP.EQ_MAX_LVL, Math.max(1, Math.floor(+l[i] || 1))); });
      });
      if (src && Array.isArray(src.slots)) lists[id] = src.slots;
      ship.wcool = [];   // Waffenkühler je Waffenplatz (letzter Eintrag: Co-Pilot)
      for (let i = 0; i <= CO; i++) ship.wcool.push(Math.min(SP.EQ_MAX_LVL, Math.max(0, Math.floor(+(src && Array.isArray(src.wcool) && src.wcool[i]) || 0))));   // 0 = kein Kühler, sonst Stufe
      if (!SP.SHIPS[id][XSLOT.copilot]) ship.wcool[CO] = 0;   // ohne Platz für den Sitz: wird erstattet
    });
    s.ship = typeof o.ship === 'string' && has(s.ships, o.ship) ? o.ship : 'vanguard';

    /* Stände vor den Rohstoffen: flamme war der Flammenwerfer, heute ist es der Rohstoff Feuer. Gilt genau einmal (Merker arch). */
    const alt = !(+o.arch >= 1), conv = function (k) { k = SP.migrateKey(k); return alt ? k.replace(/^flamme(?=:|$)/, 'flammenwerfer') : k; };
    s.inv = {};
    if (o.inv && typeof o.inv === 'object')
      Object.keys(o.inv).forEach(function (k0) {
        const k = conv(k0), p = SP.parseKey(k), n = Math.floor(+o.inv[k0] || 0);   // migrateKey: Raketen-Waffen alter Spielstände
        if (p && n > 0) s.inv[norm(k)] = Math.min(9999, (s.inv[norm(k)] || 0) + n);
      });
    const oldKey = function (id) {   // v1/v2: Waffen ohne Stufe im Schlüssel; entfallene Kennungen werden umgewandelt
      const to = conv(id);
      return has(SP.MODULES, to) && o.modules && has(o.modules, id) && o.modules[id] ? SP.key(to, Math.min(3, Math.max(1, Math.floor(+o.modules[id]) || 1))) : null;
    };
    if (o.modules && typeof o.modules === 'object')   // alte Spielstände: je besessene Waffe ein Exemplar
      Object.keys(o.modules).forEach(function (id) { const k = oldKey(id); if (k) s.inv[k] = (s.inv[k] || 0) + 1; });
    if (!Object.keys(s.inv).length) s.inv = zahl(START);

    const slotList = function (a) {
      const out = [];
      for (let i = 0; i <= CO; i++) {
        const k0 = Array.isArray(a) ? a[i] : null;
        let k = typeof k0 === 'string' ? conv(k0) : k0;
        if (k && !SP.parseKey(k)) k = oldKey(k0);
        out.push(k ? norm(k) : null);
      }
      return out;
    };
    s.slots = slotList(Array.isArray(o.slots) ? o.slots : lists[s.ship]);
    Object.keys(s.ships).forEach(function (id) {   // Belegung der Schiffe, die gerade nicht fliegen
      if (id === s.ship) return;
      if (lists[id]) s.ships[id].slots = slotList(lists[id]);
      else if (!(o.v >= 4)) {
        const n = SP.SHIPS[id].slots, co = s.ships[id].eq.copilot > 0;
        s.ships[id].slots = s.slots.map(function (k, i) { return i < n || (i === CO && co) ? k : null; });
      }
    });
    /* Die Vanguard hatte bis Merker fass drei Waffenplätze: was im dritten saß, ist jetzt frei im Lager (Bestand s.inv bleibt). */
    SP.moved = 0;
    if (!(+o.fass >= 1)) {
      const l = s.ship === 'vanguard' ? s.slots : s.ships.vanguard && s.ships.vanguard.slots;
      for (let i = SP.SHIPS.vanguard.slots; l && i < CO; i++) { if (l[i]) SP.moved++; l[i] = null; }
    }
    /* Formgeber allein sind schwächer als früher: für jeden, der ausgerüstet ist, liegt einmalig eine Energieblase gleicher
       Stufe im Lager. Dasselbe Exemplar in mehreren Schiffen zählt einmal. */
    SP.gifted = 0;
    if (alt) {
      const best = {};
      [s.slots].concat(Object.keys(s.ships).map(function (id) { return s.ships[id].slots || []; })).forEach(function (list) {
        const now = {};
        list.forEach(function (k) { const p = k && SP.parseKey(k); if (p && SP.MODULES[p.id].art === 'form') now[k] = Math.min(s.inv[k] || 0, (now[k] || 0) + 1); });
        Object.keys(now).forEach(function (k) { best[k] = Math.max(best[k] || 0, now[k]); });
      });
      Object.keys(best).forEach(function (k) { const b = SP.key('blase', SP.parseKey(k).lvl); if (best[k]) { s.inv[b] = (s.inv[b] || 0) + best[k]; SP.gifted += best[k]; } });
    }
    /* Bis zum 26.12.2026 begann man nur mit einer Energieblase. Wer mit der Vanguard noch nichts Besseres eingebaut hat, bekommt die neue
       Startausrüstung eingebaut; was darin steckte, liegt danach im Lager. */
    if (!(+o.start >= 2) && s.ship === 'vanguard') {
      const drin = s.slots.slice(0, START.length).filter(Boolean);
      if (drin.indexOf('blase:1') >= 0 && drin.every(function (k) { const d = SP.MODULES[SP.parseKey(k).id]; return k === 'blase:1' || (!d.from && d.art !== 'traeger'); })) {
        START.forEach(function (k, i) { if (!s.inv[k]) s.inv[k] = 1; s.slots[i] = k; });
      }
    }
    /* Waffen-Upgrades; früher waren Feuerrate und Krit Attribute des Schiffs: deren Punkte werden zu Upgrades. */
    Object.keys(SP.WUP).forEach(function (u) {
      let n = Math.floor(+(o.ups && o.ups[u]) || 0);
      Object.keys(o.ships || {}).forEach(function (id) { n += Math.floor(+(o.ships[id] && o.ships[id].attrs && o.ships[id].attrs[u]) || 0) * (o.v === 1 ? 6 : 1); });
      s.ups[u] = Math.min(9999, Math.max(0, n));
    });
    s.wing = Math.min(SP.WING_MAX, Math.max(0, Math.floor(+o.wing || 0)));
    s.hilfe = o.hilfe !== false; s.shake = o.shake !== false; s.vibe = o.vibe !== false; s.blitze = o.blitze !== false; s.balken = o.balken ? 1 : 0; s.heiz = o.heiz ? 1 : 0; s.bloom = o.bloom !== false; s.hand = o.hand === 'links' ? 'links' : 'rechts';
    s.grafik = o.grafik === 'hoch' || o.grafik === 'spar' ? o.grafik : 'auto';
    ['volFx', 'volMu'].forEach(function (k) { const v = Math.floor(+o[k]); s[k] = o[k] != null && v >= 0 && v <= 3 ? v : 2; });   // fehlt in alten Spielständen: mittel
    SP.refundLost(s, o, old);
    SP.loadGear(s, o);   // nach der Erstattung: s trägt nur noch Geräte, für die es eine Fassung gibt
    SP.save = s; SP.fixFit(); SP.fixSlots(); SP.fitSlots();
    /* Rezepte: was im Spielstand steht, dazu alles, was im Inventar liegt („Besitz = bekannt") – so kennen Spielstände aus
       der Zeit vor dem Rezeptbuch die Rezepte ihrer Waffen (Plätze halten nur, was im Inventar liegt). Das Angebot des
       Händlers wird übernommen, soweit es gültig und noch unbekannt ist; aufgefüllt wird es beim Öffnen des Händlers. */
    const isRecipe = function (id) { return typeof id === 'string' && !!SP.recipeOf(id); };
    if (o.recipes && typeof o.recipes === 'object' && !Array.isArray(o.recipes))
      Object.keys(o.recipes).forEach(function (id) { if (o.recipes[id] && isRecipe(id)) s.recipes[id] = 1; });
    Object.keys(s.inv).forEach(function (k) { const p = SP.parseKey(k); if (p && isRecipe(p.id)) s.recipes[p.id] = 1; });
    const known = function (id) { return typeof id === 'string' && has(SP.MODULES, id); };
    if (o.had && typeof o.had === 'object') Object.keys(o.had).forEach(function (id) { if (o.had[id] && known(id)) s.had[id] = 1; });
    Object.keys(s.inv).forEach(function (k) { const p = SP.parseKey(k); if (p) s.had[p.id] = 1; });   // Stände von früher: was da ist, war da
    if (o.tried && typeof o.tried === 'object') Object.keys(o.tried).forEach(function (q) { const x = q.split('+'); if (o.tried[q] && x.length === 2 && x.every(known) && x[0] <= x[1]) s.tried[q] = 1; });
    if (Array.isArray(o.used)) o.used.forEach(function (id) { if (known(id) && s.used.indexOf(id) < 0 && s.used.length < 12) s.used.push(id); });
    if (alt && o.v) { s.recipes.laser = 1; s.recipes.flammenwerfer = 1; }   // beides war früher einzeln zu kaufen: jetzt baut es der Händler
    if (Array.isArray(o.offer))
      o.offer.forEach(function (id) { if (isRecipe(id) && !SP.isFind(id) && !SP.nurBeute(id) && !s.recipes[id] && s.offer.indexOf(id) < 0 && s.offer.length < SP.RECIPE_OFFER.size) s.offer.push(id); });
    if (o.bought && typeof o.bought === 'object') Object.keys(o.bought).forEach(function (id) { if (alt && id === 'flamme') return; const n = Math.floor(+o.bought[id] || 0); if (has(SP.MODULES, id) && !SP.MODULES[id].from && n > 0) s.bought[id] = Math.min(9999, n); });
    if (Array.isArray(o.neu)) o.neu.forEach(function (k) { if (typeof k === 'string' && has(s.inv, k) && s.neu.indexOf(k) < 0) s.neu.push(k); });
    s.bossw = SP.normBossw(o.bossw, s.completed);
    s.bilanz = SP.normBilanz(o.bilanz, Object.keys(s.completed).length > 0);
    s.dev = o.dev === true;
    PARTS.forEach(function (p) {
      if (innen && p.wurzel) return;
      p.fresh(s);
      try { p.read(s, o); } catch (e) { p.fresh(s); }
    });
    return s;
  }

  /* Hinweis auf den weggefallenen Waffenplatz, einmal nach dem Laden, sonst leer */
  SP.movedText = function () { return SP.moved ? 'New: the Vanguard has two weapon slots. The weapon from the third is in storage, cooler included.' : ''; };
  /* Hinweis zur Gutschrift beim ersten Laden, sonst leer */
  SP.giftText = function () { return SP.gifted ? 'New: shapers are weaker on their own but make fusions stronger. ' + (SP.gifted > 1 ? SP.gifted + ' energy orbs of the same level are' : 'An energy orb of the same level is') + ' in storage.' : ''; };
  /* Lesbarer Stand unter einem früheren Schlüssel oder null. */
  function oldSave() {
    for (let i = 0; i < SP.META.oldSaveKeys.length; i++) {
      try { const o = JSON.parse(localStorage.getItem(SP.META.oldSaveKeys[i])); if (o && typeof o === 'object' && !Array.isArray(o)) return o; } catch (e) { /* unlesbar: zählt nicht */ }
    }
    return null;
  }

  /* Was dieser Tab zuletzt unter KEY gelesen oder geschrieben hat (undefined = noch nichts). Steht dort etwas anderes, hat ein zweiter Tab
     gespeichert: Dann wird nichts überschrieben, sondern das Ereignis speicher ('fremd') gemeldet (js/ui/speicher.js). */
  let zuletzt;
  function nehmen() { try { zuletzt = localStorage.getItem(KEY); } catch (e) { /* gesperrt */ } }

  /* Ist der Speicherinhalt unlesbar, wird sein Rohtext unter einem zweiten Schlüssel aufgehoben, bevor ein neuer
     Spielstand entsteht; das Menü „Spielstand" weist darauf hin. Frühere Funde rücken nach hinten (KEY_ALT). Gelingt das Aufheben
     nicht, steht der Text in roh und wird unter KEY nicht überschrieben, bis es gelingt oder der Spieler ihn verwirft. */
  const KEY_ALT = [KEY_BROKEN, KEY_BROKEN + '-2', KEY_BROKEN + '-3'];
  let roh = null;
  function aufheben(text) {
    try {
      const a = KEY_ALT.map(function (k) { return localStorage.getItem(k); }), setze = SP.kampagneSpeichern;
      if (a[0] === text) return true;
      if (a[0] !== null && a[2] === null) { if (a[1] !== null && !setze(KEY_ALT[2], a[1])) return false; if (!setze(KEY_ALT[1], a[0])) return false; }
      return setze(KEY_BROKEN, text);
    } catch (e) { return false; }
  }
  SP.load = function () {
    let text = null, raw = null, old = null; roh = null; nehmen();
    try {   // frühere Schlüssel werden nur gelesen, solange unter dem aktuellen nichts liegt
      text = localStorage.getItem(KEY);
      if (text !== null) old = oldSave();
      for (let i = 0; text === null && i < SP.META.oldSaveKeys.length; i++) text = localStorage.getItem(SP.META.oldSaveKeys[i]);
    } catch (e) { text = null; }
    if (text !== null) {
      try { raw = JSON.parse(text); } catch (e) { raw = null; }
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        raw = null;
        if (!aufheben(text) && zuletzt === text) roh = text;
      }
    }
    if (raw) SP.kampagneSichern(text, raw);
    normalize(raw, raw && old);
  };
  /* Rohtext eines aufgehobenen, unlesbaren Spielstands (null = keiner). */
  SP.brokenSave = function () { if (roh !== null) return roh; try { return localStorage.getItem(KEY_BROKEN); } catch (e) { return null; } };
  SP.dropBrokenSave = function () {   // verwirft den jüngsten; der davor rückt nach
    if (roh !== null) { roh = null; return; }
    try { KEY_ALT.forEach(function (k, i) { const n = i < 2 ? localStorage.getItem(KEY_ALT[i + 1]) : null; if (n === null) localStorage.removeItem(k); else localStorage.setItem(k, n); }); } catch (e) { /* nichts zu tun */ }
  };
  /* Schreibt den Kampagnenstand (SP.root, samt ruhender Läufe) in den Speicher. Mit SP.saveReadonly (Entwicklerparameter) wird nichts geschrieben. */
  SP.persist = function () {
    abgleich(); SP.gespeichert = true;
    if (SP.saveReadonly) return true;
    let da; try { da = localStorage.getItem(KEY); } catch (e) { /* gesperrt: das Schreiben scheitert dann auch */ }
    if (roh !== null) { if (da === roh && !aufheben(roh)) return melden('voll'); roh = null; }
    else if (da && zuletzt !== undefined && da !== zuletzt) return melden('fremd');
    const text = JSON.stringify(SP.root);
    if (!SP.kampagneSpeichern(KEY, text)) return melden('voll');   // braucht er Platz, weichen Flugberichte und Sicherungen (js/model/kampagne.js)
    zuletzt = text; return true;
  };
  /* Nichts gespeichert: SP.gespeichert bleibt false, bis es wieder gelingt */
  function melden(art) { SP.gespeichert = false; SP.emit('speicher', art); return false; }
  SP.fremderStand = function (text) { return !SP.saveReadonly && zuletzt !== undefined && !!text && text !== zuletzt; };
  /* Der Spieler will den Stand dieses Tabs behalten: den fremden überschreiben */
  SP.eigenerStand = function () { nehmen(); return SP.persist(); };
  SP.exportSave = function () { abgleich(); return JSON.stringify(SP.root, null, 1); };
  /* Bringt fremde Daten in die Form eines Spielstands und gibt ihn zurück, ohne SP.save zu setzen (null = neuer Stand). */
  SP.normSave = function (o) { return normalize(o, null, true); };
  SP.importSave = function (text) {
    let o;
    try { o = JSON.parse(text); } catch (e) { return false; }
    if (!o || typeof o !== 'object' || [1, 2, 3, 4].indexOf(o.v) < 0) return false;
    SP.kampagneSichern(text, o);
    normalize(o);
    SP.eigenerStand();   // ob es im Speicher steht, sagt SP.gespeichert
    return true;
  };
  SP.resetSave = function () { normalize(null); SP.eigenerStand(); };
  /* Abgeschlossene Missionen; im Lauf von null zählen stattdessen seine geschafften Etappen (SP.endlosMissionen, js/model/endlos.js). */
  SP.completedCount = function () { const n = SP.endlosMissionen ? SP.endlosMissionen() : null; return n === null ? Object.keys(SP.save.completed).length : n; };

  /* ---------- Schiffe im Spielstand ---------- */
  /* Erhöht ein Attribut dauerhaft um n Punkte, höchstens bis zur Obergrenze des Schiffs. Liefert false, wenn es schon voll ist. */
  SP.addAttrPoints = function (shipId, attr, n) {
    const a = SP.save.ships[shipId].attrs, cap = SP.attrMax(shipId, attr) * SP.ATTR_PTS;
    if (a[attr] >= cap) return false;
    a[attr] = Math.min(cap, a[attr] + n);
    return true;
  };
  SP.newShip = function (id) {
    const ship = SP.save.ships[id] = { attrs: {}, eq: {}, eqLvl: {}, wcool: [] };
    for (let i = 0; i <= CO; i++) ship.wcool.push(0);
    EQ.forEach(function (k) { ship.eq[k] = 0; ship.eqLvl[k] = [1, 1]; });
    SP.ATTRS.forEach(function (a) { ship.attrs[a.id] = 0; });
    SP.newFit(id);
  };
})();
