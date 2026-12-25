/* Steuerhinweis im ersten Flug: Wie man steuert, stand sonst nur im Pausefenster. Er steht im freien Feld über dem Schiff (#hud-steuer),
   verschwindet, sobald sich das Schiff das erste Mal bewegt hat, und kommt danach nie wieder (eigener Eintrag im Speicher neben dem
   Spielstand, wie js/ui/langdruck.js). Wer schon eine Mission geschafft hat, sieht ihn gar nicht. Liest nur mit: nichts am Flug ändert sich. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, UI = SP.ui, lager = SP.ablage('-steuer');
  const WEG = 26;   // so weit muss das Schiff von seiner Startstelle weg sein (Feldeinheiten), dann gilt die Steuerung als gefunden
  const FINGER = '<svg viewBox="0 0 96 40" aria-hidden="true"><path class="pf" d="M14 20l9-8M14 20l9 8M82 20l-9-8M82 20l-9 8"/><g class="fi"><circle cx="48" cy="20" r="11"/><circle class="k" cx="48" cy="20" r="4"/></g></svg>';
  let kennt = null, lauf = null;   // lauf = { S, x, y }, solange der Hinweis steht
  const el = function () { return document.getElementById('hud-steuer'); };
  function bekannt() { if (kennt === null) { try { kennt = !!lager.lesen(); } catch (e) { kennt = false; /* gesperrt: dann eben in jedem ersten Flug */ } } return kennt; }
  function merken() { kennt = true; try { lager.schreiben('1'); } catch (e) { /* dann kommt er eben wieder */ } }
  function aus() { lauf = null; el().classList.remove('an'); }
  /* Braucht dieser Flug den Hinweis? Nicht im Testgelände, im Endlosmodus, bei Entwicklerläufen und Zeitraffern. */
  function noetig(S) { return !bekannt() && !S.test && !S.endlos && !sys.auto() && !SP.saveReadonly && !Object.keys(SP.save.completed).length; }
  function text() { return window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches ? 'Drag anywhere or use WASD / arrow keys' : 'Drag anywhere to steer'; }

  const hud = sys.hud;
  sys.hud = function (neu) {
    hud(neu); const S = G.S; if (!S) return;
    if (neu) {
      aus();
      if (noetig(S)) { lauf = { S: S, x: S.p.x, y: S.p.y }; const e = el(); e.innerHTML = FINGER + '<b>' + text() + '</b>'; e.classList.add('an'); }
      return;
    }
    if (!lauf) return;
    if (lauf.S !== S || S.over) { aus(); return; }
    if (Math.abs(S.p.x - lauf.x) + Math.abs(S.p.y - lauf.y) > WEG) { merken(); aus(); }
  };
  /* für den Selbsttest: steht er gerade, und alles wieder vergessen */
  UI.steuerhinweis = { an: function () { return !!lauf; }, vergiss: function () { kennt = false; try { lager.schreiben(null); } catch (e) { /* nichts zu tun */ } } };
})();
