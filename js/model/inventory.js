/* Inventar und Waffenplätze: ausrüsten, verschmelzen, teilen, fusionieren, zerlegen, Upgrades ein- und ausbauen.
   Bausteine ohne Credits und ohne Speichern. */
(function () {
  'use strict';
  const SP = window.SP, has = SP.has;
  const CO = SP.CO_SLOT;   // Index des Co-Pilot-Waffenplatzes in save.slots

  /* ---------- Waffeninventar ---------- */
  SP.invCount = function (k) { return SP.save.inv[k] || 0; };
  SP.invAdd = function (id, lvl, n, rate, crit) {
    const k = SP.key(id, lvl, rate, crit);
    SP.save.inv[k] = (SP.save.inv[k] || 0) + (n || 1);
    if (SP.learn) SP.learn(id);   // Besitz = bekannt (Rezeptbuch, js/model/recipes.js)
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
  /* Entfernt ein Exemplar von k (Verkauf): eingebaute Upgrades wandern zurück ins Lager; hielt eine Fassung das letzte
     Exemplar, wird sie leer. */
  SP.invRemove = function (k) {
    if (!SP.parseKey(k) || SP.invCount(k) < 1) return false;
    takeStripped(k); SP.fixSlots();
    return true;
  };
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
})();
