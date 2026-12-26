/* Prüft alle Waffen im Schießstand (Stufe 1, ohne Bild, ohne Speichern) und meldet drei Dinge. Aufruf: tools\waffen.ps1, Grundlage: BALANCE.md 31.
     doppel     zwei Waffen mit derselben Mechanik (Geschossart und Eigenschaften), denen auch Zahl, Folge, Weite, Größe und Öffnung bis auf 30 % gleichen und die
                dieselben Ziele treffen
     unter      eine Waffe ist gegen Einzelziel, Gruppe und beim Räumen um mehr als ein Viertel schwächer als eine ihrer Zutaten mit einem Baustein weniger, gleicher
                Geschossart und gleichem Aufladen, und nicht kühler (zielsuchende Geschosse gegen gerade: such)
     ausreisser Stärke (Einzelziel, Gruppe, Räumen, geometrisch gemittelt) unter 0,3 oder über 3,3 der Mitte aller Waffen aus gleich vielen Bausteinen (mit Miniaturizer unter sich; ohne die Flashlight, die nur blendet)
   Einfache Ziele stehen still: Zielsuchende sehen hier schwächer aus als im Flug, darum die weiten Grenzen. */
(function () {
  'use strict';
  const GRENZE = { tol: 1.3, bild: 0.95, unter: 1.25, such: 1.9, tief: 0.3, hoch: 3.3 };
  window.addEventListener('load', function () {
    const SP = window.SP, G = SP.game, sys = G.sys, V = SP.gfx.view, W = V.W, R = SP.range, q = new URLSearchParams(location.search), t0 = performance.now();
    const fertig = function (o) { o.ms = Math.round(performance.now() - t0); const p = document.createElement('pre'); p.textContent = '@@A@@' + JSON.stringify(o) + '@@Z@@'; document.body.appendChild(p); document.title = 'WAFFEN fertig'; };
    try {
      SP.saveReadonly = true;
      const nur = q.get('nur') ? q.get('nur').split(',') : null, H = 700, DT = 1 / 60, HP = 1e8, cv = document.createElement('canvas');
      const ids = (nur || SP.weaponIds()).filter(function (id) { return SP.istWaffe(id); });
      if (!R.open({ canvas: cv, w: W, h: H, zoom: 1, weapon: ids[0] + ':1', target: 'ziel', quality: 0 })) throw new Error('Schießstand öffnet nicht');
      const inside = function (fn) { const S = R.state(), o = [G.S, V.H, V.bot, V.scale, SP.rng]; G.S = S; V.H = H; V.bot = 24; V.scale = 1; try { return fn(S); } finally { G.S = o[0]; V.H = o[1]; V.bot = o[2]; V.scale = o[3]; SP.rng = o[4]; } };
      const RASTER = []; [-160, -80, 0, 80, 160].forEach(function (x) { [0.84, 0.66, 0.45, 0.20].forEach(function (y) { RASTER.push(['drone', x, y]); }); });
      const SZEN = { fern: [[['schuetze', 0, 0.26]], 6], nah: [[['schuetze', 0, 0.82]], 4], seite: [[['schuetze', 130, 0.26]], 5], raster: [RASTER, 8], raeum: [RASTER, 8, 60] };
      const lauf = function (id, z, T, hp) {   // hp = sterbliche Ziele, die nach einer Sekunde wieder dastehen
        R.setWeapon(id + ':1');
        const S = R.state(), neu = [], setz = function (o, h) { const e = sys.spawnEnemy(o[0], W / 2 + o[1], o[2] * H); e.def = Object.assign(Object.create(e.def), { ai: '', speed: 0, fire: null, split: null }); e.homeX = e.x; e.homeY = e.y; e.fireT = 1e9; e.hp = e.maxhp = h; return e; };
        let E = [], tot = 0;
        inside(function () { S.enemies.length = 0; if (hp) setz(['drone', 0, -0.5], HP); E = z.map(function (o) { return setz(o, hp || HP); }); });
        const w = S.weapons[0]; if (w.charge) w.fireT = 0.5 / w.rate;
        for (let i = 0, n = Math.round(T / DT); i < n; i++) {
          S.p.heat = 0; S.p.overheat = false; S.p.energy = S.st.energyCap;
          for (const x of S.weapons) if (x.charge && x.ready) x.trig = true;
          R.step(DT);
          if (!hp) continue;
          for (let j = 0; j < E.length; j++) if (E[j] && E[j].dead) { tot++; neu.push([S.t + 1, j]); E[j] = null; }
          while (neu.length && neu[0][0] <= S.t) { const o = neu.shift(); inside(function () { E[o[1]] = setz(z[o[1]], hp); }); }
        }
        return hp ? tot / T : E.map(function (e) { return (HP - e.hp) / T; });
      };
      const sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
      const alle = ids.map(function (id) {
        const w = SP.buildWeapon(id + ':1'), d = SP.MODULES[id], m = {}, fl = [];
        for (const s in SZEN) m[s] = lauf(id, SZEN[s][0], SZEN[s][1], SZEN[s][2]);
        const o = { id: id, name: d.name.replace(/\u00AD/g, ''), from: d.from || [id], einzel: !!d.einzel, form: w.form, lenkt: w.homing, lade: w.charge, heat: w.heat, best: Math.max(sum(m.fern), sum(m.nah)), seite: sum(m.seite), gruppe: sum(m.raster), raeumt: m.raeum, bild: m.raster };
        ['charge', 'rail', 'homing', 'aim', 'bomben', 'wave', 'chain', 'frost', 'hold', 'burn', 'ring', 'blend', 'wende', 'reihe'].forEach(function (k) { if (w[k]) fl.push(k); });
        if (w.aimR && !w.homing && !w.aim) fl.push('nahziel'); if (w.shown > 1) fl.push('faecher'); if (w.explode && w.form !== 'flame') fl.push('knall');
        fl.push('p' + (w.form === 'flame' || w.form === 'front' ? 0 : w.pierce >= 50 ? 2 : Math.min(1, w.pierce)), 'a' + w.prall, 'k' + w.chain, o.seite > 0.3 * Math.max(1, o.best) ? 'seitlich' : '', sum(m.fern) < 0.15 * sum(m.nah) ? 'nurnah' : '');
        o.art = w.form + '|' + (w.stoff || []).join('+') + '|' + fl.join('+');
        o.mass = [w.shown, w.form === 'beam' && !w.rail && !w.charge ? 1 : w.form === 'flame' && !w.charge ? w.rate : w.rate * w.salvo, w.form === 'flame' ? SP.flameReach(w) : w.form === 'front' ? w.reach : w.form === 'beam' ? 1 : w.speed, w.form === 'beam' ? w.width : w.size, w.form === 'flame' ? 0 : w.explode]; o.arc = w.arc;
        return o;
      });
      R.close();
      const mitte = function (a) { const b = a.slice().sort(function (x, y) { return x - y; }); return b[b.length >> 1] || 1; }, nah = function (x, y) { return !x && !y || x > 0 && y > 0 && Math.max(x / y, y / x) <= GRENZE.tol; };
      const cos = function (a, b) { let s = 0, x = 0, y = 0; a.forEach(function (v, i) { s += v * b[i]; x += v * v; y += b[i] * b[i]; }); return x && y ? s / Math.sqrt(x * y) : x === y ? 1 : 0; };
      const funde = [], by = {}, nachArt = {}, nachZahl = {}, f1 = function (x) { return Math.round(x * 10) / 10; };
      alle.forEach(function (o) { by[o.from.slice().sort().join('_')] = o; (nachArt[o.art] = nachArt[o.art] || []).push(o); const k = o.from.length + (o.from.indexOf('mini') < 0 ? '' : 'm'); if (o.from[0] !== 'stoss' || o.from[1] !== 'licht') (nachZahl[k] = nachZahl[k] || []).push(o); });
      Object.keys(nachArt).forEach(function (s) {
        const L = nachArt[s];
        L.forEach(function (a, i) { for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (a.mass.every(function (v, n) { return nah(v, b.mass[n]); }) && (Math.abs(a.arc - b.arc) <= 0.12 || nah(a.arc, b.arc)) && cos(a.bild, b.bild) >= GRENZE.bild) funde.push(['doppel', a.id + '=' + b.id, a.name + ' = ' + b.name]); } });
      });
      alle.forEach(function (o) {
        if (o.from.length < 3 || o.einzel) return;
        o.from.some(function (b) {
          const t = by[o.from.filter(function (x) { return x !== b; }).sort().join('_')], g = o.lenkt && t && !t.lenkt ? GRENZE.such : GRENZE.unter;
          if (!t || t.form !== o.form || t.lade !== o.lade || !(t.best > g * o.best && t.gruppe > g * o.gruppe && t.raeumt > g * o.raeumt && t.seite >= 0.9 * o.seite && t.heat <= 1.1 * o.heat)) return false;
          funde.push(['unter', o.id, o.name + ' < ' + t.name + ' (Ziel ' + f1(o.best) + ' < ' + f1(t.best) + ', Gruppe ' + f1(o.gruppe) + ' < ' + f1(t.gruppe) + ')']); return true;
        });
      });
      Object.keys(nachZahl).forEach(function (k) {
        if (parseInt(k, 10) < 2) return; const L = nachZahl[k], m = ['best', 'gruppe', 'raeumt'].map(function (f) { return mitte(L.map(function (o) { return o[f]; })); });
        L.forEach(function (o) { const x = Math.pow(Math.max(0.05, o.best / m[0]) * Math.max(0.05, o.gruppe / m[1]) * Math.max(0.05, o.raeumt / m[2]), 1 / 3); if (!nur && (x < GRENZE.tief || x > GRENZE.hoch)) funde.push(['ausreisser', o.id, o.name + ' ' + Math.round(x * 100) / 100]); });
      });
      fertig({ n: alle.length, funde: funde });
    } catch (e) { fertig({ fehler: String(e && e.stack || e) }); }
  });
})();
