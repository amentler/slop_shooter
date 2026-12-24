/* Neuzeichnen ohne Neubau (SP.ui.raster): große Kachelraster bauen nur auf, was zu sehen ist, und eine Ansicht, die sich kaum
   ändert, behält ihre Elemente samt gezeichneter Bilder. Mit Hunderten Waffen kostet ein Tipp sonst mehrere Hundert Millisekunden.
     R.html(name, klasse, liste, kachel, attr)   Raster aus kachel(kennung) → HTML einer Kachel. Beim Zeichnen einer Ansicht bleibt es
                                leer und wird danach gefüllt (R.nach); außerhalb davon (Prüfungen) stehen alle Kacheln schon darin
     R.nach(root)               Raster füllen: zuerst die Kacheln im Blick, der Rest beim Rollen und im Leerlauf. Veraltetes außerhalb des Blicks wird neu, sobald es heranrollt
     R.frisch(name, kennung)    eine Kachel (ohne kennung alle) neu, ohne die Ansicht zu zeichnen
     R.anfang(name)             wieder von vorn: nach Suche und Filter
     R.angleichen(body, html, ort)   gleicht body an html an, statt es zu ersetzen; ort = Kennung des gezeigten Bereichs
                                (wechselt sie, werden die Bereiche .dock-pane neu eingesetzt). false = ging nicht, bitte ersetzen
   Eine Kachel wird nur ersetzt, wenn sich ihr HTML ändert. Klassen, die nebenbei gesetzt wurden (.sel), zählen als Änderung. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, R = UI.raster = { zeichnet: false };
  const SEITE = 32, VORRAT = 72, RUHE = 200, WEIT = 1000, ZEILEN = 4, RAND = 350;   // Kacheln beim Öffnen · so viele bleiben beim Verlassen erhalten · so viele stehen nach kurzer Ruhe bereit · Vorlauf beim Rollen (px) · Zeilen je Block · so weit um den Blick sind Kacheln auf dem Stand und haben ihr Bild (px)
  const ST = {};   // Name → { liste, kachel, zahl, lauf, el: Map Kennung → Element }

  R.html = function (name, klasse, liste, kachel, attr) {
    const st = ST[name] = ST[name] || { zahl: SEITE, lauf: 0, el: new Map() };
    if (R.zeichnet) { st.liste = liste; st.kachel = kachel; st.lauf++; }
    return '<div class="inv ' + klasse + (R.zeichnet ? ' geteilt' : '') + '" data-raster="' + name + '"' + (attr || '') + '>' + (R.zeichnet ? '' : liste.map(kachel).join('')) + '</div>';
  };
  function rollt(g) { return g.closest('.b-scroll, .dock-pane'); }

  /* ---------- Kacheln bauen ---------- */
  const werk = document.createElement('div');
  /* Fehlende und veraltete Elemente in einem Zug. ohneBild: Die Bilder kommen erst, wenn die Kachel in die Nähe des Blicks rollt (e._blass). */
  function bauen(st, ids, ohneBild) {
    const neu = [], blass = [];
    ids.forEach(function (id) {
      const e = st.el.get(id); if (e && e._blass && !ohneBild) { e._blass = false; blass.push(e); }
      if (e && e._lauf === st.lauf && e.className === e._klasse) return;
      const h = st.kachel(id);
      if (e && e._html === h && e.className === e._klasse) e._lauf = st.lauf; else neu.push([id, h, e]);
    });
    if (blass.length) UI.lager.icons(blass);
    if (!neu.length) return;
    werk.innerHTML = neu.map(function (n) { return n[1]; }).join('');
    const l = [].slice.call(werk.children);
    l.forEach(function (e, i) {
      const n = neu[i], alt = n[2]; e._html = n[1]; e._klasse = e.className; e._lauf = st.lauf;
      if (alt) { UI.lager.uebernimm(alt, e); if (alt.parentNode) alt.replaceWith(e); }
      st.el.set(n[0], e);
    });
    if (ohneBild) l.forEach(function (e) { e._blass = true; }); else UI.lager.icons(l);
    werk.textContent = '';
  }
  /* Das Raster ist in Blöcke zu je vier Zeilen geteilt. Blöcke außerhalb des Blicks überspringt der Browser (css: .inv-b), und eine
     neue Kachel ordnet nur ihren eigenen Block neu. Spalten zählt der erste Block. */
  function spalten(g) {
    const b = g.firstElementChild, s = b && getComputedStyle(b).gridTemplateColumns; return s && s.indexOf('px') > 0 ? s.split(' ').length : 4;
  }
  function block(g, i) { while (g.children.length <= i) { const b = document.createElement('div'); b.className = 'inv-b'; g.appendChild(b); } return g.children[i]; }
  /* Die ersten st.zahl Kacheln stehen in der Reihenfolge der Liste im Raster; angefasst wird nur, was nicht schon stimmt. */
  function ordnen(g, st, messen, ohneBild) {
    block(g, 0); const je = messen || !g._je ? ZEILEN * spalten(g) : g._je, n = Math.min(st.zahl, st.liste.length);
    if (g._je === je && g._da <= n && g._liste && g._da <= g._liste.length && gleich(g._liste, st.liste, g._da)) { if (g._da < n) reihen(g, st, je, g._da - g._da % je, n, ohneBild); }
    else reihen(g, st, je, 0, n, ohneBild);
    g._je = je; g._da = n; g._liste = st.liste;
  }
  function gleich(a, b, n) { if (a !== b) for (let i = 0; i < n; i++) if (a[i] !== b[i]) return false; return true; }
  function reihen(g, st, je, von, n, ohneBild) {
    const ids = st.liste.slice(von, n), fehlt = ids.filter(function (id) { return !st.el.has(id); }); if (fehlt.length) bauen(st, fehlt, ohneBild);
    for (let k = 0; k * je < ids.length || !k; k++) {
      const b = block(g, von / je + k); let c = b.firstChild, sammel = null;
      const los = function () { if (sammel) { b.insertBefore(sammel, c); sammel = null; } };
      ids.slice(k * je, (k + 1) * je).forEach(function (id) {
        const e = st.el.get(id);
        if (e === c) { los(); c = c.nextSibling; } else (sammel = sammel || document.createDocumentFragment()).appendChild(e);
      });
      los(); while (c) { const w = c.nextSibling; c.remove(); c = w; }
    }
    const voll = Math.max(1, Math.ceil(n / je)); while (g.children.length > voll) g.lastChild.remove();
  }
  /* Kacheln im Blick (mit Rand): Bereich [von, bis) */
  function blick(g, z) {
    const n = g._da, je = g._je; if (!z || n <= SEITE) return [0, n];
    const r = z.getBoundingClientRect(), oben = r.top - RAND, unten = r.bottom + RAND; let von = n, bis = 0;
    for (let i = 0; i < g.children.length; i++) {
      const b = g.children[i].getBoundingClientRect(); if (b.bottom < oben) continue; if (b.top > unten) break;
      const zeile = (b.height || 1) / Math.ceil(g.children[i].children.length / (je / ZEILEN) || 1);
      von = Math.min(von, i * je + Math.max(0, Math.floor((oben - b.top) / zeile) - 1) * je / ZEILEN); bis = Math.max(bis, i * je + (Math.ceil((unten - b.top) / zeile) + 1) * je / ZEILEN);
    }
    return [von, Math.min(n, bis)];
  }
  function auffrischen(g, st, z) { const b = blick(g, z); bauen(st, st.liste.slice(b[0], b[1])); }
  function knapp(z, weit) { return z.scrollTop + z.clientHeight + weit > z.scrollHeight; }

  /* ---------- Füllen ---------- */
  let gefuellt = null;   // Bereich, der zuletzt gefüllt wurde
  R.nach = function (root) {
    const selb = gefuellt !== null && gefuellt === root._ort;   // derselbe Bereich, nur neu eingesetzt (Handy gedreht): so lang bleiben, dass die Rollhöhe passt
    gefuellt = root.querySelector('[data-raster]') ? root._ort : null;
    root.querySelectorAll('[data-raster]').forEach(function (g) {
      const st = ST[g.dataset.raster]; if (!st || !st.liste) return;
      if (g._voll !== st) { g._voll = st; if (!selb) st.zahl = SEITE; const vorn = new Set(st.liste.slice(0, Math.max(st.zahl, VORRAT))); st.el.forEach(function (e, id) { if (!vorn.has(id)) st.el.delete(id); }); }
      auffrischenAlt(st, g); ordnen(g, st, true); auffrischen(g, st, rollt(g));
    });
    still();
  };
  /* Beim Öffnen liegen die ersten Kacheln noch vom letzten Mal bereit: vor dem Einsetzen auf den Stand bringen */
  function auffrischenAlt(st, g) { if (!g.firstChild) bauen(st, st.liste.slice(0, st.zahl)); }
  R.anfang = function (name) { const st = ST[name]; if (st) st.zahl = SEITE; };
  R.frisch = function (name, id) {
    const st = ST[name]; if (!st) return;
    if (id !== undefined) { const e = st.el.get(id); if (e) { e._lauf = 0; if (e.isConnected) bauen(st, [id]); } return; }
    st.lauf++; document.querySelectorAll('[data-raster="' + name + '"]').forEach(function (g) { auffrischen(g, st, rollt(g)); }); still();
  };
  /* Weitere Kacheln unter dem Blick, in kleinen Schritten über mehrere Bilder; true = es ist noch etwas zu tun */
  function mehr(g, st, z, weit, ms) {
    if (st.zahl >= st.liste.length || !knapp(z, weit)) return false;
    const ende = performance.now() + ms, eng = knapp(z, 160);   // wer schneller rollt, als nachkommt, bekommt größere Schritte
    do { st.zahl += eng ? 8 : knapp(z, weit / 2) ? 4 : 2; ordnen(g, st, false, true); } while (performance.now() < ende && st.zahl < st.liste.length && eng);
    if (eng) auffrischen(g, st, z);
    return st.zahl < st.liste.length;
  }
  let rollend = 0;
  document.addEventListener('scroll', function (e) {
    if (!e.target.querySelector || rollend) return;
    const g = e.target.querySelector('[data-raster]'), st = g && g._voll; if (!st || rollt(g) !== e.target) return;
    const tun = function () { rollend = 0; if (!g.isConnected || g._voll !== st) return; auffrischen(g, st, e.target); if (mehr(g, st, e.target, WEIT, 3)) rollend = requestAnimationFrame(tun); };
    tun(); still();
  }, { capture: true, passive: true });
  /* Handy gedreht: andere Spaltenzahl, aber die Kachel am oberen Rand bleibt, wo sie war */
  function umordnen(g) {
    const z = rollt(g), oben = z ? z.getBoundingClientRect().top : 0, e = z && z.scrollTop > 0 ? [].find.call(g.querySelectorAll('.tile'), function (x) { return x.getBoundingClientRect().bottom > oben + 8; }) : null;
    const y = e ? e.getBoundingClientRect().top - oben : 0;
    ordnen(g, g._voll, true);
    if (e) for (let i = 0; i < 2; i++) z.scrollTop += e.getBoundingClientRect().top - z.getBoundingClientRect().top - y;   // zweimal: übersprungene Blöcke bekommen erst im Blick ihre Höhe
  }
  window.addEventListener('resize', function () { document.querySelectorAll('#panel-body [data-raster]').forEach(function (g) { if (g._voll) umordnen(g); }); });

  /* ---------- Leerlauf: Vorlauf unter dem Blick, noch ohne Bild; je Mal ein paar Millisekunden ---------- */
  const spaeter = window.requestIdleCallback ? function (f) { return window.requestIdleCallback(f, { timeout: 1200 }); } : function (f) { return setTimeout(f, 80); };
  let wartet = false;
  function still() { if (!wartet) { wartet = true; spaeter(leerlauf); } }
  function leerlauf() {
    wartet = false; if (SP.game && SP.game.S) return;
    const ende = performance.now() + 4; let rest = !!rollend;
    if (!rest) document.querySelectorAll('#panel-body [data-raster]').forEach(function (g) {
      const st = g._voll; if (!st) return;
      const z = rollt(g);
      while (!rest && st.zahl < st.liste.length && (st.zahl < RUHE || (z && z.clientHeight && z.scrollTop > 0 && knapp(z, 2 * WEIT)))) { const nah = st.zahl < VORRAT; st.zahl += 4; ordnen(g, st, false, !nah); if (performance.now() > ende) rest = true; }
    });
    if (rest) still();
  }

  /* ---------- Angleichen ---------- */
  const vorlage = document.createElement('template');
  function name(n) {   // wiedererkannt wird ein Element an Kennung, Aufgabe und Ziel oder an seiner ersten Klasse
    if (n.nodeType !== 1) return '#' + n.nodeType;
    const d = n.dataset || {}; return n.nodeName + '|' + (n.id || (d.arg !== undefined && n.classList.contains('tile') ? d.act + '|' + d.arg : n.classList[0] || ''));
  }
  function attribute(a, b) {
    const leinwand = a.nodeName === 'CANVAS';
    for (let i = a.attributes.length - 1; i >= 0; i--) {
      const k = a.attributes[i].name;
      if (!b.hasAttribute(k) && !(leinwand && (k === 'width' || k === 'height' || k === 'data-on' || k === 'style'))) a.removeAttribute(k);   // Maße und Marken gezeichneter Leinwände bleiben
    }
    for (let i = 0; i < b.attributes.length; i++) { const k = b.attributes[i]; if (a.getAttribute(k.name) !== k.value) a.setAttribute(k.name, k.value); }
  }
  function kinder(a, b, gleich) {
    const da = {}; let c = a.firstChild;
    for (let e = c; e; e = e.nextSibling) { const k = name(e); (da[k] = da[k] || []).push(e); }
    const bleibt = new Set();
    for (let n = b.firstChild; n;) {
      const w = n.nextSibling, l = da[name(n)]; let e = l && l.shift();
      if (e && !angleich(e, n, gleich)) { if (e === c) c = c.nextSibling; e.remove(); e = null; }
      if (!e) { e = n; a.insertBefore(e, c); } else if (e === c) c = c.nextSibling; else a.insertBefore(e, c);
      bleibt.add(e); n = w;
    }
    for (let e = a.firstChild; e;) { const w = e.nextSibling; if (!bleibt.has(e)) e.remove(); e = w; }
  }
  function angleich(a, b, gleich) {   // false = lieber ersetzen
    if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return true; }
    if (!gleich && a.classList.contains('dock-pane')) return false;
    if (a.dataset && a.dataset.peek !== b.dataset.peek) return false;   // anderer Probeschuss
    attribute(a, b);
    if (a.dataset && a.dataset.raster) return true;
    kinder(a, b, gleich);
    if ((a.nodeName === 'INPUT' || a.nodeName === 'SELECT') && a.value !== b.value) a.value = b.value;
    return true;
  }
  R.angleichen = function (body, html, ort) {
    const gleich = body._ort === ort, a = body.children; body._ort = ort;
    vorlage.innerHTML = html; const b = vorlage.content.children;
    if (a.length !== 1 || b.length !== 1 || body.childNodes.length !== 1 || !a[0].classList.contains('dock') || a[0].classList[1] !== b[0].classList[1]) return false;
    angleich(a[0], b[0], gleich); vorlage.innerHTML = '';
    return true;
  };
})();
