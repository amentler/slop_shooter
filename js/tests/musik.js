/* Selbsttest der Musik (?selftest=1): Stufenwahl aus der Lage (js/audio/lage.js), Besetzung der Stufen und Übergänge des Spielers
   (js/audio/musik.js) an einem nachgemachten AudioContext mit eigener Uhr – es wird nichts gerechnet und nichts gespielt. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, L = SP.lage, M = SP.music, B = SP.songs;
    /* ---------- Stufenwahl ---------- */
    const foe = function (o) { return Object.assign({ r: 14, y: 100, def: {} }, o); }, many = function (n, o) { const l = []; for (let i = 0; i < n; i++) l.push(foe(o)); return l; };
    const S = { t: 0, enemies: [], eb: [], ebeams: [], boss: null, guard: null, over: null };
    const run = function (w, sec, each) { let n = 0, was = w.level; for (let i = 0; i < sec * 60; i++) { S.t += 1 / 60; if (each) each(i); w.step(S); if (w.level !== was) n++; was = w.level; } return n; };
    let w = L.make(); const text = JSON.stringify(S);
    w.step(S); ok('M leeres Feld: Stufe 0, Zustand unverändert', w.level === 0 && JSON.stringify(S) === text);
    ok('M Gewicht: Größe, Rang, Geschosse; außerhalb des Bilds, tot und Boss zählen nicht', L.weight({ enemies: [foe({ r: 22 })], eb: [] }) > L.weight({ enemies: [foe()], eb: [] }) && L.weight({ enemies: [foe({ elite: true })], eb: [] }) > L.weight({ enemies: many(2), eb: [] }) &&
      L.weight({ enemies: [foe({ y: -30 }), foe({ dead: true }), foe({ boss: true })], eb: [] }) === 0 && L.weight({ enemies: [], eb: many(20) }) > 1);
    ok('M Gewicht hängt nicht am Größenfaktor im Flug', L.weight({ enemies: [foe({ r: 18 * 0.84, z: 0.84 })], eb: [] }) === L.weight({ enemies: [foe({ r: 18 })], eb: [] }));
    S.enemies = many(5); run(w, 2); const a = w.level; S.enemies = many(11); run(w, 2); const b = w.level; S.enemies = many(20); run(w, 1.5); const c = w.level;
    ok('M volleres Feld: Stufen 1, 2, 3 in weniger als zwei Sekunden', a === 1 && b === 2 && c === 3);
    S.enemies = []; run(w, 3); const d = w.level; run(w, L.HOLD); const e = w.level; run(w, 30);
    ok('M leeres Feld: langsam und einzeln hinunter', d === 3 && e === 2 && w.level === 0);
    w = L.make(); S.enemies = many(12); run(w, 3);
    ok('M schwankende Gegnerzahl (5 bis 12, jede Sekunde): kein Flackern', w.level === 2 && run(w, 40, function (i) { if (i % 60 === 0) S.enemies = many(i % 120 ? 5 : 12); }) === 0);
    S.enemies = []; S.guard = { hp: 100, maxhp: 100 }; w = L.make(); run(w, 0.2); const g1 = w.level; S.guard.hp = 40; run(w, 0.2); const g2 = w.level; S.guard = null; run(w, 40);
    ok('M Wächter: mindestens Stufe 2, angeschlagen 3, danach zurück', g1 === 2 && g2 === 3 && w.level === 0);
    S.enemies = many(20); w = L.make(); run(w, 2); S.enemies = []; S.boss = { hp: 100, maxhp: 100, phase: 1 }; const st = [];
    [[100, 1], [60, 2], [30, 3], [25, 3], [90, 1]].forEach(function (x) { S.boss.hp = x[0]; S.boss.phase = x[1]; run(w, 0.1); st.push(w.level); });
    ok('M Boss: je Phase härter, letztes Viertel Stufe 3, nie zurück', st.join() === '0,1,2,3,3');
    /* ---------- Noten und Besetzung ---------- */
    if (!M || !M.ok) return;
    ok('M Zuordnung: zehn Missionen, alle Stücke vorhanden', B.play.length === SP.STUFE_MAX && B.play.every(function (p) { return B.list[p.song] && B.list[p.song].hard && (!p.boss || B.list[p.boss].heat); }) && B.list[B.menu].calm && B.list[B.boss].heat);
    const stems = function (P, i, l) { const o = {}; M.cast(P, i, l).forEach(function (x) { o[x[0].stem + (x[2] === 'x' ? 'x' : '')] = 1; }); return o; };
    const all = Object.keys(B.list); M.dummy(all, { length: 1 });
    let good = true;
    B.play.forEach(function (p) {
      const P = M.plan(p.song);
      P.bars.forEach(function (q, i) {
        const c0 = stems(P, i, 0), c1 = stems(P, i, 1), c2 = stems(P, i, 2), c3 = stems(P, i, 3), intro = q.si === 0;
        if (c0.gl || c0.l || c0.glx || !intro && !(c0.b && (c0.p || c0.a)) || c1.l || !c1.gl && !c1.glx || !c2.gl || c3.gl && c3.glx || q.sec.x && !c3.glx) good = false;
      });
    });
    ok('M Besetzung: Stufe 0 ohne Gitarre und Lead, 1 mit Gitarre, 2 mit Lead, 3 mit harten Gitarren, nie beide Gitarrensätze', good);
    ok('M Übergang hinauf: ein Fill auf dem letzten Viertel, bei mehreren Stufen ab dem dritten; hinunter keiner', M.lift(M.plan(B.play[0].song), 0, 1, 3) && !M.lift(M.plan(B.play[0].song), 0, 1, 2) && M.lift(M.plan(B.play[0].song), 0, 3, 2) && !M.lift(M.plan(B.play[0].song), 2, 1, 3));
    /* ---------- Spieler mit nachgemachtem Kontext ---------- */
    const param = function () { const p = { value: 0 }; ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime', 'cancelScheduledValues'].forEach(function (n) { p[n] = function () { return p; }; }); return p; };
    const node = function () { return { gain: param(), frequency: param(), Q: param(), pan: param(), delayTime: param(), playbackRate: { value: 1 }, connect: function () {}, disconnect: function () {}, start: function (at, off) { log.push([at, off || 0, this.playbackRate.value]); }, stop: function () {} }; };
    let log = [];
    const cx = { currentTime: 0, sampleRate: 48000, state: 'suspended' };   // angehalten: der Spieler rechnet dann nichts nach
    ['Gain', 'BiquadFilter', 'StereoPanner', 'Delay', 'BufferSource'].forEach(function (n) { cx['create' + n] = node; });
    const pl = M.make(cx, node()), song = B.play[0].song, sl = M.plan(song).sl, play = function (sec) { for (let i = 0; i < sec * 20; i++) { cx.currentTime += 0.05; pl.tick(); } return pl.stats(); };
    pl.want(song); pl.level(0); let z = play(6); const z0 = z.level;
    const bar = z.bars; for (let i = 0; i < 100 && pl.stats().bars === bar; i++) play(0.05);   // bis ein neuer Takt anfängt
    pl.level(3); z = play(2 * 16 * sl);
    ok('M Spieler: Stufe steigt am nächsten Taktanfang, mit Fill, ohne Aussetzer', z0 === 0 && z.level === 3 && z.fills > 0 && z.late === 0 && z.song === song);
    pl.level(2); pl.hold(true); cx.currentTime += 3; pl.hold(false); z = play(2);
    ok('M Spieler: nach der Pause geht dasselbe Stück weiter', z.song === song && z.playing >= 0);
    pl.want(B.boss); z = play(16 * sl + 0.1); const n = z.song; z = play(3); log = []; pl.level(3); z = play(3);
    ok('M Spieler: Boss im nächsten Takt, höchste Stufe schneller und höher', n === B.boss && z.level === 3 && log.some(function (x) { return x[2] === B.list[B.boss].rush; }));
    pl.coda(); pl.want(null); z = play(1); const quiet = z.playing; pl.want(B.menu, true); z = play(1);
    ok('M Spieler: Sieg beendet das Bossstück, danach das Menüstück', quiet === -1 && z.song === B.menu && z.late === 0);
    M.dummy();
  });
})();
