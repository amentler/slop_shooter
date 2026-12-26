/* Vom Bauen zum Einbauen: kombinieren mit Ziel-Fassung (SP.act.craft), einbauen und tauschen (SP.act.install), Rücknahme
   dieser beiden Vorgänge (SP.act.undo) und die Marke „Neu" im Lager. Die Regeln, was woraus entsteht, stehen in recipes.js,
   der Verbrauch der Exemplare in inventory.js.
   Jeder Vorgang ist in sich abgeschlossen und sofort gespeichert: Das Ergebnis liegt im Lager oder sitzt im Schiff, bevor die
   Oberfläche danach fragt – ein Abbruch an beliebiger Stelle verliert nichts. */
(function () {
  'use strict';
  const SP = window.SP, A = SP.act, CO = SP.CO_SLOT;
  const NEU_MAX = 24;   // so viele Waffen tragen höchstens zugleich die Marke
  const UNDO_MAX = 6;   // so viele Schritte lassen sich nacheinander zurücknehmen

  /* ---------- Marke „Neu" ----------
     save.neu = Waffenschlüssel, neueste zuerst: Gefundenes, Gekauftes und Gebautes, das noch niemand angesehen hat. */
  SP.markNew = function (k) {
    const s = SP.save;
    s.neu = [k].concat((s.neu || []).filter(function (x) { return x !== k && SP.invCount(x) > 0; })).slice(0, NEU_MAX);
  };
  /* Rang unter den neuen Waffen (0 = neueste), −1 = nicht neu. Was ganz im Schiff steckt, ist nicht mehr neu. */
  SP.newRank = function (k) { return SP.freeCount(k) > 0 ? (SP.save.neu || []).indexOf(k) : -1; };
  function unmark(k) { const s = SP.save, n = (s.neu || []).length; s.neu = (s.neu || []).filter(function (x) { return x !== k; }); return s.neu.length < n; }
  /* Angesehen: die Marke geht weg. Gespeichert wird still – dafür muss nichts neu gezeichnet werden. */
  A.seen = function (k) { if (unmark(k)) SP.persist(); return { ok: true }; };

  /* ---------- Rücknahme ----------
     Vor jedem Vorgang wird festgehalten, was er ändern kann: Waffen, lose Upgrades und alle Belegungen. Zurücknehmen geht nur,
     solange sich daran seither nichts anderes geändert hat. geld = was der Vorgang der Kasse gebracht hat (Erlös, erstattete Veredelung
     abzüglich Zukäufe): Es wird mit zurückgenommen, muss also noch da sein, ebenso was in die Veredelungskasse zurückging (fonds). Ein entdecktes Rezept bleibt bekannt. s = Spielstand des
     Vorgangs: Kampagne und Lauf von null nehmen einander nichts zurück. */
  let steps = [];
  function state() {
    const s = SP.save, parked = {};
    Object.keys(s.ships).forEach(function (id) { parked[id] = s.ships[id].slots || null; });
    return JSON.stringify([s.ship, s.inv, s.ups, s.slots, parked]);
  }
  function fits() { const o = {}; Object.keys(SP.save.ships).forEach(function (id) { o[id] = SP.save.ships[id].fit; }); return JSON.stringify(o); }
  const kassen = function () { return { geld: SP.geld(), f: SP.fonds(), z: SP.fondsDrin() }; };
  function remember(kind, before, geld, q, k0) {   // k0 = kassen() vor dem Vorgang
    const l = steps[steps.length - 1];
    if (l && (l.after !== before || l.s !== SP.save)) steps = [];
    steps.push({ kind: kind, s: SP.save, before: before, after: state(), geld: geld, q: q && q.price ? q : null, f: k0 ? SP.fonds() - k0.f : 0, z: k0 ? SP.fondsDrin() - k0.z : 0 });
    if (steps.length > UNDO_MAX) steps.shift();
  }
  /* Was ließe sich gerade zurücknehmen? 'craft' | 'install' | 'sell' | 'drossel' | '' */
  SP.undoKind = function () {
    const x = steps[steps.length - 1];
    if (!x || x.s !== SP.save || x.after !== state() || SP.geld() < x.geld || SP.fonds() < x.f) return '';
    return x.kind === 'sell' && (x.gearAfter !== JSON.stringify(SP.save.gear) || x.fitAfter !== fits()) ? '' : x.kind;
  };
  A.undo = function () {
    const kind = SP.undoKind();
    if (!kind) return { ok: false, why: 'none' };
    const x = steps.pop(), o = JSON.parse(x.before), s = SP.save;
    SP.geldAendern(-x.geld); if (x.f || x.z) SP.fondsAendern(-x.f, -x.z);
    if (x.q) x.q.buys.forEach(function (b) { SP.noteBought(b.id, -b.n); });
    if (x.kind === 'sell') { s.gear = JSON.parse(x.gear); const f = JSON.parse(x.fit); Object.keys(f).forEach(function (id) { s.ships[id].fit = f[id]; }); }
    s.inv = o[1]; s.ups = o[2]; s.slots = o[3];
    Object.keys(o[4]).forEach(function (id) { if (o[4][id]) s.ships[id].slots = o[4][id]; else delete s.ships[id].slots; });
    SP.commit();
    return { ok: true, kind: kind };
  };

  /* Feuerraten aller Fassungen auf einmal stellen: raten[i] gehört zu slots[i], null = unverändert (SP.drosselVorschlag). Kostenlos, ein Schritt für die Rücknahme. */
  A.drosseln = function (raten) {
    const s = SP.save, snap = state();
    raten.forEach(function (r, i) { if (r !== null && s.slots[i]) SP.setRate(s.slots[i], r, i); });
    if (state() === snap) return { ok: false, why: 'none' };
    remember('drossel', snap, 0); SP.commit();
    return { ok: true };
  };

  /* ---------- Verkaufen ----------
     Verkauft alle Stücke aus list { "w|<Waffe>" | "u|<Upgrade>" | "g|<Gerät>": Anzahl } in einem Vorgang, ganz oder gar nicht. Was im
     aktuellen Schiff steckt, ist unverkäuflich (why 'fest'); aus anderen Schiffen verschwindet das Verkaufte, die letzte Waffe bleibt (why 'last'). had, tried und Rezepte bleiben. */
  A.sellAll = function (list) {
    const s = SP.save, l = Object.keys(list || {}), no = function (why) { return { ok: false, why: why }; };
    if (!l.length) return no('none');
    if (!SP.shopOpen()) return no('closed');
    let gain = 0, weg = 0, why = '';   // gain ohne den Preis der Veredelungen: den buchen invRemove und gearWeg
    l.forEach(function (v) {
      const a = v.charAt(0), k = v.slice(2), n = list[v];
      if (!(n >= 1) || n !== Math.floor(n) || !(a === 'w' ? SP.parseKey(k) : a === 'g' ? SP.parseGear(k) : a === 'u' && SP.has(SP.WUP, k))) { why = 'none'; return; }
      if ((a === 'w' ? SP.freeCount(k) : a === 'g' ? SP.gearFree(k) : s.ups[k]) < n) why = why || 'fest';
      if (a === 'w') weg += n;
      gain += n * (a === 'w' ? SP.sellWert(k) : a === 'g' ? SP.itemWert(k) : SP.UP_SELL);
    });
    if (why) return no(why);
    if (weg && Object.keys(s.inv).reduce(function (n, k) { return n + s.inv[k]; }, 0) - weg < 1) return no('last');
    const before = state(), gear = JSON.stringify(s.gear), fit = fits(), c0 = kassen();
    s.credits = Math.min(SP.ECO.cap, s.credits + gain);
    l.forEach(function (v) {
      const k = v.slice(2), n = list[v];
      if (v.charAt(0) === 'w') for (let i = 0; i < n; i++) SP.invRemove(k);
      else if (v.charAt(0) === 'u') s.ups[k] -= n;
      else for (let i = 0; i < n; i++) SP.gearWeg(k);
    });
    SP.fixFit();
    const geld = SP.geld() - c0.geld;
    remember('sell', before, geld, null, c0);
    Object.assign(steps[steps.length - 1], { gear: gear, gearAfter: JSON.stringify(s.gear), fit: fit, fitAfter: fits() });
    SP.commit();
    return { ok: true, gain: geld, fonds: SP.fonds() - c0.f };   // fonds = Erstattung, die in die Veredelungskasse ging
  };

  /* ---------- Kombinieren ---------- */
  function shown(i) { return i < SP.SHIPS[SP.save.ship].slots || (i === CO && SP.hasCopilot()); }
  /* Baut aus den Exemplaren a und b, was SP.combine dafür nennt: nächste Stufe oder Fusion. Bei gleicher Stufe kostenlos;
     bei verschiedenen Stufen gilt lvl = gewählte Stufe des Ergebnisses (SP.mixOptions, ohne Angabe die höhere) samt Preis. Ein bis dahin
     unbekanntes Rezept wird dabei bekannt (fresh) – auch wenn das Geld nicht reicht (why aus SP.quote, price). Scheitert es, wird nichts verbraucht; why kommt aus SP.combine
     ('max', 'solo', 'nofusion', 'none') oder ist 'none', wenn die Exemplare nicht im Lager liegen.
     War eine Zutat ausgerüstet, übernimmt das Ergebnis ihre Fassung. slot = Fassung, deren Exemplar gemeint ist: dann sitzt
     das Ergebnis genau dort, auch wenn im Lager noch ein freies Exemplar der Zutat lag (das bleibt dafür im Lager).
     Liefert key, id, lvl, kind, fresh, slot (Fassung des Ergebnisses oder −1 = es liegt im Lager), was (Waffe, die vorher in
     dieser Fassung steckte), leer (Fassungen des Schiffs, die dabei leer wurden) und fremd (dasselbe bei geparkten Schiffen,
     die eine Zutat mitbenutzt haben: [{ ship, slots }]). */
  A.craft = function (a, b, slot, lvl) {
    const c = SP.combine(a, b);
    if (!c.ok) return { ok: false, why: c.why, text: c.text };
    if (!SP.combineInStock(a, b)) return { ok: false, why: 'none' };
    const fresh = c.kind === 'fusion' && !c.known;
    if (fresh) SP.selbstEntdeckt(c.id);
    if (!c.uneven) return made(c, null, fresh, slot, a, b, function () { return c.kind === 'level' ? SP.merge(a, b) : SP.fuse(c.id, c.lvl, a, b); });
    const all = SP.mixOptions(a, b), o = all.filter(function (x) { return x.lvl === +lvl; })[0] || all[0];
    if (!o.q.ok) { if (fresh) SP.commit(); return { ok: false, why: o.q.why, price: o.q.price, id: c.id, fresh: fresh }; }
    c.lvl = o.lvl;
    return made(c, o.q, fresh, slot, a, b, null);
  };
  /* Forschen: a und b (Kennungen) probieren. Kostet und verbraucht nichts. Gültig: das Rezept ist für immer entdeckt (fresh =
     eben erst). Ungültig: nur die Meldung, die Paarung bleibt als probiert vermerkt. Mit einer vollen Waffe (why 'voll') ist es kein Versuch: nichts wird vermerkt. */
  A.research = function (a, b) {
    if (!SP.isPart(a) || !SP.isPart(b)) return { ok: false, why: 'none' };
    if (a !== b && (SP.voll(a) || SP.voll(b))) return { ok: false, why: 'voll' };
    const id = a === b ? a : SP.fusionOf(a, b), s = SP.save;
    s.used = [b, a].concat(s.used || []).filter(function (x, i, l) { return l.indexOf(x) === i; }).slice(0, 12);
    if (!id) { SP.noteTried(a, b); SP.commit(); return { ok: false, why: 'nofusion', text: 'Combination not possible' }; }
    const fresh = a !== b && !SP.knows(id), lohn = fresh ? SP.selbstEntdeckt(id) : 0;
    SP.commit();
    return { ok: true, id: id, fresh: fresh, lohn: lohn };
  };
  /* Bauen auf der Werkbank: genau das Angebot SP.labQuote(a, b, lvl, auch), unteilbar. Antwort wie A.craft, dazu uses. */
  A.labBuild = function (a, b, lvl, auch) {
    const id = a === b ? a : SP.fusionOf(a, b);
    if (!SP.isPart(a) || !SP.isPart(b) || !id || (a !== b && !SP.knows(id))) return { ok: false, why: 'none' };
    const q = SP.labQuote(a, b, lvl, auch);
    if (!q.ok) return { ok: false, why: q.why, price: q.price };
    return made({ id: id, lvl: +lvl, kind: a === b ? 'level' : 'fusion' }, q, false, -1, null, null, null);
  };
  /* Kern beider Wege: verbraucht, bezahlt, setzt das Ergebnis in die Fassung und merkt sich den Schritt für die Rücknahme.
     q = Angebot mit Verbrauch und Zukäufen (null: make erledigt den Verbrauch selbst) */
  function made(c, q, fresh, slot, a, b, make) {
    const s = SP.save, snap = state(), c0 = kassen(), old = s.slots.slice(), parked = JSON.parse(snap)[4], keys = [];
    if (q) {
      q.uses.forEach(function (u) { for (let i = 0; i < u.n; i++) keys.push(u.key); });
      s.credits -= q.price; q.buys.forEach(function (x) { SP.noteBought(x.id, x.n); });
    }
    const nk = q ? SP.mixFrom(keys, c.id, c.lvl) : make();
    if (!nk) return { ok: false, why: 'none' };
    let at = -1;
    for (let i = 0; i <= CO && at < 0; i++) if (shown(i) && s.slots[i] === nk && old[i] !== nk) at = i;
    if (slot >= 0 && slot !== at && shown(slot) && (old[slot] === a || old[slot] === b) && !SP.mountWhy(s.ship, slot, nk)) {
      const rest = s.slots[slot];
      if (at >= 0) s.slots[at] = rest && !SP.mountWhy(s.ship, at, rest) ? rest : null;
      s.slots[slot] = null; SP.equip(nk, slot); at = slot;
    }
    const leer = [];
    for (let i = 0; i <= CO; i++) if (shown(i) && old[i] && !s.slots[i]) leer.push(i);
    const fremd = Object.keys(parked).filter(function (id) { return id !== s.ship && parked[id]; }).map(function (id) {
      const now = s.ships[id].slots || [];
      return { ship: id, slots: parked[id].map(function (k, i) { return k && !now[i] ? i : -1; }).filter(function (i) { return i >= 0; }) };
    }).filter(function (x) { return x.slots.length; });
    if (at < 0) SP.markNew(nk);
    remember('craft', snap, SP.geld() - c0.geld, q, c0);
    SP.commit();
    return { ok: true, key: nk, id: c.id, lvl: c.lvl, kind: c.kind, fresh: fresh, slot: at, was: at < 0 ? null : old[at], leer: leer, fremd: fremd, price: q ? q.price : 0, uses: keys };
  }

  /* ---------- Einbauen ---------- */
  /* Fassungen des aktuellen Schiffs in der Reihenfolge am Rumpf, die Kanzel zuletzt: { slot, k = Waffe darin oder null,
     why = '' oder der Grund, warum die Waffe key nicht hineinpasst }. */
  SP.fitPlaces = function (key) {
    const s = SP.save, order = SP.mountOrder(s.ship).slice(0, SP.SHIPS[s.ship].slots), out = [];
    order.map(function (m, i) { return [m, i]; }).sort(function (x, y) { return x[0] - y[0]; }).forEach(function (x) {
      out.push({ slot: x[1], k: s.slots[x[1]] || null, why: SP.mountWhy(s.ship, x[1], key) });
    });
    if (SP.hasCopilot()) out.push({ slot: CO, k: SP.coSlot() || null, why: '' });
    return out;
  };
  /* Die freie Fassung, in die key ohne Nachfrage käme (Hauptfassung zuerst, Kanzel zuletzt); −1 = alles belegt oder unpassend. */
  SP.fitDefault = function (key) {
    const free = SP.fitPlaces(key).filter(function (p) { return !p.k && !p.why; }).map(function (p) { return p.slot; });
    return free.length ? Math.min.apply(null, free) : -1;
  };
  /* Setzt ein freies Exemplar von k in die Fassung slot; ohne slot in die erste passende freie. Was darin steckte, liegt
     danach im Lager (was). why: 'none' kein freies Exemplar · 'full' keine Fassung frei · 'leicht' passt nicht hinein. */
  A.install = function (k, slot) {
    const s = SP.save;
    if (!SP.parseKey(k) || SP.freeCount(k) < 1) return { ok: false, why: 'none' };
    const at = slot >= 0 ? +slot : SP.fitDefault(k);
    if (at < 0) return { ok: false, why: 'full' };
    if (!shown(at)) return { ok: false, why: 'none' };
    const why = SP.mountWhy(s.ship, at, k), snap = state(), was = s.slots[at];
    if (why) return { ok: false, why: why };
    if (!SP.equip(k, at)) return { ok: false, why: 'none' };
    unmark(k);
    remember('install', snap, 0);
    SP.commit();
    return { ok: true, key: k, slot: at, was: was || null };
  };
})();
