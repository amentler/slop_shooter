/* Leinwand und Größe, Szene in fester Reihenfolge (Kulisse, Gelände, Gegner, Spieler, Drops, Schadenszahlen,
   Leuchtendes, Ankündigungen und Gegnergeschosse, Banner, Bildblitz, Bloom), Zielanzeige und Ladeanzeige am Schiff. */
(function () {
  'use strict';
  const SP = window.SP, FX = SP.fx, gfx = SP.gfx, V = gfx.view, W = V.W, TAU = Math.PI * 2;
  const SHAPES = gfx.SHAPES, poly = gfx.poly, neon = gfx.neon, drawShot = gfx.drawShot, drawBeam = gfx.drawBeam;
  const K = SP.SIZE, KS = K.ship, KD = K.drop;   // Größenfaktoren (js/data/size.js)
  let stage, cv, ctx, bl = [], leer = '';
  /* Schriftgröße im Flug: px Spieleinheiten, aber nie unter SP.SIZE.min.text Bildpunkten am Gerät */
  const type = function (px) { return Math.max(px, K.min.text / V.cssScale).toFixed(1) + 'px system-ui, sans-serif'; };
  gfx.schriftmass = type;   // für den Vorrat

  /* ---------- Aufbau / Größe ---------- */
  gfx.init = function () {
    stage = document.getElementById('stage');
    cv = document.getElementById('cv');
    ctx = cv.getContext('2d');   // durchsichtig: darunter liegt die Hintergrundwelt (welt.js)
    for (let i = 0; i < 4; i++) { const c = document.createElement('canvas'); bl.push({ c: c, x: c.getContext('2d') }); }
    gfx.buildBg();
  };
  /* Bestimmt die Größe von Spielfeld und Leinwand aus dem Fenster und schreibt die Maße nach gfx.view. gfx.fixed = [Breite,
     Höhe]: das Spielfeld rechnet wie in einem Fenster dieser Größe, nur die Darstellung richtet sich nach dem echten (Zeitraffer). */
  gfx.resize = function () {
    const full = window.innerWidth || document.documentElement.clientWidth || 400;
    const vw = full - (document.body.classList.contains('testing') && full >= 760 ? 330 : 0);
    const vh = window.innerHeight || document.documentElement.clientHeight || 700;
    const fw = gfx.fixed ? gfx.fixed[0] : vw, fh = gfx.fixed ? gfx.fixed[1] : vh;
    V.H = Math.max(600, Math.min(860, Math.round(W * fh / fw)));
    V.cssScale = Math.min(vw / W, vh / V.H);
    /* Waffenknöpfe unten: Größe und Plätze nach der Bühnenbreite V.knopf (js/ui/hud.js); das Schiff bleibt über der untersten Reihe (bot = Höhe
       dieses Streifens in Spieleinheiten, eine Spielregel: Sie hängt nicht an der gezeichneten Größe der Knöpfe) */
    const button = function (scale) { return Math.max(38, Math.min(60, Math.floor(W * scale * 0.125))); }, fs = gfx.fixed ? Math.min(fw / W, fh / V.H) : V.cssScale;
    V.knopf = Math.floor(W * V.cssScale); V.bot = Math.max(28, Math.round((button(fs) + 26) / fs));
    stage.style.width = Math.floor(W * V.cssScale) + 'px';
    stage.style.height = Math.floor(V.H * V.cssScale) + 'px'; gfx.knopfblock();
    const q = gfx.quality.stufe(), dpr = Math.min(window.devicePixelRatio || 1, q.dichte, q.punkte / V.cssScale);
    cv.width = Math.round(W * V.cssScale * dpr); cv.height = Math.round(V.H * V.cssScale * dpr);
    V.scale = cv.width / W; leer = '';
    let d = 2;
    bl.forEach(function (b) { b.c.width = Math.max(2, cv.width / d | 0); b.c.height = Math.max(2, cv.height / d | 0); d *= 2; });
    FX.view(W, V.H);
  };

  /* Misst den Knopfblock im Flug: V.block = seine Fläche in Spieleinheiten [links, rechts, oben], V.beute = Höhe der Zeile mit
     der Beute darüber. Beide Zeilen stehen auf der Seite der Knöpfe, die Steuerhand bleibt frei. */
  gfx.knopfblock = function () {
    const el = document.getElementById('hud-block'), r = el && el.getBoundingClientRect(), s = stage.getBoundingClientRect();
    V.block = r && r.height ? [(r.left - s.left) / V.cssScale, (r.right - s.left) / V.cssScale, (r.top - s.top) / V.cssScale] : [0, 0, V.H];
    V.beute = Math.max(V.bot, V.H - V.block[2] + 4);
  };

  /* Zielanzeige des Scharfschützengewehrs: beim Feuern ein dünner Bogen auf dem Zielradius in Schussrichtung und eine
     kleine Marke am erfassten Gegner; beides verblasst bis zum nächsten Schuss. */
  function drawAim(c) {
    const S = SP.game.S;
    const p = S.p, cone = SP.MOUNT.cone * Math.PI / 180;
    for (const w of S.weapons) {
      if (!w.aimR || !w.on || !(w.aimFx > 0)) continue;
      const mx = p.x + w.mx * KS, my = p.y + w.my * KS;   // Mündung des Platzes; gezielt wird im Kegel um die Platzrichtung
      const k = w.aimFx / 0.4, e = w.aimT && !w.aimT.dead ? w.aimT : null;
      const a = e ? Math.atan2(e.y - my, e.x - mx) : w.dirA;
      c.strokeStyle = w.color; c.lineWidth = 1;
      c.globalAlpha = 0.07 + 0.3 * k; c.beginPath(); c.arc(mx, my, w.aimR, a - 0.3, a + 0.3); c.stroke();
      c.globalAlpha = 0.07 * k; c.beginPath(); c.arc(mx, my, w.aimR, w.dirA - cone, w.dirA + cone); c.stroke();
      if (e) {
        const r = e.r + 5 + 6 * (1 - k);
        c.globalAlpha = 0.75 * k; c.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) { const q = i * TAU / 4 + TAU / 8; c.beginPath(); c.arc(e.x, e.y, r, q - 0.3, q + 0.3); c.stroke(); }
      }
      c.globalAlpha = 1;
    }
  }
  /* Ladeanzeige an der Mündung jeder aufladenden Waffe: wachsender Leuchtkern, ein Ring, der sich zusammenzieht, und einströmende Funken; beim Schuss
     ein Mündungsblitz. Eigene kleine Zeichenroutine – unabhängig vom Partikelsystem. */
  function drawCharge(c, t) {
    const S = SP.game.S;
    const p = S.p;
    c.globalCompositeOperation = 'lighter';
    for (const w of S.weapons) {
      if (!w.charge) continue;
      const x = p.x + (w.mx + Math.cos(w.dirA) * 6) * KS, y = p.y + (w.my + Math.sin(w.dirA) * 6) * KS;   // knapp vor der Mündung des Platzes
      const big = Math.min(1.6, 0.75 + 0.25 * Math.sqrt(w.size * w.width)) * KS, col = w.color;
      if (w.flashT > 0) {   // Mündungsblitz: heller Kern, Stoßring, Strahlenkranz
        const k = w.flashT / 0.22, R = 26 * big * (1.25 - 0.6 * k);
        c.globalAlpha = 0.85 * k; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 9 * big * k + 3, 0, TAU); c.fill();
        c.globalAlpha = 0.6 * k; c.fillStyle = col; c.beginPath(); c.arc(x, y, 16 * big * k + 4, 0, TAU); c.fill();
        c.globalAlpha = 0.8 * k; c.strokeStyle = w.c2; c.lineWidth = 2; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke();
        c.lineWidth = 1.5; c.beginPath();
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.4; c.moveTo(x + Math.cos(a) * R * 0.55, y + Math.sin(a) * R * 0.55); c.lineTo(x + Math.cos(a) * R * 1.15, y + Math.sin(a) * R * 1.15); }
        c.stroke();
      }
      if (p.overheat || p.aus > 0 || w.burstT > 0) continue;
      const k = Math.max(0, Math.min(1, 1 - w.fireT * w.rate)), full = k > 0.85 ? (k - 0.85) / 0.15 : 0;
      if (k <= 0.02) continue;
      const r = (1.5 + 6 * k) * big, pulse = 1 + 0.12 * Math.sin(t * (10 + 26 * k));
      c.globalAlpha = 0.25 + 0.3 * k; c.fillStyle = col; c.beginPath(); c.arc(x, y, r * 1.7 * pulse, 0, TAU); c.fill();
      c.globalAlpha = 0.5 + 0.5 * k; c.fillStyle = w.c2; c.beginPath(); c.arc(x, y, r * 0.75 * pulse, 0, TAU); c.fill();
      c.globalAlpha = 0.25 + 0.6 * k; c.strokeStyle = col; c.lineWidth = 1.5;   // Ring zieht sich mit dem Ladestand zusammen
      c.beginPath(); c.arc(x, y, (30 - 17 * k) * big, t * 3, t * 3 + TAU * (0.2 + 0.8 * k)); c.stroke();
      c.fillStyle = w.c2;                                                      // Funken strömen zum Kern
      for (let i = 0; i < 6; i++) {
        const f = (t * (1.1 + 1.6 * k) + i / 6) % 1, a = i * TAU / 6 + t * 1.7, d = (34 - 28 * f) * big;
        c.globalAlpha = 0.75 * f * k; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.1 + 1.1 * f, 0, TAU); c.fill();
      }
      if (full > 0) { c.globalAlpha = 0.5 * full * (0.6 + 0.4 * Math.sin(t * 50)); c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * 2.3, 0, TAU); c.stroke(); }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }

  /* Schadenszahlen (klein, halb durchsichtig) und Meldungen. Fundmeldungen stehen als Zeilen über dem Knopfblock und den
     gesammelten Upgrades statt am Schiff; die neueste unten, höchstens vier. */
  /* Krit-Zahlen, die sich decken: Die neueste steht voll da, die darunter schwach und ohne Kontur, alle weiteren fehlen – sonst
     ergeben die Konturen einen dunklen Fleck. x.lage = Zahl der neueren darüber, nur Anzeige. */
  function stapel(liste) {
    for (let i = liste.length - 1; i >= 0; i--) {
      const x = liste[i]; x.lage = 0; if (x.big !== 2) continue;
      const w = 4.2 * x.txt.length;
      for (let j = liste.length - 1; j > i; j--) { const y = liste[j]; if (y.big === 2 && y.lage < 2 && Math.abs(y.y - x.y) < 13 && Math.abs(y.x - x.x) < w + 4.2 * y.txt.length) x.lage++; }
    }
  }
  function drawTexts(c, t, gross) {   // gross = nur die großen Zahlen; sie kommen nach den eigenen Effekten, damit Feuer sie nicht überdeckt
    const S = SP.game.S; let row = 0; const re = SP.save.hand === 'links';
    c.globalCompositeOperation = 'source-over';
    c.textAlign = re ? 'right' : 'left'; c.font = '600 ' + type(11);
    if (!gross) for (let i = S.texts.length - 1; i >= 0 && row < 4; i--) {
      const x = S.texts[i];
      if (x.big !== 'fund') continue;
      c.globalAlpha = 0.85 * Math.min(1, x.life * 3); c.fillStyle = x.color; c.fillText(x.txt, re ? W - 12 : 12, V.H - V.beute - 20 - 14 * row++);
    }
    c.textAlign = 'center'; if (gross) stapel(S.texts);
    for (const x of S.texts) {
      if (x.big === 'fund' || !x.big === !!gross) continue;
      const a = Math.min(1, x.life * 3) * (x.big === 2 && x.lage ? 0.4 : 1); if (x.big === 2 && x.lage > 1) continue;
      c.fillStyle = x.color;
      if (x.big === 2) {   // Krit: springt auf und schrumpft, dunkle Kontur
        const k = 1 + 0.5 * Math.max(0, 1 - (t - x.t0) / 0.12);
        c.globalAlpha = 0.9 * a; c.font = '700 ' + type(13 * k);
        if (!x.lage) { c.lineWidth = 2.5; c.lineJoin = 'round'; c.strokeStyle = '#201400'; c.strokeText(x.txt, x.x, x.y); }
      } else { c.globalAlpha = (x.big ? 1 : 0.7) * a; c.font = (x.big ? '700 ' : '600 ') + type(x.big ? 14 : 9.5); }
      c.fillText(x.txt, x.x, x.y);
    }
    c.globalAlpha = 1;
  }

  function hull(c, t, m) {   // m = Größe, Vorgabe die des Flugs
    const S = SP.game.S, p = S.p;
    c.globalAlpha = p.skill === 'phase' ? 0.4 : p.touchT > 0 ? (SP.game.sys.calm() ? 0.65 : (t * SP.RAMM.blink | 0) % 2 ? 0.3 : 1) : p.inv > 0 && (t * 30 | 0) % 2 ? 0.5 : 1;   // Berührungsschutz blinkt langsam
    const aus = gfx.dunkel = p.aus > 0;   // Totalausfall: keine Flammen, der Rumpf liegt im Dunkeln
    if (p.rot) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); gfx.drawShip(c, S.shipId, 0, 0, m || KS, t, 0); c.restore(); }   // geschleudert (js/game/impact.js)
    else gfx.drawShip(c, S.shipId, p.x, p.y, m || KS, t, p.bank);
    c.globalAlpha = 1; gfx.dunkel = false;
    if (aus && !p.rot) {   // in der letzten halben Sekunde flackern die Lichter an, bei ruhiger Darstellung hellen sie gleichmäßig auf
      const rest = Math.min(1, p.aus / 0.5), ruhig = SP.game.sys.calm() || SP.save.blitze === false;
      c.globalAlpha = rest >= 1 ? 0.62 : ruhig ? 0.62 * rest : (p.aus * 12 | 0) % 2 ? 0.62 : 0.2;
      poly(c, SHAPES[S.shipId], p.x, p.y, (m || KS) * 1.05, 0); c.fillStyle = '#03040b'; c.fill(); c.globalAlpha = 1;
    }
  }
  /* Das eigene Schiff vor allen Effekten (SP.GLANZ): Licht über seinem Umriss wird abgedunkelt und es selbst noch einmal
     gezeichnet; der Bloom ist dort schwächer. Beim Auslösen einer Superwaffe darf es kurz überstrahlen. */
  function clearHull(c, t, m) {
    m = m || KS;
    const S = SP.game.S, p = S.p, L = gfx.leucht, Q = SP.GLANZ; let k = 1;
    for (const w of S.weapons) if (w.charge && w.tier > 1 && w.flashT > 0.22 - Q.super) k = Math.min(k, 1 - 0.75 * (w.flashT - 0.22 + Q.super) / Q.super);
    L.daempfen(p.x, p.y, 34 * m, Q.bloom * k);
    const s = SHAPES[S.shipId], z = m * 1.12;
    const cr = Math.cos(p.rot || 0) * z, sr = Math.sin(p.rot || 0) * z;
    const form = function (q) {
      q.globalAlpha = Q.schiff * k; q.beginPath(); q.moveTo(p.x + s[0] * cr - s[1] * sr, p.y + s[0] * sr + s[1] * cr);
      for (let i = 2; i < s.length; i += 2) q.lineTo(p.x + s[i] * cr - s[i + 1] * sr, p.y + s[i] * sr + s[i + 1] * cr);
      q.closePath(); q.fill();
    };
    c.globalCompositeOperation = 'source-over'; FX.glow(c, p.x, p.y, 20 * m, '#03040b', Q.hof * k);
    const fest = p.skill !== 'phase' && k === 1; if (fest) L.vorn();   // das halb durchsichtige Schiff läge sonst doppelt da
    if (p.skill !== 'phase') { c.fillStyle = '#03040b'; form(c); }
    hull(c, t, m); if (!fest) L.vorn();
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  }

  /* Roter Schein am Bildrand auf der Seite, von der ein Treffer kam (S.edge, js/game/impact.js): Leuchtscheiben, kein Verlauf */
  function drawEdge(c, S) {
    const q = S.edge, age = q ? S.t - q.t : 1;
    if (age >= 0.4) return;
    const k = q.a * (1 - age / 0.4) * (SP.game.sys.calm() ? 0.5 : 1), s = Math.min(W / 2 / Math.max(0.001, Math.abs(q.x)), V.H / 2 / Math.max(0.001, Math.abs(q.y)));
    const x = W / 2 + q.x * s, y = V.H / 2 + q.y * s, side = Math.abs(q.x) * s > W / 2 - 1, d = side ? V.H / 9 : W / 5;
    for (let i = -3; i <= 3; i++) FX.glow(c, x + (side ? 0 : i * d), y + (side ? i * d : 0), 78 - 7 * Math.abs(i), '#ff2038', 0.6 * k * (1 - Math.abs(i) / 4));
  }

  /* Dichtes Strahlenfeuer: Weiße Kerne (und fast weiße Waffenfarben) färben sich zum kräftigeren Farbton der Waffe hin,
     Regenbogenwaffen fächern ihre Kerne auf. Einzelne Strahlen behalten ihren weißen Kern. */
  const KERN = {}, satt = function (h) { const v = parseInt(h.slice(1), 16), r = v >> 16, g = v >> 8 & 255, b = v & 255, m = Math.max(r, g, b); return m ? 1 - Math.min(r, g, b) / m : 0; };
  function strahlfarben(bm, i, dicht, t) {
    const o = bm.farben || (bm.farben = [bm.color, bm.c2 || '#ffffff']), s = Math.round(dicht * 4), c3 = bm.c3 || o[1], key = o[0] + o[1] + c3 + s;   // die eigenen Farben: ein Strahl kann mehrere Bilder lang stehen
    if (!KERN[key]) {
      const a = satt(o[0]) >= satt(o[1]) ? o[0] : o[1], f = satt(a) < 0.4 && satt(c3) > satt(a) ? c3 : a, k = s / 4 * SP.GLANZ.kern, mix = gfx.art.mix;
      KERN[key] = [mix(o[0], f, k), mix(o[1], f, k)];
    }
    bm.color = KERN[key][0]; bm.c2 = bm.rb ? 'hsl(' + ((t * 200 + i * 47) % 360 | 0) + ',100%,62%)' : KERN[key][1];
  }
  /* Alle eigenen Strahlen; viele teilen sich das Licht der Mündungen und Einschläge. */
  function drawBeams(c, S, t) {
    let lagen = 0, i = 0; for (const bm of S.beams) lagen += bm.n || 1;
    const dicht = Math.max(0, Math.min(1, (lagen - 3) / 8)), bq = Math.min(1, SP.GLANZ.gesamt / S.beams.length);
    for (const bm of S.beams) { bm.mq = bq; if (dicht > 0 || bm.farben) strahlfarben(bm, i++, dicht, t); drawBeam(c, bm, t); }
  }

  /* Einblendung mit dunklem Saum: aus denselben Zeichenbildern, die Kontur müsste erst angelegt werden */
  function mitSaum(c, txt, x, y) {
    const f = c.fillStyle, a = c.globalAlpha; c.fillStyle = '#03040b'; c.globalAlpha = a * a * a;   // vier Lagen: verblasst schneller als die Schrift, sonst bliebe zuletzt nur Schwarz
    for (let i = 0; i < 4; i++) c.fillText(txt, x + (i & 1 ? 1.6 : -1.6), y + (i & 2 ? 1.6 : -1.6));
    c.fillStyle = f; c.globalAlpha = a; c.fillText(txt, x, y);
  }

  /* ---------- Rendering ---------- */
  let voll = 0;   // volle Bilder hintereinander, in denen der Vorrat gewartet hat
  function render() {
    const los = performance.now(); gfx.quality.umstellen();
    const S = SP.game.S;
    const p = S.p, t = S.t, c = gfx.leucht.stift(ctx);   // Zeichenstift der WebGL-Schicht, ohne WebGL ctx selbst
    const welt = gfx.welt.bild(S);   // Hintergrundwelt: in der Schicht unter allem, ohne WebGL auf eigener Leinwand unter dieser
    const wk = SP.game.sys.shakeK(), sa = Math.min(S.shake, 14) * 0.5 * wk, q = S.kick, ka = q && t - q.t < 0.4 ? q.a * wk * Math.exp(-11 * (t - q.t)) * Math.cos(42 * (t - q.t)) : 0;   // ka = Ruck in Stoßrichtung (js/game/impact.js)
    const be = SP.game.sys.beben(), sx = Math.sin(t * 61) * sa + (ka && q.x * ka) + be[0], sy = Math.cos(t * 53) * sa + (ka && q.y * ka) + be[1];   // weiche Schwingung statt Zittern
    V.sx = sx; V.sy = sy;   // samt dem Wackeln nach Treffern (js/game/moment.js)
    if (c === ctx || leer !== cv.width + 'x' + cv.height) {   // unter der Schicht bleibt die Leinwand leer und wird nicht neu gezeichnet
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.fillStyle = '#03040b'; if (welt && c === ctx) ctx.clearRect(0, 0, cv.width, cv.height); else ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.setTransform(V.scale, 0, 0, V.scale, sx * V.scale, sy * V.scale); leer = c === ctx ? '' : cv.width + 'x' + cv.height;
    }

    if (!welt) gfx.drawBg(c, t);   // einfache Kulisse für Missionen ohne eigene Welt (js/gfx/welt.js)
    gfx.drawTerrain(c);
    gfx.drawRails(c, S, t);    // Spuren der Railgun, unter allen Schiffen
    gfx.drawFelder(c, S, t);   // Brandflecken, Kristalle, Drähte und Prismen der Stoffe (js/gfx/stoffe.js)
    FX.drawBodies(c);          // Hüllen zerstörter Gegner (js/gfx/deaths.js), unter allem Lebenden
    gfx.drawEnemies(c, t);
    if (S.schl) gfx.dunkelheit(c, S, t);   // Schleichflug: Finsternis mit Lichtausschnitt (js/gfx/koloss.js)

    /* Spieler */
    if (!p.dead) {
      drawAim(c);
      drawCharge(c, t);
      gfx.drawStoffe(c, S, t);
      hull(c, t);
      for (const w of S.wings) {
        if (w === S.wings[0] && SP.gabeDa('ebenbild')) { gfx.drawShip(c, S.halter, w.x, w.y, 0.52 * KS, t, 0); continue; }   // Belohnung aus Mission 9 (js/model/gaben.js)
        poly(c, SHAPES.phantom, w.x, w.y, 0.5 * KS, 0); neon(c, p.aus > 0 ? '#4a5266' : S.ship.color, 1.5, p.aus > 0 ? 0.05 : 0.3);
      }
      c.globalAlpha = 1;
      if ((p.shield > 0 && !(p.aus > 0)) || p.skill === 'schild') {
        const big = p.skill === 'schild';
        c.strokeStyle = big ? '#ffffff' : '#6fd8ff'; c.lineWidth = big ? 3 : 1.5;
        c.globalAlpha = big ? 0.9 : 0.12 + 0.3 * (p.shield / S.maxShield) * (p.flash > 0 ? 2 : 0.6);
        c.beginPath(); c.arc(p.x, p.y, (big ? 30 + Math.sin(t * 20) * 2 : 24) * KS, 0, TAU); c.stroke(); c.globalAlpha = 1;
      }
      if (p.reflectT > 0 && !(p.aus > 0)) { // Reflexionsschild: rotierendes Sechseck, blinkt kurz vor Ablauf
        c.globalAlpha = p.reflectT < 2 ? 0.4 + 0.5 * Math.abs(Math.sin(t * 12)) : 0.9;
        c.strokeStyle = '#9dffea'; c.lineWidth = 2; c.beginPath();
        for (let i = 0; i <= 6; i++) { const a = t * 1.5 + i * TAU / 6; c.lineTo(p.x + Math.cos(a) * 30 * KS, p.y + Math.sin(a) * 30 * KS); }
        c.stroke(); c.globalAlpha = 1;
      }
    }

    gfx.drawSkill(c, S, t);   // laufende Schiffsfähigkeit (skills.js)
    FX.drawSmoke(c);   // Rauch: nicht additiv, über Gegnern und Spieler

    /* Münzen und Kristalle (Aussehen nach dem Wert des Objekts) */
    if (S.L.muenzrand) gfx.muenzrand(c, S, Math.max(KD, K.min.coin / V.cssScale / 2 / 6));   // vor gelbem Grund
    for (const m of S.coins) gfx.drawCoin(c, m.x, m.y, m.k, m.t * 3 + m.x, Math.max(KD, K.min.coin / V.cssScale / 2 / SP.COINS.kinds[m.k].r));

    /* Upgrade-Drops */
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const kd = Math.max(KD, K.min.drop / V.cssScale / 24);
    for (const u of S.pickups) {
      const wd = u.type === 'weapon';
      gfx.drawPickup(c, u, kd);   // Waffen als Raute, Upgrades als Sechseck mit ihrem Zeichen, beide in Gold gefasst (beute.js)
      if (wd) { c.fillStyle = '#ffffff'; c.font = '700 ' + type(12 * kd); c.fillText(u.w.lvl > 1 ? '+' + u.w.lvl : '+', u.x, u.y + 0.5); }
    }
    c.textBaseline = 'alphabetic';
    /* gesammelte Upgrades über dem Knopfblock, auf seiner Seite: Zeichen in der Farbe des Upgrades, dahinter die Anzahl */
    const rechts = SP.save.hand === 'links', ZB = 13, anz = function (key) { const n = key === 'reflekt' ? (p.reflectT > 0 ? Math.ceil(p.reflectT) + 's' : 0) : S.up[key]; return n ? '' + n : ''; }; let ux = 12;
    c.textAlign = 'left'; c.font = '700 ' + type(11);
    if (rechts) { let b = -9; for (const key in S.up) { const n = anz(key); if (n) b += ZB + c.measureText(n).width + 9; } ux = W - 12 - Math.max(0, b); }
    for (const key in S.up) {
      const n = anz(key);
      if (!n) continue;
      gfx.art.put(c, gfx.beuteBild(key, true), ux + 5.5, V.H - V.beute - 8, 0, 0.7, 0.7, 0);
      c.fillStyle = SP.PICKUPS[key].color; c.fillText(n, ux + ZB, V.H - V.beute - 4); ux += ZB + c.measureText(n).width + 9;
    }
    drawTexts(c, t);   // unter Schüssen und Gegnergeschossen: Zahlen verdecken nichts, was man treffen oder meiden muss

    /* Leuchtende Elemente additiv */
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    gfx.leucht.deckeln(true);
    gfx.leucht.start(c);   // ohne WebGL: Leuchtscheiben und Funken ab hier gesammelt (js/gfx/leucht.js)
    const mq = FX.muzzleShare(S.weapons, t);   // viele Mündungen teilen sich das Licht
    drawBeams(c, S, t);
    if (!p.dead) for (const w of S.weapons) if (w.mz > t) FX.drawMuzzle(c, w, p.x + w.mx * KS, p.y + w.my * KS, t, mq);   // Mündungsfeuer
    gfx.drawFronts(c, S, t);   // Stoßwellen (js/gfx/fronts.js)
    for (const b of S.pb) drawShot(c, b, t);
    FX.draw(c, S.eb.length, p.x, p.y);
    drawEdge(c, S);
    gfx.leucht.ende(c);
    FX.drawRings(c);
    gfx.leucht.deckeln(false);
    gfx.clearTargets(c, t);   // Gegner unter Beschuss bleiben erkennbar
    c.globalCompositeOperation = 'source-over'; gfx.drawAnsagen(c);   // Ansagen des Geländes über dem eigenen Feuer
    gfx.drawElements(c, S, t);   // Eis und Elektro an Gegnern, Lichtbögen
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    if (c === ctx && SP.save.bloom) { bloom(); ctx.setTransform(V.scale, 0, 0, V.scale, sx * V.scale, sy * V.scale); c.globalCompositeOperation = 'lighter'; }   // ohne WebGL schon hier: was folgt, überstrahlt er nicht
    if (p.dead) gfx.leucht.vorn(); else clearHull(c, t);   // ab hier liegt nichts Eigenes mehr über dem Schiff
    if (!p.dead) { c.globalCompositeOperation = 'source-over'; SP.game.sys.drawImpact(c, t); c.globalCompositeOperation = 'lighter'; }   // Betäubung, Festhalten, ausgefallene Waffe (js/game/impact.js): über dem eigenen Feuer
    gfx.drawEinschlaege(c, S);   // Gegnergeschosse zerplatzen am Schiff (einschlag.js)
    drawTexts(c, t, true);
    gfx.drawWelle(c);   // Boss: Ring, an dem die Gegnergeschosse zerspringen (bosswelle.js)
    gfx.drawEinfluege(c, S, t);
    gfx.drawRaketen(c, S, t);   // Raketen der Kernschmelze sind Gegner, aber so gefährlich wie Geschosse (kern.js)
    gfx.drawArmTells(c, t);   // Ankündigungen der Gegnerwaffen über allen Effekten
    /* Gegnergeschosse zuoberst und immer lesbar: Form und Farbe in enemy-shots.js */
    gfx.drawEnemyBeams(c, t);
    gfx.drawEnemyShots(c, t);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';

    c.textAlign = 'center';
    const b = S.banner, bf = b && '700 ' + (b.px || 24) + 'px system-ui, sans-serif';
    if (b && gfx.leucht.schriftBereit(bf, b.txt, 5)) {
      c.globalAlpha = Math.min(1, b.life * 2);
      c.fillStyle = b.warn ? gfx.art.mix('#ff5566', '#ffc0c6', Math.round(4 + 4 * Math.sin(t * 14)) / 8) : '#bfeaff';   // Warnung pulst zwischen Rot und Hell, nie ins Dunkle
      c.font = bf;
      mitSaum(c, b.txt, W / 2, V.H * (b.y || 0.36));
    }
    if (b && b.zwei && gfx.leucht.schriftBereit('700 19px system-ui, sans-serif', b.zwei, 5)) {   // zweite Zeile, z. B. Verstärkung; zweiF = eigene Farbe (Resistenz des Bosses)
      c.globalAlpha = Math.min(1, b.life * 2); c.fillStyle = b.zweiF || '#5dffb0'; c.font = '700 19px system-ui, sans-serif'; mitSaum(c, b.zwei, W / 2, V.H * (b.y || 0.36) + 30);
    }
    c.globalAlpha = 1;

    FX.drawFlash(c, cv.width, cv.height);   // Bildblitz
    gfx.leucht.fertig(null, SP.save.bloom);
    if (S.t > 0.2 && (performance.now() - los < 6 || ++voll > 3)) { voll = 0; gfx.vorrat.takt(1.5); }   // Zwischenbilder kommender Gegner vorbereiten (js/gfx/vorrat.js), in vollen Bildern nur jedes vierte Mal
  }
  /* Bloom ohne WebGL-Schicht: Szene in vier Schritten auf 1/16 verkleinern und die drei kleinen Stufen weich additiv zurücklegen (Anteile 0,5 / 0,5 / 0,45).
     Gesammelt wird von der kleinsten zur größeren Stufe; über das ganze Bild geht dadurch nur ein Zug statt drei, und die
     schrittweise Vergrößerung ist auch ohne teure Filterung glatt. */
  function bloom() {
    let src = cv;
    for (const b of bl) { b.x.globalCompositeOperation = 'copy'; b.x.globalAlpha = 1; b.x.drawImage(src, 0, 0, b.c.width, b.c.height); src = b.c; }
    const add = function (z, q, k, a) {   // z = z × k + q × a
      const x = z.x, w = z.c.width, h = z.c.height;
      x.globalCompositeOperation = 'destination-in'; x.globalAlpha = k; x.fillRect(0, 0, w, h);   // Deckung mitskalieren: die Leinwand ist durchsichtig
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; x.drawImage(q.c, 0, 0, w, h);
    };
    add(bl[2], bl[3], 0.5, 0.45); add(bl[1], bl[2], 0.5, 1);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1;
    ctx.drawImage(bl[1].c, 0, 0, cv.width, cv.height);
    ctx.globalCompositeOperation = 'source-over';
  }

  gfx.render = render; gfx.drawAim = drawAim; gfx.drawCharge = drawCharge; gfx.clearHull = clearHull; gfx.drawBeams = drawBeams;   // die vier braucht auch der Schießstand (js/game/range.js)
})();
