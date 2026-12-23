/* Handlungen: alle Vorgänge, die den Spielstand von außen ändern. Jede Handlung prüft ihre Voraussetzungen, ändert erst
   dann, speichert und meldet { ok: true, … } oder { ok: false, why }. Hinweistext und Klang wählt der Aufrufer.
     why: 'credits' – zu wenig Credits      'locked' – noch nicht freigeschaltet bzw. nicht im Besitz
          'full'    – kein freier Platz      'none'   – das Gemeinte gibt es nicht (Waffe, Exemplar, Upgrade, Platz, Gerät)
          'level'   – Stufe passt nicht      'nofusion' – aus diesen Waffen entsteht keine Fusion
          'max'     – schon vorhanden oder schon auf der höchsten Stufe
          'leicht'  – die Waffe passt nicht in diese Fassung: leichte Fassungen tragen keine aufladende Waffe */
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
    if (!(SP.save.credits >= cost)) return no('credits');
    SP.save.credits -= cost; change();
    const r = extra || {}; r.cost = cost;
    return done(r);
  }

  /* ---------- Hangar ---------- */
  A.selectShip = function (id) {
    if (!has(SP.save.ships, id)) return no('locked');
    return done({ left: SP.setShip(id) });   // left = Waffen, die beim ersten Wechsel auf dieses Schiff keinen Platz fanden
  };
  A.buyShip = function (id) {
    if (!has(SP.SHIPS, id)) return no('none');
    if (has(SP.save.ships, id)) return no('max');
    const r = {};
    return buy(SP.SHIPS[id].price, function () { SP.newShip(id); r.left = SP.setShip(id); }, r);
  };
  /* Kauft eine ganze Stufe (ATTR_PTS Punkte) eines Attributs für das aktuelle Schiff. */
  A.buyAttr = function (attr) {
    const a = ship().attrs;
    if (!has(a, attr)) return no('none');
    const lvl = Math.floor(a[attr] / SP.ATTR_PTS);
    if (lvl >= SP.attrMax(SP.save.ship, attr)) return no('max');
    return buy(SP.attrCost(lvl), function () { SP.addAttrPoints(SP.save.ship, attr, SP.ATTR_PTS); }, { lvl: lvl + 1 });
  };
  /* Baut ein Zusatzgerät der Art kind in den nächsten freien Platz des aktuellen Schiffs; slot = belegter Platz (0 oder 1). */
  A.buyEq = function (kind) {
    if (!has(SP.EQUIP, kind)) return no('none');
    const eq = ship().eq, n = eq[kind];
    if (n >= SP.SHIPS[SP.save.ship][SP.EQ_SLOT[kind]]) return no('full');
    return buy(SP.EQUIP[kind].price[n], function () { eq[kind]++; }, { slot: n });
  };
  /* Wertet das Zusatzgerät der Art kind im Platz slot um eine Stufe auf. */
  A.upEq = function (kind, slot) {
    const s = ship();
    if (!has(SP.EQUIP, kind) || !(slot >= 0 && slot < s.eq[kind])) return no('none');
    const l = s.eqLvl[kind][slot];
    if (l >= SP.EQ_MAX_LVL) return no('max');
    return buy(SP.eqUpCost(kind, slot, l), function () { s.eqLvl[kind][slot]++; }, { lvl: l + 1 });
  };
  /* Waffenkühler am Waffenplatz slot (CO_SLOT = Co-Pilot) einbauen bzw. aufwerten. */
  A.buyWcool = function (slot) {
    const wc = ship().wcool;
    if (!slotOk(slot)) return no('none');
    if (wc[slot]) return no('max');
    return buy(SP.WCOOL.price, function () { wc[slot] = 1; }, { lvl: 1 });
  };
  A.upWcool = function (slot) {
    const wc = ship().wcool, l = slotOk(slot) ? wc[slot] : 0;
    if (!l) return no('none');
    if (l >= SP.EQ_MAX_LVL) return no('max');
    return buy(SP.wcoolUpCost(l), function () { wc[slot]++; }, { lvl: l + 1 });
  };

  /* ---------- Werkstatt ---------- */
  A.buyWeapon = function (id) {
    const d = has(SP.MODULES, id) && SP.MODULES[id];
    if (!d || d.from) return no('none');
    if (d.unlock > SP.completedCount()) return no('locked');
    const r = {};
    return buy(d.price, function () { r.key = SP.invAdd(id, 1, 1); }, r);
  };
  /* Legt ein freies Exemplar in den Platz slot (CO_SLOT = Co-Pilot); ohne slot in den ersten freien Platz, in den die
     Waffe passt. */
  A.equip = function (k, slot) {
    const id = SP.save.ship;
    if (!SP.invCount(k)) return no('none');
    if (slot >= 0 && SP.mountWhy(id, slot, k)) return no(SP.mountWhy(id, slot, k));
    if (SP.equip(k, slot)) return done();
    if (slot >= 0) return no('none');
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
  A.unfuse = function (k) { return SP.unfuse(k) ? done() : no('none'); };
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

  /* ---------- Einstellungen und Spielstand ---------- */
  A.setBloom = function (v) { SP.save.bloom = !!v; return done(); };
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
    return { ok: true };
  };
  A.resetSave = function () { SP.resetSave(); SP.emit('save'); return { ok: true }; };
  A.dropBrokenSave = function () { SP.dropBrokenSave(); SP.emit('save'); return { ok: true }; };

  /* ---------- Aus der Mission ---------- */
  /* Gefundene Waffe: wandert ins Inventar und, wenn das aktuelle Schiff einen freien Platz hat, gleich dorthin. */
  A.collectWeapon = function (id, lvl) {
    if (!SP.parseKey(SP.key(id, lvl))) return no('none');
    const k = SP.invAdd(id, lvl, 1);
    return done({ key: k, equipped: SP.equip(k) });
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
     idx = Index in SP.LEVELS (im Testgelände gibt es kein Level: nur die Credits zählen).
     Meldet reward und first einzeln, bonus = beides zusammen, total = alles, was dieser Flug gutgeschrieben hat. */
  A.missionEnd = function (r) {
    const s = SP.save, L = SP.LEVELS[r.idx], win = !!(r.win && L);
    const reward = win ? L.reward : 0, first = win && !s.completed[L.id] ? L.first || 0 : 0;
    s.credits = Math.min(SP.ECO.cap, s.credits + r.credits + reward + first);
    if (win) {
      s.completed[L.id] = true;
      s.unlocked = Math.min(SP.LEVELS.length, Math.max(s.unlocked, r.idx + 2));
    }
    return done({ bonus: reward + first, reward: reward, first: first, total: r.credits + reward + first });
  };

})();
