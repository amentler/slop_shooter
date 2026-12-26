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
  const EVERY = Object.keys(M).filter(function (id) { return !!M[id].from; });
  /* Rezepte des Händlers und des Zählers: Fusionen aus zwei oder drei Basiswaffen. Vierer (mit Suchdrohnen Fünfer, dazu die Signaturwaffen) sind „Eigene Funde": Man entdeckt sie
     nur selbst; danach baut sie der Händler wie jedes andere bekannte Rezept. */
  const LIST = EVERY.filter(function (id) { return M[id].from.length < 4; }), FINDS = EVERY.filter(function (id) { return M[id].from.length > 3; }).concat(SP.fuenfer());
  /* Waffen, die in keinem Rezept Zutat sind (heute: keine) */
  const USED = {};
  EVERY.forEach(function (id) { SP.fusionRoutes(id).forEach(function (r) { USED[r[0]] = USED[r[1]] = true; }); });

  /* Rezeptkennungen in der Reihenfolge der Waffenliste (eine Kopie), ohne eigene Funde. */
  SP.recipeList = function () { return LIST.slice(); };
  SP.isFind = function (id) { return has(M, id) && !!M[id].from && M[id].from.length > 3; };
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
  /* Entdeckerlohn: einmal, wenn der Spieler das Rezept id selbst findet und jeden Baustein davon schon besaß, einzeln oder in einer
     Waffe. Was nur aus Grundzutaten erforscht ist, zahlt nichts: Sonst gäbe es am ersten Tag Geld fürs Durchprobieren. Liefert die gutgeschriebenen Credits. */
  SP.selbstEntdeckt = function (id) {
    if (!SP.learn(id) || SP.isFind(id) || !hatteTeile(id)) return 0;
    SP.save.credits = Math.min(SP.ECO.cap, SP.save.credits + SP.FIND_LOHN);
    return SP.FIND_LOHN;
  };
  function hatteTeile(id) { const o = {}; Object.keys(besessen()).forEach(function (x) { SP.bausteine(x).forEach(function (b) { o[b] = 1; }); }); return SP.bausteine(id).every(function (b) { return has(o, b); }); }
  SP.knownRecipes = function () { return LIST.filter(SP.knows); };
  SP.knownFinds = function () { return FINDS.filter(SP.knows); };

  /* ---------- Bausteine ----------
     Die Grundwaffen und Rohstoffe, aus denen eine Waffe letztlich besteht (Grundwaffe: sie selbst), jede einmal. Führt damit kein Weg zu
     ihr (Feuer mit Elektro geht nur über den Flammenwerfer), kommt dazu, was ihr billigster Weg noch braucht: Nachbauen geht immer. */
  const TEILE = {};
  function geht(id, l) { return M[id].from ? SP.fusionRoutes(id).some(function (r) { return geht(r[0], l) && geht(r[1], l); }) : l.indexOf(id) >= 0; }
  SP.bausteine = function (id) {
    if (has(TEILE, id)) return TEILE[id];
    const alle = function (l) { return [].concat.apply([], l.map(SP.bausteine)); };
    let l = M[id].from ? alle(M[id].from) : [id];
    if (!geht(id, l)) l = l.concat(alle(SP.fusionRoutes(id)[0]));
    return (TEILE[id] = l.filter(function (x, i) { return l.indexOf(x) === i; }));
  };
  /* Grundzutaten: was es ab der ersten Mission gibt, liegt von Anfang an auf der Werkbank, auch nie Besessenes. */
  const BASIS = Object.keys(M).filter(function (id) { return !M[id].from; }), GRUND = BASIS.filter(function (id) { return !M[id].unlock; });
  SP.grundzutaten = function () { return GRUND.slice(); };

  /* ---------- Forschen auf der Werkbank ----------
     Zutaten sind Waffenarten ohne Stufe: die Grundzutaten, alles, was der Spieler je besaß, samt allen Bausteinen davon – auch solchen, die
     der Händler noch nicht führt (der Preis steht trotzdem fest, SP.unitPrice) –, und jedes bekannte Rezept, auch nie gebaute. Ein bloß
     bekanntes Rezept gibt keine Bausteine her: Sonst gäbe es für 400 Credits jede spätere Grundwaffe vorab.
     Abgeleitet wird das jedes Mal aus dem Spielstand; had bleibt, was wirklich besessen wurde (Achievements, Entdeckerlohn).
     Forschen kostet und verbraucht nichts (SP.act.research), gebaut wird danach (SP.labQuote, SP.act.labBuild). */
  let menge = null;   // gemerkt, solange SP.amStueck läuft
  function besessen() { const s = SP.save, o = {}; Object.keys(s.inv).forEach(function (k) { const p = SP.parseKey(k); if (p) o[p.id] = 1; }); Object.keys(s.had || {}).forEach(function (id) { if (has(M, id) && s.had[id]) o[id] = 1; }); return o; }
  function zutaten() {
    if (menge) return menge;
    const o = besessen(), s = SP.save;
    Object.keys(o).forEach(function (id) { SP.bausteine(id).forEach(function (b) { o[b] = 1; }); });
    Object.keys(s.recipes || {}).forEach(function (id) { if (has(M, id) && s.recipes[id]) o[id] = 1; });
    BASIS.forEach(function (id) { if (M[id].unlock <= SP.completedCount()) o[id] = 1; });   // was der Händler führt, liegt auch auf der Werkbank
    if (tief) menge = o;
    return o;
  }
  SP.isPart = function (id) { return has(M, id) && has(zutaten(), id); };
  SP.parts = function () { const o = zutaten(); return SP.weaponIds().filter(function (id) { return has(o, id); }); };
  /* Bausteine, die seit dem letzten Blick auf die Werkbank dazukamen (Marke „New"). save.teile = schon gezeigte; Grundzutaten sind nie neu. */
  SP.savePart('teile', {
    fresh: function (s) { s.teile = {}; },
    read: function (s, roh) {
      const o = roh.teile && typeof roh.teile === 'object' ? roh.teile : s.had;   // ältere Stände: neu ist nur, was sie noch nie besaßen
      Object.keys(o).forEach(function (id) { if (o[id] && has(M, id) && !M[id].from) s.teile[id] = 1; });
    }
  });
  SP.neueTeile = function () { const o = zutaten(), g = SP.save.teile || {}; return Object.keys(M).filter(function (id) { return !M[id].from && has(o, id) && !g[id] && GRUND.indexOf(id) < 0; }); };
  SP.teileGesehen = function (l) { const s = SP.save; if (!l.length) return; if (!s.teile) s.teile = {}; l.forEach(function (id) { s.teile[id] = 1; }); SP.persist(); };
  function pairKey(a, b) { return a <= b ? a + '+' + b : b + '+' + a; }
  /* Was weiß der Spieler über das Paar? 'level' zwei gleiche · 'known' Ergebnis bekannt · 'nix' schon probiert, geht nicht, oder
     eine der beiden ist voll (SP.voll, das sieht man ihr an und zählt nicht als Versuch) · '' noch nicht probiert (die Oberfläche darf dann nichts verraten) */
  SP.pairState = function (a, b) {
    if (a === b) return 'level';
    if (SP.voll(a) || SP.voll(b)) return 'nix';
    const id = SP.fusionOf(a, b);
    return id && SP.knows(id) ? 'known' : !id && SP.save.tried && SP.save.tried[pairKey(a, b)] ? 'nix' : '';
  };
  SP.noteTried = function (a, b) { if (!SP.save.tried) SP.save.tried = {}; SP.save.tried[pairKey(a, b)] = 1; };
  /* Angebot für das Ergebnis aus a und b auf Stufe lvl. auch = ausgerüstete Waffen dürfen mit verbraucht werden. */
  SP.labQuote = function (a, b, lvl, auch) {
    const id = a === b ? a : SP.fusionOf(a, b);
    return SP.quote({ make: SP.key(id, lvl), mix: [a, b], auch: !!auch });
  };
  /* Lager nach Waffenart: Kennung → Schlüssel in der Reihenfolge des Lagers. Das Zeichnen fragt viele Angebote hintereinander ab und
     ändert dabei nichts: SP.amStueck(fn) baut die Übersicht dafür nur einmal auf und merkt sich die Vorschläge der Werkbank. */
  let uebersicht = null, vorschlag = null, tief = 0;
  function nachArt() {
    if (uebersicht) return uebersicht;
    const o = new Map();
    Object.keys(SP.save.inv).forEach(function (k) {
      const i = k.indexOf(':'), roh = i < 0 ? k : k.slice(0, i), id = has(SP.WEAPON_ALIAS, roh) ? SP.WEAPON_ALIAS[roh] : roh, l = o.get(id);
      if (l) l.push(k); else o.set(id, [k]);
    });
    if (tief) uebersicht = o;
    return o;
  }
  SP.amStueck = function (fn) {
    if (!tief++) { uebersicht = menge = null; vorschlag = {}; }
    try { return fn(); } finally { if (!--tief) uebersicht = vorschlag = menge = null; }
  };
  /* Vorgeschlagene Stufe: die höchste, die ganz aus eigenen Zutaten entsteht; sonst die, auf der eine eigene Zutat schon
     steht und das Geld reicht; sonst die niedrigste. */
  SP.labBest = function (a, b, auch) {
    const id = a + '|' + b + '|' + !!auch;
    return SP.amStueck(function () { return id in vorschlag ? vorschlag[id] : (vorschlag[id] = besteStufe(a, b, auch)); });
  };
  function besteStufe(a, b, auch) {
    const up = a === b ? 1 : 0;
    let own = 0, top = 0;
    const art = nachArt();
    [a, b].forEach(function (id) { (art.get(id) || []).forEach(function (k) { const p = SP.parseKey(k); if (p && (auch ? SP.invCount(k) : SP.spareCount(k)) > 0) top = Math.max(top, p.lvl); }); });
    for (let l = 1 + up; l <= SP.WEAPON_MAX_LVL; l++) { const q = SP.labQuote(a, b, l, auch); if (q.ok && !q.price) own = l; }
    if (own) return own;
    return top && top + up <= SP.WEAPON_MAX_LVL && SP.labQuote(a, b, top + up, auch).ok ? top + up : 1 + up;
  }

  /* ---------- Was ergibt A + B? ----------
     a, b = Waffenschlüssel der beiden Zutaten. Antwort:
       { ok: true,  kind: 'level',  id, lvl, key, known: true }    zwei gleiche Waffen gleicher Stufe → nächste Stufe
       { ok: true,  kind: 'fusion', id, lvl, key, known }          gültige Fusion; known = Rezept steht im Buch
     Haben die beiden verschiedene Stufen, steht uneven: true dabei und key ist das Ergebnis auf der höheren Stufe; was es
     kostet und was sonst geht, sagt SP.mixOptions(a, b).
       { ok: false, why, text }                                    geht nicht – text ist die Meldung für den Spieler, bewusst ohne Grund und Tipp
     why: 'none' Schlüssel ungültig · 'count' dasselbe Exemplar zweimal · 'max' höchste Stufe ·
          'solo' eine der Waffen lässt sich nie fusionieren · 'nofusion' diese beiden verbinden sich nicht
     Geprüft wird nur die Regel, nicht der Bestand – ob die Exemplare im Lager liegen, prüft die Handlung. */
  SP.combine = function (a, b) {
    const pa = SP.parseKey(a), pb = SP.parseKey(b);
    const no = function (why) { return { ok: false, why: why, text: 'Combination not possible' }; };
    if (!pa || !pb) return no('none');
    const hi = Math.max(pa.lvl, pb.lvl), lo = Math.min(pa.lvl, pb.lvl), out = function (kind, id, lvl, known) {
      const r = { ok: true, kind: kind, id: id, lvl: lvl, key: SP.key(id, lvl), known: known };
      if (hi !== lo) r.uneven = true;
      return r;
    };
    if (pa.id === pb.id) return lo >= SP.WEAPON_MAX_LVL ? no('max') : out('level', pa.id, (hi < SP.WEAPON_MAX_LVL ? hi : lo) + 1, true);
    const id = SP.fusionOf(pa.id, pb.id);
    if (!id) return no(!USED[pa.id] || !USED[pb.id] ? 'solo' : 'nofusion');
    return out('fusion', id, hi, SP.knows(id));
  };
  /* Auf welchen Stufen lässt sich aus a und b bauen, und was kostet es? Liste von { lvl, key, q = SP.quote }, die höhere zuerst.
     Gleiche Stufen: ein Eintrag, kostenlos. Verschiedene: oben wird die niedrigere Zutat auf die höhere Stufe ergänzt; unten
     bleibt die höhere Waffe unberührt, an ihrer Stelle wird eine der niedrigen Stufe genommen oder dazugekauft. */
  SP.mixOptions = function (a, b) {
    const c = SP.combine(a, b);
    if (!c.ok) return [];
    const pa = SP.parseKey(a), pb = SP.parseKey(b), up = pa.id === pb.id ? 1 : 0, hi = Math.max(pa.lvl, pb.lvl), lo = Math.min(pa.lvl, pb.lvl);
    const opt = function (l, take) { const k = SP.key(c.id, l + up); return { lvl: l + up, key: k, q: SP.quote({ make: k, mix: [pa.id, pb.id], take: take }) }; };
    return (hi + up <= SP.WEAPON_MAX_LVL ? [opt(hi, [a, b])] : []).concat(hi === lo ? [] : [opt(lo, [pa.lvl < pb.lvl ? a : b])]);
  };
  /* Müsste zum Bauen aus a und b ein ausgerüstetes Exemplar verbraucht werden, weil kein freies da ist? */
  SP.combineUsesEquipped = function (a, b) {
    return a === b ? SP.freeCount(a) < 2 : SP.freeCount(a) < 1 || SP.freeCount(b) < 1;
  };
  /* Liegen die Exemplare für a + b im Lager (ausgerüstete zählen mit)? */
  SP.combineInStock = function (a, b) { return a === b ? SP.invCount(a) >= 2 : SP.invCount(a) >= 1 && SP.invCount(b) >= 1; };

  /* ---------- Lenkung: es soll immer etwas zu kombinieren geben ---------- */
  /* Liegt im Lager ein Paar, das eine Fusion ergibt? Ausgerüstete Waffen zählen mit; die beiden Startwaffen miteinander nicht, die hat jeder. */
  SP.hasPair = function () {
    const ks = Object.keys(SP.save.inv).map(SP.parseKey), start = function (p) { return SP.START_GEAR.indexOf(SP.key(p.id, p.lvl)) >= 0; };
    return ks.some(function (a, i) { return a && ks.some(function (b, j) { return j > i && b && a.lvl === b.lvl && !(start(a) && start(b)) && SP.fusionOf(a.id, b.id); }); });
  };
  /* Partner für eine vorhandene Waffe, solange es kein Paar gibt, nie eine Startwaffe und nur, wenn die Fusion mehr ausrichtet als die Waffe allein: { id, lvl } oder null. row = Stufen, die fallen dürfen. */
  SP.partner = function (row) {
    if (!SP.save || SP.hasPair()) return null;
    const done = SP.completedCount(), out = [], kraft = function (id, lvl) { const w = SP.buildWeapon(SP.key(id, lvl)); return w.dps + w.burn; };
    Object.keys(SP.save.inv).forEach(function (k) {
      const p = SP.parseKey(k);
      if (!p || !(row[p.lvl - 1] > 0)) return;
      Object.keys(M).forEach(function (id) { if (!M[id].from && M[id].unlock <= done && M[id].art !== 'traeger' && SP.START_GEAR.indexOf(id + ':1') < 0 && SP.fusionOf(id, p.id) && kraft(SP.fusionOf(id, p.id), p.lvl) >= kraft(p.id, p.lvl)) out.push({ id: id, lvl: p.lvl }); });
    });
    return out.length ? out[Math.floor(Math.random() * out.length)] : null;
  };
  /* Fester Fund einer Mission (Feld funde): eine dieser Waffen, solange der Spieler außer der Startausrüstung keine hat, die allein schießt. null = der Zufall entscheidet. */
  SP.festerFund = function (liste) {
    const da = Object.keys(SP.save.inv).map(SP.parseKey).filter(Boolean);
    if (da.some(function (p) { return SP.brauchbar(p.id) && SP.START_GEAR.indexOf(p.id + ':1') < 0; })) return null;
    return { id: liste[Math.floor(SP.rng() * liste.length)], lvl: 1 };
  };
  /* ---------- Was ergibt das Auseinandernehmen von k? ----------
     { split: Schlüssel der Stufe darunter (es entstehen zwei) | null,
       unfuse: [Schlüssel, Schlüssel] der beiden Zutaten | null, id: Rezeptkennung | null, known } */
  SP.breakdown = function (k) {
    const p = SP.parseKey(k);
    if (!p) return { split: null, unfuse: null, id: null, known: false };
    const r = SP.zerlegbar(p.id) ? SP.fusionRoutes(p.id)[0] : null;
    return { split: p.lvl > 1 ? SP.key(p.id, p.lvl - 1) : null, unfuse: r ? [SP.key(r[0], p.lvl), SP.key(r[1], p.lvl)] : null,
      id: SP.recipeOf(p.id), known: !!r && SP.knows(p.id) };
  };

  /* ---------- Angebot zum Bauen: was kostet es, das Ziel zu bekommen? ----------
     Ein Kern für den Händler (entdeckte Rezepte als fertige Waffen) und das Aufwerten direkt an der Waffe. Ziel t:
       { make: 'rail:2' }                 eine Waffe dieser Stufe neu bauen – sie liegt danach im Lager
       { raise: <Schlüssel>, slot }       ein Exemplar dieser Waffe um eine Stufe heben; es bleibt in seiner Fassung und
                                          behält seine Upgrades (slot = Fassung, deren Exemplar gemeint ist, sonst ein freies)
       { make, mix: [id, id], take: [Schlüssel …] }   dasselbe aus genau diesen beiden Zutaten (Werkbank, SP.mixOptions). take =
                                          vom Spieler gewählte Exemplare: nur sie dürfen Upgrades tragen oder ausgerüstet sein
       { up: 'rate'|'crit', key, slot }   ein Upgrade in die Waffe einbauen: eines aus dem Lager, sonst gekauft
       mit auch: true zählen dabei ausgerüstete Exemplare der beiden Zutaten mit, sie gehen als letzte weg
     Antwort: { ok, why, price, uses: [{ key, n }] aus dem Lager, buys: [{ id, n, price }] vom Händler, key: Ergebnis }
       (beim Upgrade stehen in uses bzw. buys Einträge { up: Art, n, price }).
     why: 'credits' · 'locked' eine Basiswaffe ist noch nicht freigeschaltet und kein eigener Baustein (SP.isPart) · 'closed' der Händler ist nicht erreichbar
          und das Lager reicht nicht · 'max' · 'unknown' Rezept nicht bekannt · 'stage' der Händler
          liefert nur bis Stufe SP.dealerCap() · 'stock' eine Basiswaffe ist bis zur nächsten Mission ausverkauft · 'none' das Gemeinte gibt es nicht
     Gesucht wird so: passende Waffe im Lager → sonst zwei der Stufe darunter verschmelzen → eine Fusion aus ihren
     Zutaten derselben Stufe → Basiswaffen der Stufe 1 beim Händler kaufen (zum Preis von SP.unitPrice, 2^(Stufe−1) Stück je
     fehlender Waffe). Lager geht vor Kauf. Aus dem Lager kommen nur freie Exemplare ohne eingebaute Upgrades, die in
     keinem Schiff stecken, und zwar Basiswaffen und niedrigere Stufen der Zielwaffe selbst – andere fertige Fusionen
     bleiben unangetastet. Die Suche ist flach: wo das Lager nichts mehr hergibt, wird der Rest in einem Schritt
     berechnet statt Stufe für Stufe (auch Stufe 10 kostet nur wenige Schritte). Veredelte Waffen gelten wie solche mit Upgrades:
     Beim Aufwerten und beim Händler bleiben sie unangetastet, auf der Werkbank gehen sie als letzte weg (und werden erstattet). */
  /* Preis der nächsten n Stück der Basiswaffe id beim Händler (SP.DEALER: jedes weitere Stück wird teurer; plus = Stück,
     die im selben Einkauf schon vorgemerkt sind). null = so viele liefert er beim heutigen Missionsstand nicht mehr. */
  function boughtOf(id) { return (SP.save.bought && has(SP.save.bought, id) && SP.save.bought[id]) || 0; }
  SP.unitPrice = function (id, n, plus) {
    const from = boughtOf(id) + (plus || 0), F = SP.DEALER.factor;
    if (from + n > Math.pow(2, SP.dealerCap()) - 1) return null;
    let sum = 0;
    for (let i = from; i < from + n; i++) sum += F[Math.min(F.length - 1, Math.max(0, Math.floor(Math.log2(i + 1)) - 1))];
    return sum * M[id].price;
  };
  SP.noteBought = function (id, n) { if (!SP.save.bought) SP.save.bought = {}; SP.save.bought[id] = boughtOf(id) + n; if (SP.save.bought[id] <= 0) delete SP.save.bought[id]; };
  SP.shopOpen = function () { return true; };   // zwischen den Etappen einer Mission ist der Händler zu: ersetzt in run.js
  /* Alle Waffen, die beim Bauen von id auf irgendeinem Weg gebraucht werden können (samt id) – nur sie sieht sich SP.quote im
     Lager an; bei Hunderten Waffen spart das fast die ganze Rechnung. */
  const WEGE = {};
  function wege(id) {
    if (!WEGE[id]) { const o = WEGE[id] = {}; o[id] = 1; SP.fusionRoutes(id).forEach(function (r) { r.forEach(function (x) { Object.assign(o, wege(x)); }); }); }
    return WEGE[id];
  }
  SP.quote = function (t) {
    if (t && t.mix && SP.save && t.mix.some(function (id) { return (nachArt().get(id) || []).some(function (k) { const x = SP.parseKey(k); return x && x.v && (t.take || []).indexOf(k) < 0; }); })) {
      const q = angebot(t, true);   // reichen die unveredelten?
      if (q.ok && !q.price) return q;
    }
    return angebot(t, false);
  };
  function angebot(t, ohneV) {   // ohneV: veredelte Exemplare zählen nur, wenn der Spieler sie gewählt hat (take)
    const s = SP.save, open = SP.shopOpen(), done = SP.completedCount();
    const out = function (ok, why, c, key) {
      const uses = [], buys = [];
      if (c) {
        Object.keys(c.uses).forEach(function (k) { uses.push({ key: k, n: c.uses[k] }); });
        Object.keys(c.buys).forEach(function (id) { buys.push({ id: id, n: c.buys[id], price: SP.unitPrice(id, c.buys[id]) }); });
      }
      return { ok: ok, why: why, price: c ? c.price : 0, uses: uses, buys: buys, key: key || null };
    };
    if (!t || !s) return out(false, 'none');
    if (t.up) {
      const p = SP.parseKey(t.key), u = t.up;
      if (!p || !has(SP.WUP, u) || SP.invCount(t.key) < 1) return out(false, 'none');
      if (p[u] >= SP.WUP_MAX) return out(false, 'max');
      const q = out(true, '', null, null), stock = s.ups[u] > 0, price = stock ? 0 : SP.upPrice(u, p[u]);
      p[u]++; if (u === 'rate') p.soll++; q.key = SP.keyOf(p); q.price = price;
      if (stock) q.uses.push({ up: u, n: 1 }); else q.buys.push({ up: u, n: 1, price: price });
      if (!stock && !open) { q.ok = false; q.why = 'closed'; } else if (s.credits < price) { q.ok = false; q.why = 'credits'; }
      return q;
    }
    const raise = !!t.raise, p = SP.parseKey(raise ? t.raise : t.make);
    if (!p || (raise ? SP.invCount(t.raise) < 1 : p.rate || p.crit || p.v)) return out(false, 'none');
    if (raise ? p.lvl >= SP.WEAPON_MAX_LVL : p.lvl > SP.WEAPON_MAX_LVL) return out(false, 'max');
    const mix = t.mix, pre = {}, post = {}, count = {};
    if (!raise && !mix && M[p.id].from && !SP.knows(p.id) && !SP.dev()) return out(false, 'unknown');
    const tief = [], st = {}, nur = mix ? Object.assign({}, wege(mix[0]), wege(mix[1])) : wege(p.id), art = nachArt();
    Object.keys(nur).forEach(function (id) { (art.get(id) || []).forEach(function (k) {
      const x = SP.parseKey(k);
      if (!x || x.rate || x.crit || x.v || (M[x.id].from && !M[x.id].zutat && x.id !== p.id && !(mix && mix.indexOf(x.id) >= 0))) return;
      const n = SP.spareCount(k);
      if (n > 0) { if (x.stell === x.lvl) st[k] = n; else tief.push(k); }
    }); });
    /* Zutaten der Werkbank mit Upgrades oder am Schiff: gerechnet wird ohne Upgrades (Schlüssel plain), verbraucht wird das
       wirkliche Exemplar – gewählte zuerst, dann freie, dann solche mit Upgrades, dann ausgerüstete, zuletzt veredelte. */
    Object.keys(st).forEach(function (k) { count[k] = st[k]; });
    {
      const more = function (list, k, n) { const x = SP.parseKey(k), plain = SP.key(x.id, x.lvl); for (let i = 0; i < n; i++) { st[plain] = (st[plain] || 0) + 1; (list[plain] = list[plain] || []).push(k); } };
      if (!mix) tief.forEach(function (k) { more(post, k, SP.spareCount(k) - (k === t.raise && s.slots[t.slot] !== k ? 1 : 0)); });   // in der Stufe gesenkte Exemplare zählen als Zutat mit ihrer eingebauten Stufe
      if (mix) (t.take || []).forEach(function (k) { if (!(count[k] > 0)) more(pre, k, 1); });
      const extra = !mix ? [] : mix.filter(function (id, i) { return mix.indexOf(id) === i; }).reduce(function (l, id) { return l.concat(art.get(id) || []); }, []).filter(function (k) { const x = SP.parseKey(k); return x && (t.take || []).indexOf(k) < 0 && !(ohneV && x.v); });
      extra.forEach(function (k) { if (!(count[k] > 0)) more(post, k, SP.spareCount(k)); });
      if (t.auch) extra.forEach(function (k) { more(post, k, SP.invCount(k) - SP.spareCount(k)); });
      Object.keys(post).forEach(function (k) { post[k].sort(function (a, b) { return SP.parseKey(a).v - SP.parseKey(b).v; }); });
    }
    /* das Exemplar, das aufsteigt, ist nicht seine eigene Zutat */
    if (raise && st[t.raise] > 0 && !(t.slot >= 0 && s.slots[t.slot] === t.raise)) { st[t.raise]--; count[t.raise]--; }
    const lower = function (id, lvl, c) { for (let l = lvl - 1; l >= 1; l--) if (c.st[SP.key(id, l)] > 0) return true; return false; };
    const copy = function (c) { return { st: Object.assign({}, c.st), uses: Object.assign({}, c.uses), buys: Object.assign({}, c.buys), price: c.price, why: '' }; };
    const regal = !raise && !M[p.id].from;   // eine Grundwaffe für sich gibt es erst, wenn sie im Regal steht; als Teil eines Baus beschafft der Händler jeden eigenen Baustein
    const get = function (id, lvl, c) {
      const k = SP.key(id, lvl), d = M[id];
      if (c.st[k] > 0) { c.st[k]--; c.uses[k] = (c.uses[k] || 0) + 1; return true; }
      if (lvl > 1 && lower(id, lvl, c)) return get(id, lvl - 1, c) && get(id, lvl - 1, c);
      if (!d.from) {
        if (!open) { c.why = 'closed'; return false; }
        if (d.unlock > done && (regal || !SP.isPart(id))) { c.why = 'locked'; return false; }
        const n = Math.pow(2, lvl - 1);
        const cost = SP.unitPrice(id, n, c.buys[id]);
        if (cost === null) { c.why = 'stock'; return false; }
        c.buys[id] = (c.buys[id] || 0) + n; c.price += cost;
        return true;
      }
      let best = null, why = '';
      SP.fusionRoutes(id).slice(0, d.einzel ? 4 : undefined).forEach(function (r) {   // Signaturwaffen haben Dutzende gleich teurer Wege: Die vier billigsten genügen
        const x = copy(c);
        if (get(r[0], lvl, x) && get(r[1], lvl, x)) { if (!best || x.price < best.price) best = x; } else why = why || x.why;
      });
      if (!best) { c.why = why || 'none'; return false; }
      c.st = best.st; c.uses = best.uses; c.buys = best.buys; c.price = best.price;
      return true;
    };
    const c = { st: st, uses: {}, buys: {}, price: 0, why: '' };
    const key = raise ? SP.key(p.id, p.lvl + 1, p.rate, p.crit, p.soll, p.v, p.stell + 1) : SP.key(p.id, p.lvl);
    if (!raise) delete c.st[key];   // gebaut wird ein neues Exemplar – ein vorhandenes ist keine Zutat
    const part = mix && mix[0] === mix[1] ? p.lvl - 1 : p.lvl, got = mix ? get(mix[0], part, c) && get(mix[1], part, c) : get(p.id, p.lvl, c);
    Object.keys(c.uses).forEach(function (k) {
      if (!pre[k] && !post[k]) return;
      const n = c.uses[k], all = (pre[k] || []).slice();
      for (let i = 0; i < (count[k] || 0); i++) all.push(k);
      delete c.uses[k];
      all.concat(post[k] || []).slice(0, n).forEach(function (real) { c.uses[real] = (c.uses[real] || 0) + 1; });
    });
    /* über die Höchststufe des Händlers hinaus geht nur, was ganz aus dem Lager kommt */
    if (p.lvl + (raise ? 1 : 0) > SP.dealerCap() && (got ? c.price > 0 : c.why === 'stock')) return out(false, 'stage', c, key);
    if (!got) return out(false, c.why || 'none', c, key);
    if (s.credits < c.price) return out(false, 'credits', c, key);
    return out(true, '', c, key);
  }
  /* Führt ein Angebot aus (ohne Prüfung und ohne Speichern – das macht SP.act.build). Liefert den Schlüssel des Ergebnisses. */
  SP.fulfil = function (t, q) {
    const s = SP.save;
    s.credits -= q.price;
    if (t.up) {
      if (q.buys.length) s.ups[t.up]++;
      return SP.applyUp(t.key, t.up, t.slot);
    }
    q.buys.forEach(function (b) { SP.noteBought(b.id, b.n); });
    q.uses.forEach(function (u) { for (let i = 0; i < u.n; i++) SP.invRemove(u.key); });
    return t.raise ? SP.raise(t.raise, t.slot) : SP.invAdd(SP.parseKey(t.make).id, SP.parseKey(t.make).lvl, 1);
  };

  /* ---------- Angebot des Händlers ----------
     Immer SP.RECIPE_OFFER.size unbekannte Rezepte (weniger, wenn weniger übrig sind). Bevorzugt werden Rezepte, deren
     Basiswaffen freigeschaltet sind; davon möglichst `buildable` Stück, deren Basiswaffen der Spieler alle besitzt, und
     `pairs` Zweier-Fusionen, solange welche unbekannt sind. Gezogen wird über SP.rng (Zeitraffer bleiben wiederholbar). */
  function unlocked(rid) {
    const done = SP.completedCount(), can = function (id) { return M[id].from ? SP.fusionRoutes(id).some(function (r) { return can(r[0]) && can(r[1]); }) : M[id].unlock <= done; };
    return can(rid);
  }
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
  /* meiden = Rezepte, die in dieser Runde schon im Angebot standen (Neuwürfeln): Sie kommen erst dran, wenn alles andere verteilt ist.
     Ohne meiden wird genau so gezogen wie immer: derselbe Zufall, dieselbe Reihenfolge. */
  function fill(offer, meiden) {
    if (offer.length >= SP.RECIPE_OFFER.size) return offer;   // voll: kein Zufall verbraucht
    const O = SP.RECIPE_OFFER, pool = shuffle(LIST.filter(function (id) { return !SP.knows(id) && !SP.nurBeute(id) && offer.indexOf(id) < 0; }));
    const can = {}, pair = function (id) { return M[id].from.length === 2; };
    const count = function (f) { return offer.filter(f).length; };
    const add = function (list, f, until) {
      for (let i = 0; i < list.length && offer.length < O.size && until(); i++)
        if (offer.indexOf(list[i]) < 0 && f(list[i])) offer.push(list[i]);
    };
    const yes = function () { return true; }, isCan = function (id) { return !!can[id]; };
    const aus = function (pool) {
      const open = pool.filter(unlocked);
      open.concat(offer).forEach(function (id) { can[id] = owned(id); });
      add(open, function (id) { return pair(id) && can[id]; }, function () { return count(pair) < O.pairs; });   // Zweier, sofort baubar
      add(open, pair, function () { return count(pair) < O.pairs; });                                            // weitere Zweier
      add(open, isCan, function () { return count(isCan) < O.buildable; });                                      // baubare auffüllen
      add(open, yes, yes);                                                                                       // Rest: freigeschaltete
      add(pool, yes, yes);                                                                                       // zuletzt auch noch gesperrte
    };
    if (!meiden || !meiden.length) aus(pool);
    else { aus(pool.filter(function (id) { return meiden.indexOf(id) < 0; })); aus(pool.filter(function (id) { return meiden.indexOf(id) >= 0; })); }
    return offer;
  }
  /* Zieht das Angebot neu (nach jedem Flug): Damit beginnt eine neue Runde beim Händler, die Würfe sind wieder frei. */
  SP.rollOffer = function () { SP.save.offer = fill([]); SP.save.wurf = { n: 0, weg: [] }; return SP.save.offer.slice(); };
  /* ---------- Neu würfeln ----------
     Eine Runde beim Händler reicht von einem Flug bis zum nächsten (im Endlosmodus von Etappe zu Etappe). Je Runde lässt sich das
     Angebot SP.RECIPE_OFFER.wuerfe mal kostenlos neu ziehen. save.wurf = { n: verbrauchte Würfe, weg: in dieser Runde schon gezeigte
     Rezepte }: Sie kommen erst wieder, wenn nichts anderes mehr übrig ist. Gezogen wird über SP.rng wie beim Angebot selbst; wer
     nicht würfelt, verbraucht keinen Zufall. */
  function wurf() { const w = SP.save.wurf; return w && typeof w === 'object' && Array.isArray(w.weg) ? w : (SP.save.wurf = { n: 0, weg: [] }); }
  SP.wuerfeFrei = function () { return Math.max(0, SP.RECIPE_OFFER.wuerfe - wurf().n); };
  /* Kann gewürfelt werden? '' = ja, sonst 'closed' Händler zu · 'max' Würfe verbraucht · 'none' es gibt kein anderes unbekanntes Rezept */
  SP.wurfWarum = function () {
    if (!SP.shopOpen()) return 'closed';
    if (SP.wuerfeFrei() < 1) return 'max';
    const o = SP.offer();
    return LIST.some(function (id) { return !SP.knows(id) && !SP.nurBeute(id) && o.indexOf(id) < 0; }) ? '' : 'none';
  };
  /* Würfelt (ohne Prüfung und ohne Speichern – das macht SP.act.rerollOffer). Liefert das neue Angebot. */
  SP.rerollOffer = function () {
    const w = wurf(), alt = SP.offer();
    alt.forEach(function (id) { if (w.weg.indexOf(id) < 0) w.weg.push(id); });
    w.n++; SP.save.offer = fill([], w.weg);
    return SP.save.offer.slice();
  };
  SP.savePart('wurf', {
    fresh: function (s) { s.wurf = { n: 0, weg: [] }; },
    read: function (s, o) {
      const w = o.wurf; if (!w || typeof w !== 'object') return;
      s.wurf.n = Math.min(SP.RECIPE_OFFER.wuerfe, Math.max(0, Math.floor(+w.n || 0)));
      if (Array.isArray(w.weg)) w.weg.forEach(function (id) { if (typeof id === 'string' && SP.recipeOf(id) && s.wurf.weg.indexOf(id) < 0 && s.wurf.weg.length < LIST.length) s.wurf.weg.push(id); });
    }
  });
  /* Das aktuelle Angebot: Bekanntes fällt heraus, Lücken rücken sofort nach. */
  SP.offer = function () {
    const s = SP.save;
    s.offer = fill((Array.isArray(s.offer) ? s.offer : []).filter(function (id, i, a) { return SP.recipeOf(id) && !SP.isFind(id) && !SP.nurBeute(id) && !SP.knows(id) && a.indexOf(id) === i; }).slice(0, SP.RECIPE_OFFER.size));
    return s.offer.slice();
  };

  /* ---------- Verkaufswert ---------- */
  /* Was die Bausteine von id beim Verkauf zählen: ihr Kaufpreis; Signaturwaffen mit Abschlag (SP.SIG.verkauf). Steckt so eine in einer größeren
     Waffe, zählt sie dort mit demselben Abschlag, sonst brächte ein billiger Baustein mehr den vollen Preis zurück. */
  const WERT = {};
  function wert(id) {
    if (has(WERT, id)) return WERT[id];
    const V = SP.SIG.verkauf, f = M[id].from || [], c = SP.baseCost(id);
    return (WERT[id] = has(V, id) ? V[id] * c : f.length < 5 ? c : c - Object.keys(V).reduce(function (m, x) { return M[x].from.every(function (b) { return f.indexOf(b) >= 0; }) ? Math.max(m, (1 - V[x]) * SP.baseCost(x)) : m; }, 0));
  }
  /* Zerlegen lässt sich nur, was zum vollen Preis zählt: Die Teile einer Waffe mit Abschlag wären zusammen mehr wert als sie. */
  SP.zerlegbar = function (id) { return !!M[id].from && wert(id) === SP.baseCost(id); };
  /* Erlös für ein Exemplar der Waffe k: SP.SELL × Wert der enthaltenen Basiswaffen × 2^(Stufe−1), dazu der volle Preis der Veredelung.
     Den zweiten Teil bucht schon SP.invRemove; die Handlungen schreiben nur SP.sellWert gut. */
  SP.sellWert = function (k) { const p = SP.parseKey(k); return p ? SP.roundPrice(SP.SELL * wert(p.id) * Math.pow(2, p.lvl - 1)) : 0; };
  SP.sellValue = function (k) { const p = SP.parseKey(k); return p ? SP.sellWert(k) + SP.vWert(p.v) : 0; };
})();
