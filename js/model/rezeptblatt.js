/* Auskünfte für das Blatt eines Rezepts beim Händler (js/ui/rezeptblatt.js): Zahlen der Waffe, wofür sie taugt, Vergleich mit der
   eingebauten Waffe und was das Bauen nach dem Kauf kostet. Reine Auskunft: ändert nichts und verbraucht keinen Zufall.
   Die Namen der Zutaten gehören nicht dazu: Sie bleiben bis zum Kauf verdeckt (SPIELDEFINITION.md, „Rezepte"). */
(function () {
  'use strict';
  const SP = window.SP, M = SP.MODULES;

  /* Zahlen der Waffe k im aktuellen Schiff: Schaden je Treffer, Geschosse je Schuss, Schüsse je Sekunde (lade = Ladezeit einer
     aufladenden Waffe in s, dauer = Strahl ohne Pause), Schaden, Hitze und Strom je Sekunde. Strom = was die Waffe selbst zieht und
     was das Abführen ihrer Hitze kostet (SP.ENERGY), ohne Waffenkühler. */
  SP.waffenZahlen = function (k) {
    const w = SP.buildWeapon(k, SP.shipStats(SP.save.ship)), E = SP.ENERGY, p = SP.parseKey(k);
    w.draw = E.weapon + E.weaponLvl * (p.lvl - 1) + E.cool * w.heat;
    return { dmg: w.dmg, count: w.count > 1 ? w.count : 1, rate: w.rate, lade: w.charge ? 1 / w.rate : 0, dauer: w.form === 'beam' && !w.charge && !w.rail, dps: w.dps, heat: w.heat, draw: w.draw || 0, form: w.form, rail: !!w.rail };
  };

  /* Wofür taugt die Waffe id? Bis zu drei Kennungen aus ihren Eigenschaften (SP.traitsOf), das Wichtigste zuerst:
     'schild' bricht oder durchdringt Schilde · 'gruppe' trifft mehrere · 'einzel' viel Schaden auf ein Ziel ·
     'flink' findet bewegliche Ziele selbst · 'bremse' hält Gegner auf. Keine Waffe bleibt ohne Angabe. */
  SP.wofuer = function (id) {
    const t = SP.traitsOf(id), v = t.v, f = t.traeger.split(' ')[0], out = [];
    const gruppe = f === 'flame' || f === 'front' || f === 'aura' || v.streu || v.kette || v.expl || v.durch || v.druck;
    if (v.dring || v.brech) out.push('schild');
    if (gruppe) out.push('gruppe');
    if (v.lade || v.takt >= 2 || (v.dauer && !v.streu) || !gruppe) out.push('einzel');
    if (v.such || v.ziel) out.push('flink');
    if (v.halt || v.kalt || v.blend) out.push('bremse');
    return out.slice(0, 3);
  };

  /* Die eingebaute Waffe, mit der verglichen wird: die der Hauptfassung, sonst die erste, die schießt. null = keine. */
  SP.vergleichsWaffe = function () {
    const l = SP.activeSlots().filter(function (k) { const p = k && SP.parseKey(k); return p && M[p.id].art !== 'roh'; });
    return l[0] || null;
  };
  /* Vergleich der Waffe id mit der eingebauten, beide auf deren Stufe: { mit: Schlüssel, lvl, dps, heat, draw } als Verhältnis
     neu zu alt minus 1 (0,25 = ein Viertel mehr). null, wenn es nichts zu vergleichen gibt (nichts eingebaut oder dieselbe Waffe). */
  SP.waffenVergleich = function (id) {
    const k = SP.vergleichsWaffe(), p = k && SP.parseKey(k);
    if (!p || p.id === id) return null;
    const a = SP.waffenZahlen(SP.key(p.id, p.lvl)), b = SP.waffenZahlen(SP.key(id, p.lvl)), r = function (x) { return a[x] > 0 ? b[x] / a[x] - 1 : 0; };
    return a.dps > 0 ? { mit: k, lvl: p.lvl, dps: r('dps'), heat: r('heat'), draw: r('draw') } : null;
  };

  /* Bausteine des Rezepts id, ohne sie zu nennen: n = Zahl der Basiswaffen, hat = wie viele davon der Spieler besitzt (einzeln
     oder in einer eigenen Fusion), q = günstigstes Angebot (wie SP.quote), die Waffe auf Stufe 1 gleich nach dem Kauf zu bauen. */
  SP.rezeptTeile = function (id) {
    const from = M[id].from || [], da = {};
    Object.keys(SP.save.inv).forEach(function (k) { const p = SP.parseKey(k); if (!p) return; da[p.id] = (da[p.id] || 0) + SP.save.inv[k]; (M[p.id].from || []).forEach(function (b) { da[b] = (da[b] || 0) + SP.save.inv[k]; }); });
    const rest = Object.assign({}, da);
    let hat = 0, q = null;
    from.forEach(function (b) { if (rest[b] > 0) { rest[b]--; hat++; } });
    SP.fusionRoutes(id).forEach(function (r) {
      const x = SP.quote({ make: id + ':1', mix: [r[0], r[1]] });
      if (!q || (x.ok && !q.ok) || (x.ok === q.ok && x.price < q.price)) q = x;
    });
    return { n: from.length, hat: hat, q: q };
  };
})();
