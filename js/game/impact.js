/* Trefferwirkungen am Spielerschiff: Stoß (aus der Bahn werfen), Betäubung (Steuerung und Waffen aus), Festhalten (Schiff
   steht, schießt aber weiter). Werte und Regeln: SP.IMPACT in js/data/balance.js.
   Schnittstelle: Geschosse, Strahlen und Gegner tragen hit: { push, stun, root } (push = Stärke, 1 = kräftig = SP.IMPACT.push
   Einheiten Weg; stun, root in Sekunden); sys.hurt(schaden, quelle) ruft hier impact auf. Nach dem Ende einer Wirkung greift immune Sekunden lang keine weitere.
   Kein Zufall und keine Rückwirkung der Anzeige auf die Simulation: Zeitraffer bleiben wiederholbar. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, I = SP.IMPACT, TAU = Math.PI * 2;
  const COL = { stun: '#9fe8ff', root: '#d8f0ff', push: '#ffb03d' };

  /* Reduzierte Effekte: „Leuchten" aus oder im System „Bewegung reduzieren" – dann kein zusätzliches Wackeln, kein Flackern. */
  const calm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return SP.save.bloom === false || !!(calm && calm.matches); }
  function buzz(ms) { if (!sys.auto() && !reduced() && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* nicht unterstützt */ } } }

  /* Trefferrichtung aus der Quelle: Gegner = von ihm weg, Strahl = quer zu ihm, Geschoss = Flugrichtung. */
  function dirOf(src, p) {
    if (src.def) return [p.x - src.x, p.y - src.y];
    if (src.style) { const ux = Math.cos(src.a), uy = Math.sin(src.a), s = (p.x - src.x) * uy - (p.y - src.y) * ux < 0 ? -1 : 1; return [uy * s, -ux * s]; }
    return [src.vx, src.vy];
  }
  /* Wendet die Wirkung der Quelle src auf das Schiff an; dx, dy = Trefferrichtung (freiwillig). Liefert true, wenn sie griff. */
  function impact(src, dx, dy) {
    const S = G.S, p = S.p, hit = src && (src.hit || (src.def ? I.ramHit : null));
    if (hit && dx === undefined) { const q = dirOf(src, p); dx = q[0]; dy = q[1]; }
    if (!hit || p.dead || S.over || p.effT > 0) return false;
    const stun = Math.min(I.stunMax, hit.stun || 0), root = Math.min(I.rootMax, hit.root || 0);
    let push = Math.min(I.pushMax, (hit.push || 0) * I.push);
    const l = Math.sqrt(dx * dx + dy * dy);
    if (!(l > 0)) push = 0;
    if (!stun && !root && !push) return false;
    p.stunT = stun; p.rootT = root; p.effMax = Math.max(stun, root);
    p.effT = p.effMax + I.immune;
    if (push) {   // Anfangstempo so, dass der Weg push ergibt; ein wendiges Schiff fängt sich schneller
      const v = push / Math.sqrt(S.st.agility) / I.tau;
      p.kvx = dx / l * v; p.kvy = dy / l * v;
      FX.ring(p.x, p.y, 34, COL.push, 0.25);
    }
    if (stun || root) {
      p.flash = 0.35;
      FX.text(p.x, p.y - 34, stun ? 'BETÄUBT' : 'FESTGEHALTEN', stun ? COL.stun : COL.root, true);
      FX.ring(p.x, p.y, 40, stun ? COL.stun : COL.root, 0.3);
      SP.audio.play(stun ? 'remove' : 'split');
    }
    if (!reduced()) S.shake = Math.max(S.shake, 11);
    buzz(stun ? [40, 40, 40] : 50);
    return true;
  }

  /* Ein Schritt: Zeiten laufen ab, der Stoß verschiebt Schiff und Zielpunkt gemeinsam (kein Zurückfedern) und endet am Rand
     und an Gelände. Liefert true, solange das Schiff keine Steuerung annimmt. */
  function impactStep(dt) {
    const S = G.S, p = S.p;
    if (!(p.effT > 0)) return false;
    p.effT -= dt;
    const held = p.stunT > 0 || p.rootT > 0;
    if (p.stunT > 0) p.stunT -= dt;
    if (p.rootT > 0) p.rootT -= dt;
    if (p.kvx || p.kvy) {
      const f = Math.exp(-dt / I.tau), way = I.tau * (1 - f);   // genau abgeklungener Weg, unabhängig von der Bildrate
      const x = Math.max(14, Math.min(W - 14, p.x + p.kvx * way)), y = Math.max(50, Math.min(V.H - V.bot, p.y + p.kvy * way));
      if (S.ter.length && sys.terrainHit(x, y, 14)) p.kvx = p.kvy = 0;   // nie in oder durch eine Wand
      else {
        p.tx = Math.max(14, Math.min(W - 14, p.tx + x - p.x)); p.ty = Math.max(50, Math.min(V.H - V.bot, p.ty + y - p.y));
        p.x = x; p.y = y; p.kvx *= f; p.kvy *= f;
        if (p.kvx * p.kvx + p.kvy * p.kvy < 100) p.kvx = p.kvy = 0;
      }
    }
    return held;
  }

  /* Zeichen am Schiff: Betäubung = umlaufende Blitze, Festhalten = Klammern; der Bogen darum zeigt die Restzeit. */
  function drawImpact(c, t) {
    const p = G.S.p, stun = p.stunT > 0, left = stun ? p.stunT : p.rootT;
    if (!(left > 0)) return;
    const q = reduced() ? 0 : t;
    c.strokeStyle = stun ? COL.stun : COL.root; c.lineWidth = 2; c.globalAlpha = 0.95; c.beginPath();
    if (stun) for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4 + q * 9;
      for (let k = 0; k < 4; k++) { const r = k % 2 ? 24 : 16, b = a + k * 0.28; if (k) c.lineTo(p.x + Math.cos(b) * r, p.y + Math.sin(b) * r); else c.moveTo(p.x + Math.cos(b) * r, p.y + Math.sin(b) * r); }
    } else for (let i = 0; i < 4; i++) {
      const sx = i % 2 ? 1 : -1, sy = i > 1 ? 1 : -1;
      c.moveTo(p.x + sx * 20, p.y + sy * 9); c.lineTo(p.x + sx * 20, p.y + sy * 20); c.lineTo(p.x + sx * 9, p.y + sy * 20);
    }
    c.stroke();
    c.lineWidth = 1.5; c.globalAlpha = 0.6; c.beginPath(); c.arc(p.x, p.y, 32, -TAU / 4, -TAU / 4 + TAU * Math.min(1, left / p.effMax)); c.stroke();
    c.globalAlpha = 1;
  }

  Object.assign(sys, { impact: impact, impactStep: impactStep, drawImpact: drawImpact });
})();
