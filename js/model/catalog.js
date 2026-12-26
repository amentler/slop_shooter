/* Waffenverzeichnis: vervollständigt die Waffendaten beim Laden (Farben, erzeugte Fusionen), prüft sie und kennt Fusionswege,
   Waffenschlüssel und Waffen-Drops. */
(function () {
  'use strict';
  const SP = window.SP, M = SP.MODULES;

  /* Farbton 0–360 und Buntheit 0–255 einer Farbe #rrggbb */
  SP.hueOf = function (hex) {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, hi = Math.max(r, g, b), d = hi - Math.min(r, g, b);
    return { h: d ? ((hi === r ? (g - b) / d : hi === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360 : 0, d: d, hi: hi };
  };
  /* Farbe eines eigenen Projektils: gleiche Helligkeit und Buntheit, aber nie Gold, Rot oder Magenta (SP.PROJEKTIL) */
  SP.shotColor = function (hex, feuer) {
    const q = SP.hueOf(hex);
    if (q.d <= SP.PROJEKTIL.matt) return hex;
    for (const t of (feuer ? SP.PROJEKTIL.glut : []).concat(SP.PROJEKTIL.tabu)) {
      const h = q.h < 15 ? q.h + 360 : q.h;
      if (h < t[0] || h >= t[1]) continue;
      const z = t[2] + (h - t[0]) * (t[3] - t[2]) / (t[1] - t[0]);
      return '#' + [5, 3, 1].map(function (n) { const k = (n + z / 60) % 6; return ('0' + Math.round(q.hi - q.d * Math.max(0, Math.min(k, 4 - k, 1))).toString(16)).slice(-2); }).join('');
    }
    return hex;
  };

  /* ---------- Startprüfung und Farben ----------
     Jede Waffe nennt color: [Hauptfarbe, Kernfarbe, Glutfarbe]; daraus werden color, c2 und c3. Fusionsrezepte
     dürfen nur bekannte Waffen nennen. einzel: true = von Hand gebaute Waffe aus beliebig vielen Bausteinen (from):
     Sie entsteht nur aus genau diesem Satz, behält ihre eigenen Werte und erbt nichts. */
  Object.keys(M).forEach(function (id) {
    const d = M[id], c = d.color;
    if (!Array.isArray(c) || !c[0]) throw new Error('Weapon without color: ' + id);
    (d.from || []).forEach(function (b) { if (!SP.has(M, b)) throw new Error('Fusion of unknown weapon: ' + id + ' (' + b + ')'); });
    d.color = c[0]; d.c2 = c[1] || '#ffffff'; d.c3 = c[2] || '#ff3d2e';
  });

  /* ---------- Erzeugte Fusionen ----------
     Pendellauf, Raketenwerfer und Suchdrohnen bringen je eine Eigenschaft mit (Wellenbahn, Rakete, Zielsuche), die sich
     mit jeder anderen Waffe kombinieren lässt. Ihre Fusionen werden nach festen Regeln erzeugt: Kern = die übrigen Zutaten
     (Basiswaffe, deren Zweier- oder Dreier-Fusion, ohne Kern der Grundschuss), darauf kommen die Eigenschaften. Fusionen aus
     vier Basiswaffen folgen denselben Regeln; steckt keine dieser Eigenschaften darin, liegt ein Formgeber (SP.TRAITS.formen)
     auf der Fusion der übrigen Zutaten. Kennung = die Basiswaffen in der Folge von BASE_ORDER: sie hängt nur von den
     Zutaten ab, nicht vom Weg. Die Regelwerte stehen
     in SP.TRAITS (js/data/weapons.js).
       wave   – Geschosse pendeln seitlich um die Flugbahn; Strahlen schwenken hin und her
       homing – Geschosse lenken auf das nächste Ziel; Strahlen und Flammen richten sich selbst aus                  */
  const BASES = SP.BASE_ORDER, T = SP.TRAITS.base;
  BASES.forEach(function (b) { if (!SP.has(M, b) || (M[b].from && !M[b].grund)) throw new Error('Unknown base weapon in BASE_ORDER: ' + b); });
  const OLD = BASES.filter(function (b) { return !SP.has(T, b); }), NEW = BASES.filter(function (b) { return SP.has(T, b); });
  /* Kennung der Fusion aus genau diesen Basiswaffen (undefined = keine) */
  const BIT = {}, SETS = {};   // Zutaten als Bitmaske: unabhängig von der Reihenfolge und schnell
  BASES.forEach(function (b, i) { BIT[b] = 1 << i; });
  const setKey = function (set) { let m = 0; for (const b of set) m |= BIT[b]; return m; };
  Object.keys(M).forEach(function (id) { if (M[id].from && !M[id].einzel) { const k = setKey(M[id].from); if (!SP.has(SETS, k)) SETS[k] = id; } });
  const idOf = function (set) { return SETS[setKey(set)]; };
  const pairOf = function (a, b) { return idOf([a, b]); };
  /* Profil und Name, die eine Basiswaffe in erzeugte Fusionen einbringt (Feld kern) */
  const kern = function (b) {
    const d = M[b], k = d.kern;
    if (typeof k === 'string') return M[k];
    return k ? { name: d.name, color: d.color, c2: d.c2, c3: d.c3, m: k } : d;
  };
  /* Profil der Waffe aus genau diesen Zutaten */
  const ofSet = function (set) { return set.length === 1 ? kern(set[0]) : M[idOf(set)] || null; };
  /* Farbe einer erzeugten Fusion: die Farbe des Kerns, zur Farbe der hinzugekommenen Zutaten hin verschoben – so sieht man im
     Flug, dass etwas dazukam. Rohstoffe färben mit ihrer kräftigen Glutfarbe. */
  const tint = function (color, bs) {
    const rgb = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); };
    let v = rgb(color);
    bs.forEach(function (b) { const q = rgb(M[b].art === 'roh' ? M[b].c3 : M[b].color); v = v.map(function (x, i) { return x + (q[i] - x) * SP.TRAITS.tint / bs.length; }); });
    const lo = Math.min.apply(null, v), hi = Math.max.apply(null, v), top = Math.max(hi, 235), low = lo * 0.75;   // Mischen macht grau: Spreizung zurückholen
    return '#' + v.map(function (x) { return ('0' + Math.round(hi > lo ? low + (x - lo) * (top - low) / (hi - lo) : x).toString(16)).slice(-2); }).join('');
  };
  const enter = function (set, d) { const id = set.join('_'); d.name = SP.TRAITS.names[id] || d.name; M[id] = d; SETS[setKey(set)] = id; };
  const inSet = function (set) { return function (b) { return set.indexOf(b) >= 0; }; };
  const FORMER = ['streu', 'gewehr', 'kanone'];
  /* Welche Mengen gibt es als Waffe? Licht wirkt überall als Laser; der Energiestrahl steckt schon im Laser und, neben Feuer, im
     Flammenwerfer (siehe norm unten). Feuer und Eis heben sich auf. Rohstoffe allein ergeben keine Waffe – Feuer mit Elektro
     steht für den Flammenwerfer mit Elektro. */
  const RAW = BASES.filter(function (b) { return M[b].art === 'roh'; });
  const allowed = function (set) {
    const has = inSet(set);
    if (has('licht') || (has('strahl') && (has('laser') || (has('flamme') && set.length > 2))) || (has('flamme') && has('eis'))) return false;
    return !set.every(inSet(RAW)) || (set.length === 2 && has('flamme') && has('blitz'));
  };
  /* Formgeber f auf der Fusion core */
  const formed = function (set, core, f) {
    const F = SP.TRAITS.formen[f], m = {};
    Object.keys(core.m).forEach(function (k) { m[k] = core.m[k]; });
    ['dmg', 'heat', 'rate', 'speed'].forEach(function (k) { if (F[k]) m[k] = (m[k] || 1) * F[k]; });
    if (F.arc) m.arc = F.arc;
    Object.keys(F.plus || {}).forEach(function (k) { m[k] = (m[k] || 0) + F.plus[k]; });
    enter(set, { name: F.pre + core.name, from: set.slice(), gen: true, color: core.color, c2: M[f].color, c3: core.c3, desc: core.name + ': ' + F.tip + '.', m: m });
    M[set.join('_')].color = tint(core.color, [f]);
  };
  /* Eis oder Elektro auf der Waffe aus den übrigen Zutaten; false, wenn es die nicht gibt */
  const coated = function (set) {
    return ['blitz', 'eis'].filter(inSet(set)).some(function (b) {
      const core = ofSet(set.filter(function (x) { return x !== b; })), Q = SP.TRAITS.stoff[b], m = {};
      if (!core || core.m.form === 'aura') return false;
      Object.keys(core.m).forEach(function (k) { m[k] = core.m[k]; });
      const beam = m.form === 'beam' && !m.charge;
      m.dmg = (m.dmg || 1) * Q.dmg;
      if (Q.frost) m.frost = beam ? Q.frostMax : Math.max(Q.frostMin, Math.min(Q.frostMax, Q.frost / ((m.rate || 1) * Math.sqrt(1 + (m.count || 0)))));
      if (Q.chain) m.chain = beam ? Q.chainBeam : Q.chain;
      enter(set, { name: Q.pre + core.name, from: set.slice(), gen: true, color: tint(core.color, [b]), c2: M[b].color, c3: core.c3, desc: core.name + ': ' + Q.tip + '.', m: m });
      return true;
    });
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
    if (m.ring) m.ring = Math.round(m.ring * L.druck.ring);
    if (m.form === 'front') {
      const D = L.druck;
      n = n0 + (has('kanone') ? D.kanone : 0) + (has('streu') ? D.streu : 0) + (m.fern ? D.drohne : 0);
      m.size = D.size; m.speed = (m.speed || 1) * D.speed;
      if (!m.fern) {
        m.arc = has('gewehr') ? D.eng : D.arc; m.range = (m.range || 1) * D.range / (0.5 + 0.5 * D.size);
        if (has('streu')) m.reihe = D.reihe;
      }
      if (has('kanone')) { if (!m.fern) m.roll = D.roll; m.range = (m.range || 1) * (m.fern ? D.beben : D.naeher); }
    }
    else if (m.form === 'beam') {
      m.burst = L.beam.burst; m.width = (m.width || 1) * L.beam.width; if (m.pierce) m.pierce = 99;   // der reine Energiestrahl endet auch aufgeladen am ersten Ziel
      if (has('streu') && !m.count) { n = L.beam.streu; m.arc = L.beam.arc; m.width /= 2; }
      else if ((has('welle') || has('drohne')) && !m.count) { n = 2; m.arc = L.beam.arc / 2; m.width *= 0.7; }
    }
    else if (m.form === 'flame') {
      n = n0 + L.flame.count + (has('streu') ? 2 : 0); m.salvo = L.flame.salvo; m.size = (m.size || 1) * L.flame.size; m.range = (m.range || 1) * L.flame.range; m.arc = Math.max(m.arc || 0, L.flame.arc);
    } else if (has('streu')) {
      const ring = has('kanone') ? L.nova.zwei : L.nova.count;   // mit Schnellfeuer: zwei Ringe kurz nacheinander
      n = ring; m.arc = 2 * Math.PI * (n - 1) / n; m.pierce = (m.pierce || 0) + 2; if (has('kanone')) m.salvo = 2; m.wende = L.nova.wende;
    }
    else if (has('kanone')) {
      m.salvo = L.hail.salvo; m.jitter = (m.jitter || 0) + L.hail.jitter;
      if (n < 2 && (has('welle') || has('drohne'))) { n = 2; m.salvo /= 2; m.arc = 0.2; }
    }
    else if (has('drohne')) { n = L.swarm.count; m.arc = L.swarm.arc; m.wende = L.swarm.wende; }
    else if (has('welle')) { n = L.front.count; m.arc = L.front.arc; m.wende = L.front.wende; }
    else { m.size = (m.size || 1) * L.single.size; m.pierce = (m.pierce || 0) + L.single.pierce; if (m.explode) m.explode = Math.round(m.explode * L.single.blast); }
    m.count = n - 1; m.charge = 1; m.rate = 1 / (time * B.rate);
    m.dmg = total * (m.homing && (m.form === 'bullet' || m.form === 'orb') ? L.swarm.such : 1) * (m.salvo > 1 && has('kanone') && !has('streu') && (m.form === 'bullet' || m.form === 'orb') ? L.hail.dmg : 1) / (n * (m.salvo || 1));
    m.heat = heatSec / (m.rate * n * (m.salvo || 1));
    return m;
  };
  /* Stoßwelle: mit Energieblase oder Energiestrahl trägt deren Waffe Ringwellen (ring), sonst wird jede Zutat Teil der Front */
  const stossen = function (set) {
    const rest = set.filter(function (b) { return b !== 'stoss'; }), has = inSet(set), m = {}, X = SP.TRAITS.ring, F = SP.TRAITS.front;
    if (has('blase') || has('strahl')) {
      const core = ofSet(rest);
      if (!core) return;
      Object.keys(core.m).forEach(function (k) { m[k] = core.m[k]; });
      m.ring = m.form === 'beam' ? X.strahl : X.radius; m.dmg = (m.dmg || 1) * X.dmg;
      if (has('laser')) m.blend = SP.ERBE.blend.blend;
      enter(set, { name: X.pre + core.name, from: set.slice(), gen: true, color: tint(core.color, ['stoss']), c2: M.stoss.color, c3: core.c3, desc: core.name + ': ' + X.tip + '.', m: m });
      return;
    }
    const zu = Object.keys(F).filter(has), base = M.stoss.m, main = F[zu[0]], farbe = has('flamme') ? 'flamme' : zu[0];   // Feuer färbt jede Front: Violett oder Grün neben Glut ergäbe Pink oder Gold
    Object.keys(base).forEach(function (k) { m[k] = base[k]; });
    zu.forEach(function (b) {
      const q = F[b];
      ['dmg', 'rate', 'heat', 'arc', 'range', 'speed'].forEach(function (k) { if (q[k]) m[k] = (m[k] || 1) * q[k]; });
      Object.keys(q.plus || {}).forEach(function (k) { m[k] = (m[k] || 0) + q.plus[k]; });
      Object.keys(q.min || {}).forEach(function (k) { m[k] = Math.max(m[k] || 0, q.min[k]); });
      Object.assign(m, q.setzt || {});
    });
    enter(set, { name: zu.slice(1).reverse().map(function (b) { return F[b].pre; }).join('') + main.name, from: set.slice(), gen: true, color: zu.length > 1 ? tint(F[farbe].color, zu.filter(function (b) { return b !== farbe; })) : main.color,
      c2: '#ffffff', c3: has('flamme') ? M.flamme.c3 : M.stoss.c3, desc: 'Shockwave: ' + zu.map(function (b) { return F[b].tip; }).join('; ') + '.', m: m });
  };
  /* Gummigeschoss auf der Waffe aus den übrigen Zutaten: Sie behält ihr Profil und prallt ab (Strahlen knicken, Fronten kehren um). */
  const federnd = function (set) {
    const core = ofSet(set.filter(function (b) { return b !== 'gummi'; })), Q = SP.TRAITS.gummi, m = {};
    if (!core || core.m.form === 'aura') { coated(set); return; }   // nur Rohstoffe: Der Gummiball selbst trägt sie
    Object.keys(core.m).forEach(function (k) { m[k] = core.m[k]; });
    const art = Q.art[m.form] || Q.art.schuss;
    m.prall = m.form === 'front' ? Q.front : Q.prall; m.dmg = (m.dmg || 1) * Q.dmg * (m.form === 'beam' && m.count ? Q.bund : 1);
    enter(set, { name: art[0] + core.name, from: set.slice(), gen: true, color: Q.farbe[set.join('_')] || tint(core.color, ['gummi']), c2: M.gummi.color, c3: core.c3, desc: core.name + ': ' + art[1] + '.', m: m });
  };
  /* Gummi mit Elektro: Jeder Treffer lähmt, springt über und prallt ab, gleich was sonst noch darin steckt. */
  const schock = function (d) { const X = SP.TRAITS.gummi.schock; Object.keys(X).forEach(function (k) { d.m[k] = Math.max(d.m[k] || 0, X[k]); }); };
  const make = function (set) {
    if (idOf(set) && set.indexOf('gummi') >= 0) return;   // von Hand gebaut
    if (set.indexOf('lader') >= 0) {   // aufladend: Superwaffe der Waffe aus den übrigen Zutaten
      const rest = set.filter(function (b) { return b !== 'lader'; });
      const src = ofSet(rest);
      if (!src || src.m.form === 'aura') { coated(set); return; }
      const m = superOf(src, set);
      enter(set, { name: T.lader.pre + src.name, from: set.slice(), gen: true, color: tint(src.color, ['lader']), c2: src.c2, c3: src.c3,
        desc: src.name + ': ' + T.lader.tip + '.' + (m.roll ? T.lader.tipRoll : '') + (m.reihe ? T.lader.tipReihe : ''), m: m });
      return;
    }
    if (set.indexOf('gummi') >= 0) { federnd(set); return; }
    if (set.indexOf('stoss') >= 0) { stossen(set); return; }
    const olds = set.filter(function (b) { return OLD.indexOf(b) >= 0; }), has = function (b) { return set.indexOf(b) >= 0; };
    if (olds.length === set.length) {   // Kombinationen ohne Eigenschaft sind von Hand definiert – außer Formgeber auf neuen Zweiern
      if (idOf(set)) return;
      if ((has('flamme') || has('laser')) && coated(set)) return;   // Flammenwerfer und Laser haben eigene Waffen mit jedem Formgeber: die behalten ihre Form
      for (let i = 0; i < FORMER.length; i++) {
        const f = FORMER[i], rest = set.filter(function (b) { return b !== f; }), c = rest.length < set.length && ofSet(rest);
        if (c && c.m.form !== 'aura' && !(f === 'kanone' && c.m.form === 'beam')) { formed(set, c, f); return; }
      }
      coated(set);
      return;
    }
    const core = olds.length ? ofSet(olds) : null;
    if (olds.length && (!core || core.m.form === 'aura')) { coated(set); return; }   // nur Rohstoff neben Welle und Suche
    const m = {}, src = core ? core.m : {};
    Object.keys(src).forEach(function (k) { m[k] = src[k]; });
    m.form = m.form || 'bullet';
    const tips = [];
    if (has('welle')) { m.wave = 1; m.dmg = (m.dmg || 1) * T.welle.dmg; tips.push(m.form === 'beam' ? has('gewehr') && has('laser') ? T.welle.tipRail : T.welle.tipBeam : T.welle.tip); }
    if (has('drohne')) {
      const steers = m.form === 'bullet' || m.form === 'orb';   // Geschosse lenken, Strahlen und Flammen richten sich nur aus
      m.homing = 1; m.dmg = (m.dmg || 1) * (steers ? T.drohne.dmg : T.drohne.dmgAim);
      if (steers) m.speed = (m.speed || 1) * T.drohne.speed;
      if (m.explode) m.explode = Math.round(m.explode * T.drohne.explode);
      const two = !steers && has('gewehr') && !m.count;   // zielt schon selbst: der Strahl teilt sich in zwei
      if (two) { m.count = 1; m.arc = T.drohne.zwei.arc; m.dmg *= T.drohne.zwei.dmg; m.heat = (m.heat || 1) * T.drohne.zwei.heat; m.width = (m.width || 1) * T.drohne.zwei.width; }
      if (!two && m.form === 'beam' && has('gewehr')) { const n = 1 + m.count; m.count = n; m.dmg *= n / (n + 1); m.heat = (m.heat || 1) * n / (n + 1); }   // schon ein Fächer: ein Strahl mehr
      tips.push(two ? T.drohne.tipZwei : steers ? T.drohne.tip : T.drohne.tipAim);
    }
    const id = set.join('_'), first = NEW.filter(has)[0], pre = function (b) { return has(b) ? T[b].pre : ''; };
    enter(set, {
      name: core ? pre('drohne') + pre('welle') + core.name : SP.TRAITS.solo[id],
      from: set.slice(), gen: true, color: core ? tint(core.color, NEW.filter(function (b) { return b !== 'lader' && has(b); })) : tint(M[first].color, NEW.filter(function (b) { return b !== first && has(b); })), c2: core ? M[first].color : '#ffffff', c3: core ? core.c3 : M[first].c3,
      desc: (core ? core.name + ': ' : '') + tips.join(', ') + '.', m: m
    });
  };
  const power = function (m) { return (m.dmg || 1) * (m.rate || 1) * (1 + (m.count || 0)); };
  /* Boden (SP.TRAITS.boden): hebt den Schaden der erzeugten Fusion id auf den ihrer stärksten vergleichbaren Zutat. Aufgerufen, wenn das Erbe steht (traits.js). */
  SP.boden = function (id) {
    const d = M[id], F = SP.TRAITS.boden, kraft = function (m) { return power(m) * (m.salvo || 1); }, art = function (m) { return m.form || 'bullet'; };
    if (!d.gen || d.from.length > 4) return;
    let soll = 0; const lenkt = d.m.homing && (art(d.m) === 'bullet' || art(d.m) === 'orb');
    d.from.forEach(function (b) {
      const t = ofSet(d.from.filter(function (x) { return x !== b; }));
      if (!t || art(t.m) !== art(d.m) || !t.m.charge !== !d.m.charge || !t.m.fern !== !d.m.fern || t.m.form === 'aura') return;
      soll = Math.max(soll, (d.m.prall && art(d.m) === 'beam' && d.m.count && !t.m.count ? SP.TRAITS.gummi.bund : 1) * kraft(t.m) * (b === 'gummi' ? F.gummi : b === 'drohne' ? (lenkt ? F.such : F.ziel) : F.plus));
    });
    if (soll > kraft(d.m)) d.m.dmg = (d.m.dmg || 1) * soll / kraft(d.m);
  };
  const combine = function (set) { if (allowed(set)) { make(set); if (idOf(set) && inSet(set)('gummi') && inSet(set)('blitz')) schock(M[idOf(set)]); } };
  const vierer = function (set) {
    combine(set);
    /* Kein Vierer ist ein Rückschritt: Zielsuchende bekommen einen festen Zuschlag, die übrigen werden angehoben, bis sie
       ihre stärkste Zutat um vierer.plus übertreffen – wer schon darüber liegt, bekommt nichts dazu. Eine Front trifft ganze Gruppen und misst sich nur an den Fronten unter ihren Zutaten.
       Mit Gummigeschoss zählt die Waffe ohne es nur mit dessen Abschlag: Den Rest bringen die Abpraller. */
    const w = M[set.join('_')], V4 = SP.TRAITS.vierer, gummi = inSet(set)('gummi'), Q = SP.TRAITS.gummi;
    if (!w || w.m.charge) return;
    const best = Math.max.apply(null, set.map(function (b) { if (b === 'stoss' && w.m.form === 'front') return 0; const t = ofSet(set.filter(function (x) { return x !== b; })); return t && !t.m.charge && t.m.form !== 'aura' ? power(t.m) * (b === 'gummi' ? Q.dmg : 1) : 0; }));
    const stoss = set.indexOf('stoss') >= 0 && (w.m.homing || w.m.fern);   // sucht selbst und bebt: fester Zuschlag
    w.m.dmg = (w.m.dmg || 1) * (stoss ? V4.plus : w.m.homing ? (gummi ? Q.such : V4.such) : Math.max(1, best * V4.plus / power(w.m)));
  };
  /* Alle Mengen aus n Basiswaffen ohne Gummigeschoss, in der Folge von BASE_ORDER. Mit ihm entsteht alles erst danach: So bleibt die
     Reihenfolge der übrigen Waffen, wie sie vor ihm war. */
  const mengen = function (n) {
    const ohne = BASES.filter(function (b) { return b !== 'gummi'; }), out = [];
    const weiter = function (i, set) { if (set.length === n) { out.push(set); return; } for (let k = i; k < ohne.length; k++) weiter(k + 1, set.concat(ohne[k])); };
    weiter(0, []);
    return out;
  };
  const mitGummi = function (set) { return BASES.filter(inSet(set.concat('gummi'))); };
  mengen(2).forEach(combine); mengen(3).forEach(combine); mengen(4).forEach(vierer);
  mengen(1).map(mitGummi).forEach(combine); mengen(2).map(mitGummi).forEach(combine); mengen(3).map(mitGummi).forEach(vierer);

  /* Stoffe färben kräftig (SP.STOFF.farbe): Jede erzeugte Waffe mit Feuer, Eis, Elektro oder Licht nimmt den Ton eines ihrer Stoffe, der sich von ihren Zutaten und
     ihren Geschwistern (ein Baustein getauscht) am meisten abhebt; ein zweiter Stoff färbt den Kern, der Ton selbst die Spur. Von Hand gebaute behalten ihre Farben. */
  (function () {
    const F = SP.STOFF.farbe, STOFFE = Object.keys(F), hart = function (d) { const f = d.m.form || 'bullet'; return f === 'beam' || f === 'flame' ? 'strahl' : 'schuss'; };
    const rgb = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }, weit = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
    const mische = function (a, b, k) { const v = rgb(b); return '#' + rgb(a).map(function (x, i) { return ('0' + Math.round(x + (v[i] - x) * k).toString(16)).slice(-2); }).join(''); };
    const fertig = {}, ids = Object.keys(M).filter(function (id) { const d = M[id]; return d.from && !d.einzel; }).sort(function (a, b) { return M[a].from.length - M[b].from.length; });
    ids.forEach(function (id) {
      const d = M[id], s = STOFFE.filter(function (x) { return d.from.indexOf(x) >= 0; }), art = hart(d), feuer = s.indexOf('flamme') >= 0;
      if (!d.gen || !s.length) return;
      const nah = [], voll = setKey(d.from), farbe = function (z) { if (z && z !== id && M[z]) nah.push(rgb(M[z].color)); };
      d.from.forEach(function (b) {
        const rest = voll & ~BIT[b]; farbe(SETS[rest]);
        BASES.forEach(function (x) { const z = !(rest & BIT[x]) && x !== b && SETS[rest | BIT[x]]; if (z && fertig[z]) farbe(z); });
      });
      let best = null, bd = -1, von = '';
      s.forEach(function (x) { F[x][art].forEach(function (t) {
        let c = mische(t, d.color, SP.STOFF.kern); if (art === 'schuss') c = SP.shotColor(c, feuer);
        const v = rgb(c), a = nah.reduce(function (m, n) { return Math.min(m, weit(v, n)); }, 999);
        if (a > bd) { bd = a; best = c; von = x; }
      }); });
      const zwei = s.filter(function (x) { return x !== von; })[0];
      d.color = best; d.c3 = F[von][art][0]; d.c2 = zwei ? F[zwei][art][1] : F[von].hell; fertig[id] = true;
    });
  })();
  Object.keys(M).forEach(function (id) {   // Projektile: Farben für Symbol, Knopf, Schuss und Spur zugleich
    const d = M[id], f = d.m.form || 'bullet';
    if (f === 'bullet' || f === 'orb' || f === 'front') { d.color = SP.shotColor(d.color, (d.from || []).indexOf('flamme') >= 0); d.c2 = SP.shotColor(d.c2); d.c3 = SP.shotColor(d.c3); }
  });
  Object.keys(SP.TRAITS.names).forEach(function (id) { if (!SP.has(M, id)) throw new Error('Name without weapon: ' + id); });
  Object.keys(SP.EIGENHEIT).forEach(function (id) { if (!SP.has(M, id)) throw new Error('Unknown weapon in EIGENHEIT: ' + id); Object.assign(M[id].m, SP.EIGENHEIT[id]); });

  /* ---------- Fusionswege ----------
     Einmal beim Laden berechnet: ROUTES[Fusion] = Liste von Zutaten-Paaren [Waffe, Waffe]; PAIRS['a|b'] = Fusion, die aus
     diesem Paar entsteht (bei mehreren die erste in der Reihenfolge von MODULES). Eine Zweier-Fusion entsteht aus ihren
     beiden Basiswaffen, eine Dreifach-Fusion aus jeder Zweier-Fusion ihrer Basiswaffen plus der fehlenden dritten, ein Vierer aus
     jeder Dreifach-Fusion plus der fehlenden vierten oder aus zwei Zweier-Fusionen. Dazu:
       Licht   leistet neben jeder Waffe dasselbe wie der Laser (Licht + Energieblase = Photonengeschoss);
       Feuer   und Flammenwerfer leisten neben jeder Waffe dasselbe; zwei Rohstoffe allein verbinden sich nicht.
     SP.fusionOf nimmt darüber hinaus jedes Paar, dessen Zutaten zusammen eine Waffe ergeben, auch wenn beide etwas gemeinsam haben
     (Railgun + Splitterlauf = Prismen-Railgun); was doppelt ist, zählt einmal.
     Suchdrohnen dürfen als fünfter Baustein dazu, siehe unten. Von Hand gebaute Waffen (einzel) entstehen aus genau ihrem Satz, auch
     aus fünf oder sechs Bausteinen; ROUTES nennt für sie die Teilungen in zwei Waffen mit höchstens vier Bausteinen.
     Der billigste Weg steht vorn: ihn nennt auch das Zerlegen, sonst käme dabei mehr heraus, als hineingesteckt wurde. */
  const ROUTES = {}, COST = {}, ORDER = {};
  Object.keys(M).forEach(function (id, i) { ORDER[id] = i; });
  const raw = function (id) { return M[id].art === 'roh'; };
  const routesOf = function (id) {
    const d = M[id], base = [], out = [];
    if (!d.from) return [];
    if (d.einzel) {
      const n = d.from.length, teil = function (s) { return s.length === 1 ? s[0] : s.length <= 4 ? idOf(s) : undefined; };
      for (let m = 1; m < 1 << n; m++) {
        const v = d.from.filter(function (b, i) { return m >> i & 1; }), r = d.from.filter(function (b, i) { return !(m >> i & 1); });
        if (v.length < r.length || (v.length === r.length && !(m & 1))) continue;   // jede Teilung einmal, die größere Hälfte vorn
        const t = teil(v), u = teil(r); if (t && u) base.push([t, u]);
      }
    } else if (d.from.length === 2) base.push(d.from.slice());
    else {
      d.from.forEach(function (b) { const t = idOf(d.from.filter(function (x) { return x !== b; })); if (t) base.push([t, b]); });
      if (d.from.length === 4) for (let i = 1; i < 4; i++) {
        const t = idOf([d.from[0], d.from[i]]), u = idOf(d.from.filter(function (x, j) { return j && j !== i; }));
        if (t && u) base.push([t, u]);
      }
      base.sort(function (x, y) { return ORDER[x[0]] - ORDER[y[0]]; });
    }
    base.forEach(function (r) {
      if (r[0] === 'flamme' || (r[0] === 'laser' && r[1] !== 'flamme')) r = [r[1], r[0]];   // die ersetzbare Zutat hinten; Flamme + Laser: Hitzestrahl
      const a = r[0], b = r[1];
      if (b === 'flamme' && id !== 'flammenwerfer') { if (!raw(a)) out.push(r); out.push([a, 'flammenwerfer']); }
      else out.push(r);
      if (b === 'laser' && a !== 'laser' && !raw(a)) out.push([a, 'licht']);
      if (a === 'laser' && b === 'flamme') out.push(['flammenwerfer', 'licht']);
    });
    return out;
  };
  /* Wert der Bausteine einer Waffe: Kaufpreis, bei Fusionen der billigste Weg */
  SP.baseCost = function (id) {
    if (!SP.has(COST, id)) COST[id] = !M[id].from ? M[id].price : Math.min.apply(null, routesOf(id).map(function (r) { return SP.baseCost(r[0]) + SP.baseCost(r[1]); }));
    return COST[id];
  };
  const wege = function (id) {
    const sum = function (r) { return SP.baseCost(r[0]) + SP.baseCost(r[1]); };
    ROUTES[id] = routesOf(id).map(function (r, i) { return { r: r, i: i }; }).sort(function (a, b) { return sum(a.r) - sum(b.r) || a.i - b.i; }).map(function (x) { return x.r; });
    if (M[id].from && !ROUTES[id].length) throw new Error('Fusion without a route: ' + id);
  };
  Object.keys(M).forEach(wege);
  /* Herstellungswege einer Fusion: Liste von Zutaten-Paaren [Waffe, Waffe] (eine Kopie – der Aufrufer darf sie ändern). */
  SP.fusionRoutes = function (id) { return SP.has(M, id) && M[id] && SP.has(ROUTES, id) ? ROUTES[id].map(function (r) { return r.slice(); }) : []; };
  /* Zutaten als Bitmaske. norm: Licht zählt als Laser; der Energiestrahl geht im Laser und neben Feuer im Flammenwerfer auf. */
  const MASK = {}, BYMASK = {}, BITS = [];   // BITS = MASK in der Reihenfolge von ALL
  const norm = function (m) {
    if (m & BIT.licht) m = m & ~BIT.licht | BIT.laser;
    if (m & BIT.strahl && (m & BIT.laser || (m & BIT.flamme && m & ~(BIT.flamme | BIT.strahl)))) m &= ~BIT.strahl;
    return m;
  };
  Object.keys(M).forEach(function (id) {
    MASK[id] = SP.has(BIT, id) ? BIT[id] : M[id].from.reduce(function (s, b) { return s | BIT[b]; }, 0);

    if (!raw(id) && !SP.has(BYMASK, MASK[id])) BYMASK[MASK[id]] = id;
  });
  /* Welche Fusion entsteht aus diesen beiden Waffen? (null = keine: zwei Rohstoffe, Feuer gegen Eis, mehr als vier Zutaten ohne Suchdrohnen und ohne eigenen Satz
     oder nichts, was nicht schon in einer der beiden steckt) */
  SP.fusionOf = function (idA, idB) {
    if (!SP.has(MASK, idA) || !SP.has(MASK, idB) || (raw(idA) && raw(idB))) return null;
    const m = norm(MASK[idA] | MASK[idB]);
    if ([idA, idB].some(function (id) { return SP.has(SP.SIG.verkauf, id) && MASK[id] & ~m; })) return null;   // eine Signaturwaffe mit Abschlag geht nur ganz in etwas auf: Der Energiestrahl im Tiefenecho verschwindet nicht neben Feuer oder Laser, sonst käme der Abschlag abhanden
    const own = function (id) { return raw(id) ? MASK[id] : norm(MASK[id]); };   // Licht + Energiestrahl = Laser
    return m !== own(idA) && m !== own(idB) && SP.has(BYMASK, m) ? BYMASK[m] : null;
  };
  /* Alle Waffen, die in der Waffe id aufgehen können (Zutat auf irgendeinem Weg) und ihr etwas vererben: bei einzel keine */
  const ALL = Object.keys(M);
  ALL.forEach(function (a) { BITS.push(M[a].einzel ? ~0 : MASK[a]); });
  SP.partsOf = function (id) {
    if (!M[id].from || M[id].einzel) return [];
    const m = norm(MASK[id]), weit = ~(m | BIT.licht | BIT.strahl), out = [];   // weit = Zutaten, die sicher nicht darin aufgehen
    for (let i = 0; i < ALL.length; i++) if (!(BITS[i] & weit) && ALL[i] !== id && norm(BITS[i] | m) === m) out.push(ALL[i]);
    return out;
  };

  /* ---------- Suchdrohnen als fünfter Baustein ----------
     Jede Waffe aus vier Basiswaffen, die Geschosse schießt, nimmt Suchdrohnen noch dazu: Sie behält ihr Profil und lenkt selbst. Schaden wie bei den
     suchenden Vierern (drohne.dmg × vierer.such), aber nie unter der stärksten suchenden Waffe aus vieren ihrer Bausteine; Tempo und Explosion sinken nur
     innerhalb ihrer Eigenschaftsstufe. Beim Laden entstehen nur Kennung und Maske; die Waffe selbst baut sich beim ersten Zugriff auf M[Kennung]. Sie ist nicht
     aufzählbar: Object.keys(SP.MODULES) nennt sie nie, SP.has findet sie, SP.weaponIds() nennt alle. */
  const FUENF = [];
  const f4 = function (set) { return set.filter(function (b) { return b !== 'drohne'; }).map(function (b) { return idOf(set.filter(function (x) { return x !== b; })); }).filter(Boolean); };   // die suchenden Vierer darin
  const fuenfer = function (id, four, set) {
    const q = M[four], m = Object.assign({}, q.m), D = T.drohne, feuer = set.indexOf('flamme') >= 0;
    const kraft = function (m) { return power(m) * (m.salvo || 1); }, L = SP.EIGEN.liste;
    const stufe = function (x, k, t) { return L[t].ab.reduce(function (y, a) { return x >= a ? Math.max(y, a) : y; }, x * k); };   // sinkt nicht unter die Schwelle
    const best = Math.max.apply(null, f4(set).map(function (z) { return !M[z].m.charge === !m.charge ? kraft(M[z].m) : 0; }));
    m.homing = 1; m.dmg = (m.dmg || 1) * Math.max(D.dmg * SP.TRAITS.vierer.such, best / kraft(q.m)); m.speed = stufe(m.speed || 1, D.speed, 'tempo');
    if (m.explode) m.explode = Math.round(stufe(m.explode, D.explode, 'expl'));
    Object.defineProperty(M, id, { configurable: true, writable: true, enumerable: false, value: { name: D.pre + q.name, from: set, gen: true,
      color: SP.shotColor(tint(q.color, ['drohne']), feuer), c2: SP.shotColor(M.drohne.color), c3: q.c3, desc: q.name + ': ' + D.tip + '.', m: m } });
    wege(id); SP.erben(id);
    return M[id];
  };
  ALL.forEach(function (four) {
    const f = M[four].from, form = M[four].m.form || 'bullet';
    if (!f || M[four].einzel || f.length !== 4 || f.indexOf('drohne') >= 0 || (form !== 'bullet' && form !== 'orb')) return;
    const set = BASES.filter(inSet(f.concat('drohne'))), id = set.join('_');
    FUENF.push(id); MASK[id] = MASK[four] | BIT.drohne; BYMASK[MASK[id]] = id;
    Object.defineProperty(M, id, { configurable: true, enumerable: false, get: function () { return fuenfer(id, four, set); } });
  });
  /* Alle Waffenkennungen, auch die aus fünf Bausteinen (ohne sie zu bauen) */
  SP.weaponIds = function () { return ALL.concat(FUENF); };
  SP.fuenfer = function () { return FUENF.slice(); };

  /* ---------- Teile einer Waffe ----------
     Gezählt wird, was beim Weiterbauen zählt: Laser und Flammenwerfer sind ein Teil, der Energiestrahl darin verschwindet neben allem anderen.
       SP.teileZahl(id)   so viele Teile hat sie
       SP.teileMax(id)    so viele kann sie haben: vier, mit Suchdrohnen fünf. Dass eine Signaturwaffe aus ihr entsteht, zählt erst, wenn der Spieler deren
                          Rezept kennt – sonst wäre es ein Tipp
       SP.voll(id)        keine andere Waffe verbindet sich mehr mit ihr (vier Teile allein heißen das nicht: manche nehmen noch Suchdrohnen oder tauschen
                          den Energiestrahl gegen den Laser)
       SP.zuViele(a, b)   geht nur wegen der Zahl der Teile nicht: { n, max, drohne } – zusammen n, erlaubt max; drohne = als fünftes Teil gehen nur Suchdrohnen. Sonst null */
  const bits = function (m) { let n = 0; if (m === (BIT.flamme | BIT.strahl)) return 1; for (; m; m &= m - 1) n++; return n; };
  const EINZEL = ALL.filter(function (id) { return M[id].einzel; }), PLATZ = {};
  SP.teileZahl = function (id) { return bits(norm(MASK[id])); };
  const platz = function (id) {
    if (SP.has(PLATZ, id)) return PLATZ[id];
    const p = PLATZ[id] = { max: Math.max(4, SP.teileZahl(id)), voll: true, sig: [] };
    ALL.concat(FUENF).forEach(function (x) {
      const r = SP.fusionOf(id, x); if (!r) return;
      p.voll = false; if (EINZEL.indexOf(r) >= 0) p.sig.push(r); else if (SP.teileZahl(id) > 3) p.max = Math.max(p.max, SP.teileZahl(r));
    });
    return p;
  };
  SP.voll = function (id) { return SP.teileZahl(id) > 3 && platz(id).voll; };
  SP.teileMax = function (id) { return SP.teileZahl(id) < 4 ? 4 : platz(id).sig.reduce(function (n, r) { return SP.knows(r) ? Math.max(n, SP.teileZahl(r)) : n; }, platz(id).max); };
  SP.zuViele = function (a, b) {
    const m = norm(MASK[a] | MASK[b]), n = bits(m), max = Math.max(SP.teileMax(a), SP.teileMax(b));
    if (SP.fusionOf(a, b) || (raw(a) && raw(b)) || n < 5 || m === norm(MASK[a]) || m === norm(MASK[b]) || (m & BIT.flamme && m & BIT.eis)) return null;
    const drohne = n === 5 && !(m & BIT.drohne) && [a, b].some(function (x) { return SP.teileZahl(x) === 4 && SP.fusionOf(x, 'drohne'); });
    return n > max || drohne ? { n: n, max: max, drohne: !!drohne } : null;
  };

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
     "id:stufe:feuerrate:krit", z. B. "gewehr:2:3:1". Gleiche Schlüssel stapeln sich im Inventar.
     Gedrosselt kommt die gestellte Feuerrate dazu: "gewehr:2:3:1:0" hat 3 eingebaut und schießt wie mit 0. Besitz, Wert und
     Ausbau rechnen mit rate, nur der Schuss (SP.buildWeapon) mit soll. Ältere Fassungen des Spiels überlesen den fünften Teil.
     Der sechste Teil ist die Veredelung v (js/model/veredelung.js): "gewehr:2:3:1:0:12"; ungedrosselt bleibt der fünfte leer:
     "laser:7:0:0::12". Ohne Veredelung fehlt er, der Schlüssel ist dann derselbe wie früher.
     Der siebte Teil ist die gestellte Waffenstufe stell, nur wenn sie unter der eingebauten liegt: "laser:3:0:0:::2" ist eine Waffe
     der Stufe 3, die wie Stufe 2 schießt. Schuss, Hitze, Strom und alles Stufenabhängige rechnen mit stell; Besitz, Wert, Ausbau und
     Fusion mit lvl. */
  SP.key = function (id, lvl, rate, crit, soll, v, stell) {
    const tief = stell >= 1 && stell < lvl, m = v || tief;
    return id + ':' + lvl + (rate || crit || m ? ':' + (rate || 0) + ':' + (crit || 0) : '') + (soll < rate ? ':' + soll : m ? ':' : '') + (m ? ':' + (v || '') : '') + (tief ? ':' + stell : '');
  };
  SP.keyOf = function (p) { return SP.key(p.id, p.lvl, p.rate, p.crit, p.soll, p.v, p.stell); };
  /* Veredelung aus einem Schlüsselteil: ganze Zahl ab 0 */
  SP.vLesen = function (x) { const v = Math.floor(+x); return v > 0 ? Math.min(SP.ENDLOS.veredelung.max, v) : 0; };
  SP.parseKey = function (k) {
    const p = String(k).split(':'), lvl = Math.floor(+p[1]), st = Math.floor(+p[6]), up = function (v) { return Math.min(SP.WUP_MAX, Math.max(0, Math.floor(+v || 0))); };
    if (SP.has(SP.WEAPON_ALIAS, p[0])) p[0] = SP.WEAPON_ALIAS[p[0]];
    return SP.has(SP.MODULES, p[0]) && lvl >= 1 && lvl <= SP.WEAPON_MAX_LVL ? { id: p[0], lvl: lvl, rate: up(p[2]), crit: up(p[3]), soll: p[4] === undefined || p[4] === '' ? up(p[2]) : Math.min(up(p[2]), up(p[4])), v: SP.vLesen(p[5]), stell: st >= 1 && st < lvl ? st : lvl } : null;
  };

  /* ---------- Waffen-Drops ---------- */
  /* Zufälliger Waffen-Drop für eine Mission (missionNr 1-basiert): nur freigeschaltete Basiswaffen. */
  SP.rollWeaponDrop = function (missionNr) {
    const done = SP.completedCount(), row = SP.dropLevels(missionNr);
    let ids = Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from && SP.MODULES[id].unlock <= done; });
    const help = SP.partner ? SP.partner(row) : null;   // noch nichts zu kombinieren: es fällt ein passender Partner (js/model/recipes.js)
    if (help) return help;
    const id = ids[Math.floor(Math.random() * ids.length)];
    let r = Math.random() * row.reduce(function (a, b) { return a + b; }, 0), lvl = 1;
    for (let i = 0; i < row.length; i++) { r -= row[i]; if (r < 0) { lvl = i + 1; break; } }
    return { id: id, lvl: Math.min(SP.WEAPON_MAX_LVL - (missionNr > SP.WEAPON_DROP.ZEILE ? 0 : 1), lvl) };   // die höchste Stufe entsteht nur durch Verschmelzen
  };
  /* Stufenverteilung der Waffen-Drops einer Mission (Gewichte für Stufe 1, 2, …; SP.WEAPON_DROP.lvl) und die höchste Stufe darin. */
  SP.fundZeile = function (stufe) { return SP.KAMPAGNE.aktiv > 1 ? SP.WEAPON_DROP.ZEILE + stufe : stufe; };   // Zeile der Kampagne für eine Mission dieser Stufe
  SP.dropLevels = function (missionNr) { const Z = SP.WEAPON_DROP.ZEILE, t = missionNr > Z ? SP.WEAPON_DROP.kampagne : SP.WEAPON_DROP.lvl; if (missionNr > Z) missionNr -= Z; return t[Math.max(0, Math.min(t.length, missionNr) - 1)]; };
  SP.dropMaxLvl = function (missionNr) { let m = 1; SP.dropLevels(missionNr).forEach(function (w, i) { if (w > 0) m = i + 1; }); return m; };
})();
