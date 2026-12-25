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
  /* Darf man die Mission L nach ihren Niederlagen überspringen? (Feld frei, js/data/aufstellung.js) */
  SP.missionVorbei = function (L) { const e = SP.root.run.at[L.id]; return !!L.frei && !!e && e.fails >= L.frei; };
  /* Index der Mission, die als Nächstes dran ist: die niedrigste offene, noch nicht geschaffte (Übersprungenes ausgenommen), sonst die letzte offene.
     In Fassung 1 immer die letzte offene: Dort gibt es keine Lücken. */
  SP.naechste = function () {
    const s = SP.save, n = Math.min(s.unlocked, SP.LEVELS.length), i = K.aktiv < 2 ? -1 : SP.LEVELS.findIndex(function (l, j) { return j < n && !s.completed[l.id] && !SP.missionVorbei(l); });
    return i < 0 ? n - 1 : i;
  };
  /* Marke „neu“: offen, nie versucht, nicht geschafft und vor der letzten offenen – also bei der Umstellung dazugekommen */
  SP.missionNeu = function (i) { const s = SP.save, L = SP.LEVELS[i]; return !!L && i < s.unlocked - 1 && !s.completed[L.id] && !has(s.run.at, L.id); };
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
    if (fassung(o) !== K.aktiv) s.unlocked = 1;   // die Zahl gilt für eine andere Reihenfolge
    /* Auch ohne Umrechnung: Was offen war oder nach einer geschafften Mission kommt, bleibt offen, selbst wenn die Zahl im Stand nicht stimmt */
    offene(o).forEach(function (id) { s.unlocked = Math.max(s.unlocked, P.indexOf(id) + 1); });
    Object.keys(s.completed).forEach(function (id) { const i = P.indexOf(id); if (i >= 0) s.unlocked = Math.max(s.unlocked, Math.min(P.length, i + 2)); });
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
     erste (wird nie überschrieben), jeder spätere andere unter letzte. Weder Laden noch Import oder Zurücksetzen löschen sie.
     Der laufende Spielstand geht immer vor: Eine Sicherung entsteht nur, wenn danach noch Platz für einen ganzen Spielstand und RESERVE Zeichen
     bleibt; scheitert später ein Speichern, weicht erst letzte, dann erste (SP.kampagneSpeichern). */
  const ERSTE = SP.META.saveKey + '-vor-umstellung', LETZTE = ERSTE + '-letzte', PLATZ = ERSTE + '-platz', RESERVE = 20000;
  const setze = function (k, t) { if (t === null) localStorage.removeItem(k); else localStorage.setItem(k, t); };
  /* Legt text unter k ab, wenn danach noch frei Zeichen Platz haben; sonst bleibt alles, wie es war. */
  function ablegen(k, text, frei) {
    const vorher = localStorage.getItem(k);
    try { setze(PLATZ, 'x'.repeat(frei)); setze(k, text); return true; } catch (e) { return false; } finally {
      localStorage.removeItem(PLATZ);
      if (localStorage.getItem(k) !== text) try { setze(k, vorher); } catch (e) { /* war und bleibt unverändert */ }
    }
  }
  SP.kampagneSichern = function (text, o) {
    if (fassung(o) === K.aktiv || SP.saveReadonly) return true;
    try {
      const a = localStorage.getItem(ERSTE);
      return a === text || ablegen(a === null ? ERSTE : LETZTE, text, text.length + RESERVE);
    } catch (e) { return false; }   // Speicher voll oder gesperrt: Die Umrechnung selbst lässt nichts weg
  };
  /* Schreibt den Spielstand unter k; reicht der Platz nicht, weichen Flugberichte und Sicherungen, die entbehrlichste zuerst. Hilft auch das nicht
     (Speicher gesperrt), kommen sie zurück. */
  SP.kampagneSpeichern = function (k, text) {
    const weg = [];
    for (const x of [null, SP.META.saveKey + '-bericht', LETZTE, ERSTE]) {   // zuerst die Flugberichte (js/model/bericht.js)
      try {
        if (x) { const t = localStorage.getItem(x); if (t === null) continue; weg.unshift([x, t]); localStorage.removeItem(x); }
        localStorage.setItem(k, text); return true;
      } catch (e) { /* nächste Sicherung */ }
    }
    weg.forEach(function (w) { try { localStorage.setItem(w[0], w[1]); } catch (e) { /* kein Platz mehr */ } });
    return false;
  };
  /* { erste, letzte }: Rohtexte der Sicherungen oder null; ein Import holt sie zurück */
  SP.kampagneSicherung = function () { try { return { erste: localStorage.getItem(ERSTE), letzte: localStorage.getItem(LETZTE) }; } catch (e) { return { erste: null, letzte: null }; } };
  /* Holt die Sicherung welche ('erste' | 'letzte') zurück und legt den jetzigen Stand dafür unter letzte ab. { ok } oder { ok: false, why }:
     none = gibt es nicht · fest = Speichern ist gerade verboten · voll = kein Platz für den jetzigen Stand · kaputt = unlesbar. Ohne ok ändert sich nichts. */
  SP.kampagneZurueck = function (welche) {
    const S = SP.kampagneSicherung(), t = S[welche], nein = function (why) { return { ok: false, why: why }; };
    if (!t) return nein('none');
    if (SP.saveReadonly) return nein('fest');
    const jetzt = SP.exportSave(), zurueck = function () { try { setze(LETZTE, S.letzte); } catch (e) { /* bleibt, was da ist */ } };
    if (!ablegen(LETZTE, jetzt, Math.max(jetzt.length, t.length) + RESERVE)) return nein('voll');
    if (!SP.importSave(t)) { zurueck(); return nein('kaputt'); }
    if (SP.erfolge) { SP.erfolge.dazu(JSON.parse(jetzt).erfolge); SP.persist(); }   // Errungenes bleibt, auch wenn die Sicherung es noch nicht kannte
    try { setze(LETZTE, jetzt); } catch (e) { /* unten geprüft */ }
    if (SP.gespeichert === false || SP.kampagneSicherung().letzte !== jetzt) { SP.importSave(jetzt); zurueck(); return nein('voll'); }
    return { ok: true };
  };
  SP.KAMPAGNE_KEYS = [ERSTE, LETZTE];
})();
