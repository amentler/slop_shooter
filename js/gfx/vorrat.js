/* Vorrat: Zwischenbilder (Gegner- und Bossteile, Schiff) in kleinen Portionen zeichnen und in den Bildatlas legen, bevor sie
   gebraucht werden. Sonst fällt alles in das Bild, in dem eine neue Gegnerart oder der Boss erscheint, und das Spiel stockt.
     gfx.vorrat.mission(S)   zu Beginn eines Flugs: zuerst die Gegner dieser Mission in der Reihenfolge ihres Auftritts, dann der Boss
     gfx.vorrat.takt(ms)     höchstens so lange arbeiten; der Flug ruft es nach jedem Bild auf, im Menü läuft es im Leerlauf */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art;
  const NAME = { drone: 'drohne', goliath: 'gol', hydra: 'hyd', leviathan: 'lev', arachne: 'ara', matriarchin: 'mat', erebos: 'ere' };   // Anfang der Teilnamen, wo er vom Typ abweicht
  const ZIFFERN = '0123456789', KLEIN = 'ERSTANDIHLMOUFGKBCPVWZenrtaisldhugcomkbfwzvpäöüßÄÖÜ:+→0123456789-,.xyjqXYJQ';   // häufige zuerst
  let liste = [];
  function teile(typ) { const n = NAME[typ] || typ; return art.teile().filter(function (k) { return k === 'fl-' + typ || k === n || k.indexOf(n + '-') === 0; }); }
  function bild(k) { return function () { gfx.leucht.vorlegen(art.bild(k)); }; }
  const V = gfx.vorrat = {
    mission: function (S) {
      const typen = [], dazu = function (t) { if (t && typen.indexOf(t) < 0) typen.push(t); };
      ((S.L && S.L.waves) || []).forEach(function (w) { const d = SP.ENEMIES[w[1]]; dazu(w[1]); if (d) [d.split, d.lay, d.bay].forEach(function (q) { dazu(q && q.type); }); }); ((S.L && S.L.einfluege) || []).forEach(function (q) { dazu(q[2]); });
      if (S.L) { dazu(S.L.guard && S.L.guard.type); dazu(S.L.boss && S.L.boss.type || S.L.boss); }
      const bau = ((S.L && S.L.terrain) || []).filter(function (d, i, a) { return SP.MECH[d.kind] && a.findIndex(function (q) { return q.kind === d.kind; }) === i; });   // Bausteine: Teile und Ansage
      bau.forEach(function (d) { dazu(SP.MECH[d.kind].typ); });
      const keys = []; typen.forEach(function (t) { if (typeof t === 'string') keys.push.apply(keys, teile(t)); });
      art.teile().forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
      const teil = keys.map(bild); liste = [];
      /* Schrift zuerst, in den Größen, die render.js setzt: Treffer, Krits (springen auf, mit Kontur), Fundzeilen, Zustände, Knopfzeichen; dann die Namen, die groß eingeblendet werden */
      const T = gfx.schriftmass, F = 'px system-ui, sans-serif', wort = function (f, t, r) { String(t).split('').forEach(function (z, i, a) { if (a.indexOf(z) === i) liste.push(function () { gfx.leucht.buchstaben(f, z, r); }); }); };
      wort('600 ' + T(9.5), ZIFFERN); wort('600 ' + T(9.5), 'Schild durchschlagen'); [13, 15, 17, 19.5].forEach(function (p) { wort('700 ' + T(p), ZIFFERN); wort('700 ' + T(p), ZIFFERN, 2.5); });
      wort('700 ' + T(12), ZIFFERN + '+' + Object.keys(SP.PICKUPS).map(function (k) { return SP.PICKUPS[k].sym || ''; }).join('')); wort('700 ' + T(14), 'ÜBERHITZTÄFSGALN');
      liste = liste.concat(teil.splice(0, 40)); wort('600 ' + T(11), KLEIN + 'Schild durchschlagen');
      liste = liste.concat(teil);
      if (S.banner) wort('700 ' + (S.banner.px || 24) + F, S.banner.txt);
      if (S.banner && S.banner.zwei) wort('700 19' + F, S.banner.zwei);
      bau.forEach(function (d) { wort('700 24' + F, SP.TERRAIN.warn[d.kind]); wort('700 19' + F, SP.MECH[d.kind].hinweis || ''); });
      const n = S.L && S.L.boss && SP.BOSSES[S.L.boss.type || S.L.boss]; if (n && n.name) wort('700 24' + F, (n.name + 'WARNUNG').toUpperCase());
    },
    takt: function (ms) {
      const e = performance.now() + ms;
      while (gfx.leucht.schriftNach()) if (performance.now() >= e) return;
      if (!liste.length) return;
      do liste.shift()(); while (liste.length && performance.now() < e);
    },
    offen: function () { return liste.length; }
  };
  /* Im Menü: Schicht aufbauen (Schattierer übersetzen) und alle Teile vorbereiten, je Leerlauf ein paar Millisekunden. */
  function gross() { 'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ0123456789·'.split('').reverse().forEach(function (z) { liste.unshift(function () { gfx.leucht.schriftBereit('700 24px system-ui, sans-serif', z, 1); }); }); }   // Banner beim Start zuerst
  const spaeter = window.requestIdleCallback ? function (f) { window.requestIdleCallback(f, { timeout: 1500 }); } : function (f) { setTimeout(f, 60); };
  function weiter() { if (!(SP.game && SP.game.S)) V.takt(4); if (liste.length) spaeter(weiter); }
  window.addEventListener('load', function () {
    setTimeout(function () { spaeter(function () { if (gfx.leucht.webgl() && !(SP.game && SP.game.S)) { V.mission({}); liste.unshift(function () { SP.shipLoadout(SP.shipStats(SP.save.ship)); }); gross(); } spaeter(weiter); }); }, 600);
  });
})();
