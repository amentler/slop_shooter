/* Ansicht „Prüfstand" (nur Entwicklermodus): Schiff frei zusammenstellen, Hitze und Energie sehen, jede Mission und Etappe fliegen.
   Regeln und Trennung vom Spielstand: js/model/pruefstand.js. Jede andere Ansicht verlässt ihn (UI.show). */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, P = SP.pruefstand, $ = H.$, btn = H.btn, esc = H.esc, num = H.num, CO = SP.CO_SLOT, SEITE = 40;
  const E = { platz: -1, such: '', mehr: SEITE };   // offener Waffenplatz, Suchtext, gezeigte Kacheln
  const name = function (id) { return SP.MODULES[id].name.replace(/\u00AD/g, ''); };

  /* Auswahlfeld: was = Kennung der Änderung („attr:0"), w = [[Wert, Text]] */
  function wahl(was, wert, w, label) {
    return '<label class="ps-w">' + (label ? '<span>' + label + '</span>' : '') + '<select data-ps="' + was + '" aria-label="' + esc(label || 'Selection') + '">' + w.map(function (x) {
      return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(wert) ? ' selected' : '') + '>' + esc(x[1]) + '</option>';
    }).join('') + '</select></label>';
  }
  const stufen = function (lo, hi, null0) { const l = []; for (let i = lo; i <= hi; i++) l.push([i, !i && null0 ? null0 : i]); return l; };

  /* Hitze gegen Kühlung, Energie, Schaden */
  function anzeige() {
    const st = SP.shipStats(SP.save.ship), ws = SP.shipLoadout(st), h = SP.heatInfo(ws, st), dps = ws.reduce(function (n, w) { return n + w.dps; }, 0), anteil = h.gen > 0 ? Math.min(1, h.cool / h.gen) : 1;
    const e = SP.energieBilanz(st, ws), d = SP.kampfStrom(st, ws);
    const zeile = function (cls, titel, a, b, text, note) {
      return '<div class="ps-m ' + cls + '"><b>' + titel + '</b><span class="ps-bar"><i style="width:' + Math.min(100, 100 * a / Math.max(a, b, 0.01)) + '%"></i><u style="left:' + Math.min(100, 100 * b / Math.max(a, b, 0.01)) + '%"></u></span><span class="' + note + '">' + text + '</span></div>';
    };
    return zeile('heiss', 'Heat', h.gen, h.cool, num(h.gen, 1) + ' vs. ' + num(h.cool, 1) + '/s · ' + (h.secs === Infinity ? 'sustained fire' : 'overheats ' + H.warnMarke('heat', h.secs)), h.secs === Infinity ? 'ok' : '') +
      zeile('ps-strom', 'Energy', e.hoechst, e.ertrag, num(e.hoechst, 1) + ' vs. ' + num(e.ertrag, 1) + '/s · ' + (d.knapp ? 'just enough' : d.reicht ? 'sustained fire' : 'empty ' + H.warnMarke('energy', d.leerNach)), d.reicht ? 'ok' : '') +
      '<p class="ps-z">Damage/s <b>' + num(dps) + '</b>' + (anteil < 1 ? ' (with heat ' + num(dps * anteil) + ')' : '') + ' · Hull <b>' + num(st.hull) + '</b> · Shield <b>' + num(st.shield) + '</b> · Speed <b>' + num(st.speed) + '</b></p>';
  }
  function kacheln(c) {
    const such = E.such.trim().toLowerCase(), akt = c.waffen[E.platz] ? SP.parseKey(c.waffen[E.platz]).id : '';
    const l = SP.weaponIds().filter(function (id) { return !such || name(id).toLowerCase().indexOf(such) >= 0; });
    return '<div class="inv">' + l.slice(0, E.mehr).map(function (id) {
      const d = SP.MODULES[id], why = E.platz === CO ? '' : SP.mountWhy(c.schiff, E.platz, id + ':1');
      return '<button class="tile' + (id === akt ? ' sel' : '') + (why ? ' none' : '') + '" style="--tint:' + esc(d.color) + '" data-act="psWaffe" data-arg="' + esc(id) + '"' + (why ? ' disabled' : '') + ' title="' + esc(d.desc || '') + '"><canvas class="wicon" data-k="' + esc(id) + ':1" width="96" height="96"></canvas>' + H.tname(d.name) + '</button>';
    }).join('') + '</div>' + (l.length > E.mehr ? btn('psMehr', '', 'Show ' + (l.length - E.mehr) + ' more') : l.length ? '' : '<p class="dim">No weapon with that name.</p>');
  }
  function platz(c, i) {
    const k = c.waffen[i], p = SP.parseKey(k), offen = E.platz === i, m = i === CO ? null : SP.mountAt(c.schiff, i), ort = i === CO ? 'Cockpit' : { bug: 'Bow', fluegel: 'Wing', heck: 'Stern', seite: 'Side' }[m && m.art] || 'Slot';
    return '<div class="ps-p' + (offen ? ' on' : '') + '"><button class="ps-k" data-act="psPlatz" data-arg="' + i + '" aria-expanded="' + offen + '">' + (p ? '<canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas>' : '<i class="ps-leer">+</i>') +
      '<span><small>' + (i === CO ? '' : (i + 1) + ' · ') + ort + (m && m.leicht ? ' · light' : '') + '</small><b>' + (p ? name(p.id) : 'empty') + '</b></span>' + (p ? '<em>Lv. ' + H.stufe(p) + (p.rate || p.crit ? ' · F' + (p.soll < p.rate ? p.soll + '/' : '') + p.rate + ' C' + p.crit : '') + '</em>' : '') + '</button>' +
      (offen ? '<div class="ps-e">' + (p ? '<div class="ps-g vier">' + wahl('lvl:' + i, p.lvl, stufen(1, SP.WEAPON_MAX_LVL), 'Level') + wahl('rate:' + i, p.rate, stufen(0, SP.WUP_MAX), 'Fire Rate') + wahl('crit:' + i, p.crit, stufen(0, SP.WUP_MAX), 'Crit') +
        wahl('kuehl:' + i, c.kuehler[i], stufen(0, SP.EQ_MAX_LVL), 'Cooler') + '</div>' : '') + '<div class="ps-s"><input id="ps-such" type="search" placeholder="Find weapon" aria-label="Find weapon" autocomplete="off" value="' + esc(E.such) + '">' +
        (p ? btn('psWaffe', '', 'Clear') : '') + '</div><div id="ps-liste">' + kacheln(c) + '</div></div>' : '') + '</div>';
  }
  function ziele(c) {
    const L = SP.missionVon(c.m), l = [];
    SP.stagesOf(L).forEach(function (s, i, a) {
      const ende = i === a.length - 1, wer = ende ? SP.BOSSES[L.boss].name : s.guard ? s.guard.name : '';
      l.push([i + ':0', a.length > 1 ? 'Stage ' + (i + 1) + ' · ' + s.name : 'From the start']); if (wer) l.push([i + ':1', (ende ? 'Boss · ' : 'Guardian · ') + wer]);
    });
    return l;
  }
  UI.views.pruefstand = function () {
    const c = P.jetzt(); if (!c) return '';
    const plaetze = []; for (let i = 0; i <= CO; i++) if (P.platz(c, i)) plaetze.push(i);
    let geraete = '';
    SP.EQ_KINDS.forEach(function (kind) {
      const w = [['', 'empty']]; Object.keys(SP.ITEMS).forEach(function (id) { if (SP.ITEMS[id].art === kind) for (let l = 1; l <= SP.gearMax(id); l++) w.push([SP.gearKey(id, l), SP.ITEMS[id].name + ' ' + l]); });
      c.geraete[kind].forEach(function (k, i) { geraete += wahl('geraet:' + kind + ':' + i, k || '', w, SP.GEAR_KINDS[kind].kurz + (c.geraete[kind].length > 1 ? ' ' + (i + 1) : '')); });
    });
    const alt = P.letzte();
    return '<div class="ps"><div class="ps-anz">' + anzeige() + '</div>' +
      '<div class="ps-g">' + wahl('schiff', c.schiff, Object.keys(SP.SHIPS).map(function (id) { return [id, SP.SHIPS[id].name + ' · ' + SP.SHIPS[id].slots + (SP.SHIPS[id].slots === 1 ? ' weapon' : ' weapons')]; }), 'Ship') + '<div class="ps-w"><span>Current</span>' + btn('psMeins', '', 'My ship') + '</div></div>' +
      '<div class="ps-schnell">' + [['leer', 'All empty'], ['mittel', 'Medium'], ['voll', 'Full']].map(function (x) { return btn('psSchnell', x[0], x[1]); }).join('') + '</div>' +
      '<h4>Weapons</h4>' + plaetze.map(function (i) { return platz(c, i); }).join('') +
      '<h4>Gear</h4><div class="ps-g">' + geraete + '</div>' +
      '<h4>Upgrades</h4><div class="ps-g">' + SP.ATTRS.map(function (a, i) { const m = SP.attrMax(c.schiff, a.id); return m ? wahl('attr:' + i, Math.floor(c.punkte[i] / SP.ATTR_PTS), stufen(0, m), a.name) : ''; }).join('') + wahl('wing', c.wing, stufen(0, SP.WING_MAX), 'Wingmen') + '</div>' +
      (alt.length ? '<h4>Recently flown</h4>' + alt.map(function (o, i) { return btn('psAlt', i, '<b>' + SP.SHIPS[o.schiff].name + '</b> ' + (o.waffen.filter(Boolean).map(function (k) { const p = SP.parseKey(k); return name(p.id) + ' ' + p.lvl; }).join(', ') || 'no weapons'), 'ps-alt'); }).join('') : '') +
      '<h4>As text</h4><textarea id="ps-text" spellcheck="false" placeholder="Paste loadout here …"></textarea><div class="btns">' + btn('psKopie', '', 'Copy text') + btn('psText', '', 'Apply text') + '</div>' +
      '<p class="dim">The Test Bench never touches your save: no credits, no loot, no progress.</p>' +
      '<div class="ps-fuss">' + wahl('m', c.m, SP.missionen().map(function (l, i) { return [i, (i + 1) + ' · ' + l.name]; }), 'Mission') + wahl('ziel', c.e + ':' + (c.boss ? 1 : 0), ziele(c), 'From') + btn('psStart', '', 'Start ▸', 'pri') + '</div></div>';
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
      else { const p = SP.parseKey(c.waffen[+q[1]]); p[q[0]] = +v; if (q[0] === 'rate') p.soll = p.rate; if (q[0] === 'lvl') p.stell = p.lvl; c.waffen[+q[1]] = SP.keyOf(p); }
    });
  });
  function filtern() { $('ps-liste').innerHTML = kacheln(P.jetzt()); UI.lager.icons($('ps-liste')); }
  document.addEventListener('input', function (e) { if (e.target.id === 'ps-such') { E.such = e.target.value; E.mehr = SEITE; filtern(); } });

  Object.assign(A, {
    psMeins: function () { neu(P.meins()); UI.toast('Your current ship applied'); },
    psSchnell: function (art) { neu(P.schnell(P.jetzt(), art)); },
    psPlatz: function (i) { E.platz = E.platz === +i ? -1 : +i; E.such = ''; E.mehr = SEITE; UI.render(); },
    psMehr: function () { E.mehr += 80; filtern(); },
    psWaffe: function (id) { setz(function (c) { const p = SP.parseKey(c.waffen[E.platz]); c.waffen[E.platz] = id ? SP.key(id, p ? p.lvl : 1, p ? p.rate : 0, p ? p.crit : 0) : null; }); },
    psAlt: function (i) { const c = P.jetzt(), o = P.letzte()[+i]; if (o) neu(Object.assign(o, { m: c.m, e: c.e, boss: c.boss })); $('panel-body').scrollTop = 0; },
    psKopie: function () {
      const t = $('ps-text'); t.value = P.text(); t.select();
      const hand = function () { UI.toast('Text selected – please copy manually'); };
      if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(function () { UI.toast('Copied to the clipboard'); }, hand); else hand();
    },
    psText: function () { const c = P.ausText($('ps-text').value); if (c) { neu(c); UI.toast('Loadout applied'); } else { UI.toast('That is not a loadout'); SP.audio.play('error'); } },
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
    const q = $('overlay').querySelector('[data-act="quit"]'); if (q) q.textContent = 'To the Test Bench';
  };
  function fenster(titel, cls, weiter) {
    const v = SP.game.S.letzter || {}, o = $('overlay'), h = v.heiss || [0, 0], en = v.energie || [0, 0];
    o.className = 'on';
    o.innerHTML = '<div class="box ' + cls + '"><h2>' + titel + '</h2><p class="bericht">Test Bench · ' + SP.missionVon(SP.game.S.idx).name + (v.von > 1 ? ' · Stage ' + v.e : '') + '<br>Time: ' + num(v.t || 0) + ' s · Kills: ' + (v.kills || 0) +
      (v.boss ? '<br>' + esc(v.boss[0]) + ': ' + v.boss[1] + ' s' + (v.boss[2] ? ', ' + v.boss[2] + '% health left' : '') : '') + '<br>Hits: ' + (v.treffer || 0) + ' · Hull −' + (v.huelle || 0) + ' · Shield −' + (v.schild || 0) +
      (v.wer && v.wer.length ? '<br>Mainly: ' + v.wer.map(function (w) { return esc(w[0]) + ' ' + w[2]; }).join(', ') : '') + '<br>Overheated: ' + num(h[0], 1) + ' s (' + h[1] + '×)<br>Energy below 30%: ' + num(en[0], 1) + ' s, empty: ' + num(en[1], 1) + ' s</p>' +
      '<p class="dim">Your save stays as it was.</p>' + (weiter ? btn('psWeiter', '', 'Next stage', 'pri') : '') + btn('retry', '', 'Once more', weiter ? '' : 'pri') + btn('quit', '', 'To the Test Bench') + '</div>';
  }
  UI.onMissionEnd = function (r) { if (P.an()) fenster(r.win ? 'Mission complete' : 'Ship destroyed', r.win ? 'win' : 'lose', false); else ende(r); };
  UI.onStageEnd = function (r) { if (P.an()) fenster('Stage cleared', 'win', true); else etappe(r); };
  UI.show = function (v) {
    if (v === 'pruefstand' && !SP.dev()) { UI.toast('The Test Bench is only available in developer mode'); v = 'spielstand'; }
    if (v === 'pruefstand' || v === 'szenarien') P.betreten();   // die Szenarien stehen allen offen
    else if (P.an()) { P.verlassen(); SP.audio.setVolume(); SP.syncDev(); }
    zeig(v);
  };
})();
