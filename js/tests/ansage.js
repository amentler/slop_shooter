/* Selbsttest der Ansagen von Bossen, Gegnern und Gelände (?selftest=1): Dauer je Angriff und Ausweichbarkeit.
   SP.ausweichProbe lässt das Schiff an einer Stelle stehen, schreibt alles Gefährliche mit und rechnet für jeden Treffer nach, ob
   das langsamste Schiff ihm entkommen wäre: Von der Ansage an vergehen REAKTION s, dann flieht es. Gerechnet wird rückwärtsfrei auf
   einem Raster: welche Stellen sind Bild für Bild noch erreichbar, ohne etwas zu berühren? Bleibt keine, war der Angriff unfair. */
(function () {
  'use strict';
  const SP = window.SP, HZ = 30, Z = 10, REAKTION = 0.25, ANLAUF = 0.1;   // Raster in px; ANLAUF: bis das Schiff volles Tempo hat (combat.js)
  const saat = function (n) { n >>>= 0; return function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; }; };

  /* o: { id Boss, f Lebensanteil, x, y Standort (y als Anteil der Höhe), sek, idx abweichende Stufe (Endlosmodus),
     tempo Faktor auf das Geschosstempo, hoch Feldhöhe; statt id auch name, mission (Index) und auf(sys, S, D), das den Angriff im ersten Bild stellt }.
     Ergebnis: { n geprüfte Treffer, zu: [Beschreibung der unentrinnbaren], min: { Art: kürzeste Ansage } } */
  SP.ausweichProbe = function (o) {
    const G = SP.game, sys = G.sys, V = SP.gfx.view, W = V.W, keep = SP.rng, bild = [], treffer = [], seen = new Set(), min = {}, v0 = SP.ENEMY_SHOT_SPEED, hv = V.H; SP.rng = saat(o.saat || 7); SP.ENEMY_SHOT_SPEED = v0 * (o.tempo || 1);
    const pop = sys.einschlag; sys.einschlag = function () {};   // Geschosse sollen hier durchfliegen, sonst fehlen sie im Bild des Treffers
    G.start(o.auf ? o.mission : SP.missionen().findIndex(function (l) { return l.boss === o.id; }));
    V.H = o.hoch || hv;   // erst nach dem Start: er misst das Fenster neu
    const D = G.dev(), S = D.S, R = S.ship.treff || 5; S.queue.length = 0; S.qi = 0; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; S.L = Object.assign({}, S.L, { druck: null });
    if (o.auf) o.auf(sys, S, D); else { S.L.boss = o.id; sys.spawnBoss(); }
    if (o.idx !== undefined) S.stufe = o.idx + 1; const e = S.boss, linien = [], quelle = [], spur = [], einflug = new Map(), koerper = [], px = o.x, py = Math.min(V.H - V.bot, V.H * o.y), geb = new Map(), sicht = new Map(), vorher = new Map(); let letzte = null;
    const kurz = function (k, v) { if (!(min[k] <= v)) min[k] = v; };
    for (let k = 0; k < o.sek * HZ; k++) {
      if (e) e.hp = e.maxhp * o.f; else S.enemies.forEach(function (g) { g.hp = g.maxhp; }); S.p.inv = 1; S.p.x = S.p.tx = px; S.p.y = S.p.ty = py; S.p.vx = S.p.vy = 0; S.p.keyMode = false; S.p.hull = S.st.hull;
      D.update(1 / HZ); if (S.p.dead || S.over) break;
      const L = [], t = k / HZ, sieh = function (q) { if (!geb.has(q)) geb.set(q, t); return geb.get(q); };   // Zeit, zu der es zuerst zu sehen war
      const linie = S.ebeams.filter(function (b) { return b.style === 'mark' && b.half < 2 && b.src && b.src.boss; })[0]; if (linie) letzte = { a: sieh(linie), rast: sieh(linie) + linie.warn * SP.ARMS.lock, t: t };
      if (!e) {   // Gegner: gemerkt werden alle Ziellinien (noch 1 s danach folgt die Kette) und die Stellen glühender Minen
        S.ebeams.forEach(function (b) { if (b.style !== 'mark') return; let l = linien.filter(function (q) { return q.b === b; })[0]; if (!l) linien.push(l = { b: b, a: sieh(b) }); l.x = b.x; l.y = b.y; l.w = b.a; l.t = t; });
        S.enemies.forEach(function (g) { if (g.def.fuse && !g.dead && g.def.fuse - g.t < sys.ansage(null, 1.1, 'voll') && quelle.indexOf(g) < 0) { sieh(g); quelle.push(g); } });
      }
      S.eb.forEach(function (b) {   // ein Schuss auf einer gezeigten Linie ist seit deren Beginn angesagt, jeder andere erst, wenn er fliegt
        if (!geb.has(b)) { geb.set(b, t);
          linien.forEach(function (l) { const c = Math.cos(l.w), s = Math.sin(l.w), u = b.x - l.x, z = b.y - l.y; if (t - l.t < 1 && u * c + z * s > -20 && Math.abs(z * c - u * s) < 12 && (b.vx * c + b.vy * s) > 0.97 * Math.hypot(b.vx, b.vy)) vorher.set(b, { a: l.a }); });
          quelle.forEach(function (g) { if (Math.hypot(b.x - g.x, b.y - g.y) < 25) vorher.set(b, { a: geb.get(g) }); });
          if (letzte && t - letzte.t < 0.1) vorher.set(b, letzte); else S.efronts.some(function (f) { if (Math.hypot(b.x - f.x, b.y - f.y) < 25) vorher.set(b, { a: sieh(f) }); return vorher.has(b); }); }   // Splitter aus der Mitte einer gezeigten Welle: wer sie sieht, hält Abstand
        const z = vorher.get(b); L.push({ k: 'k', q: b, x: b.x, y: b.y, r: b.r + R, a: z ? z.a : geb.get(b), rast: z && z.rast });
      });
      S.ebeams.forEach(function (b) {
        const a = sieh(b); if (!seen.has(b)) { seen.add(b); if (b.fire > 0) kurz(b.style, b.warn); else if (b.src && b.src.boss) kurz(b.half < 2 ? 'linie' : 'bahn', b.warn); }
        if (sys.beamHot(b)) L.push({ k: 'b', q: b, b: { x: b.x, y: b.y, a: b.a, len: b.len, half: b.half }, a: a, rast: a + b.warn * SP.ARMS.lock });
      });
      S.efronts.forEach(function (f) { const a = sieh(f); if (!seen.has(f)) { seen.add(f); kurz('front', f.warn); } if (f.t >= f.warn && f.out === 0) L.push({ k: 'f', q: f, f: { x: f.x, y: f.y, a: f.a, arc: f.arc, R: f.R }, r: f.r, v: f.sp / HZ, a: a, rast: a + f.warn * SP.ARMS.lock }); });
      S.enemies.forEach(function (g) { if (g.dead) return; (g.hits || [[0, 0, g.r]]).forEach(function (h) { L.push({ k: 'g', q: g, x: g.x + h[0], y: g.y + h[1], r: h[2] + R, a: ramm(g, sieh) }); }); });
      /* Körper ohne eigene Ansage, z. B. eine gewendete Drohne: gelten als gesehen, seit sie im Bild sind */
      S.enemies.forEach(function (g) { if (g.dead || g.boss || g.y < 0 || g.y > V.H) return; if (!sicht.has(g)) sicht.set(g, t); const r = g.r + R, dx = g.x - px, dy = g.y - py; if (dx * dx + dy * dy < r * r) koerper.push({ h: { a: sicht.get(g) }, bild: k }); });
      S.ter.forEach(function (b) {
        if (b.kind === 'glut' && b.t > SP.TERRAIN.glut.warn) L.push({ k: 'g', q: b, x: b.x, y: b.y, r: b.r + 3 });
        if (b.kind === 'biss') { if (!seen.has(b)) { seen.add(b); kurz('biss', b.warn); } if (b.t >= b.warn && b.t < b.warn + SP.TERRAIN.biss.dur) L.push({ k: 'z', q: b, y: b.y, a: t - b.t }); }
        if (b.kind === 'sturm') { if (!seen.has(b)) { seen.add(b); kurz('sturm', b.warn); } if (b.t >= b.warn && !b.dead) L.push({ k: 's', q: b, s: b.schild.map(function (s) { return [s.x, s.w / 2]; }), a: t - b.t }); }
        if (b.kind === 'tank') { b.l.forEach(function (g) { if (!g.dead && !g.zu) sieh(g); }); b.knall.forEach(function (q) { if (q.t < 1.5 / HZ) L.push({ k: 'g', q: q, x: q.x, y: q.y, r: SP.MECH.tank.radius, a: geb.get(q.e) }); }); }   // der Kreis ist zu sehen, seit der Tank im Bild ist
        const K = G.TER[b.kind]; if (K && K.gefahr) K.gefahr(b, sieh, R).forEach(function (h) { L.push(h); });   // eigene Körper eines Bosses (Ketten des Fenris)
        if (b.kind === 'spur') sieh(b); if (b.kind === 'einflug' && b.liste) { sieh(b); if (b.warn && !seen.has(b)) { seen.add(b); kurz('einflug', b.warn); } }
        if (b.kind === 'spur' && !seen.has(b)) { seen.add(b); kurz('spur', b.warn); }
      });
      bild.push(L);
      L.forEach(function (h) { if (h.a !== undefined && !h.q.zaehlt && trifft(h, px, py)) { h.q.zaehlt = 1; treffer.push({ h: h, bild: k }); } });
    }
    /* Körper, die nach einer Ansage durchstoßen: Stachel (Ziellinie), Welpe und Verfolger (Bahn) */
    function ramm(g, sieh) {
      if (g.def.ai === 'flug') { S.ter.forEach(function (b) { if (b.kind === 'einflug' && b.liste) b.liste.forEach(function (q) { einflug.set(q, b); }); }); return einflug.has(g.flug.q) ? geb.get(einflug.get(g.flug.q)) : undefined; }   // Einflug von der Seite: angesagt, seit die Marke am Rand steht
      if (g.def.ai === 'lance') { if (g.aimT) { const a = sieh(g); if (g.mode) return a; } }
      else if (g.def.ai === 'welpe') { if (g.satz) { const a = sieh(g.satz); if (g.satz.t >= g.satz.sek) return a; } }
      else if (g.host && g.type === 'platte') return sieh(g.host);   // Mauer: angesagt, seit ihr Körper im Gelände steht
      else if (g.def.ai === 'renner') { const b = S.ter.concat(spur).filter(function (q) { return q.kind === 'spur' && Math.abs(q.x - g.x) < 1; })[0]; if (b) { spur.push(b); return geb.get(b); } }
    }
    function trifft(h, x, y) {
      if (h.k === 'b') return sys.onBeam(h.b, x, y, R);
      if (h.k === 'z') return y > h.y + 6;
      if (h.k === 's') return !h.s.some(function (s) { return Math.abs(x - s[0]) <= s[1]; });
      const dx = x - (h.f ? h.f.x : h.x), dy = y - (h.f ? h.f.y : h.y), d2 = dx * dx + dy * dy;
      if (h.k === 'f') { const d = Math.sqrt(d2); return d - R <= h.r && d + R >= h.r - h.v && sys.inFront(h.f, x, y, R); }
      return d2 < h.r * h.r;
    }
    const nx = Math.floor((W - 28) / Z) + 1, y0 = 50, ny = Math.floor((V.H - V.bot - y0) / Z) + 1, oben = Math.max(0, Math.floor((V.H * 0.3 - y0) / Z));
    let v = 1e9; Object.keys(SP.SHIPS).forEach(function (s) { v = Math.min(v, SP.SHIPS[s].speed * 1.4); }); const schritt = v / HZ / Z;   // langsamstes Schiff ohne Ausbau, Tastentempo
    const zu = [], fertig = {};
    /* Entkommt das Schiff dem Treffer w, wenn es ab der Ansage zur Zeit a flieht? */
    function entkommt(w, a, rast) {
      let k = Math.ceil((Math.max(a + REAKTION, Math.min(rast || 0, w.bild / HZ)) + ANLAUF) * HZ), an = new Uint8Array(nx * ny), leer = false, rest = 0, x0 = Math.min(nx - 1, Math.round((px - 14) / Z)), x1 = x0, u0 = Math.min(ny - 1, Math.round((py - y0) / Z)), u1 = u0;
      const ende = Math.min(bild.length - 1, w.bild + Math.round(0.35 * HZ)); an[x0 + nx * u0] = 1;
      /* Liegt dort gerade ein Fass (oder sein Knall), das seit über 1 s zu sehen war, ist das Schiff ihm längst knapp ausgewichen: Es beginnt dicht daneben statt mitten darin */
      const fass = (bild[k] || []).filter(function (h) { const s = h.a !== undefined ? h.a : sicht.get(h.q); return h.k === 'g' && h.x !== undefined && !h.q.boss && s < k / HZ - 1 && trifft(h, px, py); })[0];
      if (fass) for (let j = oben; j < ny; j++) for (let i = 0; i < nx; i++) { const d = Math.hypot(14 + i * Z - fass.x, y0 + j * Z - fass.y); if (d < fass.r || d > fass.r + 2 * Z) continue; an[i + nx * j] = 1; x0 = Math.min(x0, i); x1 = Math.max(x1, i); u0 = Math.min(u0, j); u1 = Math.max(u1, j); }
      for (; k <= ende && !leer; k++) {
        rest += schritt;
        while (rest >= 1) {   // ein Rasterschritt, abwechselnd über Kanten und auch über Ecken: ungefähr ein Kreis
          rest--; const neu = an.slice(), ecke = k % 2; x0 = Math.max(0, x0 - 1); x1 = Math.min(nx - 1, x1 + 1); u0 = Math.max(oben, u0 - 1); u1 = Math.min(ny - 1, u1 + 1);
          for (let j = u0; j <= u1; j++) for (let i = x0; i <= x1; i++) {
            const c = i + nx * j; if (an[c]) continue; const l = i > 0, r = i < nx - 1, o1 = j > 0, u = j < ny - 1;
            if ((l && an[c - 1]) || (r && an[c + 1]) || (o1 && an[c - nx]) || (u && an[c + nx]) || (ecke && ((l && o1 && an[c - nx - 1]) || (r && o1 && an[c - nx + 1]) || (l && u && an[c + nx - 1]) || (r && u && an[c + nx + 1])))) neu[c] = 1;
          }
          an = neu;
        }
        leer = true;
        for (let j = u0; j <= u1; j++) for (let i = x0; i <= x1; i++) { const c = i + nx * j; if (!an[c]) continue; const x = 14 + i * Z, y = y0 + j * Z; if (bild[k].some(function (h) { return trifft(h, x, y); })) an[c] = 0; else leer = false; }
      }
      return !leer;
    }
    treffer.forEach(function (w) {
      const key = w.h.k + Math.round(w.h.a * HZ) + '_' + Math.round(w.bild / 3); if (fertig[key]) return; fertig[key] = 1;
      if (entkommt(w, w.h.a, w.h.rast)) return;
      /* Stand das Schiff bei der Ansage schon in einem früheren Angriff, muss es vor diesem geflohen sein: ab dessen Ansage rechnen. In einer Serie (Kronos' Pendelschlag)
         galt das auch für jenen: Glied um Glied zurück bis zum ersten Angriff, und von dort an muss es allen entkommen */
      const alle = treffer.concat(koerper), vor = [], davor = function (v) { alle.filter(function (u) { return u.bild <= v.bild && u.h.a < v.h.a && u.bild > (v.h.a - 0.2) * HZ && vor.indexOf(u) < 0; }).sort(function (u, z) { return z.h.a - u.h.a; }).forEach(function (u) { vor.push(u); }); };
      davor(w); for (let i = 0; i < vor.length && i < 12; i++) davor(vor[i]);
      if (!vor.some(function (u) { return entkommt(w, u.h.a, u.h.rast); })) zu.push((o.name || o.id + ' ' + o.f) + (o.hoch ? ' H' + o.hoch : '') + ' (' + px + ', ' + Math.round(py) + ') ' + { k: 'Geschoss', b: 'Strahl', g: 'Rammstoß', f: 'Welle', z: 'Biss', s: 'Sturm' }[w.h.k] + (w.h.q.style ? ' ' + w.h.q.style : '') + ' bei ' + (w.bild / HZ).toFixed(1) + ' s, angesagt ' + (w.bild / HZ - w.h.a).toFixed(2) + ' s vorher');
    });
    G.stop(); SP.rng = keep; SP.ENEMY_SHOT_SPEED = v0; V.H = hv; sys.einschlag = pop; return { n: treffer.length, zu: zu, min: min };
  };

  /* Feldhöhen (Breite 400): quer und quadratisch 600, Handys 360 × 560, 360 × 640, 390 × 844 und 412 × 915 (Obergrenze 860); gerechnet ohne die Bedienleiste
     des Browsers, die ein Feld auch dazwischen legen kann */
  const HOCH = [600, 622, 711, 780, 860];
  (SP.selftests = SP.selftests || []).push(function ansage(t) {
    const A = SP.ANSAGE, an = SP.game.sys.ansage, g = { type: 'goliath', boss: true, phase: 1 }, k = { type: 'kronos', boss: true, phase: 1 }, ks = function (ph) { return { type: 'kronos', boss: true, phase: ph }; };
    const nah = function (a, b) { return Math.abs(a - b) < 1e-9; };
    const S9 = SP.game.S; SP.game.S = null;
    t.ok('Z Ansagen: Signaturangriff 1,1 s dauert rund 0,7 s, bei Goliath 0,9 s, in jeder späteren Phase etwas weniger, nie unter der Grenze und nie länger als die Grundzeit',
      nah(an(k, 1.1, 'voll'), 1.1 * 0.65) && nah(an(g, 1.1, 'voll'), 0.88) && an(ks(3), 1.1, 'voll') < an(ks(2), 1.1, 'voll') && an(ks(5), 0.7, 'voll') === 0.55
      && an(ks(5), 0.5) === 0.35 && an(k, 0.3) === 0.3 && A.min.ziel >= 0.35 && A.min.voll >= 0.55 && nah(SP.game.sys.abstand(k, 3, 1), 2.65));
    SP.game.S = S9;
    SP.resetSave();
    { const G = SP.game, S = G.S; G.start(0); const m1 = an(g, 1.1, 'voll'); G.stop(); G.S = S; t.ok('Z Ansagen: Goliath kündigt in Mission 1 an wie überall', nah(m1, 0.88)); }
    let zu = [], n = 0; const min = {}, still = [];
    Object.keys(SP.BOSSES).forEach(function (id) {
      let m = 0;
      [1, 0.62, 0.45, 0.3, 0.12].forEach(function (f, i) {
        HOCH.forEach(function (h, u) {
          const j = (i + u) % 3, q = [[200, 1], [60, 1], [320, 0.8]][j], r = SP.ausweichProbe({ id: id, f: f, x: q[0], y: q[1], sek: 22, saat: 11 * i + u + 1, hoch: h, idx: j === 1 ? 9 : undefined, tempo: j ? 1.15 : 1 });   // auch mit der höchsten Stufe des Endlosmodus und mit 15 % schnelleren Geschossen
          m += r.n; zu = zu.concat(r.zu); Object.keys(r.min).forEach(function (a) { if (!(min[a] <= r.min[a])) min[a] = r.min[a]; });
        });
      });
      n += m; if (m < 20) still.push(id + ' ' + m);
    });
    SP.ansageBefund = { n: n, zu: zu, min: min };
    t.ok('Z jedem Bossangriff entkommt das langsamste Schiff mit 0,25 s Reaktionszeit, auch im Endlosmodus (' + n + ' Treffer nachgerechnet)' + (zu.length ? ': ' + zu.length + ' – ' + zu.slice(0, 6).join('; ') : '') + (still.length ? ' · zu wenig geprüft: ' + still.join(', ') : ''), !zu.length && !still.length);
    t.ok('Z kürzeste Ansagen: ' + Object.keys(min).map(function (a) { return a + ' ' + min[a].toFixed(2); }).join(', '), Object.keys(min).every(function (a) { return min[a] >= (a === 'linie' || a === 'bahn' ? A.min.ziel : a === 'beam' ? 0.5 : A.min.voll) - 1e-9; }));

    /* Alle übrigen Angriffe: jeder Waffenträger jeder Mission, die Gegner mit eigenem Angriff, der Druck und das Gelände */
    const faelle = [], fall = function (name, mission, auf, sek) { faelle.push({ name: 'M' + (mission + 1) + ' ' + name, mission: mission, auf: auf, sek: sek || 9 }); };
    const stell = function (typ, x, y, arm) { return function (sys, S, D) { const e = D.spawnEnemy(typ, x, y); if (arm) sys.arm(e, arm); }; };
    SP.LEVELS.forEach(function (L, i) { const c = SP.ARMS.carry[(L.kampf || L.stufe) - 1]; Object.keys(c).forEach(function (typ) { if (SP.ENEMIES[typ].solid !== 'turret') c[typ].slice(1).forEach(function (a) { fall(typ + ' ' + a, i, stell(typ, typ === 'querlaeufer' ? 40 : 200, 90, a)); }); }); });
    const M9 = SP.missionIdx('treibjagd'), M10 = SP.missionIdx('herzwerk'); [0, 2, M10].forEach(function (i) {
      fall('stachel', i, stell('stachel', 150, 40)); fall('mine', i, function (sys, S, D) { D.spawnEnemy('mine', 200, SP.gfx.view.H - 260); });   // auf jeder Höhe gleich weit über dem Schiff
      ['flanke', 'zange', 'jagd'].forEach(function (a) { fall(a, i ? i : 1, function (sys, S, D) { D.spawnEnemy('panzer', 200, 60); D.update(1 / 60); sys.druckStart[a](S.p); }, 6); });
      fall('koppler', i, function (sys, S, D) { D.spawnEnemy('koppler', 100, 420); D.spawnEnemy('koppler', 300, 420); }, 14);
    });
    fall('hetzer', M9, stell('hetzer', 40, 0)); fall('hetzer', M10, stell('hetzer', 360, 0)); fall('zahnling', M10, stell('zahnling', 200, 90)); fall('welpe', M9, stell('welpe', 200, 100), 14);
    fall('Verfolger', M9, function (sys) { sys.spur(200, 'jaeger'); }); fall('Biss', M9, function (sys) { sys.biss(0.32); }, 4);
    [0.05, 0.95].forEach(function (x) { fall('Verfolger am Rand', M9, function (sys) { sys.spur(26 + x * 348, 'drone'); }, 4); });
    SP.LEVELS.forEach(function (L, i) { SP.stagesOf(L).forEach(function (s) { (s.terrain || []).forEach(function (d) { if (d.kind === 'sturm') fall('Sturm', i, function () { SP.game.TER.sturm.start(d); }, 4); }); }); });
    /* Einflüge (js/data/einfluege.js): jede Bahn, das Schiff steht am Rand, an dem sie hereinkommen, oder mitten im Feld (das obere Drittel rechnet die Probe nicht) */
    const EF = SP.EINFLUG.bahn, einfall = function (name, i, d) { fall(name, i, function () { SP.game.TER.einflug.start(d); }, 7); faelle[faelle.length - 1].orte = d.bahn === 'heck' ? [[200, 1], [60, 0.85], [340, 0.7]] : [[30, Math.max(0.34, EF[d.bahn].hoch)], [370, Math.max(0.34, EF[d.bahn].hoch)], [200, 0.45], [120, 0.55]]; };
    Object.keys(EF).forEach(function (b) { if (!EF[b].von) ['l', 'b'].forEach(function (o) { einfall('Einflug ' + b + ' ' + o, 5, { bahn: b, typ: 'drone', n: 6, ort: o }); }); });   // Mission 6: kürzeste Marke, höchstes Tempo
    ['quer', 'schraeg', 'zange'].forEach(function (b) { einfall('Einflug ' + b, 0, { bahn: b, typ: 'drone', n: 6, ort: 'b' }); });
    ['schiff', 'rand', 'treppe'].forEach(function (o) { [1, 5].forEach(function (i) { einfall('Heck ' + o, i, { bahn: 'heck', typ: 'drone', n: 4, ort: o }); }); });
    /* Sondereinsatz „Der Schwarm“: Gegner 25 % schneller */
    const flott = SP.EINSAETZE.filter(function (e) { return e.karte.tempo > 1; })[0]; ['schiff', 'rand', 'treppe'].forEach(function (o) { einfall('Heck flott ' + o, flott.m, { bahn: 'heck', typ: 'drone', n: 4, ort: o }); const f = faelle[faelle.length - 1], auf = f.auf; f.auf = function (sys, S, D) { S.L.tempo = flott.karte.tempo; auf(sys, S, D); }; });
    fall('Mauer', 2, function (sys) { sys.baustein({ kind: 'mauer', stufe: 1 }); }, 19); fall('Mauer', 8, function (sys) { sys.baustein({ kind: 'mauer', stufe: 2 }); }, 22);
    fall('Tank', 2, function (sys) { sys.baustein({ kind: 'tank', stufe: 1, x: 0.5, liste: [[0, 0.5]] }); }, 16); fall('Tank', 9, function (sys) { sys.baustein({ kind: 'tank', stufe: 2, x: 0.5 }); }, 18);
    let zu2 = [], n2 = 0; const min2 = {}, stumm = {};
    faelle.forEach(function (o, k) {
      const gel = / (Sturm|Biss)/.test(o.name); let m = 0;
      (o.orte ? o.orte : gel ? [[200, 1], [14, 1], [386, 1], [100, 1], [300, 1]] : [[200, / welpe/.test(o.name) ? 0.6 : 1], [k % 2 ? 60 : 330, / welpe/.test(o.name) ? 0.55 : 0.85]]).forEach(function (q, j) {
        const r = SP.ausweichProbe({ name: o.name, mission: o.mission, auf: o.auf, x: q[0], y: q[1], sek: o.sek, saat: 5 * k + j + 1, hoch: HOCH[(k + 2 * j) % 5], tempo: j ? 1.15 : 1 });
        m += r.n; zu2 = zu2.concat(r.zu); Object.keys(r.min).forEach(function (a) { if (!(min2[a] <= r.min[a])) min2[a] = r.min[a]; });
      });
      n2 += m; const g = o.name.split(' ')[1]; stumm[g] = (stumm[g] || 0) + m;
    });
    const still2 = Object.keys(stumm).filter(function (g) { return !stumm[g]; });
    SP.ansageBefund2 = { n: n2, zu: zu2, min: min2, stumm: stumm };
    /* Ausnahmen, die hier niemand nachrechnet, und wo ihre Fairness stattdessen geprüft wird */
    const AUSNAHMEN = { wand: 'soll unausweichlich sein: die aufgeladene Welle öffnet rechtzeitig eine Lücke (mechwand)', schott: 'Durchflug mit dem langsamsten Schiff aus jeder Ecke (mechschott)' }, NAME = { mauer: 'Mauer', tank: 'Tank' };
    const offen = Object.keys(SP.MECH).filter(function (a) { return !AUSNAHMEN[a] && !(stumm[NAME[a]] > 0); }); t.ok('Z jeder Spielbaustein ist nachgerechnet oder eine benannte Ausnahme (' + Object.keys(AUSNAHMEN).join(', ') + ')' + (offen.length ? ': offen ' + offen.join(', ') : ''), !offen.length);
    t.ok('Z auch jedem anderen angesagten Angriff entkommt es: ' + faelle.length + ' Fälle, ' + n2 + ' Treffer nachgerechnet' + (zu2.length ? ': ' + zu2.length + ' – ' + zu2.slice(0, 8).join('; ') : '') + (still2.length ? ' · nie getroffen: ' + still2.join(', ') : ''), !zu2.length && !still2.length);
    t.ok('Z kürzeste Ansagen der Gegner und des Geländes: ' + Object.keys(min2).map(function (a) { return a + ' ' + min2[a].toFixed(2); }).join(', '), Object.keys(min2).every(function (a) { return min2[a] >= (a === 'linie' || a === 'bahn' ? A.min.ziel : a === 'front' || a === 'arc' || a === 'sturm' || a === 'biss' || a === 'spur' || a === 'einflug' ? A.min.voll : 0.35) - 1e-9; }));
    SP.game.start(0); const f0 = an(null, 1); SP.game.stop(); SP.game.start(2); const f2 = an(null, 1), f3 = an({ type: 'panzer' }, 1); SP.game.stop();
    t.ok('Z Gegner und Gelände: M1 und M2 höchstens 15 % kürzer, ab M3 rund 30 %', nah(f0, 0.85) && nah(f2, 0.7) && nah(f3, 0.7) && an(null, 0.4) === 0.35);

    /* Wächter: Aufladung und Zielschuss (Nyx hat seine eigenen Ansagen: js/tests/rivale.js) */
    const zeit = {}, gd = [];
    SP.LEVELS.forEach(function (L, i) { SP.stagesOf(L).forEach(function (s) { if (s.guard && s.guard.arm) gd.push([i, s.guard.type, s.guard.arm]); }); });
    gd.forEach(function (q) {
      const G = SP.game; G.start(q[0]); const D = G.dev(), S = D.S; S.queue.length = 0; S.terQ = []; S.weapons = []; S.bossSpawned = true;
      const e = G.sys.arm(D.spawnEnemy(q[1], 200, 120), q[2]); e.guard = true; let k = 0;
      for (let i = 0; i < 700; i++) { S.p.inv = 1; e.hp = e.maxhp; e.y = 120; const v = e.arm.k; D.update(1 / 60); if (e.arm.k > 0 && !S.over) { k++; } else if (v > 0) { zeit[e.arm.kind] = Math.max(zeit[e.arm.kind] || 0, k / 60); k = 0; } }
      G.stop();
    });
    t.ok('Z Wächter laden Aufladung und Zielschuss schneller, keine Ansage unter 0,2 s: ' + Object.keys(zeit).map(function (a) { return a + ' ' + zeit[a].toFixed(2); }).join(', '), Object.keys(zeit).length > 0 && Object.keys(zeit).every(function (a) { return zeit[a] >= 0.2 && zeit[a] <= SP.ARMS.tele[a] * (a === 'aim' || a === 'charge' ? 0.86 : 1) + 0.05; }));
    SP.resetSave();
  });
})();
