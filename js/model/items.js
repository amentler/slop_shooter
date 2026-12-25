/* Geräte als Gegenstände: Lager, Fassungen je Schiff, Umwandlung alter Spielstände, Wirkung (+x, ×y) und Preise.
   Spielstand: save.gear = { "<Gerät>:<Stufe>": Anzahl } – alle Exemplare, eingebaute zählen mit; ein gültiges Feld gear heißt
               zugleich „umgewandelt". Veredelt (js/model/veredelung.js) steht die Veredelung dahinter: "<Gerät>:<Stufe>:<v>".
               save.ships[id].fit = { Art: [Schlüssel oder null je Fassung] }, dazu fit.wcool = je Waffenplatz (letzter: Kanzel).
   Wie bei den Waffen darf ein Exemplar in mehreren Schiffen eingetragen sein (es fliegt immer nur eines); je Schiff zählt es
   einmal. eq, eqLvl und wcool je Schiff bleiben als Abschrift des alten Stands stehen und werden nur noch hier und in
   refund.js gelesen. Bausteine ohne Speichern; Handlungen stehen in actions.js. */
(function () {
  'use strict';
  const SP = window.SP, has = SP.has, CO = SP.CO_SLOT, KINDS = SP.EQ_KINDS.concat(['wcool']);
  SP.GEAR_ALL = KINDS;

  /* ---------- Schlüssel und Lager ---------- */
  /* Höchststufe eines Geräts */
  SP.gearMax = function (id) { return SP.EQ_MAX_LVL + (SP.ITEMS[id].teuer || []).length; };
  SP.gearKey = function (id, lvl, v) { return id + ':' + (lvl || 1) + (v ? ':' + v : ''); };
  SP.parseGear = function (k) {
    if (typeof k !== 'string') return null;
    const p = k.split(':'), l = Math.floor(+p[1]);
    return has(SP.ITEMS, p[0]) && (p.length === 2 || p.length === 3) && l >= 1 && l <= SP.gearMax(p[0]) ? { id: p[0], lvl: l, v: SP.vLesen(p[2]), d: SP.ITEMS[p[0]] } : null;
  };
  SP.gearCount = function (k) { return SP.save.gear[k] || 0; };
  /* Exemplare eines Geräts über alle Stufen (bestimmt den Preis des nächsten). */
  SP.gearOwned = function (id) { let n = 0; Object.keys(SP.save.gear).forEach(function (k) { if (SP.parseGear(k).id === id) n += SP.save.gear[k]; }); return n; };
  function add(k, n) { const g = SP.save.gear; g[k] = (g[k] || 0) + n; if (g[k] <= 0) delete g[k]; }
  SP.gearAdd = function (id, lvl, n, v) { const k = SP.gearKey(id, lvl, v); add(k, n || 1); return k; };
  /* Nimmt ein Exemplar heraus, das verkauft wird; den Preis seiner Veredelung gibt es zurück. Leert die Fassungen nicht (SP.fixFit). */
  SP.gearWeg = function (k) { add(k, -1); SP.vErstatten(SP.parseGear(k).v); };

  /* ---------- Fassungen ---------- */
  function emptyFit(ship) {
    const f = {};
    KINDS.forEach(function (k) { f[k] = []; for (let i = 0; i < listLen(ship, k); i++) f[k].push(null); });
    return f;
  }
  function listLen(ship, kind) { return kind === 'wcool' ? CO + 1 : SP.SHIPS[ship][SP.EQ_SLOT[kind]]; }
  /* Gibt es diese Fassung am Schiff? Kühlplätze gibt es je Waffenplatz, den der Kanzel nur mit Co-Pilot-Sitz. */
  SP.fitThere = function (ship, kind, i) {
    if (KINDS.indexOf(kind) < 0 || !(i >= 0) || i >= listLen(ship, kind)) return false;
    return kind !== 'wcool' || i < SP.SHIPS[ship].slots || (i === CO && SP.fitCount(ship, 'copilot') > 0);
  };
  SP.fitAt = function (ship, kind, i) { return SP.save.ships[ship].fit[kind][i] || null; };
  SP.fitCount = function (ship, kind) { return SP.save.ships[ship].fit[kind].filter(Boolean).length; };
  function uses(ship, k) { const p = SP.parseGear(k); return SP.save.ships[ship].fit[p.d.art].filter(function (x) { return x === k; }).length; }
  /* Exemplare von k, die nicht im aktuellen Schiff stecken; gearSpare: die in gar keinem Schiff stecken (verkäuflich). */
  SP.gearFree = function (k) { return SP.gearCount(k) - uses(SP.save.ship, k); };
  SP.gearSpare = function (k) { return SP.gearCount(k) - Object.keys(SP.save.ships).reduce(function (m, id) { return Math.max(m, uses(id, k)); }, 0); };
  /* Kein Schiff trägt mehr Exemplare, als es gibt. */
  SP.fixFit = function () {
    Object.keys(SP.save.ships).forEach(function (id) {
      const used = {}, f = SP.save.ships[id].fit;
      KINDS.forEach(function (kind) { f[kind].forEach(function (k, i) { if (k && !SP.fitThere(id, kind, i)) f[kind][i] = k = null; if (k && (used[k] = (used[k] || 0) + 1) > SP.gearCount(k)) f[kind][i] = null; }); });
      if (!f.copilot.some(Boolean)) f.wcool[CO] = null;   // ohne Sitz gibt es den Kühlplatz der Kanzel nicht
    });
  };
  /* Erste leere Fassung der Art am aktuellen Schiff, −1 = keine. */
  SP.fitOpen = function (kind) {
    const l = SP.save.ships[SP.save.ship].fit[kind];
    for (let i = 0; i < l.length; i++) if (!l[i] && SP.fitThere(SP.save.ship, kind, i)) return i;
    return -1;
  };
  /* Setzt k (null = leeren) in die Fassung; was darin steckte, liegt danach im Lager. */
  SP.setFit = function (kind, i, k) {
    if (!SP.fitThere(SP.save.ship, kind, i)) return false;
    const f = SP.save.ships[SP.save.ship].fit;
    if (k) { const p = SP.parseGear(k); if (!p || p.d.art !== kind || SP.gearFree(k) + (f[kind][i] === k ? 1 : 0) < 1) return false; }
    f[kind][i] = k || null;
    SP.fixFit();
    return true;
  };
  /* Hebt ein Exemplar um eine Stufe (seine Veredelung bleibt); at = { kind, slot } meint das eingebaute, sonst ein Exemplar aus dem
     Lager. Andere Schiffe, die dieses Exemplar eingetragen haben, behalten es. */
  SP.gearRaise = function (k, at) { const p = SP.parseGear(k); return SP.gearTausch(k, SP.gearKey(p.id, p.lvl + 1, p.v), at); };
  /* Aus einem Exemplar von k wird nk (dasselbe Gerät, andere Stufe oder Veredelung); at wie oben. */
  SP.gearTausch = function (k, nk, at) {
    const p = SP.parseGear(k), s = SP.save;
    add(k, -1); add(nk, 1);
    if (at) s.ships[s.ship].fit[at.kind][at.slot] = nk;
    Object.keys(s.ships).forEach(function (id) {
      const l = s.ships[id].fit[p.d.art];
      if (uses(id, k) > SP.gearCount(k) && uses(id, nk) < SP.gearCount(nk)) l[l.indexOf(k)] = nk;
    });
    SP.fixFit();
    return nk;
  };
  /* Erster Flug mit einem Schiff: es übernimmt die Geräte des bisherigen, soweit es Fassungen der Art hat. */
  SP.takeGear = function (from, to) {
    const a = SP.save.ships[from].fit, b = SP.save.ships[to].fit;
    if (KINDS.some(function (k) { return b[k].some(Boolean); })) return;
    KINDS.forEach(function (kind) {
      a[kind].forEach(function (k, i) {
        if (!k) return;
        const at = kind === 'wcool' ? i : b[kind].indexOf(null);
        if (at >= 0 && SP.fitThere(to, kind, at)) b[kind][at] = k;
      });
    });
  };

  /* ---------- Gerätefund ----------
     Nach jedem ernsthaften Flug bringt das Schiff ein Gerät mit, auch nach einer Niederlage (Regeln: SP.GEAR_FIND in items.js der
     Daten): erst füllt es eine leere Fassung, danach hebt es das niedrigste eingebaute Gerät um eine Stufe. Wer nichts kauft,
     bekommt so Schild, Hülle und Kühlung aus Funden. Meldet { id, lvl, neu } oder null, wenn alles voll ist. */
  SP.gearFind = function (credits, reward) {
    const B = SP.GEAR_FIND, s = SP.save, id = s.ship, fit = s.ships[id].fit;
    if (!(credits >= B.min * reward)) return null;
    for (const kind of B.order) {
      const at = SP.fitOpen(kind);
      if (at < 0) continue;
      const it = kind === 'wcool' ? 'wkuehler' : SP.ITEM_OF[kind][at];
      SP.setFit(kind, at, SP.gearAdd(it, 1));
      return { id: it, lvl: 1, neu: true };
    }
    let best = null;
    const cap = Math.min(SP.EQ_MAX_LVL, B.cap + SP.completedCount());
    B.order.forEach(function (kind) {
      fit[kind].forEach(function (k, i) { const p = SP.parseGear(k); if (p && p.lvl < cap && (!best || p.lvl < best.p.lvl)) best = { p: p, k: k, kind: kind, slot: i }; });
    });
    if (!best) return null;
    SP.gearRaise(best.k, best);
    return { id: best.p.id, lvl: best.p.lvl + 1, neu: false };
  };

  /* ---------- Spielstand ---------- */
  SP.newFit = function (id) { SP.save.ships[id].fit = emptyFit(id); };
  function converted(o) { return !!o && !!o.gear && typeof o.gear === 'object' && !Array.isArray(o.gear); }
  SP.gearDone = converted;
  /* Liest gear und fit aus o oder wandelt eq, eqLvl und wcool einmalig um (s trägt sie schon bereinigt). Aufruf aus normalize. */
  SP.loadGear = function (s, o) {
    s.gear = {};
    const put = function (k, n) { s.gear[k] = Math.min(999, (s.gear[k] || 0) + n); };
    const done = converted(o);
    if (done) Object.keys(o.gear).forEach(function (k) { const n = Math.floor(+o.gear[k] || 0), p = SP.parseGear(k); if (p && n > 0) put(SP.gearKey(p.id, p.lvl, p.v), n); });
    Object.keys(s.ships).forEach(function (id) {
      const ship = s.ships[id], fit = ship.fit = emptyFit(id), src = done && o.ships && o.ships[id] && o.ships[id].fit;
      if (done) {
        KINDS.forEach(function (kind) { fit[kind].forEach(function (x, i) { const k = src && Array.isArray(src[kind]) ? src[kind][i] : null, p = SP.parseGear(k); if (p && p.d.art === kind) fit[kind][i] = SP.gearKey(p.id, p.lvl, p.v); }); });
        return;
      }
      SP.EQ_KINDS.forEach(function (kind) {
        for (let i = 0; i < ship.eq[kind]; i++) { const k = SP.gearKey(SP.ITEM_OF[kind][i], ship.eqLvl[kind][i]); put(k, 1); fit[kind][i] = k; }
      });
      ship.wcool.forEach(function (l, i) {   // ein Kühler an einem Platz, den es nicht (mehr) gibt, liegt im Lager
        if (!l) return;
        const k = SP.gearKey('wkuehler', l);
        put(k, 1);
        if (i < SP.SHIPS[id].slots || (i === CO && ship.eq.copilot > 0)) fit.wcool[i] = k;
      });
    });
  };
  /* Rüstet ein Schiff mit Geräten nach alter Zählweise aus: eq = { Art: Anzahl }, lvl = Stufe oder { Art: [Stufe, Stufe] }, wcool
     = Stufe je Waffenplatz oder eine für alle; über der Höchststufe eines Geräts gilt diese. Nur für Entwicklerparameter, Prüfungen und Messwerkzeuge. */
  SP.devFit = function (id, eq, lvl, wcool) {
    const fit = SP.save.ships[id].fit;
    Object.keys(eq || {}).forEach(function (kind) {
      fit[kind] = fit[kind].map(function (x, i) { const id = SP.ITEM_OF[kind][i]; return i < eq[kind] ? SP.gearKey(id, Math.min(SP.gearMax(id), (lvl && (lvl[kind] ? lvl[kind][i] : +lvl)) || 1)) : null; });
    });
    if (wcool !== undefined) fit.wcool = fit.wcool.map(function (x, i) { const l = Array.isArray(wcool) ? wcool[i] : wcool; return l && SP.fitThere(id, 'wcool', i) ? SP.gearKey('wkuehler', l) : null; });
    KINDS.forEach(function (kind) { fit[kind].forEach(function (k) { if (k && SP.gearCount(k) < uses(id, k)) SP.save.gear[k] = uses(id, k); }); });
  };

  /* ---------- Wirkung ---------- */
  SP.gearX = function (id, lvl) { const d = SP.ITEMS[id]; return d.x + d.xl * (lvl - 1); };
  SP.gearY = function (id, lvl) { const d = SP.ITEMS[id]; return d.y + d.yl * (lvl - 1); };
  /* Summe aller Geräte eines Schiffs: x je Schiffswert, y je Attribut (ohne Attribut: je Wert), fx je Zusatzeffekt, v = wirkende
     Veredelung je Schiffswert, den sie als Ganzes verstärkt (js/model/veredelung.js; ohne betretenen Lauf leer). */
  SP.fitScale = function (ship, kind) { const k = SP.SHIPS[ship].klein; return k && k[kind] || 1; };   // kleine Fassung: Anteil der Wirkung, den ein Gerät darin hat
  SP.gearSum = function (ship) {
    const r = { x: {}, y: {}, fx: {}, v: {} }, f = SP.save.ships[ship].fit;
    SP.EQ_KINDS.forEach(function (kind) {
      f[kind].forEach(function (k) {
        const p = SP.parseGear(k);
        if (!p) return;
        const d = p.d, at = d.attr || d.wert, m = SP.fitScale(ship, kind);
        r.x[d.wert] = (r.x[d.wert] || 0) + SP.gearX(p.id, p.lvl) * SP.vMalX(p) * m; r.y[at] = (r.y[at] || 0) + SP.gearY(p.id, p.lvl) * m;
        Object.keys(d.fx || {}).forEach(function (e) { r.fx[e] = (r.fx[e] || 0) + d.fx[e]; });
        if (SP.vWirkt(p.v)) r.v[d.wert] = (r.v[d.wert] || 0) + p.v * m;
      });
    });
    return r;
  };
  /* Stufe des Waffenkühlers je Waffenplatz (0 = keiner), letzter Eintrag: Kanzel. */
  SP.wcoolOf = function (ship) { return SP.save.ships[ship].fit.wcool.map(function (k) { const p = SP.parseGear(k); return p ? p.lvl : 0; }); };
  /* Schiffswerte, wenn in der Fassung k steckte (null = leer) – ohne etwas zu ändern. */
  SP.gearTry = function (kind, i, k) {
    const id = SP.save.ship, l = SP.save.ships[id].fit[kind], was = l[i];
    l[i] = k; const st = SP.shipStats(id); l[i] = was;
    return st;
  };

  /* ---------- Preise ---------- */
  SP.itemPrice = function (id) { return SP.ITEMS[id].price[SP.gearOwned(id) ? 1 : 0]; };
  /* SP.itemSell ohne den Preis der Veredelung, der beim Verkauf voll zurückkommt (SP.vWert) */
  SP.itemWert = function (k) { return SP.itemSell(k) - SP.vWert(SP.parseGear(k).v); };
  SP.itemUpCost = function (id, lvl) { return lvl >= SP.EQ_MAX_LVL ? SP.ITEMS[id].teuer[lvl - SP.EQ_MAX_LVL] : SP.roundPrice(SP.ITEMS[id].price[0] * Math.pow(SP.EQ_UP, lvl - 1)); };
  SP.itemSell = function (k) {
    const p = SP.parseGear(k);
    let sum = p.d.price[0];
    for (let l = 1; l < p.lvl; l++) sum += SP.itemUpCost(p.id, l);
    return SP.roundPrice(sum * SP.SELL) + SP.vWert(p.v);
  };
})();
