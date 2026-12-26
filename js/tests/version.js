/* Selbsttest der Aktualisierung (js/ui/version.js) mit nachgestelltem Abruf, Uhr, Merker und Hauptmenü. Die Versprechen sind hier sofort
   erfüllt, damit der Ablauf in einem Zug durchläuft. t = { ok }. */
(function () {
  'use strict';
  const SP = window.SP;
  function sofort(wert, schlecht) {
    return { then: function (gut, sonst) {
      const f = schlecht ? sonst : gut; if (!f) return sofort(wert, schlecht);
      try { const r = f(wert); return r && r.then ? r : sofort(r); } catch (e) { return sofort(e, true); }
    } };
  }
  const P = { all: function (l) { const aus = []; let fehler = null; l.forEach(function (p, i) { p.then(function (w) { aus[i] = w; }, function (e) { fehler = e || 1; }); }); return fehler ? sofort(fehler, true) : sofort(aus); } };
  const A = 'aaaaaaaaaaaaaaaa', B = 'bbbbbbbbbbbbbbbb', HTML = '<link href="css/a.css"><script src="js/a.js"></' + 'script><script src="js/b.js"></' + 'script>';
  /* Nachgestellter Browser: server und cache sagen, welche Fassung jede Datei hat; die Summe ist die Fassung, wenn alle gleich sind */
  function browser(merker, serverStand, cacheStand) {
    const w = { merker: merker, server: serverStand, cache: { '': cacheStand, 'css/a.css': cacheStand, 'js/a.js': cacheStand, 'js/b.js': cacheStand }, netz: true, menu: true, zeit: 0, neu: 0, abrufe: 0, schild: false, sperre: false, halb: null };
    const nach = function () { if (w.nachladen) { w.nachladen = false; w.schild = false; w.seite(); } return w; };
    w.seite = function () {   // Seite öffnen oder neu laden
      w.start = SP.version.neu({
        P: P, uhr: function () { return w.zeit; }, frei: function () { return w.menu; }, text: function (x) { return x.text; },
        holen: function (d, modus) {
          w.abrufe++; if (w.beim === w.abrufe) w.menu = false;   // mitten im Holen startet ein Flug
          if (modus !== 'force-cache' && !w.netz) return sofort('kein Netz', true);
          if (d === 'version.json') return sofort({ text: '{"kennung":"' + w.server + '"}' });
          if (modus !== 'force-cache') w.cache[d] = w.halb === d ? 'alt' : w.server;
          return sofort({ text: d ? '' : HTML, stand: w.cache[d] });
        },
        summe: function (namen, l) { return sofort(namen.length === 4 && l.every(function (x) { return x.stand === l[0].stand; }) ? l[0].stand : 'gemischt'); },
        lesen: function () { return w.merker; }, merken: function (id) { if (w.sperre) return false; w.merker = id; return true; },
        zeigen: function (ja) { w.schild = ja; }, neuLaden: function () { w.neu++; w.nachladen = true; }
      });
      w.start(); return nach();
    };
    w.warten = function (ms) { w.zeit += ms; w.start(); return nach(); };
    return w;
  }
  const alle = function (w, f) { return Object.keys(w.cache).every(function (k) { return w.cache[k] === f; }); };
  (SP.selftests = SP.selftests || []).push(function version(t) {
    const ok = t.ok, V = SP.version; let w;
    ok('VS die Liste der Dateien steht in der Reihenfolge von index.html', V.liste(HTML).join() === 'css/a.css,js/a.js,js/b.js');
    ok('VS nur eine gültige Kennung zählt', V.kennung('{"kennung":"' + A + '"}') === A && V.kennung('<html>') === '' && V.kennung('{}') === '' && V.kennung('{"kennung":7}') === '');
    ok('VS lokal und über file:// ohne Wirkung', V.online({ protocol: 'https:', hostname: 'spiel.example' }) && ['localhost', '127.0.0.1', '[::1]', '192.168.1.4'].every(function (h) { return !V.online({ protocol: 'http:', hostname: h }); }) && !V.online({ protocol: 'file:', hostname: '' }));
    w = browser(A, A, A).seite(); ok('VS gleiche Kennung: ein Abruf, kein Neuladen', w.neu === 0 && w.abrufe === 1);
    w.warten(1000); ok('VS dazwischen wird nicht gefragt', w.abrufe === 1);
    w.warten(V.TAKT); ok('VS nach dem Takt wird wieder gefragt', w.abrufe === 2 && w.neu === 0);
    w.server = B; w.warten(V.TAKT); ok('VS neue Kennung bei offener Seite: alles neu geholt, einmal neu geladen, gemerkt', w.neu === 1 && alle(w, B) && w.merker === B && !w.schild);
    w.warten(V.TAKT); ok('VS danach ist Ruhe', w.neu === 1);
    w = browser(A, B, A); w.cache['js/b.js'] = B; w.seite(); ok('VS gemischte Dateien nach einem Hochladen: einmal neu geladen', w.neu === 1 && alle(w, B));
    w = browser('', B, A); w.cache[''] = B; w.seite(); ok('VS erster Besuch mit gemischten Dateien fängt sich', w.neu === 1 && alle(w, B) && w.merker === B);
    w = browser('', B, B).seite(); ok('VS erster Besuch mit frischen Dateien: kein Neuladen, Kennung gemerkt', w.neu === 0 && w.merker === B);
    w = browser(A, B, A); w.netz = false; w.seite(); ok('VS kein Netz: still weiterspielen', w.neu === 0 && w.merker === A && !w.schild);
    w.netz = true; w.warten(V.TAKT); ok('VS wieder am Netz: nachgeholt', w.neu === 1);
    w = browser(A, B, A); w.sperre = true; w.seite(); w.warten(V.TAKT); ok('VS lässt sich die Kennung nicht merken, wird nie neu geladen', w.neu === 0 && !w.schild);
    w = browser(A, B, A); w.halb = 'js/b.js'; w.seite(); for (let i = 0; i < 9; i++) w.warten(V.TAKT);
    ok('VS liefert der Server nicht die ganze Fassung: kein Neuladen, nach einigen Versuchen nur noch der kleine Abruf', w.neu === 0 && w.merker === A && !w.schild && w.abrufe === 10 + 4 + 4 * V.VERSUCHE);
    w = browser(A, B, A); w.halb = 'js/b.js'; w.seite(); w.halb = null; w.warten(V.TAKT); ok('VS ist er so weit, wird nachgeholt', w.neu === 1 && alle(w, B));
    w = browser(A, A, A).seite(); w.server = B; w.menu = false; w.warten(V.TAKT * 3); ok('VS im Flug und außerhalb des Hauptmenüs geschieht nichts', w.neu === 0 && w.abrufe === 1 && !w.schild);
    w.menu = true; w.warten(0); ok('VS zurück im Hauptmenü wird es nachgeholt', w.neu === 1 && w.merker === B);
    w = browser(A, B, A); w.beim = 3; w.seite(); ok('VS beginnt ein Flug während der Prüfung, wird nicht neu geladen', w.neu === 0 && w.merker === A && !w.schild);
    w.menu = true; w.warten(1000); ok('VS und gleich nach der Rückkehr nachgeholt, ohne den Takt abzuwarten', w.neu === 1);
  });
})();
