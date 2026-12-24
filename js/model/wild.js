/* Wilde Eigenschaften ab Stufe 7: Was eine Waffe schon kann, schlägt über und wächst bis Stufe 10. Sie hängen an den Werten des fertigen
   Waffenprofils, darum erbt jede Fusion sie mit der Eigenschaft. Nur Spielerwaffen: Gegner schießen über eigene Wege (enemy-weapons.js).
   Ablauf: js/game/wild.js. Alles wirkt gegen Gruppen; ein Boss bekommt von diesem Zusatzschaden nur den Anteil boss. */
(function () {
  'use strict';
  const SP = window.SP;
  SP.WILD = {
    ab: 7, voll: 10, boss: 0.25,
    glieder: [1, 2, 2, 3],   // Kettenreaktion auf Stufe 7 bis 10, nie länger
    knall: 24,               // so viele Folgeexplosionen und Eisbrüche warten höchstens zugleich
    vorrat: 12, nach: 4,    // Folgeexplosionen je Waffe: so viele auf einmal, so viele kommen je Sekunde nach
    zeigen: 3,               // so viele davon werden je Zehntelsekunde gezeichnet, die übrigen wirken nur
    expl: 10, knallMin: 30,   // ab diesem Explosionsradius; die Folgeexplosion ist mindestens so groß
    splitter: 45, kreis: 14, rueck: 36,   // höchstens so viele Splitter, Kreisende je Waffe, Rückkehrer im Bild
    sog: { zeit: [0.1, 0.08], kreis: [60, 35], tempo: 260, rest: 24 },   // Aufladen: Sekunden und Kreis auf (fast) Stufe 7 plus Zuwachs bis 10, px je Sekunde, Abstand zur Mitte, der bleibt
    text: {
      durch: 'every enemy pierced makes the shot bigger',
      expl: 'whoever dies in the explosion explodes too',
      kalt: 'frozen enemies shatter and freeze their neighbors',
      streu: 'shots splinter on impact',
      such: 'with no target, shots circle the ship, then all dive on one enemy',
      pendel: 'shots turn around at the top and swing back wide',
      lade: 'the charge pulls enemies in before it breaks loose'
    },
    kurz: { durch: 'Growth', expl: 'Chain Blast', kalt: 'Icebreak', streu: 'Splinters', such: 'Swarm', pendel: 'Return', lade: 'Pull' }   // Zeile im Waffenblatt; die Sätze stehen unter Details
  };
  /* Welche davon hat das Profil w? Liste der Kennungen, die auffälligste zuerst */
  function arten(w) {
    const schuss = (w.form === 'bullet' || w.form === 'orb') && !w.rail, X = { lade: w.charge, expl: (schuss || w.form === 'front') && w.explode >= SP.WILD.expl, kalt: w.form !== 'aura' && w.frost > 0,
      such: schuss && w.homing && !w.charge, pendel: schuss && w.wave && !w.homing, streu: schuss && w.count > 1, durch: schuss && w.pierce > 0 };
    return Object.keys(X).filter(function (k) { return X[k]; });
  }
  /* Fürs Waffenprofil: null oder { k: Stärke 0,25 … 1, glieder, durch: true, … } */
  SP.wildFuer = function (w) {
    const Q = SP.WILD, l = w.lvl >= Q.ab ? arten(w) : [];
    if (!l.length) return null;
    const i = Math.min(w.lvl, Q.voll) - Q.ab, o = { k: (i + 1) / (Q.voll - Q.ab + 1), glieder: Q.glieder[i] };
    l.forEach(function (t) { o[t] = true; });
    return o;
  };
  /* Sätze fürs Waffenblatt, auch schon vor Stufe 7 */
  SP.wildText = function (key, kurz) { const p = SP.parseKey(key); return arten(SP.buildWeapon(p.id + ':' + p.lvl)).map(function (t) { return SP.WILD[kurz ? 'kurz' : 'text'][t]; }); };
})();
