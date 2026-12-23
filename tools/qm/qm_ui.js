(async function () {
  const out = JSON.parse(localStorage.getItem('qm-log') || '[]'), pre = document.getElementById('out');
  const log = function () { out.push([].slice.call(arguments).map(function (x) { return typeof x === 'string' ? x : JSON.stringify(x); }).join(' ')); pre.textContent = out.join('\n'); };
  const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  const mode = new URLSearchParams(location.search).get('m') || 'werk';
  let W, D, SP;
  const open = async function () { if (document.readyState !== 'complete') await new Promise(function (r) { window.addEventListener('load', r); }); await sleep(120); W = window; D = document; SP = W.SP; };
  const err = function () { const e = D.getElementById('err'); return e && e.textContent ? ' ##ERR: ' + e.textContent : ''; };
  const toast = function () { const t = D.getElementById('toast'); return t.classList.contains('on') ? t.textContent : ''; };
  const st = function () { const s = SP.save; return { cr: s.credits, inv: s.inv, slots: s.slots, ups: s.ups }; };
  const q = function (sel) { return D.querySelector(sel); };
  const click = function (sel) { const el = typeof sel === 'string' ? q(sel) : sel; if (!el) return 'FEHLT ' + sel; if (el.disabled) return 'DISABLED'; el.click(); return 'ok'; };
  const tile = function (k) { return q('.inv[data-drop="inv"] [data-drag="w|' + k + '"]'); };
  const slot = function (i) { return q('[data-drop="s|' + i + '"]'); };
  const upT = function (u) { return q('[data-drag="u|' + u + '"]'); };
  const pick = function (i) { if (!q('.sock.sel[data-arg="' + i + '"]')) click(slot(i)); return ''; };   // Fassung wählen: „Ablegen" und Waffenkühler stehen im Detailblatt der gewählten Fassung
  const ctr = function (el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const pe = function (type, target, p, ptype) { target.dispatchEvent(new W.PointerEvent(type, { bubbles: true, cancelable: true, clientX: p.x, clientY: p.y, pointerId: 7, button: 0, pointerType: ptype || 'mouse', isPrimary: true })); };
  const drag = async function (src, dst, ptype) {   // dst: Element oder Punkt
    if (!src) return 'QUELLE FEHLT'; if (!dst) return 'ZIEL FEHLT';
    const a = ctr(src), b = dst.x !== undefined ? dst : ctr(dst);
    pe('pointerdown', src, a, ptype);
    if (ptype === 'touch') await sleep(300);
    pe('pointermove', D, { x: a.x + 12, y: a.y + 12 }, ptype);
    const ghost = !!q('.ghost');
    pe('pointermove', D, b, ptype);
    const tgt = q('.droptarget'), mark = tgt ? tgt.dataset.drop : '-';
    pe('pointerup', D, b, ptype);
    await sleep(100);
    return 'ghost=' + ghost + ' ziel=' + mark + ' toast=[' + toast() + ']' + err();
  };
  const invPoint = function () {   // freier Punkt im Inventar-Raster (kein Kachel-Treffer)
    const r = q('.inv[data-drop="inv"]').getBoundingClientRect();
    for (let y = r.bottom - 2; y > r.top; y -= 4) for (let x = r.right - 2; x > r.left; x -= 6) {
      const el = D.elementFromPoint(x, y), t = el && el.closest('[data-drop]');
      if (t && t.dataset.drop === 'inv') return { x: x, y: y };
    }
    return null;
  };
  const step = async function (name, fn) { try { const r = await fn(); log(name + ' => ', r === undefined ? '' : r); } catch (e) { log(name + ' => EXCEPTION ' + e.message); } };

  try {
    if (mode === 'werk') {
      await open('?credits=20000&ups=5&eqlvl=4&view=werkstatt&mods=gewehr,gewehr,laser&co=pistole');
      await step('Start', function () { return st(); });
      await step('Platz-Anzeige', function () { return [].map.call(D.querySelectorAll('.dock-bay .sock'), function (b) { return b.textContent; }); });
      await step('Gesamtzeile', function () { return q('.dock-stats').textContent; });
      await step('Loadout-DPS laut Logik', function () { return SP.shipLoadout(SP.shipStats(SP.save.ship)).map(function (w) { return w.name + ' ' + w.dps.toFixed(1); }); });
      await step('Kacheln', function () { return D.querySelectorAll('.tile').length + ' Kacheln, ' + D.querySelectorAll('canvas.wicon').length + ' Icons'; });
      await step('kaufen kanone,kanone,streu,welle,blase', function () { return ['kanone', 'kanone', 'streu', 'welle', 'blase'].map(function (id) { return click('[data-act="buyW"][data-arg="' + id + '"]'); }).join(',') + ' ' + JSON.stringify(st()) + err(); });
      await step('kaufen gesperrt (laser, unlock 1)', function () { return click('[data-act="buyW"][data-arg="laser"]'); });
      await step('Kachel antippen -> Detail', function () { click(tile('kanone:1')); const d = q('.card.detail'); return d ? [].map.call(d.querySelectorAll('.btn'), function (b) { return b.textContent + (b.disabled ? '(aus)' : ''); }) : 'KEIN DETAIL'; });
      await step('Ziehen: kanone -> Platz 1 (belegt mit gewehr)', async function () { return await drag(tile('kanone:1'), slot(0)) + ' ' + JSON.stringify(SP.save.slots); });
      await step('Ziehen: Platz 1 -> Platz 3 (tauschen)', async function () { return await drag(slot(0), slot(2)) + ' ' + JSON.stringify(SP.save.slots); });
      await step('Ziehen: Platz 2 -> Inventar-Fläche', async function () { const p = invPoint(); return (p ? '' : 'KEIN FREIER PUNKT ') + await drag(slot(1), p) + ' ' + JSON.stringify(SP.save.slots); });
      await step('Ziehen: leerer Platz ist nicht ziehbar', function () { return slot(1).dataset.drag === undefined; });
      await step('Ziehen: gewehr -> leerer Platz 2', async function () { return await drag(tile('gewehr:1'), slot(1)) + ' ' + JSON.stringify(SP.save.slots); });
      await step('Ziehen: Platz 1 -> Co-Platz (tauschen)', async function () { return await drag(slot(0), slot(5)) + ' ' + JSON.stringify(SP.save.slots); });
      await step('Ziehen: Feuerrate -> Kachel gewehr:1 (2 Stück, 1 ausgerüstet)', async function () { return await drag(upT('rate'), tile('gewehr:1')) + ' ' + JSON.stringify(st()); });
      await step('Ziehen: Krit -> Platz 2', async function () { return await drag(upT('crit'), slot(1)) + ' ' + JSON.stringify(st()); });
      await step('Platz 2 antippen, dann Knopf + einbauen (Feuerrate)', function () { click(slot(1)); const k = SP.save.slots[1]; const r = click('[data-act="upAdd"][data-arg="rate|' + k + '"]'); return r + ' vorher ' + k + ' ' + JSON.stringify(st()) + err(); });
      await step('Knopf − ausbauen am gewählten', function () { const b = q('[data-act="upDel"]:not([disabled])'); const a = b ? b.dataset.arg : '-'; return click(b) + ' ' + a + ' ' + JSON.stringify(st()) + err(); });
      await step('Ziehen: Kachel auf sich selbst (kanone ×?)', async function () { const n = SP.invCount('kanone:1'); const t = tile('kanone:1'), c = ctr(t); return 'Anzahl ' + n + ' ' + await drag(t, { x: c.x + 3, y: c.y + 3 }) + ' ' + JSON.stringify(SP.save.inv); });
      await step('Rückfrage an der Werkbank bestätigen (falls ein ausgerüstetes Exemplar gebraucht wurde), zurück ins Lager', function () { const a = SP.ui.bench.state().ask, r = a ? click('[data-act="benchYes"]') : 'keine Rückfrage'; if (SP.ui.ws.tab() !== 'lager' && SP.ui.ws.mode() !== 'wide') click('[data-act="wsTab"][data-arg="lager"]'); return r + ' ' + JSON.stringify(st().inv); });
      await step('Knopf Stufe 2 an kanone:1 (hebt das gewählte Exemplar, Partner aus dem Lager oder gekauft)', function () { if (!q('.tile.sel[data-arg="kanone:1"]')) click(tile('kanone:1')); const r = click('[data-act="raiseW"][data-arg="kanone:1"]'); return r + ' ' + toast() + ' ' + JSON.stringify(st()) + err(); });
      await step('Knopf Teilen kanone:2', function () { const r = click('[data-act="split"][data-arg="kanone:2"]'); return r + ' ' + JSON.stringify(st()) + err(); });
      await step('Ziehen: streu -> welle (Fusion, 300)', async function () { return await drag(tile('streu:1'), tile('welle:1')) + ' ' + JSON.stringify(st()); });
      await step('Knopf Zerlegen', function () { const b = q('[data-act="unfuse"]'); return click(b) + ' ' + toast() + ' ' + JSON.stringify(st()) + err(); });
      await step('Rezeptbuch: sturm bauen (FEHLT ist richtig, solange das Rezept unbekannt ist oder Zutaten fehlen)', function () { SP.ui.wsTab('buch'); const r = click('[data-act="fuse"][data-arg="sturm"]'); SP.ui.wsTab('lager'); return r + ' ' + toast() + ' ' + JSON.stringify(st()) + err(); });
      await step('Ziehen: sturm -> streu (Dreifach, 600)', async function () { return await drag(tile('sturm:1'), tile('streu:1')) + ' ' + JSON.stringify(st()); });
      await step('Ziehen: ungleiche Stufe / nicht fusionierbar (pistole -> blase)', async function () { return await drag(tile('pistole:1'), tile('blase:1')) + ' cr=' + SP.save.credits; });
      await step('Ziehen: ausgerüstete Waffe aus Platz auf fremde Kachel (versehentliche Fusion?)', async function () {
        SP.save.inv['laser:1'] = SP.save.inv['laser:1'] || 1; SP.save.slots[0] = 'laser:1'; SP.fixSlots(); SP.ui.render();
        const before = JSON.stringify(st()); return 'vorher ' + before + ' :: ' + await drag(slot(0), tile('blase:1')) + ' ' + JSON.stringify(st());
      });
      await step('Waffenkühler kaufen + 4x aufwerten Platz 1', function () { pick(0); const r = [click('#ws-detail [data-act="gearBuy"]')]; for (let i = 0; i < 4; i++) r.push(click('#ws-detail [data-act="gearUp"]')); return r.join(',') + ' wcool=' + JSON.stringify(SP.wcoolOf(SP.save.ship)) + ' cr=' + SP.save.credits + err(); });
      await step('Ablegen-Knöpfe', function () { SP.save.slots[0] = Object.keys(SP.save.inv)[0]; SP.fixSlots(); SP.ui.render(); const r = [pick(0) + click('[data-act="clearSlot"][data-arg="0"]'), pick(5) + click('[data-act="clearCo"]')]; return r.join(',') + ' ' + JSON.stringify(SP.save.slots) + err(); });
      await step('Knopf Ausrüsten / An Co-Pilot', function () { const k = Object.keys(SP.save.inv)[0]; if (!q('.tile.sel')) click(tile(k)); const a = q('[data-act="equipCo"]'), r1 = click(a); if (!q('.card.detail')) click(tile(k)); const b = q('[data-act="equipW"]'), r2 = b ? click(b) : 'kein Knopf'; return r1 + ',' + r2 + ' ' + JSON.stringify(SP.save.slots) + err(); });
      await step('Touch: gedrückt halten und ziehen (blase -> Platz 3)', async function () { SP.save.inv['blase:1'] = 1; SP.save.slots[2] = null; SP.ui.render(); return await drag(tile('blase:1'), slot(2), 'touch') + ' ' + JSON.stringify(SP.save.slots); });
      await step('Upgrade-Kachel antippen', function () { click('[data-act="selU"][data-arg="rate"]'); const d = q('.card.detail'); return d ? d.textContent.slice(0, 80) : 'KEIN DETAIL'; });
      await step('Ende', function () { return JSON.stringify(st()) + err(); });
    }

    if (mode === 'bank') {   // Werkbank, Rezeptbuch, Rezept-Regal, Verkauf. Aufruf mit ?m=bank&credits=9000&ups=2&view=werkstatt&mods=laser,gewehr,gewehr,streu,kanone,kanone,pistole&recipes=none
      await open('');
      const B = function () { const b = SP.ui.bench.state(); return 'A=' + b.a + ' B=' + b.b + ' ask=' + b.ask + ' last=' + (b.last ? b.last.key + (b.last.fresh ? '(neu)' : '') : '-'); };
      const out = function () { const o = q('.b-out'); return o ? o.className.replace('b-out ', '') + ' [' + o.textContent.trim() + '] msg=[' + q('.b-msg').textContent.slice(0, 90) + '] knopf=[' + [].map.call(D.querySelectorAll('.b-act .btn'), function (b) { return b.textContent + (b.disabled ? '(aus)' : ''); }).join('|') + ']' : 'KEINE WERKBANK'; };
      const bt = function (k) { return q('.b-grid [data-arg="' + k + '"]'); }, sock = function (w) { return q('.b-sock[data-arg="' + w + '"]'); };
      const small = function (sel) { const bad = []; D.querySelectorAll(sel).forEach(function (el) { const r = el.getBoundingClientRect(); if (r.width && (r.width < 44 || r.height < 44)) bad.push(el.className.split(' ')[0] + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }); return bad.length ? 'ZU KLEIN: ' + bad.slice(0, 5).join(', ') : 'alle >= 44 px'; };
      await step('Start', function () { return JSON.stringify(st()) + ' Rezepte=' + SP.knownRecipes().length + ' Aufteilung=' + SP.ui.ws.mode() + ' Fenster=' + W.innerWidth + 'x' + W.innerHeight; });
      await step('Reiter Werkbank', function () { return (SP.ui.wsTab('werkbank'), 'ok') + ' ' + out(); });
      await step('Zielgrößen Werkbank', function () { return small('.dock-pane.on button, .dock-tab'); });
      await step('kein waagerechtes Rollen', function () { const b = D.getElementById('panel-body'); return 'Breite ' + b.scrollWidth + ' <= ' + b.clientWidth + ': ' + (b.scrollWidth <= b.clientWidth) + ', Werkbank ganz sichtbar: ' + (q('.bench').getBoundingClientRect().bottom <= W.innerHeight && q('.b-act').getBoundingClientRect().bottom <= W.innerHeight); });
      await step('Tipp: laser, dann pistole (ungültig)', function () { return click(bt('laser:1')) + ',' + click(bt('pistole:1')) + ' ' + B() + ' ' + out(); });
      await step('Bauen bei ungültig', function () { const a = JSON.stringify(st()); return click('.b-act [data-act="benchGo"]') + ' unverändert=' + (a === JSON.stringify(st())); });
      await step('Fassung B antippen (zurücklegen)', function () { return click(sock('b')) + ' ' + B(); });
      await step('Tipp: gewehr (unbekannte Fusion, eins ausgerüstet, eins frei?)', function () { return click(bt('gewehr:1')) + ' ' + B() + ' ' + out() + ' Kachelhinweise=' + [].map.call(D.querySelectorAll('.b-grid .b-hint'), function (x) { return x.textContent; }).join(','); });
      await step('Ausprobieren (laser steckt im Schiff -> Rückfrage)', function () { return click('.b-act [data-act="benchGo"]') + ' ' + B() + ' ' + out() + ' ' + JSON.stringify(st().inv); });
      await step('Abbrechen', function () { return click('[data-act="benchNo"]') + ' ' + B(); });
      await step('Ausprobieren + Trotzdem bauen', function () { return click('.b-act [data-act="benchGo"]') + ',' + click('[data-act="benchYes"]') + ' ' + B() + ' ' + out() + ' toast=[' + toast() + '] ' + JSON.stringify(st()) + ' kennt rail=' + SP.knows('rail') + err(); });
      await step('Weiter kombinieren (Ergebnis in A)', function () { return click('.b-act [data-act="benchPut"]') + ' ' + B() + ' ' + out(); });
      await step('Zerlegen an der Werkbank', function () { return click('.b-act [data-act="benchUnfuse"]') + ',' + click('[data-act="benchYes"]') + ' ' + B() + ' ' + out() + ' ' + JSON.stringify(st())  + err(); });
      await step('Bauen (bekannt)', function () { return click('.b-act [data-act="benchGo"]') + ' ' + B() + ' ' + out(); });
      await step('Tipp: kanone zweimal (Stufe)', function () { return click(bt('kanone:1')) + ',' + click(bt('kanone:1')) + ' ' + B() + ' ' + out(); });
      await step('Verschmelzen', function () { return click('.b-act [data-act="benchGo"]') + ',' + click('[data-act="benchYes"]') + ' ' + B() + ' ' + JSON.stringify(st().inv); });
      await step('Teilen an der Werkbank', function () { click('.b-act [data-act="benchPut"]'); return click('.b-act [data-act="benchSplit"]') + ' ' + B() + ' ' + JSON.stringify(st().inv) + err(); });
      await step('Ziehen: Kachel -> Fassung A (Maus)', async function () { click(sock('b')); click(sock('a')); return await drag(bt('streu:1'), sock('a')) + ' ' + B(); });
      await step('Ziehen: Kachel -> Fassung B (Touch, gedrückt halten)', async function () { return await drag(bt('gewehr:1'), sock('b'), 'touch') + ' ' + B() + ' ' + out(); });
      await step('Reiter wechseln und zurück: Werkbank behält ihre Zutaten, Lager unverändert', function () { const a = JSON.stringify(st().inv); click('[data-act="wsTab"][data-arg="lager"]'); click('[data-act="wsTab"][data-arg="haendler"]'); return B() + ' ' + (a === JSON.stringify(st().inv)); });
      await step('Kaufen: entdeckte Rezepte', function () { const r = (SP.ui.wsTab('kaufen'), 'ok'); return r + ' ' + q('.b-count').textContent + ' Zeilen=' + [].map.call(D.querySelectorAll('.recs.built .tile'), function (x) { return x.textContent; }).join(' / ') + ' Entwicklerliste=' + D.querySelectorAll('[data-act="devRecipe"]').length + ' ' + small('.dock-pane.on button'); });
      await step('Kaufen: Rezept antippen (Blatt), Stufe 2 und zurück, bauen lassen', function () { const b = q('.recs.built [data-act="pickRecipe"]'), c = SP.save.credits; const r = click(b); const txt = q('.b-pick .b-msg') ? q('.b-pick .b-msg').textContent : 'KEIN BLATT'; click('[data-act="pickLvl"][data-arg="1"]'); const l2 = q('[data-act="pickBuild"]').textContent; click('[data-act="pickLvl"][data-arg="-1"]'); const quote = SP.quote({ make: b.dataset.arg + ':1' }); const r2 = click('[data-act="pickBuild"]'); return r + ' ' + b.dataset.arg + ' [' + txt + '] Stufe 2: [' + l2 + '] bauen ' + r2 + ' Angebot ' + quote.price + ' abgebucht ' + (c - SP.save.credits) + ' ' + small('.b-pick button') + ' toast=[' + toast() + '] ' + JSON.stringify(st().inv) + err(); });
      await step('Lager: Stufe und Upgrade direkt an der Waffe kaufen', function () { click('[data-act="wsTab"][data-arg="lager"]'); const k = Object.keys(SP.save.inv)[0], c = SP.save.credits; click(tile(k)); const b = q('[data-act="raiseW"]'), lab = b ? b.textContent : 'KEIN KNOPF', pre = q('.detail .raise') ? q('.detail .raise').textContent : 'KEINE VORSCHAU'; const r = click(b); const c2 = SP.save.credits; const u = q('[data-act="upAdd"][data-arg^="crit"]'), ul = u ? u.textContent : '-'; const r2 = click(u); click('[data-act="selNone"]'); return k + ' [' + lab + '] [' + pre + '] ' + r + ' abgebucht ' + (c - c2) + ' :: Krit [' + ul + '] ' + r2 + ' abgebucht ' + (c2 - SP.save.credits) + ' ' + JSON.stringify(st().inv) + err(); });
      await step('Händler: Regal Rezepte', function () { click('[data-act="wsTab"][data-arg="haendler"]'); const r = click('[data-act="shopSub"][data-arg="rezepte"]'); const t = D.querySelectorAll('[data-act="buyRecipe"]'); return r + ' ' + t.length + ' Rezepte, zeigt Zutaten: ' + /\+/.test(q('.recs').textContent) + ' ' + small('.dock-pane.on button'); });
      await step('Rezept kaufen', function () { const t = q('[data-act="buyRecipe"]'), id = t.dataset.arg, c = SP.save.credits; return click(t) + ' ' + id + ' Preis=' + (c - SP.save.credits) + ' bekannt=' + SP.knows(id) + ' danach ' + D.querySelectorAll('[data-act="buyRecipe"]').length + ' im Regal, noch dabei=' + !!q('[data-act="buyRecipe"][data-arg="' + id + '"]') + ' toast=[' + toast() + ']' + err(); });
      await step('Rezept ohne Geld', function () { SP.save.credits = 100; SP.ui.render(); const t = q('[data-act="buyRecipe"]'); return 'disabled=' + t.disabled; });
      await step('Verkaufen: Kachel, dann Fläche', function () { click('[data-act="shopSub"][data-arg="verkauf"]'); const c = SP.save.credits, k = 'kanone:1'; const a = click('[data-act="sellTile"][data-arg="w|' + k + '"]'), z = q('#sellzone').textContent, b = click('#sellzone'); return a + ' [' + z + '] ' + b + ' Erlös=' + (SP.save.credits - c) + ' toast=[' + toast() + '] ' + JSON.stringify(st().inv) + ' ' + small('.dock-pane.on button') + err(); });
      await step('Verkaufen: Upgrade auf die Fläche ziehen, bestätigen', async function () { const c = SP.save.credits; const r = await drag(q('.sellgrid [data-drag="u|rate"]'), q('#sellzone')); const z = q('#sellzone').className; click('#sellzone'); return r + ' ' + z + ' Erlös=' + (SP.save.credits - c) + ' ups=' + JSON.stringify(SP.save.ups); });
      await step('Lager: Detailblatt-Knöpfe Werkbank und Verkaufen', function () { click('[data-act="wsTab"][data-arg="lager"]'); const k = Object.keys(SP.save.inv)[0]; click(tile(k)); const d = q('.card.detail'); const names = d ? [].map.call(d.querySelectorAll('.btn'), function (b) { return b.textContent; }).join('|') : 'KEIN DETAIL'; const c = SP.save.credits; const a = click('[data-act="sellW"]'), t1 = q('[data-act="sellW"]').textContent, same = c === SP.save.credits; return names + ' :: 1. Tipp ' + a + ' [' + t1 + '] unverändert=' + same; });
      await step('Lager: Auf die Werkbank', function () { const r = click('.card.detail [data-act="benchPut"]'); return r + ' ' + B() + ' Reiter=' + SP.ui.ws.tab(); });
      await step('Lager: Waffe auf Waffe ziehen (Abkürzung, unbekannt)', async function () { SP.save.inv = { 'blase:1': 1, 'flamme:1': 1, 'pistole:1': 1 }; SP.save.slots = SP.save.slots.map(function () { return null; }); SP.save.recipes = {}; click('[data-act="wsTab"][data-arg="lager"]'); SP.ui.render(); return await drag(tile('blase:1'), tile('flamme:1')) + ' ' + JSON.stringify(st().inv) + ' Rezepte=' + SP.knownRecipes().join(); });
      await step('Lager: ungültig gezogen (pistole)', async function () { const k = Object.keys(SP.save.inv).filter(function (x) { return x.indexOf('pistole') < 0; })[0]; const a = JSON.stringify(st()); return await drag(tile('pistole:1'), tile(k)) + ' unverändert=' + (a === JSON.stringify(st())); });
      await step('Entwicklermodus an: Liste aller Rezepte', function () { SP.act.setDev(true); (SP.ui.wsTab('werkbank'), 'ok'); (SP.ui.wsTab('kaufen'), 'ok'); const n = D.querySelectorAll('[data-act="devRecipe"]').length; const r = click('[data-act="devRecipe"][data-arg="prisma"]'); const res = n + ' Kacheln, ' + r + ' prisma im Lager=' + SP.invCount('prisma:1') + ' Menü Testgelände sichtbar=' + (W.getComputedStyle(q('#scr-menu [data-arg="test"]')).display !== 'none'); SP.act.setDev(false); return res + ' -> aus: ' + D.querySelectorAll('[data-act="devRecipe"]').length + ' Kacheln, Testgelände sichtbar=' + (W.getComputedStyle(q('#scr-menu [data-arg="test"]')).display !== 'none'); });
      await step('Ende', function () { return JSON.stringify(st()) + err(); });
    }

    if (mode === 'werk2') {
      await open('');
      await step('Start', function () { return st(); });
      await step('Platz 1 (gewehr, 2 Stück: 1 frei, 1 im Platz) antippen, + einbauen', function () {
        click(slot(0)); const sel = q('.slot.sel') ? 'Platz markiert' : 'Platz nicht markiert'; const r = click('[data-act="upAdd"][data-arg="rate|gewehr:1"]');
        return sel + ' ' + r + ' ' + JSON.stringify(st()) + err();
      });
      await step('− ausbauen am gewählten', function () { const b = q('[data-act="upDel"]:not([disabled])'); const a = b ? b.dataset.arg : '-'; return click(b) + ' ' + a + ' ' + JSON.stringify(st()) + err(); });
      await sleep(2500);
      await step('Platz 3 (laser) auf Kachel blase ziehen', async function () {
        const d = tile('blase:1'), c = ctr(d), el = D.elementFromPoint(c.x, c.y);
        const info = 'Treffer=' + (el ? el.tagName + '.' + el.className : null) + ' ';
        return info + await drag(slot(2), d) + ' ' + JSON.stringify(st());
      });
      await sleep(2500);
      await step('Platz 2 (gewehr) auf Kachel kanone ziehen (will eigentlich nur ablegen)', async function () { return await drag(slot(1), tile('kanone:1')) + ' ' + JSON.stringify(st()); });
      await sleep(2500);
      await step('Platz 1 (gewehr) auf Kachel gewehr ziehen (gleiche Waffe)', async function () { const t = tile('gewehr:1'); return (t ? '' : 'keine freie gewehr-Kachel ') + await drag(slot(0), t) + ' ' + JSON.stringify(st()); });
      await step('Schiffswechsel-Duplikat über die Oberfläche', async function () {
        SP.resetSave(); const s = SP.save; s.credits = 9000; SP.newShip('phantom'); SP.devFit('vanguard', { copilot: 1 }); s.inv = { 'laser:1': 1 }; s.slots = [null, null, null, null, null, 'laser:1'];
        s.ship = 'phantom'; SP.ui.show('werkstatt'); const r = await drag(tile('laser:1'), slot(0)); s.ship = 'vanguard'; SP.ui.show('werkstatt');
        return r + ' ' + JSON.stringify(s.slots) + ' Plätze: ' + [].map.call(D.querySelectorAll('.dock-bay .sock .sr'), function (b) { return b.textContent.split(' · ')[0]; }).join(' | ') + ' Kachel ausgerüstet-Markierung=' + !!q('.tile.eq') + err();
      });
      await step('Lange Namen: breiteste Kachelbeschriftung', function () {
        SP.save.credits = 0; SP.ui.show('werkstatt'); let worst = '', over = 0;
        D.querySelectorAll('.tile .t-name').forEach(function (n) { if (n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1) { over++; if (n.textContent.length > worst.length) worst = n.textContent; } });
        const t = q('.tile'); return over + ' Beschriftungen abgeschnitten/überlaufend, längste: ' + worst + ' Kachelbreite=' + Math.round(t.getBoundingClientRect().width);
      });
    }

    if (mode === 'hangar') {
      await open('?credits=9999999&view=hangar');
      for (const ship of ['vanguard', 'aegis', 'phantom', 'corsair', 'stilett', 'sammler', 'igel', 'falke', 'tandem', 'salamander', 'dynamo', 'schildwall']) {
        await step('Hangar ' + ship, function () {
          const r = [];
          SP.LEVELS.slice(0, 3).forEach(function (l) { SP.save.completed[l.id] = true; });   // Mittelklasse freigeschaltet
          SP.ui.run(SP.ui.actions.hgLook, ship);   // Kachel antippen: erst dann steht der Kaufknopf da
          if (!SP.save.ships[ship]) r.push('kauf:' + click('[data-act="buyShip"][data-arg="' + ship + '"]')); else if (SP.save.ship !== ship) r.push('wahl:' + click('[data-act="selectShip"][data-arg="' + ship + '"]'));
          let n = 0, b;
          while (n < 600 && (b = q('#panel-body [data-act="upAttr"]:not([disabled])'))) { b.click(); n++; }
          /* Geräte in der Werkstatt: jede Fassung antippen, kaufen, bis zur höchsten Stufe aufwerten */
          SP.ui.show('werkstatt'); SP.ui.wsTab('geraete');
          for (const g of SP.ui.gear.places(ship)) {
            const f = '.gsock[data-arg="' + g.kind + '|' + g.slot + '"]'; click(f);
            if (!click('#ws-detail [data-act="gearFit"], #ws-detail [data-act="gearBuy"]:not([disabled])')) continue;
            for (let i = 0; i < 3 && q('#ws-detail [data-act="gearUp"]:not([disabled])'); i++) { click('#ws-detail [data-act="gearUp"]'); n++; }
          }
          SP.ui.wsTab('lager'); SP.ui.show('hangar');
          const s = SP.save.ships[ship], places = SP.ui.gear.places(ship), full = places.filter(function (g) { return s.fit[g.kind][g.slot]; }).length;
          const atOk = SP.ATTRS.every(function (a) { return s.attrs[a.id] >= SP.attrMax(ship, a.id) * SP.ATTR_PTS; });
          return r.join(',') + ' Klicks=' + n + ' aktiv=' + SP.save.ship + ' Fassungen=' + full + '/' + places.length + ' attrVoll=' + atOk + ' cr=' + SP.save.credits + ' fit=' + JSON.stringify(s.fit) + err();
        });
        await step('Hangar-Text ' + ship, function () { return [].map.call(D.querySelectorAll('#panel-body .card p.dim'), function (p) { return p.textContent; }).slice(-3).join(' | '); });
        await step('Werkstatt ' + ship, function () { SP.ui.show('werkstatt'); const r = D.querySelectorAll('.dock-bay .sock').length + ' Fassungen ' + q('.dock-stats').textContent + err(); SP.ui.show('hangar'); return r; });
      }
      await step('Kauf ohne Geld', function () { SP.save.credits = 10; SP.save.ships[SP.save.ship].attrs.hull = 0; SP.ui.render(); const b = q('[data-act="upAttr"][data-arg="hull"]'); return 'disabled=' + b.disabled + ' cr=' + SP.save.credits; });
    }

    if (mode === 'save') {
      await open('?credits=1234&view=spielstand');
      await step('Kopieren', async function () { const r = click('[data-act="copy"]'); await sleep(100); return r + ' len=' + q('#save-text').value.length + ' toast=[' + toast() + ']' + err(); });
      await step('Datei-Export', async function () { const r = click('[data-act="export"]'); await sleep(100); return r + err(); });
      await step('Import Müll', async function () { q('#save-text').value = '{kaputt'; const r = click('[data-act="importText"]'); return r + ' toast=[' + toast() + ']' + err(); });
      await step('Import leer', async function () { q('#save-text').value = '  '; const r = click('[data-act="importText"]'); return r + ' toast=[' + toast() + ']' + err(); });
      await step('Import gültig (verändert)', async function () { const o = JSON.parse(SP.exportSave()); o.credits = 4242; o.inv = { 'rail:3:2:1': 2, 'welle_rakete_drohne:1': 1 }; o.slots = ['rail:3:2:1', 'rail:3:2:1', 'rail:3:2:1']; q('#save-text').value = JSON.stringify(o); const r = click('[data-act="importText"]'); return r + ' toast=[' + toast() + '] ' + JSON.stringify([SP.save.credits, SP.save.inv, SP.save.slots]) + err(); });
      await step('Werkstatt nach Import', function () { SP.ui.show('werkstatt'); const r = D.querySelectorAll('.inv[data-drop] .tile').length + ' Kacheln' + err(); SP.ui.show('spielstand'); return r; });
      await step('Bloom', function () { const a = SP.save.bloom; click('[data-act="bloom"]'); return a + ' -> ' + SP.save.bloom + ' ' + q('[data-act="bloom"]').textContent; });
      await step('Zurücksetzen 1. Tipp', function () { click('[data-act="reset"]'); return q('[data-act="reset"]').textContent + ' cr=' + SP.save.credits; });
      await step('Zurücksetzen 2. Tipp', function () { click('[data-act="reset"]'); return 'cr=' + SP.save.credits + ' inv=' + JSON.stringify(SP.save.inv) + ' slots=' + JSON.stringify(SP.save.slots) + ' toast=[' + toast() + ']' + err(); });
      await step('Import Prototyp-Schlüssel über die Oberfläche', function () { q('#save-text').value = JSON.stringify({ v: 3, credits: 9, inv: { 'constructor:1': 1 } }); click('[data-act="importText"]'); const t = toast(); SP.ui.show('werkstatt'); return 'toast=[' + t + '] Werkstatt-Kacheln=' + D.querySelectorAll('.inv[data-drop] .tile').length + ' panel leer=' + (D.getElementById('panel-body').innerHTML.length < 50) + err(); });
    }

    if (mode === 'persist') {   // echte Speicherung ohne Entwicklerparameter, über mehrere Neuladungen
      await open('');
      const LS = 'starfall-protocol-save-v1', phase = +(localStorage.getItem('qm-phase') || 0);
      const next = function () { localStorage.setItem('qm-phase', phase + 1); localStorage.setItem('qm-log', JSON.stringify(out)); location.reload(); };
      if (phase === 0) {
        log('Phase 0 Start ' + JSON.stringify(st()) + ' ls=' + (localStorage.getItem(LS) || '').length);
        click('[data-act="nav"][data-arg="werkstatt"]'); const r = click('[data-act="buyW"][data-arg="pistole"]');
        log('Pistole gekauft: ' + r + ' ' + JSON.stringify(st()) + err()); next(); return;
      }
      if (phase === 1) {
        log('Phase 1 nach Neuladen ' + JSON.stringify(st()) + err());
        localStorage.setItem(LS, JSON.stringify({ v: 2, credits: 500, unlocked: 3, completed: { truemmer: true, nebel: true }, ship: 'vanguard', ships: { vanguard: { attrs: { hull: 6, rate: 4, crit: 3 }, eq: { boost: 1 } } }, modules: { laser: 2, kanone: 1 }, slots: ['laser', 'kanone'] }));
        next(); return;
      }
      if (phase === 2) {
        const a = JSON.stringify(st()); click('[data-act="nav"][data-arg="werkstatt"]'); const e1 = err(); click('[data-act="back"]'); click('[data-act="nav"][data-arg="hangar"]');
        log('Phase 2 alter v2-Stand geladen ' + a + ' ls.v=' + JSON.parse(localStorage.getItem(LS)).v + e1 + err());
        localStorage.setItem(LS, '{nix'); next(); return;
      }
      if (phase === 3) { log('Phase 3 kaputter Inhalt ' + JSON.stringify(st()) + err()); localStorage.setItem(LS, '42'); next(); return; }
      if (phase === 4) { log('Phase 4 Inhalt 42 ' + JSON.stringify(st()) + err()); localStorage.setItem(LS, JSON.stringify({ v: 3, credits: 9, inv: { 'constructor:1': 1 }, slots: ['constructor:1'] })); next(); return; }
      if (phase === 5) { let w = ''; try { click('[data-act="nav"][data-arg="werkstatt"]'); w = 'Werkstatt-Inhalt ' + D.getElementById('panel-body').innerHTML.length + ' Zeichen'; } catch (e) { w = 'EXC ' + e.message; } log('Phase 5 Prototyp-Schlüssel im Speicher ' + JSON.stringify(st()) + ' ' + w + err()); }
    }

    if (mode === 'game') {
      await open('?credits=1');
      await step('Kampagne -> Start Mission 1', async function () { click('[data-act="nav"][data-arg="kampagne"]'); const n = D.querySelectorAll('[data-act="start"]').length; const r = click('#panel-body [data-act="start"][data-arg="0"]'); await sleep(400); return 'Startknöpfe sichtbar=' + n + ' ' + r + ' Waffen=' + q('#hud-weapons').textContent + err(); });
      await step('Pause/Weiter', async function () { click('[data-act="pause"]'); const a = q('#overlay').textContent.slice(0, 40); const p1 = SP.game.isPaused(); click('[data-act="resume"]'); return a + ' paused=' + p1 + ' -> ' + SP.game.isPaused() + err(); });
      await step('Waffe schalten (Knopf, Taste 1)', async function () { click('#hud-weapons .wbtn'); const a = SP.game.weapons()[0].on; W.dispatchEvent(new W.KeyboardEvent('keydown', { code: 'Digit1', bubbles: true })); return 'nach Knopf on=' + a + ', nach Taste on=' + SP.game.weapons()[0].on + err(); });
      await step('Tasten + Skill + Zeitraffer 30 s ohne Schutz', function () { W.dispatchEvent(new W.KeyboardEvent('keydown', { code: 'ArrowLeft', bubbles: true })); W.dispatchEvent(new W.KeyboardEvent('keydown', { code: 'Space', bubbles: true })); const r = SP.game.simulate(30, 0); W.dispatchEvent(new W.KeyboardEvent('keyup', { code: 'ArrowLeft', bubbles: true })); return JSON.stringify(r) + err(); });
      await step('Zeitraffer bis Ende (god=0) und Endbildschirm', async function () { SP.game.setPaused(false); const r = SP.game.simulate(400, 0); await sleep(100); return JSON.stringify({ t: r.t, over: r.over, hull: r.hull }) + ' Overlay=' + q('#overlay').textContent.slice(0, 120) + err(); });
      await step('Endbildschirm-Knöpfe', async function () { const b = [].map.call(D.querySelectorAll('#overlay .btn'), function (x) { return x.dataset.act; }); const r = click('#overlay [data-act="werkstatt"]'); return b.join(',') + ' -> ' + r + ' Titel=' + q('#panel-title').textContent + err(); });
      for (const ship of ['aegis', 'phantom', 'corsair']) {
        await step('Skill ' + ship + ' Mission 2, 120 s god=1', async function () {
          if (!SP.save.ships[ship]) SP.newShip(ship); SP.save.ship = ship; SP.save.unlocked = 3;
          SP.ui.show('kampagne'); click('#panel-body [data-act="start"][data-arg="1"]'); await sleep(100);
          const r = SP.game.simulate(120, 1); const e = err(); click('[data-act="pause"]'); SP.game.setPaused(true); click('[data-act="quit"]');
          return JSON.stringify({ t: Math.round(r.t), kills: r.kills, hull: r.hull, heat: r.heat, energy: r.energy }) + e + err();
        });
      }
      // Testgelände
      await step('Testgelände öffnen', async function () { SP.save.ship = 'vanguard'; SP.ui.show('menu'); const r = click('#scr-menu [data-act="start"][data-arg="test"]'); await sleep(200); return r + ' Panel=' + q('#testpanel').textContent.length + ' Zeichen' + err(); });
      await step('Chips: kanone, laser wählen; Stufe 3', function () { click('#testpanel [data-act="testMod"][data-arg="kanone"]'); click('#testpanel [data-act="testMod"][data-arg="laser"]'); click('#testpanel [data-act="testLvl"][data-arg="3"]'); return SP.game.weapons().map(function (w) { return w.key; }).join(',') + err(); });
      await step('(c) 3x Feuerrate-Drop, 1x Krit-Drop', function () {
        for (let i = 0; i < 3; i++) click('#testpanel [data-act="testGrant"][data-arg="rate"]'); click('#testpanel [data-act="testGrant"][data-arg="crit"]');
        const heads = [].map.call(D.querySelectorAll('#testpanel h4'), function (h) { return h.textContent; }).filter(function (t) { return /Upgrade/.test(t); });
        const on = [].map.call(D.querySelectorAll('#testpanel [data-act="testUp"].on'), function (b) { return b.dataset.arg; });
        const lines = [].map.call(D.querySelectorAll('#testpanel .card.weapon p'), function (p) { return p.textContent; });
        return JSON.stringify({ keys: SP.game.weapons().map(function (w) { return w.key; }), ueberschriften: heads, markierteChips: on, zeilen: lines }) + err();
      });
      await step('(c) 12x Feuerrate-Drop (über Max)', function () { for (let i = 0; i < 12; i++) click('#testpanel [data-act="testGrant"][data-arg="rate"]'); return SP.game.weapons().map(function (w) { return w.key; }).join(',') + ' testUp=' + SP.game.testUp('rate') + err(); });
      await step('Co-Pilot-Chip, Chips 0 zurück, alle ablegen', function () { click('#testpanel [data-act="testCo"]'); const a = SP.game.weapons().map(function (w) { return w.name; }).join(','); click('#testpanel [data-act="testUp"][data-arg="rate|0"]'); click('#testpanel [data-act="testUp"][data-arg="crit|0"]'); click('#testpanel [data-act="testClear"]'); return a + ' -> ' + SP.game.weapons().map(function (w) { return w.key; }).join(',') + err(); });
      await step('Alle Drops im Testgelände', function () { Object.keys(SP.PICKUPS).forEach(function (k) { for (let i = 0; i < 3; i++) click('#testpanel [data-act="testGrant"][data-arg="' + k + '"]'); }); const r = SP.game.simulate(2, 2); return JSON.stringify(r.ups) + ' wings=' + r.wings + ' gespeichert: wing=' + SP.save.wing + ' ups=' + JSON.stringify(SP.save.ups) + ' attrs=' + JSON.stringify(SP.save.ships.vanguard.attrs) + err(); });
      await step('Rauchtest: jede der Waffen 3 s feuern + zeichnen (Stufe 1)', function () {
        const bad = []; let n = 0; SP.game.testLvl(1);
        Object.keys(SP.MODULES).forEach(function (id) { try { SP.game.setTestMods([id]); SP.game.setPaused(false); const r = SP.game.simulate(3, 2); n++; const e = D.getElementById('err').textContent; if (e) { bad.push(id + ': ' + e); D.getElementById('err').textContent = ''; } if (!r || r.weapons[0].indexOf(id + ':') !== 0) bad.push(id + ': falsche Waffe ' + (r && r.weapons)); } catch (ex) { bad.push(id + ': ' + ex.message); } });
        return n + ' Waffen, Fehler: ' + JSON.stringify(bad);
      });
      await step('Rauchtest: 5 Waffen + Co, Stufe 10, Upgrades 10', function () {
        const bad = []; const ids = Object.keys(SP.MODULES); SP.game.testLvl(10); SP.game.testUp('rate', 10); SP.game.testUp('crit', 10);
        for (let i = 0; i + 5 <= ids.length; i += 5) { try { SP.game.setTestMods(ids.slice(i, i + 5)); SP.game.testCo(true); SP.game.setPaused(false); SP.game.simulate(2, 2); const e = D.getElementById('err').textContent; if (e) { bad.push(ids[i] + ': ' + e); D.getElementById('err').textContent = ''; } } catch (ex) { bad.push(ids[i] + ': ' + ex.message); } }
        return 'Fehler: ' + JSON.stringify(bad) + ' letzte: ' + SP.game.weapons().map(function (w) { return w.name; }).join(' / ');
      });
      await step('Testgelände verlassen', function () { SP.game.setPaused(true); const r = click('#overlay [data-act="quit"]') ; return r + ' ' + (q('#scr-menu').classList.contains('on') ? 'Menü' : 'nicht Menü') + err(); });
    }

    if (mode === 'bench') {   // Mission 1 mit je einer Waffe, unverwundbar: Zeit bis zum Sieg
      await open('?credits=1');
      const ids = (new URLSearchParams(location.search).get('ids') || 'pistole').split(',');
      const lv = +(new URLSearchParams(location.search).get('lvl') || 1), mis = new URLSearchParams(location.search).get('mis') || '0';
      for (const id of ids) {
        await step('M' + (+mis + 1) + ' ' + id + ':' + lv, async function () {
          const runs = [];
          for (let n = 0; n < 2; n++) {
            SP.resetSave(); SP.save.unlocked = 3; SP.save.inv = {}; SP.save.inv[id + ':' + lv] = 1; SP.save.slots = [id + ':' + lv, null, null, null, null, null];
            SP.ui.show('kampagne'); click('#panel-body [data-act="start"][data-arg="' + mis + '"]');
            const r = SP.game.simulate(500, 1); await sleep(30);
            runs.push(Math.round(r.t) + 's' + (r.over === 'win' ? '' : '(' + r.over + ')') + ' hull' + r.hull + ' wings' + r.wings);
            SP.game.stop();
          }
          return runs.join(' | ') + err();
        });
      }
    }
  } catch (e) { log('ABBRUCH ' + e.message); }
  document.title = 'QM UI ' + mode + ' fertig';
})();
