/* Bausteine der Werkstatt-Blätter: Balken statt Zahlen, Pfeile statt Zahlenpaare und das Aufklappen von „Details" und
   „Mehr". Grundsatz: auf den ersten Blick steht nur, was die Waffe tut; Beschreibungen stehen in Elementen mit der
   Klasse d-only (sichtbar nach „Details"), seltene Aktionen in m-only (nach „Mehr"). Das Blatt trägt dafür die Klassen von
   UI.sheet.cls(); umgeschaltet wird ohne Neuzeichnen, der Zustand gilt, bis etwas anderes gewählt wird. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, esc = H.esc;
  const clamp = SP.util.clamp, log = Math.log;

  /* ---------- Balken ---------- */
  /* Füllung 0…1; logarithmisch, damit eine Pistole und eine späte Superwaffe auf dieselbe Leiste passen und jede Stufe sichtbar wächst. */
  const SCALE = {
    wucht: function (w) { return clamp(log(w.dps / 12) / log(1400 / 12), 0.06, 1); },
    tempo: function (w) { return w.form === 'beam' && !w.charge && !w.rail ? 1 : clamp(log((w.folge || w.rate) / 0.3) / log(12 / 0.3), 0.06, 1); },
    hitze: function (w) { return clamp(Math.sqrt(w.heat / 45), 0.05, 1); }
  };
  const NAMES = { wucht: 'Power', tempo: 'Speed', hitze: 'Heat' };
  /* g = Füllung nach dem Ausbau: der hellere Abschnitt ist der Unterschied – angehängt, wenn der Wert wächst, abgeschnitten, wenn
     er sinkt. Auch kleine Änderungen sind zu sehen (mindestens SICHT der Leiste). */
  const SICHT = 0.05;
  function weiten(f, g) {
    if (g === undefined || Math.abs(g - f) < 1e-4) return [f, 0];
    const d = Math.max(SICHT, Math.abs(g - f));
    return g > f ? [Math.min(f, 1 - SICHT), Math.min(1, f + d)] : [Math.max(0, f - d), f];
  }
  function zeichen(cls) { return /^hitze/.test(cls) ? UI.zeichen.svg('heat') : /^energie/.test(cls) ? UI.zeichen.svg('energy') : ''; }
  function bar(name, f, cls, g) {
    const w = weiten(f, g), p = function (x) { return (x * 100).toFixed(1) + '%'; };
    return '<span class="wb-r ' + (cls || '') + '" data-f="' + f.toFixed(4) + '"><small>' + name + zeichen(cls) + '</small><i class="wb-b"><u style="width:' + p(w[1]) + '"></u><b style="width:' + p(w[0]) + '"></b></i></span>';
  }
  /* Füllungen { wucht, tempo, hitze } der Waffe k in der Fassung slot (−1 = im Lager), mit Platz-, Co-Pilot-Bonus und
     Waffenkühler; kuehl = Waffenkühler (Geräteschlüssel), der statt des eingebauten gelten soll */
  H.fuell = function (k, slot, kuehl) {
    const id = SP.save.ship, st = SP.shipStats(id), w = Object.assign({}, SP.buildWeapon(k, st)), o = {};
    if (slot >= 0) {
      const q = kuehl && SP.parseGear(kuehl);
      w.dps *= slot === SP.CO_SLOT ? SP.coFaktor(st, k) : SP.mountDmg(SP.mountAt(id, slot), w);
      w.heat *= 1 - (q ? SP.vKuehl(q.lvl, q.v) : SP.kuehlAt(id, slot));
    }
    Object.keys(NAMES).forEach(function (x) { o[x] = SCALE[x](w); });
    return o;
  };
  /* Drei Balken einer Waffe, danach ihre Rolle (Basiswaffen) und die Symbole ihrer Eigenschaften (js/ui/traits.js).
     knopf: die Symbole stehen in einer Zeile („+3" für den Rest), ein Tipp zeigt alle mit Namen und Satz (H.traitAll). */
  H.bars = function (k, slot, knopf) {
    if (!SP.waffe(k)) return '<span class="w-eig">' + H.artRow(k) + '</span>';   // loser Baustein: nichts zu messen
    const f = H.fuell(k, slot);
    return '<span class="wbars">' + Object.keys(NAMES).map(function (x) { return bar(NAMES[x], f[x], x); }).join('') + '</span>' + (knopf ? H.traitRow(k) : '<span class="w-eig">' + H.artRow(k) + UI.traits(k) + '</span>');
  };
  /* Ausbauknopf berührt oder angepeilt: die drei Balken darüber zeigen, was er ändert */
  function vorschau(e) {
    const n = e.target.closest && e.target.closest('[data-vor]'), s = n && n.closest('.sheet'); if (!s) return;
    const an = e.type === 'pointerover' || e.type === 'pointerdown' || e.type === 'focusin', v = n.dataset.vor.split(',');
    s.querySelectorAll('.w-top .wb-r').forEach(function (r, i) { const w = weiten(+r.dataset.f, an ? +v[i] : undefined), b = r.querySelector('b'), u = r.querySelector('u'); b.style.width = w[0] * 100 + '%'; u.style.width = w[1] * 100 + '%'; });
  }
  ['pointerover', 'pointerdown', 'focusin', 'pointerout', 'pointerup', 'pointercancel', 'focusout'].forEach(function (t) { document.addEventListener(t, vorschau); });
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
    return '<div class="s-foot">' + b('sheetD', Q.d, 'Details') + (more === false ? '' : b('sheetM', Q.m, 'More')) + '</div>';
  };
  function flip(which, el) {
    Q[which] = !Q[which];
    const s = el.closest('.sheet'); if (!s) return;
    s.classList.toggle(which === 'd' ? 'zd' : 'zm', Q[which]); el.setAttribute('aria-expanded', Q[which]);
    if (Q[which]) { const f = s.querySelector(which === 'd' ? '.d-only' : '.m-only'); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'nearest' }); }
  }
  UI.actions.sheetD = function (a, el) { flip('d', el); };
  UI.actions.sheetM = function (a, el) { flip('m', el); };

  /* ---------- Veredelung (js/model/veredelung.js) ---------- */
  /* Marke auf Kacheln und Fassungen: „7 +12", ab 10 000 kurz */
  H.stufe = function (p) { return (p.stell < p.lvl ? p.stell + '/' : '') + p.lvl + (p.v ? '<span class="v-m"> +' + (p.v < 10000 ? p.v : Math.floor(p.v / 1000) + 'k') + '</span>' : ''); };
  /* Knoten „Veredeln +13" über die ganze Breite: Zuwachs (gewinn, HTML) und Preis; nur in einem betretenen Lauf. Sonst steht bei einem
     veredelten Stück, wo die Veredelung wirkt. art, k, slot wie bei SP.vAngebot; vor = Füllungen danach (H.fuell). Darunter „−10" (nimmt
     Schritte zum vollen Preis zurück), „+10" und „Max" mit Zahl der Schritte und Preis: ein Tipp statt Dutzender. Ein Satz sagt, was Veredeln ist. */
  H.vKnoten = function (art, k, slot, gewinn, vor) {
    const q = SP.vAngebot(art, k, slot);
    if (!SP.endlosAktiv()) return q.v ? '<p class="dim small v-ruht">Refinement' + SP.vName(q.v) + ' only works in Endless mode.</p>' : '';
    const w = H.warum(q);
    return '<button class="node v-kn" style="--tint:var(--c-credits)" data-act="' + (art === 'w' ? 'veredelW' : 'veredelG') + '" data-arg="' + esc(art === 'w' ? k : k + '|' + (slot >= 0 ? slot : '')) + '"' + (q.ok ? '' : ' disabled') +
      (vor ? ' data-vor="' + ['wucht', 'tempo', 'hitze'].map(function (x) { return vor[x].toFixed(4); }) + '"' : '') + '><i class="n-i">◆</i><span class="v-t"><b>Refine' + SP.vName(q.v + 1) + '</b><small class="v-g">' + gewinn + '</small></span>' +
      '<span class="v-p"><small>' + H.cr(q.price) + '</small>' + (q.ok && q.fonds ? '<small class="v-aus">' + (q.fonds < q.price ? 'partly from' : 'from') + ' refinement fund</small>' : '') + (w ? '<small class="n-w">' + w + '</small>' : '') + '</span></button>' + mehr(art, k, slot);
  };
  function mehr(art, k, slot) {
    const max = SP.vAngebot(art, k, slot, 'max'), r = SP.vZurueck(art, k, slot, 10), voll = max.why === 'max';
    const ab = '<button class="btn v-ab" data-act="' + (art === 'w' ? 'veredelW' : 'veredelG') + '" data-arg="' + esc((art === 'w' ? k : k + '|' + (slot >= 0 ? slot : '')) + '#-10') + '"' + (r.ok ? '' : ' disabled') + ' aria-label="Take back ' + r.n + ' refinement steps, full refund"><b>−' + (r.n || 10) + '</b><small>' + (r.ok ? '<span class="ok">+' + H.cr(r.back) + '</span>' : '') + '</small></button>';
    return '<div class="v-mehr">' + ab + (voll ? [] : [[10, SP.vAngebot(art, k, slot, 10), '+10'], ['max', max, 'Max']]).map(function (x) {
      const q = x[1], zahl = q.ok && x[0] === 'max' ? ' <i>+' + SP.util.fmt(q.n) + '</i>' : '';
      return '<button class="btn" data-act="' + (art === 'w' ? 'veredelW' : 'veredelG') + '" data-arg="' + esc((art === 'w' ? k : k + '|' + (slot >= 0 ? slot : '')) + '#' + x[0]) + '"' + (q.ok ? '' : ' disabled') + ' aria-label="Refine ' + (q.ok ? q.n + ' steps to +' + (q.v + q.n) : x[2]) + '"><b>' + x[2] + zahl + '</b><small>' + H.cr(q.price) + '</small></button>';
    }).join('') + '<p class="v-info">' + (art === 'w' ? 'Refining adds damage, never heat.' : 'Refining makes gear stronger.') + ' Counts in Endless only.</p></div>';
  }
  /* „…#10", „…#-10" oder „…#max" hinter dem Argument: Zahl der Schritte. Liefert { arg, n } */
  H.vTeil = function (arg) { const i = arg.lastIndexOf('#'), n = i < 0 ? 1 : arg.slice(i + 1); return { arg: i < 0 ? arg : arg.slice(0, i), n: n === 'max' ? n : +n || 1 }; };

  /* ---------- Ausbauknoten ---------- */
  /* Leuchtender Knoten zum Aufwerten direkt an der Waffe. o: act, arg, icon (HTML), name, q (Angebot von SP.quote), fill = Ausbaustand 0…1 ·
     ist, vor = Füllungen jetzt und danach (H.fuell), zeigt = welcher Balken unter dem Knopf steht · note = Grund, warum es nicht geht · ecke = Marke über dem Bild (Hitzewarnung) */
  /* Warum ein Knopf gesperrt ist, in höchstens drei Wörtern – überall derselbe Wortlaut; '' = nicht gesperrt */
  H.warum = function (q) {
    return !q || q.ok ? '' : q.why === 'closed' ? 'Trader closed' : q.why === 'credits' ? 'can\'t afford' : q.why === 'stock' ? 'sold out' : q.why === 'stage' ? 'max level ' + SP.dealerCap() : q.why === 'locked' ? 'still locked' : q.why === 'max' ? 'maxed' : 'locked';
  };
  H.node = function (o) {
    const q = o.q, end = q && q.why === 'max', arm = q && q.why === 'credits';   // bei Geldmangel stehen Preis und Grund da
    return '<button class="node' + (end ? ' max' : '') + '" style="--tint:' + esc(o.tint) + ';--f:' + (o.fill || 0) + '" data-act="' + o.act + '" data-arg="' + esc(o.arg) + '"' + (q && q.ok ? '' : ' disabled') + (o.vor ? ' data-vor="' + ['wucht', 'tempo', 'hitze'].map(function (x) { return o.vor[x].toFixed(4); }) + '"' : '') + ' aria-label="' + esc(o.say || o.name) + '">' +
      '<i class="n-i">' + o.icon + '</i>' + (o.ecke || '') + '<b>' + o.name + '</b><small>' + (o.note ? o.note : arm ? H.cr(q.price) : H.warum(q) || (q.price ? H.cr(q.price) : '<span class="ok">from storage</span>')) + '</small>' + (arm ? '<small class="n-w">' + H.warum(q) + '</small>' : o.vor && !end ? bar('', o.ist[o.zeigt], o.zeigt, o.vor[o.zeigt]) : '<span class="wb-r"></span>') + '</button>';
  };
})();
