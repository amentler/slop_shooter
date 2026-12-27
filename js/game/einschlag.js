/* Einschlag am eigenen Schiff: Jedes Gegnergeschoss, das das Schiff berührt, endet sichtbar dort – auch in der Schonzeit nach einem
   Treffer (p.inv), am Schild und als Streifschuss an Flügel oder Bug. Schaden macht weiterhin nur der Trefferkreis (S.ship.treff)
   außerhalb der Schonzeit. Durchdringend sind allein die schweren Waffen: Strahlen (samt Railgun, Lichtbogen, Faden) und Stoßwellen;
   sie liegen in S.ebeams und S.efronts und zeigen beim Durchgang einen Einschlag (durchgang, Aufruf aus hurt). Der Durchschlag der
   Spielerwaffen hat damit nichts zu tun. Bild: js/gfx/einschlag.js. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, K = SP.SIZE.ship * 1.12;   // Umriss in der gezeichneten Größe
  const NAH = 30;   // außerhalb dieses Abstands zur Mitte berührt nichts den Umriss
  let vx = 0, vy = 0, vt = -9, weg = [0, 0];   // Ort des Schiffs im Bild davor und sein Weg seitdem

  /* Quadrat des kleinsten Abstands der Strecke (ax, ay)–(bx, by) vom Ursprung */
  function nah2(ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, k = l > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0, x = ax + dx * k, y = ay + dy * k;
    return x * x + y * y;
  }
  /* Liegt der Kreis (x, y, r), gemessen ab der Schiffsmitte, am oder im Umriss des Schiffs? */
  function amUmriss(id, x, y, r) {
    const s = SP.gfx.SHAPES[id], n = s.length; let drin = false;
    for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
      const ax = s[j] * K, ay = s[j + 1] * K, bx = s[i] * K, by = s[i + 1] * K;
      if (nah2(ax - x, ay - y, bx - x, by - y) < r * r) return true;
      if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) drin = !drin;
    }
    return drin;
  }
  /* Einmal je Bild vor den Geschossen: merkt den Weg des Schiffs, damit schnelle Schüsse nicht zwischen zwei Bildern hindurchspringen */
  sys.einschlagBild = function () {
    const S = G.S, p = S.p, dx = p.x - vx, dy = p.y - vy, neu = S.t < vt || S.t - vt > 0.2 || dx * dx + dy * dy > 3600;
    weg = neu ? [0, 0] : [dx, dy]; vx = p.x; vy = p.y; vt = S.t;
  };
  /* Berührt das Geschoss b (vorher an bx, by) das Schiff? Endet es, ist b.dead gesetzt. */
  sys.einschlag = function (b, bx, by) {
    const S = G.S, p = S.p;
    if (p.skill === 'phase') return;   // Phasenflug: das Schiff ist ungreifbar
    const x = b.x - p.x, y = b.y - p.y, ax = bx - p.x + weg[0], ay = by - p.y + weg[1], R = NAH * K + b.r;
    const d2 = nah2(ax, ay, x, y), rr = b.r + (S.ship.treff || 5);
    if (d2 > R * R) return;
    const schild = !(p.aus > 0) && p.shield > S.maxShield * 0.08;   // ein eben erst nachladender Rest zählt im Bild als Hülle
    if (d2 < rr * rr) {
      let weh = p.inv <= 0 && !S.over;
      const schutz = p.inv > 0;
      if (!schutz || S.endlos) weh = sys.hurt(b.dmg, b) === true || weh;   // im Endlosmodus kann er trotz Schutz zählen (hurt in combat.js)
      if (schutz && !weh && S.ber) sys.mStreif(b, true);
      b.dead = true; SP.fx.einschlag(b, schild, weh);
    } else if (x * (x - ax) + y * (y - ay) >= 0 && amUmriss(S.shipId, x, y, b.r)) {   // schon am nächsten Punkt vorbei: Streifschuss ohne Schaden
      if (S.ber) sys.mStreif(b, false);
      b.dead = true; SP.fx.einschlag(b, schild, false);
    }
  };
  /* Strahl oder Welle geht durch das Schiff: Einschlag zeigen, bei Dauerstrahlen höchstens alle 0,12 s */
  sys.durchgang = function (q) {
    const S = G.S, p = S.p;
    if (!q || (!q.style && !q.arc) || p.dead || p.skill === 'phase' || S.t < (q.einT || 0)) return;
    q.einT = S.t + 0.12; SP.fx.durchschuss(q, p.shield > S.maxShield * 0.08 || p.skill === 'schild');
  };
})();
