/* Endlosmodus, Oberfläche (ENDLOS.md 7 und 8.1): Knopf im Hauptmenü, Wahl der Art, Zwischenstation mit Vorschau der nächsten
   Etappe, Kopfzeile und Pause im Flug, Auswertung. Spielbar ist die Art „Mit meinem Schiff"; „Von null" steht als gesperrte
   Karte da. Die Ansicht 'endlos' zeigt je nach Lage die Wahl der Art (kein Lauf betreten), die Station (Lauf betreten) oder die
   Auswertung (Lauf eben beendet). Sie liest nur den Laufstand (js/model/endlos.js) und geht deshalb auch nach dem Neuladen.
   Am Ende der Datei: Entwicklerparameter ?endlos=… */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, $ = H.$, btn = H.btn, cr = H.cr, esc = H.esc, num = H.num, toast = UI.toast;
  const ART = 'schiff';                               // die spielbare Art
  const DRIN = ['endlos', 'werkstatt', 'hangar'];     // Ansichten, in denen ein betretener Lauf betreten bleibt; jede andere unterbricht ihn
  const GELAENDE = { meteore: 'Meteoriten', plattform: 'Waffenplattform', gang: 'Gang', spiegel: 'Spiegel', sturm: 'Sonnensturm', nacht: 'Nacht', grenze: 'Dämmerungsgrenze', renner: 'Überholer', biss: 'Biss vom Rand', tor: 'Tore' };
  const ABSCHLUSS = { welle: 'Schlusswelle', gruppe: 'Panzer und Bollwerke' };
  const WARUM = { locked: 'Noch gesperrt', einsatz: 'Erst den Einsatz in der Kampagne beenden', none: 'Diesen Lauf gibt es nicht mehr', andenken: 'Erst das Andenken wählen' };
  const KAPSEL = '<svg class="el-kap" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c3.6 2.6 5.5 6 5.5 10.2v4.6L12 21.5l-5.5-4.2v-4.6C6.5 8.5 8.4 5.1 12 2.5z"/><circle cx="12" cy="11.5" r="2.4"/></svg>';

  let letzte = null;   // Bericht des letzten Flugs: { id, nr: Etappe, die jetzt ansteht, art: 'etappe' | 'kapsel', earned, praemie, found, meil }; null nach dem Neuladen
  let aus = null;      // Auswertung eines eben beendeten Laufs (SP.act.endlosEnde), solange die Ansicht sie zeigt
  let rekord = null;   // in dieser Sitzung aufgestellter Bestwert: { id: Lauf, vorher: { et, gef } }
  let planVon = '', planL = null;

  /* ---------- Bausteine ---------- */
  function gef(g) { return num(Math.round(g * 10) / 10, 1).replace(/,0$/, ''); }
  /* Gefahr als Zahl und als Zeichen: zehn Marken, ab Gefahr 10 alle gefüllt */
  function gefahr(g) {
    const n = Math.max(1, Math.min(10, Math.round(g)));
    let h = '<span class="el-gef" role="img" aria-label="Gefahr ' + gef(g) + ' von 10">';
    for (let i = 0; i < 10; i++) h += '<i class="' + (i < n ? 'on' : '') + '"></i>';
    return 'Gefahr <b>' + gef(g) + '</b> ' + h + '</span>';
  }
  function kapsel(n) { return '<span class="el-kapsel' + (n > 0 ? '' : ' leer') + '">' + KAPSEL + (n > 0 ? 'Rettungskapsel bereit' : 'Rettungskapsel verbraucht') + '</span>'; }
  function dauer(s) { const m = Math.floor(s / 60); return m ? m + ' min' : Math.floor(s) + ' s'; }
  function zwei(a, b) { return '<div class="el-zwei">' + a + b + '</div>'; }
  function plan(l) {   // Etappe, die im Lauf l ansteht (der Plan hängt nur vom Laufstand ab; hier nur gemerkt, um nicht bei jedem Zeichnen zu rechnen)
    const k = [l.id, l.nr, l.wahl, l.weg.length].join('|');
    if (k !== planVon) { planVon = k; planL = SP.endlosPlan(Object.assign({ art: ART }, l), l.nr, l.wahl || 0); }
    return planL;
  }
  function funde(list) {
    const pts = list.filter(function (f) { return f.pts; }).map(function (f) { return f.name + ' +' + f.n; });
    const dinge = list.filter(function (f) { return !f.pts; }), zeig = dinge.slice(0, 3).map(function (f) {
      return '<span class="st-find">' + (f.type === 'weapon' && f.key ? '<canvas class="wicon" data-k="' + esc(f.key) + '" width="96" height="96"></canvas>' : '') + '<b>' + esc(f.name) + (f.n > 1 ? ' ×' + f.n : '') + '</b></span>';
    });
    if (dinge.length > 3) zeig.push('<span class="st-find"><b>+' + (dinge.length - 3) + '</b></span>');
    return (zeig.length ? '<div class="st-finds">' + zeig.join('') + '</div>' : '') + (pts.length ? '<p class="dim el-kurz">Schiff verbessert: ' + esc(pts.join(', ')) + '</p>' : '');
  }
  /* Rückfrage am Knopf selbst: der erste Tipp fragt, der zweite (nicht im selben Atemzug) bestätigt */
  function sicher(el, text) {
    const now = Date.now(), t = el ? +el.dataset.sure || 0 : 1;
    if (el && !t) { el.dataset.sure = now; el.classList.add('danger'); el.textContent = text; return false; }
    return !el || now - t > 400;
  }

  /* ---------- Ansicht ---------- */
  function wahl() {
    const s = SP.root, d = SP.SHIPS[s.ship], l = SP.endlosLauf(ART), b = SP.endlosBest(ART), frei = SP.endlosFrei(), live = SP.runLive();
    const c = l ? l.c : Math.max(SP.ENDLOS.abC, Math.min(SP.LEVELS.length, Object.keys(s.completed).length));
    let k;
    if (!frei) k = '<p class="warn">Frei nach Mission ' + SP.ENDLOS.abC + '.</p>';
    else if (live >= 0) k = '<p class="warn">Erst den Einsatz in Mission ' + (live + 1) + ' beenden.</p>';
    else if (l) k = btn('endlosFort', '', 'Fortsetzen: Etappe ' + l.nr, 'pri big') + btn('endlosNeu', '', 'Neuer Lauf');
    else k = btn('endlosNeu', '', 'Los ▸', 'pri big');
    return '<div class="endlos el-wahl"><div class="card el-art" style="--tint:' + esc(d.color) + '">' +
      '<div class="el-kopf"><canvas class="el-schiff" data-schiff="' + esc(s.ship) + '" width="120" height="100"></canvas><div class="grow"><h3>Mit meinem Schiff</h3>' +
      '<p><b>' + d.name + '</b> · ' + (l ? 'Etappe ' + l.nr + ' wartet' : 'Start bei Gefahr ' + gef(SP.endlosGefahr(ART, c, 1))) + '</p></div></div>' +
      '<p>Du fliegst mit Schiff, Waffen und Kasse der Kampagne. Alles, was du findest, bleibt für immer.</p>' +
      '<p class="dim">' + (b && b.et ? 'Bestwert: Etappe ' + b.et + ' · Gefahr ' + gef(b.gef) : 'Noch kein Bestwert') + ' · eine Rettungskapsel je Lauf</p>' +
      '<div class="el-knoepfe">' + k + '</div></div>' +
      '<div class="card el-art locked"><div class="el-kopf"><div class="grow"><h3>Von null</h3></div><span class="lock">kommt bald</span></div>' +
      '<p>Startschiff, eine Energieblase, eigene Kasse. Rezepte und Sold bleiben dir.</p></div></div>';
  }
  function station() {
    const l = SP.endlosLauf(ART), L = plan(l), e = L.endlos, rep = letzte && letzte.id === l.id && letzte.nr === l.nr ? letzte : null, neu = SP.save.neu.length;
    const tot = rep && rep.art === 'kapsel', kopf = tot ? 'Schiff zerstört' : l.nr > 1 ? 'Etappe ' + (l.nr - 1) + ' geschafft' : 'Bereit zum Start';
    let dots = '<span class="st-dots" role="img" aria-label="Etappe ' + e.platz + ' von ' + SP.ENDLOS.sektor + ' im Sektor">';
    for (let i = 0; i < SP.ENDLOS.sektor; i++) dots += '<i class="' + (i < e.platz - 1 ? 'ok' : i === e.platz - 1 ? 'on' : '') + '"></i>';
    let safe;
    if (tot) safe = '<p class="warn">Die Rettungskapsel hat dich herausgeholt. Rüste auf und versuch es noch einmal.</p><p>' + cr(rep.earned) + ' eingesammelt, sie bleiben dir.</p>' + funde(rep.found);
    else if (rep) safe = '<p>' + cr(rep.earned) + ' eingesammelt · ' + cr(rep.praemie) + ' Prämie</p>' + funde(rep.found) +
      rep.meil.map(function (m) { return '<p class="ok el-kurz">Meilenstein ' + m.m + ': ' + cr(m.cr) + (m.rezept ? ' und ein Rezept' : '') + '</p>'; }).join('');
    else safe = '<p>Alle Credits und Funde gehören dir.' + (l.sum.et ? ' Bisher in diesem Lauf: ' + cr(l.sum.cr) + ' · ' + l.sum.kills + ' Abschüsse.' : '') + '</p>';
    const ende = e.abschluss === 'boss' ? 'Boss: ' + SP.BOSSES[L.boss].name : ABSCHLUSS[e.abschluss] || e.abschluss;
    return '<div class="station el-station" style="--tint:' + esc(L.tint) + '"><div class="st-body">' +
      '<p class="st-mission">Mit meinem Schiff · Sektor ' + e.sektor + ' ' + dots + '</span></p><h3 class="st-h' + (tot ? ' el-tot' : '') + '">' + kopf + '</h3>' +
      '<p class="el-lage">' + kapsel(l.kapsel) + '</p><div class="el-spalten">' +
      '<div class="card st-safe"><h3>Gesichert</h3>' + safe + '</div>' +
      '<div class="card st-next el-karte"><small class="el-vor">Nächste Etappe · ' + esc(e.rolle) + '</small><h3>Etappe ' + e.nr + ' · ' + L.name + '</h3>' +
      '<p class="el-zeile">' + gefahr(e.g) + '</p>' +
      '<dl class="el-daten"><div><dt>Gelände</dt><dd>' + (e.gelaende ? GELAENDE[e.gelaende] || esc(e.gelaende) : 'keines') + '</dd></div><div><dt>Abschluss</dt><dd>' + ende + '</dd></div>' +
      '<div><dt>Beute</dt><dd>Waffe bis Stufe ' + SP.dropMaxLvl(e.dropZeile) + '</dd></div><div><dt>Credits</dt><dd>rund ' + cr(e.einnahme.gesamt) + '</dd></div></dl></div></div>' + H.rawWarn() + '</div>' +
      '<div class="st-foot">' + zwei(btn('nav', 'werkstatt', 'Werkstatt' + (neu ? '<em class="st-neu">' + neu + ' neu</em>' : '')), btn('nav', 'hangar', 'Hangar')) +
      btn('endlosLos', '', (tot ? 'Noch einmal: Etappe ' : 'Los: Etappe ') + e.nr + ' ▸', 'pri big') +
      zwei('<button class="st-later" data-act="endlosStop">Unterbrechen</button>', '<button class="st-later" data-act="endlosEnde">Lauf beenden</button>') + '</div></div>';
  }
  function auswertung() {
    const u = aus.sum, b = aus.best, neu = rekord && rekord.id === aus.id, v = neu ? rekord.vorher : null;
    const zahl = function (name, wert) { return '<div><dt>' + name + '</dt><dd>' + wert + '</dd></div>'; };
    return '<div class="station el-aus"><div class="st-body"><p class="st-mission">Lauf beendet · Mit meinem Schiff</p>' +
      '<h3 class="st-h">' + (aus.et ? 'Etappe ' + aus.et + ' geschafft' : 'Keine Etappe geschafft') + '</h3>' +
      (aus.et ? '<p class="el-lage">' + gefahr(aus.gef) + '</p>' : '') +
      (neu ? '<p class="ok el-best">Neuer Bestwert' + (v && v.et ? ' – vorher Etappe ' + v.et + ' · Gefahr ' + gef(v.gef) : '') + '</p>'
           : b.et ? '<p class="dim el-best">Bestwert: Etappe ' + b.et + ' · Gefahr ' + gef(b.gef) + '</p>' : '') +
      '<dl class="el-zahlen">' + zahl('Punkte', SP.util.fmt(u.pkt)) + zahl('Abschüsse', SP.util.fmt(u.kills)) + zahl('Flugzeit', dauer(u.t)) + zahl('Bosse', u.bosse) + '</dl>' +
      '<div class="card st-safe"><h3>Das bleibt dir</h3><p>' + cr(u.cr, true) + ' Credits' + (u.funde ? ' · ' + H.plural(u.funde, 'Fund', 'Funde') : '') + '</p>' +
      '<p class="dim">Waffen, Upgrades, Attribute und Credits liegen schon in deiner Kampagne.</p></div></div>' +
      '<div class="st-foot">' + btn('endlosNeu', '', 'Noch ein Lauf ▸', 'pri big') + zwei(btn('nav', 'kampagne', 'Kampagne'), btn('nav', 'werkstatt', 'Werkstatt')) + '</div></div>';
  }
  UI.views.endlos = function () { return aus ? auswertung() : SP.endlosAktiv() === ART ? station() : wahl(); };
  UI.views.endlos.after = function (root) {
    UI.lager.icons(root);
    root.querySelectorAll('canvas[data-schiff]').forEach(function (c) { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); SP.drawShip(x, c.dataset.schiff, 60, 48, 2.2, 0.03); });
  };

  /* ---------- Hauptmenü ---------- */
  function menu() {
    const b = $('menu-endlos');
    if (!b || !SP.root) return;
    const frei = SP.endlosFrei(), l = SP.endlosLauf(ART);
    b.disabled = !frei;
    b.innerHTML = 'Endlos' + (!frei ? '<small>nach Mission ' + SP.ENDLOS.abC + '</small>' : l ? '<small>Etappe ' + l.nr + ' wartet</small>' : '');
  }
  SP.on('save', menu);

  /* ---------- Flug ---------- */
  /* Kopfzeile im Flug: oben klein Etappe und Gefahr, das Kapselzeichen neben der Hülle. Die Elemente entstehen beim ersten Flug. */
  function kopf(l, L) {
    const stage = $('stage');
    stage.classList.toggle('endlos', !!l);
    if (!l) return;
    let t = $('hud-endlos'), k = $('hud-kapsel');
    if (!t) { t = document.createElement('div'); t.id = 'hud-endlos'; $('hud').appendChild(t); }
    if (!k) { k = document.createElement('b'); k.id = 'hud-kapsel'; k.innerHTML = KAPSEL; document.querySelector('#hud .hb.hull').appendChild(k); }
    t.textContent = 'Etappe ' + L.endlos.nr + ' · Gefahr ' + gef(L.endlos.g);
    k.classList.toggle('leer', !(l.kapsel > 0)); k.title = l.kapsel > 0 ? 'Rettungskapsel bereit' : 'Rettungskapsel verbraucht';
  }
  /* Fliegt die anstehende Etappe des betretenen Laufs. */
  function flug() {
    if (SP.endlosAktiv() !== ART) return;
    const l = SP.endlosLauf(ART), L = plan(l), o = $('overlay');
    o.className = ''; o.innerHTML = '';
    document.body.classList.remove('testing'); $('testpanel').classList.remove('open');
    H.screen('game'); SP.game.endlosStart(L, l); kopf(l, L);
  }
  /* Flug und Fenster davor beenden (sichert die Münzen, solange der Lauf noch betreten ist) */
  function raus() {
    const o = $('overlay');
    if (SP.game.S) SP.game.stop();
    o.className = ''; o.innerHTML = ''; kopf(null);
  }
  UI.onEndlosEnde = function (o) {
    const S = SP.game.S, r = o.r, l = SP.endlosLauf(ART);
    if (r.ok && r.best && l && !(rekord && rekord.id === l.id)) rekord = { id: l.id, vorher: r.vorher };
    if (r.ok && o.win) letzte = { id: l.id, nr: l.nr, art: 'etappe', earned: o.earned, praemie: o.praemie, found: o.found, meil: r.meil };
    else if (r.ok && r.kapsel) letzte = { id: l.id, nr: l.nr, art: 'kapsel', earned: o.earned, found: o.found };
    else { letzte = null; aus = r.ok ? r.ende : null; }
    kopf(null); UI.show('endlos');
    setTimeout(function () { if (S && SP.game.S === S) SP.game.stop(); }, 0);   // erst nach dem laufenden Bild
  };
  const pause = UI.onPause;
  UI.onPause = function (v) {
    const S = SP.game.S, E = S && S.endlos;
    if (!v || !E || E.frei) { pause(v); return; }
    const o = $('overlay');
    o.className = 'on';
    o.innerHTML = '<div class="box el-pause"><h2>Pause</h2><p class="dim">Etappe ' + E.nr + ' · Gefahr ' + gef(E.g) + '</p>' + btn('resume', '', 'Weiter', 'pri') + btn('options', '', 'Optionen') +
      btn('endlosStop', '', 'Unterbrechen') + btn('endlosEnde', '', 'Lauf beenden') +
      '<p class="dim">Unterbrechen: Der Lauf ruht, die Etappe beginnt später neu. Credits und Funde bleiben.</p>' + UI.zeichen.legende() + '</div>';
  };

  /* ---------- Aktionen ---------- */
  Object.assign(A, {
    endlosMenu: function () { UI.show('endlos'); },
    /* Neuer Lauf: Etappe 1 beginnt sofort. Ein offener Lauf wird nach Rückfrage vorher beendet; sein Ertrag ist längst gebucht. */
    endlosNeu: function (arg, el) {
      const alt = SP.endlosLauf(ART);
      if (alt && !sicher(el, 'Offenen Lauf beenden? Nochmal tippen')) return;
      const r = SP.act.endlosStart(ART, { ersetzen: true });
      if (!r.ok) { SP.audio.play('error'); toast(WARUM[r.why] || 'Das geht gerade nicht'); UI.render(); return; }
      aus = null; letzte = null;
      if (r.vorher) toast('Alter Lauf beendet: ' + (r.vorher.et ? 'Etappe ' + r.vorher.et + ' geschafft' : 'keine Etappe geschafft'));
      flug();
    },
    endlosFort: function () {
      const r = SP.act.endlosBetreten(ART);
      if (!r.ok) { SP.audio.play('error'); toast(WARUM[r.why] || 'Das geht gerade nicht'); }
      UI.show('endlos');
    },
    endlosLos: function () { flug(); },
    /* Unterbrechen (Station oder Pause): der Lauf ruht; aus der Pause heraus beginnt die Etappe später neu */
    endlosStop: function () {
      const l = SP.endlosLauf(ART);
      raus(); SP.act.endlosVerlassen(); UI.show('menu');
      if (l) toast('Lauf ruht – Etappe ' + l.nr + ' wartet');
    },
    endlosEnde: function (arg, el) {
      if (!sicher(el, 'Lauf wirklich beenden? Nochmal tippen')) return;
      raus();
      const r = SP.act.endlosEnde(ART);
      letzte = null; aus = r.ok ? r : null;
      UI.show('endlos');
    }
  });

  /* ---------- Einhängen in die übrigen Ansichten ---------- */
  const show = UI.show, back = A.back, go = UI.goButton, start = A.start;
  function imLauf(v) { return SP.endlosAktiv() === ART && (v === 'werkstatt' || v === 'hangar'); }
  UI.show = function (v) {
    if (v !== 'endlos') aus = null;
    if (SP.root && SP.endlosAktiv() && DRIN.indexOf(v) < 0) SP.act.endlosVerlassen();   // Menü, Kampagne, Optionen: der Lauf ruht
    show(v); menu();
    if (imLauf(v)) document.querySelector('#scr-panel [data-act="back"]').textContent = '‹ Station';
  };
  A.back = function () { if (imLauf(UI.view())) UI.show('endlos'); else back(); };
  /* Startknopf im Dock der Werkstatt: im Lauf die nächste Etappe statt der nächsten Mission */
  UI.goButton = function () {
    if (SP.endlosAktiv() !== ART) return go();
    return '<button class="dock-go" data-act="endlosLos"><small>Endlos</small>Etappe ' + SP.endlosLauf(ART).nr + ' ▸' + (H.rawWarn() ? '<small class="nurroh">schießt nicht</small>' : '') + '</button>';
  };
  /* Ein Flug der Kampagne oder des Testgeländes: ohne Kopfzeile, ein betretener Lauf ruht */
  A.start = function (i) {
    kopf(null);
    if (SP.endlosAktiv()) SP.act.endlosVerlassen();
    start(i);
  };

  /* ---------- Entwicklerparameter ----------
     ?endlos=schiff:<nr>:<seed>[:<was>]   Etappe <nr> eines Laufs mit dem Startwert <seed>; gespeichert wird nichts. C = Zahl der
        abgeschlossenen Missionen (mit ?done=…, js/dev.js; mindestens 3). Dazu wie beim Zeitraffer der Kampagne ?ship, ?mods, ?eq, …
        Mit ?ref=1 trägt das Schiff je Etappe die Veredelung der Referenz (SP.endlosReferenz, abgerundet) auf vier Waffen und vier Geräten:
        zuerst Panzerplatten und Schildgeräte, dann Kühler und Generatoren. Eigene Veredelung: ?mods=laser:7:0:0::12, ?gear=…
        Mit ?sim=<sekunden> (dazu ?god=1, ?pilot=1|2): Zeitraffer eines freien Flugs, der nichts bucht; <nr> darf ein Bereich sein
        (1-15), die Etappen folgen dann aufeinander und das Schiff behält, was es fand. Der Seitentitel wird
        „ENDLOS [ { nr, g, thema, ende, over, t, kills, gegner, klein, geschosse, kampf, hp, cr, soll, hull }, … ]":
        gegner, klein, geschosse = Höchstwerte lebender Gegner, Kleinteile und Gegnergeschosse; kampf = Sekunden Bosskampf, hp = Leben des Bosses;
        cr = eingesammelt, soll = Münzanteil laut Plan; hull, voll = Hülle am Ende und am Anfang; v = Veredelung je Waffe und je Gerät (?ref=1). Mit ?bench=600:8 danach die Messung wie bei ?test=…
        Ohne ?sim ein Standbild, <was> = wahl (Lauf ruht) | station (Vorgabe) | kapsel | flug | pause | ende
     ?endlos=menu     nur das Hauptmenü mit dem Stand aus ?done=…      ?endlos=wahl   Wahl der Art ohne offenen Lauf */
  const q = new URLSearchParams(location.search), P = q.get('endlos');
  function wegBis(lauf, bis) { for (let n = 1; n < bis; n++) lauf.weg = lauf.weg.concat([SP.endlosWeg(SP.endlosPlan(lauf, n, 0))]).slice(-SP.ENDLOS.wegMax); return lauf; }
  /* Das Schiff trägt die Veredelung der Referenz für die Etappe nr (nur Messung, ?ref=1) */
  function tragen(c, nr) {
    const R = SP.endlosReferenz(ART, c, nr), N = SP.ENDLOS.veredelung.referenz, s = SP.save, f = s.ships[s.ship].fit, vw = Math.floor(R.waffen.n), vg = Math.floor(R.geraete.n), l = [];
    let n = 0;
    s.slots = s.slots.map(function (k) { if (!k || n++ >= N.nWaffen) return k; const p = SP.parseKey(k), nk = SP.key(p.id, p.lvl, p.rate, p.crit, p.soll, vw); s.inv[nk] = 9; return nk; });
    ['armor', 'shield', 'cooler', 'gen'].forEach(function (art) { f[art].forEach(function (k, i) { if (k) l.push([art, i]); }); });
    l.slice(0, N.nGeraete).forEach(function (x) { const p = SP.parseGear(f[x[0]][x[1]]), nk = SP.gearKey(p.id, p.lvl, vg); s.gear[nk] = 9; f[x[0]][x[1]] = nk; });
    return [vw, vg];
  }
  function dev() {
    const p = P.split(':'), seed = Math.floor(+p[2] || 0), nrs = (p[1] || '1').split('-').map(function (x) { return Math.max(1, Math.floor(+x) || 1); });
    const von = nrs[0], bis = Math.max(von, nrs[1] || von), was = p[3] || (q.get('sim') ? 'sim' : p[0] === ART ? 'station' : p[0]);
    const c = Math.max(SP.ENDLOS.abC, Math.min(SP.LEVELS.length, Object.keys(SP.root.completed).length));
    menu();
    if (was === 'menu') return;
    if (was === 'wahl' && p[0] !== ART) { UI.show('endlos'); return; }
    if (was === 'sim') {
      const lauf = wegBis({ art: ART, seed: seed, c: c, weg: [] }, von), rows = [], rund = function (v) { return Math.round(v * 10) / 10; };
      if (q.get('feld') !== '0') SP.gfx.fixed = [520, 900];
      SP.game.pilot(+q.get('pilot') || 0);
      SP.act.endlosStart(ART, { ersetzen: true });   // betreten, damit Veredelung wirkt; der Flug bleibt frei und bucht nichts
      for (let nr = von; nr <= bis; nr++) {
        const L = SP.endlosPlan(lauf, nr, 0), zufall = Math.random, v = q.get('ref') === '1' ? tragen(c, nr) : undefined;
        let res = null;
        SP.withRng((seed ^ Math.imul(nr, 0x9E3779B1)) >>> 0, function () {   // fester Zufall auch für den Flug: gleicher Aufruf, gleicher Titel
          Math.random = SP.rng;
          try { H.screen('game'); SP.game.endlosStart(L, null); res = SP.game.simulate(+q.get('sim'), +q.get('god') || 0); } finally { Math.random = zufall; }
        });
        const E = SP.game.S.endlos;
        rows.push({ nr: nr, g: E.g, thema: L.id, ende: E.boss ? L.boss : L.endlos.abschluss, over: res.over, t: rund(res.t), kills: res.kills, gegner: E.max.gegner, klein: E.max.klein, geschosse: E.max.geschosse,
          kampf: E.boss ? rund(E.kampf) : undefined, hp: E.boss ? E.bossHp : undefined, cr: res.credits, soll: L.endlos.einnahme.muenzen, hull: res.hull, voll: Math.round(SP.game.S.st.hull), v: v });
        lauf.weg = lauf.weg.concat([SP.endlosWeg(L)]).slice(-SP.ENDLOS.wegMax);
      }
      document.title = 'ENDLOS ' + JSON.stringify(rows);
      if (q.get('bench')) { const b = q.get('bench').split(':'); document.title += ' BENCH ' + JSON.stringify(SP.game.fxBench(+b[0] || 300, +b[1] || 0)); }
      return;
    }
    /* Standbilder: ein echter Lauf im Speicher (nicht im Browser gespeichert), vorgespult bis zur Etappe */
    const r = SP.act.endlosStart(ART, { ersetzen: true });
    if (!r.ok) { UI.show('endlos'); return; }
    const l = SP.endlosLauf(ART), n = von - 1, fund = [{ name: 'Laser 3', n: 1, pts: false, key: SP.key('laser', 3), type: 'weapon' }, { name: 'Feuerrate-Upgrade', n: 2, pts: false }, { name: 'Hülle', n: 2, pts: true }];
    l.seed = seed; l.nr = von; l.weg = wegBis({ art: ART, seed: seed, c: l.c, weg: [] }, von).weg;
    Object.assign(l.sum, { et: n, gef: n ? SP.endlosGefahr(ART, l.c, n) : 0, kills: 61 * n, pkt: 6100 * n, t: 74 * n, cr: 8200 * n, bosse: Math.floor(n / SP.ENDLOS.sektor), funde: 3 * n });
    letzte = n ? { id: l.id, nr: von, art: 'etappe', earned: 6150, praemie: 3400, found: fund, meil: [] } : null;
    if (was === 'wahl') { SP.act.endlosVerlassen(); UI.show('endlos'); }
    else if (was === 'kapsel') { l.kapsel = 0; letzte = { id: l.id, nr: von, art: 'kapsel', earned: 2350, found: fund.slice(1) }; UI.show('endlos'); }
    else if (was === 'flug' || was === 'pause') { flug(); SP.game.simulate(+q.get('sim') || 14, 1); if (was === 'pause') SP.game.setPaused(true); }
    else if (was === 'ende') { rekord = { id: l.id, vorher: { et: Math.max(0, n - 2), gef: n > 2 ? SP.endlosGefahr(ART, l.c, n - 2) : 0 } }; aus = SP.act.endlosEnde(ART); UI.show('endlos'); }
    else UI.show('endlos');
  }
  if (P !== null) window.addEventListener('DOMContentLoaded', function () {
    SP.saveReadonly = true;
    window.setTimeout(function () { window.setTimeout(dev, 0); }, 0);   // nach main.js und nach ?done= aus js/dev.js
  });
})();
