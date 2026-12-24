/* Langer Druck auf einen Waffenknopf: Alle Waffen schweigen; noch einmal, und dieselben feuern wieder (Tastatur: 0). Gilt in jeder Mission.
   Der Knopf schaltet schon beim Aufsetzen seine eigene Waffe (js/ui/shell.js); gezählt wird darum, was davor an war. Aufladende Waffen
   schweigen ohnehin, bis man sie auslöst, und rohe Stoffe schießen nicht: Beide bleiben, wie sie sind. Mit verstummen die Wingmen und die
   aufladende Waffe des Co-Piloten, die sonst von selbst feuert (S.stille), bis wieder eine Waffe an ist.
   Aufladende Waffen mit Handauslösung lösen auch bei langem Druck nur aus. Schweigt das Schiff, schaltet langer Druck auf ihnen alles wieder an, ohne
   sie auszulösen; ein kurzer löst sie dann beim Abheben aus.
   Beim ersten Flug mit mindestens zwei Waffen steht einmal ein kurzer Hinweis im Bild. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, UI = SP.ui, HALTEN = 420, lager = SP.ablage('-langdruck');
  const normal = function (w) { return !w.charge && w.form !== 'aura'; };
  let uhr = 0, spaet = null, gezeigt = false;
  const an = function (S, vor) { return S.weapons.some(function (w, i) { return normal(w) && (vor ? vor[i] : w.on); }); };
  sys.stille = function () { const S = G.S; return !!S.stille && !an(S); };
  const wing = sys.wingStill; sys.wingStill = function () { return sys.stille() || wing(); };
  /* vor = an/aus aller Waffen vor dem Druck (Vorgabe: jetzt). Liefert true, wenn sie danach schweigen, null, wenn es nichts zu schalten gibt. */
  G.alleWaffen = function (vor) {
    const S = G.S; if (!S || S.ended) return null;
    const selbst = S.wings.length > 0 || S.weapons.some(function (w) { return w.charge && w.co; }); if (!selbst && !S.weapons.some(normal)) return null;
    vor = vor || S.weapons.map(function (w) { return !!w.on; }); const still = an(S, vor) || (selbst && !S.stille), sig = function (w) { return w.key + w.dir; };
    if (still) { S.stumm = S.weapons.filter(function (w, i) { return normal(w) && vor[i]; }).map(sig); S.weapons.forEach(function (w, i) { w.on = normal(w) ? false : vor[i]; }); }
    else {
      const da = S.weapons.some(function (w) { return normal(w) && S.stumm && S.stumm.indexOf(sig(w)) >= 0; });   // unterwegs kann sich die Bewaffnung ändern
      S.weapons.forEach(function (w, i) { w.on = normal(w) ? !da || S.stumm.indexOf(sig(w)) >= 0 : vor[i]; });
    }
    S.stille = still; S.beams.length = 0; sys.weaponButtons(); if (!SP.saveReadonly || SP.pruefstand.an()) merken();
    return still;
  };
  function merken() { if (gezeigt === 'kennt') return; gezeigt = 'kennt'; try { lager.schreiben('1'); } catch (e) { /* dann kommt der Hinweis eben wieder */ } }
  const los = function () { clearTimeout(uhr); uhr = 0; };
  const schalte = G.toggleWeapon; G.toggleWeapon = function (i) { if (spaet && spaet.neu) { spaet.neu = false; return; } return schalte(i); };   // der Knopf selbst wartet auf das Abheben
  document.addEventListener('pointerdown', function (e) {   // vor dem Knopf selbst
    const S = G.S, el = e.target.closest && e.target.closest('#hud-weapons .wb'); if (!el || !S || e.button > 0) return;
    const w = S.weapons[+el.dataset.arg], hand = !!w && w.charge && !w.co; spaet = null; if (hand && !sys.stille()) { los(); return; }
    const vor = S.weapons.map(function (w) { return !!w.on; }); los(); if (hand) spaet = { el: el, id: e.pointerId, neu: true };
    uhr = setTimeout(function () {
      uhr = 0; spaet = null; if (G.S !== S || G.isPaused()) return;
      const still = G.alleWaffen(vor); if (still === null) return;
      SP.audio.play('click'); try { if (navigator.vibrate) navigator.vibrate(still ? 40 : [15, 40, 15]); } catch (err) { /* ohne */ }
    }, HALTEN);
  }, true);
  document.addEventListener('pointerup', function (e) { const q = spaet; if (q && q.id !== e.pointerId) return; spaet = null; los(); if (q) UI.actions.toggleWeapon(q.el.dataset.arg, q.el); }, true);
  document.addEventListener('pointercancel', function () { spaet = null; los(); }, true);
  window.addEventListener('keydown', function (e) { if (e.code === 'Digit0' && G.S && !G.isPaused() && !/^(TEXTAREA|INPUT)$/.test(e.target.tagName)) G.alleWaffen(); });

  const hud = sys.hud;
  sys.hud = function (neu) {
    hud(neu); const S = G.S;
    if (gezeigt || !S || S.t < (S.kern ? 4.5 : 12) || S.t > 60 || S.banner || S.boss || S.guard || S.over || S.test || sys.auto() || (SP.saveReadonly && !SP.pruefstand.an()) || S.weapons.filter(normal).length < 2) return;
    let k = null; try { k = lager.lesen(); } catch (e) { /* gesperrt */ }
    if (k) { gezeigt = 'kennt'; return; }
    S.banner = { txt: 'Waffenknopf halten:', zwei: 'alle Waffen aus oder an', life: 4, px: 17 }; merken();
  };
})();
