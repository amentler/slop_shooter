/* Abprallen (w.prall, Werte: SP.GUMMI in js/data/weapons.js): Geschosse springen von Gegnern, Gelände, seitlichem und oberem Bildrand ab,
   Dauerstrahl und Railgun knicken ab, Stoßwellen kehren um. Nach unten hinaus ist ein Schuss weg; das eigene Schiff trifft er nie.
   Am Geschoss: fed = Abpraller, die noch übrig sind; war = Gegner, die es schon getroffen hat; platt = bis dahin ist der Ball
   eingedrückt gezeichnet. b.prall gehört den Spiegeln (umfeld.js): Ein Spiegel wirft jeden Schuss einmal umsonst zurück. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, Q = SP.GUMMI, TAU = Math.PI * 2;
  let ping = -1;

  /* Kurzer Ring und leiser Ton, beides gedrosselt: Hunderte Abpraller je Sekunde bleiben lesbar */
  function zeigen(x, y, r, color) {
    const S = G.S, t = Math.floor(S.t * 10);
    if (S.prallT !== t) { S.prallT = t; S.prallN = 0; }
    if (S.prallN++ >= Q.zeigen) return;
    FX.ring(x, y, 7 + r, color, 0.16, { lw: 2 });
    if (Math.abs(S.t - ping) > 0.12) { ping = S.t; SP.audio.play('reflect', { vol: 0.16, k: 0.7 }); }
  }
  /* Ein Abpraller ist verbraucht: Der Schuss wird schwächer und darf frühere Ziele wieder treffen (dann nur noch mit Q.wieder) */
  function zaehlt(b) {
    b.fed--; b.dmg *= Q.schaden; if (b.chain > Q.kette) b.chain = Q.kette; b.platt = G.S.t + 0.1;
    if (b.hit) for (const e of b.hit) if (!b.war || b.war.indexOf(e) < 0) (b.war || (b.war = [])).push(e);
    b.hit = null;
    if (b.form === 'flame') b.life = Math.min(b.max, b.life + Q.flamme);
    zeigen(b.x, b.y, b.r, b.color);
  }
  function spiegeln(b, nx, ny) { const d = b.vx * nx + b.vy * ny; if (d < 0) { b.vx -= 2 * d * nx; b.vy -= 2 * d * ny; } return d < 0; }
  /* Normale des Geländes bei (x, y): weg von den Richtungen, in denen es steht; null = ringsum frei oder ringsum Wand */
  function normale(x, y) {
    for (let r = 5; r <= 15; r += 5) {
      let nx = 0, ny = 0;
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12, cs = Math.cos(a), sn = Math.sin(a); if (sys.terrainHit(x + cs * r, y + sn * r, 1)) { nx -= cs; ny -= sn; } }
      const l = Math.sqrt(nx * nx + ny * ny);
      if (l > 0.3) return [nx / l, ny / l];
    }
    return null;
  }

  /* Seitlicher und oberer Bildrand. Wer dort durch ein Pendel ohnehin umkehrt (rueck) oder ums Schiff kreist, prallt nicht ab. */
  function kante(b) {
    if (!(b.fed > 0) || b.rueck || b.kreist) return;
    const r = Math.min(8, b.r); let ab = false;
    if (b.x < r && b.vx < 0) { b.x = r; b.vx = -b.vx; ab = true; } else if (b.x > W - r && b.vx > 0) { b.x = W - r; b.vx = -b.vx; ab = true; }
    if (b.y < r && b.vy < 0) { b.y = r; b.vy = -b.vy; ab = true; }
    if (ab) { b.ox = b.oy = 0; zaehlt(b); }
  }
  /* Gelände: true = der Schuss endet hier doch */
  function wand(b, dt) {
    const frei = b.prall; b.prall = 0;
    if (sys.bounce(b, false, dt) === 1) { b.prall = 1; if (frei) zaehlt(b); return false; }
    b.prall = frei;
    if (!sys.terrainHit(b.x, b.y, 2)) return false;
    let x0 = b.x - b.vx * dt, y0 = b.y - b.vy * dt, x1 = b.x, y1 = b.y;
    if (sys.terrainHit(x0, y0, 2)) {   // die Wand ist auf ihn zugewandert
      const q = normale(x0, y0); if (q) { x0 += q[0] * 9; y0 += q[1] * 9; }
      if (!q || sys.terrainHit(x0, y0, 2)) { b.fed = 0; return true; }
    } else for (let i = 0; i < 4; i++) { const x = (x0 + x1) / 2, y = (y0 + y1) / 2; if (sys.terrainHit(x, y, 2)) { x1 = x; y1 = y; } else { x0 = x; y0 = y; } }
    const n = normale(x0, y0);
    b.x = x0; b.y = y0; b.ox = b.oy = 0;
    if (!n) { b.vx = -b.vx; b.vy = -b.vy; } else spiegeln(b, n[0], n[1]);
    zaehlt(b);
    return false;
  }

  /* Nächster Gegner um (x, y) für die Weiterreise, höchstens weit entfernt und nicht hinter der getroffenen Fläche (Normale n, sonst beliebig).
     nicht = kommt nicht in Frage, war = schon getroffen, nur wenn sich nichts Frisches findet */
  function ziel(x, y, weit, n, nicht, war) {
    let best = null, bd = weit * weit;
    for (const e of G.S.enemies) {
      if (e.dead || e.zu || e.y < 0 || e.y > V.H || nicht.indexOf(e) >= 0) continue;
      const dx = e.x - x, dy = e.y - y, d2 = dx * dx + dy * dy;
      if (d2 >= weit * weit || (n && dx * n[0] + dy * n[1] < Q.eng * Math.sqrt(d2))) continue;
      const rang = sys.zielRang(e, d2) * (war && war.indexOf(e) >= 0 ? 9 : 1);
      if (rang < bd || (!best && rang < Infinity)) { bd = rang; best = e; }
    }
    return best;
  }
  /* Vom Gegner e: weiter zum nächsten, sonst nach den Regeln des Aufpralls. Eine Flamme ohne nächstes Ziel brennt einfach durch ihn hindurch. */
  function gegner(b, e) {
    const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1, px = b.x - b.vx * 0.012 - e.x, py = b.y - b.vy * 0.012 - e.y, l = Math.sqrt(px * px + py * py) || 1, platte = e.def.solid === 'wand', n = platte ? [0, b.vy > 0 ? -1 : 1] : [px / l, py / l];   // Mauerplatte: flach und nicht gleich zur nächsten Platte
    const flamme = b.form === 'flame', z = ziel(b.x, b.y, (flamme ? 0.6 : (b.w && b.w.sprung) || 1) * Q.weite, flamme ? null : n, platte ? G.S.enemies.filter(function (o) { return o.type === e.type; }) : [e], b.war);
    if (flamme && !z) { (b.hit || (b.hit = [])).push(e); return; }
    if (z) {   // hält vor
      const t = Math.sqrt((z.x - b.x) * (z.x - b.x) + (z.y - b.y) * (z.y - b.y)) / sp, dx = z.x + (z.mvx || 0) * t - b.x, dy = z.y + (z.mvy || 0) * t - b.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      b.vx = dx / d * sp; b.vy = dy / d * sp;
    } else if (!spiegeln(b, n[0], n[1])) { b.vx = n[0] * sp; b.vy = n[1] * sp; }
    (b.hit || (b.hit = [])).push(e); zaehlt(b); b.hit = [e];
  }

  /* ---------- Strahlen ----------
     Ein Strahl endet an seinem letzten Ziel, am Gelände oder am Bildrand und läuft von dort zum nächsten Gegner, den er noch nicht getroffen
     hat; an Wand und Rand sonst gespiegelt. Je Bild trifft er jeden Gegner höchstens einmal, jedes Stück mit schaden weniger. */
  function rand(x, y, dx, dy) {   // Strecke bis zum Bildrand
    return Math.max(0, Math.min(dx > 1e-6 ? (W - x) / dx : dx < -1e-6 ? -x / dx : 1e9, dy > 1e-6 ? (V.H - y) / dy : dy < -1e-6 ? -y / dy : 1e9));
  }
  /* w, Ursprung (x, y), Richtung (dx, dy) und Länge len des ersten Stücks, grund = 'gegner' | 'frei' (woran es endet), da = schon getroffen,
     half = halbe Trefferbreite, durch = so viele durchdringt jedes Stück. hit(e, h, j, k, x, y, dx, dy) je Treffer (j-ter des Stücks k),
     weg(x, y, a, len, k) je Stück. Liefert die Länge des ersten Stücks, am Bildrand gekappt. */
  function knick(w, x, y, dx, dy, len, grund, da, half, durch, hit, weg) {
    const S = G.S, bis = rand(x, y, dx, dy), wand0 = grund !== 'gegner' && len < bis - 1;
    len = Math.min(len, bis); const erst = len;
    let art = grund === 'gegner' ? 'gegner' : wand0 ? 'wand' : 'rand';
    for (let k = 1; k <= w.prall; k++) {
      const zurueck = art === 'wand' ? Math.min(len, 9) : art === 'rand' ? Math.min(len, 2) : 0;
      x += dx * (len - zurueck); y += dy * (len - zurueck);
      if (art === 'rand' && y > V.H - 6) break;   // nach unten hinaus
      const z = ziel(x, y, Q.weite * w.sprung * 1.3, null, da, null);
      if (z) { const ex = z.x - x, ey = z.y - y, l = Math.sqrt(ex * ex + ey * ey) || 1; dx = ex / l; dy = ey / l; }
      else {
        if (art === 'gegner') break;
        const n = art === 'wand' ? normale(x, y) : x < 6 ? [1, 0] : x > W - 6 ? [-1, 0] : [0, 1]; if (!n) break;
        const p = dx * n[0] + dy * n[1]; if (p < -0.97) break;   // liefe nur auf sich selbst zurück
        dx -= 2 * p * n[0]; dy -= 2 * p * n[1];
      }
      const hits = []; let cnt = 0; art = 'rand'; len = rand(x, y, dx, dy);
      const tl = sys.terrainRay(x, y, dx, dy, len); if (tl < len) { len = tl; art = 'wand'; }
      for (const e of S.enemies) { if (e.dead || e.y < -e.r || da.indexOf(e) >= 0) continue; const h = sys.ray(e, x, y, dx, dy, half + (e.boss ? 2 : e.R - e.r)); if (h && h.d - h.r <= len) { h.e = e; hits.push(h); } }
      hits.sort(function (u, v) { return u.d - v.d; });
      for (const h of hits) { da.push(h.e); hit(h.e, h, cnt++, k, x, y, dx, dy); if (cnt > durch) { len = Math.max(10, h.d - h.r * 0.4); art = 'gegner'; break; } }
      weg(x, y, Math.atan2(dy, dx), len, k);
    }
    return erst;
  }

  /* ---------- Stoßwellen ----------
     Am Ende ihres Wegs kehrt die Front um: Von dort läuft ein schwächeres Echo zurück und trifft jeden noch einmal. Es schleudert niemanden,
     sonst triebe es die Gegner aufs Schiff. */
  function echo(f) {
    const S = G.S, w = f.w, n = f.echo === undefined ? w.prall : f.echo;
    if (!(n > 0) || f.ring || S.fronts.length >= SP.STOSS.max) return null;
    const q = Object.assign({}, f, { hit: [], satt: (f.satt || 0) + f.hit.length * 0.5, out: 0, r: 0, dmg: f.dmg * Q.schaden, sprung: false, last: null, echo: n - 1, lim: undefined, dead: false });
    if (!w.fern) {
      let weg = f.R; if (f.lim) weg = Math.max(20, Math.min(weg, f.lim[f.lim.length >> 1] - 14));
      const a = sys.frontDir(f), x = f.x + Math.cos(a) * weg, y = f.y + Math.sin(a) * weg;
      q.x = Math.max(8, Math.min(W - 8, x)); q.y = Math.max(8, Math.min(V.H - 8, y)); q.a = a + Math.PI; q.R = f.R * 0.92;
    }
    zeigen(q.x, q.y, 10, f.color);
    return q;
  }
  Object.assign(sys, { prallKante: kante, prallWand: wand, prallGegner: gegner, knick: knick, frontEcho: echo, prallNormale: normale });
})();
