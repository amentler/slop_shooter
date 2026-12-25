/* Messseite der Musik (Aufruf über tools\musik.ps1). Ergebnis je Stück: WAV, PNG (Spektrogramm) und Messwerte als JSON. */
(function () {
  'use strict';
  const SP = window.SP, A = SP.audio, M = SP.music, I = SP.instr, SR = 44100;
  const q = new URLSearchParams(location.search), ids = (q.get('stuecke') || Object.keys(SP.songs.list).join(',')).split(',').filter(Boolean);
  const rd = function (x, n) { const k = Math.pow(10, n === undefined ? 1 : n); return Math.round(x * k) / k; }, db = function (x) { return 20 * Math.log10(Math.max(x, 1e-9)); };
  const log = function (t) { document.getElementById('log').textContent += t + '\n'; return fetch('/post/log', { method: 'POST', body: t }); };
  window.onerror = function (m, f, l) { log('FEHLER ' + m + ' ' + f + ':' + l).then(function () { fetch('/post/ende', { method: 'POST', body: '1' }); }); };

  function wav(b) {
    const n = b.length, ch = b.numberOfChannels, v = new DataView(new ArrayBuffer(44 + n * ch * 2)), d = [];
    const s = function (o, t) { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    for (let c = 0; c < ch; c++) d.push(b.getChannelData(c));
    s(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
    v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * ch * 2, true);
    for (let i = 0, o = 44; i < n; i++) for (let c = 0; c < ch; c++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, d[c][i])) * 32767, true);
    return v.buffer;
  }
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let L = 2; L <= n; L <<= 1) {
      const a = -2 * Math.PI / L, wr = Math.cos(a), wi = Math.sin(a), h = L >> 1;
      for (let i = 0; i < n; i += L) { let cr = 1, ci = 0; for (let k = 0; k < h; k++) { const p = i + k, r = p + h, xr = re[r] * cr - im[r] * ci, xi = re[r] * ci + im[r] * cr; re[r] = re[p] - xr; im[r] = im[p] - xi; re[p] += xr; im[p] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
    }
  }
  function power(d, at, N) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = (d[at + i] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); fft(re, im); const p = new Float64Array(N / 2); for (let i = 0; i < N / 2; i++) p[i] = re[i] * re[i] + im[i] * im[i]; return p; }
  /* Lautheit nach BS.1770 (K-Bewertung für 44,1 kHz über die Biquads des Browsers angenähert, 400-ms-Blöcke, beide Schwellen) */
  function lufs(b) {
    const c = new OfflineAudioContext(2, b.length, SR), s = c.createBufferSource(), sh = c.createBiquadFilter(), hp = c.createBiquadFilter();
    s.buffer = b; sh.type = 'highshelf'; sh.frequency.value = 1500; sh.gain.value = 4; hp.type = 'highpass'; hp.frequency.value = 38; hp.Q.value = -6;
    s.connect(sh); sh.connect(hp); hp.connect(c.destination); s.start();
    return c.startRendering().then(function (k) {
      const L = k.getChannelData(0), R = k.getChannelData(k.numberOfChannels - 1), H = SR * 0.1, e = [];
      for (let i = 0; i + H <= L.length; i += H) { let x = 0; for (let j = i | 0; j < i + H; j++) x += L[j] * L[j] + R[j] * R[j]; e.push(x / H); }
      const bl = []; for (let i = 0; i + 4 <= e.length; i++) bl.push((e[i] + e[i + 1] + e[i + 2] + e[i + 3]) / 4);
      const mean = function (l) { return l.reduce(function (a, x) { return a + x; }, 0) / (l.length || 1); }, ld = function (x) { return -0.691 + 10 * Math.log10(x + 1e-12); };
      const a = bl.filter(function (x) { return ld(x) > -70; }), g = ld(mean(a)) - 10;
      return { i: ld(mean(a.filter(function (x) { return ld(x) > g; }))), curve: e.map(ld) };
    });
  }
  /* längste Folge von Takten, die im selben Durchgang noch einmal völlig gleich vorkommt, und Zahl verschiedener Takte */
  function wiederholung(id) {
    const m = M.marks(id); let best = 0;
    for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) { let k = 0; while (j + k < m.length && m[i + k] === m[j + k]) k++; best = Math.max(best, k); }
    return { takte: m.length, verschieden: new Set(m).size, laengsteGleicheFolge: best };
  }
  const BANDS = [[20, 100], [100, 300], [300, 1000], [1000, 3000], [3000, 6000], [6000, 12000], [12000, 22050]];
  function analyse(b, times) {
    const L = b.getChannelData(0), R = b.getChannelData(1), N = 4096, mono = new Float32Array(L.length), r = {};
    let pk = 0, e = 0, dc = 0, ls = 0, rs = 0, lr = 0;
    for (let i = 0; i < L.length; i++) { mono[i] = (L[i] + R[i]) / 2; const a = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (a > pk) pk = a; e += L[i] * L[i] + R[i] * R[i]; dc += mono[i]; ls += L[i] * L[i]; rs += R[i] * R[i]; lr += L[i] * R[i]; }
    r.sek = rd(times.end); r.spitze = rd(pk, 3); r.rmsDb = rd(db(Math.sqrt(e / 2 / L.length))); r.scheitelDb = rd(db(pk) - db(Math.sqrt(e / 2 / L.length))); r.gleichanteil = rd(dc / L.length, 5); r.korrLR = rd(lr / Math.sqrt(ls * rs), 2);
    const sum = BANDS.map(function () { return 0; }); let tot = 0;
    for (let at = 0; at + N < mono.length; at += N) { const p = power(mono, at, N); BANDS.forEach(function (w, i) { for (let k = Math.ceil(w[0] * N / SR); k < w[1] * N / SR && k < N / 2; k++) { sum[i] += p[k]; tot += p[k]; } }); }
    r.baenderProzent = {}; BANDS.forEach(function (w, i) { r.baenderProzent[w[0] + '-' + w[1]] = rd(100 * sum[i] / tot); });
    /* Anschläge je Sekunde: Spitzen im Zuwachs des Spektrums */
    const flux = [], H = 441; let prev = null;
    for (let at = 0; at + 1024 < mono.length; at += H) { const p = power(mono, at, 1024); let f = 0; for (let k = 2; k < 400; k++) { p[k] = Math.log(1 + 50 * Math.sqrt(p[k])); if (prev && p[k] > prev[k]) f += p[k] - prev[k]; } prev = p; flux.push(f); }
    let on = 0; for (let i = 5; i < flux.length - 5; i++) { let m = 0, mx = true; for (let j = i - 5; j <= i + 5; j++) { m += flux[j] / 11; if (flux[j] > flux[i]) mx = false; } if (mx && flux[i] > m * 1.35 && flux[i] > 5) on++; }
    r.anschlaegeJeSek = rd(on / times.end);
    return r;
  }
  /* Klicks: jeder Puffer muss bei (fast) null beginnen und enden und darf an seinem Ende nicht springen */
  function klicks(id) {
    const h = M.buffers(id); let a = 0, z = 0, pk = 0, n = 0, dc = 0;
    const by = {};
    for (const k in h) { const d = h[k].getChannelData(0), l = d.length; n++; a = Math.max(a, Math.abs(d[0])); z = Math.max(z, Math.abs(d[l - 1]), Math.abs(d[l - 2])); let m = 0, s = 0, e = 0; for (let i = 0; i < l; i++) { const x = Math.abs(d[i]); if (x > m) m = x; s += d[i]; e += x * x; } pk = Math.max(pk, m); dc = Math.max(dc, Math.abs(s / l)); const st = k.split('|')[0]; const o = by[st] || (by[st] = { sek: 0, spitze: 0, rms: 0, n: 0, kb: 0 }); o.n++; o.sek += l / h[k].sampleRate; o.kb += l * 4 / 1000; o.spitze = Math.max(o.spitze, m); o.rms += e / l; }
    for (const s in by) { const o = by[s]; o.rms = rd(Math.sqrt(o.rms / o.n), 2); o.spitze = rd(o.spitze, 2); o.sek = rd(o.sek); o.kb = rd(o.kb, 0); }
    return { puffer: n, anfangMax: rd(a, 5), endeMax: rd(z, 5), gleichanteilMax: rd(dc, 4), spuren: by };
  }
  /* Schnitt zwischen zwei Durchgängen in der fertigen Mischung: größter Sprung von Probe zu Probe an den Taktgrenzen gegen den Rest */
  function spruenge(b, times) {
    const d = b.getChannelData(0), w = Math.round(SR * 0.003), at = times.map(function (x) { return Math.round(x[0] * SR); }); let m = 0, all = [];
    at.forEach(function (c) { for (let i = c - w; i < c; i++) m = Math.max(m, Math.abs(d[i + 1] - d[i]) || 0); });
    for (let i = 1; i < d.length; i += 7) all.push(Math.abs(d[i] - d[i - 1])); all.sort(function (x, y) { return x - y; });
    return { vorTaktgrenzeMax: rd(m, 3), p999: rd(all[Math.floor(all.length * 0.999)], 3), max: rd(all[all.length - 1], 3) };
  }
  /* Verzerrte Gitarre gegen Rauschen: Bandbreite, Flachheit und Anteil der Energie auf den Obertönen des Grundtons */
  function gitarre() {
    const out = {};
    function eins(name, stem, tone, text, m) {
      const ph = { stem: stem, ev: I.parse(text), root: m, sl: 0.1, swing: 0, tone: tone, rate: 22050 };
      for (let j; (j = I.needs(ph)[0]);) I.pluck(j);
      return I.render(ph).then(function (b) { out[name] = mass(b.getChannelData(0), 22050, 440 * Math.pow(2, (m - 69) / 12), /^\d/.test(text) ? 0.02 : 0.25); I.clear(); });
    }
    function mass(d, sr, f0, von) {
      const N = 16384, p = power(d, Math.floor(von * sr), N), hz = sr / N; let tot = 0, harm = 0, lg = 0, lin = 0, n = 0, cen = 0;
      for (let k = Math.ceil(60 / hz); k < N / 2; k++) { const f = k * hz, x = p[k]; tot += x; cen += f * x; const h = f / (f0 / 1); if (Math.abs(h - Math.round(h)) * f0 < Math.max(5, f * 0.006)) harm += x; if (f > 100 && f < 6000) { lg += Math.log(x + 1e-20); lin += x; n++; } }
      let acc = 0, lo = 0, hi = 0; for (let k = Math.ceil(60 / hz); k < N / 2; k++) { acc += p[k]; if (!lo && acc > tot * 0.05) lo = k * hz; if (!hi && acc > tot * 0.95) hi = k * hz; }
      let ueber = 0; for (let k = Math.ceil(7000 / hz); k < N / 2; k++) ueber += p[k];
      return { flachheit: rd(Math.exp(lg / n) / (lin / n), 4), obertonanteil: rd(harm / tot, 3), schwerpunktHz: rd(cen / tot, 0), band90Hz: [rd(lo, 0), rd(hi, 0)], ueber7kDb: rd(10 * Math.log10(ueber / tot + 1e-12)) };
    }
    const r = I.rnd(5), nz = new Float32Array(33075); for (let i = 0; i < nz.length; i++) nz[i] = r() * 2 - 1;
    out.rauschen = mass(nz, 22050, 82.4, 0);
    const lang = ' - - - - - - - - - - - - - - -';
    return eins('powerchordE', 'gl', '', 'P0' + lang, 40).then(function () { return eins('powerchordC', 'gr', '', 'P0' + lang, 36); }).then(function () { return eins('einzelton', 'gl', '', 'n0' + lang, 40); })
      .then(function () { return eins('abgedaempft', 'gl', '', '0' + lang, 40); }).then(function () { return eins('crunch', 'gl', 'crunch', 'P0' + lang, 45); }).then(function () { return out; });
  }
  function bild(b, times, curve) {   // Spektrogramm (30 Hz – 16 kHz logarithmisch), darunter die Lautheit; Striche = Abschnitte
    const W = 1600, Hh = 420, c = document.createElement('canvas'); c.width = W; c.height = Hh + 80;
    const g = c.getContext('2d'), im = g.createImageData(W, Hh), L = b.getChannelData(0), N = 4096;
    for (let x = 0; x < W; x++) { const p = power(L, Math.floor(x / W * (L.length - N)), N); for (let y = 0; y < Hh; y++) { const f = 30 * Math.pow(16000 / 30, 1 - y / Hh), v = Math.max(0, Math.min(1, (10 * Math.log10(p[Math.max(1, Math.round(f * N / SR))] + 1e-9) + 25) / 75)), o = (y * W + x) * 4; im.data[o] = 255 * Math.min(1, v * 1.6); im.data[o + 1] = 255 * v * v; im.data[o + 2] = 255 * Math.max(0, 0.5 - Math.abs(v - 0.4)); im.data[o + 3] = 255; } }
    g.putImageData(im, 0, 0); g.fillStyle = '#111'; g.fillRect(0, Hh, W, 80); g.strokeStyle = '#6cf'; g.beginPath();
    curve.forEach(function (v, i) { g.lineTo(i / curve.length * W, Hh + 78 - Math.max(0, (v + 40) / 35) * 76); }); g.stroke();
    let last = ''; g.fillStyle = '#fff'; g.font = '13px sans-serif'; times.forEach(function (t) { if (t[1] !== last) { last = t[1]; const x = t[0] / b.duration * W; g.fillRect(x, 0, 1, Hh + 80); g.fillText(last, x + 4, 14); } });
    return new Promise(function (ok) { c.toBlob(ok); });
  }
  const post = function (n, body) { return fetch('/post/' + n, { method: 'POST', body: body }); };
  async function eins(id) {
    const t0 = performance.now(), sek = M.length(id), probe = new OfflineAudioContext(1, 128, SR);
    await M.load(id, probe);
    const t1 = performance.now(), c = new OfflineAudioContext(2, Math.ceil((sek + 1.6) * SR), SR), times = A.renderSong(c, id, { level: q.get('ebene') === null ? undefined : +q.get('ebene'), only: q.get('nur') ? q.get('nur').split(',') : undefined });
    const b = await c.startRendering(), l = await lufs(b), r = analyse(b, times);
    r.name = SP.songs.list[id].name; r.lufs = rd(l.i); r.rechnenMs = Math.round(t1 - t0); r.speicherMB = rd(M.bytes(id) / 1e6, 2); r.klicks = klicks(id); r.gleicheTakte = wiederholung(id); r.spruenge = spruenge(b, times);
    const secs = {}; times.forEach(function (t, i) { const a = Math.round(t[0] * 10), z = Math.round((times[i + 1] ? times[i + 1][0] : times.end) * 10); (secs[t[1]] = secs[t[1]] || []).push.apply(secs[t[1]], l.curve.slice(a, z)); });
    r.abschnitteLufs = {}; for (const n in secs) r.abschnitteLufs[n] = rd(10 * Math.log10(secs[n].reduce(function (a, x) { return a + Math.pow(10, x / 10); }, 0) / secs[n].length));
    const zusatz = q.get('nur') ? '-nur-' + q.get('nur').replace(/,/g, '_') : '';
    await post(id + zusatz + '.wav', wav(b)); await post(id + zusatz + '.png', await bild(b, times, l.curve)); await post(id + zusatz + '.json', JSON.stringify(r, null, 1));
    await log(id + ' ' + JSON.stringify(r));
  }
  /* ?spuren=16:12  Mischung prüfen: jede Spur einzeln, 12 Takte ab Takt 16 */
  async function spuren(id) {
    const z = q.get('spuren').split(':').map(Number), sl = M.plan(id).sl;
    await M.load(id, new OfflineAudioContext(1, 128, SR));
    for (const s of ['alles', 'gl,gr', 'b', 'k', 'h,r,c', '1,3', 'l', 'a', 'p']) {
      const c = new OfflineAudioContext(2, Math.ceil((z[1] * 16 * sl + 0.5) * SR), SR), t = A.renderSong(c, id, { from: z[0], bars: z[1], level: 2, only: s === 'alles' ? undefined : s.split(',') });
      const b = await c.startRendering(), l = await lufs(b), r = analyse(b, t);
      await log(id + ' ' + s + ': LUFS ' + rd(l.i) + ' Spitze ' + r.spitze + ' DC ' + r.gleichanteil + ' Bänder ' + Object.values(r.baenderProzent).join(' '));
    }
  }
  /* Hört man die Warnungen über der vollen Stufe? Je Klang der beste Terzband-Abstand zur abgesenkten Musik in dB (beide Regler „mittel“) */
  async function warnungen() {
    const N = 4096, terz = function (p) { const o = []; for (let f = 100; f < 10000; f *= 1.26) { let s = 0; for (let k = Math.ceil(f / 1.122 * N / SR); k < f * 1.122 * N / SR; k++) s += p[k]; o.push(s); } return o; }, mono = function (b) { const L = b.getChannelData(0), R = b.getChannelData(1); return L.map(function (x, i) { return (x + R[i]) / 2; }); };
    for (const id of [SP.songs.play[0].song, SP.songs.boss]) {
      await M.load(id, new OfflineAudioContext(1, 128, SR));
      const c = new OfflineAudioContext(2, 14 * SR, SR); A.renderSong(c, id, { from: 4, bars: 8, level: 3, vol: 2 });
      const m = mono(await c.startRendering()), avg = []; let n = 0;
      for (let at = SR; at + N < 12 * SR; at += N) { n++; terz(power(m, at, N)).forEach(function (x, i) { avg[i] = (avg[i] || 0) + x; }); }
      const out = {};
      for (const e of ['shieldHit', 'hullHit', 'overheat', 'energyEmpty', 'bossWarn', 'pickWeapon', 'skill', 'boomBig', 'playerBoom']) {
        const f = new OfflineAudioContext(2, 2 * SR, SR); A.renderFx(f, [e], 1, 1, 2);
        const d = mono(await f.startRendering()), g = A.duckOf(e); let best = -99;
        for (let at = 0; at + N < d.length; at += 1024) terz(power(d, at, N)).forEach(function (x, i) { best = Math.max(best, 10 * Math.log10(x / (avg[i] / n * g * g) + 1e-9)); });
        out[e] = rd(best);
      }
      await log('Warnungen über ' + id + ', höchste Stufe: ' + JSON.stringify(out));
    }
  }
  /* ?probe=1  Hörproben der Steigerung: Menü, Mission durch alle Stufen, Bosskampf vom Auftritt bis zum Schluss */
  async function probe() {
    const rep = function (l, n) { return [].concat.apply([], l.map(function (x) { return Array(n).fill(x); })); };
    const P = [['menue_ruhig', SP.songs.menu, {}]].concat(SP.songs.play.slice(0, 3).map(function (p, i) { return ['mission_steigerung' + (i ? '_' + p.song : ''), p.song, { from: 4, levels: rep([0, 1, 2, 3], 8).concat(rep([2, 1, 0], 2)) }]; }),
      [['station_ruhig', SP.songs.play[0].song, { from: 4, level: -1, bars: 16 }], ['boss_steigerung', SP.songs.boss, { tense: true, end: true, levels: rep([0, 1, 2, 3], 14) }]]);
    for (const p of P) {
      await M.load(p[1], new OfflineAudioContext(1, 128, SR));
      const c = new OfflineAudioContext(2, SR * 175, SR), t = A.renderSong(c, p[1], p[2]), b = await c.startRendering(), cut = new AudioBuffer({ length: Math.min(b.length, Math.ceil((t.end + 1.5) * SR)), numberOfChannels: 2, sampleRate: SR });
      for (let k = 0; k < 2; k++) cut.copyToChannel(b.getChannelData(k).subarray(0, cut.length), k);
      const l = await lufs(cut), r = analyse(cut, t), by = {}, on = {};
      t.forEach(function (x, i) { const z = t[i + 1] ? t[i + 1][0] : t.end, a = Math.round(x[0] * 10), e = Math.round(z * 10); (by[x[1]] = by[x[1]] || []).push.apply(by[x[1]], l.curve.slice(a, e)); });
      for (const n in by) by[n] = rd(10 * Math.log10(by[n].reduce(function (a, x) { return a + Math.pow(10, x / 10); }, 0) / by[n].length));
      const parts = {}; t.forEach(function (x, i) { const z = t[i + 1] ? t[i + 1][0] : t.end, q0 = parts[x[1]]; if (q0 && Math.abs(q0[1] - x[0]) < 0.01) q0[1] = z; else if (!q0) parts[x[1]] = [x[0], z]; });
      for (const n in parts) { const s0 = Math.floor(parts[n][0] * SR), s1 = Math.floor(parts[n][1] * SR); if (s1 - s0 < SR) continue; const pb = new AudioBuffer({ length: s1 - s0, numberOfChannels: 2, sampleRate: SR }); for (let k = 0; k < 2; k++) pb.copyToChannel(cut.getChannelData(k).subarray(s0, s1), k); const y = analyse(pb, { end: (s1 - s0) / SR }), v = Object.values(y.baenderProzent); on[n] = 'Anschläge ' + y.anschlaegeJeSek + '/s, über 1 kHz ' + rd(v[3] + v[4] + v[5] + v[6]) + ' %'; }
      await post(p[0] + '.wav', wav(cut)); await post(p[0] + '.png', await bild(cut, t, l.curve));
      await log(p[0] + ' ' + rd(t.end) + ' s, LUFS ' + rd(l.i) + ', Spitze ' + r.spitze + ', Speicher ' + rd(M.bytes(p[1]) / 1e6) + ' MB, Klicks ' + JSON.stringify(spruenge(cut, t)) + ' je Stufe ' + JSON.stringify(by) + ' ' + JSON.stringify(on));
    }
  }
  /* ?treffer=1  Klang der Treffer am eigenen Schiff über Dauerfeuer (20 Schüsse je s): Pegel in dB, ganz und nur ab 350 Hz (so viel gibt ein Handylautsprecher etwa wieder), 30 ms bis 180 ms nach dem
     Treffer, dazu Anteil der Bänder und Abstand zum Feuer davor. Reihe = zehn schwere Treffer im Abstand von 0,35 s. */
  async function treffer() {
    const hoch = async function (b, f) { const c = new OfflineAudioContext(1, b.length, SR), s = c.createBufferSource(); s.buffer = b; let n = s; if (f) for (let i = 0; i < 2; i++) { const h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = f; n.connect(h); n = h; } n.connect(c.destination); s.start(); return (await c.startRendering()).getChannelData(0); };
    const pegel = function (d, a, e) { let s = 0; for (let i = Math.floor(a * SR); i < e * SR; i++) s += d[i] * d[i]; return db(Math.sqrt(s / ((e - a) * SR))); }, spitze = function (d) { let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); return rd(m, 2); };
    for (const n of ['shieldHit', 'hullHit']) for (const s of [0.02, 0.07, 0.14]) {
      const c = new OfflineAudioContext(1, 3 * SR, SR); A.renderTreffer(c, [[2, n, s]], 20, 3, 2); const b = await c.startRendering(), o = [];
      const e = new OfflineAudioContext(1, 3 * SR, SR); A.renderTreffer(e, [[2, n, s]], 0, 3, 2); const nur = await e.startRendering(), an = analyse(nur, { end: 3 });
      for (const f of [0, 350]) { const d = await hoch(b, f), q = await hoch(nur, f), vor = pegel(d, 1, 1.9); o.push((f ? 'ab 350 Hz ' : 'ganz ') + 'Treffer allein ' + rd(pegel(q, 2, 2.18)) + ' dB, Feuer ' + rd(vor) + ' dB, Abstand ' + rd(pegel(q, 2, 2.18) - vor) + ' dB, Summe ' + rd(pegel(d, 2, 2.18)) + ' dB'); }
      await log(n + ' Schwere ' + s + ': ' + o.join(' | ') + ' | Spitze ' + spitze(b.getChannelData(0)) + ' | Bänder % ' + JSON.stringify(an.baenderProzent));
    }
  }
  (async function () {
    try {
      if (q.get('treffer')) { await treffer(); post('ende', '1'); return; }
      if (q.get('probe')) { await warnungen(); await probe(); post('ende', '1'); return; }
      if (q.get('gitarre') !== '0') await log('gitarre ' + JSON.stringify(await gitarre()));
      if (q.get('effekte')) for (const f of [['Schüsse 10/s', ['shotBullet', 'shotRifle', 'shotLaser', 'shotCannon', 'shotSpread'], 10], ['Treffer 12/s', ['hit'], 12], ['Explosionen 3/s', ['boom'], 3], ['große Explosion 1/s', ['boomBig'], 1], ['Hülle 1/s', ['hullHit'], 1], ['Schild 1/s', ['shieldHit'], 1], ['Einsammeln 1/s', ['pickUp', 'pickWeapon'], 1], ['Überhitzung 1/s', ['overheat'], 1], ['Bosswarnung', ['bossWarn'], 0.6]]) {
        const c = new OfflineAudioContext(2, 6 * SR, SR); A.renderFx(c, f[1], f[2], 5, 2);
        const b = await c.startRendering(), l = await lufs(b), r = analyse(b, { end: 6 });
        await log('Effekt (mittel) ' + f[0] + ': LUFS ' + rd(l.i) + ' Spitze ' + r.spitze + ' Bänder ' + Object.values(r.baenderProzent).join(' '));
      }
      for (const id of ids) await (q.get('spuren') ? spuren(id) : eins(id));
      await log('gesamt ' + rd(M.total() / 1e6, 2) + ' MB im Vorrat');
    } catch (e) { await log('FEHLER ' + (e && e.stack || e)); }
    post('ende', '1');
  })();
})();
