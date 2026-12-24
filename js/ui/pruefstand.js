/* Ansicht „Prüfstand" (nur Entwicklermodus): Schiff frei zusammenstellen, Hitze und Energie sehen, jede Mission und Etappe fliegen.
   Regeln und Trennung vom Spielstand: js/model/pruefstand.js. Jede andere Ansicht verlässt ihn (UI.show). */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, P = SP.pruefstand, $ = H.$, btn = H.btn, esc = H.esc, num = H.num, CO = SP.CO_SLOT, SEITE = 40;
  const E = { platz: -1, such: '', mehr: SEITE };   // offener Waffenplatz, Suchtext, gezeigte Kacheln
  const name = function (id) { return SP.MODULES[id].name.replace(/\u00AD/g, ''); };

  /* Auswahlfeld: was = Kennung der Änderung („attr:0"), w = [[Wert, Text]] */
  function wahl(was, wert, w, label) {
    return '<label class="ps-w">' + (label ? '<span>' + label + '</span>' : '') + '<select data-ps="' + was + '" aria-label="' + esc(label || 'Auswahl') + '">' + w.map(function (x) {
      return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(wert) ? ' selected' : '') + '>' + esc(x[1]) + '</option>';
    }).join('') + '</select></label>';
  }
  const stufen = function (lo, hi, null0) { const l = []; for (let i = lo; i <= hi; i++) l.push([i, !i && null0 ? null0 : i]); return l; };

  /* Hitze gegen Kühlung, Energie, Schaden */
  function anzeige() {
    const st = SP.shipStats(SP.save.ship), ws = SP.shipLoadout(st), h = SP.heatInfo(ws, st), dps = ws.reduce(function (n, w) { return n + w.dps; }, 0), anteil = h.gen > 0 ? Math.min(1, h.cool / h.gen) : 1;
    const need = st.drawBoost + st.drawShield + (st.repair > 0 ? st.drawRepair : 0) + ws.reduce(function (n, w) { return n + (w.draw || 0); }, 0);
    const zeile = function (cls, titel, a, b, text, note) {
      return '<div class="ps-m ' + cls + '"><b>' + titel + '</b><span class="ps-bar"><i style="width:' + Math.min(100, 100 * a / Math.max(a, b, 0.01)) + '%"></i><u style="left:' + Math.min(100, 100 * b / Math.max(a, b, 0.01)) + '%"></u></span><span class="' + note + '">' + text + '</span></div>';
    };
    const leer = need > st.energyGen ? st.energyCap / (need - st.energyGen) : Infinity;
    return zeile('heiss', 'Hitze', h.gen, h.cool, num(h.gen, 1) + ' gegen ' + num(h.cool, 1) + '/s · ' + (h.secs === Infinity ? 'Dauerfeuer' : 'überhitzt nach ' + num(h.secs, 1) + ' s'), h.secs === Infinity ? 'ok' : h.secs < 20 ? 'ps-rot' : 'warn') +
      zeile('strom', 'Energie', need, st.energyGen, num(need, 1) + ' gegen ' + num(st.energyGen, 1) + '/s · ' + (leer === Infinity ? 'reicht' : 'leer nach ' + num(leer, 1) + ' s'), leer === Infinity ? 'ok' : leer < 10 ? 'ps-rot' : 'warn') +
      '<p class="ps-z">Schaden/s <b>' + num(dps) + '</b>' + (anteil < 1 ? ' (mit Hitze ' + num(dps * anteil) + ')' : '') + ' · Hülle <b>' + num(st.hull) + '</b> · Schild <b>' + num(st.shield) + '</b> · Tempo <b>' + num(st.speed) + '</b></p>';
  }
  function kacheln(c) {
    const such = E.such.trim().toLowerCase(), akt = c.waffen[E.platz] ? SP.parseKey(c.waffen[E.platz]).id : '';
    const l = Object.keys(SP.MODULES).filter(function (id) { return !such || name(id).toLowerCase().indexOf(such) >= 0; });
    return '<div class="inv">' + l.slice(0, E.mehr).map(function (id) {
      const d = SP.MODULES[id], why = E.platz === CO ? '' : SP.mountWhy(c.schiff, E.platz, id + ':1');
      return '<button class="tile' + (id === akt ? ' sel' : '') + (why ? ' none' : '') + '" style="--tint:' + esc(d.color) + '" data-act="psWaffe" data-arg="' + esc(id) + '"' + (why ? ' disabled' : '') + ' title="' + esc(d.desc || '') + '"><canvas class="wicon" data-k="' + esc(id) + ':1" width="96" height="96"></canvas>' + H.tname(d.name) + '</button>';
    }).join('') + '</div>' + (l.length > E.mehr ? btn('psMehr', '', 'Weitere ' + (l.length - E.mehr) + ' zeigen') : l.length ? '' : '<p class="dim">Keine Waffe mit diesem Namen.</p>');
  }
  function platz(c, i) {
    const k = c.waffen[i], p = SP.parseKey(k), offen = E.platz === i, m = i === CO ? null : SP.mountAt(c.schiff, i), ort = i === CO ? 'Kanzel' : { bug: 'Bug', fluegel: 'Flügel', heck: 'Heck', seite: 'Seite' }[m && m.art] || 'Platz';
    return '<div class="ps-p' + (offen ? ' on' : '') + '"><button class="ps-k" data-act="psPlatz" data-arg="' + i + '" aria-expanded="' + offen + '">' + (p ? '<canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas>' : '<i class="ps-leer">+</i>') +
      '<span><small>' + (i === CO ? '' : (i + 1) + ' · ') + ort + (m && m.leicht ? ' · leicht' : '') + '</small><b>' + (p ? name(p.id) : 'leer') + '</b></span>' + (p ? '<em>St. ' + p.lvl + (p.rate || p.crit ? ' · F' + (p.soll < p.rate ? p.soll + '/' : '') + p.rate + ' K' + p.crit : '') + '</em>' : '') + '</button>' +
      (offen ? '<div class="ps-e">' + (p ? '<div class="ps-g vier">' + wahl('lvl:' + i, p.lvl, stufen(1, SP.WEAPON_MAX_LVL), 'Stufe') + wahl('rate:' + i, p.rate, stufen(0, SP.WUP_MAX), 'Feuerrate') + wahl('crit:' + i, p.crit, stufen(0, SP.WUP_MAX), 'Krit') +
        wahl('kuehl:' + i, c.kuehler[i], stufen(0, SP.EQ_MAX_LVL), 'Kühler') + '</div>' : '') + '<div class="ps-s"><input id="ps-such" type="search" placeholder="Waffe suchen" aria-label="Waffe suchen" autocomplete="off" value="' + esc(E.such) + '">' +
        (p ? btn('psWaffe', '', 'Leeren') : '') + '</div><div id="ps-liste">' + kacheln(c) + '</div></div>' : '') + '</div>';
  }
  function ziele(c) {
    const L = SP.LEVELS[c.m], l = [];
    SP.stagesOf(L).forEach(function (s, i, a) {
      const ende = i === a.length - 1, wer = ende ? SP.BOSSES[L.boss].name : s.guard ? s.guard.name : '';
      l.push([i + ':0', a.length > 1 ? 'Etappe ' + (i + 1) + ' · ' + s.name : 'Ab Anfang']); if (wer) l.push([i + ':1', (ende ? 'Boss · ' : 'Wächter · ') + wer]);
    });
    return l;
  }
  UI.views.pruefstand = function () {
    const c = P.jetzt(); if (!c) return '';
    const plaetze = []; for (let i = 0; i <= CO; i++) if (P.platz(c, i)) plaetze.push(i);
    let geraete = '';
    SP.EQ_KINDS.forEach(function (kind) {
      const w = [['', 'leer']]; Object.keys(SP.ITEMS).forEach(function (id) { if (SP.ITEMS[id].art === kind) for (let l = 1; l <= SP.EQ_MAX_LVL; l++) w.push([SP.gearKey(id, l), SP.ITEMS[id].name + ' ' + l]); });
      c.geraete[kind].forEach(function (k, i) { geraete += wahl('geraet:' + kind + ':' + i, k || '', w, SP.GEAR_KINDS[kind].kurz + (c.geraete[kind].length > 1 ? ' ' + (i + 1) : '')); });
    });
    const alt = P.letzte();
    return '<div class="ps"><div class="ps-anz">' + anzeige() + '</div>' +
      '<div class="ps-g">' + wahl('schiff', c.schiff, Object.keys(SP.SHIPS).map(function (id) { return [id, SP.SHIPS[id].name + ' · ' + SP.SHIPS[id].slots + ' Waffen']; }), 'Schiff') + '<div class="ps-w"><span>Bestand</span>' + btn('psMeins', '', 'Mein Schiff') + '</div></div>' +
      '<div class="ps-schnell">' + [['leer', 'Alles leer'], ['mittel', 'Mittel'], ['voll', 'Voll']].map(function (x) { return btn('psSchnell', x[0], x[1]); }).join('') + '</div>' +
      '<h4>Waffen</h4>' + plaetze.map(function (i) { return platz(c, i); }).join('') +
      '<h4>Geräte</h4><div class="ps-g">' + geraete + '</div>' +
      '<h4>Ausbau</h4><div class="ps-g">' + SP.ATTRS.map(function (a, i) { const m = SP.attrMax(c.schiff, a.id); return m ? wahl('attr:' + i, Math.floor(c.punkte[i] / SP.ATTR_PTS), stufen(0, m), a.name) : ''; }).join('') + wahl('wing', c.wing, stufen(0, SP.WING_MAX), 'Wingmen') + '</div>' +
      (alt.length ? '<h4>Zuletzt geflogen</h4>' + alt.map(function (o, i) { return btn('psAlt', i, '<b>' + SP.SHIPS[o.schiff].name + '</b> ' + (o.waffen.filter(Boolean).map(function (k) { const p = SP.parseKey(k); return name(p.id) + ' ' + p.lvl; }).join(', ') || 'ohne Waffen'), 'ps-alt'); }).join('') : '') +
      '<h4>Als Text</h4><textarea id="ps-text" spellcheck="false" placeholder="Zusammenstellung hier einfügen …"></textarea><div class="btns">' + btn('psKopie', '', 'Text kopieren') + btn('psText', '', 'Text übernehmen') + '</div>' +
      '<p class="dim">Der Prüfstand rührt deinen Spielstand nicht an: kein Geld, keine Beute, kein Fortschritt.</p>' +
      '<div class="ps-fuss">' + wahl('m', c.m, SP.LEVELS.map(function (l, i) { return [i, (i + 1) + ' · ' + l.name]; }), 'Mission') + wahl('ziel', c.e + ':' + (c.boss ? 1 : 0), ziele(c), 'Ab') + btn('psStart', '', 'Start ▸', 'pri') + '</div></div>';
  };
  UI.views.pruefstand.after = function (root) { UI.lager.icons(root); };

  function neu(c) { P.setze(c); UI.render(); }
  function setz(f) { const c = JSON.parse(JSON.stringify(P.jetzt())); f(c); neu(c); }
  document.addEventListener('change', function (e) {
    const el = e.target; if (!el.dataset || !el.dataset.ps || !P.an()) return;
    const q = el.dataset.ps.split(':'), v = el.value;
    setz(function (c) {
      if (q[0] === 'schiff') { c.schiff = v; E.platz = -1; } else if (q[0] === 'm') { c.m = +v; c.e = 0; c.boss = false; } else if (q[0] === 'ziel') { c.e = +v.split(':')[0]; c.boss = v.split(':')[1] === '1'; }
      else if (q[0] === 'wing') c.wing = +v; else if (q[0] === 'attr') c.punkte[+q[1]] = +v * SP.ATTR_PTS; else if (q[0] === 'geraet') c.geraete[q[1]][+q[2]] = v || null; else if (q[0] === 'kuehl') c.kuehler[+q[1]] = +v;
      else { const p = SP.parseKey(c.waffen[+q[1]]); p[q[0]] = +v; if (q[0] === 'rate') p.soll = p.rate; c.waffen[+q[1]] = SP.keyOf(p); }
    });
  });
  function filtern() { $('ps-liste').innerHTML = kacheln(P.jetzt()); UI.lager.icons($('ps-liste')); }
  document.addEventListener('input', function (e) { if (e.target.id === 'ps-such') { E.such = e.target.value; E.mehr = SEITE; filtern(); } });

  Object.assign(A, {
    psMeins: function () { neu(P.meins()); UI.toast('Dein jetziges Schiff übernommen'); },
    psSchnell: function (art) { neu(P.schnell(P.jetzt(), art)); },
    psPlatz: function (i) { E.platz = E.platz === +i ? -1 : +i; E.such = ''; E.mehr = SEITE; UI.render(); },
    psMehr: function () { E.mehr += 80; filtern(); },
    psWaffe: function (id) { setz(function (c) { const p = SP.parseKey(c.waffen[E.platz]); c.waffen[E.platz] = id ? SP.key(id, p ? p.lvl : 1, p ? p.rate : 0, p ? p.crit : 0) : null; }); },
    psAlt: function (i) { const c = P.jetzt(), o = P.letzte()[+i]; if (o) neu(Object.assign(o, { m: c.m, e: c.e, boss: c.boss })); $('panel-body').scrollTop = 0; },
    psKopie: function () {
      const t = $('ps-text'); t.value = P.text(); t.select();
      const hand = function () { UI.toast('Text markiert – bitte manuell kopieren'); };
      if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(function () { UI.toast('In die Zwischenablage kopiert'); }, hand); else hand();
    },
    psText: function () { const c = P.ausText($('ps-text').value); if (c) { neu(c); UI.toast('Zusammenstellung übernommen'); } else { UI.toast('Das ist keine Zusammenstellung'); SP.audio.play('error'); } },
    psStart: function () {
      const c = P.jetzt(); if (!c) return;
      P.setze(c); P.merken();   // frischer Wegwerf-Stand: nichts aus dem letzten Flug bleibt
      SP.runForce = c.e; A.start(c.m);
      if (c.boss) P.zumBoss(SP.game.S);
    },
    psWeiter: function () { P.setze(Object.assign({}, P.jetzt(), { e: P.jetzt().e + 1, boss: false })); A.psStart(); },
    psZurueck: function () { SP.game.stop(); P.setze(P.jetzt()); UI.show('pruefstand'); }
  });

  /* ---------- Flug aus dem Prüfstand: eigene Fenster, zurück hierher ---------- */
  const retry = A.retry, quit = A.quit, pause = UI.onPause, ende = UI.onMissionEnd, etappe = UI.onStageEnd, zeig = UI.show;
  A.retry = function () { if (P.an()) A.psStart(); else retry(); };
  A.quit = function () { if (P.an()) A.psZurueck(); else quit(); };
  UI.onPause = function (v) {
    pause(v); if (!P.an()) return;
    const q = $('overlay').querySelector('[data-act="quit"]'); if (q) q.textContent = 'Zum Prüfstand';
  };
  function fenster(titel, cls, weiter) {
    const v = SP.game.S.letzter || {}, o = $('overlay'), h = v.heiss || [0, 0], en = v.energie || [0, 0];
    o.className = 'on';
    o.innerHTML = '<div class="box ' + cls + '"><h2>' + titel + '</h2><p class="bericht">Prüfstand · ' + SP.LEVELS[SP.game.S.idx].name + (v.von > 1 ? ' · Etappe ' + v.e : '') + '<br>Zeit: ' + num(v.t || 0) + ' s · Abschüsse: ' + (v.kills || 0) +
      (v.boss ? '<br>' + esc(v.boss[0]) + ': ' + v.boss[1] + ' s' + (v.boss[2] ? ', noch ' + v.boss[2] + ' % Leben' : '') : '') + '<br>Treffer: ' + (v.treffer || 0) + ' · Hülle −' + (v.huelle || 0) + ' · Schild −' + (v.schild || 0) +
      (v.wer && v.wer.length ? '<br>Vor allem: ' + v.wer.map(function (w) { return esc(w[0]) + ' ' + w[2]; }).join(', ') : '') + '<br>Überhitzt: ' + num(h[0], 1) + ' s (' + h[1] + '×)<br>Energie unter 30 %: ' + num(en[0], 1) + ' s, leer: ' + num(en[1], 1) + ' s</p>' +
      '<p class="dim">Dein Spielstand bleibt, wie er war.</p>' + (weiter ? btn('psWeiter', '', 'Nächste Etappe', 'pri') : '') + btn('retry', '', 'Noch einmal', weiter ? '' : 'pri') + btn('quit', '', 'Zum Prüfstand') + '</div>';
  }
  UI.onMissionEnd = function (r) { if (P.an()) fenster(r.win ? 'Mission erfüllt' : 'Schiff zerstört', r.win ? 'win' : 'lose', false); else ende(r); };
  UI.onStageEnd = function (r) { if (P.an()) fenster('Etappe geschafft', 'win', true); else etappe(r); };
  UI.show = function (v) {
    if (v === 'pruefstand') { if (!P.betreten()) { UI.toast('Den Prüfstand gibt es nur im Entwicklermodus'); v = 'spielstand'; } }
    else if (P.an()) { P.verlassen(); SP.audio.setVolume(); SP.syncDev(); }
    zeig(v);
  };
})();
