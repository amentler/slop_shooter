/* Signaturwaffen der Bosse: je Boss eine Fusion, die nur er trägt (GEGNER.md, Abschnitt 8). Nur Werte.
   key  – Waffe und getragene Stufe; sie steht in SP.ARMS.boss an erster Stelle, gefallen wird höchstens die Stufe der Mission.
   name, color [Haupt-, Kern-, Glutfarbe], desc, m – überschreiben den Eintrag aus dem Waffenkatalog (js/model/signatur.js).
   from – nur bei Waffen aus fünf oder sechs Basiswaffen: eigener Eintrag (einzel). Entdecken und bauen lassen sich alle.
   ohne – Eigenschaften von Zutaten, die sie mit Absicht nicht übernimmt (die Schwarze Sonne ist langsam); alle übrigen bleiben erhalten.
   Programm: Angriff in js/game/signatur.js, Beute und Wissen in js/model/signatur.js. */
(function () {
  'use strict';
  const SP = window.SP, A = SP.ARMS;

  SP.SIGNATUR = {
    goliath: { key: 'kanone_streu_flamme_stoss:2', name: 'Forge Blow', color: ['#ff7a2e', '#ffffff', '#ff3d12'],
      desc: 'Three waves of fire in quick succession: each tears gaps, sets everything ablaze and leaves the ground glowing.', m: { dmg: 2.02, heat: 0.3, zehrt: 0 } },
    hydra: { key: 'blase_welle_drohne_blitz:2', name: 'Hydra Bite', color: ['#3dff8a', '#f2fff6', '#0fae58'],
      desc: 'Three heads snake toward their prey. Whoever is bitten passes the bite on to its neighbors as lightning.', m: { dmg: 2.3, count: 2, arc: 0.7, chain: 2, heat: 3 } },
    leviathan: { key: 'welle_strahl_blitz_stoss:3', name: 'Deep Echo', color: ['#5d8cff', '#ffffff', '#2a3dff'],
      desc: 'A swinging beam. Where it hits, an echo spreads as a ring wave and sparks jump over.', m: { dmg: 4.16, heat: 1.75 } },
    arachne: { key: 'gewehr_streu_laser_blitz:4', name: 'Spider Web', color: ['#ffe23d', '#ffffff', '#ff9a1a'],
      desc: 'Three shots at the same instant, right through everything. Threads of lightning stretch between those hit.', m: { dmg: 1.4, heat: 0.7, chain: 3 } },
    matriarchin: { key: 'blase_flamme_drohne_stoss:5', name: 'Ember Brood', color: ['#c07aff', '#fff2fb', '#ff7a4d'],
      desc: 'Two seeds find their nest, burst open and hurl everything nearby apart in flames.', m: { dmg: 1.57, count: 1, arc: 0.5, heat: 4.2 } },
    erebos: { key: 'schwarzesonne:6', from: ['laser', 'blase', 'flamme', 'lader', 'stoss'], name: 'Black Sun', color: ['#ff6a35', '#ffffff', '#8a2aff'],
      desc: 'A single huge orb, triggered by hand. It bursts like a star: fire, shock front and a blinding flash.',
      m: { form: 'orb', charge: 1, rate: 0.085, dmg: 53, size: 3.2, speed: 0.8, explode: 95, burn: 14, ring: 130, blend: 1.3, heat: 18, pierce: 1 }, ohne: ['tempo', 'dauer'] },
    narziss: { key: 'kaleidoskop:7', from: ['streu', 'laser', 'welle', 'eis', 'blitz'], name: 'Kaleidoscope', color: ['#c8f4ff', '#ffffff', '#7fa8ff'],
      desc: 'A fan of light beams that swing against each other, freeze everything and jump on as sparks.',
      m: { form: 'beam', count: 2, arc: 0.44, dmg: 1.42, wave: 1, pierce: 99, frost: 1.2, chain: 2, width: 1.3, heat: 0.5 } },
    janus: { key: 'zwillingsgestirn:8', from: ['blase', 'welle', 'eis', 'blitz', 'stoss'], name: 'Twin Stars', color: ['#7fd0ff', '#ffffff', '#b07cff'],
      desc: 'Two orbs circle each other in flight: they freeze, throw sparks and quake on impact.',
      m: { form: 'orb', count: 1, arc: 0.05, rate: 0.6, dmg: 3.32, size: 1.8, speed: 0.8, wave: 1.4, frost: 1.2, chain: 1, hold: 0.5, ring: 90, explode: 30, heat: 4.4 } },
    fenris: { key: 'fenrisrudel:9', from: ['kanone', 'gewehr', 'flamme', 'welle', 'drohne', 'blitz'], name: 'Fenris Pack', color: ['#ff7436', '#ffffff', '#ff3d12'],
      desc: 'A pack of burning bolts: it chases every target in a zigzag, bites its way through and leaps to the next.',
      m: { form: 'bullet', count: 1, arc: 0.6, rate: 2, dmg: 0.73, size: 1.3, speed: 1.35, wave: 1, homing: 1, pierce: 1, burn: 8, chain: 1, heat: 2.5 } },
    kronos: { key: 'stundenschlag:9', from: ['streu', 'laser', 'welle', 'eis', 'blitz', 'stoss'], name: 'Striking Hour', color: ['#3df0d8', '#ffffff', '#5f8cff'],
      desc: 'Three waves, fast as light, swing from side to side like a pendulum. For whoever they hit, time stands still.',
      m: { form: 'front', zehrt: 0, count: 2, arc: 1.7, rate: 0.4, dmg: 2.45, speed: 2.2, range: 1.2, wave: 1, frost: 2, chain: 1, hold: 0.6, blend: 1.3, pierce: 2, size: 1.3, width: 1.3, heat: 0.3 } }
  };

  /* Beute und Angriff. wieder = Anteil bei Wiederholungen; erst, alle = Sekunden bis zum ersten und zwischen zwei Angriffen;
     warn = Ankündigung, nach = Ankündigung von Nachschlägen (Bögen, Ringe), ab Mission spaet.ab (Index) länger – beides Grundzeiten,
     gezeigt werden sie kürzer (SP.ANSAGE);
     verkauf = Anteil des üblichen Verkaufswerts je Waffe (ohne Eintrag 1), so bemessen, dass sie höchstens etwa die Hälfte der
     Missionsprämie bringt;
     bogen, ring = Schaden eines Blitzbogens und eines Rings vor dem Schadensfaktor der Mission. */
  SP.SIG = { wieder: 0.25, verkauf: { blase_welle_drohne_blitz: 0.7, welle_strahl_blitz_stoss: 0.5, blase_flamme_drohne_stoss: 0.8, schwarzesonne: 0.32, kaleidoskop: 0.3, zwillingsgestirn: 0.3, fenrisrudel: 0.12, stundenschlag: 0.19 }, erst: 5, alle: 13, warn: 1.1, nach: 0.65, spaet: { ab: 6, nach: 0.95 }, bogen: 12, ring: 14,
    /* Goliaths Schmiedeschlag ab Phase 2: Wellen der drei Bahnen hin, her und wieder hin. warn = Grundzeit der Ankündigung, schritt = Sekunden zwischen zwei Wellen,
       wende = zusätzliche Pause, bevor dieselbe Bahn ein zweites Mal drankommt, ruhe = danach greift er so lange nicht an, alle = Sekunden bis zum nächsten, dmg = Schaden je Welle */
    schmiede: { bahnen: [-1, 0, 1, 1, 0, -1, -1, 0, 1], warn: 0.66, schritt: 0.35, wende: 0.3, ruhe: 0.7, alle: 18, dmg: 8 } };

  Object.keys(SP.SIGNATUR).forEach(function (b) {
    const q = SP.SIGNATUR[b], id = q.key.split(':')[0];
    A.boss[b].unshift(q.key);
    if (q.from) SP.MODULES[id] = { name: q.name, einzel: true, from: q.from, color: q.color, desc: q.desc, m: q.m };
  });
})();
