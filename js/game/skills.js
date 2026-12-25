/* Schiffsfähigkeiten der neuen Schiffe: Zielerfassung (fokus), Magnetpuls (magnet), Doppelschlag (doppel), Entladung
   (entladung) und Volle Salve (vollsalve). Sie hängen sich an sys.useSkill, sys.updatePlayer und sys.updateDrops; die übrigen Fähigkeiten (schild,
   phase, overcharge) stehen in combat.js. Gezeichnet wird in js/gfx/skills.js. Kein Zufall außer in vorhandenen Aufrufen. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view;
  const use0 = sys.useSkill, player0 = sys.updatePlayer, drops0 = sys.updateDrops;
  const K = G.SKILLS = {
    fokus: { time: 4 },
    magnet: { time: 3, push: 170, reach: 2000 },
    doppel: { time: 3, every: 0.25, dmg: 2, min: 12, homing: 7, speed: 520 },   // dmg: Schaden je Sekunde als Vielfaches des Schadens aller Waffen
    vollsalve: { time: 5, clear: 150 },   // Überladung der Juggernaut: dazu voller Schild, Geschosse im Umkreis clear verglühen
    entladung: { n: 8, range: 330, dmg: 1.5, min: 30, clear: 26, cost: 0.4, show: 0.35 }   // dmg: je Ziel, in Sekunden Dauerfeuer aller Waffen; cost: Anteil des Speichers
  };

  /* Schaden aller Waffen pro Sekunde: daran wachsen Doppelschlag und Entladung mit der Bewaffnung mit. */
  function punch() { let d = 0; G.S.weapons.forEach(function (w) { d += w.dps; }); return d; }
  /* Die n nächsten sichtbaren Gegner im Umkreis r um den Punkt. */
  function nearest(x, y, r, n) {
    return G.S.enemies.filter(function (e) { return !e.dead && !e.tarn && e.y > -e.r && e.y < V.H + e.r; })
      .map(function (e) { return { e: e, d: Math.sqrt((e.x - x) * (e.x - x) + (e.y - y) * (e.y - y)) - e.r }; })
      .filter(function (o) { return o.d < r; }).sort(function (a, b) { return !!a.e.def.rand - !!b.e.def.rand || a.d - b.d; }).slice(0, n).map(function (o) { return o.e; });
  }

  const START = {
    fokus: function (p) { p.skill = 'fokus'; p.skillT = K.fokus.time; FX.ring(p.x, p.y, 120, G.S.ship.color, 0.4); },
    magnet: function (p) {
      p.skill = 'magnet'; p.skillT = K.magnet.time; FX.ring(p.x, p.y, K.magnet.push, G.S.ship.color, 0.5); FX.ring(p.x, p.y, 90, '#ffffff', 0.3);
      for (const b of G.S.eb) {   // Geschosse in der Nähe fliegen vom Schiff weg
        const dx = b.x - p.x, dy = b.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d > K.magnet.push) continue;
        const v = Math.max(200, Math.sqrt(b.vx * b.vx + b.vy * b.vy) * 1.3); b.vx = dx / d * v; b.vy = dy / d * v; b.homing = 0;
      }
    },
    doppel: function (p) { p.skill = 'doppel'; p.skillT = K.doppel.time; p.volley = 0; FX.ring(p.x, p.y, 70, G.S.ship.color, 0.35); },
    /* Volle Salve: läuft als Überladung (combat.js: keine Hitze, schnellere Schussfolge), füllt den Schild und räumt die Geschosse um das Schiff ab */
    vollsalve: function (p) {
      const S = G.S, Q = K.vollsalve;
      p.skill = 'overcharge'; p.skillT = Q.time; p.heat = 0; p.overheat = false; p.shield = S.maxShield;
      S.eb = S.eb.filter(function (b) { const dx = b.x - p.x, dy = b.y - p.y, weg = dx * dx + dy * dy < Q.clear * Q.clear; if (weg) FX.pop(b.x, b.y, b.color); return !weg; });
      FX.ring(p.x, p.y, Q.clear, S.ship.color, 0.5); FX.ring(p.x, p.y, 110, '#ffffff', 0.35); S.shake = Math.max(S.shake, 5);
    },    entladung: function (p) {
      const S = G.S, Q = K.entladung, full = S.st.energyCap > 0 ? Math.min(1, (p.energy + SP.ENERGY.skill) / S.st.energyCap) : 1,   // Stand vor dem Auslösen
        dmg = Math.max(Q.min, punch() * Q.dmg) * (0.5 + 0.5 * full);
      const list = nearest(p.x, p.y, Q.range, Q.n), path = [[p.x, p.y]];
      sys.stromZahle(Math.min(S.st.energyCap * Q.cost, p.energy - 1));   // nimmt, was da ist, leert den Speicher aber nie
      list.forEach(function (e) { path.push([e.x, e.y]); });
      S.eb = S.eb.filter(function (b) {   // Geschosse am Weg der Blitze und dicht am Schiff verglühen
        const dx = b.x - p.x, dy = b.y - p.y; let hit = dx * dx + dy * dy < 90 * 90;
        for (let i = 1; !hit && i < path.length; i++) hit = off(path[i - 1], path[i], b) < Q.clear;
        if (hit) FX.pop(b.x, b.y, b.color);
        return !hit;
      });
      list.forEach(function (e) { FX.ring(e.x, e.y, e.r + 14, S.ship.color, 0.3); sys.damage(e, dmg, false); });
      FX.ring(p.x, p.y, 90, S.ship.color, 0.4); S.shake = Math.max(S.shake, 6);
      S.arcs = { path: path, t: Q.show };
    }
  };
  /* Abstand des Punkts q von der Strecke a–b */
  function off(a, b, q) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((q.x - a[0]) * dx + (q.y - a[1]) * dy) / l));
    const u = q.x - a[0] - dx * k, v = q.y - a[1] - dy * k; return Math.sqrt(u * u + v * v);
  }

  sys.useSkill = function () {
    const S = G.S, p = S.p, k = S.ship.skill;
    if (!k || !START[k.id]) return use0();
    if (p.cd > 0 || p.dead || S.over || sys.stumm() || !sys.stromReicht(SP.ENERGY.skill)) return;
    p.cd = p.cdMax; SP.audio.play('skill', { id: k.id }); sys.stromZahle(SP.ENERGY.skill); START[k.id](p);
  };

  /* Zielerfassung: solange sie läuft, trifft jede Waffe kritisch; jedes Bild gesetzt, weil Upgrades die Waffen neu aufbauen. */
  function focus(on) {
    const S = G.S;
    S.weapons.forEach(function (w) {
      if (on) { if (w.crit0 === undefined) w.crit0 = w.crit; w.crit = 1; }
      else if (w.crit0 !== undefined) { w.crit = w.crit0; w.crit0 = undefined; }
    });
    S.crit = on ? 1 : S.st.crit;
  }
  function volley(dt) {
    const S = G.S, p = S.p, Q = K.doppel;
    p.volley -= dt;
    if (p.volley > 0 || S.over) return;
    p.volley += Q.every;
    const aims = nearest(p.x, p.y, 900, 2), dmg = Math.max(Q.min, punch() * Q.dmg * Q.every / 2);
    [-1, 1].forEach(function (side, i) {
      const e = aims[i] || aims[0], x = p.x + side * 6 * SP.SIZE.ship, y = p.y - 2 * SP.SIZE.ship, a = e ? Math.atan2(e.y - y, e.x - x) + side * 0.25 : -Math.PI / 2 + side * 0.15;
      S.pb.push({ x: x, y: y, vx: Math.cos(a) * Q.speed, vy: Math.sin(a) * Q.speed, form: 'orb', dmg: dmg, r: 4.5 * SP.SIZE.shot, z: SP.SIZE.shot, pierce: 0, hit: null, life: 2.5, max: 2.5,
        burn: 0, explode: 0, color: SP.shotColor(S.ship.color), homing: Q.homing, wave: 0, age: 0, ph: 0, tg: {}, nocrit: true });
    });
    SP.audio.play('wing');
  }
  sys.updatePlayer = function (dt) {
    const S = G.S, p = S.p, id = S.ship.skill && S.ship.skill.id;
    if (id === 'fokus') focus(p.skill === 'fokus' && !p.dead);
    if (S.arcs && (S.arcs.t -= dt) <= 0) S.arcs = null;
    player0(dt);
    if (p.skill === 'doppel' && !p.dead) volley(dt);
  };
  sys.updateDrops = function (dt) {
    const S = G.S, st = S.st, r = st.reach, c = st.coinReach;
    if (S.p.skill !== 'magnet') return drops0(dt);
    st.reach = st.coinReach = K.magnet.reach; drops0(dt); st.reach = r; st.coinReach = c;   // ein dabei eingesammeltes Upgrade setzt S.st neu, hier zählt der alte Stand
  };
})();
