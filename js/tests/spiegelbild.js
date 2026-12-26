/* Selbsttest „Spiegelbild“ (?selftest=1): eigene Ausrüstung unverändert im Flug und im Gegner, Start, Umrüsten und Rückweg, Phasen, Lenken gegen Eiszapfen,
   Obergrenzen mit den wildesten Waffen, Ausweichbarkeit, Spielstand unberührt. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function spiegelbild(t) {
    const ok = t.ok, tap = t.tap, G = SP.game, sys = G.sys, UI = SP.ui, P = SP.pruefstand, Z = SP.szenario, A = UI.actions, B = SP.SPIEGEL, E = SP.PROBEN.filter(function (s) { return s.id === 'spiegelbild'; })[0], V = SP.gfx.view, W = V.W;
    const keep = SP.exportSave(), ro = SP.saveReadonly, KEY = SP.META.saveKey, kept = localStorage.getItem(KEY), q = function (s) { return document.querySelector(s); };
    const laufe = function (s, fn) { for (let i = 0; i < s * 60 && G.S && !G.S.ended; i++) { G.S.p.inv = 1; G.dev().update(1 / 60); if (fn) fn(G.S); } };
    ok('SB steht in keiner Liste der Kampagne: Gegner, Boss und Welt sind nicht aufzählbar', !!SP.BOSSES.spiegelbild && Object.keys(SP.BOSSES).indexOf('spiegelbild') < 0 && Object.keys(SP.ENEMIES).indexOf('spiegelflug') < 0 && Object.keys(SP.ARMS.boss).indexOf('spiegelbild') < 0);

    /* Eigener Stand */
    SP.saveReadonly = false; SP.resetSave(); const s = SP.save; s.dev = true; s.balken = 1; s.tipps.an = false; s.unlocked = 3; s.inv = { 'laser:4': 1, 'blase_streu:3': 1 }; s.slots[0] = 'laser:4'; s.slots[1] = 'blase_streu:3'; SP.importSave(JSON.stringify(s)); SP.persist();
    const echt = SP.save, stand = SP.exportSave(), disk = localStorage.getItem(KEY), heil = function () { return SP.save === echt && !SP.saveReadonly && SP.exportSave() === stand && localStorage.getItem(KEY) === disk; };
    const an = echt.slots.slice(0, SP.SHIPS[echt.ship].slots).filter(Boolean);
    UI.show('pruefstand'); UI.show('szenarien'); if (!q('.sb canvas')) tap('.sb [data-act="sbOffen"]');
    ok('SB das Missionsblatt zeigt das Spiegelschiff und die eigenen Waffen', !!q('.sb canvas[data-sb="' + echt.ship + '"]') && document.querySelectorAll('.sb-w canvas').length === an.length);
    tap('.sb [data-act="sbStart"]'); let S = G.S;
    ok('SB es startet mit dem eigenen Schiff und seinen Waffen', !!S && S.L.spiegel && S.shipId === echt.ship && S.weapons.map(function (w) { return w.key; }).join() === an.join() && S.stages === 1);
    ok('SB gespiegelt wird genau, was an Bord ist', S.sb.waffen.join() === an.join() && S.sb.plan.length === Math.max(B.bilderMin, an.length));
    ok('SB auf dem Weg kommt erst ein Ebenbild allein, danach immer zwei zugleich, je eines auf jeder Seite', S.sb.plan[0].t < S.sb.plan[1].t && S.sb.plan.slice(1).every(function (x, i, l) { return i % 2 || !l[i + 1] || (l[i + 1].t === x.t && l[i + 1].slot === -x.slot); }));
    laufe(8); const b1 = S.enemies.filter(function (e) { return e.type === 'spiegelflug'; })[0];
    ok('SB das erste Ebenbild trägt eine eigene Waffe', !!b1 && b1.arm.key === an[0]);
    /* Auftritt: dasselbe Schiff in seinen Farben, es macht alles nach; danach Waffen am echten Platz und die Reihe unter dem Bossbalken */
    S.queue.length = 0; S.terQ = []; S.enemies.length = 0; S.sb.i = 99; S.L = Object.assign({}, S.L, { druck: null }); S.bossSpawned = true; sys.spawnBoss(); const d1 = S.boss; for (let i = 0; i < 600 && !(d1.spiel && d1.spiel.t > 0.6); i++) laufe(1 / 60);
    const um0 = d1.um, gesperrt = d1.block; let gegenlauf = 0, schuesse = 0; S.eb.length = 0; S.p.tx = 90; laufe(1); gegenlauf += d1.x > W / 2 + 40 ? 1 : 0; schuesse += S.eb.length; S.p.tx = 310; laufe(1.1); gegenlauf += d1.x < W / 2 - 40 ? 1 : 0; schuesse += S.eb.length;
    ok('SB Auftritt: erst ganz in den eigenen Farben, macht jede Bewegung spiegelverkehrt nach, ist unverwundbar und schießt nicht', um0 === 0 && gesperrt && gegenlauf === 2 && !schuesse && d1.um === 1);
    const M = SP.SHIPS[echt.ship].mounts, z1 = SP.SIZE.boss * 1.45, sitz = d1.mehr.every(function (m) { return M.some(function (o) { return Math.abs(o.x * z1 - m.mx) < 0.01 && Math.abs(-o.y * z1 - m.my) < 0.01; }); });
    ok('SB jede Waffe sitzt am Bild an ihrem echten Platz, alle von Anfang an', d1.mehr.length === an.length && sitz);
    let namen = 0, marke = 0, einzeln = true, stoss = 0; const rb = document.getElementById('sb-reihe'); laufe(9, function () { sys.hud(); const l = d1.mehr.filter(function (m) { return m.k > 0 || m.n > 0; }); if (l.length > 1) einzeln = false; stoss = Math.max(stoss, l.length ? l[0].n : 0); if (l.length === 1) { marke++; if (rb.querySelectorAll('canvas.an').length === 1 && rb.lastChild.textContent === 'Your ' + SP.MODULES[SP.parseKey(l[0].key).id].name) namen++; } });
    ok('SB die Waffenreihe zeigt alle Waffen, hebt die ladende hervor und nennt sie beim Namen; in Phase 1 lädt immer nur eine, dann folgt ein Feuerstoß', !rb.hidden && rb.querySelectorAll('canvas').length === an.length && marke > 60 && namen === marke && einzeln && d1.phase < 2 && stoss >= 1);
    let gemalt = true; try { SP.gfx.render(); } catch (x) { gemalt = false; } ok('SB Bild, Waffen und Waffenknopf lassen sich zeichnen', gemalt);
    G.setPaused(true); const pk = q('#overlay [data-act="sbWerkstatt"]'); G.setPaused(false);
    S.over = 'lose'; S.p.dead = true; S.overT = 0.05; laufe(1);
    ok('SB nach der Niederlage: Umrüsten mit einem Tipp, Urteil und Bericht wie bei den Szenarien', !!pk && !!q('#overlay [data-act="szUrteil"]') && !!q('#overlay [data-act="retry"]') && tap('#overlay [data-act="sbWerkstatt"]') && UI.view() === 'werkstatt' && heil());
    const r = q('#sb-zurueck'); ok('SB in der Werkstatt führt ein Knopf zurück in den Flug', !r.hidden && r.offsetHeight >= 44);
    r.click(); ok('SB Rückweg startet den Einsatz', !!G.S && G.S.L.spiegel); A.quit(); UI.show('menu'); ok('SB Spielstand unverändert, Knopf weg', heil() && r.hidden);

    /* Kraft: so zäh wie das eigene Schiff, und die Verstärkung zählt nicht mit (sonst wüchse das Bild mit ihr) */
    { const kr = function (h, sch, hilfe) { const st = Object.assign({}, SP.shipStats('vanguard'), { hull: h * (1 + hilfe), shield: sch * (1 + hilfe), cool: 1e6 }); st.dmg *= 1 + hilfe; return sys.spiegelKraft(['schwarzesonne:6', 'strahl_licht_kanone_gewehr:6', 'photon:6'].map(function (k) { return SP.buildWeapon(k, st); }), st, hilfe); };
      const voll = kr(700, 200, 0), duenn = kr(300, 150, 0), mit = kr(300, 150, 0.6);
      ok('SB Kraft des Bilds: halb so viel Hülle und Schild, halb so zäh; die Verstärkung macht es nicht stärker', voll > B.boden * 2 && Math.abs(duenn / voll - 0.5) < 0.01 && Math.abs(mit / duenn - 1) < 0.03 && kr(50, 10, 0) >= voll * B.zaeh.min * 0.99 && kr(5000, 0, 0) <= voll * 1.01); }

    /* Das Duell mit beliebigen Waffen */
    const duell = function (keys, schiff) {
      G.start(8); S = G.S; if (schiff) S.ship = SP.SHIPS[schiff]; S.queue.length = 0; S.terQ = []; S.L = Object.assign({}, S.L, E.karte); S.weapons = keys.map(function (k) { return SP.buildWeapon(k, S.st); }); sys.spiegelStart(S);
      S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.sb.i = 99; return S;
    };
    const WILD = Object.keys(SP.SIGNATUR).slice(-6).map(function (b) { return SP.SIGNATUR[b].key.split(':')[0] + ':10'; });
    duell(WILD, 'aegis'); let dicht = 0, laden = 0, mitte = 0, n = 0; S.p.x = S.p.tx = 90;
    laufe(20, function (S) { if (!S.boss || !S.boss.arr) return; dicht = Math.max(dicht, S.eb.length); laden = Math.max(laden, S.boss.mehr.filter(function (m) { return m.k > 0; }).length); if (S.t > 10) { n++; if (S.boss.x > W / 2 + 40) mitte++; } });
    ok('SB das Bild fliegt spiegelverkehrt', n > 60 && mitte / n > 0.8);
    const e = S.boss; e.hp = e.maxhp * 0.6; laufe(18, function (S) { dicht = Math.max(dicht, S.eb.length); laden = Math.max(laden, S.boss.mehr ? S.boss.mehr.filter(function (m) { return m.k > 0; }).length : 0); });
    ok('SB alle Waffen an Bord; nie mehr als zwei laden zugleich, auch mit Stufe 10 bleibt es unter 75 Geschossen (' + dicht + ')', e.phase === 2 && e.mehr.length === WILD.length && laden <= B.zugleich[1] && dicht < 75);
    /* Lenken gegen den Zapfen: das Schiff steht an der Spiegelstelle */
    e.sch = e.schMax || 0; let starr = false; e.zt = 0; laufe(9, function (S) { const z = S.ter.filter(function (b) { return b.kind === 'zapfen'; })[0]; if (z) S.p.tx = S.p.x = 2 * S.sb.ax - z.x; starr = starr || S.t < e.starr; });
    ok('SB ein Eiszapfen in der Bahn zerschlägt den Schild und lähmt das Bild', starr && !(e.sch > 0));
    let weit = 0, zahl = 0; for (let aw = 0; aw < 18.5; aw += 0.37) { S.ter = S.ter.filter(function (b) { return b.kind !== 'zapfen'; }); e.starr = 0; e.aw = aw; e.zt = 0; e.hp = e.maxhp * 0.6; laufe(1 / 60);
      const z = S.ter.filter(function (b) { return b.kind === 'zapfen'; })[0]; if (!z) continue; zahl++; for (let t = 1.5; t <= 7; t += 0.5) { const p = 2 * (W / 2 + Math.sin((e.aw + t) * B.achse.tempo) * B.achse.weit) - z.x; if (p < 24 || p > W - 24) weit++; } }
    ok('SB jeder Eiszapfen bleibt erreichbar, auch wenn die Achse wandert (' + zahl + ')', zahl > 45 && !weit);
    e.hp = e.maxhp * 0.2; e.starr = 0; laufe(1); ok('SB Phase 3: Das Bild zerspringt in zwei schwache Teilbilder, dahinter kämpft Narziss', S.boss === e && e.type === 'narziss' && e.phase === 3 && S.enemies.filter(function (o) { return o.von === e; }).length === 2);
    laufe(6); sys.kill(S.boss); ok('SB Sieg nach Narziss', S.over === 'win'); G.stop();
    duell([]); let da = 0; laufe(12, function (S) { da = Math.max(da, S.eb.length); }); ok('SB auch ohne brauchbare Waffe wehrt sich das Bild', !!S.boss && da > 2); G.stop();

    /* Ausweichbar: gemischte, zielende, wildeste Ausrüstung; ruhig stehend in beiden Hälften des Kampfs */
    const zu = [], CREW = [['blase_kanone:9', 'laser:9', 'blase_drohne:9', 'blase_streu:9'], ['rail:9', 'strahl_licht_gewehr_lader:9', 'blase_kanone_streu:9'], WILD, ['strahl_licht_streu:8', 'zwillingsgestirn:8', 'spinnennetz:8']], SCHIFFE = ['vanguard', 'phantom', 'aegis', 'phantom'];
    let probe = 0; CREW.forEach(function (k, i) { [0.9, 0.5, 0.2].forEach(function (f, j) {
      const x = [200, 70, 310][(i + j) % 3], R = SP.ausweichProbe({ mission: 8, x: x, y: 0.85, sek: 20, saat: 7 * i + j + 3, hoch: [640, 844, 560][j], f: f, auf: function (sys, S, D) {
        S.ship = SP.SHIPS[SCHIFFE[i]]; S.L = Object.assign({}, S.L, E.karte, { druck: null }); S.weapons = k.map(function (w) { return SP.buildWeapon(w, S.st); }); sys.spiegelStart(S); S.weapons = []; S.sb.i = 99; sys.spawnBoss();
      } }); probe += R.n; R.zu.forEach(function (z) { zu.push(SCHIFFE[i] + ' ' + f + ': ' + z); });
    }); });
    ok('SB jeder Treffer im Duell war auszuweichen (' + probe + ' geprüft)' + (zu.length ? ': ' + zu.slice(0, 4).join(' | ') : ''), probe > 30 && !zu.length);
    if (G.S) G.stop();
    SP.bericht.loeschen(); SP.saveReadonly = ro; if (kept === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, kept); q('#overlay').className = ''; q('#overlay').innerHTML = ''; SP.importSave(keep); SP.syncDev(); UI.show('menu');
  });
})();
