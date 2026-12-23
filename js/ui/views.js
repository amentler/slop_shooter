/* Ansichten Kampagne, Hangar und Spielstand mit ihren Aktionen. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h;
  const $ = H.$, btn = H.btn, cr = H.cr, plural = H.plural, pct = H.pct, num = H.num, toast = UI.toast, bought = H.bought, esc = H.esc;

  /* ---------- Ansichten ---------- */
  Object.assign(UI.views, {
    kampagne: function () {
      const s = SP.save;
      return SP.LEVELS.map(function (l, i) {
        const open = i < s.unlocked, done = s.completed[l.id], boss = SP.BOSSES[l.boss];
        return '<div class="card level' + (open ? '' : ' locked') + '" style="--tint:' + esc(l.tint) + '">' +
          '<div class="num">' + (i + 1) + '</div><div class="grow"><h3>' + l.name + (done ? ' <span class="ok">✓</span>' : '') + '</h3>' +
          '<p>' + l.desc + '</p><p class="dim">Endboss: ' + boss.name + ' · Prämie ' + cr(l.reward) + (done || !l.first ? '' : ' · Erstbonus ' + cr(l.first)) +

          ' · Waffen-Drops bis Stufe ' + SP.dropMaxLvl(i + 1) + '</p></div>' +
          (open ? btn('start', i, done ? 'Erneut' : 'Start', 'pri') : '<span class="lock">Gesperrt</span>') + '</div>';
      }).join('');
    },

    hangar: function () {
      const s = SP.save, cur = s.ship, st = SP.shipStats(cur), d = SP.SHIPS[cur], eq = s.ships[cur].eq;
      const amp = function (a) { return SP.attrAmp(cur, a); };
      let h = '<div class="ships">' + Object.keys(SP.SHIPS).map(function (id) {
        const x = SP.SHIPS[id], own = !!s.ships[id];
        const extras = SP.EQ_KINDS.filter(function (k) { return x[SP.EQ_SLOT[k]] > 0; }).map(function (k) {
          const n = x[SP.EQ_SLOT[k]];
          return (n > 1 ? n + '× ' : '') + SP.EQUIP[k].name;
        }).join(', ');
        return '<div class="card ship' + (id === cur ? ' sel' : '') + '" style="--tint:' + esc(x.color) + '">' +
          '<canvas class="prev" data-ship="' + esc(id) + '" width="120" height="100"></canvas>' +
          '<h3>' + x.name + '</h3><p class="dim">' + x.role + '<br>' + plural(x.slots, 'Waffenplatz', 'Waffenplätze') + ' · Tempo ' + x.speed + '</p>' +
          '<p class="dim small">Zusatzplätze: ' + (extras || 'keine') + '</p>' +
          (own ? (id === cur ? '<span class="ok">Aktiv</span>' : btn('selectShip', id, 'Wählen'))
               : btn('buyShip', id, cr(x.price), 'pri', s.credits < x.price)) + '</div>';
      }).join('') + '</div>';

      h += '<div class="card">' + (d.skill ? '<h3>' + d.skill.name + ' <span class="dim">· ' + num(st.cd, 1) + ' s</span></h3><p>' + d.skill.desc + '</p>' : '<h3>Keine Schiffsfähigkeit</h3><p>Dafür drei Waffenplätze für Superwaffen: Kanone mit einer anderen Waffe fusionieren und im Flug per Knopf auslösen.</p>') +
        '<p class="dim">Hülle ' + Math.round(st.hull) + ' · Schild ' + Math.round(st.shield) + ' (+' + num(st.regen, 1) + '/s) · Tempo ' + Math.round(st.speed) + ' · Wendigkeit ×' + num(st.agility, 2) +
        ' · Krit ' + Math.round(st.crit * 100) + ' % · Kühlung ' + num(st.cool, 1) + '/s</p><p class="dim">' + H.energyText(st, SP.shipLoadout(st)) + '</p>' +
        '<p class="dim">Wingmen: ' + s.wing + '/' + SP.WING_MAX + ' – dauerhaft, kommen als seltener Drop im Flug und begleiten jedes Schiff.</p></div>';

      h += '<h4>Ausrüstung – ' + d.name + '</h4><p class="dim pad">Booster, Schildgenerator und Energiegenerator sind als Basisgerät fest eingebaut. Zusatzplätze unterscheiden sich je Schiff und werden durch Kauf gefüllt. ' +
        'Jedes Zusatzgerät lässt sich einzeln bis Stufe ' + SP.EQ_MAX_LVL + ' aufwerten: je Gerätestufe wirkt jeder Punkt des passenden Attributs um ' + Math.round(SP.EQ_STEP * 100) +
        ' % der Grundwirkung stärker. Booster, Schild, Reparatur und Waffenkühler brauchen Energie.</p>' +
        SP.EQ_KINDS.map(function (k) {
          const e = SP.EQUIP[k], max = d[SP.EQ_SLOT[k]], have = eq[k], lv = s.ships[cur].eqLvl[k], base = k === 'boost' || k === 'shield' || k === 'gen';
          let pips = base ? '<i class="on base" title="Basisgerät"></i>' : '', devs = '';
          for (let i = 0; i < max; i++) pips += '<i class="' + (i < have ? 'on' : '') + '"></i>';
          for (let i = 0; i < have; i++) {   // je eingebautem Gerät: Stufe, Wirkung, Aufwertung
            const l = lv[i], top = l >= SP.EQ_MAX_LVL, cost = top ? 0 : SP.eqUpCost(k, i, l);
            const at = SP.ATTRS.filter(function (a) { return a.id === SP.eqAttr(k, i); })[0];   // Attribut, das dieses Gerät verstärkt
            const eff = function (n) {
              if (at) return '+' + pct(at.per * SP.EQ_STEP * n) + ' % ' + at.name + ' je Attributstufe';
              if (k === 'repair') return num(e.rate * (1 + e.per * (n - 1))) + ' ' + e.unit;
              if (k === 'tractor') return String(Math.round((e.reach + e.per * (n - 1)) * 100) / 100).replace('.', ',') + e.unit;
              return '+' + Math.round(e.per * (n - 1) * 100) + ' ' + e.unit;
            };
            devs += '<div class="dev"><div class="grow"><b>' + (e.names ? e.names[i] : e.name + (max > 1 ? ' ' + (i + 1) : '')) + '</b> <span class="lv">Stufe ' + l + '/' + SP.EQ_MAX_LVL + '</span>' +
              '<p class="dim">' + (e.descs ? e.descs[i] + ' ' : '') + eff(l) + (top ? '' : ' → Stufe ' + (l + 1) + ': ' + eff(l + 1)) + '</p></div>' +
              (top ? '<span class="ok">Max</span>' : btn('upEq', k + ':' + i, 'Aufwerten ' + cr(cost), '', s.credits < cost)) + '</div>';
          }
          const next = e.names ? e.names[have] : e.name, desc = e.descs ? e.descs[Math.min(have, e.descs.length - 1)] : e.desc;
          return '<div class="row eqrow"><div class="grow"><b>' + e.name + '</b><span class="pips eq">' + pips + '</span>' +
            '<p class="dim">' + (max === 0 ? 'Dieses Schiff hat dafür keinen Zusatzplatz.' : have >= max ? 'Alle Zusatzplätze belegt.'
              : (e.names ? 'Nächster Platz: <b>' + next + '</b> – ' : '') + desc) + '</p></div>' +
            (max === 0 ? '<span class="lock">–</span>' : have >= max ? '<span class="ok">Voll</span>' : btn('buyEq', k, cr(e.price[have]), '', s.credits < e.price[have])) + '</div>' + devs;
        }).join('');

      h += '<h4>Attribute – ' + d.name + '</h4><p class="dim pad">Im Flug eingesammelte Upgrades füllen die Attribute dieses Schiffs dauerhaft, je Upgrade um ' + plural(SP.DROP_PTS, 'Punkt', 'Punkte') + '. ' +
        'Hier lässt sich jeweils eine ganze Stufe (' + SP.ATTR_PTS + ' Punkte) kaufen. Schaden steigt nur über die Stufe der Waffen.</p>' + SP.ATTRS.filter(function (a) { return SP.attrMax(cur, a.id) > 0; }).map(function (a) {
        const pts = s.ships[cur].attrs[a.id], l = Math.floor(pts / SP.ATTR_PTS), top = SP.attrMax(cur, a.id), max = l >= top, cost = max ? 0 : SP.attrCost(l);
        let pips = '';
        for (let i = 0; i < Math.max(top, Math.ceil(pts / SP.ATTR_PTS)); i++) {
          const fill = Math.max(0, Math.min(1, pts / SP.ATTR_PTS - i));
          pips += '<i class="' + (fill >= 1 ? 'on' : '') + '">' + (fill > 0 && fill < 1 ? '<u style="width:' + Math.round(fill * 100) + '%"></u>' : '') + '</i>';
        }
        return '<div class="row"><div class="grow"><b>' + a.name + '</b><span class="pips">' + pips + '</span><p class="dim">' + a.unit + ' je Stufe' + (a.note ? ' (' + a.note + ')' : '') + (amp(a.id) ? ' · mit Zusatzgeräten <b>' + (a.id === 'cd' ? '−' : '+') + pct(a.per * (1 + amp(a.id))) + ' %</b>' : '') + ' · ' +
          pts + '/' + top * SP.ATTR_PTS + ' Punkte</p></div>' +
          (max ? '<span class="ok">Max</span>' : btn('upAttr', a.id, cr(cost), '', s.credits < cost)) + '</div>';
      }).join('');
      return h;
    },

    spielstand: function () {
      const s = SP.save, broken = SP.brokenSave();
      return (broken === null ? '' : '<div class="card"><h3><span class="warn">Hinweis: gespeicherter Spielstand war unlesbar</span></h3>' +
        '<p>Der Inhalt im Speicher dieses Browsers ließ sich nicht lesen, deshalb wurde ein neuer Spielstand begonnen. Der alte Inhalt (' + broken.length + ' Zeichen) ist unverändert aufgehoben und lässt sich unten ins Textfeld holen, um ihn zu sichern oder zu reparieren.</p>' +
        '<div class="btns">' + btn('showBroken', '', 'Alten Inhalt ins Textfeld') + btn('dropBroken', '', 'Alten Inhalt verwerfen', 'danger') + '</div></div>') +
        '<div class="card"><h3>Gerätewechsel</h3><p>Der Fortschritt wird automatisch in diesem Browser gespeichert. Für ein anderes Gerät: Text kopieren, übertragen und dort importieren. Der Datei-Export funktioniert nur, wenn der Browser Downloads erlaubt.</p>' +
        '<div class="btns">' + btn('copy', '', 'Text kopieren', 'pri') + btn('export', '', 'Als Datei exportieren') + '</div>' +
        '<textarea id="save-text" spellcheck="false" placeholder="Spielstand-Text hier einfügen …"></textarea>' +
        '<div class="btns">' + btn('importText', '', 'Text importieren') + '<label class="btn">Datei importieren<input type="file" id="save-file" accept=".json,application/json" hidden></label></div></div>' +
        '<div class="card"><h3>Grafik</h3><div class="btns">' + btn('bloom', '', 'Bloom-Effekt: ' + (s.bloom ? 'an' : 'aus')) + '</div>' +
        '<p class="dim">Auf langsamen Geräten läuft das Spiel ohne Bloom flüssiger.</p></div>' +
        '<div class="card"><h3>Entwickler</h3><div class="btns">' + btn('devMode', '', 'Entwicklermodus: ' + (s.dev ? 'an' : 'aus')) + '</div>' +
        '<p class="dim">Zeigt Hilfen zum Ausprobieren: im Rezeptbuch alle Rezepte mit direktem Bauen, im Hauptmenü das Testgelände. Zum Spielen ausgeschaltet lassen.' +
        (SP.devForce !== null ? ' <span class="warn">Gerade durch die Adresszeile (?dev=) ' + (SP.devForce ? 'ein' : 'aus') + 'geschaltet.</span>' : '') + '</p></div>' +
        '<div class="card"><h3>Ton</h3>' + volRow('fx', 'Effekte') + volRow('music', 'Musik') + '<p class="dim">Ton und Musik entstehen im Browser und starten mit dem ersten Tippen oder Klicken.</p></div>' +
        '<div class="card"><h3>Zurücksetzen</h3><p class="dim">Löscht Credits, Schiffe, Waffen und Kampagnenfortschritt.</p><div class="btns">' + btn('reset', '', 'Spielstand löschen', 'danger') + '</div></div>';
    }
  });
  UI.views.hangar.after = drawPreviews;

  /* Lautstärke in Stufen (aus / leise / mittel / laut) für Effekte ('fx') oder Musik ('music'). */
  function volRow(kind, label) {
    return '<p>' + label + '</p><div class="chips">' + SP.audio.LEVELS.map(function (n, i) {
      return '<button class="chip' + (SP.audio.getVolume(kind) === i ? ' on' : '') + '" data-act="vol" data-arg="' + kind + ':' + i + '">' + n + '</button>';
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
    selectShip: function (id) { const r = SP.act.selectShip(id); if (r.ok) UI.leftover(id, r.left); },
    buyShip: function (id) { const r = SP.act.buyShip(id); if (bought(r)) { toast(SP.SHIPS[id].name + ' gekauft'); UI.leftover(id, r.left); } },
    upAttr: function (id) { bought(SP.act.buyAttr(id)); },   // kauft eine ganze Stufe (ATTR_PTS Punkte)
    buyEq: function (k) {
      const r = SP.act.buyEq(k), e = SP.EQUIP[k];
      if (bought(r)) toast((e.names ? e.names[r.slot] : e.name) + ' eingebaut');
    },
    upEq: function (arg) {   // einzelnes Zusatzgerät aufwerten ("art:platz")
      const p = arg.split(':'), k = p[0], i = +p[1], r = SP.act.upEq(k, i);
      if (bought(r)) toast((SP.EQUIP[k].names ? SP.EQUIP[k].names[i] : SP.EQUIP[k].name) + ' auf Stufe ' + r.lvl);
    },

    /* Spielstand */
    'export': function () {
      $('save-text').value = SP.exportSave();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([SP.exportSave()], { type: 'application/json' }));
      a.download = SP.META.exportFile;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    },
    copy: function () {
      const t = $('save-text'); t.value = SP.exportSave(); t.select();
      if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(function () { toast('In die Zwischenablage kopiert'); }, function () { toast('Text markiert – bitte manuell kopieren'); });
      else toast('Text markiert – bitte manuell kopieren');
    },
    importText: function () { doImport($('save-text').value); },
    showBroken: function () { const t = $('save-text'), b = SP.brokenSave(); if (b !== null) { t.value = b; t.select(); toast('Alter Inhalt steht im Textfeld'); } },
    dropBroken: function (arg, el) {
      if (el.dataset.sure) { SP.act.dropBrokenSave(); toast('Alter Inhalt verworfen'); return; }
      el.dataset.sure = '1'; el.textContent = 'Wirklich verwerfen? Nochmal tippen';
    },
    /* Die Handlung schreibt die Lautstärke in den Spielstand, der Ton wendet sie von dort an. */
    vol: function (arg) { const p = arg.split(':'); SP.act.setVolume(p[0], +p[1]); SP.audio.setVolume(); SP.audio.play(p[0] === 'fx' ? 'pickUp' : 'click'); },
    bloom: function () { SP.act.setBloom(!SP.save.bloom); },
    devMode: function () { SP.act.setDev(!SP.save.dev); toast('Entwicklermodus ' + (SP.save.dev ? 'an' : 'aus')); },
    reset: function (arg, el) {
      if (el.dataset.sure) { SP.act.resetSave(); toast('Spielstand gelöscht'); return; }
      el.dataset.sure = '1'; el.textContent = 'Wirklich alles löschen? Nochmal tippen';
    }
  });
  function doImport(text) {
    if (!text || !text.trim()) { toast('Kein Spielstand-Text vorhanden'); return; }
    if (SP.act.importSave(text).ok) toast('Spielstand importiert');
    else { toast('Ungültiger Spielstand'); SP.audio.play('error'); }
  }
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'save-file' || !e.target.files[0]) return;
    const fr = new FileReader();
    fr.onload = function () { doImport(String(fr.result)); };
    fr.readAsText(e.target.files[0]);
  });
})();
