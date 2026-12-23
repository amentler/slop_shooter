/* Waffenverzeichnis: vervollständigt die Waffendaten beim Laden (Farben, erzeugte Fusionen), prüft sie und kennt Fusionswege,
   Waffenschlüssel und Waffen-Drops. */
(function () {
  'use strict';
  const SP = window.SP, M = SP.MODULES;

  /* ---------- Startprüfung und Farben ----------
     Jede Waffe nennt color: [Hauptfarbe, Kernfarbe, Glutfarbe]; daraus werden color, c2 und c3. Fusionsrezepte
     dürfen nur bekannte Waffen nennen. */
  Object.keys(M).forEach(function (id) {
    const d = M[id], c = d.color;
    if (!Array.isArray(c) || !c[0]) throw new Error('Waffe ohne Farbe: ' + id);
    (d.from || []).forEach(function (b) { if (!SP.has(M, b)) throw new Error('Fusion aus unbekannter Waffe: ' + id + ' (' + b + ')'); });
    d.color = c[0]; d.c2 = c[1] || '#ffffff'; d.c3 = c[2] || '#ff3d2e';
  });

  /* ---------- Erzeugte Fusionen ----------
     Wellenlauf, Raketenwerfer und Suchdrohnen bringen je eine Eigenschaft mit (Wellenbahn, Rakete, Zielsuche), die sich
     mit jeder anderen Waffe kombinieren lässt. Ihre Fusionen werden nach festen Regeln erzeugt: Kern = die übrigen Zutaten
     (Basiswaffe oder deren Zweier-Fusion, ohne Kern die Pistole), darauf kommen die Eigenschaften. Die Regelwerte stehen
     in SP.TRAITS (js/data/weapons.js).
       wave   – Geschosse pendeln seitlich um die Flugbahn; Strahlen schwenken hin und her
       rocket – langsamer Start, beschleunigt, explodiert; Strahl- und Flammenkerne werden zum Gefechtskopf der Rakete
       homing – Geschosse lenken auf das nächste Ziel; Strahlen und Flammen richten sich selbst aus                  */
  const BASES = SP.BASE_ORDER, T = SP.TRAITS.base;
  BASES.forEach(function (b) { if (!SP.has(M, b) || M[b].from) throw new Error('Unbekannte Basiswaffe in BASE_ORDER: ' + b); });
  const OLD = BASES.filter(function (b) { return !SP.has(T, b); }), NEW = BASES.filter(function (b) { return SP.has(T, b); });
  const pairOf = function (a, b) {
    return Object.keys(M).filter(function (id) { const f = M[id].from; return f && f.length === 2 && f.indexOf(a) >= 0 && f.indexOf(b) >= 0; })[0];
  };
  const make = function (set) {
    const olds = set.filter(function (b) { return OLD.indexOf(b) >= 0; }), has = function (b) { return set.indexOf(b) >= 0; };
    if (olds.length === set.length) return;   // Kombinationen ohne Eigenschaft sind von Hand definiert
    if (set.some(function (b) { return M[b].noRule; })) return;   // Waffen ohne Regel-Fusionen (Kanone): nur die von Hand definierten
    const core = olds.length === 2 ? M[pairOf(olds[0], olds[1])] : olds.length === 1 ? M[olds[0]] : null;
    const m = {}, src = core ? core.m : {};
    Object.keys(src).forEach(function (k) { m[k] = src[k]; });
    m.form = m.form || 'bullet';
    const tips = [];
    if (has('rakete')) {
      const R = T.rakete, power = (m.dmg || 1) * (m.rate || 1);
      if (m.form === 'beam' || m.form === 'flame') {
        /* Gefechtskopf: die Rakete heizt je Sekunde so stark wie ihr Kern (× coreHeat); Flammen geben für die
           gewonnene Reichweite einen Teil ihres Nennschadens ab */
        const K = R.kopf, hs = SP.HEAT[m.form] * (m.heat || 1) * (m.rate || 1);
        m.dmg = power / K.rate * (m.form === 'flame' ? K.flame : K.beam); m.heat = hs * K.coreHeat / (SP.HEAT.bullet * K.rate);
        m.form = 'bullet'; m.rate = K.rate; delete m.width; delete m.range; delete m.jitter; m.speed = K.speed;
      } else { m.rate = (m.rate || 1) * R.rate; m.dmg = (m.dmg || 1) * R.dmg; m.speed = (m.speed || 1) * R.speed; m.heat = (m.heat || 1) * R.heat; }
      m.explode = Math.max(m.explode || 0, R.explodeMin) + R.explodeAdd; m.size = (m.size || 1) * R.size; m.rocket = 1;
      tips.push(R.tip);
    }
    if (has('welle')) { m.wave = 1; m.dmg = (m.dmg || 1) * T.welle.dmg; tips.push(m.form === 'beam' ? T.welle.tipBeam : T.welle.tip); }
    if (has('drohne')) {
      m.homing = 1; m.dmg = (m.dmg || 1) * T.drohne.dmg;
      if (m.form === 'bullet' || m.form === 'orb') m.speed = (m.speed || 1) * T.drohne.speed;
      tips.push(m.form === 'beam' || m.form === 'flame' ? T.drohne.tipAim : T.drohne.tip);
    }
    const id = set.join('_'), first = NEW.filter(has)[0], pre = function (b) { return has(b) ? T[b].pre : ''; };
    M[id] = {
      name: core ? pre('drohne') + pre('welle') + pre('rakete') + core.name : SP.TRAITS.solo[id],
      from: set.slice(), gen: true, color: core ? core.color : M[first].color, c2: core ? M[first].color : '#ffffff', c3: core ? core.c3 : M[first].c3,
      desc: (core ? core.name + ': ' : '') + tips.join(', ') + '.', m: m
    };
  };
  for (let a = 0; a < BASES.length; a++) for (let b = a + 1; b < BASES.length; b++) make([BASES[a], BASES[b]]);
  for (let a = 0; a < BASES.length; a++) for (let b = a + 1; b < BASES.length; b++) for (let c = b + 1; c < BASES.length; c++) make([BASES[a], BASES[b], BASES[c]]);

  /* ---------- Fusionswege ----------
     Einmal beim Laden berechnet: ROUTES[Fusion] = Liste von Zutaten-Paaren [Waffe, Waffe]; PAIRS['a|b'] = Fusion, die aus
     diesem Paar entsteht (bei mehreren die erste in der Reihenfolge von MODULES). Eine Zweier-Fusion entsteht aus ihren
     beiden Basiswaffen, eine Dreifach-Fusion aus jeder Zweier-Fusion ihrer Basiswaffen plus der fehlenden dritten. */
  const ROUTES = {}, PAIRS = {};
  const routesOf = function (id) {
    const d = M[id];
    if (!d.from) return [];
    if (d.from.length === 2) return [d.from.slice()];
    const out = [];
    Object.keys(M).forEach(function (t) {
      const f = M[t].from;
      if (!f || f.length !== 2 || d.from.indexOf(f[0]) < 0 || d.from.indexOf(f[1]) < 0) return;
      out.push([t, d.from.filter(function (b) { return f.indexOf(b) < 0; })[0]]);
    });
    return out;
  };
  Object.keys(M).forEach(function (id) {
    ROUTES[id] = routesOf(id);
    ROUTES[id].forEach(function (r) {
      [r[0] + '|' + r[1], r[1] + '|' + r[0]].forEach(function (k) { if (!SP.has(PAIRS, k)) PAIRS[k] = id; });
    });
  });
  /* Herstellungswege einer Fusion: Liste von Zutaten-Paaren [Waffe, Waffe] (eine Kopie – der Aufrufer darf sie ändern). */
  SP.fusionRoutes = function (id) { return SP.has(ROUTES, id) ? ROUTES[id].map(function (r) { return r.slice(); }) : []; };
  /* Welche Fusion entsteht aus diesen beiden Waffen? (null = keine) */
  SP.fusionOf = function (idA, idB) { const k = idA + '|' + idB; return SP.has(PAIRS, k) ? PAIRS[k] : null; };
  /* Mit welchen Basiswaffen lässt sich die Waffe id fusionieren? (leer = mit keiner) */
  SP.fusionPartners = function (id) {
    return Object.keys(M).filter(function (b) { return !M[b].from && b !== id && SP.fusionOf(id, b); });
  };
  /* Ist die Waffe id in ihren Fusionen eingeschränkt (sie oder eine ihrer Zutaten ist von den Regel-Fusionen ausgenommen)? */
  SP.fusionLimited = function (id) { return (M[id].from || [id]).some(function (b) { return !!M[b].noRule; }); };

  /* ---------- Waffenschlüssel ---------- */
  /* Waffen werden als "id:stufe" geführt, z. B. "gewehr:2"; mit eingebauten Upgrades als
     "id:stufe:feuerrate:krit", z. B. "gewehr:2:3:1". Gleiche Schlüssel stapeln sich im Inventar. */
  SP.key = function (id, lvl, rate, crit) { return id + ':' + lvl + (rate || crit ? ':' + (rate || 0) + ':' + (crit || 0) : ''); };
  SP.parseKey = function (k) {
    const p = String(k).split(':'), lvl = Math.floor(+p[1]), up = function (v) { return Math.min(SP.WUP_MAX, Math.max(0, Math.floor(+v || 0))); };
    return SP.has(SP.MODULES, p[0]) && lvl >= 1 && lvl <= SP.WEAPON_MAX_LVL ? { id: p[0], lvl: lvl, rate: up(p[2]), crit: up(p[3]) } : null;
  };

  /* ---------- Waffen-Drops ---------- */
  /* Zufälliger Waffen-Drop für eine Mission (missionNr 1-basiert): nur freigeschaltete Basiswaffen. */
  SP.rollWeaponDrop = function (missionNr) {
    const done = SP.completedCount(), row = SP.dropLevels(missionNr);
    const ids = Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from && SP.MODULES[id].unlock <= done; });
    const id = ids[Math.floor(Math.random() * ids.length)];
    let r = Math.random() * row.reduce(function (a, b) { return a + b; }, 0), lvl = 1;
    for (let i = 0; i < row.length; i++) { r -= row[i]; if (r < 0) { lvl = i + 1; break; } }
    return { id: id, lvl: Math.min(SP.WEAPON_MAX_LVL - 1, lvl) };   // die höchste Stufe entsteht nur durch Verschmelzen
  };
  /* Stufenverteilung der Waffen-Drops einer Mission (Gewichte für Stufe 1, 2, …; SP.WEAPON_DROP.lvl) und die höchste Stufe darin. */
  SP.dropLevels = function (missionNr) { const t = SP.WEAPON_DROP.lvl; return t[Math.max(0, Math.min(t.length, missionNr) - 1)]; };
  SP.dropMaxLvl = function (missionNr) { let m = 1; SP.dropLevels(missionNr).forEach(function (w, i) { if (w > 0) m = i + 1; }); return m; };
})();
