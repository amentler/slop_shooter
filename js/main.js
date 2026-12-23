/* Starfall Protocol – Start. */
(function () {
  'use strict';
  const SP = window.SP;
  window.addEventListener('error', function (e) {
    const d = document.getElementById('err');
    if (d) { d.style.display = 'block'; d.textContent = 'Fehler: ' + e.message + ' (' + String(e.filename).split('/').pop() + ':' + e.lineno + ')'; }
  });
  window.addEventListener('DOMContentLoaded', function () {
    SP.load();
    SP.game.init();
    SP.ui.init();

    /* Entwicklerhilfe über die Adresszeile. Sobald einer dieser Parameter gesetzt ist, wird NICHT gespeichert.
         ?test=0            Mission 1 direkt starten (?test=test = Testgelände)
         ?ship=aegis        Schiff wählen (wird bei Bedarf angelegt)
         ?mods=laser,streu:2  Waffen ins Inventar legen und ausrüsten (":2" = Stufe)
         ?co=photon         Waffe des Co-Piloten (baut den Sitz ein)
         ?eq=boost:2,gen:1  Zusatzgeräte einbauen     ?wcool=1  alle Waffenkühler
         ?credits=9999      ?view=werkstatt   ?grant=wing,cool   ?sim=60&god=1 (Zeitraffer)
         ?selftest=1        prüft die Inventar-Regeln und schreibt das Ergebnis in den Seitentitel */
    const q = new URLSearchParams(location.search);
    const dev = ['test', 'ship', 'mods', 'co', 'eq', 'wcool', 'credits', 'selftest'].some(function (k) { return q.get(k) !== null; });
    if (!dev) { if (q.get('view')) SP.ui.show(q.get('view')); return; }
    SP.persist = function () { return true; };
    const s = SP.save;
    const key = function (t) { const p = t.split(':'); return SP.MODULES[p[0]] ? SP.key(p[0], Math.max(1, +p[1] || 1)) : null; };

    if (q.get('selftest')) { document.title = 'SELFTEST ' + selftest(); return; }
    if (q.get('credits')) s.credits = +q.get('credits');
    if (q.get('ship') && SP.SHIPS[q.get('ship')]) {
      if (!s.ships[q.get('ship')]) SP.newShip(q.get('ship'));
      s.ship = q.get('ship');
    }
    const ship = s.ships[s.ship];
    if (q.get('eq')) q.get('eq').split(',').forEach(function (t) {
      const p = t.split(':');
      if (SP.EQUIP[p[0]]) ship.eq[p[0]] = Math.min(SP.SHIPS[s.ship][SP.EQ_SLOT[p[0]]], +p[1] || 1);
    });
    if (q.get('wcool')) ship.wcool = ship.wcool.map(function () { return 1; });
    if (q.get('mods')) {
      const keys = q.get('mods').split(',').map(key).filter(Boolean);
      keys.forEach(function (k) { const p = SP.parseKey(k); SP.invAdd(p.id, p.lvl, 1); });
      for (let i = 0; i < SP.MAX_SLOTS; i++) s.slots[i] = keys[i] || null;
      SP.game.setTestMods(keys.map(function (k) { return SP.parseKey(k).id; }));
    }
    if (q.get('co') && key(q.get('co'))) {
      const p = SP.parseKey(key(q.get('co')));
      ship.eq.copilot = 1; SP.invAdd(p.id, p.lvl, 1); s.slots[SP.CO_SLOT] = SP.key(p.id, p.lvl);
    }
    SP.fixSlots();
    if (q.get('view')) SP.ui.show(q.get('view'));
    if (q.get('test') !== null) {
      const b = document.createElement('button');
      b.dataset.act = 'start'; b.dataset.arg = q.get('test'); b.hidden = true;
      document.body.appendChild(b); b.click(); b.remove();
      if (q.get('grant')) q.get('grant').split(',').forEach(function (t) { SP.game.grant(t); });
      if (q.get('sim')) window.addEventListener('load', function () {
        setTimeout(function () { document.title = 'SIM ' + JSON.stringify(SP.game.simulate(+q.get('sim'), +q.get('god') || 0)); }, 300);
      });
    }
  });

  /* Prüft Verschmelzen, Teilen, Fusion und Zerlegen an einem leeren Inventar. */
  function selftest() {
    const s = SP.save, fails = [];
    const ok = function (name, cond) { if (!cond) fails.push(name); };
    const n = function (k) { return SP.invCount(k); };
    s.inv = {}; s.slots = s.slots.map(function () { return null; });
    SP.invAdd('gewehr', 1, 8);
    ok('merge braucht 2', SP.merge('gewehr:1') && n('gewehr:1') === 6 && n('gewehr:2') === 1);
    SP.merge('gewehr:1'); SP.merge('gewehr:1'); SP.merge('gewehr:1');
    ok('4x Stufe 2', n('gewehr:2') === 4 && n('gewehr:1') === 0);
    SP.merge('gewehr:2'); SP.merge('gewehr:2'); SP.merge('gewehr:3');
    ok('8 Stufe-1 = 1 Stufe 4', n('gewehr:4') === 1 && Object.keys(s.inv).length === 1);
    ok('einzelne nicht verschmelzbar', !SP.merge('gewehr:4'));
    ok('teilen', SP.split('gewehr:4') && n('gewehr:3') === 2 && !n('gewehr:4'));
    ok('Stufe 1 nicht teilbar', !SP.split('gewehr:1'));
    SP.invAdd('laser', 3, 1); SP.invAdd('blase', 3, 1); SP.invAdd('streu', 3, 1); SP.invAdd('laser', 1, 1);
    ok('Fusion nur bei gleicher Stufe', SP.fuseLevel('rail') === 3 && SP.fuseLevel('photon') === 3);
    ok('Fusion verbraucht Zutaten', SP.fuse('photon', 3) && n('photon:3') === 1 && !n('laser:3') && !n('blase:3'));
    ok('Dreifach-Fusion', SP.fuseLevel('photonenfaecher') === 3 && SP.fuse('photonenfaecher', 3) && n('photonenfaecher:3') === 1 && !n('photon:3') && !n('streu:3'));
    s.slots[0] = 'photonenfaecher:3';
    ok('zerlegen Dreifach', SP.unfuse('photonenfaecher:3') && !n('photonenfaecher:3') && s.slots[0] === null);
    const parts = Object.keys(s.inv).filter(function (k) { return /:3$/.test(k) && k.indexOf('gewehr') < 0; });
    ok('Zerlegen ergibt 2 Teile Stufe 3', parts.length === 2);
    const w1 = SP.buildWeapon('gewehr:1'), w3 = SP.buildWeapon('gewehr:3');
    ok('Stufe erhöht Schaden', Math.abs(w3.dmg / w1.dmg - SP.LVL_DMG * SP.LVL_DMG) < 1e-9);
    s.inv = { 'kanone:1': 1 }; s.slots[0] = 'kanone:1'; s.slots[1] = 'kanone:1'; SP.fixSlots();
    ok('nicht mehr ausrüsten als vorhanden', s.slots[0] === 'kanone:1' && s.slots[1] === null);
    const base = SP.shipStats('vanguard');
    s.ships.vanguard.eq.boost = 1; s.ships.vanguard.eq.gen = 1; s.ships.vanguard.eq.armor = 1;
    const up = SP.shipStats('vanguard');
    ok('Zusatzgeräte wirken', up.speed > base.speed && up.energyGen === base.energyGen * 2 && up.hull > base.hull);
    return fails.length ? 'FEHLER: ' + fails.join(' | ') : 'OK (15 Prüfungen)';
  }
})();
