/* Selbsttest „Veredelung" (?selftest=1; ENDLOS.md 10): Schlüssel, Kauf, Erstattung auf jedem Weg, Wirkung nur im Lauf, Gegner im
   gleichen Maß, Anzeige. t = { ok, near, tap }.
   SP.endlosVergleich(art, c, etappen) liefert die Tabelle „Kraft der Referenz gegen Kraft der Gegner" (auch für Bericht und Messung). */
(function () {
  'use strict';
  const SP = window.SP;

  /* Kampfkraft und Haltbarkeit der Referenz = Tabellenwert der Kampagne bei der Gefahr, bis zu der der Spieler sich über Stufen und
     Geräte mitentwickeln kann (höchstens G 10; mit Schiff und C unter 10 höchstens C + 1), mal Faktor ihrer Veredelung. */
  SP.endlosVergleich = function (art, c, etappen) {
    const S = SP.ENDLOS.steig, lin = function (z, g, geo) { const i = Math.min(z.length, Math.floor(g)) - 1, f = g - 1 - i, b = z[Math.min(z.length - 1, i + 1)]; return geo ? z[i] * Math.pow(b / z[i], f) : z[i] + (b - z[i]) * f; };
    return etappen.map(function (nr) {
      const g = SP.endlosGefahr(art, c, nr), R = SP.endlosReferenz(art, c, nr), L = SP.endlosPlan({ art: art, c: c, seed: 5, weg: [] }, nr, 0), k = Math.min(g, 10, art === 'schiff' && c < SP.LEVELS.length ? c + 1 : 10);
      const zehn = function (z, mehr, geo) { return g > z.length ? z[z.length - 1] + mehr * (g - z.length) : lin(z, g, geo); };
      return { nr: nr, g: g, einnahme: L.endlos.einnahme.gesamt, n: R.waffen.n, f: R.waffen.f, fg: R.geraete.f, leben: L.hpMul, boss: L.endlos.bossHp || Math.round(zehn(S.boss, S.bossMehr, true) * R.waffen.f), schaden: L.dmgMul,
        kraft: lin(S.leben, k, true) * R.waffen.f / L.hpMul, halt: lin(S.schaden, k, false) * R.geraete.f / L.dmgMul };
    });
  };

  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, near = t.near, tap = t.tap, A = SP.act, V = SP.ENDLOS.veredelung, js = JSON.stringify, keep = SP.exportSave(), UI = SP.ui, CO = SP.CO_SLOT;
    const q = function (x) { return document.querySelector(x); };
    /* Frischer Stand mit C Missionen; geld in der Kasse; inv und gear ersetzen das Lager */
    const stand = function (c, geld, inv, slots, gear) {
      SP.resetSave(); const s = SP.save; SP.LEVELS.slice(0, c).forEach(function (l) { s.completed[l.id] = true; }); s.unlocked = Math.min(SP.LEVELS.length, c + 1); s.credits = geld;
      if (inv) { s.inv = inv; Object.keys(inv).forEach(function (k) { const id = k.split(':')[0]; s.had[id] = 1; SP.learn(id); }); s.slots = s.slots.map(function (x, i) { return (slots || [])[i] || null; }); }
      if (gear) s.gear = gear;
      SP.fixSlots(); SP.fixFit(); return s;
    };
    const lauf = function (art) { return A.endlosStart(art || 'schiff', { ersetzen: true }).ok; };
    /* Geld und Veredelungskasse samt allem, was in Veredelungen steckt */
    const summe = function () { const s = SP.save; let n = SP.geld() + SP.fonds(); Object.keys(s.inv).forEach(function (k) { n += s.inv[k] * SP.vWert(SP.parseKey(k).v); }); Object.keys(s.gear).forEach(function (k) { n += s.gear[k] * SP.vWert(SP.parseGear(k).v); }); return n; };

    /* ---------- Schlüssel ---------- */
    let schlecht = 0; const alt = function (id, l, r, c, so) { return id + ':' + l + (r || c ? ':' + (r || 0) + ':' + (c || 0) : '') + (so < r ? ':' + so : ''); };
    [1, 7, 10].forEach(function (l) { [0, 3].forEach(function (r) { [0, 2].forEach(function (c) { [0, 1, 3].forEach(function (so) { [0, 1, 12, 123456].forEach(function (v) {
      const k = SP.key('laser', l, r, c, so, v), p = SP.parseKey(k), so2 = Math.min(r, so);
      if (p.lvl !== l || p.rate !== r || p.crit !== c || p.soll !== so2 || p.v !== v || SP.keyOf(p) !== k || (!v && k !== alt('laser', l, r, c, so))) schlecht++;
    }); }); }); }); });
    ok('VE Waffenschlüssel: hin und zurück gleich, ohne Veredelung zeichengleich wie bisher', !schlecht && SP.key('laser', 7, 0, 0, 0, 12) === 'laser:7:0:0::12' && SP.key('blase_gewehr', 2, 3, 1, 0, 12) === 'blase_gewehr:2:3:1:0:12');
    ok('VE Geräteschlüssel: hin und zurück gleich; Unsinn in der Veredelung zählt als keine oder wird begrenzt', SP.gearKey('panzer', 4) === 'panzer:4' && SP.gearKey('panzer', 4, 7) === 'panzer:4:7' && SP.parseGear('panzer:4:7').v === 7 && SP.parseGear('panzer:4').v === 0 && !SP.parseGear('panzer:4:7:1') &&
      ['x', '-3', '', 'NaN', '0'].every(function (x) { return SP.parseKey('laser:7:0:0::' + x).v === 0 && SP.parseGear('panzer:4:' + x).v === 0; }) && SP.parseKey('laser:7:0:0::1.9').v === 1 && SP.parseKey('laser:7:0:0::1e99').v === V.max && isFinite(SP.vWert(V.max)));
    let s = stand(5, 1234, { 'laser:7:2:1:0': 2, 'blase:1': 3, 'blase_gewehr:2:3:1': 1 }, ['laser:7:2:1:0', 'blase_gewehr:2:3:1'], { 'kapgen:2': 1, 'wkuehler:4': 2 });
    A.fitItem('kapgen:2', 0); SP.importSave(SP.exportSave()); const roh = SP.exportSave(); SP.importSave(roh);
    ok('VE Spielstand ohne Veredelung lädt zeichengleich', SP.exportSave() === roh && roh.indexOf('ueber') < 0);

    /* ---------- Kaufen ---------- */
    s = stand(5, 1e6, { 'laser:7': 1, 'laser:2:0:0::2': 1, 'blase:1': 2 }, ['laser:7', 'blase:1'], { 'panzer:2': 1, 'kapgen:4': 1, 'wkuehler:4': 1 }); A.fitItem('kapgen:4', 0); A.fitItem('wkuehler:4', 0);
    const vor0 = SP.exportSave();
    ok('VE ohne betretenen Lauf ist nichts zu veredeln, der Preis lässt sich trotzdem lesen', A.veredelWaffe('laser:7', 0).why === 'aus' && A.veredelGeraet('panzer:2').why === 'aus' && SP.vAngebot('w', 'laser:7').price === 5000 && SP.exportSave() === vor0);
    lauf(); s = SP.save; let r1 = A.veredelWaffe('laser:7', 0), r2 = A.veredelWaffe(r1.key, 0), r3 = A.veredelGeraet('kapgen:4', 0), r4 = A.veredelGeraet('panzer:2');
    ok('VE Schritt n auf n + 1 kostet 5 000 × (n + 1); die Waffe bleibt in ihrer Fassung, das Gerät am Schiff', r1.cost === 5000 && r2.cost === 10000 && r2.v === 2 && s.slots[0] === 'laser:7:0:0::2' && s.inv['laser:7:0:0::2'] === 1 && !s.inv['laser:7'] && r3.ok && SP.fitAt('vanguard', 'shield', 0) === 'kapgen:4:1' && r4.key === 'panzer:2:1' && s.credits === 1e6 - 25000 && SP.vWert(2) === 15000);
    const off = SP.shopOpen; SP.shopOpen = function () { return false; }; const zu = A.veredelWaffe('blase:1').why; SP.shopOpen = off; s.credits = 14999;
    ok('VE Händler zu, zu wenig Geld, falsche Fassung oder nichts da: nichts geschieht', zu === 'closed' && A.veredelWaffe(r2.key, 0).why === 'credits' && A.veredelWaffe(r2.key, 1).why === 'none' && A.veredelWaffe('blase_kanone:1').why === 'none' && A.veredelGeraet('kapgen:4:1').why === 'none' && s.credits === 14999);
    s.credits = 1e7; const g1 = A.build({ raise: 'laser:2:0:0::2', slot: -1 }), g2 = A.upItem('panzer:2:1'); s.ups.rate = 2; const g3 = A.applyUp(r2.key, 'rate', 0), g4 = A.setRate(g3.key, 0, 0), g5 = A.removeUp(g4.key, 'rate', 0);
    ok('VE Stufe heben, Upgrades ein- und ausbauen und Drosseln behalten die Veredelung', g1.key === 'laser:3:0:0::2' && g2.key === 'panzer:3:1' && g4.key === 'laser:7:1:0:0:2' && g5.key === r2.key && s.slots[0] === g5.key);

    s = stand(5, 1e6, { 'laser:7:2:0:1': 1, 'blase:1': 1 }, ['laser:7:2:0:1'], { 'kapgen:4': 1 }); A.fitItem('kapgen:4', 0); lauf(); s = SP.save; SP.fondsAendern(60000 - SP.fonds(), 0);
    const zg0 = summe(), za = A.veredelWaffe('laser:7:2:0:1', 0, 12), zb = A.entedelWaffe(za.key, 0, 10), zf = SP.fonds(), zc = A.entedelWaffe(zb.key, 0, 10), zd = A.veredelGeraet('kapgen:4', 0, 3), ze = A.entedelGeraet(zd.key, 0, 10);
    ok('VE Zurücknehmen gibt den vollen Preis zurück, zuerst in die Veredelungskasse; Fassung, Upgrades und Drosselung bleiben, mehr als alles geht nicht', za.v === 12 && zb.v === 2 && zb.back === SP.vWert(12) - SP.vWert(2) && zf === 60000 && zc.v === 0 && zc.key === 'laser:7:2:0:1' && s.slots[0] === zc.key && A.entedelWaffe(zc.key, 0, 1).why === 'none' && ze.key === 'kapgen:4' && SP.fitAt('vanguard', 'shield', 0) === 'kapgen:4' && summe() === zg0 && s.credits === 1e6);

    /* ---------- Erstattung ---------- */
    const weg = {}, pruef = function (name, inv, slots, tu, soll) {   // soll(r) = was außer der Veredelung noch fließt
      s = stand(6, 1e6, inv, slots); lauf(); const a = summe(), r = tu(), b = summe(), x = soll ? soll(r) : 0;
      weg[name] = !!r.ok && Math.abs(b - a - x) < 1e-6 ? r : (r.ok ? 'Differenz ' + (b - a - x) : r.why); return r;
    };
    const m1 = pruef('Verschmelzen', { 'laser:3:0:0::4': 1, 'laser:3:0:0::9': 1, 'blase:1': 1 }, [], function () { return A.merge('laser:3:0:0::4', 'laser:3:0:0::9'); });
    const m2 = pruef('Verschmelzen gleicher', { 'laser:3:0:0::4': 2, 'blase:1': 1 }, ['laser:3:0:0::4'], function () { return A.merge('laser:3:0:0::4'); }), m2s = SP.save.slots[0], m2c = SP.save.credits;
    pruef('Teilen', { 'laser:3:0:0::4': 1, 'blase:1': 1 }, ['laser:3:0:0::4'], function () { return A.split('laser:3:0:0::4'); }); const m3 = SP.save.credits;
    pruef('Fusion', { 'blase_gewehr:2:0:0::3': 1, 'laser:2:1:0::5': 1, 'blase:1': 1 }, [], function () { return A.fusePair('blase_gewehr:2:0:0::3', 'laser:2:1:0::5'); }); const m4 = SP.save.credits;
    pruef('Zerlegen', { 'rail:2:0:0::6': 1, 'blase:1': 1 }, [], function () { return A.unfuse('rail:2:0:0::6'); }); const m5 = SP.save.credits;
    pruef('Verkauf', { 'laser:3:0:0::4': 2, 'blase:1': 1 }, [], function () { return A.sell('laser:3:0:0::4', 2); }, function () { return 2 * SP.sellWert('laser:3'); });
    pruef('Kombinieren', { 'laser:3:0:0::4': 1, 'laser:2:0:0::2': 1, 'blase:1': 1 }, [], function () { return A.craft('laser:3:0:0::4', 'laser:2:0:0::2', -1); }, function (r) { return -r.price; }); const m6 = Object.keys(SP.save.inv).join();
    pruef('Werkbank', { 'laser:2:0:0::7': 2, 'blase:1': 1 }, [], function () { return A.labBuild('laser', 'laser', 3, false); }, function (r) { return -r.price; });
    const falsch = Object.keys(weg).filter(function (k) { return typeof weg[k] === 'string'; });
    ok('VE geht Veredeltes in etwas anderem auf, kommt der volle Preis genau einmal zurück (' + Object.keys(weg).join(', ') + ')' + (falsch.length ? ' – ' + falsch.map(function (k) { return k + ': ' + weg[k]; }).join('; ') : ''), !falsch.length && m2c === 1e6 + SP.vWert(4) && m3 === 1e6 + SP.vWert(4) && m4 === 1e6 + SP.vWert(3) + SP.vWert(5) && m5 === 1e6 + SP.vWert(6));
    ok('VE beim Verschmelzen bleibt die höhere Veredelung, auch über verschiedene Stufen', m1.key === 'laser:4:0:0::9' && m2.key === 'laser:4:0:0::4' && m2s === 'laser:4:0:0::4' && /laser:4:0:0::4/.test(m6));
    s = stand(6, 1e6, { 'laser:2:0:0::1': 1, 'laser:2': 2, 'laser:2:0:1': 1, 'blase_gewehr:2:0:0::1': 1, 'blase_gewehr:2': 1, 'blase:1': 1 }, ['laser:2', 'laser:2']);
    const nimmt = function (a, b, l, auch) { const x = SP.labQuote(a, b, l, auch); return x.ok + ' ' + x.uses.map(function (u) { return u.key; }).sort().join(' '); };
    ok('VE die Zutatenwahl nimmt Unveredeltes zuerst, selbst wenn es am Schiff sitzt; Veredeltes nur, wenn sonst nichts da ist', SP.findKey('laser', 2) === 'laser:2:0:1' && SP.mergePartner('laser:2:0:1') === 'laser:2' && nimmt('blase_gewehr', 'laser', 2) === 'true blase_gewehr:2 laser:2:0:1' && nimmt('laser', 'laser', 3, true) === 'true laser:2 laser:2:0:1' && SP.quote({ raise: 'laser:2:0:1' }).uses.every(function (u) { return u.key.indexOf('::') < 0; }) &&
      (function () { SP.save.inv = { 'blase_gewehr:2:0:0::1': 1, 'laser:2:0:0::3': 1, 'laser:2:0:0::1': 1, 'blase:1': 1 }; SP.fixSlots(); return nimmt('blase_gewehr', 'laser', 2) === 'true blase_gewehr:2:0:0::1 laser:2:0:0::1' && SP.findKey('laser', 2) === 'laser:2:0:0::1'; })());

    /* Verkaufsliste und Rücknahme */
    s = stand(6, 1e6, { 'laser:3:0:0::4': 2, 'blase:1': 1 }, ['blase:1'], { 'panzer:2:3': 2, 'panzer:2': 1 }); lauf(); let vor = SP.exportSave(), sa = A.sellAll({ 'w|laser:3:0:0::4': 1, 'g|panzer:2:3': 2 });
    const erl = SP.sellWert('laser:3') + 2 * SP.itemWert('panzer:2') + SP.vWert(4) + 2 * SP.vWert(3), sellOk = sa.ok && sa.gain === erl && SP.save.credits === 1e6 + erl && !SP.save.gear['panzer:2:3'] && SP.save.gear['panzer:2'] === 1, un1 = A.undo().ok && SP.exportSave() === vor;
    ok('VE Sammelverkauf: Erlös und Erstattung genau einmal; die Rücknahme nimmt beides zurück', sellOk && un1);
    s = stand(6, 1e6, { 'blase_gewehr:2:0:0::3': 1, 'laser:2:0:0::5': 1, 'blase:1': 1 }, []); SP.learn('rail'); lauf(); vor = SP.exportSave(); const inh = function () { return js([SP.save.inv, SP.save.credits, SP.save.slots, SP.save.ups]); }, v0 = inh(), c1 = A.craft('blase_gewehr:2:0:0::3', 'laser:2:0:0::5', -1), un2 = c1.ok && SP.undoKind() === 'craft' && A.undo().ok && inh() === v0;
    const c2 = A.craft('blase_gewehr:2:0:0::3', 'laser:2:0:0::5', -1); SP.save.credits = 100;
    ok('VE Kombinieren zurücknehmen nimmt auch die Erstattung zurück – ist sie schon ausgegeben, geht es nicht mehr', un2 && c2.ok && SP.undoKind() === '');
    s = stand(6, 1e6, { 'laser:3:0:0::4': 1, 'blase:1': 2 }, []); A.sellAll({ 'w|laser:3:0:0::4': 1 }); const kIn = SP.undoKind(); lauf('neu');
    ok('VE was in der Kampagne geschah, nimmt ein Lauf von null nicht zurück', kIn === 'sell' && SP.undoKind() === ''); A.endlosEnde('neu');

    /* Kassengrenze: Was nicht passt, wartet und geht nicht verloren */
    s = stand(6, SP.ECO.cap - 1000, { 'laser:3:0:0::700': 1, 'laser:3': 1, 'blase:1': 1 }, []); lauf(); const w0 = summe() ; A.split('laser:3:0:0::700'); const w1 = summe(), voll = SP.save.credits === SP.ECO.cap && SP.save.ueber === SP.vWert(700) - 1000;
    SP.importSave(SP.exportSave()); const w2 = summe(); A.endlosBetreten('schiff'); const kauf = A.veredelWaffe('laser:3'), w3 = summe();
    ok('VE übersteigt eine Erstattung die Kassengrenze, bleibt der Rest stehen und rückt nach', voll && w0 === w1 && w1 === w2 && kauf.ok && w3 === w1 && SP.save.credits === SP.ECO.cap);

    /* Mehrere Schiffe: Ein Exemplar steht in zweien */
    s = stand(6, 1e7, { 'laser:3': 1, 'blase:1': 1 }, ['laser:3'], { 'kapgen:2': 1, 'wkuehler:2': 1 }); A.fitItem('kapgen:2', 0); A.fitItem('wkuehler:2', 0); A.buyShip('corsair'); s = SP.save;
    const dort = function () { return [s.ships.vanguard.slots ? s.ships.vanguard.slots[0] : s.slots[0], s.ships.vanguard.fit.shield[0], s.ships.vanguard.fit.wcool[0]].join(); }, d0 = dort(); lauf(); s = SP.save;
    const i1 = s.slots.indexOf('laser:3'), a0 = summe(); A.veredelWaffe('laser:3', i1); A.veredelGeraet('kapgen:2', s.ships.corsair.fit.shield.indexOf('kapgen:2')); A.veredelGeraet('wkuehler:2', s.ships.corsair.fit.wcool.indexOf('wkuehler:2'));
    ok('VE ein Exemplar in mehreren Schiffen: Beide tragen danach das veredelte, bezahlt wird einmal', d0 === 'laser:3,kapgen:2,wkuehler:2' && dort() === 'laser:3:0:0::1,kapgen:2:1,wkuehler:2:1' && summe() === a0 && s.inv['laser:3:0:0::1'] === 1 && s.gear['kapgen:2:1'] === 1);
    A.equip('blase:1', i1 ? 0 : 1); A.sell('laser:3:0:0::1', 1); ok('VE verkauft ist es in beiden fort, erstattet wird einmal', dort().indexOf('laser') < 0 && s.slots.indexOf('laser:3:0:0::1') < 0 && summe() === a0 + SP.sellWert('laser:3'));

    /* Zufällige Folgen: Geld samt Veredelungen ändert sich nur um Preise und Erlöse */
    const wild = SP.withRng(20261224, function () {
      s = stand(10, 4e8, { 'laser:2': 6, 'blase_gewehr:2': 6, 'blase:1': 8, 'blase_streu:3:2:1': 2, 'blase_kanone:2': 4, 'rail:2': 2 }, ['laser:2', 'blase_gewehr:2'], { 'kapgen:2': 2, 'panzer:1': 3, 'kuehler:2': 2, 'wkuehler:1': 3, 'schub:3': 2 });
      SP.recipeList().forEach(SP.learn); SP.save.ups.rate = SP.save.ups.crit = 20; A.buyShip('corsair'); lauf(); SP.fondsAendern(3e5, 0); const topf = SP.fonds() + SP.fondsDrin(); const zieh = function (l) { return l[Math.floor(SP.rng() * l.length)]; }, nimm = [], zaehl = {};
      for (let i = 0; i < 3000; i++) {
        s = SP.save; if (!SP.endlosAktiv()) A.endlosBetreten('schiff');
        const ks = Object.keys(s.inv), gs = Object.keys(s.gear), k = zieh(ks), k2 = zieh(ks), g = zieh(gs), p = SP.parseKey(k), slot = SP.rng() < 0.5 ? s.slots.indexOf(k) : -1, w = zieh(['v', 'v', 'v', 'g', 'g', 'merge', 'split', 'fuse', 'unfuse', 'craft', 'lab', 'raise', 'upItem', 'buyW', 'buyG', 'sell', 'sellItem', 'sellAll', 'undo', 'undo', 'equip', 'unequip', 'fit', 'unfit', 'ship', 'laden', 'up', 'down', 'rate']);
        const a = summe(); let r = { ok: true }, x = 0, op = null;
        if (w === 'v') r = A.veredelWaffe(k, slot >= 0 ? slot : undefined);
        else if (w === 'g') r = g ? A.veredelGeraet(g, SP.rng() < 0.6 ? s.ships[s.ship].fit[SP.parseGear(g).d.art].indexOf(g) : undefined) : { ok: false };
        else if (w === 'merge') r = A.merge(k);
        else if (w === 'split') r = A.split(k);
        else if (w === 'fuse') r = A.fusePair(k, k2);
        else if (w === 'unfuse') r = A.unfuse(k);
        else if (w === 'craft') { r = A.craft(k, k2, slot); x = r.ok ? -r.price : 0; op = 1; }
        else if (w === 'lab') { r = A.labBuild(p.id, SP.parseKey(k2).id, p.lvl, SP.rng() < 0.5); x = r.ok ? -r.price : 0; op = 1; }
        else if (w === 'raise') { r = p.lvl < 6 ? A.build({ raise: k, slot: slot }) : { ok: false }; x = r.ok ? -r.price : 0; }
        else if (w === 'upItem') { r = g ? A.upItem(g) : { ok: false }; x = r.ok ? -r.cost : 0; }
        else if (w === 'buyW') { r = A.buyWeapon(zieh(['laser', 'blase_gewehr', 'blase', 'blase_kanone', 'blase_streu'])); x = r.ok ? -r.cost : 0; }
        else if (w === 'buyG') { r = A.buyItem(zieh(['kapgen', 'panzer', 'wkuehler', 'traktor'])); x = r.ok ? -r.cost : 0; }
        else if (w === 'sell') { r = A.sell(k, 1); x = r.ok ? SP.sellWert(k) : 0; }
        else if (w === 'sellItem') { r = g ? A.sellItem(g) : { ok: false }; x = r.ok ? SP.itemWert(g) : 0; }
        else if (w === 'sellAll') { const l = {}; l['w|' + k] = 1; x = SP.sellWert(k); if (g) { l['g|' + g] = 1; x += SP.itemWert(g); } r = A.sellAll(l); if (!r.ok) x = 0; op = 1; }
        else if (w === 'undo') { r = A.undo(); if (r.ok) x = -nimm.pop(); }
        else if (w === 'equip') { r = A.install(k, zieh([0, 1, 2])); op = 1; }
        else if (w === 'unequip') r = A.unequip(zieh([0, 1, 2]));
        else if (w === 'fit') r = g ? A.fitItem(g, SP.parseGear(g).d.art === 'wcool' ? zieh([0, 1, 2]) : undefined) : { ok: false };
        else if (w === 'unfit') r = A.unfitItem(zieh(['shield', 'armor', 'wcool']), 0);
        else if (w === 'ship') r = A.selectShip(s.ship === 'corsair' ? 'vanguard' : 'corsair');
        else if (w === 'laden') r.ok = SP.importSave(SP.exportSave());
        else if (w === 'up') r = A.applyUp(k, zieh(['rate', 'crit']), slot);
        else if (w === 'down') r = A.removeUp(k, zieh(['rate', 'crit']), slot);
        else r = A.setRate(k, zieh([0, 1, 2]), slot);
        if (r.ok) { zaehl[w] = (zaehl[w] || 0) + 1; if (op) nimm.push(summe() - a); }
        if (Math.abs(summe() - a - x) > 1e-6) return 'Schritt ' + i + ' ' + w + ' ' + k + ' ' + (g || '') + ': ' + (summe() - a - x);
        if (SP.fonds() + SP.fondsDrin() !== topf || SP.fondsDrin() > summe() - SP.geld() - SP.fonds()) return 'Schritt ' + i + ' ' + w + ': Geld der Veredelungskasse ist gewandert';
        const l = SP.save, zu = [l.slots].concat(Object.keys(l.ships).map(function (id) { return l.ships[id].slots || []; })).some(function (li) { return li.some(function (y) { return y && (!l.inv[y] || li.filter(function (z) { return z === y; }).length > l.inv[y]); }); });
        if (zu || Object.keys(l.inv).some(function (y) { return SP.keyOf(SP.parseKey(y)) !== y || !(l.inv[y] > 0); }) || Object.keys(l.gear).some(function (y) { const e = SP.parseGear(y); return !e || SP.gearKey(e.id, e.lvl, e.v) !== y || !(l.gear[y] > 0); })) return 'Schritt ' + i + ' ' + w + ': Lager oder Belegung ungültig';
      }
      const selten = ['v', 'g', 'merge', 'split', 'craft', 'lab', 'raise', 'sell', 'sellItem', 'sellAll', 'undo', 'ship', 'laden', 'unfuse'].filter(function (w) { return !(zaehl[w] > 5); });
      return selten.length ? 'zu selten: ' + selten.map(function (w) { return w + ' ' + (zaehl[w] || 0); }).join(', ') : '';
    });
    ok('VE 3 000 zufällige Handlungen erzeugen und verlieren kein Geld' + (wild ? ' – ' + wild : ''), !wild);

    /* Lauf von null und Andenken */
    s = stand(6, 777, { 'blase:1': 1 }, []); lauf('neu'); s = SP.save; s.credits = 1e6; s.inv['laser:3'] = 1; A.veredelWaffe('laser:3'); const le = SP.endlosLauf('neu'); le.sum.et = 6; le.nr = 7; A.endlosEnde('neu');
    const an = SP.endlosAndenken().filter(function (x) { return x.key === 'laser:3:0:0::1'; })[0], ak = an && A.endlosAndenken(an.key);
    ok('VE von null: Das Andenken kommt ohne Veredelung und ohne Erstattung in die Kampagne', !!an && ak.ok && SP.parseKey(ak.key).v === 0 && SP.save.credits === 777 && Object.keys(SP.save.inv).every(function (k) { return !SP.parseKey(k).v; }));

    /* ---------- Wirkung ---------- */
    s = stand(6, 1e7, { 'laser:7:2:1:0:12': 1, 'flammenwerfer:4:0:0::3': 1, 'blase_streu:6:0:0::5': 1, 'explosiv:3:0:0::4': 1, 'blase:1': 1 }, [], { 'panzer:2:5': 2, 'kapgen:3:4': 1, 'schnell:1:2': 1, 'kuehler:2:3': 1, 'energie:2:3': 1, 'repair:2:5': 1, 'schub:2:7': 1, 'traktor:4:9': 1, 'copilot:2:6': 1, 'wkuehler:4:10': 2 });
    SP.newShip('aegis'); A.selectShip('aegis'); s = SP.save; const fit = s.ships.aegis.fit; [['armor', 0, 'panzer:2:5'], ['armor', 1, 'panzer:2:5'], ['shield', 0, 'kapgen:3:4'], ['shield', 1, 'schnell:1:2'], ['cooler', 0, 'kuehler:2:3'], ['gen', 0, 'energie:2:3'], ['repair', 0, 'repair:2:5'], ['copilot', 0, 'copilot:2:6'], ['wcool', 0, 'wkuehler:4:10'], ['wcool', CO, 'wkuehler:4:10']].forEach(function (x) { fit[x[0]][x[1]] = x[2]; }); SP.fixFit();
    s.slots = s.slots.map(function (x, i) { return ['laser:7:2:1:0:12', 'flammenwerfer:4:0:0::3', 'blase_streu:6:0:0::5', 'explosiv:3:0:0::4'][i] || (i === CO ? 'blase:1' : null); }); SP.fixSlots();
    const nackt = function (o) { return js(o, function (k, v) { return k === 'key' || k === 'name' ? undefined : v; }); }, werte = function () { const st = SP.shipStats(SP.save.ship); return { st: st, w: SP.shipLoadout(st) }; }, mitV = werte(), textV = nackt(mitV);
    const strip = SP.exportSave().replace(/(:\d+:\d+:\d*):\d+"/g, '$1"').replace(/(panzer|kapgen|schnell|kuehler|energie|repair|schub|traktor|copilot|wkuehler)(:\d):\d+"/g, '$1$2"'), voll2 = SP.exportSave(); SP.importSave(strip); const ohne = werte(); SP.importSave(voll2);
    ok('VE ohne betretenen Lauf rechnen Schiff und Waffen, als gäbe es keine Veredelung', mitV.w.length === 5 && mitV.w[0].name.indexOf('+') > 0 && nackt(ohne) === textV && !('coV' in mitV.st) && !('kuehlV' in mitV.st));
    lauf(); const L = werte(), st0 = ohne.st, st1 = L.st, gleich = ['rate', 'count', 'salvo', 'draw', 'speed', 'range', 'reach', 'pierce', 'explode', 'heatBase', 'heatShot', 'chain', 'crit', 'size', 'width', 'shown', 'stoss'];
    const fak = { laser: 1 + 0.2 * 12, flammenwerfer: 1 + 0.2 * 3, blase_streu: 2, explosiv: 1.8, blase: 1 + 0.2 * 6 };
    ok('VE im Lauf wächst nur der Schaden samt Brand um 1 + 0,2 × n; Hitze, Energie, Geschosszahl und Reichweite bleiben', L.w.every(function (w, i) { const o = ohne.w[i], f = fak[w.id]; return w.id === o.id && near(w.dmg, o.dmg * f) && near(w.burn, o.burn * f) && near(w.dps, o.dps * f) && gleich.every(function (k) { return js(w[k]) === js(o[k]); }); }));
    ok('VE Hülle, Schild und Aufladung wachsen als Ganzes (zwei Panzerplatten +5 zählen +10)', near(st1.hull, st0.hull * 3) && near(st1.shield, st0.shield * 1.8) && near(st1.regen, st0.regen * 1.4));
    ok('VE Kühler, Energiegenerator und Reparatur: der Beitrag des Geräts wächst um 1 + 0,2 × n, der Verbrauch bleibt', near(st1.repair, st0.repair * 2) && near(st1.cool - st0.cool, 10.8 * 0.6 * st0.cool / (SP.SHIPS.aegis.cool + 10.8)) && near(st1.energyGen - st0.energyGen, 10 * 0.6 * (st0.energyGen - (SP.SHIPS.aegis.strom || 0)) / (SP.ENERGY.gen + 10))   /* strom ist ein fester Zuschlag des Schiffs (ship-traits.js) */ && ['drawBoost', 'drawShield', 'drawRepair', 'drawMagnet', 'drawCo', 'energyCap', 'sDelay', 'rate', 'dmg', 'crit', 'cd'].every(function (k) { return st0[k] === st1[k]; }));
    ok('VE Waffenkühler: mehr Wirkung, nie über 90 %; auch in der Kanzel', near(L.w[L.w.length - 1].cut, 0.8) && L.w.filter(function (w) { return near(w.cut, 0.8); }).length === 2 && SP.vKuehl(1, V.max) < 0.9 && SP.vKuehl(0, 5) === 0);
    const coW = function (k, sitz) { const x = SP.save; x.slots[CO] = k; x.inv[k] = 1; const alt2 = x.ships.aegis.fit.copilot[0]; x.gear[sitz] = 1; x.ships.aegis.fit.copilot[0] = sitz; const st = SP.shipStats('aegis'), d = SP.shipLoadout(st).filter(function (w) { return w.co; })[0].dmg; x.ships.aegis.fit.copilot[0] = alt2; return d; }, k0 = coW('blase:1', 'copilot:2');
    ok('VE Kanzel: Veredelung von Sitz und Waffe zählen zusammen, nicht miteinander malgenommen', near(coW('blase:1:0:0::4', 'copilot:2') / k0, 1.8) && near(coW('blase:1', 'copilot:2:6') / k0, 2.2) && near(coW('blase:1:0:0::4', 'copilot:2:6') / k0, 3));
    const gz = function (id, v) { return SP.vMalX(SP.parseGear(SP.gearKey(id, 4, v))); };
    ok('VE Düsen und Traktorstrahl nähern sich einem Höchstwert, jeder Schritt bringt noch etwas', ['schub', 'manoever', 'traktor'].every(function (id) { const max = 1 + V.grenze.plus[SP.ITEMS[id].wert]; return gz(id, 0) === 1 && near(gz(id, 10), 1 + (max - 1) / 2) && gz(id, 100) > gz(id, 99) && gz(id, V.max) < max; }));
    A.endlosVerlassen(); const aus = nackt(werte()); A.endlosBetreten('schiff'); const wieder = nackt(werte()); A.endlosVerlassen(); const nochmal = nackt(werte());
    ok('VE Betreten und Verlassen schalten sofort um, kein Wert bleibt hängen', SP.vWirkt(3) === false && nochmal === aus && wieder !== aus);
    SP.save.dev = true; A.endlosBetreten('schiff'); const P = SP.pruefstand, pan = P.betreten(), pk = js(P.jetzt()), pst = pan && nackt(werte()), pakt = SP.endlosAktiv(); P.verlassen(); const zur = SP.endlosAktiv() === 'schiff' && nackt(werte()) === wieder;
    ok('VE Prüfstand: rechnet ohne Veredelung und legt sie nicht ab; danach ist der Lauf wieder betreten', pan && pakt === null && !/::\d|(panzer|kapgen):\d:\d/.test(pk) && pst.indexOf('coV') < 0 && zur);
    const X = SP.range, cv = document.createElement('canvas'); { const auf = X.open({ canvas: cv, w: 300, h: 500, zoom: 1, weapon: 'laser:7:2:1:0:12', target: 'ziel', foot: 40 }), sd = auf && X.state().weapons[0].dmg, sd1 = SP.buildWeapon('laser:7:2:1:0:12', SP.shipStats(SP.save.ship)).dmg; X.close(); A.endlosVerlassen(); const auf2 = X.open({ canvas: cv, w: 300, h: 500, zoom: 1, weapon: 'laser:7:2:1:0:12', target: 'ziel', foot: 40 }), sd2 = auf2 && X.state().weapons[0].dmg; X.close(); ok('VE Schießstand: im Lauf mit, in der Kampagne ohne Veredelung (' + Math.round(sd) + ' / ' + Math.round(sd2) + ')', auf && auf2 && sd > 0 && near(sd / sd2, 3.4) && sd1 > 0); }

    /* ---------- Gegner im gleichen Maß ---------- */
    const bis = []; for (let i = 1; i <= 260; i++) bis.push(i); bis.push(500, 1000, 3000, 10000);
    const arten = [['schiff', 3], ['schiff', 6], ['schiff', 10], ['neu', 3], ['neu', 10]], bruch = [];
    arten.forEach(function (a) {
      const T = SP.endlosVergleich(a[0], a[1], bis);
      T.forEach(function (z, i) {
        const v = T[i - 1], n = a.join(' ') + ' Etappe ' + z.nr;
        if (Object.keys(z).some(function (k) { return !isFinite(z[k]); })) bruch.push(n + ' nicht endlich');
        if (z.einnahme > SP.ECO.cap + 10) bruch.push(n + ' Einnahme über der Kassengrenze');
        if (v && z.nr === v.nr + 1) {
          if (z.f < v.f || z.leben < v.leben || z.schaden < v.schaden || z.boss < v.boss * 0.9999) bruch.push(n + ' Gegner werden schwächer');
          if (z.kraft > v.kraft + 0.002 || z.halt > v.halt + 0.002) bruch.push(n + ' Verhältnis steigt');
          if (z.g > 10 && v.g > 10 && (z.kraft < v.kraft * 0.93 || z.halt < v.halt * 0.95)) bruch.push(n + ' Verhältnis springt');
        }
      });
    });
    ok('VE Gegner wachsen im gleichen Maß: Die Referenz fällt über G 10 langsam zurück, nie steigt oder springt ihr Verhältnis, alles bleibt endlich bis Etappe 10 000' + (bruch.length ? ' – ' + bruch.slice(0, 5).join('; ') + ' (' + bruch.length + ')' : ''), !bruch.length);
    ok('VE die Gegner rechnen mit Preis und Wirkung des Veredelns: vFuer ist die Umkehrung der Preise', [0, 1, 7, 50, 1000].every(function (n) { return near(SP.vFuer(SP.vWert(n)), n); }) && SP.endlosReferenz('neu', 10, 1).waffen.f === 1);
    const plan = function () { return js([1, 7, 40].map(function (nr) { return SP.endlosPlan({ art: 'schiff', c: 6, seed: 99, weg: [] }, nr, 0); })); }, pl = plan(); s = stand(3, 5, { 'blase:1': 1 }, ['blase:1']); const pl2 = plan(); lauf('neu');
    ok('VE gleicher Startwert, gleicher Plan – mit jeder Ausrüstung', pl === pl2 && pl === plan()); A.endlosEnde('neu');

    /* ---------- Anzeige ---------- */
    s = stand(6, 1e6, { 'laser:7:0:0::12': 2, 'blase:1': 1 }, ['laser:7:0:0::12'], { 'panzer:2:5': 1, 'kapgen:2:3': 1 }); A.fitItem('kapgen:2:3', 0);
    const blatt = function () { const e = q('#ws-detail'); return e ? e.textContent.replace(/\u00ad/g, '') : ''; };
    UI.show('menu'); UI.show('werkstatt'); UI.wsTab('lager'); UI.ws.select(null); UI.ws.pick('w|laser:7:0:0::12');
    const z0 = blatt(), kn0 = !!q('.v-kn'); lauf(); UI.show('werkstatt'); UI.ws.select(null); UI.ws.pick('w|laser:7:0:0::12'); const z1 = blatt(), kn1 = q('.v-kn'), kach = q('.inv [data-arg="laser:7:0:0::12"] .t-lv').textContent;
    ok('VE Waffenblatt: Knoten mit Preis und wirklichem Zuwachs nur im Lauf, sonst der Hinweis, wo sie wirkt [' + (/Refine \+13.{0,60}/.exec(z1) || [''])[0] + '|' + kach + '|' + !kn0 + !!kn1 + ']', /Refinement \+12 only works in Endless mode/.test(z0) && !kn0 && !!kn1 && /Refine \+13/.test(z1) && /65.000/.test(z1) && /\+5\.9% damage/.test(z1) && kach === '7 +12');
    const c0 = SP.save.credits, tipp = tap('.v-kn'), neuK = SP.save.inv['laser:7:0:0::13'];
    ok('VE ein Tipp veredelt genau ein Exemplar, das Blatt bleibt darauf', tipp && neuK === 1 && SP.save.inv['laser:7:0:0::12'] === 1 && SP.save.credits === c0 - 65000 && /Refine \+14/.test(blatt()));
    /* Mehrere Schritte auf einmal: Preis vorher, eine Buchung, „Max" bis zum letzten Credit */
    const kM = 'laser:7:0:0::12', zehn = SP.vWert(22) - SP.vWert(12); UI.ws.select(null); UI.ws.pick('w|' + kM); const mz = q('.v-mehr').textContent, m0 = SP.save.credits; SP.save.credits = zehn + 5; UI.render();
    const pz = SP.vAngebot('w', kM, undefined, 10), pm = SP.vAngebot('w', kM, undefined, 'max'); tap('.v-mehr [data-arg$="#10"]'); const n22 = SP.save.inv['laser:7:0:0::22'] === 1 && SP.save.credits === 5;
    SP.save.credits = 1e6; const gm = SP.vAngebot('w', 'laser:7:0:0::22', undefined, 'max'), rm = A.veredelWaffe('laser:7:0:0::22', undefined, 'max'), rest = SP.save.credits, arm = A.veredelWaffe(rm.key, undefined, 10); SP.save.credits = m0;
    ok('VE „+10" und „Max": Preis steht vorher da und wird genau so gebucht; Max nimmt, was das Geld hergibt, zu teuer geschieht nichts', /\+10/.test(mz) && /−10/.test(mz) && /Max/.test(mz) && pz.ok && pz.price === zehn && pm.n === 10 && n22 && rm.ok && rm.v === 22 + gm.n && rest === 1e6 - gm.price && rest < SP.vPreis(rm.v) && gm.price === SP.vWert(rm.v) - SP.vWert(22) && arm.why === 'credits');
    UI.wsTab('geraete'); UI.ws.pick('f|shield|0'); const zg = blatt(), kg = q('.v-kn'); tap('.v-kn');
    ok('VE Geräteblatt: Knoten mit dem Schiffswert davor und danach; Name mit Veredelung', !!kg && /Level 2\/4 \+3/.test(zg) && /Refine \+4/.test(zg) && /Shield \d+ → \d+/.test(zg) && SP.fitAt('vanguard', 'shield', 0) === 'kapgen:2:4');
    UI.wsTab('verkauf'); const kv = q('.sellgrid [data-arg="g|panzer:2:5"]'); ok('VE Verkauf: Kachel zeigt „2 +5" und den Erlös samt Erstattung', !!kv && kv.querySelector('.t-lv').textContent === '2 +5' && SP.itemSell('panzer:2:5') === SP.itemWert('panzer:2') + 75000);
    ok('VE Name im Flug und in den Blättern: „Laser 7 +12"', SP.buildWeapon('laser:7:0:0::12').name === 'Laser 7 +12' && SP.buildWeapon('laser:1').name === 'Laser');
    A.endlosVerlassen(); UI.ws.select(null); UI.wsTab('lager'); SP.importSave(keep); UI.show('menu');
  });
})();
