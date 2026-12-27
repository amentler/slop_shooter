/* Ton und Musik, vollständig im Browser erzeugt (Web Audio API, keine Audiodateien).
   Schnittstelle SP.audio (jeder Aufruf ist gefahrlos – auch ohne Web Audio, vor dem Entsperren und im Zeitraffer):
     play(name, {k, vol, id})  einzelner Klang; Namen siehe SND unten. k = Tonhöhenfaktor, vol = Lautstärkefaktor
                               Treffer am eigenen Schiff (shieldHit, hullHit): s = Schwere, Anteil an Hülle + Schild
     shot(waffe)               Schussklang passend zur Waffe (Projektil, Energieblase, Flamme, Rakete, Drohne)
     beam(waffe)               Dauerton des Strahls; in jedem Schritt aufrufen, solange der Strahl feuert – verstummt von selbst
     flags(ueberhitzt, skillBereit)   jeden Schritt aufrufen; Klänge entstehen nur beim Wechsel
     music(stimmung)           'menu' | 'mission' | 'boss' | 'none' – wechselt im Takt (Spieler: js/audio/musik.js, Noten: js/audio/stuecke.js)
     begin(nr)                 Missionsstart: Zustände zurücksetzen, Musik der Stufe nr (ab 0; sonst das erste Stück)
     action(S)                 jeden Schritt aufrufen: liest aus dem Missionszustand, wie heftig es ist (js/audio/lage.js); daraus folgt die
                               Stufe der Musik
     pause(an)                 Spiel pausiert: Musik und Dauerton anhalten (Menüklicks bleiben hörbar)
     sim(an)                   Zeitraffer: solange an, wird nichts erzeugt
     setVolume(), getVolume(art), LEVELS   Lautstärke in Stufen; steht im Spielstand (volFx, volMu). Geschrieben wird sie dort
                               von SP.act.setVolume; setVolume() wendet den gespeicherten Wert nur an
     schock(voll, sek)         harter Treffer: tiefer Schlag, Umgebung kurz dumpf; voll = Stille und leises Pfeifen dazu (js/game/moment.js)
     klar()                    beendet Dumpfheit und Pfeifen sofort (Pause, Tod, Etappenende; geschieht in pause, begin und music('none'|'menu') von selbst)
     unlock()                  AudioContext starten (geschieht automatisch bei der ersten Nutzeraktion)
     stats()                   Zähler für die Prüfung;  selftest(fertig)  Prüf- und Vorhörlauf für ?audiotest=1
   Begrenzung: je Klang ein Mindestabstand, höchstens MAX_VOICES gleichzeitige Stimmen, unwichtige Klänge (Schüsse, Treffer)
   zusätzlich höchstens BUDGET je Sekunde; Effekte laufen über einen Kompressor, die Summe mit der Musik über einen weichen Begrenzer.
   Große Explosionen und Warnungen senken die Musik kurz ab (DUCK). Treffer am eigenen Schiff (EIGEN) laufen am Kompressor der übrigen Effekte
   vorbei und senken diese für einen Augenblick mit ab: So setzen sie sich im Dauerfeuer durch. */
(function () {
  'use strict';
  const SP = window.SP = window.SP || {};
  const A = SP.audio = {};
  const AC = window.AudioContext || window.webkitAudioContext;
  const FX_VOL = [0, 0.3, 0.6, 1], MU_VOL = [0, 0.17, 0.35, 0.62];
  const MAX_VOICES = 18, LOW_VOICES = 11, BUDGET = 26;
  /* Absenkung der Musik: Klang -> [Pegel, Haltezeit in s] */
  const DUCK = { boomBig: [0.6, 0.12], bossBoom: [0.3, 0.9], playerBoom: [0.3, 0.6], hullHit: [0.4, 0.18], overheat: [0.45, 0.35], energyEmpty: [0.55, 0.25], powerLow: [0.6, 0.3], powerDown: [0.25, 1.4], bossWarn: [0.4, 1.2], shieldHit: [0.45, 0.15], pickWeapon: [0.7, 0.15], pickWing: [0.7, 0.2], skill: [0.6, 0.25] };
  const EIGEN = { shieldHit: 1, hullHit: 1, waffeAus: 1, bumm: 1, wkStun: 1, wkSlow: 1, wkJam: 1, wkShort: 1, wkHook: 1 };
  /* Nach einem harten Treffer (js/game/moment.js), Zeiten in s: hz = Tiefpass, rest = Pegel der Umgebung, halt = so lange, auf = danach weich zurück.
     kurz: dumpfer Augenblick, höchstens etwa 1 s. voll: Schlag, fast Stille, dann leises Pfeifen im Ohr, das ausklingt, während die Umgebung zurückkommt; rund 2 s still, dann 4 bis 5 s Pfeifen (Wunsch vom 27.12.2026).
     piep: Tonhöhe, Pegel (leise; hängt am Regler der Effekte), ab = Beginn, ein = Einblenden, bis = Ende, aus = so lange klingt es davor aus */
  const SCHOCK = { kurz: { hz: 520, rest: 0.8, halt: 0.25, auf: 0.5 }, voll: { hz: 170, rest: 0.04, halt: 2, auf: 3 }, piep: { hz: 4700, vol: 0.022, ab: 1.9, ein: 0.3, bis: 6.7, aus: 2 } };
  /* laut = Verstärkung der Treffer gegenüber den übrigen Effekten. Absenkung der übrigen Effekte bei einem Treffer: Pegel [leicht, schwer], Haltezeit in s [leicht, schwer]; dicht = ab so vielen ms Abstand klingt der nächste Treffer wieder voll */
  const SCHLAG = { laut: 1.4, pegel: [0.5, 0.25], halt: [0.08, 0.24], dicht: 900 };
  const MU = SP.music && SP.music.ok ? SP.music : null, LAGE = SP.lage ? SP.lage.make() : null;
  const rnd = MU ? SP.instr.rnd(20) : function () { return 0.5; };   // eigener Zufall: Math.random ist mit ?seed= der Zufall der Simulation
  const NO = {}, noop = function () {};
  A.LEVELS = ['off', 'low', 'medium', 'high'];

  let E = null;                 // laufende Klangkette (siehe build)
  let dead = !AC, unlocked = false, muted = false, paused = false, hidden = !!document.hidden, testMode = false, forceReady = false;
  let wantMood = 'menu', mission = 0, duckT = -1, duckTo = 1, timer = 0;
  let bm = null, beamUntil = 0;
  const fl = { o: false, r: true };
  const stat = { calls: 0, played: 0, dropped: 0, maxVoices: 0, errors: 0, lastError: '', by: {} };

  function fail(err) {
    stat.errors++; stat.lastError = String(err && err.message || err);
    if (stat.errors > 8) dead = true;   // lieber stumm als wiederholt stolpern
  }
  function count(n) { stat.calls++; stat.by[n] = (stat.by[n] || 0) + 1; }
  function lvl(v, def) { v = Math.floor(+v); return v >= 0 && v <= 3 ? v : def; }
  function ready() { return !!E && !dead && !muted && (forceReady || E.ctx.state === 'running'); }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /* ---------- Klangkette ---------- */
  function build(ctx) {
    const e = { ctx: ctx, voices: [], last: {}, bud: [], vf: -1, vm: -1 };
    const comp = ctx.createDynamicsCompressor(), pre = ctx.createGain(), lim = ctx.createWaveShaper();
    comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 8; comp.attack.value = 0.003; comp.release.value = 0.2;
    const curve = new Float32Array(1025);   // weicher Begrenzer: unten linear, oben sanft auf ±1 gedeckelt
    for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; curve[i] = 1.5 * x - 0.5 * x * x * x; }
    lim.curve = curve; pre.gain.value = 0.62;
    comp.connect(pre); pre.connect(lim); lim.connect(ctx.destination);
    /* Dumpf nach einem harten Treffer (A.schock): je ein Tiefpass mit Pegel vor Effekten und Musik, im Normalfall ganz offen. e.eig läuft daran vorbei */
    e.offen = ctx.sampleRate / 2; e.dumpf = [comp, lim].map(function (ziel) { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = e.offen; f.Q.value = 0; f.connect(g); g.connect(ziel); return { ein: f, f: f.frequency, g: g.gain }; });
    e.leise = ctx.createGain(); e.leise.connect(e.dumpf[0].ein);
    e.fx = ctx.createGain(); e.fx.connect(e.leise);
    e.eig = ctx.createGain(); e.eig.connect(pre);   // Treffer am eigenen Schiff
    e.mu = ctx.createGain(); e.mu.connect(e.dumpf[1].ein);   // am Kompressor vorbei: Effekte pumpen die Musik nicht, dafür gibt es duck()
    e.duck = ctx.createGain(); e.duck.connect(e.mu);
    e.out = lim;
    const sr = ctx.sampleRate, buf = ctx.createBuffer(1, sr, sr), d = buf.getChannelData(0);
    /* Absichtlich Math.random: mit ?seed= zieht das aus dem Zufall der Simulation, und die Sollwerte der Zeitraffer-Läufe (tools/soll.txt)
       sind so entstanden. Immer genau 48 000 Werte, gleich welche Abtastrate das Tongerät meldet: Sonst hinge jeder Zeitraffer daran, ob
       der Rechner gerade mit 44 100 oder 48 000 Hz spielt. Wer das auf rnd() umstellt, muss die Sollwerte im selben Schritt erneuern. */
    for (let i = 0; i < 48000; i++) { const x = Math.random() * 2 - 1; if (i < sr) d[i] = x; }
    for (let i = 48000; i < sr; i++) d[i] = d[i - 48000];
    e.noise = buf;
    return e;
  }
  function syncVol() {
    if (!E) return;
    const s = SP.save || NO, f = lvl(s.volFx, 2), m = lvl(s.volMu, 2);
    if (f !== E.vf) { E.vf = f; E.fx.gain.value = FX_VOL[f]; E.eig.gain.value = FX_VOL[f] * SCHLAG.laut; }
    if (m !== E.vm) { E.vm = m; E.mu.gain.value = MU_VOL[m]; }
  }

  /* ---------- Bausteine: C = Kette, dst = Ziel, endT = spätestes Ende des gerade gebauten Klangs ---------- */
  let C = null, dst = null, endT = 0;
  function env(g, t, a, peak, dur) {   // kurzer Anstieg, dann exponentielles Ausklingen
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function tone(t, type, f0, f1, dur, vol, a) {
    const o = C.ctx.createOscillator(), g = C.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, Math.min(a || 0.004, dur * 0.5), vol, dur);
    o.connect(g); g.connect(dst); o.start(t); o.stop(t + dur + 0.02);
    if (t + dur > endT) endT = t + dur;
  }
  function pad(t, type, f, dur, vol, a, r) {   // gehaltener Ton mit weichem Ein- und Ausklang
    const o = C.ctx.createOscillator(), g = C.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.setValueAtTime(vol, t + Math.max(a, dur - r)); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(dst); o.start(t); o.stop(t + dur + 0.02);
    if (t + dur > endT) endT = t + dur;
  }
  function noise(t, ftype, f0, f1, dur, vol, a, q) {
    const s = C.ctx.createBufferSource(), f = C.ctx.createBiquadFilter(), g = C.ctx.createGain();
    s.buffer = C.noise; s.loop = true;
    f.type = ftype; f.Q.value = q || 0.7; f.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, Math.min(a || 0.003, dur * 0.5), vol, dur);
    s.connect(f); f.connect(g); g.connect(dst); s.start(t, rnd() * 0.9); s.stop(t + dur + 0.02);
    if (t + dur > endT) endT = t + dur;
  }
  function notes(t, type, list, gap, dur, vol) { for (let i = 0; i < list.length; i++) tone(t + i * gap, type, hz(list[i]), 0, dur, vol, 0.006); }

  /* ---------- Klänge: Name -> [Rang (0 unwichtig, 1 normal, 2 wichtig), Mindestabstand in ms, Bauanleitung] ---------- */
  const SKILL_K = { nova: 1, schild: 0.8, phase: 1.3, overcharge: 1.12 };
  const schwer = function (o) { return Math.max(0, Math.min(1, ((o.s === undefined ? 0.07 : o.s) - 0.015) / 0.125)); };
  function schlag(t, k, v) { tone(t, 'sine', 165, 40, 0.15 + 0.22 * k, (0.42 + 0.33 * k) * v, 0.002); tone(t, 'triangle', 260, 75, 0.08 + 0.08 * k, (0.24 + 0.14 * k) * v, 0.002); }
  function hall(t, k, f) { if (k > 0.35) for (let i = 1; i < 4; i++) noise(t + 0.075 * i, 'lowpass', f / i, 130, 0.28 + 0.2 * k, 0.3 * k / i, 0.02); }
  const SND = {
    /* Schüsse – leise und kurz, damit Dauerfeuer nicht ermüdet */
    shotBullet: [0, 70, function (t, o) { const k = o.k || 1; tone(t, 'triangle', 900 * k, 260 * k, 0.07, 0.11); noise(t, 'highpass', 3000, 0, 0.025, 0.04); }],
    shotRifle:  [0, 70, function (t, o) { const k = o.k || 1; tone(t, 'sawtooth', 1500 * k, 420 * k, 0.05, 0.07); tone(t, 'triangle', 2200 * k, 900 * k, 0.04, 0.07); }],
    shotCannon: [0, 90, function (t, o) { const k = o.k || 1; tone(t, 'triangle', 220 * k, 70 * k, 0.13, 0.19); noise(t, 'lowpass', 900, 200, 0.1, 0.1); }],
    shotSpread: [0, 90, function (t, o) { const k = o.k || 1; noise(t, 'bandpass', 1800 * k, 700 * k, 0.09, 0.2, 0.003, 1.2); tone(t, 'triangle', 500 * k, 200 * k, 0.06, 0.09); }],
    shotLaser:  [0, 70, function (t, o) { const k = o.k || 1; tone(t, 'square', 1800 * k, 600 * k, 0.06, 0.035); tone(t, 'sine', 1200 * k, 500 * k, 0.08, 0.1); }],
    shotOrb:    [0, 110, function (t, o) { const k = o.k || 1; tone(t, 'sine', 260 * k, 560 * k, 0.13, 0.15, 0.012); tone(t, 'sine', 520 * k, 1120 * k, 0.1, 0.05, 0.012); }],
    shotFlame:  [0, 95, function (t, o) { const k = o.k || 1; noise(t, 'bandpass', 700 * k, 1300 * k, 0.18, 0.12, 0.05, 0.8); }],
    shotRocket: [0, 130, function (t, o) { const k = o.k || 1; noise(t, 'lowpass', 400, 2400, 0.3, 0.13, 0.03); tone(t, 'sawtooth', 130 * k, 70 * k, 0.25, 0.09, 0.01); }],
    shotRail:   [0, 90, function (t, o) { const k = o.k || 1; noise(t, 'highpass', 2800 * k, 0, 0.045, 0.24, 0.001); tone(t, 'square', 1100 * k, 90, 0.05, 0.1, 0.001); tone(t, 'sine', 190, 48, 0.1, 0.26, 0.001); }],
    shotStoss:  [1, 150, function (t, o) { const k = o.k || 1; tone(t, 'sine', 170 * k, 42, 0.32, 0.34, 0.006); noise(t, 'lowpass', 260, 1500, 0.26, 0.17, 0.02); noise(t + 0.08, 'bandpass', 1400, 500, 0.3, 0.06, 0.08, 0.6); }],   // dumpfer Schlag, dann rauscht die Front davon
    shotDrone:  [0, 120, function (t, o) { const k = o.k || 1; tone(t, 'square', 1400 * k, 0, 0.035, 0.06); tone(t + 0.045, 'square', 1760 * k, 0, 0.04, 0.06); }],
    wing:       [0, 200, function (t) { tone(t, 'sine', 1100, 700, 0.035, 0.05); }],
    /* Treffer und Abschüsse */
    hit:        [0, 45, function (t) { noise(t, 'highpass', 2600, 0, 0.03, 0.07); tone(t, 'triangle', 420, 240, 0.03, 0.05); }],
    /* Gegnergeschoss zerplatzt ohne Schaden: Schonzeit, Streifschuss, Schutzimpuls */
    prallHuelle:[0, 60, function (t) { noise(t, 'bandpass', 1900, 700, 0.05, 0.1, 0.002, 1.5); tone(t, 'triangle', 300, 150, 0.05, 0.07); }],
    prallSchild:[0, 60, function (t) { tone(t, 'sine', 1500, 950, 0.08, 0.07); noise(t, 'bandpass', 3600, 2200, 0.04, 0.03, 0.002, 3); }],
    schildBruch:[2, 150, function (t) { noise(t, 'highpass', 2600, 1200, 0.4, 0.16, 0.002, 1); tone(t, 'triangle', 1300, 180, 0.35, 0.14); tone(t, 'sine', 240, 60, 0.3, 0.16); }],
    reflect:    [0, 80, function (t) { tone(t, 'triangle', 1900, 2500, 0.06, 0.09); }],
    boom:       [1, 60, function (t) { noise(t, 'lowpass', 1400, 220, 0.28, 0.3); tone(t, 'sine', 150, 50, 0.22, 0.28); }],
    boomBig:    [1, 90, function (t) { noise(t, 'lowpass', 1100, 120, 0.55, 0.4); tone(t, 'sine', 95, 34, 0.5, 0.4); tone(t, 'triangle', 300, 80, 0.2, 0.12); }],
    bossBoom:   [2, 800, function (t) {
      for (let i = 0; i < 5; i++) noise(t + i * 0.17, 'lowpass', 1500 - i * 180, 90, 0.7, 0.36 - i * 0.03);
      tone(t, 'sine', 80, 26, 1.7, 0.5, 0.01); tone(t, 'sawtooth', 520, 60, 1.2, 0.08, 0.01);
      noise(t + 0.7, 'bandpass', 2400, 500, 1.1, 0.1, 0.2, 0.6);
    }],
    playerBoom: [2, 500, function (t) { noise(t, 'lowpass', 2200, 140, 0.9, 0.42); tone(t, 'sawtooth', 420, 40, 0.9, 0.16, 0.01); tone(t, 'sine', 110, 30, 1.0, 0.4); }],
    /* Eigenes Schiff, nach Schwere (o.s): tiefer Schlag, dazu Mitten für Handylautsprecher, die unter 300 Hz kaum etwas abgeben. Schild = Einschlag mit
       elektrischem Knistern, Hülle = Metall und Explosion; schwere Treffer hallen nach. Kein heller Ton: Der klang nach Piepen. */
    shieldHit:  [2, 110, function (t, o) {
      const k = schwer(o); schlag(t, k, 0.85);
      noise(t, 'bandpass', 1300, 520, 0.13 + 0.12 * k, 0.95 + 0.25 * k, 0.002, 0.7); tone(t, 'triangle', 620, 190, 0.11 + 0.06 * k, 0.34 + 0.1 * k, 0.002);
      for (let i = 0, n = 3 + Math.round(4 * k); i < n; i++) noise(t + 0.015 + i * 0.028 + rnd() * 0.014, 'bandpass', 2300 + rnd() * 2200, 1500, 0.022, (0.32 + 0.14 * k) * (1 - 0.6 * i / n), 0.001, 2.5);   // Knistern
      hall(t, k, 900);
    }],
    hullHit:    [2, 110, function (t, o) {
      const k = schwer(o); schlag(t, k, 1);
      noise(t, 'lowpass', 2600, 260, 0.2 + 0.25 * k, 0.55 + 0.3 * k, 0.002); noise(t, 'bandpass', 820, 420, 0.15 + 0.12 * k, 0.7 + 0.2 * k, 0.002, 0.8);
      tone(t, 'square', 311, 270, 0.1 + 0.14 * k, 0.09 + 0.04 * k, 0.001); tone(t, 'triangle', 497, 455, 0.13 + 0.2 * k, 0.14 + 0.06 * k, 0.001); tone(t, 'triangle', 823, 770, 0.08 + 0.12 * k, 0.07 + 0.03 * k, 0.001);   // Blech, ungerade Verhältnisse
      hall(t, k, 1300);
    }],
    bumm:       [2, 250, function (t) { tone(t, 'sine', 120, 32, 0.6, 0.8, 0.004); tone(t, 'triangle', 210, 60, 0.28, 0.4, 0.003); noise(t, 'lowpass', 700, 90, 0.5, 0.5, 0.004); }],   // tiefer Schlag eines harten Treffers
    /* Angriffe mit eigener Wirkung (js/game/wirkung.js) */
    wkStun:     [2, 400, function (t) { tone(t, 'triangle', 420, 90, 0.4, 0.2, 0.004); for (let i = 0; i < 6; i++) noise(t + i * 0.06, 'bandpass', 2600 - i * 180, 1400, 0.035, 0.3 - i * 0.03, 0.001, 2.5); }],   // Knistern, das ausläuft
    wkSlow:     [2, 400, function (t) { tone(t, 'sine', 700, 170, 0.55, 0.2, 0.01); for (let i = 0; i < 5; i++) noise(t + i * 0.05, 'highpass', 3600, 2600, 0.05, 0.13, 0.002, 1); }],   // Eis knackt, der Ton sinkt ab
    wkJam:      [2, 400, function (t) { tone(t, 'sawtooth', 300, 45, 0.6, 0.15, 0.004); tone(t, 'square', 150, 30, 0.6, 0.07, 0.004); noise(t, 'bandpass', 1400, 400, 0.12, 0.3, 0.002, 1.2); }],   // alle Waffen laufen aus
    wkShort:    [2, 400, function (t) { for (let i = 0; i < 4; i++) { noise(t + i * 0.085, 'bandpass', 3200 - i * 300, 900, 0.06, 0.34 - i * 0.05, 0.001, 1.6); tone(t + i * 0.085, 'square', 110, 85, 0.05, 0.13, 0.001); } tone(t, 'triangle', 900, 140, 0.45, 0.14, 0.004); }],
    wkHook:     [2, 400, function (t) { noise(t, 'bandpass', 2400, 900, 0.05, 0.4, 0.001, 2); tone(t, 'triangle', 330, 300, 0.09, 0.2, 0.001); tone(t + 0.08, 'sawtooth', 120, 260, 0.35, 0.1, 0.02); }],   // Haken schlägt ein, Seil spannt
    /* Fenris, der Kettenhund (js/game/fenris.js) */
    kette:      [1, 180, function (t) { for (let i = 0; i < 4; i++) { noise(t + i * 0.055, 'bandpass', 2300 + (i % 2) * 900, 1500, 0.045, 0.2 - i * 0.03, 0.001, 4); tone(t + i * 0.055, 'triangle', 820 + (i % 2) * 260, 640, 0.05, 0.07, 0.001); } }],   // Glieder klirren
    ketteRuck:  [2, 200, function (t) { tone(t, 'sine', 105, 30, 0.6, 0.7, 0.003); noise(t, 'bandpass', 1700, 600, 0.12, 0.6, 0.001, 1.5); tone(t, 'triangle', 540, 430, 0.5, 0.2, 0.001); tone(t + 0.01, 'square', 811, 700, 0.3, 0.06, 0.001); for (let i = 0; i < 3; i++) noise(t + 0.09 + i * 0.07, 'bandpass', 2600, 1500, 0.05, 0.16 - i * 0.04, 0.001, 4); }],   // Ketten schlagen straff
    ketteReisst: [2, 400, function (t) { noise(t, 'highpass', 2600, 900, 0.09, 0.6, 0.001, 0.8); tone(t, 'sawtooth', 1500, 180, 0.4, 0.16, 0.001); tone(t, 'sine', 120, 30, 0.8, 0.7, 0.003); noise(t + 0.05, 'lowpass', 1500, 120, 0.6, 0.4, 0.01); for (let i = 0; i < 6; i++) tone(t + 0.12 + i * 0.075, 'triangle', 900 - i * 70, 600, 0.06, 0.1 - i * 0.012, 0.001); }],
    kettePeitsche: [2, 300, function (t) { noise(t, 'bandpass', 500, 2600, 0.42, 0.5, 0.2, 1.2); tone(t + 0.1, 'sawtooth', 90, 240, 0.3, 0.1, 0.1); noise(t + 0.4, 'highpass', 3200, 1500, 0.06, 0.6, 0.001, 0.8); }],   // Zischen, am Ende der Knall
    ketteSatz:  [1, 250, function (t) { noise(t, 'lowpass', 300, 1500, 0.4, 0.4, 0.05); tone(t, 'sawtooth', 70, 190, 0.4, 0.16, 0.03); }],
    glas:       [2, 300, function (t) { tone(t, 'sine', 160, 50, 0.3, 0.5, 0.003); noise(t, 'highpass', 3200, 1800, 0.12, 0.6, 0.001, 0.8); for (let i = 0; i < 7; i++) tone(t + 0.03 + i * 0.055, 'triangle', 2100 + (i * 733) % 1900, 1500, 0.16, 0.12 - i * 0.012, 0.002); }],   // Sanduhr des Kronos zerbricht
    waffeAus:   [2, 400, function (t) { tone(t, 'sawtooth', 310, 70, 0.34, 0.13, 0.004); noise(t, 'bandpass', 1500, 500, 0.07, 0.3, 0.002, 1.2); for (let i = 0; i < 3; i++) noise(t + 0.1 + i * 0.075, 'bandpass', 2600 - i * 500, 1200, 0.03, 0.26 - i * 0.05, 0.001, 2); }],   // läuft stotternd aus
    overheat:   [2, 600, function (t) { for (let i = 0; i < 3; i++) tone(t + i * 0.13, 'square', 640, 430, 0.1, 0.17); noise(t, 'highpass', 3500, 0, 0.5, 0.08, 0.05); }],
    cooled:     [2, 600, function (t) { tone(t, 'sine', 440, 880, 0.16, 0.14, 0.02); noise(t, 'bandpass', 5000, 1500, 0.3, 0.06, 0.02, 0.8); }],
    /* Energie: leise Warnung (Doppelton), dringende Warnung, Ausfall (alles läuft herunter), Hochfahren */
    powerLow:   [2, 2500, function (t) { tone(t, 'triangle', 392, 370, 0.12, 0.26, 0.01); tone(t + 0.17, 'triangle', 294, 277, 0.16, 0.26, 0.01); }],
    powerDown:  [2, 600, function (t) { tone(t, 'sawtooth', 420, 28, 1.15, 0.2, 0.005); tone(t, 'sine', 210, 30, 1.3, 0.34, 0.005); noise(t, 'lowpass', 2400, 90, 0.7, 0.18, 0.005); tone(t + 0.02, 'square', 70, 40, 0.1, 0.2); }],
    powerUp:    [2, 600, function (t) { tone(t, 'sine', 90, 520, 0.55, 0.24, 0.04); tone(t, 'sawtooth', 60, 340, 0.55, 0.07, 0.05); notes(t + 0.5, 'triangle', [72, 79], 0.08, 0.2, 0.16); }],
    energyEmpty:[2, 600, function (t) { tone(t, 'triangle', 340, 80, 0.42, 0.2, 0.01); tone(t + 0.05, 'square', 170, 40, 0.38, 0.05, 0.01); }],
    hullLow:    [2, 2500, function (t) { tone(t, 'sine', 392, 392, 0.13, 0.15, 0.01); tone(t + 0.19, 'sine', 311, 311, 0.2, 0.15, 0.01); }],   // wenig Leben: leiser Doppelton, einmal beim Unterschreiten (js/ui/hud.js)
    /* Einsammeln */
    pickUp:     [2, 120, function (t) { notes(t, 'triangle', [76, 83], 0.07, 0.2, 0.16); }],
    muenze:     [1, 120, function (t, o) { const k = o.k || 1; tone(t, 'triangle', hz(76) * k, 0, 0.2, 0.16, 0.006); tone(t + 0.07, 'triangle', hz(83) * k, 0, 0.2, 0.16, 0.006); }],   // eigene Sperre: verschluckt kein Upgrade
    pickWeapon: [2, 120, function (t) { notes(t, 'square', [69, 76, 81], 0.065, 0.16, 0.06); notes(t, 'triangle', [69, 76, 81], 0.065, 0.24, 0.12); }],
    pickWing:   [2, 120, function (t) { notes(t, 'triangle', [72, 76, 79, 84], 0.075, 0.3, 0.14); notes(t + 0.02, 'sine', [84, 88, 91, 96], 0.075, 0.3, 0.05); }],
    /* Skill, Boss, Missionsende */
    skill:      [2, 200, function (t, o) {
      const k = SKILL_K[o.id] || o.k || 1;
      noise(t, 'bandpass', 500, 4000, 0.4, 0.2, 0.08, 0.9); tone(t, 'sawtooth', 200 * k, 820 * k, 0.36, 0.1, 0.03); tone(t + 0.3, 'sine', 160 * k, 50, 0.4, 0.34);
    }],
    skillReady: [1, 400, function (t) { notes(t, 'sine', [81, 88], 0.09, 0.16, 0.12); }],
    erfolg:     [2, 500, function (t) { notes(t, 'triangle', [76, 81, 88], 0.08, 0.22, 0.12); tone(t + 0.16, 'sine', hz(100), 0, 0.5, 0.05, 0.01); }],   // Achievement: kurz und hell, hörbar über dem Kampf
    ansage:     [1, 200, function (t, o) { const d = o.d || 0.6; tone(t, 'sawtooth', 150, 420, d, 0.1, 0.03); tone(t, 'square', 75, 210, d, 0.05, 0.03); }],   // Bossangriff lädt auf: steigt o.d Sekunden lang an
    unruhe:     [1, 250, function (t, o) { const k = o.k || 1; tone(t, 'sine', 62 * k, 96 * k, 0.7, 0.3, 0.12); tone(t + 0.05, 'triangle', 124 * k, 186 * k, 0.6, 0.08, 0.15); noise(t, 'lowpass', 180, 420 * k, 0.7, 0.1, 0.2); }],   // Schleichflug: ein Riese regt sich
    seufzer:    [1, 600, function (t) { tone(t, 'sine', 92, 54, 1.1, 0.2, 0.2); noise(t, 'lowpass', 420, 140, 1.1, 0.09, 0.25); }],   // und schläft weiter
    bossWarn:   [2, 1500, function (t) { for (let i = 0; i < 3; i++) { tone(t + i * 0.5, 'sawtooth', 233, 196, 0.42, 0.11, 0.04); tone(t + i * 0.5, 'square', 116.5, 98, 0.42, 0.06, 0.04); } }],
    vorwarnung: [1, 1500, function (t) { SND.bossWarn[2](t); }],   // leiser Hinweis auf Randgeschütze und Verfolger: senkt die Musik nicht und sperrt keine echte Warnung
    win:        [2, 2000, function (t) {
      notes(t, 'triangle', [74, 78, 81, 83], 0.14, 0.3, 0.16);
      [74, 78, 81, 86].forEach(function (m) { pad(t + 0.6, 'triangle', hz(m), 1.2, 0.09, 0.02, 0.9); });
      pad(t + 0.6, 'sine', hz(50), 1.2, 0.16, 0.02, 0.9);
    }],
    lose:       [2, 2000, function (t) { notes(t, 'triangle', [69, 65, 62], 0.34, 0.5, 0.16); tone(t + 1.02, 'triangle', hz(58), hz(55), 1.0, 0.18, 0.01); tone(t + 1.02, 'sine', hz(46), hz(43), 1.0, 0.16, 0.01); }],
    /* Menü und Werkstatt */
    koronaAuf:  [2, 400, function (t) { tone(t, 'sawtooth', 70, 230, 0.7, 0.09, 0.12); noise(t, 'bandpass', 400, 2400, 0.75, 0.13, 0.2, 0.9); tone(t + 0.45, 'sine', 460, 690, 0.35, 0.08, 0.05); }],
    koronaBruch:[2, 400, function (t) { noise(t, 'lowpass', 2600, 160, 0.8, 0.22, 0.004); tone(t, 'sawtooth', 330, 45, 0.7, 0.12); }],
    click:      [1, 40, function (t) { tone(t, 'sine', 700, 520, 0.04, 0.1); }],
    buy:        [2, 80, function (t) { notes(t, 'triangle', [88, 93], 0.06, 0.18, 0.13); noise(t, 'highpass', 5000, 0, 0.03, 0.04); }],
    error:      [2, 150, function (t) { tone(t, 'square', 165, 150, 0.1, 0.14); tone(t + 0.13, 'square', 140, 120, 0.14, 0.14); }],
    equip:      [1, 60, function (t) { noise(t, 'bandpass', 1500, 0, 0.03, 0.1, 0.002, 2); tone(t + 0.02, 'triangle', 440, 520, 0.07, 0.12); }],
    merge:      [2, 100, function (t) { tone(t, 'triangle', 300, 620, 0.2, 0.15, 0.02); tone(t + 0.18, 'sine', 1240, 0, 0.3, 0.14); }],
    split:      [2, 100, function (t) { notes(t, 'triangle', [79, 72], 0.09, 0.16, 0.13); tone(t + 0.09, 'sine', hz(60), 0, 0.2, 0.08); }],
    fuse:       [2, 150, function (t) {
      tone(t, 'sawtooth', 300, 450, 0.45, 0.07, 0.1); tone(t, 'sawtooth', 675, 450, 0.45, 0.06, 0.1); noise(t, 'bandpass', 600, 3000, 0.45, 0.07, 0.2, 1.5);
      [69, 76, 81].forEach(function (m) { tone(t + 0.45, 'triangle', hz(m), 0, 0.6, 0.11, 0.005); });
    }],
    install:    [2, 80, function (t) { noise(t, 'bandpass', 2200, 0, 0.025, 0.12, 0.002, 3); tone(t + 0.03, 'sine', 520, 790, 0.12, 0.15); }],
    remove:     [2, 80, function (t) { noise(t, 'bandpass', 1600, 0, 0.025, 0.1, 0.002, 3); tone(t + 0.03, 'sine', 790, 500, 0.12, 0.12); }]
  };
  const NAMES = Object.keys(SND);

  /* Baut einen Klang in Kette e zur Zeit t; liefert sein Ende. */
  function emit(e, name, t, o) {
    const ziel = EIGEN[name] ? e.eig : e.fx; C = e; dst = ziel; endT = t; o = o || NO;
    if (o.vol && o.vol !== 1) { const g = e.ctx.createGain(); g.gain.value = o.vol; g.connect(ziel); dst = g; }
    SND[name][2](t, o);
    return endT;
  }
  /* Mit allen Begrenzungen: Mindestabstand, Stimmenzahl, Budget je Sekunde. */
  function trigger(name, o) {
    const d = SND[name], e = E, now = performance.now();
    if (!d || !e.vf) return false;
    if (now - (e.last[name] || -1e9) < d[1]) { stat.dropped++; return false; }
    const ct = e.ctx.currentTime;
    let v = e.voices;
    if (v.length) v = e.voices = v.filter(function (x) { return x > ct; });
    if (v.length >= (d[0] === 0 ? LOW_VOICES : d[0] === 1 ? MAX_VOICES - 3 : MAX_VOICES)) { stat.dropped++; return false; }
    if (d[0] === 0) {
      const b = e.bud;
      while (b.length && now - b[0] > 1000) b.shift();
      if (b.length >= BUDGET) { stat.dropped++; return false; }
      b.push(now);
    }
    e.last[name] = now;
    if (name === 'shieldHit' || name === 'hullHit') {   // Treffer dicht hintereinander: leiser und kürzer statt Lärm
      const her = Math.min(1, (now - (e.schlagT === undefined ? -1e9 : e.schlagT)) / SCHLAG.dicht), q = o || NO; e.schlagT = now;
      if (her < 1) o = { vol: (q.vol || 1) * (0.5 + 0.5 * her), s: (q.s === undefined ? 0.07 : q.s) * (0.4 + 0.6 * her) };
      senken(e, ct, schwer(o || NO));
    }
    v.push(emit(e, name, ct + 0.004 + (o && o.delay || 0), o));
    stat.played++;
    const n = v.length + (bm ? 1 : 0);
    if (n > stat.maxVoices) stat.maxVoices = n;
    return true;
  }

  function senken(e, t, k) {   // übrige Effekte (Schüsse, Strahl, Explosionen) für einen Augenblick leiser
    const G = e.leise.gain, P = SCHLAG.pegel, H = SCHLAG.halt;
    G.cancelScheduledValues(t); G.setTargetAtTime(P[0] + (P[1] - P[0]) * k, t, 0.006); G.setTargetAtTime(1, t + H[0] + (H[1] - H[0]) * k, 0.09);
  }

  /* ---------- Dumpf, Stille, Pfeifen ----------
     Alles ist im Voraus auf der Uhr des Tongeräts geplant und endet von selbst: Es kann nicht hängen bleiben, auch wenn das Spiel anhält. */
  function halten(q, t) { if (q.cancelAndHoldAtTime) q.cancelAndHoldAtTime(t); else { const v = q.value; q.cancelScheduledValues(t); q.setValueAtTime(v, t); } }   // ohne Sprung aus einem laufenden Verlauf heraus
  function dumpf(e, t, voll, sek) {
    const D = voll ? SCHOCK.voll : SCHOCK.kurz, a = t + Math.max(D.halt, sek || 0), b = a + D.auf;
    e.dumpf.forEach(function (q) {
      halten(q.f, t); q.f.setTargetAtTime(D.hz, t, 0.012); q.f.setValueAtTime(D.hz, a); q.f.exponentialRampToValueAtTime(e.offen, b);
      halten(q.g, t); q.g.setTargetAtTime(D.rest, t, 0.015); q.g.setValueAtTime(D.rest, a); q.g.linearRampToValueAtTime(1, b);
    });
    e.dumpfBis = b; e.voll = voll;
    if (!voll) return;
    const P = SCHOCK.piep, o = e.ctx.createOscillator(), g = e.ctx.createGain(); o.frequency.value = P.hz; g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, t + P.ab);
    g.gain.linearRampToValueAtTime(P.vol, t + P.ab + P.ein); g.gain.setValueAtTime(P.vol, t + P.bis - P.aus); g.gain.exponentialRampToValueAtTime(0.0002, t + P.bis - 0.04); g.gain.linearRampToValueAtTime(0, t + P.bis);
    o.connect(g); g.connect(e.eig); o.start(t); o.stop(t + P.bis + 0.05); e.piep = { o: o, g: g.gain, bis: t + P.bis };
  }
  /* voll: die ganze Folge mit Stille und Pfeifen (nur zum großen Moment, js/game/moment.js); sonst Schlag und kurz dumpf, mindestens sek lang */
  A.schock = function (voll, sek) {
    count('schock'); if (muted || !ready() || !E.vf) return;
    try { const t = E.ctx.currentTime; trigger('bumm'); if (E.voll && t < E.dumpfBis) return; dumpf(E, t + 0.02, !!voll, sek); } catch (err) { fail(err); }   // ein kleinerer Schlag stört die laufende Folge nicht
  };
  /* Sofort (in 0,15 s) wieder klar: Pause, Tod, Etappenende, Neustart */
  A.klar = function () {
    const e = E; if (!e || dead || !(e.dumpfBis > e.ctx.currentTime)) return;
    try {
      const t = e.ctx.currentTime; e.dumpfBis = 0; e.voll = false;
      e.dumpf.forEach(function (q) { halten(q.f, t); q.f.exponentialRampToValueAtTime(e.offen, t + 0.15); halten(q.g, t); q.g.linearRampToValueAtTime(1, t + 0.15); });
      const p = e.piep; e.piep = null; if (p && p.bis > t) { halten(p.g, t); p.g.linearRampToValueAtTime(0, t + 0.08); p.o.stop(t + 0.1); }
    } catch (err) { fail(err); }
  };
  A.schockStand = function () { const t = E ? E.ctx.currentTime : 0; return { dumpf: !!E && E.dumpfBis > t, piep: !!(E && E.piep && E.piep.bis > t) }; };

  /* ---------- Dauerton des Strahls ---------- */
  function beamStart(e, t, k) {
    const c = e.ctx, g = c.createGain(), f = c.createBiquadFilter(), lfo = c.createOscillator(), lg = c.createGain(), os = [];
    f.type = 'lowpass'; f.frequency.value = 1200; f.Q.value = 2;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1, t + 0.06);
    [[92, 'sawtooth', 0.6], [138.6, 'sawtooth', 0.4], [368.5, 'sine', 0.5]].forEach(function (d) {
      const o = c.createOscillator(), og = c.createGain();
      o.type = d[1]; o.frequency.value = d[0] * k; og.gain.value = d[2];
      o.connect(og); og.connect(f); o.start(t); os.push(o);
    });
    lfo.frequency.value = 17; lg.gain.value = 0.035; lfo.connect(lg); lg.connect(g.gain); lfo.start(t); os.push(lfo);
    f.connect(g); g.connect(e.fx);
    return { stop: function (t2) {
      try { g.gain.cancelScheduledValues(t2); g.gain.setTargetAtTime(0, t2, 0.03); } catch (err) { g.gain.value = 0; }
      os.forEach(function (o) { try { o.stop(t2 + 0.25); } catch (err) { /* schon beendet */ } });
    } };
  }
  function beamStop() { if (bm) { const b = bm; bm = null; try { b.stop(E ? E.ctx.currentTime : 0); } catch (err) { fail(err); } } }
  function pitchOf(w) {   // jede Waffe leicht anders gestimmt, dazu eine Spur Zufall
    const s = String(w.key || w.name || '');
    let h = 0;
    for (let i = 0; i < s.length && s.charAt(i) !== ':'; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
    return Math.pow(2, (h % 7 - 3) / 12);
  }

  /* ---------- Musik ---------- */
  /* Stück zur Stimmung: [Name, sanft, Stufe]. Steht ein Einsatz zwischen zwei Etappen, spielt statt des Menüstücks die ruhige Fassung
     des Missionsstücks (SP.runLive: js/model/run.js). */
  function playOf(i) { const p = SP.songs.play; return p[i % p.length]; }
  function pick() {
    if (wantMood === 'menu') { const i = SP.runLive ? SP.runLive() : -1; return i < 0 ? [SP.songs.menu, true, 0] : [playOf(SP.kampfStufe(i) - 1).song, true, -1]; }
    if (wantMood === 'boss') return [playOf(mission).boss || SP.songs.boss, false, LAGE.level];
    return wantMood === 'mission' ? [playOf(mission).song, false, LAGE.level, playOf(mission).boss] : [null, false, 0];
  }
  function duck(name) {   // tiefste laufende Absenkung gewinnt; höchstens alle 60 ms neu
    const d = DUCK[name], e = E;
    if (!d || !e.vm) return;
    const t = e.ctx.currentTime;
    if (t < duckT && d[0] >= duckTo) return;
    duckT = t + Math.max(0.06, d[1]); duckTo = d[0];
    const G = e.duck.gain;
    G.cancelScheduledValues(t); G.setTargetAtTime(d[0], t, 0.012); G.setTargetAtTime(1, t + d[1], 0.18);
  }
  /* Läuft alle 60 ms: Lautstärke abgleichen, Strahl überwachen, Musik vorausplanen. */
  function tick() {
    try {
      if (!E || dead) return;
      syncVol();
      if (bm && performance.now() > beamUntil) beamStop();
      if (E.ctx.state !== 'running' || paused || muted || testMode) return;
      if (!MU) return;
      if (!E.player) { if (!E.vm) return; E.player = MU.make(E.ctx, E.duck); }   // ohne Musik wird auch nichts gerechnet
      const w = pick();
      E.player.want(E.vm ? w[0] : null, w[1], w[3]);
      E.player.level(w[2]);
      E.player.tick();
    } catch (err) { fail(err); }
  }

  /* ---------- Entsperren, Sichtbarkeit ---------- */
  function resume() { const p = E.ctx.resume(); if (p && p.catch) p.catch(noop); }
  /* Der erste AudioContext öffnet im Browser das Tongerät (150 bis 400 ms am Stück, nicht teilbar). Deshalb entsteht er schon in der
     ersten Ruhe nach dem Laden, angehalten und stumm; die Berührung baut nur noch die Klangkette und lässt ihn laufen. */
  let pre = null;
  function early() { if (!pre && !E && !dead) try { pre = new AC(); } catch (err) { pre = null; } }
  A.unlock = function () {
    if (dead) return false;
    try {
      if (!E) { E = build(pre || new AC()); pre = null; syncVol(); if (!timer) timer = setInterval(tick, 60); }
      unlocked = true;
      if (E.ctx.state !== 'running' && !hidden) resume();
      return true;
    } catch (err) { fail(err); dead = true; E = null; return false; }
  };
  function gesture() { if (!dead && (!E || E.ctx.state !== 'running')) A.unlock(); }
  try {
    ['pointerdown', 'touchend', 'keydown', 'click'].forEach(function (ev) { window.addEventListener(ev, gesture, true); });
    document.addEventListener('visibilitychange', function () {
      hidden = document.hidden;
      if (!E) return;
      try {
        if (hidden) { beamStop(); const p = E.ctx.suspend(); if (p && p.catch) p.catch(noop); }
        else if (unlocked) resume();
      } catch (err) { fail(err); }
    });
    window.addEventListener('load', function () { setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(early, { timeout: 1500 }); else early(); }, 60); });
  } catch (err) { /* ohne Ereignisse bleibt es stumm */ }

  /* ---------- Schnittstelle ---------- */
  A.play = function (name, o) {
    count(name);
    if (muted || !ready()) return;
    try {
      if (name === 'bossBoom' && E.player) E.player.coda();
      /* Sieg und Niederlage spielt die Musik als Fanfare; nur ohne Musik erklingt der kurze Effekt */
      if ((name === 'win' || name === 'lose') && E.vm && E.player && E.player.jingle(name === 'win' ? 'sieg' : 'niederlage')) return;
      if (trigger(name, o)) duck(name);
    } catch (err) { fail(err); }
  };
  function shotKind(w) {
    const g = w.tg || NO;
    if (w.rail) return 'shotRail';   // trockener Knall
    if (w.form === 'front') return 'shotStoss';
    if (g.blase && g.flamme) return 'shotRocket';
    if (g.drohne) return 'shotDrone';
    if (w.form === 'flame') return 'shotFlame';
    if (g.strahl) return 'shotLaser';   // Pulse eines Strahls
    return g.kanone || g.lader ? 'shotCannon' : g.streu ? 'shotSpread' : g.gewehr ? 'shotRifle' : w.form === 'orb' ? 'shotOrb' : 'shotBullet';
  }
  A.shot = function (w) {
    count('shot');
    if (muted || !w || !ready()) return;
    try { trigger(shotKind(w), { k: pitchOf(w) * (0.97 + rnd() * 0.06) * (w.charge ? 0.6 : 1), vol: Math.max(0.5, Math.min(1, 1.15 - (w.rate || 1) / 14)) }); } catch (err) { fail(err); }
  };
  A.beam = function (w) {
    count('beam');
    if (muted || paused || !ready() || !E.vf) return;
    try {
      beamUntil = performance.now() + 170;
      if (!bm) { bm = beamStart(E, E.ctx.currentTime, w ? pitchOf(w) : 1); if (E.voices.length + 1 > stat.maxVoices) stat.maxVoices = E.voices.length + 1; }
    } catch (err) { fail(err); }
  };
  A.flags = function (over, rdy) {
    if (muted) return;
    over = !!over; rdy = !!rdy;
    if (over !== fl.o) { fl.o = over; A.play(over ? 'overheat' : 'cooled'); }
    if (rdy !== fl.r) { fl.r = rdy; if (rdy) A.play('skillReady'); }
  };
  A.music = function (m) { count('music'); if (m !== 'mission' && m !== 'boss') A.klar(); wantMood = m === 'menu' || m === 'mission' || m === 'boss' ? m : null; };
  A.action = function (S) { if (!muted && LAGE && S && !S.test) try { LAGE.step(S); } catch (err) { fail(err); } };
  A.begin = function (nr) { count('begin'); mission = nr >= 0 ? nr | 0 : 0; if (LAGE) LAGE.reset(); fl.o = false; fl.r = true; A.pause(false); wantMood = 'mission'; };
  A.pause = function (v) {
    count('pause');
    paused = !!v; A.klar();
    if (!E || dead) return;
    try {
      if (paused) beamStop();
      if (E.player) E.player.hold(paused);
    } catch (err) { fail(err); }
  };
  A.sim = function (v) {   // nach dem Zeitraffer steht das Spiel in der Pause
    count('sim');
    if (v) { muted = true; beamStop(); } else { muted = false; A.pause(true); }
  };
  /* Wendet die Lautstärke aus dem Spielstand an; geschrieben wird sie von SP.act.setVolume. */
  A.setVolume = function () { syncVol(); };
  A.getVolume = function (kind) { const s = SP.save || NO; return lvl(kind === 'music' ? s.volMu : s.volFx, 2); };
  A.stats = function () {
    return { calls: stat.calls, played: stat.played, dropped: stat.dropped, maxVoices: stat.maxVoices, errors: stat.errors, lastError: stat.lastError,
      state: dead ? 'ohne Ton' : E ? E.ctx.state : 'gesperrt', mood: wantMood, music: E && E.player ? E.player.stats() : null, by: stat.by };
  };

  /* ---------- Prüf- und Vorhörlauf (?audiotest=1) ----------
     Spielt in Kette e ab t0 jeden Klang einmal und den Strahl; liefert die Abschnitte [Name, von, bis]. */
  function sequence(e, t0) {
    const segs = [];
    let t = t0;
    NAMES.forEach(function (n) { const end = emit(e, n, t, NO); segs.push([n, t, end]); t = Math.max(t + 0.5, end + 0.15); });
    const b = beamStart(e, t, 1); b.stop(t + 0.9); segs.push(['beam', t, t + 0.9]); t += 1.3;
    segs.end = t;
    return segs;
  }
  function exercise() {   // jede öffentliche Funktion, auch mit unsinnigen Werten
    const ws = [{ form: 'bullet', key: 'schuss', rate: 3 }, { form: 'bullet', tg: { gewehr: 1 }, rate: 9 }, { form: 'bullet', tg: { kanone: 1 } }, { form: 'bullet', tg: { streu: 1 } },
      { form: 'bullet', tg: { strahl: 1, kanone: 1 } }, { form: 'orb' }, { form: 'front', rate: 0.7 }, { form: 'flame', rate: 20 }, { form: 'bullet', tg: { blase: 1, flamme: 1 } }, { form: 'bullet', tg: { drohne: 1 } }, {}, null, undefined];
    NAMES.forEach(function (n) { A.play(n); A.play(n, { k: 1.2, vol: 0.5, id: 'nova' }); });
    A.play('gibt-es-nicht'); A.play(); A.play(null, null);
    ws.forEach(function (w) { A.shot(w); });
    A.flags(true, false); A.flags(false, true); A.flags(); A.schock(true); A.schock(false, 0.5); A.schock(); A.klar();
    A.music('boss'); A.music('quatsch'); A.music(); A.music('menu'); A.music('none');
    A.pause(true); A.pause(false); A.sim(true); A.play('click'); A.shot(ws[0]); A.beam(ws[0]); A.flags(true, true); A.sim(false); A.begin(); A.begin('test'); A.begin(4); A.action({ t: 1, enemies: [], eb: [] }); A.action(); A.music('none');
    A.getVolume('fx'); A.getVolume('music'); A.getVolume(); A.stats();
  }
  A.duckOf = function (n) { return DUCK[n] ? DUCK[n][0] : 1; };
  /* Ganzes Stück samt Summenkette in einen Offline-Kontext legen (tools/musik): Regler Musik auf „laut“ */
  A.renderSong = function (ctx, id, o) {
    const X = build(ctx); X.mu.gain.value = MU_VOL[o && o.vol || 3];
    return MU.song(ctx, X.duck, id, o);
  };
  /* Effekte allein, gleichmäßig wiederholt: Vergleich der Lautheit mit der Musik (tools/musik) */
  A.renderFx = function (ctx, names, rate, secs, vol) {
    const X = build(ctx); X.fx.gain.value = FX_VOL[vol]; X.eig.gain.value = FX_VOL[vol] * SCHLAG.laut;
    for (let i = 0; i < secs * rate; i++) emit(X, names[i % names.length], 0.05 + i / rate, NO);
  };
  /* Dauerfeuer (rate Schüsse je s) mit Treffern liste = [[Zeit, Klang, Schwere], …] samt Absenkung: Hört man den Treffer? (tools/musik, ?treffer=1) */
  A.renderTreffer = function (ctx, liste, rate, secs, vol) {
    const X = build(ctx), F = ['shotBullet', 'shotRifle', 'shotLaser', 'shotCannon', 'shotSpread', 'hit', 'boom']; X.fx.gain.value = FX_VOL[vol]; X.eig.gain.value = FX_VOL[vol] * SCHLAG.laut;
    for (let i = 0; i < secs * rate; i++) emit(X, F[i % F.length], 0.05 + i / rate, NO);
    liste.forEach(function (q) { senken(X, q[0], schwer({ s: q[2] })); emit(X, q[1], q[0] + 0.004, { s: q[2] }); });
  };
  /* Für die Selbsttests: führt fn mit einer stillen, frischen Klangkette aus und liefert, welche Klänge durch alle Begrenzungen kamen
     und ob dabei die Musik abgesenkt wurde; null ohne Web Audio. */
  A.probe = function (fn) {
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, alt = [E, muted, forceReady, duckT, duckTo], r = { klaenge: [], leiser: false };
    if (!OC || dead) return null;
    try { E = build(new OC(1, 22050, 22050)); E.vf = E.vm = 2; muted = false; forceReady = true; duckT = -1; fn(); r.klaenge = Object.keys(E.last); r.leiser = duckT >= 0; }
    finally { E = alt[0]; muted = alt[1]; forceReady = alt[2]; duckT = alt[3]; duckTo = alt[4]; }
    return r;
  };
  A.selftest = function (done) {
    const liveE = E;
    const r = { aufrufe: 0, klaenge: NAMES.length };
    const out = function () { r.aufrufe = stat.calls; r.gespielt = stat.played; r.fehler = stat.errors; if (stat.lastError) r.letzter = stat.lastError; done((stat.errors || r.problem ? 'FEHLER ' : 'OK ') + JSON.stringify(r)); };
    try {
      testMode = true;
      exercise(); A.beam({ form: 'beam' }); A.beam();          // vor dem Entsperren
      r.vorEntsperren = stat.calls;
      A.unlock();
      r.ctx = dead ? 'ohne Web Audio' : E ? E.ctx.state : 'kein Kontext';
      const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (E) {                                                    // echter Kontext: Dauerton an/aus, dann alles nacheinander zum Vorhören
        forceReady = true; A.beam({ form: 'beam', key: 'laser:1' }); beamStop(); forceReady = false;
        const live = sequence(E, E.ctx.currentTime + 0.4);
        r.vorhoerSek = Math.round(live.end - E.ctx.currentTime);
      }
      if (!OC || dead) { r.render = 'nicht verfügbar'; out(); return; }
      /* Gleiche Klänge in einen Offline-Kontext rechnen: belegt, dass jeder Klang hörbar ist und die Summe nicht übersteuert. */
      const sr = 22050, secs = 50, X = build(new OC(1, sr * secs, sr)), v0 = stat.maxVoices, live0 = E;
      X.vf = 2; X.vm = 2; X.fx.gain.value = 1; X.eig.gain.value = SCHLAG.laut; X.mu.gain.value = MU_VOL[3];
      E = X; forceReady = true; stat.maxVoices = 0;
      const p0 = stat.played, c0 = stat.calls;                   // Ansturm über die öffentlichen Funktionen: alles im selben Augenblick
      for (let i = 0; i < 40; i++) exercise();
      X.last = {}; X.bud = [];                                   // und noch einmal ohne Mindestabstand: nur die Stimmenzahl begrenzt
      for (let i = 0; i < 400; i++) { X.last = {}; A.play(NAMES[i % NAMES.length]); }
      r.ansturm = { aufrufe: stat.calls - c0, gespielt: stat.played - p0, stimmenMax: stat.maxVoices, grenze: MAX_VOICES };
      if (stat.maxVoices > MAX_VOICES) r.problem = 'Stimmengrenze überschritten';
      E = live0; forceReady = false; stat.maxVoices = Math.max(v0, stat.maxVoices); paused = false;
      X.leise.gain.cancelScheduledValues(0); X.leise.gain.setValueAtTime(1, 0); X.duck.gain.cancelScheduledValues(0); X.duck.gain.setValueAtTime(1, 0);
      const segs = sequence(X, 3.5);
      /* Musik: jedes Stück auflösen (Schreibfehler in den Noten fallen hier auf), die Siegfanfare wirklich rechnen und mischen */
      if (MU) {
        r.stuecke = {}; Object.keys(SP.songs.list).forEach(function (id) { r.stuecke[id] = Math.round(MU.length(id)) + ' s'; });
        MU.plan('sieg');
      }
      out();                                                      // Zwischenstand, falls das Rechnen nicht fertig wird
      const fin = function (buf) {
        try {
          const d = buf.getChannelData(0), peak = function (a, b) { let m = 0; for (let i = Math.floor(a * sr), n = Math.min(d.length, Math.floor(b * sr)); i < n; i++) { const x = Math.abs(d[i]); if (x > m) m = x; } return m; };
          const stumm = segs.filter(function (s) { return peak(s[1], s[2] + 0.05) < 0.004; }).map(function (s) { return s[0]; });
          const pk = {}; segs.forEach(function (s) { pk[s[0]] = Math.round(peak(s[1], s[2] + 0.05) * 100) / 100; });
          r.render = { sek: Math.round(segs.end), abschnitte: segs.length, stumm: stumm, spitzeAnsturm: Math.round(peak(0, 3.4) * 100) / 100, spitzeGesamt: Math.round(peak(0, secs) * 100) / 100, spitzen: pk };
          if (stumm.length) r.problem = 'stumme Klänge';
          if (peak(0, secs) > 1.0001) r.problem = 'übersteuert';
        } catch (err) { fail(err); }
        out();
      };
      const go = function () {
        try {
          if (MU) { MU.song(X.ctx, X.duck, 'sieg', { at: segs.end + 0.3 }); segs.push(['musik:sieg', segs.end + 0.3, segs.end + 6]); segs.end += 7; }
          if (segs.end > secs) r.problem = 'Prüflauf zu lang';
          const pr = X.ctx.startRendering();
          if (pr && pr.then) pr.then(fin, function (err) { fail(err); out(); }); else X.ctx.oncomplete = function (ev) { fin(ev.renderedBuffer); };
        } catch (err) { fail(err); out(); }
      };
      if (MU) MU.load('sieg', X.ctx).then(go, function (err) { fail(err); out(); }); else go();
    } catch (err) { fail(err); if (E && E.ctx.startRendering) E = liveE; forceReady = false; out(); }
  };
})();
