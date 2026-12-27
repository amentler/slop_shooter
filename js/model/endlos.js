/* Laufstand des Endlosmodus (ENDLOS.md 1, 5, 6): Lauf beginnen, betreten, Etappe buchen, unterbrechen, beenden – für beide
   Arten ('schiff' = mit dem Schiff der Kampagne, 'neu' = von null), ohne Oberfläche und ohne Etappenplan.
   Eine Niederlage beendet den Lauf nie: Dieselbe Etappe steht wieder an, alles Gesammelte bleibt. Nur der Spieler beendet ihn.
   Spielstand root.endlos = { v: 1,
     best: { schiff, neu: { et: weiteste geschaffte Etappe, gef: höchste geschaffte Gefahr (beides Höchstwerte über alle Läufe),
                            pkt, t, schiff, slots: Punkte, Flugzeit, Schiff und Waffen des bisher besten Laufs, n: Zahl der Läufe,
                            ziel: { 10, 20, 30 …: { t: kürzeste reine Flugzeit in Sekunden, w: wenigste Wiederholungen bis dorthin } } (jeder Wert für sich),
                            bed: höchste Bedrohung einer geschafften Etappe,
                            rein: weiteste Etappe ohne Niederlage, trotz: meiste Niederlagen an einer Etappe, die danach geschafft wurde } },
     meil: { schiff, neu: höchster schon bezahlter Meilenstein },
     lauf: { schiff, neu: null = kein offener Lauf, sonst
       { id, seed, c: abgeschlossene Missionen beim Start, nr: nächste Etappe, wahl: gewählte Karte 0 | 1 | null,
         weg: letzte Einträge des Etappenplans (höchstens ZAHLEN.wegMax; den Inhalt bestimmt der Generator),
         paid: aus der laufenden Etappe schon gutgeschriebene Münzen, tf: Flugzeit des laufenden, noch nicht abgerechneten Versuchs,
         hier: Niederlagen an der anstehenden Etappe, bed: Bedrohung (SP.ENDLOS.bedrohung), teil: true = Lauf aus einer Fassung, die Niederlagen nicht zählte (ohne Bestzeiten),
         pod: Gutschrift für eine Rettungskapsel aus dieser Fassung, bis zum nächsten Abflug angezeigt,
         zu: true = beendet, das Andenken ist noch offen (nur neu),
         sum: { cr, kills, pkt, t: reine Flugzeit samt gescheiterter und abgebrochener Versuche, tode: Niederlagen = Wiederholungen,
                zul: Zulagen (js/model/endlosplan.js; mit Schiff in der Veredelungskasse), bosse, funde, et: geschaffte Etappen, gef: höchste geschaffte Gefahr, sold,
                meil: Prämien aus Meilensteinen, rez: im Lauf dazugelernte Rezepte (bei schiff nur die aus Meilensteinen) },
         stand: nur neu – ein vollständiger eigener Spielstand (Laufkasse, Schiffe, Lager, Händler) } } }
   SP.root ist immer die Kampagne, SP.save der aktive Stand (js/model/save.js). Während eines Laufs von null schreiben nur
   vier Vorgänge in die Kampagne, alle hier: Rezept gelernt und Einstellungen (abgleich, vor jedem Speichern), Etappe gebucht
   (Sold, Bestwert, Meilenstein), Andenken übernommen. Geld oder Besitz fließt nie von der Kampagne in den Lauf. */
(function () {
  'use strict';
  const SP = window.SP, has = SP.has, A = SP.act;

  /* Zahlen des Laufstands (ENDLOS.md 1 und 5). Gehören nach SP.ENDLOS (js/data/endlos.js), sobald es die Datei gibt. */
  const Z = SP.ENDLOS_LAUF = {
    arten: ['schiff', 'neu'],
    ab: 3,                              // freigeschaltet ab so vielen abgeschlossenen Missionen
    startkasse: 5000,                   // Laufkasse von null
    ziel: 10,                           // Bestzeiten und Wiederholungen stehen je so vielen Etappen
    pod: 0.05,                          // Gutschrift für eine Rettungskapsel alter Läufe: Anteil von W(Gefahr der Etappe, höchstens C + 1)
    w: { start: 20000, mal: 1.65, bis: 10 },   // W(G) = start × mal^(G − 1), wächst ab G = bis nicht weiter
    sold: 0.015, soldMax: 25,           // Sold je geschaffter Etappe von null als Anteil von W(C); höchstens so viele Etappen je Lauf
    meil: [5, 10, 15, 20, 25, 30],      // Meilensteine: geschaffte Etappen, je Art einmalig
    /* So klein, dass fünf Etappen samt Meilenstein weniger bringen als die Siegprämie der zuletzt geschafften Mission */
    meilW: 0.1, meilAlle: 0.12,         // Prämie eines Meilensteins als Anteil von W(C); sind alle Rezepte bekannt, der höhere
    andenkenAb: 5,                      // Andenken ab so vielen geschafften Etappen
    jeMission: 2,                       // von null: so viele geschaffte Etappen zählen wie eine abgeschlossene Mission
    drops: { schiff: null, neu: [8, 12] },   // Sekunden zwischen zwei großen Drops (5.3); null = wie in der Kampagne (SP.DROP_EVERY)
    wegMax: 8,
    einstellungen: ['dev', 'hilfe', 'shake', 'vibe', 'blitze', 'bloom', 'grafik', 'hand', 'balken', 'volFx', 'volMu']   // gelten in beiden Ständen
  };
  const KEY_LAUF = SP.META.saveKey + SP.META.brokenSuffix + '-lauf';   // hier wird ein beschädigter Lauf aufgehoben
  const SEED_MAX = 2147483648;

  function int(v, max) { v = Math.floor(+v); return v >= 0 ? Math.min(max === undefined ? 1e9 : max, v) : 0; }
  function zahl(v, max) { v = +v; return v >= 0 && isFinite(v) ? Math.min(max === undefined ? 1e9 : max, v) : 0; }
  function rund(n) { return Math.round(n / SP.COINS.round) * SP.COINS.round; }
  function E() { return SP.root.endlos; }
  function lauf(art) { const e = E(); return e && has(e.lauf, art) ? e.lauf[art] : null; }
  function missionen() { return Object.keys(SP.root.completed).length; }
  /* Bosse, die in den Etappen dieses Laufs vorkommen dürfen: denen man schon begegnet ist. Steht im Lauf und ändert sich nur mit einer geschafften Etappe,
     sonst sähe die angekündigte Etappe nach einem Kampagnenflug anders aus. In Fassung 1 der Kampagne unnötig (null): Dort trifft man sie der Reihe nach. */
  function bosse() { return SP.KAMPAGNE.aktiv < 2 ? null : SP.ENDLOS_REIHE.map(function (l) { return l.boss; }).filter(function (b, i) { return !i || SP.root.bossw[b] || SP.bossBesiegt(b); }); }
  function gutschrift(stand, n) { stand.credits = Math.min(SP.ECO.cap, stand.credits + Math.max(0, Math.floor(n))); }
  function frischBest() { return { et: 0, gef: 0, pkt: 0, t: 0, n: 0, schiff: '', slots: [], ziel: {}, bed: 0, rein: 0, trotz: 0 }; }
  function frischSum() { return { cr: 0, kills: 0, pkt: 0, t: 0, tode: 0, zul: 0, bosse: 0, funde: 0, et: 0, gef: 0, sold: 0, meil: 0, rez: 0 }; }
  /* Rezeptwissen gilt in beide Richtungen: was einer der beiden Stände kennt, kennen danach beide. */
  function rezepte(a, b) {
    Object.keys(a.recipes).forEach(function (id) { if (a.recipes[id]) b.recipes[id] = 1; });
    Object.keys(b.recipes).forEach(function (id) { if (b.recipes[id]) a.recipes[id] = 1; });
  }

  /* ---------- Welcher Lauf ist betreten? ---------- */
  let ein = null;   // { art, id, wurzel }: gilt nur, solange Kampagnenstand, Lauf und aktiver Stand noch dieselben sind
  function aktiv() {
    if (!ein || ein.wurzel !== SP.root) return null;
    const l = lauf(ein.art);
    if (!l || l.zu || l.id !== ein.id) return null;
    return (ein.art === 'neu' ? SP.save === l.stand : SP.save === SP.root) ? ein.art : null;
  }
  /* Vor jedem Speichern: Im Lauf von null gehen Einstellungen und gelernte Rezepte auch in die Kampagne. */
  function abgleich() {
    if (aktiv() !== 'neu') return;
    const w = SP.root, s = SP.save;
    Z.einstellungen.forEach(function (k) { w[k] = s[k]; });
    lauf('neu').sum.rez += Object.keys(s.recipes).filter(function (id) { return s.recipes[id] && !w.recipes[id]; }).length;
    rezepte(w, s);
  }
  SP.vorSchreiben.push(abgleich);
  function verlassen() {
    abgleich();
    const l = lauf('neu');
    if (l && SP.save === l.stand) SP.standAktiv(null);
    ein = null;
  }
  function betreten(art) {
    verlassen();
    const l = lauf(art), w = SP.root;
    if (art === 'neu') {
      Z.einstellungen.forEach(function (k) { l.stand[k] = w[k]; });
      rezepte(w, l.stand);
      SP.standAktiv(l.stand);
    }
    ein = { art: art, id: l.id, wurzel: w };
  }

  /* ---------- Lesen ---------- */
  /* W(G): Einnahme eines Siegs im Maß der Missionen (WIRTSCHAFT.md 1.1) */
  SP.endlosW = function (g) { return rund(Z.w.start * Math.pow(Z.w.mal, Math.min(Z.w.bis, Math.max(1, +g || 1)) - 1)); };
  /* Sold je geschaffter Etappe von null und Prämie eines Meilensteins (alle = alle Rezepte sind bekannt), für C abgeschlossene Missionen */
  SP.endlosSold = function (c) { return rund(Z.sold * SP.endlosW(c)); };
  SP.endlosMeilPraemie = function (c, alle) { return rund((alle ? Z.meilAlle : Z.meilW) * SP.endlosW(c)); };
  /* Ist der Modus freigeschaltet? */
  SP.endlosFrei = function () { return missionen() >= Z.ab; };
  /* Betretener Lauf: 'schiff' | 'neu' | null */
  SP.endlosAktiv = aktiv;
  /* Laufstand der Art (null = kein offener Lauf) und Bestwerte: nur lesen; geändert wird über SP.act.endlos… */
  SP.endlosLauf = function (art) { return lauf(art); };
  SP.endlosBest = function (art) { const e = E(); return e && has(e.best, art) ? e.best[art] : null; };
  /* Bestwerte bis zur Etappe et (Vielfaches von ZAHLEN.ziel): { t, w } oder null */
  SP.endlosZiel = function (art, et) { const b = SP.endlosBest(art); return b && has(b.ziel, et) ? b.ziel[et] : null; };
  /* Offene Läufe als [{ art, nr, zu }] (Hauptmenü, Hinweis vor dem Import) */
  SP.endlosOffen = function () { return Z.arten.filter(lauf).map(function (art) { const l = lauf(art); return { art: art, nr: l.nr, zu: l.zu }; }); };
  /* Nächster noch nicht bezahlter Meilenstein der Art, null = alle bezahlt */
  SP.endlosMeilNaechster = function (art) { const m = E().meil[art], r = Z.meil.filter(function (x) { return x > m; }); return r.length ? r[0] : null; };
  /* Im betretenen Lauf von null zählen seine geschafften Etappen statt abgeschlossener Missionen (SP.completedCount); sonst null. */
  SP.endlosMissionen = function () { return aktiv() === 'neu' ? Math.floor(lauf('neu').sum.et / Z.jeMission) : null; };
  /* Waffen, die als Andenken in die Kampagne dürfen: [{ key: Exemplar im Lager des Laufs, als: so kommt es an }]. Die Stufe
     ist auf die höchste Drop-Stufe von Mission C + 1 begrenzt, eingebaute Upgrades kommen mit. Ihre Veredelung endet mit dem Lauf: Sie
     kommt nicht mit und wird nicht erstattet. Leer vor ZAHLEN.andenkenAb Etappen. */
  SP.endlosAndenken = function () {
    const l = lauf('neu');
    if (!l || l.sum.et < Z.andenkenAb) return [];
    const cap = SP.dropMaxLvl(l.c + 1), inv = l.stand.inv;
    return Object.keys(inv).filter(function (k) { return inv[k] > 0 && SP.parseKey(k); }).map(function (k) {
      const p = SP.parseKey(k);
      return { key: k, als: SP.key(p.id, Math.min(cap, p.lvl), p.rate, p.crit, p.soll, 0, p.stell) };
    });
  };
  /* Rohtext eines aufgehobenen, beschädigten Laufs (null = keiner) */
  SP.endlosDefekt = function () { try { return localStorage.getItem(KEY_LAUF); } catch (e) { return null; } };

  /* ---------- Abschnitt des Spielstands ---------- */
  function aufheben(roh) {
    if (SP.saveReadonly) return;
    try { localStorage.setItem(KEY_LAUF, JSON.stringify(roh)); } catch (e) { /* Speicher voll oder gesperrt */ }
  }
  function liesBest(b) {
    const out = frischBest();
    out.et = int(b.et, 99999); out.gef = zahl(b.gef, 999); out.pkt = int(b.pkt); out.t = zahl(b.t); out.n = int(b.n);
    out.bed = int(b.bed, SP.ENDLOS.bedrohung.max); out.rein = int(b.rein, out.et); out.trotz = int(b.trotz, 9999);
    if (b.ziel && typeof b.ziel === 'object') Object.keys(b.ziel).slice(0, 500).forEach(function (k) {
      const z = b.ziel[k], n = int(k, 99999); if (String(n) === k && n > 0 && n % Z.ziel === 0 && n <= out.et && z && zahl(z.t) > 0) out.ziel[n] = { t: zahl(z.t), w: int(z.w) };
    });
    out.schiff = typeof b.schiff === 'string' && has(SP.SHIPS, b.schiff) ? b.schiff : '';
    if (Array.isArray(b.slots)) out.slots = SP.plaetzeAlt(b.slots).slice(0, SP.CO_SLOT + 1).map(function (k) { const p = typeof k === 'string' ? SP.parseKey(SP.alsWaffe(k)) : null; return p ? SP.keyOf(p) : null; });
    return out;
  }
  /* Bedrohung eines Laufs, der sie noch nicht führte: nach seiner Serie ohne Niederlage (im Mittel, wenn es welche gab) */
  SP.endlosBedAlt = function (art, l) { const B = SP.ENDLOS.bedrohung; return Math.max(0, Math.min(B.alt.max, Math.floor((l.sum.et / (l.sum.tode + 1) - B.ab[art] + 1) / B.alt.je))); };
  /* Lauf aus fremden Daten; null = beschädigt. Der eigene Stand wird umgerechnet wie der Hauptstand (unbekannte Waffen, Schiffe). */
  function liesLauf(art, r) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
    if (typeof r.id !== 'string' || !r.id || r.id.length > 40) return null;
    if (!(Math.floor(+r.seed) >= 0) || !(Math.floor(+r.nr) >= 1)) return null;
    if (art === 'neu' && (!r.stand || typeof r.stand !== 'object' || Array.isArray(r.stand) || [1, 2, 3, 4].indexOf(r.stand.v) < 0)) return null;
    const u = r.sum && typeof r.sum === 'object' ? r.sum : {}, nr = int(r.nr, 99999);
    const l = {
      id: r.id, seed: int(r.seed, SEED_MAX - 1), c: Math.min(SP.STUFE_MAX, Math.max(Z.ab, int(r.c))), nr: nr,
      wahl: r.wahl === 0 || r.wahl === 1 ? r.wahl : null, weg: [], paid: int(r.paid), tf: zahl(r.tf), hier: int(r.hier, 9999), zu: art === 'neu' && r.zu === true,
      sum: { cr: int(u.cr), kills: int(u.kills), pkt: int(u.pkt), t: zahl(u.t), tode: int(u.tode), zul: int(u.zul), bosse: int(u.bosse), funde: int(u.funde), et: int(u.et, nr - 1), gef: zahl(u.gef, 999), sold: int(u.sold), meil: int(u.meil), rez: int(u.rez, 9999) }
    };
    l.bed = r.bed === undefined ? SP.endlosBedAlt(art, l) : int(r.bed, SP.ENDLOS.bedrohung.max);
    if (Array.isArray(r.weg)) r.weg.slice(-Z.wegMax).forEach(function (x) { const t = JSON.stringify(x); if (x !== null && t !== undefined && t.length <= 2000) l.weg.push(JSON.parse(t)); });
    if (Array.isArray(r.bosse)) l.bosse = r.bosse.filter(function (b) { return typeof b === 'string' && has(SP.BOSSES, b); }).slice(0, 30);
    if (art === 'neu') l.stand = SP.normSave(r.stand);
    if (r.teil === true) l.teil = true;
    if (int(r.pod)) l.pod = int(r.pod);
    /* Älterer Lauf: Er hatte eine Rettungskapsel und zählte Niederlagen nicht. Nur wer vor dem ersten Boss noch die erste Kapsel hat, war sicher
       ohne Niederlage; sonst bleibt der Lauf ohne Bestzeiten. Eine Kapsel im Vorrat wird einmal in Credits getauscht. */
    if (r.kapsel !== undefined && !l.zu) {
      if (!(int(r.kapsel) && nr <= SP.ENDLOS.sektor)) l.teil = true;
      if (int(r.kapsel)) l.pod = rund(Z.pod * SP.endlosW(Math.min(l.c + 1, SP.endlosGefahr(art, l.c, nr))));
    }
    return l;
  }
  SP.savePart('endlos', {
    wurzel: true,
    fresh: function (s) { s.endlos = { v: 1, best: { schiff: frischBest(), neu: frischBest() }, meil: { schiff: 0, neu: 0 }, lauf: { schiff: null, neu: null } }; },
    /* Fehlt der Abschnitt (alter Stand), bleibt es bei den Vorgabewerten. Ein beschädigter Lauf entfällt allein: Sein Rohtext
       wird aufgehoben, Bestwerte, der andere Lauf und die Kampagne bleiben. */
    read: function (s, o) {
      const r = o.endlos, e = s.endlos, defekt = {};
      if (r === undefined || r === null) return;
      if (typeof r !== 'object' || Array.isArray(r)) { aufheben({ endlos: r }); return; }
      const laeufe = r.lauf === undefined || r.lauf === null ? {} : r.lauf;
      if (typeof laeufe !== 'object' || Array.isArray(laeufe)) defekt.lauf = laeufe;
      Z.arten.forEach(function (art) {
        const b = r.best && r.best[art], m = int(r.meil && r.meil[art]), roh = has(defekt, 'lauf') ? null : laeufe[art];
        if (b && typeof b === 'object') e.best[art] = liesBest(b);
        e.meil[art] = Z.meil.filter(function (x) { return x <= m; }).pop() || 0;
        if (roh === undefined || roh === null) return;
        let l = null;
        try { l = liesLauf(art, roh); } catch (err) { l = null; }
        if (!l) { defekt[art] = roh; return; }
        e.lauf[art] = l;
        if (l.pod && roh.kapsel !== undefined) gutschrift(l.stand || s, l.pod);
        if (l.stand) rezepte(s, l.stand);
      });
      if (Object.keys(defekt).length) aufheben(defekt);
    }
  });

  /* ---------- Handlungen ----------
     why: 'none'     – diese Art oder diesen Lauf gibt es nicht      'locked'   – der Modus ist noch nicht freigeschaltet
          'einsatz'  – ein Kampagnen-Einsatz steht zwischen zwei Etappen: erst beenden (nur schiff)
          'offen'    – es gibt schon einen offenen Lauf dieser Art   'andenken' – ein beendeter Lauf wartet auf sein Andenken
          'aus'      – kein Lauf betreten                            'nr'       – id oder nr passen nicht zum Laufstand (schon gebucht) */
  function done(extra) { const r = extra || {}; r.ok = true; SP.commit(); return r; }
  function no(why) { return { ok: false, why: why }; }
  /* Passt die Meldung aus dem Flug zum betretenen Lauf? Liefert den Grund oder ''. */
  function passt(r) {
    const a = aktiv();
    if (!a) return 'aus';
    const l = lauf(a);
    return r && r.id === l.id && r.nr === l.nr ? '' : 'nr';
  }
  /* Zulage gutschreiben: mit Schiff in die Veredelungskasse (js/model/veredeln.js), damit die Kampagne nichts davon hat, von null in die Laufkasse */
  function zulage(art, u, n) {
    n = int(n);
    if (art === 'neu') { gutschrift(SP.save, n); u.cr += n; } else if (n) SP.fondsAendern(n, 0);
    u.zul += n;
    return n;
  }
  function ergebnis(art, l) { const u = l.sum; return { art: art, id: l.id, et: u.et, gef: u.gef, sum: Object.assign({}, u), best: Object.assign({}, E().best[art]), andenken: art === 'neu' && u.et >= Z.andenkenAb, meil: SP.endlosMeilNaechster(art) }; }
  /* Auswertung des beendeten Laufs, der noch auf sein Andenken wartet (auch nach dem Neuladen), sonst null */
  SP.endlosWartet = function () { const l = lauf('neu'); return l && l.zu ? ergebnis('neu', l) : null; };
  /* Lauf beenden: Auswertung { art, id, et, gef, sum, best, andenken, meil: nächster Meilenstein oder null }. Der Ertrag ist
     längst gebucht; von null bleibt der Lauf ab ZAHLEN.andenkenAb Etappen stehen (zu), bis das Andenken gewählt ist. */
  function beenden(art) {
    const l = lauf(art), e = E();
    if (aktiv() === art || (art === 'neu' && SP.save === l.stand)) verlassen();
    const aus = ergebnis(art, l);
    if (aus.andenken) { l.zu = true; l.wahl = null; l.paid = 0; }
    else e.lauf[art] = null;
    return aus;
  }

  /* Beginnt einen Lauf der Art und betritt ihn; Etappe 1 folgt sofort. opt.ersetzen: ein offener Lauf derselben Art wird
     vorher ausgewertet (vorher = seine Auswertung); wartet er danach auf sein Andenken, scheitert der Start mit 'andenken'. */
  A.endlosStart = function (art, opt) {
    if (Z.arten.indexOf(art) < 0) return no('none');
    if (!SP.endlosFrei()) return no('locked');
    if (art === 'schiff' && SP.root.run.live) return no('einsatz');
    const alt = lauf(art);
    let vorher = null;
    if (alt && alt.zu) return no('andenken');
    if (alt) {
      if (!(opt && opt.ersetzen)) return no('offen');
      vorher = beenden(art);
      if (lauf(art)) { SP.commit(); return { ok: false, why: 'andenken', vorher: vorher }; }
    }
    verlassen();
    const e = E(), seed = Math.floor(SP.rng() * SEED_MAX), b = e.best[art];
    b.n++;
    const l = e.lauf[art] = { id: art + '-' + b.n + '-' + seed.toString(36), seed: seed, c: Math.min(SP.STUFE_MAX, missionen()), nr: 1, wahl: null, weg: [], paid: 0, tf: 0, hier: 0, bed: 0, zu: false, sum: frischSum() };
    if (bosse()) l.bosse = bosse();
    if (art === 'neu') { l.stand = SP.normSave(null); l.stand.credits = Z.startkasse; }
    betreten(art);
    return done({ art: art, id: l.id, nr: l.nr, vorher: vorher });
  };
  /* Betritt den offenen Lauf der Art (Fortsetzen): Ab jetzt ist bei 'neu' sein eigener Stand der aktive. */
  A.endlosBetreten = function (art) {
    const l = Z.arten.indexOf(art) < 0 ? null : lauf(art);
    if (!l || l.zu) return no('none');
    if (art === 'schiff' && SP.root.run.live) return no('einsatz');
    betreten(art);
    return done({ art: art, id: l.id, nr: l.nr });
  };
  /* Unterbrechen: zurück zur Kampagne, der Lauf ruht. Ohne betretenen Lauf geschieht nichts. */
  A.endlosVerlassen = function () { verlassen(); return done(); };
  /* Karte für die nächste Etappe wählen (0 | 1); bleibt über Neuladen erhalten. */
  A.endlosWahl = function (k) {
    const a = aktiv();
    if (!a) return no('aus');
    if (k !== 0 && k !== 1) return no('none');
    lauf(a).wahl = k;
    return done({ wahl: k });
  };
  /* Beginn eines Versuchs, r = { id, nr }: Die Zeit eines abgebrochenen Versuchs davor zählt zur Flugzeit. */
  A.endlosAbflug = function (r) {
    const why = passt(r);
    if (why) return no(why);
    const l = lauf(aktiv()); l.sum.t += l.tf; l.tf = 0; delete l.pod;
    return { ok: true };
  };
  /* Münzen und Flugzeit aus dem laufenden Flug sichern (alle 5 s, Abbruch, Schließen der Seite). r = { id, nr, cr: in diesem Flug bisher
     eingesammelt, t: seine Sekunden }. Gutgeschrieben wird nur, was über das aus dieser Etappe schon Gutgeschriebene hinausgeht. */
  A.endlosBank = function (r) {
    const why = passt(r);
    if (why) return no(why);
    const l = lauf(aktiv()), cr = int(r.cr), plus = Math.max(0, cr - l.paid), t = zahl(r.t);
    if (!plus && !(t > l.tf)) return { ok: true, total: 0 };
    l.tf = Math.max(l.tf, t);
    if (!plus) return done({ total: 0 });
    gutschrift(SP.save, plus); l.paid = cr; l.sum.cr += plus;
    return done({ total: plus });
  };
  /* Etappe geschafft. r = { id, nr, cr: in diesem Flug eingesammelte Münzen, praemie: Abschluss und Etappenprämie,
       zulage: siehe SP.endlosZulage, gef: Gefahr der Etappe, kills, pkt, t, funde, boss: ein Boss ist besiegt, weg: Eintrag des Plans,
       tief: tiefster Stand von Hülle + Schild als Anteil (0 bis 1); fehlt er, bleibt die Bedrohung }.
     Bucht nur, wenn id und nr zum Laufstand passen, und erhöht nr im selben Schritt: Eine Etappe zählt nie doppelt.
     Meldet { art, et: geschaffte Etappe, nr: nächste, kasse: der Kasse des Laufs gutgeschrieben, zulage, sold, bed: [Bedrohung dieser, der nächsten Etappe], meil: [{ m, rezept, cr }],
       best: neuer Bestwert, vorher: { et, gef } davor, ziel: null oder an jeder zehnten Etappe { et, t, w: dieser Lauf, vor: { t, w } bisher oder null } }. */
  A.endlosEtappe = function (r) {
    const why = passt(r);
    if (why) return no(why);
    abgleich();
    const a = aktiv(), l = lauf(a), e = E(), w = SP.root, s = SP.save, u = l.sum, et = l.nr;
    const out = { art: a, et: et, nr: et + 1, kasse: Math.max(0, int(r.cr) - l.paid) + int(r.praemie), zulage: 0, ziel: null, sold: 0, meil: [], best: false, vorher: { et: e.best[a].et, gef: e.best[a].gef } };
    gutschrift(s, out.kasse); out.zulage = zulage(a, u, r.zulage);
    u.cr += out.kasse; u.kills += int(r.kills); u.pkt += int(r.pkt); u.t += zahl(r.t); u.funde += int(r.funde); u.et++; u.gef = Math.max(u.gef, zahl(r.gef, 999));
    if (r.boss) u.bosse++;
    if (r.weg !== undefined && r.weg !== null) { l.weg.push(r.weg); l.weg = l.weg.slice(-Z.wegMax); }
    const hier = l.hier, B = SP.ENDLOS.bedrohung, b0 = l.bed; if (!hier && et >= B.ab[a] && r.tief > B.leicht) l.bed = Math.min(B.max, l.bed + 1);
    out.bed = [b0, l.bed]; l.nr = out.nr; l.paid = 0; l.tf = 0; l.hier = 0; l.wahl = null;
    if (l.bosse && bosse()) l.bosse = bosse();
    /* Sold: was die Kampagne von einer Etappe von null hat */
    if (a === 'neu' && u.et <= Z.soldMax) { out.sold = SP.endlosSold(l.c); gutschrift(w, out.sold); u.sold += out.sold; }
    /* Meilensteine: ein unbekanntes Rezept und eine Prämie für die Kampagne; auch übersprungene, sobald die Etappe darüber geschafft ist */
    Z.meil.forEach(function (m) {
      if (m <= e.meil[a] || et < m) return;
      const pool = SP.recipeList().filter(function (id) { return !w.recipes[id] && !SP.nurBeute(id); }), rid = pool.length ? pool[(l.seed + m) % pool.length] : null;
      const cr = SP.endlosMeilPraemie(l.c, !rid);
      if (rid) { w.recipes[rid] = s.recipes[rid] = 1; u.rez++; }
      gutschrift(w, cr); e.meil[a] = m; u.meil += cr;
      out.meil.push({ m: m, rezept: rid, cr: cr });
    });
    /* Bestwert: schiff zählt die Gefahr, dann die Etappe; neu die Etappe, dann die Punkte */
    const b = e.best[a];
    if (a === 'schiff' ? u.gef > b.gef || (u.gef === b.gef && et > b.et) : et > b.et || (et === b.et && u.pkt > b.pkt)) {
      b.pkt = u.pkt; b.t = u.t; b.schiff = s.ship; b.slots = s.slots.slice(); out.best = true;
    }
    b.et = Math.max(b.et, et); b.gef = Math.max(b.gef, u.gef);
    b.trotz = Math.max(b.trotz, hier); b.bed = Math.max(b.bed, b0);
    if (!l.teil && u.et === et) {   // nur Läufe, die von Etappe 1 an vollständig gezählt sind
      if (!u.tode) b.rein = Math.max(b.rein, et);
      if (et % Z.ziel === 0) {
        const v = SP.endlosZiel(a, et); out.ziel = { et: et, t: u.t, w: u.tode, vor: v ? { t: v.t, w: v.w } : null };
        b.ziel[et] = v ? { t: Math.min(v.t, u.t), w: Math.min(v.w, u.tode) } : { t: u.t, w: u.tode };
      }
    }
    SP.rollOffer();   // nach jeder Etappe bietet der Händler andere Rezepte an
    return done(out);
  };
  /* Schiff zerstört. r = { id, nr, cr, zulage, kills, pkt, t } dieses Flugs. Der Lauf geht weiter: Dieselbe Etappe steht wieder an, alles Eingesammelte
     bleibt, und ihre Münzen zählen im nächsten Versuch noch einmal voll. Abschluss, Prämie, Sold und Meilensteine gibt es nur für die geschaffte Etappe.
     Die Bedrohung sinkt um eine Stufe. Meldet { nr, total: jetzt gutgeschriebene Münzen, zulage, hier: Niederlagen an dieser Etappe, bed: [vorher, jetzt] }. */
  A.endlosNiederlage = function (r) {
    const why = passt(r);
    if (why) return no(why);
    const a = aktiv(), l = lauf(a), u = l.sum, plus = Math.max(0, int(r.cr) - l.paid);
    gutschrift(SP.save, plus);
    u.cr += plus; u.kills += int(r.kills); u.pkt += int(r.pkt); u.t += zahl(r.t); u.tode++;
    const b0 = l.bed; l.bed = Math.max(0, b0 - 1); l.paid = 0; l.tf = 0; l.hier++;
    return done({ nr: l.nr, total: plus, zulage: zulage(a, u, r.zulage), hier: l.hier, bed: [b0, l.bed] });
  };
  /* Verstärkung (ENDLOS.md 5.6): Aufschlag auf Hülle, Schild und Schaden nach den Niederlagen an der anstehenden Etappe des Laufs l; 0 = keiner */
  SP.endlosHilfe = function (l) { const V = SP.ENDLOS.verstaerkung; return l && l.hier > 0 ? Math.min(V.max, Math.round(V.je * l.hier * 100) / 100) : 0; };
  /* „Lauf beenden": art = Art, ohne Angabe der betretene Lauf. Meldet die Auswertung (siehe beenden). */
  A.endlosEnde = function (art) {
    if (art === undefined || art === null) art = aktiv();
    const l = Z.arten.indexOf(art) < 0 ? null : lauf(art);
    if (!l || l.zu) return no('none');
    return done(beenden(art));
  };
  /* Andenken aus dem beendeten Lauf von null in die Kampagne nehmen (key aus SP.endlosAndenken) oder mit key = null darauf
     verzichten. Danach ist der Lauf fort. */
  A.endlosAndenken = function (key) {
    const l = lauf('neu');
    if (!l || !l.zu) return no('none');
    if (key === undefined || key === null) { E().lauf.neu = null; return done({ key: null }); }
    const x = SP.endlosAndenken().filter(function (y) { return y.key === key; })[0];
    if (!x) return no('none');
    if (SP.save !== SP.root) return no('aus');
    const p = SP.parseKey(x.als), k = SP.invAdd(p.id, p.lvl, 1, p.rate, p.crit, p.soll, 0, p.stell), sig = SP.signaturVon(p.id);
    SP.markNew(k);
    if (sig) SP.bossMerken(sig, 2);
    E().lauf.neu = null;
    return done({ key: k });
  };
  /* Aufgehobenen, beschädigten Lauf verwerfen */
  A.endlosDefektWeg = function () { try { localStorage.removeItem(KEY_LAUF); } catch (e) { /* nichts zu tun */ } SP.emit('save'); return { ok: true }; };
})();
