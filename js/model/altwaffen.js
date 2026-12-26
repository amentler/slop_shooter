/* Waffen aus der Zeit vor dem festen Aufbau (Kern, Element, Zusätze; bis zum 26.12.2026): alte Kennungen auf die nächstliegende neue Waffe und
   ein einmaliger Umbau des Spielstands. Damals war jeder Baustein allein eine Waffe, der Laser ein Baustein, und eine Waffe durfte mehrere
   Kerne und Elemente oder gar keinen Kern haben. Was in der neuen Waffe keinen Platz hat, liegt danach als loser Baustein im Lager. */
(function () {
  'use strict';
  const SP = window.SP, has = SP.has, M = SP.MODULES, B = SP.BAU;
  /* Alte Eigennamen und ihre Bausteine */
  const NAMEN = { pistole: 'blase', sturm: 'kanone_gewehr', flak: 'kanone_streu', brand: 'kanone_flamme', repet: 'kanone_blase', splitter: 'gewehr_streu', ion: 'gewehr_blase', breit: 'streu_laser', feuersturm: 'streu_flamme',
    schrot: 'streu_blase', hitze: 'laser_flamme', rakete: 'flamme_blase', kugelhagel: 'kanone_gewehr_streu', gauss: 'kanone_gewehr_laser', drachen: 'kanone_gewehr_flamme', ionensturm: 'kanone_gewehr_blase',
    pulsfaecher: 'kanone_streu_laser', brandhagel: 'kanone_streu_flamme', plasmasturm: 'kanone_streu_blase', thermopuls: 'kanone_laser_flamme', photonenbombe: 'kanone_laser_blase', napalm: 'kanone_flamme_blase',
    prisma: 'gewehr_streu_laser', drachenfaecher: 'gewehr_streu_flamme', ionenfaecher: 'gewehr_streu_blase', sonnenlanze: 'gewehr_laser_flamme', photonenlanze: 'gewehr_laser_blase', glutvorhang: 'streu_laser_flamme',
    photonenfaecher: 'streu_laser_blase', supernova: 'laser_flamme_blase', impuls: 'kanone_strahl', zielstrahl: 'gewehr_strahl', strahlfaecher: 'streu_strahl', berststrahl: 'blase_strahl', frosthagel: 'kanone_eis', funkenhagel: 'kanone_blitz' };
  /* Beute der Bosse hieß bis dahin nach ihren Bausteinen */
  const BEUTE = { kanone_streu_flamme_stoss: 'schmiedeschlag', blase_welle_drohne_blitz: 'hydrabiss', welle_strahl_blitz_stoss: 'tiefenecho', gewehr_streu_laser_blitz: 'spinnennetz', blase_flamme_drohne_stoss: 'glutbrut' };
  const FOLGE = { kugel: ['flamme', 'licht', 'blitz', 'eis', 'gummi'], strahl: ['licht', 'blitz', 'eis', 'gummi', 'flamme'] };   // so viel zählt ein Element, wenn eine alte Waffe mehrere hatte
  const memo = {};
  /* { id: neue Kennung, rest: übrige Bausteine, hoch: Stufen, die sie dafür steigt } oder null (nie dagewesen). hoch gleicht aus, was mit einem zweiten
     Element oder Kern verloren geht: Feuer am meisten, es brannte zusätzlich. */
  function umbau(alt) {
    if (has(memo, alt)) return memo[alt];
    return (memo[alt] = has(M, alt) ? { id: alt, rest: [], stets: [], hoch: 0 } : has(BEUTE, alt) ? { id: BEUTE[alt], rest: [], stets: [], hoch: 0 } : rechne(has(NAMEN, alt) ? NAMEN[alt] : alt));
  }
  function rechne(name) {
    const t = {}; let fremd = false;
    name.split('_').forEach(function (x) { if (x === 'rakete') return; if (x !== 'laser' && !(has(M, x) && !M[x].from)) fremd = true; t[x] = true; });   // Raketen waren einmal ein Baustein
    const l = Object.keys(t); if (fremd || !l.length) return null;
    if (l.length === 1 && l[0] !== 'laser') return { id: l[0], rest: [], stets: [], hoch: 0 };
    const kern = t.strahl ? 'strahl' : t.blase ? 'blase' : t.stoss ? 'stoss' : t.laser ? 'strahl' : t.flamme && !t.kanone && !t.gummi ? 'strahl' : 'blase';
    if (t.laser) t.licht = true;
    const alle = FOLGE[kern === 'strahl' ? 'strahl' : 'kugel'].filter(function (e) { return t[e]; });
    const dunkel = kern === 'stoss' && t.licht;   // die alte Lichtwelle traf hart, die Taschenlampe kaum: Die Welle bleibt, das Licht liegt lose dabei
    const el = dunkel ? alle.filter(function (e) { return e !== 'licht'; }).concat(alle.length > 1 ? 'licht' : []) : alle;
    const zus = B.zusatz.filter(function (z) { return t[z]; }), weg = zus.length > B.zusaetze ? [t.gewehr ? 'gewehr' : zus[0]] : [];   // fünf hatte nur, wer Suchdrohnen eingebaut hatte: Sie lenken ohnehin
    const kerne = B.kerne.filter(function (k) { return t[k] && k !== kern; });
    /* rest = was keinen Platz hat; hoch = so viele Stufen steigt die neue Waffe zum Ausgleich dafür (dann verfällt rest); stets = liegt in jedem Fall lose dabei */
    return { hoch: dunkel ? 1 : kerne.length + el.length - Math.min(1, el.length) + (t.flamme && el.length > 1 ? 1 : 0), id: SP.waffeAus([kern].concat(el.slice(0, 1), zus.filter(function (z) { return weg.indexOf(z) < 0; }))),
      rest: kerne.concat(el.slice(1).filter(function (e) { return !dunkel || e !== 'licht'; })), stets: weg.concat(dunkel ? 'licht' : []) };
  }
  SP.altUmbau = umbau;
  SP.migrateId = function (id) { const u = umbau(String(id)); return u && u.id ? u.id : id; };
  SP.migrateKey = function (k) { const p = String(k).split(':'); p[0] = SP.migrateId(p[0]); return p.join(':'); };
  /* Lose Elemente und Zusätze waren allein Waffen: Hier werden sie zur Waffe mit der Energiekugel als Kern (Rapid Fire -> Rapid Orb); Licht schien nur
     am Schiff und wird deshalb die Taschenlampe. */
  SP.alsWaffe = function (k) {
    const p = String(k).split(':'); p[0] = SP.migrateId(p[0]);
    if (has(M, p[0]) && !SP.istWaffe(p[0])) p[0] = SP.waffeAus([p[0] === 'licht' ? 'stoss' : 'blase', p[0]]);
    return p.join(':');
  };

  /* Rohdaten eines Spielstands vor dem Umbau (ohne Merker bau) in die neue Form bringen, bevor save.js sie liest. Eingebaute lose Bausteine und alle
     Exemplare von Rapid Fire und Cannon – so hießen die Startwaffen – werden Waffen; die übrigen losen bleiben Bausteine im Lager. v1 und v2 führten ihre
     Waffen ohne Stufe im Schlüssel als modules { Kennung: Stufe 1..3 }: je ein Exemplar. */
  const START = { kanone: 1, lader: 1 };
  const ob = function (x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; };
  SP.altStand = function (o) {
    if (!o || typeof o !== 'object' || +o.bau >= 1 || (!o.inv && !o.modules)) return o;
    const alt = ob(o.modules), mitStufe = function (k) { return typeof k === 'string' && k.indexOf(':') < 0 && alt[k] ? k + ':' + Math.min(3, Math.max(1, Math.floor(+alt[k]) || 1)) : k; };
    if (o.modules) {   // erst in die Form mit Lager bringen
      const l = function (a) { return Array.isArray(a) ? a.map(mitStufe) : a; }, q = Object.assign({}, o, { modules: undefined, slots: l(o.slots), ships: undefined, inv: Object.assign({}, ob(o.inv)) });
      Object.keys(alt).forEach(function (id) { if (alt[id]) q.inv[mitStufe(id)] = (+q.inv[mitStufe(id)] || 0) + 1; });
      if (o.ships) { q.ships = {}; Object.keys(ob(o.ships)).forEach(function (id) { const s = o.ships[id]; q.ships[id] = s && typeof s === 'object' ? Object.assign({}, s, { slots: l(s.slots) }) : s; }); }
      return SP.altStand(q);
    }
    const n = Object.assign({}, o, { bau: 1, tried: undefined }), inv = {}, drin = {};
    const vorStoffen = !(+o.arch >= 1), teil = function (k) { let id = String(k).split(':')[0]; if (vorStoffen && id === 'flamme') id = 'flammenwerfer'; return id; };
    const dazu = function (k, z) { inv[k] = (+inv[k] || 0) + z; };
    const neu = function (k, eingebaut) {   // Schlüssel mit neuer Kennung; Upgrades und Veredelung bleiben, die Stufe steigt höchstens
      const p = String(k).split(':'), u = umbau(teil(k)); p[0] = SP.migrateId(teil(k));
      if (u && u.hoch) { p[1] = String(Math.min(SP.WEAPON_MAX_LVL, +p[1] + u.hoch)); if (p[6]) p[6] = String(Math.min(SP.WEAPON_MAX_LVL, +p[6] + u.hoch)); }
      const s = p.join(':'); return eingebaut || has(START, p[0]) ? SP.alsWaffe(s) : s;
    };
    const lose = function (k) { const id = SP.migrateId(teil(k)); return has(M, id) && !SP.istWaffe(id) && !has(START, id); };
    const listen = [o.slots].concat(Object.keys(ob(o.ships)).map(function (id) { return ob(o.ships[id]).slots; })).filter(Array.isArray);
    listen.forEach(function (l) {   // so viele Exemplare eines losen Bausteins stecken höchstens zugleich in einem Schiff
      const je = {}; l.forEach(function (k) { if (typeof k === 'string' && lose(k)) je[k] = (je[k] || 0) + 1; });
      Object.keys(je).forEach(function (k) { drin[k] = Math.max(drin[k] || 0, je[k]); });
    });
    Object.keys(ob(o.inv)).forEach(function (k) {
      const z = Math.floor(+o.inv[k] || 0), u = umbau(teil(k)), lvl = String(k).split(':')[1]; if (!(z > 0)) return;
      if (lose(k)) { const e = Math.min(z, drin[k] || 0); if (e) dazu(neu(k, true), e); if (z > e) dazu(neu(k), z - e); return; }
      dazu(neu(k), z);
      if (u) u.stets.concat(+lvl + u.hoch > SP.WEAPON_MAX_LVL || !u.hoch ? u.rest : []).forEach(function (b) { dazu(b + ':' + lvl, z); });
    });
    n.inv = o.inv ? inv : o.inv;
    const liste = function (l) { return Array.isArray(l) ? l.map(function (k) { return typeof k === 'string' ? neu(k, true) : k; }) : l; };
    n.slots = liste(o.slots);
    if (o.ships) { n.ships = {}; Object.keys(ob(o.ships)).forEach(function (id) { const s = o.ships[id]; n.ships[id] = s && typeof s === 'object' ? Object.assign({}, s, { slots: liste(s.slots) }) : s; }); }
    /* Wissen: bekannte Rezepte, je Besessenes, Statistik je Waffe */
    const kennt = function (q, addiert) { if (!q || typeof q !== 'object') return q; const r = {}; Object.keys(q).forEach(function (id) { const x = SP.migrateId(teil(id)); r[x] = addiert && typeof q[id] === 'number' ? (r[x] || 0) + q[id] : q[id]; }); return r; };
    n.recipes = kennt(o.recipes); n.had = kennt(o.had); n.bought = kennt(o.bought, true);
    if (o.bilanz && typeof o.bilanz === 'object') n.bilanz = Object.assign({}, o.bilanz, { waffen: kennt(o.bilanz.waffen, true) });
    if (o.erfolge && typeof o.erfolge === 'object') n.erfolge = Object.assign({}, o.erfolge, { fremd: kennt(o.erfolge.fremd) });
    if (Array.isArray(o.offer)) n.offer = o.offer.map(SP.migrateId);
    if (Array.isArray(o.used)) n.used = o.used.map(SP.migrateId);
    if (Array.isArray(o.neu)) n.neu = o.neu.map(function (k) { return typeof k === 'string' ? neu(k) : k; });
    return n;
  };
})();
