/* HUD im Flug: Balken, Waffenknöpfe mit Ladestand, Bossbalken, Skill-Knopf. Die Engine ruft hud() und weaponButtons()
   bis zur Umstellung auf Ereignisse (R4) über SP.game.sys auf. */
(function () {
  'use strict';
  const SP = window.SP;

  /* Runde Waffenknöpfe unten am Bildrand, in Platzreihenfolge von links nach rechts wie am Schiff (SP.loadout), die
     Waffe des Co-Piloten zuletzt: Icon, Ziffer und am Rand eine kleine Richtungsmarke – wohin der Platz feuert (Pfeil
     nach unten beim Heckstand, Kreispfeil für die rundum zielende Kanzel). Aufladende Waffen zeigen ihren Ladestand als
     Ring (hud()). */
  function dirSay(w) { return w.co ? 'zielt rundum' : Math.abs(w.dir) > 179 ? 'feuert nach hinten' : Math.abs(w.dir) > 20 ? 'feuert zur Seite' : 'feuert nach vorn'; }
  function weaponButtons() {
    const S = SP.game.S;
    const el = document.getElementById('hud-weapons');
    document.getElementById('stage').classList.toggle('wb-rechts', SP.save.wbSide === 'rechts');
    /* Dieselben Waffen: nur an/aus nachführen. Der Knopf unter dem Finger bleibt so bestehen (Rückmeldung, Berührung). */
    const sig = S.weapons.map(function (w) { return [w.key, w.name, w.color, w.dir, !!w.co, !!w.charge].join(); }).join('|');
    if (el.children.length === S.weapons.length && el.dataset.sig === sig) {
      S.weapons.forEach(function (w, i) { el.children[i].classList.toggle('on', !!w.on); });
      if (SP.ui.onWeapons) SP.ui.onWeapons();
      return;
    }
    el.dataset.sig = sig;
    el.innerHTML = S.weapons.map(function (w, i) {
      return '<button class="wb' + (w.on ? ' on' : '') + (w.charge ? ' charge' : '') + (w.co ? ' co' : '') + '" style="--tint:' + w.color + '" data-act="toggleWeapon" data-arg="' + i + '" title="' + w.name + ' – ' + dirSay(w) + '">' +
        '<canvas width="96" height="96"></canvas><b>' + (i + 1) + '</b><i class="dir' + (w.co ? ' turm' : '') + '" style="--a:' + (w.co ? 0 : w.dir || 0) + 'deg"></i></button>';
    }).join('');
    /* Symbole nacheinander: alle auf einmal kosten am Handy rund 20 ms im Startbild */
    S.weapons.forEach(function (w, i) { const c = el.children[i].firstChild; setTimeout(function () { SP.gfx.drawWeaponIcon(c.getContext('2d'), w.key, 96); }, 20 + 25 * i); });
    if (SP.ui.onWeapons) SP.ui.onWeapons();
  }

  /* ---------- HUD ---------- */
  const H_ = {};
  /* Schreibt nur, was sich sichtbar geändert hat: jede Änderung am Seitenbaum kostet den Browser eine neue Anordnung. */
  const alt = {};
  function setz(k, v, tun) { if (alt[k] !== v) { alt[k] = v; tun(v); } }
  function breite(k, v) { setz(k, Math.round(v * 5) / 5, function (w) { H_[k].style.width = w + '%'; }); }
  function klasse(k, el, name, an) { setz(k, !!an, function (v) { el.classList.toggle(name, v); }); }
  function hud(reset) {
    const S = SP.game.S;
    if (reset || !H_.hull) {
      H_.shown = null; for (const k in alt) delete alt[k];

      ['hull', 'shield', 'heat', 'energy', 'credits', 'boss', 'bossbar', 'bossname', 'skill'].forEach(function (k) { H_[k] = document.getElementById('hud-' + k); });
      H_.skill.textContent = S.ship.skill ? S.ship.skill.name : ''; H_.skill.style.display = S.ship.skill ? '' : 'none';   // Schiffe ohne Fähigkeit haben keinen Knopf
    }
    const p = S.p;
    breite('hull', 100 * p.hull / S.st.hull);
    breite('shield', 100 * p.shield / S.maxShield);
    breite('heat', p.heat); klasse('heiss', H_.heat.parentNode, 'over', p.overheat);
    breite('energy', 100 * p.energy / S.st.energyCap); klasse('leer', H_.energy.parentNode, 'over', p.pf < 1);
    if (H_.shown !== S.credits) { H_.shown = S.credits; H_.credits.textContent = SP.util.fmt(S.credits); }
    if (S.ship.skill) { setz('cd', (p.cd / p.cdMax).toFixed(2), function (v) { H_.skill.style.setProperty('--cd', v); }); klasse('bereit', H_.skill, 'ready', p.cd <= 0); }
    const wbs = document.getElementById('hud-weapons').children;
    for (let i = 0; i < S.weapons.length && i < wbs.length; i++) {
      const w = S.weapons[i];
      if (!w.charge) continue;
      wbs[i].style.setProperty('--k', Math.max(0, Math.min(1, 1 - w.fireT * w.rate)).toFixed(3));
      wbs[i].classList.toggle('ready', !!w.ready && !p.overheat);
    }
    const B = S.boss || S.guard;   // Boss oder Wächter am Ende einer Etappe
    if (B) {
      setz('boss', B.def.name, function (v) { H_.boss.style.display = 'block'; H_.bossname.textContent = v; });
      breite('bossbar', Math.max(0, 100 * B.hp / B.maxhp));
    } else setz('boss', '', function () { H_.boss.style.display = 'none'; });
  }

  SP.game.sys.hud = hud; SP.game.sys.weaponButtons = weaponButtons;
})();
