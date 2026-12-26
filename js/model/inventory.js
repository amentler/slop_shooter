/* Inventar und Waffenplätze: ausrüsten, verschmelzen, teilen, fusionieren, zerlegen, Upgrades ein- und ausbauen,
   Belegung je Schiff (Schiffswechsel), Platzregel der leichten Fassungen.
   Bausteine ohne Credits und ohne Speichern. */
(function () {
  'use strict';
  const SP = window.SP, has = SP.has;
  const CO = SP.CO_SLOT;   // Index des Co-Pilot-Waffenplatzes in save.slots

  /* ---------- Waffeninventar ---------- */
  SP.invCount = function (k) { return SP.save.inv[k] || 0; };
  SP.invAdd = function (id, lvl, n, rate, crit, soll, v, stell) {
    const k = SP.key(id, lvl, rate, crit, soll, v, stell);
    SP.save.inv[k] = (SP.save.inv[k] || 0) + (n || 1);
    if (!SP.save.had) SP.save.had = {};
    SP.save.had[id] = 1;
    if (SP.learn) SP.learn(id);   // Besitz = bekannt (Rezeptbuch, js/model/recipes.js)
    return k;
  };
  function take(k) {
    const inv = SP.save.inv;
    inv[k] = (inv[k] || 0) - 1;
    if (inv[k] <= 0) delete inv[k];
  }
  /* Nimmt ein Exemplar heraus, legt seine eingebauten Upgrades zurück ins Inventar und erstattet den Preis seiner Veredelung –
     außer mit bleibt: dann übernimmt sie das Ergebnis. */
  function takeStripped(k, bleibt) {
    const p = SP.parseKey(k);
    take(k); SP.save.ups.rate += p.rate; SP.save.ups.crit += p.crit;
    if (!bleibt) SP.vErstatten(p.v);
    return p;
  }
  /* Entfernt ein Exemplar von k (Verkauf): eingebaute Upgrades wandern zurück ins Lager, der Preis der Veredelung in die Kasse; hielt
     eine Fassung das letzte Exemplar, wird sie leer. */
  SP.invRemove = function (k) {
    if (!SP.parseKey(k) || SP.invCount(k) < 1) return false;
    takeStripped(k); SP.fixSlots();
    return true;
  };
  function usedAll(k) { return SP.save.slots.filter(function (x) { return x === k; }).length; }
  /* Ein Exemplar dieser Waffe und Stufe: bevorzugt ein unveredeltes (sonst das am wenigsten veredelte), dann ein nicht ausgerüstetes,
     dann das mit den wenigsten Upgrades. not = Schlüssel, von dem ein Exemplar schon anderweitig verplant ist. */
  SP.findKey = function (id, lvl, not) {
    let best = null, score = 0;
    Object.keys(SP.save.inv).forEach(function (k) {
      const p = SP.parseKey(k), n = SP.save.inv[k] - (k === not ? 1 : 0);
      if (!p || p.id !== id || p.lvl !== lvl || n < 1) return;
      const sc = p.v * 1000 + (usedAll(k) < n ? 0 : 100) + p.rate + p.crit;
      if (best === null || sc < score) { best = k; score = sc; }
    });
    return best;
  };
  /* Geparkte Belegungen der Schiffe, die gerade nicht fliegen: fn(Schiff-ID, Liste). */
  function parked(fn) {
    const s = SP.save;
    Object.keys(s.ships).forEach(function (id) { if (id !== s.ship && Array.isArray(s.ships[id].slots)) fn(id, s.ships[id].slots); });
  }
  /* Kein Platz darf mehr Exemplare halten, als im Inventar liegen – gezählt über alle Plätze, auch die, die das
     aktuelle Schiff nicht nutzt (höhere Platznummern, Co-Pilot-Platz ohne Sitz). Gilt je Schiff für sich: dasselbe
     Exemplar darf in mehreren Schiffen eingetragen sein; wird es verbraucht, leert sich der Platz in jedem Schiff, das es
     nicht mehr decken kann. */
  SP.fixSlots = function () {
    const fix = function (list) {
      const used = {};
      for (let i = 0; i <= CO; i++) {
        const k = list[i];
        if (!k) { list[i] = null; continue; }
        used[k] = (used[k] || 0) + 1;
        if (used[k] > SP.invCount(k)) list[i] = null;
      }
    };
    fix(SP.save.slots);
    parked(function (id, list) { fix(list); });
  };
  /* Leichte Fassungen tragen keine aufladende Waffe. Steckt doch eine darin (älterer Spielstand, Entwicklerparameter),
     zieht sie in den ersten freien passenden Platz desselben Schiffs um; gibt es keinen, bleibt sie im Lager. Liefert
     die Zahl der Waffen, die ihren Platz verlassen haben. */
  SP.fitSlots = function () {
    let moved = 0;
    const fit = function (id, list) {
      const n = SP.SHIPS[id].slots;
      for (let i = 0; i < n; i++) {
        const k = list[i];
        if (!k || !SP.mountWhy(id, i, k)) continue;
        list[i] = null; moved++;
        for (let j = 0; j < n; j++) if (!list[j] && !SP.mountWhy(id, j, k)) { list[j] = k; break; }
      }
    };
    fit(SP.save.ship, SP.save.slots);
    parked(fit);
    return moved;
  };
  /* Schiffswechsel: Jedes Schiff merkt sich seine Belegung. Die des bisherigen Schiffs wird geparkt
     (save.ships[id].slots), die des neuen geholt. Fliegt das neue Schiff zum ersten Mal, übernimmt es die Waffen des
     bisherigen in der Reihenfolge der Plätze (mountOrder: Hauptfassung zuerst), soweit Plätze da sind und die Waffe
     hineinpasst. Liefert die Waffenschlüssel, die dabei keinen Platz fanden – sie liegen einfach im Lager. */
  SP.setShip = function (id) {
    const s = SP.save, left = [];
    if (!has(s.ships, id) || id === s.ship) return left;
    const old = s.slots, n = SP.SHIPS[id].slots;
    let list = s.ships[id].slots;
    if (!Array.isArray(list)) {
      SP.takeGear(s.ship, id);   // auch die Geräte ziehen beim ersten Flug mit um (js/model/items.js)
      list = old.map(function () { return null; });
      old.slice(0, SP.SHIPS[s.ship].slots).forEach(function (k) {
        if (!k) return;
        for (let j = 0; j < n; j++) if (!list[j] && !SP.mountWhy(id, j, k)) { list[j] = k; return; }
        left.push(k);
      });
      if (SP.hasCopilot() && old[CO]) { if (SP.fitCount(id, 'copilot') > 0) list[CO] = old[CO]; else left.push(old[CO]); }
    }
    s.ships[s.ship].slots = old.slice();
    delete s.ships[id].slots;
    s.ship = id; s.slots = list.slice();
    SP.fixSlots();
    return left;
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
  SP.hasCopilot = function () { return SP.fitCount(SP.save.ship, 'copilot') > 0; };
  SP.coSlot = function () { return SP.hasCopilot() ? SP.save.slots[CO] : null; };
  SP.equipCo = function (k) {
    if (!SP.hasCopilot() || !SP.invCount(k)) return false;
    if (SP.freeCount(k) + (SP.save.slots[CO] === k ? 1 : 0) < 1) return false;   // der Co-Platz gibt sein Exemplar frei
    return place(k, CO);
  };
  SP.clearCo = function () { SP.save.slots[CO] = null; };
  /* Legt ein freies Exemplar in einen Platz des aktuellen Schiffs (slot = bestimmter Platz, sonst der erste freie, in
     den die Waffe passt). Eine leichte Fassung nimmt keine aufladende Waffe (SP.mountWhy). */
  /* Schießt die Waffe id allein brauchbar? Träger, Fusionen und die Startwaffen ja; Rohstoffe und die übrigen Formgeber entfalten sich erst in einer Fusion. */
  SP.brauchbar = function (id) { const d = SP.MODULES[id]; return !!d && (!!d.from || SP.START_GEAR.indexOf(id + ':1') >= 0 || d.art === 'traeger'); };
  SP.equip = function (k, slot) {
    const s = SP.save, n = SP.SHIPS[s.ship].slots;
    if (slot === CO) return SP.equipCo(k);
    let at = slot >= 0 && slot < n ? slot : -1;
    if (at < 0) SP.activeSlots().some(function (x, i) { if (x || SP.mountWhy(s.ship, i, k)) return false; at = i; return true; });
    if (at < 0 || !SP.invCount(k) || SP.mountWhy(s.ship, at, k)) return false;
    const mine = s.slots[at] === k ? 1 : 0;   // der Zielplatz gibt sein Exemplar frei
    if (SP.freeCount(k) + mine < 1) return false;
    return place(k, at);
  };

  /* Verschmelzen, Teilen und Fusion verbrauchen Exemplare. Steckte eines davon in einem Platz, wandert das Ergebnis
     dorthin: consume() nimmt die Exemplare heraus und merkt sich die Belegung, refill() setzt das Ergebnis in den
     frei gewordenen Platz (bei mehreren zuerst in einen, den das aktuelle Schiff nutzt) – nur wenn es dort hineinpasst
     (eine Superwaffe nicht in eine leichte Fassung). In Schiffen, die gerade nicht fliegen, wird der Platz leer.
     v = Veredelung, die das Ergebnis übernimmt: Ein Exemplar mit ihr wird nicht erstattet, alle anderen schon. */
  function consume(keys, v) {
    const before = SP.save.slots.slice();
    keys.forEach(function (k) { const bleibt = v > 0 && SP.parseKey(k).v === v; if (bleibt) v = 0; takeStripped(k, bleibt); });
    SP.fixSlots();
    return before;
  }
  function refill(before, nk) {
    const s = SP.save;
    let at = -1;
    for (let i = 0; i <= CO; i++) if (before[i] && !s.slots[i] && !SP.mountWhy(s.ship, i, nk) && (at < 0 || (shown(i) && !shown(at)))) at = i;
    if (at >= 0 && usedAll(nk) < SP.invCount(nk)) s.slots[at] = nk;
    return nk;
  }
  /* Zwei Waffen gleichen Typs und gleicher Stufe -> eine der nächsten Stufe. Eingebaute Upgrades wandern zurück
     ins Inventar. Von zwei Veredelungen bleibt die höhere, die andere wird erstattet. mergePartner liefert das zweite Exemplar zu k (oder null). */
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
    const v = Math.max(pa.v, pb.v), before = consume([a, b], v);
    return refill(before, SP.invAdd(pa.id, pa.lvl + 1, 1, 0, 0, 0, v));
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
  /* Aus den Exemplaren keys (Schlüssel, auch mehrfach) wird eine Waffe id der Stufe lvl: Verbrauch, Upgrades und Fassung wie bei
     der Fusion. Steigt dabei eine Waffe derselben Art auf, bleibt die höchste Veredelung wie beim Verschmelzen. Was dazugekauft wurde, hat
     der Aufrufer bezahlt (SP.act.craft). */
  SP.mixFrom = function (keys, id, lvl) {
    const v = keys.reduce(function (m, k) { const p = SP.parseKey(k); return p.id === id ? Math.max(m, p.v) : m; }, 0), before = consume(keys, v);
    return refill(before, SP.invAdd(id, lvl, 1, 0, 0, 0, v));
  };
  /* Fusionswaffe wieder in ihre beiden Zutaten (gleiche Stufe) zerlegen. */
  SP.unfuse = function (k) {
    const p = SP.parseKey(k), rs = p && SP.zerlegbar(p.id) ? SP.fusionRoutes(p.id) : [];
    if (!rs.length || SP.invCount(k) < 1) return false;
    takeStripped(k); SP.fixSlots(); SP.invAdd(rs[0][0], p.lvl, 1); SP.invAdd(rs[0][1], p.lvl, 1);
    if (SP.learn) SP.learn(p.id);   // Zerlegen verrät die Zutaten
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
    parked(function (id, list) {   // ein anderes Schiff, das dieses Exemplar eingetragen hat, behält es
      const cnt = function (x) { return list.filter(function (y) { return y === x; }).length; };
      if (cnt(k) > SP.invCount(k) && cnt(nk) < SP.invCount(nk)) list[list.indexOf(k)] = nk;
    });
    return nk;
  }
  SP.invTausch = rekey;   // Veredeln (js/model/veredelung.js)
  /* Hebt ein Exemplar von k um eine Stufe – es bleibt in seiner Fassung und behält seine Upgrades und seine Veredelung (Aufwerten
     direkt an der Waffe, SP.quote). slot wie bei rekey. Liefert den neuen Schlüssel. */
  SP.raise = function (k, slot) {
    const p = SP.parseKey(k);
    if (!p || p.lvl >= SP.WEAPON_MAX_LVL || SP.invCount(k) < 1) return false;
    p.lvl++; p.stell++;   // auch eine gesenkte Waffe wird durch den Ausbau um eine Stufe stärker
    return rekey(k, SP.keyOf(p), slot);
  };
  /* Exemplare von k, die in keinem Schiff stecken – weder im aktuellen noch in einem geparkten. Gezählt werden nur
     Plätze, die das jeweilige Schiff nutzt (wie SP.freeCount). */
  SP.spareCount = function (k) {
    let most = SP.invCount(k) - SP.freeCount(k);
    parked(function (id, list) {
      const n = SP.SHIPS[id].slots, co = SP.fitCount(id, 'copilot') > 0;
      most = Math.max(most, list.filter(function (x, i) { return x === k && (i < n || (i === CO && co)); }).length);
    });
    return Math.max(0, SP.invCount(k) - most);
  };
  /* Andere eigene Schiffe, in denen k eingebaut ist (Waffe, mit gear = true ein Gerät): Namen für Hinweise. */
  SP.otherShips = function (k, gear) {
    const s = SP.save;
    return Object.keys(s.ships).filter(function (id) {
      if (id === s.ship) return false;
      return gear ? s.ships[id].fit[SP.parseGear(k).d.art].indexOf(k) >= 0 : (s.ships[id].slots || []).some(function (x, i) { return x === k && (i < SP.SHIPS[id].slots || (i === CO && SP.fitCount(id, 'copilot') > 0)); });
    }).map(function (id) { return SP.SHIPS[id].name; });
  };
  /* Baut ein Upgrade (kind = 'rate' | 'crit') in ein Exemplar der Waffe k ein. Liefert den neuen Schlüssel. */
  SP.canUp = function (k, kind) {
    const p = SP.parseKey(k);
    return !!p && has(SP.WUP, kind) && SP.save.ups[kind] > 0 && p[kind] < SP.WUP_MAX && SP.invCount(k) > 0;
  };
  SP.applyUp = function (k, kind, slot) {
    if (!SP.canUp(k, kind)) return false;
    const p = SP.parseKey(k);
    p[kind]++; SP.save.ups[kind]--;
    if (kind === 'rate') p.soll++;   // auch eine gedrosselte Waffe wird durch den Ausbau um eine Stufe schneller
    return rekey(k, SP.keyOf(p), slot);
  };
  /* Baut ein Upgrade wieder aus; es liegt danach im Inventar. */
  SP.removeUp = function (k, kind, slot) {
    const p = SP.parseKey(k);
    if (!p || !has(SP.WUP, kind) || p[kind] < 1 || SP.invCount(k) < 1) return false;
    p[kind]--; SP.save.ups[kind]++;
    return rekey(k, SP.keyOf(p), slot);
  };
  /* Stellt die Feuerrate eines Exemplars auf n (0 bis zur eingebauten Stufe). Eingebaut bleibt alles. */
  SP.setRate = function (k, n, slot) {
    const p = SP.parseKey(k);
    if (!p || p.rate < 1 || SP.invCount(k) < 1 || !(n >= 0 && n <= p.rate)) return false;
    p.soll = Math.floor(n);
    const nk = SP.keyOf(p);
    return nk === k ? k : rekey(k, nk, slot);
  };
  /* Stellt die Waffenstufe eines Exemplars auf n (1 bis zur eingebauten Stufe). Eingebaut bleibt alles. */
  SP.setLevel = function (k, n, slot) {
    const p = SP.parseKey(k);
    if (!p || SP.invCount(k) < 1 || !(n >= 1 && n <= p.lvl)) return false;
    p.stell = Math.floor(n);
    const nk = SP.keyOf(p);
    return nk === k ? k : rekey(k, nk, slot);
  };
})();
