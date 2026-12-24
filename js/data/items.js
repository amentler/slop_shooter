/* Geräte als Gegenstände: Katalog aller Geräte, die in den Fassungen eines Schiffs stecken können. Nur Werte und Texte.
   Fassungen je Art und Schiff: xBoost, xShield, … in SHIPS (SP.EQ_SLOT); Waffenkühler (Art wcool) sitzen an den Waffenplätzen.

   Jeder Gegenstand gibt „+x" auf einen Schiffswert (wert) und „×y" auf das, was das Schiff dafür schon mitbringt:
     mit Attribut (attr):  Wert = (Grundwert + Σ x) × (1 + Wirkung der Attributpunkte × (1 + Σ y))
     ohne Attribut:        Wert = (Grundwert + Σ x) × (1 + Σ y)
   Rechnung: SP.gearSum in js/model/items.js und SP.shipStats in js/model/stats.js.

   Felder: art   – Art der Fassung, in die der Gegenstand passt (SP.EQ_KINDS oder 'wcool')
           wert  – Schiffswert, auf den x wirkt: hull, shield, regen, speed, agile, cool, energy, repair, reach, coDmg, heat
           attr  – Attribut, dessen Punkte y verstärkt (fehlt: y wirkt auf den Wert selbst)
           x, xl – Zuwachs auf Stufe 1 und je weiterer Stufe     y, yl – dasselbe für den Faktor
           price – [erstes Exemplar, jedes weitere]; Aufwertung von Stufe n auf n+1: price[0] × EQ_UP^(n−1) (SP.itemUpCost)
           fx    – Zusatzeffekte { Name: Betrag je Exemplar }: cap = Energiespeicher, sDelay = Ladeverzögerung des Schilds in
                   Sekunden. Neue Geräte mit Zusatzeffekt: Eintrag hier, Wirkung dort, wo SP.gearSum(id).fx gelesen wird.
           unit  – Einheit hinter dem Wert von x (Anzeige)   zeigt – Sinnbild auf der Kachel (js/ui/gear.js)
   Die x sind so bemessen, dass kein Schiff mit denselben Geräten mehr als 2 % schwächer dasteht als vor der Umstellung, als
   Geräte einen Anteil des Grundwerts gaben (Prüfung in js/tests/ausruestung.js). Maßstab sind die Schiffe mit den größten
   Grundwerten: Aegis für Schild, Hülle, Kühlung und Aufladung, Phantom für Tempo; kleinere Schiffe gewinnen etwas. */
(function () {
  'use strict';
  const SP = window.SP;

  SP.ITEMS = {
    schub:    { art: 'boost',   name: 'Schubdüse',           wert: 'speed',  attr: 'speed',  x: 50,   xl: 0,   y: 0.5, yl: 0.5, price: [2500, 5000], color: '#4dd8ff', unit: 'Tempo', zeigt: 'schub',
      desc: 'Mehr Grundtempo; jeder Punkt Geschwindigkeit wirkt stärker.' },
    manoever: { art: 'boost',   name: 'Manöverdüse',         wert: 'agile',  attr: 'agile',  x: 0.5, xl: 0,   y: 0.5, yl: 0.5, price: [5000, 5000], color: '#7df9ff', unit: 'Wendigkeit', zeigt: 'manoever',
      desc: 'Das Schiff beschleunigt und bremst schneller.' },
    kapgen:   { art: 'shield',  name: 'Kapazitätsgenerator', wert: 'shield', attr: 'shield', x: 43,   xl: 0,   y: 0.2, yl: 0.1, price: [3000, 6000], color: '#6ea8ff', unit: 'Schild', zeigt: 'schild',
      desc: 'Größerer Schild; jeder Punkt Schild wirkt stärker.' },
    schnell:  { art: 'shield',  name: 'Schnelllader',        wert: 'regen',  attr: 'shield', x: 8.5,  xl: 0,   y: 0.5, yl: 0.5, price: [6000, 6000], color: '#8fb8ff', unit: 'Aufladung/s', zeigt: 'schnell', fx: { sDelay: -0.9 },
      desc: 'Der Schild lädt schneller und setzt nach Treffern 0,9 s früher wieder ein.' },
    energie:  { art: 'gen',     name: 'Energiegenerator',    wert: 'energy', attr: 'energy', x: 10,   xl: 0,   y: 0.3, yl: 0.15, price: [2500, 5000], color: '#b98cff', unit: 'Energie/s', zeigt: 'blitz', fx: { cap: 50 },
      desc: 'Erzeugt mehr Energie und vergrößert den Speicher um 50.' },
    panzer:   { art: 'armor',   name: 'Panzerplatte',        wert: 'hull',   attr: 'hull',   x: 45,   xl: 0,   y: 0.2, yl: 0.1, price: [3000, 6000], color: '#5dff9a', unit: 'Hülle', zeigt: 'platte',
      desc: 'Mehr Hüllenpunkte; jeder Punkt Hülle wirkt stärker.' },
    kuehler:  { art: 'cooler',  name: 'Kühler',              wert: 'cool',   attr: 'cool',   x: 10.8, xl: 0,   y: 0.5, yl: 0.5, price: [3000, 6000], color: '#7fe9ff', unit: 'Kühlung/s', zeigt: 'flocke',
      desc: 'Mehr Wärmeabfuhr für alle Waffen.' },
    repair:   { art: 'repair',  name: 'Reparaturmodul',      wert: 'repair',                 x: 2,    xl: 0.5,   y: 0,   yl: 0,   price: [4000, 4000], color: '#5dff9a', unit: 'Hülle/s', zeigt: 'plus',
      desc: 'Repariert die Hülle im Flug. Braucht Energie.' },
    traktor:  { art: 'tractor', name: 'Traktorstrahl',       wert: 'reach',                  x: 220,  xl: 110, y: 0,   yl: 0,   price: [2000, 2000], color: '#c77dff', unit: 'Einsammelweite', zeigt: 'magnet',
      desc: 'Zieht Fundstücke und Münzen aus größerer Entfernung an. Ohne ihn musst du Münzen anfliegen.' },
    copilot:  { art: 'copilot', name: 'Co-Pilot-Sitz',       wert: 'coDmg',                  x: 0,    xl: 0,   y: 0,   yl: 0.1, price: [15000, 15000], color: '#ff9f43', unit: 'Schaden der Co-Waffe', zeigt: 'helm',
      desc: 'Öffnet die Kanzel: ein eigener Waffenplatz, der selbst auf den nächsten Gegner zielt.' },
    wkuehler: { art: 'wcool',   name: 'Waffenkühler',        wert: 'heat',                   x: SP.WCOOL.cut, xl: SP.WCOOL.cutPer, y: 0, yl: 0, price: [SP.WCOOL.price, SP.WCOOL.price], color: '#7fe9ff', unit: 'Hitze der Waffe', zeigt: 'tropfen',
      desc: 'Sitzt an einem Waffenplatz und senkt die Hitze der Waffe darin. Braucht Energie, solange sie feuert.' }
  };
  /* Kurzer Name jeder Art für die Fassung am Schiff und langer für das Blatt. */
  SP.GEAR_KINDS = {
    boost: { kurz: 'Antrieb', name: 'Antriebsfassung' }, shield: { kurz: 'Schild', name: 'Schildfassung' }, gen: { kurz: 'Energie', name: 'Energiefassung' },
    armor: { kurz: 'Panzer', name: 'Panzerfassung' }, cooler: { kurz: 'Kühlung', name: 'Kühlfassung' }, repair: { kurz: 'Reparatur', name: 'Reparaturfassung' },
    tractor: { kurz: 'Traktor', name: 'Traktorfassung' }, copilot: { kurz: 'Kanzel', name: 'Kanzel' }, wcool: { kurz: 'Kühler', name: 'Kühlplatz der Waffe' }
  };
  /* Gerätefund (SP.gearFind): order = Reihenfolge der Arten (der Co-Pilot-Sitz fehlt: er bleibt ein Kauf), min = so viel vom Lohn
     der Mission (reward) muss der Flug eingesammelt haben, cap = Höchststufe vor der ersten geschafften Mission (+1 je Mission). */
  SP.GEAR_FIND = { order: ['shield', 'armor', 'cooler', 'wcool', 'repair', 'gen', 'boost', 'tractor'], min: 0.12, cap: 1 };
  SP.SHIELD_DELAY_MIN = 0.8;   // kürzer wird die Ladeverzögerung nicht, auch mit zwei Schnellladern
  /* Umwandlung alter Spielstände: welcher Gegenstand steckte im 1. bzw. 2. Platz einer Art (bis dahin eq/eqLvl je Schiff)? */
  SP.ITEM_OF = { boost: ['schub', 'manoever'], shield: ['kapgen', 'schnell'], gen: ['energie', 'energie'], armor: ['panzer', 'panzer'], cooler: ['kuehler', 'kuehler'],
    repair: ['repair'], tractor: ['traktor'], copilot: ['copilot'] };
})();
