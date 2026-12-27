/* Selbsttest der Szenarien (?selftest=1): gültige Daten, Liste nach Stufe und ohne Entwicklermodus, der eigene Spielstand bleibt in jedem Ausgang unberührt
   (Sieg, Niederlage, Abbruch, Neuladen), Urteile und Flugberichte, Exporttext. Ablagen liegen im Selbsttest nur im Arbeitsspeicher. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function szenarien(t) {
    const ok = t.ok, tap = t.tap, G = SP.game, UI = SP.ui, P = SP.pruefstand, Z = SP.szenario, A = UI.actions, L = SP.SZENARIEN, keep = SP.exportSave(), ro = SP.saveReadonly, KEY = SP.META.saveKey, kept = localStorage.getItem(KEY);
    const q = function (s) { return document.querySelector(s); }, laufe = function (s) { for (let i = 0; i < s * 60 && G.S && !G.S.ended; i++) G.dev().update(1 / 60); };
    const siege = function () { G.S.over = 'win'; G.S.overT = 0.05; laufe(1); }, stirb = function () { const S = G.S; S.t = 9; S.p.shield = 0; S.p.hull = 1; S.p.inv = 0; G.sys.hurt(99, null, 0, 1); laufe(4); };

    /* Daten */
    const arten = ['knapp', 'passend', 'stark'], ids = {}; L.forEach(function (s) { ids[s.id] = 1; });
    const NR = [1, 2, 3, 4, 6, 7, 8, 9, 10, 11];   // Mission 5 fliegt man mit geliehenem Flugzeug
    ok('Z 30 Szenarien, je Mission (außer der mit Leihflugzeug) knapp, passend und stark, alle mit Namen und Zielwerten', L.length === 30 && Object.keys(ids).length === 30 && !!SP.LEVELS[4].leih && L.every(function (s, i) {
      const nr = NR[Math.floor(i / 3)]; return s.m === nr - 1 && SP.LEVELS[s.m].id === s.mis && s.art === arten[i % 3] && s.id === 'm' + nr + '-' + s.art && s.name && ['versuche', 'treffer', 'verlust', 'boss', 'waechter', 'heiss'].every(function (k) { const z = s.ziel[k]; return z.length === 2 && z[0] < z[1]; });
    }));
    const fehlt = L.filter(function (s) {   // P.norm wirft weg, was das Schiff nicht trägt oder nicht kennt
      const c = Z.bau(s), n = s.waffen.filter(Boolean).length + (s.co ? 1 : 0), g = []; SP.EQ_KINDS.forEach(function (k) { c.geraete[k].forEach(function (x) { if (x) g.push(x); }); });
      return s.waffen.length !== SP.SHIPS[s.schiff].slots || c.waffen.filter(Boolean).length !== n || !!s.co !== g.some(function (x) { return SP.parseGear(x).id === 'copilot'; }) || g.slice().sort().join() !== s.geraete.slice().sort().join() || c.punkte.some(function (p, i) { return p !== (Array.isArray(s.attr) ? s.attr[i] : s.attr) * SP.ATTR_PTS; });
    }).map(function (s) { return s.id; });
    ok('Z jedes Szenario passt vollständig auf sein Schiff' + (fehlt.length ? ': ' + fehlt.join(', ') : ''), !fehlt.length);
    ok('Z alle Schiffe bis zum Seraph kommen vor, außer dem Salamander (den Juggernaut kann man sich in der Kampagne nicht leisten)', Object.keys(SP.SHIPS).filter(function (id) { return id !== 'juggernaut' && id !== 'salamander'; }).every(function (id) { return L.some(function (s) { return s.schiff === id; }); }));

    /* Zugang */
    SP.saveReadonly = false; SP.resetSave(); SP.save.credits = 777; SP.save.dev = false; SP.bericht.loeschen(); SP.persist();
    /* Ohne Entwicklermodus: Zugang über das Hauptmenü, ein Sieg mit Beute ändert weder den Stand noch sonst etwas im Speicher des Browsers */
    const speicher = function () { const o = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o.push(k + '=' + localStorage.getItem(k)); } return o.sort().join('\n'); };
    UI.show('menu'); SP.syncDev(); const f0 = SP.save, fs = SP.exportSave(), fd = speicher(), sicht = function (s) { const e = q(s); return !!e && e.offsetHeight > 0; };
    const o1 = sicht('#scr-menu [data-arg="szenarien"]') && tap('#scr-menu [data-arg="szenarien"]') && UI.view() === 'szenarien' && P.an() && !SP.dev() && !sicht('#panel-body [data-arg="pruefstand"]');
    const karten = Array.from(document.querySelectorAll('.sz-l')), o2 = karten.length === 10 && karten.every(function (k, i) { return k.querySelector('h4').textContent.indexOf('Mission ' + NR[i] + ' ') === 0 && Array.from(k.querySelectorAll('.sz-a')).map(function (b) { return Z.von(b.dataset.arg).art; }).join() === arten.join() && k.querySelectorAll('.sz-a')[0].dataset.arg === 'm' + NR[i] + '-knapp'; });
    const o3 = !!q('.ez') && !!(karten[9].compareDocumentPosition(q('.ez')) & Node.DOCUMENT_POSITION_FOLLOWING) && !document.querySelectorAll('.ez .sz-l').length;
    ok('Z ohne Entwicklermodus über das Hauptmenü: zehn Missionen mit je drei Ausrüstungen, die Proben stehen am Ende', o1 && o2 && o3);
    A.szStart('m1-stark|mission'); G.S.credits = 5000; G.sys.applyPickup('rate'); G.S.p.inv = 1e9; laufe(12); siege(); SP.persist(); const o4 = !!q('#overlay .win') && speicher() === fd; A.quit(); const o5 = UI.view() === 'szenarien' && !SP.dev(); UI.show('menu');
    ok('Z ohne Entwicklermodus: Nach einem Sieg mit Beute sind Geld, Funde, Fortschritt und Speicher unverändert', o4 && o5 && SP.save === f0 && !SP.saveReadonly && SP.exportSave() === fs && speicher() === fd && SP.save.credits === 777 && !Object.keys(SP.save.completed).length && SP.bericht.alle().length === 0);
    UI.show('szenarien'); UI.show('pruefstand'); ok('Z der Prüfstand bleibt dem Entwicklermodus vorbehalten, auch von den Szenarien aus', !P.an() && UI.view() === 'spielstand' && SP.save === f0); Z.roh(null);
    SP.save.dev = true; SP.persist(); const echt = SP.save, stand = SP.exportSave(), disk = localStorage.getItem(KEY);
    const heil = function () { return SP.save === echt && !SP.saveReadonly && !P.an() && !Z.an() && SP.exportSave() === stand && localStorage.getItem(KEY) === disk; };
    UI.show('pruefstand'); P.setze(P.norm({ schiff: 'igel', waffen: ['blase_streu:2'] })); UI.render(); const eigen = JSON.stringify(P.jetzt());
    const z1 = tap('[data-act="nav"][data-arg="szenarien"]') && UI.view() === 'szenarien' && document.querySelectorAll('.sz-a').length === 30 && document.querySelectorAll('.sz-z').length === 1 + SP.PROBEN.length + SP.EINSAETZE.length && tap('[data-act="szOffen"][data-arg="m10-stark"]'), hoch = Array.from(document.querySelectorAll('.sz button')).every(function (b) { return b.offsetHeight >= 44; });
    ok('Z Liste über den Prüfstand, alle Tippflächen mindestens 44 px', z1 && hoch);

    /* Flug: geliehene Ausrüstung, gedrosselt; ganze Mission mit Sieg, Etappe, Niederlage und Urteil */
    const s = Z.von('m10-stark'); tap('[data-act="szStart"][data-arg="m10-stark|mission"]'); let S = G.S; const st = SP.shipStats('aegis'), h = SP.heatInfo(SP.shipLoadout(st), st);
    const f1 = Z.an() && SP.LEVELS[S.idx].id === s.mis && S.stage === 0 && S.shipId === 'aegis' && S.weapons.length === 6 && !!S.ber && h.gen <= h.cool && SP.save.slots.slice(0, 5).every(function (k, i) { const a = SP.parseKey(k), b = SP.parseKey(s.waffen[i]); return a.id === b.id && a.lvl === b.lvl && a.rate === b.rate && a.crit === b.crit; });
    ok('Z der Flug startet mit genau der geliehenen Ausrüstung, gedrosselt auf Dauerfeuer', f1);
    S.credits = 5000; G.sys.applyPickup('rate'); S.p.inv = 1e9; laufe(12); const mitten = localStorage.getItem(KEY) === disk; siege();
    const g1 = !!q('#overlay [data-act="szWeiter"]') && Z.alle().length === 1 && Z.alle()[0].fluege.length === 1 && Z.alle()[0].urteil === null;
    const g2 = tap('#overlay [data-act="szWeiter"]') && G.S.stage === 1 && SP.save.credits === 0 && !SP.save.ups.rate; stirb();
    const drei = Array.from(document.querySelectorAll('#overlay [data-act="szUrteil"]')), g3 = drei.length === 3 && drei.every(function (b) { return b.offsetHeight >= 44; });
    const g4 = tap('#overlay [data-act="retry"]') && G.S.stage === 1; siege(); tap('#overlay [data-act="szWeiter"]'); siege();
    const g5 = !q('#overlay [data-act="szWeiter"]') && tap('#overlay [data-act="szUrteil"][data-arg="schwer"]') && Z.urteil('m10-stark') === 'schwer' && tap('#overlay [data-act="szUrteil"][data-arg="leicht"]') && Z.urteil('m10-stark') === 'leicht' && !!q('#overlay .leicht.on') && !q('#overlay .schwer.on');
    const l = Z.alle(), F = l[0].fluege;
    ok('Z Mission am Stück: Etappen, Niederlage und Wiederholung ergeben einen Eintrag mit änderbarem Urteil', g1 && g2 && g3 && g4 && g5 && l.length === 1 && F.map(function (v) { return v.aus + v.e; }).join() === 'etappe1,verloren2,etappe2,sieg3' && F[1].rest === 0 && !('geld' in F[0]) && !('waffen' in F[0]));
    ok('Z Szenarioflüge stehen nicht unter den gewöhnlichen Versuchen', SP.bericht.alle().length === 0);
    const w = Z.naechstes('m11-stark'), w1 = w.id === 'm1-knapp' && Z.naechstes('m10-stark').id === 'm11-knapp' && tap('#overlay [data-act="szNaechstes"]') && Z.jetzt().s.id === 'm11-knapp' && G.S.idx === 10 && G.S.shipId === 'aegis' && Z.alle().length === 1;
    ok('Z nach dem Urteil startet ein Tipp das nächste Szenario ohne Urteil', w1); G.S.t = 9; G.stop(); Z.roh(JSON.stringify(Z.alle().slice(0, 1)));
    UI.show('szenarien'); const h1 = UI.view() === 'szenarien' && P.an() && !G.S && !!q('.sz-a i.leicht'); UI.show('menu');
    ok('Z danach ist der Spielstand unverändert', h1 && heil()); ok('Z mitten im Flug steht im Speicher der unveränderte Spielstand (Absturz, Neuladen)', mitten);

    /* Neuladen mitten im Flug: der Browser liest nur, was im Speicher liegt */
    UI.show('szenarien'); A.szStart('m7-knapp|mission'); G.S.credits = 9000; G.S.p.inv = 1e9; laufe(8); SP.persist(); SP.act.bankCredits(5000); window.dispatchEvent(new Event('pagehide'));
    const n1 = localStorage.getItem(KEY) === disk; UI.show('kampagne');
    const n2 = heil() && Z.alle().length === 2 && Z.alle()[1].fluege[0].aus === 'abbruch'; ok('Z Neuladen oder Verlassen mitten im Flug überträgt nichts, der Abbruch ist vermerkt', n1 && n2);
    UI.show('szenarien'); A.szStart('m4-stark|mission'); UI.show('pruefstand'); ok('Z die eigene Zusammenstellung im Prüfstand bleibt', !Z.an() && JSON.stringify(P.jetzt()) === eigen); UI.show('menu');

    /* Bossetappe: letzte Etappe, bei Mission 1 gleich der Boss. Alle Szenarien starten. */
    UI.show('szenarien'); const bad = [];
    L.forEach(function (x) { const n = SP.stagesOf(SP.missionVon(x.m)).length; A.szStart(x.id + '|boss'); S = G.S; const leer = !SP.missionVon(x.m).waves && !SP.missionVon(x.m).stages || !(SP.stagesOf(SP.missionVon(x.m))[0].waves || []).length; if (S.idx !== x.m || S.stage !== n - 1 || S.shipId !== x.schiff || (!leer && (n < 2) !== !S.queue.length)) bad.push(x.id); G.stop(); A.szStart(x.id + '|mission'); if (G.S.stage !== 0 || (!leer && !G.S.queue.length)) bad.push(x.id); G.stop(); });   // leer: Mission ohne Wellenliste (Schleichflug, Kraftwerk, Echo)
    ok('Z jedes Szenario startet als ganze Mission und an der Bossetappe' + (bad.length ? ': ' + bad.join(', ') : ''), !bad.length); UI.show('menu');

    /* Export, Import, Deckel, Unlesbares, Löschen */
    const o = JSON.parse(SP.exportText()), vor = SP.exportSave(), e1 = o.szenarien.v === 1 && o.szenarien.eintraege[0].sz === 'm10-stark' && o.szenarien.eintraege[0].urteil === 'leicht' && o.credits === 777;
    ok('Z Urteil und Flugbericht stehen im Exporttext, der Import übergeht sie', e1 && SP.importSave(SP.exportText()) && SP.exportSave() === vor && !('szenarien' in SP.save));
    const viele = []; for (let i = 0; i < 90; i++) viele.push({ sz: 'm1-knapp', urteil: i % 2 ? 'richtig' : null, teil: 'boss', fluege: [F[0], F[1], F[2]] }); Z.roh(JSON.stringify(viele));
    SP.save.dev = true; UI.show('szenarien'); A.szStart('m1-stark|boss'); stirb(); A.szUrteil('schwer'); UI.show('menu'); const v = Z.alle();
    ok('Z die Einträge bleiben klein, der neueste bleibt', v.length <= Z.MAX && JSON.stringify(v).length <= Z.ZEICHEN && v[v.length - 1].sz === 'm1-stark' && v[v.length - 1].urteil === 'schwer' && v[v.length - 1].fluege[0].direkt === 1);
    ok('Z Unlesbares zählt als leer', ['{nix', '42', 'null', '[1,null,{"sz":3}]'].every(function (x) { Z.roh(x); return Z.alle().length === 0 && !('szenarien' in JSON.parse(SP.exportText())); }));
    Z.roh(JSON.stringify(v)); SP.act.resetSave(); ok('Z Spielstand löschen löscht auch die Urteile', Z.alle().length === 0);

    SP.bericht.loeschen(); SP.saveReadonly = ro; if (kept === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, kept); q('#overlay').className = ''; q('#overlay').innerHTML = ''; SP.importSave(keep); SP.syncDev(); UI.show('menu');
  });
})();
