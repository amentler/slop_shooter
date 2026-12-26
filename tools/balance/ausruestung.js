/* Ausrüstungen aus der Geldkurve (GELDKURVE.md). Rechnet mit Node:  node tools\balance\ausruestung.js [-schreiben] [-reihen 15] [-nur m3-passend]
   oder ohne Node als Modus der Messseite:  szenarien.ps1 -query "?m=ausr&nur=m3-passend&reihen=5"  (gibt die fertigen Zeilen zum Eintragen aus)
   Ein durchschnittlicher Spieler läuft den Weg des Szenarios durch: Er bekommt genau das Geld der Geldkurve (js/model/geldkurve.js), findet, was dort im
   Mittel fällt, baut daraus, was er mit einfachen Fusionen (zwei oder drei Bausteine) hinbekommt, und kauft mit den echten Regeln und Preisen des Spiels ein.
   Er kauft nicht perfekt: Jeder Kauf wird nach Nutzen je Credit gewählt, den er aber nur grob einschätzt (RAUSCH). Von mehreren Zufallsreihen gilt die
   mittlere nach Kampfkraft. Dazu je Szenario der Pechfall (halb so viele Waffenfunde, baut nichts) und der Glücksfall (doppelte Funde, jede Fusion).
     -schreiben  trägt Budget, Neupreis und Ausrüstung in js/data/szenarien.js ein (nur Missionen bis GELDKURVE.bis). Namen und Ziele bleiben: danach
                 prüfen, ob der Name noch passt. Nach jeder Änderung an Preisen, Prämien, Münzen oder Funden neu laufen lassen, wenn der Selbsttest es meldet.
   Nach einer Änderung hier: Szenarien neu messen (tools\balance\szenarien.ps1). */
(function () {
'use strict';
const NODE = typeof module === 'object' && typeof require === 'function', fs = NODE && require('fs'), vm = NODE && require('vm'), path = NODE && require('path'), ROOT = NODE && path.join(__dirname, '..', '..');
const arg = function (n, d) { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };

/* Daten und Regeln des Spiels in der Reihenfolge der index.html, ohne Oberfläche */
function laden() {
  const noop = function () {}, el = function () { return { style: {}, classList: { add: noop, remove: noop, toggle: noop }, addEventListener: noop, appendChild: noop, getContext: function () { return null; }, setAttribute: noop, dataset: {} }; };
  const store = new Map(), w = { addEventListener: noop, location: { search: '', href: '', protocol: 'http:', hostname: '' }, navigator: { userAgent: '', language: 'en' }, console: console, setTimeout: setTimeout, clearTimeout: clearTimeout, setInterval: noop, performance: { now: function () { return 0; } }, URLSearchParams: URLSearchParams, matchMedia: function () { return { matches: false, addEventListener: noop }; }, screen: {}, devicePixelRatio: 1, innerWidth: 400, innerHeight: 800,
    localStorage: { getItem: function (k) { return store.has(k) ? store.get(k) : null; }, setItem: function (k, v) { store.set(k, String(v)); }, removeItem: function (k) { store.delete(k); }, key: function (i) { return Array.from(store.keys())[i]; }, get length() { return store.size; } } };
  w.window = w; w.document = { addEventListener: noop, createElement: el, getElementById: function () { return null; }, querySelector: function () { return null; }, querySelectorAll: function () { return []; }, body: el(), documentElement: el(), head: el(), scripts: [], currentScript: null };
  const c = vm.createContext(w);
  for (const m of fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="(js\/(?:core|data\/|model\/)[^"?]*)/g)) vm.runInContext(fs.readFileSync(path.join(ROOT, m[1]), 'utf8'), c, { filename: m[1] });
  c.SP.zufall = vm.runInContext('Math', c);
  return c.SP;
}
function rechner(SP) {
const Q = SP.geldkurve, A = SP.act;
function saat(a) { SP.zufall.random = function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const wuerfel = function () { return SP.zufall.random(); };

/* Schiffe, die der Spieler auf dem Weg zum Szenario kauft, das letzte fliegt er. m1-knapp und m1-passend fehlen: Sie sind fest die Startausrüstung (SP.START_GEAR). */
const WEG = {
  'm1-stark': ['stilett'],
  'm2-knapp': [], 'm2-passend': ['sammler'], 'm2-stark': ['phantom'],
  'm3-knapp': ['phantom'], 'm3-passend': ['igel'], 'm3-stark': ['phantom'],
  'm4-knapp': ['phantom', 'falke'], 'm4-passend': ['phantom', 'tandem'], 'm4-stark': ['phantom', 'dynamo'],
  'm6-knapp': ['phantom', 'schildwall'], 'm6-passend': ['phantom', 'corsair'], 'm6-stark': ['phantom', 'posten'],
  'm7-knapp': ['phantom', 'posten'], 'm7-passend': ['phantom', 'posten'], 'm7-stark': ['phantom', 'corsair'],
  'm8-knapp': ['phantom', 'posten'], 'm8-passend': ['phantom', 'corsair'], 'm8-stark': ['phantom', 'corsair', 'aegis'],
  'm9-knapp': ['phantom', 'corsair', 'banshee'], 'm9-passend': ['phantom', 'corsair', 'aegis'], 'm9-stark': ['phantom', 'corsair', 'aegis'],
  'm10-knapp': ['phantom', 'corsair', 'aegis'], 'm10-passend': ['phantom', 'corsair', 'seraph'], 'm10-stark': ['phantom', 'corsair', 'aegis'],
  'm11-knapp': ['phantom', 'corsair', 'aegis'], 'm11-passend': ['phantom', 'corsair', 'seraph']
};
/* Funde je Sieg: Waffen je Platz, Sekunden im Flug. In den Wellenmissionen gemessen (camp, Pilot 6), in den Konzeptmissionen nach ihrer Dauer geschätzt. Ein gescheiterter Flug bringt den Anteil TEIL davon. */
const WAFFEN = [5, 8, 2, 9, 5, 11, 2, 11, 6, 6, 11], ZEIT = [112, 149, 58, 170, 120, 290, 100, 300, 150, 200, 320], TEIL = 0.6, SAMMELT = 0.8, RAUSCH = 1.1, KASSE = 0.93;
const ART = { mittel: { funde: 1, baut: 3 }, pech: { funde: 0.5, baut: 0 }, glueck: { funde: 2, baut: 9 } };
let WIE = ART.mittel;

function kraft() {   // Dauerschaden und Leben des Spielstands
  const st = SP.shipStats(SP.save.ship), ws = SP.shipLoadout(st), H = SP.heatInfo(ws, st), E = SP.energieBilanz(st, ws);
  const dps = ws.reduce(function (n, w) { return n + w.dps * (w.form === 'flame' ? 0.7 : 1) * (w.charge ? 0.6 : 1); }, 0) * Math.min(1, H.cool / Math.max(0.01, H.gen)) * Math.min(1, 0.6 + 0.4 * E.ertrag / Math.max(0.01, 0.7 * E.hoechst));
  return { dps: dps, hp: st.hull + st.shield, u: Math.log(Math.max(1, dps)) + 0.9 * Math.log(st.hull + 1.5 * st.shield + 4 * st.regen + 15 * (st.repair || 0)) };
}
const merken = function () { return JSON.stringify(SP.save); }, zurueck = function (t) { SP.save = JSON.parse(t); };
function bestuecken() {   // die Waffen einbauen, die zusammen am meisten bringen
  const s = SP.save, n = SP.SHIPS[s.ship].slots, co = SP.hasCopilot && SP.hasCopilot(); s.slots = s.slots.map(function () { return null; });
  for (let i = 0; i < n + (co ? 1 : 0); i++) {
    const at = i < n ? SP.mountOrder ? SP.mountOrder(s.ship)[i] : i : SP.CO_SLOT; let best = null, bu = -1;
    Object.keys(s.inv).forEach(function (k) { if (!SP.waffe(k) || SP.freeCount(k) < 1 || SP.mountWhy(s.ship, at, k)) return; s.slots[at] = k; const u = kraft().u; if (u > bu) { bu = u; best = k; } });
    s.slots[at] = best;
  }
}
function bauen() {   // kostenloses Verschmelzen und Fusionieren, solange es die Bestückung verbessert
  if (!WIE.baut) return;
  for (let runde = 0; runde < 25; runde++) {
    bestuecken(); const u0 = kraft().u, vor = merken(), l = [], ks = Object.keys(SP.save.inv);
    ks.forEach(function (k, i) {
      const a = SP.parseKey(k); if (SP.canMerge(k)) l.push(function () { SP.merge(k); });
      ks.slice(i + 1).forEach(function (q) { const b = SP.parseKey(q), id = a.lvl === b.lvl && !a.rate && !b.rate && !a.crit && !b.crit && SP.fusionOf(a.id, b.id); if (id && SP.MODULES[id].from.length <= WIE.baut) l.push(function () { SP.fuse(id, a.lvl, k, q); }); });
    });
    let best = null, bu = u0 + 0.005;
    l.forEach(function (f) { f(); bestuecken(); const u = kraft().u; if (u > bu) { bu = u; best = merken(); } zurueck(vor); });
    if (!best) break; zurueck(best);
  }
  bestuecken();
}
function einkaufen(weg) {
  const s0 = SP.save, naechstes = weg.filter(function (id) { return !SP.save.ships[id]; })[0];
  const spart = naechstes && !SP.shipLock(naechstes) ? SP.SHIPS[naechstes].price : 0;
  if (spart && s0.credits >= spart) { A.buyShip(naechstes); A.selectShip(naechstes); Object.keys(SP.save.gear).forEach(function (k) { let n = 9; while (n-- && SP.gearFree(k) > 0 && A.fitItem(k).ok); }); }
  else if (spart > 0 && s0.credits > 0.5 * spart) { bauen(); upgrades(); return; }   // spart auf das nächste Schiff
  bauen(); upgrades();
  const rest = (1 - KASSE) * SP.save.credits;   // ein wenig bleibt immer übrig
  for (let runde = 0; runde < 80; runde++) {
    const s = SP.save, u0 = kraft().u, vor = merken(), d = SP.SHIPS[s.ship], l = [];
    const dazu = function (f) { l.push(f); };
    Object.keys(SP.MODULES).forEach(function (id) { if (!SP.MODULES[id].from && SP.MODULES[id].unlock <= SP.completedCount()) dazu(function () { const r = A.buyWeapon(id); if (r.ok && !SP.istWaffe(id) && WIE.baut) bauen(); return r; }); });
    s.slots.forEach(function (k, i) { if (!k) return; dazu(function () { return A.build({ raise: k, slot: i }); }); ['rate', 'crit'].forEach(function (a) { dazu(function () { return A.build({ up: a, key: k, slot: i }); }); }); });
    ['hull', 'shield', 'regen', 'cool', 'energy'].forEach(function (a) { dazu(function () { return A.buyAttr(a); }); });
    Object.keys(SP.ITEMS).forEach(function (id) { const kind = SP.ITEMS[id].art; if (id === 'traktor' || id === 'schub' || id === 'manoever') return;
      if (kind === 'wcool') { for (let i = 0; i < d.slots; i++) if (!SP.fitAt(s.ship, 'wcool', i)) { dazu(function () { return A.buyItem(id, i); }); break; } } else { const at = SP.fitOpen(kind); if (at >= 0) dazu(function () { return A.buyItem(id, at); }); } });
    Object.keys(s.ships[s.ship].fit).forEach(function (kind) { s.ships[s.ship].fit[kind].forEach(function (k, i) { if (k) dazu(function () { return A.upItem(k, i); }); }); });
    let best = null, bw = 0;
    l.forEach(function (f, i) {
      const c0 = SP.save.credits, r = f(), c = c0 - SP.save.credits;
      if (r.ok && c > 0 && SP.save.credits >= rest) { if (WIE.baut) bestuecken(); else bestuecken(); const g = kraft().u - u0; if (g > 0.004) { const x = g / Math.pow(c, 0.85) * Math.exp(RAUSCH * (wuerfel() + wuerfel() - 1)); if (x > bw) { bw = x; best = merken(); } } }
      zurueck(vor);
    });
    if (!best) break; zurueck(best);
  }
  bauen(); upgrades();
}
function upgrades() {   // gefundene Waffen-Upgrades: abwechselnd in die stärksten Waffen
  ['rate', 'crit'].forEach(function (a) { let n = 60; while (SP.save.ups[a] > 0 && n--) {
    const l = SP.save.slots.map(function (k, i) { return { k: k, i: i }; }).filter(function (x) { return x.k && SP.parseKey(x.k)[a] < SP.WUP_MAX; }).sort(function (x, y) { return SP.parseKey(x.k)[a] - SP.parseKey(y.k)[a] || SP.parseKey(y.k).lvl - SP.parseKey(x.k).lvl; });
    if (!l.length || !A.applyUp(l[0].k, a, l[0].i).ok) break;
  } });
}
/* Ein Flug: was der Spieler findet; das Geld kommt aus der Geldkurve */
function flug(idx, sieg, geld) {
  const L = SP.LEVELS[idx], teil = sieg ? 1 : TEIL, id = SP.save.ship, carry = SP.ARMS.carry[Math.min(SP.ARMS.carry.length, L.stufe) - 1], traeger = [].concat.apply([], Object.keys(carry).map(function (t) { return carry[t].slice(1); }));
  const mal = function (n) { return Math.floor(n + wuerfel()); };
  for (let n = mal(WAFFEN[idx] * teil * SAMMELT * WIE.funde); n > 0; n--) { const x = wuerfel() < 0.45 ? SP.rollWeaponDrop(L.stufe) : SP.gegnerDrop(traeger[Math.floor(wuerfel() * traeger.length)], L.stufe); if (x) SP.invAdd(x.id, x.lvl, 1); }
  const zeit = ZEIT[idx] * teil; let voll = 0;
  for (let n = mal((zeit / 3.75 + (sieg ? 4 : 0) + zeit / 12.5 * 0.55) * SAMMELT); n > 0; n--) { const l = SP.ATTRS.filter(function (a) { return SP.attrPoints(id, a.id) < SP.attrMax(id, a.id) * SP.ATTR_PTS; }); if (l.length) A.collectAttr(id, l[Math.floor(wuerfel() * l.length)].id); else voll++; }
  for (let n = mal(zeit / 12.5 * 0.85 * 0.2 * SAMMELT + voll * SP.SMALL_DROP.up); n > 0; n--) SP.save.ups[wuerfel() < 0.6 ? 'rate' : 'crit']++;
  if (sieg && SP.ARMS.boss[L.boss] && WIE !== ART.pech) { const b = SP.signaturBeute(L.boss, L.stufe); if (b.sig) A.collectWeapon(b.sig.id, b.sig.lvl); }
  if (sieg && SP.ARMS.boss[L.boss] && WIE === ART.pech && SP.bossStand(L.boss) < 2) { const b = SP.signaturBeute(L.boss, L.stufe); A.collectWeapon(b.sig.id, b.sig.lvl); }   // die erste Bosswaffe ist auch im Pech sicher
  const soll = SP.save.credits + geld; A.missionEnd({ idx: idx, win: sieg, credits: L.reward, earned: L.reward }); SP.save.credits = soll;   // Gerätefund, Freischaltung; der Betrag ist der der Geldkurve
}
/* Durchlauf bis zum Szenario s */
function spieler(s, reihe) {
  saat(reihe * 7919 + 13); SP.resetSave(); const weg = WEG[s.id], idx = s.m; let summe = SP.START_CREDITS; const nimm = function (i, sieg, n) { summe += n; flug(i, sieg, n); };
  for (let i = 0; i < idx; i++) {
    einkaufen(weg);
    if (i) { nimm(i, false, Q.mission(i).fehl); einkaufen(weg); }
    nimm(i, true, Q.mission(i).erst);
  }
  const V = Q.vorrat(idx);
  for (let n = Q.ARTEN.indexOf(s.art), k = 0; k < n; k++) { einkaufen(weg); nimm(idx, false, Math.round((V.stark - V.knapp) / 2)); }
  if (idx || s.art !== 'knapp') einkaufen(weg);
  if (SP.save.ship !== (weg[weg.length - 1] || 'vanguard')) throw new Error(s.id + ': ' + weg[weg.length - 1] + ' ist nicht bezahlbar');
  return { u: kraft(), stand: merken(), budget: summe };
}
function ausruestung(stand) {
  zurueck(stand); const s = SP.save, id = s.ship, d = SP.SHIPS[id], fit = s.ships[id].fit, voll = function (k) { const p = SP.parseKey(k); return SP.key(p.id, p.lvl, p.rate, p.crit); };
  const geraete = []; SP.EQ_KINDS.forEach(function (a) { (fit[a] || []).forEach(function (k) { if (k) geraete.push(k); }); });
  const kuehl = []; for (let i = 0; i < d.slots; i++) { const p = fit.wcool[i] && SP.parseGear(fit.wcool[i]); kuehl.push(p ? p.lvl : 0); }
  const o = { schiff: id, waffen: s.slots.slice(0, d.slots).map(function (k) { return k && voll(k); }), kuehler: kuehl, geraete: geraete, attr: SP.ATTRS.map(function (a) { return Math.min(SP.attrMax(id, a.id), Math.floor(s.ships[id].attrs[a.id] / SP.ATTR_PTS)); }) };
  if (s.slots[SP.CO_SLOT]) o.co = voll(s.slots[SP.CO_SLOT]);
  if (s.wing) o.wing = s.wing;
  return o;
}
/* Mittlere Reihe des Szenarios s mit allem, was in js/data/szenarien.js steht; kurz lässt Pech und Glück weg */
function rechne(s, reihen, kurz) {
  const lauf = function (wie, n) { WIE = ART[wie]; const l = []; for (let r = 1; r <= n; r++) l.push(spieler(s, r)); WIE = ART.mittel; return l.sort(function (a, b) { return a.u.dps * a.u.hp - b.u.dps * b.u.hp; }); };
  const zahl = function (x) { return Math.sqrt(x.u.dps * x.u.hp); }, js = function (v) { return JSON.stringify(v).replace(/"/g, '\'').replace(/,/g, ', '); };
  const l = lauf('mittel', reihen), m = l[Math.floor(l.length / 2)], p = !kurz && lauf('pech', 5)[2], g = !kurz && lauf('glueck', 5)[2], o = ausruestung(m.stand), rest = SP.save.credits, wert = SP.szenario.wert(Object.assign({ m: s.m }, o)), budget = Q.vorrat(s.m)[s.art];
  if (Math.abs(m.budget - budget) > 20) throw new Error(s.id + ': Budget ' + m.budget + ' statt ' + budget);
  return {
    text: [s.id.padEnd(11), String(budget).padStart(7), 'Rest', String(rest).padStart(6), 'Neupreis', String(wert.summe).padStart(7), '| Schaden', Math.round(m.u.dps), 'Leben', Math.round(m.u.hp), 'Kraft', Math.round(zahl(l[Math.floor(l.length * 0.2)])) + '/' + Math.round(zahl(m)) + '/' + Math.round(zahl(l[Math.floor(l.length * 0.8)])), kurz ? '' : 'Pech ' + Math.round(zahl(p)) + ' Glück ' + Math.round(zahl(g))].join(' '),
    werte: '{ budget: ' + budget + ', wert: ' + wert.summe + ', schiff: \'' + o.schiff + '\', waffen: ' + js(o.waffen) + (o.co ? ', co: \'' + o.co + '\'' : '') + ', kuehler: ' + js(o.kuehler.concat(o.co ? [0, 0, 0, 0, 0].slice(o.kuehler.length).concat(0) : [])) + ', geraete: ' + js(o.geraete) + ', attr: ' + js(o.attr) + (o.wing ? ', wing: ' + o.wing : '') + ' })'
  };
}
return { SP: SP, WEG: WEG, rechne: rechne };
}
/* Im Browser: Modus der Messseite */
if (!NODE) {
  window.BALMODI.ausr = function (T) {
    const SP = T.SP; SP.zufall = T.win.Math; const R = rechner(SP), nur = T.list('nur', '');
    SP.SZENARIEN.filter(function (s) { return R.WEG[s.id] && nur.indexOf(s.id) >= 0; }).forEach(function (s) { const t0 = Date.now(); let x; try { x = R.rechne(s, +(T.q.get('reihen') || 5), true); } catch (e) { T.log(e.message); return; } T.log(x.text + ' | ' + Math.round((Date.now() - t0) / 1000) + ' s'); T.log('ZEILE ' + s.id + ' ' + x.werte); });
    return 'ausr';
  };
  return;
}
const R = rechner(laden());
module.exports = { SP: R.SP, WEG: R.WEG };
if (require.main === module) {
  const reihen = +arg('-reihen', 15), nur = arg('-nur', ''), schreiben = process.argv.indexOf('-schreiben') >= 0, datei = path.join(ROOT, 'js', 'data', 'szenarien.js'); let text = fs.readFileSync(datei, 'utf8');
  R.SP.SZENARIEN.filter(function (s) { return R.WEG[s.id] && (!nur || nur.split(',').indexOf(s.id) >= 0); }).forEach(function (s) {
    const x = R.rechne(s, reihen); console.log(x.text, '|', x.werte);
    if (!schreiben) return;
    const zeile = new RegExp('(sz\\(' + (s.m + 1) + ', \'' + s.art + '\', (?:\'(?:[^\'\\\\]|\\\\.)*\'), )\\{.*\\}\\)');
    if (!zeile.test(text)) throw new Error('Zeile zu ' + s.id + ' nicht gefunden');
    text = text.replace(zeile, function (y, vorn) { return vorn + x.werte; });
  });
  if (schreiben) { fs.writeFileSync(datei, text); console.log('geschrieben: js/data/szenarien.js'); }
}
})();
