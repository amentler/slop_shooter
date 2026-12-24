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
    goliath: { key: 'kanone_streu_flamme_stoss:2', name: 'Schmiede\u00ADschlag', color: ['#ff7a2e', '#ffffff', '#ff3d12'],
      desc: 'Drei Feuerwellen in schneller Folge: Jede reißt Lücken, setzt alles in Brand und lässt den Boden nachglühen.', m: { dmg: 2.02, heat: 0.3 } },
    hydra: { key: 'blase_welle_drohne_blitz:2', name: 'Hydrabiss', color: ['#3dff8a', '#f2fff6', '#0fae58'],
      desc: 'Drei Köpfe schlängeln sich auf die Beute zu. Wer gebissen wird, gibt den Biss als Blitz an die Nachbarn weiter.', m: { dmg: 2.3, count: 2, arc: 0.7, chain: 2, heat: 3 } },
    leviathan: { key: 'welle_strahl_blitz_stoss:3', name: 'Tiefenecho', color: ['#5d8cff', '#ffffff', '#2a3dff'],
      desc: 'Ein pendelnder Strahl. Wo er trifft, läuft ein Echo als Ringwelle los und Funken springen über.', m: { dmg: 4.16, heat: 1.75 } },
    arachne: { key: 'gewehr_streu_laser_blitz:4', name: 'Spinnen\u00ADnetz', color: ['#ffe23d', '#ffffff', '#ff9a1a'],
      desc: 'Drei Schüsse im selben Augenblick quer durch alles. Zwischen den Getroffenen spannen sich Blitzfäden.', m: { dmg: 1.4, heat: 0.7, chain: 3 } },
    matriarchin: { key: 'blase_flamme_drohne_stoss:5', name: 'Glutbrut', color: ['#c07aff', '#fff2fb', '#ff7a4d'],
      desc: 'Zwei Samen suchen sich ihr Nest, platzen auf und schleudern alles in der Nähe brennend auseinander.', m: { dmg: 1.57, count: 1, arc: 0.5, heat: 4.2 } },
    erebos: { key: 'schwarzesonne:6', from: ['laser', 'blase', 'flamme', 'lader', 'stoss'], name: 'Schwarze Sonne', color: ['#ff6a35', '#ffffff', '#8a2aff'],
      desc: 'Eine einzige große Kugel, von Hand ausgelöst. Sie platzt wie ein Stern: Brand, Druckwelle und ein Blitz, der blendet.',
      m: { form: 'orb', charge: 1, rate: 0.085, dmg: 53, size: 3.2, speed: 0.8, explode: 95, burn: 14, ring: 130, blend: 1.3, heat: 18, pierce: 1 }, ohne: ['tempo', 'dauer'] },
    narziss: { key: 'kaleidoskop:7', from: ['streu', 'laser', 'welle', 'eis', 'blitz'], name: 'Kaleido\u00ADskop', color: ['#c8f4ff', '#ffffff', '#7fa8ff'],
      desc: 'Ein Fächer aus Lichtstrahlen, die gegeneinander schwingen, alles einfrieren und als Funken weiterspringen.',
      m: { form: 'beam', count: 2, arc: 0.44, dmg: 1.42, wave: 1, pierce: 99, frost: 1.2, chain: 2, width: 1.3, heat: 0.5 } },
    janus: { key: 'zwillingsgestirn:8', from: ['blase', 'welle', 'eis', 'blitz', 'stoss'], name: 'Zwillings\u00ADgestirn', color: ['#7fd0ff', '#ffffff', '#b07cff'],
      desc: 'Zwei Kugeln umkreisen sich im Flug: Sie frieren ein, schlagen Funken und beben beim Aufprall.',
      m: { form: 'orb', count: 1, arc: 0.05, rate: 0.6, dmg: 3.32, size: 1.8, speed: 0.8, wave: 1.4, frost: 1.2, chain: 1, hold: 0.5, ring: 90, explode: 30, heat: 4.4 } },
    fenris: { key: 'fenrisrudel:9', from: ['kanone', 'gewehr', 'flamme', 'welle', 'drohne', 'blitz'], name: 'Fenris\u00ADrudel', color: ['#ff7436', '#ffffff', '#ff3d12'],
      desc: 'Ein Rudel brennender Bolzen: Es hetzt im Zickzack jedes Ziel, beißt sich hindurch und springt zum nächsten.',
      m: { form: 'bullet', count: 1, arc: 0.6, rate: 2, dmg: 0.73, size: 1.3, speed: 1.35, wave: 1, homing: 1, pierce: 1, burn: 8, chain: 1, heat: 2.5 } },
    kronos: { key: 'stundenschlag:9', from: ['streu', 'laser', 'welle', 'eis', 'blitz', 'stoss'], name: 'Stunden\u00ADschlag', color: ['#3df0d8', '#ffffff', '#5f8cff'],
      desc: 'Drei Wellen, schnell wie Licht, schwappen wie ein Pendel von Seite zu Seite. Wen sie treffen, für den bleibt die Zeit stehen.',
      m: { form: 'front', count: 2, arc: 1.7, rate: 0.4, dmg: 2.45, speed: 2.2, range: 1.2, wave: 1, frost: 2, chain: 1, hold: 0.6, blend: 1.3, pierce: 2, size: 1.3, width: 1.3, heat: 0.3 } }
  };

  /* Beute und Angriff. wieder = Anteil bei Wiederholungen; erst, alle = Sekunden bis zum ersten und zwischen zwei Angriffen;
     warn = Ankündigung, nach = Ankündigung von Nachschlägen (Bögen, Ringe), ab Mission spaet.ab (Index) länger – beides Grundzeiten,
     gezeigt werden sie kürzer (SP.ANSAGE);
     verkauf = Anteil des üblichen Verkaufswerts je Waffe (ohne Eintrag 1), so bemessen, dass sie höchstens etwa die Hälfte der
     Missionsprämie bringt;
     bogen, ring = Schaden eines Blitzbogens und eines Rings vor dem Schadensfaktor der Mission. */
  SP.SIG = { wieder: 0.25, verkauf: { blase_welle_drohne_blitz: 0.7, welle_strahl_blitz_stoss: 0.5, blase_flamme_drohne_stoss: 0.8, schwarzesonne: 0.32, kaleidoskop: 0.3, zwillingsgestirn: 0.3, fenrisrudel: 0.12, stundenschlag: 0.19 }, erst: 5, alle: 13, warn: 1.1, nach: 0.65, spaet: { ab: 6, nach: 0.95 }, bogen: 12, ring: 14 };

  Object.keys(SP.SIGNATUR).forEach(function (b) {
    const q = SP.SIGNATUR[b], id = q.key.split(':')[0];
    A.boss[b].unshift(q.key);
    if (q.from) SP.MODULES[id] = { name: q.name, einzel: true, from: q.from, color: q.color, desc: q.desc, m: q.m };
  });
})();
