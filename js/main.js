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
         ?eq=boost:2,gen:1  Zusatzgeräte einbauen     ?wcool=2  alle Waffenkühler (Stufe)   ?eqlvl=3  Stufe aller Zusatzgeräte
         ?credits=9999      ?view=werkstatt   ?grant=wing,cool   ?sim=60&god=1 (Zeitraffer)
         ?selftest=1        prüft die Inventar-Regeln und schreibt das Ergebnis in den Seitentitel
         ?audiotest=1       prüft den Ton (jeder Klang einmal, alle Musikstimmungen, Ansturm) und schreibt das Ergebnis in den Seitentitel;
                            mit Ton zugleich ein Vorhörlauf. Zusammen mit ?test=… hängt es nach knapp einer Sekunde (?audiotest=4000: nach 4 s) die Ton-Zähler an den Seitentitel. */
    const q = new URLSearchParams(location.search);
    const dev = ['test', 'ship', 'mods', 'co', 'eq', 'eqlvl', 'wcool', 'ups', 'credits', 'selftest', 'audiotest'].some(function (k) { return q.get(k) !== null; });
    if (!dev) { if (q.get('view')) SP.ui.show(q.get('view')); return; }
    SP.persist = function () { return true; };
    const s = SP.save;
    const key = function (t) { const p = t.split(':'), q2 = SP.parseKey(p[0] + ':' + (p[1] || 1) + ':' + (p[2] || 0) + ':' + (p[3] || 0)); return q2 ? SP.key(q2.id, q2.lvl, q2.rate, q2.crit) : null; };

    if (q.get('selftest')) { document.title = 'SELFTEST ' + selftest(); return; }
    if (q.get('audiotest') && q.get('test') === null) { audiotest(); return; }
    if (q.get('credits')) s.credits = +q.get('credits');
    if (q.get('ups')) { s.ups.rate = +q.get('ups'); s.ups.crit = +q.get('ups'); }
    if (q.get('sel')) window.setTimeout(function () { const b = document.querySelector('[data-act="' + (q.get('sel').charAt(0) === 'u' ? 'selU' : 'selW') + '"][data-arg="' + q.get('sel').slice(2) + '"]'); if (b) b.click(); }, 0);
    if (q.get('ship') && SP.SHIPS[q.get('ship')]) {
      if (!s.ships[q.get('ship')]) SP.newShip(q.get('ship'));
      s.ship = q.get('ship');
    }
    const ship = s.ships[s.ship];
    if (q.get('eq')) q.get('eq').split(',').forEach(function (t) {
      const p = t.split(':');
      if (SP.EQUIP[p[0]]) ship.eq[p[0]] = Math.min(SP.SHIPS[s.ship][SP.EQ_SLOT[p[0]]], +p[1] || 1);
    });
    if (q.get('wcool')) ship.wcool = ship.wcool.map(function () { return Math.min(SP.EQ_MAX_LVL, +q.get('wcool') || 1); });
    if (q.get('eqlvl')) SP.EQ_KINDS.forEach(function (k) { ship.eqLvl[k] = [+q.get('eqlvl'), +q.get('eqlvl')]; });
    if (q.get('mods')) {
      const keys = q.get('mods').split(',').map(key).filter(Boolean);
      keys.forEach(function (k) { const p = SP.parseKey(k); SP.invAdd(p.id, p.lvl, 1, p.rate, p.crit); });
      for (let i = 0; i < SP.MAX_SLOTS; i++) s.slots[i] = keys[i] || null;
      SP.game.setTestMods(keys.map(function (k) { return SP.parseKey(k).id; }));
      if (keys[0]) { SP.game.testUp('rate', SP.parseKey(keys[0]).rate); SP.game.testUp('crit', SP.parseKey(keys[0]).crit); }
    }
    if (q.get('co') && key(q.get('co'))) {
      const p = SP.parseKey(key(q.get('co')));
      ship.eq.copilot = 1; s.slots[SP.CO_SLOT] = SP.invAdd(p.id, p.lvl, 1, p.rate, p.crit);
    }
    SP.fixSlots();
    if (q.get('view')) SP.ui.show(q.get('view'));
    if (q.get('test') !== null) {
      const b = document.createElement('button');
      b.dataset.act = 'start'; b.dataset.arg = q.get('test'); b.hidden = true;
      document.body.appendChild(b); b.click(); b.remove();
      if (q.get('grant')) q.get('grant').split(',').forEach(function (t) { SP.game.grant(t); });
      if (q.get('audiotest')) window.addEventListener('load', function () { setTimeout(function () { document.title += ' AUDIO ' + JSON.stringify(SP.audio.stats()); }, +q.get('audiotest') > 1 ? +q.get('audiotest') : 900); });
      if (q.get('sim')) window.addEventListener('load', function () {
        setTimeout(function () { document.title = 'SIM ' + JSON.stringify(SP.game.simulate(+q.get('sim'), +q.get('god') || 0)); }, 300);
      });
    }
  });

  /* Tonprüfung: Menüaktionen lösen Klänge aus, die Lautstärke landet im Spielstand; den Rest prüft SP.audio.selftest. */
  function audiotest() {
    const s = SP.save, fails = [], by = function (n) { return SP.audio.stats().by[n] || 0; };
    const click = function (act, arg) { const b = document.createElement('button'); b.dataset.act = act; b.dataset.arg = arg; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); };
    const expect = function (name, snd, fn) { const n = by(snd); fn(); if (by(snd) <= n) fails.push(name); };
    s.credits = 0; expect('Fehlerklang', 'error', function () { click('buyW', 'kanone'); });
    s.credits = 9999; expect('Kaufklang', 'buy', function () { click('buyW', 'kanone'); });
    expect('Klick', 'click', function () { click('nav', 'spielstand'); });
    SP.invAdd('gewehr', 1, 2); expect('Verschmelzen', 'merge', function () { click('merge', 'gewehr:1'); });
    click('vol', 'fx:3'); click('vol', 'music:0');
    if (s.volFx !== 3 || s.volMu !== 0 || SP.audio.getVolume('fx') !== 3) fails.push('Lautstärke speichern');
    const old = JSON.parse(SP.exportSave()); delete old.volFx; old.volMu = 'x';
    if (!SP.importSave(JSON.stringify(old)) || SP.save.volFx !== 2 || SP.save.volMu !== 2) fails.push('alter Spielstand');
    SP.audio.selftest(function (res) { document.title = 'AUDIOTEST ' + (fails.length ? 'FEHLER Menü: ' + fails.join(' | ') + ' ' : '') + res; });
    /* Edge ohne Fenster wartet nur, solange etwas geladen wird: kleine Abrufe halten die Seite offen, bis die Klänge durchgerechnet sind. */
    let n = 0;
    (function hold() { if (document.title.indexOf('"render"') < 0 && n++ < 3000 && window.fetch) fetch('index.html?' + n).then(hold, function () {}); })();
  }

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
    s.ships.vanguard.attrs.shield = SP.ATTR_PTS; s.ships.vanguard.eq.shield = 0;
    const sh = function () { return SP.shipStats('vanguard').shield / SP.SHIPS.vanguard.shield; };
    const s0 = sh(); s.ships.vanguard.eq.shield = 1; const s1 = sh() / 1.5; s.ships.vanguard.eqLvl.shield[0] = 2; const s2 = sh() / 1.5;
    const near = function (a, b) { return Math.abs(a - b) < 1e-9; };
    ok('Gerätestufe verstärkt Attribut', near(s0, 1.08) && near(s1, 1.12) && near(s2, 1.16));
    ok('Waffenkühler-Stufen', near(SP.wcoolCut(0), 0) && near(SP.wcoolCut(1), 0.4) && near(SP.wcoolCut(4), 0.7));
    /* Waffen-Upgrades */
    s.inv = { 'gewehr:1': 2, 'laser:1': 1 }; s.ups = { rate: 3, crit: 1 }; s.slots = s.slots.map(function () { return null; }); s.slots[0] = 'gewehr:1';
    const k1 = SP.applyUp('gewehr:1', 'rate');
    ok('Upgrade trifft freies Exemplar', k1 === 'gewehr:1:1:0' && n('gewehr:1') === 1 && n(k1) === 1 && s.slots[0] === 'gewehr:1' && s.ups.rate === 2);
    const k2 = SP.applyUp('gewehr:1', 'crit', 0);
    ok('Upgrade auf Platz', k2 === 'gewehr:1:0:1' && s.slots[0] === k2 && s.ups.crit === 0 && !SP.applyUp(k2, 'crit'));
    const wa = SP.buildWeapon('gewehr:1'), wb = SP.buildWeapon('gewehr:1:2:0'), wc = SP.buildWeapon('streu:1'), wp = SP.buildWeapon('pistole:1');
    ok('Feuerrate erhöht Hitze', near(wb.rate / wa.rate, 1.3) && near(wb.heat / wa.heat, 1.3));
    ok('Mehrfachschuss vervielfacht Hitze', wc.count === 3 && near(wc.heat, wp.heat * 3) && near(wc.heatShot, wp.heatShot));
    ok('Krit je Waffe', near(SP.buildWeapon(k2).crit - wa.crit, 0.05));
    ok('Verschmelzen gibt Upgrades zurück', SP.merge(k1, k2) === 'gewehr:2' && s.ups.rate === 3 && s.ups.crit === 1 && s.slots[0] === null && Object.keys(s.inv).length === 2);
    SP.invAdd('laser', 2, 1, 2, 0);
    ok('Fusion aus bestimmten Exemplaren', SP.fusionOf('laser', 'gewehr') === 'rail' && SP.fuse('rail', 2, 'gewehr:2', 'laser:2:2:0') === 'rail:2' && s.ups.rate === 5);
    ok('Ausbauen', SP.applyUp('rail:2', 'rate') === 'rail:2:1:0' && SP.removeUp('rail:2:1:0', 'rate') === 'rail:2' && s.ups.rate === 5);
    return fails.length ? 'FEHLER: ' + fails.join(' | ') : 'OK (25 Prüfungen)';
  }
})();
