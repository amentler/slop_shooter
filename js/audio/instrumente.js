/* Vektorglut – Instrumente der Musik (SP.instr). Alles wird vorab in Puffer gerechnet, im Spiel laufen nur noch fertige Puffer.
     drum(name, rate)          eine Trommel in Portionen: next() rechnet weiter, bis done; value ist dann das Float32Array
     parse(text)               Tonfolge in Ereignisse zerlegen (Schreibweise: Kopf von stuecke.js)
     needs(ph)                 welche gezupften Saiten eine Phrase braucht, die noch nicht im Vorrat liegen
     pluck(job)                eine Saite rechnen (Karplus-Strong) und in den Vorrat legen; lange Saiten brauchen mehrere Aufrufe
     render(ph)                Phrase im OfflineAudioContext rechnen, liefert ein Versprechen auf einen Mono-Puffer
     clear()                   Saitenvorrat leeren (nach dem Rechnen eines Stücks)
   Gitarre: gezupfte Saiten -> Hochpass, Mitten -> zwei Verzerrerstufen -> Boxensimulation. Oberhalb von etwa 6 kHz bleibt nichts
   übrig, deshalb genügt die halbe Abtastrate; dem Bass genügt ein Viertel. Zufall kommt nur aus dem eigenen Generator rnd. */
(function () {
  'use strict';
  const SP = window.SP = window.SP || {};
  const I = SP.instr = {};
  const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  I.ok = !!OC;

  function rnd(a) {   // eigener Zufall, nie SP.rng oder Math.random (die Zeitraffer-Läufe müssen gleich bleiben)
    return function () {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  I.rnd = rnd;
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /* ---------- Schlagzeug ---------- */
  function biquad(d, rate, type, f, q) {   // Filter nach den üblichen Kochbuchformeln, direkt im Feld
    const w = 2 * Math.PI * Math.min(f, rate * 0.45) / rate, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
    let b0, b1, b2;
    if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
    else if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
    else { b0 = al; b1 = 0; b2 = -al; }
    b0 /= a0; b1 /= a0; b2 /= a0;
    const a1 = -2 * c / a0, a2 = (1 - al) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; }
    return d;
  }
  function noiseBuf(n, r) { const d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = r() * 2 - 1; return d; }
  const PART = 20000;
  function* metal(n, rate, k, r) {   // Blech: sechs unharmonische Rechtecke, dazu Rauschen
    const d = new Float32Array(n), f = [317, 465.4, 569, 747, 1120, 1390], ph = f.map(function () { return r(); });
    for (let i = 0; i < n; i++) { if (i % PART === PART - 1) yield; let s = 0; for (let j = 0; j < 6; j++) { ph[j] += f[j] * k / rate; if (ph[j] >= 1) ph[j] -= 1; s += ph[j] < 0.5 ? 1 : -1; } d[i] = s / 6 + (r() * 2 - 1) * 0.7; }
    return d;
  }
  function shape(d, rate, fn) { for (let i = 0; i < d.length; i++) d[i] *= fn(i / rate); return d; }
  function finish(d, rate, peak) {   // auf Spitzenpegel bringen, Ende weich ausblenden
    let m = 0;
    const n = d.length, f = Math.floor(rate * 0.02);
    for (let i = 0; i < f; i++) d[n - 1 - i] *= i / f;
    for (let i = 0; i < n; i++) { const a = Math.abs(d[i]); if (a > m) m = a; }
    const g = peak / (m || 1);
    for (let i = 0; i < n; i++) d[i] *= g;
    return d;
  }
  function skin(rate, len, f0, f1, tf, ta, drive) {   // Fell: fallender Sinus, angezerrt
    const d = new Float32Array(Math.floor(rate * len)); let p = 0;
    for (let i = 0; i < d.length; i++) { const t = i / rate; p += (f1 + (f0 - f1) * Math.exp(-t / tf)) / rate; d[i] = Math.tanh(Math.sin(p * 2 * Math.PI) * Math.exp(-t / ta) * drive); }
    return d;
  }
  function add(a, b, g) { for (let i = 0; i < b.length && i < a.length; i++) a[i] += b[i] * g; return a; }
  const exp = function (tau) { return function (t) { return Math.exp(-t / tau); }; };
  const KIT = {
    k: function* (rate, r) {   // Bassdrum: Bauch, dazu ein harter Anschlag bei 3–5 kHz, der auch auf Handylautsprechern trägt
      const d = skin(rate, 0.3, 230, 56, 0.018, 0.075, 1.9);
      add(d, shape(biquad(noiseBuf(Math.floor(rate * 0.03), r), rate, 'bp', 3800, 0.8), rate, exp(0.004)), 1.5);
      yield;
      return add(d, skin(rate, 0.05, 1500, 300, 0.006, 0.01, 1.2), 0.45);
    },
    s: function* (rate, r) {   // Snare: zwei Felltöne, Teppich, kurzer Raum
      const n = Math.floor(rate * 0.5), d = new Float32Array(n);
      add(d, skin(rate, 0.25, 300, 192, 0.012, 0.075, 1.6), 0.75); add(d, skin(rate, 0.2, 470, 335, 0.01, 0.045, 1.2), 0.4);
      yield;
      const w = biquad(noiseBuf(n, r), rate, 'hp', 1500, 0.7);
      add(d, shape(w, rate, function (t) { return Math.exp(-t / 0.055) + 0.22 * Math.exp(-t / 0.15); }), 0.95);
      yield;
      add(d, shape(biquad(noiseBuf(Math.floor(rate * 0.02), r), rate, 'bp', 5200, 0.7), rate, exp(0.003)), 0.9);
      for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * 1.5);
      return d;
    },
    h: function* (rate, r) { return shape(biquad(yield* metal(Math.floor(rate * 0.1), rate, 1, r), rate, 'hp', 7200, 0.8), rate, exp(0.022)); },
    o: function* (rate, r) { return shape(biquad(yield* metal(Math.floor(rate * 0.42), rate, 1, r), rate, 'hp', 6200, 0.8), rate, exp(0.13)); },
    r: function* (rate, r) { return shape(biquad(yield* metal(Math.floor(rate * 0.6), rate, 1.31, r), rate, 'bp', 5600, 0.9), rate, function (t) { return Math.exp(-t / 0.02) + 0.35 * Math.exp(-t / 0.2); }); },
    c: function* (rate, r) {   // Crash
      const n = Math.floor(rate * 1.7), d = biquad(yield* metal(n, rate, 1.13, r), rate, 'hp', 3000, 0.6);
      yield;
      return shape(d, rate, function (t) { return Math.min(1, t / 0.002) * (0.6 * Math.exp(-t / 0.09) + 0.5 * Math.exp(-t / 0.48)); });
    },
    t: function* (rate, r) {   // Tom; die drei Höhen entstehen beim Abspielen über das Tempo
      const d = skin(rate, 0.42, 235, 128, 0.03, 0.13, 1.8);
      return add(d, shape(biquad(noiseBuf(Math.floor(rate * 0.06), r), rate, 'bp', 2600, 0.6), rate, exp(0.012)), 0.7);
    },
    u: function* (rate, r) {   // Anlauf: anschwellendes Rauschen, das vor dem Einschlag abreißt
      const n = Math.floor(rate * 1.15), d = noiseBuf(n, r); let l = 0, h = 0;
      yield;
      for (let i = 0; i < n; i++) { const p = i / n, a = 0.02 + 0.5 * p * p; l += (d[i] - l) * a; h += (l - h) * 0.02; d[i] = (l - h) * p * p * p * Math.min(1, (n - i) / (rate * 0.012)); }
      return d;
    },
    z: function* (rate, r) {   // Einschlag: tiefer Fall mit Krach
      const d = skin(rate, 1.1, 150, 34, 0.12, 0.38, 2.2);
      yield;
      return add(d, shape(biquad(noiseBuf(Math.floor(rate * 0.5), r), rate, 'lp', 1600, 0.7), rate, exp(0.12)), 0.8);
    }
  };
  I.DRUMS = Object.keys(KIT);
  I.drum = function* (name, rate) { const d = yield* KIT[name](rate, rnd(101 + name.charCodeAt(0))); yield; return finish(d, rate, 0.95); };

  /* ---------- Tonfolgen lesen ---------- */
  I.parse = function (text) {
    const ev = [], tk = text.split(/[\s|]+/).filter(Boolean);
    let cur = null;
    tk.forEach(function (x, i) {
      if (x === '-') { if (cur) cur.len++; return; }
      if (x === '~') { if (cur) { if (cur.vib === undefined) cur.vib = i; cur.len++; } return; }
      if (x === '.') { cur = null; return; }
      const m = /^([PVn^>]?)(.+)$/.exec(x);
      cur = { s: i, len: 1, k: m[1] || 'm', v: +m[2].split(':')[0], vs: m[2].split(':').map(Number) };
      ev.push(cur);
    });
    ev.steps = tk.length;
    return ev;
  };

  /* ---------- Saiten (Karplus-Strong) ---------- */
  const KEEP = 28;   // so viele Saiten bleiben im Vorrat (die zuletzt gebrauchten; eine Phrase braucht höchstens halb so viele)
  let store = {};
  function strings(ph) {   // je Ereignis die klingenden Saiten: [Tonhöhe, abgedämpft, lang]
    const out = [];
    ph.ev.forEach(function (e) {
      const mute = e.k === 'm' && ph.stem !== 'b', long = e.len * ph.sl > 1.1 || ph.stem === 'b' && e.len * ph.sl > 0.9;
      let m = ph.root + e.v;
      if (ph.tone === 'clean' && ph.stem !== 'b') { out.push([[m, 0, true]]); return; }
      if (ph.stem === 'b') { m -= 12; if (m < 28) m += 12; out.push([[m, 0, long]]); return; }
      out.push((e.k === 'n' ? [0, 12] : mute ? [0, 7] : [0, 7, 12]).map(function (d) { return [m + d, mute, long]; }));
    });
    return out;
  }
  function skey(rate, take, s) { return rate + '|' + take + '|' + s[0] + (s[1] ? 'm' : s[2] ? 'l' : 'k'); }
  I.needs = function (ph) {
    const jobs = [], seen = {};
    if (ph.stem !== 'gl' && ph.stem !== 'gr' && ph.stem !== 'b') return jobs;
    strings(ph).forEach(function (l) {
      l.forEach(function (s) { const k = skey(ph.rate, ph.stem, s); if (store[k]) { const h = store[k]; delete store[k]; store[k] = h; } else if (!seen[k]) { seen[k] = 1; jobs.push({ key: k, rate: ph.rate, take: ph.stem, s: s }); } });
    });
    return jobs;
  };
  const SLICE = 24000;
  let part = null;   // angefangene Saite: lange Töne entstehen in Portionen von SLICE Werten, je Aufruf eine
  I.pluck = function (j) {
    if (part && part.key === j.key) { part.run(); return; }
    const rate = j.rate, f = hz(j.s[0]), mute = j.s[1], bass = j.take === 'b';
    const n = Math.floor(rate * (mute ? 0.42 : j.s[2] ? 4.7 : 1.2)), d = new Float32Array(n), r = rnd(j.s[0] * 97 + (j.take === 'gr' ? 5003 : 11) + (mute ? 31 : 0));
    const damp = mute ? 0.42 : bass ? 0.3 : 0.16, g = Math.pow(10, -3 / (f * (mute ? 0.55 : bass ? 3.5 : 5.5)));
    const P = rate / f - damp, Ni = Math.floor(P - 0.2), fr = P - Ni, ap = (1 - fr) / (1 + fr);   // ganzzahlige Verzögerung + Allpass für den Rest: sauber gestimmt
    /* Anregung: Plektrum als Impulspaar im Abstand der Anschlagstelle, dazu etwas Rauschen */
    const ex = new Float32Array(Ni), pick = Math.max(2, Math.floor(Ni * (j.take === 'gr' ? 0.17 : bass ? 0.21 : 0.13)));
    ex[0] = 1; ex[pick] -= 1;
    for (let i = 0; i < Ni; i++) ex[i] += (r() * 2 - 1) * (mute ? 0.2 : 0.14);
    let lp = 0; const br = mute ? 0.5 : bass ? 0.16 : 0.72;
    for (let i = 0; i < Ni; i++) { lp += (ex[i] - lp) * br; ex[i] = lp; }
    let m0 = 0; for (let i = 0; i < Ni; i++) m0 += ex[i] / Ni;
    for (let i = 0; i < Ni; i++) ex[i] -= m0;
    let xp = 0, lq = 0, y = 0, at = 0;
    part = { key: j.key, run: function () {
      const to = Math.min(n, at + SLICE);
      for (let i = at; i < to; i++) {
        const x = i >= Ni ? d[i - Ni] : 0, l = (1 - damp) * x + damp * xp;
        y = ap * (l - y) + lq; xp = x; lq = l;
        d[i] = (i < Ni ? ex[i] : 0) + y * g;
      }
      at = to;
      if (at === n) { part = null; store[j.key] = { d: level(d, rate, mute), b: null }; const ks = Object.keys(store); if (ks.length > KEEP) delete store[ks[0]]; }
    } };
    part.run();
  };
  function level(d, rate, mute) {
    /* Gleichanteil weg, Lautheit des Anschlags angleichen: jede Saite steuert den Verstärker gleich stark aus */
    let dc = 0, e = 0; const w = Math.floor(rate * 0.1);
    for (let i = 0; i < w; i++) dc += d[i] / w;
    for (let i = 0; i < w; i++) e += (d[i] - dc) * (d[i] - dc) / w;
    const nrm = (mute ? 0.3 : 0.25) / Math.sqrt(e || 1);
    for (let i = 0; i < d.length; i++) d[i] *= nrm;
    return d;
  }
  I.clear = function () { store = {}; part = null; };

  /* ---------- Phrasen rechnen ---------- */
  function curve(k, bias) {   // Röhrenkennlinie: leicht unsymmetrisch, deshalb auch gerade Obertöne
    const c = new Float32Array(2049), z = Math.tanh(bias);
    for (let i = 0; i < 2049; i++) c[i] = (Math.tanh((i / 1024 - 1) * k + bias) - z) / (1 + z);
    return c;
  }
  const HARD = curve(7, 0.25), WARM = curve(3, 0.2);
  function chain(c, from, list, to) {   // Folge aus Filtern, Verstärkung (Zahl) und Kennlinien
    let a = from;
    list.forEach(function (d) {
      let n;
      if (typeof d === 'number') { n = c.createGain(); n.gain.value = d; }
      else if (d instanceof Float32Array) { n = c.createWaveShaper(); n.curve = d; n.oversample = '4x'; }
      else { n = c.createBiquadFilter(); n.type = d[0]; n.frequency.value = d[1]; n.Q.value = d[2]; if (d[3]) n.gain.value = d[3]; }
      a.connect(n); a = n;
    });
    a.connect(to);
  }
  function cab(right) {   // Box und Mikrofon; rechts eine Spur anders
    return [['highpass', right ? 88 : 80, 0.8], ['peaking', right ? 135 : 120, 1, 3.5], ['peaking', right ? 430 : 390, 0.9, -4.5], ['peaking', 1100, 0.8, 2],
      ['peaking', right ? 2500 : 2900, 0.9, 7.5], ['lowpass', right ? 5200 : 5600, 0.9], ['lowpass', 6500, 0.7]];
  }
  const RING = 2.6;   // clean: so lange klingt ein Ton höchstens weiter, auch über den nächsten und das Phrasenende hinaus
  I.tail = function (ph) { return ph.tone === 'clean' && ph.stem !== 'b' && ph.stem !== 'l' ? 1.4 : 0.06; };
  /* Zeit eines Sechzehntels; swing verschiebt jedes zweite nach hinten */
  function at(ph, s) { return (s + (s & 1 ? ph.swing || 0 : 0)) * ph.sl; }

  function string(c, ph, s) {
    const h = store[skey(ph.rate, ph.stem, s)];
    if (!h.b) { h.b = c.createBuffer(1, h.d.length, ph.rate); h.b.getChannelData(0).set(h.d); h.d = null; }
    return h.b;
  }
  function strung(c, ph, end) {   // Gitarre und Bass
    const clean = ph.tone === 'clean', bass = ph.stem === 'b', right = ph.stem === 'gr', pre = c.createGain(), post = c.createGain();
    const r = rnd((right ? 7 : 3) * 1009 + ph.ev.length * 13 + ph.ev.steps), list = strings(ph);
    ph.ev.forEach(function (e, i) {
      const t0 = at(ph, e.s) + (bass ? 0.001 : 0.001 + r() * (right ? 0.009 : 0.004)), t1 = Math.min(end, at(ph, e.s + e.len));
      const g = c.createGain(), v = (e.k === 'm' ? 0.8 : 0.95) * (e.s % 4 ? 0.88 : 1) * (0.94 + r() * 0.12);
      if (clean && !bass) {   // Finger statt Plektrum: Töne klingen ineinander
        const s = list[i][0], src = c.createBufferSource(), te = Math.min(t0 + RING, end + 1.3);
        src.buffer = string(c, ph, s); src.connect(g); g.connect(pre);
        g.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.004); g.gain.setTargetAtTime(0, t0 + 0.2, (te - t0) / 5); g.gain.linearRampToValueAtTime(0, te);
        src.start(t0); src.stop(te + 0.01); return;
      }
      g.gain.setValueAtTime(v, t0); g.gain.setValueAtTime(v, Math.max(t0 + 0.01, t1 - 0.012)); g.gain.linearRampToValueAtTime(0, Math.max(t0 + 0.015, t1 - 0.001));
      g.connect(pre);
      list[i].forEach(function (s, j) {
        const src = c.createBufferSource();
        src.buffer = string(c, ph, s);
        if (e.k === 'V') { src.playbackRate.setValueAtTime(1, t0 + (t1 - t0) * 0.3); src.playbackRate.exponentialRampToValueAtTime(0.4, t1); }
        else if (!bass) src.playbackRate.value = 1 + (r() - 0.5) * 0.0035;
        src.connect(g); src.start(t0 + j * (e.k === 'm' ? 0.002 : 0.005)); src.stop(t1 + 0.02);
      });
    });
    const z = end + I.tail(ph) - 0.06;
    post.gain.setValueAtTime(1, 0); post.gain.setValueAtTime(1, z); post.gain.linearRampToValueAtTime(0, z + 0.045);
    post.connect(c.destination);
    if (bass) {   // tiefer Anteil sauber, darüber angezerrt: der verzerrte Teil ist auf kleinen Lautsprechern hörbar
      chain(c, pre, [['lowpass', 260, 0.7], 1.5], post);
      if (!clean) chain(c, pre, [['highpass', 180, 0.7], 1.6, WARM, ['peaking', 850, 0.8, 4], ['lowpass', 2300, 0.8], ['highpass', 120, 0.7], 0.45], post);
    } else if (clean) chain(c, pre, [['highpass', 95, 0.7], ['peaking', 320, 0.8, -3], ['peaking', right ? 2200 : 1800, 0.8, 4], ['lowpass', 4200, 0.7], 0.9], post);
    else if (ph.tone === 'crunch') chain(c, pre, [['highpass', 140, 0.7], ['peaking', 900, 0.7, 4], 0.75, WARM].concat(cab(right), [0.62]), post);
    else chain(c, pre, [['highpass', 125, 0.75], ['peaking', 820, 0.6, 7], 1.5, HARD, ['highpass', 70, 0.7], ['lowpass', 6500, 0.7], 0.55, WARM].concat(cab(right), [0.42]), post);
  }

  const SCALE = [0, 2, 3, 5, 7, 8, 10];
  function third(v, scale) {   // zweite Leadstimme: eine Terz höher in der Tonleiter
    const o = Math.floor(v / 12), i = scale.indexOf(v - o * 12);
    return i < 0 ? v + 3 : scale[(i + 2) % 7] + 12 * (o + (i + 2 >= 7 ? 1 : 0));
  }
  function lead(c, ph, end) {
    const soft = ph.tone === 'crunch' || ph.tone === 'clean', out = c.createGain();
    out.connect(c.destination);
    (ph.harm ? [0, 1] : [0]).forEach(function (v) {
      const env = c.createGain(), vib = c.createGain(), lfo = c.createOscillator(), os = [];
      env.gain.setValueAtTime(0, 0); vib.gain.setValueAtTime(0, 0);
      lfo.frequency.value = v ? 5.3 : 5.8; lfo.connect(vib); lfo.start(0); lfo.stop(end + 0.1);
      [[-5, 0.5], [6, 0.42]].forEach(function (d) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sawtooth'; o.detune.value = d[0]; g.gain.value = d[1]; vib.connect(o.detune);
        o.connect(g); g.connect(env); o.start(0); o.stop(end + 0.1); os.push(o);
      });
      let last = 0, busy = -1;
      ph.ev.forEach(function (e) {
        const t0 = at(ph, e.s) + 0.002 + v * 0.006, t1 = Math.min(end, at(ph, e.s + e.len)), f = hz(ph.root + 24 + (v ? third(e.v, ph.scale || SCALE) : e.v)), G = env.gain;
        os.forEach(function (o) {
          const F = o.frequency;
          if (e.k === '^') { F.setValueAtTime(f * 0.891, t0); F.setValueAtTime(f * 0.891, t0 + 0.04); F.exponentialRampToValueAtTime(f, t0 + 0.15); }
          else if (e.k === '>' && last) { F.setValueAtTime(last, t0); F.exponentialRampToValueAtTime(f, t0 + 0.06); }
          else F.setValueAtTime(f, t0);
        });
        last = f;
        const legato = busy === e.s;
        if (legato) { G.setValueAtTime(0.75, t0 - 0.002); if (e.k !== '>') G.linearRampToValueAtTime(0.35, t0 + 0.002); } else G.setValueAtTime(0, t0 - 0.002);
        G.linearRampToValueAtTime(1, t0 + 0.01); G.linearRampToValueAtTime(0.75, t0 + Math.max(0.02, Math.min(0.12, (t1 - t0) * 0.6)));
        G.setValueAtTime(0.75, Math.max(t0 + 0.03, t1 - 0.004));
        busy = e.s + e.len;
        if (!ph.ev.some(function (x) { return x.s === busy; }) || busy >= ph.ev.steps) G.linearRampToValueAtTime(0, t1 + 0.04);
        if (e.vib !== undefined) { const tv = at(ph, e.vib); vib.gain.setValueAtTime(0, tv - 0.01); vib.gain.linearRampToValueAtTime(30, tv + 0.2); vib.gain.setValueAtTime(30, Math.max(tv + 0.21, t1 - 0.01)); vib.gain.linearRampToValueAtTime(0, Math.max(tv + 0.22, t1)); }
      });
      chain(c, env, [['highpass', 220, 0.7], soft ? 0.35 : 0.8, WARM, ['highpass', 160, 0.7], ['peaking', 1250, 0.8, 4], ['peaking', 480, 0.9, -3], ['lowpass', soft ? 2600 : 4300, 0.9], ['lowpass', 5200, 0.7], ph.harm ? 0.3 : 0.4], out);
    });
  }
  function arp(c, ph, end) {   // Synthesizer-Figur
    const f = c.createBiquadFilter(), out = c.createGain();
    f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(900, 0); f.frequency.linearRampToValueAtTime(3200, end * 0.6); f.frequency.linearRampToValueAtTime(1300, end);
    out.gain.value = 0.3; f.connect(out); out.connect(c.destination);
    ph.ev.forEach(function (e) {
      const t = at(ph, e.s) + 0.001, L = Math.min(e.len * ph.sl * 0.95, end - t), o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), q = hz(ph.root + 12 + e.v);
      o.type = 'sawtooth'; o.frequency.value = q; o2.type = 'square'; o2.frequency.value = q * 1.004;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.003); g.gain.exponentialRampToValueAtTime(0.06, t + L * 0.92); g.gain.linearRampToValueAtTime(0, t + L);
      [o, o2].forEach(function (x) { x.connect(g); x.start(t); x.stop(t + L + 0.01); });
      g.connect(f);
    });
  }
  function pad(c, ph, end) {   // Fläche: je Ton zwei verstimmte Sägezähne hinter einem Tiefpass
    const f = c.createBiquadFilter(), out = c.createGain();
    f.type = 'lowpass'; f.Q.value = 0.8; f.frequency.value = ph.tone === 'clean' ? 1100 : ph.tone === 'crunch' ? 1500 : 2300; out.gain.value = 0.14;
    f.connect(out); out.connect(c.destination);
    ph.ev.forEach(function (e) {
      const t = at(ph, e.s), t1 = Math.min(end, t + e.len * ph.sl), g = c.createGain(), a = Math.min(ph.tone === 'clean' ? 0.7 : 0.09, (t1 - t) * 0.3);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + a); g.gain.setValueAtTime(1, Math.max(t + a, t1 - 0.05)); g.gain.linearRampToValueAtTime(0, t1 + 0.03);
      g.connect(f);
      e.vs.forEach(function (n, i) { [-7, 8].forEach(function (dt) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(ph.root + 12 + n); o.detune.value = dt + i; o.connect(g); o.start(t); o.stop(t1 + 0.04); }); });
    });
  }
  I.render = function (ph) {
    const end = ph.ev.steps * ph.sl, c = new OC(1, Math.ceil((end + I.tail(ph)) * ph.rate), ph.rate);
    (ph.stem === 'l' ? lead : ph.stem === 'a' ? arp : ph.stem === 'p' ? pad : strung)(c, ph, end);
    return new Promise(function (ok, no) {
      c.oncomplete = function (ev) { ok(ev.renderedBuffer); };
      const p = c.startRendering();
      if (p && p.catch) p.catch(no);
    });
  };
})();
