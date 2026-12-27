/* Endlosmodus im Flug (ENDLOS.md 2.2, 3.5, 5.1, 8.1): fliegt eine Etappe aus SP.endlosPlan und bucht sie im Laufstand
   (js/model/endlos.js). Die übrige Engine kennt davon nur S.endlos (im Kampagnenflug null) und ruft die Funktionen hier an
   wenigen Stellen auf: Start, Sichern und Ende in core.js, Grenzen in enemies.js, Boss in bosses.js.
   Im Flug gilt S.stufe = Stufe der Etappe + 1, S.idx = Stufe der Etappe (Gefahr im Maß der Missionen): Vorhalt, Fächer, Schusstempo und -takt, Gegnerwaffen,
   Randdruck und Signaturen folgen damit den Tabellen der Kampagne. Die Faktoren schuss und takt des Plans werden deshalb nicht
   zusätzlich angewandt; tempo (Tempo der Gegner) und schussMax (schnellstes Geschoss) gelten, weil die Engine dafür nichts hat. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W;
  const PUNKTE = 100;      // Punkte je Abschuss (ENDLOS.md 1.5), bis es die Combo gibt
  const RESERVE = 6;       // so viele Geschosse vor der Grenze setzen normale Gegner aus: ein Fächer passt noch darunter
  const KLEIN = { mine: true, shard: true, node: true };   // Bewegungsarten, die als Kleinteile zählen (Minen, Scherben, Netzknoten)

  /* Startet die Etappe L (Ergebnis von SP.endlosPlan). lauf = Laufstand, in dem sie gebucht wird; ohne lauf ein freier Flug,
     der nichts bucht (Entwicklerparameter, Messung). */
  G.endlosStart = function (L, lauf) {   // sturm.js: Elitegegner und Schwärme ab Etappe 6
    G.start(L.endlos.stufe, 0, null, { L: L, id: lauf ? lauf.id : null, hilfe: SP.endlosHilfe(lauf) });
    sys.sturmElite(G.S);
    if (lauf) SP.act.endlosAbflug({ id: lauf.id, nr: L.endlos.nr });
  };

  /* Zustand des Etappenflugs (S.endlos), angelegt in G.start. max = Höchstwerte dieses Flugs (Messung). */
  sys.endlosFlug = function (o) {
    const e = o.L.endlos, boss = e.abschluss === 'boss';
    return { id: o.id, frei: !o.id, nr: e.nr, g: e.g, platz: e.platz, boss: boss, dropZeile: e.dropZeile, tempo: e.tempo, schussMax: e.schussMax, bossHp: e.bossHp,
      drops: SP.ENDLOS_LAUF.drops[e.art] || null,   // eigener Takt der großen Drops (von null dichter); null = SP.DROP_EVERY
      sturm: sys.sturmNeu(o.L), grenzen: e.grenzen, brennt: e.brennt, bossCr: e.einnahme.abschluss, praemie: e.einnahme.praemie + (boss ? 0 : e.einnahme.abschluss),   // Abschlussanteil: beim Boss als seine Münzen, sonst mit der Prämie
      zulage: e.einnahme.zulage, muenzen: e.einnahme.muenzen,
      bed: e.bed, scharf: e.scharf, feuer: e.feuer, tief: 1,   // Bedrohung, zielende Gegner, ihre Schussfolge; tief = tiefster Stand von Hülle + Schild
      kampf: 0, zuEnde: false, max: { gegner: 0, klein: 0, geschosse: 0, schwarm: 0, summe: 0, n: 0 } };
  };
  /* Sekunden bis zum nächsten großen Drop (combat.js, enemy-weapons.js), im Etappenflug nach seiner Art */
  sys.dropTakt = function () { const E = G.S.endlos, d = E && E.drops || SP.DROP_EVERY; return SP.util.rand(d[0], d[1]); };
  /* Ansage beim Start */
  sys.endlosBanner = function (L) {
    const txt = ('STAGE ' + L.endlos.nr + ' · ' + L.name).toUpperCase();
    const h = G.S.hilfe;
    return { txt: txt, zwei: 'DANGER ' + String(Math.round(L.endlos.g * 10) / 10) + (L.endlos.bed ? ' · THREAT ' + L.endlos.bed : '') + (h ? ' · REINFORCEMENT +' + Math.round(h * 100) + '%' : ''), life: 2.4, px: Math.min(24, Math.floor(580 / txt.length)) };
  };

  /* ---------- Grenzen (3.5) ---------- */
  function klein(e) { return KLEIN[e.def.ai] === true; }
  function zaehlt(e) { return !e.def.solid && !e.def.rand && !e.schwarm; }   // Gelände und Randgeschütze sind keine Gegner im Sinn der Grenze, Schwärme haben ihre eigene (sturm.js)
  /* Ist das Feld voll? Ohne typ: lebende Gegner (die Wellenuhr wartet). Mit typ: Nachwuchs dieser Art setzt aus – Minen und
     Scherben an ihrer eigenen Grenze, alles andere an der der Gegner. */
  sys.endlosVoll = function (typ) {
    const S = G.S, Z = S.endlos.grenzen, d = typ === undefined ? null : SP.ENEMIES[typ], kl = !!d && KLEIN[d.ai] === true;
    let n = 0;
    for (const e of S.enemies) if (!e.dead && (kl ? klein(e) : !klein(e) && zaehlt(e))) n++;
    return n >= (kl ? Z.klein : Z.gegner);
  };
  /* Zu viele Gegnergeschosse: normale Gegner verschieben ihren Schuss (Abschlussgegner nie). */
  sys.endlosDicht = function () { const S = G.S; return S.eb.length > S.endlos.grenzen.geschosse - RESERVE; };

  /* ---------- Zielen (3.9) und Treffer (3.10) ---------- */
  /* Neuer Gegner: Er zielt mit oder ohne Vorhalt (zielV; enemies.js), schießt bald zum ersten Mal und in der Folge der Bedrohung */
  sys.endlosGegner = function (e) {
    const E = G.S.endlos, Z = SP.ENDLOS.ziel; if (!E.scharf) return;
    e.zielV = SP.rng() < Z.vorhalt ? 1 : 0; e.feuerT = 1 / E.feuer;
    if (e.def.fire) e.fireT = SP.util.rand(Z.erst[0], Z.erst[1]) * e.def.fire.every;
  };
  /* Schutz nach einem Treffer: Läuft gerade der eines Treffers (kein anderer), liefert sie ihn: { d: stärkster Treffer darin, weg: bisher verloren, bis }. Ein stärkerer zählt dann mit dem Unterschied (hurt in combat.js). */
  sys.endlosFolge = function () { const S = G.S, p = S.p, q = p.schlag; return S.endlos && S.endlos.scharf && q && !(p.touchT > 0) && S.t + p.inv <= q.bis + 0.03 ? q : null; };

  /* ---------- Boss der Etappe ---------- */
  /* Leben nach der Gefahr; seine Münzen sind der Abschlussanteil der Etappe (sonst ein fester Betrag seiner Mission). */
  sys.endlosBoss = function (e) {
    const E = G.S.endlos;
    if (E.bossHp > 0) e.hp = e.maxhp = Math.round(E.bossHp * (e.def.mitSchild || 1) * (SP.ENDLOS.boss.leben[e.type] || 1));   // sein Schild kommt dazu; leben: seine Heilung und Pausen
    e.def = Object.assign({}, e.def, { credits: E.bossCr });
    e.hast = SP.ENDLOS.boss.hast;   // seine Uhr läuft schneller: dichtere Angriffe im kürzeren Kampf (enemies.js)
  };

  /* ---------- Schritt der Simulation (update in core.js, nach dem Ausflug der Kampagnen-Etappen) ---------- */
  sys.endlosSchritt = function (dt) {
    const S = G.S, E = S.endlos, p = S.p, M = E.max;
    let n = 0, k = 0, l = 0;
    for (const e of S.enemies) { if (e.dead) continue; if (e.schwarm) l++; else if (klein(e)) k++; else if (zaehlt(e)) n++; }
    if (l > M.schwarm) M.schwarm = l;
    if (!S.over) E.tief = Math.min(E.tief, (p.hull + p.shield) / (S.st.hull + S.maxShield));
    M.summe += S.eb.length; M.n++;
    sys.sturmSchritt(dt);
    if (n > M.gegner) M.gegner = n;
    if (k > M.klein) M.klein = k;
    if (S.eb.length > M.geschosse) M.geschosse = S.eb.length;
    /* Abschlusskampf gegen Festhängen: der Boss brennt aus */
    const b = S.boss;
    if (b && !S.over) {
      E.kampf += dt;
      if (E.kampf > E.brennt.ab) { b.hp -= b.maxhp * E.brennt.je * dt; FX.burn(b, dt); if (b.hp <= 0) sys.kill(b); }
    }
    if (S.over !== 'win') return;
    if (!E.zuEnde) {   // eben geschafft: Ansage und die sichere Beute der Etappe (ein Boss lässt meist schon selbst Waffen fallen)
      E.zuEnde = true;
      S.banner = { txt: 'STAGE ' + E.nr + ' CLEARED', life: 2.6 };
      if (!E.boss || !S.pickups.some(function (u) { return u.type === 'weapon'; })) S.pickups.push({ type: 'weapon', w: SP.rollWeaponDrop(E.dropZeile), x: W / 2, y: Math.round(V.H * 0.3), t: 0 });
    }
    if (!E.boss && S.overT <= 1.1 && !p.dead) {   // Ausflug wie nach einer Etappe der Kampagne (stages.js)
      if (E.outY === undefined) { E.outY = p.y; E.outV = 60; }
      E.outV += 1900 * dt; E.outY -= E.outV * dt; p.y = E.outY;
    }
  };

  /* ---------- Buchen ---------- */
  /* Münzen und Flugzeit aus dem laufenden Flug sichern (bank in core.js): gemeldet wird alles bisher Eingesammelte, der Laufstand
     schreibt nur gut, was über das schon Gutgeschriebene hinausgeht. */
  sys.endlosBank = function () {
    const S = G.S, E = S.endlos;
    if (E.frei) return;
    SP.act.endlosBank({ id: E.id, nr: E.nr, cr: S.credits, t: S.t });
    S.paid = S.credits;
  };
  /* Ende des Flugs (finish in core.js). leise: ohne Klang und ohne Oberfläche (Zeitraffer, Abbruch nach dem Sieg). */
  sys.endlosEnde = function (win, leise) {
    const S = G.S, E = S.endlos, found = Object.keys(S.found).map(function (k) { return S.found[k]; });
    E.aus = { win: win, t: S.t, kills: S.kills, pkt: PUNKTE * S.kills, cr: S.credits };
    if (E.frei) return;
    const m = { id: E.id, nr: E.nr, cr: S.credits, kills: S.kills, pkt: PUNKTE * S.kills, t: S.t };
    /* Zulage: für die geschaffte Etappe ganz, sonst anteilig danach, wie weit man kam (SP.ENDLOS.zulage) */
    const Z = SP.ENDLOS.zulage, weit = win ? 1 : Z.niederlage * Math.min(1, Math.max(S.credits / Math.max(1, E.muenzen), S.t / Z.dauer));
    m.zulage = Math.round(E.zulage * weit / SP.COINS.round) * SP.COINS.round;
    const r = win ? SP.act.endlosEtappe(Object.assign(m, { praemie: E.praemie, gef: E.g, funde: found.reduce(function (a, f) { return a + (f.pts ? 1 : f.n); }, 0), boss: E.boss, weg: SP.endlosWeg(S.L), tief: E.tief }))
      : SP.act.endlosNiederlage(m);
    S.paid = S.credits;
    if (leise) return;
    SP.audio.play(win ? 'win' : 'lose'); SP.audio.music('menu');
    SP.ui.onEndlosEnde({ win: win, r: r, nr: E.nr, g: E.g, earned: S.credits, zulage: m.zulage, praemie: win ? E.praemie : 0, kills: S.kills, found: found });
  };
})();
