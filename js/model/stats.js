/* Abgeleitete Werte, nie gespeichert und ohne Seiteneffekte: Schiffswerte, Waffenprofil, Bewaffnung, Hitzebilanz. */
(function () {
  'use strict';
  const SP = window.SP;
  const extraStufen = function (shipId, attr) { const p = SP.SHIPS[shipId].attrPlus; return p && p[attr] || 0; };
  SP.attrCap = function (attr, shipId) { return (SP.ATTR_MAX + (SP.ATTR_PLUS[attr] || 0) + extraStufen(shipId, attr)) * SP.ATTR_PTS; };   // höchste Punktzahl, die ein Spielstand auf diesem Schiff haben darf
  const CO = SP.CO_SLOT;

  /* ---------- Schiffswerte ---------- */
  /* Obergrenze eines Attributs in Stufen: attrMax des Schiffs, sonst ATTR_MAX. Mit Kennung attr: dazu ATTR_PLUS und attrPlus des Schiffs; 0 für die Abklingzeit bei
     Schiffen ohne Fähigkeit (dort hätte sie keine Wirkung und wird weder angeboten noch fallen gelassen). attrBeute = so weit füllen Funde, ohne attrPlus. */
  SP.attrMax = function (shipId, attr) { return SP.attrBeute(shipId, attr) + extraStufen(shipId, attr); };
  SP.attrBeute = function (shipId, attr) {
    const d = SP.SHIPS[shipId];
    return attr === 'cd' && !d.skill ? 0 : Math.min(SP.ATTR_MAX, d.attrMax || SP.ATTR_MAX) + (SP.ATTR_PLUS[attr] || 0);
  };
  /* Um so viel heißer wird der einzelne Schuss durch s Stufen Feuerrate */
  SP.rateHeat = function (s) { return 1 + SP.WUP.rate.heat * s + SP.WUP.rate.heat3 * s * s * s; };
  /* Attributstufen, mit denen das Schiff id beim Kauf startet (SP.KAUF_ATTR): { attribut: Stufe }. Bestes Schiff = meiste Stufen. */
  SP.startStufen = function (id) {
    const S = SP.save.ships, lvl = function (x, a) { return Math.floor(Math.min(SP.attrCap(a, x), S[x].attrs[a]) / SP.ATTR_PTS); }, out = {};
    const sum = function (x) { return SP.ATTRS.reduce(function (n, a) { return n + lvl(x, a.id); }, 0); };
    const best = Object.keys(S).sort(function (a, b) { return sum(b) - sum(a); })[0];
    SP.ATTRS.forEach(function (a) { out[a.id] = Math.min(SP.attrMax(id, a.id), Math.ceil(SP.KAUF_ATTR * lvl(best, a.id))); });
    return out;
  };
  /* Attributpunkte eines Schiffs; extra = zusätzliche Punkte (nur Testgelände, höchstens bis attrBeute). Punkte alter
     Spielstände über attrMax wirken weiter, höchstens bis attrCap. */
  SP.attrPoints = function (shipId, attr, extra) {
    const have = Math.min(SP.attrCap(attr, shipId), SP.save.ships[shipId].attrs[attr]), more = (extra && extra[attr]) || 0;
    return more ? Math.max(have, Math.min(SP.attrBeute(shipId, attr) * SP.ATTR_PTS, have + more)) : have;
  };

  /* Verstärkung eines Attributs durch die Geräte des Schiffs (Summe ihrer y): die Wirkung eines Attributpunkts ist
     Grundwirkung × (1 + attrAmp). */
  SP.attrAmp = function (id, attr) { return SP.gearSum(id).y[attr] || 0; };

  /* Tempo und Wendigkeit wachsen abgeflacht (SP.FLACH): echter Wert jetzt und nach einer weiteren Stufe des Attributs, [jetzt, danach]; bei allen anderen null. */
  SP.attrSchritt = function (id, attr) {
    if (!SP.FLACH[attr]) return null;
    const w = attr === 'agile' ? 'agility' : attr, x = {}; x[attr] = SP.ATTR_PTS;
    return [SP.shipStats(id)[w], SP.shipStats(id, x)[w]];
  };

  /* Endwerte eines Schiffs. Ein Wert mit Attribut ist (Grundwert + Σ x) × (1 + Attributwirkung × (1 + Σ y)), einer ohne
     Attribut (Grundwert + Σ x) × (1 + Σ y); x und y bringen die Geräte in den Fassungen (js/data/items.js). */
  SP.shipStats = function (id, extra) {
    const d = SP.SHIPS[id], EN = SP.ENERGY, g = SP.gearSum(id), f = {};
    SP.ATTRS.forEach(function (a) { f[a.id] = a.per * SP.attrPoints(id, a.id, extra) / SP.ATTR_PTS * (1 + (g.y[a.id] || 0)); });
    const mit = function (base, wert, attr) { return (base + (g.x[wert] || 0)) * (1 + f[attr || wert]) * SP.vGanz(g, wert); };
    /* Tempo und Wendigkeit: Zuwachs gegenüber dem Grundwert abgeflacht (SP.FLACH) */
    const flach = function (base, wert) { const m = SP.FLACH[wert], r = mit(base, wert) / base - 1; return base * (1 + (m ? r * m / (m + r) : r)); };
    const ohne = function (base, wert) { return (base + (g.x[wert] || 0)) * (1 + (g.y[wert] || 0)); };
    /* Höchstverbrauch aller Geräte einer Art, je nach Stufe (SP.ENERGY.geraet) */
    const zug = function (kind) { const z = EN.geraet[kind], m = SP.fitScale(id, kind); return SP.save.ships[id].fit[kind].reduce(function (s, k) { const p = SP.parseGear(k); return s + (p ? m * (z[0] + z[1] * (p.lvl - 1)) : 0); }, 0); };
    const st = {
      hull: mit(d.hull, 'hull'),
      shield: mit(d.shield, 'shield'),
      regen: mit(d.regen, 'regen') * SP.SHIELD_RATE,
      sDelay: Math.max(SP.SHIELD_DELAY_MIN, SP.SHIELD_DELAY + (g.fx.sDelay || 0)),
      speed: flach(d.speed, 'speed'),
      agility: Math.min(SP.AGILE_MAX, flach(d.agile || 1, 'agile')),   // teilt Beschleunigungs- und Bremszeit
      dmg: d.dmg,
      rate: d.rate,
      crit: d.crit,
      cd: d.skill ? d.skill.cd * (1 - f.cd) : 0,   // Schiffe ohne Fähigkeit: 0
      cool: mit(d.cool, 'cool'),
      repair: ohne(0, 'repair'),
      drawRepair: zug('repair'),
      reach: ohne(SP.PICKUP_REACH, 'reach'),
      coinReach: SP.COIN_MAGNET.base + SP.COIN_MAGNET.step * SP.ATTRS.reduce(function (n, a) { return n + Math.floor(SP.attrPoints(id, a.id, extra) / SP.ATTR_PTS); }, 0) + SP.COIN_MAGNET.gear * (g.x.reach || 0),
      coDmg: ohne(1, 'coDmg'),
      energyGen: mit(EN.gen, 'energy'),
      energyCap: EN.cap + (g.fx.cap || 0),
      drawBoost: EN.boostBase + zug('boost'),
      drawShield: EN.shieldBase + zug('shield'),
      drawMagnet: zug('tractor'),
      drawCo: zug('copilot')
    };
    /* Nur bei wirkender Veredelung (js/model/veredelung.js): die des Co-Pilot-Sitzes und die der Waffenkühler je Waffenplatz */
    if (g.v.coDmg) st.coV = g.v.coDmg;
    const kv = SP.save.ships[id].fit.wcool.map(function (k) { const p = SP.parseGear(k); return p && SP.vWirkt(p.v) ? p.v : 0; });
    if (kv.some(Boolean)) st.kuehlV = kv;
    return st;
  };

  /* So weit kommt eine Flamme in Spieleinheiten: Sie brennt 0,55 s × range und wird unterwegs langsamer (SP.FLAMME_BREMSE je Sekunde) */
  SP.flameReach = function (w) { return w.speed / SP.FLAMME_BREMSE * (1 - Math.exp(-SP.FLAMME_BREMSE * 0.55 * w.range)); };
  /* So oft prallt eine Waffe mit dem Profil m auf Stufe lvl ab: alle SP.GUMMI.stufen Stufen einmal mehr, höchstens max ihrer Geschossart */
  SP.prallZahl = function (m, lvl) { return m.prall ? Math.min(SP.GUMMI.max[m.form || 'bullet'] || 0, m.prall + Math.floor((lvl - 1) / SP.GUMMI.stufen)) : 0; };
  /* Profil einer einzelnen Waffe (Waffenschlüssel): Grundschuss (WEAPON_BASE), verändert durch die Daten der Waffe.
     on und – erst in loadout gesetzt – fireT sind Laufzeitzustand der Engine. */
  SP.buildWeapon = function (k, st) {
    const p = SP.parseKey(k) || SP.parseKey(SP.START_WEAPON + ':1'), lv = p.stell, d = SP.MODULES[p.id], m = d.m, H = SP.HEAT, B = SP.WEAPON_BASE;
    const boost = Math.pow(SP.LVL_DMG, lv - 1) * Math.pow(d.start || 1, 1 - (lv - 1) / (SP.WEAPON_MAX_LVL - 1)), form = m.form || 'bullet';   // start: mehr Schaden auf Stufe 1, auslaufend bis zur Höchststufe
    const w = {
      key: SP.keyOf(p), id: p.id, lvl: lv, upRate: p.soll,   // gestellte, nicht eingebaute Stufe und Feuerrate
      name: d.name + SP.stufenName(p), form: form, color: d.color,
      dmg: B.dmg * (m.dmg || 1) * boost, rate: B.rate * (m.rate || 1) * (1 + SP.WUP.rate.per * p.soll), count: 1 + (m.count || 0),
      crit: (st ? st.crit : B.crit) + SP.WUP.crit.per * p.crit,
      arc: m.arc || 0, jitter: B.jitter + (m.jitter || 0), speed: B.speed * (m.speed || 1),
      pierce: m.pierce || 0, size: m.size || 1, burn: (m.burn || 0) * boost, explode: m.explode || 0,
      range: m.range || 1, width: m.width || 1, on: true, c2: d.c2, c3: d.c3, rb: !!d.rainbow, tg: {}
    };
    SP.bausteine(p.id).forEach(function (b) { w.tg[b] = true; });   // die Bausteine bestimmen die Form der Geschosse
    w.art = d.art || ''; w.bomben = m.bomben || 0; w.frost = m.frost || 0; w.chain = m.chain || 0; w.hold = m.hold || 0;
    w.ring = m.ring || 0; w.blend = m.blend || 0; w.wende = m.wende || 0; w.reihe = m.reihe || 0;
    w.zehrt = form !== 'front' ? 0 : m.zehrt !== undefined ? m.zehrt : m.charge ? SP.STOSS.lade : SP.STOSS.zehrt;
    if (form === 'front') { w.reach = SP.STOSS.reach * w.range * (0.5 + 0.5 * w.size); }
    /* Reichweite und Kettensprünge wachsen mit der Stufe (SP.WUCHS) */
    const X = SP.WUCHS, stufe = (lv - 1) / (SP.WEAPON_MAX_LVL - 1), weit = form === 'flame' ? SP.flameReach(w) : form === 'front' ? w.reach : 0;
    const mal = weit ? 1 + (Math.max(1, Math.min(form === 'flame' ? X.flamme : X.front, X.deckel / weit)) - 1) * stufe : 1;
    if (!m.charge && form === 'front') w.reach *= mal;
    if (form === 'flame') w.size *= mal;   // länger, nicht dünner
    if (w.chain) w.chain = Math.round(w.chain + (Math.max(w.chain, Math.min(X.ketteMax, X.kette + w.chain - 1)) - w.chain) * stufe);
    w.prall = SP.prallZahl(m, lv); w.sprung = m.sprung || 1;   // Abpraller (js/game/gummi.js)
    w.wave = m.wave || 0; w.homing = (form === 'bullet' || form === 'orb') && !!m.homing;
    if (m.homing && !w.homing) w.aim = true;   // Strahlen und Flammen richten sich selbst aus
    if (w.tg.gewehr) w.aimR = SP.AIM.radius;   // Sniper: zielt beim Abfeuern selbst
    w.rail = form === 'beam' && !!w.tg.gewehr;   // Railgun: Einzelschüsse statt Dauerstrahl (SP.RAIL)
    w.charge = !!m.charge; w.burst = m.burst || 0; w.salvo = m.salvo || 1; w.tier = 1; w.after = 0;   // aufladend: burst = Strahldauer, salvo = Schüsse je Ladung
    if (st) { w.dmg *= st.dmg; w.rate *= st.rate; w.burn *= st.dmg; }
    /* Hitze pro Sekunde = Hitze je Geschoss × Schüsse pro Sekunde × Geschosse pro Schuss */
    w.heatShot = (H[form] || 0) * (m.heat || 1); if (form === 'teil') w.dmg = 0;   // loser Baustein: keine Waffe, nur Symbol und Karte
    let heiss = 1;    // so viel heizt die Waffenstufe mehr (Streulauf, Superwaffen)
    let salven = 1;   // Faktor des Streulaufs auf die Folge der Salven
    if (w.tg.streu && lv > 1) {   // Streulauf: je Stufe zwei Schüsse mehr, dafür langsamere Salven (SP.STREU)
      const Z = SP.STREU, n0 = w.count, n = n0 + Z.perLvl * (lv - 1), q = n0 / n;
      let slow = w.charge ? 1 : q / Math.max(Math.pow(q, 1 - Z.slow), 1 / boost);   // zweiter Wert: der einzelne Schuss bleibt mindestens so stark wie auf Stufe 1
      if (form !== 'beam' && !w.charge) slow = Math.min(1, Math.max(slow, Z.minRate / w.rate));
      if (w.rail && !w.charge) slow = Math.min(1, boost * q);   // Railgun ist schon selten genug: nur so viel langsamer, dass der einzelne Schuss nicht schwächer wird
      salven = slow; heiss *= slow * n / n0; w.rate *= slow; w.dmg *= q / slow; w.count = n;
      if (form !== 'front') w.arc = Math.min(Z.arcMax, Math.max(w.arc, (m.arc || Z.arc) * Math.sqrt((n - 1) / 2)));
      if (form === 'beam') w.width = Math.max(Math.min(1, w.width), w.width * Math.sqrt(n0 / n));   // breite Strahlen teilen sich auf, dünne bleiben wie sie sind
    }
    if (w.rail && !w.charge) {
      const r = SP.RAIL.rate * (w.tg.kanone ? SP.RAIL.schnell : 1) * (1 + SP.WUP.rate.per * p.soll) * (st ? st.rate : 1) * salven, q = w.rate / r;
      w.rate = r; w.dmg *= q; w.heatShot *= q;
    }
    if (w.charge) {   // Superwaffen wachsen mit der Stufe auch in der Art (Ausbaustufen in SP.FORMER.lader.tiers)
      let Q = null;
      SP.FORMER.lader.tiers.forEach(function (q, i) { if (lv >= q.from) { Q = q; w.tier = i + 2; } });
      if (Q) {
        const more = function (n) { return Math.max(n, Math.round(n * Q.more)); };
        if (form === 'beam') { w.width *= Q.size; w.burst *= Q.burst; }
        else {
          w.size *= Q.size;
          if (w.count > 1 && w.tg.streu) { /* wächst schon je Stufe um zwei Schüsse */ }
          else if (w.count > 1) { const n = more(w.count); w.dmg *= w.count / n; w.heatShot *= w.count / n; w.count = n; }
          else if (w.salvo > 1) { const n = more(w.salvo); w.dmg *= w.salvo / n; w.heatShot *= w.salvo / n; w.salvo = n; }
          if (form === 'front') w.reach *= Math.max(mal, Q.size); else if (form === 'flame') w.range *= Q.size; else w.explode = Math.max(Math.round(w.explode * Q.blast), Q.blastMin);
        }
        w.rate /= Q.time; w.dmg *= Q.time; w.heatShot *= Q.time * Q.heat;   // längere Ladung, gleicher Dauerschaden, mehr Hitze
        heiss *= Q.heat;
        w.after = Q.after; w.afterDmg = Q.afterDmg;
        if (Q.burn) w.burn = Math.max(w.burn, w.dmg * (form === 'beam' ? w.rate : 1) * Q.burn);
      } else if (form === 'front') w.reach *= mal;
    }
    if (form === 'flame' && mal > 1) {   // teils längere Brenndauer, teils mehr Druck, sodass die Weite genau um mal wächst
      if (!w.charge) w.range *= Math.pow(mal, 0.4);
      w.speed *= Math.max(1, weit * mal / SP.flameReach(w));
    }
    /* Rückstoß in px für kleine Gegner (js/game/fronts.js) */
    w.stoss = form === 'front' || w.ring ? Math.min(SP.STOSS.stoss.max, SP.STOSS.stoss.px * (1 + SP.STOSS.stoss.stufe * (lv - 1)) * (form === 'front' ? 1 : SP.STOSS.stoss.ring) * (w.charge ? SP.STOSS.stoss.lade[w.tier - 1] : 1)) : 0;
    if (w.rail) w.burst = 0;
    w.shown = Math.min(w.count, w.charge && !(w.homing && w.explode > 0) ? Math.max(SP.SALVE.draw, 1 + (m.count || 0)) : SP.SALVE.draw);   // so viele Geschosse fliegen wirklich (Bündel)
    if (form === 'flame') {
      const Y = SP.FLAMME, takt = m.takt || Y.takt, q = w.rate / takt;
      w.arc = Math.max(w.arc, (Y.breit[0] + (Y.breit[1] - Y.breit[0]) * stufe) * (w.tg.gewehr ? Y.eng : 1));
      if (!w.charge) { w.folge = w.rate; w.rate = takt; w.dmg *= q; w.heatShot *= q; }
      w.shown = Math.max(1, Math.min(Y.max, Math.round(w.arc * SP.flameReach(w) / Y.je)));
      w.dicht = Math.max(1, Math.min(1.7, w.arc * SP.flameReach(w) / w.shown / (30 * w.size)));   // nur fürs Bild: so viel breiter, dass sich Nachbarzungen überlappen
    }
    if (form === 'front') w.shown = Math.min(w.count, SP.STOSS.wellen);
    const darf = 1 + SP.HEAT_STUFE * (lv - 1);
    if (heiss > darf) w.heatShot *= darf / heiss;
    w.heatShot *= SP.rateHeat(p.soll);
    if (w.charge) w.heatShot = Math.min(w.heatShot, SP.HEAT_LADUNG / (w.count * w.salvo));   // eine Ladung allein überhitzt nie, sonst bräche sie mitten im Schuss ab
    w.heat = w.heatShot * w.rate * w.count * w.salvo;
    if (SP.vWirkt(p.v)) { const q = SP.vFaktor(p.v); w.dmg *= q; w.burn *= q; }   // Veredelung: nur Schaden und Brand; Hitze, Energie und Zahl der Geschosse stehen schon fest
    w.dps = w.dmg * w.rate * w.count * w.salvo * (1 + w.crit);
    w.wild = SP.wildFuer(w);   // ab Stufe 7 (js/model/wild.js)
    w.stoff = SP.stoffFuer(w);   // was der Treffer im Feld zurücklässt (js/model/stoffe.js)
    return w;
  };

  /* Was die nächste Stufe außer Schaden bringt: [['Reichweite', '+8 %'], ['Sprung', '+1'], ['Rückstoß', '+7 %']] – nur, was wirklich wächst */
  SP.levelGain = function (k) {
    const p = SP.parseKey(k), out = [];
    if (!p || p.stell >= SP.WEAPON_MAX_LVL) return out;
    const a = SP.buildWeapon(SP.key(p.id, p.stell)), b = SP.buildWeapon(SP.key(p.id, p.stell + 1)), pro = function (n, x, y) { const q = Math.round((y / x - 1) * 100); if (q > 0) out.push([n, '+' + q + '%']); };
    if (b.count > a.count && a.tg.streu) out.push(['Shots', '+' + (b.count - a.count)]);
    if (b.prall > a.prall) out.push([a.form === 'front' ? 'Echo' : a.form === 'beam' ? 'Bends' : 'Bounces', '+' + (b.prall - a.prall)]);
    if (b.chain > a.chain) out.push([b.chain - a.chain > 1 ? 'Jumps' : 'Jump', '+' + (b.chain - a.chain)]);
    if (a.form === 'flame') pro('Range', SP.flameReach(a), SP.flameReach(b)); else if (a.form === 'front') pro('Range', a.reach, b.reach);
    if (a.stoss) pro('Knockback', a.stoss, b.stoss);
    return out;
  };

  /* Hitzebilanz einer Bewaffnung: Erzeugung und Kühlung pro Sekunde, Sekunden bis zur Überhitzung
     (Infinity = Dauerfeuer möglich). */
  SP.heatSecs = function (gen, cool) {   // die ersten voll Hitze gehen schneller, weil die Kühlung noch nicht ganz arbeitet (SP.KUEHLUNG)
    if (!(gen > cool)) return Infinity;
    const K = SP.KUEHLUNG, d = cool * (1 - K.kalt);
    return (d > 0 ? K.voll / d * Math.log((gen - cool * K.kalt) / (gen - cool)) : K.voll / gen) + (100 - K.voll) / (gen - cool);
  };
  SP.heatInfo = function (weapons, st) {
    let gen = 0;
    weapons.forEach(function (w) { if (w.on) gen += w.heat; });
    return { gen: gen, cool: st.cool, secs: SP.heatSecs(gen, st.cool) };
  };

  /* Energiebilanz eines Schiffs im Maximalbetrieb: alle Komponenten laufen gleichzeitig unter voller Last, die Kühlung so
     weit, wie diese Bewaffnung sie auslastet (last, höchstens 1). st = shipStats, weapons = loadout. Liefert, je Sekunde:
     ertrag, hoechst (Summe), teile je Komponente, differenz = ertrag − hoechst; dazu speicher und leerNach = Sekunden, bis der
     volle Speicher leer ist (Infinity: reicht dauerhaft). */
  SP.STROM = ['antrieb', 'schild', 'kuehlung', 'magnet', 'reparatur', 'copilot', 'waffen'];   // Komponenten der Bilanz, Reihenfolge im Spielbericht
  SP.energieBilanz = function (st, weapons) {
    const on = (weapons || []).filter(function (w) { return w.on; }), last = Math.min(1, SP.heatInfo(on, st).gen / st.cool), sum = function (k) { return on.reduce(function (n, w) { return n + (w[k] || 0); }, 0); };
    const teile = { antrieb: st.drawBoost, schild: st.drawShield, kuehlung: SP.ENERGY.cool * st.cool * last + sum('drawKuehl'), magnet: st.drawMagnet, reparatur: st.drawRepair,
      copilot: on.some(function (w) { return w.co; }) ? st.drawCo : 0, waffen: sum('draw') - sum('drawKuehl') };
    const hoechst = Object.keys(teile).reduce(function (n, k) { return n + teile[k]; }, 0), differenz = st.energyGen - hoechst;
    return { ertrag: st.energyGen, hoechst: hoechst, teile: teile, differenz: differenz, last: last, speicher: st.energyCap, leerNach: differenz < -1e-9 ? st.energyCap / -differenz : Infinity };
  };

  /* Stufe der Hitzewarnung: 0 = Dauerfeuer möglich, 1 = überhitzt irgendwann (gelb), 2 = in 20 s oder weniger (rot) */
  SP.stromStufe = function (k) { return k.knapp ? 1 : SP.heatStufe(k.leerNach); };   // k = SP.kampfStrom: knapp zählt wie gelb
  SP.stromFrueher = function (a, b) { return b < Infinity && Math.round(b) < Math.round(a) && b < a * 0.96; };   // leert ein Umbau den Speicher merklich früher?
  SP.HEAT_ROT = 20;
  SP.heatStufe = function (secs) { return secs === Infinity ? 0 : secs > SP.HEAT_ROT ? 1 : 2; };

  /* Fertige Bewaffnung aus den Waffenplätzen (Einträge "id:stufe" oder null); leere Plätze entfallen,
     ganz ohne Waffe feuert die Startwaffe. wcool = eingebaute Waffenkühler je Platz (letzter Eintrag: Co-Pilot). */
  function cooled(w, lvl, v) {   // lvl = Stufe des Waffenkühlers an diesem Platz (0 = keiner), v = seine Veredelung
    w.heatBase = w.heat; w.cut = SP.vKuehl(lvl, v); w.drawKuehl = lvl > 0 ? SP.WCOOL.draw + SP.WCOOL.drawPer * (lvl - 1) : 0;
    w.draw = SP.ENERGY.weapon + SP.ENERGY.weaponLvl * ((w.lvl || 1) - 1) + w.drawKuehl;   // drawKuehl = Anteil des Waffenkühlers
    w.heat = w.heatBase * (1 - w.cut);
    return w;
  }
  /* Setzt die Waffe w in den Platz m (Nummer mi) des Schiffs: Mündung (mx, my) relativ zur Schiffsmitte in px,
     Schussrichtung dirA im Bogenmaß (−π/2 = voraus), Schadensfaktor des Platzes mf. Ohne Platz (m = null, Aufruf ohne
     Schiff): Bugmündung voraus, kein Faktor. */
  function seat(w, m, mi) {
    w.mi = mi; w.mx = m ? m.x : 0; w.my = m ? m.y : -16; w.dir = m ? m.dir || 0 : 0; w.dirA = (w.dir - 90) * Math.PI / 180;
    w.art = m ? m.art : 'bug'; w.haupt = !m || !!m.haupt; w.mf = m ? SP.mountDmg(m, w) : 1;
    w.dmg *= w.mf; w.burn *= w.mf; w.dps *= w.mf;
    return w;
  }
  /* shipId = Schiff, dessen Waffenplätze gelten: Eintrag i von keys sitzt im Platz mountOrder(shipId)[i]. Die fertige
     Liste läuft in Platzreihenfolge von links nach rechts (so stehen auch die Waffenknöpfe im Flug), die Waffe des
     Co-Piloten zuletzt. frei = Testgelände: die Waffen verteilen sich der Reihe nach auf die Plätze (aufladende nicht in
     leichte Fassungen, solange ein anderer Platz frei ist); sind es mehr Waffen als Plätze, teilen sich Waffen einen Platz. */
  SP.loadout = function (keys, st, coKey, wcool, shipId, frei) {
    const d = shipId ? SP.SHIPS[shipId] : null, mounts = (d && d.mounts) || [], order = d ? SP.mountOrder(shipId) : [], taken = {};
    let list = []; const kv = (st && st.kuehlV) || [];
    keys.slice(0, SP.MAX_SLOTS).forEach(function (k, i) { if (k && SP.waffe(k)) list.push({ k: k, c: wcool && wcool[i], e: i }); });
    if (!list.length && !(coKey && SP.waffe(coKey))) list = [{ k: SP.START_WEAPON + ':1', c: wcool && wcool[0], e: 0 }];   // e = Platz: auch für die Veredelung seines Kühlers
    list.forEach(function (x, i) {
      x.w = cooled(SP.buildWeapon(x.k, st), x.c, kv[x.e]);
      x.mi = order.length ? order[x.e] : -1;
      if (frei && order.length) {
        const open = order.filter(function (m) { return !taken[m]; });
        const fit = open.filter(function (m) { return !(mounts[m].leicht && x.w.charge); });
        const can = order.filter(function (m) { return !(mounts[m].leicht && x.w.charge); });   // sind nur noch leichte frei, teilt sich die aufladende Waffe einen anderen Platz
        x.mi = fit.length ? fit[0] : can.length ? can[i % can.length] : order[i % order.length];
        taken[x.mi] = true;
      }
      if (x.mi === undefined) x.mi = -1;
      x.at = x.mi < 0 ? 100 + i : x.mi;
    });
    list.sort(function (a, b) { return a.at - b.at; });
    const out = list.map(function (x, i) {
      const w = seat(x.w, x.mi >= 0 ? mounts[x.mi] : null, x.mi);
      w.fireT = 0.3 + i * 0.07;   // die Waffen feuern leicht zeitversetzt
      if (w.charge) w.fireT = 1 / w.rate;   // Ladewaffen beginnen leer
      return w;
    });
    if (coKey && SP.waffe(coKey)) {   // Waffe des Co-Piloten: sitzt in der Kanzel und zielt selbstständig rundum
      const w = cooled(SP.buildWeapon(coKey, st), wcool && wcool[CO], kv[CO]);
      const cm = SP.coFaktor(st, coKey);   // Stufe und Veredelung des Co-Pilot-Sitzes
      w.dmg *= cm; w.burn *= cm; w.dps *= cm;
      seat(w, null, -1);
      if (d && d.co) { w.mx = d.co.x; w.my = d.co.y; }
      w.art = 'turm'; w.haupt = false;
      w.aim = true; w.co = true; w.name = 'Co: ' + w.name; w.fireT = w.charge ? 1 / w.rate : 0.5;
      out.push(w);
    }
    return out;
  };
  /* Bewaffnung des aktuellen Schiffs laut Spielstand. */
  SP.shipLoadout = function (st) {
    return SP.loadout(SP.activeSlots(), st, SP.coSlot(), SP.wcoolOf(SP.save.ship), SP.save.ship);
  };

  /* Strombedarf bei Dauerfeuer im üblichen Gefecht: Waffen, Kühler, Co-Pilot und die Kühlung nach ihrer Auslastung ganz, Antrieb, Schild,
     Reparatur und Magnet anteilig (SP.ENERGY.ueblich) – anders als energieBilanz, die alles zugleich unter Volllast rechnet.
     Liefert { bedarf, reicht, leerNach (s, Infinity = dauerhaft) }. */
  SP.dauerStrom = function (st, weapons, anteile) {
    const t = SP.energieBilanz(st, weapons).teile, U = anteile || SP.ENERGY.ueblich, bedarf = Object.keys(t).reduce(function (n, k) { return n + t[k] * (k in U ? U[k] : 1); }, 0), fehlt = bedarf - st.energyGen;
    return { bedarf: bedarf, reicht: fehlt <= 1e-9, leerNach: fehlt > 1e-9 ? st.energyCap / fehlt : Infinity };
  };
  /* Dasselbe im ungünstigen, aber üblichen Fall: Bosskampf mit Dauerfeuer, Ausweichen und ladendem Schild (SP.ENERGY.kampf). Das zeigen Werkstatt, Händler und Prüfstand. knapp = reicht nur ohne nennenswerte Reserve. */
  SP.kampfStrom = function (st, weapons) { const k = SP.dauerStrom(st, weapons, SP.ENERGY.kampf); k.knapp = k.reicht && st.energyGen - k.bedarf < SP.ENERGY.knapp * st.energyGen; return k; };

  /* Vorschlag zum Drosseln: Welche Feuerrate je Waffe ist die höchste, mit der das Schiff id (Vorgabe: das aktuelle)
     Dauerfeuer durchhält? Ausgang ist die eingebaute, nicht die gestellte Feuerrate; gedrosselt wird immer die Waffe, die
     je abgebauter Hitze am wenigsten Schaden verliert. Weniger Hitze heißt auch weniger Strom für die Kühlung: Reicht der Strom
     sonst nicht für Dauerfeuer (SP.dauerStrom mit anteile, Vorgabe SP.ENERGY.ueblich; die Werkstatt fragt mit SP.ENERGY.kampf) und lässt sich das durch Drosseln beheben, gilt die niedrigere Grenze. Ändert nichts am Spielstand – stellen lässt sich der Vorschlag mit
     SP.act.setRate(slots[i], raten[i], i). Liefert
       raten   je Eintrag der Belegung (save.slots, der letzte ist der Co-Pilot) die Feuerrate, null = keine Waffe dort
       aendert weicht der Vorschlag von der jetzigen Stellung ab?
       grund   was begrenzt: 'hitze', 'strom' oder '' (nichts, volle Feuerrate)
       strom   reicht der Strom mit dem Vorschlag für Dauerfeuer?
       haelt   Dauerfeuer ohne Überhitzung möglich? false: auch ganz gedrosselt wird es zu heiß (raten sind dann alle 0)
       secs    Sekunden bis zur Überhitzung mit dem Vorschlag, dps/dpsVoll = Schaden mit dem Vorschlag und bei voller Rate */
  SP.drosselVorschlag = function (id, anteile) {
    const s = SP.save; id = id || s.ship;
    const st = SP.shipStats(id), n = SP.SHIPS[id].slots, wc = SP.wcoolOf(id), order = SP.mountOrder(id), da = id === s.ship ? s.slots : s.ships[id].slots || [];
    const keys = []; for (let i = 0; i <= CO; i++) keys.push((i < n || (i === CO && SP.fitCount(id, 'copilot') > 0)) && da[i] && SP.waffe(da[i]) ? da[i] : null);
    const P = keys.map(function (k) { return k ? SP.parseKey(k) : null; }), max = P.reduce(function (m, p) { return p ? Math.max(m, p.rate) : m; }, 0);
    const T = keys.map(function () { return []; });   // T[Platz][Feuerrate] = Waffe
    if (P.some(Boolean)) for (let r = 0; r <= max; r++) {
      const ks = P.map(function (p) { return p ? SP.keyOf(Object.assign({}, p, { soll: Math.min(r, p.rate) })) : null; });
      SP.loadout(ks.slice(0, n), st, ks[CO], wc, id).forEach(function (w) { T[w.co ? CO : order.indexOf(w.mi)][r] = w; });
    }
    const raten = P.map(function (p) { return p ? p.rate : null; });
    const sum = function (f) { return raten.reduce(function (a, r, i) { return r === null ? a : a + T[i][r][f]; }, 0); }, voll = sum('dps');
    /* grenze = Hitze je Sekunde, bei der weder Kühlung noch Strom überfordert sind; reicht der Strom auch ganz gedrosselt nicht, zählt nur die Hitze */
    const heatVoll = sum('heat'), waffen = function () { return raten.map(function (r, i) { return r === null ? null : T[i][r]; }).filter(Boolean); };
    const min = raten.reduce(function (a, r, i) { return r === null ? a : a + T[i][0].heat; }, 0), kalt = SP.dauerStrom(st, waffen().map(function (w) { return Object.assign({}, w, { heat: 0 }); }), anteile);
    const strom = (st.energyGen - kalt.bedarf) / SP.ENERGY.cool, grenze = strom >= min && strom < st.cool ? strom : st.cool;
    while (sum('heat') > grenze) {
      let bi = -1, bq = Infinity;
      raten.forEach(function (r, i) {
        if (!r) return;
        const weg = T[i][r].heat - T[i][r - 1].heat, q = weg > 0 ? (T[i][r].dps - T[i][r - 1].dps) / weg : Infinity;
        if (bi < 0 || q < bq) { bq = q; bi = i; }
      });
      if (bi < 0) break;
      raten[bi]--;
    }
    /* Der letzte Schritt kann mehr Hitze gespart haben als nötig: was noch passt, wieder schneller stellen, der größte Gewinn zuerst */
    if (sum('heat') <= grenze) for (;;) {
      const frei = grenze - sum('heat'); let bi = -1, bd = 0;
      raten.forEach(function (r, i) {
        if (r === null || r >= P[i].rate) return;
        const d = T[i][r + 1].dps - T[i][r].dps;
        if (T[i][r + 1].heat - T[i][r].heat <= frei && d > bd) { bd = d; bi = i; }
      });
      if (bi < 0) break;
      raten[bi]++;
    }
    const heat = sum('heat');
    return { raten: raten, aendert: raten.some(function (r, i) { return r !== null && r !== P[i].soll; }), grund: heatVoll <= grenze ? '' : grenze < st.cool ? 'strom' : 'hitze', strom: SP.dauerStrom(st, waffen(), anteile).reicht, haelt: heat <= st.cool, secs: SP.heatSecs(heat, st.cool), dps: sum('dps'), dpsVoll: voll };
  };

  /* ---------- Waffenplätze am Rumpf ---------- */
  /* Reihenfolge, in der die Waffenplätze (SP.SHIPS[id].mounts) belegt werden: zuerst die Hauptfassung, dann die übrigen
     nach Abstand zur Mittelachse von innen nach außen, Heck- und Seitenplätze zuletzt. Liefert die Nummern der Plätze;
     Eintrag i der Belegung eines Schiffs (save.slots bzw. save.ships[id].slots) gehört zum Platz mountOrder(id)[i]. Die
     erste Waffe sitzt damit in der Hauptfassung. */
  const ORDER = {};
  SP.mountOrder = function (id) {
    if (ORDER[id]) return ORDER[id];
    const d = SP.SHIPS[id], m = d.mounts || [], out = [];
    for (let i = 0; i < d.slots; i++) out.push(i);
    const rank = function (i) { const x = m[i]; return !x ? 3 : x.haupt ? 0 : x.art === 'heck' || x.art === 'seite' ? 2 : 1; };
    return ORDER[id] = out.sort(function (a, b) {
      return rank(a) - rank(b) || (m[a] && m[b] ? Math.abs(m[a].x) - Math.abs(m[b].x) : 0) || a - b;
    });
  };
  /* Der Platz, zu dem Eintrag i der Belegung gehört (null: Kanzel oder kein solcher Eintrag). */
  SP.mountAt = function (id, i) {
    const d = SP.SHIPS[id], mi = SP.mountOrder(id)[i];
    return (mi !== undefined && d.mounts && d.mounts[mi]) || null;
  };
  /* Schadensfaktor eines Platzes für die Waffe w (SP.MOUNT): Heck- und Seitenplätze treffen härter – außer mit Waffen
     ohne Richtung (Rundum-Salve). */
  SP.mountDmg = function (m, w) {
    if (!m || (w && w.arc >= SP.MOUNT.rundum)) return 1;
    return m.dmg || SP.MOUNT.dmg[m.art] || 1;
  };
  /* Passt die Waffe k in den Eintrag i der Belegung des Schiffs id? Liefert '' oder den Grund als Kennung:
     'teil' = loser Baustein, keine Waffe · 'leicht' = leichte Fassung trägt keine aufladende Waffe. */
  SP.mountWhy = function (id, i, k) {
    const m = SP.mountAt(id, i), p = k && SP.parseKey(k);
    if (p && !SP.istWaffe(p.id)) return 'teil';
    return m && m.leicht && p && SP.MODULES[p.id].m.charge ? 'leicht' : '';
  };
})();
