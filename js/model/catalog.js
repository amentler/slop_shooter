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
     (Basiswaffe, deren Zweier- oder Dreier-Fusion, ohne Kern der Grundschuss), darauf kommen die Eigenschaften. Fusionen aus
     vier Basiswaffen folgen denselben Regeln; steckt keine dieser Eigenschaften darin, liegt ein Formgeber (SP.TRAITS.formen)
     auf der Dreier-Fusion der übrigen drei. Kennung = die Basiswaffen in der Folge von BASE_ORDER: sie hängt nur von den
     Zutaten ab, nicht vom Weg. Die Regelwerte stehen
     in SP.TRAITS (js/data/weapons.js).
       wave   – Geschosse pendeln seitlich um die Flugbahn; Strahlen schwenken hin und her
       homing – Geschosse lenken auf das nächste Ziel; Strahlen und Flammen richten sich selbst aus                  */
  const BASES = SP.BASE_ORDER, T = SP.TRAITS.base;
  BASES.forEach(function (b) { if (!SP.has(M, b) || M[b].from) throw new Error('Unbekannte Basiswaffe in BASE_ORDER: ' + b); });
  const OLD = BASES.filter(function (b) { return !SP.has(T, b); }), NEW = BASES.filter(function (b) { return SP.has(T, b); });
  const pairOf = function (a, b) {
    return Object.keys(M).filter(function (id) { const f = M[id].from; return f && f.length === 2 && f.indexOf(a) >= 0 && f.indexOf(b) >= 0; })[0];
  };
  /* Waffe aus genau diesen Basiswaffen (null = keine) */
  const ofSet = function (set) {
    if (set.length === 1) return M[set[0]];
    const id = set.join('_');
    if (SP.has(M, id)) return M[id];
    return M[Object.keys(M).filter(function (x) { const f = M[x].from; return f && f.length === set.length && set.every(function (b) { return f.indexOf(b) >= 0; }); })[0]] || null;
  };
  /* Verbote für Vierer (WAFFEN.md 2.5): Feuer braucht einen Träger, erst dann lässt es sich streuen, lenken oder zielen. */
  const banned = function (set) { return set.indexOf('flamme') >= 0 && !['kanone', 'blase', 'laser'].some(function (b) { return set.indexOf(b) >= 0; }); };
  /* Formgeber auf der Fusion der übrigen Zutaten */
  const FORMER = ['streu', 'gewehr', 'kanone'];
  const formed = function (set) {
    const f = FORMER.filter(function (b) { return set.indexOf(b) >= 0; })[0], F = SP.TRAITS.formen[f];
    const core = ofSet(set.filter(function (b) { return b !== f; })), m = {}, id = set.join('_');
    Object.keys(core.m).forEach(function (k) { m[k] = core.m[k]; });
    ['dmg', 'heat', 'rate', 'speed'].forEach(function (k) { if (F[k]) m[k] = (m[k] || 1) * F[k]; });
    if (F.arc) m.arc = F.arc;
    Object.keys(F.plus || {}).forEach(function (k) { m[k] = (m[k] || 0) + F.plus[k]; });
    M[id] = { name: F.pre + core.name, from: set.slice(), gen: true, color: core.color, c2: M[f].color, c3: core.c3, desc: core.name + ': ' + F.tip + '.', m: m };
  };
  /* Superwaffe: die Waffe src (Basiswaffe oder Zweier-Fusion) als aufgeladener, von Hand ausgelöster Schuss. Eine Ladung
     enthält den Schaden der Automatik-Waffe über die Ladezeit mal bonus; die Form der Entladung folgt aus Art und Zutaten. */
  const superOf = function (src, tags) {
    const L = T.lader, B = SP.WEAPON_BASE, m = {}, has = function (b) { return tags.indexOf(b) >= 0; };
    Object.keys(src.m).forEach(function (k) { m[k] = src.m[k]; });
    m.form = m.form || 'bullet';
    const n0 = 1 + (m.count || 0), rel = (m.dmg || 1) * (m.rate || 1) * n0, heatSec = (m.heat || 1) * (m.rate || 1) * n0 * L.heat;
    const time = Math.max(L.timeMin, Math.min(L.timeMax, L.time * Math.sqrt(rel))), total = rel * B.rate * time * L.bonus;
    let n = n0;
    if (m.form === 'beam') { m.burst = L.beam.burst; m.width = (m.width || 1) * L.beam.width; m.pierce = 99; }
    else if (m.form === 'flame') {
      n = n0 + L.flame.count; m.salvo = L.flame.salvo; m.size = (m.size || 1) * L.flame.size; m.range = (m.range || 1) * L.flame.range; m.arc = Math.max(m.arc || 0, L.flame.arc);
    } else if (has('streu')) { n = L.nova.count; m.arc = 2 * Math.PI * (n - 1) / n; m.pierce = (m.pierce || 0) + 2; }
    else if (has('kanone')) { m.salvo = L.hail.salvo; m.jitter = (m.jitter || 0) + L.hail.jitter; }
    else if (has('drohne')) { n = L.swarm.count; m.arc = L.swarm.arc; }
    else if (has('welle')) { n = L.front.count; m.arc = L.front.arc; }
    else { m.size = (m.size || 1) * L.single.size; m.pierce = (m.pierce || 0) + L.single.pierce; if (m.explode) m.explode = Math.round(m.explode * L.single.blast); }
    m.count = n - 1; m.charge = 1; m.rate = 1 / (time * B.rate);
    m.dmg = total / (n * (m.salvo || 1));
    m.heat = heatSec / (m.rate * n * (m.salvo || 1));
    return m;
  };
  const make = function (set) {
    if (set.indexOf('lader') >= 0) {   // aufladend: Superwaffe der Waffe aus den übrigen Zutaten
      const id = set.join('_'), src = ofSet(set.filter(function (b) { return b !== 'lader'; }));
      M[id] = { name: SP.TRAITS.names[id] || T.lader.pre + src.name, from: set.slice(), gen: true, color: src.color, c2: src.c2, c3: src.c3,
        desc: src.name + ': ' + T.lader.tip + '.', m: superOf(src, set) };
      return;
    }
    const olds = set.filter(function (b) { return OLD.indexOf(b) >= 0; }), has = function (b) { return set.indexOf(b) >= 0; };
    if (olds.length === set.length) { if (set.length > 3) formed(set); return; }   // Kombinationen ohne Eigenschaft: bis drei Zutaten von Hand definiert
    const core = olds.length ? ofSet(olds) : null;
    const m = {}, src = core ? core.m : {};
    Object.keys(src).forEach(function (k) { m[k] = src[k]; });
    m.form = m.form || 'bullet';
    const tips = [];
    if (has('welle')) { m.wave = 1; m.dmg = (m.dmg || 1) * T.welle.dmg; tips.push(m.form === 'beam' ? T.welle.tipBeam : T.welle.tip); }
    if (has('drohne')) {
      const steers = m.form === 'bullet' || m.form === 'orb';   // Geschosse lenken, Strahlen und Flammen richten sich nur aus
      m.homing = 1; m.dmg = (m.dmg || 1) * (steers ? T.drohne.dmg : T.drohne.dmgAim);
      if (steers) m.speed = (m.speed || 1) * T.drohne.speed;
      if (m.explode) m.explode = Math.round(m.explode * T.drohne.explode);
      tips.push(m.form === 'beam' || m.form === 'flame' ? T.drohne.tipAim : T.drohne.tip);
    }
    const id = set.join('_'), first = NEW.filter(has)[0], pre = function (b) { return has(b) ? T[b].pre : ''; };
    M[id] = {
      name: core ? pre('drohne') + pre('welle') + core.name : SP.TRAITS.solo[id],
      from: set.slice(), gen: true, color: core ? core.color : M[first].color, c2: core ? M[first].color : '#ffffff', c3: core ? core.c3 : M[first].c3,
      desc: (core ? core.name + ': ' : '') + tips.join(', ') + '.', m: m
    };
  };
  for (let a = 0; a < BASES.length; a++) for (let b = a + 1; b < BASES.length; b++) make([BASES[a], BASES[b]]);
  for (let a = 0; a < BASES.length; a++) for (let b = a + 1; b < BASES.length; b++) for (let c = b + 1; c < BASES.length; c++) make([BASES[a], BASES[b], BASES[c]]);
  for (let a = 0; a < BASES.length; a++) for (let b = a + 1; b < BASES.length; b++) for (let c = b + 1; c < BASES.length; c++) for (let d = c + 1; d < BASES.length; d++) {
    const set = [BASES[a], BASES[b], BASES[c], BASES[d]];
    if (banned(set)) continue;
    make(set);
    const m = M[set.join('_')].m;
    if (!m.charge) m.dmg = (m.dmg || 1) * SP.TRAITS.vierer;
  }

  /* ---------- Fusionswege ----------
     Einmal beim Laden berechnet: ROUTES[Fusion] = Liste von Zutaten-Paaren [Waffe, Waffe]; PAIRS['a|b'] = Fusion, die aus
     diesem Paar entsteht (bei mehreren die erste in der Reihenfolge von MODULES). Eine Zweier-Fusion entsteht aus ihren
     beiden Basiswaffen, eine Dreifach-Fusion aus jeder Zweier-Fusion ihrer Basiswaffen plus der fehlenden dritten, ein
     Vierer aus jeder Dreifach-Fusion plus der fehlenden vierten oder aus zwei Zweier-Fusionen. */
  const ROUTES = {}, PAIRS = {};
  const idOf = function (set) { const d = ofSet(set); return d ? Object.keys(M).filter(function (x) { return M[x] === d; })[0] : null; };
  const routesOf = function (id) {
    const d = M[id];
    if (!d.from) return [];
    if (d.from.length === 2) return [d.from.slice()];
    const out = [];
    Object.keys(M).forEach(function (t) {
      const f = M[t].from;
      if (!f || f.length >= d.from.length || f.some(function (b) { return d.from.indexOf(b) < 0; })) return;
      const rest = d.from.filter(function (b) { return f.indexOf(b) < 0; }), r = rest.length === 1 ? rest[0] : rest.length === f.length ? idOf(rest) : null;
      if (r && !out.some(function (x) { return x[0] === r && x[1] === t; })) out.push([t, r]);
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

  /* Raketen gibt es nicht mehr. Waffen aus alten Spielständen werden umgewandelt: der Raketenwerfer in die Fusion aus
     Energieblase und Flammenwerfer, eine Raketen-Fusion in ihre Waffe ohne den Raketen-Anteil. Andere Kennungen bleiben. */
  SP.migrateId = function (id) {
    if (SP.has(SP.WEAPON_ALIAS, id)) return SP.WEAPON_ALIAS[id];
    const parts = String(id).split('_');
    if (parts.indexOf('rakete') < 0) return id;
    const rest = parts.filter(function (b) { return b !== 'rakete'; });
    if (!rest.length) return SP.fusionOf('blase', 'flamme');
    return rest.length === 1 || SP.has(M, rest.join('_')) ? rest.join('_') : pairOf(rest[0], rest[1]) || id;
  };
  SP.migrateKey = function (k) { const p = String(k).split(':'); p[0] = SP.migrateId(p[0]); return p.join(':'); };

  /* ---------- Waffenschlüssel ---------- */
  /* Waffen werden als "id:stufe" geführt, z. B. "gewehr:2"; mit eingebauten Upgrades als
     "id:stufe:feuerrate:krit", z. B. "gewehr:2:3:1". Gleiche Schlüssel stapeln sich im Inventar. */
  SP.key = function (id, lvl, rate, crit) { return id + ':' + lvl + (rate || crit ? ':' + (rate || 0) + ':' + (crit || 0) : ''); };
  SP.parseKey = function (k) {
    const p = String(k).split(':'), lvl = Math.floor(+p[1]), up = function (v) { return Math.min(SP.WUP_MAX, Math.max(0, Math.floor(+v || 0))); };
    if (SP.has(SP.WEAPON_ALIAS, p[0])) p[0] = SP.WEAPON_ALIAS[p[0]];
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
