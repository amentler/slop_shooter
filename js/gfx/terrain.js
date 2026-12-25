/* Gelände zeichnen: gefüllte Flächen mit dunkler Füllung, einfacher Textur und heller Kante; normal (nicht additiv)
   hinter Schiffen und Geschossen. Die Texturen kommen aus gfx/textures.js. Dazu die Gelände-Gegner als Flächen. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, V = gfx.view, W = V.W, TAU = Math.PI * 2;
  const hullPattern = gfx.hullPattern, rockSprite = gfx.rockSprite;

  function drawRock(c, x, y, r, rot, solid, v) {
    const s = rockSprite(solid, v), k = r / 48 * 56;
    c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(s, -k, -k, k * 2, k * 2); c.restore();
  }
  function drawGang(c, b) {
    const n = b.st.length, pat = hullPattern(c, b.color);
    c.save(); c.translate(0, b.y);   // Muster wandert mit dem Rumpf
    const da = function (i) { const y = b.y - i * b.step; return y > -b.step - 10 && y < V.H + b.step + 10; };   // Station im Bild?
    for (let side = 0; side < 2; side++) {
      const ex = function (i) { return side ? W - b.st[i][1] * W : b.st[i][0] * W; }, out = side ? W + 14 : -14;
      if (c.stift) {   // Kachelfläche in Vierecken von Station zu Station
        c.fillStyle = pat;
        for (let i = 1; i < n; i++) if (da(i) || da(i - 1)) { c.beginPath(); c.moveTo(out, -(i - 1) * b.step); c.lineTo(ex(i - 1), -(i - 1) * b.step); c.lineTo(ex(i), -i * b.step); c.lineTo(out, -i * b.step); c.fill(); }
      } else {
        c.beginPath(); c.moveTo(out, 0);
        for (let i = 0; i < n; i++) c.lineTo(ex(i), -i * b.step);
        c.lineTo(out, -(n - 1) * b.step); c.closePath();
        c.fillStyle = '#090c16'; c.fill(); c.fillStyle = pat; c.fill();
      }
      c.beginPath();
      for (let i = 0; i < n; i++) if (da(i)) c.lineTo(ex(i), -i * b.step);
      c.lineJoin = 'round'; c.strokeStyle = b.color;
      c.globalAlpha = 0.2; c.lineWidth = 9; c.stroke(); c.globalAlpha = 1; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#ffffff';   // Positionslichter an den Stationen
      for (let i = 1; i < n - 1; i++) c.fillRect(ex(i) + (side ? 6 : -9), -i * b.step - 1.5, 3, 3);
    }
    c.restore();
  }
  function drawSlab(c, b) {
    const x = b.x - b.w / 2, y = b.y - b.h / 2;
    c.save(); c.translate(x, y);
    c.fillStyle = '#090c16'; c.fillRect(0, 0, b.w, b.h); c.fillStyle = hullPattern(c, b.color); c.fillRect(0, 0, b.w, b.h);
    c.strokeStyle = b.color; c.lineJoin = 'round';
    c.globalAlpha = 0.2; c.lineWidth = 8; c.strokeRect(0, 0, b.w, b.h); c.globalAlpha = 1; c.lineWidth = 2; c.strokeRect(0, 0, b.w, b.h);
    c.fillStyle = '#ffffff'; c.fillRect(5, 5, 3, 3); c.fillRect(b.w - 8, 5, 3, 3);
    c.restore();
  }
  const ANSAGE = { spur: 1, biss: 1, takt: 1, lauer: 1, einflug: 1, wand: 1 };   // reine Ansagen: kommen erst nach dem eigenen Feuer (drawAnsagen)
  function drawTerrain(c) {
    const S = SP.game.S;
    if (!S.ter || !S.ter.length) return;
    for (const b of S.ter) {
      if (b.kind === 'gang') drawGang(c, b);
      else if (b.kind === 'plattform') drawSlab(c, b);
      else if (b.kind === 'rock') drawRock(c, b.x, b.y, b.r, b.rot, true, b.v);
      else if (gfx.TER[b.kind] && !ANSAGE[b.kind]) gfx.TER[b.kind](c, b, S.t);
    }
    c.globalAlpha = 1;
  }
  function drawAnsagen(c) {
    const S = SP.game.S; gfx.pfeile(c, S);
    if (!S.ter || !S.ter.length) return;
    c.lineCap = 'butt';
    for (const b of S.ter) if (ANSAGE[b.kind]) gfx.TER[b.kind](c, b, S.t);
    c.globalAlpha = 1;
    if (S.L.id === 'spiegelmeer') gfx.spiegelgasse(c, S, S.t);
  }
  /* Gelände-Gegner als Flächen: zerstörbarer Meteorit und Geschütz (Sockel + drehbares Rohr). */
  function drawSolid(c, e) {   // zerstörbarer Meteorit; das Geschütz zeichnet enemy-art.js
    drawRock(c, e.x, e.y, e.r / SP.game.ROCK_HIT, e.rot, false, e.v | 0);
    const fl = SP.fx.flashOf(e); if (fl > 0) { c.globalAlpha = fl / 2; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(e.x, e.y, e.r * 0.9, 0, TAU); c.fill(); c.globalAlpha = 1; }
    gfx.fxBody(c, e);
  }

  gfx.TER = {};   // weitere Geländearten: js/gfx/umfeld.js
  gfx.drawTerrain = drawTerrain; gfx.drawAnsagen = drawAnsagen; gfx.drawSolid = drawSolid;
})();
