/* Angriffe mit eigener Wirkung (Werte: SP.WIRKUNG in js/data/wirkung.js):
     stun   betäubt: Steuerung und Waffen aus (sys.sperren)      slow   Schiff träge, Ansagen dafür länger
     jam    alle Waffen schweigen, die Fähigkeit bleibt          short  Schild verliert einen Teil und lädt nicht nach
     hook   reißt das Schiff zum Angreifer
   Zustand am Schiff: p.wk Art, p.wkT Restzeit, p.wkMax Dauer, p.wkRuhe Zeit, bis wieder eine greifen kann. Es läuft immer höchstens eine Wirkung,
   nie zwei zusammen und nie neben einer Betäubung nach Schwere (impact.js). Schutzimpuls und Phasenmodus verhindern sie und beenden eine laufende.
   Der Totalausfall beendet jede (sys.wirkAusfall), in ihm greift keine; p.starr = Zeit nach einer Betäubung, in der er nicht beginnt.
   Einstieg: impact() ruft sys.wirken, wenn die Quelle hit.wk trägt. Kein Zufall: Zeitraffer bleiben wiederholbar. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, Q = SP.WIRKUNG, I = SP.IMPACT, TAU = Math.PI * 2;

  sys.wirkArt = function (hit) { const z = hit && hit.wk && Q.angriffe[hit.wk]; return z ? z.art : null; };
  /* Angriff id trifft in Richtung (ux, uy). Liefert true, wenn die Wirkung griff */
  sys.wirken = function (id, ux, uy) {
    const S = G.S, p = S.p, z = Q.angriffe[id], A = z && Q.arten[z.art];
    if (!A || p.dead || S.over || p.aus > 0 || p.wkRuhe > 0 || p.stunT > 0 || p.rootT > 0 || p.flingT > 0) return false;
    p.wk = z.art; p.wkT = p.wkMax = z.sek; p.wkRuhe = z.sek + Q.schutz; p.wkX = ux; p.wkY = uy;
    p.effT = Math.max(p.effT, z.sek + I.immune); p.ausRuhe = Math.max(p.ausRuhe, z.sek + I.immune);   // weder Betäubung noch Waffenausfall nach Schwere obendrauf
    p.inv = Math.max(p.inv, z.art === 'stun' ? z.sek + I.treffer.schutz : Q.inv); p.flash = 0.35;
    if (z.art === 'stun') sys.sperren(z.sek);
    if (z.art === 'jam') S.beams.length = 0;
    if (z.art === 'short') { p.shield *= 1 - A.verlust; p.sDelay = Math.max(p.sDelay, z.sek); }
    if (z.art === 'hook') ziehen(A, -ux, -uy);
    const halb = 14 + A.wort.length * 5; FX.text(Math.max(halb, Math.min(W - halb, p.x)), p.y - 36, A.wort, A.farbe, true); FX.ring(p.x, p.y, 46, A.farbe, 0.35);
    SP.audio.play(A.ton, { delay: 0.06 }); sys.buzz([50, 40, 50]);
    if (S.ber) sys.mWirk(z.art, z.sek);
    return true;
  };
  function ziehen(A, ux, uy) {
    const S = G.S, p = S.p, B = S.boss || S.guard; let weg = A.weg;
    if (B) weg = Math.max(0, Math.min(weg, Math.sqrt((B.x - p.x) * (B.x - p.x) + (B.y - p.y) * (B.y - p.y)) - A.abstand));   // nie in den Angreifer hinein
    const f = weg > 0 && sys.stossFrei(ux, uy, weg, A.tau); if (!f) return;
    sys.stossen(f[0], f[1], weg, A.tau); p.softT = p.softMax = I.soft;
  }
  /* Je Schritt (impactStep); dt in echter Zeit, damit eine Wirkung in der Zeitlupe nicht länger wird */
  sys.wirkSchritt = function (dt, spiel) {
    const S = G.S, p = S.p; if (S.over) sys.momentAus();
    if (p.wkRuhe > 0) p.wkRuhe -= spiel;
    if (p.stunT > 0 || p.flingT > 0) p.starr = Q.starr; else if (p.starr > 0) p.starr -= spiel;
    if (!(p.wkT > 0)) return;
    p.wkT -= dt;
    if (p.wk !== 'stun' && (p.skill === 'schild' || p.skill === 'phase')) { p.wkT = 0; if (p.wk === 'short') p.sDelay = 0; }
    if (p.wkT <= 0) p.wk = null;
  };
  /* Totalausfall (strom.js) für sek Sekunden samt Schutz danach: Er beendet eine laufende Wirkung und den Moment; bis zu seinem Ende greift keine neue, auch keine nach Schwere */
  sys.wirkAusfall = function (sek) {
    const p = G.S.p; p.wk = null; p.wkT = 0; p.wkRuhe = Math.max(p.wkRuhe, sek); p.effT = Math.max(p.effT, sek); p.ausRuhe = Math.max(p.ausRuhe, sek); sys.momentAus();
  };
  const laeuft = function (art) { const S = G.S; return !!S && S.p.wk === art && S.p.wkT > 0; };
  sys.wirkt = laeuft;
  /* Anteil des Schiffstempos */
  sys.wirkTempo = function () { if (!laeuft('slow')) return 1; const A = Q.arten.slow, t = G.S.p.wkT; return t < A.aus ? 1 - (1 - A.tempo) * t / A.aus : A.tempo; };
  sys.wirkAnsage = function () { return laeuft('slow') ? Q.ansage : 1; };

  /* Wirkung der getragenen Waffe m des Gegners e, bevor sie die nächste Salve lädt (enemy-weapons.js) */
  sys.wirkArm = function (e, m) {
    const w = e.guard && Q.waechter[e.def.name];
    if (w) {
      if (m.hit0 === undefined) m.hit0 = m.hit && !m.hit.wk ? m.hit : null;
      m.nr = (m.nr || 0) + 1; m.hit = m.nr % Q.jede ? m.hit0 : { wk: w, push: m.hit0 && m.hit0.push }; return;
    }
    for (const q of Q.traeger) if (q[0] === e.type && q[1] === m.w.id && G.S.stufe >= q[3]) m.hit = { wk: q[2] };
  };

  /* ---------- Am Schiff: Eis, tote Waffen, zerrissener Schild, Haken; Betäubung zeichnet impact.js ---------- */
  sys.drawWirkung = function (c, t) {
    const S = G.S, p = S.p, K = SP.SIZE.ship; if (!(p.wkT > 0) || p.wk === 'stun') return;
    const f = Q.arten[p.wk].farbe, ruhig = sys.calm(), q = ruhig ? 0 : t, k = Math.min(1, p.wkT / 0.3); c.lineJoin = 'round';
    if (p.wk === 'slow') {   // Eis: Schollen am Rumpf, dazu ein kalter Schein
      c.globalAlpha = 0.3 * k; c.fillStyle = f; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.3, r = (i % 2 ? 17 : 25) * K; c.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } c.closePath(); c.fill();
      c.globalAlpha = 0.95 * k; c.strokeStyle = '#eafcff'; c.lineWidth = 1.6; c.beginPath();
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.26, x = p.x + Math.cos(a) * 15 * K, y = p.y + Math.sin(a) * 15 * K, u = p.x + Math.cos(a) * 28 * K, v = p.y + Math.sin(a) * 28 * K, n = 5 * K; c.moveTo(x - Math.sin(a) * n, y + Math.cos(a) * n); c.lineTo(u, v); c.lineTo(x + Math.sin(a) * n, y - Math.cos(a) * n); }
      c.stroke();
    } else if (p.wk === 'jam') {   // jede Mündung dunkel mit Kreuz, gelegentlich ein Funke
      for (let i = 0; i < S.weapons.length; i++) {
        const w = S.weapons[i], x = p.x + (w.mx || 0) * K, y = p.y + (w.my || 0) * K, r = 8;
        c.globalAlpha = 0.92 * k; c.fillStyle = '#0b0d16'; c.beginPath(); c.arc(x, y, r + 1.5, 0, TAU); c.fill();
        c.strokeStyle = f; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 3.6, y - 3.6); c.lineTo(x + 3.6, y + 3.6); c.moveTo(x + 3.6, y - 3.6); c.lineTo(x - 3.6, y + 3.6); c.stroke();
        if (!ruhig && (Math.floor(t * 9) + i) % 3 === 0) { const a = Math.floor(t * 9) * 1.9 + i * 2; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a + 0.4) * (r + 5), y + Math.sin(a + 0.4) * (r + 5)); c.lineTo(x + Math.cos(a) * (r + 10), y + Math.sin(a) * (r + 10)); c.stroke(); }
      }
    } else if (p.wk === 'short') {   // Schild in Stücken, zwischen den Bruchstellen Funken
      const R = 27 * K; c.strokeStyle = f; c.lineWidth = 2.6; c.globalAlpha = 0.9 * k;
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + q * 0.7, r = R + (i % 2 ? 4 : -1); c.beginPath(); c.arc(p.x, p.y, r, a, a + 0.62); c.stroke(); }
      c.lineWidth = 1.4; c.strokeStyle = '#ffffff'; c.beginPath();
      for (let i = 0; i < 5; i++) { const a = (i + 0.72) * TAU / 5 + q * 0.7, s = Math.floor(q * 14) + i; for (let j = 0; j < 4; j++) { const r = R - 7 + j * 5, b = a + ((s + j) % 2 ? 0.12 : -0.12); if (j) c.lineTo(p.x + Math.cos(b) * r, p.y + Math.sin(b) * r); else c.moveTo(p.x + Math.cos(b) * r, p.y + Math.sin(b) * r); } }
      c.stroke();
    } else if (p.wk === 'hook') {   // gespanntes Seil zum Angreifer, am Schiff der Haken
      const B = S.boss || S.guard, x = B ? B.x : p.x - p.wkX * 260, y = B ? B.y : p.y - p.wkY * 260, a = Math.atan2(y - p.y, x - p.x);
      c.globalAlpha = 0.9 * k; c.strokeStyle = '#03040b'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(x, y); c.lineTo(p.x, p.y); c.stroke(); c.strokeStyle = f; c.lineWidth = 1.8; c.stroke();
      c.lineWidth = 2.4; c.beginPath(); for (let s = -1; s <= 1; s += 2) { c.moveTo(p.x + Math.cos(a) * 24, p.y + Math.sin(a) * 24); c.lineTo(p.x + Math.cos(a + s * 1.1) * 21, p.y + Math.sin(a + s * 1.1) * 21); c.lineTo(p.x + Math.cos(a + s * 1.7) * 13, p.y + Math.sin(a + s * 1.7) * 13); } c.stroke();
    }
    if (p.wk !== 'hook') { c.strokeStyle = f; c.lineWidth = 2; c.globalAlpha = 0.75; c.beginPath(); c.arc(p.x, p.y, 38, -TAU / 4, -TAU / 4 + TAU * Math.min(1, p.wkT / p.wkMax)); c.stroke(); }   // Restzeit
    c.globalAlpha = 1;
  };
})();
