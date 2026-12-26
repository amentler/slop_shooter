/* Start. */
(function () {
  'use strict';
  const SP = window.SP;
  window.addEventListener('error', function (e) {
    const d = document.getElementById('err');
    if (d) { d.style.display = 'block'; d.textContent = 'Error: ' + e.message + ' (' + String(e.filename).split('/').pop() + ':' + e.lineno + ')'; }
  });
  window.addEventListener('DOMContentLoaded', function () {
    SP.load(); SP.gfx.quality.neu();
    SP.game.init();
    SP.ui.init();
    SP.syncDev();   // Entwicklermodus aus dem geladenen Spielstand (js/dev.js)

    /* Entwicklerhilfe über die Adresszeile. Sobald einer dieser Parameter gesetzt ist, wird NICHT gespeichert.
         ?test=0            Mission 1 direkt starten, auch mit Kennung: ?test=herzwerk (?test=test = Testgelände)
         ?ship=aegis        Schiff wählen (wird bei Bedarf angelegt)
         ?mods=laser,streu:2  Waffen ins Inventar legen und ausrüsten (":2" = Stufe; im Testgelände gilt die Stufe der ersten Waffe für alle).
                            Belegt wird in der Reihenfolge SP.mountOrder: die erste Waffe sitzt in der Hauptfassung, Heck und Seite
                            kommen zuletzt. Eine aufladende Waffe, die so in einer leichten Fassung landet, zieht in die nächste freie um.
         ?ships=aegis,corsair  weitere Schiffe in den Besitz legen (für die Schiffsleiste der Werkstatt, ?schiffe=1 in js/dev.js)
         ?co=photon         Waffe des Co-Piloten (baut den Sitz ein)
         ?eq=boost:2,gen:1  Geräte je Art einbauen (SP.devFit)     ?wcool=2  alle Waffenkühler (Stufe)   ?eqlvl=3  Stufe der Geräte aus ?eq=
         ?wing=2            so viele Wingmen gehören dem Spieler
         ?gear=kapgen:2,schub  Geräte ins Lager legen (":2" = Stufe)
         ?credits=9999      ?view=werkstatt   ?grant=wing,cool   ?sim=60&god=1 (Zeitraffer)
         ?ups=5             legt je 5 Feuerrate- und Krit-Upgrades ins Inventar (noch auf keiner Waffe)
         ?sel=w|laser:1     wählt in der Werkstatt aus, als wäre es angetippt: w|<Waffe> = Kachel im Inventar,
                            s|<Platz> = Waffe in diesem Platz (0 = Platz 1, 7 = Co-Pilot), u|rate bzw. u|crit = Upgrade,
                            f|shield|0 = Fassung für ein Gerät, g|kapgen:1 = Gerät im Lager (beide mit ?tab=geraete), k|kapgen = Angebot.
                            Braucht ?view=werkstatt. Die Platznummer ist der Eintrag der Liste save.slots, nicht die Nummer der
                            Fassung am Schiff (Eintrag 0 = Hauptfassung, siehe SP.mountOrder).
         ?tab=haendler      öffnet in der Werkstatt den Reiter lager | werkbank | buch | haendler; dazu ?bank=, ?recipes=, ?dev=, ?build= (js/dev.js; schaltet das Speichern nicht ab)
         ?feld=0            Zeitraffer in der Feldgröße des Fensters statt in der festen (520 × 900) – für Bilder im Handyformat
         ?seed=7            fester Zufall für ?test=…: Math.random wird unmittelbar vor dem Missionsstart durch einen festen
                            Zufallsgenerator (SP.rng) ersetzt. Der Zeitraffer (?sim=…) wird direkt nach dem Start gerechnet, ohne
                            ein Bild in Echtzeit davor; mit gleichem seed und gleicher Fenstergröße liefert er denselben Seitentitel.
         ?selftest=1        prüft die Inventar-Regeln und schreibt das Ergebnis samt Zahl der Prüfungen in den Seitentitel,
                            dahinter „· FP" und den Fingerabdruck der Waffen- und Schiffswerte (acht Hex-Zeichen)
                            ?selftest=nur:ansage nur dieser Block, ?selftest=ohne:ansage,welten,blatt alles andere (so teilt tools/pruefen.ps1 auf)
         ?audiotest=1       prüft den Ton (jeder Klang einmal, alle Musikstimmungen, Ansturm) und schreibt das Ergebnis in den Seitentitel;
                            mit Ton zugleich ein Vorhörlauf. Zusammen mit ?test=… hängt es nach knapp einer Sekunde (?audiotest=4000: nach 4 s) die Ton-Zähler an den Seitentitel.
         Effekte (nur mit ?test=…):
         ?fx=0|1|2          Qualitätsstufe der Effekte (0 niedrig, 2 hoch)      ?bloom=0  Bloom aus (wird nicht gespeichert)
         ?boom=3:0.12       nach dem Zeitraffer: zeigt den Effekt <art> im Alter von <sekunden> auf leerem Feld und hängt
                            „ FX {…}" (lebende Partikel, Spitze, verworfene) an den Seitentitel. Arten: 1 2 3 4 stufen boss rock
                            turret mine wing player burn burnkill hit crit rocket orb beam muenzen (SP.game.fxDemo)
         ?bench=600:8       nach dem Zeitraffer: rechnet und zeichnet 600 Bilder am Stück, dazu 8 Explosionen je Sekunde als
                            Ansturm, und hängt „ BENCH {…}" mit der Zeit je Bild in ms an den Seitentitel (SP.game.fxBench).
                            Ohne ?boom= und ?bench= bleibt der Seitentitel unverändert.
         ?fxsim=1           Zeitraffer mit Effekten über die ganze Laufzeit (sonst entstehen sie nur in den letzten 2,5 s);
                            der SIM-Titel muss derselbe bleiben wie ohne und wie mit jedem ?fx=. */

    const q = new URLSearchParams(location.search);
    const dev = ['test', 'ship', 'ships', 'mods', 'co', 'wing', 'gear', 'eq', 'eqlvl', 'wcool', 'ups', 'sel', 'credits', 'selftest', 'audiotest'].some(function (k) { return q.get(k) !== null; });
    if (!dev) {
      if (SP.refunded || SP.moved) SP.persist();   // Erstattung samt Merker sofort festhalten
      refundNote(); SP.on('save', refundNote);
    }
    if (!dev) { if (q.get('view')) SP.ui.show(q.get('view')); return; }
    SP.saveReadonly = true;
    const s = SP.save;
    const key = function (t) { const p = t.split(':'), q2 = SP.parseKey(p[0] + ':' + (p[1] || 1) + ':' + (p[2] || 0) + ':' + (p[3] || 0) + ':' + (p[4] || '') + ':' + (p[5] || '') + ':' + (p[6] || '')); return q2 ? SP.keyOf(q2) : null; };

    if (q.get('selftest')) { document.title = 'SELFTEST ' + selftest(q.get('selftest')) + ' · FP ' + fingerprint(); return; }
    if (q.get('audiotest') && q.get('test') === null) { audiotest(); return; }
    if (q.get('credits')) s.credits = +q.get('credits');
    if (q.get('wing')) s.wing = Math.min(SP.WING_MAX, +q.get('wing') || 0);
    if (q.get('ups')) { s.ups.rate = +q.get('ups'); s.ups.crit = +q.get('ups'); }
    if (q.get('sel')) window.setTimeout(function () { const b = document.querySelector('[data-act="' + ({ u: 'selU', s: 'selS', g: 'selG', f: 'selF', k: 'selK' }[q.get('sel').charAt(0)] || 'selW') + '"][data-arg="' + q.get('sel').slice(2) + '"]'); if (b) b.click(); }, 0);
    if (q.get('ship') && SP.has(SP.SHIPS, q.get('ship'))) {
      if (!s.ships[q.get('ship')]) SP.newShip(q.get('ship'));
      s.ship = q.get('ship');
    }
    if (q.get('ships')) q.get('ships').split(',').forEach(function (id) { if (SP.has(SP.SHIPS, id) && !s.ships[id]) SP.newShip(id); });
    const devEq = {};
    if (q.get('eq')) q.get('eq').split(',').forEach(function (t) {
      const p = t.split(':');
      if (SP.has(SP.EQUIP, p[0])) devEq[p[0]] = +p[1] || 1;
    });
    if (q.get('co')) devEq.copilot = 1;
    SP.devFit(s.ship, devEq, +q.get('eqlvl') || 1, q.get('wcool') ? Math.min(SP.EQ_MAX_LVL, +q.get('wcool') || 1) : undefined);
    if (q.get('gear')) q.get('gear').split(',').forEach(function (t) { const p = SP.parseGear(t.indexOf(':') < 0 ? t + ':1' : t); if (p) SP.gearAdd(p.id, p.lvl, 1, p.v); });
    if (q.get('mods')) {
      const keys = q.get('mods').split(',').map(SP.alsWaffe).map(key).filter(Boolean);
      keys.forEach(function (k) { const p = SP.parseKey(k); SP.invAdd(p.id, p.lvl, 1, p.rate, p.crit, p.soll, p.v, p.stell); });
      for (let i = 0; i < SP.MAX_SLOTS; i++) s.slots[i] = keys[i] || null;
      SP.game.setTestMods(keys.map(function (k) { return SP.parseKey(k).id; }));
      if (keys[0]) { SP.game.testLvl(SP.parseKey(keys[0]).lvl); SP.game.testUp('rate', SP.parseKey(keys[0]).rate); SP.game.testUp('crit', SP.parseKey(keys[0]).crit); }
    }
    if (q.get('co') && key(q.get('co'))) {
      const p = SP.parseKey(key(q.get('co')));
      s.slots[SP.CO_SLOT] = SP.invAdd(p.id, p.lvl, 1, p.rate, p.crit, p.soll, p.v, p.stell);
    }
    SP.fixSlots(); SP.fitSlots();
    if (q.get('view')) SP.ui.show(q.get('view'));
    if (q.get('test') !== null) {
      if (q.get('sim') && q.get('feld') !== '0') SP.gfx.fixed = [520, 900];   // Zeitraffer: Ergebnis unabhängig von der Fenstergröße
      if (q.get('seed') !== null) SP.rng = Math.random = mulberry32(+q.get('seed') || 0);
      if (q.get('fx') !== null) SP.game.fxQuality(+q.get('fx'));
      if (q.get('bloom') === '0') s.bloom = false;
      const b = document.createElement('button');
      b.dataset.act = 'start'; b.dataset.arg = SP.missionIdx(q.get('test')); b.hidden = true;
      document.body.appendChild(b); b.click(); b.remove();
      if (q.get('grant')) q.get('grant').split(',').forEach(function (t) { SP.game.grant(t); });
      if (q.get('audiotest')) window.addEventListener('load', function () { setTimeout(function () { document.title += ' AUDIO ' + JSON.stringify(SP.audio.stats()); }, +q.get('audiotest') > 1 ? +q.get('audiotest') : 900); });
      /* Zeitraffer sofort: zwischen Missionsstart und Simulation läuft kein Bild in Echtzeit, die Unverwundbarkeit gilt von Anfang an. */
      if (q.get('sim')) document.title = 'SIM ' + JSON.stringify(SP.game.simulate(+q.get('sim'), +q.get('god') || 0, q.get('fxsim') === '1'));
      if (q.get('bench')) { const b = q.get('bench').split(':'); document.title += ' BENCH ' + JSON.stringify(SP.game.fxBench(+b[0] || 300, +b[1] || 0)); }
      if (q.get('boom')) { const b = q.get('boom').split(':'); SP.game.fxDemo(b[0], +b[1] || 0); document.title += ' FX ' + JSON.stringify(SP.game.fxStats()); }
    }
  });

  /* Hinweis im Hauptmenü auf erstattete Geräte (js/model/refund.js), bis zum nächsten Start. */
  function refundNote() {
    const p = document.getElementById('menu-note'), t = [SP.refundText(), SP.movedText()].filter(Boolean).join(' ');
    p.textContent = t; p.hidden = !t;
  }

  /* Fester Zufallsgenerator (mulberry32) für ?seed=…: gleiche Zahl, gleiche Folge. */
  function mulberry32(a) {
    return function () {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* Fingerabdruck: Prüfsumme (FNV-1a, 32 Bit) über Waffenliste, Fusionswege, Waffenprofile, Schiffswerte und Attributpreise
     sowie Gegner, Bosse, Gelände-Regeln und Level als Ganzes, den Tempofaktor der Gegner und ihrer Geschosse, die kleinen Upgrades samt Obergrenzen, die Geräte (SP.ITEMS), die Regeln der Waffenplätze
     (SP.MOUNT) und die Plätze jedes Schiffs,
     berechnet an einem frischen Spielstand. Gleicher Fingerabdruck = diese Werte sind unverändert. Zahlen werden auf
     neun Nachkommastellen gerundet. */
  function fingerprint() {
    SP.resetSave();
    const s = SP.save, ids = Object.keys(SP.MODULES), shipIds = Object.keys(SP.SHIPS);
    const F = ['key', 'name', 'form', 'color', 'c2', 'c3', 'rb', 'dmg', 'rate', 'count', 'crit', 'arc', 'jitter', 'speed', 'pierce', 'size', 'burn',
      'explode', 'range', 'width', 'wave', 'rocket', 'homing', 'aim', 'heatShot', 'heat', 'dps'];
    const profile = function (w) { return [F.map(function (f) { return w[f] === undefined ? null : w[f]; }), Object.keys(w.tg)]; };
    shipIds.forEach(function (id) { if (!s.ships[id]) SP.newShip(id); });
    const cor = SP.shipStats('corsair');
    const weapons = ids.map(function (id) {
      const d = SP.MODULES[id];
      return [id, d.name, d.desc, d.from || null, d.price === undefined ? null : d.price, d.unlock === undefined ? null : d.unlock,
        SP.fusionRoutes(id), profile(SP.buildWeapon(id + ':1')), profile(SP.buildWeapon(id + ':3:2:1', cor))];
    });
    const plain = shipIds.map(function (id) { return [id, SP.shipStats(id)]; });
    const full = shipIds.map(function (id) {   // je ein Zusatzgerät jeder Art, die das Schiff aufnehmen kann, Stufe 2, vier Punkte je Attribut
      const ship = s.ships[id];
      const one = {}; SP.EQ_KINDS.forEach(function (k) { one[k] = 1; }); SP.devFit(id, one, 2);
      SP.ATTRS.forEach(function (a) { ship.attrs[a.id] = 4; });
      return [id, SP.shipStats(id)];
    });
    const costs = []; for (let i = 0; i < 11; i++) costs.push(SP.attrCost(i));
    /* Die Stufe einer Mission zählt nur mit, wenn sie von ihrem Platz abweicht (js/data/stufen.js) */
    const text = JSON.stringify([ids, weapons, plain, full, costs, SP.ENEMIES, SP.BOSSES, SP.TERRAIN, SP.LEVELS, SP.ARMS, SP.ENEMY_SPEED, SP.ENEMY_SHOT_SPEED, SP.SMALL_DROP, SP.DROP_PTS, shipIds.map(function (id) { return [SP.attrMax(id), SP.attrMax(id, 'energy')]; }), SP.STREU, SP.AIM, SP.FORMER.lader, SP.IMPACT, SP.RAMM, SP.DEALER, SP.ITEMS, SP.MOUNT, shipIds.map(function (id) { return [SP.SHIPS[id].mounts, SP.SHIPS[id].co || null]; })], function (k, v) { if (k === 'stufe' && SP.LEVELS[v - 1] === this) return undefined; return typeof v === 'number' ? Math.round(v * 1e9) / 1e9 : v; });
    SP.resetSave();
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {   // je Zeichen zwei Bytes (UTF-16), niederwertiges zuerst
      const c = text.charCodeAt(i);
      h = Math.imul(h ^ (c & 255), 16777619);
      h = Math.imul(h ^ (c >>> 8), 16777619);
    }
    return ('0000000' + (h >>> 0).toString(16)).slice(-8);
  }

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

  /* Prüft Verschmelzen, Teilen, Fusion und Zerlegen an einem leeren Inventar, dazu Waffenplätze, Upgrades,
     kostenlose Fusion, die Handlungen (SP.act), das Attribut Wendigkeit (auch im Flug) und das Laden fremder oder unlesbarer
     Daten. Die Zahl der Prüfungen wird mitgezählt. */
  function selftest(teil) {
    let s = SP.save, count = 0;
    const LOHN = SP.FIND_LOHN; SP.FIND_LOHN = 0;   // Entdeckerlohn aus, damit die Preisprüfungen glatt rechnen; geprüft wird er in js/tests/etappen.js
    const fails = [];
    const ok = function (name, cond) { count++; if (!cond) fails.push(name); };
    /* Teilläufe: „nur:a,b" rechnet nur die so benannten Blöcke aus js/tests, „ohne:a,b" alles andere; zusammen dieselben Prüfungen wie „1" */
    const wahl = /^(nur|ohne):(.+)$/.exec(teil || ''), namen = wahl ? wahl[2].split(',') : [];
    const near = function (a, b) { return Math.abs(a - b) < 1e-9; };
    const tap = function (q) { const b = document.querySelector(q), frei = !!b && !b.disabled; if (frei) b.click(); return frei; };   // vorher lesen: der Knopf bleibt beim Neuzeichnen stehen und kann danach gesperrt sein
    const ergebnis = function () { return fails.length ? 'FEHLER (' + fails.length + ' von ' + count + '): ' + fails.join(' | ') : 'OK (' + count + ' Prüfungen)'; };
    const bloecke = function () { (SP.selftests || []).forEach(function (t) {
      if (wahl && (namen.indexOf(t.name) >= 0) !== (wahl[1] === 'nur')) return; const alt = t.fassung && t.fassung !== fassung;
      if (alt) { SP.kampagneAufstellen(t.fassung); SP.resetSave(); }
      try { t({ ok: ok, near: near, tap: tap, lohn: LOHN }); } catch (e) { fails.push('Block ' + (t.name || '?') + ' abgebrochen: ' + e.message + ' ' + String(e.stack).split('\n').slice(1, 3).join(' ').replace(/https?:\S*\/js/g, 'js')); }
      if (alt) { SP.kampagneAufstellen(fassung); SP.resetSave(); }
    }); };
    /* Blöcke mit t.fassung = 1 und die Prüfungen in dieser Datei rechnen mit den zehn alten Missionen auf ihren alten Plätzen (es gibt sie weiter: Zusatzeinsätze, Endlosmodus, ältere
       Stände); alles andere läuft in der gültigen Fassung der Kampagne. */
    const fassung = SP.KAMPAGNE.aktiv;
    const fremd = namen.filter(function (x) { return !(SP.selftests || []).some(function (t) { return t.name === x; }); });
    if (fremd.length) return 'FEHLER: unbekannter Block ' + fremd.join(', ');
    if (wahl && wahl[1] === 'nur') { bloecke(); return ergebnis(); }
    if (fassung !== 1) { SP.kampagneAufstellen(1); SP.resetSave(); s = SP.save; }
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
    SP.invAdd('licht', 3, 1); SP.invAdd('blase', 3, 1); SP.invAdd('streu', 3, 1); SP.invAdd('licht', 1, 1);
    ok('Fusion nur bei gleicher Stufe', SP.fuseLevel('blase_gewehr') === 3 && SP.fuseLevel('photon') === 3);
    ok('Fusion verbraucht Zutaten', SP.fuse('photon', 3) && n('photon:3') === 1 && !n('licht:3') && !n('blase:3'));
    ok('Dreifach-Fusion', SP.fuseLevel('blase_licht_streu') === 3 && SP.fuse('blase_licht_streu', 3) && n('blase_licht_streu:3') === 1 && !n('photon:3') && !n('streu:3'));
    s.slots[0] = 'blase_licht_streu:3';
    ok('zerlegen Dreifach', SP.unfuse('blase_licht_streu:3') && !n('blase_licht_streu:3') && s.slots[0] === null);
    const parts = Object.keys(s.inv).filter(function (k) { return /:3$/.test(k) && k.indexOf('gewehr') < 0; });
    ok('Zerlegen ergibt 2 Teile Stufe 3', parts.length === 2);
    const w1 = SP.buildWeapon('blase_gewehr:1'), w3 = SP.buildWeapon('blase_gewehr:3');
    ok('Stufe erhöht Schaden', Math.abs(w3.dmg / w1.dmg - SP.LVL_DMG * SP.LVL_DMG) < 1e-9);
    s.inv = { 'blase:1': 1 }; s.slots[0] = 'blase:1'; s.slots[1] = 'blase:1'; SP.fixSlots();
    ok('nicht mehr ausrüsten als vorhanden', s.slots[0] === 'blase:1' && s.slots[1] === null);
    if (!s.ships.corsair) SP.newShip('corsair');
    const base = SP.shipStats('corsair');
    SP.devFit('corsair', { boost: 1, gen: 1, armor: 1 });
    const up = SP.shipStats('corsair');
    SP.devFit('corsair', { boost: 0, gen: 0, armor: 0 });
    ok('Zusatzgeräte wirken', up.speed > base.speed && up.energyGen === base.energyGen * 2 && up.hull > base.hull);
    s.ships.vanguard.attrs.shield = SP.ATTR_PTS;
    const sh = function (n, l) { SP.devFit('vanguard', { shield: n }, l); return SP.shipStats('vanguard').shield / (SP.SHIPS.vanguard.shield + (n ? SP.ITEMS.kapgen.x : 0)); };
    const s0 = sh(0), s1 = sh(1), s2 = sh(1, 2);
    ok('Gerätestufe verstärkt Attribut', near(s0, 1.08) && near(s1, 1 + 0.08 * (1 + SP.ITEMS.kapgen.y)) && near(s2, 1 + 0.08 * (1 + SP.ITEMS.kapgen.y + SP.ITEMS.kapgen.yl)));
    ok('Waffenkühler-Stufen', near(SP.wcoolCut(0), 0) && near(SP.wcoolCut(1), 0.4) && near(SP.wcoolCut(4), 0.7));
    /* Waffen-Upgrades */
    s.inv = { 'blase_gewehr:1': 2, 'laser:1': 1 }; s.ups = { rate: 3, crit: 1 }; s.slots = s.slots.map(function () { return null; }); s.slots[0] = 'blase_gewehr:1';
    const k1 = SP.applyUp('blase_gewehr:1', 'rate');
    ok('Upgrade trifft freies Exemplar', k1 === 'blase_gewehr:1:1:0' && n('blase_gewehr:1') === 1 && n(k1) === 1 && s.slots[0] === 'blase_gewehr:1' && s.ups.rate === 2);
    const k2 = SP.applyUp('blase_gewehr:1', 'crit', 0);
    ok('Upgrade auf Platz', k2 === 'blase_gewehr:1:0:1' && s.slots[0] === k2 && s.ups.crit === 0 && !SP.applyUp(k2, 'crit'));
    const wa = SP.buildWeapon('blase_gewehr:1'), wb = SP.buildWeapon('blase_gewehr:1:2:0'), wc = SP.buildWeapon('blase_streu:1'), wp = SP.buildWeapon('blase:1');
    ok('Feuerrate erhöht Hitze', near(wb.rate / wa.rate, 1.3) && near(wb.heat / wa.heat, 1.3 * SP.rateHeat(2)));
    ok('Mehrfachschuss vervielfacht Hitze', wc.count === 3 && near(wc.heat, wc.heatShot * wc.rate * 3) && near(wc.heatShot, SP.HEAT.orb * SP.MODULES.blase_streu.m.heat));
    /* S: Streulauf – je Stufe zwei Geschosse mehr, ohne Grenze; Dauerschaden wächst wie bei jeder Waffe, Hitze je Salve mit der Schusszahl */
    const bw = function (id, l) { return SP.buildWeapon(id + ':' + l); }, cnt = function (id, l) { return bw(id, l).count; };
    const SCS = ['blase_streu', 'blase_kanone_streu', 'strahl_licht_streu', 'strahl_licht_gewehr_streu', 'strahl_flamme_streu', 'blase_streu_drohne', 'blase_streu_welle_drohne', 'blase_flamme_streu_drohne'], LVS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    ok('S Streulauf: Stufe 1 = 3 Schüsse, je Stufe zwei mehr, Stufe 10 = 21; andere Waffen bleiben bei einem', LVS.every(function (l) { return cnt('blase_streu', l) === 1 + 2 * l; }) && cnt('blase', 5) === 1 && cnt('laser', 5) === 1);
    ok('S Fusionen mit Streulauf wachsen mit (auch Strahlen, Flammen, Vierer und Superwaffen)', SP.recipeList().concat(SCS).filter(function (id) { return SP.MODULES[id].from && SP.MODULES[id].from.indexOf('streu') >= 0; }).every(function (id) { return LVS.every(function (l) { return cnt(id, l) === cnt(id, 1) + 2 * (l - 1); }); }));
    ok('S Dauerschaden wächst wie bei jeder Waffe, der einzelne Schuss wird nie schwächer als auf Stufe 1', SCS.every(function (id) {
      return LVS.every(function (l) { const a = bw(id, 1), b = bw(id, l); return near(b.dps, a.dps * Math.pow(SP.LVL_DMG, l - 1)) && (b.form === 'flame' || b.rate <= SP.STREU.minRate + 1e-9 || b.dmg >= a.dmg * 0.9999) && b.arc <= SP.STREU.arcMax + 1e-9 && b.arc >= a.arc; });
    }));
    ok('S mit der Waffenstufe steigt die Hitze je Sekunde nur leicht, auch bei Streulauf und Superwaffen; die Feuerrate heizt stärker, als sie schießt', SP.weaponIds().every(function (id) { return bw(id, 10).heat <= bw(id, 1).heat * (1 + 9 * SP.HEAT_STUFE) + 1e-6; }) && LVS.every(function (n) { const a = SP.buildWeapon('blase:3:' + (n - 1) + ':0'), b = SP.buildWeapon('blase:3:' + n + ':0'); return b.heat / a.heat > (b.rate / a.rate) * 1.05; }) && near(bw('blase', 4).heat, bw('blase', 1).heat));
    ok('Krit je Waffe', near(SP.buildWeapon(k2).crit - wa.crit, SP.WUP.crit.per));
    ok('Verschmelzen gibt Upgrades zurück, Ergebnis übernimmt den Platz', SP.merge(k1, k2) === 'blase_gewehr:2' && s.ups.rate === 3 && s.ups.crit === 1 && s.slots[0] === 'blase_gewehr:2' && Object.keys(s.inv).length === 2);
    SP.invAdd('laser', 2, 1, 2, 0);
    ok('Fusion aus bestimmten Exemplaren', SP.fusionOf('laser', 'blase_gewehr') === 'rail' && SP.fuse('rail', 2, 'laser:2:2:0', 'blase_gewehr:2') === 'rail:2' && s.ups.rate === 5);
    ok('Ausbauen', SP.applyUp('rail:2', 'rate') === 'rail:2:1:0' && SP.removeUp('rail:2:1:0', 'rate') === 'rail:2' && s.ups.rate === 5);

    /* --- Hilfen für die folgenden Prüfungen --- */
    const CO = SP.CO_SLOT;
    const clear = function (inv, ship) { s.ship = ship || 'vanguard'; s.inv = inv; s.slots = s.slots.map(function () { return null; }); };
    const noDup = function () {   // kein Schlüssel hält mehr Plätze, als Exemplare im Inventar liegen
      const used = {};
      s.slots.forEach(function (k) { if (k) used[k] = (used[k] || 0) + 1; });
      return Object.keys(used).every(function (k) { return used[k] <= n(k); });
    };
    const press = function (act, arg) { const b = document.createElement('button'); b.dataset.act = act; b.dataset.arg = arg; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); };
    Object.keys(SP.SHIPS).forEach(function (id) {   // alle Schiffe anlegen, Co-Pilot-Sitz wo möglich
      if (!s.ships[id]) SP.newShip(id);
      SP.devFit(id, { copilot: 1 });
    });
    const withCo = Object.keys(SP.SHIPS).filter(function (id) { return SP.SHIPS[id].xCopilot > 0; });
    const noCo = Object.keys(SP.SHIPS).filter(function (id) { return !SP.SHIPS[id].xCopilot; });
    const wide = Object.keys(SP.SHIPS).sort(function (a, b) { return SP.SHIPS[b].slots - SP.SHIPS[a].slots; })[0];
    const narrowCo = withCo.filter(function (id) { return SP.SHIPS[id].slots < SP.SHIPS[wide].slots; })[0];

    /* F2: dieselbe Waffe nie in mehr Plätzen als Exemplare – auch über Schiffswechsel und Co-Pilot-Platz */
    ok('F2 Vorbedingung: Schiffe mit und ohne Co-Pilot-Sitz', withCo.length > 0 && noCo.length > 0 && !!narrowCo);
    clear({ 'laser:1': 1 }, withCo[0]);
    const a1 = SP.equipCo('laser:1'); s.ship = noCo[0];
    const a2 = SP.freeCount('laser:1') === 1 && SP.equip('laser:1', 0); s.ship = withCo[0];
    ok('F2 Co-Platz, dann anderes Schiff Platz 1', a1 && a2 && noDup() && s.slots[0] === 'laser:1' && s.slots[CO] === null && SP.freeCount('laser:1') === 0);
    clear({ 'laser:1': 1 }, wide);
    const last = SP.SHIPS[wide].slots - 1, b1 = SP.equip('laser:1', last); s.ship = narrowCo;
    const b2 = SP.equipCo('laser:1'); s.ship = wide;
    ok('F2 hoher Platz, dann anderes Schiff Co-Pilot', b1 && b2 && noDup() && s.slots[last] === null && s.slots[CO] === 'laser:1');
    s.ship = narrowCo;
    ok('F2 vergebenes Exemplar ist nicht frei', SP.freeCount('laser:1') === 0 && SP.equip('laser:1', 0) === false && s.slots[0] === null && SP.equipCo('laser:1') && noDup());
    clear({ 'laser:1': 1, 'blase:1': 2, 'blase_gewehr:1:1:0': 1 });
    const ids = Object.keys(SP.SHIPS), ks = ['laser:1', 'blase:1', 'blase_gewehr:1:1:0'];
    let seed = 7, dupAt = -1, low = false;
    const rnd = function (m) { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % m; };
    for (let i = 0; i < 400 && dupAt < 0; i++) {
      const what = rnd(4), k = ks[rnd(ks.length)];
      if (what === 0) s.ship = ids[rnd(ids.length)];
      else if (what === 1) SP.equipCo(k);
      else SP.equip(k, rnd(CO + 2) - 1);   // −1 = erster freier Platz, CO = Co-Pilot
      if (!noDup()) dupAt = i;
      ks.forEach(function (x) { if (SP.freeCount(x) < 0) low = true; });
    }
    ok('F2 400 Schritte aus Schiffswechsel, equip und equipCo', dupAt < 0 && !low);

    /* F5: Upgrades mit Platzangabe ändern genau diesen Platz, ohne Platzangabe das freie Exemplar */
    clear({ 'blase_gewehr:1': 2 }); s.ups = { rate: 1, crit: 0 }; s.slots[1] = 'blase_gewehr:1';
    ok('F5 einbauen mit Platz', SP.applyUp('blase_gewehr:1', 'rate', 1) === 'blase_gewehr:1:1:0' && s.slots[1] === 'blase_gewehr:1:1:0' && n('blase_gewehr:1') === 1 && n('blase_gewehr:1:1:0') === 1);
    clear({ 'blase_gewehr:1:1:0': 2 }); s.ups = { rate: 0, crit: 0 }; s.slots[1] = 'blase_gewehr:1:1:0';
    ok('F5 ausbauen mit Platz', SP.removeUp('blase_gewehr:1:1:0', 'rate', 1) === 'blase_gewehr:1' && s.slots[1] === 'blase_gewehr:1' && n('blase_gewehr:1:1:0') === 1 && s.ups.rate === 1);
    clear({ 'blase_gewehr:1:1:0': 2 }); s.ups = { rate: 0, crit: 0 }; s.slots[1] = 'blase_gewehr:1:1:0';
    ok('F5 ausbauen ohne Platz trifft das freie Exemplar', SP.removeUp('blase_gewehr:1:1:0', 'rate') === 'blase_gewehr:1' && s.slots[1] === 'blase_gewehr:1:1:0' && n('blase_gewehr:1') === 1);
    /* … und über die Oberfläche: Platz antippen, dann die Knöpfe im Detailfeld */
    clear({ 'blase_gewehr:1': 2 }); s.ups = { rate: 1, crit: 0 }; s.slots[0] = 'blase_gewehr:1'; s.credits = 0;
    SP.ui.show('werkstatt');
    const t1 = tap('.slot[data-act="selS"][data-arg="0"]') && tap('[data-act="upAdd"][data-arg="rate|blase_gewehr:1"]');
    ok('F5 Knopf „einbauen" trifft die Waffe im gewählten Platz', t1 && s.slots[0] === 'blase_gewehr:1:1:0' && n('blase_gewehr:1') === 1 && !!document.querySelector('.slot.sel[data-arg="0"]'));
    const t2 = tap('#ws-detail .raus') && s.slots[0] === null && tap('[data-act="upDel"][data-arg="rate|blase_gewehr:1:1:0"]');
    ok('F5 Symbol „Ausbauen" legt die Waffe ins Lager, dort geht ihr Upgrade heraus', t2 && n('blase_gewehr:1') === 2 && s.ups.rate === 1); s.slots[0] = 'blase_gewehr:1'; SP.ui.ws.select(null); SP.ui.render();
    const t3 = tap('.tile[data-act="selW"][data-arg="blase_gewehr:1"]') && tap('[data-act="upAdd"][data-arg="rate|blase_gewehr:1"]');
    ok('F5 über die Kachel gewählt: freies Exemplar', t3 && s.slots[0] === 'blase_gewehr:1' && n('blase_gewehr:1:1:0') === 1);

    /* F3: Co-Pilot-Waffe mit Bonus des Sitzes – in der Bewaffnung und in der Platz-Anzeige */
    clear({ 'blase:1': 2 }, withCo[0]); SP.devFit(withCo[0], { copilot: 1 }, SP.EQ_MAX_LVL); s.slots[0] = 'blase:1'; s.slots[CO] = 'blase:1';
    const cst = SP.shipStats(s.ship), lo = SP.shipLoadout(cst), plain = SP.buildWeapon('blase:1', cst).dps;
    ok('F3 Co-Waffe: DPS × Sitzbonus', cst.coDmg > 1 && lo.length === 2 && near(lo[0].dps, plain) && near(lo[1].dps, plain * cst.coDmg));
    SP.ui.render();
    const coBox = document.querySelector('.slot[data-drop="s|' + CO + '"]');
    ok('F3 Platz-Anzeige des Co-Piloten enthält den Bonus', !!coBox && Math.round(plain) !== Math.round(plain * cst.coDmg) && coBox.textContent.indexOf('DPS ' + Math.round(plain * cst.coDmg) + ' ') >= 0);
    SP.devFit(withCo[0], { copilot: 1 });
    SP.ui.show('menu');

    /* F6: das Ergebnis wandert in den frei gewordenen Platz */
    clear({ 'blase:1': 2 }); s.slots[1] = 'blase:1';
    ok('F6 Verschmelzen: Ergebnis im Platz', SP.merge('blase:1') === 'blase:2' && s.slots[1] === 'blase:2' && noDup());
    clear({ 'blase:1': 3 }); s.slots[1] = 'blase:1';
    ok('F6 Verschmelzen nimmt zuerst freie Exemplare', SP.merge('blase:1') === 'blase:2' && s.slots[1] === 'blase:1' && n('blase:1') === 1 && s.slots.indexOf('blase:2') < 0);
    clear({ 'blase:1': 2 }); s.slots[0] = 'blase:1'; s.slots[1] = 'blase:1';
    ok('F6 Verschmelzen zweier ausgerüsteter', SP.merge('blase:1') === 'blase:2' && s.slots[0] === 'blase:2' && s.slots[1] === null && noDup());
    clear({ 'blase:2:1:1': 1 }); s.ups = { rate: 0, crit: 0 }; s.slots[2] = 'blase:2:1:1';
    ok('F6 Teilen: ein Teil im Platz', SP.split('blase:2:1:1') && s.slots[2] === 'blase:1' && n('blase:1') === 2 && s.ups.rate === 1 && s.ups.crit === 1 && noDup());
    clear({ 'laser:1': 1, 'gewehr:1': 1 }); s.slots[2] = 'laser:1';
    ok('F6 Fusion: Ergebnis im Platz', SP.fuse('rail', 1) === 'rail:1' && s.slots[2] === 'rail:1' && Object.keys(s.inv).length === 1);
    clear({ 'laser:1': 1, 'gewehr:1': 1 }, withCo[0]); s.slots[CO] = 'gewehr:1';
    ok('F6 Fusion aus dem Co-Platz', SP.fuse('rail', 1, 'laser:1', 'gewehr:1') === 'rail:1' && s.slots[CO] === 'rail:1');

    /* V4: Fusion kostet nichts – Geld kosten nur die Basiswaffen */
    const realFuse = SP.fuse;
    SP.learn('rail'); SP.learn('strahl_licht_gewehr_streu');   // das Rezeptbuch baut nur Bekanntes
    clear({ 'laser:1': 1, 'gewehr:1': 1 }); s.credits = 1000;
    SP.fuse = function () { return false; };
    SP.act.fuse('rail');
    SP.fuse = realFuse;
    ok('V4 gescheiterte Fusion ändert nichts', s.credits === 1000 && n('laser:1') === 1 && n('gewehr:1') === 1);
    s.credits = 0; SP.act.fuse('rail');
    ok('V4 Fusion gelingt ohne Credits', s.credits === 0 && n('rail:1') === 1 && !n('laser:1') && !n('gewehr:1'));
    clear({ 'laser:1': 1, 'gewehr:1': 1, 'streu:1': 1 }); s.credits = 1000; SP.act.fuse('rail'); SP.act.fuse('strahl_licht_gewehr_streu');
    ok('V4 Zweier- und Dreifach-Fusion lassen die Credits unverändert', s.credits === 1000 && n('strahl_licht_gewehr_streu:1') === 1 && !n('rail:1') && SP.FUSE_FEE === undefined);

    /* H: Handlungen (SP.act) – prüfen, ändern, speichern, melden; scheitert eine Handlung, bleibt der Spielstand, wie er war */
    const act = SP.act, snap = function () { return JSON.stringify(SP.save); }, V = s.ships.vanguard;
    let saves = 0, was = '', r = null;
    SP.on('save', function () { saves++; });
    clear({ 'blase:1': 1 }); s.completed = {}; s.credits = 0; was = snap();
    r = act.buyWeapon('kanone');
    ok('H Kauf ohne Credits ändert nichts und meldet credits', !r.ok && r.why === 'credits' && snap() === was && saves === 0);
    s.credits = 9000; r = act.buyWeapon('kanone');
    ok('H Kauf zieht genau den Preis ab und meldet save', r.ok && r.cost === SP.MODULES.kanone.price && r.key === 'kanone:1' && s.credits === 9000 - r.cost && n('kanone:1') === 1 && saves === 1);
    ok('H gesperrte Waffe, Fusion und Unbekanntes sind nicht kaufbar', act.buyWeapon('strahl').why === 'locked' && act.buyWeapon('rail').why === 'none' && act.buyWeapon('toString').why === 'none' && s.credits === 9000 - r.cost);
    delete s.ships.phantom; s.credits = SP.SHIPS.phantom.price - 1; was = snap();
    const h1 = act.buyShip('phantom'), h2 = snap() === was;
    s.credits++; r = act.buyShip('phantom');
    ok('H Schiff kaufen und wählen', h1.why === 'credits' && h2 && r.ok && s.credits === 0 && s.ship === 'phantom' && !!s.ships.phantom && act.buyShip('phantom').why === 'max' &&
      act.selectShip('vanguard').ok && s.ship === 'vanguard' && act.selectShip('nix').why === 'locked');
    V.attrs.hull = 0; SP.devFit('vanguard', { boost: 0, shield: 0 }, 1, 0); s.gear = {}; was = snap();
    const h3 = [act.buyAttr('hull'), act.buyItem('schub', 0), act.buyItem('wkuehler', 0)].every(function (x) { return x.why === 'credits'; }) && snap() === was;
    s.credits = SP.attrCost(0) + SP.ITEMS.schub.price[0] + SP.itemUpCost('schub', 1) + SP.WCOOL.price + SP.wcoolUpCost(1);
    const h4 = act.buyAttr('hull').ok && act.buyItem('schub', 0).slot === 0 && act.upItem('schub:1', 0).lvl === 2 && act.buyItem('wkuehler', 0).ok && act.upItem('wkuehler:1', 0).lvl === 2;
    ok('H Attribut, Zusatzgerät und Waffenkühler: ohne Credits nichts, sonst genau der Preis', h3 && h4 && s.credits === 0 && V.attrs.hull === SP.ATTR_PTS && V.fit.boost[0] === 'schub:2' && SP.wcoolOf('vanguard')[0] === 2);
    V.attrs.hull = SP.ATTR_MAX * SP.ATTR_PTS; s.credits = 999999;
    ok('H voll ausgebaut meldet max bzw. full', act.buyAttr('hull').why === 'max' && act.buyItem('schub', 1).why === 'full' && act.buyItem('panzer', 0).why === 'full' && act.fitItem('schub:2').why === 'full' && act.upItem('schub:2', 1).why === 'none' && s.credits === 999999);
    V.attrs.hull = 0; SP.devFit('vanguard', { boost: 0 }, 1, 0);
    clear({ 'laser:1': 1, 'blase:1': 1 });
    const h5 = act.equip('laser:1', 0).ok && act.equip('blase:1').ok && s.slots[1] === 'blase:1' && act.swapSlots(0, 1).ok && s.slots[0] === 'blase:1' && s.slots[1] === 'laser:1';
    ok('H Plätze belegen, tauschen, leeren', h5 && act.unequip(1).ok && s.slots[1] === null && act.unequip(1).why === 'none' && act.equip('gewehr:1').why === 'none' && noDup());
    clear({ 'gewehr:1': 2, 'laser:1': 1 }); s.ups = { rate: 1, crit: 0 };
    const h6 = act.merge('gewehr:1').key === 'gewehr:2' && act.merge('gewehr:2').why === 'none' && act.split('laser:1').why === 'level' && act.split('gewehr:2').key === 'gewehr:1' && n('gewehr:1') === 2;
    const h7 = act.applyUp('laser:1', 'rate').key === 'laser:1:1:0' && act.applyUp('laser:1:1:0', 'crit').why === 'none' && act.removeUp('laser:1:1:0', 'rate').key === 'laser:1' && s.ups.rate === 1;
    ok('H Verschmelzen, Teilen, Upgrades', h6 && h7);
    clear({ 'strahl:1': 2, 'gewehr:1': 1, 'streu:2': 1 }); s.credits = 0;
    r = act.fusePair('strahl:1', 'gewehr:1');
    ok('H Fusion ist kostenlos und ohne Credits möglich; falsches Paar und falsche Stufe werden gemeldet', r.ok && r.key === 'strahl_gewehr:1' && r.cost === undefined && s.credits === 0 &&
      act.fusePair('strahl_gewehr:1', 'strahl:1').why === 'nofusion' && act.fusePair('strahl_gewehr:1', 'streu:2').why === 'level' && act.fuse('blase').why === 'nofusion' && act.fuse('blase_kanone_gewehr').why === 'none' &&
      act.unfuse('strahl_gewehr:1').ok && n('strahl:1') === 2 && n('gewehr:1') === 1 && act.unfuse('strahl:1').why === 'none');
    act.setVolume('fx', 3); act.setVolume('music', 0);
    const h8 = s.volFx === 3 && s.volMu === 0;
    act.setVolume('fx', 'x'); act.setBloom(false);
    ok('H setVolume und setBloom landen im Spielstand', h8 && s.volFx === 2 && s.bloom === false && act.setBloom(true).ok && s.bloom === true);
    ok('H setGrafik kennt auto, hoch, spar', act.setGrafik('spar').ok && s.grafik === 'spar' && act.setGrafik('x').ok && s.grafik === 'auto');
    clear({}); s.ups = { rate: 0, crit: 0 }; s.wing = SP.WING_MAX - 1; V.attrs.speed = 0;
    r = act.collectWeapon('blase', 2);
    ok('H eingesammelte Waffe, Upgrade, Attribut, Wingman', r.key === 'blase:2' && r.equipped && s.slots[0] === 'blase:2' && act.collectUp('rate').ok && s.ups.rate === 1 && act.collectUp('nix').why === 'none' &&
      act.collectAttr('vanguard', 'speed').ok && V.attrs.speed === SP.DROP_PTS && act.collectWing().ok && s.wing === SP.WING_MAX && act.collectWing().why === 'max');
    s.unlocked = 1; s.completed = {}; s.credits = 10;
    const h9 = act.missionEnd({ idx: 0, win: false, credits: 5 }).bonus === 0 && s.credits === 15 && s.unlocked === 1 && !s.completed[SP.LEVELS[0].id];
    r = act.missionEnd({ idx: 0, win: true, credits: 5 });
    ok('H missionEnd: Credits bleiben immer, ein Sieg schaltet frei', h9 && r.reward === SP.LEVELS[0].reward && r.bonus === r.reward + r.first && s.credits === 20 + r.bonus && s.unlocked === 2 && s.completed[SP.LEVELS[0].id] === true);
    /* E: Wirtschaft (WIRTSCHAFT.md W1) – Erstbonus, Preise, Zahlenformat, Münzen; die Umrechnung alter Spielstände folgt bei A2 */
    const L0 = SP.LEVELS[0], e1 = r.first === L0.first && r.total === 5 + L0.reward + L0.first;
    s.credits = 0; r = act.missionEnd({ idx: 0, win: true, credits: 5 });
    const e2 = r.first === 0 && r.bonus === L0.reward && s.credits === 5 + L0.reward;
    s.credits = 0; const e3 = act.missionEnd({ idx: 1, win: false, credits: 7 }), e4 = act.missionEnd({ idx: 1, win: true, credits: 7 }), e5 = act.missionEnd({ idx: 1, win: true, credits: 7 });
    ok('E Erstbonus nur beim ersten Abschluss einer Mission, eine Niederlage verbraucht ihn nicht', e1 && e2 && e3.first === 0 && e3.bonus === 0 && e4.first === SP.LEVELS[1].first && e5.first === 0 &&
      s.credits === 21 + 2 * SP.LEVELS[1].reward + SP.LEVELS[1].first && act.missionEnd({ idx: 'test', win: true, credits: 3 }).bonus === 0);
    const LV = SP.LEVELS, col = function (f) { return LV.map(function (l) { return l[f]; }).join(); };
    ok('E Missionen: Prämie, Erstbonus und Boss-Credits nach GELDKURVE.md', col('reward') === '9000,9500,17000,30000,50000,85000,80000,132000,218000,360000' && col('first') === '2500,2500,4500,7500,12500,21000,100000,165000,273000,450000' &&
      LV.map(function (l) { return SP.BOSSES[l.boss].credits; }).join() === '2700,4500,7200,12150,20250,33300,60000,99000,164000,270000' && LV.every(function (l) { return l.creditMul >= 10; }));
    const eBase = Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from; }), attrSum = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (l) { return SP.attrCost(l); }).reduce(function (a, b) { return a + b; }, 0);
    ok('E Preise: Waffen, Schiffe, Attribute', eBase.map(function (id) { return SP.MODULES[id].price; }).sort(function (a, b) { return a - b; }).join() === '500,500,500,500,500,1200,1200,1200,1500,1500,1500,1500,1500,2000,2000' &&
      SP.SHIPS.vanguard.price === 0 && SP.SHIPS.phantom.price === 25000 && SP.SHIPS.corsair.price === 180000 && SP.SHIPS.aegis.price === 900000 && SP.attrCost(0) === 500 && SP.attrCost(9) === 60000 && attrSum === 143600);
    const EQP = SP.EQUIP, ups = function (k, i) { return [1, 2, 3].map(function (l) { return SP.eqUpCost(k, i, l); }).join(); };
    ok('E Preise: Geräte (zweiter Platz doppelt), Aufwertung ×1,7 je Stufe gerundet, Waffenkühler', SP.EQ_KINDS.map(function (k) { return EQP[k].price.join('/'); }).join() === '2500/5000,3000/6000,2500/5000,3000/6000,3000/6000,4000,2000,15000' &&
      ups('shield', 0) === '3000,5100,8700' && ups('shield', 1) === '6000,10000,17000' && ups('copilot', 0) === '15000,26000,43000' && SP.WCOOL.price === 2000 && [1, 2, 3].map(SP.wcoolUpCost).join() === '2000,3400,5800' &&
      [9949, 9950, 99400, 99600, 999999, 1230000].map(SP.roundPrice).join() === '9900,10000,99000,100000,1000000,1250000');
    const fmt = SP.util.fmt, NB = ',';
    ok('E Zahlenformat: Tausender mit schmalem Leerzeichen, ab 1 Mio kurz oder ausgeschrieben', fmt(0) === '0' && fmt(999) === '999' && fmt(1000) === '1' + NB + '000' && fmt(12450) === '12' + NB + '450' && fmt(999999) === '999' + NB + '999' &&
      fmt(1000000) === '1.00M' && fmt(1234567) === '1.23M' && fmt(1999999) === '1.99M' && fmt(12345678) === '12.34M' && fmt(1234567, true) === '1' + NB + '234' + NB + '567' &&
      fmt(-5000) === '\u22125' + NB + '000' && fmt(12.9) === '12' && fmt('x') === '0');
    ok('E Münzen: sechs Aussehen nach Wert', SP.COINS.kinds.length === 6 && [0, 5, 99, 100, 499, 500, 2499, 2500, 9999, 10000, 99999, 100000, 5e6].map(SP.coinKind).join('') === '0001122334455');
    const coinTest = function (idx, type) {   // Abschuss in einer echten Mission: Zahl, Wert und Aussehen der gefallenen Objekte
      s.ship = 'vanguard'; SP.game.start(idx);
      const D = SP.game.dev(), e = type ? D.spawnEnemy(type, 200, 200) : (SP.game.sys.spawnBoss(), D.S.boss);
      SP.game.sys.kill(e);
      const cs = D.S.coins.filter(function (m) { return m.x === e.x; }), o = { n: cs.length, sum: cs.reduce(function (a, m) { return a + m.v; }, 0), vs: cs.map(function (m) { return m.v; }),
        ok: cs.every(function (m) { return m.v > 0 && m.v % SP.COINS.round === 0 && m.k === SP.coinKind(m.v); }) };
      SP.game.stop();
      return o;
    };
    const cD = coinTest(0, 'drone'), cP = coinTest(0, 'panzer'), cM = coinTest(1, 'minenleger'), cB = coinTest(3, 'brutschiff'), cG = coinTest(0, null), cE = coinTest(5, null), mul = function (i, t) { return Math.round(SP.ENEMIES[t].credits * LV[i].creditMul / 5) * 5; };
    ok('E Münzen im Flug: 1 Objekt für kleine, 2 für mittlere, 3–5 für dicke Gegner; Summe = Wert des Abschusses', cD.ok && cP.ok && cM.ok && cB.ok && cD.n === 1 && cM.n === 2 && cP.n === 3 && cB.n === 5 &&
      cD.sum === mul(0, 'drone') && cP.sum === mul(0, 'panzer') && cM.sum === mul(1, 'minenleger') && cB.sum === mul(3, 'brutschiff') && Math.max.apply(null, cP.vs) - Math.min.apply(null, cP.vs) < 15);
    ok('E Boss: fester Betrag ohne Missionsfaktor, 14 Objekte, eines davon das Hauptstück', cG.ok && cE.ok && cG.n === SP.COINS.boss && cE.n === SP.COINS.boss && cG.sum === SP.BOSSES.goliath.credits && cE.sum === SP.BOSSES.erebos.credits &&
      cG.vs[0] === SP.BOSSES.goliath.credits / 2 && SP.coinKind(cE.vs[0]) === 4 && SP.coinKind(cE.vs[5]) === 2);
    ok('H jede gelungene Handlung meldet save', saves > 20 && SP.saveReadonly === true);

    /* W: Wendigkeit – Attribut wie die anderen; verkürzt Beschleunigungs- und Bremszeit, ohne dass das Schiff je zurückgezogen wird */
    clear({ 'blase:1': 1 }); s.slots[0] = 'blase:1';
    const P = s.ships.phantom, agi = function (id) { return SP.shipStats(id || 'vanguard').agility; }, flach = function (b, r) { return b * (1 + r * SP.FLACH.agile / (SP.FLACH.agile + r)); };
    V.attrs.agile = 0; const g0 = agi(); V.attrs.agile = SP.ATTR_PTS; const g1 = agi(); V.attrs.agile = SP.ATTR_MAX * SP.ATTR_PTS; const g10 = agi();
    ok('W Wendigkeit wächst je Punkt', near(g0, 1.3) && near(g1, flach(1.3, 0.15)) && near(g10, flach(1.3, 1.5)) && g10 > g1 && near(agi('aegis'), 1) && SP.ATTRS.some(function (a) { return a.id === 'agile'; }) && SP.PICKUPS.agile.attr === 'agile');
    P.attrs.agile = SP.ATTR_PTS; P.attrs.speed = SP.ATTR_PTS; SP.devFit('phantom', { boost: 2 }, { boost: [1, 3] });
    const wm1 = SP.attrAmp('phantom', 'agile') === 1.5 && SP.attrAmp('phantom', 'speed') === 0.5 && near(agi('phantom'), flach(SP.SHIPS.phantom.agile, (SP.SHIPS.phantom.agile + SP.ITEMS.manoever.x) * (1 + 0.15 * 2.5) / SP.SHIPS.phantom.agile - 1));
    P.attrs.agile = SP.ATTR_MAX * SP.ATTR_PTS; SP.devFit('phantom', { boost: 2 }, { boost: [1, SP.EQ_MAX_LVL] });
    ok('W Manöverdüse verstärkt Wendigkeit (Schubdüse das Tempo), Zuwachs flacht ab, höchstens + 180 %', wm1 && agi('phantom') > 2.2 && agi('phantom') < SP.SHIPS.phantom.agile * (1 + SP.FLACH.agile));
    { P.attrs.speed = SP.ATTR_PTS; const sp = SP.shipStats('phantom').speed, q = SP.attrSchritt('phantom', 'speed'); P.attrs.speed = 2 * SP.ATTR_PTS; const s2 = SP.shipStats('phantom').speed; P.attrs.speed = SP.attrMax('phantom') * SP.ATTR_PTS; const sv = SP.shipStats('phantom').speed;
      ok('W Tempo wächst mit jeder Stufe, voll ausgebaut um höchstens 60 %; die Anzeige nennt den echten Zuwachs', near(q[0], sp) && near(q[1], s2) && s2 > sp && sv > s2 && sv <= SP.SHIPS.phantom.speed * 1.6 && SP.attrSchritt('phantom', 'hull') === null); }
    P.attrs.agile = 0; P.attrs.speed = 0; SP.devFit('phantom', { boost: 0 });
    s.credits = SP.attrCost(0); V.attrs.agile = 0;
    ok('W Wendigkeit kaufen und einsammeln', act.buyAttr('agile').ok && V.attrs.agile === SP.ATTR_PTS && s.credits === 0 && act.collectAttr('vanguard', 'agile').ok && V.attrs.agile === SP.ATTR_PTS + SP.DROP_PTS);
    /* Flug: 120 Einheiten nach rechts ziehen – mit Wendigkeit früher am Ziel, nie über das Ziel hinaus, nie rückwärts */
    const flight = function (pts) {
      V.attrs.agile = pts; s.ship = 'vanguard'; SP.game.start('test');
      const D = SP.game.dev(), p = D.S.p, x0 = p.x, goal = x0 + 120;
      let t90 = 0, bad = false;
      p.keyMode = false; p.tx = goal; p.ty = p.y;
      for (let i = 0; i < 90; i++) { const x = p.x; D.update(1 / 60); if (p.x > goal + 0.01 || p.vx < -0.01) bad = true; if (!t90 && p.x >= x0 + 108) t90 = (i + (x0 + 108 - x) / (p.x - x)) / 60 * 1000; }   // ms, zwischen den Bildern gemittelt
      SP.game.stop();
      return { t: t90, bad: bad, a: D.S.st.agility };
    };
    /* Finger: n Bilder ziehen, zurückgelegter Weg; kleine Wege dürfen die Grenze SP.ZIEHEN nie spüren, weite schon */
    const zug = function (weg, n, z) {
      const alt = SP.ZIEHEN; SP.ZIEHEN = z; V.attrs.agile = 0; s.ship = 'vanguard'; SP.game.start('test'); const D = SP.game.dev(), p = D.S.p; p.x = 60; p.keyMode = false; let v = 0;
      for (let i = 0; i < n; i++) { p.tx = 60 + weg; p.ty = p.y; D.update(1 / 60); v = Math.max(v, p.vx); }
      const r = { x: p.x - 60, v: v / D.S.st.speed }; SP.game.stop(); SP.ZIEHEN = alt; return r;
    };
    ok('W Finger: kleine Wege sind mit und ohne Grenze gleich schnell, weite höchstens SP.ZIEHEN-mal so schnell wie das Schiff', near(zug(28, 6, SP.ZIEHEN).x, zug(28, 6, 99).x) && zug(28, 20, SP.ZIEHEN).x > 25.2 && zug(350, 30, SP.ZIEHEN).v <= SP.ZIEHEN + 1e-9 && zug(350, 30, SP.ZIEHEN).v > SP.ZIEHEN * 0.9 && zug(350, 10, SP.ZIEHEN).x < zug(350, 10, 99).x);
    { const alt = SP.SCHADEN_NORMAL, D = (SP.game.start(0), SP.game.dev()), nimmt = function (idx, was) { D.S.stufe = idx + 1; const e = D.spawnEnemy('panzer', 200, 200) || D.S.enemies[D.S.enemies.length - 1]; e.hp = e.maxhp = 1e4; if (was) e[was] = true; SP.game.sys.damage(e, 100); const r = 1e4 - e.hp; e.dead = true; return r; };
      const vor = alt.every(function (x) { return x > 0; }) && alt.length === SP.STUFE_MAX; SP.SCHADEN_NORMAL = [1, 1.5]; const n0 = nimmt(0), n1 = nimmt(1), b1 = nimmt(1, 'boss'), w1 = nimmt(1, 'guard'); D.S.stufe = 1; SP.SCHADEN_NORMAL = alt; SP.game.stop();
      ok('W Schaden an normalen Gegnern: Faktor der Mission, nicht für Bosse und Wächter', vor && near(n0, 100) && near(n1, 150) && near(b1, 100) && near(w1, 100)); }
    const f0 = flight(0), f30 = flight(SP.ATTR_MAX * SP.ATTR_PTS);
    V.attrs.agile = 0;
    ok('W Flug: wendiger heißt deutlich früher am Ziel, ohne Überschießen (' + Math.round(f0.t) + ' → ' + Math.round(f30.t) + ' ms)', f0.t > 0 && f30.t > 0 && f0.t - f30.t >= 40 && !f0.bad && !f30.bad && near(f30.a, flach(1.3, 1.5)));
    const oldSave = JSON.parse(SP.exportSave()); delete oldSave.ships.vanguard.attrs.agile; oldSave.ships.vanguard.attrs.hull = 6;
    ok('W alter Spielstand ohne Wendigkeit lädt mit 0 Punkten', SP.importSave(JSON.stringify(oldSave)) && SP.save.ships.vanguard.attrs.agile === 0 && SP.save.ships.vanguard.attrs.hull === 6);
    s = SP.save;

    /* Z: Scharfschützengewehr – zielt beim Abfeuern auf den nächsten Gegner im Umkreis SP.AIM.radius, sonst geradeaus; das Geschoss lenkt nicht */
    const snipe = function (ids, ex, ey, steps) {   // Gegner relativ zur Mündung setzen, einmal feuern: Flugrichtung des Geschosses
      SP.game.setTestMods(ids); SP.game.testLvl(1); s.ship = 'vanguard'; SP.game.start('test');
      const D = SP.game.dev(), p = D.S.p, w = D.S.weapons[0];
      D.S.enemies.length = 0; D.S.pb.length = 0;
      if (ex !== null) D.spawnEnemy('panzer', p.x + w.mx * SP.SIZE.ship + ex, p.y + w.my * SP.SIZE.ship + ey);
      let a;
      if (w.rail) { D.shoot(w); a = D.S.rails[0].a; }
      else if (w.form === 'beam') { D.update(1 / 60); a = D.S.beams.length ? D.S.beams[0].a : null; }
      else {
        D.shoot(w); const b = D.S.pb[D.S.pb.length - 1], a1 = Math.atan2(b.vy, b.vx);
        for (let i = 0; i < (steps || 0); i++) { if (D.S.enemies[0]) D.S.enemies[0].x += 4; D.S.weapons.forEach(function (x) { x.on = false; }); D.update(1 / 60); }
        a = Math.abs(Math.atan2(b.vy, b.vx) - a1) < 1e-9 ? a1 : null;   // null = das Geschoss hat gelenkt
      }
      const r = { a: a, w: w }; SP.game.stop(); SP.game.setTestMods([]);
      return r;
    };
    const zUp = -Math.PI / 2, ang = function (x, y) { return Math.atan2(y, x); }, close = function (a, b) { return a !== null && Math.abs(a - b) < 0.02; };
    const z1 = snipe(['blase_gewehr'], 70, -120, 12), z2 = snipe(['blase_gewehr'], 100, -400), z3 = snipe(['blase_gewehr'], null), z4 = snipe(['blase_gewehr'], -60, 80), z9 = snipe(['blase_gewehr'], 150, -80);
    ok('Z Sniper zielt beim Abfeuern auf den nächsten Gegner im Zielkegel, auch weit oben, und fliegt dann gerade', z1.w.aimR === SP.AIM.radius && !z1.w.homing && !z1.w.aim && close(z1.a, ang(70, -120)) && close(z2.a, ang(100, -400)) && z1.w.mx === SP.SHIPS.vanguard.mounts[0].x && z1.w.my === SP.SHIPS.vanguard.mounts[0].y);
    ok('Z außerhalb des Zielkegels (seitlich, hinter der Mündung) und ohne Gegner geht der Schuss geradeaus', close(z3.a, zUp) && close(z4.a, zUp) && close(z9.a, zUp) && SP.AIM.cone === 50);
    const z5 = snipe(['rail'], 80, -140), z6 = snipe(['blase_kanone_gewehr'], -60, -120), z7 = snipe(['blase'], 70, -120), z8 = snipe(['blase_gewehr_welle'], 0, -50);
    ok('Z Waffen mit Sniper zielen, andere Waffen nicht', close(z5.a, ang(80, -140)) && Math.abs(z6.a - ang(-60, -120)) < 0.06 && close(z7.a, zUp) && !z7.w.aimR &&
      z8.w.aimR === SP.AIM.radius && SP.buildWeapon('strahl_licht_gewehr_streu:1').aimR === SP.AIM.radius && !SP.buildWeapon('blase_streu:1').aimR && !SP.buildWeapon('strahl_licht_drohne:1').aimR);

    /* K: Cannon (Kennung lader) – die Waffe lädt auf und wird von Hand ausgelöst */
    const M = SP.MODULES, fo = SP.fusionOf, bwp = function (id, l) { return SP.buildWeapon(id + ':' + (l || 1)); };
    const zwei = Object.keys(M).filter(function (id) { const d = M[id]; return d.from && d.from.length === 2 && ['lader', 'mini'].indexOf(d.zusatz[0]) < 0; });
    ok('K Cannon lädt jeden Kern und jede Waffe aus zwei Teilen auf', M.lader.name === 'Cannon' && M.kanone.name === 'Rapid Fire' && SP.BAU.kerne.every(function (b) { const id = fo(b, 'lader'); return id && M[id].m.charge && M[id].from.length === 2; }) &&
      zwei.every(function (id) { const s3 = fo(id, 'lader'); return s3 && M[s3].m.charge && M[s3].from.length === 3; }) &&
      fo('lader', 'blase') === 'blase_lader' && fo('lader', 'lader') === null && M.blase_lader.name === 'Orb Cannon' && M.strahl_licht_lader.name === 'Super Laser' && fo('explosiv', 'lader') === 'blase_flamme_lader' && fo('strahl_licht_lader', 'blase') === 'blase_licht_lader');
    const nova = bwp('blase_streu_lader'), hail = bwp('blase_kanone_lader'), lk = bwp('strahl_licht_lader'), fs = bwp('strahl_flamme_lader'), ps = bwp('blase_gewehr_lader');
    ok('K Form der Entladung folgt der Waffe: Rundum-Salve, Geschosshagel, Strahl, Feuerstoß, Einzelschuss', nova.count === 24 && nova.arc > 6 && hail.salvo === 12 && hail.count === 1 && lk.form === 'beam' && near(lk.burst, 1) && lk.pierce === 99 &&
      fs.form === 'flame' && fs.salvo === 8 && ps.count === 1 && ps.salvo === 1 && ps.aimR === SP.AIM.radius && ps.pierce >= 4 && bwp('blase_drohne_lader').homing && bwp('blase_welle_lader').wave > 0);
    const L = SP.FORMER.lader;
    ok('K Ladezeit wächst mit der Stärke, in festen Grenzen', zwei.every(function (b) { const u = bwp(fo(b, 'lader')), t = 1 / u.rate; return t >= L.timeMin - 1e-9 && t <= L.timeMax + 1e-9 && u.charge; }) && 1 / nova.rate > 1 / bwp('blase_lader').rate);
    const q1 = bwp('blase_lader', 1), q5 = bwp('blase_lader', 5), q9 = bwp('blase_lader', 9), n5 = bwp('blase_streu_lader', 5), n9 = bwp('blase_streu_lader', 9), b9 = bwp('strahl_licht_lader', 9);
    ok('K Superwaffen wachsen mit der Stufe in der Art: Ausbaustufen ab 4 und ab 7', q1.tier === 1 && q5.tier === 2 && q9.tier === 3 && q5.explode > q1.explode && q9.explode > q5.explode && q9.size > q5.size && q5.size > q1.size &&
      q1.after === 0 && q5.after === 0 && q9.after === L.tiers[1].after && q9.burn > 0 && n5.count > nova.count && n9.count > n5.count && b9.burst > lk.burst && 1 / q9.rate > 1 / q5.rate && 1 / q5.rate > 1 / q1.rate &&
      near(n5.dps, nova.dps * Math.pow(SP.LVL_DMG, 4)) && near(n9.dps, nova.dps * Math.pow(SP.LVL_DMG, 8)) && q9.heat > q5.heat && q5.heat > q1.heat && bwp('laser', 9).tier === 1 && !bwp('laser', 9).after);
    clear({ 'lader:1': 1, 'blase:1': 1, 'licht:1': 1, 'streu:1': 1 }); s.credits = 0;
    r = act.fusePair('lader:1', 'blase:1');
    const kf = r.ok && r.key === 'blase_lader:1' && act.fusePair('lader:1', 'streu:1').ok === false && act.fusePair('blase_lader:1', 'streu:1').key === 'blase_streu_lader:1' && act.unfuse('blase_streu_lader:1').ok;
    ok('K Werkstatt: Kanone fusioniert, die Superwaffe lässt sich weiter fusionieren, zerlegen und verschmelzen', kf && n('blase_streu:1') === 1 && n('lader:1') === 1 && act.merge('lader:1').why === 'none' && s.credits === 0);
    const kw = bwp('blase_lader'), kp = bwp('blase'), kl = SP.loadout(['blase_lader:1', 'blase:1'])[0];
    ok('K Kanone: ein schwerer Schuss, sehr langsam, beginnt ungeladen', kw.charge && !kp.charge && kw.dmg > 2 * kp.dmg && kw.rate <= 0.5 && near(kl.fireT, 1 / kw.rate));
    /* Flug: laden, warten auf den Knopf, auslösen; zu frühes Drücken feuert nicht */
    const kfly = function (id, steps, press, noEnemy) {   // press = Bild, in dem der Knopf gedrückt wird (0 = nie)
      SP.game.setTestMods([id]); SP.game.testLvl(1); s.ship = 'vanguard'; SP.game.start('test');
      const D = SP.game.dev(); let shots = 0, beamT = 0, heat0 = 0;
      for (let i = 1; i <= steps; i++) {
        if (noEnemy) D.S.enemies.length = 0;
        if (i === press) { heat0 = D.S.p.heat; SP.game.toggleWeapon(0); }
        const b0 = D.S.pb.length; D.update(1 / 60); if (D.S.pb.length > b0) shots += D.S.pb.length - b0; if (D.S.beams.length) beamT += 1 / 60;
      }
      const w = D.S.weapons[0], o = { shots: shots, beamT: beamT, ready: !!w.ready, k: 1 - w.fireT * w.rate, heat: D.S.p.heat, heat0: heat0, w: w }; SP.game.stop(); SP.game.setTestMods([]);
      return o;
    };
    const kc1 = kfly('blase_lader', 120, 60), kc2 = kfly('blase_lader', 240, 0), kc3 = kfly('blase_lader', 240, 200), kc4 = kfly('strahl_licht_lader', 460, 360, true), kc5 = kfly('blase_streu_lader', 500, 420, true), kc6 = kfly('blase_kanone_lader', 460, 360, true);
    ok('K Flug: lädt auf und wartet; zu frühes Drücken feuert nicht, volles Drücken feuert einmal', kc1.shots === 0 && !kc1.ready && kc1.k > 0.7 && kc2.shots === 0 && kc2.ready && near(kc2.k, 1) && kc3.shots === 1 && !kc3.ready && kc3.k < 0.4);
    ok('K Flug: Laserkanone entlädt sich als kurzer Strahl, Nova-Salve rundum, Geschosshagel als Salve', Math.abs(kc4.beamT - kc4.w.burst) < 0.04 && kc5.shots === 24 && kc6.shots === 12 && kc2.heat === 0);
    ok('K ohne Schiffsfähigkeit: Vanguard hat keine Nova-Salve mehr, die anderen Schiffe behalten ihre', SP.SHIPS.vanguard.skill === null && SP.shipStats('vanguard').cd === 0 && ['aegis', 'phantom', 'corsair'].every(function (id) { return SP.SHIPS[id].skill && SP.SHIPS[id].skill.id !== 'nova'; }));
    /* Knöpfe: je Waffe ein runder Knopf; normale Waffe an/aus, aufladende zeigt den Ladestand; kein Skill-Knopf ohne Fähigkeit */
    if (!s.ships.falke) SP.newShip('falke');
    SP.game.setTestMods(['blase', 'blase_lader', 'laser']); s.ship = 'falke'; SP.game.start('test');
    const kwb = document.getElementById('hud-weapons').children, DD = SP.game.dev();
    /* Knöpfe in Platzreihenfolge: die Energieblase (zuerst gewählt) sitzt in der Hauptfassung in der Mitte, die Kanone links davon */
    const kb1 = kwb.length === 3 && kwb[1].classList.contains('on') && !kwb[1].classList.contains('charge') && kwb[0].classList.contains('charge') && !!kwb[0].querySelector('canvas') &&
      DD.S.weapons.map(function (w) { return w.id; }).join() === 'blase_lader,blase,laser' && !!kwb[0].querySelector('i.dir');
    SP.game.toggleWeapon(1); SP.game.toggleWeapon(0);
    const kb2 = !DD.S.weapons[1].on && !document.getElementById('hud-weapons').children[1].classList.contains('on') && DD.S.weapons[2].on && DD.S.pb.length === 0;
    DD.S.p.ty = 99999; for (let i = 0; i < 90; i++) DD.update(1 / 60);
    const kb3 = DD.S.p.y <= DD.H() - DD.bot() + 0.01 && DD.bot() >= 28;
    SP.game.stop(); SP.game.setTestMods(['blase', 'blase_lader']); s.ship = 'vanguard'; SP.game.start('test');
    const kb4 = document.getElementById('hud-skill').style.display === 'none' && document.getElementById('hud-weapons').children.length === 2;
    SP.game.stop(); SP.game.setTestMods([]);
    ok('K Waffenknöpfe: an/aus, Ladeknopf, kein Skill-Knopf; das Schiff bleibt über dem Knopfstreifen', kb1 && kb2 && kb3 && kb4);
    /* D: Dock – Waffenplätze am Rumpf. Jedes Schiff hat so viele Plätze wie slots, genau eine Hauptfassung und Abstände, bei
       denen die Fassungen nicht übereinander liegen; mountOrder ordnet die gemeinsame Liste save.slots den Plätzen zu. */
    const shipIds = Object.keys(SP.SHIPS);
    ok('D jedes Schiff: mounts.length === slots, genau eine Hauptfassung, Abstände ≥ 7, Kanzel wo ein Co-Pilot-Sitz möglich ist', shipIds.every(function (id) {
      const d = SP.SHIPS[id], m = d.mounts;
      return Array.isArray(m) && m.length === d.slots && m.filter(function (x) { return x.haupt; }).length === 1 &&
        m.every(function (a, i) { return isFinite(a.x) && isFinite(a.y) && isFinite(a.dir) && m.every(function (b, j) { return j <= i || Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)) >= 7; }); }) &&
        (!d.xCopilot || (!!d.co && isFinite(d.co.x) && isFinite(d.co.y))) && (d.duesen || [[0, 10]]).every(function (z) { return isFinite(z[0]) && isFinite(z[1]); });
    }));
    ok('D mountOrder enthält jeden Platz genau einmal, die Hauptfassung zuerst, Heck zuletzt', shipIds.every(function (id) {
      const o = SP.mountOrder(id), d = SP.SHIPS[id];
      return o.length === d.slots && o.slice().sort(function (a, b) { return a - b; }).every(function (v, i) { return v === i; }) && d.mounts[o[0]].haupt === true;
    }) && SP.mountOrder('vanguard').join() === '0,1' && SP.mountOrder('corsair').join() === '1,0,3,2' && SP.mountOrder('aegis').join() === '2,1,3,0,4' && SP.mountOrder('phantom').join() === '0,2,1');
    ok('D Platzierung der Fassungen: endlicher Maßstab, keine Überdeckung, alles in der Bucht – für jedes Schiff in vier Buchtgrößen', shipIds.every(function (id) {
      return [[390, 320], [520, 342], [460, 660], [380, 300]].every(function (b) {
        const P = SP.ui.dock.plan(id, b[0], b[1], SP.SHIPS[id].xCopilot > 0), all = P.items.concat(P.co ? [P.co] : []);
        return P.s >= 3 && all.length === SP.SHIPS[id].slots + (P.co ? 1 : 0) && all.every(function (a, i) {
          return a.r >= (SP.SHIPS[id].mounts.length > 5 ? 22 : 24) && P.cx + a.x - a.r >= 0 && P.cx + a.x + a.r <= b[0] && P.cy + a.y - a.r >= 0 && P.cy + a.y + a.r <= b[1] &&
            all.every(function (c, j) { return j <= i || Math.sqrt((a.x - c.x) * (a.x - c.x) + (a.y - c.y) * (a.y - c.y)) >= a.r + c.r; });
        });
      });
    }));
    if (!s.ships.corsair) SP.newShip('corsair');
    clear({ 'blase:1': 1, 'laser:1': 1 }, 'corsair'); SP.devFit('corsair', { copilot: 1 }); s.gear = { 'copilot:1': 1 }; s.slots[0] = 'blase:1';
    SP.ui.show('werkstatt');
    const dq = function (q) { return document.querySelector(q); };
    const d1 = document.querySelectorAll('.dock-bay .sock').length === 5 && !!dq('.dock-bay canvas.dock-cv') && !!dq('.sock.main.full[data-drop="s|0"][data-m="1"]') && !dq('.sock.full:not(.main)') &&
      dq('#panel-title').textContent === 'Dock · Corsair' && !!dq('.dock-stats') && document.querySelectorAll('.dock-pane').length === 2;
    const d2 = tap('.tile[data-act="selW"][data-arg="laser:1"]') && !!dq('.dock-bay.arm') && tap('.sock[data-drop="s|3"]');
    ok('D Dock: Fassungen am Schiff, die erste Waffe sitzt in der Hauptfassung; Tipp auf Waffe, dann auf leere Fassung rüstet dort aus', d1 && d2 && s.slots[3] === 'laser:1' && !!dq('.sock.full.sel[data-drop="s|3"][data-m="2"]') && noDup());
    const d3 = tap('[data-act="clearSlot"][data-arg="3"]') && s.slots[3] === null && tap('#ws-detail [data-act="selNone"]') && tap('.sock[data-drop="s|2"]') && !!dq('.sock.sel[data-drop="s|2"]:not(.full)') && !!dq('#ws-detail [data-act="gearBuy"][data-arg="wkuehler|2"]');
    SP.ui.wsTab('haendler'); const d4 = tap('.dock-pane.p-haendler.on [data-act="pickBase"][data-arg="blase"]') && !!dq('.b-pick .peek') && !!dq('.b-pick [data-act="buyW"][data-arg="blase"]'); SP.ui.wsTab('lager');
    ok('D Dock ohne Ziehen: Ablegen im Detailblatt, leere Fassung wählen zeigt ihren Waffenkühler, Reiter Händler', d3 && d4 && !!dq('.dock-pane.p-lager.on .inv[data-drop="inv"]'));
    SP.ui.show('menu'); SP.devFit('corsair', { copilot: 1 }); s.ship = 'vanguard';

    /* M: Waffenplätze im Flug (WERKSTATT.md W2) – jede Waffe feuert von der Mündung ihres Platzes in dessen Richtung; Heck
       ×1,5; leichte Fassungen tragen keine aufladende Waffe; jedes Schiff merkt sich seine Belegung */
    {
    const MO = SP.SHIPS, rad = function (dir) { return (dir - 90) * Math.PI / 180; };
    ok('M loadout: je Platz endliche Mündung (mx, my) und Richtung dirA aus den Schiffsdaten, Liste von links nach rechts', shipIds.every(function (id) {
      clear({ 'blase:1': 5 }, id); for (let i = 0; i < MO[id].slots; i++) s.slots[i] = 'blase:1';
      const lo = SP.shipLoadout(SP.shipStats(id)), m = MO[id].mounts;
      return lo.length === m.length && lo.every(function (w, i) { return w.mi === i && w.mx === m[i].x && w.my === m[i].y && isFinite(w.dirA) && near(w.dirA, rad(m[i].dir)) && near(w.mf, SP.mountDmg(m[i])) && w.haupt === !!m[i].haupt; });
    }) && near(rad(0), -Math.PI / 2) && near(rad(180), Math.PI / 2));
    clear({ 'blase:1': 2, 'blase_streu_lader:1': 1 }, 'corsair'); s.slots[0] = 'blase:1'; s.slots[3] = 'blase:1';
    const hst = SP.shipStats('corsair'), hlo = SP.shipLoadout(hst), hp = SP.buildWeapon('blase:1', hst);
    s.slots[3] = 'blase_streu_lader:1'; const hnova = SP.shipLoadout(hst)[1];
    ok('M Heckstand der Corsair: feuert nach hinten, Schaden ×1,5 – nicht für die Rundum-Salve', hlo.length === 2 && hlo[0].art === 'bug' && near(hlo[0].mf, 1) && near(hlo[0].dps, hp.dps) && hlo[1].art === 'heck' && near(hlo[1].dirA, Math.PI / 2) &&
      near(hlo[1].mf, 1.5) && near(hlo[1].dps, hp.dps * 1.5) && near(hlo[1].dmg, hp.dmg * 1.5) && SP.MOUNT.dmg.heck === 1.5 && SP.MOUNT.dmg.seite === 1.5 && hnova.art === 'heck' && near(hnova.mf, 1) && hnova.arc > SP.MOUNT.rundum);
    const fleet = function (ship, ids) { SP.game.setTestMods(ids); SP.game.testLvl(1); s.ship = ship; SP.game.start('test'); const D = SP.game.dev(); D.S.enemies.length = 0; D.S.pb.length = 0; return D; };
    const land = function () { SP.game.stop(); SP.game.setTestMods([]); s.ship = 'vanguard'; };
    let FD = fleet('aegis', ['laser', 'laser', 'laser', 'laser', 'laser']); FD.update(1 / 60);
    const fb = FD.S.beams.slice(), fp = FD.S.p, am = MO.aegis.mounts;
    ok('M Flug Aegis: fünf Strahlen aus fünf Mündungen, die Ausleger 4° nach innen', fb.length === 5 && fb.every(function (b, i) { return near(b.x, fp.x + am[i].x * SP.SIZE.ship) && near(b.y, fp.y + am[i].y * SP.SIZE.ship) && near(b.a, rad(am[i].dir)); }) &&
      fb[0].a > fb[2].a && fb[4].a < fb[2].a && near(fb[2].a, -Math.PI / 2) && near(fb[0].a - fb[2].a, 4 * Math.PI / 180) && fb[0].x < fb[1].x && fb[3].x < fb[4].x);
    land();
    FD = fleet('corsair', ['blase', 'blase', 'blase', 'blase']);
    const cm = MO.corsair.mounts, cs = FD.S.weapons.map(function (w) { FD.shoot(w); const b = FD.S.pb[FD.S.pb.length - 1]; return { b: b, a: Math.atan2(b.vy, b.vx), w: w }; }), cp = FD.S.p;
    const cbtn = document.getElementById('hud-weapons').children;
    ok('M Flug Corsair: Geschosse starten an den Flügeln, am Bug und am Heck; der Heckstand feuert nach hinten mit ×1,5', cs.length === 4 && cs.every(function (x, i) { return near(x.b.x, cp.x + cm[i].x * SP.SIZE.ship) && near(x.b.y, cp.y + cm[i].y * SP.SIZE.ship) && Math.abs(x.a - rad(cm[i].dir)) < 0.15; }) &&
      cs[2].b.vy > 0 && cs[0].b.vy < 0 && cs[1].b.vy < 0 && cs[3].b.vy < 0 && near(cs[2].b.dmg, cs[1].b.dmg * 1.5) && near(cs[0].b.dmg, cs[1].b.dmg));
    ok('M Waffenknöpfe in Platzreihenfolge mit Richtungsmarke: Pfeil nach hinten beim Heckstand', cbtn.length === 4 && [0, 1, 3].every(function (i) { return cbtn[i].querySelector('i.dir').style.getPropertyValue('--a') === '0deg'; }) &&
      cbtn[2].querySelector('i.dir').style.getPropertyValue('--a') === '180deg' && /backward/.test(cbtn[2].title));
    land();
    const heckSnipe = function (ex, ey) {   // Scharfschützengewehr im Heckstand, Gegner relativ zu dessen Mündung
      const D = fleet('corsair', ['blase', 'blase', 'blase', 'blase_gewehr']), w = D.S.weapons[2], p = D.S.p;
      D.spawnEnemy('panzer', p.x + w.mx * SP.SIZE.ship + ex, p.y + w.my * SP.SIZE.ship + ey); D.shoot(w);
      const b = D.S.pb[D.S.pb.length - 1], r = { a: Math.atan2(b.vy, b.vx), w: w }; land();
      return r;
    };
    const hs1 = heckSnipe(20, 60), hs2 = heckSnipe(0, -100), hs3 = heckSnipe(80, 40);
    ok('M Scharfschützengewehr im Heckstand zielt nur im Kegel nach hinten, sonst gerade nach hinten', hs1.w.id === 'blase_gewehr' && hs1.w.art === 'heck' && close(hs1.a, ang(20, 60)) && close(hs2.a, Math.PI / 2) && close(hs3.a, Math.PI / 2));
    FD = fleet('aegis', ['blase', 'blase', 'blase', 'blase_lader', 'laser']);
    const lw = FD.S.weapons.filter(function (w) { return w.charge; })[0], ll = FD.S.weapons.filter(function (w) { return w.id === 'laser'; })[0];
    ok('M Testgelände: die Waffen verteilen sich auf die Plätze, die aufladende meidet die leichte Fassung', FD.S.weapons.length === 5 && !!lw && !am[lw.mi].leicht && FD.S.weapons.filter(function (w) { return w.mi === lw.mi; }).length === 2 && am[ll.mi].leicht === true);
    land();
    FD = fleet('vanguard', ['blase', 'blase', 'blase', 'blase', 'blase']);
    ok('M Testgelände: mehr Waffen als Plätze teilen sich Plätze, alle feuern von gültigen Mündungen', FD.S.weapons.length === 5 && FD.S.weapons.every(function (w) { return w.mi >= 0 && w.mi < 2 && isFinite(w.mx) && isFinite(w.dirA); }));
    land();
    /* R: Regelkorrekturen – Hitze im Phasenmodus, Rammen in der Unverwundbarkeit nach einem Treffer, Kanone von Anfang an */
    if (!s.ships.phantom) SP.newShip('phantom');
    const heatStep = function (skill) {
      const D = fleet('phantom', ['blase', 'laser']), p = D.S.p;
      p.heat = 60; p.skill = skill; p.skillT = 4; D.update(1 / 60);
      const h = p.heat - 60 + D.S.st.cool / 60; land();
      return h;
    };
    const hn = heatStep(null), hph = heatStep('phase');
    ok('R Phasenmodus: Feuerrate ×1,5 erzeugt ×1,5 Hitze', hn > 0 && near(hph, hn * 1.5));
    const ram = function (inv, hitT, boss) {   // ein Panzer (oder der Boss) auf dem Schiff; liefert, ob er zerstört wurde und wie viel das Schiff verlor (Regeln: js/tests/rammen.js)
      s.ship = 'vanguard'; SP.game.start(0);
      const D = SP.game.dev(), p = D.S.p, was0 = p.hull + p.shield;
      D.S.enemies.length = 0; p.inv = inv; p.hitT = hitT; if (boss) SP.game.sys.spawnBoss(); else D.spawnEnemy('panzer', p.x, p.y);
      const e = D.S.enemies[0]; e.x = p.x; e.y = p.y;
      D.update(1 / 60);
      const r = { dead: !!e.dead, lost: was0 - p.hull - p.shield }; land();
      return r;
    };
    const rm1 = ram(0, 0), rm2 = ram(0.35, 0.35), rm3 = ram(1, 0), rm4 = ram(0.35, 0.35, true);
    ok('R Zusammenstoß mit einem Panzer oder Boss kostet auch in den 0,35 s nach einem Treffer und zerstört ihn nicht; god=1 unberührt', !rm1.dead && rm1.lost > 0 && !rm2.dead && near(rm2.lost, rm1.lost) && !rm3.dead && near(rm3.lost, 0) && !rm4.dead && rm4.lost > rm1.lost);
    clear({ 'blase:1': 1 }); s.completed = {}; s.credits = SP.MODULES.lader.price;
    ok('R Kanone ist ohne abgeschlossene Mission kaufbar', SP.MODULES.lader.unlock === 0 && act.buyWeapon('lader').ok && n('lader:1') === 1 && s.credits === 0);
    /* R: Credits aus dem Flug bleiben bei Abbruch, Neustart und Verlassen der Seite, jeweils genau einmal */
    {
    const keepRo = SP.saveReadonly, keepPersist = SP.persist;
    let saves = 0;
    SP.persist = function () { saves++; return true; };   // der echte Speicher bleibt unberührt
    try {
      SP.saveReadonly = false; s.ship = 'vanguard'; s.completed = {}; s.credits = 100;
      const G = SP.game, S0 = function () { return G.dev().S; }, hide = function () { window.dispatchEvent(new Event('pagehide')); };
      G.start(0); S0().credits = 500; G.stop();
      const c1 = s.credits === 600 && saves === 1 && !s.completed[SP.LEVELS[0].id]; G.stop();
      G.start(0); S0().credits = 40; G.start(0);
      const c2 = s.credits === 640 && S0().credits === 0; G.stop();
      ok('R Abbruch und Neustart: eingesammelte Credits werden genau einmal gutgeschrieben, ohne Prämie', c1 && c2 && s.credits === 640);
      G.start(0); S0().credits = 30; saves = 0; hide(); hide();
      const c3 = s.credits === 670 && saves === 1;
      S0().credits = 50; Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; document.dispatchEvent(new Event('visibilitychange'));
      const c4 = s.credits === 690 && G.isPaused(); G.setPaused(false);
      S0().credits = 60; S0().over = 'lose'; S0().overT = 0; G.dev().update(1 / 60);
      const ende = 700 + Math.round(60 * SP.RUN.salvage[0] / SP.COINS.round) * SP.COINS.round, c5 = s.credits === ende && S0().ended;   // dazu die Bergung hide(); G.stop();
      ok('R Seite verlassen im Flug: sofort gesichert, Weiterspielen und Missionsende zählen nichts doppelt', c3 && c4 && c5 && s.credits === ende);
      G.start('test'); S0().credits = 9; hide(); G.stop();
      SP.saveReadonly = true; G.start(0); S0().credits = 9; hide(); G.stop();
      ok('R Testgelände und Entwicklerläufe schreiben nichts gut', s.credits === ende);
    } finally { SP.saveReadonly = keepRo; SP.persist = keepPersist; document.getElementById('overlay').className = ''; document.getElementById('overlay').innerHTML = ''; }
    }
    /* G: Gegner – der Tempofaktor wirkt auf jede Geschossquelle; jeder Abschuss hinterlässt etwas Erreichbares; kleine Upgrades */
    {
    const G = SP.game, keepRng = SP.rng, keepF = SP.ENEMY_SHOT_SPEED;
    const range = function (idx) {   // leere Mission: keine Wellen, kein Gelände, kein eigenes Feuer
      s.ship = 'vanguard'; G.start(idx);
      const D = G.dev(); D.S.queue.length = 0; D.S.qi = 0; D.S.bossSpawned = true; D.S.terQ = []; D.S.weapons = []; D.S.wings = []; D.S.dropT = D.S.smallT = 1e9;
      return D;
    };
    const shots = function (type, hp, f) {   // Tempo aller Geschosse, die type in 9 s abgibt, bei Tempofaktor f und festem Zufall
      SP.rng = mulberry32(5); SP.ENEMY_SHOT_SPEED = f;
      const D = range(5), S = D.S, seen = new Set(), v = []; let e;
      if (hp) { G.sys.spawnBoss(); e = S.boss; e.type = type; e.def = SP.BOSSES[type]; e.y = 119; e.hp = e.maxhp * hp; }
      else { e = D.spawnEnemy(type, 200, 60); if (type === 'geschuetz') { e.host = { x: 200, y: 60 }; e.ox = e.oy = 0; } }
      for (let i = 0; i < 540; i++) {
        S.p.inv = 1; if (hp) e.hp = e.maxhp * hp;
        D.update(1 / 60);
        S.eb.forEach(function (b) { if (!seen.has(b)) { seen.add(b); v.push(Math.sqrt(b.vx * b.vx + b.vy * b.vy)); } });
      }
      G.stop();
      return v;
    };
    const twice = function (type, hp) { const a = shots(type, hp, 1), b = shots(type, hp, 2); return a.length > 0 && b.length > 0 && Math.abs(Math.max.apply(null, b) / Math.max.apply(null, a) - 2) < 1e-6 && Math.abs(Math.min.apply(null, b) / Math.min.apply(null, a) - 2) < 1e-6; };
    const slow = [];
    Object.keys(SP.ENEMIES).filter(function (t) { const d = SP.ENEMIES[t]; return d.fire || d.gun || d.blast; }).forEach(function (t) { if (!twice(t)) slow.push(t); });
    Object.keys(SP.BOSSES).forEach(function (t) { [0.9, 0.6, 0.4, 0.1].forEach(function (h) { if (!twice(t, h)) slow.push(t + ' ' + h); }); });
    SP.ENEMY_SHOT_SPEED = keepF; SP.rng = keepRng;
    ok('G Tempofaktor wirkt auf jede Geschossquelle (Gegner, Geschütz, Mine, jede Bossphase)' + (slow.length ? ': ' + slow.join(', ') : ''), !slow.length && keepF > 1 && SP.ENEMY_SPEED > 1.05);
    const bare = [], H = function () { return SP.gfx.view.H - SP.gfx.view.bot; }, W = SP.gfx.view.W;
    const loot = function (D) { return D.S.coins.concat(D.S.pickups).filter(function (m) { return m.x >= 0 && m.x <= W && m.y >= 0 && m.y <= H() && (m.v === undefined || m.v >= SP.COINS.round); }).length; };
    Object.keys(SP.ENEMIES).forEach(function (t) {
      [0, 1, 2, 3, 4, 5].forEach(function (idx) {
        [[200, 200], [-20, -8], [W + 25, 300], [60, 9999]].forEach(function (at) {   // auch am Rand und unterhalb des Bildes
          const D = range(idx), e = D.spawnEnemy(t, at[0], at[1]), b = G.sys.spawnBrood(t, 100, 100);
          G.sys.kill(e); const n1 = loot(D), c0 = D.S.coins.length; G.sys.kill(b);
          const bv = D.S.coins.slice(c0).reduce(function (a, m) { return a + m.v; }, 0);
          if (!n1 || loot(D) <= n1 || bv > Math.max(SP.COINS.round, SP.LEVELS[idx].creditMul + SP.COINS.round)) bare.push(t + ' M' + (idx + 1));
          G.stop();
        });
      });
    });
    ok('G jede Gegnerart hinterlässt in jeder Mission mindestens ein Objekt im Bild, Nachwuchs nur einen Kleinstbetrag' + (bare.length ? ': ' + bare.join(', ') : ''), !bare.length);
    const way = function (fn) { const D = range(0), e = D.spawnEnemy('drone', 200, 200); fn(D, e); for (let i = 0; i < 3; i++) D.update(1 / 60); const r = e.dead && D.S.coins.length + D.S.credits > 0; G.stop(); return r; };
    ok('G Zusammenstoß, Brand, Explosion und Schuss: überall fällt etwas', way(function (D, e) { e.x = D.S.p.x; e.y = D.S.p.y; }) && way(function (D, e) { e.burn = 9999; e.burnT = 1; }) &&
      way(function (D) { D.S.blasts.push({ t: 0, x: 200, y: 200, r: 50, dmg: 999, color: '#fff' }); }) && way(function (D) { D.S.pb.push({ x: 200, y: 200, vx: 0, vy: 0, form: 'bullet', dmg: 999, r: 4, pierce: 0, hit: null, life: 1, max: 1, burn: 0, explode: 0, color: '#fff' }); }));
    const GD = range(4); GD.S.ter.push({ kind: 'gang', x: 0, y: 700, st: [[0.3, 0.2], [0.3, 0.2], [0.3, 0.2]], step: 600, speed: 0, len: 1200, color: '#fff' });
    G.sys.kill(GD.spawnEnemy('geschuetz', 20, 200)); G.sys.dropPickup(W - 5, 200); GD.update(1 / 60);
    ok('G im Gang fallen Münzen und Upgrades zwischen die Wände', GD.S.coins.length > 0 && GD.S.coins.concat(GD.S.pickups).every(function (m) { return m.x >= 0.3 * W && m.x <= 0.8 * W; })); G.stop();
    /* kleine Upgrades und Obergrenze je Schiff */
    const nAttr = SP.ATTRS.filter(function (a) { return Object.keys(SP.PICKUPS).some(function (k) { return SP.PICKUPS[k].attr === a.id; }); }).length, cap5 = SP.attrMax('vanguard') * SP.ATTR_PTS;
    ok('G jedes Attribut hat einen Drop; Obergrenze je Schiff 5 / 6 / 8 / 10 Stufen, Abklingzeit nur mit Fähigkeit', nAttr === SP.ATTRS.length && ['vanguard', 'phantom', 'corsair', 'aegis'].map(function (id) { return SP.attrMax(id); }).join() === '5,6,8,10' && SP.attrMax('vanguard', 'cd') === 0 && SP.attrMax('phantom', 'cd') === 6);
    s.ship = 'vanguard'; const va = s.ships.vanguard.attrs, keepA = Object.assign({}, va);
    va.speed = cap5 - 1; s.credits = 1e6;
    const g1 = act.collectAttr('vanguard', 'speed').ok && va.speed === cap5 && act.collectAttr('vanguard', 'speed').why === 'max' && act.buyAttr('speed').why === 'max' && s.credits === 1e6;
    va.speed = 30; const g2 = SP.attrPoints('vanguard', 'speed') === 30 && act.collectAttr('vanguard', 'speed').why === 'max' && va.speed === 30;
    ok('G Obergrenze gilt für Drops und Käufe; mehr Punkte aus alten Spielständen bleiben und wirken', g1 && g2);
    const small = function (n) { const D = range(1); for (let i = 0; i < n; i++) { D.S.smallT = 0; G.sys.kill(D.spawnEnemy('drone', 200, 200)); } const r = { a: D.S.pickups.filter(function (u) { return SP.PICKUPS[u.type].attr; }), w: D.S.pickups.filter(function (u) { return SP.PICKUPS[u.type].item; }).length, c: D.S.coins.length }; G.stop(); return r; };
    SP.ATTRS.forEach(function (a) { va[a.id] = Math.max(cap5, SP.attrMax('vanguard', a.id) * SP.ATTR_PTS); }); va.hull = 0;
    const g3 = small(20), g4 = g3.a.length === Math.ceil(cap5 / SP.DROP_PTS) && g3.a.every(function (u) { return u.type === 'hull'; });
    va.hull = cap5; const g5 = small(20);
    va.energy = cap5; const gE1 = small(20), gE2 = gE1.a.length === Math.ceil(SP.ATTR_PTS / SP.DROP_PTS) && gE1.a.every(function (u) { return u.type === 'energy'; });   // Energie fällt noch eine Stufe länger
    ok('G volle Attribute fallen nicht mehr, was schon im Bild liegt, zählt mit; Energie reicht eine Stufe weiter; ist alles voll, fallen Münzen oder Waffen-Upgrades', g4 && gE2 && g5.a.length === 0 && g5.w + g5.c > 20);
    va.hull = 0; const HD = range(0), h0 = HD.S.p.hull; G.sys.applyPickup('hull');
    ok('G Hüllen-Upgrade wirkt sofort im Flug', HD.S.p.hull > h0 && near(HD.S.p.hull, HD.S.st.hull)); G.stop();
    /* I: Trefferwirkungen (js/game/impact.js) */
    const im = function (idx) { const D = range(idx || 0), p = D.S.p; p.x = p.tx = 200; p.y = p.ty = 400; p.vx = p.vy = 0; return { D: D, p: p, go: function (sec) { for (let i = 0; i < sec * 60; i++) D.update(1 / 60); } }; };
    let q = im(); q.p.shield = q.D.S.maxShield; G.sys.hurt(5, { hit: { push: 1 } }, 1, 0); q.p.inv = 0; q.go(1);
    const i1 = q.p.x > 220 && q.p.x <= 265 && Math.abs(q.p.y - 400) < 2 && Math.abs(q.p.tx - q.p.x) < 3, ix = q.p.x; q.go(1);
    ok('I Stoß wirft das Schiff in Trefferrichtung aus der Bahn, ohne Zurückfedern', i1 && Math.abs(q.p.x - ix) < 2); G.stop();
    q = im(); q.p.x = q.p.tx = SP.gfx.view.W - 20; G.sys.hurt(5, { hit: { push: 1.6 } }, 1, 0); q.go(1);
    ok('I Stoß endet am Bildrand', q.p.x <= SP.gfx.view.W - 14 && q.p.x > SP.gfx.view.W - 40); G.stop();
    q = im(); q.D.S.weapons = [SP.loadout(['blase:1'], q.D.S.st)[0]]; G.sys.hurt(5, { hit: { stun: 0.4 } }, 0, 1); q.p.tx = 300; q.go(0.3);
    const i2 = Math.abs(q.p.x - 200) < 1 && q.D.S.pb.length === 0 && q.p.stunT > 0; q.go(0.3);
    const i3 = !(q.p.stunT > 0); q.go(1);
    ok('I Betäubung: Steuerung und Waffen aus, danach endet sie', i2 && i3 && q.p.heat > 0); G.stop();
    q = im(); q.D.S.weapons = [SP.loadout(['blase:1'], q.D.S.st)[0]]; G.sys.hurt(5, { hit: { root: 0.6 } }, 0, 1); q.p.tx = 300; q.go(0.5);
    const i4 = Math.abs(q.p.x - 200) < 1 && q.D.S.pb.length > 0 && q.p.rootT > 0; q.go(0.2);
    ok('I Festhalten: das Schiff steht, schießt aber weiter, danach endet es', i4 && !(q.p.rootT > 0)); G.stop();
    q = im(); G.sys.hurt(5, { hit: { stun: 0.4 } }, 0, 1); q.go(1); q.p.inv = 0; G.sys.hurt(5, { hit: { stun: 0.4, push: 1.2 } }, 1, 0); const i5 = !(q.p.stunT > 0) && q.p.kvx * q.p.kt <= SP.IMPACT.jolt + 0.01; q.go(SP.IMPACT.immune); q.p.inv = 0; G.sys.hurt(5, { hit: { stun: 9 } }, 1, 0);
    ok('I nach einer Wirkung kurz unempfindlich, keine Ketten; Dauer begrenzt', i5 && q.p.stunT > 0 && q.p.stunT <= SP.IMPACT.stunMax); G.stop();
    ok('I kein Treffer ist aus voller Gesundheit tödlich', SP.IMPACT.cap < 1 && SP.LEVELS.every(function (l, i) { const x = im(i), full = x.p.hull + x.p.shield; G.sys.hurt(1e6, null, 0, 1); const r2 = !x.p.dead && x.p.hull + x.p.shield >= full * 0.5; G.stop(); return r2; }));
    ok('I leichte Kugeln ohne Wirkung, schwere, Minen und Rammen mit', !SP.ENEMIES.jaeger.fire.hit && SP.ENEMIES.panzer.fire.hit.push > 0 && G.sys.wirkArt(SP.ENEMIES.mine.blast.hit) === 'stun' && SP.ENEMIES.mine.hit.stun > 0 && SP.IMPACT.ramHit.min > 0 && SP.ENEMIES.panzer.fire.dmg > (SP.ENEMIES.jaeger.fire.dmg || 10));
    Object.assign(va, keepA); s.credits = 0;
    }
    /* J: Waffen der Gegner, ihre Beute, Gestalt und Angriffe der Bosse */
    {
    const G = SP.game, A = SP.ARMS, keepRng = SP.rng, bad = [];
    const range = function (idx) { s.ship = 'vanguard'; G.start(idx); const D = G.dev(), S = D.S; S.queue.length = 0; S.qi = 0; S.bossSpawned = true; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; return D; };
    const lvlOk = function (w, key, nr) { const p = SP.parseKey(key); return w && w.id === p.id && w.lvl >= 1 && w.lvl <= p.lvl && w.lvl < SP.WEAPON_MAX_LVL && SP.dropLevels(nr)[w.lvl - 1] > 0; };
    const keys = [];   // [Stufe ab 0, Typ, Schlüssel]
    A.carry.forEach(function (row, i) { Object.keys(row).forEach(function (t) { if (!SP.has(SP.ENEMIES, t)) bad.push(t); row[t].slice(1).forEach(function (k) { keys.push([i, t, k]); }); }); });
    LV.forEach(function (l, i) { A.boss[l.boss].forEach(function (k) { keys.push([l.stufe - 1, l.boss, k]); }); });
    keys.forEach(function (q) { const p = SP.parseKey(q[2]); if (!p || !SP.gegnerTauglich(p.id)) { bad.push('Waffe ' + q[2]); return; } for (let i = 0; i < 40; i++) if (!lvlOk(SP.gegnerDrop(q[2], q[0] + 1), q[2], q[0] + 1)) { bad.push(q.join(' ')); break; } });
    const lv = [0, 0, 0, 0]; SP.rng = mulberry32(3); for (let i = 0; i < 2000; i++) lv[SP.gegnerDrop('laser:3', 4).lvl]++; SP.rng = keepRng;
    ok('J jede Gegnerwaffe ist eine Spielerwaffe; gefallen wird dieselbe Waffe in erlaubter Stufe, nie über der getragenen' + (bad.length ? ': ' + bad.slice(0, 6).join(', ') : ''), !bad.length && lv[1] > 500 && lv[2] > 700 && lv[3] > 100 && lv[3] < lv[1]);
    bad.length = 0;
    const keepM = Math.random; SP.rng = Math.random = mulberry32(17);   // fester Startwert: 40 Versuche je Träger müssen immer dasselbe ergeben
    keys.filter(function (q) { return SP.has(SP.ENEMIES, q[1]); }).forEach(function (q) {   // Träger fallen lassen: Quote größer 0 und nie eine fremde Waffe, auch wenn der große Drop fällig ist
      const D = range(LV.findIndex(function (l) { return l.stufe === q[0] + 1; })), S = D.S; let n = 0;
      for (let i = 0; i < 40; i++) { S.dropT = i % 2 ? 0 : 1e9; S.armT = -99; S.pickups.length = 0; G.sys.kill(G.sys.arm(D.spawnEnemy(q[1], 200, 200), q[2])); S.pickups.forEach(function (u) { if (u.type === 'weapon') { n++; if (!lvlOk(u.w, q[2], q[0] + 1)) bad.push(q.join(' ') + ' → ' + u.w.id); } }); }
      if (!n) bad.push(q.join(' ') + ' lässt nie etwas fallen'); G.stop();
    });
    LV.forEach(function (l, i) {
      const D = range(i), S = D.S; G.sys.spawnBoss(); S.boss.y = 150; G.sys.kill(S.boss);
      const ws = S.pickups.filter(function (u) { return u.type === 'weapon'; });
      if (ws.length !== Math.min(A.bossMost, A.boss[l.boss].length) || !ws.every(function (u) { return A.boss[l.boss].some(function (k) { return lvlOk(u.w, k, i + 1); }); })) bad.push(l.boss); G.stop();
    }); SP.rng = keepRng; Math.random = keepM;
    ok('J jeder Waffenträger lässt nur seine Waffe fallen, jeder Boss immer seine' + (bad.length ? ': ' + bad.slice(0, 6).join(', ') : ''), !bad.length);
    bad.length = 0;
    keys.filter(function (q) { return q[1] === 'panzer' || q[1] === 'schuetze' || q[1] === 'bollwerk'; }).forEach(function (q) {   // Ankündigung: vor dem ersten Schuss lädt die Waffe sichtbar
      const D = range(LV.findIndex(function (l) { return l.stufe === q[0] + 1; })), S = D.S, e = G.sys.arm(D.spawnEnemy(q[1], 200, 120), q[2]); let tele = 0, shot = false;
      for (let i = 0; i < 900 && !shot; i++) { S.p.inv = 1; e.hp = e.maxhp; e.y = Math.min(e.y, 200); if (e.arm.k > 0) tele += 1 / 60; D.update(1 / 60); shot = S.eb.length > 0 || S.ebeams.some(function (b) { return G.sys.beamHot(b); }) || S.efronts.some(function (f) { return f.on; }); }
      if (!shot || tele < 0.18) bad.push(q.join(' ') + ' ' + tele.toFixed(2)); G.stop();
    });
    ok('J jede getragene Waffe kündigt sich mindestens 0,45 s vorher an und feuert' + (bad.length ? ': ' + bad.slice(0, 6).join(', ') : ''), !bad.length);
    bad.length = 0; const look = {}, sign = {}, cols = {}, ids = Object.keys(SP.BOSSES);
    ids.forEach(function (id, i) {
      const D = range(i), S = D.S, seen = new Set(), sg = {}, W2 = SP.gfx.view.W / 2; let rx = 0, ry = 0; SP.rng = mulberry32(9);
      G.sys.spawnBoss(); const e = S.boss;
      for (let k = 0; k < 1500; k++) {
        S.p.inv = 1; e.hp = e.maxhp * (k < 800 ? 0.95 : 0.1); D.update(1 / 60);
        if (e.y > 100) { rx = Math.max(rx, Math.abs(e.x - W2)); e.hits.forEach(function (h) { ry = Math.max(ry, Math.abs(h[1])); if (!isFinite(h[0] + h[1] + h[2])) bad.push(id + ' Trefferfläche'); }); }
        S.eb.concat(S.ebeams).forEach(function (b) { if (seen.has(b)) return; seen.add(b); sg[(b.style || '') + (b.arm || b.w ? (b.arm || b.w).id : b.look || '') + (b.style ? '' : b.color)] = 1; if (b.hit && (b.hit.stun > 0.6 || b.hit.root > 0.8 || !(b.hit.push || b.hit.stun || b.hit.root || G.sys.wirkArt(b.hit)))) bad.push(id + ' Wirkung'); });
      }
      look[e.hits.length + '|' + Math.round(e.hr)] = 1; sign[Object.keys(sg).sort().join()] = 1; cols[SP.BOSSES[id].color] = 1;
      if (e.phase < 3 || Object.keys(sg).length < 3 || typeof SP.gfx.art.boss[id] !== 'function') bad.push(id + ' ' + e.phase + ' ' + Object.keys(sg).join('+'));
      G.stop();
    });
    SP.rng = keepRng;
    ok('J jeder Boss hat eigene Gestalt, Farbe und mindestens drei eigene Angriffe in mehreren Phasen' + (bad.length ? ': ' + bad.slice(0, 6).join(', ') : ''), !bad.length && [look, sign, cols].every(function (o) { return Object.keys(o).length === ids.length; }));
    const ED = range(3), e1 = ED.spawnEnemy('panzer', 200, 200), e2 = ED.spawnEnemy('hueter', 200, 120); ED.update(1 / 60); const hp = e1.hp; G.sys.damage(e1, 20, false);
    const J1 = near(hp - e1.hp, 20 * SP.ENEMIES.hueter.ward.take); G.sys.kill(e2); for (let i = 0; i < 10; i++) ED.update(1 / 60); const hp2 = e1.hp; G.sys.damage(e1, 20, false); const J2 = near(hp2 - e1.hp, 20); G.stop();
    const TD = range(1), th = TD.spawnEnemy('elster', 200, 200); TD.S.pickups.push({ type: 'speed', x: 200, y: 230, t: 0 }); for (let i = 0; i < 60; i++) { TD.S.p.inv = 1; TD.update(1 / 60); }
    const J3 = !!th.loot && !TD.S.pickups.length; G.sys.kill(th); const J4 = TD.S.pickups.some(function (u) { return u.type === 'speed'; }); G.stop();
    const FD = range(1), tf = FD.spawnEnemy('elster', 200, 200), own = JSON.stringify([s.inv, s.ups, s.gear, s.ships.vanguard.attrs]); FD.S.p.x = FD.S.p.tx = 380; FD.S.pickups.push({ type: 'speed', x: 60, y: 200, t: 0 });
    for (let i = 0; i < 900 && !tf.dead; i++) { FD.S.p.inv = 1; FD.update(1 / 60); }
    const J6 = tf.gone && !tf.loot && FD.S.pickups.length === 1 && FD.S.pickups[0].type === 'speed' && FD.S.pickups[0].y < 0 && own === JSON.stringify([s.inv, s.ups, s.gear, s.ships.vanguard.attrs]); G.stop();
    const KD = range(3), kp = KD.spawnEnemy('koppler', 200, 60); let arc = false; for (let i = 0; i < 240; i++) { KD.S.p.inv = 1; KD.update(1 / 60); arc = arc || KD.S.ebeams.some(function (b) { return G.sys.beamHot(b); }); }
    G.sys.kill(kp); KD.update(1 / 60); KD.update(1 / 60); const J5 = arc && kp.mate.solo && !KD.S.ebeams.length; G.stop();
    ok('J Hüter schützt, solange er lebt; Elster lässt ihre Beute zurück, abgeschossen wie entkommen; Koppler verliert mit dem Partner den Lichtbogen', J1 && J2 && J3 && J4 && J5 && J6);
    s.credits = 0;
    }
    /* F: Alles im Flug Gefundene bleibt erhalten – geprüft im echten Speicher: nach jedem Ausgang wird neu geladen */
    {
    const keepRo = SP.saveReadonly, LK = SP.META.saveKey, keep = localStorage.getItem(LK), bad = [];
    const G = SP.game, O = document.getElementById('overlay'), hide = function () { window.dispatchEvent(new Event('pagehide')); };
    const D = function () { return G.dev().S; };
    const state = function () { const v = SP.save; return { c: v.credits, w: v.inv['laser:2'] || 0, r: v.ups.rate, k: v.ups.crit, h: v.ships.vanguard.attrs.hull, g: v.wing, d: !!v.completed[SP.LEVELS[0].id] }; };
    const flight = function (name, exit, more) {   // Flug mit je einem Fund jeder Art und 500 Credits, Ausgang, dann neu laden
      SP.resetSave(); SP.persist(); G.start(0);
      [['weapon', { id: 'laser', lvl: 2 }], ['rate'], ['crit'], ['hull'], ['wing']].forEach(function (x) { G.sys.applyPickup(x[0], x[1]); });
      D().credits = 500;
      exit(); SP.load();
      const a = state(), m = more || 0, sum = SP.START_CREDITS + 500 + (m ? 70 + SP.LEVELS[0].reward + SP.LEVELS[0].first : 0) + (name === 'Niederlage' ? 500 * SP.RUN.salvage[0] : 0);   // Bergung
      if (!(a.w === 1 + m && a.r === 1 + m && a.k === 1 && a.h === SP.DROP_PTS * (1 + m) && a.g === 1 + m && a.c === sum && a.d === !!m)) bad.push(name + ' ' + JSON.stringify(a));
    };
    const left = function () {   // Boss besiegt, vier Fundstücke und eine Münze noch im Bild
      const S = D(); S.over = 'win'; S.overT = 2;
      S.coins.push({ x: 200, y: 100, vx: 0, vy: 0, v: 70, k: 0, t: 0 });
      [['weapon', { id: 'laser', lvl: 2 }], ['rate'], ['hull'], ['wing']].forEach(function (x) { S.pickups.push({ type: x[0], w: x[1], x: 20, y: 60, t: 0 }); });
    };
    const end = function () { const S = D(); S.overT = 0; G.dev().update(1 / 60); G.stop(); };
    let boxWin = '', boxLose = '';
    try {
      SP.saveReadonly = false;
      flight('Niederlage', function () { D().over = 'lose'; end(); boxLose = O.textContent; });
      flight('Abbruch', function () { G.setPaused(true); G.stop(); });
      flight('Neustart', function () { G.setPaused(true); G.start(0); G.stop(); });
      flight('Schließen', hide); G.stop();
      flight('Absturz', function () { D().bankT = 0; G.dev().update(1 / 60); }); SP.saveReadonly = true; G.stop(); SP.saveReadonly = false;
      flight('Schiffswechsel', function () { G.stop(); SP.newShip('phantom'); SP.act.selectShip('phantom'); SP.load(); SP.act.selectShip('vanguard'); });
      flight('Sieg', function () { left(); end(); boxWin = O.textContent; }, 1);
      flight('Fundstück fällt nach dem Sieg aus dem Bild', function () { left(); D().pickups.forEach(function (u) { u.y = 5000; }); G.dev().update(1 / 60); end(); }, 1);
      O.innerHTML = '';
      flight('Abbruch nach dem Sieg', function () { left(); G.stop(); }, 1);
      flight('Neustart nach dem Sieg', function () { left(); G.start(0); if (O.innerHTML) bad.push('Fenster nach Neustart'); G.stop(); }, 1);
      flight('Schließen nach dem Sieg', function () { left(); hide(); hide(); }, 1); G.stop();
    } finally {
      SP.saveReadonly = keepRo; O.className = ''; O.innerHTML = '';
      if (keep === null) localStorage.removeItem(LK); else localStorage.setItem(LK, keep);
      SP.save = s;
    }
    ok('F Gefundenes bleibt erhalten: ' + bad.join(' / '), !bad.length);
    ok('F Abrechnung nennt alles Gefundene', [boxWin, boxLose].every(function (t) { return ['Laser 2', 'Fire Rate Upgrade', 'Crit Upgrade', 'Hull +', 'Wingman', 'You keep all of it'].every(function (x) { return t.indexOf(x) >= 0; }); }) &&
      boxWin.indexOf('Wingman ×2') >= 0 && boxWin.indexOf('Hull +' + 2 * SP.DROP_PTS + ' points') >= 0);
    }
    /* Platzregel: leichte Fassungen (Ausleger der Aegis = Einträge 3 und 4) tragen keine aufladende Waffe */
    if (!s.ships.aegis) SP.newShip('aegis');
    clear({ 'blase_lader:1': 1, 'blase:1': 3, 'laser:1': 1 }, 'aegis'); was = snap();
    const l1 = act.equip('blase_lader:1', 3), l2 = SP.equip('blase_lader:1', 4), l3 = snap() === was, l4 = act.equip('blase_lader:1', 1).ok && act.equip('blase:1', 3).ok;
    const l5 = act.swapSlots(1, 3), l6 = act.swapSlots(3, 1), l7 = s.slots[1] === 'blase_lader:1' && s.slots[3] === 'blase:1';
    act.unequip(1); act.unequip(3); ['blase:1', 'blase:1', 'laser:1'].forEach(function (k, i) { act.equip(k, i); });
    const l8 = act.equip('blase_lader:1'), l9 = act.collectWeapon('blase_lader', 1), l10 = act.equip('blase:1').ok && s.slots[3] === 'blase:1';
    ok('M leichte Fassung lehnt die aufladende Waffe ab (mit Grund) – beim Einbau, beim Tauschen, beim automatischen Ausrüsten', MO.aegis.mounts[SP.mountOrder('aegis')[3]].leicht && MO.aegis.mounts[SP.mountOrder('aegis')[4]].leicht &&
      !l1.ok && l1.why === 'leicht' && l2 === false && l3 && l4 && l5.why === 'leicht' && l6.why === 'leicht' && l7 && l8.why === 'leicht' && l9.ok && l9.equipped === false && l10 && SP.mountWhy('aegis', 0, 'blase_lader:1') === '' && SP.mountWhy('aegis', 3, 'blase:1') === '');
    clear({ 'lader:1': 1, 'laser:1': 1 }, 'aegis'); s.slots[3] = 'laser:1';
    const lf = SP.fuse('strahl_licht_lader', 1, 'laser:1', 'lader:1');
    ok('M Fusion zur Superwaffe in einer leichten Fassung: das Ergebnis bleibt im Lager', lf === 'strahl_licht_lader:1' && s.slots[3] === null && n('strahl_licht_lader:1') === 1);
    clear({ 'blase_lader:1': 1, 'blase:1': 1 }, 'aegis'); s.slots[0] = 'blase:1';
    SP.ui.show('werkstatt'); SP.ui.wsDrag('w|blase_lader:1');
    const lu = document.querySelectorAll('.dock-bay .sock.nofit'), lwhy = dq('.dock-bay .dock-why.on');
    const l11 = lu.length === 2 && [].every.call(lu, function (el) { return el.classList.contains('leicht') && /Light mount/.test(el.dataset.why); }) && !!lwhy && /no charging weapon/.test(lwhy.textContent) && document.querySelectorAll('.dock-bay .sock.leicht .tag.l').length === 2;
    SP.ui.wsDrag('w|blase:1'); const l12 = !dq('.dock-bay .sock.nofit') && !dq('.dock-why.on'); SP.ui.wsDrag('');
    const l13 = tap('.tile[data-act="selW"][data-arg="blase_lader:1"]') && document.querySelectorAll('.dock-bay.arm .sock.nofit').length === 2 && tap('.sock[data-drop="s|4"]') && s.slots[4] === null && tap('.sock[data-drop="s|1"]') && s.slots[1] === 'blase_lader:1';
    ok('M Dock: gesperrte Fassungen beim Ziehen und beim Tipp-Tipp abgedunkelt, mit Grund; Etikett „leicht"', l11 && l12 && l13 && !document.body.classList.contains('dragging'));
    clear({ 'blase:1': 2 }, 'corsair'); s.slots[3] = 'blase:1'; SP.ui.render();
    const lh = dq('.dock-bay .sock.a-heck');
    ok('M Dock: der Heckstand zeigt „×1,5" und nennt Richtung und Bonus', !!lh && lh.querySelector('.tag.b').textContent === '×1.5' && /fires backward/.test(lh.getAttribute('aria-label')) && /damage ×1.5/.test(lh.getAttribute('aria-label')) &&
      lh.textContent.indexOf('DPS ' + Math.round(SP.buildWeapon('blase:1', SP.shipStats('corsair')).dps * 1.5) + ' ') >= 0);
    SP.ui.show('menu');
    /* Alte Spielstände (eine gemeinsame Liste): aufladende Waffe in leichter Fassung zieht um oder bleibt im Lager; jedes andere Schiff bekommt eine Kopie */
    const mi1 = SP.importSave(JSON.stringify({ v: 3, eco: 1, ship: 'aegis', ships: { vanguard: {}, aegis: {} }, inv: { 'pistole:1': 3, 'blase_lader:1': 1, 'laser:1': 1 }, slots: ['pistole:1', null, 'pistole:1', 'blase_lader:1', 'laser:1', null] }));
    s = SP.save; const mi2 = s.slots.join() === 'blase:1,blase_lader:1,blase:1,,laser:1,,,' && s.ships.vanguard.slots.join() === 'blase:1,,,,,,,' && s.ships.aegis.slots === undefined && s.v === 4;
    const mi3 = SP.importSave(JSON.stringify({ v: 3, eco: 1, ship: 'aegis', ships: { vanguard: {}, aegis: {} }, inv: { 'pistole:1': 3, 'blase_lader:1': 1 }, slots: ['pistole:1', 'pistole:1', 'pistole:1', null, 'blase_lader:1', null] }));
    s = SP.save; const mi4 = s.slots.join() === 'blase:1,blase:1,blase:1,,,,,' && n('blase_lader:1') === 1;
    ok('M alter Spielstand: aufladende Waffe aus der leichten Fassung auf einen passenden Platz, sonst ins Lager; nichts geht verloren', mi1 && mi2 && mi3 && mi4);
    const mi5 = SP.importSave('{"v":3,"eco":1,"inv":{"pistole:1":1},"slots":["pistole:1"]}'); s = SP.save;
    const mlo = SP.shipLoadout(SP.shipStats('vanguard'));
    ok('M alter Spielstand mit nur der alten Startwaffe lädt mit der neuen Startausrüstung', mi5 && s.slots[0] === 'blase_kanone:1' && s.slots[1] === 'blase_lader:1' && s.inv['blase:1'] === 1 && mlo.length === 2 && mlo[0].haupt === true && mlo[0].mi === 0 && MO.vanguard.mounts[0].haupt === true);
    /* Belegung je Schiff */
    ['corsair', 'phantom', 'aegis'].forEach(function (id) { SP.newShip(id); });
    s.inv = { 'laser:1': 1, 'blase_kanone:1': 1, 'blase:1': 1, 'blase_lader:1': 1 }; s.slots[0] = 'laser:1'; s.slots[1] = 'blase_kanone:1'; s.slots[2] = 'blase:1';
    s.ship = 'phantom'; delete s.ships.phantom.slots; s.ships.vanguard.slots = ['laser:1', 'blase_kanone:1', null, null, null, null];   // drei Waffen trägt von den Einstiegsschiffen nur die Phantom
    r = act.selectShip('corsair');
    const b1 = r.ok && r.left.length === 0 && s.ship === 'corsair' && s.slots.slice(0, 4).join() === 'laser:1,blase_kanone:1,blase:1,' && s.ships.phantom.slots.slice(0, 3).join() === 'laser:1,blase_kanone:1,blase:1' && s.ships.corsair.slots === undefined;
    act.equip('blase_lader:1', 3);
    const b2 = act.selectShip('vanguard').ok && s.slots.slice(0, 3).join() === 'laser:1,blase_kanone:1,' && s.slots[3] === null && s.ships.corsair.slots.slice(0, 4).join() === 'laser:1,blase_kanone:1,blase:1,blase_lader:1';
    const b3 = act.selectShip('corsair').left.length === 0 && s.slots.slice(0, 4).join() === 'laser:1,blase_kanone:1,blase:1,blase_lader:1';
    ok('M jedes Schiff merkt sich seine Belegung; beim ersten Wechsel übernimmt es die des bisherigen', b1 && b2 && b3);
    r = act.selectShip('aegis');
    const b4 = r.left.join() === 'blase_lader:1' && s.slots.slice(0, 5).join() === 'laser:1,blase_kanone:1,blase:1,,';   // für die aufladende Waffe aus dem Heckstand sind nur noch leichte Fassungen frei
    act.selectShip('corsair'); delete s.ships.phantom.slots; r = act.selectShip('phantom');
    ok('M erster Wechsel: was nicht passt, bleibt im Lager und wird gemeldet (leichte Fassung, zu wenige Plätze)', b4 && r.left.join() === 'blase_lader:1' && s.slots.slice(0, 4).join() === 'laser:1,blase_kanone:1,blase:1,' && n('blase:1') === 1 && n('blase_lader:1') === 1);
    const ex1 = SP.exportSave(), exS = JSON.stringify(s.slots), exC = JSON.stringify(s.ships.corsair.slots), exA = JSON.stringify(s.ships.aegis.slots), exOk = SP.importSave(ex1), ex2 = SP.exportSave(), exOk2 = SP.importSave(ex2); s = SP.save;   // ex1 und ex2 unterscheiden sich höchstens in der Reihenfolge der Schiffe
    ok('M Export und Import ohne Verlust: Belegung jedes Schiffs bleibt', exOk && s.ship === 'phantom' && JSON.stringify(s.slots) === exS && JSON.stringify(s.ships.corsair.slots) === exC && JSON.stringify(s.ships.aegis.slots) === exA && s.ships.phantom.slots === undefined && exOk2 && SP.exportSave() === ex2);
    s.ups = { rate: 1, crit: 0 };
    const u1 = SP.applyUp('laser:1', 'rate', 0);
    ok('M Upgrade an einer Waffe, die in mehreren Schiffen eingetragen ist: alle behalten sie', u1 === 'laser:1:1:0' && s.slots[0] === u1 && s.ships.corsair.slots[0] === u1 && s.ships.aegis.slots[0] === u1 && s.ships.vanguard.slots[0] === u1);
    SP.invAdd('blase', 1, 1);
    const v1 = SP.merge('blase:1');
    ok('M verschmolzene Waffe, die in mehreren Schiffen eingetragen ist: ihre Plätze werden in allen leer', v1 === 'blase:2' && s.slots.slice(0, 2).join() === u1 + ',blase_kanone:1' && s.ships.corsair.slots[2] === null && s.ships.aegis.slots[2] === null && s.ships.vanguard.slots[2] === null &&
      s.ships.corsair.slots[1] === 'blase_kanone:1' && s.ships.corsair.slots[3] === 'blase_lader:1' && noDup());
    SP.resetSave(); s = SP.save;
    Object.keys(SP.SHIPS).forEach(function (id) { if (!s.ships[id]) SP.newShip(id); SP.devFit(id, { copilot: 1 }); });
    }

    /* R: Raketen entfallen – Waffen alter Spielstände werden umgewandelt, Stufe, Upgrades und Platz bleiben */
    ok('R keine Raketen mehr: nicht kaufbar, keine Rezepte, keine Kennung', !M.rakete && Object.keys(M).every(function (id) { return id.split('_').indexOf('rakete') < 0 && !M[id].m.rocket; }) && SP.parseKey('rakete:1').id === 'explosiv');
    ok('R Umwandlung der Kennungen', SP.migrateId('rakete') === 'explosiv' && fo('blase', 'flamme') === 'explosiv' && SP.migrateId('welle_rakete') === 'welle' && SP.migrateId('rakete_drohne') === 'drohne' && SP.migrateId('welle_rakete_drohne') === 'blase_welle_drohne' &&
      SP.migrateId('kanone_rakete') === 'kanone' && SP.migrateId('gewehr_laser_rakete') === 'rail' && SP.migrateId('laser_welle_rakete') === 'strahl_licht_welle' && SP.migrateId('laser') === 'laser' && SP.migrateKey('rakete:3:2:1') === 'explosiv:3:2:1');
    const rs = JSON.parse(SP.exportSave());
    rs.inv = { 'rakete:3:2:1': 1, 'welle_rakete:2': 2, 'welle:2': 1, 'gewehr_laser_rakete:4': 1, 'pistole:1': 1 }; rs.slots = ['rakete:3:2:1', 'gewehr_laser_rakete:4', null, null, null, null]; delete rs.bau;
    const rOk = SP.importSave(JSON.stringify(rs)); s = SP.save;
    ok('R alter Spielstand mit Raketen lädt: Stufe, Upgrades und Waffenplatz bleiben', rOk && n('explosiv:3:2:1') === 1 && n('welle:2') === 3 && n('rail:4') === 1 && n('blase:1') === 1 && s.slots[0] === 'explosiv:3:2:1' && s.slots[1] === 'rail:4' &&
      Object.keys(s.inv).every(function (k) { return k.indexOf('rakete') < 0; }));

    /* A1: nur eigene Kennungen – Namen aus dem Prototyp sind keine Waffen und keine Schiffe */
    ok('A1 parseKey verwirft Prototyp-Namen', ['constructor:1', 'toString:1', '__proto__:1', 'hasOwnProperty:2', 'valueOf:1:0:0'].every(function (k) { return SP.parseKey(k) === null; }) && !!SP.parseKey('laser:1'));
    const evil = '{"v":3,"credits":9,"ship":"constructor","ships":{"constructor":{"attrs":{"hull":3}},"__proto__":{}},' +
      '"inv":{"constructor:1":1,"toString:1":2,"__proto__:1":1,"laser:1":1},"slots":["constructor:1","__proto__:1","laser:1","toString"],"modules":{"toString":1}}';
    ok('A1 Import verwirft fremde Kennungen', SP.importSave(evil) && SP.save.ship === 'vanguard' && Object.keys(SP.save.inv).join() === 'laser:1' &&
      JSON.stringify(SP.save.slots.slice(0, 4)) === '[null,null,null,null]' && Object.keys(SP.save.ships).join() === 'vanguard');
    s = SP.save;
    ok('A1 Schiff "__proto__" fällt auf die Vanguard zurück', SP.importSave('{"v":3,"ship":"__proto__","inv":{"constructor:1":1}}') && SP.save.ship === 'vanguard' && Object.keys(SP.save.inv).join() === SP.START_GEAR.join());
    s = SP.save;
    let built = false;
    try { SP.ui.show('werkstatt'); built = document.getElementById('panel-body').innerHTML.length > 500; SP.ui.show('menu'); } catch (e) { built = false; }
    ok('A1 Werkstatt nach Import benutzbar', built && SP.shipLoadout(SP.shipStats(SP.save.ship)).length === SP.START_GEAR.length);
    ok('F2 Laden bereinigt doppelt vergebene Plätze', SP.importSave('{"v":3,"inv":{"laser:1":1},"slots":["laser:1",null,null,null,null,"laser:1"]}') && SP.save.slots[0] === 'laser:1' && SP.save.slots[CO] === null);
    s = SP.save;

    /* A2: unlesbarer Speicherinhalt wird aufgehoben, bevor ein neuer Spielstand entsteht (der Speicher wird danach zurückgestellt) */
    const LS = SP.META.saveKey, LSB = LS + '-defekt';
    let a2ok = false, a2num = false, eco = false;
    try {
      const keep = [localStorage.getItem(LS), localStorage.getItem(LSB)];
      try {
        localStorage.setItem(LS, '{nix'); localStorage.removeItem(LSB); SP.load();
        a2ok = SP.brokenSave() === '{nix' && localStorage.getItem(LSB) === '{nix' && SP.save.credits === SP.START_CREDITS && SP.save.inv[SP.START_GEAR[0]] === 1;
        localStorage.setItem(LS, '42'); SP.load();
        a2num = SP.brokenSave() === '42' && SP.save.credits === SP.START_CREDITS;
        SP.dropBrokenSave(); a2num = a2num && SP.brokenSave() === '{nix'; SP.dropBrokenSave(); a2num = a2num && SP.brokenSave() === null;
        localStorage.setItem(LS, '{"v":3,"eco":1,"credits":77}'); SP.load();
        a2num = a2num && SP.brokenSave() === null && SP.save.credits === 77;
        /* E: Spielstand aus der Zeit vor der Umstellung (ohne eco): Credits × 25, genau einmal – auch über Speichern und erneutes Laden */
        localStorage.setItem(LS, '{"v":3,"credits":400,"completed":{"truemmer":true}}'); SP.load();
        eco = SP.save.credits === 400 * SP.ECO.mul && SP.save.eco === SP.ECO.v && SP.save.completed.truemmer === true;
        localStorage.setItem(LS, JSON.stringify(SP.save)); SP.load();
        eco = eco && SP.save.credits === 400 * SP.ECO.mul;
      } finally {
        [LS, LSB].forEach(function (k, i) { if (keep[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, keep[i]); });
      }
    } catch (e) { a2ok = false; }
    ok('A2 unlesbarer Inhalt wird unter …-defekt aufgehoben', a2ok);
    ok('A2 Inhalt „42", Verwerfen, lesbarer Inhalt', a2num);
    ok('E alter Spielstand im Speicher: Credits × 25, beim nächsten Laden nicht noch einmal', eco);
    const imp = function (o) { return SP.importSave(JSON.stringify(o)) ? SP.save.credits : -1; };
    const m1 = imp({ v: 3, credits: 400 }), m2 = SP.importSave(SP.exportSave()) ? SP.save.credits : -1, m3 = SP.importSave(SP.exportSave()) ? SP.save.credits : -1;
    ok('E Import: alter Stand × 25 (mindestens 3 000), Export und Import rechnen nicht erneut um', m1 === 10000 && m2 === 10000 && m3 === 10000 && SP.save.eco === SP.ECO.v &&
      imp({ v: 3, credits: 10 }) === SP.ECO.min && imp({ v: 2, credits: 1000 }) === 25000 && imp({ v: 3, eco: 1, credits: 10 }) === 10 && imp({ v: 3, eco: 'x', credits: 200 }) === 5000);
    /* G: Erstattung von Geräten ohne Fassung */
    const gOld = { v: 4, eco: 1, credits: 100, completed: { truemmer: true }, ships: { vanguard: { attrs: { hull: 4 }, eq: { boost: 1, gen: 1, armor: 1, copilot: 1 }, eqLvl: { armor: [3, 1] }, wcool: [1, 0, 0, 0, 0, 2] } } };
    const gE = SP.EQUIP, gSum = gE.gen.price[0] + gE.copilot.price[0] + gE.armor.price[0] + SP.eqUpCost('armor', 0, 1) + SP.eqUpCost('armor', 0, 2), gCool = SP.WCOOL.price + SP.wcoolUpCost(1);
    const LO = SP.META.oldSaveKeys[0], g = {};
    try {
      const keep = [localStorage.getItem(LS), localStorage.getItem(LO)];
      const put = function (cur, old) { [[LS, cur], [LO, old]].forEach(function (x) { if (x[1]) localStorage.setItem(x[0], JSON.stringify(x[1])); else localStorage.removeItem(x[0]); }); SP.load(); return SP.save.credits; };
      const again = function () { localStorage.setItem(LS, JSON.stringify(SP.save)); SP.load(); return SP.save.credits; };
      const clean = JSON.parse(JSON.stringify(gOld)), v = clean.ships.vanguard;   // schon bereinigt gespeichert, seither weitergespielt
      clean.credits = 500; v.attrs.hull = 6; v.eq = { boost: 1 }; v.eqLvl = {}; v.wcool = [1];
      try {
        g.neu = put(null, null) === SP.START_CREDITS && !SP.refunded && SP.refundText() === '' && again() === SP.START_CREDITS;
        g.alt = put(gOld, null) === 100 + gSum + gCool && SP.refunded.items.length === 4 && SP.refundText().indexOf('Refunded: ') === 0 && SP.save.ships.vanguard.fit.boost[0] === 'schub:1' &&
          SP.save.ships.vanguard.fit.wcool[0] === 'wkuehler:1' && again() === 100 + gSum + gCool && !SP.refunded;
        g.alterSchluessel = put(null, gOld) === 100 + gSum + gCool && again() === 100 + gSum + gCool && !SP.refunded;
        g.beide = put(gOld, gOld) === 100 + gSum + gCool && again() === 100 + gSum + gCool;
        g.bereinigt = put(clean, gOld) === 500 + gSum && SP.save.ships.vanguard.attrs.hull === 6 && again() === 500 + gSum && !SP.refunded && localStorage.getItem(LO) === JSON.stringify(gOld);
        g.neuBegonnen = put({ v: 4, eco: 1, credits: 50, ships: { vanguard: {} } }, gOld) === 50 && !SP.refunded;
        put(clean, gOld); SP.resetSave(); g.zurueckgesetzt = again() === SP.START_CREDITS && !SP.refunded;
        localStorage.setItem(LS, JSON.stringify(clean)); localStorage.setItem(LO, '{nix'); SP.load(); g.unlesbar = SP.save.credits === 500 && !SP.refunded;
      } finally {
        [LS, LO].forEach(function (k, i) { if (keep[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, keep[i]); });
      }
    } catch (e) { g.ausnahme = false; }
    ok('G Erstattung verlorener Geräte, Fehler bei: ' + Object.keys(g).filter(function (k) { return !g[k]; }).join(', '), Object.keys(g).length === 8 && Object.keys(g).every(function (k) { return g[k]; }));
    /* W: Werkbank, Rezepte, Händler-Regal, Verkauf, Entwicklermodus (WERKSTATT.md 6, WAFFEN.md 4) */
    const MD = SP.MODULES, bench = SP.ui.bench, all$ = function (q) { return document.querySelectorAll(q).length; };
    SP.resetSave(); s = SP.save;
    ok('W neuer Spielstand kennt nur die Rezepte seiner Startwaffen', Object.keys(s.recipes).length === SP.START_GEAR.length && SP.START_GEAR.every(function (k) { return SP.knows(SP.parseKey(k).id); }) && SP.knownRecipes().length === SP.START_GEAR.length && s.dev === false && s.offer.length === 0 &&
      SP.recipeList().length === Object.keys(MD).filter(function (id) { return MD[id].from && !MD[id].einzel && MD[id].from.length < 4; }).length);
    clear({ 'strahl:1': 2, 'gewehr:1': 1, 'gewehr:2': 1, 'strahl_kanone:1': 1, 'strahl:10': 2 }); s.recipes = {};
    const W_c1 = SP.combine('strahl:1', 'strahl:1'), W_c2 = SP.combine('strahl:1', 'gewehr:1'), W_c3 = SP.combine('strahl:1', 'gewehr:2'), W_c4 = SP.combine('strahl:1', 'strahl_kanone:1'),
      W_c5 = SP.combine('strahl:10', 'strahl:10'), W_c6 = SP.combine('eis:1', 'flamme:1'), W_c7 = SP.combine('strahl:1', 'strahl:2');
    ok('W Ergebnisabfrage: Stufe, unbekannte Fusion', W_c1.ok && W_c1.kind === 'level' && W_c1.key === 'strahl:2' && W_c1.known && W_c2.ok && W_c2.kind === 'fusion' && W_c2.id === 'strahl_gewehr' && W_c2.key === 'strahl_gewehr:1' && !W_c2.known);
    ok('W Ergebnisabfrage: ungültig, mit Grund', W_c3.ok && W_c3.uneven && W_c3.key === 'strahl_gewehr:2' && W_c4.why === 'nofusion' && W_c5.why === 'max' && W_c6.why === 'nofusion' && W_c7.uneven && W_c7.key === 'strahl:3' &&
      W_c4.grund === 'nichts' && W_c6.grund === 'kern' && !SP.combine('strahl:2', 'strahl_kanone:1').ok);
    bench.set('strahl:1', 'strahl_kanone:1'); SP.ui.show('werkstatt'); SP.ui.wsTab('werkbank'); SP.ui.actions.benchTry(); const W_mBank = (document.querySelector('.b-msg') || {}).textContent;
    bench.set(null, null); SP.ui.wsTab('lager'); bench.quick('strahl:1', 'strahl_kanone:1'); SP.ui.show('menu'); const W_mLager = document.getElementById('toast').textContent;
    ok('W Werkbank und Ziehen im Lager melden bei Ungültigem denselben Satz', W_mBank === bench.grund('nichts') && W_mLager === W_mBank);
    s.credits = 0; was = snap(); r = act.craft('strahl:1', 'strahl_kanone:1');
    ok('W ungültige Kombination verbraucht nichts', !r.ok && r.why === 'nofusion' && r.grund === 'nichts' && snap() === was && act.craft('kanone:1', 'strahl:1').why === 'none' && snap() === was);
    r = act.craft('strahl:1', 'gewehr:1');
    ok('W Bauen enthüllt das Rezept und trägt es ein, kostenlos', r.ok && r.fresh && r.kind === 'fusion' && r.key === 'strahl_gewehr:1' && SP.knows('strahl_gewehr') && s.credits === 0 && SP.combine('strahl:1', 'gewehr:1').known && n('strahl:1') === 1 && n('gewehr:1') === 0);
    SP.invAdd('gewehr', 1, 1); r = act.craft('strahl:1', 'gewehr:1');
    const W_wk = r.ok && !r.fresh && n('strahl_gewehr:1') === 2; r = act.craft('strahl_gewehr:1', 'strahl_gewehr:1');
    ok('W bekanntes Rezept ist nicht mehr neu; zwei gleiche ergeben die nächste Stufe', W_wk && r.ok && r.kind === 'level' && r.key === 'strahl_gewehr:2' && !r.fresh);
    clear({ 'strahl_gewehr:1': 1 }); s.recipes = {};
    const W_bd = SP.breakdown('strahl_gewehr:1'); r = act.unfuse('strahl_gewehr:1');
    ok('W Zerlegen verrät die Zutaten: Rezept wird bekannt', !W_bd.known && W_bd.unfuse.length === 2 && W_bd.split === null && SP.breakdown('strahl_gewehr:3').split === 'strahl_gewehr:2' && r.ok && r.fresh && SP.knows('strahl_gewehr') && n('strahl_gewehr:1') === 0);
    s.recipes = {};
    ok('W Besitz = bekannt (gefundene Waffe)', act.collectWeapon('strahl_streu', 1).ok && SP.knows('strahl_streu') && !SP.knows('strahl_gewehr') && act.learn('strahl_gewehr').ok && act.learn('strahl_gewehr').why === 'known' && act.learn('strahl').why === 'none');
    const oldOk = SP.importSave(JSON.stringify({ v: 3, eco: 1, credits: 5, inv: { 'strahl_gewehr:2': 1, 'strahl:1': 1, 'strahl_gewehr_streu:1': 1 }, slots: ['strahl_gewehr_streu:1'], recipes: { strahl_streu: 1, nix: 1, pistole: 1, constructor: 1 }, offer: ['strahl_gewehr', 'stoss_gewehr_welle', 'stoss_gewehr_welle', 'flak', 'nix', 7], bau: 1 }));   // flak trägt ein Gegner: kein Angebot
    s = SP.save;
    ok('W alter Stand kennt die Rezepte seiner Waffen; recipes und offer werden geprüft übernommen', oldOk && SP.knows('strahl_gewehr') && SP.knows('strahl_gewehr_streu') && SP.knows('strahl_streu') && SP.knownRecipes().length === 5 && s.offer.join() === 'stoss_gewehr_welle' && s.dev === false && s.v === 4 &&
      SP.importSave(SP.exportSave()) && SP.knownRecipes().length === 5 && SP.save.offer.join() === 'stoss_gewehr_welle');
    SP.resetSave(); s = SP.save; s.credits = 4000;
    const W_pair = function (id) { return MD[id].from.length === 2; }, W_open0 = function (id) { return MD[id].from ? SP.fusionRoutes(id).some(function (r) { return r.every(W_open0); }) : MD[id].unlock === 0; };
    const of1 = SP.offer(), W_uniq = function (a) { return a.every(function (x, i) { return a.indexOf(x) === i; }); };
    ok('W Händler bietet 10 verschiedene unbekannte Rezepte, freigeschaltete zuerst, mindestens 5 Zweier', of1.length === 10 && SP.RECIPE_OFFER.size === 10 && W_uniq(of1) && of1.every(function (id) { return SP.recipeOf(id) && !SP.knows(id); }) &&
      of1.every(W_open0) && of1.filter(W_pair).length >= 5 && s.offer.join() === of1.join() && SP.offer().join() === of1.join());
    r = act.buyRecipe(of1[0]);
    const of2 = SP.offer(), W_other = SP.recipeList().filter(function (id) { return !SP.knows(id) && of2.indexOf(id) < 0; })[0];
    ok('W Rezeptkauf: Festpreis 400, sofort bekannt, Angebot rückt nach', r.ok && r.cost === 400 && SP.RECIPE_PRICE === 400 && s.credits === 3600 && SP.knows(of1[0]) && of2.length === 10 && W_uniq(of2) && of2.indexOf(of1[0]) < 0 &&
      of1.slice(1).every(function (id) { return of2.indexOf(id) >= 0; }));
    s.credits = 399; was = snap();
    ok('W Rezeptkauf scheitert ohne Credits, für Bekanntes und für nicht Angebotenes', act.buyRecipe(of2[0]).why === 'credits' && snap() === was && act.buyRecipe(of1[0]).why === 'known' && act.buyRecipe(W_other).why === 'nooffer' && act.buyRecipe('strahl').why === 'none' && snap() === was);
s.recipes = {}; s.offer = []; SP.recipeList().filter(function (id) { return !SP.nurBeute(id); }).slice(7).forEach(function (id) { SP.learn(id); });
    const W_few = SP.offer().length; SP.recipeList().forEach(function (id) { SP.learn(id); });
    ok('W mit 7 unbekannten zeigt das Angebot 7, mit keinem keines', W_few === 7 && SP.offer().length === 0);
    s.recipes = {}; s.inv = { 'kanone:1': 1, 'gewehr:1': 1, 'streu:1': 1, 'blase:1': 1, 'welle:2': 1 };
    const W_rng0 = SP.rng, W_roll = function (seed0) { let sd = seed0; SP.rng = function () { sd = (sd * 1103515245 + 12345) % 2147483648; return sd / 2147483648; }; act.missionEnd({ idx: 0, win: false, credits: 0 }); SP.rng = W_rng0; return s.offer.slice(); };
    const W_o1 = W_roll(5), W_o2 = W_roll(5), W_o3 = W_roll(9), W_mine = function (id) { return MD[id].from.every(function (b) { return ['kanone', 'gewehr', 'streu', 'blase', 'welle'].indexOf(b) >= 0; }); };
    s.offer = ['x']; act.missionEnd({ idx: 'test', win: true, credits: 0 });
    ok('W Angebot wird nach jedem Flug über SP.rng neu gezogen, mindestens 6 mit dem Besitz baubar', W_o1.length === 10 && W_o1.join() === W_o2.join() && W_o1.join() !== W_o3.join() && W_o1.filter(W_mine).length >= 6 && W_o3.filter(W_mine).length >= 6 && s.offer.join() === 'x');
    /* Angebot zum Bauen (SP.quote) und sein Vollzug (act.build) */
    clear({ 'strahl:2': 2, 'gewehr:2': 1, 'streu:2': 1, 'strahl:1': 1, 'gewehr:1': 1 }); s.recipes = {}; s.offer = []; s.slots[0] = 'strahl:2'; s.credits = 100000; s.completed = {};
    const W_b0 = act.build({ make: 'strahl_gewehr:1' }).why === 'unknown' && SP.quote({ make: 'nix:1' }).why === 'none' && SP.quote({ make: 'strahl:1' }).why === 'locked' && SP.quote({ raise: 'strahl:9' }).why === 'none';
    s.completed = { 0: 1 }; SP.learn('strahl_gewehr'); SP.learn('strahl_gewehr_streu');
    let W_q = SP.quote({ make: 'strahl_gewehr:1' });
    const W_b1 = W_q.ok && W_q.price === 0 && W_q.uses.length === 2 && W_q.buys.length === 0 && W_q.key === 'strahl_gewehr:1';
    W_q = SP.quote({ make: 'strahl_gewehr_streu:2' }); r = act.build({ make: 'strahl_gewehr_streu:2' });
    ok('W Angebot: nur Bekanntes; Lager geht vor Kauf, der Zwischenschritt wird mitgebaut, Ausgerüstetes bleibt', W_b0 && W_b1 && W_q.ok && W_q.price === 0 && r.ok && r.key === 'strahl_gewehr_streu:2' && r.price === 0 && n('strahl_gewehr_streu:2') === 1 && n('strahl:2') === 1 && s.slots[0] === 'strahl:2' &&
      n('gewehr:2') === 0 && n('streu:2') === 0 && n('strahl:1') === 1 && s.credits === 100000);
    W_q = SP.quote({ make: 'strahl_gewehr:2' }); r = act.build({ make: 'strahl_gewehr:2' });
    ok('W Angebot = Abbuchung: gemischt aus Lager und Kauf, andere Fusionen und Ausgerüstetes unberührt', W_q.ok && W_q.price === MD.strahl.price + MD.gewehr.price && W_q.uses.length === 2 && W_q.buys.length === 2 && r.ok && r.price === W_q.price && s.credits === 100000 - W_q.price &&
      n('strahl_gewehr:2') === 1 && n('strahl:1') === 0 && n('gewehr:1') === 0 && n('strahl:2') === 1 && s.slots[0] === 'strahl:2' && n('strahl_gewehr_streu:2') === 1);
    W_q = SP.quote({ make: 'strahl_gewehr:1' }); s.credits = W_q.price - 1; was = snap();
    ok('W zu wenig Credits: nichts ändert sich', W_q.price === MD.strahl.price + MD.gewehr.price && SP.quote({ make: 'strahl_gewehr:1' }).why === 'credits' && act.build({ make: 'strahl_gewehr:1' }).why === 'credits' && snap() === was);
    clear({ 'strahl:1:1:0': 1, 'strahl:1': 1 }); s.credits = 50000;
    W_q = SP.quote({ raise: 'strahl:1' }); r = act.build({ raise: 'strahl:1:1:0' });
    ok('W Waffen mit Upgrades sind keine Zutat; die aufgewertete behält ihre', W_q.ok && W_q.price === MD.strahl.price && W_q.uses.length === 0 && r.ok && r.price === 0 && r.key === 'strahl:2:1:0' && n('strahl:2:1:0') === 1 && n('strahl:1') === 0 && s.credits === 50000 && s.ups.rate === SP.save.ups.rate);
    clear({ 'blase:1:0:2': 1, 'laser:1': 1 }); s.slots[1] = 'blase:1:0:2'; s.credits = 50000;
    r = act.build({ raise: 'blase:1:0:2', slot: 1 });
    ok('W ausgerüstete Waffe steigt an ihrem Platz auf', r.ok && r.price === MD.blase.price && s.slots[1] === 'blase:2:0:2' && n('blase:2:0:2') === 1 && n('blase:1:0:2') === 0 && s.credits === 50000 - MD.blase.price && n('laser:1') === 1);
    clear({ 'strahl:3': 1, 'strahl:2': 1, 'strahl:1': 1 }); s.credits = 500000; s.bought = {}; s.completed = { 0: 1, 1: 1, 2: 1 };   // Händler bis Stufe 4
    W_q = SP.quote({ raise: 'strahl:3' }); r = act.build({ raise: 'strahl:3' });
    const W_m1 = W_q.ok && W_q.price === MD.strahl.price && W_q.uses.length === 2 && r.ok && r.key === 'strahl:4' && Object.keys(s.inv).join() === 'strahl:4' && s.credits === 500000 - MD.strahl.price;
    s.bought = {}; W_q = SP.quote({ make: 'strahl:4' });
    ok('W mehrstufiger Aufbau aus gemischten Stufen; aus dem Nichts 2^(Stufe−1) Basiswaffen', W_m1 && W_q.ok && W_q.price === SP.unitPrice('strahl', 8) && W_q.price > 8 * MD.strahl.price && W_q.buys[0].n === 8 && W_q.uses.length === 0 && SP.quote({ raise: 'strahl:4' }).why === 'stage' &&
      !SP.quote({ make: 'strahl:' + (SP.WEAPON_MAX_LVL + 1) }).ok && SP.quote({ raise: 'strahl:' + SP.WEAPON_MAX_LVL }).why === 'none');
    /* Händler: Preis je Stufe, Höchststufe je Missionsstand, kein Umweg über Einzelkauf (SP.DEALER) */
    clear({ 'blase:1': 1 }); s.recipes = {}; s.credits = 1e8; s.completed = {}; SP.LEVELS.forEach(function (l) { s.completed[l.id] = true; }); s.bought = {};
    const D_top = SP.dealerCap(), D_cost = []; for (let l = 1; l <= D_top; l++) D_cost.push(SP.quote({ make: 'gewehr:' + l }).price);
    ok('P Preis steigt je Stufe: Stufe 2 kostet zwei Basiswaffen, danach steil', D_cost[0] === MD.gewehr.price && D_cost[1] === 2 * MD.gewehr.price && D_cost.slice(2).every(function (x, i) { return x >= 2.5 * D_cost[i + 1]; }));
    let D_ok = true, D_sell = true;
    for (let done = 0; done <= SP.LEVELS.length; done++) {   // alles einzeln kaufen, was der Händler je Missionsstand hergibt, und gratis verschmelzen
      s.completed = {}; SP.LEVELS.slice(0, done).forEach(function (l) { s.completed[l.id] = true; });
      if (!done) { s.inv = { 'blase:1': 1 }; s.bought = {}; }
      let guard = 0, paid = s.credits;
      while (act.buyWeapon('gewehr').ok && guard++ < 999);
      paid -= s.credits;
      for (let l = 1; l < SP.WEAPON_MAX_LVL; l++) while (n('gewehr:' + l) > 1) SP.merge('gewehr:' + l);
      let top = 0, worth = 0; Object.keys(s.inv).forEach(function (k) { const p = SP.parseKey(k); if (p.id === 'gewehr') { top = Math.max(top, p.lvl); worth += SP.sellValue(k); } });
      if (top !== SP.dealerCap() || act.buyWeapon('gewehr').why !== 'stock' || !/^(stage|stock)$/.test(SP.quote({ raise: 'gewehr:' + top }).why)) D_ok = false;
      if (!done && worth > paid) D_sell = false;
    }
    ok('P Höchststufe des Händlers ist auch mit Einzelkauf und eigenem Verschmelzen nicht zu umgehen', D_ok && D_top === SP.DEALER.cap[SP.DEALER.cap.length - 1]);
    clear({ 'gewehr:6': 2 }); s.credits = 0; r = act.build({ raise: 'gewehr:6' });
    ok('P eigene Funde verschmelzen über die Höchststufe hinaus, kostenlos', r.ok && r.key === 'gewehr:7' && r.price === 0);
    s.completed = {}; s.bought = {}; s.inv = { 'blase:1': 1 }; s.credits = 1e6;
    const D_a = act.build({ make: 'gewehr:2' }), D_b = act.sell('gewehr:2');
    ok('P Kaufen und Verkaufen bringt keinen Gewinn; der Zähler übersteht Export und Import', D_sell && D_a.ok && D_b.ok && D_b.gain < D_a.price && SP.importSave(SP.exportSave()) && SP.save.bought.gewehr === 2);
    s = SP.save;
    clear({ 'strahl:4': 1 }); s.completed = { 0: 1 }; s.bought = {};
    s.ups = { rate: 1, crit: 0 }; s.credits = 10000;
    const W_p0 = SP.quote({ up: 'rate', key: 'strahl:4' }).price; r = act.build({ up: 'rate', key: 'strahl:4' });
    const W_p1 = W_p0 === 0 && r.ok && r.key === 'strahl:4:1:0' && s.ups.rate === 0 && s.credits === 10000;
    r = act.build({ up: 'rate', key: 'strahl:4:1:0' });
    const W_p2 = r.ok && r.price === SP.upPrice('rate', 1) && r.price > 3000 && SP.upPrice('rate', 0) === 3000 && SP.upPrice('crit', 0) === 1600 && SP.upPrice('crit', 2) > SP.upPrice('crit', 1) && r.key === 'strahl:4:2:0' && s.credits === 10000 - r.price && s.ups.rate === 0;
    r = act.build({ up: 'crit', key: 'strahl:4:2:0' }); s.credits = 1799; was = snap();
    ok('W Upgrade an der Waffe: erst aus dem Lager, sonst gekauft (Preis steigt je eingebautem)', W_p1 && W_p2 && r.ok && r.price === 1600 && r.key === 'strahl:4:2:1' && act.build({ up: 'crit', key: 'strahl:4:2:1' }).why === 'credits' && snap() === was);
    const W_so = SP.shopOpen; SP.shopOpen = function () { return false; }; s.credits = 90000; s.inv['kanone:1'] = 2; was = snap();
    const W_zu = SP.quote({ up: 'crit', key: 'strahl:4:2:1' }).why === 'closed' && act.build({ make: 'strahl:1' }).why === 'closed' && act.sell('kanone:1').why === 'closed' && snap() === was && SP.quote({ raise: 'kanone:1' }).ok;
    SP.shopOpen = W_so;
    ok('W ohne Händler (SP.shopOpen) geht nur, was das Lager hergibt', W_zu && SP.shopOpen() === true);
    clear({ 'strahl:1': 1, 'gewehr:1': 1 }); s.slots[0] = 'strahl:1'; s.recipes = {};
    ok('W steckt die Zutat im Schiff, sagt es SP.combineUsesEquipped', SP.combineUsesEquipped('strahl:1', 'gewehr:1') && (s.slots[0] = null, !SP.combineUsesEquipped('strahl:1', 'gewehr:1')) && SP.combineUsesEquipped('gewehr:1', 'gewehr:1'));
    /* Verkaufen */
    clear({ 'strahl:2:1:1': 1, 'strahl_gewehr:3': 1, 'blase:1': 1 }); s.ups = { rate: 1, crit: 0 }; s.credits = 0;
    const W_vL = SP.roundPrice(0.5 * MD.strahl.price * 2), W_vR = SP.roundPrice(0.5 * (MD.gewehr.price + MD.strahl.price) * 4);
    ok('W Verkaufswert: halber Kaufpreis der Basiswaffen, je Stufe doppelt', SP.SELL === 0.5 && W_vL > 0 && SP.sellValue('strahl:2:1:1') === W_vL && SP.sellValue('strahl_gewehr:3') === W_vR && SP.sellValue('blase:1') === SP.roundPrice(MD.blase.price / 2) && SP.sellValue('nix:1') === 0);
    r = act.sell('strahl:2:1:1');
    ok('W Verkauf schreibt den Erlös gut, eingebaute Upgrades kommen zurück', r.ok && r.gain === W_vL && s.credits === W_vL && n('strahl:2:1:1') === 0 && s.ups.rate === 2 && s.ups.crit === 1);
    r = act.sell('rate', 2);
    ok('W lose Upgrades bringen einen festen Erlös', r.ok && r.gain === 2 * SP.UP_SELL && s.credits === W_vL + 2 * SP.UP_SELL && s.ups.rate === 0 && act.sell('rate').why === 'none' && act.sell('nix:1').why === 'none' && act.sell('strahl_gewehr:3', 2).why === 'none');
    s.slots[0] = 'blase:1'; was = snap();
    const W_l1 = act.sell('blase:1').why === 'last' && snap() === was && act.sell('strahl_gewehr:3').ok && n('strahl_gewehr:3') === 0;
    ok('W die letzte Waffe des Schiffs wird nicht verkauft', W_l1 && act.sell('blase:1').why === 'last' && n('blase:1') === 1 && s.slots[0] === 'blase:1');
    clear({ 'blase:1': 2, 'strahl:1': 1 }); s.slots[0] = 'blase:1'; s.slots[1] = 'strahl:1';
    const e1s = act.sell('blase:1').ok && s.slots[0] === 'blase:1' && n('blase:1') === 1;
    ok('W ein ausgerüstetes Exemplar geht erst weg, wenn kein freies mehr da ist', e1s && act.sell('blase:1').ok && s.slots[0] === null && s.slots[1] === 'strahl:1' && act.sell('strahl:1').why === 'last');
    /* Entwicklermodus */
    SP.resetSave(); s = SP.save;
    const W_df = SP.devForce; SP.devForce = null;
    const W_d0 = SP.dev(), W_g0 = act.devGive('strahl_gewehr').why;
    act.setDev(true);
    const W_d1 = SP.dev() && document.body.classList.contains('devmode') && SP.importSave(SP.exportSave()) && SP.save.dev === true;
    s = SP.save; SP.ui.show('werkstatt'); SP.ui.wsTab('buch');
    const devN = all$('[data-act="devRecipe"]'), menuT = getComputedStyle(document.querySelector('#scr-menu [data-arg="test"]')).display;
    SP.devForce = false; SP.ui.render();
    const W_d2 = SP.dev() === false && all$('[data-act="devRecipe"]') === 0;
    SP.devForce = null; act.setDev(false); SP.ui.render();
    ok('W Entwicklermodus: aus = keine Rezeptliste, kein Testgelände; an = alle Rezepte; ?dev= geht vor', W_d0 === false && W_g0 === 'locked' && W_d1 && devN === SP.recipeList().length && menuT !== 'none' && W_d2 && !SP.dev() && !document.body.classList.contains('devmode') &&
      all$('[data-act="devRecipe"]') === 0 && getComputedStyle(document.querySelector('#scr-menu [data-arg="test"]')).display === 'none' && act.build({ make: 'strahl_gewehr:1' }).why === 'unknown');
    SP.devForce = W_df;
    /* … und über die Oberfläche */
    clear({ 'strahl:1': 1, 'gewehr:1': 1, 'strahl_kanone:1': 1 }); s.recipes = {}; bench.set(null, null); SP.ui.wsTab('werkbank');
    const W_u0 = all$('.b-sock') === 2 && all$('.b-sock.full') === 0 && all$('[data-act="fuse"]') === 0;
    const W_u1 = tap('[data-act="benchTile"][data-arg="strahl"]') && tap('[data-act="benchTile"][data-arg="strahl_kanone"]'), W_u1b = all$('.b-out.s-bad') === 1 && all$('[data-act="benchGo"]') === 0;
    const W_u2 = tap('.b-sock[data-arg="b"]') && all$('.b-sock.full') === 1 && tap('[data-act="benchTile"][data-arg="gewehr"]') && all$('.b-out.s-known') === 1 && n('strahl:1') === 1 && n('gewehr:1') === 1 && SP.knows('strahl_gewehr');
    SP.ui.halle.stop(); const W_u3 = tap('.b-act [data-act="benchGo"]'); SP.ui.halle.stop();
    ok('W Werkbank: Tipp-Tipp probiert, Antippen legt zurück, Ungültiges ist begründet, dann bauen', W_u0 && W_u1 && W_u1b && W_u2 && W_u3 && n('strahl_gewehr:1') === 1 && all$('.fit.gross') === 1);
    s.completed = { 0: 1 }; SP.ui.wsTab('meine');
    const W_k0 = tap('.recs.built [data-act="pickRecipe"][data-arg="strahl_gewehr"]') && bench.state().shop === 'meine' && all$('.recs.built .tile') === 1 && all$('[data-act="devRecipe"]') === 0 && document.querySelector('.b-count').textContent.indexOf('1 of ' + SP.recipeList().length) === 0;
    s.credits = 9000; s.completed = { 0: 1 }; SP.ui.render();
    const W_k1 = all$('.b-pick') === 1 && document.querySelector('.recs.built .t-price').textContent.indexOf(String(MD.strahl.price + MD.gewehr.price).slice(0, 1)) >= 0 && tap('[data-act="pickLvl"][data-arg="1"]') && bench.state().pick.lvl === 2 && tap('[data-act="pickLvl"][data-arg="-1"]');
    const W_k2 = tap('[data-act="pickBuild"]') && n('strahl_gewehr:1') === 2 && s.credits === 9000 - MD.strahl.price - MD.gewehr.price;
    SP.ui.wsTab('lager'); tap('[data-act="selW"][data-arg="strahl_gewehr:1"]');
    const W_k3 = tap('[data-act="raiseW"][data-arg="strahl_gewehr:1"]') && n('strahl_gewehr:2') === 1 && n('strahl_gewehr:1') === 0 && all$('.detail [data-vor]') >= 3 && tap('[data-act="upAdd"][data-arg="crit|strahl_gewehr:2"]') && n('strahl_gewehr:2:0:1') === 1;
    ok('W Händler baut Entdecktes fertig (Preis auf der Kachel, Blatt mit Stufe); im Detailblatt Stufe und Upgrade direkt kaufen', W_k0 && W_k1 && W_k2 && W_k3 && all$('.dock-tab') >= 1);
    clear({ 'strahl:1': 1, 'gewehr:1': 1 }); s.slots[0] = 'strahl:1'; bench.set('strahl:1', 'gewehr:1'); SP.ui.wsTab('werkbank');
    const W_q1 = all$('.b-out.s-known') === 1 && tap('[data-act="benchAuch"]') && tap('.b-act [data-act="benchGo"]'), W_q2 = all$('.fit [data-act="fitDone"]') === 1;
    ok('W ausgerüstete Zutat: nur nach ausdrücklicher Wahl, das Ergebnis sitzt in ihrer Fassung', W_q1 && W_q2 && n('strahl_gewehr:1') === 1 && n('strahl:1') === 0 && s.slots[0] === 'strahl_gewehr:1');
    s.credits = 5000; s.recipes = {}; s.offer = []; SP.ui.wsTab('regal');
    const W_sh = all$('.recs [data-act="pickOffer"]'), W_first = W_sh ? document.querySelector('[data-act="buyRecipe"]').dataset.arg : '';
    tap('[data-act="buyRecipe"][data-arg="' + W_first + '"]');
    const W_sh2 = SP.knows(W_first) && s.credits === 4600 && SP.offer().length === 10 && bench.state().shop === 'rezepte' && all$('.tile.da.sel') === 1;
    clear({ 'laser:1': 2 }); s.slots[0] = 'laser:1'; s.credits = 0; SP.ui.wsTab('verkauf');
    tap('[data-act="sellTile"][data-arg="w|laser:1"]'); const W_z1 = n('laser:1') === 2 && all$('.korb.voll') === 1; tap('[data-act="sellGo"]');
    ok('W Händler: Regal mit 10 Rezepten, Kauf rückt nach; Verkaufen über den Korb', W_sh === 10 && W_sh2 && W_z1 && n('laser:1') === 1 && s.credits === SP.sellValue('laser:1') && all$('.korb.voll') === 0);
    bench.shop('waffen'); SP.ui.wsTab('lager'); SP.ui.show('menu');

    SP.resetSave();
    ok('E neuer Spielstand: ohne Geld, ohne Umrechnung', SP.save.credits === 0 && SP.START_CREDITS === 0 && SP.save.eco === SP.ECO.v && (SP.resetSave(), SP.save.credits === 0));
    s = SP.save;
    if (fassung !== 1) { SP.kampagneAufstellen(fassung); SP.resetSave(); }
    bloecke();   // Prüfungen aus js/tests/*

    SP.fx.deaths.check(ok);
    return ergebnis();
  }
})();
