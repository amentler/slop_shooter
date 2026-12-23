/* HUD im Flug: Balken, Waffenknöpfe mit Ladestand, Bossbalken, Skill-Knopf. Die Engine ruft hud() und weaponButtons()
   bis zur Umstellung auf Ereignisse (R4) über SP.game.sys auf. */
(function () {
  'use strict';
  const SP = window.SP;

  /* Runde Waffenknöpfe unten am Bildrand: Icon und Ziffer; aufladende Waffen zeigen ihren Ladestand als Ring (hud()). */
  function weaponButtons() {
    const S = SP.game.S;
    const el = document.getElementById('hud-weapons');
    el.innerHTML = S.weapons.map(function (w, i) {
      return '<button class="wb' + (w.on ? ' on' : '') + (w.charge ? ' charge' : '') + (w.co ? ' co' : '') + '" style="--tint:' + w.color + '" data-act="toggleWeapon" data-arg="' + i + '" title="' + w.name + '">' +
        '<canvas width="96" height="96"></canvas><b>' + (i + 1) + '</b></button>';
    }).join('');
    S.weapons.forEach(function (w, i) { SP.gfx.drawWeaponIcon(el.children[i].firstChild.getContext('2d'), w.key, 96); });
    if (SP.ui.onWeapons) SP.ui.onWeapons();
  }

  /* ---------- HUD ---------- */
  const H_ = {};
  function hud(reset) {
    const S = SP.game.S;
    if (reset || !H_.hull) {
      H_.shown = null;

      ['hull', 'shield', 'heat', 'energy', 'credits', 'boss', 'bossbar', 'bossname', 'skill'].forEach(function (k) { H_[k] = document.getElementById('hud-' + k); });
      H_.skill.textContent = S.ship.skill ? S.ship.skill.name : ''; H_.skill.style.display = S.ship.skill ? '' : 'none';   // Schiffe ohne Fähigkeit haben keinen Knopf
    }
    const p = S.p;
    H_.hull.style.width = (100 * p.hull / S.st.hull) + '%';
    H_.shield.style.width = (100 * p.shield / S.maxShield) + '%';
    H_.heat.style.width = p.heat + '%'; H_.heat.parentNode.classList.toggle('over', p.overheat);
    H_.energy.style.width = (100 * p.energy / S.st.energyCap) + '%'; H_.energy.parentNode.classList.toggle('over', p.pf < 1);
    if (H_.shown !== S.credits) { H_.shown = S.credits; H_.credits.textContent = SP.util.fmt(S.credits); }
    if (S.ship.skill) { H_.skill.style.setProperty('--cd', (p.cd / p.cdMax).toFixed(3)); H_.skill.classList.toggle('ready', p.cd <= 0); }
    const wbs = document.getElementById('hud-weapons').children;
    for (let i = 0; i < S.weapons.length && i < wbs.length; i++) {
      const w = S.weapons[i];
      if (!w.charge) continue;
      wbs[i].style.setProperty('--k', Math.max(0, Math.min(1, 1 - w.fireT * w.rate)).toFixed(3));
      wbs[i].classList.toggle('ready', !!w.ready && !p.overheat);
    }
    if (S.boss) {
      H_.boss.style.display = 'block'; H_.bossname.textContent = S.boss.def.name;
      H_.bossbar.style.width = Math.max(0, 100 * S.boss.hp / S.boss.maxhp) + '%';
    } else H_.boss.style.display = 'none';
  }

  SP.game.sys.hud = hud; SP.game.sys.weaponButtons = weaponButtons;
})();
