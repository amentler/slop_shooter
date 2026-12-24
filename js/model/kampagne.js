/* Fortschritt der Kampagne im Spielstand: Freigabe, geschaffte Missionen, Umrechnung zwischen den Fassungen der Kampagne und die Sicherung davor.
   Listen: SP.KAMPAGNE (js/data/kampagne.js). Oberstes Gebot: Es geht nie etwas verloren, gleich in welcher Reihenfolge alte und neue Stände geladen werden.
   Gespeichert wird nach Kennung, nur die Freigabe (unlocked) nach Platz. Damit sie eine andere Reihenfolge übersteht, trägt ein Stand dazu
     kampagne   Fassung, in der unlocked zählt; fehlt sie: Fassung 1
     offen      { Kennung: 1 } alles, was je offen war, in jeder Fassung (fehlt, solange nur Fassung 1 im Spiel war)
     kampRest   { completed, at, live } Fortschritt in Missionen, die dieser Stand des Spiels nicht kennt: Er wird aufgehoben und kehrt zurück, sobald
                es sie wieder gibt. So übersteht ein neuer Spielstand auch ein älteres Spiel (ab dem, das diese Datei enthält).
   Umrechnen heißt: Offen ist alles bis zum höchsten dieser Plätze der neuen Reihenfolge: der jeder je offenen Mission und der nach jeder geschafften. */
(function () {
  'use strict';
  const SP = window.SP, has = SP.has, K = SP.KAMPAGNE, KENNUNG = /^[a-z][\w-]{0,39}$/i, MAX = 200;
  const objekt = function (o) { return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; };
  const kennungen = function (o) { o = objekt(o); return Object.keys(o).filter(function (id) { return KENNUNG.test(id) && o[id]; }).slice(0, MAX); };
  const plan = function () { return SP.LEVELS.map(function (l) { return l.id; }); };

  /* Alle Missionen, die dieses Spiel fliegen kann: Kampagne, dann Zusatzeinsätze */
  SP.missionen = function () { return SP.LEVELS.concat(SP.ZUSATZ); };
  const bekannt = function (id) { return SP.missionen().some(function (l) { return l.id === id; }); };
  /* Fassung, in der ein roher Stand seine Freigabe zählt */
  const fassung = function (o) { const v = Math.floor(+objekt(o).kampagne); return v >= 1 ? v : 1; };
  SP.kampagneFassung = fassung;

  /* Kennungen, die im rohen Stand o offen waren. Eine Fassung, die dieses Spiel nicht kennt, sagt es nur über das Feld offen. */
  function offene(o) {
    const l = kennungen(o.offen), v = fassung(o), p = v === K.aktiv ? plan() : K.plan[v] || [];
    p.slice(0, Math.max(1, Math.floor(+o.unlocked || 1))).forEach(function (id) { if (l.indexOf(id) < 0) l.push(id); });
    return l;
  }
  /* Setzt completed, unlocked und die Felder oben im neuen Stand s aus dem rohen Stand o. Aufgerufen nur aus normalize in save.js. */
  SP.kampagneLesen = function (s, o) {
    const P = plan(), rest = objekt(o.kampRest), da = {}, neu = { completed: {}, at: {}, live: null };
    kennungen(rest.completed).concat(kennungen(o.completed)).forEach(function (id) { da[id] = true; });
    SP.missionen().forEach(function (l) { if (da[l.id]) s.completed[l.id] = true; });
    Object.keys(da).forEach(function (id) { if (!bekannt(id)) neu.completed[id] = true; });

    s.unlocked = Math.min(P.length, Math.max(1, Math.floor(+o.unlocked || 1)));
    if (fassung(o) !== K.aktiv) {
      s.unlocked = 1;
      offene(o).forEach(function (id) { s.unlocked = Math.max(s.unlocked, P.indexOf(id) + 1); });
      Object.keys(s.completed).forEach(function (id) { const i = P.indexOf(id); if (i >= 0) s.unlocked = Math.max(s.unlocked, Math.min(P.length, i + 2)); });
    }
    /* Kommen Missionen hinzu, schaltet eine bereits abgeschlossene letzte Mission die nächste frei. */
    while (s.unlocked < P.length && s.completed[P[s.unlocked - 1]]) s.unlocked++;

    if (K.aktiv > 1 || o.offen || fassung(o) !== K.aktiv) {
      s.offen = {}; offene(o).concat(P.slice(0, s.unlocked)).forEach(function (id) { s.offen[id] = 1; });
    }
    if (K.aktiv > 1) s.kampagne = K.aktiv;

    /* Wegpunkte: bekannte liest SP.normRun, der Rest wird aufgehoben */
    const run = objekt(o.run), at = Object.assign({}, objekt(rest.at), objekt(run.at)), live = typeof run.live === 'string' ? run.live : typeof rest.live === 'string' ? rest.live : null;
    kennungen(at).forEach(function (id) { if (!bekannt(id) && typeof at[id] === 'object' && JSON.stringify(at[id]).length <= 500) neu.at[id] = JSON.parse(JSON.stringify(at[id])); });
    if (live && KENNUNG.test(live) && !bekannt(live)) neu.live = live;
    else if (typeof rest.live === 'string' && KENNUNG.test(rest.live) && !bekannt(rest.live)) neu.live = rest.live;
    s.run = SP.normRun({ live: live, at: at });
    if (Object.keys(neu.completed).length || Object.keys(neu.at).length || neu.live) s.kampRest = neu;
  };

  /* Zusatzeinsatz offen? Wer ihn vor der Umstellung schon offen hatte, behält ihn; sonst öffnet ihn das Finale. */
  SP.zusatzOffen = function (id) { const s = SP.root; return !!(s.completed[SP.FINALE] || s.completed[id] || (s.offen && has(s.offen, id))); };

  /* ---------- Sicherung vor der Umrechnung ----------
     Der Rohtext eines Stands aus einer anderen Fassung wird aufgehoben, bevor er umgerechnet und überschrieben wird: der allererste unter
     erste (wird nie überschrieben), jeder spätere andere unter letzte. Weder Laden noch Import oder Zurücksetzen löschen sie. */
  const ERSTE = SP.META.saveKey + '-vor-umstellung', LETZTE = ERSTE + '-letzte';
  SP.kampagneSichern = function (text, o) {
    if (fassung(o) === K.aktiv || SP.saveReadonly) return true;
    try {
      const a = localStorage.getItem(ERSTE);
      if (a === null) localStorage.setItem(ERSTE, text); else if (a !== text) localStorage.setItem(LETZTE, text);
      return true;
    } catch (e) { return false; }   // Speicher voll oder gesperrt: Die Umrechnung selbst lässt nichts weg
  };
  /* { erste, letzte }: Rohtexte der Sicherungen oder null; ein Import holt sie zurück */
  SP.kampagneSicherung = function () { try { return { erste: localStorage.getItem(ERSTE), letzte: localStorage.getItem(LETZTE) }; } catch (e) { return { erste: null, letzte: null }; } };
  SP.KAMPAGNE_KEYS = [ERSTE, LETZTE];
})();
