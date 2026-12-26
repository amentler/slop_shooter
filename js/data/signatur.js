/* Signaturwaffen der Bosse: je Boss eine Waffe, die nur er trägt (GEGNER.md, Abschnitt 8). Nur Werte.
   key  – Waffe und getragene Stufe; sie steht in SP.ARMS.boss an erster Stelle, gefallen wird höchstens die Stufe der Mission.
   name, color [Haupt-, Kern-, Glutfarbe], desc, m – die ganze Waffe; js/model/catalog.js legt sie an. Es gibt sie nur als Beute. Sie gilt von Anfang
     an als fertig entwickelt: Sie verbindet sich mit nichts, zwei gleiche ergeben die nächste Stufe.
   from – Kern und Bausteine, nach denen sie aussieht, klingt und bezahlt wird; ihre Werte stehen allein in m.
   Stärke: 1- bis 1,35-mal so viel Schaden je Sekunde wie die beste selbst gebaute Waffe gleicher Art aus drei Teilen (Goliath, Hydra), vier (bis Narziss) oder
     fünf Teilen (danach). Wer weiterbaut, kommt darüber hinaus.
   Programm: Angriff in js/game/signatur.js, Beute und Wissen in js/model/signatur.js. */
(function () {
  'use strict';
  const SP = window.SP, A = SP.ARMS;

  SP.SIGNATUR = {
    goliath: { key: 'schmiedeschlag:2', from: ['stoss', 'flamme', 'kanone', 'streu'], name: 'Forge Blow', color: ['#ff7a2e', '#ffffff', '#ff3d12'],
      desc: 'Three waves of fire in quick succession: each tears gaps, sets everything ablaze and leaves the ground glowing.', 
      m: { form: 'front', dmg: 2.6, rate: 0.48, arc: 1.5, count: 2, speed: 1.35, burn: 9, range: 0.85, zehrt: 0, reihe: 62, heat: 0.3 } },
    hydra: { key: 'hydrabiss:2', from: ['blase', 'blitz', 'welle', 'drohne'], name: 'Hydra Bite', color: ['#3dff8a', '#f2fff6', '#0fae58'],
      desc: 'Three heads snake toward their prey. Whoever is bitten passes the bite on to its neighbors as lightning.', 
      m: { form: 'orb', dmg: 2.5, speed: 0.75, size: 1.6, rate: 0.4, chain: 2, hold: 0.6, wave: 1, homing: 1, count: 2, arc: 0.7, explode: 24, heat: 3 } },
    leviathan: { key: 'tiefenecho:3', from: ['strahl', 'blitz', 'welle', 'stoss'], name: 'Deep Echo', color: ['#5d8cff', '#ffffff', '#2a3dff'],
      desc: 'A swinging beam. Where it hits, an echo spreads as a ring wave and sparks jump over.', 
      m: { form: 'beam', dmg: 4.16, chain: 2, wave: 1, ring: 64, hold: 0.15, heat: 1.75 } },
    arachne: { key: 'spinnennetz:4', from: ['strahl', 'licht', 'blitz', 'gewehr', 'streu'], name: 'Spider Web', color: ['#ffe23d', '#ffffff', '#ff9a1a'],
      desc: 'Three shots at the same instant, right through everything. Threads of lightning stretch between those hit.', 
      m: { form: 'beam', count: 2, arc: 0.3, dmg: 1.58, pierce: 99, chain: 3, width: 1.3, heat: 0.7 } },
    matriarchin: { key: 'glutbrut:5', from: ['blase', 'flamme', 'drohne', 'stoss'], name: 'Ember Brood', color: ['#c07aff', '#fff2fb', '#ff7a4d'],
      desc: 'Two seeds find their nest, burst open and hurl everything nearby apart in flames.', 
      m: { form: 'bullet', dmg: 2.68, rate: 0.85, size: 1.4, speed: 1.35, explode: 53, burn: 4.25, homing: 1, ring: 78, count: 1, arc: 0.5, heat: 4.2 } },
    erebos: { key: 'schwarzesonne:6', from: ['blase', 'licht', 'flamme', 'lader', 'stoss'], name: 'Black Sun', color: ['#ff6a35', '#ffffff', '#8a2aff'],
      desc: 'A single huge orb, triggered by hand. It bursts like a star: fire, shock front and a blinding flash.',
      m: { form: 'orb', charge: 1, rate: 0.085, dmg: 58, size: 3.2, speed: 0.8, explode: 95, burn: 14, ring: 130, blend: 1.3, heat: 18, pierce: 1 } },
    narziss: { key: 'kaleidoskop:7', from: ['strahl', 'licht', 'eis', 'blitz', 'streu', 'welle'], name: 'Kaleidoscope', color: ['#c8f4ff', '#ffffff', '#7fa8ff'],
      desc: 'A fan of light beams that swing against each other, freeze everything and jump on as sparks.',
      m: { form: 'beam', count: 2, arc: 0.44, dmg: 1.42, wave: 1, pierce: 99, frost: 1.2, chain: 2, width: 1.3, heat: 0.5 } },
    janus: { key: 'zwillingsgestirn:8', from: ['blase', 'eis', 'blitz', 'welle', 'stoss'], name: 'Twin Stars', color: ['#7fd0ff', '#ffffff', '#b07cff'],
      desc: 'Two orbs circle each other in flight: they freeze, throw sparks and quake on impact.',
      m: { form: 'orb', count: 1, arc: 0.05, rate: 0.6, dmg: 5.6, size: 1.8, speed: 0.8, wave: 1.4, frost: 1.2, chain: 1, hold: 0.5, ring: 90, explode: 30, heat: 4.4 } },
    fenris: { key: 'fenrisrudel:9', from: ['blase', 'flamme', 'blitz', 'kanone', 'gewehr', 'welle', 'drohne'], name: 'Fenris Pack', color: ['#ff7436', '#ffffff', '#ff3d12'],
      desc: 'A pack of burning bolts: it chases every target in a zigzag, bites its way through and leaps to the next.',
      m: { form: 'bullet', count: 1, arc: 0.6, rate: 2, dmg: 1.5, size: 1.3, speed: 1.35, wave: 1, homing: 1, pierce: 1, burn: 6.8, chain: 1, heat: 2.5 } },
    kronos: { key: 'stundenschlag:9', from: ['stoss', 'licht', 'eis', 'blitz', 'streu', 'welle'], name: 'Striking Hour', color: ['#3df0d8', '#ffffff', '#5f8cff'],
      desc: 'Three waves, fast as light, swing from side to side like a pendulum. For whoever they hit, time stands still.',
      m: { form: 'front', zehrt: 0, count: 2, arc: 1.7, rate: 0.4, dmg: 5, speed: 2.2, range: 1.2, wave: 1, frost: 2, chain: 1, hold: 0.6, blend: 1.3, pierce: 2, size: 1.3, width: 1.3, heat: 0.3 } }
  };

  /* Beute und Angriff. wieder = Anteil bei Wiederholungen; erst, alle = Sekunden bis zum ersten und zwischen zwei Angriffen;
     warn = Ankündigung, nach = Ankündigung von Nachschlägen (Bögen, Ringe), ab Mission spaet.ab (Index) länger – beides Grundzeiten,
     gezeigt werden sie kürzer (SP.ANSAGE);
     verkauf = Anteil des üblichen Verkaufswerts je Waffe (ohne Eintrag 1), so bemessen, dass sie höchstens etwa die Hälfte der
     Missionsprämie bringt;
     bogen, ring = Schaden eines Blitzbogens und eines Rings vor dem Schadensfaktor der Mission. */
  SP.SIG = { wieder: 0.25, verkauf: { hydrabiss: 0.7, tiefenecho: 0.5, glutbrut: 0.8, schwarzesonne: 0.32, kaleidoskop: 0.29, zwillingsgestirn: 0.3, fenrisrudel: 0.12, stundenschlag: 0.19 }, erst: 5, alle: 13, warn: 1.1, nach: 0.65, spaet: { ab: 6, nach: 0.95 }, bogen: 12, ring: 14,
    /* Goliaths Schmiedeschlag ab Phase 2: Wellen der drei Bahnen hin, her und wieder hin. warn = Grundzeit der Ankündigung, schritt = Sekunden zwischen zwei Wellen,
       wende = zusätzliche Pause, bevor dieselbe Bahn ein zweites Mal drankommt, ruhe = danach greift er so lange nicht an, alle = Sekunden bis zum nächsten, dmg = Schaden je Welle.
       einzeln = in Phase 1 so viele Wellen nacheinander in dieselbe Richtung, im selben Abstand schritt */
    schmiede: { bahnen: [-1, 0, 1, 1, 0, -1, -1, 0, 1], warn: 0.66, schritt: 0.4, wende: 0.4, ruhe: 0.7, alle: 18, dmg: 8, einzeln: 6 } };

  Object.keys(SP.SIGNATUR).forEach(function (b) { A.boss[b].unshift(SP.SIGNATUR[b].key); });
})();
