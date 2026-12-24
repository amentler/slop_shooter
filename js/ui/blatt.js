/* Bausteine der Werkstatt-Blätter: Balken statt Zahlen, Pfeile statt Zahlenpaare und das Aufklappen von „Details" und
   „Mehr". Grundsatz: auf den ersten Blick steht nur, was die Waffe tut; genaue Zahlen stehen in Elementen mit der Klasse
   d-only (sichtbar nach „Details"), seltene Aktionen in m-only (nach „Mehr"). Das Blatt trägt dafür die Klassen von
   UI.sheet.cls(); umgeschaltet wird ohne Neuzeichnen, der Zustand gilt, bis etwas anderes gewählt wird. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, esc = H.esc;
  const clamp = SP.util.clamp, log = Math.log;

  /* ---------- Balken ---------- */
  /* Füllung 0…1; logarithmisch, damit eine Pistole und eine späte Superwaffe auf dieselbe Leiste passen und jede Stufe sichtbar wächst. */
  const SCALE = {
    wucht: function (w) { return clamp(log(w.dps / 12) / log(1400 / 12), 0.06, 1); },
    tempo: function (w) { return w.form === 'beam' && !w.charge ? 1 : clamp(log(w.rate / 0.3) / log(12 / 0.3), 0.06, 1); },
    hitze: function (w) { return clamp(Math.sqrt(w.heat / 45), 0.05, 1); }
  };
  const NAMES = { wucht: 'Wucht', tempo: 'Tempo', hitze: 'Hitze' };
  function bar(name, f, cls, g) {   // g = Füllung nach dem nächsten Ausbau: der Zuwachs glimmt dahinter
    return '<span class="wb-r ' + (cls || '') + '"><small>' + name + '</small><i class="wb-b">' + (g > f ? '<u style="width:' + (g * 100).toFixed(1) + '%"></u>' : '') + '<b style="width:' + (f * 100).toFixed(1) + '%"></b></i></span>';
  }
  /* Drei Balken einer Waffe; to = Schlüssel nach dem nächsten Ausbau. Danach ein leerer Platz für Eigenschaftssymbole
     (SP.ui.traits(k) liefert ihr HTML, sobald es das gibt). */
  H.bars = function (k, to) {
    const st = SP.shipStats(SP.save.ship), w = SP.buildWeapon(k, st), n = to ? SP.buildWeapon(to, st) : null;
    return '<span class="wbars">' + ['wucht', 'tempo', 'hitze'].map(function (x) { return bar(NAMES[x], SCALE[x](w), x, n ? SCALE[x](n) : 0); }).join('') + '</span><span class="w-eig">' + (UI.traits ? UI.traits(k) : '') + '</span>';
  };
  H.bar = bar;

  /* ---------- Pfeile ---------- */
  /* „Wucht ▲" grün = besser, orange = schlechter; doppelt ab einem Viertel Unterschied. Gleiches fällt weg. */
  H.arrow = function (name, a, b, upGood) {
    if (Math.abs(b - a) < 1e-6 || Math.round(a * 10) === Math.round(b * 10)) return '';
    const up = b > a, much = Math.abs(b - a) > 0.25 * Math.max(Math.abs(a), 1e-6);
    return '<span class="arr ' + (up === upGood ? 'ok' : 'warn') + '">' + name + ' ' + (up ? '▲' : '▼') + (much ? (up ? '▲' : '▼') : '') + '</span>';
  };

  /* ---------- Details und Mehr ---------- */
  const Q = UI.sheet = { d: false, m: false, id: '' };
  Q.cls = function () { return ' sheet' + (Q.d ? ' zd' : '') + (Q.m ? ' zm' : ''); };
  /* Anderer Gegenstand: beides wieder zu */
  Q.at = function (id) { if (Q.id !== id) { Q.id = id; Q.d = Q.m = false; } };
  Q.foot = function (more) {
    const b = function (act, on, label) { return '<button class="s-more" data-act="' + act + '" aria-expanded="' + on + '">' + label + '</button>'; };
    return '<div class="s-foot">' + b('sheetD', Q.d, 'Details') + (more === false ? '' : b('sheetM', Q.m, 'Mehr')) + '</div>';
  };
  function flip(which, el) {
    Q[which] = !Q[which];
    const s = el.closest('.sheet'); if (!s) return;
    s.classList.toggle(which === 'd' ? 'zd' : 'zm', Q[which]); el.setAttribute('aria-expanded', Q[which]);
    if (Q[which]) { const f = s.querySelector(which === 'd' ? '.d-only' : '.m-only'); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'nearest' }); }
  }
  UI.actions.sheetD = function (a, el) { flip('d', el); };
  UI.actions.sheetM = function (a, el) { flip('m', el); };

  /* ---------- Ausbauknoten ---------- */
  /* Leuchtender Knoten zum Aufwerten direkt an der Waffe. o: act, arg, icon (HTML), name, q (Angebot von SP.quote), fill = Ausbaustand 0…1 */
  H.node = function (o) {
    const q = o.q, end = q && q.why === 'max';
    return '<button class="node' + (end ? ' max' : '') + '" style="--tint:' + esc(o.tint) + ';--f:' + (o.fill || 0) + '" data-act="' + o.act + '" data-arg="' + esc(o.arg) + '"' + (q && q.ok ? '' : ' disabled') + ' aria-label="' + esc(o.say || o.name) + '">' +
      '<i class="n-i">' + o.icon + '</i><b>' + o.name + '</b><small>' + (end ? 'voll' : q.why === 'stock' ? 'ausverkauft' : q.why === 'stage' ? 'später' : q.price ? H.cr(q.price) : q.ok ? '<span class="ok">aus Lager</span>' : 'geht nicht') + '</small></button>';
  };
})();
