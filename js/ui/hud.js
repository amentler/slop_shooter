/* HUD im Flug: Balken, Waffenknöpfe mit Ladestand, Bossbalken, Skill-Knopf. Die Engine ruft hud() und weaponButtons()
   bis zur Umstellung auf Ereignisse (R4) über SP.game.sys auf. */
(function () {
  'use strict';
  const SP = window.SP;

  /* Alle Knöpfe im Flug sind ein Block in einer unteren Ecke (#hud-block, Seite: SP.save.hand), nie breiter als die halbe Bühne.
     Raster aus Zellen, die lückenlos aneinanderstoßen: Die ganze Zelle ist Trefferfläche (css: .wb::before), der nächste Knopf gewinnt.
     Drei Spalten, auf schmalen Geräten zwei, damit keine Zelle unter 56 px gerät. Unten am Daumen liegen die Fähigkeit (in der Ecke) und
     die Waffen, die man von Hand auslöst, darüber die übrigen; sind es mehr als zwei Reihen, werden Reihen aus lauter Schaltern niedriger.
     In jeder Reihe laufen die Zahlen von links nach rechts, auch gespiegelt. --cl/--cr = Spalte im Block links bzw. rechts. */
  const ZELLE = [56, 72], SCHALTER = [56, 48], RAND = 6;   // Zelle mindestens, höchstens · Höhe einer Reihe aus Schaltern bei drei Reihen, bei mehr · Abstand zum Bildrand (css: #hud-block)
  let gebaut = 0;   // Bühnenbreite, für die der Block steht
  function block(hand, skill) {
    const platz = SP.gfx.view.knopf / 2 - RAND, n = hand.length, alle = n + (skill ? 1 : 0), sp0 = Math.max(2, Math.min(3, Math.floor(platz / ZELLE[0]))), sp = Math.min(alle, alle === 4 ? 2 : sp0), reihen = Math.ceil(alle / sp);
    const z = Math.max(ZELLE[0], Math.min(ZELLE[1], Math.floor(platz / sp0), sp0 < 3 ? 62 : 99)), out = [], zelle = [];
    for (let i = skill ? 1 : 0; i < alle; i++) zelle.push({ r: reihen - Math.floor(i / sp), c: i % sp + 1 });   // vom Daumen aus: unten zuerst, aus der Ecke heraus
    const m = hand.filter(Boolean).length, gross = {}; gross[reihen] = true;
    zelle.slice(0, m).forEach(function (q) { gross[q.r] = true; });
    const hoch = function (r) { return reihen > 2 && !gross[r] ? SCHALTER[reihen > 3 ? 1 : 0] : z; }, stil = function (r, cl, cr) { return '--r:' + r + ';--cl:' + cl + ';--cr:' + cr + ';--zh:' + hoch(r) + 'px;--d:' + (hoch(r) - 2) + 'px'; };
    /* Erst die Reihe: jede Gruppe füllt ihre Plätze von oben nach unten. Dann in jeder Reihe die Zahlen von links nach rechts */
    [true, false].forEach(function (h) { const l = (h ? zelle.slice(0, m) : zelle.slice(m)).sort(function (a, b) { return a.r - b.r; }); hand.forEach(function (x, i) { if (x === h) out[i] = { r: l.shift().r }; }); });
    for (let r = 1; r <= reihen; r++) {
      const c = zelle.filter(function (q) { return q.r === r; }).map(function (q) { return q.c; }), l = out.filter(function (q) { return q.r === r; });
      l.forEach(function (q, i) { q.cl = c[i]; q.cr = sp + 1 - c[c.length - 1 - i]; });
    }
    const B = document.getElementById('hud-block').style; B.setProperty('--wb', z - 2 + 'px'); B.setProperty('--z', z + 'px'); B.setProperty('--sp', sp); B.gridTemplateRows = Array.from({ length: reihen }, function (x, i) { return hoch(i + 1) + 'px'; }).join(' ');
    document.getElementById('hud-skill').style.cssText = stil(reihen, 1, sp) + (skill ? '' : ';display:none'); gebaut = SP.gfx.view.knopf;
    return out.map(function (q) { return stil(q.r, q.cl, q.cr); });
  }
  /* Runde Waffenknöpfe in Platzreihenfolge wie am Schiff (SP.loadout), die Waffe des Co-Piloten zuletzt: Icon, Ziffer und am Rand eine kleine Richtungsmarke – wohin der Platz feuert (Pfeil
     nach unten beim Heckstand, Kreispfeil für die rundum zielende Kanzel). Aufladende Waffen zeigen ihren Ladestand als
     Ring (hud()). */
  function dirSay(w) { return w.co ? 'aims all around' : Math.abs(w.dir) > 179 ? 'fires backward' : Math.abs(w.dir) > 20 ? 'fires sideways' : 'fires forward'; }
  function weaponButtons() {
    const S = SP.game.S;
    const el = document.getElementById('hud-weapons');
    document.getElementById('stage').classList.toggle('hand-links', SP.save.hand === 'links');
    /* Dieselben Waffen: nur an/aus nachführen. Der Knopf unter dem Finger bleibt so bestehen (Rückmeldung, Berührung). */
    const sig = S.weapons.map(function (w) { return [w.key, w.name, w.color, w.dir, !!w.co, !!w.charge].join(); }).join('|') + (S.ship.skill ? '|F' : '') + SP.gfx.view.knopf;
    if (el.children.length === S.weapons.length && el.dataset.sig === sig) {
      S.weapons.forEach(function (w, i) { el.children[i].classList.toggle('on', !!w.on); });
      if (SP.ui.onWeapons) SP.ui.onWeapons();
      return;
    }
    el.dataset.sig = sig; const platz = block(S.weapons.map(function (w) { return !!w.charge && !w.co; }), !!S.ship.skill);
    el.innerHTML = S.weapons.map(function (w, i) {
      return '<button class="wb' + (w.on ? ' on' : '') + (w.charge ? ' charge' : '') + (w.co ? ' co' : '') + '" style="--tint:' + w.color + ';' + platz[i] + '" data-act="toggleWeapon" data-arg="' + i + '" title="' + w.name + ' – ' + dirSay(w) + '">' +
        '<canvas width="96" height="96"></canvas><b>' + (i + 1) + '</b><i class="dir' + (w.co ? ' turm' : '') + '" style="--a:' + (w.co ? 0 : w.dir || 0) + 'deg"></i></button>';
    }).join('');
    SP.gfx.knopfblock();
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
  /* Vier Balken oben links: Zeichen, Balken und ein kurzes Wort nur, wenn es etwas sagt – eine Warnung oder, einmal beim ersten
     Flug, der Name. Schwellen mit Abstand zwischen An und Aus, damit nichts flattert. */
  const LERNEN = 9;   // Sekunden, in denen der erste Flug die Namen zeigt
  const WENIG = [30, 36];   // Leben in %: Warnung an bei höchstens 30, aus erst über 36
  const an = {};
  function schwelle(k, v, ein, aus) { an[k] = an[k] ? (ein > aus ? v > aus : v < aus) : (ein > aus ? v >= ein : v <= ein); return an[k]; }
  let lernt = false;
  function wort(k, w, name) { setz('wort-' + k, w || (lernt ? name : ''), function (v) { H_['w' + k].textContent = v; }); }
  /* Meldung zur Energie unter dem Bossbalken: im Ausfall die Restzeit, davor einmal je Flug und nach jedem Ausfall der Hinweis */
  function ausfall(S, p) {
    const el = H_.ausfall, tot = p.aus > 0, tipp = !tot && S.stromTip > S.t && (p.warn > 0 || S.ausfaelle > 0) && !S.over;
    setz('strom', tot ? 'tot' : tipp ? 'tipp' : '', function (v) { el.className = v; el.hidden = !v; });
    if (tot) { setz('strom-t', 'POWER FAILURE ' + p.aus.toFixed(1) + ' s', function (v) { el.firstElementChild.textContent = v; }); breite('ausfallbar', 100 * (1 - p.aus / SP.AUSFALL.dauer)); }
    else if (tipp) setz('strom-t', 'Low energy: switch a weapon off', function (v) { el.firstElementChild.textContent = v; });
  }
  /* Halbdurchsichtige Zeichen im Blickfeld, bevor etwas ausgeht: OVERHEATING (p.hWarn) und LOW ENERGY (p.warn), nebeneinander mit festem Platz; im Ausfall steht dort NO ENERGY. Ein Zeichen
     blinkt BLINK Sekunden lang, dann steht es ruhig und blasser; dieselbe Stufe blinkt frühestens nach WIEDER Sekunden erneut, nach einem Ausfall sofort. Mit reduzierten Blitzen
     (Einstellung) oder reduzierter Bewegung steht es von Anfang an (css). */
  const BLINK = 4, WIEDER = 15, zeig = {};
  function zeichen(id, stufe, t) {
    const z = zeig[id] || (zeig[id] = { st: 0, bis: -1, frei: [0, 0] });
    if (stufe > z.st && t >= z.frei[stufe - 1]) { z.bis = t + BLINK; z.frei[stufe - 1] = t + WIEDER; }
    z.st = stufe; klasse('hw-' + id, H_['z' + id], 'an', stufe > 0); klasse('hb-' + id, H_['z' + id], 'blinkt', stufe > 0 && t < z.bis); klasse('hd-' + id, H_['z' + id], 'dringend', stufe > 1);
  }
  function hud(reset) {
    const S = SP.game.S;
    if (reset || !H_.hull) {
      H_.shown = null; for (const k in zeig) delete zeig[k]; for (const k in alt) delete alt[k]; for (const k in an) delete an[k];
      SP.ui.zeichen.liste.forEach(function (z) {
        const b = document.querySelector('#hud .hb.' + z.id); H_['b' + z.id] = b; H_['w' + z.id] = b.querySelector('.hb-w');
        if (!b.querySelector('svg')) b.insertAdjacentHTML('afterbegin', SP.ui.zeichen.svg(z.id));
      });
      ['heat', 'energy'].forEach(function (id) { const el = H_['z' + id] = document.querySelector('#hud-warn .' + id); if (!el.querySelector('svg')) el.insertAdjacentHTML('afterbegin', SP.ui.zeichen.svg(id)); });
      H_.block = document.getElementById('hud-block'); H_.waffen = document.getElementById('hud-weapons'); H_.hud = document.getElementById('hud');
      lernt = !S.test && !SP.save.balken;
      ['hull', 'shield', 'heat', 'energy', 'credits', 'boss', 'bossbar', 'bosssch', 'bossname', 'skill', 'ausfall', 'ausfallbar'].forEach(function (k) { H_[k] = document.getElementById('hud-' + k); });
      H_.skill.textContent = S.ship.skill ? S.ship.skill.name : ''; H_.skill.style.display = S.ship.skill ? '' : 'none';   // Schiffe ohne Fähigkeit haben keinen Knopf
      H_.bheat.style.setProperty('--marke', SP.HEAT_RESUME + '%');   // ab hier feuern die Waffen nach dem Überhitzen wieder
      SP.gfx.knopfblock();
    }
    const p = S.p;
    breite('hull', 100 * p.hull / S.st.hull);
    breite('shield', 100 * p.shield / S.maxShield);
    if (lernt && S.t > LERNEN) { lernt = false; SP.save.balken = 1; SP.persist(); }
    const en = 100 * p.energy / S.st.energyCap, leer = p.aus > 0, heiss = schwelle('heiss', p.heat, 80, 74), knapp = p.warn > 0;   // Schwellen der Energie: SP.AUSFALL
    breite('heat', p.heat); breite('energy', leer ? 0 : en);
    klasse('h-warn', H_.bheat, 'warn', heiss || p.overheat); klasse('h-over', H_.bheat, 'over', p.overheat); klasse('pause', H_.waffen, 'pause', p.overheat);
    klasse('e-warn', H_.benergy, 'warn', knapp || leer); klasse('e-over', H_.benergy, 'over', leer || p.warn > 1); klasse('e-aus', H_.benergy, 'aus', leer); klasse('w-aus', H_.block, 'aus', leer); ausfall(S, p); klasse('e-ruhig', H_.benergy, 'ruhig', !lernt && !schwelle('mittel', en, 60, 64));
    /* Wenig Leben: Wort und Pulsen am Balken wie bei Hitze und Energie, dazu ein ruhiger roter Schein am Bildrand (css: #hud.wenig) und
       einmal beim Unterschreiten ein leiser Doppelton. Der Schild zählt nicht mit: er lädt von selbst nach. */
    const wenig = !p.dead && schwelle('wenig', 100 * p.hull / S.st.hull, WENIG[0], WENIG[1]);
    klasse('l-warn', H_.bhull, 'warn', wenig); klasse('l-rand', H_.hud, 'wenig', wenig && !S.over);
    setz('l-ton', wenig, function (v) { if (v && !SP.game.sys.auto()) SP.audio.play('hullLow'); });
    wort('hull', wenig ? 'Low hull' : '', 'Hull'); const kurz = SP.game.sys.wirkt('short'); klasse('kurz', H_.bshield, 'kurz', kurz); wort('shield', kurz ? 'Shorted' : '', 'Shield');
    wort('heat', p.overheat ? 'Overheated' : heiss ? 'Hot' : '', 'Heat'); wort('energy', leer ? 'No energy' : p.warn > 1 ? 'Energy critical' : knapp ? 'Low energy' : '', 'Energy');
    const stumm = S.over || p.dead; zeichen('heat', p.hWarn && !p.overheat && !leer && !stumm ? 1 : 0, S.t); zeichen('energy', stumm ? 0 : leer ? 2 : p.warn, S.t);
    setz('zw', leer, function (v) { H_.zenergy.lastElementChild.textContent = v ? 'NO ENERGY' : 'LOW ENERGY'; H_.zenergy.classList.toggle('leer', v); if (!v && zeig.energy) zeig.energy.frei = [0, 0]; });   // im Ausfall steht an derselben Stelle die Ursache
    if (H_.shown !== S.credits) { H_.shown = S.credits; H_.credits.textContent = SP.util.fmt(S.credits); }
    const lahm = SP.game.sys.wirkt('jam'), alle = p.ramT > 0 || lahm;   // nach einem Zusammenstoß (js/game/rammen.js) oder durch einen Angriff (js/game/wirkung.js) schweigen alle
    klasse('lahm', H_.waffen, 'lahm', lahm);
    if (S.ship.skill) { setz('cd', (p.cd / p.cdMax).toFixed(2), function (v) { H_.skill.style.setProperty('--cd', v); }); const kraft = SP.game.sys.stromReicht(SP.ENERGY.skill); klasse('bereit', H_.skill, 'ready', p.cd <= 0 && !(p.ramT > 0) && kraft); klasse('kraftlos', H_.skill, 'kraftlos', p.cd <= 0 && !kraft); }
    const bl = SP.gfx.view.block; klasse('drunter', H_.block, 'drunter', p.y > bl[2] - 14 && p.x > bl[0] - 14 && p.x < bl[1] + 14);   // Schiff unter den Knöpfen: sie werden durchsichtig
    if (gebaut !== SP.gfx.view.knopf) weaponButtons();   // Fenster gedreht oder verändert
    const wbs = document.getElementById('hud-weapons').children;
    setz('ausfall', alle ? 'alle' : p.ausT > 0 ? p.ausW : -1, function (v) { for (let i = 0; i < wbs.length; i++) wbs[i].classList.toggle('aus', v === 'alle' || i === v); });   // eine durch einen Treffer lahmgelegt (js/game/impact.js)
    if (alle) setz('ausrest', Math.max(p.ramT / SP.RAMM.schutz.mittel, lahm ? p.wkT / p.wkMax : 0).toFixed(2), function (v) { for (let i = 0; i < wbs.length; i++) wbs[i].style.setProperty('--aus', v); });
    else if (p.ausT > 0 && wbs[p.ausW]) setz('ausrest', (p.ausT / SP.IMPACT.ausfall.dauer).toFixed(2), function (v) { wbs[p.ausW].style.setProperty('--aus', v); });
    for (let i = 0; i < S.weapons.length && i < wbs.length; i++) {
      const w = S.weapons[i];
      if (!w.charge) continue;
      wbs[i].style.setProperty('--k', Math.max(0, Math.min(1, 1 - w.fireT * w.rate)).toFixed(3));
      wbs[i].classList.toggle('ready', !!w.ready && !p.overheat && !leer);
    }
    const B = S.boss || S.guard;   // Boss oder Wächter am Ende einer Etappe
    if (B) {
      setz('boss', B.def.name, function (v) { H_.boss.style.display = 'block'; H_.bossname.textContent = v; });
      breite('bossbar', Math.max(0, 100 * B.hp / B.maxhp));
      klasse('schild', H_.boss, 'schild', B.schMax > 0); if (B.schMax > 0) breite('bosssch', 100 * B.sch / B.schMax);
    } else setz('boss', '', function () { H_.boss.style.display = 'none'; });
  }

  SP.game.sys.hud = hud; SP.game.sys.weaponButtons = weaponButtons;
})();
