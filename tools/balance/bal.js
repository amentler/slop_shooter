/* Messseite des Balancings (Entwicklerwerkzeug, kein Teil des Spiels).
   Modi (Parameter m):
     tables            Waffen-, Schiffs- und Missionstabellen aus den Daten
     stufen            welche Waffenstufe man nach jeder Mission beim Händler bezahlen kann, und der Preis je Stufe
     camp              Fortschritts-Durchlauf: Kampagne ab Mission 1 mit dem jeweils Gesammelten und fester Kaufstrategie
                       &pilot=1,2  Güteklassen   &seeds=1,2,3  Zufallsreihen   &max=6  Versuche je Mission   &ship=vanguard
                       &fusion=0: verschmilzt und fusioniert nie (Vergleich: was bringt kostenloses Kombinieren)
     schiffe           jedes Schiff mit demselben Vermögen in einer Mission (Parameter an der Funktion ships)
     reihe             alle Schiffe im Vergleich, Versuche und Treffer je Minute: &art=geld (gleiches Vermögen) oder &art=voll (voller Ausbau), Parameter an der Funktion reihe
     hitze             lohnt der letzte Waffenplatz bei Dauerfeuer? (Parameter an der Funktion heatTab)
     echt              neun aufgezeichnete Flüge eines Spielers mit voller Ausrüstung (M7-M9) gegen die Messung: &pilot=6&seeds=1,2,3 (Eichung, BALANCE.md 21)
     stand             Versuche je Mission mit genau dieser Ausrüstung, Neustart an der Etappe, ohne Einkauf: &mis=6,7,8,9&pilot=6&max=8
     fix               feste Bewaffnung: &mis=0&ship=vanguard&mods=blase|blase_gewehr,blase_gewehr&pilot=1,2&seeds=1,2&attr=6 (Punkte je Attribut)
     szenarien, szwerte  die 30 festen Aufgaben (szenarien.js, Aufruf szenarien.ps1)
   Ergebnis steht in <pre id="out"> und (gekürzt) im Seitentitel. */
(function () {
  'use strict';
  const q = new URLSearchParams(location.search), out = [];
  const log = function () { out.push([].slice.call(arguments).map(function (x) { return typeof x === 'string' ? x : JSON.stringify(x); }).join(' ')); };
  const list = function (k, d) { return (q.get(k) || d).split(',').filter(Boolean); };
  const f1 = function (x) { return (Math.round(x * 10) / 10).toFixed(1); };
  let win, SP;
  /* Güteklassen: eng = Simulations-Pilot des Spiels (js/game/core.js), set = abweichende Pilotenwerte. 3 = mittlerer Spieler:
     Pilot 2 mit menschlicher Reaktionszeit, kürzerer Vorausschau und Unaufmerksamkeit (Begründung: BALANCE.md 14). */
  const CLASS = { 1: { eng: 1, kauf: 'phantom,schildwall,aegis' }, 2: { eng: 2 }, 3: { eng: 2, set: { react: 0.4, look: 0.5, sight: 200, margin: 3, aimErr: 18, pick: 0.6, skill: 0.6, miss: 0.35, emiss: 0.1, wob: 14, acht: 0.5 } },
    /* 4 = der Auftraggeber: sicherer als der mittlere Spieler, kennt die ersten beiden Missionen aber noch nicht (lern) und steigt auf
       größere Schiffe um (kauf). Scheitert er, gibt er Geld aus (auf): alles, was die Kasse hergibt, nach der zweiten Niederlage auch für ein größeres Schiff. Geeicht an seinem Verlauf bis Mission 6: etwa 1 / 2–3 / 1 / 1 / 1 / 1 Versuche (BALANCE.md 17). */
    4: { eng: 2, auf: true, rate: 'blind', auch: 'energie', kauf: 'phantom,schildwall,aegis', set: { react: 0.45, look: 0.42, sight: 150, margin: 2, aimErr: 16, pick: 0.7, skill: 0.6, miss: 0.5, emiss: 0.12, wob: 14, acht: 0.5 },
      lern: [{ react: 0.65, look: 0.28, sight: 100, miss: 0.75, emiss: 0.3 }, { react: 0.65, look: 0.28, sight: 100, miss: 0.75, emiss: 0.3 }] },
    /* 5 = der Auftraggeber am 24.12.2026, geeicht am Szenario m1-knapp: tiefster Stand 65 %, beim ersten Versuch geschafft (BALANCE.md 19.3). Ohne lern: Er kennt die ersten Missionen inzwischen. */
    5: { eng: 2, auf: true, rate: 'blind', auch: 'energie', kauf: 'phantom,schildwall,aegis', set: { react: 0.3, look: 0.6, sight: 220, margin: 2, aimErr: 16, pick: 0.7, skill: 0.6, miss: 0.3, emiss: 0.05, wob: 14, acht: 0.5 } },
    /* 6 = geeicht an neun echten Flügen in Mission 7 bis 9 mit voll ausgebautem Schiff (Modus echt, BALANCE.md 21) */
    6: { eng: 2, rate: 'blind', auch: 'energie', kauf: 'schildwall,aegis', set: { react: 0.3, look: 0.7, sight: 240, margin: 5, aimErr: 100, pick: 0.8, skill: 0.1, miss: 0.12, emiss: 0.05, wob: 14, acht: 0.5 } } };
  const SPEND = { 1: 0.5, 2: 1, 3: 0.7, 4: 0.7, 5: 0.7, 6: 0.9 };   // Anteil des Geldes, den die Güteklasse sinnvoll ausgibt (&spend1=, … überschreiben)
  const SHOP = { 1: 1, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2 };        // Werkstatt: 0 = nie (fliegt mit dem, was eingebaut ist), 1 = baut nur Gefundenes ein, 2 = kauft auch, 3 = kauft erst nach einer Niederlage (&shop1=, …)
  let KLASSE = {};   // Güteklasse, die gerade einkauft (CLASS): auch = kauft auch dieses Gerät, rate = 'blind': steckt Feuerrate in die stärkste Waffe, auch wenn sie dann überhitzt (wie der Auftraggeber: Brandhagel mit Feuerrate 10)
  let ENG = null;   // Pilotenwerte des Spiels, unverändert

  function seedRandom(seed) {   // mulberry32: macht jeden Lauf wiederholbar
    let a = seed >>> 0;
    win.Math.random = function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  /* ---------- Bewertung eines Spielstands (für die Kaufstrategie) ---------- */
  const FORM_EFF = { flame: 0.6 };   // Flammen: kurze Reichweite, zählt für die Auswahl weniger
  const LADE_EFF = +(q.get('lade') || 0.6);   // aufladend: startet leer und schießt in Wellen vieles doppelt tot (&lade=1: wie Dauerfeuer)
  function effOf(keys, st, wcool, co) {
    const ws = SP.loadout(keys, st, co || null, wcool, SP.save.ship);   // mit den Waffenplätzen des Schiffs (Heckbonus)
    let dps = 0, heat = 0;
    ws.forEach(function (w) { dps += w.dps * (FORM_EFF[w.form] || 1) * (w.charge ? LADE_EFF : 1) + (w.burn || 0) * 0.5; heat += w.heat; });
    const D = SP.dauerStrom(st, ws).bedarf - st.energyGen, W = SP.energieBilanz(st, ws).teile, wf = D > 0 ? Math.max(0.3, 1 - D / (W.waffen + W.copilot)) : 1;   // so viel seiner Waffen kann er anlassen, ohne auszufallen
    return { dps: dps, heat: heat, eff: dps * Math.min(1, st.cool / Math.max(0.01, heat)) * wf };
  }
  const ONE = {};
  function single(k, st) {   // eine Waffe allein, gemerkt
    const id = k + '|' + st.dmg + '|' + st.rate + '|' + st.crit;
    if (!ONE[id]) { const w = SP.buildWeapon(k, st); ONE[id] = { k: k, dps: w.dps * (FORM_EFF[w.form] || 1) * (w.charge ? LADE_EFF : 1) + (w.burn || 0) * 0.5, heat: w.heat }; }
    return ONE[id];
  }
  /* Beste Belegung der Waffenplätze aus dem Inventar (gierig: jeweils die Waffe, die die Dauerleistung am meisten hebt). */
  function bestSlots() {
    const s = SP.save, st = SP.shipStats(s.ship), n = SP.SHIPS[s.ship].slots, wc = SP.wcoolOf(s.ship);
    /* Vorauswahl: die Waffen mit der höchsten Leistung und die mit der höchsten Leistung je Hitze – sonst rechnet ein volles Lager ewig */
    const val = Object.keys(s.inv).map(function (k) { return single(k, st); }), few = {};
    [function (x) { return x.dps; }, function (x) { return x.dps / Math.max(0.5, x.heat); }].forEach(function (by) { val.sort(function (a, b) { return by(b) - by(a); }).slice(0, 7).forEach(function (x) { few[x.k] = 1; }); });
    const pool = [];
    Object.keys(few).forEach(function (k) { for (let i = 0; i < Math.min(n + 1, s.inv[k]); i++) pool.push(k); });
    const pick = [];
    let cur = 0;
    while (pick.length < n) {
      let bi = -1, be = cur;
      pool.forEach(function (k, i) { const e = effOf(pick.concat([k]), st, wc).eff; if (e > be * 1.001) { be = e; bi = i; } });
      if (bi < 0) break;
      pick.push(pool.splice(bi, 1)[0]); cur = be;
    }
    let co = null;   // Waffe des Co-Piloten: die beste, die übrig ist
    if (SP.fitCount(s.ship, 'copilot') > 0) pool.forEach(function (k) { const e = effOf(pick, st, wc, k).eff; if (e > cur * 1.001) { cur = e; co = k; } });
    return { keys: pick, co: co, eff: cur, st: st };
  }
  let MEMO = {}, memoN = 0;
  function utility() {
    const s = SP.save, id = JSON.stringify([s.ship, s.inv, s.ships[s.ship].attrs, s.ships[s.ship].fit]);
    if (id in MEMO) return MEMO[id];
    if (memoN++ > 20000) { MEMO = {}; memoN = 0; }
    const b = bestSlots(), st = b.st;
    return (MEMO[id] = Math.log(Math.max(1, b.eff)) + 0.9 * Math.log(st.hull + 1.5 * st.shield + 4 * st.regen + 15 * (st.repair || 0)));
  }
  function equipBest() {
    const s = SP.save, b = bestSlots();
    for (let i = 0; i <= SP.CO_SLOT; i++) s.slots[i] = (i === SP.CO_SLOT ? b.co : b.keys[i]) || null;   // stärkste Waffe in die Hauptfassung, Heck und leichte Fassungen zuletzt (SP.mountOrder)
    SP.fixSlots(); SP.fitSlots();   // aufladende Waffe aus einer leichten Fassung auf einen passenden Platz, sonst ins Lager
    return b;
  }
  function stripUps() {
    const s = SP.save;
    Object.keys(s.inv).forEach(function (k) {
      const p = SP.parseKey(k);
      if (!p || (!p.rate && !p.crit)) return;
      const n = s.inv[k]; delete s.inv[k];
      s.ups.rate += p.rate * n; s.ups.crit += p.crit * n;
      SP.invAdd(p.id, p.lvl, n);
    });
    s.slots = s.slots.map(function (k) { const p = k && SP.parseKey(k); return p ? SP.key(p.id, p.lvl) : null; });
    SP.fixSlots();
  }
  /* Upgrades einbauen: Krit zuerst auf die stärkste Waffe; Feuerrate nur, solange die Dauerleistung steigt. */
  function applyUps() {
    const s = SP.save, st = SP.shipStats(s.ship), wc = SP.wcoolOf(s.ship), n = SP.SHIPS[s.ship].slots;
    const order = function () { return s.slots.slice(0, n).map(function (k, i) { return { i: i, k: k, d: k ? SP.buildWeapon(k, st).dps : 0 }; }).filter(function (x) { return x.k; }).sort(function (a, b) { return b.d - a.d; }); };
    let guard = 0;
    while (s.ups.crit > 0 && guard++ < 200) {
      const t = order().filter(function (x) { return SP.parseKey(x.k).crit < SP.WUP_MAX; })[0];
      if (!t || !SP.applyUp(t.k, 'crit', t.i)) break;
    }
    guard = 0;
    while (s.ups.rate > 0 && guard++ < 200) {
      const base = effOf(s.slots.slice(0, n), st, wc).eff;
      let done = false;
      for (const t of order()) {
        if (SP.parseKey(t.k).rate >= SP.WUP_MAX) continue;
        const nk = SP.applyUp(t.k, 'rate', t.i);
        if (!nk) continue;
        if (KLASSE.rate === 'blind' || effOf(s.slots.slice(0, n), st, wc).eff > base * 1.01) { done = true; break; }
        SP.removeUp(nk, 'rate', t.i);
      }
      if (!done) break;
    }
    /* Drosseln wie ein Spieler, der vor dem Flug auf die Hitzewarnung hört („Passend drosseln") */
    SP.drosselVorschlag().raten.forEach(function (r, i) { if (r !== null) SP.setRate(s.slots[i], r, i); });
  }
  /* Was nach dem Einkauf übrig ist, geht in Krit und Feuerrate, die nächste Stufe zuerst dort, wo sie am billigsten ist (&ups=0: nicht). Feuerrate nur, wo sie nicht gedrosselt ist. */
  function kaufeUps(waste) {
    const s = SP.save, n = SP.SHIPS[s.ship].slots, da = [];
    for (let guard = 0; guard < 60 && q.get('ups') !== '0' && isFinite(waste); guard++) {
      let best = null;
      s.slots.slice(0, n).forEach(function (k, i) { const p = k && SP.parseKey(k); if (p) ['rate', 'crit'].forEach(function (a) { if (p[a] >= SP.WUP_MAX || (a === 'rate' && p.soll < p.rate)) return; const x = SP.quote({ up: a, key: k, slot: i }); if (x.ok && x.price * waste <= s.credits && (!best || x.price < best.x.price)) best = { t: { up: a, key: k, slot: i }, x: x }; }); });
      if (!best) break;
      SP.fulfil(best.t, best.x); s.credits -= Math.round(best.x.price * (waste - 1)); da.push(best.t.up);
      const r = SP.drosselVorschlag().raten; r.forEach(function (v, i) { if (v !== null) SP.setRate(s.slots[i], v, i); });
    }
    return da.length ? ['Upgrades ' + da.length] : [];
  }

  /* ---------- Kaufstrategie: immer die Aktion mit dem größten Nutzen je Credit ---------- */
  function settle() {   // kostenloses Verschmelzen, solange es nützt
    if (q.get('fusion') === '0') return;
    let guard = 0, again = true;
    while (again && guard++ < 40) {
      again = false;
      const u0 = utility();
      for (const k of Object.keys(SP.save.inv)) {
        if (!SP.canMerge(k)) continue;
        const snap = JSON.stringify(SP.save);
        SP.merge(k);
        if (utility() > u0 + 1e-6) { again = true; break; }
        SP.save = JSON.parse(snap);
      }
    }
  }
  function actions() {
    const s = SP.save, ship = s.ships[s.ship], d = SP.SHIPS[s.ship], acts = [], done = SP.completedCount();
    const bases = Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from && SP.MODULES[id].unlock <= done; });
    const unit = function (id) { return SP.unitPrice ? SP.unitPrice(id, 1) : SP.MODULES[id].price; };   // null = beim Händler ausverkauft
    const take = function (id) { SP.invAdd(id, 1, 1); if (SP.noteBought) SP.noteBought(id, 1); };
    bases.forEach(function (id) { if (unit(id) !== null) acts.push({ n: 'Waffe ' + id, c: unit(id), f: function () { take(id); } }); });
    if (q.get('raise') !== '0') s.slots.slice(0, d.slots).forEach(function (k, i) {   // Knopf „Stufe n+1" an den Waffen im Schiff
      const x = k && s.inv[k] ? SP.quote({ raise: k, slot: i }) : null;
      if (x && x.price > 0 && (x.ok || x.why === 'credits')) acts.push({ n: 'Stufe ' + x.key, c: x.price, f: function () { const c = SP.save.credits; SP.fulfil({ raise: k, slot: i }, x); SP.save.credits = c; } });
    });
    const keys = Object.keys(s.inv);
    for (let a = 0; a < keys.length; a++) for (let b = a; b < keys.length; b++) {
      const pa = SP.parseKey(keys[a]), pb = SP.parseKey(keys[b]);
      if (pa.id === pb.id || pa.lvl !== pb.lvl || q.get('fusion') === '0') continue;
      const fid = SP.fusionOf(pa.id, pb.id);
      if (fid) acts.push({ n: 'Fusion ' + fid + ':' + pa.lvl, c: 0, f: function () { SP.fuse(fid, pa.lvl, keys[a], keys[b]); } });
    }
    bases.forEach(function (id) {   // kaufen und sofort mit einer vorhandenen Stufe-1-Waffe fusionieren
      keys.forEach(function (k) {
        const p = SP.parseKey(k);
        if (p.lvl !== 1 || p.id === id) return;
        const fid = SP.fusionOf(id, p.id);
        if (fid && unit(id) !== null) acts.push({ n: 'Waffe ' + id + ' + Fusion ' + fid, c: unit(id), f: function () { take(id); SP.fuse(fid, 1, SP.key(id, 1), k); } });
      });
    });
    ['hull', 'shield', 'regen', 'cool'].forEach(function (a) {
      const l = Math.floor(ship.attrs[a] / SP.ATTR_PTS);
      if (l < SP.attrMax(s.ship, a)) acts.push({ n: 'Attribut ' + a + ' ' + (l + 1), c: SP.attrCost(l, s.ship, a), f: function () { SP.addAttrPoints(SP.save.ship, a, SP.ATTR_PTS, true); } });
    });
    ['panzer', 'kapgen', 'schnell', 'kuehler', 'repair', 'copilot'].concat(KLASSE.auch || []).forEach(function (id) {   // Geräte: je Fassung kaufen, dann aufwerten
      const kind = SP.ITEMS[id].art, at = SP.fitOpen(kind);
      if (at >= 0 && !(id === 'schnell' && !at)) acts.push({ n: 'Gerät ' + id, c: SP.itemPrice(id), f: function () { SP.setFit(kind, at, SP.gearAdd(id, 1)); } });
      ship.fit[kind].forEach(function (k, i) {
        const p = SP.parseGear(k);
        if (p && p.id === id && p.lvl < SP.gearMax(id)) acts.push({ n: 'Gerät ' + id + ' Stufe ' + (p.lvl + 1), c: SP.itemUpCost(id, p.lvl), f: function () { SP.gearRaise(k, { kind: kind, slot: i }); } });
      });
    });
    for (let i = 0; i < d.slots; i++) if (!ship.fit.wcool[i]) acts.push({ n: 'Waffenkühler ' + (i + 1), c: SP.itemPrice('wkuehler'), f: function () { SP.setFit('wcool', i, SP.gearAdd('wkuehler', 1)); } });
    return acts;
  }
  function shop(waste) {   // waste = Preisaufschlag des Spielers, der nur einen Teil seines Geldes sinnvoll ausgibt (1 = keiner)
    const bought = [];
    stripUps(); settle(); equipBest();
    for (let guard = 0; guard < 60; guard++) {
      const u0 = utility(), snap = JSON.stringify(SP.save);
      let best = null, br = 0;
      actions().forEach(function (a, i) {
        if (a.c && a.c * waste > SP.save.credits) return;   // Kostenloses (Fusion) geht immer, auch bei waste = Infinity
        a.f(); settle();
        const gain = utility() - u0;
        SP.save = JSON.parse(snap);
        if (gain > 0.01 && gain / a.c > br) { br = gain / a.c; best = i; }
      });
      if (best === null) break;
      const a = actions()[best];
      a.f(); SP.save.credits -= a.c ? Math.round(a.c * waste) : 0;   // 0 × Infinity wäre NaN und leerte die Kasse
      settle(); equipBest(); bought.push(a.n);
    }
    if (q.get('warum') === '1' && waste < 100) {   // &warum=1: was bliebe noch zu kaufen, mit Preis und Nutzen
      const u0 = utility(), snap = JSON.stringify(SP.save), l = actions().map(function (a) { a.f(); settle(); const g = utility() - u0; SP.save = JSON.parse(snap); return { n: a.n, c: a.c, g: g }; });
      l.sort(function (x, y) { return y.g - x.g; }); log('   offen (Aufschlag ' + f1(waste) + ', Kasse ' + SP.save.credits + '): ' + l.slice(0, 7).map(function (x) { return x.n + ' ' + x.c + ' +' + Math.round(100 * x.g) + '%'; }).join('; '));
    }
    const b = equipBest(); applyUps();
    return { bought: bought.concat(kaufeUps(waste)), st: b.st };
  }

  /* ---------- ein Flug ---------- */
  /* Misst mit, was der Flugschreiber des Spiels (js/game/bericht.js) aufschreibt, in denselben Grenzen: Dauer des Wächters und des Bosses,
     Treffer und Verlust nach Verursacher, Anteil der Zeit in Bewegung, dazu die Zeit mit vollem Schild und die Gegnergeschosse im Bild (Mittel, Spitze). */
  function messen() {
    const sys = SP.game.sys, S = SP.game.dev().S, A = { wer: {}, treffer: 0, huelle: 0, schild: 0, weg: 0, zeit: 0, guardT: 0, kampfT: 0, voll: 0, max: 0, eb: 0, ebMax: 0 };
    const hurt = sys.hurt, step = sys.updateDropTimer;
    sys.hurt = function (d, src, dx, dy) {
      const p = S.p, h = p.hull, s = p.shield, n = src && (src.wer || (src.def && src.def.name)) || S.wer || 'Umgebung';
      hurt(d, src, dx, dy);
      const v = h - p.hull + s - p.shield;
      if (v > 0) { const w = A.wer[n] || (A.wer[n] = [0, 0]); w[0]++; w[1] += v; A.treffer++; A.huelle += h - p.hull; A.schild += s - p.shield; A.max = Math.max(A.max, v); }
    };
    sys.updateDropTimer = function (dt) {
      step(dt); if (S.over) return;
      const p = S.p, v = S.st.speed * 0.15; A.zeit += dt;
      if (p.vx * p.vx + p.vy * p.vy > v * v) A.weg += dt;
      if (p.shield >= S.maxShield) A.voll += dt;
      if (S.guard) A.guardT += dt;
      if (S.boss) A.kampfT += dt;
      A.eb += S.eb.length * dt; A.ebMax = Math.max(A.ebMax, S.eb.length);
    };
    return { ende: function () { sys.hurt = hurt; sys.updateDropTimer = step; return { m: A }; } };
  }
  /* Ein Flug. einzeln (Kampagne): nur die Etappe am Wegpunkt des Spielstands (SP.runStage); sonst alle Etappen am Stück. */
  function fly(idx, pilot, einzeln) {
    const c = CLASS[pilot], o = {};
    (q.get('p' + pilot) || '').split(',').filter(Boolean).forEach(function (t) { const p = t.split(':'); o[p[0]] = +p[1]; });   // &p3=react:0.4,miss:0.3 überschreibt Pilotenwerte
    if (!ENG) ENG = { 1: Object.assign({}, SP.game.pilotSet(1, {})), 2: Object.assign({}, SP.game.pilotSet(2, {})) };
    SP.game.pilotSet(c.eng, Object.assign({}, ENG[c.eng], c.set, c.lern && c.lern[idx], o));
    SP.game.pilot(c.eng);
    SP.game.start(idx, einzeln ? SP.runStage(idx) : 0);
    const M = messen();
    const S = SP.game.dev().S, times = [0];   // Zeitpunkte, zu denen etwas Lohnendes ins Feld kommt: jedes Upgrade, jede Münze ab Grundwert 19 (Ersatz für volle Attribute, Boss)
    ['pickups', 'coins'].forEach(function (k) {
      let list;
      const watch = function (a) { list = a; a.push = function (o) { if (k === 'pickups' || o.v >= 19 * S.L.creditMul) times.push(S.t); return Array.prototype.push.call(a, o); }; };
      watch(S[k]); Object.defineProperty(S, k, { get: function () { return list; }, set: watch });
    });
    const r = SP.game.simulate(480, 0, false, einzeln), info = SP.game.pilotInfo() || {};
    const res = { win: r.over === 'win', stage: S.stage + 1, stages: S.stages, t: Math.round(r.t), kills: r.kills, credits: r.credits, boss: r.boss === null ? null : Math.round(r.boss), dmg: info.dmg, bossT: info.bossT, bossHull: info.bossHull, hot: info.hot, leer: info.leer, eMin: info.eMin, eTief: info.eTief, hits: info.hits, hull: r.hull, hullMax: info.hullMax, loot: r.loot.length, ups: r.ups, timeout: !r.ended };
    Object.assign(res, M.ende(r.t));
    SP.game.stop();
    times.push(r.t); res.every = r.t / Math.max(1, times.length - 2); res.wait = 0;
    for (let i = 1; i < times.length; i++) res.wait = Math.max(res.wait, times[i] - times[i - 1]);
    return res;
  }
  function loadoutText() {
    const s = SP.save, st = SP.shipStats(s.ship), keys = s.slots.slice(0, SP.SHIPS[s.ship].slots).filter(Boolean), co = SP.fitCount(s.ship, 'copilot') > 0 ? s.slots[SP.CO_SLOT] : null, e = effOf(keys.length ? keys : ['blase:1'], st, SP.wcoolOf(s.ship), co);
    return { w: keys.join(' ') + (co ? ' +Co ' + co : ''), dps: Math.round(e.dps), eff: Math.round(e.eff), heat: Math.round(e.heat), cool: Math.round(st.cool), hull: Math.round(st.hull), shield: Math.round(st.shield) };
  }

  /* Attributstand des Schiffs: Anteil der erreichten Stufen in %, mögliche Stufen, Kaufpreis der fehlenden. */
  function attrState() {
    const s = SP.save; let have = 0, top = 0, rest = 0;
    SP.ATTRS.forEach(function (a) {
      const m = SP.attrMax(s.ship, a.id), l = Math.min(m, Math.floor(s.ships[s.ship].attrs[a.id] / SP.ATTR_PTS));
      have += l; top += m; for (let i = l; i < m; i++) rest += SP.attrCost(i, s.ship, a.id);
    });
    return { pct: 100 * have / top, top: top, rest: rest };
  }
  /* ---------- Modus: Kampagne ---------- */
  function campaign() {
    const pilots = list('pilot', '1,2').map(Number), seeds = list('seeds', '1,2,3').map(Number), max = +q.get('max') || 6, shipId = q.get('ship') || 'vanguard';
    const verbose = q.get('v') !== '0', sum = {};
    pilots.forEach(function (pl) {
      sum[pl] = SP.LEVELS.map(function () { return { tries: [], first: 0, fail: 0, lost: [], dmgs: [], attr: [], attrDrop: [], attrRest: [], cash: [], time: [], gap: [], wait: [], second: [0, 0], crWin: [], crLoss: [], crSum: [] }; });
      KLASSE = CLASS[pl];
      seeds.forEach(function (seed) {
        seedRandom(seed * 1000 + pl);
        SP.resetSave();
        if (shipId !== 'vanguard') { SP.newShip(shipId); SP.save.ship = shipId; }
        const line = [], hl = [];
        let drops = 0;   // eingesammelte Attribut-Drops (Stufen) des ganzen Spielstands
        for (let idx = 0; idx < Math.min(SP.LEVELS.length, +q.get('bis') || 99); idx++) {   // &bis=3: nur die ersten Missionen
          let tries = 0, won = false, lost = false, time = 0, summe = 0, fresh = false, weiter = false;   // weiter = eben eine Etappe geschafft: nur umrüsten, kein Einkauf, kein neuer Versuch
          while (tries < max && !won) {
            if (lost && tries > 1 && CLASS[pl].auf && q.get('auf') !== '0') {   // zum zweiten Mal gescheitert: das teuerste bezahlbare Schiff mit mehr Waffenplätzen (&auf=0: bleibt beim Schiff)
              const da = SP.SHIPS[SP.save.ship], id = Object.keys(SP.SHIPS).filter(function (x) { const d = SP.SHIPS[x]; return !SP.save.ships[x] && d.slots > da.slots && d.price <= SP.save.credits && !SP.shipLock(x); }).sort(function (x, y) { return SP.SHIPS[y].price - SP.SHIPS[x].price; })[0];
              if (id) { SP.act.buyShip(id); SP.act.selectShip(id); fresh = true; }
            }
            list('kauf', CLASS[pl].kauf || '').forEach(function (id) {   // &kauf=corsair,aegis: kauft ein Schiff, sobald die Kasse reicht, und fliegt es fortan
              if (!SP.save.ships[id] && idx + 1 >= (+q.get('ab') || 1) && SP.save.credits >= SP.SHIPS[id].price) { SP.act.buyShip(id); SP.act.selectShip(id); fresh = true; }   // &ab=3: frühestens vor Mission 3; danach einmal Einkauf in jeder Klasse
            });
            const cr0 = SP.save.credits, mode = q.get('shop' + pl) === null ? SHOP[pl] : +q.get('shop' + pl), sh = weiter ? shop(Infinity) : mode || fresh ? shop(!fresh && (mode === 1 || (mode === 3 && !lost)) ? Infinity : lost && CLASS[pl].auf ? 1 : 1 / (+q.get('spend' + pl) || SPEND[pl])) : { bought: ['–'] }, lo = loadoutText(), r = fly(idx, pl, true), teil = r.win && r.stage < r.stages;
            Object.keys(r.ups).forEach(function (k) { if (SP.PICKUPS[k].attr) drops += r.ups[k] * SP.DROP_PTS / SP.ATTR_PTS; });
            time += r.t; sum[pl][idx].gap.push(r.every); sum[pl][idx].wait.push(r.wait);
            if (tries === 1 && !weiter && !teil) { sum[pl][idx].second[0]++; if (r.win) sum[pl][idx].second[1]++; }
            fresh = false;
            if (r.win && !teil) hl.push(Math.round(100 * (1 - r.hull / r.hullMax)) + ':' + Math.round(100 * r.dmg / (lo.hull + lo.shield)));
            if (!teil) tries++;
            won = r.win && !teil; lost = !r.win; weiter = teil;
            sum[pl][idx][r.win ? 'crWin' : 'crLoss'].push(r.credits); if (r.win) summe += r.credits;
            if (r.win) { sum[pl][idx].lost.push(100 * (1 - r.hull / r.hullMax)); sum[pl][idx].dmgs.push(100 * r.dmg / (lo.hull + lo.shield)); }
            if (verbose) log('  P' + pl + ' S' + seed + ' M' + (idx + 1) + ' V' + tries + (r.stages > 1 ? ' E' + r.stage : '') + (teil ? ' weiter' : r.win ? ' SIEG' : r.timeout ? ' ZEIT' : ' tot ') + ' t=' + r.t + ' Boss@' + r.bossT + (r.boss !== null ? ' Rest=' + r.boss : '') + ' Schaden=' + r.dmg + '/' + (lo.hull + lo.shield) + ' heiß=' + r.hot + 's leer=' + r.leer + 's eMin=' + r.eMin + ' eTief=' + r.eTief + 's Treffer=' + r.hits + ' +' + r.credits + 'cr Drops=' + JSON.stringify(r.ups).replace(/"|,?\w+:0/g, '') + ' Waffen+' + r.loot +
              ' | Kasse ' + cr0 + ' Kauf[' + sh.bought.join('; ') + '] | ' + lo.w + ' DPS ' + lo.dps + ' dauer ' + lo.eff + ' Hitze ' + lo.heat + '/' + lo.cool);
          }
          const m = sum[pl][idx], ast = attrState();
          m.time.push(time); m.attr.push(ast.pct); m.attrDrop.push(ast.top ? 100 * Math.min(ast.top, drops) / ast.top : 0); m.attrRest.push(ast.rest); m.cash.push(SP.save.credits); if (won) m.crSum.push(summe);
          m.tries.push(won ? tries : max + 1); if (won && tries === 1) m.first++; if (!won) m.fail++;
          line.push(won ? tries : '>' + max); if (!won) hl.push('-');
          if (!won) { SP.save.completed[SP.LEVELS[idx].id] = true; SP.save.unlocked = Math.max(SP.save.unlocked, idx + 2); }   // weiter messen
        }
        log('P' + pl + ' Saat ' + seed + ': Versuche je Mission ' + line.join(' / ') + '   Verlust ' + hl.join(' / ') + '   Endstand: ' + SP.save.credits + ' cr, ' + JSON.stringify(loadoutText()) + ' Wing ' + SP.save.wing);
      });
    });
    log('');
    log('Güte | Mission | Versuche (Mittel) | Verteilung | beim 1. Versuch | nicht geschafft');
    const short = [];
    const mean = function (a) { return a.length ? Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length) : '–'; };
    pilots.forEach(function (pl) {
      sum[pl].forEach(function (m, i) {
        const avg = m.tries.reduce(function (a, b) { return a + b; }, 0) / m.tries.length;
        log('P' + pl + ' | M' + (i + 1) + ' | ' + f1(avg) + ' | ' + m.tries.slice().sort().join(' ') + ' | ' + m.first + '/' + m.tries.length + ' | ' + m.fail);
      });
      log('P' + pl + ' eingesammelt je gewonnener ETAPPE (ohne Prämie und Erstbonus): ' + sum[pl].map(function (m) { return mean(m.crWin); }).join(' / ') + '   je Niederlage: ' + sum[pl].map(function (m) { return mean(m.crLoss) + ' (' + m.crLoss.length + ')'; }).join(' / '));
      log('P' + pl + ' Einnahmen je MISSION, alle gewonnenen Etappen samt Prämie (mit Erstbonus): ' + sum[pl].map(function (m, i) { const L = SP.LEVELS[i], x = mean(m.crSum); return x === '–' ? x : x + L.reward + ' (' + (x + L.reward + L.first) + ')'; }).join(' / '));
      log('P' + pl + ' bei Siegen verlorene Hülle in %: ' + sum[pl].map(function (m) { return mean(m.lost); }).join(' / ') + '   erlittener Schaden in % von Hülle + Schild: ' + sum[pl].map(function (m) { return mean(m.dmgs); }).join(' / '));
      log('P' + pl + ' Attribute nach dem Sieg in %: ' + sum[pl].map(function (m) { return mean(m.attr); }).join(' / ') + '   nur durch Drops: ' + sum[pl].map(function (m) { return mean(m.attrDrop); }).join(' / ') +
        '   Kaufpreis des Rests: ' + sum[pl].map(function (m) { return mean(m.attrRest); }).join(' / ') + '   Kasse: ' + sum[pl].map(function (m) { return mean(m.cash); }).join(' / '));
      log('P' + pl + ' Flugzeit je Mission in s (alle Versuche): ' + sum[pl].map(function (m) { return mean(m.time); }).join(' / ') + ' = ' + Math.round(sum[pl].reduce(function (n, m) { return n + mean(m.time); }, 0) / 60) + ' min   alle … s ein Upgrade oder eine größere Münze: ' + sum[pl].map(function (m) { return f1(m.gap.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, m.gap.length)); }).join(' / ') + ' (längste Pause je Flug: ' + sum[pl].map(function (m) { return f1(m.wait.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, m.wait.length)); }).join(' / ') + ')');
      log('P' + pl + ' Siegquote in % beim 1. Versuch: ' + sum[pl].map(function (m) { return Math.round(100 * m.first / m.tries.length); }).join(' / ') + '   beim 2. Versuch: ' + sum[pl].map(function (m) { return m.second[0] ? Math.round(100 * m.second[1] / m.second[0]) + ' (' + m.second[0] + ')' : '–'; }).join(' / '));
      short.push('P' + pl + ' ' + sum[pl].map(function (m) { return f1(m.tries.reduce(function (a, b) { return a + b; }, 0) / m.tries.length); }).join('/'));
    });
    return short.join(' ; ');
  }

  /* ---------- Modi echt und stand ---------- Ausrüstung und Messwerte neun aufgezeichneter Flüge (M7 bis M9, alle im ersten Versuch
     geschafft): Schiff, Waffen je Platz (vorn, …, Kanzel zuletzt), Waffenkühler, Attributstufen, Geräte, dann das Gemessene:
     Sekunden, Treffer, Verlust an Hülle und Schild, Sekunden des Wächters oder Bosses, Anteil der Zeit in Bewegung in %. */
  const BW = { shield: 2, gen: 2, cooler: 1, boost: 1, copilot: 1 }, AE = { shield: 2, gen: 2, cooler: 2, armor: 2, repair: 1, copilot: 1 };
  const ECHT = [
    [6, 0, 'schildwall', 'blase_flamme_kanone_streu:3:10:8 blase_kanone_drohne:2:8:3 strahl_licht_streu_drohne:2:3:6 - - blase_eis_streu:5:8:5', [7, 7, 7, 7, 7, 7, 7, 7], 58, 4, 0, 464, 3, 62],
    [6, 1, 'schildwall', 'blase_flamme_kanone_streu:3:10:9 blase_kanone_drohne:2:10:3 strahl_licht_streu_drohne:2:4:7 - - blase_eis_streu:5:10:5', [7, 7, 7, 7, 7, 7, 7, 7], 59, 3, 0, 497, 5, 59],
    [6, 2, 'schildwall', 'blase_flamme_kanone_streu:3:10:9 blase_kanone_drohne:2:10:3 strahl_licht_streu_drohne:2:6:8 - - blase_eis_streu:5:10:5', [7, 7, 7, 7, 7, 7, 7, 7], 133, 10, 0, 1124, 92, 58],
    [7, 0, 'aegis', 'blase_flamme_kanone_streu:3:10:9 blase_kanone_drohne:2:10:10 strahl_licht_streu_drohne:2:10:9 - - blase_eis_streu:5:10:5', [7, 6, 6, 6, 5, 5, 10, 7], 65, 5, 101, 767, 5, 78],
    [7, 1, 'aegis', 'blase_flamme_kanone_streu:3:10:9 blase_kanone_drohne:2:10:10 strahl_licht_streu_drohne:2:10:9 blase_drohne:7:1:0 blase_flamme_kanone:5 blase_eis_streu:5:10:5', [7, 7, 6, 8, 8, 7, 10, 7], 63, 2, 0, 362, 6, 79],
    [7, 2, 'aegis', 'blase_flamme_kanone_streu:3:10:9 blase_kanone_drohne:2:10:10 strahl_licht_streu_drohne:2:10:9 blase_drohne:7:1:0 blase_flamme_kanone:5 blase_eis_streu:5:10:5', [7, 8, 8, 9, 10, 7, 10, 9], 175, 13, 0, 1192, 133, 70],
    [8, 0, 'aegis', 'blase_flamme_kanone_streu:4:10:10 blase_kanone_drohne:4:10:10 strahl_licht_streu_drohne:4:10:10 blase_drohne:7:10:10 blase_flamme_kanone:6:10:10 blase_eis_streu:5:10:10', [10, 10, 10, 10, 10, 10, 10, 10], 62, 3, 0, 676, 7, 78],
    [8, 1, 'aegis', 'blase_flamme_kanone_streu:4:10:10 blase_kanone_drohne:4:10:10 strahl_licht_streu_drohne:4:10:10 blase_drohne:7:10:10 blase_flamme_kanone:6:10:10 blase_eis_streu:5:10:10', [10, 10, 10, 10, 10, 10, 10, 10], 62, 5, 338, 715, 8, 61],
    [8, 2, 'aegis', 'blase_flamme_kanone_streu:4:10:10 blase_kanone_drohne:4:10:10 strahl_licht_streu_drohne:4:10:10 blase_drohne:7:10:10 blase_flamme_kanone:6:10:10 blase_eis_streu:5:10:10', [10, 10, 10, 10, 10, 10, 10, 10], 138, 16, 253, 1254, 98, 38]
  ];
  /* Stellt die Ausrüstung des Flugs E her. halten = Spielstand (Wegpunkt, Niederlagen) bleibt, sonst beginnt er neu */
  function ausstattenEcht(E, idx, halten) {
    const s0 = SP.save, run = halten && s0.run; SP.resetSave(); const s = SP.save, id = E[2]; if (run) s.run = run;
    SP.newShip(id); s.ship = id; s.wing = 1; for (let i = 0; i < idx; i++) { s.completed[SP.LEVELS[i].id] = true; SP.bossMerken(SP.LEVELS[i].boss, 2); }
    s.unlocked = idx + 1; SP.ATTRS.forEach(function (a, i) { s.ships[id].attrs[a.id] = E[4][i] * SP.ATTR_PTS; });
    const stufen = {}; if (id === 'aegis' && idx < 9) stufen.armor = [3, 4]; const F = id === 'aegis' ? AE : BW; Object.keys(F).forEach(function (k) { const e = {}; e[k] = F[k]; SP.devFit(id, e, stufen[k] ? stufen : 4); });
    s.inv = {}; const w = E[3].split(' '); s.slots = s.slots.map(function () { return null; });
    SP.devFit(id, {}, 1, w.map(function (k) { return k === '-' || (idx === 7 && /^(drohne|napalm)/.test(k)) ? 0 : 4; }));
    w.forEach(function (k, i) { if (k !== '-') { const p = SP.parseKey(k); s.slots[i] = SP.invAdd(p.id, p.lvl, 1, p.rate, p.crit); } });
    if (halten !== undefined && q.get('drossel') !== '0') SP.drosselVorschlag().raten.forEach(function (r, i) { if (r !== null) SP.setRate(s.slots[i], r, i); });   // Modus stand: hört vor dem Flug auf die Hitzewarnung (&drossel=0: volle Feuerrate)
  }
  const mitte = function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; };
  function echt() {
    const seeds = list('seeds', '1,2,3,4,5,6').map(Number), kurz = [];
    list('pilot', '6').map(Number).forEach(function (pl) {
      const ist = { n: 0, w: 0, tr: 0, v: 0, min: 0, trE: 0, vE: 0, minE: 0 };
      log('Pilot ' + pl + ' | geschafft | Zeit s echt/gemessen | Treffer/min | Verlust/min | davon Hülle in % | Schaden je Treffer | Wächter/Boss s | Bewegung % | überhitzt s | größte Verursacher (Treffer je Flug)');
      ECHT.forEach(function (E) {
        const A = { w: 0, t: [], tr: [], v: [], h: [], g: [], b: [], hot: [], wer: {} };
        seeds.forEach(function (seed) {
          ausstattenEcht(E, E[0]); seedRandom(seed * 1000 + E[0] * 10 + E[1]); if (E[1]) SP.save.run.at[SP.LEVELS[E[0]].id] = { st: E[1], pz: E[1], fails: 0, hier: 0 };
          const r = fly(E[0], pl, true), m = r.m, min = m.zeit / 60;
          if (r.win) A.w++; A.t.push(r.t); A.tr.push(m.treffer / min); A.v.push((m.huelle + m.schild) / min); A.h.push(m.huelle + m.schild ? 100 * m.huelle / (m.huelle + m.schild) : 0); A.g.push(m.guardT + m.kampfT); A.b.push(100 * m.weg / m.zeit); A.hot.push(r.hot);
          Object.keys(m.wer).forEach(function (k) { A.wer[k] = (A.wer[k] || 0) + m.wer[k][0] / seeds.length; });
          ist.n++; if (r.win) ist.w++; ist.tr += m.treffer; ist.v += m.huelle + m.schild; ist.min += min;
        });
        const minE = E[5] / 60; ist.trE += E[6]; ist.vE += E[7] + E[8]; ist.minE += minE;
        log('M' + (E[0] + 1) + '.' + (E[1] + 1) + ' | ' + A.w + '/' + seeds.length + ' | ' + E[5] + ' / ' + Math.round(mitte(A.t)) + ' | ' + f1(E[6] / minE) + ' / ' + f1(mitte(A.tr)) + ' | ' + Math.round((E[7] + E[8]) / minE) + ' / ' + Math.round(mitte(A.v)) + ' | ' + Math.round(100 * E[7] / (E[7] + E[8])) + ' / ' + Math.round(mitte(A.h)) +
          ' | ' + Math.round((E[7] + E[8]) / E[6]) + ' / ' + Math.round(mitte(A.v) / Math.max(0.01, mitte(A.tr))) + ' | ' + E[9] + ' / ' + Math.round(mitte(A.g)) + ' | ' + E[10] + ' / ' + Math.round(mitte(A.b)) + ' | 0 / ' + f1(mitte(A.hot)) + ' | ' + Object.keys(A.wer).sort(function (a, b) { return A.wer[b] - A.wer[a]; }).slice(0, 4).map(function (k) { return k + ' ' + f1(A.wer[k]); }).join(', '));
      });
      const z = 'P' + pl + ' Treffer/min ' + f1(ist.trE / ist.minE) + ' / ' + f1(ist.tr / ist.min) + ', Verlust/min ' + Math.round(ist.vE / ist.minE) + ' / ' + Math.round(ist.v / ist.min) + ', geschafft 9/9 / ' + ist.w + '/' + ist.n;
      log(z); kurz.push(z);
    });
    return kurz.join(' ; ');
  }
  /* Versuche je Mission mit der aufgezeichneten Ausrüstung (M10 mit der aus M9): Eine Niederlage kostet einen Versuch, weiter geht es an
     derselben Etappe wie im Spiel, samt Hilfe nach Niederlagen. Gekauft wird nichts. */
  function stand() {
    const seeds = list('seeds', '1,2,3,4,5,6').map(Number), max = +q.get('max') || 8, kurz = [];
    list('pilot', '6').map(Number).forEach(function (pl) { list('mis', '6,7,8,9').map(Number).forEach(function (idx) {
      const V = [], E3 = [[], [], []], w = [], boss = [], beweg = [], hot = [], leer = [], je = [], tr = [], v = [], voll = [], eb = [], ebMax = [], wer = {}, durch = [0, 0, 0];
      seeds.forEach(function (seed) {
        let tot = 0, st = 0; const wo = [0, 0, 0]; SP.resetSave(); seedRandom(seed * 1000 + idx * 10 + pl);
        while (st < 3 && tot < max) {
          const E = ECHT[Math.min(8, Math.min(idx, 8) * 3 - 18 + st)]; ausstattenEcht(E, idx, tot + st > 0);
          const r = fly(idx, pl, true), m = r.m, min = m.zeit / 60; if (m.guardT) w.push(m.guardT); if (m.kampfT && r.win) boss.push(m.kampfT);
          beweg.push(100 * m.weg / m.zeit); hot.push(100 * r.hot / m.zeit); leer.push(100 * r.leer / m.zeit); tr.push(m.treffer / min); v.push((m.huelle + m.schild) / min); voll.push(100 * m.voll / m.zeit); eb.push(m.eb / m.zeit); ebMax.push(m.ebMax); je.push(100 * m.max / (r.hullMax + SP.shipStats(SP.save.ship).shield));
          Object.keys(m.wer).forEach(function (k) { wer[k] = (wer[k] || 0) + m.wer[k][1]; });
          if (r.win) st++; else { tot++; wo[st]++; }
        }
        V.push(tot + 1); wo.forEach(function (n, i) { E3[i].push(n + 1); durch[i] += n; });
      });
      const sum = Object.keys(wer).reduce(function (a, k) { return a + wer[k]; }, 0);
      log('P' + pl + ' M' + (idx + 1) + ' | Versuche ' + f1(mitte(V)) + ' (' + V.join(' ') + ') | Niederlagen je Etappe ' + durch.join('/') + ' | Wächter ' + f1(mitte(w)) + ' s | Boss ' + f1(mitte(boss)) + ' s | Treffer/min ' + f1(mitte(tr)) + ' | Verlust/min ' + Math.round(mitte(v)) + ' | größter Treffer ' + Math.round(Math.max.apply(null, je)) + ' % | Schild voll ' + Math.round(mitte(voll)) + ' % | Bewegung ' + Math.round(mitte(beweg)) + ' % | Geschosse im Bild ' + f1(mitte(eb)) + ', Spitze ' + Math.round(mitte(ebMax)) + ' | überhitzt ' + f1(mitte(hot)) + ' % | Energie leer ' + f1(mitte(leer)) + ' % | ' +
        Object.keys(wer).sort(function (a, b) { return wer[b] - wer[a]; }).slice(0, 6).map(function (k) { return k + ' ' + Math.round(100 * wer[k] / sum) + ' %'; }).join(', '));
      kurz.push('P' + pl + ' M' + (idx + 1) + ' ' + f1(mitte(V)));
    }); });
    return kurz.join(' ; ');
  }


  /* ---------- Modus: Stufen ---------- kaufbare Stufe je Waffe nach jeder Mission, ohne Vorrat im Lager
     links nur mit den Einnahmen des letzten Siegs, rechts mit allem bis dahin Verdienten; darunter der Preis je Stufe */
  function stages() {
    const W = [21000, 34500, 55500, 93000, 154000, 254000], ids = ['blase', 'blase_gewehr', 'laser', 'rail', 'explosiv', 'strahl_licht_gewehr_streu'];
    SP.resetSave();
    const s = SP.save, top = function (id) { let n = 0; for (let l = 1; l <= SP.WEAPON_MAX_LVL; l++) if (SP.quote({ make: id + ':' + l }).ok) n = l; return n; };
    ids.forEach(function (id) { SP.learn(id); }); s.inv = {}; s.slots = s.slots.map(function () { return null; });
    log('nach Mission | Credits Flug / gesamt | ' + ids.map(function (id) { return SP.MODULES[id].name; }).join(' | '));
    let sum = SP.START_CREDITS;
    SP.LEVELS.forEach(function (L, i) {
      s.completed[L.id] = true; const one = W[i] + L.first; sum += one;
      log('M' + (i + 1) + ' | ' + one + ' / ' + sum + ' | ' + ids.map(function (id) { s.credits = one; const a = top(id); s.credits = sum; return a + ' / ' + top(id); }).join(' | '));
    });
    s.credits = 1e9;
    for (let l = 1; l <= SP.WEAPON_MAX_LVL; l++) log('Preis Stufe ' + l + ' | ' + ids.map(function (id) { const x = SP.quote({ make: id + ':' + l }); return x.ok ? x.price : x.why; }).join(' | '));
    return 'stufen';
  }

  /* ---------- Modus: feste Bewaffnung ---------- &etappe=1: jede Etappe einzeln wie im Spiel, mit der Verstärkung nach &fails=6 Niederlagen */
  function fixed() {
    const pilots = list('pilot', '1,2').map(Number), seeds = list('seeds', '1,2').map(Number), miss = list('mis', '0').map(Number), shipId = q.get('ship') || 'vanguard';
    const sets = (q.get('mods') || 'blase').split('|'), attr = +q.get('attr') || 0, wing = +q.get('wing') || 0;
    log('Schiff ' + shipId + ', Attributpunkte je Attribut ' + attr + ', Wingmen ' + wing);
    log('Mission | Waffen | Güte | Siege | Zeit (Siege) | Schaden/Leben | Boss-Rest bei Niederlage | überhitzt s');
    miss.forEach(function (idx) {
      sets.forEach(function (set) {
        pilots.forEach(function (pl) {
          let wins = 0, tsum = 0, dmg = 0, hp = 0, hot = 0;
          const rest = [];
          seeds.forEach(function (seed) {
            seedRandom(seed * 1000 + pl + idx * 77);
            SP.resetSave();
            const s = SP.save;
            if (!s.ships[shipId]) SP.newShip(shipId);
            s.ship = shipId; s.wing = wing; s.inv = {};
            for (let i = 0; i < idx; i++) s.completed[SP.LEVELS[i].id] = true;
            SP.ATTRS.forEach(function (a) { s.ships[shipId].attrs[a.id] = attr; });
            (q.get('eq') || '').split(',').filter(Boolean).forEach(function (t) { const p = t.split(':'); const e = {}; e[p[0]] = +p[1] || 1; SP.devFit(shipId, e); });
            set.split(',').forEach(function (t, i) { const p = t.split(':'); s.slots[i] = SP.invAdd(SP.alsWaffe(p[0]), +p[1] || 1, 1, +p[2] || 0, +p[3] || 0); });
            const lo = loadoutText();
            if (q.get('etappe') === '1') SP.stagesOf(SP.LEVELS[idx]).forEach(function (x, st) { seedRandom(seed * 1000 + pl + idx * 77 + st); s.run.at[SP.LEVELS[idx].id] = { st: st, pz: st, fails: +q.get('fails') || 0, hier: +q.get('fails') || 0 }; const e = fly(idx, pl, true); rest.push('E' + (st + 1) + (e.win ? '+' : '-')); });
            const r = q.get('etappe') === '1' ? { win: false, dmg: 0, hot: 0, boss: null, t: 0 } : fly(idx, pl);
            if (r.win) { wins++; tsum += r.t; } else if (q.get('etappe') !== '1') rest.push(r.boss === null ? 'vor Boss t=' + r.t : r.boss);
            dmg += r.dmg; hp = lo.hull + lo.shield; hot += r.hot;
          });
          log('M' + (idx + 1) + ' | ' + set + ' | P' + pl + ' | ' + wins + '/' + seeds.length + ' | ' + (wins ? Math.round(tsum / wins) + ' s' : '–') + ' | ' + Math.round(dmg / seeds.length) + '/' + hp + ' | ' + rest.join(', ') + ' | ' + f1(hot / seeds.length));
        });
      });
    });
    return 'fix';
  }

  /* ---------- Modus: Schiffe ---------- jedes Schiff mit demselben Vermögen: &mis=3&geld=170000 (samt Schiffspreis; &frei=1: Preis
     nicht abgezogen) &ship=falke,corsair &etappen=1 (jede Etappe einzeln statt der ganzen Mission) &funde=12 (Waffen-Drops der vorigen Missionen). Kauft ein wie in der Kampagne und fliegt. */
  function ships() {
    const pilots = list('pilot', '3').map(Number), seeds = list('seeds', '1,2').map(Number), idx = +(q.get('mis') || 3), money = +(q.get('geld') || 170000);
    log('Schiff | Güte | Siege % | Zeit s | Schaden in % der Lebenspunkte | Hülle weg % | Leben | Dauerleistung | Rest-Credits | Schaden je Minute in % der Lebenspunkte');
    list('ship', Object.keys(SP.SHIPS).join()).forEach(function (id) {
      const d = SP.SHIPS[id];
      if (q.get('frei') !== '1' && d.price > money) { log(d.name + ' | zu teuer'); return; }
      pilots.forEach(function (pl) {
        KLASSE = CLASS[pl]; let w = 0, n = 0; const a = { q: [], t: [], d: [], h: [], l: [], e: [], c: [], k: '' };
        seeds.forEach(function (seed) {
          seedRandom(seed * 1000 + 7);
          SP.resetSave(); const s = SP.save;
          for (let i = 0; i < idx; i++) s.completed[SP.LEVELS[i].id] = true;
          s.unlocked = idx + 1;
          for (let i = 0; i < (+q.get('funde') || idx * 5); i++) { const x = SP.rollWeaponDrop(SP.stufe(i % Math.max(1, idx))); SP.invAdd(x.id, x.lvl, 1); }
          s.ups.rate = s.ups.crit = idx * 2;
          if (id !== 'vanguard') { SP.newShip(id); s.ship = id; }
          SP.ATTRS.forEach(function (t) { s.ships[id].attrs[t.id] = Math.min(SP.attrMax(id, t.id), Math.max(1, 2 * idx - 1)) * SP.ATTR_PTS; });
          s.credits = money - (q.get('frei') === '1' ? 0 : d.price);
          shop(1 / (SPEND[pl] || 1));
          const lo = loadoutText(), einzeln = q.get('etappen') === '1';
          SP.stagesOf(SP.LEVELS[idx]).slice(0, einzeln ? 9 : 1).forEach(function (x, st) {
            if (einzeln) SP.save.run.at[SP.LEVELS[idx].id] = { st: st, pz: st, fails: 0, hier: 0 };
            const r = fly(idx, pl, einzeln);
            n++; if (r.win) { w++; a.t.push(r.t); a.h.push(100 * (1 - r.hull / r.hullMax)); }
            a.d.push(100 * r.dmg / (lo.hull + lo.shield)); a.q.push(6000 * r.dmg / (lo.hull + lo.shield) / r.t);
          });
          a.l.push(lo.hull + lo.shield); a.e.push(lo.eff); a.c.push(SP.save.credits); a.k = lo.w;
        });
        const m = function (v) { return v.length ? Math.round(v.reduce(function (x, y) { return x + y; }, 0) / v.length) : '–'; };
        log(d.name + ' | P' + pl + ' | ' + Math.round(100 * w / n) + ' | ' + m(a.t) + ' | ' + m(a.d) + ' | ' + m(a.h) + ' | ' + m(a.l) + ' | ' + m(a.e) + ' | ' + m(a.c) + ' | ' + m(a.q) + ' | ' + a.k);
      });
    });
    return 'schiffe';
  }

  /* ---------- Modus: Schiffsreihe ---------- alle Schiffe im Vergleich (BALANCE.md 22): &mis=2,5,8 (ab 0) &ship=… &pilot=6 &seeds=1,2,3,4 &max=8
       &art=geld  gleiches Vermögen je Mission &geld=70000,300000,1200000 (samt Schiffspreis): Funde und Attribute wie im Modus schiffe, kauft ein wie in der Kampagne
       &art=voll  voller Ausbau: Attribute am Anschlag, alle Fassungen und Waffenkühler auf Stufe 4, je Platz eine Waffe aus VOLLW (die stärkste in der Hauptfassung)
     Versuche wie im Modus stand: Eine Niederlage kostet einen Versuch, weiter geht es an derselben Etappe samt Hilfe nach Niederlagen; gekauft wird dazwischen nichts. */
  const VOLLW = { 2: 'schmiedeschlag:3:3:2 hydrabiss:3:3 elektroschuss:3 explosiv:3 laser:3 frostkugel:3 stoss:3 blase_streu:3',
    5: 'spinnennetz:5:9:7 rail:5:5:5 strahl_licht_gewehr_streu:5:5:4 glutbrut:4:4:3 strahl_licht_gewehr_streu:4:3 lichtbogen:4 explosiv:4 frostkugel:4',
    8: 'strahl_licht_gewehr_streu:8:10:10 zwillingsgestirn:8:9:8 strahl_licht_streu:7:4 blase_flamme_kanone:7:6:4 blase_drohne:7:5 kaleidoskop:7:5 blase_flamme_kanone_streu:6:6:4 blase_blitz_kanone:6:3' };
  function reihe() {
    const pilots = list('pilot', '6').map(Number), seeds = list('seeds', '1,2,3,4').map(Number), max = +q.get('max') || 8, art = q.get('art') || 'voll', geld = list('geld', '70000,300000,1200000').map(Number), CO = SP.CO_SLOT;
    log('Mission | Schiff | Güte | Versuche | je Reihe | Treffer/min | Verlust/min in % von Hülle + Schild | Boss s | Flugzeit s | Leben | Dauerleistung | Hitze : Kühlung | Rest-Credits | Waffen');
    list('mis', '2,5,8').map(Number).forEach(function (idx, mi) {
      list('ship', Object.keys(SP.SHIPS).join()).forEach(function (id) {
        const d = SP.SHIPS[id], money = geld[Math.min(mi, geld.length - 1)], n = SP.stagesOf(SP.LEVELS[idx]).length;
        if (art === 'geld' && d.price > money) { log('M' + (idx + 1) + ' | ' + d.name + ' | zu teuer (' + d.price + ' > ' + money + ')'); return; }
        pilots.forEach(function (pl) {
          KLASSE = CLASS[pl]; const V = [], tr = [], v = [], boss = [], zeit = [], rest = []; let lo = null;
          seeds.forEach(function (seed) {
            seedRandom(seed * 1000 + 7); SP.resetSave(); const s = SP.save;
            for (let i = 0; i < idx; i++) s.completed[SP.LEVELS[i].id] = true;
            s.unlocked = idx + 1;
            if (id !== 'vanguard') { SP.newShip(id); s.ship = id; }
            if (art === 'geld') {
              for (let i = 0; i < idx * 5; i++) { const x = SP.rollWeaponDrop(SP.stufe(i % Math.max(1, idx))); SP.invAdd(x.id, x.lvl, 1); }
              s.ups.rate = s.ups.crit = idx * 2;
              SP.ATTRS.forEach(function (t) { s.ships[id].attrs[t.id] = Math.min(SP.attrMax(id, t.id), Math.max(1, 2 * idx - 1)) * SP.ATTR_PTS; });
              s.credits = money - d.price; shop(1 / (SPEND[pl] || 1));
            } else {
              SP.ATTRS.forEach(function (t) { s.ships[id].attrs[t.id] = SP.attrMax(id, t.id) * SP.ATTR_PTS; });
              const e = {}; SP.EQ_KINDS.forEach(function (k) { e[k] = d[SP.EQ_SLOT[k]]; }); SP.devFit(id, e, 4, 4);
              const ws = (q.get('waffen') || VOLLW[idx] || VOLLW[8]).split(/[ ,]/); let j = 0; s.inv = {}; s.slots = s.slots.map(function () { return null; });
              const setz = function (i) { for (let t = 0; t < ws.length; t++) { const p = SP.parseKey(ws[(j + t) % ws.length]); if (i === CO || !SP.mountWhy(id, i, SP.keyOf(p))) { j += t + 1; s.slots[i] = SP.invAdd(p.id, p.lvl, 1, p.rate, p.crit); return; } } };
              for (let i = 0; i < d.slots; i++) setz(i);
              if (d.xCopilot) setz(CO);
              SP.drosselVorschlag().raten.forEach(function (r, i) { if (r !== null) SP.setRate(s.slots[i], r, i); });
            }
            lo = loadoutText(); rest.push(SP.save.credits);
            const snap = JSON.stringify(SP.save); let tot = 0, st = 0, run = null, t = 0;
            while (st < n && tot < max) {
              SP.save = JSON.parse(snap); if (run) SP.save.run = run;
              const r = fly(idx, pl, true), m = r.m, min = Math.max(1, m.zeit) / 60; run = SP.save.run; t += r.t;
              tr.push(m.treffer / min); v.push(100 * (m.huelle + m.schild) / min / (lo.hull + lo.shield)); if (m.kampfT && r.win) boss.push(m.kampfT);
              if (r.win) st++; else tot++;
            }
            V.push(st < n ? max + 1 : tot + 1); zeit.push(t);
          });
          log('M' + (idx + 1) + ' | ' + d.name + ' | P' + pl + ' | ' + f1(mitte(V)) + ' | ' + V.join(' ') + ' | ' + f1(mitte(tr)) + ' | ' + Math.round(mitte(v)) + ' | ' + Math.round(mitte(boss)) + ' | ' + Math.round(mitte(zeit)) + ' | ' + (lo.hull + lo.shield) + ' | ' + lo.eff + ' | ' + lo.heat + ' : ' + lo.cool + ' | ' + Math.round(mitte(rest)) + ' | ' + lo.w);
        });
      });
    });
    return 'reihe ' + art;
  }

  /* ---------- Modus: Hitze ---------- lohnt sich der letzte Waffenplatz? Je Schiff zufällige Bewaffnungen aus Zweiern und Dreiern der
     Stufe &stufe=3 unter Dauerfeuer. &attr=4 (Stufen Kühlung), &geraet=0,1,2 (Stufe der Kühler, 0 = keine), &wk=1 (Stufe der
     Waffenkühler). Ausgabe je Kühlerstufe: Hitze/s : Kühlung, Anteil der Zeit überhitzt, Dauerschaden aller Waffen gegen die
     beste Auswahl mit einer Waffe weniger in %. Heckwaffen zählen voll. */
  const FALL = [
    { id: 'phantom', wk: 4, fit: { gen: 4, boost: 1, tractor: 1 }, attrs: {}, waffen: ['blase_flamme_kanone_streu:3:10:7', 'blase_streu:2:0:10', 'laser:2'] },
    { id: 'schildwall', wk: 4, fit: { gen: [1, 4], cooler: 4, boost: 1, shield: 1 }, attrs: { shield: 3, regen: 3 }, waffen: ['blase_flamme_kanone_streu:3:10:7', 'blase_kanone_drohne:2:3:3', 'strahl_licht_streu_drohne:2:3:3'] },
    { id: 'vanguard', wk: 1, fit: { boost: 1, shield: 1 }, attrs: { hull: 2, shield: 2, speed: 1, regen: 1, agile: 0, cool: 2, cd: 0, energy: 1 }, waffen: ['blase:2', 'laser:2'] },   // Startschiff vor dem ersten Kauf
    { id: 'salamander', wk: 2, fit: { cooler: 2, boost: 2, shield: 2, armor: 2 }, attrs: {}, waffen: ['blase_flamme_kanone_streu:3:4:3', 'blase_streu:3:3:3', 'laser:3'] },   // ohne Generatorfassung
    { id: 'schildwall', neu: true, wk: 4, fit: { gen: 4, boost: 1, cooler: 1 }, attrs: { hull: 3, shield: 3, speed: 3, regen: 3, agile: 3, cool: 3, cd: 3, energy: 3 }, waffen: ['blase_flamme_kanone_streu:3:10:7', 'blase_streu:2:0:10', 'laser:2'] }   // frisch gekauft: Waffen und Geräte des Phantoms ziehen um, Restgeld in einen Kühler, halbe Attribute
    , { id: 'aegis', wk: 4, fit: { gen: 4, cooler: 4, shield: 4, armor: 4, repair: 4, copilot: 4 }, attrs: {}, waffen: ['blase_flamme_kanone_streu:4:10:10', 'blase_kanone_drohne:4:10:10', 'strahl_licht_streu_drohne:4:10:10', 'blase_drohne:7:10:10', 'blase_flamme_kanone:6:10:10'], co: 'blase_eis_streu:5:10:10' }   // voller Ausbau
  ];
  function ausstatten(F, l) {   // Spielstand mit Schiff, Geräten, Kühlerstufe l und Waffen des Prüffalls F
    SP.resetSave(); if (!SP.save.ships[F.id]) SP.newShip(F.id); SP.save.ship = F.id; const S = SP.save.ships[F.id];
        SP.ATTRS.forEach(function (a) { S.attrs[a.id] = (F.attrs[a.id] === undefined ? SP.attrMax(F.id, a.id) : F.attrs[a.id]) * SP.ATTR_PTS; });
        Object.keys(F.fit).concat(+l && F.fit.cooler === undefined && SP.SHIPS[F.id].xCooler ? ['cooler'] : []).forEach(function (k) { const e = {}; const v = F.fit[k]; e[k] = Array.isArray(v) ? v[0] : SP.SHIPS[F.id][SP.EQ_SLOT[k]]; SP.devFit(F.id, e, k === 'cooler' ? +l : Array.isArray(v) ? v[1] : v); });
    SP.devFit(F.id, {}, 1, F.wk); SP.save.inv = {}; SP.save.slots = SP.save.slots.map(function () { return null; });
    F.waffen.forEach(function (k, i) { const x = SP.parseKey(k); SP.save.slots[i] = SP.invAdd(x.id, x.lvl, 1, x.rate, x.crit); });
    if (F.co) { const x = SP.parseKey(F.co); SP.save.slots[SP.CO_SLOT] = SP.invAdd(x.id, x.lvl, 1, x.rate, x.crit); }
  }
  /* Modus rate: Hitze, Kühlung und Zeit bis zur Überhitzung der Prüffälle bei voller und um 1, 2, … Stufen gedrosselter Feuerrate */
  function rateTab() {
    log('Prüffall | gedrosselt um | Hitze/s : Kühlung | überhitzt nach | Dauerschaden/s | Energie Ertrag : Höchstverbrauch');
    FALL.forEach(function (F) { [0, 1, 2, 3, 4, 5, 10].forEach(function (d) {
      ausstatten(F, F.fit.cooler || 0); const st = SP.shipStats(F.id), min = function (k) { if (!k) return k; const p = SP.parseKey(k); return SP.key(p.id, p.lvl, p.rate, p.crit, Math.max(0, p.rate - d)); };
      const W = SP.loadout(SP.activeSlots().map(min), st, min(SP.save.slots[SP.CO_SLOT]) && SP.SHIPS[F.id].xCopilot && F.co ? min(SP.save.slots[SP.CO_SLOT]) : null, SP.wcoolOf(F.id), F.id), H = SP.heatInfo(W, st), B = SP.energieBilanz(st, W);
      log(F.id + (F.neu ? ' frisch' : '') + ' | ' + d + ' | ' + f1(H.gen) + ' : ' + f1(H.cool) + ' | ' + (H.secs === Infinity ? 'nie' : f1(H.secs) + ' s') + ' | ' + Math.round(W.reduce(function (n, w) { return n + w.dps; }, 0) * Math.min(1, H.cool / H.gen)) + ' | ' + f1(B.ertrag) + ' : ' + f1(B.hoechst));
    }); });
    return 'rate';
  }
  /* Modus flug: die Prüffälle fliegen je Etappe der Mission &mis=3 (ab 0): &fall=0,1 &l=0,1 (Kühlerstufe) &pilot=4 */
  function fallFlug() {
    list('fall', '0').forEach(function (f) { list('l', String(FALL[f].fit.cooler || 0)).forEach(function (l) { list('mis', '3').forEach(function (m) {
      const A = { n: 0, w: 0, t: 0, hot: 0, leer: 0, tief: 0, min: 0 };
      list('seeds', '1,2,3,4').forEach(function (seed) { SP.stagesOf(SP.LEVELS[m]).forEach(function (x, st) {
        ausstatten(FALL[f], l); seedRandom(seed * 1000 + st); SP.save.run.at[SP.LEVELS[m].id] = { st: st, pz: st, fails: 0, hier: 0 }; const r = fly(+m, +(q.get('pilot') || 4), true);
        A.n++; if (r.win) A.w++; A.t += r.t; A.hot += r.hot; A.leer += r.leer; A.tief += r.eTief; A.min += r.eMin;
      }); });
      log(FALL[f].id + ' Kühler ' + l + ' M' + (+m + 1) + ' | Etappen geschafft ' + A.w + '/' + A.n + ' | überhitzt ' + f1(100 * A.hot / A.t) + ' % | Energie unter 30 % ' + f1(100 * A.tief / A.t) + ' %, leer ' + f1(100 * A.leer / A.t) + ' %, tiefster Stand im Mittel ' + Math.round(A.min / A.n) + ' %');
    }); }); });
    return 'flug';
  }
  /* Modus energie: Ertrag gegen Höchstverbrauch je Schiff (SP.energieBilanz). Grund = keine Geräte, je Platz eine Energieblase; sonst alle
     Fassungen (Kanzel ohne Sitz) auf Stufe &geraet=1,4 samt Waffenkühlern, je Platz &waffe=schnell_feuer:3, Attribute &attr=5. */
  function energieTab() {
    const zeile = function (name, st, ws) { const B = SP.energieBilanz(st, ws); log(name + ' | ' + f1(B.ertrag) + ' | ' + f1(B.hoechst) + ' | ' + (B.leerNach === Infinity ? 'reicht' : f1(B.leerNach) + ' s') + ' | Kühlung ' + Math.round(100 * B.last) + ' % | ' + Object.keys(B.teile).map(function (k) { return k + ' ' + f1(B.teile[k]); }).join(', ')); };
    const laden = function (id) { return SP.loadout(SP.activeSlots(), SP.shipStats(id), null, SP.wcoolOf(id), id); };
    log('Schiff | Ertrag | Höchstverbrauch | Speicher leer nach | Auslastung | Teile');
    FALL.forEach(function (F) { [0, 1].forEach(function (g) { ausstatten(F, F.fit.cooler || 0); if (g) { if (SP.SHIPS[F.id].xGen < 2) return; SP.devFit(F.id, { gen: 2 }, { gen: [4, 1] }); } zeile('Prüffall ' + F.id + (g ? ' + 2. Generator Stufe 1' : ''), SP.shipStats(F.id), laden(F.id)); }); });
    Object.keys(SP.SHIPS).forEach(function (id) {
      const n = SP.SHIPS[id].slots, w = q.get('waffe') || Object.keys(SP.MODULES).filter(function (k) { return SP.MODULES[k].from && SP.MODULES[k].from.length === 2; })[0] + ':3';
      const setz = function (k) { const p = SP.parseKey(k); SP.save.slots = SP.save.slots.map(function () { return null; }); for (let i = 0; i < n; i++) SP.save.slots[i] = SP.invAdd(p.id, p.lvl, 1); };
      SP.resetSave(); if (!SP.save.ships[id]) SP.newShip(id); SP.save.ship = id; setz('blase:1'); zeile(id + ' Grund', SP.shipStats(id), laden(id));
      list('geraet', '1,4').forEach(function (l) {
        const e = {}; SP.EQ_KINDS.forEach(function (k) { if (k !== 'copilot') e[k] = SP.SHIPS[id][SP.EQ_SLOT[k]]; });
        SP.ATTRS.forEach(function (a) { SP.save.ships[id].attrs[a.id] = Math.min(SP.attrMax(id, a.id), +(q.get('attr') || (+l === 1 ? 2 : 6))) * SP.ATTR_PTS; });
        SP.devFit(id, e, +l, +l); setz(w); zeile(id + ' voll Stufe ' + l + ' (' + w + ')', SP.shipStats(id), laden(id));
      });
    });
    return 'energie';
  }
  /* Modus frisch: jedes Schiff so, wie es aus dem Laden kommt – keine Geräte, Attribute &attr=0, alle Plätze mit Waffen der
     vorigen Mission – in der Mission, vor der man es sich leistet (&mis= überschreibt sie). Wie oft ist der Speicher leer? */
  function frisch() {
    const AB = { vanguard: 0, aegis: 6, phantom: 2, corsair: 4 }, seeds = list('seeds', '1,2').map(Number);
    const zaeh = +(q.get('zaeh') || 5); SP.LEVELS.forEach(function (L) { L.dmgMul /= zaeh; });   // Treffer schwächen, sonst enden die Flüge zu früh zum Messen
    log('Schiff | Mission | Waffen | Bilanz Ertrag : Höchstverbrauch | leer nach | Siege Etappen | leer % der Zeit | unter 30 % | überhitzt %');
    list('ship', Object.keys(SP.SHIPS).join()).forEach(function (id) {
      const d = SP.SHIPS[id], m = q.get('mis') ? +q.get('mis') : SP.has(AB, id) ? AB[id] : d.unlock ? 3 : 1, lvl = Math.max(1, SP.dropMaxLvl(Math.max(1, m)));
      const ws = (q.get('waffen') || (m < 2 ? 'blase_kanone,blase_streu,laser' : 'blase_gewehr_lader,laser,blase_streu,puls,strahl_flamme_streu')).split(','), A = { n: 0, w: 0, t: 0, leer: 0, tief: 0, hot: 0, min: 0 }; let B = null, txt = '';
      seeds.forEach(function (seed) { SP.stagesOf(SP.LEVELS[m]).forEach(function (x, st) {
        SP.resetSave(); const s = SP.save; for (let i = 0; i < m; i++) s.completed[SP.LEVELS[i].id] = true; if (!s.ships[id]) SP.newShip(id); s.ship = id;
        SP.ATTRS.forEach(function (a) { s.ships[id].attrs[a.id] = Math.min(SP.attrMax(id, a.id), +(q.get('attr') || 0)) * SP.ATTR_PTS; });
        s.inv = {}; s.slots = s.slots.map(function () { return null; });
        const da = []; for (let i = 0, j = 0; i < d.slots; i++) { let k = null; for (let v = 0; v < ws.length && !k; v++) { const y = SP.key(ws[(j + v) % ws.length], lvl); if (!SP.mountWhy(id, i, y)) { k = y; j += v + 1; } } if (k) { s.slots[i] = SP.invAdd(SP.parseKey(k).id, lvl, 1); da.push(k); } }
        txt = da.join(' '); const st0 = SP.shipStats(id); B = SP.energieBilanz(st0, SP.loadout(SP.activeSlots(), st0, null, SP.wcoolOf(id), id));
        seedRandom(seed * 1000 + st); s.run.at[SP.LEVELS[m].id] = { st: st, pz: st, fails: 0, hier: 0 }; const r = fly(m, +(q.get('pilot') || 4), true);
        A.n++; if (r.win) A.w++; A.t += r.t; A.leer += r.leer; A.tief += r.eTief; A.hot += r.hot;
      }); });
      log(id + ' | M' + (m + 1) + ' | ' + txt + ' | ' + f1(B.ertrag) + ' : ' + f1(B.hoechst) + ' | ' + (B.leerNach === Infinity ? 'reicht' : f1(B.leerNach) + ' s') + ' | ' + A.w + '/' + A.n + ' | ' + f1(100 * A.leer / A.t) + ' | ' + f1(100 * A.tief / A.t) + ' | ' + f1(100 * A.hot / A.t) + ' | tiefster Stand im Mittel ' + Math.round(A.min / A.n) + ' %');
    });
    return 'frisch';
  }
  /* Modus beute: mittlerer Verkaufserlös der Bossbeute je Sieg bei Wiederholungen, gegen die Prämie der Mission */
  function beute() {
    log('Mission | Prämie | Signaturwaffe | übrige | zusammen | % der Prämie | Einzelwerte in höchster Stufe');
    SP.LEVELS.forEach(function (L, i) {
      seedRandom(i + 1); SP.resetSave(); SP.save.bossw = {}; SP.save.bossw[L.boss] = 2; let sig = 0, rest = 0; const N = 4000, w = function (x) { return x ? SP.sellValue(x.id + ':' + x.lvl) : 0; };
      for (let k = 0; k < N; k++) { const r = SP.signaturBeute(L.boss, L.stufe), ks = r.rest.slice(); if (r.sig) sig += w(r.sig); for (let n = r.sig ? 1 : 0; n < 2 && ks.length; n++) rest += w(SP.gegnerDrop(ks.splice(Math.floor(SP.rng() * ks.length), 1)[0], L.stufe)); }
      log('M' + (i + 1) + ' | ' + L.reward + ' | ' + Math.round(sig / N) + ' | ' + Math.round(rest / N) + ' | ' + Math.round((sig + rest) / N) + ' | ' + Math.round(100 * (sig + rest) / N / L.reward) + ' | ' + SP.ARMS.boss[L.boss].map(function (k) { const p = SP.parseKey(k), l = Math.min(p.lvl, SP.dropMaxLvl(i + 1)); return p.id + ':' + l + ' ' + SP.sellValue(p.id + ':' + l); }).join(', '));
    });
    return 'beute';
  }
  function heatTab() {
    const lvl = +(q.get('stufe') || 3), attr = +(q.get('attr') || 4), wk = +(q.get('wk') || 0), M = SP.MODULES, base = Object.keys(M).filter(function (id) { return SP.istWaffe(id) && SP.teileZahl(id) < 4; });
    log('Stufe ' + lvl + ', Kühlungsattribut ' + attr + ', Waffenkühler ' + wk + ' (' + base.length + ' Waffen)');
    log('Prüffälle (Ausrüstung des Auftraggebers nach M5) | Hitze/s : Kühlung | Dauerfeuer-Anteil | Schaden/s dauernd, je mit 1, 2, 3 Waffen | Energie: Ertrag gegen Volllast');
    FALL.forEach(function (F) {
      ['0', '1', '2', '3', '4'].filter(function (l) { return +l === (F.fit.cooler || 0) || F.id === 'phantom'; }).forEach(function (l) {
        ausstatten(F, l);
        const st = SP.shipStats(F.id), ws = SP.loadout(F.waffen, st, null, F.waffen.map(function () { return F.wk; }), F.id), t = [1, 2, 3].map(function (n) { const w = ws.slice(0, n), g = w.reduce(function (a, x) { return a + x.heat; }, 0); return Math.round(w.reduce(function (a, x) { return a + x.dps; }, 0) * Math.min(1, st.cool / g)); });
        const g = ws.reduce(function (a, x) { return a + x.heat; }, 0), B = SP.energieBilanz(st, ws);
        log(F.id + ' Kühler ' + l + ' | ' + f1(g) + ' : ' + f1(st.cool) + ' | ' + Math.round(100 * Math.min(1, st.cool / g)) + ' % | ' + t.join(' / ') + ' | ' + f1(B.ertrag) + ' gegen ' + f1(B.hoechst) + ', leer nach ' + f1(B.leerNach) + ' s ' + JSON.stringify(B.teile, function (k, v) { return typeof v === 'number' ? Math.round(v * 10) / 10 : v; }));
      });
    });
    list('ship', Object.keys(SP.SHIPS).join()).forEach(function (id) {
      const out = [];
      list('geraet', '0,1,2,4').forEach(function (gl) {
        seedRandom(5); SP.resetSave(); if (!SP.save.ships[id]) SP.newShip(id); SP.save.ship = id;
        SP.save.ships[id].attrs.cool = Math.min(SP.attrMax(id, 'cool'), attr) * SP.ATTR_PTS;
        const n = SP.SHIPS[id].slots; if (+gl && SP.SHIPS[id].xCooler) SP.devFit(id, { cooler: SP.SHIPS[id].xCooler }, +gl);
        const st = SP.shipStats(id); let gen = 0, hot = 0, plus = 0, N = 200;
        for (let k = 0; k < N; k++) {
          const ws = []; for (let i = 0; i < n; i++) { const w = SP.buildWeapon(base[Math.floor(SP.rng() * base.length)] + ':' + lvl, st); w.heat *= 1 - SP.wcoolCut(wk); ws.push(w); }
          const eff = function (l) { const g = l.reduce(function (a, w) { return a + w.heat; }, 0), d = l.reduce(function (a, w) { return a + w.dps; }, 0); return { g: g, d: d * Math.min(1, st.cool / g), hot: Math.max(0, 1 - st.cool / g) }; };
          const all = eff(ws), less = n > 1 ? Math.max.apply(null, ws.map(function (w) { return eff(ws.filter(function (x) { return x !== w; })).d; })) : 1;
          gen += all.g / N; hot += all.hot / N; plus += 100 * (all.d / less - 1) / N;
        }
        out.push('K' + gl + ' ' + Math.round(gen) + ':' + Math.round(st.cool) + ' ' + Math.round(100 * hot) + '% ' + (plus > 0 ? '+' : '') + Math.round(plus));
      });
      log(SP.SHIPS[id].name + ' | ' + SP.SHIPS[id].slots + ' | ' + out.join(' | '));
    });
    return 'hitze';
  }

  /* ---------- Modus: Tabellen ---------- */
  function tables() {
    SP.resetSave();
    const M = SP.MODULES, st = SP.shipStats('vanguard');
    const cost = function (id) { return SP.baseCost(id); };
    log('## Waffen (Stufe 1, Vanguard, Kühlung ' + st.cool + ')');
    log('Waffe | Art | DPS | +Brand | Hitze/s | DPS je Hitze | Dauer | Kosten | beste Zutat (Dauer) | Fusion/Zutat');
    const rows = SP.weaponIds().filter(SP.istWaffe).map(function (id) {
      const w = SP.buildWeapon(id + ':1', st), d = M[id];
      const dauer = function (x) { return x.dps * Math.min(1, st.cool / x.heat); };
      let bestIn = 0;
      SP.fusionRoutes(id).forEach(function (r) { r.forEach(function (z) { bestIn = Math.max(bestIn, dauer(SP.buildWeapon(z + ':1', st))); }); });
      return { id: id, name: d.name, kind: !d.from ? 'Basis' : ["", "", "Zweier", "Dreier", "Vierer"][d.from.length], gen: !!d.gen, dps: w.dps, burn: w.burn, heat: w.heat, dph: w.dps / w.heat, dauer: dauer(w), cost: cost(id), bestIn: bestIn };
    });
    const only = q.get('all') ? rows : rows.filter(function (r) { return !r.gen || q.get('gen'); });
    only.forEach(function (r) { log(r.name + ' | ' + r.kind + ' | ' + f1(r.dps) + ' | ' + f1(r.burn) + ' | ' + f1(r.heat) + ' | ' + f1(r.dph) + ' | ' + f1(r.dauer) + ' | ' + r.cost + ' | ' + (r.bestIn ? f1(r.bestIn) : '') + ' | ' + (r.bestIn ? (r.dauer / r.bestIn).toFixed(2) : '')); });
    const fus = rows.filter(function (r) { return r.kind !== 'Basis'; }), worse = fus.filter(function (r) { return r.dauer < r.bestIn * 0.999; });
    const dphs = rows.map(function (r) { return r.dph; }).sort(function (a, b) { return a - b; });
    log('Alle ' + rows.length + ' Waffen: DPS je Hitze von ' + f1(dphs[0]) + ' bis ' + f1(dphs[dphs.length - 1]) + ', Median ' + f1(dphs[dphs.length >> 1]));
    log('Fusionen mit Dauerleistung unter der stärksten Zutat: ' + worse.length + ' von ' + fus.length + (worse.length ? ' – ' + worse.sort(function (a, b) { return a.dauer / a.bestIn - b.dauer / b.bestIn; }).slice(0, 40).map(function (r) { return r.name + ' ' + (r.dauer / r.bestIn).toFixed(2); }).join(', ') : ''));
    const byDauer = rows.slice().sort(function (a, b) { return b.dauer - a.dauer; });
    log('Stärkste Dauerleistung: ' + byDauer.slice(0, 12).map(function (r) { return r.name + ' ' + f1(r.dauer); }).join(', '));
    log('Schwächste Dauerleistung: ' + byDauer.slice(-12).map(function (r) { return r.name + ' ' + f1(r.dauer); }).join(', '));
    log('');
    log('## Waffen-Upgrades (' + SP.MODULES.blase_gewehr.name + ' Stufe 1, Vanguard)');
    [0, 5, 10].forEach(function (n) { const a = SP.buildWeapon('blase_gewehr:1:' + n + ':0', st), b = SP.buildWeapon('blase_gewehr:1:0:' + n, st); log(n + ' Upgrades | Feuerrate: DPS ' + f1(a.dps) + ' Hitze ' + f1(a.heat) + ' | Krit: DPS ' + f1(b.dps) + ' Hitze ' + f1(b.heat)); });
    log('');
    log('## Schiffe (Grundzustand; volle Plätze mit Energieblase / mit ' + SP.MODULES.blase_gewehr.name + ')');
    log('Schiff | Preis | Plätze | Hülle | Schild | Regen | Tempo | Kühlung | Energieblasen: DPS, Hitze/s, s bis Überhitzung, Dauer-DPS | Gewehre: DPS, Hitze/s, s, Dauer-DPS | Energie +/s, Bedarf (Schub+Schild)');
    Object.keys(SP.SHIPS).forEach(function (id) {
      if (!SP.save.ships[id]) SP.newShip(id);
      const d = SP.SHIPS[id], s2 = SP.shipStats(id);
      const cell = function (wid) { const keys = []; for (let i = 0; i < d.slots; i++) keys.push(wid + ':1'); const ws = SP.loadout(keys, s2), h = SP.heatInfo(ws, s2), dps = ws.reduce(function (a, w) { return a + w.dps; }, 0); return Math.round(dps) + ', ' + f1(h.gen) + ', ' + (isFinite(h.secs) ? f1(h.secs) : '∞') + ', ' + Math.round(dps * Math.min(1, s2.cool / h.gen)); };
      log(d.name + ' | ' + d.price + ' | ' + d.slots + ' | ' + s2.hull + ' | ' + s2.shield + ' | ' + s2.regen + ' | ' + s2.speed + ' | ' + s2.cool + ' | ' + cell('blase') + ' | ' + cell('blase_gewehr') + ' | ' + s2.energyGen + ', ' + (s2.drawBoost + s2.drawShield));
    });
    log('');
    log('## Attribute und Geräte (Vanguard)');
    log('Attribut | je Punkt | je Stufe | Preis Stufe 1–3 | voll (30 Punkte)');
    SP.ATTRS.forEach(function (a) { log(a.name + ' | ' + f1(a.per / SP.ATTR_PTS * 100) + ' % | ' + f1(a.per * 100) + ' % | ' + [0, 1, 2].map(SP.attrCost).join('/') + ' | ' + Math.round(a.per * SP.ATTR_MAX * 100) + ' %'); });
    log('Summe aller Attributstufen eines Attributs: ' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (l) { return SP.attrCost(l); }).reduce(function (a, b) { return a + b; }, 0) + ' Credits');
    log('');
    log('## Missionen');
    log('Nr | Gegner | Summe Leben (ohne Boss) | Boss-Leben | Wellen bis s | Credits Abschüsse (nur Wellen) | Boss+Prämie | Summe | Erstbonus | schwächster Gegner (Leben) | Schüsse Grundschuss 1 / Schaden 12 / 14.4');
    SP.LEVELS.forEach(function (L, i) {
      let n = 0, hp = 0, cr = 0, lastT = 0, minHp = 1e9;
      L.waves.forEach(function (w) { const e = SP.ENEMIES[w[1]]; n += w[2]; hp += w[2] * e.hp * L.hpMul; cr += w[2] * Math.round(e.credits * L.creditMul / SP.COINS.round) * SP.COINS.round; lastT = Math.max(lastT, w[0] + (w[2] - 1) * w[3]); minHp = Math.min(minHp, e.hp * L.hpMul); });
      const b = SP.BOSSES[L.boss], bc = b.credits;   // Boss: fester Betrag
      log((i + 1) + ' ' + L.name + ' | ' + n + ' | ' + Math.round(hp) + ' | ' + b.hp + ' | ' + Math.round(lastT) + ' | ' + cr + ' | ' + bc + '+' + L.reward + ' | ' + (cr + bc + L.reward) + ' | ' + L.first + ' | ' + f1(minHp) + ' | ' + Math.ceil(minHp / 10) + ' / ' + Math.ceil(minHp / 12) + ' / ' + Math.ceil(minHp / 14.4));
    });
    log('');
    log('## Preise');
    log('Bausteine: ' + Object.keys(M).filter(function (id) { return !M[id].from; }).map(function (id) { return M[id].name + ' ' + M[id].price + (M[id].unlock ? ' (ab ' + M[id].unlock + ')' : ''); }).join(', '));
    log('Geräte: ' + Object.keys(SP.ITEMS).map(function (k) { return SP.ITEMS[k].name + ' ' + SP.ITEMS[k].price.join('/'); }).join(', ') + ', Waffenkühler ' + SP.WCOOL.price + ', Fusion kostenlos');
    log('Aufwertung Stufe 1→2 / 2→3 / 3→4: ' + Object.keys(SP.ITEMS).map(function (k) { return SP.ITEMS[k].name + ' ' + [1, 2, 3].map(function (l) { return SP.itemUpCost(k, l); }).join('/'); }).join(', ') + ', Waffenkühler ' + [1, 2, 3].map(SP.wcoolUpCost).join('/'));
    log('Attributstufen 1–10: ' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (l) { return SP.attrCost(l); }).join(' / ') + ' · Startkapital ' + SP.START_CREDITS);

    log('Drops: alle ' + SP.DROP_EVERY.join('–') + ' s');
    return 'tables';
  }

  /* ---------- Modus: Hitzevorschlag für die von Hand definierten Fusionen ----------
     Regel (BALANCE.md): Dauerleistung bei Kühlung 14 mindestens 6 % über der stärksten Zutat; DPS je Hitze mindestens
     4,0 (Zweier) bzw. 4,6 (Dreier), solange die Waffe allein überhitzt; höchstens 8. Gibt die nötigen Werte aus. */
  function suggest() {
    SP.resetSave();
    const M = SP.MODULES, st = SP.shipStats('vanguard'), COOL = 14, r2 = function (x) { return Math.round(x * 100) / 100; };
    const dauer = function (id) { const w = SP.buildWeapon(id + ':1', st); return w.dps * Math.min(1, COOL / w.heat); };
    SP.weaponIds().filter(SP.istWaffe).sort(function (a, b) { return (M[a].from ? M[a].from.length : 1) - (M[b].from ? M[b].from.length : 1); }).forEach(function (id) {
      const d = M[id], m = d.m, note = [];
      let w = SP.buildWeapon(id + ':1', st);
      if (d.from) {
        let bestIn = 0;
        SP.fusionRoutes(id).forEach(function (r) { r.forEach(function (z) { bestIn = Math.max(bestIn, dauer(z)); }); });
        const need = bestIn * 1.06, minDph = d.from.length === 2 ? 4.0 : 4.6;
        if (w.form !== 'flame' && w.dps < need) { m.dmg = Math.ceil((m.dmg || 1) * need / w.dps * 100) / 100; note.push('dmg: ' + m.dmg); w = SP.buildWeapon(id + ':1', st); }
        const allowed = Math.max(COOL, Math.min(COOL * w.dps / need, w.dps / minDph));
        if (w.heat > allowed * 1.001) { m.heat = Math.floor((m.heat || 1) * allowed / w.heat * 100) / 100; note.push('heat: ' + m.heat); w = SP.buildWeapon(id + ':1', st); }
      }
      if (w.dps / w.heat > 8) { m.heat = Math.ceil((m.heat || 1) * (w.dps / w.heat) / 8 * 100) / 100; note.push('heat: ' + m.heat + ' (Deckel)'); w = SP.buildWeapon(id + ':1', st); }
      if (note.length) log(id + ' -> ' + note.join(', ') + '   [DPS ' + f1(w.dps) + ', Hitze ' + f1(w.heat) + ', je Hitze ' + f1(w.dps / w.heat) + ', Dauer ' + f1(dauer(id)) + ']');
    });
    return 'suggest';
  }

  function run() {
    win = document.getElementById('g').contentWindow; SP = win.SP;
    (q.get('set') || '').split(',').filter(Boolean).forEach(function (t) {   // &set=ENEMY_SPEED:1.2,LEVELS.1.dmgMul:1.4 überschreibt einzelne Zahlen in SP
      const p = t.split(':'), path = p[0].split('.'), last = path.pop();
      path.reduce(function (o, k) { return o[k]; }, SP)[last] = +p[1];
    });
    list('dichte', '').forEach(function (k, i) {   // &dichte=1,1,1.2,1.2: Gegnerzahl je Welle in Mission 1, 2, … mal k, Abstände durch k
      if (+k !== 1) SP.LEVELS[i].waves.forEach(function (w) { if (w[2] > 1) { w[2] = Math.round(w[2] * k); w[3] /= +k; } });
    });
    let title;
    try {
      const m = q.get('m') || 'tables';
      title = (window.BALMODI || {})[m] ? window.BALMODI[m]({ win: win, SP: SP, q: q, log: log, list: list, seedRandom: seedRandom, fly: fly }) : m === 'echt' ? echt() : m === 'stand' ? stand() : m === 'rate' ? rateTab() : m === 'frisch' ? frisch() : m === 'beute' ? beute() : m === 'energie' ? energieTab() : m === 'flug' ? fallFlug() : m === 'hitze' ? heatTab() : m === 'stufen' ? stages() : m === 'schiffe' ? ships() : m === 'reihe' ? reihe() : m === 'camp' ? campaign() : m === 'fix' ? fixed() : m === 'suggest' ? suggest() : tables();
    } catch (e) { log('FEHLER ' + e.message + ' ' + (e.stack || '')); title = 'FEHLER ' + e.message; }
    document.getElementById('out').textContent = out.join('\n');
    document.title = 'BAL ' + title;
  }
  const fr = document.getElementById('g');
  if (fr.contentWindow && fr.contentWindow.SP && fr.contentDocument.readyState === 'complete') run(); else fr.addEventListener('load', run);
})();
