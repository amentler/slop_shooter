/* Handlungen: alle Vorgänge, die den Spielstand von außen ändern. Jede Handlung prüft ihre Voraussetzungen, ändert erst
   dann, speichert und meldet { ok: true, … } oder { ok: false, why }. Hinweistext und Klang wählt der Aufrufer.
     why: 'credits' – zu wenig Credits      'locked' – noch nicht freigeschaltet bzw. nicht im Besitz
          'full'    – kein freier Platz      'none'   – das Gemeinte gibt es nicht (Waffe, Exemplar, Upgrade, Platz, Gerät)
          'level'   – Stufe passt nicht      'nofusion' – aus diesen Waffen entsteht keine Fusion
          'max'     – schon vorhanden oder schon auf der höchsten Stufe
          'unknown' – Rezept nicht bekannt   'known' – Rezept schon bekannt   'nooffer' – nicht im Angebot des Händlers
          'last'    – die letzte Waffe wird nicht verkauft
          'solo'    – diese Waffe lässt sich nie fusionieren (Begründung als text, siehe SP.combine)
          'closed'  – der Händler ist nicht erreichbar (SP.shopOpen)
          'stage'   – der Händler liefert nur bis Stufe SP.dealerCap()   'stock' – bis zur nächsten Mission ausverkauft
          'leicht'  – die Waffe passt nicht in diese Fassung: leichte Fassungen tragen keine aufladende Waffe
          'aus'     – es ist kein Lauf des Endlosmodus betreten (js/model/endlos.js, veredelung.js) */
(function () {
  'use strict';
  const SP = window.SP, has = SP.has, A = SP.act = {};
  const CO = SP.CO_SLOT;

  /* Speichern und melden: nur die Handlungen rufen das auf. */
  SP.commit = function () { SP.persist(); SP.emit('save'); };

  function done(extra) { const r = extra || {}; r.ok = true; SP.commit(); return r; }
  function no(why) { return { ok: false, why: why }; }
  function ship() { return SP.save.ships[SP.save.ship]; }
  function slotOk(i) { return Math.floor(i) === i && i >= 0 && i <= CO; }
  /* Bezahlen und Ändern sind eine Handlung: fehlt das Geld, geschieht nichts. */
  function buy(cost, change, extra) {
    if (!SP.shopOpen()) return no('closed');
    if (!(SP.save.credits >= cost)) return no('credits');
    SP.save.credits -= cost; change();
    const r = extra || {}; r.cost = cost;
    return done(r);
  }

  /* ---------- Hangar ---------- */
  A.selectShip = function (id) {
    if (!has(SP.save.ships, id)) return no('locked');
    if (!SP.shopOpen()) return no('closed');
    return done({ left: SP.setShip(id) });   // left = Waffen, die beim ersten Wechsel auf dieses Schiff keinen Platz fanden
  };
  A.buyShip = function (id) {
    if (!has(SP.SHIPS, id)) return no('none');
    if (has(SP.save.ships, id)) return no('max');
    const r = {};
    return buy(SP.SHIPS[id].price, function () { const a = SP.startStufen(id); SP.newShip(id); Object.keys(a).forEach(function (k) { SP.save.ships[id].attrs[k] = a[k] * SP.ATTR_PTS; }); r.left = SP.setShip(id); }, r);
  };
  /* Kauft eine ganze Stufe (ATTR_PTS Punkte) eines Attributs für das aktuelle Schiff. */
  A.buyAttr = function (attr) {
    const a = ship().attrs;
    if (!has(a, attr)) return no('none');
    const lvl = Math.floor(a[attr] / SP.ATTR_PTS);
    if (lvl >= SP.attrMax(SP.save.ship, attr)) return no('max');
    return buy(SP.attrCost(lvl, SP.save.ship, attr), function () { SP.addAttrPoints(SP.save.ship, attr, SP.ATTR_PTS, true); }, { lvl: lvl + 1 });
  };

  /* ---------- Geräte (js/model/items.js) ---------- */
  function fitOk(kind, slot) { return SP.fitThere(SP.save.ship, kind, slot); }
  /* Kauft ein Gerät auf Stufe 1 ins Lager; mit slot sitzt es gleich in dieser Fassung des aktuellen Schiffs (was darin
     steckte, liegt danach im Lager). */
  A.buyItem = function (id, slot) {
    if (!has(SP.ITEMS, id)) return no('none');
    const kind = SP.ITEMS[id].art, into = slot !== undefined && slot !== null && slot >= 0;
    if (into && !fitOk(kind, slot)) return no('full');
    const r = { key: SP.gearKey(id, 1), kind: kind, slot: into ? slot : -1 };
    return buy(SP.itemPrice(id), function () { SP.gearAdd(id, 1); if (into) SP.setFit(kind, slot, r.key); }, r);
  };
  /* Baut ein Exemplar aus dem Lager ein; ohne slot in die erste leere Fassung seiner Art. */
  A.fitItem = function (k, slot) {
    const p = SP.parseGear(k);
    if (!p || SP.gearCount(k) < 1) return no('none');
    const at = slot >= 0 ? slot : SP.fitOpen(p.d.art);
    if (at < 0 || !fitOk(p.d.art, at)) return no('full');
    return SP.setFit(p.d.art, at, k) ? done({ key: k, kind: p.d.art, slot: at }) : no('none');
  };
  A.unfitItem = function (kind, slot) {
    if (!fitOk(kind, slot) || !SP.fitAt(SP.save.ship, kind, slot)) return no('none');
    const k = SP.fitAt(SP.save.ship, kind, slot);
    SP.setFit(kind, slot, null);
    return done({ key: k });
  };
  /* Wertet ein Exemplar von k um eine Stufe auf: das in der Fassung slot, ohne slot eines aus dem Lager. */
  A.upItem = function (k, slot) {
    const p = SP.parseGear(k), into = slot >= 0;
    if (!p || (into ? !fitOk(p.d.art, slot) || SP.fitAt(SP.save.ship, p.d.art, slot) !== k : SP.gearFree(k) < 1)) return no('none');
    if (p.lvl >= SP.gearMax(p.id)) return no('max');
    const r = { lvl: p.lvl + 1 };
    return buy(SP.itemUpCost(p.id, p.lvl), function () { r.key = SP.gearRaise(k, into ? { kind: p.d.art, slot: slot } : null); }, r);
  };
  /* Verkauft ein Exemplar, das nicht im aktuellen Schiff steckt; ein anderes Schiff, das es trägt, verliert es. */
  A.sellItem = function (k) {
    if (!SP.parseGear(k) || SP.gearFree(k) < 1) return no('none');
    if (!SP.shopOpen()) return no('closed');
    const gain = SP.itemSell(k);   // samt Preis der Veredelung, den SP.gearWeg bucht
    SP.save.credits = Math.min(SP.ECO.cap, SP.save.credits + SP.itemWert(k));
    SP.gearWeg(k); SP.fixFit();
    return done({ gain: gain });
  };

  /* ---------- Werkstatt ---------- */
  A.buyWeapon = function (id) {
    const d = has(SP.MODULES, id) && SP.MODULES[id];
    if (!d || d.from) return no('none');
    if (d.unlock > SP.completedCount()) return no('locked');
    const r = {}, price = SP.unitPrice(id, 1);
    if (price === null) return no('stock');
    return buy(price, function () { r.key = SP.invAdd(id, 1, 1); SP.noteBought(id, 1); SP.markNew(r.key); }, r);
  };
  /* Legt ein freies Exemplar in den Platz slot (CO_SLOT = Co-Pilot); ohne slot in den ersten freien Platz, in den die
     Waffe passt. */
  A.equip = function (k, slot) {
    const id = SP.save.ship;
    if (!SP.invCount(k)) return no('none');
    if (slot >= 0 && SP.mountWhy(id, slot, k)) return no(SP.mountWhy(id, slot, k));
    if (SP.equip(k, slot)) return done();
    if (slot >= 0) return no('none');
    if (!SP.waffe(k)) return no('teil');
    const free = [];
    SP.activeSlots().forEach(function (x, i) { if (!x) free.push(i); });
    return no(!free.length ? 'full' : free.every(function (i) { return SP.mountWhy(id, i, k); }) ? 'leicht' : 'none');
  };
  A.unequip = function (slot) {
    if (!slotOk(slot) || !SP.save.slots[slot]) return no('none');
    SP.save.slots[slot] = null;
    return done();
  };
  /* Tauscht den Inhalt zweier Waffenplätze; Platz a muss belegt sein. */
  A.swapSlots = function (a, b) {
    const s = SP.save.slots;
    if (!slotOk(a) || !slotOk(b) || a === b || !s[a]) return no('none');
    const why = SP.mountWhy(SP.save.ship, b, s[a]) || SP.mountWhy(SP.save.ship, a, s[b]);
    if (why) return no(why);
    const t = s[b]; s[b] = s[a]; s[a] = t;
    return done();
  };
  /* Zwei gleiche Waffen gleicher Stufe verschmelzen; b = bestimmtes zweites Exemplar (sonst wird eines gesucht). */
  A.merge = function (a, b) {
    const nk = SP.merge(a, b);
    return nk ? done({ key: nk }) : no('none');
  };
  A.split = function (k) {
    const p = SP.parseKey(k);
    if (!p || SP.invCount(k) < 1) return no('none');
    if (p.lvl < 2) return no('level');
    return SP.split(k) ? done({ key: SP.key(p.id, p.lvl - 1) }) : no('none');
  };
  /* Fusion kostet keine Credits – Geld kosten nur die Basiswaffen. */
  function fused(id, lvl, ka, kb) {
    const nk = SP.fuse(id, lvl, ka, kb);
    if (!nk) return no('none');
    return done({ key: nk, id: id, lvl: lvl });
  }
  /* Stellt die Fusion id auf der höchsten Stufe her, für die Zutaten vorhanden sind. */
  A.fuse = function (id) {
    if (!has(SP.MODULES, id) || !SP.MODULES[id].from) return no('nofusion');
    const lvl = SP.fuseLevel(id);
    return lvl ? fused(id, lvl) : no('none');
  };
  /* Fusion zweier bestimmter Exemplare. */
  A.fusePair = function (ka, kb) {
    const pa = SP.parseKey(ka), pb = SP.parseKey(kb);
    if (!pa || !pb) return no('none');
    const id = SP.fusionOf(pa.id, pb.id);
    if (!id) return no('nofusion');
    if (pa.lvl !== pb.lvl) return no('level');
    return fused(id, pa.lvl, ka, kb);
  };
  /* Zerlegen verrät die Zutaten: fresh = das Rezept war bis dahin unbekannt. */
  A.unfuse = function (k) {
    const p = SP.parseKey(k), fresh = !!p && !!SP.recipeOf(p.id) && !SP.knows(p.id);
    return SP.unfuse(k) ? done({ id: p.id, fresh: fresh }) : no('none');
  };

  /* ---------- Werkbank und Rezepte (Regeln in js/model/recipes.js) ---------- */
  /* Kombinieren zweier Exemplare (A.craft), Einbauen und Rücknahme stehen in einbau.js. */
  /* Baut, hebt oder rüstet auf, was SP.quote(t) anbietet – genau dieses Angebot, unteilbar: Zutaten aus dem Lager,
     Fehlendes vom Händler, eine Abbuchung. t und why siehe SP.quote. Liefert { key, price, uses, buys }. */
  A.build = function (t) {
    const q = SP.quote(t);
    if (!q.ok) return { ok: false, why: q.why, price: q.price };
    const fresh = !!(t.make && SP.recipeOf(SP.parseKey(t.make).id) && !SP.knows(SP.parseKey(t.make).id));
    const nk = SP.fulfil(t, q);
    if (t.make) SP.markNew(nk);
    return done({ key: nk, price: q.price, uses: q.uses, buys: q.buys, fresh: fresh });
  };
  /* Kauft ein Rezept aus dem Angebot des Händlers zum Festpreis; das Angebot rückt sofort nach.
     why: 'known' – schon bekannt, 'nooffer' – steht nicht im Angebot, 'credits'. */
  A.buyRecipe = function (rid) {
    if (!SP.recipeOf(rid)) return no('none');
    if (SP.knows(rid)) return no('known');
    if (!SP.shopOpen()) return no('closed');
    if (SP.offer().indexOf(rid) < 0) return no('nooffer');
    return buy(SP.RECIPE_PRICE, function () { SP.learn(rid); SP.offer(); }, { id: rid });
  };
  /* Würfelt das Angebot des Händlers neu: kostenlos, SP.RECIPE_OFFER.wuerfe mal zwischen zwei Flügen.
     why: 'closed' · 'max' – Würfe verbraucht · 'none' – es gibt kein anderes unbekanntes Rezept. Liefert left = Würfe, die bleiben. */
  A.rerollOffer = function () {
    const why = SP.wurfWarum();
    if (why) return no(why);
    return done({ offer: SP.rerollOffer(), left: SP.wuerfeFrei() });
  };
  /* Trägt ein Rezept als bekannt ein (Fund, Entwicklerhilfe). */
  A.learn = function (rid) {
    if (!SP.recipeOf(rid)) return no('none');
    return SP.learn(rid) ? done({ id: rid }) : no('known');
  };
  /* Der Spieler hat das Rezept selbst gefunden, ohne zu bauen: dazu der Entdeckerlohn. */
  A.entdecken = function (rid) {
    if (!SP.recipeOf(rid)) return no('none');
    return SP.knows(rid) ? no('known') : done({ id: rid, lohn: SP.selbstEntdeckt(rid) });
  };
  /* Entwicklermodus ein- oder ausschalten (SP.dev). */
  A.setDev = function (v) { SP.save.dev = !!v; return done(); };
  /* Nur im Entwicklermodus: legt die Waffe id (Stufe 1) ohne Zutaten ins Lager. */
  A.devGive = function (id) {
    if (!SP.dev()) return no('locked');
    if (!has(SP.MODULES, id)) return no('none');
    return done({ key: SP.invAdd(id, 1, 1) });
  };

  /* ---------- Verkaufen (beim Händler) ---------- */
  /* Verkauft n Exemplare der Waffe key – oder n lose Upgrades, wenn key 'rate' bzw. 'crit' ist. Erlös: SP.sellValue.
     Eingebaute Upgrades wandern vorher zurück ins Lager. Ausgerüstete Exemplare gehen nur weg, wenn kein freies da ist;
     die letzte Waffe im Lager und die letzte Waffe in den Fassungen des aktuellen Schiffs bleiben (why 'last'). */
  A.sell = function (key, n) {
    const s = SP.save;
    n = Math.floor(+n || 1);
    if (!(n >= 1)) return no('none');
    if (!SP.shopOpen()) return no('closed');
    if (has(SP.WUP, key)) {
      if (s.ups[key] < n) return no('none');
      s.ups[key] -= n;
      s.credits = Math.min(SP.ECO.cap, s.credits + SP.UP_SELL * n);
      return done({ gain: SP.UP_SELL * n });
    }
    if (!SP.parseKey(key) || SP.invCount(key) < n) return no('none');
    let all = 0;   // lose Bausteine zählen nicht: Sie schießen nicht
    Object.keys(s.inv).forEach(function (k) { if (SP.waffe(k)) all += s.inv[k]; });
    if (SP.waffe(key) && all - n < 1) return no('last');
    const fromSlots = Math.max(0, n - SP.freeCount(key)), mounted = SP.activeSlots().filter(Boolean).length + (SP.coSlot() ? 1 : 0);
    if (fromSlots > 0 && mounted - fromSlots < 1) return no('last');
    const gain = SP.sellValue(key) * n;   // samt Preis der Veredelung, den SP.invRemove bucht
    s.credits = Math.min(SP.ECO.cap, s.credits + SP.sellWert(key) * n);
    for (let i = 0; i < n; i++) SP.invRemove(key);
    return done({ gain: gain });
  };
  /* Upgrade (kind = 'rate' | 'crit') in ein Exemplar von k einbauen bzw. ausbauen; slot = Platz, dessen Exemplar gemeint ist. */
  A.applyUp = function (k, kind, slot) {
    const p = SP.parseKey(k);
    if (!p || !has(SP.WUP, kind) || !SP.save.ups[kind]) return no('none');
    if (p[kind] >= SP.WUP_MAX) return no('max');
    const nk = SP.applyUp(k, kind, slot);
    return nk ? done({ key: nk }) : no('none');
  };
  A.removeUp = function (k, kind, slot) {
    const nk = SP.removeUp(k, kind, slot);
    return nk ? done({ key: nk }) : no('none');
  };
  /* Feuerrate einer Waffe drosseln oder wieder öffnen: kostenlos, jederzeit, auch an der Station. */
  A.setRate = function (k, n, slot) {
    const nk = SP.setRate(k, n, slot);
    return nk ? done({ key: nk }) : no('none');
  };
  /* Waffenstufe senken oder wieder anheben, höchstens bis zur eingebauten: ebenso kostenlos und jederzeit. */
  A.setLevel = function (k, n, slot) {
    const nk = SP.setLevel(k, n, slot);
    return nk ? done({ key: nk }) : no('none');
  };

  /* ---------- Einstellungen und Spielstand ---------- */
  A.setBloom = function (v) { SP.save.bloom = !!v; return done(); };
  A.setHilfe = function (v) { SP.save.hilfe = !!v; return done(); };
  A.setShake = function (v) { SP.save.shake = !!v; return done(); };
  A.setBlitze = function (v) { SP.save.blitze = !!v; return done(); };
  A.setVibe = function (v) { SP.save.vibe = !!v; return done(); };
  /* Grafik: 'auto' (Stufe nach Bildrate), 'hoch' oder 'spar'; anderes zählt als auto. */
  A.setGrafik = function (v) { SP.save.grafik = v === 'hoch' || v === 'spar' ? v : 'auto'; return done(); };
  A.setHand = function (v) { SP.save.hand = v === 'links' ? 'links' : 'rechts'; return done(); };
  /* Lautstärke in Stufen 0..3 für Effekte ('fx') oder Musik ('music'); ein ungültiger Wert zählt als mittel. */
  A.setVolume = function (kind, v) {
    v = Math.floor(+v);
    SP.save[kind === 'music' ? 'volMu' : 'volFx'] = v >= 0 && v <= 3 ? v : 2;
    return done();
  };
  /* importSave und resetSave speichern selbst; hier kommt nur die Meldung dazu. */
  A.importSave = function (text) {
    if (!SP.importSave(text)) return no('none');
    SP.emit('save');
    return { ok: true, gespeichert: SP.gespeichert };
  };
  A.resetSave = function () { SP.resetSave(); SP.bericht.loeschen(); SP.emit('save'); return { ok: true }; };
  A.dropBrokenSave = function () { SP.dropBrokenSave(); SP.emit('save'); return { ok: true }; };

  /* ---------- Aus der Mission ---------- */
  /* Gefundene Waffe: wandert ins Inventar und, wenn sie eine Waffe ist (SP.istWaffe) und das aktuelle Schiff einen freien Platz hat, gleich dorthin.
     Lose Elemente und Zusätze warten im Lager auf ihre Waffe. */
  A.collectWeapon = function (id, lvl) {
    if (!SP.parseKey(SP.key(id, lvl))) return no('none');
    const k = SP.invAdd(id, lvl, 1), on = SP.istWaffe(id) && SP.equip(k), sig = SP.signaturVon(id);
    if (sig) SP.bossMerken(sig, 2);
    if (!on) SP.markNew(k);
    return done({ key: k, equipped: on });
  };
  A.collectUp = function (kind) {
    if (!has(SP.WUP, kind)) return no('none');
    SP.save.ups[kind]++;
    return done();
  };
  /* Attribut-Drop: DROP_PTS Punkte für das Schiff shipId. */
  A.collectAttr = function (shipId, attr) {
    if (!has(SP.save.ships, shipId) || !has(SP.save.ships[shipId].attrs, attr)) return no('none');
    return SP.addAttrPoints(shipId, attr, SP.DROP_PTS) ? done() : no('max');
  };
  A.collectWing = function () {
    if (SP.save.wing >= SP.WING_MAX) return no('max');
    SP.save.wing++;
    return done();
  };
  /* Credits aus einem laufenden Flug gutschreiben (Abbruch, Neustart, Verlassen der Seite): keine Prämie, kein Abschluss. */
  A.bankCredits = function (n) {
    if (!(n > 0)) return no('none');
    SP.save.credits = Math.min(SP.ECO.cap, SP.save.credits + n);
    return done({ total: n });
  };
  /* Missionsende: die eingesammelten Credits bleiben immer; ein Sieg bringt dazu die Prämie des Levels (reward) und beim
     ersten Abschluss dieser Mission einmalig den Erstbonus (first), schließt es ab und schaltet das nächste frei.
     idx = Index der Mission, SP.missionVon (im Testgelände gibt es kein Level: nur die Credits zählen).
     Schon ausgezahlte Etappenprämien gehen von reward ab; nach einer Zerstörung kommt die Bergung dazu (salvage, aus earned =
     in dieser Etappe eingesammelt; js/model/run.js).
     Meldet reward und first einzeln, bonus = beides zusammen, total = alles, was dieser Flug gutgeschrieben hat. */
  A.missionEnd = function (r) {
    const s = SP.save, L = SP.missionVon(r.idx), win = !!(r.win && L);
    const run = L ? SP.runEnd(L, win, r.earned) : { reward: 0, salvage: 0 };
    const reward = run.reward, first = win && !s.completed[L.id] ? L.first || 0 : 0;
    s.credits = Math.min(SP.ECO.cap, s.credits + r.credits + reward + first + run.salvage);
    if (win) {
      s.completed[L.id] = true;
      if (r.idx < SP.LEVELS.length) s.unlocked = Math.min(SP.LEVELS.length, Math.max(s.unlocked, r.idx + 2));   // Zusatzeinsätze schalten nichts frei
    }
    /* Eine Mission mit frei öffnet die nächste auch nach so vielen Niederlagen */
    const vorbei = !win && !!L && SP.missionVorbei(L) && s.unlocked === r.idx + 1 && r.idx + 1 < SP.LEVELS.length;
    if (vorbei) s.unlocked++;
    /* Nach jedem Flug gibt es etwas zu kombinieren – auch nach einem gescheiterten: fehlt ein Paar, liegt ein Partner bei. */
    const gift = L && SP.partner([1, 1, 1]);
    if (gift) SP.markNew(SP.invAdd(gift.id, gift.lvl, 1));   // liegt als neu im Lager: Das Ergebnisfenster zählt es am Knopf zur Werkstatt mit
    const fund = L ? SP.gearFind(r.earned === undefined ? r.credits : r.earned, L.reward) : null;   // gefundenes Gerät: gleich eingebaut (js/model/items.js)
    if (L) SP.rollOffer();   // nach jedem Flug bietet der Händler andere Rezepte an (nicht nach dem Testgelände)
    return done({ bonus: reward + first, reward: reward, first: first, salvage: run.salvage, total: r.credits + reward + first + run.salvage, gift: gift || null, fund: fund, vorbei: vorbei });
  };

})();
