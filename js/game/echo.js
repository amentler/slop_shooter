/* Echo: derselbe Abschnitt mehrmals, frühere Durchgänge fliegen mit (terrain: [{ kind: 'brut' }], Daten SP.ECHO und SP.ECHO_LEVEL in js/data/echo.js).
   S.echo = { et: Etappe ab 0, E: ihre Daten, lauf: Durchgang ab 0, t: Zeit im Durchgang, z: gezeigte Zeit (läuft beim Spulen rückwärts), wdh: Wiederholungen dieses Durchgangs,
     modus: 'ein' | 'flug' | 'spul' | 'zeigen' | 'offen' | 'schluss', m: Zeit im Modus, echos: Aufzeichnungen, rec: laufende Aufzeichnung, haelt: [Sekunden je Knoten, über alle Durchgänge der Etappe], dazu: [davon in diesem Durchgang], voll: [Echo je Knoten oder −1] }
   Aufzeichnung: 20-mal je Sekunde der Ort (Höhe als Anteil der Bildhöhe), dazu wann welche Waffe feuert. Daraus entsteht beim Abschluss ein fester Plan aller
   Schüsse mit eigenem Startwert je Schuss. Beim Abspielen zählt nur die Zeit im Durchgang: gleich bei jeder Bildrate, jedem Zufall und jeder Bildschirmgröße.
   Zeit im Knoten zählt über Durchgänge und Wiederholungen zusammen; je Durchgang wird höchstens ein Knoten vergeben. Was vergeben ist, gilt als besetzt, auch wenn sein Echo
   nur den Rest der Zeit dort stand: Niemand scheitert daran, dass sein Echo danebenfliegt. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, Q = SP.ECHO, B = G.bossKit, Z = SP.SIZE.boss, TAU = Math.PI * 2, DOWN = Math.PI / 2, cap = B.cap;
  const T = 1 / Q.takt, NIX = [];
  const merk = { et: 0 };   // begonnene Etappe: „Noch einmal“ nach einer Niederlage setzt dort fort; ein Start aus der Liste beginnt vorn (js/ui/echo.js)
  sys.echoMerk = function (v) { if (v !== undefined) merk.et = v; return merk.et; };

  /* ---------- Aufzeichnen ---------- */
  function neuRec(S) { return { n: 0, x: [], y: [], an: S.weapons.map(function () { return false; }), ladung: S.weapons.map(function (w) { return w.fireT; }), ev: [], w: S.weapons, px: S.p.x, py: S.p.y / V.H }; }
  /* Nach dem Flug des Bildes von a bis b: Orte auf dem festen Raster, Schalter und Auslöser */
  function schreibe(b, a, z) {
    const S = G.S, p = S.p, r = b.rec, y = p.y / V.H;
    while (r.n * T <= z + 1e-9 && r.n * T <= b.E.dauer + 1e-9) { const f = z > a ? cap((r.n * T - a) / (z - a), 0, 1) : 1; r.x.push(r.px + (p.x - r.px) * f); r.y.push(r.py + (y - r.py) * f); r.n++; }
    r.px = p.x; r.py = y;
    if (r.w !== S.weapons && S.weapons.length === r.an.length) r.w = S.weapons;   // eingesammelte Aufwertung: dieselben Plätze, neue Werte
    const frei = !p.overheat && !sys.stumm() && !p.dead && !S.over;
    r.w.forEach(function (w, i) {
      if (w.charge) { if (w.fireT > r.ladung[i] + 0.001) r.ev.push([a, i, 2]); r.ladung[i] = w.fireT; return; }
      const an = frei && w.on && !sys.ausgefallen(w); if (an !== r.an[i]) { r.an[i] = an; r.ev.push([a, i, an ? 1 : 0]); }
    });
  }
  /* Fester Plan: schuss = [[Zeit, Waffe, Startwert], …], strahl = [[von, bis, Waffe], …] */
  function abschluss(b, knoten) {
    const S = G.S, r = b.rec, D = b.E.dauer, nr = b.echos.length, q = { nr: nr, knoten: knoten, x: r.x, y: r.y, n: r.n, schuss: [], strahl: [], w: [], P: Object.assign({}, S.p, { skill: null, dead: false }), i: 0, bank: 0 };
    let last = 0; const plan = r.w.map(function (w) {   // halb so viele Geschosse mit doppeltem Schaden, darüber hinaus gedeckelt
      const strahl = w.form === 'beam' && !w.rail, shown = Math.max(1, Math.ceil(w.shown / 2)), m = !strahl && !w.charge && shown === w.shown ? 2 : 1;
      const leben = w.form === 'flame' ? 0.55 * w.range : w.form === 'front' || w.rail ? 0.1 : w.homing ? 1.6 : Math.min(4, 700 / Math.max(60, w.speed)), viele = strahl ? 0 : w.rate / m * shown * leben;
      last += viele; return { shown: shown, m: m };
    });
    const mehr = Math.max(1, last / Q.hoechstens);
    r.w.forEach(function (w, i) {
      const f = w.charge || w.form === 'beam' && !w.rail ? 1 : plan[i].m * mehr, mix = SP.gfx.art.mix, hell = function (c) { return /^#[0-9a-f]{6}$/i.test(c || '') ? mix(c, Q.schuss, 0.75) : Q.schuss; };
      q.w.push(Object.assign({}, w, { dmg: w.dmg * f, shown: plan[i].shown, color: hell(w.color), c2: Q.farbe, c3: hell(w.c3), rb: 0, on: true, traeger: q.P, wild: w.wild ? Object.assign({}, w.wild, { such: 0, lade: 0 }) : w.wild,
        ziel: null, tickAt: null, bang: null, sw: false, nach: 0, strahlT: undefined, flip: false, reihe: false, funkT: 0, knallT: 0, knallV: undefined, takt: f / w.rate }));
    });
    /* Ereignisse zu Zeitspannen und Schüssen */
    const offen = r.w.map(function () { return -1; }), spanne = function (i, a, z) {
      const w = q.w[i]; if (z <= a) return;
      if (w.form === 'beam' && !w.rail) { q.strahl.push([a, z, i, 1]); return; }
      const takt = w.takt; for (let k = 0; a + k * takt < z; k++) q.schuss.push([a + k * takt, i, 0]);
    };
    r.ev.forEach(function (e) {
      const i = e[1], w = r.w[i];
      if (e[2] === 1) offen[i] = e[0]; else if (e[2] === 0) { if (offen[i] >= 0) spanne(i, offen[i], e[0]); offen[i] = -1; }
      else if (w.form === 'beam' && !w.rail) q.strahl.push([e[0], Math.min(D, e[0] + w.burst), i, 1 / (w.rate * w.burst)]);
      else for (let k = 0; k < w.salvo; k++) q.schuss.push([e[0] + k * SP.FORMER.lader.gap, i, 0]);
    });
    offen.forEach(function (a, i) { if (a >= 0) spanne(i, a, D); });
    q.schuss.sort(function (u, v) { return u[0] - v[0] || u[1] - v[1]; }); q.schuss.forEach(function (s, k) { s[2] = 7919 * (nr + 1) + 31 * k; });
    return q;
  }

  /* ---------- Abspielen ---------- */
  const O = [0, 0];
  function wo(q, t) { const u = cap(t * Q.takt, 0, q.n - 1), i = Math.min(q.n - 2, Math.floor(u)), f = u - i; O[0] = q.x[i] + (q.x[i + 1] - q.x[i]) * f; O[1] = (q.y[i] + (q.y[i + 1] - q.y[i]) * f) * V.H; return O; }
  sys.echoOrt = function (q, t) { return wo(q, t).slice(); };
  function stelle(q, t, dt) { wo(q, t); if (dt > 0) q.bank += (cap((O[0] - q.P.x) / dt / 260, -1, 1) - q.bank) * Math.min(1, dt / 0.12); q.P.x = O[0]; q.P.y = O[1]; }
  function spieleAb(b, q, a, z, dt) {
    const S = G.S, p = S.p, ber = S.ber, shake = S.shake, ton = SP.audio.shot, ton2 = SP.audio.beam;
    S.p = q.P; S.ber = null; SP.audio.shot = SP.audio.beam = function () {};
    try {
      while (q.i < q.schuss.length && q.schuss[q.i][0] < z) {
        const s = q.schuss[q.i++], w = q.w[s[1]], n = S.pb.length; wo(q, s[0]); q.P.x = O[0]; q.P.y = O[1];
        SP.withRng(s[2], function () { sys.shoot(w); });
        const vor = s[0] - a; for (let i = n; i < S.pb.length; i++) { const g = S.pb[i]; g.x -= g.vx * vor; g.y -= g.vy * vor; g.life += vor; g.mT = 1; g.echo = true; g.z *= 0.75; }   // so liegt das Geschoss am Ende des Bildes genau dort, wo es seit seinem Schuss hinflog
      }
      stelle(q, z, 0);
      for (const s of q.strahl) { const d = Math.min(z, s[1]) - Math.max(a, s[0]); if (d > 0) { const n = S.beams.length; sys.strahl(d, s[3], q.w[s[2]]); for (let i = n; i < S.beams.length; i++) { S.beams[i].echo = true; S.beams[i].half *= 0.6; } } }
    } finally { S.p = p; S.ber = ber; S.shake = shake; SP.audio.shot = ton; SP.audio.beam = ton2; }
  }

  /* ---------- Knoten ---------- */
  function knotenOrt(b, i) { const k = b.E.knoten[i]; return [k[0], k[1] * V.H]; }
  sys.echoKnoten = function (b, i) { return knotenOrt(b, i); };
  function ort(b, x, y) { for (let i = 0; i < b.E.knoten.length; i++) { const k = b.E.knoten[i], dx = x - k[0], dy = y - k[1] * V.H; if (dx * dx + dy * dy <= Q.r * Q.r) return i; } return -1; }
  function halter(b, i) { for (const q of b.echos) if (q.knoten === i) return q.nr; return -1; }
  function auf(b) { return b.E.auf[0] - (b.E.boss ? 0 : Math.min(Q.mehrMax, Q.mehr * b.wdh)); }   // wer wiederholt, bekommt den Knoten etwas früher
  sys.echoAuf = auf;
  /* Welche Knoten sind jetzt besetzt? (Boss: der Kelch bleibt nur dann offen) Vergebene immer, im letzten muss das Schiff selbst stehen. */
  function besetzt(b) {
    const p = G.S.p, l = b.voll.map(function (v) { return v >= 0; }), k = p.dead ? -1 : ort(b, p.x, p.y); if (k >= 0) l[k] = true;
    return l;
  }
  const letzter = function (b) { return b.lauf === b.E.knoten.length - 1; };

  /* ---------- Ablauf ---------- */
  function etappe(b, nr) {
    const S = G.S, p = S.p; b.et = nr; b.E = b.L[nr]; b.lauf = 0; b.wdh = 0; b.echos = []; b.wahl = [0, 0, 0]; b.gezeigt = false; merk.et = nr; b.stufe = 0; b.haelt = b.E.knoten.map(function () { return 0; });
    p.hull = S.st.hull; S.banner = { txt: 'STAGE ' + (nr + 1) + ' · ' + b.E.name.toUpperCase(), life: 2.2, px: 22 };
    beginn(b); modus(b, 'ein');
    if (b.E.boss) { sys.spawnBoss(); const e = S.boss; e.imEcho = true; e.def = Object.assign({}, e.def, { zeit: Q.boss.zeit, treffer: treffer }); e.hp = e.maxhp = Q.boss.hp; e.x = W / 2; }
  }
  function modus(b, m) { b.modus = m; b.m = 0; }
  function erholen() { const S = G.S, p = S.p; p.shield = S.maxShield; p.energy = S.st.energyCap; p.aus = p.warn = 0; p.heat = 0; p.overheat = false; p.sDelay = 0; S.weapons.forEach(function (w) { w.salvoN = 0; w.burstT = 0; w.sogT = 0; }); }
  /* Alles auf Anfang des Durchgangs: gleiche Gegner an gleichen Stellen, dazu die neuen Gruppen aller bisherigen Durchgänge */
  function beginn(b) {
    const S = G.S, E = b.E; b.t = b.z = 0; b.dazu = E.knoten.map(function () { return 0; }); b.voll = E.knoten.map(function (k, i) { return halter(b, i); }); b.film = []; b.kelch = false; b.klang = -1; b.kelchT = 0;
    let l = E.basis.slice(); for (let i = 0; i <= b.lauf; i++) l = l.concat(E.neu[i][b.wahl[i] % E.neu[i].length]);
    b.plan = SP.withRng(1000 + 100 * b.et + b.lauf, function () { return sys.buildQueue({ waves: l }); }); b.pi = 0; b.druesen = [];
    b.samen = []; for (let i = 0; i <= b.lauf; i++) for (const q of E.samen[i]) { const um = b.wahl[i] % 2; b.samen.push([q[0], um && q[1] === 'l' ? 'r' : um && q[1] === 'r' ? 'l' : q[1], um && q[1] === 'vorhang' ? 1 - q[2] : q[2]]); } b.samen.sort(function (u, v) { return u[0] - v[0]; }); b.si = 0; S.weapons.forEach(function (w) { if (!w.charge) w.fireT = 0; });
    b.echos.forEach(function (q) { q.i = 0; q.bank = 0; q.w.forEach(function (w) { w.flip = w.reihe = w.sw = false; w.ziel = w.tickAt = w.bang = null; w.strahlT = undefined; w.nach = w.funkT = w.knallT = 0; w.knallV = undefined; }); stelle(q, 0, 0); });
    if (b.wdh) { if (!b.drops) b.drops = [S.dropT, S.smallT]; } else if (b.drops) { S.dropT = b.drops[0]; S.smallT = b.drops[1]; b.drops = null; }
  }
  function leeren(b, sanft) {   // Feld räumen; Münzen kommen vorher aufs Konto
    const S = G.S; if (!b.wdh) for (const m of S.coins) S.credits += m.v; S.coins.length = 0; for (const u of S.pickups) if (!b.wdh) sys.keepPickup(u.type, u.w); S.pickups.length = 0;
    for (const e of S.enemies) if (!e.boss) { if (sanft && e.y > 0) FX.pop(e.x, e.y, Q.farbe); e.dead = e.gone = true; }
    S.enemies = S.enemies.filter(function (e) { return !e.dead; }); S.eb.length = S.ebeams.length = S.efronts.length = S.pb.length = S.fronts.length = S.blasts.length = S.beams.length = 0; S.rails = [];
  }
  function ende(b) {   // ein Durchgang ist um
    const S = G.S; let k = -1; for (let i = 0; i < b.haelt.length; i++) if (b.voll[i] < 0 && b.haelt[i] >= b.E.halt && (k < 0 || b.dazu[i] > b.dazu[k])) k = i;   // sind mehrere bezahlt: der, in dem das Schiff gerade am längsten stand; die anderen bleiben bezahlt
    b.reihe = b.rec; b.war = b.lauf;
    if (k >= 0 && letzter(b) && !b.E.boss) { b.voll[k] = b.echos.length; leeren(b, true); modus(b, 'offen'); SP.audio.play('win'); FX.ring(W / 2, V.H * 0.4, 330, '#ffe9d6', 1); return; }
    if (k >= 0 && !letzter(b)) { b.echos.push(abschluss(b, k)); b.neuK = k; b.lauf++; leeren(b); b.wdh = 0; }
    else { b.neuK = -1; leeren(b); b.wdh++; b.wahl[b.lauf]++; }   // nie eine Niederlage: nur dieser Durchgang noch einmal, mit der nächsten Fassung der neuen Gruppe
    modus(b, 'spul'); SP.audio.play('reflect'); S.banner = null;
  }

  function wellen(b) {
    const S = G.S; while (b.pi < b.plan.length && b.plan[b.pi].t <= b.t) { const q = b.plan[b.pi]; SP.withRng(5000 + 100 * b.et + b.pi++, function () { sys.armRoll(sys.spawnEnemy(q.type, q.x), q.elite); }); }
    saeen(b); if (b.wdh) { S.coins.length = S.pickups.length = 0; S.dropT = S.smallT = 60; }   // Beute gibt es in einem wiederholten Durchgang nicht noch einmal
  }
  /* Samen des Leibs: Vorhang mit einer Lücke, Drüsen am Rand */
  function saeen(b) {
    const S = G.S, N = Q.samen; S.wer = 'Seeds';
    while (b.si < b.samen.length && b.samen[b.si][0] - (b.samen[b.si][1] === 'vorhang' ? 0 : N.warn) <= b.t) {
      const q = b.samen[b.si++];
      if (q[1] === 'vorhang') { const m = 60 + q[2] * (W - 120); for (let x = N.abstand / 2; x < W; x += N.abstand) if (Math.abs(x - m) > N.luecke / 2) sys.eShot(x, -8 - 10 * Math.abs(Math.sin(x)), DOWN, N.tempo, { dmg: N.dmg, color: '#ffb0ea', look: 'tropfen' }); }
      else { b.druesen.push({ t: q[0], x: q[1] === 'l' ? 0 : W, f: q[2], k: 0 }); SP.audio.play('ansage', { d: 0.3, vol: 0.25 }); }
    }
    b.druesen = b.druesen.filter(function (q) {
      q.k = b.t >= q.t ? 1 : 1 - (q.t - b.t) / N.warn;
      if (b.t >= q.t && !q.los) { q.los = true; const x = cap(q.x, 8, W - 8), y = q.f * V.H; if (!S.p.dead) sys.fan(x, y, B.toP(x, y), N.n, N.arc, N.sp, { dmg: N.dmg, color: '#b48aff', look: 'tropfen' }); FX.ring(x, y, 34, '#ffb0ea', 0.3); }
      return b.t < q.t + 0.5;
    });
  }
  function filmen(b) {
    if (b.film.length > b.t * Q.film) return; const S = G.S, g = [], s = [];
    for (const e of S.enemies) if (!e.boss && !e.dead && g.length < 40) g.push(e.type, e.x, e.y); for (const q of S.eb) if (s.length < 160) s.push(q.x, q.y); b.film.push([g, s]);
  }

  /* Vor dem Flug des Schiffs (Gelände) und danach (Aufzeichnen, Echos): zusammen ein Schritt */
  function step(b, dt) {
    const S = G.S; b.m += dt; b.puls += dt;
    if (S.over) return;
    if (b.modus === 'flug') wellen(b);
    else if (b.modus === 'ein') { if (b.m >= (b.E.boss ? 3.2 : 1.2)) { modus(b, 'flug'); b.rec = neuRec(S); } }
    S.weltTempo = b.modus === 'spul' ? -14 : 1;   // die Kulisse läuft mit zurück
  }
  const fliegen = sys.updatePlayer;
  sys.updatePlayer = function (dt) {
    const S = G.S, b = S && S.echo; if (!b) { fliegen(dt); return; }
    if (b.lenk) b.lenk(S, b, dt);   // nur für Messungen
    const still = b.modus !== 'flug', ws = S.weapons; if (still) { S.weapons = NIX; if (b.modus === 'spul') S.p.inv = Math.max(S.p.inv, 0.1); }
    fliegen(dt); S.weapons = ws; if (S.over && b.modus !== 'schluss') return;
    const p = S.p;
    if (b.modus === 'flug') {
      const a = b.t, z = Math.min(b.E.dauer, a + dt); b.t = b.z = z; filmen(b); schreibe(b, a, z);
      for (const q of b.echos) { const x = q.P.x; spieleAb(b, q, a, z, dt); q.bank += (cap((q.P.x - x) / dt / 260, -1, 1) - q.bank) * Math.min(1, dt / 0.12); }
      const A = auf(b); if (z > A && z <= b.E.auf[1] + 1e-6 && !p.dead) { const k = ort(b, p.x, p.y); if (k >= 0) { const vor = b.haelt[k], n = Math.min(dt, z - A); b.haelt[k] += n; b.dazu[k] += n; if (vor < b.E.halt && b.haelt[k] >= b.E.halt && b.voll[k] < 0) { SP.audio.play('skillReady'); FX.ring(knotenOrt(b, k)[0], knotenOrt(b, k)[1], Q.r + 20, '#ffffff', 0.5); } } }
      const k = Math.floor(z - (A - Q.vor)); if (k !== b.klang && k >= 0 && k <= Q.vor && z < A + 0.5) { b.klang = k; SP.audio.play('ansage', { d: k === Q.vor ? 0.6 : 0.2, vol: 0.3 }); }
      if (z >= b.E.dauer - 1e-9) ende(b);
      return;
    }
    if (b.modus === 'spul') {   // das eigene Schiff fliegt seinen Weg zurück, alle Echos auch
      const u = cap(b.m / Q.spulen, 0, 1), k = 1 - u * u * (3 - 2 * u), r = b.reihe; b.z = b.E.dauer * k; wo({ x: r.x, y: r.y, n: r.n }, b.z); p.x = p.tx = O[0]; p.y = p.ty = cap(O[1], 50, V.H - V.bot); p.vx = p.vy = 0;
      for (const q of b.echos) stelle(q, b.z, 0);
      if (u >= 1) { erholen(); beginn(b); const neu = b.neuK >= 0; modus(b, 'zeigen'); b.dauer = neu && !b.gezeigt ? Q.zeigen : Q.kurz; if (neu) b.gezeigt = true; S.banner = b.echos.length ? { txt: 'Be somewhere else this time.', life: b.dauer, px: 24, y: 0.2 } : null; if (neu) SP.audio.play('merge'); }
      return;
    }
    if (b.modus === 'zeigen') {   // das Licht löst sich vom Schiff, eilt einmal seinen Weg zum Knoten voraus und kehrt zurück
      const u = b.m / b.dauer; if (b.dauer > Q.kurz && b.neuK >= 0) { const q = b.echos[b.echos.length - 1], k = cap((u - 0.12) / 0.6, 0, 1); stelle(q, u < 0.92 ? k * b.E.dauer : 0, dt); if (k >= 1 && !b.eingerastet) { b.eingerastet = true; const o = knotenOrt(b, q.knoten); FX.ring(o[0], o[1], Q.r + 26, Q.farbe, 0.6); SP.audio.play('skillReady'); } }
      if (u >= 1) { b.eingerastet = false; b.echos.forEach(function (q) { stelle(q, 0, 0); }); modus(b, 'flug'); b.rec = neuRec(S); }
      return;
    }
    if (b.modus === 'offen') {   // Knoten halten, die Haut öffnet sich
      for (const q of b.echos) { q.P.y -= 60 * dt * b.m; } if (b.m >= Q.oeffnen) etappe(b, b.et + 1); return;
    }
    if (b.modus === 'schluss') schluss(b, dt);
  };
  /* Stoßwellen laufen verzögert los; ihr Ursprung ist dann das Schiff, das sie trug (w.traeger, js/game/fronts.js) */

  G.TER.brut = {
    start: function () {
      const S = G.S, b = S.echo = { kind: 'brut', L: S.L.echo, puls: 0, modus: 'ein', m: 0, schl: 0, hell: 0 }; S.ter.push(b); S.dropT = 9;
      etappe(b, Math.min(merk.et, b.L.length - 1));
      if (!b.et) S.banner = { txt: S.L.name.toUpperCase(), life: 2.2 };
    },
    step: step, hit: function () { return false; }, push: function () {}
  };

  /* ---------- Matriarchin ---------- */
  /* geschlossen unverwundbar; auf bleibt der Kelch nur, solange alle drei Knospen besetzt sind */
  function treffer(e, d) {
    const S = G.S, b = S.echo; if (!b || !(d > 0) || b.modus !== 'flug') return 0;
    if (e.block) { sys.blockNimmt(e, d); return 0; }
    if (e.hp - d <= 0) { verschmelzen(b, e); return 0; }
    return d;
  }
  const alt = G.BOSS_AI.matriarchin;
  G.BOSS_AI.matriarchin = function (e, dt, d, p) {
    const S = G.S, b = S.echo; if (!b || !e.imEcho) { alt(e, dt, d, p); return; }
    const N = Q.boss;
    B.ready(e, function () { e.petals = [1, 1, 1, 1, 1, 1]; e.open = 0; e.pr = 0; e.cyc = 9; e.main = 0; e.t1 = 1; e.t2 = 1.5; e.w = 0; });
    const pose = function () { const o = e.open, L = [[0, 0, 24 + 6 * (1 - o)]], R = 20 + 38 * o; for (let i = 0; i < 6; i++) if (e.petals[i]) { const a = e.pr + i * TAU / 6; L.push([Math.cos(a) * R, Math.sin(a) * R, 19]); if (o > 0.5) L.push([Math.cos(a) * (R + 22), Math.sin(a) * (R + 22), 11]); } sys.setHits(e, L); };
    /* Ort und Drehung folgen der Zeit im Durchgang: in jedem Durchgang dieselbe Bahn, beim Spulen rückwärts */
    e.x = W / 2 + Math.sin(b.z * 0.5) * N.weg; e.y = b.modus === 'ein' ? Math.min(N.y, -80 + 80 * b.m) : N.y; e.pr = b.z * 0.35;
    const soll = b.modus === 'schluss' ? 1 : b.kelch ? 1 : 0; e.open += (soll - e.open) * Math.min(1, 3.2 * dt); const zu = b.modus !== 'schluss' && e.open < 0.35;
    if (zu !== e.block) { e.block = zu; FX.ring(e.x, e.y, 120, zu ? '#ffffff' : e.def.color, 0.5); if (!zu) SP.audio.play('bossWarn'); }
    pose(); if (b.modus !== 'flug') { e.main = e.nFire = 0; e.t1 = 1; e.t2 = 1.5; b.kelch = false; return; }
    const ph = 1 + (e.hp <= e.maxhp * 0.6) + (e.hp <= e.maxhp * 0.27); if (ph > 1) e.petals[1] = e.petals[4] = 0; if (ph > 2) e.petals[0] = e.petals[3] = 0;
    if (ph !== e.phase) { e.phase = ph; S.shake = 8; FX.ring(e.x, e.y, 200, e.def.color, 0.6); SP.audio.play('boomBig'); }
    const an = b.t > b.E.auf[0] && b.t < b.E.auf[1], alle = an && letzter(b) && besetzt(b).every(Boolean); b.kelch = alle; if (alle) b.kelchT += dt;
    e.t1 -= dt; e.t2 -= dt; if (p && p.dead || S.p.dead) return;
    if (!alle || e.open < 0.6) {   // Vorhang aus Samen mit versetzten Lücken; im Fenster dazu Samen auf das Schiff
      e.main = 0; e.nFire = 0;
      if (e.t1 <= 0) { e.t1 = N.regen - 0.15 * b.lauf; e.sw = !e.sw; for (let i = 0; i < 8; i++) sys.eShot(e.x, e.y + 34 * Z, DOWN + (i - 3.5) * 0.3 + (e.sw ? 0.075 : -0.075), 150, { color: '#ffb0ea', look: 'tropfen' }); }
      if (e.t2 <= 0 && b.t > 6) { e.t2 = N.saat - 0.2 * b.lauf; const a = B.toP(e.x, e.y); for (let i = -1; i <= 1; i++) sys.eShot(e.x, e.y + 30 * Z, a + i * 0.16, 165, { color: '#b48aff', look: 'tropfen' }); }
      return;
    }
    if (e.t1 <= 0) { e.t1 = 0.34 - 0.03 * ph; e.a += 0.21; const n = ph === 1 ? 2 : 3; for (let i = 0; i < n; i++) sys.eShot(e.x + Math.cos(e.a + i / n * TAU) * 24 * Z, e.y + Math.sin(e.a + i / n * TAU) * 24 * Z, e.a + i / n * TAU, 160, { color: i % 2 ? '#b48aff' : '#ff8ae0', look: 'tropfen' }); }
    if (e.t2 <= 0 && !e.main && !(e.nFire > 0)) { e.main = 0.001; e.fa = B.toP(e.x, e.y); }
    if (e.main > 0) { e.main += dt / sys.ansage(e, 0.65); if (e.main < 0.65) e.fa = sys.turn(e.fa, B.toP(e.x, e.y), 3 * dt); if (e.main >= 1) { e.main = 0; e.t2 = 2.6; e.nFire = 10; e.nt = 0; } }
    if (e.nFire > 0) { e.nt -= dt; if (e.nt <= 0) { e.nt = 0.06; e.nFire--; sys.salvo(e.arms[0].w, e.x + Math.cos(e.fa) * 26 * Z, e.y + Math.sin(e.fa) * 26 * Z, e.fa, { n: 2, arc: 0.5, sp: 260 }); } }
  };

  const sig = sys.signatur; sys.signatur = function (e, dt) { if (!e.imEcho) sig(e, dt); };   // ihr Signaturangriff liefe über das Ende eines Durchgangs hinaus

  /* ---------- Schluss: keine Explosion, die Echos fliegen ins eigene Schiff ---------- */
  function verschmelzen(b, e) {
    const S = G.S; if (b.modus === 'schluss') return; e.hp = 1; e.block = false; modus(b, 'schluss'); b.eins = 0; S.eb.forEach(function (q) { FX.pop(q.x, q.y, '#ffe0cc'); });
    S.enemies.forEach(function (o) { if (o !== e && !o.dead) { FX.pop(o.x, o.y, '#ffe0cc'); o.dead = o.gone = true; } }); S.eb.length = S.ebeams.length = S.efronts.length = S.pb.length = S.fronts.length = S.blasts.length = S.beams.length = 0; S.p.stunT = 0; e.def = Object.assign({}, e.def, { nah: function () {} });
    b.echos.forEach(function (q) { q.x0 = q.P.x; q.y0 = q.P.y; }); SP.audio.music('none'); SP.audio.play('merge'); FX.ring(e.x, e.y, 260, '#ffe9d6', 1.2);
  }
  function schluss(b, dt) {
    const S = G.S, p = S.p; b.hell = cap(b.m / 3.4, 0, 1);
    b.echos.forEach(function (q, i) {   // nacheinander
      const u = cap((b.m - 0.7 - 0.9 * i) / 1.1, 0, 1), k = u * u * (3 - 2 * u); q.P.x = q.x0 + (p.x - q.x0) * k + Math.sin(k * Math.PI) * (i ? 50 : -50); q.P.y = q.y0 + (p.y - q.y0) * k;
      if (u >= 1 && !q.weg) { q.weg = true; b.eins++; FX.ring(p.x, p.y, 70 + 30 * i, Q.farbe, 0.6); FX.ring(p.x, p.y, 40, '#ffffff', 0.4); SP.audio.play('merge'); }
    });
    if (b.m < Q.schluss || S.over) return;
    /* Abrechnung auf dem üblichen Weg, nur ohne Knall */
    const e = S.boss, spiele = SP.audio.play; e.y = V.H * 0.3; FX.mute(true); SP.audio.play = function () {}; merk.et = 0; try { sys.kill(e); } finally { SP.audio.play = spiele; FX.mute(false); }
    S.shake = 0; b.frei = true; S.overT = 3; S.banner = { txt: 'MISSION COMPLETE', zwei: S.L.lohn, life: 3, px: 24 };
  }

  /* ---------- Simulations-Pilot: Ist der Knoten offen, zählt nur sein Kreis ---------- */
  const kosten = sys.umfeldCost, ziel = sys.umfeldZiel;
  function pilotOrt() { const b = G.S && G.S.echo; if (!b || b.modus !== 'flug' || b.t < auf(b) - 1.5 || b.t > b.E.auf[1]) return null; return knotenOrt(b, Math.max(0, b.voll.findIndex(function (v) { return v < 0; }))); }
  sys.skriptOrt = pilotOrt;   // auch das Skriptschiff der Prüfläufe (G.simulate mit god)
  G.huelle('umfeldCost', function (x, y, wach) { const o = pilotOrt(); let c = kosten(x, y, wach); if (o) { const d = Math.sqrt((x - o[0]) * (x - o[0]) + (y - o[1]) * (y - o[1])); if (d > 30) c += (d - 30) * 1.1; } return c; });
  G.huelle('umfeldZiel', function (b, p, probe) { ziel(b, p, probe); if (b.kind === 'brut') { const o = pilotOrt(); if (o) probe(o[0], o[1]); } });
})();
