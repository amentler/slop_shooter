/* Ergebnisblatt der Werkstatt (SP.ui.fit): zeigt eine eben gebaute Waffe und baut sie von dort ein – ohne Umweg über das
   Lager. Dasselbe Blatt fragt beim Einbauen aus dem Lager nach dem Platz, wenn alle Fassungen belegt sind.
   Zu diesem Zeitpunkt ist alles schon gespeichert (js/model/einbau.js): Schließen, Reiterwechsel oder Verlassen der Seite
   lassen die Waffe im Lager (vorn, Marke „Neu") bzw. in ihrer Fassung. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, D = UI.dock, A = UI.actions;
  const btn = H.btn, num = H.num, esc = H.esc, toast = UI.toast;
  const F = UI.fit = {};
  /* Zustand: key = Waffe · kind = 'level' | 'fusion' (selbst kombiniert) | 'build' (vom Händler gebaut) | 'wahl' (aus dem Lager)
     · fresh = Rezept eben entdeckt · slot = Fassung, in der sie schon sitzt, sonst −1 · was = Waffe, die dort vorher steckte ·
     leer = Fassungen, die beim Bauen leer wurden · fremd = dasselbe bei geparkten Schiffen [{ ship, slots }] · from = 'bank' | 'lager' | 'haendler' · parts = die beiden Zutaten */
  let S = null, anim = false;
  /* Letzter Einbau, solange seine Rücknahme angeboten wird: { key, slot, was, sheet = Blatt davor } */
  let last = null;

  function name(k) { const p = SP.parseKey(k); return SP.MODULES[p.id].name.replace(/\u00ad/g, '') + ' ' + p.lvl; }
  function shyName(k) { const p = SP.parseKey(k); return H.shy(SP.MODULES[p.id].name) + ' ' + p.lvl; }
  function place(i) { return i === SP.CO_SLOT ? 'Kanzel' : 'Fassung ' + D.label(i); }
  function icon(k) { return '<canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas>'; }
  /* Schaden je Sekunde und Hitze der Waffe k in der Fassung i, mit Platzbonus, Co-Pilot und Waffenkühler (wie in der Bucht). */
  function values(k, i) {
    if (!k) return { dps: 0, heat: 0 };
    const id = SP.save.ship, st = SP.shipStats(id), w = SP.buildWeapon(k, st);
    if (!(i >= 0)) return { dps: w.dps, heat: w.heat };
    return { dps: w.dps * (i === SP.CO_SLOT ? st.coDmg || 1 : SP.mountDmg(SP.mountAt(id, i), w)), heat: w.heat * (1 - SP.wcoolCut(SP.wcoolOf(id)[i])) };
  }
  function step(label, a, b, up, d, unit) {   // „Schaden/s 43 → 55", grün = besser, orange = schlechter
    const x = num(a, d), y = num(b, d);
    return '<span class="fit-v">' + label + ' ' + x + ' → <b class="' + (x === y ? '' : (b > a) === up ? 'ok' : 'warn') + '">' + y + '</b>' + (unit || '') + '</span>';
  }
  /* Vergleich in derselben Fassung: Pfeile, die Zahlen dazu stehen unter „Details" */
  function change(from, to, i) {
    const a = values(from, i), b = values(to, i);
    return '<span class="arrs">' + H.arrow('Wucht', a.dps, b.dps, true) + H.arrow('Hitze', a.heat, b.heat, false) + '</span><span class="d-only">' + step('Schaden/s', a.dps, b.dps, true) + step('Hitze', a.heat, b.heat, false, 1) + '</span>';
  }

  F.state = function () { return S; };
  F.show = function (o) { S = Object.assign({ kind: 'wahl', fresh: false, slot: -1, was: null, leer: [], fremd: [], from: 'lager', parts: null }, o); anim = S.kind !== 'wahl'; UI.ws.uncombine(); };
  F.close = function () { S = null; };
  /* Vor dem Zeichnen: Waffe weg oder nicht mehr dort, wo sie saß */
  F.tidy = function () {
    if (S && SP.invCount(S.key) < 1) S = null;
    if (S && S.slot >= 0 && SP.save.slots[S.slot] !== S.key) S.slot = -1;
    if (S && S.slot < 0 && SP.freeCount(S.key) < 1) S = null;
  };

  /* Eine Fassung als Ziel: Nummer, Waffe darin, Schaden und Hitze alt → neu. Ein Tipp baut ein bzw. tauscht. */
  function target(p) {
    const d = p.k && SP.MODULES[SP.parseKey(p.k).id];
    return '<button class="fit-s' + (p.k ? ' full' : '') + '" style="--tint:' + esc(d ? d.color : '#4dd8ff') + '" data-act="fitInto" data-arg="' + p.slot + '"' + (p.why ? ' disabled' : '') +
      ' aria-label="' + esc(place(p.slot) + ', ' + (p.k ? name(p.k) + ' – austauschen' : 'leer – einbauen')) + '"><i class="nr">' + (p.slot === SP.CO_SLOT ? 'Co' : D.label(p.slot)) + '</i>' +
      (p.k ? icon(p.k) : '<b class="plus">+</b>') + '<span class="fit-t"><b>' + (p.k ? shyName(p.k) : 'leer') + '</b>' +
      (p.why ? '<span class="fit-v">' + (D.WHY[p.why] || 'passt nicht') + '</span>' : p.k ? change(p.k, S.key, p.slot) : '') + '</span></button>';
  }
  F.html = function () {
    if (!S) return '';
    const p = SP.parseKey(S.key), d = SP.MODULES[p.id], sits = S.slot >= 0, v = values(S.key, S.slot), line = H.weaponLine(S.key).split(' · ');
    const head = S.fresh ? 'Neu entdeckt' : S.kind === 'level' ? 'Eine Stufe höher' : S.kind === 'wahl' ? 'Einbauen' : 'Gebaut';
    const cls = anim ? ' neu' : ''; anim = false;
    UI.sheet.at('fit|' + S.key);
    let h = '<section class="fit' + UI.sheet.cls() + cls + (S.fresh ? ' fresh' : '') + (S.kind === 'wahl' ? '' : ' gross') + '" role="dialog" aria-label="' + esc(head + ': ' + name(S.key)) + '" style="--tint:' + esc(d.color) + '">' +
      '<button class="x" data-act="fitStore" aria-label="Schließen">✕</button><div class="w-top">' + H.peek(S.key) + '<div class="grow"><small class="fit-k">' + head + '</small>' +
      '<h3>' + H.shy(d.name) + (p.lvl > 1 ? ' <span class="lv">Stufe ' + p.lvl + '</span>' : '') + '</h3>' + H.bars(S.key) + '</div></div>' + (S.parts ? H.traitNews(S.parts, S.key) : '') + H.traitList(S.key) +
      '<p class="fit-e d-only">Schaden/s ' + num(v.dps) + ' · Hitze ' + num(v.heat, 1) + '/s · ' + [line[0]].concat(line.slice(1).filter(function (x) { return !/^(Schaden|DPS|Hitze) |\d\/s$/.test(x) || /^Brand/.test(x); })).join(' · ') + '</p>';
    const more = btn('fitMore', '', 'Weiter kombinieren'), undo = (S.parts && SP.undoKind() === 'craft') || (last && last.slot === S.slot && last.key === S.key && SP.undoKind() === 'install') ? btn('fitUndo', '', 'Rückgängig') : '';
    if (S.parts && (S.uses || S.parts).some(function (k) { const q = SP.parseKey(k); return q.rate + q.crit > 0; })) h += '<p class="fit-n">Upgrades der Zutaten liegen im Lager.</p>';
    if (S.fresh) h += '<div class="fit-r"><span>Ab jetzt beim Händler.</span>' + btn('fitRecipe', '', 'Zum Rezept') + '</div>';
    S.fremd.forEach(function (x) {
      const order = SP.mountOrder(x.ship), at = x.slots.map(function (i) { return i === SP.CO_SLOT ? 'Kanzel' : 'Fassung ' + (order[i] + 1); });
      h += '<p class="fit-n">' + SP.SHIPS[x.ship].name + ' hatte eine Zutat eingebaut: ' + at.join(', ') + (at.length > 1 ? ' sind' : ' ist') + ' dort jetzt leer.</p>';
    });
    if (sits) {
      h += '<div class="fit-b"><p class="fit-m"><b class="ok">✓ Eingebaut in ' + place(S.slot) + '</b>' + (S.leer.length ? ' <span class="warn">' + S.leer.map(place).join(', ') + (S.leer.length > 1 ? ' sind' : ' ist') + ' jetzt leer.</span>' : '') + '</p>' +
        (S.was ? '<p class="fit-c">' + change(S.was, S.key, S.slot) + '</p>' : '') + '</div>' +
        '<div class="fit-a">' + btn('fitDone', '', 'Fertig', 'pri big1') + more + undo + '</div>';
    } else {
      const pre = SP.fitDefault(S.key), list = SP.fitPlaces(S.key).filter(function (q) { return q.k !== S.key; }), rest = list.filter(function (q) { return q.slot !== pre; }), open = list.some(function (q) { return !q.why; });
      h += '<div class="fit-b"><p class="fit-m">' + (pre >= 0 ? (rest.length ? 'Oder in eine andere Fassung:' : '') : open ? 'Gegen welche tauschen?' : 'Dieses Schiff hat dafür keine passende Fassung.') + '</p>' +
        '<div class="fit-g">' + rest.map(target).join('') + '</div></div>' +
        '<div class="fit-a">' + (pre >= 0 ? btn('fitInto', pre, 'Einbauen · ' + place(pre), 'pri big1') : '') + (S.kind === 'wahl' ? btn('fitStore', '', 'Abbrechen') : more + btn('fitStore', '', 'Ins Lager') + undo) + '</div>';
    }
    h += UI.sheet.foot(false);
    return h + '</section>';
  };
  /* Zeile im Detailblatt der eben eingebauten Waffe: was geschah, und der Weg zurück. */
  F.undoRow = function (slot) {
    if (!last || last.slot !== slot || SP.undoKind() !== 'install' || SP.save.slots[slot] !== last.key) return '';
    return '<div class="fit-u"><span><b class="ok">✓ Eingebaut</b>' + (last.was ? ' · ' + name(last.was) + ' liegt im Lager' : '') + '</span>' + btn('fitUndo', '', 'Rückgängig') + '</div>';
  };
  /* Baut k ein (Fassung i oder die Vorauswahl) und zeigt sie danach am Schiff: ihr Blatt ist offen, dort geht es mit dem
     Aufwerten weiter. */
  /* Offen ist der Händler samt Werkbank: dort bleibt der Spieler, statt ans Schiff geführt zu werden */
  function bleibt() { return UI.ws.mode() !== 'wide' && UI.ws.tab() === 'haendler'; }
  F.install = function (k, i) {
    const r = SP.act.install(k, i);
    if (!r.ok) {
      if (r.why === 'full' && SP.freeCount(k) > 0) { F.show({ key: k }); UI.render(); return; }
      toast(D.WHY[r.why] || 'Kein freies Exemplar dieser Waffe'); SP.audio.play('error');
      return;
    }
    last = { key: k, slot: r.slot, was: r.was, sheet: S };
    S = bleibt() && S && S.kind !== 'wahl' ? Object.assign({}, S, { slot: r.slot, was: r.was, leer: [], fremd: [] }) : null;
    SP.audio.play('equip');
    if (!bleibt()) UI.ws.pickSlot(r.slot);
    else if (!S) toast('Eingebaut in ' + place(r.slot) + (r.was ? ' – ' + name(r.was) + ' liegt im Lager' : ''));
  };

  Object.assign(A, {
    fitInto: function (i) { if (S) F.install(S.key, +i); },
    fitDone: function () { const i = S ? S.slot : -1; S = null; if (!bleibt()) UI.ws.pickSlot(i); UI.render(); },
    fitStore: function () {
      const s = S; S = null;
      if (s && s.slot < 0 && s.kind !== 'wahl') toast(name(s.key) + ' liegt vorn im Lager');
      UI.render();
    },
    /* Weiter kombinieren: an der Werkbank liegt das Ergebnis als erste Zutat auf, im Lager wartet es auf die zweite. */
    fitMore: function () {
      const s = S; S = null;
      if (!s) return;
      if (s.from === 'bank') UI.bench.put(s.key, 'a'); else UI.ws.combine(s.key, s.slot);
    },
    /* Frisch entdeckt: zeigt das Rezept beim Händler; die gebaute Waffe bleibt, wo sie ist. */
    fitRecipe: function () { if (S) UI.bench.showRecipe(SP.parseKey(S.key).id); },
    fitUndo: function () {
      const kind = SP.undoKind(), s = S, l = last;
      if (!SP.act.undo().ok) { toast('Das lässt sich nicht mehr zurücknehmen'); SP.audio.play('error'); return; }
      SP.audio.play('remove');
      last = null;
      if (kind === 'install' && l) {
        toast('Einbau zurückgenommen');
        S = l.sheet && SP.freeCount(l.sheet.key) > 0 && l.sheet.slot < 0 ? l.sheet : null;
        UI.ws.select(S ? null : 'w|' + l.key);
      } else {
        toast('Zurückgenommen – beide Zutaten sind wieder da');
        S = null;
        if (s && s.parts && s.from === 'bank') UI.bench.set(s.parts[0], s.parts[1]);
        else if (s && s.parts) UI.ws.select('w|' + s.parts[0]);
      }
    }
  });
})();
