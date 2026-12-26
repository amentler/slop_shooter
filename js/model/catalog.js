/* Waffenverzeichnis: legt aus Kernen, Elementen und Zusätzen (js/data/weapons.js) beim Laden alle Waffen an und kennt ihren Aufbau, die Regel
   „was ergibt A mit B", Waffenschlüssel und Waffen-Drops. */
(function () {
  'use strict';
  const SP = window.SP, M = SP.MODULES, B = SP.BAU, Z = SP.FORMER, has = SP.has;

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

  /* ---------- Startprüfung ----------
     Jeder Eintrag nennt color: [Hauptfarbe, Kernfarbe, Glutfarbe]; daraus werden color, c2 und c3. */
  const farben = function (id, d) {
    const c = d.color;
    if (!Array.isArray(c) || !c[0]) throw new Error('Weapon without color: ' + id);
    d.color = c[0]; d.c2 = c[1] || '#ffffff'; d.c3 = c[2] || (id === 'blase' || id === 'stoss' ? SP.shotColor('#ff3d2e') : '#ff3d2e');
  };
  Object.keys(M).forEach(function (id) { farben(id, M[id]); });
  Object.keys(SP.WAFFEN).forEach(function (id) { farben(id, SP.WAFFEN[id]); });
  const TEILE = B.kerne.concat(B.elemente, B.zusatz), in_ = function (l) { return function (x) { return l.indexOf(x) >= 0; }; };
  TEILE.forEach(function (b) { if (!has(M, b)) throw new Error('Unknown part in BAU: ' + b); if (!M[b].m) M[b].m = { form: 'teil' }; });

  /* ---------- Aufbau und Kennung ---------- */
  const BIT = {}, SETS = {}, MASK = {};   // Bausteine als Bitmaske; SETS[Maske] = Kennung
  TEILE.forEach(function (b, i) { BIT[b] = 1 << i; });
  const maske = function (l) { return l.reduce(function (m, b) { return m | BIT[b]; }, 0); };
  const passt = function (zus) { return zus.length <= B.zusaetze && !B.nie.some(function (p) { return p.every(in_(zus)); }); };
  const EIGEN = {};   // Maske -> Eintrag in SP.WAFFEN
  Object.keys(SP.WAFFEN).forEach(function (id) { EIGEN[maske(SP.WAFFEN[id].from)] = id; });
  /* Alle zulässigen Mengen von Zusätzen, die kleinen zuerst */
  const MENGEN = [[]];
  for (let i = 0; i < MENGEN.length; i++) B.zusatz.forEach(function (z, k) { const s = MENGEN[i]; if ((!s.length || k > B.zusatz.indexOf(s[s.length - 1])) && passt(s.concat(z))) MENGEN.push(s.concat(z)); });

  /* ---------- Profil ----------
     Gerechnet wird mit Schaden (k) und Hitze (q) je Sekunde; Schaden und Hitze des einzelnen Schusses folgen erst am Ende aus Schussfolge und Zahl der
     Geschosse. So bleibt jede Regel ein Faktor auf das, was man im Flug spürt. */
  const FAKTOR = ['rate', 'speed', 'size', 'range', 'width', 'jitter', 'arc'];
  const mal = function (m, R) {   // Regeln eines Zusatzes für die Geschossart auf das Profil
    FAKTOR.forEach(function (k) { if (R[k]) m[k] = (m[k] === undefined ? (k === 'jitter' || k === 'arc' ? 0 : 1) : m[k]) * R[k]; });
    if (R.explode && m.explode) m.explode = Math.round(m.explode * R.explode);
    Object.keys(R.plus || {}).forEach(function (k) { m[k] = (m[k] || 0) + R.plus[k]; });
    Object.assign(m, R.setzt || {});
  };
  const art = function (m) { return m.form === 'bullet' || m.form === 'orb' ? 'schuss' : m.form; };
  /* Aufgeladener Schuss: die Waffe mit dem Profil p.m, von Hand ausgelöst */
  const laden = function (p, hat) {
    const L = Z.lader, m = p.m, WB = SP.WEAPON_BASE, time = Math.max(L.timeMin, Math.min(L.timeMax, L.time * Math.sqrt(p.k)));
    m.charge = 1; m.rate = 1 / (time * WB.rate);
    if (m.form === 'front') {
      const D = L.druck;
      m.size = D.size; m.speed = (m.speed || 1) * D.speed; m.range = (m.range || 1) * D.range / (0.5 + 0.5 * D.size); m.arc = hat('gewehr') ? D.eng : D.arc;
      if (hat('kanone')) m.salvo = D.salvo;
    } else if (m.form === 'beam') {
      m.width = (m.width || 1) * L.beam.width; if (!hat('gewehr')) m.burst = L.beam.burst;
      if (m.pierce) m.pierce = 99;   // der reine Energiestrahl endet auch aufgeladen am ersten Ziel
      if (hat('gewehr') && hat('kanone')) m.salvo = D3;
    } else if (m.form === 'flame') {
      m.salvo = hat('kanone') ? L.flame.viel : L.flame.salvo; m.size = (m.size || 1) * L.flame.size; m.range = (m.range || 1) * L.flame.range; m.arc = Math.max(m.arc || 0, hat('gewehr') ? L.flame.eng : L.flame.arc); delete m.takt;
    } else if (hat('streu')) {
      const n = hat('kanone') ? L.nova.zwei : L.nova.count;
      m.count = n - 1; m.arc = 2 * Math.PI * (n - 1) / n; m.pierce = (m.pierce || 0) + 2; m.wende = L.nova.wende; if (hat('kanone')) m.salvo = 2;
    } else if (hat('kanone')) { m.salvo = L.hail.salvo; m.jitter = (m.jitter || 0) + L.hail.jitter; }
    else { m.size = (m.size || 1) * L.single.size; m.pierce = (m.pierce || 0) + L.single.pierce; if (m.explode) m.explode = Math.round(m.explode * L.single.blast); }
  };
  const D3 = 3;   // Schüsse einer aufgeladenen Railgun mit Rapid Fire
  /* Profil aus dem der Grundwaffe und den Zusätzen */
  const profil = function (grund, zus, pur) {   // pur = Energiekugel ohne Element
    const m = Object.assign({ form: 'bullet' }, grund), hat = in_(zus), H = SP.HEAT, je = function () { return (m.rate || 1) * (1 + (m.count || 0)); };
    const p = { m: m, k: (m.dmg || 1) * je(), q: H[m.form] * (m.heat || 1) * je() };
    B.zusatz.forEach(function (z) {
      if (!hat(z)) return;
      const Q = Z[z];
      p.k *= Q.dps; p.q *= pur && Q.pur || Q.hitze; if (m.burn) m.burn *= Q.dps;
      if (z === 'lader') { laden(p, hat); return; }
      if (z === 'kanone') {
        const n0 = m.rate || 1;
        if (m.form === 'beam' && !hat('gewehr')) {   // aus dem Strahl werden Pulse, dicht hintereinander aus einem Rohr
          const P = Q.puls; m.form = 'bullet'; m.rate = P.rate; m.speed = P.speed; m.size = P.size; m.jitter = P.jitter; delete m.width;
          if (m.frost) m.frost *= Q.teil;
        } else if (m.form !== 'beam') {
          const R = Q[art(m)]; mal(m, R);
          if (R.tempo) { m.rate = Math.max(n0 * R.tempo, R.mindest || 0); if (m.frost) m.frost = Math.max(0.35, m.frost * Q.teil); }
        }
        if (m.hold) m.hold *= Q.teil;
        return;
      }
      mal(m, Q[art(m)] || {});
      if (z === 'mini' && m.pierce) m.pierce = Math.floor(m.pierce > 9 ? 3 : m.pierce * Q.durch);
    });
    const n = je() * (m.salvo || 1);
    m.dmg = p.k / n; m.heat = p.q / (H[m.form] * n);
    return m;
  };

  /* ---------- Farbe ----------
     Die Farbe der Grundwaffe, zur Farbe der Zusätze hin verschoben – so sieht man im Flug, dass etwas dazukam. Mischen macht grau: die Spreizung wird zurückgeholt. */
  const rgb = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }, hex = function (v) { return '#' + v.map(function (x) { return ('0' + Math.round(x).toString(16)).slice(-2); }).join(''); };
  const tint = function (color, bs) {
    let v = rgb(color);
    bs.forEach(function (b) { const q = rgb(M[b].color); v = v.map(function (x, i) { return x + (q[i] - x) * Z.tint / bs.length; }); });
    const lo = Math.min.apply(null, v), hi = Math.max.apply(null, v), top = Math.max(hi, 235), low = lo * 0.75;
    return hex(v.map(function (x) { return hi > lo ? low + (x - lo) * (top - low) / (hi - lo) : x; }));
  };
  /* Farben für Symbol, Knopf, Schuss und Spur zugleich */
  const faerben = function (d) {
    if (d.m.form !== 'beam' && d.m.form !== 'flame') { d.color = SP.shotColor(d.color, d.from.indexOf('flamme') >= 0); d.c2 = SP.shotColor(d.c2); d.c3 = SP.shotColor(d.c3); }
  };

  /* ---------- Alle Waffen anlegen ---------- */
  const tipOf = function (z, form) { const Q = Z[z]; return (form === 'beam' ? Q.tipBeam : form === 'flame' ? Q.tipFlame : form === 'front' ? Q.tipFront : '') || Q.tip; };
  const NAMEN = Object.keys(SP.WAFFEN);
  /* Waffe mit Eigennamen, die in Kern k, Element e und Zusätzen zus steckt: die letzte passende der Liste, sonst Kern oder Kern mit Element */
  const stamm = function (k, e, zus) {
    let best = null;
    NAMEN.forEach(function (id) { const f = SP.WAFFEN[id].from, mit = f.filter(in_(B.zusatz)); if (f[0] === k && f.length - mit.length === (e ? 2 : 1) && (!e || f[1] === e) && mit.every(in_(zus))) best = { d: SP.WAFFEN[id], rest: zus.filter(function (z) { return mit.indexOf(z) < 0; }) }; });
    return best || { d: M[k], kurz: SP.KERN_KURZ[k], rest: zus };
  };
  const anlegen = function (k, e, zus) {
    const from = [k].concat(e || [], zus), bit = maske(from), eigen = EIGEN[bit], W = eigen ? SP.WAFFEN[eigen] : null, id = eigen || from.join('_');
    if (!e && !zus.length) { SETS[bit] = k; MASK[k] = bit; return; }
    const basis = e ? SP.WAFFEN[EIGEN[BIT[k] | BIT[e]]] : M[k], s = stamm(k, e, zus), m = W && W.m ? Object.assign({}, W.m) : profil(basis.m, zus, k === 'blase' && !e);
    if (e === 'flamme' && k === 'blase' && zus.indexOf('streu') >= 0) m.bomben = SP.EIGENHEIT.streubomben.bomben;
    const d = { name: W ? W.name : s.rest.slice().sort(function (a, b) { return Z.vor.indexOf(a) - Z.vor.indexOf(b); }).map(function (z) { return Z[z].pre + ' '; }).join('') + (s.kurz || s.d.name),
      from: from, kern: k, element: e || '', zusatz: zus.slice(), m: m,
      desc: W && W.desc ? W.desc : basis.name + ': ' + zus.map(function (z) { return tipOf(z, basis.m.form); }).join('; ') + '.' + (m.bomben ? ' Breaks up on impact and throws out small bombs.' : ''),
      color: W ? W.color : tint(s.d.color, s.rest), c2: W ? W.c2 : M[s.rest[s.rest.length - 1]].color, c3: W ? W.c3 : (e ? basis.c3 : s.d.c3) };
    if (has(SP.EIGENHEIT, id)) { const E = Object.assign({}, SP.EIGENHEIT[id]); if (E.start) { d.start = E.start; delete E.start; } Object.assign(d.m, E); }
    M[id] = d; SETS[bit] = id; MASK[id] = bit;
  };
  MENGEN.forEach(function (zus) { [''].concat(B.elemente).forEach(function (e) { B.kerne.forEach(function (k) { anlegen(k, e, zus); }); }); });
  Object.keys(SP.EIGENHEIT).forEach(function (id) { if (!has(M, id)) throw new Error('Unknown weapon in EIGENHEIT: ' + id); });

  /* Stoffe färben kräftig (SP.STOFF.farbe): Jede Waffe mit Feuer, Eis, Elektro oder Licht und Zusätzen nimmt den Ton ihres Stoffs, der sich von ihren Zutaten und
     ihren Geschwistern (ein Baustein getauscht) am meisten abhebt. Waffen aus SP.WAFFEN behalten ihre Farben. */
  (function () {
    const F = SP.STOFF.farbe, weit = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }, fertig = {};
    const mische = function (a, b, k) { const v = rgb(b); return hex(rgb(a).map(function (x, i) { return x + (v[i] - x) * k; })); };
    Object.keys(M).forEach(function (id) {
      const d = M[id]; if (!d.from || EIGEN[MASK[id]] || !has(F, d.element)) return;
      const hart = d.m.form === 'beam' || d.m.form === 'flame' ? 'strahl' : 'schuss', nah = [], bit = MASK[id], f = F[d.element];
      d.zusatz.forEach(function (b) {
        const rest = bit & ~BIT[b]; if (SETS[rest]) nah.push(rgb(M[SETS[rest]].color));
        B.zusatz.forEach(function (x) { const z = !(rest & BIT[x]) && x !== b && SETS[rest | BIT[x]]; if (z && fertig[z]) nah.push(rgb(M[z].color)); });
      });
      let best = null, bd = -1;
      const grund = d.kern === 'strahl' && d.element === 'licht' && stamm(d.kern, d.element, d.zusatz).d, g0 = grund && (grund.color.pop ? grund.color[0] : grund.color);
      const toene = grund ? [g0, mische(g0, '#ffffff', 0.3), mische(g0, SP.STOFF.laser, 0.4)] : f[hart];   // Laser, Pulse Laser und Railgun bleiben an ihrer Farbe kenntlich
      toene.forEach(function (t) {
        let c = mische(t, d.color, SP.STOFF.kern); if (hart === 'schuss') c = SP.shotColor(c, d.element === 'flamme');
        const v = rgb(c), a = nah.reduce(function (m, n) { return Math.min(m, weit(v, n)); }, 999);
        if (a > bd) { bd = a; best = c; }
      });
      d.color = best; d.c3 = grund ? M.laser.c3 : f[hart][0]; fertig[id] = true;
    });
  })();

  /* Beute der Bosse: von Hand gebaut, eigene Kennung, von Anfang an fertig */
  Object.keys(SP.SIGNATUR).forEach(function (b) {
    const q = SP.SIGNATUR[b], d = M[q.key.split(':')[0]] = { name: q.name, einzel: true, from: q.from, kern: q.from[0], element: '', zusatz: [], color: q.color, desc: q.desc, m: q.m };
    farben(b, d);
  });
  Object.keys(M).forEach(function (id) { if (M[id].from) faerben(M[id]); });
  B.kerne.forEach(function (k) { M[k].kern = k; M[k].element = ''; M[k].zusatz = []; });

  /* ---------- Auskunft ---------- */
  /* Ist id eine Waffe (Kern darin)? Lose Elemente und Zusätze sind keine: Sie lassen sich nur verbinden, nicht einbauen. */
  SP.istWaffe = function (id) { return has(M, id) && !!M[id].kern; };
  SP.waffe = function (k) { const p = SP.parseKey(k); return p && SP.istWaffe(p.id) ? p : null; };
  /* Waffe aus genau diesen Bausteinen (Liste, beliebige Folge) oder null */
  SP.waffeAus = function (liste) { const m = maske(liste); return has(SETS, m) ? SETS[m] : null; };
  /* Bausteine einer Waffe, jeder einmal; Kern und lose Bausteine: sie selbst */
  SP.bausteine = function (id) { return M[id].from ? M[id].from.slice() : [id]; };
  /* Wert der Bausteine einer Waffe */
  SP.baseCost = function (id) { return SP.bausteine(id).reduce(function (n, b) { return n + M[b].price; }, 0); };
  /* Zerlegungen einer Waffe in zwei Teile, die zusammen wieder sie ergeben: [[Waffe ohne den Baustein, Baustein], …], der zuletzt genannte Zusatz zuerst,
     das Element am Ende. Kerne, lose Bausteine und die Beute der Bosse: keine. */
  SP.fusionRoutes = function (id) {
    const d = has(M, id) && M[id]; if (!d || !d.from || d.einzel) return [];
    return d.from.slice(1).reverse().map(function (b) { return [SETS[MASK[id] & ~BIT[b]], b]; });
  };
  /* Alle Waffen und Bausteine */
  SP.weaponIds = function () { return Object.keys(M); };
  /* Teile einer Waffe; höchstens SP.BAU.teile. voll: Es passt nichts mehr hinein und nichts wird mehr getauscht – sie ist fertig entwickelt. */
  SP.teileZahl = function (id) { return M[id].from ? M[id].from.length : 1; };
  SP.voll = function (id) { const d = M[id]; return !!d.einzel || (!!d.kern && !!d.element && d.zusatz.length >= B.zusaetze); };

  /* ---------- Was ergibt A mit B? ----------
     { id } oder { id: null, why }: 'kern' keiner hat einen Kern · 'voll' eine ist fertig entwickelt (wer = welche) · 'platz' vier Zusätze sind drin ·
     'nie' die beiden Zusätze heben einander auf · 'nichts' es käme nichts Neues dazu.
       Element, Zusatz        kommen in die Waffe; ein anderes Element ersetzt das alte.
       bloßer Kern            ersetzt den Kern der anderen Waffe.
       zwei fertige Waffen    a, die zuerst gelegte, bleibt die Grundwaffe und behält Kern und Element; was ihr fehlt, kommt aus b, soweit Platz ist. */
  SP.verbinde = function (a, b) {
    const nein = function (why, wer) { return { id: null, why: why, wer: wer || null }; };
    if (!has(M, a) || !has(M, b) || a === b) return nein('nichts');
    if (SP.voll(a) || SP.voll(b)) return nein('voll', SP.voll(a) ? a : b);
    let A = M[a], C = M[b];
    if (!A.kern && !C.kern) return nein('kern');
    if (!A.kern || (!A.from && C.kern && C.from)) { const x = A, y = a; A = C; C = x; a = b; b = y; }   // der lose Baustein oder der bloße Kern steht hinten
    let kern = A.kern, el = A.element, zus = A.zusatz.slice(), why = 'nichts';
    const dazu = function (z) {
      if (zus.indexOf(z) >= 0) return;
      if (zus.length >= B.zusaetze) { why = 'platz'; return; }
      if (!passt(zus.concat(z))) { why = 'nie'; return; }
      zus.push(z);
    };
    if (!C.kern) { if (C.art === 'roh') el = b; else dazu(b); }
    else if (!C.from) { if (A.from) kern = b; }
    else { el = el || C.element; C.zusatz.forEach(dazu); }
    const id = SP.waffeAus([kern].concat(el || [], zus));
    return id && id !== a && id !== b ? { id: id } : nein(why);   // auch die zweite Waffe selbst wäre nichts Neues
  };
  SP.fusionOf = function (a, b) { return SP.verbinde(a, b).id; };

  /* ---------- Waffenschlüssel ---------- */
  /* Waffen werden als "id:stufe" geführt, z. B. "laser:2"; mit eingebauten Upgrades als
     "id:stufe:feuerrate:krit", z. B. "laser:2:3:1". Gleiche Schlüssel stapeln sich im Inventar.
     Gedrosselt kommt die gestellte Feuerrate dazu: "laser:2:3:1:0" hat 3 eingebaut und schießt wie mit 0. Besitz, Wert und
     Ausbau rechnen mit rate, nur der Schuss (SP.buildWeapon) mit soll. Ältere Fassungen des Spiels überlesen den fünften Teil.
     Der sechste Teil ist die Veredelung v (js/model/veredelung.js): "laser:2:3:1:0:12"; ungedrosselt bleibt der fünfte leer:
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
    if (!has(M, p[0])) p[0] = SP.migrateId(p[0]);
    return has(M, p[0]) && lvl >= 1 && lvl <= SP.WEAPON_MAX_LVL ? { id: p[0], lvl: lvl, rate: up(p[2]), crit: up(p[3]), soll: p[4] === undefined || p[4] === '' ? up(p[2]) : Math.min(up(p[2]), up(p[4])), v: SP.vLesen(p[5]), stell: st >= 1 && st < lvl ? st : lvl } : null;
  };

  /* ---------- Waffen-Drops ---------- */
  /* Zufälliger Waffen-Drop für eine Mission (missionNr 1-basiert): nur freigeschaltete Bausteine. */
  SP.rollWeaponDrop = function (missionNr) {
    const done = SP.completedCount(), row = SP.dropLevels(missionNr);
    const ids = TEILE.filter(function (id) { return M[id].unlock <= done; });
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
