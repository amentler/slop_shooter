/* Beigaben der Bosse zeichnen (Regeln: js/game/boss-zugabe.js): der Hydrakopf samt Hals, der von unten zustößt, und das Herz des Leviathan hinter seinen Rippen.
   Der abgetauchte Kopf fehlt am Leib der Hydra (h.weg, js/gfx/boss-art.js). Nach boss-art.js laden. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, TAU = Math.PI * 2;
  gfx.SHAPES.bosskopf = [0, 18, 12, 8, 18, -14, 8, -18, -8, -18, -18, -14, -12, 8]; gfx.SHAPES.bossherz = [0, 16, 14, 2, 12, -12, 0, -8, -12, -12, -14, 2];
  art.enemy.bosskopf = function (c, e, t, fl) {
    const o = e.maul === undefined ? 0.3 : e.maul, H = gfx.view.H, n = e.von ? Math.ceil(Math.max(0, H + 30 - e.y) / (15 * (e.z || 1))) : 2;
    c.rotate(Math.PI);   // Maul nach oben
    for (let i = n; i > 0; i--) art.put(c, 'hyd-hals', Math.sin(t * 5 + i * 0.7) * 3 * Math.min(1, i / 3), -12 - i * 15, 0, 1, 1, fl);
    art.glow(c, 0, 14, 7 + 11 * o, e.offen ? '#fff2a8' : '#3dff8a', 0.9);
    art.put(c, 'hyd-kiefer', 7, 14, -0.1 - 0.65 * o, 1, 1, fl); art.put(c, 'hyd-kiefer', -7, 14, 0.1 + 0.65 * o, -1, 1, fl); art.put(c, 'hyd-kopf', 0, 0, 0, 1, 1, fl);
    if (e.offen) { c.strokeStyle = '#fff2a8'; c.lineWidth = 2; c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 14); c.beginPath(); c.arc(0, 0, 27, 0, TAU); c.stroke(); c.globalAlpha = 1; }
  };
  /* Das Herz sitzt im Leib: Der Boss wird nach den Gegnern gezeichnet, also malt er es mit; einzeln (Prüfungen) zeichnet es sich selbst */
  const herz = function (c, e, t, fl) {
    const k = e.offen === undefined ? 1 : e.offen, puls = 1 + 0.12 * Math.sin(t * 9);
    c.rotate((e.dreh === undefined ? Math.PI / 2 : e.dreh) - Math.PI / 2);
    c.fillStyle = '#04071a'; c.beginPath(); c.ellipse(0, 0, 30, 21, 0, 0, TAU); c.fill();
    if (k > 0) { art.glow(c, 0, 0, 30 * k * puls, '#ff4d7a', 0.9 * k); c.globalAlpha = k; c.fillStyle = fl ? '#ffffff' : '#ffd0dc'; c.beginPath(); c.arc(0, 0, 9 * puls, 0, TAU); c.fill(); c.globalAlpha = 1; }
    c.strokeStyle = k > 0.6 ? '#ffb0c4' : '#9fb8ff'; c.lineWidth = 4; c.lineCap = 'round';   // zwei Reihen Rippen: zu greifen sie über der Mitte ineinander, offen klappen sie zur Seite
    for (let s = -1; s <= 1; s += 2) for (let q = -1; q <= 1; q++) { const y = q * 12 + s * 3 * (1 - k), x = 32, i = 2 + 22 * k; c.beginPath(); c.moveTo(s * x, y); c.quadraticCurveTo(s * (x + i) / 2, y - 7, s * i, y); c.stroke(); }
    c.lineCap = 'butt';
  };
  art.enemy.bossherz = function (c, e, t, fl) { if (!e.von) herz(c, e, t, fl); };
  const leib = art.boss.leviathan;
  art.boss.leviathan = function (c, e, t, fl) {
    leib(c, e, t, fl); if (!e.herz) return; const s = e.seg[1]; c.save(); c.translate(s.x, s.y); herz(c, e.herz, t, fl); c.restore();
  };
})();
/* Todesarten wie die der Bosse, zu denen sie gehören */
Object.assign(window.SP.fx.deaths.MAP, { bosskopf: 'ausbrennen', bossherz: 'dematerialisieren' });
