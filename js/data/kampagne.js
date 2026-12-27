/* Listen der Missionen (KAMPAGNE.md 1, 3, 5): Reihenfolge der Kampagne, Zusatzeinsätze und Vorrat des Endlosmodus. Alles über Kennungen.
     aktiv    gültige Fassung der Kampagne. 2 = elf Missionen (seit 25.12.2026). Die 1, die alten zehn, spielt niemand mehr; ihre Liste brauchen das Umrechnen
              alter Spielstände und die Selbsttests der alten Missionen, die im Endlosmodus und als Zusatzeinsätze weiterleben.
     plan     je Fassung die Reihenfolge der Kampagne; mit ihrer letzten Mission ist die Kampagne geschafft (SP.FINALE)
     zusatz   je Fassung die Zusatzeinsätze: freiwillig, nicht Teil der Reihenfolge, zählen aber als geschaffte Missionen
     endlos   Vorrat des Endlosmodus. Der Platz darin ist sein Maß der Gefahr; unabhängig von der Kampagne und nie umstellen (offene Läufe rechnen damit).
   Spielstände rechnet js/model/kampagne.js beim Laden und Import von jeder Fassung in jede um, allein aus diesen Listen.
   Ändern: War eine Fassung schon veröffentlicht, bleibt ihre Liste stehen und eine neue Fassung mit der nächsten Nummer kommt dazu. Kennungen werden nie umbenannt. */
(function () {
  'use strict';
  const SP = window.SP;
  const ALT = ['truemmer', 'nebel', 'zitadelle', 'guertel', 'traeger', 'schlund', 'spiegelmeer', 'zwielicht', 'treibjagd', 'herzwerk'];
  SP.KAMPAGNE = {
    aktiv: 2,
    plan: {
      1: ALT,
      2: ['truemmer', 'nebel', 'schleich', 'zitadelle', 'ez-morgenstern', 'guertel', 'kernschmelze', 'schlund', 'spiegelbild', 'herzwerk', 'echo']   // 27.12.2026: Echo ist das Finale, vorher standen die beiden andersherum
    },
    zusatz: { 1: [], 2: ['traeger', 'spiegelmeer', 'zwielicht', 'treibjagd'] },
    endlos: ALT.slice(),
    schlundBoss: 'erebos'   // Endgegner der Mission 8: 'erebos' oder 'nyx' (dann das Wiedersehen mit dem Rivalen aus Mission 6). Werte dazu: js/data/umbau.js
  };
})();
