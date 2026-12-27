/* Ansichten Hangar und Optionen mit ihren Aktionen. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h;
  const $ = H.$, btn = H.btn, cr = H.cr, plural = H.plural, pct = H.pct, num = H.num, toast = UI.toast, bought = H.bought, esc = H.esc;

  /* ---------- Ansichten ---------- */
  Object.assign(UI.views, {
    hangar: function () {
      const s = SP.save, cur = s.ship, st = SP.shipStats(cur), d = SP.SHIPS[cur];
      const amp = function (a) { return SP.attrAmp(cur, a); };
      let h = '<div class="ships">' + Object.keys(SP.SHIPS).map(function (id) {
        const x = SP.SHIPS[id], own = !!s.ships[id];
        const extras = SP.EQ_KINDS.filter(function (k) { return x[SP.EQ_SLOT[k]] > 0; }).map(function (k) {
          const n = x[SP.EQ_SLOT[k]];
          return (n > 1 ? n + '× ' : '') + SP.GEAR_KINDS[k].kurz;
        }).join(', ');
        return '<div class="card ship' + (id === cur ? ' sel' : '') + '" style="--tint:' + esc(x.color) + '">' +
          '<canvas class="prev" data-ship="' + esc(id) + '" width="120" height="100"></canvas>' +
          '<h3>' + x.name + '</h3><p class="dim">' + x.role + '<br>' + plural(x.slots, 'weapon slot', 'weapon slots') + ' · Speed ' + x.speed + '</p>' +
          '<p class="dim small">Mounts: ' + (extras || 'none') + '</p>' +
          (own ? (id === cur ? '<span class="ok">Active</span>' : btn('selectShip', id, 'Select'))
               : btn('buyShip', id, cr(x.price), 'pri', s.credits < x.price)) + '</div>';
      }).join('') + '</div>';

      h += '<div class="card">' + (d.skill ? '<h3>' + d.skill.name + ' <span class="dim">· ' + num(st.cd, 1) + ' s</span></h3><p>' + d.skill.desc + '</p>' : '<h3>No ship ability</h3><p>Instead, three weapon slots for super weapons: fuse a cannon with another weapon and trigger it in flight with a button.</p>') +
        '<p class="dim">Hull ' + Math.round(st.hull) + ' · Shield ' + Math.round(st.shield) + ' (+' + num(st.regen, 1) + '/s) · Speed ' + Math.round(st.speed) + ' · Agility ×' + num(st.agility, 2) +
        ' · Crit ' + Math.round(st.crit * 100) + '% · Cooling ' + num(st.cool, 1) + '/s</p><p class="dim">' + H.energyText(st, SP.shipLoadout(st)) + '</p>' +
        '<p class="dim">Wingmen: ' + s.wing + '/' + SP.WING_MAX + ' – permanent; they appear as a rare drop in flight and escort every ship.</p><div class="btns">' + btn('nav', 'werkstatt', 'Weapons and gear: to the workshop', 'pri') + '</div></div>';

      h += '<h4>Attributes – ' + d.name + '</h4><p class="dim pad">Upgrades collected in flight permanently fill this ship\'s attributes, each upgrade by ' + plural(SP.DROP_PTS, 'point', 'points') + '. ' +
        'Here you can buy one full level at a time (' + SP.ATTR_PTS + ' points). Damage only rises with weapon levels.</p>' + SP.ATTRS.filter(function (a) { return SP.attrMax(cur, a.id) > 0; }).map(function (a) {
        const pts = s.ships[cur].attrs[a.id], l = Math.floor(pts / SP.ATTR_PTS), top = SP.attrMax(cur, a.id), max = l >= top, cost = max ? 0 : SP.attrCost(l, cur, a.id), nurKauf = top - SP.attrBeute(cur, a.id);
        let pips = ''; const q = SP.attrSchritt(cur, a.id), z = a.id === 'agile' ? function (x) { return '×' + num(x, 2); } : function (x) { return '' + Math.round(x); };
        for (let i = 0; i < Math.max(top, Math.ceil(pts / SP.ATTR_PTS)); i++) {
          const fill = Math.max(0, Math.min(1, pts / SP.ATTR_PTS - i));
          pips += '<i class="' + (fill >= 1 ? 'on' : '') + '">' + (fill > 0 && fill < 1 ? '<u style="width:' + Math.round(fill * 100) + '%"></u>' : '') + '</i>';
        }
        return '<div class="row"><div class="grow"><b>' + a.name + '</b><span class="pips' + (nurKauf ? ' viele' : '') + '">' + pips + '</span><p class="dim">' + (q ? (a.id === 'agile' ? 'Agility' : 'Speed') + ' <b>' + z(q[0]) + (max ? '' : ' → ' + z(q[1])) + '</b>' : a.unit + ' per level') + (a.note ? ' (' + a.note + ')' : '') + (!q && amp(a.id) ? ' · with gear <b>' + (a.id === 'cd' ? '−' : '+') + pct(a.per * (1 + amp(a.id))) + '%</b>' : '') + ' · ' +
          pts + '/' + top * SP.ATTR_PTS + ' points' + (nurKauf ? ' · last ' + nurKauf + ' levels by purchase only' : '') + '</p></div>' +
          (max ? '<span class="ok">Max</span>' : btn('upAttr', a.id, cr(cost), '', s.credits < cost)) + '</div>';
      }).join('');
      return h;
    },

    /* Optionen (Kennung der Ansicht: 'spielstand'): Ton, Grafik, Steuerung, dann der Spielstand, ganz unten der Entwicklermodus */
    spielstand: function () {
      const s = SP.save, broken = SP.brokenSave();
      return (broken === null ? '' : '<div class="card"><h3><span class="warn">Note: the saved game could not be read</span></h3>' +
        '<p>The contents of this browser\'s storage could not be read, so a new game was started. The old contents (' + broken.length + ' characters) are kept unchanged; you can load them into the text field below to back them up or repair them.</p>' +
        '<div class="btns">' + btn('showBroken', '', 'Load old contents into text field') + btn('dropBroken', '', 'Discard old contents', 'danger') + '</div></div>') +
        UI.optionen(false) +
        '<div class="card opt-stand"><h3>Save data</h3><p>Saved automatically in this browser. For another device: copy the text, transfer it and import it there.</p>' +
        '<p class="dim">Text and file also contain your latest flights (loadout, hits, heat, energy) to help with balancing. The game sends nothing; only you pass it on.</p>' +
        '<div class="btns">' + btn('copy', '', 'Copy text', 'pri') + btn('export', '', 'Save as file') + '</div>' +
        '<textarea id="save-text" spellcheck="false" placeholder="Paste save text here …"></textarea>' +
        '<div class="btns">' + btn('importText', '', 'Import text') + '<label class="btn">Import file<input type="file" id="save-file" accept=".json,application/json" hidden></label></div><div id="save-frage" role="alert"></div>' +
        '<details class="opt-weg"><summary>Delete save data …</summary><p>Deletes credits, ships, weapons, campaign progress, endless runs and recorded flights.</p>' + btn('reset', '', 'Delete save data', 'danger') + '</details></div>' +
        '<div class="card opt-dev"><h3>Developer</h3><div class="btns">' + btn('devMode', '', 'Developer mode: ' + (s.dev ? 'on' : 'off')) + (SP.dev() ? btn('nav', 'pruefstand', 'Open Test Bench') : '') + '</div>' +
        '<p class="dim">Shows tools for experimenting: every recipe with instant building in the recipe book, the Proving Ground and the Test Bench (any ship in any mission, no effect on your save) in the main menu. Leave it off for normal play.' +
        (SP.devForce !== null ? ' <span class="warn">Currently switched ' + (SP.devForce ? 'on' : 'off') + ' by the address bar (?dev=).</span>' : '') + '</p></div>';
    }
  });
  UI.views.hangar.after = drawPreviews;

  /* Die Einstellungen selbst; im Flug (Pause, shell.js) stehen nur sie, ohne Spielstand und Entwicklermodus. */
  UI.optionen = function (flug) {
    const s = SP.save, chip = function (act, arg, label, on, cls) { return '<button class="chip opt' + (cls || '') + (on ? ' on' : '') + '" data-act="' + act + '" data-arg="' + arg + '" aria-pressed="' + on + '">' + label + '</button>'; };
    const say = function (t) { return flug ? '' : '<p class="dim">' + t + '</p>'; };
    return '<div class="card"><h3>Sound</h3>' + volRow('fx', 'Effects') + volRow('music', 'Music') + '</div>' +
      '<div class="card"><h3>Graphics</h3><p>Quality</p><div class="chips">' + [['auto', 'Automatic'], ['hoch', 'High'], ['spar', 'Saver']].map(function (g) { return chip('grafik', g[0], g[1], s.grafik === g[0]); }).join('') + '</div>' +
      '<p>Glow</p><div class="chips">' + chip('bloom', 'an', 'on', !!s.bloom) + chip('bloom', 'aus', 'off', !s.bloom) + '</div>' +
      '<p>Flashes</p><div class="chips">' + chip('blitze', 'an', 'on', s.blitze !== false) + chip('blitze', 'aus', 'reduced', s.blitze === false) + '</div>' + say('Reduced dims everything that lights up the whole screen: explosions, alarms, lightning.') + say('Automatic lowers sharpness and particle count only if the picture would stutter otherwise. Saver spares the battery and slow devices.') + '</div>' +
      '<div class="card"><h3>Hits</h3><p>Screen shake</p><div class="chips">' + chip('shake', 'an', 'on', s.shake !== false) + chip('shake', 'aus', 'off', s.shake === false) + '</div>' +
      '<p>Vibration</p><div class="chips">' + chip('vibe', 'an', 'on', s.vibe !== false) + chip('vibe', 'aus', 'off', s.vibe === false) + '</div>' + say('Vibration only works on devices and browsers that support it.') + '</div>' +
      (flug ? '' : '<div class="card"><h3>Reinforcement</h3><div class="chips">' + chip('hilfe', 'an', 'on', s.hilfe !== false) + chip('hilfe', 'aus', 'off', s.hilfe === false) + '</div>' + say('After one defeat in mission 1, or two in a later mission, your ship gets more hull, shield and damage, and more with each further one, until you clear it. From mission 7, only defeats in the same stage count.') + '</div>') +
      (flug ? '' : '<div class="card"><h3>Tips</h3><div class="chips">' + chip('tipps', 'an', 'on', SP.root.tipps.an) + chip('tipps', 'aus', 'off', !SP.root.tipps.an) + '</div>' + say('A guided first fusion and a few short hints in the workshop. Each one appears once, never in flight.') + '</div>') +
      '<div class="card"><h3>Controls</h3><p>I steer with my</p><div class="chips">' + ['rechts', 'links'].map(function (v) { return chip('hand', v, v === 'links' ? 'left hand' : 'right hand',s.hand === v, ' wbside'); }).join('') + '</div>' +
      say('All buttons sit together at the bottom on the other side: one thumb drags the ship, the other fires.') + '</div>';
  };

  /* Schalter „Flashes“ auch für das, was die Stilvorlagen zeichnen (body.blitze-aus) */
  const blitzKlasse = function () { document.body.classList.toggle('blitze-aus', SP.save.blitze === false); };
  SP.on('save', blitzKlasse); window.addEventListener('load', blitzKlasse);

  /* Lautstärke in Stufen (aus / leise / mittel / laut) für Effekte ('fx') oder Musik ('music'). */
  function volRow(kind, label) {
    return '<p>' + label + '</p><div class="chips">' + SP.audio.LEVELS.map(function (n, i) {
      return '<button class="chip vol' + (SP.audio.getVolume(kind) === i ? ' on' : '') + '" data-act="vol" data-arg="' + kind + ':' + i + '">' + n + '</button>';
    }).join('') + '</div>';
  }
  function drawPreviews() {
    document.querySelectorAll('canvas.prev').forEach(function (c) {
      const x = c.getContext('2d');
      x.clearRect(0, 0, c.width, c.height);
      SP.drawShip(x, c.dataset.ship, 60, 48, 2.2, 0.03);
    });
  }

  /* ---------- Aktionen ----------
     Geändert wird der Spielstand nur über die Handlungen (SP.act); hier stehen Hinweistext und Klang dazu. */
  Object.assign(UI.actions, {
    /* Hangar */
    /* Jedes Schiff merkt sich seine Bewaffnung; beim ersten Wechsel übernimmt es die des bisherigen, soweit sie passt. */
    selectShip: function (id) { const r = SP.act.selectShip(id); if (r.ok) UI.leftover(id, r.left); else if (r.why === 'closed') toast('You can switch ships after the mission'); },
    buyShip: function (id) { const r = SP.act.buyShip(id); if (bought(r)) { if (UI.view() !== 'werkstatt') toast(SP.SHIPS[id].name + ' purchased'); UI.leftover(id, r.left); } },
    upAttr: function (id) { bought(SP.act.buyAttr(id)); },   // kauft eine ganze Stufe (ATTR_PTS Punkte)

    /* Spielstand */
    'export': function () {
      const text = SP.exportText(), feld = $('save-text'), a = document.createElement('a'); if (feld) feld.value = text;
      a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      a.download = SP.META.exportFile;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    },
    copy: function () {
      const t = $('save-text'); t.value = SP.exportText(); t.select();
      if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(function () { toast('Copied to the clipboard'); }, function () { toast('Text selected – please copy manually'); });
      else toast('Text selected – please copy manually');
    },
    importText: function () { doImport($('save-text').value); },
    importJa: function () { const t = wartend; wartend = ''; $('save-frage').innerHTML = ''; doImport(t, true); },
    importNein: function () { wartend = ''; $('save-frage').innerHTML = ''; },
    showBroken: function () { const t = $('save-text'), b = SP.brokenSave(); if (b !== null) { t.value = b; t.select(); toast('Old contents are in the text field'); } },
    dropBroken: function (arg, el) {
      if (UI.h.sicher(el, 'Really discard? Tap again')) { SP.act.dropBrokenSave(); toast('Old contents discarded'); }
    },
    /* Die Handlung schreibt die Lautstärke in den Spielstand, der Ton wendet sie von dort an. */
    vol: function (arg) { const p = arg.split(':'); SP.act.setVolume(p[0], +p[1]); SP.audio.setVolume(); SP.audio.play(p[0] === 'fx' ? 'pickUp' : 'click'); },
    hand: function (v) { SP.act.setHand(v); $('stage').classList.toggle('hand-links', SP.save.hand === 'links'); SP.gfx.knopfblock(); },
    bloom: function (v) { SP.act.setBloom(v ? v === 'an' : !SP.save.bloom); },
    hilfe: function (v) { SP.act.setHilfe(v === 'an'); },
    blitze: function (v) { SP.act.setBlitze(v === 'an'); },
    shake: function (v) { SP.act.setShake(v === 'an'); },
    vibe: function (v) { SP.act.setVibe(v === 'an'); if (v === 'an' && navigator.vibrate) navigator.vibrate(40); },
    grafik: function (v) { SP.act.setGrafik(v); SP.gfx.quality.neu(); },
    devMode: function () { SP.act.setDev(!SP.save.dev); toast('Developer mode ' + (SP.save.dev ? 'on' : 'off')); },
    reset: function (arg, el) {
      const now = Date.now(), t = +el.dataset.sure || 0;
      if (t && now - t < 700) return;   // Doppeltipp ist keine Bestätigung
      if (t) { SP.act.resetSave(); toast('Save data deleted'); return; }
      el.dataset.sure = now; el.textContent = 'Really delete everything? Tap again';
      setTimeout(function () { if (el.isConnected) { delete el.dataset.sure; el.textContent = 'Delete save data'; } }, 6000);
    }
  });
  /* Ein Import ersetzt auch offene Läufe des Endlosmodus: dann erst die Rückfrage mit dem Export davor (sicher = bestätigt) */
  let wartend = '';
  function doImport(text, sicher) {
    if (!text || !text.trim()) { toast('No save text found'); return; }
    const weg = sicher ? '' : UI.importVerlust(text), frage = $('save-frage');
    if (weg && frage) {
      wartend = text;
      frage.innerHTML = '<p class="warn">Open endless run: ' + weg + '</p><div class="btns">' + btn('export', '', 'Save as file first') + btn('importJa', '', 'Import anyway', 'danger') + btn('importNein', '', 'Cancel') + '</div>';
      frage.scrollIntoView({ block: 'nearest' });
      return;
    }
    const r = SP.act.importSave(text);
    if (r.ok) toast(r.gespeichert ? 'Save imported' : 'Imported, but this browser cannot save it');
    else { toast('Invalid save'); SP.audio.play('error'); }
  }
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'save-file' || !e.target.files[0]) return;
    const fr = new FileReader();
    fr.onload = function () { doImport(String(fr.result)); };
    fr.readAsText(e.target.files[0]);
    e.target.value = '';   // sonst meldet der Browser dieselbe Datei kein zweites Mal
  });
})();
