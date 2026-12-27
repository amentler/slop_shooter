/* Veredeln (ENDLOS.md 10): Kasse mit Überlauf, Veredelungskasse, Erstattung und Kauf. Preis und Wirkung: js/model/veredelung.js. Lädt nach items.js und vor
   bericht.js, das die Handlungen mitschreibt. */
(function () {
  'use strict';
  const SP = window.SP, A = SP.act, E = SP.ENDLOS.veredelung;

  /* ---------- Geld ----------
     Erstattungen können mehr sein, als die Kasse fasst (SP.ECO.cap). Was nicht hineinpasst, steht in save.ueber (fehlt, wenn leer) und
     rückt vor jedem Speichern nach, sobald wieder Platz ist. */
  const UEBER_MAX = 8e15;
  function fuellen() {
    const s = SP.save;
    if (!s || !(s.ueber > 0)) return;
    const n = Math.min(s.ueber, Math.max(0, SP.ECO.cap - s.credits));
    s.credits += n; s.ueber -= n;
    if (!(s.ueber > 0)) delete s.ueber;
  }
  SP.vorSchreiben.push(fuellen);
  SP.savePart('ueber', { fresh: function (s) { delete s.ueber; }, read: function (s, o) { const n = Math.floor(+o.ueber); if (n > 0) s.ueber = Math.min(UEBER_MAX, n); } });
  /* Alles Geld des aktiven Stands, und eine Änderung daran: Abgezogen wird zuerst vom Überlauf. */
  SP.geld = function () { return SP.save.credits + (SP.save.ueber || 0); };
  SP.geldAendern = function (d) {
    const s = SP.save;
    if (d > 0) s.ueber = (s.ueber || 0) + d;
    else if (d < 0) { const u = Math.min(s.ueber || 0, -d); if (u) s.ueber -= u; s.credits = Math.max(0, s.credits + d + u); }
    fuellen();
  };

  /* ---------- Veredelungskasse (5.5) ----------
     Die Zulage der Läufe mit dem eigenen Schiff. Sie bezahlt nur Veredelungen, und die wirken nur im Endlosmodus: So hebt sie die Kampagne nicht aus.
     save.fonds = { f: verfügbar, z: steckt gerade in Veredelungen }, fehlt, wenn beides 0 ist; im Stand eines Laufs von null gibt es sie nie.
     Ein Kauf nimmt zuerst aus ihr, eine Erstattung geht zuerst in sie zurück, höchstens bis z: Aus ihr werden nie Credits, und wer mit Credits bezahlt hat,
     bekommt Credits wieder, sobald z leer ist. */
  SP.savePart('fonds', { fresh: function (s) { delete s.fonds; }, read: function (s, o) {
    const r = o.fonds && typeof o.fonds === 'object' ? o.fonds : {}, n = function (v) { v = Math.floor(+v); return v > 0 ? Math.min(UEBER_MAX, v) : 0; };
    if (n(r.f) || n(r.z)) s.fonds = { f: n(r.f), z: n(r.z) };
  } });
  SP.fonds = function () { return SP.save.fonds ? SP.save.fonds.f : 0; };
  SP.fondsDrin = function () { return SP.save.fonds ? SP.save.fonds.z : 0; };
  /* Ändert Guthaben und Gebundenes; nur hier, in js/model/endlos.js (Zulage) und in der Rücknahme (einbau.js) */
  SP.fondsAendern = function (df, dz) {
    const s = SP.save, q = { f: Math.min(UEBER_MAX, Math.max(0, SP.fonds() + df)), z: Math.max(0, SP.fondsDrin() + (dz || 0)) };
    if (q.f || q.z) s.fonds = q; else delete s.fonds;
  };
  SP.vErstatten = function (v, auf) {   // auf = Veredelung, die bleibt (Vorgabe 0)
    if (!(v > 0)) return;
    const n = SP.vWert(v) - SP.vWert(auf || 0), x = Math.min(n, SP.fondsDrin());
    if (x) SP.fondsAendern(x, -x);
    if (n > x) SP.geldAendern(n - x);
  };

  /* ---------- Kaufen ---------- */
  /* Was kosten die nächsten n Schritte (Vorgabe 1)? n = 'max': so viele, wie das Geld hergibt, mindestens einer. art 'w' = Waffe, 'g' = Gerät; slot = Fassung, deren Exemplar gemeint ist (ohne: eines aus dem Lager;
     bei Waffen, wenn alle eingebaut sind, das erste). Liefert { ok, why, price, fonds: davon aus der Veredelungskasse, v: heute, n: Schritte, key: Schlüssel danach }.
     why: 'none' · 'aus' kein Lauf betreten · 'closed' Händler zu · 'max' · 'credits' */
  SP.vAngebot = function (art, k, slot, n) {
    const w = art === 'w', p = w ? SP.parseKey(k) : SP.parseGear(k), into = slot >= 0, q = { ok: false, why: 'none', price: 0, fonds: 0, v: p ? p.v : 0, n: 1, key: null };
    if (!p || (w ? SP.invCount(k) < 1 || (into && SP.save.slots[slot] !== k)
      : into ? !SP.fitThere(SP.save.ship, p.d.art, slot) || SP.fitAt(SP.save.ship, p.d.art, slot) !== k : SP.gearFree(k) < 1)) return q;
    const geld = SP.save.credits + SP.fonds(), kostet = function (n) { return SP.vWert(p.v + n) - SP.vWert(p.v); };
    if (n === 'max') { n = Math.floor(SP.vFuer(SP.vWert(p.v) + geld) - p.v) + 1; while (n > 1 && kostet(n) > geld) n--; }   // vFuer rundet: von oben her genau
    q.n = n = Math.max(1, Math.min(Math.max(1, E.max - p.v), Math.floor(+n || 1)));
    q.price = kostet(n); q.fonds = Math.min(q.price, SP.fonds()); q.key = w ? SP.keyOf(Object.assign({}, p, { v: p.v + n })) : SP.gearKey(p.id, p.lvl, p.v + n);
    q.why = !SP.endlosAktiv() ? 'aus' : !SP.shopOpen() ? 'closed' : p.v >= E.max ? 'max' : SP.save.credits < q.price - q.fonds ? 'credits' : '';
    q.ok = !q.why;
    return q;
  };
  /* Bezahlen und Ändern sind eine Handlung. Liefern { key: neuer Schlüssel, v, cost } */
  function kauf(art, k, slot, tausch, n) {
    const q = SP.vAngebot(art, k, slot, n);
    if (!q.ok) return { ok: false, why: q.why, price: q.price };
    SP.save.credits -= q.price - q.fonds; if (q.fonds) SP.fondsAendern(-q.fonds, q.fonds);
    tausch(q.key);
    SP.commit();
    return { ok: true, key: q.key, v: q.v + q.n, cost: q.price };
  }
  /* Zurücknehmen: n Schritte weniger, höchstens alle, zum vollen Preis. Liefert { ok, why, back: Erstattung, n, v: heute, key } */
  SP.vZurueck = function (art, k, slot, n) {
    const a = SP.vAngebot(art, k, slot), w = art === 'w', p = w ? SP.parseKey(k) : SP.parseGear(k), m = Math.min(a.v, Math.max(1, Math.floor(+n || 1))), da = a.why !== 'none' && a.v > 0, auf = a.v - m;
    const why = !da ? 'none' : a.why === 'aus' || a.why === 'closed' ? a.why : '';
    return { ok: !why, why: why, v: a.v, n: m, back: da ? SP.vWert(a.v) - SP.vWert(auf) : 0, key: da ? w ? SP.keyOf(Object.assign({}, p, { v: auf })) : SP.gearKey(p.id, p.lvl, auf) : null };
  };
  function zurueck(art, k, slot, tausch, n) {
    const q = SP.vZurueck(art, k, slot, n); if (!q.ok) return { ok: false, why: q.why };
    tausch(q.key); SP.vErstatten(q.v, q.v - q.n); SP.commit();
    return { ok: true, key: q.key, v: q.v - q.n, back: q.back };
  }
  /* So viele Veredelungen an dem, was gerade am Schiff sitzt, gibt das Geld her (die billigsten zuerst, höchstens bis) */
  SP.vMoeglich = function (bis) {
    const s = SP.save, fit = s.ships[s.ship].fit, l = s.slots.map(function (k) { return k ? SP.parseKey(k) : null; });
    Object.keys(fit).forEach(function (art) { [].concat(fit[art]).forEach(function (k) { if (k) l.push(SP.parseGear(k)); }); });
    const v = l.filter(Boolean).map(function (p) { return p.v; }); let geld = s.credits + SP.fonds(), n = 0;
    while (v.length && n < bis) { const i = v.indexOf(Math.min.apply(null, v)), p = SP.vPreis(v[i]); if (p > geld) break; geld -= p; v[i]++; n++; }
    return n;
  };
  /* n = Schritte auf einmal (Zahl oder 'max'), Vorgabe 1 */
  const waffe = function (k, slot) { return function (nk) { SP.invTausch(k, nk, slot); }; }, geraet = function (k, slot) { return function (nk) { SP.gearTausch(k, nk, slot >= 0 ? { kind: SP.parseGear(k).d.art, slot: slot } : null); }; };
  A.veredelWaffe = function (k, slot, n) { return kauf('w', k, slot, waffe(k, slot), n); };
  A.veredelGeraet = function (k, slot, n) { return kauf('g', k, slot, geraet(k, slot), n); };
  A.entedelWaffe = function (k, slot, n) { return zurueck('w', k, slot, waffe(k, slot), n); };
  A.entedelGeraet = function (k, slot, n) { return zurueck('g', k, slot, geraet(k, slot), n); };
})();
