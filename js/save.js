/* Starfall Protocol – Spielstand (localStorage + JSON-Export/Import), Waffeninventar und abgeleitete Werte. */
(function () {
  'use strict';
  const SP = window.SP;
  const KEY = 'starfall-protocol-save-v1';
  const ATTR_CAP = SP.ATTR_MAX * SP.ATTR_PTS;   // höchste Punktzahl je Attribut
  const EQ = SP.EQ_KINDS = ['boost', 'shield', 'gen', 'armor', 'cooler', 'repair', 'tractor', 'copilot'];
  const XSLOT = SP.EQ_SLOT = { boost: 'xBoost', shield: 'xShield', gen: 'xGen', armor: 'xArmor', cooler: 'xCooler', repair: 'xRepair', tractor: 'xTractor', copilot: 'xCopilot' };
  const CO = SP.MAX_SLOTS;   // Index des Co-Pilot-Waffenplatzes in save.slots
  const KEY_BROKEN = KEY + '-defekt';   // hier wird ein unlesbarer Speicherinhalt aufgehoben
  /* Nur eigene Schlüssel gelten als Kennung – "constructor", "toString" oder "__proto__" aus einem Spielstand nicht. */
  const has = SP.has = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };

  /* Waffen werden als "id:stufe" geführt, z. B. "gewehr:2"; mit eingebauten Upgrades als
     "id:stufe:feuerrate:krit", z. B. "gewehr:2:3:1". Gleiche Schlüssel stapeln sich im Inventar. */
  SP.key = function (id, lvl, rate, crit) { return id + ':' + lvl + (rate || crit ? ':' + (rate || 0) + ':' + (crit || 0) : ''); };
  SP.parseKey = function (k) {
    const p = String(k).split(':'), lvl = Math.floor(+p[1]), up = function (v) { return Math.min(SP.WUP_MAX, Math.max(0, Math.floor(+v || 0))); };
    return has(SP.MODULES, p[0]) && lvl >= 1 && lvl <= SP.WEAPON_MAX_LVL ? { id: p[0], lvl: lvl, rate: up(p[2]), crit: up(p[3]) } : null;
  };
  function norm(k) { const p = SP.parseKey(k); return p ? SP.key(p.id, p.lvl, p.rate, p.crit) : null; }

  function fresh() {
    return {
      v: 3, credits: 300, unlocked: 1, completed: {}, ship: 'vanguard',
      ships: {},                 // Schiff-ID -> { attrs: {Attribut: Punkte}, eq: {boost, shield, gen: gekaufte Zusatzgeräte} }
      inv: { 'pistole:1': 1 },   // Waffeninventar: "id:stufe" -> Anzahl (ausgerüstete zählen mit)
      ups: { rate: 0, crit: 0 }, // Waffen-Upgrades, die noch auf keiner Waffe sitzen
      slots: ['pistole:1'],      // Waffenplätze ("id:stufe" oder null); ein Schiff nutzt die ersten SHIPS[id].slots
      wing: 0,                   // dauerhafte Wingmen
      bloom: true,
      volFx: 2, volMu: 2         // Lautstärke Effekte / Musik: 0 aus, 1 leise, 2 mittel, 3 laut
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
    /* Kommen Missionen hinzu, schaltet eine bereits abgeschlossene letzte Mission die nächste frei. */
    while (s.unlocked < SP.LEVELS.length && s.completed[SP.LEVELS[s.unlocked - 1].id]) s.unlocked++;

    Object.keys(SP.SHIPS).forEach(function (id) {
      const src = o.ships && o.ships[id];
      if (!src && id !== 'vanguard') return;
      const ship = s.ships[id] = { attrs: {}, eq: {}, eqLvl: {} }, a = (src && src.attrs) || {}, e = (src && src.eq) || {};
      SP.ATTRS.forEach(function (at) {
        ship.attrs[at.id] = Math.min(ATTR_CAP, Math.max(0, Math.floor(+a[at.id] || 0) * (o.v === 1 ? 6 : 1)));
      });
      EQ.forEach(function (k) { ship.eq[k] = Math.min(SP.SHIPS[id][XSLOT[k]], Math.max(0, Math.floor(+e[k] || 0))); });
      EQ.forEach(function (k) {   // Stufe jedes Zusatzgeräts (1..EQ_MAX_LVL), je Platz einzeln
        const l = (src && src.eqLvl && src.eqLvl[k]) || [];
        ship.eqLvl[k] = [0, 1].map(function (i) { return Math.min(SP.EQ_MAX_LVL, Math.max(1, Math.floor(+l[i] || 1))); });
      });
      ship.wcool = [];   // Waffenkühler je Waffenplatz (letzter Eintrag: Co-Pilot)
      for (let i = 0; i <= CO; i++) ship.wcool.push(Math.min(SP.EQ_MAX_LVL, Math.max(0, Math.floor(+(src && Array.isArray(src.wcool) && src.wcool[i]) || 0))));   // 0 = kein Kühler, sonst Stufe
    });
    s.ship = typeof o.ship === 'string' && has(s.ships, o.ship) ? o.ship : 'vanguard';

    s.inv = {};
    if (o.inv && typeof o.inv === 'object')
      Object.keys(o.inv).forEach(function (k) {
        const p = SP.parseKey(k), n = Math.floor(+o.inv[k] || 0);
        if (p && n > 0) s.inv[norm(k)] = Math.min(9999, (s.inv[norm(k)] || 0) + n);
      });
    const oldKey = function (id) { return has(SP.MODULES, id) && has(o.modules, id) && o.modules[id] ? SP.key(id, Math.min(3, Math.max(1, Math.floor(+o.modules[id])))) : null; };
    if (o.modules && typeof o.modules === 'object')   // alte Spielstände: je besessene Waffe ein Exemplar
      Object.keys(SP.MODULES).forEach(function (id) { const k = oldKey(id); if (k) s.inv[k] = 1; });
    if (!Object.keys(s.inv).length) s.inv['pistole:1'] = 1;

    s.slots = [];
    for (let i = 0; i <= CO; i++) {
      let k = Array.isArray(o.slots) ? o.slots[i] : null;
      if (k && !SP.parseKey(k)) k = oldKey(k);
      s.slots.push(k ? norm(k) : null);
    }
    /* Waffen-Upgrades; früher waren Feuerrate und Krit Attribute des Schiffs: deren Punkte werden zu Upgrades. */
    Object.keys(SP.WUP).forEach(function (u) {
      let n = Math.floor(+(o.ups && o.ups[u]) || 0);
      Object.keys(o.ships || {}).forEach(function (id) { n += Math.floor(+(o.ships[id] && o.ships[id].attrs && o.ships[id].attrs[u]) || 0) * (o.v === 1 ? 6 : 1); });
      s.ups[u] = Math.min(9999, Math.max(0, n));
    });
    s.wing = Math.min(SP.WING_MAX, Math.max(0, Math.floor(+o.wing || 0)));
    s.bloom = o.bloom !== false;
    ['volFx', 'volMu'].forEach(function (k) { const v = Math.floor(+o[k]); s[k] = o[k] != null && v >= 0 && v <= 3 ? v : 2; });   // fehlt in alten Spielständen: mittel
    SP.save = s; SP.fixSlots();
    return s;
  }

  /* Ist der Speicherinhalt unlesbar, wird sein Rohtext unter einem zweiten Schlüssel aufgehoben, bevor ein neuer
     Spielstand entsteht; das Menü „Spielstand" weist darauf hin. */
  SP.load = function () {
    let text = null, raw = null;
    try { text = localStorage.getItem(KEY); } catch (e) { text = null; }
    if (text !== null) {
      try { raw = JSON.parse(text); } catch (e) { raw = null; }
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        raw = null;
        try { localStorage.setItem(KEY_BROKEN, text); } catch (e) { /* Speicher voll oder gesperrt */ }
      }
    }
    normalize(raw);
  };
  /* Rohtext eines aufgehobenen, unlesbaren Spielstands (null = keiner). */
  SP.brokenSave = function () { try { return localStorage.getItem(KEY_BROKEN); } catch (e) { return null; } };
  SP.dropBrokenSave = function () { try { localStorage.removeItem(KEY_BROKEN); } catch (e) { /* nichts zu tun */ } };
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
  SP.invAdd = function (id, lvl, n, rate, crit) {
    const k = SP.key(id, lvl, rate, crit);
    SP.save.inv[k] = (SP.save.inv[k] || 0) + (n || 1);
    return k;
  };
  function take(k) {
    const inv = SP.save.inv;
    inv[k] = (inv[k] || 0) - 1;
    if (inv[k] <= 0) delete inv[k];
  }
  /* Nimmt ein Exemplar heraus und legt seine eingebauten Upgrades zurück ins Inventar. */
  function takeStripped(k) {
    const p = SP.parseKey(k);
    take(k); SP.save.ups.rate += p.rate; SP.save.ups.crit += p.crit;
    return p;
  }
  function usedAll(k) { return SP.save.slots.filter(function (x) { return x === k; }).length; }
  /* Ein Exemplar dieser Waffe und Stufe: bevorzugt ein nicht ausgerüstetes, dann das mit den wenigsten Upgrades.
     not = Schlüssel, von dem ein Exemplar schon anderweitig verplant ist. */
  SP.findKey = function (id, lvl, not) {
    let best = null, score = 0;
    Object.keys(SP.save.inv).forEach(function (k) {
      const p = SP.parseKey(k), n = SP.save.inv[k] - (k === not ? 1 : 0);
      if (!p || p.id !== id || p.lvl !== lvl || n < 1) return;
      const sc = (usedAll(k) < n ? 0 : 100) + p.rate + p.crit;
      if (best === null || sc < score) { best = k; score = sc; }
    });
    return best;
  };
  /* Kein Platz darf mehr Exemplare halten, als im Inventar liegen – gezählt über alle Plätze, auch die, die das
     aktuelle Schiff nicht nutzt (höhere Platznummern, Co-Pilot-Platz ohne Sitz). */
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
  /* Nutzt das aktuelle Schiff diesen Platz? */
  function shown(i) { return i < SP.SHIPS[SP.save.ship].slots || (i === CO && SP.hasCopilot()); }
  /* Exemplare, die nicht in einem Platz des aktuellen Schiffs stecken. Exemplare in Plätzen, die dieses Schiff nicht
     nutzt, zählen als frei: place() holt sie von dort, sobald sie gebraucht werden. */
  SP.freeCount = function (k) {
    return SP.invCount(k) - SP.save.slots.filter(function (x, i) { return x === k && shown(i); }).length;
  };
  /* Setzt k in den Platz at. Stecken schon alle Exemplare in Plätzen, gibt ein Platz, den das aktuelle Schiff nicht
     nutzt, seines ab – so hält nie ein Schlüssel mehr Plätze, als Exemplare im Inventar liegen. */
  function place(k, at) {
    const s = SP.save;
    s.slots[at] = null;
    for (let i = CO; i >= 0 && usedAll(k) >= SP.invCount(k); i--) if (s.slots[i] === k && !shown(i)) s.slots[i] = null;
    if (usedAll(k) >= SP.invCount(k)) return false;
    s.slots[at] = k;
    return true;
  }
  /* Co-Pilot: eigener Waffenplatz, nur wenn das aktuelle Schiff einen gekauften Co-Pilot-Sitz hat. */
  SP.hasCopilot = function () { return SP.save.ships[SP.save.ship].eq.copilot > 0; };
  SP.coSlot = function () { return SP.hasCopilot() ? SP.save.slots[CO] : null; };
  SP.equipCo = function (k) {
    if (!SP.hasCopilot() || !SP.invCount(k)) return false;
    if (SP.freeCount(k) + (SP.save.slots[CO] === k ? 1 : 0) < 1) return false;   // der Co-Platz gibt sein Exemplar frei
    return place(k, CO);
  };
  SP.clearCo = function () { SP.save.slots[CO] = null; };
  /* Legt ein freies Exemplar in einen Platz des aktuellen Schiffs (slot = bestimmter Platz, sonst der erste freie). */
  SP.equip = function (k, slot) {
    const s = SP.save, n = SP.SHIPS[s.ship].slots;
    if (slot === CO) return SP.equipCo(k);
    const at = slot >= 0 && slot < n ? slot : SP.activeSlots().indexOf(null);
    if (at < 0 || !SP.invCount(k)) return false;
    const mine = s.slots[at] === k ? 1 : 0;   // der Zielplatz gibt sein Exemplar frei
    if (SP.freeCount(k) + mine < 1) return false;
    return place(k, at);
  };

  /* Verschmelzen, Teilen und Fusion verbrauchen Exemplare. Steckte eines davon in einem Platz, wandert das Ergebnis
     dorthin: consume() nimmt die Exemplare heraus und merkt sich die Belegung, refill() setzt das Ergebnis in den
     frei gewordenen Platz (bei mehreren zuerst in einen, den das aktuelle Schiff nutzt). */
  function consume(keys) {
    const before = SP.save.slots.slice();
    keys.forEach(takeStripped); SP.fixSlots();
    return before;
  }
  function refill(before, nk) {
    const s = SP.save;
    let at = -1;
    for (let i = 0; i <= CO; i++) if (before[i] && !s.slots[i] && (at < 0 || (shown(i) && !shown(at)))) at = i;
    if (at >= 0 && usedAll(nk) < SP.invCount(nk)) s.slots[at] = nk;
    return nk;
  }
  /* Zwei Waffen gleichen Typs und gleicher Stufe -> eine der nächsten Stufe. Eingebaute Upgrades wandern zurück
     ins Inventar. mergePartner liefert das zweite Exemplar zu k (oder null). */
  SP.mergePartner = function (k) {
    const p = SP.parseKey(k);
    if (!p || p.lvl >= SP.WEAPON_MAX_LVL || SP.invCount(k) < 1) return null;
    return SP.findKey(p.id, p.lvl, k);
  };
  SP.canMerge = function (k) { return !!SP.mergePartner(k); };
  SP.merge = function (a, b) {
    b = b || SP.mergePartner(a);
    const pa = SP.parseKey(a), pb = b && SP.parseKey(b);
    if (!pa || !pb || pa.id !== pb.id || pa.lvl !== pb.lvl || pa.lvl >= SP.WEAPON_MAX_LVL) return false;
    if (a === b ? SP.invCount(a) < 2 : SP.invCount(a) < 1 || SP.invCount(b) < 1) return false;
    const before = consume([a, b]);
    return refill(before, SP.invAdd(pa.id, pa.lvl + 1, 1));
  };
  /* Eine Waffe ab Stufe 2 -> zwei der Stufe darunter. */
  SP.split = function (k) {
    const p = SP.parseKey(k);
    if (!p || p.lvl < 2 || SP.invCount(k) < 1) return false;
    const before = consume([k]);
    refill(before, SP.invAdd(p.id, p.lvl - 1, 2));   // eines der beiden Teile übernimmt den Platz
    return true;
  };
  /* Fusion: zwei Zutaten gleicher Stufe -> Fusionswaffe dieser Stufe. Liefert den nutzbaren Weg oder null. */
  SP.fuseRoute = function (id, lvl) {
    const rs = SP.fusionRoutes(id);
    for (let i = 0; i < rs.length; i++)
      if (SP.findKey(rs[i][0], lvl) && SP.findKey(rs[i][1], lvl)) return rs[i];
    return null;
  };
  /* Höchste Stufe, auf der die Fusion gerade möglich ist (0 = gar nicht). */
  SP.fuseLevel = function (id) {
    for (let l = SP.WEAPON_MAX_LVL; l >= 1; l--) if (SP.fuseRoute(id, l)) return l;
    return 0;
  };
  /* Welche Fusion entsteht aus diesen beiden Waffen? (null = keine) */
  SP.fusionOf = function (idA, idB) {
    return Object.keys(SP.MODULES).filter(function (id) {
      return SP.fusionRoutes(id).some(function (r) { return (r[0] === idA && r[1] === idB) || (r[0] === idB && r[1] === idA); });
    })[0] || null;
  };
  /* ka/kb = bestimmte Exemplare (sonst werden passende gesucht). Upgrades der Zutaten wandern zurück ins Inventar. */
  SP.fuse = function (id, lvl, ka, kb) {
    if (!ka || !kb) {
      const r = SP.fuseRoute(id, lvl);
      if (!r) return false;
      ka = SP.findKey(r[0], lvl); kb = SP.findKey(r[1], lvl);
    }
    const pa = SP.parseKey(ka), pb = SP.parseKey(kb);
    if (!pa || !pb || pa.lvl !== lvl || pb.lvl !== lvl || SP.fusionOf(pa.id, pb.id) !== id || SP.invCount(ka) < 1 || SP.invCount(kb) < 1) return false;
    const before = consume([ka, kb]);
    return refill(before, SP.invAdd(id, lvl, 1));
  };
  /* Fusionswaffe wieder in ihre beiden Zutaten (gleiche Stufe) zerlegen. */
  SP.unfuse = function (k) {
    const p = SP.parseKey(k), rs = p ? SP.fusionRoutes(p.id) : [];
    if (!rs.length || SP.invCount(k) < 1) return false;
    takeStripped(k); SP.fixSlots(); SP.invAdd(rs[0][0], p.lvl, 1); SP.invAdd(rs[0][1], p.lvl, 1);
    return true;
  };

  /* ---------- Waffen-Upgrades ---------- */
  /* Tauscht ein Exemplar von k gegen nk. slot = Platz, dessen Exemplar gemeint ist; sonst ein freies Exemplar,
     und nur wenn alle ausgerüstet sind, das im ersten Platz. */
  function rekey(k, nk, slot) {
    const s = SP.save;
    if (slot >= 0 && s.slots[slot] === k) s.slots[slot] = nk;
    else if (usedAll(k) >= SP.invCount(k)) s.slots[s.slots.indexOf(k)] = nk;
    take(k); s.inv[nk] = (s.inv[nk] || 0) + 1;
    return nk;
  }
  /* Baut ein Upgrade (kind = 'rate' | 'crit') in ein Exemplar der Waffe k ein. Liefert den neuen Schlüssel. */
  SP.canUp = function (k, kind) {
    const p = SP.parseKey(k);
    return !!p && has(SP.WUP, kind) && SP.save.ups[kind] > 0 && p[kind] < SP.WUP_MAX && SP.invCount(k) > 0;
  };
  SP.applyUp = function (k, kind, slot) {
    if (!SP.canUp(k, kind)) return false;
    const p = SP.parseKey(k);
    p[kind]++; SP.save.ups[kind]--;
    return rekey(k, SP.key(p.id, p.lvl, p.rate, p.crit), slot);
  };
  /* Baut ein Upgrade wieder aus; es liegt danach im Inventar. */
  SP.removeUp = function (k, kind, slot) {
    const p = SP.parseKey(k);
    if (!p || !has(SP.WUP, kind) || p[kind] < 1 || SP.invCount(k) < 1) return false;
    p[kind]--; SP.save.ups[kind]++;
    return rekey(k, SP.key(p.id, p.lvl, p.rate, p.crit), slot);
  };
  /* Zufälliger Waffen-Drop für eine Mission (missionNr 1-basiert): nur freigeschaltete Basiswaffen. */
  SP.rollWeaponDrop = function (missionNr) {
    const done = SP.completedCount(), row = SP.dropLevels(missionNr);
    const ids = Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from && SP.MODULES[id].unlock <= done; });
    const id = ids[Math.floor(Math.random() * ids.length)];
    let r = Math.random() * row.reduce(function (a, b) { return a + b; }, 0), lvl = 1;
    for (let i = 0; i < row.length; i++) { r -= row[i]; if (r < 0) { lvl = i + 1; break; } }
    return { id: id, lvl: Math.min(SP.WEAPON_MAX_LVL - 1, lvl) };   // die höchste Stufe entsteht nur durch Verschmelzen
  };
  /* Stufenverteilung der Waffen-Drops einer Mission (Gewichte für Stufe 1, 2, …; SP.WEAPON_DROP.lvl) und die höchste Stufe darin. */
  SP.dropLevels = function (missionNr) { const t = SP.WEAPON_DROP.lvl; return t[Math.max(0, Math.min(t.length, missionNr) - 1)]; };
  SP.dropMaxLvl = function (missionNr) { let m = 1; SP.dropLevels(missionNr).forEach(function (w, i) { if (w > 0) m = i + 1; }); return m; };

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
    const ship = SP.save.ships[id] = { attrs: {}, eq: {}, eqLvl: {}, wcool: [] };
    for (let i = 0; i <= CO; i++) ship.wcool.push(0);
    EQ.forEach(function (k) { ship.eq[k] = 0; ship.eqLvl[k] = [1, 1]; });
    SP.ATTRS.forEach(function (a) { ship.attrs[a.id] = 0; });
  };

  /* Verstärkung eines Attributs durch die Zusatzgeräte: Summe über alle eingebauten Geräte der passenden Art,
     je Gerätestufe EQ_STEP. Die Wirkung eines Attributpunkts ist Grundwirkung × (1 + attrAmp). */
  SP.attrAmp = function (id, attr) {
    const ship = SP.save.ships[id];
    let s = 0;
    EQ.forEach(function (k) {
      if (SP.EQUIP[k].attr !== attr) return;
      for (let i = 0; i < ship.eq[k]; i++) s += SP.EQUIP[k].scale * SP.EQ_STEP * ship.eqLvl[k][i];
    });
    return s;
  };

  /* Endwerte eines Schiffs: Grundwerte, Zusatzgeräte und Attributpunkte. */
  SP.shipStats = function (id, extra) {
    const d = SP.SHIPS[id], ship = SP.save.ships[id], eq = ship.eq, lv = ship.eqLvl, E = SP.EQUIP, EN = SP.ENERGY, f = {};
    SP.ATTRS.forEach(function (a) { f[a.id] = a.per * SP.attrPoints(id, a.id, extra) / SP.ATTR_PTS * (1 + SP.attrAmp(id, a.id)); });
    return {
      hull: d.hull * (1 + E.armor.mul * eq.armor) * (1 + f.hull),
      shield: d.shield * (1 + (eq.shield >= 1 ? E.shield.mul : 0)) * (1 + f.shield),
      regen: d.regen * (1 + (eq.shield >= 2 ? E.shield.fast : 0)) * (1 + f.regen),
      sDelay: 2.6 - (eq.shield >= 2 ? E.shield.delay : 0),
      speed: d.speed * (1 + (eq.boost >= 1 ? E.boost.mul : 0)) * (1 + f.speed),
      agility: 1 + (eq.boost >= 2 ? E.boost.agile : 0),
      dmg: d.dmg,
      rate: d.rate,
      crit: d.crit,
      cd: d.skill.cd * (1 - f.cd),
      cool: d.cool * (1 + E.cooler.mul * eq.cooler) * (1 + f.cool),
      repair: eq.repair ? E.repair.rate * (1 + E.repair.per * (lv.repair[0] - 1)) : 0,
      drawRepair: eq.repair ? EN.repair : 0,
      reach: SP.PICKUP_REACH * (eq.tractor ? E.tractor.reach + E.tractor.per * (lv.tractor[0] - 1) : 1),
      coDmg: 1 + E.copilot.per * (lv.copilot[0] - 1),
      energyGen: EN.gen * (1 + E.gen.mul * eq.gen) * (1 + f.energy),
      energyCap: EN.cap + EN.capPerGen * eq.gen,
      drawBoost: EN.boostBase + EN.boostExtra * eq.boost,
      drawShield: EN.shieldBase + EN.shieldExtra * eq.shield
    };
  };

  /* Profil einer einzelnen Waffe ("id:stufe"): Pistolen-Grundwerte, verändert durch die Daten der Waffe. */
  SP.buildWeapon = function (k, st) {
    const p = SP.parseKey(k) || { id: 'pistole', lvl: 1, rate: 0, crit: 0 }, d = SP.MODULES[p.id], m = d.m, H = SP.HEAT;
    const boost = Math.pow(SP.LVL_DMG, p.lvl - 1), form = m.form || 'bullet';
    const w = {
      key: SP.key(p.id, p.lvl, p.rate, p.crit), id: p.id, lvl: p.lvl, upRate: p.rate, upCrit: p.crit,
      name: d.name + (p.lvl > 1 ? ' ' + p.lvl : ''), form: form, color: d.color,
      dmg: 10 * (m.dmg || 1) * boost, rate: 3 * (m.rate || 1) * (1 + SP.WUP.rate.per * p.rate), count: 1 + (m.count || 0),
      crit: (st ? st.crit : 0.05) + SP.WUP.crit.per * p.crit,
      arc: m.arc || 0, jitter: 0.012 + (m.jitter || 0), speed: 560 * (m.speed || 1),
      pierce: m.pierce || 0, size: m.size || 1, burn: (m.burn || 0) * boost, explode: m.explode || 0,
      range: m.range || 1, width: m.width || 1, fireT: 0.3, ox: 0, on: true, c2: d.c2, c3: d.c3, rb: !!d.rainbow, tg: {}
    };
    (d.from || [p.id]).forEach(function (b) { w.tg[b] = true; });   // enthaltene Basiswaffen bestimmen die Form der Geschosse
    w.wave = m.wave || 0; w.rocket = !!m.rocket; w.homing = (form === 'bullet' || form === 'orb') && !!m.homing;
    if (m.homing && !w.homing) w.aim = true;   // Strahlen und Flammen richten sich selbst aus
    if (st) { w.dmg *= st.dmg; w.rate *= st.rate; w.burn *= st.dmg; }
    /* Hitze pro Sekunde = Hitze je Geschoss × Schüsse pro Sekunde × Geschosse pro Schuss */
    w.heatShot = H[form] * (m.heat || 1) * (!d.from ? 1 : d.from.length === 2 ? H.fusion : H.dreifach);
    w.heat = w.heatShot * w.rate * w.count;
    w.dps = w.dmg * w.rate * w.count * (1 + w.crit);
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
  function cooled(w, lvl) {   // lvl = Stufe des Waffenkühlers an diesem Platz (0 = keiner)
    w.heatBase = w.heat; w.cooled = lvl > 0; w.cut = SP.wcoolCut(lvl || 0); w.draw = lvl > 0 ? SP.WCOOL.draw : 0;
    w.heat = w.heatBase * (1 - w.cut);
    return w;
  }
  SP.loadout = function (keys, st, coKey, wcool) {
    let list = [];
    keys.slice(0, SP.MAX_SLOTS).forEach(function (k, i) { if (k && SP.parseKey(k)) list.push({ k: k, c: wcool && wcool[i] }); });
    if (!list.length && !(coKey && SP.parseKey(coKey))) list = [{ k: 'pistole:1', c: wcool && wcool[0] }];
    const out = list.map(function (e, i) {
      const w = cooled(SP.buildWeapon(e.k, st), e.c);
      w.fireT = 0.3 + i * 0.07;   // alle Waffen feuern aus derselben Mündung, leicht zeitversetzt
      return w;
    });
    if (coKey && SP.parseKey(coKey)) {   // Waffe des Co-Piloten: zielt selbstständig
      const w = cooled(SP.buildWeapon(coKey, st), wcool && wcool[CO]);
      const cm = (st && st.coDmg) || 1;   // Stufe des Co-Pilot-Sitzes
      w.dmg *= cm; w.burn *= cm; w.dps *= cm;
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
