/* Neue Fassung ohne Cache-Löschen. GitHub Pages lässt den Browser jede Datei zehn Minuten behalten; nach einem Hochladen mischen sich sonst
   alte und neue Dateien. version.json trägt eine Kennung: die Prüfsumme über index.html und alle dort eingebundenen Skripte und Stildateien
   (geschrieben von tools/version.ps1 vor jedem Hochladen). Weicht sie von der gemerkten ab, holt das Spiel diese Dateien neu, rechnet die
   Summe selbst nach und lädt die Seite einmal neu.
     - Nur im Hauptmenü: nie im Flug, nie in Werkstatt oder Hangar, nie mit einem Spielstand, der nicht gespeichert ist.
     - Höchstens ein Neuladen je Kennung: Sie wird vorher gemerkt (eigener Eintrag „-version“, nicht im Spielstand). Lässt sie sich nicht
       merken, wird nicht neu geladen.
     - Passt die Summe nach dem Holen nicht (der Server verteilt noch), bleibt alles, wie es ist; nächster Versuch beim nächsten Takt.
     - Ohne gemerkte Kennung (erster Besuch) entscheidet der Zwischenspeicher des Browsers: Ergibt er die Summe, ist alles frisch geladen.
     - Kein Netz, kein version.json, file:// oder lokaler Server: keine Wirkung.
   Die Datei setzt beim Laden nichts voraus: Sie muss auch laufen, wenn andere Dateien nicht zusammenpassen und abgebrochen sind. */
(function () {
  'use strict';
  const SP = window.SP = window.SP || {}, V = SP.version = {};
  V.TAKT = 180000;      // ms zwischen zwei Abrufen von version.json
  V.FRISCH = 60000;     // ms nach dem Laden, in denen der Zwischenspeicher zeigt, was gerade läuft
  V.VERSUCHE = 3;       // so oft wird eine Kennung geholt, die der Server nicht vollständig liefert (je Seitenaufruf)
  const FRIST = 20000;  // ms je Abruf

  /* Die ausgelieferten Dateien in der Reihenfolge von index.html, ohne diese selbst. Dieselbe Regel steht in tools/version.ps1. */
  V.liste = function (html) { const l = [], r = /(?:src|href)="((?:js|css)\/[^"]+)"/g; let m; while ((m = r.exec(html))) l.push(m[1]); return l; };
  V.kennung = function (text) { try { const k = JSON.parse(text).kennung; return typeof k === 'string' && /^[0-9a-f]{16}$/.test(k) ? k : ''; } catch (e) { return ''; } };
  /* Wird das Spiel aus dem Netz geladen? Der Rechner des Entwicklers zählt nicht. */
  V.online = function (l) { return /^https?:$/.test(l.protocol) && !/^(localhost|127\.|\[::1\]|10\.|192\.168\.)|\.local$/.test(l.hostname); };

  /* Ein Prüfer. u = seine Umgebung (der Selbsttest gibt eine nachgestellte): P (Promise), uhr(), frei() = jetzt darf neu geladen werden,
     holen(datei, modus) und summe(namen, inhalte) mit Versprechen, text(inhalt), lesen(), merken(kennung) -> gelungen, zeigen(an), neuLaden().
     Liefert die Funktion, die zu jeder Gelegenheit gerufen wird; sie entscheidet selbst, ob etwas zu tun ist. */
  V.neu = function (u) {
    const start = u.uhr(); let gemerkt = u.lesen(), zuletzt = -Infinity, offen = false, laeuft = false, erster = true, fehl = '', fehlN = 0;
    function summe(modus) {
      return u.holen('', modus).then(function (seite) {
        const l = V.liste(u.text(seite));
        return u.P.all(l.map(function (p) { return u.holen(p, modus); })).then(function (t) { return u.summe(['index.html'].concat(l), [seite].concat(t)); });
      });
    }
    function merken(id) { if (!u.merken(id)) return false; gemerkt = id; return true; }
    function erneuern(id) {
      if (!u.frei()) { offen = true; return false; }   // inzwischen fliegt er: nachholen, sobald das Hauptmenü wieder da ist
      if (fehl === id && fehlN >= V.VERSUCHE) return false;
      u.zeigen(true);
      return summe('no-cache').then(function (neu) {   // fragt bei jeder Datei nach; was sich nicht geändert hat, kommt nicht noch einmal
        if (neu !== id) { fehlN = fehl === id ? fehlN + 1 : 1; fehl = id; return false; }
        if (!u.frei()) { offen = true; return false; }
        if (!merken(id)) return false;
        u.neuLaden(); return true;
      });
    }
    return function () {
      const jetzt = u.uhr();
      if (laeuft || !u.frei() || (!offen && jetzt - zuletzt < V.TAKT)) return;
      laeuft = true; offen = false; zuletzt = jetzt;
      const ende = function (laedt) { if (laedt === true) return; laeuft = false; u.zeigen(false); };
      u.holen('version.json', 'no-store').then(function (b) {
        const id = V.kennung(u.text(b)), frisch = erster && jetzt - start < V.FRISCH; erster = false;
        if (!id || id === gemerkt) return false;
        if (!frisch) return erneuern(id);
        return summe('force-cache').then(function (da) { if (da !== id) return erneuern(id); merken(id); return false; });
      }).then(ende, ende);
    };
  };

  /* ---------- Im Browser ---------- */
  const probe = /[?&](?:selftest|audiotest|test)=/.test(location.search);
  if (probe || !V.online(location) || !window.fetch || !window.crypto || !crypto.subtle || !window.AbortController) return;
  const dom = function (id) { return document.getElementById(id); }, an = function (id) { const e = dom(id); return !!e && e.classList.contains('on'); };
  /* Ohne Ablage (ihre Datei fehlt oder ist abgebrochen) genügt der Merker dieses Tabs gegen ein zweites Neuladen */
  const lager = function () { return SP.ablage ? SP.ablage('-version') : { lesen: function () { return sessionStorage.getItem('version'); }, schreiben: function (t) { sessionStorage.setItem('version', t); } }; };
  const lesen = function () { try { return lager().lesen() || ''; } catch (e) { return ''; } };
  const hex = function (b) { return crypto.subtle.digest('SHA-256', b).then(function (d) { return Array.from(new Uint8Array(d), function (x) { return (x + 256).toString(16).slice(1); }).join(''); }); };
  let schild = null;
  const pruefen = V.neu({
    P: Promise, uhr: Date.now, lesen: lesen,
    text: function (b) { return new TextDecoder().decode(b); },
    holen: function (datei, modus) {
      const a = new AbortController(), t = setTimeout(function () { a.abort(); }, FRIST);
      return fetch(datei || location.pathname + location.search, { cache: modus, signal: a.signal }).then(function (r) { if (!r.ok) throw new Error(datei); return r.arrayBuffer(); })
        .then(function (b) { clearTimeout(t); return b; }, function (e) { clearTimeout(t); throw e; });
    },
    /* je Datei die Prüfsumme ohne Wagenrückläufe (Git legt die Dateien ohne sie ab), dann die Summe über „name summe“ je Zeile */
    summe: function (namen, inhalte) {
      return Promise.all(inhalte.map(function (b) { return hex(new Uint8Array(b).filter(function (x) { return x !== 13; })); }))
        .then(function (h) { return hex(new TextEncoder().encode(namen.map(function (n, i) { return n + ' ' + h[i] + '\n'; }).join(''))); }).then(function (h) { return h.slice(0, 16); });
    },
    merken: function (id) { try { lager().schreiben(id); return lesen() === id; } catch (e) { return false; } },
    frei: function () { return !document.hidden && an('scr-menu') && !an('speicher') && SP.gespeichert !== false && !SP.saveReadonly; },
    zeigen: function (ja) {
      if (!ja) { if (schild) { schild.remove(); schild = null; } return; }
      schild = document.createElement('div'); schild.setAttribute('role', 'status'); schild.textContent = 'Updating \u2026';
      schild.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(3,4,11,.82);color:#dff6ff;font:600 20px system-ui,sans-serif;letter-spacing:.06em';
      document.body.appendChild(schild);
    },
    neuLaden: function () { location.reload(); }
  });
  /* Gelegenheiten: nach dem Laden, zurück in der Seite, zurück im Hauptmenü */
  if (document.readyState === 'complete') pruefen(); else window.addEventListener('load', pruefen);
  window.addEventListener('pageshow', function (e) { if (e.persisted) pruefen(); });
  document.addEventListener('visibilitychange', pruefen);
  if (dom('scr-menu')) new MutationObserver(pruefen).observe(dom('scr-menu'), { attributes: true, attributeFilter: ['class'] });
})();
