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
          '<h3>' + x.name + '</h3><p class="dim">' + x.role + '<br>' + plural(x.slots, 'Waffenplatz', 'Waffenplätze') + ' · Tempo ' + x.speed + '</p>' +
          '<p class="dim small">Fassungen: ' + (extras || 'keine') + '</p>' +
          (own ? (id === cur ? '<span class="ok">Aktiv</span>' : btn('selectShip', id, 'Wählen'))
               : btn('buyShip', id, cr(x.price), 'pri', s.credits < x.price)) + '</div>';
      }).join('') + '</div>';

      h += '<div class="card">' + (d.skill ? '<h3>' + d.skill.name + ' <span class="dim">· ' + num(st.cd, 1) + ' s</span></h3><p>' + d.skill.desc + '</p>' : '<h3>Keine Schiffsfähigkeit</h3><p>Dafür drei Waffenplätze für Superwaffen: Kanone mit einer anderen Waffe fusionieren und im Flug per Knopf auslösen.</p>') +
        '<p class="dim">Hülle ' + Math.round(st.hull) + ' · Schild ' + Math.round(st.shield) + ' (+' + num(st.regen, 1) + '/s) · Tempo ' + Math.round(st.speed) + ' · Wendigkeit ×' + num(st.agility, 2) +
        ' · Krit ' + Math.round(st.crit * 100) + ' % · Kühlung ' + num(st.cool, 1) + '/s</p><p class="dim">' + H.energyText(st, SP.shipLoadout(st)) + '</p>' +
        '<p class="dim">Wingmen: ' + s.wing + '/' + SP.WING_MAX + ' – dauerhaft, kommen als seltener Drop im Flug und begleiten jedes Schiff.</p><div class="btns">' + btn('nav', 'werkstatt', 'Waffen und Geräte: zur Werkstatt', 'pri') + '</div></div>';

      h += '<h4>Attribute – ' + d.name + '</h4><p class="dim pad">Im Flug eingesammelte Upgrades füllen die Attribute dieses Schiffs dauerhaft, je Upgrade um ' + plural(SP.DROP_PTS, 'Punkt', 'Punkte') + '. ' +
        'Hier lässt sich jeweils eine ganze Stufe (' + SP.ATTR_PTS + ' Punkte) kaufen. Schaden steigt nur über die Stufe der Waffen.</p>' + SP.ATTRS.filter(function (a) { return SP.attrMax(cur, a.id) > 0; }).map(function (a) {
        const pts = s.ships[cur].attrs[a.id], l = Math.floor(pts / SP.ATTR_PTS), top = SP.attrMax(cur, a.id), max = l >= top, cost = max ? 0 : SP.attrCost(l);
        let pips = ''; const q = SP.attrSchritt(cur, a.id), z = a.id === 'agile' ? function (x) { return '×' + num(x, 2); } : function (x) { return '' + Math.round(x); };
        for (let i = 0; i < Math.max(top, Math.ceil(pts / SP.ATTR_PTS)); i++) {
          const fill = Math.max(0, Math.min(1, pts / SP.ATTR_PTS - i));
          pips += '<i class="' + (fill >= 1 ? 'on' : '') + '">' + (fill > 0 && fill < 1 ? '<u style="width:' + Math.round(fill * 100) + '%"></u>' : '') + '</i>';
        }
        return '<div class="row"><div class="grow"><b>' + a.name + '</b><span class="pips">' + pips + '</span><p class="dim">' + (q ? (a.id === 'agile' ? 'Wendigkeit' : 'Tempo') + ' <b>' + z(q[0]) + (max ? '' : ' → ' + z(q[1])) + '</b>' : a.unit + ' je Stufe') + (a.note ? ' (' + a.note + ')' : '') + (!q && amp(a.id) ? ' · mit Geräten <b>' + (a.id === 'cd' ? '−' : '+') + pct(a.per * (1 + amp(a.id))) + ' %</b>' : '') + ' · ' +
          pts + '/' + top * SP.ATTR_PTS + ' Punkte</p></div>' +
          (max ? '<span class="ok">Max</span>' : btn('upAttr', a.id, cr(cost), '', s.credits < cost)) + '</div>';
      }).join('');
      return h;
    },

    /* Optionen (Kennung der Ansicht: 'spielstand'): Ton, Grafik, Steuerung, dann der Spielstand, ganz unten der Entwicklermodus */
    spielstand: function () {
      const s = SP.save, broken = SP.brokenSave();
      return (broken === null ? '' : '<div class="card"><h3><span class="warn">Hinweis: gespeicherter Spielstand war unlesbar</span></h3>' +
        '<p>Der Inhalt im Speicher dieses Browsers ließ sich nicht lesen, deshalb wurde ein neuer Spielstand begonnen. Der alte Inhalt (' + broken.length + ' Zeichen) ist unverändert aufgehoben und lässt sich unten ins Textfeld holen, um ihn zu sichern oder zu reparieren.</p>' +
        '<div class="btns">' + btn('showBroken', '', 'Alten Inhalt ins Textfeld') + btn('dropBroken', '', 'Alten Inhalt verwerfen', 'danger') + '</div></div>') +
        UI.optionen(false) +
        '<div class="card opt-stand"><h3>Spielstand</h3><p>Wird automatisch in diesem Browser gespeichert. Für ein anderes Gerät: Text kopieren, übertragen und dort importieren.</p>' +
        '<p class="dim">Text und Datei enthalten auch deine letzten Flüge (Ausrüstung, Treffer, Hitze, Energie) als Hilfe fürs Austarieren. Das Spiel sendet nichts; weiter gibst nur du sie.</p>' +
        '<div class="btns">' + btn('copy', '', 'Text kopieren', 'pri') + btn('export', '', 'Als Datei speichern') + '</div>' +
        '<textarea id="save-text" spellcheck="false" placeholder="Spielstand-Text hier einfügen …"></textarea>' +
        '<div class="btns">' + btn('importText', '', 'Text importieren') + '<label class="btn">Datei importieren<input type="file" id="save-file" accept=".json,application/json" hidden></label></div><div id="save-frage" role="alert"></div>' +
        '<details class="opt-weg"><summary>Spielstand löschen …</summary><p>Löscht Credits, Schiffe, Waffen, Kampagnenfortschritt, Endlosläufe und aufgezeichnete Flüge.</p>' + btn('reset', '', 'Spielstand löschen', 'danger') + '</details></div>' +
        '<div class="card opt-dev"><h3>Entwickler</h3><div class="btns">' + btn('devMode', '', 'Entwicklermodus: ' + (s.dev ? 'an' : 'aus')) + (SP.dev() ? btn('nav', 'pruefstand', 'Prüfstand öffnen') : '') + '</div>' +
        '<p class="dim">Zeigt Hilfen zum Ausprobieren: im Rezeptbuch alle Rezepte mit direktem Bauen, im Hauptmenü das Testgelände und den Prüfstand (freies Schiff in jeder Mission, ohne Wirkung auf den Spielstand). Zum Spielen ausgeschaltet lassen.' +
        (SP.devForce !== null ? ' <span class="warn">Gerade durch die Adresszeile (?dev=) ' + (SP.devForce ? 'ein' : 'aus') + 'geschaltet.</span>' : '') + '</p></div>';
    }
  });
  UI.views.hangar.after = drawPreviews;

  /* Die Einstellungen selbst; im Flug (Pause, shell.js) stehen nur sie, ohne Spielstand und Entwicklermodus. */
  UI.optionen = function (flug) {
    const s = SP.save, chip = function (act, arg, label, on, cls) { return '<button class="chip opt' + (cls || '') + (on ? ' on' : '') + '" data-act="' + act + '" data-arg="' + arg + '" aria-pressed="' + on + '">' + label + '</button>'; };
    const say = function (t) { return flug ? '' : '<p class="dim">' + t + '</p>'; };
    return '<div class="card"><h3>Ton</h3>' + volRow('fx', 'Effekte') + volRow('music', 'Musik') + '</div>' +
      '<div class="card"><h3>Grafik</h3><p>Qualität</p><div class="chips">' + [['auto', 'Automatisch'], ['hoch', 'Hoch'], ['spar', 'Sparsam']].map(function (g) { return chip('grafik', g[0], g[1], s.grafik === g[0]); }).join('') + '</div>' +
      '<p>Leuchten</p><div class="chips">' + chip('bloom', 'an', 'an', !!s.bloom) + chip('bloom', 'aus', 'aus', !s.bloom) + '</div>' +
      '<p>Flashes</p><div class="chips">' + chip('blitze', 'an', 'on', s.blitze !== false) + chip('blitze', 'aus', 'reduced', s.blitze === false) + '</div>' + say('Reduced dims everything that lights up the whole screen: explosions, alarms, lightning.') + say('Automatisch senkt Bildschärfe und Teilchenzahl nur, wenn das Bild sonst ruckelt. Sparsam schont Akku und langsame Geräte.') + '</div>' +
      '<div class="card"><h3>Treffer</h3><p>Bildwackeln</p><div class="chips">' + chip('shake', 'an', 'an', s.shake !== false) + chip('shake', 'aus', 'aus', s.shake === false) + '</div>' +
      '<p>Vibration</p><div class="chips">' + chip('vibe', 'an', 'an', s.vibe !== false) + chip('vibe', 'aus', 'aus', s.vibe === false) + '</div>' + say('Vibration gibt es nur auf Geräten und Browsern, die sie unterstützen.') + '</div>' +
      (flug ? '' : '<div class="card"><h3>Verstärkung</h3><div class="chips">' + chip('hilfe', 'an', 'an', s.hilfe !== false) + chip('hilfe', 'aus', 'aus', s.hilfe === false) + '</div>' + say('Nach zwei Niederlagen in einer Mission bekommt dein Schiff mehr Hülle, Schild und Schaden, mit jeder weiteren noch mehr, bis du sie geschafft hast. Ab Mission 7 gibt es nach drei Niederlagen in derselben Etappe mehr Hülle und Schild.') + '</div>') +
      '<div class="card"><h3>Steuerung</h3><p>Ich steuere mit</p><div class="chips">' + ['rechts', 'links'].map(function (v) { return chip('hand', v, v, s.hand === v, ' wbside'); }).join('') + '</div>' +
      say('Alle Knöpfe liegen zusammen unten auf der anderen Seite: Ein Daumen zieht das Schiff, der andere feuert.') + '</div>';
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
    selectShip: function (id) { const r = SP.act.selectShip(id); if (r.ok) UI.leftover(id, r.left); else if (r.why === 'closed') toast('Schiffswechsel erst nach der Mission'); },
    buyShip: function (id) { const r = SP.act.buyShip(id); if (bought(r)) { toast(SP.SHIPS[id].name + ' gekauft'); UI.leftover(id, r.left); } },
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
      if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(function () { toast('In die Zwischenablage kopiert'); }, function () { toast('Text markiert – bitte manuell kopieren'); });
      else toast('Text markiert – bitte manuell kopieren');
    },
    importText: function () { doImport($('save-text').value); },
    importJa: function () { const t = wartend; wartend = ''; $('save-frage').innerHTML = ''; doImport(t, true); },
    importNein: function () { wartend = ''; $('save-frage').innerHTML = ''; },
    showBroken: function () { const t = $('save-text'), b = SP.brokenSave(); if (b !== null) { t.value = b; t.select(); toast('Alter Inhalt steht im Textfeld'); } },
    dropBroken: function (arg, el) {
      if (UI.h.sicher(el, 'Wirklich verwerfen? Nochmal tippen')) { SP.act.dropBrokenSave(); toast('Alter Inhalt verworfen'); }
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
    devMode: function () { SP.act.setDev(!SP.save.dev); toast('Entwicklermodus ' + (SP.save.dev ? 'an' : 'aus')); },
    reset: function (arg, el) {
      const now = Date.now(), t = +el.dataset.sure || 0;
      if (t && now - t < 700) return;   // Doppeltipp ist keine Bestätigung
      if (t) { SP.act.resetSave(); toast('Spielstand gelöscht'); return; }
      el.dataset.sure = now; el.textContent = 'Wirklich alles löschen? Nochmal tippen';
      setTimeout(function () { if (el.isConnected) { delete el.dataset.sure; el.textContent = 'Spielstand löschen'; } }, 6000);
    }
  });
  /* Ein Import ersetzt auch offene Läufe des Endlosmodus: dann erst die Rückfrage mit dem Export davor (sicher = bestätigt) */
  let wartend = '';
  function doImport(text, sicher) {
    if (!text || !text.trim()) { toast('Kein Spielstand-Text vorhanden'); return; }
    const weg = sicher ? '' : UI.importVerlust(text), frage = $('save-frage');
    if (weg && frage) {
      wartend = text;
      frage.innerHTML = '<p class="warn">Offener Endloslauf: ' + weg + '</p><div class="btns">' + btn('export', '', 'Vorher als Datei speichern') + btn('importJa', '', 'Trotzdem importieren', 'danger') + btn('importNein', '', 'Abbrechen') + '</div>';
      frage.scrollIntoView({ block: 'nearest' });
      return;
    }
    const r = SP.act.importSave(text);
    if (r.ok) toast(r.gespeichert ? 'Spielstand importiert' : 'Imported, but this browser cannot save it');
    else { toast('Ungültiger Spielstand'); SP.audio.play('error'); }
  }
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'save-file' || !e.target.files[0]) return;
    const fr = new FileReader();
    fr.onload = function () { doImport(String(fr.result)); };
    fr.readAsText(e.target.files[0]);
    e.target.value = '';   // sonst meldet der Browser dieselbe Datei kein zweites Mal
  });
})();
