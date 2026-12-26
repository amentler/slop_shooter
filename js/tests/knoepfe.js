/* Selbsttest „Knöpfe im Flug": Größe, Lage und Trefferflächen bei den Breiten gängiger Handys, mit zwei bis acht Waffen und mit der
   Ausrüstung der Morgenstern (fünf Superwaffen und Fähigkeit). t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function knoepfe(t) {
    const ok = t.ok, G = SP.game, UI = SP.ui, V = SP.gfx.view, sys = G.sys, $ = function (id) { return document.getElementById(id); }, keep = SP.exportSave(), stage = $('stage');
    const L = ['blase_kanone', 'blase_lader', 'stoss_lader', 'blase_kanone_lader', 'strahl_licht_gewehr_lader'], A = ['laser', 'blase', 'blase_gewehr'];
    const LAGEN = { zwei: ['blase', 'blase_kanone_lader'], vier: ['laser', 'blase_kanone_lader', 'blase', 'stoss_lader'], morgenstern: ['strahl_licht_gewehr_lader', 'blase_flamme_lader', 'stoss_lader', 'blase_kanone_lader', 'blase_blitz_drohne_lader'], acht: L.slice(0, 3).concat(A, ['blase_streu', 'blase_welle']), achtHand: L.concat(L.slice(0, 3)), achtAuto: A.concat(A, ['blase_streu', 'blase_welle']) };
    SP.resetSave(); UI.actions.quit(); G.setTestMods(['blase']); UI.actions.start('test'); const S = G.S, dreh = G.dev(), wahr = S.weapons, schiff = S.ship, w0 = V.knopf, css0 = stage.style.width;
    const st = SP.shipStats('vanguard'), bau = function (k) { const w = SP.buildWeapon(k + ':1', st); w.on = true; w.dir = 0; w.key = k + ':1'; return w; };
    const fehl = []; let kleinste = 999, zahl = 0;
    [320, 360, 378, 390, 412].forEach(function (b) {
      Object.keys(LAGEN).forEach(function (n) { [false, true].forEach(function (skill) { ['rechts', 'links'].forEach(function (hand) {
        SP.save.hand = hand; stage.style.width = b + 'px'; V.knopf = b; S.weapons = LAGEN[n].map(bau); S.ship = Object.assign({}, schiff, { skill: skill ? { id: 'phase', name: 'Phase Mode', cd: 12 } : null });
        sys.weaponButtons();
        const F = stage.getBoundingClientRect(), wbs = [].slice.call($('hud-weapons').children), l = wbs.concat(skill ? [$('hud-skill')] : []), wer = b + ' ' + n + (skill ? '+S ' : ' ') + hand, bad = function (x) { fehl.push(wer + ': ' + x); };
        l.forEach(function (e) { e.style.animation = 'none'; }); const m = l.map(function (e) { const r = e.getBoundingClientRect(); return { e: e, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, l: r.left, r: r.right, o: r.top, u: r.bottom, hand: e.classList.contains('charge') || e === $('hud-skill') }; });
        const treffer = function (x, y) { const e = document.elementFromPoint(x, y); return e && e.closest('#hud-block button'); }, alt = Math.max(44, Math.min(60, Math.floor(b * 0.125)));
        m.forEach(function (q, i) {
          const weit = function (dx, dy) { let k = 0; while (k < 90 && treffer(q.x + dx * (k + 1), q.y + dy * (k + 1)) === q.e) k++; return k; }, bw = weit(-1, 0) + weit(1, 0) + 1, bh = weit(0, -1) + weit(0, 1) + 1; zahl++;
          if (q.hand) kleinste = Math.min(kleinste, bw, bh);
          if (q.hand && (bw < 56 || bh < 56 || q.w < alt * 1.2)) bad('zu klein ' + [Math.round(q.w), bw, bh]);
          if (!q.hand && (bw < 56 || bh < (b < 350 && m.length > 6 ? 48 : 56) || q.w < 44)) bad('Schalter zu klein ' + [Math.round(q.w), bw, bh]);
          if (hand === 'rechts' ? q.l < F.left - 0.5 || q.r > F.left + b / 2 + 0.5 : q.r > F.right + 0.5 || q.l < F.right - b / 2 - 0.5) bad('über die Hälfte');
          if (q.u > F.bottom + 0.5) bad('unten hinaus');
          m.forEach(function (p, j) { if (j > i && Math.hypot(p.x - q.x, p.y - q.y) < (p.w + q.w) / 2 - 1) bad('überdecken sich');
            if (j !== i && Math.abs(p.y - q.y) < 8 && Math.abs(p.x - q.x) < 80) for (let k = 0; k <= 10; k++) { const z = treffer(q.x + (p.x - q.x) * k / 10, q.y + (p.y - q.y) * k / 10); if (z !== q.e && z !== p.e) { bad('Lücke'); break; } } });
        });
        /* Von Hand Ausgelöstes liegt nie höher als ein bloßer Schalter, die Fähigkeit ist der größte Knopf */
        if (m.some(function (q) { return q.hand && m.some(function (p) { return !p.hand && p.y > q.y + 8; }); })) bad('Handwaffe über Schalter');
        if (wbs.some(function (e, i) { return wbs.some(function (x, j) { return j > i && Math.abs(m[i].y - m[j].y) < 8 && m[j].x < m[i].x; }); })) bad('Zahlen laufen nicht von links nach rechts');
        if (skill && m.some(function (q) { return q.w > m[m.length - 1].w; })) bad('Fähigkeit nicht am größten');
      }); }); });
    });
    ok('KN Handwaffen und Fähigkeit mindestens 56 px Trefferfläche (kleinste ' + kleinste + '), lückenlos, ohne Überdeckung, höchstens halbe Breite, unten am Daumen; ' + zahl + ' Knöpfe' + (fehl.length ? ' – ' + fehl.length + ': ' + fehl.slice(0, 6).join(' | ') : ''), !fehl.length && zahl > 500);
    /* Drehen im Flug: hud() baut neu; der Streifen, über dem das Schiff bleibt, hängt nicht daran */
    const bot = V.bot; stage.style.width = css0; V.knopf = w0; S.weapons = wahr; S.ship = schiff; SP.save.hand = 'rechts'; sys.hud(true); const z = parseFloat($('hud-block').style.getPropertyValue('--z')); V.knopf = 320; sys.hud(); const z2 = parseFloat($('hud-block').style.getPropertyValue('--z')); V.knopf = w0; sys.hud();
    ok('KN geänderte Bühnenbreite ordnet neu, die Flugfläche bleibt', z2 < z && parseFloat($('hud-block').style.getPropertyValue('--z')) === z && V.bot === bot && !!dreh);
    /* Benutzbar = 80 % sichtbar, auch geladen und mit dem Schiff darunter; durchsichtiger nur, was gerade nicht geht (hier: lädt noch) */
    S.weapons = [bau('blase_kanone'), bau('blase_lader'), bau('blase_lader')]; S.weapons[1].ready = true; S.weapons[2].ready = false; S.over = false; sys.weaponButtons(); const p = S.p, px = p.x, py = p.y, sicht = function () { sys.hud(true); return [].map.call($('hud-weapons').children, function (e) { return [e, e.querySelector('canvas'), $('hud-block')].reduce(function (z, x) { return z * +getComputedStyle(x).opacity; }, 1).toFixed(2); }).join(); };
    p.x = V.W - 40; p.y = V.H * 0.4; const fern = sicht(); p.x = (V.block[0] + V.block[1]) / 2; p.y = V.block[2] + 20; const nah = sicht(); p.x = px; p.y = py; S.weapons = wahr; sys.weaponButtons();
    ok('KN Benutzbare Waffenknöpfe sind zu 80 % sichtbar, auch geladen und mit dem Schiff darunter, nur Ladende sind blasser (' + fern + ' / ' + nah + ')', fern === '0.80,0.80,0.40' && nah === fern);
    G.setTestMods([]); UI.actions.quit(); SP.importSave(keep); UI.show('menu');
  });
})();
