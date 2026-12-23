/* Waffenverzeichnis: vervollständigt die Waffendaten beim Laden (Farben, erzeugte Fusionen), prüft sie und kennt die Fusionswege. */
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

  /* Herstellungswege einer Fusion: Liste von Zutaten-Paaren [Modul, Modul]. */
  SP.fusionRoutes = function (id) {
    const d = SP.MODULES[id];
    if (!d.from) return [];
    if (d.from.length === 2) return [d.from.slice()];
    const out = [];
    Object.keys(SP.MODULES).forEach(function (t) {
      const f = SP.MODULES[t].from;
      if (!f || f.length !== 2 || d.from.indexOf(f[0]) < 0 || d.from.indexOf(f[1]) < 0) return;
      out.push([t, d.from.filter(function (b) { return f.indexOf(b) < 0; })[0]]);
    });
    return out;
  };

  /* ---------- Erzeugte Fusionen ----------
     Wellenlauf, Raketenwerfer und Suchdrohnen bringen je eine Eigenschaft mit (Wellenbahn, Rakete, Zielsuche), die sich
     mit jeder anderen Waffe kombinieren lässt. Ihre Fusionen werden nach festen Regeln erzeugt: Kern = die übrigen Zutaten
     (Basiswaffe oder deren Zweier-Fusion, ohne Kern die Pistole), darauf kommen die Eigenschaften.
       wave   – Geschosse pendeln seitlich um die Flugbahn; Strahlen schwenken hin und her
       rocket – langsamer Start, beschleunigt, explodiert; Strahl- und Flammenkerne werden zum Gefechtskopf der Rakete
       homing – Geschosse lenken auf das nächste Ziel; Strahlen und Flammen richten sich selbst aus                  */
  const OLD = ['kanone', 'gewehr', 'streu', 'laser', 'blase', 'flamme'], NEW = ['welle', 'rakete', 'drohne'];
  const BASES = OLD.concat(NEW);
  const pairOf = function (a, b) {
    return Object.keys(M).filter(function (id) { const f = M[id].from; return f && f.length === 2 && f.indexOf(a) >= 0 && f.indexOf(b) >= 0; })[0];
  };
  const SOLO = { welle_rakete: 'Wellenrakete', welle_drohne: 'Wellendrohne', rakete_drohne: 'Suchrakete', welle_rakete_drohne: 'Schlangenrakete' };
  const make = function (set) {
    const olds = set.filter(function (b) { return OLD.indexOf(b) >= 0; }), has = function (b) { return set.indexOf(b) >= 0; };
    if (olds.length === set.length) return;   // reine Alt-Kombinationen sind von Hand definiert
    const core = olds.length === 2 ? M[pairOf(olds[0], olds[1])] : olds.length === 1 ? M[olds[0]] : null;
    const m = {}, src = core ? core.m : {};
    Object.keys(src).forEach(function (k) { m[k] = src[k]; });
    m.form = m.form || 'bullet';
    const tips = [];
    if (has('rakete')) {
      const power = (m.dmg || 1) * (m.rate || 1);
      if (m.form === 'beam' || m.form === 'flame') {
        /* Gefechtskopf: die Rakete heizt je Sekunde so stark wie ihr Kern (× ROCKET.coreHeat); Flammen geben für die
           gewonnene Reichweite einen Teil ihres Nennschadens ab */
        const R = SP.ROCKET, hs = SP.HEAT[m.form] * (m.heat || 1) * (m.rate || 1);
        m.dmg = power / 0.5 * (m.form === 'flame' ? R.flame : R.beam); m.heat = hs * R.coreHeat / (SP.HEAT.bullet * 0.5);
        m.form = 'bullet'; m.rate = 0.5; delete m.width; delete m.range; delete m.jitter; m.speed = 0.5;
      } else { m.rate = (m.rate || 1) * 0.5; m.dmg = (m.dmg || 1) * 2.3; m.speed = (m.speed || 1) * 0.5; m.heat = (m.heat || 1) * 2.2; }
      m.explode = Math.max(m.explode || 0, 45) + 15; m.size = (m.size || 1) * 1.2; m.rocket = 1;
      tips.push('Raketen mit Explosion');
    }
    if (has('welle')) { m.wave = 1; m.dmg = (m.dmg || 1) * 1.15; tips.push(m.form === 'beam' ? 'der Strahl schwenkt hin und her' : 'fliegt in Schlangenlinien'); }
    if (has('drohne')) {
      m.homing = 1; m.dmg = (m.dmg || 1) * SP.HOMING_DMG;
      if (m.form === 'bullet' || m.form === 'orb') m.speed = (m.speed || 1) * 0.75;
      tips.push(m.form === 'beam' || m.form === 'flame' ? 'richtet sich selbst auf das nächste Ziel' : 'sucht sich das Ziel selbst');
    }
    const id = set.join('_'), first = NEW.filter(has)[0];
    M[id] = {
      name: core ? (has('drohne') ? 'Such-' : '') + (has('welle') ? 'Wellen-' : '') + (has('rakete') ? 'Raketen-' : '') + core.name : SOLO[id],
      from: set.slice(), gen: true, color: core ? core.color : M[first].color, c2: core ? M[first].color : '#ffffff', c3: core ? core.c3 : M[first].c3,
      desc: (core ? core.name + ': ' : '') + tips.join(', ') + '.', m: m
    };
  };
  for (let a = 0; a < BASES.length; a++) for (let b = a + 1; b < BASES.length; b++) make([BASES[a], BASES[b]]);
  for (let a = 0; a < BASES.length; a++) for (let b = a + 1; b < BASES.length; b++) for (let c = b + 1; c < BASES.length; c++) make([BASES[a], BASES[b], BASES[c]]);
})();
