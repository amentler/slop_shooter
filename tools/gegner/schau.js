/* Gegnerschau: lädt das echte Spiel in einen Rahmen (mit Entwicklerparameter, also ohne Speichern) und macht Standbilder.
   Modi (Parameter m):
     blatt  alle Gegner und Bosse farbig auf einem Blatt              &nur=boss|klein   &t=2.3 (Zeitpunkt der Bewegung)   &vx=60 (Schräglage)
     riss   dasselbe als schwarze Schattenrisse auf hellem Grund
     flug   Standbild aus dem Flug bei 390 × 844                       &was=goliath | jaeger,panzer,…   &sim=8 (Sekunden)   &hp=0.5   &mis=0
            &mods=laser:3,streu (eigene Bewaffnung; ohne: keine)       &seed=1
     reihe  ein Boss in jeder Phase: ruhig, laufend, vor dem Angriff … (fertiges Bild samt Leuchtschicht)   &was=arachne  &feld=250
     bahn   schnellste Bewegung je Boss und Bauteil in Pixel je Sekunde (SP.bossBahn)
     strahl Mitschrift aller Strahlen eines Bosskampfs (SP.strahlProbe)  &was=erebos|traeger  &seed=1  &hz=60
     wucht  Zusammenstoß mit einem Hydrakopf (SP.hydraBiss): &ab=0.1 (Sekunden nach der Berührung) &seed=1 &mods=…
     treffer  schwerer Treffer mit der Ausrüstung aus einem Szenario: &von=m11-stark &ab=0.15 (Sekunden danach) &anteil=0.14 (Schwere)
     spiegel  Einsatz „Spiegelbild“ mit der Ausrüstung aus &von=m11-stark: &hp=0.9|0.5|0.2 (Phase des Duells) &sim=8 (Sekunden seit dem Auftritt); &wellen=20 = stattdessen dieser Zeitpunkt der Wellen
     nyx    Nyx, der Rivale: &von=pr-nyx1|pr-nyx2 &lage=jagd|salve|tarn|laden|offen|flucht &waffe=gewehr_lader (beim Laden) &hp=0.9|0.5|0.2 (Phase) &sim=6 (frühestens, Sekunden) &stumm=1 (ohne eigenes Feuer); in einer Mission: &von=m6-passend&mission=guertel&etappe=2
     wirkung  Angriff mit eigener Wirkung im echten Bosskampf (js/data/wirkung.js): &von=m3-passend (Mission und Ausrüstung) &wk=leviathanStrahl &hp=0.6; ohne &ab= der Augenblick der Ansage bzw. des Schusses, mit &ab=0.3 so lange nach dem Treffer
     folge  ein Gegner in Augenblicken nebeneinander (fertiges Bild samt Leuchtschicht): &was=puffer &ab=0.5 &alle=0.25 &n=16 &spalten=8 &feld=120 (Ausschnitt um ihn herum) &x=200 &y=150
            &schlag=1-2.5:0.5,… (in dieser Zeit so viel Anteil seines Lebens Schaden je Sekunde) &mis=0 &teil=faden:3 (trifft bei 3 s dieses Teil von ihm) &hol=1 (das Schiff fliegt von unten auf ihn zu) &fest=1 (Ausschnitt bleibt stehen) &dazu=mine:260:300,… (weitere Gegner) &sx=200 (Platz des Schiffs) &daten=1 (legt das Blatt als Daten-Adresse in die Seite: mit --dump-dom ohne Aufnahme zu lesen)
     tafel  Vergleich der Flotte: &was=schuetze@1.5,puffer@1.8!0.9-1.5:0.8,dangler@3.2,… (Typ@Sekunde@Beschriftung, !Schaden wie bei schlag, ~ Schiff fliegt darauf zu, ^ weiter Ausschnitt, ;2 = eine Sekunde vor dem Bild fällt Glied 2 des Switchback, / neue Zeile), je klein und dreifach; &rahmen=1170x2532 &daten=1
    mess   Bildzeiten: &mis=2&ab=60&bilder=600&mods=…  (Zeitraffer bis ab, dann Bilder rechnen und zeichnen); &was=parrot&n=8: nur so viele dieses Typs, ohne eigenes Feuer
   Überall: &rahmen=378x676 = andere Bildgröße als 390 × 844.
   Der Seitentitel nennt am Ende „SCHAU OK …“. */
(function () {
  'use strict';
  const q = new URLSearchParams(location.search), fr = document.getElementById('g'), m = q.get('m') || 'blatt';
  if (q.get('rahmen')) { const g = q.get('rahmen').split('x'); fr.width = g[0]; fr.height = g[1]; }
  let win, SP;
  function seed(n) {
    let a = n >>> 0;
    win.Math.random = function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function weapons() {
    (q.get('mods') || '').split(',').filter(Boolean).forEach(function (t, i) { const p = t.split(':'); SP.save.slots[i] = SP.invAdd(SP.alsWaffe(p[0]), +p[1] || 1, 1); });
    if (q.get('mods')) { SP.fixSlots(); SP.fitSlots(); }
  }
  function empty(idx) {
    const s = SP.save;
    if (q.get('ship') && !s.ships[q.get('ship')]) SP.newShip(q.get('ship'));
    if (q.get('ship')) s.ship = q.get('ship');
    weapons();
    SP.ui.actions.start(idx);
    const D = SP.game.dev(), S = D.S;
    S.queue.length = 0; S.qi = 0; S.terQ = []; S.dropT = S.smallT = 1e9; S.banner = null; S.bossSpawned = true;
    if (!q.get('mods')) S.weapons = [];
    return D;
  }
  function boss(D, id) {
    const S = D.S; S.L = Object.assign({}, S.L, { boss: id }); SP.game.sys.spawnBoss(); S.banner = null;
    return S.boss;
  }
  function sheet(black) {
    const nur = q.get('nur'), bosses = Object.keys(SP.BOSSES), small = Object.keys(SP.ENEMIES);
    const D = empty(0), S = D.S, T = +q.get('t') || 2.3, K = +q.get('k') || 1.6, cells = [];
    if (nur !== 'klein') bosses.forEach(function (id) { cells.push([id, 230, 270]); });
    if (nur !== 'boss') small.forEach(function (id) { cells.push([id, 92, 100]); });
    const wide = +q.get('w') || 690; let x = 0, y = 0, row = 0;
    const list = [];
    cells.forEach(function (c) { if (x + c[1] > wide) { x = 0; y += row; row = 0; } list.push([c[0], x + c[1] / 2, y + c[2] / 2, c[1], c[2]]); x += c[1]; row = Math.max(row, c[2]); });
    const H = y + row, cv = document.createElement('canvas'); cv.width = wide * K; cv.height = H * K;
    const c = cv.getContext('2d'); c.scale(K, K);
    S.enemies.length = 0;
    list.forEach(function (o) {
      let e;
      if (SP.has(SP.BOSSES, o[0])) {
        e = boss(D, o[0]); e.y = 200; e.x = 200; e.hp = e.maxhp * (+q.get('hp') || 1);
        for (let i = 0; i < T * 60; i++) { S.p.inv = 1; S.enemies = [e]; D.update(1 / 60); }
        S.eb.length = 0; S.ebeams.length = 0;
      } else {
        e = SP.game.sys.spawnEnemy(o[0], 200, 160); e.host = { x: 200, y: 160 }; e.ox = e.oy = 0; e.mode = 0;
        if (e.def.ai !== 'mine' && e.def.ai !== 'lance') { const n = Math.min(T, 1.6) * 60; for (let i = 0; i < n; i++) { S.p.inv = 1; S.enemies = [e]; D.update(1 / 60); } }
        e.dead = false; e.x = 200; e.y = 160;
        if (q.get('vx')) { e.mvx = +q.get('vx'); e.bank = +q.get('vx') / 100; }
      }
      e.flash = 0; e.hp = Math.max(e.hp, 1);
      e.sx = o[1]; e.sy = o[2] + (e.boss ? (e.type === 'leviathan' ? 60 : 10) : -6); o.push(e);
    });
    c.fillStyle = black ? 'rgba(0,0,0,0)' : '#03040b'; if (!black) c.fillRect(0, 0, wide, H);
    list.forEach(function (o) {
      const e = o[5];
      c.save(); c.beginPath(); c.rect(o[1] - o[3] / 2, o[2] - o[4] / 2, o[3], o[4]); c.clip();
      c.translate(e.sx - e.x, e.sy - e.y); S.enemies = [e]; S.eb = [];
      SP.gfx.drawEnemies(c, S.t); c.restore();
    });
    if (black) {   // Deckung ab einem Drittel wird schwarz, Lichthöfe fallen weg
      const im = c.getImageData(0, 0, cv.width, cv.height), d = im.data;
      for (let i = 0; i < d.length; i += 4) { const on = d[i + 3] > 110; d[i] = d[i + 1] = d[i + 2] = on ? 0 : 235; d[i + 3] = 255; }
      c.putImageData(im, 0, 0);
    }
    c.fillStyle = black ? '#555' : '#9fb4d8'; c.font = '10px system-ui'; c.textAlign = 'center';
    list.forEach(function (o) { const d = SP.BOSSES[o[0]] || SP.ENEMIES[o[0]]; c.fillText(d.name, o[1], o[2] + o[4] / 2 - 5); });
    SP.game.stop(); fr.remove(); cv.style.width = '100%'; document.body.appendChild(cv);
    return cells.length + ' Körper';
  }
  function flight() {
    seed(+q.get('seed') || 1);
    const idx = +q.get('mis') || 0, D = empty(idx), S = D.S, sec = +q.get('sim') || 6, ids = (q.get('was') || 'goliath').split(',');
    let b = null;
    ids.forEach(function (id, i) {
      if (SP.has(SP.BOSSES, id)) { b = boss(D, id); if (q.get('hp')) b.hp = b.maxhp * +q.get('hp'); }
      else SP.game.sys.spawnEnemy(id, 400 * (i + 0.5) / ids.length, +q.get('y') || 40 + 60 * (i % 3));
    });
    const keep = +q.get('hp');
    for (let i = 0; i < sec * 60 && !S.ended; i++) {
      S.p.inv = 1; if (b && keep) b.hp = b.maxhp * keep;
      S.p.tx = 200 + Math.sin(S.t * 0.8) * 120;
      SP.fx.mute(i < sec * 60 - 150); D.update(1 / 60);
    }
    S.p.inv = 0; S.banner = null; SP.gfx.render(); SP.game.sys.hud(true); SP.game.setPaused(true);
    win.document.getElementById('overlay').style.display = 'none';
    return ids.join() + ' t=' + S.t.toFixed(1) + ' Geschosse ' + S.eb.length + ' Gegner ' + S.enemies.length;
  }
  /* Bildreihe: je Phase eine Zeile, je Augenblick eine Spalte. Arachne: nach Zustand, sonst nach Zeit. */
  function strip() {
    seed(+q.get('seed') || 1);
    const id = q.get('was') || 'arachne', F = +q.get('feld') || 250, K = 0.92, S0 = [1, 0.5, 0.2], L = SP.gfx.leucht, V = SP.gfx.view, sp = function (e) { return Math.hypot(e.x - e.ax, e.y - e.ay) * 60; };
    const T = id === 'arachne' ? [['Einflug', function (e) { return e.y > 90; }], ['ruhig', function (e) { return e.arr && e.w > 4 && sp(e) < 1 && !(e.aimK > 0) && !(e.spin > 0) && (e.still = (e.still || 0) + 1) > 14; }],
      ['läuft an', function (e) { return e.hop && sp(e) > 250; }], ['läuft', function (e) { return e.hop && sp(e) > 250 && (e.zz = (e.zz || 0) + 1) > 7; }], ['zielt', function (e) { return e.aimK > 0.7; }], ['Netz', function (e) { return e.spin > 0.75; }]]
      : [3, 5, 6.5, 8, 9.5, 11].map(function (s) { return [s + ' s', function (e) { return e.t >= s; }]; });
    const cv = document.createElement('canvas'), W0 = Math.round(F * K); cv.width = W0 * T.length; cv.height = W0 * S0.length; const c = cv.getContext('2d'); c.font = '11px system-ui'; c.fillStyle = '#9fb4d8';
    if (L) { L.erzwingen = true; L.webgl(q.get('gl') !== '0'); }
    S0.forEach(function (hp, r) {
      const D = empty(3), S = D.S, e = boss(D, id); let k = 0; S.L.tint = '#223';
      for (let i = 0; i < 3000 && k < T.length; i++) {
        e.ax = e.x; e.ay = e.y; S.p.inv = 1; S.p.tx = 200 + 120 * Math.sin(i / 70); S.p.y = S.p.ty = V.H - 60; e.hp = e.maxhp * hp; D.update(1 / 60); S.shake = 0; S.banner = null; e.flash = 0;
        if (!T[k][1](e)) continue;
        SP.gfx.render();
        [win.document.getElementById('cv'), L && L.leinwand()].forEach(function (b) { if (b) { const s = b.width / V.W, y = b.height / V.H; c.drawImage(b, (e.x - F / 2) * s, (e.y - F / 2 + 10) * y, F * s, F * y, k * W0, r * W0, W0, W0); } });
        c.fillText('P' + (r + 1) + ' ' + T[k][0], k * W0 + 6, r * W0 + 14); k++;
      }
      SP.game.stop();
    });
    fr.remove(); document.body.appendChild(cv); return id;
  }
  function folge() {
    seed(+q.get('seed') || 1);
    const id = q.get('was') || 'puffer', F = +q.get('feld') || 120, n = +q.get('n') || 16, sp = +q.get('spalten') || 8, K = +q.get('k') || 1.3, D = empty(+q.get('mis') || 0), S = D.S, L = SP.gfx.leucht, V = SP.gfx.view, g = Math.round(F * K);
    const schlag = (q.get('schlag') || '').split(',').filter(Boolean).map(function (s) { const a = s.split(':'), z = a[0].split('-'); return [+z[0], +z[1], +a[1]]; }), cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = g * sp; cv.height = g * Math.ceil(n / sp); c.font = '11px system-ui'; c.fillStyle = '#9fb4d8'; S.L = Object.assign({}, S.L, { boss: null, tint: '#223', druck: null }); if (L) { L.erzwingen = true; L.webgl(q.get('gl') !== '0'); }
    const e = SP.game.sys.spawnEnemy(id, +q.get('x') || 200, q.get('y') === null ? 150 : +q.get('y')), ab = q.get('ab') === null ? 0.5 : +q.get('ab'), alle = +q.get('alle') || 0.25; if (q.get('elite')) SP.game.sys.armRoll(e, true);
    (q.get('dazu') || '').split(',').filter(Boolean).forEach(function (s) { const a = s.split(':'); SP.game.sys.spawnEnemy(a[0], +a[1], +a[2]); });
    let x = e.x, y = e.y, k = 0; const teil = (q.get('teil') || '').split(':').filter(Boolean);
    for (let i = 0; k < n && i < 6000; i++) {
      const T = i / 60; S.p.inv = 1; S.p.tx = S.p.x = +q.get('sx') || 200; S.p.y = S.p.ty = V.H - 90; schlag.forEach(function (s) { if (T >= s[0] && T < s[1] && !e.dead) SP.game.sys.damage(e, e.maxhp * s[2] / 60, false); });
      if (teil.length && T >= +teil[1]) { if (e[teil[0]]) SP.game.sys.damage(e[teil[0]], e.maxhp, false); teil.length = 0; }
      if (q.get('hol') && !e.dead) { S.p.x = S.p.tx = e.x; S.p.y = S.p.ty = Math.max(e.y + 44, 700 - T * 150); S.p.inv = 0; }
      D.update(1 / 60); S.shake = 0; S.banner = null; if (!q.get('fest') && !e.dead) { x = e.x; y = e.y; } if (T < ab + k * alle) continue;
      SP.gfx.render();
      [win.document.getElementById('cv'), L && L.leinwand()].forEach(function (b) { if (b) { const s = b.width / V.W, h = b.height / V.H; c.drawImage(b, (x - F / 2) * s, (y - F / 2) * h, F * s, F * h, (k % sp) * g, Math.floor(k / sp) * g, g, g); } });
      c.fillText(T.toFixed(1) + (e.dead ? ' †' : ''), (k % sp) * g + 4, Math.floor(k / sp) * g + 12); k++;
    }
    SP.game.stop(); fr.remove(); document.body.appendChild(cv); if (q.get('daten')) { const b = new Image(); b.id = 'daten'; b.src = cv.toDataURL('image/png'); document.body.appendChild(b); }
    return id + ' Geschosse ' + S.eb.length;
  }
  /* Vergleichstafel: jeder Eintrag aus dem echten Spielbild geschnitten, dreifach und daneben in Spielgröße */
  function tafel() {
    const V = SP.gfx.view, L = SP.gfx.leucht, F = +q.get('feld') || 84, B = F * 3, zeilen = q.get('was').split('/').map(function (z) { return z.split(','); }), Z = Math.max.apply(null, zeilen.map(function (z) { return z.length; })), G = B + F + 6;
    const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = Z * G; cv.height = zeilen.length * (B + 22); c.fillStyle = '#05070f'; c.fillRect(0, 0, cv.width, cv.height); c.font = '14px system-ui'; if (L) { L.erzwingen = true; L.webgl(q.get('gl') !== '0'); }
    zeilen.forEach(function (z, r) { z.forEach(function (ein, k) {
      const hol = /~/.test(ein), weit = /\^/.test(ein) ? 2.6 : 1, glied = (ein.match(/;(\d)/) || [])[1], p = ein.replace(/[~^]|;\d/g, '').split('!'), id = p[0].split('@')[0], bis = +p[0].split('@')[1] || 1.5, w = p[1] ? p[1].split(/[-:]/).map(Number) : null; seed(+q.get('seed') || 1); const D = empty(0), S = D.S; S.L = Object.assign({}, S.L, { boss: null, tint: '#223', druck: null });
      const e = SP.game.sys.spawnEnemy(id, 200, id === 'dangler' || id === 'parrot' || id === 'cuckoo' || id === 'switchback' ? -25 : 60);
      for (let i = 0; i < bis * 60; i++) { const T = i / 60; if (glied && i === Math.round(bis * 60) - 60) { let g = e; for (let j = 0; j < +glied; j++) g = g.glied.nach; SP.game.sys.kill(g); } S.p.inv = 1; S.p.x = S.p.tx = 200; S.p.y = S.p.ty = V.H - 60; if (hol && !e.dead) { S.p.x = S.p.tx = e.x; S.p.y = S.p.ty = Math.max(e.y + 44, 700 - T * 150); S.p.inv = 0; } if (w && T >= w[0] && T < w[1]) SP.game.sys.damage(e, e.maxhp * w[2] / 60, false); D.update(1 / 60); S.shake = 0; S.banner = null; }
      e.flash = 0; if (S.floats) S.floats.length = 0; SP.gfx.render(); const x0 = k * G, y0 = r * (B + 22) + 20, dy = (+q.get('dy') || 0) + (weit > 1 ? id === 'switchback' ? -38 : 62 : 0), A = F * weit;
      [win.document.getElementById('cv'), L && L.leinwand()].forEach(function (b) { if (b) { const s = b.width / V.W, h = b.height / V.H; c.drawImage(b, (e.x - A / 2) * s, (e.y - A / 2 + dy) * h, A * s, A * h, x0, y0, B, B); if (weit === 1) c.drawImage(b, (e.x - F / 2) * s, (e.y - F / 2 + dy) * h, F * s, F * h, x0 + B, y0 + B - F, F, F); } });
      c.fillStyle = '#9fb4d8'; c.fillText(e.def.name + (p[0].split('@')[2] ? ' (' + p[0].split('@')[2] + ')' : ''), x0 + 6, y0 - 5); SP.game.stop();
    }); });
    fr.remove(); document.body.appendChild(cv); if (q.get('daten')) { const b = new Image(); b.id = 'daten'; b.src = cv.toDataURL('image/png'); document.body.appendChild(b); }
    return zeilen.length + ' Zeilen, Leinwand ' + V.W;
  }
  /* Ganzes Feld eines Bosskampfs in Augenblicken nebeneinander */
  function kampf() {
    seed(+q.get('seed') || 1);
    const D = empty(+q.get('mis') || 0), S = D.S, e = boss(D, q.get('was') || 'fenris'), hp = +q.get('hp') || 1, n = +q.get('n') || 12, sp = +q.get('spalten') || 6, K = +q.get('k') || 0.5, L = SP.gfx.leucht, V = SP.gfx.view, w = Math.round(V.W * K), h = Math.round(V.H * K), ab = +q.get('ab') || 3, alle = +q.get('alle') || 0.25;
    const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = w * sp; cv.height = h * Math.ceil(n / sp); c.font = '11px system-ui'; if (L) { L.erzwingen = true; L.webgl(q.get('gl') !== '0'); }
    for (let i = 0, k = 0; k < n && i < 9000; i++) {
      const T = i / 60; S.p.inv = 1; if (e.arr) e.hp = e.maxhp * hp; S.p.tx = q.get('sx') ? +q.get('sx') : 200 + Math.sin(S.t * 0.8) * 120; D.update(1 / 60); S.banner = null; if (T < ab + k * alle) continue;
      S.p.inv = 0; SP.gfx.render(); [win.document.getElementById('cv'), L && L.leinwand()].forEach(function (b) { if (b) c.drawImage(b, (k % sp) * w, Math.floor(k / sp) * h, w, h); });
      c.fillStyle = '#fff'; c.fillText(T.toFixed(2) + ' P' + e.phase + (e.satz ? ' ' + (e.satz.art || '') + (e.satz.st === undefined ? '' : e.satz.st) : ''), (k % sp) * w + 4, Math.floor(k / sp) * h + h - 6); k++;
    }
    SP.game.stop(); fr.remove(); document.body.appendChild(cv); return S.eb.length + ' Geschosse';
  }
  function measure() {
    seed(+q.get('seed') || 1); weapons();
    if (q.get('ship')) { if (!SP.save.ships[q.get('ship')]) SP.newShip(q.get('ship')); SP.save.ship = q.get('ship'); weapons(); }
    if (q.get('was')) { const D = empty(+q.get('mis') || 0), n = +q.get('n') || 8; D.S.weapons = []; for (let i = 0; i < n; i++) D.spawnEnemy(q.get('was'), 40 + 320 * i / Math.max(1, n - 1)); } else SP.game.start(+q.get('mis') || 0);
    const S = SP.game.dev().S; if (q.get('ohne')) S.weapons = [];
    SP.game.simulate(+q.get('ab') || 60, 1);
    const r = SP.game.fxBench(+q.get('bilder') || 600, 0);
    r.gegner = S.enemies.length; r.eb = S.eb.length; return JSON.stringify(r);
  }
  function track() {
    return Object.keys(SP.BOSSES).map(function (id) {
      const m = {};
      for (let s = 1; s <= 4; s++) { const r = SP.bossBahn(id, s, 60); ["early", "body", "part", "kick"].forEach(function (k) { if (!m[k] || r[k][0] > m[k][0]) m[k] = r[k]; }); }
      return id + " " + Object.keys(m).map(function (k) { return k + " " + m[k][0].toFixed(0) + (m[k][2] && k !== "early" ? " (" + m[k][2] + ", " + m[k][1] + " s)" : ""); }).join(" ");
    }).concat(Object.keys(SP.ENEMIES).filter(function (id) { return SP.ENEMIES[id].ai !== 'turret'; }).map(function (id) { return id + ' ' + Math.max.apply(null, [1, 2, 3, 4].map(function (s) { return SP.gegnerBahn(id, s, 60)[0]; })).toFixed(0) + '/' + SP.ENEMIES[id].speed; })).join(' | ');
  }
  /* Strahlen je Boss: Zeit, Phase, Waffe, Lage, Ankündigung, Gefahr, Abstand der Mündung vom Boss, Abweichung von der Ankündigung */
  function strahlen() {
    const s = +q.get('seed') || 1, hz = +q.get('hz') || 60, foes = q.get('was') === 'traeger';
    return (foes ? SP.strahlKeys() : (q.get('was') || Object.keys(SP.BOSSES).join()).split(',')).map(function (id) {
      const r = foes ? SP.strahlTraeger(id[0], id[1], id[2], s, hz) : SP.strahlProbe(id, s, hz);
      return id + ' Spuren ohne Strahl ' + r.alien + ' ; ' + r.rows.map(function (b) { return b.t.toFixed(2) + ' P' + b.ph + ' ' + b.w + ' (' + [b.x, b.y].map(Math.round) + ' ' + b.a.toFixed(2) + ' ±' + b.half.toFixed(0) + ') warn ' + b.tele.toFixed(2) + ' heiß ' + b.hot.toFixed(2) + ' ab ' + b.from.toFixed(0) + ' Versatz ' + b.move.toFixed(1) + '/' + b.turn.toFixed(3) + ' Spur ' + b.trail; }).join(' ; ');
    }).join(' ; ');
  }
  function wucht() {
    seed(+q.get('seed') || 1);
    const D = empty(1), S = D.S, ok = SP.hydraBiss(D, +q.get('seed') || 1), ab = +q.get('ab') || 0; S.p.touchT = 0;
    for (let i = 0; i < 400 && !(S.p.flingT > 0); i++) { S.eb.length = 0; SP.fx.mute(false); D.update(1 / 60); }
    const x = S.p.x, y = S.p.y;
    for (let i = 0; i < ab * 60; i++) { S.eb.length = 0; S.p.tx = 200; D.update(1 / 60); }
    S.banner = null; SP.gfx.render(); SP.game.sys.hud(true); SP.game.setPaused(true); win.document.getElementById('overlay').style.display = 'none';
    return 'wucht ' + ok + ' ab ' + ab + ' von ' + [x, y].map(Math.round) + ' nach ' + [S.p.x, S.p.y].map(Math.round);
  }
  /* Flug mit der Ausrüstung eines Szenarios (SP.szenario), ohne Stand zu speichern */
  function ausgeruestet() { SP.devForce = true; SP.pruefstand.betreten(); SP.szenario.laden(SP.szenario.von(q.get('von') || 'm11-stark')); }
  function fertig() { SP.game.S.banner = null; SP.gfx.render(); SP.game.sys.hud(true); SP.game.sys.hud(); SP.game.setPaused(true); win.document.getElementById('overlay').style.display = 'none'; }
  function trefferBild() {
    seed(+q.get('seed') || 1); ausgeruestet(); SP.ui.h.screen('game'); SP.game.start(8); const D = SP.game.dev(), S = D.S, p = S.p; S.queue.length = 0; S.terQ = []; S.ter = []; S.bossSpawned = true; S.L = Object.assign({}, S.L, { druck: null });
    for (let i = 0; i < 90; i++) { p.inv = 1; S.eb.length = 0; D.update(1 / 60); }
    for (let i = 0; i < 40 && !(p.ausT > 0); i++) { p.inv = p.effT = p.ausRuhe = 0; p.shield = S.maxShield; SP.game.sys.hurt((+q.get('anteil') || 0.14) * (S.st.hull + S.maxShield), { vx: 90, vy: 60 }); }
    for (let i = 0; i < (+q.get('ab') || 0.15) * 60; i++) D.update(1 / 60);
    fertig(); return 'treffer betäubt ' + p.stunT.toFixed(2) + ' Ausfall Platz ' + p.ausW + ' ' + p.ausT.toFixed(2);
  }
  function spiegelBild() {
    seed(+q.get('seed') || 1); const s = SP.PROBEN.filter(function (x) { return x.id === 'spiegelbild'; })[0]; SP.devForce = true;
    ausgeruestet(); const text = JSON.stringify(SP.save); SP.pruefstand.verlassen(); SP.importSave(text); SP.pruefstand.betreten(); SP.szenario.beginne(s.id); SP.ui.h.screen('game'); if (!SP.game.S) SP.game.start(8);
    const D = SP.game.dev(), S = D.S, p = S.p, w = +q.get('wellen'), hp = +q.get('hp') || 0.9, sec = +q.get('sim') || 8; if (!w) { S.queue.length = 0; S.qi = 0; S.sb.i = 99; S.bossSpawned = true; SP.game.sys.spawnBoss(); }
    for (let i = 0; i < (w || sec) * 60 && !S.ended; i++) { p.inv = 1; p.heat = 0; p.tx = 200 + Math.sin(S.t * 0.8) * 90; if (!w) S.boss.hp = S.boss.maxhp * hp; SP.fx.mute(i < (w || sec) * 60 - 150); D.update(1 / 60); }
    p.inv = 0; fertig(); return 'spiegel Phase ' + (S.boss ? S.boss.phase : '-') + ' Waffen ' + S.sb.waffen.join() + ' Geschosse ' + S.eb.length + ' Gegner ' + S.enemies.length;
  }
  function nyxBild() {
    seed(+q.get('seed') || 1); SP.devForce = true; const id = q.get('von') || 'pr-nyx2'; SP.pruefstand.betreten(); SP.szenario.beginne(id); SP.ui.h.screen('game'); if (SP.game.S) SP.game.stop();
    const s = SP.szenario.von(id), mission = q.get('mission'); if (!mission) SP.game.sonder = Object.assign({}, s.karte, { waves: [] }); if (mission) SP.game.start(SP.missionIdx(mission), Math.max(0, (+q.get('etappe') || 1) - 1)); else SP.game.start(s.m); const D = SP.game.dev(), S = D.S, p = S.p, lage = q.get('lage') || 'jagd', hp = +q.get('hp') || 0.9, ab = +q.get('sim') || 6; let e = null, n = 0; if (q.get('stumm')) { S.weapons = []; S.wings = []; }
    for (let i = 0; i < (mission ? 200 : 60) * 60 && !S.ended; i++) {
      p.inv = 1; p.heat = 0; p.tx = 200 + Math.sin(S.t * 0.8) * 90; e = S.boss || S.guard; if (e && e.modus !== 'flucht') e.hp = lage === 'flucht' && S.t > ab ? e.maxhp * 0.1 : e.maxhp * hp; D.update(1 / 60); if (!e || !e.arr || S.t < ab) continue;
      const m = e.schwer, da = lage === 'tarn' ? e.tarn && e.tarnT < 3.2 : lage === 'laden' ? m && m.k > 0.6 && (!q.get('waffe') || m.q.id === q.get('waffe')) : lage === 'salve' ? S.eb.length > 5 && !e.tarn && e.modus === 'jagd' : lage === 'offen' ? e.modus === 'offen' : lage === 'flucht' ? e.modus === 'flucht' && e.mt > 0.6 : e.modus === 'jagd' && !e.dash;
      if (da && ++n > 2) break;
    }
    p.inv = 0; fertig(); return 'nyx ' + lage + ' ' + e.modus + ' Phase ' + (e.phase || '-') + ' Zeit ' + S.t.toFixed(1) + ' Geschosse ' + S.eb.length;
  }
  function wirkungBild() {
    seed(+q.get('seed') || 1); ausgeruestet(); SP.ui.h.screen('game'); SP.game.start(SP.szenario.von(q.get('von') || 'm11-stark').m); const D = SP.game.dev(), S = D.S, p = S.p, sys = SP.game.sys, wk = q.get('wk'), hp = +q.get('hp') || 0.6, nach = q.get('ab') !== null;
    S.queue.length = 0; S.qi = 0; S.terQ = []; S.ter = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; sys.spawnBoss(); const e = S.boss; let n = 0;
    const hat = function (b) { return b.hit && b.hit.wk === wk; };
    for (let i = 0; i < 60 * 60 && !S.ended; i++) {
      p.inv = p.hitT = 1; p.heat = 0; p.tx = 200 + Math.sin(S.t * 0.8) * 90; e.hp = e.maxhp * hp; SP.fx.mute(!n); D.update(1 / 60);
      if (!S.ebeams.concat(S.efronts, S.eb).some(hat)) { n = 0; continue; } if (++n > 24) break;   // Zeichen gut zu sehen
    }
    SP.fx.mute(false); if (nach) { S.eb.length = 0; p.inv = p.hitT = p.wkRuhe = p.effT = 0; p.shield = S.maxShield; sys.hurt(0.08 * (S.st.hull + S.maxShield), { vx: 20, vy: 200, hit: { wk: wk }, wer: e.def.name }, 0, 1); for (let i = 0; i < (+q.get('ab') || 0.3) * 60; i++) D.update(1 / 60); }
    fertig(); return 'wirkung ' + wk + ' ' + p.wk + ' ' + p.wkT.toFixed(2) + ' Zeit ' + S.t.toFixed(1) + ' Zeichen ' + n;
  }
  function run() {
    win = fr.contentWindow; SP = win.SP;
    let t;
    try { t = 'OK ' + (m === 'riss' ? sheet(true) : m === 'flug' ? flight() : m === 'reihe' ? strip() : m === 'folge' ? folge() : m === 'kampf' ? kampf() : m === 'tafel' ? tafel() : m === 'mess' ? measure() : m === 'wucht' ? wucht() : m === 'treffer' ? trefferBild() : m === 'spiegel' ? spiegelBild() : m === 'nyx' ? nyxBild() : m === 'wirkung' ? wirkungBild() : m === 'strahl' ? strahlen() : m === 'bahn' ? track() : sheet(false)); } catch (e) { t = 'FEHLER ' + e.message + ' ' + (e.stack || ''); }
    document.title = 'SCHAU ' + t;
  }
  if (fr.contentWindow && fr.contentWindow.SP && fr.contentDocument.readyState === 'complete') run(); else fr.addEventListener('load', run);
})();
