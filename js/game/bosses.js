/* Bosse: Auftritt, Bewegung, Angriffe und Phasen. Jeder Boss hat eine eigene Bauart: seine KI bewegt die Teile (Türme, Köpfe,
   Glieder, Beine, Blätter, Ringe), legt die Trefferflächen darauf (sys.setHits) und kündigt jeden Angriff an ihnen an;
   gezeichnet werden dieselben Werte in js/gfx/boss-art.js. Waffen: SP.ARMS.boss über js/game/enemy-weapons.js. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W;
  const TAU = Math.PI * 2, DOWN = Math.PI / 2;
  const rand = SP.util.rand;   // Zufall der Simulation (SP.rng)

  function spawnBoss() {
    const S = G.S;
    const id = S.L.boss || SP.missionVon(S.idx).boss, d = S.L.bossGeld ? Object.assign({}, SP.BOSSES[id], { credits: S.L.bossGeld }) : SP.BOSSES[id], hp = d.hp * (S.L.bossHp || 1);   // bossHp, bossGeld: Sondereinsätze (js/data/einsaetze.js) und Fassung 2 (js/data/umbau.js)
    const e = { type: id, def: d, boss: true, x: W / 2, y: -80, hp: hp, maxhp: hp, r: d.r * SP.SIZE.boss, R: d.r, z: SP.SIZE.boss, hit: d.hit, t: 0,
      burn: 0, burnT: 0, flash: 0, acc: 0, accT: 0, accCrit: false, rot: 0,
      phase: 1, a: 0, t1: 2, t2: 4, t3: 5, burst: 0, bt: 0 };
    if (S.endlos) sys.endlosBoss(e);   // Endlosmodus: Leben nach der Gefahr, Münzen = Abschlussanteil der Etappe (js/game/endlos.js)
    if (S.L.bossDmg) S.L = Object.assign({}, S.L, { dmgMul: S.L.dmgMul * S.L.bossDmg });   // langer Kampf: eigener Schadensfaktor, solange der Boss lebt
    S.enemies.push(e); S.boss = e; S.bossSpawned = true; if (!S.test) SP.bossMerken(id, 1);
    S.banner = { txt: 'WARNING · ' + d.name.toUpperCase(), life: 2.6, warn: true };
    SP.audio.play('bossWarn'); SP.audio.music('boss');
  }
  /* Der Boss erscheint, wenn alle Wellen und das Gelände durch sind und das Feld leer ist (spätestens 10 s nach der letzten Welle). */
  function bossCheck() {
    const S = G.S;
    if (!S.test && !S.bossSpawned && S.qi >= S.queue.length && !sys.terrainBusy()) {
      const lastT = S.queue.length ? S.queue[S.queue.length - 1].t : 0;
      const leer = S.enemies.every(function (e) { return e.def.rand; });   // Randgeschütze halten nichts auf
      if (leer || S.t > lastT + 10) { if (S.L.boss) spawnBoss(); else sys.stageCheck(leer); }   // ohne Boss: Ende der Etappe (stages.js)
    }
  }

  /* Maße der Teile (Türme, Köpfe, Glieder, Mündungen) stehen in Grundmaßen relativ zum Boss; im Spielfeld zählen sie mal Z. */
  const Z = SP.SIZE.boss;

  /* ---------- Gemeinsames ---------- */
  function burst(e, dt, gap, fn) { if (e.burst > 0) { e.bt -= dt; if (e.bt <= 0) { e.bt = gap; e.burst--; fn(e.burst); } } }
  /* Phase nach Lebensanteil (at = Schwellen, absteigend). Beim Wechsel: Feld räumen, kurze Pause, Ansage; an (bx, by) platzt etwas ab. */
  function phase(e, at, bx, by) {
    const S = G.S, f = e.hp / e.maxhp;
    let ph = 1; for (const a of at) if (f <= a) ph++;
    if (ph === e.phase) return false;
    FX.welle(e.x, e.y, e.def.color, S.eb);   // die Geschosse zerspringen am Ring (js/gfx/bosswelle.js)
    e.phase = ph; S.eb.length = 0; S.ebeams.length = S.efronts.length = 0; e.t1 = 1.4; e.t2 = 2; e.t3 = 2.5; e.burst = 0;
    FX.ring(e.x, e.y, 260, e.def.color, 0.7); S.shake = 10;
    FX.boom(e.x + (bx || 0) * Z, e.y + (by || 0) * Z, e.def.color, 3, 24); SP.audio.play('boomBig');
    S.banner = { txt: 'PHASE ' + ph, life: 1.5, warn: true };
    return true;
  }
  /* Einrichtung beim ersten Bild dieser Bossart (die Art kann im Selbsttest nachträglich wechseln). */
  function ready(e, init) { if (e.made !== e.type) { e.made = e.type; e.arms = SP.ARMS.boss[e.type].slice(1).map(sys.armOf); init(); } }
  const toP = function (x, y) { return sys.leadFrom(x, y, 170, 0.5); };   // mit halbem Vorhalt (SP.FOE)
  const ease = function (v, to, k) { return v + (to - v) * Math.min(1, k); };
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const an = sys.ansage, ab = sys.abstand;   // Dauer der Ankündigung und Abstand der Angriffe (js/game/ansage.js)

  /* Bewegung ohne Sprünge. enter: Einflug mit Tempo v bis zur Höhe to; danach zählt die Bahnzeit e.w ab 0 (nicht e.t, das schon
     im Einflug läuft). glide: der Boss folgt dem Bahnpunkt (tx, ty) wie an einer gedämpften Feder und behält dabei sein Tempo –
     Einflug, Phasenwechsel und jede Pause gehen so weich ineinander über. Bahnen nie direkt auf e.x schreiben. */
  function enter(e, dt, v, to) {
    if (e.arr) { e.w += dt; return false; }
    if (e.y < to) { e.y += v * dt; return true; }
    e.arr = 1; e.w = 0; e.gvx = 0; e.gvy = v; return false;
  }
  function glide(e, tx, ty, dt) {
    const k = 4, q = 1 / ((1 + k * dt) * (1 + k * dt));
    e.gvx = (e.gvx + k * k * dt * (tx - e.x)) * q; e.gvy = (e.gvy + k * k * dt * (ty - e.y)) * q;
    e.x += e.gvx * dt; e.y += e.gvy * dt;
  }
  /* Wert v höchstens um m zum Ziel hin */
  const toward = function (v, to, m) { return v + cap(to - v, -m, m); };

  /* Gang der Arachne: Wechselschritt aus zwei Vierergruppen (l.set), je Gruppe zwei Beine links und zwei rechts. Ein Fuß steht fest,
     bis der Leib zu weit weg ist; er hebt erst ab, wenn die andere Gruppe steht. In Ruhe rücken alle Füße auf ihre spiegelgleichen
     Plätze. e.heb = Vorderbeine gehoben (Ankündigung). Ohne Zufall. Liefert die Berührungsflächen
     der Beine: Schüsse gehen hindurch, das Schiff nicht. */
  const KH = [44, 40, 38, 40], KX = [13, 9, 9, 10];   // Kniehöhe über dem Boden und Abstand nach außen, je Beinpaar von vorn
  function stride(e, dt) {
    const vx = (e.x - e.lx) / dt, vy = (e.y - e.ly) / dt, still = vx * vx + vy * vy < 100, busy = [false, false]; e.lx = e.x; e.ly = e.y;
    for (const l of e.legs) if (l.go) busy[l.set] = true;
    for (const l of e.legs) {
      const gx = e.x + l.rx * Z + vx * 0.07, gy = e.y + l.ry * Z + vy * 0.07, dx = gx - l.fx, dy = gy - l.fy, d = Math.sqrt(dx * dx + dy * dy);
      if (!l.go && (d > 64 * Z || (d > (still ? 3 : 22) * Z && !busy[1 - l.set]))) { l.go = busy[l.set] = true; l.way = d; }
      l.up = toward(l.up, l.go ? Math.min(1, d / 14, 0.35 + l.way / 40) : 0, 9 * dt);
      if (!l.go) continue;
      const m = Math.min(d, Math.min(760, 90 + d * 20) * dt);
      if (d > 0.01) { l.fx += dx / d * m; l.fy += dy / d * m; }
      if (d - m < 2) l.go = false;
    }
    e.heb = toward(e.heb, e.aimK > 0 || e.spin > 0 || (e.hop && e.phase > 1) ? 1 : 0, 5 * dt);
    /* Haltung in Grundmaßen am Leib: Knie (kx, ky) und Kralle (tx, ty). Der Leib hängt zwischen den Knien: Das Knie liegt über der
       Mitte von Hüfte und Fuß; weit gestreckte Beine senken es. Gezeichnet in boss-art.js. */
    const limbs = [], heb = e.heb;
    for (const l of e.legs) {
      const k = l.k; let fx = (l.fx - e.x) / Z, fy = (l.fy - e.y) / Z - 13 * l.up;
      const far = Math.sqrt((fx - l.rx) * (fx - l.rx) + (fy - l.ry) * (fy - l.ry));
      let kx = l.hx + (fx - l.hx) * 0.45 + l.s * KX[k], ky = l.hy + (fy - l.hy) * 0.45 - KH[k] + Math.min(16, far * 0.25);
      if (k === 0 && heb > 0) {   // Drohgebärde: Vorderbeine heben sich, Krallen nach oben
        kx += (l.s * 38 - kx) * heb; ky += (44 - ky) * heb; fx += (l.s * 64 - fx) * heb; fy += (3 + 3 * Math.sin(e.t * 9) - fy) * heb;
      }
      l.kx = kx; l.ky = ky; l.tx = fx; l.ty = fy;
      if (!l.dead) limbs.push([l.hx + (kx - l.hx) * 0.65, l.hy + (ky - l.hy) * 0.65, 3], [kx, ky, 4], [kx + (fx - kx) * 0.33, ky + (fy - ky) * 0.33, 3], [kx + (fx - kx) * 0.66, ky + (fy - ky) * 0.66, 3], [fx, fy, 2.5]);
    }
    return limbs;
  }

  const bossAI = {
    /* Goliath – Festung: breit und träge. Die Doppeltürme schwenken mit, laden und schießen Salven; die Breitseite ist eine
       Geschosswand, deren Lücke man vorher an den dunklen Stückpforten sieht. Ab Phase 2 dazu die Kanone im Bug,
       in Phase 3 fehlt der linke Turm, der rechte feuert schneller. */
    goliath: function (e, dt) {
      ready(e, function () { e.tur = [0, 1].map(function () { return { a: DOWN, chg: 0, kick: 0, n: 0, nt: 0 }; }); e.ports = 0; e.main = 0; e.side = 0; e.t2 = 5; });
      sys.setHits(e, [[-90, 2, 24], [-58, 2, 28], [-24, 0, 28], [0, 6, 30], [24, 0, 28], [58, 2, 28], [90, 2, 24]]);
      if (enter(e, dt, 60, 126)) return;
      if (phase(e, [0.66, 0.33], e.hp / e.maxhp > 0.33 ? -86 : -58, 5)) { e.ports = e.main = 0; e.gap = undefined; e.mainOn = false; e.tur.forEach(function (q) { q.chg = 0; q.on = false; q.n = 0; }); }
      const ph = e.phase, T = e.def.turm, B = e.def.wand;
      e.tur[0].dead = ph > 2;
      glide(e, W / 2 + Math.sin(e.w * 0.42) * 74, 126, dt);
      e.t1 -= dt; e.t2 -= dt; e.t3 -= dt;
      if (e.t1 <= 0) {   // Turmsalve: Phase 1 abwechselnd, Phase 2 beide, Phase 3 nur noch rechts, dafür öfter
        e.t1 = ab(e, ph === 3 ? T.wut : T.takt, 0.6); e.side ^= 1;
        e.tur.forEach(function (q, i) { if (!q.dead && (ph !== 1 || i === e.side)) q.on = true; });
      }
      e.tur.forEach(function (q, i) {
        if (q.dead) { q.chg = 0; return; }
        const x = e.x + (i ? 58 : -58) * Z, y = e.y + 2 * Z;
        q.kick = Math.max(0, q.kick - 6 * dt);
        if (q.chg < 0.6 && !q.n) q.a = cap(sys.turn(q.a, T.vorhalt ? sys.leadFrom(x, y, T.tempo, T.vorhalt, true) : toP(x, y), 1.7 * dt), DOWN - 1.15, DOWN + 1.15);
        if (q.on) { q.chg += dt / an(e, 0.6); if (q.chg >= 1) { q.on = false; q.chg = 0; q.n = T.n + (ph === 3 ? 1 : 0); q.nt = 0; } }
        if (q.n > 0) { q.nt -= dt; if (q.nt <= 0) { q.nt = 0.16; q.n--; q.kick = 1; sys.salvo(e.arms[0].w, x + Math.cos(q.a) * 36 * Z, y + Math.sin(q.a) * 36 * Z, q.a, { n: T.breite + (q.n === 0 && ph > 1 ? 1 : 0), arc: 0.16 + 0.1 * ph, sp: T.tempo }); } }
      });
      if (e.t2 <= 0 && e.gap === undefined) { e.gap = Math.floor(SP.rng() * 9); e.ports = 0.001; }
      if (e.ports > 0) {   // Breitseite: Pforten glühen auf, Lücke = zwei dunkle Pforten
        e.bahnen = sys.neuling();   // in Mission 1 zeigen Lichtbahnen, wo die Geschosse fliegen (boss-art.js)
        e.ports += dt / an(e, 1.3, 'voll');
        if (e.ports >= 1) {
          for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++) {
            if (i === e.gap || i === e.gap + 1) continue;
            const k = i < 5 ? i - 5 : i - 4, off = (k < 0 ? -1 : 1) * (29 + (Math.abs(k) - 1) * 14);
            sys.eShot(e.x + off * Z, e.y + (26 - r * 16) * Z, DOWN - off * 0.0022, B.tempo, { color: '#ffb03d', look: 'schwer', dmg: B.dmg, hit: { push: 0.8 } });
          }
          for (const off of [-11, 11]) if (e.gap !== 4) sys.eShot(e.x + off * Z, e.y + 34 * Z, DOWN, B.tempo, { color: '#ffb03d', look: 'schwer', dmg: B.dmg, hit: { push: 0.8 } });
          e.ports = 0; e.gap = undefined; e.t2 = ph === 1 ? B.takt : B.wut; G.S.shake = Math.max(G.S.shake, 5);
        }
      }
      if (ph > 1 && e.t3 <= 0) { e.t3 = ab(e, ph === 3 ? 4.6 : 6, 0.8); e.mainOn = true; }
      if (e.mainOn) { e.main += dt / an(e, 0.8); if (e.main >= 1) { e.main = 0; e.mainOn = false; sys.salvo(e.arms[1].w, e.x, e.y + 38 * Z, toP(e.x, e.y + 38 * Z), { n: 1, r: 13, sp: 200, hit: { wk: 'goliathKanone', push: 1 } }); } }
    },

    /* Hydra – drei Köpfe an langen Hälsen, jeder mit eigener Waffe. Der feuernde Kopf zieht sich zurück und reißt das Maul auf;
       zum Biss stößt er eine vorher markierte Bahn entlang. Mit jeder Phase platzt ein Kopf, die übrigen werden schneller. */
    hydra: function (e, dt) {
      ready(e, function () {
        e.heads = [1, 0, 2].map(function (w, i) { return { x: (i - 1) * 60, y: 78, a: DOWN, open: 0, bow: 0, arm: e.arms[w].w, color: e.arms[w].w.color, st: 0, t: 0, n: 0 }; });
        e.next = 1; e.turnN = 0;
      });
      const H = e.heads, S = G.S;
      const pose = function () {
        const L = [[0, 0, 32], [0, -18, 20]];
        H.forEach(function (h, i) {
          if (h.dead) return;
          const bx = (i - 1) * 24, by = 14, mx = (bx + h.x) / 2 + h.bow, my = (by + h.y) / 2;
          [0.4, 0.7].forEach(function (u) { const v = 1 - u; L.push([v * v * bx + 2 * u * v * mx + u * u * h.x, v * v * by + 2 * u * v * my + u * u * h.y, 9]); });
          L.push([h.x, h.y, 17]);
        });
        sys.setHits(e, L);
      };
      const rest = function (h, i, k) {
        const px = (i - 1) * 64 + Math.sin(e.t * 1.7 + i * 2.1) * 16, py = (i === 1 ? 84 : 66) + Math.sin(e.t * 2.3 + i * 1.7) * 9;
        const m = 480 * dt; h.x += cap((px - h.x) * Math.min(1, k * dt), -m, m); h.y += cap((py - h.y) * Math.min(1, k * dt), -m, m); h.bow = toward(h.bow, (i - 1) * 16 + Math.sin(e.t * 2 + i) * 12, 90 * dt);
      };
      if (enter(e, dt, 70, 112)) { H.forEach(function (h, i) { rest(h, i, 5); }); pose(); return; }
      if (phase(e, [0.66, 0.33], (e.hp / e.maxhp > 0.33 ? H[0] : H[2]).x, 70)) H.forEach(function (h) { h.st = 0; h.n = 0; h.lane = null; });
      const ph = e.phase;
      H[0].dead = ph > 1; H[2].dead = ph > 2;
      glide(e, W / 2 + Math.sin(e.w * 0.62) * 82, 112 + Math.sin(e.w * 1.1) * 8, dt);
      e.t1 -= dt;
      if (e.t1 <= 0) {
        for (let k = 0; k < 3; k++) { e.next = (e.next + 1) % 3; if (!H[e.next].dead) break; }
        const h = H[e.next];
        if (!h.st && !h.dead) { e.turnN++; h.st = e.turnN % 3 === 0 ? 3 : 1; h.t = 0; if (ph === 3) h.arm = e.arms[e.turnN % 3].w; h.color = h.arm.color; }
        e.t1 = ab(e, [1.65, 1.5, 1.45][ph - 1], h.st === 3 ? 0.5 : 0.8);
      }
      const maul = an(e, 0.8), biss = an(e, 0.5);   // Aufreißen des Mauls, Ausholen zum Biss
      H.forEach(function (h, i) {
        if (h.dead) return;
        const hx = e.x + h.x * Z, hy = e.y + h.y * Z, aim = cap(toP(hx, hy), DOWN - 1.1, DOWN + 1.1);
        h.t += dt;
        if (h.st === 0) { rest(h, i, 5); h.a = sys.turn(h.a, aim, 2.4 * dt); h.open = Math.max(0, h.open - 4 * dt); }
        else if (h.st === 1) {   // zurückziehen, Maul auf
          if (h.arm === e.arms[0].w && h.t < 0.05 && !(h.kalt > e.t)) { h.kalt = e.t + 1; sys.eBeam({ style: 'mark', color: h.color, half: 1.2, warn: maul, fire: 0, hit: { wk: 'hydraAtem' }, src: e, at: function (b) { b.x = e.x + h.x * Z; b.y = e.y + h.y * Z; b.a = h.a; if (h.st !== 1) return false; } }); }   // sein Atem lähmt: Kristalle laufen die Bahn entlang
          h.x = ease(h.x, (i - 1) * 50 - Math.cos(h.a) * 18, 3.2 / maul * dt); h.y = ease(h.y, 44, 3.2 / maul * dt); h.open = Math.min(1, h.t / maul);
          if (h.t < maul * 0.62) h.a = sys.turn(h.a, aim, 3 * dt);
          if (h.t >= maul) { h.st = 2; h.t = 0; h.n = sys.armKind(h.arm) === 'flame' ? 12 : 3; h.nt = 0;
            if (sys.armKind(h.arm) === 'beam') { h.n = 0; sys.beams(e, h.arm, function () { return [e.x + (h.x + Math.cos(h.a) * 20) * Z, e.y + (h.y + Math.sin(h.a) * 20) * Z, h.a]; }, { beam: { warn: 0.5 } }); } }
        } else if (h.st === 2) {
          h.y = ease(h.y, 60, 6 * dt); h.nt -= dt;
          if (h.n > 0 && h.nt <= 0) { h.n--; const fl = sys.armKind(h.arm) === 'flame'; h.nt = fl ? 0.06 : 0.2; sys.salvo(h.arm, hx + Math.cos(h.a) * 22 * Z, hy + Math.sin(h.a) * 22 * Z, h.a, { n: fl ? 1 : 3, arc: fl ? 0 : 0.7, hit: h.arm === e.arms[0].w ? { wk: 'hydraAtem' } : undefined }); }
          if (h.n <= 0 && h.t > 0.7) { h.st = 0; h.t = 0; }
        } else {   // Biss: Bahn markieren, zustoßen, zurück
          const R = Math.min(330, V.H * 0.45);
          if (h.t < biss) {
            if (h.t < biss * 0.8 || !h.lane) h.a = sys.turn(h.a, aim, 3.5 * dt);
            if (!h.lane) h.lane = sys.eBeam({ style: 'mark', color: e.def.color, half: 17 * Z, warn: biss + 0.2, fire: 0, len: R, src: e, at: function (b) { b.x = e.x + h.x * Z; b.y = e.y + h.y * Z; b.a = h.a; if (h.t > biss) return false; } });
            h.open = Math.min(1, h.t / biss); h.y = ease(h.y, 40, 2 / biss * dt); h.bx = h.x; h.by = h.y;
          } else {
            const u = (h.t - biss) / 0.95, z = Math.min(1, Math.max(0, (u - 0.32) / 0.68)), k = u < 0.32 ? u / 0.32 : 1 - z * z * (3 - 2 * z);
            h.x = h.bx + Math.cos(h.a) * R / Z * k; h.y = h.by + Math.sin(h.a) * R / Z * k; h.open = toward(h.open, u < 0.3 ? 1 : 0, 10 * dt); h.bow = toward(h.bow, 14 * Math.sin(e.t * 9) * (1 - k), 90 * dt);
            if (u >= 1) { h.st = 0; h.t = 0; h.lane = null; }
          }
        }
      });
      if (ph > 1) { e.t3 -= dt; if (e.t3 <= 0) { e.t3 = 6; const q = H[0]; if (sys.countType('kamikaze') < 3) sys.spawnBrood('kamikaze', e.x + (q.dead ? -40 : 0) * Z, e.y + 30 * Z); } }
      pose();
    },

    /* Leviathan – schwimmt in Bögen; sein langer Leib versperrt den Raum. Leuchtorgane füllen sich vom Schwanz zum Maul: dann
       kommt ein Sonarring mit Lücke oder der Maulstrahl. Mit jeder Phase brechen Panzerglieder auf. */
    leviathan: function (e, dt) {
      const RR = [32, 31, 28, 24, 20, 15], D = 36 * Z;
      ready(e, function () { e.seg = RR.map(function (r, i) { return { X: e.x, Y: e.y - (i + 1) * D, x: 0, y: -(i + 1) * D, r: r, a: DOWN }; }); e.dir = DOWN; e.lit = -1; e.jaw = 0; e.st = 0; e.n = 0; e.u = e.t; });
      const S = G.S;
      const chain = function () {
        let px = e.x - Math.cos(e.dir) * 6 * Z, py = e.y - Math.sin(e.dir) * 6 * Z;
        e.seg.forEach(function (s, i) {
          s.Y -= 16 * dt; const dx = s.X - px, dy = s.Y - py, l = Math.sqrt(dx * dx + dy * dy) || 1, d = i ? D : D + 4 * Z;
          s.X = px + dx / l * d; s.Y = py + dy / l * d; s.a = Math.atan2(py - s.Y, px - s.X); s.x = (s.X - e.x) / Z; s.y = (s.Y - e.y) / Z; px = s.X; py = s.Y;
        });
        sys.setHits(e, [[Math.cos(e.dir) * 16, Math.sin(e.dir) * 16, 28], [0, -4, 33]].concat(e.seg.map(function (s) { return [s.x, s.y, s.r * 0.9]; })));
      };
      if (enter(e, dt, 62, 118)) { chain(); return; }
      if (!e.w) { e.u = 0; e.slow = 1; }
      if (phase(e, [0.66, 0.33], e.seg[2].x, e.seg[2].y)) { e.st = 0; e.lit = -1; }
      const ph = e.phase, tw = an(e, 0.6, 'voll');   // tw: Warnlinie des Maulstrahls
      e.slow = ease(e.slow, e.st === 2 ? 0.35 : 1, 3 * dt); e.u += dt * e.slow;   // beim Strahl wird er langsamer
      const x0 = e.x, tx = W / 2 + Math.sin(e.u * 0.62) * 128, ty = 165 + Math.sin(e.u * 1.24 - 1) * 58;
      glide(e, tx, ty, dt);
      const swim = DOWN - cap((e.x - x0) / dt / 80, -1, 1) * 0.75, aim = cap(toP(e.x, e.y), DOWN - 0.95, DOWN + 0.95);
      e.t1 -= dt; e.t2 -= dt; e.t3 -= dt;
      const mx = function () { return e.x + Math.cos(e.dir) * 46 * Z; }, my = function () { return e.y + Math.sin(e.dir) * 46 * Z; };
      if (e.st === 0) {
        e.dir = sys.turn(e.dir, swim, 1.3 * dt); e.jaw = Math.max(0, e.jaw - 3 * dt); e.lit = -1;
        if (e.t1 <= 0) { e.st = 1; e.lit = 0; e.n++; e.beam = ph > 1 && e.n % 2 === 0; }
      } else if (e.st === 1) {   // Licht läuft zum Maul
        e.lit += dt / (e.beam ? an(e, 0.7) : an(e, 0.8, 'voll')); e.jaw = Math.max(e.jaw - 3 * dt, 0, (e.lit - 0.55) / 0.45); e.dir = sys.turn(e.dir, aim, 1.5 * dt);
        if (e.lit >= 1) {
          if (e.beam) {   // Maulstrahl: Warnlinie, dann schwenkt er langsam zum Spieler
            e.st = 2; e.bt = 0; sys.beams(e, e.arms[0].w, function () { return [mx(), my(), e.dir]; }, { n: ph === 3 ? 3 : 1, sweep: true, beam: { warn: tw, fire: 1.3, half: 11, hit: { wk: 'leviathanStrahl' } } });
          } else {       // Sonar: Geschossring mit Lücke in der Nähe des Spielers
            const n = 26, g = toP(e.x, e.y) + rand(-0.55, 0.55);
            for (let r = 0; r < (ph === 3 ? 2 : 1); r++) for (let i = 0; i < n; i++) { const a = g + (i + 0.5) / n * TAU, q = Math.abs(sys.wrapA(a - g - r * 0.35)); if (q > 0.3) sys.eShot(mx(), my() - r * 12, a, 178 - r * 34, { color: '#8ffaff', look: 'ring' }); }
            FX.ring(mx(), my(), 70, '#8ffaff', 0.5); e.st = 0; e.t1 = [2.0, 1.7, 1.6][ph - 1];
          }
        }
      } else { e.bt += dt; e.jaw = 1; e.lit = 1; e.dir = sys.turn(e.dir, aim, (e.bt < tw + 0.2 ? 0.9 : 0.24) * dt); if (e.bt > tw + 1.55) { e.st = 0; e.t1 = 1.3; } }
      if (e.t2 <= 0 && e.st < 2) { e.t2 = ph === 1 ? 2.6 : 3.1; e.burst = 4; e.bt = 0; }   // Seitenorgane speien Plasmakugeln
      if (e.st < 2) burst(e, dt, 0.16, function (k) { const s = e.seg[k % 2], x = s.X, y = s.Y; if (y > 10) sys.salvo(e.arms[1].w, x, y, toP(x, y), { n: 1 }); });
      if (ph === 3 && e.t3 <= 0) { e.t3 = 5.5; if (sys.countType('drone') < 5) [2, 4].forEach(function (i) { const s = e.seg[i]; sys.spawnBrood('drone', sys.clampX(s.X, 20), Math.max(10, s.Y)); }); }
      chain();
    },

    /* Arachne – klein, huscht ruckweise auf acht Beinen (vier je Seite, spiegelgleich; treffbar sind Vorder- und Hinterleib, die Beine berühren nur das Schiff). Sie setzt Netzknoten; die Fäden dazwischen sind erst gestrichelt, dann
       glühend. Ein zerschossener Knoten löst seine Fäden. Von oben zielt sie mit dem Scharfschützengewehr (Ziellinie). */
    arachne: function (e, dt) {
      ready(e, function () {
        e.legs = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) {   // k: 0, 1 nach vorn (zum Spieler), 2, 3 nach hinten; hx, hy = Hüfte, rx, ry = Platz des Fußes
          const s = i < 4 ? -1 : 1, k = i % 4, rx = s * [42, 80, 92, 76][k], ry = [84, 52, -6, -52][k];
          return { s: s, k: k, set: (k + (s > 0 ? 1 : 0)) % 2, hx: s * [8, 13, 13, 9][k], hy: [19, 13, 5, -2][k], rx: rx, ry: ry, fx: e.x + rx * Z, fy: e.y + ry * Z, up: 0 };
        });
        e.heb = 0; e.lx = e.x; e.ly = e.y;
        e.tx = e.x; e.ty = 145; e.dash = 1.2; e.aimK = 0; e.spin = 0; e.t1 = 1.5; e.t2 = 3; e.t3 = 1.2;
      });
      const S = G.S;
      sys.setHits(e, [[0, 12, 17], [0, -20, 27], [0, -44, 19]], stride(e, dt));
      if (enter(e, dt, 70, 142)) return;
      if (!e.w) e.run = 70;
      if (phase(e, [0.66, 0.33], 0, -30)) { e.aimK = 0; e.spin = 0; }
      const ph = e.phase;
      e.legs.forEach(function (l) { l.dead = (ph > 1 && l.s < 0 && l.k === 3) || (ph > 1 && l.s > 0 && l.k === 1) || (ph > 2 && ((l.s < 0 && l.k === 1) || (l.s > 0 && l.k === 3))); });
      e.t1 -= dt; e.t2 -= dt; e.t3 -= dt; e.dash -= dt;
      if (e.dash <= 0 && e.aimK <= 0) {   // Sprung an einen neuen Platz
        e.dash = [1.7, 1.45, 1.3][ph - 1]; let nx = rand(74, W - 74); if (Math.abs(nx - e.x) < 70) nx = e.x < W / 2 ? e.x + 110 : e.x - 110;
        e.tx = nx; e.ty = rand(135, 195); e.hop = true; e.run = 0;
      }
      e.run = Math.min(420, e.run + 2400 * dt);   // Anlauf, vor dem Ziel wieder langsamer
      const v = 420, dx = e.tx - e.x, dy = e.ty - e.y, l = Math.sqrt(dx * dx + dy * dy);
      if (l > 1) { const s = Math.min(l, Math.min(e.run, v * Math.min(1, 0.06 + l / 70)) * dt); e.x += dx / l * s; e.y += dy / l * s; }
      else if (e.hop) { e.hop = false; if (ph > 1) { e.t1 = Math.max(e.t1, 0.4); for (let i = 0; i < 6; i++) sys.eShot(e.x, e.y + 24 * Z, DOWN + (i - 2.5) * 0.3, 180, { color: '#ffd27a', look: 'tropfen' }); } }   // der Zielschuss wartet, bis der Fächer aufgeht: Sonst sperrt dieser in der Ecke den Fluchtweg
      if (e.t3 <= 0) {   // Netz: Hinterleib glüht, dann fliegen die Knoten auf ihre Plätze
        e.spin += dt / an(e, 0.7);
        if (e.spin >= 1) {
          e.spin = 0; e.t3 = [6.2, 5.6, 5.2][ph - 1];
          const n = ph === 1 ? 3 : 4, y = rand(V.H * 0.42, V.H * 0.6), left = SP.rng() < 0.5, dir = rand(-0.5, 0.5), kn = [];
          for (let i = 0; i < n; i++) { const o = sys.spawnBrood('knoten', e.x, e.y - 40 * Z); o.tx = left ? 26 + i * 84 : W - 26 - i * 84; o.ty = y + (i % 2 ? 40 : -20) + i * 40 * dir; kn.push(o); }
          for (let i = 1; i < n; i++) thread(kn[i - 1], kn[i], e);
        }
      }
      if (e.t1 <= 0 && e.aimK <= 0 && !e.hop) {   // Scharfschuss: Ziellinie folgt, rastet ein, Schuss
        const beam = ph === 3 && (e.shots = (e.shots || 0) + 1) % 2 === 0;
        e.aimK = 0.001; e.aA = toP(e.x, e.y + 30 * Z); e.kindB = beam; e.aimT = an(e, 0.7, beam ? 'voll' : 'ziel');
        if (beam) sys.beams(e, e.arms[1].w, function () { return [e.x, e.y + 30 * Z, e.aA]; }, { n: 1, beam: { warn: e.aimT, fire: 0.6 } });
        else sys.eBeam({ style: 'mark', color: e.arms[0].w.color, half: 1.2, warn: e.aimT, fire: 0, hit: { wk: 'arachneSchuss' }, src: e, at: function (b) { b.x = e.x; b.y = e.y + 30 * Z; b.a = e.aA; } });
      }
      if (e.aimK > 0) {
        e.aimK += dt / e.aimT; e.dash = Math.max(e.dash, 0.35);
        if (e.aimK < 0.66) e.aA = sys.turn(e.aA, toP(e.x, e.y + 30 * Z), 2.2 * dt);
        if (e.aimK >= 1) { if (!e.kindB) sys.salvo(e.arms[0].w, e.x + Math.cos(e.aA) * 20 * Z, e.y + (30 + Math.sin(e.aA) * 20) * Z, e.aA, { n: 1, r: 8, sp: 330, hit: { wk: 'arachneSchuss' } }); if (e.kindB) e.dash = Math.max(e.dash, 0.65); e.aimK = 0; e.t1 = [1.5, 1.3, 1.1][ph - 1]; }   // solange der Strahl brennt, bleibt sie stehen: sonst risse sie ihn aus der angekündigten Bahn
      }
    },

    /* Matriarchin – Blütenkelch. Zu ist sie unverwundbar und lässt Brut und einen Vorhang aus Tropfen los; offen drehen sich
       Geschossarme aus dem Kelch, dazu Feuerstöße und Suchschwärme. Sie verliert Blätter (6 → 4 → 2) und kann am Ende nicht mehr schließen. */
    matriarchin: function (e, dt) {
      ready(e, function () { e.petals = [1, 1, 1, 1, 1, 1]; e.open = 0; e.pr = 0; e.cyc = 0; e.main = 0; e.prv = 0.4; });
      const pose = function () {
        const o = e.open, L = [[0, 0, 24 + 6 * (1 - o)]], R = 20 + 38 * o;
        for (let i = 0; i < 6; i++) if (e.petals[i]) { const a = e.pr + i * TAU / 6; L.push([Math.cos(a) * R, Math.sin(a) * R, 19]); if (o > 0.5) L.push([Math.cos(a) * (R + 22), Math.sin(a) * (R + 22), 11]); }
        sys.setHits(e, L);
      };
      e.prv = ease(e.prv, (0.28 + 0.12 * e.phase) * (e.flip ? -1 : 1), 3 * dt); e.pr += e.prv * dt;
      if (enter(e, dt, 55, 150)) { e.block = true; pose(); return; }
      if (!e.w) { e.block = false; e.cyc = 0; }
      if (phase(e, [0.6, 0.27], 40, 30)) { e.main = 0; e.nFire = 0; }
      const ph = e.phase, S = G.S;
      if (ph > 1) e.petals[1] = e.petals[4] = 0; if (ph > 2) e.petals[0] = e.petals[3] = 0;
      glide(e, W / 2 + Math.sin(e.w * 0.45) * 78, 150, dt);
      e.cyc += dt; e.t1 -= dt; e.t2 -= dt; e.t3 -= dt;
      const c = e.cyc % 10.5, shut = ph < 3 && c > 7;
      e.open = ease(e.open, shut ? 0 : 1, 3.2 * dt);
      const bl = shut && e.open < 0.35;
      if (bl !== e.block) {
        e.block = bl; FX.ring(e.x, e.y, 120, bl ? '#ffffff' : e.def.color, 0.5);
        if (bl) { e.t1 = 0.7; e.flip = !e.flip; if (sys.countType('drone') < 9) for (let i = 0; i < 4; i++) { const a = 0.5 + i * 0.7; sys.spawnBrood('drone', sys.clampX(e.x + Math.cos(a) * 60 * Z, 16), e.y + Math.sin(a) * 40 * Z); } }
      }
      if (shut) {
        e.main = 0; e.nFire = 0;
        if (bl && e.t1 <= 0) { e.t1 = 1.25; e.sw = !e.sw; for (let i = 0; i < 8; i++) sys.eShot(e.x, e.y + 34 * Z, DOWN + (i - 3.5) * 0.27 + (e.sw ? 0.07 : -0.07), 150, { color: '#ffb0ea', look: 'tropfen' }); }
      } else if (e.open > 0.8) {
        if (e.t1 <= 0) {   // Spiralarme treten zwischen den Blättern aus
          e.t1 = ph === 3 ? 0.2 : 0.26; const n = ph === 1 ? 2 : 3; e.a += 0.21 * (e.flip ? -1 : 1);
          for (let i = 0; i < n; i++) sys.eShot(e.x + Math.cos(e.a + i / n * TAU) * 24 * Z, e.y + Math.sin(e.a + i / n * TAU) * 24 * Z, e.a + i / n * TAU, 160, { color: i % 2 ? '#b48aff' : '#ff8ae0', look: 'tropfen' });
        }
        if (e.t2 <= 0 && !e.main && !(e.nFire > 0)) { e.main = 0.001; e.nn = (e.nn || 0) + 1; e.fa = toP(e.x, e.y); }
        if (e.main > 0) {   // Kelch lädt weiß auf: Feuersturm oder Suchschwarm
          e.main += dt / an(e, 0.65); if (e.main < 0.65) e.fa = sys.turn(e.fa, toP(e.x, e.y), 3 * dt);
          if (e.main >= 1) { e.main = 0; e.t2 = ph === 3 ? 2.2 : 2.8; if (ph > 1 && e.nn % 2 === 0) sys.salvo(e.arms[1].w, e.x, e.y + 20 * Z, DOWN, { n: 5, arc: 1.9, sp: 140, r: 6, hit: { wk: 'matriarchinSchwarm' } }); else { e.nFire = 16; e.nt = 0; } }
        }
        if (e.nFire > 0) { e.nt -= dt; if (e.nt <= 0) { e.nt = 0.05; e.nFire--; sys.salvo(e.arms[0].w, e.x + Math.cos(e.fa) * 26 * Z, e.y + Math.sin(e.fa) * 26 * Z, e.fa, { n: 3, arc: 0.75, sp: 260 }); } }
      }
      if (ph === 3 && e.t3 <= 0) { e.t3 = 5; if (sys.countType('scherbe') < 6) for (let s = -1; s <= 1; s += 2) { const o = sys.spawnBrood('scherbe', e.x + s * 40 * Z, e.y + 10); o.vx = s * 110; } }
      pose();
    },

    /* Erebos – schwarzer Kern in drei gegenläufigen, gebrochenen Ringen. Treffer gehen durch die Lücken zum Kern oder treffen
       die Ringe. Vor der Sonnenlanze richten sich alle Lücken auf den Spieler aus. Je Phase brechen Ringbögen weg:
       1 Lanze + Kristallfächer + gezielte Paare · 2 Geschossarme aus den Lücken + Stacheln · 3 Wände mit wandernder Lücke + Lanze · 4 alles schneller, Nova, Stachel von beiden Seiten.
       Je Angriff genau eine Lanze, immer aus dem Kern: ein zweiter Strahl von anderswo wirkt wie ein Fehler (js/tests/strahlen.js). */
    erebos: function (e, dt) {
      const RR = [42, 61, 81], RW = [10, 11, 13];
      ready(e, function () { e.ra = [0.4, 1.9, 0]; e.rv = [0, 0, 0]; e.rings = [2, 2, 2]; e.align = 0; e.sp = 0; });
      const pose = function () {
        const L = [[0, 0, 23]];
        for (let i = 0; i < 3; i++) for (let k = 0; k < e.rings[i]; k++) { const n = i + 4; for (let q = 0; q < n; q++) { const a = e.ra[i] + k * Math.PI + ((q + 0.5) / n - 0.5) * 2.1; L.push([Math.cos(a) * RR[i], Math.sin(a) * RR[i], RW[i] * 0.62 + 1]); } }
        sys.setHits(e, L);
      };
      const turnRing = function (i, v) { e.rv[i] = ease(e.rv[i], v, 14 * dt); e.ra[i] += e.rv[i] * dt; };   // Ringe haben Schwung
      const spin = function (k) { const v = [0.95, -0.65, 0.42]; for (let i = 0; i < 3; i++) turnRing(i, v[i] * k * (1 + 0.15 * e.phase)); };
      if (enter(e, dt, 55, 158)) { spin(1); pose(); return; }
      if (phase(e, [0.75, 0.5, 0.25], 60, -30)) { e.align = 0; e.lance = 0; e.sp = 0; }
      sys.korona(e);   // js/game/korona.js
      const ph = e.phase;
      e.rings = [[2, 2, 2], [2, 2, 1], [2, 1, 0], [1, 0, 0]][ph - 1];
      glide(e, W / 2 + Math.sin(e.w * 0.42) * 85, 158, dt);
      e.t1 -= dt; e.t2 -= dt; e.t3 -= dt;
      const shoot = function () {   // Ausrichten und Lanze
        e.align = 0.001; e.lance = 1; e.lt = an(e, 0.7, 'voll'); e.la = toP(e.x, e.y);
        sys.beams(e, e.arms[0].w, function () { return [e.x + Math.cos(e.la) * 24 * Z, e.y + Math.sin(e.la) * 24 * Z, e.la]; }, { n: 1, beam: { warn: e.lt, fire: 0.6, half: 12, dmg: 28, hit: { wk: 'erebosLanze' } } });
      };
      if (e.lance) {
        e.align += dt / e.lt;
        if (e.align < 0.6) e.la = sys.turn(e.la, toP(e.x, e.y), 1.6 * dt);
        for (let i = 0; i < 3; i++) { let d = sys.wrapA(e.la - DOWN - e.ra[i]); if (d > DOWN) d -= Math.PI; if (d < -DOWN) d += Math.PI; turnRing(i, cap(d * 6, -3.4, 3.4)); }   // Lücken liegen bei ± 90° zur Ringlage
        if (e.align >= 1 + 0.63 / e.lt) { e.lance = 0; e.align = 0; }
      } else spin(ph === 2 ? 1.25 : 1);
      if (ph === 1) {
        if (e.t3 <= 0) { e.t3 = ab(e, 3.4, 0.7, 'voll'); shoot(); }
        if (e.t1 <= 0) { e.t1 = 1.9; for (let i = 0; i < 7; i++) sys.eShot(e.x, e.y + 34 * Z, DOWN + (i - 3) * 0.27, 170, { color: '#ff7a6a', look: 'schwer' }); }
        if (e.t2 <= 0) { e.t2 = 2.3; const a = toP(e.x, e.y + 34 * Z); for (let s = -1; s <= 1; s += 2) sys.eShot(e.x + s * 30 * Z, e.y + 24 * Z, a + s * 0.1, 230, { color: '#ff7a6a', look: 'schwer', hit: { push: 0.6 } }); }
      } else if (ph === 2) {
        e.sp += dt; if (e.sp > 4.1) e.sp = 0;
        if (e.sp < 3 && e.t1 <= 0) { e.t1 = 0.15; for (let i = 0; i < 2; i++) for (let s = -1; s <= 1; s += 2) { const a = e.ra[i] + s * DOWN; sys.eShot(e.x + Math.cos(a) * 30 * Z, e.y + Math.sin(a) * 30 * Z, a, i ? 195 : 175, { color: i ? '#ffb03d' : '#ff5a4d', look: 'schwer' }); } }
        if (e.t3 <= 0) { e.t3 = 6.5; if (sys.countType('stachel') < 3) { sys.spawnBrood('stachel', W * 0.25); sys.spawnBrood('stachel', W * 0.75); } }
      } else if (ph === 3) {
        if (e.t1 <= 0) { e.t1 = 1.65; e.gx = sys.clampX((e.gx || W / 2) + rand(-105, 105), 56); for (let x = 12; x < W; x += 25) if (Math.abs(x - e.gx) > 46) sys.eShot(x, -8, DOWN, 162, { color: '#ffb03d', look: 'schwer' }); }
        if (e.t3 <= 0) { e.t3 = ab(e, 3.7, 0.7, 'voll'); shoot(); }
      } else {
        if (e.t3 <= 0) { e.t3 = ab(e, 2.8, 0.7, 'voll'); shoot(); }
        if (e.t1 <= 0 && (e.nova = (e.nova || 0) + 1) % 3 === 0) {   // jede dritte Nova ist eine Schockwelle rundum: angekündigt, reicht nicht bis zum unteren Rand
          e.t1 = ab(e, 2.7, 1.4, 'voll'); sys.eFront({ w: e.arms[2].w, src: e, x: e.x, y: e.y, arc: TAU, R: 330, warn: an(e, 1.4, 'voll'), sp: 340, dmg: 26, tier: 1, hit: { wk: 'erebosNova' }, at: function (f) { f.x = e.x; f.y = e.y; } });
        }
        if (e.t1 <= 0) { e.t1 = 2; e.a += TAU / 28; sys.salvo(e.arms[1].w, e.x, e.y, e.a, { n: 14, arc: TAU * 13 / 14, sp: 120, r: 5 }); }
        e.t4 = (e.t4 === undefined ? 3 : e.t4) - dt; if (e.t4 <= 0) { e.t4 = 7; if (sys.countType('stachel') < 3) for (let s = -1; s <= 1; s += 2) sys.spawnBrood('stachel', W / 2 + s * W * 0.32); }
        if (e.t2 <= 0) { e.t2 = 1.2; sys.eShot(e.x, e.y + 34 * Z, toP(e.x, e.y + 34 * Z), 280, { color: '#ffb03d', dmg: 26, r: 6.5, hit: { push: 0.9 } }); }
      }
      pose();
    }
  };
  /* Faden zwischen zwei Netzknoten: erst gestrichelt (Grundzeit 1,4 s), dann heiß, bis ein Knoten fällt oder vergeht. */
  function thread(a, b, src) {
    sys.eBeam({ style: 'thread', color: SP.BOSSES.arachne.color, half: 3, warn: an(src, 1.4, 'voll'), fire: 9, dmg: 11, hit: { root: 0.6 }, src: src, at: function (l) {
      if (a.dead || b.dead) { if (!a.gone && !b.gone) FX.ring((a.x + b.x) / 2, (a.y + b.y) / 2, 20, SP.BOSSES.arachne.color, 0.25); return false; }
      l.x = a.x; l.y = a.y; l.a = Math.atan2(b.y - a.y, b.x - a.x); l.len = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y));
    } });
  }

  G.BOSS_AI = bossAI; G.bossKit = { burst: burst, phase: phase, ready: ready, enter: enter, glide: glide, toward: toward, cap: cap, toP: toP };   // für js/game/bosses-more.js
  Object.assign(sys, { spawnBoss: spawnBoss, bossCheck: bossCheck });
})();
