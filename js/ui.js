/* Starfall Protocol – Menüs: Kampagne, Hangar, Werkstatt, Spielstand, Testgelände. */
(function () {
  'use strict';
  const SP = window.SP;
  const UI = SP.ui = {};
  let view = 'menu', lastIdx = 0, toastT = 0;
  const $ = function (id) { return document.getElementById(id); };
  const TITLES = { kampagne: 'Kampagne', hangar: 'Hangar', werkstatt: 'Werkstatt', spielstand: 'Spielstand' };
  const FORMS = { bullet: 'Projektil', orb: 'Energieblase', flame: 'Flammenwerfer', beam: 'Strahl' };

  function screen(id) {
    document.querySelectorAll('.screen').forEach(function (el) { el.classList.toggle('on', el.id === 'scr-' + id); });
  }
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }
  function btn(act, arg, label, cls, disabled) {
    return '<button class="btn ' + (cls || '') + '" data-act="' + act + '" data-arg="' + (arg == null ? '' : arg) + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>';
  }
  function cr(n) { return '<span class="cr">◈ ' + n + '</span>'; }
  function pay(cost) {
    if (SP.save.credits < cost) { toast('Nicht genug Credits'); return false; }
    SP.save.credits -= cost; return true;
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function wname(k) { const p = SP.parseKey(k); return SP.MODULES[p.id].name + (p.lvl > 1 ? ' ' + p.lvl : ''); }

  UI.show = function (v) {
    view = v;
    if (v === 'menu') { screen('menu'); return; }
    screen('panel');
    $('panel-title').textContent = TITLES[v];
    UI.render();
    $('panel-body').scrollTop = 0;
  };
  UI.render = function () {
    if (!TITLES[view]) return;
    $('panel-credits').innerHTML = cr(SP.save.credits);
    $('panel-body').innerHTML = R[view]();
    if (view === 'hangar') drawPreviews();
  };

  /* Kennzahlen einer Waffe ("id:stufe") als Textzeile. */
  function weaponLine(k, st) {
    const w = SP.buildWeapon(k, st || SP.shipStats(SP.save.ship)), fx = [];
    if (w.pierce > 0) fx.push(w.pierce > 50 ? 'durchdringt alles' : 'Durchschlag ' + w.pierce);
    if (w.burn > 0) fx.push('Brand ' + w.burn.toFixed(0) + '/s');
    if (w.explode > 0 && w.form !== 'flame' && w.form !== 'beam') fx.push('Explosion ' + w.explode);
    return FORMS[w.form] + ' · Schaden ' + w.dmg.toFixed(1) + ' · ' + w.rate.toFixed(1) + '/s' + (w.count > 1 ? ' · ' + w.count + ' Geschosse' : '') +
      ' · DPS ' + w.dps.toFixed(0) + ' · Hitze ' + w.heat + '/s' + (fx.length ? ' · ' + fx.join(' · ') : '');
  }
  function heatText(ws, st) {
    const h = SP.heatInfo(ws, st);
    return 'Hitze ' + h.gen.toFixed(1) + '/s bei Kühlung ' + h.cool.toFixed(1) + '/s – ' +
      (h.secs === Infinity ? '<span class="ok">Dauerfeuer möglich</span>' : '<span class="warn">überhitzt nach ' + h.secs.toFixed(0) + ' s</span>');
  }
  /* Energiebilanz bei voller Last: Schub, Schild lädt, Reparatur läuft, alle Waffenkühler aktiv. */
  function energyText(st, ws) {
    let need = st.drawBoost + st.drawShield + st.drawRepair;
    (ws || []).forEach(function (w) { need += w.draw || 0; });
    return 'Energie ' + st.energyGen.toFixed(1) + '/s erzeugt, Spitzenbedarf ' + need + '/s (Speicher ' + st.energyCap + ') – ' +
      (st.energyGen >= need ? '<span class="ok">Versorgung reicht</span>'
        : '<span class="warn">bei Dauerlast leer nach ' + (st.energyCap / (need - st.energyGen)).toFixed(0) + ' s</span>');
  }

  /* ---------- Ansichten ---------- */
  const R = {
    kampagne: function () {
      const s = SP.save;
      return SP.LEVELS.map(function (l, i) {
        const open = i < s.unlocked, done = s.completed[l.id], boss = SP.BOSSES[l.boss];
        return '<div class="card level' + (open ? '' : ' locked') + '" style="--tint:' + l.tint + '">' +
          '<div class="num">' + (i + 1) + '</div><div class="grow"><h3>' + l.name + (done ? ' <span class="ok">✓</span>' : '') + '</h3>' +
          '<p>' + l.desc + '</p><p class="dim">Endboss: ' + boss.name + ' · Prämie ' + cr(l.reward) +
          ' · Waffen-Drops bis Stufe ' + (i + 1 >= SP.WEAPON_DROP.lvl2From ? 2 : 1) + '</p></div>' +
          (open ? btn('start', i, done ? 'Erneut' : 'Start', 'pri') : '<span class="lock">Gesperrt</span>') + '</div>';
      }).join('');
    },

    hangar: function () {
      const s = SP.save, sel = s.ship, st = SP.shipStats(sel), d = SP.SHIPS[sel], eq = s.ships[sel].eq;
      let h = '<div class="ships">' + Object.keys(SP.SHIPS).map(function (id) {
        const x = SP.SHIPS[id], own = !!s.ships[id];
        const extras = SP.EQ_KINDS.filter(function (k) { return x[SP.EQ_SLOT[k]] > 0; }).map(function (k) {
          const n = x[SP.EQ_SLOT[k]];
          return (n > 1 ? n + '× ' : '') + SP.EQUIP[k].name;
        }).join(', ');
        return '<div class="card ship' + (id === sel ? ' sel' : '') + '" style="--tint:' + x.color + '">' +
          '<canvas class="prev" data-ship="' + id + '" width="120" height="100"></canvas>' +
          '<h3>' + x.name + '</h3><p class="dim">' + x.role + '<br>' + plural(x.slots, 'Waffenplatz', 'Waffenplätze') + ' · Tempo ' + x.speed + '</p>' +
          '<p class="dim small">Zusatzplätze: ' + (extras || 'keine') + '</p>' +
          (own ? (id === sel ? '<span class="ok">Aktiv</span>' : btn('selectShip', id, 'Wählen'))
               : btn('buyShip', id, cr(x.price), 'pri', s.credits < x.price)) + '</div>';
      }).join('') + '</div>';

      h += '<div class="card"><h3>' + d.skill.name + ' <span class="dim">· ' + st.cd.toFixed(1) + ' s</span></h3><p>' + d.skill.desc + '</p>' +
        '<p class="dim">Hülle ' + Math.round(st.hull) + ' · Schild ' + Math.round(st.shield) + ' (+' + st.regen.toFixed(1) + '/s) · Tempo ' + Math.round(st.speed) +
        ' · Krit ' + Math.round(st.crit * 100) + ' % · Kühlung ' + st.cool.toFixed(1) + '/s</p><p class="dim">' + energyText(st, SP.shipLoadout(st)) + '</p>' +
        '<p class="dim">Wingmen: ' + s.wing + '/' + SP.WING_MAX + ' – dauerhaft, kommen als seltener Drop im Flug und begleiten jedes Schiff.</p></div>';

      h += '<h4>Ausrüstung – ' + d.name + '</h4><p class="dim pad">Booster, Schildgenerator und Energiegenerator sind als Basisgerät fest eingebaut. Zusatzplätze unterscheiden sich je Schiff und werden durch Kauf gefüllt. ' +
        'Booster, Schild, Reparatur und Waffenkühler brauchen Energie – mehr davon lohnt sich nur mit genug Generatoren.</p>' +
        SP.EQ_KINDS.map(function (k) {
          const e = SP.EQUIP[k], max = d[SP.EQ_SLOT[k]], have = eq[k], base = k === 'boost' || k === 'shield' || k === 'gen';
          let pips = base ? '<i class="on base" title="Basisgerät"></i>' : '';
          for (let i = 0; i < max; i++) pips += '<i class="' + (i < have ? 'on' : '') + '"></i>';
          const next = e.names ? e.names[have] : e.name, desc = e.descs ? e.descs[Math.min(have, e.descs.length - 1)] : e.desc;
          const owned = e.names && have ? ' <span class="dim">(' + e.names.slice(0, have).join(', ') + ')</span>' : '';
          return '<div class="row"><div class="grow"><b>' + e.name + '</b><span class="pips eq">' + pips + '</span>' + owned +
            '<p class="dim">' + (max === 0 ? 'Dieses Schiff hat dafür keinen Zusatzplatz.' : have >= max ? 'Alle Zusatzplätze belegt. ' + desc
              : (e.names ? 'Nächster Platz: <b>' + next + '</b> – ' : '') + desc) + '</p></div>' +
            (max === 0 ? '<span class="lock">–</span>' : have >= max ? '<span class="ok">Voll</span>' : btn('buyEq', k, cr(e.price[have]), '', s.credits < e.price[have])) + '</div>';
        }).join('');

      h += '<h4>Attribute – ' + d.name + '</h4><p class="dim pad">Im Flug eingesammelte Upgrades füllen die Attribute dieses Schiffs dauerhaft, je Upgrade um einen Punkt. ' +
        'Hier lässt sich jeweils eine ganze Stufe (' + SP.ATTR_PTS + ' Punkte) kaufen. Schaden steigt nur über die Stufe der Waffen.</p>' + SP.ATTRS.map(function (a) {
        const pts = s.ships[sel].attrs[a.id], l = Math.floor(pts / SP.ATTR_PTS), max = l >= SP.ATTR_MAX, cost = max ? 0 : SP.attrCost(l);
        let pips = '';
        for (let i = 0; i < SP.ATTR_MAX; i++) {
          const fill = Math.max(0, Math.min(1, pts / SP.ATTR_PTS - i));
          pips += '<i class="' + (fill >= 1 ? 'on' : '') + '">' + (fill > 0 && fill < 1 ? '<u style="width:' + Math.round(fill * 100) + '%"></u>' : '') + '</i>';
        }
        return '<div class="row"><div class="grow"><b>' + a.name + '</b><span class="pips">' + pips + '</span><p class="dim">' + a.unit + ' je Stufe · ' +
          pts + '/' + SP.ATTR_MAX * SP.ATTR_PTS + ' Punkte</p></div>' +
          (max ? '<span class="ok">Max</span>' : btn('upAttr', a.id, cr(cost), '', s.credits < cost)) + '</div>';
      }).join('');
      return h;
    },

    werkstatt: function () {
      const s = SP.save, ship = SP.SHIPS[s.ship], st = SP.shipStats(s.ship), done = SP.completedCount(), wcool = s.ships[s.ship].wcool;
      const slots = SP.activeSlots(), co = SP.coSlot(), ws = SP.shipLoadout(st), hasFree = slots.indexOf(null) >= 0;
      let dps = 0;
      ws.forEach(function (w) { dps += w.dps; });
      const slotBox = function (k, label, act, arg, ci) {
        const w = k && SP.buildWeapon(k, st), heat = w ? w.heat * (wcool[ci] ? 1 - SP.WCOOL.cut : 1) : 0;
        return '<div class="slotbox"><button class="slot' + (k ? ' full' : '') + '" style="--tint:' + (w ? w.color : '#4dd8ff') + '" data-act="' + act + '" data-arg="' + arg + '"' + (k ? '' : ' disabled') + '>' +
          '<small>' + label + '</small>' + (w ? w.name + ' <em>✕</em><span>DPS ' + w.dps.toFixed(0) + ' · Hitze ' + heat.toFixed(1) + '</span>' : 'leer') + '</button>' +
          (wcool[ci] ? '<span class="wc on">Waffenkühler · −' + Math.round(SP.WCOOL.cut * 100) + ' % Hitze · ' + SP.WCOOL.draw + ' Energie/s</span>'
            : '<button class="wc" data-act="buyWcool" data-arg="' + ci + '"' + (s.credits < SP.WCOOL.price ? ' disabled' : '') + '>Waffenkühler ' + cr(SP.WCOOL.price) + '</button>') + '</div>';
      };
      let h = '<div class="card weapon" style="--tint:' + ship.color + '"><h3>Bewaffnung – ' + ship.name +
        ' <span class="dim">· ' + plural(ship.slots, 'Waffenplatz', 'Waffenplätze') + '</span></h3><div class="slots">';
      slots.forEach(function (k, i) { h += slotBox(k, 'Platz ' + (i + 1), 'clearSlot', i, i); });
      if (SP.hasCopilot()) h += slotBox(co, 'Co-Pilot · zielt selbst', 'clearCo', '', SP.CO_SLOT);
      h += '</div><p class="dim">Gesamt-DPS ' + dps.toFixed(0) + ' · ' + heatText(ws, st) + '</p><p class="dim">' + energyText(st, ws) + '</p>' +
        '<p class="dim">Jeder Platz trägt eine eigene Waffe, alle feuern gleichzeitig. Jeder Platz hat einen Kühlplatz: ein Waffenkühler halbiert die Hitze dieser Waffe, zieht aber Energie. ' +
        'Im Flug lassen sich Waffen einzeln abschalten (Schaltflächen unten links oder Tasten 1–6).' +
        (ship.xCopilot && !SP.hasCopilot() ? ' Ein Co-Pilot-Sitz (Hangar) bringt einen weiteren, selbst zielenden Waffenplatz.' : '') + '</p></div>';

      /* Inventar */
      const order = Object.keys(SP.MODULES);
      const keys = Object.keys(s.inv).sort(function (a, b) {
        const pa = SP.parseKey(a), pb = SP.parseKey(b);
        return order.indexOf(pa.id) - order.indexOf(pb.id) || pb.lvl - pa.lvl;
      });
      h += '<h4>Inventar</h4><p class="dim pad">Zwei gleiche Waffen derselben Stufe verschmelzen zur nächsten Stufe (+' + Math.round((SP.LVL_DMG - 1) * 100) +
        ' % Schaden, bis Stufe ' + SP.WEAPON_MAX_LVL + '). Jede Waffe lässt sich wieder teilen, jede Fusion wieder in ihre Zutaten zerlegen.</p>' +
        keys.map(function (k) {
          const p = SP.parseKey(k), d = SP.MODULES[p.id], n = s.inv[k], free = SP.freeCount(k), r = SP.fusionRoutes(p.id)[0];
          let acts = '';
          if (free > 0) {
            acts += btn('equipW', k, 'Ausrüsten', 'pri', !hasFree);
            if (SP.hasCopilot()) acts += btn('equipCo', k, 'An Co-Pilot');
          }
          if (p.lvl < SP.WEAPON_MAX_LVL) acts += btn('merge', k, '2 → Stufe ' + (p.lvl + 1), '', n < 2);
          if (p.lvl > 1) acts += btn('split', k, 'Teilen → 2× Stufe ' + (p.lvl - 1));
          if (r) acts += btn('unfuse', k, 'Zerlegen');
          return '<div class="card mod' + (free < n ? ' sel' : '') + '" style="--tint:' + d.color + '"><div class="grow">' +
            '<h3>' + d.name + ' <span class="lv">Stufe ' + p.lvl + '</span> <span class="cnt">× ' + n + '</span></h3>' +
            '<p class="dim">' + (free < n ? (n - free) + ' ausgerüstet · ' : '') + weaponLine(k, st) + '</p>' +
            (r ? '<p class="dim">Zerlegen ergibt: ' + SP.MODULES[r[0]].name + ' + ' + SP.MODULES[r[1]].name + ' (je Stufe ' + p.lvl + ')</p>' : '') +
            '</div><div class="acts">' + acts + '</div></div>';
        }).join('');

      /* Kaufen */
      h += '<h4>Basiswaffen kaufen</h4><p class="dim pad">Immer Stufe 1. Im Flug droppen dieselben Waffen, ab Mission ' + SP.WEAPON_DROP.lvl2From + ' auch auf Stufe 2.</p>' +
        order.filter(function (id) { return !SP.MODULES[id].from; }).map(function (id) {
          const d = SP.MODULES[id], locked = d.unlock > done;
          return '<div class="card mod' + (locked ? ' locked' : '') + '" style="--tint:' + d.color + '"><div class="grow"><h3>' + d.name + '</h3><p class="dim">' + d.desc + '</p></div>' +
            '<div class="acts">' + (locked ? '<span class="lock">Nach Mission ' + d.unlock + '</span>' : btn('buyW', id, cr(d.price), 'pri', s.credits < d.price)) + '</div></div>';
        }).join('');

      /* Fusion */
      const fusion = function (n) {
        return order.filter(function (id) { return SP.MODULES[id].from && SP.MODULES[id].from.length === n; }).map(function (id) {
          const d = SP.MODULES[id], lvl = SP.fuseLevel(id), fee = SP.FUSE_FEE[n], use = lvl ? SP.fuseRoute(id, lvl) : null;
          const routes = SP.fusionRoutes(id).map(function (r) {
            const ok = use && use[0] === r[0] && use[1] === r[1];
            return '<span class="' + (ok ? 'ok' : '') + '">' + SP.MODULES[r[0]].name + ' + ' + SP.MODULES[r[1]].name + '</span>';
          }).join(' <span class="or">oder</span> ');
          return '<div class="card mod' + (lvl ? '' : ' locked') + '" style="--tint:' + d.color + '"><div class="grow"><h3>' + d.name + '</h3>' +
            '<p class="dim">' + routes + '</p><p>' + d.desc + '</p></div><div class="acts">' +
            (lvl ? btn('fuse', id, 'Fusion Stufe ' + lvl + ' ' + cr(fee), 'pri', s.credits < fee) : '<span class="lock">Zutaten fehlen</span>') + '</div></div>';
        }).join('');
      };
      h += '<h4>Fusion</h4><p class="dim pad">Zwei verschiedene Basiswaffen derselben Stufe verschmelzen zu einer neuen Waffe dieser Stufe. Die Zutaten werden verbraucht.</p>' + fusion(2);
      h += '<h4>Dreifach-Fusion</h4><p class="dim pad">Eine Fusion plus eine dritte Basiswaffe derselben Stufe. Jeder der angegebenen Wege führt zum selben Ergebnis.</p>' + fusion(3);
      return h;
    },

    spielstand: function () {
      const s = SP.save;
      return '<div class="card"><h3>Gerätewechsel</h3><p>Der Fortschritt wird automatisch in diesem Browser gespeichert. Für ein anderes Gerät: Text kopieren, übertragen und dort importieren. Der Datei-Export funktioniert nur, wenn der Browser Downloads erlaubt.</p>' +
        '<div class="btns">' + btn('copy', '', 'Text kopieren', 'pri') + btn('export', '', 'Als Datei exportieren') + '</div>' +
        '<textarea id="save-text" spellcheck="false" placeholder="Spielstand-Text hier einfügen …"></textarea>' +
        '<div class="btns">' + btn('importText', '', 'Text importieren') + '<label class="btn">Datei importieren<input type="file" id="save-file" accept=".json,application/json" hidden></label></div></div>' +
        '<div class="card"><h3>Grafik</h3><div class="btns">' + btn('bloom', '', 'Bloom-Effekt: ' + (s.bloom ? 'an' : 'aus')) + '</div>' +
        '<p class="dim">Auf langsamen Geräten läuft das Spiel ohne Bloom flüssiger.</p></div>' +
        '<div class="card"><h3>Zurücksetzen</h3><p class="dim">Löscht Credits, Schiffe, Waffen und Kampagnenfortschritt.</p><div class="btns">' + btn('reset', '', 'Spielstand löschen', 'danger') + '</div></div>';
    }
  };

  function drawPreviews() {
    document.querySelectorAll('canvas.prev').forEach(function (c) {
      const x = c.getContext('2d');
      x.clearRect(0, 0, c.width, c.height);
      SP.drawShip(x, c.dataset.ship, 60, 48, 2.2, 0.03);
    });
  }

  /* ---------- Aktionen ---------- */
  function changed() { SP.persist(); UI.render(); }
  const A = {
    nav: function (v) { UI.show(v); },
    back: function () { UI.show('menu'); },
    start: function (i) {
      lastIdx = i === 'test' ? 'test' : +i;
      $('overlay').className = ''; $('overlay').innerHTML = '';
      document.body.classList.toggle('testing', lastIdx === 'test');
      $('testpanel').classList.remove('open');
      screen('game'); SP.game.start(lastIdx);
      if (lastIdx === 'test') renderTest();
    },
    toggleWeapon: function (i) { SP.game.toggleWeapon(+i); },

    /* Testgelände */
    testMod: function (id) {
      const m = SP.game.getTestMods().slice(), i = m.indexOf(id);
      if (i >= 0) m.splice(i, 1);
      else { if (m.length >= SP.MAX_SLOTS) m.shift(); m.push(id); }
      SP.game.setTestMods(m); renderTest();
    },
    testClear: function () { SP.game.setTestMods([]); renderTest(); },
    testLvl: function (l) { SP.game.testLvl(+l); renderTest(); },
    testCo: function () { SP.game.testCo(!SP.game.testCo()); renderTest(); },
    testGrant: function (type) { SP.game.grant(type); },
    testPanel: function () { // nur auf schmalen Bildschirmen: Liste als Überlagerung, Spiel pausiert solange
      const open = $('testpanel').classList.toggle('open');
      SP.game.setPaused(open); $('overlay').className = ''; $('overlay').innerHTML = '';
    },

    /* Hangar */
    selectShip: function (id) { if (SP.save.ships[id]) { SP.save.ship = id; changed(); } },
    buyShip: function (id) {
      const s = SP.save;
      if (s.ships[id] || !pay(SP.SHIPS[id].price)) return;
      SP.newShip(id); s.ship = id; toast(SP.SHIPS[id].name + ' gekauft'); changed();
    },
    upAttr: function (id) { // kauft eine ganze Stufe (ATTR_PTS Punkte)
      const s = SP.save, lvl = Math.floor(s.ships[s.ship].attrs[id] / SP.ATTR_PTS);
      if (lvl >= SP.ATTR_MAX || !pay(SP.attrCost(lvl))) return;
      SP.addAttrPoints(s.ship, id, SP.ATTR_PTS); changed();
    },
    buyEq: function (k) {
      const s = SP.save, e = SP.EQUIP[k], eq = s.ships[s.ship].eq, max = SP.SHIPS[s.ship][SP.EQ_SLOT[k]];
      if (!e || eq[k] >= max || !pay(e.price[eq[k]])) return;
      toast((e.names ? e.names[eq[k]] : e.name) + ' eingebaut'); eq[k]++; changed();
    },

    /* Werkstatt */
    buyW: function (id) {
      const d = SP.MODULES[id];
      if (!d || d.from || d.unlock > SP.completedCount() || !pay(d.price)) return;
      SP.invAdd(id, 1, 1); toast(d.name + ' gekauft'); changed();
    },
    buyWcool: function (i) {
      const wc = SP.save.ships[SP.save.ship].wcool;
      if (wc[+i] || !pay(SP.WCOOL.price)) return;
      wc[+i] = 1; toast('Waffenkühler eingebaut'); changed();
    },
    equipW: function (k) { if (SP.equip(k)) changed(); else toast('Kein freier Waffenplatz – erst einen Platz leeren'); },
    equipCo: function (k) { if (SP.equipCo(k)) changed(); },
    clearSlot: function (i) { SP.save.slots[+i] = null; changed(); },
    clearCo: function () { SP.clearCo(); changed(); },
    merge: function (k) { if (SP.merge(k)) { const p = SP.parseKey(k); toast(SP.MODULES[p.id].name + ' Stufe ' + (p.lvl + 1) + ' hergestellt'); changed(); } },
    split: function (k) { if (SP.split(k)) changed(); },
    unfuse: function (k) { if (SP.unfuse(k)) { toast(wname(k) + ' zerlegt'); changed(); } },
    fuse: function (id) {
      const d = SP.MODULES[id], lvl = SP.fuseLevel(id);
      if (!d.from || !lvl || !pay(SP.FUSE_FEE[d.from.length])) return;
      SP.fuse(id, lvl); toast('Fusion erfolgreich: ' + d.name + ' Stufe ' + lvl); changed();
    },

    /* Spielstand */
    'export': function () {
      $('save-text').value = SP.exportSave();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([SP.exportSave()], { type: 'application/json' }));
      a.download = 'starfall-protocol-spielstand.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    },
    copy: function () {
      const t = $('save-text'); t.value = SP.exportSave(); t.select();
      if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(function () { toast('In die Zwischenablage kopiert'); }, function () { toast('Text markiert – bitte manuell kopieren'); });
      else toast('Text markiert – bitte manuell kopieren');
    },
    importText: function () { doImport($('save-text').value); },
    bloom: function () { SP.save.bloom = !SP.save.bloom; changed(); },
    reset: function (arg, el) {
      if (el.dataset.sure) { SP.resetSave(); toast('Spielstand gelöscht'); UI.render(); return; }
      el.dataset.sure = '1'; el.textContent = 'Wirklich alles löschen? Nochmal tippen';
    },

    /* Spiel */
    pause: function () { SP.game.setPaused(true); },
    resume: function () { SP.game.setPaused(false); },
    retry: function () { A.start(lastIdx); },
    next: function () { A.start(lastIdx + 1); },
    quit: function () { leave(); UI.show(lastIdx === 'test' ? 'menu' : 'kampagne'); },
    werkstatt: function () { leave(); UI.show('werkstatt'); }
  };
  function leave() { SP.game.stop(); document.body.classList.remove('testing'); $('testpanel').classList.remove('open'); }
  function doImport(text) {
    if (!text || !text.trim()) { toast('Kein Spielstand-Text vorhanden'); return; }
    if (SP.importSave(text)) { toast('Spielstand importiert'); UI.render(); }
    else toast('Ungültiger Spielstand');
  }

  /* Seitenleiste des Testgeländes: alle Waffen frei kombinierbar, nichts wird gespeichert. */
  function renderTest() {
    const G = SP.game, mods = G.getTestMods(), lvl = G.testLvl(), st = G.stats() || SP.shipStats(SP.save.ship), ws = G.weapons();
    let dps = 0, lv = '';
    ws.forEach(function (w) { dps += w.dps; });
    for (let i = 1; i <= SP.WEAPON_MAX_LVL; i++) lv += '<button class="chip num' + (i === lvl ? ' on' : '') + '" data-act="testLvl" data-arg="' + i + '">' + i + '</button>';
    const group = function (title, test) {
      return '<h4>' + title + '</h4><div class="chips">' + Object.keys(SP.MODULES).filter(function (id) { return test(SP.MODULES[id]); }).map(function (id) {
        const d = SP.MODULES[id];
        return '<button class="chip' + (mods.indexOf(id) >= 0 ? ' on' : '') + '" style="--tint:' + d.color + '" data-act="testMod" data-arg="' + id + '" title="' + d.desc + '">' + d.name + '</button>';
      }).join('') + '</div>';
    };
    $('testpanel').innerHTML = '<div class="tp-head"><h3>Testgelände</h3>' + btn('testPanel', '', 'Schließen', 'tp-close') + btn('quit', '', 'Beenden') + '</div>' +
      '<p class="dim">Bis zu ' + SP.MAX_SLOTS + ' Waffen antippen, unabhängig vom Schiff. Nichts wird gespeichert, Gegner sind harmlos.</p>' +
      '<div class="card weapon">' + ws.map(function (w) {
        return '<p style="color:' + w.color + '"><b>' + w.name + '</b></p><p class="dim">' + weaponLine(w.key, st) + '</p>';
      }).join('') + '<p class="dim"><b>Gesamt-DPS ' + dps.toFixed(0) + '</b> · ' + heatText(ws, st) + '</p>' +
      (mods.length ? btn('testClear', '', 'Alle ablegen') : '') + '</div>' +
      '<h4>Waffenstufe</h4><div class="chips">' + lv + '</div>' +
      '<h4>Co-Pilot</h4><div class="chips"><button class="chip' + (G.testCo() ? ' on' : '') + '" data-act="testCo"' + (mods.length < 2 ? ' disabled' : '') + '>Zuletzt gewählte Waffe zielt selbst</button></div>' +
      group('Basiswaffen', function (d) { return !d.from; }) +
      group('Fusion', function (d) { return d.from && d.from.length === 2; }) +
      group('Dreifach-Fusion', function (d) { return d.from && d.from.length === 3; }) +
      '<h4>Drops auslösen</h4><div class="chips">' + Object.keys(SP.PICKUPS).map(function (k) {
        const d = SP.PICKUPS[k];
        return '<button class="chip" style="--tint:' + d.color + '" data-act="testGrant" data-arg="' + k + '">' + d.sym + ' · ' + d.name + '</button>';
      }).join('') + '</div>';
  }
  UI.onWeapons = function () { if (document.body.classList.contains('testing')) renderTest(); };

  /* ---------- Rückmeldungen aus dem Spiel ---------- */
  UI.onPause = function (v) {
    const o = $('overlay');
    if (!v) { o.className = ''; o.innerHTML = ''; return; }
    if ($('testpanel').classList.contains('open')) return;
    o.className = 'on';
    o.innerHTML = '<div class="box"><h2>Pause</h2>' + btn('resume', '', 'Weiter', 'pri') + btn('retry', '', 'Neustart') + btn('quit', '', lastIdx === 'test' ? 'Testgelände verlassen' : 'Mission abbrechen') +
      '<p class="dim">Steuerung: Ziehen oder WASD/Pfeiltasten · Skill: Schaltfläche oder Leertaste · Waffen schalten: 1–6 · Pause: P/Esc</p></div>';
  };
  UI.onMissionEnd = function (r) {
    const o = $('overlay'), more = r.win && r.idx + 1 < SP.LEVELS.length;
    o.className = 'on';
    o.innerHTML = '<div class="box ' + (r.win ? 'win' : 'lose') + '"><h2>' + (r.win ? 'Mission erfüllt' : 'Schiff zerstört') + '</h2>' +
      '<p>Abschüsse: ' + r.kills + '<br>Credits: ' + cr(r.earned) + (r.bonus ? '<br>Missionsprämie: ' + cr(r.bonus) : '') +
      (r.loot && r.loot.length ? '<br>Gefundene Waffen: ' + r.loot.join(', ') : '') + '</p>' +
      '<p class="dim">' + (r.win ? 'Fortschritt gespeichert.' : 'Credits, Waffen und eingesammelte Upgrades bleiben erhalten.') + '</p>' +
      (more ? btn('next', '', 'Nächste Mission', 'pri') : '') + btn('retry', '', r.win ? 'Erneut spielen' : 'Neuer Versuch', more ? '' : 'pri') +
      btn('werkstatt', '', 'Werkstatt') + btn('quit', '', 'Kampagne') + '</div>';
  };

  UI.init = function () {
    document.addEventListener('click', function (e) {
      const el = e.target.closest('[data-act]');
      if (!el || el.disabled) return;
      const fn = A[el.dataset.act];
      if (fn) fn(el.dataset.arg, el);
    });
    document.addEventListener('change', function (e) {
      if (e.target.id !== 'save-file' || !e.target.files[0]) return;
      const fr = new FileReader();
      fr.onload = function () { doImport(String(fr.result)); };
      fr.readAsText(e.target.files[0]);
    });
    $('hud-skill').addEventListener('pointerdown', function (e) { e.preventDefault(); SP.game.skill(); });
    UI.show('menu');
  };
})();
