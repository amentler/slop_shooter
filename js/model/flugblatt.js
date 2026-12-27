/* Flugblatt: der Bericht eines Durchgangs zum Kopieren in einen Chat. Er steht für sich: Szenario, Welt, Ausrüstung samt heutigen Preisen und Gerät
   stehen darin ausgeschrieben, damit er auch nach einer Änderung am Szenario noch stimmt. Keine Namen, kein Spielstand, nichts wird gesendet.
   Text = kurze Übersicht auf Englisch, dahinter eine Zeile „DATEN {…}" zum Auswerten (tools\bericht.ps1). Messwerte: js/game/metrik.js.
   Durchgang D: { v: Fassung, sz Szenario (F.szenario) oder fehlt, kopf (F.kopf), fluege [Versuch wie in js/model/bericht.js, dazu welt (F.welt) und mess],
     urteil, einzel { gegner, boss; früher auch geld }, notiz, teil, mehr }. Mehrere Versuche derselben Etappe: Ausführlich bleibt der letzte. */
(function () {
  'use strict';
  const SP = window.SP, F = SP.flugblatt = { V: 1 };
  const glatt = function (s) { return String(s).replace(/\u00AD/g, ''); }, r1 = function (x) { return Math.round(x * 10) / 10; }, L = function (x) { return Array.isArray(x) ? x : []; };
  const zahl = function (n) { return String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }, komma = function (x) { return String(r1(+x || 0)); };
  F.zahl = zahl; F.komma = komma;

  /* ---------- Preise: neu gekauft, ohne Veredelung (die kostet Stücke, keine Credits allein) ---------- */
  F.preisWaffe = function (k) {
    const p = SP.parseKey(k); if (!p) return 0; let n = SP.sellValue(SP.key(p.id, p.lvl)) / SP.SELL;
    for (let i = 0; i < p.rate; i++) n += SP.upPrice('rate', i);
    for (let i = 0; i < p.crit; i++) n += SP.upPrice('crit', i);
    return Math.round(n);
  };
  F.preisGeraet = function (k) { const p = SP.parseGear(k); if (!p) return 0; let n = SP.ITEMS[p.id].price[0]; for (let l = 1; l < p.lvl; l++) n += SP.itemUpCost(p.id, l); return n; };
  F.preisAttr = function (stufe, schiff, attr) { let n = 0; for (let i = 0; i < stufe; i++) n += SP.attrCost(i, schiff, attr); return n; };

  /* Prüfsumme (FNV-1a) über beliebige Daten */
  F.summe = function (o) { const t = JSON.stringify(o); let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return ('0000000' + (h >>> 0).toString(16)).slice(-8); };
  let daten = '';   // Prüfsumme aller Spielwerte: gleiche Summe = gleiche Welt
  F.daten = function () { return daten || (daten = F.summe([SP.LEVELS, SP.RUN, SP.ENEMIES, SP.BOSSES, SP.ARMS, SP.SHIPS, SP.MODULES, SP.ITEMS, SP.IMPACT, SP.RAMM, SP.FOE, SP.HEAT, SP.ENERGY, SP.COINS, SP.PICKUPS, SP.WEAPON_BASE, SP.LVL_DMG, SP.ANSAGE])); };
  /* Prüfsumme über alle Werte in Großbuchstaben (auch Proben, Schilde, Szenarien): enger als F.daten. Mit beiden findet tools\bericht.ps1 den Commit;
     dafür braucht es weder Netz noch einen Server, der ein Datum mitschickt. Nur Daten und Regeln zählen (alles, was hier schon geladen ist). */
  const NAMEN = Object.keys(SP).filter(function (k) { return /^[A-Z][A-Z0-9_]*$/.test(k); }).sort();
  const still = function (o) { return Object.getOwnPropertyNames(o).filter(function (k) { return !o.propertyIsEnumerable(k); }).map(function (k) { return [k, o[k]]; }); };   // nicht aufzählbare Gegner der Proben (js/data/spiegelbild.js)
  let alles = '';
  F.alles = function () { return alles || (alles = F.summe(NAMEN.map(function (k) { return [k, SP[k]]; }).concat(still(SP.ENEMIES), still(SP.BOSSES)))); };

  F.szenario = function (s, teil) { return { id: s.id, name: s.name, art: s.art, summe: F.summe(s), ziel: s.ziel, teil: teil }; };
  /* Ausrüstung des Schiffs, das gerade fliegt, mit fertigen Werten und Preisen. ws = Waffen des Flugs, st = Schiffswerte des Flugs */
  F.bau = function (id, st, ws) {
    const d = SP.SHIPS[id], s = SP.save, wc = SP.wcoolOf(id), h = SP.heatInfo(ws, st), e = SP.energieBilanz(st, ws), rest = ws.slice(), P = { schiff: d.price || 0, waffen: 0, geraete: 0, attr: 0 };
    const waffen = [], geraete = [];
    s.slots.forEach(function (k, i) {
      if (!k || !(i < d.slots || (i === SP.CO_SLOT && SP.hasCopilot()))) return;
      const p = SP.parseKey(k), n = rest.findIndex(function (w) { return w.key === k; }), w = n >= 0 ? rest.splice(n, 1)[0] : { dps: 0, heat: 0 }, preis = F.preisWaffe(k); P.waffen += preis;
      waffen.push([k, glatt(SP.MODULES[p.id].name), i === SP.CO_SLOT ? 'Kanzel' : i + 1, p.lvl, p.soll, p.rate, p.crit, wc[i] || 0, Math.round(w.dps), r1(w.heat), preis, p.stell]);
      if (wc[i]) P.geraete += F.preisGeraet(SP.gearKey('wkuehler', wc[i]));
    });
    SP.EQ_KINDS.forEach(function (a) { if (a !== 'wcool') L(s.ships[id].fit[a]).forEach(function (k) { const p = k && SP.parseGear(k); if (!p) return; const preis = F.preisGeraet(k); P.geraete += preis; geraete.push([k, SP.ITEMS[p.id].name + ' ' + p.lvl, preis]); }); });
    const attr = SP.ATTRS.map(function (a) { const n = Math.floor(SP.attrPoints(id, a.id) / SP.ATTR_PTS); P.attr += F.preisAttr(n, id, a.id); return [a.name, n]; });
    P.summe = P.schiff + P.waffen + P.geraete + P.attr;
    return { schiff: id, name: d.name, attr: attr, waffen: waffen, geraete: geraete, wing: s.wing || 0, preis: P,
      werte: { huelle: Math.round(st.hull), schild: Math.round(st.shield), aufladung: r1(st.regen), ladepause: r1(st.sDelay), reparatur: r1(st.repair), tempo: Math.round(st.speed), wendig: r1(st.agility), schaden: r1(st.dmg * 100) / 100, krit: r1(100 * st.crit), faehigkeit: r1(st.cd),
        dps: Math.round(ws.reduce(function (n, w) { return n + w.dps; }, 0)), hitze: r1(h.gen), kuehlung: r1(st.cool), heissNach: isFinite(h.secs) ? r1(h.secs) : 0, strom: r1(e.ertrag), verbrauch: r1(e.hoechst), speicher: Math.round(st.energyCap) } };
  };
  /* L1 = Mission in der Sicht der geflogenen Etappe beim Start (SP.stageLevel); hilfe = Verstärkung */
  F.welt = function (idx, st, L1, hilfe) {
    const M = L1.herde || L1.anlage || L1.probe ? L1 : SP.karte(idx), all = SP.stagesOf(M), n = {}, g = L1.guard, b = L1.boss && SP.BOSSES[L1.boss]; let leben = 0;
    L(L1.waves).forEach(function (w) { const d = SP.ENEMIES[w[1]]; n[d.name] = (n[d.name] || 0) + w[2]; leben += d.hp * L1.hpMul * w[2]; });
    L(L1.einfluege).forEach(function (q) { const d = SP.ENEMIES[q[2]]; n[d.name] = (n[d.name] || 0) + q[3]; leben += d.hp * L1.hpMul * q[3]; });
    const o = { mission: M.name, etappe: all[st].name, hpMul: r1(L1.hpMul * 100) / 100, dmgMul: Math.round(L1.dmgMul * 100) / 100, creditMul: L1.creditMul, deckel: SP.trefferGrenze(L1.stufe), praemie: SP.stageShare(M, st), gegner: n, leben: Math.round(leben),
      jeEtappe: all.map(function (s) { return s.waves.reduce(function (a, w) { return a + w[2]; }, 0) + s.einfluege.reduce(function (a, q) { return a + q[3]; }, 0); }) };
    if (b) { o.boss = [b.name, Math.round(b.hp * (L1.bossHp || 1)), b.zeit || 0]; o.bossDmg = L1.bossDmg || 1; } if (g) o.waechter = [g.name, g.hp, g.zeit || 0];
    if (L1.druck) o.druck = L1.druck; if (hilfe) o.hilfe = hilfe;
    return o;
  };
  function geraet() {
    const u = navigator.userAgent, d = Math.round((window.devicePixelRatio || 1) * 100) / 100;
    return { bild: [window.innerWidth, window.innerHeight], dichte: d, art: /iPhone|iPad/.test(u) ? 'iPhone/iPad' : /Android/.test(u) ? 'Android' : 'Desktop', app: !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) };
  }
  const zwei = function (n) { return ('0' + n).slice(-2); };
  F.jetzt = function () { const d = new Date(); return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()) + ' ' + zwei(d.getHours()) + ':' + zwei(d.getMinutes()); };
  F.kopf = function (bau) { return { zeit: F.jetzt(), stand: SP.bericht.stand, daten: F.daten(), alles: F.alles(), geraet: geraet(), bau: bau }; };

  /* ---------- Zusammenfassen ---------- */
  /* Der letzte Flug jeder Etappe, in der Reihenfolge der Etappen */
  F.zuletzt = function (D) { const m = {}; D.fluege.forEach(function (v) { m[v.e] = v; }); return Object.keys(m).sort(function (a, b) { return a - b; }).map(function (k) { return m[k]; }); };
  const add = function (o, q) { Object.keys(q || {}).forEach(function (k) { const x = q[k]; if (!o[k]) o[k] = x.slice(); else x.forEach(function (n, i) { o[k][i] = k.indexOf('|') > 0 && i === 3 ? Math.max(o[k][i], n) : o[k][i] + n; }); }); };
  /* Alle Zahlen eines Durchgangs in einer flachen Tabelle; zusätzlich Listen je Waffe (wa), Angriff (wer), Gegner (ge, di). Teile: nur diese Abschnitte */
  F.werte = function (D, art) {
    const Fl = F.zuletzt(D).filter(function (v) { return v.mess; }), o = { t: 0, bis: 0, boss: 0, waechter: 0, schaden: 0, schildSchaden: 0, bossSchaden: 0, ueber: 0, abprall: 0, zielzeit: 0, raus: 0, rausGeld: 0, festGeld: 0, offen: 0, liegen: 0, geld: 0, praemie: 0, treffer: 0, huelle: 0, schild: 0, streif: 0, nah: 0,
      deckel: 0, tief: 100, tiefBoss: 100, tiefHuelle: 100, tiefSchild: 100, unter50: 0, unter25: 0, geheilt: 0, geladen: 0, hitze: 0, spitze: 0, heiss: 0, heissN: 0, energie: 0, energieTief: 100, leer: 0, skill: 0, strecke: 0, bewegt: 0, feuer: 0, groesster: 0, betaeubt: 0, betaeubtS: 0, ausfall: 0, ausfallS: 0, resist: 0, bossHeil: 0 };
    const X = { wk: {}, wa: {}, wer: {}, ge: {}, di: {}, zl: {}, uv: {}, funde: {}, ort: [0, 0, 0, 0, 0, 0, 0, 0, 0], groesster: '', wo: '', hp: 0 }; let dps = 0;
    Fl.forEach(function (v) {
      const letzt = v.e === v.von, hp = L(v.max)[0] + L(v.max)[1]; X.hp = hp; let eigen = 0;
      v.mess.teile.forEach(function (a) {
        if (art && a.art !== art) return;
        eigen += a.t; o.t += a.t; if (a.art === 'boss') o.boss += a.t; else if (a.art === 'waechter') o.waechter += a.t; else if (letzt) o.bis += a.t;
        o.schaden += a.dm || 0; o.schildSchaden += a.ds || 0; if (a.art === 'boss') o.bossSchaden += (a.dm || 0) + (a.ds || 0); o.ueber += a.ue || 0; o.abprall += a.ab || 0; o.zielzeit += a.zi || 0;
        o.resist += a.rs || 0;   // von der Resistenz des Bosses abgehalten (fehlt in älteren Berichten)
        o.treffer += a.tr || 0; o.huelle += a.hu || 0; o.schild += a.sc || 0; o.streif += a.str || 0; o.nah += a.nah || 0; o.deckel += a.gr || 0; const wi = L(a.wi); o.betaeubt += wi[0] || 0; o.betaeubtS += wi[1] || 0; o.ausfall += wi[2] || 0; o.ausfallS += wi[3] || 0;
        if (a.mx && a.mx[0] > o.groesster) { o.groesster = a.mx[0]; X.groesster = a.mx[1]; }
        const ti = L(a.ti); if (ti.length) { if (ti[4] < o.tief) { o.tief = ti[4]; X.wo = a.n + ', ' + Math.round(ti[5]) + ' s'; } o.tiefHuelle = Math.min(o.tiefHuelle, ti[0]); o.tiefSchild = Math.min(o.tiefSchild, ti[2]); if (a.art === 'boss') o.tiefBoss = Math.min(o.tiefBoss, ti[4]); }
        o.unter50 += L(a.u)[0] || 0; o.unter25 += L(a.u)[1] || 0; o.geheilt += a.he || 0; o.geladen += a.la || 0;
        const h = L(a.hz), e = L(a.en); o.hitze += (h[0] || 0) * a.t; o.spitze = Math.max(o.spitze, h[1] || 0); o.heiss += h[2] || 0; o.heissN += h[3] || 0; o.energie += (e[0] || 0) * a.t; o.energieTief = Math.min(o.energieTief, e.length ? e[1] : 100); o.leer += e[2] || 0;
        o.skill += a.sk || 0; o.strecke += a.we || 0; o.bewegt += a.be || 0; o.feuer += a.fe || 0; o.geld += a.gl || 0; o.liegen += L(a.mv)[1] || 0;
        L(a.ort).forEach(function (n, i) { X.ort[i] += n; });
        add(X.wk, a.wk); add(X.wa, a.wa); add(X.wer, a.wer); add(X.ge, a.ge); add(X.di, a.di); add(X.zl, a.zl || {}); o.bossHeil += a.hl || 0; Object.keys(a.uv || {}).forEach(function (k) { X.uv[k] = (X.uv[k] || 0) + a.uv[k]; });
      });
      dps += (v.mess.dps || 0) * eigen;
      if (!art) { const g = v.mess.geld || {}; o.praemie += g.praemie || 0; o.offen += v.mess.offen || 0; L(v.mess.funde).forEach(function (f) { X.funde[f[0]] = (X.funde[f[0]] || 0) + f[1]; }); }
    });
    o.zerstoert = 0; o.rest = 0; o.gerammt = 0;
    Object.keys(X.ge).forEach(function (k) { const z = X.ge[k]; o.zerstoert += z[0]; o.raus += z[1]; o.rest += z[2] + z[3] + z[4]; o.gerammt += z[3]; o.rausGeld += z[5]; });
    Object.keys(X.di).forEach(function (k) { o.rausGeld += X.di[k][5]; o.festGeld += X.di[k][5]; });   // feste Geschütze und Hindernisse entkommen nicht, man lässt sie übrig
    const t = o.t || 1; ['hitze', 'energie'].forEach(function (k) { o[k] /= t; }); o.bewegt = 100 * o.bewegt / t; o.feuer = 100 * o.feuer / t;
    o.erschienen = o.zerstoert + o.raus + o.rest; o.zerstoertProzent = 100 * o.zerstoert / (o.erschienen + o.offen || 1); o.dps = (o.schaden + o.schildSchaden) / (o.zielzeit || t); o.dpsSoll = dps / t;
    o.verpasst = o.rausGeld + o.liegen; o.geldProzent = 100 * o.geld / (o.geld + o.verpasst || 1); o.trefferMin = 60 * o.treffer / t; o.verlust = 100 * (o.huelle + o.schild) / (X.hp || 1); o.funde = Object.keys(X.funde).reduce(function (n, k) { return n + X.funde[k]; }, 0);
    X.res = Fl.map(function (v) { return v.e === v.von && Array.isArray(v.mess.res) ? v.mess.res : null; }).filter(Boolean)[0] || null;   // Resistenz des Bosses: [Stoff, Anteil %, Abzug %]
    const Ko = Fl.map(function (v) { return v.mess.ko; }).filter(Boolean)[0]; X.ko = Ko || null; o.riesen = o.geweckt = o.getoetet = 0;   // Schleichflug
    if (Ko) Object.keys(X.ko).forEach(function (k) { const q = X.ko[k]; o.riesen += q[0]; o.geweckt += q[1]; o.getoetet += q[2]; });
    let sch = 0, an = 0; Object.keys(X.wa).forEach(function (k) { if (k.indexOf(':') > 0) { sch += X.wa[k][1]; an += X.wa[k][2]; } }); o.quote = sch ? 100 * an / sch : 0;
    o.versuche = D.fluege.filter(function (v) { return v.aus === 'verloren'; }).length + (D.mehr || 0) + 1;
    Object.keys(o).forEach(function (k) { o[k] = r1(o[k]); });
    o.listen = X;
    return o;
  };

  /* ---------- Text ---------- */
  const AUS = F.AUS = { sieg: 'Victory', etappe: 'Stage cleared', verloren: 'destroyed', abbruch: 'aborted' };
  F.URTEILE = { gegner: { leicht: 'too easy', richtig: 'just right', schwer: 'too hard' }, boss: { leicht: 'too easy', richtig: 'just right', schwer: 'too hard' }, geld: { wenig: 'too few', richtig: 'just right', viel: 'too many' } };
  F.FRAGEN = { gegner: 'Enemies en route', boss: 'Boss' };
  F.EINZEL = Object.assign({}, F.FRAGEN, { geld: 'Credits' });   // auch die frühere Frage nach dem Geld: wird nicht mehr gestellt, alte Berichte zeigen sie weiter
  F.waffe = function (k) { const p = k.indexOf(':') > 0 && SP.parseKey(k); return p ? glatt(SP.MODULES[p.id].name) + SP.stufenName({ lvl: p.lvl, stell: p.stell }, true) : k; };
  const sorte = function (o, i) { return Object.keys(o).sort(function (a, b) { return o[b][i] - o[a][i]; }); };
  const ORT = ['top left', 'top center', 'top right', 'middle left', 'center', 'middle right', 'bottom left', 'bottom center', 'bottom right'];
  F.ort = function (X) { let m = 0; X.ort.forEach(function (n, i) { if (n > X.ort[m]) m = i; }); const s = X.ort.reduce(function (a, b) { return a + b; }, 0); return ORT[m] + ' (' + Math.round(100 * X.ort[m] / (s || 1)) + '%)'; };
  const WK = { stun: 'stunned', slow: 'slowed', jam: 'weapons offline', short: 'shield shorted', hook: 'hooked' };   // Angriffe mit eigener Wirkung (js/data/wirkung.js)
  /* Ausführliche Zeilen [Überschrift, Text], Grundlage für das Fenster nach dem Flug und den kopierten Text */
  F.zeilen = function (D) {
    const w = F.werte(D), X = w.listen, l = D.fluege[D.fluege.length - 1], K = D.kopf || {}, B = K.bau, z = [], letzte = F.zuletzt(D), b = letzte.map(function (v) { return v.boss && v.e === v.von ? v.boss : null; }).filter(Boolean)[0];
    const plus = function (a, t) { z.push([a, t]); };
    plus('Result', AUS[l.aus] + (l.von > 1 ? ' (stage ' + l.e + ' of ' + l.von + ')' : '') + ', attempt ' + (w.versuche - (l.aus === 'verloren' ? 1 : 0)) + ', duration ' + komma(w.t) + ' s' + (w.boss ? ', to the boss ' + komma(w.bis) + ' s' : '') + (l.aus === 'verloren' && l.durch ? ', destroyed by ' + l.durch + (l.art ? ' (' + l.art + ')' : '') : ''));
    if (b || w.waechter) plus('Boss', (b ? b[0] + ' ' + komma(w.boss) + ' s' + (b[2] ? ', ' + b[2] + '% health left' : ', defeated') + ', lowest point during it ' + Math.round(w.tiefBoss) + '%' : '') + (w.waechter ? (b ? ' · ' : '') + 'Guardian ' + komma(w.waechter) + ' s' : '') +
      letzte.map(function (v) { const p = v.mess && v.mess.teile.filter(function (a) { return a.ph; })[0]; return p && p.ph.length > 1 ? ' · per phase ' + p.ph.map(komma).join(' / ') + ' s' : ''; }).join(''));
    if (X.res && X.res[0] === 'fest') plus('Resistance', 'Boss: ' + X.res[1].toLowerCase() + ', held off ' + zahl(w.resist) + ' damage');
    else if (X.res) { const st = SP.RESISTENZ.stoffe.filter(function (s) { return s.id === X.res[0]; })[0]; plus('Resistance', 'Boss against ' + (st ? st.name.toLowerCase() : X.res[0]) + ' (' + X.res[1] + '% of the possible damage per second), −' + X.res[2] + '%, held off ' + zahl(w.resist) + ' damage'); }
    if (X.ko) plus('Giants', w.geweckt + ' of ' + w.riesen + ' awakened, ' + w.getoetet + ' killed (' + Object.keys(X.ko).map(function (k) { const q = X.ko[k]; return k + ' ' + q.join('/'); }).join(', ') + ' – present/awakened/killed)');
    else plus('Enemies', w.zerstoert + ' of ' + (w.erschienen + w.offen) + ' destroyed (' + Math.round(w.zerstoertProzent) + '%), ' + w.raus + ' escaped' + (w.raus ? ': ' + sorte(X.ge, 1).filter(function (k) { return X.ge[k][1]; }).map(function (k) { return k + ' ' + X.ge[k][1]; }).join(', ') : '') + (w.gerammt ? ', ' + w.gerammt + ' rammed' : '') + (w.offen ? ', ' + w.offen + ' never appeared' : ''));
    plus('Credits', zahl(w.geld) + ' collected' + (w.praemie ? ' + ' + zahl(w.praemie) + ' bonus' : '') + ' · missed ' + zahl(w.verpasst) + ' (escaped enemies ' + zahl(w.rausGeld - w.festGeld) + (w.festGeld ? ', leftover guns and obstacles ' + zahl(w.festGeld) : '') + ', left lying ' + zahl(w.liegen) + ')');
    const fu = Object.keys(X.funde), uv = Object.keys(X.uv); plus('Finds', (fu.map(function (k) { return k + (X.funde[k] > 1 ? ' ×' + X.funde[k] : ''); }).join(', ') || 'none') + (uv.length ? ' · missed: ' + uv.map(function (k) { return k + (X.uv[k] > 1 ? ' ×' + X.uv[k] : ''); }).join(', ') : ''));
    const ges = w.schaden + w.schildSchaden; plus('Dealt', zahl(ges) + ' damage' + (w.schildSchaden ? ' ( ' + zahl(w.schildSchaden) + ' of it to shields)' : '') + (w.bossSchaden ? ', to the boss ' + zahl(w.bossSchaden) + (w.bossHeil >= 1 ? ' (regained ' + zahl(w.bossHeil) + ')' : '') : '') + Object.keys(X.zl).map(function (k) { return ', to the ' + k + ' ' + zahl(X.zl[k][0]); }).join('') + ', ' + zahl(w.dps) + ' per second with a target (possible ' + zahl(w.dpsSoll) + '), hit rate ' + Math.round(w.quote) + '%, overkill ' + zahl(w.ueber) + ', sustained fire ' + Math.round(w.feuer) + '%');
    plus('Per weapon', sorte(X.wa, 0).filter(function (k) { return X.wa[k][0] + X.wa[k][3] >= 1; }).map(function (k) { const q = X.wa[k]; return F.waffe(k) + ' ' + zahl(q[0] + q[3]) + ' (' + Math.round(100 * (q[0] + q[3]) / (ges || 1)) + '%)'; }).join(', ') || 'no damage');
    plus('Taken', w.treffer + ' hits (' + komma(w.trefferMin) + ' per minute), hull −' + zahl(w.huelle) + ', shield −' + zahl(w.schild) + (w.groesster ? ', biggest ' + zahl(w.groesster) + ' from ' + X.groesster : '') + ' · grazes ' + w.streif + ', near misses ' + w.nah);
    if (w.treffer) plus('From', Object.keys(X.wer).sort(function (a, c) { return X.wer[c][1] + X.wer[c][2] - X.wer[a][1] - X.wer[a][2]; }).slice(0, 6).map(function (k) { const q = X.wer[k], n = k.split('|'); return n[0] + ' ' + n[1] + ' ' + zahl(q[1] + q[2]) + ' (' + q[0] + '×)'; }).join(', '));
    if (w.betaeubt || w.ausfall) plus('Hit effects', 'stunned ' + w.betaeubt + '× (' + komma(w.betaeubtS) + ' s), weapon down ' + w.ausfall + '× (' + komma(w.ausfallS) + ' s)');
    const wk = Object.keys(X.wk); if (wk.length) plus('Special attacks', wk.map(function (k) { const n = k.split('|'), q = X.wk[k]; return (WK[n[1]] || n[1]) + ' by ' + n[0] + ' ' + q[0] + '× (' + komma(q[1]) + ' s)'; }).join(', '));
    plus('Lowest point', Math.round(w.tief) + '% of health' + (X.wo ? ' (' + X.wo + ')' : '') + ', hull ' + Math.round(w.tiefHuelle) + '%, shield ' + Math.round(w.tiefSchild) + '% · below 50%: ' + komma(w.unter50) + ' s, below 25%: ' + komma(w.unter25) + ' s · shield recharged ' + zahl(w.geladen) + (w.geheilt ? ', repaired ' + zahl(w.geheilt) : ''));
    plus('Heat, energy', 'Average heat ' + Math.round(w.hitze) + '%, peak ' + Math.round(w.spitze) + '%, overheated ' + komma(w.heiss) + ' s (' + w.heissN + '×) · average energy ' + Math.round(w.energie) + '%, lowest ' + Math.round(w.energieTief) + '%, empty ' + komma(w.leer) + ' s');
    plus('Controls', 'Ability ' + w.skill + '×, moving ' + Math.round(w.bewegt) + '%, mostly ' + F.ort(X) + (l.mess && l.mess.tasten ? ', ' + l.mess.tasten : ''));
    /* Strecke getrennt nach Fläche, Wächter und Boss; ältere Berichte kennen nur den Weg (we), nicht die Zeit über dem Tempo (ra) */
    const weg = {}; letzte.forEach(function (v) { if (v.mess) v.mess.teile.forEach(function (a) { const k = a.art === 'wellen' ? 'Waves' : a.n, q = weg[k] || (weg[k] = { t: 0, we: 0, be: 0, ra: 0, sp: 0 }); q.t += a.t || 0; q.we += a.we || 0; q.be += a.be || 0; if (a.ra) { q.ra += a.ra[0] || 0; q.sp = Math.max(q.sp, a.ra[1] || 0); } }); });
    const tempo = B && B.werte && B.werte.tempo, wege = Object.keys(weg).filter(function (k) { return weg[k].t && weg[k].we; });
    if (wege.length) plus('Distance', wege.map(function (k) { const q = weg[k], v = q.we / (q.be || q.t); return k + ' ' + komma(q.we / 400) + ' field widths (' + komma(q.we / 400 / q.t) + ' per second), moving at ' + Math.round(v) + '/s' + (tempo ? ' = ' + Math.round(100 * v / tempo) + '% of ship speed' : '') + (q.sp ? ', faster than ship speed ' + Math.round(100 * q.ra / q.t) + '% of the time, peak ' + Math.round(q.sp) + '/s' : ''); }).join(' · '));
    if (B) {
      const n = B.werte, P = B.preis;
      plus('Ship', B.name + ': hull ' + n.huelle + ', shield ' + n.schild + ' (+' + komma(n.aufladung) + '/s), speed ' + n.tempo + ', damage/s ' + zahl(n.dps) + ', heat ' + komma(n.hitze) + ' against cooling ' + komma(n.kuehlung) + ' · attributes ' + (B.attr.filter(function (a) { return a[1]; }).map(function (a) { return a[0] + ' ' + a[1]; }).join(', ') || 'none'));
      plus('Weapons', B.waffen.map(function (a) { return a[1] + ' ' + a[3] + (a[11] < a[3] ? ' (set to level ' + a[11] + ')' : '') + (a[5] ? ' F' + a[5] + (a[4] < a[5] ? ' (set to ' + a[4] + ')' : '') : '') + (a[6] ? ' C' + a[6] : '') + (a[7] ? ' cooler ' + a[7] : '') + (a[2] === 'Kanzel' ? ' (cockpit)' : '') + ' ' + zahl(a[10]); }).join(', ') || 'none');
      plus('Gear', (B.geraete.map(function (a) { return a[1] + ' ' + zahl(a[2]); }).join(', ') || 'none') + (B.wing ? ', wingmen ' + B.wing : ''));
      plus('Price new', zahl(P.summe) + ' (ship ' + zahl(P.schiff) + ', weapons ' + zahl(P.waffen) + ', gear ' + zahl(P.geraete) + ', attributes ' + zahl(P.attr) + ')');
    }
    letzte.forEach(function (v) { const q = v.welt; if (q) plus('World' + (v.von > 1 ? ' ' + v.e : ''), q.etappe + ': enemy health ×' + komma(q.hpMul) + ', enemy damage ×' + String(q.dmgMul) + (q.bossDmg ? ' (boss ×' + String(q.bossDmg) + ')' : '') + ', credits ×' + komma(q.creditMul) +
      ', ' + Object.keys(q.gegner).reduce(function (a, k) { return a + q.gegner[k]; }, 0) + ' enemies in waves' + (q.boss ? ', ' + q.boss[0] + ' ' + zahl(q.boss[1]) + ' health' : '') + (q.waechter ? ', ' + q.waechter[0] + ' ' + zahl(q.waechter[1]) + ' health' : '') + (q.hilfe ? ', reinforcement +' + Math.round(100 * q.hilfe) + '%' : '')); });
    if (D.sz && D.sz.ziel) { const Z = D.sz.ziel, von = function (a) { return komma(a[0]) + '–' + komma(a[1]); }; plus('Targets', von(Z.versuche) + ' attempts, ' + von(Z.treffer) + ' hits per minute, lowest point ' + (100 - Z.verlust[1]) + '–' + (100 - Z.verlust[0]) + '%, boss ' + von(Z.boss) + ' s'); }
    if (K.geraet) { const g = K.geraet, f = l.mess && l.mess.bild; plus('Device', g.art + ', screen ' + g.bild.join(' × ') + ' (density ' + String(g.dichte) + ')' + (l.mess && l.mess.grafik ? ', graphics ' + l.mess.grafik : '') + (f ? ', ' + f[0] + ' fps, slowest 5% ' + f[1] + ', stutters ' + f[2] : '')); }
    return z;
  };
  const urteil = function (D) {
    const E = D.einzel || {}, t = []; if (D.urteil) t.push('overall ' + F.URTEILE.boss[D.urteil]);
    Object.keys(F.EINZEL).forEach(function (k) { if (E[k]) t.push(F.EINZEL[k] + ' ' + F.URTEILE[k][E[k]]); });
    return t.join(' · ');
  };
  const titel = function (D) {
    const l = D.fluege[D.fluege.length - 1], K = D.kopf || {}, m = (l.sonder ? 'Trial ' : 'Mission ' + l.m + ' ') + ((l.welt || {}).mission || SP.missionVon(l.m - 1).name);
    return (D.sz ? 'Scenario ' + D.sz.id + ' “' + D.sz.name + '” (' + m + ', ' + (D.sz.teil === 'boss' ? 'boss only' : 'whole mission') + ')' : m + (l.pruefstand ? ' (Test Bench)' : ' (Campaign)')) + '\nVersion ' + (K.stand || 'checksum only') + ', game values ' + (K.daten || '–') + (K.alles ? '-' + K.alles : '') + (D.sz ? ', scenario ' + D.sz.summe : '') + ', flown ' + (K.zeit || '–');
  };
  /* Nur, was zählt: ausführlich der letzte Flug je Etappe, frühere Versuche in Kurzform. Ausrüstung steht im Kopf. */
  function schlank(D, knapp) {
    const letzte = F.zuletzt(D), o = { v: F.V }; if (D.sz) o.sz = D.sz; ['urteil', 'einzel', 'notiz', 'mehr', 'kopf'].forEach(function (k) { if (D[k] && k !== 'notiz') o[k] = D[k]; });
    o.fluege = D.fluege.map(function (v) {
      if (letzte.indexOf(v) < 0) return { e: v.e, aus: v.aus, t: v.t, rest: v.rest, kills: v.kills, treffer: v.treffer, boss: v.boss, durch: v.durch, kurz: 1 };
      const f = Object.assign({}, v); ['kopf', 'sz', 'spiel', 'schiff', 'waffen', 'kuehler', 'stufen', 'geraete', 'strom', 'wer', 'heiss', 'energie', 'tun', 'bild', 'pruefstand', 'huelle', 'schild', 'treffer', 'skill', 'kauf'].forEach(function (k) { if (k !== 'pruefstand' || D.sz) delete f[k]; });
      if (f.mess && knapp && f.mess.verlauf) { f.mess = Object.assign({}, f.mess); delete f.mess.verlauf; }
      return f;
    });
    return o;
  }
  /* knapp: für „Alle": ohne Verlauf, nur die ersten Zeilen der Übersicht */
  F.text = function (D, knapp) {
    const u = urteil(D), Z = F.zeilen(D), nur = ['Result', 'Boss', 'Enemies', 'Giants', 'Credits', 'Taken', 'Lowest point', 'Ship'];
    return 'BLASTAGEDDON FLIGHT REPORT\n' + titel(D) + '\nVerdict: ' + (u || 'none') + (D.notiz ? '\nNote: ' + D.notiz.replace(/\s+/g, ' ') : '') + '\n' + Z.filter(function (z) { return !knapp || nur.indexOf(z[0]) >= 0; }).map(function (z) { return z[0] + ': ' + z[1]; }).join('\n') + '\nDATEN ' + JSON.stringify(schlank(D, knapp));
  };
  F.alle = function (l) { return l.map(function (D) { return F.text(D, true); }).join('\n\n'); };
  /* Liest kopierte Berichte zurück: alle Datenzeilen eines Textes */
  F.lesen = function (t) {
    const l = []; String(t).split(/\r?\n/).forEach(function (z) { const m = z.match(/^\s*DATEN (\{.*\})\s*$/); if (m) try { const D = JSON.parse(m[1]); if (D && Array.isArray(D.fluege)) l.push(D); } catch (e) { /* beschädigte Zeile */ } });
    return l;
  };
  /* Durchgang aus dem letzten Eintrag der Kampagne (js/model/bericht.js), null ohne Kopf */
  F.ausFlug = function (v) { return v && v.kopf && v.mess ? { v: F.V, kopf: v.kopf, fluege: [v] } : null; };
})();
