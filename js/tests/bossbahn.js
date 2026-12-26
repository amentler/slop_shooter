/* Selbsttest der Bossbewegung (?selftest=1): Kein Boss und kein Bauteil legt in einem Schritt mehr Weg zurück, als seine
   Höchstgeschwindigkeit erlaubt, und kein Boss ändert sein Tempo ruckartig – vom Einflug über alle Phasen, auch wenn die Phase
   mitten in einem Angriff wechselt. SP.bossBahn misst und dient auch der Gegnerschau (tools/gegner, m=bahn). */
(function () {
  'use strict';
  const SP = window.SP;
  /* Höchstwerte in Pixel je Sekunde: body = Rumpf, part = schnellstes Bauteil, kick = Tempoänderung des Rumpfs je 1/60 s.
     Hydra: der Biss auf markierter Bahn; Arachne: das Huschen. Beide sind schnell, aber keine Sprünge.
     Fenris an der Kette: Der Ruck, mit dem sie ihn aufhält (e.ruckT), ist gewollt und zählt nicht als Tempoänderung. @ = in dieser Mission statt in der ersten des Bosses */
  const LIMIT = {
    goliath: { body: 75, part: 75, kick: 12 }, hydra: { body: 90, part: 1300, kick: 12 }, leviathan: { body: 130, part: 260, kick: 12 },
    arachne: { body: 430, part: 900, kick: 60 }, matriarchin: { body: 75, part: 190, kick: 12 }, erebos: { body: 70, part: 330, kick: 12 },
    narziss: { body: 280, part: 330, kick: 14 }, janus: { body: 120, part: 560, kick: 12 },
    fenris: { body: 680, part: 700, kick: 80 }, 'fenris@treibjagd': { body: 660, part: 700, kick: 60 }, kronos: { body: 75, part: 200, kick: 12 }
  };
  /* Bauteile als Punkte [Name, x, y]; am Rumpf sitzende relativ zu ihm, Glieder und Füße im Raum. */
  function parts(e) {
    const L = [], on = function (n, a, R) { L.push([n, Math.cos(a) * R, Math.sin(a) * R]); };
    (e.tur || []).forEach(function (q, i) { if (!q.dead) on('Turm ' + i, q.a, 36); });
    (e.heads || []).forEach(function (h, i) { if (!h.dead) { L.push(['Kopf ' + i, h.x, h.y]); L.push(['Hals ' + i, h.x / 2 + h.bow, h.y / 2]); } });
    (e.seg || []).forEach(function (s, i) { L.push(['Glied ' + i, s.X, s.Y]); });
    if (e.dir !== undefined) on('Maul', e.dir, 46);
    (e.legs || []).forEach(function (l, i) { if (!l.dead) L.push(['Fuß ' + i, l.fx, l.fy - 10 * (l.up || 0)]); });
    (e.petals || []).forEach(function (p, i) { if (p) on('Blatt ' + i, e.pr + i * Math.PI / 3, 42 + 38 * e.open); });
    (e.ra || []).forEach(function (a, i) { if (e.rings[i]) on('Ring ' + i, a, [42, 61, 81][i]); });
    if (e.dreh !== undefined && e.wp !== undefined) on('Rachen', e.dreh + Math.PI / 2, 44);
    (e.wp || []).forEach(function (o, i) { if (!o.dead) L.push(['Welpe ' + i, o.x - 0, o.y]); });
    if (e.pa !== undefined && e.type === 'kronos') on('Pendel', e.pa + Math.PI / 2, 45);
    if (e.zwei) L.push(['Frosthälfte', e.zwei.x, e.zwei.y]);
    if (e.bild && !e.bild.dead) L.push(['Ebenbild', e.bild.x, e.bild.y]);
    (e.platten || []).forEach(function (b, i) { if (b.y > 60) L.push(['Platte ' + i, b.x, b.y]); });
    return L;
  }
  /* Ein ganzer Kampf: 9 s je Phase (um seed versetzt, damit der Wechsel in verschiedene Angriffe fällt).
     Ergebnis je Größe [Wert, Zeitpunkt, Name]; early = Rumpf vom Ende des Einflugs bis 3 s danach. */
  SP.bossBahn = function (id, seed, hz) {
    const G = SP.game, keep = SP.rng, dt = 1 / hz, r = { early: [0], body: [0], part: [0], kick: [0], phases: 0, stand: 0 };
    let n = seed >>> 0; SP.rng = function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
    const wo = id.split('@'); id = wo[0]; G.start(wo[1] ? SP.missionIdx(wo[1]) : SP.missionen().findIndex(function (l) { return l.boss === id; }));
    const D = G.dev(), S = D.S; S.queue.length = 0; S.qi = 0; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true;
    G.sys.spawnBoss();
    const e = S.boss, at = [1, 0.62, 0.45, 0.2], long = 9 + seed * 0.37, max = function (q, v, name) { if (v > q[0]) { q[0] = v; q[1] = +e.t.toFixed(2); q[2] = name; } };
    let old = null, x = e.x, y = e.y, vx = 0, vy = 60, arr = 0, ph = 1;
    for (let k = 0; k < (4 * long + 4) * hz; k++) {
      S.p.inv = 1; S.p.tx = 200 + 150 * Math.sin(k * dt * 1.3); e.hp = e.maxhp * at[Math.min(3, Math.floor(k * dt / long))];
      D.update(dt);
      if (S.enemies.indexOf(e) < 0) break;
      const now = {}, mx = (e.x - x) * hz, my = (e.y - y) * hz;
      if (k > 1) {
        const v = Math.hypot(mx, my); if (!arr && e.y > 105 && my < 50) arr = e.t; else if (!arr && Math.abs(mx) > 1) arr = e.t;
        max(r.body, v, 'Rumpf'); if (arr && e.t < arr + 3) max(r.early, v, 'Rumpf');
        if (!(S.t - e.ruckT < 2.5 * dt)) max(r.kick, Math.hypot(mx - vx, my - vy) * hz / 60, 'Rumpf');
      }
      parts(e).forEach(function (q) { const o = old && old[q[0]]; if (o && k > 1) max(r.part, Math.hypot(q[1] - o[1], q[2] - o[2]) * hz, q[0]); now[q[0]] = q; });
      old = now; x = e.x; y = e.y; vx = mx; vy = my; if (e.phase !== ph) { ph = e.phase; r.phases++; }
    }
    G.stop(); SP.rng = keep; return r;
  };
  /* Dasselbe für einen normalen Gegner: 14 s ab dem Erscheinen; gemessen wird, sobald er im Bild ist. */
  SP.gegnerBahn = function (type, seed, hz) {
    const G = SP.game, keep = SP.rng, m = [0]; let n = seed >>> 0; SP.rng = function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
    G.start(3); const D = G.dev(), S = D.S; S.queue.length = 0; S.qi = 0; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true;
    const e = D.spawnEnemy(type, 60 + seed * 70); let x = e.x, y = e.y;
    for (let k = 0; k < 14 * hz && !e.dead; k++) {
      S.p.inv = 1; S.p.tx = 200 + 150 * Math.sin(k / hz * 1.3); D.update(1 / hz);
      const v = Math.hypot(e.x - x, e.y - y) * hz; if (k > 1 && !e.dead && e.y > -30 && v > m[0]) { m[0] = v; m[1] = +e.t.toFixed(2); m[2] = type; } x = e.x; y = e.y;
    }
    G.stop(); SP.rng = keep; return m;
  };
  /* Erlaubtes Tempo normaler Gegner: das Vierfache der eigenen Geschwindigkeit, mindestens 160; der Stachel stürzt angekündigt mit 640 mal Tempofaktor. */
  const most = function (d) { return d.ai === 'lance' ? 650 * SP.ENEMY_SPEED : Math.max(160, d.speed * 4); };
  (SP.selftests = SP.selftests || []).push(function (t) {
    const bad = [];
    SP.resetSave();
    Object.keys(LIMIT).forEach(function (id) {
      for (let s = 1; s <= 4; s++) {
        const r = SP.bossBahn(id, s, s === 4 ? 30 : 60), m = LIMIT[id];
        ['body', 'part', 'kick'].forEach(function (k) { if (!(r[k][0] <= m[k])) bad.push(id + ' ' + r[k][2] + ' ' + k + ' ' + r[k][0].toFixed(0) + ' > ' + m[k] + ' bei ' + r[k][1] + ' s'); });
        if (r.phases < 2) bad.push(id + ' ohne Phasenwechsel');
      }
    });
    Object.keys(SP.ENEMIES).filter(function (id) { return !SP.ENEMIES[id].solid && SP.ENEMIES[id].ai !== 'turret'; }).forEach(function (id) {
      for (let s = 1; s <= 4; s++) { const m = SP.gegnerBahn(id, s, s === 4 ? 30 : 60); if (m[0] > most(SP.ENEMIES[id])) bad.push(id + ' ' + m[0].toFixed(0) + ' bei ' + m[1] + ' s'); }
    });
    t.ok('K kein Boss, kein Bauteil und kein normaler Gegner springt: Einflug, Kampf und Phasenwechsel bleiben unter der Höchstgeschwindigkeit' + (bad.length ? ': ' + bad.slice(0, 5).join(', ') : ''), !bad.length && Object.keys(SP.BOSSES).every(function (id) { return LIMIT[id]; }));
    SP.resetSave();
  });
})();
