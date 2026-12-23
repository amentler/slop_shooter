/* Starfall Protocol – Menüs: Kampagne, Hangar, Werkstatt, Spielstand, Testgelände. */
(function () {
  'use strict';
  const SP = window.SP;
  const UI = SP.ui = {};
  let view = 'menu', lastIdx = 0, toastT = 0, sel = null;   // sel = Auswahl im Inventar: "w|<Waffe>" oder "u|<Upgrade>"
  let selSlot = -1;   // wurde die Waffe über einen Platz angetippt: dessen Nummer – Knöpfe im Detailfeld meinen dann dieses Exemplar
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const $ = function (id) { return document.getElementById(id); };
  const TITLES = { kampagne: 'Kampagne', hangar: 'Hangar', werkstatt: 'Werkstatt', spielstand: 'Spielstand' };
  const FORMS = { bullet: 'Projektil', orb: 'Energieblase', flame: 'Flammen', beam: 'Strahl' };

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
  function afford(cost) {
    if (SP.save.credits >= cost) return true;
    SP.audio.play('error'); toast('Nicht genug Credits'); return false;
  }
  function pay(cost) {
    if (!afford(cost)) return false;
    SP.audio.play('buy');
    SP.save.credits -= cost; return true;
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function pct(x) { return String(Math.round(x * 1000) / 10).replace('.', ','); }
  /* Zahl mit d Nachkommastellen und Komma (deutsche Schreibweise). */
  function num(x, d) { return (+x).toFixed(d || 0).replace('.', ','); }
  /* Belegte Waffenplätze – zum Melden, wenn eine Aktion einen Platz leert. */
  function filled() { return SP.save.slots.filter(Boolean).length; }
  function emptied(before) { return filled() < before ? ' – ein Waffenplatz ist jetzt leer' : ''; }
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
    drawIcons(document);
  };

  /* Kennzahlen einer Waffe ("id:stufe") als Textzeile. co = sie steckt im Co-Pilot-Platz: Schaden, Brand und DPS
     enthalten dann den Bonus des Co-Pilot-Sitzes (wie in SP.loadout). */
  function weaponLine(k, st, co) {
    st = st || SP.shipStats(SP.save.ship);
    const w = SP.buildWeapon(k, st), fx = [], cm = co ? st.coDmg || 1 : 1;
    w.dmg *= cm; w.burn *= cm; w.dps *= cm;
    if (w.pierce > 0) fx.push(w.pierce > 50 ? 'durchdringt alles' : 'Durchschlag ' + w.pierce);
    if (w.burn > 0) fx.push('Brand ' + num(w.burn) + '/s');
    if (w.explode > 0 && w.form !== 'flame' && w.form !== 'beam') fx.push('Explosion ' + w.explode);
    if (w.rocket) fx.push('Rakete');
    if (w.wave) fx.push(w.form === 'beam' ? 'schwenkt' : 'Wellenbahn');
    if (w.homing || (w.aim && !/^Co: /.test(w.name))) fx.push('zielsuchend');
    if (w.aimR) fx.push('zielt selbst im Umkreis ' + w.aimR);
    if (w.charge) fx.push('lädt ' + num(1 / w.rate, 1) + ' s auf');
    return FORMS[w.form] + ' · Schaden ' + num(w.dmg, 1) + ' · ' + num(w.rate, 1) + '/s' + (w.count > 1 ? ' · ' + w.count + ' Geschosse' : '') +
      ' · DPS ' + num(w.dps) + ' · Hitze ' + num(w.heat, 1) + '/s' + (fx.length ? ' · ' + fx.join(' · ') : '');
  }
  /* Satz für eingeschränkt fusionierbare Waffen (Kanone): womit sie sich fusionieren lässt. */
  function partners(id) {
    const l = SP.fusionPartners(id).map(function (b) { return SP.MODULES[b].name; });
    return SP.MODULES[id].name + (l.length ? ' fusioniert nur mit: ' + l.join(', ') : ' ist nicht weiter fusionierbar');
  }
  function heatText(ws, st) {
    const h = SP.heatInfo(ws, st);
    return 'Hitze ' + num(h.gen, 1) + '/s bei Kühlung ' + num(h.cool, 1) + '/s – ' +
      (h.secs === Infinity ? '<span class="ok">Dauerfeuer möglich</span>' : '<span class="warn">überhitzt nach ' + num(h.secs) + ' s</span>');
  }
  /* Energiebilanz bei voller Last: Schub, Schild lädt, Reparatur läuft, alle Waffenkühler aktiv. */
  function energyText(st, ws) {
    let need = st.drawBoost + st.drawShield + st.drawRepair;
    (ws || []).forEach(function (w) { need += w.draw || 0; });
    return 'Energie ' + num(st.energyGen, 1) + '/s erzeugt, Spitzenbedarf ' + String(need).replace('.', ',') + '/s (Speicher ' + String(st.energyCap).replace('.', ',') + ') – ' +
      (st.energyGen >= need ? '<span class="ok">Versorgung reicht</span>'
        : '<span class="warn">bei Dauerlast leer nach ' + num(st.energyCap / (need - st.energyGen)) + ' s</span>');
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
          ' · Waffen-Drops bis Stufe ' + SP.dropMaxLvl(i + 1) + '</p></div>' +
          (open ? btn('start', i, done ? 'Erneut' : 'Start', 'pri') : '<span class="lock">Gesperrt</span>') + '</div>';
      }).join('');
    },

    hangar: function () {
      const s = SP.save, sel = s.ship, st = SP.shipStats(sel), d = SP.SHIPS[sel], eq = s.ships[sel].eq;
      const amp = function (a) { return SP.attrAmp(sel, a); };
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

      h += '<div class="card"><h3>' + d.skill.name + ' <span class="dim">· ' + num(st.cd, 1) + ' s</span></h3><p>' + d.skill.desc + '</p>' +
        '<p class="dim">Hülle ' + Math.round(st.hull) + ' · Schild ' + Math.round(st.shield) + ' (+' + num(st.regen, 1) + '/s) · Tempo ' + Math.round(st.speed) + ' · Wendigkeit ×' + num(st.agility, 2) +
        ' · Krit ' + Math.round(st.crit * 100) + ' % · Kühlung ' + num(st.cool, 1) + '/s</p><p class="dim">' + energyText(st, SP.shipLoadout(st)) + '</p>' +
        '<p class="dim">Wingmen: ' + s.wing + '/' + SP.WING_MAX + ' – dauerhaft, kommen als seltener Drop im Flug und begleiten jedes Schiff.</p></div>';

      h += '<h4>Ausrüstung – ' + d.name + '</h4><p class="dim pad">Booster, Schildgenerator und Energiegenerator sind als Basisgerät fest eingebaut. Zusatzplätze unterscheiden sich je Schiff und werden durch Kauf gefüllt. ' +
        'Jedes Zusatzgerät lässt sich einzeln bis Stufe ' + SP.EQ_MAX_LVL + ' aufwerten: je Gerätestufe wirkt jeder Punkt des passenden Attributs um ' + Math.round(SP.EQ_STEP * 100) +
        ' % der Grundwirkung stärker. Booster, Schild, Reparatur und Waffenkühler brauchen Energie.</p>' +
        SP.EQ_KINDS.map(function (k) {
          const e = SP.EQUIP[k], max = d[SP.EQ_SLOT[k]], have = eq[k], lv = s.ships[sel].eqLvl[k], base = k === 'boost' || k === 'shield' || k === 'gen';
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
        'Hier lässt sich jeweils eine ganze Stufe (' + SP.ATTR_PTS + ' Punkte) kaufen. Schaden steigt nur über die Stufe der Waffen.</p>' + SP.ATTRS.map(function (a) {
        const pts = s.ships[sel].attrs[a.id], l = Math.floor(pts / SP.ATTR_PTS), max = l >= SP.ATTR_MAX, cost = max ? 0 : SP.attrCost(l);
        let pips = '';
        for (let i = 0; i < SP.ATTR_MAX; i++) {
          const fill = Math.max(0, Math.min(1, pts / SP.ATTR_PTS - i));
          pips += '<i class="' + (fill >= 1 ? 'on' : '') + '">' + (fill > 0 && fill < 1 ? '<u style="width:' + Math.round(fill * 100) + '%"></u>' : '') + '</i>';
        }
        return '<div class="row"><div class="grow"><b>' + a.name + '</b><span class="pips">' + pips + '</span><p class="dim">' + a.unit + ' je Stufe' + (a.note ? ' (' + a.note + ')' : '') + (amp(a.id) ? ' · mit Zusatzgeräten <b>' + (a.id === 'cd' ? '−' : '+') + pct(a.per * (1 + amp(a.id))) + ' %</b>' : '') + ' · ' +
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
      const upBadge = function (p) { return (p.rate ? '<i class="uf">F' + p.rate + '</i>' : '') + (p.crit ? '<i class="uk">K' + p.crit + '</i>' : ''); };

      /* Auswahl bereinigen: Waffe nicht mehr vorhanden, oder der gemerkte Platz hält sie nicht mehr */
      if (sel && sel.charAt(0) === 'w' && !s.inv[sel.slice(2)]) sel = null;
      if (selSlot >= 0 && (!sel || (selSlot === SP.CO_SLOT ? co : slots[selSlot]) !== sel.slice(2))) selSlot = -1;
      /* Waffenplätze: Ablageziel für Waffen und Upgrades; belegte Plätze lassen sich herausziehen.
         Der Co-Pilot-Platz zeigt den DPS einschließlich des Bonus seines Sitzes. */
      const slotBox = function (k, label, ci) {
        const wl = wcool[ci], w = k && SP.buildWeapon(k, st), p = k && SP.parseKey(k), heat = w ? w.heat * (1 - SP.wcoolCut(wl)) : 0, up = SP.wcoolUpCost(wl);
        const wdps = w ? w.dps * (ci === SP.CO_SLOT ? st.coDmg || 1 : 1) : 0;
        return '<div class="slotbox"><button class="slot' + (k ? ' full' : '') + (k && selSlot === ci ? ' sel' : '') + '" style="--tint:' + (w ? w.color : '#4dd8ff') + '" data-drop="s|' + ci + '"' +
          (k ? ' data-drag="s|' + ci + '" data-act="selS" data-arg="' + ci + '"' : ' disabled') + '><small>' + label + '</small>' +
          (w ? '<canvas class="wicon" data-k="' + k + '" width="96" height="96"></canvas><b>' + w.name + '</b><span class="t-up">' + upBadge(p) + '</span><span>DPS ' + num(wdps) + ' · Hitze ' + num(heat, 1) + '</span>' : '<b class="dim">leer</b><span>Waffe hierher ziehen</span>') + '</button>' +
          (k ? '<button class="wc" data-act="' + (ci === SP.CO_SLOT ? 'clearCo' : 'clearSlot') + '" data-arg="' + ci + '">✕ Ablegen</button>' : '') +
          (wl ? '<span class="wc on">Waffenkühler ' + wl + ' · −' + Math.round(SP.wcoolCut(wl) * 100) + ' % Hitze</span>' +
              (wl < SP.EQ_MAX_LVL ? '<button class="wc" data-act="upWcool" data-arg="' + ci + '"' + (s.credits < up ? ' disabled' : '') + '>Kühler aufwerten ' + cr(up) + '</button>' : '')
            : '<button class="wc" data-act="buyWcool" data-arg="' + ci + '"' + (s.credits < SP.WCOOL.price ? ' disabled' : '') + '>Waffenkühler ' + cr(SP.WCOOL.price) + '</button>') + '</div>';
      };
      let h = '<div class="card weapon" style="--tint:' + ship.color + '"><h3>Bewaffnung – ' + ship.name +
        ' <span class="dim">· ' + plural(ship.slots, 'Waffenplatz', 'Waffenplätze') + '</span></h3><div class="slots">';
      slots.forEach(function (k, i) { h += slotBox(k, 'Platz ' + (i + 1), i); });
      if (SP.hasCopilot()) h += slotBox(co, 'Co-Pilot · zielt selbst', SP.CO_SLOT);
      h += '</div><p class="dim">Gesamt-DPS ' + num(dps) + ' · ' + heatText(ws, st) + '</p><p class="dim">' + energyText(st, ws) + '</p></div>';

      /* Inventar als Raster */
      const order = Object.keys(SP.MODULES);
      const keys = Object.keys(s.inv).sort(function (a, b) {
        const pa = SP.parseKey(a), pb = SP.parseKey(b);
        return order.indexOf(pa.id) - order.indexOf(pb.id) || pb.lvl - pa.lvl || (pb.rate + pb.crit) - (pa.rate + pa.crit);
      });
      h += '<h4>Inventar</h4><p class="dim pad">Ziehen und ablegen: Waffe auf einen <b>Platz</b> = ausrüsten · Waffe auf <b>gleiche Waffe</b> gleicher Stufe = nächste Stufe · ' +
        'Waffe auf <b>andere Waffe</b> gleicher Stufe = Fusion · <b>Upgrade auf Waffe</b> = einbauen. Antippen zeigt Details und dieselben Aktionen als Knöpfe.' +
        (isTouch ? ' Am Touchscreen zum Ziehen kurz gedrückt halten.' : '') + '</p><div class="inv" data-drop="inv">' +
        keys.map(function (k) {
          const p = SP.parseKey(k), d = SP.MODULES[p.id], n = s.inv[k], free = SP.freeCount(k);
          return '<button class="tile' + (sel === 'w|' + k && selSlot < 0 ? ' sel' : '') + (free < n ? ' eq' : '') + '" style="--tint:' + d.color + '" data-act="selW" data-arg="' + k + '" data-drag="w|' + k + '" data-drop="w|' + k + '" title="' + d.name + '">' +
            '<canvas class="wicon" data-k="' + k + '" width="96" height="96"></canvas><span class="t-lv">' + p.lvl + '</span>' + (n > 1 ? '<span class="t-n">×' + n + '</span>' : '') +
            '<span class="t-up">' + upBadge(p) + '</span>' + (free < n ? '<span class="t-eq" title="ausgerüstet">●</span>' : '') + '<span class="t-name">' + d.name + '</span></button>';
        }).join('') +
        Object.keys(SP.WUP).map(function (u) {
          const d = SP.WUP[u], n = s.ups[u];
          return '<button class="tile up' + (sel === 'u|' + u ? ' sel' : '') + (n ? '' : ' none') + '" style="--tint:' + d.color + '" data-act="selU" data-arg="' + u + '"' + (n ? ' data-drag="u|' + u + '"' : '') + ' title="' + d.name + '">' +
            '<canvas class="uicon" data-u="' + u + '" width="96" height="96"></canvas><span class="t-n">×' + n + '</span><span class="t-name">' + d.short + '</span></button>';
        }).join('') + '</div>';

      /* Detailfeld zur Auswahl */
      if (sel && sel.charAt(0) === 'u') {
        const u = sel.slice(2), d = SP.WUP[u];
        h += '<div class="card detail" style="--tint:' + d.color + '"><h3>' + d.name + ' <span class="cnt">× ' + s.ups[u] + '</span></h3><p>' + d.desc + '</p>' +
          '<p class="dim">Wird im Flug eingesammelt. Auf eine Waffe ziehen, um es einzubauen (höchstens ' + SP.WUP_MAX + ' je Waffe) – oder eine Waffe antippen und dort „einbauen" wählen. Eingebaute Upgrades lassen sich wieder ausbauen.</p></div>';
      } else if (sel) {
        const k = sel.slice(2), p = SP.parseKey(k), d = SP.MODULES[p.id], n = s.inv[k], free = SP.freeCount(k), r = SP.fusionRoutes(p.id)[0], w = SP.buildWeapon(k, st);
        const inCo = selSlot === SP.CO_SLOT, where = selSlot < 0 ? '' : inCo ? 'im Co-Pilot-Platz' : 'in Platz ' + (selSlot + 1);
        let acts = '';
        if (free > 0) {
          acts += btn('equipW', k, 'Ausrüsten', 'pri', !hasFree);
          if (SP.hasCopilot()) acts += btn('equipCo', k, 'An Co-Pilot');
        }
        if (p.lvl < SP.WEAPON_MAX_LVL) acts += btn('merge', k, '2 → Stufe ' + (p.lvl + 1), '', !SP.canMerge(k));
        if (p.lvl > 1) acts += btn('split', k, 'Teilen → 2× Stufe ' + (p.lvl - 1));
        if (r) acts += btn('unfuse', k, 'Zerlegen');
        const upRow = function (u) {
          const x = SP.WUP[u], have = p[u];
          return '<div class="uprow"><b style="color:' + x.color + '">' + x.short + ' ' + have + '/' + SP.WUP_MAX + '</b><span class="dim">' +
            (u === 'rate' ? '+' + Math.round(x.per * have * 100) + ' % Schussfrequenz und Hitze' : '+' + Math.round(x.per * have * 100) + ' % Krit-Chance') + '</span>' +
            btn('upAdd', u + '|' + k, '+ einbauen (' + s.ups[u] + ')', '', !SP.canUp(k, u)) + btn('upDel', u + '|' + k, '− ausbauen', '', have < 1) + '</div>';
        };
        h += '<div class="card detail" style="--tint:' + d.color + '"><h3>' + d.name + ' <span class="lv">Stufe ' + p.lvl + '</span> <span class="cnt">× ' + n + '</span></h3>' +
          '<p class="dim">' + (where ? 'Gewählt: das Exemplar ' + where + (inCo ? ' (Werte mit Co-Pilot-Bonus)' : '') + ' · ' : '') + (free < n ? (n - free) + ' ausgerüstet · ' : '') + weaponLine(k, st, inCo) + '</p><p>' + d.desc + '</p>' +
          (r ? '<p class="dim">Zerlegen ergibt: ' + SP.MODULES[r[0]].name + ' + ' + SP.MODULES[r[1]].name + ' (je Stufe ' + p.lvl + ')</p>' : '') +
          (SP.fusionLimited(p.id) ? '<p class="dim">' + partners(p.id) + '.</p>' : '') +
          upRow('rate') + upRow('crit') + '<div class="btns">' + acts + '</div>' +
          '<p class="dim">Krit ' + Math.round(w.crit * 100) + ' % · Hitze je Schuss ' + num(w.heatShot, 1) + '. Beim Verschmelzen, Teilen, Fusionieren und Zerlegen wandern eingebaute Upgrades zurück ins Inventar. ' +
          'Steckt die verbrauchte Waffe in einem Platz, übernimmt das Ergebnis diesen Platz; nur beim Zerlegen wird er leer.</p></div>';
      } else h += '<p class="dim pad">Nichts ausgewählt – eine Waffe oder ein Upgrade antippen.</p>';

      /* Kaufen */
      h += '<h4>Basiswaffen kaufen</h4><p class="dim pad">Immer Stufe 1. Im Flug droppen dieselben Waffen, ab Mission 3 auch auf höheren Stufen (je Mission eine Stufe mehr).</p><div class="inv">' +
        order.filter(function (id) { return !SP.MODULES[id].from; }).map(function (id) {
          const d = SP.MODULES[id], locked = d.unlock > done;
          return '<button class="tile shop' + (locked ? ' none' : '') + '" style="--tint:' + d.color + '" data-act="buyW" data-arg="' + id + '"' + (locked || s.credits < d.price ? ' disabled' : '') + ' title="' + d.desc + '">' +
            '<canvas class="wicon" data-k="' + id + ':1" width="96" height="96"></canvas><span class="t-name">' + d.name + '</span><span class="t-price">' + (locked ? 'nach Mission ' + d.unlock : cr(d.price)) + '</span></button>';
        }).join('') + '</div>';

      /* Fusionsrezepte */
      const fusion = function (n) {
        return '<div class="inv">' + order.filter(function (id) { return SP.MODULES[id].from && SP.MODULES[id].from.length === n; }).map(function (id) {
          const d = SP.MODULES[id], lvl = SP.fuseLevel(id);
          const routes = SP.fusionRoutes(id).map(function (r) { return SP.MODULES[r[0]].name + ' + ' + SP.MODULES[r[1]].name; }).join('  oder  ');
          return '<button class="tile shop' + (lvl ? '' : ' none') + '" style="--tint:' + d.color + '" data-act="fuse" data-arg="' + id + '"' + (lvl ? '' : ' disabled') + ' title="' + d.name + ': ' + routes + '. ' + d.desc + '">' +
            '<canvas class="wicon" data-k="' + id + ':1" width="96" height="96"></canvas><span class="t-name">' + d.name + '</span><span class="t-price">' + (lvl ? 'Stufe ' + lvl + ' möglich' : 'Zutaten fehlen') + '</span></button>';
        }).join('') + '</div>';
      };
      h += '<h4>Fusion</h4><p class="dim pad">Zwei verschiedene Waffen derselben Stufe verschmelzen zu einer neuen Waffe dieser Stufe. Fusion kostet nichts – Geld kosten nur die Basiswaffen. Die Zutaten werden verbraucht. ' +
        'Leuchtende Rezepte sind mit dem Inventar gerade möglich; die Zutaten stehen im Hinweistext (Maus darüber halten).</p>' + fusion(2);
      h += '<h4>Dreifach-Fusion</h4><p class="dim pad">Eine Fusion plus eine dritte Basiswaffe derselben Stufe, ebenfalls kostenlos.</p>' + fusion(3);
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
        '<div class="card"><h3>Ton</h3>' + volRow('fx', 'Effekte') + volRow('music', 'Musik') + '<p class="dim">Ton und Musik entstehen im Browser und starten mit dem ersten Tippen oder Klicken.</p></div>' +
        '<div class="card"><h3>Zurücksetzen</h3><p class="dim">Löscht Credits, Schiffe, Waffen und Kampagnenfortschritt.</p><div class="btns">' + btn('reset', '', 'Spielstand löschen', 'danger') + '</div></div>';
    }
  };

  /* Lautstärke in Stufen (aus / leise / mittel / laut) für Effekte ('fx') oder Musik ('music'). */
  function volRow(kind, label) {
    return '<p>' + label + '</p><div class="chips">' + SP.audio.LEVELS.map(function (n, i) {
      return '<button class="chip' + (SP.audio.getVolume(kind) === i ? ' on' : '') + '" data-act="vol" data-arg="' + kind + ':' + i + '">' + n + '</button>';
    }).join('') + '</div>';
  }
  function drawIcons(root) {
    root.querySelectorAll('canvas.wicon').forEach(function (c) { SP.drawWeaponIcon(c.getContext('2d'), c.dataset.k, c.width); });
    root.querySelectorAll('canvas.uicon').forEach(function (c) { SP.drawUpIcon(c.getContext('2d'), c.dataset.u, c.width); });
  }

  /* ---------- Ziehen und Ablegen im Inventar ----------
     Quelle (data-drag) und Ziel (data-drop) tragen "w|<Waffe>", "u|<Upgrade>", "s|<Platz>" oder "inv".
     Maus: ziehen. Touch: kurz gedrückt halten, dann ziehen (sonst würde das Scrollen blockiert). */
  let dg = null, swallow = false;
  function onDrop(src, dst) {
    const s = SP.save, a = src.split('|'), b = dst.split('|');
    const slotKey = function (i) { return s.slots[+i]; };
    if (a[0] === 'u') {                       // Upgrade auf Waffe oder belegten Platz
      if (b[0] === 'w') A.upAdd(a[1] + '|' + dst.slice(2));
      else if (b[0] === 's' && slotKey(b[1])) A.upAdd(a[1] + '|' + slotKey(b[1]), null, +b[1]);
      return;
    }
    const k = a[0] === 's' ? slotKey(a[1]) : src.slice(2);
    if (!k) return;
    if (b[0] === 's') {                       // Waffe auf Platz: ausrüsten bzw. Plätze tauschen
      if (a[0] === 's') { if (a[1] !== b[1]) { const t = s.slots[+b[1]]; s.slots[+b[1]] = k; s.slots[+a[1]] = t; changed(); } }
      else if (SP.equip(k, +b[1])) { changed(); SP.audio.play('equip'); }
      else { toast('Kein freies Exemplar dieser Waffe'); SP.audio.play('error'); }
    } else if (b[0] === 'inv' || a[0] === 's') {   // aus einem Platz zurück ins Inventar – auch wenn es auf einer Kachel landet
      if (a[0] === 's') { s.slots[+a[1]] = null; changed(); }
    } else if (b[0] === 'w') {                // Waffe auf Waffe: verschmelzen oder fusionieren
      const k2 = dst.slice(2), p = SP.parseKey(k), p2 = SP.parseKey(k2);
      if (k === k2 && SP.invCount(k) < 2) return;
      if (p.id === p2.id) { if (p.lvl === p2.lvl) A.merge(k, null, k2); else { toast('Verschmelzen braucht zwei Waffen derselben Stufe'); SP.audio.play('error'); } }
      else A.fusePair(k, k2);
    }
  }
  function dragEnd() {
    if (!dg) return;
    clearTimeout(dg.timer);
    if (dg.ghost) dg.ghost.remove();
    document.querySelectorAll('.droptarget').forEach(function (el) { el.classList.remove('droptarget'); });
    document.body.classList.remove('dragging');
    dg = null;
  }
  function dragStart() {
    const r = dg.el.getBoundingClientRect(), g = dg.el.cloneNode(true), src = dg.el.querySelectorAll('canvas');
    g.querySelectorAll('canvas').forEach(function (c, i) { c.getContext('2d').drawImage(src[i], 0, 0); });
    g.classList.add('ghost'); g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
    document.body.appendChild(g); document.body.classList.add('dragging');
    dg.ghost = g; dg.on = true; dg.dx = dg.x - r.left; dg.dy = dg.y - r.top;
    dragMove(dg.x, dg.y);
  }
  function dropAt(x, y) {
    const el = document.elementFromPoint(x, y), t = el && el.closest('[data-drop]');
    if (!t) return null;
    if (t !== dg.el || t.dataset.drop === 'inv') return t;
    /* die eigene Kachel ist nur dann ein Ziel, wenn der Stapel mindestens zwei Exemplare hält: verschmelzen */
    return dg.src.charAt(0) === 'w' && t.dataset.drop === dg.src && SP.invCount(dg.src.slice(2)) >= 2 ? t : null;
  }
  function dragMove(x, y) {
    dg.ghost.style.left = (x - dg.dx) + 'px'; dg.ghost.style.top = (y - dg.dy) + 'px';
    const t = dropAt(x, y);
    document.querySelectorAll('.droptarget').forEach(function (el) { if (el !== t) el.classList.remove('droptarget'); });
    if (t && t.dataset.drop !== 'inv') t.classList.add('droptarget');
  }
  function initDrag() {
    document.addEventListener('pointerdown', function (e) {
      const el = e.target.closest('[data-drag]');
      if (!el || e.button > 0 || view !== 'werkstatt') return;
      dragEnd();
      dg = { el: el, src: el.dataset.drag, x: e.clientX, y: e.clientY, id: e.pointerId, on: false, touch: e.pointerType === 'touch' };
      if (dg.touch) dg.timer = setTimeout(function () { if (dg && !dg.on) dragStart(); }, 230);
    });
    document.addEventListener('pointermove', function (e) {
      if (!dg || e.pointerId !== dg.id) return;
      const far = Math.abs(e.clientX - dg.x) + Math.abs(e.clientY - dg.y);
      if (!dg.on) {
        if (dg.touch) { if (far > 10) dragEnd(); return; }   // Finger bewegt sich vor Ablauf der Haltezeit: das ist Scrollen
        if (far < 7) return;
        dragStart();
      }
      dragMove(e.clientX, e.clientY);
    });
    document.addEventListener('pointerup', function (e) {
      if (!dg || e.pointerId !== dg.id) return;
      if (dg.on) {
        const t = dropAt(e.clientX, e.clientY), src = dg.src;
        swallow = true; setTimeout(function () { swallow = false; }, 60);
        dragEnd();
        if (t) onDrop(src, t.dataset.drop);
      } else dragEnd();
    });
    document.addEventListener('pointercancel', dragEnd);
    document.addEventListener('touchmove', function (e) { if (dg && dg.on) e.preventDefault(); }, { passive: false });
    document.addEventListener('contextmenu', function (e) { if (dg || e.target.closest('[data-drag]')) e.preventDefault(); });
  }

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
    testUp: function (arg) { const p = arg.split('|'); SP.game.testUp(p[0], +p[1]); renderTest(); },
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
    upEq: function (arg) {   // einzelnes Zusatzgerät aufwerten ("art:platz")
      const p = arg.split(':'), k = p[0], i = +p[1], s = SP.save, ship = s.ships[s.ship], l = ship.eqLvl[k] && ship.eqLvl[k][i];
      if (!SP.EQUIP[k] || i >= ship.eq[k] || l >= SP.EQ_MAX_LVL || !pay(SP.eqUpCost(k, i, l))) return;
      ship.eqLvl[k][i]++; toast((SP.EQUIP[k].names ? SP.EQUIP[k].names[i] : SP.EQUIP[k].name) + ' auf Stufe ' + (l + 1)); changed();
    },
    upWcool: function (i) {
      const wc = SP.save.ships[SP.save.ship].wcool, l = wc[+i];
      if (!l || l >= SP.EQ_MAX_LVL || !pay(SP.wcoolUpCost(l))) return;
      wc[+i]++; toast('Waffenkühler auf Stufe ' + (l + 1)); changed();
    },
    buyWcool: function (i) {
      const wc = SP.save.ships[SP.save.ship].wcool;
      if (wc[+i] || !pay(SP.WCOOL.price)) return;
      wc[+i] = 1; toast('Waffenkühler eingebaut'); changed();
    },
    selW: function (k) { sel = sel === 'w|' + k && selSlot < 0 ? null : 'w|' + k; selSlot = -1; UI.render(); },
    selS: function (i) {   // Waffe über ihren Platz antippen: die Auswahl merkt sich den Platz
      const k = SP.save.slots[+i];
      if (!k || selSlot === +i) { sel = null; selSlot = -1; } else { sel = 'w|' + k; selSlot = +i; }
      UI.render();
    },
    selU: function (u) { sel = sel === 'u|' + u ? null : 'u|' + u; selSlot = -1; UI.render(); },
    equipW: function (k) { if (SP.equip(k)) { changed(); SP.audio.play('equip'); } else { toast('Kein freier Waffenplatz – erst einen Platz leeren'); SP.audio.play('error'); } },
    equipCo: function (k) { if (SP.equipCo(k)) { changed(); SP.audio.play('equip'); } },
    clearSlot: function (i) { SP.save.slots[+i] = null; changed(); },
    clearCo: function () { SP.clearCo(); changed(); },
    /* Steckt ein verbrauchtes Exemplar in einem Platz, setzt SP.merge/split/fuse das Ergebnis dorthin; reicht das
       Ergebnis nicht für alle frei gewordenen Plätze (oder wird zerlegt), sagt es die Meldung. */
    merge: function (a, el, b) {
      const p = SP.parseKey(a), f = filled(), nk = SP.merge(a, b);
      if (!nk) { toast('Dafür braucht es zwei gleiche Waffen derselben Stufe'); SP.audio.play('error'); return; }
      SP.audio.play('merge');
      sel = 'w|' + nk; toast(SP.MODULES[p.id].name + ' Stufe ' + (p.lvl + 1) + ' hergestellt' + emptied(f)); changed();
    },
    split: function (k) { const p = SP.parseKey(k); if (SP.split(k)) { sel = 'w|' + SP.key(p.id, p.lvl - 1); changed(); SP.audio.play('split'); } },
    unfuse: function (k) { const f = filled(); if (SP.unfuse(k)) { sel = null; toast(wname(k) + ' zerlegt' + emptied(f)); changed(); SP.audio.play('split'); } },
    /* slot = Platz, dessen Exemplar gemeint ist (Ziehen auf einen Platz). Über den Knopf im Detailfeld (el) gilt der
       gewählte Platz; ohne gewählten Platz ein freies Exemplar. */
    upAdd: function (arg, el, slot) {
      const i = arg.indexOf('|'), u = arg.slice(0, i), k = arg.slice(i + 1), p = SP.parseKey(k);
      if (slot == null) slot = el ? selSlot : -1;
      if (!SP.save.ups[u]) { toast('Kein ' + SP.WUP[u].name + ' im Inventar'); SP.audio.play('error'); return; }
      if (p && p[u] >= SP.WUP_MAX) { toast('Diese Waffe hat schon ' + SP.WUP_MAX + ' davon'); SP.audio.play('error'); return; }
      const hit = slot >= 0 && SP.save.slots[slot] === k, nk = SP.applyUp(k, u, slot);
      if (nk) { sel = 'w|' + nk; selSlot = hit ? slot : -1; toast(SP.WUP[u].short + ' in ' + wname(k) + ' eingebaut'); changed(); SP.audio.play('install'); }
    },
    upDel: function (arg, el) {
      const i = arg.indexOf('|'), k = arg.slice(i + 1), slot = el ? selSlot : -1, hit = slot >= 0 && SP.save.slots[slot] === k;
      const nk = SP.removeUp(k, arg.slice(0, i), slot);
      if (nk) { sel = 'w|' + nk; selSlot = hit ? slot : -1; changed(); SP.audio.play('remove'); }
    },
    /* Fusion zweier bestimmter Waffen (Ziehen und Ablegen) */
    fusePair: function (a, b) {
      const pa = SP.parseKey(a), pb = SP.parseKey(b), id = SP.fusionOf(pa.id, pb.id);
      if (!id) { toast(SP.MODULES[pa.id].name + ' und ' + SP.MODULES[pb.id].name + ' lassen sich nicht fusionieren' + (SP.fusionLimited(pa.id) ? ' – ' + partners(pa.id) : SP.fusionLimited(pb.id) ? ' – ' + partners(pb.id) : '')); SP.audio.play('error'); return; }
      if (pa.lvl !== pb.lvl) { toast('Fusion braucht zwei Waffen derselben Stufe'); SP.audio.play('error'); return; }
      fused(id, pa.lvl, a, b);
    },
    fuse: function (id) {
      const d = SP.has(SP.MODULES, id) && SP.MODULES[id], lvl = d && d.from ? SP.fuseLevel(id) : 0;
      if (lvl) fused(id, lvl);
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
    showBroken: function () { const t = $('save-text'), b = SP.brokenSave(); if (b !== null) { t.value = b; t.select(); toast('Alter Inhalt steht im Textfeld'); } },
    dropBroken: function (arg, el) {
      if (el.dataset.sure) { SP.dropBrokenSave(); toast('Alter Inhalt verworfen'); UI.render(); return; }
      el.dataset.sure = '1'; el.textContent = 'Wirklich verwerfen? Nochmal tippen';
    },
    vol: function (arg) { const p = arg.split(':'); SP.audio.setVolume(p[0], +p[1]); changed(); SP.audio.play(p[0] === 'fx' ? 'pickUp' : 'click'); },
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
  /* Fusion kostet keine Credits – Geld kosten nur die Basiswaffen. */
  function fused(id, lvl, ka, kb) {
    const d = SP.MODULES[id], f = filled();
    const nk = SP.fuse(id, lvl, ka, kb);
    if (!nk) { toast('Fusion nicht möglich'); SP.audio.play('error'); return false; }
    SP.audio.play('fuse', { delay: 0.12 });
    sel = 'w|' + nk; toast('Fusion erfolgreich: ' + d.name + ' Stufe ' + lvl + emptied(f)); changed();
    return true;
  }
  function leave() { SP.game.stop(); document.body.classList.remove('testing'); $('testpanel').classList.remove('open'); }
  function doImport(text) {
    if (!text || !text.trim()) { toast('Kein Spielstand-Text vorhanden'); return; }
    if (SP.importSave(text)) { toast('Spielstand importiert'); UI.render(); }
    else { toast('Ungültiger Spielstand'); SP.audio.play('error'); }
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
        return '<p style="color:' + w.color + '"><b>' + w.name + '</b></p><p class="dim">' + weaponLine(w.key, st, /^Co: /.test(w.name)) + '</p>';
      }).join('') + '<p class="dim"><b>Gesamt-DPS ' + num(dps) + '</b> · ' + heatText(ws, st) + '</p>' +
      (mods.length ? btn('testClear', '', 'Alle ablegen') : '') + '</div>' +
      '<h4>Waffenstufe</h4><div class="chips">' + lv + '</div>' +
      Object.keys(SP.WUP).map(function (u) {
        let ch = '';
        for (let i = 0; i <= SP.WUP_MAX; i++) ch += '<button class="chip num' + (G.testUp(u) === i ? ' on' : '') + '" style="--tint:' + SP.WUP[u].color + '" data-act="testUp" data-arg="' + u + '|' + i + '">' + i + '</button>';
        return '<h4>' + SP.WUP[u].name + 's je Waffe: ' + G.testUp(u) + '</h4><div class="chips">' + ch + '</div>';
      }).join('') +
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
      (r.loot && r.loot.length ? '<br>Gefunden: ' + r.loot.join(', ') : '') + '</p>' +
      '<p class="dim">' + (r.win ? 'Fortschritt gespeichert.' : 'Credits, Waffen und eingesammelte Upgrades bleiben erhalten.') + '</p>' +
      (more ? btn('next', '', 'Nächste Mission', 'pri') : '') + btn('retry', '', r.win ? 'Erneut spielen' : 'Neuer Versuch', more ? '' : 'pri') +
      btn('werkstatt', '', 'Werkstatt') + btn('quit', '', 'Kampagne') + '</div>';
  };

  UI.init = function () {
    initDrag();
    document.addEventListener('click', function (e) {
      const el = e.target.closest('[data-act]');
      if (swallow) { swallow = false; return; }
      if (!el || el.disabled) return;
      const fn = A[el.dataset.act];
      SP.audio.play('click');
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
