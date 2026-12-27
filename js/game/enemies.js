/* Gegner: Wellen, Erzeugen, Bewegung und Feuer aller Gegnertypen, Zerfall, Gegnergeschosse. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W;
  const TAU = Math.PI * 2, K = SP.SIZE;   // Größenfaktoren (js/data/size.js)
  const rand = SP.util.rand;   // Zufall der Simulation (SP.rng)

  /* Wellenliste eines Levels: je Gegner Zeitpunkt, Typ und Spalte, nach Zeit sortiert. */
  function buildQueue(L) {
    const queue = []; let rest = 0;   // SP.ENEMY_MORE: mehr Gegner je Welle in derselben Zeit; Bruchteile sammeln sich bis zur nächsten Welle
    L.waves.forEach(function (w) {
      const z = w[2] * SP.ENEMY_MORE + rest, n = Math.floor(z + 1e-9), t = w[0], type = w[1], gap = w[3] * (n > 1 ? (w[2] - 1 || 1) / (n - 1) : 1), x = w[4]; rest = z - n;
      for (let i = 0; i < n; i++) {
        const f = n > 1 ? i / (n - 1) : 0.5;
        let fx;
        if (typeof x === 'number') fx = x;
        else if (x === 'r') fx = rand(0.1, 0.9);
        else if (x === 's') fx = 0.12 + 0.76 * f;
        else if (x === 'z') fx = 0.88 - 0.76 * f;
        else fx = i % 2 ? 0.8 : 0.2;
        queue.push({ t: t + i * gap, type: type, x: fx * W, elite: w[5] === 'elite' });
      }
    });
    queue.sort(function (a, b) { return a.t - b.t; });
    return queue;
  }

  /* ---------- Hilfen ---------- */
  let zielV;   // Endlosmodus: Vorhalt des Gegners, der gerade handelt (e.zielV, js/game/endlos.js); sonst undefined, dann gilt die Mission
  function aimFrom(x, y) { return Math.atan2(G.S.p.y - y, G.S.p.x - x); }
  /* Zielwinkel mit Vorhalt für ein Geschoss des Tempos sp (vor den Tempofaktoren): SP.FOE.vorhalt. k = Anteil davon; fest: k gilt selbst, unabhängig von der Mission. */
  function leadFrom(x, y, sp, k, fest) {
    const S = G.S, p = S.p, q = fest ? k : (zielV !== undefined ? zielV : S.test ? 0 : SP.foe('vorhalt', S.stufe)) * (k === undefined ? 1 : k);
    if (!q || !(sp > 0)) return aimFrom(x, y);
    const dx = p.x - x, dy = p.y - y, t = q * Math.min(SP.FOE.vorhaltMax, Math.sqrt(dx * dx + dy * dy) / (sp * SP.ENEMY_SHOT_SPEED * SP.foe('tempo', S.stufe)));
    return Math.atan2(Math.max(40, Math.min(V.H - V.bot, p.y + (p.avy || 0) * t)) - y, Math.max(10, Math.min(W - 10, p.x + (p.avx || 0) * t)) - x);
  }
  /* Schuss nach unten; in späteren Missionen geht ein Teil davon schräg auf das Schiff (SP.FOE.zielt). */
  function downAim(x, y, sp) {
    const Z = zielV !== undefined ? SP.ENDLOS.ziel : null, q = G.S.test ? 0 : Z ? Z.zielt : SP.foe('zielt', G.S.stufe), m = Z ? Z.schraeg : SP.FOE.schraeg;
    if (!q || G.S.p.y < y + 40 || SP.rng() >= q) return Math.PI / 2;
    return Math.PI / 2 + Math.max(-m, Math.min(m, leadFrom(x, y, sp) - Math.PI / 2));
  }
  /* Umkehrung von eShot: Grundtempo, mit dem ein Geschoss wirklich v Einheiten je Sekunde fliegt (zwischen beiden Bereichen das nächste langsamere).
     Gerechnet wird mit dem ausgelieferten Tempofaktor; wird er im Lauf verstellt, ändern sich auch diese Geschosse. */
  const TEMPO = SP.ENEMY_SHOT_SPEED;
  function grundTempo(v) {
    const u = v / TEMPO, q = u / SP.foe('tempo', G.S.stufe), L = SP.FOE.langsam;
    return q >= L ? q : u < L ? u : L - 0.01;
  }
  /* Einzige Quelle aller Gegnergeschosse: hier wirkt der Tempofaktor SP.ENEMY_SHOT_SPEED. */
  function eShot(x, y, a, sp, o) {
    const S = G.S;
    o = o || {}; sp *= SP.ENEMY_SHOT_SPEED * (sp < SP.FOE.langsam ? 1 : SP.foe('tempo', S.stufe));
    if (S.endlos && sp > S.endlos.schussMax) sp = S.endlos.schussMax;   // Endlosmodus: kein Geschoss schneller als die Grenze des Plans
    const b = { x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: (o.r || 4.5) * K.foeShot, look: o.look, hit: o.hit,
      dmg: (o.dmg || 10) * S.L.dmgMul, color: o.color || '#ff3d6e', wer: S.wer };
    S.eb.push(b); return b;
  }
  /* Optionen eines Geschosses aus den Gegnerdaten f (fire, gun oder blast): Schaden, Größe, Trefferwirkung; dazu die Farbe. */
  function shotOf(f, color) { return { dmg: f.dmg, r: f.r, hit: f.hit, color: color }; }
  function fan(x, y, center, n, arc, sp, o) {
    for (let i = 0; i < n; i++) eShot(x, y, center + (n > 1 ? (i / (n - 1) - 0.5) * arc : 0), sp, o);
  }

  /* Daten des Gegnertyps in dieser Etappe: Das Feld feuer der Mission oder Etappe gibt einem Typ eigenes Feuer (Kopie der Daten, eine je Eintrag) */
  const FEUER = new WeakMap();
  function daten(type) {
    const d = SP.ENEMIES[type], f = G.S.L.feuer && G.S.L.feuer[type]; if (!f) return d;
    if (!FEUER.has(f)) FEUER.set(f, Object.assign({}, d, { fire: f }));
    return FEUER.get(f);
  }

  /* e.z = Größenfaktor des Gegners, e.R = Radius davor (Stufe der Explosion, Klang), e.r = Trefferfläche. */
  function spawnEnemy(type, x, y) {
    const S = G.S;
    const d = daten(type), hp = d.hp * S.L.hpMul * (S.band ? sys.zaeh(d) : 1);   // zaeh: Gummiband (gummiband.js)
    const e = { type: type, def: d, x: x, y: y == null ? -30 : y, x0: x, hp: hp, maxhp: hp, r: d.r * K.foe, R: d.r, z: K.foe, hit: d.hit, t: 0,
      fireT: d.fire ? rand(0.4, 1) * d.fire.every : 0, burn: 0, burnT: 0, flash: 0, acc: 0, accT: 0, accCrit: false,
      ty: rand(90, 240), vx: SP.rng() < 0.5 ? 45 : -45, ang: Math.PI / 2, rot: 0 };
    S.enemies.push(e); if (S.endlos) sys.endlosGegner(e);
    return e;
  }

  /* Wo ein Gegner der Welle von der Seite oder von unten ins Bild kommt: { x, y, a: Winkel hinein } oder null (von oben). Den Pfeil dorthin zeichnet js/gfx/einfluege.js. */
  sys.vonAussen = function (type, x0) {
    const ai = SP.ENEMIES[type] && SP.ENEMIES[type].ai, links = x0 < W / 2;
    if (ai === 'cross') return { x: links ? 0 : W, y: 70 + 190 * (links ? x0 : W - x0) / (W / 2), a: links ? 0 : Math.PI };
    return ai === 'hetz' ? { x: links ? 22 : W - 22, y: V.H, a: -Math.PI / 2 } : null;
  };
  /* Nachwuchs: von einem Gegner oder Boss erzeugt, beim Abschuss nur einen Kleinstbetrag wert (SP.COINS.brood). */
  function spawnBrood(type, x, y) { const e = spawnEnemy(type, x, y); e.brood = true; return e; }

  const clampX = function (x, m) { return Math.max(m, Math.min(W - m, x)); };
  const wrapA = function (a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  /* Rang für alles, was selbst zielt oder sucht: Abstandsquadrat d2; Randgeschütze zählen doppelt, im Bosskampf viermal so weit entfernt. Im Kraftwerk (kern.js) bleiben Rohre aus, Raketen und Werfer gehen vor. tarn: getarnt, für jede Zielsuche unsichtbar (rivale.js) */
  const zielRang = function (e, d2) { return e.zu || e.tarn || e.def.rohr ? Infinity : e.def.rang ? d2 * e.def.rang : e.def.rand ? d2 * (G.S.boss ? 16 : 4) : d2; };
  const lvlV = function () { return 1 + 0.1 * Math.min(SP.SHOT_IDX_MAX, (G.S.stufe - 1) | 0); };   // Geschosstempo steigt je Mission wie bei den alten Typen, höchstens bis Mission 6
  /* Grenzen des Endlosmodus (js/game/endlos.js; im Kampagnenflug ist S.endlos null): voll = Nachwuchs der Art typ setzt aus bzw. ohne typ wartet die Wellenuhr; dicht = zu viele Geschosse, normale Gegner verschieben den Schuss */
  const voll = function (typ) { return !!G.S.endlos && sys.endlosVoll(typ); };
  const dicht = function () { return !!G.S.endlos && sys.endlosDicht(); };
  const canFire = function (e) { return !G.S.test && !G.S.p.dead && !sys.blind(e) && e.y > 10 && e.y < V.H * 0.72 && !dicht(); };
  function countType(type) { let n = 0; for (const o of G.S.enemies) if (!o.dead && o.type === type) n++; return n; }

  /* Zerfall beim Abschuss (def.split). Nicht, wenn der Boss gerade gefallen ist, und nicht direkt am Spieler. */
  function splitEnemy(e) {
    const S = G.S;
    const s = e.def.split, p = S.p;
    if (S.bossSpawned && !S.boss) return;
    if (Math.abs(e.x - p.x) < 46 && Math.abs(e.y - p.y) < 46) return;
    if (voll(s.type)) return;
    for (let i = 0; i < s.n; i++) {
      const o = spawnBrood(s.type, e.x + (i % 2 ? 9 : -9) * e.z, e.y);
      o.vx = (i % 2 ? 1 : -1) * (95 + 30 * (i >> 1)); o.rot = rand(0, TAU);
    }
  }

  /* Bewegung und Feuer der neuen Gegnertypen: enemyAI[def.ai](e, dt, def, spieler). */
  const enemyAI = {
    /* Querläufer: kommt von der Seite, kreuzt und lässt Geschosse senkrecht fallen */
    cross: function (e, dt, d) {
      if (!e.init) {
        const left = e.x0 < W / 2;
        e.init = 1; e.dir = left ? 1 : -1; e.rot = -e.dir * 1.25; e.fireT = 0.45;
        e.y = sys.vonAussen(e.type, e.x0).y; e.x = left ? -25 : W + 25;
      }
      e.x += e.dir * d.speed * dt; e.y += 20 * dt;
      e.fireT -= dt;
      if (e.fireT <= 0 && !e.arm && e.x > 20 && e.x < W - 20 && canFire(e)) { e.fireT = d.gun.every * SP.foe('takt', G.S.stufe) * (e.feuerT || 1); const v = d.gun.speed * lvlV(); eShot(e.x, e.y + 8, downAim(e.x, e.y, v), v, shotOf(d.gun)); }
    },
    /* Minenleger: pendelt abwärts und setzt Minen ab */
    layer: function (e, dt, d) {
      const S = G.S;
      e.y += d.speed * dt; e.x = clampX(e.x0 + Math.sin(e.t * 1.1) * 80, 18);
      e.n = e.n || 0;
      if (e.y > 40 && e.y < V.H * 0.6 && e.n < d.lay.max && !S.p.dead) {
        e.fireT -= dt;
        if (e.fireT <= 0 && !voll(d.lay.type)) { e.fireT = d.lay.every; e.n++; spawnBrood(d.lay.type, e.x, e.y - e.r); FX.ring(e.x, e.y - e.r, 16, d.color, 0.25); }
      }
    },
    /* Mine: treibt, blinkt vor Ablauf der Zündzeit und zerplatzt dann in einen Geschosskreis; abschießbar */
    mine: function (e, dt, d) {
      const S = G.S;
      e.y += d.speed * dt; e.rot += 1.2 * dt;
      if (e.t < d.fuse) return;
      e.dead = true; e.gone = true; FX.boom(e.x, e.y, d.color, 1, e.r, { ringMax: 40 });
      if (!S.p.dead && e.y < V.H && !dicht()) for (let i = 0; i < d.blast.n; i++) eShot(e.x, e.y, i / d.blast.n * TAU + 0.39, d.blast.speed, shotOf(d.blast, '#ffb03d'));
    },
    /* Bollwerk: Schild zu = unverwundbar; öffnet zum Feuern und ist dann verwundbar */
    bulwark: function (e, dt, d) {
      if (e.t < 15) {
        if (e.y < e.ty) e.y += d.speed * dt;
        else { e.x += e.vx * 0.5 * dt; if (e.x < 30) e.vx = Math.abs(e.vx); else if (e.x > W - 30) e.vx = -Math.abs(e.vx); }
      } else e.y += d.speed * 1.4 * dt;
      const g = d.guard, was = e.block;
      e.block = e.t % (g.up + g.down) < g.up;
      if (was && !e.block) {
        FX.ring(e.x, e.y, e.r + 14, '#ffffff', 0.3);
        if (!e.arm && canFire(e)) { const v = d.gun.speed * lvlV(), n = SP.foe('faecher', G.S.stufe); fan(e.x, e.y + e.r, leadFrom(e.x, e.y, v), n, SP.FOE.luecke * (n - 1), v, shotOf(d.gun, '#c9dcff')); }
      }
    },
    /* Scherbe: stiebt seitlich weg und fällt schnell */
    shard: function (e, dt, d) {
      e.x += e.vx * dt; e.vx *= 1 - 1.4 * dt; e.y += d.speed * dt; e.rot += 5 * dt;
      if (e.x < 10) e.vx = Math.abs(e.vx); else if (e.x > W - 10) e.vx = -Math.abs(e.vx);
    },
    /* Brutschiff: hält oben, stößt Drohnenpaare aus (Schächte leuchten vorher), zieht danach ab */
    carrier: function (e, dt, d) {
      const S = G.S;
      const b = d.bay;
      e.n = e.n || 0;
      if (e.n >= b.max) { e.y += d.speed * dt; e.open = 0; return; }
      if (e.y < 100) { e.y += d.speed * dt; e.fireT = 1.6; return; }
      e.x += e.vx * 0.4 * dt; if (e.x < 50) e.vx = Math.abs(e.vx); else if (e.x > W - 50) e.vx = -Math.abs(e.vx);
      const an = sys.ansage(e, 0.7); e.fireT -= dt; e.open = e.fireT < an ? 1 - Math.max(0, e.fireT) / an : 0;
      if (e.fireT <= 0 && !voll(b.type)) {
        e.fireT = b.every; e.n++;
        if (!S.p.dead) for (let s = -1; s <= 1; s += 2) { spawnBrood(b.type, e.x + s * 22 * e.z, e.y + 6); FX.ring(e.x + s * 22 * e.z, e.y + 6, 14, d.color, 0.25); }
      }
    },
    /* Stachel: richtet sich aus (Ziellinie), rastet ein, stürzt senkrecht */
    lance: function (e, dt, d, p) {
      if (e.mode) { e.vy = Math.min(640, e.vy + 1600 * dt); e.y += e.vy * dt; return; }
      if (e.y < 62) { e.y += d.speed * dt; return; }
      e.aimT = (e.aimT || 0) + dt; e.aimV = e.aimV || sys.ansage(e, 0.9);   // aimV: Dauer der Ziellinie, nach zwei Dritteln rastet sie ein
      if (e.aimT < e.aimV * 2 / 3) { if (!p.dead) e.x += Math.max(-120 * dt, Math.min(120 * dt, p.x - e.x)); }
      else if (e.aimT >= e.aimV) { e.mode = 1; e.vy = 120; }
    },
    /* Elster: holt sich das nächste kleine Upgrade, flieht damit nach oben; ohne Beute kreist sie und zieht dann ab.
       Sie nimmt nur, was noch im Flug liegt – nie Besitz –, und nichts geht verloren: abgeschossen oder entkommen lässt sie es zurück. */
    thief: function (e, dt, d) {
      const S = G.S, L = e.loot;
      let tx = W / 2 + Math.sin(e.t * 1.3 + e.x0) * 130, ty = 120 + Math.sin(e.t * 2.1) * 40, v = d.speed;
      if (L) { tx = e.x + (e.x < W / 2 ? -30 : 30); ty = -200; v *= 0.8; }   // flieht langsamer, als sie kommt: Zeit zum Abschießen
      else if (e.t > 14) { ty = -200; v *= 1.3; }
      else {
        let bd = 1e9, u = null;
        for (const q of S.pickups) if (q.type !== 'weapon' && q.type !== 'wing' && q.y > 0) { const dd = (q.x - e.x) * (q.x - e.x) + (q.y - e.y) * (q.y - e.y); if (dd < bd) { bd = dd; u = q; } }
        if (u) { tx = u.x; ty = u.y - 14; if (bd < 26 * 26) { e.loot = u; S.pickups.splice(S.pickups.indexOf(u), 1); FX.ring(e.x, e.y, 24, d.color, 0.3); } }
      }
      const dx = tx - e.x, dy = ty - e.y, l = Math.sqrt(dx * dx + dy * dy) || 1, k = Math.min(1, 3 * dt);
      e.sx = (e.sx || 0) + (dx / l * v - (e.sx || 0)) * k; e.sy = (e.sy || 60) + (dy / l * v - (e.sy || 60)) * k;
      e.x += e.sx * dt; e.y += e.sy * dt;
      if (e.y < -45 && e.t > 2) {   // entkommen: die Beute bleibt zurück und fällt von oben wieder ins Bild
        e.dead = true; e.gone = true;
        if (L) { S.pickups.push({ type: L.type, x: Math.max(20, Math.min(W - 20, e.x)), y: -20, t: 0 }); e.loot = null; }
      }
    },
    /* Koppler: Paar mit Lichtbogen; dreht sich langsam umeinander und sinkt. Fällt einer, stürzt der andere ab. */
    pair: function (e, dt, d) {
      const Q = d.arc;
      if (!e.mate && !e.solo) {
        const o = spawnEnemy(e.type, e.x, e.y); o.mate = e; e.mate = o; o.x0 = e.x0 = clampX(e.x, 84); e.side = -1; o.side = 1;
      }
      if (e.solo || e.mate.dead) { e.solo = true; e.rot += 9 * dt; e.y += d.speed * 4 * dt; e.x += e.side * 40 * dt; return; }
      const a = 0.5 * Math.sin(e.t * 0.7), R = Math.min(1, e.t * 1.4) * Q.gap / 2;
      e.cy = (e.cy === undefined ? e.y : e.cy) + d.speed * dt; e.x = e.x0 + e.side * Math.cos(a) * R; e.y = e.cy + e.side * Math.sin(a) * R;
      if (e.side > 0) return;
      e.fireT -= dt;
      if (e.fireT <= 0 && e.y > 0 && !G.S.test) {
        e.fireT = sys.abstand(e, Q.on + Q.off, Q.off * 0.7, 'voll'); const m = e.mate;
        sys.eBeam({ style: 'arc', color: d.color, half: 5, warn: sys.ansage(e, Q.off * 0.7, 'voll'), fire: Q.on, dmg: Q.dmg, hit: Q.hit || d.hit, src: e, at: function (b) { if (m.dead) return false; b.x = e.x; b.y = e.y; b.a = Math.atan2(m.y - e.y, m.x - e.x); b.len = Math.sqrt((m.x - e.x) * (m.x - e.x) + (m.y - e.y) * (m.y - e.y)); } });
      }
    },
    /* Hüter: bleibt im Hintergrund und legt Lichtfäden auf die nächsten Gegner (e.ward: sie nehmen weniger Schaden) */
    ward: function (e, dt, d) {
      const S = G.S, Q = d.ward;
      if (e.t < 16) { if (e.y < 70) e.y += d.speed * dt; e.x = clampX(e.x0 + Math.sin(e.t * 0.8) * 90, 26); } else e.y -= d.speed * dt;
      if (e.y < -40 && e.t > 16) { e.dead = true; e.gone = true; return; }
      e.links = S.enemies.filter(function (o) { return !o.dead && !o.boss && o !== e && !o.def.ward && !o.def.solid && o.type !== 'mine' && (o.x - e.x) * (o.x - e.x) + (o.y - e.y) * (o.y - e.y) < Q.reach * Q.reach; })
        .sort(function (a, b) { return (a.x - e.x) * (a.x - e.x) + (a.y - e.y) * (a.y - e.y) - (b.x - e.x) * (b.x - e.x) - (b.y - e.y) * (b.y - e.y); }).slice(0, Q.n);
      for (const o of e.links) { o.ward = S.t + 0.05; o.wardTake = Q.take; }
    },
    /* Netzknoten der Arachne: gleitet auf seinen Platz (tx, ty), sinkt langsam, vergeht nach life Sekunden */
    node: function (e, dt, d) {
      if (e.tx !== undefined) { const k = Math.min(1, 6 * dt); e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k; e.ty += d.speed * dt; } else e.y += d.speed * dt;
      if (e.t > d.life) { e.dead = true; e.gone = true; }
    },
    /* zerstörbarer Meteorit (Gelände): treibt und dreht sich */
    rock: function (e, dt, d) { e.y += (e.vy || d.speed) * dt; e.x += (e.vxr || 0) * dt; e.rot += (e.spin || 0.4) * dt; },
    /* Geschütz: sitzt auf Gelände (e.host), dreht das Rohr begrenzt schnell zum Spieler und feuert in Rohrrichtung */
    turret: function (e, dt, d, p) {
      const S = G.S;
      const h = e.host;
      if (!h || h.dead) { e.dead = true; e.gone = true; return; }
      e.x = h.x + e.ox; e.y = h.y + e.oy;
      if (p.dead || e.y < -20) return;
      if (!(h.spiegel && e.fireT < sys.ansage(null, SP.TERRAIN.spiegel.zeigen)))   // Spiegelgasse: die gezeigte Bahn steht fest
        e.ang += Math.max(-d.gun.turn * dt, Math.min(d.gun.turn * dt, wrapA(leadFrom(e.x, e.y, d.gun.speed * lvlV()) - e.ang)));
      if (e.mid != null) e.ang = e.mid + Math.max(-1.35, Math.min(1.35, wrapA(e.ang - e.mid)));   // Wandgeschütz: nur in den Gang
      if (S.test || e.arm || e.y < 20 || e.y > V.H * 0.8) return;
      e.fireT -= dt;
      if (e.fireT <= 0 && !dicht()) {
        e.fireT = d.gun.every * SP.foe('takt', G.S.stufe);
        eShot(e.x + Math.cos(e.ang) * 20 * e.z, e.y + Math.sin(e.ang) * 20 * e.z, e.ang, d.gun.speed * lvlV(), shotOf(d.gun, '#ff9a6a'));
        S.eb[S.eb.length - 1].free = 0.25;   // kurz frei vom eigenen Sockel
      }
    }
  };

  /* ---------- Schritte der Simulation (Aufruf aus update in core.js) ---------- */
  function updateWaves(dt) {
    const S = G.S;
    /* Wellen */
    while (S.qi < S.queue.length && S.queue[S.qi].t <= S.t && !voll()) { const q = S.queue[S.qi++]; sys.armRoll(spawnEnemy(q.type, q.x), q.elite); }
    if (S.schl) sys.schleichSchritt(dt);   // js/game/schleichflug.js
    if (S.test) { // Testgelände: endlose, harmlose Ziele
      S.spT -= dt;
      if (S.spT <= 0 && S.enemies.length < 16) {
        S.spT = 0.9;
        const k = S.spK++ % 12, x = W * (0.12 + 0.76 * ((S.spK * 0.37) % 1));
        spawnEnemy(k === 5 ? 'jaeger' : k === 8 ? 'schuetze' : k === 11 ? 'panzer' : 'drone', x);
      }
    }
  }
  /* Geglättete Bewegung des Schiffs für den Vorhalt der Gegner (leadFrom) */
  function trackShip(dt) {
    const p = G.S.p, k = Math.min(1, dt * 5);
    p.avx = (p.avx || 0) + (Math.max(-300, Math.min(300, p.vx)) - (p.avx || 0)) * k; p.avy = (p.avy || 0) + (Math.max(-300, Math.min(300, p.vy)) - (p.avy || 0)) * k;
  }
  /* Faktor auf den Weg normaler Gegner: in der Kampagne nach der Mission, im Endlosmodus nach der Gefahr; tempo am Level (Testgelände, Proben) geht vor */
  sys.gegnerTempo = function () { return SP.ENEMY_SPEED * (G.S.endlos ? G.S.endlos.tempo : G.S.L.tempo || SP.foe('flug', G.S.stufe)); };
  function updateEnemies(real) {
    const S = G.S, p = S.p, bossAI = G.BOSS_AI, schnell = SP.ENEMY_SPEED * (S.endlos ? S.endlos.tempo : 1) - 1, flink = sys.gegnerTempo() / (1 + schnell);   // schnell: für Wächter und angesagte Stöße (Welpe, Verfolger eines Bosses, Stachel), flink: Zuschlag der Mission für alle übrigen
    trackShip(real); sys.updateSchilde(real);
    /* Gegner */
    for (const e of S.enemies) {
      if (e.dead) continue;
      S.wer = e.def.name; zielV = e.zielV;   // Urheber für den Bericht (bericht.js)
      const dt = sys.flow(e, real) * (e.hast || 1);   // Kälte und Festhalten: für den Gegner vergeht weniger oder keine Zeit; hast: Boss im Endlosmodus (endlos.js)
      const still = e.hold > S.t;     // Schütze mit eingerastetem Strahl: er bleibt stehen, damit der Strahl nicht wandert
      if (!still) e.t += dt;
      if (e.stoss) sys.rammKick(e, real);   // weggestoßen (rammen.js)
      if (e.flash > 0) e.flash -= real;
      if (dt === 0) { e.mvx = e.mvy = 0; }
      else if (still) { e.mvx = e.mvy = 0; if (e.arm) sys.updateArm(e, dt); }
      else if (e.boss) { bossAI[e.type](e, dt); sys.signatur(e, dt); }
      else {
        const d = e.def, sp = d.speed, mx = e.x, my = e.y;
        if (d.ai === 'straight') e.y += sp * dt;
        else if (d.ai === 'sine') { e.y += sp * dt; e.x = Math.max(14, Math.min(W - 14, e.x0 + Math.sin(e.t * 2.2) * 55)); }
        else if (d.ai === 'hover') {
          if (e.t < 9) {
            if (e.y < e.ty) e.y += sp * dt;
            else { e.x += e.vx * dt; if (e.x < 30) e.vx = Math.abs(e.vx); else if (e.x > W - 30) e.vx = -Math.abs(e.vx); }
          } else e.y += sp * 1.5 * dt;
        } else if (d.ai === 'home') {
          if (!p.dead && e.y < p.y - 30) {
            let da = aimFrom(e.x, e.y) - e.ang;
            while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
            e.ang += Math.max(-1.8 * dt, Math.min(1.8 * dt, da));
          }
          e.x += Math.cos(e.ang) * sp * dt; e.y += Math.sin(e.ang) * sp * dt; e.rot = e.ang - Math.PI / 2;
        } else if (enemyAI[d.ai]) enemyAI[d.ai](e, dt, d, p);
        /* Tempofaktor (SP.ENEMY_SPEED): der Weg dieses Bildes wird verlängert – so gilt er für jede Bewegungsart, ohne
           Schussfolgen zu ändern. Nicht für Gelände und nicht im ersten Bild (dort setzen manche Typen ihre Startposition). */
        if (!d.solid && !d.rand && e.t > dt * 1.5) { const k = e.guard || d.ai === 'welpe' || (e.brood && d.ai === 'renner') || (d.ai === 'lance' && e.mode) ? schnell : (1 + schnell) * flink - 1; e.x += (e.x - mx) * k; e.y += (e.y - my) * k; }
        if (e.t > dt * 1.5) { e.mvx = (e.x - mx) / dt; e.mvy = (e.y - my) / dt; }   // Bewegung dieses Bildes: Vorhalt des Scharfschützengewehrs
        if (e.arm) { if (!sys.blind(e)) sys.updateArm(e, dt); }
        else if (d.fire && !S.test && !sys.blind(e) && e.y > 10 && e.y < V.H * 0.72 && !p.dead) {
          e.fireT -= dt;
          if (e.fireT <= 0 && !dicht()) {
            e.fireT = d.fire.every * SP.foe('takt', S.stufe) * (e.feuerT || 1);
            const v = d.fire.speed * lvlV();
            if (d.fire.type === 'down') eShot(e.x, e.y + e.r, downAim(e.x, e.y, v), v, shotOf(d.fire));
            else if (d.fire.type === 'aim') eShot(e.x, e.y + e.r, leadFrom(e.x, e.y, v), v, shotOf(d.fire, '#ff7ad9'));
            else { const n = SP.foe('faecher', S.stufe); fan(e.x, e.y + e.r, leadFrom(e.x, e.y, v), n, SP.FOE.luecke * (n - 1), v, shotOf(d.fire, '#c9a6ff')); }
          }
        }
        if ((e.y > V.H + 50 || e.x < -60 || e.x > W + 60) && !d.nah) { e.dead = true; e.gone = true; continue; }
      }
      if (e.burnT > 0) {
        e.burnT -= real; sys.dot(e, e.burn * real);
        if (e.dead) continue;
        FX.burn(e, real);
        if (e.burnT <= 0) e.burn = 0;
      }
      e.accT -= real;
      if (e.acc > 0 && e.accT <= 0) sys.flushDmg(e);
      if (e.boss) sys.bodyHit(e, real);
      else if (e.def.nah) e.def.nah(e, real);   // eigene Regel für Berührung (schleichflug.js, kern.js)
      else sys.rammen(e, real);
      /* Wingmen: ein Zusammenstoß zerstört den Wingman (für den Rest der Mission) und den Gegner */
      if (!e.dead && !S.over && !e.def.rand && !e.def.nah && !e.schwarm) for (let wi = S.wings.length - 1; wi >= 0; wi--) {
        const w = S.wings[wi];
        if (sys.near(e, w.x, w.y, 6 * K.ship)) {
          S.wings.splice(wi, 1);
          FX.boom(w.x, w.y, S.ship.color, 1, 10, { extra: 6, shake: 5 }); FX.ring(w.x, w.y, 40, '#ff5566', 0.25); SP.audio.play('boom');
          S.texts.push({ x: w.x, y: w.y - 10, txt: 'WINGMAN LOST', color: '#ff5566', big: 'fund', life: 1.6, t0: S.t });
          if (!e.boss && !e.guard) { sys.kill(e); break; }
        }
      }
    }
    zielV = undefined; sys.rammMerken();
  }
  function updateEnemyShots(dt) {
    const S = G.S, p = S.p, real = dt;
    if (S.halt > 0) { S.halt -= dt; dt = 0; }   // Stillstand (Kronos): Geschosse bleiben kurz stehen
    /* Gegnergeschosse */
    sys.einschlagBild();
    for (const b of S.eb) {
      const bx = b.x, by = b.y;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.arm) { sys.steerEnemyShot(b, dt); if (b.dead) continue; }
      if (b.glut) { sys.glutball(b); if (b.dead) continue; }
      if (b.y > V.H + 20 || b.y < -40 || b.x < -20 || b.x > W + 20) { b.dead = true; continue; }
      if (sys.ebTerrain(b, dt)) { b.dead = true; if (b.y > 0 && b.y < V.H) FX.pop(b.x, b.y, b.color); continue; }   // zerplatzt an Wand oder Hindernis
      if (p.dead) continue;
      const dx = b.x - p.x, dy = b.y - p.y;
      if (p.skill === 'schild') { if (dx * dx + dy * dy < 32 * 32) { b.dead = true; FX.einschlag(b, true, false); } continue; }
      if (p.reflectT > 0 && !(p.aus > 0) && p.skill !== 'phase') { // Reflexionsschild wirft Geschosse als eigene zurück
        if (dx * dx + dy * dy < 30 * 30) {
          b.dead = true;
          S.pb.push({ x: b.x, y: b.y, vx: -b.vx * 1.6, vy: -b.vy * 1.6, form: 'orb', dmg: b.dmg * 2 + 10, r: 4.5 * K.shot, z: K.shot,
            pierce: 0, hit: null, life: 3, max: 3, burn: 0, explode: 0, color: '#9dffea', nocrit: true });
          FX.ring(b.x, b.y, 16, '#9dffea', 0.2);
          SP.audio.play('reflect');
        }
        continue;
      }
      sys.einschlag(b, bx, by);   // js/game/einschlag.js: jedes Geschoss endet am Schiff
    }
    sys.updateBeams(real);   // Strahlen, Lichtbögen und Fäden der Gegner
  }

  G.AI = enemyAI;
  Object.assign(sys, { buildQueue: buildQueue, zielRang: zielRang, shotV: lvlV, aimFrom: aimFrom, leadFrom: leadFrom, eShot: eShot, grundTempo: grundTempo, fan: fan, spawnEnemy: spawnEnemy, spawnBrood: spawnBrood, clampX: clampX, countType: countType,
    splitEnemy: splitEnemy, updateWaves: updateWaves, updateEnemies: updateEnemies, updateEnemyShots: updateEnemyShots });
})();
