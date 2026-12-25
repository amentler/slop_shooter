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
           teuer – Preise der Stufen über EQ_MAX_LVL, je Eintrag eine Stufe mehr (SP.gearMax); fehlt bei Geräten, die dort enden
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
    schub:    { art: 'boost',   name: 'Thruster',           wert: 'speed',  attr: 'speed',  x: 50,   xl: 0,   y: 0.5, yl: 0.5, price: [2500, 5000], color: '#4dd8ff', unit: 'Speed', zeigt: 'schub',
      desc: 'More base speed; every Speed point counts for more.' },
    manoever: { art: 'boost',   name: 'Maneuvering Jet',         wert: 'agile',  attr: 'agile',  x: 0.5, xl: 0,   y: 0.5, yl: 0.5, price: [5000, 5000], color: '#7df9ff', unit: 'Agility', zeigt: 'manoever',
      desc: 'The ship accelerates and brakes faster.' },
    kapgen:   { art: 'shield',  name: 'Capacity Generator', wert: 'shield', attr: 'shield', x: 43,   xl: 0,   y: 0.2, yl: 0.1, price: [3000, 6000], color: '#6ea8ff', unit: 'Shield', zeigt: 'schild',
      desc: 'Bigger shield; every Shield point counts for more.' },
    schnell:  { art: 'shield',  name: 'Fast Charger',        wert: 'regen',  attr: 'shield', x: 8.5,  xl: 0,   y: 0.5, yl: 0.5, price: [6000, 6000], color: '#8fb8ff', unit: 'Recharge/s', zeigt: 'schnell', fx: { sDelay: -0.9 },
      desc: 'The shield charges faster and kicks in 0.9 s sooner after a hit.' },
    energie:  { art: 'gen',     name: 'Energy Generator',    wert: 'energy', attr: 'energy', x: 10,   xl: 0,   y: 0.5, yl: 0.5, price: [2500, 5000], teuer: [16000, 36000], color: '#b98cff', unit: 'Energy/s', zeigt: 'blitz', fx: { cap: 50 },
      desc: 'Produces more energy and adds 50 to the storage.' },
    panzer:   { art: 'armor',   name: 'Armor Plate',        wert: 'hull',   attr: 'hull',   x: 45,   xl: 0,   y: 0.2, yl: 0.1, price: [3000, 6000], color: '#5dff9a', unit: 'Hull', zeigt: 'platte',
      desc: 'More hull points; every Hull point counts for more.' },
    kuehler:  { art: 'cooler',  name: 'Cooler',              wert: 'cool',   attr: 'cool',   x: 10.8, xl: 0,   y: 0.5, yl: 0.5, price: [3000, 6000], color: '#7fe9ff', unit: 'Cooling/s', zeigt: 'flocke',
      desc: 'More heat removal for all weapons.' },
    repair:   { art: 'repair',  name: 'Repair Module',      wert: 'repair',                 x: 2,    xl: 0.5,   y: 0,   yl: 0,   price: [4000, 4000], color: '#5dff9a', unit: 'Hull/s', zeigt: 'plus',
      desc: 'Repairs the hull in flight. Needs energy.' },
    traktor:  { art: 'tractor', name: 'Tractor Beam',       wert: 'reach',                  x: 220,  xl: 110, y: 0,   yl: 0,   price: [2000, 2000], color: '#c77dff', unit: 'Pickup range', zeigt: 'magnet',
      desc: 'Pulls in finds and coins from farther away. Without it you have to fly to the coins.' },
    copilot:  { art: 'copilot', name: 'Co-Pilot Seat',       wert: 'coDmg',                  x: 0,    xl: 0,   y: 0,   yl: 0.1, price: [15000, 15000], color: '#ff9f43', unit: 'Co-weapon damage', zeigt: 'helm',
      desc: 'Opens the cockpit: a weapon slot of its own that aims at the nearest enemy by itself.' },
    wkuehler: { art: 'wcool',   name: 'Weapon Cooler',        wert: 'heat',                   x: SP.WCOOL.cut, xl: SP.WCOOL.cutPer, y: 0, yl: 0, price: [SP.WCOOL.price, SP.WCOOL.price], color: '#7fe9ff', unit: 'Weapon heat', zeigt: 'tropfen',
      desc: 'Sits on a weapon slot and lowers the heat of the weapon in it. Needs energy while it fires.' }
  };
  /* Kurzer Name jeder Art für die Fassung am Schiff und langer für das Blatt. */
  SP.GEAR_KINDS = {
    boost: { kurz: 'Drive', name: 'Drive mount' }, shield: { kurz: 'Shield', name: 'Shield mount' }, gen: { kurz: 'Energy', name: 'Energy mount' },
    armor: { kurz: 'Armor', name: 'Armor mount' }, cooler: { kurz: 'Cooling', name: 'Cooling mount' }, repair: { kurz: 'Repair', name: 'Repair mount' },
    tractor: { kurz: 'Tractor', name: 'Tractor mount' }, copilot: { kurz: 'Cockpit', name: 'Cockpit' }, wcool: { kurz: 'Cooler', name: 'Weapon cooler mount' }
  };
  /* Gerätefund (SP.gearFind): order = Reihenfolge der Arten (der Co-Pilot-Sitz fehlt: er bleibt ein Kauf), min = so viel vom Lohn
     der Mission (reward) muss der Flug eingesammelt haben, cap = Höchststufe vor der ersten geschafften Mission (+1 je Mission),
     nie über EQ_MAX_LVL: Die teuren Stufen darüber gibt es nur gegen Credits. */
  SP.GEAR_FIND = { order: ['shield', 'armor', 'cooler', 'wcool', 'repair', 'gen', 'boost', 'tractor'], min: 0.12, cap: 1 };
  SP.SHIELD_DELAY_MIN = 2;   // kürzer wird die Ladeverzögerung nicht, auch mit zwei Schnellladern
  /* Umwandlung alter Spielstände: welcher Gegenstand steckte im 1. bzw. 2. Platz einer Art (bis dahin eq/eqLvl je Schiff)? */
  SP.ITEM_OF = { boost: ['schub', 'manoever'], shield: ['kapgen', 'schnell'], gen: ['energie', 'energie'], armor: ['panzer', 'panzer'], cooler: ['kuehler', 'kuehler'],
    repair: ['repair'], tractor: ['traktor'], copilot: ['copilot'] };
})();
