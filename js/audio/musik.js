/* Musikspieler (SP.music). Rechnet die Phrasen eines Stücks vorab in kleine Puffer und spielt sie taktgenau ab;
   js/audio.js ist der einzige Aufrufer. Instrumente: instrumente.js, Noten: stuecke.js.
     make(ctx, ziel)   Spieler für einen AudioContext:
       tick()          etwa alle 60 ms: Vorrat rechnen, die nächsten Schläge einplanen
       want(id, sanft, boss)  gewünschtes Stück oder null; sanft = Menü oder Station (eine Fanfare darf dann zu Ende spielen). Wechsel auf dem
                       nächsten Schlag, zum Boss auf dem nächsten Takt mit einem Takt Spannung und einem Einschlag
       coda()          der nächste Wechsel auf „kein Stück“ endet mit einem Schlussakkord statt mit Ausblenden
       jingle(id)      Fanfare einmal spielen, danach weiter mit want; false, wenn sie noch nicht gerechnet ist
       level(n)        Stufe, gilt ab dem nächsten Takt; hinauf mit einem kurzen Fill davor
                       Mission: −1 Station, 0 Bass, Fläche und wenig Schlagzeug, 1 dazu gedämpfte Gitarren, 2 volle Riffs und Lead,
                       3 harte Riffs und Doppelbassdrum. Bossstück: 0–2 je Phase härter, 3 letztes Viertel (Blastbeat, schneller und höher)
       hold(an)        Pause: sofort still; danach geht es am Anfang des angebrochenen Takts weiter
       stats()
     song(ctx, ziel, id, angaben)   ganzes Stück oder eine Folge von Stufen in einen (Offline-)Kontext legen, alles vorher gerechnet (Prüfung, Vorhördateien)
     load(id, rate)    alles für ein Stück rechnen, Versprechen
   Speicher: über LIMIT Bytes fliegt das am längsten nicht gespielte Stück hinaus. Das laufende Stück, der Boss und die Fanfaren bleiben immer
   und können zusammen etwas darüber liegen (gemessen bis 41 MB). */
(function () {
  'use strict';
  const SP = window.SP = window.SP || {};
  const M = SP.music = {}, I = SP.instr, B = SP.songs;
  const LIMIT = 36e6, AHEAD = 0.35, GAP = 12;
  /* Mischung der Spuren */
  const MIX = { gl: 0.42, gr: 0.42, b: 0.48, l: 1.1, a: 0.8, p: 0.42, d: 0.68 }, SUM = 0.42;
  const HIT = { k: 0.8, s: 0.9, h: 0.62, o: 0.5, r: 0.6, c: 0.72, 1: 0.75, 2: 0.8, 3: 0.85, u: 0.8, z: 1.15 }, TOM = { 1: 1.45, 2: 1.12, 3: 0.84 };
  /* Pegel und Filter der Stufen (Index = Stufe + 1): v ganzes Stück, g Gitarren, lp Tiefpass der Gitarren, d Schlagzeug */
  const LEV = { v: [0.85, 1.08, 0.98, 0.94, 1.04], g: [0, 0, 0.6, 1, 1.08], lp: [900, 900, 1900, 16000, 16000], d: [0.6, 0.8, 0.9, 1, 1.05] };
  const LEVB = { v: [1, 0.94, 0.97, 0.98, 0.99], g: [1, 1, 1, 1.06, 1.1], lp: [16000, 16000, 16000, 16000, 16000], d: [1, 1, 1, 1.05, 1.1] };
  const LV = { X: 1, x: 0.78, i: 0.32 }, TENSE = 16;
  M.ok = !!(I && I.ok && window.Promise);

  /* ---------- Vorrat ---------- */
  let kit = {}, drum = null, kitRate = 0, bufs = {}, plans = {}, used = [], jobs = [], busy = false, cpu = 0, renderMs = 0, longest = 0, phrases = 0; const slow = {};
  const now = function () { return performance.now(); };

  /* Stück einmal auflösen: je Takt die klingenden Phrasen (mit Versatz) und das Schlagzeug */
  function plan(id) {
    if (plans[id]) return plans[id];
    const s = B.list[id], P = { id: id, s: s, sl: 15 / s.bpm, bars: [], order: [], secs: [] }, seen = {};
    s.sec.forEach(function (c, si) {
      const at = P.bars.length;
      P.secs.push(at);
      for (let i = 0; i < c.bars; i++) P.bars.push({ si: si, i: i, sec: c, ph: [] });
      /* when: 'g' normale, 'x' harte Gitarren, 'q' nur ruhige Stufen */
      function lay(stem, list, once, only, when) {
        for (let b = 0, n = 0; list && list.length && b < c.bars && (!once || n < list.length); n++) {
          const text = list[n % list.length], key = [stem, stem === 'l' && c.h ? 'h' : '', text].join('|');
          let ph = seen[key];
          if (!ph) {
            const ev = I.parse(text);
            ph = seen[key] = { id: id, key: key, stem: stem, ev: ev, root: s.root, sl: P.sl, swing: s.swing || 0, tone: s.tone, harm: c.h && stem === 'l', scale: c.scale || s.scale, n: Math.max(1, Math.round(ev.steps / 16)), late: 1e9 };
            if (ev.steps % 16) throw new Error('Phrase ohne ganze Takte (' + ev.steps + '): ' + id + ' ' + text);
          }
          if (ph.ev.length && !(only && b < only)) {
            if (P.order.indexOf(ph) < 0) P.order.push(ph);
            for (let k = 0; k < ph.n && b + k < c.bars; k++) P.bars[at + b + k].ph.push([ph, k, when || '']);
            /* Vorrang beim Rechnen: erst was die ruhige Stufe braucht, die Gitarren kommen dazu, die harten zuletzt */
            ph.late = Math.min(ph.late, at + b + (s.calm || s.once || s.heat ? 0 : when === 'x' ? 12 : 'bpa'.indexOf(stem) < 0 ? 4 : 0));
            ph.must = ph.must || when !== 'x' && at + b < 8 && (s.calm || s.once || s.heat || 'bpa'.indexOf(stem) >= 0);
          }
          b += ph.n;
        }
      }
      const right = s.calm ? c.g2 : c.g2 || c.g;
      lay('gl', c.g, false, 0, c.x ? 'g' : ''); lay('gr', right, false, c.solo, c.x ? 'g' : ''); lay('gl', c.x, false, 0, 'x'); lay('gr', c.x, false, 0, 'x');
      lay('b', c.b || c.g, false, c.b ? 0 : c.solo); lay('p', c.p); lay('l', c.l, true); lay('a', c.a); lay('p', c.p ? null : c.q, false, 0, 'q'); lay('a', c.a ? null : c.qa, false, 0, 'q');
    });
    /* gerechnet wird in der Reihenfolge des Erklingens */
    P.order.sort(function (a, b) { return a.late - b.late; });
    return plans[id] = P;
  }
  M.plan = plan;
  function rateFor(ph, rate) { return ph.stem === 'b' || ph.stem === 'p' || ph.stem === 'a' || ph.tone === 'clean' ? Math.round(rate / 4) : ph.stem === 'l' ? Math.round(rate / 3) : Math.round(rate / 2); }
  function setRate(rate) { if (kitRate !== rate) { kitRate = rate; kit = {}; drum = null; bufs = {}; jobs = []; I.clear(); } }
  function bytes(id) { let n = 0; const b = bufs[id]; for (const k in b) n += b[k].length * 4; return n; }
  function total() { let n = 0; for (const id in bufs) n += bytes(id); for (const k in kit) n += kit[k].length * 4; return n; }
  M.bytes = bytes; M.total = total;
  function touch(id) {
    used = used.filter(function (x) { return x !== id; }); used.push(id);
    trim();
  }
  function trim() {   // das laufende und das gewünschte Stück, das Bossthema und die Fanfaren bleiben
    for (let i = 0; i < used.length - 1 && total() > LIMIT; i++) { const x = used[i]; if (x !== keep && !B.list[x].heat && !B.list[x].once) delete bufs[x]; }
  }
  let keep = '';   // zuletzt gewünschtes Stück
  /* Alles fehlende eines Stücks vormerken; urgent stellt es vor den Rest */
  function need(id, urgent) {
    const P = plan(id), have = bufs[id] || (bufs[id] = {}), list = P.order.filter(function (ph) { return !have[ph.key] && jobs.indexOf(ph) < 0; });
    if (urgent) { keep = id; const mine = jobs.filter(function (j) { return j.id === id; }); if (mine.length && jobs[0].id !== id) jobs = mine.concat(jobs.filter(function (j) { return j.id !== id; })); jobs = list.concat(jobs); }
    else jobs = jobs.concat(list);
  }
  /* Spielbar, sobald die ersten acht Takte liegen; der Rest wird schneller fertig, als er gebraucht wird. */
  function ready(id) {
    const P = plan(id), have = bufs[id];
    return !!have && P.order.every(function (ph) { return !ph.must || have[ph.key]; }) && I.DRUMS.every(function (n) { return kit[n]; });
  }
  function complete(id) { const P = plan(id), have = bufs[id]; return !!have && P.order.every(function (ph) { return have[ph.key]; }); }

  /* Ein Arbeitsschritt: eine Trommel, eine Saite oder eine Phrase; danach Luft für das Spiel. */
  function step(ctx, done) {
    if (busy) return;
    const t0 = now(), miss = I.DRUMS.filter(function (n) { return !kit[n]; })[0];
    const end = function (n) { const d = now() - t0; cpu += d; slow[n] = Math.max(slow[n] || 0, Math.round(d * 10) / 10); if (d > longest) longest = d; };
    if (miss) {
      if (!drum || drum.n !== miss) drum = { n: miss, g: I.drum(miss, ctx.sampleRate) };
      const v = drum.g.next();
      if (v.done) { const d = v.value, b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.getChannelData(0).set(d); kit[miss] = b; drum = null; }
      end('Trommel ' + miss); done(); return;
    }
    const ph = jobs[0];
    if (!ph) return;
    if (!bufs[ph.id]) { jobs.shift(); done(); return; }   // Stück inzwischen verworfen
    ph.rate = rateFor(ph, ctx.sampleRate);
    const s = I.needs(ph)[0];
    if (s) { I.pluck(s); end('Saite'); done(); return; }
    jobs.shift(); busy = true;
    const have = bufs[ph.id], r = I.render(ph);
    end('Phrase');
    r.then(function (b) { have[ph.key] = b; trim(); busy = false; phrases++; renderMs += now() - t0; if (!jobs.length || jobs[0].id !== ph.id) I.clear(); done(); },
      function () { busy = false; done(); });   // misslingt eine Phrase, fehlt nur diese Stimme
  }
  M.load = function (id, ctx) {
    setRate(ctx.sampleRate); need(id, true); touch(id);
    return new Promise(function (ok) { (function go() { if (complete(id) && I.DRUMS.every(function (n) { return kit[n]; })) ok(); else if (busy) setTimeout(go, 1); else step(ctx, go); })(); });
  };

  /* ---------- Abspielen ---------- */
  /* Ein Deck trägt genau ein Stück: Spuren mit fester Lage im Raum, Pingpong-Echo für den Lead, gemeinsamer Ausgang zum Wegblenden */
  function deck(ctx, out, P) {
    const d = { P: P, g: ctx.createGain(), src: [] }, sum = ctx.createGain();
    function bus(vol, pan, to) {
      const g = ctx.createGain(); g.gain.value = vol;
      if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(to || d.g); } else g.connect(to || d.g);
      return g;
    }
    const calm = !!P.s.calm;
    ['gl', 'gr'].forEach(function (k, i) {   // Gitarren über einen Tiefpass: in der ersten Stufe klingen sie wie hinter einer Wand
      const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.Q.value = 0.6; f.frequency.value = 16000;
      f.connect(g); g.connect(bus(MIX[k] * (calm ? 1.7 : 1), (calm ? i ? 0.55 : -0.2 : i ? 0.8 : -0.8))); d[k] = f; d[k + 'G'] = g;
    }); d.b = bus(MIX.b); d.l = bus(MIX.l, 0.08); d.a = bus(MIX.a, -0.3); d.p = bus(MIX.p);
    d.dr = ctx.createGain(); d.dr.connect(d.g);
    d.k = d.s = d.z = bus(MIX.d, 0, d.dr); d.h = d.o = bus(MIX.d, 0.3, d.dr); d.r = bus(MIX.d, -0.35, d.dr); d.c = d.u = bus(MIX.d, -0.2, d.dr); d[1] = d.r; d[2] = d.k; d[3] = bus(MIX.d, 0.35, d.dr);
    const send = ctx.createGain(), e1 = ctx.createDelay(1), e2 = ctx.createDelay(1), lp = ctx.createBiquadFilter(), fb = ctx.createGain();
    send.gain.value = 0.34; e1.delayTime.value = e2.delayTime.value = P.sl * 3; lp.type = 'lowpass'; lp.frequency.value = 2600; fb.gain.value = 0.38;
    d.l.connect(send);
    if (calm) { d.glG.connect(send); d.grG.connect(send); send.gain.value = 0.5; fb.gain.value = 0.5; e1.delayTime.value = Math.min(0.99, P.sl * 3); e2.delayTime.value = Math.min(0.99, P.sl * 4); } send.connect(e1); e1.connect(bus(0.8, -0.6)); e1.connect(lp); lp.connect(e2); e2.connect(bus(0.7, 0.6)); e2.connect(fb); fb.connect(e1);
    sum.gain.value = SUM * (P.s.gain || 1); d.lv = ctx.createGain(); d.g.connect(d.lv); d.lv.connect(sum); sum.connect(out); d.sum = sum;
    return d;
  }
  function play(ctx, d, buf, to, t, vol, rate, off) {
    const s = ctx.createBufferSource(); s.buffer = buf;
    if (rate && rate !== 1) s.playbackRate.value = rate;
    if (vol === 1) s.connect(to); else { const g = ctx.createGain(); g.gain.value = vol; s.connect(g); g.connect(to); }
    s.start(t, off || 0);
    return s;
  }
  function ramp(p, to, t, dur) { p.setTargetAtTime(to, t, dur / 3); }
  /* Stufe auf die Spuren legen: hinauf hart auf die Eins, hinunter weich */
  function tune(d, L, t, first) {
    if (d.P.s.calm || d.P.s.once) return;
    const T = d.P.s.heat ? LEVB : LEV, k = L + 1, dur = first ? 0 : L > d.L ? 0.02 : 0.5;
    [[d.lv.gain, T.v[k]], [d.glG.gain, T.g[k]], [d.grG.gain, T.g[k]], [d.gl.frequency, T.lp[k]], [d.gr.frequency, T.lp[k]], [d.dr.gain, T.d[k]]].forEach(function (x) { if (dur) ramp(x[0], x[1], t, dur); else x[0].setValueAtTime(x[1], t); });
    d.L = L;
  }
  /* Welche Phrasen von Takt i in Stufe L klingen */
  function cast(P, i, L) {
    const s = P.s, l = P.bars[i].ph;
    if (s.calm || s.once) return l;
    const have = bufs[P.id] || {}, hard = L >= s.hard && l.every(function (x) { return x[2] !== 'x' || have[x[0].key]; });   // harte Gitarren noch nicht gerechnet: die normalen spielen weiter
    return l.filter(function (x) {
      const k = x[0].stem;
      if (x[2] === 'q') return !s.heat && L < 2;
      if (k === 'gl' || k === 'gr') return (s.heat || L > 0) && (x[2] === '' || (x[2] === 'x') === hard);
      return k === 'l' ? L >= (s.heat ? 1 : 2) : k === 'a' ? !s.heat || L > 0 : true;
    });
  }
  M.cast = cast;
  /* Takt i ab Zeit t: Neues starten, Laufendes, das nicht mehr dazugehört, ausblenden. Kommt eine Phrase erst in ihrer Mitte dazu,
     beginnt sie dort mit weichem Einsatz. sp = Tempofaktor (zugleich Tonhöhe), fresh = alles neu ansetzen. */
  function bar(ctx, d, i, t, L, sp, fresh) {
    const P = d.P, have = bufs[P.id] || {}, len = 16 * P.sl, list = cast(P, i, L);
    d.src = d.src.filter(function (x) { return x.end > t - 0.5; });
    d.src.forEach(function (x) {
      if (x.off || x.end < t + 0.05 || !fresh && list.some(function (y) { return y[0] === x.ph; })) return;
      x.off = true; x.g.gain.setValueAtTime(1, t); x.g.gain.linearRampToValueAtTime(0, t + 0.04); x.s.stop(t + 0.05);
    });
    list.forEach(function (x) {
      const ph = x[0], b = have[ph.key];
      if (!b || x[1] && d.src.some(function (y) { return y.ph === ph && !y.off && y.end > t + 0.05; })) return;
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = b; if (sp !== 1) s.playbackRate.value = sp;
      if (x[1]) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.012); }
      s.connect(g); g.connect(d[ph.stem]); s.start(t, x[1] * len);
      d.src.push({ s: s, g: g, ph: ph, end: t + (ph.n - x[1]) * len / sp });
    });
  }
  /* Muster des Takts: zweite Hälfte langer Abschnitte und jeder zweite Durchgang um eins versetzt */
  function pattern(c, i, pass) { return c.d[(i + (c.bars > 4 ? (i >> 2) + (pass & 1) : 0)) % c.d.length]; }
  function thin(D, L) {   // ruhige Stufen haben eigene Muster; in der ersten bleiben die Becken zu
    if (L > 1 || !D) return D;
    return D.thin || (D.thin = { k: D.k, s: D.s, h: D.h || D.r || D.o, 1: D[1], 2: D[2], 3: D[3] });
  }
  /* Schlagzeug eines Viertels. Der Fill hängt von Abschnitt und Durchgang ab: das Stück wiederholt sich nicht wörtlich. */
  function beat(ctx, d, i, q, t, lvl, pass, fill, sp) {
    const P = d.P, B0 = P.bars[i], c = B0.sec, last = B0.i === c.bars - 1, pool = B.pool;
    let f = null;
    const heat = P.s.heat, plain = P.s.calm || P.s.once;
    if (fill) f = B.fills[fill];
    else if (!plain && !heat && lvl < 1) f = last && c.f && lvl === 0 ? B.fills.klein : null;
    else if (last && c.f) f = B.fills[pass ? pool[(pool.indexOf(c.f) + 1 + pass + B0.si) % pool.length] : c.f];
    else if (B0.i % 4 === 3 && c.bars > 4 && c.f) f = B.fills[(pass + B0.si) & 1 ? 'kurz' : 'klein'];
    let base = B.drums[pattern(c, B0.i, pass)] || {};
    if (!plain) base = heat ? lvl > 2 ? B.drums.blast : base : lvl < 0 ? B.drums.station : lvl < 1 ? B.drums[B0.i % 4 === 3 ? 'ruhe2' : 'ruhe'] : thin(base, lvl);
    const sl = P.sl / (sp || 1), r = I.rnd(i * 64 + q * 7 + pass * 4099);
    for (let j = q * 4; j < q * 4 + 4; j++) {
      const D = f && j >= f.from ? f : base, tt = t + (j - q * 4 + (j & 1 ? P.s.swing || 0 : 0)) * sl;
      const hit = function (n, v) { play(ctx, d, kit[n < 4 ? 't' : n], d[n], tt + r() * 0.003, v * HIT[n] * (0.93 + r() * 0.12), (TOM[n] || 1) * (0.985 + r() * 0.03)); };
      for (const n in D) { if (n === 'from' || n === 'thin' || !D[n]) continue; const v = LV[D[n].charAt(j)]; if (v) hit(n, v); }
      if (!j && B0.i === 0 && !P.s.calm && lvl > 0 && !(D.c && LV[D.c.charAt(0)]) && base !== B.drums.zaehl) hit('c', 1);   // Crash zum Abschnittsbeginn
      if (D !== base || plain) continue;
      if (!heat && lvl > 2 || heat && lvl === 2) {   // volle Stufe: Doppelbassdrum, offene Becken auf den Vierteln
        if (!(base.k && LV[base.k.charAt(j)])) hit('k', j & 1 ? 0.62 : 0.75);
        if (!(j & 3) && !(base.c && LV[base.c.charAt(j)])) hit(j ? 'o' : 'c', j ? 0.9 : B0.i & 1 ? 0.5 : 0.8);
      } else if (!heat && lvl === 2 && j & 1 && !(base.h && LV[base.h.charAt(j)])) hit('h', 0.45);
    }
  }
  /* Auftritt des Bosses: das Missionsstück reißt ab, ein Takt Spannung (Anlauf, zwei tiefe Schläge, Stille), dann der Einschlag bei t + Rückgabe */
  function entrance(ctx, d, t) {
    const L = TENSE * d.P.sl, hit = function (n, at, v, rate) { play(ctx, d, kit[n < 4 ? 't' : n], d[n], at, v * HIT[n], rate || 1); };
    hit('3', t, 0.9, 0.62); hit('3', t + L * 0.5, 0.7, 0.62); hit('u', t + 0.02, 1);
    hit('z', t + L, 1); hit('c', t + L, 1.2);
    return L;
  }
  /* Schlussakkord: großer Schlag, dann ausklingen */
  function finale(ctx, d, t) {
    const P = d.P, have = bufs[P.id] || {};
    P.order.filter(function (ph) { return (ph.stem === 'gl' || ph.stem === 'gr') && ph.ev[0].k === 'P' && ph.ev[0].len >= 3 && ph.ev[0].s === 0; }).filter(function (ph, i, l) { return ph.ev[0].v === l[0].ev[0].v; }).slice(0, 2)
      .forEach(function (ph) { const b = have[ph.key]; if (b) { const s = play(ctx, d, b, d[ph.stem], t, 1); s.stop(t + ph.ev[0].len * P.sl); } });
    ['k', 'c', '3', 'z'].forEach(function (n) { play(ctx, d, kit[n < 4 ? 't' : n], d[n], t, HIT[n], TOM[n] || 1); });
  }
  /* Fill vor dem Sprung hinauf: ein Schlag bei einer Stufe, zwei bei mehreren */
  function lift(P, from, to, q) { return P.s.calm || P.s.once || to <= from ? null : q === 3 ? 'kurz' : q === 2 && to - from > 1 ? 'halb' : null; }
  M.lift = lift;
  function speed(P, L) { return P.s.rush && L > 2 ? P.s.rush : 1; }
  function next(P, i) { return i + 1 < P.bars.length ? i + 1 : P.s.once ? -1 : P.secs[P.s.loop || 0]; }

  M.make = function (ctx, out) {
    let cur = null, wanted = null, jing = null, coda = false, held = false, lvl = 0, barLvl = 0, tm = 0, soft = true, old = [];
    const st = { bars: 0, late: 0, song: '', switches: 0, fills: 0, steps: '' };
    setRate(ctx.sampleRate);
    function drop(c, t, fade) {   // Deck wegnehmen: kurz ausblenden, Quellen beenden, später abhängen
      const G = c.d.g.gain;
      try { G.cancelScheduledValues(t); G.setValueAtTime(c.vol === undefined ? 1 : c.vol, t); G.linearRampToValueAtTime(0, t + fade); } catch (e) { G.value = 0; }
      c.d.src.forEach(function (x) { try { x.s.stop(t + fade + 0.01); } catch (e) { /* schon beendet */ } });
      old.push({ d: c.d, t: t + fade + 0.3 });
    }
    function start(id, t, at, tense) {
      const P = plan(id), d = deck(ctx, out, P);
      touch(id); st.song = id; st.switches++;
      const L = tense ? entrance(ctx, d, t) : 0;
      if (P.s.heat && !at) lvl = 0;   // der Boss beginnt in seiner ersten Stufe; level() hebt sie an
      cur = { id: id, d: d, P: P, i: at ? at.i : 0, q: 0, t: t + L, pass: at ? at.pass : 0, sp: 1, L: null };
      d.g.gain.setValueAtTime(0, Math.max(0, t - 0.005)); d.g.gain.linearRampToValueAtTime(1, t + 0.003);
    }
    function ending(t) { const d = deck(ctx, out, cur.P); drop(cur, t, 0.02); finale(ctx, d, t); old.push({ d: d, t: t + 3 }); cur = null; }
    function work() {   // läuft von selbst weiter, solange etwas zu rechnen ist
      if (tm || held || ctx.state !== 'running' || !wanted && !jobs.length) return;
      tm = setTimeout(function () { tm = 0; try { step(ctx, work); } catch (e) { busy = false; jobs.shift(); } }, GAP);
    }
    const A = {};
    let vor = null;   // Missionsstück, zu dem Boss und Fanfaren schon vorgemerkt sind
    A.want = function (id, gentle, boss) {
      const neu = id !== wanted; soft = !!gentle; wanted = id;
      if (neu) { vor = null; if (id) need(id, true); }
      if (id && !soft && !B.list[id].heat && vor !== id) { vor = id; need(boss || B.boss); need('sieg'); need('niederlage'); }   // Boss und Fanfaren im Hintergrund, lange bevor sie dran sind
      if (neu && soft) coda = false;
    };
    A.coda = function () { coda = true; };
    A.jingle = function (id) { if (held || !complete(id) || ctx.state !== 'running') return false; jing = id; return true; };
    A.level = function (n) { lvl = n; };
    A.hold = function (v) {
      if (held === v) return;
      held = v;
      if (v && cur) {   // Quellen beenden statt nur stumm schalten; der angebrochene Takt wird gemerkt
        const at = { id: cur.id, i: cur.shown === undefined ? cur.i : cur.shown, pass: cur.pass };
        drop(cur, ctx.currentTime, 0.04); cur = { held: at };
      }
      if (!v && cur && cur.held) { const h = cur.held; cur = null; if (h.id === wanted && bufs[h.id]) start(h.id, ctx.currentTime + 0.08, h); }
    };
    A.tick = function () {
      const t = ctx.currentTime;
      old = old.filter(function (o) { if (o.t > t) return true; try { o.d.sum.disconnect(); o.d.l.disconnect(); } catch (e) { /* schon getrennt */ } return false; });
      if (held) return;
      work();
      if (!cur) {
        const id = jing || wanted;
        if (id && (jing || ready(id))) { start(id, t + 0.06); jing = null; }
        else return;
      }
      if (cur.t < t - 0.03) { st.late++; cur.t = t + 0.03; }   // nach einem Aussetzer nicht nachholen
      let guard = 0;
      while (cur && cur.t < t + AHEAD && guard++ < 8) {
        const goal = jing || wanted, P = cur.P;
        if (goal !== cur.id && !(P.s.once && soft)) {   // Wechsel; eine Fanfare darf zu Ende spielen
          if (!goal) { if (coda) { coda = false; ending(cur.t); } else { drop(cur, cur.t, 0.5); cur = null; } break; }
          if (goal && !jing && B.list[goal].heat) {
            if (!cur.q && ready(goal)) { const T0 = cur.t; drop(cur, T0, 0.05); start(goal, T0, null, true); continue; }
          } else if (jing || ready(goal)) { const T0 = cur.t; drop(cur, T0, soft ? 0.5 : 0.06); start(goal, T0); jing = null; continue; }
          else if (soft) { drop(cur, cur.t, 0.4); cur = null; break; }   // Menüstück wird gerade neu gerechnet
        }
        const c = cur;
        if (!c.q) {
          const was = c.L; barLvl = c.L = P.s.calm || P.s.once ? 2 : lvl; c.shown = c.i; st.bars++;
          if (was !== c.L) { st.steps = (st.steps + c.L).slice(-24); if (was === null || c.L !== was) tune(c.d, c.L, c.t, was === null); }
          const sp = speed(P, c.L), jump = sp !== c.sp; c.sp = sp;
          bar(ctx, c.d, c.i, c.t, c.L, sp, jump);
          if (was !== null && c.L > was) play(ctx, c.d, kit.c, c.d.c, c.t, HIT.c);
        }
        const fill = lift(P, c.L, P.s.calm || P.s.once ? c.L : lvl, c.q); if (fill) st.fills++;
        beat(ctx, c.d, c.i, c.q, c.t, c.L, c.pass, fill, c.sp);
        c.t += 4 * P.sl / c.sp; c.q++;
        if (c.q > 3) { c.q = 0; const n = next(P, c.i); if (n < 0) { old.push({ d: c.d, t: c.t + 2 }); const T1 = c.t; cur = null; if (wanted && ready(wanted)) start(wanted, T1); } else { if (n <= c.i) c.pass++; c.i = n; } }
      }
    };
    A.stats = function () { return { song: st.song, bars: st.bars, late: st.late, switches: st.switches, level: barLvl, steps: st.steps, fills: st.fills, jobs: jobs.length, mb: Math.round(total() / 1e4) / 100, cpuMs: Math.round(cpu), renderMs: Math.round(renderMs), longestMs: Math.round(longest * 10) / 10, phrases: phrases, slow: slow, playing: cur && cur.d ? cur.i : -1, sources: cur && cur.d ? cur.d.src.length : 0 }; };
    return A;
  };

  /* Für Prüfung und Hörproben: Stück ab Takt from, bars Takte; levels = Stufe je Takt (sonst level für alle, sonst 2). tense = Auftritt
     davor, end = Schlussakkord danach. Liefert Taktzeiten mit Beschriftung. */
  M.song = function (ctx, out, id, opt) {
    const o = opt || {}, P = plan(id), d = o.d || deck(ctx, out, P), times = [], n = o.levels ? o.levels.length : o.bars || P.bars.length, fix = P.s.calm || P.s.once;
    let t = o.at || 0.05, i = o.from || 0, pass = 0, sp = 1, was = null;
    if (o.tense) { times.push([t, 'Spannung']); t += entrance(ctx, d, t); }
    if (o.only) ['gl', 'gr', 'b', 'l', 'a', 'p', 'k', 'h', 'r', 'c', 3].forEach(function (k) { if (o.only.indexOf(String(k)) < 0) (k === 'gl' || k === 'gr' ? d[k + 'G'] : d[k]).disconnect(); });
    for (let k = 0; k < n && i >= 0; k++) {
      const lv = function (z) { return fix ? 2 : o.levels ? o.levels[Math.min(z, n - 1)] : o.level === undefined ? 2 : o.level; }, L = lv(k), s2 = speed(P, L);
      times.push([t, o.levels ? 'Stufe ' + L : P.bars[i].sec.n]);
      if (L !== was) tune(d, L, t, was === null);
      bar(ctx, d, i, t, L, s2, s2 !== sp); sp = s2;
      if (was !== null && L > was) play(ctx, d, kit.c, d.c, t, HIT.c);
      was = L;
      for (let q = 0; q < 4; q++) beat(ctx, d, i, q, t + q * 4 * P.sl / sp, L, pass, lift(P, L, lv(k + 1), q), sp);
      t += 16 * P.sl / sp;
      const j = next(P, i); if (j >= 0 && j <= i) pass++; i = j;
    }
    if (o.end) { d.g.gain.setValueAtTime(1, t); d.g.gain.linearRampToValueAtTime(0, t + 0.02); finale(ctx, deck(ctx, out, P), t); times.push([t, 'Schluss']); t += 2.5; }
    times.end = t;
    return times;
  };
  /* Für den Selbsttest: Vorrat aus leeren Puffern, damit der Spieler ohne Rechnen läuft; ohne Angabe wieder leer */
  M.dummy = function (ids, buf) {
    bufs = {}; kit = {}; jobs = []; used = []; kitRate = 0; keep = '';
    if (!ids) return;
    kitRate = 48000; I.DRUMS.forEach(function (n) { kit[n] = buf; });
    ids.forEach(function (id) { const h = bufs[id] = {}; plan(id).order.forEach(function (ph) { h[ph.key] = buf; }); });
  };
  /* Kennung je Takt aus allem, was klingt; gleiche Folgen von Kennungen wären eine wörtliche Wiederholung (Prüfung) */
  M.marks = function (id) {
    return plan(id).bars.map(function (b) { const c = b.sec, f = b.i === c.bars - 1 ? c.f : b.i % 4 === 3 ? 'k' + (b.si & 1) : ''; return b.ph.map(function (x) { return x[0].key + x[1]; }).sort().join('#') + '/' + pattern(c, b.i, 0) + '/' + (f || '') + (b.i ? '' : '!'); });
  };
  M.length = function (id) { const P = plan(id); return P.bars.length * 16 * P.sl; };
  M.buffers = function (id) { return bufs[id] || {}; };
})();
