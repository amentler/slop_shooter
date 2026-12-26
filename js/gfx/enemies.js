/* Gegner und Bosse zeichnen: Gestalt aus gfx.art (enemy-art.js, boss-art.js) mit Schräglage und Aufblitzen, Zier der
   Elitegegner, montierte Waffe, Brand- und Strahlzustand, Ziellinie des Stachels, Lichtfäden des Hüters. */
(function () {
  'use strict';
  const SP = window.SP, FX = SP.fx, gfx = SP.gfx, V = gfx.view, TAU = Math.PI * 2, art = gfx.art;
  const SHAPES = gfx.SHAPES, poly = gfx.poly, GOLD = '#ffd84d';

  /* Umrisse für Brand und Strahlkante (FX.body): Hauptkörper der neuen Gestalten */
  const mir = art.mir;
  Object.assign(SHAPES, {
    drone: mir([0, 10, 8, 14, 13, 0, 9, -12, 0, -9]), jaeger: mir([0, 11, 3.6, 3, 9, 1.5, 15.5, 17, 19, 5, 14, -8, 5.5, -9, 3, -16, 0, -17]),
    kamikaze: mir([0, 18, 5, 15, 6.5, 8, 3.4, 1, 3.4, -5, 12, -11, 12.5, -17, 3, -13, 0, -14]), panzer: mir([0, 25, 9, 24, 21, 18, 24, 6, 23, -10, 18, -20, 0, -21]),
    querlaeufer: mir([0, 13, 3.5, 6, 13, 1, 22, -8, 14, -7, 4.5, -5, 2.2, -12, 6, -19, 0, -16]), minenleger: mir([0, 16, 4, 11, 9, 14.5, 15, 8, 18, -2, 14, -9, 6, -11, 0, -9]),
    bollwerk: mir([0, 24, 10, 18, 15, 6, 15, -8, 10, -19, 0, -22]), spalter: mir([0, 20, 7, 8, 14, 14, 19, -4, 14, -9, 11, -18, 5, -8, 0, -15]),
    scherbe: [0, 12, 7, 1, 9, -6, 2, -10, -3, -5, -7, -8, -5, 2], brutschiff: mir([0, -24, 12, -22, 22, -13, 28, 1, 26, 9, 20, 5, 15, 12, 9, 7, 4, 13, 0, 9]),
    stachel: mir([0, 23, 2.8, 8, 4.8, -4, 3.4, -14, 0, -17]), elster: mir([0, 8, 5, 3, 21, 9, 22, 2, 10, -8, 3, -7, 0, -11]),
    goliath: mir([0, 38, 15, 36, 21, 27, 56, 29, 64, 36, 92, 29, 106, 12, 106, -10, 94, -24, 66, -26, 58, -36, 26, -37, 19, -46, 0, -46]),
    hydra: mir([0, 26, 12, 30, 26, 22, 36, 6, 44, -10, 32, -14, 38, -32, 20, -24, 10, -38, 0, -28]), leviathan: mir([0, 42, 14, 41, 27, 33, 36, 16, 38, -6, 32, -26, 18, -36, 0, -38]),
    arachne: mir([0, 31, 8, 31, 14, 24, 18, 14, 13, 1, 18, -16, 26, -29, 27, -41, 20, -56, 9, -65, 0, -67])
  });
  function fxBody(c, e) {
    const S = SP.game.S;
    if (!(e.burnT > 0) && !(e.charEnd > S.t) && !(e.beamEnd > S.t)) return;
    const s = SHAPES[e.type];
    if (e.def.solid || !s) { c.beginPath(); c.arc(e.x, e.y, e.boss ? 24 * e.z : e.r, 0, TAU); }
    else poly(c, s, e.x, e.y, e.z || 1, e.type === 'leviathan' ? (e.dir || Math.PI / 2) - Math.PI / 2 : e.rot);
    FX.body(c, e, S.t);
  }
  function elite(c, e, t) {   // goldene Klammern, die den Körper umkreisen
    c.strokeStyle = GOLD; c.lineWidth = 2; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const a = t * 1.1 + i * TAU / 3; c.beginPath(); c.arc(e.x, e.y, e.r + 5, a, a + 1.25); c.stroke(); art.glow(c, e.x + Math.cos(a + 1.25) * (e.r + 5), e.y + Math.sin(a + 1.25) * (e.r + 5), 4, GOLD, 0.9); }
  }
  /* Schräglage beim seitlichen Flug, geglättet; reine Anzeige (e.bk) */
  function bank(e) { const b = Math.max(-1, Math.min(1, (e.mvx || 0) / 130)); const d = Math.max(0, Math.min(0.1, e.t - (e.bkT === undefined ? e.t : e.bkT))); e.bkT = e.t; return (e.bk = e.bk === undefined ? b : e.bk + (b - e.bk) * (1 - Math.pow(0.86, d * 60))); }   // je Zeit, nicht je Bild

  gfx.drawEnemies = function (c, t) {
    const S = SP.game.S;
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    for (const e of S.enemies) {   // Lichtfäden des Hüters unter allen Körpern
      if (!e.links) continue;
      for (const o of e.links) if (!o.dead) {
        const mx = (e.x + o.x) / 2 + Math.sin(t * 5 + o.x) * 8, my = (e.y + o.y) / 2;
        c.strokeStyle = e.def.color; c.lineWidth = 1.6; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(e.x, e.y); c.quadraticCurveTo(mx, my, o.x, o.y); c.stroke();
        c.globalAlpha = 0.55; c.lineWidth = 1.4; c.beginPath(); c.arc(o.x, o.y, o.r + 5, 0, TAU); c.stroke(); c.globalAlpha = 1;
      }
    }
    for (const e of S.enemies) {
      if (e.y < -140) continue;
      if (S.nacht > 0 && gfx.nachtlicht(c, e, t)) continue;   // Nachtseite: ferne Gegner sind nur Lichter (umfeld.js)
      if (e.burnT > 0) FX.heat(c, e, t);
      gfx.drawEnemy(c, e, t);
    }
    gfx.drawSchilde(c, S);
    c.lineCap = 'butt'; c.lineJoin = 'round';
  };
  gfx.drawEnemy = function (c, e, t) {
    const fl = FX.flashOf(e);
    if (e.def.solid === 'rock') { gfx.drawSolid(c, e); return; }
    if (e.elite) elite(c, e, t);
    if (e.type === 'stachel' && !e.mode && e.aimT) {   // Ziellinie: erst gestrichelt, eingerastet weiß
      const lock = e.aimT >= e.aimV * 2 / 3;
      if (SP.game.S.L.ohneLinie) { const k = Math.min(1, e.aimT / e.aimV); art.glow(c, e.x, e.y + 14 * e.z, (6 + 14 * k) * e.z, lock ? '#ffffff' : e.def.color, 0.4 + 0.6 * k); if (lock) art.glow(c, e.x, e.y, 22 * e.z, e.def.color, 0.9); } else {   // ohne Linie: Die Spitze glüht auf, eingerastet weiß; dann steht er kurz still und stürzt
      c.strokeStyle = lock ? '#ffffff' : e.def.color; c.lineWidth = lock ? 2 : 1; c.globalAlpha = lock ? 0.9 : 0.25 + 0.4 * e.aimT;
      if (!lock) c.setLineDash([5, 8]);
      c.beginPath(); c.moveTo(e.x, e.y + 20 * e.z); c.lineTo(e.x, V.H); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    }
    const rk = e.ruck ? SP.game.S.t - e.ruck.t : 1, zu = rk < 0.3 ? 5 * Math.exp(-12 * rk) * Math.cos(30 * rk) : 0;   // Stoßwelle am Boss: kurzes Zucken
    c.save(); c.translate(e.x + (zu && e.ruck.x * zu), e.y - 2.5 * fl + (zu && e.ruck.y * zu)); if (e.z) c.scale(e.z, e.z);   // Größenfaktor (SP.SIZE) samt Elitezuschlag
    if (e.boss) art.boss[e.type](c, e, t, fl);
    else {
      if (e.rot && !e.def.solid) c.rotate(e.rot);
      art.enemy[e.type](c, e, t, fl, e.rot ? 0 : bank(e));
    }
    c.restore(); c.globalAlpha = 1;
    if (e.arm) gfx.drawArm(c, e, t);
    fxBody(c, e);
  };
  gfx.fxBody = fxBody;
})();
