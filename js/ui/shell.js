/* Rahmen der Oberfläche: Bildschirmwechsel, Hinweis-Einblendung, HTML-Helfer, Klick-Verteiler, Missionsstart sowie Pause- und
   Missionsende-Fenster. Ansichten und Aktionen tragen sich aus den anderen Dateien unter js/ui/ ein:
     SP.ui.views.<name>   = function () { return html; }      optional mit .after(wurzel): zeichnet nach dem Einsetzen (Leinwände)
     SP.ui.actions.<name> = function (arg, el) { … }          ausgelöst über data-act="<name>" data-arg="<arg>" */
(function () {
  'use strict';
  const SP = window.SP;
  const UI = SP.ui = { views: {}, actions: {} };
  const A = UI.actions;
  let view = 'menu', lastIdx = 0, toastT = 0, swallow = false;
  const $ = function (id) { return document.getElementById(id); };
  const TITLES = { kampagne: 'Campaign', hangar: 'Hangar', werkstatt: 'Workshop', spielstand: 'Options', station: 'Station', pruefstand: 'Test Bench', szenarien: 'Scenarios', endlos: 'Endless', erfolge: 'Achievements' };   // Kennungen bleiben, auch in Adressen (?view=)
  const ZAHNRAD = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 2.5h3.4l.5 2.7 1.9.8 2.3-1.6 2.4 2.4-1.6 2.3.8 1.9 2.7.5v3l-2.7.5-.8 1.9 1.6 2.3-2.4 2.4-2.3-1.6-1.9.8-.5 2.7h-3.4l-.5-2.7-1.9-.8-2.3 1.6-2.4-2.4 1.6-2.3-.8-1.9-2.7-.5v-3l2.7-.5.8-1.9-1.6-2.3 2.4-2.4 2.3 1.6 1.9-.8z"/><circle cx="12" cy="12" r="3.4"/></svg>';

  function screen(id) {
    document.querySelectorAll('.screen').forEach(function (el) { el.classList.toggle('on', el.id === 'scr-' + id); });
    $('app').dataset.ort = id === 'panel' ? view : id;
  }
  function toast(msg) {
    if (vonNull()) msg = String(msg).replace('Not enough credits', 'Not enough in the run fund');
    const t = $('toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }
  /* Ist gerade ein Lauf von null betreten (Endlosmodus)? Dann zeigen alle Ansichten seinen eigenen Stand, die Laufkasse eingeschlossen. */
  function vonNull() { return !!SP.endlosAktiv && SP.endlosAktiv() === 'neu'; }
  /* Kennzeichnet die Laufkasse: Alle Credits tragen dann ihre Farbe (css/endlos.css), Kopfzeile und Flug dazu das Wort „Laufkasse". */
  function kasse() { const n = vonNull(); $('app').classList.toggle('laufkasse', n); return n; }
  /* Ab wann es etwas gibt: „Mission n", im Lauf von null die Etappe, mit der dasselbe erreicht ist (SP.ENDLOS_LAUF.jeMission) */
  function wann(n) { return vonNull() ? 'stage ' + ((n - 1) * SP.ENDLOS_LAUF.jeMission + 1) : 'mission ' + n; }
  /* Maskiert Text aus den Daten für HTML – alles, was in ein Attribut geschrieben wird, läuft hier durch. */
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function btn(act, arg, label, cls, disabled) {
    return '<button class="btn ' + (cls || '') + '" data-act="' + act + '" data-arg="' + (arg == null ? '' : esc(arg)) + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>';
  }
  /* Credits als Text mit Zeichen: Tausender getrennt, ab 1 Mio kurz („1,23 Mio“); voll = true schreibt immer aus (Abrechnung). */
  function cr(n, voll) { return '<span class="cr">◈\u00A0' + SP.util.fmt(n, voll) + '</span>'; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function pct(x) { return String(Math.round(x * 1000) / 10); }
  /* Zahl mit d Nachkommastellen und Komma (deutsche Schreibweise). */
  function num(x, d) { return (+x).toFixed(d || 0); }
  /* Ergebnis einer Kauf-Handlung melden: Kaufklang bei Erfolg, Fehlerklang und Hinweis bei zu wenig Credits; war der Kauf aus
     einem anderen Grund nicht möglich, geschieht nichts. Liefert, ob gekauft wurde. */
  function bought(r) {
    if (r.ok) SP.audio.play('buy');
    else if (r.why === 'credits') { SP.audio.play('error'); toast('Not enough credits'); }
    else if (r.why === 'closed') { SP.audio.play('error'); toast('Trader reopens after the mission'); }
    return r.ok;
  }
  /* Rückfrage am Knopf selbst: Der erste Tipp fragt (html), erst ein zweiter mit etwas Abstand bestätigt – ein Doppeltipp nicht.
     ruhig = ohne die Warnfarbe. Liefert true, wenn bestätigt ist (oder es keinen Knopf gibt). */
  function sicher(el, html, ruhig) {
    const now = Date.now(), t = el ? +el.dataset.sure || 0 : 1;
    if (el && !t) { el.dataset.sure = now; if (!ruhig) el.classList.add('danger'); el.innerHTML = html; return false; }
    return !el || now - t > 400;
  }
  /* Helfer für die anderen Dateien der Oberfläche */
  UI.toast = toast;
  UI.h = { $: $, btn: btn, cr: cr, plural: plural, pct: pct, num: num, esc: esc, bought: bought, screen: screen, vonNull: vonNull, wann: wann, sicher: sicher };
  UI.kasse = kasse;
  /* Name der gezeigten Ansicht ('menu', 'kampagne', 'hangar', 'werkstatt', 'spielstand') */
  UI.view = function () { return view; };
  /* Den nächsten Klick verschlucken: nach dem Ablegen beim Ziehen folgt sonst ein Klick auf das Ziel. */
  UI.swallow = function () { swallow = true; setTimeout(function () { swallow = false; }, 60); };

  /* Neu gezeichnet wird auf das Ereignis save hin. Während einer Aktion der Oberfläche wird das Zeichnen bis zu deren Ende
     aufgeschoben: dann stehen auch die neue Auswahl und der Hinweistext fest, und es wird nur einmal gezeichnet. */
  let busy = 0, dirty = false;
  UI.run = function (fn, a, b, c) {
    busy++;
    try { return fn(a, b, c); } finally { if (!--busy && dirty) { dirty = false; if ($('overlay').querySelector('.opt-flug')) optionenImFlug(); else UI.render(); } }
  };
  SP.on('save', function () {
    kasse();
    if (busy) dirty = true;
    else if ($('overlay').querySelector('.opt-flug')) optionenImFlug();
    else if ($('scr-panel').classList.contains('on')) UI.render();   // im Flug bleibt die verdeckte Ansicht, wie sie ist
  });

  UI.show = function (v) {
    view = v; kasse();
    if (UI.verkauf) UI.verkauf.leeren();   // der Korb gilt nur, solange der Verkauf offen ist
    if (UI.fit) UI.fit.close();   // Ergebnisblatt der Werkstatt: das Gebaute liegt längst im Lager
    if (v === 'menu') { screen('menu'); return; }
    screen('panel');
    $('scr-panel').dataset.view = v;   // für Stile, die nur in einer Ansicht gelten (Dock der Werkstatt)
    $('panel-title').textContent = TITLES[v];
    UI.render();
    $('panel-body').scrollTop = 0;
  };
  /* Baut die gezeigte Ansicht neu auf; die Scrollposition bleibt dabei, wo sie war (UI.show setzt sie auf den Anfang). */
  UI.render = function (zuletzt) {   // zuletzt = true: die laufende Handlung ändert danach nichts mehr, am Ende muss nicht noch einmal gezeichnet werden
    if (!TITLES[view]) return;
    if (zuletzt === true) dirty = false;
    const v = UI.views[view], body = $('panel-body'), top = body.scrollTop;
    $('panel-credits').innerHTML = (kasse() ? '<small>Run fund</small>' : view === 'endlos' ? '<small>Campaign</small>' : '') + cr(SP.save.credits) +
      (SP.fonds() && SP.endlosAktiv() ? '<small class="v-fonds">Refine ' + cr(SP.fonds()) + '</small>' : '');   // im Endlosmodus steht dabei, wessen Geld es ist, dazu die Veredelungskasse
    const R = UI.raster; let html; R.zeichnet = true; try { html = SP.amStueck(v); } finally { R.zeichnet = false; }
    if (!(v.ort && R.angleichen(body, html, v.ort()))) body.innerHTML = html;   // Ansichten mit .ort behalten ihre Elemente, soweit sie gleich bleiben
    SP.amStueck(function () { R.nach(body); });
    if (v.after) v.after(body);
    body.scrollTop = top;
  };

  /* ---------- Aktionen: Navigation und Spiel ---------- */
  Object.assign(A, {
    nav: function (v) { UI.show(v); },
    back: function () { UI.show('menu'); },
    start: function (i) {
      lastIdx = i === 'test' ? 'test' : +i;
      if (SP.game.S) SP.game.stop();   // erst den laufenden Flug abrechnen: Ein Sieg verschiebt die Etappe, die gleich gelesen wird
      $('overlay').className = ''; $('overlay').innerHTML = '';
      document.body.classList.toggle('testing', lastIdx === 'test');
      $('testpanel').classList.remove('open');
      screen('game'); SP.game.start(lastIdx, SP.runStage(lastIdx)); SP.runForce = null;
      if (lastIdx === 'test') UI.onWeapons();   // Seitenleiste des Testgeländes (testpanel.js)
    },
    toggleWeapon: function (i, el) { if (SP.game.toggleWeapon(+i)) fired(el); },
    skill: function () { SP.game.skill(); },

    /* Spiel */
    pause: function () { SP.game.setPaused(true); },
    resume: function () { SP.game.setPaused(false); },
    /* Optionen in der Pause: im selben Fenster, der Flug bleibt stehen */
    options: function () { if (SP.game.isPaused()) optionenImFlug(); },
    optionsBack: function () { UI.onPause(true); },
    retry: function () { A.start(lastIdx); },
    next: function () { A.start(lastIdx + 1); },
    zumSchiff: function (id) { leave(); UI.show('hangar'); A.hgLook(id); },
    quit: function () { leave(); UI.show(lastIdx === 'test' ? 'menu' : SP.runLive() === lastIdx ? 'station' : 'kampagne'); },
    werkstatt: function () { leave(); UI.show('werkstatt'); }
  });
  function optionenImFlug() {
    const o = $('overlay'), alt = o.querySelector('.opt-flug'), top = alt ? alt.scrollTop : 0;
    o.innerHTML = '<div class="box opt-flug"><h2>Options</h2>' + UI.optionen(true) + btn('optionsBack', '', 'Back', 'pri') + '</div>';
    o.firstChild.scrollTop = top;
  }
  function leave() { SP.game.stop(); document.body.classList.remove('testing'); $('testpanel').classList.remove('open'); }

  /* ---------- Rückmeldungen aus dem Spiel ---------- */
  UI.onPause = function (v) {
    const o = $('overlay'), st = SP.runStage(lastIdx);
    if (!v) { o.className = ''; o.innerHTML = ''; return; }
    if ($('testpanel').classList.contains('open')) return;
    o.className = 'on';
    o.innerHTML = '<div class="box"><h2>Pause</h2>' + btn('resume', '', 'Resume', 'pri') + btn('options', '', ZAHNRAD + 'Options') + btn('retry', '', st ? 'Restart stage' : 'Restart') + btn('quit', '', lastIdx === 'test' ? 'Leave the Proving Ground' : SP.runLive() === lastIdx ? 'To the way station' : 'Abort mission') +
      UI.zeichen.legende() + '<p class="dim">Controls: drag or WASD/arrow keys · Ability: button or Space · Toggle weapons: 1–6 · Pause: P/Esc</p></div>';
  };
  /* Niederlage in ein bis zwei Zeilen: wodurch das Schiff fiel und wie knapp es war. v = der Versuch aus dem Flugbericht (S.letzter,
     js/game/bericht.js): durch = Urheber des letzten Treffers, art = sein Angriff, boss = [Name, Sekunden, Restleben in %], welle =
     [erschienene, alle Gegner der Etappe], e und von = Etappe und ihre Zahl. Ohne Bericht (Entwicklerlauf) oder ohne Niederlage: nichts. */
  const ANGRIFF = { Ramming: 'collision', Shot: 'shot', Beam: 'beam', Arc: 'arc', Wave: 'shockwave' }, KNAPP = 20;
  UI.ursache = function (v) {
    if (!v || v.aus !== 'verloren') return '';
    const z = [], wer = v.durch && v.durch !== 'Environment' ? v.durch : '', wie = ANGRIFF[v.art], rest = v.boss ? v.boss[2] : 0, w = v.welle || [0, 0];
    if (wer) z.push('Final hit: <b>' + esc(wer) + '</b>' + (wie ? ' · ' + wie : ''));
    else if (v.durch) z.push('Final hit: <b>a hazard in the field</b>');
    if (rest > 0) z.push('<span class="' + (rest <= KNAPP ? 'knapp' : '') + '">' + (rest <= KNAPP ? 'So close: ' : '') + '<b>' + esc(v.boss[0]) + '</b> had ' + (rest <= KNAPP ? 'only ' : '') + '<b>' + rest + '%</b> health left</span>');
    else if (!v.boss && w[1] > 0) z.push('<b>' + Math.min(99, Math.round(100 * w[0] / w[1])) + '%</b> of the way to the ' + (v.e < v.von ? 'guardian' : 'boss'));
    return z.length ? '<p class="ursache">' + z.join('<br>') + '</p>' : '';
  };
  /* Funde eines Flugs als Kacheln (list wie r.found in onMissionEnd): Waffen mit ihrem Bild, Upgrades mit ihrem Zeichen aus dem Flug.
     Der beste Fund steht vorn und ist hervorgehoben: die Waffe der höchsten Stufe, sonst ein Ausrüstungsfund, ein Flügelmann, ein Upgrade. */
  const FUND = 'M32 6L39 24L58 26L44 39L48 58L32 48L16 58L20 39L6 26L25 24Z';   // Stern: Fund ohne eigenes Zeichen
  const fundWert = function (f) { return f.type === 'weapon' ? 100 + (f.key ? SP.parseKey(f.key).lvl : 1) : !f.type ? 60 : f.type === 'wing' ? 50 : f.pts ? 10 : 30; };
  UI.funde = function (list) {
    if (!list || !list.length) return '';
    let best = list[0]; list.forEach(function (f) { if (fundWert(f) > fundWert(best)) best = f; });
    return '<div class="funde" role="list" aria-label="Found">' + [best].concat(list.filter(function (f) { return f !== best; })).map(function (f) {
      const bild = f.type === 'weapon' && f.key ? '<canvas class="wicon" data-k="' + esc(f.key) + '" width="96" height="96"></canvas>' : SP.PICKUPS[f.type] ? SP.gfx.beuteSvg(f.type) : '<svg class="bz" viewBox="0 0 64 64" aria-hidden="true"><path d="' + FUND + '"/></svg>';
      return '<span class="fund' + (f === best ? ' best' : '') + '" role="listitem">' + bild + '<b>' + esc(f.name) + (f.pts ? ' +' + f.n + (f.n === 1 ? ' point' : ' points') : f.n > 1 ? ' ×' + f.n : '') + '</b>' + (f === best && list.length > 1 ? '<i>Best find</i>' : '') + '</span>';
    }).join('') + '</div>';
  };
  /* Knöpfe unter dem Ergebnis: Der nächste Schritt steht allein und hervorgehoben. Gibt es eine nächste Mission, teilen sich
     Wiederholen und Werkstatt eine Zeile – so bleiben es drei Zeilen, und die Knöpfe bleiben neben den Funden im Bild. */
  function knoepfe(more, wieder, werkstatt) { return more ? btn('next', '', 'Next mission', 'pri') + '<div class="paar">' + wieder + werkstatt + '</div>' : wieder + werkstatt; }
  UI.onMissionEnd = function (r) {
    const o = $('overlay'), more = r.win && r.idx + 1 < SP.LEVELS.length, st = SP.runStage(r.idx), S = SP.game.S;
    o.className = 'on';
    const hilfe = r.win ? 0 : SP.hilfe(r.idx), neu = r.win ? null : SP.bessereWahl(), teile = SP.save.neu ? SP.save.neu.length : 0;
    o.innerHTML = '<div class="box ' + (r.win ? 'win' : 'lose') + '"><h2>' + (r.win ? 'Mission complete' : 'Ship destroyed') + '</h2>' + (r.win ? '' : UI.ursache(S && S.letzter)) +
      (UI.erfolgFenster ? UI.erfolgFenster() : '') +   // neue Achievements und Medaille dieses Flugs (js/ui/achievements.js); ohne sie bleibt der Platz leer
      '<p class="bericht">Kills: ' + r.kills + '<br>Collected: ' + cr(r.earned, true) + (r.reward ? '<br>Mission reward: ' + cr(r.reward, true) : '') +
      (r.first ? '<br>First-clear bonus: ' + cr(r.first, true) : '') + (r.salvage ? '<br>Salvage: ' + cr(r.salvage, true) : '') + (r.bonus || r.salvage ? '<br>Total: ' + cr(r.earned + r.bonus + (r.salvage || 0), true) : '') +
      '<br>Balance: ' + cr(SP.save.credits, true) + '</p>' + UI.funde(r.found) +
      '<p class="dim">' + 'You keep all of it.' + (st ? ' Continue from stage ' + (st + 1) + '.' : '') + '</p>' +
      (hilfe ? '<p class="ok">Reinforcement: +' + Math.round(hilfe * 100) + '% ' + (SP.hilfeRegel(r.idx).mission ? 'hull, shield and damage until the mission' : 'hull and shield until the stage') + ' is cleared.</p>' : '') +
      (neu ? '<p class="ok">You can afford a stronger ship: ' + SP.SHIPS[neu].name + ' for ' + cr(SP.SHIPS[neu].price, true) + '</p>' + btn('zumSchiff', neu, 'View ship') : '') +
      knoepfe(more, btn('retry', '', r.win ? 'Play again' : st ? 'Stage ' + (st + 1) + ' again' : 'Try again', more ? '' : 'pri'), btn('werkstatt', '', 'Workshop' + (teile ? ' <em class="st-neu">' + teile + ' new</em>' : ''))) + btn('quit', '', 'Campaign') + '</div>';
    if (UI.lager) UI.lager.icons(o);
  };

  /* ---------- Knöpfe im Flug ----------
     Für einen zweiten Finger erzeugen Browser keinen click. Darum lösen die Knöpfe im HUD schon beim Aufsetzen aus
     (pointerdown), die im Pause- und Ergebnisfenster für weitere Finger beim Abheben. Der click, der danach noch kommen
     kann, wird genau einmal übergangen (ghost = bis wann); ein click ohne Berührung davor (Tastatur, Bedienhilfe) zählt. */
  let ghost = 0;
  const press = {};   // Zeigerkennung -> gedrückter Knopf
  function trigger(el) {
    const fn = A[el.dataset.act];
    if (el.dataset.act !== 'skill') SP.audio.play('click');
    if (fn) UI.run(fn, el.dataset.arg, el);
  }
  function release(id) {
    if (!press[id]) return;
    press[id].classList.remove('press'); delete press[id];
    if (ghost === Infinity) ghost = performance.now() + 700;
  }
  function flightButtons() {
    const stage = $('stage');
    document.addEventListener('pointerdown', function (e) {
      if (e.isPrimary) ghost = 0;
      const el = e.target.closest('#stage [data-act]');
      if (!el || el.disabled || e.button > 0) return;
      release(e.pointerId);
      press[e.pointerId] = el; el.classList.add('press');
      if (el.closest('#hud')) { e.preventDefault(); ghost = Infinity; trigger(el); }
    });
    document.addEventListener('pointerup', function (e) {
      const el = press[e.pointerId];
      release(e.pointerId);
      if (!el || e.isPrimary || el.closest('#hud') || !el.contains(document.elementFromPoint(e.clientX, e.clientY))) return;
      ghost = performance.now() + 700; trigger(el);
    });
    document.addEventListener('pointercancel', function (e) { release(e.pointerId); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) Object.keys(press).forEach(release); });
    /* Zoomen, Rollen, Textauswahl und langes Drücken aus dem Spiel halten; iOS Safari beachtet touch-action nicht überall. */
    stage.addEventListener('touchstart', function (e) { if (e.cancelable && !e.target.closest('#overlay')) e.preventDefault(); }, { passive: false });
    stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    ['gesturestart', 'gesturechange'].forEach(function (t) { document.addEventListener(t, function (e) { if ($('scr-game').classList.contains('on')) e.preventDefault(); }, { passive: false }); });
  }
  /* Eine aufgeladene Waffe hat ausgelöst: kurzer Lichtstoß am Knopf und, wo es das gibt, ein kurzes Vibrieren. */
  function fired(el) {
    if (el && el.animate) el.animate([{ transform: 'scale(1.22)', filter: 'brightness(2.2)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 260, easing: 'ease-out' });
    UI.vibriere(25);
  }
  /* Vibration der Bedienung; schweigt, wenn sie in den Einstellungen aus ist */
  UI.vibriere = function (ms) { if (SP.save.vibe !== false && navigator.vibrate) { try { navigator.vibrate(ms); } catch (err) { /* nicht erlaubt: ohne */ } } };

  UI.init = function () {
    document.querySelector('.menu [data-arg="spielstand"]').insertAdjacentHTML('afterbegin', ZAHNRAD);
    flightButtons();
    document.addEventListener('click', function (e) {
      const el = e.target.closest('[data-act]');
      if (swallow) { swallow = false; return; }
      if (!el || el.disabled) return;
      if (e.detail && performance.now() < ghost) { ghost = 0; return; }
      trigger(el);
    });
    UI.show('menu');
  };
})();
