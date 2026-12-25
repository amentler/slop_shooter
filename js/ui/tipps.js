/* Tipps und geführte erste Fusion in der Werkstatt (Regeln und Merker: js/model/tipps.js). Beides steht in einer ruhigen Zeile
   zwischen Schiffsbucht und Lager (#tipp): im Fluss der Seite, also ohne die Anzeigen für Hitze und Energie, ein Blatt oder
   den Daumenbereich zu verdecken. Worum es geht, trägt am Ort einen hellen Rahmen (Attribut data-fuehr, css/tipps.css); alles
   andere bleibt bedienbar.
   Die Führung merkt sich keinen Schritt: Welcher dran ist, folgt aus dem, was gerade gewählt ist. Zurück-Taste, Reiterwechsel und
   Neuladen brauchen deshalb keinen eigenen Fall – wer wiederkommt, steht beim passenden Schritt.
   Tipps: höchstens ein neuer je Besuch der Werkstatt, jeder nur einmal, nie zusammen mit der Führung und nie im Flug. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, D = UI.dock, A = UI.actions, F = UI.fit, T = SP.tipps, X = UI.tipps = {};
  const SCHRITTE = 3;
  let tipp = '';        // Tipp, der gerade steht
  let verbraucht = false;   // in diesem Besuch der Werkstatt stand schon einer (oder die Führung)
  let fertig = '';      // eben geführt gebaute Waffe: letzter Schritt, solange ihr Ergebnisblatt offen ist
  let gezeigt = '';     // Schritt, dessen Ziel zuletzt ins Bild gerollt wurde

  function name(k) { return SP.MODULES[SP.parseKey(k).id].name.replace(/\u00ad/g, ''); }
  function fett(k) { return '<b>' + H.esc(name(k)) + '</b>'; }
  function q(x) { return document.querySelector('#panel-body ' + x); }
  function mit(x, arg) { return [].filter.call(document.querySelectorAll('#panel-body ' + x), function (e) { return e.dataset.arg === String(arg); })[0] || null; }
  /* Ort der Waffe k: ihre Kachel im Lager, sonst die Fassung am Schiff */
  function frei(k) { return SP.freeCount(k) > 0; }
  function ort(k) { return frei(k) ? mit('.tile[data-act="selW"]', k) : mit('.sock[data-act="selS"]', SP.save.slots.indexOf(k)); }
  function wo(k) { return frei(k) ? ' in storage' : ' on your ship'; }

  /* ---------- Führung ---------- */
  /* Schritt, der gerade dran ist: { nr, id, text, ziel() } oder null */
  function schritt() {
    const f = F.state();
    if (fertig) {
      if (!f || f.key !== fertig) { fertig = ''; return null; }
      if (f.slot >= 0) return { nr: 3, id: 'fertig', text: 'Done! ' + fett(f.key) + ' is on your ship' + (f.leer.length ? ', and a mount is free again for your next find.' : '.'), ziel: function () { return q('[data-act="fitDone"]'); } };
      if (SP.fitDefault(f.key) >= 0) return { nr: 3, id: 'einbau', text: 'Now put it on your ship: tap <b>Install</b>.', ziel: function () { return q('.fit-a [data-act="fitInto"]'); } };
      return { nr: 3, id: 'tausch', text: 'Now put it on your ship: tap the weapon it should replace.', ziel: function () { return q('.fit-g .fit-s:not([disabled])'); } };
    }
    if (!T.offen() || f) return null;
    const p = T.fuehren(); if (!p) return null;
    const W = UI.ws, c = W.comb(), sel = W.sel(), auf = SP.root.tipps.r === p.id ? 'Your first recipe is a gift' : 'Time for your first fusion';
    if (W.layer() !== 'waffen' || (W.tab() !== 'lager' && W.mode() !== 'wide')) return { nr: 1, id: 'reiter', text: auf + ': open <b>Weapons</b>.', ziel: function () { return mit('.dock-tab', 'lager'); } };
    if (c) {
      if (c.b || (c.k !== p.a && c.k !== p.b)) return { nr: 1, id: 'falsch', text: 'Your first fusion starts with ' + fett(p.a) + ': tap <b>Cancel</b> first.', ziel: function () { return q('[data-act="combineOff"]'); } };
      const z = c.k === p.a ? p.b : p.a;
      return { nr: 2, id: 'zweite', text: 'Tap ' + fett(z) + wo(z) + ': together they become ' + fett(p.key) + '.', ziel: function () { return ort(z); } };
    }
    if (sel === 'w|' + p.a || sel === 'w|' + p.b) return { nr: 1, id: 'knopf', text: 'Now tap <b>Combine</b>.', ziel: function () { return q('#ws-detail [data-act="combine"]'); } };
    const erste = frei(p.a) || !frei(p.b) ? p.a : p.b;
    return { nr: 1, id: 'erste', text: auf + '. Tap ' + fett(erste) + wo(erste) + '.', ziel: function () { return ort(erste); } };
  }

  /* ---------- Tipps ----------
     wann() = hier und jetzt nützlich, ziel() = worauf der Rahmen zeigt (darf fehlen). Ein Satz, ohne ein Rezept zu verraten. */
  function lagerOffen() { return UI.ws.layer() === 'waffen' && (UI.ws.tab() === 'lager' || UI.ws.mode() === 'wide'); }
  function lose() {   // freie Waffe, für die eine passende Fassung leer steht; Elemente schießen allein nicht
    return UI.lager.keys().filter(function (k) { return SP.freeCount(k) > 0 && SP.MODULES[SP.parseKey(k).id].art !== 'roh' && SP.fitDefault(k) >= 0; })[0] || '';
  }
  const TIPPS = {
    einbau: { text: 'Only installed weapons fire: tap one in storage, then <b>Install</b>.', wann: function () { return lagerOffen() && !UI.ws.comb() && !!lose(); },
      ziel: function () { const s = UI.ws.sel(), k = lose(); return s && s.charAt(0) === 'w' ? q('#ws-detail [data-act="equipW"]') || ort(k) : ort(k); } },
    hitze: { text: 'This mark means your weapons overheat in long fights: tap it to see what helps.', wann: function () { return !UI.ws.comb() && !!q('.dock-stats .hz.heat'); },
      ziel: function () { return q('.dock-stats'); } },
    stufe: { text: '<b>+</b> raises the weapon\'s level; <b>−</b> lowers it again for free if the ship runs hot.', wann: function () { const s = UI.ws.sel(), i = UI.ws.selSlot(); return !!s && s.charAt(0) === 'w' && i >= 0 && !UI.ws.comb() && SP.quote({ raise: s.slice(2), slot: i }).ok; },
      ziel: function () { return q('#ws-detail .node.stufe'); } },
    geraete: { text: 'Gear works on its own in flight: tap an empty mount to see what fits.', wann: function () { return UI.ws.layer() === 'geraete' && !!q('.gsock:not(.full)'); },
      ziel: function () { return q('.gsock:not(.full)'); } },
    bank: { text: 'Basic parts are always here, and every weapon you find adds the parts it is made of.', wann: function () { return UI.ws.tab() === 'haendler' && UI.bench.state().shop === 'bank'; } }
  };
  X.liste = TIPPS;
  /* Der Tipp, der jetzt steht: der laufende, solange er noch passt, sonst der nächste ungesehene. Gemerkt wird er beim Zeigen. */
  function waehle() {
    if (!T.aktiv() || F.state()) return tipp = '';
    if (tipp && !TIPPS[tipp].wann()) tipp = '';
    if (!tipp && !verbraucht) { tipp = T.IDS.filter(function (id) { return !T.gesehen(id) && TIPPS[id].wann(); })[0] || ''; if (tipp) { verbraucht = true; T.merken(tipp); } }
    return tipp;
  }

  /* ---------- Zeile ---------- */
  function innen(s) {
    return s.nr ? '<i class="tp-n" aria-label="Step ' + s.nr + ' of ' + SCHRITTE + '">' + s.nr + '/' + SCHRITTE + '</i><span>' + s.text + '</span>' + (s.id === 'fertig' ? '' : '<button data-act="tippZu" aria-label="Skip the guide">Skip</button>')
      : '<i class="tp-n">Tip</i><span>' + s.text + '</span><button data-act="tippZu" aria-label="Close tip">✕</button>';
  }
  function jetzt() {
    const s = schritt(); if (s) { tipp = ''; verbraucht = true; return s; }
    const t = waehle(); return t ? { id: 't-' + t, text: TIPPS[t].text, ziel: TIPPS[t].ziel } : null;
  }
  X.jetzt = function () { const s = UI.view() === 'werkstatt' ? jetzt() : null; return s ? s.id : ''; };   // für den Selbsttest: Kennung des Schritts oder Tipps
  /* Nach jedem Zeichnen und jeder neuen Auswahl: Zeile und Rahmen auf den Stand bringen. Das Ziel rollt einmal je Schritt ins Bild. */
  let ziel = null;
  X.rolle = function () { if (ziel && ziel.scrollIntoView) ziel.scrollIntoView({ block: 'nearest' }); ziel = null; };
  X.nach = function (rolltSpaeter) {
    document.querySelectorAll('#panel-body [data-fuehr]').forEach(function (e) { e.removeAttribute('data-fuehr'); });
    const z = document.getElementById('tipp'); if (!z) return;
    const s = jetzt(), h = s ? innen(s) : '', imBlatt = document.getElementById('tipp-blatt');
    z.hidden = !s || !!F.state();
    if (z.hidden) z.innerHTML = ''; else if (z._h !== h || !z.firstChild) { z.innerHTML = h; z._h = h; }   // jedes Zeichnen leert die Zeile
    if (imBlatt) imBlatt.innerHTML = h;
    const e = s && s.ziel ? s.ziel() : null;
    if (e) { e.setAttribute('data-fuehr', ''); if (gezeigt !== s.id && s.nr) ziel = e; }
    gezeigt = s ? s.id : '';
    if (rolltSpaeter !== true) X.rolle();
  };
  /* Platz der Zeile: unter der Bucht; im letzten Schritt über den Knöpfen des Ergebnisblatts, weil das Blatt darüber liegt.
     Ohne Tipps (Testläufe, Endlosmodus, abgeschaltet) bleibt das Dock, wie es ist. */
  const bucht = D.html, blatt = F.html;
  D.html = function (o) { return bucht(o) + (T.aktiv() || fertig ? '<div class="tipp" id="tipp" role="status" hidden></div>' : ''); };
  F.html = function () { const h = blatt(); return h && fertig && F.state() && F.state().key === fertig ? h.replace('<div class="fit-a">', '<div class="tipp" id="tipp-blatt" role="status"></div><div class="fit-a">') : h; };
  const nach = UI.views.werkstatt.after;
  UI.views.werkstatt.after = function (root) { X.nach(true); nach(root); X.rolle(); };   // rollen erst, wenn das Dock seine Rollhöhe wiederhergestellt hat

  T.nachFusion = function (r, lief) { fertig = lief && T.aktiv() && UI.view() === 'werkstatt' ? r.key : ''; };
  A.tippZu = function () { if (tipp) tipp = ''; else { fertig = ''; T.ende(); } UI.render(); };
  A.tipps = function (v) { SP.act.setTipps(v === 'an'); };

  /* Neuer Besuch: ein neuer Tipp ist erlaubt. Der Start des nächsten Flugs beendet eine Führung, die schon zu sehen war. */
  const zeig = UI.show, start = A.start;
  UI.show = function (v) { tipp = ''; verbraucht = false; fertig = ''; gezeigt = ''; zeig(v); };
  A.start = function (i) { if (i !== 'test' && SP.root.tipps.f === 1 && !SP.saveReadonly) T.ende(); return start(i); };

  /* ---------- Der Weg dorthin ----------
     Nach dem Flug steht im Ergebnisfenster und in der Zwischenstation eine Zeile, dass in der Werkstatt etwas wartet. */
  function wartet() { return T.offen() && !SP.root.tipps.f && !!T.paar(); }
  const SATZ = '<p class="ok tp-weg">Your first fusion is waiting in the workshop.</p>';
  const ende = UI.onMissionEnd, station = UI.views.station, nachS = station.after;
  UI.onMissionEnd = function (r) {
    ende(r);
    const b = document.querySelector('#overlay [data-act="werkstatt"]'); if (!b || !wartet()) return;
    const erster = document.querySelector('#overlay .box > [data-act="next"]') || b.closest('.paar') || b.parentNode.querySelector('[data-act="retry"]') || b;
    erster.insertAdjacentHTML('beforebegin', SATZ); b.setAttribute('data-fuehr', '');
  };
  station.after = function (root) {
    nachS(root);
    const b = root.querySelector('.st-foot [data-arg="werkstatt"]'); if (!b || !wartet()) return;
    if (!root.querySelector('.tp-weg')) root.querySelector('.st-foot').insertAdjacentHTML('beforebegin', SATZ);
    b.setAttribute('data-fuehr', '');
  };
})();
