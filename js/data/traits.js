/* Eigenschaften der Waffen (SP.EIGEN): Name, Satz je Stärke, Symbol und die Schwellen, ab denen ein Wert des Waffenprofils
   als ●, ●● oder ●●● zählt. Gerechnet wird in js/model/traits.js, gezeichnet in js/ui/traits.js.
     ab    – Schwellen für Stärke 1, 2, 3
     text  – was die Eigenschaft im Flug tut, je Stärke
     sym   – Strichzeichnung auf 16 × 16 (SVG-Pfad); Formen, keine Buchstaben
   Die Reihenfolge ist die Rangfolge: Auf einer Kachel stehen höchstens drei – bei gleicher Stärke die vordersten. */
(function () {
  'use strict';
  const SP = window.SP;
  SP.EIGEN = {
    kachel: 3,   // so viele Symbole trägt eine Kachel höchstens
    liste: {
      lade: { name: 'Aufladen', ab: [1, 2, 3], text: ['ein Druck löst die Ladung aus', 'größere Ladung', 'größte Ladung mit Nachbeben'], sym: 'M13.5 8a5.5 5.5 0 1 1-2-4.2M11.8 1.2v2.9H8.9M8 5.5v3l2 1.5' },
      streu: { name: 'Streuung', ab: [2, 3, 9], text: ['zwei Schüsse auf einmal', 'ein Fächer', 'ein breiter, dichter Fächer'], sym: 'M8 14V2M8 14 3 4M8 14l5-10M1.6 6 3 3.6l2.4 1.2M10.6 4.8 13 3.6 14.4 6' },
      such: { name: 'Zielsuche', ab: [1, 2, 3], text: ['lenkt träge nach', 'lenkt im Flug nach', 'verfolgt jedes Ziel'], sym: 'M2.5 14C2.5 7 5 4 11.5 4M9 1.2 12 4 9 6.8M13.2 9.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0' },
      ziel: { name: 'Selbstzielen', ab: [1, 2, 3], text: ['zielt auf kurze Entfernung selbst', 'zielt in der Nähe selbst', 'richtet sich immer selbst aus'], sym: 'M12.5 8a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0M8 1v4M8 11v4M1 8h4M11 8h4' },
      prall: { name: 'Abprallen', ab: [1, 2, 4], text: ['prallt einmal ab, dabei etwas schwächer', 'prallt von Gegnern, Wänden und Bildrand ab, mit den Stufen öfter', 'prallt immer wieder ab und trifft viele nacheinander'], sym: 'M1.5 3.5 7 13l4.5-9M8.6 5.6 11.6 4l1.6 3M3 14.5h8' },
      kette: { name: 'Kettenblitz', ab: [1, 1, 2], text: ['springt manchmal über', 'springt auf einen weiteren Gegner, mit jeder Stufe weiter', 'springt auf mehrere Gegner, mit jeder Stufe weiter'], sym: 'M9.5 1 4 8.5h4L6.5 15 12 7.5H8z' },
      halt: { name: 'Lähmen', ab: [0.05, 0.5, 1], text: ['hält das Ziel kurz fest', 'hält das Ziel fest', 'hält das Ziel lange fest'], sym: 'M4.5 7V4.8a3.5 3.5 0 0 1 7 0V7M3 7h10v7H3zM8 9.5v2' },
      kalt: { name: 'Kälte', ab: [0.05, 0.4, 2], text: ['bremst', 'bremst und friert nach mehreren Treffern ein', 'friert schnell ein'], sym: 'M8 1v14M2 4.5l12 7M14 4.5l-12 7M6 2.2 8 4l2-1.8M6 13.8 8 12l2 1.8' },
      expl: { name: 'Explosion', ab: [1, 35, 65], text: ['kleine Explosion beim Einschlag', 'Explosion beim Einschlag', 'große Explosion, trifft die ganze Gruppe'], sym: 'M8 1.2l1.6 4 4-1.6-1.6 4 3 2-3.6.8.4 4L8 12l-3.8 2.4.4-4L1 9.6l3-2-1.6-4 4 1.6z' },
      brand: { name: 'Brand', ab: [2, 8, 14], text: ['zündet an', 'brennt kräftig nach', 'brennt lichterloh'], sym: 'M8 1.2c.5 3 4.5 4.6 4.5 8.6a4.5 4.5 0 0 1-9 0c0-2 1-3 1.8-4.2.4 1.2 1 1.7 1.7 2C6.5 5.2 6.8 3 8 1.2' },
      durch: { name: 'Durchschlag', ab: [1, 2, 5], text: ['trifft auch das nächste Ziel dahinter', 'geht durch mehrere Ziele', 'geht durch alles'], sym: 'M1 8h13M10.5 4.5 14.2 8l-3.7 3.5M6.5 2.5v3.2M6.5 10.3v3.2' },
      pendel: { name: 'Pendeln', ab: [1, 1, 3], text: ['pendelt leicht', 'fliegt in Schlangenlinien', 'schwingt weit aus'], sym: 'M8 15c-5-2.3-5-4.6 0-7s5-4.7 0-7' },
      gross: { name: 'Größe', ab: [1.3, 1.8, 3], text: ['größer als üblich', 'groß, trifft leicht', 'riesig'], sym: 'M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0M9.5 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0' },
      takt: { name: 'Schnellfeuer', ab: [1.5, 1.8, 2.4], text: ['schnelle Folge', 'doppelte Folge', 'rasende Folge'], sym: 'M3 13V6M6.3 13V3M9.7 13V6M13 13V3' },
      tempo: { name: 'Tempo', ab: [1.35, 1.8, 2.4], text: ['schneller Schuss', 'sehr schneller Schuss', 'ist sofort am Ziel'], sym: 'M2.5 8.5 8 3l5.5 5.5M2.5 13.5 8 8l5.5 5.5' },
      druck: { name: 'Rückstoß', ab: [1, 2, 3], text: ['kleine Ringwelle beim Treffer, stößt weg', 'jeder Treffer löst eine Ringwelle aus und stößt die Nachbarn weg', 'eine breite Front trifft alles im Bereich und schleudert es weg'], sym: 'M2 6.5a9 9 0 0 1 12 0M4 10a6 6 0 0 1 8 0M6.4 13.2a2.6 2.6 0 0 1 3.2 0' },
      blend: { name: 'Blenden', ab: [0.1, 1, 2], text: ['Getroffene feuern kurz nicht', 'Getroffene feuern eine Weile nicht', 'Getroffene feuern lange nicht'], sym: 'M1.5 8S4 3.8 8 3.8 14.5 8 14.5 8 12 12.2 8 12.2 1.5 8 1.5 8M3 14 13 2' },
      dauer: { name: 'Dauerstrahl', ab: [1, 2, 3], text: ['trifft sofort und ohne Pause', '', ''], sym: 'M8 15V3M5 5l3-3 3 3M4.5 15v-5M11.5 15v-5' },
      dring: { name: 'Durchdringt Schilde', ab: [1, 2, 3], text: ['', 'geht am Schild vorbei aufs Leben, beim geschlossenen Bollwerk zur Hälfte', ''], sym: 'M3 8a7 7 0 0 1 3.6-6M13 8a7 7 0 0 0-3.6-6M8 15V1M5.5 3.8 8 1l2.5 2.8M3 8v2M13 8v2' },
      brech: { name: 'Schildbrecher', ab: [1.3, 2, 9], text: ['etwas mehr Schaden gegen Schilde', 'doppelter Schaden gegen Schilde', ''], sym: 'M8 1.5 13.5 4v4c0 3.5-2.5 5.5-5.5 6.8C5 13.5 2.5 11.5 2.5 8V4zM9 1.9 6.5 7l3 1.5L7.5 14' }
    }
  };
})();
