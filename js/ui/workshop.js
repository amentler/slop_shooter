/* Werkstatt als Dock: Aufteilung (schmal, mittel, breit), Kennzahlen, Reiter Lager / Händler, Detailblatt,
   Auswahl und die Aktionen dazu. Kacheln und Bilder stehen in lager.js, Ziehen und Ablegen in drag.js. Die Schiffsbucht mit den Fassungen zeichnet dock.js; der Händler (Kaufen,
   Werkbank, Rezepte, Verkauf) steht in bench.js (SP.ui.bench) und wird hier nur eingebunden. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, D = UI.dock;
  const btn = H.btn, num = H.num, pct = H.pct, toast = UI.toast, bought = H.bought, esc = H.esc, A = UI.actions;
  let sel = null;       // Auswahl: "w|<Waffe>", "u|<Upgrade>", "x|stats" (Kennzahlen) oder ein Gerät ("g|…", "f|…", "k|…", siehe gear.js)
  let selSlot = -1;     // gewählte Fassung (Eintrag der Liste save.slots, CO_SLOT = Kanzel). Mit Waffe: die Knöpfe im Detailblatt meinen dieses Exemplar; ohne sel: die leere Fassung ist gewählt
  let tab = 'lager';    // offener Reiter
  let layer = 'waffen'; // was die Bucht und das Lager zeigen: 'waffen' oder 'geraete' (Fassungen für Schild, Antrieb, …)
  let shownMode = '';   // Aufteilung, mit der zuletzt gezeichnet wurde
  let comb = null;      // Kombinieren läuft: { k = erste Zutat, slot = ihre Fassung oder −1, b = zweite Zutat anderer Stufe: dann wartet die Wahl der Stufe } – der nächste Tipp auf eine Waffe ist die zweite
  let shipsOpen = false;   // Leiste der besessenen Schiffe in der Bucht ist aufgeklappt
  const TABS = { lager: 'Weapons', geraete: 'Gear', haendler: 'Trader' };
  const FORMS = { bullet: 'Projectile', orb: 'Energy orb', flame: 'Flames', beam: 'Beam', front: 'Pressure front', aura: 'Only at your own ship' };
  /* Credits und Preise: große Zahlen über SP.util.fmt, sobald es das gibt. */
  function fmt(n) { return SP.util && SP.util.fmt ? SP.util.fmt(n) : n; }
  function cr(n) { return '<span class="cr">◈ ' + fmt(n) + '</span>'; }
  /* Aufteilung nach Fenstergröße: narrow = Handy hoch, mid = Tablet und Querformat, wide = PC. */
  function mode() {
    const w = window.innerWidth, h = window.innerHeight;
    return w >= 1100 && h >= 560 ? 'wide' : w >= 700 || h < 560 ? 'mid' : 'narrow';
  }
  function wname(k) { const p = SP.parseKey(k); return SP.MODULES[p.id].name + SP.stufenName(p); }
  function slotKey(i) { return i === SP.CO_SLOT ? SP.coSlot() : SP.activeSlots()[i] || null; }
  /* Name auf einer Kachel; lange Namen (ein Wort, das nicht umbricht) etwas kleiner. */
  /* lange zusammengesetzte Namen bekommen eine weiche Trennstelle, sonst bricht die Kachel mitten im Wort um */
  const SHY = /([a-z]{4,})(thrower|breath|scope|ation)\b/g;
  function shy(n) { return n.split(/([ -])/).map(function (w) { return w.length > 11 && w.indexOf('\u00ad') < 0 ? w.replace(SHY, '$1\u00ad$2') : w; }).join(''); }
  function tname(n) { return tname0(shy(n)); }
  function tname0(n) { return '<span class="t-name">' + n + '</span>'; }

  /* Kennzahlen einer Waffe ("id:stufe") als Textzeile. co = sie steckt im Co-Pilot-Platz: Schaden, Brand und DPS
     enthalten dann den Bonus des Co-Pilot-Sitzes (wie in SP.loadout). mf = Schadensfaktor ihres Waffenplatzes (Heck). */
  function weaponLine(k, st, co, mf) {
    st = st || SP.shipStats(SP.save.ship);
    const w = SP.buildWeapon(k, st), cm = (co ? SP.coFaktor(st, k) : 1) * (mf || 1);
    w.dmg *= cm; w.burn *= cm; w.dps *= cm;
    const fx = wirkung(w);
    return (w.rail ? 'Single shot across the whole lane' : FORMS[w.form]) + ' · Damage ' + num(w.dmg, 1) + ' · ' + num(w.rate, 1) + '/s' + (w.count > 1 ? ' · ' + w.count + (w.form === 'front' ? ' waves' : ' projectiles') : '') +
      ' · DPS ' + num(w.dps) + ' · Heat ' + num(w.heat, 1) + '/s' + (fx.length ? ' · ' + fx.join(' · ') : '') + (w.art ? '<br><b>' + SP.ART[w.art].text + '</b>' : '');
  }
  /* Besonderheiten der fertigen Waffe w als Liste kurzer Wortgruppen (Waffenzeile, Blatt eines Rezepts) */
  function wirkung(w) {
    const fx = [];
    if (w.pierce > 0) fx.push(w.pierce > 50 ? 'pierces everything' : 'Pierce ' + w.pierce);
    if (w.burn > 0) fx.push('Burn ' + num(w.burn) + '/s');
    if (w.prall) fx.push(w.form === 'front' ? (w.prall > 1 ? 'turns back ' + w.prall + ' times' : 'turns back once') : (w.form === 'beam' ? 'bends ' : 'bounces ') + (w.prall > 1 ? 'up to ' + w.prall + ' times' : 'once'));
    if (w.chain) fx.push('jumps to ' + (w.chain > 1 ? w.chain + ' more enemies' : 'one more enemy'));
    if (w.hold) fx.push('holds the target for ' + num(w.hold, 1) + ' s');
    if (w.frost) fx.push(w.form === 'aura' ? 'slows' : 'slows and freezes');
    if (w.explode > 0 && w.form !== 'flame') fx.push('Explosion ' + w.explode);
    if (w.form === 'flame') fx.push('Range ' + num(SP.flameReach(w)));
    if (w.stoss) fx.push('Knockback ' + num(w.stoss));
    if (w.form === 'front') fx.push(w.fern ? 'erupts at the nearest enemy, radius ' + num(w.reach) : 'Range ' + num(w.reach) + ', hits everything ahead once');
    if (w.ring) fx.push('Shockwave on hit, radius ' + num(w.ring));
    if (w.blend) fx.push('blinds ' + num(w.blend, 1) + ' s');
    if (w.wave) fx.push(w.form === 'beam' || w.form === 'front' ? 'sways' : 'weaving path');
    if (w.homing || (w.aim && !/^Co: /.test(w.name))) fx.push('homing');
    if (w.aimR) fx.push('aims itself within radius ' + w.aimR + ' (cone ±' + SP.MOUNT.cone + '° around the mount\'s direction)');
    if (w.charge) fx.push('charges for ' + num(1 / w.rate, 1) + ' s, triggered by hand' + (w.salvo > 1 ? ' · salvo of ' + w.salvo : '') + (w.burst ? ' · beam ' + num(w.burst, 1) + ' s' : '') + (w.after ? ' · ' + w.after + ' follow-up blasts' : ''));
    return fx;
  }
  H.wirkung = function (k) { return wirkung(SP.buildWeapon(k, SP.shipStats(SP.save.ship))); };
  function heatText(ws, st) {
    const h = SP.heatInfo(ws, st);
    return 'Heat ' + num(h.gen, 1) + '/s with cooling ' + num(h.cool, 1) + '/s – ' +
      (h.secs === Infinity ? '<span class="ok">Sustained fire possible</span>' : '<span class="warn">overheats after ' + num(h.secs) + ' s</span>');
  }
  function energyText(st, ws) {   // Bedarf, wenn alle Komponenten zugleich voll laufen
    const e = SP.energieBilanz(st, ws);
    return 'Energy ' + num(e.ertrag, 1) + '/s generated, peak demand ' + num(e.hoechst, 1) + '/s (storage ' + num(e.speicher) + ') – ' +
      (e.leerNach === Infinity ? '<span class="ok">Supply is enough</span>' : '<span class="warn">empty after ' + num(e.leerNach) + ' s of full load</span>');
  }

  /* Art einer Basiswaffe als kleines Schild auf der Kachel */
  function artTag(id) { const a = SP.MODULES[id].art; return a ? '<span class="t-art ' + a + '">' + SP.ART[a].name + '</span>' : ''; }
  /* Warnung, wenn im Schiff nur Rohstoffe stecken */
  function rawWarn() {
    const ks = SP.activeSlots().concat(SP.coSlot()).filter(Boolean);
    return ks.length && ks.every(function (k) { return SP.MODULES[SP.parseKey(k).id].art === 'roh'; }) ? '<p class="warn small rawwarn">Only elements equipped: they don\'t shoot. Install a core, such as the Energy Orb.</p>' : '';
  }
  H.artTag = artTag; H.rawWarn = rawWarn;
  /* Dieselbe Art unter den Balken jedes Waffenblatts, beim Rohstoff mit dem Hinweis, was ihm fehlt */
  H.artRow = function (k) { const a = SP.MODULES[SP.parseKey(k).id].art; return a ? '<span class="e-art ' + a + '">' + (a === 'roh' ? SP.ART[a].text : SP.ART[a].name) + '</span>' : ''; };
  H.weaponLine = weaponLine; H.tname = tname; H.shy = shy; H.heatText = heatText; H.energyText = energyText;

  /* ---------- Ansicht ---------- */
  /* Auswahl bereinigen: Waffe nicht mehr vorhanden, Fassung gibt es auf diesem Schiff nicht, oder sie hält etwas anderes */
  function tidySel() {
    const s = SP.save;
    if (comb && (SP.invCount(comb.k) < 1 || layer !== 'waffen')) comb = null;
    if (comb && comb.b && SP.invCount(comb.b) < 1) comb.b = null;
    if (comb && comb.slot >= 0 && s.slots[comb.slot] !== comb.k) comb.slot = -1;
    if (sel && sel.charAt(0) === 'w' && !s.inv[sel.slice(2)]) sel = null;
    if (sel && sel.charAt(0) === 'g' && !SP.gearCount(sel.slice(2))) sel = null;
    if (sel && sel.charAt(0) === 'n' && (layer !== 'waffen' || !SP.shopOpen())) sel = null;
    if (sel && sel.charAt(0) === 'f' && (layer !== 'geraete' || !SP.fitThere(s.ship, sel.split('|')[1], +sel.split('|')[2]))) sel = null;
    if (sel && sel.charAt(0) === 'w' && selSlot < 0 && SP.freeCount(sel.slice(2)) < 1) selSlot = s.slots.indexOf(sel.slice(2));   // liegt nicht im Lager: gemeint ist die am Schiff
    if (selSlot < 0) return;
    const there = selSlot === SP.CO_SLOT ? SP.hasCopilot() : selSlot < SP.SHIPS[s.ship].slots, k = there ? slotKey(selSlot) : null;
    if (!there || (sel && sel.charAt(0) !== 'w')) selSlot = -1;
    else if (sel) { if (k !== sel.slice(2)) selSlot = -1; }
    else if (k) sel = 'w|' + k;   // die gewählte leere Fassung wurde belegt
  }
  /* Bieten sich die leeren Fassungen an? Ja, wenn im Lager eine Waffe mit freiem Exemplar gewählt ist (Tipp-Tipp). */
  function armed() { return !!sel && sel.charAt(0) === 'w' && selSlot < 0 && SP.freeCount(sel.slice(2)) > 0; }
  /* Detailblatt zur Auswahl: ein Element mit der Kennung ws-detail, damit es sich einzeln erneuern lässt (reselect).
     Schmal ist es ein Blatt über dem Reiterinhalt (ohne Auswahl verborgen), sonst ein fester Bereich.
     Sichtbar ist nur, was die Waffe tut, und alles zum Aufrüsten samt Kühler; Beschreibungen (d-only) und Seltenes (m-only) klappen auf (blatt.js). */
  function detailHtml() {
    if (comb) return combHtml();
    const none = '<p class="dim detail none" id="ws-detail">Tap a weapon.</p>';
    if (UI.fit.state()) return none;   // das Ergebnisblatt liegt darüber
    const s = SP.save, ship = SP.SHIPS[s.ship], st = SP.shipStats(s.ship), Q = UI.sheet;
    Q.at(selId());
    const open = function (tint, cls) { return '<div class="card detail' + Q.cls() + (cls || '') + '" id="ws-detail" style="--tint:' + esc(tint) + '"><button class="x" data-act="selNone" aria-label="Close">✕</button>'; };
    const mount = selSlot >= 0 && selSlot !== SP.CO_SLOT ? SP.mountAt(s.ship, selSlot) : null;
    const place = selSlot < 0 ? '' : selSlot === SP.CO_SLOT ? 'Cockpit (co-pilot) · aims all around' : 'Mount ' + D.label(selSlot) + ' · ' + D.mountText(mount).join(' · ');
    if (sel && 'gfk'.indexOf(sel.charAt(0)) >= 0) return UI.gear.detail(sel, open);
    if (sel && sel.charAt(0) === 'n') return UI.lager.detail(sel.slice(2), open);
    if (sel === 'x|stats') {
      const ws = SP.shipLoadout(st), l = lage(st, ws), e = SP.energieBilanz(st, ws);
      return open(ship.color, ' werte') + '<h3>' + ship.name + '</h3>' + warnZeile(l) + gauges(st, ws) + (UI.hitze.knopf() || '<p class="ok">All weapons can fire nonstop.</p>') + verbrauch(e) +
        '<p class="' + (l.energy < Infinity ? 'warn">Firing and dodging nonstop empties the storage in ' + sek(l.energy) + ' of a boss fight. Then the whole ship shuts down for ' + num(SP.AUSFALL.dauer) + ' s. Switch a weapon off in time or lower its level or fire rate.' : l.knapp ? 'warn">Power is just enough for a boss fight, with nothing to spare. More drive or shield levels could empty the storage.' : e.leerNach === Infinity ? 'ok">There is enough power, even with everything running at full load.' : 'ok">There is enough power for a boss fight. Only with everything at full load would storage run empty in ' + sek(e.leerNach) + '. Rare in normal flight.') + '</p>' +
        '<div class="d-only"><p class="dim">' + heatText(ws, st) + '</p><p class="dim">' + energyText(st, ws) + '</p></div>' + Q.foot(false) + '</div>';
    }
    if (sel && sel.charAt(0) === 'u') {
      const u = sel.slice(2), d = SP.WUP[u];
      return open(d.color) + '<h3>' + d.name + ' <span class="cnt">×' + s.ups[u] + '</span></h3><p>' + (s.ups[u] ? 'Tap a weapon and install it there.' : 'Found in flight – or buy it right at the weapon.') + '</p>' +
        '<p class="dim d-only">' + d.desc + ' At most ' + SP.WUP_MAX + ' per weapon; installed ones can be removed again.</p>' +
        '<div class="btns m-only">' + btn('sellW', u, 'Sell ' + cr(SP.UP_SELL), '', !s.ups[u]) + '</div>' + Q.foot() + '</div>';
    }
    if (sel) {
      const k = sel.slice(2), p = SP.parseKey(k), d = SP.MODULES[p.id], n = s.inv[k], free = SP.freeCount(k), r = SP.zerlegbar(p.id) ? SP.fusionRoutes(p.id)[0] : null;
      /* sitz = Fassung, auf die sich Balken und Kühler beziehen: die gewählte, sonst bei ganz ausgerüsteten Waffen die erste */
      const inCo = selSlot === SP.CO_SLOT, sitz = selSlot >= 0 || free > 0 ? selSlot : s.slots.indexOf(k), ist = H.fuell(k, sitz), qr = SP.quote({ raise: k, slot: selSlot });
      let acts = '';
      if (free > 0 && SP.hasCopilot()) acts += btn('equipCo', k, 'To cockpit');
      if (p.lvl > 1) acts += btn('split', k, 'Split → 2× level ' + (p.lvl - 1));
      if (r) acts += btn('unfuse', k, 'Dismantle'); else if (d.from) acts += btn('unfuse', k, 'Dismantle: parts would be worth more', '', true);
      ['rate', 'crit'].forEach(function (u) { acts += btn('upDel', u + '|' + k, 'Remove ' + SP.WUP[u].short, p[u] ? '' : 'weg', p[u] < 1); });
      acts += btn('sellW', k, 'Sell ' + cr(SP.sellValue(k)));
      const upNode = function (u) {
        const x = SP.WUP[u], q = SP.quote({ up: u, key: k, slot: selSlot }), vor = q.key && p[u] < SP.WUP_MAX ? H.fuell(q.key, sitz) : null;
        const dann = { slot: vor ? sitz : -1, k: q.key };
        return H.node({ ecke: H.folgeEcke(dann), act: 'upAdd', arg: u + '|' + k, tint: x.color, icon: '<canvas class="uicon" data-u="' + u + '" width="96" height="96"></canvas>', name: x.short, fill: p[u] / SP.WUP_MAX, q: q, ist: ist, vor: vor, zeigt: 'wucht', say: x.name + ', ' + p[u] + ' of ' + SP.WUP_MAX + ' installed' + H.folgeSatz(dann) });
      };
      /* Am Schiff: alles auf einen Blick, ohne „Details" und „Mehr"; Teilen, Zerlegen und Verkaufen gibt es nach dem Ausbauen im Lager */
      const amSchiff = selSlot >= 0, raus = amSchiff ? '<button class="raus" data-act="' + (inCo ? 'clearCo' : 'clearSlot') + '" data-arg="' + selSlot + '" aria-label="Remove: put weapon into storage" title="Remove"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11M7 9.5l5 5 5-5M4 15v5h16v-5"/></svg><small>Store</small></button>' : '';
      return open(d.color, ' waffe') + raus + '<div class="w-top">' + H.peek(k) + '<div class="grow"><h3' + (d.name.length + (p.v ? String(p.v).length + 2 : 0) > 16 ? ' class="lang"' : '') + '>' + shy(d.name) + (p.lvl > 1 || p.v ? ' <span class="lv"><i>Level </i>' + H.stufe(p) + '</span>' : '') + (n > 1 ? ' <span class="cnt">×' + n + '</span>' : '') + '</h3>' + H.bars(k, sitz, true) + '</div></div>' +
        UI.fit.undoRow(selSlot) +
        '<div class="nodes waffe">' + stufeNode(k, p, sitz, qr) + upNode('crit') + UI.gear.wcoolNode(sitz, k) + rateNode(k, p, sitz) +
        '<div class="btns top">' + (selSlot < 0 && free > 0 ? btn('equipW', k, 'Install', 'pri') : '') + btn('combine', k, 'Combine', selSlot < 0 && free > 0 ? '' : 'pri') + '</div>' + (SP.endlosAktiv() ? vKnoten(k, st, sitz) + '</div>' : '</div>' + vKnoten(k, st, sitz)) + H.gewinn(k) + H.wild(k) +
        (selSlot < 0 && free > 0 ? H.folgeZeile({ slot: SP.fitDefault(k), k: k }) : '') +
        (selSlot < 0 && SP.spareCount(k) < free ? '<p class="dim small">Also installed in ' + esc(SP.otherShips(k).join(', ')) + '.</p>' : '') +
        H.traitAll(k) + (amSchiff ? '</div>' : '<div class="d-only">' + H.traitList(k) + H.stoffListe(k) + H.wildListe(k) + '<p>' + d.desc + '</p>' + (place || r || UI.bench.dealerText(qr.why) ? '<p class="dim">' + [place ? '<b class="where">' + place + '</b>' : '', UI.bench.dealerText(qr.why), r ? 'Dismantling yields: ' + SP.MODULES[r[0]].name + ' + ' + SP.MODULES[r[1]].name : ''].filter(Boolean).join('<br>') + '</p>' : '') + '</div>' +
        '<div class="m-only"><div class="btns">' + acts + '</div></div>' + Q.foot() + '</div>');
    }
    if (selSlot >= 0) {
      const kuehler = SP.fitAt(s.ship, 'wcool', selSlot);
      return open(ship.color) + '<h3>Empty mount</h3><p>' + (kuehler ? 'The cooler is still in there.</p><div class="btns">' + btn('gearOut', 'wcool|' + selSlot, 'Remove cooler') + '</div>' : 'Now tap a weapon.</p>') + '<p class="dim d-only">' + place + '. In flight, each weapon fires from its mount in that mount\'s direction.' +
        (selSlot === 0 ? ' The first weapon found in flight also ends up here.' : mount && mount.leicht ? ' Light mounts can\'t hold charging weapons.' : '') + '</p><div class="nodes">' + UI.gear.wcoolNode(selSlot) + '</div>' + Q.foot(false) + '</div>';
    }
    return UI.hitze.blatt() || none;
  }
  /* Veredeln: der wirkliche Zuwachs an Schaden dort, wo die Waffe sitzt (in der Kanzel zählt der Sitz mit) */
  function vKnoten(k, st, sitz) {
    const q = SP.vAngebot('w', k), nk = q.key, knall = SP.ENDLOS.sturm.knall.ab, st0 = SP.vKnall(q.v), dps = function (x) { return SP.buildWeapon(x, st).dps * (sitz === SP.CO_SLOT ? SP.coFaktor(st, x) : 1); };
    return H.vKnoten('w', k, selSlot >= 0 ? selSlot : undefined, '+' + pct(dps(nk) / dps(k) - 1) + '% damage' + (st0 < knall.length ? '<span class="v-k"> · ' + (st0 ? 'bigger ' : '') + 'chain blasts at +' + knall[st0] + '</span>' : ''), H.fuell(nk, sitz));
  }
  /* Geteilter Knopf für Waffenstufe und Feuerrate: oben Plus, unten Minus, dazwischen je eingebauter Stufe ein Feld (gesenkte nur
     umrandet). Minus stellt herunter, Plus nimmt das zuerst zurück (beides kostenlos: „auf 5"), erst danach baut es die nächste Stufe
     ein (Preis oder „aus Lager"). Nach jedem kostenlosen Tipp ruht das Kaufen kurz, damit ein Doppeltipp nicht hineinrutscht.
     o = { cls, name, sagt, tint, ein: Feld der eingebauten, ist: Feld der gestellten Stufe, min, max, setz: Aktion zum Stellen, kauf: [Aktion, Argument], q: Angebot } */
  let stellZeit = 0;
  const STELL_RUHE = 700;   // ms; dieselbe Dauer wie die Einblendung .rn-h.ruht (css/werkstatt.css)
  function ruht() { const d = Date.now() - stellZeit; return d >= 0 && d < STELL_RUHE; }
  function stellNode(k, p, sitz, o) {
    const ein = p[o.ein], ist = p[o.ist], zu = ist < ein, tief = ist > o.min, q = o.q, stell = function (n) { const x = Object.assign({}, p); x[o.ist] = n; return SP.keyOf(x); };
    const halb = function (cls, zeichen, act, arg, an, nk, text, say) {
      const dann = { slot: nk ? sitz : -1, k: nk }, vor = nk ? H.fuell(nk, sitz) : null;
      return '<button class="rn-h ' + cls + '" data-act="' + act + '" data-arg="' + esc(arg) + '"' + (an ? '' : ' disabled') + (vor ? ' data-vor="' + ['wucht', 'tempo', 'hitze'].map(function (x) { return vor[x].toFixed(4); }) + '"' : '') +
        ' aria-label="' + esc(say + H.folgeSatz(dann)) + '">' + H.folgeEcke(dann) + '<span><b>' + zeichen + '</b>' + text + '</span>';
    };
    const plus = zu ? halb('frei', '+', o.setz, (ist + 1) + '|' + k, true, stell(ist + 1), 'to ' + (ist + 1), 'Raise ' + o.sagt + ' back to ' + (ist + 1) + ', free') + '</button>'
      : halb('kauf' + (ruht() ? ' ruht' : ''), '+', o.kauf[0], o.kauf[1], q.ok, q.key && ein < o.max ? q.key : null, q.ok || q.why === 'credits' ? q.price ? cr(q.price) : '<i class="ok">stored</i>' : '',
        'Install next ' + o.sagt + (o.ein === 'lvl' ? '' : ' level') + (q.ok ? q.price ? ' for ' + q.price + ' credits' : ' from storage' : '')) + (q.ok ? '' : '<small>' + H.warum(q) + '</small>') + '</button>';
    let felder = ''; for (let i = 0; i < o.max; i++) felder += '<i' + (i < ist ? ' class="an"' : i < ein ? ' class="zu"' : '') + '></i>';
    return '<div class="node rn ' + o.cls + '" style="--tint:' + esc(o.tint) + '" role="group" aria-label="' + o.sagt + '">' + plus +
      '<span class="rn-m" role="status" aria-label="' + ist + ' of ' + ein + ' installed levels in use, at most ' + o.max + '"><b>' + o.name + '</b><span class="rn-b">' + felder + '</span></span>' +
      halb('frei', '−', o.setz, (ist - 1) + '|' + k, tief, tief ? stell(ist - 1) : null, tief ? 'to ' + (ist - 1) : '', (o.ein === 'lvl' ? 'Lower ' : 'Throttle ') + o.sagt + (tief ? ' to ' + (ist - 1) + ', free' : '')) + '</button></div>';
  }
  function rateNode(k, p, sitz) {
    return stellNode(k, p, sitz, { cls: 'rate', name: 'Fire Rate', sagt: 'fire rate', tint: SP.WUP.rate.color, ein: 'rate', ist: 'soll', min: 0, max: SP.WUP_MAX, setz: 'rateSet', kauf: ['upAdd', 'rate|' + k], q: SP.quote({ up: 'rate', key: k, slot: selSlot }) });
  }
  function stufeNode(k, p, sitz, q) {
    return stellNode(k, p, sitz, { cls: 'stufe', name: 'Level ' + (p.stell < p.lvl ? p.stell + ' / ' : '') + p.lvl, sagt: 'weapon level', tint: 'var(--c-ok)', ein: 'lvl', ist: 'stell', min: 1, max: SP.WEAPON_MAX_LVL, setz: 'levelSet', kauf: ['raiseW', k], q: q });
  }
  function stellen(akt, arg) {
    const i = arg.indexOf('|'), k = arg.slice(i + 1), hit = selSlot >= 0 && SP.save.slots[selSlot] === k, r = SP.act[akt](k, +arg.slice(0, i), selSlot);
    if (r.ok) { stellZeit = Date.now(); sel = 'w|' + r.key; selSlot = hit ? selSlot : -1; }
  }
  /* Warnmarke in der Kopfzeile: Symbol, Ausrufezeichen (gelb eines, rot zwei), Text – die Farbe ist nur Zugabe. id = Vorrat
     (UI.zeichen: heat, energy), stufe 0…2; Stufe 0 zeigt nichts. Mehrere Marken stehen nebeneinander. */
  function marke(id, stufe, text, cls) { return stufe ? '<span class="hz ' + id + (stufe > 1 ? ' rot' : '') + (cls || '') + '">' + UI.zeichen.svg(id) + '<i>' + (stufe > 1 ? '!!' : '!') + '</i>' + text + '</span>' : ''; }
  function sek(s) { return Math.max(1, Math.round(s)) + ' s'; }
  H.warnMarke = function (id, secs) { return marke(id, SP.heatStufe(secs), sek(secs)); };   // einzelne Marke, z. B. für den Prüfstand
  /* Sekunden Dauerfeuer, bis das Schiff überhitzt (heat) bzw. der Strom ausfällt (energy: SP.kampfStrom, Bedarf im Bosskampf); Infinity = nie.
     Beide Marken teilen sich die Stufen von SP.heatStufe: gelb über 20 s, rot bis 20 s. */
  function lage(st, ws) { const k = SP.kampfStrom(st, ws), h = SP.heatInfo(ws, st).secs; return { heat: h, energy: k.leerNach, knapp: k.knapp, stufe: { heat: SP.heatStufe(h), energy: SP.stromStufe(k) } }; }
  function warnZeile(l) {
    const h = l.stufe.heat, e = l.stufe.energy, zwei = h && e;   // am Handy passen beide nur kurz nebeneinander
    return '<span class="hzn">' + marke('heat', h, (zwei ? 'Hot ' : 'Overheats in ') + sek(l.heat)) + marke('energy', e, l.knapp ? (zwei ? 'Tight' : 'Energy tight') : (zwei ? 'Empty ' : 'Energy empty in ') + sek(l.energy)) + '</span>';
  }
  /* Was sich an den Warnungen verschlechtert (nächste Stufe, bei der Energie auch dieselbe Stufe, sobald der Speicher merklich früher leer ist), wenn etwas anderes in einer Fassung steckte: o = { slot, k } für eine Waffe,
     { kind, slot, k } für ein Gerät. Gerechnet wird am Spielstand, der danach wieder ist wie zuvor. Liefert [{ id, secs, stufe, vor, nach }], vor und nach = Lage davor und danach. */
  function folge(o) {
    if (!(o.slot >= 0)) return [];
    const s = SP.save, l = o.kind ? s.ships[s.ship].fit[o.kind] : s.slots, was = l[o.slot], jetzt = function () { const st = SP.shipStats(s.ship); return lage(st, SP.shipLoadout(st)); }, a = jetzt();
    let b; l[o.slot] = o.k; try { b = jetzt(); } finally { l[o.slot] = was; }
    return ['heat', 'energy'].filter(function (id) { return b.stufe[id] > a.stufe[id] || (id === 'energy' && SP.stromFrueher(a[id], b[id])); }).map(function (id) { return { id: id, secs: b[id], stufe: b.stufe[id], vor: a, nach: b }; });
  }
  /* Energie vorher und nachher, etwa Power: empty in 23 s → 15 s oder Power: enough → tight; kurz an der Ecke 23→15 s */
  const wort = function (l) { return l.energy < Infinity ? 'empty in ' + sek(l.energy) : l.knapp ? 'tight' : 'enough'; };
  const stromFolge = function (x, pfeil) { const v = x.vor, n = x.nach; return 'Power: ' + wort(v) + pfeil + (v.energy < Infinity && n.energy < Infinity ? sek(n.energy) : wort(n)); };
  const kurz = function (x) { return x.id === 'heat' ? sek(x.secs) : !(x.secs < Infinity) ? 'Tight' : (x.vor.energy < Infinity ? Math.round(x.vor.energy) + '→' : '') + sek(x.secs); };
  /* als Marken an der Ecke eines Ausbauknopfs, als Zeile unter einer Vorschau und als Satz zum Vorlesen */
  H.folgeEcke = function (o) { const l = folge(o); return l.length ? '<span class="ecken">' + l.map(function (x) { return marke(x.id, x.stufe, kurz(x)); }).join('') + '</span>' : ''; };
  H.folgeZeile = function (o) { const l = folge(o); return l.length ? '<span class="hzn folge">' + l.map(function (x) { return marke(x.id, x.stufe, x.id === 'heat' ? 'Then hot in ' + sek(x.secs) : stromFolge(x, ' → ')); }).join('') + '</span>' : ''; };
  H.folgeSatz = function (o) { return folge(o).map(function (x) { return '. Caution: ' + (x.id === 'heat' ? 'Then overheats in ' + sek(x.secs) : stromFolge(x, ', then ')); }).join(''); };
  /* Strom je Komponente im Maximalbetrieb als kurze Balken, der größte Verbraucher zuerst; alle Balken im selben Maßstab wie die Erzeugung */
  const TEILE = { antrieb: 'Drive', schild: 'Shield', kuehlung: 'Cooling', magnet: 'Magnet', reparatur: 'Repair', copilot: 'Co-Pilot', waffen: 'Weapons' };
  function verbrauch(e) {
    const top = Math.max(e.ertrag, e.hoechst), zeile = function (name, v, cls) { return H.bar(name, v / top, cls); };
    return '<div class="strom">' + zeile('Generator', e.ertrag, 'gen') + zeile('Demand', e.hoechst, 'summe' + (e.leerNach === Infinity ? '' : ' zuviel')) + '</div><div class="strom teile">' +
      Object.keys(TEILE).filter(function (k) { return e.teile[k] > 0; }).sort(function (a, b) { return e.teile[b] - e.teile[a]; }).map(function (k) { return zeile(TEILE[k], e.teile[k], 'teil'); }).join('') + '</div>';
  }
  /* Schmales Blatt, solange die zweite Zutat gewählt wird: Lager und Schiff bleiben frei. */
  function combHtml() {
    const d = SP.MODULES[SP.parseKey(comb.k).id];
    if (comb.b) {
      const c = SP.combine(comb.k, comb.b), e = SP.MODULES[c.id];
      return '<div class="card detail kombi wahl" id="ws-detail" style="--tint:' + esc(e.color) + '"><button class="x" data-act="combineOff" aria-label="Cancel">✕</button><canvas class="wicon" data-k="' + esc(c.key) + '" width="96" height="96"></canvas><p role="status"><b>' + e.name + '</b><br>' + wname(comb.k) + ' + ' + wname(comb.b) + '</p>' + UI.bench.mixHtml(comb.k, comb.b, 'lager') + '</div>';
    }
    return '<div class="card detail kombi" id="ws-detail" style="--tint:' + esc(d.color) + '"><canvas class="wicon" data-k="' + esc(comb.k) + '" width="96" height="96"></canvas><p role="status"><b>' + d.name + ' + ?</b><br>' + (SP.voll(SP.parseKey(comb.k).id) ? UI.bench.vollText(SP.parseKey(comb.k).id) : 'Tap a second weapon') + '</p>' + btn('combineOff', '', 'Cancel') + '</div>';
  }
  /* Drei Anzeigen des Schiffs ohne Zahlen: Wucht aller Waffen, Hitze gegen Kühlung, Energie gegen Bedarf. names = mit Beschriftung */
  function gauges(st, ws, names) {
    const h = SP.heatInfo(ws, st), e = SP.energieBilanz(st, ws), c = SP.util.clamp;
    let dps = 0;
    ws.forEach(function (w) { dps += w.dps; });
    const list = [['Power', c(Math.log(dps / 20) / Math.log(6000 / 20), 0.05, 1), 'wucht'], ['Heat', c(h.gen / h.cool / 2, 0.03, 1), 'hitze' + (h.secs === Infinity ? '' : ' zuviel')], ['Energy', c(e.ertrag / e.hoechst, 0.05, 1), 'energie' + (SP.kampfStrom(st, ws).leerNach === Infinity ? '' : ' zuviel')]];
    return '<span class="wbars' + (names ? '' : ' kurz') + '">' + list.map(function (x) { return H.bar(x[0], x[1], x[2]); }).join('') + '</span>';
  }
  /* Zeile über dem Schiff: Anzeigen (antippen erklärt sie) und der Weg in den Schießstand */
  function statsHtml(st, ws) {
    const l = lage(st, ws);
    return '<div class="dock-top"><button class="dock-stats' + (sel === 'x|stats' ? ' sel' : '') + '" data-act="selX" data-arg="stats" aria-label="Ship stats: ' + (l.heat === Infinity ? 'sustained fire possible' : 'overheats after ' + num(l.heat) + ' seconds') + ', energy ' + (l.knapp ? 'just enough for a boss fight' : l.energy === Infinity ? 'sufficient' : 'empty after ' + num(l.energy) + ' seconds of a boss fight') + '">' + gauges(st, ws) + warnZeile(l) + '</button>' +
      '<button class="btn dock-test" data-act="rangeOpen">Range</button></div>';
  }
  UI.views.werkstatt = function () {
    const s = SP.save, st = SP.shipStats(s.ship), ws = SP.shipLoadout(st), m = shownMode = mode();
    tidySel(); UI.bench.tidy(); UI.fit.tidy(); keepScroll();
    const lagerTab = layer === 'geraete' ? 'geraete' : 'lager';
    const open = m === 'wide' && tab === 'lager' ? 'haendler' : tab;   // breit ist das Lager immer zu sehen, der Reiter entfällt
    const pane = function (name, html) {
      return '<div class="dock-pane p-' + name + (name === open || (m === 'wide' && name === 'lager') ? ' on' : '') + '"' + (name === 'lager' ? ' data-drop="inv"' : '') + '>' + html + '</div>';
    };
    const tabBtn = function (t, on) {
      return '<button class="dock-tab' + (on ? ' on' : '') + '" role="tab" aria-selected="' + on + '" data-act="wsTab" data-arg="' + t + '"><span>' + TABS[t] + '</span></button>';
    };
    const tabs = '<div class="dock-tabs" role="tablist">' + Object.keys(TABS).filter(function (t) { return m !== 'wide' || t === 'haendler'; }).map(function (t) { return tabBtn(t, open === 'haendler' ? t === 'haendler' : t === lagerTab); }).join('') + goHtml() + '</div>';
    const shipPart = statsHtml(st, ws) + D.html({ selSlot: selSlot, arm: armed(), extra: shipsHtml(), layer: layer }), cls = ' t-' + open + ' l-' + layer;
    const zeigt = function (name) { return m === 'wide' || name === open; };   // der verdeckte Reiter bleibt leer: bei Hunderten Waffen wäre er die halbe Arbeit
    const lager = pane('lager', !zeigt('lager') ? '' : layer === 'geraete' ? UI.gear.lager() : UI.lager.html()), rest = pane('haendler', !zeigt('haendler') ? '' : UI.bench.shopHtml(m, UI.lager.shop, UI.gear.shop));
    if (m === 'wide') {
      return '<div class="dock wide' + cls + '"><div class="dock-col c-lager"><div class="dock-tabs" role="tablist">' + tabBtn('lager', layer === 'waffen') + tabBtn('geraete', layer === 'geraete') + '</div>' + lager + '</div>' +
        '<div class="dock-col c-ship">' + shipPart + '</div><div class="dock-col c-side">' + detailHtml() + tabs + rest + UI.fit.html() + '</div></div>';
    }
    if (m === 'mid') {
      return '<div class="dock mid' + cls + (window.innerHeight < 560 ? ' short' : '') + '"><div class="dock-col c-ship">' + shipPart + '</div>' +
        '<div class="dock-col c-side">' + tabs + '<div class="dock-body">' + lager + rest + detailHtml() + '</div>' + UI.fit.html() + '</div></div>';
    }
    return '<div class="dock narrow' + cls + '">' + shipPart + tabs + '<div class="dock-body">' + lager + rest + detailHtml() + '</div>' + UI.fit.html() + '</div>';
  };
  /* Nächste offene Mission direkt aus dem Dock starten, ohne Umweg über Menü und Kampagne. */
  function goHtml() {
    return UI.goButton();   // station.js: weiter mit der nächsten Etappe oder der nächsten Mission
  }
  /* Neu gezeichnet wird das ganze Dock; Raster und Detailblatt bleiben dabei auf ihrer Rollhöhe, solange sie dasselbe zeigen. */
  let kept = null, shownSel = '', shownPane = '';
  function panes(root) { return ['.dock-pane.on', '.dock-pane.on .b-scroll'].map(function (q) { return root.querySelector(q); }); }
  function paneId() { return tab + '|' + layer + '|' + UI.bench.state().shop; }
  /* Kachel am oberen Rand der Liste: kommt darüber etwas hinzu (ausgebaut), bleibt sie stehen, wo sie war */
  function anker(g) {
    if (!g || !(g.scrollTop > 0)) return null;
    const top = g.getBoundingClientRect().top; let e = null;
    for (const x of g.querySelectorAll('.tile[data-arg]')) if (x.getBoundingClientRect().bottom > top + 8) { e = x; break; }
    return e ? { act: e.dataset.act, arg: e.dataset.arg, y: e.getBoundingClientRect().top - top } : null;
  }
  function verankern(g, a) {
    const e = a && [].filter.call(g.querySelectorAll('.tile[data-arg]'), function (x) { return x.dataset.arg === a.arg && x.dataset.act === a.act; })[0];
    if (e) g.scrollTop += e.getBoundingClientRect().top - g.getBoundingClientRect().top - a.y;
  }
  function keepScroll() {
    const d = document.getElementById('ws-detail');
    kept = { anker: anker(panes(document)[0]), pane: shownPane, tops: panes(document).map(function (g) { return g ? g.scrollTop : 0; }), sel: shownSel, detail: d ? d.scrollTop : 0 };
  }
  function selId() { return (tab === 'haendler' ? UI.bench.mark() : '') + (comb ? 'comb' + (comb.b || '') : sel && sel.charAt(0) === 'w' ? SP.parseKey(sel.slice(2)).id + selSlot : sel + '|' + selSlot); }
  UI.views.werkstatt.ort = paneId;
  UI.views.werkstatt.after = function (root) {
    UI.lager.icons(root);
    D.layout(root); meldeOrt(root);
    markSockets(armed() ? sel : '');
    const dt = document.getElementById('ws-detail');
    if (kept && kept.pane === paneId()) panes(root).forEach(function (g, i) { if (!g) return; g.scrollTop = kept.tops[i]; if (!i) verankern(g, kept.anker); });
    shownPane = paneId();
    if (kept && selId() === kept.sel) { if (dt) dt.scrollTop = kept.detail; } else show(root);
    shownSel = selId();
    UI.shipIcons(root); UI.schiffe.nach(root); UI.halle.nach(); UI.range.scan(); UI.zurueckKnopf();
    H.$('panel-title').textContent = UI.schiffe.offen() ? 'Ships' : 'Dock · ' + SP.SHIPS[SP.save.ship].name;
  };
  /* Ort der Meldungen (#toast, css/style.css): unten in der Schiffsbucht; ist sie verdeckt oder nicht da, über dem Blatt bzw. den Knöpfen,
     notfalls über den Reitern. So verdecken sie nie die Anzeigen für Hitze, Energie und Geld am oberen Rand. */
  function meldeOrt(root) {
    const ort = function (x) { const el = root.querySelector(x); return el && el.offsetHeight ? el.getBoundingClientRect() : null; };
    const oben = ort('.dock-top') || ort('.dock'), b = ort('.dock-bay'), s = document.body.style; if (!oben) return;
    const z = ort('.fit .fit-a') || (b ? { top: b.bottom, left: b.left, width: b.width } : ['.dock-pane.on .b-pick', '.detail:not(.none)', '.dock-pane.on .b-act'].map(ort).filter(function (r) { return r && r.top > oben.bottom + 90; })[0] || ort('.dock-tabs'));
    s.setProperty('--meld-u', Math.round(window.innerHeight - z.top + 8) + 'px'); s.setProperty('--meld-x', Math.round(z.left + z.width / 2) + 'px'); s.setProperty('--meld-b', Math.round(z.width - 16) + 'px');
  }
  UI.shipIcons = function (root) {
    root.querySelectorAll('canvas.shipicon').forEach(function (c) { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); SP.drawShip(x, c.dataset.ship, c.width / 2, c.height / 2 + 2, 1.5, 0.03); });
  };
  /* Auswahl geändert: nur Markierungen und Detailblatt erneuern statt der ganzen Ansicht. */
  function reselect() {
    const body = document.getElementById('panel-body'), old = document.getElementById('ws-detail');
    if (UI.view() !== 'werkstatt' || !old) { UI.render(); return; }
    tidySel();
    body.querySelectorAll('.sock[data-arg]').forEach(function (el) { el.classList.toggle('sel', +el.dataset.arg === selSlot); });
    body.querySelectorAll('.tile[data-act="selW"]').forEach(function (el) { el.classList.toggle('sel', sel === 'w|' + el.dataset.arg && selSlot < 0); });
    body.querySelectorAll('.tile[data-act="selU"]').forEach(function (el) { el.classList.toggle('sel', sel === 'u|' + el.dataset.arg); });
    body.querySelectorAll('[data-sel]').forEach(function (el) { el.classList.toggle('sel', el.dataset.sel === sel); });
    body.querySelector('.dock-stats').classList.toggle('sel', sel === 'x|stats');
    body.querySelector('.dock-bay').classList.toggle('arm', armed());
    markSockets(armed() ? sel : '');
    old.outerHTML = detailHtml();
    UI.lager.icons(document.getElementById('ws-detail'));
    if (UI.tipps) UI.tipps.nach();
    D.layout(body); meldeOrt(body);   // am Handy macht die Bucht dem Blatt einer Waffe Platz
    show(body); shownSel = selId();
    UI.range.scan();   // Probeschuss der gewählten Waffe
  }
  /* Das Blatt nimmt dem Raster Platz: die gewählte Kachel im Blick halten */
  function show(root) { const t = root.querySelector('.dock-pane.on .tile.sel'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'nearest' }); }
  /* Leiste der besessenen Schiffe in der Bucht: ein Tipp wechselt das Schiff – jedes behält seine eigene Bewaffnung. Die letzte Kachel
     führt zu den Schiffen beim Händler (hangar.js). Reicht das Geld für ein besseres Schiff, steht das links daneben, bis es gekauft ist.
     Solange der Händler zu ist (Zwischenstation), geht es in den Hangar zum Ansehen, und die Leiste lohnt erst ab zwei Schiffen. */
  function shipsHtml() {
    const s = SP.save, own = Object.keys(SP.SHIPS).filter(function (id) { return SP.has(s.ships, id); });
    const auf = SP.shopOpen(), neu = auf ? SP.bessereWahl() : null;
    if (!auf && own.length < 2) return '';
    return (neu ? '<button class="dock-neu" data-act="schiffe" data-arg="' + esc(neu) + '"><span>You can afford the <b>' + SP.SHIPS[neu].name + '</b></span> ›</button>' : '') +
      '<button class="dock-shipbtn' + (neu ? ' punkt' : '') + '" data-act="wsShips" aria-expanded="' + shipsOpen + '" aria-label="' + (auf ? 'Switch or buy ship' : 'Switch ship') + '">Ships ' + (shipsOpen ? '▴' : '▾') + '</button>' +
      (shipsOpen ? '<div class="dock-ships">' + own.map(function (id) {
        const d = SP.SHIPS[id];
        return '<button class="dock-ship' + (id === s.ship ? ' on' : '') + '" style="--tint:' + esc(d.color) + '" data-act="dockShip" data-arg="' + esc(id) + '" aria-pressed="' + (id === s.ship) + '">' +
          '<canvas class="shipicon" data-ship="' + esc(id) + '" width="84" height="66"></canvas><span>' + d.name + '</span></button>';
      }).join('') + (auf ? '<button class="dock-ship more kauf" data-act="schiffe"><b aria-hidden="true">+</b><span>New ship</span></button>' : '<button class="dock-ship more" data-act="nav" data-arg="hangar"><span>Hangar</span></button>') + '</div>' : '');
  }
  UI.wsShips = function (v) { shipsOpen = !!v; if (UI.view() === 'werkstatt') UI.render(); };
  /* Meldet nach einem Schiffswechsel, welche Waffen des bisherigen Schiffs im neuen keinen Platz fanden. */
  UI.leftover = function (id, left) {
    if (!left || !left.length) return;
    toast(left.map(wname).join(', ') + (left.length > 1 ? ' don\'t fit' : ' doesn\'t fit') + ' – the ' + SP.SHIPS[id].name + ' has no free slot for that. ' + (left.length > 1 ? 'They\'re' : 'It\'s') + ' in storage.');
  };
  /* Passt, was gerade gezogen wird oder zum Einbau gewählt ist (src: "w|<Waffe>" oder "s|<Eintrag>"), in die Fassung
     slot? Liefert '' oder die Kennung des Grunds (SP.mountWhy). Fassungen tauschen: beide Waffen müssen passen. */
  function dropWhy(src, slot) {
    const s = SP.save, a = src.split('|');
    if (a[0] === 'w') return SP.mountWhy(s.ship, slot, src.slice(2));
    if (a[0] !== 's' || +a[1] === slot) return '';
    return SP.mountWhy(s.ship, slot, s.slots[+a[1]]) || SP.mountWhy(s.ship, +a[1], s.slots[slot]);
  }
  /* Fassungen, in die src nicht passt, dunkeln ab und merken sich den Grund (data-why); src = '' hebt das auf. */
  function markSockets(src) {
    document.querySelectorAll('.dock-bay .sock[data-arg]').forEach(function (el) {
      const why = src ? dropWhy(src, +el.dataset.arg) : '';
      el.classList.toggle('nofit', !!why); el.classList.remove('zeig');
      if (why) el.dataset.why = D.WHY[why]; else delete el.dataset.why;
    });
    showWhy(null); UI.gear.mark(src);
  }
  /* Zeigt den Grund der gesperrten Fassung el oben in der Bucht (null = keine Anzeige). */
  function showWhy(el) {
    const box = document.querySelector('.dock-bay .dock-why');
    document.querySelectorAll('.dock-bay .sock.zeig').forEach(function (x) { if (x !== el) x.classList.remove('zeig'); });
    if (el) el.classList.add('zeig');
    if (box) { box.textContent = el ? 'Mount ' + el.dataset.m.replace(/^(\d+)$/, function (m) { return +m + 1; }) + ' – ' + el.dataset.why : ''; box.classList.toggle('on', !!el); }
  }
  /* Standbild des Ziehens (Entwicklerparameter ?drag=, Selbsttest): Zustand wie beim Ziehen von src; '' beendet ihn. */
  UI.wsDrag = function (src) {
    markSockets(src || (armed() ? sel : ''));
    document.body.classList.toggle('dragging', !!src);
    const el = src && document.querySelector('.dock-bay .sock.nofit');
    if (el) showWhy(el);
  };
  function refuse(why) { toast(D.WHY[why] || 'Doesn\'t fit this mount'); SP.audio.play('error'); }
  /* Reiter öffnen (auch über den Entwicklerparameter ?tab=). „lager" zeigt Waffen, „geraete" die Geräte – beides samt den
     passenden Fassungen am Schiff. */
  UI.wsTab = function (t) {
    const part = { werkbank: 'bank', bank: 'bank', kaufen: 'waffen', waffen: 'waffen', meine: 'meine', buch: 'meine', regal: 'rezepte', rezepte: 'rezepte', verkauf: 'verkauf', schiffe: 'schiffe' }[t];
    if (part) { UI.bench.shop(part); t = 'haendler'; }
    else if (t === 'haendler' && layer === 'geraete' && tab !== t && UI.bench.state().shop === 'waffen') UI.bench.shop('geraete');   // von den Geräten kommend: gleich ihr Regal
    if (!SP.has(TABS, t)) return;
    comb = null; UI.fit.close();   // mitten im Kombinieren: es ist noch nichts verbraucht; ein fertiges Ergebnis liegt schon im Lager
    if (t !== 'haendler') {
      const l = t === 'geraete' ? t : 'waffen';
      if (l !== layer || tab === 'haendler') { sel = null; selSlot = -1; }
      layer = l; t = 'lager';
    } else if (sel && sel.charAt(0) === 'f') sel = null;
    tab = t; UI.bench.shelf(); if (t === 'haendler') shipsOpen = false;
    if (UI.view() === 'werkstatt') UI.render();
  };
  /* Für bench.js, lager.js und drag.js: Auswahl lesen und setzen, offener Reiter, Aufteilung. */
  function uncomb() { if (comb) { comb = null; UI.render(); } }   // die Hinweise auf den Kacheln verschwinden mit
  UI.ws = {
    sel: function () { return sel; }, selSlot: function () { return selSlot; },
    select: function (v) { sel = v; selSlot = -1; },
    pickSlot: function (i) {   // zeigt die Waffe in der Fassung i am Schiff samt Blatt (gezeichnet wird danach)
      tab = 'lager'; layer = 'waffen'; comb = null; shipsOpen = false;
      selSlot = slotKey(i) ? i : -1; sel = selSlot >= 0 ? 'w|' + slotKey(i) : null;
    },
    combine: function (k, slot, b) { tab = 'lager'; layer = 'waffen'; sel = null; selSlot = -1; comb = { k: k, slot: slot >= 0 ? slot : -1, b: b || null }; UI.render(); },
    uncombine: function () { comb = null; },
    comb: function () { return comb; },
    pick: function (v) { sel = v; selSlot = -1; reselect(); },   // wie Antippen: Markierungen und Blatt gleich erneuern
    layer: function () { return layer; },
    tab: function () { return shownMode === 'wide' && tab === 'lager' ? 'haendler' : tab; },
    mode: function () { return shownMode || mode(); },
    mark: function (src) { markSockets(src || (armed() ? sel : '')); },   // Fassungen, in die src nicht passt, abdunkeln; ohne src: Stand der Auswahl
    showWhy: showWhy, refuse: refuse, addUp: addUp
  };
  window.addEventListener('resize', function () {
    if (UI.view() !== 'werkstatt' || !H.$('scr-panel').classList.contains('on')) return;
    if (mode() !== shownMode) UI.render(); else { D.layout(H.$('panel-body')); meldeOrt(H.$('panel-body')); }
  });


  /* ---------- Aktionen ----------
     Geändert wird der Spielstand nur über die Handlungen (SP.act); hier stehen Auswahl, Hinweistext und Klang dazu. Gemeldet (toast) wird
     nur, warum etwas nicht geht: Gelungenes sieht und hört man. */
  /* Steckt ein verbrauchtes Exemplar in einer Fassung, setzt das Modell das Ergebnis dorthin. b = bestimmtes zweites Exemplar (Ziehen und Ablegen). */
  function mergeKeys(a, b) {
    const r = SP.act.merge(a, b);
    if (!r.ok) { toast('This takes two identical weapons of the same level'); SP.audio.play('error'); return; }
    SP.audio.play('merge');
    sel = 'w|' + r.key;
  }
  /* Upgrade u in ein Exemplar der Waffe k einbauen; slot = Fassung, deren Exemplar gemeint ist, −1 = ein freies Exemplar.
     Liegt keines im Lager, wird es dabei gekauft (SP.quote) – buy = false verlangt eines aus dem Lager (Ziehen). */
  function addUp(u, k, slot, buy) {
    const p = SP.parseKey(k);
    if (!SP.save.ups[u] && !buy) { toast('No ' + SP.WUP[u].name + ' in storage'); SP.audio.play('error'); return; }
    if (p && p[u] >= SP.WUP_MAX) { toast('This weapon already has ' + SP.WUP_MAX + ' of those'); SP.audio.play('error'); return; }
    const hit = slot >= 0 && SP.save.slots[slot] === k, r = SP.act.build({ up: u, key: k, slot: slot });
    if (r.ok) { sel = 'w|' + r.key; selSlot = hit ? slot : -1; SP.audio.play(r.price ? 'buy' : 'install'); }
    else { toast(r.why === 'credits' ? 'Not enough credits' : r.why === 'closed' ? 'Trader reopens after the mission' : 'That isn\'t possible right now'); SP.audio.play('error'); }
  }
  Object.assign(A, {
    wsTab: function (t) { UI.wsTab(t); },
    buyW: function (id) { bought(SP.act.buyWeapon(id)); },
    /* Kombinieren: der Knopf merkt die gewählte Waffe als erste Zutat vor, der nächste Tipp auf eine Waffe – Kachel oder
       Fassung – baut. Steckte eine Zutat im Schiff, sitzt das Ergebnis danach in deren Fassung. */
    combine: function (k) { UI.ws.combine(k, selSlot); },
    combineOff: function () { const c = comb; comb = null; if (c) { sel = 'w|' + c.k; selSlot = c.slot; } UI.render(); },
    selW: function (k) {
      if (comb) { UI.bench.quick(comb.k, k, comb.slot); return; }
      SP.act.seen(k); sel = sel === 'w|' + k && selSlot < 0 ? null : 'w|' + k; selSlot = -1; reselect();
    },
    /* Fassung antippen. Belegt: ihre Waffe wählen (die Auswahl merkt sich die Fassung). Leer: ist im Lager eine Waffe mit
       freiem Exemplar gewählt, wird sie hier ausgerüstet (Tipp-Tipp); sonst wird die leere Fassung gewählt. */
    selS: function (i) {
      i = +i;
      const k = slotKey(i);
      if (comb) {
        if (i === comb.slot) A.combineOff();
        else if (k) UI.bench.quick(comb.k, k, comb.slot >= 0 ? comb.slot : i);
        return;
      }
      if (k) { if (selSlot === i) { sel = null; selSlot = -1; } else { sel = 'w|' + k; selSlot = i; } }
      else if (armed()) {
        UI.fit.install(sel.slice(2), i);
        return;
      } else if (selSlot === i && !sel) selSlot = -1;
      else { sel = null; selSlot = i; }
      reselect();
    },
    selU: function (u) { uncomb(); sel = sel === 'u|' + u ? null : 'u|' + u; selSlot = -1; reselect(); },
    selX: function (x) { uncomb(); sel = sel === 'x|' + x ? null : 'x|' + x; selSlot = -1; reselect(); },
    selNone: function () { sel = null; selSlot = -1; reselect(); },
    coInfo: function () { UI.wsTab('geraete'); UI.ws.pick('f|copilot|0'); },   // gesperrte Kanzel: gleich zur Fassung für den Sitz
    equipW: function (k) { UI.fit.install(k); },   // ist alles belegt, öffnet sich das Ergebnisblatt mit den Plätzen
    wsShips: function () { comb = null; UI.wsShips(!shipsOpen); },
    dockShip: function (id) { shipsOpen = false; comb = null; UI.fit.close(); const r = SP.act.selectShip(id); if (r.ok) { SP.audio.play('equip'); UI.leftover(id, r.left); } else { UI.render(); if (r.why === 'closed') UI.toast('Ships can only be switched after the mission'); } },
    equipCo: function (k) { UI.fit.install(k, SP.CO_SLOT); },
    clearSlot: function (i) {
      if (SP.fitAt(SP.save.ship, 'wcool', +i)) { sel = null; selSlot = +i; }   // der Kühler steckt noch: gleich die leere Fassung zeigen, dort lässt er sich ausbauen
      SP.act.unequip(+i);
    },
    clearCo: function () { SP.act.unequip(SP.CO_SLOT); },
    merge: function (k) { mergeKeys(k); },
    /* Detailblatt „Stufe n+1 · Preis": hebt das gewählte Exemplar; es bleibt in seiner Fassung und behält seine Upgrades */
    raiseW: function (k) {
      if (ruht()) return;
      const hit = selSlot >= 0 && SP.save.slots[selSlot] === k, r = SP.act.build({ raise: k, slot: selSlot });
      if (!r.ok) { toast(r.why === 'credits' ? 'Not enough credits' : UI.bench.dealerText(r.why) ? UI.bench.dealerText(r.why) : r.why === 'locked' ? 'The trader doesn\'t sell the base weapon for this yet' : 'That isn\'t possible right now'); SP.audio.play('error'); return; }
      sel = 'w|' + r.key; selSlot = hit ? selSlot : -1;
      SP.audio.play('merge');
    },
    /* „Veredeln +n": gemeint ist dasselbe Exemplar wie bei raiseW */
    veredelW: function (arg) {
      const x = H.vTeil(arg), k = x.arg, hit = selSlot >= 0 && SP.save.slots[selSlot] === k, r = SP.act.veredelWaffe(k, hit ? selSlot : undefined, x.n);
      if (!r.ok) { toast(r.why === 'credits' ? 'Not enough credits' : r.why === 'closed' ? 'Trader reopens after the stage' : r.why === 'aus' ? 'Refining only works during a run' : 'That isn\'t possible right now'); SP.audio.play('error'); return; }
      sel = 'w|' + r.key; selSlot = hit ? selSlot : -1;
      SP.audio.play('merge'); UI.render();
    },
    split: function (k) { const r = SP.act.split(k); if (r.ok) { sel = 'w|' + r.key; SP.audio.play('split'); } },
    unfuse: function (k) { if (SP.act.unfuse(k).ok) { sel = null; SP.audio.play('split'); } },
    /* Knöpfe im Detailblatt ("upgrade|waffe"): gemeint ist das Exemplar in der gewählten Fassung, ohne gewählte Fassung ein freies. */
    upAdd: function (arg) { const i = arg.indexOf('|'); if (arg.slice(0, i) === 'rate' && ruht()) return; addUp(arg.slice(0, i), arg.slice(i + 1), selSlot, true); },
    upDel: function (arg) {
      const i = arg.indexOf('|'), k = arg.slice(i + 1), hit = selSlot >= 0 && SP.save.slots[selSlot] === k;
      const r = SP.act.removeUp(k, arg.slice(0, i), selSlot);
      if (r.ok) { sel = 'w|' + r.key; selSlot = hit ? selSlot : -1; SP.audio.play('remove'); }
    },
    /* Feuerrate und Waffenstufe senken und zurücknehmen ("stufe|waffe"); gemeint ist dasselbe Exemplar wie bei upAdd */
    rateSet: function (arg) { stellen('setRate', arg); },
    levelSet: function (arg) { stellen('setLevel', arg); },
    /* Detailblatt: Verkaufen in zwei Schritten (erst Rückfrage im Knopf); arg = Waffenschlüssel oder Upgrade-Art */
    sellW: function (arg, el) {
      if (!UI.h.sicher(el, (!SP.has(SP.WUP, arg) && SP.spareCount(arg) < 1 ? 'Installed in ' + esc(SP.otherShips(arg).join(', ')) + '. ' : '') + 'Really sell? ' + cr(SP.has(SP.WUP, arg) ? SP.UP_SELL : SP.sellValue(arg)))) return;
      UI.bench.sell(arg);
    }
  });

})();
