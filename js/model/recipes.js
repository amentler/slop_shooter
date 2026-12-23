/* Rezepte und Werkbank-Regeln: was ergeben zwei Waffen, was ergibt das Zerlegen, welche Rezepte sind bekannt, was lässt
   sich aus dem Lager bauen, was bietet der Händler an. Bausteine ohne Credits und ohne Speichern (die Handlungen dazu
   stehen in actions.js).
   Die Werkbank fragt nur hier: SP.combine(a, b) und SP.breakdown(k). Kommt das Bauplan-Modell (WAFFEN.md), ändern sich
   diese Abfragen – die Oberfläche (js/ui/bench.js) bleibt.
   Rezept = eine Fusionswaffe; Rezeptkennung = ihre Kennung in SP.MODULES (rail, prisma, gewehr_laser_drohne …).
   Die Grundregeln (zwei gleiche → nächste Stufe, Teilen) sind keine Rezepte und immer bekannt. */
(function () {
  'use strict';
  const SP = window.SP, has = SP.has, M = SP.MODULES;

  /* ---------- Rezeptliste und Wissen ---------- */
  const LIST = Object.keys(M).filter(function (id) { return !!M[id].from; });
  /* Waffen, die in keinem Rezept Zutat sind (heute: die Pistole) */
  const USED = {};
  LIST.forEach(function (id) { SP.fusionRoutes(id).forEach(function (r) { USED[r[0]] = USED[r[1]] = true; }); });

  /* Alle Rezeptkennungen in der Reihenfolge der Waffenliste (eine Kopie). */
  SP.recipeList = function () { return LIST.slice(); };
  /* Rezeptkennung einer Waffe (null = Basiswaffe oder unbekannte Kennung). */
  SP.recipeOf = function (id) { return has(M, id) && M[id].from ? id : null; };
  SP.knows = function (rid) { return !!(SP.save.recipes && has(SP.save.recipes, rid) && SP.save.recipes[rid]); };
  /* Trägt das Rezept der Waffe id als bekannt ein. Liefert true, wenn es neu war. */
  SP.learn = function (id) {
    const rid = SP.recipeOf(id), s = SP.save;
    if (!rid) return false;
    if (!s.recipes) s.recipes = {};
    if (SP.knows(rid)) return false;
    s.recipes[rid] = 1;
    if (Array.isArray(s.offer)) s.offer = s.offer.filter(function (x) { return x !== rid; });   // der Händler bietet nur Unbekanntes
    return true;
  };
  SP.knownRecipes = function () { return LIST.filter(SP.knows); };

  /* ---------- Was ergibt A + B? ----------
     a, b = Waffenschlüssel der beiden Zutaten. Antwort:
       { ok: true,  kind: 'level',  id, lvl, key, known: true }    zwei gleiche Waffen gleicher Stufe → nächste Stufe
       { ok: true,  kind: 'fusion', id, lvl, key, known }          gültige Fusion; known = Rezept steht im Buch
       { ok: false, why, text }                                    geht nicht – text begründet es verständlich
     why: 'none' Schlüssel ungültig · 'count' dasselbe Exemplar zweimal · 'level' verschiedene Stufen · 'max' höchste Stufe ·
          'solo' eine der Waffen lässt sich nie fusionieren · 'nofusion' diese beiden verbinden sich nicht
     Geprüft wird nur die Regel, nicht der Bestand – ob die Exemplare im Lager liegen, prüft die Handlung. */
  SP.combine = function (a, b) {
    const pa = SP.parseKey(a), pb = SP.parseKey(b);
    const no = function (why, text) { return { ok: false, why: why, text: text }; };
    if (!pa || !pb) return no('none', 'Das ist keine Waffe.');
    const na = M[pa.id].name, nb = M[pb.id].name;
    if (pa.id === pb.id) {
      if (pa.lvl !== pb.lvl) return no('level', 'Verschiedene Stufen (' + pa.lvl + ' und ' + pb.lvl + ') – zum Verschmelzen braucht es zwei ' + na + ' derselben Stufe.');
      if (pa.lvl >= SP.WEAPON_MAX_LVL) return no('max', na + ' ist schon auf der höchsten Stufe ' + SP.WEAPON_MAX_LVL + '.');
      return { ok: true, kind: 'level', id: pa.id, lvl: pa.lvl + 1, key: SP.key(pa.id, pa.lvl + 1), known: true };
    }
    const id = SP.fusionOf(pa.id, pb.id);
    if (!id) {
      const solo = !USED[pa.id] ? na : !USED[pb.id] ? nb : '';
      if (solo) return no('solo', solo + ' lässt sich nicht fusionieren.');
      return no('nofusion', 'Diese beiden lassen sich nicht verbinden' + (M[pa.id].from && M[pb.id].from ? ' – zwei Fusionen ergeben keine neue.' : M[pa.id].from || M[pb.id].from ? ' – die Fusion enthält diese Zutat schon oder verträgt sie nicht.' : '.'));
    }
    if (pa.lvl !== pb.lvl) return no('level', 'Verschiedene Stufen (' + pa.lvl + ' und ' + pb.lvl + ') – beide Zutaten müssen dieselbe Stufe haben.');
    return { ok: true, kind: 'fusion', id: id, lvl: pa.lvl, key: SP.key(id, pa.lvl), known: SP.knows(id) };
  };
  /* Müsste zum Bauen aus a und b ein ausgerüstetes Exemplar verbraucht werden, weil kein freies da ist? */
  SP.combineUsesEquipped = function (a, b) {
    return a === b ? SP.freeCount(a) < 2 : SP.freeCount(a) < 1 || SP.freeCount(b) < 1;
  };
  /* Liegen die Exemplare für a + b im Lager (ausgerüstete zählen mit)? */
  SP.combineInStock = function (a, b) { return a === b ? SP.invCount(a) >= 2 : SP.invCount(a) >= 1 && SP.invCount(b) >= 1; };

  /* ---------- Was ergibt das Auseinandernehmen von k? ----------
     { split: Schlüssel der Stufe darunter (es entstehen zwei) | null,
       unfuse: [Schlüssel, Schlüssel] der beiden Zutaten | null, id: Rezeptkennung | null, known } */
  SP.breakdown = function (k) {
    const p = SP.parseKey(k);
    if (!p) return { split: null, unfuse: null, id: null, known: false };
    const r = SP.fusionRoutes(p.id)[0];
    return { split: p.lvl > 1 ? SP.key(p.id, p.lvl - 1) : null, unfuse: r ? [SP.key(r[0], p.lvl), SP.key(r[1], p.lvl)] : null,
      id: SP.recipeOf(p.id), known: !!r && SP.knows(p.id) };
  };

  /* ---------- Bauen aus dem Rezeptbuch ----------
     Gebaut wird nur aus freien Exemplaren (nie aus ausgerüsteten), zuerst aus denen ohne Upgrades. Fehlt einer
     Dreifach-Fusion die Zweier-Fusion, wird sie aus ihren Basiswaffen mitgebaut. Stufen werden nicht angeglichen. */
  function freeKey(id, lvl, used) {
    let best = null, score = 0;
    Object.keys(SP.save.inv).forEach(function (k) {
      const p = SP.parseKey(k);
      if (!p || p.id !== id || p.lvl !== lvl || SP.freeCount(k) - (used[k] || 0) < 1) return;
      const sc = p.rate + p.crit;
      if (best === null || sc < score) { best = k; score = sc; }
    });
    return best;
  }
  /* Schritte, um die Waffe id auf Stufe lvl zu beschaffen: [] wenn (take) ein freies Exemplar da ist, sonst die nötigen
     Fusionen [{ id, a, b }, …] in Reihenfolge; null = geht nicht. used zählt verplante Exemplare je Schlüssel. */
  function steps(id, lvl, used, take) {
    if (take) {
      const k = freeKey(id, lvl, used);
      if (k) { used[k] = (used[k] || 0) + 1; return { key: k, steps: [] }; }
    }
    const rs = SP.fusionRoutes(id);
    for (let i = 0; i < rs.length; i++) {
      const u = Object.assign({}, used), x = steps(rs[i][0], lvl, u, true), y = x && steps(rs[i][1], lvl, u, true);
      if (!y) continue;
      Object.keys(u).forEach(function (k) { used[k] = u[k]; });
      return { key: SP.key(id, lvl), steps: x.steps.concat(y.steps, [{ id: id, a: x.key, b: y.key }]) };
    }
    return null;
  }
  /* Bauplan für das Rezept rid auf Stufe lvl: Liste der Fusionsschritte oder null. */
  SP.recipePlan = function (rid, lvl) {
    if (!SP.recipeOf(rid) || !(lvl >= 1 && lvl <= SP.WEAPON_MAX_LVL)) return null;
    const r = steps(rid, lvl, {}, false);
    return r ? r.steps : null;
  };
  /* Stufen, auf denen sich das Rezept gerade aus dem Lager bauen lässt (aufsteigend). */
  SP.recipeBuildLevels = function (rid) {
    const out = [];
    for (let l = 1; l <= SP.WEAPON_MAX_LVL; l++) if (SP.recipePlan(rid, l)) out.push(l);
    return out;
  };
  /* Führt den Bauplan aus. Liefert den Schlüssel der gebauten Waffe oder false. */
  SP.buildRecipe = function (rid, lvl) {
    const plan = SP.recipePlan(rid, lvl);
    if (!plan) return false;
    let k = false;
    for (let i = 0; i < plan.length; i++) {
      k = SP.fuse(plan[i].id, lvl, plan[i].a, plan[i].b);
      if (!k) return false;
    }
    return k;
  };

  /* ---------- Angebot des Händlers ----------
     Immer SP.RECIPE_OFFER.size unbekannte Rezepte (weniger, wenn weniger übrig sind). Bevorzugt werden Rezepte, deren
     Basiswaffen freigeschaltet sind; davon möglichst `buildable` Stück, deren Basiswaffen der Spieler alle besitzt, und
     `pairs` Zweier-Fusionen, solange welche unbekannt sind. Gezogen wird über SP.rng (Zeitraffer bleiben wiederholbar). */
  function unlocked(rid) { const done = SP.completedCount(); return M[rid].from.every(function (b) { return M[b].unlock <= done; }); }
  /* Besitzt der Spieler jede Basiswaffe des Rezepts – einzeln oder als Teil einer Fusion, die auf dem Weg dorthin liegt? */
  function owned(rid) {
    const have = {};
    Object.keys(SP.save.inv).forEach(function (k) { const p = SP.parseKey(k); if (p) have[p.id] = true; });
    const got = function (id) { return !!have[id] || SP.fusionRoutes(id).some(function (r) { return got(r[0]) && got(r[1]); }); };
    return SP.fusionRoutes(rid).some(function (r) { return got(r[0]) && got(r[1]); });
  }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(SP.rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function fill(offer) {
    if (offer.length >= SP.RECIPE_OFFER.size) return offer;   // voll: kein Zufall verbraucht
    const O = SP.RECIPE_OFFER, pool = shuffle(LIST.filter(function (id) { return !SP.knows(id) && offer.indexOf(id) < 0; }));
    const open = pool.filter(unlocked), can = {}, pair = function (id) { return M[id].from.length === 2; };
    open.concat(offer).forEach(function (id) { can[id] = owned(id); });
    const count = function (f) { return offer.filter(f).length; };
    const add = function (list, f, until) {
      for (let i = 0; i < list.length && offer.length < O.size && until(); i++)
        if (offer.indexOf(list[i]) < 0 && f(list[i])) offer.push(list[i]);
    };
    const yes = function () { return true; }, isCan = function (id) { return !!can[id]; };
    add(open, function (id) { return pair(id) && can[id]; }, function () { return count(pair) < O.pairs; });   // Zweier, sofort baubar
    add(open, pair, function () { return count(pair) < O.pairs; });                                            // weitere Zweier
    add(open, isCan, function () { return count(isCan) < O.buildable; });                                      // baubare auffüllen
    add(open, yes, yes);                                                                                       // Rest: freigeschaltete
    add(pool, yes, yes);                                                                                       // zuletzt auch noch gesperrte
    return offer;
  }
  /* Zieht das Angebot neu (nach jedem Flug). */
  SP.rollOffer = function () { SP.save.offer = fill([]); return SP.save.offer.slice(); };
  /* Das aktuelle Angebot: Bekanntes fällt heraus, Lücken rücken sofort nach. */
  SP.offer = function () {
    const s = SP.save;
    s.offer = fill((Array.isArray(s.offer) ? s.offer : []).filter(function (id, i, a) { return SP.recipeOf(id) && !SP.knows(id) && a.indexOf(id) === i; }).slice(0, SP.RECIPE_OFFER.size));
    return s.offer.slice();
  };

  /* ---------- Verkaufswert ---------- */
  /* Erlös für ein Exemplar der Waffe k: SP.SELL × Summe der Kaufpreise der enthaltenen Basiswaffen × 2^(Stufe−1). */
  SP.sellValue = function (k) {
    const p = SP.parseKey(k);
    if (!p) return 0;
    let sum = 0;
    (M[p.id].from || [p.id]).forEach(function (b) { sum += M[b].price || 0; });
    return SP.roundPrice(SP.SELL * sum * Math.pow(2, p.lvl - 1));
  };
})();
