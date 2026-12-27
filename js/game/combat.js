/* Spieler und Bewaffnung: Flug, Energie, Hitze, Feuern, aufladende Waffen, Geschosse und Strahlen, Treffer, Schaden,
   Drops, Skills, Wingmen. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W;
  const TAU = Math.PI * 2, K = SP.SIZE;   // Größenfaktoren (js/data/size.js)
  /* Zielhilfe: Eigene Schüsse treffen Gegner so breit wie vor der Verkleinerung (wenige Einheiten neben dem Bild). */
  const slack = function (e) { return e.boss ? 2 : e.R - e.r; };
  const rand = SP.util.rand;   // Zufall der Simulation (SP.rng)

  /* Schaden ohne weißes Aufblitzen (Brand, Strahl): sonst wäre der Gegner dauerhaft weiß. */
  function dot(e, d) { damage(e, d, false, true); }
  /* ---------- Schaden ---------- */
  function flushDmg(e) {
    if (e.acc >= 0.5) FX.text(e.x + rand(-8, 8), e.y - e.r - 2, String(Math.round(e.acc)), e.accCrit ? '#ffe14d' : '#ffffff', e.accCrit ? 2 : false);   // 2 = Krit: groß, mit Kontur, springt auf
    e.acc = 0; e.accCrit = false; e.accT = 0.22;
  }
  function damage(e, d, crit, still) {
    const S = G.S;
    if (e.dead || e.zu) return;   // zu: Randgeschütz noch in der Wand
    if (e.def.treffer && !(d = e.def.treffer(e, d))) return;   // eigene Regel für Treffer (schleichflug.js, kern.js)
    if (e.block && !(d = sys.blockNimmt(e, d))) { if (S.ber) sys.mAbprall(); return; }   // Schild zu (Bollwerk, Matriarchin): nur Durchdringendes (schild.js)
    if (!e.boss && !e.guard && !S.endlos && !S.test) d *= SP.SCHADEN_NORMAL[S.stufe - 1] || 1;   // nur normale Gegner
    if (e.ward > S.t) d *= e.wardTake;   // vom Hüter geschützt
    if ((e.boss || e.guard) && e.def.zeit) {   // Panzerung gegen sehr hohen Schaden (SP.BOSS_PANZER)
      const Z = SP.BOSS_PANZER, r = e.maxhp / e.def.zeit; e.last = Math.max(0, (e.last || 0) - r * (S.t - (e.lastT || 0))); e.lastT = S.t;
      const frei = Math.min(d, Math.max(0, r * Z.buf - e.last)); e.last += frei; d = frei + (d - frei) * (e.guard ? Z.wache : Z.over);
    }
    if (e.boss) d = sys.resistenz(e, d);   // hält den stärksten Stoff des Spielers besser aus (resistenz.js)
    if (e.wund && S.t < e.wund.bis) d *= e.wund.x;   // angeschlagen, z. B. nach dem Bruch des Schilds
    if (e.schMax && !(d = sys.schildNimmt(e, d))) return;
    if (S.ber) sys.mSchaden(e, d);
    if (S.band) sys.bandTreffer(e, d);   // Maß für die Zähigkeit der nächsten Gegner (gummiband.js)
    e.hp -= d; e.acc += d; if (!still) FX.mark(e, d, S.t); if (crit) e.accCrit = true;
    if (e.hp <= 0) kill(e);
  }
  /* Credits fallen als Münzen und Kristalle (Regeln und Werte: SP.COINS). total = Wert des Abschusses, base = Grundwert
     des Gegners ohne Missionsfaktor: er bestimmt die Zahl der Objekte. Der Wert verteilt sich gleichmäßig in Schritten
     von COINS.round, der Rest liegt im letzten Objekt; beim Boss trägt das erste Objekt (Hauptstück) den Anteil bossCore. */
  function dropCoins(x, y, total, base, boss) {
    const S = G.S, C = SP.COINS, q = C.round;
    if (total <= 0) return;   // nur im Testgelände: dort gibt es keine Credits
    y = Math.max(C.margin, Math.min(V.H - V.bot, y)); x = sys.freeX(x, y, C.margin);   // nie außerhalb des Bildes oder in einer Gangwand
    let n = boss ? C.boss : Math.max(1, Math.min(C.most, Math.round(base / C.per)));
    if (!boss && S.coins.length + n > C.max) n = 1;
    let rest = total;
    const core = boss && n > 1 ? Math.floor(total * C.bossCore / q) * q : 0, each = Math.floor((total - core) / (core ? n - 1 : n) / q) * q;
    for (let i = 0; i < n; i++) {
      const v = i === n - 1 ? rest : core && i === 0 ? core : each; rest -= v;
      if (v <= 0) continue;
      const a = SP.rng() * TAU, sp = rand(30, boss ? 220 : 110);
      S.coins.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, v: v, k: SP.coinKind(v), t: 0 });
    }
  }
  function kill(e) {
    const S = G.S;
    if (e.dead) return;
    e.dead = true; flushDmg(e); if (e.eisW) sys.zerspringen(e);
    SP.audio.play(e.boss ? 'bossBoom' : e.R >= 18 ? 'boomBig' : 'boom');
    const q = SP.COINS.round, base = (e.brood ? Math.min(SP.COINS.brood, e.def.credits) : e.def.credits) * (e.elite ? SP.ARMS.elite.credits : 1);
    const c = S.test ? 0 : e.boss ? base : Math.max(q, Math.round(base * S.L.creditMul / q) * q);   // Boss: fester Betrag ohne Missionsfaktor; jeder andere Abschuss mindestens eine kleine Münze (im Testgelände nichts)
    const thin = !S.test && !e.boss && !e.elite && !e.brood && base < SP.COINS.thinMax && ++S.thin % SP.COINS.thin === 0;   // jeder thin-te kleine Abschuss: nur ein Kleinstbetrag
    const karg = thin || e.gerammt; if (e.schwarm) dropCoins(e.x, e.y, sys.schwarmMuenze(), 1); else dropCoins(e.x, e.y, karg ? q : c, karg ? 1 : base, e.boss);   // Rammen lohnt sich nicht: nur ein Kleinstbetrag (rammen.js)
    if (!e.def.rand && !e.def.mech) S.kills++; if (S.ber) sys.mTot(e);

    const armed = sys.armLoot(e);   // Waffenträger: genau seine Waffe (js/game/enemy-weapons.js)
    if (e.loot) S.pickups.push({ type: e.loot.type, x: Math.max(20, Math.min(W - 20, e.x)), y: Math.max(20, e.y), t: 0 });   // Beute der Elster
    if (armed || e.gerammt) { /* der Drop ist gefallen, oder es gibt keinen */ }
    else if (!e.boss && S.dropT <= 0 && e.y > 20 && e.y < V.H - 120) dropPickup(e.x, e.y, !!e.arm);
    else if (!e.boss && S.smallT <= 0 && e.y > 20 && e.y < V.H - 120) dropSmall(e.x, e.y);
    if (e.boss && !S.test) for (let i = 0; i < SP.SMALL_DROP.boss; i++) dropSmall(e.x + (i - 1) * 40, e.y);
    if (e.boss) {
      FX.bossBoom(e.x, e.y, e.def.color, e);
      S.shake = 16; S.boss = null; S.eb.length = 0; S.ebeams.length = S.efronts.length = 0;
      SP.audio.music('none');
      S.enemies.forEach(function (o) { if (!o.dead) kill(o); });
      if (!S.over) { S.over = 'win'; S.overT = 2.6; S.banner = { txt: 'MISSION COMPLETE', life: 2.6 }; if (armed.w) sys.signaturBeute(armed); }
    } else {
      FX.kill(e); if (e.def.rand) sys.randTod(e);
      if (e.guard) sys.guardKill();
      if (e.def.split) sys.splitEnemy(e);
      if (e.def.rest) sys.rest(e);   // hinterlässt etwas (umfeld.js)
      if (S.endlos) sys.sturmTod(e);   // Endlosmodus: Kettenknall, letzter Schuss (sturm.js)
      S.shake = Math.max(S.shake, 2);
    }
  }
  /* ---------- Upgrade-Drops ---------- */
  function dropPickup(x, y, plain) {   // plain: keine Waffe (Waffenträger lassen nie eine fremde fallen)
    const S = G.S;
    x = Math.max(20, Math.min(W - 20, x));
    S.dropT = sys.dropTakt();
    const fest = !plain && S.L.funde && S.funde < S.L.funde.length ? SP.festerFund(S.L.funde[S.funde++]) : null;   // feste Funde der Mission (js/data/umbau.js)
    if (fest) { S.gotW = true; S.pickups.push({ type: 'weapon', w: fest, x: x, y: y, t: 0 }); return; }
    if (!plain && (!S.gotW || SP.rng() < SP.WEAPON_DROP.chance)) { // Waffen-Drop; der erste große Drop eines Flugs ist immer eine Waffe
      S.gotW = true;
      S.pickups.push({ type: 'weapon', w: SP.rollWeaponDrop(S.test ? 1 : S.endlos ? S.endlos.dropZeile : SP.fundZeile(S.beute)), x: x, y: y, t: 0 });
      return;
    }
    const k = pickKind(Object.keys(SP.PICKUPS).filter(function (k) { return k !== 'wing' || S.wings.length < SP.WING_MAX; }));
    if (SP.PICKUPS[k].attr) dropSmall(x, y); else S.pickups.push({ type: k, x: x, y: y, t: 0 });
  }
  function pickKind(ids) {   // zufällige Art aus ids nach Häufigkeit w
    let sum = 0;
    ids.forEach(function (k) { sum += SP.PICKUPS[k].w; });
    let r = SP.rng() * sum;
    for (const k of ids) { r -= SP.PICKUPS[k].w; if (r <= 0) return k; }
    return ids[0];
  }
  /* Kleines Upgrade: ein Attribut, das am geflogenen Schiff noch nicht voll ist (was schon im Bild liegt, zählt mit).
     Ist alles voll, fällt stattdessen ein Waffen-Upgrade oder eine Münze (SP.SMALL_DROP). */
  function dropSmall(x, y) {
    const S = G.S, D = SP.SMALL_DROP;
    x = Math.max(20, Math.min(W - 20, x));
    S.smallT = rand(D.every[0], D.every[1]);
    const open = Object.keys(SP.PICKUPS).filter(function (k) {
      const a = SP.PICKUPS[k].attr;
      return a && SP.attrPoints(S.halter, a, S.extra) + SP.DROP_PTS * S.pickups.filter(function (u) { return u.type === k; }).length < SP.attrBeute(S.halter, a) * SP.ATTR_PTS;
    });
    if (open.length) S.pickups.push({ type: pickKind(open), x: x, y: y, t: 0 });
    else if (SP.rng() < D.up) S.pickups.push({ type: pickKind(['rate', 'crit']), x: x, y: y, t: 0 });
    else dropCoins(x, y, Math.round(D.coin * S.L.creditMul / SP.COINS.round) * SP.COINS.round, SP.COINS.per);   // ein Objekt
  }
  /* Schreibt ein Fundstück im Spielstand gut und hält es für die Abrechnung fest (S.found: Name -> Anzahl bzw. Attributpunkte).
     Einzige Stelle dafür: beim Einsammeln und nach dem Sieg für alles, was noch im Bild ist (finish in core.js). */
  function keepPickup(type, wpn) {
    const S = G.S, d = SP.PICKUPS[type];
    if (S.test) return { ok: false };
    let name = d ? d.name : '', n = 1, r = { ok: false };
    if (type === 'weapon') { name = weaponLabel(wpn); r = SP.act.collectWeapon(wpn.id, wpn.lvl); }
    else if (d.item) r = SP.act.collectUp(d.item);
    else if (d.attr) {
      const pts = function () { return SP.save.ships[S.halter].attrs[d.attr]; }, was = pts();
      r = SP.act.collectAttr(S.halter, d.attr); n = pts() - was; name = name.replace(/ [+−]$/, '');
    } else if (type === 'wing') r = SP.act.collectWing();
    if (r.ok) { const f = S.found[name] || (S.found[name] = { name: name, n: 0, pts: !!(d && d.attr), key: r.key, type: type }); f.n += n; }
    return r;
  }
  function weaponLabel(w) { return SP.MODULES[w.id].name.replace(/\u00AD/g, '') + (w.lvl > 1 ? ' ' + w.lvl : ''); }   // ohne weiche Trennzeichen: Text auf der Leinwand und in Listen
  function applyPickup(type, wpn) {
    const S = G.S;
    const p = S.p, u = S.up;
    SP.audio.play(type === 'weapon' ? 'pickWeapon' : type === 'wing' ? 'pickWing' : 'pickUp');
    if (type === 'weapon') { // gefundene Waffe wandert ins Inventar
      const d = SP.MODULES[wpn.id], label = weaponLabel(wpn);
      let auto = false;
      if (!S.test) {
        if (keepPickup(type, wpn).equipped) { auto = true; refreshStats(); sys.weaponButtons(); } // freier Platz: sofort ausgerüstet
        S.loot.push(label);
      }
      FX.text(p.x, p.y - 30, (auto ? 'Equipped: ' : 'Weapon: ') + label + (S.test || SP.istWaffe(wpn.id) ? '' : ' · combine it'), d.color, 'fund');   // loser Baustein: gleich sagen, wofür er gut ist
      FX.ring(p.x, p.y, 34, d.color, 0.35);
      return;
    }
    const d = SP.PICKUPS[type];
    u[type]++;
    if (d.item) { // Waffen-Upgrade: wandert ins Inventar und wird in der Werkstatt auf eine Waffe angewendet
      if (S.test) { sys.testUp[d.item] = Math.min(SP.WUP_MAX, sys.testUp[d.item] + 1); refreshStats(); }
      else { keepPickup(type); S.loot.push(d.name); }
      FX.text(p.x, p.y - 30, d.name + (S.test ? '' : ' → Storage'), d.color, 'fund'); FX.ring(p.x, p.y, 34, d.color, 0.35);
      return;
    }
    if (d.attr) { // dauerhafte Verbesserung des Schiffs (im Testgelände nur für diesen Durchlauf)
      const hull0 = S.st.hull;
      if (S.test) S.extra[d.attr] = (S.extra[d.attr] || 0) + SP.DROP_PTS;
      else keepPickup(type);
      refreshStats();
      if (!p.dead) p.hull += S.st.hull - hull0;   // mehr Hüllenpunkte wirken sofort
      if (type === 'shield') p.shield = S.maxShield;
      if (type === 'cd') p.cd *= 0.5;
      if (type === 'energy') p.energy = S.st.energyCap;
    } else if (type === 'reflekt') p.reflectT = d.per;
    else if (type === 'wing' && S.wings.length < SP.WING_MAX) { // dauerhafter Wingman
      S.wings.push({ x: p.x, y: p.y + 20 });
      keepPickup(type);
      if (!S.banner || !S.banner.warn) { S.banner = { txt: S.test ? 'New wingman' : 'New wingman, yours for good', life: 3, px: 19 }; FX.ring(p.x, p.y, 34, d.color, 0.35); return; }
    }
    FX.text(p.x, p.y - 30, d.name, d.color, 'fund');
    FX.ring(p.x, p.y, 34, d.color, 0.35);
  }
  /* Jede Waffe feuert von der Mündung ihres Platzes am Schiff (w.mx, w.my relativ zur Schiffsmitte, im Flug mal SP.SIZE.ship) in dessen Richtung
     (w.dirA; SP.loadout). (mx, my) in den folgenden Funktionen ist dieser Mündungspunkt im Spielfeld. */
  /* Winkel von der Mündung zum nächsten Gegner im Bild – für Waffen, die sich frei ausrichten (Waffe des Co-Piloten in
     der Kanzel, Such-Strahlen und -Flammen); ohne Ziel in Platzrichtung. */
  function aimTarget(mx, my) {
    let best = null, bd = 1e9;
    for (const e of G.S.enemies) {
      if (e.dead || e.y < 0) continue;
      const dx = e.x - mx, dy = e.y - my, d2 = sys.zielRang(e, dx * dx + dy * dy);
      if (d2 < bd) { bd = d2; best = e; }
    }
    return best;
  }
  function aimAngle(w, mx, my) { const e = aimTarget(mx, my); return e ? Math.atan2(e.y - my, e.x - mx) : w.dirA; }
  /* Dauerstrahl, der sich selbst ausrichtet: Er bleibt an seinem Ziel (w.ziel), bis es fällt oder das Bild verlässt, und folgt ihm ohne
     Verzug. Zum nächsten Ziel schwenkt er in SP.SCHWENK Sekunden, gleich wie weit es ist. w.swA = Winkel, bei dem der Schwenk
     begann, w.swT = Zeitpunkt, w.sw = Schwenk läuft; w.strahlT = zuletzt an (nach einer Pause springt er direkt aufs Ziel). */
  function schwenkAngle(w, mx, my, dt) {
    const S = G.S, z = w.ziel, an = S.t - (w.strahlT === undefined ? -9 : w.strahlT) < dt + 0.05;
    const e = z && !z.dead && !z.tarn && z.y >= 0 && S.enemies.indexOf(z) >= 0 ? z : aimTarget(mx, my), to = e ? Math.atan2(e.y - my, e.x - mx) : w.dirA;
    if (!an) { w.sw = false; w.nach = 0; } else if (e !== z) { w.sw = true; w.swA = w.strahlA; w.swT = S.t - dt; }
    w.ziel = e; w.strahlT = S.t;
    if (w.sw) {
      const k = Math.min(1, (S.t - w.swT) / SP.SCHWENK), da = Math.atan2(Math.sin(to - w.swA), Math.cos(to - w.swA));
      w.sw = k < 1;
      return (w.strahlA = w.swA + da * k * k * (3 - 2 * k));
    }
    return (w.strahlA = to);
  }

  /* Sniper (w.aimR): Richtung auf den nächsten Gegner im Bild, der im Zielkegel des Platzes liegt (SP.AIM.cone Grad beiderseits der
     Platzrichtung, höchstens SP.AIM.radius weit) – sonst geradeaus in Platzrichtung. Das Ziel wählt er wie der Co-Pilot (aimTarget). Geschosse halten vor
     (Bewegung des Gegners im letzten Bild), Strahlen zielen direkt. Danach fliegt der Schuss gerade. Merkt sich Ziel und Zeitpunkt für die Zielanzeige
     (drawAim). */
  const CONE = Math.cos(SP.AIM.cone * Math.PI / 180);
  function snipeAngle(w, mx, my) {
    const R = w.aimR, ux = Math.cos(w.dirA), uy = Math.sin(w.dirA);
    let best = null, bd = 1e9;
    for (const e of G.S.enemies) {
      if (e.dead || e.y < -e.r) continue;
      const dx = e.x - mx, dy = e.y - my, d2 = dx * dx + dy * dy;
      if (d2 < R * R && dx * ux + dy * uy >= CONE * Math.sqrt(d2) && sys.zielRang(e, d2) < bd) { bd = sys.zielRang(e, d2); best = e; }
    }
    w.aimT = best; w.aimFx = 0.4;
    if (!best) return w.dirA;
    const lead = w.form === 'beam' || w.form === 'front' ? 0 : Math.sqrt((best.x - mx) * (best.x - mx) + (best.y - my) * (best.y - my)) / w.speed;
    return Math.atan2(best.y + (best.mvy || 0) * lead - my, best.x + (best.mvx || 0) * lead - mx);
  }
  /* Schusswinkel der Waffe w von der Mündung (mx, my) aus. */
  function fireAngle(w, mx, my) { return w.aim ? aimAngle(w, mx, my) : w.aimR ? snipeAngle(w, mx, my) : w.dirA; }

  /* Schaden am Schiff; src = Geschoss, Strahl oder Gegner, von dem er kommt (trägt ggf. hit: { push, stun, root }).
     dx, dy = Trefferrichtung; ohne Angabe ergibt sie sich aus src (js/game/impact.js). Liefert true, wenn er etwas kostete.
     Endlosmodus: Ein stärkerer Treffer im kurzen Schutz nach einem anderen zählt mit dem Unterschied, zusammen nie mehr als der stärkste allein (sys.endlosFolge). */
  function hurt(d, src, dx, dy) {
    const S = G.S;
    const p = S.p; sys.durchgang(src);   // Strahl und Welle zeigen ihren Einschlag auch ohne Schaden (einschlag.js)
    if (S.test || p.dead || p.skill === 'schild' || p.skill === 'phase' || S.over) return;
    const folge = p.inv > 0 ? sys.endlosFolge() : null; if (p.inv > 0 && !folge) return;
    const aus = p.aus > 0, schutz = aus ? 0 : p.shield;   // im Totalausfall hält der Schild nichts ab
    const mild = S.endlos && S.endlos.sturm ? S.endlos.sturm.z.haerte : null, voll = SP.trefferGrenze(S.stufe, src) * (S.st.hull + (aus ? 0 : S.maxShield)) * (mild ? mild[1] : 1); d = Math.min(mild ? d * mild[0] : d, voll);   // nie tödlich aus voller Gesundheit
    if (folge && d <= folge.d) return;
    const stark = d, grenze = folge ? Math.max(0, voll - folge.weg) : voll, vorher = p.hull + p.shield; if (folge) d -= folge.d;
    p.sDelay = S.st.sDelay; if (!folge) p.inv = p.hitT = aus ? SP.AUSFALL.treffer : 0.35; p.flash = 0.25; FX.stop(0.03);
    SP.audio.play(schutz >= d ? 'shieldHit' : 'hullHit', { s: d / (S.st.hull + S.maxShield) });
    let a = 0;
    const E = sys.eigenSchild(src), vorbei = d * E.huelle; d -= vorbei;   // Railgun geht teils vorbei, Strahlen zehren stärker am Schild (schild.js)
    if (schutz > 0) { a = Math.min(schutz, d * E.schild); d -= a / E.schild; const zuviel = Math.max(0, a + d + vorbei - grenze), h = Math.min(d, zuviel); d -= h; a -= zuviel - h; p.shield -= a; }   // die Grenze gilt auch mit Schildfaktor
    treffer(src, a, d + vorbei, dx, dy);
    if (S.endlos) p.schlag = { d: stark, weg: (folge ? folge.weg : 0) + vorher - p.hull - p.shield, bis: S.t + p.inv };
    return true;
  }
  /* Bucht einen Treffer: a vom Schild (schon abgezogen), d von der Hülle, dann Wirkung oder Untergang. wer = Gegner eines Zusammenstoßes (rammen.js):
     Der hat schon den ganzen Schild gekostet, dazu kommen weder Betäubung noch Waffenausfall nach Schwere. */
  function treffer(src, a, d, dx, dy, wer) {
    const S = G.S, p = S.p; if (S.ber) sys.berichtTreffer(src || { wer: wer, def: true }, a, Math.min(p.hull, d));
    p.hull -= d; if (S.endlos && a + d >= 1) FX.text(p.x, p.y - 24, '\u2212' + Math.round(a + d), d > 0 ? '#ff7a7a' : '#8fdcff', true);   // was der Treffer gekostet hat: blau vom Schild, rot auch von der Hülle
    if (p.hull > 0) {
      const s = (a + d) / (S.st.hull + S.maxShield), T = p.wkRuhe;   // Schwere: was Schild und Hülle zusammen verloren
      sys.impact(src, dx, dy, wer ? undefined : s); sys.moment(s, p.wkRuhe > T ? src.hit.wk : null);
    }
    if (p.hull <= 0) {
      p.hull = 0; p.dead = true;
      SP.audio.play('playerBoom'); SP.audio.music('none');
      FX.playerBoom(p.x, p.y, S.ship.color);
      S.shake = 18; S.over = 'lose'; S.overT = 1.9;
    }
  }

  /* ---------- Waffe ---------- */
  /* Übernimmt geänderte Schiffswerte (eingesammelte Upgrades, Testwaffen) in die laufende Mission. */
  const LAUFEND = ['fireT', 'on', 'ready', 'flashT', 'flashA', 'salvoN', 'salvoT', 'burstT', 'sogT', 'sogD', 'sogX', 'sogY'];   // auch begonnene Entladungen
  function refreshStats() {
    const S = G.S;
    const p = S.p, old = S.weapons;
    S.st = SP.verstaerkt(SP.mitLeihe(S.L, function () { return SP.shipStats(S.shipId, S.test ? S.extra : null); }), S.hilfe, S.endlos ? 'endlos' : S.idx);
    S.weapons = S.test ? SP.loadout(sys.testKeys(), S.st, sys.testCoKey(), null, S.shipId, true) : SP.mitLeihe(S.L, function () { return SP.shipLoadout(S.st); });
    /* Zustand mitnehmen: jedes alte Exemplar genau einmal, zuerst das vom selben Platz */
    const frei = old.slice(), nimm = function (w, platz) {
      const i = frei.findIndex(function (x) { return x.key === w.key && !x.aim === !w.aim && (!platz || x.mi === w.mi); });
      if (i >= 0) { const o = frei.splice(i, 1)[0]; LAUFEND.forEach(function (k) { if (o[k] !== undefined) w[k] = o[k]; }); }
      return i >= 0;
    };
    S.weapons.filter(function (w) { return !nimm(w, true); }).forEach(function (w) { nimm(w, false); });
    S.crit = S.st.crit; S.maxShield = S.st.shield; p.cdMax = S.st.cd; p.cd = Math.min(p.cd, p.cdMax);
    S.beams.length = 0; sys.weaponButtons();
  }
  /* Besondere Flugbahnen: Zielsuche (dreht auf den nächsten Gegner ein), Welle (pendelt seitlich). */
  function steerShot(b, dt) {
    const S = G.S;
    const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1;
    let nah = 1;   // Anflug: 1 = weit weg, 0 = am Ziel
    if (b.rueck) { sys.zurueck(b, dt); return; }
    if (b.wave && b.homing) { b.x -= b.ox || 0; b.y -= b.oy || 0; }   // gelenkt wird die Mittellinie, die Welle liegt darüber
    if (b.homing) {
      let best = null, bd = 1e9;
      for (const e of S.enemies) {
        if (e.dead || e.y < 0 || (b.hit && b.hit.indexOf(e) >= 0)) continue;
        const dx = e.x - b.x, dy = e.y - b.y, d2 = sys.zielRang(e, dx * dx + dy * dy);
        if (d2 < bd) { bd = d2; best = e; }
      }
      best = sys.schwarm(b, best, dt);
      if (best === false) { b.ox = b.oy = 0; return; }   // kreist ums Schiff
      if (best) {
        const cur = Math.atan2(b.vy, b.vx);
        let da = Math.atan2(best.y - b.y, best.x - b.x) - cur;
        while (da > Math.PI) da -= TAU;
        while (da < -Math.PI) da += TAU;
        const a = cur + Math.max(-b.homing * dt, Math.min(b.homing * dt, da));
        b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
        nah = Math.max(0, Math.min(1, (Math.sqrt((best.x - b.x) * (best.x - b.x) + (best.y - b.y) * (best.y - b.y)) - best.r) / Math.max(110, sp * 0.24)));
      }
    }
    if (b.wave && b.homing) {   // großer Ausschlag, der kurz vor dem Ziel zusammenläuft
      b.amp = b.amp === undefined || nah < b.amp ? nah : b.amp + (nah - b.amp) * Math.min(1, 8 * dt);
      const d = Math.sin(11 * (b.age + dt)) * b.wave * SP.FORMER.such * b.amp;
      b.ox = -b.vy / sp * d; b.oy = b.vx / sp * d; b.x += b.ox; b.y += b.oy;
    } else if (b.wave) {   // seitlicher Versatz als Differenz zweier Sinuswerte, damit die Grundrichtung erhalten bleibt
      const f = b.takt || 11, d = (Math.sin(f * (b.age + dt)) - Math.sin(f * b.age)) * b.wave;
      b.x += -b.vy / sp * d; b.y += b.vx / sp * d;
    }
    b.age += dt;
  }

  /* Schüsse im i-ten von m Geschossen, wenn x Schüsse gleichmäßig verteilt werden (Summe = x) */
  function bundle(i, m, x) { return Math.floor((i + 1) * x / m + 0.5) - Math.floor(i * x / m + 0.5); }
  /* Railgun: Der Schuss trifft sofort jeden Gegner auf der Bahn genau einmal und voll, bis zum Bildrand oder Gelände. */
  function railShot(w) {
    const S = G.S, p = S.p, ox = p.x + w.mx * K.ship, oy = p.y + w.my * K.ship, a0 = fireAngle(w, ox, oy), n = w.shown;
    sys.woher = w;
    if (w.charge) { w.flashT = 0.22; w.flashA = a0; S.shake = Math.max(S.shake, 4); }
    SP.audio.shot(w); FX.muzzle(w, ox, oy, a0, S.t); w.mz = S.t + 0.034;
    for (let i = 0; i < n; i++) {
      const a = a0 + (n > 1 ? (i / (n - 1) - 0.5) * w.arc : 0) + (w.wave ? 0.8 * schwung(w, ox, oy) * Math.sin(S.t * 3.4 + i * 1.3) : 0), dx = Math.cos(a), dy = Math.sin(a), load = bundle(i, n, w.count);
      const d = w.dmg * load * (1 + w.crit) * (1 + 2 * w.after * (w.afterDmg || 0) * 0.3);   // Krit als Mittelwert; die Nachexplosionen der höchsten Ausbaustufe stecken im Schuss
      let len = sys.terrainRay(ox, oy, dx, dy, V.H + 200); const hits = [];
      for (const e of S.enemies) {
        if (e.dead || e.y < -e.r) continue;
        const h = sys.ray(e, ox, oy, dx, dy, 3 * w.width + slack(e));   // trifft so breit wie vor der Verkleinerung
        if (h && h.d - h.r <= len) { h.e = e; hits.push(h); }
      }
      hits.sort(function (u, v) { return u.d - v.d; }); if (S.ber) sys.mSchuss(w, 1, hits.length ? 1 : 0);
      const treffer = function (e, h, j, ox, oy, dx, dy, d, kette) {
        const x = ox + dx * (h.d - h.r * 0.5), y = oy + dy * (h.d - h.r * 0.5);
        damage(e, d, false);
        if (w.ring && !j) sys.ringWave(w, x, y, d, e);
        if (w.burn && !e.dead) { e.burn = Math.max(e.burn, w.burn); e.burnT = 3; }
        if (w.frost || w.hold || (w.chain && !j)) sys.strike({ frost: w.frost, hold: w.hold, chain: j ? 0 : kette, color: w.color, w: w }, e, d);   // der Funke springt nur vom ersten Ziel
        if (!j) sys.stoffTreffer(w, e, x, y, dx, dy);
        if (j < 5) FX.hit({ x: x, y: y, vx: dx * 600, vy: dy * 600, r: 3, form: 'bullet', color: w.color, c2: w.c2, c3: w.c3 }, e, false, d);
      };
      hits.forEach(function (h, j) { treffer(h.e, h, j, ox, oy, dx, dy, d, w.chain); });
      if (w.prall) len = sys.knick(w, ox, oy, dx, dy, len, 'frei', hits.map(function (h) { return h.e; }), 3 * w.width, 999,   // knickt am Rand ab (gummi.js)
        function (e, h, j, k, x, y, ux, uy) { treffer(e, h, j, x, y, ux, uy, d * Math.pow(SP.GUMMI.schaden, k), Math.min(w.chain, SP.GUMMI.kette)); }, function (x, y, a, l) { railTrail(x, y, a, l, w, load, false, i); });
      railTrail(ox, oy, a, len, w, load, false, i);
    }
    sys.woher = null;
  }
  /* Spur eines Railgun-Schusses: bleibt am Ort stehen, reine Darstellung ohne Wirkung. S.rails: { x, y, a, len, t0, life, foe, … } */
  function railTrail(x, y, a, len, w, n, foe, i) {
    const S = G.S, Q = SP.RAIL, R = (S.rails || []).filter(function (r) { return S.t < r.t0 + r.life; });
    R.push({ x: x, y: y, a: a, len: len, t0: S.t, life: foe ? Q.foe : Q.trail, foe: foe, half: Math.min(7, 2 * w.width) * (foe ? K.foeShot : K.shot), n: n, color: w.rb ? 'hsl(' + (i * 47 + 200) % 360 + ',100%,74%)' : w.color, c2: w.c2, c3: w.c3, tg: w.tg, ph: (S.t * 7 + i) % 10 });
    for (let k = 0; k < R.length - Q.max; k++) R[k].life = Math.min(R[k].life, S.t - R[k].t0 + Q.fade);
    if (R.length > Q.max * 2) R.splice(0, R.length - Q.max * 2);
    S.rails = R;
  }
  /* Pendeln ohne Zielsuche: Liegt ein Gegner auf der Mittellinie, schwingt der Schuss so, dass er sie genau dort kreuzt. Liefert die Kreisfrequenz (üblich 11). */
  function knoten(x, y, a, sp) {
    const ux = Math.cos(a), uy = Math.sin(a); let vorn = 1e9;
    for (const e of G.S.enemies) {
      if (e.dead || e.zu || e.y < -e.r) continue;
      const h = sys.ray(e, x, y, ux, uy, 0);
      if (h && h.d < vorn && h.d > 40) vorn = h.d;
    }
    if (vorn > V.H + 200) return 11;
    const t = vorn / sp; return Math.max(1, Math.round(11 * t / Math.PI)) * Math.PI / t;
  }
  function shoot(w) {
    if (w.rail) { railShot(w); return; }
    if (w.form === 'front') { sys.waves(w); return; }   // Stoßwelle: js/game/fronts.js
    const S = G.S;
    const n = w.shown;   // fliegende Geschosse; bei mehr Schüssen steht eines für mehrere (bundle)
    const p = S.p, mx = p.x + w.mx * K.ship, my = p.y + w.my * K.ship, a0 = fireAngle(w, mx, my);
    const side = n > 1 && w.arc < 0.05 ? 5 : 0, qx = -Math.sin(a0), qy = Math.cos(a0);   // parallele Mehrfachschüsse: quer zur Schussrichtung versetzt
    if (w.charge) { w.flashT = 0.22; w.flashA = a0; S.shake = Math.max(S.shake, 3); }
    SP.audio.shot(w);
    FX.muzzle(w, mx, my, a0, S.t);   // a0 = tatsächlicher Schusswinkel (Platzrichtung, Scharfschützengewehr, Co-Pilot)
    if (S.ber) sys.mSchuss(w, n);
    const flame = w.form === 'flame', reihe = flame ? ((w.reihe = !w.reihe) ? 0.25 : 0.75) : 0;
    for (let i = 0; i < n; i++) {
      const a = a0 + (flame ? ((i + reihe) / n - 0.5) * w.arc * (w.count > 1 ? 1.4 : 1) : n > 1 ? (i / (n - 1) - 0.5) * w.arc : 0) + rand(-w.jitter, w.jitter) * (flame ? 0.4 : 1);
      const load = flame ? w.count / n : bundle(i, n, w.count);
      const sp = w.speed * (flame ? (w.charge ? rand(0.45, 1.15) : rand(0.8, 1.1)) : 1);   // Feuerstoß der Kanone: weit auseinandergezogen
      const life = flame ? 0.55 * w.range * rand(0.85, 1.1) : w.homing ? 5 : 4;
      S.pb.push({
        x: mx + qx * (i - (n - 1) / 2) * side, y: my + qy * (i - (n - 1) / 2) * side,   // jede Waffe feuert aus der Mündung ihres Platzes
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, form: w.form, dmg: w.dmg * load, n: load, w: w,
        r: (w.form === 'orb' ? 5 : flame ? 5 : 3) * w.size * K.shot, z: K.shot,
        pierce: flame ? 999 : w.pierce, hit: null, life: life, max: life,
        burn: w.burn, explode: flame ? 0 : w.explode, color: w.color, c2: w.c2, c3: w.c3, tg: w.tg, rb: w.rb, ph: rand(0, TAU), crit: w.crit,
        age: 0, wave: w.wave ? (w.form === 'flame' ? 12 : 24) * w.wave * ((w.flip = !w.flip) ? 1 : -1) : 0, homing: w.homing ? 4.2 * (n > 3 ? 1 - 0.45 * Math.abs(2 * i / (n - 1) - 1) : 1) : 0,   // äußere Geschosse eines Schwarms drehen träger ein: er kommt aus der Breite
        wende: w.wende && Math.min(w.wende, SP.FORMER.lader.nova.raus / sp), takt: w.wave && !w.homing && !flame ? knoten(mx, my, a, sp) : 11,
        frost: w.frost, chain: w.chain, hold: w.hold, tier: w.charge ? w.tier : 0, after: w.after, afterDmg: w.afterDmg,
        fed: S.pb.length > SP.GUMMI.viele ? Math.min(1, w.prall) : w.prall   // Abpraller, die noch übrig sind (gummi.js)
      });
    }
  }
  /* ---------- Kanone (Ladewaffen, w.charge) ----------
     Die Waffe lädt zwischen zwei Schüssen sichtbar auf: w.fireT läuft von 1/rate auf 0, der Ladestand ist 1 − fireT × rate.
     Geschosse, Blasen und Flammen feuern über shoot() (w.salvo Schüsse je Ladung); ein Strahl entlädt sich w.burst Sekunden
     lang mit dem gesamten Schaden der Ladung. */
  /* Aufladende Waffe: w.fireT läuft von 1/rate auf 0 (Ladestand = 1 − fireT × rate), dann ist sie bereit und wartet auf
     den Knopf (G.toggleWeapon setzt w.trig). Im Zeitraffer, beim Simulations-Piloten und beim Co-Piloten löst sie von
     selbst aus, sobald ein Gegner im Bild ist. Die Hitze der ganzen Ladung fällt beim Auslösen an. */
  function enemyInView() { for (const e of G.S.enemies) if (!e.dead && e.y > 0 && e.y < V.H) return true; return false; }
  function fireCharge(w, over) {
    const S = G.S;
    const p = S.p;
    if (!over) p.heat += w.heatBase / w.rate * (1 - w.cut);
    if (S.kern) sys.kernHeizt(w, 1 / w.rate);   // Kernschmelze: jeder eigene Schuss heizt den Reaktor (js/game/kern.js)
    w.fireT = 1 / w.rate; w.ready = false; w.flashT = 0.22; S.shake = Math.max(S.shake, 2 + 2 * w.tier);
    const mx = p.x + w.mx * K.ship, my = p.y + w.my * K.ship;
    if (w.tier > 1) FX.ring(mx, my, 50 + 45 * w.tier, w.color, 0.4);
    if (w.form !== 'beam' || w.rail) { w.salvoN = w.salvo; w.salvoT = 0; return; }
    w.burstT = w.burst; SP.audio.shot(w);
    if (w.after) {   // höchste Ausbaustufe: Explosionen laufen den Strahl entlang
      const a = fireAngle(w, mx, my);
      for (let i = 0; i < w.after * 2; i++) S.blasts.push({ t: S.t + 0.14 * (i + 1), x: mx + Math.cos(a) * (90 + i * 100), y: my + Math.sin(a) * (90 + i * 100), r: 70, dmg: w.dmg * w.afterDmg * 0.3, color: w.color, burn: w.burn, w: w });
    }
  }
  function chargeStep(dt, boost, w, over) {
    if (w.fireT > 0) { w.fireT -= dt * boost; if (w.fireT <= 0) { w.fireT = 0; w.ready = true; SP.audio.play('skillReady'); } }
    else w.ready = true;
    if (w.ready && (w.sogT > 0 || w.trig || (((sys.auto() && !G.S.spar) || (w.co && !sys.stille())) && enemyInView()))) {
      if (!sys.wildHat(w, 'lade')) fireCharge(w, over);
      else if (sys.sog(w, dt)) { w.sogT = 0; fireCharge(w, over); w.fireT = Math.max(0.05, w.fireT - w.sogD); }
    }
    w.trig = false; entladen(w, dt);
  }
  /* Was ausgelöst ist, feuert zu Ende, auch wenn die Ladung das Schiff überhitzt hat */
  function entladen(w, dt) {
    if (w.salvoN > 0) { w.salvoT -= dt; while (w.salvoN > 0 && w.salvoT <= 0) { shoot(w); w.salvoN--; w.salvoT += SP.FORMER.lader.gap; } }
    if (w.burstT > 0) {
      const d = Math.min(dt, w.burstT);
      w.burstT -= d;
      updateBeam(d, 1 / (w.rate * w.burst), w);   // Schaden je Sekunde über den ganzen Takt bleibt dmg × rate
    }
  }
  /* Treffer einer Superwaffe ab der zweiten Ausbaustufe: größere Explosion; in der höchsten folgen Nachexplosionen. */
  function superHit(b, d, show) {   // show = false: Explosion derselben Salve ist schon gezeichnet
    const S = G.S;
    const R = Math.max(b.explode || 0, 50);
    if (show) FX.wucht(b.x, b.y, b.tier >= 3 ? R : R * 0.75, b);
    for (let i = 0; i < (b.after || 0) && S.blasts.length < 40; i++)
      S.blasts.push({ t: S.t + 0.12 * (i + 1), x: b.x + rand(-R, R) * 0.8, y: b.y + rand(-R, R) * 0.8, r: R, dmg: d * b.afterDmg, color: b.color, c3: b.c3, rb: b.rb, burn: b.burn, still: !show, w: b.w });
  }
  function updateBlasts() {
    const S = G.S;
    for (let i = S.blasts.length - 1; i >= 0; i--) {
      const q = S.blasts[i];
      if (S.t < q.t) continue;
      S.blasts.splice(i, 1);
      sys.mVon = q.w || null;   // nur für den Flugbericht
      if (q.glied) { sys.glied(q); sys.mVon = null; continue; }   // Kettenreaktion ab Stufe 7 (js/game/wild.js)
      if (!q.still) { FX.wucht(q.x, q.y, q.r, q); SP.audio.play('boom'); }
      for (const o of S.enemies) {
        if (o.dead || o.y < -o.r) continue;
        if (sys.near(o, q.x, q.y, q.r)) { damage(o, q.dmg, false); if (q.burn && !o.dead) { o.burn = Math.max(o.burn, q.burn); o.burnT = 3; } }
      }
      sys.mVon = null;
    }
  }

  /* Explosionen derselben Waffe dicht nacheinander werden als eine gezeichnet (SP.SALVE.knall): merkt Zeit und Ort an der Waffe. */
  function bang(b) {
    const w = b.w, t = G.S.t, q = w && w.bang;
    if (!w) return true;
    if (q && t - q.t < SP.SALVE.knall && t >= q.t && (b.x - q.x) * (b.x - q.x) + (b.y - q.y) * (b.y - q.y) < b.explode * b.explode * 2.25) return false;
    w.bang = { t: t, x: b.x, y: b.y };
    return true;
  }
  function hitEnemy(b, e) {
    const S = G.S; sys.woher = b.w || b.von; sys.wo = b; if (S.ber) sys.mTreffer(b);
    let d = b.dmg, crit = false;
    if (b.rueck && e.boss) d *= SP.WILD.boss;
    if (b.war && b.war.indexOf(e) >= 0) d *= SP.GUMMI.wieder;   // abgeprallt und zurück beim selben Gegner
    if (!b.nocrit && SP.rng() < (b.crit === undefined ? S.crit : b.crit)) { d *= 2; crit = true; }
    damage(e, d, crit);
    SP.audio.play('hit');
    if (b.burn && !e.dead) { e.burn = Math.max(e.burn, b.burn); e.burnT = 3; }
    const show = !b.explode || bang(b);
    if (b.explode) {
      if (show) FX.blast(b.x, b.y, b.explode, b);
      for (const o of S.enemies) {
        if (o === e || o.dead || o.y < -o.r) continue;
        if (sys.near(o, b.x, b.y, b.explode)) { damage(o, d * 0.5, false); if (o.dead) sys.nachknall(b.w, o, d * 0.5, 1); }
      }
      if (e.dead) sys.nachknall(b.w, e, d * 0.5, 1);
    }
    if (b.chain && b.form === 'flame') {   // Flammen treffen im Dauerlauf: der Funke springt im selben Takt wie beim Strahl
      if (b.w && S.t >= (b.w.funkT || 0)) { b.w.funkT = S.t + SP.ZUSTAND.kette.takt; sys.strike(b, e, d * 3); }
    } else if (b.frost || b.chain || b.hold) sys.strike(b, e, d);
    if (b.w && b.w.ring) sys.ringWave(b.w, b.x, b.y, d, e);
    if (show || crit) FX.hit(b, e, crit, d);
    if (b.tier > 1 && b.form !== 'flame') superHit(b, d, show);
    if (b.w && b.w.stoff && !b.splitter) sys.stoffTreffer(b.w, e, b.x, b.y, b.vx, b.vy);   // was der Stoff im Feld zurücklässt (stoffe.js)
    sys.woher = sys.wo = null;
  }
  /* Pendelausschlag eines Strahls: 0,24 im Bogenmaß; richtet er sich selbst aus, nur so weit, dass er knapp über beide Ränder seines Ziels hinausstreicht */
  function schwung(w, x, y) { const e = w.aim && w.ziel; return e ? Math.min(0.24, 1.9 * (e.r + 3 * w.width) / Math.max(60, Math.hypot(e.x - x, e.y - y))) : 0.24; }
  function updateBeam(dt, boost, w) {
    const S = G.S; sys.woher = w;
    const p = S.p, n = w.shown, oy = p.y + w.my * K.ship, bx = p.x + w.mx * K.ship, vor = w.strahlA, a0 = w.aim ? schwenkAngle(w, bx, oy, dt) : fireAngle(w, bx, oy);   // Strahl ab der Mündung des Platzes
    /* Was der Schwenk an Zeit ohne Treffer kostet (w.nach), holt der Strahl am nächsten Ziel nach: der Schaden je Sekunde bleibt gleich */
    const plus = w.aim && !w.sw ? w.nach || 0 : 0, zeit = dt + plus;
    if (plus) w.nach = 0;
    let traf = false;
    const aus = w.wave ? schwung(w, bx, oy) : 0;
    const one = w.dmg * w.rate * boost * (1 + w.crit);
    SP.audio.beam(w);
    for (let i = 0; i < n; i++) {
      const a = a0 + (n > 1 ? (i / (n - 1) - 0.5) * w.arc : 0) + (w.wave ? aus * Math.sin(S.t * 3.4 + i * 1.3) : 0);
      const dx = Math.cos(a), dy = Math.sin(a), half = 3 * w.width, hits = [], load = bundle(i, n, w.count), dps = one * load;
      for (const e of S.enemies) {
        if (e.dead || e.y < -e.r) continue;
        const h = sys.ray(e, bx, oy, dx, dy, half + slack(e));
        if (h) { h.e = e; hits.push(h); }
      }
      hits.sort(function (u, v) { return u.d - v.d; });
      const tl = sys.terrainRay(bx, oy, dx, dy, V.H + 200);   // Strahl endet am Gelände
      while (hits.length && hits[hits.length - 1].d - hits[hits.length - 1].r > tl) hits.pop();
      let len = V.H + 200, cnt = 0, first = null;
      const da = w.prall ? [] : null, treffer = function (e, d, x, y, dx, dy) {
        dot(e, d); traf = true;
        if (w.burn && !e.dead) { e.burn = Math.max(e.burn, w.burn); e.burnT = 3; }
        if (w.frost) sys.chill(e, w.frost * dt, w);
        FX.beamTouch(e, x, y, dx, dy, w, dt, S.t); sys.stoffTreffer(w, e, x, y, dx, dy);
      };
      for (const h of hits) {
        treffer(h.e, dps * zeit, bx + dx * h.d, oy + dy * h.d, dx, dy);
        if (!first) first = h;
        if (da) da.push(h.e);
        cnt++;
        if (cnt > w.pierce) { len = Math.max(10, h.d - h.r * 0.4); break; }
      }
      if (w.sw && !S.ter.length) sweep(w, vor + a - a0, a, bx, oy, half, dps * dt, hits);
      if (len > tl) len = tl;
      if (first && w.ring) sys.ringWave(w, bx + dx * (first.d - first.r * 0.5), oy + dy * (first.d - first.r * 0.5), dps * dt, first.e, true);
      if (first && (w.chain || w.hold || w.explode)) beamTick(w, i, first, bx + dx * first.d, oy + dy * first.d, dps);
      if (da && !w.sw) len = sys.knick(w, bx, oy, dx, dy, len, cnt > w.pierce ? 'gegner' : 'frei', da, half, w.pierce,   // knickt ab und läuft weiter (gummi.js)
        function (e, h, j, k, x, y, ux, uy) {
          const q = dps * Math.pow(SP.GUMMI.schaden, k), tx = x + ux * h.d, ty = y + uy * h.d;
          treffer(e, q * zeit, tx, ty, ux, uy);
          if (!j && (w.chain || w.hold || w.explode)) beamTick(w, i + k * 32, h, tx, ty, q, SP.GUMMI.kette);
        },
        function (x, y, a, l) { S.beams.push({ a: a, len: l, half: half * K.shot, z: K.shot, x: x, y: y, color: w.color, c2: w.c2, c3: w.c3, tg: w.tg, rb: w.rb, n: load }); });
      FX.beam(bx, oy, dx, dy, len, len < V.H + 200, half * K.shot, w, dt);
      S.beams.push({ a: a, len: len, half: half * K.shot, z: K.shot, x: bx, y: oy, color: w.color, c2: w.c2, c3: w.c3, tg: w.tg, rb: w.rb, n: load });
    }
    if (S.ber) sys.mStrahl(w, dt, traf);
    sys.woher = null;
    if (w.sw && !traf) w.nach = Math.min(SP.SCHWENK, (w.nach || 0) + dt);
  }
  /* Schwenk: auch Gegner treffen, die zwischen dem Winkel des vorigen Bildes (a) und dem jetzigen (b) liegen */
  function sweep(w, a, b, x, y, half, d, hits) {
    const da = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    if (Math.abs(da) < 0.02) return;
    for (const e of G.S.enemies) {
      if (e.dead || e.y < -e.r || hits.some(function (h) { return h.e === e; })) continue;
      const t = Math.atan2(e.y - y, e.x - x), q = Math.atan2(Math.sin(t - a), Math.cos(t - a)) / da;
      if (q > 0 && q < 1 && sys.ray(e, x, y, Math.cos(t), Math.sin(t), half)) dot(e, d);
    }
  }
  /* Strahl mit Kettensprung oder Explosion: beides im Takt SP.ZUSTAND.kette.takt am ersten Ziel; Schaden wie über die Zeit verteilt. */
  function beamTick(w, i, h, x, y, dps, kette) {
    const S = G.S, T = SP.ZUSTAND.kette.takt, at = w.tickAt || (w.tickAt = []);
    if (S.t < (at[i] || 0)) return;
    at[i] = S.t + T;
    if (w.chain || w.hold) sys.strike({ chain: kette ? Math.min(w.chain, kette) : w.chain, hold: w.hold, color: w.color }, h.e, dps * T);
    if (!w.explode) return;
    FX.ring(x, y, w.explode, w.color, 0.25);
    for (const o of S.enemies) if (o !== h.e && !o.dead && o.y > -o.r && sys.near(o, x, y, w.explode)) dot(o, dps * T * 0.5);
  }
  /* Energie auf einmal ausgeben (Fähigkeiten): nur, wenn danach noch etwas übrig ist */
  function useSkill() {
    const S = G.S;
    const p = S.p;
    if (!S.ship.skill || p.cd > 0 || p.dead || S.over || sys.stumm() || !sys.stromReicht(SP.ENERGY.skill)) return;
    p.cd = p.cdMax; sys.stromZahle(SP.ENERGY.skill); if (S.ber) S.ber.skill++;
    const id = S.ship.skill.id, col = S.ship.color;
    SP.audio.play('skill', { id: id });
    if (id === 'nova') {
      for (let i = 0; i < 32; i++) {
        const a = i / 32 * TAU;
        S.pb.push({ x: p.x, y: p.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, form: 'bullet', dmg: 10 * S.st.dmg * 4 + 20,
          r: 4 * K.shot, z: K.shot, pierce: 999, hit: null, life: 2, max: 2, burn: 0, explode: 0, color: SP.shotColor(col), nocrit: true });
      }
      clearBullets(p.x, p.y, 150); FX.ring(p.x, p.y, 150, col, 0.5); S.shake = 6;
    } else if (id === 'schild') {
      p.skill = 'schild'; p.skillT = 3.5; p.shield = S.maxShield;
      clearBullets(p.x, p.y, 210); FX.ring(p.x, p.y, 210, col, 0.55);
      for (const e of S.enemies) {
        if (!e.dead && sys.near(e, p.x, p.y, 210 - (e.hits ? 0 : e.r))) damage(e, 60 * S.st.dmg, false);
      }
    } else if (id === 'phase') {
      p.skill = 'phase'; p.skillT = 4; FX.ring(p.x, p.y, 90, col, 0.4);
    } else if (id === 'overcharge') {
      p.skill = 'overcharge'; p.skillT = 5; p.heat = 0; p.overheat = false; FX.ring(p.x, p.y, 110, col, 0.5);
    }
  }
  function clearBullets(x, y, r) {
    const S = G.S;
    S.eb = S.eb.filter(function (b) {
      const dx = b.x - x, dy = b.y - y;
      if (dx * dx + dy * dy > r * r) return true;
      FX.pop(b.x, b.y, b.color);
      return false;
    });
  }

  /* ---------- Schritte der Simulation (Aufruf aus update in core.js, in dieser Reihenfolge) ---------- */
  /* Upgrade-Drops: beim nächsten Abschuss nach Ablauf, notfalls von oben */
  function updateDropTimer(dt) {
    const S = G.S;
    S.dropT -= dt;
    if (S.dropT < -4 && !S.over) dropPickup(rand(40, W - 40), -20);
    S.smallT -= dt;
    if (S.smallT < -SP.SMALL_DROP.after && !S.over && !S.test) dropSmall(rand(40, W - 40), -20);
  }
  /* Rettungsnetz: Ein Wert, der keine endliche Zahl ist, steckt sonst alle folgenden an und bliebe bis zum Ende des Flugs. Ein solcher
     Wert ist immer ein Fehler im Spiel; S.geheilt zählt die Fälle, die Prüfungen verlangen 0. */
  const RUHE = { heat: 0, kuehl: 0, vx: 0, vy: 0, bank: 0, sDelay: 0, cd: 0, skillT: 0, inv: 0, hitT: 0 };
  function heile() {
    const S = G.S, p = S.p; let summe = p.energy + p.hull + p.shield + p.x + p.y + p.tx + p.ty;
    for (const k in RUHE) summe += p[k];
    for (const w of S.weapons) summe += w.fireT;
    if (isFinite(summe)) return;
    const soll = Object.assign({ energy: S.st.energyCap, hull: S.st.hull, shield: S.maxShield, x: W / 2, y: V.H - V.bot - 82 }, RUHE);
    for (const k in soll) if (!isFinite(p[k])) p[k] = soll[k];
    if (!isFinite(p.tx + p.ty)) { p.tx = p.x; p.ty = p.y; }
    for (const w of S.weapons) if (!isFinite(w.fireT)) w.fireT = w.charge ? 1 / w.rate : 0;
    for (const e of S.enemies) if (!isFinite(e.hp)) e.hp = e.maxhp;   // Dauerstrahlen rechnen ihren Schaden je Bild
    S.geheilt = (S.geheilt || 0) + 1;
  }
  function updatePlayer(dt) {
    heile();
    const S = G.S, p = S.p, st = S.st, keys = sys.keys;
    /* Spieler */
    if (!p.dead) {
      if (p.skillT > 0) { p.skillT -= dt; if (p.skillT <= 0) p.skill = null; }
      if (p.cd > 0) p.cd = Math.max(0, p.cd - dt);
      if (p.inv > 0) p.inv -= dt;
      if (p.hitT > 0) p.hitT -= dt;   // Schutz nach einem echten Treffer – nur in ihm rammt das Schiff weiter (nicht bei god=1)
      if (p.flash > 0) p.flash -= dt;
      const tot = p.aus > 0; if (tot) sys.ausfallSchritt(dt);
      const held = sys.impactStep(dt) || tot;   // Trefferwirkungen: Stoß, Betäubung, Festhalten – held = das Schiff nimmt keine Steuerung an
      const phase = p.skill === 'phase';
      let kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
      let ky = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
      /* Flug mit leichter Trägheit: die Geschwindigkeit nähert sich dem Sollwert an, statt sofort zu springen. */
      /* Energie: jede Komponente zieht nach Nutzung (SP.ENERGY) – Antrieb beim Bewegen, Schild beim Laden, Kühlung nach Auslastung
         (p.kuehl, 0 bis 1), Traktorstrahl beim Anziehen (p.zieht), Waffen beim Feuern (js/game/strom.js). Im Ausfall (p.aus) steht das Schiff still. */
      const EN = SP.ENERGY, charging = !tot && p.sDelay <= 0 && p.shield < S.maxShield;
      const vfull = st.speed * (phase ? 1.4 : 1);
      const thrust = Math.min(1, Math.sqrt(p.vx * p.vx + p.vy * p.vy) / vfull);
      const repairing = !tot && st.repair > 0 && p.hull < st.hull;
      const strom = tot ? 0 : sys.stromSchritt(dt, st.drawBoost * (0.15 + 0.85 * thrust), (charging ? st.drawShield : 0) + (repairing ? st.drawRepair : 0) + (p.zieht ? st.drawMagnet : 0), EN.cool * st.cool * p.kuehl);
      const vmax = vfull * sys.wirkTempo(), dz = dt / sys.zeitK;   // dz: In der Zeitlupe folgt das Schiff dem Finger in echter Zeit (moment.js)
      if (repairing) p.hull = Math.min(st.hull, p.hull + st.repair * strom * dt);
      /* Flug: leichte Beschleunigung und leichtes Abbremsen, aber kein Zurückfedern.
         Tasten: Schub in Richtung der Tasten; ohne Taste bremst das Schiff aus und bleibt stehen, wo es ausrollt.
         Ziehen: das Schiff fliegt zum Zielpunkt und bremst davor rechtzeitig ab (Bremsen greift schneller als
         Beschleunigen, damit es nicht über das Ziel hinausschießt und zurückkommt).
         Wendigkeit (st.agility: Attribut und Manöverdüse) teilt alle Zeiten – auch die Vorhaltezeit beim Ziehen, das
         Verhältnis von Bremsen zu Vorhalten bleibt also gleich. Die Geschwindigkeit nähert sich dem Sollwert höchstens
         ganz an (k ≤ 1) und der Sollwert reicht je Bild nie über den Zielpunkt hinaus: das Schiff wird nie zurückgezogen. */
      let wx, wy, tau; const agil = st.agility * sys.grip();   // nach einem schweren Stoß greift die Steuerung erst weich wieder
      if (held) { wx = 0; wy = 0; tau = tot ? 0.2 : 0.05; p.tx = p.x; p.ty = p.y; }
      else if (kx || ky) {
        const l = Math.sqrt(kx * kx + ky * ky);
        wx = kx / l * vmax * SP.ZIEHEN; wy = ky / l * vmax * SP.ZIEHEN; tau = 0.10 / agil;
        p.keyMode = true;
      } else if (p.keyMode) {
        wx = 0; wy = 0; tau = 0.13 / agil;
      } else {
        const dx = p.tx - p.x, dy = p.ty - p.y;
        const lead = Math.max(dz, 0.10 / agil);
        wx = dx / lead; wy = dy / lead;
        const wl = Math.sqrt(wx * wx + wy * wy), cap = vmax * SP.ZIEHEN;
        if (wl > cap) { wx *= cap / wl; wy *= cap / wl; }
        const braking = wx * wx + wy * wy < p.vx * p.vx + p.vy * p.vy;
        tau = (braking ? 0.03 : 0.08) / agil;
      }
      const k = Math.min(1, dz / tau);
      p.vx += (wx - p.vx) * k; p.vy += (wy - p.vy) * k;
      p.x += p.vx * dz; p.y += p.vy * dz;
      if (p.keyMode || held) { p.tx = p.x; p.ty = p.y; }
      if (p.x < 14) { p.x = 14; p.vx = 0; } else if (p.x > W - 14) { p.x = W - 14; p.vx = 0; }
      if (p.y < 50) { p.y = 50; p.vy = 0; } else if (p.y > V.H - V.bot) { p.y = V.H - V.bot; p.vy = 0; }
      sys.terrainPush(p);
      p.bank += (Math.max(-1, Math.min(1, p.vx / (vmax * 1.2))) - p.bank) * Math.min(1, dt / 0.12);
      if (p.reflectT > 0) p.reflectT -= dt;
      if (p.sDelay > 0) p.sDelay -= dt; else if (charging) p.shield = Math.min(S.maxShield, p.shield + st.regen * strom * dt);

      /* Wingmen folgen versetzt und feuern Standardgeschosse */
      for (let i = 0; i < S.wings.length; i++) {
        const w = S.wings[i], side = i % 2 ? 1 : -1, rank = (i >> 1) + 1, f = Math.min(1, dt / 0.16);
        w.x += (p.x + side * 28 * K.ship * rank - w.x) * f; w.y += (p.y + 12 * K.ship * rank - w.y) * f;
      }
      if (S.wings.length && !S.over && !(p.aus > 0) && !sys.wingStill()) {
        S.wingT -= dt;
        if (S.wingT <= 0) {
          S.wingT = 0.45;
          SP.audio.play('wing'); if (S.kern) sys.kernHeizt(null, 0.45, S.wings.length * 6 * st.dmg / 0.45);
          for (const w of S.wings) S.pb.push({ x: w.x, y: w.y - 8 * K.ship, vx: 0, vy: -560, form: 'bullet', dmg: 6 * st.dmg, r: 2.5 * K.shot, z: K.shot,
            pierce: 0, hit: null, life: 3, max: 3, burn: 0, explode: 0, color: SP.shotColor(S.ship.color) });
        }
      }

      /* Hitze: aktive Waffen heizen auf, die Kühlung führt ab; bei 100 ist die Bewaffnung gesperrt. */
      S.beams.length = 0; const hitzeVor = p.heat;
      const kv = st.cool * (S.kuehl || 1) * dt, KQ = SP.KUEHLUNG, weg = Math.min(p.heat, kv * (KQ.kalt + (1 - KQ.kalt) * Math.min(1, p.heat / KQ.voll)));   // S.kuehl: Hitze oder Kälte des Umfelds (umfeld.js)
      if (dt > 0) p.kuehl = Math.min(1, weg / kv);   // so viel ihrer Leistung braucht die Kühlung in diesem Bild
      p.heat -= weg;
      if (p.overheat && p.heat <= SP.HEAT_RESUME) p.overheat = false;
      const stumm = sys.stumm();
      if (!S.over && !p.overheat && !stumm) {   // betäubt, geschleudert, nach einem Zusammenstoß oder ohne Strom (strom.js): die Waffen schweigen
        const over = p.skill === 'overcharge', boost = phase ? 1.5 : over ? 1.3 : 1;
        for (const w of S.weapons) {
          if (sys.ausgefallen(w)) continue;   // nach einem schweren Treffer (impact.js)
          if (w.charge) { chargeStep(dt, boost, w, over); continue; }   // aufladende Waffen: laden immer, feuern auf Knopfdruck
          if (!w.on || sys.leuchtet(w)) continue;   // im Schleichflug scheint die Taschenlampe still (schleichflug.js)
          if (S.kern) sys.kernHeizt(w, dt * boost);
          if (!over) p.heat += w.heatBase * (1 - w.cut) * boost * dt;   // höhere Feuerrate (Phasenmodus) heizt entsprechend mehr
          if (w.form === 'beam' && !w.rail) { updateBeam(dt, boost, w); continue; }
          w.fireT -= dt * boost;
          let guard = 0;
          while (w.fireT <= 0 && guard++ < 6) { shoot(w); w.fireT += 1 / w.rate; }
        }
        if (p.heat >= 100) { p.heat = 100; p.overheat = true; S.beams.length = 0; FX.text(p.x, p.y - 34, 'OVERHEATED', '#ff5566', true); }
      }
      else if (!S.over && !stumm) for (const w of S.weapons) if (w.charge) entladen(w, dt);   // überhitzt: nur Begonnenes
      sys.hitzeWarnen(dt, hitzeVor);
    } else S.beams.length = 0;
    if (!S.over) SP.audio.flags(p.overheat, !!S.ship.skill && p.cd <= 0 && sys.stromReicht(SP.ENERGY.skill));
    SP.audio.action(S);

    for (const w of S.weapons) if (w.aimFx > 0) w.aimFx -= dt;   // Zielanzeige des Scharfschützengewehrs verblasst
    for (const w of S.weapons) if (w.flashT > 0) w.flashT -= dt;   // Mündungsblitz der Kanone
  }
  function updateShots(dt) {
    const S = G.S;
    sys.updateFronts(dt); sys.updateFelder(dt);
    /* Spielergeschosse */
    for (const b of S.pb) {
      if (b.homing || b.wave) steerShot(b, dt);
      if (b.wende > 0 && (b.wende -= dt) <= 0) sys.wenden(b);   // Nova: der Ring stürzt nach innen (wende.js)
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.form === 'flame') { b.vx *= 1 - SP.FLAMME_BREMSE * dt; b.vy *= 1 - SP.FLAMME_BREMSE * dt; FX.flameShot(b, dt); }
      if (b.wave) sys.umkehren(b);
      if (b.fed > 0) sys.prallKante(b);
      if (b.life <= 0 || b.y < -30 || b.y > V.H + 30 || b.x < -30 || b.x > W + 30) { b.dead = true; continue; }
      let weit = 0, bx = b.x, by = b.y;   // Flammen suchen nur dreißigmal je Sekunde nach Treffern, dafür um die Mitte der seither geflogenen Strecke
      if (b.form === 'flame' && b.w) { b.sucht = (b.sucht || 0) + dt; if (b.sucht < 0.0333) { if (sys.pbTerrain(b, dt)) b.dead = true; continue; } const q = b.sucht * 0.5; bx -= b.vx * q; by -= b.vy * q; weit = Math.sqrt(b.vx * b.vx + b.vy * b.vy) * q * 0.3; b.sucht = 0; }
      const br = weit + b.r * (b.form === 'flame' ? 1 + 2.2 * (1 - b.life / b.max) : 1 + 0.5 * ((b.n || 1) - 1)) / K.shot;   // Bündel sind breiter; trifft so breit wie vor der Verkleinerung
      for (const e of S.enemies) {
        if (e.dead || e.y < -e.r) continue;
        if (!sys.near(e, bx, by, br + slack(e))) continue;
        if (b.hit && b.hit.indexOf(e) >= 0) continue;
        hitEnemy(b, e); sys.splittern(b, e);
        if (b.fed > 0 && (b.pierce <= 0 || b.form === 'flame')) { sys.prallGegner(b, e); break; }   // erst durchschlagen, dann abprallen
        if (b.pierce > 0) { b.pierce--; sys.wachsen(b); (b.hit || (b.hit = [])).push(e); }
        else { b.dead = true; break; }
      }
      if (!b.dead && sys.pbTerrain(b, dt)) b.dead = true;
    }
  }
  function updateDrops(dt) {
    const S = G.S, p = S.p, st = S.st;   // st: Stand zu Beginn – ein eingesammeltes Upgrade ändert die Reichweite erst im nächsten Bild
    p.zieht = false;   // zieht der Traktorstrahl gerade etwas an?
    /* Münzen: fallen aus zerstörten Gegnern, werden angezogen und zählen erst beim Einsammeln */
    for (const m of S.coins) {
      m.t += dt;
      const dx = p.x - m.x, dy = p.y - m.y, d2 = dx * dx + dy * dy, reach = st.coinReach, pull = S.over === 'win' || (!p.dead && !(p.aus > 0) && d2 < reach * reach);
      if (pull) { p.zieht = true; const d = Math.sqrt(d2) || 1, v = S.over === 'win' ? 620 : Math.min(SP.COIN_MAGNET.max, SP.COIN_MAGNET.pull + reach); m.x += dx / d * v * dt; m.y += dy / d * v * dt; m.vx = m.vy = 0; }
      else { m.vx *= Math.pow(0.05, dt); m.vy += (60 - m.vy) * Math.min(1, dt * 3); m.x += m.vx * dt; m.y += m.vy * dt; }
      m.x = sys.freeX(m.x, m.y, SP.COINS.margin);   // Gangwände schieben Münzen vor sich her: sie bleiben erreichbar
      if (!p.dead && d2 < 24 * 24) { m.dead = true; S.credits += m.v; SP.audio.play('muenze', { vol: 0.35, k: 1.7 }); }
      else if (m.y > V.H + 20) { m.dead = true; if (S.ber) sys.mWeg(m); }
    }
    S.coins = S.coins.filter(sys.alive);

    /* Upgrade-Drops einsammeln */
    for (const u of S.pickups) {
      if (u.warten) continue;   // die zweite Bosswaffe liegt, bis finish sie einsammelt: Ein freier Platz gehört der Signaturwaffe
      if (u.sig && u.t < 1.9) { u.t += dt; u.x += (W / 2 - u.x) * 3 * dt; u.y += (V.H * 0.46 - u.y) * 3 * dt; continue; }   // Signaturwaffe: schwebt erst in die Bildmitte (signatur.js)
      u.t += dt;
      const dx = p.x - u.x, dy = p.y - u.y, d2 = dx * dx + dy * dy;
      const won = S.over === 'win';   // nach dem Sieg geht auch kein Upgrade verloren
      if (!p.dead && (won || (!(p.aus > 0) && d2 < st.reach * st.reach))) { p.zieht = true; const d = Math.sqrt(d2) || 1, v = won ? 620 : 260; u.x += dx / d * v * dt; u.y += dy / d * v * dt; }
      else { u.y += 65 * dt; u.x = sys.freeX(u.x, u.y, 14); }
      if (!p.dead && d2 < 26 * 26) { u.dead = true; applyPickup(u.type, u.w); }
      else if (u.y > V.H + 30 && S.over !== 'win') { u.dead = true; if (S.ber) sys.mWeg(u); }   // nach dem Sieg geht kein Fundstück mehr verloren (finish)
    }
    S.pickups = S.pickups.filter(sys.alive);
  }

  Object.assign(sys, { railTrail: railTrail, dot: dot, flushDmg: flushDmg, damage: damage, kill: kill, hurt: hurt, dropCoins: dropCoins, dropPickup: dropPickup, dropSmall: dropSmall, applyPickup: applyPickup, keepPickup: keepPickup,
    refreshStats: refreshStats, shoot: shoot, strahl: updateBeam, fireAngle: fireAngle, useSkill: useSkill, treffer: treffer, updateBlasts: updateBlasts,
    updateDropTimer: updateDropTimer, updatePlayer: updatePlayer, updateShots: updateShots, updateDrops: updateDrops });
})();
