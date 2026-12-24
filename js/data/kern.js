/* Kernschmelze (KAMPAGNE.md, Mission 7): Flug durch ein Kraftwerk, in dem alle Gegner fest montiert sind. Regeln: js/game/kern.js.
   Jeder eigene Schuss heizt den Reaktor. Raketenwerfer muss man ausschalten, Rohrgeschützen weicht man aus.
   SP.KERNWERK ist ein gewöhnliches Level; dazu kommt anlage. Strecke s in Einheiten ab dem oberen Bildrand beim Start, x von 0 bis 400:
     wand    [s, links, rechts]  Rand des Gangs
     inseln  [[s, a, b], …]      Block zwischen zwei Gängen, beginnt und endet spitz (a = b)
     gabeln  { von, bis, heiss: 'l' | 'r' }   heißer Gang schneller, kühler langsamer
     teile   [s, art, seite]     seite: l r = Wand, a b = linke bzw. rechte Kante der Insel, m = mitten im Gang
             arten: SP.KERN.arten · 'schranke' (Strahl quer durch den Gang) · 'beute' [s, 'beute', x, Münzen]
     kern    ab hier Kammer; dort wartet L.boss.   flucht: Wände wie wand, ab dem Ende des Bosses gezählt */
(function () {
  'use strict';
  const SP = window.SP;
  /* Hitze 0..1. schuss = Anstieg je Sekunde Dauerfeuer der ganzen Bewaffnung bei bezug Schaden/s; stärkere und schwächere heizen nach ihrem Schaden, höchstens deckel-mal so stark
     feuer, eis = Zuschlag für Waffen mit diesen Eigenschaften, rohEis = je Sekunde für rohes Eis · ruhe = Sekunden ohne Schuss, danach kuehlen je Sekunde · ventil = Abschuss
     alarm = Ansage der Hitzewelle, welle = Anteil von Hülle und Schild, danach = Balken nach der Welle, ab = darunter bricht die Ansage ab, hoch = Warnstufe
     tempo = Fahrt je Sekunde, heiss und kalt = Faktor im Gang einer Gabelung, flucht = Fahrt nach dem Boss · wand = Schaden einer Wandberührung (mal dmgMul) · weit = so nah muss ein Geschütz sein, damit es feuert (gleich auf hohen und flachen Bildern) */
  SP.KERN = {
    schuss: 0.115, bezug: 2400, deckel: 1.6, feuer: 0.5, eis: -0.5, rohEis: -0.06, ruhe: 0.5, kuehlen: 0.1, ventil: 0.25,
    alarm: 1.8, welle: 0.25, danach: 0.5, mitte: 0.35, hoch: 0.8, ab: 0.9, tempo: 72, heiss: 1.4, kalt: 0.85, flucht: 150, wand: 4, wandTakt: 0.9, weit: 540,
    strahl: { an: 1.1, aus: 1.9, vor: 0.55, dmg: 7 }, truemmer: { alle: 1.05, vor: 0.8, r: 13, tempo: 330, dmg: 7 },
    rakete: { hp: 12, r: 7, tempo: 170, wende: 2.1, lenkt: 2.2, leben: 4, dmg: 11, max: 4 }, tor: { dmg: 14 },
    /* Janus: heiss, kalt = Sekunden je Gesicht · werfer = Leben seiner Schulterwerfer als Faktor */
    janus: { heiss: 5, kalt: 8, werfer: 0.6 },
    arten: {
      werfer:  { name: 'Raketenwerfer', r: 19, hp: 110, credits: 45, color: '#ff4d4d', alle: 2.2, vor: 0.8, dmg: 10, rang: 0.1 },
      rohr:    { name: 'Rohrgeschütz',  r: 13, hp: 400, credits: 14, color: '#b9a4ff', alle: 3.5, vor: 0.5, dmg: 6, rohr: true },
      doppel:  { name: 'Doppelrohr',    r: 14, hp: 440, credits: 16, color: '#b9a4ff', alle: 4, vor: 0.5, dmg: 6, rohr: true },
      wucht:   { name: 'Wuchtrohr',     r: 16, hp: 480, credits: 20, color: '#d48bff', alle: 4.2, vor: 0.75, dmg: 10, rohr: true },
      quelle:  { name: 'Schranke',      r: 13, hp: 400, credits: 14, color: '#ffa05a', rohr: true },
      tor:     { name: 'Torschloss',    r: 17, hp: 110, credits: 20, color: '#ffd9a0', rang: 0.3 },
      ventil:  { name: 'Kühlventil',    r: 15, hp: 60,  credits: 14, color: '#6fc4ff', rang: 1 }
    }
  };
  const teile = [], inseln = [], gabeln = [], wand = [[0, -10, 410], [110, 50, 350], [300, 50, 350], [480, 40, 200], [620, 40, 200], [820, 200, 360], [960, 200, 360], [1120, 70, 330]];
  const t = function () { for (let i = 0; i < arguments.length; i++) teile.push(arguments[i]); };
  /* Gabelung ab s, 700 lang: heiss = Seite des heißen Gangs (132 breit, mehr Werfer und Beute), der kühle ist 172 breit. h, k = [Abstand ab s, art, 'w' Wand | 'i' Insel] */
  function gabel(s, heiss, h, k) {
    const l = heiss === 'l', c = l ? 180 : 220; wand.push([s + 80, 26, 374], [s + 620, 26, 374], [s + 740, 110, 290]);
    inseln.push([[s + 50, c, c], [s + 170, c - 22, c + 22], [s + 560, c - 22, c + 22], [s + 680, 200, 200]]); gabeln.push({ von: s + 60, bis: s + 670, heiss: heiss });
    h.forEach(function (q) { t(q[1] === 'beute' ? [s + q[0], 'beute', l ? 92 : 308, q[2]] : [s + q[0], q[1], q[2] === 'w' ? heiss : l ? 'a' : 'b']); });
    k.forEach(function (q) { t([s + q[0], q[1], q[2] === 'w' ? l ? 'r' : 'l' : l ? 'b' : 'a']); });
  }
  /* erst Rohre allein, dann ein einzelner Werfer, dann gemischt */
  t([220, 'rohr', 'l'], [340, 'rohr', 'r'], [560, 'doppel', 'l'], [620, 'rohr', 'r'], [760, 'werfer', 'r'], [900, 'rohr', 'r'], [1000, 'ventil', 'l'], [1060, 'doppel', 'r']);
  gabel(1120, 'l', [[200, 'werfer', 'w'], [280, 'beute', 5], [350, 'rohr', 'i'], [420, 'beute', 5], [480, 'rohr', 'w']], [[190, 'rohr', 'w'], [270, 'rohr', 'i'], [360, 'doppel', 'w'], [430, 'ventil', 'i'], [500, 'werfer', 'w'], [570, 'rohr', 'i']]);
  wand.push([2000, 210, 360], [2130, 210, 360], [2350, 40, 190], [2450, 40, 190], [2600, 70, 330]);
  t([1900, 'rohr', 'l'], [1960, 'doppel', 'r'], [2090, 'tor', 'm'], [2160, 'rohr', 'r'], [2370, 'rohr', 'l'], [2430, 'werfer', 'r'], [2540, 'ventil', 'l']);
  gabel(2600, 'r', [[180, 'rohr', 'w'], [250, 'beute', 5], [300, 'werfer', 'i'], [390, 'wucht', 'w'], [440, 'beute', 6], [500, 'werfer', 'w']], [[190, 'doppel', 'w'], [260, 'rohr', 'i'], [330, 'ventil', 'w'], [400, 'werfer', 'i'], [470, 'rohr', 'w'], [540, 'wucht', 'i']]);
  /* enge Gänge: im Takt der Rohre und der ersten Schranke hindurch */
  wand.push([3520, 40, 185], [3610, 40, 185], [3790, 215, 360], [3880, 215, 360], [4040, 70, 330]);
  t([3400, 'rohr', 'r'], [3540, 'rohr', 'l'], [3590, 'rohr', 'r'], [3700, 'schranke', 'r'], [3840, 'doppel', 'r'], [3900, 'ventil', 'l'], [4000, 'wucht', 'l']);
  gabel(4040, 'l', [[190, 'werfer', 'i'], [250, 'beute', 6], [320, 'schranke', 'w'], [400, 'rohr', 'w'], [450, 'beute', 6], [520, 'werfer', 'w']], [[190, 'rohr', 'i'], [260, 'doppel', 'w'], [340, 'rohr', 'i'], [410, 'ventil', 'w'], [480, 'werfer', 'i'], [560, 'rohr', 'w']]);
  /* zwei Werfer zugleich */
  wand.push([4900, 110, 290], [5060, 40, 190], [5160, 40, 190], [5300, 70, 330]);
  t([4860, 'werfer', 'l'], [4890, 'werfer', 'r'], [5010, 'schranke', 'r'], [5110, 'rohr', 'l'], [5150, 'doppel', 'r'], [5240, 'ventil', 'r']);
  gabel(5300, 'r', [[180, 'wucht', 'w'], [250, 'werfer', 'i'], [300, 'beute', 7], [370, 'schranke', 'w'], [450, 'werfer', 'w'], [510, 'beute', 7]], [[190, 'rohr', 'w'], [260, 'doppel', 'i'], [330, 'ventil', 'i'], [390, 'rohr', 'w'], [460, 'werfer', 'w'], [540, 'wucht', 'i']]);
  wand.push([6190, 205, 355], [6290, 205, 355], [6440, 70, 330]);
  t([6080, 'rohr', 'l'], [6150, 'doppel', 'r'], [6240, 'tor', 'm'], [6350, 'ventil', 'r'], [6400, 'rohr', 'l']);
  gabel(6440, 'l', [[180, 'werfer', 'w'], [240, 'rohr', 'i'], [290, 'beute', 7], [350, 'schranke', 'i'], [430, 'wucht', 'w'], [490, 'werfer', 'i'], [540, 'beute', 8]], [[190, 'doppel', 'i'], [260, 'rohr', 'w'], [330, 'werfer', 'i'], [410, 'wucht', 'w'], [480, 'ventil', 'i'], [550, 'rohr', 'w']]);
  wand.push([7380, 110, 290], [7580, 14, 386]);   // vor dem Kern: noch einmal kühlen
  t([7260, 'ventil', 'l'], [7340, 'ventil', 'r'], [7400, 'beute', 200, 8]);

  SP.KERNWERK = {
    id: 'kernschmelze', kulisse: 'zwielicht', name: 'Kernschmelze', boss: 'janus', tint: '#ff8f5a',
    desc: 'Mitten durch ein Kraftwerk, dessen Reaktor jeden Schuss übel nimmt. Schalte die Raketenwerfer aus und weiche dem Rest aus.',
    hpMul: 5, dmgMul: 8, bossDmg: 0.42, bossHp: 38000, creditMul: 52, reward: 80000, first: 100000, waves: [], terrain: [{ kind: 'anlage', t: 0 }],
    anlage: { satz: ['WAFFEN SIND STUMM', 'Jeder Schuss heizt den Reaktor'], muenze: 700, wand: wand, inseln: inseln, gabeln: gabeln, teile: teile, kern: 7580,
      flucht: [[0, 14, 386], [240, 120, 280], [520, 40, 200], [860, 200, 360], [1200, 50, 220], [1520, 180, 345], [1860, 100, 300], [2060, -10, 410]] }
  };
  /* Als Probe im Prüfstand (js/ui/kern.js): eigenes Schiff, Stärke wie Mission 7. Läuft über die Szenarien (js/model/szenarien.js).
     eigen = eigenes Schiff · sonder = karte ist ein vollständiges Level und erbt nichts von der Mission m */
  SP.PROBEN = [{ id: 'pr-kern', art: 'probe', name: 'Kernschmelze', eigen: true, sonder: true, m: 6, karte: SP.KERNWERK }];
})();
