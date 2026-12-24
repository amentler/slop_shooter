/* Bedienzeiten der Werkstatt mit allen Waffen im Besitz. Aufruf:
     tools/leistung/messen.ps1 -vorher <Stand> -skript tools/leistung/werkbank.js -q "?ship=aegis&credits=9000000"
   Je Handlung [Rechnen samt Anordnen, bis zum nächsten gezeichneten Bild] in ms, Median und längster Wert. */
(async function () {
  window.requestAnimationFrame = window.__raf || window.requestAnimationFrame;
  const raf = window.requestAnimationFrame, s = SP.save, o = {}, ids = SP.weaponIds();
  ids.forEach(function (id, i) { s.inv[id + ':1'] = 1; if (i % 7 === 0) s.inv[id + ':3'] = 2; if (SP.recipeOf(id)) s.recipes[id] = 1; });
  const bild = function () { return new Promise(function (ok) { raf(function () { const c = new MessageChannel(); c.port1.onmessage = ok; c.port2.postMessage(0); }); }); };
  const warte = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
  const mess = async function (name, tun) {
    await warte(350); const a = performance.now(); tun(); void document.body.offsetHeight; const b = performance.now(); await bild(); const c = performance.now();
    (o[name] = o[name] || []).push([b - a, c - a]);
  };
  const act = function (a, arg) { const e = document.createElement('button'); e.dataset.act = a; if (arg !== undefined) e.dataset.arg = arg; e.hidden = true; document.body.appendChild(e); e.click(); e.remove(); };
  const rollen = async function (name, sel, px) {
    await warte(350); const z = document.querySelector(sel); if (!z) { o[name] = 'fehlt'; return; }
    let max = 0; const l = []; for (let i = 0; i < 90; i++) { const a = performance.now(); z.scrollTop += px; await bild(); l.push(performance.now() - a); }
    l.sort(function (x, y) { return x - y; }); o[name] = [l[45], l[85], l[89]].map(Math.round).join('/') + ' (Mitte/95./längstes), Kacheln ' + z.querySelectorAll('.tile').length;
  };
  SP.ui.show('werkstatt'); await warte(500);
  for (let r = 0; r < 4; r++) {
    await mess('Dock zeigen', function () { SP.ui.show('werkstatt'); });
    await mess('Lager', function () { act('wsTab', 'lager'); });
    await mess('Haendler', function () { act('wsTab', 'haendler'); });
    await mess('Rezepte', function () { act('shopSub', 'meine'); });
    await mess('Werkbank', function () { act('shopSub', 'bank'); });
    await mess('Zutat 1', function () { document.querySelectorAll('.b-grid .tile')[2 + r].click(); });
    await mess('Zutat 2', function () { document.querySelectorAll('.b-grid .tile')[8 + r].click(); });
    await mess('Zutat 3', function () { document.querySelectorAll('.b-grid .tile')[14 + r].click(); });
    await mess('Leeren', function () { document.querySelector('.b-sock.full').click(); });
  }
  await rollen('Werkbank rollen', '.b-scroll.zutaten', 50); await rollen('Werkbank schnell rollen', '.b-scroll.zutaten', 130);
  await mess('Tippen nach Rollen', function () { const l = document.querySelectorAll('.b-grid .tile'); l[l.length - 20].click(); });
  act('shopSub', 'meine'); await rollen('Rezepte rollen', '.dock-pane.on .b-scroll', 50);
  act('shopSub', 'waffen'); act('wsTab', 'lager'); await rollen('Lager rollen', '.dock-pane.on', 50);
  await mess('Lager Tippen', function () { document.querySelectorAll('.dock-pane.on .tile')[4].click(); });
  Object.keys(o).forEach(function (k) { const v = o[k]; if (typeof v === 'string') return; const m = function (i) { const l = v.map(function (x) { return x[i]; }).sort(function (x, y) { return x - y; }); return Math.round(l[(l.length - 1) >> 1]) + ' (' + Math.round(l[l.length - 1]) + ')'; }; o[k] = m(0) + ' · ' + m(1); });
  o.waffen = ids.length; return o;
})()
