/* Ende der Kampagne: nach dem ersten Sieg über den letzten Boss ein eigener Bildschirm mit Rückblick (besiegte Bosse, Lieblingswaffe,
   Flugzeit) und Ausblick auf den Endlosmodus (ENDLOS.md). Später jederzeit über die Kampagne zu öffnen. Das Spiel geht danach
   unverändert weiter: alle Missionen bleiben spielbar, nichts wird zurückgesetzt. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, btn = H.btn, cr = H.cr, esc = H.esc;

  /* ---------- Bildnisse der Bosse: aus ihrer echten Gestalt, je eines einmal gezeichnet ----------
     Dafür läuft die KI jedes Bosses kurz in einem stummen Probeflug. Nur aufrufen, wenn kein Flug mehr läuft (er wird beendet). */
  const bilder = {}, GROSS = 150;
  function bildnisse(ids, fertig) {
    const G = SP.game, au = SP.audio, play = au.play, music = au.music, nichts = function () {};
    const offen = ids.filter(function (id) { return !bilder[id]; });
    if (!offen.length) { fertig(); return; }
    const rng = SP.rng; let n = 7; SP.rng = function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
    au.play = au.music = nichts;
    try {
      G.start(0); const S = G.dev().S; S.queue.length = 0; S.weapons = []; S.wings = [];
      offen.forEach(function (id) {
        const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = GROSS; bilder[id] = cv;
        try {
          S.enemies.length = S.eb.length = S.ebeams.length = S.ter.length = 0; S.L = Object.assign({}, S.L, { boss: id, druck: null }); S.p.x = 200; S.p.y = 620;
          G.sys.spawnBoss(); const e = S.boss;
          for (let i = 0; i < 190; i++) { S.t += 1 / 30; e.t += 1 / 30; S.eb.length = 0; G.BOSS_AI[id](e, 1 / 30); }
          e.dreh = id === 'fenris' ? 0 : e.dreh; const g = Math.max(74, (e.hr || 70) / (e.z || 1) + 22), k = GROSS / 2 / Math.min(150, g + 8);
          c.translate(GROSS / 2, GROSS / 2 + (id === 'leviathan' ? 14 : 0)); c.scale(k, k); c.lineCap = c.lineJoin = 'round'; SP.gfx.art.boss[id](c, e, 2.3, 0);
        } catch (err) { /* ohne Bildnis bleibt die Fassung leer */ }
      });
    } finally { G.stop(); SP.rng = rng; au.play = play; au.music = music; }
    fertig();
  }

  function dauer(s) { const m = Math.floor(s / 60), h = Math.floor(m / 60); return h ? h + ' h ' + (m % 60) + ' min' : m ? m + ' min' : Math.floor(s) + ' s'; }
  function html(r) {
    const s = SP.save, b = s.bilanz, w = SP.lieblingswaffe(), siege = SP.LEVELS.filter(function (l) { return s.completed[l.id]; });
    let h = '<div class="ab"><div class="ab-blitz"></div><div class="ab-roll"><p class="ab-vor">Kampagne geschafft</p><h2>Das Herzwerk steht still</h2><div class="ab-bosse">';
    SP.LEVELS.forEach(function (l, i) {
      const d = SP.BOSSES[l.boss], da = siege.indexOf(l) >= 0;
      h += '<figure class="' + (da ? '' : 'fehlt') + '" style="--f:' + esc(d.color) + ';--i:' + i + '"><span data-boss="' + l.boss + '"></span><figcaption>' + d.name + '</figcaption></figure>';
    });
    h += '</div><dl class="ab-zahlen"><div><dt>Flugzeit</dt><dd>' + dauer(b.t) + '</dd></div><div><dt>Abschüsse</dt><dd>' + b.abschuesse.toLocaleString('de-DE') + '</dd></div><div><dt>Flüge</dt><dd>' + b.fluege + '</dd></div></dl>';
    if (w) h += '<div class="ab-waffe"><canvas class="wicon" data-k="' + esc(w[0] + ':1') + '" width="96" height="96"></canvas><p><small>Lieblingswaffe</small><b>' + SP.MODULES[w[0]].name + '</b><small>' + dauer(w[1]) + ' an Bord</small></p></div>';
    if (b.teil) h += '<p class="ab-klein">Zeit und Abschüsse zählen erst, seit es diesen Rückblick gibt.</p>';
    if (r) h += '<p class="ab-lohn">' + cr(r.earned + r.bonus, true) + ' für diesen Flug</p>';
    h += '<div class="ab-weiter"><b>Die Uhr läuft weiter</b><p>Schiffe, Waffen und Rezepte bleiben dir. Alle zehn Missionen kannst du wieder fliegen – mit allem, was du gebaut hast.</p><p class="ab-bald">Als Nächstes: der <b>Endlosmodus</b>. Etappe um Etappe, bis dich etwas aufhält.</p></div></div>' +
      '<div class="ab-fuss">' + btn('abEnde', 'werkstatt', 'Werkstatt') + btn('abEnde', 'kampagne', 'Weiterfliegen', 'pri') + '</div></div>';
    return h;
  }
  function wirt() {   // eigene Ebene über allem: sie gehört weder zum Flug noch zu einer Ansicht
    let el = document.getElementById('abschluss');
    if (!el) { el = document.createElement('div'); el.id = 'abschluss'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Rückblick auf die Kampagne'); document.body.appendChild(el); }
    return el;
  }
  UI.abschluss = function (r) {
    const el = wirt();
    el.innerHTML = html(r); el.className = r ? 'on neu' : 'on'; UI.lager.icons(el);
    window.setTimeout(function () {   // erst nach dem laufenden Bild: beendet den Flug dahinter
      if (el.className === '') return;
      bildnisse(SP.LEVELS.map(function (l) { return l.boss; }), function () {
        el.querySelectorAll('[data-boss]').forEach(function (q) { const b = bilder[q.dataset.boss]; if (b) { b.setAttribute('aria-hidden', 'true'); q.appendChild(b); } });
      });
      SP.audio.music('menu');
    }, 30);
  };
  A.abEnde = function (v) { const el = wirt(); el.className = ''; el.innerHTML = ''; A.nav(v); };
  A.rueckblick = function () { UI.abschluss(null); };

  const ende = UI.onMissionEnd;
  UI.onMissionEnd = function (r) {
    ende(r);
    if (r.win && r.first && r.idx === SP.LEVELS.length - 1) UI.abschluss(r);
  };
  const karte = UI.views.kampagne;
  UI.views.kampagne = function () {
    return karte.apply(this, arguments) + (SP.kampagneFertig() ? '<div class="card ab-karte"><h3>Kampagne geschafft</h3><p>Alle zehn Bosse sind besiegt. Der Endlosmodus kommt als Nächstes.</p><div class="btns">' + btn('rueckblick', '', 'Rückblick') + '</div></div>' : '');
  };
  Object.assign(UI.views.kampagne, karte);
})();
