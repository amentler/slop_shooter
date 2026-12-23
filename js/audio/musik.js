/* Vektorglut – Musikspieler (SP.music). Rechnet die Phrasen eines Stücks vorab in kleine Puffer und spielt sie taktgenau ab;
   js/audio.js ist der einzige Aufrufer. Instrumente: instrumente.js, Noten: stuecke.js.
     make(ctx, ziel)   Spieler für einen AudioContext:
       tick()          etwa alle 60 ms: Vorrat rechnen, die nächsten Schläge einplanen
       want(id)        gewünschtes Stück oder null. Wechsel auf dem nächsten Schlag, zum Boss mit einem Trommelfill auf dem nächsten Takt
       coda()          der nächste Wechsel auf „kein Stück“ endet mit einem Schlussakkord statt mit Ausblenden
       jingle(id)      Fanfare einmal spielen, danach weiter mit want; false, wenn sie noch nicht gerechnet ist
       level(n)        Ebenen: 0 ruhig, 1 mit Synthesizer-Figur, 2 dazu Sechzehntel-Becken und Doppelschläge (ab dem nächsten Takt)
       hold(an)        Pause: sofort still; danach geht es am Anfang des angebrochenen Takts weiter
       stats()
     song(ctx, ziel, id, takte)   ganzes Stück in einen (Offline-)Kontext legen, alles vorher gerechnet (Prüfung, Vorhördateien)
     load(id, rate)    alles für ein Stück rechnen, Versprechen
   Speicher: höchstens LIMIT Bytes, das am längsten nicht gespielte Stück fliegt zuerst hinaus. */
(function () {
  'use strict';
  const SP = window.SP = window.SP || {};
  const M = SP.music = {}, I = SP.instr, B = SP.songs;
  const LIMIT = 34e6, AHEAD = 0.35, GAP = 12;
  /* Mischung der Spuren */
  const MIX = { gl: 0.42, gr: 0.42, b: 0.48, l: 1.1, a: 0.8, p: 0.42, d: 0.68 }, SUM = 0.42;
  const HIT = { k: 0.8, s: 0.9, h: 0.62, o: 0.5, r: 0.6, c: 0.72, 1: 0.75, 2: 0.8, 3: 0.85 }, TOM = { 1: 1.45, 2: 1.12, 3: 0.84 };
  const LV = { X: 1, x: 0.78, i: 0.32 };
  M.ok = !!(I && I.ok && window.Promise);

  /* ---------- Vorrat ---------- */
  let kit = {}, kitRate = 0, bufs = {}, plans = {}, used = [], jobs = [], busy = false, cpu = 0, renderMs = 0, longest = 0, phrases = 0; const slow = {};
  const now = function () { return performance.now(); };

  /* Stück einmal auflösen: je Takt die klingenden Phrasen (mit Versatz) und das Schlagzeug */
  function plan(id) {
    if (plans[id]) return plans[id];
    const s = B.list[id], P = { id: id, s: s, sl: 15 / s.bpm, bars: [], order: [], secs: [] }, seen = {};
    s.sec.forEach(function (c, si) {
      const at = P.bars.length;
      P.secs.push(at);
      for (let i = 0; i < c.bars; i++) P.bars.push({ si: si, i: i, sec: c, ph: [] });
      function lay(stem, list, once, only) {
        for (let b = 0, n = 0; list && list.length && b < c.bars && (!once || n < list.length); n++) {
          const text = list[n % list.length], key = [stem, stem === 'l' && c.h ? 'h' : '', text].join('|');
          let ph = seen[key];
          if (!ph) {
            const ev = I.parse(text);
            ph = seen[key] = { id: id, key: key, stem: stem, ev: ev, root: s.root, sl: P.sl, swing: s.swing || 0, tone: s.tone, harm: c.h && stem === 'l', scale: c.scale || s.scale, n: Math.max(1, Math.round(ev.steps / 16)) };
            if (ev.steps % 16) throw new Error('Phrase ohne ganze Takte (' + ev.steps + '): ' + id + ' ' + text);
          }
          if (ph.ev.length && !(only && b < only)) {
            if (P.order.indexOf(ph) < 0) P.order.push(ph);
            for (let k = 0; k < ph.n && b + k < c.bars; k++) P.bars[at + b + k].ph.push([ph, k]);
          }
          b += ph.n;
        }
      }
      lay('gl', c.g); lay('gr', c.g, false, c.solo); lay('b', c.b || c.g, false, c.b ? 0 : c.solo); lay('p', c.p); lay('l', c.l, true); lay('a', c.a);
    });
    /* gerechnet wird in der Reihenfolge des Erklingens */
    P.order.forEach(function (ph) { ph.first = P.bars.findIndex(function (b) { return b.ph.some(function (x) { return x[0] === ph; }); }); });
    P.order.sort(function (a, b) { return a.first - b.first; });
    return plans[id] = P;
  }
  M.plan = plan;
  function rateFor(ph, rate) { return ph.stem === 'b' || ph.stem === 'p' || ph.stem === 'a' ? Math.round(rate / 4) : Math.round(rate / 2); }
  function setRate(rate) { if (kitRate !== rate) { kitRate = rate; kit = {}; bufs = {}; jobs = []; I.clear(); } }
  function bytes(id) { let n = 0; const b = bufs[id]; for (const k in b) n += b[k].length * 4; return n; }
  function total() { let n = 0; for (const id in bufs) n += bytes(id); for (const k in kit) n += kit[k].length * 4; return n; }
  M.bytes = bytes; M.total = total;
  function touch(id) {
    used = used.filter(function (x) { return x !== id; }); used.push(id);
    trim();
  }
  function trim() {   // das laufende und das gewünschte Stück, das Bossthema und die Fanfaren bleiben
    for (let i = 0; i < used.length - 1 && total() > LIMIT; i++) { const x = used[i]; if (x !== keep && x !== 'kernschmelze' && !B.list[x].once) delete bufs[x]; }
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
    return !!have && P.order.every(function (ph) { return ph.first >= 8 || have[ph.key]; }) && I.DRUMS.every(function (n) { return kit[n]; });
  }
  function complete(id) { const P = plan(id), have = bufs[id]; return !!have && P.order.every(function (ph) { return have[ph.key]; }); }

  /* Ein Arbeitsschritt: eine Trommel, eine Saite oder eine Phrase; danach Luft für das Spiel. */
  function step(ctx, done) {
    if (busy) return;
    const t0 = now(), miss = I.DRUMS.filter(function (n) { return !kit[n]; })[0];
    const end = function (n) { const d = now() - t0; cpu += d; slow[n] = Math.max(slow[n] || 0, Math.round(d * 10) / 10); if (d > longest) longest = d; };
    if (miss) {
      const d = I.drum(miss, ctx.sampleRate), b = ctx.createBuffer(1, d.length, ctx.sampleRate);
      b.getChannelData(0).set(d); kit[miss] = b; end('Trommel ' + miss); done(); return;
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
    d.gl = bus(MIX.gl, -0.8); d.gr = bus(MIX.gr, 0.8); d.b = bus(MIX.b); d.l = bus(MIX.l, 0.08); d.a = bus(MIX.a, -0.3); d.p = bus(MIX.p);
    d.k = d.s = bus(MIX.d); d.h = d.o = bus(MIX.d, 0.3); d.r = bus(MIX.d, -0.35); d.c = bus(MIX.d, -0.2); d[1] = bus(MIX.d, -0.35); d[2] = d.k; d[3] = bus(MIX.d, 0.35);
    const send = ctx.createGain(), e1 = ctx.createDelay(1), e2 = ctx.createDelay(1), lp = ctx.createBiquadFilter(), fb = ctx.createGain();
    send.gain.value = 0.34; e1.delayTime.value = e2.delayTime.value = P.sl * 3; lp.type = 'lowpass'; lp.frequency.value = 2600; fb.gain.value = 0.38;
    d.l.connect(send); send.connect(e1); e1.connect(bus(0.8, -0.6)); e1.connect(lp); lp.connect(e2); e2.connect(bus(0.7, 0.6)); e2.connect(fb); fb.connect(e1);
    sum.gain.value = SUM * (P.s.gain || 1); d.g.connect(sum); sum.connect(out); d.sum = sum;
    return d;
  }
  function play(ctx, d, buf, to, t, vol, rate, off) {
    const s = ctx.createBufferSource(); s.buffer = buf;
    if (rate && rate !== 1) s.playbackRate.value = rate;
    if (vol === 1) s.connect(to); else { const g = ctx.createGain(); g.gain.value = vol; s.connect(g); g.connect(to); }
    s.start(t, off || 0);
    return s;
  }
  /* Alle Phrasen, die in Takt i beginnen (all: auch schon laufende, mit Versatz) */
  function bar(ctx, d, i, t, all, lvl) {
    const P = d.P, have = bufs[P.id] || {}, end = t + 16 * P.sl;
    d.src = d.src.filter(function (x) { return x.end > t - 0.5; });
    P.bars[i].ph.forEach(function (x) {
      const ph = x[0], b = have[ph.key];
      if (!b || x[1] && !all || ph.stem === 'a' && !lvl) return;
      const off = x[1] * 16 * P.sl;
      const s = play(ctx, d, b, d[ph.stem], t, 1, 1, off);
      d.src.push({ s: s, end: end + (ph.n - 1) * 16 * P.sl });
    });
  }
  /* Muster des Takts: zweite Hälfte langer Abschnitte und jeder zweite Durchgang um eins versetzt */
  function pattern(c, i, pass) { return c.d[(i + (c.bars > 4 ? (i >> 2) + (pass & 1) : 0)) % c.d.length]; }
  /* Schlagzeug eines Viertels. Der Fill hängt von Abschnitt und Durchgang ab: das Stück wiederholt sich nicht wörtlich. */
  function beat(ctx, d, i, q, t, lvl, pass, fill) {
    const P = d.P, B0 = P.bars[i], c = B0.sec, last = B0.i === c.bars - 1, pool = B.pool;
    let f = null;
    if (fill) f = B.fills[fill];
    else if (last && c.f) f = B.fills[pass ? pool[(pool.indexOf(c.f) + 1 + pass + B0.si) % pool.length] : c.f];
    else if (B0.i % 4 === 3 && c.bars > 4 && c.f) f = B.fills[(pass + B0.si) & 1 ? 'kurz' : 'klein'];
    const base = B.drums[pattern(c, B0.i, pass)] || {}, sl = P.sl, r = I.rnd(i * 64 + q * 7 + pass * 4099);
    for (let j = q * 4; j < q * 4 + 4; j++) {
      const D = f && j >= f.from ? f : base, tt = t + (j - q * 4 + (j & 1 ? P.s.swing || 0 : 0)) * sl;
      const hit = function (n, v) { play(ctx, d, kit[n < 4 ? 't' : n], d[n], tt + r() * 0.003, v * HIT[n] * (0.93 + r() * 0.12), (TOM[n] || 1) * (0.985 + r() * 0.03)); };
      for (const n in D) { if (n === 'from') continue; const v = LV[D[n].charAt(j)]; if (v) hit(n, v); }
      if (!j && B0.i === 0 && !P.s.swing && !(D.c && LV[D.c.charAt(0)]) && base !== B.drums.zaehl) hit('c', 1);   // Crash zum Abschnittsbeginn
      if (lvl > 1 && !P.s.swing && D === base) {   // dichte Welle: Becken in Sechzehnteln, Bassdrum verdoppelt
        if (j & 1 && !(base.h && LV[base.h.charAt(j)])) hit('h', 0.55);
        if (j % 4 === 3 && base.k && !LV[base.k.charAt(j)]) hit('k', 0.6);
        if (!j && B0.i % 2 === 0 && B0.i && !(base.c && LV[base.c.charAt(0)])) hit('c', 0.7);
      }
    }
  }
  function next(P, i) { return i + 1 < P.bars.length ? i + 1 : P.s.once ? -1 : P.secs[P.s.loop || 0]; }

  M.make = function (ctx, out) {
    let cur = null, wanted = null, jing = null, coda = false, held = false, lvl = 0, barLvl = 0, tm = 0, fillFor = null, old = [];
    const st = { bars: 0, late: 0, nodes: 0, song: '', switches: 0 };
    setRate(ctx.sampleRate);
    function drop(c, t, fade) {   // Deck wegnehmen: kurz ausblenden, Quellen beenden, später abhängen
      const G = c.d.g.gain;
      try { G.cancelScheduledValues(t); G.setValueAtTime(c.vol === undefined ? 1 : c.vol, t); G.linearRampToValueAtTime(0, t + fade); } catch (e) { G.value = 0; }
      c.d.src.forEach(function (x) { try { x.s.stop(t + fade + 0.01); } catch (e) { /* schon beendet */ } });
      old.push({ d: c.d, t: t + fade + 0.3 });
    }
    function start(id, t, at) {
      const P = plan(id), d = deck(ctx, out, P);
      touch(id); st.song = id; st.switches++;
      cur = { id: id, d: d, P: P, i: at ? at.i : 0, q: 0, t: t, pass: at ? at.pass : 0, all: true };
      d.g.gain.setValueAtTime(0, Math.max(0, t - 0.005)); d.g.gain.linearRampToValueAtTime(1, t + 0.003);
    }
    /* Schlussakkord: großer Schlag auf dem nächsten Viertel, dann ausklingen */
    function ending(t) {
      const c = cur, P = c.P, have = bufs[P.id] || {}, d = deck(ctx, out, P);
      drop(c, t, 0.02);
      P.order.filter(function (ph) { return (ph.stem === 'gl' || ph.stem === 'gr') && ph.ev[0].k === 'P' && ph.ev[0].len >= 3 && ph.ev[0].s === 0; }).filter(function (ph, i, l) { return ph.ev[0].v === l[0].ev[0].v; }).slice(0, 2)
        .forEach(function (ph) { const b = have[ph.key]; if (b) { const s = play(ctx, d, b, d[ph.stem], t, 1); s.stop(t + ph.ev[0].len * P.sl); } });
      ['k', 'c', '3'].forEach(function (n) { play(ctx, d, kit[n < 4 ? 't' : n], d[n], t, HIT[n], TOM[n] || 1); });
      old.push({ d: d, t: t + 3 }); cur = null;
    }
    function work() {   // läuft von selbst weiter, solange etwas zu rechnen ist
      if (tm || held || ctx.state !== 'running' || !wanted && !jobs.length) return;
      tm = setTimeout(function () { tm = 0; try { step(ctx, work); } catch (e) { busy = false; jobs.shift(); } }, GAP);
    }
    const A = {};
    A.want = function (id) {
      if (id === wanted) return;
      wanted = id;
      if (id) need(id, true);
      if (B.missions.indexOf(id) >= 0) { need('kernschmelze'); need('sieg'); need('niederlage'); }   // Boss und Fanfaren im Hintergrund, lange bevor sie dran sind
      if (id === 'leerlauf') coda = false;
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
        if (goal !== cur.id && !(P.s.once && goal === 'leerlauf')) {   // Wechsel; eine Fanfare darf zu Ende spielen
          if (!goal) { if (coda) { coda = false; ending(cur.t); } else { drop(cur, cur.t, 0.5); cur = null; } break; }
          if (goal === 'kernschmelze' && !jing) {
            if (ready(goal)) {
              if (fillFor === goal && !cur.q) { fillFor = null; const T0 = cur.t; drop(cur, T0, 0.03); start(goal, T0); continue; }
              if (!cur.q) { fillFor = goal; }
            }
          } else if (jing || ready(goal)) { const T0 = cur.t; drop(cur, T0, cur.P.s.swing ? 0.25 : 0.06); start(goal, T0); jing = null; continue; }
          else if (goal === 'leerlauf') { drop(cur, cur.t, 0.4); cur = null; break; }   // Menüstück wird gerade neu gerechnet
        } else fillFor = null;
        const c = cur, fill = fillFor ? 'lauf' : null;
        if (!c.q) {
          barLvl = lvl; c.shown = c.i; st.bars++;
          if (fill) {   // Fill zum Boss: nur Trommeln, die übrigen Spuren enden mit dem Takt
            ['gl', 'gr', 'b', 'l', 'a', 'p'].forEach(function (k) { const G = c.d[k].gain; G.setValueAtTime(MIX[k], c.t); G.linearRampToValueAtTime(0, c.t + 0.03); });
            c.d.src.forEach(function (x) { try { x.s.stop(c.t + 0.05); } catch (e) { /* schon beendet */ } });
          }
          else bar(ctx, c.d, c.i, c.t, c.all, P.s.swing || P.s.once ? 1 : barLvl);
          c.all = false;
        }
        beat(ctx, c.d, c.i, c.q, c.t, barLvl, c.pass, fill);
        c.t += 4 * P.sl; c.q++;
        if (c.q > 3) { c.q = 0; const n = next(P, c.i); if (n < 0) { old.push({ d: c.d, t: c.t + 2 }); const T1 = c.t; cur = null; if (wanted && ready(wanted)) start(wanted, T1); } else { if (n <= c.i) c.pass++; c.i = n; } }
      }
    };
    A.stats = function () { return { song: st.song, bars: st.bars, late: st.late, switches: st.switches, level: barLvl, jobs: jobs.length, mb: Math.round(total() / 1e4) / 100, cpuMs: Math.round(cpu), renderMs: Math.round(renderMs), longestMs: Math.round(longest * 10) / 10, phrases: phrases, slow: slow, playing: cur && cur.d ? cur.i : -1, sources: cur && cur.d ? cur.d.src.length : 0 }; };
    return A;
  };

  /* Ganzes Stück in einen Offline-Kontext legen; levelOf(takt) liefert die Ebene. Liefert Taktzeiten. */
  M.song = function (ctx, out, id, opt) {
    const o = opt || {}, P = plan(id), d = deck(ctx, out, P), times = [], n = o.bars || P.bars.length;
    let t = o.at || 0.05, i = o.from || 0, pass = 0;
    if (o.only) ['gl', 'gr', 'b', 'l', 'a', 'p', 'k', 'h', 'r', 'c', 1, 3].forEach(function (k) { if (o.only.indexOf(String(k)) < 0) d[k].gain.value = 0; });
    for (let k = 0; k < n && i >= 0; k++) {
      const L = o.level === undefined ? /efrain|Solo|Riff/.test(P.bars[i].sec.n) ? 2 : 1 : o.level;
      times.push([t, P.bars[i].sec.n]);
      bar(ctx, d, i, t, !k, L);
      for (let q = 0; q < 4; q++) beat(ctx, d, i, q, t + q * 4 * P.sl, L, pass);
      t += 16 * P.sl;
      const j = next(P, i); if (j >= 0 && j <= i) pass++; i = j;
    }
    times.end = t;
    return times;
  };
  /* Kennung je Takt aus allem, was klingt; gleiche Folgen von Kennungen wären eine wörtliche Wiederholung (Prüfung) */
  M.marks = function (id) {
    return plan(id).bars.map(function (b) { const c = b.sec, f = b.i === c.bars - 1 ? c.f : b.i % 4 === 3 ? 'k' + (b.si & 1) : ''; return b.ph.map(function (x) { return x[0].key + x[1]; }).sort().join('#') + '/' + pattern(c, b.i, 0) + '/' + (f || '') + (b.i ? '' : '!'); });
  };
  M.length = function (id) { const P = plan(id); return P.bars.length * 16 * P.sl; };
  M.buffers = function (id) { return bufs[id] || {}; };
})();
