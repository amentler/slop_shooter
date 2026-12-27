/* Endlosmodus, Oberfläche (ENDLOS.md 7 und 8.1): Knopf im Hauptmenü, Wahl der Art, Zwischenstation mit Vorschau der nächsten
   Etappe, Kopfzeile und Pause im Flug, Auswertung. Zwei Arten: „Mit meinem Schiff" (schiff) fliegt mit dem Besitz der Kampagne,
   „Von null" (neu) mit einem eigenen Stand und der Laufkasse. Die Ansicht 'endlos' zeigt je nach Lage die Wahl der Art (kein Lauf
   betreten), die Station (Lauf betreten) oder die Auswertung (Lauf eben beendet, oder ein Andenken ist noch zu wählen). Sie liest
   nur den Laufstand (js/model/endlos.js) und geht deshalb auch nach dem Neuladen.
   Eine Niederlage führt in die Station zurück; beendet wird ein Lauf nur mit „End run" oder „New run", beide mit Rückfrage.
   Beträge: cr() = die Kasse, aus der gerade bezahlt wird (von null die Laufkasse), kamp() = immer die Kampagne.
   Am Ende der Datei: Entwicklerparameter ?endlos=… */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, $ = H.$, btn = H.btn, cr = H.cr, esc = H.esc, num = H.num, toast = UI.toast;
  const NAME = { schiff: 'With my ship', neu: 'From scratch' };
  const DRIN = ['endlos', 'werkstatt', 'hangar'];     // Ansichten, in denen ein betretener Lauf betreten bleibt; jede andere unterbricht ihn
  const GELAENDE = { meteore: 'Meteors', plattform: 'Weapon platform', gang: 'Corridor', spiegel: 'Mirrors', sturm: 'Solar storm', nacht: 'Night', grenze: 'Twilight border', renner: 'Overtakers', biss: 'Bite from the edge', tor: 'Gates' };
  const ABSCHLUSS = { welle: 'Final wave', gruppe: 'Tanks and bulwarks' };
  const WARUM = { locked: 'Still locked', einsatz: 'Finish the campaign mission first', none: 'This run no longer exists', andenken: 'Choose your keepsake first' };
  const VIELE = 99;    // mehr mögliche Veredelungen nennt die Station nicht einzeln

  let letzte = null;   // Bericht des letzten Flugs: { id, nr: Etappe, die jetzt ansteht, art: 'etappe' | 'tot', earned, zulage, praemie, found, meil, ziel }; null nach dem Neuladen
  let aus = null;      // Auswertung eines eben beendeten Laufs (SP.act.endlosEnde), solange die Ansicht sie zeigt
  let rekord = null;   // in dieser Sitzung aufgestellter Bestwert: { id: Lauf, vorher: { et, gef } }
  let spaeter = false; // Andenkenwahl für jetzt verschoben: die Ansicht zeigt wieder die Wahl der Art
  let wunsch = null;   // angetipptes Andenken (Schlüssel im Lager des Laufs)
  let planVon = '', planL = null;

  /* ---------- Bausteine ---------- */
  function drin() { const a = SP.endlosAktiv(); return a ? SP.endlosLauf(a) : null; }   // betretener Lauf
  function kamp(n) { return '<span class="el-kamp">' + cr(n) + '</span>'; }
  function waffe(k) {   // Name, Stufe und eingebaute Upgrades eines Exemplars
    const p = SP.parseKey(k), ups = Object.keys(SP.WUP).filter(function (u) { return p[u] > 0; }).map(function (u) { return p[u] + '× ' + SP.WUP[u].short; });
    return SP.MODULES[p.id].name.replace(/\u00ad/g, '') + ' level ' + p.lvl + SP.vName(p.v) + (ups.length ? ' (' + ups.join(', ') + ')' : '');
  }
  function gef(g) { return num(Math.round(g * 10) / 10, 1).replace(/\.0$/, ''); }
  /* Gefahr als Zahl und als Zeichen: zehn Marken, ab Gefahr 10 alle gefüllt */
  function gefahr(g) {
    const n = Math.max(1, Math.min(10, Math.round(g)));
    let h = '<span class="el-gef" role="img" aria-label="Danger ' + gef(g) + ' of 10">';
    for (let i = 0; i < 10; i++) h += '<i class="' + (i < n ? 'on' : '') + '"></i>';
    return 'Danger <b>' + gef(g) + '</b> ' + h + '</span>';
  }
  /* Bedrohung (ENDLOS.md 3.8): Stufe, was sie bedeutet und was sie einbringt; nach einem Flug, warum sie sich geändert hat */
  function bedrohung(e) { return e.bed ? '<p class="el-bed"><b>Threat ' + e.bed + '</b> more, tougher and faster enemies · <span class="ok">+' + Math.round((e.geld - 1) * 100) + '% credits</span></p>' : ''; }
  function bedWarum(b, art, nr) {
    if (!b || (b[1] === b[0] && (!b[0] && nr <= SP.ENDLOS.bedrohung.ab[art]))) return '';
    return '<p class="el-warum"><b>Threat ' + (b[1] > b[0] ? 'rises to ' + b[1] + '</b>: that was too easy for you.' : b[1] < b[0] ? 'falls to ' + b[1] + '</b> after this defeat.' : 'stays at ' + b[1] + '</b>: that was a real fight.') + '</p>';
  }
  /* Flugzeit genau, für Bestzeiten: 12:05, ab einer Stunde 1:02:05 */
  function zeit(s) { s = Math.round(s); const m = Math.floor(s / 60), z = function (n) { return (n < 10 ? '0' : '') + n; }; return m < 60 ? m + ':' + z(s % 60) : Math.floor(m / 60) + ':' + z(m % 60) + ':' + z(s % 60); }
  function wdh(n) { return n ? H.plural(n, 'retry', 'retries') : 'no retries'; }
  /* Bestwerte bis Etappe 10, 20, 30 …: die drei weitesten */
  function zielListe(art) {
    const b = SP.endlosBest(art), l = Object.keys(b ? b.ziel : {}).map(Number).sort(function (x, y) { return x - y; }).slice(-3);
    return l.length ? '<dl class="el-ziele" aria-label="Your best to each mark">' + l.map(function (n) { return '<div><dt>To stage ' + n + '</dt><dd>' + zeit(b.ziel[n].t) + '<small>' + wdh(b.ziel[n].w) + '</small></dd></div>'; }).join('') + '</dl>' : '';
  }
  /* Etappe 10, 20, 30 … eben erreicht: dieser Lauf neben dem eigenen Besten. z = Meldung von SP.act.endlosEtappe */
  function zielKarte(z) {
    const v = z.vor, zeile = function (name, jetzt, alt, besser) { return '<div><dt>' + name + '</dt><dd>' + jetzt + '<small' + (besser ? ' class="ok"' : '') + '>' + (!v ? 'your first mark' : besser ? 'new best, was ' + alt : 'best ' + alt) + '</small></dd></div>'; };
    const t = !!v && Math.round(z.t) < Math.round(v.t), w = !!v && z.w < v.w;
    return '<div class="card el-ziel"><h3>Stage ' + z.et + ' reached</h3><dl class="el-ziele">' + zeile('Flight time', zeit(z.t), v && zeit(v.t), t) + zeile('Retries', z.w, v && v.w, w) + '</dl>' +
      '<p class="dim">' + (!v ? 'Something to beat next time.' : t && w ? 'Your best run so far.' : t ? 'Your fastest run so far.' : w ? 'Your cleanest run so far.' : 'Your best still stands. Next mark: stage ' + (z.et + SP.ENDLOS_LAUF.ziel) + '.') + '</p></div>';
  }
  /* Was die Veredelungskasse bekommen hat (nur mit Schiff) */
  function zulage(n, null0) { return n > 0 && !null0 ? '<p class="el-kurz"><b>' + cr(n) + '</b> for the refinement fund</p>' : ''; }
  function dauer(s) { const m = Math.floor(s / 60); return m ? m + ' min' : Math.floor(s) + ' s'; }
  function zwei(a, b) { return '<div class="el-zwei">' + a + b + '</div>'; }
  function plan(l) {   // Etappe, die im Lauf l ansteht (der Plan hängt nur vom Laufstand ab; hier nur gemerkt, um nicht bei jedem Zeichnen zu rechnen)
    const k = [l.id, l.nr, l.wahl, l.weg.length, l.bed].join('|');
    if (k !== planVon) { planVon = k; planL = SP.endlosPlan(Object.assign({ art: l.stand ? 'neu' : 'schiff' }, l), l.nr, l.wahl || 0); }
    return planL;
  }
  function funde(list) {
    const pts = list.filter(function (f) { return f.pts; }).map(function (f) { return f.name + ' +' + f.n; });
    const dinge = list.filter(function (f) { return !f.pts; }), zeig = dinge.slice(0, 3).map(function (f) {
      return '<span class="st-find">' + (f.type === 'weapon' && f.key ? '<canvas class="wicon" data-k="' + esc(f.key) + '" width="96" height="96"></canvas>' : '') + '<b>' + esc(f.name) + (f.n > 1 ? ' ×' + f.n : '') + '</b></span>';
    });
    if (dinge.length > 3) zeig.push('<span class="st-find"><b>+' + (dinge.length - 3) + '</b></span>');
    return (zeig.length ? '<div class="st-finds">' + zeig.join('') + '</div>' : '') + (pts.length ? '<p class="dim el-kurz">Ship improved: ' + esc(pts.join(', ')) + '</p>' : '');
  }
  const sicher = SP.ui.h.sicher;

  /* ---------- Ansicht ---------- */
  function rang(art, et, g, pkt, bed) { return 'Stage ' + et + ' · ' + (art === 'neu' ? SP.util.fmt(pkt) + ' points' : 'Danger ' + gef(g)) + (bed ? ' · Threat ' + bed : ''); }   // schiff misst sich an der Gefahr, neu an Etappe und Punkten
  function karte(art, text) {
    const s = SP.root, l = SP.endlosLauf(art), b = SP.endlosBest(art), frei = SP.endlosFrei(), live = art === 'schiff' ? SP.runLive() : -1;
    const schiff = art === 'schiff' ? s.ship : l ? l.stand.ship : 'vanguard', d = SP.SHIPS[schiff];
    const c = l ? l.c : Math.max(SP.ENDLOS.abC, Math.min(SP.STUFE_MAX, Object.keys(s.completed).length));
    let k;
    if (!frei) k = '<p class="warn">Unlocks after mission ' + SP.ENDLOS.abC + '.</p>';
    else if (live >= 0) k = '<p class="warn">Finish the flight in mission ' + (live + 1) + ' first.</p>';
    else if (l && l.zu) k = btn('endlosAuf', '', 'Choose keepsake', 'pri big');
    else if (l) k = btn('endlosFort', art, 'Continue: stage ' + l.nr, 'pri big') + btn('endlosNeu', art, 'New run');
    else k = btn('endlosNeu', art, 'Go ▸', 'pri big');
    return '<div class="card el-art" data-art="' + art + '" style="--tint:' + esc(d.color) + '">' +
      '<div class="el-kopf"><canvas class="el-schiff" data-schiff="' + esc(schiff) + '" width="120" height="100"></canvas><div class="grow"><h3>' + NAME[art] + '</h3>' +
      '<p><b>' + d.name + '</b> · ' + (l && l.zu ? 'Run ended' : l ? 'Stage ' + l.nr + ' awaits' : 'Starts at danger ' + gef(SP.endlosGefahr(art, c, 1))) + '</p></div></div>' + text +
      '<p class="dim">' + (b && b.et ? 'Best: ' + rang(art, b.et, b.gef, b.pkt, b.bed) : 'No best yet') + '</p>' + zielListe(art) +
      '<div class="el-knoepfe">' + k + '</div></div>';
  }
  const ENDLOS = '<p>Destroyed? Fly the stage again, as often as you like. The run only ends when you end it.</p>';
  function wahl() {
    return '<div class="endlos el-wahl">' +
      karte('schiff', '<p>You fly with your campaign ship, weapons and credits. Everything you find is yours forever.</p>' + ENDLOS) +
      karte('neu', '<p>Starter ship with Rapid Fire and Cannon, ' + SP.util.fmt(SP.ENDLOS_LAUF.startkasse) + ' credits in the run fund. <b>Ship, weapons and run fund belong to the run and end when you end it.</b></p>' +
        '<p>The campaign keeps: recipes, pay per stage, milestones and, from ' + SP.ENDLOS_LAUF.andenkenAb + ' stages on, one weapon as a keepsake.</p>' + ENDLOS) + '</div>';
  }
  /* Verschärfungen des Sektors: Name und was sie bedeuten */
  function scharf(e) {
    return e.regeln.length ? '<ul class="el-scharf">' + e.regeln.map(function (id) { const v = SP.ENDLOS.verschaerfungen.filter(function (x) { return x.id === id; })[0]; return '<li><b>' + esc(v.name) + '</b> ' + esc(v.text) + '</li>'; }).join('') + '</ul>' : '';
  }
  function station() {
    const l = drin(), art = SP.endlosAktiv(), null0 = art === 'neu', L = plan(l), e = L.endlos, rep = letzte && letzte.id === l.id && letzte.nr === l.nr ? letzte : null, neu = SP.save.neu.length;
    const tot = rep && rep.art === 'tot', kopf = tot ? 'Ship destroyed' : l.nr > 1 ? 'Stage ' + (l.nr - 1) + ' cleared' : 'Ready to launch';
    let dots = '<span class="st-dots" role="img" aria-label="Stage ' + e.platz + ' of ' + SP.ENDLOS.sektor + ' in this sector">';
    for (let i = 0; i < SP.ENDLOS.sektor; i++) dots += '<i class="' + (i < e.platz - 1 ? 'ok' : i === e.platz - 1 ? 'on' : '') + '"></i>';
    let safe;
    if (tot) {
      const n = SP.vMoeglich(VIELE), h = Math.round(100 * SP.endlosHilfe(l));
      safe = '<p>Ship, upgrades and credits are safe. Gear up and fly stage ' + l.nr + ' again.</p>' + (h ? '<p class="ok"><b>Reinforcement +' + h + '%</b> hull, shield and damage until you clear it.</p>' : '') + '<p>' + cr(rep.earned + (null0 ? rep.zulage : 0)) + ' from this attempt stay ' + (null0 ? 'in the run fund' : 'yours') + '.</p>' + zulage(rep.zulage, null0) +
        (n ? '<p class="ok">Enough for ' + (n < VIELE ? H.plural(n, 'refinement', 'refinements') : VIELE + '+ refinements') + ' in the workshop.</p>' : '') + funde(rep.found);
    }
    else if (rep) safe = '<p>' + cr(rep.earned) + ' collected · ' + cr(rep.praemie + (null0 ? rep.zulage : 0)) + ' reward' + (null0 ? ' <small class="dim">Run fund</small>' : '') + '</p>' + zulage(rep.zulage, null0) + funde(rep.found) +
      (null0 ? '<p class="el-fuer"><b>For the campaign:</b> ' + (rep.sold ? kamp(rep.sold) + ' pay' : 'no more pay, it is only paid for ' + SP.ENDLOS_LAUF.soldMax + ' stages') + '</p>' : '') +
      rep.meil.map(function (m) { return '<p class="ok el-kurz">Milestone stage ' + m.m + (null0 ? ' for the campaign' : '') + ': ' + kamp(m.cr) + (m.rezept ? ' and the recipe ' + esc(SP.MODULES[m.rezept].name.replace(/\u00ad/g, '')) : '') + '</p>'; }).join('');
    else if (null0) safe = '<p>What you earn and find here belongs to the run.' + (l.sum.et ? ' So far: ' + cr(l.sum.cr) + ' · ' + l.sum.kills + ' kills.' : '') + '</p>' +
      '<p class="el-fuer"><b>For the campaign:</b> ' + (l.sum.et ? kamp(l.sum.sold) + ' pay' + (l.sum.meil ? ' · ' + kamp(l.sum.meil) + ' milestones' : '') : kamp(SP.endlosSold(l.c)) + ' pay per stage') + '</p>';
    else safe = '<p>All credits and finds are yours.' + (l.sum.et ? ' So far in this run: ' + cr(l.sum.cr) + ' · ' + l.sum.kills + ' kills.' : '') + '</p>';
    if (rep) safe += bedWarum(rep.bed, art, l.nr);
    if (l.pod) safe += '<p class="dim">Escape pods are gone, you no longer need them. Yours was exchanged for ' + cr(l.pod) + '.</p>';
    if (l.teil) safe += '<p class="dim">This run began before retries were counted. Best times start with your next run.</p>';
    const ende = e.abschluss === 'boss' ? 'Boss: ' + SP.BOSSES[L.boss].name : ABSCHLUSS[e.abschluss] || e.abschluss;
    return '<div class="station el-station" style="--tint:' + esc(L.tint) + '"><div class="st-body">' + UI.hitze.karte() +
      '<p class="st-mission">' + NAME[art] + ' · Sector ' + e.sektor + ' ' + dots + '</span></p><h3 class="st-h' + (tot ? ' el-tot' : '') + '">' + kopf + '</h3>' +
      (l.sum.t > 0 && !(rep && rep.ziel) ? '<p class="el-lage dim">Flight time <b>' + zeit(l.sum.t) + '</b>' + (l.teil ? '' : ' · <b>' + wdh(l.sum.tode) + '</b>') + '</p>' : '') + (rep && rep.ziel ? zielKarte(rep.ziel) : '') + '<div class="el-spalten">' +
      '<div class="card st-safe"><h3>Secured</h3>' + safe + '</div>' +
      '<div class="card st-next el-karte"><small class="el-vor">' + (tot ? 'Same stage' : 'Next stage') + ' · ' + esc(e.rolle) + '</small><h3>Stage ' + e.nr + ' · ' + L.name + '</h3>' +
      '<p class="el-zeile">' + gefahr(e.g) + '</p>' + bedrohung(e) + scharf(e) +
      '<dl class="el-daten"><div><dt>Terrain</dt><dd>' + (e.gelaende ? GELAENDE[e.gelaende] || esc(e.gelaende) : 'none') + '</dd></div><div><dt>Finale</dt><dd>' + ende + '</dd></div>' +
      '<div><dt>Loot</dt><dd>Weapon up to level ' + SP.dropMaxLvl(e.dropZeile) + '</dd></div><div><dt>Credits</dt><dd>about ' + cr(e.einnahme.gesamt + (null0 ? e.einnahme.zulage : 0)) + (e.einnahme.zulage && !null0 ? '<small>+ ' + cr(e.einnahme.zulage) + ' refinement</small>' : '') + '</dd></div></dl></div></div>' + '</div>' +
      '<div class="st-foot">' + zwei(btn('nav', 'werkstatt', 'Workshop' + (neu ? '<em class="st-neu">' + neu + ' new</em>' : '')), btn('nav', 'hangar', 'Hangar')) +
      btn('endlosLos', '', (tot ? 'Once more: stage ' : 'Go: stage ') + e.nr + ' ▸', 'pri big') +
      zwei('<button class="st-later" data-act="endlosStop">Pause run</button>', '<button class="st-later" data-act="endlosEnde">End run</button>') + '</div></div>';
  }
  function auswertung() {
    const u = aus.sum, b = aus.best, neu = rekord && rekord.id === aus.id, v = neu ? rekord.vorher : null, null0 = aus.art === 'neu', wartet = null0 && aus.andenken;
    const zahl = function (name, wert) { return '<div><dt>' + name + '</dt><dd>' + wert + '</dd></div>'; };
    return '<div class="station el-aus"><div class="st-body"><p class="st-mission">Run ended · ' + NAME[aus.art] + '</p>' +
      '<h3 class="st-h">' + (aus.et ? 'Stage ' + aus.et + ' cleared' : 'No stage cleared') + '</h3>' +
      (aus.et ? '<p class="el-lage">' + gefahr(aus.gef) + '</p>' : '') +
      (neu ? '<p class="ok el-best">New best' + (v && v.et ? ' – previously stage ' + v.et + (null0 ? '' : ' · danger ' + gef(v.gef)) : '') + '</p>'
           : b.et ? '<p class="dim el-best">Best: ' + rang(aus.art, b.et, b.gef, b.pkt, b.bed) + '</p>' : '') +
      '<dl class="el-zahlen">' + zahl('Points', SP.util.fmt(u.pkt)) + zahl('Kills', SP.util.fmt(u.kills)) + zahl('Flight time', dauer(u.t)) + zahl('Retries', u.tode) + '</dl>' + zielListe(aus.art) +
      (null0 ? bleibt(u, wartet) : '<div class="card st-safe"><h3>Yours to keep</h3><p>' + cr(u.cr, true) + ' credits' + (u.funde ? ' · ' + H.plural(u.funde, 'find', 'finds') : '') + '</p>' +
      '<p class="dim">Weapons, upgrades, attributes and credits are already in your campaign.</p></div>') + '</div><div class="st-foot">' + (wartet
        ? '<button class="btn pri big" data-act="endlosMit"' + (wunsch ? '' : ' disabled') + '>' + (wunsch ? 'Take keepsake' : 'Tap a keepsake first') + '</button>' +
          zwei('<button class="st-later" data-act="endlosOhne">No keepsake</button>', '<button class="st-later" data-act="endlosSpaeter">Choose later</button>')
        : btn('endlosNeu', aus.art, 'Another run ▸', 'pri big') + zwei(btn('nav', 'menu', 'Main menu'), btn('nav', 'werkstatt', 'Workshop'))) + '</div></div>';
  }
  /* Auswertung von null: was die Kampagne behält, was mit dem Lauf endet, und die Wahl des Andenkens */
  function bleibt(u, wartet) {
    const list = wartet ? SP.endlosAndenken() : [], stufe = function (k) { return SP.parseKey(k).lvl; }, max = wartet ? SP.dropMaxLvl(SP.endlosLauf('neu').c + 1) : 0;
    if (!list.some(function (x) { return x.key === wunsch; })) wunsch = null;
    list.sort(function (a, b) { return stufe(b.key) - stufe(a.key); });
    const w = list.filter(function (x) { return x.key === wunsch; })[0], edel = function (k) { return SP.parseKey(k).v > 0; };
    const minus = function (x) { return [stufe(x.als) < stufe(x.key) ? 'only at level ' + stufe(x.als) : '', edel(x.key) ? 'without refinement' : ''].filter(Boolean).join(' and '); };   // was dem Andenken unterwegs verloren geht, '' = nichts
    return '<div class="card st-safe"><h3>Yours to keep</h3><p>' + kamp(u.sold) + ' pay' + (u.meil ? ' · ' + kamp(u.meil) + ' from milestones' : '') + (u.rez ? ' · ' + H.plural(u.rez, 'recipe', 'recipes') : '') + '</p>' +
      (aus.mit ? '<p class="ok">Keepsake: ' + esc(waffe(aus.mit)) + ' is in campaign storage.</p>' : '') +
      '<p class="dim">This is already in your campaign. Ship, other weapons and run fund end with the run.' + (aus.meil ? ' Next milestone: stage ' + aus.meil + '.' : '') + '</p>' +
      (u.et < SP.ENDLOS_LAUF.andenkenAb ? '<p class="dim">You get a keepsake from ' + SP.ENDLOS_LAUF.andenkenAb + ' cleared stages on.</p>' : '') + '</div>' +
      (wartet ? '<div class="card el-wunsch"><h3>Choose keepsake</h3><p>One weapon may join the campaign, at level ' + max + ' at most. Installed upgrades come along' + (list.some(function (x) { return edel(x.key); }) ? ', refinement ends with the run' : '') + '.</p>' +
        '<div class="inv">' + list.map(function (x) {
          const p = SP.parseKey(x.key), d = SP.MODULES[p.id], ab = minus(x), tiefer = stufe(x.als) < p.lvl, on = x.key === wunsch;
          return '<button class="tile' + (on ? ' sel' : '') + '" style="--tint:' + esc(d.color) + ';--l:' + p.lvl + '" data-act="endlosWunsch" data-arg="' + esc(x.key) + '" aria-pressed="' + on + '" title="' + esc(waffe(x.key) + (ab ? ', arrives ' + ab + '' : '')) + '">' +
            '<canvas class="wicon" data-k="' + esc(x.key) + '" width="96" height="96"></canvas><span class="t-lv' + (p.lvl > 1 || p.v ? '' : ' eins') + '">' + H.stufe(p) + '</span>' + H.tname(d.name) +
            '<span class="t-up">' + UI.dock.upBadge(p) + '</span><span class="t-price el-stufe' + (ab ? ' tief' : '') + '">' + (tiefer ? 'becomes level ' + stufe(x.als) : ab ? 'no' + SP.vName(p.v) : 'Level ' + p.lvl) + '</span></button>';
        }).join('') + '</div><p class="el-gewaehlt' + (w && minus(w) ? ' warn' : '') + '" role="status">' +
        (!w ? 'Nothing chosen yet.' : esc(waffe(w.key)) + ' arrives ' + (minus(w) || 'unchanged') + '.') + '</p></div>' : '');
  }
  UI.views.endlos = function () {
    if (!aus && !SP.endlosAktiv() && !spaeter) aus = SP.endlosWartet();   // nach dem Neuladen: die Wahl des Andenkens steht noch aus
    return aus ? auswertung() : SP.endlosAktiv() ? station() : wahl();
  };
  UI.views.endlos.after = function (root) {
    UI.lager.icons(root);
    root.querySelectorAll('canvas[data-schiff]').forEach(function (c) { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); SP.drawShip(x, c.dataset.schiff, 60, 48, 2.2, 0.03); });
  };

  /* ---------- Hauptmenü ---------- */
  function menu() {
    const b = $('menu-endlos');
    if (!b || !SP.root) return;
    const frei = SP.endlosFrei(), l = SP.endlosOffen(), n = l.filter(function (x) { return x.art === 'neu'; })[0];
    b.disabled = !frei;
    b.innerHTML = 'Endless' + (!frei ? '<small>after mission ' + SP.ENDLOS.abC + '</small>' : n && n.zu ? '<small>Keepsake waiting</small>' : l.length > 1 ? '<small>Two runs to continue</small>' :
      l.length ? '<small>Continue run · stage ' + l[0].nr + '</small>' : '');
  }
  SP.on('save', menu);

  /* ---------- Flug ---------- */
  /* Kopfzeile im Flug: oben klein Etappe und Gefahr. Das Element entsteht beim ersten Flug. */
  function kopf(l, L) {
    const stage = $('stage');
    stage.classList.toggle('endlos', !!l);
    if (!l) return;
    let t = $('hud-endlos');
    if (!t) { t = document.createElement('div'); t.id = 'hud-endlos'; $('hud').appendChild(t); }
    t.textContent = 'Stage ' + L.endlos.nr + ' · Danger ' + gef(L.endlos.g) + (L.endlos.bed ? ' · Threat ' + L.endlos.bed : '');
  }
  /* Fliegt die anstehende Etappe des betretenen Laufs. */
  function flug() {
    const l = drin(), o = $('overlay');
    if (!l) return;
    const L = plan(l);
    o.className = ''; o.innerHTML = '';
    document.body.classList.remove('testing'); $('testpanel').classList.remove('open');
    UI.kasse(); H.screen('game'); SP.game.endlosStart(L, l); kopf(l, L);
  }
  /* Flug und Fenster davor beenden (sichert die Münzen, solange der Lauf noch betreten ist) */
  function raus() {
    const o = $('overlay');
    if (SP.game.S) SP.game.stop();
    o.className = ''; o.innerHTML = ''; kopf(null);
  }
  UI.onEndlosEnde = function (o) {
    const S = SP.game.S, r = o.r, l = drin();
    if (r.ok && r.best && l && !(rekord && rekord.id === l.id)) rekord = { id: l.id, vorher: r.vorher };
    if (r.ok && o.win) letzte = { id: l.id, nr: l.nr, art: 'etappe', earned: o.earned, zulage: o.zulage, praemie: o.praemie, found: o.found, meil: r.meil, sold: r.sold, ziel: r.ziel, bed: r.bed };
    else letzte = r.ok ? { id: l.id, nr: l.nr, art: 'tot', earned: o.earned, zulage: o.zulage, found: o.found, bed: r.bed } : null;
    kopf(null); UI.show('endlos');
    setTimeout(function () { if (S && SP.game.S === S) SP.game.stop(); }, 0);   // erst nach dem laufenden Bild
  };
  const pause = UI.onPause;
  UI.onPause = function (v) {
    const S = SP.game.S, E = S && S.endlos;
    if (!v || !E || E.frei) { pause(v); return; }
    const o = $('overlay');
    o.className = 'on';
    o.innerHTML = '<div class="box el-pause"><h2>Paused</h2><p class="dim">Stage ' + E.nr + ' · Danger ' + gef(E.g) + (E.bed ? ' · Threat ' + E.bed : '') + '</p>' + btn('resume', '', 'Resume', 'pri') + btn('options', '', 'Options') +
      btn('endlosStop', '', 'Pause run') + btn('endlosEnde', '', 'End run') +
      '<p class="dim">Pause run: the run rests and the stage starts over later. Credits and finds are kept' + (H.vonNull() ? ' in the run' : '') + '.</p>' + UI.zeichen.legende() + '</div>';
  };

  /* ---------- Aktionen ---------- */
  Object.assign(A, {
    endlosMenu: function () { spaeter = false; UI.show('endlos'); },
    /* Neuer Lauf der Art (ohne Angabe schiff): Etappe 1 beginnt sofort. Ein offener Lauf wird nach Rückfrage vorher beendet; sein
       Ertrag ist längst gebucht. Steht ihm ein Andenken zu, kommt erst dessen Wahl. */
    endlosNeu: function (art, el) {
      art = art || 'schiff';
      const alt = SP.endlosLauf(art);
      if (alt && !alt.zu && !sicher(el, 'End the open run? Tap again')) return;
      const r = SP.act.endlosStart(art, { ersetzen: true });
      if (!r.ok) {
        if (r.why === 'andenken') { letzte = null; aus = r.vorher || SP.endlosWartet(); spaeter = false; wunsch = null; }
        SP.audio.play('error'); toast(WARUM[r.why] || 'That isn\'t possible right now'); UI.show('endlos'); return;
      }
      aus = null; letzte = null;
      if (r.vorher) toast('Old run ended: ' + (r.vorher.et ? 'stage ' + r.vorher.et + ' cleared' : 'no stage cleared'));
      flug();
    },
    endlosFort: function (art) {
      const r = SP.act.endlosBetreten(art || 'schiff');
      if (!r.ok) { SP.audio.play('error'); toast(WARUM[r.why] || 'That isn\'t possible right now'); }
      UI.show('endlos');
    },
    endlosLos: function () { flug(); },
    /* Unterbrechen (Station oder Pause): der Lauf ruht; aus der Pause heraus beginnt die Etappe später neu */
    endlosStop: function () {
      const l = drin();
      raus(); SP.act.endlosVerlassen(); UI.show('menu');
      if (l) toast('Run paused – stage ' + l.nr + ' awaits');
    },
    endlosEnde: function (arg, el) {
      if (!sicher(el, 'Really end the run? Tap again')) return;
      raus();
      const r = SP.act.endlosEnde();
      letzte = null; aus = r.ok ? r : null; spaeter = false; wunsch = null;
      UI.show('endlos');
    },
    /* Andenken aus dem beendeten Lauf von null: antippen, mitnehmen, verzichten oder verschieben (die Wahl wartet dann) */
    endlosAuf: function () { spaeter = false; UI.show('endlos'); },
    endlosWunsch: function (k) { wunsch = wunsch === k ? null : k; UI.render(); },
    endlosMit: function () {
      if (!wunsch) return;
      const r = SP.act.endlosAndenken(wunsch);
      if (!r.ok) { SP.audio.play('error'); toast('That isn\'t possible right now'); return; }
      aus = Object.assign({}, aus, { andenken: false, mit: r.key }); wunsch = null;
      SP.audio.play('pickUp'); UI.render();
    },
    endlosOhne: function (arg, el) {
      if (!sicher(el, 'Really go without? Tap again')) return;
      if (SP.act.endlosAndenken(null).ok) aus = Object.assign({}, aus, { andenken: false });
      wunsch = null; UI.render();
    },
    endlosSpaeter: function () { spaeter = true; aus = null; wunsch = null; UI.show('menu'); toast('Your keepsake is waiting under "Endless"'); }
  });

  /* ---------- Einhängen in die übrigen Ansichten ---------- */
  const ziel = UI.zurueckName, show = UI.show, back = A.back, go = UI.goButton, start = A.start;
  function imLauf(v) { return !!SP.endlosAktiv() && (v === 'werkstatt' || v === 'hangar') && !UI.schiffe.offen(); }   // aus der Schiffsansicht der Werkstatt geht es erst ins Dock
  UI.zurueckName = function () { return imLauf(UI.view()) ? 'Station' : ziel(); };
  UI.show = function (v) {
    if (v !== 'endlos') aus = null;
    if (SP.root && SP.endlosAktiv() && DRIN.indexOf(v) < 0) SP.act.endlosVerlassen();   // Menü, Kampagne, Optionen: der Lauf ruht
    show(v); menu();
    UI.zurueckKnopf();
  };
  A.back = function () { if (imLauf(UI.view())) UI.show('endlos'); else back(); };
  /* Startknopf im Dock der Werkstatt: im Lauf die nächste Etappe statt der nächsten Mission */
  UI.goButton = function () {
    const l = drin();
    if (!l) return go();
    return '<button class="dock-go" data-act="endlosLos"><small>Endless</small>Stage ' + l.nr + ' ▸' + '</button>';
  };
  /* Ein Flug der Kampagne oder des Testgeländes: ohne Kopfzeile, ein betretener Lauf ruht */
  A.start = function (i) {
    kopf(null);
    if (SP.endlosAktiv()) SP.act.endlosVerlassen();
    start(i);
  };

  /* Was ein Import an offenen Läufen überschreibt (views.js), als Satz; '' = nichts. Derselbe Lauf im Text, mindestens so weit, zählt nicht. */
  UI.importVerlust = function (text) {
    let o = null;
    try { o = JSON.parse(text); } catch (e) { return ''; }
    const neu = o && o.endlos && o.endlos.lauf || {};
    const weg = SP.endlosOffen().filter(function (x) { const n = neu[x.art]; return !(n && n.id === SP.endlosLauf(x.art).id && n.nr >= x.nr); }).map(function (x) {
      return x.zu ? 'the keepsake of your last run from scratch' : 'stage ' + x.nr + (x.art === 'neu' ? ' from scratch' : ' with your ship');
    });
    return weg.length ? weg.join(' and ') + (weg.length > 1 ? ' will' : ' will') + ' be lost.' : '';
  };

  /* ---------- Entwicklerparameter ----------
     ?endlos=<art>:<nr>:<seed>[:<was>]   <art> = schiff | neu. Etappe <nr> eines Laufs mit dem Startwert <seed>; gespeichert wird nichts.
        C = Zahl der abgeschlossenen Missionen (mit ?done=…, js/dev.js; mindestens 3). Dazu wie beim Zeitraffer der Kampagne ?ship, ?mods,
        ?eq, …; neu fliegt ohne diese Angaben mit dem Startstand des Laufs (Vanguard, Energieblase), mit ihnen mit der angegebenen Ausrüstung.
        Mit ?ref=1 trägt das Schiff je Etappe die Veredelung der Referenz (SP.endlosReferenz, abgerundet) auf vier Waffen und vier Geräten:
        zuerst Panzerplatten und Schildgeräte, dann Kühler und Generatoren. Eigene Veredelung: ?mods=laser:7:0:0::12, ?gear=…
        ?bed=<Stufe> = Bedrohung (3.8) des Laufs, ohne Angabe 0.
        Mit ?sim=<sekunden> (dazu ?god=1, ?pilot=1|2): Zeitraffer eines freien Flugs, der nichts bucht; <nr> darf ein Bereich sein
        (1-15), die Etappen folgen dann aufeinander und das Schiff behält, was es fand. Der Seitentitel wird
        „ENDLOS [ { nr, g, thema, ende, over, t, kills, gegner, klein, geschosse, kampf, hp, cr, soll, hull }, … ]":
        gegner, klein, geschosse = Höchstwerte lebender Gegner, Kleinteile und Gegnergeschosse; kampf = Sekunden Bosskampf, hp = Leben des Bosses;
        cr = eingesammelt, soll = Münzanteil laut Plan; hull, voll = Hülle am Ende und am Anfang; v = Veredelung je Waffe und je Gerät (?ref=1). Mit ?bench=600:8 danach die Messung wie bei ?test=…
        Ohne ?sim ein Standbild, <was> = wahl (Lauf ruht) | station (Vorgabe) | tot (Schiff zerstört) | flug | pause | ende | werkstatt | haendler | hangar
     ?endlos=menu     nur das Hauptmenü mit dem Stand aus ?done=…      ?endlos=wahl   Wahl der Art ohne offenen Lauf */
  const q = new URLSearchParams(location.search), P = q.get('endlos');
  function wegBis(lauf, bis) { for (let n = 1; n < bis; n++) lauf.weg = lauf.weg.concat([SP.endlosWeg(SP.endlosPlan(lauf, n, 0))]).slice(-SP.ENDLOS.wegMax); return lauf; }
  /* Das Schiff trägt die Veredelung der Referenz für die Etappe nr (nur Messung, ?ref=1) */
  function tragen(art, c, nr) {
    const R = SP.endlosReferenz(art, c, nr), N = SP.ENDLOS.veredelung.referenz, s = SP.save, f = s.ships[s.ship].fit, vw = Math.floor(R.waffen.n), vg = Math.floor(R.geraete.n), l = [];
    let n = 0;
    s.slots = s.slots.map(function (k) { if (!k || n++ >= N.nWaffen) return k; const p = SP.parseKey(k), nk = SP.key(p.id, p.lvl, p.rate, p.crit, p.soll, vw, p.stell); s.inv[nk] = 9; return nk; });
    ['armor', 'shield', 'cooler', 'gen'].forEach(function (art) { f[art].forEach(function (k, i) { if (k) l.push([art, i]); }); });
    l.slice(0, N.nGeraete).forEach(function (x) { const p = SP.parseGear(f[x[0]][x[1]]), nk = SP.gearKey(p.id, p.lvl, vg); s.gear[nk] = 9; f[x[0]][x[1]] = nk; });
    return [vw, vg];
  }
  function dev() {
    const p = P.split(':'), ART = p[0] === 'neu' ? 'neu' : 'schiff', eigene = ['ship', 'mods', 'eq', 'gear'].some(function (k) { return q.has(k); }), seed = Math.floor(+p[2] || 0), nrs = (p[1] || '1').split('-').map(function (x) { return Math.max(1, Math.floor(+x) || 1); });
    const von = nrs[0], bis = Math.max(von, nrs[1] || von), was = p[3] || (q.get('sim') ? 'sim' : p[0] === ART ? 'station' : p[0]);
    const c = Math.max(SP.ENDLOS.abC, Math.min(SP.STUFE_MAX, Object.keys(SP.root.completed).length)), bed = Math.max(0, Math.floor(+q.get('bed') || 0));
    menu();
    if (was === 'menu') return;
    if (was === 'wahl' && p[0] !== ART) { UI.show('endlos'); return; }
    const neuStand = function () {   // betritt einen Lauf von null; gebucht und gespeichert wird nichts
      const roh = JSON.parse(SP.exportSave());
      SP.act.endlosStart('neu', { ersetzen: true });
      const l = SP.endlosLauf('neu');
      if (eigene) { delete roh.endlos; SP.act.endlosVerlassen(); l.stand = SP.normSave(roh); SP.act.endlosBetreten('neu'); }
      return l;
    };
    if (was === 'sim') {
      const von0 = ART === 'neu' ? neuStand() : null;
      const lauf = wegBis({ art: ART, seed: seed, c: c, weg: [], bed: bed }, von), rows = [], rund = function (v) { return Math.round(v * 10) / 10; };
      if (q.get('feld') !== '0') SP.gfx.fixed = [520, 900];
      SP.game.pilot(+q.get('pilot') || 0);
      if (!von0) SP.act.endlosStart(ART, { ersetzen: true });   // betreten, damit Veredelung wirkt; der Flug bleibt frei und bucht nichts
      for (let nr = von; nr <= bis; nr++) {
        const L = SP.endlosPlan(lauf, nr, 0), zufall = Math.random, v = q.get('ref') === '1' ? tragen(ART, c, nr) : undefined;
        if (von0) von0.sum.et = nr - 1;   // Freischaltung im Lauf: nach geschafften Etappen
        let res = null;
        SP.withRng((seed ^ Math.imul(nr, 0x9E3779B1)) >>> 0, function () {   // fester Zufall auch für den Flug: gleicher Aufruf, gleicher Titel
          Math.random = SP.rng;
          try { H.screen('game'); SP.game.endlosStart(L, null); res = SP.game.simulate(+q.get('sim'), +q.get('god') || 0); } finally { Math.random = zufall; }
        });
        const E = SP.game.S.endlos;
        rows.push({ nr: nr, g: E.g, thema: L.id, ende: E.boss ? L.boss : L.endlos.abschluss, over: res.over, t: rund(res.t), kills: res.kills, gegner: E.max.gegner, klein: E.max.klein, geschosse: E.max.geschosse,
          kampf: E.boss ? rund(E.kampf) : undefined, hp: E.boss ? E.bossHp : undefined, schwarm: E.max.schwarm, gm: E.max.n ? rund(E.max.summe / E.max.n) : 0, elite: E.sturm ? E.sturm.elite : 0, knalle: E.sturm ? E.sturm.ketten : 0, regeln: L.endlos.regeln.join(), cr: res.credits, soll: L.endlos.einnahme.muenzen, hull: res.hull, voll: Math.round(SP.game.S.st.hull), v: v });
        lauf.weg = lauf.weg.concat([SP.endlosWeg(L)]).slice(-SP.ENDLOS.wegMax);
      }
      document.title = 'ENDLOS ' + JSON.stringify(rows);
      if (q.get('bench')) { const b = q.get('bench').split(':'); document.title += ' BENCH ' + JSON.stringify(SP.game.fxBench(+b[0] || 300, +b[1] || 0)); }
      return;
    }
    /* Standbilder: ein echter Lauf im Speicher (nicht im Browser gespeichert), vorgespult bis zur Etappe */
    if (ART === 'neu' ? !neuStand() : !SP.act.endlosStart(ART, { ersetzen: true }).ok) { UI.show('endlos'); return; }
    const l = SP.endlosLauf(ART), n = von - 1, fund = [{ name: 'Laser 3', n: 1, pts: false, key: SP.key('laser', 3), type: 'weapon' }, { name: 'Fire Rate Upgrade', n: 2, pts: false }, { name: 'Hull', n: 2, pts: true }];
    l.seed = seed; l.nr = von; l.bed = bed; l.weg = wegBis({ art: ART, seed: seed, c: l.c, weg: [] }, von).weg;
    Object.assign(l.sum, { et: n, gef: n ? SP.endlosGefahr(ART, l.c, n) : 0, kills: 61 * n, pkt: 6100 * n, t: 74 * n, tode: Math.floor(n / 4), cr: 8200 * n, bosse: Math.floor(n / SP.ENDLOS.sektor), funde: 3 * n });
    if (ART === 'neu') {
      if (n >= 5) SP.root.endlos.meil.neu = 5;
      l.sum.sold = Math.min(n, SP.ENDLOS_LAUF.soldMax) * SP.endlosSold(l.c); l.sum.meil = n >= 5 ? SP.endlosMeilPraemie(l.c) : 0; l.sum.rez = Math.min(n, 3);
      if (!eigene) { SP.save.credits += 4200 * n; if (n) { SP.invAdd('laser', 3, 1); SP.invAdd('laser', Math.min(SP.WEAPON_MAX_LVL, n + 1), 1, 2, 1, undefined, 4); SP.invAdd('blase', 2, 1); } }
    }
    const Zi = SP.ENDLOS_LAUF.ziel, zu = SP.endlosZulage(ART, l.c, Math.max(1, n));
    if (ART === 'schiff') SP.fondsAendern(zu, 0);
    for (let i = Zi; i <= n; i += Zi) SP.endlosBest(ART).ziel[i] = { t: 71 * i, w: Math.floor(i / 5) };   // damit die Bestwerte zu sehen sind
    letzte = n ? { id: l.id, nr: von, art: 'etappe', earned: 6150, zulage: zu, praemie: 3400, found: fund, ziel: n % Zi ? null : { et: n, t: 69.4 * n, w: Math.floor(n / 4), vor: n > Zi ? { t: 71 * n, w: Math.floor(n / 5) } : null }, meil: n === 5 && ART === 'neu' ? [{ m: 5, cr: SP.endlosMeilPraemie(l.c), rezept: SP.recipeList()[0] }] : [], sold: SP.endlosSold(l.c), bed: [Math.max(0, bed - 1), bed] } : null;
    if (was === 'wahl') { SP.act.endlosVerlassen(); UI.show('endlos'); }
    else if (was === 'tot') { l.sum.tode++; l.hier = 1; letzte = { id: l.id, nr: von, art: 'tot', earned: 2350, zulage: Math.round(zu / 2), found: fund.slice(1), bed: [bed + 1, bed] }; UI.show('endlos'); }
    else if (was === 'flug' || was === 'pause') { flug(); SP.game.simulate(+q.get('sim') || 14, 1); if (was === 'pause') SP.game.setPaused(true); }
    else if (was === 'ende') { rekord = { id: l.id, vorher: { et: Math.max(0, n - 2), gef: n > 2 ? SP.endlosGefahr(ART, l.c, n - 2) : 0 } }; aus = SP.act.endlosEnde(ART); if (aus.andenken) wunsch = SP.endlosAndenken().filter(function (x) { return x.als !== x.key; }).map(function (x) { return x.key; })[0] || null; UI.show('endlos'); }
    else if (was === 'werkstatt' || was === 'hangar') UI.show(was);
    else if (was === 'haendler') { UI.show('werkstatt'); UI.wsTab('haendler'); }
    else UI.show('endlos');
  }
  if (P !== null) window.addEventListener('DOMContentLoaded', function () {
    SP.saveReadonly = true;
    window.setTimeout(function () { window.setTimeout(dev, 0); }, 0);   // nach main.js und nach ?done= aus js/dev.js
  });
})();
