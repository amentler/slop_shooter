/* Blatt eines Rezepts beim Händler, bevor man es kauft: Zahlen (Schaden, Schussfolge, Schaden/s, Hitze, Strom), was die Waffe tut,
   wofür sie taugt, Vergleich mit der eingebauten Waffe und was das Bauen danach kostet. Die Zutaten selbst stehen erst nach dem
   Kauf da. Dazu der Knopf zum Neuwürfeln des Angebots. Auskünfte: js/model/rezeptblatt.js, Würfeln: js/model/recipes.js.
   bench.js bindet beides ein (UI.rezeptblatt.html, .wurfKnopf). */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, esc = H.esc, R = UI.rezeptblatt = {};
  const FORM = { bullet: 'Fires projectiles', orb: 'Fires energy orbs', flame: 'Sprays flames', beam: 'Fires a beam', front: 'Sends out pressure fronts', aura: 'Works only at your own ship' };
  const WOFUER = { schild: 'breaking shields', gruppe: 'groups', einzel: 'single tough targets', flink: 'moving targets', bremse: 'holding enemies back' };

  /* Zahl für das Blatt: bis 100 mit einer Nachkommastelle, darüber ganz und mit Tausendertrennung (1,234) */
  function zahl(x) { return Math.abs(x) >= 100 ? SP.util.fmt(Math.round(x)) : (+x).toFixed(1); }
  function plain(id) { return SP.MODULES[id].name.replace(/\u00ad/g, ''); }
  function zelle(wert, name, cls) { return '<span class="rz-z' + (cls ? ' ' + cls : '') + '"><b>' + wert + '</b><small>' + name + '</small></span>'; }
  /* Fünf Zahlen in einer Zeile; vorgelesen als ein Satz */
  R.zahlen = function (k) {
    const z = SP.waffenZahlen(k);
    const folge = z.lade ? [zahl(z.lade) + ' s', 'Charge'] : z.dauer ? ['steady', 'Beam'] : [zahl(z.rate) + '/s', 'Fire Rate'];
    return '<div class="rz-zahlen" role="group" aria-label="Level 1 stats: damage ' + zahl(z.dmg) + (z.count > 1 ? ' times ' + z.count : '') + ', ' + folge[1].toLowerCase() + ' ' + folge[0] + ', DPS ' + zahl(z.dps) + ', heat ' + zahl(z.heat) + ' per second, energy ' + zahl(z.draw) + ' per second">' +
      zelle(zahl(z.dmg) + (z.count > 1 ? '<i>×' + z.count + '</i>' : ''), 'Damage') + zelle(folge[0], folge[1]) + zelle(zahl(z.dps), 'DPS', 'wucht') + zelle(zahl(z.heat) + '/s', 'Heat', 'hitze') + zelle(zahl(z.draw) + '/s', 'Energy', 'energie') + '</div>';
  };
  /* Was die Waffe tut, in einem Satz: Form, Geschosse je Schuss und die Besonderheiten (dieselben Wörter wie H.weaponLine) */
  R.satz = function (k) {
    const z = SP.waffenZahlen(k), fx = H.wirkung(k);
    return (z.rail ? 'Fires a single shot across the whole lane' : FORM[z.form]) + (z.count > 1 && !z.rail ? ', ' + z.count + (z.form === 'front' ? ' waves' : z.form === 'beam' ? ' beams' : ' at a time') : '') + (fx.length ? ' · ' + fx.join(' · ') : '') + '.';
  };
  function mehr(x, name, hochGut) {
    const p = Math.round(x * 100);
    return p ? '<span class="arr ' + ((p > 0) === hochGut ? 'ok' : 'warn') + '">' + name + ' ' + (p > 0 ? '+' : '\u2212') + SP.util.fmt(Math.abs(p)) + '%</span>' : '<span class="arr">' + name + ' same</span>';
  }
  R.vergleich = function (id) {
    const v = SP.waffenVergleich(id);
    return v ? '<p class="rz-vgl">vs. your ' + esc(plain(SP.parseKey(v.mit).id)) + (v.lvl > 1 ? ', both at level ' + v.lvl : '') + ': ' + mehr(v.dps, 'DPS', true) + ' ' + mehr(v.heat, 'Heat', false) + ' ' + mehr(v.draw, 'Energy', false) + '</p>' : '';
  };
  /* Bausteine: Zahl, Besitz und was das Bauen nach dem Kauf kostet; gekauft = die Zutaten mit Namen */
  R.teile = function (id, gekauft) {
    const t = SP.rezeptTeile(id), q = t.q, w = SP.fusionRoutes(id)[0];
    if (gekauft) return w ? '<p class="rz-teile">Made from <b>' + esc(plain(w[0])) + ' + ' + esc(plain(w[1])) + '</b></p>' : '';
    const bau = !q ? '' : q.ok || q.why === 'credits' ? (q.price ? 'building costs ' + H.cr(q.price) : '<span class="ok">ready to build from storage</span>') : q.why === 'locked' ? 'a part isn\'t sold yet' : 'parts not available right now';
    return '<p class="rz-teile"><b>' + H.plural(t.n, 'part', 'parts') + '</b> · you own ' + (t.hat >= t.n ? (t.n === 2 ? 'both' : 'all') : t.hat ? t.hat : 'none') + (bau ? ' · ' + bau : '') + '</p>';
  };
  /* Zusatz zum Blatt unter dem Bild: Zahlen und Bausteine immer, der Rest unter „Details" */
  R.html = function (id, gekauft) {
    const k = id + ':1', gut = SP.wofuer(id).map(function (x) { return WOFUER[x]; });
    return '<div class="rz">' + R.zahlen(k) + R.teile(id, gekauft) +
      '<div class="d-only rz-mehr"><p>' + R.satz(k) + '</p><p><b>Good for:</b> ' + gut.join(' · ') + '</p>' + R.vergleich(id) + '</div></div>';
  };

  /* ---------- Neu würfeln ---------- */
  /* Knopf neben „Mine | New": zeigt, wie viele Würfe bleiben. zeigen = false hält nur den Platz frei, damit die Reiter nicht springen. */
  R.wurfKnopf = function (zeigen) {
    if (!SP.shopOpen()) return '';
    const why = zeigen ? SP.wurfWarum() : '', n = SP.wuerfeFrei(), aus = !!why;   // der Platzhalter fragt das Angebot nicht ab: Es soll sich dadurch nicht auffüllen
    return '<button class="b-wurf' + (zeigen ? '' : ' weg') + '" data-act="rerollOffer"' + (aus || !zeigen ? ' disabled' : '') + (zeigen ? '' : ' aria-hidden="true" tabindex="-1"') +
      ' aria-label="' + (why === 'none' ? 'Reroll: no other recipes left' : 'Reroll the recipes on offer, free. ' + n + ' left until your next flight') + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5"/></svg>' +
      '<span>' + (why === 'none' ? 'No others' : 'Reroll') + '</span>' + (why === 'none' ? '' : '<b>' + n + ' left</b>') + '</button>';
  };
  /* Satz unter dem Angebot, wenn nichts mehr zu würfeln ist */
  R.wurfHinweis = function () { return SP.wurfWarum() === 'max' ? '<p class="dim small hint rz-ende">No rerolls left. New recipes arrive after your next flight.</p>' : ''; };
  UI.actions.rerollOffer = function () {
    const r = SP.act.rerollOffer();
    if (!r.ok) { SP.audio.play('error'); UI.toast(r.why === 'max' ? 'No rerolls left until your next flight' : r.why === 'closed' ? 'Trader reopens after the mission' : 'There are no other recipes'); return; }
    SP.audio.play('equip'); UI.bench.neuesAngebot();
  };
})();
