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
    const a = ctr(src), b = dst.x !== undefined ? { x: dst.x, y: dst.y } : ctr(dst); if (ptype === 'touch') b.y += SP.ui.dragHub;   // beim Finger zählt das Zeichen über ihm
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
    if (mode === 'werk') {   // Dock der Werkstatt. Jeder Schritt setzt seinen Ausgangsstand selbst und endet mit OK oder FEHLER; der Titel nennt die Zahl der Fehler.
      await open('');
      let bad = 0;
      const put = function (o) {
        const s = SP.save; SP.ui.halle.stop();
        s.inv = o.inv; s.slots = s.slots.map(function (x, i) { return (o.slots || [])[i] || null; }); s.ups = o.ups || { rate: 0, crit: 0 }; s.credits = o.cr === undefined ? 20000 : o.cr; s.recipes = {};
        SP.fixSlots(); SP.ui.show('menu'); SP.ui.show('werkstatt'); SP.ui.wsTab(o.tab || 'lager'); if (q('#ws-detail [data-act="selNone"]')) click('#ws-detail [data-act="selNone"]');
      };
      const n = function (k) { return SP.save.inv[k] || 0; }, at = function (i) { return SP.save.slots[i]; };
      const must = async function (name, o, fn) {   // fn liefert [Bedingung, Angaben]
        let r; try { put(o); await sleep(60); r = await fn(); } catch (e) { r = [false, 'EXCEPTION ' + e.message]; }
        const e = err(); if (!r[0] || e) bad++;
        log((r[0] && !e ? 'OK      ' : 'FEHLER  ') + name + (r[1] === undefined ? '' : ' => ' + (typeof r[1] === 'string' ? r[1] : JSON.stringify(r[1]))) + (r[0] && !e ? '' : ' ' + JSON.stringify(st())) + e);
      };
      const fitted = async function () { SP.ui.halle.stop(); await sleep(60); return !!q('.fit'); };   // Verschmelzen überspringen, danach steht das Ergebnisblatt
      const more = function () { const b = q('#ws-detail [data-act="sheetM"]'); if (b && b.getAttribute('aria-expanded') !== 'true') click(b); };
      const inv = function () { return { 'blase:1': 1, 'kanone:1': 2, 'streu:1': 1 }; };

      await must('Fassungen zeigen ihre Waffen, leere ein Plus', { inv: inv(), slots: ['blase:1'] }, function () { return [!!q('.sock.full[data-arg="0"]') && !!q('.sock:not(.full)[data-arg="1"] .plus'), D.querySelectorAll('.dock-bay .sock').length + ' Fassungen']; });
      await must('Kachel antippen: Blatt mit Einbauen, Kombinieren und vier Ausbauknoten', { inv: inv() }, function () { click(tile('kanone:1')); return [!!q('#ws-detail [data-act="equipW"]') && !!q('#ws-detail [data-act="combine"]') && D.querySelectorAll('#ws-detail .node').length === 4]; });
      await must('Knopf Einbauen', { inv: inv(), slots: ['blase:1'] }, function () { click(tile('kanone:1')); const r = click('#ws-detail [data-act="equipW"]'); return [r === 'ok' && SP.save.slots.indexOf('kanone:1') >= 0 && at(0) === 'blase:1', r]; });
      await must('Ziehen: Kachel auf belegte Fassung ersetzt', { inv: inv(), slots: ['blase:1'] }, async function () { const r = await drag(tile('kanone:1'), slot(0)); return [at(0) === 'kanone:1' && n('blase:1') === 1, r]; });
      await must('Ziehen: Kachel auf leere Fassung', { inv: inv(), slots: ['blase:1'] }, async function () { const r = await drag(tile('streu:1'), slot(1)); return [at(0) === 'blase:1' && at(1) === 'streu:1', r]; });
      await must('Ziehen: Fassung auf Fassung tauscht', { inv: inv(), slots: ['blase:1', 'streu:1'] }, async function () { const r = await drag(slot(0), slot(1)); return [at(0) === 'streu:1' && at(1) === 'blase:1', r]; });
      await must('Ziehen: Fassung ins Lager baut aus', { inv: inv(), slots: ['blase:1', 'streu:1'] }, async function () { const p = invPoint(); if (!p) return [false, 'KEIN FREIER PUNKT']; const r = await drag(slot(1), p); return [at(1) === null && n('streu:1') === 1, r]; });
      await must('Touch: gedrückt halten und ziehen', { inv: inv(), slots: ['blase:1'] }, async function () { const r = await drag(tile('streu:1'), slot(1), 'touch'); return [at(1) === 'streu:1', r]; });
      await must('Leere Fassung ist nicht ziehbar', { inv: inv(), slots: ['blase:1'] }, function () { return [slot(1).dataset.drag === undefined]; });
      await must('Fassung antippen, mit dem Symbol ausbauen', { inv: inv(), slots: ['blase:1', 'streu:1'] }, function () { pick(1); const r = click('#ws-detail [data-act="clearSlot"][data-arg="1"]'); return [r === 'ok' && at(1) === null, r]; });
      await must('Knoten Stufe 2: zweites Exemplar aus dem Lager', { inv: inv(), slots: ['blase:1'] }, function () { click(tile('kanone:1')); const r = click('#ws-detail [data-act="raiseW"]'); return [r === 'ok' && n('kanone:2') === 1 && !n('kanone:1') && SP.save.credits === 20000, r]; });
      await must('Waffe am Schiff: ohne „Details" und „Mehr", nichts zu rollen', { inv: { 'streu:3:10:2': 1, 'blase:1': 1 }, slots: ['streu:3:10:2', 'blase:1'] }, function () { pick(0); const d = q('#ws-detail'), x = q('#ws-detail .raus').getBoundingClientRect(); return [!q('#ws-detail .s-foot') && !q('#ws-detail [data-act="sellW"]') && d.scrollHeight <= d.clientHeight + 1 && x.width >= 44 && x.height >= 44, d.scrollHeight + '/' + d.clientHeight]; });
      await must('Teilen unter „Mehr" macht aus Stufe 2 zwei Waffen', { inv: { 'blase:1': 1, 'kanone:2': 1 }, slots: ['blase:1'] }, function () { click(tile('kanone:2')); more(); const r = click('#ws-detail [data-act="split"]'); return [r === 'ok' && n('kanone:1') === 2 && !n('kanone:2'), r]; });
      await must('Feuerrate an der Waffe einbauen und unter „Mehr" ausbauen', { inv: inv(), ups: { rate: 1, crit: 0 } }, function () { click(tile('streu:1')); const r = click('#ws-detail [data-act="upAdd"][data-arg^="rate|"]'), a = n('streu:1:1:0') === 1 && !SP.save.ups.rate; more(); const r2 = click('#ws-detail [data-act="upDel"][data-arg^="rate|"]'); return [r === 'ok' && a && r2 === 'ok' && n('streu:1') === 1 && SP.save.ups.rate === 1, r + ',' + r2]; });
      await must('Feuerrate drosseln und wieder öffnen', { inv: { 'streu:1:2:0': 1, 'blase:1': 1 }, slots: ['streu:1:2:0'], cr: 0 }, function () { click(slot(0)); const r = click('#ws-detail .rate .rn-h:last-child'), a = at(0) === 'streu:1:2:0:1', r2 = click('#ws-detail .rate .rn-h:first-child'); return [r === 'ok' && a && r2 === 'ok' && at(0) === 'streu:1:2:0', r + ',' + r2]; });
      await must('Ohne Geld bleiben die Kaufknoten gesperrt', { inv: { 'blase:1': 1 }, cr: 0 }, function () { click(tile('blase:1')); const r = click('#ws-detail [data-act="upAdd"][data-arg^="rate|"]'); return [r === 'DISABLED', r]; });
      await must('Ziehen: Kachel mit zwei gleichen Waffen auf sich selbst hebt die Stufe', { inv: inv() }, async function () { const t = tile('kanone:1'), c = ctr(t), r = await drag(t, { x: c.x + 3, y: c.y + 3 }); return [n('kanone:2') === 1 && await fitted(), r]; });
      await must('Ziehen: Streulauf auf Energieblase wird Plasmaschrot, Ergebnisblatt', { inv: inv() }, async function () { const r = await drag(tile('streu:1'), tile('blase:1')); return [n('schrot:1') === 1 && !n('streu:1') && await fitted() && SP.knows('schrot'), r]; });
      await must('Ergebnisblatt schließen: Ergebnis liegt im Lager', { inv: inv() }, async function () { await drag(tile('streu:1'), tile('blase:1')); await fitted(); const r = click('.fit [data-act="fitStore"]'); await sleep(60); return [r === 'ok' && !q('.fit') && !!tile('schrot:1'), r]; });
      await must('Zerlegen unter „Mehr" gibt die Zutaten zurück', { inv: { 'kanone:1': 1, 'schrot:1': 1 } }, function () { click(tile('schrot:1')); more(); const r = click('#ws-detail [data-act="unfuse"]'); return [r === 'ok' && n('blase:1') === 1 && n('streu:1') === 1 && !n('schrot:1'), r]; });
      await must('Ziehen: ungleiche Stufen fragen erst nach der Stufe', { inv: { 'blase:1': 1, 'streu:2': 1 } }, async function () { const r = await drag(tile('streu:2'), tile('blase:1')); SP.ui.halle.stop(); return [n('blase:1') === 1 && n('streu:2') === 1 && D.querySelectorAll('[data-act="mixGo"]').length === 2, r]; });
      await must('Ziehen: eingebaute Waffe auf eine Kachel verschmilzt nicht versehentlich', { inv: inv(), slots: ['streu:1'] }, async function () { const r = await drag(slot(0), tile('blase:1')); return [n('streu:1') === 1 && n('blase:1') === 1 && !n('schrot:1'), r]; });
      await must('Kombinieren im Blatt: zweite Waffe antippen', { inv: inv(), slots: ['kanone:1'] }, async function () { click(tile('streu:1')); const r = click('#ws-detail [data-act="combine"]'); await sleep(60); const r2 = click(q('.dock-pane.on .tile[data-arg="blase:1"]')); await sleep(60); const b = q('[data-act="benchGo"]'); if (b && !n('schrot:1')) click(b); return [n('schrot:1') === 1, r + ',' + r2]; });
      await must('Lager: Kanone 2 + Pendellauf 1, Stufe wählen und bauen', { inv: { 'blase:1': 1, 'lader:2': 1, 'welle:1': 1 }, slots: ['blase:1'] }, async function () { click(tile('lader:2')); click('#ws-detail [data-act="combine"]'); await sleep(60); click(q('.dock-pane.on .tile[data-arg="welle:1"]')); SP.ui.halle.stop(); await sleep(60); const b = D.querySelectorAll('#ws-detail [data-act="mixGo"]'), l = b.length, r = click(b[0]); await fitted(); return [l === 2 && r === 'ok' && n('welle_lader:2') === 1 && !n('lader:2') && !n('welle:1') && SP.save.credits < 20000 && !!q('.fit'), r + ' ' + l + ' Stufen']; });
      const Z = function (id) { const r = click('.b-grid [data-arg="' + id + '"]'); SP.ui.halle.stop(); return r; };
      await must('Werkbank: Kanone 1 (am Schiff) + Pendellauf 2, die höhere Waffe bleibt', { inv: { 'blase:1': 1, 'lader:1': 1, 'welle:2': 1 }, slots: ['blase:1', 'lader:1'], tab: 'werkbank' }, async function () { const r = [Z('lader'), Z('welle'), click('[data-act="benchAuch"]')]; while (SP.ui.bench.state().lvl > 1) r.push(click('[data-act="benchLvl"][data-arg="-1"]')); r.push(click('[data-act="benchGo"]')); await fitted(); return [n('welle_lader:1') === 1 && n('welle:2') === 1 && !n('lader:1') && SP.save.slots.indexOf('welle_lader:1') >= 0, r.join()]; });
      await must('Werkbank: Verkauftes bleibt Zutat, Probieren ist kostenlos, das Ergebnis ist gleich Zutat', { inv: { 'blase:1': 1, 'laser:1': 1, 'gewehr:1': 1 }, tab: 'werkbank' }, async function () { SP.LEVELS.slice(0, 3).forEach(function (l) { SP.save.completed[l.id] = 1; }); SP.save.had.laser = SP.save.had.gewehr = 1; SP.act.sell('laser:1', 1); SP.act.sell('gewehr:1', 1); const c = SP.save.credits, r = [Z('laser'), Z('gewehr')]; await sleep(60); const e = SP.knows('rail') && SP.save.credits === c + SP.FIND_LOHN && !n('rail:1') && !!q('.b-grid [data-arg="rail"]'); r.push(click('[data-act="benchGo"]')); await fitted(); SP.save.completed = {}; return [e && n('rail:1') === 1 && SP.save.credits < c, r.join()]; });
      await must('Werkbank: Ergebnis antippen forscht damit weiter, Zurück geht Schritt für Schritt, der Entdeckerlohn kommt nur einmal', { inv: { 'blase:1': 1 }, tab: 'werkbank' }, async function () {
        const roh = Object.keys(SP.MODULES).filter(function (i) { return !SP.MODULES[i].from; }), s = SP.save, b = function () { const x = SP.ui.bench.state(); return x.a + '+' + x.b; }, on = '.b-out[data-act="benchOn"]', zu = '[data-act="benchBack"]'; let w;
        roh.some(function (x) { return roh.some(function (y) { const f = x !== y && SP.fusionOf(x, y); return f && roh.some(function (v) { const g = v !== x && v !== y && SP.fusionOf(f, v); if (!g || g === f) return false; w = [x, y, f, v, g]; return true; }); }); });
        [w[0], w[1], w[3]].forEach(function (i) { s.had[i] = 1; }); SP.ui.bench.set(null, null); SP.ui.render(); const lohn = [w[2], w[4]].filter(function (i) { return !SP.isFind(i); }).length * SP.FIND_LOHN, c = JSON.stringify([s.inv, s.credits + lohn, s.slots]), r = [Z(w[0]), !q(on), Z(w[1])]; SP.ui.halle.stop();
        const g = q(on).getBoundingClientRect(), k = q('[data-act="benchGo"]').getBoundingClientRect(); r.push(g.width >= 44 && g.height >= 44, k.height >= 44 && k.bottom <= W.innerHeight, click(on), b() === w[2] + '+null'); await sleep(40);
        r.push(Z(w[3])); SP.ui.halle.stop(); r.push(b() === w[2] + '+' + w[3], click(on), b() === w[4] + '+null'); const z = q(zu).getBoundingClientRect(); r.push(z.width >= 44 && z.height >= 44, click(zu), b() === w[2] + '+' + w[3], click(zu), b() === w[0] + '+' + w[1], !q(zu), c === JSON.stringify([s.inv, s.credits, s.slots])); SP.ui.bench.set(null, null);
        return [r.every(Boolean), w.join() + ' ' + r.join()]; });
      await must('Werkbank: Unmögliches meldet nur den Satz und bleibt erkennbar', { inv: { 'blase:1': 1, 'flamme:1': 1, 'eis:1': 1 }, tab: 'werkbank' }, function () { const G = Object.keys(SP.MODULES).filter(function (i) { return SP.isPart(i) || SP.MODULES[i].art; }); let a, b; G.some(function (x) { return G.some(function (y) { if (x !== y && !SP.fusionOf(x, y)) { a = x; b = y; return true; } }); }); SP.save.had[a] = SP.save.had[b] = 1; SP.ui.render(); const r = [a, b, Z(a), Z(b)]; return [q('.b-msg').textContent === 'Combination not possible' && !q('[data-act="benchGo"]') && !!q('.b-grid [data-arg="' + b + '"] .t-weiss.x'), r.join() + ' ' + q('.b-msg').textContent]; });
      const vk = function (v) { return q('.sellgrid [data-arg="' + v + '"]'); }, sum = function () { return SP.ui.verkauf.summe(); };
      await must('Verkauf: drei Tipps, einer zurück, alles verkaufen, zurücknehmen', { inv: { 'blase:1': 1, 'kanone:1': 4, 'streu:1': 3 }, slots: ['blase:1'], tab: 'verkauf' }, function () { const c = SP.save.credits, r = [click(vk('w|kanone:1')), click(vk('w|kanone:1')), click(vk('w|streu:1')), click('#sellzone [data-arg="w|streu:1"]')], s = sum(); r.push(click('[data-act="sellGo"]')); const e = n('kanone:1') === 2 && n('streu:1') === 3 && SP.save.credits === c + s.gain && s.n === 2; r.push(click('[data-act="sellUndo"]')); return [e && n('kanone:1') === 4 && SP.save.credits === c, r.join()]; });
      await must('Verkauf: Ausgerüstetes bleibt draußen, das letzte Exemplar fragt einmal nach', { inv: { 'blase:1': 1, 'kanone:1': 1, 'streu:1': 3 }, slots: ['blase:1'], tab: 'verkauf' }, function () { click(vk('w|blase:1')); const a = sum().n === 0; click(vk('w|kanone:1')); click('[data-act="sellGo"]'); const b = n('kanone:1') === 1 && !!q('#sellzone .btn.danger'); click('[data-act="sellGo"]'); return [a && b && n('kanone:1') === 0, a + ',' + b]; });
      await must('Verkauf: gedrückt halten zeigt das Blatt, Ziehen legt in den Korb', { inv: { 'blase:1': 1, 'kanone:1': 2 }, slots: ['blase:1'], tab: 'verkauf' }, async function () { const e = vk('w|kanone:1'), b = e.getBoundingClientRect(), ev = function (t, el) { el.dispatchEvent(new W.PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 5, pointerType: 'touch', button: 0, clientX: b.left + 20, clientY: b.top + 20 })); }; ev('pointerdown', e); await sleep(620); ev('pointerup', D.body); const h = !!q('.k-blatt') && !D.querySelector('.ghost') && sum().n === 0; await sleep(90); click('[data-act="sellInfoOff"]'); const r = await drag(vk('w|kanone:1'), q('#sellzone')); return [h && sum().n === 1, h + ' ' + r]; });
      await must('Werkbank: Suche', { inv: inv(), tab: 'werkbank' }, function () { Object.keys(SP.MODULES).forEach(function (id) { SP.save.had[id] = 1; SP.learn(id); }); SP.ui.render(); const a = D.querySelectorAll('.b-grid .tile').length, f = q('#b-such'); f.value = 'railgun'; f.dispatchEvent(new W.Event('input', { bubbles: true })); const b = D.querySelectorAll('.b-grid .tile').length; return [b > 0 && b < a && !!q('.b-grid [data-arg="rail"]'), a + ' -> ' + b]; });
      await must('Händler: antippen, dann kaufen', { inv: inv(), tab: 'waffen' }, function () { const r = click('[data-act="pickBase"][data-arg="kanone"]'), r2 = click('.b-pick [data-act="buyW"][data-arg="kanone"]'); return [r === 'ok' && r2 === 'ok' && n('kanone:1') === 3 && SP.save.credits < 20000, r + ',' + r2]; });
      await must('Neues Rezept kaufen: der Bereich bleibt offen, das Rezept trägt einen Haken', { inv: inv(), tab: 'rezepte' }, function () { const id = D.querySelectorAll('.recs .tile')[1].dataset.arg; click('.recs .tile[data-arg="' + id + '"]'); const r = click('[data-act="buyRecipe"]'); return [r === 'ok' && SP.knows(id) && SP.ui.bench.state().shop === 'rezepte' && D.querySelectorAll('.recs .tile')[1].dataset.arg === id && !!q('.tile.da.sel'), r]; });
      await must('Händler: vor Mission 2 ist der Energiestrahl gesperrt', { inv: inv(), tab: 'waffen' }, function () { const r = click('[data-act="pickBase"][data-arg="strahl"]'); return [r === 'DISABLED', r]; });
      await must('Waffenkühler in der Fassung kaufen und aufwerten', { inv: inv(), slots: ['blase:1'] }, function () { const w = function () { return SP.wcoolOf(SP.save.ship)[0] || 0; }, a = w(); pick(0); const r = [click('#ws-detail ' + (a ? '[data-act="gearUp"]' : '[data-act="gearBuy"]'))]; r.push(click('#ws-detail [data-act="gearUp"]')); return [w() === a + 2, r.join(',') + ' Stufe ' + w()]; });
      await must('Rollen: Zeichen auf jeder Kachel, Wort im Blatt', { inv: { 'blase:1': 1, 'eis:1': 1, 'streu:1': 1 } }, function () { const z = ['traeger', 'roh', 'form'].map(function (a) { return D.querySelectorAll('.inv[data-drop="inv"] .t-art.' + a).length; }); click(tile('eis:1')); const w = (q('#ws-detail .e-art') || {}).textContent || ''; return [z.join() === '1,1,1' && /Element/.test(w), z.join() + ' ' + w]; });
      await must('Eigenschaften: Symbole auf Kachel und Blatt', { inv: { 'streu:3': 1 } }, function () { const a = tile('streu:3').querySelectorAll('.eig').length; click(tile('streu:3')); return [a > 0 && D.querySelectorAll('#ws-detail .w-eig .eig').length > 0, (q('#ws-detail .eig .zahl') || {}).textContent]; });
      await must('Nur Rohstoffe eingebaut: Hinweis im Lager und am Missionsknopf', { inv: { 'eis:1': 1, 'blase:1': 1 }, slots: ['eis:1'] }, function () { return [!!q('.rawwarn') && !!q('.dock-go .nurroh')]; });
      await must('Mit Träger kein Hinweis', { inv: { 'eis:1': 1, 'blase:1': 1 }, slots: ['eis:1', 'blase:1'] }, function () { return [!q('.rawwarn') && !q('.dock-go .nurroh')]; });
      await must('Schießstand öffnen und schließen, Bestand bleibt', { inv: inv(), slots: ['blase:1'] }, async function () { const a = JSON.stringify(st()), r = click('[data-act="rangeOpen"]'); await sleep(200); const on = SP.range.active(); click('[data-act="rangeClose"]'); return [on && !q('#range') && JSON.stringify(st()) === a, r]; });
      log(bad ? bad + ' FEHLER' : 'alles OK'); D.title = 'QM UI werk: ' + (bad ? bad + ' FEHLER' : 'alles OK'); return;
    }

    if (mode === 'etappen') {   // Mission in Etappen: Station, Werkstatt unterwegs, Schießstand und Verschmelzen bei laufendem Einsatz, Niederlage, Aufgeben
      await open(''); let bad = 0;
      const s = SP.save, L = SP.LEVELS[1], G = SP.game, view = function () { return SP.ui.view(); }, go = '#scr-panel [data-act="start"][data-arg="1"]';
      const must = function (name, ok, info) { const e = err(); if (!ok || e) bad++; log((ok && !e ? 'OK      ' : 'FEHLER  ') + name + (info === undefined ? '' : ' => ' + JSON.stringify(info)) + e); };
      const run = function () { return JSON.stringify(s.run); }, till = async function (f) { for (let i = 0; i < 300 && G.S && !G.S.ended && !f(); i++) G.dev().update(1 / 60); for (let i = 0; i < 400 && !f(); i++) await sleep(25); return f(); }   /* der Zeitraffer ersetzt die wenigen Bilder des Prüfbrowsers */;
      s.unlocked = 2; s.credits = 20000; s.inv = { 'blase:1': 2, 'streu:1': 1 }; s.slots = s.slots.map(function (x, i) { return i ? null : 'blase:1'; }); SP.fixSlots(); SP.commit();
      SP.ui.show('kampagne'); const c1 = click(go); let S = G.S; S.p.inv = 1e9; await sleep(100);   /* die Zeitraffer-Uhr des Browsers kann hier Sekunden springen: das Schiff ist geschützt */
      must('Kampagne startet Mission 2 bei Etappe 1 von 2', !!S && S.stage === 0 && S.stages === 2, c1);
      S.queue.length = 0; S.qi = 0; S.terQ = []; S.terI = 0; S.enemies.length = 0; S.t = 99; G.sys.stageCheck(true); const w = S.guard;
      must('Wächter erscheint, größer als ein gewöhnlicher Gegner', !!w && w.r > SP.ENEMIES[L.stages[0].guard.type].r * SP.SIZE.foe * 1.3, w && [w.def.name, Math.round(w.r)]);
      S.p.inv = 99; if (w) G.sys.kill(w); await till(function () { return view() === 'station'; }); await sleep(100);
      must('Etappe geschafft: Station, Händler zu', view() === 'station' && SP.runLive() === 1 && !SP.shopOpen() && !!q(go), run());
      const r0 = run();
      click('#scr-panel [data-act="nav"][data-arg="werkstatt"]'); SP.ui.wsTab('lager');
      const o1 = click('[data-act="rangeOpen"]'); await sleep(200); const on = SP.range.active(); click('[data-act="rangeClose"]');
      must('Schießstand unterwegs: öffnet, schließt, Einsatz bleibt', on && !q('#range') && run() === r0, [o1, on, SP.range.active(), run() === r0]);
      const r = await drag(q('.dock-pane.on .tile[data-arg="streu:1"]'), q('.dock-pane.on .tile[data-arg="blase:1"]')); SP.ui.halle.stop(); await sleep(60);
      must('Verschmelzen unterwegs: Plasmaschrot, Einsatz bleibt', s.inv['schrot:1'] === 1 && run() === r0, r); SP.ui.fit.close();
      SP.ui.wsTab('haendler'); must('Reiter Händler: geschlossen, Werkbank bleibt', !!q('.st-closed') && !q('[data-act="pickBase"]'));
      click('#scr-panel [data-act="back"]'); must('Zurück aus der Werkstatt führt zur Station', view() === 'station', view());
      SP.ui.show('menu'); const m = click('#menu-run'); must('Hauptmenü: Weiterspielen führt zur Station', m === 'ok' && view() === 'station', m);
      click(go); S = G.S; if (S) S.p.inv = 1e9; await sleep(100); must('Etappe 2 startet', !!S && S.stage === 1, S && S.stage);
      SP.ui.actions.pause(); const p = click('#overlay [data-act="quit"]'); must('Pause: zur Zwischenstation, Wegpunkt bleibt', view() === 'station' && run() === r0, p);
      click(go); S = G.S; if (S) S.p.inv = 1e9; await sleep(100); S.p.inv = 0; S.p.shield = 0; S.p.hull = 1; G.sys.hurt(9999, null, 0, 0); await till(function () { return !!q('#overlay [data-act="retry"]'); });
      must('Niederlage in Etappe 2: Wegpunkt bleibt, Händler offen', SP.runStage(1) === 1 && SP.shopOpen() && /stage 2/i.test((q('#overlay [data-act="retry"]') || {}).textContent), run());
      SP.ui.actions.quit(); SP.ui.show('kampagne'); const a = q('#scr-panel [data-act="runQuit"]'); click(a); const erst = SP.runStage(1); click(q('#scr-panel [data-act="runQuit"]'));
      must('Von vorn: erst beim zweiten Tippen, danach wieder Etappe 1', erst === 1 && SP.runStage(1) === 0, run());
      log(bad ? bad + ' FEHLER' : 'alles OK'); D.title = 'QM UI etappen: ' + (bad ? bad + ' FEHLER' : 'alles OK'); return;
    }

    if (mode === 'bank') {   // Werkbank, Rezeptbuch, Rezept-Regal, Verkauf. Aufruf mit ?m=bank&credits=9000&ups=2&view=werkstatt&mods=laser,gewehr,gewehr,streu,kanone,kanone,puls&recipes=none
      await open('');
      const B = function () { const b = SP.ui.bench.state(); return 'A=' + b.a + ' B=' + b.b + ' last=' + (b.last ? b.last.key + (b.last.fresh ? '(neu)' : '') : '-'); };
      const out = function () { const o = q('.b-out'); return o ? o.className.replace('b-out ', '') + ' [' + o.textContent.trim() + '] msg=[' + q('.b-msg').textContent.slice(0, 90) + '] knopf=[' + [].map.call(D.querySelectorAll('.b-act .btn'), function (b) { return b.textContent + (b.disabled ? '(aus)' : ''); }).join('|') + ']' : 'KEINE WERKBANK'; };
      const bt = function (k) { return q('.b-grid [data-arg="' + k + '"]'); }, sock = function (w) { return q('.b-sock[data-arg="' + w + '"]'); };
      const small = function (sel) { const bad = []; D.querySelectorAll(sel).forEach(function (el) { const r = el.getBoundingClientRect(); if (r.width && (r.width < 44 || r.height < 44)) bad.push(el.className.split(' ')[0] + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }); return bad.length ? 'ZU KLEIN: ' + bad.slice(0, 5).join(', ') : 'alle >= 44 px'; };
      await step('Start', function () { return JSON.stringify(st()) + ' Rezepte=' + SP.knownRecipes().length + ' Aufteilung=' + SP.ui.ws.mode() + ' Fenster=' + W.innerWidth + 'x' + W.innerHeight; });
      await step('Reiter Werkbank', function () { return (SP.ui.wsTab('werkbank'), 'ok') + ' ' + out(); });
      await step('Zielgrößen Werkbank', function () { return small('.dock-pane.on button, .dock-tab'); });
      await step('kein waagerechtes Rollen', function () { const b = D.getElementById('panel-body'); return 'Breite ' + b.scrollWidth + ' <= ' + b.clientWidth + ': ' + (b.scrollWidth <= b.clientWidth) + ', Werkbank ganz sichtbar: ' + (q('.bench').getBoundingClientRect().bottom <= W.innerHeight && true); });
      await step('Tipp: laser, dann puls (ungültig)', function () { return click(bt('laser')) + ',' + click(bt('puls')) + ' ' + B() + ' ' + out(); });
      await step('Kein Bauknopf bei ungültig', function () { const a = JSON.stringify(st()); return !q('[data-act="benchGo"]') + ' unverändert=' + (a === JSON.stringify(st())); });
      await step('Fassung B antippen (zurücklegen)', function () { return click(sock('b')) + ' ' + B(); });
      await step('Tipp: gewehr (unbekannte Fusion, eins ausgerüstet, eins frei?)', function () { return click(bt('gewehr')) + ' ' + B() + ' ' + out() + ' Haken=' + D.querySelectorAll('.b-grid .t-weiss').length; });
      await step('Bauen (laser steckt im Schiff -> nur nach Wahl; Ergebnis übernimmt die Fassung, Ergebnisblatt)', function () { SP.ui.halle.stop(); return click('[data-act="benchAuch"]') + ',' + click('.b-act [data-act="benchGo"]') + ' ' + B() + ' ' + out() + ' ' + JSON.stringify(st().inv); });
      await step('Ergebnisblatt', function () { const f = q('.fit'); return (f ? f.textContent : 'KEIN BLATT') + ' ' + small('.fit button') + ' kennt rail=' + SP.knows('rail') + err(); });
      await step('Weiter kombinieren (Ergebnis in A)', function () { return click('[data-act="fitMore"]') + ' ' + B() + ' ' + out(); });
      await step('Tipp: kanone zweimal (Stufe)', function () { return click(bt('kanone')) + ',' + click(bt('kanone')) + ' ' + B() + ' ' + out(); });
      await step('Verschmelzen', function () { return click('.b-act [data-act="benchGo"]') + ' ' + B() + ' ' + JSON.stringify(st().inv); });
      await step('Ergebnisblatt schließen', function () { SP.ui.halle.stop(); return click('.fit .x'); });
      await step('Ziehen: Kachel -> Fassung A (Maus)', async function () { click(sock('b')); click(sock('a')); return await drag(bt('streu'), sock('a')) + ' ' + B(); });
      await step('Ziehen: Kachel -> Fassung B (Touch, gedrückt halten)', async function () { return await drag(bt('gewehr'), sock('b'), 'touch') + ' ' + B() + ' ' + out(); });
      await step('Reiter wechseln und zurück: Werkbank behält ihre Zutaten, Lager unverändert', function () { const a = JSON.stringify(st().inv); click('[data-act="wsTab"][data-arg="lager"]'); click('[data-act="wsTab"][data-arg="haendler"]'); return B() + ' ' + (a === JSON.stringify(st().inv)); });
      await step('Meine Rezepte: entdeckte Rezepte', function () { const r = (SP.ui.wsTab('meine'), 'ok'); return r + ' ' + q('.b-count').textContent + ' Zeilen=' + [].map.call(D.querySelectorAll('.recs.built .tile'), function (x) { return x.textContent; }).join(' / ') + ' Entwicklerliste=' + D.querySelectorAll('[data-act="devRecipe"]').length + ' ' + small('.dock-pane.on button'); });
      await step('Meine Rezepte: Rezept antippen (Blatt), Stufe 2 und zurück, bauen lassen', function () { const b = q('.recs.built [data-act="pickRecipe"]'), c = SP.save.credits; const r = click(b); const txt = q('.b-pick .b-msg') ? q('.b-pick .b-msg').textContent : 'KEIN BLATT'; click('[data-act="pickLvl"][data-arg="1"]'); const l2 = q('[data-act="pickBuild"]').textContent; click('[data-act="pickLvl"][data-arg="-1"]'); const quote = SP.quote({ make: b.dataset.arg + ':1' }); const r2 = click('[data-act="pickBuild"]'); return r + ' ' + b.dataset.arg + ' [' + txt + '] Stufe 2: [' + l2 + '] bauen ' + r2 + ' Angebot ' + quote.price + ' abgebucht ' + (c - SP.save.credits) + ' ' + small('.b-pick button') + ' toast=[' + toast() + '] ' + JSON.stringify(st().inv) + err(); });
      await step('Lager: Stufe und Upgrade direkt an der Waffe kaufen', function () { click('[data-act="wsTab"][data-arg="lager"]'); const k = Object.keys(SP.save.inv)[0], c = SP.save.credits; click(tile(k)); const b = q('[data-act="raiseW"]'), lab = b ? b.textContent : 'KEIN KNOPF', pre = D.querySelectorAll('.detail .node[data-vor]').length + ' Knöpfe mit Vorschau'; const r = click(b); const c2 = SP.save.credits; const u = q('[data-act="upAdd"][data-arg^="crit"]'), ul = u ? u.textContent : '-'; const r2 = click(u); click('[data-act="selNone"]'); return k + ' [' + lab + '] [' + pre + '] ' + r + ' abgebucht ' + (c - c2) + ' :: Krit [' + ul + '] ' + r2 + ' abgebucht ' + (c2 - SP.save.credits) + ' ' + JSON.stringify(st().inv) + err(); });
      await step('Händler: Regal Rezepte', function () { click('[data-act="wsTab"][data-arg="haendler"]'); const r = click('[data-act="shopSub"][data-arg="rezepte"]'); const t = D.querySelectorAll('[data-act="pickOffer"]'); return r + ' ' + t.length + ' Rezepte, zeigt Zutaten: ' + /\+/.test(q('.recs').textContent) + ' ' + small('.dock-pane.on button'); });
      await step('Rezept kaufen', function () { const t = q('[data-act="buyRecipe"]'), id = t.dataset.arg, c = SP.save.credits; return click(t) + ' ' + id + ' Preis=' + (c - SP.save.credits) + ' bekannt=' + SP.knows(id) + ' danach ' + D.querySelectorAll('[data-act="pickOffer"]').length + ' im Regal, noch dabei=' + !!q('[data-act="buyRecipe"][data-arg="' + id + '"]') + ' toast=[' + toast() + ']' + err(); });
      await step('Rezept ohne Geld', function () { SP.save.credits = 100; SP.ui.wsTab('rezepte'); const t = q('[data-act="buyRecipe"]'); return 'disabled=' + t.disabled; });
      await step('Verkaufen: Kachel, dann Knopf', function () { click('[data-act="shopSub"][data-arg="verkauf"]'); const c = SP.save.credits, k = 'kanone:1'; const a = click('[data-act="sellTile"][data-arg="w|' + k + '"]'), z = q('#sellzone').textContent, b = click('[data-act="sellGo"]'), b2 = click('[data-act="sellGo"]'); return a + ' [' + z + '] ' + b + ' Erlös=' + (SP.save.credits - c) + ' toast=[' + toast() + '] ' + JSON.stringify(st().inv) + ' ' + small('.dock-pane.on button') + err(); });
      await step('Verkaufen: Upgrade in den Korb ziehen, verkaufen', async function () { const c = SP.save.credits; const r = await drag(q('.sellgrid [data-drag="u|rate"]'), q('#sellzone')); const z = q('#sellzone').className; click('[data-act="sellGo"]'); return r + ' ' + z + ' Erlös=' + (SP.save.credits - c) + ' ups=' + JSON.stringify(SP.save.ups); });
      await step('Lager: Detailblatt-Knöpfe Werkbank und Verkaufen', function () { click('[data-act="wsTab"][data-arg="lager"]'); const k = Object.keys(SP.save.inv)[0]; click(tile(k)); const d = q('.card.detail'); const names = d ? [].map.call(d.querySelectorAll('.btn'), function (b) { return b.textContent; }).join('|') : 'KEIN DETAIL'; const c = SP.save.credits; const a = click('[data-act="sellW"]'), t1 = q('[data-act="sellW"]').textContent, same = c === SP.save.credits; return names + ' :: 1. Tipp ' + a + ' [' + t1 + '] unverändert=' + same; });
      await step('Lager: Kombinieren (zweite Waffe antippen), abbrechen', function () { const r = click('.card.detail [data-act="combine"]'), b = q('.detail.kombi') ? q('.detail.kombi').textContent : 'KEINE ZEILE'; return r + ' ' + b + ' ' + click('[data-act="combineOff"]') + ' Reiter=' + SP.ui.ws.tab(); });
      await step('Lager: Waffe auf Waffe ziehen (Abkürzung, unbekannt)', async function () { SP.save.inv = { 'blase:1': 1, 'flamme:1': 1, 'explosiv:1': 1 }; SP.save.slots = SP.save.slots.map(function () { return null; }); SP.save.recipes = {}; click('[data-act="wsTab"][data-arg="lager"]'); SP.ui.render(); return await drag(tile('blase:1'), tile('flamme:1')) + ' ' + JSON.stringify(st().inv) + ' Rezepte=' + SP.knownRecipes().join(); });
      await step('Lager: ungültig gezogen (Exemplar auf sich selbst)', async function () { const k = Object.keys(SP.save.inv).filter(function (x) { return x === 'explosiv:1'; })[0]; const a = JSON.stringify(st()); return await drag(tile('explosiv:1'), tile(k)) + ' unverändert=' + (a === JSON.stringify(st())); });
      await step('Entwicklermodus an: Liste aller Rezepte', function () { SP.act.setDev(true); (SP.ui.wsTab('werkbank'), 'ok'); (SP.ui.wsTab('meine'), 'ok'); const n = D.querySelectorAll('[data-act="devRecipe"]').length; const r = click('[data-act="devRecipe"][data-arg="prisma"]'); const res = n + ' Kacheln, ' + r + ' prisma im Lager=' + SP.invCount('prisma:1') + ' Menü Testgelände sichtbar=' + (W.getComputedStyle(q('#scr-menu [data-arg="test"]')).display !== 'none'); SP.act.setDev(false); return res + ' -> aus: ' + D.querySelectorAll('[data-act="devRecipe"]').length + ' Kacheln, Testgelände sichtbar=' + (W.getComputedStyle(q('#scr-menu [data-arg="test"]')).display !== 'none'); });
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
      await step('Leuchten aus und an', function () { const a = SP.save.bloom; click('[data-act="bloom"][data-arg="aus"]'); const b = SP.save.bloom; click('[data-act="bloom"][data-arg="an"]'); return a + ' -> ' + b + ' -> ' + SP.save.bloom + ' Titel=' + D.getElementById('panel-title').textContent; });
      await step('Zurücksetzen 1. Tipp', function () { click('[data-act="reset"]'); return q('[data-act="reset"]').textContent + ' cr=' + SP.save.credits; });
      await step('Zurücksetzen 2. Tipp', async function () { await sleep(800); click('[data-act="reset"]'); return 'cr=' + SP.save.credits + ' inv=' + JSON.stringify(SP.save.inv) + ' slots=' + JSON.stringify(SP.save.slots) + ' toast=[' + toast() + ']' + err(); });
      await step('Import Prototyp-Schlüssel über die Oberfläche', function () { q('#save-text').value = JSON.stringify({ v: 3, credits: 9, inv: { 'constructor:1': 1 } }); click('[data-act="importText"]'); const t = toast(); SP.ui.show('werkstatt'); return 'toast=[' + t + '] Werkstatt-Kacheln=' + D.querySelectorAll('.inv[data-drop] .tile').length + ' panel leer=' + (D.getElementById('panel-body').innerHTML.length < 50) + err(); });
    }

    if (mode === 'persist') {   // echte Speicherung ohne Entwicklerparameter, über mehrere Neuladungen
      await open('');
      const LS = 'starfall-protocol-save-v1', phase = +(localStorage.getItem('qm-phase') || 0);
      const next = function () { localStorage.setItem('qm-phase', phase + 1); localStorage.setItem('qm-log', JSON.stringify(out)); location.reload(); };
      if (phase === 0) {
        log('Phase 0 Start ' + JSON.stringify(st()) + ' ls=' + (localStorage.getItem(LS) || '').length);
        click('[data-act="nav"][data-arg="werkstatt"]'); click('[data-act="pickBase"][data-arg="blase"]'); const r = click('[data-act="buyW"][data-arg="blase"]');
        log('Energieblase gekauft: ' + r + ' ' + JSON.stringify(st()) + err()); next(); return;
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

    if (mode === 'endlosneu') {   // Endlosmodus „Von null" mit echter Speicherung über mehrere Neuladungen; Aufruf mit -budget 90000 -size "520,900"; reicht die Zeit nicht, setzt derselbe Aufruf mit -keep fort
      await open('');
      const phase = +(localStorage.getItem('qm-phase') || 0), nav = function (v) { return '[data-act="nav"][data-arg="' + v + '"]'; };
      const next = function () { localStorage.setItem('qm-phase', phase + 1); localStorage.setItem('qm-log', JSON.stringify(out)); location.reload(); };
      const kern = function () { const o = JSON.parse(SP.exportSave()); delete o.endlos; delete o.recipes; return o; };
      const soll = function (name, gut, info) { log((gut && !err() ? 'OK      ' : 'FEHLER  ') + name + (info === undefined ? '' : ' => ' + JSON.stringify(info)) + err()); };
      const L = function () { return SP.endlosLauf('neu'); }, txt = function () { return q('#panel-body').textContent.replace(/[\u00a0\u202f]/g, ' '); };
      const kopf = function () { return q('#panel-credits').textContent; };
      const flieg = async function () {   // bis zum Sieg im Zeitraffer, das Ende in der echten Bildschleife
        for (let i = 0; i < 4000 && SP.game.S && !(SP.game.S.over && SP.game.S.overT < 0.5); i++) { const S = SP.game.S; SP.game.simulate(S.over ? 0.1 : S.t < 40 || (S.boss && S.boss.hp > S.boss.maxhp * 0.2) ? 2 : 0.3, 1); }  // kurze Schritte: endet der Flug im Zeitraffer, meldet er sich nicht bei der Oberfläche
        const wie = SP.game.S && SP.game.S.over; SP.game.setPaused(false);
        for (let i = 0; i < 300 && SP.ui.view() + (SP.game.S ? 'x' : '') !== 'endlos'; i++) { await new Promise(function (r) { requestAnimationFrame(r); }); await sleep(20); }   // auf echte Bilder warten: die virtuelle Zeit läuft ihnen sonst davon
        const S = SP.game.S; return wie + (S ? ' (noch im Flug: ' + [S.over, S.overT, S.ended, SP.game.isPaused(), S.t] + ')' : '');
      };
      if (phase === 0) {
        for (let i = 0; i < 4; i++) SP.save.completed[SP.LEVELS[i].id] = true; SP.save.unlocked = 5; SP.save.credits = 40000; SP.commit(); next(); return;
      }
      if (phase === 1) {
        if (L()) { SP.resetSave(); SP.commit(); localStorage.removeItem('qm-phase'); localStorage.removeItem('qm-log'); location.reload(); return; }   // mitten in dieser Phase abgebrochen (-keep): von vorn, sonst fragt das Spiel nach dem offenen Lauf
        localStorage.setItem('qm-vor', JSON.stringify(kern()));   // nach dem Laden: erst dann ist der Stand in seiner gültigen Form
        soll('Menü → Endlos → Von null → Los', click('#menu-endlos') === 'ok' && kopf().indexOf('Campaign') === 0 && click('[data-act="endlosNeu"][data-arg="neu"]') === 'ok' && SP.endlosAktiv() === 'neu' && !!SP.game.S);
        const w = await flieg(), l = L(); soll('Etappe 1 geflogen, Station', w === 'win' && l && l.nr === 2 && txt().indexOf('For the campaign') >= 0 && kopf().indexOf('Run fund') === 0, { laufkasse: SP.save.credits, kampagne: SP.root.credits });
        const c = SP.save.credits, k = SP.root.credits; click(nav('werkstatt')); SP.ui.wsTab('haendler'); const a = click('[data-act="pickBase"][data-arg="streu"]'), b = click('[data-act="buyW"][data-arg="streu"]');
        soll('Waffe beim Händler aus der Laufkasse gekauft', b === 'ok' && SP.save.credits < c && SP.root.credits === k && !SP.root.inv['streu:1'], [a, b, c, SP.save.credits]);
        click('[data-act="back"]'); const s = click('[data-act="endlosLos"]'); SP.game.simulate(12, 1); const cr = SP.game.S.credits; SP.game.setPaused(false); SP.game.setPaused(true); const u = click('#overlay [data-act="endlosStop"]');
        soll('Etappe 2 aus der Pause unterbrochen', s === 'ok' && u === 'ok' && SP.ui.view() === 'menu' && SP.save === SP.root && L().paid === cr, { gesichert: cr, menue: q('#menu-endlos').textContent });
        localStorage.setItem('qm-kasse', L().stand.credits); next(); return;
      }
      if (phase === 2) {
        soll('nach dem Neuladen wartet Etappe 2, Kampagne aktiv', L() && L().nr === 2 && L().stand.credits === +localStorage.getItem('qm-kasse') && SP.save === SP.root && q('#menu-endlos').textContent.indexOf('Continue run · stage 2') > 0, q('#menu-endlos').textContent);
        click('#menu-endlos'); soll('Fortsetzen', click('[data-act="endlosFort"][data-arg="neu"]') === 'ok' && SP.save === L().stand && !!SP.save.inv['streu:1']);
        click('[data-act="endlosLos"]'); SP.game.simulate(30, 1); localStorage.setItem('qm-kasse', SP.save.credits - L().paid + SP.game.S.credits); next(); return;   // Seite schließt mitten im Flug
      }
      if (phase === 3) {
        if (L() && L().nr === 2) soll('Neuladen mitten im Flug: Münzen gesichert, Etappe 2 steht wieder an', L() && L().nr === 2 && L().stand.credits === +localStorage.getItem('qm-kasse'), [L().stand.credits, +localStorage.getItem('qm-kasse')]);
        click('#menu-endlos'); click('[data-act="endlosFort"][data-arg="neu"]');
        const et = L().nr; if (et < 6) { click('[data-act="endlosLos"]'); const wie = await flieg(); soll('nach dem Neuladen fortgesetzt und Etappe ' + et + ' geflogen', L() && L().nr === et + 1 && SP.ui.view() === 'endlos' && (et < 5 || txt().indexOf('Milestone stage 5 for the campaign') >= 0), wie); localStorage.setItem('qm-log', JSON.stringify(out)); location.reload(); return; }   // jede Etappe nach einem eigenen Neuladen
        const e = q('[data-act="endlosEnde"]'); click(e); const r = e.textContent; await sleep(500); click(e);
        soll('Lauf beendet nach Rückfrage, Andenken steht zur Wahl', r.indexOf('Tap again') > 0 && L() && L().zu && SP.save === SP.root && txt().indexOf('Choose keepsake') >= 0, r); next(); return;
      }
      if (phase === 4) {
        soll('nach dem Neuladen wartet das Andenken', q('#menu-endlos').textContent.indexOf('Keepsake waiting') > 0 && click('#menu-endlos') === 'ok' && txt().indexOf('Choose keepsake') >= 0);
        const t = [].slice.call(D.querySelectorAll('[data-act="endlosWunsch"]')).map(function (x) { return x.title; }), k = q('[data-act="endlosWunsch"]').dataset.arg, als = SP.endlosAndenken().filter(function (x) { return x.key === k; })[0].als, vor = SP.save.inv[als] || 0;
        click('[data-act="endlosWunsch"]'); click('[data-act="endlosMit"]'); soll('Andenken mitgenommen', SP.save.inv[als] === vor + 1 && !L(), { zurWahl: t, als: als }); localStorage.setItem('qm-als', als); next(); return;
      }
      if (phase === 5) {
        const vor = JSON.parse(localStorage.getItem('qm-vor')), nach = kern(), als = localStorage.getItem('qm-als'), anders = Object.keys(Object.assign({}, vor, nach)).filter(function (x) { return JSON.stringify(vor[x]) !== JSON.stringify(nach[x]); });
        const plus = nach.credits - vor.credits, b = SP.endlosBest('neu'); nach.inv[als]--; if (!nach.inv[als]) delete nach.inv[als];
        soll('Kampagne nach dem Lauf und dem Neuladen: nur Credits, Andenken (Lager, Marken) und Einstellungen anders', JSON.stringify(nach.inv) === JSON.stringify(vor.inv) && plus === 5 * SP.endlosSold(4) + SP.endlosMeilPraemie(4) && anders.every(function (x) { return ['credits', 'inv', 'had', 'neu'].concat(SP.signaturVon(SP.parseKey(als).id) ? ['bossw'] : [], SP.ENDLOS_LAUF.einstellungen).indexOf(x) >= 0; }), { anders: anders, plus: plus, best: b.et });
        click('[data-act="nav"][data-arg="kampagne"]'); soll('Kampagne öffnet mit ihrer eigenen Kasse', SP.ui.view() === 'kampagne' && kopf().indexOf('Run fund') < 0, kopf());
      }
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
          SP.ui.show('kampagne'); click('[data-act="kaWahl"][data-arg="1"]'); click('#panel-body [data-act="start"][data-arg="1"]'); await sleep(100);
          const r = SP.game.simulate(120, 1); const e = err(); click('[data-act="pause"]'); SP.game.setPaused(true); click('[data-act="quit"]');
          return JSON.stringify({ t: Math.round(r.t), kills: r.kills, hull: r.hull, heat: r.heat, energy: r.energy }) + e + err();
        });
      }
      // Testgelände
      await step('Testgelände öffnen', async function () { SP.save.ship = 'vanguard'; SP.ui.show('menu'); const r = click('#scr-menu [data-act="start"][data-arg="test"]'); await sleep(200); return r + ' Panel=' + q('#testpanel').textContent.length + ' Zeichen' + err(); });
      await step('Chips: kanone, laser wählen; Stufe 3', function () { click('#testpanel [data-act="testMod"][data-arg="kanone"]'); click('#testpanel [data-act="testMod"][data-arg="laser"]'); click('#testpanel [data-act="testLvl"][data-arg="3"]'); return SP.game.weapons().map(function (w) { return w.key; }).join(',') + err(); });
      await step('(c) 3x Feuerrate-Drop, 1x Krit-Drop', function () {
        for (let i = 0; i < 3; i++) click('#testpanel [data-act="testGrant"][data-arg="rate"]'); click('#testpanel [data-act="testGrant"][data-arg="crit"]');
        const heads = [].map.call(D.querySelectorAll('#testpanel h4'), function (h) { return h.textContent; }).filter(function (t) { return /upgrade/i.test(t); });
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
      const ids = (new URLSearchParams(location.search).get('ids') || 'blase').split(',');
      const lv = +(new URLSearchParams(location.search).get('lvl') || 1), mis = new URLSearchParams(location.search).get('mis') || '0';
      for (const id of ids) {
        await step('M' + (+mis + 1) + ' ' + id + ':' + lv, async function () {
          const runs = [];
          for (let n = 0; n < 2; n++) {
            SP.resetSave(); SP.save.unlocked = 3; SP.save.inv = {}; SP.save.inv[id + ':' + lv] = 1; SP.save.slots = [id + ':' + lv, null, null, null, null, null];
            SP.ui.show('kampagne'); click('[data-act="kaWahl"][data-arg="' + mis + '"]'); click('#panel-body [data-act="start"][data-arg="' + mis + '"]');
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
