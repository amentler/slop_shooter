/* Starfall Protocol – Spielstand (localStorage + JSON-Export/Import), Waffeninventar und abgeleitete Werte. */
(function () {
  'use strict';
  const SP = window.SP;
  const KEY = 'starfall-protocol-save-v1';
  const ATTR_CAP = SP.ATTR_MAX * SP.ATTR_PTS;   // höchste Punktzahl je Attribut
  const EQ = SP.EQ_KINDS = ['boost', 'shield', 'gen', 'armor', 'cooler', 'repair', 'tractor', 'copilot'];
  const XSLOT = SP.EQ_SLOT = { boost: 'xBoost', shield: 'xShield', gen: 'xGen', armor: 'xArmor', cooler: 'xCooler', repair: 'xRepair', tractor: 'xTractor', copilot: 'xCopilot' };
  const CO = SP.MAX_SLOTS;   // Index des Co-Pilot-Waffenplatzes in save.slots

  /* Waffen werden als "id:stufe" geführt, z. B. "gewehr:2". */
  SP.key = function (id, lvl) { return id + ':' + lvl; };
  SP.parseKey = function (k) {
    const p = String(k).split(':'), lvl = Math.floor(+p[1]);
    return SP.MODULES[p[0]] && lvl >= 1 && lvl <= SP.WEAPON_MAX_LVL ? { id: p[0], lvl: lvl } : null;
  };

  function fresh() {
    return {
      v: 3, credits: 300, unlocked: 1, completed: {}, ship: 'vanguard',
      ships: {},                 // Schiff-ID -> { attrs: {Attribut: Punkte}, eq: {boost, shield, gen: gekaufte Zusatzgeräte} }
      inv: { 'pistole:1': 1 },   // Waffeninventar: "id:stufe" -> Anzahl (ausgerüstete zählen mit)
      slots: [],                 // Waffenplätze ("id:stufe" oder null); ein Schiff nutzt die ersten SHIPS[id].slots
      wing: 0,                   // dauerhafte Wingmen
      bloom: true
    };
  }

  /* Bringt beliebige (auch ältere oder importierte) Daten in eine gültige Form.
     v1: Attribute als Stufen 0..5, Module verschmolzen zu einer Waffe.  v2: Waffen als modules {id: Stufe 1..3}. */
  function normalize(o) {
    const s = fresh();
    if (!o || typeof o !== 'object') o = { v: 3, credits: s.credits, inv: s.inv, slots: ['pistole:1'] };
    s.credits = Math.max(0, Math.floor(+o.credits || 0));
    s.unlocked = Math.min(SP.LEVELS.length, Math.max(1, Math.floor(+o.unlocked || 1)));
    if (o.completed && typeof o.completed === 'object')
      SP.LEVELS.forEach(function (l) { if (o.completed[l.id]) s.completed[l.id] = true; });

    Object.keys(SP.SHIPS).forEach(function (id) {
      const src = o.ships && o.ships[id];
      if (!src && id !== 'vanguard') return;
      const ship = s.ships[id] = { attrs: {}, eq: {} }, a = (src && src.attrs) || {}, e = (src && src.eq) || {};
      SP.ATTRS.forEach(function (at) {
        ship.attrs[at.id] = Math.min(ATTR_CAP, Math.max(0, Math.floor(+a[at.id] || 0) * (o.v === 1 ? 6 : 1)));
      });
      EQ.forEach(function (k) { ship.eq[k] = Math.min(SP.SHIPS[id][XSLOT[k]], Math.max(0, Math.floor(+e[k] || 0))); });
      ship.wcool = [];   // Waffenkühler je Waffenplatz (letzter Eintrag: Co-Pilot)
      for (let i = 0; i <= CO; i++) ship.wcool.push(src && Array.isArray(src.wcool) && src.wcool[i] ? 1 : 0);
    });
    s.ship = s.ships[o.ship] ? o.ship : 'vanguard';

    s.inv = {};
    if (o.inv && typeof o.inv === 'object')
      Object.keys(o.inv).forEach(function (k) {
        const p = SP.parseKey(k), n = Math.floor(+o.inv[k] || 0);
        if (p && n > 0) s.inv[SP.key(p.id, p.lvl)] = Math.min(9999, n);
      });
    const oldKey = function (id) { return o.modules && o.modules[id] ? SP.key(id, Math.min(3, Math.max(1, Math.floor(+o.modules[id])))) : null; };
    if (o.modules && typeof o.modules === 'object')   // alte Spielstände: je besessene Waffe ein Exemplar
      Object.keys(SP.MODULES).forEach(function (id) { const k = oldKey(id); if (k) s.inv[k] = 1; });
    if (!Object.keys(s.inv).length) s.inv['pistole:1'] = 1;

    s.slots = [];
    for (let i = 0; i <= CO; i++) {
      let k = Array.isArray(o.slots) ? o.slots[i] : null;
      if (k && !SP.parseKey(k)) k = oldKey(k);
      s.slots.push(k && SP.parseKey(k) ? k : null);
    }
    s.wing = Math.min(SP.WING_MAX, Math.max(0, Math.floor(+o.wing || 0)));
    s.bloom = o.bloom !== false;
    SP.save = s; SP.fixSlots();
    return s;
  }

  SP.load = function () {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
    normalize(raw);
  };
  SP.persist = function () {
    try { localStorage.setItem(KEY, JSON.stringify(SP.save)); return true; } catch (e) { return false; }
  };
  SP.exportSave = function () { return JSON.stringify(SP.save, null, 1); };
  SP.importSave = function (text) {
    let o;
    try { o = JSON.parse(text); } catch (e) { return false; }
    if (!o || typeof o !== 'object' || [1, 2, 3].indexOf(o.v) < 0) return false;
    normalize(o);
    SP.persist();
    return true;
  };
  SP.resetSave = function () { normalize(null); SP.persist(); };
  SP.completedCount = function () { return Object.keys(SP.save.completed).length; };

  /* ---------- Waffeninventar ---------- */
  SP.invCount = function (k) { return SP.save.inv[k] || 0; };
  SP.invAdd = function (id, lvl, n) {
    const k = SP.key(id, lvl);
    SP.save.inv[k] = (SP.save.inv[k] || 0) + (n || 1);
  };
  function invTake(k, n) {
    const inv = SP.save.inv;
    inv[k] = (inv[k] || 0) - n;
    if (inv[k] <= 0) delete inv[k];
    SP.fixSlots();
  }
  /* Kein Platz darf mehr Exemplare halten, als im Inventar liegen. */
  SP.fixSlots = function () {
    const used = {}, s = SP.save;
    for (let i = 0; i <= CO; i++) {
      const k = s.slots[i];
      if (!k) { s.slots[i] = null; continue; }
      used[k] = (used[k] || 0) + 1;
      if (used[k] > SP.invCount(k)) s.slots[i] = null;
    }
  };
  /* Die Waffenplätze des aktuellen Schiffs (Länge = Platzzahl des Schiffs). */
  SP.activeSlots = function () { return SP.save.slots.slice(0, SP.SHIPS[SP.save.ship].slots); };
  /* Exemplare, die nicht in einem Platz des aktuellen Schiffs stecken. */
  SP.freeCount = function (k) {
    return SP.invCount(k) - SP.activeSlots().filter(function (x) { return x === k; }).length - (SP.coSlot() === k ? 1 : 0);
  };
  /* Co-Pilot: eigener Waffenplatz, nur wenn das aktuelle Schiff einen gekauften Co-Pilot-Sitz hat. */
  SP.hasCopilot = function () { return SP.save.ships[SP.save.ship].eq.copilot > 0; };
  SP.coSlot = function () { return SP.hasCopilot() ? SP.save.slots[CO] : null; };
  SP.equipCo = function (k) {
    if (!SP.hasCopilot() || SP.freeCount(k) < 1) return false;
    SP.save.slots[CO] = k; return true;
  };
  SP.clearCo = function () { SP.save.slots[CO] = null; };
  /* Legt ein freies Exemplar in den ersten freien Platz des aktuellen Schiffs. */
  SP.equip = function (k) {
    const s = SP.save, n = SP.SHIPS[s.ship].slots, free = SP.activeSlots().indexOf(null);
    if (free < 0 || SP.freeCount(k) < 1) return false;
    const used = s.slots.filter(function (x) { return x === k; }).length;
    if (used >= SP.invCount(k))   // alle Exemplare stecken in Plätzen, die dieses Schiff nicht nutzt: von dort holen
      for (let i = CO - 1; i >= n; i--) if (s.slots[i] === k) { s.slots[i] = null; break; }
    s.slots[free] = k;
    return true;
  };

  /* Zwei gleiche Waffen gleicher Stufe -> eine der nächsten Stufe. */
  SP.canMerge = function (k) { const p = SP.parseKey(k); return !!p && p.lvl < SP.WEAPON_MAX_LVL && SP.invCount(k) >= 2; };
  SP.merge = function (k) {
    if (!SP.canMerge(k)) return false;
    const p = SP.parseKey(k);
    invTake(k, 2); SP.invAdd(p.id, p.lvl + 1, 1);
    return true;
  };
  /* Eine Waffe ab Stufe 2 -> zwei der Stufe darunter. */
  SP.split = function (k) {
    const p = SP.parseKey(k);
    if (!p || p.lvl < 2 || SP.invCount(k) < 1) return false;
    invTake(k, 1); SP.invAdd(p.id, p.lvl - 1, 2);
    return true;
  };
  /* Fusion: zwei Zutaten gleicher Stufe -> Fusionswaffe dieser Stufe. Liefert den nutzbaren Weg oder null. */
  SP.fuseRoute = function (id, lvl) {
    const rs = SP.fusionRoutes(id);
    for (let i = 0; i < rs.length; i++)
      if (SP.invCount(SP.key(rs[i][0], lvl)) >= 1 && SP.invCount(SP.key(rs[i][1], lvl)) >= 1) return rs[i];
    return null;
  };
  /* Höchste Stufe, auf der die Fusion gerade möglich ist (0 = gar nicht). */
  SP.fuseLevel = function (id) {
    for (let l = SP.WEAPON_MAX_LVL; l >= 1; l--) if (SP.fuseRoute(id, l)) return l;
    return 0;
  };
  SP.fuse = function (id, lvl) {
    const r = SP.fuseRoute(id, lvl);
    if (!r) return false;
    invTake(SP.key(r[0], lvl), 1); invTake(SP.key(r[1], lvl), 1); SP.invAdd(id, lvl, 1);
    return true;
  };
  /* Fusionswaffe wieder in ihre beiden Zutaten (gleiche Stufe) zerlegen. */
  SP.unfuse = function (k) {
    const p = SP.parseKey(k), rs = p ? SP.fusionRoutes(p.id) : [];
    if (!rs.length || SP.invCount(k) < 1) return false;
    invTake(k, 1); SP.invAdd(rs[0][0], p.lvl, 1); SP.invAdd(rs[0][1], p.lvl, 1);
    return true;
  };
  /* Zufälliger Waffen-Drop für eine Mission (missionNr 1-basiert): nur freigeschaltete Basiswaffen. */
  SP.rollWeaponDrop = function (missionNr) {
    const done = SP.completedCount(), c = SP.WEAPON_DROP;
    const ids = Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from && SP.MODULES[id].unlock <= done; });
    return { id: ids[Math.floor(Math.random() * ids.length)], lvl: missionNr >= c.lvl2From && Math.random() < c.lvl2Chance ? 2 : 1 };
  };

  /* ---------- Schiffswerte ---------- */
  /* Attributpunkte eines Schiffs; extra = zusätzliche Punkte (nur Testgelände). */
  SP.attrPoints = function (shipId, attr, extra) {
    return Math.min(ATTR_CAP, SP.save.ships[shipId].attrs[attr] + ((extra && extra[attr]) || 0));
  };
  /* Erhöht ein Attribut dauerhaft um n Punkte. Liefert false, wenn es schon voll ist. */
  SP.addAttrPoints = function (shipId, attr, n) {
    const a = SP.save.ships[shipId].attrs;
    if (a[attr] >= ATTR_CAP) return false;
    a[attr] = Math.min(ATTR_CAP, a[attr] + n);
    return true;
  };
  SP.newShip = function (id) {
    const ship = SP.save.ships[id] = { attrs: {}, eq: {}, wcool: [] };
    for (let i = 0; i <= CO; i++) ship.wcool.push(0);
    EQ.forEach(function (k) { ship.eq[k] = 0; });
    SP.ATTRS.forEach(function (a) { ship.attrs[a.id] = 0; });
  };

  /* Endwerte eines Schiffs: Grundwerte, Zusatzgeräte und Attributpunkte. */
  SP.shipStats = function (id, extra) {
    const d = SP.SHIPS[id], eq = SP.save.ships[id].eq, E = SP.EQUIP, EN = SP.ENERGY, f = {};
    SP.ATTRS.forEach(function (a) { f[a.id] = a.per * SP.attrPoints(id, a.id, extra) / SP.ATTR_PTS; });
    return {
      hull: d.hull * (1 + E.armor.mul * eq.armor) * (1 + f.hull * (1 + E.armor.scale * eq.armor)),
      shield: d.shield * (1 + (eq.shield >= 1 ? E.shield.mul : 0)) * (1 + f.shield * (1 + E.shield.scale * eq.shield)),
      regen: d.regen * (1 + (eq.shield >= 2 ? E.shield.fast : 0)) * (1 + f.regen),
      sDelay: 2.6 - (eq.shield >= 2 ? E.shield.delay : 0),
      speed: d.speed * (1 + (eq.boost >= 1 ? E.boost.mul : 0)) * (1 + f.speed * (1 + E.boost.scale * eq.boost)),
      agility: 1 + (eq.boost >= 2 ? E.boost.agile : 0),
      dmg: d.dmg,
      rate: d.rate * (1 + f.rate),
      crit: d.crit + f.crit,
      cd: d.skill.cd * (1 - f.cd),
      cool: d.cool * (1 + E.cooler.mul * eq.cooler) * (1 + f.cool * (1 + E.cooler.scale * eq.cooler)),
      repair: eq.repair ? E.repair.rate : 0,
      drawRepair: eq.repair ? EN.repair : 0,
      reach: SP.PICKUP_REACH * (eq.tractor ? E.tractor.reach : 1),
      energyGen: EN.gen * (1 + E.gen.mul * eq.gen) * (1 + f.energy),
      energyCap: EN.cap + EN.capPerGen * eq.gen,
      drawBoost: EN.boostBase + EN.boostExtra * eq.boost,
      drawShield: EN.shieldBase + EN.shieldExtra * eq.shield
    };
  };

  /* Profil einer einzelnen Waffe ("id:stufe"): Pistolen-Grundwerte, verändert durch die Daten der Waffe. */
  SP.buildWeapon = function (k, st) {
    const p = SP.parseKey(k) || { id: 'pistole', lvl: 1 }, d = SP.MODULES[p.id], m = d.m;
    const boost = Math.pow(SP.LVL_DMG, p.lvl - 1);
    const w = {
      key: SP.key(p.id, p.lvl), id: p.id, lvl: p.lvl, name: d.name + (p.lvl > 1 ? ' ' + p.lvl : ''), form: m.form || 'bullet', color: d.color,
      dmg: 10 * (m.dmg || 1) * boost, rate: 3 * (m.rate || 1), count: 1 + (m.count || 0),
      arc: m.arc || 0, jitter: 0.012 + (m.jitter || 0), speed: 560 * (m.speed || 1),
      pierce: m.pierce || 0, size: m.size || 1, burn: (m.burn || 0) * boost, explode: m.explode || 0,
      range: m.range || 1, width: m.width || 1, fireT: 0.3, ox: 0, on: true,
      heat: m.heat || (p.id === 'pistole' ? SP.HEAT.pistole : !d.from ? SP.HEAT.basis : d.from.length === 2 ? SP.HEAT.fusion : SP.HEAT.dreifach)
    };
    if (st) { w.dmg *= st.dmg; w.rate *= st.rate; w.burn *= st.dmg; }
    w.dps = w.dmg * w.rate * w.count;
    return w;
  };

  /* Hitzebilanz einer Bewaffnung: Erzeugung und Kühlung pro Sekunde, Sekunden bis zur Überhitzung
     (Infinity = Dauerfeuer möglich). */
  SP.heatInfo = function (weapons, st) {
    let gen = 0;
    weapons.forEach(function (w) { if (w.on) gen += w.heat; });
    return { gen: gen, cool: st.cool, secs: gen > st.cool ? 100 / (gen - st.cool) : Infinity };
  };

  /* Fertige Bewaffnung aus den Waffenplätzen (Einträge "id:stufe" oder null); leere Plätze entfallen,
     ganz ohne Waffe feuert eine Pistole. wcool = eingebaute Waffenkühler je Platz (letzter Eintrag: Co-Pilot). */
  const MUZZLES = [[0], [-9, 9], [0, -13, 13], [-7, 7, -19, 19], [0, -10, 10, -20, 20]];
  function cooled(w, on) {
    w.heatBase = w.heat; w.cooled = !!on; w.draw = on ? SP.WCOOL.draw : 0;
    if (on) w.heat = w.heatBase * (1 - SP.WCOOL.cut);
    return w;
  }
  SP.loadout = function (keys, st, coKey, wcool) {
    let list = [];
    keys.slice(0, SP.MAX_SLOTS).forEach(function (k, i) { if (k && SP.parseKey(k)) list.push({ k: k, c: wcool && wcool[i] }); });
    if (!list.length && !(coKey && SP.parseKey(coKey))) list = [{ k: 'pistole:1', c: wcool && wcool[0] }];
    const out = list.map(function (e, i) {
      const w = cooled(SP.buildWeapon(e.k, st), e.c);
      w.ox = MUZZLES[list.length - 1][i]; w.fireT = 0.3 + i * 0.07;
      return w;
    });
    if (coKey && SP.parseKey(coKey)) {   // Waffe des Co-Piloten: zielt selbstständig
      const w = cooled(SP.buildWeapon(coKey, st), wcool && wcool[CO]);
      w.aim = true; w.name = 'Co: ' + w.name; w.fireT = 0.5;
      out.push(w);
    }
    return out;
  };
  /* Bewaffnung des aktuellen Schiffs laut Spielstand. */
  SP.shipLoadout = function (st) {
    return SP.loadout(SP.activeSlots(), st, SP.coSlot(), SP.save.ships[SP.save.ship].wcool);
  };
  SP.CO_SLOT = CO;
})();
