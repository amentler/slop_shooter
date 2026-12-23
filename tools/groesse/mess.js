/* Überdeckung: Welcher Anteil des Spielfelds ist im Flug von Effekten bedeckt? Lädt das echte Spiel in einen Rahmen (mit
   Entwicklerparameter, also ohne Speichern), fliegt eine Mission mit festem Zufall und vergleicht jede Sekunde dasselbe Bild
   mit und ohne Effekte. Zum Nachregeln von SP.SIZE (js/data/size.js): vorher und nachher mit denselben Parametern aufrufen.
     &mis=2&seed=1&mods=…&ship=…   &b=390&h=844 Feldgröße   &bis=80 (Sekunden)   &bloom=0
     &halt=41.5   statt zu messen: Standbild zu diesem Zeitpunkt
   Aufruf z. B.: tools\shot.ps1 -base http://localhost:8080/tools/groesse/mess.html -query "?mis=2" -size "390,844"
   Der Seitentitel nennt: eff = Effekte und eigene Schüsse, alles = dazu Gegner, Geschosse, Beute (Anteil in %, Mittel über den
   Flug), voll = eff im vollsten Zehn-Sekunden-Fenster und dessen Beginn, ms = Zeichenzeit je Bild. */
(function () {
  'use strict';
  const q = new URLSearchParams(location.search), fr = document.getElementById('g'), SCHWELLE = 20;
  fr.width = +q.get('b') || 390; fr.height = +q.get('h') || 844;
  let win, SP;
  function seed(n) {
    let a = n >>> 0;
    win.Math.random = function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function run() {
    win = fr.contentWindow; SP = win.SP;
    seed(+q.get('seed') || 1);
    const s = SP.save, G = SP.game, FX = SP.fx, gfx = SP.gfx, idx = +q.get('mis') || 0, bis = +q.get('bis') || 80, halt = +q.get('halt');
    if (q.get('ship')) { if (!s.ships[q.get('ship')]) SP.newShip(q.get('ship')); s.ship = q.get('ship'); }
    (q.get('mods') || 'streu:2,kanone:2,flamme:2').split(',').forEach(function (t, i) { const p = t.split(':'); s.slots[i] = SP.invAdd(p[0], +p[1] || 1, 1); });
    SP.fixSlots(); SP.fitSlots();
    if (q.get('bloom') === '0') s.bloom = false;
    SP.ui.actions.start(idx);
    const D = G.dev(), S = D.S, cv = win.document.getElementById('cv'), c = cv.getContext('2d'), hide = ['draw', 'drawRings', 'drawSmoke', 'drawBodies', 'drawMuzzle', 'drawFlash'];
    const shot = function () { gfx.render(); return c.getImageData(0, 0, cv.width, cv.height).data; };
    const diff = function (a, b) { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > SCHWELLE * 3) n++; return 400 * n / a.length; };
    const keep = {}, eff = [], all = []; let ms = 0, k = 0, upd = 0;
    for (let i = 1; i <= (halt || bis) * 60 && !S.ended && !S.bossSpawned; i++) {
      S.p.inv = 1; S.p.tx = 200 + Math.sin(S.t * 0.9) * 150; const u0 = win.performance.now(); D.update(1 / 60); upd += win.performance.now() - u0;
      if (halt || i % 30) continue;
      S.shake = 0; S.banner = null;
      const t0 = win.performance.now(), full = shot(); ms += win.performance.now() - t0; k++;
      const o = { pb: S.pb, beams: S.beams, texts: S.texts, enemies: S.enemies, eb: S.eb, ebeams: S.ebeams, coins: S.coins, pickups: S.pickups };
      hide.forEach(function (f) { keep[f] = FX[f]; if (FX[f]) FX[f] = function () {}; });
      S.pb = []; S.beams = []; S.texts = []; const bare = shot();
      S.enemies = []; S.eb = []; S.ebeams = []; S.coins = []; S.pickups = []; const none = shot();
      Object.assign(S, o); hide.forEach(function (f) { FX[f] = keep[f]; });
      eff.push(diff(full, bare)); all.push(diff(full, none));
    }
    if (halt) { S.p.inv = 0; S.banner = null; gfx.render(); G.sys.hud(true); G.setPaused(true); win.document.getElementById('overlay').style.display = 'none'; return 't=' + S.t.toFixed(1) + ' Gegner ' + S.enemies.length + ' Geschosse ' + S.eb.length + '/' + S.pb.length; }
    const mean = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / Math.max(1, a.length); }, f = function (v) { return v.toFixed(1); };
    let best = 0, at = 0; for (let i = 0; i + 20 <= eff.length; i++) { const m = mean(eff.slice(i, i + 20)); if (m > best) { best = m; at = i; } }
    let top = 0; eff.forEach(function (v, i) { if (v > eff[top]) top = i; });
    G.stop();
    return JSON.stringify({ mis: idx + 1, eff: f(mean(eff)), alles: f(mean(all)), voll: f(best), ab: at / 2, spitze: f(eff[top]), bei: (top + 1) / 2, ms: f(ms / k), update: (upd / k / 30).toFixed(2), kills: S.kills, sek: k / 2 });
  }
  function go() { let t; try { t = 'OK ' + run(); } catch (e) { t = 'FEHLER ' + e.message + ' ' + (e.stack || ''); } document.title = 'GROESSE ' + t; }
  if (fr.contentWindow && fr.contentWindow.SP && fr.contentDocument.readyState === 'complete') go(); else fr.addEventListener('load', go);
})();
