/* Starfall Protocol – Ton und Musik, vollständig im Browser erzeugt (Web Audio API, keine Audiodateien).
   Schnittstelle SP.audio (jeder Aufruf ist gefahrlos – auch ohne Web Audio, vor dem Entsperren und im Zeitraffer):
     play(name, {k, vol, id})  einzelner Klang; Namen siehe SND unten. k = Tonhöhenfaktor, vol = Lautstärkefaktor
     shot(waffe)               Schussklang passend zur Waffe (Projektil, Energieblase, Flamme, Rakete, Drohne)
     beam(waffe)               Dauerton des Strahls; in jedem Schritt aufrufen, solange der Strahl feuert – verstummt von selbst
     flags(ueberhitzt, energieLeer, skillBereit)   jeden Schritt aufrufen; Klänge entstehen nur beim Wechsel
     music(stimmung)           'menu' | 'mission' | 'boss' | 'none' – blendet weich über
     begin()                   Missionsstart: Zustände zurücksetzen, Musik 'mission'
     pause(an)                 Spiel pausiert: Musik und Dauerton anhalten (Menüklicks bleiben hörbar)
     sim(an)                   Zeitraffer: solange an, wird nichts erzeugt
     setVolume(), getVolume(art), LEVELS   Lautstärke in Stufen; steht im Spielstand (volFx, volMu). Geschrieben wird sie dort
                               von SP.act.setVolume; setVolume() wendet den gespeicherten Wert nur an
     unlock()                  AudioContext starten (geschieht automatisch bei der ersten Nutzeraktion)
     stats()                   Zähler für die Prüfung;  selftest(fertig)  Prüf- und Vorhörlauf für ?audiotest=1
   Begrenzung: je Klang ein Mindestabstand, höchstens MAX_VOICES gleichzeitige Stimmen, unwichtige Klänge (Schüsse, Treffer)
   zusätzlich höchstens BUDGET je Sekunde; Summe läuft über Kompressor und weichen Begrenzer. */
(function () {
  'use strict';
  const SP = window.SP = window.SP || {};
  const A = SP.audio = {};
  const AC = window.AudioContext || window.webkitAudioContext;
  const FX_VOL = [0, 0.3, 0.6, 1], MU_VOL = [0, 0.2, 0.4, 0.7];
  const MAX_VOICES = 18, LOW_VOICES = 11, BUDGET = 26, FADE = 1.6;
  const NO = {}, noop = function () {};
  A.LEVELS = ['aus', 'leise', 'mittel', 'laut'];

  let E = null;                 // laufende Klangkette (siehe build)
  let dead = !AC, unlocked = false, muted = false, paused = false, hidden = !!document.hidden, testMode = false, forceReady = false;
  let wantMood = 'menu', seq = { mood: null, i: 0, next: 0 }, timer = 0;
  let bm = null, beamUntil = 0;
  const fl = { o: false, e: false, r: true, eT: -1e9 };
  const stat = { calls: 0, played: 0, dropped: 0, maxVoices: 0, errors: 0, lastError: '', by: {}, steps: 0, mood: '' };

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
    const e = { ctx: ctx, voices: [], last: {}, bud: [], moods: {}, vf: -1, vm: -1 };
    const comp = ctx.createDynamicsCompressor(), pre = ctx.createGain(), lim = ctx.createWaveShaper();
    comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 8; comp.attack.value = 0.003; comp.release.value = 0.2;
    const curve = new Float32Array(1025);   // weicher Begrenzer: unten linear, oben sanft auf ±1 gedeckelt
    for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; curve[i] = 1.5 * x - 0.5 * x * x * x; }
    lim.curve = curve; pre.gain.value = 0.62;
    comp.connect(pre); pre.connect(lim); lim.connect(ctx.destination);
    e.fx = ctx.createGain(); e.fx.connect(comp);
    e.mu = ctx.createGain(); e.mu.connect(comp);
    e.muPause = ctx.createGain(); e.muPause.connect(e.mu);
    Object.keys(MUSIC).forEach(function (m) {   // je Stimmung ein eigener Zug mit Tiefpass, damit Übergänge überblenden können
      const g = ctx.createGain(), f = ctx.createBiquadFilter();
      g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = MUSIC[m].lp; f.Q.value = 0.5;
      g.connect(f); f.connect(e.muPause); e.moods[m] = g;
    });
    const sr = ctx.sampleRate, buf = ctx.createBuffer(1, sr, sr), d = buf.getChannelData(0);
    for (let i = 0; i < sr; i++) d[i] = Math.random() * 2 - 1;
    e.noise = buf;
    return e;
  }
  function syncVol() {
    if (!E) return;
    const s = SP.save || NO, f = lvl(s.volFx, 2), m = lvl(s.volMu, 2);
    if (f !== E.vf) { E.vf = f; E.fx.gain.value = FX_VOL[f]; }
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
    s.connect(f); f.connect(g); g.connect(dst); s.start(t, Math.random() * 0.9); s.stop(t + dur + 0.02);
    if (t + dur > endT) endT = t + dur;
  }
  function notes(t, type, list, gap, dur, vol) { for (let i = 0; i < list.length; i++) tone(t + i * gap, type, hz(list[i]), 0, dur, vol, 0.006); }

  /* ---------- Klänge: Name -> [Rang (0 unwichtig, 1 normal, 2 wichtig), Mindestabstand in ms, Bauanleitung] ---------- */
  const SKILL_K = { nova: 1, schild: 0.8, phase: 1.3, overcharge: 1.12 };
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
    shotDrone:  [0, 120, function (t, o) { const k = o.k || 1; tone(t, 'square', 1400 * k, 0, 0.035, 0.06); tone(t + 0.045, 'square', 1760 * k, 0, 0.04, 0.06); }],
    wing:       [0, 200, function (t) { tone(t, 'sine', 1100, 700, 0.035, 0.05); }],
    /* Treffer und Abschüsse */
    hit:        [0, 45, function (t) { noise(t, 'highpass', 2600, 0, 0.03, 0.07); tone(t, 'triangle', 420, 240, 0.03, 0.05); }],
    reflect:    [0, 80, function (t) { tone(t, 'triangle', 1900, 2500, 0.06, 0.09); }],
    boom:       [1, 60, function (t) { noise(t, 'lowpass', 1400, 220, 0.28, 0.3); tone(t, 'sine', 150, 50, 0.22, 0.28); }],
    boomBig:    [1, 90, function (t) { noise(t, 'lowpass', 1100, 120, 0.55, 0.4); tone(t, 'sine', 95, 34, 0.5, 0.4); tone(t, 'triangle', 300, 80, 0.2, 0.12); }],
    bossBoom:   [2, 800, function (t) {
      for (let i = 0; i < 5; i++) noise(t + i * 0.17, 'lowpass', 1500 - i * 180, 90, 0.7, 0.36 - i * 0.03);
      tone(t, 'sine', 80, 26, 1.7, 0.5, 0.01); tone(t, 'sawtooth', 520, 60, 1.2, 0.08, 0.01);
      noise(t + 0.7, 'bandpass', 2400, 500, 1.1, 0.1, 0.2, 0.6);
    }],
    playerBoom: [2, 500, function (t) { noise(t, 'lowpass', 2200, 140, 0.9, 0.42); tone(t, 'sawtooth', 420, 40, 0.9, 0.16, 0.01); tone(t, 'sine', 110, 30, 1.0, 0.4); }],
    /* eigenes Schiff: Schild hell und glasig, Hülle tief und rau */
    shieldHit:  [2, 110, function (t) { tone(t, 'sine', 1320, 700, 0.2, 0.2); tone(t, 'triangle', 1980, 990, 0.16, 0.1); noise(t, 'bandpass', 3200, 1800, 0.08, 0.05, 0.003, 3); }],
    hullHit:    [2, 110, function (t) { tone(t, 'square', 125, 58, 0.17, 0.16); noise(t, 'lowpass', 900, 160, 0.22, 0.36); tone(t, 'sine', 70, 40, 0.2, 0.3); }],
    overheat:   [2, 600, function (t) { for (let i = 0; i < 3; i++) tone(t + i * 0.13, 'square', 640, 430, 0.1, 0.17); noise(t, 'highpass', 3500, 0, 0.5, 0.08, 0.05); }],
    cooled:     [2, 600, function (t) { tone(t, 'sine', 440, 880, 0.16, 0.14, 0.02); noise(t, 'bandpass', 5000, 1500, 0.3, 0.06, 0.02, 0.8); }],
    energyEmpty:[2, 600, function (t) { tone(t, 'triangle', 340, 80, 0.42, 0.2, 0.01); tone(t + 0.05, 'square', 170, 40, 0.38, 0.05, 0.01); }],
    /* Einsammeln */
    pickUp:     [2, 120, function (t) { notes(t, 'triangle', [76, 83], 0.07, 0.2, 0.16); }],
    pickWeapon: [2, 120, function (t) { notes(t, 'square', [69, 76, 81], 0.065, 0.16, 0.06); notes(t, 'triangle', [69, 76, 81], 0.065, 0.24, 0.12); }],
    pickWing:   [2, 120, function (t) { notes(t, 'triangle', [72, 76, 79, 84], 0.075, 0.3, 0.14); notes(t + 0.02, 'sine', [84, 88, 91, 96], 0.075, 0.3, 0.05); }],
    /* Skill, Boss, Missionsende */
    skill:      [2, 200, function (t, o) {
      const k = SKILL_K[o.id] || o.k || 1;
      noise(t, 'bandpass', 500, 4000, 0.4, 0.2, 0.08, 0.9); tone(t, 'sawtooth', 200 * k, 820 * k, 0.36, 0.1, 0.03); tone(t + 0.3, 'sine', 160 * k, 50, 0.4, 0.34);
    }],
    skillReady: [1, 400, function (t) { notes(t, 'sine', [81, 88], 0.09, 0.16, 0.12); }],
    bossWarn:   [2, 1500, function (t) { for (let i = 0; i < 3; i++) { tone(t + i * 0.5, 'sawtooth', 233, 196, 0.42, 0.11, 0.04); tone(t + i * 0.5, 'square', 116.5, 98, 0.42, 0.06, 0.04); } }],
    win:        [2, 2000, function (t) {
      notes(t, 'triangle', [74, 78, 81, 83], 0.14, 0.3, 0.16);
      [74, 78, 81, 86].forEach(function (m) { pad(t + 0.6, 'triangle', hz(m), 1.2, 0.09, 0.02, 0.9); });
      pad(t + 0.6, 'sine', hz(50), 1.2, 0.16, 0.02, 0.9);
    }],
    lose:       [2, 2000, function (t) { notes(t, 'triangle', [69, 65, 62], 0.34, 0.5, 0.16); tone(t + 1.02, 'triangle', hz(58), hz(55), 1.0, 0.18, 0.01); tone(t + 1.02, 'sine', hz(46), hz(43), 1.0, 0.16, 0.01); }],
    /* Menü und Werkstatt */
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
    C = e; dst = e.fx; endT = t; o = o || NO;
    if (o.vol && o.vol !== 1) { const g = e.ctx.createGain(); g.gain.value = o.vol; g.connect(e.fx); dst = g; }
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
    v.push(emit(e, name, ct + 0.004 + (o && o.delay || 0), o));
    stat.played++;
    const n = v.length + (bm ? 1 : 0);
    if (n > stat.maxVoices) stat.maxVoices = n;
    return true;
  }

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

  /* ---------- Musik: Schrittfolgen in Sechzehnteln; eigene Tonfolgen ----------
     Menü: ruhige Flächen mit perlender Figur (a-Moll).  Mission: treibender Bass mit schlichter Melodie (d-dorisch).
     Boss: schneller, dunkler Puls mit Akzenten (e-phrygisch). */
  const MENU = [
    { p: [57, 64, 71], a: [69, 72, 76, 79, 83] }, { p: [53, 60, 69], a: [65, 69, 72, 76, 79] },
    { p: [50, 57, 65], a: [62, 65, 69, 72, 77] }, { p: [52, 59, 67], a: [64, 67, 71, 74, 76] }
  ], MENU_P = [0, 2, 1, 3, 2, 4, 3, 1];
  const MI_ROOT = [38, 38, 34, 36, 38, 38, 41, 43], MI_BASS = [0, -1, -1, 0, -1, -1, 0, -1, 0, -1, -1, 0, -1, 7, -1, 12];
  const MI_LEAD = [
    { 0: 7, 3: 10, 6: 12, 10: 10, 12: 7, 16: 5, 19: 7, 22: 3, 28: 0, 30: 2 },
    { 0: 8, 3: 5, 6: 3, 12: 0, 16: 10, 19: 7, 22: 5, 28: 7 },
    { 0: 7, 3: 10, 6: 14, 10: 12, 12: 10, 16: 7, 19: 5, 22: 7, 28: 12 },
    { 0: 10, 3: 7, 6: 3, 10: 7, 12: 10, 16: 12, 19: 9, 22: 5, 26: 9, 28: 14 }
  ];
  const BO_ROOT = [40, 40, 43, 41, 40, 40, 46, 47], BO_BASS = [0, 0, 12, 0, 0, 12, 0, 0, 0, 0, 12, 0, 0, 12, 1, 13];
  const BO_LEAD = { 0: 12, 2: 13, 4: 12, 8: 7, 12: 8, 14: 7, 16: 12, 18: 13, 20: 15, 24: 13, 28: 12 };
  const MUSIC = {
    menu: { bpm: 84, len: 64, lp: 2400, step: function (i, t, sl) {
      const bar = MENU[i >> 4], s = i & 15;
      if (s === 0) {
        bar.p.forEach(function (m) { pad(t, 'triangle', hz(m), sl * 17, 0.05, 0.7, 1.4); });
        pad(t, 'sine', hz(bar.p[0] - 12), sl * 17, 0.1, 0.5, 1.4);
      }
      if (!(s & 1) && s !== 14) tone(t, 'sine', hz(bar.a[MENU_P[(s >> 1) & 7]]), 0, 0.55, 0.06, 0.012);
    } },
    mission: { bpm: 112, len: 128, lp: 3000, step: function (i, t, sl) {
      const bar = i >> 4, s = i & 15, root = MI_ROOT[bar], b = MI_BASS[s], l = MI_LEAD[bar >> 1][i & 31];
      if (b >= 0) { tone(t, 'sawtooth', hz(root + b), 0, sl * 1.8, 0.075, 0.008); tone(t, 'sine', hz(root + b), 0, sl * 1.8, 0.12, 0.008); }
      if (!(s & 7)) tone(t, 'sine', 110, 45, 0.16, 0.24);
      if ((s & 3) === 2) noise(t, 'bandpass', 2800, 0, 0.035, 0.05, 0.002, 1.5);
      if (s === 0) [12, 19, 24].forEach(function (d) { pad(t, 'triangle', hz(root + d), sl * 16, 0.028, 0.3, 0.6); });
      if (l !== undefined) { tone(t, 'triangle', hz(62 + l), 0, sl * 3.2, 0.075, 0.012); tone(t + sl * 3, 'triangle', hz(62 + l), 0, sl * 2.5, 0.022, 0.012); }
    } },
    boss: { bpm: 132, len: 128, lp: 3600, step: function (i, t, sl) {
      const bar = i >> 4, s = i & 15, root = BO_ROOT[bar], l = bar >= 4 ? BO_LEAD[i & 31] : undefined;
      tone(t, 'sawtooth', hz(root + BO_BASS[s]), 0, sl * 0.9, 0.07, 0.005); if (!(s & 1)) tone(t, 'sine', hz(root), 0, sl * 1.6, 0.1, 0.005);
      if (!(s & 3)) tone(t, 'sine', 130, 42, 0.14, 0.28);
      if ((s & 7) === 4) noise(t, 'bandpass', 1700, 0, 0.09, 0.11, 0.002, 1);
      if ((bar & 1) && (s === 0 || s === 6 || s === 10)) [24, 27, 31].forEach(function (d) { tone(t, 'sawtooth', hz(root + d), 0, sl * 1.6, 0.032, 0.006); });
      if (l !== undefined) tone(t, 'square', hz(64 + l), 0, sl * 1.8, 0.028, 0.01);
    } }
  };
  function musicStep(e, m, i, t) { const d = MUSIC[m]; C = e; dst = e.moods[m]; d.step(i, t, 15 / d.bpm); }
  function ramp(g, to, t, dur) {
    try { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + dur); } catch (err) { g.value = to; }
  }
  function setMood(m) {
    const t = E.ctx.currentTime;
    if (seq.mood) ramp(E.moods[seq.mood].gain, 0, t, FADE);
    if (m) ramp(E.moods[m].gain, 1, t, FADE);
    seq = { mood: m, i: 0, next: t + 0.08 };
  }
  /* Läuft alle 60 ms: Lautstärke abgleichen, Strahl überwachen, Musik ein Stück vorausplanen. */
  function tick() {
    try {
      if (!E || dead) return;
      syncVol();
      if (bm && performance.now() > beamUntil) beamStop();
      if (E.ctx.state !== 'running' || paused || muted || testMode) return;
      const want = MUSIC[wantMood] ? wantMood : null;
      if (want !== seq.mood) setMood(want);
      if (!seq.mood) return;
      const now = E.ctx.currentTime, d = MUSIC[seq.mood], sl = 15 / d.bpm;
      if (seq.next < now - 0.05) seq.next = now + 0.05;   // nach einer Unterbrechung nicht nachholen
      let guard = 0;
      while (seq.next < now + 0.25 && guard++ < 8) {
        if (E.vm) { musicStep(E, seq.mood, seq.i, seq.next); stat.steps++; stat.mood = seq.mood; }
        seq.next += sl; seq.i = (seq.i + 1) % d.len;
      }
    } catch (err) { fail(err); }
  }

  /* ---------- Entsperren, Sichtbarkeit ---------- */
  function resume() { const p = E.ctx.resume(); if (p && p.catch) p.catch(noop); }
  A.unlock = function () {
    if (dead) return false;
    try {
      if (!E) { E = build(new AC()); syncVol(); if (!timer) timer = setInterval(tick, 60); }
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
  } catch (err) { /* ohne Ereignisse bleibt es stumm */ }

  /* ---------- Schnittstelle ---------- */
  A.play = function (name, o) {
    count(name);
    if (muted || !ready()) return;
    try { trigger(name, o); } catch (err) { fail(err); }
  };
  function shotKind(w) {
    const g = w.tg || NO;
    if (w.rocket) return 'shotRocket';
    if (g.drohne) return 'shotDrone';
    if (w.form === 'flame') return 'shotFlame';
    if (w.form === 'orb') return 'shotOrb';
    return g.kanone || g.lader ? 'shotCannon' : g.streu ? 'shotSpread' : g.gewehr ? 'shotRifle' : g.laser ? 'shotLaser' : 'shotBullet';
  }
  A.shot = function (w) {
    count('shot');
    if (muted || !w || !ready()) return;
    try { trigger(shotKind(w), { k: pitchOf(w) * (0.97 + Math.random() * 0.06) * (w.charge ? 0.6 : 1), vol: Math.max(0.5, Math.min(1, 1.15 - (w.rate || 1) / 14)) }); } catch (err) { fail(err); }
  };
  A.beam = function (w) {
    count('beam');
    if (muted || paused || !ready() || !E.vf) return;
    try {
      beamUntil = performance.now() + 170;
      if (!bm) { bm = beamStart(E, E.ctx.currentTime, w ? pitchOf(w) : 1); if (E.voices.length + 1 > stat.maxVoices) stat.maxVoices = E.voices.length + 1; }
    } catch (err) { fail(err); }
  };
  A.flags = function (over, empty, rdy) {
    if (muted) return;
    over = !!over; empty = !!empty; rdy = !!rdy;
    if (over !== fl.o) { fl.o = over; A.play(over ? 'overheat' : 'cooled'); }
    if (empty !== fl.e) { fl.e = empty; if (empty && performance.now() - fl.eT > 3000) { fl.eT = performance.now(); A.play('energyEmpty'); } }
    if (rdy !== fl.r) { fl.r = rdy; if (rdy) A.play('skillReady'); }
  };
  A.music = function (m) { count('music'); wantMood = MUSIC[m] ? m : null; };
  A.begin = function () { count('begin'); fl.o = false; fl.e = false; fl.r = true; A.pause(false); wantMood = 'mission'; };
  A.pause = function (v) {
    count('pause');
    paused = !!v;
    if (!E || dead) return;
    try {
      const t = E.ctx.currentTime;
      if (paused) beamStop();
      E.muPause.gain.cancelScheduledValues(t); E.muPause.gain.setTargetAtTime(paused ? 0 : 1, t, 0.04);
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
      state: dead ? 'ohne Ton' : E ? E.ctx.state : 'gesperrt', musicSteps: stat.steps, mood: stat.mood, by: stat.by };
  };

  /* ---------- Prüf- und Vorhörlauf (?audiotest=1) ----------
     Spielt in Kette e ab t0 jeden Klang einmal, den Strahl und jede Musikstimmung; liefert die Abschnitte [Name, von, bis]. */
  function sequence(e, t0) {
    const segs = [];
    let t = t0;
    NAMES.forEach(function (n) { const end = emit(e, n, t, NO); segs.push([n, t, end]); t = Math.max(t + 0.5, end + 0.15); });
    const b = beamStart(e, t, 1); b.stop(t + 0.9); segs.push(['beam', t, t + 0.9]); t += 1.3;
    Object.keys(MUSIC).forEach(function (m) {
      const d = MUSIC[m], sl = 15 / d.bpm, g = e.moods[m].gain, len = 5;
      g.setValueAtTime(1, t); g.setValueAtTime(1, t + len - 0.5); g.linearRampToValueAtTime(0, t + len);
      for (let i = 0; i * sl < len - 0.3; i++) musicStep(e, m, i % d.len, t + i * sl);
      segs.push(['music:' + m, t, t + len]); t += len + 0.3;
    });
    segs.end = t;
    return segs;
  }
  function exercise() {   // jede öffentliche Funktion, auch mit unsinnigen Werten
    const ws = [{ form: 'bullet', key: 'pistole:1', rate: 3 }, { form: 'bullet', tg: { gewehr: 1 }, rate: 9 }, { form: 'bullet', tg: { kanone: 1 } }, { form: 'bullet', tg: { streu: 1 } },
      { form: 'bullet', tg: { laser: 1 } }, { form: 'orb' }, { form: 'flame', rate: 20 }, { form: 'bullet', rocket: true }, { form: 'bullet', tg: { drohne: 1 } }, {}, null, undefined];
    NAMES.forEach(function (n) { A.play(n); A.play(n, { k: 1.2, vol: 0.5, id: 'nova' }); });
    A.play('gibt-es-nicht'); A.play(); A.play(null, null);
    ws.forEach(function (w) { A.shot(w); });
    A.flags(true, true, false); A.flags(false, false, true); A.flags();
    A.music('boss'); A.music('quatsch'); A.music(); A.music('menu'); A.music('none');
    A.pause(true); A.pause(false); A.sim(true); A.play('click'); A.shot(ws[0]); A.beam(ws[0]); A.flags(true, true, true); A.sim(false); A.begin(); A.music('none');
    A.getVolume('fx'); A.getVolume('music'); A.getVolume(); A.stats();
  }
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
      X.vf = 2; X.vm = 2; X.fx.gain.value = 1; X.mu.gain.value = MU_VOL[3];
      E = X; forceReady = true; stat.maxVoices = 0;
      const p0 = stat.played, c0 = stat.calls;                   // Ansturm über die öffentlichen Funktionen: alles im selben Augenblick
      for (let i = 0; i < 40; i++) exercise();
      X.last = {}; X.bud = [];                                   // und noch einmal ohne Mindestabstand: nur die Stimmenzahl begrenzt
      for (let i = 0; i < 400; i++) { X.last = {}; A.play(NAMES[i % NAMES.length]); }
      r.ansturm = { aufrufe: stat.calls - c0, gespielt: stat.played - p0, stimmenMax: stat.maxVoices, grenze: MAX_VOICES };
      if (stat.maxVoices > MAX_VOICES) r.problem = 'Stimmengrenze überschritten';
      E = live0; forceReady = false; stat.maxVoices = Math.max(v0, stat.maxVoices); paused = false;
      X.muPause.gain.cancelScheduledValues(0); X.muPause.gain.setValueAtTime(1, 0);
      const segs = sequence(X, 3.5);
      if (segs.end > secs) r.problem = 'Prüflauf zu lang';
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
      const pr = X.ctx.startRendering();
      if (pr && pr.then) pr.then(fin, function (err) { fail(err); out(); }); else X.ctx.oncomplete = function (ev) { fin(ev.renderedBuffer); };
    } catch (err) { fail(err); if (E && E.ctx.startRendering) E = liveE; forceReady = false; out(); }
  };
})();
