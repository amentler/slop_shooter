/* Etappengenerator des Endlosmodus (ENDLOS.md 2, 3, 5.1). Werte: SP.ENDLOS (js/data/endlos.js).
   SP.endlosPlan(lauf, nr, karte) liefert die Etappe nr eines Laufs als Level-Objekt in der Form von SP.stageLevel (js/model/run.js):
   id, name, tint, waves, terrain, hpMul, dmgMul, creditMul, boss … – dazu unter endlos alles, was nur der Endlosmodus kennt.
   Der Plan hängt nur von lauf.seed, nr, karte, lauf.c, lauf.art, lauf.weg und lauf.bed (Bedrohung) ab; er wird nie gespeichert. Der Generator erfindet
   keine Wellen: Er zieht die Wellen aller abgeschlossenen Missionen als Karten und passt nur Zeit und Anzahl an. */
(function () {
  'use strict';
  const SP = window.SP, E = SP.ENDLOS, has = SP.has;
  const r2 = function (v) { return Math.round(v * 100) / 100; }, r3 = function (v) { return Math.round(v * 1000) / 1000; };
  const kopie = function (o) { return JSON.parse(JSON.stringify(o)); };
  const int = function (n) { return Math.floor(SP.rng() * n); };   // Zufallszahl 0 … n − 1 aus der festen Folge des Plans

  /* ---------- Vorrat: alle Wellen und Geländevorlagen der Missionen, einmal gelesen ---------- */
  let V = null;
  function gangBis(d) { return d.t + (SP.TERRAIN.lead + (d.walls.length + 1) * d.step + E.gelaende.feldH + 30) / d.speed; }   // so lange ist der Gang im Bild
  function vorrat() {
    if (V && V.n === SP.ENDLOS_REIHE.length) return V;
    const rolle = {}, karten = [], nachTyp = {}, erst = {}, gangTyp = {}, gel = [], G = E.gelaende;
    Object.keys(E.rollen).forEach(function (r) { E.rollen[r].forEach(function (t) { rolle[t] = r; }); });
    SP.ENDLOS_REIHE.forEach(function (L, m) {
      const vor = [];
      SP.stagesOf(L).forEach(function (s, si) {
        const gaenge = s.terrain.filter(function (d) { return d.kind === 'gang'; }).map(function (d) { return [d.t, gangBis(d)]; });
        s.waves.forEach(function (w) {
          const im = w[4] === 0.5 && gaenge.some(function (g) { return w[0] >= g[0] && w[0] < g[1]; });
          const k = { id: karten.length, m: m, typ: w[1], n: w[2], gap: w[3], x: w[4], elite: w[5] === 'elite', rolle: rolle[w[1]] || null };
          karten.push(k); (nachTyp[k.typ] = nachTyp[k.typ] || []).push(k);
          if (!has(erst, k.typ)) erst[k.typ] = m + 1;
          if (im) gangTyp[k.typ] = true;
        });
        const arten = {};
        s.terrain.forEach(function (d) { if (G.begleit.indexOf(d.kind) < 0) (arten[d.kind] = arten[d.kind] || []).push(d); });
        Object.keys(arten).forEach(function (a) {
          vor.push({ m: m, etappe: si, art: a, teile: arten[a], begleit: s.terrain.filter(function (d) { return G.begleit.indexOf(d.kind) >= 0; }) });
        });
      });
      gel.push(vor);
    });
    return (V = { n: SP.ENDLOS_REIHE.length, rolle: rolle, karten: karten, nachTyp: nachTyp, erst: erst, gangTyp: gangTyp, gel: gel });
  }
  SP.endlosVorrat = vorrat;

  /* ---------- Gefahr und Steigerung ---------- */
  const klemmC = function (c) { return Math.max(E.abC, Math.min(SP.STUFE_MAX, Math.floor(+c || 0))); };
  /* Gefahr der Etappe nr (ab 1) für die Art 'schiff' | 'neu' bei C abgeschlossenen Missionen, ohne den Aufschlag einer Karte. */
  SP.endlosGefahr = function (art, c, nr) {
    const T = E.gefahr[art === 'neu' ? 'neu' : 'schiff'];
    let g = T.start + (T.c ? klemmC(c) : 0), von = 1;
    for (const z of T.bis) {
      const bis = z[0] === null ? nr : Math.min(nr, z[0]);
      if (bis > von) { g += (bis - von) * z[1]; von = bis; }
    }
    return r2(Math.max(1, g));
  };
  /* Wert einer Zeile aus SP.ENDLOS.steig bei der Gefahr g: zwischen ganzen Werten geometrisch (geo) oder linear, über der Tabelle je G plus mehr. */
  function wert(zeile, g, geo, mehr) {
    const n = zeile.length;
    if (g <= 1) return zeile[0];
    if (g >= n) return zeile[n - 1] + mehr * (g - n);
    const i = Math.floor(g) - 1, f = g - Math.floor(g), a = zeile[i], b = zeile[i + 1];
    return geo ? a * Math.pow(b / a, f) : a + (b - a) * f;
  }
  const hebel = function (h, g) { return r3(Math.min(h.max, 1 + h.je * (g - 1))); };
  const dichte = function (g) { return Math.min(E.budget.max, E.budget.start + E.budget.je * (g - 1)); };
  /* Einnahme eines Siegs bei der Gefahr g (WIRTSCHAFT.md 1.1), über gMax gleichmäßig weiter. Ungerundet; SP.endlosW (js/model/endlos.js)
     rechnet Sold und Meilensteine aus C ≤ 10 und bleibt über gMax stehen. */
  function siegW(g) { const N = E.einnahme; return N.w0 * Math.pow(N.basis, Math.min(N.gMax, g) - 1) * (1 + N.mehr * Math.max(0, g - N.gMax)); }
  /* Einnahme der Etappe nr aus der Gefahr g0 ohne Karte; mehr, als eine Kasse fasst, gibt es nie. c = klemmC(…) */
  function einnahme(art, c, nr, g0) {
    const N = E.einnahme;
    return Math.min(SP.ECO.cap, N.grund[art] * siegW(art === 'schiff' && c < SP.STUFE_MAX ? Math.min(g0, c + N.vorgriff) : g0) * E.plaetze[(nr - 1) % E.sektor].anteil);
  }

  /* ---------- Gegner im gleichen Maß (10.3) ----------
     Die Referenz: ein Spieler, der in jeder Etappe davor feste Anteile der Einnahme gleichmäßig in Waffen und Geräte gesteckt hat
     (SP.ENDLOS.veredelung.referenz; immer Karte A). Preis und Wirkung sind dieselben wie beim Veredeln (SP.vFuer, SP.vFaktor). Hängt nur
     von Art, C und Etappe ab, nie von der Ausrüstung. n = Veredelung je Stück (gebrochen), f = ihr Faktor: waffen für Leben und Boss,
     geraete für den Schaden der Gegner. summe = Einnahmen der Etappen davor. */
  SP.endlosReferenz = function (art, c, nr) {
    const R = E.veredelung.referenz;
    art = art === 'neu' ? 'neu' : 'schiff'; c = klemmC(c);
    let summe = 0;
    for (let i = 1; i < nr; i++) summe += einnahme(art, c, i, SP.endlosGefahr(art, c, i));
    const teil = function (anteil, stueck, paar) { const n = SP.vFuer(summe * anteil / stueck); return { n: n, f: SP.vFaktor(n * paar) }; };
    return { summe: summe, waffen: teil(R.waffen, R.nWaffen, 1), geraete: teil(R.geraete, R.nGeraete, R.paar) };
  };

  /* ---------- Zulage (5.5) ----------
     Bedarf: was die Veredelung der Referenzstücke kostet, bis Kampfkraft und Haltbarkeit den Gegnern der Etappe nr gleichkommen. Aus Stufen und
     Schiffen kommt höchstens die Kraft, die zu G 10 gehört, mit Schiff und C unter 10 die von Mission C + 1. */
  function bedarf(art, c, nr) {
    const S = E.steig, N = E.einnahme, V = E.veredelung, Q = V.referenz, g = SP.endlosGefahr(art, c, nr), R = SP.endlosReferenz(art, c, nr);
    const eigen = Math.min(g, N.gMax, art === 'schiff' && c < SP.STUFE_MAX ? c + N.vorgriff : N.gMax);
    const kosten = function (gegner, selbst, stueck, paar) { return stueck * SP.vWert(Math.max(0, (gegner / selbst - 1) / (V.je * paar))); };
    return kosten(wert(S.leben, g, true, S.lebenMehr) * R.waffen.f, wert(S.leben, eigen, true, 0), Q.nWaffen, 1) +
      kosten(wert(S.schaden, g, false, S.schadenMehr) * R.geraete.f, wert(S.schaden, eigen, false, 0), Q.nGeraete, Q.paar);
  }
  /* Zulage der Etappe nr zu ihrer Einnahme (Karte A), 0 = das Geld reicht auch so. Hängt nur von Art, C und Etappe ab. */
  SP.endlosZulage = function (art, c, nr) {
    art = art === 'neu' ? 'neu' : 'schiff'; c = klemmC(c);
    const Z = E.zulage, anteil = E.plaetze[(nr - 1) % E.sektor].anteil, a = Math.max(1, nr - Z.zurueck), b = nr + Z.vor;
    const soll = Math.max(Z.je * (bedarf(art, c, b) - bedarf(art, c, a)) / (b - a), Z.spuerbar * bedarf(art, c, nr));
    return Math.min(SP.ECO.cap, Math.max(0, soll * anteil - einnahme(art, c, nr, SP.endlosGefahr(art, c, nr))));
  };

  /* ---------- Startwerte und Verlauf ---------- */
  function mische(seed, nr, karte) {
    let h = (seed >>> 0) ^ 0x9E3779B9;
    h = Math.imul(h ^ (nr + 0x7F4A7C15), 0x85EBCA6B); h ^= h >>> 13;
    h = Math.imul(h ^ (karte + 1), 0xC2B2AE35); h ^= h >>> 16;
    return h >>> 0;
  }
  /* Der Verlauf als geprüfte Liste: nur Einträge früherer Etappen, älteste zuerst. */
  function verlauf(lauf, nr) {
    const w = lauf && Array.isArray(lauf.weg) ? lauf.weg : [];
    return w.filter(function (e) { return e && typeof e === 'object' && +e.nr >= 1 && +e.nr < nr; }).sort(function (a, b) { return a.nr - b.nr; });
  }
  function mischen(l) { for (let i = l.length - 1; i > 0; i--) { const j = int(i + 1), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }

  /* ---------- Thema und Boss (2.4, 2.5) ----------
     Beide Karten ziehen aus derselben gemischten Liste ohne Zurücklegen: Karte A das erste, Karte B das zweite Thema. Die Liste hängt
     nur von Startwert, Nummer und Verlauf ab und rechnet mit der Gefahr ohne Aufschlag. In Platz 5 ist das Thema die Mission des Bosses. */
  function themaWahl(seed, nr, karte, c, g0, platz, weg, bekannt) {   // bekannt: Bosse, denen man begegnet ist; fehlt es (ältere Läufe), sind es alle
    const vor = weg.filter(function (e) { return e.nr === nr - 1; })[0], bosse = weg.filter(function (e) { return e.boss; });
    const letzterBoss = bosse.length ? bosse[bosse.length - 1].boss : null, alle = [], bossPlatz = E.plaetze[platz].abschluss === 'boss';
    let kand = [];
    for (let m = 0; m < c; m++) alle.push(m);
    if (bossPlatz) {
      kand = alle.filter(function (m) { return SP.ENDLOS_REIHE[m].boss && g0 >= m + 1 - E.boss.vor && (!bekannt || bekannt.indexOf(SP.ENDLOS_REIHE[m].boss) >= 0); });
      if (!kand.length && bekannt) kand = alle.filter(function (m) { return bekannt.indexOf(SP.ENDLOS_REIHE[m].boss) >= 0; });
      if (!kand.length) kand = [0];
    } else kand = alle;
    if (vor) { const ohne = kand.filter(function (m) { return SP.ENDLOS_REIHE[m].id !== vor.th; }); if (kand.length >= 3 && ohne.length >= 2) kand = ohne; }
    if (bossPlatz) { const ohne = kand.filter(function (m) { return SP.ENDLOS_REIHE[m].boss !== letzterBoss; }); if (ohne.length >= 2) kand = ohne; }   // weicht zuerst: steht in 2.5 unter der Themenregel
    SP.withRng(mische(seed, nr, 7), function () { mischen(kand); });
    return kand[karte % kand.length];
  }

  /* ---------- Gelände (2.4) ---------- */
  const SEITE = {
    gang: function (d) { d.walls = d.walls.map(function (w) { return [w[1], w[0]]; }); d.guns = (d.guns || []).map(function (g) { return [g[0], g[1] === 'l' ? 'r' : 'l']; }); },
    plattform: function (d) { d.x = r3(1 - d.x); d.guns = (d.guns || []).map(function (g) { return [-g[0], g[1]]; }); if (d.hub) d.hub = -d.hub; },
    spiegel: function (d) { d.x = r3(1 - d.x); d.a = -d.a; },
    sturm: function (d) { d.schilde = d.schilde.map(function (x) { return r3(1 - x); }); },
    tor: function (d) { d.spalten = d.spalten.map(function (x) { return r3(1 - x); }); },
    renner: function (d) { if (typeof d.x === 'number') d.x = r3(1 - d.x); }
  };
  function gelaendeWahl(m, platz, darf, vor) {
    const G = E.gelaende, P = E.plaetze[platz], T = E.themen[SP.ENDLOS_REIHE[m].id] || { gelaende: [] }, leer = { terrain: [], art: null, von: null, gang: null };
    const wurf = SP.rng(), seite = SP.rng() < 0.5, zeit = G.start[0] + int(G.start[1] - G.start[0] + 1);   // immer gleich viele Zufallszahlen
    const kand = vorrat().gel[m].filter(function (v) {
      return T.gelaende.indexOf(v.art) >= 0 && (P.ohne || []).indexOf(v.art) < 0 && !(v.art === 'gang' && vor && vor.gel === 'gang') &&
        v.teile.every(function (d) { return !d.type || darf(d.type); });
    });
    const v = kand.length ? kand[int(kand.length)] : null;
    if (!v || wurf >= P.gelaende) return leer;
    const fest = G.fest.indexOf(v.art) >= 0, dt = fest ? 0 : zeit - v.teile[0].t, spiegeln = seite && G.spiegelbar.indexOf(v.art) >= 0, out = [];
    v.begleit.concat(v.teile).forEach(function (d) {
      const k = kopie(d), eigen = v.teile.indexOf(d) >= 0;
      if (eigen) { k.t = r2(d.t + dt); if (k.t > G.spaet) return; }
      if (spiegeln && SEITE[k.kind]) SEITE[k.kind](k);
      out.push(k);
    });
    const gang = out.filter(function (d) { return d.kind === 'gang'; })[0];
    return { terrain: out, art: v.art, von: { mission: v.m, etappe: v.etappe, art: v.art, dt: r2(dt), gespiegelt: spiegeln }, gang: gang ? [gang.t, gangBis(gang)] : null };
  }

  /* ---------- Wellen (2.3) ---------- */
  function wellen(o) {
    const Vr = vorrat(), B = E.budget, R = E.regeln, bau = E.bau[o.bau], grenze = o.boss ? E.grenzen.artenBoss : E.grenzen.arten;
    const benutzt = {}, waves = [], abschnitte = [], fern = [], zahl = { traeger: 0, stuetze: 0 };
    const cr = function (typ) { return SP.ENEMIES[typ].credits; };
    const imGang = function (t) { return !!o.gang && t >= o.gang[0] && t < o.gang[1]; };
    const fernNah = function (t) { let n = 0; for (const f of fern) if (Math.abs(f[0] - t) < R.fernFenster) n += f[1]; return n; };
    for (let ai = 0; ai < bau.length; ai++) {
      const A = bau[ai], ab = { id: A.id, von: A.von, bis: A.bis, budget: 0, kosten: 0, karten: [], wellen: [] };
      abschnitte.push(ab);
      if (!A.druck) continue;
      ab.budget = Math.round((A.bis - A.von) * dichte(o.g) * A.druck * o.dichte);
      const tabu = o.vor && Array.isArray(o.vor.w) && Array.isArray(o.vor.w[ai]) && !o.locker ? o.vor.w[ai] : [];
      const sec = { rollen: {}, nRollen: 0, flanke: 0, sperre: null }, slots = [];
      for (let t = A.von; t < A.bis - 1; t += E.takt) slots.push(t);
      /* Quellen: Listen von Typen, zwischen denen die Wellen des Abschnitts wechseln */
      let quellen;
      if (A.typen) quellen = [A.typen];
      else if (A.leit) quellen = o.leit.map(function (t) { return [o.darf(t) ? t : E.vertreter]; });
      else {
        const wahl = mischen(A.aus.filter(function (r) { return E.rollen[r].some(o.darf); })).slice(0, A.rollen);
        quellen = wahl.map(function (r) { return E.rollen[r]; });
        if (A.masse) quellen.unshift(E.rollen.masse);
      }
      if (!quellen.length) quellen = [E.rollen.masse];
      let rest = ab.budget;
      const tol = ab.budget * B.ueber;
      /* eine Karte aus den Typen ziehen und auf den Anteil soll des Budgets bringen; null = keine passt */
      const zieh = function (typen, t, soll, zwang) {
        const kand = [];
        for (const typ of typen) {
          const ro = Vr.rolle[typ];
          if (!ro || !o.darf(typ) || !has(Vr.nachTyp, typ)) continue;
          if (!sec.rollen[ro] && sec.nRollen >= grenze) continue;
          if (ro === 'flanke' && sec.flanke >= R.flanke) continue;
          if (ro === 'sperre' && sec.sperre && sec.sperre !== typ) continue;
          if (ro === 'traeger' && (zahl.traeger >= R.traeger || imGang(t))) continue;
          if (ro === 'stuetze' && zahl.stuetze >= R.stuetze) continue;
          if (imGang(t) && !Vr.gangTyp[typ]) continue;
          for (const k of Vr.nachTyp[typ]) {
            if (k.m >= o.c || k.elite || benutzt[k.id] || tabu.indexOf(k.id) >= 0) continue;
            if (imGang(t) && k.x !== 0.5) continue;
            kand.push(k);
          }
        }
        let not = null;
        for (let v = 0; v < 8 && kand.length; v++) {
          const k = kand.splice(int(kand.length), 1)[0], c1 = cr(k.typ);
          const starr = R.starr.indexOf(k.rolle) >= 0, lo = starr ? k.n : Math.max(1, Math.ceil(k.n * B.von - 1e-9));
          let hi = starr ? k.n : Math.max(1, Math.floor(k.n * B.bis + 1e-9));
          if (k.rolle === 'fern') hi = Math.min(hi, R.fern - fernNah(t));
          if (k.rolle === 'traeger') hi = Math.min(hi, R.traeger - zahl.traeger);
          if (hi < lo) continue;
          let n = Math.max(lo, Math.min(hi, Math.round(soll / c1)));
          while (n > lo && n * c1 > rest + tol) n--;
          if (n * c1 <= rest + tol) return { k: k, n: n };
          if (!not || lo * c1 < not.n * cr(not.k.typ)) not = { k: k, n: lo };
        }
        return zwang ? not : null;
      };
      for (let si = 0; si < slots.length; si++) {
        const t = slots[si], soll = rest / (slots.length - si), erste = !ab.wellen.length, letzter = si === slots.length - 1;
        const z = zieh(quellen[si % quellen.length], t, soll, false) || zieh(E.rollen.masse, t, soll, false) ||
          (erste && letzter ? zieh(quellen[si % quellen.length], t, soll, true) || zieh(E.rollen.masse, t, soll, true) : null);
        if (!z) continue;
        const k = z.k, n = z.n, ro = k.rolle, gap = n < 2 ? k.gap : Math.max(B.abstand, n > k.n ? r2(k.gap * (k.n - 1) / (n - 1)) : k.gap);
        benutzt[k.id] = true; rest -= n * cr(k.typ); ab.kosten += n * cr(k.typ); ab.karten.push(k.id); ab.wellen.push(waves.length);
        if (!sec.rollen[ro]) { sec.rollen[ro] = true; sec.nRollen++; }
        if (ro === 'flanke') sec.flanke++;
        if (ro === 'sperre') sec.sperre = k.typ;
        if (ro === 'fern') fern.push([t, n]);
        if (ro === 'traeger') zahl.traeger += n;
        if (ro === 'stuetze') zahl.stuetze++;
        waves.push([t, k.typ, n, gap, k.x]);
      }
      if (!ab.wellen.length) return null;   // ein Abschnitt blieb leer: neuer Anlauf
    }
    return { waves: waves, abschnitte: abschnitte };
  }
  /* Entlastung (SP.ENDLOS.entlasten): nimmt dem fertigen Wellenplan w der Etappe nr einzelne Gegner, immer der größten Welle, die noch über
     ihrer Untergrenze (budget.von) liegt; Flanken zuerst. dazu = Gegner außerhalb von w (Ersatzgruppe), sie zählen für den Anteil mit. */
  function entlasten(w, nr, dazu) {
    const X = E.entlasten, Vr = vorrat(), l = [];
    if (!has(X.etappen, nr)) return;
    let weg = Math.round((dazu + w.waves.reduce(function (a, x) { return a + x[2]; }, 0)) * X.etappen[nr]);
    w.abschnitte.forEach(function (ab) {
      if (X.aus.indexOf(ab.id) >= 0) ab.wellen.forEach(function (wi, i) {
        const k = Vr.karten[ab.karten[i]];
        if (E.regeln.starr.indexOf(k.rolle) < 0) l.push({ ab: ab, w: w.waves[wi], min: Math.max(1, Math.ceil(k.n * E.budget.von - 1e-9)), flanke: k.rolle === 'flanke' });
      });
    });
    for (; weg > 0; weg--) {
      let z = null;
      for (const x of l) if (x.w[2] > x.min && (!z || (x.flanke !== z.flanke ? x.flanke : x.w[2] > z.w[2]))) z = x;
      if (!z) return;
      z.w[2]--; z.ab.kosten -= SP.ENEMIES[z.w[1]].credits;
    }
  }
  /* ---------- Bedrohung (3.8): alle Faktoren der Stufe t aus SP.ENDLOS.bedrohung; bei 0 ändert sie nichts ---------- */
  SP.endlosBed = function (t) {
    const B = E.bedrohung; t = Math.max(0, Math.min(B.max, Math.floor(+t || 0)));
    const mal = function (z) { return r3(Math.min(z[1], 1 + z[0] * t)); };
    return { t: t, leben: Math.pow(B.leben, t), boss: Math.pow(B.boss, t), geld: mal(B.geld), schaden: mal(B.schaden), mehr: mal(B.mehr), schwarm: mal(B.schwarm), dicht: mal(B.dicht), tempo: mal(B.tempo), feuer: mal(B.feuer),
      dazu: function (was, wert) { const z = B[was]; return t ? (z[0] < 0 ? Math.max(Math.min(wert, z[1]), wert + z[0] * t) : Math.min(Math.max(wert, z[1]), wert + z[0] * t)) : wert; } };
  };
  /* Mehr Gegner je Welle in derselben Zeit; Träger und Stützen bleiben, wie sie sind */
  function mehr(w, k) {
    const ro = vorrat().rolle[w[1]]; if (k <= 1 || ro === 'traeger' || ro === 'stuetze') return w;
    const n = Math.max(w[2], Math.round(w[2] * k)), o = w.slice(); o[2] = n; if (n > w[2] && n > 1) o[3] = Math.max(E.budget.abstand, r2(w[3] * Math.max(1, w[2] - 1) / (n - 1)));
    return o;
  }
  /* ---------- Gewitter (3.7): Stufe der Etappe nr aus SP.ENDLOS.sturm, null = noch keines. bed = Faktoren der Bedrohung ---------- */
  SP.endlosSturm = function (nr, bed) {
    const S = E.sturm; let z = null;
    for (const s of S.stufen) if (nr >= s.ab) z = s;
    if (!z || nr < S.ab) return null;
    const o = Object.assign({}, z, { stufe: S.stufen.indexOf(z) + 1, n: Math.min(S.nMax, Math.floor(z.n + z.je * (nr - z.ab) + 1e-9)), abstand: S.eliteAbstand, kette: 1 });
    if (bed && bed.t) Object.assign(o, { n: Math.round(o.n * bed.schwarm), takt: r2(z.takt / bed.dicht), feld: Math.round(bed.dazu('feld', z.feld)), geschosse: Math.round(bed.dazu('geschosse', z.geschosse)), elite: r3(bed.dazu('elite', z.elite)), abstand: bed.dazu('abstand', S.eliteAbstand), kette: r3(bed.dazu('kette', 1)) });
    return o;
  };
  /* Verschärfungen des Sektors (3.4): Reihenfolge je Lauf gemischt, jeder Sektor nimmt die nächsten – so wechseln sie, bevor sich eine wiederholt */
  function verschaerft(seed, nr) {
    const erste = Math.floor((nr - 1) / E.sektor) * E.sektor + 1, z = SP.endlosSturm(erste), l = E.verschaerfungen, k = Math.min(l.length, z ? z.regeln : 0);
    if (!k) return [];
    const folge = SP.withRng(mische(seed, 0, 11), function () { return mischen(l.map(function (x, i) { return i; })); }), von = Math.floor((nr - 1) / E.sektor) * k;
    return Array.from({ length: k }, function (x, i) { return l[folge[(von + i) % l.length]]; });
  }
  /* Ersatzgruppe am Ende von Platz 3: eigene Wellen aus SP.ENDLOS.abschluss, kein Teil des Vorrats */
  function gruppe(darf) {
    const Q = E.abschluss.gruppe;
    return Q.waves.map(function (w) { return darf(w[1]) ? w.slice() : [w[0], Q.statt, w[2] * Q.mal, r2(w[3] / Q.mal), w[4]]; });
  }

  /* ---------- Plan ---------- */
  /* lauf = { art: 'schiff' | 'neu', seed, c, nr, weg, bed: Bedrohung } (ENDLOS.md 6.1) · nr = Etappe ab 1 (ohne Angabe lauf.nr) · karte = 0 (Kurs halten) | 1 (Umweg)
     opt.ersatz = true erzwingt die Ersatzetappe (Selbsttest). Verbraucht keinen Zufall aus SP.rng. */
  SP.endlosPlan = function (lauf, nr, karte, opt) {
    lauf = lauf || {}; opt = opt || {};
    nr = Math.max(1, Math.floor(+(nr === undefined ? lauf.nr : nr) || 1)); karte = karte ? 1 : 0;
    const art = lauf.art === 'neu' ? 'neu' : 'schiff', c = klemmC(lauf.c), seed = lauf.seed >>> 0, K = E.karten[karte], Vr = vorrat();
    const platz = (nr - 1) % E.sektor, P = E.plaetze[platz], g0 = SP.endlosGefahr(art, c, nr), g = r2(g0 + K.g), weg = verlauf(lauf, nr);
    const vor = weg.filter(function (e) { return e.nr === nr - 1; })[0] || null, boss = P.abschluss === 'boss';
    const darf = function (typ) { return has(Vr.erst, typ) && Vr.erst[typ] <= c && g >= Vr.erst[typ] - E.typAb; };
    const saat = mische(seed, nr, karte), bed = SP.endlosBed(lauf.bed), scharf = art === 'schiff' || bed.t > 0;   // scharf: Gegner zielen (3.9)
    let m = themaWahl(seed, nr, karte, c, g0, platz, weg, lauf.bosse), L = SP.ENDLOS_REIHE[m], T = E.themen[L.id] || { leit: [] };
    const plan = SP.withRng(saat, function () {
      const welt = int(SP.stagesOf(L).length);
      for (let v = 0; v < E.versuche && !opt.ersatz; v++) {
        const gel = boss ? { terrain: [], art: null, von: null, gang: null } : gelaendeWahl(m, platz, darf, vor);
        const w = wellen({ bau: P.bau, boss: boss, g: g, c: c, dichte: P.dichte, darf: darf, leit: T.leit.length ? T.leit : [E.vertreter], gang: gel.gang, vor: vor, locker: v >= E.locker });
        if (w) return { welt: welt, gel: gel, w: w, versuche: v + 1, locker: v >= E.locker, ersatz: false };
      }
      return null;
    }) || (function () {   // Notnagel: fester Plan aus SP.ENDLOS.ersatz
      const X = E.ersatz, bau = E.bau[P.bau];
      m = Math.max(0, SP.ENDLOS_REIHE.findIndex(function (l) { return l.id === X.thema; })); L = SP.ENDLOS_REIHE[m]; T = E.themen[L.id] || { leit: [] };
      const waves = X[P.bau].map(function (w) { return w.slice(); });
      return { welt: 0, gel: { terrain: [], art: null, von: null, gang: null }, versuche: E.versuche, locker: true, ersatz: true, w: { waves: waves,
        abschnitte: bau.map(function (A) {
          const ab = { id: A.id, von: A.von, bis: A.bis, budget: Math.round((A.bis - A.von) * dichte(g) * A.druck * P.dichte), kosten: 0, karten: [], wellen: [] };
          waves.forEach(function (w, i) { if (w[0] >= A.von && w[0] < A.bis) { ab.wellen.push(i); ab.kosten += w[2] * SP.ENEMIES[w[1]].credits; } });
          return ab;
        }) } };
    })();
    const ende = P.abschluss === 'gruppe' ? gruppe(darf) : [];
    if (!plan.ersatz) entlasten(plan.w, nr, ende.reduce(function (a, w) { return a + w[2]; }, 0));
    /* Verschärfungen: Passt die Welle einer nicht (Typ noch zu früh, Gang im Weg), entfällt sie in dieser Etappe ganz und steht auch nicht auf der Karte */
    const sturm = SP.endlosSturm(nr + (art === 'schiff' && c >= SP.STUFE_MAX ? E.sturm.veteran : 0), bed), gang = plan.gel.gang, dazu = [], regeln = verschaerft(seed, nr).filter(function (v) {
      const q = v.welle, t = q && q.t[P.bau];
      if (q && (!darf(q.typ) || gang && t < gang[1] && t + q.n * q.gap >= gang[0])) return false;
      if (q) dazu.push([t, q.typ, q.n, q.gap, q.x]);
      return true;
    });
    const waves = plan.w.waves.concat(ende, dazu).map(function (w) { return mehr(w, bed.mehr); });
    const bossId = boss ? (plan.ersatz ? E.ersatz.endboss : L.boss) : undefined, S = E.steig, N = E.einnahme;
    /* Einnahmen (5.1): die Karte hebt den Betrag, nicht die Gefahr, mit der W gerechnet wird. gesamt = Münzen, Abschluss und Prämie; die Zulage (5.5) kommt dazu */
    const rund = function (v) { return Math.round(v / SP.COINS.round) * SP.COINS.round; };
    const gesamt = einnahme(art, c, nr, g0) * K.cr * bed.geld, teil = N.teil[P.abschluss], lohn = sturm ? E.sturm.lohn : 0, ref = SP.endlosReferenz(art, c, nr);
    const summe = waves.reduce(function (a, w) { return a + w[2] * SP.ENEMY_MORE * SP.ENEMIES[w[1]].credits; }, 0);
    const letzte = waves.reduce(function (a, w) { return Math.max(a, w[0]); }, 0);
    return {
      id: L.id, name: L.name, desc: L.desc, tint: L.tint, ohneLinie: true, muenzrand: L.muenzrand, druck: L.druck, stageName: L.name, welt: plan.welt,
      hpMul: r3(wert(S.leben, g, true, S.lebenMehr) * ref.waffen.f * bed.leben), dmgMul: r3(wert(S.schaden, g, false, S.schadenMehr) * ref.geraete.f * bed.schaden), feuer: scharf ? E.ziel.feuer : undefined, bossDmg: boss ? L.bossEndlos || L.bossDmg : undefined,
      creditMul: r3(gesamt * teil[0] * (1 - lohn) / (summe * N.quote)), reward: rund(gesamt * teil[2]), first: 0,
      boss: bossId, guard: null, waves: waves, terrain: plan.gel.terrain,
      endlos: {
        v: 1, art: art, nr: nr, karte: karte, c: c, sektor: Math.floor((nr - 1) / E.sektor) + 1, platz: platz + 1, rolle: P.rolle, abschluss: P.abschluss,
        bed: bed.t, geld: bed.geld, scharf: scharf, feuer: bed.feuer,
        thema: L.id, mission: m, g: g, g0: g0, stufe: Math.max(0, Math.min(SP.STUFE_MAX - 1, Math.round(g) - 1)),
        dropZeile: Math.max(1, Math.round(art === 'schiff' ? Math.min(g, c + N.vorgriff) : g)),
        sturm: sturm, regeln: regeln.map(function (v) { return v.id; }), zusatz: dazu.length,
        tempo: r3(regeln.reduce(function (a, v) { return a * (v.tempo || 1); }, hebel(S.tempo, g)) * bed.tempo), schuss: hebel(S.schuss, g), schussMax: S.schuss.pxMax, takt: hebel(S.takt, g),
        bossHp: boss ? Math.round(wert(S.boss, g, true, S.bossMehr) * ref.waffen.f * bed.boss / 10) * 10 : 0,
        referenz: { waffen: r3(ref.waffen.f), geraete: r3(ref.geraete.f) },   // in hpMul, bossHp und dmgMul schon enthalten
        einnahme: { gesamt: rund(gesamt), muenzen: rund(gesamt * teil[0]), abschluss: rund(gesamt * teil[1]), praemie: rund(gesamt * teil[2]), schwarm: rund(gesamt * teil[0] * lohn), zulage: rund(SP.endlosZulage(art, c, nr) * K.cr) }, summe: r2(summe),
        grenzen: sturm || bed.t ? Object.assign({}, E.grenzen, { geschosse: sturm ? sturm.geschosse : Math.round(bed.dazu('geschosse', E.grenzen.geschosse)), gegner: Math.round(bed.dazu('gegner', E.grenzen.gegner)) }) : E.grenzen, brennt: E.brennt, gelaende: plan.gel.art, gelaendeVon: plan.gel.von, gang: plan.gel.gang,
        abschnitte: plan.w.abschnitte, letzte: letzte, seed: saat, versuche: plan.versuche, locker: plan.locker, ersatz: plan.ersatz
      }
    };
  };

  /* Eintrag für lauf.weg aus einer geflogenen Etappe L (Ergebnis von SP.endlosPlan): Thema, Boss, Geländeart und die Wellenkarten je
     Abschnitt. Der Laufstand hängt ihn hinten an und behält die letzten SP.ENDLOS.wegMax. Ändert nichts. */
  SP.endlosWeg = function (L) {
    const e = L.endlos;
    return { nr: e.nr, karte: e.karte, th: e.thema, boss: L.boss || null, gel: e.gelaende, w: e.abschnitte.map(function (a) { return a.karten.slice(); }) };
  };
})();
