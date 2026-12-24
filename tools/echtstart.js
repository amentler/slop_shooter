/* Prüfung mit echter Bildschleife (tools\echtstart.ps1, Teil von tools\pruefen.ps1): startet Flüge so, wie es ein Spieler tut, wartet in
   echter Zeit und sieht nach, ob geschossen wird und Hitze, Energie und Schusszeit gültige Zahlen bleiben. Zeitraffer und
   Selbsttest rechnen mit festen Schritten und bemerken Fehler im ersten echten Bild nicht. Ergebnis ist ein Text. */
(async function () {
  const G = SP.game, UI = SP.ui, A = UI.actions, warte = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  const fehler = []; let flug = 0;
  for (let i = 0; i < 100 && !(UI.view && UI.view()); i++) await warte(100);
  /* Fliegt mit, bis im Spiel ms vergangen sind (auf ausgelasteten Rechnern dauert das länger, höchstens 20 s), und prüft dabei */
  async function pruefe(name, ms) {
    const S = G.S; flug++;
    if (!S) { fehler.push(name + ': kein Flug'); return; }
    const t0 = S.t, was = []; let schuss = 0, hitze = 0;
    for (const ende = performance.now() + 20000; S.t - t0 < ms / 1000 && performance.now() < ende;) {
      await warte(50); S.p.inv = 1;
      if (S.weapons.length && !S.weapons[0].on) G.toggleWeapon(0);
      schuss = Math.max(schuss, S.pb.length + S.beams.length); hitze = Math.max(hitze, S.p.heat);
    }
    const p = S.p, zahl = { Hitze: p.heat, Energie: p.energy, Leistung: p.pf, Hülle: p.hull, Schild: p.shield, Ort: p.x + p.y };
    S.weapons.forEach(function (w, i) { zahl['Schusszeit ' + (i + 1)] = w.fireT; });
    Object.keys(zahl).forEach(function (k) { if (!isFinite(zahl[k])) was.push(k + ' ungültig'); });
    if (!schuss) was.push('kein Schuss');
    if (!(hitze > 0)) was.push('keine Hitze');
    if (S.t - t0 < ms / 1000) was.push('die Zeit steht (' + (S.t - t0).toFixed(2) + ' s)');
    if (S.geheilt) was.push('Rettungsnetz griff ' + S.geheilt + '-mal');
    if (was.length) fehler.push(name + ': ' + was.join(', '));
  }
  /* So kommt ein Start zustande: zwischen zwei Bildern, in einem Bild oder nach 30 ms Arbeit. Im letzten Fall liegt der Zeitstempel des
     nächsten Bildes vor dem Ende des Starts, und das erste Bild des Flugs ist 0 ms lang. */
  const arten = {
    sofort: function (f) { return new Promise(function (r) { setTimeout(function () { f(); r(); }, 0); }); },
    imBild: function (f) { return new Promise(function (r) { requestAnimationFrame(function () { f(); r(); }); }); },
    nachLast: function (f) { return new Promise(function (r) { setTimeout(function () { const bis = performance.now() + 30; while (performance.now() < bis); f(); r(); }, 0); }); }
  };
  SP.save.unlocked = SP.LEVELS.length; SP.save.dev = true;
  for (let i = 0; i < 9; i++) {
    const k = Object.keys(arten)[i % 3]; await warte(17 * i % 50);
    await arten[k](function () { A.start(0); }); await pruefe('Start ' + (i + 1) + ' (' + k + ')', i < 3 ? 2500 : 900);
  }
  for (let i = 0; i < 3; i++) { G.setPaused(true); await warte(700); await arten[Object.keys(arten)[i]](function () { G.setPaused(false); }); await pruefe('Pause und weiter ' + (i + 1), 900); }
  G.stop(); UI.show('menu');
  for (let i = 0; i < 3; i++) {   // Etappenwechsel über die Zwischenstation
    A.start(1); await warte(300); if (!G.S) { fehler.push('Etappe 1: kein Flug'); break; }
    G.S.over = 'win'; G.S.overT = 0.05;
    for (let n = 0; n < 40 && UI.view() !== 'station'; n++) await warte(100);
    if (UI.view() !== 'station') { fehler.push('Zwischenstation erscheint nicht'); break; }
    await arten[Object.keys(arten)[i]](function () { const k = Array.from(document.querySelectorAll('[data-act="start"]')).filter(function (e) { return e.offsetParent && /Etappe 2/.test(e.textContent); })[0]; if (k) k.click(); });
    if (!G.S || G.S.stage !== 1) fehler.push('Etappe 2 beginnt nicht');
    await pruefe('Etappenwechsel ' + (i + 1), 1200); G.stop(); UI.show('menu'); SP.act.runQuit(SP.LEVELS[1].id);
  }
  for (let i = 0; i < 3; i++) { UI.show('pruefstand'); await warte(100); await arten[Object.keys(arten)[i]](function () { A.psStart(); }); await pruefe('Prüfstand ' + (i + 1), 1200); UI.show('menu'); }
  const leer = Object.keys(SP.save).filter(function (k) { return SP.save[k] === null || (typeof SP.save[k] === 'number' && !isFinite(SP.save[k])); });
  if (leer.length) fehler.push('Spielstand mit leeren Werten: ' + leer.join());
  if (JSON.stringify(SP.bericht.alle()).indexOf(':null') >= 0) fehler.push('Flugbericht mit leeren Werten');
  const leiste = (document.getElementById('err') || {}).textContent; if (leiste) fehler.push('Fehlerleiste: ' + leiste);
  return fehler.length ? 'ECHTSTART FEHLER ' + fehler.length + ' in ' + flug + ' Flügen: ' + fehler.join(' | ') : 'ECHTSTART OK ' + flug;
})()
