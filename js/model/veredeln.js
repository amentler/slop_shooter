/* Veredeln (ENDLOS.md 10): Kasse mit Überlauf, Erstattung und Kauf. Preis und Wirkung: js/model/veredelung.js. Lädt nach items.js und vor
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
  SP.vErstatten = function (v) { if (v > 0) SP.geldAendern(SP.vWert(v)); };

  /* ---------- Kaufen ---------- */
  /* Was kostet der nächste Schritt? art 'w' = Waffe, 'g' = Gerät; slot = Fassung, deren Exemplar gemeint ist (ohne: eines aus dem Lager;
     bei Waffen, wenn alle eingebaut sind, das erste). Liefert { ok, why, price, v: heute, key: Schlüssel danach }.
     why: 'none' · 'aus' kein Lauf betreten · 'closed' Händler zu · 'max' · 'credits' */
  SP.vAngebot = function (art, k, slot) {
    const w = art === 'w', p = w ? SP.parseKey(k) : SP.parseGear(k), into = slot >= 0, q = { ok: false, why: 'none', price: 0, v: p ? p.v : 0, key: null };
    if (!p || (w ? SP.invCount(k) < 1 || (into && SP.save.slots[slot] !== k)
      : into ? !SP.fitThere(SP.save.ship, p.d.art, slot) || SP.fitAt(SP.save.ship, p.d.art, slot) !== k : SP.gearFree(k) < 1)) return q;
    q.price = SP.vPreis(p.v); q.key = w ? SP.keyOf(Object.assign({}, p, { v: p.v + 1 })) : SP.gearKey(p.id, p.lvl, p.v + 1);
    q.why = !SP.endlosAktiv() ? 'aus' : !SP.shopOpen() ? 'closed' : p.v >= E.max ? 'max' : SP.save.credits < q.price ? 'credits' : '';
    q.ok = !q.why;
    return q;
  };
  /* Bezahlen und Ändern sind eine Handlung. Liefern { key: neuer Schlüssel, v, cost } */
  function kauf(art, k, slot, tausch) {
    const q = SP.vAngebot(art, k, slot);
    if (!q.ok) return { ok: false, why: q.why, price: q.price };
    SP.save.credits -= q.price; tausch(q.key);
    SP.commit();
    return { ok: true, key: q.key, v: q.v + 1, cost: q.price };
  }
  A.veredelWaffe = function (k, slot) { return kauf('w', k, slot, function (nk) { SP.invTausch(k, nk, slot); }); };
  A.veredelGeraet = function (k, slot) { return kauf('g', k, slot, function (nk) { SP.gearTausch(k, nk, slot >= 0 ? { kind: SP.parseGear(k).d.art, slot: slot } : null); }); };
})();
